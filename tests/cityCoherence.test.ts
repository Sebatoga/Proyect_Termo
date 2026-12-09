import { describe, expect, it } from "vitest";
import { createCity } from "../src/application/city/cityModel";
import type { CityState } from "../src/application/city/cityModel";
import { crisisRounds, rollUnit } from "../src/application/city/cityRisk";
import { defaultCityRules } from "../src/application/city/cityRules";
import { createCityGame } from "../src/application/city/createCityGame";
import { resolveCityGameOutcome } from "../src/application/city/resolveCityGameOutcome";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import { physicalScenario } from "../src/console/physicalScenario";
import { bridge as createBridge } from "./physicalHostBridgeFixtures";

const rules = defaultCityRules;
const setup = (patch: Partial<CityState> = {}) => {
  const game = createBridge();
  const cityGame = createCityGame({ rules, seed: 3, scenario: physicalScenario, bridge: () => game, city: { ...createCity(rules), ...patch } });
  return { game, cityGame };
};

describe("surplus energy (S2, S8)", () => {
  it("banks only the energy that was neither served nor stored in the battery", () => {
    const { game, cityGame } = setup();
    cityGame.planRound();
    game.confirmManual({ requestedM3s: 3, batteryMode: "auto" });
    const record = game.snapshot().physical.history[0];
    const closed = cityGame.closeRound();

    expect(record?.dispatch.chargeKW).toBeGreaterThan(0);
    const dtH = (record?.endSimulatedS ?? 0) / 3600 - (record?.startSimulatedS ?? 0) / 3600;
    expect(closed.lastClose?.surplusKWh).toBeCloseTo((record?.dispatch.curtailmentKW ?? Number.NaN) * dtH, 9);
    expect(closed.city.surplusKWh).toBeCloseTo(closed.lastClose?.surplusKWh ?? Number.NaN, 9);
  });

  it("banks the whole spare generation when the battery does not charge", () => {
    const { game, cityGame } = setup();
    cityGame.planRound();
    game.confirmManual({ requestedM3s: 3, batteryMode: "discharge" });
    const record = game.snapshot().physical.history[0];
    const closed = cityGame.closeRound();
    const generationKW = (record?.generation.hydro.powerKW ?? 0) + (record?.generation.pv.powerKW ?? 0);
    const served = (record?.dispatch.criticalServedKW ?? 0) + (record?.dispatch.nonCriticalServedKW ?? 0);

    expect(record?.dispatch.chargeKW).toBe(0);
    expect(closed.lastClose?.surplusKWh).toBeCloseTo(Math.max(0, generationKW - served) / 60, 9);
  });
});

describe("city actions only between rounds (S2, S3, S9)", () => {
  it("refuses building, upgrading and repairing while a round is in progress", () => {
    const { cityGame } = setup({ surplusKWh: 5, coins: 20, hydroDamaged: true });
    cityGame.planRound();

    expect(cityGame.build("residential")).toEqual({ ok: false, reason: "ROUND_IN_PROGRESS" });
    expect(cityGame.upgrade("pv")).toEqual({ ok: false, reason: "ROUND_IN_PROGRESS" });
    expect(cityGame.repair()).toEqual({ ok: false, reason: "ROUND_IN_PROGRESS" });
    expect(cityGame.snapshot().city).toMatchObject({ surplusKWh: 5, coins: 20, hydroDamaged: true });
  });

  it("refuses actions once the game is over", () => {
    const { game, cityGame } = setup({ failureStreak: 1, surplusKWh: 5, coins: 20 });
    cityGame.planRound();
    game.confirmManual({ requestedM3s: 0, batteryMode: "idle" });
    expect(cityGame.closeRound().status).toBe("defeat");

    expect(cityGame.build("residential")).toEqual({ ok: false, reason: "GAME_OVER" });
    expect(cityGame.upgrade("battery")).toEqual({ ok: false, reason: "GAME_OVER" });
  });
});

describe("closing a round once (S9)", () => {
  it("settles each saved round exactly once", () => {
    const { game, cityGame } = setup();
    cityGame.planRound();
    game.confirmManual({ requestedM3s: 3, batteryMode: "discharge" });
    const first = cityGame.closeRound();
    const again = cityGame.closeRound();

    expect(again).toEqual(first);
    expect(again.city.coins).toBe(8);
  });

  it("refuses to settle a round the city never planned instead of inventing parameters", () => {
    const { game, cityGame } = setup();
    game.confirmManual({ requestedM3s: 3, batteryMode: "auto" });

    expect(() => cityGame.closeRound()).toThrow();
  });
});

describe("independent seeded streams (S4, S5, S9)", () => {
  it("draws crisis rounds from a stream no hydro roll can reuse", () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const crisisDraws = [0, 1].map((pick) => rollUnit(seed, -1, pick));
      const hydroDraws = [0, 1, 2, 3, 4, 5].flatMap((round) => Array.from({ length: 20 }, (_, channel) => rollUnit(seed, round, channel)));
      expect(crisisDraws.some((draw) => hydroDraws.includes(draw))).toBe(false);
      expect(crisisRounds(seed, rules)).toHaveLength(2);
    }
  });
});

