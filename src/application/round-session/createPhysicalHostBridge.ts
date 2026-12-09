import type { HostAdapterSnapshot } from "../../infrastructure/host-adapter/hostAdapter.mjs";
import { createPhysicalRoundSession } from "./createPhysicalRoundSession";
import { applyCityRoundParams } from "./applyCityRoundParams";
import type { CityRoundParams } from "./applyCityRoundParams";
import { applyPhysicalRoundConditions } from "./applyPhysicalRoundConditions";
import type { PhysicalRoundConditions } from "./applyPhysicalRoundConditions";
export type { PhysicalRoundConditions } from "./applyPhysicalRoundConditions";
import { interpretHostValues, isValidPhysicalHostPolicy } from "./physicalHostPolicy";
import type { PhysicalHostPolicy } from "./physicalHostPolicy";
import type {
  PhysicalDecision,
  PhysicalRoundRecord,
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
  roundPlans: readonly (CityRoundParams | null)[];
  /** City parameters of the round in progress (not yet saved). */
  pendingPlan: CityRoundParams | null;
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
  /** Timed close: saves the latest fresh board reading without waiting for the confirm button. */
  closeRound: (nowMs: number) => PhysicalHostBridgeResponse;
  /** City gameplay: parameters of the round in progress; saved with the round when it closes. */
  planRound: (params: CityRoundParams | null) => void;
  /** What the round would save with this decision; never changes the game. */
  projectManual: (decision: PhysicalDecision) => PhysicalRoundProjection | null;
  /** Same projection from the latest board reading; refuses missing or stale readings. */
  projectPending: (nowMs: number) => PhysicalPendingProjection;
  /** Console fallback; refused while an accepted device input drives the session. */
  confirmManual: (decision: PhysicalDecision) => PhysicalHostBridgeResponse;
  /** New serial connection or device reboot: restarts replay protection, keeps resolved rounds. */
  beginDeviceSession: () => PhysicalHostBridgeSnapshot;
  disconnect: () => PhysicalHostBridgeSnapshot;
  reset: () => PhysicalHostBridgeResponse;
}>;

export type PhysicalRoundProjection = Readonly<{
  roundIndex: number;
  origin: "manual" | "device";
  record: PhysicalRoundRecord;
  conditions: PhysicalRoundConditions | null;
}>;

export type PhysicalPendingProjection =
  | Readonly<{ ok: true; projection: PhysicalRoundProjection }>
  | Readonly<{ ok: false; reason: "INPUT_INVALID" | "INPUT_STALE" | "SESSION_COMPLETED" | "RECEIPT_TIME_INVALID" }>;

export type PhysicalHostBridgeCreation =
  | Readonly<{ ok: true; bridge: PhysicalHostBridge }>
  | Readonly<{ ok: false; reason: "POLICY_INVALID" | "SESSION_INVALID" }>;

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
  let plans: readonly (CityRoundParams | null)[] = [];
  let currentPlan: CityRoundParams | null = null;

  const snapshot = (): PhysicalHostBridgeSnapshot => ({
    provisional: true,
    connected,
    acceptedSequence,
    pendingInput: pending !== null,
    roundSources,
    roundPlans: plans,
    pendingPlan: currentPlan,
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
  const replay = (decision: PhysicalDecision, override: PhysicalRoundConditions | null): PhysicalSession | null => {
    const roundIndex = session.snapshot().roundIndex;
    const candidate = createPhysicalRoundSession(
      applyCityRoundParams(applyPhysicalRoundConditions(sessionOptions, [...overrides, override]), [...plans, currentPlan]),
    );
    if (!candidate.ok) return null;
    for (const committed of decisions) {
      if (!candidate.session.confirm(committed).ok) return null;
    }
    const result = candidate.session.confirm(decision);
    return result.ok && result.state.roundIndex === roundIndex + 1 ? candidate.session : null;
  };
  const resolve = (
    decision: PhysicalDecision,
    override: PhysicalRoundConditions | null,
    source: PhysicalRoundSource,
  ): PhysicalHostBridgeResponse => {
    const candidate = replay(decision, override);
    if (candidate === null) return reject("PHYSICAL_RESOLUTION_FAILED");
    session = candidate;
    decisions = [...decisions, decision];
    overrides = [...overrides, override];
    plans = [...plans, currentPlan];
    currentPlan = null;
    roundSources = [...roundSources, source];
    return { ok: true, reason: "ROUND_RESOLVED", state: snapshot() };
  };
  const project = (decision: PhysicalDecision, override: PhysicalRoundConditions | null, origin: PhysicalRoundProjection["origin"]): PhysicalRoundProjection | null => {
    const record = replay(decision, override)?.snapshot().history.at(-1);
    return record === undefined ? null : { roundIndex: session.snapshot().roundIndex, origin, record, conditions: override };
  };
  const resolvePending = (nowMs: number, requireButton: boolean): PhysicalHostBridgeResponse => {
    if (!pending) return reject("INPUT_INVALID");
    if (!Number.isFinite(nowMs) || nowMs < pending.receivedAtMs) return reject("RECEIPT_TIME_INVALID");
    if (nowMs - pending.receivedAtMs > policy.maximumReceiptAgeMs) {
      pending = null;
      return reject("INPUT_STALE");
    }
    if (requireButton && !pending.confirm) return reject("CONFIRMATION_REQUIRED");
    const { decision, override, sequence, calibrationVersion } = pending;
    pending = null;
    return resolve(decision, override, { kind: "device", sequence, calibrationVersion, conditions: override });
  };

  const mapInput = (host: HostAdapterSnapshot): Readonly<{ decision: PhysicalDecision; override: PhysicalRoundConditions }> | null => {
    const reading = interpretHostValues(policy, host.values);
    if (!reading) return null;
    return {
      decision: { requestedM3s: reading.requestedM3s, batteryMode: reading.batteryMode },
      override: {
        airC: reading.airC,
        irradianceWm2: reading.irradianceWm2,
        nonCriticalServiceFraction: reading.nonCriticalFraction,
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
    confirm: (nowMs) => resolvePending(nowMs, true),
    closeRound: (nowMs) => resolvePending(nowMs, false),
    planRound(params) { currentPlan = params; },
    projectManual: (decision) => project(decision, null, "manual"),
    projectPending(nowMs) {
      if (session.snapshot().roundIndex >= sessionOptions.rounds.length) return { ok: false, reason: "SESSION_COMPLETED" };
      if (!pending) return { ok: false, reason: "INPUT_INVALID" };
      if (!Number.isFinite(nowMs) || nowMs < pending.receivedAtMs) return { ok: false, reason: "RECEIPT_TIME_INVALID" };
      if (nowMs - pending.receivedAtMs > policy.maximumReceiptAgeMs) return { ok: false, reason: "INPUT_STALE" };
      const projection = project(pending.decision, pending.override, "device");
      return projection === null ? { ok: false, reason: "INPUT_INVALID" } : { ok: true, projection };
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
      plans = [];
      currentPlan = null;
      return { ok: true, reason: "SESSION_RESET", state: snapshot() };
    },
  } };
}
