export type BuildingKind = "residential" | "commercial" | "industrial";
export type UpgradeKind = "pv" | "hydro" | "battery";

export type CityRules = Readonly<{
  initial: Readonly<{ buildings: Readonly<Record<BuildingKind, number>>; population: number; coins: number; surplusKWh: number }>;
  buildCostKWh: Readonly<Record<BuildingKind, number>>;
  demandKW: Readonly<Record<BuildingKind, Readonly<{ criticalKW: number; nonCriticalKW: number }>>>;
  peoplePerHome: number;
  jobs: Readonly<{ commercial: number; industrial: number }>;
  coinsPerRound: Readonly<{ commercial: number; industrial: number }>;
  populationGrowthPerRound: number;
  populationLossFraction: number;
  failureStreakToLose: number;
  upgrades: Readonly<Record<UpgradeKind, Readonly<{ cost: number; maxLevel: number; perLevel: number }>>>;
  repairCost: number;
  damage: Readonly<{ nominalM3s: number; sustainedMs: number; riskPoints: readonly Readonly<{ load: number; risk: number }>[] }>;
  objective: Readonly<{ criticalCoverage: number; totalCoverage: number }>;
  crisis: Readonly<{ rounds: number; firstRound: number; lastRound: number; demandMultiplier: number }>;
}>;

/** Provisional gameplay values (ECO-112), not measurements or calibration. */
export const defaultCityRules: CityRules = {
  initial: { buildings: { residential: 2, commercial: 1, industrial: 1 }, population: 20, coins: 0, surplusKWh: 0 },
  buildCostKWh: { residential: 0.3, commercial: 0.5, industrial: 0.8 },
  demandKW: {
    residential: { criticalKW: 3, nonCriticalKW: 0 },
    commercial: { criticalKW: 0, nonCriticalKW: 5 },
    industrial: { criticalKW: 0, nonCriticalKW: 8 },
  },
  peoplePerHome: 10,
  jobs: { commercial: 6, industrial: 8 },
  coinsPerRound: { commercial: 3, industrial: 5 },
  populationGrowthPerRound: 4,
  populationLossFraction: 0.25,
  failureStreakToLose: 2,
  upgrades: {
    pv: { cost: 5, maxLevel: 3, perLevel: 0.25 },
    hydro: { cost: 6, maxLevel: 3, perLevel: 0.05 },
    battery: { cost: 4, maxLevel: 3, perLevel: 0.5 },
  },
  repairCost: 6,
  damage: { nominalM3s: 1.5, sustainedMs: 6_000, riskPoints: [{ load: 0, risk: 0 }, { load: 0.5, risk: 0 }, { load: 1, risk: 0.05 }, { load: 2, risk: 0.8 }] },
  objective: { criticalCoverage: 0.8, totalCoverage: 0.7 },
  crisis: { rounds: 2, firstRound: 1, lastRound: 5, demandMultiplier: 1.35 },
};
