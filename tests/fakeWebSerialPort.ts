import type { WebSerialPort } from "../src/infrastructure/serial/webSerialTransport";

export class FakeWebSerialPort extends EventTarget implements WebSerialPort {
  readonly readable: ReadableStream<Uint8Array>;
  readonly writable: WritableStream<Uint8Array>;
  readonly writes: string[] = [];
  readonly openedOptions: { baudRate: number }[] = [];
  closeCalls = 0;
  private input: ReadableStreamDefaultController<Uint8Array> | null = null;
  private writeWaiters: { readonly count: number; readonly resolve: () => void }[] = [];
  private closeWaiters: (() => void)[] = [];
  private writeFailureSet = false;
  private writeFailure: unknown;
  private closeFailureSet = false;
  private closeFailure: unknown;

  constructor() {
    super();
    this.readable = new ReadableStream<Uint8Array>({
      start: (controller) => { this.input = controller; },
    });
    this.writable = new WritableStream<Uint8Array>({
      write: (chunk) => {
        if (this.writeFailureSet) throw this.writeFailure;
        this.writes.push(new TextDecoder().decode(chunk));
        this.writeWaiters = this.writeWaiters.filter(({ count, resolve }) => {
          if (this.writes.length < count) return true;
          resolve();
          return false;
        });
      },
    });
  }

  get openedBaudRate(): number | null {
    return this.openedOptions.at(-1)?.baudRate ?? null;
  }

  async open(options: { readonly baudRate: number }): Promise<void> {
    this.openedOptions.push({ baudRate: options.baudRate });
  }

  async close(): Promise<void> {
    this.closeCalls += 1;
    for (const resolve of this.closeWaiters) resolve();
    this.closeWaiters = [];
    if (this.closeFailureSet) throw this.closeFailure;
  }

  push(text: string): void {
    if (this.input === null) throw new Error("Readable stream is not ready.");
    this.input.enqueue(new TextEncoder().encode(text));
  }

  end(): void {
    if (this.input === null) throw new Error("Readable stream is not ready.");
    this.input.close();
  }

  failRead(error: Error): void {
    if (this.input === null) throw new Error("Readable stream is not ready.");
    this.input.error(error);
  }

  failWritesWith(reason: unknown): void {
    this.writeFailureSet = true;
    this.writeFailure = reason;
  }

  failCloseWith(reason: unknown): void {
    this.closeFailureSet = true;
    this.closeFailure = reason;
  }

  waitForWrites(count: number): Promise<void> {
    if (this.writes.length >= count) return Promise.resolve();
    return new Promise((resolve) => { this.writeWaiters.push({ count, resolve }); });
  }

  waitForClose(): Promise<void> {
    if (this.closeCalls > 0) return Promise.resolve();
    return new Promise((resolve) => { this.closeWaiters.push(resolve); });
  }
}
