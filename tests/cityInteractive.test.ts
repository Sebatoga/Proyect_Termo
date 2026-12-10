import { describe, expect, it } from "vitest";
import { createCity } from "../src/application/city/cityModel";
import type { CityState } from "../src/application/city/cityModel";
import { drawCards } from "../src/application/city/cityRisk";
import { defaultCityRules as rules } from "../src/application/city/cityRules";
import { createCityGame } from "../src/application/city/createCityGame";
import { physicalScenario } from "../src/console/physicalScenario";
import { bridge as createBridge } from "./physicalHostBridgeFixtures";

// ECO-114: market, research, round cards, rewards and the emergency demand response.
const setup = (patch: Partial<CityState> = {}, seed = 3) => {
  const game = createBridge();
  const cityGame = createCityGame({ rules, seed, scenario: physicalScenario, bridge: () => game, city: { ...createCity(rules), ...patch } });
  return { game, cityGame };
};
const offering = (card: string): number => [...Array(500).keys()].find((seed) => drawCards(seed, 0).includes(card as never)) ?? -1;
const round0 = physicalScenario.rounds[0];
if (round0 === undefined) throw new Error("no round");

describe("energy market (S6)", () => {
  it("sells one lot of surplus for coins and refuses without enough surplus", () => {
    const { cityGame } = setup({ surplusKWh: 0.25 });
    expect(cityGame.sell()).toMatchObject({ ok: true });
    expect(cityGame.snapshot().city).toMatchObject({ surplusKWh: 0.15, coins: 1 });
    cityGame.sell();
    expect(cityGame.sell()).toEqual({ ok: false, reason: "INSUFFICIENT_SURPLUS" });
    expect(cityGame.snapshot().city.coins).toBe(2);
  });
});

describe("battery market (ECO-116)", () => {
  it("sells stored battery energy above the reserve and takes it out of the battery for the round", () => {
    const { game, cityGame } = setup();
    const stored = game.snapshot().physical.batteryEnergyKWh;
    expect(cityGame.snapshot().battery.sellableKWh).toBeCloseTo(stored - rules.batteryMarket.reserveKWh, 6);
    expect(cityGame.sellBattery()).toMatchObject({ ok: true });
    expect(cityGame.snapshot().city.coins).toBe(1);
    expect(cityGame.snapshot().battery).toMatchObject({ soldKWh: 0.1 });
    const { params } = cityGame.planRound();
    expect(params.batterySaleKWh).toBeCloseTo(0.1, 9);
    const decision = { requestedM3s: 0, batteryMode: "idle" } as const;
    expect(game.projectManual(decision)?.record.dispatch.energyKWh).toBeCloseTo(stored - 0.1, 9);
    expect(cityGame.snapshot().stats.soldKWh).toBeCloseTo(0.1, 9);
  });

  it("keeps the reserve in the battery and refuses to sell below it", () => {
    const { cityGame } = setup();
    let sold = 0;
    while (cityGame.sellBattery().ok) sold += 1;
    expect(sold).toBe(6);
    expect(cityGame.sellBattery()).toEqual({ ok: false, reason: "INSUFFICIENT_BATTERY" });
    expect(cityGame.snapshot().battery.sellableKWh).toBeLessThan(0.1);
  });
});

describe("research (S7)", () => {
  it("unlocks each technology once and applies it to the round plan", () => {
    const { cityGame } = setup({ happiness: 40 });
    for (const kind of ["bifacial", "kaplan", "lithium", "smartGrid", "insulation", "solarTracker"] as const) expect(cityGame.research(kind)).toMatchObject({ ok: true });
    expect(cityGame.research("kaplan")).toEqual({ ok: false, reason: "ALREADY_RESEARCHED" });
    const { params } = cityGame.planRound();

    expect(params.pvAreaM2).toBeCloseTo(round0.pv.areaM2 * 1.15 * 1.1, 9);
    expect(params.criticalDemandKW).toBeCloseTo(round0.criticalDemandKW * 0.92, 9);
    expect(cityGame.snapshot().city.happiness).toBe(40 - 25);
    expect(params.pvCapacityJK / params.pvAreaM2).toBeCloseTo(round0.pv.capacityJK / round0.pv.areaM2, 6);
    expect(params.hydroEfficiency).toBeCloseTo(round0.hydro.efficiency + 0.05, 9);
    expect(params.batteryEfficiency).toEqual({ charge: 0.95, discharge: 0.9 });
    expect(params.nonCriticalDemandKW).toBeCloseTo(round0.nonCriticalDemandKW * 0.92, 9);
    expect(cityGame.riskFactor()).toBe(0.5);
  });

  it("makes the lithium battery lose less energy over a round", () => {
    const decision = { requestedM3s: 3, batteryMode: "auto" } as const;
    const plain = setup({ happiness: 40 });
    plain.cityGame.planRound();
    const before = plain.game.projectManual(decision)?.record.dispatch.batteryLossKWh ?? Number.NaN;
    const upgraded = setup({ happiness: 40 });
    upgraded.cityGame.research("lithium");
    upgraded.cityGame.planRound();
    const after = upgraded.game.projectManual(decision)?.record.dispatch.batteryLossKWh ?? Number.NaN;
    expect(after).toBeLessThan(before);
  });
});

