import { BATTERY_MODE_COPY, describeBatteryMode } from "./batteryModeCopy";
import type { BatteryModeId } from "./batteryModeCopy";
import { createPhysicalHostBridge } from "../application/round-session/createPhysicalHostBridge";
import type {
  PhysicalHostBridge,
  PhysicalHostBridgeResponse,
  PhysicalHostBridgeSnapshot,
} from "../application/round-session/createPhysicalHostBridge";
import type { HostAdapterSnapshot } from "../infrastructure/host-adapter/hostAdapter.mjs";
import { deriveBoardIndicators } from "./createGameDashboardViewModel";
import type { MissionEvaluationTargets, RoundRevealTargets } from "./renderRoundPresentation";
import type { BoardIndicators } from "./createGameDashboardViewModel";
import { physicalHostPolicy, physicalScenario } from "./physicalScenario";
import { mountPhysicalDifficulty, renderPhysicalSimulation } from "./renderPhysicalSimulation";
import type { DeviceChannel } from "./renderPhysicalSimulation";
export type { DeviceChannel } from "./renderPhysicalSimulation";
import type { GameDashboardTargets } from "./renderGameDashboard";
import type { PhysicalDecision } from "../application/round-session/createPhysicalRoundSession";
import { defaultCityRules } from "../application/city/cityRules";
import { mountCityGame } from "./mountCityGame";
import { chooseSeed } from "./gameSeed";
import { collectRoundCardsTargets } from "./renderRoundCards";
import { collectChallengeTargets } from "./renderChallenge";
import { mountRoundTiming } from "./mountRoundTiming";
import { collectCityPanelTargets } from "./renderCityPanel";
import { collectGridSceneTargets } from "./renderGridScene";
import type { RoundTimingTargets } from "./renderRoundTiming";

export type PrimaryGame = Readonly<{
  ingestDevice: (snapshot: HostAdapterSnapshot, receivedAtMs: number, channel: DeviceChannel) => void;
  disconnectDevice: (snapshot: HostAdapterSnapshot) => void;
  beginDeviceSession: () => void;
  indicators: () => BoardIndicators;
  reset: () => void;
}>;

