import { createCityGame } from "../application/city/createCityGame";
import type { CityGame, CityGameSnapshot } from "../application/city/createCityGame";
import { rollHydroDamage } from "../application/city/cityRisk";
import { resolveCityGameOutcome } from "../application/city/resolveCityGameOutcome";
import type { CityGameOutcome } from "../application/city/resolveCityGameOutcome";
import type { HydroDamageRoll } from "../application/city/cityRisk";
import type { ChallengeLive } from "../application/city/challenges";
import type { BuildingKind, CityRules, UpgradeKind, ResearchKind, CardId } from "../application/city/cityRules";
import type { PhysicalHostBridge } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalRoundRecord, PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import type { RoundClockPhase } from "../application/round-session/createRoundClock";
import { createCityPanelViewModel } from "./createCityPanelViewModel";
import type { CityActionId } from "./createCityPanelViewModel";
import { renderCityPanel } from "./renderCityPanel";
import { createRoundCardsViewModel, CARD_TEXT } from "./createRoundCardsViewModel";
import { renderRoundCards } from "./renderRoundCards";
import type { RoundCardsTargets } from "./renderRoundCards";
import type { SceneCity } from "./createGridSceneViewModel";
import { createGoalsViewModel } from "./createGameFeelViewModel";
import type { GoalsViewModel } from "./createGameFeelViewModel";

/** ECO-115 S4: the three side goals with their stars. */
function renderGoals(model: GoalsViewModel): void {
  const list = document.querySelector<HTMLElement>("#goals-list");
  const summary = document.querySelector<HTMLElement>("#goals-summary");
  if (list === null || summary === null) return;
  summary.textContent = `· ${model.summary}`;
  const key = model.items.map(({ id, status }) => `${id}:${status}`).join(",");
  if (list.dataset.key === key) return;
  list.dataset.key = key;
  list.replaceChildren(...model.items.map(({ id, mark, text, status }) => {
    const item = document.createElement("li");
    item.dataset.goal = id;
    item.dataset.status = status;
    item.textContent = `${mark} ${text}`;
    return item;
  }));
}
import type { CityPanelTargets } from "./renderCityPanel";

export type CityMount = Readonly<{
  startRound: () => void;
  afterRound: () => boolean;
  roll: (input: Readonly<{ requestedM3s: number; sustainedMs: number; survivedRisk: number; escalation: number }>) => HydroDamageRoll;
  damaged: (uptimeFraction: number) => void;
  thresholdM3s: number;
  windowMs: number;
  objective: CityRules["objective"];
  /** City drawn in the scene: the saved round's buildings (plus newer ones) or the current city. */
  sceneCity: (roundIndex: number, saved: boolean) => SceneCity;
  /** exodus when two failed rounds in a row ended the game early. */
  ending: () => "exodus" | null;
  seed: () => number;
  snapshot: () => CityGameSnapshot;
  outcome: () => CityGameOutcome;
  rules: CityRules;
  /** ECO-115 */
  acceptOffer: () => boolean;
  recordChallenge: (won: boolean) => void;
  /** ECO-114: live metrics for challenges, rewards and the crisis emergency. */
  liveMetrics: (record: PhysicalRoundRecord) => ChallengeLive | null;
  reward: (reward: Readonly<{ coins?: number; population?: number }>) => void;
  emergency: () => boolean;
  crisisNow: () => boolean;
  /** Live earnings for this share of the round, from the live projection. */
  accrue: (fraction: number, record: PhysicalRoundRecord) => void;
  render: () => void;
  reset: () => void;
}>;

