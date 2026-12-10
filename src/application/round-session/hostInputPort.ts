// Port owned by the application layer: the normalized device input it consumes.
// Infrastructure adapters (host-adapter) satisfy this shape structurally, so the
// dependency points from infrastructure toward application, never the reverse.

export type HostBatteryMode = "idle" | "charge" | "discharge";
export type HostLoadPriority = "critical" | "balanced" | "comfort";

export interface HostInputValues {
  readonly lightProxy: number | null;
  readonly temperature: number | null;
  readonly hydroSetpoint: number | null;
  readonly batteryMode: HostBatteryMode | null;
  readonly loadPriority: HostLoadPriority | null;
  readonly confirm: boolean | null;
}

export interface HostAdapterIssue {
  readonly code: string;
  readonly detail: string | undefined;
}

export interface HostAdapterSnapshot {
  readonly transport: "connected" | "disconnected";
  readonly inputStatus: "valid" | "invalid" | "disconnected";
  readonly acceptedSequence: number | null;
  readonly calibrationVersion: string | null;
  readonly values: HostInputValues;
  readonly issue: HostAdapterIssue | null;
}

export interface HostAdapterPort {
  readonly ingest: (line: string) => HostAdapterSnapshot;
  readonly disconnect: () => void;
  readonly snapshot: () => HostAdapterSnapshot;
}
