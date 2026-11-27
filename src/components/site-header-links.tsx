import Link from "next/link";
import { logout } from "@/app/(auth)/actions";
import { UserMenuClient } from "./user-menu-client";
import type { UserInfo } from "./site-header";

export function SiteHeaderLinks({ userInfo }: { userInfo: UserInfo | null }) {
  const role = userInfo?.role ?? null;
  const dashboard = role === "admin" ? "/admin" : role === "partner" ? "/partner" : null;
  return <div className="sh-sub-header-actions">
    {role === "customer" && <Link href="/pesanan-saya">Pesanan Saya</Link>}
    {userInfo && <UserMenuClient userInfo={userInfo} logoutAction={logout} />}
    {!userInfo && <><Link href="/pesanan-saya">Pesanan Saya</Link><Link className="sh-sub-login" href="/login">Masuk</Link><Link className="sh-sub-login" href="/register">Daftar <span aria-hidden="true">→</span></Link></>}
  </div>;
}
