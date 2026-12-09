import type { RoundClockPhase } from "../application/round-session/createRoundClock";
import type { CityGameOutcome } from "../application/city/resolveCityGameOutcome";
import { effectiveRoundAt } from "../application/round-session/effectiveRound";
import type { PhysicalHostBridgeSnapshot } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import type { HostAdapterSnapshot } from "../infrastructure/host-adapter/hostAdapter.mjs";
import { createGameDashboardViewModel } from "./createGameDashboardViewModel";
import { createMissionEvaluationViewModel, createRoundRevealViewModel } from "./createRoundPresentationViewModel";
import { getPhysicalScenario, physicalEvents, physicalHostPolicy } from "./physicalScenario";
import type { PhysicalDifficulty } from "./physicalScenario";
import { renderGameDashboard } from "./renderGameDashboard";
import type { GameDashboardTargets } from "./renderGameDashboard";
import { renderMissionEvaluation, renderRoundReveal } from "./renderRoundPresentation";
import type { MissionEvaluationTargets, RoundRevealTargets } from "./renderRoundPresentation";

export type DeviceChannel = "serial" | "pasted-lines";

export type PhysicalSimulationTargets = Readonly<{
  progress: HTMLElement;
  source: HTMLElement;
  instruction: HTMLElement;
  confirm: HTMLButtonElement;
  hydro: HTMLInputElement;
  battery: HTMLSelectElement;
  empty: HTMLElement;
  history: HTMLOListElement;
  dashboard: GameDashboardTargets;
  reveal: RoundRevealTargets;
  evaluation: MissionEvaluationTargets;
}>;

export type PhysicalSimulationRenderContext = Readonly<{
  state: PhysicalHostBridgeSnapshot;
  lastHost: HostAdapterSnapshot | null;
  scenario: PhysicalSessionOptions;
  channels: ReadonlyMap<number, DeviceChannel>;
  phase: RoundClockPhase;
  sourceMessage?: string | undefined;
  /** Single final result of the city game (city exodus or mission scorecard). */
  cityOutcome?: CityGameOutcome | undefined;
}>;

const CHANNEL_LABELS: Readonly<Record<DeviceChannel, string>> = {
  serial: "Web Serial (sin prueba de banco ni calibración validada)",
  "pasted-lines": "líneas JSON pegadas (simulación de dispositivo)",
};

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });

export function mountPhysicalDifficulty(select: HTMLSelectElement, onChange: (scenario: PhysicalSessionOptions) => void) {
  let difficulty: PhysicalDifficulty = "normal";
  let locked = false;
  select.value = difficulty;
  select.addEventListener("change", () => {
    if (locked || (select.value !== "normal" && select.value !== "difficult")) {
      select.value = difficulty;
      return;
    }
    difficulty = select.value;
    onChange(getPhysicalScenario(difficulty));
  });
  return {
    scenario: () => getPhysicalScenario(difficulty),
    lock: () => { locked = true; select.disabled = true; },
    unlock: () => { locked = false; select.value = difficulty; select.disabled = false; },
  };
}

