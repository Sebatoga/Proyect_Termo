/** Provisional scheduler only: milliseconds here are elapsed real time, not simulated time. */
export type FixedStepClock = Readonly<{
  stepMs: number;
  remainderMs: number;
}>;

export type ClockResult =
  | Readonly<{ ok: true; clock: FixedStepClock; ticks: number }>
  | Readonly<{ ok: false; reason: "INVALID_CLOCK" | "INVALID_ELAPSED" | "OVERFLOW" }>;

/** Returns all due ticks; callers must execute each with a separately defined simulated interval. */
export function advanceFixedStepClock(
  clock: FixedStepClock,
  elapsedMs: number,
  paused: boolean,
): ClockResult {
  if (!Number.isSafeInteger(clock.stepMs) || clock.stepMs <= 0
    || !Number.isSafeInteger(clock.remainderMs) || clock.remainderMs < 0
    || clock.remainderMs >= clock.stepMs) {
    return { ok: false, reason: "INVALID_CLOCK" };
  }
  if (!Number.isSafeInteger(elapsedMs) || elapsedMs < 0) {
    return { ok: false, reason: "INVALID_ELAPSED" };
  }
  if (paused) {
    return { ok: true, clock: { ...clock }, ticks: 0 };
  }
  const totalMs = clock.remainderMs + elapsedMs;
  if (!Number.isSafeInteger(totalMs)) {
    return { ok: false, reason: "OVERFLOW" };
  }
  return {
    ok: true,
    clock: { stepMs: clock.stepMs, remainderMs: totalMs % clock.stepMs },
    ticks: Math.floor(totalMs / clock.stepMs),
  };
}
