import { describe, expect, it } from "vitest";

import {
  openWebSerialConnection,
} from "../src/infrastructure/serial/webSerialTransport";
import { FakeWebSerialPort } from "./fakeWebSerialPort";

function providerFor(port: FakeWebSerialPort) {
  let requests = 0;
  return {
    provider: { requestPort: async () => { requests += 1; return port; } },
    requests: () => requests,
  };
}

describe("Web Serial transport", () => {
  it("opens at the sketch baud rate and frames fragmented and coalesced JSON Lines", async () => {
    const port = new FakeWebSerialPort();
    const request = providerFor(port);
    const connection = await openWebSerialConnection(request.provider);
    const received: string[] = [];
    let resolveLines: ((lines: readonly string[]) => void) | null = null;
    const lines = new Promise<readonly string[]>((resolve) => { resolveLines = resolve; });
    const reading = connection.readLines((line) => {
      received.push(line);
      if (received.length === 2) resolveLines?.(received);
    });

    port.push('{"type":"hello","protocolVersion":');
    port.push('1}\r\n{"type":"inputs","sequence":1}\n');

    expect(await lines).toEqual([
      '{"type":"hello","protocolVersion":1}\r\n',
      '{"type":"inputs","sequence":1}\n',
    ]);
    expect(request.requests()).toBe(1);
    expect(port.openedOptions).toEqual([{ baudRate: 115200 }]);

    await connection.close();
    await reading;
    expect(port.closeCalls).toBe(1);
    expect(port.readable.locked).toBe(false);
    expect(port.writable.locked).toBe(false);
  });

  it("holds an incomplete line and discards an oversized frame before the next valid line", async () => {
    const port = new FakeWebSerialPort();
    const connection = await openWebSerialConnection(providerFor(port).provider);
    const received: string[] = [];
    let resolveLines: ((lines: readonly string[]) => void) | null = null;
    const lines = new Promise<readonly string[]>((resolve) => { resolveLines = resolve; });
    const reading = connection.readLines((line) => {
      received.push(line);
      if (received.length === 2) resolveLines?.(received);
    });

    port.push('{"type":"inputs"');
    expect(received).toEqual([]);
    port.push(`${"x".repeat(5000)}\n{"type":"hello"}\n`);

    expect(await lines).toEqual(["{\n", '{"type":"hello"}\n']);

    await connection.close();
    await reading;
  });

  it("writes newline-terminated frames and a safe final frame before releasing the streams", async () => {
    const port = new FakeWebSerialPort();
    const connection = await openWebSerialConnection(providerFor(port).provider);

    await connection.writeLine('{"type":"output","sequence":0}');
    await connection.close('{"type":"output","sequence":1}');

    expect(port.writes).toEqual([
      '{"type":"output","sequence":0}\n',
      '{"type":"output","sequence":1}\n',
    ]);
    expect(port.closeCalls).toBe(1);
    expect(port.readable.locked).toBe(false);
    expect(port.writable.locked).toBe(false);
  });

  it("notifies once for a physical disconnect and lets the owner remove its listener", async () => {
    const port = new FakeWebSerialPort();
    const connection = await openWebSerialConnection(providerFor(port).provider);
    let disconnects = 0;
    const removeListener = connection.onDisconnect(() => { disconnects += 1; });

    port.dispatchEvent(new Event("disconnect"));
    removeListener();
    port.dispatchEvent(new Event("disconnect"));

    expect(disconnects).toBe(1);
    await connection.close();
  });

  it("releases the reader and writer when the stream fails", async () => {
    const port = new FakeWebSerialPort();
    const connection = await openWebSerialConnection(providerFor(port).provider);
    const reading = connection.readLines(() => undefined);
    const readFailure = expect(reading).rejects.toThrow("Device read failed.");

    port.failRead(new Error("Device read failed."));

    await readFailure;
    expect(port.readable.locked).toBe(false);
    await expect(connection.close()).rejects.toThrow("Device read failed.");
    expect(port.closeCalls).toBe(1);
    expect(port.writable.locked).toBe(false);
  });
});
