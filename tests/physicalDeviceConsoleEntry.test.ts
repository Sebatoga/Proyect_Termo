import { expect, it, vi } from "vitest";
import { FakeWebSerialPort } from "./fakeWebSerialPort";
import { mountEntry, nextRound, setupEntryHarness, startRound } from "./physicalConsoleEntryHarness";

vi.mock("phaser", () => ({ default: { AUTO: 0, Scale: { FIT: 0, CENTER_BOTH: 0 }, Game: class {}, Scene: class {} } }));

vi.mock("../src/application/city/cityRules", async (importOriginal) =>
  (await import("./lenientCityRules")).lenient(await importOriginal<typeof import("../src/application/city/cityRules")>()));

setupEntryHarness();

type BoardValues = Readonly<{ light?: number; temperature?: number; battery?: string; priority?: string }>;

const hello = (calibration = "sim-v1"): string => JSON.stringify({
  type: "hello", protocolVersion: 1, sequence: 0, uptimeMs: 0, calibrationVersion: calibration, status: "valid", capabilities: ["inputs", "output"],
});
const inputs = (sequence: number, { values = {}, confirm = true, calibration = "sim-v1" }: Readonly<{ values?: BoardValues; confirm?: boolean; calibration?: string }> = {}): string => JSON.stringify({
  type: "inputs", protocolVersion: 1, sequence, uptimeMs: sequence * 100, calibrationVersion: calibration, status: "valid",
  values: {
    lightProxy: { value: values.light ?? 0.72, status: "valid" }, temperature: { value: values.temperature ?? 24.5, status: "valid" },
    hydroSetpoint: { value: 0.4, status: "valid" }, batteryMode: { value: values.battery ?? "idle", status: "valid" },
    loadPriority: { value: values.priority ?? "balanced", status: "valid" }, confirm: { value: confirm, status: "valid" },
  },
});
const boardText = (sequence: number, withHello: boolean, calibration: string): string =>
  `${[...(withHello ? [hello(calibration)] : []), inputs(sequence, { calibration })].join("\n")}\n`;

it("initializes and advances the physical simulation through the application entry point", async () => {
  const element = await mountEntry();
  element("#physical-battery").value = "idle";
  startRound(element);
  const submit = new Event("submit", { cancelable: true });
  element("#physical-form").dispatchEvent(submit);

  expect(submit.defaultPrevented).toBe(true);
  expect(element("#physical-history").children).toHaveLength(1);
  expect(element("#physical-empty").hidden).toBe(true);
  expect(element("#physical-history").children[0]?.textContent).toContain("batería inactiva");
  nextRound(element);

  const variants: readonly BoardValues[] = [{ temperature: 40 }, { battery: "charge" }, { priority: "critical" }, { light: 0.2 }, {}];
  for (const [index, values] of variants.entries()) {
    startRound(element);
    element("#device-lines").value = [...(index === 0 ? [hello()] : []), inputs(index + 1, { values })].join("\n");
    element("#process-device-lines").dispatchEvent(new Event("click"));
    nextRound(element);
  }

  const rounds = element("#physical-history").children;
  expect(rounds).toHaveLength(6);
  expect(rounds.map((round) => round.dataset.source)).toEqual(["manual", ...Array(5).fill("pasted-lines")]);
  expect(element("#physical-confirm").disabled).toBe(true);
});

it("blocks the manual fallback while an accepted device input drives the primary game", async () => {
  const element = await mountEntry();
  startRound(element);
  element("#device-lines").value = [hello(), inputs(1, { confirm: false })].join("\n");
  element("#process-device-lines").dispatchEvent(new Event("click"));

  expect(element("#physical-confirm").disabled).toBe(true);
  expect(element("#physical-hydro").disabled).toBe(true);
  expect(element("#live-readings").dataset.status).toBe("valid");
  expect(element("#physical-source").dataset.mode).toBe("device");
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  expect(element("#physical-history").children).toHaveLength(0);
  expect(element("#round-flows").dataset.level).toBe("none");

  element("#disconnect-device").dispatchEvent(new Event("click"));
  expect(element("#physical-confirm").disabled).toBe(false);
  expect(element("#live-readings").dataset.status).toBe("disconnected");
  expect(element("#physical-source").dataset.mode).toBe("device-lost");
  element("#physical-form").dispatchEvent(new Event("submit", { cancelable: true }));
  expect(element("#physical-history").children.map((round) => round.dataset.source)).toEqual(["manual"]);
  expect(element("#flow-cards").children.map((card) => card.dataset.card)).toEqual(["pv", "hydro", "battery", "loads"]);
  expect(element("#round-track").children.map((step) => step.dataset.status)).toEqual(["done", "current", "pending", "pending", "pending", "pending"]);
});

