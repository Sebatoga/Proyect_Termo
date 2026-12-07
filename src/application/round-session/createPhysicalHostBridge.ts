import type { HostAdapterSnapshot } from "../../infrastructure/host-adapter/hostAdapter.mjs";
import { createPhysicalRoundSession } from "./createPhysicalRoundSession";
import { isValidPhysicalHostPolicy } from "./physicalHostPolicy";
import type { PhysicalHostPolicy } from "./physicalHostPolicy";
import type {
  PhysicalDecision,
  PhysicalRoundScenario,
  PhysicalSession,
  PhysicalSessionOptions,
  PhysicalSessionSnapshot,
} from "./createPhysicalRoundSession";

export type PhysicalHostBridgeSnapshot = Readonly<{
  provisional: true;
  connected: boolean;
  acceptedSequence: number | null;
  pendingInput: boolean;
  physical: PhysicalSessionSnapshot;
}>;

export type PhysicalHostBridgeReason =
  | "POLICY_INVALID"
  | "SESSION_INVALID"
  | "INPUT_DISCONNECTED"
  | "INPUT_INVALID"
  | "INPUT_REPLAYED"
  | "INPUT_RANGE_INVALID"
  | "CONFIRMATION_REQUIRED"
  | "RECEIPT_TIME_INVALID"
  | "INPUT_STALE"
  | "SESSION_COMPLETED"
  | "PHYSICAL_RESOLUTION_FAILED";

export type PhysicalHostBridgeResponse =
  | Readonly<{ ok: true; reason: "INPUT_PENDING" | "ROUND_RESOLVED" | "SESSION_RESET"; state: PhysicalHostBridgeSnapshot }>
  | Readonly<{ ok: false; reason: PhysicalHostBridgeReason; state: PhysicalHostBridgeSnapshot }>;

export type PhysicalHostBridge = Readonly<{
  snapshot: () => PhysicalHostBridgeSnapshot;
  ingest: (snapshot: HostAdapterSnapshot, receivedAtMs: number) => PhysicalHostBridgeResponse;
  confirm: (nowMs: number) => PhysicalHostBridgeResponse;
  disconnect: () => PhysicalHostBridgeSnapshot;
  reset: () => PhysicalHostBridgeResponse;
}>;

export type PhysicalHostBridgeCreation =
  | Readonly<{ ok: true; bridge: PhysicalHostBridge }>
  | Readonly<{ ok: false; reason: "POLICY_INVALID" | "SESSION_INVALID" }>;

type ScenarioOverride = Readonly<{
  airC: number;
  irradianceWm2: number;
  nonCriticalDemandKW: number;
}>;

type PendingInput = Readonly<{
  sequence: number;
  receivedAtMs: number;
  confirm: boolean;
  decision: PhysicalDecision;
  override: ScenarioOverride;
}>;

function validHostSnapshot(snapshot: HostAdapterSnapshot): boolean {
  return snapshot.transport === "connected"
    && snapshot.inputStatus === "valid"
    && snapshot.issue === null
    && typeof snapshot.calibrationVersion === "string" && snapshot.calibrationVersion.length > 0
    && typeof snapshot.values.lightProxy === "number" && Number.isFinite(snapshot.values.lightProxy)
    && typeof snapshot.values.temperature === "number" && Number.isFinite(snapshot.values.temperature)
    && typeof snapshot.values.hydroSetpoint === "number" && Number.isFinite(snapshot.values.hydroSetpoint)
    && typeof snapshot.values.batteryMode === "string"
    && typeof snapshot.values.loadPriority === "string"
    && typeof snapshot.values.confirm === "boolean";
}

function applyOverrides(
  options: PhysicalSessionOptions,
  overrides: readonly (ScenarioOverride | null)[],
): PhysicalSessionOptions {
  return {
    ...options,
    rounds: options.rounds.map((round, index): PhysicalRoundScenario => {
      const override = overrides[index];
      if (override === null || override === undefined) return round;
      return {
        ...round,
        pv: { ...round.pv, airC: override.airC, irradianceWm2: override.irradianceWm2 },
        nonCriticalDemandKW: override.nonCriticalDemandKW,
      };
    }),
  };
}

/**
 * Adapts already-normalized host snapshots. Freshness means time since this
 * application received the snapshot; the protocol has no acquisition timestamp.
 * Proxy bands select gameplay conditions and are not a light calibration.
 */
