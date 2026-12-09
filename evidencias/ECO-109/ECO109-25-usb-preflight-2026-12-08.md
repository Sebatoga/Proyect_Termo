# ECO-108 / ECO-109: preflight USB y compilación CDC (2026-12-08)

## Objetivo y alcance

El usuario informó que conectó la parte física al computador y pidió cargar el
código. Esta revisión identifica únicamente la interfaz USB visible desde el
host y prepara el sketch para ese transporte. No hubo lectura del puerto,
grabación, reinicio, inspección eléctrica, lectura de sensores ni prueba de LEDs.

## Observado en este computador

| Comprobación | Resultado | Límite |
|---|---|---|
| `lsusb` | Dispositivo Espressif `303a:1001`, `USB JTAG/serial debug unit` | Es un identificador genérico; no autentica el modelo, fabricante ni revisión de la portadora. |
| `udevadm info --query=property --name=/dev/ttyACM0` | Interfaz `cdc_acm` en `/dev/ttyACM0`; existe un enlace persistente en `/dev/serial/by-id/` | No se abrió el puerto ni se leyó un mensaje. Se omite el identificador único del dispositivo de este registro público. |
| `id -nG`, `ls -l /dev/ttyACM0`, `getfacl /dev/ttyACM0` | Sesión `chris` sin grupo `dialout`; puerto `root:dialout` con modo `0660`, sin ACL adicional | Esta sesión no dispone de acceso serial. No se intentó elevar privilegios ni abrir el puerto por otra vía. |
| `npm run build:firmware:arduino` con CLI disponible | Primer intento: `spawnSync arduino-cli ENOENT` | La herramienta no estaba en `PATH` al comenzar. |

Se recuperó **Arduino CLI 1.6.0** desde la
[publicación oficial](https://github.com/arduino/arduino-cli/releases/tag/v1.6.0)
como binario temporal en `/tmp/opencode/`, sin instalación global. SHA-256 del
archivo Linux 64-bit:
`321ee249f44c78053234fec0f36101092bc6021bf24939e15e0cc2449c5ed250`,
igual al digest de la publicación. El script del proyecto instaló las
dependencias del perfil en `node_modules/.cache/ecogrid-arduino/` (ignorado por
Git); no se alteró la configuración global.

## Diagnóstico de transporte y cambio

En [Arduino ESP32 3.3.4](https://github.com/espressif/arduino-esp32/blob/3.3.4/boards.txt),
el perfil genérico `esp32c6` asigna `CDCOnBoot=default` a
`build.cdc_on_boot=0`, y `CDCOnBoot=cdc` a `build.cdc_on_boot=1`. La
[documentación del núcleo](https://github.com/espressif/arduino-esp32/blob/3.3.4/idf_component_examples/hw_cdc_hello_world/README.md)
indica que con CDC desactivado `Serial` se dirige a UART0; para usar el USB
Serial/JTAG nativo hace falta CDC activo. El sketch emplea `Serial` tanto para
emitir `hello`/`inputs` como para recibir `output`. Por eso la configuración
anterior no podía comunicar esos mensajes mediante la interfaz USB nativa
observada, aun si el firmware hubiera arrancado correctamente.

Se cambió el FQBN del perfil a
`esp32:esp32:esp32c6:FlashMode=dio,CDCOnBoot=cdc`. No se cambió el mapa de
GPIO, la calibración ni las reglas del juego. Esto prepara el código para el
transporte USB nativo **solo si** la placa y el conector reales corresponden a
ese perfil; la enumeración no demuestra esa correspondencia.

## Verificación después del cambio

| Comando | Resultado |
|---|---|
| `PATH=/tmp/opencode:$PATH npm run build:firmware:arduino` | PASS, 295426 B de flash (22 %) y 15352 B de RAM (4 %); advertencias `missing-field-initializers` en cabeceras ESP-IDF empaquetadas, sin suprimir. |
| `npm run test:firmware` | PASS: 11 checks C++, parser 38/38 y barrido numérico 16; fixtures idénticos. |
| `npm run test:firmware:output` | PASS: 17 escenarios del parser LED. |
| `npm run test:firmware-runner` | PASS: 4/4. |
| `npm run test:host-references` | PASS: 101/101. |
| `npm run typecheck` | PASS. |
| `npm test` | PASS: 232/232 en 23 archivos. |

Estas verificaciones solo cubren código y compilación genérica. **HW-BANK-01
sigue NOT_RUN:** no se verificaron chip/revisión/conector, serial físico,
frames, botones, DS18B20 ni LEDs. El perfil de luz sigue `pending` y
deshabilitado; sin LDR conectada y calibrada, el host no puede completar una
ronda originada en firmware.

## Siguiente gate antes de grabar

1. Identificar la placa y el conector exactos mediante fotos legibles de ambas
   caras, marcajes y esquema/datasheet correspondiente; no inferir el SoC de
   `303a:1001` por sí solo.
2. Desconectar la alimentación e inspeccionar el cableado real contra un
   esquema versionado: GPIO, DS18B20, potenciómetro, pulsadores, LEDs,
   resistencias limitadoras y tensión de 3,3 V. Registrar responsable y
   resultado de seguridad de ECO-108/G1.
3. Dar acceso serial normal a la sesión operadora, sin saltar permisos del
   sistema. Confirmar que el objetivo de compilación y el conector de datos
   corresponden a la placa identificada.
4. Solo después, ejecutar HW-BANK-01 de forma supervisada: grabación, arranque,
   `hello`/`inputs` observados, estado seguro de salidas y registro de
   esperado/obtenido. Calibración LDR, demás sensores y HIL pertenecen a gates
   posteriores.
