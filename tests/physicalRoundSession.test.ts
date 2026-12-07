import { describe, expect, it } from "vitest";
import { createPhysicalRoundSession } from "../src/application/round-session/createPhysicalRoundSession";
import type { PhysicalSessionOptions } from "../src/application/round-session/createPhysicalRoundSession";

const options: PhysicalSessionOptions = {
  mission: { schemaVersion: "scorecard-mission/v1", id: "example", expectedRounds: 6, thresholds: { criticalCoverage: 0.8, totalCoverage: 0.7 } },
  rounds: Array.from({ length: 6 }, (_, index) => ({
    id: `round-${index + 1}`, dtS: 60, criticalDemandKW: 40, nonCriticalDemandKW: 20,
    hydro: { riverM3s: 4, ecologicalMinimumM3s: 1, turbineMaximumM3s: 3, grossHeadM: 20, lossS2PerM5: 0.1, efficiency: 0.8, densityKgM3: 1000, gravityMs2: 9.81 },
    pv: { areaM2: 100, irradianceWm2: 1000, efficiencyRef: 0.2, betaPerK: 0.004, absorptivity: 0.9, convectionWm2K: 10, capacityJK: 1000000, airC: 25 },
  })),
  initialCellC: 25,
  battery: { energyKWh: 2, capacityKWh: 10, maxChargeKW: 30, maxDischargeKW: 30, chargeEfficiency: 0.9, dischargeEfficiency: 0.8 },
};
const decision = { requestedM3s: 1, batteryMode: "auto" } as const;
const session = (input: PhysicalSessionOptions = options) => {
  const result = createPhysicalRoundSession(input);
  if (!result.ok) throw new Error(result.reason);
  return result.session;
};

