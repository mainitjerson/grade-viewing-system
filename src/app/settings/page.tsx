import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AccountSettings } from "@/components/AccountSettings";
import { getAuthSession } from "@/lib/auth";

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <AuthenticatedSettings />
    </Suspense>
  );
}

async function AuthenticatedSettings() {
  const session = await getAuthSession();
  if (!session) redirect("/login");
  if (session.role !== "student") redirect("/admin");

  return <AccountSettings studentName={session.name} />;
}
