import type { PhysicalHostBridge } from "../round-session/createPhysicalHostBridge";
import type { CityRoundParams } from "../round-session/applyCityRoundParams";
import type { PhysicalRoundRecord } from "../round-session/createPhysicalRoundSession";
import type { PhysicalSessionOptions } from "../round-session/createPhysicalRoundSession";
import { applyReward, buildBuilding, cityDemand, closeCityRound, createCity, markHydroDamaged, repairHydro, researchTechnology, roundHappiness, roundIncome, sellSurplus, upgradeBuilding, upgradeEffects, upgradeStation } from "./cityModel";
import type { CityResult, CityState } from "./cityModel";
import { crisisRounds, drawCards, roundObjectiveMet } from "./cityRisk";
import { drawGoals, drawOffer, evaluateGoal } from "./gameExtras";
import type { GameStats, GoalId, GoalStatus, OfferId } from "./gameExtras";
import type { BuildingKind, CardId, CityRules, ResearchKind, UpgradeKind } from "./cityRules";

export type CityRoundPlan = Readonly<{ roundIndex: number; crisis: boolean; card: CardId | null; emergency: boolean; params: CityRoundParams }>;
export type CityRoundClose = Readonly<{
  roundIndex: number;
  objectiveMet: boolean;
  income: number;
  surplusKWh: number;
  /** City as it was during the round, so a saved round is shown with the buildings it actually supplied. */
  buildings: Readonly<Record<BuildingKind, number>>;
  crisis: boolean;
  hydroDamaged: boolean;
  populationBefore: number;
  populationAfter: number;
  /** ECO-115: coins paid for a streak of rounds meeting the objective. */
  streakBonus: number;
  /** ECO-116: happiness earned (or lost) in this round. */
  happiness: number;
}>;
/** survived: every round was played without two failures in a row; the mission scorecard still decides victory. */
export type CityGameStatus = "running" | "defeat" | "survived";
export type CityActionBlock = "ROUND_IN_PROGRESS" | "GAME_OVER";
export type CityGameSnapshot = Readonly<{
  city: CityState;
  status: CityGameStatus;
  crisisRounds: readonly number[];
  plan: CityRoundPlan | null;
  lastClose: CityRoundClose | null;
  closes: readonly CityRoundClose[];
  /** ECO-114: card chosen for the next round (before it starts) and the two cards on offer. */
  pendingCard: CardId | null;
  offeredCards: readonly CardId[];
  /** ECO-115 */
  stats: GameStats;
  goals: readonly Readonly<{ id: GoalId; status: GoalStatus }>[];
  streak: number;
  offer: Readonly<{ id: OfferId; taken: boolean }> | null;
  /** ECO-116: battery energy that can still be sold now (above the reserve) and what was already sold for this round. */
  battery: Readonly<{ sellableKWh: number; soldKWh: number }>;
}>;

