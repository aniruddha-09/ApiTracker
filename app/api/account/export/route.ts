import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/require-user";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const monitors = await prisma.monitor.findMany({
    where: { userId: user.id },
    include: {
      assertions: true,
      checks: { orderBy: { startedAt: "desc" }, take: 500 },
      incidents: { include: { events: true } },
    },
  });

  const payload = {
    exportedAt: new Date().toISOString(),
    user: {
      email: user.email,
      name: user.name,
      timezone: user.timezone,
      theme: user.theme,
      defaultSlaMs: user.defaultSlaMs,
      statusPageSlug: user.statusPageSlug,
      statusPageTitle: user.statusPageTitle,
    },
    monitors,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": "attachment; filename=apitracker-export.json",
    },
  });
}
