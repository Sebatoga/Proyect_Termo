import { createPhysicalHostBridge } from "../application/round-session/createPhysicalHostBridge";
import type {
  PhysicalHostBridge,
  PhysicalHostBridgeResponse,
  PhysicalHostBridgeSnapshot,
} from "../application/round-session/createPhysicalHostBridge";
import type { HostAdapterSnapshot } from "../infrastructure/host-adapter/hostAdapter.mjs";
import { createGameDashboardViewModel, deriveBoardIndicators } from "./createGameDashboardViewModel";
import { createMissionEvaluationViewModel, createRoundRevealViewModel } from "./createRoundPresentationViewModel";
import { renderMissionEvaluation, renderRoundReveal } from "./renderRoundPresentation";
import type { MissionEvaluationTargets, RoundRevealTargets } from "./renderRoundPresentation";
import type { BoardIndicators } from "./createGameDashboardViewModel";
import { physicalEvents, physicalHostPolicy, physicalScenario } from "./physicalScenario";
import { renderGameDashboard } from "./renderGameDashboard";
import type { GameDashboardTargets } from "./renderGameDashboard";

/** How device lines reached the console; pasted lines are a device simulation, not hardware. */
export type DeviceChannel = "serial" | "pasted-lines";

export type PrimaryGame = Readonly<{
  ingestDevice: (snapshot: HostAdapterSnapshot, receivedAtMs: number, channel: DeviceChannel) => void;
  disconnectDevice: (snapshot: HostAdapterSnapshot) => void;
  beginDeviceSession: () => void;
  indicators: () => BoardIndicators;
  reset: () => void;
}>;

const CHANNEL_LABELS: Readonly<Record<DeviceChannel, string>> = {
  serial: "Web Serial (sin prueba de banco ni calibración validada)",
  "pasted-lines": "líneas JSON pegadas (simulación de dispositivo)",
};

