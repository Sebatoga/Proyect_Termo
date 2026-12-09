# Arquitectura y contratos v0.2

## Dirección de producto vigente — híbrido Liga 4, ADR-015 (2026-12-08)

El objetivo operativo seleccionado es un juego cooperativo híbrido de mesa y
electrónica para seis rondas, con variables físicas validadas que afecten la
resolución. El tablero y controles físicos son la superficie principal; la consola
local offline es secundaria para estado, alertas y causalidad. Esta selección de
producto no equivale a aprobación del profesor ni a integración terminada.

Desde el 2026-12-08 (ECO109-26), `#physical-simulation` es la única partida y usa
`createPhysicalHostBridge` como sesión: los snapshots host aceptados (Web Serial o
líneas pegadas) resuelven la ronda actual y bloquean el formulario, que queda como
respaldo manual; cada ronda registra su origen. La prueba técnica simulada del área
de diagnóstico sigue separada y sin efectos de juego. La ruta CDC compila para el target genérico,
pero no se ha flasheado ni verificado en placa. El objetivo físico sigue bloqueado
por G1/HW-BANK-01, identidad de portadora, cableado, calibración y HIL.

## Pivote software-only histórico — 2026-12-03 (ADR-014)
El flujo operativo es una partida local offline de seis rondas en un dispositivo.
DOM conserva autoridad sobre interacción y estado presentado; `src/main.ts` importa
Phaser para renderizar una vista complementaria que no posee estado ni reglas de
partida. Phaser forma parte del bootstrap actual, por lo que no se afirma que la app
funcione si falta esa dependencia. Las decisiones digitales de hidro y batería
entran en la sesión existente; se observaron consecuencias, scorecard, rechazo recuperable, reset y
replay determinista sin requerir hardware, Web Serial, servidor remoto o red. El
informe manual y los checks de esa rebanada están en
`evidencias/ECO-401/software-game-2026-12-03.md`. Esto cierra los gates de software
ECO-401–405 dentro del alcance verificado, no la aceptación humana/teclado ni los
gates científicos o académicos. Los módulos de
`src/application/round-session/createPhysicalRoundSession.ts`,
`src/console/physicalSimulation.ts`, `src/console/physicalScenario.ts`,
`src/simulation/` y la scorecard se reutilizan en ese flujo; los valores, modelos,
umbrales y resultados continúan provisionales.

En ese corte ECO-109/Web Serial estaba fuera del flujo principal y se conservó solo
como diagnóstico opcional de software. El pivote no satisfacía ni reemplazaba la
exigencia de Liga 4. Esa decisión y sus resultados se mantienen como historia y
base software reutilizable; la dirección vigente está en ADR-015.

## Contrato de arquitectura híbrida vigente (integración pendiente)

Separar adquisición física, transporte, adaptación, dominio científico, reglas por
rondas y presentación. El flujo objetivo es: sensores/controles → firmware →
protocolo USB serial → adaptador host → dominio TypeScript puro → reglas por rondas
→ tablero físico + consola/feedback. Toda lectura debe pasar validez, rango y
calibración antes de entrar al dominio. El puente host actual tiene esas fronteras
software, pero sus bandas y escenarios son ficticios; no demuestra lecturas ni
calibración real.

## Mapa lógico objetivo (reutilizar módulos existentes)
Este árbol es una separación de responsabilidades, no una solicitud de crear un
segundo sistema paralelo. Mapear cada responsabilidad a los módulos existentes y
crear un nuevo módulo solo si falta una responsabilidad concreta.
```
src/
  main.ts
  adapters/
    serial/                  # puerto, framing, reconexión y schema
  domain/
    units.ts                # tipos y funciones de conversión
    types.ts                # PhysicalState, PlayerActions, Scenario, TickResult
    physics/solar.ts        # balance térmico y PV
    physics/hydro.ts        # Q, H, potencia
    physics/battery.ts      # SOC y pérdidas
    physics/energyBus.ts    # balance y pérdidas
    controllers/dispatch.ts # BMS, prioridades, consignas
    scoring/scoring.ts      # KPI y puntuación independiente
    scenario/prng.ts        # PRNG sembrado
    scenario/weather.ts     # series y eventos
    sim/engine.ts           # step(state, action, scenario, dt)
    rounds/resolveRound.ts   # reglas de seis rondas
  console/                  # consola local secundaria y feedback
  data/                      # escenarios versionados
  app/                       # bootstrap, preferencias, guardado
 tests/
   unit/                     # físicos independientes
   integration/              # serial, dominio, conservación y rondas
```

