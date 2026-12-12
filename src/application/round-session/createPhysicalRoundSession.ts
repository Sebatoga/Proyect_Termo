import { generationTick } from "../../simulation/generationTick";
import type { HydroInput } from "../../simulation/hydro";
import type { PvInput } from "../../simulation/pv";
import { dispatchBattery } from "../../simulation/batteryDispatch";
import type { BatteryDispatchInput, BatteryDispatchResult } from "../../simulation/batteryDispatch";
import { evaluateScorecard, SCORECARD_VERSIONS } from "../scorecard/scorecard.mjs";
import type { ScorecardLedger, ScorecardMission, ScorecardResult, ScorecardRound } from "../scorecard/scorecard.mjs";
import { EXPECTED_ROUND_COUNT } from "./roundSessionPort";

/** Explicit scenario values are provisional; irradiance is not a sensor proxy. */
export type PhysicalRoundScenario = Readonly<{
  id: string;
  hydro: Omit<HydroInput, "requestedM3s">;
  pv: Omit<PvInput, "cellC" | "dtS">;
  criticalDemandKW: number;
  nonCriticalDemandKW: number;
  /** Share of the non-critical demand the players choose to serve (default 1); shed load still counts as unserved. */
  nonCriticalServiceFraction?: number;
  hydroUptimeFraction?: number;
  batteryCapacityBonusKWh?: number;
  /** Battery efficiencies for this round (research), replacing the scenario values. */
  batteryEfficiency?: Readonly<{ charge: number; discharge: number }>;
  /** ECO-116: energy sold from the battery to the neighbouring town at the start of the round (clamped to what is stored). */
  batteryWithdrawKWh?: number;
  dtS: number;
}>;
export type PhysicalDecision = Readonly<{ requestedM3s: number; batteryMode: BatteryDispatchInput["mode"] }>;
export type PhysicalSessionOptions = Readonly<{
  mission: ScorecardMission;
  rounds: readonly PhysicalRoundScenario[];
  initialCellC: number;
  battery: BatteryDispatchInput["battery"];
}>;
export type PhysicalRoundRecord = Readonly<{
  id: string;
  decision: PhysicalDecision;
  startSimulatedS: number;
  endSimulatedS: number;
  generation: Extract<ReturnType<typeof generationTick>, { ok: true }>;
  dispatch: Extract<BatteryDispatchResult, { ok: true }>;
  scorecardRound: Extract<ScorecardRound, { status: "resolved" }>;
}>;
export type PhysicalSessionSnapshot = Readonly<{
  provisional: true;
  roundIndex: number;
  simulatedS: number;
  cellC: number;
  batteryEnergyKWh: number;
  history: readonly PhysicalRoundRecord[];
  ledger: ScorecardLedger;
  scorecard: ScorecardResult;
}>;
export type PhysicalSession = Readonly<{
  snapshot: () => PhysicalSessionSnapshot;
  confirm: (decision: PhysicalDecision) => PhysicalConfirmation;
}>;
export type PhysicalConfirmation =
  | Readonly<{ ok: true; state: PhysicalSessionSnapshot }>
  | Readonly<{ ok: false; source: string; reason: string; state: PhysicalSessionSnapshot }>;
export type PhysicalSessionCreation =
  | Readonly<{ ok: true; session: PhysicalSession }>
  | Readonly<{ ok: false; source: string; reason: string }>;