const REASONS = {
  INSUFFICIENT_SURPLUS: "Falta energía excedente.",
  INSUFFICIENT_COINS: "Faltan monedas.",
  INSUFFICIENT_HAPPINESS: "Falta felicidad: se gana cumpliendo el objetivo de energía y cuidando el río.",
  INSUFFICIENT_BATTERY: "La batería no tiene energía para vender por encima de su reserva.",
  NO_BUILDINGS: "Aún no hay edificios de ese tipo para mejorar.",
  MAX_LEVEL: "Ya está en el nivel máximo.",
  NOT_DAMAGED: "La hidroeléctrica no está dañada.",
  ALREADY_RESEARCHED: "Esa tecnología ya está investigada.",
  NOT_OFFERED: "Esa carta no está disponible en esta ronda.",
  NO_CRISIS: "La emergencia solo sirve en una ronda de crisis.",
  NO_ROUND: "La oferta solo vale durante la ronda.",
  NO_OFFER: "No hay oferta en esta ronda.",
  ALREADY_TAKEN: "La oferta ya se aceptó.",
  ALREADY_USED: "La emergencia ya se usó en esta ronda.",
  ROUND_IN_PROGRESS: "Solo se construye, mejora o repara entre rondas.",
  GAME_OVER: "La partida terminó; reinicien para jugar otra.",
} as const;
const DONE = {
  "build-residential": "Construyeron una vivienda.", "build-commercial": "Construyeron una zona comercial.", "build-industrial": "Construyeron una zona industrial.",
  "improve-residential": "Mejoraron las viviendas: caben más personas.", "improve-commercial": "Mejoraron los comercios: dan más monedas.",
  "improve-industrial": "Mejoraron las industrias: dan más monedas.",
  "upgrade-pv": "Mejoraron la fotovoltaica.", "upgrade-hydro": "Mejoraron la hidroeléctrica.", "upgrade-battery": "Mejoraron la batería.", "repair-hydro": "Repararon la hidroeléctrica.",
  "sell-surplus": "Vendieron excedente a la ciudad vecina.", "sell-battery": "Vendieron energía de la batería al pueblo vecino.",
  "research-bifacial": "Investigaron paneles bifaciales.", "research-kaplan": "Investigaron la turbina Kaplan.",
  "research-lithium": "Investigaron la batería de litio.", "research-smartGrid": "Investigaron la red inteligente.",
  "research-insulation": "Investigaron el aislamiento de viviendas.", "research-solarTracker": "Investigaron los seguidores solares.",
} as const satisfies Record<CityActionId, string>;

