import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/require-user";
import { parseMonitorPayload } from "@/lib/monitor-input";

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));

  if (body.step === 1) {
    const name = String(body.name ?? "").trim();
    const timezone = String(body.timezone ?? "UTC").trim() || "UTC";
    if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
    await prisma.user.update({ where: { id: user.id }, data: { name, timezone } });
    return NextResponse.json({ ok: true });
  }

  if (body.step === 2) {
    try {
      const payload = parseMonitorPayload({
        name: body.name,
        url: body.url,
        method: body.method ?? "GET",
        expectedStatus: Number(body.expectedStatus ?? 200),
        latencySlaMs: Number(body.latencySlaMs ?? user.defaultSlaMs),
        intervalMinutes: Number(body.intervalMinutes ?? 5),
        headers: {},
        tags: [],
      });
      const monitor = await prisma.monitor.create({
        data: {
          userId: user.id,
          ...payload,
          assertions: {
            create: [
              { type: "STATUS", expected: String(payload.expectedStatus) },
              { type: "RESPONSE_TIME", expected: String(payload.latencySlaMs) },
            ],
          },
        },
      });
      return NextResponse.json({ monitor });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Could not create monitor" },
        { status: 400 },
      );
    }
  }

  if (body.step === 3) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        alertOnFailure: Boolean(body.alertOnFailure),
        alertOnRecovery: Boolean(body.alertOnRecovery),
        consecutiveFailuresToOpen: Math.max(1, Number(body.consecutiveFailuresToOpen ?? 2)),
        onboardingComplete: true,
        statusPageSlug: user.statusPageSlug ?? `status-${user.id.slice(-8)}`,
        statusPageTitle: user.statusPageTitle ?? `${user.name ?? "ApiTracker"} status`,
      },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown step" }, { status: 400 });
}
