import type { PhysicalHostBridgeSnapshot } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalRoundRecord, PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import { createRoundCounterfactual } from "../application/round-session/createRoundCounterfactual";
import type { ScorecardMission, ScorecardReasonCode, ScorecardResult } from "../application/scorecard/scorecard.mjs";
import type { CityGameOutcome } from "../application/city/resolveCityGameOutcome";
import type { GameDashboardViewModel } from "./createGameDashboardViewModel";
import { getProvisionalRoundCopyAt } from "./provisionalRoundCopy";

export type RoundDataKind = "simulated" | "board-provisional" | "board-waiting" | "board-invalid";
export type RoundRevealViewModel = Readonly<{
  /** Changes exactly when a different round (or the end of the sequence) is shown. */
  key: string;
  completed: boolean;
  roundLabel: string;
  title: string;
  question: string;
  condition: string;
  nextCondition: string;
  data: Readonly<{ kind: RoundDataKind; label: string }>;
  nextAction: string;
}>;

export type CriterionId = "critical" | "total" | "environment";
export type MissionCriterion = Readonly<{ id: CriterionId; label: string; detail: string; met: boolean | null }>;
export type MissionEvaluationViewModel = Readonly<{
  status: "pending" | "victory" | "defeat" | "incomplete";
  headline: string;
  sequence: string;
  criteria: readonly MissionCriterion[];
  reasons: readonly string[];
  explanation: readonly string[];
}>;

const TOLERANCE = 1e-9;
const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 1 });
const percent = (fraction: number): string => `${number(fraction * 100)} %`;

const REASON_TEXT: Partial<Record<ScorecardReasonCode, string>> = {
  ROUND_INCOMPLETE: "Faltan rondas por resolver.",
  ENVIRONMENT_UNVERIFIABLE: "No hay evidencia ambiental verificable para alguna ronda.",
  ENVIRONMENT_INVALID: "El registro ambiental de alguna ronda no es válido.",
  THRESHOLD_INVALID: "La misión no tiene umbrales válidos definidos.",
  NO_TOTAL_DEMAND: "No hubo demanda que evaluar.",
  CRITICAL_COVERAGE_BELOW_THRESHOLD: "La cobertura crítica quedó por debajo del umbral.",
  TOTAL_COVERAGE_BELOW_THRESHOLD: "La cobertura total quedó por debajo del umbral.",
  ENVIRONMENT_NONCOMPLIANT: "Hubo un incumplimiento ambiental atribuible al grupo.",
  VICTORY: "Se cumplieron todos los criterios de la misión.",
};

export function createRoundRevealViewModel(input: Readonly<{
  state: PhysicalHostBridgeSnapshot;
  dashboard: GameDashboardViewModel;
  events: readonly Readonly<{ explanation: string; label: string }>[];
  /** The city rule ended the game before the sixth round. */
  ended?: boolean;
}>): RoundRevealViewModel {
  const { state, dashboard, events, ended = false } = input;
  const roundIndex = state.physical.roundIndex;
  const copy = getProvisionalRoundCopyAt(roundIndex);
  const live = dashboard.live.status;
  const data: RoundRevealViewModel["data"] = live === "invalid" || live === "out-of-range" || live === "disconnected"
    ? { kind: "board-invalid", label: "Lectura del tablero no válida o desconectada: no se usará para resolver la ronda." }
    : live === "awaiting"
      ? { kind: "board-waiting", label: "Tablero anunciado: esperando su primera lectura completa." }
      : dashboard.input.mode === "device" && live === "valid"
        ? { kind: "board-provisional", label: "Datos del tablero en vivo: provisionales, sin validación científica." }
        : { kind: "simulated", label: "Escenario simulado: condiciones ficticias del juego y decisiones en la consola." };
  if (ended) {
    return {
      key: "ended", completed: true, roundLabel: `Partida terminada en la ronda ${state.physical.history.length}`, title: "La ciudad se vació",
      question: "", condition: "", nextCondition: "", data,
      nextAction: "Dos rondas seguidas sin cumplir el objetivo energético: revisen la evaluación y pulsen «Reiniciar partida» para intentarlo de nuevo.",
    };
  }
  if (copy === null) {
    return {
      key: "completed", completed: true, roundLabel: `Seis rondas jugadas`, title: "Partida terminada", question: "", condition: "", nextCondition: "",
      data, nextAction: "Revisen la evaluación de la misión. Terminar las seis rondas no equivale a ganar.",
    };
  }
  const nextAction = data.kind === "board-invalid"
    ? "Revisen el tablero o su cableado; la ronda no avanzará con esta lectura."
    : data.kind === "board-provisional"
      ? "Discutan en la mesa, ajusten los controles del tablero y pulsen el botón de confirmar."
      : data.kind === "board-waiting"
        ? "Esperen a que el tablero envíe lecturas válidas antes de decidir."
        : "Discutan en la mesa, elijan consigna y batería en la consola y pulsen «Confirmar ronda».";
  return {
    key: copy.roundId,
    completed: false,
    roundLabel: `Ronda ${roundIndex + 1} de ${events.length}`,
    title: copy.title,
    question: copy.question,
    condition: events[roundIndex]?.explanation ?? "",
    nextCondition: events[roundIndex + 1]?.label ?? "",
    data,
    nextAction,
  };
}

