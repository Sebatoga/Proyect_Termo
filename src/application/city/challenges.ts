import { rollUnit } from "./cityRisk";

/**
 * ECO-114 live challenges (provisional game rules, not physics): physical sensor tasks, a turbine pulse,
 * a crisis emergency and citizen requests. Pure and seeded so a round replays the same way.
 */
export type ChallengeKind = "cloud" | "sun" | "heat" | "pulse" | "emergency" | "hospital" | "factory" | "school";
export type ChallengeReward = Readonly<{ coins?: number; population?: number; emergency?: boolean }>;

export type ChallengeReading = Readonly<{
  lightHigh: boolean | null;
  temperatureC: number | null;
  requestedM3s: number | null;
  batteryMode: string | null;
}>;
export type ChallengeLive = Readonly<{ criticalCoverage: number; totalCoverage: number; soc: number; objectiveMet: boolean }>;
/** press: on-screen emergency presses since the last tick (true counts as one). */
export type ChallengeInput = Readonly<{ dtMs: number; reading: ChallengeReading; live: ChallengeLive | null; press?: boolean | number }>;

export type ChallengeState = Readonly<{
  kind: ChallengeKind;
  status: "active" | "won" | "lost";
  elapsedMs: number;
  /** Time the goal has been held (cumulative, or continuous for the hospital). */
  holdMs: number;
  presses: number;
  lastMode: string | null;
  baselineC: number | null;
  /** Pulse: current target flow. */
  targetM3s: number | null;
  reward: ChallengeReward;
}>;

export type ChallengeSpec = Readonly<{ windowMs: number; holdMs: number; win: ChallengeReward; lose: ChallengeReward; device: boolean }>;

export const CHALLENGES: Readonly<Record<ChallengeKind, ChallengeSpec>> = {
  cloud: { windowMs: 20_000, holdMs: 8_000, win: { coins: 3 }, lose: {}, device: true },
  sun: { windowMs: 20_000, holdMs: 8_000, win: { coins: 2 }, lose: {}, device: true },
  heat: { windowMs: 20_000, holdMs: 5_000, win: { coins: 2 }, lose: {}, device: true },
  pulse: { windowMs: 20_000, holdMs: 10_000, win: { coins: 4 }, lose: {}, device: false },
  emergency: { windowMs: 6_000, holdMs: 0, win: { emergency: true }, lose: {}, device: false },
  hospital: { windowMs: 30_000, holdMs: 20_000, win: { coins: 3 }, lose: { population: -2 }, device: false },
  factory: { windowMs: 25_000, holdMs: 15_000, win: { coins: 4 }, lose: {}, device: false },
  school: { windowMs: 20_000, holdMs: 0, win: { coins: 2 }, lose: {}, device: false },
};

export const CHALLENGE_SLOTS_MS: readonly number[] = [20_000, 65_000];
export const PULSE_TOLERANCE_M3S = 0.25;
const HEAT_RISE_C = 2;
const EMERGENCY_PRESSES = 3;
const SENSOR_KINDS: readonly ChallengeKind[] = ["cloud", "sun", "heat"];
const COMMON_KINDS: readonly ChallengeKind[] = ["pulse", "hospital", "factory", "school"];

/** Target flow of the turbine pulse: a slow wave between 0.9 and 1.6 m³/s (low damage risk). */
export const pulseTarget = (elapsedMs: number): number => 1.25 + 0.35 * Math.sin((2 * Math.PI * elapsedMs) / 8_000);

/** Two challenges per round; a crisis round always ends with the emergency. Sensor tasks only with the module connected. */
export function scheduleChallenges(seed: number, roundIndex: number, context: Readonly<{ device: boolean; crisis: boolean }>): readonly Readonly<{ atMs: number; kind: ChallengeKind }>[] {
  const pool = [...(context.device ? SENSOR_KINDS : []), ...COMMON_KINDS];
  const first = pool[Math.floor(rollUnit(seed, roundIndex, 60) * pool.length)] ?? "pulse";
  const rest = pool.filter((kind) => kind !== first);
  const second = context.crisis ? "emergency" : rest[Math.floor(rollUnit(seed, roundIndex, 61) * rest.length)] ?? "factory";
  return [{ atMs: CHALLENGE_SLOTS_MS[0] ?? 20_000, kind: first }, { atMs: CHALLENGE_SLOTS_MS[1] ?? 65_000, kind: second }];
}

export function startChallenge(kind: ChallengeKind, reading: ChallengeReading): ChallengeState {
  return {
    kind, status: "active", elapsedMs: 0, holdMs: 0, presses: 0, lastMode: reading.batteryMode,
    baselineC: reading.temperatureC, targetM3s: kind === "pulse" ? pulseTarget(0) : null, reward: {},
  };
}

