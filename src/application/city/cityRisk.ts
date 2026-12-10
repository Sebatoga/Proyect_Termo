import { CARD_IDS } from "./cityRules";
import type { CardId, CityRules } from "./cityRules";

const TOLERANCE = 1e-9;

function mulberry32(state: number): number {
  const mixed = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(mixed ^ (mixed >>> 15), 1 | mixed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Pure seeded roll in [0, 1): replaying or projecting a round never consumes randomness. */
export function rollUnit(seed: number, roundIndex: number, channel: number): number {
  return mulberry32((seed + Math.imul(roundIndex + 1, 0x9e3779b1) + Math.imul(channel + 1, 0x85ebca6b)) | 0);
}

export function hydroDamageRisk(load: number, rules: CityRules): number {
  const points = rules.damage.riskPoints;
  const first = points[0];
  const last = points[points.length - 1];
  if (first === undefined || last === undefined) return 0;
  if (load <= first.load) return first.risk;
  if (load >= last.load) return last.risk;
  const upper = points.findIndex((point) => point.load >= load);
  const high = points[upper];
  const low = points[upper - 1];
  if (high === undefined || low === undefined) return last.risk;
  return low.risk + (high.risk - low.risk) * ((load - low.load) / (high.load - low.load));
}

export type HydroDamageRoll = Readonly<{ rolled: boolean; damaged: boolean; risk: number; roll: number | null }>;

export function rollHydroDamage(
  input: Readonly<{ seed: number; roundIndex: number; requestedM3s: number; sustainedMs: number; survivedRisk?: number; escalation?: number; riskFactor?: number }>,
  rules: CityRules,
): HydroDamageRoll {
  const risk = hydroDamageRisk(input.requestedM3s / rules.damage.nominalM3s, rules) * Math.min(1, Math.max(0, input.riskFactor ?? 1));
  const survived = input.survivedRisk ?? 0;
  if (input.sustainedMs < rules.damage.sustainedMs || risk <= survived + TOLERANCE) return { rolled: false, damaged: false, risk, roll: null };
  const roll = rollUnit(input.seed, input.roundIndex, input.escalation ?? 0);
  return { rolled: true, damaged: roll < (risk - survived) / (1 - survived), risk, roll };
}

export function crisisRounds(seed: number, rules: CityRules): readonly number[] {
  const { rounds, firstRound, lastRound } = rules.crisis;
  const pool = Array.from({ length: lastRound - firstRound + 1 }, (_, index) => firstRound + index);
  const picked: number[] = [];
  for (let pick = 0; pick < rounds; pick += 1) {
    // Round index -1 is reserved for game setup, so no hydro roll (rounds 0..n) can reuse these draws.
    const index = Math.floor(rollUnit(seed, -1, pick) * pool.length);
    picked.push(...pool.splice(index, 1));
  }
  return picked.sort((left, right) => left - right);
}

export function roundObjectiveMet(
  served: Readonly<{ criticalServedKW: number; criticalDemandKW: number; totalServedKW: number; totalDemandKW: number }>,
  rules: Pick<CityRules, "objective">,
): boolean {
  const covers = (servedKW: number, demandKW: number, threshold: number): boolean =>
    demandKW <= 0 || servedKW / demandKW >= threshold - TOLERANCE;
  return covers(served.criticalServedKW, served.criticalDemandKW, rules.objective.criticalCoverage)
    && covers(served.totalServedKW, served.totalDemandKW, rules.objective.totalCoverage);
}

/** ECO-114: the two different round cards offered before a round, reproducible from the seed. */
export function drawCards(seed: number, roundIndex: number): readonly CardId[] {
  const pool = [...CARD_IDS];
  const first = pool.splice(Math.floor(rollUnit(seed, roundIndex, 50) * pool.length), 1);
  const second = pool.splice(Math.floor(rollUnit(seed, roundIndex, 51) * pool.length), 1);
  return [...first, ...second];
}
