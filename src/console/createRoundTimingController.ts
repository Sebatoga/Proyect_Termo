import type { PhysicalHostBridge, PhysicalHostBridgeResponse } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalDecision } from "../application/round-session/createPhysicalRoundSession";
import type { RoundClock } from "../application/round-session/createRoundClock";

export type RoundTimingChange = "tick" | "state";

export type HydroWatch = Readonly<{
  requestedM3s: () => number | null;
  thresholdM3s: number;
  windowMs: number;
  evaluate: (input: Readonly<{ requestedM3s: number; sustainedMs: number; survivedRisk: number; escalation: number }>) => Readonly<{ rolled: boolean; damaged: boolean; risk: number }>;
  onDamaged: (uptimeFraction: number) => void;
}>;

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
  hydroWatch?: HydroWatch;
  afterRound?: () => boolean;
  /** Called with the share of the round that just elapsed while the clock runs (live earnings). */
  onRunningTick?: (fraction: number) => void;
}>): RoundTimingController {
  const { clock, now, bridge, readManualDecision, onChange, hydroWatch, afterRound, onRunningTick } = deps;
  const roundSaved = (): void => {
    clock.resolve();
    if (afterRound?.() === true) clock.finish();
  };
  let riskyMs = 0;
  let survivedRisk = 0;
  let escalation = 0;
  let damaged = false;
  let lastRemainingMs = clock.snapshot().remainingMs;
  const resetWatch = (): void => {
    riskyMs = 0;
    survivedRisk = 0;
    escalation = 0;
    damaged = false;
    lastRemainingMs = clock.snapshot().remainingMs;
  };
  const watchHydro = (spentMs: number): void => {
    if (hydroWatch === undefined || damaged) return;
    const load = hydroWatch.requestedM3s();
    riskyMs = load !== null && load > hydroWatch.thresholdM3s ? riskyMs + spentMs : 0;
    if (load === null || riskyMs < hydroWatch.windowMs) return;
    const roll = hydroWatch.evaluate({ requestedM3s: load, sustainedMs: riskyMs, survivedRisk, escalation });
    riskyMs = 0;
    if (roll.rolled && roll.damaged) {
      damaged = true;
      const { durationMs, remainingMs } = clock.snapshot();
      hydroWatch.onDamaged((durationMs - remainingMs) / durationMs);
    } else if (roll.rolled) {
      survivedRisk = roll.risk;
      escalation += 1;
    }
  };

  const settle = (response: PhysicalHostBridgeResponse): boolean => {
    if (!response.ok || response.reason !== "ROUND_RESOLVED") return false;
    roundSaved();
    onChange("state");
    return true;
  };

  const closeAtZero = (nowMs: number): void => {
    const game = bridge();
    if (game.snapshot().connected) {
      if (game.closeRound(nowMs).ok) roundSaved();
      else clock.pause(nowMs, "board-reading");
      return;
    }
    const decision = readManualDecision();
    if (decision !== null && game.confirmManual(decision).ok) roundSaved();
    else clock.pause(nowMs, "manual-decision");
  };

  return {
    start() {
      const started = clock.start(now());
      if (started) {
        resetWatch();
        onChange("state");
      }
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
      const spentMs = Math.max(0, lastRemainingMs - before.remainingMs);
      lastRemainingMs = before.remainingMs;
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
      if (current.phase === "running") {
        watchHydro(spentMs);
        if (spentMs > 0) onRunningTick?.(spentMs / current.durationMs);
      }
      if (current.phase === "running" && current.expired) closeAtZero(nowMs);
      const after = clock.snapshot();
      onChange(after.phase === before.phase && after.round === before.round ? "tick" : "state");
    },
    reset() {
      clock.reset();
      resetWatch();
      onChange("state");
    },
  };
}
