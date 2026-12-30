"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, GraduationCap } from "lucide-react";
import { Brand } from "./Brand";

export function AuthForm({ register = false }: { register?: boolean }) {
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Unable to log in. Please try again.");
        return;
      }
      router.replace(result.redirectTo);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-top">
        <Brand />
      </div>
      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-mark">
            <GraduationCap size={25} />
          </div>
          <div className="eyebrow">
            <span /> STUDENT &amp; ADMIN PORTAL
          </div>
          <h1>{register ? "Get started" : "Welcome back"}</h1>
          <p>
            {register
              ? "Register your details to request portal access."
              : "Log in with your registered email and password to open your portal."}
          </p>
          {sent ? (
            <div className="auth-success">
              <CheckCircle2 size={21} />
              <div>
                <strong>Registration details received</strong>
                <p>
                  In the live system, an administrator reviews your email and sends your temporary password. This
                  demo does not submit your details.
                </p>
              </div>
            </div>
          ) : (
            <form
              onSubmit={register ? (e) => {
                e.preventDefault();
                setSent(true);
              } : handleLogin}
            >
              {register ? (
                <>
                  <label>
                    Email address
                    <input required type="email" autoComplete="email" placeholder="you@bulsu.edu.ph" />
                  </label>
                  <p className="form-help">
                    Your email address is your Student ID. An administrator will review it and send your temporary
                    password to this address.
                  </p>
                </>
              ) : (
                <>
                  <label>
                    Email address
                    <input required name="email" type="email" autoComplete="username" placeholder="you@bulsu.edu.ph" />
                  </label>
                  <label>
                    Password
                    <input required name="password" type="password" autoComplete="current-password" placeholder="Enter your password" />
                  </label>
                </>
              )}
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="primary-button auth-submit" type="submit" disabled={submitting}>
                {register ? "Register" : submitting ? "Signing in..." : "Log In"}
                <ArrowRight size={17} />
              </button>
            </form>
          )}
          <div className="auth-switch">
            {register ? (
              <>
                Already have an account? <Link href="/login">Log in</Link>
              </>
            ) : (
              <>
                First time here? <Link href="/register">Register with your email</Link>
              </>
            )}
          </div>
          {!register && <p className="demo-note">Use the email and password assigned to your account.</p>}
        </div>
      </main>
      <footer className="auth-footer">© 2024 Bulacan State University · Student Grade Viewing System</footer>
    </div>
  );
}
