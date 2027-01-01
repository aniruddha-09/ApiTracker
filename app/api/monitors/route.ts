import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/require-user";
import { parseMonitorPayload } from "@/lib/monitor-input";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const monitors = await prisma.monitor.findMany({
    where: { userId },
    include: { assertions: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ monitors });
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const payload = parseMonitorPayload(await request.json());
    const monitor = await prisma.monitor.create({
      data: {
        userId,
        name: payload.name,
        url: payload.url,
        method: payload.method,
        headers: payload.headers,
        body: payload.body,
        expectedStatus: payload.expectedStatus,
        latencySlaMs: payload.latencySlaMs,
        intervalMinutes: payload.intervalMinutes,
        tags: payload.tags,
        paused: payload.paused,
        assertions: {
          create: [
            { type: "STATUS", expected: String(payload.expectedStatus) },
            { type: "RESPONSE_TIME", expected: String(payload.latencySlaMs) },
          ],
        },
      },
      include: { assertions: true },
    });
    return NextResponse.json({ monitor }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not create monitor" },
      { status: 400 },
    );
  }
}
