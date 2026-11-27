-- Checkout atomically snapshots active cart items into a product order.
-- All prices are populated by the existing prepare_product_order_item trigger.
alter table public.product_orders
  add column shipping_confirmed boolean not null default false;
grant update (shipping_confirmed) on public.product_orders to authenticated;
grant select on public.products, public.product_categories to anon, authenticated;
grant insert, update, delete on public.products, public.product_categories to authenticated;
grant select, insert, update, delete on public.cart_items, public.addresses to authenticated;
grant select on public.product_orders, public.product_order_items to authenticated;

create or replace function public.checkout_product_cart(target_address_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  new_order_id uuid;
  cart_row record;
  available_stock integer;
begin
  if current_user_id is null or public.current_role() is distinct from 'customer' then
    raise exception 'Masuk sebagai customer untuk checkout';
  end if;

  if not exists (
    select 1 from public.addresses a
    where a.id = target_address_id and a.user_id = current_user_id
  ) then
    raise exception 'Alamat pengiriman tidak ditemukan';
  end if;

  if not exists (select 1 from public.cart_items c where c.user_id = current_user_id) then
    raise exception 'Keranjang masih kosong';
  end if;

  insert into public.product_orders(customer_id, address_id, payment_method)
  values (current_user_id, target_address_id, 'midtrans')
  returning id into new_order_id;

  for cart_row in
    select c.product_id, c.quantity
    from public.cart_items c
    where c.user_id = current_user_id
    order by c.product_id
    for update
  loop
    select p.stock into available_stock
    from public.products p
    where p.id = cart_row.product_id and p.is_active
    for update;

    if not found then
      raise exception 'Salah satu produk sudah tidak tersedia';
    end if;
    if available_stock < cart_row.quantity then
      raise exception 'Stok produk tidak mencukupi';
    end if;

    insert into public.product_order_items(product_order_id, product_id, quantity)
    values (new_order_id, cart_row.product_id, cart_row.quantity);

    update public.products
    set stock = stock - cart_row.quantity, updated_at = now()
    where id = cart_row.product_id;
  end loop;

  delete from public.cart_items where user_id = current_user_id;
  return new_order_id;
end;
$$;

revoke all on function public.checkout_product_cart(uuid) from public, anon;
grant execute on function public.checkout_product_cart(uuid) to authenticated;

-- Customers must go through the validated checkout function, not write arbitrary order rows.
revoke insert on public.product_orders from authenticated;
revoke insert on public.product_order_items from authenticated;
revoke insert (customer_id, address_id, shipping_courier, payment_method) on public.product_orders from authenticated;
revoke insert (product_order_id, product_id, quantity) on public.product_order_items from authenticated;

create policy payments_customer_create_product on public.payments
for insert to authenticated
with check (
  order_type = 'product'
  and service_order_id is null
  and product_order_id is not null
  and method = 'midtrans'
  and status = 'pending'
  and exists (
    select 1 from public.product_orders o
    where o.id = product_order_id
      and o.customer_id = (select auth.uid())
      and o.status = 'pending_payment'
      and o.shipping_confirmed
      and o.total_amount = amount
  )
);
grant insert (order_type, product_order_id, method, amount, status, gateway_reference) on public.payments to authenticated;

create or replace function public.recalculate_product_order_shipping()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.total_amount := coalesce((
    select sum(i.line_total) from public.product_order_items i where i.product_order_id = new.id
  ), 0) + new.shipping_cost;
  return new;
end;
$$;

create trigger product_order_shipping_retotal
before update of shipping_cost on public.product_orders
for each row execute procedure public.recalculate_product_order_shipping();

create or replace function public.restore_product_stock_on_cancel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status <> 'cancelled' and new.status = 'cancelled' then
    update public.products p
    set stock = p.stock + reserved.quantity, updated_at = now()
    from (
      select product_id, sum(quantity)::integer as quantity
      from public.product_order_items
      where product_order_id = old.id
      group by product_id
    ) reserved
    where p.id = reserved.product_id;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'Pesanan yang dibatalkan tidak dapat diaktifkan kembali';
  end if;
  return new;
end;
$$;

create trigger product_order_cancel_restore_stock
after update of status on public.product_orders
for each row execute procedure public.restore_product_stock_on_cancel();
