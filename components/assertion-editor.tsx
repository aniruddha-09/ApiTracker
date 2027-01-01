"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Assertion = { type: string; path?: string | null; expected?: string | null };

const TYPES = [
  "STATUS",
  "RESPONSE_TIME",
  "JSON_EQUALS",
  "JSON_EXISTS",
  "JSON_TYPE",
  "JSON_REGEX",
  "JSON_ARRAY_LENGTH",
];

export function AssertionEditor({
  monitorId,
  initial,
}: {
  monitorId: string;
  initial: Assertion[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Assertion[]>(initial);
  const [message, setMessage] = useState("");

  async function save() {
    const response = await fetch(`/api/monitors/${monitorId}/assertions`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assertions: rows }),
    });
    setMessage(response.ok ? "Assertions saved" : "Could not save assertions");
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">JSON contract assertions</h2>
        <button
          className="btn btn-ghost"
          onClick={() => setRows([...rows, { type: "JSON_EXISTS", path: "$.status", expected: "" }])}
        >
          Add rule
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {rows.map((row, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[180px_1fr_1fr_auto]">
            <select
              className="select"
              value={row.type}
              onChange={(event) => {
                const next = [...rows];
                next[index] = { ...row, type: event.target.value };
                setRows(next);
              }}
            >
              {TYPES.map((type) => <option key={type}>{type}</option>)}
            </select>
            <input
              className="input"
              placeholder="JSON path"
              value={row.path ?? ""}
              onChange={(event) => {
                const next = [...rows];
                next[index] = { ...row, path: event.target.value };
                setRows(next);
              }}
            />
            <input
              className="input"
              placeholder="Expected"
              value={row.expected ?? ""}
              onChange={(event) => {
                const next = [...rows];
                next[index] = { ...row, expected: event.target.value };
                setRows(next);
              }}
            />
            <button className="btn btn-ghost" onClick={() => setRows(rows.filter((_, i) => i !== index))}>
              Remove
            </button>
          </div>
        ))}
      </div>
      <button className="btn btn-primary mt-4" onClick={save}>Save assertions</button>
      {message ? <p className="muted mt-2 text-sm">{message}</p> : null}
    </div>
  );
}
