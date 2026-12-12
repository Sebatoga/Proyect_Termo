import { describe, expect, it } from "vitest";
import { createCity } from "../src/application/city/cityModel";
import type { CityState } from "../src/application/city/cityModel";
import { defaultCityRules } from "../src/application/city/cityRules";
import type { CityGameSnapshot, CityRoundClose } from "../src/application/city/createCityGame";
import type { CityGameOutcome } from "../src/application/city/resolveCityGameOutcome";
import type { RoundClockPhase } from "../src/application/round-session/createRoundClock";
import { createCityPanelViewModel } from "../src/console/createCityPanelViewModel";

const rules = defaultCityRules;
type PanelOptions = Partial<{
  phase: RoundClockPhase; status: CityGameSnapshot["status"]; crisisRounds: readonly number[]; roundIndex: number;
  outcome: CityGameOutcome; seed: number; closes: readonly CityRoundClose[];
}>;
const panel = (patch: Partial<CityState> = {}, options: PanelOptions = {}) =>
  createCityPanelViewModel({
    game: {
      city: { ...createCity(rules), ...patch }, status: options.status ?? "running", crisisRounds: options.crisisRounds ?? [], plan: null,
      lastClose: options.closes?.at(-1) ?? null, closes: options.closes ?? [], pendingCard: null, offeredCards: [], stats: { homesBuilt: 0, soldKWh: 0, damages: 0, research: 0, challengesWon: 0, bestStreak: 0, population: 20, finished: false }, goals: [], streak: 0, offer: null, battery: { sellableKWh: 0, soldKWh: 0 },
    },
    rules, phase: options.phase ?? "ready", roundIndex: options.roundIndex ?? 0,
    ...(options.outcome === undefined ? {} : { outcome: options.outcome }),
    ...(options.seed === undefined ? {} : { seed: options.seed }),
  });
const close: CityRoundClose = {
  roundIndex: 0, objectiveMet: true, income: 8, surplusKWh: 0.12, buildings: { residential: 2, commercial: 1, industrial: 1 },
  crisis: false, hydroDamaged: false, populationBefore: 20, populationAfter: 24, streakBonus: 0, happiness: 3,
};
const action = (model: ReturnType<typeof panel>, id: string) => {
  const found = model.actions.find((item) => item.id === id);
  if (found === undefined) throw new Error(`no action ${id}`);
  return found;
};

