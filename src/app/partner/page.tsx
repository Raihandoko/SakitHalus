import Link from "next/link";
import { logout } from "../(auth)/actions";
import { requireRole } from "@/lib/auth/require-role";
import { BackButton } from "@/components/back-button";
import { ShoeMark } from "@/components/shoe-mark";

export const dynamic = "force-dynamic";

export default async function PartnerPage() {
  const { profile } = await requireRole("partner");
  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-10">
    <BackButton className="mb-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50" />
    <Link href="/" aria-label="SikatHalus beranda" className="inline-flex items-center gap-2 text-xl font-black tracking-tight text-blue-600"><span className="grid size-8 place-items-center rounded-[10px] bg-blue-50 text-blue-600"><ShoeMark size={20}/></span><span>Sikat<span className="text-slate-900">Halus</span><i className="text-amber-500 not-italic">.</i></span></Link>
    <section className="mt-12 rounded-3xl bg-white p-7 shadow-sm sm:p-10">
      <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Dashboard mitra</p>
      <h1 className="mt-2 text-3xl font-black">Halo, {profile.full_name}</h1>
      <p className="mt-3 text-slate-600">Akun mitra terverifikasi. Pengelolaan usaha dan pesanan masuk menyusul pada tahap fitur berikutnya.</p>
      <form action={logout} className="mt-8"><button className="rounded-xl border border-slate-300 px-5 py-3 font-bold">Keluar</button></form>
    </section>
  </main>;
}
