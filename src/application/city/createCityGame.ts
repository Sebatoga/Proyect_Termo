import type { PhysicalHostBridge } from "../round-session/createPhysicalHostBridge";
import type { CityRoundParams } from "../round-session/applyCityRoundParams";
import type { PhysicalSessionOptions } from "../round-session/createPhysicalRoundSession";
import { buildBuilding, cityDemand, closeCityRound, createCity, markHydroDamaged, repairHydro, upgradeEffects, upgradeStation } from "./cityModel";
import type { CityResult, CityState } from "./cityModel";
import { crisisRounds, roundObjectiveMet } from "./cityRisk";
import type { BuildingKind, CityRules, UpgradeKind } from "./cityRules";

export type CityRoundPlan = Readonly<{ roundIndex: number; crisis: boolean; params: CityRoundParams }>;
export type CityRoundClose = Readonly<{
  roundIndex: number;
  objectiveMet: boolean;
  income: number;
  surplusKWh: number;
  /** City as it was during the round, so a saved round is shown with the buildings it actually supplied. */
  buildings: Readonly<Record<BuildingKind, number>>;
  crisis: boolean;
  hydroDamaged: boolean;
  populationBefore: number;
  populationAfter: number;
}>;
/** survived: every round was played without two failures in a row; the mission scorecard still decides victory. */
export type CityGameStatus = "running" | "defeat" | "survived";
export type CityActionBlock = "ROUND_IN_PROGRESS" | "GAME_OVER";
export type CityGameSnapshot = Readonly<{
  city: CityState;
  status: CityGameStatus;
  crisisRounds: readonly number[];
  plan: CityRoundPlan | null;
  lastClose: CityRoundClose | null;
  closes: readonly CityRoundClose[];
}>;

export type CityGame = Readonly<{
  snapshot: () => CityGameSnapshot;
  /** Computes the parameters of the round in progress from the city and hands them to the bridge. */
  planRound: () => CityRoundPlan;
  /** City actions happen only between rounds of a running game. */
  build: (kind: BuildingKind) => CityResult<"INSUFFICIENT_SURPLUS" | CityActionBlock>;
  upgrade: (kind: UpgradeKind) => CityResult<"INSUFFICIENT_COINS" | "MAX_LEVEL" | CityActionBlock>;
  repair: () => CityResult<"NOT_DAMAGED" | "INSUFFICIENT_COINS" | CityActionBlock>;
  /** The hydro plant broke; it kept producing for this share of the round. */
  damageHydro: (uptimeFraction: number) => void;
  /** Settles the latest saved round once; calling it again without a new saved round changes nothing. */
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
  let closes: readonly CityRoundClose[] = [];

  const snapshot = (): CityGameSnapshot => ({ city, status, crisisRounds: crises, plan, lastClose: closes.at(-1) ?? null, closes });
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
        pvCapacityJK: round.pv.capacityJK * effects.pvAreaMultiplier,
        hydroEfficiency: Math.min(1, round.hydro.efficiency + effects.hydroEfficiencyBonus),
        hydroUptimeFraction: city.hydroDamaged ? 0 : 1,
        batteryCapacityBonusKWh: effects.batteryCapacityBonusKWh,
      },
    };
    bridge().planRound(plan.params);
    return plan;
  };
  const blocked = (): CityActionBlock | null => (status !== "running" ? "GAME_OVER" : plan !== null ? "ROUND_IN_PROGRESS" : null);
  const apply = <Reason extends string>(action: () => CityResult<Reason>): CityResult<Reason | CityActionBlock> => {
    const reason = blocked();
    if (reason !== null) return { ok: false, reason };
    const result = action();
    if (result.ok) city = result.city;
    return result;
  };

  return {
    snapshot,
    planRound,
    build: (kind) => apply(() => buildBuilding(city, kind, rules)),
    upgrade: (kind) => apply(() => upgradeStation(city, kind, rules)),
    repair: () => apply(() => repairHydro(city, rules)),
    damageHydro(uptimeFraction) {
      if (plan === null || city.hydroDamaged) return;
      city = markHydroDamaged(city);
      plan = { ...plan, params: { ...plan.params, hydroUptimeFraction: uptimeFraction } };
      bridge().planRound(plan.params);
    },
    closeRound() {
      const state = bridge().snapshot().physical;
      if (state.history.length <= closes.length) return snapshot();
      const index = state.history.length - 1;
      const record = state.history[index];
      if (record === undefined || plan === null || plan.roundIndex !== index || index !== closes.length) throw new Error("No planned round to settle.");
      const { criticalDemandKW, nonCriticalDemandKW } = plan.params;
      const { criticalServedKW, nonCriticalServedKW } = record.dispatch;
      const objectiveMet = roundObjectiveMet({
        criticalServedKW, criticalDemandKW, totalServedKW: criticalServedKW + nonCriticalServedKW, totalDemandKW: criticalDemandKW + nonCriticalDemandKW,
      }, rules);
      // Only spare energy that was neither served nor stored can be spent on construction (no double counting).
      const surplusKWh = Math.max(0, record.dispatch.curtailmentKW) * ((record.endSimulatedS - record.startSimulatedS) / 3600);
      const during = city;
      const closed = closeCityRound(city, { objectiveMet, surplusKWh }, rules);
      city = closed.city;
      status = closed.status === "defeat" ? "defeat" : index + 1 >= scenario.rounds.length ? "survived" : "running";
      closes = [...closes, {
        roundIndex: index, objectiveMet, income: closed.income, surplusKWh, buildings: during.buildings, crisis: plan.crisis,
        hydroDamaged: during.hydroDamaged, populationBefore: during.population, populationAfter: city.population,
      }];
      plan = null;
      return snapshot();
    },
  };
}
