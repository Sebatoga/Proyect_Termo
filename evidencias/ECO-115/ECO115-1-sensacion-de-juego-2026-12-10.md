# ECO115-1 — Sensación de juego: efectos visuales, metas, racha y ofertas (2026-12-10)

Rama `feat/eco-115-game-feel` (apilada sobre `feat/eco-114-interactive-play`). Ideas
aprobadas por el usuario: 3, 4, 5, 6, 8, 9 y 11. Reglas provisionales; nada crea energía.

| Idea | Implementación |
|---|---|
| 3 Ciudad dañada | Edificios sin energía (con datos de ronda) se oscurecen y echan humo gris; al volver la energía las ventanas se encienden en cascada. Antes de la primera ronda la ciudad no se marca como dañada. |
| 4 Números flotantes | Saltos de monedas (≥ 0,5), cambios de población y de excedente suben y se desvanecen sobre la escena; las ganancias en vivo continuas no flotan. |
| 5 Sacudida y destello | La escena tiembla al averiarse la turbina y destella al ganar un reto (respeta «Movimiento: no» y reduced-motion). |
| 6 Gotita en la escena | Una Gotita pequeña va al río (nada), la turbina, la batería, el sol o la ciudad según el tema del comentario. |
| 8 Metas | Tres metas por partida (semilla) con ★/☆/✗: 3 viviendas, sin averías, vender 0,5 kWh, 1 investigación, 3 retos, 30 habitantes, racha de 3. |
| 11 Racha feliz | +5 monedas cada 3 rondas seguidas cumplidas (bono en monedas: una vivienda gratis sumaría demanda permanente). |
| 9 Ofertas sorpresa | ~70 % de las rondas, a los 45 s, 10 s para aceptar: comprar/vender 0,2 kWh por 3, inversionista (+6 monedas, +5 kW no críticos), donación verde (+3, +0,3 m³/s ecológicos). |

## Verificación

- typecheck PASS; Vitest 507/507 en dos corridas seguidas (nuevas: `cityGameFeel`, `gameFeelViewModel`, `sceneFx` y pruebas de consola de metas, oferta, números flotantes y Gotita en la escena); balance (`cityBalance`) intacto.
- Rendimiento: un solo snapshot de ciudad y una sola proyección por render; las pruebas que simulan rondas completas tienen tiempo límite explícito de 20 s.
- Navegador (semilla 4242): al cerrar la ronda flotaron «+8 🪙» y «+0,3 kWh»; metas y racha visibles; con la perilla en 0 la ciudad quedó 3/6 apagada con humo y Gotita preocupada ([captura](ciudad-apagada-y-gotita.jpg)).

## Pendiente

Revisión humana de cuánto ayudan los efectos sin distraer; prueba con el módulo físico y en el equipo de la feria.
