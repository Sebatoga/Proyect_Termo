import type { PhysicalHostBridge, PhysicalRoundProjection } from "../application/round-session/createPhysicalHostBridge";
import type { PhysicalDecision, PhysicalRoundScenario, PhysicalSessionOptions } from "../application/round-session/createPhysicalRoundSession";
import { createRoundClock } from "../application/round-session/createRoundClock";
import { createChallengeRunner } from "../application/city/challenges";
import type { ChallengeState } from "../application/city/challenges";
import { createChallengeViewModel } from "./createChallengeViewModel";
import { createNarratorViewModel } from "./createNarratorViewModel";
import { createOfferViewModel } from "./createGameFeelViewModel";
import { diffFx, replayEffect, spawnFx } from "./sceneFx";
import type { FxState } from "./sceneFx";
import { renderChallenge } from "./renderChallenge";
import type { ChallengeTargets } from "./renderChallenge";
import { effectiveRoundAt } from "../application/round-session/effectiveRound";
import type { RoundClockPauseReason, RoundClockPhase, RoundClockSnapshot } from "../application/round-session/createRoundClock";
import { createGridSceneViewModel } from "./createGridSceneViewModel";
import type { GridSceneViewModel } from "./createGridSceneViewModel";
import { createRoundTimingController } from "./createRoundTimingController";
import type { RoundTimingController } from "./createRoundTimingController";
import { createRoundClockViewModel, createRoundProjectionViewModel } from "./createRoundTimingViewModel";
import { mountGridSceneMotion, renderGridScene } from "./renderGridScene";
import type { GridSceneTargets } from "./renderGridScene";
import type { CityMount } from "./mountCityGame";
import { renderRoundClock, renderRoundProjection } from "./renderRoundTiming";
import type { RoundTimingTargets } from "./renderRoundTiming";

const TICK_MS = 250;

