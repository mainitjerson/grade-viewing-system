"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronDown, LockKeyhole, LogOut } from "lucide-react";
import { Brand } from "./Brand";
import { Avatar } from "./Avatar";

export function Header({ studentName }: { studentName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand light />
        <div className="top-actions">
          <span className="header-term">
            <CalendarDays size={15} /> A.Y. 2024–2025 <span>·</span> 1st Semester
          </span>
          <div className="header-divider" />
          <button className="profile-button" onClick={() => setOpen(!open)} aria-expanded={open}>
            <Avatar name={studentName} />
            <span className="profile-copy">
              <strong>{studentName}</strong>
              <small>Student</small>
            </span>
            <ChevronDown size={15} />
          </button>
          {open && (
            <div className="profile-menu">
              <Link href="/settings" onClick={() => setOpen(false)}>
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
      </div>
    </header>
  );
}
