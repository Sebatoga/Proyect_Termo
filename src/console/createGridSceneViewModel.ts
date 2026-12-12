import type { BuildingKind, ResearchKind, UpgradeKind } from "../application/city/cityRules";
import type { PhysicalRoundRecord } from "../application/round-session/createPhysicalRoundSession";

const TOLERANCE = 1e-9;
const REFERENCE_IRRADIANCE_WM2 = 1000;
const RIVER_SCALE_M3S = 4;
/** Essential services of the base scenario; they are always part of the critical load. */
const SERVICES = ["Hospital", "Agua potable"] as const;
const CITY_NAMES: Readonly<Record<BuildingKind, string>> = { residential: "Vivienda", commercial: "Comercio", industrial: "Industria" };
const KINDS: readonly BuildingKind[] = ["residential", "commercial", "industrial"];
const count = (value: number | undefined): number => Math.max(0, Math.floor(value ?? 0));

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 1 });
const clamp = (value: number): number => Math.min(1, Math.max(0, value));

export type SceneBuildingType = "service" | BuildingKind;
export type SceneBuilding = Readonly<{
  id: string; type: SceneBuildingType; kind: "critical" | "noncritical"; name: string; lit: boolean;
  /** Built after the round shown: drawn, but it only draws power from the next round on. */
  fresh: boolean;
  mark: "●" | "○" | "+";
}>;
/** What the city looks like in the round shown: its buildings, a crisis and a broken turbine. */
export type SceneCity = Readonly<{
  buildings: Readonly<Record<BuildingKind, number>>;
  hydroDamaged: boolean;
  crisis: boolean;
  /** Buildings added after the round shown (saved rounds only). */
  fresh?: Readonly<Record<BuildingKind, number>>;
  /** Station upgrade levels: the scene draws better panels, turbine and battery at each level. */
  upgrades?: Readonly<Record<UpgradeKind, number>>;
  /** Researched technologies, drawn on their stations. */
  research?: Readonly<Record<ResearchKind, boolean>>;
}>;
export type GridSceneViewModel = Readonly<{
  source: "projection" | "saved" | "none";
  live: boolean;
  crisis: boolean;
  hydroDamaged: boolean;
  upgrades: Readonly<Record<UpgradeKind, number>>;
  research: Readonly<Record<ResearchKind, boolean>>;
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

type BuildingSlot = Readonly<{ id: string; type: SceneBuildingType; name: string }>;

function slots(city: SceneCity): Readonly<{ critical: BuildingSlot[]; noncritical: BuildingSlot[] }> {
  const of = (type: BuildingKind): BuildingSlot[] => Array.from({ length: count(city.buildings[type]) }, (_, index) => ({
    id: `${type}-${index + 1}`, type, name: `${CITY_NAMES[type]} ${index + 1}`,
  }));
  return {
    critical: [...SERVICES.map((name, index): BuildingSlot => ({ id: `service-${index + 1}`, type: "service", name })), ...of("residential")],
    noncritical: [...of("commercial"), ...of("industrial")],
  };
}

/** Homes and services carry the critical load; commerce and industry the non-critical one. Lights follow the served share. */
function buildings(city: SceneCity, criticalShare: number, nonCriticalShare: number): readonly SceneBuilding[] {
  const { critical, noncritical } = slots(city);
  const light = (group: BuildingSlot[], kind: SceneBuilding["kind"], share: number): SceneBuilding[] => {
    const litCount = Math.floor(clamp(share) * group.length + TOLERANCE);
    return group.map((slot, index) => ({ ...slot, kind, lit: index < litCount, fresh: false, mark: index < litCount ? "●" : "○" }));
  };
  const fresh = KINDS.flatMap((type) => Array.from({ length: count(city.fresh?.[type]) }, (_, index): SceneBuilding => {
    const number = count(city.buildings[type]) + index + 1;
    return {
      id: `${type}-${number}`, type, kind: type === "residential" ? "critical" : "noncritical", name: `${CITY_NAMES[type]} ${number} (nueva)`,
      lit: false, fresh: true, mark: "+",
    };
  }));
  return [...light(critical, "critical", criticalShare), ...light(noncritical, "noncritical", nonCriticalShare), ...fresh];
}

export function createGridSceneViewModel(input: Readonly<{
  record: PhysicalRoundRecord | null;
  round: SceneRound;
  irradianceWm2: number;
  source: GridSceneViewModel["source"];
  live: boolean;
  city: SceneCity;
}>): GridSceneViewModel {
  const { record, round, irradianceWm2, source, live, city: town } = input;
  const { crisis, hydroDamaged } = town;
  const upgrades = { pv: count(town.upgrades?.pv), hydro: count(town.upgrades?.hydro), battery: count(town.upgrades?.battery) };
  const research = {
    bifacial: town.research?.bifacial === true, kaplan: town.research?.kaplan === true,
    lithium: town.research?.lithium === true, smartGrid: town.research?.smartGrid === true,
    insulation: town.research?.insulation === true, solarTracker: town.research?.solarTracker === true,
  };
  const damageText = hydroDamaged ? "Turbina averiada: no genera hasta repararla. " : "";
  const crisisText = crisis ? " Crisis en la ciudad: la demanda sube esta ronda." : "";
  const light = clamp(irradianceWm2 / REFERENCE_IRRADIANCE_WM2);
  const lightText = `${number(irradianceWm2)} W/m²`;
  if (record === null) {
    return {
      source: "none", live, crisis, hydroDamaged, upgrades, research, level: "none", light, pvLabel: `Luz de la ronda ${lightText}`,
      river: { turbineFlow: 0, bypassFlow: 0, label: `${damageText}Río ${number(round.hydro.riverM3s)} m³/s; mínimo ecológico ${number(round.hydro.ecologicalMinimumM3s)} m³/s` },
      battery: { soc: null, state: "idle", label: "Batería sin datos" },
      buildings: buildings(town, 0, 0),
      flows: { pv: false, hydro: false, battery: "idle", city: false, intensity: 0 },
      chips: { pv: "–", river: hydroDamaged ? "averiada" : `río ${number(round.hydro.riverM3s)} m³/s`, battery: "–", city: "–" },
      caption: `${SOURCE_LABEL.none}: la escena se anima al iniciar la ronda con los ajustes del grupo.${crisisText}`,
    };
  }
  const { generation, dispatch } = record;
  const { turbineM3s, bypassM3s } = generation.hydro;
  const criticalShare = round.criticalDemandKW > 0 ? dispatch.criticalServedKW / round.criticalDemandKW : 1;
  const nonCriticalShare = round.nonCriticalDemandKW > 0 ? dispatch.nonCriticalServedKW / round.nonCriticalDemandKW : 1;
  const city = buildings(town, criticalShare, nonCriticalShare);
  const litCount = city.filter(({ lit }) => lit).length;
  const connected = city.filter(({ fresh }) => !fresh).length;
  const freshCount = city.length - connected;
  const freshText = freshCount > 0 ? ` ${freshCount} ${freshCount === 1 ? "edificio nuevo se conecta" : "edificios nuevos se conectan"} en la próxima ronda.` : "";
  const state = dispatch.chargeKW > 0 ? "charging" : dispatch.dischargeKW > 0 ? "discharging" : "idle";
  const level = dispatch.criticalUnservedKW > TOLERANCE ? "critical" : dispatch.nonCriticalUnservedKW > TOLERANCE ? "attention" : "normal";
  const batteryText = { charging: `carga ${number(dispatch.chargeKW)} kW`, discharging: `descarga ${number(dispatch.dischargeKW)} kW`, idle: "sin cambios" }[state];
  return {
    source, live, crisis, hydroDamaged, upgrades, research, level, light,
    pvLabel: `Solar ${number(generation.pv.powerKW)} kW con ${lightText}`,
    river: {
      turbineFlow: clamp(turbineM3s / RIVER_SCALE_M3S),
      bypassFlow: clamp(bypassM3s / RIVER_SCALE_M3S),
      label: `${damageText}Turbina ${number(turbineM3s)} · cauce ${number(bypassM3s)} m³/s (mínimo ecológico ${number(round.hydro.ecologicalMinimumM3s)})`,
    },
    battery: { soc: dispatch.soc, state, label: `Batería ${number(dispatch.soc * 100)} %, ${batteryText}` },
    buildings: city,
    flows: {
      pv: generation.pv.powerKW > TOLERANCE,
      hydro: generation.hydro.powerKW > TOLERANCE,
      battery: state,
      city: dispatch.criticalServedKW + dispatch.nonCriticalServedKW > TOLERANCE,
      intensity: clamp((generation.hydro.powerKW + generation.pv.powerKW) / (round.criticalDemandKW + round.nonCriticalDemandKW)),
    },
    chips: {
      pv: `${number(generation.pv.powerKW)} kW`,
      river: hydroDamaged ? "averiada" : `${number(turbineM3s)} + ${number(bypassM3s)} m³/s`,
      battery: `${number(dispatch.soc * 100)} %`,
      city: `${litCount}/${connected}`,
    },
    caption: `${SOURCE_LABEL[source]}: ${lightText}, turbina ${number(turbineM3s)} de ${number(round.hydro.riverM3s)} m³/s, batería ${batteryText}, ${litCount} de ${connected} edificios con suministro${level === "critical" ? "; carga crítica sin servicio" : ""}.${hydroDamaged ? (source === "saved" ? " La turbina se averió en esa ronda." : " La turbina está averiada.") : ""}${crisisText}${freshText}`,
  };
}
