#pragma once

#include <cstddef>
#include <string>
#include <string_view>

inline constexpr int HIGH = 1;
inline constexpr int LOW = 0;

struct FakeSerial {
  std::string input;
  std::size_t cursor = 0;

  void feed(std::string_view bytes) {
    if (cursor == input.size()) {
      input.clear();
      cursor = 0;
    }
    input.append(bytes);
  }

  int available() const {
    return static_cast<int>(input.size() - cursor);
  }

  int read() {
    return static_cast<unsigned char>(input[cursor++]);
  }
};

extern FakeSerial Serial;
extern int ledStates[23];
void digitalWrite(int pin, int value);
