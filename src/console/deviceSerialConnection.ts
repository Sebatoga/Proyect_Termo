import {
  MAXIMUM_HOST_UINT32,
  serializeHostOutputLine,
} from "../infrastructure/device-protocol/hostOutput";
import type {
  DeviceSerialCallbacks,
  DeviceSerialController,
  DeviceSerialElements,
  DeviceSerialLevel,
} from "./deviceSerialTypes";
import {
  openWebSerialConnection,
} from "../infrastructure/serial/webSerialTransport";
import type {
  WebSerialConnection,
  WebSerialProvider,
} from "../infrastructure/serial/webSerialTransport";

export type {
  DeviceSerialButton,
  DeviceSerialCallbacks,
  DeviceSerialController,
  DeviceSerialElements,
  DeviceSerialStatus,
} from "./deviceSerialTypes";

const OUTPUT_HEARTBEAT_MS = 1000;

type StopReason = "user" | "device" | "stream-ended" | "stream-error" | "output-error";

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function mountDeviceSerialConnection(
  { connectButton, disconnectButton, status }: DeviceSerialElements,
  provider: WebSerialProvider | null,
  callbacks: DeviceSerialCallbacks,
): DeviceSerialController {
  let connection: WebSerialConnection | null = null;
  let removeDisconnectListener: (() => void) | null = null;
  let heartbeat: number | null = null;
  let closeTask: Promise<void> | null = null;
  let opening = false;
  let inputValid = false;
  let outputSequence = 0;
  let outputTask: Promise<void> | null = null;
  let openedAtMs = 0;
  let sendOutputNow: (() => Promise<void>) | null = null;
  let closedStatus: (() => void) | null = null;

  const renderControls = (): void => {
    connectButton.disabled = provider === null || opening || connection !== null || closeTask !== null || !callbacks.canConnect();
    disconnectButton.disabled = connection === null;
    closedStatus?.();
  };
  const setStatus = (message: string, level: DeviceSerialLevel = "empty"): void => {
    status.textContent = message;
    status.dataset.level = level;
  };

  if (provider === null) {
    setStatus("Web Serial no está disponible en este navegador o contexto seguro. Puedes usar la entrada manual JSONL.");
  } else {
    setStatus("Puerto USB serial cerrado. Selecciona el dispositivo para conectar.", "disconnected");
  }
  callbacks.manualInputBlocked(false);
  renderControls();

  const stopConnection = (
    reason: StopReason,
    sendSafeState: boolean,
    failureDetail?: string,
  ): Promise<void> => {
    if (closeTask !== null) return closeTask;
    const current = connection;
    if (current === null) return Promise.resolve();

    connection = null;
    inputValid = false;
    sendOutputNow = null;
    if (heartbeat !== null) {
      window.clearInterval(heartbeat);
      heartbeat = null;
    }
    removeDisconnectListener?.();
    removeDisconnectListener = null;
    callbacks.disconnect();

    const pendingOutput = outputTask;
    closeTask = (async () => {
      if (pendingOutput !== null) await pendingOutput;
      const uptimeMs = Math.floor(performance.now() - openedAtMs);
      const finalLine = sendSafeState && outputSequence <= MAXIMUM_HOST_UINT32
        && Number.isSafeInteger(uptimeMs) && uptimeMs >= 0 && uptimeMs <= MAXIMUM_HOST_UINT32
        ? serializeHostOutputLine({ sequence: outputSequence, uptimeMs, inputValid: false, connected: false, supply: false, reserveAlert: true })
        : undefined;
      const closeResult = await current.close(finalLine).then(
        () => ({ ok: true as const }),
        (error: unknown) => ({ ok: false as const, error }),
      );

      if (!closeResult.ok) {
        setStatus(`Puerto cerrado; cierre del stream: ${describeError(closeResult.error)}. El estado físico no está verificado.`, "invalid");
      } else if (reason === "user") {
        closedStatus = () => setStatus(`Puerto USB serial cerrado.${callbacks.canConnect() ? "" : " Reinicia la lectura antes de iniciar otra sesión host."}`, "disconnected");
      } else if (reason === "device") {
        closedStatus = () => setStatus(`Dispositivo desconectado. Los valores se borraron.${callbacks.canConnect() ? "" : " Reinicia la lectura antes de reconectar."}`, "disconnected");
      } else if (reason === "stream-error") {
        setStatus(`Falló la lectura serial${failureDetail === undefined ? "" : `: ${failureDetail}`}. Los valores se borraron.`, "invalid");
      } else if (reason === "output-error") {
        setStatus(`Falló la salida serial${failureDetail === undefined ? "" : `: ${failureDetail}`}. Se espera el lease seguro del firmware.`, "invalid");
      } else {
        closedStatus = () => setStatus(`El stream serial terminó. Los valores se borraron.${callbacks.canConnect() ? "" : " Reinicia la lectura para continuar."}`, "invalid");
      }
      closeTask = null;
      if (!opening) callbacks.manualInputBlocked(false);
      renderControls();
    })();
    renderControls();
    return closeTask;
  };

  const connect = async (): Promise<void> => {
    if (provider === null || opening || connection !== null || closeTask !== null) return;
    closedStatus = null;
    if (!callbacks.canConnect()) {
      setStatus("Reinicia la lectura del dispositivo antes de abrir otra sesión serial.", "awaiting-input");
      return;
    }
    callbacks.sessionStarting();

    opening = true;
    renderControls();
    callbacks.manualInputBlocked(true);
    setStatus("Selecciona el puerto USB serial en el diálogo del navegador.", "awaiting-input");
    try {
      const opened = await openWebSerialConnection(provider);
      connection = opened;
      openedAtMs = performance.now();
      outputSequence = 0;
      inputValid = false;
      closeTask = null;
      removeDisconnectListener = opened.onDisconnect(() => {
        void stopConnection("device", false);
      });
      setStatus("Puerto abierto; esperando mensajes JSON Lines del firmware. Las lecturas siguen provisionales.", "awaiting-input");

      const sendOutput = async (): Promise<void> => {
        if (outputTask !== null) return outputTask;
        const active = connection;
        if (active === null) return;
        if (outputSequence > MAXIMUM_HOST_UINT32) {
          await stopConnection("output-error", false, "se agotó la secuencia host uint32");
          return;
        }
        const uptimeMs = Math.floor(performance.now() - openedAtMs);
        if (!Number.isSafeInteger(uptimeMs) || uptimeMs < 0 || uptimeMs > MAXIMUM_HOST_UINT32) {
          await stopConnection("output-error", false, "el uptime host excedió uint32");
          return;
        }
        const task = active.writeLine(serializeHostOutputLine({
          sequence: outputSequence,
          uptimeMs,
          inputValid,
          connected: true,
          ...callbacks.boardIndicators(),
        })).then(
          () => {
            outputSequence += 1;
            return { ok: true as const };
          },
          (error: unknown) => ({ ok: false as const, error }),
        );
        const outputCompletion = task.then(() => undefined);
        outputTask = outputCompletion;
        const result = await task;
        if (outputTask === outputCompletion) outputTask = null;
        if (!result.ok && connection === active) {
          await stopConnection("output-error", false, describeError(result.error));
        }
      };
      sendOutputNow = sendOutput;
      let ledKey = "";

      const reading = opened.readLines((line) => {
        const snapshot = callbacks.ingestLine(line);
        inputValid = snapshot.transport === "connected"
          && snapshot.inputStatus === "valid"
          && snapshot.issue === null;
        const nextLedKey = JSON.stringify([inputValid, callbacks.boardIndicators()]);
        if (nextLedKey !== ledKey) {
          ledKey = nextLedKey;
          void (outputTask ?? Promise.resolve()).then(sendOutput);
        }
        setStatus(
          inputValid
            ? "Puerto abierto; snapshot de transporte aceptado. Calibración y hardware no verificados."
            : `Puerto abierto; ${snapshot.inputStatus === "invalid" ? "trama rechazada" : "entradas pendientes o desconectadas"}. Los valores inválidos no se conservan.`,
          inputValid
            ? "valid"
            : snapshot.transport === "disconnected"
              ? "disconnected"
              : snapshot.issue === null
                ? "awaiting-input"
                : "invalid",
        );
      });
      void reading.then(
        () => stopConnection("stream-ended", false),
        (error: unknown) => {
          if (connection !== null) {
            return stopConnection("stream-error", true, describeError(error));
          }
          return undefined;
        },
      );

      void sendOutput();
      heartbeat = window.setInterval(() => { void sendOutput(); }, OUTPUT_HEARTBEAT_MS);
    } catch (error) {
      if (connection !== null) {
        await stopConnection("stream-error", true, describeError(error));
      } else if (error instanceof DOMException && error.name === "NotFoundError") {
        setStatus("Selección cancelada. El puerto permanece desconectado.", "disconnected");
      } else if (error instanceof Error) {
        setStatus(`No se pudo abrir el puerto serial: ${error.message}`, "invalid");
      } else {
        setStatus(`No se pudo abrir el puerto serial: ${String(error)}`, "invalid");
      }
    } finally {
      opening = false;
      if (connection === null) callbacks.manualInputBlocked(false);
      renderControls();
    }
  };

  connectButton.addEventListener("click", () => { void connect(); });
  disconnectButton.addEventListener("click", () => { void stopConnection("user", true); });
  window.addEventListener("pagehide", () => { void stopConnection("user", true); }, { once: true });

  return Object.freeze({
    disconnect: () => stopConnection("user", true),
    refreshControls: renderControls,
    invalidateInputs() {
      inputValid = false;
      if (sendOutputNow !== null) void sendOutputNow();
    },
  });
}
