-- SikatHalus MVP schema. Apply with `supabase db push` or paste into the SQL Editor.
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('customer', 'partner', 'admin');
create type public.partner_status as enum ('pending', 'verified', 'rejected', 'suspended');
create type public.service_order_status as enum ('awaiting_confirmation', 'accepted', 'washing', 'finished', 'ready_for_pickup', 'delivered', 'cancelled');
create type public.service_method as enum ('drop_off', 'pickup');
create type public.product_order_status as enum ('pending_payment', 'paid', 'packing', 'shipped', 'completed', 'cancelled');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type public.payment_method as enum ('midtrans', 'cash_on_delivery');
create type public.order_type as enum ('service', 'product');

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text check (phone is null or char_length(phone) between 6 and 24),
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  label text not null default 'Rumah' check (char_length(label) between 1 and 50),
  recipient_name text not null check (char_length(recipient_name) between 2 and 100),
  phone text not null check (char_length(phone) between 6 and 24),
  full_address text not null check (char_length(full_address) between 5 and 500),
  location extensions.geography(point, 4326),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index addresses_one_default_per_user on public.addresses(user_id) where is_default;

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 140),
  description text check (description is null or char_length(description) <= 2000),
  full_address text not null check (char_length(full_address) between 5 and 500),
  location extensions.geography(point, 4326) not null,
  phone text not null check (char_length(phone) between 6 and 24),
  opening_hours jsonb not null default '{}'::jsonb,
  status public.partner_status not null default 'pending',
  average_rating numeric(3,2) not null default 0 check (average_rating between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index partners_location_gix on public.partners using gist(location);
create index partners_verified_idx on public.partners(status) where status = 'verified';

create table public.partner_photos (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  photo_url text not null,
  kind text not null default 'gallery' check (kind in ('profile', 'gallery', 'before_after')),
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  description text check (description is null or char_length(description) <= 1000),
  price_per_pair integer not null check (price_per_pair >= 0),
  estimated_days smallint not null default 1 check (estimated_days between 0 and 90),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, partner_id)
);
create index services_partner_active_idx on public.services(partner_id, is_active);

create table public.service_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.users(id),
  partner_id uuid not null references public.partners(id),
  method public.service_method not null,
  pickup_address_id uuid references public.addresses(id) on delete set null,
  payment_method public.payment_method not null default 'midtrans',
  total_amount integer not null default 0 check (total_amount >= 0),
  status public.service_order_status not null default 'awaiting_confirmation',
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((method = 'pickup' and pickup_address_id is not null) or method = 'drop_off')
  ,check (payment_method <> 'cash_on_delivery' or method = 'drop_off')
);
create index service_orders_customer_idx on public.service_orders(customer_id, created_at desc);
create index service_orders_partner_idx on public.service_orders(partner_id, status, created_at desc);

create table public.service_order_items (
  id uuid primary key default gen_random_uuid(),
  service_order_id uuid not null references public.service_orders(id) on delete cascade,
  service_id uuid not null references public.services(id),
  service_name text not null,
  pair_count smallint not null check (pair_count between 1 and 50),
  unit_price integer not null check (unit_price >= 0),
  line_total integer generated always as (pair_count * unit_price) stored,
  created_at timestamptz not null default now()
);
create index service_order_items_order_idx on public.service_order_items(service_order_id);

