import { describe, expect, it } from "vitest";
import { applyCityRoundParams } from "../src/application/round-session/applyCityRoundParams";
import type { CityRoundParams } from "../src/application/round-session/applyCityRoundParams";
import { createPhysicalRoundSession } from "../src/application/round-session/createPhysicalRoundSession";
import type { PhysicalDecision, PhysicalRoundRecord } from "../src/application/round-session/createPhysicalRoundSession";
import { physicalScenario } from "../src/console/physicalScenario";

const decision: PhysicalDecision = { requestedM3s: 3, batteryMode: "auto" };
const base = physicalScenario.rounds[0];
if (base === undefined) throw new Error("no round");
const baseParams: CityRoundParams = {
  criticalDemandKW: base.criticalDemandKW, nonCriticalDemandKW: base.nonCriticalDemandKW, pvAreaM2: base.pv.areaM2, pvCapacityJK: base.pv.capacityJK,
  hydroEfficiency: base.hydro.efficiency, hydroUptimeFraction: 1, batteryCapacityBonusKWh: 0,
};

const firstRound = (params: CityRoundParams | null, chosen: PhysicalDecision = decision): PhysicalRoundRecord => {
  const created = createPhysicalRoundSession(applyCityRoundParams(physicalScenario, [params]));
  if (!created.ok) throw new Error(created.reason);
  const confirmed = created.session.confirm(chosen);
  const record = confirmed.state.history[0];
  if (!confirmed.ok || record === undefined) throw new Error("round failed");
  return record;
};

describe("city round parameters", () => {
  it("leaves the scenario untouched when a round has no parameters", () => {
    expect(applyCityRoundParams(physicalScenario, [null, undefined])).toEqual(physicalScenario);
    expect(firstRound(baseParams)).toEqual(firstRound(null));
  });

  it("feeds the city demand into the round and into the scorecard ledger", () => {
    const record = firstRound({ ...baseParams, criticalDemandKW: 46, nonCriticalDemandKW: 33 });
    const { dispatch, scorecardRound } = record;

    expect(dispatch.criticalServedKW + dispatch.criticalUnservedKW).toBeCloseTo(46, 9);
    expect(scorecardRound.demand.critical).toBeCloseTo((46 * 60) / 3600, 12);
    expect(scorecardRound.demand.total).toBeCloseTo(((46 + 33) * 60) / 3600, 12);
  });

  it("scales solar with the upgraded area and hydro with its efficiency", () => {
    const baseline = firstRound(null);

    expect(firstRound({ ...baseParams, pvAreaM2: base.pv.areaM2 * 1.5 }).generation.pv.powerKW).toBeCloseTo(baseline.generation.pv.powerKW * 1.5, 6);
    expect(firstRound({ ...baseParams, hydroEfficiency: 0.9 }).generation.hydro.powerKW).toBeGreaterThan(baseline.generation.hydro.powerKW);
  });

  it("turns hydro off for the share of the round it was out of service", () => {
    const baseline = firstRound(null);

    expect(firstRound({ ...baseParams, hydroUptimeFraction: 0.25 }).generation.hydro.powerKW).toBeCloseTo(baseline.generation.hydro.powerKW * 0.25, 9);
    expect(firstRound({ ...baseParams, hydroUptimeFraction: 0 }).generation.hydro.powerKW).toBe(0);
  });

  it("adds battery capacity without creating energy", () => {
    // Idle battery: a bigger capacity alone must not change the stored energy.
    const idle: PhysicalDecision = { requestedM3s: 3, batteryMode: "idle" };
    const baseline = firstRound(null, idle);
    const upgraded = firstRound({ ...baseParams, batteryCapacityBonusKWh: 1 }, idle);

    expect(upgraded.dispatch.energyKWh).toBeCloseTo(baseline.dispatch.energyKWh, 9);
    expect(upgraded.dispatch.soc).toBeCloseTo(baseline.dispatch.energyKWh / 2, 9);
  });
});

describe("battery sale to the neighbouring town (ECO-116)", () => {
  const idle: PhysicalDecision = { requestedM3s: 0, batteryMode: "idle" };
  it("takes the sold energy out of the battery at the start of the round", () => {
    const stored = physicalScenario.battery.energyKWh;
    expect(firstRound(baseParams, idle).dispatch.energyKWh).toBeCloseTo(stored, 9);
    expect(firstRound({ ...baseParams, batterySaleKWh: 0.3 }, idle).dispatch.energyKWh).toBeCloseTo(stored - 0.3, 9);
  });

  it("never leaves the battery below empty when more is sold than stored", () => {
    expect(firstRound({ ...baseParams, batterySaleKWh: 5 }, idle).dispatch.energyKWh).toBe(0);
  });
});
