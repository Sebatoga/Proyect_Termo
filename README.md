# EcoGrid: Ciudad al Límite

## Jugar ahora

**Abre <https://sebatoga.github.io/Proyect_Termo/> en Google Chrome o Microsoft Edge.** No hace falta instalar nada.
Sin tablero, la partida se juega completa desde la pantalla: en cada ronda elijan el
agua para la turbina y el modo de batería en el panel «Respaldo manual» y pulsen
«Iniciar ronda». Reglas en [Cómo jugar](docs/17_COMO_JUGAR.md); para abrirlo sin
internet o conectar el tablero, ver [Cómo abrir el juego](docs/26_COMO_ABRIR_EL_JUEGO.md).

**Objetivo operativo vigente (ADR-015, dirección seleccionada por el usuario el 2026-12-08):** EcoGrid será un juego cooperativo híbrido de mesa y electrónica donde variables reales verificadas afecten las decisiones y resultados de seis rondas. El tablero es la superficie principal; la consola local offline es secundaria.
**Estado actual:** existe un prototipo digital local de seis rondas observado en navegador, un test app ESP-IDF genérico y un sketch Arduino CDC compilado para ESP32-C6 genérico. **No se ha flasheado ni leído firmware en placa, no hay sensor de luz conectado/calibrado y no existe integración híbrida, tablero protegido ni HIL verificados.** Los valores, modelos, umbrales y resultados digitales son provisionales.
**Gates académicos:** Liga 4 exige la integración híbrida indicada; G-ACA-01 sigue abierto y no consta aprobación docente. La selección del usuario no es permiso del profesor. ADR-014 y la rebanada software-only del 2026-12-03 se conservan como historia reutilizable.
**Fuente académica:** `referencias/Proyecto Termodinamica y MF 2026-2.pdf` (4 páginas, documento de la asignatura).
**Idioma:** español (documentos, menú, tutorial, pruebas explicadas); código TypeScript con nombres consistentes.

## Cómo abrir el juego en tu equipo

Con Docker: `docker compose up --build -d` y abre <http://localhost:8080> en Chrome o Edge.
Sin Docker: `npm ci` y `npm run dev`. Instrucciones completas, conexión del tablero y
problemas frecuentes en [`docs/26_COMO_ABRIR_EL_JUEGO.md`](docs/26_COMO_ABRIR_EL_JUEGO.md).

## Cómo empezar

1. Descomprime la carpeta completa en tu equipo, por ejemplo `C:\Proyectos\EcoGrid`.
2. Conserva `AGENTS.md`, `opencode.json`, `docs/`, `odd/` y `referencias/` en la raíz. `.opencode/` está ausente y su recuperación sigue bloqueada por falta de fuente original autorizada.
3. Instala Node.js versión LTS compatible con Vite/Vitest (preferiblemente 22.12+ o superior), Git y OpenCode.
4. Abre un terminal en esta carpeta y ejecuta `opencode` (no dentro de una subcarpeta).
5. No supongas disponibles agentes, skills o comandos de `.opencode/`; aplica las instrucciones presentes en `AGENTS.md` y registra cualquier recuperación futura.
6. Trabaja una fase y una tarea a la vez y conserva evidencia reproducible.

## Jerarquía de información

1. Consigna oficial original (PDF): fuente de exigencias académicas.
2. `AGENTS.md`: instrucciones permanentes de trabajo para OpenCode.
3. `docs/00_DECISIONES_Y_RIESGOS.md`: decisiones aceptadas, pendientes y desviaciones.
4. `docs/01_GDD.md`: experiencia, reglas, interfaz y producto.
5. `docs/02_MODELOS_FISICOS.md`: ecuaciones, unidades, supuestos y plan de validación final.
6. `docs/03_ARQUITECTURA.md`: división del software y contratos.
7. `docs/04_BACKLOG_Y_FASES.md` y `docs/05_CRITERIOS_ACEPTACION.md`: ejecución verificable.
8. `docs/06_MATRIZ_TRAZABILIDAD.md`: evidencia por requisito del profesor.
9. `docs/07_PROCESO_IA.md`: trazabilidad del uso de IA.
10. `docs/08_ESTADO_DEL_PROYECTO.md`: contexto persistente y reanudación.

## Manuales operativos provisionales

### Consola local desde una build estática

1. Genera la build explícitamente: `npm run build`.
2. Inicia el servidor fijo en loopback: `npm run serve:offline`. Conserva esa
   terminal; debe mostrar `ECOGRID_LOCAL_READY url=http://127.0.0.1:4174/ build=<sha256>`.
3. Consulta `http://127.0.0.1:4174/.well-known/ecogrid-health`. Debe responder
   `{"schema":"ecogrid-health/v1","product":"ecogrid-local-console","buildId":"<sha256>"}`
   y `buildId` debe coincidir con el valor `build` del marcador de arranque.
4. Abre la consola en `http://127.0.0.1:4174/`.
5. En la terminal del servidor, pulsa `Ctrl+C` para detener sólo esa instancia.
6. Comprueba el cierre con
   `curl --fail --max-time 2 http://127.0.0.1:4174/`; debe fallar por conexión.

La build disponible sigue siendo el prototipo digital de software. Su panel de
entradas JSON/Web Serial y la sesión host son una ruta diagnóstica provisional que
se reutilizará para la integración híbrida; hoy no constituye el flujo físico del
juego. La compilación CDC no demuestra puerto abierto, firmware ejecutado, sensores
calibrados, LEDs físicos ni HIL.

Para probar el prototipo digital de software, sigue la guía de
[`docs/17_COMO_JUGAR.md`](docs/17_COMO_JUGAR.md). La ejecución
observada, resultados, capturas y traza se documentan en
[`evidencias/ECO-401/software-game-2026-12-03.md`](evidencias/ECO-401/software-game-2026-12-03.md).
Esta evidencia no representa una partida híbrida ni aceptación humana, científica
o académica.

