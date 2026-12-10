import type { GridSceneViewModel, SceneBuilding } from "./createGridSceneViewModel";
import { replayEffect } from "./sceneFx";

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

function windowGrid(x: number, top: number, width: number, height: number, rows: number, cols: number): Element[] {
  const cell = Math.max(2, Math.min(5, (width - 4) / (cols * 1.8)));
  const gapX = (width - cols * cell) / (cols + 1);
  const gapY = Math.max(3, (height - rows * cell) / (rows + 1));
  const windows: Element[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      windows.push(svg("rect", {
        class: "scene-windows", x: x + gapX + col * (cell + gapX), y: top + gapY + row * (cell + gapY), width: cell, height: cell,
        style: `--twinkle:${((row * 7 + col * 3) % 5) * 0.6}s`,
      }));
    }
  }
  return windows;
}

/** Stable small number per building, so colours and rooftops never change between frames. */
const variantOf = (id: string): number => [...id].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 9973, 7);

/** Pixel-art building: roof, windows that light up, and a detail by type (cross, water tank, awning, chimney with smoke). */
function drawBuilding(building: SceneBuilding, index: number, total: number): BuildingNodes {
  const slot = CITY_WIDTH / Math.max(1, total);
  const width = Math.max(4, Math.min(24, slot - 4));
  const x = CITY_LEFT + index * slot + (slot - width) / 2;
  const variant = variantOf(building.id);
  const height = (building.type === "service" && index === 1 ? 66 : HEIGHTS[building.type]) + (building.type === "service" ? 0 : (variant % 4) * 3 - 4);
  const top = GROUND_Y - height;
  const center = x + width / 2;
  const font = Math.max(8, Math.min(18, width));
  const cols = width >= 18 ? 3 : width >= 10 ? 2 : 1;
  const group = svg("g", { id: `scene-building-${building.id}`, class: "scene-building", "data-variant": variant % 4, style: `--i:${index}` });
  const title = svg("title", {});
  const parts: Element[] = [svg("rect", { class: "scene-building-body", x, y: top, width, height })];
  if (building.type === "residential") {
    parts.push(svg("path", { class: "scene-deco scene-roof", d: `M${x - 2} ${top} L${center} ${top - 12} L${x + width + 2} ${top}z` }));
    parts.push(...windowGrid(x, top, width, height - 12, 2, Math.min(cols, 2)));
    parts.push(svg("rect", { class: "scene-door", x: center - Math.max(1.5, width * 0.12), y: GROUND_Y - 10, width: Math.max(3, width * 0.24), height: 10 }));
  } else if (building.type === "commercial") {
    parts.push(svg("rect", { class: "scene-deco scene-awning", x: x - 1, y: top + 16, width: width + 2, height: 5 }));
    parts.push(svg("rect", { class: "scene-sign", x: x + 2, y: top + 3, width: Math.max(2, width - 4), height: 6 }));
    parts.push(...windowGrid(x, top + 22, width, height - 32, 2, cols));
    parts.push(svg("rect", { class: "scene-door", x: center - Math.max(2, width * 0.15), y: GROUND_Y - 11, width: Math.max(4, width * 0.3), height: 11 }));
  } else if (building.type === "industrial") {
    parts.push(svg("path", { class: "scene-deco scene-sawtooth", d: `M${x} ${top} l${width / 4} -7 v7 l${width / 4} -7 v7 l${width / 4} -7 v7 l${width / 4} -7 v7z` }));
    const chimneyX = x + width * 0.65;
    parts.push(svg("rect", { class: "scene-deco scene-chimney", x: chimneyX, y: top - 20, width: Math.max(2, width * 0.22), height: 20 }));
    const smoke = svg("g", { class: "scene-smoke" });
    for (let puff = 0; puff < 3; puff += 1) {
      smoke.append(svg("rect", { class: "smoke-puff", x: chimneyX - 1, y: top - 26, width: 6, height: 6, style: `--puff:${puff * 0.9}s` }));
    }
    parts.push(smoke);
    parts.push(...windowGrid(x, top + 4, width, height - 8, 2, cols));
  } else {
    parts.push(...windowGrid(x, top + 22, width, height - 26, index === 1 ? 2 : 4, Math.min(cols, 2)));
    parts.push(index === 1
      ? svg("rect", { class: "scene-deco scene-tank", x: x + 2, y: top - 10, width: Math.max(4, width - 4), height: 10 })
      : svg("path", { class: "scene-deco scene-cross", d: `M${center - 3} ${top + 4} h6 v5 h5 v6 h-5 v5 h-6 v-5 h-5 v-6 h5z` }));
  }
  // Rooftop details and a small tree in the gap make the city denser.
  if (building.type !== "service" && width >= 8) {
    const roofY = building.type === "residential" ? top - 12 : top;
    if (variant % 3 === 0) parts.push(svg("path", { class: "scene-antenna", d: `M${x + width * 0.25} ${roofY} v-8 M${x + width * 0.25 - 2} ${roofY - 6} h4` }));
    else if (variant % 3 === 1 && building.type !== "residential") parts.push(svg("rect", { class: "scene-ac", x: x + 2, y: roofY - 4, width: 5, height: 4 }));
  }
  const gap = slot - width;
  if (gap >= 7 && index < total - 1) {
    const treeX = x + width + gap / 2;
    parts.push(svg("rect", { class: "tree-trunk", x: treeX - 0.5, y: GROUND_Y - 6, width: 1.5, height: 6 }));
    parts.push(svg("rect", { class: "tree-crown city-tree", x: treeX - 3, y: GROUND_Y - 12, width: 6, height: 7 }));
  }
  // ECO-115 S1: grey smoke rises from a building left without power.
  const darkSmoke = svg("g", { class: "scene-dark-smoke" });
  for (let puff = 0; puff < 2; puff += 1) darkSmoke.append(svg("rect", { class: "dark-puff", x: center - 3, y: top - 6, width: 6, height: 5, style: `--puff:${puff * 1.2}s` }));
  parts.push(darkSmoke);
  const nopower = svg("text", { class: "scene-nopower", x: center, y: top - 16, style: `font-size:${font + 2}px` });
  nopower.textContent = "✕";
  const mark = svg("text", { class: "scene-mark", x: center, y: GROUND_Y + 18, style: `font-size:${font}px` });
  group.append(title, ...parts, nopower, mark);
  return { group, title, mark };
}

