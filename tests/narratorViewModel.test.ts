import { describe, expect, it } from "vitest";
import { createCity } from "../src/application/city/cityModel";
import { defaultCityRules as rules } from "../src/application/city/cityRules";
import type { CityGameSnapshot } from "../src/application/city/createCityGame";
import type { ChallengeViewModel } from "../src/console/createChallengeViewModel";
import { createNarratorViewModel } from "../src/console/createNarratorViewModel";

const game = (patch: Partial<CityGameSnapshot> = {}): CityGameSnapshot => ({
  city: createCity(rules), status: "running", crisisRounds: [], plan: null, lastClose: null, closes: [], pendingCard: null, offeredCards: [], stats: { homesBuilt: 0, soldKWh: 0, damages: 0, research: 0, challengesWon: 0, bestStreak: 0, population: 20, finished: false }, goals: [], streak: 0, offer: null, battery: { sellableKWh: 0, soldKWh: 0 }, ...patch,
});
const idle: ChallengeViewModel = { visible: false, kind: null, status: "idle", title: "", prompt: "", progress: 0, detail: "", gauge: null, pressVisible: false };
const running = { status: "running", cause: null, roundsResolved: 0 } as const;
const talk = (patch: Partial<Parameters<typeof createNarratorViewModel>[0]> = {}) => createNarratorViewModel({
  phase: "running", outcome: running, game: game(), rules, challenge: idle, live: { criticalCoverage: 1, totalCoverage: 1, soc: 0.8, objectiveMet: true }, requestedM3s: 1.5, ...patch,
});

describe("Gotita the narrator (ECO-114 S8)", () => {
  it("cheers when the city is fine and greets before the first round", () => {
    expect(talk()).toMatchObject({ mood: "happy" });
    expect(talk({ phase: "ready" }).text).toContain("Gotita");
  });
  it("puts the most urgent thing first: an active challenge, then a broken turbine, then too much water", () => {
    const active: ChallengeViewModel = { ...idle, visible: true, status: "active", prompt: "Tapen la fotorresistencia." };
    expect(talk({ challenge: active, game: game({ city: { ...createCity(rules), hydroDamaged: true } }) }).text).toContain("Tapen");
    expect(talk({ game: game({ city: { ...createCity(rules), hydroDamaged: true } }) })).toMatchObject({ mood: "alarm" });
    expect(talk({ requestedM3s: 3 }).text).toContain("turbina se puede romper");
  });
  it("warns when the live projection misses the objective or the battery runs low", () => {
    expect(talk({ live: { criticalCoverage: 0.5, totalCoverage: 0.4, soc: 0.8, objectiveMet: false } })).toMatchObject({ mood: "worried" });
    expect(talk({ live: { criticalCoverage: 1, totalCoverage: 1, soc: 0.1, objectiveMet: true } }).text).toContain("batería");
  });
  it("suggests spending surplus and celebrates or comforts at the end", () => {
    expect(talk({ phase: "review", game: game({ city: { ...createCity(rules), surplusKWh: 0.4 } }) }).text).toContain("excedente");
    expect(talk({ outcome: { status: "victory", cause: "scorecard", roundsResolved: 6 } })).toMatchObject({ mood: "celebrate" });
    expect(talk({ outcome: { status: "defeat", cause: "exodus", roundsResolved: 2 } })).toMatchObject({ mood: "sad" });
  });

  it("sends the small Gotita to the place it talks about", () => {
    expect(talk({ requestedM3s: 3 }).anchor).toBe("turbine");
    expect(talk({ live: { criticalCoverage: 0.5, totalCoverage: 0.4, soc: 0.8, objectiveMet: false } }).anchor).toBe("city");
    expect(talk({ live: { criticalCoverage: 1, totalCoverage: 1, soc: 0.1, objectiveMet: true } }).anchor).toBe("battery");
    expect(talk({ phase: "ready" }).anchor).toBe("river");
  });
});
