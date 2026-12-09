import type { CityGameStatus } from "./createCityGame";

export type CityGameOutcome = Readonly<{
  status: "running" | "victory" | "defeat" | "incomplete";
  /** exodus: two failed rounds in a row emptied the city; scorecard: the mission scorecard decided after the sixth round. */
  cause: "exodus" | "scorecard" | null;
  roundsResolved: number;
}>;

/**
 * Single final result of a city game (ECO-112, provisional rules).
 * The city rule ends the game early; otherwise only the mission scorecard decides, and only after every round.
 */
export function resolveCityGameOutcome(input: Readonly<{
  cityStatus: CityGameStatus;
  scorecardOutcome: "victory" | "defeat" | "incomplete";
  roundsResolved: number;
  expectedRounds: number;
}>): CityGameOutcome {
  const { cityStatus, scorecardOutcome, roundsResolved, expectedRounds } = input;
  if (cityStatus === "defeat") return { status: "defeat", cause: "exodus", roundsResolved };
  if (cityStatus === "running") return { status: "running", cause: null, roundsResolved };
  if (roundsResolved < expectedRounds) return { status: "incomplete", cause: "scorecard", roundsResolved };
  return { status: scorecardOutcome, cause: "scorecard", roundsResolved };
}
