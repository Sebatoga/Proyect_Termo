import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FakeWebSerialPort } from "./fakeWebSerialPort";

vi.mock("phaser", () => ({ default: { AUTO: 0, Scale: { FIT: 0, CENTER_BOTH: 0 }, Game: class {}, Scene: class {} } }));

class ElementStub extends EventTarget {
  textContent = "";
  hidden = false;
  disabled = false;
  value = "auto";
  valueAsNumber = 1;
  validity = { valid: true };
  dataset: Record<string, string> = {};
  className = "";
  readonly styleProperties = new Map<string, string>();
  readonly style = { setProperty: (name: string, value: string) => { this.styleProperties.set(name, value); } };
  children: ElementStub[] = [];
  private readonly attributes = new Map<string, string>();
  constructor(private readonly elements: Map<string, ElementStub>) { super(); }
  querySelector(selector: string): ElementStub | null { return this.elements.get(selector) ?? null; }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  removeAttribute(name: string): void { this.attributes.delete(name); }
  replaceChildren(...children: ElementStub[]): void { this.children = children; }
  append(...children: ElementStub[]): void { this.children.push(...children); }
  reset(): void {}
  focus(): void {}
}

beforeEach(() => {
  vi.stubGlobal("navigator", { serial: undefined });
  vi.stubGlobal("window", {
    setInterval: (callback: () => void, milliseconds: number) => globalThis.setInterval(callback, milliseconds),
    clearInterval: (timer: number) => globalThis.clearInterval(timer),
    addEventListener: () => undefined,
  });
});

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

async function mountEntry(): Promise<(selector: string) => ElementStub> {
  const elements = new Map<string, ElementStub>();
  const element = (selector: string): ElementStub => {
    let target = elements.get(selector);
    if (!target) { target = new ElementStub(elements); elements.set(selector, target); }
    return target;
  };
  const root = element("#physical-simulation");
  root.querySelector = (selector: string) => element(selector);
  vi.stubGlobal("document", { querySelector: element, createElement: () => new ElementStub(elements), addEventListener: () => undefined, removeEventListener: () => undefined });
  await import("../src/main");
  return element;
}

it("associates a hydro error with the invalid field and clears it after correction", async () => {
  const element = await mountEntry();
  const hydro = element("#physical-hydro");
  const error = element("#physical-error");
  const progress = element("#physical-progress");
  const initialProgress = progress.textContent;
  hydro.valueAsNumber = 4;
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));

  expect(progress.textContent).toBe(initialProgress);
  expect(element("#physical-history").children).toHaveLength(0);
  expect(error.hidden).toBe(false);
  expect.soft(hydro.getAttribute("aria-invalid")).toBe("true");
  expect.soft((hydro.getAttribute("aria-describedby") ?? "").split(/\s+/)).toContain("physical-error");

  hydro.valueAsNumber = 1;
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  expect(hydro.getAttribute("aria-invalid")).not.toBe("true");
  expect((hydro.getAttribute("aria-describedby") ?? "").split(/\s+/)).not.toContain("physical-error");
  expect(error.hidden).toBe(true);
  expect(progress.textContent).not.toBe(initialProgress);
  expect(element("#physical-history").children).toHaveLength(1);
});

it("opens and closes the game manual and returns focus to its button", async () => {
  const element = await mountEntry();
  const dialog = Object.assign(element("#game-manual"), {
    showModal: vi.fn(),
    close: vi.fn(() => { dialog.dispatchEvent(new Event("close")); }),
  });
  const open = Object.assign(element("#open-game-manual"), { focus: vi.fn() });

  open.dispatchEvent(new Event("click"));
  expect(dialog.showModal).toHaveBeenCalledTimes(1);
  element("#close-game-manual").dispatchEvent(new Event("click"));

  expect(dialog.close).toHaveBeenCalledTimes(1);
  expect(open.focus).toHaveBeenCalledTimes(1);
});

it("keeps resolved-round elements in place across live re-renders so animations do not replay", async () => {
  const element = await mountEntry();
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  const stage = element("#flow-strip").children[0];
  const card = element("#flow-cards").children[0];
  const step = element("#round-track").children[0];
  const criterion = element("#mission-criteria").children[0];
  const phase = element("#round-flows").dataset.phase;

  element("#device-lines").value = "{";
  element("#process-device-lines").dispatchEvent(new Event("click"));

  expect(element("#flow-strip").children[0]).toBe(stage);
  expect(element("#flow-cards").children[0]).toBe(card);
  expect(element("#round-track").children[0]).toBe(step);
  expect(element("#mission-criteria").children[0]).toBe(criterion);
  expect(element("#round-flows").dataset.phase).toBe(phase);
});

