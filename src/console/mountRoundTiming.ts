import type { PhysicalHostBridge, PhysicalRoundProjection } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalDecision, PhysicalRoundScenario, PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import { createRoundClock } from "../application/round-session/createRoundClock";
import type { RoundClockPauseReason, RoundClockPhase, RoundClockSnapshot } from "../application/round-session/createRoundClock";
import { createGridSceneViewModel } from "./createGridSceneViewModel";
import type { GridSceneViewModel } from "./createGridSceneViewModel";
import { createRoundTimingController } from "./createRoundTimingController";
import type { RoundTimingController } from "./createRoundTimingController";
import { createRoundClockViewModel, createRoundProjectionViewModel } from "./createRoundTimingViewModel";
import { mountGridSceneMotion, renderGridScene } from "./renderGridScene";
import type { GridSceneTargets } from "./renderGridScene";
import { renderRoundClock, renderRoundProjection } from "./renderRoundTiming";
import type { RoundTimingTargets } from "./renderRoundTiming";

const TICK_MS = 250;

export type RoundTiming = Readonly<{
  controller: RoundTimingController;
  phase: () => RoundClockPhase;
  canClose: () => boolean;
  render: () => void;
}>;

type DecisionFrame = Readonly<{
  projection: PhysicalRoundProjection | null;
  reason: RoundClockPauseReason;
  round: PhysicalRoundScenario;
}>;

export function mountRoundTiming(options: Readonly<{
  targets: RoundTimingTargets;
  scene: GridSceneTargets;
  bridge: () => PhysicalHostBridge;
  scenario: () => PhysicalSessionOptions;
  readManualDecision: () => PhysicalDecision | null;
  onState: () => void;
  onStart: () => void;
}>): RoundTiming {
  const { targets, scene, bridge, scenario, readManualDecision, onState, onStart } = options;
  const clock = createRoundClock();
  let timer: number | null = null;
  const deciding = (snapshot: RoundClockSnapshot): boolean => snapshot.phase === "running" || snapshot.phase === "paused";

  const decisionFrame = (): DecisionFrame | null => {
    if (!deciding(clock.snapshot())) return null;
    const game = bridge();
    const state = game.snapshot();
    const round = scenario().rounds[state.physical.roundIndex];
    if (round === undefined) return null;
    if (state.connected) {
      const result = game.projectPending(performance.now());
      return { projection: result.ok ? result.projection : null, reason: "board-reading", round };
    }
    const decision = readManualDecision();
    return { projection: decision === null ? null : game.projectManual(decision), reason: "manual-decision", round };
  };
  const sceneModel = (frame: DecisionFrame | null): GridSceneViewModel | null => {
    if (frame !== null) {
      const { projection, round } = frame;
      return createGridSceneViewModel({
        record: projection?.record ?? null, round, irradianceWm2: projection?.conditions?.irradianceWm2 ?? round.pv.irradianceWm2,
        source: projection === null ? "none" : "projection", live: clock.snapshot().phase === "running",
      });
    }
    const state = bridge().snapshot();
    const savedIndex = state.physical.history.length - 1;
    const saved = state.physical.history[savedIndex];
    const savedRound = scenario().rounds[savedIndex];
    if (saved !== undefined && savedRound !== undefined) {
      const origin = state.roundSources[savedIndex];
      const irradianceWm2 = origin?.kind === "device" ? origin.conditions.irradianceWm2 : savedRound.pv.irradianceWm2;
      return createGridSceneViewModel({ record: saved, round: savedRound, irradianceWm2, source: "saved", live: false });
    }
    const upcoming = scenario().rounds[state.physical.roundIndex];
    return upcoming === undefined ? null
      : createGridSceneViewModel({ record: null, round: upcoming, irradianceWm2: upcoming.pv.irradianceWm2, source: "none", live: false });
  };
  const render = (): void => {
    const frame = decisionFrame();
    renderRoundClock(targets, createRoundClockViewModel(clock.snapshot()));
    renderRoundProjection(targets, frame === null ? null
      : createRoundProjectionViewModel({ projection: frame.projection, round: frame.round, reason: frame.reason }));
    const model = sceneModel(frame);
    if (model !== null) renderGridScene(scene, model);
  };
  const syncTimer = (): void => {
    const active = deciding(clock.snapshot());
    if (active && timer === null) timer = window.setInterval(() => { controller.update(); }, TICK_MS);
    if (!active && timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };
  const controller = createRoundTimingController({
    clock, now: () => performance.now(), bridge, readManualDecision,
    onChange(kind) {
      syncTimer();
      if (kind === "state") onState();
      render();
    },
  });
  targets.start.addEventListener("click", () => { if (controller.start()) onStart(); });
  targets.next.addEventListener("click", () => { controller.next(); });
  mountGridSceneMotion(scene);

  return { controller, phase: () => clock.snapshot().phase, canClose: () => deciding(clock.snapshot()), render };
}
