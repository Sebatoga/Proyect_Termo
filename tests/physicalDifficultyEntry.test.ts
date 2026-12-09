import { expect, it, vi } from "vitest";
import { FakeWebSerialPort } from "./fakeWebSerialPort";
import { mountEntry, setupEntryHarness, startRound } from "./physicalConsoleEntryHarness";

vi.mock("phaser", () => ({ default: { AUTO: 0, Scale: { FIT: 0, CENTER_BOTH: 0 }, Game: class {}, Scene: class {} } }));

vi.mock("../src/application/city/cityRules", async (importOriginal) =>
  (await import("./lenientCityRules")).lenient(await importOriginal<typeof import("../src/application/city/cityRules")>()));

setupEntryHarness();

it("keeps difficulty editable after invalid input, then locks it until reset", async () => {
  const element = await mountEntry();
  const difficulty = element("#physical-difficulty");
  const hydro = element("#physical-hydro");
  const form = element("#physical-form");
  const history = element("#physical-history");

  expect(difficulty.value).toBe("normal");
  expect(difficulty.disabled).toBe(false);
  difficulty.value = "difficult";
  difficulty.dispatchEvent(new Event("change"));
  expect(history.children).toHaveLength(0);

  hydro.valueAsNumber = 4;
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  expect(difficulty.disabled).toBe(false);
  expect(history.children).toHaveLength(0);

  startRound(element);
  expect(difficulty.disabled).toBe(true);
  hydro.valueAsNumber = 3;
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  // Difficult battery: 0,5 kWh of capacity, full after the first round (Normal would show 1 kWh).
  expect(history.children[0]?.textContent).toContain("(0,5 kWh)");

  difficulty.value = "normal";
  difficulty.dispatchEvent(new Event("change"));
  expect(difficulty.value).toBe("difficult");
  expect(history.children).toHaveLength(1);

  element("#physical-reset").dispatchEvent(new Event("click"));
  expect(difficulty.value).toBe("difficult");
  expect(difficulty.disabled).toBe(false);
  expect(history.children).toHaveLength(0);

  difficulty.value = "normal";
  difficulty.dispatchEvent(new Event("change"));
  startRound(element);
  hydro.valueAsNumber = 3;
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  expect(difficulty.disabled).toBe(true);
  expect(history.children[0]?.textContent).toContain("(1 kWh)");
});

it("locks difficulty at serial-session start and preserves the lock across disconnect", async () => {
  const port = new FakeWebSerialPort();
  vi.stubGlobal("navigator", { serial: { requestPort: async () => port } });
  const element = await mountEntry();
  const difficulty = element("#physical-difficulty");

  difficulty.value = "difficult";
  difficulty.dispatchEvent(new Event("change"));
  const opened = port.waitForWrites(1);
  element("#connect-serial").dispatchEvent(new Event("click"));
  await opened;
  expect(difficulty.disabled).toBe(true);

  difficulty.value = "normal";
  difficulty.dispatchEvent(new Event("change"));
  expect(difficulty.value).toBe("difficult");
  const closed = port.waitForClose();
  element("#disconnect-serial").dispatchEvent(new Event("click"));
  await closed;
  expect(difficulty.disabled).toBe(true);

  element("#physical-reset").dispatchEvent(new Event("click"));
  expect(difficulty.disabled).toBe(false);
  expect(difficulty.value).toBe("difficult");
});

it("locks difficulty for pending pasted device input and unlocks after reading reset", async () => {
  const element = await mountEntry();
  const difficulty = element("#physical-difficulty");
  difficulty.value = "difficult";
  difficulty.dispatchEvent(new Event("change"));
  element("#device-lines").value = [
    JSON.stringify({ type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0, calibrationVersion: "sim-v1", status: "valid", capabilities: ["inputs", "output"] }),
    JSON.stringify({
      type: "inputs", protocolVersion: 1, sequence: 1, uptimeMs: 100, calibrationVersion: "sim-v1", status: "valid",
      values: {
        lightProxy: { value: 0.72, status: "valid" }, temperature: { value: 24.5, status: "valid" },
        hydroSetpoint: { value: 0.4, status: "valid" }, batteryMode: { value: "idle", status: "valid" },
        loadPriority: { value: "balanced", status: "valid" }, confirm: { value: false, status: "valid" },
      },
    }),
  ].join("\n");
  element("#process-device-lines").dispatchEvent(new Event("click"));

  expect(difficulty.disabled).toBe(true);
  expect(element("#physical-history").children).toHaveLength(0);
  difficulty.value = "normal";
  difficulty.dispatchEvent(new Event("change"));
  expect(difficulty.value).toBe("difficult");

  element("#reset-device-reading").dispatchEvent(new Event("click"));
  expect(difficulty.disabled).toBe(false);
  expect(difficulty.value).toBe("difficult");
  expect(element("#physical-history").children).toHaveLength(0);
});
