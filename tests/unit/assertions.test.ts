import { describe, expect, it } from "vitest";
import { evaluateAssertion } from "@/lib/assertions";

const context = {
  statusCode: 200,
  latencyMs: 120,
  body: { status: "ok", items: [1, 2, 3], nested: { count: 4 } },
  expectedStatus: 200,
  latencySlaMs: 300,
};

describe("assertion evaluator", () => {
  it("passes JSON equals, exists, type, regex, and array length", () => {
    expect(evaluateAssertion({ type: "JSON_EQUALS", path: "$.status", expected: "\"ok\"" }, context).passed).toBe(true);
    expect(evaluateAssertion({ type: "JSON_EXISTS", path: "$.nested.count" }, context).passed).toBe(true);
    expect(evaluateAssertion({ type: "JSON_TYPE", path: "$.items", expected: "array" }, context).passed).toBe(true);
    expect(evaluateAssertion({ type: "JSON_REGEX", path: "$.status", expected: "^ok$" }, context).passed).toBe(true);
    expect(evaluateAssertion({ type: "JSON_ARRAY_LENGTH", path: "$.items", expected: "3" }, context).passed).toBe(true);
  });

  it("returns a readable diff when a rule fails", () => {
    const result = evaluateAssertion({ type: "JSON_EQUALS", path: "$.status", expected: "\"down\"" }, context);
    expect(result.passed).toBe(false);
    expect(result.diff).toContain("expected");
  });

  it("enforces status and response time rules", () => {
    expect(evaluateAssertion({ type: "STATUS", expected: "200" }, context).passed).toBe(true);
    expect(evaluateAssertion({ type: "RESPONSE_TIME", expected: "100" }, context).passed).toBe(false);
  });
});
