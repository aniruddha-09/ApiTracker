import { describe, expect, it } from "vitest";
import { parseQuickAdd } from "@/lib/quick-add";

describe("quick-add parser", () => {
  it("parses the documented sentence", () => {
    const parsed = parseQuickAdd("monitor https://api.example.com/health every 5 min expect 200 under 300ms");
    expect(parsed.url).toBe("https://api.example.com/health");
    expect(parsed.intervalMinutes).toBe(5);
    expect(parsed.expectedStatus).toBe(200);
    expect(parsed.latencySlaMs).toBe(300);
  });

  it("requires a URL", () => {
    expect(() => parseQuickAdd("monitor payments every 5 min")).toThrow();
  });
});
