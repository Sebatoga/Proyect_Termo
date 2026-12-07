import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { INPUT_FIELDS, parseLine } from "../src/infrastructure/device-protocol/protocol.mjs";
import { createRoundHostIntegration } from "../src/application/round-session/roundHostIntegration.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixturePath = join(root, "tools/device-simulator/fixtures/v1-device-disconnected.jsonl");
const nominalInputsFixturePath = join(root, "tools/device-simulator/fixtures/v1-device-nominal-inputs.jsonl");
const runnerArguments = process.argv.slice(2);
const supportedArguments = new Set(["--sanitizers", "--strict"]);
if (runnerArguments.some((argument) => !supportedArguments.has(argument))) {
  throw new Error("Usage: node tools/firmware-host-test.mjs [--sanitizers] [--strict]");
}
const useSanitizers = runnerArguments.includes("--sanitizers");
const useStrictProfile = runnerArguments.includes("--strict");
const temporaryDirectory = mkdtempSync(join(tmpdir(), "ecogrid-firmware-host-"));
const executable = join(temporaryDirectory, process.platform === "win32" ? "protocol-test.exe" : "protocol-test");

function run(command, arguments_, options = {}) {
  const result = spawnSync(command, arguments_, {
    cwd: root,
    encoding: null,
    ...options,
  });

  if (result.error) {
    throw new Error(`Could not run ${command}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    const stderr = result.stderr?.toString("utf8") ?? "";
    throw new Error(`${command} exited with status ${result.status}: ${stderr}`);
  }
  return result.stdout ?? Buffer.alloc(0);
}

try {
  run("g++", [
    "-std=c++17",
    "-Wall",
    "-Wextra",
    "-Werror",
    "-pedantic",
    ...(useStrictProfile
      ? ["-O2", "-Wconversion", "-Wsign-conversion", "-Wshadow", "-Wformat=2"]
      : []),
    ...(useSanitizers ? ["-fsanitize=address,undefined", "-fno-omit-frame-pointer"] : []),
    "firmware/esp32-c6/protocol_v1.cpp",
    "firmware/esp32-c6/protocol_v1_test.cpp",
    "firmware/esp32-c6/protocol_v1_inputs_test.cpp",
    "firmware/esp32-c6/protocol_v1_host_runner.cpp",
    "-o",
    executable,
  ]);

  const unitOutput = run(executable).toString("utf8");
  assert.equal(unitOutput, "ECO109_PROTOCOL_TESTS=PASS tests=11\n");

  const invalidArguments = spawnSync(executable, ["--unexpected"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(invalidArguments.error, undefined);
  assert.equal(invalidArguments.status, 2);
  assert.equal(invalidArguments.stdout, "");
  assert.equal(
    invalidArguments.stderr,
    "Usage: protocol-test [--emit-disconnected|--emit-nominal-inputs|--emit-partial|--emit-boundary|--emit-numeric-sweep]\n",
  );

  const emitted = run(executable, ["--emit-disconnected"]);
  const fixture = readFileSync(fixturePath);
  assert.deepEqual(emitted, fixture, "firmware output must match the fixture byte-for-byte");

  const lines = emitted.toString("utf8").trimEnd().split(/\r?\n/);
  assert.equal(lines.length, 2, "expected hello followed by one disconnected inputs message");
  const parsed = lines.map(parseLine);
  assert.ok(parsed.every((result) => result.ok), "all emitted lines must pass the canonical parser");
  assert.equal(parsed[0].message.type, "hello");
  assert.equal(parsed[0].message.sequence, 0);
  assert.equal(parsed[1].message.type, "inputs");
  assert.equal(parsed[1].message.sequence, 1);
  assert.equal(parsed[1].message.status, "disconnected");
  assert.deepEqual(
    Object.fromEntries(INPUT_FIELDS.map((field) => [field, parsed[1].message.values[field]])),
    Object.fromEntries(INPUT_FIELDS.map((field) => [
      field,
      { value: null, status: "disconnected" },
    ])),
  );

  const nominalInputs = run(executable, ["--emit-nominal-inputs"]);
  assert.deepEqual(
    nominalInputs,
    readFileSync(nominalInputsFixturePath),
    "firmware inputs output must match the nominal fixture byte-for-byte",
  );
  const nominalInputLines = nominalInputs.toString("utf8").trimEnd().split(/\r?\n/);
  assert.equal(nominalInputLines.length, 2, "expected hello followed by one valid inputs snapshot");
  const nominalInputParsed = nominalInputLines.map(parseLine);
  assert.ok(nominalInputParsed.every((result) => result.ok), "nominal firmware inputs must pass the canonical parser");
  assert.equal(nominalInputParsed[0].message.type, "hello");
  assert.equal(nominalInputParsed[1].message.type, "inputs");
  if (nominalInputParsed[1].message.type !== "inputs") throw new Error("Expected valid firmware inputs message.");
  assert.deepEqual(
    Object.fromEntries(INPUT_FIELDS.map((field) => [field, nominalInputParsed[1].message.values[field]])),
    {
      lightProxy: { value: 0.5, status: "valid" },
      temperature: { value: 24.5, status: "valid" },
      hydroSetpoint: { value: 0.25, status: "valid" },
      batteryMode: { value: "idle", status: "valid" },
      loadPriority: { value: "balanced", status: "valid" },
      confirm: { value: true, status: "valid" },
    },
  );

  const partialLines = run(executable, ["--emit-partial"]).toString("utf8").trimEnd().split("\n");
  assert.equal(partialLines.length, 2);
  const partial = partialLines.map(parseLine);
  assert.ok(partial.every((result) => result.ok));
  assert.equal(partial[1].message.status, "disconnected");
  assert.deepEqual(partial[1].message.values, {
    lightProxy: { value: null, status: "disconnected" },
    temperature: { value: 24.5, status: "valid" },
    hydroSetpoint: { value: 0.25, status: "valid" },
    batteryMode: { value: "charge", status: "valid" },
    loadPriority: { value: "balanced", status: "valid" },
    confirm: { value: true, status: "valid" },
  });
  let resolutions = 0;
  const integration = createRoundHostIntegration({
    manifest: { schemaVersion: "round-lifecycle-manifest/v1", rounds: Array.from({ length: 6 }, (_, index) => ({
      id: `round-${index}`, event: { type: "synthetic", data: { key: "test" } },
    })) },
    seed: "test", resolverVersion: "test", resolve: () => { resolutions += 1; return {}; },
  });
  partialLines.forEach((line) => integration.ingest(line));
  const blocked = integration.confirm("token");
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "SESSION_RESET_REQUIRED");
  assert.equal(blocked.state.adapter.transport, "disconnected");
  assert.ok(Object.values(blocked.state.adapter.values).every((value) => value === null));
  assert.equal(resolutions, 0);

  const boundaryLines = run(executable, ["--emit-boundary"])
    .toString("utf8")
    .trimEnd()
    .split(/\r?\n/);
  assert.equal(boundaryLines.length, 2, "expected two boundary messages");
  const boundaryParsed = boundaryLines.map(parseLine);
  assert.ok(
    boundaryParsed.every((result) => result.ok),
    "boundary messages must pass the canonical parser",
  );
  const uint32Maximum = 0xffff_ffff;
  assert.equal(boundaryParsed[0].message.type, "hello");
  assert.equal(boundaryParsed[0].message.sequence, uint32Maximum);
  assert.equal(boundaryParsed[0].message.uptimeMs, uint32Maximum);
  assert.equal(boundaryParsed[0].message.calibrationVersion.length, 32);
  assert.equal(boundaryParsed[1].message.type, "inputs");
  assert.equal(boundaryParsed[1].message.sequence, uint32Maximum);
  assert.equal(boundaryParsed[1].message.uptimeMs, uint32Maximum);
  assert.equal(boundaryParsed[1].message.calibrationVersion.length, 32);

  const sweepValues = [
    0,
    1,
    9,
    10,
    99,
    100,
    999,
    1000,
    9999,
    10000,
    99999,
    100000,
    2147483647,
    2147483648,
    uint32Maximum - 1,
    uint32Maximum,
  ];
  const sweepLines = run(executable, ["--emit-numeric-sweep"])
    .toString("utf8")
    .trimEnd()
    .split(/\r?\n/);
  assert.equal(sweepLines.length, sweepValues.length * 2);
  const sweepParsed = sweepLines.map(parseLine);
  assert.ok(sweepParsed.every((result) => result.ok), "all numeric sweep messages must parse");
  for (let index = 0; index < sweepValues.length; index += 1) {
    const hello = sweepParsed[index * 2].message;
    const inputs = sweepParsed[index * 2 + 1].message;
    const expectedSequence = sweepValues[index];
    const expectedUptime = sweepValues[sweepValues.length - index - 1];
    for (const message of [hello, inputs]) {
      assert.equal(message.sequence, expectedSequence);
      assert.equal(message.uptimeMs, expectedUptime);
      assert.equal(message.calibrationVersion, "sweep-v1");
    }
    assert.equal(hello.type, "hello");
    assert.equal(inputs.type, "inputs");
    assert.equal(inputs.status, "disconnected");
  }

  const parserMessageCount = parsed.length + nominalInputParsed.length + boundaryParsed.length + sweepParsed.length;
  const instrumentation = useSanitizers ? " sanitizers=address,undefined" : "";
  const profile = useStrictProfile ? " profile=optimized-strict" : "";
  console.log(
    `ECO109_HOST_VERIFICATION=PASS compiler=g++17${profile}${instrumentation} unit_tests=11 `
      + `fixture=byte-identical parser=${parserMessageCount}/${parserMessageCount} `
      + `numeric_sweep=${sweepValues.length}`,
  );
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
