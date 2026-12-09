import type { HostAdapterSnapshot } from "../infrastructure/host-adapter/hostAdapter.mjs";

export interface DeviceSerialCallbacks {
  readonly canConnect: () => boolean;
  readonly sessionStarting: () => void;
  readonly boardIndicators: () => Readonly<{ supply: boolean; reserveAlert: boolean }>;
  readonly ingestLine: (line: string) => HostAdapterSnapshot;
  readonly disconnect: () => void;
  readonly manualInputBlocked: (blocked: boolean) => void;
}

export interface DeviceSerialController {
  readonly disconnect: () => Promise<void>;
  readonly invalidateInputs: () => void;
  readonly refreshControls: () => void;
}

export interface DeviceSerialButton {
  disabled: boolean;
  addEventListener(type: "click", listener: () => void): void;
}

export interface DeviceSerialStatus {
  textContent: string | null;
  dataset: { level?: string };
}

export interface DeviceSerialElements {
  readonly connectButton: DeviceSerialButton;
  readonly disconnectButton: DeviceSerialButton;
  readonly status: DeviceSerialStatus;
}

export type DeviceSerialLevel = "empty" | "awaiting-input" | "valid" | "invalid" | "disconnected";