it("hides the round instruction on completion and restores it on reset", async () => {
  const element = await mountEntry();
  const progress = element("#physical-progress");
  const instruction = element("#physical-instruction");
  const initialProgress = progress.textContent;
  expect(instruction.hidden).toBe(false);
  expect(element("#round-reveal").dataset.key).toBe("round-1");
  expect(element("#mission-evaluation").dataset.status).toBe("pending");
  const revealPhases = new Set<string | undefined>();
  for (let round = 0; round < 6; round += 1) {
    element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
    revealPhases.add(element("#round-reveal").dataset.phase);
    expect(element("#round-flows").dataset.key).toBe(`round-${round + 1}`);
  }
  expect(revealPhases).toEqual(new Set(["a", "b"]));
  expect(element("#round-reveal").dataset.key).toBe("completed");
  expect(["victory", "defeat"]).toContain(element("#mission-evaluation").dataset.status);
  expect(element("#mission-criteria").children.map((item) => item.dataset.criterion)).toEqual(["critical", "total", "environment"]);

  expect(element("#physical-history").children).toHaveLength(6);
  expect(progress.textContent).not.toBe(initialProgress);
  expect(element("#physical-confirm").disabled).toBe(true);
  expect.soft(instruction.hidden).toBe(true);

  element("#physical-reset").dispatchEvent(new Event("click"));
  expect(element("#round-reveal").dataset.key).toBe("round-1");
  expect(element("#mission-evaluation").dataset.status).toBe("pending");
  expect(element("#round-flows").dataset.key).toBe("none");
  expect(element("#round-flows").dataset.phase).toBeUndefined();
  expect(progress.textContent).toBe(initialProgress);
  expect(element("#physical-history").children).toHaveLength(0);
  expect(element("#physical-confirm").disabled).toBe(false);
  expect(instruction.hidden).toBe(false);
});

it("initializes and advances the physical simulation through the application entry point", async () => {
  const elements = new Map<string, ElementStub>();
  const element = (id: string): ElementStub => {
    let target = elements.get(id);
    if (!target) { target = new ElementStub(elements); elements.set(id, target); }
    return target;
  };
  for (const id of ["physical-simulation", "physical-form", "physical-hydro", "physical-battery", "physical-progress", "physical-error", "physical-confirm", "physical-reset", "physical-empty", "physical-history", "physical-result", "console-status", "round-scenario", "round-guide-title", "round-guide-question", "session-notice", "session-notice-label", "session-notice-title", "session-notice-message", "load-simulated-input", "confirm-simulated-round", "reset-simulated-session", "run-malformed-input-diagnostic", "observation-announcement", "accepted-input-summary", "accepted-input-values", "simulated-trace", "device-panel", "connect-serial", "disconnect-serial", "serial-connection-status", "device-lines", "process-device-lines", "disconnect-device", "reset-device-reading", "device-status", "device-summary", "device-issue", "device-values", "device-announcement", "physical-source", "round-track", "live-readings", "live-summary", "live-values", "round-flows", "flow-state", "flow-strip", "flow-cards", "round-reveal", "round-reveal-step", "round-reveal-title", "round-reveal-question", "round-reveal-condition", "round-reveal-data", "round-reveal-action", "mission-evaluation", "mission-sequence", "mission-criteria", "mission-reasons", "mission-explanation", "open-game-manual", "game-manual", "close-game-manual", "music-toggle"]) element(`#${id}`);
  for (const id of ["physical-battery-error", "physical-form-error", "physical-battery-help", "physical-instruction"]) element(`#${id}`);
  vi.stubGlobal("document", { querySelector: (selector: string) => elements.get(selector) ?? null, createElement: () => new ElementStub(elements), addEventListener: () => undefined, removeEventListener: () => undefined });

  await import("../src/main");
  element("#physical-battery").value = "idle";
  const submit = new Event("submit", { cancelable: true });
  element("#physical-form").dispatchEvent(submit);

  expect(submit.defaultPrevented).toBe(true);
  expect(element("#physical-history").children).toHaveLength(1);
  expect(element("#physical-empty").hidden).toBe(true);
  expect(element("#physical-history").children[0]?.textContent).toContain("batería inactiva");

  element("#device-lines").value = [
    JSON.stringify({ type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0, calibrationVersion: "sim-v1", status: "valid", capabilities: ["inputs", "output"] }),
    ...Array.from({ length: 6 }, (_, index) => JSON.stringify({
      type: "inputs", protocolVersion: 1, sequence: index + 1, uptimeMs: (index + 1) * 100, calibrationVersion: "sim-v1", status: "valid",
      values: {
        lightProxy: { value: index === 4 ? 0.2 : 0.72, status: "valid" }, temperature: { value: index === 1 ? 40 : 24.5, status: "valid" },
        hydroSetpoint: { value: 0.4, status: "valid" }, batteryMode: { value: index === 2 ? "charge" : "idle", status: "valid" },
        loadPriority: { value: index === 3 ? "critical" : "balanced", status: "valid" }, confirm: { value: true, status: "valid" },
      },
    })),
  ].join("\n");
  element("#process-device-lines").dispatchEvent(new Event("click"));

  const rounds = element("#physical-history").children;
  expect(rounds).toHaveLength(6);
  expect(rounds.map((round) => round.dataset.source)).toEqual(["manual", ...Array(5).fill("pasted-lines")]);
  expect(element("#physical-confirm").disabled).toBe(true);
});

