import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/require-user";
import { assertionSchema } from "@/lib/validators";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const monitor = await prisma.monitor.findFirst({ where: { id, userId } });
  if (!monitor) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = assertionSchema.array().max(20).safeParse(body?.assertions);
  if (!parsed.success) {
    return NextResponse.json({ error: "Assertions are invalid" }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.assertion.deleteMany({ where: { monitorId: id } }),
    prisma.assertion.createMany({
      data: parsed.data.map((assertion) => ({
        monitorId: id,
        type: assertion.type,
        path: assertion.path ?? null,
        expected: assertion.expected ?? null,
      })),
    }),
  ]);

  const assertions = await prisma.assertion.findMany({ where: { monitorId: id } });
  return NextResponse.json({ assertions });
}
