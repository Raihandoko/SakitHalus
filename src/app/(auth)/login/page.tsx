import Link from "next/link";
import { AuthForm, Field } from "../auth-form";
import { AuthPageShell } from "../auth-page-shell";
import { login } from "../actions";

export default function LoginPage() {
  return <AuthPageShell eyebrow="Selamat datang kembali" title="Masuk ke akunmu" description="Masuk untuk melanjutkan pesanan dan menemukan layanan perawatan sepatu." footer={<>Belum punya akun? <Link href="/register">Daftar sekarang</Link></>}>
    <AuthForm action={login} submitLabel="Masuk">
      <Field label="Alamat email" name="email" type="email" autoComplete="email" />
      <Field label="Kata sandi" name="password" type="password" autoComplete="current-password" />
      <Link href="/reset-password" className="sh-auth-forgot sh-auth-inline-link">Lupa kata sandi?</Link>
    </AuthForm>
  </AuthPageShell>;
}
