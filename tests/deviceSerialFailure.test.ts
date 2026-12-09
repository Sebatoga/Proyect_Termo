import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mountDeviceSerialConnection } from "../src/console/deviceSerialConnection";
import { createHostAdapter } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import { controls } from "./deviceSerialControls";
import { FakeWebSerialPort } from "./fakeWebSerialPort";

beforeEach(() => {
  vi.stubGlobal("window", {
    setInterval: (callback: () => void, milliseconds: number) => globalThis.setInterval(callback, milliseconds),
    clearInterval: (timer: number) => globalThis.clearInterval(timer),
    addEventListener: () => undefined,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Web Serial failure outcomes", () => {
  it.each([
    { reason: new Error("close failed"), visible: "close failed" },
    { reason: null, visible: "null" },
  ])("reports close rejection $visible and releases both streams", async ({ reason, visible }) => {
    const ui = controls();
    const port = new FakeWebSerialPort();
    const adapter = createHostAdapter();
    let blocked = false;
    let resolveManualEnabled: (() => void) | null = null;
    const manualEnabled = new Promise<void>((resolve) => { resolveManualEnabled = resolve; });
    mountDeviceSerialConnection(ui.elements, { requestPort: async () => port }, {
      canConnect: () => true,
      sessionStarting: () => undefined,
      boardIndicators: () => ({ supply: false, reserveAlert: false }),
      ingestLine: (line) => adapter.ingest(line),
      disconnect: () => adapter.disconnect(),
      manualInputBlocked: (value) => {
        if (value) blocked = true;
        else if (blocked) {
          blocked = false;
          resolveManualEnabled?.();
        }
      },
    });

    ui.connect.dispatchEvent(new Event("click"));
    await port.waitForWrites(1);
    port.failCloseWith(reason);
    ui.disconnect.dispatchEvent(new Event("click"));
    await manualEnabled;

    expect(ui.status.textContent).toContain(`cierre del stream: ${visible}`);
    expect(port.closeCalls).toBe(1);
    expect(port.readable.locked).toBe(false);
    expect(port.writable.locked).toBe(false);
  });

  it.each([
    { reason: new Error("writer failed"), visible: "writer failed" },
    { reason: "writer failed as text", visible: "writer failed as text" },
  ])("reports output rejection $visible and closes without a second write", async ({ reason, visible }) => {
    const ui = controls();
    const port = new FakeWebSerialPort();
    port.failWritesWith(reason);
    const adapter = createHostAdapter();
    let blocked = false;
    let resolveManualEnabled: (() => void) | null = null;
    const manualEnabled = new Promise<void>((resolve) => { resolveManualEnabled = resolve; });
    mountDeviceSerialConnection(ui.elements, { requestPort: async () => port }, {
      canConnect: () => true,
      sessionStarting: () => undefined,
      boardIndicators: () => ({ supply: false, reserveAlert: false }),
      ingestLine: (line) => adapter.ingest(line),
      disconnect: () => adapter.disconnect(),
      manualInputBlocked: (value) => {
        if (value) blocked = true;
        else if (blocked) {
          blocked = false;
          resolveManualEnabled?.();
        }
      },
    });

    ui.connect.dispatchEvent(new Event("click"));
    await manualEnabled;

    expect(ui.status.textContent).toContain(`Falló la salida serial: ${visible}`);
    expect(port.writes).toEqual([]);
    expect(port.closeCalls).toBe(1);
    expect(port.readable.locked).toBe(false);
    expect(port.writable.locked).toBe(false);
  });
});
