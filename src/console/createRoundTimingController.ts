import type { PhysicalHostBridge, PhysicalHostBridgeResponse } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalDecision } from "../application/round-session/createPhysicalRoundSession";
import type { RoundClock } from "../application/round-session/createRoundClock";

export type RoundTimingChange = "tick" | "state";

export type RoundTimingController = Readonly<{
  start: () => boolean;
  next: () => boolean;
  /** Saves the round now with a manual decision; null when the round is neither running nor paused. */
  closeNow: (decision: PhysicalDecision) => PhysicalHostBridgeResponse | null;
  /** Registers a round that the bridge just saved through another path (board confirm button). */
  settle: (response: PhysicalHostBridgeResponse) => boolean;
  /** Advances the clock, pauses or resumes on reading failures and saves the round at zero. */
  update: () => void;
  reset: () => void;
}>;

export function createRoundTimingController(deps: Readonly<{
  clock: RoundClock;
  now: () => number;
  bridge: () => PhysicalHostBridge;
  readManualDecision: () => PhysicalDecision | null;
  onChange: (kind: RoundTimingChange) => void;
}>): RoundTimingController {
  const { clock, now, bridge, readManualDecision, onChange } = deps;

  const settle = (response: PhysicalHostBridgeResponse): boolean => {
    if (!response.ok || response.reason !== "ROUND_RESOLVED") return false;
    clock.resolve();
    onChange("state");
    return true;
  };

  const closeAtZero = (nowMs: number): void => {
    const game = bridge();
    if (game.snapshot().connected) {
      if (game.closeRound(nowMs).ok) clock.resolve();
      else clock.pause(nowMs, "board-reading");
      return;
    }
    const decision = readManualDecision();
    if (decision !== null && game.confirmManual(decision).ok) clock.resolve();
    else clock.pause(nowMs, "manual-decision");
  };

  return {
    start() {
      const started = clock.start(now());
      if (started) onChange("state");
      return started;
    },
    next() {
      const advanced = clock.next();
      if (advanced) onChange("state");
      return advanced;
    },
    closeNow(decision) {
      const { phase } = clock.snapshot();
      if (phase !== "running" && phase !== "paused") return null;
      const response = bridge().confirmManual(decision);
      settle(response);
      return response;
    },
    settle,
    update() {
      const nowMs = now();
      const before = clock.tick(nowMs);
      const game = bridge();
      const connected = game.snapshot().connected;
      if (before.phase === "running" && connected && !game.projectPending(nowMs).ok) {
        clock.pause(nowMs, "board-reading");
      } else if (before.phase === "paused") {
        const readingUsable = before.pauseReason === "board-reading"
          ? !connected || game.projectPending(nowMs).ok
          : readManualDecision() !== null;
        if (readingUsable) clock.resume(nowMs);
      }
      const current = clock.snapshot();
      if (current.phase === "running" && current.expired) closeAtZero(nowMs);
      const after = clock.snapshot();
      onChange(after.phase === before.phase && after.round === before.round ? "tick" : "state");
    },
    reset() {
      clock.reset();
      onChange("state");
    },
  };
}
