import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mountDeviceSerialConnection } from "../src/console/deviceSerialConnection";
import { createHostAdapter } from "../src/infrastructure/host-adapter/hostAdapter.mjs";
import { controls } from "./deviceSerialControls";

beforeEach(() => {
  vi.stubGlobal("window", {
    setInterval: (callback: () => void, milliseconds: number) => globalThis.setInterval(callback, milliseconds),
    clearInterval: (timer: number) => globalThis.clearInterval(timer),
    addEventListener: () => undefined,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Web Serial port selection", () => {
  it("reports unsupported browsers without removing manual input", () => {
    const ui = controls();
    const adapter = createHostAdapter();
    let manualInputChanges = 0;
    mountDeviceSerialConnection(ui.elements, null, {
      canConnect: () => true,
      sessionStarting: () => undefined,
      boardIndicators: () => ({ supply: false, reserveAlert: false }),
      ingestLine: (line) => adapter.ingest(line),
      disconnect: () => adapter.disconnect(),
      manualInputBlocked: () => { manualInputChanges += 1; },
    });

    expect(ui.connect.disabled).toBe(true);
    expect(ui.disconnect.disabled).toBe(true);
    expect(ui.status.textContent).toContain("no está disponible");
    expect(manualInputChanges).toBe(1);
  });

  it("keeps the port closed when the user cancels browser port selection", async () => {
    const ui = controls();
    const adapter = createHostAdapter();
    let resolveManualEnabled: (() => void) | null = null;
    let manualBlocked = false;
    const manualEnabled = new Promise<void>((resolve) => { resolveManualEnabled = resolve; });
    mountDeviceSerialConnection(ui.elements, {
      requestPort: async () => { throw new DOMException("Selection dismissed.", "NotFoundError"); },
    }, {
      canConnect: () => true,
      sessionStarting: () => undefined,
      boardIndicators: () => ({ supply: false, reserveAlert: false }),
      ingestLine: (line) => adapter.ingest(line),
      disconnect: () => adapter.disconnect(),
      manualInputBlocked: (blocked) => {
        if (blocked) manualBlocked = true;
        else if (manualBlocked) {
          manualBlocked = false;
          resolveManualEnabled?.();
        }
      },
    });

    ui.connect.dispatchEvent(new Event("click"));
    await manualEnabled;

    expect(ui.status.textContent).toContain("Selección cancelada");
    expect(ui.connect.disabled).toBe(false);
    expect(ui.disconnect.disabled).toBe(true);
  });
});
