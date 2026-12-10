import { describe, expect, it } from "vitest";
import { createCity } from "../src/application/city/cityModel";
import { defaultCityRules as rules } from "../src/application/city/cityRules";
import type { CityGameSnapshot } from "../src/application/city/createCityGame";
import { createGoalsViewModel, createOfferViewModel } from "../src/console/createGameFeelViewModel";

const game = (patch: Partial<CityGameSnapshot> = {}): CityGameSnapshot => ({
  city: createCity(rules), status: "running", crisisRounds: [], plan: null, lastClose: null, closes: [], pendingCard: null, offeredCards: [],
  stats: { homesBuilt: 0, soldKWh: 0, damages: 0, research: 0, challengesWon: 0, bestStreak: 0, population: 20, finished: false },
  goals: [{ id: "homes3", status: "met" }, { id: "noDamage", status: "failed" }, { id: "sell05", status: "pending" }], streak: 0, offer: null, battery: { sellableKWh: 0, soldKWh: 0 }, ...patch,
});

describe("side goals view (ECO-115 S4)", () => {
  it("shows a star per met goal, an empty star when pending and a cross when failed", () => {
    const model = createGoalsViewModel(game());
    expect(model.items.map(({ mark }) => mark)).toEqual(["★", "✗", "☆"]);
    expect(model.items[0]?.text).toBe("Construir 3 viviendas");
    expect(model.summary).toBe("1 de 3 estrellas");
  });
});

describe("surprise offer view (ECO-115 S7)", () => {
  const offered = game({ offer: { id: "buy-energy", taken: false } });
  it("opens from 45 s to 55 s of a running round with a countdown", () => {
    expect(createOfferViewModel({ game: offered, elapsedMs: 44_000, dismissed: false, running: true }).visible).toBe(false);
    const open = createOfferViewModel({ game: offered, elapsedMs: 47_500, dismissed: false, running: true });
    expect(open).toMatchObject({ visible: true, timer: "Deciden en 8 s" });
    expect(open.text).toContain("0,2 kWh");
    expect(createOfferViewModel({ game: offered, elapsedMs: 55_000, dismissed: false, running: true }).visible).toBe(false);
  });
  it("closes once taken or rejected and never shows without an offer", () => {
    expect(createOfferViewModel({ game: game({ offer: { id: "buy-energy", taken: true } }), elapsedMs: 50_000, dismissed: false, running: true }).visible).toBe(false);
    expect(createOfferViewModel({ game: offered, elapsedMs: 50_000, dismissed: true, running: true }).visible).toBe(false);
    expect(createOfferViewModel({ game: game(), elapsedMs: 50_000, dismissed: false, running: true }).visible).toBe(false);
  });
});
