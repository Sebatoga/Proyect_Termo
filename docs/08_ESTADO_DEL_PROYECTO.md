# ESTADO / RELEVO OBLIGATORIO ENTRE SESIONES

## Estado vigente — 2026-12-10

- **Objetivo:** híbrido de Liga 4 (ADR-015): tablero de mesa y electrónica donde
  variables físicas reales afecten las rondas. G-ACA-01 sigue abierto: no se registra
  aprobación docente.
- **Hardware:** ESP32-C6 identificada y con firmware EcoGrid grabado; LDR calibrada
  (`ldr10k-gpio0-20261209`); luz, potenciómetro, tres botones y DS18B20 responden
  ([ECO109-27](../evidencias/ECO-109/ECO109-27-banco-ldr-flash-2026-12-08.md)).
- **Partida con el tablero real:** seis rondas por Web Serial el 2026-12-09. La luz
  real cambió la generación solar, el potenciómetro el caudal y la potencia hidro, el
  caudal ecológico limitó la turbina y el modo de batería cambió el despacho
  ([ECO109-28](../evidencias/ECO-109/ECO109-28-hil-seis-rondas-2026-12-09.md)). Es una
  prueba informal: faltan los casos formales `HW-SAFE-01`/`HW-HIL-01/02`, la revisión
  eléctrica independiente y el playtest con público.
- **Ciencia:** revisión asistida por IA (ECO-002, 2026-12-09) sin errores de unidades
  ni de conservación; no es revisión humana independiente. Modelos y parámetros siguen
  provisionales.
- **Software:** juego en vivo ECO-112 a ECO-115 en revisión. ECO-116 (economía:
  mejora de distritos con monedas, venta de energía de la batería al pueblo vecino e
  investigaciones pagadas con felicidad) en la PR #10, que incluye además la
  corrección de capas: `src/application` ya no importa `src/infrastructure`
  (puerto `hostInputPort.ts`). Vitest 426/426.
- **Riesgos abiertos:** montaje sin terminar ni proteger (falsos contactos del DS18B20,
  desconexiones USB, botones sin rotular), análisis de riesgos e inspección de
  seguridad sin acta y roles y aportes del equipo sin completar. Bitácora de IA e
  integración interdisciplinaria completadas el 2026-12-10. `test:offline-smoke` está obsoleto: usa `/tmp/opencode` fijo
  y espera un `<canvas>` que el juego ya no tiene.
- Matriz de requisitos actualizada en
  [06_MATRIZ_TRAZABILIDAD.md](06_MATRIZ_TRAZABILIDAD.md).

## Historia — rebaseline del 2026-12-08 (superado por la evidencia posterior)


- El usuario seleccionó retomar el objetivo híbrido de Liga 4: tablero de mesa y
  electrónica donde variables físicas reales afecten decisiones/resultados. Esta
  dirección no equivale a aprobación docente ni prueba de implementación. ADR-015
  registra el alcance; G-ACA-01 sigue abierto hasta completar evidencia y obtener
  respuesta docente.
- El juego digital de seis rondas ECO-401–405 sigue siendo un prototipo reutilizable
  de software, pero el bridge/Web Serial y la simulación física están separados de
  la partida primaria; actualmente no hay una ronda que se resuelva con telemetría
  física verificada.
- ECO-108/G1 y HW-BANK-01 siguen bloqueados: la interfaz `303a:1001` y la build CDC
  genérica no autentican portadora/conector ni cableado. La cuenta de esta sesión
  necesita acceso serial normal, y hay que inspeccionar el montaje desconectado
  antes de flashear el sketch que configura GPIO. El preflight está en
  `evidencias/ECO-109/ECO109-25-usb-preflight-2026-12-08.md`.
- La LDR y su calibración siguen pendientes; temperatura y controles también
  requieren prueba de banco. Todos los parámetros/modelos/resultados permanecen
  provisionales. No se declararon flash, USB real, HIL, playtest físico o aceptación.
- Instrucción local pendiente para el usuario: ejecutar `sudo usermod -aG dialout
  "$USER"` en terminal propia, iniciar sesión de nuevo y aportar fotos legibles de
  ambas caras de placa y cableado con la alimentación desconectada. No compartir
  contraseñas. Después se podrá completar identificación y G1; eso precede al flash.

## ECO-115 — sensación de juego, 2026-12-10 (EN REVISIÓN)

- Ciudad que se apaga con humo y se enciende en cascada, números flotantes, sacudida al
  averiarse la turbina y destello al ganar un reto, Gotita moviéndose en la escena, tres
  metas por partida, racha feliz (+5 cada 3 rondas) y ofertas sorpresa a los 45 s.
  Evidencia: [ECO115-1](../evidencias/ECO-115/ECO115-1-sensacion-de-juego-2026-12-10.md).
- La pantalla de juego ya no muestra las secciones de desarrollo (diagnósticos opcionales,
  guía y prueba técnica simulada, observación técnica). La conexión USB es una tarjeta
  «Módulo físico» junto al respaldo manual; las lecturas pegadas quedan plegadas en ella.

## ECO-114 — juego interactivo, 2026-12-10 (EN REVISIÓN)

- Retos en vivo (sensores con el módulo, pulso de la turbina, pedidos del hospital, la
  fábrica y la escuela), emergencia de crisis con el botón de batería, cartas de ronda,
  mercado de energía, investigación visible en la escena y Gotita como narradora.
  Evidencia: [ECO114-1](../evidencias/ECO-114/ECO114-1-juego-interactivo-2026-12-10.md).
  Falta probar los retos de sensores con el módulo y la revisión humana.

## ECO-113 — juego en vivo, 2026-12-09 (EN REVISIÓN)

- Escena y reloj fijos junto a tarjeta de ronda, lecturas, proyección y «Tu ciudad» en
  pantallas anchas; monedas y excedente se ganan en vivo y se puede construir, mejorar y
  reparar con el reloj corriendo (totales por ronda iguales); escena animada con mejoras
  visibles por nivel. Evidencia:
  [ECO113-1](../evidencias/ECO-113/ECO113-1-juego-en-vivo-2026-12-09.md). Falta revisión
  humana de UX/juego y prueba con el módulo físico.

## ECO-002 — revisión científica asistida por IA, 2026-12-09

- Realizada por Claude Code a pedido del usuario: unidades SI, 1.ª ley en bus y batería
  (4000 casos aleatorios y auditoría de partida completa), continuidad y caudal ecológico,
  y paso de Euler frente a solución exacta (error 0,52 K). Evidencia:
  [revisión](../evidencias/ECO-002/revision-cientifica-ia-2026-12-09.md).
- Hallazgos a explicar: batería a 30 C y 72 % de eficiencia (escalado de juego), h = 10
  W/(m²·K) da 101 °C estacionario frente a ≈ 45 °C NOCT, y la escala de 60 s por ronda
  hace que el calor reduzca la FV solo ≈ 5 %. No es revisión humana independiente ni
  validación experimental; la revisión docente queda a cargo del equipo.

## ECO-112 — ciudad en vivo, 2026-12-09 (EN CURSO)

- Implementado y verificado en software (rama `feat/eco-112-live-city`): seis rondas de
  120 s; construir con energía excedente (la no atendida ni almacenada) y demanda permanente;
  población, monedas, mejoras y reparación; dos crisis ×1,35 elegidas con semilla; avería
  hidro sorteada con semilla tras 6 s de sobrecarga (80 % al 200 %, ~5 % al 100 %) que
  persiste hasta reparar; éxodo y derrota tras dos rondas fallidas seguidas.
- Coherencia: proyección, escena, dashboard e historial usan la ronda efectiva de la ciudad;
  skyline dinámico; resultado final único (éxodo o scorecard); semilla visible y `?semilla=N`.
  Se corrigió una deriva de la batería que podía bloquear una ronda.
- Evidencia: [ECO112-1](../evidencias/ECO-112/ECO112-1-ciudad-en-vivo-2026-12-09.md).
  typecheck, Vitest 430/430, build, contraste y browser smoke PASS; recorrido real en
  navegador; smoke offline NO EJECUTADO (ruta `/tmp/opencode/` ausente).
- **Balance provisional ajustado (ECO112-2):** demanda base por ronda y batería inicial
  rebalanceadas sin tocar valores impresos en el póster; en simulación con semilla, el grupo
  pasivo nunca gana, la turbina al máximo casi siempre pierde y el juego cuidadoso gana la
  mayoría; crecer es posible y más arriesgado en Difícil. Evidencia:
  [ECO112-2](../evidencias/ECO-112/ECO112-2-rebalanceo-2026-12-09.md). Se corrigió además
  la inestabilidad térmica al mejorar la FV. Pendientes: playtest con personas, revisión UX,
  prueba con tablero (HW-HIL) y revisión científica. Nada de esto es validación científica.

## ECO111-3 — escena animada de la red eléctrica, 2026-12-09

- Miniatura SVG con sol y paneles, río partido en turbina/cauce, batería y seis edificios que reaccionan en vivo a la proyección (y quedan como «última ronda guardada»); cifras y texto equivalente siempre visibles; interruptor de movimiento y respeto de `prefers-reduced-motion`. Evidencia: [ECO111-3](../evidencias/ECO-111/ECO111-3-escena-animada-2026-12-09.md).
- Rediseño posterior: rótulos, cifras sobre cada elemento, flujo de cables según la generación y edificios con ✕/○ sin energía.
- Pendiente: medallas y consejos; revisión humana de UX/juego.

## ECO111-2 — rondas con reloj de 75 s, proyección en vivo y cierre automático, 2026-12-09

- A petición del usuario, cada ronda se juega con tiempo de decisión (75 s reales, aviso a
  los 15 s): se revela la condición, el grupo inicia, ve una proyección en vivo y al llegar
  a cero se guarda sola la decisión vigente; luego «Siguiente ronda». Si falla la lectura del
  tablero el reloj se pausa sin penalizar ni usar datos antiguos. Sin persistencia entre
  recargas (el guard de `localStorage` se conserva). Evidencia:
  [ECO111-2](../evidencias/ECO-111/ECO111-2-reloj-de-ronda-2026-12-09.md).
- Pendiente: escena animada, medallas y consejos; revisión humana de UX/juego.

## ECO-111 — condiciones de ronda y animaciones didácticas, 2026-12-09

- La consola muestra la condición y pregunta de cada ronda (reemplazo opcional de las
  cartas), el flujo fuentes → batería y bus → cargas con solicitado/aceptado y la
  evaluación de misión basada en el scorecard (pendiente/victoria/derrota/no
  verificable, criterios y explicación). Animaciones breves, anuladas con
  `prefers-reduced-motion`. Vitest 265/265, build, smokes y capturas OK.
- EN REVISIÓN: falta revisión UX/juego humana, auditoría de calidad y prueba con
  tablero y jugadores. Evidencia:
  [ECO111-1](../evidencias/ECO-111/ECO111-1-condiciones-y-animaciones-2026-12-09.md).

## ECO202-3 — balance provisional, 2026-12-09

- La prioridad ya no quita demanda del cálculo: lo recortado cuenta como no atendido.
- Parámetros de juego: salto hidro 3 m, batería 1 kWh con 0,3 kWh iniciales.
- Simulación: estrategias ingenuas pierden; máximo hidro + batería automática con
  prioridad confort o equilibrada gana por poco (≈ 71–73 % total). Falta probarlo con
  el tablero y con jugadores. Evidencia:
  [ECO202-3](../evidencias/ECO-202/ECO202-3-balance-provisional-2026-12-09.md).

## ECO109-28 — partida de seis rondas con el tablero real, 2026-12-09

- Con el responsable de hardware: divisor LDR verificado en **10 kΩ**, firmware
  regrabado `ldr10k-gpio0-20261209`, umbral de luz 0,25 y consigna hidro 0–0,81.
- Fase A (registro serie): luz, potenciómetro, tres botones y DS18B20 responden; el
  DS18B20 falla en rachas al manipular su cableado (falso contacto).
- Fase B: seis rondas por Web Serial con resultado provisional «objetivos
  alcanzados»; la luz real cambió la solar de 20 a 5,9 kW, el potenciómetro el hidro y
  el caudal ecológico limitó la turbina; la reconexión conservó la partida.
