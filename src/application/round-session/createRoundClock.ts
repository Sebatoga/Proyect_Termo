export const ROUND_DURATION_MS = 120_000;
export const ROUND_WARNING_MS = 15_000;

export type RoundClockPhase = "ready" | "running" | "paused" | "review" | "completed";
export type RoundClockPauseReason = "board-reading" | "manual-decision";

export type RoundClockSnapshot = Readonly<{
  phase: RoundClockPhase;
  round: number;
  totalRounds: number;
  durationMs: number;
  remainingMs: number;
  warning: boolean;
  /** Decision time reached zero and the round still has to be closed. */
  expired: boolean;
  pauseReason: RoundClockPauseReason | null;
}>;

export type RoundClock = Readonly<{
  snapshot: () => RoundClockSnapshot;
  start: (nowMs: number) => boolean;
  tick: (nowMs: number) => RoundClockSnapshot;
  pause: (nowMs: number, reason: RoundClockPauseReason) => boolean;
  resume: (nowMs: number) => boolean;
  resolve: () => boolean;
  next: () => boolean;
  finish: () => boolean;
  reset: () => void;
}>;

/**
 * Decision time per round, driven by injected timestamps. It is not simulated
 * model time: the physical model still resolves one fixed interval per round.
 */
export function createRoundClock(options: Readonly<{ rounds?: number; durationMs?: number; warningMs?: number }> = {}): RoundClock {
  const { rounds = 6, durationMs = ROUND_DURATION_MS, warningMs = ROUND_WARNING_MS } = options;
  let phase: RoundClockPhase = "ready";
  let round = 0;
  let remainingMs = durationMs;
  let lastMs = 0;
  let pauseReason: RoundClockPauseReason | null = null;

  const snapshot = (): RoundClockSnapshot => {
    const counting = phase === "running" || phase === "paused";
    return {
      phase, round, totalRounds: rounds, durationMs, remainingMs, pauseReason,
      warning: counting && remainingMs > 0 && remainingMs <= warningMs,
      expired: counting && remainingMs === 0,
    };
  };
  const tick = (nowMs: number): RoundClockSnapshot => {
    if (phase === "running") {
      remainingMs = Math.max(0, remainingMs - Math.max(0, nowMs - lastMs));
      lastMs = nowMs;
    }
    return snapshot();
  };

  return {
    snapshot,
    start(nowMs) {
      if (phase !== "ready") return false;
      phase = "running";
      remainingMs = durationMs;
      lastMs = nowMs;
      return true;
    },
    tick,
    pause(nowMs, reason) {
      if (phase !== "running") return false;
      tick(nowMs);
      phase = "paused";
      pauseReason = reason;
      return true;
    },
    resume(nowMs) {
      if (phase !== "paused") return false;
      phase = "running";
      pauseReason = null;
      lastMs = nowMs;
      return true;
    },
    resolve() {
      if (phase !== "running" && phase !== "paused") return false;
      phase = round + 1 >= rounds ? "completed" : "review";
      pauseReason = null;
      return true;
    },
    next() {
      if (phase !== "review") return false;
      round += 1;
      phase = "ready";
      remainingMs = durationMs;
      return true;
    },
    finish() {
      if (phase === "ready" || phase === "completed") return false;
      phase = "completed";
      pauseReason = null;
      return true;
    },
    reset() {
      phase = "ready";
      round = 0;
      remainingMs = durationMs;
      pauseReason = null;
    },
  };
}
