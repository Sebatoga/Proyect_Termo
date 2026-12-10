import { describe, expect, it } from "vitest";
import { createCity } from "../src/application/city/cityModel";
import type { CityState } from "../src/application/city/cityModel";
import { defaultCityRules as rules } from "../src/application/city/cityRules";
import { createCityGame } from "../src/application/city/createCityGame";
import { drawGoals, drawOffer, evaluateGoal } from "../src/application/city/gameExtras";
import type { GameStats } from "../src/application/city/gameExtras";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import { physicalScenario } from "../src/console/physicalScenario";
import { bridge as createBridge } from "./physicalHostBridgeFixtures";

// ECO-115: side goals (8), streak bonus (11) and surprise offers (9).
const meets: PhysicalDecision = { requestedM3s: 1.5, batteryMode: "discharge" };
const setup = (patch: Partial<CityState> = {}, seed = 3) => {
  const game = createBridge();
  const cityGame = createCityGame({ rules, seed, scenario: physicalScenario, bridge: () => game, city: { ...createCity(rules), ...patch } });
  const play = (decision: PhysicalDecision = meets) => { cityGame.planRound(); game.confirmManual(decision); return cityGame.closeRound(); };
  return { game, cityGame, play };
};
const stats = (patch: Partial<GameStats> = {}): GameStats => ({
  homesBuilt: 0, soldKWh: 0, damages: 0, research: 0, challengesWon: 0, bestStreak: 0, population: 20, finished: false, ...patch,
});

describe("side goals (8)", () => {
  it("draws three different goals per game from the seed", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const goals = drawGoals(seed);
      expect(new Set(goals).size).toBe(3);
      expect(drawGoals(seed)).toEqual(goals);
    }
  });

  it("evaluates goals as met, pending or failed", () => {
    expect(evaluateGoal("homes3", stats({ homesBuilt: 3 }))).toBe("met");
    expect(evaluateGoal("homes3", stats({ homesBuilt: 1 }))).toBe("pending");
    expect(evaluateGoal("homes3", stats({ homesBuilt: 1, finished: true }))).toBe("failed");
    expect(evaluateGoal("noDamage", stats())).toBe("pending");
    expect(evaluateGoal("noDamage", stats({ damages: 1 }))).toBe("failed");
    expect(evaluateGoal("noDamage", stats({ finished: true }))).toBe("met");
    expect(evaluateGoal("pop30", stats({ population: 31, finished: true }))).toBe("met");
    expect(evaluateGoal("sell05", stats({ soldKWh: 0.5 }))).toBe("met");
  });

  it("tracks the stats the goals need while the game is played", () => {
    const { cityGame, play } = setup({ surplusKWh: 1, coins: 10, happiness: 10 });
    cityGame.build("residential");
    cityGame.sell();
    cityGame.research("smartGrid");
    cityGame.recordChallenge(true);
    play();
    const { stats: tracked } = cityGame.snapshot();
    expect(tracked).toMatchObject({ homesBuilt: 1, soldKWh: 0.1, research: 1, challengesWon: 1, bestStreak: 1 });
    expect(cityGame.snapshot().goals).toHaveLength(3);
  });
});

describe("streak bonus (11)", () => {
  it("pays 5 coins every third round in a row that meets the objective", () => {
    const { play } = setup();
    expect(play().lastClose?.streakBonus).toBe(0);
    expect(play().lastClose?.streakBonus).toBe(0);
    const third = play();
    expect(third.lastClose?.streakBonus).toBe(5);
    expect(third.city.coins).toBeCloseTo(10 * 3 + 5, 6);
  });

  it("restarts the streak after a failed round", () => {
    const { play } = setup();
    play();
    play({ requestedM3s: 0, batteryMode: "idle" });
    play();
    expect(play().lastClose?.streakBonus).toBe(0);
  });
});

describe("surprise offers (9)", () => {
  const seedWith = (offer: string): number => [...Array(500).keys()].find((seed) => drawOffer(seed, 0) === offer) ?? -1;

  it("offers at most one reproducible deal per round", () => {
    let none = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      expect(drawOffer(seed, 0)).toBe(drawOffer(seed, 0));
      if (drawOffer(seed, 0) === null) none += 1;
    }
    expect(none).toBeGreaterThan(0);
    expect(none).toBeLessThan(200);
  });

  it("buys surplus energy from the neighbour for coins, once per round", () => {
    const { cityGame } = setup({ coins: 5 }, seedWith("buy-energy"));
    cityGame.planRound();
    expect(cityGame.acceptOffer()).toMatchObject({ ok: true });
    expect(cityGame.snapshot().city).toMatchObject({ coins: 2, surplusKWh: 0.2 });
    expect(cityGame.acceptOffer()).toEqual({ ok: false, reason: "ALREADY_TAKEN" });
  });

  it("refuses a deal the group cannot pay and outside a running round", () => {
    const { cityGame } = setup({ coins: 1 }, seedWith("buy-energy"));
    expect(cityGame.acceptOffer()).toEqual({ ok: false, reason: "NO_ROUND" });
    cityGame.planRound();
    expect(cityGame.acceptOffer()).toEqual({ ok: false, reason: "INSUFFICIENT_COINS" });
  });

  it("pays the investor's coins and adds the extra demand to the round", () => {
    const { cityGame } = setup({}, seedWith("investor"));
    const before = cityGame.planRound().params.nonCriticalDemandKW;
    cityGame.acceptOffer();
    expect(cityGame.snapshot().city.coins).toBe(6);
    expect(cityGame.snapshot().plan?.params.nonCriticalDemandKW).toBeCloseTo(before + 5, 9);
  });

  it("keeps more water in the river for the green donation", () => {
    const { game, cityGame } = setup({}, seedWith("green-donation"));
    cityGame.planRound();
    cityGame.acceptOffer();
    expect(cityGame.snapshot().city.coins).toBe(3);
    expect(game.projectManual({ requestedM3s: 3, batteryMode: "auto" })?.record.generation.hydro.bypassM3s).toBeCloseTo(1.3, 9);
  });
});