- Corregido: un sensor desconectado ya no bloquea el tablero hasta reconectar.
- Pendiente: LEDs, rotular botones, fijar el DS18B20, balance (prioridad «crítica»
  trivializa la cobertura; el hidro sobra frente a la demanda) y casos formales HIL.
  Evidencia: [ECO109-28](../evidencias/ECO-109/ECO109-28-hil-seis-rondas-2026-12-09.md).

## ECO109-27 / ECO-105 — banco LDR, flash y panel visual de partida, 2026-12-08

- **Banco (autorizado por el usuario):** ESP32-C6 QFN40 v0.2, 16 MB, identificada con
  `esptool`; flash respaldada fuera del repo; LDR en GPIO0 con 10 kΩ a GND (el 2026-12-09
  se verificó que no era 1 kΩ), barrido medido y calibrada `ldr10k-gpio0-20261209`; firmware EcoGrid grabado y las seis entradas
  observadas `valid` (21,94 °C). DS18B20 intermitente por rachas sin errores CRC:
  revisar cableado. Rondas con botón, LEDs y HIL quedaron pospuestas por el usuario.
  Evidencia: [ECO109-27](../evidencias/ECO-109/ECO109-27-banco-ldr-flash-2026-12-08.md).
- **Defecto corregido:** el adaptador host se bloqueaba en `SEQUENCE_INVALID` para
  siempre tras perder una línea; ahora un salto hacia delante se rechaza una vez y
  resincroniza (duplicados/reordenados siguen rechazados). Tests nuevos en
  `tools/host-adapter/adapter.test.mjs`.
- **Panel visual:** `#physical-simulation` incluye pista de seis rondas (origen
  tablero/manual), estado de entrada, lecturas del tablero en vivo interpretadas con
  la misma política que el bridge (`interpretHostValues`) y tarjetas PV/Hidro/Batería/
  Cargas con estado normal/atención/crítico (símbolo + texto + borde) y aviso de
  caudal ecológico. Verificado en 1440 y 390 px sin desbordamiento; se corrigió un
  ensanchamiento a 336 px en viewport de 320 px.
- **Pruebas:** typecheck PASS; Vitest 248/248; referencias host 103/103; firmware
  host PASS; contraste y enlaces PASS; browser smoke PASS. Smoke offline **NO
  EJECUTADO** (puerto 4174 sigue ocupado por un servidor ajeno). Tema oscuro no
  capturado: el CSS nuevo solo usa tokens existentes con variante oscura.
- **Reconexión/reinicio de la placa:** cada conexión serie nueva o `hello` con
  secuencia 0 inicia una sesión del dispositivo (`beginDeviceSession`): se reinicia
  solo la protección contra repeticiones y la partida conserva sus rondas. Las líneas
  pegadas a mano siguen sin mezclarse con Web Serial hasta «Reiniciar lectura».
  Tests TDD en adaptador, bridge y entrada (reconexión con puerto falso).
- Sin commit: falta `user.name` en git; decisión pendiente sobre las 110 capturas
  (15 MB) de `evidencias/ECO-401/ADR015-console-copy-20261208/`.

## ECO109-26 — sesión primaria única para entradas de dispositivo (gate 4), 2026-12-08

- `createPhysicalHostBridge` es ahora la sesión de `#physical-simulation`: un snapshot
  host aceptado (Web Serial o líneas pegadas) resuelve la ronda actual y bloquea el
  formulario, que queda como respaldo manual; cada ronda registra su origen
  (`manual`, `serial`, `pasted-lines`) y las condiciones aplicadas por la política. Se
  eliminó la segunda sesión `#device-physical-simulation`.
- Pruebas: TDD con 4 fallos previos esperados; Vitest 237/237, typecheck y build PASS;
  browser smoke PASS (marcadores obsoletos previos corregidos); contraste y enlaces
  PASS. Smoke offline **NO EJECUTADO**: puerto 4174 ocupado por un `serve:offline`
  previo a la sesión. Evidencia: [ECO109-26](../evidencias/ECO-109/ECO109-26-sesion-primaria-unica-2026-12-08.md).
- Sin hardware: solo fixtures, líneas pegadas y puerto serie falso. El usuario ya
  figura en `dialout` (`id -nG`, 2026-12-08), pero G1 sigue bloqueado por fotos,
  identificación de portadora y revisión desenergizada; no se abrió el puerto ni se
  flasheó. Cambios sin commit, a la espera de autorización del usuario.

## Rebaseline software-only histórica — pivote del usuario, 2026-12-03

- Por instrucción del usuario, el producto operativo es un juego cooperativo digital, local y offline, en un dispositivo, de seis rondas fijas. El esfuerzo se estimó en 60 horas dentro de 48–72; no es una medición de horas trabajadas. Alcance y gates en `docs/21_PLAN_SOFTWARE_ONLY_48_72H.md`.
- DOM es autoritativo; `src/main.ts` importa Phaser para una vista complementaria que no posee las reglas ni el estado de partida. Phaser sigue siendo dependencia del bootstrap actual. El flujo digital de hidro/batería, consecuencias, scorecard, recuperación y reinicio se completó y observó en navegador. ECO-401–405 están cerradas como gates de software; la evidencia no implica aceptación humana, teclado, ciencia, academia o hardware. Valores y resultados siguen provisionales.
- **Desajuste académico abierto:** Liga 4 exige juego de mesa + electrónica donde variables reales afecten la partida. Este pivote no lo satisface. G-ACA-01 se reabre; no consta aprobación del profesor. ADR-010 y decisiones históricas se conservan como historia.
- Los modelos, valores, salidas y umbrales continúan provisionales. No se han marcado completos gates científicos, hardware, estudio de usuarios ni aceptación híbrida.
- ECO-109/Web Serial queda fuera del flujo del jugador; únicamente diagnóstico opcional de software hasta cerrar el código asociado.
- El 2026-12-08 se observó el recorrido de teclado del jugador mediante eventos Playwright en la build local: foco, salto al contenido, confirmación, entrada inválida recuperable y reinicio. Esto no es evaluación humana/asistiva ni auditoría WCAG completa. Evidencia: `evidencias/ECO-105/browser-qa/keyboard-qa-2026-12-08.md`.
- Los checks frescos aportados para este corte se enumeran en la sección “ECO-401–405 — partida digital local, 2026-12-03” y en `evidencias/ECO-401/software-game-2026-12-03.md`. Esta actualización es documental; no se reejecutaron tests de producto, build ni navegador.

## ECO-108 / ECO-109 — USB CDC detectado, preflight sin grabación (2026-12-08)

- El equipo anfitrión detectó una interfaz USB Serial/JTAG genérica Espressif
  `303a:1001`, `/dev/ttyACM0` (`cdc_acm`). Este identificador no autentica la
  portadora `V1711`, el SoC concreto, el conector utilizado ni el cableado.
- El perfil Arduino anterior tenía `CDCOnBoot=default` (`Serial` en UART0 para
  ESP32-C6 genérico), incompatible con el intercambio JSONL por el USB nativo
  observado. `firmware/esp32-c6/arduino/ecogrid_c6/sketch.yaml` ahora usa
  `CDCOnBoot=cdc`; no se modificaron los GPIO ni el perfil de luz `pending`.
- Se recuperó Arduino CLI 1.6.0 oficial con SHA-256 cotejado en un directorio
  temporal. La compilación del perfil CDC para el target genérico pasó (295426 B
  flash / 15352 B RAM), con advertencias en cabeceras ESP-IDF empaquetadas.
  Firmware host: 11 checks, parser 38/38, barrido 16; salida host: 17 escenarios;
  runner 4/4; referencias host 101/101; typecheck PASS; Vitest 232/232.
- **SIN FLASH NI PRUEBA EN PLACA:** el usuario de esta sesión no pertenece a
  `dialout` y `/dev/ttyACM0` es `root:dialout` con modo `0660`; no se abrió el
  puerto ni se cambiaron permisos. Tampoco se verificaron físicamente la revisión
  de la placa, el esquema desenergizado, los límites de GPIO ni el montaje. El
  sketch configura pines de salida al arrancar: la conexión USB y la compilación
  no autorizan su grabación. ECO-108/G1 y HW-BANK-01 siguen abiertos; ECO-109
  permanece EN CURSO. La LDR ausente mantiene bloqueadas las rondas originadas
  en firmware. Evidencia: [ECO109-25](../evidencias/ECO-109/ECO109-25-usb-preflight-2026-12-08.md).

## ECO202-1 — preparación del primer playtest humano digital

- `docs/22_PROTOCOLO_PLAYTEST_DIGITAL.md` contiene el guion, las reglas de
  moderación, las medidas exploratorias, la preparación local y la ficha vacía.
  El estado del playtest digital sigue `NOT_RUN`: no se han observado participantes.
- Esta futura sesión será distinta del recorrido técnico de navegador ECO-401 y
  del reporte parcial de juego en papel ECO-110. No satisface CA-02, no cierra
  ECO-202 y no demuestra balance, ciencia, aceptación académica, hardware ni
  accesibilidad asistiva. Tras la edición, `npm run test:docs-links` pasó 7/7;
  `npm run check:docs-links` reportó 134 Markdown, 43 enlaces y 0 rotos.

## ECO202-2 — UI responsiva, 2026-12-04

- **Estado:** EN REVISIÓN / VERIFICACIÓN PENDIENTE. El único ajuste de código de
  esta iteración está en `src/console/physicalSimulation.css`: los controles
  diagnósticos opcionales `#confirm-simulated-round` y
  `#reset-simulated-session` comparten fila a 390 px. Los controles principales
  del formulario del jugador permanecen sin cambios.
- La build de producción posterior al CSS pasó y emitió `index-DNIWcRPD.css` y
  `index-TtC40bdc.js`; conserva el warning de Vite del chunk Phaser de 1,255.23
  kB. `npm test` (232/232) y `npm run typecheck` pasaron antes del cambio CSS y no
  se repitieron después. Tras el cambio, `npm run test:contrast` pasó 1/1 y el
  frontend draft guard pasó limpio para el único archivo CSS.
- Playwright DOM fresco contra la build en `127.0.0.1:4181`: a 390×844 los
  controles diagnósticos comparten y=2887.6, miden 148.5×95 px cada uno y tienen
  12 px de separación, sin overflow de texto. Los botones reales de confirmar y
  reset del jugador comparten y=834 y miden 159.2×49 y 159.5×49 px. A 320×640,
  `clientWidth` y `scrollWidth` son 305 px; los diagnósticos siguen apilados.
  Con estrés DOM de espaciado de texto a 320 px permanecieron ambos en 305 px y
  los controles probados no desbordaron texto. A 1440×900 en tema oscuro ambos
  anchos son 1425 px, los botones reales del jugador miden 48 px de alto y los
  diagnósticos permanecen apilados. Fondo medido: claro `rgb(241,246,242)` y
  oscuro `rgb(7,24,23)`. La consola de producción reportó 0 errores.
- El detector no-reflow, con configuración Inter/radius, devolvió `[]` a 1440 y
  390 px. El modo con reflow falló con `Unexpected token ';'`; el mismo error se
  reprodujo en una fixture HTML mínima y se registra como fallo de herramienta,
  no del producto. `npm run test:browser-smoke` no se ejecutó porque el script
  escribe una captura y el usuario prohibió capturas. No se capturaron imágenes ni
  se intentó Tab. LSP no estuvo disponible porque el socket del daemon no llegó a
  ser accesible.
- Dos rondas independientes previas de revisión visual informaron `REVISE`; esta
  continuación no las reinicia ni representa aceptación. No acredita revisión
  visual final, playtest humano, criterio de ≤90 s, QA de teclado, auditoría WCAG
  completa, validez científica, hardware/LED, aprobación académica ni aceptación
  de diseño. ECO-202 permanece **PENDIENTE** por su criterio de playtest humano;
  ECO-201 permanece pendiente de hardware/LED y confirmación humana. No cambió
  decisión de producto ni ADR; ADR-014 sigue operativa. Informe:
  `evidencias/ECO-401/ECO202-2-final-20261204/ECO202-2-verification-20261204.md`.

## ECO-401–405 — partida digital local, 2026-12-03

