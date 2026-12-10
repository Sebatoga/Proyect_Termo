# ECO-115 — Sensación de juego: efectos visuales y metas

- **Estado:** IMPLEMENTADA EN SOFTWARE (2026-12-10); falta revisión humana y prueba con el módulo. Rama `feat/eco-115-game-feel` (apilada sobre `feat/eco-114-interactive-play`).
- **Alcance:** consola local; reglas provisionales; sin crear energía en el modelo.

## Specs (ideas aprobadas por el usuario el 2026-12-10, citadas de la propuesta)

- **S1 (3)** «Daños visibles en la ciudad: edificios sin energía con ventanas apagadas y humo gris; al recuperar energía, las luces se encienden en cascada.»
- **S2 (4)** «Números flotantes: "+2 🪙" o "−1 habitante" suben y se desvanecen sobre el edificio o la estación donde ocurrió.»
- **S3 (5)** «Sacudida y destello de pantalla: un pequeño temblor de la escena al romperse la turbina y un destello amarillo al ganar un reto.»
- **S4 (8)** «Objetivos secundarios por partida: al inicio, tres metas opcionales ... con estrella por cada una.»
- **S5 (6)** «Gotita animada en la escena: que también aparezca dentro del paisaje, nadando en el río o sentada sobre la batería, según lo que comente.»
- **S6 (11)** «Racha de ciudad feliz: tres rondas seguidas cumpliendo el objetivo dan +1 vivienda gratis o un bono de monedas.»
- **S7 (9)** «Eventos sorpresa con decisión: a mitad de ronda, "Un vecino ofrece 0,2 kWh por 3 monedas, ¿aceptan?", con 10 s para decidir.»

## Decisiones (provisionales)

- S6: bono de **+5 monedas** cada 3 rondas seguidas (una vivienda gratis sumaría demanda permanente).
- S7: una oferta posible por ronda (~70 %), a los 45 s, 10 s para aceptar; sin respuesta se rechaza. Ofertas: comprar 0,2 kWh de excedente por 3, vender 0,2 kWh por 3, inversionista (+6 monedas y +5 kW no críticos esa ronda), donación verde (+3 monedas y +0,3 m³/s de caudal ecológico esa ronda).
- S4: tres metas por partida (semilla) entre: 3 viviendas, sin averías, vender 0,5 kWh, 1 investigación, 3 retos, 30 habitantes al final, racha de 3.

## Tasks

| ID | Specs | Ruta | Estado | Evidencia |
|---|---|---|---|---|
| T1 dominio: metas, racha, ofertas, estadísticas | S4, S6, S7 | inline | HECHA | tests/cityGameFeel.test.ts |
| T2 consola: metas, oferta, racha | S4, S6, S7 | inline | HECHA | 86bcb98 |
| T3 visuales: ciudad oscura, números flotantes, sacudida/destello, Gotita en la escena | S1–S3, S5 | inline | HECHA | 0260d4b, 4755158, 74c35e1 |
| T4 manuales, evidencia, navegador | S1–S7 | inline | HECHA | evidencias/ECO-115 |

## Log

- **L1** (2026-12-10, usuario, literal): «aplica la 3, 4, 5, 8,  6, 11 y 9»
- **L2** (2026-12-10) T1–T4 hechos; Vitest 507/507 (dos corridas); navegador con números flotantes, metas, racha y ciudad apagada. Evidencia `evidencias/ECO-115/ECO115-1-sensacion-de-juego-2026-12-10.md`.
