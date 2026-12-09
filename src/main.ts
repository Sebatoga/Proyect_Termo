import Phaser from "phaser";

import { createSimulatedRoundSession } from "./application/round-session/createSimulatedRoundSession";
import { ConsoleBootstrapScene } from "./ConsoleBootstrapScene";
import { createDeviceObservationViewModel } from "./console/createDeviceObservationViewModel";
import { mountDeviceSerialConnection } from "./console/deviceSerialConnection";
import { createRoundConsoleViewModel } from "./console/createRoundConsoleViewModel";
import { focusNextSimulatedAction } from "./console/focusNextSimulatedAction";
import { mountPhysicalSimulation } from "./console/physicalSimulation";
import { renderDeviceObservation } from "./console/renderDeviceObservation";
import { renderProvisionalRoundGuide } from "./console/renderProvisionalRoundGuide";
import { renderRoundConsoleStatus } from "./console/renderRoundConsoleStatus";
import { renderSessionNotice } from "./console/renderSessionNotice";
import { renderSimulatedObservation } from "./console/renderSimulatedObservation";
import { createGameConfig } from "./createGameConfig";
import { createHostAdapter } from "./infrastructure/host-adapter/hostAdapter.mjs";
import "./theme.css";
import "./styles.css";
import "./console/diagnostics.css";
import "./console/physicalSimulation.css";
import "./console/gameDashboard.css";
import "./console/gameTheme.css";
import { mountGameManual } from "./console/gameManual";
import { createRetroMusicPlayer, mountRetroMusic } from "./console/retroMusic";

const physicalRoot = document.querySelector<HTMLElement>("#physical-simulation");
if (physicalRoot === null) throw new Error("Missing physical simulation section.");
const primaryGame = mountPhysicalSimulation(physicalRoot);
const openManual = document.querySelector<HTMLButtonElement>("#open-game-manual");
const manualDialog = document.querySelector<HTMLDialogElement>("#game-manual");
const closeManual = document.querySelector<HTMLButtonElement>("#close-game-manual");
if (openManual === null || manualDialog === null || closeManual === null) throw new Error("Missing game manual controls.");
mountGameManual({ open: openManual, dialog: manualDialog, close: closeManual });
const musicToggle = document.querySelector<HTMLButtonElement>("#music-toggle");
if (musicToggle === null) throw new Error("Missing music toggle.");
mountRetroMusic({
  toggle: musicToggle,
  player: createRetroMusicPlayer(() => new AudioContext()),
  gestures: document,
});

const statusTarget = document.querySelector<HTMLElement>("#console-status");
if (statusTarget === null) throw new Error("Missing console status target.");
const roundGuideContainer = document.querySelector<HTMLElement>("#round-scenario");
const roundGuideTitle = document.querySelector<HTMLElement>("#round-guide-title");
const roundGuideQuestion = document.querySelector<HTMLElement>("#round-guide-question");
if (roundGuideContainer === null || roundGuideTitle === null || roundGuideQuestion === null) {
  throw new Error("Missing provisional round guide targets.");
}
const noticeContainer = document.querySelector<HTMLElement>("#session-notice");
const noticeLabel = document.querySelector<HTMLElement>("#session-notice-label");
const noticeTitle = document.querySelector<HTMLElement>("#session-notice-title");
const noticeMessage = document.querySelector<HTMLElement>("#session-notice-message");
if (noticeContainer === null || noticeLabel === null || noticeTitle === null || noticeMessage === null) {
  throw new Error("Missing session notice targets.");
}
const loadInputButton = document.querySelector<HTMLButtonElement>("#load-simulated-input");
const confirmButton = document.querySelector<HTMLButtonElement>("#confirm-simulated-round");
const resetButton = document.querySelector<HTMLButtonElement>("#reset-simulated-session");
const diagnosticButton = document.querySelector<HTMLButtonElement>("#run-malformed-input-diagnostic");
if (loadInputButton === null || confirmButton === null || resetButton === null || diagnosticButton === null) {
  throw new Error("Missing simulated controls.");
}
const announcement = document.querySelector<HTMLElement>("#observation-announcement");
const acceptedSummary = document.querySelector<HTMLElement>("#accepted-input-summary");
const acceptedValues = document.querySelector<HTMLElement>("#accepted-input-values");
const traceList = document.querySelector<HTMLOListElement>("#simulated-trace");
if (announcement === null || acceptedSummary === null || acceptedValues === null || traceList === null) {
  throw new Error("Missing simulated observation targets.");
}
const deviceLines = document.querySelector<HTMLTextAreaElement>("#device-lines");
const processDeviceButton = document.querySelector<HTMLButtonElement>("#process-device-lines");
const disconnectDeviceButton = document.querySelector<HTMLButtonElement>("#disconnect-device");
const resetDeviceButton = document.querySelector<HTMLButtonElement>("#reset-device-reading");
const deviceStatus = document.querySelector<HTMLElement>("#device-status");
const deviceSummary = document.querySelector<HTMLElement>("#device-summary");
const deviceIssue = document.querySelector<HTMLElement>("#device-issue");
const deviceValues = document.querySelector<HTMLElement>("#device-values");
const deviceAnnouncement = document.querySelector<HTMLElement>("#device-announcement");
if (deviceLines === null || processDeviceButton === null || disconnectDeviceButton === null
  || resetDeviceButton === null || deviceStatus === null || deviceSummary === null
  || deviceIssue === null || deviceValues === null || deviceAnnouncement === null) {
  throw new Error("Missing device observation targets.");
}

