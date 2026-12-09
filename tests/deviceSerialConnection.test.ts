import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mountDeviceSerialConnection } from "../src/console/deviceSerialConnection";
import { createHostAdapter } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import { FakeWebSerialPort } from "./fakeWebSerialPort";
import { controls } from "./deviceSerialControls";

const helloLine = JSON.stringify({
  type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0,
  calibrationVersion: "serial-test-v1", status: "valid", capabilities: ["inputs", "output"],
});
const inputsLine = JSON.stringify({
  type: "inputs", protocolVersion: 1, sequence: 1, uptimeMs: 80,
  calibrationVersion: "serial-test-v1", status: "valid",
  values: {
    lightProxy: { value: 0.72, status: "valid" },
    temperature: { value: 24.5, status: "valid" },
    hydroSetpoint: { value: 0.4, status: "valid" },
    batteryMode: { value: "idle", status: "valid" },
    loadPriority: { value: "balanced", status: "valid" },
    confirm: { value: true, status: "valid" },
  },
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  vi.stubGlobal("window", {
    setInterval: (callback: () => void, milliseconds: number) => globalThis.setInterval(callback, milliseconds),
    clearInterval: (timer: number) => globalThis.clearInterval(timer),
    addEventListener: () => undefined,
  });
});

describe("Web Serial console connection", () => {
  it("sends immediate and one-second safe heartbeats, then closes with supply off", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", {
      setInterval: (callback: () => void, milliseconds: number) => globalThis.setInterval(callback, milliseconds),
      clearInterval: (timer: number) => globalThis.clearInterval(timer),
      addEventListener: () => undefined,
    });
    const ui = controls();
    const port = new FakeWebSerialPort();
    const adapter = createHostAdapter();
    let processedLines = 0;
    let resolveConnected: (() => void) | null = null;
    let resolveValid: (() => void) | null = null;
    let resolveInvalid: (() => void) | null = null;
    let resolveClosed: (() => void) | null = null;
    let resolveManualEnabled: (() => void) | null = null;
    let manualBlocked = false;
    const connected = new Promise<void>((resolve) => { resolveConnected = resolve; });
    const validInput = new Promise<void>((resolve) => { resolveValid = resolve; });
    const invalidInput = new Promise<void>((resolve) => { resolveInvalid = resolve; });
    const closed = new Promise<void>((resolve) => { resolveClosed = resolve; });
    const manualEnabled = new Promise<void>((resolve) => { resolveManualEnabled = resolve; });
    mountDeviceSerialConnection(ui.elements, {
      requestPort: async () => port,
    }, {
      canConnect: () => processedLines === 0,
      sessionStarting: () => undefined,
      boardIndicators: () => ({ supply: false, reserveAlert: false }),
      ingestLine: (line) => {
        processedLines += 1;
        const snapshot = adapter.ingest(line);
        if (snapshot.inputStatus === "valid") resolveValid?.();
        if (snapshot.inputStatus === "invalid" && snapshot.issue?.code === "MALFORMED_JSON") resolveInvalid?.();
        return snapshot;
      },
      disconnect: () => {
        adapter.disconnect();
        resolveClosed?.();
      },
      manualInputBlocked: (value) => {
        if (value) {
          manualBlocked = true;
          resolveConnected?.();
        } else if (manualBlocked) {
          manualBlocked = false;
          resolveManualEnabled?.();
        }
      },
    });

    ui.connect.dispatchEvent(new Event("click"));
    await connected;
    await port.waitForWrites(1);
    await Promise.resolve();
    expect(port.openedOptions).toEqual([{ baudRate: 115200 }]);
    expect(JSON.parse(port.writes[0] ?? "null")).toMatchObject({
      type: "output", sequence: 0, status: "valid",
      leds: { connection: "on", inputStatus: "alert", supply: "off", reserveAlert: "on" },
    });

    await vi.advanceTimersByTimeAsync(1000);
    await port.waitForWrites(2);
    expect(JSON.parse(port.writes[1] ?? "null")).toMatchObject({
      type: "output", sequence: 1,
      leds: { connection: "on", supply: "off" },
    });

    const lastLeds = () => JSON.parse(port.writes.at(-1) ?? "null").leds;
    port.push(`${helloLine}\n${inputsLine}\n`);
    await validInput;
    await vi.advanceTimersByTimeAsync(1000);
    expect(lastLeds()).toEqual({ connection: "on", inputStatus: "ok", supply: "off", reserveAlert: "off" });

    port.push("{not json\n");
    await invalidInput;
    await vi.advanceTimersByTimeAsync(1000);
    expect(lastLeds()).toEqual({ connection: "on", inputStatus: "alert", supply: "off", reserveAlert: "on" });

    ui.disconnect.dispatchEvent(new Event("click"));
    await closed;
    await manualEnabled;
    await port.waitForClose();
    expect(lastLeds()).toEqual({ connection: "off", inputStatus: "alert", supply: "off", reserveAlert: "on" });
    expect(port.writes.map((line) => JSON.parse(line).sequence)).toEqual(port.writes.map((_, index) => index));
    expect(port.closeCalls).toBe(1);
    expect(port.readable.locked).toBe(false);
    expect(port.writable.locked).toBe(false);
    expect(ui.status.textContent).toContain("Reinicia la lectura");
  });

  it("clears accepted values after a device unplug and leaves the firmware lease to turn LEDs safe", async () => {
    vi.useFakeTimers();
    const ui = controls();
    const port = new FakeWebSerialPort();
    const adapter = createHostAdapter();
    let processedLines = 0;
    let resolveConnected: (() => void) | null = null;
    let resolveValid: (() => void) | null = null;
    let resolveDisconnected: (() => void) | null = null;
    let resolveManualEnabled: (() => void) | null = null;
    let manualBlocked = false;
    const connected = new Promise<void>((resolve) => { resolveConnected = resolve; });
    const validInput = new Promise<void>((resolve) => { resolveValid = resolve; });
    const disconnected = new Promise<void>((resolve) => { resolveDisconnected = resolve; });
    const manualEnabled = new Promise<void>((resolve) => { resolveManualEnabled = resolve; });
    const controller = mountDeviceSerialConnection(ui.elements, { requestPort: async () => port }, {
      canConnect: () => processedLines === 0,
      sessionStarting: () => undefined,
      boardIndicators: () => ({ supply: false, reserveAlert: false }),
      ingestLine: (line) => {
        processedLines += 1;
        const snapshot = adapter.ingest(line);
        if (snapshot.inputStatus === "valid") resolveValid?.();
        return snapshot;
      },
      disconnect: () => {
        adapter.disconnect();
        resolveDisconnected?.();
      },
      manualInputBlocked: (blocked) => {
        if (blocked) {
          manualBlocked = true;
          resolveConnected?.();
        } else if (manualBlocked) {
          manualBlocked = false;
          resolveManualEnabled?.();
        }
      },
    });

    ui.connect.dispatchEvent(new Event("click"));
    await connected;
    await port.waitForWrites(1);
    port.push(`${helloLine}\n${inputsLine}\n`);
    await validInput;
    expect(adapter.snapshot().inputStatus).toBe("valid");

    port.dispatchEvent(new Event("disconnect"));
    await disconnected;
    await manualEnabled;
    await port.waitForClose();

    expect(adapter.snapshot().transport).toBe("disconnected");
    expect(Object.values(adapter.snapshot().values)).toEqual(Array(6).fill(null));
    expect(port.writes).toHaveLength(1);
    expect(port.closeCalls).toBe(1);
    expect(ui.status.textContent).toContain("Dispositivo desconectado");
    expect(ui.status.textContent).toContain("Reinicia la lectura");
    expect(ui.connect.disabled).toBe(true);
    processedLines = 0;
    controller.refreshControls();
    expect(ui.connect.disabled).toBe(false);
    expect(ui.status.textContent).not.toContain("Reinicia la lectura");
  });

  it.each(["close", "unplug"])("allows reconnect without a reset after %s before input", async (reason) => {
    const ui = controls();
    const port = new FakeWebSerialPort();
    const adapter = createHostAdapter();
    let processedLines = 0;
    let blocked = false;
    let resolveManualEnabled: (() => void) | undefined;
    const manualEnabled = new Promise<void>((resolve) => { resolveManualEnabled = resolve; });
    mountDeviceSerialConnection(ui.elements, { requestPort: async () => port }, {
      canConnect: () => processedLines === 0,
      sessionStarting: () => undefined,
      boardIndicators: () => ({ supply: false, reserveAlert: false }),
      ingestLine: (line) => { processedLines += 1; return adapter.ingest(line); },
      disconnect: () => adapter.disconnect(),
      manualInputBlocked: (value) => {
        if (value) blocked = true;
        else if (blocked) resolveManualEnabled?.();
      },
    });

    ui.connect.dispatchEvent(new Event("click"));
    await port.waitForWrites(1);
    if (reason === "close") ui.disconnect.dispatchEvent(new Event("click"));
    else port.dispatchEvent(new Event("disconnect"));
    await manualEnabled;

    expect(ui.connect.disabled).toBe(false);
    expect(ui.status.textContent).not.toContain("Reinicia la lectura");
  });
});
