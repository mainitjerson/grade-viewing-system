"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, LockKeyhole } from "lucide-react";
import { StudentLayout } from "@/components/StudentLayout";

export function AccountSettings({ studentName }: { studentName: string }) {
  const [saved, setSaved] = useState(false);

  return (
    <StudentLayout studentName={studentName}>
      <main className="page-wrap settings-page">
        <div className="breadcrumb">
          <Link href="/">My Dashboard</Link> <span>/</span> <strong>Account settings</strong>
        </div>
        <div className="eyebrow">
          <span /> YOUR ACCOUNT
        </div>
        <h1>Account settings</h1>
        <p>Keep your account secure by updating your password.</p>
        <section className="settings-panel">
          <div className="settings-panel-heading">
            <span className="settings-icon">
              <LockKeyhole size={18} />
            </span>
            <div>
              <h2>Change password</h2>
              <p>Choose a strong password to protect your account.</p>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSaved(true);
            }}
          >
            <label>
              Current password
              <input type="password" required placeholder="Enter current password" />
            </label>
            <label>
              New password
              <input type="password" required minLength={8} placeholder="At least 8 characters" />
            </label>
            <button className="primary-button">Update password</button>
            {saved && (
              <span className="saved-message">
                <Check size={15} /> Demo only — password was not changed.
              </span>
            )}
          </form>
        </section>
      </main>
    </StudentLayout>
  );
}
