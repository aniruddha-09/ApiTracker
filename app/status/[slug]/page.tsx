import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatPercent, uptimePercent } from "@/lib/metrics";

export default async function StatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await prisma.user.findUnique({
    where: { statusPageSlug: slug },
    include: {
      monitors: {
        include: {
          checks: {
            where: { startedAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } },
            orderBy: { startedAt: "asc" },
          },
          incidents: { orderBy: { openedAt: "desc" }, take: 8 },
        },
        orderBy: { name: "asc" },
      },
    },
  });
  if (!user) notFound();

  const incidents = user.monitors.flatMap((monitor) =>
    monitor.incidents.map((incident) => ({ ...incident, monitorName: monitor.name })),
  ).sort((a, b) => b.openedAt.getTime() - a.openedAt.getTime()).slice(0, 10);

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Status</p>
      <h1 className="mt-2 text-4xl font-semibold">{user.statusPageTitle ?? `${user.name ?? "ApiTracker"} status`}</h1>
      <p className="muted mt-2">90-day uptime for public monitors.</p>

      <div className="mt-8 space-y-4">
        {user.monitors.map((monitor) => {
          const days = Array.from({ length: 90 }, (_, index) => {
            const day = new Date();
            day.setUTCHours(0, 0, 0, 0);
            day.setUTCDate(day.getUTCDate() - (89 - index));
            const next = new Date(day);
            next.setUTCDate(day.getUTCDate() + 1);
            const checks = monitor.checks.filter((check) => check.startedAt >= day && check.startedAt < next);
            if (checks.length === 0) return { key: day.toISOString(), state: "empty" as const };
            const ok = checks.every((check) => check.success);
            return { key: day.toISOString(), state: ok ? "up" as const : "down" as const };
          });
          const uptime = uptimePercent(
            monitor.checks.filter((check) => check.success).length,
            monitor.checks.length,
          );
          const current = monitor.paused ? "Paused" : monitor.lastSuccess === false ? "Down" : monitor.lastSuccess ? "Operational" : "Pending";
          return (
            <div key={monitor.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{monitor.name}</p>
                  <p className="muted text-sm">{formatPercent(uptime)} uptime</p>
                </div>
                <span className={`badge ${current === "Operational" ? "badge-ok" : current === "Down" ? "badge-bad" : "badge-warn"}`}>
                  {current}
                </span>
              </div>
              <div className="mt-4 flex h-8 gap-[2px]">
                {days.map((day) => (
                  <span
                    key={day.key}
                    className="flex-1 rounded-sm"
                    style={{
                      background:
                        day.state === "up" ? "var(--ok)" : day.state === "down" ? "var(--danger)" : "var(--bg-soft)",
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card mt-8 p-5">
        <h2 className="font-semibold">Recent incidents</h2>
        {incidents.length === 0 ? (
          <p className="muted mt-3 text-sm">No incidents reported.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {incidents.map((incident) => (
              <li key={incident.id} className="border-t border-[var(--line)] pt-3">
                <p className="font-medium">{incident.title}</p>
                <p className="muted text-sm">{incident.monitorName} · {incident.status} · {incident.openedAt.toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
