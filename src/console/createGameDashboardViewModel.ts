import { BATTERY_MODE_COPY, nextBoardBatteryMode } from "./batteryModeCopy";
import { effectiveRoundAt } from "../application/round-session/effectiveRound";
import type { PhysicalHostBridgeSnapshot } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import { interpretHostValues } from "../application/round-session/physicalHostPolicy";
import type { PhysicalHostPolicy } from "../application/round-session/physicalHostPolicy";
import type { HostAdapterSnapshot } from "../infrastructure/host-adapter/hostAdapter.mjs";

export type DashboardLevel = "normal" | "attention" | "critical";
export type RoundStep = Readonly<{ status: "done" | "current" | "pending"; source: "manual" | "device" | null; label: string }>;
export type InputMode = "manual" | "device" | "device-lost";
export type LiveStatus = "none" | "awaiting" | "valid" | "invalid" | "out-of-range" | "disconnected";
export type LiveRow = Readonly<{ id: "light" | "temperature" | "hydro" | "battery" | "priority"; label: string; value: string; detail: string }>;
export type Meter = Readonly<{ label: string; fill: number; text: string }>;
export type FlowCard = Readonly<{
  id: "pv" | "hydro" | "battery" | "loads";
  title: string;
  value: string;
  details: readonly string[];
  meters: readonly Meter[];
  flags: readonly "eco-limited"[];
}>;
export type FlowStage = Readonly<{ id: "sources" | "bus" | "loads"; label: string; value: string; detail: string }>;
export type GameDashboardViewModel = Readonly<{
  steps: readonly RoundStep[];
  input: Readonly<{ mode: InputMode; label: string }>;
  live: Readonly<{
    status: LiveStatus;
    summary: string;
    lightFill: number | null;
    irradianceWm2: number | null;
    requestedM3s: number | null;
    rows: readonly LiveRow[];
  }>;
  flows: Readonly<{ level: DashboardLevel | "none"; label: string; key: string; stages: readonly FlowStage[]; cards: readonly FlowCard[] }>;
}>;

const TOLERANCE = 1e-9;
const BATTERY_LABELS = { idle: "Apagada", auto: "Automático", charge: "Cargar", reserve: "Solo cargar", discharge: "Solo entregar" } as const;
const PRIORITY_LABELS = { critical: "Solo críticas", balanced: "Equilibrada", comfort: "Confort" } as const;

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });
const percent = (fraction: number): string => number(fraction * 100);
const ratio = (part: number, whole: number): number => (whole > 0 ? Math.min(1, Math.max(0, part / whole)) : 0);

function describeInput(state: PhysicalHostBridgeSnapshot): GameDashboardViewModel["input"] {
  if (state.connected) {
    return { mode: "device", label: "Entrada activa: tablero conectado. El formulario manual queda bloqueado; confirmen con el control físico." };
  }
  if (state.acceptedSequence !== null) {
    return { mode: "device-lost", label: "Tablero desconectado. Pueden continuar con decisiones manuales o reconectarlo; la partida se conserva." };
  }
  return { mode: "manual", label: "Entrada activa: decisiones manuales en la consola. Si el tablero envía una entrada aceptada, pasa a controlar las rondas." };
}