El firmware se versionará fuera de `src/domain/`. El dominio no importa Phaser, serial, DOM, Canvas ni UI; recibe valores ya validados mediante puertos neutrales.

## Bootstrap productivo actual de la consola

ECO-101 implementa la entrada raíz de Vite y limita Phaser a presentación. `src/consoleSpec.ts` contiene metadata determinista, `createGameConfig.ts` construye la configuración tipada mediante bindings inyectados, `ConsoleBootstrapScene.ts` dibuja una única escena técnica y `main.ts` crea `Phaser.Game`. Este corte no crea `src/domain/`, no importa ECO-002 y no implementa física, serial, reglas ni gameplay.

BOOTSTRAP-004 añade un puerto de snapshot de sesión en `src/application/round-session/` y un mapper/presentador en `src/console/`. BOOTSTRAP-005 captura exactamente sus seis propiedades de datos propias y enumerables mediante descriptores, sin ejecutar accessors ni releer el objeto llamador. Sólo admite prototipo `Object.prototype` o nulo, IDs y razones de 1–64 unidades de código. BOOTSTRAP-006 fija en el puerto el contrato de producto de seis rondas: estado activo `roundCount=6` e índice 0–5, completado `6/6/null`, y bootstrap no disponible `0/0/null`. `ready` exige confirmación habilitada; los demás estados la exigen deshabilitada. Todo incumplimiento se degrada a `unavailable/SNAPSHOT_INVALIDO`; el view model queda profundamente inmutable y sólo el presentador `textContent` y `main.ts` tocan DOM.

HOST-002 añadió `tools/host-adapter/` como referencia descartable de esa frontera:
consume JSON Lines dispositivo → host, reutiliza el schema del simulador y limpia
los seis valores ante invalidez, desconexión, error o dirección incorrecta. No es
el adaptador productivo ni decide transporte, timeout, reconexión o puerto serial.
HOST-003 promueve sólo el parser y validador de secuencia canónicos a
`src/infrastructure/device-protocol/`; los escenarios y la CLI permanecen en
`tools/`. Esto corrige la dirección de dependencia sin integrar serial ni hardware.
HOST-004 promueve el adaptador fail-closed puro a `src/infrastructure/host-adapter/`;
la CLI y sus pruebas conservan una fachada en `tools/`, mientras la composición
de rondas importa infraestructura directamente. Sigue sin existir transporte serial.

ECO-004 añadió `tools/game-scorecard/` como referencia separada y descartable de
las reglas futuras. Expone `evaluateScorecard(mission, ledger)`, no importa el
adaptador, física, datos de ECO-002, hardware ni UI, y sólo consume cantidades
sintéticas ya resueltas. No es la implementación productiva ni acredita balance.

BOOTSTRAP-007/ECO104-9 promueve el coordinador canónico, sin cambiar sus bytes,
a `src/application/round-session/roundLifecycle.mjs`; su declaración estricta
adyacente expone el contrato browser-neutral. Las pruebas y fixtures permanecen
en `tools/round-lifecycle/`, pero no existe una segunda implementación. No hay
wiring desde `main.ts` o consola ni física, puntuación, hardware o UI.

ECO104-6 añade `tools/round-host-integration/` como evidencia de composición:
los mensajes pasan sólo por el adaptador y el snapshot actual llega al ciclo
únicamente mediante confirmación explícita. Una desconexión exige una nueva
instancia y no reutiliza el ciclo anterior. No es una ruta de producto.

ECO104-10 promueve esa composición a `src/application/round-session/` y añade un
mapper puro al puerto visible. Fuente desconectada o inválida espera entrada;
una entrada fresca confirmada queda lista; una secuencia ya consumida exige una
nueva entrada; desconexión exige reset y seis rondas completan. `main.ts` sigue
sin wiring y no existe aún un manifiesto productivo.

ECO104-11 centraliza el orden de seis rondas y sus claves semánticas en un
manifiesto de aplicación profundamente inmutable. Continúa marcado como
provisional: no define efectos, magnitudes, balance, ciencia ni solvencia.