create table public.service_order_status_logs (
  id uuid primary key default gen_random_uuid(),
  service_order_id uuid not null references public.service_orders(id) on delete cascade,
  status public.service_order_status not null,
  note text,
  created_at timestamptz not null default now()
);
create index service_order_logs_order_idx on public.service_order_status_logs(service_order_id, created_at);

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories(id) on delete set null,
  name text not null check (char_length(name) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text check (description is null or char_length(description) <= 4000),
  price integer not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  weight_grams integer not null default 0 check (weight_grams >= 0),
  photo_url text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_active_idx on public.products(category_id, is_active);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity smallint not null check (quantity between 1 and 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table public.product_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.users(id),
  address_id uuid not null references public.addresses(id),
  shipping_courier text,
  shipping_cost integer not null default 0 check (shipping_cost >= 0),
  total_amount integer not null default 0 check (total_amount >= 0),
  status public.product_order_status not null default 'pending_payment',
  tracking_number text,
  payment_method public.payment_method not null default 'midtrans',
  check (payment_method = 'midtrans'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_orders_customer_idx on public.product_orders(customer_id, created_at desc);
create index product_orders_status_idx on public.product_orders(status, created_at desc);

create table public.product_order_items (
  id uuid primary key default gen_random_uuid(),
  product_order_id uuid not null references public.product_orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  product_name text not null,
  quantity smallint not null check (quantity between 1 and 99),
  unit_price integer not null check (unit_price >= 0),
  line_total integer generated always as (quantity * unit_price) stored,
  created_at timestamptz not null default now()
);
create index product_order_items_order_idx on public.product_order_items(product_order_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_type public.order_type not null,
  service_order_id uuid references public.service_orders(id),
  product_order_id uuid references public.product_orders(id),
  method public.payment_method not null default 'midtrans',
  amount integer not null check (amount >= 0),
  status public.payment_status not null default 'pending',
  gateway_reference text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check ((order_type = 'service' and service_order_id is not null and product_order_id is null)
      or (order_type = 'product' and product_order_id is not null and service_order_id is null))
);
create index payments_service_order_idx on public.payments(service_order_id) where service_order_id is not null;
create index payments_product_order_idx on public.payments(product_order_id) where product_order_id is not null;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  service_order_id uuid not null unique references public.service_orders(id) on delete cascade,
  customer_id uuid not null references public.users(id),
  partner_id uuid not null references public.partners(id),
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 2000),
  partner_reply text check (partner_reply is null or char_length(partner_reply) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reviews_partner_idx on public.reviews(partner_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);

grant usage on schema public to anon, authenticated;
grant usage on schema extensions to anon, authenticated;
grant select, insert, update, delete on
  public.users, public.addresses, public.partners, public.partner_photos, public.services,
  public.service_orders, public.service_order_items, public.service_order_status_logs,
  public.product_categories, public.products, public.cart_items, public.product_orders,
  public.product_order_items, public.payments, public.reviews, public.notifications
to authenticated;
grant select on public.partners, public.partner_photos, public.services,
  public.product_categories, public.products, public.reviews to anon;

-- Profile creation is tied to Supabase Auth; incoming metadata cannot choose an app role.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, full_name, role)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Pengguna'), 'customer');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;

create function public.current_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select role from public.users where id = (select auth.uid())
$$;
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_role() = 'admin', false)
$$;
create function public.owns_partner(target_partner_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.partners p where p.id = target_partner_id and p.user_id = (select auth.uid()))
$$;
create function public.can_access_service_order(target_order_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.service_orders o where o.id = target_order_id and
    (o.customer_id = (select auth.uid()) or public.owns_partner(o.partner_id) or public.is_admin()))
$$;
create function public.can_access_product_order(target_order_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.product_orders o where o.id = target_order_id and
    (o.customer_id = (select auth.uid()) or public.is_admin()))
$$;

create function public.prepare_service_order_item() returns trigger
language plpgsql security definer set search_path = '' as $$
declare service_row public.services%rowtype; order_partner uuid;
begin
  select partner_id into order_partner from public.service_orders where id = new.service_order_id;
  select * into service_row from public.services where id = new.service_id and partner_id = order_partner and is_active;
  if not found then raise exception 'Layanan tidak tersedia untuk mitra ini'; end if;
  new.service_name := service_row.name;
  new.unit_price := service_row.price_per_pair;
  return new;
end;
$$;
create trigger service_order_item_price before insert or update of service_id, pair_count on public.service_order_items
for each row execute procedure public.prepare_service_order_item();

create function public.recalculate_service_order_total() returns trigger
language plpgsql security definer set search_path = '' as $$
declare target_id uuid;
begin
  target_id := coalesce(new.service_order_id, old.service_order_id);
  update public.service_orders set total_amount = coalesce((select sum(line_total) from public.service_order_items where service_order_id = target_id), 0), updated_at = now() where id = target_id;
  return coalesce(new, old);
end;
$$;
create trigger service_order_total after insert or update or delete on public.service_order_items
for each row execute procedure public.recalculate_service_order_total();

create function public.prepare_product_order_item() returns trigger
language plpgsql security definer set search_path = '' as $$
declare product_row public.products%rowtype;
begin
  select * into product_row from public.products where id = new.product_id and is_active;
  if not found then raise exception 'Produk tidak tersedia'; end if;
  if new.quantity > product_row.stock then raise exception 'Stok produk tidak mencukupi'; end if;
  new.product_name := product_row.name;
  new.unit_price := product_row.price;
  return new;
end;
$$;
create trigger product_order_item_price before insert or update of product_id, quantity on public.product_order_items
for each row execute procedure public.prepare_product_order_item();

create function public.recalculate_product_order_total() returns trigger
language plpgsql security definer set search_path = '' as $$
declare target_id uuid;
begin
  target_id := coalesce(new.product_order_id, old.product_order_id);
  update public.product_orders set total_amount = coalesce((select sum(line_total) from public.product_order_items where product_order_id = target_id), 0) + shipping_cost, updated_at = now() where id = target_id;
  return coalesce(new, old);
end;
$$;
create trigger product_order_total after insert or update or delete on public.product_order_items
for each row execute procedure public.recalculate_product_order_total();

create function public.log_service_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.service_order_status_logs(service_order_id, status) values (new.id, new.status);
  end if;
  return new;
end;
$$;
create trigger service_order_status_log after insert or update of status on public.service_orders
for each row execute procedure public.log_service_order_status();

-- Role changes are admin-only, even when a row update is attempted outside the UI.
create function public.protect_user_role() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role and not public.is_admin()
      and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Hanya admin yang dapat mengubah role pengguna';
  end if;
  return new;
end;
$$;
create trigger protect_user_role before update of role on public.users
for each row execute procedure public.protect_user_role();

create function public.protect_partner_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status and not public.is_admin()
      and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Hanya admin yang dapat mengubah status verifikasi mitra';
  end if;
  return new;
end;
$$;
create trigger protect_partner_status before update of status on public.partners
for each row execute procedure public.protect_partner_status();

create function public.sync_partner_role_after_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'verified' then
    update public.users set role = 'partner' where id = new.user_id and role = 'customer';
  elsif old.status = 'verified' and new.status in ('rejected', 'suspended') then
    update public.users set role = 'customer' where id = new.user_id and role = 'partner';
  end if;
  return new;
end;
$$;
create trigger sync_partner_role after update of status on public.partners
for each row when (new.status is distinct from old.status)
execute procedure public.sync_partner_role_after_review();

create function public.validate_service_order_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status and not public.is_admin() then
    if public.current_role() <> 'partner' or not public.owns_partner(new.partner_id) then
      raise exception 'Hanya mitra pemilik pesanan yang dapat memperbarui status';
    end if;
    if not (
      (old.status = 'awaiting_confirmation' and new.status in ('accepted', 'cancelled')) or
      (old.status = 'accepted' and new.status in ('washing', 'cancelled')) or
      (old.status = 'washing' and new.status in ('finished', 'ready_for_pickup')) or
      (old.status = 'finished' and new.status in ('ready_for_pickup', 'delivered')) or
      (old.status = 'ready_for_pickup' and new.status = 'delivered')
    ) then raise exception 'Perubahan status pesanan tidak valid'; end if;
  end if;
  return new;
end;
$$;
create trigger validate_service_order_status before update of status on public.service_orders
for each row execute procedure public.validate_service_order_status();

create function public.refresh_partner_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
declare target_partner uuid;
begin
  target_partner := coalesce(new.partner_id, old.partner_id);
  update public.partners set
    average_rating = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where partner_id = target_partner), 0),
    review_count = (select count(*) from public.reviews where partner_id = target_partner), updated_at = now()
  where id = target_partner;
  return coalesce(new, old);
