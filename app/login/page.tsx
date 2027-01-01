"use client";

import Link from "next/link";
import { FormEvent, Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      redirect: false,
    });
    setPending(false);
    if (result?.error) {
      setError("Email or password is incorrect.");
      return;
    }
    router.push(params.get("from") || "/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card w-full max-w-md p-8">
      <h1 className="text-2xl font-semibold">Log in</h1>
      <p className="muted mt-2 text-sm">Use your ApiTracker account or the demo credentials.</p>
      <label className="mt-6 block text-sm font-medium">Email
        <input className="input mt-2" name="email" type="email" required />
      </label>
      <label className="mt-4 block text-sm font-medium">Password
        <input className="input mt-2" name="password" type="password" required />
      </label>
      {error ? <p className="mt-3 text-sm text-[var(--danger)]">{error}</p> : null}
      <button className="btn btn-primary mt-6 w-full" disabled={pending}>
        {pending ? "Signing in…" : "Log in"}
      </button>
      <p className="muted mt-4 text-sm">Demo: demo@apitracker.app / Demo@1234</p>
      <p className="muted mt-2 text-sm">
        No account? <Link href="/signup" className="text-[var(--accent)]">Sign up</Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Suspense fallback={<div className="skeleton h-80 w-full max-w-md" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
