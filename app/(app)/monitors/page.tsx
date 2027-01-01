import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatMs } from "@/lib/metrics";

export default async function MonitorsPage() {
  const session = await auth();
  const monitors = await prisma.monitor.findMany({
    where: { userId: session!.user.id },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Monitors</h1>
        <Link href="/monitors/new" className="btn btn-primary">New monitor</Link>
      </div>
      {monitors.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="muted">No monitors yet. Add one to start checking.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {monitors.map((monitor) => (
            <Link key={monitor.id} href={`/monitors/${monitor.id}`} className="card flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="font-medium">{monitor.name}</p>
                <p className="muted text-sm">{monitor.method} {monitor.url}</p>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className={`badge ${monitor.paused ? "badge-warn" : monitor.lastSuccess === false ? "badge-bad" : "badge-ok"}`}>
                  {monitor.paused ? "Paused" : monitor.lastSuccess === false ? "Down" : monitor.lastSuccess ? "Up" : "Pending"}
                </span>
                <span className="muted">{formatMs(monitor.lastLatencyMs)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
