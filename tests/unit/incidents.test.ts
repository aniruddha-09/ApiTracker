import { describe, expect, it } from "vitest";
import { applyCheckToIncidentState } from "@/lib/incidents";

describe("incident state machine", () => {
  it("opens after consecutive failures", () => {
    const first = applyCheckToIncidentState({ consecutiveFailures: 0, openIncident: false }, false, 2);
    expect(first.opened).toBe(false);
    const second = applyCheckToIncidentState(
      { consecutiveFailures: first.consecutiveFailures, openIncident: first.openIncident },
      false,
      2,
    );
    expect(second.opened).toBe(true);
    expect(second.openIncident).toBe(true);
  });

  it("resolves on recovery", () => {
    const recovered = applyCheckToIncidentState({ consecutiveFailures: 3, openIncident: true }, true, 2);
    expect(recovered.resolved).toBe(true);
    expect(recovered.openIncident).toBe(false);
    expect(recovered.consecutiveFailures).toBe(0);
  });
});
