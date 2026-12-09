import { describe, expect, it } from "vitest";
import { createPhysicalHostBridge } from "../src/application/round-session/createPhysicalHostBridge";
import type { PhysicalDecision } from "../src/application/round-session/createPhysicalRoundSession";
import type { ScorecardResult } from "../src/application/scorecard/scorecard.mjs";
import { createHostAdapter } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import type { HostAdapterSnapshot } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import { createGameDashboardViewModel } from "../src/console/createGameDashboardViewModel";
import { createMissionEvaluationViewModel, createRoundRevealViewModel } from "../src/console/createRoundPresentationViewModel";
import { physicalEvents, physicalHostPolicy, physicalScenario } from "../src/console/physicalScenario";

const newBridge = () => {
  const created = createPhysicalHostBridge({ session: physicalScenario, policy: physicalHostPolicy });
  if (!created.ok) throw new Error(created.reason);
  return created.bridge;
};
const play = (bridge: ReturnType<typeof newBridge>, decision: PhysicalDecision, rounds: number) => {
  for (let round = 0; round < rounds; round += 1) bridge.confirmManual(decision);
};
const host = (...lines: string[]): HostAdapterSnapshot => {
  const adapter = createHostAdapter();
  for (const line of lines) adapter.ingest(line);
  return adapter.snapshot();
};
const hello = JSON.stringify({ type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0, calibrationVersion: "rv-v1", status: "valid", capabilities: ["inputs", "output"] });
const inputs = JSON.stringify({
  type: "inputs", protocolVersion: 1, sequence: 1, uptimeMs: 80, calibrationVersion: "rv-v1", status: "valid",
  values: {
    lightProxy: { value: 0.72, status: "valid" }, temperature: { value: 24.5, status: "valid" },
    hydroSetpoint: { value: 0.4, status: "valid" }, batteryMode: { value: "idle", status: "valid" },
    loadPriority: { value: "balanced", status: "valid" }, confirm: { value: false, status: "valid" },
  },
});
const reveal = (bridge: ReturnType<typeof newBridge>, hostSnapshot: HostAdapterSnapshot | null = null) => {
  const state = bridge.snapshot();
  const dashboard = createGameDashboardViewModel({ state, host: hostSnapshot, policy: physicalHostPolicy, scenario: physicalScenario });
  return createRoundRevealViewModel({ state, dashboard, events: physicalEvents });
};
const evaluation = (bridge: ReturnType<typeof newBridge>) => {
  const state = bridge.snapshot();
  return createMissionEvaluationViewModel({
    scorecard: state.physical.scorecard,
    mission: physicalScenario.mission,
    history: state.physical.history,
    counterfactual: { snapshot: state, scenario: physicalScenario },
  });
};

describe("round reveal view model", () => {
  it("reveals each canonical round, the end of the sequence and a reset", () => {
    const bridge = newBridge();
    const keys: string[] = [];
    for (let round = 0; round < 6; round += 1) {
      const model = reveal(bridge);
      keys.push(model.key);
      expect(model).toMatchObject({ completed: false, roundLabel: `Ronda ${round + 1} de 6` });
      expect(model.nextCondition).toBe(physicalEvents[round + 1]?.label ?? "");
      expect(model.title.length).toBeGreaterThan(0);
      expect(model.question.length).toBeGreaterThan(0);
      bridge.confirmManual({ requestedM3s: 3, batteryMode: "auto" });
    }
    const done = reveal(bridge);

    expect(new Set(keys).size).toBe(6);
    expect(done).toMatchObject({ key: "completed", completed: true, question: "", nextCondition: "" });
    bridge.reset();
    expect(reveal(bridge).key).toBe(keys[0]);
    expect(reveal(bridge).nextCondition).toBe(physicalEvents[1]?.label);
  });

  it.each([
    { name: "manual play", snapshot: null, kind: "simulated" },
    { name: "a valid board reading", snapshot: () => host(hello, inputs), kind: "board-provisional" },
    { name: "a rejected board reading", snapshot: () => host(hello, "{"), kind: "board-invalid" },
  ])("labels the data source for $name", ({ snapshot, kind }) => {
    const bridge = newBridge();
    const hostSnapshot = snapshot === null ? null : snapshot();
    if (hostSnapshot !== null && hostSnapshot.inputStatus === "valid") bridge.ingest(hostSnapshot, 10);

    expect(reveal(bridge, hostSnapshot).data.kind).toBe(kind);
  });
});

describe("mission evaluation view model", () => {
  it("keeps the result pending until every round is resolved", () => {
    const bridge = newBridge();
    play(bridge, { requestedM3s: 3, batteryMode: "auto" }, 5);
    const model = evaluation(bridge);

    expect(model.status).toBe("pending");
    expect(model.criteria.map(({ met }) => met)).toEqual([null, null, null]);
  });

  it.each([
    { name: "managed battery", decision: { requestedM3s: 3, batteryMode: "auto" }, status: "victory", met: [true, true, true] },
    { name: "idle battery", decision: { requestedM3s: 3, batteryMode: "idle" }, status: "defeat", met: [true, false, true] },
  ] as const)("reports the scorecard outcome and criteria with a $name", ({ decision, status, met }) => {
    const bridge = newBridge();
    play(bridge, decision, 6);
    const model = evaluation(bridge);

    expect(model.status).toBe(bridge.snapshot().physical.scorecard.outcome);
    expect(model.status).toBe(status);
    expect(model.criteria.map(({ id }) => id)).toEqual(["critical", "total", "environment"]);
    expect(model.criteria.map(({ met: value }) => value)).toEqual(met);
    expect(model.explanation.length).toBeGreaterThan(0);
  });

  it("shows a hypothetical battery alternative for the round with the largest critical shortage", () => {
    const bridge = newBridge();
    play(bridge, { requestedM3s: 3, batteryMode: "idle" }, 6);
    const before = bridge.snapshot();
    const model = evaluation(bridge);

    expect(model.explanation.some((item) => item.includes("Alternativa hipotética"))).toBe(true);
    expect(model.explanation.some((item) => item.includes("batería en carga"))).toBe(true);
    expect(bridge.snapshot()).toEqual(before);
  });

  it("shows an unverifiable finished game as incomplete, never as a win or loss", () => {
    const bridge = newBridge();
    play(bridge, { requestedM3s: 3, batteryMode: "auto" }, 6);
    const scorecard: ScorecardResult = {
      schemaVersion: "scorecard-result/v1",
      outcome: "incomplete",
      metrics: { criticalCoverage: null, totalCoverage: null, environmentalCompliance: null },
      reasons: [{ code: "ENVIRONMENT_UNVERIFIABLE", message: "Environmental evidence must be verifiable before scoring." }],
    };
    const state = bridge.snapshot();
    const model = createMissionEvaluationViewModel({
      scorecard,
      mission: physicalScenario.mission,
      history: state.physical.history,
      counterfactual: null,
    });

    expect(model.status).toBe("incomplete");
    expect(model.criteria.map(({ met }) => met)).toEqual([null, null, null]);
    expect(model.reasons).toHaveLength(1);
  });
});
