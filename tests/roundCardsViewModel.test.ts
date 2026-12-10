import { describe, expect, it } from "vitest";
import { createCity } from "../src/application/city/cityModel";
import { defaultCityRules as rules } from "../src/application/city/cityRules";
import type { CityGameSnapshot } from "../src/application/city/createCityGame";
import { createRoundCardsViewModel } from "../src/console/createRoundCardsViewModel";

const snapshot = (patch: Partial<CityGameSnapshot> = {}): CityGameSnapshot => ({
  city: createCity(rules), status: "running", crisisRounds: [], plan: null, lastClose: null, closes: [],
  pendingCard: null, offeredCards: ["saving-campaign", "protected-river"], stats: { homesBuilt: 0, soldKWh: 0, damages: 0, research: 0, challengesWon: 0, bestStreak: 0, population: 20, finished: false }, goals: [], streak: 0, offer: null, battery: { sellableKWh: 0, soldKWh: 0 }, ...patch,
});

describe("round cards view (ECO-114 S5)", () => {
  it("offers the two seeded cards before a round with their effect, cost and reward", () => {
    const model = createRoundCardsViewModel({ game: snapshot({ city: { ...createCity(rules), coins: 3 } }), rules, phase: "ready" });

    expect(model.visible).toBe(true);
    expect(model.cards.map(({ id }) => id)).toEqual(["saving-campaign", "protected-river"]);
    expect(model.cards[0]?.detail).toContain("Cuesta 2 monedas");
    expect(model.cards[1]?.detail).toContain("+4 monedas");
    expect(model.cards.every(({ enabled }) => enabled)).toBe(true);
    expect(model.noneSelected).toBe(true);
  });

  it("disables a card the group cannot pay for and hides the choice while a round runs", () => {
    expect(createRoundCardsViewModel({ game: snapshot(), rules, phase: "ready" }).cards[0]?.enabled).toBe(false);
    expect(createRoundCardsViewModel({ game: snapshot(), rules, phase: "running" }).visible).toBe(false);
  });

  it("marks the chosen card", () => {
    const model = createRoundCardsViewModel({ game: snapshot({ pendingCard: "protected-river" }), rules, phase: "review" });
    expect(model.cards[1]?.selected).toBe(true);
    expect(model.status).toContain("Río protegido");
  });
});
