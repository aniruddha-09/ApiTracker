import { describe, expect, it } from "vitest";
import { p95, percentile, uptimePercent } from "@/lib/metrics";

describe("metrics math", () => {
  it("computes p95 from a latency sample", () => {
    const values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    expect(p95(values)).toBeCloseTo(95.5, 5);
    expect(percentile(values, 50)).toBeCloseTo(55, 5);
  });

  it("computes uptime and handles empty samples", () => {
    expect(uptimePercent(99, 100)).toBe(99);
    expect(uptimePercent(0, 0)).toBeNull();
    expect(p95([])).toBeNull();
  });
});
