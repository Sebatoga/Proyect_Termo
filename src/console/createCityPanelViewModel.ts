import { cityDemand, createCity, housingCapacity } from "../application/city/cityModel";
import { RESEARCH_KINDS } from "../application/city/cityRules";
import type { BuildingKind, CityRules, UpgradeKind, ResearchKind } from "../application/city/cityRules";
import type { CityGameSnapshot } from "../application/city/createCityGame";
import type { RoundClockPhase } from "../application/round-session/createRoundClock";
import type { CityGameOutcome } from "../application/city/resolveCityGameOutcome";

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;
const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });

export const CITY_ACTION_IDS = [
  "build-residential", "build-commercial", "build-industrial", "upgrade-pv", "upgrade-hydro", "upgrade-battery", "repair-hydro",
  "sell-surplus", "research-bifacial", "research-kaplan", "research-lithium", "research-smartGrid",
] as const;
export type CityActionId = `build-${BuildingKind}` | `upgrade-${UpgradeKind}` | "repair-hydro" | "sell-surplus" | `research-${ResearchKind}`;
export type CityStat = Readonly<{ id: "population" | "coins" | "surplus" | "buildings" | "demand" | "streak" | "happy" | "last" | "seed"; label: string; value: string; detail: string }>;
export type CityAction = Readonly<{ id: CityActionId; label: string; detail: string; enabled: boolean; reason: string }>;
export type CityAlert = Readonly<{ level: "crisis" | "damage" | "warning" | "defeat" | "victory" | "incomplete"; text: string }>;
export type CityPanelViewModel = Readonly<{ stats: readonly CityStat[]; actions: readonly CityAction[]; alert: CityAlert | null }>;

const BUILDING_LABELS: Readonly<Record<BuildingKind, string>> = { residential: "vivienda", commercial: "zona comercial", industrial: "zona industrial" };
const RESEARCH_LABELS: Readonly<Record<ResearchKind, string>> = {
  bifacial: "paneles bifaciales", kaplan: "turbina Kaplan", lithium: "batería de litio", smartGrid: "red inteligente",
};
const RESEARCH_EFFECTS: Readonly<Record<ResearchKind, string>> = {
  bifacial: "Captan luz por ambas caras: +15 % de energía solar.",
  kaplan: "Turbina de álabes ajustables: +5 puntos de eficiencia y la mitad de riesgo de avería.",
  lithium: "Carga al 95 % y descarga al 90 %: pierde menos energía.",
  smartGrid: "Medidores inteligentes: −8 % de demanda no crítica.",
};
const UPGRADE_LABELS: Readonly<Record<UpgradeKind, string>> = { pv: "la fotovoltaica", hydro: "la hidroeléctrica", battery: "la batería" };
const UPGRADE_EFFECTS: Readonly<Record<UpgradeKind, string>> = {
  pv: "más área de paneles", hydro: "más eficiencia de la turbina", battery: "más capacidad de batería",
};

