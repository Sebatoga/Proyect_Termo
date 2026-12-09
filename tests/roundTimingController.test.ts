import { describe, expect, it } from "vitest";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import { createRoundClock, ROUND_DURATION_MS } from "../src/application/round-session/createRoundClock";
import { createRoundTimingController } from "../src/console/createRoundTimingController";
import { bridge, hostSnapshot } from "./physicalHostBridgeFixtures";

const decision: PhysicalDecision = { requestedM3s: 2, batteryMode: "auto" };

const setup = (manual: PhysicalDecision | null = decision) => {
  const game = bridge();
  const clock = createRoundClock();
  let now = 0;
  let manualDecision = manual;
  const changes: string[] = [];
  const timing = createRoundTimingController({
    clock, now: () => now, bridge: () => game, readManualDecision: () => manualDecision,
    onChange: (kind) => changes.push(kind),
  });
  return {
    game, clock, timing, changes,
    at: (ms: number) => { now = ms; timing.update(); },
    setManual: (next: PhysicalDecision | null) => { manualDecision = next; },
    now: () => now,
  };
};

describe("round timing controller", () => {
  it("saves the manual decision once when the 120 seconds end and waits in review", () => {
    const run = setup();
    run.timing.start();
    run.at(ROUND_DURATION_MS - 1);
    expect(run.game.snapshot().physical.roundIndex).toBe(0);

    run.at(ROUND_DURATION_MS);
    run.at(ROUND_DURATION_MS + 5_000);

    expect(run.game.snapshot().physical).toMatchObject({ roundIndex: 1 });
    expect(run.game.snapshot().physical.history[0]?.decision).toEqual(decision);
    expect(run.clock.snapshot()).toMatchObject({ phase: "review", round: 0 });
    run.timing.next();
    expect(run.clock.snapshot()).toMatchObject({ phase: "ready", round: 1 });
  });

  it("does not run or save anything before the group starts the round", () => {
    const run = setup();
    run.at(ROUND_DURATION_MS * 2);

    expect(run.clock.snapshot().phase).toBe("ready");
    expect(run.game.snapshot().physical.roundIndex).toBe(0);
  });

  it("closes early on request and refuses to close a round that is not running", () => {
    const run = setup();
    expect(run.timing.closeNow(decision)).toBeNull();
    run.timing.start();
    run.at(20_000);

    expect(run.timing.closeNow(decision)).toMatchObject({ ok: true, reason: "ROUND_RESOLVED" });
    expect(run.game.snapshot().physical.roundIndex).toBe(1);
    expect(run.clock.snapshot().phase).toBe("review");
  });

  it("pauses at zero with an invalid manual decision and saves as soon as it is valid", () => {
    const run = setup(null);
    run.timing.start();
    run.at(ROUND_DURATION_MS);

    expect(run.clock.snapshot()).toMatchObject({ phase: "paused", pauseReason: "manual-decision", remainingMs: 0 });
    expect(run.game.snapshot().physical.roundIndex).toBe(0);

    run.setManual(decision);
    run.at(ROUND_DURATION_MS + 10_000);
    expect(run.clock.snapshot().phase).toBe("review");
    expect(run.game.snapshot().physical.roundIndex).toBe(1);
  });

  it("saves the latest board reading at zero without the confirm button", () => {
    const run = setup();
    run.timing.start();
    run.game.ingest(hostSnapshot(1, { confirm: false, batteryMode: "charge" }), 100);
    run.at(100);
    run.game.ingest(hostSnapshot(2, { confirm: false, batteryMode: "discharge" }), ROUND_DURATION_MS - 100);
    run.at(ROUND_DURATION_MS);

    expect(run.game.snapshot().roundSources[0]).toMatchObject({ kind: "device", sequence: 2 });
    expect(run.game.snapshot().physical.history[0]?.decision.batteryMode).toBe("discharge");
    expect(run.clock.snapshot().phase).toBe("review");
  });

  it("pauses without spending time while the board reading fails and never reuses old data", () => {
    const run = setup();
    run.timing.start();
    run.game.ingest(hostSnapshot(1, { confirm: false }), 1_000);
    run.at(1_000);
    run.at(30_000);
    expect(run.clock.snapshot()).toMatchObject({ phase: "paused", pauseReason: "board-reading", remainingMs: ROUND_DURATION_MS - 30_000 });

    run.at(ROUND_DURATION_MS + 20_000);
    expect(run.clock.snapshot()).toMatchObject({ phase: "paused", remainingMs: ROUND_DURATION_MS - 30_000 });
    expect(run.game.snapshot().physical.roundIndex).toBe(0);

    run.game.ingest(hostSnapshot(2, { confirm: false }), ROUND_DURATION_MS + 20_000);
    run.at(ROUND_DURATION_MS + 20_000);
    expect(run.clock.snapshot()).toMatchObject({ phase: "running", pauseReason: null });
    const end = ROUND_DURATION_MS + 20_000 + (ROUND_DURATION_MS - 30_000);
    run.game.ingest(hostSnapshot(3, { confirm: false }), end - 100);
    run.at(end);
    expect(run.clock.snapshot().phase).toBe("review");
    expect(run.game.snapshot().roundSources[0]).toMatchObject({ kind: "device", sequence: 3 });
  });

  it("continues with the manual decision when the board disconnects", () => {
    const run = setup();
    run.timing.start();
    run.game.ingest(hostSnapshot(1, { confirm: false }), 1_000);
    run.at(1_000);
    run.game.disconnect();
    run.at(2_000);

    expect(run.clock.snapshot().phase).toBe("running");
    run.at(ROUND_DURATION_MS);
    expect(run.game.snapshot().roundSources[0]).toEqual({ kind: "manual" });
  });

  it("ends the sequence after the sixth round and starts over on reset", () => {
    const run = setup();
    for (let round = 0; round < 6; round += 1) {
      run.timing.start();
      run.timing.closeNow(decision);
      run.timing.next();
    }

    expect(run.clock.snapshot().phase).toBe("completed");
    run.game.reset();
    run.timing.reset();
    expect(run.clock.snapshot()).toMatchObject({ phase: "ready", round: 0 });
  });

  it("tells the game a round was saved and ends the sequence when the game says it is over", () => {
    const game = bridge();
    const clock = createRoundClock();
    let over = false;
    let saved = 0;
    const timing = createRoundTimingController({
      clock, now: () => 0, bridge: () => game, readManualDecision: () => decision, onChange: () => undefined,
      afterRound: () => { saved += 1; return over; },
    });
    timing.start();
    timing.closeNow(decision);
    expect(saved).toBe(1);
    expect(clock.snapshot().phase).toBe("review");

    timing.next();
    over = true;
    timing.start();
    timing.closeNow(decision);

    expect(saved).toBe(2);
    expect(clock.snapshot().phase).toBe("completed");
  });

  it("reports state changes separately from plain ticks", () => {
    const run = setup();
    run.timing.start();
    run.changes.length = 0;
    run.at(1_000);
    run.timing.closeNow(decision);

    expect(run.changes).toEqual(["tick", "state"]);
  });
});