export type RoundTiming = Readonly<{
  controller: RoundTimingController;
  phase: () => RoundClockPhase;
  canClose: () => boolean;
  /** Share of the round in progress already played (0..1). */
  elapsedFraction: () => number;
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
  city: Pick<CityMount, "startRound" | "afterRound" | "roll" | "damaged" | "thresholdM3s" | "windowMs" | "objective" | "sceneCity" | "ending" | "accrue" | "render" | "liveMetrics" | "reward" | "emergency" | "crisisNow" | "snapshot" | "outcome" | "rules" | "acceptOffer" | "recordChallenge">;
  challenge?: ChallengeTargets | null;
  seed?: () => number;
  onState: () => void;
  onStart: () => void;
}>): RoundTiming {
  const { targets, scene, bridge, scenario, readManualDecision, city, onState, onStart } = options;
  // ECO-114: live challenges.
  const challenges = createChallengeRunner(options.seed ?? (() => 0));
  let challengeResult: ChallengeState | null = null;
  let resultShownMs = 0;
  let pendingPresses = 0;
  const RESULT_MS = 5_000;
  const narratorTarget = (): Readonly<{ box: HTMLElement; line: HTMLElement }> | null => {
    const box = document.querySelector<HTMLElement>("#narrator");
    const line = document.querySelector<HTMLElement>("#narrator-line");
    return box === null || line === null ? null : { box, line };
  };
  const renderChallengeBanner = (frame: DecisionFrame | null): void => {
    const { active } = challenges.snapshot();
    const requestedM3s = frame?.projection?.record.decision.requestedM3s ?? null;
    const banner = createChallengeViewModel({ active, result: challengeResult, requestedM3s, device: bridge().snapshot().connected });
    if (options.challenge) renderChallenge(options.challenge, banner);
    const narrator = narratorTarget();
    if (narrator === null) return;
    const gameSnapshot = city.snapshot();
    const speech = createNarratorViewModel({
      phase: clock.snapshot().phase, outcome: city.outcome(), game: gameSnapshot, rules: city.rules, challenge: banner,
      live: frame?.projection ? city.liveMetrics(frame.projection.record) : null, requestedM3s,
    });
    const offerBox = offerTargets();
    if (offerBox !== null) {
      const phase = clock.snapshot().phase;
      const offer = createOfferViewModel({ game: gameSnapshot, elapsedMs: challenges.snapshot().elapsedMs, dismissed: offerDismissed, running: phase === "running" || phase === "paused" });
      offerBox.box.hidden = !offer.visible;
      if (offerBox.text.textContent !== offer.text) offerBox.text.textContent = offer.text;
      offerBox.timer.textContent = offer.timer;
    }
    narrator.box.dataset.mood = speech.mood;
    const mini = document.querySelector<HTMLElement>("#scene-gotita");
    if (mini !== null) { mini.setAttribute("data-anchor", speech.anchor); mini.setAttribute("data-mood", speech.mood); }
    // ECO-115 S2: floating numbers from city changes.
    const now = gameSnapshot.city;
    const state = { coins: now.coins, population: now.population, surplusKWh: now.surplusKWh };
    const fxLayer = document.querySelector<HTMLElement>("#scene-fx");
    if (fxLayer !== null) diffFx(lastFx, state).forEach((event, index) => { spawnFx(fxLayer, event, index); });
    lastFx = state;
    if (narrator.line.textContent !== speech.text) narrator.line.textContent = speech.text;
  };
  options.challenge?.press.addEventListener("click", () => { pendingPresses += 1; });
  // ECO-115 S7: surprise offer.
  let offerDismissed = false;
  let lastFx: FxState | null = null;
  const offerTargets = (): Readonly<{ box: HTMLElement; text: HTMLElement; timer: HTMLElement }> | null => {
    const box = document.querySelector<HTMLElement>("#offer");
    const text = document.querySelector<HTMLElement>("#offer-text");
    const timer = document.querySelector<HTMLElement>("#offer-timer");
    return box === null || text === null || timer === null ? null : { box, text, timer };
  };
  document.querySelector<HTMLButtonElement>("#offer-accept")?.addEventListener("click", () => { city.acceptOffer(); render(); });
  document.querySelector<HTMLButtonElement>("#offer-reject")?.addEventListener("click", () => { offerDismissed = true; render(); });
  const clock = createRoundClock();
  let timer: number | null = null;
  const deciding = (snapshot: RoundClockSnapshot): boolean => snapshot.phase === "running" || snapshot.phase === "paused";

  const decisionFrame = (): DecisionFrame | null => {
    if (!deciding(clock.snapshot())) return null;
    const game = bridge();
    const state = game.snapshot();
    const round = effectiveRoundAt(scenario(), state, state.physical.roundIndex);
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
        city: city.sceneCity(bridge().snapshot().physical.roundIndex, false),
      });
    }
    const state = bridge().snapshot();
    const savedIndex = state.physical.history.length - 1;
    const saved = state.physical.history[savedIndex];
    const savedRound = effectiveRoundAt(scenario(), state, savedIndex);
    if (saved !== undefined && savedRound !== undefined) {
      const origin = state.roundSources[savedIndex];
      const irradianceWm2 = origin?.kind === "device" ? origin.conditions.irradianceWm2 : savedRound.pv.irradianceWm2;
      return createGridSceneViewModel({ record: saved, round: savedRound, irradianceWm2, source: "saved", live: false, city: city.sceneCity(savedIndex, true) });
    }
    const upcoming = effectiveRoundAt(scenario(), state, state.physical.roundIndex);
    return upcoming === undefined ? null
      : createGridSceneViewModel({
        record: null, round: upcoming, irradianceWm2: upcoming.pv.irradianceWm2, source: "none", live: false,
        city: city.sceneCity(state.physical.roundIndex, false),
      });
  };
  const requestedM3s = (): number | null => {
    const game = bridge();
    if (!game.snapshot().connected) return readManualDecision()?.requestedM3s ?? null;
    const result = game.projectPending(performance.now());
    return result.ok ? result.projection.record.decision.requestedM3s : null;
  };
  const render = (): void => {
    const frame = decisionFrame();
    renderRoundClock(targets, createRoundClockViewModel(clock.snapshot(), city.ending()));
    renderRoundProjection(targets, frame === null ? null
      : createRoundProjectionViewModel({ projection: frame.projection, round: frame.round, reason: frame.reason, city: { objective: city.objective } }));
    const model = sceneModel(frame);
    if (model !== null) renderGridScene(scene, model);
    renderChallengeBanner(frame);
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
    clock, now: () => performance.now(), bridge, readManualDecision, afterRound: city.afterRound,
    hydroWatch: { requestedM3s, thresholdM3s: city.thresholdM3s, windowMs: city.windowMs, evaluate: city.roll, onDamaged: city.damaged },
    onRunningTick(fraction) {
      const projection = decisionFrame()?.projection ?? null;
      if (projection) city.accrue(fraction, projection.record);
      const dtMs = fraction * clock.snapshot().durationMs;
      const conditions = projection?.conditions ?? null;
      const reading = {
        lightHigh: conditions === null ? null : conditions.irradianceWm2 >= 1000,
        temperatureC: conditions === null ? null : conditions.airC,
        requestedM3s: projection?.record.decision.requestedM3s ?? null,
        batteryMode: projection?.record.decision.batteryMode ?? null,
      };
      const done = challenges.tick(dtMs, reading, projection === null ? null : city.liveMetrics(projection.record), pendingPresses);
      pendingPresses = 0;
      if (challengeResult !== null) {
        resultShownMs += dtMs;
        if (resultShownMs >= RESULT_MS) challengeResult = null;
      }
      if (done !== null) {
        city.recordChallenge(done.status === "won");
        if (done.status === "won") replayEffect(scene.container, "is-flashing");
        challengeResult = done;
        resultShownMs = 0;
        if (done.status === "won" && done.reward.emergency === true) city.emergency();
        else if (done.reward.coins !== undefined || done.reward.population !== undefined) city.reward(done.reward);
      }
    },
    onChange(kind) {
      syncTimer();
      const { phase } = clock.snapshot();
      if (phase !== "running" && phase !== "paused") { challenges.endRound(); if (phase !== "review") challengeResult = null; }
      if (kind === "state") onState();
      else city.render();
      render();
    },
  });
  targets.start.addEventListener("click", () => {
    if (clock.snapshot().phase !== "ready") return;
    city.startRound();
    challenges.startRound(bridge().snapshot().physical.roundIndex, { device: bridge().snapshot().connected, crisis: city.crisisNow() });
    challengeResult = null;
    offerDismissed = false;
    if (controller.start()) onStart();
  });
  targets.next.addEventListener("click", () => { controller.next(); });
  mountGridSceneMotion(scene);

  const elapsedFraction = (): number => {
    const { durationMs, remainingMs } = clock.snapshot();
    return durationMs > 0 ? Math.min(1, Math.max(0, (durationMs - remainingMs) / durationMs)) : 0;
  };
  return { controller, phase: () => clock.snapshot().phase, canClose: () => deciding(clock.snapshot()), elapsedFraction, render };
}
