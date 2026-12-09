import { describe, expect, it } from "vitest";
import { createRoundClock, ROUND_DURATION_MS, ROUND_WARNING_MS } from "../src/application/round-session/createRoundClock";

describe("round clock", () => {
  it("waits for the group to start and gives each round 120 seconds of decision time", () => {
    const clock = createRoundClock();

    expect(clock.snapshot()).toMatchObject({ phase: "ready", round: 0, totalRounds: 6, remainingMs: ROUND_DURATION_MS, expired: false, warning: false });
    expect(clock.tick(10_000).remainingMs).toBe(ROUND_DURATION_MS);
    expect(clock.start(1_000)).toBe(true);
    expect(clock.start(2_000)).toBe(false);
    expect(clock.tick(11_000)).toMatchObject({ phase: "running", remainingMs: ROUND_DURATION_MS - 10_000 });
  });

  it("warns in the last 15 seconds and expires exactly once at zero", () => {
    const clock = createRoundClock();
    clock.start(0);

    expect(clock.tick(ROUND_DURATION_MS - ROUND_WARNING_MS - 1).warning).toBe(false);
    expect(clock.tick(ROUND_DURATION_MS - ROUND_WARNING_MS)).toMatchObject({ warning: true, expired: false, remainingMs: ROUND_WARNING_MS });
    expect(clock.tick(ROUND_DURATION_MS + 5_000)).toMatchObject({ phase: "running", remainingMs: 0, expired: true, warning: false });
  });

  it("does not spend time while paused and resumes with what was left", () => {
    const clock = createRoundClock();
    clock.start(0);

    expect(clock.pause(10_000, "board-reading")).toBe(true);
    expect(clock.tick(40_000)).toMatchObject({ phase: "paused", pauseReason: "board-reading", remainingMs: ROUND_DURATION_MS - 10_000 });
    expect(clock.resume(40_000)).toBe(true);
    expect(clock.tick(50_000)).toMatchObject({ phase: "running", pauseReason: null, remainingMs: ROUND_DURATION_MS - 20_000 });
  });

  it("can pause at zero and expires again as soon as it resumes", () => {
    const clock = createRoundClock();
    clock.start(0);
    clock.tick(ROUND_DURATION_MS);
    clock.pause(ROUND_DURATION_MS, "manual-decision");

    expect(clock.snapshot()).toMatchObject({ phase: "paused", remainingMs: 0 });
    clock.resume(ROUND_DURATION_MS + 30_000);
    expect(clock.tick(ROUND_DURATION_MS + 30_000)).toMatchObject({ phase: "running", expired: true });
  });

  it("moves through review to the next round and ends after the sixth", () => {
    const clock = createRoundClock();
    for (let round = 0; round < 5; round += 1) {
      expect(clock.next()).toBe(false);
      clock.start(0);
      expect(clock.resolve()).toBe(true);
      expect(clock.snapshot()).toMatchObject({ phase: "review", round });
      expect(clock.next()).toBe(true);
      expect(clock.snapshot()).toMatchObject({ phase: "ready", round: round + 1, remainingMs: ROUND_DURATION_MS });
    }
    clock.start(0);
    clock.resolve();

    expect(clock.snapshot()).toMatchObject({ phase: "completed", round: 5 });
    expect(clock.next()).toBe(false);
    expect(clock.start(0)).toBe(false);
  });

  it("ends the sequence early when the game is lost and refuses to go on", () => {
    const clock = createRoundClock();
    clock.start(0);
    clock.resolve();

    expect(clock.finish()).toBe(true);
    expect(clock.snapshot().phase).toBe("completed");
    expect(clock.next()).toBe(false);
    expect(clock.start(0)).toBe(false);
    expect(createRoundClock().finish()).toBe(false);
  });

  it("ignores time that goes backwards and returns to the first round on reset", () => {
    const clock = createRoundClock();
    clock.start(10_000);

    expect(clock.tick(5_000).remainingMs).toBe(ROUND_DURATION_MS);
    clock.resolve();
    clock.reset();
    expect(clock.snapshot()).toMatchObject({ phase: "ready", round: 0, remainingMs: ROUND_DURATION_MS });
  });
});
