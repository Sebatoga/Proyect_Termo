import type { PhysicalRoundProjection } from "../application/round-session/createPhysicalHostBridge";
import type { RoundClockPauseReason, RoundClockPhase, RoundClockSnapshot } from "../application/round-session/createRoundClock";
import { roundObjectiveMet } from "../application/city/cityRisk";
import type { CityRules } from "../application/city/cityRules";

const TOLERANCE = 1e-9;
const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });
const percent = (fraction: number): string => `${number(fraction * 100)} %`;

export type RoundClockViewModel = Readonly<{
  phase: RoundClockPhase;
  timeText: string;
  remainingFraction: number;
  warning: boolean;
  /** Changes only on phase or warning transitions, so it can be a polite live region. */
  status: string;
  canStart: boolean;
  canClose: boolean;
  canAdvance: boolean;
}>;

/** exodus: the city rule ended the game before the sixth round. */
export function createRoundClockViewModel(clock: RoundClockSnapshot, ending: "exodus" | null = null): RoundClockViewModel {
  const seconds = Math.ceil(clock.remainingMs / 1000);
  const timeText = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const status = {
    ready: "Condición revelada: lean el reto y preparen sus decisiones. El reloj no corre hasta que inicien la ronda.",
    running: clock.warning
      ? "Últimos 15 segundos: al llegar a cero se guarda la decisión que tengan en ese momento."
      : "Ronda en curso: ajusten el tablero antes de que el tiempo llegue a cero.",
    paused: clock.pauseReason === "board-reading"
      ? "Ronda en pausa: falló la lectura del tablero. El tiempo no corre ni se penaliza; sigue al recibir una lectura válida."
      : "Ronda en pausa: corrijan la consigna hidro y el modo de batería. El tiempo no corre ni se penaliza.",
    review: "Ronda guardada. Revisen qué logró el grupo y por qué, y pulsen «Siguiente ronda» cuando estén listos.",
    completed: ending === "exodus"
      ? "Partida terminada antes de tiempo: dos rondas seguidas sin cumplir el objetivo energético vaciaron la ciudad."
      : "Las seis rondas están guardadas. Revisen la evaluación de la misión.",
  }[clock.phase];
  return {
    phase: clock.phase,
    timeText,
    remainingFraction: clock.remainingMs / clock.durationMs,
    warning: clock.warning,
    status,
    canStart: clock.phase === "ready",
    canClose: clock.phase === "running" || clock.phase === "paused",
    canAdvance: clock.phase === "review",
  };
}

export type ProjectionRow = Readonly<{ id: "critical" | "total" | "objective" | "surplus" | "reserve" | "flow" | "generation"; label: string; value: string; detail: string }>;
export type RoundProjectionViewModel = Readonly<{
  label: string;
  level: "none" | "normal" | "attention" | "critical";
  summary: string;
  rows: readonly ProjectionRow[];
}>;

const LABEL = "Proyección de esta ronda (aún no guardada): se recalcula con sus ajustes actuales.";
const NO_PROJECTION: Readonly<Record<RoundClockPauseReason, string>> = {
  "board-reading": "Sin lectura válida del tablero: no hay proyección y no se usan datos antiguos.",
  "manual-decision": "Decisión incompleta: corrijan la consigna hidro y el modo de batería para ver la proyección.",
};

