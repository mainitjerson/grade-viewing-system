import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudentDashboard } from "@/components/StudentDashboard";
import { getAuthSession } from "@/lib/auth";

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <AuthenticatedDashboard />
    </Suspense>
  );
}

async function AuthenticatedDashboard() {
  const session = await getAuthSession();
  if (!session) redirect("/login");
  if (session.role === "admin") redirect("/admin");

  return <StudentDashboard studentName={session.name} />;
}