end;
$$;
create trigger review_rating_refresh after insert or update or delete on public.reviews
for each row execute procedure public.refresh_partner_rating();

-- Updated-at maintenance.
create trigger users_updated before update on public.users for each row execute procedure public.touch_updated_at();
create trigger addresses_updated before update on public.addresses for each row execute procedure public.touch_updated_at();
create trigger partners_updated before update on public.partners for each row execute procedure public.touch_updated_at();
create trigger services_updated before update on public.services for each row execute procedure public.touch_updated_at();
create trigger products_updated before update on public.products for each row execute procedure public.touch_updated_at();
create trigger cart_items_updated before update on public.cart_items for each row execute procedure public.touch_updated_at();
create trigger service_orders_updated before update on public.service_orders for each row execute procedure public.touch_updated_at();
create trigger product_orders_updated before update on public.product_orders for each row execute procedure public.touch_updated_at();
create trigger reviews_updated before update on public.reviews for each row execute procedure public.touch_updated_at();

-- RLS helpers and policies. Public catalog reads expose only verified partners and active products.
alter table public.users enable row level security;
alter table public.addresses enable row level security;
alter table public.partners enable row level security;
alter table public.partner_photos enable row level security;
alter table public.services enable row level security;
alter table public.service_orders enable row level security;
alter table public.service_order_items enable row level security;
alter table public.service_order_status_logs enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.product_orders enable row level security;
alter table public.product_order_items enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;

create policy users_read_self_or_admin on public.users for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy users_update_self_or_admin on public.users for update to authenticated using (id = (select auth.uid()) or public.is_admin()) with check (id = (select auth.uid()) or public.is_admin());
revoke update on public.users from authenticated;
grant update (full_name, phone, updated_at) on public.users to authenticated;