export function createRoundProjectionViewModel(input: Readonly<{
  projection: PhysicalRoundProjection | null;
  /** Effective round (city plan, crisis and damage included), never the bare scenario round. */
  round: Readonly<{ criticalDemandKW: number; nonCriticalDemandKW: number }>;
  reason: RoundClockPauseReason | null;
  /** City game: the energy objective of the round and the surplus it would bank for construction. */
  city?: Readonly<{ objective: CityRules["objective"] }>;
}>): RoundProjectionViewModel {
  const { projection, round, reason, city } = input;
  if (projection === null) {
    return { label: LABEL, level: "none", summary: NO_PROJECTION[reason ?? "manual-decision"], rows: [] };
  }
  const { decision, generation, dispatch } = projection.record;
  const criticalDemand = round.criticalDemandKW;
  const totalDemand = criticalDemand + round.nonCriticalDemandKW;
  const servedKW = dispatch.criticalServedKW + dispatch.nonCriticalServedKW;
  const { turbineM3s, bypassM3s, powerKW: hydroKW } = generation.hydro;
  const limited = decision.requestedM3s > turbineM3s + TOLERANCE;
  const [level, summary] = dispatch.criticalUnservedKW > TOLERANCE
    ? ["critical", "■ Con estos ajustes quedaría carga crítica sin servicio."] as const
    : dispatch.nonCriticalUnservedKW > TOLERANCE
      ? ["attention", "▲ Se atendería la carga crítica, pero quedaría carga no crítica sin servicio."] as const
      : ["normal", "● Con estos ajustes se atenderían las cargas críticas y no críticas."] as const;
  const batteryDetail = dispatch.chargeKW > 0
    ? `La batería cargaría ${number(dispatch.chargeKW)} kW.`
    : dispatch.dischargeKW > 0 ? `La batería aportaría ${number(dispatch.dischargeKW)} kW.` : "La batería no cambiaría.";
  return {
    label: LABEL,
    level,
    summary,
    rows: [
      { id: "critical", label: "Cobertura crítica", value: percent(dispatch.criticalServedKW / criticalDemand), detail: `${number(dispatch.criticalServedKW)} de ${number(criticalDemand)} kW críticos.` },
      { id: "total", label: "Cobertura total de la ronda", value: percent(servedKW / totalDemand), detail: `${number(servedKW)} de ${number(totalDemand)} kW; lo recortado cuenta como no atendido.` },
      ...(city === undefined ? [] : cityRows(projection, criticalDemand, totalDemand, city.objective)),
      { id: "reserve", label: "Reserva de batería", value: `${number(dispatch.energyKWh)} kWh (${percent(dispatch.soc)})`, detail: batteryDetail },
      { id: "flow", label: "Caudal", value: `Turbina ${number(turbineM3s)} · cauce ${number(bypassM3s)} m³/s`, detail: `Pedido ${number(decision.requestedM3s)} m³/s → aceptado ${number(turbineM3s)} m³/s${limited ? " (límite ecológico)" : ""}.` },
      { id: "generation", label: "Generación", value: `${number(hydroKW + generation.pv.powerKW)} kW`, detail: `Hidro ${number(hydroKW)} kW + solar ${number(generation.pv.powerKW)} kW.` },
    ],
  };
}

function cityRows(
  projection: PhysicalRoundProjection,
  criticalDemandKW: number,
  totalDemandKW: number,
  objective: CityRules["objective"],
): ProjectionRow[] {
  const { dispatch, startSimulatedS, endSimulatedS } = projection.record;
  const servedKW = dispatch.criticalServedKW + dispatch.nonCriticalServedKW;
  const met = roundObjectiveMet({ criticalServedKW: dispatch.criticalServedKW, criticalDemandKW, totalServedKW: servedKW, totalDemandKW }, { objective });
  const surplusKWh = Math.max(0, dispatch.curtailmentKW) * ((endSimulatedS - startSimulatedS) / 3600);
  return [
    {
      id: "objective", label: "Objetivo energético de la ronda", value: met ? "✓ Se cumpliría" : "✗ No se cumpliría",
      detail: `Pide cobertura crítica ≥ ${percent(objective.criticalCoverage)} y total ≥ ${percent(objective.totalCoverage)}; si falla, parte de la población se va.`,
    },
    {
      id: "surplus", label: "Excedente para construir", value: `${number(surplusKWh)} kWh`,
      detail: "Energía que sobraría sin atenderse ni guardarse en la batería.",
    },
  ];
}
