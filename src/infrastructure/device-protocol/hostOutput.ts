export const MAXIMUM_HOST_UINT32 = 0xffff_ffff;

export interface HostOutputState {
  readonly sequence: number;
  readonly uptimeMs: number;
  readonly inputValid: boolean;
  readonly connected: boolean;
}

export function serializeHostOutputLine(state: HostOutputState): string {
  return JSON.stringify({
    type: "output",
    protocolVersion: 1,
    sequence: state.sequence,
    uptimeMs: state.uptimeMs,
    calibrationVersion: "pending",
    status: "valid",
    leds: {
      connection: state.connected ? "on" : "off",
      inputStatus: state.inputValid && state.connected ? "ok" : "alert",
      supply: "off",
      reserveAlert: state.inputValid && state.connected ? "off" : "on",
    },
  });
}
