import { describe, expect, it } from "vitest";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import { createGridSceneViewModel } from "../src/console/createGridSceneViewModel";
import { physicalScenario } from "../src/console/physicalScenario";
import { bridge, hostSnapshot } from "./physicalHostBridgeFixtures";

const projectionScene = (decision: PhysicalDecision, played = 0) => {
  const game = bridge();
  for (let round = 0; round < played; round += 1) game.confirmManual({ requestedM3s: 3, batteryMode: "auto" });
  const projection = game.projectManual(decision);
  const round = physicalScenario.rounds[game.snapshot().physical.roundIndex];
  if (projection === null || round === undefined) throw new Error("no projection");
  return createGridSceneViewModel({ record: projection.record, round, irradianceWm2: round.pv.irradianceWm2, source: "projection", live: true });
};

describe("grid scene view model", () => {
  it("lights every building and shows full sun when the plan covers all demand", () => {
    const scene = projectionScene({ requestedM3s: 3, batteryMode: "auto" });

    expect(scene).toMatchObject({ source: "projection", live: true, level: "normal", light: 1 });
    expect(scene.buildings).toHaveLength(6);
    expect(scene.buildings.every(({ lit, mark }) => lit && mark === "●")).toBe(true);
    expect(scene.caption).toContain("6 de 6");
    expect(scene.chips).toMatchObject({ city: "6/6", river: "3 + 1 m³/s" });
    expect(scene.flows).toMatchObject({ pv: true, hydro: true, battery: "charging", city: true });
    expect(scene.flows.intensity).toBeGreaterThan(0.5);
  });

  it("leaves critical buildings dark when critical load would stay unserved, with a text mark", () => {
    const scene = projectionScene({ requestedM3s: 0, batteryMode: "idle" });

    expect(scene.level).toBe("critical");
    expect(scene.flows.hydro).toBe(false);
    expect(scene.buildings.filter(({ kind, lit }) => kind === "critical" && lit).length).toBeLessThan(2);
    expect(scene.buildings.some(({ lit, mark }) => !lit && mark === "○")).toBe(true);
    expect(scene.caption).toContain("sin servicio");
  });

  it("scales the sun with the round irradiance", () => {
    const game = bridge();
    const record = game.projectManual({ requestedM3s: 3, batteryMode: "auto" })?.record ?? null;
    const round = physicalScenario.rounds[0];
    if (round === undefined) throw new Error("no round");
    const dim = createGridSceneViewModel({ record, round, irradianceWm2: 300, source: "projection", live: true });

    expect(dim.light).toBeCloseTo(0.3, 9);
    expect(dim.pvLabel).toContain("300");
  });

  it("splits the river into turbine and ecological channel and keeps the minimum visible", () => {
    const scene = projectionScene({ requestedM3s: 3, batteryMode: "auto" }, 2);

    expect(scene.river.turbineFlow).toBeCloseTo(0.5 / 4, 9);
    expect(scene.river.bypassFlow).toBeCloseTo(1 / 4, 9);
    expect(scene.river.label).toContain("mínimo ecológico");
  });

  it.each([
    { decision: { requestedM3s: 3, batteryMode: "auto" }, state: "charging" },
    { decision: { requestedM3s: 0, batteryMode: "discharge" }, state: "discharging" },
    { decision: { requestedM3s: 3, batteryMode: "idle" }, state: "idle" },
  ] as const)("shows the battery $state for $decision.batteryMode", ({ decision, state }) => {
    const scene = projectionScene(decision);

    expect(scene.battery.state).toBe(state);
    expect(scene.battery.soc).toBeGreaterThanOrEqual(0);
  });

  it("darkens non-critical buildings when the priority sheds that load", () => {
    const game = bridge();
    game.ingest(hostSnapshot(1, { confirm: false, hydroSetpoint: 0.81, loadPriority: "critical" }), 100);
    const result = game.projectPending(100);
    const round = physicalScenario.rounds[0];
    if (!result.ok || round === undefined) throw new Error("no projection");
    const scene = createGridSceneViewModel({ record: result.projection.record, round, irradianceWm2: 1000, source: "projection", live: true });

    expect(scene.buildings.filter(({ kind, lit }) => kind === "critical" && lit)).toHaveLength(2);
    expect(scene.buildings.filter(({ kind, lit }) => kind === "noncritical" && lit)).toHaveLength(0);
  });

  it("shows only the known conditions, never invented values, when there is no record", () => {
    const round = physicalScenario.rounds[0];
    if (round === undefined) throw new Error("no round");
    const scene = createGridSceneViewModel({ record: null, round, irradianceWm2: 1000, source: "none", live: false });

    expect(scene).toMatchObject({ source: "none", live: false, level: "none", light: 1 });
    expect(scene.battery).toMatchObject({ soc: null, state: "idle" });
    expect(scene.river).toMatchObject({ turbineFlow: 0, bypassFlow: 0 });
    expect(scene.buildings.every(({ lit }) => !lit)).toBe(true);
    expect(scene.flows).toMatchObject({ pv: false, hydro: false, battery: "idle", city: false, intensity: 0 });
    expect(scene.chips).toMatchObject({ pv: "–", city: "–" });
    expect(scene.caption).toContain("Sin datos");
  });
});
