import Link from "next/link";
import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-sm text-[#04211d]">
            AT
          </span>
          ApiTracker
        </div>
        <div className="flex gap-3">
          {session ? (
            <Link className="btn btn-primary" href="/dashboard">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link className="btn btn-ghost" href="/login">
                Log in
              </Link>
              <Link className="btn btn-primary" href="/signup">
                Start monitoring
              </Link>
            </>
          )}
        </div>
      </header>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            API reliability
          </p>
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-6xl">
            Catch downtime, latency drift, and broken JSON contracts.
          </h1>
          <p className="muted mt-6 max-w-xl text-lg leading-8">
            ApiTracker checks your endpoints, stores assertion diffs, opens incidents after
            consecutive failures, and publishes a public status page your customers can trust.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href="/signup">
              Create an account
            </Link>
            <Link className="btn btn-ghost" href="/login">
              View the demo
            </Link>
          </div>
        </div>
        <div className="card p-6">
          <p className="muted text-sm">What you get</p>
          <ul className="mt-4 space-y-4 text-sm leading-6">
            <li>Uptime and p95 latency across every monitor</li>
            <li>JSON path equals, exists, type, regex, and array length rules</li>
            <li>SSRF-safe checks with timeouts and scheduled runs</li>
            <li>Incident timelines, acknowledgements, and postmortems</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
