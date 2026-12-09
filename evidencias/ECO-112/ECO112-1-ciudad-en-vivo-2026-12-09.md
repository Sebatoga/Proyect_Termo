# ECO112-1 — Ciudad en vivo: coherencia, verificación y balance (2026-12-09)

Rama `feat/eco-112-live-city` (worktree desde `origin/main` `09d179b`). Commits:
`6e779b1` (coherencia), `11cb33d` (deriva de la batería), `dca1887` (textos y manual).
Todos los valores de ciudad son **parámetros de juego provisionales**; nada de lo
siguiente es validación científica, de hardware ni humana.

## Auditoría inicial (antes de cambiar código)

Implementado por la sesión anterior: reglas, modelo y riesgo de ciudad; plan por ronda en
el bridge; reloj de 120 s; vigilancia de daño en el controlador; panel «Tu ciudad».
Baseline: `npm run typecheck` PASS, Vitest 394/394.

Defectos encontrados:

| # | Defecto | Corrección |
|---|---|---|
| 1 | Proyección, escena, dashboard e historial usaban la demanda base del escenario, no la de la ciudad/crisis/avería | `effectiveRoundAt` (application) usado por todas las vistas |
| 2 | Skyline fijo de 6 edificios; no reflejaba construcción ni avería | skyline generado desde viviendas/comercios/industrias, servicios esenciales, «+» para lo recién construido, turbina averiada y crisis marcadas |
| 3 | El excedente sumaba también la energía guardada en la batería (doble conteo) | excedente = `curtailmentKW × Δt` (ni atendida ni almacenada) |
| 4 | «Victoria» de la ciudad podía contradecir la scorecard; la derrota anticipada dejaba la evaluación «pendiente» | `resolveCityGameOutcome`: éxodo → derrota anticipada; si no, decide la scorecard tras la sexta ronda |
| 5 | Acciones de ciudad sin guardia en el dominio; cierre de ronda no idempotente | `ROUND_IN_PROGRESS`/`GAME_OVER`; cada ronda se liquida una sola vez; ronda sin plan → error, no parámetros inventados |
| 6 | Sorteo de crisis compartía flujo con los sorteos de avería | crisis en el índice de ronda reservado −1 |
| 7 | Semilla `Date.now()` invisible | semilla visible en el panel y `?semilla=N` para repetir la partida |
| 8 | Manual en la app y docs/17 sin reglas de ciudad | secciones nuevas; test que compara las cifras del manual con `defaultCityRules` |
| 9 | (hallado por simulación) una descarga completa dejaba −5,6e-17 kWh y la ronda siguiente quedaba **irresoluble** (`PHYSICAL_RESOLUTION_FAILED`, seeds 29 y 162) | clamp a [0, capacidad] en `batteryDispatch`; invariante de 200 semillas (RED sin el arreglo, GREEN con él) |

## Pruebas de software (2026-12-09)

| Comando | Resultado |
|---|---|
| `npm run typecheck` | PASS |
| `npx vitest run` | 47 archivos, 430/430 PASS |
| `npm run build` | PASS (aviso de chunk > 500 kB preexistente) |
| `npm run test:contrast` | 2/2 PASS |
| `npm run test:browser-smoke` | PASS, Chrome 156, `javascript_errors=0` |
| `npm run test:offline-smoke` | **NO EJECUTADO**: el script crea su perfil en `/tmp/opencode/`, que no existe en este equipo (preexistente, fuera de alcance) |

Pruebas nuevas: `cityCoherence`, `physicalCityCoherenceEntry`, `cityManualText`, `gameSeed`,
casos nuevos en `gridSceneViewModel`, `cityPanelViewModel` y `batteryDispatch`.

## Recorrido real en navegador (panel del navegador de la app, Vite dev, `?semilla=4242`)