function describeLive(host: HostAdapterSnapshot | null, policy: PhysicalHostPolicy): GameDashboardViewModel["live"] {
  const empty = { lightFill: null, irradianceWm2: null, requestedM3s: null, rows: [] };
  if (host === null) return { status: "none", summary: "Sin tablero: no se reciben lecturas físicas.", ...empty };
  if (host.transport === "disconnected" || host.inputStatus === "disconnected") {
    return { status: "disconnected", summary: "Tablero desconectado o con un sensor desconectado; no se usa ninguna lectura.", ...empty };
  }
  if (host.inputStatus === "invalid") {
    return host.issue === null
      ? { status: "awaiting", summary: "Tablero anunciado; esperando su primera lectura completa.", ...empty }
      : { status: "invalid", summary: `Lectura rechazada (${host.issue.code}); no se usa hasta recibir una válida.`, ...empty };
  }
  const reading = interpretHostValues(policy, host.values);
  const { lightProxy, hydroSetpoint } = host.values;
  if (reading === null || lightProxy === null || hydroSetpoint === null) {
    return { status: "out-of-range", summary: "Lectura válida pero fuera de los rangos de la política de juego; no resolverá la ronda.", ...empty };
  }
  return {
    status: "valid",
    summary: `Lectura válida, calibración declarada «${host.calibrationVersion ?? ""}». Valores provisionales de gameplay.`,
    lightFill: ratio(lightProxy - policy.lightProxyRange.minimum, policy.lightProxyRange.maximum - policy.lightProxyRange.minimum),
    irradianceWm2: reading.irradianceWm2,
    requestedM3s: reading.requestedM3s,
    rows: [
      { id: "light", label: "Luz (proxy de juego)", value: `${percent(lightProxy)} %`, detail: `Escenario de ${number(reading.irradianceWm2)} W/m²; no es una medición de irradiancia.` },
      { id: "temperature", label: "Temperatura del aire", value: `${number(reading.airC)} °C`, detail: "Afecta la temperatura y el rendimiento de la célula solar." },
      { id: "hydro", label: "Consigna hidro", value: `${number(reading.requestedM3s)} m³/s`, detail: `${percent(hydroSetpoint)} % del máximo de ${number(policy.maximumRequestedFlowM3s)} m³/s.` },
      { id: "battery", label: "Modo de batería", value: `${BATTERY_MODE_COPY[reading.batteryMode].icon} ${BATTERY_LABELS[reading.batteryMode]}`, detail: `${BATTERY_MODE_COPY[reading.batteryMode].does} Al pulsar el botón de batería del tablero pasa a «${BATTERY_LABELS[nextBoardBatteryMode(reading.batteryMode)]}».` },
      { id: "priority", label: "Prioridad de cargas", value: PRIORITY_LABELS[reading.loadPriority], detail: `Se atiende hasta el ${percent(reading.nonCriticalFraction)} % de la demanda no crítica; lo recortado cuenta como no atendido.` },
    ],
  };
}

function describeFlows(state: PhysicalHostBridgeSnapshot, scenario: PhysicalSessionOptions): GameDashboardViewModel["flows"] {
  const index = state.physical.history.length - 1;
  const round = state.physical.history[index];
  const scenarioRound = effectiveRoundAt(scenario, state, index);
  if (round === undefined || scenarioRound === undefined) {
    return { level: "none", label: "Todavía no hay rondas confirmadas.", key: "none", stages: [], cards: [] };
  }
  const source = state.roundSources[index];
  const conditions = source?.kind === "device" ? source.conditions : null;
  const irradianceWm2 = conditions?.irradianceWm2 ?? scenarioRound.pv.irradianceWm2;
  const nonCriticalDemandKW = scenarioRound.nonCriticalDemandKW;
  const serviceFraction = conditions?.nonCriticalServiceFraction ?? 1;
  const { hydro, pv } = round.generation;
  const dispatch = round.dispatch;
  const { riverM3s, ecologicalMinimumM3s } = scenarioRound.hydro;
  const ecoLimited = round.decision.requestedM3s > hydro.turbineM3s + TOLERANCE
    && hydro.turbineM3s >= riverM3s - ecologicalMinimumM3s - TOLERANCE;
  const level: DashboardLevel = dispatch.criticalUnservedKW > TOLERANCE
    ? "critical"
    : dispatch.nonCriticalUnservedKW > TOLERANCE ? "attention" : "normal";
  const label = level === "critical"
    ? `Crítico: ${number(dispatch.criticalUnservedKW)} kW de carga crítica sin servicio.`
    : level === "attention"
      ? `Atención: cargas críticas cubiertas; ${number(dispatch.nonCriticalUnservedKW)} kW no críticos sin servicio.`
      : "Normal: se atienden las cargas críticas y no críticas.";
  const batteryFlow = dispatch.chargeKW > TOLERANCE
    ? `Cargando ${number(dispatch.chargeKW)} kW con excedente.`
    : dispatch.dischargeKW > TOLERANCE ? `Descargando ${number(dispatch.dischargeKW)} kW para cubrir déficit.` : "Sin carga ni descarga.";
  const servedKW = dispatch.criticalServedKW + dispatch.nonCriticalServedKW;
  const demandKW = scenarioRound.criticalDemandKW + nonCriticalDemandKW;
  const generationKW = hydro.powerKW + pv.powerKW;
  return {
    level,
    label: `Ronda ${index + 1}. ${label}`,
    key: `round-${index + 1}`,
    stages: [
      {
        id: "sources", label: "Fuentes", value: `${number(generationKW)} kW`,
        detail: `Hidro ${number(hydro.powerKW)} kW + solar ${number(pv.powerKW)} kW. Consigna solicitada ${number(round.decision.requestedM3s)} m³/s → aceptada ${number(hydro.turbineM3s)} m³/s${ecoLimited ? " (límite ecológico)" : ""}.`,
      },
      { id: "bus", label: "Batería y bus", value: `${percent(dispatch.soc)} % SOC`, detail: batteryFlow },
      {
        id: "loads", label: "Cargas", value: `${number(servedKW)} de ${number(demandKW)} kW`,
        detail: `Crítica ${number(dispatch.criticalServedKW)} de ${number(scenarioRound.criticalDemandKW)} kW; no crítica ${number(dispatch.nonCriticalServedKW)} de ${number(nonCriticalDemandKW)} kW.`,
      },
    ],
    cards: [
      {
        id: "pv", title: "Solar (PV)", value: `${number(pv.powerKW)} kW`, flags: [], meters: [],
        details: [`Irradiancia de escenario ${number(irradianceWm2)} W/m².`, `Célula a ${number(pv.nextCellC)} °C al terminar la ronda.`],
      },
      {
        id: "hydro", title: "Hidro (río)", value: `${number(hydro.powerKW)} kW`,
        flags: ecoLimited ? ["eco-limited"] : [],
        meters: [{ label: "Turbina / río", fill: ratio(hydro.turbineM3s, riverM3s), text: `${number(hydro.turbineM3s)} de ${number(riverM3s)} m³/s` }],
        details: [
          `Turbina ${number(hydro.turbineM3s)} m³/s; bypass ${number(hydro.bypassM3s)} m³/s (mínimo ecológico ${number(ecologicalMinimumM3s)} m³/s).`,
          ...(ecoLimited ? [`Se pidieron ${number(round.decision.requestedM3s)} m³/s; la turbina se limitó para respetar el caudal ecológico.`] : []),
        ],
      },
      {
        id: "battery", title: "Batería", value: `${percent(dispatch.soc)} % SOC`, flags: [],
        meters: [{ label: "Carga", fill: ratio(dispatch.soc, 1), text: `${number(dispatch.energyKWh)} de ${number(scenario.battery.capacityKWh)} kWh` }],
        details: [`Modo: ${BATTERY_LABELS[round.decision.batteryMode].toLowerCase()}. ${batteryFlow}`],
      },
      {
        id: "loads", title: "Cargas de la ciudad", value: `${number(servedKW)} de ${number(demandKW)} kW`, flags: [],
        meters: [
          { label: "Crítica", fill: ratio(dispatch.criticalServedKW, scenarioRound.criticalDemandKW), text: `${number(dispatch.criticalServedKW)} de ${number(scenarioRound.criticalDemandKW)} kW` },
          { label: "No crítica", fill: ratio(dispatch.nonCriticalServedKW, nonCriticalDemandKW), text: `${number(dispatch.nonCriticalServedKW)} de ${number(nonCriticalDemandKW)} kW` },
        ],
        details: [
          `Generación renovable ${number(hydro.powerKW + pv.powerKW)} kW.`,
          ...(serviceFraction < 1 ? [`Prioridad: se recortó al ${percent(serviceFraction)} % la carga no crítica; lo recortado cuenta como no atendido.`] : []),
        ],
      },
    ],
  };
}

