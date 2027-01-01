import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/require-user";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const incident = await prisma.incident.findFirst({
    where: { id, userId },
    include: { monitor: true, events: { orderBy: { createdAt: "asc" } } },
  });
  if (!incident) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ incident });
}

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const incident = await prisma.incident.findFirst({ where: { id, userId } });
  if (!incident) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const data: {
    status?: "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
    acknowledgedAt?: Date;
    resolvedAt?: Date | null;
    postmortem?: string | null;
  } = {};
  const events: { type: string; message: string }[] = [];

  if (body.action === "acknowledge" && incident.status === "OPEN") {
    data.status = "ACKNOWLEDGED";
    data.acknowledgedAt = new Date();
    events.push({ type: "acknowledged", message: "Incident acknowledged" });
  }
  if (body.action === "resolve" && incident.status !== "RESOLVED") {
    data.status = "RESOLVED";
    data.resolvedAt = new Date();
    events.push({ type: "resolved", message: "Incident resolved manually" });
  }
  if (typeof body.postmortem === "string") {
    data.postmortem = body.postmortem;
    events.push({ type: "postmortem", message: "Postmortem notes updated" });
  }

  const updated = await prisma.incident.update({
    where: { id },
    data: {
      ...data,
      events: events.length ? { create: events } : undefined,
    },
    include: { monitor: true, events: { orderBy: { createdAt: "asc" } } },
  });
  return NextResponse.json({ incident: updated });
}
