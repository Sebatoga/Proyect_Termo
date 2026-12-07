export interface ScorecardMission {
  readonly schemaVersion: "scorecard-mission/v1";
  readonly id: string;
  readonly expectedRounds: number;
  /** Mission-specific, provisional fractions between zero and one. */
  readonly thresholds: {
    readonly criticalCoverage: number;
    readonly totalCoverage: number;
  };
}

export interface ScorecardQuantities {
  readonly critical: number;
  readonly total: number;
}

export type ScorecardRound =
  | { readonly id: string; readonly status: "incomplete" }
  | {
      readonly id: string;
      readonly status: "resolved";
      readonly demand: ScorecardQuantities;
      readonly service: ScorecardQuantities;
      readonly environment: {
        readonly status: "compliant" | "player-noncompliant" | "natural-unavailability";
        readonly verifiable: boolean;
      };
    };

export interface ScorecardLedger {
  readonly schemaVersion: "scorecard-ledger/v1";
  readonly rounds: readonly ScorecardRound[];
}

export type ScorecardReasonCode =
  | "MISSION_INVALID" | "MISSION_VERSION_UNSUPPORTED" | "MISSION_ID_INVALID"
  | "EXPECTED_ROUNDS_INVALID" | "THRESHOLD_INVALID" | "LEDGER_INVALID"
  | "LEDGER_VERSION_UNSUPPORTED" | "ROUND_COUNT_MISMATCH" | "ROUND_INVALID"
  | "ROUND_ID_INVALID" | "ROUND_ID_DUPLICATE" | "ROUND_STATUS_INVALID"
  | "ROUND_INCOMPLETE" | "QUANTITY_INVALID" | "AGGREGATE_QUANTITY_INVALID"
  | "CRITICAL_DEMAND_EXCEEDS_TOTAL" | "SERVICE_EXCEEDS_DEMAND"
  | "CRITICAL_SERVICE_EXCEEDS_TOTAL" | "ENVIRONMENT_INVALID"
  | "ENVIRONMENT_UNVERIFIABLE" | "NO_TOTAL_DEMAND" | "NO_SERVICE"
  | "CRITICAL_COVERAGE_BELOW_THRESHOLD" | "TOTAL_COVERAGE_BELOW_THRESHOLD"
  | "ENVIRONMENT_NONCOMPLIANT" | "VICTORY";

export interface ScorecardReason {
  readonly code: ScorecardReasonCode;
  readonly message: string;
  readonly roundId?: unknown;
  readonly roundIndex?: number;
  readonly expected?: number;
  readonly actual?: number;
}

export type ScorecardResult = {
  readonly schemaVersion: "scorecard-result/v1";
  readonly reasons: readonly ScorecardReason[];
} & (
  | {
      readonly outcome: "incomplete";
      readonly metrics: {
        readonly criticalCoverage: null;
        readonly totalCoverage: null;
        readonly environmentalCompliance: null;
      };
    }
  | {
      readonly outcome: "victory" | "defeat";
      readonly metrics: {
        readonly criticalCoverage: number;
        readonly totalCoverage: number;
        readonly environmentalCompliance: boolean;
      };
    }
);

/** Invalid or incomplete input produces an incomplete result rather than throwing. */
export function evaluateScorecard(mission: unknown, ledger: unknown): ScorecardResult;

export const SCORECARD_VERSIONS: {
  readonly mission: "scorecard-mission/v1";
  readonly ledger: "scorecard-ledger/v1";
  readonly result: "scorecard-result/v1";
};
