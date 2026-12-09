import { applyCityRoundParams } from "./applyCityRoundParams";
import { applyPhysicalRoundConditions } from "./applyPhysicalRoundConditions";
import type { PhysicalHostBridgeSnapshot } from "./createPhysicalHostBridge";
import type { PhysicalRoundScenario, PhysicalSessionOptions } from "./createPhysicalRoundSession";

/**
 * The round exactly as the session resolves (or resolved) it: scenario, saved board conditions,
 * and the city plan (buildings, crisis, upgrades, hydro damage). Presentation must use this,
 * never the bare scenario round, so demand and coverage match the saved record and scorecard.
 */
export function effectiveRoundAt(
  scenario: PhysicalSessionOptions,
  snapshot: Pick<PhysicalHostBridgeSnapshot, "roundSources" | "roundPlans" | "pendingPlan">,
  index: number,
): PhysicalRoundScenario | undefined {
  const overrides = snapshot.roundSources.map((source) => (source.kind === "device" ? source.conditions : null));
  const plans = [...snapshot.roundPlans, snapshot.pendingPlan];
  return applyCityRoundParams(applyPhysicalRoundConditions(scenario, overrides), plans).rounds[index];
}
