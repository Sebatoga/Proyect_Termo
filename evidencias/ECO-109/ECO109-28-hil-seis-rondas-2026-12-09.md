# ECO109-28 — Banco y partida de seis rondas con el tablero real, 2026-12-09

**Participantes:** usuario y responsable de hardware del equipo (operación física);
agente (firmware, registro serie y análisis). Placa ESP32-C6 QFN40 v0.2 por USB CDC.
**Estado:** prueba hardware-in-the-loop informal observada. No sustituye los casos
formales `HW-SAFE-01`/`HW-HIL-01/02`, la revisión eléctrica independiente ni la
validación científica (ECO-002). Valores y modelos siguen provisionales.

## Correcciones de montaje y calibración

- El divisor de la LDR es **3V3 → LDR → GPIO0 → 10 kΩ → GND** (verificado por el
  responsable de hardware; el informe de 1 kΩ del 2026-12-08 era erróneo).
- Firmware regrabado con `ldr10k-gpio0-20261209` (oscuro 1, claro 4000 en crudo):
  la LDR tapada pasa a ser válida; la LDR abierta (0) sigue inválida.
- Política del host: umbral de banda de luz 0,5 → **0,25**; consigna hidro en rango
  **0–0,81** (tope medido del potenciómetro, 0,80).

## Fase A — registro serie (`/tmp/ecogrid-diag/fase-a-2026-12-09.log`, fuera del repo)

| Paso | Resultado |
|---|---|
| Línea base 11 s | 138 líneas a 12,5 Hz, secuencia consecutiva, 6/6 entradas válidas, 20,88 °C estable |
| Luz | cuarto 0,13–0,146; tapada 0,011–0,020 (válida); linterna 0,745–0,782; 0 inválidas en 1166 líneas |
| Potenciómetro | recorrido 0,003–0,80 continuo y lineal (mitad 0,376); 1 lectura ADC=0 en el tope inferior rechazada |
| Botones | GPIO22 confirmar (1 pulso por pulsación), GPIO10 prioridad y GPIO11 batería: un cambio por pulsación, sin rebotes |
| DS18B20 | 21,06 → 28,25 °C al sujetarlo; 184 lecturas inválidas en rachas al manipular sensor/cable (falso contacto) |

Hubo tres desconexiones USB al inicio (00:34 ×2, 00:44) atribuidas a cable/conector;
después la conexión fue estable.

## Fase B — partida en la consola (http://127.0.0.1:4175, Web Serial)

| Ronda | Evento | Consigna → turbina / bypass | Batería | Luz | Hidro | Solar | Servicio crítico |
|---|---|---|---|---|---|---|---|
| 1 | Condición base | 2,8 → 2,8 / 1,2 m³/s | descarga | 1000 W/m² | 421,66 kW | 20 kW | 40/40 kW |
| 2 | Temperatura elevada | 2,9 → 2,9 / 1,1 | descarga | 300 | 436,12 | 5,91 | 40/40 |
| 3 | Río bajo | 1,56 → **0,5 / 1** | descarga | 300 | 78,38 | 5,89 | 40/40 |
| 4 | Pico de demanda | 1,56 → 1,56 / 2,44 | descarga | 300 | 242,59 | 5,87 | 60/60 |
| 5 | Luz reducida | 1,56 → 1,56 / 2,44 | inactiva | 300 | 242,18 | 5,85 | 40/40 |
| 6 | Combinación fija | 0,86 → **0,5 / 1** | carga (+24,22 kW, SOC 20 → 23,63 %) | 300 | 78,38 | 5,84 | 60/60 |

Resultado provisional: objetivos alcanzados; cobertura crítica y total 100 %; criterio
ambiental del modelo cumplido. Aire medido 20,88–20,94 °C; célula 28,96 → 32,44 °C.
Calibración declarada en todas las rondas: `ldr10k-gpio0-20261209`.

**Causalidad observada:** la luz real sobre la LDR cambió la banda de irradiancia y la
generación solar (20 → 5,9 kW); el potenciómetro fijó el caudal y la generación hidro;
el caudal ecológico limitó la turbina en los ríos bajos; el modo de batería cambió el
despacho.

Reconexión: se desconectó y reconectó el USB a mitad de partida y la partida continuó.

## Defecto encontrado y corregido

Una lectura con el DS18B20 desconectado (falso contacto al pulsar botones) dejaba el
bridge en «tablero desconectado» y bloqueaba todas las lecturas válidas siguientes
hasta reconectar (observado en la ronda 5 del primer intento). Ahora esa lectura solo se
rechaza; la pérdida de enlace llega por `disconnect()`. Test de regresión en
`tests/physicalHostBridge.test.ts`; Vitest 252/252, referencias host 104/104.

## LEDs

- Durante la partida solo encendía GPIO7: la consola enviaba `supply` siempre apagado y
  las alertas solo con lecturas inválidas, así que los LEDs no reflejaban el juego.
- Prueba directa (patrones enviados por el agente, observados por el usuario): GPIO7,
  GPIO3, GPIO18 y GPIO20 encienden en los cuatro patrones esperados. Hardware OK.
- Corregido en software: GPIO18 = última ronda con toda la carga crítica atendida;
  GPIO20 = lectura inválida, carga crítica sin servicio o batería bajo su reserva
  inicial; GPIO3 = lectura inválida. Se mantiene la regla del firmware (sin suministro
  con alerta de entrada; estado seguro al desconectar) y la salida se envía al cambiar
  el estado, además del latido de 1 s. Vitest 256/256.
- Verificado en partida por el usuario (build `index-By3Ku8AB.js`): crisis → GPIO20;
  ronda abastecida → GPIO18; GPIO20 sigue encendido mientras la batería está bajo su
  reserva y se apaga al recargarla en modo carga. Se mantiene ese significado.

## Nota sobre la build servida

`tools/local-console-server.mjs` carga `dist` en memoria al arrancar. La partida de
seis rondas corrió con una build anterior a la corrección del sensor desconectado
(no hubo fallos de sensor en esa partida, así que sus resultados se mantienen). Tras
cada `npm run build` hay que reiniciar el servidor.

## Observaciones de diseño (no corregidas)

- La prioridad quedó en «crítica» toda la partida: demanda no crítica 0 kW y cobertura
  total trivial.
- Con los parámetros provisionales el hidro (hasta 436 kW) supera de lejos la demanda
  (40–60 kW): falta tensión de juego. Revisar en el balance (ECO-202).

## Pendiente

Partida con los LEDs ya ligados al juego, rotulado de botones en el tablero, fijación del cableado del
DS18B20, casos formales HW-SAFE/HW-HIL, playtest y revisión científica.
