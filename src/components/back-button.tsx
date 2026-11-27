"use client";

import { useRouter } from "next/navigation";

export function BackButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  return <button type="button" className={className} onClick={() => {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }} aria-label="Kembali ke halaman sebelumnya"><span aria-hidden="true">←</span> Kembali</button>;
}