it("blocks the manual fallback while an accepted device input drives the primary game", async () => {
  const element = await mountEntry();
  element("#device-lines").value = [
    JSON.stringify({ type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0, calibrationVersion: "sim-v1", status: "valid", capabilities: ["inputs", "output"] }),
    JSON.stringify({
      type: "inputs", protocolVersion: 1, sequence: 1, uptimeMs: 100, calibrationVersion: "sim-v1", status: "valid",
      values: {
        lightProxy: { value: 0.72, status: "valid" }, temperature: { value: 24.5, status: "valid" },
        hydroSetpoint: { value: 0.4, status: "valid" }, batteryMode: { value: "idle", status: "valid" },
        loadPriority: { value: "balanced", status: "valid" }, confirm: { value: false, status: "valid" },
      },
    }),
  ].join("\n");
  element("#process-device-lines").dispatchEvent(new Event("click"));

  expect(element("#physical-confirm").disabled).toBe(true);
  expect(element("#physical-hydro").disabled).toBe(true);
  expect(element("#live-readings").dataset.status).toBe("valid");
  expect(element("#physical-source").dataset.mode).toBe("device");
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  expect(element("#physical-history").children).toHaveLength(0);
  expect(element("#round-flows").dataset.level).toBe("none");

  element("#disconnect-device").dispatchEvent(new Event("click"));
  expect(element("#physical-confirm").disabled).toBe(false);
  expect(element("#live-readings").dataset.status).toBe("disconnected");
  expect(element("#physical-source").dataset.mode).toBe("device-lost");
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  expect(element("#physical-history").children.map((round) => round.dataset.source)).toEqual(["manual"]);
  expect(element("#flow-cards").children.map((card) => card.dataset.card)).toEqual(["pv", "hydro", "battery", "loads"]);
  expect(element("#round-track").children.map((step) => step.dataset.status)).toEqual(["done", "current", "pending", "pending", "pending", "pending"]);
});

