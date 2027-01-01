import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/require-user";
import { hashPassword, verifyPassword } from "@/lib/password";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const safe = {
    id: user.id,
    email: user.email,
    name: user.name,
    timezone: user.timezone,
    theme: user.theme,
    defaultSlaMs: user.defaultSlaMs,
    statusPageSlug: user.statusPageSlug,
    statusPageTitle: user.statusPageTitle,
    onboardingComplete: user.onboardingComplete,
    alertOnFailure: user.alertOnFailure,
    alertOnRecovery: user.alertOnRecovery,
    consecutiveFailuresToOpen: user.consecutiveFailuresToOpen,
  };
  return NextResponse.json({ user: safe });
}

export async function PATCH(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const data: Record<string, unknown> = {};

  if (typeof body.name === "string") data.name = body.name.trim();
  if (typeof body.timezone === "string") data.timezone = body.timezone.trim() || "UTC";
  if (typeof body.theme === "string" && ["LIGHT", "DARK", "SYSTEM"].includes(body.theme)) {
    data.theme = body.theme;
  }
  if (typeof body.defaultSlaMs === "number") data.defaultSlaMs = body.defaultSlaMs;
  if (typeof body.statusPageSlug === "string") {
    const slug = body.statusPageSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (!slug) return NextResponse.json({ error: "Slug is invalid" }, { status: 400 });
    const taken = await prisma.user.findFirst({
      where: { statusPageSlug: slug, NOT: { id: user.id } },
    });
    if (taken) return NextResponse.json({ error: "Slug is already taken" }, { status: 409 });
    data.statusPageSlug = slug;
  }
  if (typeof body.statusPageTitle === "string") data.statusPageTitle = body.statusPageTitle.trim();
  if (typeof body.alertOnFailure === "boolean") data.alertOnFailure = body.alertOnFailure;
  if (typeof body.alertOnRecovery === "boolean") data.alertOnRecovery = body.alertOnRecovery;
  if (typeof body.consecutiveFailuresToOpen === "number") {
    data.consecutiveFailuresToOpen = Math.max(1, body.consecutiveFailuresToOpen);
  }

  if (typeof body.email === "string") {
    const email = body.email.trim().toLowerCase();
    const taken = await prisma.user.findFirst({ where: { email, NOT: { id: user.id } } });
    if (taken) return NextResponse.json({ error: "Email is already in use" }, { status: 409 });
    data.email = email;
  }

  if (typeof body.newPassword === "string") {
    if (body.newPassword.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
    }
    const current = String(body.currentPassword ?? "");
    const ok = await verifyPassword(current, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    data.passwordHash = await hashPassword(body.newPassword);
  }

  const updated = await prisma.user.update({ where: { id: user.id }, data });
  return NextResponse.json({
    user: {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      timezone: updated.timezone,
      theme: updated.theme,
      defaultSlaMs: updated.defaultSlaMs,
      statusPageSlug: updated.statusPageSlug,
      statusPageTitle: updated.statusPageTitle,
      onboardingComplete: updated.onboardingComplete,
      alertOnFailure: updated.alertOnFailure,
      alertOnRecovery: updated.alertOnRecovery,
      consecutiveFailuresToOpen: updated.consecutiveFailuresToOpen,
    },
  });
}
