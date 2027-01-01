import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";

const authMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: () => authMock(),
}));

describe("auth isolation", () => {
  let userA = "";
  let userB = "";
  let monitorA = "";

  beforeAll(async () => {
    const passwordHash = await hashPassword("Password123");
    const a = await prisma.user.create({
      data: { email: `a-${Date.now()}@example.com`, passwordHash, onboardingComplete: true },
    });
    const b = await prisma.user.create({
      data: { email: `b-${Date.now()}@example.com`, passwordHash, onboardingComplete: true },
    });
    userA = a.id;
    userB = b.id;
    const monitor = await prisma.monitor.create({
      data: {
        userId: a.id,
        name: "Private",
        url: "https://example.com/health",
      },
    });
    monitorA = monitor.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
  });

  it("hides another user's monitor", async () => {
    authMock.mockResolvedValue({ user: { id: userB } });
    const { GET } = await import("@/app/api/monitors/[id]/route");
    const response = await GET(new Request("http://localhost/api/monitors/" + monitorA), {
      params: Promise.resolve({ id: monitorA }),
    });
    expect(response.status).toBe(404);
  });

  it("lists only the signed-in user's monitors", async () => {
    authMock.mockResolvedValue({ user: { id: userB } });
    const { GET } = await import("@/app/api/monitors/route");
    const response = await GET();
    const data = await response.json();
    expect(data.monitors).toEqual([]);
  });
});
