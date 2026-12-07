#include "protocol_v1.hpp"

#include <cinttypes>
#include <cmath>
#include <cstdio>
#include <cstring>

namespace ecogrid::firmware {
namespace {

bool validCalibrationVersion(const char* value) {
  if (value == nullptr) return false;
  std::size_t length = 0;
  while (length <= kMaxCalibrationVersionLength && value[length] != '\0') ++length;
  if (length == 0 || length > kMaxCalibrationVersionLength) return false;

  for (std::size_t index = 0; index < length; ++index) {
    const unsigned char character = static_cast<unsigned char>(value[index]);
    const bool asciiLetter = (character >= 'A' && character <= 'Z')
        || (character >= 'a' && character <= 'z');
    const bool asciiDigit = character >= '0' && character <= '9';
    if (!asciiLetter && !asciiDigit && character != '-' && character != '_' && character != '.') {
      return false;
    }
  }
  return true;
}

bool formattedSuccessfully(char* output, std::size_t capacity, int written) {
  if (written < 0 || static_cast<std::size_t>(written) >= capacity) {
    if (output != nullptr && capacity > 0) output[0] = '\0';
    return false;
  }
  return true;
}

bool validOutput(
    char* output,
    std::size_t capacity,
    const char* calibrationVersion,
    char* stableCalibrationVersion) {
  if (output == nullptr || capacity == 0 || !validCalibrationVersion(calibrationVersion)) {
    if (output != nullptr && capacity > 0) output[0] = '\0';
    return false;
  }

  std::size_t index = 0;
  while (calibrationVersion[index] != '\0') {
    stableCalibrationVersion[index] = calibrationVersion[index];
    ++index;
  }
  stableCalibrationVersion[index] = '\0';
  return true;
}

}  // namespace

const char* lightCalibrationVersion(const LightProfile& profile) {
  if (!profile.configured || !validCalibrationVersion(profile.version)
      || std::strcmp(profile.version, "pending") == 0
      || profile.dark <= 0 || profile.dark >= 4095
      || profile.bright <= 0 || profile.bright >= 4095 || profile.dark == profile.bright)
    return "pending";
  return profile.version;
}

InputStatus lightReading(const LightProfile& profile, int raw, double& value) {
  if (!profile.configured || !validCalibrationVersion(profile.version)
      || std::strcmp(profile.version, "pending") == 0) return InputStatus::Disconnected;
  if (std::strcmp(lightCalibrationVersion(profile), "pending") == 0) return InputStatus::Invalid;
  if (raw <= 0 || raw >= 4095) return InputStatus::Invalid;
  const int low = profile.dark < profile.bright ? profile.dark : profile.bright;
  const int high = profile.dark > profile.bright ? profile.dark : profile.bright;
  if (raw < low || raw > high) return InputStatus::Invalid;
  value = static_cast<double>(raw - profile.dark) / (profile.bright - profile.dark);
  return InputStatus::Valid;
}

bool outputFresh(OutputSession& session, std::uint32_t now) {
  if (session.active && now - session.receivedAt >= kOutputLeaseMs) session.active = false;
  return session.active;
}

bool acceptOutput(OutputSession& session, std::uint32_t sequence,
    std::uint32_t now, const LedCommand& command) {
  if (outputFresh(session, now)
      && (session.sequence == UINT32_MAX || sequence != session.sequence + 1)) return false;
  session.sequence = sequence;
  session.receivedAt = now;
  session.active = command.connection;
  return true;
}

bool encodeHello(
    char* output,
    std::size_t capacity,
    std::uint32_t sequence,
    std::uint32_t uptimeMs,
    const char* calibrationVersion) {
  char stableCalibrationVersion[kMaxCalibrationVersionLength + 1]{};
  if (!validOutput(output, capacity, calibrationVersion, stableCalibrationVersion)) return false;
  const int written = std::snprintf(
      output,
      capacity,
      "{\"type\":\"hello\",\"protocolVersion\":%" PRIu32 ",\"sequence\":%" PRIu32
      ",\"uptimeMs\":%" PRIu32 ","
      "\"calibrationVersion\":\"%s\",\"status\":\"valid\","
      "\"capabilities\":[\"inputs\",\"output\"]}\n",
      kProtocolVersion,
      sequence,
      uptimeMs,
      stableCalibrationVersion);
  return formattedSuccessfully(output, capacity, written);
}

bool encodeDisconnectedInputs(
    char* output,
    std::size_t capacity,
    std::uint32_t sequence,
    std::uint32_t uptimeMs,
    const char* calibrationVersion) {
  char stableCalibrationVersion[kMaxCalibrationVersionLength + 1]{};
  if (!validOutput(output, capacity, calibrationVersion, stableCalibrationVersion)) return false;
  const int written = std::snprintf(
      output,
      capacity,
      "{\"type\":\"inputs\",\"protocolVersion\":%" PRIu32 ",\"sequence\":%" PRIu32
      ",\"uptimeMs\":%" PRIu32 ","
      "\"calibrationVersion\":\"%s\",\"status\":\"disconnected\",\"values\":{"
      "\"lightProxy\":{\"value\":null,\"status\":\"disconnected\"},"
      "\"temperature\":{\"value\":null,\"status\":\"disconnected\"},"
      "\"hydroSetpoint\":{\"value\":null,\"status\":\"disconnected\"},"
      "\"batteryMode\":{\"value\":null,\"status\":\"disconnected\"},"
      "\"loadPriority\":{\"value\":null,\"status\":\"disconnected\"},"
      "\"confirm\":{\"value\":null,\"status\":\"disconnected\"}}}\n",
      kProtocolVersion,
      sequence,
      uptimeMs,
      stableCalibrationVersion);
  return formattedSuccessfully(output, capacity, written);
}

bool encodeInputs(
    char* output,
    std::size_t capacity,
    std::uint32_t sequence,
    std::uint32_t uptimeMs,
    const char* calibrationVersion,
    const InputValues& values) {
  char stableCalibrationVersion[kMaxCalibrationVersionLength + 1]{};
  if (!validOutput(output, capacity, calibrationVersion, stableCalibrationVersion)) return false;
  if (!std::isfinite(values.lightProxy) || !std::isfinite(values.temperature)
      || !std::isfinite(values.hydroSetpoint)) {
    output[0] = '\0';
    return false;
  }

  const char* batteryMode = nullptr;
  switch (values.batteryMode) {
    case InputBatteryMode::Idle: batteryMode = "idle"; break;
    case InputBatteryMode::Charge: batteryMode = "charge"; break;
    case InputBatteryMode::Discharge: batteryMode = "discharge"; break;
    default:
      output[0] = '\0';
      return false;
  }
  const char* loadPriority = nullptr;
  switch (values.loadPriority) {
    case InputLoadPriority::Critical: loadPriority = "critical"; break;
    case InputLoadPriority::Balanced: loadPriority = "balanced"; break;
    case InputLoadPriority::Comfort: loadPriority = "comfort"; break;
    default:
      output[0] = '\0';
      return false;
  }

  const int written = std::snprintf(
      output,
      capacity,
      "{\"type\":\"inputs\",\"protocolVersion\":%" PRIu32 ",\"sequence\":%" PRIu32
      ",\"uptimeMs\":%" PRIu32 ",\"calibrationVersion\":\"%s\",\"status\":\"valid\",\"values\":{"
      "\"lightProxy\":{\"value\":%.17g,\"status\":\"valid\"},"
      "\"temperature\":{\"value\":%.17g,\"status\":\"valid\"},"
      "\"hydroSetpoint\":{\"value\":%.17g,\"status\":\"valid\"},"
      "\"batteryMode\":{\"value\":\"%s\",\"status\":\"valid\"},"
      "\"loadPriority\":{\"value\":\"%s\",\"status\":\"valid\"},"
      "\"confirm\":{\"value\":%s,\"status\":\"valid\"}}}\n",
      kProtocolVersion,
      sequence,
      uptimeMs,
      stableCalibrationVersion,
      values.lightProxy,
      values.temperature,
      values.hydroSetpoint,
      batteryMode,
      loadPriority,
      values.confirm ? "true" : "false");
  return formattedSuccessfully(output, capacity, written);
}

bool encodeStatusInputs(char* output, std::size_t capacity, std::uint32_t sequence,
    std::uint32_t uptimeMs, const char* calibrationVersion,
    const InputValues& values, const InputStatuses& statuses) {
  char version[kMaxCalibrationVersionLength + 1]{};
  if (!validOutput(output, capacity, calibrationVersion, version)) return false;
  const InputStatus states[] = {statuses.lightProxy, statuses.temperature, statuses.hydroSetpoint,
                                statuses.batteryMode, statuses.loadPriority, statuses.confirm};
  const char* labels[6]{};
  const char* overall = "valid";
  for (std::size_t i = 0; i < 6; ++i) {
    switch (states[i]) {
      case InputStatus::Valid: labels[i] = "valid"; break;
      case InputStatus::Invalid: labels[i] = "invalid"; if (overall[0] == 'v') overall = "invalid"; break;
      case InputStatus::Disconnected: labels[i] = "disconnected"; overall = "disconnected"; break;
      default: output[0] = '\0'; return false;
    }
  }
  const double numbers[] = {values.lightProxy, values.temperature, values.hydroSetpoint};
  char tokens[6][40]{};
  for (std::size_t i = 0; i < 3; ++i) {
    if (states[i] == InputStatus::Valid) {
      if (!std::isfinite(numbers[i]) || !formattedSuccessfully(tokens[i], sizeof(tokens[i]),
          std::snprintf(tokens[i], sizeof(tokens[i]), "%.17g", numbers[i]))) {
        output[0] = '\0'; return false;
      }
    } else {
      std::snprintf(tokens[i], sizeof(tokens[i]), "null");
    }
  }
  const char* battery = nullptr;
  switch (values.batteryMode) {
    case InputBatteryMode::Idle: battery = "\"idle\""; break;
    case InputBatteryMode::Charge: battery = "\"charge\""; break;
    case InputBatteryMode::Discharge: battery = "\"discharge\""; break;
    default: if (states[3] == InputStatus::Valid) { output[0] = '\0'; return false; }
  }
  const char* priority = nullptr;
  switch (values.loadPriority) {
    case InputLoadPriority::Critical: priority = "\"critical\""; break;
    case InputLoadPriority::Balanced: priority = "\"balanced\""; break;
    case InputLoadPriority::Comfort: priority = "\"comfort\""; break;
    default: if (states[4] == InputStatus::Valid) { output[0] = '\0'; return false; }
  }
  const int written = std::snprintf(output, capacity,
      "{\"type\":\"inputs\",\"protocolVersion\":%" PRIu32 ",\"sequence\":%" PRIu32
      ",\"uptimeMs\":%" PRIu32 ",\"calibrationVersion\":\"%s\",\"status\":\"%s\",\"values\":{"
      "\"lightProxy\":{\"value\":%s,\"status\":\"%s\"},"
      "\"temperature\":{\"value\":%s,\"status\":\"%s\"},"
      "\"hydroSetpoint\":{\"value\":%s,\"status\":\"%s\"},"
      "\"batteryMode\":{\"value\":%s,\"status\":\"%s\"},"
      "\"loadPriority\":{\"value\":%s,\"status\":\"%s\"},"
      "\"confirm\":{\"value\":%s,\"status\":\"%s\"}}}\n",
      kProtocolVersion, sequence, uptimeMs, version, overall,
      tokens[0], labels[0], tokens[1], labels[1], tokens[2], labels[2],
      states[3] == InputStatus::Valid ? battery : "null", labels[3],
      states[4] == InputStatus::Valid ? priority : "null", labels[4],
      states[5] == InputStatus::Valid ? (values.confirm ? "true" : "false") : "null", labels[5]);
  return formattedSuccessfully(output, capacity, written);
}

}  // namespace ecogrid::firmware
