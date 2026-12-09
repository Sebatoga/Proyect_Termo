import { afterEach, beforeEach, vi } from "vitest";

class ElementStub extends EventTarget {
  textContent = "";
  hidden = false;
  disabled = false;
  value = "auto";
  valueAsNumber = 1;
  validity = { valid: true };
  dataset: Record<string, string> = {};
  className = "";
  readonly styleProperties = new Map<string, string>();
  readonly style = { setProperty: (name: string, value: string) => { this.styleProperties.set(name, value); } };
  children: ElementStub[] = [];
  private readonly attributes = new Map<string, string>();
  constructor(private readonly elements: Map<string, ElementStub>) { super(); }
  querySelector(selector: string): ElementStub | null { return this.elements.get(selector) ?? null; }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  removeAttribute(name: string): void { this.attributes.delete(name); }
  replaceChildren(...children: ElementStub[]): void { this.children = children; }
  append(...children: ElementStub[]): void { this.children.push(...children); }
  reset(): void {}
  focus(): void {}
}

export function setupEntryHarness(): void {
  const timers = new Set<number>();
  beforeEach(() => {
    vi.stubGlobal("navigator", { serial: undefined });
    vi.stubGlobal("window", {
      setInterval: (callback: () => void, milliseconds: number) => {
        const timer = globalThis.setInterval(callback, milliseconds) as unknown as number;
        timers.add(timer);
        return timer;
      },
      clearInterval: (timer: number) => {
        timers.delete(timer);
        globalThis.clearInterval(timer);
      },
      addEventListener: () => undefined,
    });
  });
  afterEach(() => {
    for (const timer of timers) globalThis.clearInterval(timer);
    timers.clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetModules();
  });
}

type Entry = Awaited<ReturnType<typeof mountEntry>>;
export const startRound = (element: Entry): void => { element("#round-start").dispatchEvent(new Event("click")); };
export const nextRound = (element: Entry): void => { element("#round-next").dispatchEvent(new Event("click")); };

export async function mountEntry(): Promise<(selector: string) => ElementStub> {
  const elements = new Map<string, ElementStub>();
  const element = (selector: string): ElementStub => {
    let target = elements.get(selector);
    if (!target) {
      target = new ElementStub(elements);
      if (selector === "#physical-difficulty") target.value = "normal";
      elements.set(selector, target);
    }
    return target;
  };
  const root = element("#physical-simulation");
  root.querySelector = (selector: string) => element(selector);
  vi.stubGlobal("document", { querySelector: element, createElement: () => new ElementStub(elements), createElementNS: () => new ElementStub(elements), addEventListener: () => undefined, removeEventListener: () => undefined });
  await import("../src/main");
  return element;
}