export function createCityPanelViewModel(input: Readonly<{
  game: CityGameSnapshot;
  rules: CityRules;
  phase: RoundClockPhase;
  roundIndex: number;
  /** Single final result (city exodus or mission scorecard); absent while only the city is known. */
  outcome?: CityGameOutcome;
  seed?: number;
}>): CityPanelViewModel {
  const { game, rules, phase, roundIndex, seed } = input;
  const { city, status } = game;
  const outcome = input.outcome ?? { status: status === "defeat" ? "defeat" : "running", cause: status === "defeat" ? "exodus" : null, roundsResolved: game.closes.length };
  // ECO-113: city actions work before, during and canAct rounds while the game is running.
  const canAct = status === "running" && phase !== "completed";
  const last = game.lastClose;
  const demand = cityDemand(city, rules);
  const initial = cityDemand(createCity(rules), rules);
  const extra = { criticalKW: demand.criticalKW - initial.criticalKW, nonCriticalKW: demand.nonCriticalKW - initial.nonCriticalKW };
  const lacking = (enabled: boolean, reason: string): string => (enabled ? "" : reason);

  const stats: CityStat[] = [
    { id: "population", label: "Habitantes", value: `${number(city.population)} de ${number(housingCapacity(city, rules))}`, detail: "Capacidad de las viviendas; sin gente no hay quien trabaje en comercio e industria." },
    { id: "coins", label: "Monedas", value: number(city.coins), detail: "Las generan comercio e industria en vivo mientras la proyección cumple el objetivo; sirven para mejorar y reparar." },
    { id: "surplus", label: "Energía excedente", value: `${number(city.surplusKWh)} kWh`, detail: "Se acumula en vivo con la energía que sobra sin guardarse y se gasta al construir." },
    { id: "buildings", label: "Edificios", value: `${plural(city.buildings.residential, "vivienda", "viviendas")}, ${plural(city.buildings.commercial, "comercio", "comercios")}, ${plural(city.buildings.industrial, "industria", "industrias")}`, detail: "Cada edificio nuevo sube la demanda de forma permanente." },
    { id: "demand", label: "Demanda añadida", value: `+${number(extra.criticalKW)} kW críticos, +${number(extra.nonCriticalKW)} kW no críticos`, detail: "Sobre la ciudad inicial." },
    { id: "streak", label: "Rondas fallidas seguidas", value: `${city.failureStreak} de ${rules.failureStreakToLose}`, detail: `Objetivo de cada ronda: cobertura crítica ≥ ${number(rules.objective.criticalCoverage * 100)} % y total ≥ ${number(rules.objective.totalCoverage * 100)} %. Dos seguidas sin cumplirlo pierden la partida.` },
    {
      id: "happy", label: "Racha feliz", value: `${game.streak} ${game.streak === 1 ? "ronda seguida" : "rondas seguidas"}`,
      detail: `Cada ${rules.streakBonus.every} rondas seguidas cumpliendo el objetivo: +${rules.streakBonus.coins} monedas.`,
    },
    ...(last === null ? [] : [{
      id: "last" as const, label: `Ronda ${last.roundIndex + 1}`,
      value: last.objectiveMet ? "✓ Objetivo cumplido" : "✗ Objetivo no cumplido",
      detail: `${last.objectiveMet ? `+${number(last.income)} monedas` : "sin monedas"}${last.streakBonus > 0 ? ` y +${number(last.streakBonus)} por la racha` : ""}; +${number(last.surplusKWh)} kWh de excedente; habitantes ${number(last.populationBefore)} → ${number(last.populationAfter)}.`,
    }]),
    ...(seed === undefined ? [] : [{
      id: "seed" as const, label: "Semilla de la partida", value: String(seed),
      detail: "Fija las crisis y los sorteos de avería; con la misma semilla y las mismas decisiones se repite la partida.",
    }]),
  ];

  const builds = (Object.keys(BUILDING_LABELS) as BuildingKind[]).map((kind): CityAction => {
    const cost = rules.buildCostKWh[kind];
    const unit = rules.demandKW[kind];
    const enough = city.surplusKWh + 1e-9 >= cost;
    const enabled = canAct && enough;
    const reason = !canAct ? "La partida terminó." : "Falta energía excedente.";
    return {
      id: `build-${kind}`, label: `Construir ${BUILDING_LABELS[kind]}`, enabled, reason: lacking(enabled, reason),
      detail: `Cuesta ${number(cost)} kWh de excedente; suma ${unit.criticalKW > 0 ? `${number(unit.criticalKW)} kW críticos` : `${number(unit.nonCriticalKW)} kW no críticos`} de demanda permanente.`,
    };
  });
  const upgrades = (Object.keys(UPGRADE_LABELS) as UpgradeKind[]).map((kind): CityAction => {
    const { cost, maxLevel } = rules.upgrades[kind];
    const level = city.upgrades[kind];
    const maxed = level >= maxLevel;
    const enabled = canAct && !maxed && city.coins >= cost;
    const reason = !canAct ? "La partida terminó." : maxed ? "Nivel máximo." : "Faltan monedas.";
    return {
      id: `upgrade-${kind}`, label: `Mejorar ${UPGRADE_LABELS[kind]}`, enabled, reason: lacking(enabled, reason),
      detail: `Nivel ${level}/${maxLevel}; cuesta ${number(cost)} monedas y da ${UPGRADE_EFFECTS[kind]}.`,
    };
  });
  const repairEnabled = canAct && city.hydroDamaged && city.coins >= rules.repairCost;
  const repair: CityAction = {
    id: "repair-hydro", label: "Reparar la hidroeléctrica", enabled: repairEnabled,
    reason: lacking(repairEnabled, !canAct ? "La partida terminó." : !city.hydroDamaged ? "No está dañada." : "Faltan monedas."),
    detail: city.hydroDamaged ? `Fuera de servicio; la reparación cuesta ${number(rules.repairCost)} monedas.` : "La hidroeléctrica funciona.",
  };

  const alert: CityAlert | null = outcome.status === "defeat"
    ? outcome.cause === "exodus"
      ? { level: "defeat", text: "Derrota: dos rondas seguidas sin cumplir el objetivo energético; la población se fue y la ciudad se vació." }
      : { level: "defeat", text: "La ciudad aguantó las seis rondas, pero la evaluación de la misión no se cumplió: revisen sus criterios." }
    : outcome.status === "victory"
      ? { level: "victory", text: "Victoria: la ciudad aguantó las seis rondas y la misión se cumplió (resultado provisional)." }
      : outcome.status === "incomplete"
        ? { level: "incomplete", text: "Partida terminada sin resultado verificable: faltan datos válidos para evaluarla." }
        : city.hydroDamaged
          ? { level: "damage", text: `La hidroeléctrica está dañada y no genera hasta pagar ${number(rules.repairCost)} monedas de reparación, aunque cambie la ronda.` }
          : game.crisisRounds.includes(roundIndex)
            ? { level: "crisis", text: `Crisis en la ciudad ${phase === "review" ? "en la próxima ronda" : "esta ronda"}: la demanda sube ×${number(rules.crisis.demandMultiplier)}.` }
            : city.failureStreak > 0
              ? { level: "warning", text: "La ronda anterior no cumplió el objetivo energético y parte de la población se fue; otra seguida y se pierde la partida." }
              : null;

  const { lotKWh, coinsPerLot } = rules.market;
  const sellEnabled = canAct && city.surplusKWh + 1e-9 >= lotKWh;
  const sell: CityAction = {
    id: "sell-surplus", label: "Vender excedente a la ciudad vecina", enabled: sellEnabled,
    reason: lacking(sellEnabled, !canAct ? "La partida terminó." : "Falta energía excedente."),
    detail: `Vende ${number(lotKWh)} kWh por ${number(coinsPerLot)} moneda; o guárdenlo para construir.`,
  };
  const research = RESEARCH_KINDS.map((kind): CityAction => {
    const done = city.research[kind];
    const { cost } = rules.research[kind];
    const enabled = canAct && !done && city.coins >= cost;
    return {
      id: `research-${kind}`, label: done ? `${RESEARCH_LABELS[kind]} ✓` : `Investigar: ${RESEARCH_LABELS[kind]}`, enabled,
      reason: lacking(enabled, !canAct ? "La partida terminó." : done ? "Ya investigada." : "Faltan monedas."),
      detail: `${RESEARCH_EFFECTS[kind]} Cuesta ${number(cost)} monedas, una sola vez.`,
    };
  });

  return { stats, actions: [...builds, ...upgrades, repair, sell, ...research], alert };
}