describe("single final outcome (S6, S8)", () => {
  const expectedRounds = 6;
  it("ends in defeat as soon as the city loses two rounds in a row, whatever the scorecard says", () => {
    expect(resolveCityGameOutcome({ cityStatus: "defeat", scorecardOutcome: "incomplete", roundsResolved: 3, expectedRounds }))
      .toEqual({ status: "defeat", cause: "exodus", roundsResolved: 3 });
  });

  it("keeps the game running while rounds remain", () => {
    expect(resolveCityGameOutcome({ cityStatus: "running", scorecardOutcome: "incomplete", roundsResolved: 2, expectedRounds }))
      .toEqual({ status: "running", cause: null, roundsResolved: 2 });
  });

  it("lets the scorecard decide a city that survived the six rounds", () => {
    expect(resolveCityGameOutcome({ cityStatus: "survived", scorecardOutcome: "victory", roundsResolved: 6, expectedRounds }))
      .toEqual({ status: "victory", cause: "scorecard", roundsResolved: 6 });
    expect(resolveCityGameOutcome({ cityStatus: "survived", scorecardOutcome: "defeat", roundsResolved: 6, expectedRounds }))
      .toEqual({ status: "defeat", cause: "scorecard", roundsResolved: 6 });
    expect(resolveCityGameOutcome({ cityStatus: "survived", scorecardOutcome: "incomplete", roundsResolved: 6, expectedRounds }))
      .toEqual({ status: "incomplete", cause: "scorecard", roundsResolved: 6 });
  });

  it("never reports victory before the sixth round is saved", () => {
    expect(resolveCityGameOutcome({ cityStatus: "survived", scorecardOutcome: "victory", roundsResolved: 5, expectedRounds }).status)
      .toBe("incomplete");
  });
});

describe("full game is reproducible from the seed (S9)", () => {
  const playAll = (seed: number) => {
    const game = createBridge();
    const cityGame = createCityGame({ rules, seed, scenario: physicalScenario, bridge: () => game });
    const decisions: PhysicalDecision[] = [{ requestedM3s: 3, batteryMode: "discharge" }, { requestedM3s: 3, batteryMode: "auto" }];
    const trace = [];
    for (let round = 0; round < 6 && cityGame.snapshot().status === "running"; round += 1) {
      cityGame.build("residential");
      cityGame.planRound();
      game.confirmManual(decisions[round % 2] ?? { requestedM3s: 3, batteryMode: "auto" });
      trace.push(cityGame.closeRound());
    }
    return trace;
  };

  it("replays the same city, coins, crises and outcome", () => {
    expect(playAll(77)).toEqual(playAll(77));
  });
});

describe("every seeded game can always resolve its next round (S8, S9)", () => {
  it("never freezes, even after damage, repairs, upgrades and a fully drained bigger battery", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const game = createBridge();
      const cityGame = createCityGame({ rules, seed, scenario: physicalScenario, bridge: () => game });
      for (let round = 0; round < 6 && cityGame.snapshot().status === "running"; round += 1) {
        for (const kind of ["residential", "commercial", "industrial"] as const) cityGame.build(kind);
        if (cityGame.snapshot().city.hydroDamaged) cityGame.repair();
        for (const kind of ["battery", "hydro", "pv"] as const) cityGame.upgrade(kind);
        cityGame.planRound();
        if (rollUnit(seed, round, 0) < 0.8) cityGame.damageHydro(0.05);
        const response = game.confirmManual({ requestedM3s: 3, batteryMode: round % 2 === 0 ? "discharge" : "auto" });
        expect(response, `seed ${seed} round ${round + 1}`).toMatchObject({ ok: true });
        cityGame.closeRound();
      }
      expect(cityGame.snapshot().status).not.toBe("running");
    }
  });
});

describe("photovoltaic upgrades keep the panel model stable (S3, S8)", () => {
  it("scales the panel heat capacity with its area, so a fully upgraded array still resolves every round", () => {
    const game = createBridge();
    const cityGame = createCityGame({ rules, seed: 29, scenario: physicalScenario, bridge: () => game, city: { ...createCity(rules), coins: 99 } });
    for (let level = 0; level < 3; level += 1) expect(cityGame.upgrade("pv")).toMatchObject({ ok: true });
    for (let round = 0; round < 6 && cityGame.snapshot().status === "running"; round += 1) {
      const { params } = cityGame.planRound();
      const base = physicalScenario.rounds[round]?.pv;
      expect(params.pvCapacityJK / params.pvAreaM2).toBeCloseTo((base?.capacityJK ?? 0) / (base?.areaM2 ?? 1), 6);
      expect(game.confirmManual({ requestedM3s: 3, batteryMode: "auto" }), `round ${round + 1}`).toMatchObject({ ok: true });
      cityGame.closeRound();
    }
  });
});
