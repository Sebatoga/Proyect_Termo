#include "protocol_v1.hpp"

#include <array>
#include <cassert>
#include <cmath>
#include <cstddef>
#include <limits>
#include <string>

namespace {

void encodesValidInputsExactly() {
  char output[1024]{};
  const ecogrid::firmware::InputValues values{
      0.5, 24.5, 0.25,
      ecogrid::firmware::InputBatteryMode::Idle,
      ecogrid::firmware::InputLoadPriority::Balanced,
      true};
  assert(ecogrid::firmware::encodeInputs(output, sizeof(output), 1, 100, "sim-v1", values));
  assert(std::string(output) ==
         "{\"type\":\"inputs\",\"protocolVersion\":1,\"sequence\":1,\"uptimeMs\":100,"
         "\"calibrationVersion\":\"sim-v1\",\"status\":\"valid\",\"values\":{"
         "\"lightProxy\":{\"value\":0.5,\"status\":\"valid\"},"
         "\"temperature\":{\"value\":24.5,\"status\":\"valid\"},"
         "\"hydroSetpoint\":{\"value\":0.25,\"status\":\"valid\"},"
         "\"batteryMode\":{\"value\":\"idle\",\"status\":\"valid\"},"
         "\"loadPriority\":{\"value\":\"balanced\",\"status\":\"valid\"},"
         "\"confirm\":{\"value\":true,\"status\":\"valid\"}}}\n");
}

void encodesEveryProtocolEnumTag() {
  struct BatteryModeCase {
    ecogrid::firmware::InputBatteryMode value;
    const char* label;
  };
  struct LoadPriorityCase {
    ecogrid::firmware::InputLoadPriority value;
    const char* label;
  };
  constexpr std::array<BatteryModeCase, 3> batteryModes = {{
      {ecogrid::firmware::InputBatteryMode::Idle, "idle"},
      {ecogrid::firmware::InputBatteryMode::Charge, "charge"},
      {ecogrid::firmware::InputBatteryMode::Discharge, "discharge"},
  }};
  constexpr std::array<LoadPriorityCase, 3> loadPriorities = {{
      {ecogrid::firmware::InputLoadPriority::Critical, "critical"},
      {ecogrid::firmware::InputLoadPriority::Balanced, "balanced"},
      {ecogrid::firmware::InputLoadPriority::Comfort, "comfort"},
  }};
  char output[1024]{};
  for (const auto batteryMode : batteryModes) {
    for (const auto loadPriority : loadPriorities) {
      const ecogrid::firmware::InputValues values{
          0.5, 24.5, 0.25, batteryMode.value, loadPriority.value, false};
      assert(ecogrid::firmware::encodeInputs(output, sizeof(output), 1, 100, "sim-v1", values));
      assert(std::string(output).find(
          "\"batteryMode\":{\"value\":\"" + std::string(batteryMode.label) + "\",\"status\":\"valid\"}")
          != std::string::npos);
      assert(std::string(output).find(
          "\"loadPriority\":{\"value\":\"" + std::string(loadPriority.label) + "\",\"status\":\"valid\"}")
          != std::string::npos);
    }
  }
}

void rejectsNonFiniteValuesAndUnknownTags() {
  char output[1024] = "unchanged";
  ecogrid::firmware::InputValues values{
      0.5, 24.5, 0.25,
      ecogrid::firmware::InputBatteryMode::Idle,
      ecogrid::firmware::InputLoadPriority::Balanced,
      true};

  values.lightProxy = std::numeric_limits<double>::quiet_NaN();
  assert(!ecogrid::firmware::encodeInputs(output, sizeof(output), 1, 100, "sim-v1", values));
  assert(output[0] == '\0');

  values.lightProxy = 0.5;
  values.temperature = std::numeric_limits<double>::infinity();
  assert(!ecogrid::firmware::encodeInputs(output, sizeof(output), 1, 100, "sim-v1", values));
  assert(output[0] == '\0');

  values.temperature = 24.5;
  values.batteryMode = static_cast<ecogrid::firmware::InputBatteryMode>(255);
  assert(!ecogrid::firmware::encodeInputs(output, sizeof(output), 1, 100, "sim-v1", values));
  assert(output[0] == '\0');

  values.batteryMode = ecogrid::firmware::InputBatteryMode::Idle;
  values.loadPriority = static_cast<ecogrid::firmware::InputLoadPriority>(255);
  assert(!ecogrid::firmware::encodeInputs(output, sizeof(output), 1, 100, "sim-v1", values));
  assert(output[0] == '\0');
}

void failsClosedWhenTheInputsBufferIsTooSmall() {
  struct GuardedBuffer {
    char before;
    char output[32];
    char after;
  };
  static_assert(offsetof(GuardedBuffer, output) == 1);
  static_assert(offsetof(GuardedBuffer, after) == offsetof(GuardedBuffer, output) + 32);

  GuardedBuffer guarded{0x5A, "unchanged", 0x5A};
  const ecogrid::firmware::InputValues values{
      0.5, 24.5, 0.25,
      ecogrid::firmware::InputBatteryMode::Idle,
      ecogrid::firmware::InputLoadPriority::Balanced,
      true};
  assert(!ecogrid::firmware::encodeInputs(
      guarded.output, sizeof(guarded.output), 1, 100, "sim-v1", values));
  assert(guarded.output[0] == '\0');
  assert(guarded.before == 0x5A);
  assert(guarded.after == 0x5A);
}

void encodesFieldStatusesAndRejectsInvalidInputs() {
  using namespace ecogrid::firmware;
  char output[1024]{}, legacy[1024]{};
  InputValues values{0.5, 24.5, 0.25, InputBatteryMode::Idle, InputLoadPriority::Balanced, true};
  InputStatuses statuses{InputStatus::Valid, InputStatus::Valid, InputStatus::Valid,
                         InputStatus::Valid, InputStatus::Valid, InputStatus::Valid};
  assert(encodeStatusInputs(output, sizeof(output), 1, 100, "sim-v1", values, statuses));
  assert(encodeInputs(legacy, sizeof(legacy), 1, 100, "sim-v1", values));
  assert(std::string(output) == legacy);
  statuses = {InputStatus::Disconnected, InputStatus::Disconnected, InputStatus::Disconnected,
              InputStatus::Disconnected, InputStatus::Disconnected, InputStatus::Disconnected};
  assert(encodeStatusInputs(output, sizeof(output), 1, 100, "sim-v1", values, statuses));
  assert(encodeDisconnectedInputs(legacy, sizeof(legacy), 1, 100, "sim-v1"));
  assert(std::string(output) == legacy);
  statuses.temperature = InputStatus::Invalid;
  assert(encodeStatusInputs(output, sizeof(output), 1, 100, "sim-v1", values, statuses));
  assert(std::string(output).find("\"temperature\":{\"value\":null,\"status\":\"invalid\"}") != std::string::npos);
  statuses.lightProxy = InputStatus::Valid;
  values.lightProxy = std::numeric_limits<double>::infinity();
  assert(!encodeStatusInputs(output, sizeof(output), 1, 100, "sim-v1", values, statuses));
  assert(output[0] == '\0');
  statuses.lightProxy = static_cast<InputStatus>(255);
  assert(!encodeStatusInputs(output, sizeof(output), 1, 100, "sim-v1", values, statuses));
  assert(output[0] == '\0');
  statuses.lightProxy = InputStatus::Disconnected;
  assert(!encodeStatusInputs(output, 16, 1, 100, "sim-v1", values, statuses));
  assert(output[0] == '\0');
}

void checksLightCalibration() {
  using namespace ecogrid::firmware;
  double value = -1;
  const LightProfile pending{false, 0, 0, "pending"};
  assert(lightReading(pending, 100, value) == InputStatus::Disconnected);
  const LightProfile profile{true, 100, 1100, "ldr-v1"};
  assert(lightReading(profile, 100, value) == InputStatus::Valid && value == 0);
  assert(lightReading(profile, 600, value) == InputStatus::Valid && value == 0.5);
  assert(lightReading(profile, 1100, value) == InputStatus::Valid && value == 1);
  assert(lightReading(profile, 99, value) == InputStatus::Invalid);
  assert(lightReading(profile, 1101, value) == InputStatus::Invalid);
  assert(lightReading(profile, 0, value) == InputStatus::Invalid);
  assert(lightReading(profile, 4095, value) == InputStatus::Invalid);
  assert(lightReading(LightProfile{true, 100, 100, "ldr-v1"}, 100, value) == InputStatus::Invalid);
  assert(lightReading(LightProfile{true, 100, 1100, "pending"}, 600, value) == InputStatus::Disconnected);
}

void checksOutputSession() {
  using namespace ecogrid::firmware;
  OutputSession session{};
  const LedCommand on{true, false, true, false};
  assert(acceptOutput(session, 2, 100, on));
  assert(!acceptOutput(session, 2, 101, on));
  assert(acceptOutput(session, 3, 102, on));
  assert(!acceptOutput(session, 5, 103, on));
  assert(outputFresh(session, 3101));
  assert(!outputFresh(session, 3102));
  assert(acceptOutput(session, 0, 3102, on));
  const LedCommand off{false, true, false, true};
  assert(acceptOutput(session, 1, 3103, off));
  assert(acceptOutput(session, 0, 3104, on));
  OutputSession wrap{};
  assert(acceptOutput(wrap, UINT32_MAX, 0, on));
  assert(!acceptOutput(wrap, 0, 1, on));
}

}

void runInputEncoderTests() {
  encodesValidInputsExactly();
  encodesEveryProtocolEnumTag();
  rejectsNonFiniteValuesAndUnknownTags();
  failsClosedWhenTheInputsBufferIsTooSmall();
  encodesFieldStatusesAndRejectsInvalidInputs();
  checksLightCalibration();
  checksOutputSession();
}
