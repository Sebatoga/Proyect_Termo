import type { CardId, CityRules } from "../application/city/cityRules";
import type { CityGameSnapshot } from "../application/city/createCityGame";
import type { RoundClockPhase } from "../application/round-session/createRoundClock";

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });

export const CARD_TEXT: Readonly<Record<CardId, Readonly<{ title: string; effect: string; icon: string }>>> = {
  "industrial-contract": { icon: "🏭", title: "Contrato industrial", effect: "La industria trabaja horas extra: demanda no crítica +20 %." },
  "saving-campaign": { icon: "💡", title: "Campaña de ahorro", effect: "Los vecinos apagan lo que no usan: demanda no crítica −15 %." },
  "protected-river": { icon: "🐟", title: "Río protegido", effect: "Dejan 0,5 m³/s más de caudal ecológico para los peces." },
  "night-fair": { icon: "🎡", title: "Feria en la plaza", effect: "Luces y música: toda la demanda +10 %." },
  "preventive-maintenance": { icon: "🔧", title: "Mantenimiento preventivo", effect: "Revisan la turbina: la mitad de riesgo de avería." },
  "panel-cleaning": { icon: "🧽", title: "Limpieza de paneles", effect: "Paneles sin polvo: +10 % de energía solar." },
};

export type RoundCardOption = Readonly<{ id: CardId; title: string; detail: string; selected: boolean; enabled: boolean }>;
export type RoundCardsViewModel = Readonly<{ visible: boolean; status: string; cards: readonly RoundCardOption[]; noneSelected: boolean }>;

/** ECO-114 S5: two seeded cards are offered before each round; the choice is optional and locks when the round starts. */
export function createRoundCardsViewModel(input: Readonly<{ game: CityGameSnapshot; rules: CityRules; phase: RoundClockPhase }>): RoundCardsViewModel {
  const { game, rules, phase } = input;
  const visible = game.status === "running" && (phase === "ready" || phase === "review") && game.plan === null;
  const current = game.pendingCard === null ? 0 : -rules.cards[game.pendingCard].coinsNow;
  const cards = game.offeredCards.map((id): RoundCardOption => {
    const effect = rules.cards[id];
    const terms = [
      effect.coinsNow < 0 ? `Cuesta ${number(-effect.coinsNow)} monedas ahora.` : "",
      effect.coinsOnSuccess > 0 ? `Si cumplen el objetivo: +${number(effect.coinsOnSuccess)} monedas.` : "",
    ].filter(Boolean).join(" ");
    const selected = game.pendingCard === id;
    const affordable = game.city.coins + current >= -effect.coinsNow;
    return { id, title: `${CARD_TEXT[id].icon} ${CARD_TEXT[id].title}`, detail: `${CARD_TEXT[id].effect} ${terms}`.trim(), selected, enabled: visible && (selected || affordable) };
  });
  const chosen = game.pendingCard === null ? null : CARD_TEXT[game.pendingCard].title;
  return {
    visible, cards, noneSelected: game.pendingCard === null,
    status: chosen === null ? "Pueden elegir una carta para la próxima ronda (opcional)." : `Carta elegida: ${chosen}. Se aplica al iniciar la ronda.`,
  };
}
