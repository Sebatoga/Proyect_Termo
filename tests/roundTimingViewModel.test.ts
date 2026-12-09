import { describe, expect, it } from "vitest";
import { createRoundClock, ROUND_DURATION_MS } from "../src/application/round-session/createRoundClock";
import { createRoundClockViewModel, createRoundProjectionViewModel } from "../src/console/createRoundTimingViewModel";
import { physicalScenario } from "../src/console/physicalScenario";
import { bridge } from "./physicalHostBridgeFixtures";

const running = (elapsedMs: number) => {
  const clock = createRoundClock();
  clock.start(0);
  return clock.tick(elapsedMs);
};

describe("round clock view model", () => {
  it.each([
    { remainingMs: ROUND_DURATION_MS, text: "1:15", remainingFraction: 1 },
    { remainingMs: 14_001, text: "0:15", remainingFraction: 14_001 / ROUND_DURATION_MS },
    { remainingMs: 0, text: "0:00", remainingFraction: 0 },
  ])("shows $remainingMs ms as $text", ({ remainingMs, text, remainingFraction }) => {
    const model = createRoundClockViewModel(running(ROUND_DURATION_MS - remainingMs));

    expect(model.timeText).toBe(text);
    expect(model.remainingFraction).toBeCloseTo(remainingFraction, 9);
  });

  it("offers start only before a round, next only in review and closing only while deciding", () => {
    const clock = createRoundClock();
    const states = [clock.snapshot()];
    clock.start(0);
    states.push(clock.snapshot());
    clock.pause(1_000, "board-reading");
    states.push(clock.snapshot());
    clock.resume(1_000);
    clock.resolve();
    states.push(clock.snapshot());

    expect(states.map((state) => {
      const { canStart, canClose, canAdvance } = createRoundClockViewModel(state);
      return [canStart, canClose, canAdvance];
    })).toEqual([[true, false, false], [false, true, false], [false, true, false], [false, false, true]]);
  });

  it("warns in words, not only color, in the last 15 seconds", () => {
    const calm = createRoundClockViewModel(running(10_000));
    const warning = createRoundClockViewModel(running(ROUND_DURATION_MS - 15_000));

    expect(calm.warning).toBe(false);
    expect(warning).toMatchObject({ warning: true });
    expect(warning.status).toContain("15 segundos");
    expect(warning.status).not.toBe(calm.status);
  });

  it("explains each pause reason without blaming the team", () => {
    const board = createRoundClock();
    board.start(0);
    board.pause(0, "board-reading");
    const manual = createRoundClock();
    manual.start(0);
    manual.pause(0, "manual-decision");

    const [boardText, manualText] = [board, manual].map((clock) => createRoundClockViewModel(clock.snapshot()).status);
    expect(boardText).toContain("tablero");
    expect(manualText).toContain("consigna");
    expect(boardText).toContain("no corre");
  });
});

describe("round projection view model", () => {
  const model = (decision: Parameters<ReturnType<typeof bridge>["projectManual"]>[0], played = 0) => {
    const game = bridge();
    for (let round = 0; round < played; round += 1) game.confirmManual({ requestedM3s: 3, batteryMode: "auto" });
    const projection = game.projectManual(decision);
    const round = physicalScenario.rounds[game.snapshot().physical.roundIndex];
    if (projection === null || !round) throw new Error("no projection");
    return createRoundProjectionViewModel({ projection, round, reason: null });
  };

  it("projects coverage, reserve, flow and generation before anything is saved", () => {
    const projection = model({ requestedM3s: 3, batteryMode: "auto" });

    expect(projection.rows.map(({ id }) => id)).toEqual(["critical", "total", "reserve", "flow", "generation"]);
    expect(projection.label).toContain("aún no guardada");
    expect(projection.level).toBe("normal");
  });

  it("flags critical load that would stay unserved", () => {
    const projection = model({ requestedM3s: 0, batteryMode: "idle" });

    expect(projection.level).toBe("critical");
    expect(projection.summary).toContain("sin servicio");
    expect(projection.rows[0]?.value).not.toBe("100 %");
  });

  it("shows the requested flow against the accepted one and the ecological limit", () => {
    const projection = model({ requestedM3s: 3, batteryMode: "auto" }, 2);
    const flow = projection.rows.find(({ id }) => id === "flow");

    expect(flow?.detail).toContain("límite ecológico");
    expect(flow?.detail).toContain("3");
  });

  it("has no numbers when there is no usable decision or reading", () => {
    const board = createRoundProjectionViewModel({ projection: null, round: physicalScenario.rounds[0], reason: "board-reading" });
    const manual = createRoundProjectionViewModel({ projection: null, round: physicalScenario.rounds[0], reason: "manual-decision" });

    expect(board.rows).toEqual([]);
    expect(board.summary).toContain("tablero");
    expect(manual.summary).toContain("consigna");
    expect(board.level).toBe("none");
  });
});
