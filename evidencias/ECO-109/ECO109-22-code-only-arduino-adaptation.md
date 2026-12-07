# ECO109-22 — adaptación Arduino de código

**Fecha:** 2026-11-25  
**Estado:** PASS de contrato host; Arduino/placa `NOT_RUN`  
**Alcance:** adaptar el ejemplo aportado por el usuario al protocolo EcoGrid JSON Lines v1, sin certificar hardware.

## Cambios

- `firmware/esp32-c6/protocol_v1.hpp` y `.cpp` añaden estados por entrada. Las
  salidas previas de snapshots válidos y totalmente desconectados se conservan
  byte a byte.
- `firmware/esp32-c6/arduino/ecogrid_c6/ecogrid_c6.ino` porta el sketch del
  usuario al encoder compartido. Usa los GPIO declarados por ese sketch como
  configuración reportada, no como pinout autenticado.
- El usuario confirmó que no hay sensor de luz conectado. Por ello,
  `lightProxy` siempre se emite como `disconnected`; el estado global del snapshot
  no puede ser `valid`. El protocolo host acepta la estructura, pero su adaptador
  elimina todos los valores, exige reset y no permite que el resolutor avance una
  ronda.
- El potenciómetro se representa como fracción adimensional de consigna, no como
  caudal medido. Los pulsadores recorren modo de batería y prioridad, y el botón de
  suministro emite un pulso `confirm`, según la interpretación provisional
  confirmada por el usuario.
- Una lectura DS18B20 que falla presencia, CRC o rango no conserva la última
  temperatura como lectura actual. `calibrationVersion` permanece `pending`.

## Verificación ejecutada

| Comando | Resultado observado |
|---|---|
| `npm run test:firmware` | PASS; 11 checks C++, fixtures existentes byte-identical, parser 38/38, barrido numérico 16 |
| `npm run test:firmware:strict` | PASS con `-O2 -Wconversion -Wsign-conversion -Wshadow -Wformat=2`; mismos checks host |
| `npm run test:firmware:sanitized` | PASS con AddressSanitizer y UndefinedBehaviorSanitizer |
| `npm run test:firmware-runner` | 4/4 PASS |
| `npm run test:host-references` | 101/101 PASS |
| `npm test` | 213/213 PASS |
| `npm run typecheck` | PASS |
| `npm run build` | PASS; Vite advierte que el chunk de Phaser es de 1,247.52 kB, sobre el umbral informativo de 500 kB |
| `GIT_MASTER=1 git diff --check` | PASS, sin salida |

La regresión `--emit-partial` verifica que el parser acepta el JSONL incompleto,
que el adaptador conserva el estado desconectado y limpia los seis valores, y que
la integración no llama al resolutor.

## Límites pendientes

- `arduino-cli` no está instalado, así que el sketch **no se compiló para Arduino**.
- No se abrió un puerto serial, no se conectó ni energizó una placa, no hubo flash
  ni prueba de sensor/LED en banco.
- La portadora exacta `Nano ESP32-C6 V1.0`/`V1711`, la relación entre esa marca y
  el esquema publicado, las funciones USB, el circuito y el pinout físico siguen
  sin autenticación independiente. Los GPIO proceden del código aportado.
- Falta sensor de luz; no es posible producir una ronda física aceptable. Los
  checks de software no sustituyen G1, calibración, seguridad eléctrica o HIL.
- El daemon LSP no estuvo disponible, por lo que LSP queda `NO VERIFICADO`.
