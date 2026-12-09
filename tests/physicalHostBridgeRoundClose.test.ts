import { describe, expect, it } from "vitest";
import { bridge, hostSnapshot } from "./physicalHostBridgeFixtures";

describe("physical host bridge round projection and closing", () => {
  it("projects a manual decision without changing the game and matches what closing saves", () => {
    const game = bridge();
    const before = game.snapshot();
    const decision = { requestedM3s: 2, batteryMode: "auto" } as const;

    const projection = game.projectManual(decision);

    expect(game.snapshot()).toEqual(before);
    expect(projection).toMatchObject({ roundIndex: 0, origin: "manual", record: { decision } });
    game.confirmManual(decision);
    expect(game.snapshot().physical.history[0]).toEqual(projection?.record);
  });

  it("has nothing to project once the six rounds are saved", () => {
    const game = bridge();
    for (let round = 0; round < 6; round += 1) game.confirmManual({ requestedM3s: 3, batteryMode: "auto" });

    expect(game.projectManual({ requestedM3s: 3, batteryMode: "auto" })).toBeNull();
    expect(game.projectPending(0)).toEqual({ ok: false, reason: "SESSION_COMPLETED" });
  });

  it("projects the latest fresh board reading without needing the confirm button", () => {
    const game = bridge();
    expect(game.projectPending(100)).toEqual({ ok: false, reason: "INPUT_INVALID" });

    game.ingest(hostSnapshot(1, { confirm: false, hydroSetpoint: 0.6, batteryMode: "discharge" }), 100);
    const result = game.projectPending(300);

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);
    expect(result.projection).toMatchObject({ roundIndex: 0, origin: "device", record: { decision: { batteryMode: "discharge" } } });
    expect(game.snapshot().physical.history).toHaveLength(0);
  });

  it("refuses to project a stale board reading instead of using old data", () => {
    const game = bridge();
    game.ingest(hostSnapshot(1, { confirm: false }), 100);

    expect(game.projectPending(100 + 500)).toMatchObject({ ok: true });
    expect(game.projectPending(100 + 501)).toEqual({ ok: false, reason: "INPUT_STALE" });
  });

  it("closes the round with the latest board reading even when the confirm button was not pressed", () => {
    const game = bridge();
    game.ingest(hostSnapshot(1, { confirm: false, batteryMode: "charge" }), 100);

    expect(game.confirm(200)).toMatchObject({ ok: false, reason: "CONFIRMATION_REQUIRED" });
    const closed = game.closeRound(200);

    expect(closed).toMatchObject({ ok: true, reason: "ROUND_RESOLVED" });
    expect(game.snapshot()).toMatchObject({ pendingInput: false, physical: { roundIndex: 1 } });
    expect(game.snapshot().roundSources[0]).toMatchObject({ kind: "device", sequence: 1 });
    expect(game.snapshot().physical.history[0]?.decision.batteryMode).toBe("charge");
  });

  it("does not close a round from a missing or stale board reading", () => {
    const game = bridge();
    expect(game.closeRound(100)).toMatchObject({ ok: false, reason: "INPUT_INVALID" });

    game.ingest(hostSnapshot(1, { confirm: false }), 100);
    expect(game.closeRound(100 + 501)).toMatchObject({ ok: false, reason: "INPUT_STALE" });
    expect(game.snapshot().physical.roundIndex).toBe(0);
  });
});
