# Plan histórico de producto software-only — corte del 2026-12-03

> **SUPERSEDIDO como plan operativo el 2026-12-08:** por nueva instrucción del
> usuario, la dirección vigente vuelve al objetivo híbrido de Liga 4 (ADR-015).
> Este documento se conserva para su estimación, gates y evidencia del prototipo
> digital; sus 60 horas no estiman el trabajo híbrido pendiente. El plan vigente
> está en [`docs/23_PLAN_MVP_HIBRIDO_LIGA4.md`](23_PLAN_MVP_HIBRIDO_LIGA4.md).

**Fecha del pivote:** 2026-12-03, dirigido por instrucción del usuario.
**Estimación de trabajo de agente:** 60 horas, dentro de la ventana solicitada de
48–72 horas. Es una estimación de esfuerzo, no una promesa de calendario.
**Estado del corte 2026-12-03:** flujo de seis rondas observado de inicio a
scorecard; ECO-401–405 cerradas como gates de software y ECO-406 cerrada tras esta
reconciliación documental. Esto permite jugar la rebanada digital local, con
modelos/resultados provisionales y aceptación externa pendiente.

## Producto objetivo

Un juego cooperativo local y offline para un solo dispositivo, con seis rondas
fijas. En cada ronda el grupo toma decisiones digitales de hidro y batería, confirma
la acción y ve consecuencias explicables. El juego presenta scorecard final,
recupera errores sin avance silencioso y permite reiniciar la partida. DOM es
autoritativo para interacción y estado; la escena Phaser aporta una vista técnica y
no contiene reglas ni estado de partida. El navegador usa HTTP loopback, pero no se
requiere backend, red externa, cuenta, multijugador ni conexión física para jugar.

Los módulos de `src/application/round-session/createPhysicalRoundSession.ts`,
`src/console/physicalSimulation.ts`, `src/console/physicalScenario.ts`,
`src/simulation/` y la scorecard existente se reutilizaron para la rebanada completa
observada y descrita abajo. Su presencia inicial, por sí sola, no era evidencia de
flujo de jugador. ECO-109/Web Serial queda fuera del camino principal y solo se
conserva como diagnóstico opcional de software hasta cerrar el código asociado.

## Estimación por etapa

| Etapa | Horas | Resultado esperado |
|---|---:|---|
| A. Contrato de flujo y estados | 8 | Contrato DOM de inicio, ronda activa, confirmación, error, resultado y reset; límites y datos de entrada definidos |
| B. Decisiones digitales | 6 | Controles digitales de hidro/batería conectados al flujo local, validación visible y confirmación explícita |
| C. Resolución y consecuencias | 12 | Reutilización de la sesión/simulación existente; seis rondas resueltas con explicación por consecuencia y etiquetas provisionales |
| D. Scorecard, errores y reinicio | 14 | Resultado comprensible, rechazo recuperable, estado coherente ante fallo y nuevo ciclo completo desde reset |
| E. Integración y QA de jugador | 12 | Pruebas del flujo completo, casos inválidos/límite, chequeo responsive/accesible aplicable y operación sin red |
| F. Cierre documental y reconciliación | 8 | Backlog/estado/trazabilidad/IA actualizados, evidencias descritas y brechas académicas/científicas explícitas |
| **Total** | **60** | **Dentro de 48–72 horas** |

## Epic ejecutable

| ID | Alcance | Gate de salida | Estado con evidencia 2026-12-03 |
|---|---|---|---|
| ECO-401 | Consolidar flujo DOM de partida digital local | Inicio, estado y seis rondas sin servidor remoto, red o hardware como dependencia | HECHA — recorrido de navegador completo, evidencia ECO-401 |
| ECO-402 | Completar decisiones digitales de hidro y batería | Decisiones confirmadas; entradas inválidas visibles y sin avance | HECHA — hydro=4 rechazado sin cambio de ronda/historial; seis decisiones digitales |
| ECO-403 | Conectar consecuencias provisionales | Confirmaciones muestran efectos trazables, rotulados provisionales | HECHA — seis resoluciones y scorecard final observadas; valores/modelos provisionales |
| ECO-404 | Cerrar scorecard, recuperación y reinicio | Resultado visible, error recuperable y reinicio limpio con replay | HECHA — reset a ronda 1/historia vacía; seis registros idénticos al repetir |
| ECO-405 | Aceptar el flujo de jugador | Flujo software completo offline y regresiones aplicables documentados; no acepta ciencia/academia | HECHA — suite, browser/offline smoke y recorrido manual; teclado manual permanece NOT_RUN |
| ECO-406 | Reconciliar documentación | Estado, trazabilidad, IA, mismatch académico, límites y evidencia actualizados | HECHA — cerrado por esta actualización documental |

Los estados corresponden a esta rebanada observada, no a la mera existencia de
módulos o pruebas históricas. ECO-405 permite describir el prototipo software como
jugable localmente porque hay evidencia de una partida completa observable. Este
cierre no convierte resultados provisionales en ciencia validada ni resuelve
aceptación humana, académica, híbrida o física.

## Límites

- En el flujo de jugador no hay juego de mesa, sensores, controles físicos,
  firmware, Web Serial, LEDs ni HIL.
