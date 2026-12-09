import type { HostAdapterSnapshot } from "../../infrastructure/host-adapter/hostAdapter.mjs";
import { createPhysicalRoundSession } from "./createPhysicalRoundSession";
import { interpretHostValues, isValidPhysicalHostPolicy } from "./physicalHostPolicy";
import type { PhysicalHostPolicy } from "./physicalHostPolicy";
import type {
  PhysicalDecision,
  PhysicalRoundScenario,
  PhysicalSession,
  PhysicalSessionOptions,
  PhysicalSessionSnapshot,
} from "./createPhysicalRoundSession";

/** Origin of each resolved round; a manual round is the console fallback, not a device reading. */
export type PhysicalRoundSource =
  | Readonly<{ kind: "manual" }>
  | Readonly<{ kind: "device"; sequence: number; calibrationVersion: string; conditions: PhysicalRoundConditions }>;

export type PhysicalHostBridgeSnapshot = Readonly<{
  provisional: true;
  connected: boolean;
  acceptedSequence: number | null;
  pendingInput: boolean;
  roundSources: readonly PhysicalRoundSource[];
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
  | "DEVICE_CONNECTED"
  | "PHYSICAL_RESOLUTION_FAILED";

export type PhysicalHostBridgeResponse =
  | Readonly<{ ok: true; reason: "INPUT_PENDING" | "ROUND_RESOLVED" | "SESSION_RESET"; state: PhysicalHostBridgeSnapshot }>
  | Readonly<{ ok: false; reason: PhysicalHostBridgeReason; state: PhysicalHostBridgeSnapshot }>;

export type PhysicalHostBridge = Readonly<{
  snapshot: () => PhysicalHostBridgeSnapshot;
  ingest: (snapshot: HostAdapterSnapshot, receivedAtMs: number) => PhysicalHostBridgeResponse;
  confirm: (nowMs: number) => PhysicalHostBridgeResponse;
  /** Console fallback; refused while an accepted device input drives the session. */
  confirmManual: (decision: PhysicalDecision) => PhysicalHostBridgeResponse;
  /** New serial connection or device reboot: restarts replay protection, keeps resolved rounds. */
  beginDeviceSession: () => PhysicalHostBridgeSnapshot;
  disconnect: () => PhysicalHostBridgeSnapshot;
  reset: () => PhysicalHostBridgeResponse;
}>;

export type PhysicalHostBridgeCreation =
  | Readonly<{ ok: true; bridge: PhysicalHostBridge }>
  | Readonly<{ ok: false; reason: "POLICY_INVALID" | "SESSION_INVALID" }>;

/** Scenario values replaced by a device input under the provisional gameplay policy. */
export type PhysicalRoundConditions = Readonly<{
  airC: number;
  irradianceWm2: number;
  nonCriticalDemandKW: number;
}>;

type PendingInput = Readonly<{
  sequence: number;
  calibrationVersion: string;
  receivedAtMs: number;
  confirm: boolean;
  decision: PhysicalDecision;
  override: PhysicalRoundConditions;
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
  overrides: readonly (PhysicalRoundConditions | null)[],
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
  let overrides: readonly (PhysicalRoundConditions | null)[] = [];
  let roundSources: readonly PhysicalRoundSource[] = [];

  const snapshot = (): PhysicalHostBridgeSnapshot => ({
    provisional: true,
    connected,
    acceptedSequence,
    pendingInput: pending !== null,
    roundSources,
    physical: session.snapshot(),
  });
  const reject = (reason: PhysicalHostBridgeReason): PhysicalHostBridgeResponse => ({ ok: false, reason, state: snapshot() });
  const beginDeviceSession = (): PhysicalHostBridgeSnapshot => {
    connected = false;
    acceptedSequence = null;
    pending = null;
    return snapshot();
  };

  // Replays every committed decision with its overrides so a failed candidate never mutates the session.
  const resolve = (
    decision: PhysicalDecision,
    override: PhysicalRoundConditions | null,
    source: PhysicalRoundSource,
  ): PhysicalHostBridgeResponse => {
    const roundIndex = session.snapshot().roundIndex;
    const proposedOverrides = [...overrides, override];
    const candidate = createPhysicalRoundSession(applyOverrides(sessionOptions, proposedOverrides));
    if (!candidate.ok) return reject("PHYSICAL_RESOLUTION_FAILED");
    for (const committed of decisions) {
      if (!candidate.session.confirm(committed).ok) return reject("PHYSICAL_RESOLUTION_FAILED");
    }
    const result = candidate.session.confirm(decision);
    if (!result.ok || result.state.roundIndex !== roundIndex + 1) return reject("PHYSICAL_RESOLUTION_FAILED");
    session = candidate.session;
    decisions = [...decisions, decision];
    overrides = proposedOverrides;
    roundSources = [...roundSources, source];
    return { ok: true, reason: "ROUND_RESOLVED", state: snapshot() };
  };

  const mapInput = (host: HostAdapterSnapshot): Readonly<{ decision: PhysicalDecision; override: PhysicalRoundConditions }> | null => {
    const round = sessionOptions.rounds[session.snapshot().roundIndex];
    if (!round) return null;
    const reading = interpretHostValues(policy, host.values);
    if (!reading) return null;
    return {
      decision: { requestedM3s: reading.requestedM3s, batteryMode: reading.batteryMode },
      override: {
        airC: reading.airC,
        irradianceWm2: reading.irradianceWm2,
        nonCriticalDemandKW: round.nonCriticalDemandKW * reading.nonCriticalFraction,
      },
    };
  };

  return { ok: true, bridge: {
    snapshot,
    ingest(hostSnapshot, receivedAtMs) {
      // A disconnected sensor only invalidates this reading; link loss arrives through disconnect().
      if (hostSnapshot.transport === "disconnected" || hostSnapshot.inputStatus === "disconnected") {
        pending = null;
        return reject("INPUT_DISCONNECTED");
      }
      // The adapter reports exactly this shape after accepting a valid hello.
      if (hostSnapshot.transport === "connected" && hostSnapshot.inputStatus === "invalid" && hostSnapshot.issue === null) {
        beginDeviceSession();
        return reject("INPUT_INVALID");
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
      pending = {
        sequence,
        calibrationVersion: hostSnapshot.calibrationVersion ?? "",
        receivedAtMs,
        confirm: hostSnapshot.values.confirm === true,
        ...mapped,
      };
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
      const { decision, override, sequence, calibrationVersion } = pending;
      pending = null;
      return resolve(decision, override, { kind: "device", sequence, calibrationVersion, conditions: override });
    },
    confirmManual(decision) {
      if (connected) return reject("DEVICE_CONNECTED");
      if (session.snapshot().roundIndex >= sessionOptions.rounds.length) return reject("SESSION_COMPLETED");
      return resolve(decision, null, { kind: "manual" });
    },
    beginDeviceSession,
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
      roundSources = [];
      return { ok: true, reason: "SESSION_RESET", state: snapshot() };
    },
  } };
}