it("feeds serial JSON Lines through the canonical adapter and physical host bridge", async () => {
  const port = new FakeWebSerialPort();
  vi.stubGlobal("navigator", { serial: { requestPort: async () => port } });
  const element = await mountEntry();
  element("#connect-serial").dispatchEvent(new Event("click"));
  await port.waitForWrites(1);

  expect(port.openedBaudRate).toBe(115200);
  expect(JSON.parse(port.writes[0] ?? "null")).toMatchObject({
    type: "output",
    sequence: 0,
    leds: { connection: "on", inputStatus: "alert", supply: "off", reserveAlert: "on" },
  });
  expect(element("#process-device-lines").disabled).toBe(true);

  for (let round = 1; round <= 6; round += 1) {
    startRound(element);
    port.push(boardText(round, round === 1, "serial-test-v1"));
    await vi.waitFor(() => { expect(element("#physical-history").children).toHaveLength(round); });
    nextRound(element);
  }
  expect(element("#device-status").dataset.level).toBe("valid");
  expect(element("#physical-history").children.every((round) => round.dataset.source === "serial")).toBe(true);
  expect(element("#physical-confirm").disabled).toBe(true);

  const writesBeforeClose = port.writes.length;
  element("#disconnect-serial").dispatchEvent(new Event("click"));
  await port.waitForWrites(writesBeforeClose + 1);
  await vi.waitFor(() => { expect(port.closeCalls).toBe(1); });

  const safeOutput = JSON.parse(port.writes.at(-1) ?? "null");
  expect(safeOutput.leds).toEqual({
    connection: "off", inputStatus: "alert", supply: "off", reserveAlert: "on",
  });
  const leds = port.writes.map((line) => JSON.parse(line).leds);
  expect(leds.every((led) => led.supply === "off" || (led.connection === "on" && led.inputStatus === "ok"))).toBe(true);
  expect(element("#device-status").dataset.level).toBe("disconnected");
  expect(element("#device-summary").textContent).toContain("seis valores quedan vacíos");
  expect(element("#reset-device-reading").disabled).toBe(false);
});

it("keeps the game when the board reconnects after a reboot", async () => {
  const ports = [new FakeWebSerialPort(), new FakeWebSerialPort()];
  let opened = 0;
  vi.stubGlobal("navigator", { serial: { requestPort: async () => ports[opened++] } });
  const element = await mountEntry();
  const [first, second] = ports;
  if (!first || !second) throw new Error("Missing fake ports.");

  element("#connect-serial").dispatchEvent(new Event("click"));
  await first.waitForWrites(1);
  startRound(element);
  first.push(boardText(1, true, "reboot-v1"));
  await vi.waitFor(() => { expect(element("#physical-history").children).toHaveLength(1); });
  nextRound(element);
  startRound(element);
  first.push(boardText(2, false, "reboot-v1"));
  await vi.waitFor(() => { expect(element("#physical-history").children).toHaveLength(2); });
  const firstClosed = first.waitForClose();
  element("#disconnect-serial").dispatchEvent(new Event("click"));
  await firstClosed;
  await vi.waitFor(() => { expect(element("#connect-serial").disabled).toBe(false); });

  nextRound(element);
  element("#connect-serial").dispatchEvent(new Event("click"));
  await second.waitForWrites(1);
  startRound(element);
  second.push(boardText(1, true, "reboot-v1"));

  await vi.waitFor(() => { expect(element("#physical-history").children).toHaveLength(3); });
  expect(element("#physical-history").children.map((round) => round.dataset.source)).toEqual(["serial", "serial", "serial"]);
  const secondClosed = second.waitForClose();
  element("#disconnect-serial").dispatchEvent(new Event("click"));
  await secondClosed;
});

it("keeps serial connection disabled after manual device lines until reset", async () => {
  const port = new FakeWebSerialPort();
  const requestPort = vi.fn(async () => port);
  vi.stubGlobal("navigator", { serial: { requestPort } });
  const element = await mountEntry();
  element("#device-lines").value = [hello(), inputs(1)].join("\n");
  element("#process-device-lines").dispatchEvent(new Event("click"));

  expect(element("#connect-serial").disabled).toBe(true);
  element("#connect-serial").dispatchEvent(new Event("click"));
  expect(requestPort).not.toHaveBeenCalled();

  element("#reset-device-reading").dispatchEvent(new Event("click"));
  expect(element("#connect-serial").disabled).toBe(false);
  const opened = port.waitForWrites(1);
  element("#connect-serial").dispatchEvent(new Event("click"));
  try {
    await opened;
    expect(requestPort).toHaveBeenCalledTimes(1);
    expect(port.openedBaudRate).toBe(115200);
  } finally {
    const closed = port.waitForClose();
    element("#disconnect-serial").dispatchEvent(new Event("click"));
    await closed;
  }
});
