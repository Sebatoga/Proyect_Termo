export type BuildingKind = "residential" | "commercial" | "industrial";
export type UpgradeKind = "pv" | "hydro" | "battery";
export type ResearchKind = "bifacial" | "kaplan" | "lithium" | "smartGrid" | "insulation" | "solarTracker";
export type CardId = "industrial-contract" | "saving-campaign" | "protected-river" | "night-fair" | "preventive-maintenance" | "panel-cleaning";
export const CARD_IDS: readonly CardId[] = ["industrial-contract", "saving-campaign", "protected-river", "night-fair", "preventive-maintenance", "panel-cleaning"];
export const RESEARCH_KINDS: readonly ResearchKind[] = ["bifacial", "kaplan", "lithium", "smartGrid", "insulation", "solarTracker"];
export const BUILDING_KINDS: readonly BuildingKind[] = ["residential", "commercial", "industrial"];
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
  /** Station upgrades: level n costs cost + costStep × n coins. */
  upgrades: Readonly<Record<UpgradeKind, Readonly<{ cost: number; costStep: number; maxLevel: number; perLevel: number }>>>;
  /** ECO-116: district upgrades paid with coins (homes: +people per home, commerce and industry: +coins per building and round). */
  buildingUpgrades: Readonly<Record<BuildingKind, Readonly<{ cost: number; costStep: number; maxLevel: number; perLevel: number }>>>;
  repairCost: number;
  damage: Readonly<{ nominalM3s: number; sustainedMs: number; riskPoints: readonly Readonly<{ load: number; risk: number }>[] }>;
  objective: Readonly<{ criticalCoverage: number; totalCoverage: number }>;
  crisis: Readonly<{ rounds: number; firstRound: number; lastRound: number; demandMultiplier: number }>;
  /** ECO-114: neighbour market, research, round cards and the emergency demand response. */
  market: Readonly<{ lotKWh: number; coinsPerLot: number }>;
  /** ECO-116: energy stored in the battery sold to the neighbouring town, keeping a minimum reserve. */
  batteryMarket: Readonly<{ lotKWh: number; coinsPerLot: number; reserveKWh: number }>;
  /** ECO-116: research is paid with happiness, not coins. */
  research: Readonly<Record<ResearchKind, Readonly<{ happiness: number }>>>;
  researchEffects: Readonly<{
    bifacialPvFactor: number; kaplanHydroEfficiencyBonus: number; kaplanDamageRiskFactor: number;
    lithiumChargeEfficiency: number; lithiumDischargeEfficiency: number; smartGridNonCriticalFactor: number;
    insulationCriticalFactor: number; solarTrackerPvFactor: number;
  }>;
  /** ECO-116: happiness earned when a round closes, from meeting the energy need and caring for the river. */
  happiness: Readonly<{ objectiveMet: number; objectiveFailed: number; fullCritical: number; riverCare: number; riverCareMaxM3s: number }>;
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
  coinsPerRound: { commercial: 4, industrial: 6 },
  populationGrowthPerRound: 4,
  populationLossFraction: 0.25,
  failureStreakToLose: 2,
  upgrades: {
    pv: { cost: 5, costStep: 2, maxLevel: 5, perLevel: 0.25 },
    hydro: { cost: 6, costStep: 2, maxLevel: 5, perLevel: 0.05 },
    battery: { cost: 4, costStep: 2, maxLevel: 5, perLevel: 0.5 },
  },
  buildingUpgrades: {
    residential: { cost: 4, costStep: 2, maxLevel: 3, perLevel: 3 },
    commercial: { cost: 5, costStep: 2, maxLevel: 3, perLevel: 1 },
    industrial: { cost: 6, costStep: 3, maxLevel: 3, perLevel: 2 },
  },
  repairCost: 6,
  damage: { nominalM3s: 1.5, sustainedMs: 6_000, riskPoints: [{ load: 0, risk: 0 }, { load: 0.5, risk: 0 }, { load: 1, risk: 0.05 }, { load: 2, risk: 0.8 }] },
  objective: { criticalCoverage: 0.8, totalCoverage: 0.7 },
  crisis: { rounds: 2, firstRound: 1, lastRound: 5, demandMultiplier: 1.35 },
  market: { lotKWh: 0.1, coinsPerLot: 1 },
  batteryMarket: { lotKWh: 0.1, coinsPerLot: 1, reserveKWh: 0.2 },
  research: {
    bifacial: { happiness: 4 }, kaplan: { happiness: 5 }, lithium: { happiness: 4 }, smartGrid: { happiness: 3 },
    insulation: { happiness: 4 }, solarTracker: { happiness: 5 },
  },
  researchEffects: {
    bifacialPvFactor: 1.15, kaplanHydroEfficiencyBonus: 0.05, kaplanDamageRiskFactor: 0.5,
    lithiumChargeEfficiency: 0.95, lithiumDischargeEfficiency: 0.9, smartGridNonCriticalFactor: 0.92,
    insulationCriticalFactor: 0.92, solarTrackerPvFactor: 1.1,
  },
  happiness: { objectiveMet: 2, objectiveFailed: -1, fullCritical: 1, riverCare: 1, riverCareMaxM3s: 1.5 },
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
