# ECO109-23 — build Arduino, LDR candidata y comandos LED

**Fecha:** 2026-11-26  
**Estado:** build de software `PASS`; placa, sensor y banco `NOT_RUN`  
**Alcance:** incorporar el candidato de entrada de luz y el receptor host→firmware para los indicadores, sin afirmar montaje validado.

## Versiones y objetivo

- Arduino CLI `1.6.0` (Linux x86_64, SHA-256 del release oficial: `321ee249f44c78053234fec0f36101092bc6021bf24939e15e0cc2449c5ed250`).
- ESP32 Arduino core `3.3.4`, ArduinoJson `7.4.2`.
- FQBN `esp32:esp32:esp32c6:FlashMode=dio,CDCOnBoot=default`, correspondiente a `ESP32C6 Dev Module`, Flash DIO y USB CDC On Boot desactivado según el sketch aportado.
- La caché de Boards Manager y librerías se instaló en `node_modules/.cache/ecogrid-arduino/`, ignorada por Git.

## Resultado

`npm run build:firmware:arduino` compiló el sketch sin cargarlo. El artefacto
ocupa **300,946 bytes** de flash (22 % de 1,310,720) y **15,248 bytes** de RAM
global (4 % de 327,680). Con `--warnings all`, el compilador emitió warnings
`missing-field-initializers` en headers ESP-IDF empaquetados; no se suprimieron.

`npm run test:firmware:output` pasó **17 escenarios** contra `output_control.hpp`
de producción usando ArduinoJson 7.4.2 y un fake limitado a Serial/GPIO. Cubre
LF/CRLF, chunks parciales, varios frames, malformed/recovery, estados, esquema
cerrado, combinaciones LED inseguras, secuencia repetida, lease, línea excedida y
aceptación del fixture host nominal.
Los tests no son ejecución física ni prueba eléctrica de los LEDs.

`npm run test:firmware`, `npm run test:firmware:strict` y
`npm run test:firmware:sanitized` pasaron con 11 checks C++, fixtures legacy
byte-identical, parser 38/38 y sweep numérico 16; `npm run test:firmware-runner`
pasó 4/4.

## Sensor de luz y cableado candidato

- La BOM existente propone una LDR desnuda de 5 mm, valor de vendedor 10–20 kΩ
  a 10 lux, sin módulo AO/DO. No hay LDR conectada ni se afirma que el dato del
  vendedor sea un datasheet de fabricante.
- GPIO0 corresponde a ADC1_CH0; el esquema público MuseLab
  `nanoESP32-C6 v1.0` (rev. A2) conecta ese net a J1 pin 8. La fuente no autentica
  que el ejemplar `V1711` sea esa placa/revisión. Referencias: [datasheet
  ESP32-C6](https://documentation.espressif.com/esp32-c6_datasheet_en.html),
  [esquema MuseLab](https://github.com/wuxx/nanoESP32-C6/blob/ec1ea9f216f65787982682930222ccacfdeb77f2/hardware/nanoESP32C6.pdf).
- Diagrama previsto: `3V3 → LDR → nodo GPIO0/ADC1_CH0 → 10 kΩ → GND`; conectar
  además 0.1 µF del nodo a GND como filtro recomendado. El capacitor no está en
  el inventario reportado. Mantener todos los nodos dentro de la lógica 3.3 V.
- `light_config.hpp` deja el perfil deshabilitado (`pending`). Al habilitarlo,
  requiere endpoints crudos oscuros/claros no saturados y un identificador de
  versión; valores fuera de ese intervalo son `invalid` y no se clampa un dato
  para hacerlo jugable. La salida es un proxy adimensional, nunca W/m².

El receptor JSONL `output` valida tipo, versión, estado, campos/valores LED,
secuencia y longitud; tiene lease provisional de 3000 ms y lleva los LEDs al
estado seguro al recibir datos incorrectos o al expirar el heartbeat. La UI debe
enviar un estado completo cada 1000 ms. Estas reglas no validan la polaridad ni
el montaje de los indicadores.

## Pendiente físico

No se conectó ni energizó la placa, no hubo flash, puerto serial real, lectura de
LDR/DS18B20, caracterización, calibración, inspección de portadora, LED físico ni
HIL. La LDR falta y el perfil `pending` debe mantener bloqueada la ronda física.
El build genérico y los tests host no cierran G1/ECO-108, ECO-109, ECO-107 ni la
validación científica ECO-002.
