#pragma once

// GPIO0/ADC1_CH0 on the connected ESP32-C6 (QFN40 v0.2, 16 MB flash), bench 2026-12-08.
// Wiring reported by the user: 3V3 -> LDR -> ADC node -> 1k resistor -> GND
// (max observed 2.86 V). No 0.1 uF filter capacitor fitted.
// Measured raw (12-bit, 11 dB): covered 36-56, room 107-662, phone flashlight 2544-2886.
// dark=30 keeps an open LDR (node pulled to 0) invalid; bright=4000 keeps strong light valid.
// Linear raw proxy for gameplay bands only; it is not an irradiance measurement.
constexpr ecogrid::firmware::LightProfile LIGHT_PROFILE{true, 30, 4000, "ldr1k-gpio0-20261208"};