describe("city panel", () => {
  it("shows people, coins, surplus, buildings and the extra demand of the city", () => {
    const model = panel({ coins: 3, surplusKWh: 0.5 });

    expect(model.stats.map(({ id }) => id)).toEqual(["population", "coins", "happiness", "surplus", "buildings", "demand", "streak", "happy"]);
    expect(model.stats.find(({ id }) => id === "population")?.value).toContain("20");
    expect(model.stats.find(({ id }) => id === "buildings")?.value).toBe("2 viviendas, 1 comercio, 1 industria");
  });

  it("lets the group build before, during and between rounds, only with enough surplus energy (ECO-113 S2)", () => {
    expect(action(panel({ surplusKWh: 0.3 }), "build-residential")).toMatchObject({ enabled: true });
    expect(action(panel({ surplusKWh: 0.29 }), "build-residential")).toMatchObject({ enabled: false });
    expect(action(panel({ surplusKWh: 0.29 }), "build-residential").reason).toContain("excedente");
    expect(action(panel({ surplusKWh: 5 }, { phase: "running" }), "build-industrial").enabled).toBe(true);
    expect(action(panel({ surplusKWh: 5 }, { phase: "paused" }), "build-industrial").enabled).toBe(true);
    expect(action(panel({ surplusKWh: 5 }, { phase: "review" }), "build-industrial").enabled).toBe(true);
    const over = action(panel({ surplusKWh: 5 }, { phase: "completed" }), "build-industrial");
    expect(over.enabled).toBe(false);
    expect(over.reason).toContain("terminó");
  });

  it("explains each upgrade with its level, cost and limit", () => {
    expect(action(panel({ coins: 5 }), "upgrade-pv")).toMatchObject({ enabled: true });
    expect(action(panel({ coins: 4 }), "upgrade-pv").reason).toContain("monedas");
    const maxed = action(panel({ coins: 99, upgrades: { pv: 5, hydro: 0, battery: 0 } }), "upgrade-pv");
    expect(maxed.enabled).toBe(false);
    expect(maxed.detail).toContain("5/5");
    expect(action(panel({ coins: 99, upgrades: { pv: 2, hydro: 0, battery: 0 } }), "upgrade-pv").detail).toContain("cuesta 9 monedas");
  });

  it("offers district upgrades paid with coins and says what each level gives (ECO-116)", () => {
    const homes = action(panel({ coins: 4 }), "improve-residential");
    expect(homes).toMatchObject({ enabled: true });
    expect(homes.detail).toContain("cuesta 4 monedas");
    expect(homes.detail).toContain("10 → 13 personas");
    expect(action(panel({ coins: 5 }), "improve-commercial").detail).toContain("4 → 5 monedas por ronda");
    expect(action(panel({ coins: 3 }), "improve-residential").reason).toContain("monedas");
  });

  it("pays research with happiness and explains how to earn it (ECO-116)", () => {
    expect(action(panel({ coins: 99, happiness: 2 }), "research-smartGrid")).toMatchObject({ enabled: false, reason: "Falta felicidad." });
    expect(action(panel({ happiness: 3 }), "research-smartGrid")).toMatchObject({ enabled: true });
    expect(action(panel({ happiness: 3 }), "research-smartGrid").detail).toContain("3 de felicidad");
    expect(panel({ happiness: 7 }).stats.find(({ id }) => id === "happiness")?.value).toContain("7");
    expect(panel().stats.find(({ id }) => id === "happiness")?.detail).toContain("cuidar el río");
  });

  it("offers the repair only for a damaged hydro and warns until it is paid", () => {
    expect(action(panel({ coins: 99 }), "repair-hydro")).toMatchObject({ enabled: false });
    const damaged = panel({ hydroDamaged: true, coins: 6 });

    expect(action(damaged, "repair-hydro")).toMatchObject({ enabled: true });
    expect(damaged.alert).toMatchObject({ level: "damage" });
    expect(damaged.alert?.text).toContain("6 monedas");
  });

  it("announces the crisis of the coming round and the people leaving", () => {
    expect(panel({}, { crisisRounds: [2, 4], roundIndex: 2 }).alert).toMatchObject({ level: "crisis" });
    expect(panel({}, { crisisRounds: [2, 4], roundIndex: 2, phase: "review" }).alert?.text).toContain("próxima ronda");
    expect(panel({}, { crisisRounds: [2, 4], roundIndex: 2, phase: "running" }).alert?.text).toContain("esta ronda");
    expect(panel({}, { crisisRounds: [2, 4], roundIndex: 1 }).alert).toBeNull();
    expect(panel({ failureStreak: 1 }).alert).toMatchObject({ level: "warning" });
  });

  it("closes the panel with the final result", () => {
    const lost = panel({ failureStreak: 2 }, { status: "defeat", phase: "completed" });
    const won = panel({}, { status: "survived", phase: "completed", outcome: { status: "victory", cause: "scorecard", roundsResolved: 6 } });

    expect(lost.alert).toMatchObject({ level: "defeat" });
    expect(lost.alert?.text).toContain("dos rondas seguidas");
    expect(won.alert).toMatchObject({ level: "victory" });
    expect(lost.actions.every(({ enabled }) => !enabled)).toBe(true);
    expect(won.actions.every(({ enabled }) => !enabled)).toBe(true);
  });

  it("never claims victory for a surviving city that missed the mission scorecard (S8)", () => {
    const missed = panel({}, { status: "survived", phase: "completed", outcome: { status: "defeat", cause: "scorecard", roundsResolved: 6 } });
    const unverifiable = panel({}, { status: "survived", phase: "completed", outcome: { status: "incomplete", cause: "scorecard", roundsResolved: 6 } });

    expect(missed.alert).toMatchObject({ level: "defeat" });
    expect(missed.alert?.text).toContain("evaluación de la misión");
    expect(unverifiable.alert).toMatchObject({ level: "incomplete" });
  });

  it("summarises the last saved round and shows the seed that replays the game (S6, S9)", () => {
    const model = panel({ population: 24, coins: 8 }, { phase: "review", closes: [close], seed: 4242 });

    expect(model.stats.find(({ id }) => id === "last")).toMatchObject({ label: "Ronda 1", value: "✓ Objetivo cumplido" });
    expect(model.stats.find(({ id }) => id === "last")?.detail).toContain("20 → 24");
    expect(model.stats.find(({ id }) => id === "seed")?.value).toBe("4242");
    const failed = panel({ population: 18, failureStreak: 1 }, { phase: "review", closes: [{ ...close, objectiveMet: false, income: 0, populationAfter: 18 }] });
    expect(failed.stats.find(({ id }) => id === "last")?.value).toBe("✗ Objetivo no cumplido");
    expect(failed.stats.find(({ id }) => id === "last")?.detail).toContain("20 → 18");
  });
});
