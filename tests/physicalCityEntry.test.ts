import { expect, it, vi } from "vitest";
import { crisisRounds, rollUnit } from "../src/application/city/cityRisk";
import { scheduleChallenges } from "../src/application/city/challenges";
import { drawOffer } from "../src/application/city/gameExtras";
import { defaultCityRules } from "../src/application/city/cityRules";
import { mountEntry, nextRound, setupEntryHarness, startRound } from "./physicalConsoleEntryHarness";


setupEntryHarness();

type Entry = Awaited<ReturnType<typeof mountEntry>>;
const stat = (element: Entry, id: string): string | null | undefined =>
  element("#city-stats").children.find((child) => child.dataset.field === id)?.children[0]?.textContent;
const decide = (element: Entry, hydro: number, battery: string): void => {
  element("#physical-hydro").valueAsNumber = hydro;
  element("#physical-battery").value = battery;
  element("#physical-hydro").dispatchEvent(new Event("input"));
};
const closeRound = (element: Entry): void => {
  startRound(element);
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
};
const seedWhere = (accepts: (seed: number) => boolean): number => {
  for (let seed = 1_000; seed < 100_000; seed += 1) if (accepts(seed)) return seed;
  throw new Error("no seed");
};

it("starts with the initial city and nothing to build or buy", async () => {
  const element = await mountEntry();

  expect(stat(element, "population")).toBe("20 de 20");
  expect(stat(element, "coins")).toBe("0");
  expect(element("#city-alert").hidden).toBe(true);
  expect(element("#city-action-build-residential").disabled).toBe(true);
  expect(element("#city-action-upgrade-pv").disabled).toBe(true);
  expect(element("#city-action-repair-hydro").disabled).toBe(true);
});

it("pays coins for a round that meets the objective and lets the group upgrade a station between rounds", async () => {
  const element = await mountEntry();
  decide(element, 3, "auto");
  startRound(element);
  expect(element("#city-action-upgrade-pv").disabled).toBe(true);
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));

  expect(stat(element, "coins")).toBe("10");
  expect(element("#city-action-upgrade-pv").disabled).toBe(false);
  element("#city-action-upgrade-pv").dispatchEvent(new Event("click"));

  expect(stat(element, "coins")).toBe("5");
  expect(element("#city-message").textContent).toBe("Mejoraron la fotovoltaica.");
  expect(element("#city-action-upgrade-pv").disabled).toBe(true);
});

it("ends the game after two rounds in a row without meeting the energy objective", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => !crisisRounds(seed, defaultCityRules).includes(1)));
  const element = await mountEntry();
  decide(element, 0, "idle");
  closeRound(element);
  expect(stat(element, "population")).toBe("15 de 20");
  expect(element("#city-alert").dataset.level).toBe("warning");
  nextRound(element);
  closeRound(element);

  expect(element("#round-clock").dataset.phase).toBe("completed");
  expect(element("#city-alert").dataset.level).toBe("defeat");
  expect(element("#round-start").hidden).toBe(true);
  expect(element("#round-next").hidden).toBe(true);
});

it("warns about the city crisis when its round is revealed", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => crisisRounds(seed, defaultCityRules).includes(1)));
  const element = await mountEntry();
  decide(element, 3, "auto");
  expect(element("#city-alert").hidden).toBe(true);
  closeRound(element);
  nextRound(element);

  expect(element("#city-alert").dataset.level).toBe("crisis");
});

it("breaks the hydro plant after sustained maximum load and keeps it down until it is paid for", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => rollUnit(seed, 0, 0) < 0.8));
  const element = await mountEntry();
  decide(element, 3, "auto");
  startRound(element);
  await vi.advanceTimersByTimeAsync(5_500);
  expect(element("#city-alert").hidden).toBe(true);

  await vi.advanceTimersByTimeAsync(1_500);
  expect(element("#city-alert").dataset.level).toBe("damage");
  expect(element("#city-alert").textContent).toContain("6 monedas");

  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  expect(element("#city-alert").dataset.level).toBe("damage");
  expect(element("#city-action-repair-hydro").disabled).toBe(false);
  element("#city-action-repair-hydro").dispatchEvent(new Event("click"));
  expect(element("#city-message").textContent).toBe("Repararon la hidroeléctrica.");
  const alert = element("#city-alert");
  expect(alert.hidden || alert.dataset.level !== "damage").toBe(true);
});

