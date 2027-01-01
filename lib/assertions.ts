import { AssertionType } from "@prisma/client";
import { getByPath, jsonTypeName } from "./json-path";

export type AssertionInput = {
  id?: string;
  type: AssertionType;
  path?: string | null;
  expected?: string | null;
};

export type AssertionResult = {
  assertionId?: string;
  type: AssertionType;
  path?: string | null;
  expected?: string | null;
  actual: string;
  passed: boolean;
  diff: string;
};

function preview(value: unknown): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function evaluateAssertion(
  assertion: AssertionInput,
  context: {
    statusCode: number | null;
    latencyMs: number | null;
    body: unknown;
    expectedStatus: number;
    latencySlaMs: number;
  },
): AssertionResult {
  const base = {
    assertionId: assertion.id,
    type: assertion.type,
    path: assertion.path,
    expected: assertion.expected,
  };

  if (assertion.type === "STATUS") {
    const expected = Number(assertion.expected ?? context.expectedStatus);
    const actual = context.statusCode;
    const passed = actual === expected;
    return {
      ...base,
      actual: actual === null ? "none" : String(actual),
      passed,
      diff: passed
        ? `Status ${actual} matched ${expected}`
        : `Expected status ${expected}, received ${actual ?? "no response"}`,
    };
  }

  if (assertion.type === "RESPONSE_TIME") {
    const expected = Number(assertion.expected ?? context.latencySlaMs);
    const actual = context.latencyMs;
    const passed = actual !== null && actual <= expected;
    return {
      ...base,
      actual: actual === null ? "none" : `${actual}ms`,
      passed,
      diff: passed
        ? `Latency ${actual}ms was within ${expected}ms`
        : `Latency ${actual ?? "unknown"}ms exceeded ${expected}ms`,
    };
  }

  const path = assertion.path ?? "$";
  const lookup = getByPath(context.body, path);

  if (assertion.type === "JSON_EXISTS") {
    return {
      ...base,
      actual: lookup.found ? preview(lookup.value) : "missing",
      passed: lookup.found,
      diff: lookup.found
        ? `Path ${path} exists`
        : `Path ${path} was missing from the JSON body`,
    };
  }

  if (!lookup.found) {
    return {
      ...base,
      actual: "missing",
      passed: false,
      diff: `Path ${path} was missing from the JSON body`,
    };
  }

  if (assertion.type === "JSON_EQUALS") {
    const expected = assertion.expected ?? "";
    let expectedValue: unknown = expected;
    try {
      expectedValue = JSON.parse(expected);
    } catch {
      expectedValue = expected;
    }
    const passed = preview(lookup.value) === preview(expectedValue) || String(lookup.value) === expected;
    return {
      ...base,
      actual: preview(lookup.value),
      passed,
      diff: passed
        ? `Path ${path} equalled ${preview(expectedValue)}`
        : `Path ${path} expected ${preview(expectedValue)}, received ${preview(lookup.value)}`,
    };
  }

  if (assertion.type === "JSON_TYPE") {
    const expected = (assertion.expected ?? "").toLowerCase();
    const actual = jsonTypeName(lookup.value);
    const passed = actual === expected;
    return {
      ...base,
      actual,
      passed,
      diff: passed
        ? `Path ${path} had type ${actual}`
        : `Path ${path} expected type ${expected}, received ${actual}`,
    };
  }

  if (assertion.type === "JSON_REGEX") {
    const pattern = assertion.expected ?? "";
    let passed = false;
    let error = "";
    try {
      passed = new RegExp(pattern).test(String(lookup.value ?? ""));
    } catch {
      error = "invalid regular expression";
    }
    return {
      ...base,
      actual: preview(lookup.value),
      passed,
      diff: error
        ? `Assertion regex was invalid`
        : passed
          ? `Path ${path} matched /${pattern}/`
          : `Path ${path} value ${preview(lookup.value)} did not match /${pattern}/`,
    };
  }

  const expectedLength = Number(assertion.expected ?? 0);
  const actualLength = Array.isArray(lookup.value) ? lookup.value.length : -1;
  const passed = actualLength === expectedLength;
  return {
    ...base,
    actual: actualLength < 0 ? jsonTypeName(lookup.value) : String(actualLength),
    passed,
    diff: passed
      ? `Path ${path} had length ${expectedLength}`
      : `Path ${path} expected array length ${expectedLength}, received ${
          actualLength < 0 ? jsonTypeName(lookup.value) : actualLength
        }`,
  };
}

export function evaluateAssertions(
  assertions: AssertionInput[],
  context: {
    statusCode: number | null;
    latencyMs: number | null;
    body: unknown;
    expectedStatus: number;
    latencySlaMs: number;
  },
): AssertionResult[] {
  const rules =
    assertions.length > 0
      ? assertions
      : [
          { type: "STATUS" as const, expected: String(context.expectedStatus) },
          { type: "RESPONSE_TIME" as const, expected: String(context.latencySlaMs) },
        ];
  return rules.map((assertion) => evaluateAssertion(assertion, context));
}
