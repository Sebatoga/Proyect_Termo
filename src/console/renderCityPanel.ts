import { CITY_ACTION_IDS } from "./createCityPanelViewModel";
import type { CityActionId, CityPanelViewModel } from "./createCityPanelViewModel";
import { replaceChildrenIfChanged } from "./renderGameDashboard";

export type CityPanelTargets = Readonly<{
  container: HTMLElement;
  alert: HTMLElement;
  stats: HTMLElement;
  message: HTMLElement;
  actions: Readonly<Record<CityActionId, Readonly<{ button: HTMLButtonElement; detail: HTMLElement }>>>;
}>;

const ALERT_MARKS = { crisis: "⚡", damage: "⚠", warning: "▲", defeat: "■", victory: "★", incomplete: "◇" } as const;

export function collectCityPanelTargets(root: HTMLElement): CityPanelTargets | null {
  const find = <T extends HTMLElement>(id: string): T | null => root.querySelector<T>(`#${id}`);
  const single = { container: find("city-panel"), alert: find("city-alert"), stats: find("city-stats"), message: find("city-message") };
  const entries = CITY_ACTION_IDS.map((id) => [id, { button: find<HTMLButtonElement>(`city-action-${id}`), detail: find(`city-detail-${id}`) }] as const);
  if (Object.values(single).some((target) => target === null) || entries.some(([, { button, detail }]) => button === null || detail === null)) return null;
  return { ...single, actions: Object.fromEntries(entries) } as CityPanelTargets;
}

export function renderCityPanel(targets: CityPanelTargets, model: CityPanelViewModel): void {
  targets.alert.hidden = model.alert === null;
  if (model.alert !== null) {
    targets.alert.dataset.level = model.alert.level;
    targets.alert.textContent = `${ALERT_MARKS[model.alert.level]} ${model.alert.text}`;
  }
  replaceChildrenIfChanged(targets.stats, model.stats, () => model.stats.flatMap((stat) => {
    const term = document.createElement("dt");
    term.textContent = stat.label;
    const value = document.createElement("dd");
    value.dataset.field = stat.id;
    const strong = document.createElement("strong");
    strong.textContent = stat.value;
    const detail = document.createElement("span");
    detail.className = "dash-detail";
    detail.textContent = stat.detail;
    value.append(strong, detail);
    return [term, value];
  }));
  for (const action of model.actions) {
    const target = targets.actions[action.id];
    target.button.textContent = action.label;
    target.button.disabled = !action.enabled;
    target.detail.textContent = action.enabled ? action.detail : `${action.detail} ${action.reason}`;
  }
}