it("feeds serial JSON Lines through the canonical adapter and physical host bridge", async () => {
  const port = new FakeWebSerialPort();
  vi.stubGlobal("navigator", { serial: { requestPort: async () => port } });
  const elements = new Map<string, ElementStub>();
  const element = (id: string): ElementStub => {
    let target = elements.get(id);
    if (!target) { target = new ElementStub(elements); elements.set(id, target); }
    return target;
  };
  for (const id of ["physical-simulation", "physical-form", "physical-hydro", "physical-battery", "physical-progress", "physical-error", "physical-confirm", "physical-reset", "physical-empty", "physical-history", "physical-result", "console-status", "round-scenario", "round-guide-title", "round-guide-question", "session-notice", "session-notice-label", "session-notice-title", "session-notice-message", "load-simulated-input", "confirm-simulated-round", "reset-simulated-session", "run-malformed-input-diagnostic", "observation-announcement", "accepted-input-summary", "accepted-input-values", "simulated-trace", "device-panel", "connect-serial", "disconnect-serial", "serial-connection-status", "device-lines", "process-device-lines", "disconnect-device", "reset-device-reading", "device-status", "device-summary", "device-issue", "device-values", "device-announcement", "physical-source", "round-track", "live-readings", "live-summary", "live-values", "round-flows", "flow-state", "flow-strip", "flow-cards", "round-reveal", "round-reveal-step", "round-reveal-title", "round-reveal-question", "round-reveal-condition", "round-reveal-data", "round-reveal-action", "mission-evaluation", "mission-sequence", "mission-criteria", "mission-reasons", "mission-explanation", "open-game-manual", "game-manual", "close-game-manual", "music-toggle"]) element(`#${id}`);
  for (const id of ["physical-battery-error", "physical-form-error", "physical-battery-help", "physical-instruction"]) element(`#${id}`);
  vi.stubGlobal("document", { querySelector: (selector: string) => elements.get(selector) ?? null, createElement: () => new ElementStub(elements), addEventListener: () => undefined, removeEventListener: () => undefined });

  await import("../src/main");
  element("#connect-serial").dispatchEvent(new Event("click"));
  await port.waitForWrites(1);

  expect(port.openedBaudRate).toBe(115200);
  expect(JSON.parse(port.writes[0] ?? "null")).toMatchObject({
    type: "output",
    sequence: 0,
    leds: { connection: "on", inputStatus: "alert", supply: "off", reserveAlert: "on" },
  });
  expect(element("#process-device-lines").disabled).toBe(true);

  const messages = [
    {
      type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0,
      calibrationVersion: "serial-test-v1", status: "valid", capabilities: ["inputs", "output"],
    },
    ...Array.from({ length: 6 }, (_, index) => ({
      type: "inputs", protocolVersion: 1, sequence: index + 1, uptimeMs: (index + 1) * 80,
      calibrationVersion: "serial-test-v1", status: "valid",
      values: {
        lightProxy: { value: 0.72, status: "valid" },
        temperature: { value: 24.5, status: "valid" },
        hydroSetpoint: { value: 0.4, status: "valid" },
        batteryMode: { value: "idle", status: "valid" },
        loadPriority: { value: "balanced", status: "valid" },
        confirm: { value: true, status: "valid" },
      },
    })),
  ];
  port.push(`${messages.map((message) => JSON.stringify(message)).join("\n")}\n`);

  await vi.waitFor(() => {
    expect(element("#physical-history").children).toHaveLength(6);
  });
  expect(element("#device-status").dataset.level).toBe("valid");
  expect(element("#physical-history").children.every((round) => round.dataset.source === "serial")).toBe(true);
  expect(element("#physical-confirm").disabled).toBe(true);

  const writesBeforeClose = port.writes.length;
  element("#disconnect-serial").dispatchEvent(new Event("click"));
  await port.waitForWrites(writesBeforeClose + 1);
  await vi.waitFor(() => { expect(port.closeCalls).toBe(1); });

  const safeOutput = JSON.parse(port.writes.at(-1) ?? "null");
  expect(safeOutput.leds).toEqual({
    connection: "off", inputStatus: "alert", supply: "off", reserveAlert: "on",
  });
  const leds = port.writes.map((line) => JSON.parse(line).leds);
  expect(leds.every((led) => led.supply === "off" || (led.connection === "on" && led.inputStatus === "ok"))).toBe(true);
  expect(element("#device-status").dataset.level).toBe("disconnected");
  expect(element("#device-summary").textContent).toContain("seis valores quedan vacíos");
  expect(element("#reset-device-reading").disabled).toBe(false);
});

it("keeps the game when the board reconnects after a reboot", async () => {
  const ports = [new FakeWebSerialPort(), new FakeWebSerialPort()];
  let opened = 0;
  vi.stubGlobal("navigator", { serial: { requestPort: async () => ports[opened++] } });
  const element = await mountEntry();
  const boardLines = (count: number) => [
    { type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0, calibrationVersion: "reboot-v1", status: "valid", capabilities: ["inputs", "output"] },
    ...Array.from({ length: count }, (_, index) => ({
      type: "inputs", protocolVersion: 1, sequence: index + 1, uptimeMs: (index + 1) * 80, calibrationVersion: "reboot-v1", status: "valid",
      values: {
        lightProxy: { value: 0.72, status: "valid" }, temperature: { value: 24.5, status: "valid" },
        hydroSetpoint: { value: 0.4, status: "valid" }, batteryMode: { value: "idle", status: "valid" },
        loadPriority: { value: "balanced", status: "valid" }, confirm: { value: true, status: "valid" },
      },
    })),
  ].map((message) => JSON.stringify(message)).join("\n") + "\n";
  const [first, second] = ports;
  if (!first || !second) throw new Error("Missing fake ports.");

  element("#connect-serial").dispatchEvent(new Event("click"));
  await first.waitForWrites(1);
  first.push(boardLines(2));
  await vi.waitFor(() => { expect(element("#physical-history").children).toHaveLength(2); });
  const firstClosed = first.waitForClose();
  element("#disconnect-serial").dispatchEvent(new Event("click"));
  await firstClosed;
  await vi.waitFor(() => { expect(element("#connect-serial").disabled).toBe(false); });

  element("#connect-serial").dispatchEvent(new Event("click"));
  await second.waitForWrites(1);
  second.push(boardLines(1));

  await vi.waitFor(() => { expect(element("#physical-history").children).toHaveLength(3); });
  expect(element("#physical-history").children.map((round) => round.dataset.source)).toEqual(["serial", "serial", "serial"]);
  const secondClosed = second.waitForClose();
  element("#disconnect-serial").dispatchEvent(new Event("click"));
  await secondClosed;
});

