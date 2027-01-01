"use client";

import { FormEvent, useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/components/theme-provider";

type UserSettings = {
  name: string | null;
  email: string;
  timezone: string;
  theme: "LIGHT" | "DARK" | "SYSTEM";
  defaultSlaMs: number;
  statusPageSlug: string | null;
  statusPageTitle: string | null;
};

export default function SettingsPage() {
  const { setTheme } = useTheme();
  const router = useRouter();
  const [user, setUser] = useState<UserSettings | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((response) => response.json())
      .then((data) => setUser(data.user));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      name: form.get("name"),
      email: form.get("email"),
      timezone: form.get("timezone"),
      theme: form.get("theme"),
      defaultSlaMs: Number(form.get("defaultSlaMs")),
      statusPageSlug: form.get("statusPageSlug"),
      statusPageTitle: form.get("statusPageTitle"),
      currentPassword: form.get("currentPassword"),
      newPassword: form.get("newPassword") || undefined,
    };
    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "Could not save settings");
      return;
    }
    setUser(data.user);
    setTheme(data.user.theme);
    setMessage("Settings saved");
  }

  if (!user) {
    return <div className="skeleton h-96" />;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Settings</h1>
      <form onSubmit={save} className="card space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Name
            <input className="input mt-2" name="name" defaultValue={user.name ?? ""} />
          </label>
          <label className="text-sm font-medium">Email
            <input className="input mt-2" name="email" type="email" defaultValue={user.email} />
          </label>
          <label className="text-sm font-medium">Timezone
            <input className="input mt-2" name="timezone" defaultValue={user.timezone} />
          </label>
          <label className="text-sm font-medium">Theme
            <select className="select mt-2" name="theme" defaultValue={user.theme}>
              <option value="SYSTEM">System</option>
              <option value="LIGHT">Light</option>
              <option value="DARK">Dark</option>
            </select>
          </label>
          <label className="text-sm font-medium">Default SLA ms
            <input className="input mt-2" name="defaultSlaMs" type="number" defaultValue={user.defaultSlaMs} />
          </label>
          <label className="text-sm font-medium">Status page slug
            <input className="input mt-2" name="statusPageSlug" defaultValue={user.statusPageSlug ?? ""} />
          </label>
        </div>
        <label className="block text-sm font-medium">Status page title
          <input className="input mt-2" name="statusPageTitle" defaultValue={user.statusPageTitle ?? ""} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Current password
            <input className="input mt-2" name="currentPassword" type="password" />
          </label>
          <label className="text-sm font-medium">New password
            <input className="input mt-2" name="newPassword" type="password" />
          </label>
        </div>
        <button className="btn btn-primary">Save settings</button>
        {message ? <p className="muted text-sm">{message}</p> : null}
      </form>

      <div className="card space-y-3 p-6">
        <h2 className="font-semibold">Account data</h2>
        <a className="btn btn-ghost" href="/api/account/export">Export JSON</a>
        <button
          className="btn btn-ghost"
          onClick={async () => {
            if (!confirm("Reset monitors, checks, and incidents?")) return;
            await fetch("/api/account/reset", { method: "POST" });
            router.push("/onboarding");
          }}
        >
          Reset account data
        </button>
        <button
          className="btn btn-danger"
          onClick={async () => {
            if (!confirm("Delete this account permanently?")) return;
            await fetch("/api/account/delete", { method: "POST" });
            await signOut({ callbackUrl: "/" });
          }}
        >
          Delete account
        </button>
      </div>
    </div>
  );
}
