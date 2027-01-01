import { Assertion, HttpMethod, Monitor } from "@prisma/client";
import { evaluateAssertions, type AssertionResult } from "./assertions";
import { applyCheckToIncidentState } from "./incidents";
import { prisma } from "./prisma";
import { assertSafeUrl } from "./ssrf";

const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

type MonitorWithAssertions = Monitor & { assertions: Assertion[] };

export type CheckOutcome = {
  success: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
  assertionResults: AssertionResult[];
  responsePreview: string | null;
};

async function fetchWithGuards(
  monitor: MonitorWithAssertions,
): Promise<{ statusCode: number; latencyMs: number; bodyText: string }> {
  let current = monitor.url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const safeUrl = await assertSafeUrl(current);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const started = Date.now();
    try {
      const headers = new Headers({
        Accept: "application/json, text/plain;q=0.9, */*;q=0.8",
        "User-Agent": "ApiTracker/1.0",
      });
      const stored = monitor.headers;
      if (stored && typeof stored === "object" && !Array.isArray(stored)) {
        for (const [key, value] of Object.entries(stored as Record<string, unknown>)) {
          if (typeof value === "string") headers.set(key, value);
        }
      }
      const method = monitor.method as HttpMethod;
      const response = await fetch(safeUrl, {
        method,
        headers,
        body:
          method === "GET" || method === "HEAD"
            ? undefined
            : (monitor.body ?? undefined),
        redirect: "manual",
        signal: controller.signal,
      });
      const latencyMs = Date.now() - started;
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location) {
          throw new Error("Redirect missing Location header");
        }
        current = new URL(location, safeUrl).toString();
        continue;
      }
      const bodyText = method === "HEAD" ? "" : await response.text();
      return { statusCode: response.status, latencyMs, bodyText };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Too many redirects");
}

export async function executeCheck(monitor: MonitorWithAssertions): Promise<CheckOutcome> {
  try {
    const { statusCode, latencyMs, bodyText } = await fetchWithGuards(monitor);
    let parsed: unknown = bodyText;
    try {
      parsed = bodyText ? JSON.parse(bodyText) : null;
    } catch {
      parsed = bodyText;
    }
    const assertionResults = evaluateAssertions(monitor.assertions, {
      statusCode,
      latencyMs,
      body: parsed,
      expectedStatus: monitor.expectedStatus,
      latencySlaMs: monitor.latencySlaMs,
    });
    const success = assertionResults.every((result) => result.passed);
    return {
      success,
      statusCode,
      latencyMs,
      error: success ? null : "One or more assertions failed",
      assertionResults,
      responsePreview: bodyText.slice(0, 2000),
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.name === "AbortError"
          ? "Request timed out"
          : error.message
        : "Check failed";
    return {
      success: false,
      statusCode: null,
      latencyMs: null,
      error: message,
      assertionResults: evaluateAssertions(monitor.assertions, {
        statusCode: null,
        latencyMs: null,
        body: null,
        expectedStatus: monitor.expectedStatus,
        latencySlaMs: monitor.latencySlaMs,
      }),
      responsePreview: null,
    };
  }
}

export async function runMonitorCheck(monitorId: string, userId?: string) {
  const monitor = await prisma.monitor.findFirst({
    where: userId ? { id: monitorId, userId } : { id: monitorId },
    include: { assertions: true, user: true },
  });
  if (!monitor) {
    throw new Error("Monitor not found");
  }
  if (monitor.paused) {
    throw new Error("Monitor is paused");
  }

  const outcome = await executeCheck(monitor);
  const check = await prisma.check.create({
    data: {
      monitorId: monitor.id,
      latencyMs: outcome.latencyMs,
      statusCode: outcome.statusCode,
      success: outcome.success,
      error: outcome.error,
      assertionResults: outcome.assertionResults,
      responsePreview: outcome.responsePreview,
    },
  });

  const openIncident = await prisma.incident.findFirst({
    where: {
      monitorId: monitor.id,
      status: { in: ["OPEN", "ACKNOWLEDGED"] },
    },
  });

  const transition = applyCheckToIncidentState(
    {
      consecutiveFailures: monitor.consecutiveFailures,
      openIncident: Boolean(openIncident),
    },
    outcome.success,
    monitor.user.consecutiveFailuresToOpen,
  );

  await prisma.monitor.update({
    where: { id: monitor.id },
    data: {
      consecutiveFailures: transition.consecutiveFailures,
      lastCheckedAt: check.startedAt,
      lastSuccess: outcome.success,
      lastLatencyMs: outcome.latencyMs,
      lastStatusCode: outcome.statusCode,
    },
  });

  if (transition.opened) {
    const incident = await prisma.incident.create({
      data: {
        userId: monitor.userId,
        monitorId: monitor.id,
        title: `${monitor.name} failed ${transition.consecutiveFailures} consecutive checks`,
        events: {
          create: {
            type: "opened",
            message: outcome.error ?? "Monitor entered a failing state",
          },
        },
      },
    });
    return { check, outcome, incidentId: incident.id };
  }

  if (transition.resolved && openIncident) {
    await prisma.incident.update({
      where: { id: openIncident.id },
      data: {
        status: "RESOLVED",
        resolvedAt: new Date(),
        events: {
          create: {
            type: "resolved",
            message: "Monitor recovered after a successful check",
          },
        },
      },
    });
  } else if (!outcome.success && openIncident) {
    await prisma.incidentEvent.create({
      data: {
        incidentId: openIncident.id,
        type: "check_failed",
        message: outcome.error ?? "Check failed",
      },
    });
  }

  return { check, outcome, incidentId: openIncident?.id ?? null };
}

export async function runDueChecks() {
  const monitors = await prisma.monitor.findMany({
    where: { paused: false },
    include: { assertions: true },
  });
  const now = Date.now();
  const due = monitors.filter((monitor) => {
    if (!monitor.lastCheckedAt) return true;
    const elapsed = now - monitor.lastCheckedAt.getTime();
    return elapsed >= monitor.intervalMinutes * 60_000;
  });

  const results = [];
  for (const monitor of due) {
    results.push(await runMonitorCheck(monitor.id));
  }
  return { ran: results.length, due: due.length };
}
