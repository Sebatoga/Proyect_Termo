import { applyCityRoundParams } from "./applyCityRoundParams";
import { applyPhysicalRoundConditions } from "./applyPhysicalRoundConditions";
import type { PhysicalHostBridgeSnapshot } from "./createPhysicalHostBridge";
import { createPhysicalRoundSession } from "./createPhysicalRoundSession";
import type { PhysicalDecision, PhysicalSessionOptions, PhysicalSessionSnapshot } from "./createPhysicalRoundSession";
import { EXPECTED_ROUND_COUNT } from "./roundSessionPort";

export function createRoundCounterfactual(options: Readonly<{
  scenario: PhysicalSessionOptions;
  snapshot: PhysicalHostBridgeSnapshot;
  roundIndex: number;
  alternativeDecision: PhysicalDecision;
}>): PhysicalSessionSnapshot | null {
  const { scenario, snapshot, roundIndex, alternativeDecision } = options;
  const { physical, roundSources } = snapshot;
  if (physical.roundIndex !== EXPECTED_ROUND_COUNT
    || physical.history.length !== EXPECTED_ROUND_COUNT
    || physical.ledger.rounds.length !== EXPECTED_ROUND_COUNT
    || roundSources.length !== EXPECTED_ROUND_COUNT
    || scenario.rounds.length !== EXPECTED_ROUND_COUNT
    || physical.scorecard.outcome === "incomplete"
    || !Number.isInteger(roundIndex) || roundIndex < 0 || roundIndex >= EXPECTED_ROUND_COUNT) return null;

  const original = physical.history[roundIndex];
  if (!original || (original.decision.requestedM3s === alternativeDecision.requestedM3s
    && original.decision.batteryMode === alternativeDecision.batteryMode)) return null;

  for (let index = 0; index < EXPECTED_ROUND_COUNT; index += 1) {
    const record = physical.history[index];
    const round = scenario.rounds[index];
    const ledgerRound = physical.ledger.rounds[index];
    const source = roundSources[index];
    if (!record || !round || !ledgerRound || !source
      || record.id !== round.id || ledgerRound.id !== record.id
      || ledgerRound.status !== "resolved" || !ledgerRound.environment.verifiable
      || record.scorecardRound.id !== record.id || !record.scorecardRound.environment.verifiable
      || (source.kind !== "manual" && source.kind !== "device")) return null;
  }

  const overrides = roundSources.map((source) => source.kind === "device" ? source.conditions : null);
  const candidate = createPhysicalRoundSession(applyCityRoundParams(applyPhysicalRoundConditions(scenario, overrides), snapshot.roundPlans));
  if (!candidate.ok) return null;
  for (const [index, record] of physical.history.entries()) {
    const decision = index === roundIndex ? alternativeDecision : record.decision;
    if (!candidate.session.confirm(decision).ok) return null;
  }
  return candidate.session.snapshot();
}