create policy addresses_owner_all on public.addresses for all to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());

create policy partners_public_verified on public.partners for select to anon, authenticated using (status = 'verified' or user_id = (select auth.uid()) or public.is_admin());
create policy partners_apply on public.partners for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending' and public.current_role() = 'customer');
create policy partners_update_owner_or_admin on public.partners for update to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
create policy partners_admin_delete on public.partners for delete to authenticated using (public.is_admin());
revoke insert, update on public.partners from authenticated;
grant insert (user_id, business_name, description, full_address, location, phone, opening_hours) on public.partners to authenticated;
grant update (business_name, description, full_address, location, phone, opening_hours, status, updated_at) on public.partners to authenticated;

create policy partner_photos_read on public.partner_photos for select to anon, authenticated using (exists (select 1 from public.partners p where p.id = partner_id and (p.status = 'verified' or p.user_id = (select auth.uid()) or public.is_admin())));
create policy partner_photos_owner_manage on public.partner_photos for all to authenticated using (public.owns_partner(partner_id) or public.is_admin()) with check (public.owns_partner(partner_id) or public.is_admin());

create policy services_public_active on public.services for select to anon, authenticated using ((is_active and exists (select 1 from public.partners p where p.id = partner_id and p.status = 'verified')) or public.owns_partner(partner_id) or public.is_admin());
create policy services_owner_manage on public.services for all to authenticated using (public.owns_partner(partner_id) or public.is_admin()) with check (public.owns_partner(partner_id) or public.is_admin());

create policy service_orders_read_parties on public.service_orders for select to authenticated using (customer_id = (select auth.uid()) or public.owns_partner(partner_id) or public.is_admin());
create policy service_orders_customer_create on public.service_orders for insert to authenticated with check (customer_id = (select auth.uid()) and status = 'awaiting_confirmation' and public.current_role() = 'customer' and exists (select 1 from public.partners p where p.id = partner_id and p.status = 'verified') and (pickup_address_id is null or exists (select 1 from public.addresses a where a.id = pickup_address_id and a.user_id = (select auth.uid()))));
create policy service_orders_partner_status on public.service_orders for update to authenticated using (public.owns_partner(partner_id) or public.is_admin()) with check (public.owns_partner(partner_id) or public.is_admin());
revoke insert, update on public.service_orders from authenticated;
grant insert (customer_id, partner_id, method, pickup_address_id, payment_method, note) on public.service_orders to authenticated;
grant update (status, updated_at) on public.service_orders to authenticated;

create policy service_order_items_read on public.service_order_items for select to authenticated using (public.can_access_service_order(service_order_id));
create policy service_order_items_customer_create on public.service_order_items for insert to authenticated with check (exists (select 1 from public.service_orders o where o.id = service_order_id and o.customer_id = (select auth.uid()) and o.status = 'awaiting_confirmation'));
create policy service_order_items_customer_delete on public.service_order_items for delete to authenticated using (exists (select 1 from public.service_orders o where o.id = service_order_id and o.customer_id = (select auth.uid()) and o.status = 'awaiting_confirmation'));
revoke insert on public.service_order_items from authenticated;
grant insert (service_order_id, service_id, pair_count) on public.service_order_items to authenticated;

create policy service_order_logs_read on public.service_order_status_logs for select to authenticated using (public.can_access_service_order(service_order_id));

create policy categories_public_read on public.product_categories for select to anon, authenticated using (true);
create policy categories_admin_all on public.product_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy products_public_read on public.products for select to anon, authenticated using (is_active or public.is_admin());
create policy products_admin_all on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy cart_items_owner_all on public.cart_items for all to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());

create policy product_orders_read_parties on public.product_orders for select to authenticated using (customer_id = (select auth.uid()) or public.is_admin());
create policy product_orders_customer_create on public.product_orders for insert to authenticated with check (customer_id = (select auth.uid()) and status = 'pending_payment' and exists (select 1 from public.addresses a where a.id = address_id and a.user_id = (select auth.uid())));
create policy product_orders_admin_update on public.product_orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke insert, update on public.product_orders from authenticated;
grant insert (customer_id, address_id, shipping_courier, payment_method) on public.product_orders to authenticated;
grant update (status, tracking_number, shipping_courier, shipping_cost, updated_at) on public.product_orders to authenticated;

