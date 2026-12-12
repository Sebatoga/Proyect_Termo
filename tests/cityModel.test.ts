import { describe, expect, it } from "vitest";
import { buildBuilding, cityDemand, closeCityRound, createCity, housingCapacity, markHydroDamaged, repairHydro, researchTechnology, roundHappiness, roundIncome, upgradeBuilding, upgradeEffects, upgradeStation } from "../src/application/city/cityModel";
import type { CityState } from "../src/application/city/cityModel";
import { defaultCityRules } from "../src/application/city/cityRules";

const rules = defaultCityRules;
const withState = (patch: Partial<CityState>): CityState => ({ ...createCity(rules), ...patch });

describe("starting city", () => {
  it("has the provisional starting buildings, people and an empty purse", () => {
    expect(createCity(rules)).toMatchObject({
      buildings: { residential: 2, commercial: 1, industrial: 1 },
      population: 20, coins: 0, surplusKWh: 0, hydroDamaged: false, failureStreak: 0,
      upgrades: { pv: 0, hydro: 0, battery: 0 },
    });
  });

  it("adds permanent demand for every building on top of the base round demand", () => {
    expect(cityDemand(createCity(rules), rules)).toEqual({ criticalKW: 6, nonCriticalKW: 13 });
    expect(cityDemand(withState({ buildings: { residential: 3, commercial: 4, industrial: 2 } }), rules)).toEqual({ criticalKW: 9, nonCriticalKW: 36 });
  });
});

describe("building with surplus energy", () => {
  it("spends surplus energy and raises the demand for good", () => {
    const city = withState({ surplusKWh: 1 });
    const built = buildBuilding(city, "industrial", rules);

    expect(built.ok).toBe(true);
    if (!built.ok) throw new Error(built.reason);
    expect(built.city).toMatchObject({ buildings: { industrial: 2 }, surplusKWh: 0.2 });
    expect(cityDemand(built.city, rules).nonCriticalKW).toBe(21);
  });

  it("refuses without enough surplus and leaves the city untouched", () => {
    const city = withState({ surplusKWh: 0.29 });

    expect(buildBuilding(city, "residential", rules)).toEqual({ ok: false, reason: "INSUFFICIENT_SURPLUS" });
    expect(city.buildings.residential).toBe(2);
  });
});

describe("coins and people", () => {
  it("pays full income when there are enough people to staff commerce and industry", () => {
    expect(roundIncome(createCity(rules), rules)).toBe(10);
  });

  it("pays less when the zones outgrow the people, so homes are needed", () => {
    const zonesOnly = withState({ buildings: { residential: 2, commercial: 4, industrial: 4 } });
    const withHomes = withState({ buildings: { residential: 6, commercial: 4, industrial: 4 }, population: 56 });

    expect(roundIncome(zonesOnly, rules)).toBeCloseTo(40 * (20 / 56), 5);
    expect(roundIncome(withHomes, rules)).toBe(40);
    expect(roundIncome(withState({ buildings: { residential: 0, commercial: 0, industrial: 0 } }), rules)).toBe(0);
  });

  it("grows people toward the housing capacity after a good round and pays the income", () => {
    const city = withState({ buildings: { residential: 3, commercial: 1, industrial: 1 } });
    const closed = closeCityRound(city, { objectiveMet: true, surplusKWh: 0.5 }, rules);

    expect(closed.status).toBe("running");
    expect(closed.city).toMatchObject({ population: 24, coins: 10, surplusKWh: 0.5, failureStreak: 0 });
    expect(closeCityRound(closed.city, { objectiveMet: true, surplusKWh: 0 }, rules).city.population).toBe(28);
    const capped = closeCityRound(withState({ population: 29, buildings: { residential: 3, commercial: 1, industrial: 1 } }), { objectiveMet: true, surplusKWh: 0 }, rules);
    expect(capped.city.population).toBe(30);
  });

  it("loses people and pays nothing after a failed round, and loses the game on the second in a row", () => {
    const first = closeCityRound(createCity(rules), { objectiveMet: false, surplusKWh: 0 }, rules);
    expect(first.status).toBe("running");
    expect(first.city).toMatchObject({ population: 15, coins: 0, failureStreak: 1 });

    const second = closeCityRound(first.city, { objectiveMet: false, surplusKWh: 0 }, rules);
    expect(second.status).toBe("defeat");
    expect(second.city.failureStreak).toBe(2);
  });

  it("forgives a failure once the next round meets the objective", () => {
    const failed = closeCityRound(createCity(rules), { objectiveMet: false, surplusKWh: 0 }, rules).city;
    const recovered = closeCityRound(failed, { objectiveMet: true, surplusKWh: 0 }, rules);

    expect(recovered.city.failureStreak).toBe(0);
    expect(closeCityRound(recovered.city, { objectiveMet: false, surplusKWh: 0 }, rules).status).toBe("running");
  });
});

