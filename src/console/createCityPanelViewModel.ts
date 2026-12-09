import { cityDemand, createCity, housingCapacity } from "../application/city/cityModel";
import type { BuildingKind, CityRules, UpgradeKind } from "../application/city/cityRules";
import type { CityGameSnapshot } from "../application/city/createCityGame";
import type { RoundClockPhase } from "../application/round-session/createRoundClock";

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });

export const CITY_ACTION_IDS = [
  "build-residential", "build-commercial", "build-industrial", "upgrade-pv", "upgrade-hydro", "upgrade-battery", "repair-hydro",
] as const;
export type CityActionId = `build-${BuildingKind}` | `upgrade-${UpgradeKind}` | "repair-hydro";
export type CityStat = Readonly<{ id: "population" | "coins" | "surplus" | "buildings" | "demand" | "streak"; label: string; value: string; detail: string }>;
export type CityAction = Readonly<{ id: CityActionId; label: string; detail: string; enabled: boolean; reason: string }>;
export type CityAlert = Readonly<{ level: "crisis" | "damage" | "warning" | "defeat" | "victory"; text: string }>;
export type CityPanelViewModel = Readonly<{ stats: readonly CityStat[]; actions: readonly CityAction[]; alert: CityAlert | null }>;

const BUILDING_LABELS: Readonly<Record<BuildingKind, string>> = { residential: "vivienda", commercial: "zona comercial", industrial: "zona industrial" };
const UPGRADE_LABELS: Readonly<Record<UpgradeKind, string>> = { pv: "la fotovoltaica", hydro: "la hidroeléctrica", battery: "la batería" };
const UPGRADE_EFFECTS: Readonly<Record<UpgradeKind, string>> = {
  pv: "más área de paneles", hydro: "más eficiencia de la turbina", battery: "más capacidad de batería",
};

export function createCityPanelViewModel(input: Readonly<{
  game: CityGameSnapshot;
  rules: CityRules;
  phase: RoundClockPhase;
  roundIndex: number;
}>): CityPanelViewModel {
  const { game, rules, phase, roundIndex } = input;
  const { city, status } = game;
  const between = (phase === "ready" || phase === "review") && status === "running";
  const demand = cityDemand(city, rules);
  const initial = cityDemand(createCity(rules), rules);
  const extra = { criticalKW: demand.criticalKW - initial.criticalKW, nonCriticalKW: demand.nonCriticalKW - initial.nonCriticalKW };
  const lacking = (enabled: boolean, reason: string): string => (enabled ? "" : reason);

  const stats: CityStat[] = [
    { id: "population", label: "Habitantes", value: `${number(city.population)} de ${number(housingCapacity(city, rules))}`, detail: "Capacidad de las viviendas; sin gente no hay quien trabaje en comercio e industria." },
    { id: "coins", label: "Monedas", value: number(city.coins), detail: "Las generan el comercio y la industria; sirven para mejorar y reparar." },
    { id: "surplus", label: "Energía excedente", value: `${number(city.surplusKWh)} kWh`, detail: "Se acumula con la energía que sobra y se gasta al construir." },
    { id: "buildings", label: "Edificios", value: `${city.buildings.residential} viviendas, ${city.buildings.commercial} comercios, ${city.buildings.industrial} industrias`, detail: "Cada edificio nuevo sube la demanda de forma permanente." },
    { id: "demand", label: "Demanda añadida", value: `+${number(extra.criticalKW)} kW críticos, +${number(extra.nonCriticalKW)} kW no críticos`, detail: "Sobre la ciudad inicial." },
    { id: "streak", label: "Rondas fallidas seguidas", value: `${city.failureStreak} de ${rules.failureStreakToLose}`, detail: "Dos seguidas sin cumplir el objetivo energético pierden la partida." },
  ];

  const builds = (Object.keys(BUILDING_LABELS) as BuildingKind[]).map((kind): CityAction => {
    const cost = rules.buildCostKWh[kind];
    const unit = rules.demandKW[kind];
    const enough = city.surplusKWh + 1e-9 >= cost;
    const enabled = between && enough;
    const reason = !between ? "Solo entre rondas." : "Falta energía excedente.";
    return {
      id: `build-${kind}`, label: `Construir ${BUILDING_LABELS[kind]}`, enabled, reason: lacking(enabled, reason),
      detail: `Cuesta ${number(cost)} kWh de excedente; suma ${unit.criticalKW > 0 ? `${number(unit.criticalKW)} kW críticos` : `${number(unit.nonCriticalKW)} kW no críticos`} de demanda permanente.`,
    };
  });
  const upgrades = (Object.keys(UPGRADE_LABELS) as UpgradeKind[]).map((kind): CityAction => {
    const { cost, maxLevel } = rules.upgrades[kind];
    const level = city.upgrades[kind];
    const maxed = level >= maxLevel;
    const enabled = between && !maxed && city.coins >= cost;
    const reason = !between ? "Solo entre rondas." : maxed ? "Nivel máximo." : "Faltan monedas.";
    return {
      id: `upgrade-${kind}`, label: `Mejorar ${UPGRADE_LABELS[kind]}`, enabled, reason: lacking(enabled, reason),
      detail: `Nivel ${level}/${maxLevel}; cuesta ${number(cost)} monedas y da ${UPGRADE_EFFECTS[kind]}.`,
    };
  });
  const repairEnabled = between && city.hydroDamaged && city.coins >= rules.repairCost;
  const repair: CityAction = {
    id: "repair-hydro", label: "Reparar la hidroeléctrica", enabled: repairEnabled,
    reason: lacking(repairEnabled, !between ? "Solo entre rondas." : !city.hydroDamaged ? "No está dañada." : "Faltan monedas."),
    detail: city.hydroDamaged ? `Fuera de servicio; la reparación cuesta ${number(rules.repairCost)} monedas.` : "La hidroeléctrica funciona.",
  };

  const alert: CityAlert | null = status === "defeat"
    ? { level: "defeat", text: "Derrota: dos rondas seguidas sin cumplir el objetivo energético; la ciudad se vació." }
    : status === "victory"
      ? { level: "victory", text: "Victoria: la ciudad resistió las seis rondas." }
      : city.hydroDamaged
        ? { level: "damage", text: `La hidroeléctrica está dañada y no genera hasta pagar ${number(rules.repairCost)} monedas de reparación, aunque cambie la ronda.` }
        : game.crisisRounds.includes(roundIndex)
          ? { level: "crisis", text: `Crisis en la ciudad esta ronda: la demanda sube ×${number(rules.crisis.demandMultiplier)}.` }
          : city.failureStreak > 0
            ? { level: "warning", text: "La ronda anterior no cumplió el objetivo energético y la gente se está yendo; otra seguida y se pierde la partida." }
            : null;

  return { stats, actions: [...builds, ...upgrades, repair], alert };
}
