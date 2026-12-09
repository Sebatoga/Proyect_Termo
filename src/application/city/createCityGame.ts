import type { PhysicalHostBridge } from "../round-session/createPhysicalHostBridge";
import type { CityRoundParams } from "../round-session/applyCityRoundParams";
import type { PhysicalSessionOptions } from "../round-session/createPhysicalRoundSession";
import { buildBuilding, cityDemand, closeCityRound, createCity, markHydroDamaged, repairHydro, upgradeEffects, upgradeStation } from "./cityModel";
import type { CityResult, CityState } from "./cityModel";
import { crisisRounds, roundObjectiveMet } from "./cityRisk";
import type { BuildingKind, CityRules, UpgradeKind } from "./cityRules";

export type CityRoundPlan = Readonly<{ roundIndex: number; crisis: boolean; params: CityRoundParams }>;
export type CityRoundClose = Readonly<{ objectiveMet: boolean; income: number; surplusKWh: number }>;
export type CityGameSnapshot = Readonly<{
  city: CityState;
  status: "running" | "defeat" | "victory";
  crisisRounds: readonly number[];
  plan: CityRoundPlan | null;
  lastClose: CityRoundClose | null;
}>;

export type CityGame = Readonly<{
  snapshot: () => CityGameSnapshot;
  /** Computes the parameters of the round in progress from the city and hands them to the bridge. */
  planRound: () => CityRoundPlan;
  build: (kind: BuildingKind) => CityResult<"INSUFFICIENT_SURPLUS">;
  upgrade: (kind: UpgradeKind) => CityResult<"INSUFFICIENT_COINS" | "MAX_LEVEL">;
  repair: () => CityResult<"NOT_DAMAGED" | "INSUFFICIENT_COINS">;
  /** The hydro plant broke; it kept producing for this share of the round. */
  damageHydro: (uptimeFraction: number) => void;
  closeRound: () => CityGameSnapshot;
}>;

export function createCityGame(options: Readonly<{
  rules: CityRules;
  seed: number;
  scenario: PhysicalSessionOptions;
  bridge: () => PhysicalHostBridge;
  city?: CityState;
}>): CityGame {
  const { rules, seed, scenario, bridge } = options;
  const startingDemand = cityDemand(createCity(rules), rules);
  const crises = crisisRounds(seed, rules);
  let city = options.city ?? createCity(rules);
  let status: CityGameSnapshot["status"] = "running";
  let plan: CityRoundPlan | null = null;
  let lastClose: CityRoundClose | null = null;

  const snapshot = (): CityGameSnapshot => ({ city, status, crisisRounds: crises, plan, lastClose });
  const planRound = (): CityRoundPlan => {
    const roundIndex = bridge().snapshot().physical.roundIndex;
    const round = scenario.rounds[roundIndex];
    if (round === undefined) throw new Error("No round to plan.");
    const demand = cityDemand(city, rules);
    const crisis = crises.includes(roundIndex);
    const factor = crisis ? rules.crisis.demandMultiplier : 1;
    const effects = upgradeEffects(city, rules);
    plan = {
      roundIndex, crisis,
      params: {
        criticalDemandKW: (round.criticalDemandKW + demand.criticalKW - startingDemand.criticalKW) * factor,
        nonCriticalDemandKW: (round.nonCriticalDemandKW + demand.nonCriticalKW - startingDemand.nonCriticalKW) * factor,
        pvAreaM2: round.pv.areaM2 * effects.pvAreaMultiplier,
        hydroEfficiency: Math.min(1, round.hydro.efficiency + effects.hydroEfficiencyBonus),
        hydroUptimeFraction: city.hydroDamaged ? 0 : 1,
        batteryCapacityBonusKWh: effects.batteryCapacityBonusKWh,
      },
    };
    bridge().planRound(plan.params);
    return plan;
  };
  const apply = <Reason extends string>(result: CityResult<Reason>): CityResult<Reason> => {
    if (result.ok) {
      city = result.city;
      if (plan !== null) planRound();
    }
    return result;
  };

  return {
    snapshot,
    planRound,
    build: (kind) => apply(buildBuilding(city, kind, rules)),
    upgrade: (kind) => apply(upgradeStation(city, kind, rules)),
    repair: () => apply(repairHydro(city, rules)),
    damageHydro(uptimeFraction) {
      if (plan === null || city.hydroDamaged) return;
      city = markHydroDamaged(city);
      plan = { ...plan, params: { ...plan.params, hydroUptimeFraction: uptimeFraction } };
      bridge().planRound(plan.params);
    },
    closeRound() {
      const state = bridge().snapshot().physical;
      const index = state.history.length - 1;
      const record = state.history[index];
      const round = scenario.rounds[index];
      if (record === undefined || round === undefined || plan === null) throw new Error("No closed round to settle.");
      const { criticalDemandKW, nonCriticalDemandKW } = plan.params;
      const { criticalServedKW, nonCriticalServedKW } = record.dispatch;
      const generationKW = record.generation.hydro.powerKW + record.generation.pv.powerKW;
      const objectiveMet = roundObjectiveMet({
        criticalServedKW, criticalDemandKW, totalServedKW: criticalServedKW + nonCriticalServedKW, totalDemandKW: criticalDemandKW + nonCriticalDemandKW,
      }, rules);
      const surplusKWh = Math.max(0, generationKW - criticalDemandKW - nonCriticalDemandKW) * (round.dtS / 3600);
      const closed = closeCityRound(city, { objectiveMet, surplusKWh }, rules);
      city = closed.city;
      status = closed.status === "defeat" ? "defeat" : index + 1 >= scenario.rounds.length ? "victory" : "running";
      lastClose = { objectiveMet, income: closed.income, surplusKWh };
      plan = null;
      return snapshot();
    },
  };
}
