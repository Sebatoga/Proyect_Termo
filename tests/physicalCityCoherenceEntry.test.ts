import { expect, it, vi } from "vitest";
import { crisisRounds, drawCards } from "../src/application/city/cityRisk";
import { defaultCityRules } from "../src/application/city/cityRules";
import { getPhysicalScenario } from "../src/console/physicalScenario";
import { mountEntry, nextRound, setupEntryHarness, startRound } from "./physicalConsoleEntryHarness";

vi.mock("phaser", () => ({ default: { AUTO: 0, Scale: { FIT: 0, CENTER_BOTH: 0 }, Game: class {}, Scene: class {} } }));

setupEntryHarness();

type Entry = Awaited<ReturnType<typeof mountEntry>>;
const decide = (element: Entry, hydro: number, battery: string): void => {
  element("#physical-hydro").valueAsNumber = hydro;
  element("#physical-battery").value = battery;
  element("#physical-hydro").dispatchEvent(new Event("input"));
};
const submit = (element: Entry): void => { element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true })); };
const skyline = (element: Entry) => element("#scene-city").children.map((group) => ({
  type: group.getAttribute("data-type"), fresh: group.getAttribute("data-fresh"), mark: group.children.find((child) => child.getAttribute("class") === "scene-mark")?.textContent,
}));
const projectionRow = (element: Entry, id: string): Readonly<{ textContent: string }> | undefined => {
  const row = element("#round-projection-values").children.find((child) => child.dataset.field === id);
  return row === undefined ? undefined : { textContent: row.children.map((child) => child.textContent).join(" ") };
};
const seedWhere = (accepts: (seed: number) => boolean): number => {
  for (let seed = 1_000; seed < 100_000; seed += 1) if (accepts(seed)) return seed;
  throw new Error("no seed");
};

it("draws a new home on the skyline as soon as it is built and connects it next round (S7, S8)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => !crisisRounds(seed, defaultCityRules).includes(1)));
  const element = await mountEntry();
  decide(element, 3, "discharge");
  startRound(element);
  submit(element);
  const banked = Number(element("#city-stats").children.find((child) => child.dataset.field === "surplus")?.children[0]?.textContent?.split(" ")[0]?.replace(",", "."));
  expect(banked).toBeGreaterThan(0);

  // One round does not bank enough for a home with the provisional costs; two rounds do.
  nextRound(element);
  decide(element, 3, "discharge");
  startRound(element);
  submit(element);
  nextRound(element);
  const before = skyline(element).filter(({ type }) => type === "residential").length;
  expect(element("#city-action-build-residential").disabled).toBe(false);
  element("#city-action-build-residential").dispatchEvent(new Event("click"));
  const after = skyline(element).filter(({ type }) => type === "residential");

  expect(after.length).toBe(before + 1);
  expect(after.at(-1)).toMatchObject({ fresh: "true", mark: "+" });
  startRound(element);
  expect(skyline(element).some(({ fresh }) => fresh === "true")).toBe(false);
  expect(skyline(element).filter(({ type }) => type === "residential")).toHaveLength(before + 1);
  // Round 3 base critical demand plus the new home's permanent 3 kW.
  const round3 = getPhysicalScenario("normal").rounds[2]?.criticalDemandKW ?? Number.NaN;
  expect(projectionRow(element, "critical")?.textContent).toContain(`de ${round3 + 3} kW críticos`);
});

it("projects the round objective and the surplus with the city's own demand (S8)", async () => {
  const element = await mountEntry();
  decide(element, 3, "discharge");
  startRound(element);

  expect(projectionRow(element, "objective")?.textContent).toContain("Se cumpliría");
  expect(projectionRow(element, "surplus")?.textContent).toContain("kWh");
  decide(element, 0, "idle");
  expect(projectionRow(element, "objective")?.textContent).toContain("No se cumpliría");
});

it("ends every view in the same early defeat after two failed rounds in a row (S6, S8)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => !crisisRounds(seed, defaultCityRules).includes(1)));
  const element = await mountEntry();
  decide(element, 0, "idle");
  startRound(element);
  submit(element);
  nextRound(element);
  startRound(element);
  submit(element);

  expect(element("#city-alert").dataset.level).toBe("defeat");
  expect(element("#mission-evaluation").dataset.status).toBe("defeat");
  expect(element("#physical-result").textContent).toContain("Derrota anticipada en la ronda 2");
  expect(element("#physical-progress").textContent).toContain("Partida terminada en la ronda 2");
  expect(element("#round-reveal-title").textContent).toBe("La ciudad se vació");
  expect(element("#round-clock-status").textContent).toContain("antes de tiempo");
  expect(element("#physical-confirm").disabled).toBe(true);
  expect(element("#physical-history").children).toHaveLength(2);

  submit(element);
  expect(element("#physical-history").children).toHaveLength(2);
});

it("shows a better solar array once it is upgraded and pops in a home built mid-round (ECO-113 S3)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => !crisisRounds(seed, defaultCityRules).includes(1)));
  const element = await mountEntry();
  expect(element("#grid-scene").dataset.pvLevel).toBe("0");
  decide(element, 3, "discharge");
  startRound(element);
  submit(element);
  nextRound(element);
  decide(element, 3, "discharge");
  startRound(element);
  submit(element);

  element("#city-action-upgrade-pv").dispatchEvent(new Event("click"));
  expect(element("#city-message").textContent).toBe("Mejoraron la fotovoltaica.");
  expect(element("#grid-scene").dataset.pvLevel).toBe("1");

  nextRound(element);
  startRound(element);
  element("#city-action-build-residential").dispatchEvent(new Event("click"));
  const homes = element("#scene-city").children.filter((group) => group.getAttribute("data-type") === "residential");
  expect(homes.at(-1)?.getAttribute("data-new")).toBe("true");
});

it("lets the group choose a round card before starting and applies it to the round (ECO-114 S5)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => drawCards(seed, 0).includes("protected-river")));
  const element = await mountEntry();
  expect(element("#round-cards").hidden).toBe(false);
  const index = element("#round-card-0").dataset.card === "protected-river" ? 0 : 1;
  element(`#round-card-${index}`).dispatchEvent(new Event("click"));
  expect(element("#city-message").textContent).toBe("Eligieron la carta «Río protegido».");
  expect(element(`#round-card-${index}`).getAttribute("aria-pressed")).toBe("true");

  decide(element, 3, "auto");
  startRound(element);
  expect(element("#round-cards").hidden).toBe(true);
  expect(projectionRow(element, "flow")?.textContent).toContain("cauce 1,5 m³/s");
});
