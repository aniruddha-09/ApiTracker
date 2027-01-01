import { prisma } from "./prisma";
import { p50, p95, uptimePercent } from "./metrics";
import { buildAdvisorInsights } from "./advisor";

export async function getDashboardData(userId: string) {
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const monitors = await prisma.monitor.findMany({
    where: { userId },
    include: {
      checks: {
        where: { startedAt: { gte: since } },
        orderBy: { startedAt: "asc" },
      },
      incidents: {
        where: { status: { in: ["OPEN", "ACKNOWLEDGED"] } },
      },
    },
    orderBy: { name: "asc" },
  });

  const allChecks = monitors.flatMap((monitor) => monitor.checks);
  const successes = allChecks.filter((check) => check.success).length;
  const latencies = allChecks
    .map((check) => check.latencyMs)
    .filter((value): value is number => value !== null);
  const slaBreaches = monitors.reduce((count, monitor) => {
    return (
      count +
      monitor.checks.filter(
        (check) => check.latencyMs !== null && check.latencyMs > monitor.latencySlaMs,
      ).length
    );
  }, 0);

  const statusCounts: Record<string, number> = {};
  for (const check of allChecks) {
    const key = check.statusCode ? String(check.statusCode) : "error";
    statusCounts[key] = (statusCounts[key] ?? 0) + 1;
  }

  const heatmap = Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: 24 }, (_, hour) => ({ day, hour, breaches: 0, total: 0 })),
  );
  for (const monitor of monitors) {
    for (const check of monitor.checks) {
      const day = check.startedAt.getUTCDay();
      const hour = check.startedAt.getUTCHours();
      heatmap[day][hour].total += 1;
      if (check.latencyMs !== null && check.latencyMs > monitor.latencySlaMs) {
        heatmap[day][hour].breaches += 1;
      }
    }
  }

  return {
    kpis: {
      uptime: uptimePercent(successes, allChecks.length),
      p95: p95(latencies),
      openIncidents: monitors.reduce((sum, monitor) => sum + monitor.incidents.length, 0),
      slaBreaches,
    },
    monitors: monitors.map((monitor) => {
      const checks = monitor.checks;
      const ok = checks.filter((check) => check.success).length;
      const values = checks
        .map((check) => check.latencyMs)
        .filter((value): value is number => value !== null);
      return {
        id: monitor.id,
        name: monitor.name,
        url: monitor.url,
        paused: monitor.paused,
        lastSuccess: monitor.lastSuccess,
        lastLatencyMs: monitor.lastLatencyMs,
        uptime: uptimePercent(ok, checks.length),
        p50: p50(values),
        p95: p95(values),
        strip: checks.slice(-48).map((check) => ({
          success: check.success,
          startedAt: check.startedAt.toISOString(),
        })),
        series: checks.slice(-80).map((check) => ({
          t: check.startedAt.toISOString(),
          latency: check.latencyMs,
          p50: p50(values),
          p95: p95(values),
        })),
      };
    }),
    statusCounts,
    heatmap,
    insights: buildAdvisorInsights(
      monitors.map((monitor) => ({
        id: monitor.id,
        name: monitor.name,
        latencySlaMs: monitor.latencySlaMs,
        checks: monitor.checks.map((check) => ({
          startedAt: check.startedAt,
          success: check.success,
          latencyMs: check.latencyMs,
        })),
      })),
    ),
  };
}