- Omowright observó que `hydro=4` se rechazó y dejó ronda/historial en `1/0`. Se jugaron seis rondas con decisiones digitales de hidro y batería; el resultado provisional fue 92.74% de cobertura crítica y 90.83% total, “objetivos alcanzados” con criterio ambiental según el modelo provisional. Reset volvió a ronda 1 con historial vacío y una repetición idéntica produjo los mismos seis registros. Errores de consola: 0.
- Capturas: `ECO401-game-{start,invalid,completed,reset}-20261203.png`; traza: `omowright-trace-20261203-playthrough/`; informe: `evidencias/ECO-401/software-game-2026-12-03.md`.
- Checks reportados para la build/revisión del 2026-12-03: `npm test` 230/230; serial/entry focalizadas 13/13 en cuatro archivos; `npm run typecheck` PASS; `npm run test:host-references` 101/101; `npm run test:contrast` 11/11; `npm run test:docs-links` 7/7; `npm run check:docs-links` 133 Markdown, 42 enlaces y 0 rotos.
- `npm run test:browser-smoke` PASS en Chrome 158, viewport 390/320 sin overflow y 0 errores JavaScript. `npm run test:offline-smoke` exit 0: scan de 89 archivos actuales de source/config más 3 built, 8 solicitudes locales/data, 0 errores JavaScript y página visible 1000 ms tras cerrar el servidor.
- Build PASS con el warning existente de Vite por bundle Phaser de 1,253.94 kB. La LSP no estuvo disponible. Keyboard QA sigue `NOT_RUN` por la denegación previa de Tab; no se reintentó.
- Estos resultados cierran ECO-401–405 únicamente como gates de software. No acreditan comprensión o aceptación de jugadores, accesibilidad de teclado, balance, validez científica, aceptación del profesor, cumplimiento de Liga 4, USB real, sensores, firmware ejecutado, ni hardware/HIL. G-ACA-01 sigue reabierto y ECO-002 bloqueada.

## Registro histórico ECO-109 — Web Serial provisional, sin prueba en placa, 2026-11-25

- El test app genérico `esp32c6` compila con ESP-IDF v5.4.3 y desactiva UART/USB Serial-JTAG de consola. Evidencia: `evidencias/ECO-109/ECO109-21-idf-target-build.md`. No se cargó ni ejecutó firmware en una placa y G1 permanece abierto.
- ECO-105: el copy causal está integrado y observado. En `nmvj`, seis rondas mostraron explicaciones distintas por evento; se probaron consigna inválida, reset y batería auto con carga y descarga. Capturas post-cambio a 390px, 1440px y 1920px se inspeccionaron sin clipping/overflow. La captura 1920px se completó en el reintento autorizado. La revisión manual de teclado y la revisión humana UX siguen pendientes. Evidencia: `evidencias/ECO-105/browser-qa/connection-check.md`.
- `clangd` tampoco está instalado; LSP no verificado. No se instaló fuera del repositorio.

## ECO-109-22 — adaptación Arduino de código, 2026-11-25

- El usuario reporta que conectó la parte física descrita por el sketch; no hubo inspección independiente ni evidencia de banco en esta sesión. El sketch aportado no define entrada de luz y el usuario confirmó que no hay sensor de luz conectado.
- `firmware/esp32-c6/arduino/ecogrid_c6/ecogrid_c6.ino` adapta las entradas y pulsadores del sketch aportado al protocolo JSON Lines v1. Los GPIO y la configuración Arduino proceden del código del usuario; la portadora `V1711`, el pinout y el modo USB no están autenticados ni probados aquí.
- El encoder C++ acepta estados por campo y conserva byte a byte los formatos existentes de snapshots válidos y totalmente desconectados. El sketch siempre marca `lightProxy` como desconectado; el host elimina todos los valores y no resuelve rondas. Las lecturas de temperatura/control y los ciclos de batería/prioridad son provisionales y no sustituyen gates de banco ni calibración.
- Regresión de host: el stream parcial pasa el parser, pero la integración host queda desconectada, requiere reset y no llama al resolutor. No es serial en vivo, HIL ni una partida.
- `npm run test:firmware`, `npm run test:firmware:strict` y `npm run test:firmware:sanitized`: PASS, 11 checks C++, fixtures existentes byte-identical, parser 38/38 y barrido 16. `npm run test:firmware-runner`: 4/4; `npm run test:host-references`: 101/101; `npm test`: 213/213; `npm run typecheck`: PASS; `npm run build`: PASS con advertencia existente de chunk Phaser (1,247.52 kB); `GIT_MASTER=1 git diff --check`: PASS.
- **NO VERIFICADO:** el sketch no se compiló para Arduino porque `arduino-cli` no está instalado. No hubo flash, acceso a serial, energización ni prueba de placa. El daemon LSP fue inalcanzable. La luz no está conectada, ECO-109 sigue EN CURSO y G1/ECO-108 continúan abiertos.

## ECO-109-23 — calibración LDR candidata, comandos LED y build Arduino, 2026-11-26

- Se añadió GPIO0/ADC1_CH0 como candidato de LDR con perfil deshabilitado hasta contar con extremos oscuros/claros medidos y una versión de calibración. El cableado propuesto es 3V3 → LDR → nodo ADC → 10 kΩ → GND, más 0.1 µF del nodo a GND (capacitor no inventariado). GPIO0/J1 pin 8 aplica solo si la placa coincide con el esquema MuseLab `nanoESP32-C6 v1.0`; `V1711` no está autenticado.
- El firmware recibe comandos `output` v1 mediante ArduinoJson con JSONL acotado, esquema cerrado, secuencia host separada y lease de 3000 ms. El estado seguro apaga connection/supply, activa alertas y el parser se puede probar en host con un fake de Serial/GPIO.
- `arduino-cli` 1.6.0, core ESP32 3.3.4 y ArduinoJson 7.4.2 se instalaron en `node_modules/.cache/ecogrid-arduino/`. `npm run build:firmware:arduino` PASS con FQBN `esp32:esp32:esp32c6:FlashMode=dio,CDCOnBoot=default`; sketch 300,946 B de flash (22 %) y 15,248 B de RAM (4 %). `--warnings all` informó missing-field-initializers en headers ESP-IDF empaquetados; no se suprimieron.
- `npm run test:firmware:output`: 17 escenarios PASS con el parser de producción y ArduinoJson 7.4.2, incluido el fixture nominal host. Firmware host normal/strict/ASan+UBSan: 11 checks C++, fixtures byte-identical, parser 38/38, barrido 16; runner 4/4.
- El build es para el objetivo genérico, no autentica la portadora ni sus conectores. No hubo flash, acceso a puerto, energización, calibración, lectura LDR/DS18B20 real, HIL ni prueba de LED. El usuario confirmó que el LDR aún no está conectado; el perfil `pending` mantiene bloqueadas las rondas físicas. Evidencia: `evidencias/ECO-109/ECO109-23-arduino-light-output-build.md`.

## ECO-109-24 — transporte Web Serial de consola, 2026-11-25

- `src/infrastructure/serial/webSerialTransport.ts` solicita el puerto solo desde
  el botón del usuario, abre a 115200 baud como usa el sketch actual, encuadra
  chunks UTF-8 en líneas acotadas y libera reader/writer al cerrar. Las líneas
  completas de USB y las líneas pegadas llegan al mismo handler, adaptador
  canónico y puente físico host; la demostración independiente de seis rondas no
  se alteró.
- La UI presenta soporte/no soporte, selección cancelada, espera de primera trama,
  snapshot válido/inválido, error, cierre y desconexión. Durante selección o puerto
  abierto suspende procesamiento manual; una nueva sesión requiere reiniciar la
  lectura tras datos previos/desconexión.
- El host envía `output` v1 al abrir y cada 1000 ms, con secuencia separada, todos
  los campos LED y `supply=off`. Al cerrar normalmente intenta `connection=off`;
  ante unplug deja el lease firmware de 3000 ms actuar. El protocolo no tiene ACK.
- Regresión por puerto falso: bytes fragmentados/coalescidos, LF/CRLF, línea
  incompleta/excedida, error/cancelación, heartbeats, salida segura, fallo de
  cierre/escritura y unplug. La entrada de la app recorre seis confirmaciones
  por el mismo adaptador y puente: tests focalizados 15/15; suite `npm test`
  227/227; `npm run test:host-references` 101/101; parser LED 17 escenarios;
  typecheck PASS; check no-excuse y test-junk sin hallazgos; build PASS con chunk
  Phaser de 1,253.94 kB y warning de Vite sobre el umbral de 500 kB.
- Playwright MCP observó la build de Vite preview con un puerto Web Serial falso:
  selección desde el botón, baud solicitado 115200, seis snapshots por adapter y
  puente, heartbeat LED con suministro apagado y cierre seguro. Full-page oscuro
  a 390 y 1440 px; `scrollWidth` 375/1425 y cero errores JS. Evidencia: capturas
  `ECO109-24-serial-{empty,completed}-{390,1440}.png` y log `.playwright-mcp`.
  Esto no prueba el prompt real, enumeración del puerto, driver, baud físico, LED o
  USB; no se navegó teclado manualmente ni con tecnología asistiva. La revisión LSP
  no pudo ejecutarse porque el daemon fue inaccesible.
- No hay timeout de silencio host→firmware fijado. El manual exige evidencia de
  banco antes de elegirlo; con un puerto aún abierto y stream silencioso no se
  clasifica automáticamente una desconexión. Error del stream, fin y evento
  `disconnect` sí limpian valores. Evidencia: `evidencias/ECO-109/ECO109-24-web-serial.md`.
- **NO VERIFICADO:** no se conectó ni energizó la placa, no se usó el prompt real
  de puerto, no se recibió telemetría física, no se probó LDR/DS18B20 ni LED real,
  no hay calibración ni HIL. La LDR sigue ausente y el perfil `pending` mantiene
  bloqueadas las rondas originadas por firmware; ECO-109 y G1 siguen abiertos.

## ECO-303-2 — render A1 actualizado del póster, 2026-11-25

- El PDF se imprimió desde el HTML actualizado en una página A1 horizontal
  (`2383.92 × 1685.04 pt`) y se renderizó a PNG a 120 dpi. Se inspeccionó el
  resultado completo sin recortes ni páginas adicionales.
- La sección Web Serial describe la integración de software con datos falsos y
  aclara que USB físico, LEDs, calibración y HIL no están probados. El contenido
  científico permanece candidato/ficticio. Evidencia: `evidencias/ECO-303/poster-render.md`.
- ECO-303 sigue **PENDIENTE**: faltan resultados validados, revisión humana y
  ensayo del guion de demostración.

## ECO-105 — consola simulada provisional, 2026-11-24

- La consola incorpora un ejemplo ficticio de seis rondas con consigna hidro y modo de batería, resultados y reinicio; no recibe sensores ni representa un producto híbrido terminado.
- Sesión `nmvj`: se conservaron capturas anteriores y se generaron capturas full-page posteriores a 390px, 1440px y 1920px; la inspección visual no mostró clipping u overflow. Seis clics reales mostraron las seis explicaciones; el modo auto probó carga/descarga, el input inválido no avanzó y reset vació la historia. La captura full-page a 1920px se completó en el reintento autorizado. ECO-105 permanece EN CURSO, con verificación manual de teclado y revisión humana pendientes; esto no establece conformidad WCAG.
- Se corrigió la ausencia inicial de montaje del controlador en `src/main.ts`; la regresión de entrada ejercita seis snapshots y observa ronda y scorecard. `product-browser-smoke` ahora ejecuta build y Vite preview, evitando probar `dist` obsoleto. Una preview anterior al rebuild medía 443 px de scroll con viewport 390; la build actual pasa el smoke Chromium: flujo directo/host, seis rondas, rechazo de hydro fuera de rango, desconexión/reset, cero errores JS y no-overflow a 390/320 px. Capturas full-page 390 y 1440 inspeccionadas. `test:offline-smoke`: 8 solicitudes locales, 0 errores JS y canvas presente 1 s tras detener el servidor. Ninguno de esos checks es prueba de USB/HIL. Revisión humana UX y prueba en equipo objetivo pendientes.
- En una verificación anterior, Firefox a 500 px también observó seis snapshots resueltos, scorecard visible, rechazo de setpoint fuera de rango sin avance, desconexión y reset. La validación móvil final actual está en Chromium a 390/320 px; ninguna de las dos demuestra USB, sensores ni firmware.

## ECO-003 / ECO-102 — integración de software provisional, 2026-11-24

