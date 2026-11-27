import Link from "next/link";
import { AuthForm, Field } from "../auth-form";
import { AuthPageShell } from "../auth-page-shell";
import { requestPasswordReset } from "../actions";

export default function ResetPasswordPage() {
  return <AuthPageShell eyebrow="Pemulihan akun" title="Reset kata sandi" description="Masukkan alamat email akunmu. Kami akan mengirim tautan untuk membuat kata sandi baru." footer={<>Ingat kata sandimu? <Link href="/login">Kembali masuk</Link></>}>
    <AuthForm action={requestPasswordReset} submitLabel="Kirim tautan reset"><Field label="Alamat email" name="email" type="email" autoComplete="email" /></AuthForm>
  </AuthPageShell>;
}