export function createPhysicalHostBridge(
  options: Readonly<{ session: PhysicalSessionOptions; policy: PhysicalHostPolicy }>,
): PhysicalHostBridgeCreation {
  if (!isValidPhysicalHostPolicy(options.policy)) return { ok: false, reason: "POLICY_INVALID" };
  const initial = createPhysicalRoundSession(options.session);
  if (!initial.ok) return { ok: false, reason: "SESSION_INVALID" };

  const { session: sessionOptions, policy } = structuredClone(options);
  let session: PhysicalSession = initial.session;
  let connected = false;
  let acceptedSequence: number | null = null;
  let pending: PendingInput | null = null;
  let decisions: readonly PhysicalDecision[] = [];
  let overrides: readonly (ScenarioOverride | null)[] = [];

  const snapshot = (): PhysicalHostBridgeSnapshot => ({
    provisional: true,
    connected,
    acceptedSequence,
    pendingInput: pending !== null,
    physical: session.snapshot(),
  });
  const reject = (reason: PhysicalHostBridgeReason): PhysicalHostBridgeResponse => ({ ok: false, reason, state: snapshot() });

  const mapInput = (host: HostAdapterSnapshot): Readonly<{ decision: PhysicalDecision; override: ScenarioOverride }> | null => {
    const { lightProxy, temperature, hydroSetpoint, batteryMode, loadPriority } = host.values;
    const round = sessionOptions.rounds[session.snapshot().roundIndex];
    if (!round) return null;
    if (typeof lightProxy !== "number" || lightProxy < policy.lightProxyRange.minimum || lightProxy > policy.lightProxyRange.maximum
      || typeof temperature !== "number" || temperature < policy.temperatureCRange.minimum || temperature > policy.temperatureCRange.maximum
      || typeof hydroSetpoint !== "number" || hydroSetpoint < policy.hydroSetpointFractionRange.minimum
      || hydroSetpoint > policy.hydroSetpointFractionRange.maximum
      || (batteryMode !== "idle" && batteryMode !== "charge" && batteryMode !== "discharge")
      || (loadPriority !== "critical" && loadPriority !== "balanced" && loadPriority !== "comfort")) return null;
    const lightBand = policy.lightProxyBands.find(({ maximumProxy }) => lightProxy <= maximumProxy);
    if (!lightBand) return null;
    const fraction = (hydroSetpoint - policy.hydroSetpointFractionRange.minimum)
      / (policy.hydroSetpointFractionRange.maximum - policy.hydroSetpointFractionRange.minimum);
    return {
      decision: {
        requestedM3s: fraction * policy.maximumRequestedFlowM3s,
        batteryMode,
      },
      override: {
        airC: temperature,
        irradianceWm2: lightBand.irradianceWm2,
        nonCriticalDemandKW: round.nonCriticalDemandKW * policy.nonCriticalDemandFractionByPriority[loadPriority],
      },
    };
  };

  return { ok: true, bridge: {
    snapshot,
    ingest(hostSnapshot, receivedAtMs) {
      if (hostSnapshot.transport === "disconnected" || hostSnapshot.inputStatus === "disconnected") {
        connected = false;
        pending = null;
        return reject("INPUT_DISCONNECTED");
      }
      if (!connected && acceptedSequence !== null) return reject("INPUT_DISCONNECTED");
      if (!validHostSnapshot(hostSnapshot)) {
        pending = null;
        return reject("INPUT_INVALID");
      }
      const sequence = hostSnapshot.acceptedSequence;
      if (sequence === null || !Number.isSafeInteger(sequence) || sequence < 0) {
        pending = null;
        return reject("INPUT_INVALID");
      }
      if (acceptedSequence !== null && sequence <= acceptedSequence) {
        pending = null;
        return reject("INPUT_REPLAYED");
      }
      if (!Number.isFinite(receivedAtMs) || receivedAtMs < 0) {
        pending = null;
        return reject("RECEIPT_TIME_INVALID");
      }
      if (session.snapshot().roundIndex >= sessionOptions.rounds.length) {
        pending = null;
        return reject("SESSION_COMPLETED");
      }
      const mapped = mapInput(hostSnapshot);
      if (!mapped) {
        pending = null;
        return reject("INPUT_RANGE_INVALID");
      }
      connected = true;
      acceptedSequence = sequence;
      pending = { sequence, receivedAtMs, confirm: hostSnapshot.values.confirm === true, ...mapped };
      return { ok: true, reason: "INPUT_PENDING", state: snapshot() };
    },
    confirm(nowMs) {
      if (!pending) return reject("INPUT_INVALID");
      if (!Number.isFinite(nowMs) || nowMs < pending.receivedAtMs) return reject("RECEIPT_TIME_INVALID");
      if (nowMs - pending.receivedAtMs > policy.maximumReceiptAgeMs) {
        pending = null;
        return reject("INPUT_STALE");
      }
      if (!pending.confirm) return reject("CONFIRMATION_REQUIRED");
      const roundIndex = session.snapshot().roundIndex;
      const proposedDecisions = [...decisions, pending.decision];
      const proposedOverrides = [...overrides, pending.override];
      const candidate = createPhysicalRoundSession(applyOverrides(sessionOptions, proposedOverrides));
      if (!candidate.ok) {
        pending = null;
        return reject("PHYSICAL_RESOLUTION_FAILED");
      }
      for (const decision of decisions) {
        const replay = candidate.session.confirm(decision);
        if (!replay.ok) {
          pending = null;
          return reject("PHYSICAL_RESOLUTION_FAILED");
        }
      }
      const result = candidate.session.confirm(pending.decision);
      if (!result.ok || result.state.roundIndex !== roundIndex + 1) {
        pending = null;
        return reject("PHYSICAL_RESOLUTION_FAILED");
      }
      session = candidate.session;
      decisions = proposedDecisions;
      overrides = proposedOverrides;
      pending = null;
      return { ok: true, reason: "ROUND_RESOLVED", state: snapshot() };
    },
    disconnect() {
      connected = false;
      pending = null;
      return snapshot();
    },
    reset() {
      const fresh = createPhysicalRoundSession(sessionOptions);
      if (!fresh.ok) return reject("PHYSICAL_RESOLUTION_FAILED");
      session = fresh.session;
      connected = false;
      acceptedSequence = null;
      pending = null;
      decisions = [];
      overrides = [];
      return { ok: true, reason: "SESSION_RESET", state: snapshot() };
    },
  } };
}