export function mountCityGame(options: Readonly<{
  targets: CityPanelTargets;
  rules: CityRules;
  scenario: () => PhysicalSessionOptions;
  bridge: () => PhysicalHostBridge;
  phase: () => RoundClockPhase;
  seed: () => number;
  /** Share of the round in progress already played (0..1). */
  elapsed: () => number;
  onChange: () => void;
  cards?: RoundCardsTargets | null;
}>): CityMount {
  const { targets, rules, scenario, bridge, phase, seed, elapsed, onChange, cards } = options;
  let currentSeed = seed();
  const create = (): CityGame => createCityGame({ rules, seed: currentSeed, scenario: scenario(), bridge, elapsed });
  let game = create();

  const outcome = (): CityGameOutcome => {
    const { physical } = bridge().snapshot();
    return resolveCityGameOutcome({
      cityStatus: game.snapshot().status, scorecardOutcome: physical.scorecard.outcome,
      roundsResolved: physical.history.length, expectedRounds: scenario().rounds.length,
    });
  };
  const render = (): void => {
    renderCityPanel(targets, createCityPanelViewModel({
      game: game.snapshot(), rules, phase: phase(), roundIndex: bridge().snapshot().physical.roundIndex, outcome: outcome(), seed: currentSeed,
    }));
    if (cards) renderRoundCards(cards, createRoundCardsViewModel({ game: game.snapshot(), rules, phase: phase() }));
    renderGoals(createGoalsViewModel(game.snapshot()));
  };
  const act = (id: CityActionId): void => {
    const [kind, name] = id.split("-") as ["build" | "improve" | "upgrade" | "repair" | "sell" | "research", string];
    const result = kind === "build" ? game.build(name as BuildingKind)
      : kind === "improve" ? game.upgradeBuilding(name as BuildingKind)
      : kind === "upgrade" ? game.upgrade(name as UpgradeKind)
        : kind === "sell" ? (name === "battery" ? game.sellBattery() : game.sell())
          : kind === "research" ? game.research(name as ResearchKind)
            : game.repair();
    targets.message.textContent = result.ok ? DONE[id] : REASONS[result.reason];
    onChange();
  };
  const choose = (card: CardId | null): void => {
    const result = game.chooseCard(card);
    targets.message.textContent = result.ok
      ? card === null ? "Jugarán la próxima ronda sin carta." : `Eligieron la carta «${CARD_TEXT[card].title}».`
      : REASONS[result.reason];
    onChange();
  };
  cards?.options.forEach(({ button }) => { button.addEventListener("click", () => { choose((button.dataset.card ?? null) as CardId | null); }); });
  cards?.none.addEventListener("click", () => { choose(null); });
  for (const [id, { button }] of Object.entries(targets.actions) as [CityActionId, CityPanelTargets["actions"][CityActionId]][]) {
    button.addEventListener("click", () => { act(id); });
  }

  return {
    startRound() { game.planRound(); },
    afterRound() { return game.closeRound().status === "defeat"; },
    roll: (input) => rollHydroDamage({ seed: currentSeed, roundIndex: bridge().snapshot().physical.roundIndex, riskFactor: game.riskFactor(), ...input }, rules),
    damaged(uptimeFraction) {
      game.damageHydro(uptimeFraction);
      onChange();
    },
    thresholdM3s: rules.damage.nominalM3s * 0.5,
    windowMs: rules.damage.sustainedMs,
    objective: rules.objective,
    rules,
    sceneCity(roundIndex, saved) {
      const snapshot = game.snapshot();
      const close = saved ? snapshot.closes[roundIndex] : undefined;
      if (close === undefined) {
        return {
          buildings: snapshot.city.buildings, hydroDamaged: snapshot.city.hydroDamaged, crisis: snapshot.crisisRounds.includes(roundIndex),
          upgrades: snapshot.city.upgrades, research: snapshot.city.research,
        };
      }
      const fresh = {
        residential: Math.max(0, snapshot.city.buildings.residential - close.buildings.residential),
        commercial: Math.max(0, snapshot.city.buildings.commercial - close.buildings.commercial),
        industrial: Math.max(0, snapshot.city.buildings.industrial - close.buildings.industrial),
      };
      return { buildings: close.buildings, hydroDamaged: close.hydroDamaged, crisis: close.crisis, fresh, upgrades: snapshot.city.upgrades, research: snapshot.city.research };
    },
    ending: () => (game.snapshot().status === "defeat" ? "exodus" : null),
    seed: () => currentSeed,
    snapshot: () => game.snapshot(),
    outcome,
    accrue: (fraction, record) => { game.accrue(fraction, record); },
    liveMetrics(record) {
      const plan = game.snapshot().plan;
      if (plan === null) return null;
      const { criticalDemandKW, nonCriticalDemandKW } = plan.params;
      const { criticalServedKW, nonCriticalServedKW, soc } = record.dispatch;
      const total = criticalDemandKW + nonCriticalDemandKW;
      const criticalCoverage = criticalDemandKW > 0 ? criticalServedKW / criticalDemandKW : 1;
      const totalCoverage = total > 0 ? (criticalServedKW + nonCriticalServedKW) / total : 1;
      return {
        criticalCoverage, totalCoverage, soc,
        objectiveMet: criticalCoverage >= rules.objective.criticalCoverage - 1e-9 && totalCoverage >= rules.objective.totalCoverage - 1e-9,
      };
    },
    reward(reward) { game.reward(reward); onChange(); },
    acceptOffer() {
      const result = game.acceptOffer();
      targets.message.textContent = result.ok ? "Aceptaron la oferta." : REASONS[result.reason];
      onChange();
      return result.ok;
    },
    recordChallenge(won) { game.recordChallenge(won); },
    emergency() { const ok = game.emergency().ok; onChange(); return ok; },
    crisisNow: () => game.snapshot().plan?.crisis === true,
    render,
    reset() {
      currentSeed = seed();
      game = create();
      targets.message.textContent = "";
    },
  };
}
