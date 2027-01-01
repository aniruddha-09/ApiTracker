"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function QuickAdd() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/quick-add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: form.get("text") }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not add monitor");
      return;
    }
    router.push(`/monitors/${data.monitor.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card p-4">
      <label className="text-sm font-medium">Quick add</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          className="input"
          name="text"
          placeholder="monitor https://api.example.com/health every 5 min expect 200 under 300ms"
        />
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {error ? <p className="mt-2 text-sm text-[var(--danger)]">{error}</p> : null}
    </form>
  );
}