- ECO-109/Web Serial no es requisito ni ruta de entrada a la sesión principal; solo
  diagnóstico opcional de software hasta cerrar el código asociado.
- Sin backend, red, multijugador, cuentas o sincronización entre dispositivos.
- No ampliar a campaña, mapa isométrico, audio, móvil, eólica o arte extenso.
- DOM es autoritativo. Phaser no contiene lógica de dominio ni gobierna la partida.
- Los activos y lógica existentes se integraron y la rebanada de seis rondas se
  observó de inicio a scorecard en el corte 2026-12-03. El plan no reemplaza las
  limitaciones del modelo, ni afirma playtesting o aceptación académica.
- No cambiar, eliminar ni esconder regresiones existentes para obtener un gate.

## Ciencia y curso

Todo modelo, parámetro, escenario, umbral y resultado científico sigue etiquetado
**PROVISIONAL / NO VALIDADO** mientras ECO-002 permanezca bloqueada. Las pruebas de
software demuestran solo comportamiento de software. No declarar revisión humana,
validación independiente, user-study o aceptación integrados sin evidencia.

El documento oficial de Liga 4 exige un sistema híbrido de juego de mesa y
electrónica donde variables reales afectan el juego. El producto software-only no
satisface esa exigencia. G-ACA-01 queda reabierto como desajuste académico. No hay
aprobación del profesor registrada; la instrucción del usuario no constituye esa
aprobación. ADR-010 y decisiones anteriores se preservan como historia.

## Gates de aceptación

1. **Flujo base:** comenzar partida, completar seis rondas en orden y alcanzar un
   resultado terminal en un único dispositivo, sin solicitudes de red.
2. **Decisiones:** hidro y batería aceptan decisiones digitales acotadas; las
   entradas inválidas muestran razón y mantienen ronda/estado sin mutación parcial.
3. **Consecuencias:** cada confirmación válida produce cambios visibles en los
   resultados de ronda y una explicación causal basada en los datos disponibles,
   con calificación provisional clara.
4. **Scorecard:** se presenta el resultado existente y sus dimensiones/razones sin
   afirmar balance validado ni umbrales oficiales.
5. **Recuperación:** fallo/entrada rechazada no provoca avance silencioso; el jugador
   puede corregir y continuar desde estado coherente.
6. **Reinicio:** reinicia ronda, decisiones, resultados y avisos pertinentes; el
   ciclo posterior puede completar de nuevo las seis rondas.
 7. **DOM y display:** DOM mantiene acciones y estado accesibles y autoritativos;
    `src/main.ts` importa Phaser y crea una escena complementaria. El flujo se
    verificó con Phaser cargado; no se afirma que el bootstrap funcione sin esa
    dependencia.
8. **Regresión Connect:** `tests/physicalConsoleEntry.test.ts` formó parte de las
   focalizadas serial/entry reportadas, 13/13 en cuatro archivos. El resultado
   actual reportado es PASS; no se eliminaron ni debilitaron pruebas en esta
   actualización documental.
 9. **Límite de claim:** ECO-401–405 aportan evidencia para declarar el prototipo
    software-only jugable; no convertir ese cierre técnico en aceptación humana,
    académica o científica.

## Evidencia esperada y estado

El registro con caso, resultado, comando, estado de regresiones, evidencia y defectos
abiertos está en `evidencias/ECO-401/software-game-2026-12-03.md`. Incluye capturas
`ECO401-game-{start,invalid,completed,reset}-20261203.png` y la traza
`omowright-trace-20261203-playthrough/`.

La verificación reportada para el corte: `npm test` 230/230; focalizadas
serial/entry 13/13 en cuatro archivos; typecheck PASS; host references 101/101;
contraste 11/11; test de docs links 7/7; auditoría de enlaces 133 Markdown, 42
links y 0 rotos; browser smoke PASS en Chrome 158 con 390/320 sin overflow y 0
errores JavaScript; offline smoke exit 0, scan de 89 source/config actuales más 3
build, 8 solicitudes locales/data, 0 errores y display 1000 ms tras apagar el
servidor; build PASS con warning Vite por bundle Phaser de 1,253.94 kB. LSP no
disponible. En ese corte del 2026-12-03 la navegación de teclado seguía
`NOT_RUN`. El recorrido posterior del 2026-12-08 se registra en
[`evidencias/ECO-105/browser-qa/keyboard-qa-2026-12-08.md`](../evidencias/ECO-105/browser-qa/keyboard-qa-2026-12-08.md):
Playwright recorrió foco, salto al contenido, confirmación, rechazo recuperable y
reinicio. No constituye evaluación humana, asistiva ni auditoría WCAG completa.

La partida manual terminó en 92.74% de cobertura crítica y 90.83% total, con
“objetivos alcanzados” y criterio ambiental conforme según el modelo provisional.
El reset volvió a ronda 1/historia vacía y el replay dio los mismos seis registros.
Estos datos son evidencia de software únicamente; no demuestran aceptación,
comprensión, equilibrio, validez científica, aprobación docente o hardware. Las 60
horas son esfuerzo estimado dentro de la ventana 48–72, no tiempo realmente
trabajado.
