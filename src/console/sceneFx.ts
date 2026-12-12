/** ECO-115 S2: floating numbers over the scene, from discrete changes in the city (not the slow live earnings). */
export type FxAnchor = "city" | "pv" | "hydro" | "battery" | "river";
export type FxEvent = Readonly<{ text: string; anchor: FxAnchor; tone: "gain" | "loss" }>;
export type FxState = Readonly<{ coins: number; population: number; surplusKWh: number }>;

const number = (value: number): string => value.toLocaleString("es-CO", { maximumFractionDigits: 1 });
/** Live earnings add a few hundredths of a coin per tick; only jumps of half a coin or more float. */
const COIN_STEP = 0.5;
const SURPLUS_STEP = 0.05;

export function diffFx(previous: FxState | null, next: FxState): readonly FxEvent[] {
  if (previous === null) return [];
  const events: FxEvent[] = [];
  const coins = next.coins - previous.coins;
  if (Math.abs(coins) >= COIN_STEP) events.push({ text: `${coins > 0 ? "+" : "−"}${number(Math.abs(coins))} 🪙`, anchor: "city", tone: coins > 0 ? "gain" : "loss" });
  const people = next.population - previous.population;
  if (people !== 0) events.push({ text: `${people > 0 ? "+" : "−"}${Math.abs(people)} 👤`, anchor: "city", tone: people > 0 ? "gain" : "loss" });
  const surplus = next.surplusKWh - previous.surplusKWh;
  if (surplus <= -SURPLUS_STEP) events.push({ text: `−${number(-surplus)} kWh`, anchor: "battery", tone: "loss" });
  else if (surplus >= SURPLUS_STEP) events.push({ text: `+${number(surplus)} kWh`, anchor: "battery", tone: "gain" });
  return events;
}

/** Anchor positions in the scene's 720×320 viewBox, as fractions of its size. */
const ANCHORS: Readonly<Record<FxAnchor, Readonly<{ x: number; y: number }>>> = {
  city: { x: 610 / 720, y: 120 / 320 }, pv: { x: 120 / 720, y: 185 / 320 }, hydro: { x: 317 / 720, y: 230 / 320 },
  battery: { x: 430 / 720, y: 140 / 320 }, river: { x: 180 / 720, y: 280 / 320 },
};

export function spawnFx(layer: HTMLElement, event: FxEvent, offset = 0): void {
  const node = document.createElement("span");
  node.className = `fx-float fx-${event.tone}`;
  node.textContent = event.text;
  const at = ANCHORS[event.anchor];
  node.style.setProperty("left", `${(at.x * 100).toFixed(2)}%`);
  node.style.setProperty("top", `${(at.y * 100 + offset * 6).toFixed(2)}%`);
  layer.append(node);
  globalThis.setTimeout(() => { node.remove?.(); }, 1_600);
}

/** Restarts a one-shot CSS effect class (shake, flash) on an element. */
export function replayEffect(element: Element, className: string): void {
  element.classList?.remove(className);
  element.getBoundingClientRect?.();
  element.classList?.add(className);
}
