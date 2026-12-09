#pragma once

// GPIO0/ADC1_CH0 on the connected ESP32-C6 (QFN40 v0.2, 16 MB flash).
// Wiring checked on the bench 2026-12-09: 3V3 -> LDR -> ADC node -> 10k resistor -> GND
// (the 2026-12-08 report of 1k was wrong). No 0.1 uF filter capacitor fitted.
// Measured raw (12-bit, 11 dB): covered in a dark room 0-29, dark room ~68, lit room
// 107-662, phone flashlight 2158-2886 (distance dependent).
// dark=1 keeps an open LDR (node pulled to 0) invalid; bright=4000 keeps strong light valid.
// Linear raw proxy for gameplay bands only; it is not an irradiance measurement.
constexpr ecogrid::firmware::LightProfile LIGHT_PROFILE{true, 1, 4000, "ldr10k-gpio0-20261209"};
