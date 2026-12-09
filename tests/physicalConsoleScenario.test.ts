import { expect, it } from "vitest";
import { createPhysicalRoundSession } from "../src/application/round-session/createPhysicalRoundSession";
import { getPhysicalScenario, physicalScenario } from "../src/console/physicalScenario";

const score = (scenario: typeof physicalScenario, serviceFraction: number) => {
  const created = createPhysicalRoundSession({
    ...scenario,
    rounds: scenario.rounds.map((round) => ({ ...round, nonCriticalServiceFraction: serviceFraction })),
  });
  if (!created.ok) throw new Error(created.reason);
  for (let index = 0; index < 6; index += 1) {
    const result = created.session.confirm({ requestedM3s: 3, batteryMode: "auto" });
    if (!result.ok) throw new Error(result.reason);
  }
  return created.session.snapshot().scorecard.outcome;
};

it("keeps Normal unchanged and limits the Difficult variant to battery energy and capacity", () => {
  const normal = getPhysicalScenario("normal");
  const difficult = getPhysicalScenario("difficult");

  expect(normal).toEqual(physicalScenario);
  expect(normal.battery).toMatchObject({ capacityKWh: 1, energyKWh: 0.8 });
  expect(difficult).toEqual({
    ...normal,
    battery: { ...normal.battery, capacityKWh: 0.5, energyKWh: 0.4 },
  });
});

it.each([
  { difficulty: "normal", serviceFraction: 0.5, outcome: "victory" },
  { difficulty: "difficult", serviceFraction: 0, outcome: "defeat" },
  { difficulty: "difficult", serviceFraction: 1, outcome: "victory" },
] as const)("runs the six-round models in $difficulty with service fraction $serviceFraction", ({ difficulty, serviceFraction, outcome }) => {
  expect(score(getPhysicalScenario(difficulty), serviceFraction)).toBe(outcome);
});

it("runs the console example through six decisions and starts a fresh session", () => {
  const created = createPhysicalRoundSession(physicalScenario);
  if (!created.ok) throw new Error(created.reason);
  const game = created.session;
  const rejected = game.confirm({ requestedM3s: -1, batteryMode: "auto" });
  expect(rejected.ok).toBe(false);
  expect(game.snapshot().roundIndex).toBe(0);
  for (const batteryMode of ["auto", "reserve", "discharge", "auto", "reserve", "discharge"] as const) {
    expect(game.confirm({ requestedM3s: 1, batteryMode }).ok).toBe(true);
  }
  const finished = game.snapshot();
  expect(finished.history).toHaveLength(6);
  expect(finished.scorecard.outcome).not.toBe("incomplete");
  const restarted = createPhysicalRoundSession(physicalScenario);
  if (!restarted.ok) throw new Error(restarted.reason);
  expect(restarted.session.snapshot().roundIndex).toBe(0);
  expect(restarted.session.snapshot().batteryEnergyKWh).toBe(physicalScenario.battery.energyKWh);
});

it("applies the six event conditions to the models and reproduces the same run", () => {
  const play = () => {
    const created = createPhysicalRoundSession(physicalScenario);
    if (!created.ok) throw new Error(created.reason);
    for (let index = 0; index < 6; index += 1) {
      const result = created.session.confirm({ requestedM3s: 1, batteryMode: "reserve" });
      if (!result.ok) throw new Error(result.reason);
    }
    return created.session.snapshot();
  };
  const first = play();
  expect(play()).toEqual(first);
  const [base, heat, river, peak, light, combined] = first.history;
  expect(heat.generation.pv.nextCellC).toBeGreaterThan(base.generation.pv.nextCellC);
  expect(river.generation.hydro.turbineM3s).toBe(0.5);
  expect(river.generation.hydro.bypassM3s).toBe(1);
  expect(peak.scorecardRound.demand.critical).toBeCloseTo((physicalScenario.rounds[3]?.criticalDemandKW ?? 0) / 60, 12);
  expect(peak.scorecardRound.demand.critical).toBeGreaterThan(base.scorecardRound.demand.critical);
  expect(light.generation.pv.powerKW).toBeLessThan(base.generation.pv.powerKW);
  expect(combined.generation.hydro.turbineM3s).toBe(0.5);
  expect(combined.scorecardRound.demand.critical).toBeCloseTo((physicalScenario.rounds[5]?.criticalDemandKW ?? 0) / 60, 12);
  expect(combined.generation.pv.powerKW).toBeLessThan(base.generation.pv.powerKW);
  expect(first.simulatedS).toBe(360);
  expect(first.scorecard.outcome).not.toBe("incomplete");
  expect(createPhysicalRoundSession(physicalScenario).ok).toBe(true);
});