/** One primary six-round session: device inputs drive it when accepted; the form is the manual fallback. */
export function mountPhysicalSimulation(root: HTMLElement): PrimaryGame {
  const form = root.querySelector<HTMLFormElement>("#physical-form");
  const hydro = root.querySelector<HTMLInputElement>("#physical-hydro");
  const battery = root.querySelector<HTMLSelectElement>("#physical-battery");
  const progress = root.querySelector<HTMLElement>("#physical-progress");
  const source = root.querySelector<HTMLElement>("#physical-source");
  const error = root.querySelector<HTMLElement>("#physical-error");
  const batteryError = root.querySelector<HTMLElement>("#physical-battery-error");
  const formError = root.querySelector<HTMLElement>("#physical-form-error");
  const batteryHelp = root.querySelector<HTMLElement>("#physical-battery-help");
  const instruction = root.querySelector<HTMLElement>("#physical-instruction");
  const confirm = root.querySelector<HTMLButtonElement>("#physical-confirm");
  const reset = root.querySelector<HTMLButtonElement>("#physical-reset");
  const empty = root.querySelector<HTMLElement>("#physical-empty");
  const history = root.querySelector<HTMLOListElement>("#physical-history");
  const result = root.querySelector<HTMLElement>("#physical-result");
  if (!form || !hydro || !battery || !progress || !source || !error || !batteryError || !formError || !batteryHelp || !instruction || !confirm || !reset || !empty || !history || !result) {
    throw new Error("Missing physical simulation controls.");
  }
  const dashboard = {
    track: root.querySelector<HTMLOListElement>("#round-track"),
    live: root.querySelector<HTMLElement>("#live-readings"),
    liveSummary: root.querySelector<HTMLElement>("#live-summary"),
    liveValues: root.querySelector<HTMLElement>("#live-values"),
    flows: root.querySelector<HTMLElement>("#round-flows"),
    flowState: root.querySelector<HTMLElement>("#flow-state"),
    flowStrip: root.querySelector<HTMLOListElement>("#flow-strip"),
    flowCards: root.querySelector<HTMLElement>("#flow-cards"),
  };
  const reveal = {
    container: root.querySelector<HTMLElement>("#round-reveal"),
    step: root.querySelector<HTMLElement>("#round-reveal-step"),
    title: root.querySelector<HTMLElement>("#round-reveal-title"),
    question: root.querySelector<HTMLElement>("#round-reveal-question"),
    condition: root.querySelector<HTMLElement>("#round-reveal-condition"),
    data: root.querySelector<HTMLElement>("#round-reveal-data"),
    action: root.querySelector<HTMLElement>("#round-reveal-action"),
  };
  const evaluation = {
    container: root.querySelector<HTMLElement>("#mission-evaluation"),
    headline: result,
    sequence: root.querySelector<HTMLElement>("#mission-sequence"),
    criteria: root.querySelector<HTMLElement>("#mission-criteria"),
    reasons: root.querySelector<HTMLElement>("#mission-reasons"),
    explanation: root.querySelector<HTMLElement>("#mission-explanation"),
  };
  if ([dashboard, reveal, evaluation].some((targets) => Object.values(targets).some((target) => target === null))) {
    throw new Error("Missing game dashboard targets.");
  }
  const dashboardTargets = dashboard as GameDashboardTargets;
  const revealTargets = reveal as RoundRevealTargets;
  const evaluationTargets = evaluation as MissionEvaluationTargets;
  const created = createPhysicalHostBridge({ session: physicalScenario, policy: physicalHostPolicy });
  if (!created.ok) throw new Error(`Physical game policy failed (${created.reason}).`);
  const bridge: PhysicalHostBridge = created.bridge;
  const channels = new Map<number, DeviceChannel>();
  let lastHost: HostAdapterSnapshot | null = null;
  const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });
  const clearField = (field: HTMLInputElement | HTMLSelectElement, message: HTMLElement, help: string): void => {
    field.removeAttribute("aria-invalid");
    field.setAttribute("aria-describedby", help);
    message.textContent = ""; message.hidden = true;
  };
  const showFieldError = (field: HTMLInputElement | HTMLSelectElement, message: HTMLElement, text: string): void => {
    message.textContent = text;
    message.hidden = false;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", `${field === hydro ? "physical-hydro-help" : "physical-battery-help"} ${field === hydro ? "physical-error" : "physical-battery-error"}`);
    field.focus();
  };
  const showFormError = (text: string): void => { formError.textContent = text; formError.hidden = false; };
  const clearFormError = (): void => { formError.textContent = ""; formError.hidden = true; };
  const updateBatteryHelp = (): void => {
    switch (battery.value) {
      case "idle": batteryHelp.textContent = "No carga ni descarga."; break;
      case "auto": batteryHelp.textContent = "Carga con excedentes y descarga si falta energía."; break;
      case "reserve": batteryHelp.textContent = "Carga con excedentes, sin descargar."; break;
      case "discharge": batteryHelp.textContent = "Descarga si falta energía, sin cargar."; break;
      default: batteryHelp.textContent = "Seleccionen un modo de batería.";
    }
  };
  const describeDeviceResponse = (response: PhysicalHostBridgeResponse, snapshot: HostAdapterSnapshot): string | undefined => {
    if (response.ok || response.reason === "INPUT_DISCONNECTED") return undefined;
    if (snapshot.transport === "connected" && snapshot.inputStatus === "invalid" && snapshot.issue === null) {
      return "Tablero anunciado; esperando su primera entrada válida. La ronda no avanzó.";
    }
    if (response.reason === "CONFIRMATION_REQUIRED") return "Lectura del tablero recibida; pulsen el botón de confirmación para resolver la ronda.";
    return `Entrada del tablero rechazada (${response.reason}); la ronda no avanzó.`;
  };
  const render = (state: PhysicalHostBridgeSnapshot, sourceMessage?: string): void => {
    const physical = state.physical;
    const completed = physical.roundIndex === 6;
    const event = physicalEvents[physical.roundIndex];
    progress.textContent = completed ? "Se confirmaron las seis rondas." : `Ronda ${physical.roundIndex + 1} de 6 · ${event.label}.`;
    const model = createGameDashboardViewModel({ state, host: lastHost, policy: physicalHostPolicy, scenario: physicalScenario });
    renderGameDashboard(dashboardTargets, model);
    renderRoundReveal(revealTargets, createRoundRevealViewModel({ state, dashboard: model, events: physicalEvents }));
    renderMissionEvaluation(evaluationTargets, createMissionEvaluationViewModel({
      scorecard: physical.scorecard, mission: physicalScenario.mission, history: physical.history,
    }));
    source.dataset.mode = model.input.mode;
    source.textContent = sourceMessage ?? model.input.label;
    instruction.hidden = completed;
    confirm.disabled = completed || state.connected;
    hydro.disabled = completed || state.connected;
    battery.disabled = completed || state.connected;
    empty.hidden = physical.history.length > 0;
    history.replaceChildren(...physical.history.map((round, index) => {
      const item = document.createElement("li");
      const roundSource = state.roundSources[index];
      const roundEvent = physicalEvents[index];
      const device = roundSource?.kind === "device" ? roundSource : null;
      const channel = channels.get(index) ?? "pasted-lines";
      item.dataset.source = device ? channel : "manual";
      const nonCriticalDemandKW = physicalScenario.rounds[index].nonCriticalDemandKW;
      const mode = { idle: "inactiva", auto: "automático", charge: "carga", reserve: "reserva", discharge: "descarga" }[round.decision.batteryMode];
      const origin = device
        ? `Origen: ${CHANNEL_LABELS[channel]}, secuencia ${device.sequence}, calibración declarada «${device.calibrationVersion}».`
        : "Origen: decisión manual en la consola (respaldo).";
      item.textContent = `Ronda ${index + 1}, ${roundEvent.label}: consigna ${number(round.decision.requestedM3s)} m³/s (derivación ${number(round.generation.hydro.turbineM3s)} m³/s, bypass ${number(round.generation.hydro.bypassM3s)} m³/s), batería ${mode}. ${origin} Resultados provisionales: generación hidro ${number(round.generation.hydro.powerKW)} kW y solar ${number(round.generation.pv.powerKW)} kW; servicio crítico ${number(round.dispatch.criticalServedKW)} de ${number(physicalScenario.rounds[index].criticalDemandKW)} kW y no crítico ${number(round.dispatch.nonCriticalServedKW)} de ${number(nonCriticalDemandKW)} kW; SOC ${number(round.dispatch.soc * 100)} % (${number(round.dispatch.energyKWh)} kWh); célula ${number(round.generation.pv.nextCellC)} °C.`;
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
  };
  const restart = (): void => {
    clearFormError();
    const response = bridge.reset();
    channels.clear();
    form.reset();
    clearField(hydro, error, "physical-hydro-help");
    clearField(battery, batteryError, "physical-battery-help");
    updateBatteryHelp();
    render(response.state);
    if (!response.ok) showFormError(`No se pudo reiniciar la partida (${response.reason}).`);
  };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFormError();
    const requestedM3s = hydro.valueAsNumber;
    if (!Number.isFinite(requestedM3s) || requestedM3s < 0 || requestedM3s > 3 || !hydro.validity.valid) {
      showFieldError(hydro, error, "Introduce una consigna hidro válida entre 0 y 3 m³/s, en pasos de 0,1. La ronda no avanzó.");
      return;
    }
    clearField(hydro, error, "physical-hydro-help");
    const mode = battery.value;
    if (mode !== "idle" && mode !== "auto" && mode !== "reserve" && mode !== "discharge") {
      showFieldError(battery, batteryError, "Selecciona un modo de batería válido. La ronda no avanzó.");
      return;
    }
    clearField(battery, batteryError, "physical-battery-help");
    const response = bridge.confirmManual({ requestedM3s, batteryMode: mode });
    render(response.state);
    if (!response.ok) {
      showFormError(response.reason === "DEVICE_CONNECTED"
        ? "El dispositivo conectado controla la partida; la ronda no avanzó."
        : `No se confirmó la ronda (${response.reason}). Corrige la decisión o reinicia; no se avanzó.`);
    }
  });
  hydro.addEventListener("input", () => {
    if (Number.isFinite(hydro.valueAsNumber) && hydro.valueAsNumber >= 0 && hydro.valueAsNumber <= 3 && hydro.validity.valid) clearField(hydro, error, "physical-hydro-help");
  });
  battery.addEventListener("change", () => {
    updateBatteryHelp();
    if (["idle", "auto", "reserve", "discharge"].includes(battery.value)) clearField(battery, batteryError, "physical-battery-help");
  });
  reset.addEventListener("click", restart);
  restart();

  return Object.freeze({
    ingestDevice(snapshot, receivedAtMs, channel) {
      lastHost = snapshot;
      let response = bridge.ingest(snapshot, receivedAtMs);
      if (response.ok && response.reason === "INPUT_PENDING" && snapshot.values.confirm === true) {
        response = bridge.confirm(receivedAtMs);
        if (response.ok) channels.set(response.state.physical.roundIndex - 1, channel);
      }
      render(response.state, describeDeviceResponse(response, snapshot));
    },
    disconnectDevice(snapshot) {
      lastHost = snapshot;
      render(bridge.disconnect());
    },
    beginDeviceSession() {
      lastHost = null;
      render(bridge.beginDeviceSession());
    },
    indicators: () => deriveBoardIndicators(bridge.snapshot(), physicalScenario),
    reset() {
      lastHost = null;
      restart();
    },
  });
}