- `createPhysicalRoundSession` combina generación, batería y scorecard en seis rondas con escenarios inyectados; propaga temperatura y energía de batería y rechaza decisiones inválidas sin avanzar. La consola simulada lo consume; no usa sensores ni serial y no demuestra partida híbrida.
- El límite numérico PV considera tanto la pendiente convectiva como la dependencia de potencia eléctrica con temperatura; el límite 0,1 es una regla provisional de resolución de Euler, no una garantía de estabilidad física o aceptación científica.
- Prueba focalizada de rondas: 4/4; generación: 21/21. Revisiones humanas, calibración, hardware y validación científica siguen pendientes.

## ECO-103 / ECO-106 — componentes provisionales, 2026-11-24

- `src/simulation/batteryDispatch.ts` despacha generación, cargas críticas y batería con eficiencias, límites de energía y potencia, vertimiento y modos provisionales. `idle` mantiene SOC y sigue distribuyendo el bus; `charge` alinea el modo host sin descargar. Parámetros suministrados por el llamador; no se modelan pérdidas de red. Los parámetros son ficticios, sin calibración.
- La scorecard canónica se trasladó a `src/application/scorecard/`; `tools/game-scorecard/scorecard.mjs` la reexporta para conservar sus consumidores. Las tres dimensiones y umbrales inyectables siguen provisionales.
- Batería y scorecard están cubiertas por la suite completa; sus contratos y umbrales continúan provisionales, sin validación científica ni revisión humana.

## ECO-109 — serialización C++ host, 2026-11-24

- El usuario confirma ESP32-C6 como SoC objetivo. Se consultó la guía oficial ESP-IDF v5.4.3 para `set-target esp32c6`; el test app genérico compila para ese SoC sin identificar la placa portadora ni asignar pines.
- `firmware/esp32-c6/idf_test/` incluye el encoder y las aserciones C++ existentes. `npm run test:firmware:esp32c6` compiló bootloader y app con ESP-IDF v5.4.3/GCC 14.2.0; no se flasheó ni ejecutó en placa. Desactiva las consolas UART y USB Serial/JTAG. La instalación temporal del toolchain está en `node_modules/.cache/` ignorado.
- El parser rechaza un objeto JSON repartido en múltiples líneas; el adaptador limpia los valores anteriores y recupera con la secuencia esperada. Se conserva el terminador CRLF.
- El núcleo C++ serializa `hello`, snapshot `disconnected` y snapshot `inputs` con números finitos y tags cerrados. `npm run test:firmware`: diez checks C++, fixtures disconnected/nominal byte-identical y parser canónico 38/38 PASS; perfiles strict/sanitized host y runner 4/4 PASS. La compilación target está registrada por ECO109-21; USB real, ejecución en placa y G1 siguen pendientes.
- `npm run test:host-references`: 101/101 PASS; el stream JSON Lines multilínea inválido falla cerrado y la siguiente secuencia válida se recupera.

## ECO-109 — puente software provisional, 2026-11-24

- `createPhysicalHostBridge.ts` recibe snapshots normalizados del adaptador; exige rangos de temperatura °C, fracción hidro, bandas de proxy→escenario y factores por prioridad provistos por la llamada. La banda elige una irradiancia supuesta, no calibra un sensor.
- El límite de edad cuenta desde recepción local hasta confirmación. El protocolo no contiene timestamp de adquisición, por lo que no acredita frescura del sensor.
- Una ronda se resuelve en una sesión candidata reconstruida desde opciones e historial; el estado físico cambia solo tras confirmación válida. Desconexión bloquea hasta `reset()`, que reinicia sesión y secuencia juntas. La consola consume el puente solo desde JSON Lines pegadas manualmente; no abre serial ni se conecta a la placa.
- Tests focalizados de bridge y despacho: 43/43 PASS; suite completa 213/213 PASS. Typecheck y build PASS; build conserva warning de bundle >500 kB. Una mutation proof retirando el reemplazo de sesión produjo los dos fallos esperados en las pruebas de selección de banda; el cambio se restauró.

## ECO-102 / ECO-003 — primer corte histórico, 2026-11-24

- `src/simulation/hydro.ts` implementa caudal ecológico, pérdidas y potencia; `pv.ts` potencia y Euler térmico; `generationTick.ts` integra generación en kWh para un intervalo simulado. Son funciones aisladas, no conectadas al reloj, bus, sesión, sensores o UI.
- Entradas y salidas SI nombradas por unidad; rechazo explícito de entradas inválidas, overflow, balance PV incompatible y paso térmico con `dt*h*A/C > 0.1`. Este umbral es una decisión conservadora provisional de desarrollo, no prueba de estabilidad general ni parámetro validado. Sin inversor, pérdidas adicionales ni calibración de sensores.
- `tests/generationModels.test.ts` cubre vectores de docs/02, conservación de caudal, calor, noche, escasez, errores y conversión de energía. `npm test`: 152/152; `npm run typecheck`: PASS; `npm run build`: PASS con advertencia conocida de chunk >500 kB.
- La skill `modelo-fisico` no está disponible; AGENTS permite temporalmente el contrato candidato de `docs/02` y sus fuentes/límites sin recrear el recurso. ECO-002 sigue bloqueada; revisiones humanas y científicas al gate final según ADR-013. No se tocó hardware ni se aplazaron sus controles de seguridad.
- Próximo paso: integrar reloj, bus/batería y ciclo de rondas solo con contratos y entradas explícitos; efectuar después la validación humana independiente. El MVP híbrido aún no está completo.

## ECO-003 — inicio parcial histórico, 2026-11-24

- `src/simulation/fixedStepClock.ts` calcula ticks de paso fijo y resto en milisegundos de tiempo real; conserva el resto en pausa, rechaza entradas inválidas y desbordamiento. No ejecuta ticks ni define el tiempo simulado o modelos físicos.
- `tests/fixedStepClock.test.ts` cubre casos normales y límites. En el primer intento, `npm run test -- tests/fixedStepClock.test.ts` y `npm run test` fallaron por ausencia de `vitest`; `npm run typecheck` y `npm run build` fallaron por ausencia de `tsc` y `vite`, y LSP no estaba disponible. Entonces no se instalaron paquetes.
- Posteriormente, en esta sesión, `npm ci --ignore-scripts --no-audit --no-fund` instaló 39 paquetes; `npm run test` pasó 135 pruebas en 9 archivos, `npm run typecheck` pasó y `npm run build` pasó con advertencia de chunk >500 kB. La prueba focalizada pasó 19 casos y las referencias host 100; los diagnósticos LSP de ambos archivos TS no mostraron errores.
- En el primer intento Node v26.13.1 ejecutó tres comprobaciones directas: acumulación, pausa y rechazo de NaN, PASS. Esas comprobaciones no sustituyen la suite ni el typecheck posteriores.
- El skill `modelo-fisico` está ausente; no se implementaron ecuaciones ni modelos físicos. ECO-003 sigue en curso; ECO-002 permanece bloqueada. Al disponer del skill auténtico, continuar los modelos y conservación. Revisiones humanas y validación científica independientes siguen pendientes para el gate final; seguridad previa al hardware no se aplaza.

## Relevo vigente — dirección híbrida seleccionada (2026-12-08)

- ADR-015 retoma como objetivo el juego de mesa + electrónica de Liga 4. El usuario
  seleccionó esta dirección; no consta aprobación docente. G-ACA-01 permanece
  abierto, y la integración real no está verificada.
- ECO-401–405 acreditan solo la rebanada digital de software; el puente de host y
  Web Serial siguen separados del flujo físico principal. ECO-108/G1, ECO-109
  físico, ECO-110 y ECO-107 siguen abiertos; ECO-002 continúa bloqueada para
  validación científica.
- Siguiente gate: el usuario debe ejecutar la configuración local de `dialout`,
  cerrar sesión y volver a entrar, y aportar fotos de la placa y del cableado con
  la alimentación desconectada. Con ese material se podrá cotejar la portadora y
  el esquema antes de una prueba de banco o flash. No compartir contraseña.
- ECO-105 completó el 2026-12-08 un recorrido de teclado simulado por Playwright
  en la build local; no es evaluación humana/asistiva ni WCAG. Evidencia:
  `evidencias/ECO-105/browser-qa/keyboard-qa-2026-12-08.md`.

## ECO202-2 — corte histórico de UI del 2026-12-04; nota posterior de teclado

**Registro del corte:** ECO202-2 estaba **EN REVISIÓN / VERIFICACIÓN PENDIENTE** tras el
ajuste CSS limitado de los controles diagnósticos opcionales. ECO-201 y ECO-202
estaban **PENDIENTES**; en ese corte el pivote software-only no satisfacía la
integración híbrida académica.
**Evidencia y límites del corte:** ECO202-2 conserva la verificación DOM previa como evidencia
limitada. En el corte del 2026-12-04 no se capturaron imágenes ni se intentó Tab
por la instrucción vigente entonces; las dos revisiones visuales previas que
informaron `REVISE` se preservan y no se consideran resueltas. Tras la nueva
autorización del usuario, el 2026-12-08 se ejecutó en Chromium mediante Playwright
un recorrido de teclado para foco, salto al contenido, confirmación, rechazo
recuperable y reinicio; el recorrido observado pasó y no produjo errores de
consola. Esto verifica key events y estados del DOM, no una persona usando teclado
físico, lector de pantalla, comprensión de jugadores ni conformidad WCAG. La
evidencia está en `evidencias/ECO-105/browser-qa/keyboard-qa-2026-12-08.md`.
ECO-202 requiere playtest humano cronometrado para comprobar aprendizaje en ≤90 s;
ECO-201 mantiene pendientes hardware/LED y confirmación humana. La validación
científica e integración física siguen pendientes; ECO-002 permanece BLOQUEADA y
G1 abierto. En ECO-002 se añadieron
SRC-022/023/024 y PROV-019/020/021 bajo la autorización metadata-only ACCESS-003;
`ECO-002-GATE-20261122-03` conserva el bloqueo por revisión humana, reconciliación
W/kW y fronteras hidro, selección/aplicabilidad PV y revisión ambiental.
`docs/11_INVESTIGACION_Y_FUENTES.md` ahora resume el alcance de esas fuentes sin
promover los valores ficticios del escenario. Se añadieron overlays de evidencia
a modelos, pruebas, trazabilidad académica y criterios de aceptación; el gate no
cambió y esos criterios no se declaran científicamente aceptados.
El paquete `evidencias/ECO-002/validation/final-human-review-checklist-2026-11-22.md`
concentra las revisiones humanas pendientes y sus entregables; no asigna personas
ni altera el gate.
Por ADR-013, la validación científica independiente y la aceptación integrada
se difieren hasta completar el MVP y antes de la entrega académica. El prototipado
puede avanzar con modelos marcados provisionales; siguen vigentes controles de
seguridad, validación de entradas y límites previos al uso de hardware.
**Inventario físico reportado; integración del objetivo híbrido pendiente:** el usuario reportó SoC ESP32-C6, placa `Nano ESP32-C6 V1.0`/`V1711` y componentes de la BOM. Se encontraron fuentes candidatas de MuseLab (dual USB-C/CH343) y una variante diferente de UNIT Electronics; no se confirmó cuál coincide con la unidad. No hay inspección física cotejada, pinout adoptado, firmware cargado, calibración, USB integrado, tablero protegido, carcasa ni pruebas HIL. El objetivo híbrido está seleccionado, pero estos componentes aún no forman un producto integrado.
**Herramientas verificadas aquí:** Node `v26.9.0`, npm `11.19.1`, Git `2.55.0` y OpenCode `1.19.3` respondieron durante ECO-001. ADR-005 adopta Phaser `3.90.0`, Vite `8.3.5`, TypeScript `7.0.2` y Vitest `5.0.5`; Chrome headless `156.0.8078.47` verificó tanto el spike histórico como el bootstrap productivo local, con los límites registrados en ECO-101/ECO-105.

## Lo que está decidido
- EcoGrid: Ciudad al Límite; Liga 4; juego cooperativo de mesa con electrónica y consola local secundaria.
- Integración de termodinámica + mecánica de fluidos + electrónica + ambiental.
- MVP de cuatro semanas: PV térmico, hidro de pasada, batería/bus y seis rondas en 8–12 minutos.
- Stack de consola secundaria: TypeScript, Phaser 3, Vite y Vitest en versiones exactas; Playwright fuera del primer corte.
- El 2026-10-27 se aprobó la BOM separada como objetivo de preparación para
  ECO-108, con presupuesto objetivo COP 83.000–90.000 más envío. No autoriza
  compra ni acredita posesión, recepción, calibración o prueba física.