it("earns coins while the clock runs and lets the group act mid-round (ECO-113 S2)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => rollUnit(seed, 0, 0) >= 0.05));
  const element = await mountEntry();
  decide(element, 1.5, "discharge");
  startRound(element);
  expect(stat(element, "coins")).toBe("0");

  await vi.advanceTimersByTimeAsync(30_000);
  const early = Number(stat(element, "coins")?.replace(",", "."));
  expect(early).toBeGreaterThan(0);
  await vi.advanceTimersByTimeAsync(70_000);
  const late = Number(stat(element, "coins")?.replace(",", "."));
  expect(late).toBeGreaterThan(early);
  expect(element("#round-clock").dataset.phase).toBe("running");
  expect(element("#city-action-upgrade-battery").disabled).toBe(false);
  element("#city-action-upgrade-battery").dispatchEvent(new Event("click"));
  expect(element("#city-message").textContent).toBe("Mejoraron la batería.");

  const afterUpgrade = Number(stat(element, "coins")?.replace(",", "."));
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  // The close settles the rest of the round (exact totals are pinned in cityRealtime.test.ts).
  expect(Number(stat(element, "coins")?.replace(",", "."))).toBeGreaterThan(afterUpgrade);
});

it("sells surplus to the neighbour city and shows a researched technology on the scene (ECO-114 S6, S7)", async () => {
  const element = await mountEntry();
  decide(element, 1.5, "discharge");
  closeRound(element);
  expect(stat(element, "coins")).toBe("10");
  expect(element("#city-action-sell-surplus").disabled).toBe(false);
  element("#city-action-sell-surplus").dispatchEvent(new Event("click"));
  expect(element("#city-message").textContent).toBe("Vendieron excedente a la ciudad vecina.");
  expect(stat(element, "coins")).toBe("11");

  // ECO-116: battery energy above the reserve can be sold too.
  expect(element("#city-action-sell-battery").disabled).toBe(false);
  element("#city-action-sell-battery").dispatchEvent(new Event("click"));
  expect(element("#city-message").textContent).toBe("Vendieron energía de la batería al pueblo vecino.");
  expect(stat(element, "coins")).toBe("12");

  // ECO-116: research is paid with the happiness earned in the round, not with coins.
  const happiness = Number.parseInt(stat(element, "happiness") ?? "0", 10);
  expect(happiness).toBeGreaterThanOrEqual(defaultCityRules.research.bifacial.happiness);
  expect(element("#grid-scene").dataset.researchBifacial).toBe("false");
  element("#city-action-research-bifacial").dispatchEvent(new Event("click"));
  expect(element("#city-message").textContent).toBe("Investigaron paneles bifaciales.");
  expect(stat(element, "coins")).toBe("12");
  expect(Number.parseInt(stat(element, "happiness") ?? "0", 10)).toBe(happiness - defaultCityRules.research.bifacial.happiness);
  expect(element("#grid-scene").dataset.researchBifacial).toBe("true");
  expect(element("#city-action-research-bifacial").disabled).toBe(true);
});

