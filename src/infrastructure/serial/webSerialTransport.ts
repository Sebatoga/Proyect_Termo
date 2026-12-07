const BAUD_RATE = 115200;
const MAXIMUM_FRAME_CHARACTERS = 4096;

export interface WebSerialPort extends EventTarget {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open(options: { readonly baudRate: number }): Promise<void>;
  close(): Promise<void>;
}

export interface WebSerialProvider {
  requestPort(): Promise<WebSerialPort>;
}

export interface WebSerialConnection {
  readonly readLines: (onLine: (line: string) => void) => Promise<void>;
  readonly writeLine: (line: string) => Promise<void>;
  readonly close: (safeFinalLine?: string) => Promise<void>;
  readonly onDisconnect: (listener: () => void) => () => void;
}

export class WebSerialStreamsUnavailableError extends Error {
  override readonly name = "WebSerialStreamsUnavailableError";

  constructor() {
    super("The selected serial port did not expose readable and writable streams.");
  }
}

export class WebSerialConnectionStateError extends Error {
  override readonly name = "WebSerialConnectionStateError";

  constructor(message: string) {
    super(message);
  }
}

declare global {
  interface Navigator {
    readonly serial?: WebSerialProvider;
  }
}

export async function openWebSerialConnection(
  provider: WebSerialProvider,
): Promise<WebSerialConnection> {
  const port = await provider.requestPort();
  await port.open({ baudRate: BAUD_RATE });
  const readable = port.readable;
  const writable = port.writable;
  if (readable === null || writable === null) {
    await port.close();
    throw new WebSerialStreamsUnavailableError();
  }

  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  const disconnectListeners = new Set<() => void>();
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  let readTask: Promise<void> | null = null;
  let closeTask: Promise<void> | null = null;
  let closed = false;

  const handleDisconnect = (): void => {
    for (const listener of disconnectListeners) listener();
  };
  port.addEventListener("disconnect", handleDisconnect);

  const readLines = (onLine: (line: string) => void): Promise<void> => {
    if (closed) throw new WebSerialConnectionStateError("The serial connection is closed.");
    if (readTask !== null) throw new WebSerialConnectionStateError("The serial reader is already running.");

    const activeReader = readable.getReader();
    reader = activeReader;
    readTask = (async () => {
      const decoder = new TextDecoder("utf-8", { fatal: true });
      let frame = "";
      let discardingFrame = false;
      try {
        while (true) {
          const { value, done } = await activeReader.read();
          if (done) return;
          let remaining = decoder.decode(value, { stream: true });
          while (remaining.length > 0) {
            const newline = remaining.indexOf("\n");
            if (newline < 0) {
              if (!discardingFrame && frame.length + remaining.length > MAXIMUM_FRAME_CHARACTERS) {
                frame = "";
                discardingFrame = true;
              } else if (!discardingFrame) {
                frame += remaining;
              }
              break;
            }

            const segment = remaining.slice(0, newline);
            if (discardingFrame || frame.length + segment.length > MAXIMUM_FRAME_CHARACTERS) {
              onLine("{\n");
            } else {
              onLine(`${frame}${segment}\n`);
            }
            frame = "";
            discardingFrame = false;
            remaining = remaining.slice(newline + 1);
          }
        }
      } finally {
        reader = null;
        activeReader.releaseLock();
      }
    })();
    return readTask;
  };

  const close = (safeFinalLine?: string): Promise<void> => {
    if (closeTask !== null) return closeTask;
    closed = true;
    closeTask = (async () => {
      try {
        await reader?.cancel();
      } finally {
        try {
          if (readTask !== null) await readTask;
        } finally {
          try {
            if (safeFinalLine !== undefined) await writer.write(encoder.encode(`${safeFinalLine}\n`));
          } finally {
            port.removeEventListener("disconnect", handleDisconnect);
            disconnectListeners.clear();
            try {
              writer.releaseLock();
            } finally {
              await port.close();
            }
          }
        }
      }
    })();
    return closeTask;
  };

  return Object.freeze({
    readLines,
    writeLine: async (line: string): Promise<void> => {
      if (closed) throw new WebSerialConnectionStateError("The serial connection is closed.");
      await writer.write(encoder.encode(`${line}\n`));
    },
    close,
    onDisconnect: (listener: () => void): (() => void) => {
      if (closed) throw new WebSerialConnectionStateError("The serial connection is closed.");
      disconnectListeners.add(listener);
      return () => disconnectListeners.delete(listener);
    },
  });
}
