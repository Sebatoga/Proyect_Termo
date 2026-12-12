import { describe, expect, it } from "vitest";
import { createCity, roundIncome } from "../src/application/city/cityModel";
import type { CityState } from "../src/application/city/cityModel";
import { defaultCityRules as rules } from "../src/application/city/cityRules";
import { createCityGame } from "../src/application/city/createCityGame";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import { physicalScenario } from "../src/console/physicalScenario";
import { bridge as createBridge } from "./physicalHostBridgeFixtures";

// ECO-113 S2: coins, surplus and city actions in real time during a round.
const meets: PhysicalDecision = { requestedM3s: 1.5, batteryMode: "discharge" };
const fails: PhysicalDecision = { requestedM3s: 0, batteryMode: "idle" };

const setup = (patch: Partial<CityState> = {}) => {
  const game = createBridge();
  let elapsed = 0;
  const cityGame = createCityGame({
    rules, seed: 3, scenario: physicalScenario, bridge: () => game, city: { ...createCity(rules), ...patch }, elapsed: () => elapsed,
  });
  const live = (decision: PhysicalDecision) => {
    const projection = game.projectManual(decision);
    if (projection === null) throw new Error("no projection");
    return projection.record;
  };
  return { game, cityGame, live, at: (fraction: number) => { elapsed = fraction; } };
};

describe("live earnings during a round", () => {
  it("earns coins and surplus as time passes while the live projection meets the objective, and the close only settles the rest", () => {
    const { game, cityGame, live } = setup();
    const income = roundIncome(cityGame.snapshot().city, rules);
    cityGame.planRound();
    cityGame.accrue(0.25, live(meets));
    const partway = cityGame.snapshot().city;
    expect(partway.coins).toBeCloseTo(income * 0.25, 6);
    expect(partway.surplusKWh).toBeGreaterThan(0);

    game.confirmManual(meets);
    const closed = cityGame.closeRound();
    expect(closed.city.coins).toBeCloseTo(income, 6);
    expect(closed.lastClose?.income).toBeCloseTo(income, 6);
    expect(closed.city.surplusKWh).toBeCloseTo(closed.lastClose?.surplusKWh ?? Number.NaN, 5);
  });

  it("earns nothing while the live projection misses the objective", () => {
    const { cityGame, live } = setup();
    cityGame.planRound();
    cityGame.accrue(0.5, live(fails));

    expect(cityGame.snapshot().city.coins).toBe(0);
    expect(cityGame.snapshot().city.surplusKWh).toBe(0);
  });

  it("never earns more than one full round", () => {
    const { game, cityGame, live } = setup();
    const income = roundIncome(cityGame.snapshot().city, rules);
    cityGame.planRound();
    for (let tick = 0; tick < 10; tick += 1) cityGame.accrue(0.25, live(meets));
    expect(cityGame.snapshot().city.coins).toBeCloseTo(income, 6);
    game.confirmManual(meets);
    expect(cityGame.closeRound().city.coins).toBeCloseTo(income, 6);
  });
});

describe("city actions during a round", () => {
  it("builds and upgrades mid-round and applies the change to the round in progress", () => {
    const { cityGame } = setup({ surplusKWh: 1, coins: 10 });
    const before = cityGame.planRound().params;

    expect(cityGame.build("residential")).toMatchObject({ ok: true });
    expect(cityGame.upgrade("pv")).toMatchObject({ ok: true });
    const after = cityGame.snapshot().plan?.params;
    expect(after?.criticalDemandKW).toBeCloseTo(before.criticalDemandKW + 3, 9);
    expect(after?.pvAreaM2).toBeCloseTo(before.pvAreaM2 * 1.25, 9);
  });

  it("brings the turbine back from the moment it is repaired", () => {
    const { cityGame, at } = setup({ coins: 10 });
    cityGame.planRound();
    cityGame.damageHydro(0.2);
    expect(cityGame.snapshot().plan?.params.hydroUptimeFraction).toBeCloseTo(0.2, 9);
    at(0.5);
    expect(cityGame.repair()).toMatchObject({ ok: true });
    expect(cityGame.snapshot().plan?.params.hydroUptimeFraction).toBeCloseTo(0.7, 9);
  });

  it("restores a turbine broken in an earlier round for the rest of the current one", () => {
    const { cityGame, at } = setup({ coins: 10, hydroDamaged: true });
    expect(cityGame.planRound().params.hydroUptimeFraction).toBe(0);
    at(0.25);
    cityGame.repair();
    expect(cityGame.snapshot().plan?.params.hydroUptimeFraction).toBeCloseTo(0.75, 9);
  });

  it("still refuses actions once the game is over", () => {
    const { game, cityGame } = setup({ failureStreak: 1, surplusKWh: 5, coins: 20 });
    cityGame.planRound();
    game.confirmManual(fails);
    expect(cityGame.closeRound().status).toBe("defeat");
    expect(cityGame.build("residential")).toEqual({ ok: false, reason: "GAME_OVER" });
  });
});
