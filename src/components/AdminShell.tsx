"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronDown, LockKeyhole, LogOut, Menu } from "lucide-react";
import { Brand } from "./Brand";
import { adminNav } from "@/lib/admin-data";

export function AdminShell({ children, adminName }: { children: React.ReactNode; adminName: string }) {
  const pathname = usePathname();
  const current = adminNav.find((n) => n.path === pathname) || adminNav[0];
  const [mobileNav, setMobileNav] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const adminInitials = adminName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <Brand light />
        <div className="admin-label">ADMINISTRATOR</div>
        <nav>
          {adminNav.map(({ label, icon: Icon, path }) => (
            <Link
              key={path}
              href={path}
              className={current.label === label ? "admin-active" : ""}
              onClick={() => setMobileNav(false)}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link href="/admin">
            <ArrowLeft size={16} /> Admin dashboard
          </Link>
          <form action="/api/auth/logout" method="post">
            <button type="submit">
              <LogOut size={16} /> Log out
            </button>
          </form>
        </div>
      </aside>

      <div className="admin-content">
        <header className="admin-topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle menu">
            <Menu size={21} />
          </button>
          <span>
            Student Grade Viewing System <span className="admin-top-sep">/</span> <strong>Administration</strong>
          </span>
          <div className="admin-profile">
            <button
              type="button"
              className="admin-profile-button"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-expanded={profileOpen}
              aria-haspopup="true"
              aria-label="Account menu"
            >
              <span className="admin-avatar">{adminInitials}</span>
              <span className="admin-profile-copy">
                <strong>{adminName}</strong>
                <small>Administrator</small>
              </span>
              <ChevronDown size={15} />
            </button>
            {profileOpen && (
              <div className="profile-menu">
                <Link href="/admin/settings" onClick={() => setProfileOpen(false)}>
                  <LockKeyhole size={15} /> Account settings
                </Link>
                <form action="/api/auth/logout" method="post">
                  <button type="submit">
                    <LogOut size={15} /> Log out
                  </button>
                </form>
              </div>
            )}
          </div>
        </header>

        <main className="admin-main">
          <div className="breadcrumb">
            Administration <span>/</span> <strong>{current.label}</strong>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
