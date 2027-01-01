import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { IncidentActions } from "@/components/incident-actions";

export default async function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;
  const incident = await prisma.incident.findFirst({
    where: { id, userId: session!.user.id },
    include: { monitor: true, events: { orderBy: { createdAt: "asc" } } },
  });
  if (!incident) notFound();

  return (
    <div className="space-y-6">
      <div>
        <p className="muted text-sm">{incident.monitor.name}</p>
        <h1 className="text-3xl font-semibold">{incident.title}</h1>
        <p className="muted mt-2">Opened {incident.openedAt.toLocaleString()} · {incident.status}</p>
      </div>
      <IncidentActions id={incident.id} status={incident.status} postmortem={incident.postmortem} />
      <div className="card p-5">
        <h2 className="font-semibold">Timeline</h2>
        <ol className="mt-4 space-y-4">
          {incident.events.map((event) => (
            <li key={event.id} className="border-l-2 border-[var(--accent)] pl-4">
              <p className="text-sm font-medium">{event.type}</p>
              <p className="muted text-sm">{event.message}</p>
              <p className="muted text-xs">{event.createdAt.toLocaleString()}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
