# ECO109-26 — Sesión primaria única para entradas de dispositivo (gate 4 del plan híbrido), 2026-12-08

**Estado:** software integrado con fixtures/líneas pegadas; **sin hardware**. No cierra
G1, HW-BANK-01, calibración, HIL, ECO-107 ni ECO-109.

## Objetivo

Cumplir la sección 4 de `docs/23_PLAN_MVP_HIBRIDO_LIGA4.md`: que el bridge de
snapshots host conduzca la partida primaria en lugar de una segunda sesión
paralela, y que la consola muestre el origen de cada ronda.

## Cambios

- `src/application/round-session/createPhysicalHostBridge.ts`: la resolución de
  ronda se extrae a una función común; se añaden `confirmManual(decision)` (respaldo
  de consola, rechazado con `DEVICE_CONNECTED` mientras una entrada del dispositivo
  aceptada conduce la sesión) y `roundSources` en el snapshot (`manual` o `device`
  con secuencia, calibración declarada y condiciones aplicadas por la política).
- `src/console/physicalSimulation.ts`: la partida `#physical-simulation` usa el
  bridge como sesión única; el formulario es respaldo manual. Las entradas del
  dispositivo resuelven la ronda actual en el mismo historial, con `data-source`
  `manual`, `serial` o `pasted-lines`, y la explicación causal usa las condiciones
  aplicadas por el dispositivo en vez de las del escenario fijo.
  `#physical-source` anuncia la fuente activa y los rechazos.
- `src/console/physicalHostSimulation.ts` y la sección `#device-physical-simulation`
  se eliminaron; la política provisional se movió a la partida principal.
- `src/main.ts`: las líneas pegadas y Web Serial alimentan la misma partida;
  «Reiniciar lectura» reinicia la partida como antes reiniciaba la sesión separada.

## Reglas de flujo

- Mientras el dispositivo tenga una entrada aceptada, el formulario queda bloqueado.
- Desconexión: se puede continuar manualmente; el dispositivo vuelve a usarse solo
  tras reiniciar la partida (el bridge rechaza `INPUT_DISCONNECTED`).
- Inválido, fuera de rango, replay, confirmación inactiva o antigüedad excedida no
  avanzan la ronda (cubierto por los tests existentes del bridge).

## Pruebas (2026-12-08, esta sesión)

| Comando | Resultado |
|---|---|
| `npx vitest run tests/physicalHostBridge.test.ts` antes de implementar | 4 fallos esperados (`confirmManual is not a function`), 15 pasan |
| `npx vitest run tests/physicalHostBridge.test.ts tests/physicalConsoleEntry.test.ts tests/consoleDeviceObservation.test.ts` | 3 archivos, 38/38 PASS |
| `npm run typecheck` | exit 0 |
| `npx vitest run` | 23 archivos, 237/237 PASS |
| `npm run build` | exit 0; warning existente de chunk Phaser 1,254.95 kB |
| `npm run test:browser-smoke` (captura en `/tmp`, no versionada) | PASS en Chrome 158 |
| `npm run test:contrast` / `npm run test:docs-links` | PASS / PASS |
| `npm run test:offline-smoke` | **NO EJECUTADO**: puerto 4174 ocupado por un `serve:offline` iniciado a las 14:24, antes de esta sesión; no se detuvo |

El smoke de navegador ya fallaba en `HEAD` por dos marcadores de texto obsoletos
(«Juego cooperativo digital», «modo simulado») tras los cambios de copy; se alinearon
con los encabezados actuales del área de diagnóstico.

## Límites

Las líneas pegadas y los tests usan fixtures; Web Serial solo se probó con un puerto
falso. Ninguna lectura proviene de una placa. Valores, política y resultados siguen
provisionales. No hay revisión UX humana del nuevo flujo.