it("keeps serial connection disabled after manual device lines until reset", async () => {
  const port = new FakeWebSerialPort();
  const requestPort = vi.fn(async () => port);
  vi.stubGlobal("navigator", { serial: { requestPort } });
  const elements = new Map<string, ElementStub>();
  const element = (id: string): ElementStub => {
    let target = elements.get(id);
    if (!target) { target = new ElementStub(elements); elements.set(id, target); }
    return target;
  };
  for (const id of ["physical-simulation", "physical-form", "physical-hydro", "physical-battery", "physical-progress", "physical-error", "physical-confirm", "physical-reset", "physical-empty", "physical-history", "physical-result", "console-status", "round-scenario", "round-guide-title", "round-guide-question", "session-notice", "session-notice-label", "session-notice-title", "session-notice-message", "load-simulated-input", "confirm-simulated-round", "reset-simulated-session", "run-malformed-input-diagnostic", "observation-announcement", "accepted-input-summary", "accepted-input-values", "simulated-trace", "device-panel", "connect-serial", "disconnect-serial", "serial-connection-status", "device-lines", "process-device-lines", "disconnect-device", "reset-device-reading", "device-status", "device-summary", "device-issue", "device-values", "device-announcement", "physical-source", "round-track", "live-readings", "live-summary", "live-values", "round-flows", "flow-state", "flow-strip", "flow-cards", "round-reveal", "round-reveal-step", "round-reveal-title", "round-reveal-question", "round-reveal-condition", "round-reveal-data", "round-reveal-action", "mission-evaluation", "mission-sequence", "mission-criteria", "mission-reasons", "mission-explanation", "open-game-manual", "game-manual", "close-game-manual", "music-toggle"]) element(`#${id}`);
  for (const id of ["physical-battery-error", "physical-form-error", "physical-battery-help", "physical-instruction"]) element(`#${id}`);
  vi.stubGlobal("document", { querySelector: (selector: string) => elements.get(selector) ?? null, createElement: () => new ElementStub(elements), addEventListener: () => undefined, removeEventListener: () => undefined });

  await import("../src/main");
  element("#device-lines").value = [
    JSON.stringify({ type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0, calibrationVersion: "sim-v1", status: "valid", capabilities: ["inputs", "output"] }),
    JSON.stringify({
      type: "inputs", protocolVersion: 1, sequence: 1, uptimeMs: 100, calibrationVersion: "sim-v1", status: "valid",
      values: {
        lightProxy: { value: 0.72, status: "valid" }, temperature: { value: 24.5, status: "valid" },
        hydroSetpoint: { value: 0.4, status: "valid" }, batteryMode: { value: "idle", status: "valid" },
        loadPriority: { value: "balanced", status: "valid" }, confirm: { value: true, status: "valid" },
      },
    }),
  ].join("\n");
  element("#process-device-lines").dispatchEvent(new Event("click"));

  expect(element("#connect-serial").disabled).toBe(true);
  element("#connect-serial").dispatchEvent(new Event("click"));
  expect(requestPort).not.toHaveBeenCalled();

  element("#reset-device-reading").dispatchEvent(new Event("click"));
  expect(element("#connect-serial").disabled).toBe(false);
  const opened = port.waitForWrites(1);
  element("#connect-serial").dispatchEvent(new Event("click"));
  try {
    await opened;
    expect(requestPort).toHaveBeenCalledTimes(1);
    expect(port.openedBaudRate).toBe(115200);
  } finally {
    const closed = port.waitForClose();
    element("#disconnect-serial").dispatchEvent(new Event("click"));
    await closed;
  }
});
