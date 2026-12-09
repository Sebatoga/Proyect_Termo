import { SCENE_BUILDING_IDS } from "./createGridSceneViewModel";
import type { GridSceneViewModel } from "./createGridSceneViewModel";

export type GridSceneTargets = Readonly<{
  container: HTMLElement;
  caption: HTMLElement;
  motionToggle: HTMLButtonElement;
  light: HTMLElement;
  pvLabel: HTMLElement;
  turbine: HTMLElement;
  bypass: HTMLElement;
  riverLabel: HTMLElement;
  battery: HTMLElement;
  batteryMark: HTMLElement;
  batteryLabel: HTMLElement;
  chipPv: HTMLElement;
  chipRiver: HTMLElement;
  chipBattery: HTMLElement;
  chipCity: HTMLElement;
  buildings: readonly Readonly<{ group: HTMLElement; title: HTMLElement; mark: HTMLElement }>[];
}>;

const BATTERY_MARKS = { charging: "▲", discharging: "▼", idle: "–" } as const;

export function collectGridSceneTargets(root: HTMLElement): GridSceneTargets | null {
  const find = <T extends HTMLElement>(id: string): T | null => root.querySelector<T>(`#${id}`);
  const single = {
    container: find("grid-scene"), caption: find("scene-caption"), motionToggle: find<HTMLButtonElement>("scene-motion-toggle"),
    light: find("scene-light"), pvLabel: find("scene-pv-label"), turbine: find("scene-river-turbine"), bypass: find("scene-river-bypass"),
    riverLabel: find("scene-river-label"), battery: find("scene-battery"), batteryMark: find("scene-battery-mark"), batteryLabel: find("scene-battery-label"),
    chipPv: find("scene-chip-pv"), chipRiver: find("scene-chip-river"), chipBattery: find("scene-chip-battery"), chipCity: find("scene-chip-city"),
  };
  const buildings = SCENE_BUILDING_IDS.map((id) => ({ group: find(`scene-building-${id}`), title: find(`scene-title-${id}`), mark: find(`scene-mark-${id}`) }));
  if (Object.values(single).some((target) => target === null)
    || buildings.some(({ group, title, mark }) => group === null || title === null || mark === null)) return null;
  return { ...single, buildings } as GridSceneTargets;
}

export function renderGridScene(targets: GridSceneTargets, model: GridSceneViewModel): void {
  targets.container.dataset.source = model.source;
  targets.container.dataset.level = model.level;
  targets.container.dataset.live = String(model.live);
  targets.container.dataset.pv = model.flows.pv ? "on" : "off";
  targets.container.dataset.hydro = model.flows.hydro ? "on" : "off";
  targets.container.dataset.battery = model.flows.battery;
  targets.container.dataset.city = model.flows.city ? "on" : "off";
  targets.container.style.setProperty("--gen", String(model.flows.intensity));
  targets.container.style.setProperty("--turbine", String(model.river.turbineFlow));
  targets.chipPv.textContent = model.chips.pv;
  targets.chipRiver.textContent = model.chips.river;
  targets.chipBattery.textContent = model.chips.battery;
  targets.chipCity.textContent = model.chips.city;
  targets.light.style.setProperty("--light", String(model.light));
  targets.pvLabel.textContent = model.pvLabel;
  targets.turbine.style.setProperty("--flow", String(model.river.turbineFlow));
  targets.bypass.style.setProperty("--flow", String(model.river.bypassFlow));
  targets.riverLabel.textContent = model.river.label;
  targets.battery.style.setProperty("--soc", String(model.battery.soc ?? 0));
  targets.battery.dataset.state = model.battery.state;
  targets.batteryMark.textContent = BATTERY_MARKS[model.battery.state];
  targets.batteryLabel.textContent = model.battery.label;
  model.buildings.forEach((building, index) => {
    const target = targets.buildings[index];
    if (target === undefined) return;
    target.group.dataset.lit = String(building.lit);
    target.group.dataset.kind = building.kind;
    target.mark.textContent = building.mark;
    target.title.textContent = `${building.name}: ${building.lit ? "con suministro" : "sin suministro"}`;
  });
  targets.caption.textContent = model.caption;
}

export function mountGridSceneMotion(targets: GridSceneTargets): void {
  const { container, motionToggle } = targets;
  const render = (): void => {
    const on = container.dataset.motion !== "off";
    motionToggle.setAttribute("aria-pressed", String(on));
    motionToggle.textContent = on ? "Movimiento: sí" : "Movimiento: no";
  };
  container.dataset.motion = "on";
  motionToggle.addEventListener("click", () => {
    container.dataset.motion = container.dataset.motion === "off" ? "on" : "off";
    render();
  });
  render();
}
