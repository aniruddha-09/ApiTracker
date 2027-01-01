"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    };
    const response = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      setPending(false);
      setError(data.error ?? "Could not create account");
      return;
    }
    await signIn("credentials", {
      email: payload.email,
      password: payload.password,
      redirect: false,
    });
    router.push("/onboarding");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={onSubmit} className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-semibold">Create your account</h1>
        <p className="muted mt-2 text-sm">Personal workspace, isolated from every other user.</p>
        <label className="mt-6 block text-sm font-medium">Name
          <input className="input mt-2" name="name" required />
        </label>
        <label className="mt-4 block text-sm font-medium">Email
          <input className="input mt-2" name="email" type="email" required />
        </label>
        <label className="mt-4 block text-sm font-medium">Password
          <input className="input mt-2" name="password" type="password" minLength={8} required />
        </label>
        {error ? <p className="mt-3 text-sm text-[var(--danger)]">{error}</p> : null}
        <button className="btn btn-primary mt-6 w-full" disabled={pending}>
          {pending ? "Creating…" : "Sign up"}
        </button>
        <p className="muted mt-4 text-sm">
          Already registered? <Link href="/login" className="text-[var(--accent)]">Log in</Link>
        </p>
      </form>
    </div>
  );
}
