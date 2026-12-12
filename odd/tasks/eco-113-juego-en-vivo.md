# ECO-113 — Juego en vivo: distribución, economía en tiempo real y escena animada

- **Estado:** IMPLEMENTADA EN SOFTWARE (2026-12-09); falta revisión humana de UX/juego. Rama `feat/eco-113-live-play` (apilada sobre `docs/game-manual-print`, PR #6). Runner: Vitest + `tsc`.
- **Alcance:** consola local; valores de juego provisionales; sin cambios en valores impresos del póster.

## Specs (pedido del usuario, 2026-12-09, citado)

- **S1** «la parte donde esta la red electrica en vivo si yo quiero contruir una casa o alguna mejora tengo que bajar y pierdo de vista la red electrica en vivo, aparte las lecturas del tablero tambien quedan muy lejores, la idea es que a la hora de jugar pueda ver todo con una mejor distribución de la imagen.»
- **S2** «que la ganancia de dinero y las mejoras se puedan realizar en tiempo real, no que toque esperar hasta el final de cada ronda.»
- **S3** «que la animación sea un poco mas desarrollada y que cuando se haga una mejora por ejemplo de los paneles solares la animación cambie y se vea un panel solar mejor.»
- **S4** «que la annimación no sean cubos estaticos sino que tenga movimiento la animación que se vea mas vivo como si estuviera en un juego»

## Decisiones de diseño (provisionales)

- **S1:** en pantallas anchas, escena + reloj en una columna fija (sticky) y, al lado, tarjeta de ronda, lecturas del tablero, proyección y «Tu ciudad». En móvil se mantiene una columna.
- **S2:** mientras corre el reloj, monedas y excedente se acumulan en vivo en proporción al tiempo, solo si la proyección en vivo cumple el objetivo; al cerrar la ronda se liquida la fracción restante con la ronda guardada (los totales por ronda no cambian si las decisiones no cambian). Construir, mejorar y reparar se permiten durante la ronda y se aplican a la ronda en curso; la reparación devuelve la hidro desde ese instante. Población y racha siguen cambiando al cierre.
- **S3/S4:** escena con nubes, rayos del sol, partículas de agua, pulsos de energía en cables, humo industrial, ventanas, vehículos; paneles, turbina y batería cambian de aspecto por nivel de mejora; respeta «Movimiento: no» y `prefers-reduced-motion`.

## Tasks

| ID | Specs | Ruta | Estado | Evidencia |
|---|---|---|---|---|
| T1 distribución de juego en dos columnas | S1 | inline | HECHA | 68c4e9c |
| T2 economía y acciones en tiempo real | S2 | inline | HECHA | 3299781 |
| T3 escena animada con mejoras visibles | S3, S4 | inline | HECHA | ce55073 |
| T4 pruebas, balance, navegador, docs | S1–S4 | inline | HECHA | evidencias/ECO-113 |

## Log

- **L1** (2026-12-09, usuario, literal): «esta bien la ultima implementación que se le hizo al proyecto uno de los primcipales problemas que veo es la distribución de la pagina porque la parte donde esta la red electrica en vivo si yo quiero contruir una casa o alguna mejora tengo que bajar y pierdo de vista la red electrica en vivo, aparte las lecturas del tablero tambien quedan muy lejores, la idea es que a la hora de jugar pueda ver todo con una mejor distribución de la imagen. Una de las mejoras que puedes implementar al juego es que la ganancia de dinero y las mejoras se puedan realizar en tiempo real, no que toque esperar hasta el final de cada ronda. Tambien necesito que la animación sea un poco mas desarrollada y que cuando se haga una mejora por ejemplo de los paneles solares la animación cambie y se vea un panel solar mejor. Aparte que la annimación no sean cubos estaticos sino que tenga movimiento la animación que se vea mas vivo como si estuviera en un juego»
- **L2** (2026-12-09) T1–T4 hechos; typecheck, Vitest 453/453, build, smoke y contraste PASS; balance intacto; navegador: monedas en vivo 0 → 0,53 en 8 s, cierre en 8, mejora FV visible. Evidencia `evidencias/ECO-113/ECO113-1-juego-en-vivo-2026-12-09.md`.
