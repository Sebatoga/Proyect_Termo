import type { PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import type { PhysicalHostPolicy } from "../application/round-session/physicalHostPolicy";
import { PROVISIONAL_EVENT_KEYS } from "../application/round-session/provisionalRoundManifest.mjs";

const conditions = {
  "base-demand": {
    label: "Condición base", airC: 25, riverM3s: 4, criticalDemandKW: 40, nonCriticalDemandKW: 20, irradianceWm2: 1000,
    explanation: "Con 4 m³/s de río y 1 m³/s ecológico, la turbina puede usar la consigna sin superar ese límite.",
  },
  "high-temperature": {
    label: "Temperatura elevada", airC: 40, riverM3s: 4, criticalDemandKW: 40, nonCriticalDemandKW: 20, irradianceWm2: 1000,
    explanation: "El aire a 40 °C modifica el balance térmico de la célula; su temperatura calculada se conserva para la ronda siguiente.",
  },
  "low-river": {
    label: "Río bajo", airC: 25, riverM3s: 1.5, criticalDemandKW: 40, nonCriticalDemandKW: 20, irradianceWm2: 1000,
    explanation: "Con 1,5 m³/s, reservar 1 m³/s ecológico deja un máximo de 0,5 m³/s para turbina.",
  },
  "demand-peak": {
    label: "Pico de demanda", airC: 25, riverM3s: 4, criticalDemandKW: 60, nonCriticalDemandKW: 40, irradianceWm2: 1000,
    explanation: "La demanda sube a 60 kW crítica y 40 kW no crítica; el despacho prioriza la crítica.",
  },
  "reduced-light": {
    label: "Luz reducida", airC: 25, riverM3s: 4, criticalDemandKW: 40, nonCriticalDemandKW: 20, irradianceWm2: 300,
    explanation: "La irradiancia supuesta baja a 300 W/m² y entra directamente al cálculo de potencia solar.",
  },
  "seeded-combination": {
    label: "Combinación fija", airC: 40, riverM3s: 1.5, criticalDemandKW: 60, nonCriticalDemandKW: 40, irradianceWm2: 300,
    explanation: "Coinciden aire a 40 °C, río bajo, demanda alta y 300 W/m²; el caudal ecológico limita hidro y la luz reduce el aporte solar.",
  },
} as const;

export const physicalEvents = PROVISIONAL_EVENT_KEYS.map((key) => conditions[key]);

export const physicalHostPolicy: PhysicalHostPolicy = {
  maximumReceiptAgeMs: 10_000,
  lightProxyRange: { minimum: 0, maximum: 1 },
  lightProxyBands: [
    { maximumProxy: 0.25, irradianceWm2: 300 },
    { maximumProxy: 1, irradianceWm2: 1000 },
  ],
  temperatureCRange: { minimum: -10, maximum: 60 },
  hydroSetpointFractionRange: { minimum: 0, maximum: 0.81 },
  maximumRequestedFlowM3s: 3,
  nonCriticalDemandFractionByPriority: { critical: 0, balanced: 0.5, comfort: 1 },
};

/** Fictitious values for the local demonstration, not measurements or calibration. */
export const physicalScenario: PhysicalSessionOptions = {
  mission: { schemaVersion: "scorecard-mission/v1", id: "ejemplo", expectedRounds: 6, thresholds: { criticalCoverage: 0.8, totalCoverage: 0.7 } },
  rounds: physicalEvents.map((event, index) => ({
    id: `ronda-${index + 1}`, dtS: 60, criticalDemandKW: event.criticalDemandKW, nonCriticalDemandKW: event.nonCriticalDemandKW,
    hydro: { riverM3s: event.riverM3s, ecologicalMinimumM3s: 1, turbineMaximumM3s: 3, grossHeadM: 3, lossS2PerM5: 0.1, efficiency: 0.8, densityKgM3: 1000, gravityMs2: 9.81 },
    pv: { areaM2: 100, irradianceWm2: event.irradianceWm2, efficiencyRef: 0.2, betaPerK: 0.004, absorptivity: 0.9, convectionWm2K: 10, capacityJK: 1000000, airC: event.airC },
  })),
  initialCellC: 25,
  battery: { energyKWh: 0.3, capacityKWh: 1, maxChargeKW: 30, maxDischargeKW: 30, chargeEfficiency: 0.9, dischargeEfficiency: 0.8 },
};

export type PhysicalDifficulty = "normal" | "difficult";

export function getPhysicalScenario(difficulty: PhysicalDifficulty): PhysicalSessionOptions {
  switch (difficulty) {
    case "normal": return physicalScenario;
    case "difficult": return { ...physicalScenario, battery: { ...physicalScenario.battery, capacityKWh: 0.5, energyKWh: 0.15 } };
  }
}
