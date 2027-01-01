import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/require-user";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const incidents = await prisma.incident.findMany({
    where: { userId },
    include: { monitor: { select: { id: true, name: true } }, events: { orderBy: { createdAt: "asc" } } },
    orderBy: { openedAt: "desc" },
  });
  return NextResponse.json({ incidents });
}
