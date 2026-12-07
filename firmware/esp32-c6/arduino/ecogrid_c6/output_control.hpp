#pragma once

#include <Arduino.h>
#include <ArduinoJson.h>
#include <cstring>
#include "../../protocol_v1.hpp"

namespace output_control {
using namespace ecogrid::firmware;
constexpr int connectionPin = 7, inputPin = 3, supplyPin = 18, alertPin = 20;
constexpr std::size_t capacity = 512;
char line[capacity];
std::size_t length = 0;
bool discarding = false, leased = false;
std::uint32_t receivedAt = 0;
OutputSession session{};

void apply(const LedCommand& leds) {
  digitalWrite(connectionPin, leds.connection ? HIGH : LOW);
  digitalWrite(inputPin, leds.inputAlert ? HIGH : LOW);
  digitalWrite(supplyPin, leds.supply ? HIGH : LOW);
  digitalWrite(alertPin, leds.reserveAlert ? HIGH : LOW);
}
void safe() { leased = false; apply({false, true, false, true}); }

bool singleObject() {
  bool quoted = false, escaped = false, started = false;
  int depth = 0;
  for (std::size_t i = 0; i < length; ++i) {
    const char c = line[i];
    if (!started) {
      if (c == ' ' || c == '\t') continue;
      if (c != '{') return false;
      started = true;
    }
    if (quoted) {
      if (escaped) escaped = false;
      else if (c == '\\') escaped = true;
      else if (c == '"') quoted = false;
    } else {
      if (c == '\'' || (c == '/' && i + 1 < length
          && (line[i + 1] == '/' || line[i + 1] == '*'))) return false;
      if (c == ',') {
        std::size_t next = i + 1;
        while (next < length && (line[next] == ' ' || line[next] == '\t')) ++next;
        if (next < length && (line[next] == '}' || line[next] == ']')) return false;
      }
      if (c == '"') quoted = true;
      else if (c == '{' || c == '[') ++depth;
      else if (c == '}' || c == ']') {
        if (--depth == 0) {
          for (++i; i < length; ++i) if (line[i] != ' ' && line[i] != '\t') return false;
          return c == '}';
        }
      }
    }
  }
  return false;
}
bool equals(JsonVariantConst value, const char* expected) {
  if (!value.is<const char*>()) return false;
  const JsonString text = value.as<JsonString>();
  return text.size() == std::strlen(expected) && std::memcmp(text.c_str(), expected, text.size()) == 0;
}
bool binary(JsonVariantConst value, const char* yes, const char* no, bool& result) {
  if (equals(value, yes)) { result = true; return true; }
  if (equals(value, no)) { result = false; return true; }
  return false;
}
bool parse(std::uint32_t now) {
  if (!singleObject()) return false;
  JsonDocument doc;
  if (deserializeJson(doc, static_cast<const char*>(line), length) || !doc.is<JsonObject>()) return false;
  const JsonObjectConst root = doc.as<JsonObjectConst>();
  if (root.size() != 7 || !equals(root["type"], "output") || !root["protocolVersion"].is<unsigned>()
      || root["protocolVersion"].as<unsigned>() != 1 || !equals(root["status"], "valid")
      || !root["sequence"].is<std::uint32_t>() || !root["uptimeMs"].is<std::uint32_t>()
      || !root["calibrationVersion"].is<const char*>()
      || root["calibrationVersion"].as<JsonString>().size() == 0
      || root["calibrationVersion"].as<JsonString>().size() > kMaxCalibrationVersionLength
      || !root["leds"].is<JsonObjectConst>()) return false;
  const JsonObjectConst leds = root["leds"].as<JsonObjectConst>();
  LedCommand command{};
  if (leds.size() != 4 || !binary(leds["connection"], "on", "off", command.connection)
      || !binary(leds["inputStatus"], "alert", "ok", command.inputAlert)
      || !binary(leds["supply"], "on", "off", command.supply)
      || !binary(leds["reserveAlert"], "on", "off", command.reserveAlert)
      || (!command.connection && (!command.inputAlert || command.supply || !command.reserveAlert))
      || (command.inputAlert && command.supply)
      || !acceptOutput(session, root["sequence"].as<std::uint32_t>(), now, command)) return false;
  apply(command);
  receivedAt = now;
  leased = true;
  return true;
}
void poll(std::uint32_t now) {
  outputFresh(session, now);
  if (leased && now - receivedAt >= kOutputLeaseMs) safe();
  while (Serial.available()) {
    const int byte = Serial.read();
    if (byte == '\n') {
      if (!discarding) {
        if (length > 0 && line[length - 1] == '\r') --length;
        if (!parse(now)) safe();
      }
      discarding = false;
      length = 0;
    } else if (!discarding) {
      if (byte == 0 || length == capacity) {
        safe();
        discarding = true;
      } else line[length++] = static_cast<char>(byte);
    }
  }
}
}
