import type { RoundClockViewModel, RoundProjectionViewModel } from "./createRoundTimingViewModel";
import { replaceChildrenIfChanged } from "./renderGameDashboard";

export type RoundTimingTargets = Readonly<{
  container: HTMLElement;
  time: HTMLElement;
  bar: HTMLElement;
  status: HTMLElement;
  start: HTMLButtonElement;
  next: HTMLButtonElement;
  projection: HTMLElement;
  projectionLabel: HTMLElement;
  projectionSummary: HTMLElement;
  projectionValues: HTMLElement;
}>;

export function renderRoundClock(targets: RoundTimingTargets, model: RoundClockViewModel): void {
  targets.container.dataset.phase = model.phase;
  targets.container.dataset.warning = String(model.warning);
  targets.time.textContent = model.timeText;
  targets.bar.style.setProperty("--fill", String(model.remainingFraction));
  if (targets.status.textContent !== model.status) targets.status.textContent = model.status;
  targets.start.hidden = !model.canStart;
  targets.next.hidden = !model.canAdvance;
}

export function renderRoundProjection(targets: RoundTimingTargets, model: RoundProjectionViewModel | null): void {
  targets.projection.hidden = model === null;
  if (model === null) return;
  targets.projection.dataset.level = model.level;
  targets.projectionLabel.textContent = model.label;
  targets.projectionSummary.textContent = model.summary;
  replaceChildrenIfChanged(targets.projectionValues, model.rows, () => model.rows.flatMap((row) => {
    const term = document.createElement("dt");
    term.textContent = row.label;
    const value = document.createElement("dd");
    value.dataset.field = row.id;
    const strong = document.createElement("strong");
    strong.textContent = row.value;
    const detail = document.createElement("span");
    detail.className = "dash-detail";
    detail.textContent = row.detail;
    value.append(strong, detail);
    return [term, value];
  }));
}
