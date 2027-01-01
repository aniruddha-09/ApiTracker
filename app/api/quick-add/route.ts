import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/require-user";
import { parseQuickAdd } from "@/lib/quick-add";
import { prisma } from "@/lib/prisma";
import { parseMonitorUrl } from "@/lib/ssrf";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  try {
    const parsed = parseQuickAdd(String(body.text ?? ""));
    parseMonitorUrl(parsed.url);
    const monitor = await prisma.monitor.create({
      data: {
        userId,
        name: parsed.name,
        url: parsed.url,
        method: parsed.method,
        expectedStatus: parsed.expectedStatus,
        latencySlaMs: parsed.latencySlaMs,
        intervalMinutes: parsed.intervalMinutes,
        assertions: {
          create: [
            { type: "STATUS", expected: String(parsed.expectedStatus) },
            { type: "RESPONSE_TIME", expected: String(parsed.latencySlaMs) },
          ],
        },
      },
    });
    return NextResponse.json({ monitor, parsed }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not parse monitor" },
      { status: 400 },
    );
  }
}
