import type { BuildingKind, CityRules, ResearchKind, UpgradeKind } from "./cityRules";

const round6 = (value: number): number => Math.round(value * 1e6) / 1e6;

export type CityState = Readonly<{
  buildings: Readonly<Record<BuildingKind, number>>;
  population: number;
  coins: number;
  surplusKWh: number;
  upgrades: Readonly<Record<UpgradeKind, number>>;
  /** ECO-114: technologies researched (one-time). */
  research: Readonly<Record<ResearchKind, boolean>>;
  hydroDamaged: boolean;
  failureStreak: number;
}>;

export type CityResult<Reason extends string> =
  | Readonly<{ ok: true; city: CityState }>
  | Readonly<{ ok: false; reason: Reason }>;

export function createCity(rules: CityRules): CityState {
  return {
    buildings: { ...rules.initial.buildings },
    population: rules.initial.population,
    coins: rules.initial.coins,
    surplusKWh: rules.initial.surplusKWh,
    upgrades: { pv: 0, hydro: 0, battery: 0 },
    research: { bifacial: false, kaplan: false, lithium: false, smartGrid: false },
    hydroDamaged: false,
    failureStreak: 0,
  };
}

export function cityDemand(city: CityState, rules: CityRules): Readonly<{ criticalKW: number; nonCriticalKW: number }> {
  const kinds = Object.keys(city.buildings) as BuildingKind[];
  return {
    criticalKW: kinds.reduce((sum, kind) => sum + city.buildings[kind] * rules.demandKW[kind].criticalKW, 0),
    nonCriticalKW: kinds.reduce((sum, kind) => sum + city.buildings[kind] * rules.demandKW[kind].nonCriticalKW, 0),
  };
}

export const housingCapacity = (city: CityState, rules: CityRules): number => city.buildings.residential * rules.peoplePerHome;

export function roundIncome(city: CityState, rules: CityRules): number {
  const jobs = city.buildings.commercial * rules.jobs.commercial + city.buildings.industrial * rules.jobs.industrial;
  if (jobs === 0) return 0;
  const staffing = Math.min(1, city.population / jobs);
  return round6((city.buildings.commercial * rules.coinsPerRound.commercial + city.buildings.industrial * rules.coinsPerRound.industrial) * staffing);
}

export function buildBuilding(city: CityState, kind: BuildingKind, rules: CityRules): CityResult<"INSUFFICIENT_SURPLUS"> {
  const cost = rules.buildCostKWh[kind];
  if (city.surplusKWh + 1e-9 < cost) return { ok: false, reason: "INSUFFICIENT_SURPLUS" };
  return { ok: true, city: { ...city, surplusKWh: round6(city.surplusKWh - cost), buildings: { ...city.buildings, [kind]: city.buildings[kind] + 1 } } };
}

export function upgradeStation(city: CityState, kind: UpgradeKind, rules: CityRules): CityResult<"INSUFFICIENT_COINS" | "MAX_LEVEL"> {
  const { cost, maxLevel } = rules.upgrades[kind];
  if (city.upgrades[kind] >= maxLevel) return { ok: false, reason: "MAX_LEVEL" };
  if (city.coins < cost) return { ok: false, reason: "INSUFFICIENT_COINS" };
  return { ok: true, city: { ...city, coins: city.coins - cost, upgrades: { ...city.upgrades, [kind]: city.upgrades[kind] + 1 } } };
}

export function upgradeEffects(city: CityState, rules: CityRules): Readonly<{ pvAreaMultiplier: number; hydroEfficiencyBonus: number; batteryCapacityBonusKWh: number }> {
  return {
    pvAreaMultiplier: round6(1 + city.upgrades.pv * rules.upgrades.pv.perLevel),
    hydroEfficiencyBonus: round6(city.upgrades.hydro * rules.upgrades.hydro.perLevel),
    batteryCapacityBonusKWh: round6(city.upgrades.battery * rules.upgrades.battery.perLevel),
  };
}

export const markHydroDamaged = (city: CityState): CityState => ({ ...city, hydroDamaged: true });

export function repairHydro(city: CityState, rules: CityRules): CityResult<"NOT_DAMAGED" | "INSUFFICIENT_COINS"> {
  if (!city.hydroDamaged) return { ok: false, reason: "NOT_DAMAGED" };
  if (city.coins < rules.repairCost) return { ok: false, reason: "INSUFFICIENT_COINS" };
  return { ok: true, city: { ...city, hydroDamaged: false, coins: city.coins - rules.repairCost } };
}

export type CityRoundClose = Readonly<{ city: CityState; status: "running" | "defeat"; income: number }>;

/** incomeShare: part of the round's income still unpaid (the rest was earned live during the round). */
export function closeCityRound(city: CityState, outcome: Readonly<{ objectiveMet: boolean; surplusKWh: number; incomeShare?: number }>, rules: CityRules): CityRoundClose {
  const surplusKWh = round6(city.surplusKWh + Math.max(0, outcome.surplusKWh));
  if (outcome.objectiveMet) {
    const income = round6(roundIncome(city, rules) * Math.min(1, Math.max(0, outcome.incomeShare ?? 1)));
    const capacity = housingCapacity(city, rules);
    const population = Math.max(city.population, Math.min(capacity, city.population + rules.populationGrowthPerRound));
    return { city: { ...city, surplusKWh, coins: round6(city.coins + income), population, failureStreak: 0 }, status: "running", income };
  }
  const failureStreak = city.failureStreak + 1;
  return {
    city: { ...city, surplusKWh, population: Math.floor(city.population * (1 - rules.populationLossFraction)), failureStreak },
    status: failureStreak >= rules.failureStreakToLose ? "defeat" : "running",
    income: 0,
  };
}

/** ECO-114 market: sell one lot of surplus energy to the neighbouring city. */
export function sellSurplus(city: CityState, rules: CityRules): CityResult<"INSUFFICIENT_SURPLUS"> {
  const { lotKWh, coinsPerLot } = rules.market;
  if (city.surplusKWh + 1e-9 < lotKWh) return { ok: false, reason: "INSUFFICIENT_SURPLUS" };
  return { ok: true, city: { ...city, surplusKWh: round6(Math.max(0, city.surplusKWh - lotKWh)), coins: round6(city.coins + coinsPerLot) } };
}

/** ECO-114 research: unlock a technology once, paid with coins. */
export function researchTechnology(city: CityState, kind: ResearchKind, rules: CityRules): CityResult<"INSUFFICIENT_COINS" | "ALREADY_RESEARCHED"> {
  if (city.research[kind]) return { ok: false, reason: "ALREADY_RESEARCHED" };
  const { cost } = rules.research[kind];
  if (city.coins < cost) return { ok: false, reason: "INSUFFICIENT_COINS" };
  return { ok: true, city: { ...city, coins: round6(city.coins - cost), research: { ...city.research, [kind]: true } } };
}

/** ECO-114 rewards and penalties from challenges and citizen requests (never below zero). */
export function applyReward(city: CityState, reward: Readonly<{ coins?: number; population?: number }>): CityState {
  return {
    ...city,
    coins: round6(Math.max(0, city.coins + (reward.coins ?? 0))),
    population: Math.max(0, city.population + (reward.population ?? 0)),
  };
}
