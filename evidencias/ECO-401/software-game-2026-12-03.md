# ECO-401: partida digital software-only observada

**Fecha:** 2026-12-03  
**Tipo:** evidencia manual de software en navegador y checks automatizados  
**Agente de navegador:** Omowright  
**Alcance:** juego local de seis rondas, sin aceptación científica, académica o de hardware.

## Recorrido manual observado

Se abrió la aplicación local en navegador y se recorrieron los estados de inicio,
entrada inválida, partida completa y reinicio.

| Caso | Esperado | Observado |
|---|---|---|
| Entrada hidro inválida `hydro=4` al inicio | Rechazar sin modificar ronda ni historial | Rechazo visible; ronda 1 e historial 0 (`1/0`) |
| Partida | Seis rondas resueltas con decisiones digitales de hidro y batería | Se completaron las seis rondas |
| Resultado | Mostrar scorecard final | 92.74% de cobertura crítica, 90.83% total y “objetivos alcanzados”, con criterio ambiental según el modelo provisional |
| Reinicio | Volver al estado inicial sin resultados previos | Ronda 1 e historial vacío |
| Replay | Repetir las seis decisiones produce los mismos registros | Los seis registros fueron idénticos |
| Consola | Sin errores JavaScript durante el recorrido observado | 0 errores |

Las cifras, el resultado, las condiciones ambientales, reglas y modelos son
provisionales. Son salidas del prototipo, no mediciones, validación científica ni
prueba de balance.

## Artefactos

- `ECO401-game-start-20261203.png`
- `ECO401-game-invalid-20261203.png`
- `ECO401-game-completed-20261203.png`
- `ECO401-game-reset-20261203.png`
- `omowright-trace-20261203-playthrough/`

## Checks reportados para este corte

| Comando o recorrido | Resultado |
|---|---|
| `npm test` | PASS, 230/230 |
| Focalizadas serial/entry | PASS, 13/13 a través de 4 archivos |
| `npm run typecheck` | PASS |
| `npm run test:host-references` | PASS, 101/101 |
| `npm run test:contrast` | PASS, 11/11 |
| `npm run test:docs-links` | PASS, 7/7 |
| `npm run check:docs-links` | PASS, 133 archivos Markdown, 38 enlaces, 0 rotos |
| `npm run test:browser-smoke` | PASS, Chrome 158; viewports 390/320 sin overflow y 0 errores JavaScript |
| `npm run test:offline-smoke` | Exit 0; scan de 89 source/config actuales y 3 archivos built, 8 solicitudes locales/data, 0 errores JavaScript, display durante 1000 ms tras apagar el servidor |
| Build | PASS con warning existente de Vite por bundle Phaser de 1,253.94 kB |
| LSP | No disponible |

Los resultados de la tabla corresponden al corte de verificación reportado el
2026-12-03; no se volvieron a ejecutar al crear este informe. El QA manual de
teclado permanece `NOT_RUN`: la acción Tab previa fue denegada y no se reintentó.

## Estado y límites

La evidencia respalda ECO-401, ECO-402, ECO-403, ECO-404 y ECO-405 como gates de
software para esta rebanada. ECO-406 queda cerrada con la reconciliación
documental. El esfuerzo del plan es una estimación de 60 horas dentro de 48–72
horas, no un registro de tiempo realmente trabajado.

Esta ejecución no acredita comprensión o aceptación de jugadores, playtesting
humano, accesibilidad de teclado o asistiva, validez científica, balance, revisión
ambiental independiente ni aprobación del profesor. El producto software-only no
satisface el requisito de Liga 4 de mesa más electrónica con variables reales;
G-ACA-01 sigue reabierto y ECO-002 permanece bloqueada. No demuestra conexión USB
real, sensores, firmware ejecutado, LEDs, calibración, HIL, tablero, carcasa,
cableado ni hardware.