## Puente provisional de entradas físicas normalizadas

`createPhysicalHostBridge.ts` consume snapshots ya normalizados por
`src/infrastructure/host-adapter/`, sin abrir serial. Requiere una política
inyectada: rango de temperatura interpretado en °C, rango de hydroSetpoint como
fracción, bandas de lightProxy que seleccionan irradiancias ficticias y fracciones
por `loadPriority`. Las bandas no calibran la luz. `maximumReceiptAgeMs` mide el
tiempo entre la recepción por la aplicación y la confirmación; el protocolo no
trae hora de adquisición, por lo que esto no acredita frescura del sensor.

El puente valida replay, rango y control `confirm`; los datos de una ronda se
preparan en una sesión candidata reconstruida con el historial ya comprometido.
Solo sustituye el estado físico cuando la nueva resolución y su scorecard
terminan con éxito. El contador de protocolo registra la secuencia host aceptada
al recibirla, mientras que una resolución rechazada no avanza la ronda. Una
desconexión bloquea el puente hasta `reset()`, que reinicia conjuntamente estado
físico e identidad de secuencia. La política y todas las salidas siguen siendo
provisionales. La consola alimenta el puente desde líneas JSON pegadas manualmente
o desde Web Serial; ambas rutas llaman el mismo handler de ingreso del adaptador.
El transporte navegador y su puerto falso no prueban conexión a hardware.

BOOTSTRAP-009 conecta `main.ts` exclusivamente a una fuente local simulada,
autorizada y etiquetada. Los botones cargan una entrada fija no calibrada y la
confirman por separado; el resolver sólo registra trazabilidad. No representa
USB, sensores, física, energía, score, balance o una partida completa.

ECO105-1 deriva una observación profundamente inmutable del snapshot del adaptador
y del historial lifecycle canónicos. La presentación usa nodos de texto para los
valores normalizados aceptados y la traza técnica; no mantiene otro log mutable ni
asigna unidades, interpretación física o efectos a los eventos provisionales.
ECO105-2 limita el reinicio al adaptador de sesión simulada y sólo tras completar
seis rondas. Sustituye internamente la composición por otra con el mismo manifiesto,
semilla, versión y resolver, y reinicia secuencia/tokens; no amplía el puerto
genérico ni cambia protocolo, lifecycle, manifiesto o construcción de Phaser.
ECO105-3 añade a esa sesión una acción diagnóstica local que ingresa únicamente
`{` mediante la composición canónica cuando espera input. El rechazo conserva
ronda, secuencia y traza; la carga válida posterior y su confirmación siguen
separadas. No cambia parser, adaptador, lifecycle, transporte ni hardware.

## Contrato de resolución (esquema lógico, aún no implementado)
`resolveRound(state, validatedInputs, roundCard): RoundResult`
- **Entrada:** estado de instalaciones y batería, entradas físicas validadas, carta de ronda e intervalo simulado declarado.
- **Salida:** nuevo estado inmutable, telemetría con unidad en nombre/campo, eventos, consecuencias de tablero y balance energético.
- **No permite** llamadas directas a UI, DOM, Date.now, Math.random o lectura de datos globales ocultos.
- Mismo estado, entradas validadas, carta y versión de calibración produce el mismo resultado.
- Prevenir mutación de objetos de entrada; conservar `schemaVersion` para replay y exportación de resultados.

## Contrato de scorecard v1 (referencia implementada)

`evaluateScorecard(mission, ledger): ScorecardResult`

- `mission` usa `scorecard-mission/v1`, ID, cantidad positiva de rondas y
  umbrales provisionales `criticalCoverage`/`totalCoverage` en `[0,1]`.
- `ledger` usa `scorecard-ledger/v1`; cada ID de ronda es único y cada ronda se
  declara `resolved` o `incomplete`. Las cantidades finitas no negativas cumplen
  demanda crítica ≤ total, servicio crítico ≤ total y servicio ≤ demanda.
- La cobertura se calcula por sumas agregadas, nunca por promedio de porcentajes
  de ronda ni score ponderado. Denominador cero da cobertura `1`, pero demanda
  total agregada cero produce derrota conservadora `NO_TOTAL_DEMAND`.
