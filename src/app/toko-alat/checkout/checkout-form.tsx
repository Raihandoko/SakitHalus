"use client";

import { useActionState } from "react";
import { checkoutProductCart } from "../actions";

const inputClass = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500";

export function CheckoutForm({ defaultName, defaultPhone, subtotal, stockIssue }: { defaultName: string; defaultPhone: string; subtotal: number; stockIssue: boolean }) {
  const [state, formAction, pending] = useActionState(checkoutProductCart, {});
  return <form action={formAction} className="sh-page-card grid gap-4 p-5 sm:p-7">
    <div><h2 className="text-lg font-black">Alamat pengiriman</h2><p className="mt-1 text-sm text-slate-500">Pastikan alamat dan nomor yang bisa dihubungi sudah benar.</p></div>
    <label className="text-sm font-bold text-slate-600">Nama penerima<input className={inputClass} name="recipient_name" required minLength={2} maxLength={100} defaultValue={defaultName}/></label>
    <label className="text-sm font-bold text-slate-600">Nomor WhatsApp<input className={inputClass} name="phone" type="tel" required minLength={6} maxLength={24} defaultValue={defaultPhone} placeholder="08xxxxxxxxxx"/></label>
    <label className="text-sm font-bold text-slate-600">Alamat lengkap<textarea className={inputClass} name="full_address" rows={4} required minLength={10} maxLength={500} placeholder="Jalan, nomor rumah/kos, kelurahan, kecamatan, kota, kode pos"/></label>
    <div className="rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-900"><b>Ongkos kirim:</b> akan dikonfirmasi admin setelah alamat diperiksa. Pesanan belum dianggap lunas saat dibuat.</div>
    {state.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{state.error}</p>}
    <button className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-blue-700 disabled:opacity-60" disabled={stockIssue || pending}>{pending ? "Membuat pesanan…" : `Buat pesanan · Rp${subtotal.toLocaleString("id-ID")}`}</button>
    {stockIssue && <p className="text-sm font-semibold text-rose-700">Ada produk yang stoknya tidak cukup atau sudah tidak aktif. Hapus produk tersebut dari keranjang atau hubungi admin.</p>}
  </form>;
}
