import type { DeviceSerialElements } from "../src/console/deviceSerialConnection";

export class ElementStub extends EventTarget {
  disabled = false;
  textContent = "";
  dataset: Record<string, string> = {};

  constructor(private readonly elements: ReadonlyMap<string, ElementStub> = new Map()) {
    super();
  }

  querySelector(selector: string): ElementStub | null {
    return this.elements.get(selector) ?? null;
  }
}

export function controls(): Readonly<{
  elements: DeviceSerialElements;
  connect: ElementStub;
  disconnect: ElementStub;
  status: ElementStub;
}> {
  const elements = new Map<string, ElementStub>([
    ["#connect-serial", new ElementStub()],
    ["#disconnect-serial", new ElementStub()],
    ["#serial-connection-status", new ElementStub()],
  ]);
  const connect = elements.get("#connect-serial") ?? new ElementStub();
  const disconnect = elements.get("#disconnect-serial") ?? new ElementStub();
  const status = elements.get("#serial-connection-status") ?? new ElementStub();
  return Object.freeze({
    elements: { connectButton: connect, disconnectButton: disconnect, status },
    connect,
    disconnect,
    status,
  });
}
