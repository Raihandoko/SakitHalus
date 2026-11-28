import Link from "next/link";
import { AuthForm, Field } from "../auth-form";
import { AuthPageShell } from "../auth-page-shell";
import { register } from "../actions";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const nextParam = next ? `?${new URLSearchParams({ next }).toString()}` : "";
  return <AuthPageShell eyebrow="Bergabung dengan SikatHalus" title="Buat akun baru" description="Satu akun untuk menemukan mitra cuci sepatu dan belanja perlengkapan perawatan." footer={<>Sudah punya akun? <Link href={`/login${nextParam}`}>Masuk</Link></>}>
    {next && <p role="status" className="sh-auth-success mb-4">Buat akun untuk membuka halaman ini. Kalau sudah punya akun, pilih Masuk.</p>}
    <AuthForm action={register} submitLabel="Buat akun" hiddenFields={next ? { next } : {}}>
      <Field label="Nama lengkap" name="name" autoComplete="name" />
      <Field label="Alamat email" name="email" type="email" autoComplete="email" />
      <Field label="Kata sandi (minimal 8 karakter)" name="password" type="password" autoComplete="new-password" />
    </AuthForm>
  </AuthPageShell>;
}
