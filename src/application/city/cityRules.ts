export type BuildingKind = "residential" | "commercial" | "industrial";
export type UpgradeKind = "pv" | "hydro" | "battery";
export type ResearchKind = "bifacial" | "kaplan" | "lithium" | "smartGrid";
export type CardId = "industrial-contract" | "saving-campaign" | "protected-river" | "night-fair" | "preventive-maintenance" | "panel-cleaning";
export const CARD_IDS: readonly CardId[] = ["industrial-contract", "saving-campaign", "protected-river", "night-fair", "preventive-maintenance", "panel-cleaning"];
export const RESEARCH_KINDS: readonly ResearchKind[] = ["bifacial", "kaplan", "lithium", "smartGrid"];
/** Round card effect: only demand, solar output, ecological flow and damage risk change; no energy is created. */
export type CardEffect = Readonly<{
  criticalDemandFactor: number; nonCriticalDemandFactor: number; pvFactor: number; ecologicalExtraM3s: number;
  damageRiskFactor: number; coinsNow: number; coinsOnSuccess: number;
}>;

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
  /** ECO-114: neighbour market, research, round cards and the emergency demand response. */
  market: Readonly<{ lotKWh: number; coinsPerLot: number }>;
  research: Readonly<Record<ResearchKind, Readonly<{ cost: number }>>>;
  researchEffects: Readonly<{
    bifacialPvFactor: number; kaplanHydroEfficiencyBonus: number; kaplanDamageRiskFactor: number;
    lithiumChargeEfficiency: number; lithiumDischargeEfficiency: number; smartGridNonCriticalFactor: number;
  }>;
  cards: Readonly<Record<CardId, CardEffect>>;
  emergencyCrisisMultiplier: number;
  /** ECO-115: streak bonus and surprise offers. */
  streakBonus: Readonly<{ every: number; coins: number }>;
  offers: Readonly<{ energyKWh: number; energyCoins: number; investorCoins: number; investorNonCriticalKW: number; greenCoins: number; greenExtraM3s: number }>;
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
  market: { lotKWh: 0.1, coinsPerLot: 1 },
  research: { bifacial: { cost: 8 }, kaplan: { cost: 10 }, lithium: { cost: 9 }, smartGrid: { cost: 7 } },
  researchEffects: {
    bifacialPvFactor: 1.15, kaplanHydroEfficiencyBonus: 0.05, kaplanDamageRiskFactor: 0.5,
    lithiumChargeEfficiency: 0.95, lithiumDischargeEfficiency: 0.9, smartGridNonCriticalFactor: 0.92,
  },
  cards: {
    "industrial-contract": { criticalDemandFactor: 1, nonCriticalDemandFactor: 1.2, pvFactor: 1, ecologicalExtraM3s: 0, damageRiskFactor: 1, coinsNow: 0, coinsOnSuccess: 5 },
    "saving-campaign": { criticalDemandFactor: 1, nonCriticalDemandFactor: 0.85, pvFactor: 1, ecologicalExtraM3s: 0, damageRiskFactor: 1, coinsNow: -2, coinsOnSuccess: 0 },
    "protected-river": { criticalDemandFactor: 1, nonCriticalDemandFactor: 1, pvFactor: 1, ecologicalExtraM3s: 0.5, damageRiskFactor: 1, coinsNow: 0, coinsOnSuccess: 4 },
    "night-fair": { criticalDemandFactor: 1.1, nonCriticalDemandFactor: 1.1, pvFactor: 1, ecologicalExtraM3s: 0, damageRiskFactor: 1, coinsNow: 0, coinsOnSuccess: 4 },
    "preventive-maintenance": { criticalDemandFactor: 1, nonCriticalDemandFactor: 1, pvFactor: 1, ecologicalExtraM3s: 0, damageRiskFactor: 0.5, coinsNow: -2, coinsOnSuccess: 0 },
    "panel-cleaning": { criticalDemandFactor: 1, nonCriticalDemandFactor: 1, pvFactor: 1.1, ecologicalExtraM3s: 0, damageRiskFactor: 1, coinsNow: -2, coinsOnSuccess: 0 },
  },
  emergencyCrisisMultiplier: 1.15,
  streakBonus: { every: 3, coins: 5 },
  offers: { energyKWh: 0.2, energyCoins: 3, investorCoins: 6, investorNonCriticalKW: 5, greenCoins: 3, greenExtraM3s: 0.3 },
};
