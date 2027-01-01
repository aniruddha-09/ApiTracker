import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatMs } from "@/lib/metrics";
import { MonitorForm } from "@/components/monitor-form";
import { MonitorActions } from "@/components/monitor-actions";
import { AssertionEditor } from "@/components/assertion-editor";
import { LatencyChart } from "@/components/charts";
import { p50, p95 } from "@/lib/metrics";

export default async function MonitorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;
  const monitor = await prisma.monitor.findFirst({
    where: { id, userId: session!.user.id },
    include: {
      assertions: true,
      checks: { orderBy: { startedAt: "desc" }, take: 50 },
    },
  });
  if (!monitor) notFound();

  const series = [...monitor.checks].reverse().map((check) => ({
    t: check.startedAt.toISOString(),
    latency: check.latencyMs,
    p50: p50(monitor.checks.map((item) => item.latencyMs).filter((value): value is number => value !== null)),
    p95: p95(monitor.checks.map((item) => item.latencyMs).filter((value): value is number => value !== null)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{monitor.name}</h1>
          <p className="muted mt-1">{monitor.method} {monitor.url}</p>
        </div>
        <MonitorActions id={monitor.id} paused={monitor.paused} />
      </div>

      <div className="card p-5">
        <h2 className="font-semibold">Latency</h2>
        <LatencyChart data={series} />
      </div>

      <AssertionEditor
        monitorId={monitor.id}
        initial={monitor.assertions.map((assertion) => ({
          type: assertion.type,
          path: assertion.path,
          expected: assertion.expected,
        }))}
      />

      <div className="card overflow-x-auto p-5">
        <h2 className="font-semibold">Check log</h2>
        {monitor.checks.length === 0 ? (
          <p className="muted mt-3 text-sm">No checks yet. Run one now to collect a sample.</p>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="muted">
              <tr>
                <th className="py-2">Time</th>
                <th>Result</th>
                <th>Status</th>
                <th>Latency</th>
                <th>Assertions</th>
              </tr>
            </thead>
            <tbody>
              {monitor.checks.map((check) => {
                const results = Array.isArray(check.assertionResults) ? check.assertionResults : [];
                return (
                  <tr key={check.id} className="border-t border-[var(--line)] align-top">
                    <td className="py-3">{check.startedAt.toLocaleString()}</td>
                    <td>{check.success ? "Pass" : "Fail"}</td>
                    <td>{check.statusCode ?? "—"}</td>
                    <td>{formatMs(check.latencyMs)}</td>
                    <td>
                      <ul className="space-y-1">
                        {results.map((result, index) => {
                          const row = result as { passed?: boolean; diff?: string };
                          return (
                            <li key={index} className={row.passed ? "text-[var(--ok)]" : "text-[var(--danger)]"}>
                              {row.diff}
                            </li>
                          );
                        })}
                        {check.error && results.length === 0 ? <li>{check.error}</li> : null}
                      </ul>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <MonitorForm monitor={monitor} />
    </div>
  );
}