const finish = (state: ChallengeState, won: boolean, reward?: ChallengeReward): ChallengeState => ({
  ...state, status: won ? "won" : "lost", reward: reward ?? (won ? CHALLENGES[state.kind].win : CHALLENGES[state.kind].lose),
});

/** Advances an active challenge by one tick; finished challenges do not change. */
export function stepChallenge(state: ChallengeState, input: ChallengeInput): ChallengeState {
  if (state.status !== "active") return state;
  const spec = CHALLENGES[state.kind];
  const dt = Math.max(0, input.dtMs);
  const elapsedMs = state.elapsedMs + dt;
  const { reading, live } = input;
  const baselineC = state.baselineC ?? reading.temperatureC;
  let holdMs = state.holdMs;
  let presses = state.presses;
  let lastMode = state.lastMode;
  switch (state.kind) {
    case "cloud": if (reading.lightHigh === false && live?.objectiveMet === true) holdMs += dt; break;
    case "sun": if (reading.lightHigh === true) holdMs += dt; break;
    case "heat": if (reading.temperatureC !== null && baselineC !== null && reading.temperatureC >= baselineC + HEAT_RISE_C) holdMs += dt; break;
    case "pulse": {
      const target = pulseTarget(state.elapsedMs);
      if (reading.requestedM3s !== null && Math.abs(reading.requestedM3s - target) <= PULSE_TOLERANCE_M3S) holdMs += dt;
      break;
    }
    case "emergency":
      presses += typeof input.press === "number" ? Math.max(0, Math.floor(input.press)) : input.press === true ? 1 : 0;
      if (reading.batteryMode !== null && lastMode !== null && reading.batteryMode !== lastMode) presses += 1;
      if (reading.batteryMode !== null) lastMode = reading.batteryMode;
      break;
    case "hospital": holdMs = live !== null && live.criticalCoverage >= 0.999 ? holdMs + dt : 0; break;
    case "factory": if (live !== null && live.totalCoverage >= 0.9 - 1e-9) holdMs += dt; break;
    case "school": break;
  }
  const next: ChallengeState = {
    ...state, elapsedMs, holdMs, presses, lastMode, baselineC,
    targetM3s: state.kind === "pulse" ? pulseTarget(elapsedMs) : null,
  };
  if (state.kind === "emergency" && presses >= EMERGENCY_PRESSES) return finish(next, true);
  if (state.kind === "pulse") {
    if (elapsedMs < spec.windowMs) return next;
    const ratio = holdMs / spec.windowMs;
    return finish(next, ratio >= 0.5, ratio >= 0.5 ? { coins: Math.round(4 * ratio) } : {});
  }
  if (state.kind === "school") return elapsedMs >= spec.windowMs ? finish(next, (live?.soc ?? 0) >= 0.5) : next;
  if (spec.holdMs > 0 && holdMs >= spec.holdMs) return finish(next, true);
  return elapsedMs >= spec.windowMs ? finish(next, false) : next;
}

export type ChallengeRunner = Readonly<{
  /** A new round: schedules its two challenges. */
  startRound: (roundIndex: number, context: Readonly<{ device: boolean; crisis: boolean }>) => void;
  /** Advances by dtMs of running clock; returns the challenge that finished on this tick, if any. */
  tick: (dtMs: number, reading: ChallengeReading, live: ChallengeLive | null, press?: boolean | number) => ChallengeState | null;
  /** The round closed: an unfinished challenge simply ends without reward. */
  endRound: () => void;
  snapshot: () => Readonly<{ active: ChallengeState | null; last: ChallengeState | null; elapsedMs: number; upcoming: number }>;
}>;

export function createChallengeRunner(seed: () => number): ChallengeRunner {
  let schedule: readonly Readonly<{ atMs: number; kind: ChallengeKind }>[] = [];
  let next = 0;
  let elapsedMs = 0;
  let active: ChallengeState | null = null;
  let last: ChallengeState | null = null;
  return {
    startRound(roundIndex, context) {
      schedule = scheduleChallenges(seed(), roundIndex, context);
      next = 0;
      elapsedMs = 0;
      active = null;
      last = null;
    },
    tick(dtMs, reading, live, press) {
      elapsedMs += Math.max(0, dtMs);
      if (active === null) {
        const due = schedule[next];
        if (due === undefined || elapsedMs < due.atMs) return null;
        active = startChallenge(due.kind, reading);
        next += 1;
        return null;
      }
      active = stepChallenge(active, { dtMs, reading, live, ...(press === undefined ? {} : { press }) });
      if (active.status === "active") return null;
      last = active;
      active = null;
      return last;
    },
    endRound() { active = null; schedule = []; },
    snapshot: () => ({ active, last, elapsedMs, upcoming: Math.max(0, schedule.length - next) }),
  };
}