- El 2026-11-08 se sustituyó el candidato Uno por un ESP32 genérico de 30 pines.
  Es una decisión documental: identidad exacta, pinout, USB, costo y evidencia
  física siguen pendientes.
- El 2026-11-15 el usuario identificó la unidad disponible como `Nano ESP32-C6
  V1.0`, marca `V1711`, y reportó componentes físicos. La publicación comercial
  no expuso ficha sin login; pinout, revisión eléctrica y USB siguen pendientes.
- Investigación pública de identificación: el repositorio de MuseLab
  `wuxx/nanoESP32-C6` describe un diseño ESP32-C6-WROOM-1 con CH343 y dos USB-C;
  un issue menciona la cadena `V1.0 V1711`, pero no es evidencia del fabricante ni
  identifica la unidad del equipo. UNIT Electronics publica además un PULSAR C6
  distinto con una sola interfaz USB-C y circuito de batería. No se atribuye ninguna
  de estas variantes a la placa reportada hasta cotejar fotos de ambas caras,
  marcajes, conectores y componentes. G1 sigue abierto y no se energizó hardware.

## Lo que sigue pendiente
- Inventario real, datasheets aplicables, presupuesto final y componentes disponibles; existe una [BOM candidata](19_BOM_ECO_108.md), no una selección física.
- Responsables, fechas, acceso a fabricación y dimensiones/materiales del tablero.
- Integrar comportamiento de producto: la build estática ya fue verificada sin dependencia de Internet mientras la sirve un HTTP local, pero no acredita gameplay ni integración híbrida.
- Referencias bibliográficas de parámetros físicos específicos y calibración.
- Validar mediante playtesting reproducible y revisión ambiental los umbrales y
  la semántica de indisponibilidad natural de ECO-004; la estructura sin pesos
  ya fue adoptada, pero no acredita balance.
- Ejecutar banco, firmware/protocolo, calibración, montaje y seguridad; hoy son planes, no evidencia.

## Gate humano inmediato — G1

El usuario reportó inventario real, incluida la unidad `Nano ESP32-C6 V1.0`/`V1711` y una sonda DS18B20 de 2 m. ECO108-1 preparó una BOM candidata, ECO108-2 dejó [formularios vacíos](../evidencias/ECO-108/README.md), ECO108-3 separó [hechos visibles y pendientes](../evidencias/ECO-108/preparacion-referencias-2026-11-03.md), ECO108-4 registró la antigua elección de 1 m y ECO108-5 adoptó el ESP32 genérico previo. El próximo gate exacto es inspeccionar referencias/cantidades, autenticar documentación de placa y sonda, identificar funciones USB y pinout, y decidir host, responsables y fechas. Luego se completa esquema desenergizado, pinout versionado y banco incremental con evidencia observada. G1 no está cerrado. ECO-109 avanzó sólo en C++ host; ECO-110 sigue pendiente.

## Últimos cambios y pruebas
- El kit declaró documentación, agentes, skills, comandos y datos de referencia, pero `.opencode/` continúa ausente. No se han ejecutado tests del producto híbrido; las pruebas actuales del bootstrap cubren sólo metadata y configuración pura, además de las referencias aisladas existentes.

### ECO-006/ECO-301 — pitch comercial y rebaseline de 14 días

- `entregables/pitch/pitch-ecogrid.pdf` contiene siete páginas 16:9 centradas en
  vender la idea: problema, fantasía, flujo, decisiones, diferenciadores y
  promesa. No incluye ecuaciones, estado técnico ni cronograma.
- `entregables/pitch/guion-pitch.md` tiene 626 palabras y respuestas comerciales;
  falta ensayo y revisión humana, por lo que ambas tareas quedan **EN REVISIÓN**.
- La primera versión académica/técnica se conserva con sufijo `-tecnico` como
  respaldo, no como presentación recomendada.
- Chrome headless generó el PDF comercial de 2.407.416 bytes; `pdfinfo` observó siete
  páginas de 960 × 540 puntos, PDF 1.4, sin cifrado, formularios ni JavaScript.
  La inspección visual y `pdftotext -layout` no mostraron páginas extra ni
  contenido cortado.
- `docs/20_PLAN_MVP_14_DIAS.md` sustituye operativamente el plan de cuatro
  semanas y fija D0–D14, gates, alcance excluido y evidencia diaria.
- Este corte no desbloquea ECO-002 ni acredita firmware en placa, sensores,
  serial real, tablero, HIL, seguridad física o playtesting.

### ECO110-1 — prototipo imprimible de flujo

- `entregables/prototipo-mesa/prototipo-ecogrid.pdf` contiene ocho páginas A4
  horizontales: tablero provisional, seis cartas en el orden canónico y guía
  rápida de diez pasos.
- Las cartas usan las claves `base-demand`, `high-temperature`, `low-river`,
  `demand-peak`, `reduced-light` y `seeded-combination`, sin inventar efectos
  numéricos, umbrales o balance.
- Todas las páginas rotulan que son un prototipo sin balance definitivo; la guía
  permite ensayo en papel, no acredita modelos, hardware, calibración o HIL.
- Chrome headless generó un PDF de 220.280 bytes; `pdfinfo` observó ocho páginas
  A4 horizontales, PDF 1.4 y sin JavaScript. La inspección visual no mostró
  contenido cortado.
- `entregables/prototipo-mesa/fichas-ecogrid.pdf` añade 24 fichas visuales y
  diez marcadores de decisión para ensayos en papel, sin atribuirles kW, kWh,
  m³/s o porcentajes.
- ECO-110 permanece **PENDIENTE**: faltan prueba cronometrada y estructurada,
  dimensiones finales, montaje, controles reales, LEDs, carcasa, cableado fijo
  y seguridad observada.

### ECO110-PT-20261118-01 — primera prueba reportada en papel

- El usuario reportó dos participantes y finalización de las seis rondas con
  “buenos resultados”.
- No se registraron duración, dificultades, experiencia previa, pausas,
  comprensión en 90 segundos, resultado por ronda ni hash del material usado.
- La evidencia queda en
  `evidencias/ECO-110/playtest-papel-2026-11-18.md` como `REPORTED_PARTIAL`, no
  como PASS independiente.
- El reporte permite afirmar únicamente que dos personas recorrieron el flujo
  completo. No acredita balance, duración de 8–12 minutos, ciencia, hardware,
  HIL, seguridad o cierre de ECO-110.

### ECO110-2 — hoja de observación de flujo

- Se preparó una hoja `NOT_RUN` con guion de 90 segundos, tiempos de seis rondas,
  preguntas, pausas, intervenciones y comentarios cualitativos.
- Registra hashes del PDF de tablero/cartas y del PDF de fichas; los cuatro
  archivos del prototipo pasaron `sha256sum -c` el 2026-11-22.
- Es una observación de usabilidad del papel, separada del paquete de scorecard
  ECO-004. No demuestra comprensión universal, duración objetivo, balance,
  ciencia, hardware ni seguridad; ECO-110 sigue **PENDIENTE**.

### ECO109-1 — núcleo C++ del protocolo seguro

- `firmware/esp32-c6/` implementa serialización C++17 sin dependencias para
  `hello` y un snapshot `disconnected` que elimina los seis valores.
- Usa buffers del llamador, limita `calibrationVersion` y falla cerrado si el
  buffer o identificador no son válidos.
- Compilación host con `-Wall -Wextra -Werror -pedantic`: 4/4 PASS; el stream
  C++ coincide byte a byte con el fixture versionado y el parser/adaptador Node
  conserva 27/27 PASS.
- No configura Arduino, GPIO, USB, baud, ADC, OneWire, LEDs o SW761. ECO-109
  queda **EN CURSO** y requiere documentación de placa y banco antes del wiring.

### ECO109-2 — verificación host reproducible

- `npm run test:firmware` compila el núcleo con `g++ -std=c++17` y warnings como
  errores, ejecuta 4 checks C++, compara byte a byte el flujo con el fixture y
  valida ambas líneas con el parser Node canónico.
- Resultado observado: `ECO109_HOST_VERIFICATION=PASS compiler=g++17
  unit_tests=4 fixture=byte-identical parser=2/2`; compilador `g++ 13.3.0`.
- El binario temporal se crea en un directorio único del sistema y se limpia
  incluso cuando falla el comando. No instala paquetes npm.
- Esta verificación host no equivale a compilación Arduino, carga a placa, USB,
  sensores, calibración, banco o HIL. ECO-109 sigue **EN CURSO**, ECO-002
  **BLOQUEADA** y G1 sin cerrar.

### ECO109-3 — límites del serializador host

- Las pruebas C++ validan que ambos tipos de mensaje representen
  `uint32_t` máximo (`4294967295`) sin convertirlo en valor negativo.
- Capacidad igual al largo del texto falla de forma cerrada porque no cabe el
  terminador NUL; largo + 1 sí funciona, para `hello` e `inputs/disconnected`.
- `npm run test:firmware`: 5/5 pruebas C++, fixture byte-identical, parser 2/2;
  compilación C++17 con `-Wall -Wextra -Werror -pedantic`: PASS.
- Esto no verifica la placa, Arduino, USB/UART, GPIO, calibración o física.

### ECO109-4 — escritura acotada en capacidad insuficiente

- Ambos encoders se prueban con una estructura que contiene bytes centinela
  antes y después de un buffer de 16 bytes. Al pasar esa capacidad insuficiente,
  los centinelas permanecen intactos y el primer byte del buffer queda NUL.
- La prueba es una regresión host de límites de escritura; no reemplaza sanitizers,
  análisis del compilador de placa ni pruebas físicas.

### ECO109-5 — límite del identificador de calibración

- Ambos encoders aceptan 32 caracteres ASCII permitidos y rechazan 33, limpiando
  el primer byte del buffer al fallar. Se verifica también puntuación permitida
  (`-_.`) y rechazo de salto de línea para prevenir inyección de otra línea.
- Es solo un límite de seguridad del identificador; no define valores, unidades,
  método ni validez de calibración.

### ECO109-6 — interoperabilidad del parser en límites

- El ejecutable C++ emite `hello` e `inputs/disconnected` con secuencia/uptime
  `4294967295` y `calibrationVersion` de 32 caracteres.
- El runner valida esas dos líneas límite con `parseLine` además de las dos líneas
  nominales/fijadas por fixture; se comprueban tipo, campos límite y aceptación.
- Resultado local: ver evidencia ECO109-6. Esto no implica serial físico.

### ECO109-7 — limpieza ante falla del compilador

- Pruebas Node aíslan `TMPDIR`/`TMP`/`TEMP` y `PATH`; cubren éxito, `g++` ausente
  y un compilador stub que sale con código 23. El directorio temporal de
  compilación queda vacío en las tres rutas.

### ECO109-8 — argumentos nulos y capacidad cero

- Ambos encoders rechazan `calibrationVersion == nullptr` y dejan NUL el primer
  byte cuando sí hay espacio para limpiar la salida.
- Con capacidad cero, fallan sin modificar el destino no nulo; también rechazan
  un destino nulo. La prueba valida el contrato de argumentos en host.

### ECO109-9 — sanitizers host opcionales

- `npm run test:firmware:sanitized` compila con AddressSanitizer y
  UndefinedBehaviorSanitizer; repite las cinco funciones C++, fixture y cuatro
  mensajes parseados.
- El modo normal permanece sin dependencia de runtimes sanitizers. La evidencia
  solo aplica al compilador/host observado; no es prueba de placa ni de seguridad
  eléctrica.

### ECO109-10 — argumentos CLI desconocidos

- El ejecutable C++ de host sale con código 2, sin ejecutar las pruebas nominales,
  y escribe una línea de uso a stderr para argumentos no reconocidos.
- El runner valida código, stdout vacío y texto exacto de uso. No se agrega ningún
  comando de dispositivo ni se altera el protocolo JSONL.

### ECO109-11 — barrida numérica determinista

- El ejecutable emite 16 pares de mensajes con secuencias desde transiciones
  decimales (`9/10`, `99/100`, etc.) hasta `UINT32_MAX`; uptime recorre los mismos
  valores en orden inverso.
- El parser Node valida las 32 líneas y el runner contrasta tipo, secuencia,
  uptime e identificador de cada mensaje. Continúa siendo evidencia host.
