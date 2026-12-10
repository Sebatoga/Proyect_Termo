# ECO-114 — Juego más interactivo y divertido

- **Estado:** EN CURSO (2026-12-10). Rama `feat/eco-114-interactive-play` (apilada sobre `feat/eco-113-live-play`, PR #7). Runner: Vitest + `tsc`.
- **Alcance:** consola local; valores de juego provisionales; el modelo físico no crea energía (cartas e investigación solo cambian demanda, eficiencias, caudal ecológico y riesgo).

## Specs (ideas aprobadas por el usuario el 2026-12-10, citadas de la propuesta)

- **S1 (idea 1)** «Eventos que exigen moverse: a mitad de ronda aparece "¡Nube pasando! Tapen el sol 10 s" o "¡Ola de calor! Calienten el sensor"; si lo cumplen, ganan un bono.»
- **S2 (idea 3)** «Pulso de la turbina: girar el potenciómetro al ritmo de la demanda que sube y baja en pantalla; seguirla bien da monedas extra.»
- **S3 (idea 4)** «Botón de emergencia: en una crisis, pulsar confirmar varias veces rápido para "arrancar la reserva".»
- **S4 (idea 5)** «Pedidos de los ciudadanos: mensajes como "El hospital necesita energía estable 30 s" o "La fábrica pide turno extra", con recompensa o castigo.»
- **S5 (idea 6)** «Elegir entre dos cartas en pantalla: al revelar la ronda, escoger un evento.»
- **S6 (idea 7)** «Mercado de energía: vender el excedente a una ciudad vecina por monedas o guardarlo para construir.»
- **S7 (idea 8)** «Investigación: desbloquear tecnologías como un panel bifacial, una turbina Kaplan o una batería de litio, con efectos visibles en la escena.»
- **S8 (idea 12)** «Narrador o mascota: un personaje pixel (por ejemplo, una gota de agua) que comenta en vivo.»

## Decisiones de diseño (provisionales)

- **S3:** el botón confirmar del módulo cierra la ronda, así que la emergencia usa el **botón de batería 3 veces en 6 s** (vuelve a su modo original); sin módulo, un botón en pantalla. Efecto: en una ronda de crisis la ciudad baja el consumo (multiplicador de crisis ×1,35 → ×1,15 esa ronda).
- **S1:** retos de sensores solo con el módulo conectado; si no, se reemplazan por pedidos ciudadanos o pulso.
- **S5:** la carta es opcional (se puede jugar sin elegir).
- Recompensas: monedas (y un castigo de población en el pedido del hospital).

## Tasks

| ID | Specs | Ruta | Estado | Evidencia |
|---|---|---|---|---|
| T1 dominio: mercado, investigación, cartas, recompensas | S5–S7 | inline | EN CURSO | |
| T2 mercado e investigación en consola y escena | S6, S7 | inline | PENDIENTE | |
| T3 cartas de ronda en consola | S5 | inline | PENDIENTE | |
| T4 motor de retos y UI | S1–S4 | inline | PENDIENTE | |
| T5 narrador Gotita | S8 | inline | PENDIENTE | |
| T6 manuales, pruebas, navegador | S1–S8 | inline | PENDIENTE | |

## Log

- **L1** (2026-12-10, usuario, literal): «las siguientes recomendaciones me parecen buenas para que las apliques: 1,3,4, 5,6,7, 8 y 12»
