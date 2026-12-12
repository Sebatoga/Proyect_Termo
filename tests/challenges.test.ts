import { describe, expect, it } from "vitest";
import { CHALLENGES, createChallengeRunner, pulseTarget, scheduleChallenges, startChallenge, stepChallenge } from "../src/application/city/challenges";
import type { ChallengeInput, ChallengeKind, ChallengeLive, ChallengeReading, ChallengeState } from "../src/application/city/challenges";

// ECO-114 S1–S4: live challenges.
const reading: ChallengeReading = { lightHigh: true, temperatureC: 22, requestedM3s: 1.2, batteryMode: "idle" };
const good: ChallengeLive = { criticalCoverage: 1, totalCoverage: 0.95, soc: 0.8, objectiveMet: true };
const run = (kind: ChallengeKind, ticks: number, input: (tick: number) => Partial<ChallengeInput>, start: Partial<ChallengeReading> = {}): ChallengeState => {
  let state = startChallenge(kind, { ...reading, ...start });
  for (let tick = 0; tick < ticks; tick += 1) {
    const extra = input(tick);
    state = stepChallenge(state, { dtMs: 250, reading: { ...reading, ...extra.reading }, live: extra.live === undefined ? good : extra.live, ...(extra.press === undefined ? {} : { press: extra.press }) });
  }
  return state;
};

describe("sensor challenges (S1)", () => {
  it("wins the cloud test when the light is covered 8 s while the objective holds", () => {
    expect(run("cloud", 40, () => ({ reading: { ...reading, lightHigh: false } }))).toMatchObject({ status: "won", reward: { coins: 3 } });
  });
  it("does not count covered time when the city misses its objective", () => {
    const state = run("cloud", 80, () => ({ reading: { ...reading, lightHigh: false }, live: { ...good, objectiveMet: false } }));
    expect(state).toMatchObject({ status: "lost" });
  });
  it("wins the heat test after warming the sensor 2 °C above its starting value for 5 s", () => {
    expect(run("heat", 20, () => ({ reading: { ...reading, temperatureC: 24.5 } }))).toMatchObject({ status: "won" });
    expect(run("heat", 80, () => ({ reading: { ...reading, temperatureC: 23 } }))).toMatchObject({ status: "lost" });
  });
  it("ignores an invalid reading instead of inventing progress", () => {
    const state = run("sun", 80, () => ({ reading: { ...reading, lightHigh: null } }));
    expect(state).toMatchObject({ status: "lost", holdMs: 0 });
  });
});

describe("turbine pulse (S2)", () => {
  it("pays more the closer the potentiometer follows the moving target", () => {
    const followed = run("pulse", 80, (tick) => ({ reading: { ...reading, requestedM3s: pulseTarget(tick * 250) } }));
    expect(followed).toMatchObject({ status: "won", reward: { coins: 4 } });
    const ignored = run("pulse", 80, () => ({ reading: { ...reading, requestedM3s: 3 } }));
    expect(ignored).toMatchObject({ status: "lost" });
  });
  it("keeps the target in the low-risk band", () => {
    for (let ms = 0; ms < 20_000; ms += 100) {
      expect(pulseTarget(ms)).toBeGreaterThanOrEqual(0.9 - 1e-9);
      expect(pulseTarget(ms)).toBeLessThanOrEqual(1.6 + 1e-9);
    }
  });
});

describe("crisis emergency (S3)", () => {
  it("starts the reserve after three battery-button changes within 6 s", () => {
    const modes = ["charge", "discharge", "idle"];
    const state = run("emergency", 6, (tick) => ({ reading: { ...reading, batteryMode: modes[tick % 3] ?? "idle" } }));
    expect(state).toMatchObject({ status: "won", reward: { emergency: true } });
  });
  it("also counts on-screen presses and fails when too slow", () => {
    expect(run("emergency", 3, () => ({ press: true }))).toMatchObject({ status: "won" });
    expect(run("emergency", 30, (tick) => ({ press: tick === 0 }))).toMatchObject({ status: "lost" });
  });
});

describe("citizen requests (S4)", () => {
  it("rewards a hospital kept at full critical coverage for 20 s and penalises a lapse", () => {
    expect(run("hospital", 80, () => ({}))).toMatchObject({ status: "won", reward: { coins: 3 } });
    const lapsing = run("hospital", 120, (tick) => ({ live: { ...good, criticalCoverage: tick % 40 === 39 ? 0.5 : 1 } }));
    expect(lapsing).toMatchObject({ status: "lost", reward: { population: -2 } });
  });
  it("rewards the factory at 90 % total coverage and the school with a half-full battery", () => {
    expect(run("factory", 60, () => ({}))).toMatchObject({ status: "won", reward: { coins: 4 } });
    expect(run("school", 80, () => ({}))).toMatchObject({ status: "won", reward: { coins: 2 } });
    expect(run("school", 80, () => ({ live: { ...good, soc: 0.3 } }))).toMatchObject({ status: "lost" });
  });
});

describe("challenge schedule", () => {
  it("plans two seeded challenges per round, only uses sensors with the module and ends crises with the emergency", () => {
    for (let seed = 0; seed < 100; seed += 1) {
      const manual = scheduleChallenges(seed, 1, { device: false, crisis: false });
      expect(manual).toHaveLength(2);
      expect(manual.some(({ kind }) => CHALLENGES[kind].device)).toBe(false);
      expect(manual[0]?.kind).not.toBe(manual[1]?.kind);
      expect(scheduleChallenges(seed, 1, { device: true, crisis: true })[1]?.kind).toBe("emergency");
      expect(scheduleChallenges(seed, 1, { device: true, crisis: false })).toEqual(scheduleChallenges(seed, 1, { device: true, crisis: false }));
    }
  });
});

describe("challenge runner", () => {
  it("starts each scheduled challenge on time and reports it once when it ends", () => {
    const runner = createChallengeRunner(() => 7);
    runner.startRound(0, { device: false, crisis: false });
    const finished: ChallengeState[] = [];
    for (let tick = 0; tick < 480; tick += 1) {
      const done = runner.tick(250, reading, good);
      if (done !== null) finished.push(done);
    }
    expect(finished.map(({ kind }) => kind)).toEqual(scheduleChallenges(7, 0, { device: false, crisis: false }).map(({ kind }) => kind));
    expect(runner.snapshot().upcoming).toBe(0);
    runner.endRound();
    expect(runner.snapshot().active).toBeNull();
  });
});