- Primero se valida: cualquier dato inválido, ronda incompleta o evidencia
  ambiental no verificable produce `incomplete`, métricas `null` y razones. Sólo
  un ledger puntuable puede producir `defeat` o `victory`.
- Victoria requiere todas las rondas esperadas resueltas, ambas coberturas sobre
  sus umbrales y estado ambiental verificable/conforme. `natural-unavailability`
  verificable no se atribuye al jugador; la semántica sigue provisional.
- El resultado `scorecard-result/v1` es profundamente inmutable y contiene
  `outcome`, métricas visibles y reason codes estables. No usa reloj,
  aleatoriedad, estado global ni mutación de entradas.
- La referencia ejecutable corresponde al commit `6aa9af2`; permanece aislada
  de ECO-002 y no se integra todavía con resolución de rondas ni producto.

## Modelo de datos mínimo
- `ValidatedInputs`: proxy de luz para gameplay, temperatura, consigna hidro, modo batería, prioridad de cargas, estado y versión de calibración.
- `Scenario`: id, versión, seis cartas/rondas, demanda crítica/no crítica, caudal disponible y límite ecológico.
- `SimState`: tiempo_s, temperatura_panel_C, batería_kWh, contadores energía atendida, energía no atendida, energía vertida, último evento.
- `PlayerActions`: caudal_turbina_m3s, modo_bateria enum, política_prioridad enum, consigna de cargas no críticas (fracción 0–1).
- `RoundResult`: `nextState`, `telemetry`, `events`, `boardEffects`, `conservationResidual_kW` (tolerancia definida).
- Config física por archivo de datos con unidad y fuente/estatus; validación runtime de rangos y no finitos.

## Diagrama conceptual
```
SENSORES + CONTROLES → FIRMWARE → USB SERIAL → ADAPTADOR HOST
                                                    ↓
TABLERO + CARTA ← FEEDBACK/CONSOLA ← REGLAS ← DOMINIO TS PURO
```

## Frontera provisional del controlador ECO-108

El usuario reportó una `Nano ESP32-C6 V1.0`, marca `V1711`, con SoC ESP32-C6.
La arquitectura sólo asigna roles lógicos: ninguna capa fija números de GPIO ni
presume fabricante, revisión eléctrica, pinout, función de cada USB, conector o
regulador. Hasta autenticar documentación aplicable y verificar la unidad,
señales y ADC se diseñan dentro del rango declarado de 3,3 V; la alimentación de
entrada USB se trata por separado.
El pinout versionado nace después de identidad, matriz de compatibilidad, revisión
del esquema desenergizado y banco incremental.

ECO109-22 añade un sketch Arduino de código en
`firmware/esp32-c6/arduino/ecogrid_c6/` basado en los GPIO del ejemplo aportado por
el usuario. Esos números no se promueven a pinout adoptado: la compatibilidad de la
portadora sigue pendiente y no existe sensor de luz conectado. El sketch compiló
con Arduino CLI 1.6.0/core 3.3.4 para el objetivo genérico, pero no se cargó ni
ejecutó en una placa. El perfil de luz permanece deshabilitado y el host bloquea
el puente de rondas hasta recibir entradas calibradas.

ECO109-23 añade recepción de comandos LED `output` v1 con ArduinoJson, secuencia
host independiente y lease de 3000 ms. La conexión serial real entre consola y
firmware todavía no está implementada; el modo físico sigue sin inputs aceptables.

## ECO109-24 — transporte Web Serial provisional

**Lectura de diseño:** flujo operativo de conexión dentro del panel de dispositivo
existente; conservar sus controles nativos, colores, espaciado y estados. La acción
principal es conectar el ESP32-C6 desde un navegador compatible. La página conserva
el scroll del documento; el panel USB permanece en el flujo existente, antes de la
entrada manual JSONL y la observación host.

El botón de conexión llama `navigator.serial.requestPort()` durante el gesto del
usuario y abre a 115200 baud, según el sketch provisional actual. Cada línea
completa del stream pasa por el mismo handler que las líneas pegadas: adaptador
canónico, observación de dispositivo y puente de ronda separado. Las lecturas
manuales quedan deshabilitadas mientras el puerto está abierto; el modo de seis
rondas por controles directos no cambia.

