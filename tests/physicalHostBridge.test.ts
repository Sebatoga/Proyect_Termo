import { describe, expect, it } from "vitest";
import { createHostAdapter } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import type { HostAdapterSnapshot } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import { createPhysicalHostBridge } from "../src/application/round-session/createPhysicalHostBridge";
import type { PhysicalHostPolicy } from "../src/application/round-session/physicalHostPolicy";
import { physicalScenario } from "../src/console/physicalScenario";

const policy: PhysicalHostPolicy = {
  maximumReceiptAgeMs: 500,
  lightProxyRange: { minimum: 0, maximum: 1 },
  lightProxyBands: [
    { maximumProxy: 0.5, irradianceWm2: 300 },
    { maximumProxy: 1, irradianceWm2: 1000 },
  ],
  temperatureCRange: { minimum: -10, maximum: 60 },
  hydroSetpointFractionRange: { minimum: 0, maximum: 1 },
  maximumRequestedFlowM3s: 3,
  nonCriticalDemandFractionByPriority: { critical: 0, balanced: 0.5, comfort: 1 },
};

const makeInputLine = (sequence: number, values: Readonly<{
  lightProxy?: number; temperature?: number; hydroSetpoint?: number;
  batteryMode?: "idle" | "charge" | "discharge";
  loadPriority?: "critical" | "balanced" | "comfort"; confirm?: boolean;
}> = {}): string => JSON.stringify({
  type: "inputs", protocolVersion: 1, sequence, uptimeMs: sequence * 100,
  calibrationVersion: "sim-host-policy-v1", status: "valid",
  values: {
    lightProxy: { value: values.lightProxy ?? 0.72, status: "valid" },
    temperature: { value: values.temperature ?? 24.5, status: "valid" },
    hydroSetpoint: { value: values.hydroSetpoint ?? 0.4, status: "valid" },
    batteryMode: { value: values.batteryMode ?? "idle", status: "valid" },
    loadPriority: { value: values.loadPriority ?? "balanced", status: "valid" },
    confirm: { value: values.confirm ?? true, status: "valid" },
  },
});

const hostSnapshot = (sequence: number, values?: Parameters<typeof makeInputLine>[1]): HostAdapterSnapshot => {
  const adapter = createHostAdapter();
  adapter.ingest(JSON.stringify({
    type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0,
    calibrationVersion: "sim-host-policy-v1", status: "valid", capabilities: ["inputs", "output"],
  }));
  for (let current = 1; current <= sequence; current += 1) {
    adapter.ingest(makeInputLine(current, current === sequence ? values : undefined));
  }
  return adapter.snapshot();
};

const bridge = (configuration: Readonly<{ policy?: PhysicalHostPolicy }> = {}) => {
  const result = createPhysicalHostBridge({ session: physicalScenario, policy: configuration.policy ?? policy });
  if (!result.ok) throw new Error(result.reason);
  return result.bridge;
};

