#pragma once

// Candidate GPIO0/ADC1_CH0: J1 pin 8 only on a carrier matching the official
// MuseLab nanoESP32-C6 v1.0 schematic; V1711 is not authenticated.
// Future wiring: 3V3 -> 5 mm LDR -> ADC node -> 10k resistor -> GND.
// Recommend 0.1 uF from ADC node to GND; it is not in reported inventory.
// Set measured, non-saturated dark/bright endpoints and a version before enabling.
constexpr ecogrid::firmware::LightProfile LIGHT_PROFILE{false, 0, 0, "pending"};
