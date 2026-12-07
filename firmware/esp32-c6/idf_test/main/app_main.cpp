void runProtocolCoreTests();
void runInputEncoderTests();

extern "C" void app_main(void) {
  runProtocolCoreTests();
  runInputEncoderTests();
}
