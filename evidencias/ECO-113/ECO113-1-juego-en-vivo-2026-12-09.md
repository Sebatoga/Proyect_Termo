# ECO113-1 — Juego en vivo: distribución, economía en tiempo real y escena animada (2026-12-09)

Rama `feat/eco-113-live-play` (apilada sobre `docs/game-manual-print`). Commits `68c4e9c`
(distribución), `3299781` (economía en vivo), `ce55073` (escena animada) y el de textos/docs.
Valores de juego provisionales; sin cambios en valores impresos del póster.

## Qué cambió

| Pedido | Implementación |
|---|---|
| S1 ver todo al jugar | En pantallas ≥ 64rem: reloj y escena en una columna fija (sticky) junto a tarjeta de ronda, lecturas del tablero, proyección, «Tu ciudad» y respaldo manual. La leyenda de la escena es plegable; «Tu ciudad» muestra primero las acciones. Móvil: una columna. |
| S2 dinero y mejoras en tiempo real | Monedas y excedente se ganan segundo a segundo mientras la proyección en vivo cumple el objetivo; al cerrar se liquida solo la fracción restante (totales por ronda iguales). Construir, mejorar y reparar se permiten con el reloj corriendo y se aplican a la ronda en curso; la reparación devuelve la hidro desde ese instante. |
| S3 mejoras visibles | Fotovoltaica: panel extra (N1), paneles con celdas y marco (N2), seguidor solar con destellos (N3). Hidro: segunda rueda, generador, turbina luminosa. Batería: hasta tres módulos extra. Destello al mejorar. |
| S4 más movimiento | Nubes, pájaros, autos en una calle, humo industrial, ventanas que titilan, rayos del sol, agua en movimiento, edificios con techos/puertas/ventanas que aparecen con animación, chispas en la turbina averiada y cielo de crisis. Respeta «Movimiento: no» y `prefers-reduced-motion`. |

## Verificación

- `npm run typecheck` PASS; Vitest 453/453 (nuevas: `tests/cityRealtime.test.ts` 7, pruebas de consola de economía en vivo, nivel de mejora y aparición de edificios); `npm run build` PASS; `npm run test:browser-smoke` PASS (reflow 390/320 px, 0 errores JS); contraste 2/2.
- `tests/cityBalance.test.ts` sigue PASS: el balance por ronda no cambia porque el arnés liquida rondas completas.
- Navegador (semilla 4242): a 1440×900 la columna izquierda (reloj + escena, 756 px) cabe en pantalla y queda fija; tras 8 s de ronda las monedas pasaron de 0 a 0,53 (8 × 8/120); al cerrar quedaron en 8; al comprar la mejora FV la escena mostró el panel extra con destello ([escena](escena-animada.jpg), [mejoras nivel 3](escena-mejoras-nivel-3.png), capturada forzando los atributos solo para inspección).

## Segunda pasada de detalle (pedido: «que todo tenga mas detalle ... Mejora la densidad de objetos como la ciudad»)

Cielo en degradado con estrellas y farolas encendidas cuando hay poca luz; montañas y colinas
de fondo; silueta densa de ciudad con ventanas que parpadean; árboles, ribera con rocas y
juncos, pez que salta, torre de transmisión con cables, acera con farolas y peatones;
partículas de energía que viajan por los cables cuando hay flujo; edificios reales con
colores y alturas variados, antenas, equipos de techo y árboles entre ellos. Todo respeta
«Movimiento: no» y `prefers-reduced-motion` ([captura](escena-detallada.jpg)).

## Pendiente

Revisión humana de UX y jugabilidad; partida con el módulo físico; rendimiento en el equipo de la feria.