describe("station upgrades and repairs", () => {
  it("spends coins to raise a station level up to its limit", () => {
    const upgraded = upgradeStation(withState({ coins: 5 }), "pv", rules);

    expect(upgraded.ok).toBe(true);
    if (!upgraded.ok) throw new Error(upgraded.reason);
    expect(upgraded.city).toMatchObject({ coins: 0, upgrades: { pv: 1 } });
    expect(upgradeStation(withState({ coins: 4 }), "pv", rules)).toEqual({ ok: false, reason: "INSUFFICIENT_COINS" });
    expect(upgradeStation(withState({ coins: 99, upgrades: { pv: 5, hydro: 0, battery: 0 } }), "pv", rules)).toEqual({ ok: false, reason: "MAX_LEVEL" });
  });

  it("charges 2 more coins for each new station level (ECO-116)", () => {
    const second = upgradeStation(withState({ coins: 7, upgrades: { pv: 1, hydro: 0, battery: 0 } }), "pv", rules);
    expect(second).toMatchObject({ ok: true, city: { coins: 0, upgrades: { pv: 2 } } });
    expect(upgradeStation(withState({ coins: 6, upgrades: { pv: 1, hydro: 0, battery: 0 } }), "pv", rules)).toEqual({ ok: false, reason: "INSUFFICIENT_COINS" });
  });

  it("turns levels into station effects", () => {
    expect(upgradeEffects(withState({ upgrades: { pv: 2, hydro: 3, battery: 1 } }), rules)).toEqual({
      pvAreaMultiplier: 1.5, hydroEfficiencyBonus: 0.15, batteryCapacityBonusKWh: 0.5,
    });
  });

  it("keeps a damaged hydro out of service across rounds until it is paid for", () => {
    const damaged = markHydroDamaged(withState({ coins: 5 }));
    const next = closeCityRound(damaged, { objectiveMet: true, surplusKWh: 0 }, rules).city;

    expect(next.hydroDamaged).toBe(true);
    expect(repairHydro(withState({ coins: 99 }), rules)).toEqual({ ok: false, reason: "NOT_DAMAGED" });
    expect(repairHydro(withState({ hydroDamaged: true, coins: 5 }), rules)).toEqual({ ok: false, reason: "INSUFFICIENT_COINS" });
    const repaired = repairHydro(withState({ hydroDamaged: true, coins: 6 }), rules);
    expect(repaired.ok && repaired.city).toMatchObject({ hydroDamaged: false, coins: 0 });
  });
});

describe("ECO-116 economy", () => {
  it("upgrades a district with coins: homes hold more people, commerce and industry pay more", () => {
    const homes = upgradeBuilding(withState({ coins: 4 }), "residential", rules);
    expect(homes).toMatchObject({ ok: true, city: { coins: 0, buildingLevels: { residential: 1 } } });
    if (!homes.ok) throw new Error(homes.reason);
    expect(housingCapacity(homes.city, rules)).toBe(2 * 13);

    const shops = upgradeBuilding(withState({ coins: 5 }), "commercial", rules);
    if (!shops.ok) throw new Error(shops.reason);
    expect(roundIncome(shops.city, rules)).toBe(11);
    const industry = upgradeBuilding(withState({ coins: 6 }), "industrial", rules);
    if (!industry.ok) throw new Error(industry.reason);
    expect(roundIncome(industry.city, rules)).toBe(12);
  });

  it("refuses a district upgrade without coins, without buildings or past its last level", () => {
    expect(upgradeBuilding(withState({ coins: 3 }), "residential", rules)).toEqual({ ok: false, reason: "INSUFFICIENT_COINS" });
    expect(upgradeBuilding(withState({ coins: 99, buildings: { residential: 2, commercial: 0, industrial: 1 } }), "commercial", rules)).toEqual({ ok: false, reason: "NO_BUILDINGS" });
    expect(upgradeBuilding(withState({ coins: 99, buildingLevels: { residential: 3, commercial: 0, industrial: 0 } }), "residential", rules)).toEqual({ ok: false, reason: "MAX_LEVEL" });
    expect(upgradeBuilding(withState({ coins: 5, buildingLevels: { residential: 1, commercial: 0, industrial: 0 } }), "residential", rules)).toEqual({ ok: false, reason: "INSUFFICIENT_COINS" });
  });

  it("gives happiness for meeting the energy need and caring for the river", () => {
    expect(roundHappiness({ objectiveMet: true, criticalCoverage: 1, turbineM3s: 1.5 }, rules)).toBe(4);
    expect(roundHappiness({ objectiveMet: true, criticalCoverage: 0.9, turbineM3s: 1.5 }, rules)).toBe(3);
    expect(roundHappiness({ objectiveMet: true, criticalCoverage: 0.9, turbineM3s: 2 }, rules)).toBe(2);
    expect(roundHappiness({ objectiveMet: false, criticalCoverage: 0.5, turbineM3s: 2 }, rules)).toBe(-1);
    expect(roundHappiness({ objectiveMet: false, criticalCoverage: 0.5, turbineM3s: 1 }, rules)).toBe(0);
  });

  it("banks round happiness at close and never lets it go below zero", () => {
    expect(closeCityRound(createCity(rules), { objectiveMet: true, surplusKWh: 0, happiness: 4 }, rules).city.happiness).toBe(4);
    expect(closeCityRound(createCity(rules), { objectiveMet: false, surplusKWh: 0, happiness: -1 }, rules).city.happiness).toBe(0);
  });

  it("pays research with happiness, not coins", () => {
    expect(researchTechnology(withState({ coins: 99, happiness: 2 }), "smartGrid", rules)).toEqual({ ok: false, reason: "INSUFFICIENT_HAPPINESS" });
    expect(researchTechnology(withState({ coins: 0, happiness: 3 }), "smartGrid", rules)).toMatchObject({ ok: true, city: { coins: 0, happiness: 0, research: { smartGrid: true } } });
  });
});
