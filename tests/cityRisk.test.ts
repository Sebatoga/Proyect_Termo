import { describe, expect, it } from "vitest";
import { defaultCityRules } from "../src/application/city/cityRules";
import { crisisRounds, hydroDamageRisk, rollHydroDamage, rollUnit, roundObjectiveMet } from "../src/application/city/cityRisk";

const rules = defaultCityRules;

describe("seeded rolls", () => {
  it("are reproducible, in [0, 1) and different per round, seed and channel", () => {
    const first = rollUnit(42, 2, 0);

    expect(rollUnit(42, 2, 0)).toBe(first);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(1);
    expect(new Set([rollUnit(42, 3, 0), rollUnit(43, 2, 0), rollUnit(42, 2, 1)]).has(first)).toBe(false);
  });

  it("spread evenly enough for gameplay probabilities", () => {
    const hits = Array.from({ length: 4000 }, (_, seed) => rollUnit(seed, 0, 0) < 0.8).filter(Boolean).length;

    expect(hits / 4000).toBeGreaterThan(0.76);
    expect(hits / 4000).toBeLessThan(0.84);
  });
});

describe("hydro damage risk", () => {
  it.each([
    { load: 0, risk: 0 },
    { load: 0.25, risk: 0 },
    { load: 0.5, risk: 0 },
    { load: 1, risk: 0.05 },
    { load: 1.5, risk: 0.425 },
    { load: 2, risk: 0.8 },
    { load: 3, risk: 0.8 },
  ])("is $risk at load $load", ({ load, risk }) => {
    expect(hydroDamageRisk(load, rules)).toBeCloseTo(risk, 12);
  });

  it("only rolls after the load is held for 6 seconds, then damages about as often as the risk says", () => {
    const notYet = rollHydroDamage({ seed: 1, roundIndex: 0, requestedM3s: 3, sustainedMs: 5_999 }, rules);

    expect(notYet).toMatchObject({ rolled: false, damaged: false, risk: 0.8 });
    const damaged = (requestedM3s: number): number => Array.from({ length: 4000 }, (_, seed) =>
      rollHydroDamage({ seed, roundIndex: 1, requestedM3s, sustainedMs: 6_000 }, rules).damaged).filter(Boolean).length / 4000;
    expect(damaged(3)).toBeGreaterThan(0.76);
    expect(damaged(3)).toBeLessThan(0.84);
    expect(damaged(1.5)).toBeGreaterThan(0.03);
    expect(damaged(1.5)).toBeLessThan(0.07);
    expect(damaged(0.7)).toBe(0);
  });

  it("rolls only the extra risk when the load rises after a survived window, so the round total follows the highest load held", () => {
    expect(rollHydroDamage({ seed: 1, roundIndex: 0, requestedM3s: 1.5, sustainedMs: 6_000, survivedRisk: 0.05 }, rules))
      .toMatchObject({ rolled: false, damaged: false, risk: 0.05 });
    const outcomes = Array.from({ length: 4000 }, (_, seed) => {
      const first = rollHydroDamage({ seed, roundIndex: 2, requestedM3s: 1.5, sustainedMs: 6_000 }, rules);
      if (first.damaged) return true;
      return rollHydroDamage({ seed, roundIndex: 2, requestedM3s: 3, sustainedMs: 6_000, survivedRisk: first.risk, escalation: 1 }, rules).damaged;
    }).filter(Boolean).length / 4000;

    expect(outcomes).toBeGreaterThan(0.76);
    expect(outcomes).toBeLessThan(0.84);
  });

  it("repeats the same outcome for the same seed and round so replays never change it", () => {
    const input = { seed: 7, roundIndex: 4, requestedM3s: 2.4, sustainedMs: 9_000 };

    expect(rollHydroDamage(input, rules)).toEqual(rollHydroDamage(input, rules));
  });
});

describe("city crises", () => {
  it("picks two different rounds between the second and the sixth, reproducibly", () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const rounds = crisisRounds(seed, rules);
      expect(rounds).toHaveLength(2);
      expect(new Set(rounds).size).toBe(2);
      expect(rounds.every((round) => round >= 1 && round <= 5)).toBe(true);
      expect(crisisRounds(seed, rules)).toEqual(rounds);
    }
  });

  it("varies with the seed", () => {
    const pairs = new Set(Array.from({ length: 60 }, (_, seed) => crisisRounds(seed, rules).join("-")));

    expect(pairs.size).toBeGreaterThan(3);
  });
});

describe("round energy objective", () => {
  it.each([
    { name: "everything served", critical: 40, total: 60, met: true },
    { name: "exactly at the thresholds", critical: 32, total: 42, met: true },
    { name: "critical just below 80 %", critical: 31.9, total: 60, met: false },
    { name: "total just below 70 %", critical: 40, total: 41.9, met: false },
  ])("is $met when $name", ({ critical, total, met }) => {
    expect(roundObjectiveMet({ criticalServedKW: critical, criticalDemandKW: 40, totalServedKW: total, totalDemandKW: 60 }, rules)).toBe(met);
  });

  it("is met when there is no demand to serve", () => {
    expect(roundObjectiveMet({ criticalServedKW: 0, criticalDemandKW: 0, totalServedKW: 0, totalDemandKW: 0 }, rules)).toBe(true);
  });
});

describe("damage risk factor (ECO-114 cards and research)", () => {
  it("halves the turbine damage risk with a factor of 0.5", () => {
    const full = rollHydroDamage({ seed: 1, roundIndex: 0, requestedM3s: 3, sustainedMs: 6_000 }, rules);
    const half = rollHydroDamage({ seed: 1, roundIndex: 0, requestedM3s: 3, sustainedMs: 6_000, riskFactor: 0.5 }, rules);
    expect(half.risk).toBeCloseTo(full.risk / 2, 12);
  });
});
