"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function IncidentActions({
  id,
  status,
  postmortem,
}: {
  id: string;
  status: string;
  postmortem: string | null;
}) {
  const router = useRouter();
  const [notes, setNotes] = useState(postmortem ?? "");

  async function patch(body: Record<string, unknown>) {
    await fetch(`/api/incidents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    router.refresh();
  }

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap gap-2">
        {status === "OPEN" ? (
          <button className="btn btn-ghost" onClick={() => patch({ action: "acknowledge" })}>Acknowledge</button>
        ) : null}
        {status !== "RESOLVED" ? (
          <button className="btn btn-primary" onClick={() => patch({ action: "resolve" })}>Resolve</button>
        ) : null}
      </div>
      <label className="block text-sm font-medium">Postmortem notes
        <textarea className="textarea mt-2 min-h-32" value={notes} onChange={(event) => setNotes(event.target.value)} />
      </label>
      <button className="btn btn-ghost" onClick={() => patch({ postmortem: notes })}>Save notes</button>
    </div>
  );
}
