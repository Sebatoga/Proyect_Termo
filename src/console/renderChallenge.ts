import type { ChallengeViewModel } from "./createChallengeViewModel";

export type ChallengeTargets = Readonly<{
  container: HTMLElement; title: HTMLElement; prompt: HTMLElement; progress: HTMLElement; detail: HTMLElement;
  gauge: HTMLElement; target: HTMLElement; current: HTMLElement; press: HTMLButtonElement;
}>;

export function collectChallengeTargets(root: HTMLElement): ChallengeTargets | null {
  const find = <T extends HTMLElement>(id: string): T | null => root.querySelector<T>(`#${id}`);
  const targets = {
    container: find("challenge"), title: find("challenge-title"), prompt: find("challenge-prompt"), progress: find("challenge-progress"),
    detail: find("challenge-detail"), gauge: find("challenge-gauge"), target: find("challenge-target"), current: find("challenge-current"),
    press: find<HTMLButtonElement>("challenge-press"),
  };
  return Object.values(targets).some((target) => target === null) ? null : targets as ChallengeTargets;
}

const MAX_FLOW_M3S = 3;

export function renderChallenge(targets: ChallengeTargets, model: ChallengeViewModel): void {
  targets.container.hidden = !model.visible;
  targets.container.dataset.status = model.status;
  if (targets.title.textContent !== model.title) targets.title.textContent = model.title;
  if (targets.prompt.textContent !== model.prompt) targets.prompt.textContent = model.prompt;
  targets.detail.textContent = model.detail;
  targets.progress.style.setProperty("--progress", String(model.progress));
  targets.gauge.hidden = model.gauge === null;
  if (model.gauge !== null) {
    targets.target.style.setProperty("--at", String(model.gauge.target / MAX_FLOW_M3S));
    targets.current.hidden = model.gauge.current === null;
    if (model.gauge.current !== null) targets.current.style.setProperty("--at", String(Math.min(1, model.gauge.current / MAX_FLOW_M3S)));
  }
  targets.press.hidden = !model.pressVisible;
}