/** One primary six-round session: device inputs drive it when accepted; the form is the manual fallback. */
export function mountPhysicalSimulation(root: HTMLElement): PrimaryGame {
  const form = root.querySelector<HTMLFormElement>("#physical-form");
  const difficultySelect = root.querySelector<HTMLSelectElement>("#physical-difficulty");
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
  if (!form || !difficultySelect || !hydro || !battery || !progress || !source || !error || !batteryError || !formError || !batteryHelp || !instruction || !confirm || !reset || !empty || !history || !result) {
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
    nextCondition: root.querySelector<HTMLElement>("#round-reveal-next-condition"),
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
  const timingElements = {
    container: root.querySelector<HTMLElement>("#round-clock"),
    time: root.querySelector<HTMLElement>("#round-clock-time"),
    bar: root.querySelector<HTMLElement>("#round-clock-bar"),
    status: root.querySelector<HTMLElement>("#round-clock-status"),
    start: root.querySelector<HTMLButtonElement>("#round-start"),
    next: root.querySelector<HTMLButtonElement>("#round-next"),
    projection: root.querySelector<HTMLElement>("#round-projection"),
    projectionLabel: root.querySelector<HTMLElement>("#round-projection-label"),
    projectionSummary: root.querySelector<HTMLElement>("#round-projection-summary"),
    projectionValues: root.querySelector<HTMLElement>("#round-projection-values"),
  };
  if ([dashboard, reveal, evaluation, timingElements].some((targets) => Object.values(targets).some((target) => target === null))) {
    throw new Error("Missing game dashboard targets.");
  }
  const dashboardTargets = dashboard as GameDashboardTargets;
  const revealTargets = reveal as RoundRevealTargets;
  const evaluationTargets = evaluation as MissionEvaluationTargets;
  const timingTargets = timingElements as RoundTimingTargets;
  const sceneTargets = collectGridSceneTargets(root);
  if (sceneTargets === null) throw new Error("Missing game dashboard targets.");
  const cityTargets = collectCityPanelTargets(root);
  if (cityTargets === null) throw new Error("Missing game dashboard targets.");
  const created = createPhysicalHostBridge({ session: physicalScenario, policy: physicalHostPolicy });
  if (!created.ok) throw new Error(`Physical game policy failed (${created.reason}).`);
  let bridge: PhysicalHostBridge = created.bridge;
  const channels = new Map<number, DeviceChannel>();
  let lastHost: HostAdapterSnapshot | null = null;
  let lastChannel: DeviceChannel = "pasted-lines";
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
  const modesGroup = root.querySelector<HTMLElement>("#battery-modes");
  const modeButtons = typeof modesGroup?.querySelectorAll === "function" ? [...modesGroup.querySelectorAll<HTMLButtonElement>(".battery-mode")] : [];
  const updateBatteryHelp = (): void => {
    const mode = (["idle", "auto", "reserve", "discharge"] as const).find((value) => value === battery.value);
    batteryHelp.textContent = mode === undefined ? "Seleccionen un modo de batería." : `Ahora: ${describeBatteryMode(mode)}`;
    for (const button of modeButtons) button.setAttribute("aria-pressed", String(button.dataset.mode === battery.value));
  };
  for (const button of modeButtons) {
    button.addEventListener("click", () => {
      if (button.dataset.mode === undefined) return;
      battery.value = button.dataset.mode;
      battery.dispatchEvent(new Event("change"));
    });
  }
  const hydroValid = (): boolean => Number.isFinite(hydro.valueAsNumber) && hydro.valueAsNumber >= 0 && hydro.valueAsNumber <= 3 && hydro.validity.valid;
  const batteryMode = (): PhysicalDecision["batteryMode"] | null => (["idle", "auto", "reserve", "discharge"] as const).find((mode) => mode === battery.value) ?? null;
  const readManualDecision = (): PhysicalDecision | null => {
    const mode = batteryMode();
    return hydroValid() && mode !== null ? { requestedM3s: hydro.valueAsNumber, batteryMode: mode } : null;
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
    state.roundSources.forEach((origin, index) => { if (origin.kind === "device" && !channels.has(index)) channels.set(index, lastChannel); });
    renderPhysicalSimulation(
      { progress, source, instruction, confirm, hydro, battery, empty, history, dashboard: dashboardTargets, reveal: revealTargets, evaluation: evaluationTargets },
      { state, lastHost, scenario: difficulty.scenario(), channels, phase: timing.phase(), sourceMessage, cityOutcome: city.outcome() },
    );
    timing.render();
    city.render();
  };
  const difficulty = mountPhysicalDifficulty(difficultySelect, (scenario) => {
    const next = createPhysicalHostBridge({ session: scenario, policy: physicalHostPolicy });
    if (!next.ok) throw new Error(`Physical game policy failed (${next.reason}).`);
    bridge = next.bridge;
    city.reset();
    render(bridge.snapshot());
  });
  const cardTargets = collectRoundCardsTargets(root);
  const city = mountCityGame({
    targets: cityTargets, rules: defaultCityRules, scenario: () => difficulty.scenario(), bridge: () => bridge,
    phase: () => timing.phase(), elapsed: () => timing.elapsedFraction(), cards: cardTargets, seed: () => chooseSeed(typeof location === "undefined" ? "" : location.search, Date.now()), onChange: () => render(bridge.snapshot()),
  });
  const challengeTargets = collectChallengeTargets(root);
  const timing = mountRoundTiming({
    targets: timingTargets, scene: sceneTargets, bridge: () => bridge, scenario: () => difficulty.scenario(), readManualDecision,
    city, onState: () => render(bridge.snapshot()), onStart: () => difficulty.lock(),
    challenge: challengeTargets, seed: () => city.seed(),
  });
  const restart = (): void => {
    clearFormError();
    const response = bridge.reset();
    if (response.ok) {
      difficulty.unlock();
      city.reset();
      timing.controller.reset();
    }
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
    if (!hydroValid()) {
      showFieldError(hydro, error, "Introduce una consigna hidro válida entre 0 y 3 m³/s, en pasos de 0,1. La ronda no avanzó.");
      return;
    }
    clearField(hydro, error, "physical-hydro-help");
    const mode = batteryMode();
    if (mode === null) {
      showFieldError(battery, batteryError, "Selecciona un modo de batería válido. La ronda no avanzó.");
      return;
    }
    clearField(battery, batteryError, "physical-battery-help");
    const response = timing.controller.closeNow({ requestedM3s, batteryMode: mode });
    if (response === null) {
      showFormError("Inicien la ronda con «Iniciar ronda»: el reloj de 120 s guarda la decisión al llegar a cero.");
      return;
    }
    if (response.ok) difficulty.lock();
    render(response.state);
    if (!response.ok) {
      showFormError(response.reason === "DEVICE_CONNECTED"
        ? "El dispositivo conectado controla la partida; la ronda no avanzó."
        : `No se confirmó la ronda (${response.reason}). Corrige la decisión o reinicia; no se avanzó.`);
    }
  });
  hydro.addEventListener("input", () => {
    if (hydroValid()) clearField(hydro, error, "physical-hydro-help");
    timing.render();
  });
  battery.addEventListener("change", () => {
    updateBatteryHelp();
    if (batteryMode() !== null) clearField(battery, batteryError, "physical-battery-help");
    timing.render();
  });
  reset.addEventListener("click", restart);
  restart();

  return Object.freeze({
    ingestDevice(snapshot, receivedAtMs, channel) {
      difficulty.lock();
      const previousMode = lastHost?.values.batteryMode;
      const boardMode = snapshot.values.batteryMode;
      if (typeof boardMode === "string" && boardMode !== previousMode && boardMode in BATTERY_MODE_COPY) {
        // ECO-116: say what the board's battery button just did, in plain words.
        batteryHelp.textContent = `Botón de batería del tablero → ${describeBatteryMode(boardMode as BatteryModeId)}`;
      }
      lastHost = snapshot;
      lastChannel = channel;
      let response = bridge.ingest(snapshot, receivedAtMs);
      let notice: string | undefined;
      if (response.ok && response.reason === "INPUT_PENDING" && snapshot.values.confirm === true) {
        if (timing.canClose()) {
          response = bridge.confirm(receivedAtMs);
          timing.controller.settle(response);
        } else {
          notice = "El botón de confirmar solo cuenta con la ronda en curso: pulsen «Iniciar ronda».";
        }
      }
      timing.controller.update();
      render(bridge.snapshot(), notice ?? describeDeviceResponse(response, snapshot));
    },
    disconnectDevice(snapshot) {
      lastHost = snapshot;
      render(bridge.disconnect());
    },
    beginDeviceSession() {
      difficulty.lock();
      lastHost = null;
      render(bridge.beginDeviceSession());
    },
    indicators: () => deriveBoardIndicators(bridge.snapshot(), difficulty.scenario()),
    reset() {
      lastHost = null;
      restart();
    },
  });
}
