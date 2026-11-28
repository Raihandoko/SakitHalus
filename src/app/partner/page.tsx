import Link from "next/link";
import { logout } from "../(auth)/actions";
import { requireRole } from "@/lib/auth/require-role";
import { BackButton } from "@/components/back-button";

export const dynamic = "force-dynamic";

export default async function PartnerPage() {
  const { profile } = await requireRole("partner");
  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-10">
    <BackButton className="mb-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50" />
    <Link href="/" className="text-xl font-black text-teal-800">SikatHalus<span className="text-amber-500">.</span></Link>
    <section className="mt-12 rounded-3xl bg-white p-7 shadow-sm sm:p-10">
      <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Dashboard mitra</p>
      <h1 className="mt-2 text-3xl font-black">Halo, {profile.full_name}</h1>
      <p className="mt-3 text-slate-600">Akun mitra terverifikasi. Pengelolaan usaha dan pesanan masuk menyusul pada tahap fitur berikutnya.</p>
      <form action={logout} className="mt-8"><button className="rounded-xl border border-slate-300 px-5 py-3 font-bold">Keluar</button></form>
    </section>
  </main>;
}