1. Inicio: 20 de 20 habitantes, 0 monedas, semilla 4242 visible; skyline de 6 edificios (2 servicios, 2 viviendas, comercio, industria).
2. Ronda 1 (hidro 3, batería «descarga», cierre antes de 6 s): proyección «✓ Se cumpliría», excedente 0,16 kWh; guardada: +8 monedas, excedente 0,16 kWh (coincide con la proyección).
3. Entre rondas: mejora de batería (8 → 4 monedas). Ronda 2 igual: 12 monedas, 0,31 kWh.
4. Construcción de vivienda: demanda +3 kW críticos, excedente 0,01 kWh; skyline con la vivienda nueva discontinua y «+», recuento de suministro 6/6 sin contarla ([captura](skyline-vivienda-nueva.jpg)).
5. Ronda 3 (río bajo, hidro 3 sostenido ~8 s): avería a los ~6 s; hidro 0,58 kW (solo la fracción transcurrida); demanda crítica 43 kW (incluye la vivienda); «Reparar» deshabilitado durante la ronda. Guardada: objetivo no cumplido, habitantes 20 → 15, racha 1/2.
6. Reparación entre rondas: 12 → 6 monedas; ronda 4 con hidro de nuevo activo (32,67 kW) y demanda total 103 kW.
7. Ronda 4 fallida → derrota anticipada coherente en panel de ciudad, evaluación de misión (`defeat`, «Derrota anticipada en la ronda 4»), progreso, tarjeta de ronda («La ciudad se vació»), reloj («antes de tiempo»); controles bloqueados; 4 rondas en el historial, sin duplicados.
8. Semilla: tras recargar con `?semilla=4242` y mantener hidro 3 en la ronda 1 hubo avería; con `?semilla=4243`, no. Coincide con el sorteo puro `rollUnit(semilla, ronda 0, canal 0)`: 0,086 (< 0,8) y 0,920; para 4242 la ronda 3 da 0,049 (avería observada en el paso 5) y las crisis caen en las rondas 5 y 6 (la ronda 4 no tuvo crisis). La repetición completa de una partida con las mismas decisiones está probada en Vitest (`cityCoherence`), no a mano en el navegador.
9. 375 px: sin desbordamiento horizontal (`scrollWidth` 375) ([captura](panel-ciudad-375px.jpg)). Peticiones de red: solo `localhost`.

Correcciones de texto derivadas del recorrido: singular/plural en «Edificios» y tiempo pasado para la avería de una ronda guardada.

## Simulación de balance con semilla (200 semillas por fila, código final)

Estrategias fijas por la consola de dominio; avería sorteada tras 6 s a la consigna indicada.

| Dificultad | Estrategia | Resultado |
|---|---|---|
| normal | hidro 0, inactiva | 200 derrotas por éxodo |
| normal | hidro 3, auto | 200 éxodo (≈1,1 averías/partida) |
| normal | hidro 1,5, auto | 200 éxodo (≈0,2 averías/partida) |
| normal | hidro 2, auto | 196 éxodo, 4 derrotas por scorecard |
| normal | hidro 3 / 1,5 alternando descarga y auto, construyendo | 200 éxodo |
| difícil | todas las anteriores | 200 éxodo |

Desglose por ronda (semilla 5, hidro 3, auto): rondas 1–3 cumplen; ronda 4 con crisis
(demanda 135 kW, generación 68 kW) y ronda 5 con crisis fallan; la ronda 6 («Combinación
fija») genera ~17 kW frente a 100 kW y **no puede cumplir el objetivo con ninguna estrategia**.
Conclusión: con los parámetros provisionales actuales la partida se pierde siempre; el
resultado lo decide la ubicación de las crisis, no las decisiones. Requiere decisión de
diseño (umbrales por ronda, multiplicador o rondas elegibles de crisis, escenario de la
ronda 6) y playtesting. No se ajustaron parámetros sin esa decisión.

## Pendiente (no verificado aquí)

- Decisión de balance y playtest con jugadores; revisión UX/juego humana.
- Partida con el tablero físico (Web Serial) y la avería por potenciómetro real (HW-HIL).
- Smoke offline en un equipo con `/tmp/opencode/` o con la ruta del script corregida.
- Revisión científica/ambiental de los modelos (gate final, ADR-013).
