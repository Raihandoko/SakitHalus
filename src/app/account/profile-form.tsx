"use client";

import { useActionState } from "react";
import { updateCustomerProfile, type ProfileFormState } from "./actions";

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export function ProfileForm({ fullName, phone, email, emailConfirmed }: {
  fullName: string;
  phone: string | null;
  email: string;
  emailConfirmed: boolean;
}) {
  const [state, formAction, pending] = useActionState<ProfileFormState, FormData>(updateCustomerProfile, {});

  return <section className="sh-page-card sh-profile-card">
    <div className="sh-profile-head">
      <div><h2>Biodata Diri</h2><p>Perbarui nama dan nomor yang dipakai untuk pesanan.</p></div>
      <span className="sh-sub-pill">Profil Saya</span>
    </div>
    <form action={formAction}>
      <div className="sh-profile-fields">
        <label>Nama lengkap<input className={inputClass} name="full_name" defaultValue={fullName} required minLength={2} maxLength={100} autoComplete="name"/></label>
        <label>Alamat email<input className={inputClass} value={email} readOnly aria-describedby="profile-email-note"/><small id="profile-email-note" className="text-xs font-normal text-slate-500">Email akun tidak dapat diubah di sini.</small></label>
        <label>Nomor handphone<input className={inputClass} name="phone" type="tel" defaultValue={phone ?? ""} minLength={6} maxLength={24} autoComplete="tel" placeholder="Contoh: 08xxxxxxxxxx"/></label>
        <label>Status email<input className={inputClass} value={emailConfirmed ? "Terverifikasi" : "Belum terverifikasi"} readOnly/></label>
      </div>
      {state.error && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{state.error}</p>}
      {state.success && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">{state.success}</p>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Nomor telepon membantu toko menghubungimu tentang pesanan.</p>
        <button className="sh-primary-link border-0" type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan profil"}</button>
      </div>
    </form>
  </section>;
}
