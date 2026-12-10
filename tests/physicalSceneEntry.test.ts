import { expect, it, vi } from "vitest";
import { mountEntry, setupEntryHarness, startRound } from "./physicalConsoleEntryHarness";

vi.mock("phaser", () => ({ default: { AUTO: 0, Scale: { FIT: 0, CENTER_BOTH: 0 }, Game: class {}, Scene: class {} } }));

vi.mock("../src/application/city/cityRules", async (importOriginal) =>
  (await import("./lenientCityRules")).lenient(await importOriginal<typeof import("../src/application/city/cityRules")>()));

setupEntryHarness();

type Entry = Awaited<ReturnType<typeof mountEntry>>;
/** Drawn skyline: one SVG group per building (title, body, windows, deco, ✕, mark). */
const skyline = (element: Entry) => element("#scene-city").children.map((group) => ({
  id: group.getAttribute("id"), type: group.getAttribute("data-type"), kind: group.getAttribute("data-kind"),
  lit: group.getAttribute("data-lit"), mark: group.children.find((child) => child.getAttribute("class") === "scene-mark")?.textContent,
}));

it("shows only the known conditions before the round starts", async () => {
  const element = await mountEntry();

  expect(element("#grid-scene").dataset.source).toBe("none");
  expect(element("#grid-scene").dataset.live).toBe("false");
  expect(element("#scene-caption").textContent).toContain("Sin datos");
  expect(skyline(element).map(({ mark }) => mark)).toEqual(Array(6).fill("○"));
  expect(skyline(element).map(({ type }) => type)).toEqual(["service", "service", "residential", "residential", "commercial", "industrial"]);
  expect(element("#scene-light").styleProperties.get("--light")).toBe("1");
});

it("animates from the live projection while the clock runs and reacts to the controls", async () => {
  const element = await mountEntry();
  startRound(element);
  element("#physical-hydro").valueAsNumber = 3;
  element("#physical-hydro").dispatchEvent(new Event("input"));

  expect(element("#grid-scene").dataset.source).toBe("projection");
  expect(element("#grid-scene").dataset.live).toBe("true");
  expect(element("#scene-caption").textContent).toContain("Proyección");
  expect(element("#scene-river-turbine").styleProperties.get("--flow")).not.toBe("0");
  expect(element("#grid-scene").dataset.hydro).toBe("on");
  expect(element("#grid-scene").dataset.battery).toBe("charging");
  expect(element("#scene-chip-city").textContent).toBe("6/6");

  element("#physical-hydro").valueAsNumber = 0;
  element("#physical-battery").value = "idle";
  element("#physical-hydro").dispatchEvent(new Event("input"));
  element("#physical-battery").dispatchEvent(new Event("change"));

  expect(element("#grid-scene").dataset.level).toBe("critical");
  expect(element("#scene-caption").textContent).toContain("sin servicio");
  expect(element("#scene-river-turbine").styleProperties.get("--flow")).toBe("0");
  expect(element("#scene-battery").dataset.state).toBe("idle");
  expect(element("#grid-scene").dataset.hydro).toBe("off");
  expect(element("#grid-scene").dataset.battery).toBe("idle");
  expect(element("#scene-chip-city").textContent).not.toBe("6/6");
});

it("keeps the last saved round on screen, labelled as saved, once the round closes", async () => {
  const element = await mountEntry();
  startRound(element);
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));

  expect(element("#grid-scene").dataset.source).toBe("saved");
  expect(element("#grid-scene").dataset.live).toBe("false");
  expect(element("#scene-caption").textContent).toContain("Última ronda guardada");
  expect(skyline(element)[0]).toMatchObject({ id: "scene-building-service-1", kind: "critical" });
});

it("turns the motion off and on without touching the game", async () => {
  const element = await mountEntry();
  const toggle = element("#scene-motion-toggle");
  expect(element("#grid-scene").dataset.motion).toBe("on");
  expect(toggle.getAttribute("aria-pressed")).toBe("true");

  toggle.dispatchEvent(new Event("click"));
  expect(element("#grid-scene").dataset.motion).toBe("off");
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(toggle.textContent).toBe("Movimiento: no");
  expect(element("#physical-history").children).toHaveLength(0);

  toggle.dispatchEvent(new Event("click"));
  expect(element("#grid-scene").dataset.motion).toBe("on");
});
