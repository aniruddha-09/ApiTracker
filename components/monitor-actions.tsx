"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MonitorActions({
  id,
  paused,
}: {
  id: string;
  paused: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function runNow() {
    setPending(true);
    setMessage("");
    const response = await fetch(`/api/monitors/${id}/run`, { method: "POST" });
    const data = await response.json();
    setPending(false);
    setMessage(response.ok ? (data.outcome.success ? "Check passed" : data.outcome.error) : data.error);
    router.refresh();
  }

  async function togglePause() {
    await fetch(`/api/monitors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paused: !paused }),
    });
    router.refresh();
  }

  async function remove() {
    if (!confirm("Delete this monitor?")) return;
    await fetch(`/api/monitors/${id}`, { method: "DELETE" });
    router.push("/monitors");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className="btn btn-primary" onClick={runNow} disabled={pending || paused}>
        {pending ? "Running…" : "Run now"}
      </button>
      <button className="btn btn-ghost" onClick={togglePause}>{paused ? "Resume" : "Pause"}</button>
      <button className="btn btn-ghost" onClick={remove}>Delete</button>
      {message ? <span className="muted text-sm">{message}</span> : null}
    </div>
  );
}
