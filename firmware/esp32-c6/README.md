# ESP32-C6 firmware protocol core

This directory contains a host-testable C++17 boundary for the provisional
EcoGrid JSON Lines v1 protocol. It does not assign GPIO pins or configure USB,
UART, ADC, OneWire, LEDs, buttons, timing, or calibration.

The current host-testable core emits:

- `hello` with the existing protocol capabilities;
- an explicit `disconnected` input snapshot that clears all six values;
- a caller-supplied valid `inputs` snapshot with finite numeric fields and closed
  battery/priority enums. The encoder does not assign units, ranges, calibration,
  sensor readings, or transport; those remain application/board policy.

All encoders write into caller-owned fixed buffers, append one newline, reject
unsafe calibration identifiers, and fail closed on insufficient capacity.

## Host verification

From the repository root:

```bash
npm run test:firmware
npm run test:firmware:output
npm run test:firmware:sanitized
npm run test:firmware-runner
npm run build:firmware:arduino
```

From another working directory, use `npm --prefix /path/to/Proyect_Termo run
test:firmware`.

`test:firmware` compiles in a fresh OS temporary directory, runs the C++ behavior checks,
compares disconnected and nominal `inputs` JSON Lines byte-for-byte with checked-in
fixtures, and validates nominal, disconnected, boundary and sweep messages with the
canonical Node parser.
It also checks a deterministic sweep across decimal-width transitions and the
signed/unsigned 32-bit boundary, and verifies that unsupported executable
arguments fail with a usage error.
It removes only the temporary directory it created. It requires a host `g++`
C++17 compiler; this is not an ESP32-C6/Arduino build or a hardware test.

`test:firmware-runner` checks temporary-directory cleanup after success, when
`g++` is unavailable, and (on POSIX) when a compiler exits unsuccessfully.

`test:firmware:sanitized` runs the same host checks with AddressSanitizer and
UndefinedBehaviorSanitizer. It is optional because some host toolchains do not
ship those runtimes; passing it still says nothing about the ESP32-C6 target or
electrical safety.

## ESP32-C6 target build

`idf_test/` is a generic ESP-IDF test application for the ESP32-C6 SoC. It
compiles the same encoder and host assertions with the ESP32-C6 toolchain; its
`app_main` runs those assertions if the image is later booted; an assertion
failure invokes the ESP-IDF panic path. The test configuration disables both
console outputs and configures no board pins, USB, UART, sensors, or transport.
It does not flash a device.

