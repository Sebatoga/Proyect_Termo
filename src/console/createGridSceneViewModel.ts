import type { PhysicalRoundRecord } from "../application/round-session/createPhysicalRoundSession";

const TOLERANCE = 1e-9;
const REFERENCE_IRRADIANCE_WM2 = 1000;
const RIVER_SCALE_M3S = 4;
const CRITICAL_BUILDINGS = ["Hospital", "Agua potable"] as const;
const NONCRITICAL_BUILDINGS = ["Escuela", "Comercio", "Industria", "Alumbrado"] as const;

export const SCENE_BUILDING_IDS = [
  ...CRITICAL_BUILDINGS.map((_, index) => `critical-${index + 1}`),
  ...NONCRITICAL_BUILDINGS.map((_, index) => `noncritical-${index + 1}`),
] as const;

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 1 });
const clamp = (value: number): number => Math.min(1, Math.max(0, value));

export type SceneBuilding = Readonly<{ id: string; kind: "critical" | "noncritical"; name: string; lit: boolean; mark: "●" | "○" }>;
export type GridSceneViewModel = Readonly<{
  source: "projection" | "saved" | "none";
  live: boolean;
  level: "none" | "normal" | "attention" | "critical";
  light: number;
  pvLabel: string;
  river: Readonly<{ turbineFlow: number; bypassFlow: number; label: string }>;
  battery: Readonly<{ soc: number | null; state: "charging" | "discharging" | "idle"; label: string }>;
  buildings: readonly SceneBuilding[];
  flows: Readonly<{ pv: boolean; hydro: boolean; battery: "charging" | "discharging" | "idle"; city: boolean; intensity: number }>;
  chips: Readonly<{ pv: string; river: string; battery: string; city: string }>;
  caption: string;
}>;

type SceneRound = Readonly<{
  criticalDemandKW: number;
  nonCriticalDemandKW: number;
  hydro: Readonly<{ riverM3s: number; ecologicalMinimumM3s: number }>;
}>;

const SOURCE_LABEL = { projection: "Proyección", saved: "Última ronda guardada", none: "Sin datos" } as const;

function buildings(criticalShare: number, nonCriticalShare: number): readonly SceneBuilding[] {
  const make = (names: readonly string[], kind: SceneBuilding["kind"], share: number): SceneBuilding[] => {
    const litCount = Math.floor(clamp(share) * names.length + TOLERANCE);
    return names.map((name, index) => ({
      id: `${kind}-${index + 1}`, kind, name, lit: index < litCount, mark: index < litCount ? "●" : "○",
    }));
  };
  return [...make(CRITICAL_BUILDINGS, "critical", criticalShare), ...make(NONCRITICAL_BUILDINGS, "noncritical", nonCriticalShare)];
}

export function createGridSceneViewModel(input: Readonly<{
  record: PhysicalRoundRecord | null;
  round: SceneRound;
  irradianceWm2: number;
  source: GridSceneViewModel["source"];
  live: boolean;
}>): GridSceneViewModel {
  const { record, round, irradianceWm2, source, live } = input;
  const light = clamp(irradianceWm2 / REFERENCE_IRRADIANCE_WM2);
  const lightText = `${number(irradianceWm2)} W/m²`;
  if (record === null) {
    return {
      source: "none", live, level: "none", light, pvLabel: `Luz de la ronda ${lightText}`,
      river: { turbineFlow: 0, bypassFlow: 0, label: `Río ${number(round.hydro.riverM3s)} m³/s; mínimo ecológico ${number(round.hydro.ecologicalMinimumM3s)} m³/s` },
      battery: { soc: null, state: "idle", label: "Batería sin datos" },
      buildings: buildings(0, 0),
      flows: { pv: false, hydro: false, battery: "idle", city: false, intensity: 0 },
      chips: { pv: "–", river: `río ${number(round.hydro.riverM3s)} m³/s`, battery: "–", city: "–" },
      caption: `${SOURCE_LABEL.none}: la escena se anima al iniciar la ronda con los ajustes del grupo.`,
    };
  }
  const { generation, dispatch } = record;
  const { turbineM3s, bypassM3s } = generation.hydro;
  const criticalShare = round.criticalDemandKW > 0 ? dispatch.criticalServedKW / round.criticalDemandKW : 1;
  const nonCriticalShare = round.nonCriticalDemandKW > 0 ? dispatch.nonCriticalServedKW / round.nonCriticalDemandKW : 1;
  const city = buildings(criticalShare, nonCriticalShare);
  const litCount = city.filter(({ lit }) => lit).length;
  const state = dispatch.chargeKW > 0 ? "charging" : dispatch.dischargeKW > 0 ? "discharging" : "idle";
  const level = dispatch.criticalUnservedKW > TOLERANCE ? "critical" : dispatch.nonCriticalUnservedKW > TOLERANCE ? "attention" : "normal";
  const batteryText = { charging: `carga ${number(dispatch.chargeKW)} kW`, discharging: `descarga ${number(dispatch.dischargeKW)} kW`, idle: "sin cambios" }[state];
  return {
    source, live, level, light,
    pvLabel: `Solar ${number(generation.pv.powerKW)} kW con ${lightText}`,
    river: {
      turbineFlow: clamp(turbineM3s / RIVER_SCALE_M3S),
      bypassFlow: clamp(bypassM3s / RIVER_SCALE_M3S),
      label: `Turbina ${number(turbineM3s)} · cauce ${number(bypassM3s)} m³/s (mínimo ecológico ${number(round.hydro.ecologicalMinimumM3s)})`,
    },
    battery: { soc: dispatch.soc, state, label: `Batería ${number(dispatch.soc * 100)} %, ${batteryText}` },
    buildings: city,
    flows: {
      pv: generation.pv.powerKW > TOLERANCE,
      hydro: turbineM3s > TOLERANCE,
      battery: state,
      city: dispatch.criticalServedKW + dispatch.nonCriticalServedKW > TOLERANCE,
      intensity: clamp((generation.hydro.powerKW + generation.pv.powerKW) / (round.criticalDemandKW + round.nonCriticalDemandKW)),
    },
    chips: {
      pv: `${number(generation.pv.powerKW)} kW`,
      river: `${number(turbineM3s)} + ${number(bypassM3s)} m³/s`,
      battery: `${number(dispatch.soc * 100)} %`,
      city: `${litCount}/${city.length}`,
    },
    caption: `${SOURCE_LABEL[source]}: ${lightText}, turbina ${number(turbineM3s)} de ${number(round.hydro.riverM3s)} m³/s, batería ${batteryText}, ${litCount} de ${city.length} edificios con suministro${level === "critical" ? "; carga crítica sin servicio" : ""}.`,
  };
}