const session = createSimulatedRoundSession();
const actionTargets = Object.freeze({
  load: loadInputButton,
  confirm: confirmButton,
  reset: resetButton,
});
const renderSession = (): void => {
  const snapshot = session.snapshot();
  const viewModel = createRoundConsoleViewModel(snapshot);
  renderRoundConsoleStatus(statusTarget, viewModel);
  renderProvisionalRoundGuide({
    container: roundGuideContainer,
    title: roundGuideTitle,
    question: roundGuideQuestion,
  }, viewModel);
  renderSessionNotice({
    container: noticeContainer,
    label: noticeLabel,
    title: noticeTitle,
    message: noticeMessage,
  }, viewModel);
  renderSimulatedObservation(
    { announcement, acceptedSummary, acceptedValues, traceList },
    session.observe(),
  );
  loadInputButton.disabled = snapshot.status !== "waiting-input";
  confirmButton.disabled = !snapshot.confirmationAllowed;
  resetButton.disabled = snapshot.status !== "completed";
  diagnosticButton.disabled = snapshot.status !== "waiting-input";
};

loadInputButton.addEventListener("click", () => {
  session.loadInput();
  renderSession();
  focusNextSimulatedAction(actionTargets);
});
confirmButton.addEventListener("click", () => {
  session.confirm();
  renderSession();
  focusNextSimulatedAction(actionTargets);
});
resetButton.addEventListener("click", () => {
  session.reset();
  renderSession();
  focusNextSimulatedAction(actionTargets);
});
diagnosticButton.addEventListener("click", () => {
  session.runMalformedInputDiagnostic();
  renderSession();
  focusNextSimulatedAction(actionTargets);
});
renderSession();

let deviceAdapter = createHostAdapter();
let processedDeviceLines = 0;
let pastedDeviceLines = false;
let serialActive = false;
let deviceSerial: ReturnType<typeof mountDeviceSerialConnection> | null = null;
const deviceTargets = Object.freeze({
  status: deviceStatus,
  summary: deviceSummary,
  issue: deviceIssue,
  values: deviceValues,
  announcement: deviceAnnouncement,
});
const renderDevice = (): void => {
  const snapshot = deviceAdapter.snapshot();
  renderDeviceObservation(
    deviceTargets,
    createDeviceObservationViewModel(snapshot, processedDeviceLines),
  );
  processDeviceButton.disabled = serialActive;
  deviceLines.disabled = serialActive;
  disconnectDeviceButton.disabled = serialActive || processedDeviceLines === 0 || snapshot.transport === "disconnected";
  resetDeviceButton.disabled = processedDeviceLines === 0;
  deviceSerial?.refreshControls();
};

const ingestDeviceLine = (line: string) => {
  const snapshot = deviceAdapter.ingest(line);
  processedDeviceLines += 1;
  primaryGame.ingestDevice(snapshot, performance.now(), serialActive ? "serial" : "pasted-lines");
  return snapshot;
};

processDeviceButton.addEventListener("click", () => {
  if (serialActive) return;
  const lines = deviceLines.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  for (const line of lines) ingestDeviceLine(line);
  if (lines.length > 0) pastedDeviceLines = true;
  renderDevice();
});
disconnectDeviceButton.addEventListener("click", () => {
  if (serialActive) return;
  deviceAdapter.disconnect();
  primaryGame.disconnectDevice(deviceAdapter.snapshot());
  renderDevice();
});
resetDeviceButton.addEventListener("click", () => {
  deviceAdapter = createHostAdapter();
  primaryGame.reset();
  processedDeviceLines = 0;
  pastedDeviceLines = false;
  deviceLines.value = "";
  deviceSerial?.invalidateInputs();
  renderDevice();
  if (!serialActive) deviceLines.focus();
});
renderDevice();

const connectSerialButton = document.querySelector<HTMLButtonElement>("#connect-serial");
const disconnectSerialButton = document.querySelector<HTMLButtonElement>("#disconnect-serial");
const serialConnectionStatus = document.querySelector<HTMLElement>("#serial-connection-status");
if (connectSerialButton === null || disconnectSerialButton === null || serialConnectionStatus === null) {
  throw new Error("Missing Web Serial controls.");
}
deviceSerial = mountDeviceSerialConnection({
  connectButton: connectSerialButton,
  disconnectButton: disconnectSerialButton,
  status: serialConnectionStatus,
}, navigator.serial ?? null, {
  canConnect: () => !pastedDeviceLines,
  sessionStarting() {
    deviceAdapter = createHostAdapter();
    processedDeviceLines = 0;
    primaryGame.beginDeviceSession();
    renderDevice();
  },
  boardIndicators: () => primaryGame.indicators(),
  ingestLine(line) {
    const snapshot = ingestDeviceLine(line);
    renderDevice();
    return snapshot;
  },
  disconnect() {
    deviceAdapter.disconnect();
    primaryGame.disconnectDevice(deviceAdapter.snapshot());
    renderDevice();
  },
  manualInputBlocked(blocked) {
    serialActive = blocked;
    renderDevice();
  },
});

const gameConfig: Phaser.Types.Core.GameConfig = createGameConfig({
  renderer: Phaser.AUTO,
  scaleMode: Phaser.Scale.FIT,
  autoCenter: Phaser.Scale.CENTER_BOTH,
  scene: ConsoleBootstrapScene,
});

new Phaser.Game(gameConfig);
