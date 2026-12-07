import { createPhysicalRoundSession } from "../application/round-session/createPhysicalRoundSession";
import type { PhysicalSession, PhysicalSessionSnapshot } from "../application/round-session/createPhysicalRoundSession";
import { physicalEvents, physicalScenario } from "./physicalScenario";

export function mountPhysicalSimulation(root: HTMLElement): void {
  const form = root.querySelector<HTMLFormElement>("#physical-form");
  const hydro = root.querySelector<HTMLInputElement>("#physical-hydro");
  const battery = root.querySelector<HTMLSelectElement>("#physical-battery");
  const progress = root.querySelector<HTMLElement>("#physical-progress");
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
  if (!form || !hydro || !battery || !progress || !error || !batteryError || !formError || !batteryHelp || !instruction || !confirm || !reset || !empty || !history || !result) {
    throw new Error("Missing physical simulation controls.");
  }
  let session: PhysicalSession | undefined;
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
  const updateBatteryHelp = (): void => {
    switch (battery.value) {
      case "idle": batteryHelp.textContent = "No carga ni descarga."; break;
      case "auto": batteryHelp.textContent = "Carga con excedentes y descarga si falta energía."; break;
      case "reserve": batteryHelp.textContent = "Carga con excedentes, sin descargar."; break;
      case "discharge": batteryHelp.textContent = "Descarga si falta energía, sin cargar."; break;
      default: batteryHelp.textContent = "Seleccionen un modo de batería.";
    }
  };
  const render = (state: PhysicalSessionSnapshot): void => {
    const completed = state.roundIndex === 6;
    const event = physicalEvents[state.roundIndex];
    progress.textContent = completed ? "Se confirmaron las seis rondas." : `Ronda ${state.roundIndex + 1} de 6 · ${event.label}.`;
    instruction.hidden = completed;
    confirm.disabled = completed;
    hydro.disabled = completed;
    battery.disabled = completed;
    empty.hidden = state.history.length > 0;
    history.replaceChildren(...state.history.map((round, index) => {
      const item = document.createElement("li");
      const scenario = physicalScenario.rounds[index];
      const roundEvent = physicalEvents[index];
      const mode = { idle: "inactiva", auto: "automático", charge: "carga", reserve: "reserva", discharge: "descarga" }[round.decision.batteryMode];
      item.textContent = `Ronda ${index + 1}, ${roundEvent.label}: consigna ${number(round.decision.requestedM3s)} m³/s (derivación ${number(round.generation.hydro.turbineM3s)} m³/s, bypass ${number(round.generation.hydro.bypassM3s)} m³/s), batería ${mode}. Resultados provisionales: generación hidro ${number(round.generation.hydro.powerKW)} kW y solar ${number(round.generation.pv.powerKW)} kW; servicio crítico ${number(round.dispatch.criticalServedKW)} de ${number(scenario.criticalDemandKW)} kW y no crítico ${number(round.dispatch.nonCriticalServedKW)} de ${number(scenario.nonCriticalDemandKW)} kW; SOC ${number(round.dispatch.soc * 100)} % (${number(round.dispatch.energyKWh)} kWh); célula ${number(round.generation.pv.nextCellC)} °C.`;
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
      item.textContent += ` Causa y efecto (modelo provisional): ${roundEvent.explanation} ${serviceEffect} ${batteryEffect}`;
      return item;
    }));
    if (state.scorecard.outcome === "incomplete") {
      result.textContent = "Resultado provisional: incompleto hasta confirmar las seis rondas.";
    } else {
      const metrics = state.scorecard.metrics;
      const outcome = state.scorecard.outcome === "victory" ? "objetivos alcanzados" : "objetivos no alcanzados";
      result.textContent = `Resultado provisional: ${outcome}. Cobertura crítica ${number(metrics.criticalCoverage * 100)} %, total ${number(metrics.totalCoverage * 100)} %; criterio ambiental del modelo: ${metrics.environmentalCompliance ? "cumplido" : "no cumplido"}.`;
    }
  };
  const start = (): void => {
    formError.textContent = ""; formError.hidden = true;
    const created = createPhysicalRoundSession(physicalScenario);
    if (!created.ok) {
      session = undefined;
      confirm.disabled = true;
      formError.textContent = `No se pudo iniciar la simulación (${created.source}: ${created.reason}). Reinicia para intentarlo de nuevo.`; formError.hidden = false;
      return;
    }
    session = created.session;
    form.reset();
    clearField(hydro, error, "physical-hydro-help");
    clearField(battery, batteryError, "physical-battery-help");
    updateBatteryHelp();
    render(session.snapshot());
  };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    formError.textContent = ""; formError.hidden = true;
    if (!session) return;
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
    const confirmation = session.confirm({ requestedM3s, batteryMode: mode });
    if (!confirmation.ok) {
      formError.textContent = `No se confirmó la ronda (${confirmation.source}: ${confirmation.reason}). Corrige la decisión o reinicia; no se avanzó.`; formError.hidden = false;
      return;
    }
    render(confirmation.state);
  });
  hydro.addEventListener("input", () => {
    if (Number.isFinite(hydro.valueAsNumber) && hydro.valueAsNumber >= 0 && hydro.valueAsNumber <= 3 && hydro.validity.valid) clearField(hydro, error, "physical-hydro-help");
  });
  battery.addEventListener("change", () => {
    updateBatteryHelp();
    if (["idle", "auto", "reserve", "discharge"].includes(battery.value)) clearField(battery, batteryError, "physical-battery-help");
  });
  reset.addEventListener("click", start);
  start();
}
