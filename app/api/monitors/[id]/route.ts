import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/require-user";
import { parseMonitorPayload } from "@/lib/monitor-input";

type Params = { params: Promise<{ id: string }> };

async function ownedMonitor(userId: string, id: string) {
  return prisma.monitor.findFirst({
    where: { id, userId },
    include: { assertions: true },
  });
}

export async function GET(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const monitor = await ownedMonitor(userId, id);
  if (!monitor) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ monitor });
}

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await ownedMonitor(userId, id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  if (typeof body.paused === "boolean" && Object.keys(body).length === 1) {
    const monitor = await prisma.monitor.update({
      where: { id },
      data: { paused: body.paused },
      include: { assertions: true },
    });
    return NextResponse.json({ monitor });
  }

  try {
    const payload = parseMonitorPayload({
      name: body.name ?? existing.name,
      url: body.url ?? existing.url,
      method: body.method ?? existing.method,
      headers: body.headers ?? existing.headers,
      body: body.body === undefined ? existing.body : body.body,
      expectedStatus: body.expectedStatus ?? existing.expectedStatus,
      latencySlaMs: body.latencySlaMs ?? existing.latencySlaMs,
      intervalMinutes: body.intervalMinutes ?? existing.intervalMinutes,
      tags: body.tags ?? existing.tags,
      paused: body.paused ?? existing.paused,
    });
    const monitor = await prisma.monitor.update({
      where: { id },
      data: payload,
      include: { assertions: true },
    });
    return NextResponse.json({ monitor });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update monitor" },
      { status: 400 },
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await ownedMonitor(userId, id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.monitor.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
