import { expect, it } from "vitest";
import { createPhysicalHostBridge } from "../src/application/round-session/createPhysicalHostBridge";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import { createHostAdapter } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import { physicalHostPolicy, physicalScenario } from "../src/console/physicalScenario";
import { createRoundCounterfactual } from "../src/application/round-session/createRoundCounterfactual";

const newBridge = () => {
  const created = createPhysicalHostBridge({ session: physicalScenario, policy: physicalHostPolicy });
  if (!created.ok) throw new Error(created.reason);
  return created.bridge;
};

const resolve = (bridge: ReturnType<typeof newBridge>, decision: PhysicalDecision): void => {
  const result = bridge.confirmManual(decision);
  if (!result.ok) throw new Error(result.reason);
};

const completedManualSnapshot = () => {
  const bridge = newBridge();
  for (let round = 0; round < 6; round += 1) {
    resolve(bridge, { requestedM3s: 3, batteryMode: "idle" });
  }
  return bridge.snapshot();
};

it("returns no counterfactual before the six-round mission is complete", () => {
  const snapshot = newBridge().snapshot();

  expect(createRoundCounterfactual({
    scenario: physicalScenario,
    snapshot,
    roundIndex: 0,
    alternativeDecision: { requestedM3s: 3, batteryMode: "charge" },
  })).toBeNull();
});

it("replays one alternate battery decision and leaves the actual game snapshot unchanged", () => {
  const snapshot = completedManualSnapshot();
  const before = structuredClone(snapshot);
  const result = createRoundCounterfactual({
    scenario: physicalScenario,
    snapshot,
    roundIndex: 0,
    alternativeDecision: { requestedM3s: 3, batteryMode: "charge" },
  });

  expect(result?.history).toHaveLength(6);
  expect(result?.history[0]?.decision).toEqual({ requestedM3s: 3, batteryMode: "charge" });
  expect(result?.history[1]?.decision).toEqual(snapshot.physical.history[1]?.decision);
  expect(result?.batteryEnergyKWh).toBeGreaterThan(snapshot.physical.batteryEnergyKWh);
  expect(snapshot).toEqual(before);
});

it("replays the accepted device conditions in a hypothetical branch", () => {
  const bridge = newBridge();
  const adapter = createHostAdapter();
  adapter.ingest(JSON.stringify({
    type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0,
    calibrationVersion: "counterfactual-v1", status: "valid", capabilities: ["inputs", "output"],
  }));
  adapter.ingest(JSON.stringify({
    type: "inputs", protocolVersion: 1, sequence: 1, uptimeMs: 100,
    calibrationVersion: "counterfactual-v1", status: "valid",
    values: {
      lightProxy: { value: 0.2, status: "valid" }, temperature: { value: 40, status: "valid" },
      hydroSetpoint: { value: 0.81, status: "valid" }, batteryMode: { value: "idle", status: "valid" },
      loadPriority: { value: "balanced", status: "valid" }, confirm: { value: true, status: "valid" },
    },
  }));
  const pending = bridge.ingest(adapter.snapshot(), 100);
  if (!pending.ok) throw new Error(pending.reason);
  const first = bridge.confirm(110);
  if (!first.ok) throw new Error(first.reason);
  bridge.disconnect();
  for (let round = 1; round < 6; round += 1) {
    resolve(bridge, { requestedM3s: 3, batteryMode: "idle" });
  }
  const snapshot = bridge.snapshot();
  const result = createRoundCounterfactual({
    scenario: physicalScenario,
    snapshot,
    roundIndex: 0,
    alternativeDecision: { requestedM3s: 3, batteryMode: "charge" },
  });

  expect(snapshot.roundSources[0]).toMatchObject({ kind: "device", conditions: { airC: 40, irradianceWm2: 300 } });
  expect(result?.history[0]?.generation.pv).toEqual(snapshot.physical.history[0]?.generation.pv);
  expect(result?.history).toHaveLength(6);
});
