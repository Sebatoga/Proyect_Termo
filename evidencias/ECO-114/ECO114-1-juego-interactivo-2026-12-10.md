# ECO114-1 — Juego más interactivo y divertido (2026-12-10)

Rama `feat/eco-114-interactive-play` (apilada sobre `feat/eco-113-live-play`, PR #7).
Ideas aprobadas por el usuario: 1, 3, 4, 5, 6, 7, 8 y 12. Reglas de juego provisionales;
ningún efecto crea energía (solo cambian demanda, eficiencias, caudal ecológico y riesgo).

| Idea | Implementación |
|---|---|
| 1 Eventos físicos | Retos de sensores con el módulo: nube (tapar 8 s cumpliendo objetivo, +3), sol pleno (linterna 8 s, +2), calor (+2 °C 5 s, +2). Sin módulo se reemplazan. |
| 3 Pulso de turbina | Seguir una marca entre 0,9 y 1,6 m³/s durante 20 s (±0,25); hasta +4 monedas. Indicador verde/amarillo/rojo. |
| 4 Emergencia | En crisis: botón de batería 3 veces en 6 s (el confirmar cierra la ronda, por eso no se usa) o «Arrancar reserva»; crisis ×1,35 → ×1,15. |
| 5 Pedidos ciudadanos | Hospital (100 % crítica 20 s seguidos, +3 / −2 habitantes), fábrica (≥ 90 % total 15 s, +4), escuela (batería ≥ 50 % a 20 s, +2). |
| 6 Cartas | Dos cartas por ronda (semilla), opcionales; costo al elegir, reembolsable hasta iniciar; premio si se cumple el objetivo. |
| 7 Mercado | 0,1 kWh de excedente → 1 moneda. |
| 8 Investigación | Bifaciales (+15 % FV), Kaplan (+5 pt, ½ riesgo), litio (95 %/90 %), red inteligente (−8 % no crítica); visibles en la escena. |
| 12 Narrador | Gotita, gota pixel con humor (feliz, preocupada, alarma, celebración, triste) que comenta lo más urgente. |

## Verificación

- typecheck PASS; Vitest 489/489 (nuevas: `cityInteractive`, `challenges`, `roundCardsViewModel`, `narratorViewModel` y pruebas de consola de mercado, investigación, cartas, pedido de la fábrica, emergencia en pantalla y Gotita); balance (`cityBalance`) intacto; build PASS; browser smoke PASS.
- Navegador (semilla 4242, 1440×900): carta «Río protegido» elegida; a los 20 s apareció «Pulso de la turbina» sobre la escena con el indicador, Gotita lo anunció y la columna fija midió 828 px ([captura](reto-pulso-y-gotita.png)).
- Rendimiento: cada render reutiliza una sola proyección (antes tres por tick).

## Pendiente

Prueba de los retos de sensores y de la emergencia con el módulo físico; revisión humana de diversión, dificultad de los retos y claridad de Gotita; rendimiento en el equipo de la feria.
