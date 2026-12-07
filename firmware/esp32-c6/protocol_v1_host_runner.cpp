#include "protocol_v1.hpp"

#include <array>
#include <cstdint>
#include <iostream>
#include <limits>
#include <string>

void runInputEncoderTests();
void runProtocolCoreTests();

int main(int argumentCount, char** arguments) {
  if (argumentCount == 2 && std::string(arguments[1]) == "--emit-partial") {
    using namespace ecogrid::firmware;
    char hello[256]{};
    char inputs[1024]{};
    const InputValues values{0, 24.5, 0.25, InputBatteryMode::Charge, InputLoadPriority::Balanced, true};
    const InputStatuses statuses{InputStatus::Disconnected, InputStatus::Valid, InputStatus::Valid,
                                 InputStatus::Valid, InputStatus::Valid, InputStatus::Valid};
    if (!encodeHello(hello, sizeof(hello), 0, 0, "pending")
        || !encodeStatusInputs(inputs, sizeof(inputs), 1, 100, "pending", values, statuses)) return 1;
    std::cout << hello << inputs;
    return 0;
  }
  if (argumentCount == 2 && std::string(arguments[1]) == "--emit-disconnected") {
    char hello[256]{};
    char inputs[768]{};
    if (!ecogrid::firmware::encodeHello(hello, sizeof(hello), 0, 0, "sim-v1")
        || !ecogrid::firmware::encodeDisconnectedInputs(inputs, sizeof(inputs), 1, 100, "sim-v1")) {
      return 1;
    }
    std::cout << hello << inputs;
    return 0;
  }
  if (argumentCount == 2 && std::string(arguments[1]) == "--emit-nominal-inputs") {
    char hello[256]{};
    char inputs[1024]{};
    const ecogrid::firmware::InputValues values{
        0.5, 24.5, 0.25,
        ecogrid::firmware::InputBatteryMode::Idle,
        ecogrid::firmware::InputLoadPriority::Balanced,
        true};
    if (!ecogrid::firmware::encodeHello(hello, sizeof(hello), 0, 0, "sim-v1")
        || !ecogrid::firmware::encodeInputs(inputs, sizeof(inputs), 1, 100, "sim-v1", values)) {
      return 1;
    }
    std::cout << hello << inputs;
    return 0;
  }
  if (argumentCount == 2 && std::string(arguments[1]) == "--emit-boundary") {
    char hello[256]{};
    char inputs[768]{};
    const auto maximum = std::numeric_limits<std::uint32_t>::max();
    const std::string calibrationVersion(ecogrid::firmware::kMaxCalibrationVersionLength, 'v');
    if (!ecogrid::firmware::encodeHello(
            hello, sizeof(hello), maximum, maximum, calibrationVersion.c_str())
        || !ecogrid::firmware::encodeDisconnectedInputs(
            inputs, sizeof(inputs), maximum, maximum, calibrationVersion.c_str())) {
      return 1;
    }
    std::cout << hello << inputs;
    return 0;
  }
  if (argumentCount == 2 && std::string(arguments[1]) == "--emit-numeric-sweep") {
    constexpr std::array<std::uint32_t, 16> values = {
        0, 1, 9, 10, 99, 100, 999, 1000,
        9999, 10000, 99999, 100000, 2147483647, 2147483648,
        std::numeric_limits<std::uint32_t>::max() - 1,
        std::numeric_limits<std::uint32_t>::max(),
    };
    for (std::size_t index = 0; index < values.size(); ++index) {
      char hello[256]{};
      char inputs[768]{};
      const auto sequence = values[index];
      const auto uptime = values[values.size() - index - 1];
      if (!ecogrid::firmware::encodeHello(hello, sizeof(hello), sequence, uptime, "sweep-v1")
          || !ecogrid::firmware::encodeDisconnectedInputs(inputs, sizeof(inputs), sequence, uptime, "sweep-v1")) {
        return 1;
      }
      std::cout << hello << inputs;
    }
    return 0;
  }
  if (argumentCount != 1) {
    std::cerr << "Usage: protocol-test "
                 "[--emit-disconnected|--emit-nominal-inputs|--emit-partial|--emit-boundary|--emit-numeric-sweep]\n";
    return 2;
  }

  runProtocolCoreTests();
  runInputEncoderTests();
  std::cout << "ECO109_PROTOCOL_TESTS=PASS tests=11\n";
}
