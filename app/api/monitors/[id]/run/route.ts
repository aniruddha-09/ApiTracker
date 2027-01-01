import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/require-user";
import { runMonitorCheck } from "@/lib/checker";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const result = await runMonitorCheck(id, userId);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Check failed";
    const status = message === "Monitor not found" ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
