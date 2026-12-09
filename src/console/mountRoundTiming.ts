import type { PhysicalHostBridge } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalDecision, PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import { createRoundClock } from "../application/round-session/createRoundClock";
import type { RoundClockPhase, RoundClockSnapshot } from "../application/round-session/createRoundClock";
import { createRoundTimingController } from "./createRoundTimingController";
import type { RoundTimingController } from "./createRoundTimingController";
import { createRoundClockViewModel, createRoundProjectionViewModel } from "./createRoundTimingViewModel";
import type { RoundProjectionViewModel } from "./createRoundTimingViewModel";
import { renderRoundClock, renderRoundProjection } from "./renderRoundTiming";
import type { RoundTimingTargets } from "./renderRoundTiming";

const TICK_MS = 250;

export type RoundTiming = Readonly<{
  controller: RoundTimingController;
  phase: () => RoundClockPhase;
  canClose: () => boolean;
  render: () => void;
}>;

export function mountRoundTiming(options: Readonly<{
  targets: RoundTimingTargets;
  bridge: () => PhysicalHostBridge;
  scenario: () => PhysicalSessionOptions;
  readManualDecision: () => PhysicalDecision | null;
  onState: () => void;
  onStart: () => void;
}>): RoundTiming {
  const { targets, bridge, scenario, readManualDecision, onState, onStart } = options;
  const clock = createRoundClock();
  let timer: number | null = null;
  const deciding = (snapshot: RoundClockSnapshot): boolean => snapshot.phase === "running" || snapshot.phase === "paused";

  const projection = (): RoundProjectionViewModel | null => {
    if (!deciding(clock.snapshot())) return null;
    const game = bridge();
    const state = game.snapshot();
    const round = scenario().rounds[state.physical.roundIndex];
    if (round === undefined) return null;
    if (state.connected) {
      const result = game.projectPending(performance.now());
      return createRoundProjectionViewModel({ projection: result.ok ? result.projection : null, round, reason: "board-reading" });
    }
    const decision = readManualDecision();
    return createRoundProjectionViewModel({ projection: decision === null ? null : game.projectManual(decision), round, reason: "manual-decision" });
  };
  const render = (): void => {
    renderRoundClock(targets, createRoundClockViewModel(clock.snapshot()));
    renderRoundProjection(targets, projection());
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

  return { controller, phase: () => clock.snapshot().phase, canClose: () => deciding(clock.snapshot()), render };
}
