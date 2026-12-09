import { describe, expect, it } from "vitest";
import { defaultCityRules as rules } from "../src/application/city/cityRules";
import { getPhysicalScenario } from "../src/console/physicalScenario";
import { strategies, summarise } from "./cityBalanceHarness";
import type { StrategySummary } from "./cityBalanceHarness";

// Provisional gameplay targets (ECO-112 rebalance, 2026-12-09); simulated players, not a playtest.
const SEEDS = 80;
const run = (difficulty: "normal" | "difficult"): Readonly<Record<string, StrategySummary>> =>
  Object.fromEntries(strategies.map((strategy) => [strategy.name, summarise(getPhysicalScenario(difficulty), rules, strategy, SEEDS)]));
const rate = (summary: StrategySummary | undefined): number => (summary?.wins ?? Number.NaN) / SEEDS;

describe("seeded balance of the live city", () => {
  const normal = run("normal");
  const difficult = run("difficult");

  it("never lets a passive or reckless group win by luck", () => {
    expect(normal.idle?.wins).toBe(0);
    expect(difficult.idle?.wins).toBe(0);
    expect(rate(normal["reckless max hydro"])).toBeLessThanOrEqual(0.15);
    expect(rate(difficult["reckless max hydro"])).toBeLessThanOrEqual(0.15);
  });

  it("lets careful groups win most games in both difficulties", () => {
    expect(rate(normal["steady 1.5 auto"])).toBeGreaterThanOrEqual(0.75);
    expect(rate(normal["planner, no growth"])).toBeGreaterThanOrEqual(0.85);
    expect(rate(difficult["planner, no growth"])).toBeGreaterThanOrEqual(0.8);
  });

  it("makes growing the city possible and worth it, at a higher risk in Difficult", () => {
    const growing = normal["planner, grows city"];
    expect(growing?.built).toBeGreaterThanOrEqual(1);
    expect(growing?.population ?? 0).toBeGreaterThan(normal["planner, no growth"]?.population ?? Number.POSITIVE_INFINITY);
    expect(rate(growing)).toBeGreaterThanOrEqual(0.75);
    expect(rate(difficult["planner, grows city"])).toBeLessThan(rate(growing));
  });
});
