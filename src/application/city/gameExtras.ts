import { rollUnit } from "./cityRisk";

/** ECO-115: side goals per game and surprise offers per round (provisional game rules). */
export type GoalId = "homes3" | "noDamage" | "sell05" | "research1" | "challenges3" | "pop30" | "streak3";
export type GoalStatus = "met" | "pending" | "failed";
export type OfferId = "buy-energy" | "sell-neighbor" | "investor" | "green-donation";

export const GOAL_IDS: readonly GoalId[] = ["homes3", "noDamage", "sell05", "research1", "challenges3", "pop30", "streak3"];
export const OFFER_IDS: readonly OfferId[] = ["buy-energy", "sell-neighbor", "investor", "green-donation"];

export type GameStats = Readonly<{
  homesBuilt: number; soldKWh: number; damages: number; research: number; challengesWon: number;
  bestStreak: number; population: number; finished: boolean;
}>;

/** Three different goals per game, reproducible from the seed (round index −2 is reserved for this draw). */
export function drawGoals(seed: number): readonly GoalId[] {
  const pool = [...GOAL_IDS];
  return [0, 1, 2].map((pick) => pool.splice(Math.floor(rollUnit(seed, -2, 70 + pick) * pool.length), 1)[0] ?? "homes3");
}

export function evaluateGoal(goal: GoalId, stats: GameStats): GoalStatus {
  const reached = (met: boolean): GoalStatus => (met ? "met" : stats.finished ? "failed" : "pending");
  switch (goal) {
    case "homes3": return reached(stats.homesBuilt >= 3);
    case "sell05": return reached(stats.soldKWh >= 0.5 - 1e-9);
    case "research1": return reached(stats.research >= 1);
    case "challenges3": return reached(stats.challengesWon >= 3);
    case "streak3": return reached(stats.bestStreak >= 3);
    case "noDamage": return stats.damages > 0 ? "failed" : stats.finished ? "met" : "pending";
    case "pop30": return stats.finished ? (stats.population >= 30 ? "met" : "failed") : "pending";
  }
}

/** About 70 % of rounds bring one surprise offer, reproducible from the seed. */
export function drawOffer(seed: number, roundIndex: number): OfferId | null {
  if (rollUnit(seed, roundIndex, 80) >= 0.7) return null;
  return OFFER_IDS[Math.floor(rollUnit(seed, roundIndex, 81) * OFFER_IDS.length)] ?? null;
}
