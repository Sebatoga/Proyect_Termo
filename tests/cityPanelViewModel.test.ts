import { describe, expect, it } from "vitest";
import { createCity } from "../src/application/city/cityModel";
import type { CityState } from "../src/application/city/cityModel";
import { defaultCityRules } from "../src/application/city/cityRules";
import type { CityGameSnapshot } from "../src/application/city/createCityGame";
import type { RoundClockPhase } from "../src/application/round-session/createRoundClock";
import { createCityPanelViewModel } from "../src/console/createCityPanelViewModel";

const rules = defaultCityRules;
const panel = (patch: Partial<CityState> = {}, options: Partial<{ phase: RoundClockPhase; status: CityGameSnapshot["status"]; crisisRounds: readonly number[]; roundIndex: number }> = {}) =>
  createCityPanelViewModel({
    game: { city: { ...createCity(rules), ...patch }, status: options.status ?? "running", crisisRounds: options.crisisRounds ?? [], plan: null, lastClose: null },
    rules, phase: options.phase ?? "ready", roundIndex: options.roundIndex ?? 0,
  });
const action = (model: ReturnType<typeof panel>, id: string) => {
  const found = model.actions.find((item) => item.id === id);
  if (found === undefined) throw new Error(`no action ${id}`);
  return found;
};

describe("city panel", () => {
  it("shows people, coins, surplus, buildings and the extra demand of the city", () => {
    const model = panel({ coins: 3, surplusKWh: 0.5 });

    expect(model.stats.map(({ id }) => id)).toEqual(["population", "coins", "surplus", "buildings", "demand", "streak"]);
    expect(model.stats.find(({ id }) => id === "population")?.value).toContain("20");
    expect(model.stats.find(({ id }) => id === "buildings")?.value).toContain("2 viviendas");
  });

  it("lets the group build only between rounds and only with enough surplus energy", () => {
    expect(action(panel({ surplusKWh: 0.3 }), "build-residential")).toMatchObject({ enabled: true });
    expect(action(panel({ surplusKWh: 0.29 }), "build-residential")).toMatchObject({ enabled: false });
    expect(action(panel({ surplusKWh: 0.29 }), "build-residential").reason).toContain("excedente");
    const running = action(panel({ surplusKWh: 5 }, { phase: "running" }), "build-industrial");
    expect(running.enabled).toBe(false);
    expect(running.reason).toContain("entre rondas");
    expect(action(panel({ surplusKWh: 5 }, { phase: "review" }), "build-industrial").enabled).toBe(true);
  });

  it("explains each upgrade with its level, cost and limit", () => {
    expect(action(panel({ coins: 5 }), "upgrade-pv")).toMatchObject({ enabled: true });
    expect(action(panel({ coins: 4 }), "upgrade-pv").reason).toContain("monedas");
    const maxed = action(panel({ coins: 99, upgrades: { pv: 3, hydro: 0, battery: 0 } }), "upgrade-pv");
    expect(maxed.enabled).toBe(false);
    expect(maxed.detail).toContain("3/3");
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
    expect(panel({}, { crisisRounds: [2, 4], roundIndex: 1 }).alert).toBeNull();
    expect(panel({ failureStreak: 1 }).alert).toMatchObject({ level: "warning" });
  });

  it("closes the panel with the final result", () => {
    const lost = panel({ failureStreak: 2 }, { status: "defeat", phase: "completed" });
    const won = panel({}, { status: "victory", phase: "completed" });

    expect(lost.alert).toMatchObject({ level: "defeat" });
    expect(won.alert).toMatchObject({ level: "victory" });
    expect(lost.actions.every(({ enabled }) => !enabled)).toBe(true);
  });
});
