import { createHostAdapter } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import type { HostAdapterSnapshot } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import { createPhysicalHostBridge } from "../src/application/round-session/createPhysicalHostBridge";
import type { PhysicalHostPolicy } from "../src/application/round-session/physicalHostPolicy";
import { physicalScenario } from "../src/console/physicalScenario";

export const policy: PhysicalHostPolicy = {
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

export const makeInputLine = (sequence: number, values: Readonly<{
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

export const hostSnapshot = (sequence: number, values?: Parameters<typeof makeInputLine>[1]): HostAdapterSnapshot => {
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

export const bridge = (configuration: Readonly<{ policy?: PhysicalHostPolicy }> = {}) => {
  const result = createPhysicalHostBridge({ session: physicalScenario, policy: configuration.policy ?? policy });
  if (!result.ok) throw new Error(result.reason);
  return result.bridge;
};
