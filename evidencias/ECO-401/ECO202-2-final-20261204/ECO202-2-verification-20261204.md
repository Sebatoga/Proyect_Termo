# ECO202-2 — verificación responsiva de UI

**Fecha:** 2026-12-04  
**Estado:** EN REVISIÓN / VERIFICACIÓN PENDIENTE. Los resultados de build y DOM
no son aceptación visual final ni aceptación humana.

## Alcance

El ajuste CSS en `src/console/physicalSimulation.css` permite que los dos
controles diagnósticos opcionales `#confirm-simulated-round` y
`#reset-simulated-session` compartan una fila a 390 px. Los controles principales
de confirmar y resetear la partida no cambiaron.

## Resultados observados

- La build de producción posterior al cambio CSS pasó. Emitió
  `index-DNIWcRPD.css` y `index-TtC40bdc.js`; permanece el warning de Vite por el
  chunk Phaser de 1,255.23 kB.
- `npm test` pasó 232/232 y `npm run typecheck` pasó **antes** del cambio CSS; no
  se volvieron a ejecutar después. Tras el cambio, `npm run test:contrast` pasó
  1/1 y el frontend draft guard pasó limpio para 1 archivo,
  `src/console/physicalSimulation.css`.
- Playwright inspeccionó el DOM de la build servida en `127.0.0.1:4181`. A
  390×844, los controles diagnósticos comparten y=2887.6, cada uno mide
  148.5×95 px y hay 12 px entre ellos; no hubo overflow de texto. Los botones
  reales del jugador comparten y=834 y miden 159.2×49 y 159.5×49 px.
- A 320×640, `documentElement.clientWidth` y `scrollWidth` fueron 305 px y los
  controles diagnósticos se apilaron como antes. Tras inyectar estrés de texto
  (line-height 1.5, margen de párrafo 2em, letter spacing .12em y word spacing
  .16em), ambos anchos siguieron en 305 px y los controles probados no tuvieron
  overflow de texto.
- A 1440×900 en tema oscuro, ambos anchos fueron 1425 px, los botones reales del
  jugador midieron 48 px de alto y los controles diagnósticos permanecieron
  apilados. Fondos medidos: modo claro `rgb(241,246,242)` y oscuro
  `rgb(7,24,23)`. La consola de producción reportó 0 errores.
- La ejecución detect no-reflow con configuración Inter/radius devolvió `[]` a
  1440 y 390 px. El detector con reflow falló con `Unexpected token ';'`; el mismo
  error ocurrió en una fixture HTML mínima. Es un fallo del detector/herramienta,
  no un resultado adverso del producto.

## Límites y estado

No se capturaron screenshots en esta verificación. `npm run test:browser-smoke` no
se ejecutó porque el script existente escribe una captura y el usuario lo
prohibió. No se intentó Tab; la denegación previa de permiso para captura no se
eludió. LSP no estuvo disponible porque el socket del daemon no llegó a ser
accesible.

Dos rondas independientes de revisión visual previas informaron `REVISE`. Esta
continuación no reinicia esas revisiones y no equivale a revisión visual final,
aceptación humana o de diseño. No demuestra el criterio de aprendizaje de ≤90 s,
playtest humano, prueba de teclado, auditoría WCAG completa, validez científica,
hardware/LED ni aprobación académica. ECO-202 permanece **PENDIENTE** hasta un
playtest humano cronometrado; ECO-201 permanece pendiente de hardware/LED y
confirmación humana. No hubo cambio de decisión de producto; ADR-014 sigue
operativa.