Si el puerto está ocupado, el comando termina sin elegir otro. No mates un proceso
desconocido: detén únicamente una instancia que controles o selecciona, por ejemplo,
el puerto alternativo `4180`:

```bash
node tools/local-console-server.mjs --root dist --host 127.0.0.1 --port 4180
```

En ese caso, usa `http://127.0.0.1:4180/.well-known/ecogrid-health` para salud y
`http://127.0.0.1:4180/` para la consola; ambos URL deben usar el mismo puerto.
El servidor no construye, no publica en red, no aporta TLS/autenticación y no
permite recargar después de apagarlo; la prueba en el equipo objetivo sigue pendiente.

- [`docs/17_COMO_JUGAR.md`](docs/17_COMO_JUGAR.md): prueba digital disponible y
  objetivo de flujo híbrido; hardware y juego físico continúan en desarrollo.
- [`docs/18_MANUAL_HARDWARE.md`](docs/18_MANUAL_HARDWARE.md): BOM funcional,
  compatibilidad, protocolo, ensamblaje, seguridad y pruebas aún no ejecutadas.
- [`tools/device-simulator/`](tools/device-simulator/): simulador determinista
  JSON Lines v1 sin hardware; inicio rápido con
  `node tools/device-simulator/cli.mjs emit-device nominal`.
- [`tools/host-adapter/`](tools/host-adapter/): consumidor Node.js de referencia
  que normaliza snapshots fail-closed sin puerto serial ni hardware.
- `src/application/round-session/createPhysicalHostBridge.ts`: puente provisional
  de snapshots normalizados que actúa como sesión única de la partida (dispositivo
  o respaldo manual, con origen por ronda); depende de rangos/bandas de
  gameplay inyectados y no determina unidades ni calibración del hardware.

## Fronteras técnicas y estado de integración

El plan vigente por gates está en
[`docs/23_PLAN_MVP_HIBRIDO_LIGA4.md`](docs/23_PLAN_MVP_HIBRIDO_LIGA4.md). El plan de
48–72 horas de
[`docs/21_PLAN_SOFTWARE_ONLY_48_72H.md`](docs/21_PLAN_SOFTWARE_ONLY_48_72H.md) se
conserva como registro histórico del prototipo digital.

El software actual contiene un flujo DOM digital completo y una sesión diagnóstica
separada para snapshots host; aún no conecta esa sesión a la partida primaria ni
prueba variables físicas. La arquitectura objetivo es sensores/controles → firmware
→ JSON Lines sobre USB → adaptador validado → dominio y ronda → tablero y consola.
El dominio sigue separado de serial y presentación.

La validación científica independiente y la aceptación integrada se harán después
de completar el MVP híbrido y antes de la entrega académica. Los checks de software
son regresiones, no validación científica, prueba de banco, HIL o aceptación humana.
ADR-013 y G-ACA-01 siguen vigentes.

- Núcleo físico independiente del renderizador: TypeScript puro; es reutilizable y sus valores/salidas siguen provisionales.
- Existe un encoder C++ v1, un test app ESP-IDF genérico y un sketch Arduino provisional en `firmware/esp32-c6/arduino/ecogrid_c6/`. `npm run build:firmware:arduino` compila con Arduino CLI 1.6.0 y core 3.3.4 para el FQBN genérico, sin cargarlo. Los GPIO son los reportados por el usuario; la portadora y USB no están autenticados. Falta el sensor de luz y el host rechaza snapshots para juego.
- La app local usa TypeScript, Vite y Vitest; la escena del juego es SVG y DOM. Phaser 3 (ADR-005) se retiró en ECO-115 junto con el diagnóstico de desarrollo que lo usaba. El flujo DOM de seis rondas se observó de inicio a scorecard con decisiones digitales, rechazo, reinicio y replay determinista; la aceptación humana/académica y la ciencia siguen pendientes.
- El tablero, controles, LEDs, carcasa y cableado fijo de baja tensión pertenecen al objetivo híbrido vigente; todavía no están verificados como montaje funcional.

**Motivo histórico del alcance híbrido:** cumplir la exigencia específica de Liga 4 con causalidad observable entre entradas reales, modelos científicos y decisiones sobre el tablero. El pivote software-only del 2026-12-03 cambia el producto operativo por instrucción del usuario, pero no cumple ni reemplaza ese requisito académico.

## Qué contiene este kit

- `AGENTS.md`, `opencode.json`: memoria operativa y permisos.
- `.opencode/`: **no presente**; las referencias históricas a sus agentes, skills y comandos no prueban disponibilidad actual.
- `docs/`: diseño, fórmulas, arquitectura, planificación, trazabilidad, pruebas, entrega.
- `plantillas/`: formularios para decisiones y cierre de tareas.
- `referencias/`: documento oficial del profesor.
- `PROMPT_INICIO_OPENCODE.md`: primer mensaje listo para pegar.

**Importante:** OpenCode no crea el juego solamente por abrir el ZIP; el agente necesita ejecutar tareas, disponer de permisos de archivos/comandos, poder instalar dependencias y realizar pruebas reales. Hay una partida digital completa observada, con reglas y modelos aún provisionales y aceptación externa pendiente.

## Política de alcance

La dirección híbrida retomada el 2026-12-08 no tiene calendario de esfuerzo validado. La ejecución de navegador de seis rondas es evidencia del prototipo de software, no del producto completo. La integración hardware, calibración, HIL, playtest humano, validación científica y aprobación del curso siguen pendientes; no afirmar cierre hasta que existan evidencias de cada gate.