export type CityGame = Readonly<{
  snapshot: () => CityGameSnapshot;
  /** Computes the parameters of the round in progress from the city and hands them to the bridge. */
  planRound: () => CityRoundPlan;
  /** City actions are allowed between rounds and during a round, which then uses the new city at once. */
  build: (kind: BuildingKind) => CityResult<"INSUFFICIENT_SURPLUS" | CityActionBlock>;
  upgrade: (kind: UpgradeKind) => CityResult<"INSUFFICIENT_COINS" | "MAX_LEVEL" | CityActionBlock>;
  /** ECO-116: upgrade a district (every building of one kind) with coins. */
  upgradeBuilding: (kind: BuildingKind) => CityResult<"INSUFFICIENT_COINS" | "MAX_LEVEL" | "NO_BUILDINGS" | CityActionBlock>;
  repair: () => CityResult<"NOT_DAMAGED" | "INSUFFICIENT_COINS" | CityActionBlock>;
  /** The hydro plant broke at this share of the round (0..1); it stays down until repaired. */
  damageHydro: (atFraction: number) => void;
  /** Live earnings: this share of the round's coins and surplus, from the live projection, only if it meets the objective. */
  accrue: (fraction: number, record: PhysicalRoundRecord) => void;
  /** ECO-114: choose one of the two offered cards (or none) before the round starts; its cost is charged now. */
  chooseCard: (card: CardId | null) => CityResult<"ROUND_IN_PROGRESS" | "NOT_OFFERED" | "INSUFFICIENT_COINS" | CityActionBlock>;
  sell: () => CityResult<"INSUFFICIENT_SURPLUS" | CityActionBlock>;
  /** ECO-116: sell one lot of stored battery energy to the neighbouring town (taken at the start of the round). */
  sellBattery: () => CityResult<"INSUFFICIENT_BATTERY" | CityActionBlock>;
  research: (kind: ResearchKind) => CityResult<"INSUFFICIENT_HAPPINESS" | "ALREADY_RESEARCHED" | CityActionBlock>;
  /** Challenge rewards and penalties. */
  reward: (reward: Readonly<{ coins?: number; population?: number }>) => void;
  /** Crisis demand response, once per crisis round. */
  emergency: () => CityResult<"NO_CRISIS" | "ALREADY_USED" | CityActionBlock>;
  /** ECO-115: accept this round's surprise offer (once). */
  acceptOffer: () => CityResult<"NO_ROUND" | "NO_OFFER" | "ALREADY_TAKEN" | "INSUFFICIENT_COINS" | "INSUFFICIENT_SURPLUS" | CityActionBlock>;
  /** ECO-115: a live challenge ended. */
  recordChallenge: (won: boolean) => void;
  /** Turbine damage risk factor from the round card and research. */
  riskFactor: () => number;
  /** Settles the latest saved round once; calling it again without a new saved round changes nothing. */
  closeRound: () => CityGameSnapshot;
}>;

