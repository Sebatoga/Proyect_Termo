import type { GridSceneViewModel, SceneBuilding } from "./createGridSceneViewModel";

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
  /** SVG group that receives one drawn building per building of the city. */
  city: HTMLElement;
}>;

type BuildingNodes = Readonly<{ group: Element; title: Element; mark: Element }>;

const SVG_NS = "http://www.w3.org/2000/svg";
const CITY_LEFT = 508;
const CITY_WIDTH = 208;
const GROUND_Y = 250;
const HEIGHTS: Readonly<Record<SceneBuilding["type"], number>> = { service: 84, residential: 40, commercial: 60, industrial: 50 };
const drawn = new WeakMap<object, Readonly<{ key: string; nodes: readonly BuildingNodes[] }>>();

const BATTERY_MARKS = { charging: "▲", discharging: "▼", idle: "–" } as const;

export function collectGridSceneTargets(root: HTMLElement): GridSceneTargets | null {
  const find = <T extends HTMLElement>(id: string): T | null => root.querySelector<T>(`#${id}`);
  const single = {
    container: find("grid-scene"), caption: find("scene-caption"), motionToggle: find<HTMLButtonElement>("scene-motion-toggle"),
    light: find("scene-light"), pvLabel: find("scene-pv-label"), turbine: find("scene-river-turbine"), bypass: find("scene-river-bypass"),
    riverLabel: find("scene-river-label"), battery: find("scene-battery"), batteryMark: find("scene-battery-mark"), batteryLabel: find("scene-battery-label"),
    chipPv: find("scene-chip-pv"), chipRiver: find("scene-chip-river"), chipBattery: find("scene-chip-battery"), chipCity: find("scene-chip-city"),
  };
  const city = find("scene-city");
  if (Object.values(single).some((target) => target === null) || city === null) return null;
  return { ...single, city } as GridSceneTargets;
}

function svg(name: string, attributes: Readonly<Record<string, string | number>>): Element {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function drawBuilding(building: SceneBuilding, index: number, total: number): BuildingNodes {
  const slot = CITY_WIDTH / Math.max(1, total);
  const width = Math.max(4, Math.min(26, slot - 3));
  const x = CITY_LEFT + index * slot + (slot - width) / 2;
  const height = building.type === "service" && index === 1 ? 66 : HEIGHTS[building.type];
  const top = GROUND_Y - height;
  const center = x + width / 2;
  const font = Math.max(8, Math.min(18, width));
  const group = svg("g", { id: `scene-building-${building.id}`, class: "scene-building" });
  const title = svg("title", {});
  const deco = building.type === "residential"
    ? svg("path", { class: "scene-deco", d: `M${x - 2} ${top} L${center} ${top - 12} L${x + width + 2} ${top}z` })
    : building.type === "industrial"
      ? svg("rect", { class: "scene-deco", x: x + width * 0.6, y: top - 16, width: Math.max(2, width * 0.25), height: 16 })
      : building.type === "commercial"
        ? svg("rect", { class: "scene-deco", x: x - 1, y: top + 18, width: width + 2, height: 5 })
        : svg("path", { class: "scene-deco", d: `M${center - 3} ${top + 14} h6 v6 h6 v6 h-6 v6 h-6 v-6 h-6 v-6 h6z` });
  const nopower = svg("text", { class: "scene-nopower", x: center, y: top - 16, style: `font-size:${font + 2}px` });
  nopower.textContent = "✕";
  const mark = svg("text", { class: "scene-mark", x: center, y: GROUND_Y + 18, style: `font-size:${font}px` });
  group.append(
    title,
    svg("rect", { class: "scene-building-body", x, y: top, width, height }),
    svg("rect", { class: "scene-windows", x: x + width * 0.2, y: top + 6, width: width * 0.6, height: Math.max(4, height * 0.4) }),
    deco, nopower, mark,
  );
  return { group, title, mark };
}

function renderCity(target: HTMLElement, buildings: readonly SceneBuilding[]): void {
  const key = buildings.map(({ id, fresh }) => `${id}${fresh ? "+" : ""}`).join(",");
  let current = drawn.get(target);
  if (current === undefined || current.key !== key) {
    const nodes = buildings.map((building, index) => drawBuilding(building, index, buildings.length));
    target.replaceChildren(...nodes.map(({ group }) => group as unknown as HTMLElement));
    current = { key, nodes };
    drawn.set(target, current);
  }
  buildings.forEach((building, index) => {
    const node = current.nodes[index];
    if (node === undefined) return;
    node.group.setAttribute("data-kind", building.kind);
    node.group.setAttribute("data-type", building.type);
    node.group.setAttribute("data-lit", String(building.lit));
    node.group.setAttribute("data-fresh", String(building.fresh));
    node.mark.textContent = building.mark;
    node.title.textContent = `${building.name}: ${building.fresh ? "recién construida, se conecta en la próxima ronda" : building.lit ? "con suministro" : "sin suministro"}`;
  });
}

export function renderGridScene(targets: GridSceneTargets, model: GridSceneViewModel): void {
  targets.container.dataset.source = model.source;
  targets.container.dataset.level = model.level;
  targets.container.dataset.live = String(model.live);
  targets.container.dataset.pv = model.flows.pv ? "on" : "off";
  targets.container.dataset.hydro = model.flows.hydro ? "on" : "off";
  targets.container.dataset.battery = model.flows.battery;
  targets.container.dataset.city = model.flows.city ? "on" : "off";
  targets.container.dataset.crisis = String(model.crisis);
  targets.container.dataset.damaged = String(model.hydroDamaged);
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
  renderCity(targets.city, model.buildings);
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
