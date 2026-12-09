import type { GameDashboardViewModel, Meter } from "./createGameDashboardViewModel";

export type GameDashboardTargets = Readonly<{
  track: HTMLOListElement;
  live: HTMLElement;
  liveSummary: HTMLElement;
  liveValues: HTMLElement;
  flows: HTMLElement;
  flowState: HTMLElement;
  flowStrip: HTMLOListElement;
  flowCards: HTMLElement;
}>;

const STEP_MARKS = { done: "✓", current: "▶", pending: "·" } as const;
const LEVEL_MARKS = { normal: "●", attention: "▲", critical: "■", none: "○" } as const;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Rebuilds children only when their content changes, so entry animations run once per change, not per live reading. */
export function replaceChildrenIfChanged(target: HTMLElement, content: unknown, build: () => readonly Node[]): void {
  const signature = JSON.stringify(content);
  if (target.dataset.signature === signature) return;
  target.dataset.signature = signature;
  target.replaceChildren(...build());
}

function renderMeter(meter: Meter): HTMLElement {
  const wrapper = element("div", "dash-meter");
  const caption = element("p", "dash-meter-caption", `${meter.label}: ${meter.text}`);
  const bar = element("div", "dash-meter-bar");
  bar.setAttribute("aria-hidden", "true");
  bar.style.setProperty("--fill", String(meter.fill));
  wrapper.append(caption, bar);
  return wrapper;
}

export function renderGameDashboard(targets: GameDashboardTargets, model: GameDashboardViewModel): void {
  replaceChildrenIfChanged(targets.track, model.steps, () => model.steps.map((step, index) => {
    const item = element("li", "round-step");
    item.dataset.status = step.status;
    item.dataset.source = step.source ?? "none";
    const mark = element("span", "round-step-mark", `${index + 1}${STEP_MARKS[step.status]}`);
    mark.setAttribute("aria-hidden", "true");
    item.append(mark, element("span", "visually-hidden", step.label));
    if (step.status === "current") item.setAttribute("aria-current", "step");
    return item;
  }));

  targets.live.dataset.status = model.live.status;
  targets.liveSummary.textContent = model.live.summary;
  targets.liveValues.replaceChildren(...model.live.rows.flatMap((row) => {
    const term = element("dt", "", row.label);
    const value = element("dd", "");
    value.dataset.field = row.id;
    value.append(element("strong", "", row.value));
    if (row.id === "light" && model.live.lightFill !== null) {
      const bar = element("div", "dash-meter-bar");
      bar.setAttribute("aria-hidden", "true");
      bar.style.setProperty("--fill", String(model.live.lightFill));
      value.append(bar);
    }
    value.append(element("span", "dash-detail", row.detail));
    return [term, value];
  }));

  replaceChildrenIfChanged(targets.flowStrip, model.flows.stages, () => model.flows.stages.map((stage, index) => {
    const item = element("li", "flow-stage");
    item.dataset.stage = stage.id;
    item.style.setProperty("--step", String(index));
    item.append(element("span", "flow-stage-label", stage.label), element("strong", "flow-stage-value", stage.value), element("span", "dash-detail", stage.detail));
    return item;
  }));
  if (targets.flows.dataset.key !== model.flows.key) {
    targets.flows.dataset.key = model.flows.key;
    if (model.flows.stages.length === 0) delete targets.flows.dataset.phase;
    else targets.flows.dataset.phase = targets.flows.dataset.phase === "a" ? "b" : "a";
  }

  targets.flows.dataset.level = model.flows.level;
  targets.flowState.textContent = `${LEVEL_MARKS[model.flows.level]} ${model.flows.label}`;
  replaceChildrenIfChanged(targets.flowCards, model.flows.cards, () => model.flows.cards.map((card) => {
    const article = element("article", "dash-flow");
    article.dataset.card = card.id;
    article.dataset.flags = card.flags.join(" ");
    const details = element("ul", "dash-details");
    details.append(...card.details.map((detail) => element("li", "", detail)));
    article.append(element("h4", "", card.title), element("p", "dash-value", card.value), ...card.meters.map(renderMeter), details);
    return article;
  }));
}