function criticalUnservedRounds(history: readonly PhysicalRoundRecord[]): number[] {
  return history.flatMap((round, index) => (round.dispatch.criticalUnservedKW > TOLERANCE ? [index + 1] : []));
}

export function createMissionEvaluationViewModel(input: Readonly<{
  scorecard: ScorecardResult;
  mission: ScorecardMission;
  history: readonly PhysicalRoundRecord[];
  counterfactual?: Readonly<{ snapshot: PhysicalHostBridgeSnapshot; scenario: PhysicalSessionOptions }> | null;
  /** City game result; an exodus ends the game in defeat before the scorecard can evaluate six rounds. */
  cityOutcome?: CityGameOutcome | undefined;
}>): MissionEvaluationViewModel {
  const { scorecard, mission, history, counterfactual, cityOutcome } = input;
  const { criticalCoverage, totalCoverage } = mission.thresholds;
  const sequence = `${history.length} de ${mission.expectedRounds} rondas resueltas. Umbrales provisionales de la misión: cobertura crítica ≥ ${percent(criticalCoverage)}, total ≥ ${percent(totalCoverage)} y sin incumplimiento ambiental atribuible.`;
  const failed = (code: ScorecardReasonCode) => scorecard.reasons.some((reason) => reason.code === code);
  if (cityOutcome?.cause === "exodus") {
    const shortRounds = criticalUnservedRounds(history);
    return {
      status: "defeat",
      headline: `Derrota anticipada en la ronda ${cityOutcome.roundsResolved}: dos rondas seguidas sin cumplir el objetivo energético vaciaron la ciudad (resultado provisional, modelos no validados).`,
      sequence,
      criteria: [
        { id: "critical", label: "Cobertura crítica", detail: "No evaluada: la partida terminó antes de la sexta ronda", met: null },
        { id: "total", label: "Cobertura total", detail: "No evaluada: la partida terminó antes de la sexta ronda", met: null },
        { id: "environment", label: "Caudal ecológico y ambiente", detail: "No evaluado", met: null },
      ],
      reasons: ["Dos rondas seguidas sin cumplir el objetivo energético de la ciudad: la población se fue."],
      explanation: shortRounds.length > 0
        ? [`Quedó carga crítica sin servicio en ${shortRounds.length === 1 ? "la ronda" : "las rondas"} ${shortRounds.join(", ")}.`]
        : ["La carga crítica se atendió, pero la cobertura total no alcanzó el objetivo de la ronda."],
    };
  }
  if (scorecard.outcome === "incomplete") {
    const finished = history.length >= mission.expectedRounds;
    return {
      status: finished ? "incomplete" : "pending",
      headline: finished
        ? "Resultado no verificable: la partida terminó, pero faltan datos válidos para evaluarla. No cuenta como victoria ni derrota."
        : `Resultado pendiente: faltan ${mission.expectedRounds - history.length} rondas. Se evaluará al terminar la sexta.`,
      sequence,
      criteria: [
        { id: "critical", label: "Cobertura crítica", detail: `Pendiente (umbral ${percent(criticalCoverage)})`, met: null },
        { id: "total", label: "Cobertura total", detail: `Pendiente (umbral ${percent(totalCoverage)})`, met: null },
        { id: "environment", label: "Caudal ecológico y ambiente", detail: "Pendiente", met: null },
      ],
      reasons: finished
        ? [...new Set(scorecard.reasons.map(({ code }) => REASON_TEXT[code] ?? `Motivo técnico: ${code}.`))]
        : [],
      explanation: [],
    };
  }
  const { metrics } = scorecard;
  const criteria: MissionCriterion[] = [
    { id: "critical", label: "Cobertura crítica", detail: `${percent(metrics.criticalCoverage)} (umbral ${percent(criticalCoverage)})`, met: !failed("CRITICAL_COVERAGE_BELOW_THRESHOLD") },
    { id: "total", label: "Cobertura total", detail: `${percent(metrics.totalCoverage)} (umbral ${percent(totalCoverage)})`, met: !failed("TOTAL_COVERAGE_BELOW_THRESHOLD") },
    { id: "environment", label: "Caudal ecológico y ambiente", detail: metrics.environmentalCompliance ? "Sin incumplimientos atribuibles" : "Hubo un incumplimiento atribuible", met: !failed("ENVIRONMENT_NONCOMPLIANT") },
  ];
  const shortRounds = criticalUnservedRounds(history);
  const explanation = [
    shortRounds.length > 0
      ? `Quedó carga crítica sin servicio en ${shortRounds.length === 1 ? "la ronda" : "las rondas"} ${shortRounds.join(", ")}: la generación y la batería no alcanzaron la demanda crítica.`
      : "La carga crítica se atendió en todas las rondas.",
    ...(failed("TOTAL_COVERAGE_BELOW_THRESHOLD") ? ["La carga no crítica sin atender o recortada por la prioridad bajó la cobertura total."] : []),
    ...(failed("ENVIRONMENT_NONCOMPLIANT") ? ["Una decisión del grupo incumplió el criterio ambiental del modelo."] : []),
  ];
  if (counterfactual) {
    let criticalIndex = -1;
    let totalIndex = -1;
    let maxCritical = 0;
    let maxTotal = 0;
    history.forEach((round, index) => {
      const critical = round.dispatch.criticalUnservedKW * (round.endSimulatedS - round.startSimulatedS) / 3600;
      const total = round.scorecardRound.demand.total - round.scorecardRound.service.total;
      if (critical > maxCritical) { maxCritical = critical; criticalIndex = index; }
      if (total > maxTotal) { maxTotal = total; totalIndex = index; }
    });
    const roundIndex = criticalIndex >= 0 ? criticalIndex : totalIndex;
    if (roundIndex >= 0) {
      const decision = history[roundIndex].decision;
      const batteryMode = decision.batteryMode === "charge" ? "auto" : "charge";
      const hypothetical = createRoundCounterfactual({
        ...counterfactual, roundIndex, alternativeDecision: { ...decision, batteryMode },
      });
      if (hypothetical && hypothetical.scorecard.outcome !== "incomplete") {
        const alternative = hypothetical.scorecard;
        explanation.push(`Alternativa hipotética (provisional): en la ronda ${roundIndex + 1}, batería en ${batteryMode === "charge" ? "carga" : "automático"}. Energía final real ${number(counterfactual.snapshot.physical.batteryEnergyKWh)} kWh frente a ${number(hypothetical.batteryEnergyKWh)} kWh hipotéticos; cobertura crítica real ${percent(metrics.criticalCoverage)} frente a ${percent(alternative.metrics.criticalCoverage)} y total real ${percent(metrics.totalCoverage)} frente a ${percent(alternative.metrics.totalCoverage)}. Resultado hipotético: ${alternative.outcome === "victory" ? "victoria" : "derrota"}. No altera la partida registrada.`);
      }
    }
  }
  return {
    status: scorecard.outcome,
    headline: scorecard.outcome === "victory"
      ? "Objetivos de la misión alcanzados (resultado provisional, modelos no validados)."
      : "Objetivos de la misión no alcanzados (resultado provisional, modelos no validados).",
    sequence,
    criteria,
    reasons: [...new Set(scorecard.reasons.map(({ code }) => REASON_TEXT[code] ?? `Motivo técnico: ${code}.`))],
    explanation,
  };
}
