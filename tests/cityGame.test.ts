import { describe, expect, it } from "vitest";
import { createCityGame } from "../src/application/city/createCityGame";
import { createCity } from "../src/application/city/cityModel";
import type { CityState } from "../src/application/city/cityModel";
import { crisisRounds } from "../src/application/city/cityRisk";
import { defaultCityRules } from "../src/application/city/cityRules";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import { physicalScenario } from "../src/console/physicalScenario";
import { createPhysicalHostBridge } from "../src/application/round-session/createPhysicalHostBridge";
import { bridge as createBridge, policy } from "./physicalHostBridgeFixtures";

const rules = defaultCityRules;
const strong: PhysicalDecision = { requestedM3s: 3, batteryMode: "auto" };
const none: PhysicalDecision = { requestedM3s: 0, batteryMode: "idle" };

const setup = (seed = 3, patch: Partial<CityState> = {}) => {
  const game = createBridge();
  const city = createCity(rules);
  const cityGame = createCityGame({ rules, seed, scenario: physicalScenario, bridge: () => game, city: { ...city, ...patch } });
  return { game, cityGame, play: (decision: PhysicalDecision) => { cityGame.planRound(); game.confirmManual(decision); return cityGame.closeRound(); } };
};
const baseRound = (index: number) => {
  const round = physicalScenario.rounds[index];
  if (round === undefined) throw new Error("no round");
  return round;
};
const nonCrisisRound = (seed: number): number => [0, 1, 2, 3, 4, 5].find((index) => !crisisRounds(seed, rules).includes(index)) ?? 0;

describe("round plan from the city", () => {
  it("keeps the base scenario while the city is the starting one", () => {
    const { cityGame } = setup(3);
    const index = nonCrisisRound(3);
    expect(index).toBe(0);

    const plan = cityGame.planRound();

    expect(plan).toMatchObject({ roundIndex: 0, crisis: false });
    expect(plan.params).toEqual({
      criticalDemandKW: baseRound(0).criticalDemandKW, nonCriticalDemandKW: baseRound(0).nonCriticalDemandKW,
      pvAreaM2: baseRound(0).pv.areaM2, pvCapacityJK: baseRound(0).pv.capacityJK, hydroEfficiency: baseRound(0).hydro.efficiency, hydroUptimeFraction: 1, batteryCapacityBonusKWh: 0,
    });
  });

  it("adds the permanent demand of every new building and spends surplus energy", () => {
    const { cityGame } = setup(3, { surplusKWh: 1.3 });

    expect(cityGame.build("commercial")).toMatchObject({ ok: true });
    expect(cityGame.build("industrial")).toMatchObject({ ok: true });
    expect(cityGame.build("residential")).toEqual({ ok: false, reason: "INSUFFICIENT_SURPLUS" });
    const { params } = cityGame.planRound();

    expect(params.nonCriticalDemandKW).toBe(baseRound(0).nonCriticalDemandKW + 5 + 8);
    expect(params.criticalDemandKW).toBe(baseRound(0).criticalDemandKW);
    expect(cityGame.snapshot().city.surplusKWh).toBeCloseTo(0, 9);
  });

  it("raises demand by 35 % in exactly two crisis rounds", () => {
    const { cityGame, game } = setup(11);
    const crises = crisisRounds(11, rules);
    const seen: number[] = [];
    for (let index = 0; index < 6; index += 1) {
      const plan = cityGame.planRound();
      if (plan.crisis) seen.push(index);
      expect(plan.params.criticalDemandKW).toBeCloseTo(baseRound(index).criticalDemandKW * (plan.crisis ? 1.35 : 1), 9);
      game.confirmManual(strong);
      cityGame.closeRound();
    }

    expect(seen).toEqual(crises);
  });

  it("turns station upgrades into stronger stations", () => {
    const { cityGame } = setup(3, { coins: 15 });
    cityGame.upgrade("pv");
    cityGame.upgrade("hydro");
    cityGame.upgrade("battery");
    const { params } = cityGame.planRound();

    expect(params.pvAreaM2).toBeCloseTo(baseRound(0).pv.areaM2 * 1.25, 9);
    expect(params.hydroEfficiency).toBeCloseTo(baseRound(0).hydro.efficiency + 0.05, 9);
    expect(params.batteryCapacityBonusKWh).toBe(0.5);
    expect(cityGame.snapshot().city.coins).toBe(0);
  });
});

describe("hydro damage", () => {
  it("cuts hydro for the rest of the round, keeps it out next round and only a paid repair restores it", () => {
    // Nobody left to work in shops and factories: no coins, so the repair stays unaffordable.
    const { cityGame, game } = setup(3, { coins: 0, population: 0 });
    cityGame.planRound();
    cityGame.damageHydro(0);
    expect(cityGame.snapshot().plan?.params.hydroUptimeFraction).toBe(0);
    game.confirmManual(strong);
    cityGame.closeRound();

    expect(cityGame.snapshot().city.hydroDamaged).toBe(true);
    expect(cityGame.repair()).toEqual({ ok: false, reason: "INSUFFICIENT_COINS" });
    expect(cityGame.planRound().params.hydroUptimeFraction).toBe(0);
  });

  it("brings hydro back once the repair is paid", () => {
    const { cityGame } = setup(3, { coins: 6, hydroDamaged: true });

    expect(cityGame.repair()).toMatchObject({ ok: true });
    expect(cityGame.planRound().params.hydroUptimeFraction).toBe(1);
    expect(cityGame.snapshot().city.coins).toBe(0);
  });
});

describe("closing a round", () => {
  it("pays coins, grows people and banks the unstored surplus when the objective is met", () => {
    const { play, cityGame } = setup(3);
    const closed = play({ requestedM3s: 3, batteryMode: "discharge" });

    expect(closed.lastClose).toMatchObject({ objectiveMet: true, income: 10 });
    expect(closed.lastClose?.surplusKWh).toBeGreaterThan(0);
    expect(closed.city.coins).toBe(10);
    expect(closed.status).toBe("running");
    expect(cityGame.snapshot().city.surplusKWh).toBeGreaterThan(0);
  });

  it("loses people when the objective fails and ends the game on the second failure in a row", () => {
    const { play } = setup(3);
    const first = play(none);
    expect(first.lastClose?.objectiveMet).toBe(false);
    expect(first.city).toMatchObject({ population: 15, failureStreak: 1 });
    expect(first.status).toBe("running");

    const second = play(none);
    expect(second.status).toBe("defeat");
  });

  it("marks the city as survived after the sixth round without two failures in a row", () => {
    const easy = { ...physicalScenario, rounds: physicalScenario.rounds.map((round) => ({ ...round, criticalDemandKW: 10, nonCriticalDemandKW: 5 })) };
    const created = createPhysicalHostBridge({ session: easy, policy });
    if (!created.ok) throw new Error(created.reason);
    const cityGame = createCityGame({ rules, seed: 3, scenario: easy, bridge: () => created.bridge });
    let status = cityGame.snapshot().status;
    for (let round = 0; round < 6; round += 1) {
      cityGame.planRound();
      created.bridge.confirmManual(strong);
      status = cityGame.closeRound().status;
      if (round < 5) expect(status).toBe("running");
    }

    expect(status).toBe("survived");
  });
});
