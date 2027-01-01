import Link from "next/link";
import { auth } from "@/auth";
import { getDashboardData } from "@/lib/dashboard";
import { formatMs, formatPercent } from "@/lib/metrics";
import { Heatmap, LatencyChart, StatusDonut, UptimeStrip } from "@/components/charts";
import { QuickAdd } from "@/components/quick-add";

export default async function DashboardPage() {
  const session = await auth();
  const data = await getDashboardData(session!.user.id);

  if (data.monitors.length === 0) {
    return (
      <div className="card p-10 text-center">
        <h1 className="text-2xl font-semibold">No monitors yet</h1>
        <p className="muted mt-2">Create a monitor to start collecting uptime and latency.</p>
        <Link href="/monitors/new" className="btn btn-primary mt-6">Add a monitor</Link>
      </div>
    );
  }

  const series = data.monitors[0]?.series ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Dashboard</h1>
          <p className="muted mt-1">Last 14 days of checks across your monitors.</p>
        </div>
        <Link href="/monitors/new" className="btn btn-primary">New monitor</Link>
      </div>

      <QuickAdd />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Overall uptime", formatPercent(data.kpis.uptime)],
          ["p95 latency", formatMs(data.kpis.p95)],
          ["Open incidents", String(data.kpis.openIncidents)],
          ["SLA breaches", String(data.kpis.slaBreaches)],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="muted text-sm">{label}</p>
            <p className="mt-2 text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="card p-5">
          <h2 className="font-semibold">Latency with p50 / p95</h2>
          <LatencyChart data={series} />
        </div>
        <div className="card p-5">
          <h2 className="font-semibold">Status codes</h2>
          <StatusDonut counts={data.statusCounts} />
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold">SLA breach heatmap</h2>
        <p className="muted mb-4 text-sm">UTC hour by weekday.</p>
        <Heatmap cells={data.heatmap} />
      </div>

      <div className="card p-5">
        <h2 className="font-semibold">Monitor uptime</h2>
        <div className="mt-4 space-y-4">
          {data.monitors.map((monitor) => (
            <Link key={monitor.id} href={`/monitors/${monitor.id}`} className="block rounded-xl border border-[var(--line)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{monitor.name}</p>
                  <p className="muted text-sm">{monitor.url}</p>
                </div>
                <div className="text-right text-sm">
                  <p>{formatPercent(monitor.uptime)}</p>
                  <p className="muted">p95 {formatMs(monitor.p95)}</p>
                </div>
              </div>
              <div className="mt-3">
                <UptimeStrip points={monitor.strip} />
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold">Reliability advisor</h2>
        {data.insights.length === 0 ? (
          <p className="muted mt-3 text-sm">No reliability issues stood out in your recent checks.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {data.insights.map((insight) => (
              <li key={insight.title} className="rounded-xl border border-[var(--line)] p-4">
                <p className="font-medium">{insight.title}</p>
                <p className="muted mt-1 text-sm">{insight.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
