import { describe, expect, it } from "vitest";
import { isBlockedIp, parseMonitorUrl } from "@/lib/ssrf";

describe("SSRF guard", () => {
  it("blocks loopback, private, link-local, and metadata ranges", () => {
    expect(isBlockedIp("127.0.0.1")).toBe(true);
    expect(isBlockedIp("10.1.2.3")).toBe(true);
    expect(isBlockedIp("192.168.0.10")).toBe(true);
    expect(isBlockedIp("172.16.5.1")).toBe(true);
    expect(isBlockedIp("169.254.169.254")).toBe(true);
    expect(isBlockedIp("::1")).toBe(true);
    expect(isBlockedIp("8.8.8.8")).toBe(false);
  });

  it("rejects non-http schemes and credentialed URLs", () => {
    expect(() => parseMonitorUrl("file:///etc/passwd")).toThrow();
    expect(() => parseMonitorUrl("https://user:pass@example.com")).toThrow();
    expect(parseMonitorUrl("https://example.com/health").hostname).toBe("example.com");
  });
});
