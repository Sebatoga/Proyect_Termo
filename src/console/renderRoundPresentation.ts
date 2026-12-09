import type { MissionEvaluationViewModel, RoundRevealViewModel } from "./createRoundPresentationViewModel";
import { replaceChildrenIfChanged } from "./renderGameDashboard";

export type RoundRevealTargets = Readonly<{
  container: HTMLElement;
  step: HTMLElement;
  title: HTMLElement;
  question: HTMLElement;
  condition: HTMLElement;
  nextCondition: HTMLElement;
  data: HTMLElement;
  action: HTMLElement;
}>;

export type MissionEvaluationTargets = Readonly<{
  container: HTMLElement;
  headline: HTMLElement;
  sequence: HTMLElement;
  criteria: HTMLElement;
  reasons: HTMLElement;
  explanation: HTMLElement;
}>;

const CRITERION_MARKS = { met: "✓", failed: "✗", pending: "…" } as const;

function restartAnimation(container: HTMLElement, key: string): void {
  if (container.dataset.key === key) return;
  container.dataset.key = key;
  container.dataset.phase = container.dataset.phase === "a" ? "b" : "a";
}

function listItems(texts: readonly string[]): HTMLLIElement[] {
  return texts.map((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  });
}

export function renderRoundReveal(targets: RoundRevealTargets, model: RoundRevealViewModel): void {
  targets.container.dataset.completed = String(model.completed);
  targets.step.textContent = model.roundLabel;
  targets.title.textContent = model.title;
  targets.question.textContent = model.question;
  targets.question.hidden = model.question.length === 0;
  targets.condition.textContent = model.condition;
  targets.condition.hidden = model.condition.length === 0;
  targets.nextCondition.textContent = model.nextCondition ? `Próxima programada: ${model.nextCondition}` : "";
  targets.nextCondition.hidden = model.nextCondition.length === 0;
  targets.data.dataset.kind = model.data.kind;
  targets.data.textContent = model.data.label;
  targets.action.textContent = model.nextAction;
  restartAnimation(targets.container, model.key);
}

export function renderMissionEvaluation(targets: MissionEvaluationTargets, model: MissionEvaluationViewModel): void {
  targets.container.dataset.status = model.status;
  targets.headline.textContent = model.headline;
  targets.sequence.textContent = model.sequence;
  replaceChildrenIfChanged(targets.criteria, model.criteria, () => model.criteria.map((criterion, index) => {
    const state = criterion.met === null ? "pending" : criterion.met ? "met" : "failed";
    const item = document.createElement("li");
    item.dataset.criterion = criterion.id;
    item.dataset.state = state;
    item.style.setProperty("--step", String(index));
    const mark = document.createElement("span");
    mark.className = "mission-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = CRITERION_MARKS[state];
    const verdict = state === "pending" ? "pendiente" : state === "met" ? "cumplido" : "no cumplido";
    item.append(mark, `${criterion.label}: ${verdict}. ${criterion.detail}`);
    return item;
  }));
  targets.reasons.replaceChildren(...listItems(model.reasons));
  targets.reasons.hidden = model.reasons.length === 0;
  targets.explanation.replaceChildren(...listItems(model.explanation));
  targets.explanation.hidden = model.explanation.length === 0;
  restartAnimation(targets.container, model.status);
}