Install the official ESP-IDF v5.4.3 toolchain for `esp32c6` using the
[Espressif Linux setup guide](https://docs.espressif.com/projects/esp-idf/en/v5.4.3/esp32c6/get-started/linux-macos-setup.html):

```bash
mkdir -p "$HOME/esp"
git clone --branch v5.4.3 --recursive https://github.com/espressif/esp-idf.git "$HOME/esp/esp-idf"
cd "$HOME/esp/esp-idf"
./install.sh esp32c6
. ./export.sh
```

Then, from the repository root, run:

```bash
npm run test:firmware:esp32c6
```

This builds the ESP-IDF bootloader and test application only. A successful
compile does not verify runtime behavior on a board, carrier compatibility,
electrical safety, USB, or sensor acquisition.

The underlying commands remain available for diagnosis:

```bash
  g++ -std=c++17 -Wall -Wextra -Werror -pedantic \
  firmware/esp32-c6/protocol_v1.cpp \
  firmware/esp32-c6/protocol_v1_test.cpp \
  firmware/esp32-c6/protocol_v1_inputs_test.cpp \
  firmware/esp32-c6/protocol_v1_host_runner.cpp \
  -o /tmp/ecogrid-protocol-v1-test
/tmp/ecogrid-protocol-v1-test
/tmp/ecogrid-protocol-v1-test --emit-disconnected \
  | diff - tools/device-simulator/fixtures/v1-device-disconnected.jsonl
/tmp/ecogrid-protocol-v1-test --emit-nominal-inputs \
  | diff - tools/device-simulator/fixtures/v1-device-nominal-inputs.jsonl
```

Physical integration remains blocked until the exact board pinout, USB mode,
serial path, and electrical schematic are verified. A successful generic Arduino
build is source/toolchain evidence only; runtime-checked readings do not imply
that individual bench gates have passed.

## Provisional Arduino code-only adapter

`arduino/ecogrid_c6/` adapts the supplied sketch without establishing a reviewed
pinout or passing any bench gate. The supplied IDE settings used USB CDC On Boot
Disabled, which routes `Serial` to UART0 on the generic ESP32-C6 target. For a
native USB Serial/JTAG connection, `sketch.yaml` now enables USB CDC On Boot so
`Serial` can use that port for JSON Lines in both directions. This does not prove
which connector or carrier is attached. The profile pins FQBN
`esp32:esp32:esp32c6:FlashMode=dio,CDCOnBoot=cdc`, ESP32 Arduino core 3.3.4
and ArduinoJson 7.4.2. The sketch and browser transport both use 115200 baud.
Run `npm run build:firmware:arduino` from the repository root to compile without
uploading; this target build does not prove the `V1711` carrier, USB, GPIO,
sensor, calibration or LED behavior. The host output-parser test uses the same
pinned ArduinoJson headers and must run after the sketch profile has installed
its dependencies.

Do not flash this sketch on the basis of USB enumeration or a successful build:
`setup()` immediately configures GPIOs for buttons, LEDs, ADC and the temperature
bus. First identify the actual board and connector against applicable schematics,
inspect the wiring unpowered, verify voltage/current limits and obtain serial
access for the operator. The first supervised bench run then records the board,
port, firmware profile, observed `hello`/`inputs` frames and LED behavior. Until
those gates pass, serial traffic and physical gameplay remain unverified.

GPIO0 / ADC1_CH0 is a software candidate only. It is J1 pin 8 only if the
carrier matches the official MuseLab nanoESP32-C6 v1.0 schematic; the reported
V1711 is not authenticated. Future wiring uses the existing 5 mm photoresistor:
3V3 -> LDR -> ADC node -> 10 kOhm -> GND. A 0.1 uF capacitor from ADC node to
GND is recommended as a filter but is not in the reported inventory. Do not
energize before independent electrical and carrier review.

Both ADCs use 12-bit readings and `ADC_11db`; saturated endpoints are invalid.
Bench 2026-12-08 (ECO109-27): the fitted divisor uses 1 kOhm instead of 10 kOhm
(user-reported 3V3 -> LDR -> GPIO0 -> 1 kOhm -> GND). `light_config.hpp` now
carries measured endpoints `{true, 30, 4000, "ldr1k-gpio0-20261208"}`: covered
36-56 raw, room 107-662, phone flashlight 2544-2886. Without a configured
profile, `lightProxy` is disconnected and the physical host must reject gameplay.
After measured non-saturated dark and bright endpoints and a version are
configured, the provisional dimensionless proxy maps endpoints to 0 and 1,
rejecting outside values rather than clamping. It is not irradiance. Other
fields may contain runtime-checked readings, not bench validation. The pot ADC
is a dimensionless setpoint fraction, not measured flow.
Battery mode cycles idle/charge/discharge, grid cycles critical/balanced/comfort,
and supply sends a one-snapshot confirm pulse. These mappings are provisional.
The separate host output sequence accepts the first valid sequence, then exactly
the next uint32 value without wrap. Timeout (3000 ms), explicit `connection=off`,
or device restart resets the session; the host plans complete idempotent
heartbeats every 1000 ms. Replayed, malformed, oversized, wrong-type, wrong-version,
or invalid-status commands immediately set connection and supply off and input
and reserve alert on; the same safe state applies after lease expiry. An invalid
command does not reset the sequence session. The bounded JSONL receiver accepts
`on|off` for connection, supply and reserveAlert, and `ok|alert` for inputStatus.
These are provisional software semantics, not a playable-device indication.
LED polarity and safe wiring require independent review.
