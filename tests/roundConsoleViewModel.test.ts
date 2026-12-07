import { describe, expect, it } from "vitest";

import { EXPECTED_ROUND_COUNT } from "../src/application/round-session/roundSessionPort";
import {
  createRoundConsoleViewModel,
  MAX_CURRENT_ROUND_ID_LENGTH,
  MAX_REASON_CODE_LENGTH,
} from "../src/console/createRoundConsoleViewModel";
import { activeSnapshot } from "./roundConsoleFixtures";

describe("round console view model", () => {
  it("exports the fixed six-round product contract", () => {
    expect(EXPECTED_ROUND_COUNT).toBe(6);
  });

  it.each([
    ["unavailable", "Sesión no disponible.", false, 0, 0, null],
    ["waiting-input", "Esperando una entrada validada.", false, 1, 6, "round-2"],
    ["ready", "Entrada validada lista para confirmar.", true, 1, 6, "round-2"],
    ["reset-required", "Se requiere reiniciar la sesión.", false, 1, 6, "round-2"],
    ["completed", "Sesión completada.", false, 6, 6, null],
  ] as const)("maps %s with honest status and confirmation text", (
    status,
    text,
    allowed,
    roundIndex,
    roundCount,
    currentRoundId,
  ) => {
    const snapshot = activeSnapshot({
      status,
      roundIndex,
      roundCount,
      currentRoundId,
      confirmationAllowed: allowed,
    });
    const viewModel = createRoundConsoleViewModel(snapshot);

    expect(viewModel.status.text).toBe(text);
    expect(viewModel.confirmation).toEqual({
      allowed,
      text: `Confirmación disponible: ${allowed ? "sí" : "no"}.`,
    });
    expect(viewModel.status.reasonCode).toBe(snapshot.reasonCode);
    expect(viewModel.status.reasonText).toContain(snapshot.reasonCode);
  });

  it.each([
    activeSnapshot({ status: "ready", roundIndex: -1, confirmationAllowed: true }),
    activeSnapshot({ status: "ready", roundIndex: 6, confirmationAllowed: true }),
    activeSnapshot({ status: "ready", roundIndex: Number.MAX_SAFE_INTEGER, confirmationAllowed: true }),
    activeSnapshot({ status: "ready", roundCount: 5, confirmationAllowed: true }),
    activeSnapshot({ status: "ready", roundCount: 7, confirmationAllowed: true }),
    activeSnapshot({ status: "ready", roundCount: Number.MAX_SAFE_INTEGER, confirmationAllowed: true }),
    activeSnapshot({ status: "ready", roundCount: 0, confirmationAllowed: true }),
    activeSnapshot({ status: "ready", currentRoundId: "", confirmationAllowed: true }),
    activeSnapshot({ status: "ready", currentRoundId: null, confirmationAllowed: true }),
    activeSnapshot({ status: "ready", currentRoundId: "round-1", confirmationAllowed: true }),
    activeSnapshot({ status: "ready", currentRoundId: "round-unknown", confirmationAllowed: true }),
    activeSnapshot({ status: "completed", roundIndex: 6, currentRoundId: "round-6" }),
    activeSnapshot({ status: "completed", roundIndex: 5, currentRoundId: null }),
    activeSnapshot({ status: "completed", roundIndex: 7, currentRoundId: null }),
    activeSnapshot({ status: "completed", roundIndex: Number.MAX_SAFE_INTEGER, currentRoundId: null }),
    activeSnapshot({ status: "completed", roundIndex: 6, roundCount: 5, currentRoundId: null }),
    activeSnapshot({ status: "completed", roundIndex: 6, roundCount: 7, currentRoundId: null }),
    activeSnapshot({ status: "completed", roundIndex: 6, roundCount: Number.MAX_SAFE_INTEGER, currentRoundId: null }),
    activeSnapshot({ status: "unavailable", roundIndex: 0, roundCount: 6, currentRoundId: null }),
    activeSnapshot({ roundIndex: Number.NaN }),
    activeSnapshot({ roundCount: Number.POSITIVE_INFINITY }),
    activeSnapshot({ roundIndex: Number.MAX_SAFE_INTEGER + 1 }),
    activeSnapshot({ currentRoundId: "r".repeat(MAX_CURRENT_ROUND_ID_LENGTH + 1) }),
    activeSnapshot({ reasonCode: "R".repeat(MAX_REASON_CODE_LENGTH + 1) }),
    { ...activeSnapshot(), status: "unknown" },
  ])("fails closed for invalid bounds or combinations", (snapshot) => {
    const viewModel = createRoundConsoleViewModel(snapshot);

    expect(viewModel.status.code).toBe("unavailable");
    expect(viewModel.status.reasonCode).toBe("SNAPSHOT_INVALIDO");
    expect(viewModel.progress.text).toBe("Progreso: ronda no disponible.");
    expect(viewModel.confirmation.allowed).toBe(false);
  });

  it.each([0, EXPECTED_ROUND_COUNT - 1])("accepts active boundary index %s", (roundIndex) => {
    const viewModel = createRoundConsoleViewModel(activeSnapshot({
      roundIndex,
      currentRoundId: `round-${roundIndex + 1}`,
    }));

    expect(viewModel.status.reasonCode).toBe("ENTRADA_PENDIENTE");
    expect(viewModel.progress.index).toBe(roundIndex);
    expect(viewModel.progress.count).toBe(EXPECTED_ROUND_COUNT);
  });

  it.each([
    [0, "Condición base", "¿Entendemos el tablero y qué cargas debemos priorizar?"],
    [1, "Temperatura alta", "¿Cómo cambia la estrategia cuando el panel trabaja más caliente?"],
    [2, "Río bajo", "¿Qué consigna hidro es posible sin vulnerar el caudal ecológico?"],
    [3, "Pico de demanda", "¿Qué cargas protegemos y cuándo usamos la batería?"],
    [4, "Luz reducida", "¿Cómo administramos la reserva sin inventar generación?"],
    [5, "Combinación final", "¿Podemos sostener la ciudad y justificar todas las decisiones?"],
  ] as const)("maps round %s to canonical provisional copy", (roundIndex, title, question) => {
    const viewModel = createRoundConsoleViewModel(activeSnapshot({
      roundIndex,
      currentRoundId: `round-${roundIndex + 1}`,
    }));

    expect(viewModel.scenario).toMatchObject({ title, question });
  });

  it.each([
    ["unavailable", false, true], ["unavailable", true, false],
    ["waiting-input", false, true], ["waiting-input", true, false],
    ["ready", false, false], ["ready", true, true],
    ["reset-required", false, true], ["reset-required", true, false],
    ["completed", false, true], ["completed", true, false],
  ] as const)("enforces the %s confirmation invariant for %s", (status, confirmationAllowed, valid) => {
    const shape = status === "unavailable"
      ? { roundIndex: 0, roundCount: 0, currentRoundId: null }
      : status === "completed"
        ? { roundIndex: 6, roundCount: 6, currentRoundId: null }
        : {};
    const viewModel = createRoundConsoleViewModel(activeSnapshot({ status, confirmationAllowed, ...shape }));
    expect(viewModel.status.reasonCode === "ENTRADA_PENDIENTE").toBe(valid);
    expect(viewModel.confirmation.allowed).toBe(valid && status === "ready");
  });

  it("rejects inherited, hidden, symbol, extra, accessor, and unsupported-prototype fields", () => {
    const inherited = Object.assign(Object.create({ status: "waiting-input" }), activeSnapshot());
    delete inherited.status;
    const hidden = activeSnapshot();
    Object.defineProperty(hidden, "hidden", { value: true });
    const symbol = Object.assign(activeSnapshot(), { [Symbol("extra")]: true });
    const accessor = activeSnapshot();
    let getterCalls = 0;
    Object.defineProperty(accessor, "reasonCode", { enumerable: true, get: () => { getterCalls += 1; return "NO"; } });

    for (const value of [inherited, hidden, symbol, { ...activeSnapshot(), extra: true }, accessor, new (class { constructor() { Object.assign(this, activeSnapshot()); } })()]) {
      expect(createRoundConsoleViewModel(value).status.reasonCode).toBe("SNAPSHOT_INVALIDO");
    }
    expect(getterCalls).toBe(0);
  });

  it("captures proxy-backed data once without direct reads or native error leaks", () => {
    let directReads = 0;
    const descriptorReads = new Map<PropertyKey, number>();
    const changing = new Proxy(activeSnapshot({ status: "ready", confirmationAllowed: true }), {
      get() { directReads += 1; return directReads % 2 ? "ready" : "completed"; },
      getOwnPropertyDescriptor(target, key) {
        descriptorReads.set(key, (descriptorReads.get(key) ?? 0) + 1);
        return Reflect.getOwnPropertyDescriptor(target, key);
      },
    });
    const throwing = new Proxy({}, { ownKeys() { throw new Error("trap"); } });
    const revoked = Proxy.revocable(activeSnapshot(), {});
    revoked.revoke();

    expect(createRoundConsoleViewModel(changing).status.code).toBe("ready");
    expect(directReads).toBe(0);
    expect([...descriptorReads.values()]).toEqual([1, 1, 1, 1, 1, 1]);
    for (const hostile of [throwing, revoked.proxy]) {
      expect(() => createRoundConsoleViewModel(hostile)).not.toThrow();
      expect(createRoundConsoleViewModel(hostile).status.reasonCode).toBe("SNAPSHOT_INVALIDO");
    }
  });

  it("returns deterministic, deeply immutable view models", () => {
    const snapshot = activeSnapshot({ status: "ready", confirmationAllowed: true });
    const first = createRoundConsoleViewModel(snapshot);
    const second = createRoundConsoleViewModel({ ...snapshot });

    expect(first).toEqual(second);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.status)).toBe(true);
    expect(Object.isFrozen(first.progress)).toBe(true);
    expect(Object.isFrozen(first.scenario)).toBe(true);
    expect(Object.isFrozen(first.confirmation)).toBe(true);
    expect(Object.isFrozen(first.notice)).toBe(true);
  });

  it.each([
    ["unavailable", "SNAPSHOT_INVALIDO", "blocking", "Entrada no disponible"],
    ["reset-required", "SESSION_RESET_REQUIRED", "blocking", "Reinicio requerido"],
    ["waiting-input", "DEVICE_DISCONNECTED", "attention", "Entrada desconectada"],
    ["waiting-input", "NEW_INPUT_REQUIRED", "attention", "Nueva entrada requerida"],
    ["waiting-input", "MALFORMED_JSON", "attention", "Entrada rechazada o pendiente"],
  ] as const)("maps %s/%s to a redundant visible notice", (
    status,
    reasonCode,
    level,
    title,
  ) => {
    const shape = status === "unavailable"
      ? { roundIndex: 0, roundCount: 0, currentRoundId: null }
      : {};
    const viewModel = createRoundConsoleViewModel(activeSnapshot({
      status,
      reasonCode,
      ...shape,
    }));

    expect(viewModel.notice).toMatchObject({ level, title });
    expect(viewModel.status.reasonCode).toBe(reasonCode);
    expect(viewModel.status.reasonText).toContain(reasonCode);
  });

  it.each([
    activeSnapshot({ status: "ready", reasonCode: "SNAPSHOT_READY", confirmationAllowed: true }),
    activeSnapshot({
      status: "completed",
      reasonCode: "LIFECYCLE_COMPLETED",
      roundIndex: 6,
      currentRoundId: null,
    }),
  ])("does not show an alert when no action is required", (snapshot) => {
    expect(createRoundConsoleViewModel(snapshot).notice).toBeNull();
  });
});