export type BoardIndicators = Readonly<{ supply: boolean; reserveAlert: boolean }>;

/** Board LEDs from game state: supply = last round served all critical load; alert = unserved critical load or battery below its starting reserve. */
export function deriveBoardIndicators(state: PhysicalHostBridgeSnapshot, scenario: PhysicalSessionOptions): BoardIndicators {
  const last = state.physical.history.at(-1);
  if (last === undefined) return { supply: false, reserveAlert: false };
  const criticalUnserved = last.dispatch.criticalUnservedKW > TOLERANCE;
  return {
    supply: !criticalUnserved,
    reserveAlert: criticalUnserved || state.physical.batteryEnergyKWh < scenario.battery.energyKWh - TOLERANCE,
  };
}

export function createGameDashboardViewModel(input: Readonly<{
  state: PhysicalHostBridgeSnapshot;
  host: HostAdapterSnapshot | null;
  policy: PhysicalHostPolicy;
  scenario: PhysicalSessionOptions;
}>): GameDashboardViewModel {
  const { state, host, policy, scenario } = input;
  const roundIndex = state.physical.roundIndex;
  const steps = scenario.rounds.map((_, index): RoundStep => {
    const source = state.roundSources[index]?.kind ?? null;
    const status = index < roundIndex ? "done" : index === roundIndex ? "current" : "pending";
    const detail = status === "done" ? (source === "device" ? "resuelta con el tablero" : "resuelta a mano") : status === "current" ? "en curso" : "pendiente";
    return { status, source, label: `Ronda ${index + 1}, ${detail}` };
  });
  return { steps, input: describeInput(state), live: describeLive(host, policy), flows: describeFlows(state, scenario) };
}
