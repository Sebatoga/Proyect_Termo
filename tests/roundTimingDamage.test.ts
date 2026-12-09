import { describe, expect, it } from "vitest";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import { createRoundClock, ROUND_DURATION_MS } from "../src/application/round-session/createRoundClock";
import { createRoundTimingController } from "../src/console/createRoundTimingController";
import { bridge } from "./physicalHostBridgeFixtures";

type Roll = Readonly<{ rolled: boolean; damaged: boolean; risk: number }>;
type EvaluateInput = Readonly<{ requestedM3s: number; sustainedMs: number; survivedRisk: number; escalation: number }>;
const decision: PhysicalDecision = { requestedM3s: 3, batteryMode: "auto" };

const setup = (roll: (input: EvaluateInput) => Roll) => {
  const game = bridge();
  const clock = createRoundClock();
  let now = 0;
  let load: number | null = 3;
  const calls: EvaluateInput[] = [];
  const damaged: number[] = [];
  const timing = createRoundTimingController({
    clock, now: () => now, bridge: () => game, readManualDecision: () => decision, onChange: () => undefined,
    hydroWatch: {
      requestedM3s: () => load, thresholdM3s: 0.75, windowMs: 6_000,
      evaluate: (input) => { calls.push(input); return roll(input); },
      onDamaged: (fraction) => { damaged.push(fraction); },
    },
  });
  return { timing, calls, damaged, game, clock, at: (ms: number) => { now = ms; timing.update(); }, setLoad: (next: number | null) => { load = next; } };
};
const survive = (risk: number) => (): Roll => ({ rolled: true, damaged: false, risk });

describe("live hydro damage watch", () => {
  it("rolls once per 6 seconds of sustained risky load and carries the survived risk forward", () => {
    const run = setup(survive(0.05));
    run.timing.start();
    run.at(5_999);
    expect(run.calls).toHaveLength(0);

    run.at(6_000);
    run.at(12_000);

    expect(run.calls).toEqual([
      { requestedM3s: 3, sustainedMs: 6_000, survivedRisk: 0, escalation: 0 },
      { requestedM3s: 3, sustainedMs: 6_000, survivedRisk: 0.05, escalation: 1 },
    ]);
    expect(run.damaged).toEqual([]);
  });

  it("starts the count over when the load falls to a safe level", () => {
    const run = setup(survive(0.05));
    run.timing.start();
    run.at(4_000);
    run.setLoad(0.5);
    run.at(5_000);
    run.setLoad(3);
    run.at(10_000);
    expect(run.calls).toHaveLength(0);

    run.at(11_000);
    expect(run.calls).toHaveLength(1);
  });

  it("reports the share of the round the plant kept producing and stops rolling after the damage", () => {
    const run = setup(() => ({ rolled: true, damaged: true, risk: 0.8 }));
    run.timing.start();
    run.at(6_000);
    run.at(30_000);

    expect(run.damaged).toEqual([6_000 / ROUND_DURATION_MS]);
    expect(run.calls).toHaveLength(1);
  });

  it("does not count time without a usable decision or while the round is not running", () => {
    const run = setup(survive(0.05));
    run.at(20_000);
    run.timing.start();
    run.setLoad(null);
    run.at(28_000);
    run.at(36_000);

    expect(run.calls).toHaveLength(0);
  });

  it("forgets the damage and the survived risk when the next round starts", () => {
    const run = setup(() => ({ rolled: true, damaged: true, risk: 0.8 }));
    run.timing.start();
    run.at(6_000);
    run.timing.closeNow(decision);
    run.timing.next();
    run.at(7_000);
    run.timing.start();
    run.at(13_000);

    expect(run.damaged).toHaveLength(2);
    expect(run.calls[1]).toMatchObject({ survivedRisk: 0, escalation: 0 });
  });
});
