# ECO109-21 — build genérico ESP-IDF para ESP32-C6

**Fecha:** 2026-11-24  
**Estado:** PASS de compilación/link del target; no ejecutado en placa.

## Objetivo

Compilar el encoder C++ v1 y sus aserciones existentes para el SoC ESP32-C6 con
ESP-IDF, sin identificar una portadora, asignar pines ni configurar USB/UART o
sensores.

## Implementación

- `firmware/esp32-c6/idf_test/` es una aplicación de prueba genérica. `app_main`
  llama las aserciones existentes; si una falla, se activa el panic path de IDF.
- El target usa ESP-IDF v5.4.3, `CONFIG_IDF_TARGET="esp32c6"` y GCC RISC-V
  14.2.0. Las aserciones quedan habilitadas durante compilación.
- `sdkconfig.defaults` desactiva las consolas UART y USB Serial/JTAG; no hay
  configuración de pines, transporte ni periféricos de sensor.
- `npm run test:firmware:esp32c6` invoca `idf.py build` sin flashear.
- ESP-IDF y sus herramientas se instalaron temporalmente bajo el `node_modules`
  ignorado del proyecto para no instalar herramientas del sistema.

## Resultado observado

- `idf.py --version`: ESP-IDF v5.4.3.
- `npm run test:firmware:esp32c6`: PASS; build limpio de 1043 acciones.
- Se generaron bootloader y `ecogrid_protocol_v1_esp32c6_test.bin`.
- App: 0x28820 bytes; partición mínima 0x100000 bytes, 84 % libre.
- El `sdkconfig` generado confirma `CONFIG_ESP_CONSOLE_NONE=y` y
  `CONFIG_ESP_CONSOLE_SECONDARY_NONE=y`.
- La compilación incluyó `protocol_v1.cpp`, `protocol_v1_test.cpp`,
  `protocol_v1_inputs_test.cpp` y `app_main.cpp`.

## Límites

La compilación no ejecuta las aserciones, no demuestra runtime en chip, no valida
la portadora reportada, no carga firmware y no prueba USB, UART, GPIO, sensores,
calibración o seguridad eléctrica. G1 continúa abierto; no usar los comandos de
flash impresos por ESP-IDF hasta cerrar ese gate.
