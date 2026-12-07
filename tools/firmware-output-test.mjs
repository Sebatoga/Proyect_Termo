import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataDirectory = process.env.ARDUINO_DIRECTORIES_DATA
  ?? join(root, "node_modules/.cache/ecogrid-arduino/data");
const internalDirectory = join(dataDirectory, "internal");
const libraryDirectory = readdirSync(internalDirectory)
  .find((name) => name.startsWith("ArduinoJson_7.4.2_"));
if (libraryDirectory === undefined) {
  throw new Error(`ArduinoJson 7.4.2 is missing from ${internalDirectory}; compile the sketch project first.`);
}
const includeDirectory = join(internalDirectory, libraryDirectory, "ArduinoJson", "src");
if (!existsSync(join(includeDirectory, "ArduinoJson.h"))) {
  throw new Error(`ArduinoJson headers are missing from ${includeDirectory}.`);
}

const temporaryDirectory = mkdtempSync(join(tmpdir(), "ecogrid-output-parser-"));
const executable = join(temporaryDirectory, "output-control-test");
const scenarios = [
  "valid", "crlf", "partial-chunks", "multiple-frames", "malformed-recovery", "invalid-status",
  "unsafe-combination", "supply-alert", "unknown-led", "unknown-top-level", "single-quotes", "comments",
  "trailing-commas", "replay", "lease", "overlong",
];

function run(command, arguments_) {
  const result = spawnSync(command, arguments_, { cwd: root, encoding: "utf8" });
  if (result.error) throw new Error(`Could not run ${command}: ${result.error.message}`);
  return result;
}

try {
  const compile = run("g++", [
    "-std=c++17", "-Wall", "-Wextra", "-Werror", "-pedantic",
    "-Ifirmware/esp32-c6/arduino/host_test", `-I${includeDirectory}`,
    "firmware/esp32-c6/protocol_v1.cpp",
    "firmware/esp32-c6/arduino/host_test/output_control_test.cpp",
    "-o", executable,
  ]);
  assert.equal(compile.status, 0, compile.stderr);
  for (const scenario of scenarios) {
    const result = run(executable, [scenario]);
    assert.equal(result.status, 0, `${scenario}: ${result.stderr}`);
  }
  const fixture = readFileSync(join(root, "tools/device-simulator/fixtures/v1-host-output-nominal.jsonl"), "utf8");
  const fixtureResult = spawnSync(executable, ["fixture"], {
    cwd: root,
    input: fixture,
    encoding: "utf8",
  });
  assert.equal(fixtureResult.error, undefined);
  assert.equal(fixtureResult.status, 0, `nominal output fixture: ${fixtureResult.stderr}`);
  console.log(`ECO109_OUTPUT_PARSER=PASS scenarios=${scenarios.length + 1} ArduinoJson=7.4.2 fixture=accepted`);
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