- `npm run test:firmware` y `npm run test:firmware:sanitized` reportaron
  `parser=36/36 numeric_sweep=16`; runner cleanup 3/3, Vitest 104/104,
  typecheck y `git diff --check` también pasaron.
- El test limpia su propio sandbox en `finally`; no depende de instalar paquetes
  ni ejecutar hardware.

### ECO109-12 — enteros JSON dentro del rango seguro

- `sequence` y `uptimeMs` requieren `Number.isSafeInteger` y valor no negativo;
  el parser acepta `Number.MAX_SAFE_INTEGER` y rechaza el siguiente entero.
- Los errores conservan una secuencia solo si es segura y no negativa; para una
  secuencia fuera de rango o negativa responden con secuencia `0`.
- Este límite evita pérdida de precisión en JavaScript y no declara un máximo
  uint32 para el contrato general ni cambia la política de secuencia del equipo.
- Prueba focalizada 4/4, Vitest total 106/106 y typecheck PASS; firmware host,
  ASan/UBSan y limpieza del runner también pasan según el último corte.

### ECO304-1 — operación local estricta

- Un servidor Node sin dependencias comparte preflight, identidad SHA-256, health y
  entrega loopback entre el comando operador y el smoke offline.
- Los commits `7e8dc7e` y `e0ff990` registran la implementación y su evidencia:
  suite focalizada 19/19 y suite Node combinada 195/195 PASS. El snapshot inmutable
  limita la build a 256 archivos, 64 MB totales y 32 MB por archivo.
- ECO304-3 encontró y cerró una fuga de encapsulación: el mapa `Map` mutable ya no
  aparece bajo un símbolo enumerable del resultado congelado; queda en un
  `WeakMap` privado. La regresión del objeto público pasa; no es aislamiento frente
  a atacantes con acceso al mismo proceso.
- La build sigue siendo explícita y ECO-304 continúa **PENDIENTE**: falta el
  recorrido humano en el equipo objetivo y el ensayo de stand.

### ECO-104 — referencia parcial del ciclo de rondas

- **Resultado:** referencia Node ESM aislada en `tools/round-lifecycle/` para un
  manifiesto cerrado de seis rondas, snapshots normalizados, confirmación única,
  resolutor sintético inyectado, historial inmutable y terminación explícita.
- **Estado:** ECO-104 continúa **PENDIENTE**. La referencia no prueba solvencia,
  balance, duración, gameplay, física, hardware ni integración de producto.
- **Corrección ECO104-4:** un verificador independiente bloqueó `a0ac3ca` por
  accessors/TOCTOU, reentrada, profundidad no acotada, regresión de secuencia y
  schemas cerrados eludibles. La corrección usa captura acotada por descriptores,
  guardia de resolución y secuencias estrictamente crecientes.
- **Evidencia local corregida:** suite focalizada 41/41 PASS; suite conjunta
  135/135 PASS; probes adversariales cerraron los cinco hallazgos sin errores
  nativos; `git diff --check` PASS. ECO-104 no se promueve.
- **Segunda corrección ECO104-5:** la guardia ahora cubre captura, validación,
  resolución y captura de resultado con limpieza `finally`; las opciones del
  constructor se capturan como cuatro propiedades de datos propias, enumerables
  y exactas. Suite focalizada 52/52 PASS y conjunta 146/146 PASS; los probes
  acotados confirman cero llamadas anidadas al resolutor, máximo seis entradas,
  retry tras fallo de captura y límites antes de materializar descriptores.
- **Composición ECO104-6:** `tools/round-host-integration/` importa las dos APIs
  existentes; sólo `confirm(token)` entrega el snapshot normalizado al ciclo.
  Invalidez, valores obsoletos, replay y desconexión no avanzan; la desconexión
  exige una instancia nueva. Suite focalizada 14/14 y conjunta 160/160 PASS.
  Es evidencia local aislada, no gameplay, serial, HIL ni integración de producto.
- **Corrección ECO104-7:** una guardia síncrona común rechaza reentrada de
  `ingest`/`confirm`/`disconnect`, valida líneas no string antes del adaptador y
  bloquea toda mutación tras requerir reset. Suite focalizada 18/18 y conjunta
  164/164 PASS; probes acotados preservaron adaptador, ciclo y límite de seis.
  ECO-104 continúa pendiente y el harness sigue sin ser producto ni hardware.
- **ECO104-8:** el manifiesto usa seis claves semánticas provisionales en el orden
  documental. Las pruebas cubren orden, unicidad, replay y entrega secuencial al
  resolutor: ciclo 53/53, integración 18/18 y suite conjunta 165/165 PASS. No se
  implementaron efectos, valores, balance ni integración de producto.

### ECO108-4 — variante de sonda elegida

- **Decisión humana:** variante de 1 m para la sonda DS18B20 de tres
  conductores previamente seleccionada.
- **Límites:** la elección no atribuye precio, stock, envío, pinout, fabricante,
  posesión, compra, recepción, calibración, tiempo de respuesta, USB ni HIL.
- **Gate:** autorización de compra y G1 permanecen abiertos; primero se revalidan
  la variante de 1 m, el total y los datos comerciales aplicables.
- **Estado posterior:** el inventario del 2026-11-15 reporta una sonda disponible
  de 2 m; esta unidad sustituye la variante documental de 1 m para el banco futuro.

### ECO108-5 — candidato ESP32 provisional

- **Decisión humana:** ESP32 genérico de 30 pines para adquisición futura,
  reemplazando el Uno como candidato vigente.
- **Diseño permitido:** roles sin pines; señales y ADC dentro del rango candidato
  de 3,3 V; USB de entrada separado de lógica; pull-up DS18B20 al riel candidato.
- **Gate:** identificar placa/módulo/revisión y documentación aplicable, revisar
  esquema desenergizado, revalidar costos y autorizar compra. Sin firmware, banco,
  calibración o HIL; ECO-108/G1 abiertos y ECO-109 pendiente.
- **Estado posterior:** el usuario reportó `Nano ESP32-C6 V1.0`/`V1711`; todavía
  faltan autenticación documental, pinout, funciones USB e inspección eléctrica.

### ECO108-3 — referencias comerciales preparadas

- **Resultado documental:** una sonda DS18B20 y una LDR desnuda de 5 mm,
  10–20 kΩ a 10 lux, quedaron registradas como referencias de compra candidatas,
  una unidad de cada una. Las páginas son fuentes de vendedor, no datasheets.
- **Banco previsto:** DS18B20 alimentado con pull-up candidato de 4,7 kΩ; LDR
  sobre divisor candidato de 10 kΩ hacia retorno y nodo ADC intermedio. Valores,
  polaridad final, pinout, fabricante y calibración siguen pendientes de banco.
- **Fuente:** las páginas mostraron precios y stock generales, pero no se
  atribuyen a opciones comprables exactas. Además incluyeron contenido ajeno al
  catálogo; R17 exige autenticar toda fuente técnica antes de energizar.
- **Gates:** ECO-108/G1 permanecen abiertos; no hubo compra, recepción,
  inventario físico, firmware, USB, HIL ni prueba de hardware.

### ECO-004 — scorecard cooperativa en revisión

- **Resultado:** ADR-011 adopta cobertura crítica, cobertura total y
  cumplimiento ambiental como dimensiones separadas sin pesos. `6aa9af2` aporta
  la referencia y `11d325d` rechaza agregados no finitos (450 líneas, 2 paths).
- **Hallazgo y corrección:** el verificador independiente inicial bloqueó por
  overflow con dos rondas `Number.MAX_VALUE` (`Infinity`, coberturas `NaN` y
  victoria incorrecta). Tras el fix, devuelve `incomplete`, métricas `null` y
  `AGGREGATE_QUANTITY_INVALID`; la reverificación fue PASS sin bloqueantes.
- **Paquete de playtest:** ECO004-5 y ECO004-7 completadas; ECO004-6 parcial;
  ECO004-8/9/10 pendientes o bloqueadas. Los artefactos reales siguen `NOT_RUN`,
  sin resolver, thresholds, participantes, outcomes ni revisión inventada.
- **Correcciones del validador:** paquete `NOT_RUN` fail-closed, blockers exactos,
  resolver `null`, IDs/acciones canónicos, sin participantes/resultados/thresholds/
  ambiente, schema v1 cerrado con `UNKNOWN_FIELD` y `ready:false` incondicional.
- **Pruebas locales observadas:** scorecard+package 67/67 PASS; suite conjunta
  94/94 PASS; `git diff --check` PASS; tres JSON `PARSE_OK`. El fixture real usa
  `rep-1`/`rep-2` y los tests ya no normalizan esos IDs.
- **Revisión independiente:** dos verificadores previos bloquearon respectivamente
  por blockers/resultados/participantes/ambiente eludibles y por siete aliases o
  campos desconocidos. La auditoría independiente final no pudo ejecutarse por
  límite de uso del proveedor; **no** se declara PASS.
- **Entrega/revisión:** `stacked-to-main`, cuatro PR lógicos, sin ramas, push ni PR.
  PR 1 (450), PR 2 (414) y PR 3 (`727c36b`, 605 líneas, 2 paths) tienen
  `size:exception` autorizada; PR 4 contiene sólo documentación/evidencia actual.
  El assessment contra `cb89925` fue `risk: medium`, `executable_change`,
  `review_due: true`, `slice_budget_reached`.
- **Review nativo:** STATUS volvió a #4890:
  `intended_untracked_selection_required`; los submission tokens omitieron
  `base-ref`/`committed-only`. No se ejecutó la selección defectuosa y no existe
  aprobación ni recibo.
- **Límites:** no consume ECO-002 ni acredita umbrales oficiales, balance,
  ciencia, hardware o producto. La indisponibilidad natural sigue provisional.
  Por eso ECO-004 queda **EN REVISIÓN**, no HECHA.
- **Gates preservados:** ECO-002 sigue **BLOQUEADA**; ECO-108/G1 abiertos y
  ECO-109 **PENDIENTE**. `.codegraph/` y `.gitignore` siguen no rastreados y
  fuera de alcance; Engram no confirmó el registro de sesión.

### HOST-002 — adaptador host de referencia

- **Resultado:** referencia Node.js en `tools/host-adapter/`; consume JSON Lines
  dispositivo → host y elimina los seis valores ante invalidez, desconexión,
  error, secuencia incorrecta o dirección host → dispositivo.
- **Pruebas:** verificación independiente ordinaria PASS, sin hallazgos
  bloqueantes: `node --test tools/device-simulator/*.test.mjs
  tools/host-adapter/*.test.mjs` aprobó 27/27 y `git diff --check` pasó sin
  salida. El commit `c0a4380` agregó cobertura para tipo no soportado tras
  valores válidos, secuencias duplicada y reordenada, y determinismo de
  snapshots CLI de error.
