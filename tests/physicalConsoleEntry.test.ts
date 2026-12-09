import { expect, it, vi } from "vitest";
import { mountEntry, nextRound, setupEntryHarness, startRound } from "./physicalConsoleEntryHarness";

vi.mock("phaser", () => ({ default: { AUTO: 0, Scale: { FIT: 0, CENTER_BOTH: 0 }, Game: class {}, Scene: class {} } }));

vi.mock("../src/application/city/cityRules", async (importOriginal) =>
  (await import("./lenientCityRules")).lenient(await importOriginal<typeof import("../src/application/city/cityRules")>()));

setupEntryHarness();

it("associates a hydro error with the invalid field and clears it after correction", async () => {
  const element = await mountEntry();
  const hydro = element("#physical-hydro");
  const error = element("#physical-error");
  const progress = element("#physical-progress");
  const initialProgress = progress.textContent;
  const nextCondition = element("#round-reveal-next-condition");
  expect(nextCondition.textContent).toBe("Próxima programada: Temperatura elevada");
  expect(nextCondition.hidden).toBe(false);
  hydro.valueAsNumber = 4;
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));

  expect(progress.textContent).toBe(initialProgress);
  expect(nextCondition.textContent).toBe("Próxima programada: Temperatura elevada");
  expect(element("#physical-history").children).toHaveLength(0);
  expect(error.hidden).toBe(false);
  expect.soft(hydro.getAttribute("aria-invalid")).toBe("true");
  expect.soft((hydro.getAttribute("aria-describedby") ?? "").split(/\s+/)).toContain("physical-error");

  hydro.valueAsNumber = 1;
  startRound(element);
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  expect(hydro.getAttribute("aria-invalid")).not.toBe("true");
  expect((hydro.getAttribute("aria-describedby") ?? "").split(/\s+/)).not.toContain("physical-error");
  expect(error.hidden).toBe(true);
  expect(progress.textContent).not.toBe(initialProgress);
  expect(nextCondition.textContent).toBe("Próxima programada: Río bajo");
  expect(element("#physical-history").children).toHaveLength(1);
});

it("opens and closes the game manual and returns focus to its button", async () => {
  const element = await mountEntry();
  const dialog = Object.assign(element("#game-manual"), {
    showModal: vi.fn(),
    close: vi.fn(() => { dialog.dispatchEvent(new Event("close")); }),
  });
  const open = Object.assign(element("#open-game-manual"), { focus: vi.fn() });

  open.dispatchEvent(new Event("click"));
  expect(dialog.showModal).toHaveBeenCalledTimes(1);
  element("#close-game-manual").dispatchEvent(new Event("click"));

  expect(dialog.close).toHaveBeenCalledTimes(1);
  expect(open.focus).toHaveBeenCalledTimes(1);
});

it("keeps resolved-round elements in place across live re-renders so animations do not replay", async () => {
  const element = await mountEntry();
  startRound(element);
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  const stage = element("#flow-strip").children[0];
  const card = element("#flow-cards").children[0];
  const step = element("#round-track").children[0];
  const criterion = element("#mission-criteria").children[0];
  const phase = element("#round-flows").dataset.phase;

  element("#device-lines").value = "{";
  element("#process-device-lines").dispatchEvent(new Event("click"));

  expect(element("#flow-strip").children[0]).toBe(stage);
  expect(element("#flow-cards").children[0]).toBe(card);
  expect(element("#round-track").children[0]).toBe(step);
  expect(element("#mission-criteria").children[0]).toBe(criterion);
  expect(element("#round-flows").dataset.phase).toBe(phase);
});

it("hides the round instruction on completion and restores it on reset", async () => {
  const element = await mountEntry();
  const progress = element("#physical-progress");
  const instruction = element("#physical-instruction");
  const nextCondition = element("#round-reveal-next-condition");
  const initialProgress = progress.textContent;
  expect(instruction.hidden).toBe(false);
  expect(element("#round-reveal").dataset.key).toBe("round-1");
  expect(nextCondition.hidden).toBe(false);
  expect(nextCondition.textContent).toBe("Próxima programada: Temperatura elevada");
  expect(element("#mission-evaluation").dataset.status).toBe("pending");
  const revealPhases = new Set<string | undefined>();
  for (let round = 0; round < 6; round += 1) {
    startRound(element);
    element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
    revealPhases.add(element("#round-reveal").dataset.phase);
    expect(element("#round-flows").dataset.key).toBe(`round-${round + 1}`);
    nextRound(element);
  }
  expect(element("#round-clock").dataset.phase).toBe("completed");
  expect(revealPhases).toEqual(new Set(["a", "b"]));
  expect(element("#round-reveal").dataset.key).toBe("completed");
  expect(nextCondition.hidden).toBe(true);
  expect(nextCondition.textContent).toBe("");
  expect(["victory", "defeat"]).toContain(element("#mission-evaluation").dataset.status);
  expect(element("#mission-criteria").children.map((item) => item.dataset.criterion)).toEqual(["critical", "total", "environment"]);

  expect(element("#physical-history").children).toHaveLength(6);
  expect(progress.textContent).not.toBe(initialProgress);
  expect(element("#physical-confirm").disabled).toBe(true);
  expect.soft(instruction.hidden).toBe(true);

  element("#physical-reset").dispatchEvent(new Event("click"));
  expect(element("#round-reveal").dataset.key).toBe("round-1");
  expect(nextCondition.hidden).toBe(false);
  expect(nextCondition.textContent).toBe("Próxima programada: Temperatura elevada");
  expect(element("#mission-evaluation").dataset.status).toBe("pending");
  expect(element("#round-flows").dataset.key).toBe("none");
  expect(element("#round-flows").dataset.phase).toBeUndefined();
  expect(progress.textContent).toBe(initialProgress);
  expect(element("#physical-history").children).toHaveLength(0);
  expect(element("#round-clock").dataset.phase).toBe("ready");
  expect(element("#round-start").hidden).toBe(false);
  expect(element("#physical-confirm").disabled).toBe(true);
  expect(instruction.hidden).toBe(false);
});