it("runs a live citizen request during the round and pays its reward (ECO-114 S4)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => scheduleChallenges(seed, 0, { device: false, crisis: false })[0]?.kind === "factory" && rollUnit(seed, 0, 0) >= 0.05));
  const element = await mountEntry();
  decide(element, 1.5, "discharge");
  startRound(element);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(element("#challenge").hidden).toBe(true);

  await vi.advanceTimersByTimeAsync(11_000);
  expect(element("#challenge").hidden).toBe(false);
  expect(element("#challenge-title").textContent).toBe("🏭 Pedido de la fábrica");
  const before = Number(stat(element, "coins")?.replace(",", "."));

  await vi.advanceTimersByTimeAsync(16_000);
  expect(element("#challenge").dataset.status).toBe("won");
  expect(element("#challenge-detail").textContent).toContain("+4 monedas");
  expect(Number(stat(element, "coins")?.replace(",", "."))).toBeGreaterThan(before + 3.9);
});

it("lets the group launch the crisis emergency with the on-screen button (ECO-114 S3)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => crisisRounds(seed, defaultCityRules).includes(1) && rollUnit(seed, 0, 0) >= 0.05 && rollUnit(seed, 1, 0) >= 0.05));
  const element = await mountEntry();
  decide(element, 1.5, "discharge");
  closeRound(element);
  nextRound(element);
  startRound(element);
  await vi.advanceTimersByTimeAsync(66_000);
  expect(element("#challenge-title").textContent).toBe("🚨 ¡Emergencia de crisis!");
  expect(element("#challenge-press").hidden).toBe(false);
  for (let press = 0; press < 3; press += 1) element("#challenge-press").dispatchEvent(new Event("click"));
  await vi.advanceTimersByTimeAsync(500);
  expect(element("#challenge").dataset.status).toBe("won");
  expect(element("#challenge-detail").textContent).toContain("Reserva activada");
});

it("shows Gotita greeting the group and reacting to a broken turbine (ECO-114 S8)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => rollUnit(seed, 0, 0) < 0.8));
  const element = await mountEntry();
  expect(element("#narrator-line").textContent).toContain("Gotita");
  expect(element("#narrator").dataset.mood).toBe("happy");
  decide(element, 3, "auto");
  startRound(element);
  await vi.advanceTimersByTimeAsync(7_000);
  expect(element("#narrator").dataset.mood).toBe("alarm");
});

it("shows the three side goals and lets the group accept a surprise offer within its 10 s (ECO-115 S4, S7)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => drawOffer(seed, 0) === "investor" && rollUnit(seed, 0, 0) >= 0.05));
  const element = await mountEntry();
  expect(element("#goals-list").children).toHaveLength(3);
  expect(element("#goals-summary").textContent).toContain("0 de 3 estrellas");
  decide(element, 1.5, "discharge");
  startRound(element);
  await vi.advanceTimersByTimeAsync(44_000);
  expect(element("#offer").hidden).toBe(true);
  await vi.advanceTimersByTimeAsync(2_000);
  expect(element("#offer").hidden).toBe(false);
  expect(element("#offer-text").textContent).toContain("inversionista");
  const before = Number(stat(element, "coins")?.replace(",", "."));
  element("#offer-accept").dispatchEvent(new Event("click"));
  expect(element("#city-message").textContent).toBe("Aceptaron la oferta.");
  expect(Number(stat(element, "coins")?.replace(",", "."))).toBeGreaterThanOrEqual(before + 6);
  expect(element("#offer").hidden).toBe(true);
});

it("floats the round's coins over the scene and sends Gotita to a broken turbine (ECO-115 S2, S5)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(seedWhere((seed) => rollUnit(seed, 1, 0) < 0.8));
  const element = await mountEntry();
  expect(element("#scene-gotita").getAttribute("data-anchor")).toBe("river");
  decide(element, 1.5, "discharge");
  closeRound(element);
  const floats = element("#scene-fx").children.map((node) => node.textContent);
  expect(floats.some((text) => text.includes("🪙") && text.startsWith("+"))).toBe(true);

  nextRound(element);
  decide(element, 3, "auto");
  startRound(element);
  await vi.advanceTimersByTimeAsync(7_000);
  expect(element("#scene-gotita").getAttribute("data-anchor")).toBe("turbine");
  expect(element("#scene-gotita").getAttribute("data-mood")).toBe("alarm");
});
