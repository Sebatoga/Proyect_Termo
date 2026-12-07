import { describe, expect, it } from "vitest";
import { evaluateScorecard, SCORECARD_VERSIONS } from "../src/application/scorecard/scorecard.mjs";
import type { ScorecardLedger, ScorecardMission } from "../src/application/scorecard/scorecard.mjs";

const mission: ScorecardMission = {
  schemaVersion: SCORECARD_VERSIONS.mission,
  id: "synthetic",
  expectedRounds: 1,
  thresholds: { criticalCoverage: 0.8, totalCoverage: 0.7 },
};

describe("application scorecard", () => {
  it.each([
    { service: 8, outcome: "victory", reason: "VICTORY" },
    { service: 6, outcome: "defeat", reason: "TOTAL_COVERAGE_BELOW_THRESHOLD" },
  ])("evaluates a resolved mission with service $service as $outcome", ({ service, outcome, reason }) => {
    const ledger: ScorecardLedger = {
      schemaVersion: SCORECARD_VERSIONS.ledger,
      rounds: [{
        id: "r1",
        status: "resolved",
        demand: { critical: 4, total: 10 },
        service: { critical: 4, total: service },
        environment: { status: "compliant", verifiable: true },
      }],
    };
    const result = evaluateScorecard(mission, ledger);
    expect(result.outcome).toBe(outcome);
    expect(result.reasons.map(({ code }) => code)).toEqual([reason]);
  });

  it("keeps an unresolved round incomplete with unavailable metrics", () => {
    const ledger: ScorecardLedger = {
      schemaVersion: SCORECARD_VERSIONS.ledger,
      rounds: [{ id: "r1", status: "incomplete" }],
    };
    const result = evaluateScorecard(mission, ledger);
    expect(result.outcome).toBe("incomplete");
    expect(result.metrics.totalCoverage).toBeNull();
    expect(result.reasons.map(({ code }) => code)).toEqual(["ROUND_INCOMPLETE"]);
  });
});
