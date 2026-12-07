# ECO-303 — render actualizado del póster

**Fecha:** 2026-11-25  
**Estado:** render de una página `PASS`; revisión científica y aceptación del
póster `PENDIENTE`  
**Archivos:** `entregables/poster/poster-ecogrid.html`,
`entregables/poster/poster-ecogrid.pdf`, `evidencias/ECO-303/poster-render.png`.

## Generación e inspección

- Playwright MCP imprimió el HTML en Chrome 158 con página A1 horizontal,
  `printBackground=true`, sin cabecera/pie del navegador.
- `pdfinfo entregables/poster/poster-ecogrid.pdf`: una página, A1 horizontal,
  `2383.92 × 1685.04 pt`, PDF 1.4, 61,403 bytes.
- `pdftoppm -png -r 120 -singlefile entregables/poster/poster-ecogrid.pdf
  evidencias/ECO-303/poster-render` generó el PNG actualizado. Se inspeccionó la
  página completa: texto y ecuaciones presentes, tres columnas legibles, sin
  recortes ni páginas adicionales.
- El primer intento imprimió dos páginas Letter aunque el HTML declaraba `@page`;
  se corrigió pasando formato A1 horizontal explícito y se volvió a generar e
  inspeccionar el PDF/PNG final.

## Límites pendientes

- Los modelos, parámetros y resultados de ejemplo siguen marcados candidatos o
  ficticios. La validación científica independiente, revisión humana, ensayo del
  guion y aceptación de ECO-303 siguen pendientes conforme a ADR-013.
- La evidencia de Web Serial en el póster procede de streams falsos de software;
  no demuestra permiso/puerto real, firmware cargado, LEDs, calibración ni HIL.
