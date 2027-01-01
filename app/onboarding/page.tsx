"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const TIMEZONES = ["UTC", "America/New_York", "America/Los_Angeles", "Europe/London", "Asia/Kolkata", "Asia/Tokyo"];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(payload: Record<string, unknown>) {
    setPending(true);
    setError("");
    const response = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not save this step");
      return false;
    }
    return true;
  }

  async function onStep1(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (await submit({ step: 1, name: form.get("name"), timezone: form.get("timezone") })) {
      setStep(2);
    }
  }

  async function onStep2(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (
      await submit({
        step: 2,
        name: form.get("name"),
        url: form.get("url"),
        expectedStatus: Number(form.get("expectedStatus")),
        latencySlaMs: Number(form.get("latencySlaMs")),
        intervalMinutes: Number(form.get("intervalMinutes")),
      })
    ) {
      setStep(3);
    }
  }

  async function onStep3(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (
      await submit({
        step: 3,
        alertOnFailure: form.get("alertOnFailure") === "on",
        alertOnRecovery: form.get("alertOnRecovery") === "on",
        consecutiveFailuresToOpen: Number(form.get("consecutiveFailuresToOpen")),
      })
    ) {
      router.push("/dashboard");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="card w-full max-w-xl p-8">
        <p className="text-sm font-semibold text-[var(--accent)]">Step {step} of 3</p>
        <div className="mt-3 flex gap-2">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className={`h-1.5 flex-1 rounded-full ${item <= step ? "bg-[var(--accent)]" : "bg-[var(--line)]"}`}
            />
          ))}
        </div>
        {step === 1 ? (
          <form onSubmit={onStep1} className="mt-6">
            <h1 className="text-2xl font-semibold">Your profile</h1>
            <p className="muted mt-2 text-sm">Name and timezone are used on dashboards and the status page.</p>
            <label className="mt-6 block text-sm font-medium">Name
              <input className="input mt-2" name="name" required />
            </label>
            <label className="mt-4 block text-sm font-medium">Timezone
            <select className="select mt-2" name="timezone" defaultValue="UTC">
              {TIMEZONES.map((zone) => (
                <option key={zone}>{zone}</option>
              ))}
            </select>
            </label>
            {error ? <p className="mt-3 text-sm text-[var(--danger)]">{error}</p> : null}
            <button className="btn btn-primary mt-6" disabled={pending}>Continue</button>
          </form>
        ) : null}
        {step === 2 ? (
          <form onSubmit={onStep2} className="mt-6">
            <h1 className="text-2xl font-semibold">First monitor</h1>
            <p className="muted mt-2 text-sm">Add the endpoint you care about most.</p>
            <label className="mt-6 block text-sm font-medium">Name
              <input className="input mt-2" name="name" required placeholder="Payments API" />
            </label>
            <label className="mt-4 block text-sm font-medium">URL
              <input className="input mt-2" name="url" required placeholder="https://api.example.com/health" />
            </label>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="text-sm font-medium">Expected status
                <input className="input mt-2" name="expectedStatus" type="number" defaultValue={200} />
              </label>
              <label className="text-sm font-medium">SLA ms
                <input className="input mt-2" name="latencySlaMs" type="number" defaultValue={500} />
              </label>
              <label className="text-sm font-medium">Interval min
                <input className="input mt-2" name="intervalMinutes" type="number" defaultValue={5} />
              </label>
            </div>
            {error ? <p className="mt-3 text-sm text-[var(--danger)]">{error}</p> : null}
            <button className="btn btn-primary mt-6" disabled={pending}>Continue</button>
          </form>
        ) : null}
        {step === 3 ? (
          <form onSubmit={onStep3} className="mt-6">
            <h1 className="text-2xl font-semibold">Alert preferences</h1>
            <p className="muted mt-2 text-sm">Incidents open after consecutive failures and resolve on recovery.</p>
            <label className="mt-6 flex items-center gap-2 text-sm">
              <input type="checkbox" name="alertOnFailure" defaultChecked /> Alert when a monitor fails
            </label>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" name="alertOnRecovery" defaultChecked /> Alert when a monitor recovers
            </label>
            <label className="mt-4 block text-sm font-medium">Open incident after consecutive failures
              <input className="input mt-2" name="consecutiveFailuresToOpen" type="number" min={1} defaultValue={2} />
            </label>
            {error ? <p className="mt-3 text-sm text-[var(--danger)]">{error}</p> : null}
            <button className="btn btn-primary mt-6" disabled={pending}>Finish setup</button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
