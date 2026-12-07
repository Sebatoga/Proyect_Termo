# EcoGrid: Ciudad al Límite

**Estado del hardware:** existe un test app ESP-IDF genérico y un sketch Arduino compilado para ESP32-C6; **no hay firmware ejecutado en placa, sensor de luz conectado, calibración ni producto híbrido verificado**. El hardware no es necesario para jugar el prototipo digital.
**Enfoque operativo vigente (pivote dirigido por el usuario, 2026-12-03):** rebanada observada de un juego digital cooperativo, local y offline en un único dispositivo, con seis rondas, decisiones digitales de hidro y batería, consecuencias visibles, scorecard, rechazo recuperable y reinicio. DOM es autoritativo; el bootstrap importa Phaser para una vista complementaria que no posee las reglas ni el estado de partida, y Phaser sigue siendo una dependencia de la app actual. La partida se completó en navegador, pero valores/modelos/resultados son provisionales y esto no cierra aceptación científica, humana, académica ni de hardware.
**Desajuste académico explícito:** Liga 4 exige juego de mesa + electrónica con variables reales que afecten el juego. El pivote software-only no satisface ese requisito; G-ACA-01 se reabre y no hay aprobación del profesor. Se preservan ADR-010 y las decisiones históricas. Modelos y reglas provisionales no están validados.
**Fuente académica:** `referencias/Proyecto Termodinamica y MF 2026-2.pdf` (4 páginas, documento de la asignatura).
**Idioma:** español (documentos, menú, tutorial, pruebas explicadas); código TypeScript con nombres consistentes.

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

La consola existente conserva un panel técnico con entradas pegadas y Web Serial.
Ese panel es diagnóstico opcional de software, no parte del flujo principal ni
requisito para jugar; queda fuera del flujo del jugador hasta cerrar el código
asociado. La sesión física que emplea es provisional. No demuestra puerto USB,
firmware ejecutado, sensores calibrados, LEDs ni HIL.

Para jugar la rebanada digital, sigue la guía de
[`docs/17_COMO_JUGAR.md`](docs/17_COMO_JUGAR.md#partida-digital-local). La ejecución
observada, resultados, capturas y traza se documentan en
[`evidencias/ECO-401/software-game-2026-12-03.md`](evidencias/ECO-401/software-game-2026-12-03.md).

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

- [`docs/17_COMO_JUGAR.md`](docs/17_COMO_JUGAR.md): instrucciones para jugar la
  rebanada digital local y referencia histórica del flujo híbrido académico.
- [`docs/18_MANUAL_HARDWARE.md`](docs/18_MANUAL_HARDWARE.md): BOM funcional,
  compatibilidad, protocolo, ensamblaje, seguridad y pruebas aún no ejecutadas.
- [`tools/device-simulator/`](tools/device-simulator/): simulador determinista
  JSON Lines v1 sin hardware; inicio rápido con
  `node tools/device-simulator/cli.mjs emit-device nominal`.
- [`tools/host-adapter/`](tools/host-adapter/): consumidor Node.js de referencia
  que normaliza snapshots fail-closed sin puerto serial ni hardware.
- `src/application/round-session/createPhysicalHostBridge.ts`: puente provisional
  de snapshots normalizados a una segunda sesión; depende de rangos/bandas de
  gameplay inyectados y no determina unidades ni calibración del hardware.

## Fronteras técnicas vigentes

El plan operativo actual de 48–72 horas estima 60 horas, detalladas en
[`docs/21_PLAN_SOFTWARE_ONLY_48_72H.md`](docs/21_PLAN_SOFTWARE_ONLY_48_72H.md).
Los módulos de simulación y UI existentes se integran en la rebanada de jugador
observada y documentada en ECO-401. ECO-109/Web Serial es diagnóstico opcional de
software fuera del flujo principal hasta cerrar el código asociado.

La validación científica independiente y la aceptación integrada se harán al
completar el MVP y antes de su entrega académica. Durante el desarrollo pueden
ejecutarse checks y regresiones de software, pero no cuentan como validación
científica. La decisión y sus límites están en ADR-013.

- Núcleo físico independiente del renderizador: TypeScript puro; es reutilizable y sus valores/salidas siguen provisionales.
- Existe un encoder C++ v1, un test app ESP-IDF genérico y un sketch Arduino provisional en `firmware/esp32-c6/arduino/ecogrid_c6/`. `npm run build:firmware:arduino` compila con Arduino CLI 1.6.0 y core 3.3.4 para el FQBN genérico, sin cargarlo. Los GPIO son los reportados por el usuario; la portadora y USB no están autenticados. Falta el sensor de luz y el host rechaza snapshots para juego.
- La app local existente usa TypeScript, Phaser 3, Vite y Vitest según ADR-005. El flujo DOM de seis rondas se observó de inicio a scorecard con decisiones digitales, rechazo, reinicio y replay determinista; la aceptación humana/académica y la ciencia siguen pendientes.
- El tablero, controles, LEDs, carcasa y cableado fijo de baja tensión pertenecen al alcance híbrido histórico y no al flujo software-only actual.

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

El plan operativo software-only estima 60 horas de esfuerzo (dentro de 48–72); no es un registro de horas trabajadas. El flujo local offline de seis rondas tiene una ejecución de navegador observada. Ver alcance, límites y gates en `docs/21_PLAN_SOFTWARE_ONLY_48_72H.md`. No implica aprobación de curso ni valida modelos. La integración híbrida, hardware, calibración, HIL y user-study siguen sin estar cerrados; campaña, mapa isométrico, móvil, audio, eólica y arte elaborado quedan fuera.