export function renderPhysicalSimulation(targets: PhysicalSimulationTargets, context: PhysicalSimulationRenderContext): void {
  const { state, lastHost, scenario, channels, phase, sourceMessage, cityOutcome } = context;
  const { progress, source, instruction, confirm, hydro, battery, empty, history } = targets;
  const physical = state.physical;
  const exodus = cityOutcome?.cause === "exodus";
  const completed = physical.roundIndex === 6 || exodus;
  const event = physicalEvents[physical.roundIndex];
  progress.textContent = exodus
    ? `Partida terminada en la ronda ${physical.history.length}: dos rondas seguidas sin cumplir el objetivo energético.`
    : completed ? "Se confirmaron las seis rondas." : `Ronda ${physical.roundIndex + 1} de 6 · ${event.label}.`;
  const model = createGameDashboardViewModel({ state, host: lastHost, policy: physicalHostPolicy, scenario });
  renderGameDashboard(targets.dashboard, model);
  renderRoundReveal(targets.reveal, createRoundRevealViewModel({ state, dashboard: model, events: physicalEvents, ended: exodus }));
  renderMissionEvaluation(targets.evaluation, createMissionEvaluationViewModel({
    scorecard: physical.scorecard, mission: scenario.mission, history: physical.history,
    counterfactual: { snapshot: state, scenario }, cityOutcome,
  }));
  source.dataset.mode = model.input.mode;
  source.textContent = sourceMessage ?? model.input.label;
  instruction.hidden = completed;
  const deciding = phase === "running" || phase === "paused";
  confirm.disabled = completed || state.connected || !deciding;
  hydro.disabled = completed || state.connected || phase === "review";
  battery.disabled = completed || state.connected || phase === "review";
  empty.hidden = physical.history.length > 0;
  history.replaceChildren(...physical.history.map((round, index) => {
    const item = document.createElement("li");
    const roundSource = state.roundSources[index];
    const roundEvent = physicalEvents[index];
    const device = roundSource?.kind === "device" ? roundSource : null;
    const channel = channels.get(index) ?? "pasted-lines";
    item.dataset.source = device ? channel : "manual";
    const played = effectiveRoundAt(scenario, state, index) ?? scenario.rounds[index];
    const nonCriticalDemandKW = played.nonCriticalDemandKW;
    const mode = { idle: "inactiva", auto: "automático", charge: "carga", reserve: "reserva", discharge: "descarga" }[round.decision.batteryMode];
    const origin = device
      ? `Origen: ${CHANNEL_LABELS[channel]}, secuencia ${device.sequence}, calibración declarada «${device.calibrationVersion}».`
      : "Origen: decisión manual en la consola (respaldo).";
    item.textContent = `Ronda ${index + 1}, ${roundEvent.label}: consigna ${number(round.decision.requestedM3s)} m³/s (derivación ${number(round.generation.hydro.turbineM3s)} m³/s, bypass ${number(round.generation.hydro.bypassM3s)} m³/s), batería ${mode}. ${origin} Resultados provisionales: generación hidro ${number(round.generation.hydro.powerKW)} kW y solar ${number(round.generation.pv.powerKW)} kW; servicio crítico ${number(round.dispatch.criticalServedKW)} de ${number(played.criticalDemandKW)} kW y no crítico ${number(round.dispatch.nonCriticalServedKW)} de ${number(nonCriticalDemandKW)} kW; SOC ${number(round.dispatch.soc * 100)} % (${number(round.dispatch.energyKWh)} kWh); célula ${number(round.generation.pv.nextCellC)} °C.`;
    const conditions = device
      ? `El dispositivo fijó las condiciones con la política provisional: aire ${number(device.conditions.airC)} °C, irradiancia de escenario ${number(device.conditions.irradianceWm2)} W/m² elegida por banda del proxy de luz (no es una medición) y atención de hasta el ${number(device.conditions.nonCriticalServiceFraction * 100)} % de la demanda no crítica según la prioridad (lo recortado cuenta como no atendido).`
      : roundEvent.explanation;
    const batteryEffect = round.dispatch.chargeKW > 0
      ? `La batería absorbió ${number(round.dispatch.chargeKW)} kW del excedente.`
      : round.dispatch.dischargeKW > 0
        ? `La batería aportó ${number(round.dispatch.dischargeKW)} kW para cubrir el déficit.`
        : "";
    const serviceEffect = round.dispatch.criticalUnservedKW > 0
      ? `Quedan ${number(round.dispatch.criticalUnservedKW)} kW de carga crítica sin servicio.`
      : round.dispatch.nonCriticalUnservedKW > 0
        ? `Se atienden las cargas críticas; quedan ${number(round.dispatch.nonCriticalUnservedKW)} kW no críticos sin servicio.`
        : "Se atienden las cargas críticas y no críticas.";
    item.textContent += ` Causa y efecto (modelo provisional): ${conditions} ${serviceEffect} ${batteryEffect}`;
    return item;
  }));
}