- **Revisión nativa:** no disponible y sin aprobación ni recibo. Gentle AI 3.7.0
  perdió `base-ref`/`committed-only` al seleccionar archivos no rastreados y
  convirtió el rango de 20 paths en un candidato vacío; la ocurrencia quedó en
  [#4890](https://github.com/Gentleman-Programming/gentle-ai/issues/4890#issuecomment-6609495590).
  PR #5872 contiene el fix, pero fue fusionado después de v4.3.1 y todavía no
  existe una versión estable publicada que lo incluya.
- **Límites:** no es producto, firmware, serial real, calibración, timeout, retry,
  reconexión, electrónica ni HIL. ECO-109 continúa **PENDIENTE**.
- **Estado físico y local:** ECO-002 continúa **BLOQUEADA**; ECO-108/G1 siguen
  abiertos. `.codegraph/` y `.gitignore` permanecen no rastreados y fuera de
  alcance. Engram no confirmó el registro de sesión.
- **Rollback:** eliminar `tools/host-adapter/`, revertir la exportación inmutable
  de campos y retirar sus enlaces; ninguna ruta productiva depende del spike.

### BOOT-003 — simulador de protocolo sin hardware

- **Resultado:** parser JSON Lines v1 y CLI determinista en `tools/device-simulator/`, con escenarios nominal y desconectado, fixtures y pruebas Node.
- **Pruebas:** 8/8 pruebas `node:test`; escenarios generados idénticos a sus fixtures versionados; emisión nominal idéntica byte a byte; desconexión con seis valores `null`; stdin produjo `MALFORMED_JSON` y `UNSUPPORTED_VERSION`.
- **Límites:** no es firmware, serial real, calibración, electrónica ni dominio científico; los enums de batería/prioridad son provisionales de la herramienta.
- **Rollback:** eliminar `tools/device-simulator/` y sus enlaces documentales; ninguna ruta productiva o científica lo importa.

### ECO-101 — bootstrap productivo técnico cerrado (2026-11-22)

- **Resultado actual:** aplicación raíz con shell DOM accesible, escena Phaser mínima, configuración tipada y fronteras puras testeables. ADR-005 adopta Phaser `3.90.0`, Vite `8.3.5`, TypeScript `7.0.2` y Vitest `5.0.5`, con lockfile npm.
- **Checks del bootstrap:** typecheck sin diagnósticos, 2/2 pruebas Vitest y build completado; Vite conserva la advertencia de chunk minificado de Phaser mayor a 500 kB.
- **Spike histórico:** typecheck, 1 test y build pasaron; su harness inició Vite exclusivamente en `127.0.0.1:5173`, comprobó HTTP 200 y el marcador propio, y Chrome headless `156.0.8078.47` reportó `canvas=true`, PNG de `9967` bytes y `console_runtime_errors=0`.
- **Regresión RUNTIME-003:** una prueba Node ocupó primero el puerto con una respuesta HTTP 200 engañosa; `--strictPort` hizo terminar no-cero al harness sin informar PASS ni iniciar Chrome, y el puerto pudo enlazarse de nuevo al finalizar. El DOM y PNG conservaron sus hashes, por lo que no se incorporaron cambios de bytes.
- **Evidencia visual:** `evidencias/ECO-101/runtime-smoke/browser-smoke.png` (800 × 450) muestra el fondo verde azulado oscuro del canvas y el texto blanco centrado del spike; el DOM preservado contiene `<canvas`.
- **Prueba productiva BOOTSTRAP-002:** dos ejecuciones de Chrome headless `156.0.8078.47` observaron título propio, shell, texto de consola secundaria y canvas 960 × 540 mostrado a 764 × 432 bajo `#game-container`; ambas generaron la PNG 800 × 450 de 33.505 bytes y cero errores JavaScript en los canales CDP acotados. La regresión con impostor HTTP 200 falló antes de Chrome/PASS y liberó el puerto.
- **Prueba offline BOOTSTRAP-003:** una build limpia servida exclusivamente desde `dist/` en `127.0.0.1:4174` produjo ocho solicitudes locales/data exitosas, canvas 960 × 540 y cero errores. Tras apagar el servidor, shell/canvas persistieron 1.000 ms; scans de 19 fuentes/configs y tres artefactos built no hallaron referencias externas ejecutables. Traversal y puerto ocupado fallaron de forma segura.
- **Estado visible BOOTSTRAP-004:** el puerto productivo tipado se mapea a un view model inmutable y texto español explícito. El arranque declara sesión no disponible por fuente validada pendiente y bloquea confirmación; estados y combinaciones inválidas fallan cerrados.
- **Corrección BOOTSTRAP-005:** la verificación independiente bloqueó `aa8354a` por lecturas hostiles repetidas/TOCTOU, schema abierto, strings sin cota, contradicción `ready` y evidencia offline obsoleta. La corrección captura seis descriptores una sola vez, limita strings a 64 unidades de código y números a enteros seguros coherentes, y hace fail-closed las invariantes. Vitest 36/36, referencias 165/165, smokes navegador/offline y negativas pasaron; el scan offline observado fue 23+3 con ocho solicitudes locales/data y cero errores.
- **Contrato BOOTSTRAP-006:** el puerto exporta el conteo esperado de seis rondas; estados activos admiten sólo índices 0–5, completado exige `6/6/null` y el bootstrap no disponible conserva `0/0/null`. Conteos 5, 7 y `MAX_SAFE_INTEGER` fallan cerrados. Vitest 50/50, typecheck, build, smokes, referencias 165/165 y scans de capas pasaron; no se añadió transición, protocolo ni ciencia.
- **Promoción BOOTSTRAP-007/ECO104-9:** el lifecycle browser-neutral canónico se movió byte-idéntico a `src/application/round-session/`, con declaración estricta adyacente; tests y host usan esa única implementación. Lifecycle 53/53, integración 18/18, referencias 165/165, Vitest 52/52, typecheck, build y smokes pasaron; offline escaneó 26+3. No existe wiring desde consola/main ni cambio semántico.
- **Promoción HOST-003:** el parser JSON Lines v1 y el validador de secuencia canónicos viven en `src/infrastructure/device-protocol/`, con declaración estricta. El simulador conserva escenarios/CLI mediante una fachada y el adaptador importa directamente infraestructura. Protocolo+adaptador 27/27, integración 18/18, referencias 165/165, Vitest 54/54, typecheck, build y smokes pasaron; offline escaneó 29+3. No existe serial, hardware ni wiring de producto.
- **Promoción HOST-004:** el adaptador fail-closed canónico vive en `src/infrastructure/host-adapter/`, con declaración estricta y snapshots desacoplados; `tools/host-adapter/` conserva CLI/pruebas mediante una fachada y la integración importa infraestructura. Adaptador+integración 33/33, referencias 165/165, Vitest 56/56, typecheck, build y smokes pasaron; offline escaneó 32+3. No existe serial, timeout, retry, hardware ni wiring en `main.ts`.
- **Integración ECO104-10/BOOTSTRAP-008:** la composición adapter+lifecycle canónica vive en aplicación y un mapper puro produce snapshots aceptados por la consola. Fuente ausente espera entrada; una entrada fresca confirmada queda lista; una secuencia consumida exige otra; desconexión exige reset y seis rondas completan. Integración 18/18, referencias 165/165, Vitest 59/59, typecheck, build y smokes pasaron; offline escaneó 36+3. `main.ts` sigue sin fuente real o manifiesto.
- **Manifiesto ECO104-11:** una única fuente profundamente inmutable en aplicación define las seis rondas y claves provisionales; reemplaza el fixture JSON y manifiestos locales de Vitest. Lifecycle+integración 71/71, referencias 165/165, Vitest 60/60, typecheck, build y smokes pasaron; offline escaneó 38+3. No define efectos, magnitudes, balance, solvencia ni wiring.
- **Regresión ECO104-12:** la prueba de integración confirma que la ingesta no resuelve, la confirmación explícita pasa al callback un envelope normalizado e inmutable con semilla/versión/ronda/entrada y el replay no repite la llamada ni agrega historia. No cambia runtime ni promueve ECO-104.
- **Regresión ECO104-13:** el mapper de sesión y el view model mantienen schemas cerrados y omiten token, calibración y controles guardados en el historial interno; solo verifica la frontera de datos y no es auditoría de privacidad/seguridad.
- **ECO104-14:** la prueba cubre todos los estados del snapshot de sesión (`waiting-input`, `ready`, `reset-required`, `completed`), incluidos tres motivos distintos de espera; en todos exige los mismos seis campos primitivos, objeto congelado y rechazo a mutación. No modifica producción ni declara aceptación de ECO-104.
- **ECO104-15:** tras aceptar y confirmar `0xffffffff`, el wrap a secuencia `0` falla con `SEQUENCE_INVALID`, vacía valores expuestos y conserva ronda/historial y el máximo aceptado; no re-invoca el resolver. No define epochs ni recuperación física.
- **Corrección ECO004-11:** un ledger con demanda positiva, cero servicio y ambos umbrales en cero producía `victory`; ahora produce `defeat` con `NO_SERVICE`. Los umbrales siguen provisionales y ECO-004 permanece EN REVISIÓN.
- **ECO004-12:** regresión confirma que coberturas agregadas exactamente iguales a ambos umbrales inyectados (0,8 en el fixture sintético) cuentan como cumplimiento; scorecard/paquete 69/69 PASS. Es semántica de comparación, no recomendación de umbral ni evidencia de balance.
- README y CA-21 expresan ahora ese límite como «igual o superior»; los valores de umbral siguen provisionales.
- El manual `docs/17_COMO_JUGAR.md` ahora explica esta condición anti-trampa sin prescribir valores de cobertura ni presentar el balance como aceptado.
- **ECO302-1/2:** el auditor sin dependencias valida existencia de destinos y fragmentos locales contra headings ATX y anchors HTML citados. Suite 6/6; auditoría: 124 Markdown, 35 enlaces, cero fragmentos locales actuales y cero destinos/anchors rotos. La cobertura de slugs es acotada; no valida contenido ni revisión académica y ECO-302 continúa PENDIENTE.
- **ECO302-3:** preparado `evidencias/ECO-302/revision-documental-plantilla.md` con ruta, criterios, registro de versión/hallazgos y límites para que una persona haga la revisión de ECO-302. El documento permanece `NOT_RUN`; no asigna reviewer ni declara aceptación. ECO302-4 agrega `npm run test:host-references` como entrada única a 100 regresiones host existentes. No sustituye pruebas browser/offline, firmware en placa ni validación científica. Auditoría: 125 Markdown, 36 enlaces, 0 fragmentos locales, 0 rotos.
- **Loop BOOTSTRAP-009:** `main.ts` usa una fuente local explícitamente simulada, autorizada por el usuario. La interfaz etiqueta valores fijos no calibrados, separa carga/confirmación y avanza por el ciclo canónico con resolver de traza. Vitest 62/62, referencias 165/165, typecheck/build y smokes pasaron; Chrome verificó waiting→ready→ronda 2, móvil 390 px sin overflow y cero errores; offline escaneó 40+3. No acredita serial, hardware, física, energía, score, balance o gameplay.
- **Evidencia BOOTSTRAP-010:** Chrome `156.0.8078.47` ejecutó seis pares separados de carga/confirmación, observó cada transición ready/avance y terminó en `completed` con ambos controles deshabilitados. Se conservaron el check móvil de 390 px sin overflow y cero errores JavaScript acotados. Es evidencia del loop técnico simulado, no gameplay ni integración física.
- **Criterio de cierre:** el backlog limita ECO-101 a stack adoptado, aplicación raíz tipada, checks reproducibles y operación local/offline. Los cuatro criterios están cubiertos; no se trasladan a ECO-101 los gates independientes de gameplay, ciencia o integración física.
- **Reverificación 2026-11-22:** `npm run typecheck`; `npm test` (8 archivos, 106/106); `npm run build`; `npm run test:browser-smoke`; `npm run test:offline-smoke`; `npm run test:contrast` (11/11); regresión de puerto impostor (1/1); negativas offline (2/2); `node --test tools/local-console-server.test.mjs` (19/19); `git diff --check`: PASS. El build conserva advertencia informativa por chunk Phaser de 1,222.79 kB minificado.
- Evidencia consolidada: `evidencias/ECO-101/bootstrap-closure-2026-11-22.md`. Este cierre no certifica revisión humana, gameplay, modelos científicos, serial físico, sensores, HIL ni seguridad eléctrica.
- **ECO105-1:** la consola expone el último input simulado normalizado aceptado y
  seis filas de traza derivadas del estado canónico. Chrome observó valores y orden,
  terminación, 390 px sin overflow y cero errores acotados. En ese momento ECO-101
  seguía **EN CURSO**; se cerró técnicamente el 2026-11-22. ECO-104, ECO-105 y
  ECO-109 siguen **PENDIENTES**.
- **ECO105-2:** sólo una sesión simulada completada puede reiniciarse. Chrome
  observó estado fresco, foco seguro, un único canvas y un segundo ciclo idéntico
  de seis rondas; 64/64 Vitest, 165/165 referencias, typecheck, build y smokes
  pasaron. Es replay técnico local, no reconexión, gameplay, ciencia o hardware.
- **ECO105-3:** sólo `waiting-input` admite el diagnóstico fijo `{`. Chrome observó
  `MALFORMED_JSON`, cero valores aceptados, traza intacta, anuncio con conteo real,
  recuperación y confirmación separada; luego preservó dos ciclos idénticos y un
  canvas. Vitest 67/67, referencias 165/165, typecheck, build, smokes, negativas y
  scans pasaron. Es rechazo/recuperación simulada local, no sensores ni hardware.
- **ECO105-4:** la consola muestra título y pregunta guía de cada una de las seis
  rondas canónicas; snapshots con `roundIndex` e ID desalineados fallan cerrados.
  Pruebas focalizadas 56/56, Vitest 75/75, typecheck, build, navegador y offline
  pasaron; Chrome conservó dos ciclos de seis rondas, móvil 390 px y cero errores
  JavaScript. El smoke ahora exige además los seis títulos y preguntas exactos,
  ordenados, visibles y reproducidos después del reset. La revisión humana fue
  omitida por instrucción del usuario y sigue pendiente; no se añadieron efectos,
  ciencia, balance, serial o hardware.
- **ECO105-5:** título y pregunta pasan a un panel semántico independiente del
  estado operativo. El panel conserva la clave de evento, se oculta y limpia sin
  ronda activa y evita duplicar la guía en una línea técnica extensa. Pruebas
  focalizadas 58/58, Vitest 77/77, typecheck, build, Chrome, offline y regresión
  de puerto pasaron. Chrome observó las seis guías exactas, visibles, ordenadas y
  repetidas; la evaluación humana y asistiva sigue pendiente.
- **ECO105-6:** la consola muestra avisos con etiqueta, título y acción para
  snapshot inválido, reinicio, desconexión, nueva entrada y entrada rechazada.
  El texto no depende del color y se limpia en estados listo/completado. Pruebas
  focalizadas 66/66, Vitest 85/85, typecheck, build, Chrome, offline y puerto
  pasaron; Chrome observó avisos visibles y ausencia de instrucciones obsoletas.
  No son alertas de gameplay ni acreditan accesibilidad humana o asistiva.
- **ECO105-7 (2026-11-21):** la consola procesa líneas JSON Lines v1 pegadas
  manualmente mediante el adaptador host canónico. Muestra los seis valores y
  estados válido/inválido/desconectado; errores limpian los valores y la prueba
  de navegador confirma que la partida no cambia. No accede a USB/serial ni a
  hardware; `lightProxy` y los otros campos siguen sin interpretación física.
  Focalizadas 6/6, Vitest 102/102, contraste 10/10, typecheck, build, browser
  smoke 390/320, offline y regresión de puerto 1/1 pasaron. El build mantiene la
  advertencia histórica de chunk >500 kB. **ECO105-8** además limpia el búfer
  al reiniciar; Chrome verifica que no queda el texto viejo. **ECO105-9** devuelve
  foco a ese textarea y Chrome confirma `:focus-visible` con outline no nulo. El
  foco terminal del ciclo del juego se captura antes del recorrido de transporte,
  para no cruzar las dos aserciones. **ECO105-10** diferencia saludo `hello`
  aceptado y snapshot `inputs` pendiente de un mensaje inválido. Chrome y el test
  de contraste verifican estado y contraste 10.04:1. Vitest 103/103, contraste
  11/11, typecheck, build, Chrome, offline, puerto y diff-check pasaron. ECO-105
  sigue PENDIENTE de alertas causales y entrada física.
- **ECO105-11:** tras `hello(0)`, `inputs(1)`, línea JSON malformada y
  `inputs(2)`, el snapshot inválido primero limpia los seis valores y luego
  recupera el snapshot válido sin reset. La regresión del view-model y Chrome
  comprueban esta trayectoria y que la partida no cambia. Vitest 104/104,
  contraste 11/11, typecheck, build, browser 390/320, offline, puerto 1/1 y
  diff-check pasaron. La recuperación depende de que llegue la secuencia
  estrictamente esperada; saltos continúan rechazados. No valida transporte físico.
- **ECO204-1:** los controles simulados transfieren foco al siguiente paso:
  cargar→confirmar, confirmación intermedia→cargar, sexta confirmación→reiniciar,
  diagnóstico inválido→cargar y reinicio→cargar. Focalizadas 71/71, Vitest 90/90,
  typecheck, build, Chrome, offline y puerto pasaron; la captura termina con foco
  visible sobre reinicio. ECO-204 sigue pendiente de evaluación humana, lector de
  pantalla, otros navegadores y prueba de legibilidad a distancia.
- **ECO204-2:** cargar, confirmar y reiniciar permanecen como botones nativos
  dentro de un `fieldset` con leyenda visible y ayuda asociada. Focalizadas 75/75,
  Vitest 94/94, typecheck, build, Chrome, offline y puerto pasaron; Chrome
  confirmó estructura, relaciones y conservación del flujo de foco. ECO-204
  sigue pendiente de evaluación humana, árbol asistivo externo y otros navegadores.
- **ECO204-3:** un test Node sin dependencias lee el CSS y verifica seis
  combinaciones de texto contra 4.5:1 y el foco contra 3:1. Las relaciones
  observadas van de 10.04:1 a 16.71:1; contraste 7/7 y Vitest 94/94 pasaron,
  junto con typecheck, build, offline, puerto y browser aislado. El primer browser
  smoke colisionó con la regresión de puerto ejecutada en paralelo; repetido
  aisladamente pasó. No constituye conformidad WCAG ni evaluación visual humana.
- **ECO204-4:** el browser smoke evalúa después del recorrido completo anchos de
  390 y 320 px. En ambos observó estado, acciones/ayuda, controles, diagnóstico,
  canvas, observación y seis trazas contenidos, sin overflow horizontal ni
  solapamiento interactivo. Vitest 94/94, contraste 7/7, typecheck, build,
  browser, offline, puerto y diff-check pasaron. Es reflow por viewport, no zoom,
  dispositivo real, otros navegadores o aprobación WCAG.
- **Límites:** la evidencia offline prueba recursos productivos locales bajo HTTP loopback y persistencia sin refresh tras apagar el servidor; no comprueba `file://`, PWA, interacción, accesibilidad asistida, otros navegadores/equipos, rendimiento prolongado, gameplay o integración física. No consume ECO-002 ni implementa ciencia, control o score.
- **Rollback:** revertir el work unit productivo retira entrada raíz, dependencias, pruebas y vistas asociadas; el spike histórico permanece aislado y ninguna ruta científica lo importa.

### ECO-002 — gate científico bloqueado

- **Resultado:** `BLOQUEADA`; no existe baseline científica aceptada. ECO-003 puede avanzar solo con prototipos provisionales según ADR-013.
- **Evidencia:** `evidencias/ECO-002/`, gate vigente `ECO-002-GATE-20261122-03`, cuatro cuadernos y diez casos documentales.
- **Completado:** inventario, análisis dimensional, fronteras, procedencia pública acotada, escenario ficticio educativo y cálculos documentales PV/HYD/WIND/BAT-BUS.
- **Bloqueos:** segunda revisión humana de citas/licencias; revisores identificados con competencia; reproducción y revisiones física, control, ambiental y calidad.
- **Integridad:** `structural`, whitespace, hashes del gate vigente y 35 slices pasan. La evaluación está bloqueada; estos checks no son validación científica.
- **Límites:** no hay implementación, tests del juego, validación experimental, baseline, snapshot, commit ni PR.
- **Calendario:** ADR-013 programa la validación científica independiente y la aceptación integrada para el MVP completo, antes de la entrega. ECO-003 puede continuar como prototipo explícitamente provisional; G1 y las precondiciones de seguridad no se aplazan.
- **Trabajo técnico ECO-109 (2026-11-23):** ECO109-14–16 prueban rechazo de mensajes `output` en dirección incorrecta, mensajes `error`, desconexión de un solo campo y snapshot parcialmente inválido. El adaptador limpia datos antiguos y solo recupera con una entrada completa y secuencia contigua; no prueba serial ni firmware en placa.
- ECO109-17 evita el uso solapado de `snprintf` copiando el identificador validado a un buffer local acotado antes de codificar; ambos mensajes pasan con el identificador en el inicio del buffer o desplazado un byte dentro de él, incluido el máximo de 32 caracteres. Host C++17 y ASan/UBSan pasan; hardware sigue pendiente.
- ECO109-18 barre los 127 bytes ASCII no NUL para `calibrationVersion` en ambos encoders; solo pasan letras, dígitos y `-_.`. Solo fija la allowlist de transporte; no cambia el firmware ni confirma calibración o hardware.
- ECO109-19 agrega `npm run test:firmware:strict`, compilación host GCC con `-O2` y warnings de conversiones, shadowing y formato como errores. Pasa fixture/parsing/sweep; es otra configuración host, no toolchain de placa.
- **UX de transporte:** ECO105-12 prueba markup/event handler en `calibrationVersion`; ECO105-13 cubre `error.detail` visible; ECO105-14 pasó en Chrome 156 para el anuncio `aria-live`: texto literal exacto, sin hijos ni handler; smoke completo y 390/320 px PASS. No mide timing de anuncios ni prueba lector de pantalla, seguridad general o aceptación UX.
- **Checks registrados:** suite Vitest 112/112, typecheck y validadores ECO-002 `structural`, `whitespace`, `slices` y `git diff --check` PASS. `npm run test:firmware` y `npm run test:firmware:sanitized` PASS (`g++17`, ASan/UBSan, pruebas host 5/5, fixture byte-idéntica, parser 36/36, barrida numérica 16). Ninguno es validación científica, de sensor o de transporte físico.

### ECO-002 — investigación autorizada adicional (2026-11-22)

- `SRC-022` localiza una relación de potencia hidro en SI y define cabeza efectiva como cabeza total menos pérdidas identificadas; `SRC-023` distingue PVWatts V5/Fuentes de V8/SAM/NOCT.
- `SRC-024` localiza pérdidas de penstock proporcionales a `Q²` bajo hipótesis de geometría/flujo acotadas; no establece un `K_loss` universal. Se registró `PROV-021` y `GAP-013` revisión 5; no se modificaron ecuaciones.
- Gate vigente: `ECO-002-GATE-20261122-03`, `blocked_with_traceability`. No hay baseline ni snapshot. Siguen pendientes revisión humana de citas/licencias, revisores competentes, reproducción independiente, fronteras W/kW y flujo hidro, selección/aplicabilidad PV y escenario ambiental.
- La evidencia se retuvo como metadatos/localizadores; el PDF SRC-024 se transmitió directamente a extracción sin conservar copia. Los controles documentales no equivalen a aprobación científica.

### ECO-001 — cierre de auditoría

- **Resultado:** `HECHA` por la rama final `blocked`; la auditoría está completa, pero `.opencode/` permanece ausente porque no se aportó ni autorizó una fuente original verificable.
- **Evidencia:** `evidencias/ECO-001/20261021T031528Z/` (`informe.md` e índice autoexcluyente `registro-evidencias.json`).
- **Git T0/T1:** `comandos/git-status-t0.txt` y `comandos/git-status-t1.txt`; se preservó `.gitignore` no rastreado y no se ejecutaron operaciones de commit, limpieza ni publicación.
- **Pruebas:** harness focalizado de auditoría, validación estructural del expediente, comprobación de hashes, referencias cruzadas y control de alcance. Los comandos y resultados exactos están en `comandos/verification-final.txt`.
- **Límites:** no existe aplicación, dependencias ni suite ejecutable del juego; no se probaron física, UI ni gameplay.
- **Riesgos abiertos registrados entonces:** recuperación de `.opencode/` dependía de una fuente original autorizada; ADR-005 seguía propuesta. El `G-ACA-01` que estaba pendiente en ECO-005 fue cerrado después por ADR-010 y corrección de alcance, no por permiso docente.

## Próxima instrucción para agente
1. Mantener ECO202-2 en revisión y ECO-201/ECO-202 pendientes. No capturar
   screenshots, no intentar Tab y no reiniciar las dos rondas visuales previas;
   registrar cualquier revisión/aceptación humana solo si ocurre y con evidencia.
2. Ejecutar el playtest humano ECO-202 conforme al protocolo aprobado y registrar
   participantes, duración y resultado observado del criterio ≤90 s; mantenerlo
   pendiente hasta entonces. ECO-201 requiere validación de hardware/LED y
   confirmación humana; no inferirlas de la UI.
3. Alcance vigente: híbrido (ADR-015), sin aprobación docente; ADR-014 queda como
   historia. Próximos pasos: terminar y proteger el montaje (fijar el DS18B20, rotular
   botones), documentar el análisis de riesgos y la inspección de seguridad, ejecutar
   los casos formales HW-SAFE/HW-HIL, completar los roles y aportes del equipo, y actualizar o retirar `test:offline-smoke`. Modelos y resultados siguen
   provisionales hasta revisión científica humana independiente. Mantener hardware y
   seguridad como gates abiertos.

## Plantilla a actualizar tras cada tarea
Fecha/hora, tarea ECO-###, objetivo, archivos, decisiones, resultados de pruebas (comando, salida), capturas/evidencia, riesgos, git status/commit, próximos tres pasos y bloqueos.
