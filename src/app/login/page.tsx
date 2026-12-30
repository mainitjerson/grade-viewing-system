import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { getAuthSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

async function LoginForm() {
  const session = await getAuthSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/");
  return <AuthForm />;
}