/** One explicit, constant simulated interval per round. No network or inverter losses are modeled. */
export function createPhysicalRoundSession(options: PhysicalSessionOptions): PhysicalSessionCreation {
  const { mission, rounds, initialCellC, battery } = structuredClone(options);
  if (rounds.length !== EXPECTED_ROUND_COUNT || mission.expectedRounds !== EXPECTED_ROUND_COUNT) {
    return { ok: false, source: "session", reason: "ROUND_COUNT_INVALID" };
  }
  const initialLedger: ScorecardLedger = {
    schemaVersion: SCORECARD_VERSIONS.ledger,
    rounds: rounds.map(({ id }) => ({ id, status: "incomplete" })),
  };
  const initialScore = evaluateScorecard(mission, initialLedger);
  const invalid = initialScore.reasons.find(({ code }) => code !== "ROUND_INCOMPLETE");
  if (invalid) return { ok: false, source: "scorecard", reason: invalid.code };
  if (!Number.isFinite(initialCellC) || initialCellC < -273.15) {
    return { ok: false, source: "pv", reason: "INVALID_INITIAL_TEMPERATURE" };
  }
  const initialBattery = dispatchBattery({ generationKW: 0, criticalDemandKW: 0, nonCriticalDemandKW: 0, dtS: 0, mode: "auto", battery });
  if (!initialBattery.ok) return { ok: false, source: "battery", reason: initialBattery.reason };
  let state: PhysicalSessionSnapshot = {
    provisional: true, roundIndex: 0, simulatedS: 0, cellC: initialCellC,
    batteryEnergyKWh: battery.energyKWh, history: [], ledger: initialLedger, scorecard: initialScore,
  };
  const snapshot = () => structuredClone(state);
  const reject = (source: string, reason: string): PhysicalConfirmation => ({ ok: false, source, reason, state: snapshot() });
  return { ok: true, session: {
    snapshot,
    confirm(decision) {
      const round = rounds[state.roundIndex];
      if (!round) return reject("session", "SESSION_COMPLETED");
      if (!Number.isFinite(round.dtS) || round.dtS <= 0) return reject("session", "SIMULATED_DURATION_INVALID");
      const endSimulatedS = state.simulatedS + round.dtS;
      if (!Number.isFinite(endSimulatedS) || endSimulatedS <= state.simulatedS) return reject("session", "SIMULATED_TIME_OVERFLOW");
      const rawGeneration = generationTick({
        hydro: { ...round.hydro, requestedM3s: decision.requestedM3s },
        pv: { ...round.pv, cellC: state.cellC, dtS: round.dtS },
      });
      if (!rawGeneration.ok) return reject(rawGeneration.source, rawGeneration.reason);
      const hydroUptime = round.hydroUptimeFraction ?? 1;
      const generation = { ...rawGeneration, hydro: { ...rawGeneration.hydro, powerKW: rawGeneration.hydro.powerKW * hydroUptime } };
      const dispatch = dispatchBattery({
        generationKW: generation.hydro.powerKW + generation.pv.powerKW,
        criticalDemandKW: round.criticalDemandKW, nonCriticalDemandKW: round.nonCriticalDemandKW * (round.nonCriticalServiceFraction ?? 1),
        dtS: round.dtS, mode: decision.batteryMode, battery: {
          ...battery, capacityKWh: battery.capacityKWh + (round.batteryCapacityBonusKWh ?? 0), energyKWh: Math.max(0, state.batteryEnergyKWh - Math.max(0, round.batteryWithdrawKWh ?? 0)),
          ...(round.batteryEfficiency === undefined ? {} : { chargeEfficiency: round.batteryEfficiency.charge, dischargeEfficiency: round.batteryEfficiency.discharge }),
        },
      });
      if (!dispatch.ok) return reject("battery", dispatch.reason);
      const dtH = round.dtS / 3600;
      const scorecardRound: Extract<ScorecardRound, { status: "resolved" }> = {
        id: round.id, status: "resolved",
        demand: { critical: round.criticalDemandKW * dtH, total: (round.criticalDemandKW + round.nonCriticalDemandKW) * dtH },
        service: { critical: dispatch.criticalServedKW * dtH, total: (dispatch.criticalServedKW + dispatch.nonCriticalServedKW) * dtH },
        environment: { status: generation.hydro.naturalShortage ? "natural-unavailability" : "compliant", verifiable: true },
      };
      const ledger: ScorecardLedger = { schemaVersion: SCORECARD_VERSIONS.ledger,
        rounds: state.ledger.rounds.map((entry, index) => index === state.roundIndex ? scorecardRound : entry) };
      const scorecard = evaluateScorecard(mission, ledger);
      const issue = scorecard.reasons.find(({ code }) => ["QUANTITY_INVALID", "AGGREGATE_QUANTITY_INVALID", "SERVICE_EXCEEDS_DEMAND", "CRITICAL_DEMAND_EXCEEDS_TOTAL", "CRITICAL_SERVICE_EXCEEDS_TOTAL"].includes(code));
      if (issue) return reject("scorecard", issue.code);
      // The scorecard only aggregates after every round is resolved, so check the
      // resolved prefix before committing each provisional round as well.
      const resolved = ledger.rounds.filter((entry) => entry.status === "resolved");
      const partialScore = evaluateScorecard({ ...mission, expectedRounds: resolved.length }, { ...ledger, rounds: resolved });
      if (partialScore.reasons.some(({ code }) => code === "AGGREGATE_QUANTITY_INVALID")) {
        return reject("scorecard", "AGGREGATE_QUANTITY_INVALID");
      }
      const record: PhysicalRoundRecord = { id: round.id, decision: { ...decision }, startSimulatedS: state.simulatedS,
        endSimulatedS, generation, dispatch, scorecardRound };
      state = { provisional: true, roundIndex: state.roundIndex + 1, simulatedS: endSimulatedS,
        cellC: generation.pv.nextCellC, batteryEnergyKWh: dispatch.energyKWh,
        history: [...state.history, record], ledger, scorecard };
      return { ok: true, state: snapshot() };
    },
  } };
}
