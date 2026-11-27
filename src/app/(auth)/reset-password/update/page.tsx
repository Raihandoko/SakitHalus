import Link from "next/link";
import { AuthForm, Field } from "../../auth-form";
import { AuthPageShell } from "../../auth-page-shell";
import { updatePassword } from "../../actions";

export default function UpdatePasswordPage() {
  return <AuthPageShell eyebrow="Pengaturan keamanan" title="Buat kata sandi baru" description="Gunakan minimal 8 karakter dan pilih kata sandi yang hanya kamu gunakan di SikatHalus." footer={<>Butuh masuk? <Link href="/login">Kembali ke login</Link></>}>
    <AuthForm action={updatePassword} submitLabel="Simpan kata sandi">
      <Field label="Kata sandi baru" name="password" type="password" autoComplete="new-password" />
      <Field label="Ulangi kata sandi" name="confirmation" type="password" autoComplete="new-password" />
    </AuthForm>
  </AuthPageShell>;
}
