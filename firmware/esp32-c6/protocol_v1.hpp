#pragma once

#include <cstddef>
#include <cstdint>

namespace ecogrid::firmware {

inline constexpr std::uint32_t kProtocolVersion = 1;
inline constexpr std::size_t kMaxCalibrationVersionLength = 32;

enum class InputBatteryMode : std::uint8_t { Idle, Charge, Discharge };
enum class InputLoadPriority : std::uint8_t { Critical, Balanced, Comfort };

struct InputValues {
  double lightProxy;
  double temperature;
  double hydroSetpoint;
  InputBatteryMode batteryMode;
  InputLoadPriority loadPriority;
  bool confirm;
};

enum class InputStatus : std::uint8_t { Valid, Invalid, Disconnected };
struct InputStatuses {
  InputStatus lightProxy, temperature, hydroSetpoint, batteryMode, loadPriority, confirm;
};

struct LightProfile { bool configured; int dark; int bright; const char* version; };
InputStatus lightReading(const LightProfile& profile, int raw, double& value);
const char* lightCalibrationVersion(const LightProfile& profile);

struct LedCommand { bool connection, inputAlert, supply, reserveAlert; };
struct OutputSession { bool active = false; std::uint32_t sequence = 0, receivedAt = 0; };
inline constexpr std::uint32_t kOutputLeaseMs = 3000;
bool outputFresh(OutputSession& session, std::uint32_t now);
bool acceptOutput(OutputSession& session, std::uint32_t sequence,
    std::uint32_t now, const LedCommand& command);

bool encodeStatusInputs(char* output, std::size_t capacity, std::uint32_t sequence,
    std::uint32_t uptimeMs, const char* calibrationVersion,
    const InputValues& values, const InputStatuses& statuses);

bool encodeHello(
    char* output,
    std::size_t capacity,
    std::uint32_t sequence,
    std::uint32_t uptimeMs,
    const char* calibrationVersion);

bool encodeDisconnectedInputs(
    char* output,
    std::size_t capacity,
    std::uint32_t sequence,
    std::uint32_t uptimeMs,
    const char* calibrationVersion);

// Serializes transport-safe values; units, calibration, and gameplay ranges are caller policy.
bool encodeInputs(
    char* output,
    std::size_t capacity,
    std::uint32_t sequence,
    std::uint32_t uptimeMs,
    const char* calibrationVersion,
    const InputValues& values);

}  // namespace ecogrid::firmware