export function createCityGame(options: Readonly<{
  rules: CityRules;
  seed: number;
  scenario: PhysicalSessionOptions;
  bridge: () => PhysicalHostBridge;
  city?: CityState;
  /** Share of the round already played (0..1), for repairs made during a round. */
  elapsed?: () => number;
}>): CityGame {
  const { rules, seed, scenario, bridge } = options;
  const elapsed = (): number => Math.min(1, Math.max(0, options.elapsed?.() ?? 0));
  const startingDemand = cityDemand(createCity(rules), rules);
  const crises = crisisRounds(seed, rules);
  let city = options.city ?? createCity(rules);
  let status: CityGameSnapshot["status"] = "running";
  let plan: CityRoundPlan | null = null;
  let closes: readonly CityRoundClose[] = [];
  let pendingCard: CardId | null = null;
  const goals = drawGoals(seed);
  let counters = { homesBuilt: 0, soldKWh: 0, damages: 0, challengesWon: 0, bestStreak: 0 };
  let streak = 0;
  let offerTaken = false;
  let offerExtras = { nonCriticalKW: 0, ecologicalM3s: 0 };
  let emergencyUsed = false;
  // Battery sales: for the planned round, and those made between rounds for the next one.
  let batterySaleKWh = 0;
  let pendingBatterySaleKWh = 0;
  const round6 = (value: number): number => Math.round(value * 1e6) / 1e6;
  const sellableBatteryKWh = (): number => Math.max(0, round6(bridge().snapshot().physical.batteryEnergyKWh
    - (plan === null ? pendingBatterySaleKWh : batterySaleKWh) - rules.batteryMarket.reserveKWh));
  const nextRoundIndex = (): number => bridge().snapshot().physical.roundIndex;
  // Live round bookkeeping: hydro downtime as round shares, and what was already earned.
  let downSince: number | null = null;
  let downtime = 0;
  let accrued = { fraction: 0, coins: 0, surplusKWh: 0 };
  const uptime = (): number => Math.min(1, Math.max(0, 1 - downtime - (downSince === null ? 0 : 1 - downSince)));

  const snapshot = (): CityGameSnapshot => ({
    city, status, crisisRounds: crises, plan, lastClose: closes.at(-1) ?? null, closes, pendingCard, offeredCards: drawCards(seed, nextRoundIndex()),
    stats: stats(), goals: goals.map((id) => ({ id, status: evaluateGoal(id, stats()) })), streak,
    offer: plan === null ? null : (() => { const id = drawOffer(seed, plan.roundIndex); return id === null ? null : { id, taken: offerTaken }; })(),
    battery: { sellableKWh: sellableBatteryKWh(), soldKWh: plan === null ? pendingBatterySaleKWh : batterySaleKWh },
  });
  function stats(): GameStats {
    return {
      ...counters, research: Object.values(city.research).filter(Boolean).length, population: city.population,
      finished: status !== "running",
    };
  }
  const evaluate = (record: PhysicalRoundRecord, params: CityRoundParams): Readonly<{ objectiveMet: boolean; surplusKWh: number }> => {
    const { criticalDemandKW, nonCriticalDemandKW } = params;
    const { criticalServedKW, nonCriticalServedKW, curtailmentKW } = record.dispatch;
    return {
      objectiveMet: roundObjectiveMet({
        criticalServedKW, criticalDemandKW, totalServedKW: criticalServedKW + nonCriticalServedKW, totalDemandKW: criticalDemandKW + nonCriticalDemandKW,
      }, rules),
      // Only spare energy that was neither served nor stored can be spent on construction (no double counting).
      surplusKWh: Math.max(0, curtailmentKW) * ((record.endSimulatedS - record.startSimulatedS) / 3600),
    };
  };
  const planRound = (): CityRoundPlan => {
    const roundIndex = bridge().snapshot().physical.roundIndex;
    const card = plan !== null && plan.roundIndex === roundIndex ? plan.card : pendingCard;
    if (plan === null || plan.roundIndex !== roundIndex) {
      downSince = city.hydroDamaged ? 0 : null;
      downtime = 0;
      accrued = { fraction: 0, coins: 0, surplusKWh: 0 };
      emergencyUsed = false;
      pendingCard = null;
      offerTaken = false;
      offerExtras = { nonCriticalKW: 0, ecologicalM3s: 0 };
      batterySaleKWh = pendingBatterySaleKWh;
      pendingBatterySaleKWh = 0;
    }
    const effect = card === null ? null : rules.cards[card];
    const { research } = city;
    const fx = rules.researchEffects;
    const round = scenario.rounds[roundIndex];
    if (round === undefined) throw new Error("No round to plan.");
    const demand = cityDemand(city, rules);
    const crisis = crises.includes(roundIndex);
    const factor = crisis ? (emergencyUsed ? rules.emergencyCrisisMultiplier : rules.crisis.demandMultiplier) : 1;
    const pvFactor = (effect?.pvFactor ?? 1) * (research.bifacial ? fx.bifacialPvFactor : 1) * (research.solarTracker ? fx.solarTrackerPvFactor : 1);
    const effects = upgradeEffects(city, rules);
    plan = {
      roundIndex, crisis, card, emergency: emergencyUsed,
      params: {
        criticalDemandKW: (round.criticalDemandKW + demand.criticalKW - startingDemand.criticalKW) * factor * (effect?.criticalDemandFactor ?? 1)
          * (research.insulation ? fx.insulationCriticalFactor : 1),
        nonCriticalDemandKW: (round.nonCriticalDemandKW + demand.nonCriticalKW - startingDemand.nonCriticalKW) * factor
          * (effect?.nonCriticalDemandFactor ?? 1) * (research.smartGrid ? fx.smartGridNonCriticalFactor : 1) + offerExtras.nonCriticalKW,
        pvAreaM2: round.pv.areaM2 * effects.pvAreaMultiplier * pvFactor,
        pvCapacityJK: round.pv.capacityJK * effects.pvAreaMultiplier * pvFactor,
        hydroEfficiency: Math.min(1, round.hydro.efficiency + effects.hydroEfficiencyBonus + (research.kaplan ? fx.kaplanHydroEfficiencyBonus : 0)),
        ...((effect?.ecologicalExtraM3s ?? 0) + offerExtras.ecologicalM3s > 0 ? { ecologicalExtraM3s: (effect?.ecologicalExtraM3s ?? 0) + offerExtras.ecologicalM3s } : {}),
        ...(research.lithium ? { batteryEfficiency: { charge: fx.lithiumChargeEfficiency, discharge: fx.lithiumDischargeEfficiency } } : {}),
        hydroUptimeFraction: uptime(),
        batteryCapacityBonusKWh: effects.batteryCapacityBonusKWh,
        ...(batterySaleKWh > 0 ? { batterySaleKWh } : {}),
      },
    };
    bridge().planRound(plan.params);
    return plan;
  };
  const apply = <Reason extends string>(action: () => CityResult<Reason>): CityResult<Reason | CityActionBlock> => {
    if (status !== "running") return { ok: false, reason: "GAME_OVER" };
    const wasDamaged = city.hydroDamaged;
    const result = action();
    if (!result.ok) return result;
    city = result.city;
    if (plan !== null) {
      if (wasDamaged && !city.hydroDamaged && downSince !== null) {
        downtime += Math.max(0, elapsed() - downSince);
        downSince = null;
      }
      planRound();
    }
    return result;
  };

  return {
    snapshot,
    planRound,
    build: (kind) => {
      const result = apply(() => buildBuilding(city, kind, rules));
      if (result.ok && kind === "residential") counters = { ...counters, homesBuilt: counters.homesBuilt + 1 };
      return result;
    },
    upgrade: (kind) => apply(() => upgradeStation(city, kind, rules)),
    upgradeBuilding: (kind) => apply(() => upgradeBuilding(city, kind, rules)),
    sellBattery() {
      if (status !== "running") return { ok: false, reason: "GAME_OVER" };
      const { lotKWh, coinsPerLot } = rules.batteryMarket;
      if (sellableBatteryKWh() + 1e-9 < lotKWh) return { ok: false, reason: "INSUFFICIENT_BATTERY" };
      if (plan === null) pendingBatterySaleKWh = round6(pendingBatterySaleKWh + lotKWh);
      else batterySaleKWh = round6(batterySaleKWh + lotKWh);
      city = { ...city, coins: round6(city.coins + coinsPerLot) };
      counters = { ...counters, soldKWh: round6(counters.soldKWh + lotKWh) };
      if (plan !== null) planRound();
      return { ok: true, city };
    },
    repair: () => apply(() => repairHydro(city, rules)),
    sell: () => {
      const result = apply(() => sellSurplus(city, rules));
      if (result.ok) counters = { ...counters, soldKWh: Math.round((counters.soldKWh + rules.market.lotKWh) * 1e6) / 1e6 };
      return result;
    },
    research: (kind) => apply(() => researchTechnology(city, kind, rules)),
    chooseCard(card) {
      if (status !== "running") return { ok: false, reason: "GAME_OVER" };
      if (plan !== null) return { ok: false, reason: "ROUND_IN_PROGRESS" };
      if (card !== null && !drawCards(seed, nextRoundIndex()).includes(card)) return { ok: false, reason: "NOT_OFFERED" };
      const refund = pendingCard === null ? 0 : -rules.cards[pendingCard].coinsNow;
      const cost = card === null ? 0 : -rules.cards[card].coinsNow;
      if (city.coins + refund < cost) return { ok: false, reason: "INSUFFICIENT_COINS" };
      city = { ...city, coins: Math.round((city.coins + refund - cost) * 1e6) / 1e6 };
      pendingCard = card;
      return { ok: true, city };
    },
    reward(reward) { city = applyReward(city, reward); },
    recordChallenge(won) { if (won) counters = { ...counters, challengesWon: counters.challengesWon + 1 }; },
    acceptOffer() {
      if (status !== "running") return { ok: false, reason: "GAME_OVER" };
      if (plan === null) return { ok: false, reason: "NO_ROUND" };
      const offer = drawOffer(seed, plan.roundIndex);
      if (offer === null) return { ok: false, reason: "NO_OFFER" };
      if (offerTaken) return { ok: false, reason: "ALREADY_TAKEN" };
      const deal = rules.offers;
      if (offer === "buy-energy") {
        if (city.coins < deal.energyCoins) return { ok: false, reason: "INSUFFICIENT_COINS" };
        city = { ...city, coins: round6(city.coins - deal.energyCoins), surplusKWh: round6(city.surplusKWh + deal.energyKWh) };
      } else if (offer === "sell-neighbor") {
        if (city.surplusKWh + 1e-9 < deal.energyKWh) return { ok: false, reason: "INSUFFICIENT_SURPLUS" };
        city = { ...city, coins: round6(city.coins + deal.energyCoins), surplusKWh: round6(Math.max(0, city.surplusKWh - deal.energyKWh)) };
        counters = { ...counters, soldKWh: round6(counters.soldKWh + deal.energyKWh) };
      } else if (offer === "investor") {
        city = { ...city, coins: round6(city.coins + deal.investorCoins) };
        offerExtras = { ...offerExtras, nonCriticalKW: deal.investorNonCriticalKW };
      } else {
        city = { ...city, coins: round6(city.coins + deal.greenCoins) };
        offerExtras = { ...offerExtras, ecologicalM3s: deal.greenExtraM3s };
      }
      offerTaken = true;
      planRound();
      return { ok: true, city };
    },
    emergency() {
      if (status !== "running") return { ok: false, reason: "GAME_OVER" };
      if (plan === null || !plan.crisis) return { ok: false, reason: "NO_CRISIS" };
      if (emergencyUsed) return { ok: false, reason: "ALREADY_USED" };
      emergencyUsed = true;
      planRound();
      return { ok: true, city };
    },
    riskFactor: () => (plan?.card === null || plan === null ? 1 : rules.cards[plan.card].damageRiskFactor) * (city.research.kaplan ? rules.researchEffects.kaplanDamageRiskFactor : 1),
    damageHydro(atFraction) {
      if (plan === null || city.hydroDamaged) return;
      city = markHydroDamaged(city);
      counters = { ...counters, damages: counters.damages + 1 };
      downSince = Math.min(1, Math.max(0, atFraction));
      planRound();
    },
    accrue(fraction, record) {
      if (plan === null || status !== "running") return;
      const share = Math.min(Math.max(0, fraction), 1 - accrued.fraction);
      if (share <= 0) return;
      const { objectiveMet, surplusKWh } = evaluate(record, plan.params);
      const coins = objectiveMet ? roundIncome(city, rules) * share : 0;
      const banked = objectiveMet ? surplusKWh * share : 0;
      accrued = { fraction: accrued.fraction + share, coins: accrued.coins + coins, surplusKWh: accrued.surplusKWh + banked };
      city = { ...city, coins: Math.round((city.coins + coins) * 1e6) / 1e6, surplusKWh: Math.round((city.surplusKWh + banked) * 1e6) / 1e6 };
    },
    closeRound() {
      const state = bridge().snapshot().physical;
      if (state.history.length <= closes.length) return snapshot();
      const index = state.history.length - 1;
      const record = state.history[index];
      if (record === undefined || plan === null || plan.roundIndex !== index || index !== closes.length) throw new Error("No planned round to settle.");
      const { objectiveMet, surplusKWh: roundSurplusKWh } = evaluate(record, plan.params);
      // Settle only what was not already earned live during the round.
      const remaining = 1 - accrued.fraction;
      const settledSurplusKWh = roundSurplusKWh * remaining;
      const during = city;
      const cardBonus = objectiveMet && plan.card !== null ? rules.cards[plan.card].coinsOnSuccess : 0;
      const { criticalDemandKW } = plan.params;
      const happiness = roundHappiness({
        objectiveMet, turbineM3s: record.generation.hydro.turbineM3s,
        criticalCoverage: criticalDemandKW > 0 ? record.dispatch.criticalServedKW / criticalDemandKW : 1,
      }, rules);
      const closed = closeCityRound(city, { objectiveMet, surplusKWh: settledSurplusKWh, incomeShare: remaining, happiness }, rules);
      const surplusKWh = accrued.surplusKWh + settledSurplusKWh;
      streak = objectiveMet ? streak + 1 : 0;
      counters = { ...counters, bestStreak: Math.max(counters.bestStreak, streak) };
      const streakBonus = objectiveMet && streak > 0 && streak % rules.streakBonus.every === 0 ? rules.streakBonus.coins : 0;
      city = cardBonus + streakBonus > 0 ? applyReward(closed.city, { coins: cardBonus + streakBonus }) : closed.city;
      status = closed.status === "defeat" ? "defeat" : index + 1 >= scenario.rounds.length ? "survived" : "running";
      closes = [...closes, {
        roundIndex: index, objectiveMet, income: accrued.coins + closed.income, surplusKWh, buildings: during.buildings, crisis: plan.crisis,
        hydroDamaged: during.hydroDamaged, populationBefore: during.population, populationAfter: city.population, streakBonus,
        happiness: city.happiness - (during.happiness ?? 0),
      }];
      plan = null;
      return snapshot();
    },
  };
}
