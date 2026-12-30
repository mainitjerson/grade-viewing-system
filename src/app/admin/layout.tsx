import { Suspense } from "react";
import { AdminShell } from "@/components/AdminShell";
import { getAuthSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AuthenticatedAdminLayout>{children}</AuthenticatedAdminLayout>
    </Suspense>
  );
}

async function AuthenticatedAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAuthSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/");

  return <AdminShell adminName={session.name}>{children}</AdminShell>;
}
