// Provisional code-only adapter. Reported IDE settings: ESP32C6 Dev Module,
// 115200 baud, USB CDC On Boot enabled for native USB Serial/JTAG.
// Carrier and wiring are not verified.
// Cycling mappings and the confirmation pulse are provisional. Runtime checks
// do not replace electrical, sensor, or calibration bench gates.
#include "../../protocol_v1.hpp"
#include "light_config.hpp"
#include "output_control.hpp"

using namespace ecogrid::firmware;
constexpr int PIN_LIGHT = 0, PIN_POT = 1, PIN_DS = 2;
constexpr int BTN_BAT = 11, BTN_GRID = 10, BTN_SUPPLY = 22;
constexpr int LED_CONNECTION = 7, LED_INPUTS = 3, LED_SUPPLY = 18, LED_ALERT = 20;
constexpr unsigned long TEMP_MS = 750, TELEMETRY_MS = 80, DEBOUNCE_MS = 45;
struct Button { int pin; bool stable; bool last; unsigned long changed; };
Button batteryButton{BTN_BAT, HIGH, HIGH, 0};
Button gridButton{BTN_GRID, HIGH, HIGH, 0};
Button supplyButton{BTN_SUPPLY, HIGH, HIGH, 0};
InputBatteryMode battery = InputBatteryMode::Idle;
InputLoadPriority priority = InputLoadPriority::Critical;
InputStatus temperatureStatus = InputStatus::Disconnected;
double temperature = 0;
unsigned long conversionAt = 0, telemetryAt = 0;
bool converting = false, confirmPending = false;
std::uint32_t sequence = 0;
bool sequenceAvailable = true;

bool resetBus() {
  digitalWrite(PIN_DS, LOW);
  delayMicroseconds(480);
  noInterrupts();
  digitalWrite(PIN_DS, HIGH);
  delayMicroseconds(70);
  const bool present = digitalRead(PIN_DS) == LOW;
  interrupts();
  delayMicroseconds(410);
  return present;
}

void writeBit(bool bit) {
  noInterrupts();
  digitalWrite(PIN_DS, LOW);
  delayMicroseconds(bit ? 3 : 60);
  digitalWrite(PIN_DS, HIGH);
  interrupts();
  delayMicroseconds(bit ? 62 : 5);
}

bool readBit() {
  noInterrupts();
  digitalWrite(PIN_DS, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_DS, HIGH);
  delayMicroseconds(10);
  const bool bit = digitalRead(PIN_DS) == HIGH;
  interrupts();
  delayMicroseconds(53);
  return bit;
}

void writeByte(uint8_t value) {
  for (unsigned i = 0; i < 8; ++i) writeBit((value >> i) & 1U);
}

uint8_t readByte() {
  uint8_t value = 0;
  for (unsigned i = 0; i < 8; ++i) if (readBit()) value |= 1U << i;
  return value;
}

uint8_t crc8(const uint8_t* data, unsigned length) {
  uint8_t crc = 0;
  while (length--) {
    uint8_t byte = *data++;
    for (unsigned i = 0; i < 8; ++i) {
      const bool mix = (crc ^ byte) & 1U;
      crc >>= 1;
      if (mix) crc ^= 0x8c;
      byte >>= 1;
    }
  }
  return crc;
}

bool startConversion() {
  if (!resetBus()) return false;
  writeByte(0xcc);
  writeByte(0x44);
  return true;
}

InputStatus readTemperature() {
  if (!resetBus()) return InputStatus::Disconnected;
  writeByte(0xcc);
  writeByte(0xbe);
  uint8_t data[9];
  for (auto& byte : data) byte = readByte();
  if (crc8(data, 8) != data[8]) return InputStatus::Invalid;
  const int16_t raw = static_cast<int16_t>((static_cast<uint16_t>(data[1]) << 8) | data[0]);
  const double current = raw * 0.0625;
  if (current <= -40.0 || current >= 125.0) return InputStatus::Invalid;
  temperature = current;
  return InputStatus::Valid;
}

bool pressed(Button& button, unsigned long now) {
  const bool reading = digitalRead(button.pin);
  if (reading != button.last) button.changed = now;
  button.last = reading;
  if (reading != button.stable && now - button.changed > DEBOUNCE_MS) {
    button.stable = reading;
    return reading == LOW;
  }
  return false;
}

void setup() {
  Serial.begin(115200);
  pinMode(BTN_BAT, INPUT_PULLUP);
  pinMode(BTN_GRID, INPUT_PULLUP);
  pinMode(BTN_SUPPLY, INPUT_PULLUP);
  for (int led : {LED_CONNECTION, LED_INPUTS, LED_SUPPLY, LED_ALERT}) {
    digitalWrite(led, LOW);
    pinMode(led, OUTPUT);
  }
  output_control::safe();
  analogReadResolution(12);
  analogSetPinAttenuation(PIN_LIGHT, ADC_11db);
  analogSetPinAttenuation(PIN_POT, ADC_11db);
  pinMode(PIN_DS, OUTPUT_OPEN_DRAIN);
  digitalWrite(PIN_DS, HIGH);
  converting = startConversion();
  conversionAt = millis();
  char line[256];
  if (encodeHello(line, sizeof(line), sequence, millis(), lightCalibrationVersion(LIGHT_PROFILE))) {
    Serial.print(line);
    ++sequence;
  } else {
    sequenceAvailable = false;
  }
}

void loop() {
  const unsigned long now = millis();
  output_control::poll(static_cast<std::uint32_t>(now));
  if (now - conversionAt >= TEMP_MS) {
    temperatureStatus = converting ? readTemperature() : InputStatus::Disconnected;
    converting = startConversion();
    if (!converting) temperatureStatus = InputStatus::Disconnected;
    conversionAt = now;
  }
  if (pressed(batteryButton, now)) {
    switch (battery) {
      case InputBatteryMode::Idle: battery = InputBatteryMode::Charge; break;
      case InputBatteryMode::Charge: battery = InputBatteryMode::Discharge; break;
      case InputBatteryMode::Discharge: battery = InputBatteryMode::Idle; break;
    }
  }
  if (pressed(gridButton, now)) {
    switch (priority) {
      case InputLoadPriority::Critical: priority = InputLoadPriority::Balanced; break;
      case InputLoadPriority::Balanced: priority = InputLoadPriority::Comfort; break;
      case InputLoadPriority::Comfort: priority = InputLoadPriority::Critical; break;
    }
  }
  if (pressed(supplyButton, now)) confirmPending = true;
  if (sequenceAvailable && (confirmPending || now - telemetryAt >= TELEMETRY_MS)) {
    telemetryAt = now;
    const int adc = analogRead(PIN_POT);
    const bool adcValid = adc > 0 && adc < 4095;
    double light = 0;
    const InputStatus lightStatus = lightReading(LIGHT_PROFILE, analogRead(PIN_LIGHT), light);
    const InputValues values{light, temperature, adcValid ? adc / 4095.0 : 0,
                             battery, priority, confirmPending};
    const InputStatuses statuses{lightStatus, temperatureStatus,
        adcValid ? InputStatus::Valid : InputStatus::Invalid,
        InputStatus::Valid, InputStatus::Valid, InputStatus::Valid};
    char line[1024];
    if (encodeStatusInputs(line, sizeof(line), sequence, now, lightCalibrationVersion(LIGHT_PROFILE), values, statuses)) {
      Serial.print(line);
      confirmPending = false;
      if (sequence == UINT32_MAX) sequenceAvailable = false;
      else ++sequence;
    } else {
      sequenceAvailable = false;
    }
  }
}
