import type { CityGameSnapshot } from "../application/city/createCityGame";
import type { GoalId, OfferId } from "../application/city/gameExtras";

export const GOAL_TEXT: Readonly<Record<GoalId, string>> = {
  homes3: "Construir 3 viviendas", noDamage: "Terminar sin averías en la turbina", sell05: "Vender 0,5 kWh a la ciudad vecina",
  research1: "Investigar una tecnología", challenges3: "Ganar 3 retos", pop30: "Terminar con 30 habitantes o más", streak3: "Cumplir 3 rondas seguidas",
};
export const OFFER_TEXT: Readonly<Record<OfferId, string>> = {
  "buy-energy": "🤝 Un vecino ofrece 0,2 kWh de excedente por 3 monedas. ¿Aceptan?",
  "sell-neighbor": "🏘 La ciudad vecina necesita energía: les compra 0,2 kWh de excedente por 3 monedas. ¿Aceptan?",
  investor: "💼 Un inversionista da 6 monedas si aceptan una fábrica temporal: +5 kW de demanda no crítica esta ronda.",
  "green-donation": "🌿 Una fundación ambiental dona 3 monedas si dejan 0,3 m³/s más en el río esta ronda.",
};

export type GoalsViewModel = Readonly<{ items: readonly Readonly<{ id: GoalId; mark: "★" | "☆" | "✗"; text: string; status: string }>[]; summary: string }>;

/** ECO-115 S4: the three side goals of the game with a star each. */
export function createGoalsViewModel(game: CityGameSnapshot): GoalsViewModel {
  const items = game.goals.map(({ id, status }) => ({
    id, text: GOAL_TEXT[id], status,
    mark: status === "met" ? "★" as const : status === "failed" ? "✗" as const : "☆" as const,
  }));
  const stars = items.filter(({ status }) => status === "met").length;
  return { items, summary: `${stars} de ${items.length} estrellas` };
}

export type OfferViewModel = Readonly<{ visible: boolean; text: string; timer: string; canAccept: boolean }>;
export const OFFER_AT_MS = 45_000;
export const OFFER_WINDOW_MS = 10_000;

/** ECO-115 S7: a surprise offer is open for 10 s from 45 s into the round; no answer means no. */
export function createOfferViewModel(input: Readonly<{ game: CityGameSnapshot; elapsedMs: number; dismissed: boolean; running: boolean }>): OfferViewModel {
  const { game, elapsedMs, dismissed, running } = input;
  const offer = game.offer;
  const open = running && offer !== null && !offer.taken && !dismissed && elapsedMs >= OFFER_AT_MS && elapsedMs < OFFER_AT_MS + OFFER_WINDOW_MS;
  if (!open || offer === null) return { visible: false, text: "", timer: "", canAccept: false };
  const left = Math.ceil((OFFER_AT_MS + OFFER_WINDOW_MS - elapsedMs) / 1000);
  return { visible: true, text: OFFER_TEXT[offer.id], timer: `Deciden en ${left} s`, canAccept: true };
}
