import Link from "next/link";
import { AuthForm, Field } from "../auth-form";
import { AuthPageShell } from "../auth-page-shell";
import { register } from "../actions";

export default function RegisterPage() {
  return <AuthPageShell eyebrow="Bergabung dengan SikatHalus" title="Buat akun baru" description="Satu akun untuk menemukan mitra cuci sepatu dan belanja perlengkapan perawatan." footer={<>Sudah punya akun? <Link href="/login">Masuk</Link></>}>
    <AuthForm action={register} submitLabel="Buat akun">
      <Field label="Nama lengkap" name="name" autoComplete="name" />
      <Field label="Alamat email" name="email" type="email" autoComplete="email" />
      <Field label="Kata sandi (minimal 8 karakter)" name="password" type="password" autoComplete="new-password" />
    </AuthForm>
  </AuthPageShell>;
}
