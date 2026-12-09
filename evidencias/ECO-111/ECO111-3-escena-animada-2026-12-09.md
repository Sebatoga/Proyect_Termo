# ECO111-3 — Escena animada de la red eléctrica (Fase 3), 2026-12-09

**Estado:** implementada y verificada en software. Revisión humana de UX/juego pendiente.

## Qué muestra (SVG en el DOM; Phaser sin cambios)

- **Sol y paneles** con brillo según la irradiancia de la ronda (la del escenario o la fijada por la luz del tablero).
- **Río partido** en agua que pasa por la turbina y agua que sigue por el cauce, con el mínimo ecológico en la leyenda.
- **Batería** con su carga y una marca ▲ carga / ▼ descarga / – sin cambios.
- **Ciudad de seis edificios** (2 críticos, 4 no críticos): ● con suministro / ○ sin suministro, no solo color. Lo recortado por la prioridad cuenta como sin suministro.
- Marco de la escena: normal, discontinuo (atención) o doble (crítico).
- **Origen rotulado:** «Proyección» mientras corre el reloj (reacciona a los controles), «Última ronda guardada» al cerrar y «Sin datos» antes de iniciar, mostrando solo las condiciones conocidas, sin inventar valores.
- Las cifras y alertas siguen visibles en una leyenda y un texto equivalente bajo el dibujo.
- **Movimiento:** cables con flujo y pulso de la marca de batería solo mientras corre la ronda; el botón «Movimiento: sí/no» y `prefers-reduced-motion` lo desactivan sin afectar la partida.

## Rediseño (pedido del usuario: más claro e intuitivo)

Escena con rótulos (SOL, BATERÍA, CIUDAD, TURBINA, CAUCE), cifras sobre cada elemento (kW solares, caudal turbina + cauce, % de batería, edificios con suministro), cables que se animan según qué fuentes generan y hacia dónde fluye la batería, edificios distintos con ✕ y ○ cuando no reciben energía y un texto «Cómo leerla». Los rótulos llevan halo oscuro para leerse sobre el río y los cables. Captura: `scene-d-redesign.png`.

## Verificación

Vitest todo en verde (tests nuevos: modelo de la escena, 9; integración, 4), typecheck, build, smoke y contraste PASS. Navegador a 1440, 390 y 320 px sin desbordamiento y sin errores de consola; capturas `scene-*.png` en esta carpeta.

## Límites

Dibujo esquemático con valores y modelos provisionales, no una instalación real; sin persistencia entre recargas; sin prueba con la placa ni con personas; los nombres de los edificios son ilustrativos. Pendientes: medallas por margen y consejos en vivo.
