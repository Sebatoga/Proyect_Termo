import {
  EXPECTED_ROUND_COUNT,
  type RoundSessionSnapshot,
} from "../src/application/round-session/roundSessionPort";

export const activeSnapshot = (overrides: Partial<RoundSessionSnapshot> = {}): RoundSessionSnapshot => ({
  status: "waiting-input",
  roundIndex: 1,
  roundCount: EXPECTED_ROUND_COUNT,
  currentRoundId: "round-2",
  reasonCode: "ENTRADA_PENDIENTE",
  confirmationAllowed: false,
  ...overrides,
});
