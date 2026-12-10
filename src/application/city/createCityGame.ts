import type { PhysicalHostBridge } from "../round-session/createPhysicalHostBridge";
import type { CityRoundParams } from "../round-session/applyCityRoundParams";
import type { PhysicalRoundRecord } from "../round-session/createPhysicalRoundSession";
import type { PhysicalSessionOptions } from "../round-session/createPhysicalRoundSession";
import { buildBuilding, cityDemand, closeCityRound, createCity, markHydroDamaged, repairHydro, roundIncome, upgradeEffects, upgradeStation } from "./cityModel";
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
  /** City actions are allowed between rounds and during a round, which then uses the new city at once. */
  build: (kind: BuildingKind) => CityResult<"INSUFFICIENT_SURPLUS" | CityActionBlock>;
  upgrade: (kind: UpgradeKind) => CityResult<"INSUFFICIENT_COINS" | "MAX_LEVEL" | CityActionBlock>;
  repair: () => CityResult<"NOT_DAMAGED" | "INSUFFICIENT_COINS" | CityActionBlock>;
  /** The hydro plant broke at this share of the round (0..1); it stays down until repaired. */
  damageHydro: (atFraction: number) => void;
  /** Live earnings: this share of the round's coins and surplus, from the live projection, only if it meets the objective. */
  accrue: (fraction: number, record: PhysicalRoundRecord) => void;
  /** Settles the latest saved round once; calling it again without a new saved round changes nothing. */
  closeRound: () => CityGameSnapshot;
}>;

export function createCityGame(options: Readonly<{
  rules: CityRules;
  seed: number;
  scenario: PhysicalSessionOptions;
  bridge: () => PhysicalHostBridge;
  city?: CityState;
  /** Share of the round already played (0..1), for repairs made during a round. */
  elapsed?: () => number;
}>): CityGame {
  const { rules, seed, scenario, bridge } = options;
  const elapsed = (): number => Math.min(1, Math.max(0, options.elapsed?.() ?? 0));
  const startingDemand = cityDemand(createCity(rules), rules);
  const crises = crisisRounds(seed, rules);
  let city = options.city ?? createCity(rules);
  let status: CityGameSnapshot["status"] = "running";
  let plan: CityRoundPlan | null = null;
  let closes: readonly CityRoundClose[] = [];
  // Live round bookkeeping: hydro downtime as round shares, and what was already earned.
  let downSince: number | null = null;
  let downtime = 0;
  let accrued = { fraction: 0, coins: 0, surplusKWh: 0 };
  const uptime = (): number => Math.min(1, Math.max(0, 1 - downtime - (downSince === null ? 0 : 1 - downSince)));

  const snapshot = (): CityGameSnapshot => ({ city, status, crisisRounds: crises, plan, lastClose: closes.at(-1) ?? null, closes });
  const evaluate = (record: PhysicalRoundRecord, params: CityRoundParams): Readonly<{ objectiveMet: boolean; surplusKWh: number }> => {
    const { criticalDemandKW, nonCriticalDemandKW } = params;
    const { criticalServedKW, nonCriticalServedKW, curtailmentKW } = record.dispatch;
    return {
      objectiveMet: roundObjectiveMet({
        criticalServedKW, criticalDemandKW, totalServedKW: criticalServedKW + nonCriticalServedKW, totalDemandKW: criticalDemandKW + nonCriticalDemandKW,
      }, rules),
      // Only spare energy that was neither served nor stored can be spent on construction (no double counting).
      surplusKWh: Math.max(0, curtailmentKW) * ((record.endSimulatedS - record.startSimulatedS) / 3600),
    };
  };
  const planRound = (): CityRoundPlan => {
    const roundIndex = bridge().snapshot().physical.roundIndex;
    if (plan === null || plan.roundIndex !== roundIndex) {
      downSince = city.hydroDamaged ? 0 : null;
      downtime = 0;
      accrued = { fraction: 0, coins: 0, surplusKWh: 0 };
    }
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
        hydroUptimeFraction: uptime(),
        batteryCapacityBonusKWh: effects.batteryCapacityBonusKWh,
      },
    };
    bridge().planRound(plan.params);
    return plan;
  };
  const apply = <Reason extends string>(action: () => CityResult<Reason>): CityResult<Reason | CityActionBlock> => {
    if (status !== "running") return { ok: false, reason: "GAME_OVER" };
    const wasDamaged = city.hydroDamaged;
    const result = action();
    if (!result.ok) return result;
    city = result.city;
    if (plan !== null) {
      if (wasDamaged && !city.hydroDamaged && downSince !== null) {
        downtime += Math.max(0, elapsed() - downSince);
        downSince = null;
      }
      planRound();
    }
    return result;
  };

  return {
    snapshot,
    planRound,
    build: (kind) => apply(() => buildBuilding(city, kind, rules)),
    upgrade: (kind) => apply(() => upgradeStation(city, kind, rules)),
    repair: () => apply(() => repairHydro(city, rules)),
    damageHydro(atFraction) {
      if (plan === null || city.hydroDamaged) return;
      city = markHydroDamaged(city);
      downSince = Math.min(1, Math.max(0, atFraction));
      planRound();
    },
    accrue(fraction, record) {
      if (plan === null || status !== "running") return;
      const share = Math.min(Math.max(0, fraction), 1 - accrued.fraction);
      if (share <= 0) return;
      const { objectiveMet, surplusKWh } = evaluate(record, plan.params);
      const coins = objectiveMet ? roundIncome(city, rules) * share : 0;
      const banked = objectiveMet ? surplusKWh * share : 0;
      accrued = { fraction: accrued.fraction + share, coins: accrued.coins + coins, surplusKWh: accrued.surplusKWh + banked };
      city = { ...city, coins: Math.round((city.coins + coins) * 1e6) / 1e6, surplusKWh: Math.round((city.surplusKWh + banked) * 1e6) / 1e6 };
    },
    closeRound() {
      const state = bridge().snapshot().physical;
      if (state.history.length <= closes.length) return snapshot();
      const index = state.history.length - 1;
      const record = state.history[index];
      if (record === undefined || plan === null || plan.roundIndex !== index || index !== closes.length) throw new Error("No planned round to settle.");
      const { objectiveMet, surplusKWh: roundSurplusKWh } = evaluate(record, plan.params);
      // Settle only what was not already earned live during the round.
      const remaining = 1 - accrued.fraction;
      const settledSurplusKWh = roundSurplusKWh * remaining;
      const during = city;
      const closed = closeCityRound(city, { objectiveMet, surplusKWh: settledSurplusKWh, incomeShare: remaining }, rules);
      const surplusKWh = accrued.surplusKWh + settledSurplusKWh;
      city = closed.city;
      status = closed.status === "defeat" ? "defeat" : index + 1 >= scenario.rounds.length ? "survived" : "running";
      closes = [...closes, {
        roundIndex: index, objectiveMet, income: accrued.coins + closed.income, surplusKWh, buildings: during.buildings, crisis: plan.crisis,
        hydroDamaged: during.hydroDamaged, populationBefore: during.population, populationAfter: city.population,
      }];
      plan = null;
      return snapshot();
    },
  };
}
