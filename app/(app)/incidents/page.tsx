import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export default async function IncidentsPage() {
  const session = await auth();
  const incidents = await prisma.incident.findMany({
    where: { userId: session!.user.id },
    include: { monitor: true },
    orderBy: { openedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Incidents</h1>
      {incidents.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="muted">No incidents yet. Failures that persist will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {incidents.map((incident) => (
            <Link key={incident.id} href={`/incidents/${incident.id}`} className="card flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="font-medium">{incident.title}</p>
                <p className="muted text-sm">{incident.monitor.name} · {incident.openedAt.toLocaleString()}</p>
              </div>
              <span className={`badge ${incident.status === "RESOLVED" ? "badge-ok" : incident.status === "ACKNOWLEDGED" ? "badge-warn" : "badge-bad"}`}>
                {incident.status}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
