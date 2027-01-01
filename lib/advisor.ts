export type AdvisorCheck = {
  startedAt: Date;
  success: boolean;
  latencyMs: number | null;
};

export type AdvisorMonitor = {
  id: string;
  name: string;
  latencySlaMs: number;
  checks: AdvisorCheck[];
};

export type AdvisorInsight = {
  monitorId: string;
  monitorName: string;
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string;
};

function inRange(date: Date, start: Date, end: Date) {
  return date >= start && date < end;
}

export function buildAdvisorInsights(
  monitors: AdvisorMonitor[],
  now = new Date(),
): AdvisorInsight[] {
  const insights: AdvisorInsight[] = [];
  const day = 24 * 60 * 60 * 1000;
  const last24h = new Date(now.getTime() - day);
  const weekAgo = new Date(now.getTime() - 7 * day);
  const twoWeeksAgo = new Date(now.getTime() - 14 * day);

  for (const monitor of monitors) {
    const recent = monitor.checks.filter((check) => check.startedAt >= last24h);
    const failures = recent.filter((check) => !check.success).length;
    if (failures >= 3) {
      insights.push({
        monitorId: monitor.id,
        monitorName: monitor.name,
        severity: failures >= 6 ? "critical" : "warning",
        title: `Flaky: ${failures} failures in 24h`,
        detail: `${monitor.name} failed ${failures} checks in the last day. Inspect recent assertion diffs and upstream error rates.`,
      });
    }

    const thisWeek = monitor.checks.filter(
      (check) => inRange(check.startedAt, weekAgo, now) && check.latencyMs !== null,
    );
    const lastWeek = monitor.checks.filter(
      (check) =>
        inRange(check.startedAt, twoWeeksAgo, weekAgo) && check.latencyMs !== null,
    );
    const thisP95 = percentile(
      thisWeek.map((check) => check.latencyMs as number),
      95,
    );
    const lastP95 = percentile(
      lastWeek.map((check) => check.latencyMs as number),
      95,
    );
    if (thisP95 !== null && lastP95 !== null && lastP95 > 0) {
      const change = ((thisP95 - lastP95) / lastP95) * 100;
      if (change >= 20) {
        insights.push({
          monitorId: monitor.id,
          monitorName: monitor.name,
          severity: change >= 40 ? "critical" : "warning",
          title: `${monitor.name} p95 rose ${Math.round(change)}% this week`,
          detail: `p95 moved from ${Math.round(lastP95)} ms to ${Math.round(thisP95)} ms compared with the previous week.`,
        });
      }
    }

    const slaBreaches = recent.filter(
      (check) => check.latencyMs !== null && check.latencyMs > monitor.latencySlaMs,
    ).length;
    if (slaBreaches >= 3) {
      insights.push({
        monitorId: monitor.id,
        monitorName: monitor.name,
        severity: "warning",
        title: `${slaBreaches} SLA breaches in 24h`,
        detail: `${monitor.name} exceeded its ${monitor.latencySlaMs} ms latency budget ${slaBreaches} times today.`,
      });
    }
  }

  return insights.slice(0, 8);
}

function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = (p / 100) * (sorted.length - 1);
  const low = Math.floor(rank);
  const high = Math.ceil(rank);
  if (low === high) return sorted[low];
  const weight = rank - low;
  return sorted[low] * (1 - weight) + sorted[high] * weight;
}
