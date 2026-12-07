import { describe, expect, it } from "vitest";

import { advanceFixedStepClock } from "../src/simulation/fixedStepClock";

describe("provisional fixed-step clock", () => {
  it("preserves the remainder and returns every tick after a delayed frame", () => {
    const clock = { stepMs: 100, remainderMs: 40 };

    const result = advanceFixedStepClock(clock, 285, false);

    expect(result).toEqual({ ok: true, clock: { stepMs: 100, remainderMs: 25 }, ticks: 3 });
    expect(clock).toEqual({ stepMs: 100, remainderMs: 40 });
  });

  it("produces the same ticks and remainder for different frame partitions", () => {
    const first = advanceFixedStepClock({ stepMs: 100, remainderMs: 0 }, 75, false);
    if (!first.ok) throw new Error("unexpected invalid clock");
    const second = advanceFixedStepClock(first.clock, 250, false);

    expect(second).toEqual(advanceFixedStepClock({ stepMs: 100, remainderMs: 0 }, 325, false));
  });

  it("does not accrue paused time and resumes from the existing remainder", () => {
    const paused = advanceFixedStepClock({ stepMs: 100, remainderMs: 40 }, 500, true);
    if (!paused.ok) throw new Error("unexpected invalid clock");

    expect(advanceFixedStepClock(paused.clock, 60, false)).toEqual({
      ok: true, clock: { stepMs: 100, remainderMs: 0 }, ticks: 1,
    });
    expect(paused.ticks).toBe(0);
  });

  it.each([0, -1, 1.5, NaN, Infinity])("rejects invalid step %s", (stepMs) => {
    expect(advanceFixedStepClock({ stepMs, remainderMs: 0 }, 0, false)).toEqual({ ok: false, reason: "INVALID_CLOCK" });
  });

  it.each([-1, 100, 1.5, NaN])("rejects invalid remainder %s", (remainderMs) => {
    expect(advanceFixedStepClock({ stepMs: 100, remainderMs }, 0, false)).toEqual({ ok: false, reason: "INVALID_CLOCK" });
  });

  it.each([-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects invalid elapsed time %s", (elapsedMs) => {
    expect(advanceFixedStepClock({ stepMs: 100, remainderMs: 0 }, elapsedMs, true)).toEqual({ ok: false, reason: "INVALID_ELAPSED" });
  });

  it("rejects overflow instead of losing time precision", () => {
    expect(advanceFixedStepClock({ stepMs: 100, remainderMs: 1 }, Number.MAX_SAFE_INTEGER, false)).toEqual({ ok: false, reason: "OVERFLOW" });
  });

  it("does not emit a tick for zero elapsed time", () => {
    expect(advanceFixedStepClock({ stepMs: 100, remainderMs: 99 }, 0, false)).toEqual({
      ok: true, clock: { stepMs: 100, remainderMs: 99 }, ticks: 0,
    });
  });
});
