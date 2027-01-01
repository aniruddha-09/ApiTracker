"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"];

export function MonitorForm({
  monitor,
}: {
  monitor?: {
    id: string;
    name: string;
    url: string;
    method: string;
    headers: unknown;
    body: string | null;
    expectedStatus: number;
    latencySlaMs: number;
    intervalMinutes: number;
    tags: string[];
  };
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    let headers = {};
    try {
      headers = JSON.parse(String(form.get("headers") || "{}"));
    } catch {
      setPending(false);
      setError("Headers must be valid JSON");
      return;
    }
    const payload = {
      name: form.get("name"),
      url: form.get("url"),
      method: form.get("method"),
      headers,
      body: String(form.get("body") || "") || null,
      expectedStatus: Number(form.get("expectedStatus")),
      latencySlaMs: Number(form.get("latencySlaMs")),
      intervalMinutes: Number(form.get("intervalMinutes")),
      tags: String(form.get("tags") || "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };
    const response = await fetch(monitor ? `/api/monitors/${monitor.id}` : "/api/monitors", {
      method: monitor ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not save monitor");
      return;
    }
    router.push(`/monitors/${data.monitor.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Name
          <input className="input mt-2" name="name" required defaultValue={monitor?.name} />
        </label>
        <label className="text-sm font-medium">Method
          <select className="select mt-2" name="method" defaultValue={monitor?.method ?? "GET"}>
            {METHODS.map((method) => <option key={method}>{method}</option>)}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium">URL
        <input className="input mt-2" name="url" required defaultValue={monitor?.url} />
      </label>
      <label className="block text-sm font-medium">Headers (JSON)
        <textarea className="textarea mt-2 min-h-24" name="headers" defaultValue={JSON.stringify(monitor?.headers ?? {}, null, 2)} />
      </label>
      <label className="block text-sm font-medium">JSON body
        <textarea className="textarea mt-2 min-h-24" name="body" defaultValue={monitor?.body ?? ""} />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-medium">Expected status
          <input className="input mt-2" name="expectedStatus" type="number" defaultValue={monitor?.expectedStatus ?? 200} />
        </label>
        <label className="text-sm font-medium">Latency SLA ms
          <input className="input mt-2" name="latencySlaMs" type="number" defaultValue={monitor?.latencySlaMs ?? 500} />
        </label>
        <label className="text-sm font-medium">Interval minutes
          <input className="input mt-2" name="intervalMinutes" type="number" defaultValue={monitor?.intervalMinutes ?? 5} />
        </label>
      </div>
      <label className="block text-sm font-medium">Tags
        <input className="input mt-2" name="tags" defaultValue={monitor?.tags.join(", ") ?? ""} placeholder="prod, payments" />
      </label>
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save monitor"}</button>
    </form>
  );
}
