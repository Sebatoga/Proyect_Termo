import type { HostAdapterSnapshot } from "../infrastructure/host-adapter/hostAdapter.mjs";
import { createPhysicalHostBridge } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalHostBridge, PhysicalHostBridgeResponse } from "../application/round-session/createPhysicalHostBridge";
import type { ScorecardResult } from "../application/scorecard/scorecard.mjs";
import { physicalHostPolicy, physicalScenario } from "./physicalScenario";

export type PhysicalHostSimulation = Readonly<{
  ingest: (snapshot: HostAdapterSnapshot, receivedAtMs: number) => void;
  disconnect: () => void;
  reset: () => void;
}>;

function assertNever(value: never): never {
  throw new Error(`Unexpected scorecard outcome: ${JSON.stringify(value)}`);
}

export function mountPhysicalHostSimulation(root: HTMLElement): PhysicalHostSimulation {
  const status = root.querySelector<HTMLElement>("#device-physical-status");
  const empty = root.querySelector<HTMLElement>("#device-physical-empty");
  const history = root.querySelector<HTMLOListElement>("#device-physical-history");
  if (!status || !empty || !history) throw new Error("Missing physical host simulation targets.");
  const created = createPhysicalHostBridge({ session: physicalScenario, policy: physicalHostPolicy });
  if (!created.ok) throw new Error(`Physical host policy failed (${created.reason}).`);
  const bridge: PhysicalHostBridge = created.bridge;
  const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });

  const render = (response?: PhysicalHostBridgeResponse): void => {
    const state = bridge.snapshot();
    empty.hidden = state.physical.history.length > 0;
    history.replaceChildren(...state.physical.history.map((round, index) => {
      const item = document.createElement("li");
      item.textContent = `Ronda ${index + 1}: PV ${number(round.generation.pv.powerKW)} kW; célula calculada ${number(round.generation.pv.nextCellC)} °C; hidro ${number(round.generation.hydro.turbineM3s)} m³/s; servicio ${number(round.dispatch.criticalServedKW)} kW crítico y ${number(round.dispatch.nonCriticalServedKW)} kW no crítico; batería ${number(round.dispatch.energyKWh)} kWh.`;
      return item;
    }));
    if (!response) {
      status.textContent = state.connected
        ? state.pendingInput ? "Entrada host provisional pendiente de confirmación." : "Entrada host recibida; espera el control de confirmación."
        : "Simulación host separada, sin conexión física. Procesa un snapshot JSON Lines validado para comenzar.";
      return;
    }
    if (!response.ok) {
      status.textContent = `No se resolvió una ronda (${response.reason}); la sesión física permanece en ronda ${state.physical.roundIndex + 1} de 6.`;
      return;
    }
    if (response.reason === "ROUND_RESOLVED" && response.state.physical.roundIndex === 6) {
      const scorecard: ScorecardResult = response.state.physical.scorecard;
      switch (scorecard.outcome) {
        case "incomplete":
          status.textContent = "Se completaron seis rondas; el resultado provisional es incompleto y no puede puntuarse.";
          return;
        case "victory":
        case "defeat": {
          const outcome = scorecard.outcome === "victory" ? "objetivos alcanzados" : "objetivos no alcanzados";
          status.textContent = `Se completaron seis rondas. Resultado provisional: ${outcome}; cobertura crítica ${number(scorecard.metrics.criticalCoverage * 100)} %, total ${number(scorecard.metrics.totalCoverage * 100)} %.`;
          return;
        }
        default:
          return assertNever(scorecard);
      }
    }
    status.textContent = response.reason === "ROUND_RESOLVED"
      ? `Ronda simulada ${response.state.physical.roundIndex} confirmada con política provisional.`
      : response.reason === "INPUT_PENDING"
        ? "Entrada host provisional pendiente de confirmación."
        : "Simulación física reiniciada junto con la secuencia host.";
  };

  return Object.freeze({
    ingest(snapshot, receivedAtMs) {
      const response = bridge.ingest(snapshot, receivedAtMs);
      if (response.ok && response.reason === "INPUT_PENDING" && snapshot.values.confirm === true) {
        render(bridge.confirm(receivedAtMs));
        return;
      }
      render(response);
      if (response.ok && response.reason === "INPUT_PENDING" && snapshot.values.confirm === false) {
        status.textContent = "Lectura recibida; el control de confirmación está inactivo y la ronda no avanzó.";
      }
    },
    disconnect() {
      bridge.disconnect();
      render();
    },
    reset() {
      render(bridge.reset());
    },
  });
}
