# ECO111-2 — Reloj de ronda, proyección en vivo y cierre automático (Fase 1), 2026-12-09

**Estado:** implementado y verificado en software. Sin persistencia entre recargas
(opción A elegida por el usuario). Revisión humana de UX/juego pendiente.

## Decisión del usuario

El usuario pidió rondas por turnos con tiempo límite: se revela la condición, corre una
cuenta regresiva y al llegar a cero se guarda el resultado. El encargo original de
ECO-111 excluía un «temporizador punitivo»; aquí el tiempo es **decisión del usuario** y
no penaliza: si falla la lectura del tablero, el reloj se pausa. Persistir las rondas con
`localStorage` choca con el guard `productLayerConstraints.test.ts`; el usuario eligió **no
persistir** (A) y el guard queda intacto.

## Reglas implementadas

- **75 s de tiempo real para decidir por ronda** (no es tiempo del modelo físico, que sigue
  resolviendo un intervalo simulado fijo por ronda). Aviso en los últimos 15 s con texto,
  símbolo y marco doble, no solo color.
- Estados: lista → en curso ↔ en pausa → guardada → (siguiente) lista; tras la sexta,
  completada. El reloj no corre hasta pulsar «Iniciar ronda»; «Siguiente ronda» revela la
  condición siguiente.
- **Al llegar a cero se guarda una sola vez** la decisión vigente: la última lectura válida
  y reciente del tablero (sin pulsar su botón) o, sin tablero, los valores del formulario.
  «Cerrar ronda ahora» y el botón del tablero siguen permitiendo el cierre anticipado.
- **Pausa sin penalización y sin datos antiguos:** si la lectura del tablero falla o supera
  la antigüedad máxima de la política (10 s), el reloj se pausa; sigue al llegar una lectura
  válida. Con decisión manual incompleta también se pausa. Una desconexión USB continúa con
  el formulario manual.
- **Proyección en vivo** (aún no guardada): cobertura crítica y total de la ronda, reserva
  de batería, caudal pedido frente a aceptado (con límite ecológico) y generación. Se calcula
  reproduciendo la sesión con el mismo modelo, sin cambiar la partida.

## Archivos

`src/application/round-session/createRoundClock.ts`, `createPhysicalHostBridge.ts`
(`projectManual`, `projectPending`, `closeRound`), `src/console/createRoundTimingController.ts`,
`createRoundTimingViewModel.ts`, `renderRoundTiming.ts`, `mountRoundTiming.ts`,
`physicalSimulation.ts`, `renderPhysicalSimulation.ts`, estilos y `index.html`; tests
`roundClock`, `roundTimingController`, `roundTimingViewModel`, `physicalHostBridgeRoundClose`,
`physicalTimedConsoleEntry` y los de entrada adaptados; smoke con clic en «Iniciar ronda».

## Verificación

| Comprobación | Resultado |
|---|---|
| Vitest | todo en verde (los tests de entrada ahora recorren iniciar, decidir y siguiente) |
| typecheck, build, contraste, referencias host 104/104, enlaces, `git diff --check` | PASS |
| browser smoke | PASS |
| Navegador, tiempo real a 1440 px | lista 1:15 → en curso → proyección «atención» → «crítico» sin agua → «normal» con máximo hidro → aviso a 0:14 → guardada sola a los 75 s → «Siguiente ronda» deja la ronda 2 lista; sin errores de consola |
| 390 y 320 px | sin desbordamiento |

## Límites

- Sin persistencia: recargar la página pierde la partida.
- No se probó con la placa real; la pausa por lectura vieja y el cierre con la última lectura
  se probaron con líneas pegadas y tiempo simulado.
- Pendientes de la propuesta: escena animada (Fase 3), medallas por margen y consejos.
