import type { RoundCardsViewModel } from "./createRoundCardsViewModel";

export type RoundCardsTargets = Readonly<{
  container: HTMLElement;
  status: HTMLElement;
  none: HTMLButtonElement;
  options: readonly Readonly<{ button: HTMLButtonElement; detail: HTMLElement }>[];
}>;

export function collectRoundCardsTargets(root: HTMLElement): RoundCardsTargets | null {
  const find = <T extends HTMLElement>(id: string): T | null => root.querySelector<T>(`#${id}`);
  const container = find("round-cards");
  const status = find("round-cards-status");
  const none = find<HTMLButtonElement>("round-card-none");
  const options = [0, 1].map((index) => ({ button: find<HTMLButtonElement>(`round-card-${index}`), detail: find(`round-card-${index}-detail`) }));
  if (container === null || status === null || none === null || options.some(({ button, detail }) => button === null || detail === null)) return null;
  return { container, status, none, options } as RoundCardsTargets;
}

export function renderRoundCards(targets: RoundCardsTargets, model: RoundCardsViewModel): void {
  targets.container.hidden = !model.visible;
  targets.status.textContent = model.status;
  targets.none.setAttribute("aria-pressed", String(model.noneSelected));
  targets.none.disabled = !model.visible;
  targets.options.forEach(({ button, detail }, index) => {
    const card = model.cards[index];
    button.hidden = card === undefined;
    detail.hidden = card === undefined;
    if (card === undefined) return;
    button.dataset.card = card.id;
    button.textContent = card.title;
    button.disabled = !card.enabled;
    button.setAttribute("aria-pressed", String(card.selected));
    detail.textContent = card.detail;
  });
}
