export type IncidentMachineState = {
  consecutiveFailures: number;
  openIncident: boolean;
};

export type IncidentTransition = {
  consecutiveFailures: number;
  openIncident: boolean;
  opened: boolean;
  resolved: boolean;
};

export function applyCheckToIncidentState(
  state: IncidentMachineState,
  success: boolean,
  threshold: number,
): IncidentTransition {
  const safeThreshold = Math.max(1, threshold);
  if (success) {
    return {
      consecutiveFailures: 0,
      openIncident: false,
      opened: false,
      resolved: state.openIncident,
    };
  }

  const consecutiveFailures = state.consecutiveFailures + 1;
  const shouldOpen = !state.openIncident && consecutiveFailures >= safeThreshold;
  return {
    consecutiveFailures,
    openIncident: state.openIncident || shouldOpen,
    opened: shouldOpen,
    resolved: false,
  };
}
