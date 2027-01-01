import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/require-user";

export async function POST() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await prisma.monitor.deleteMany({ where: { userId } });
  await prisma.user.update({
    where: { id: userId },
    data: { onboardingComplete: false },
  });
  return NextResponse.json({ ok: true });
}
