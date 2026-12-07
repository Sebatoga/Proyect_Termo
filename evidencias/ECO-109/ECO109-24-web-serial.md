# ECO109-24 — transporte Web Serial provisional

**Fecha:** 2026-11-25  
**Estado:** integración local y browser preview con puerto falso `PASS`; puerto
real, USB, LEDs físicos y banco `NOT_RUN`  
**Alcance:** cerrar la ruta de software entre el gesto de conexión, el transporte
Web Serial, el parser/adaptador host y el puente físico provisional sin atribuir
funcionamiento al hardware.

## Implementación

- `src/infrastructure/serial/webSerialTransport.ts` llama `requestPort()` desde el
  botón, abre al valor provisional de 115200 baud del sketch, acumula chunks UTF-8,
  entrega líneas completas y descarta tramas superiores al límite de 4096
  caracteres sin pasar datos parciales al adaptador. Reader y writer se liberan al
  terminar; el cierre normal intenta emitir primero una línea final segura.
- `src/console/deviceSerialConnection.ts` presenta selección, cancelación,
  incompatibilidad, snapshot válido/inválido, errores, cierre y desconexión. Al
  seleccionar o abrir un puerto, bloquea el procesamiento manual simultáneo. La
  secuencia de entrada y salida es independiente.
- `src/main.ts` comparte `ingestDeviceLine` entre USB serial y JSONL pegado. Las
  tramas atraviesan `createHostAdapter()` y `physicalHostSimulation`, que usa el
  puente host canónico. La demostración autónoma de seis rondas sigue separada.
- `src/infrastructure/device-protocol/hostOutput.ts` serializa salida `output` v1.
  Se envía un heartbeat inmediato y luego cada 1000 ms. Los cuatro indicadores
  reflejan conexión/validez; `supply` permanece apagado. El sketch tiene un lease
  LED de 3000 ms. No existe ACK de salida en el protocolo, así que el estado físico
  no se da por observado.
- Error de stream, fin de lectura y evento `disconnect` vacían todos los valores y
  requieren reiniciar la sesión host antes de continuar. La secuencia de salida
  reinicia por conexión: una sesión firmware aún activa puede rechazarla hasta que
  venza su lease; sus salidas permanecen seguras y una secuencia posterior puede
  abrir una sesión nueva.

## Verificaciones ejecutadas

| Comando | Resultado |
|---|---|
| `npm test -- tests/webSerialTransport.test.ts tests/deviceSerialSelection.test.ts tests/deviceSerialConnection.test.ts tests/deviceSerialFailure.test.ts tests/physicalConsoleEntry.test.ts` | 15/15 PASS |
| `npm test` | 227/227 PASS, 23 archivos |
| `npm run test:host-references` | 101/101 PASS |
| `npm run test:firmware:output` | 17 escenarios PASS con ArduinoJson 7.4.2 |
| `npm run typecheck` | PASS |
| `npm run build` | PASS; chunk Phaser 1,253.94 kB, warning de Vite sobre 500 kB |
| `check-no-excuse-rules.ts` sobre fuentes/pruebas modificadas | Sin hallazgos |
| `check-test-junk.ts` sobre pruebas modificadas | Sin hallazgos |
| Playwright MCP sobre Vite preview, puerto falso inyectado | 390/1440 px: input JSONL procesado por adapter/bridge, seis rondas y heartbeat seguro; 390/1440 sin overflow; 0 errores JavaScript |

Capturas full-page oscuras: `ECO109-24-serial-empty-390.png`,
`ECO109-24-serial-empty-1440.png`, `ECO109-24-serial-completed-390.png` y
`ECO109-24-serial-completed-1440.png`. En la corrida observada, el preview abrió a
115200 baud, escribió salida inicial `sequence=0` en alerta con suministro off,
aceptó seis snapshots, produjo un heartbeat con `inputStatus=ok` y cerró con
`connection=off`, `inputStatus=alert`, `supply=off`, `reserveAlert=on`. Las filas
confirmadas fueron resultado del escenario ficticio y un puerto falso; no son una
partida ni mediciones de dispositivo.

El guard arquitectónico de `tests/productLayerConstraints.test.ts` mantiene las
prohibiciones de WebSocket, XMLHttpRequest, EventSource, Beacon, fetch,
localStorage, azar no sembrado y resolución de rondas desde capas no permitidas.
Web Serial queda permitido en la frontera autorizada; el guard sigue prohibiendo
`navigator.serial`, `WebSerialProvider`, `WebSerialPort` y `requestPort()` dentro de
`src/application/` y `src/simulation/`. La regresión `physicalConsoleEntry.test.ts`
inyecta hello más seis snapshots y observa seis rondas en el puente host.

## Pendientes y límites

- El UI usa el baud del sketch actual como configuración de software provisional.
  No confirma el baud real, permisos, enumeración del puerto, drivers, firmware
  cargado ni compatibilidad de la portadora `V1711`.
- La browser QA observó solo el tema oscuro existente; no se implementó ni evaluó
  un tema claro. Tampoco se condujo navegación por teclado o tecnología asistiva.
- No se añadió un timeout por silencio de entrada. `docs/18_MANUAL_HARDWARE.md`
  exige medir frecuencia/carga y recuperación en banco antes de fijarlo. Un puerto
  abierto y silencioso todavía no se clasifica como desconexión automáticamente.
- No se energizó ni conectó una placa. No se observaron LDR/DS18B20 ni LEDs; no hay
  calibración, inspección eléctrica, HIL o aceptación científica/humana. La LDR
  sigue ausente y el perfil `pending` mantiene bloqueadas las rondas originadas por
  firmware. ECO-109, G1 y ECO-108 siguen abiertos.
- El daemon LSP no estuvo disponible. Las pruebas ejecutadas son evidencia de
  software local con streams falsos, no de permiso de navegador o transporte físico.
