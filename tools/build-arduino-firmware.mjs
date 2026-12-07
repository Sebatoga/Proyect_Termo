import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const directories = join(root, "node_modules/.cache/ecogrid-arduino");
const result = spawnSync("arduino-cli", [
  "compile",
  "--profile",
  "ecogrid_c6",
  "firmware/esp32-c6/arduino/ecogrid_c6",
  "--warnings",
  "all",
], {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    ARDUINO_DIRECTORIES_DATA: join(directories, "data"),
    ARDUINO_DIRECTORIES_DOWNLOADS: join(directories, "downloads"),
    ARDUINO_DIRECTORIES_USER: join(directories, "user"),
  },
});

if (result.error) {
  console.error(`Could not run arduino-cli: ${result.error.message}`);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
