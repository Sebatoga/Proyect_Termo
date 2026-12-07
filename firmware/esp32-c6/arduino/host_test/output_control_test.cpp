#include "Arduino.h"

#include <cassert>
#include <cstdint>
#include <iostream>
#include <string>

#include "../ecogrid_c6/output_control.hpp"

FakeSerial Serial;
int ledStates[23]{};

void digitalWrite(int pin, int value) {
  assert(pin >= 0 && pin < 23);
  ledStates[pin] = value;
}

namespace {

constexpr int kConnectionPin = 7;
constexpr int kInputsPin = 3;
constexpr int kSupplyPin = 18;
constexpr int kAlertPin = 20;

const std::string kValidOutput =
    "{\"type\":\"output\",\"protocolVersion\":1,\"sequence\":0,\"uptimeMs\":0,"
    "\"calibrationVersion\":\"pending\",\"status\":\"valid\",\"leds\":{"
    "\"connection\":\"on\",\"inputStatus\":\"ok\",\"supply\":\"on\","
    "\"reserveAlert\":\"off\"}}";

std::string outputWith(std::uint32_t sequence, std::string_view leds) {
  return "{\"type\":\"output\",\"protocolVersion\":1,\"sequence\":"
      + std::to_string(sequence)
      + ",\"uptimeMs\":10,\"calibrationVersion\":\"pending\",\"status\":\"valid\",\"leds\":{"
      + std::string(leds) + "}}\n";
}

void feed(const std::string& input, std::uint32_t now) {
  Serial.feed(input);
  output_control::poll(now);
}

void assertSafeLedState() {
  assert(ledStates[kConnectionPin] == LOW);
  assert(ledStates[kInputsPin] == HIGH);
  assert(ledStates[kSupplyPin] == LOW);
  assert(ledStates[kAlertPin] == HIGH);
}

void acceptsValidOutput() {
  feed(kValidOutput + "\n", 100);
  assert(ledStates[kConnectionPin] == HIGH);
  assert(ledStates[kInputsPin] == LOW);
  assert(ledStates[kSupplyPin] == HIGH);
  assert(ledStates[kAlertPin] == LOW);
}

void acceptsCrLfOutput() {
  feed(kValidOutput + "\r\n", 100);
  assert(ledStates[kConnectionPin] == HIGH);
  assert(ledStates[kInputsPin] == LOW);
  assert(ledStates[kSupplyPin] == HIGH);
  assert(ledStates[kAlertPin] == LOW);
}

void retainsAnIncompleteFrameAcrossReadChunks() {
  const std::string secondChunk = "\n";
  Serial.feed(kValidOutput.substr(0, 40));
  output_control::poll(100);
  assertSafeLedState();
  Serial.feed(kValidOutput.substr(40) + secondChunk);
  output_control::poll(101);
  assert(ledStates[kConnectionPin] == HIGH);
  assert(ledStates[kSupplyPin] == HIGH);
}

void processesMultipleFramesFromOneRead() {
  const std::string off = outputWith(1,
      "\"connection\":\"on\",\"inputStatus\":\"alert\",\"supply\":\"off\","
      "\"reserveAlert\":\"on\"");
  feed(kValidOutput + "\n" + off, 100);
  assert(ledStates[kConnectionPin] == HIGH);
  assert(ledStates[kInputsPin] == HIGH);
  assert(ledStates[kSupplyPin] == LOW);
  assert(ledStates[kAlertPin] == HIGH);
}

void recoversAfterMalformedFrameWithoutConsumingSequence() {
  const std::string next = outputWith(1,
      "\"connection\":\"on\",\"inputStatus\":\"ok\",\"supply\":\"off\","
      "\"reserveAlert\":\"off\"");
  feed(kValidOutput + "\n{\"type\":\"output\"\n" + next, 100);
  assert(ledStates[kConnectionPin] == HIGH);
  assert(ledStates[kInputsPin] == LOW);
  assert(ledStates[kSupplyPin] == LOW);
  assert(ledStates[kAlertPin] == LOW);
}

void rejectsNonValidOutputStatus() {
  std::string message = kValidOutput;
  const std::string status = "\"status\":\"valid\"";
  const auto position = message.find(status);
  assert(position != std::string::npos);
  message.replace(position, status.size(), "\"status\":\"invalid\"");
  feed(message + "\n", 100);
  assertSafeLedState();
}

void rejectsSupplyWhenConnectionIsOff() {
  const std::string leds =
      "\"connection\":\"off\",\"inputStatus\":\"ok\",\"supply\":\"on\","
      "\"reserveAlert\":\"off\"";
  feed(outputWith(0, leds), 100);
  assertSafeLedState();
}

void rejectsSupplyWhenInputsAreAlerted() {
  const std::string leds =
      "\"connection\":\"on\",\"inputStatus\":\"alert\",\"supply\":\"on\","
      "\"reserveAlert\":\"on\"";
  feed(outputWith(0, leds), 100);
  assertSafeLedState();
}

void rejectsAnUnknownLedField() {
  const std::string leds =
      "\"connection\":\"on\",\"inputStatus\":\"ok\",\"supply\":\"on\","
      "\"reserveAlert\":\"off\",\"extra\":\"on\"";
  feed(outputWith(0, leds), 100);
  assertSafeLedState();
}

void rejectsAnUnknownTopLevelField() {
  std::string message = kValidOutput;
  message.insert(message.size() - 1, ",\"unexpected\":true");
  feed(message + "\n", 100);
  assertSafeLedState();
}

void rejectsSingleQuotedInput() {
  std::string message = kValidOutput;
  for (char& value : message) if (value == '"') value = '\'';
  feed(message + "\n", 100);
  assertSafeLedState();
}

void rejectsComments() {
  std::string message = kValidOutput;
  message.insert(1, "/*comment*/");
  feed(message + "\n", 100);
  assertSafeLedState();
}

void rejectsTrailingCommas() {
  std::string message = kValidOutput;
  message.insert(message.size() - 2, ",");
  feed(message + "\n", 100);
  assertSafeLedState();
}

void rejectsReplayedOutputAndKeepsTheSafeState() {
  feed(kValidOutput + "\n", 100);
  assert(ledStates[kSupplyPin] == HIGH);
  feed(kValidOutput + "\n", 101);
  assertSafeLedState();
}

void expiresTheLedLeaseAndAllowsANewOutputSession() {
  feed(kValidOutput + "\n", 100);
  output_control::poll(3100);
  assertSafeLedState();
  feed(outputWith(0,
      "\"connection\":\"on\",\"inputStatus\":\"ok\",\"supply\":\"off\","
      "\"reserveAlert\":\"off\""), 3101);
  assert(ledStates[kConnectionPin] == HIGH);
  assert(ledStates[kSupplyPin] == LOW);
}

void discardsAnOverlongLineThenAcceptsTheNextFrame() {
  std::string input(600, 'x');
  input += "\n";
  input += kValidOutput + "\n";
  feed(input, 100);
  assert(ledStates[kConnectionPin] == HIGH);
  assert(ledStates[kSupplyPin] == HIGH);
  assert(ledStates[kInputsPin] == LOW);
}

}

