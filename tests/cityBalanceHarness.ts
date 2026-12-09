import { roundObjectiveMet, rollHydroDamage, hydroDamageRisk } from "../src/application/city/cityRisk";
import type { BuildingKind, CityRules, UpgradeKind } from "../src/application/city/cityRules";
import { createCityGame } from "../src/application/city/createCityGame";
import type { CityGame } from "../src/application/city/createCityGame";
import { resolveCityGameOutcome } from "../src/application/city/resolveCityGameOutcome";
import type { CityGameOutcome } from "../src/application/city/resolveCityGameOutcome";
import { createPhysicalHostBridge } from "../src/application/round-session/createPhysicalHostBridge";
import type { PhysicalHostBridge } from "../src/application/round-session/createPhysicalHostBridge";
import type { PhysicalDecision, PhysicalSessionOptions } from "../src/application/round-session/createPhysicalRoundSession";
import { physicalHostPolicy } from "../src/console/physicalScenario";

/** What a group of players does in one round and between rounds (ECO-112 balance study, not a validated player model). */
export type Strategy = Readonly<{
  name: string;
  decide: (context: RoundContext) => PhysicalDecision;
  betweenRounds: (game: CityGame, rules: CityRules) => void;
}>;
export type RoundContext = Readonly<{ bridge: PhysicalHostBridge; game: CityGame; rules: CityRules; roundIndex: number }>;

const HYDRO_OPTIONS = [0.75, 1.2, 1.5, 2.25, 3] as const;
const BATTERY_OPTIONS = ["auto", "reserve", "discharge", "idle"] as const;

type Evaluation = Readonly<{ decision: PhysicalDecision; met: boolean; coverage: number; risk: number; energyKWh: number; surplusKWh: number }>;

function evaluate(context: RoundContext, decision: PhysicalDecision): Evaluation | null {
  const { bridge, game, rules } = context;
  const projection = bridge.projectManual(decision);
  const plan = game.snapshot().plan;
  if (projection === null || plan === null) return null;
  const { dispatch, startSimulatedS, endSimulatedS } = projection.record;
  const { criticalDemandKW, nonCriticalDemandKW } = plan.params;
  const met = roundObjectiveMet({
    criticalServedKW: dispatch.criticalServedKW, criticalDemandKW,
    totalServedKW: dispatch.criticalServedKW + dispatch.nonCriticalServedKW, totalDemandKW: criticalDemandKW + nonCriticalDemandKW,
  }, rules);
  const coverage = Math.min(dispatch.criticalServedKW / criticalDemandKW, (dispatch.criticalServedKW + dispatch.nonCriticalServedKW) / (criticalDemandKW + nonCriticalDemandKW));
  return {
    decision, met, coverage, risk: hydroDamageRisk(decision.requestedM3s / rules.damage.nominalM3s, rules), energyKWh: dispatch.energyKWh,
    surplusKWh: Math.max(0, dispatch.curtailmentKW) * ((endSimulatedS - startSimulatedS) / 3600),
  };
}

/**
 * Reads the live projection like a careful group: meet the objective within an accepted turbine risk and keep the battery full;
 * when the objective is out of reach, serve as much as possible. A growing group banks surplus once the battery has reserve.
 */
function plannerDecision(context: RoundContext, maxRisk: number, grow = false): PhysicalDecision {
  const options = HYDRO_OPTIONS.flatMap((requestedM3s) => BATTERY_OPTIONS.map((batteryMode) => evaluate(context, { requestedM3s, batteryMode })))
    .filter((option): option is Evaluation => option !== null && option.risk <= maxRisk + 1e-9);
  const stored = context.bridge.snapshot().physical.batteryEnergyKWh;
  const bank = grow && stored >= GROWTH_RESERVE_KWH;
  const ranked = [...options].sort((left, right) => {
    if (left.met !== right.met) return Number(right.met) - Number(left.met);
    if (!left.met) return right.coverage - left.coverage || left.risk - right.risk;
    // Any option within the group's risk cap is acceptable; among them, store energy (or bank surplus when growing).
    if (bank) return right.surplusKWh - left.surplusKWh || right.energyKWh - left.energyKWh || left.risk - right.risk;
    return right.energyKWh - left.energyKWh || right.surplusKWh - left.surplusKWh || left.risk - right.risk;
  });
  return ranked[0]?.decision ?? { requestedM3s: 1.5, batteryMode: "auto" };
}
const GROWTH_RESERVE_KWH = 0.5;

const repairAndUpgrade = (game: CityGame, order: readonly UpgradeKind[]): void => {
  if (game.snapshot().city.hydroDamaged) game.repair();
  for (const kind of order) game.upgrade(kind);
};