function renderCity(target: HTMLElement, buildings: readonly SceneBuilding[]): void {
  const key = buildings.map(({ id, fresh }) => `${id}${fresh ? "+" : ""}`).join(",");
  let current = drawn.get(target);
  if (current === undefined || current.key !== key) {
    const previous = new Set(current?.key.split(",").map((entry) => entry.replace("+", "")) ?? []);
    const nodes = buildings.map((building, index) => drawBuilding(building, index, buildings.length));
    // Buildings that did not exist before pop in (only after the first drawing).
    if (current !== undefined) {
      buildings.forEach((building, index) => { if (!previous.has(building.id)) nodes[index]?.group.setAttribute("data-new", "true"); });
    }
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

/** Restarts the short "upgraded" flash on a station when its level goes up. */
function flashOnUpgrade(container: HTMLElement, station: Element | null, key: string, level: number): void {
  const previous = Number(container.dataset[key] ?? level);
  container.dataset[key] = String(level);
  if (station === null || level <= previous) return;
  station.classList?.remove("is-upgraded");
  station.getBoundingClientRect?.();
  station.classList?.add("is-upgraded");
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
  for (const [kind, done] of Object.entries(model.research)) {
    const key = `research${kind[0]?.toUpperCase() ?? ""}${kind.slice(1)}`;
    if (done && targets.container.dataset[key] !== "true") {
      const station = targets.container.querySelector?.(kind === "kaplan" ? "#scene-hydro-station" : kind === "lithium" ? "#scene-battery" : "#scene-pv-station") ?? null;
      if (targets.container.dataset[key] === "false") { station?.classList?.remove("is-upgraded"); station?.getBoundingClientRect?.(); station?.classList?.add("is-upgraded"); }
    }
    targets.container.dataset[key] = String(done);
  }
  flashOnUpgrade(targets.container, targets.container.querySelector?.("#scene-pv-station") ?? null, "pvLevel", model.upgrades.pv);
  flashOnUpgrade(targets.container, targets.container.querySelector?.("#scene-hydro-station") ?? null, "hydroLevel", model.upgrades.hydro);
  flashOnUpgrade(targets.container, targets.battery, "batteryLevel", model.upgrades.battery);
  if (targets.container.dataset.damaged === "false" && model.hydroDamaged) replayEffect(targets.container, "is-shaking");
  targets.container.dataset.damaged = String(model.hydroDamaged);
  targets.container.style.setProperty("--gen", String(model.flows.intensity));
  targets.container.style.setProperty("--turbine", String(model.river.turbineFlow));
  targets.chipPv.textContent = model.chips.pv;
  targets.chipRiver.textContent = model.chips.river;
  targets.chipBattery.textContent = model.chips.battery;
  targets.chipCity.textContent = model.chips.city;
  targets.light.style.setProperty("--light", String(model.light));
  targets.container.style.setProperty("--light", String(model.light));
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
