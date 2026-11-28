import Link from "next/link";
import { AuthForm, Field } from "../auth-form";
import { AuthPageShell } from "../auth-page-shell";
import { login } from "../actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const nextParam = next ? `?${new URLSearchParams({ next }).toString()}` : "";
  return <AuthPageShell eyebrow="Selamat datang kembali" title="Masuk ke akunmu" description="Masuk untuk melanjutkan pesanan dan menemukan layanan perawatan sepatu." footer={<>Belum punya akun? <Link href={`/register${nextParam}`}>Daftar sekarang</Link></>}>
    {next && <p role="status" className="sh-auth-success mb-4">Masuk atau buat akun untuk membuka halaman ini.</p>}
    <AuthForm action={login} submitLabel="Masuk" hiddenFields={next ? { next } : {}}>
      <Field label="Alamat email" name="email" type="email" autoComplete="email" />
      <Field label="Kata sandi" name="password" type="password" autoComplete="current-password" />
      <Link href="/reset-password" className="sh-auth-forgot sh-auth-inline-link">Lupa kata sandi?</Link>
    </AuthForm>
  </AuthPageShell>;
}