describe("physical round session", () => {
  it("replays six rounds, propagates state, conserves bus and water, and evaluates service", () => {
    const run = () => {
      const game = session();
      for (let i = 0; i < 6; i += 1) expect(game.confirm(decision).ok).toBe(true);
      return game.snapshot();
    };
    const result = run();
    expect(result).toEqual(run());
    expect(result.roundIndex).toBe(6);
    expect(result.simulatedS).toBe(360);
    expect(result.scorecard.outcome).toBe("victory");
    expect(result.history).toHaveLength(6);
    result.history.forEach((entry, index) => {
      const { generation, dispatch } = entry;
      expect(generation.hydro.turbineM3s + generation.hydro.bypassM3s).toBeCloseTo(4);
      expect(generation.hydro.powerKW + generation.pv.powerKW + dispatch.dischargeKW)
        .toBeCloseTo(dispatch.criticalServedKW + dispatch.nonCriticalServedKW + dispatch.chargeKW + dispatch.curtailmentKW + dispatch.networkLossKW);
      const previous = result.history[index - 1];
      const startEnergy = previous?.dispatch.energyKWh ?? options.battery.energyKWh;
      expect(dispatch.energyKWh - startEnergy).toBeCloseTo((dispatch.chargeKW - dispatch.dischargeKW) / 60 - dispatch.batteryLossKWh);
      if (previous) expect(generation.pv.powerKW).toBeLessThan(previous.generation.pv.powerKW);
    });
  });

  it("changes service and battery when the hydro decision changes", () => {
    const low = session().confirm({ ...decision, requestedM3s: 0 });
    const high = session().confirm(decision);
    if (!low.ok || !high.ok) throw new Error("round failed");
    expect(low.state.history[0]?.dispatch.nonCriticalServedKW).toBeLessThan(high.state.history[0]?.dispatch.nonCriticalServedKW ?? 0);
    expect(low.state.batteryEnergyKWh).toBeLessThan(high.state.batteryEnergyKWh);
  });

  it("rejects invalid decisions and model inputs without advancing, then permits recovery", () => {
    const game = session();
    const before = game.snapshot();
    expect(game.confirm({ ...decision, requestedM3s: NaN })).toMatchObject({ ok: false, source: "hydro", reason: "INVALID_INPUT" });
    expect(game.snapshot()).toEqual(before);
    expect(game.confirm(decision).ok).toBe(true);
    const invalid = session({ ...options, rounds: options.rounds.map((round) => ({ ...round, pv: { ...round.pv, irradianceWm2: -1 } })) });
    const initial = invalid.snapshot();
    expect(invalid.confirm(decision)).toMatchObject({ ok: false, source: "pv", reason: "INVALID_INPUT" });
    expect(invalid.snapshot()).toEqual(initial);
  });

  it("rejects invalid mission and blocks confirmation after completion", () => {
    expect(createPhysicalRoundSession({ ...options, mission: { ...options.mission, expectedRounds: 5 } })).toMatchObject({ ok: false, reason: "ROUND_COUNT_INVALID" });
    const game = session();
    for (let i = 0; i < 6; i += 1) game.confirm(decision);
    const before = game.snapshot();
    expect(game.confirm(decision)).toMatchObject({ ok: false, reason: "SESSION_COMPLETED" });
    expect(game.snapshot()).toEqual(before);
  });

  it("rejects aggregate overflow before accepting an incomplete ledger", () => {
    const game = session({ ...options, rounds: options.rounds.map((round) => ({
      ...round, dtS: 3600, criticalDemandKW: 4e307, nonCriticalDemandKW: 0,
      pv: { ...round.pv, irradianceWm2: 0, convectionWm2K: 0 },
    })) });
    for (let i = 0; i < 4; i += 1) expect(game.confirm(decision).ok).toBe(true);
    const before = game.snapshot();
    expect(game.confirm(decision)).toMatchObject({ ok: false, source: "scorecard", reason: "AGGREGATE_QUANTITY_INVALID" });
    expect(game.snapshot()).toEqual(before);
  });

  it("isolates session inputs and returned snapshots from external mutation", () => {
    const input = structuredClone(options);
    const game = session(input);
    const baseline = session();
    Object.assign(input.rounds[0]?.hydro ?? {}, { riverM3s: 0 });
    Object.assign(input.mission.thresholds, { criticalCoverage: 1 });
    Object.assign(input.battery, { energyKWh: 0 });
    const exposed = game.snapshot();
    Object.assign(exposed.ledger.rounds[0] ?? {}, { id: "altered" });
    const actual = game.confirm(decision);
    expect(actual).toEqual(baseline.confirm(decision));
    if (!actual.ok) throw new Error(actual.reason);
    Object.assign(actual.state.history[0]?.decision ?? {}, { requestedM3s: 99 });
    expect(game.snapshot()).toEqual(baseline.snapshot());
  });

  it("rejects duplicate round ids and invalid battery modes without advancing", () => {
    expect(createPhysicalRoundSession({ ...options, rounds: options.rounds.map((round) => ({ ...round, id: "duplicate" })) }))
      .toMatchObject({ ok: false, source: "scorecard", reason: "ROUND_ID_DUPLICATE" });
    const game = session();
    const before = game.snapshot();
    const invalidDecision = JSON.parse('{"requestedM3s":1,"batteryMode":"invalid"}');
    expect(game.confirm(invalidDecision)).toMatchObject({ ok: false, source: "battery", reason: "INVALID_INPUT" });
    expect(game.snapshot()).toEqual(before);
  });

  it("records natural unavailability provisionally without blaming the player", () => {
    const game = session({ ...options, rounds: options.rounds.map((round) => ({
      ...round, hydro: { ...round.hydro, riverM3s: 0.5 },
    })) });
    for (let i = 0; i < 6; i += 1) expect(game.confirm(decision).ok).toBe(true);
    const result = game.snapshot();
    expect(result.provisional).toBe(true);
    expect(result.history.every(({ scorecardRound }) => scorecardRound.environment.status === "natural-unavailability")).toBe(true);
    expect(result.scorecard.metrics.environmentalCompliance).toBe(true);
  });
});