int main(int argumentCount, char** arguments) {
  assert(argumentCount == 2);
  output_control::safe();
  const std::string scenario(arguments[1]);
  if (scenario == "fixture") {
    std::string line;
    assert(static_cast<bool>(std::getline(std::cin, line)));
    feed(line + "\n", 200);
    assert(ledStates[kConnectionPin] == HIGH);
    assert(ledStates[kInputsPin] == LOW);
    assert(ledStates[kSupplyPin] == LOW);
    assert(ledStates[kAlertPin] == LOW);
    return 0;
  }
  if (scenario == "valid") acceptsValidOutput();
  else if (scenario == "crlf") acceptsCrLfOutput();
  else if (scenario == "partial-chunks") retainsAnIncompleteFrameAcrossReadChunks();
  else if (scenario == "multiple-frames") processesMultipleFramesFromOneRead();
  else if (scenario == "malformed-recovery") recoversAfterMalformedFrameWithoutConsumingSequence();
  else if (scenario == "invalid-status") rejectsNonValidOutputStatus();
  else if (scenario == "unsafe-combination") rejectsSupplyWhenConnectionIsOff();
  else if (scenario == "supply-alert") rejectsSupplyWhenInputsAreAlerted();
  else if (scenario == "unknown-led") rejectsAnUnknownLedField();
  else if (scenario == "unknown-top-level") rejectsAnUnknownTopLevelField();
  else if (scenario == "single-quotes") rejectsSingleQuotedInput();
  else if (scenario == "comments") rejectsComments();
  else if (scenario == "trailing-commas") rejectsTrailingCommas();
  else if (scenario == "replay") rejectsReplayedOutputAndKeepsTheSafeState();
  else if (scenario == "lease") expiresTheLedLeaseAndAllowsANewOutputSession();
  else if (scenario == "overlong") discardsAnOverlongLineThenAcceptsTheNextFrame();
  else return 2;
  return 0;
}