create policy product_order_items_read on public.product_order_items for select to authenticated using (public.can_access_product_order(product_order_id));
create policy product_order_items_customer_create on public.product_order_items for insert to authenticated with check (exists (select 1 from public.product_orders o where o.id = product_order_id and o.customer_id = (select auth.uid()) and o.status = 'pending_payment'));
create policy product_order_items_customer_delete on public.product_order_items for delete to authenticated using (exists (select 1 from public.product_orders o where o.id = product_order_id and o.customer_id = (select auth.uid()) and o.status = 'pending_payment'));
revoke insert on public.product_order_items from authenticated;
grant insert (product_order_id, product_id, quantity) on public.product_order_items to authenticated;

create policy payments_read_parties on public.payments for select to authenticated using (
  (order_type = 'service' and service_order_id is not null and public.can_access_service_order(service_order_id)) or
  (order_type = 'product' and product_order_id is not null and public.can_access_product_order(product_order_id)) or public.is_admin());
create policy payments_admin_manage on public.payments for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy reviews_public_read on public.reviews for select to anon, authenticated using (exists (select 1 from public.partners p where p.id = partner_id and p.status = 'verified') or customer_id = (select auth.uid()) or public.is_admin());
create policy reviews_customer_create on public.reviews for insert to authenticated with check (
  customer_id = (select auth.uid()) and exists (select 1 from public.service_orders o where o.id = service_order_id and o.customer_id = (select auth.uid()) and o.partner_id = partner_id and o.status in ('finished', 'ready_for_pickup', 'delivered')));
create policy reviews_owner_reply on public.reviews for update to authenticated using (public.owns_partner(partner_id) or public.is_admin()) with check (public.owns_partner(partner_id) or public.is_admin());
revoke insert, update on public.reviews from authenticated;
grant insert (service_order_id, customer_id, partner_id, rating, comment) on public.reviews to authenticated;
grant update (partner_reply, updated_at) on public.reviews to authenticated;

create policy notifications_owner_read on public.notifications for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy notifications_owner_update on public.notifications for update to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Public photos; uploads remain scoped to the owning partner or admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('partner-photos', 'partner-photos', true, 5242880, array['image/jpeg','image/png','image/webp']),
       ('product-photos', 'product-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy partner_photo_objects_public_read on storage.objects for select to anon, authenticated using (bucket_id = 'partner-photos');
create policy partner_photo_objects_owner_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'partner-photos' and exists (select 1 from public.partners p where p.id::text = (storage.foldername(name))[1] and p.user_id = (select auth.uid())));
create policy partner_photo_objects_owner_update on storage.objects for update to authenticated using (
  bucket_id = 'partner-photos' and exists (select 1 from public.partners p where p.id::text = (storage.foldername(name))[1] and p.user_id = (select auth.uid()))) with check (
  bucket_id = 'partner-photos' and exists (select 1 from public.partners p where p.id::text = (storage.foldername(name))[1] and p.user_id = (select auth.uid())));
create policy partner_photo_objects_owner_delete on storage.objects for delete to authenticated using (
  bucket_id = 'partner-photos' and exists (select 1 from public.partners p where p.id::text = (storage.foldername(name))[1] and p.user_id = (select auth.uid())));
create policy product_photo_objects_public_read on storage.objects for select to anon, authenticated using (bucket_id = 'product-photos');
create policy product_photo_objects_admin_manage on storage.objects for all to authenticated using (bucket_id = 'product-photos' and public.is_admin()) with check (bucket_id = 'product-photos' and public.is_admin());

-- Spatial query used later by the nearest-partner endpoint.
create function public.nearby_partners(user_lat double precision, user_lng double precision, max_distance_m integer default 20000)
returns table (id uuid, business_name text, full_address text, latitude double precision, longitude double precision, distance_m double precision, average_rating numeric, review_count integer)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.business_name, p.full_address,
    extensions.st_y(p.location::extensions.geometry), extensions.st_x(p.location::extensions.geometry),
    extensions.st_distance(p.location, extensions.st_setsrid(extensions.st_makepoint(user_lng, user_lat), 4326)::extensions.geography),
    p.average_rating, p.review_count
  from public.partners p
  where p.status = 'verified'
    and extensions.st_dwithin(p.location, extensions.st_setsrid(extensions.st_makepoint(user_lng, user_lat), 4326)::extensions.geography, greatest(0, least(max_distance_m, 100000)))
  -- Keep the query independent of extension operator search paths.
  order by extensions.st_distance(
    p.location,
    extensions.st_setsrid(extensions.st_makepoint(user_lng, user_lat), 4326)::extensions.geography
  );
$$;
grant execute on function public.nearby_partners(double precision, double precision, integer) to anon, authenticated;
