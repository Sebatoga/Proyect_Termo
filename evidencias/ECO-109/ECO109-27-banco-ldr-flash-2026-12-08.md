# ECO109-27 — Banco: identificación, LDR, calibración y primer flash, 2026-12-08

> **Corrección 2026-12-09:** el responsable de hardware verificó que la resistencia
> del divisor de la LDR es de **10 kΩ**, no 1 kΩ. Las lecturas medidas siguen siendo
> válidas (son del mismo montaje); las conclusiones sobre 1 kΩ quedan anuladas. Nueva
> calibración `ldr10k-gpio0-20261209` (oscuro 1, claro 4000) y umbral de banda de luz
> del host 0,25: ver la sección «Sesión 2026-12-09» al final.

**Autorización:** el usuario indicó que el hardware estaba conectado y concedió todos
los permisos para configurarlo. Informó el cableado añadido: 3V3 → LDR → GPIO0 →
1 kΩ → GND; el resto según el sketch. No hubo inspección desenergizada ni fotos;
G1/seguridad formal siguen abiertos.

## Identificación (solo lectura, `esptool` 5.1.0 `flash-id`)

ESP32-C6 (QFN40) rev v0.2, 40 MHz, USB-Serial/JTAG, MAC base `20:6e:f1:13:be:90`,
flash 16 MB (fabricante 0x68, dispositivo 0x4018). Usuario ya en `dialout`.

## Respaldo previo

`read-flash 0 ALL` → `/tmp/ecogrid-diag/backup/flash-16MB-before-ecogrid.bin`, SHA-256
`347f40f28fc1c098c7ff58d87b6941f61cac901d864c049fdbcf0268d81feb57` (fuera del repo,
no persistente tras reiniciar el equipo; copiar si se quiere conservar). El firmware
previo no emitió nada por serie en 4 s.

## Herramientas

Arduino CLI 1.6.0 descargado de nuevo a `node_modules/.cache/ecogrid-arduino/bin/`
(SHA-256 `321ee249…5ed250`, igual a ECO109-25). Núcleo esp32 3.3.4 ya en caché.

## Diagnóstico ADC (sketch temporal solo de entradas, sin salidas)

Valores en mV a temperatura ambiente: GPIO0 675–677 estable (LDR), GPIO1 ~1831
estable (potenciómetro), GPIO2 ~3190 (pull-up del DS18B20), GPIO3–6 670–1020 con
deriva (sin carga aparente).

Barrido realizado por el usuario (465 muestras, 93 s), crudo 12 bit a 11 dB en GPIO0:

| Condición | Crudo | mV |
|---|---|---|
| LDR tapada | 36–56 | ~46 |
| Luz del cuarto | 107–152 (hasta 662 con más luz) | 110–680 |
| Linterna del móvil | 2544–2886 | máx. 2859 |

Ninguna lectura en 0; máximo por debajo de 3,3 V. Respuesta fuertemente logarítmica:
con 1 kΩ, la luz ambiente queda cerca del extremo oscuro (10 kΩ daría más resolución
en interiores).

## Calibración aplicada

`light_config.hpp`: `{true, 30, 4000, "ldr1k-gpio0-20261208"}`. Proxy lineal en
crudo: tapado/cuarto ≈ 0,00–0,16 (banda «luz reducida», 300 W/m² de escenario) y
linterna ≈ 0,63–0,72 (banda de 1000 W/m²). LDR abierta (nodo a 0) → inválida.
Es un proxy de gameplay, no irradiancia.

## Firmware

`npm run test:firmware` PASS (11 unit, parser 38/38, sweep 16). Build del perfil:
295 450 B flash, 15 352 B RAM. Grabado en `0x10000`, hash verificado.

Telemetría observada: las seis entradas `valid`, p. ej. luz 0,029, temperatura
21,94 °C, consigna 0,463, `idle`, `critical`, confirm `false`, a ~12,5 líneas/s.

## Hallazgos

1. **DS18B20 intermitente:** en 20 s, 226 líneas con temperatura `disconnected`
   seguidas de 24 válidas (21,81–21,88 °C), sin errores CRC. Fallo de presencia por
   rachas: sugiere contacto físico (VDD/GND/DQ) más que temporización. Pendiente de
   revisión del cableado por el usuario.
2. **Defecto host corregido:** tras un salto de secuencia (línea perdida), el
   adaptador conservaba la base anterior y rechazaba para siempre las líneas
   siguientes (observado: `invalid` durante 13 min). Ahora un salto hacia delante se
   rechaza una vez y resincroniza; duplicados/reordenados no mueven la base. Tests:
   `npm run test:host-references` 103/103, Vitest 237/237.

## No ejecutado

Rondas resueltas con el botón de confirmación (GPIO22), LEDs observados, Web Serial
desde el navegador y HIL de seis rondas: el usuario pospuso las pruebas físicas.

## Sesión 2026-12-09

Recalibración, banco y partida de seis rondas con el divisor de 10 kΩ: ver
[ECO109-28](ECO109-28-hil-seis-rondas-2026-12-09.md).
