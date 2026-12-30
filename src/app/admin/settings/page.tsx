import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export default function AdminSettingsPage() {
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span /> ADMIN DASHBOARD
          </div>
          <h1>Settings</h1>
          <p>Manage your administrator account.</p>
        </div>
      </div>

      <section className="admin-table-card admin-settings">
        <h2>Account settings</h2>
        <p>Manage your account security and preferences.</p>
        <Link className="secondary-button" href="/settings">
          <LockKeyhole size={16} /> Change password
        </Link>
      </section>
    </>
  );
}