const growCity = (game: CityGame, rules: CityRules): void => {
  for (let guard = 0; guard < 10; guard += 1) {
    const { city } = game.snapshot();
    const jobs = city.buildings.commercial * rules.jobs.commercial + city.buildings.industrial * rules.jobs.industrial;
    const preferred: BuildingKind = city.population >= jobs ? "commercial" : "residential";
    if (!game.build(preferred).ok && !game.build("residential").ok) return;
  }
};

export const strategies: readonly Strategy[] = [
  { name: "idle", decide: () => ({ requestedM3s: 0, batteryMode: "idle" }), betweenRounds: () => undefined },
  { name: "reckless max hydro", decide: () => ({ requestedM3s: 3, batteryMode: "auto" }), betweenRounds: (game) => repairAndUpgrade(game, ["pv"]) },
  { name: "steady 1.5 auto", decide: () => ({ requestedM3s: 1.5, batteryMode: "auto" }), betweenRounds: (game) => repairAndUpgrade(game, ["battery", "pv"]) },
  { name: "planner, no growth", decide: (context) => plannerDecision(context, 0.05), betweenRounds: (game) => repairAndUpgrade(game, ["battery", "pv", "hydro"]) },
  {
    name: "planner, grows city", decide: (context) => plannerDecision(context, 0.05, true),
    betweenRounds: (game, rules) => { repairAndUpgrade(game, ["battery", "pv", "hydro"]); growCity(game, rules); },
  },
  { name: "planner, risky", decide: (context) => plannerDecision(context, 0.8), betweenRounds: (game) => repairAndUpgrade(game, ["battery", "pv", "hydro"]) },
];

export type GameResult = Readonly<{ outcome: CityGameOutcome; built: number; damages: number; population: number; failedRounds: number }>;

/** Plays one seeded game to the end; turbine damage is rolled as if the setpoint were held 6 s. */
export function playGame(scenario: PhysicalSessionOptions, rules: CityRules, seed: number, strategy: Strategy): GameResult {
  const created = createPhysicalHostBridge({ session: scenario, policy: physicalHostPolicy });
  if (!created.ok) throw new Error(created.reason);
  const { bridge } = created;
  const game = createCityGame({ rules, seed, scenario, bridge: () => bridge });
  const start = game.snapshot().city.buildings;
  let damages = 0;
  for (let roundIndex = 0; roundIndex < scenario.rounds.length && game.snapshot().status === "running"; roundIndex += 1) {
    strategy.betweenRounds(game, rules);
    game.planRound();
    const decision = strategy.decide({ bridge, game, rules, roundIndex });
    const roll = rollHydroDamage({ seed, roundIndex, requestedM3s: decision.requestedM3s, sustainedMs: rules.damage.sustainedMs }, rules);
    if (roll.damaged && !game.snapshot().city.hydroDamaged) {
      game.damageHydro(rules.damage.sustainedMs / 120_000);
      damages += 1;
    }
    const response = bridge.confirmManual(decision);
    if (!response.ok) throw new Error(`seed ${seed} round ${roundIndex + 1}: ${response.reason}`);
    game.closeRound();
  }
  const snapshot = game.snapshot();
  const { physical } = bridge.snapshot();
  const end = snapshot.city.buildings;
  return {
    outcome: resolveCityGameOutcome({
      cityStatus: snapshot.status, scorecardOutcome: physical.scorecard.outcome, roundsResolved: physical.history.length, expectedRounds: scenario.rounds.length,
    }),
    built: end.residential + end.commercial + end.industrial - start.residential - start.commercial - start.industrial,
    damages, population: snapshot.city.population, failedRounds: snapshot.closes.filter(({ objectiveMet }) => !objectiveMet).length,
  };
}

export type StrategySummary = Readonly<{ name: string; failedRounds: number; wins: number; exodus: number; missionDefeats: number; incomplete: number; built: number; damages: number; population: number }>;

export function summarise(scenario: PhysicalSessionOptions, rules: CityRules, strategy: Strategy, seeds: number): StrategySummary {
  const results = Array.from({ length: seeds }, (_, index) => playGame(scenario, rules, index + 1, strategy));
  const count = (test: (result: GameResult) => boolean): number => results.filter(test).length;
  const mean = (pick: (result: GameResult) => number): number => results.reduce((sum, result) => sum + pick(result), 0) / seeds;
  return {
    name: strategy.name, failedRounds: mean(({ failedRounds }) => failedRounds),
    wins: count(({ outcome }) => outcome.status === "victory"),
    exodus: count(({ outcome }) => outcome.cause === "exodus"),
    missionDefeats: count(({ outcome }) => outcome.status === "defeat" && outcome.cause === "scorecard"),
    incomplete: count(({ outcome }) => outcome.status === "incomplete"),
    built: mean(({ built }) => built), damages: mean(({ damages }) => damages), population: mean(({ population }) => population),
  };
}