La consola transmite `output` v1 al abrir el puerto y luego cada 1000 ms. La
secuencia host es independiente de la secuencia del dispositivo. El suministro se
mantiene apagado en todos los comandos. Con entradas válidas, conexión e indicador
de entradas reflejan el snapshot aceptado; con entradas inválidas, desconectadas o
sin validar, se envía el estado de alerta. El comando final al cerrar normalmente
apaga conexión y suministro; una pérdida abrupta queda protegida por el lease de
firmware de 3000 ms. Ninguna de estas órdenes prueba la polaridad o el LED físico.

| Estado y condición | Presentación y acción | Entrada/salida | Salida prohibida | Transición |
|---|---|---|---|---|
| No disponible: navegador sin `navigator.serial` o sin contexto seguro | Mensaje de incompatibilidad; se conserva la entrada manual | Ninguna | No fingir puerto abierto | Usar navegador compatible/local o entrada manual |
| Desconectado | Botón USB disponible; valores del adaptador vacíos | Solicitud de puerto solo tras pulsar el botón | No resolver rondas | Solicitud del usuario |
| Selección/ apertura | Botón USB bloqueado y estado de conexión en curso | Prompt del navegador y `open({ baudRate: 115200 })` | No aceptar líneas manuales en paralelo | Abre, cancela o falla |
| Abierto, sin snapshot válido | Espera de primera trama; valores vacíos o hello pendiente | Lectura por chunks; heartbeat LED con alerta y suministro off | No afirmar datos válidos ni resolución | Línea completa válida, inválida o cierre |
| Abierto, snapshot válido | Campos de transporte visibles; el puente conserva su confirmación explícita | `inputs` por el adaptador; heartbeat LED con entrada OK y suministro off | No interpretar `lightProxy` como irradiancia ni encender suministro | Nueva línea, reset o cierre |
| Abierto, línea inválida/desconectada | Valores borrados y motivo junto al panel | La línea completa se entrega al parser canónico; heartbeat LED de alerta | No reutilizar el último snapshot | Línea válida, reset o cierre |
| Reader termina, error fatal o evento `disconnect` | Valores borrados; cierre explícito y reconexión disponible | Se detienen heartbeats y se liberan reader/writer antes de cerrar | No reportar conexión activa ni resolver con el snapshot anterior | Nueva solicitud de puerto; el puente requiere reset tras desconexión |
| Cierre solicitado | Se intenta escribir el comando seguro y luego cerrar el stream | `connection=off`, `inputStatus=alert`, `supply=off`, `reserveAlert=on` | No cerrar con locks activos ni afirmar aceptación física del comando | Desconectado |

No se fija un watchdog de silencio host→firmware en este corte: el manual
`docs/18_MANUAL_HARDWARE.md` reserva baud/timeout de adquisición para evidencia de
banco. El evento real de desconexión y los errores/fin del stream sí invalidan y
limpian los valores. El silencio con puerto aún abierto permanece pendiente de
medición y no se presentará como verificado.

## Dependencias y principios
- TypeScript strict, módulos pequeños y funciones puras para fórmulas.
- Serial, Phaser y cualquier UI permanecen fuera de `domain/`.
- Validación en frontera de entrada; nunca asumir que los sliders garantizan validez.
- Cada lectura lleva unidad o condición adimensional declarada, rango, calibración y estado; desconexión e invalidez bloquean la confirmación o activan un fallback explícito y visible.
- No usar network ni CDN en runtime del juego entregado; activos locales, fuentes de licencia registrada.
- Pruebas unitarias rápidas, integración determinista y E2E por flujo de jugador.
- Imágenes y audio con procedencia/licencia, no inventar permiso de uso.

## Despliegue y seguridad
- Consola y firmware operan localmente sin backend ni dependencia de Internet durante la partida.
- USB de baja tensión, carcasa, cableado fijo y montaje protegido. El MVP excluye agua real, bombas, calor peligroso y batería de potencia.
- Modelos exactos de microcontrolador, sensores y montaje quedan pendientes de inventario, compatibilidad y presupuesto.

## Políticas de cambios
Cada interfaz pública versionada requiere test y ADR si cambia semántica/ecuaciones. No hacer migración masiva de stack sin aprobación. Contener la complejidad: preferir monorepo frontend simple, no microservicios ni API innecesaria.
