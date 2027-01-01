import { PrismaClient, AssertionType, HttpMethod, IncidentStatus } from "@prisma/client";
import bcrypt from "bcrypt";
import { resolveDatabaseUrl } from "../lib/database-url";

resolveDatabaseUrl();

const prisma = new PrismaClient();
const DEMO_EMAIL = "demo@apitracker.app";

type DemoMonitor = {
  name: string;
  url: string;
  method: HttpMethod;
  expectedStatus: number;
  latencySlaMs: number;
  intervalMinutes: number;
  tags: string[];
  assertions: { type: AssertionType; path?: string; expected?: string }[];
  failEvery?: number;
  latencyBase: number;
};

const MONITORS: DemoMonitor[] = [
  {
    name: "Payments API",
    url: "https://api.example.com/payments/health",
    method: "GET",
    expectedStatus: 200,
    latencySlaMs: 300,
    intervalMinutes: 5,
    tags: ["prod", "payments"],
    latencyBase: 140,
    failEvery: 37,
    assertions: [
      { type: "STATUS", expected: "200" },
      { type: "RESPONSE_TIME", expected: "300" },
      { type: "JSON_EQUALS", path: "$.status", expected: "\"ok\"" },
      { type: "JSON_EXISTS", path: "$.region" },
    ],
  },
  {
    name: "Identity API",
    url: "https://api.example.com/identity/health",
    method: "GET",
    expectedStatus: 200,
    latencySlaMs: 250,
    intervalMinutes: 5,
    tags: ["prod", "auth"],
    latencyBase: 90,
    assertions: [
      { type: "STATUS", expected: "200" },
      { type: "JSON_TYPE", path: "$.ok", expected: "boolean" },
    ],
  },
  {
    name: "Search API",
    url: "https://api.example.com/search/health",
    method: "GET",
    expectedStatus: 200,
    latencySlaMs: 400,
    intervalMinutes: 10,
    tags: ["prod", "search"],
    latencyBase: 210,
    failEvery: 53,
    assertions: [
      { type: "STATUS", expected: "200" },
      { type: "JSON_ARRAY_LENGTH", path: "$.shards", expected: "3" },
    ],
  },
  {
    name: "Notifications",
    url: "https://api.example.com/notify/health",
    method: "GET",
    expectedStatus: 200,
    latencySlaMs: 350,
    intervalMinutes: 15,
    tags: ["prod"],
    latencyBase: 120,
    assertions: [
      { type: "STATUS", expected: "200" },
      { type: "JSON_REGEX", path: "$.version", expected: "^\\d+\\.\\d+" },
    ],
  },
  {
    name: "Billing webhooks",
    url: "https://api.example.com/billing/health",
    method: "HEAD",
    expectedStatus: 200,
    latencySlaMs: 280,
    intervalMinutes: 10,
    tags: ["prod", "billing"],
    latencyBase: 80,
    assertions: [{ type: "STATUS", expected: "200" }],
  },
  {
    name: "Catalog API",
    url: "https://api.example.com/catalog/health",
    method: "GET",
    expectedStatus: 200,
    latencySlaMs: 450,
    intervalMinutes: 15,
    tags: ["staging"],
    latencyBase: 180,
    assertions: [
      { type: "STATUS", expected: "200" },
      { type: "JSON_EXISTS", path: "$.items" },
    ],
  },
];

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

async function main() {
  const passwordHash = await bcrypt.hash("Demo@1234", 12);
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      passwordHash,
      name: "Demo Operator",
      timezone: "UTC",
      theme: "SYSTEM",
      defaultSlaMs: 400,
      statusPageSlug: "demo",
      statusPageTitle: "ApiTracker Demo",
      onboardingComplete: true,
      alertOnFailure: true,
      alertOnRecovery: true,
      consecutiveFailuresToOpen: 2,
    },
    create: {
      email: DEMO_EMAIL,
      passwordHash,
      name: "Demo Operator",
      timezone: "UTC",
      statusPageSlug: "demo",
      statusPageTitle: "ApiTracker Demo",
      onboardingComplete: true,
      defaultSlaMs: 400,
    },
  });

  await prisma.monitor.deleteMany({ where: { userId: user.id } });

  for (const spec of MONITORS) {
    const monitor = await prisma.monitor.create({
      data: {
        userId: user.id,
        name: spec.name,
        url: spec.url,
        method: spec.method,
        expectedStatus: spec.expectedStatus,
        latencySlaMs: spec.latencySlaMs,
        intervalMinutes: spec.intervalMinutes,
        tags: spec.tags,
        assertions: { create: spec.assertions },
      },
    });

    const checks = [];
    let consecutive = 0;
    let openIncidentId: string | null = null;

    for (let hour = 90 * 24; hour >= 0; hour -= 1) {
      const startedAt = hoursAgo(hour);
      const outage =
        (spec.name === "Payments API" && hour >= 20 && hour <= 23) ||
        (spec.name === "Search API" && hour >= 0 && hour <= 2);
      const failed = outage || Boolean(spec.failEvery && hour % spec.failEvery === 0);
      const latencyMs = spec.latencyBase + ((hour * 17) % 90) + (failed ? 220 : 0);
      const success = !failed && latencyMs <= spec.latencySlaMs + 80;
      consecutive = success ? 0 : consecutive + 1;
      checks.push({
        monitorId: monitor.id,
        startedAt,
        latencyMs,
        statusCode: success ? 200 : 503,
        success,
        error: success ? null : "One or more assertions failed",
        assertionResults: spec.assertions.map((assertion) => ({
          type: assertion.type,
          path: assertion.path ?? null,
          expected: assertion.expected ?? null,
          actual: success ? "ok" : "degraded",
          passed: success,
          diff: success
            ? `${assertion.type} passed`
            : `${assertion.type} failed during demo incident window`,
        })),
        responsePreview: success ? '{"status":"ok"}' : '{"status":"degraded"}',
      });

      if (!success && consecutive >= 2 && !openIncidentId) {
        const incident = await prisma.incident.create({
          data: {
            userId: user.id,
            monitorId: monitor.id,
            status: hour <= 2 ? "OPEN" : "RESOLVED",
            title: `${spec.name} failed consecutive checks`,
            openedAt: startedAt,
            resolvedAt: hour <= 2 ? null : hoursAgo(Math.max(hour - 2, 0)),
            events: {
              create: [
                { type: "opened", message: "Two consecutive checks failed", createdAt: startedAt },
              ],
            },
          },
        });
        openIncidentId = incident.id;
      }
      if (success && openIncidentId) {
        await prisma.incident.update({
          where: { id: openIncidentId },
          data: {
            status: "RESOLVED" as IncidentStatus,
            resolvedAt: startedAt,
            events: { create: { type: "resolved", message: "Monitor recovered", createdAt: startedAt } },
          },
        });
        openIncidentId = null;
      }
    }

    await prisma.check.createMany({ data: checks });
    const last = checks[checks.length - 1];
    await prisma.monitor.update({
      where: { id: monitor.id },
      data: {
        lastCheckedAt: last.startedAt,
        lastSuccess: last.success,
        lastLatencyMs: last.latencyMs,
        lastStatusCode: last.statusCode,
        consecutiveFailures: last.success ? 0 : 1,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
