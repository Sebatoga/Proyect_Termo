# ECO-105 / ECO-204: recorrido del jugador con eventos de teclado

**Fecha:** 2026-12-08  
**Aplicación:** build estática local, servida en `http://127.0.0.1:4174/`  
**Asset probado:** `dist/assets/index-TtC40bdc.js`  
**SHA-256:** `27b4bcff15ea0f69f683dc65e5b89910d38dc1c671ed8edcf702f60c7412d424`  
**Método:** Playwright MCP con `Tab`, `Enter`, `Control+A` y teclas de dígito; sin ratón ni llamadas directas para cambiar el estado del juego.

## Recorrido observado

| Paso | Acción de teclado | Resultado observado |
|---|---|---|
| 1 | `Tab` desde la página recién cargada | Foco visible en «Saltar al contenido principal». |
| 2 | `Enter` | Navegación a `#main-content`; foco en el `main` «Partida cooperativa». |
| 3 | `Tab` | Foco en el campo numérico «Consigna hidro», con outline sólido de 3 px. |
| 4 | `Control+A`, `4`, `Tab`, `Tab`, `Enter` | El valor 4 se marca inválido; el aviso anuncia el rango 0–3 m³/s y paso de 0,1. La partida permanece en ronda 1, historial vacío. El foco vuelve al campo hidro para corregirlo. |
| 5 | `Control+A`, `1`, `Tab`, `Tab`, `Enter` | Se acepta la decisión y avanza a ronda 2. Aparece el registro de ronda 1; se elimina el aviso de error. El foco queda en «Confirmar ronda». |
| 6 | `Tab`, `Enter` sobre «Reiniciar partida» | Reinicia a ronda 1, borra el historial y conserva el foco en «Reiniciar partida». |

Errores de consola observados tras el recorrido: **0**. No se capturaron imágenes.

## Alcance

Esto verifica en Chromium el camino de teclado simulado por Playwright para saltar
al contenido, editar la consigna, confirmar, recuperar una entrada inválida y
reiniciar. No es una sesión manual de una persona con teclado físico, no cubre
tecnologías asistivas ni lectores de pantalla, no es una auditoría WCAG completa,
y no demuestra que un jugador nuevo entienda el juego. El recorrido tampoco jugó
las seis rondas completas. El playtest humano digital de ECO-202 y la revisión
humana UX siguen pendientes.
