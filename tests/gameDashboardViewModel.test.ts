import { describe, expect, it } from "vitest";
import { createPhysicalHostBridge } from "../src/application/round-session/createPhysicalHostBridge";
import { createHostAdapter } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import type { HostAdapterSnapshot } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import { createGameDashboardViewModel, deriveBoardIndicators } from "../src/console/createGameDashboardViewModel";
import { physicalHostPolicy, physicalScenario } from "../src/console/physicalScenario";

const newBridge = () => {
  const created = createPhysicalHostBridge({ session: physicalScenario, policy: physicalHostPolicy });
  if (!created.ok) throw new Error(created.reason);
  return created.bridge;
};

const hello = JSON.stringify({
  type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0,
  calibrationVersion: "dash-v1", status: "valid", capabilities: ["inputs", "output"],
});
const inputs = (values: Readonly<{ lightProxy?: number; temperature?: number }> = {}) => JSON.stringify({
  type: "inputs", protocolVersion: 1, sequence: 1, uptimeMs: 100, calibrationVersion: "dash-v1", status: "valid",
  values: {
    lightProxy: { value: values.lightProxy ?? 0.72, status: "valid" },
    temperature: { value: values.temperature ?? 24.5, status: "valid" },
    hydroSetpoint: { value: 0.4, status: "valid" },
    batteryMode: { value: "charge", status: "valid" },
    loadPriority: { value: "balanced", status: "valid" },
    confirm: { value: false, status: "valid" },
  },
});
const host = (...lines: string[]): HostAdapterSnapshot => {
  const adapter = createHostAdapter();
  for (const line of lines) adapter.ingest(line);
  return adapter.snapshot();
};
const viewModel = (bridge: ReturnType<typeof newBridge>, hostSnapshot: HostAdapterSnapshot | null = null) =>
  createGameDashboardViewModel({ state: bridge.snapshot(), host: hostSnapshot, policy: physicalHostPolicy, scenario: physicalScenario });

describe("game dashboard view model", () => {
  it("starts with round one current, manual input and no resolved flows", () => {
    const model = viewModel(newBridge());

    expect(model.steps.map(({ status }) => status)).toEqual(["current", "pending", "pending", "pending", "pending", "pending"]);
    expect(model.input.mode).toBe("manual");
    expect(model.live.status).toBe("none");
    expect(model.flows.level).toBe("none");
    expect(model.flows.cards).toEqual([]);
  });

  it.each([
    { requestedM3s: 0.4, level: "attention" },
    { requestedM3s: 0, level: "critical" },
    { requestedM3s: 3, level: "normal" },
  ] as const)("classifies a round with $requestedM3s m³/s as $level", ({ requestedM3s, level }) => {
    const bridge = newBridge();
    bridge.confirmManual({ requestedM3s, batteryMode: "idle" });

    const model = viewModel(bridge);

    expect(model.flows.level).toBe(level);
    expect(model.steps[0]).toMatchObject({ status: "done", source: "manual" });
    expect(model.steps[1]?.status).toBe("current");
    expect(model.flows.cards.map(({ id }) => id)).toEqual(["pv", "hydro", "battery", "loads"]);
  });

  it("summarizes the causal flow from sources to loads with the requested and accepted flow", () => {
    const bridge = newBridge();
    bridge.confirmManual({ requestedM3s: 1, batteryMode: "auto" });
    bridge.confirmManual({ requestedM3s: 1, batteryMode: "auto" });
    bridge.confirmManual({ requestedM3s: 3, batteryMode: "auto" });

    const flows = viewModel(bridge).flows;

    expect(flows.key).toBe("round-3");
    expect(flows.stages.map(({ id }) => id)).toEqual(["sources", "bus", "loads"]);
    expect(flows.stages[0]?.detail).toContain("límite ecológico");
    expect(viewModel(newBridge()).flows).toMatchObject({ key: "none", stages: [] });
  });

  it("flags hydro limited by the ecological minimum on the low-river round", () => {
    const bridge = newBridge();
    bridge.confirmManual({ requestedM3s: 1, batteryMode: "auto" });
    bridge.confirmManual({ requestedM3s: 1, batteryMode: "auto" });
    bridge.confirmManual({ requestedM3s: 3, batteryMode: "auto" });

    const hydro = viewModel(bridge).flows.cards.find(({ id }) => id === "hydro");

    expect(hydro?.flags).toContain("eco-limited");
    expect(hydro?.meters[0]?.fill).toBeCloseTo(0.5 / 1.5, 12);
  });

  it("interprets live device values with the shared gameplay policy", () => {
    const model = viewModel(newBridge(), host(hello, inputs({ lightProxy: 0.72 })));

    expect(model.live.status).toBe("valid");
    expect(model.live.lightFill).toBeCloseTo(0.72, 12);
    expect(model.live.irradianceWm2).toBe(1000);
    const { hydroSetpointFractionRange: range, maximumRequestedFlowM3s } = physicalHostPolicy;
    expect(model.live.requestedM3s).toBeCloseTo((0.4 - range.minimum) / (range.maximum - range.minimum) * maximumRequestedFlowM3s, 12);
    expect(model.live.rows.map(({ id }) => id)).toEqual(["light", "temperature", "hydro", "battery", "priority"]);
  });

  it.each([
    { name: "out of range", snapshot: () => host(hello, inputs({ temperature: 61 })), status: "out-of-range" },
    { name: "malformed", snapshot: () => host(hello, "{"), status: "invalid" },
    { name: "awaiting inputs", snapshot: () => host(hello), status: "awaiting" },
    { name: "disconnected", snapshot: () => createHostAdapter().snapshot(), status: "disconnected" },
  ])("reports $name live input without interpreted values", ({ snapshot, status }) => {
    const model = viewModel(newBridge(), snapshot());

    expect(model.live.status).toBe(status);
    expect(model.live.lightFill).toBeNull();
    expect(model.live.requestedM3s).toBeNull();
  });

  it.each([
    { name: "before any round", decisions: [], expected: { supply: false, reserveAlert: false } },
    { name: "critical load served", decisions: [{ requestedM3s: 1, batteryMode: "idle" }], expected: { supply: true, reserveAlert: false } },
    { name: "critical load unserved", decisions: [{ requestedM3s: 0, batteryMode: "idle" }], expected: { supply: false, reserveAlert: true } },
    { name: "battery below its starting reserve", decisions: [{ requestedM3s: 0, batteryMode: "discharge" }], expected: { supply: true, reserveAlert: true } },
  ] as const)("derives board LEDs $name", ({ decisions, expected }) => {
    const bridge = newBridge();
    for (const decision of decisions) bridge.confirmManual(decision);

    expect(deriveBoardIndicators(bridge.snapshot(), physicalScenario)).toEqual(expected);
  });

  it("marks device-driven rounds and the device input mode", () => {
    const bridge = newBridge();
    const snapshot = host(hello, inputs());
    bridge.ingest({ ...snapshot, values: { ...snapshot.values, confirm: true } }, 10);
    bridge.confirm(10);

    const model = viewModel(bridge, snapshot);

    expect(model.input.mode).toBe("device");
    expect(model.steps[0]?.source).toBe("device");
  });
});
