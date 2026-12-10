import { expect, it, vi } from "vitest";
import { mountEntry, nextRound, setupEntryHarness, startRound } from "./physicalConsoleEntryHarness";

vi.mock("phaser", () => ({ default: { AUTO: 0, Scale: { FIT: 0, CENTER_BOTH: 0 }, Game: class {}, Scene: class {} } }));

vi.mock("../src/application/city/cityRules", async (importOriginal) =>
  (await import("./lenientCityRules")).lenient(await importOriginal<typeof import("../src/application/city/cityRules")>()));

setupEntryHarness();

const hello = JSON.stringify({
  type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0, calibrationVersion: "timed-v1", status: "valid", capabilities: ["inputs", "output"],
});
const inputs = (sequence: number, battery = "idle"): string => JSON.stringify({
  type: "inputs", protocolVersion: 1, sequence, uptimeMs: sequence * 100, calibrationVersion: "timed-v1", status: "valid",
  values: {
    lightProxy: { value: 0.72, status: "valid" }, temperature: { value: 24.5, status: "valid" },
    hydroSetpoint: { value: 0.4, status: "valid" }, batteryMode: { value: battery, status: "valid" },
    loadPriority: { value: "balanced", status: "valid" }, confirm: { value: false, status: "valid" },
  },
});
type Entry = Awaited<ReturnType<typeof mountEntry>>;
const paste = (element: Entry, ...lines: string[]): void => {
  element("#device-lines").value = lines.join("\n");
  element("#process-device-lines").dispatchEvent(new Event("click"));
};

it("waits for the group to start and then saves the manual decision once when 120 seconds end", async () => {
  vi.useFakeTimers();
  const element = await mountEntry();
  await vi.advanceTimersByTimeAsync(200_000);
  expect(element("#round-clock").dataset.phase).toBe("ready");
  expect(element("#round-projection").hidden).toBe(true);
  expect(element("#physical-history").children).toHaveLength(0);

  startRound(element);
  expect(element("#round-clock").dataset.phase).toBe("running");
  expect(element("#round-start").hidden).toBe(true);
  expect(element("#round-projection").hidden).toBe(false);
  expect(element("#round-projection-values").children.length).toBeGreaterThan(0);
  await vi.advanceTimersByTimeAsync(119_000);
  expect(element("#round-clock-time").textContent).toBe("0:01");
  expect(element("#physical-history").children).toHaveLength(0);

  await vi.advanceTimersByTimeAsync(1_250);
  await vi.advanceTimersByTimeAsync(100_000);
  expect(element("#physical-history").children).toHaveLength(1);
  expect(element("#physical-history").children[0]?.dataset.source).toBe("manual");
  expect(element("#round-clock").dataset.phase).toBe("review");
  expect(element("#round-next").hidden).toBe(false);
  expect(element("#round-projection").hidden).toBe(true);

  nextRound(element);
  expect(element("#round-clock").dataset.phase).toBe("ready");
  expect(element("#round-clock-time").textContent).toBe("2:00");
  expect(element("#round-reveal").dataset.key).toBe("round-2");
}, 20_000);

it("warns in words during the last 15 seconds", async () => {
  vi.useFakeTimers();
  const element = await mountEntry();
  startRound(element);

  await vi.advanceTimersByTimeAsync(104_000);
  expect(element("#round-clock").dataset.warning).toBe("false");
  await vi.advanceTimersByTimeAsync(1_250);
  expect(element("#round-clock").dataset.warning).toBe("true");
  expect(element("#round-clock-status").textContent).toContain("15 segundos");
});

it("refuses to close a round that has not started", async () => {
  const element = await mountEntry();
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));

  expect(element("#physical-history").children).toHaveLength(0);
  expect(element("#physical-form-error").hidden).toBe(false);
  expect(element("#physical-form-error").textContent).toContain("Iniciar ronda");
});

it("pauses without penalty when the board reading goes stale and resumes with a fresh one", async () => {
  vi.useFakeTimers();
  const element = await mountEntry();
  startRound(element);
  paste(element, hello, inputs(1));
  await vi.advanceTimersByTimeAsync(11_000);

  expect(element("#round-clock").dataset.phase).toBe("paused");
  expect(element("#round-clock-status").textContent).toContain("tablero");
  const frozen = element("#round-clock-time").textContent;
  await vi.advanceTimersByTimeAsync(120_000);
  expect(element("#round-clock-time").textContent).toBe(frozen);
  expect(element("#physical-history").children).toHaveLength(0);

  paste(element, inputs(2));
  expect(element("#round-clock").dataset.phase).toBe("running");
});

it("saves the latest board reading at zero without the confirm button", async () => {
  vi.useFakeTimers();
  const element = await mountEntry();
  startRound(element);
  paste(element, hello, inputs(1));
  for (let sequence = 2; sequence <= 24; sequence += 1) {
    await vi.advanceTimersByTimeAsync(5_000);
    paste(element, inputs(sequence, sequence === 24 ? "charge" : "idle"));
  }
  expect(element("#physical-history").children).toHaveLength(0);

  await vi.advanceTimersByTimeAsync(5_250);

  expect(element("#physical-history").children).toHaveLength(1);
  expect(element("#physical-history").children[0]?.dataset.source).toBe("pasted-lines");
  expect(element("#physical-history").children[0]?.textContent).toContain("batería carga");
  expect(element("#round-clock").dataset.phase).toBe("review");
}, 20_000);
