"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { type AppRole, roleHome } from "@/lib/auth/roles";
import type { UserInfo } from "./site-header";

const roleLabelMap: Record<AppRole, string> = {
  admin: "Admin",
  partner: "Mitra",
  customer: "Customer",
};

export function UserMenuClient({
  userInfo,
  logoutAction,
}: {
  userInfo: UserInfo;
  logoutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="sh-user-menu" ref={menuRef}>
      <button
        className="sh-user-trigger"
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <span className="sh-user-avatar">
          {userInfo.fullName.charAt(0).toUpperCase()}
        </span>
        <span className="sh-user-name">
          {userInfo.fullName.split(" ")[0]}
        </span>
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          aria-hidden="true"
          className={open ? "sh-chevron-up" : ""}
        >
          <path
            d="M1 1L5 5L9 1"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div className="sh-user-dropdown">
          <div className="sh-user-dropdown-header">
            <span className="sh-user-avatar-lg">
              {userInfo.fullName.charAt(0).toUpperCase()}
            </span>
            <div>
              <strong>{userInfo.fullName}</strong>
              <small>{roleLabelMap[userInfo.role]} SikatHalus</small>
              {userInfo.email && (
                <small className="sh-user-email">{userInfo.email}</small>
              )}
            </div>
          </div>
          <div className="sh-user-dropdown-links">
            {userInfo.role === "admin" && (
              <Link
                href="/admin"
                className="sh-dropdown-link sh-dropdown-admin"
                onClick={() => setOpen(false)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                Dashboard Admin
              </Link>
            )}
            <Link
              href={userInfo.role === "partner" ? roleHome.partner : "/account"}
              className="sh-dropdown-link"
              onClick={() => setOpen(false)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              {userInfo.role === "admin"
                ? "Profil Saya"
                : userInfo.role === "partner"
                  ? "Dashboard Mitra"
                  : "Akun Saya"}
            </Link>
            <Link
              href="/pesanan-saya"
              className="sh-dropdown-link"
              onClick={() => setOpen(false)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              Pesanan Saya
            </Link>
          </div>
          <div className="sh-user-dropdown-footer">
            <form action={logoutAction}>
              <button type="submit" className="sh-dropdown-logout">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                Keluar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