describe("round cards (S5)", () => {
  it("offers two different cards per round, reproducible from the seed", () => {
    for (let seed = 1; seed < 40; seed += 1) {
      const cards = drawCards(seed, 2);
      expect(cards).toHaveLength(2);
      expect(cards[0]).not.toBe(cards[1]);
      expect(drawCards(seed, 2)).toEqual(cards);
    }
  });

  it("applies the chosen card to the round and pays its reward when the objective is met", () => {
    const { game, cityGame } = setup({}, offering("industrial-contract"));
    expect(cityGame.chooseCard("industrial-contract")).toMatchObject({ ok: true });
    const { params } = cityGame.planRound();
    expect(params.nonCriticalDemandKW).toBeCloseTo(round0.nonCriticalDemandKW * 1.2, 9);
    expect(cityGame.chooseCard("saving-campaign")).toEqual({ ok: false, reason: "ROUND_IN_PROGRESS" });

    game.confirmManual({ requestedM3s: 1.5, batteryMode: "discharge" });
    const closed = cityGame.closeRound();
    expect(closed.lastClose?.objectiveMet).toBe(true);
    expect(closed.city.coins).toBe(10 + 5);
  });

  it("charges a card's cost when it is chosen and refunds it when the choice changes before the round", () => {
    const { cityGame } = setup({ coins: 5 }, offering("saving-campaign"));
    expect(cityGame.chooseCard("saving-campaign")).toMatchObject({ ok: true });
    expect(cityGame.snapshot().city.coins).toBe(3);
    cityGame.chooseCard(null);
    expect(cityGame.snapshot().city.coins).toBe(5);
    expect(setup({ coins: 1 }, offering("panel-cleaning")).cityGame.chooseCard("panel-cleaning")).toEqual({ ok: false, reason: "INSUFFICIENT_COINS" });
  });

  it("keeps more water in the river with the protected-river card", () => {
    const { game, cityGame } = setup({}, offering("protected-river"));
    expect(cityGame.chooseCard("protected-river")).toMatchObject({ ok: true });
    cityGame.planRound();
    const record = game.projectManual({ requestedM3s: 3, batteryMode: "auto" })?.record;
    expect(record?.generation.hydro.bypassM3s).toBeCloseTo(1.5, 9);
  });
});

describe("rewards and emergency (S1–S4)", () => {
  it("adds challenge rewards and never lets coins or people go below zero", () => {
    const { cityGame } = setup({ coins: 1, population: 1 });
    cityGame.reward({ coins: 3 });
    cityGame.reward({ coins: -10, population: -5 });
    expect(cityGame.snapshot().city).toMatchObject({ coins: 0, population: 0 });
  });

  it("lowers the crisis demand once per crisis round when the emergency is launched", () => {
    const seed = [...Array(200).keys()].find((value) => {
      const probe = setup({}, value);
      return probe.cityGame.snapshot().crisisRounds.includes(1);
    }) ?? 0;
    const { game, cityGame } = setup({}, seed);
    expect(cityGame.emergency()).toEqual({ ok: false, reason: "NO_CRISIS" });
    cityGame.planRound();
    game.confirmManual({ requestedM3s: 1.5, batteryMode: "discharge" });
    cityGame.closeRound();
    const crisisPlan = cityGame.planRound().params;
    expect(cityGame.emergency()).toMatchObject({ ok: true });
    const relieved = cityGame.snapshot().plan?.params;
    expect(relieved?.criticalDemandKW).toBeCloseTo(crisisPlan.criticalDemandKW * (1.15 / 1.35), 9);
    expect(cityGame.emergency()).toEqual({ ok: false, reason: "ALREADY_USED" });
  });
});

describe("cards that are not on offer", () => {
  it("refuses a card the seed did not offer for this round", () => {
    const seed = 3;
    const missing = ["industrial-contract", "saving-campaign", "protected-river", "night-fair", "preventive-maintenance", "panel-cleaning"]
      .find((card) => !drawCards(seed, 0).includes(card as never));
    const { cityGame } = setup({ coins: 10 }, seed);
    expect(cityGame.chooseCard(missing as never)).toEqual({ ok: false, reason: "NOT_OFFERED" });
  });
});
