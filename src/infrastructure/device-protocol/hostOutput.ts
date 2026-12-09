export const MAXIMUM_HOST_UINT32 = 0xffff_ffff;

export interface HostOutputState {
  readonly sequence: number;
  readonly uptimeMs: number;
  readonly inputValid: boolean;
  readonly connected: boolean;
  readonly supply: boolean;
  readonly reserveAlert: boolean;
}

export function serializeHostOutputLine(state: HostOutputState): string {
  // Firmware rejects supply with an input alert and requires alerts while disconnected.
  const live = state.inputValid && state.connected;
  return JSON.stringify({
    type: "output",
    protocolVersion: 1,
    sequence: state.sequence,
    uptimeMs: state.uptimeMs,
    calibrationVersion: "pending",
    status: "valid",
    leds: {
      connection: state.connected ? "on" : "off",
      inputStatus: live ? "ok" : "alert",
      supply: live && state.supply ? "on" : "off",
      reserveAlert: !live || state.reserveAlert ? "on" : "off",
    },
  });
}