describe("physical host bridge", () => {
  it.each([
    { proxy: 0.72, expectedPvKW: 20, expectedNextCellC: 29.17 },
    { proxy: 0.2, expectedPvKW: 6, expectedNextCellC: 26.23 },
  ])("selects the configured gameplay light band for proxy $proxy", ({ proxy, expectedPvKW, expectedNextCellC }) => {
    const game = bridge();
    const accepted = game.ingest(hostSnapshot(1, { lightProxy: proxy }), 100);
    expect(accepted).toMatchObject({ ok: true, reason: "INPUT_PENDING", state: { physical: { roundIndex: 0 } } });

    const resolved = game.confirm(200);

    expect(resolved).toMatchObject({ ok: true, reason: "ROUND_RESOLVED", state: { physical: { roundIndex: 1 } } });
    if (!resolved.ok) throw new Error(resolved.reason);
    const [round] = resolved.state.physical.history;
    expect(round?.decision.requestedM3s).toBeCloseTo(1.2, 12);
    expect(round?.decision.batteryMode).toBe("idle");
    expect(round?.generation.hydro.turbineM3s).toBeCloseTo(1.2, 12);
    expect(round?.generation.pv.powerKW).toBeCloseTo(expectedPvKW, 12);
    expect(round?.generation.pv.nextCellC).toBeCloseTo(expectedNextCellC, 10);
    expect(round?.dispatch.energyKWh).toBe(2);
    expect(round?.dispatch.nonCriticalServedKW).toBe(10);
  });

  it.each([
    { priority: "critical", expectedFraction: 0 },
    { priority: "balanced", expectedFraction: 0.5 },
    { priority: "comfort", expectedFraction: 1 },
  ] as const)("applies the injected $priority demand policy", ({ priority, expectedFraction }) => {
    const game = bridge();
    game.ingest(hostSnapshot(1, { loadPriority: priority }), 100);
    const result = game.confirm(120);
    if (!result.ok) throw new Error(result.reason);

    expect(result.state.physical.history[0]?.scorecardRound.demand.total)
      .toBeCloseTo((40 + 20 * expectedFraction) / 60, 12);
  });

  it("rejects a replayed host sequence without changing the physical state", () => {
    const game = bridge();
    const accepted = hostSnapshot(1);
    game.ingest(accepted, 100);

    expect(game.ingest(accepted, 120)).toMatchObject({ ok: false, reason: "INPUT_REPLAYED" });
    expect(game.snapshot()).toMatchObject({ acceptedSequence: 1, pendingInput: false, physical: { roundIndex: 0 } });
  });

  it("rejects proxy values outside the configured range without creating a pending round", () => {
    const game = bridge();

    expect(game.ingest(hostSnapshot(1, { lightProxy: 1.01 }), 100)).toMatchObject({
      ok: false, reason: "INPUT_RANGE_INVALID", state: { physical: { roundIndex: 0 }, pendingInput: false },
    });
  });

  it.each([
    { temperature: 61 },
    { hydroSetpoint: 1.01 },
  ])("rejects out-of-range host magnitudes %#", (values) => {
    const game = bridge();

    expect(game.ingest(hostSnapshot(1, values), 100)).toMatchObject({
      ok: false, reason: "INPUT_RANGE_INVALID", state: { acceptedSequence: null, physical: { roundIndex: 0 } },
    });
  });

  it("clears a previously pending snapshot when the next input is invalid", () => {
    const game = bridge();
    game.ingest(hostSnapshot(1), 100);
    const invalidAdapter = createHostAdapter();
    invalidAdapter.ingest(JSON.stringify({
      type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0,
      calibrationVersion: "sim-host-policy-v1", status: "valid", capabilities: ["inputs", "output"],
    }));
    invalidAdapter.ingest("{");

    expect(game.ingest(invalidAdapter.snapshot(), 120)).toMatchObject({ ok: false, reason: "INPUT_INVALID" });
    expect(game.snapshot()).toMatchObject({ pendingInput: false, physical: { roundIndex: 0 } });
  });

  it("does not resolve a valid snapshot until its confirmation control is active", () => {
    const game = bridge();
    game.ingest(hostSnapshot(1, { confirm: false }), 100);
    const before = game.snapshot();

    expect(game.confirm(120)).toMatchObject({ ok: false, reason: "CONFIRMATION_REQUIRED" });
    expect(game.snapshot()).toEqual(before);
  });

  it("rejects input after its host-receipt age limit without advancing a round", () => {
    const game = bridge();
    game.ingest(hostSnapshot(1), 100);

    expect(game.confirm(601)).toMatchObject({
      ok: false, reason: "INPUT_STALE", state: { physical: { roundIndex: 0 }, pendingInput: false },
    });
  });

  it("rejects a physically unstable candidate without committing a round", () => {
    const game = bridge({
      policy: { ...policy, lightProxyBands: [{ maximumProxy: 1, irradianceWm2: 1_000_000_000 }] },
    });
    game.ingest(hostSnapshot(1), 100);
    const result = game.confirm(120);

    expect(result).toMatchObject({
      ok: false, reason: "PHYSICAL_RESOLUTION_FAILED",
      state: { acceptedSequence: 1, pendingInput: false, physical: { roundIndex: 0 } },
    });
    expect(game.ingest(hostSnapshot(1), 130)).toMatchObject({ ok: false, reason: "INPUT_REPLAYED" });
  });

  it("requires a new game after disconnect and resets transport and physical state together", () => {
    const game = bridge();
    game.ingest(hostSnapshot(1), 100);

    expect(game.disconnect()).toMatchObject({ connected: false, acceptedSequence: 1, pendingInput: false, physical: { roundIndex: 0 } });
    expect(game.ingest(hostSnapshot(2), 120)).toMatchObject({ ok: false, reason: "INPUT_DISCONNECTED" });
    expect(game.reset()).toMatchObject({ ok: true, state: { connected: false, acceptedSequence: null, physical: { roundIndex: 0 } } });
  });

  it("requires explicit policy ranges and scenario bands at construction", () => {
    expect(createPhysicalHostBridge({
      session: physicalScenario,
      policy: { ...policy, lightProxyBands: [] },
    })).toEqual({ ok: false, reason: "POLICY_INVALID" });
  });
});
