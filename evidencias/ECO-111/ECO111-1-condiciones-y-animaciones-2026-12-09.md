# ECO111-1 — Condiciones de ronda, flujo causal y evaluación de misión, 2026-12-09

**Estado:** implementado y verificado en software. ECO-111 sigue **EN REVISIÓN**:
faltan revisión UX/juego humana, auditoría de calidad y prueba con tablero y jugadores.

## Qué se añadió (consola DOM; Phaser sin cambios)

- **Tarjeta de condición** (`#round-reveal`): ronda N de 6, título y pregunta guía de
  la copy existente (`provisionalRoundCopy.ts`), condición del escenario, tipo de datos
  (escenario simulado ◇ / tablero provisional ◆ / lectura inválida ⚠ / tablero
  esperando), acción siguiente y respaldo impreso. Nunca se rotula «validado».
- **Flujo causal** (`#flow-strip`): fuentes → batería y bus → cargas, con consigna
  solicitada → aceptada y aviso de límite ecológico; solo con la ronda ya resuelta.
- **Evaluación de misión** (`#mission-evaluation`): pendiente / victoria / derrota /
  no verificable a partir del `outcome` del scorecard existente. Los criterios ✓/✗ se
  derivan de sus razones (no se reevalúa); umbrales mostrados como provisionales;
  explicación causal con las rondas de carga crítica sin servicio.
- **Animación:** revelado de 320 ms y aparición escalonada del flujo (220 ms por etapa),
  una vez por cambio de ronda o de resultado, alternando dos fases CSS; sin bucles,
  parpadeo ni temporizador. `prefers-reduced-motion: reduce` anula toda animación.

Archivos: `src/console/createRoundPresentationViewModel.ts`,
`src/console/renderRoundPresentation.ts`, `src/console/createGameDashboardViewModel.ts`,
`src/console/renderGameDashboard.ts`, `src/console/physicalSimulation.ts`,
`src/console/provisionalRoundCopy.ts`, `src/console/gameDashboard.css`, `index.html`,
`tests/roundPresentationViewModel.test.ts`, `tests/gameDashboardViewModel.test.ts`,
`tests/physicalConsoleEntry.test.ts` y documentos 04, 08, 13, 17.

## Ampliación de animaciones (pedida por el usuario, 2026-12-09)

- Barras de turbina, batería y cargas crecen hasta su valor (700 ms, tras el flujo).
- Flechas del flujo se encienden tras cada etapa; criterios ✓/✗ aparecen uno a uno;
  la marca de la ronda actual hace un «pop» al avanzar. Todo una vez por cambio.
- **Defecto corregido:** el flujo, las tarjetas, la pista y los criterios se
  reconstruían en cada lectura del tablero (~12/s), lo que con el tablero conectado
  habría repetido la animación sin parar. Ahora solo se reconstruyen si cambia su
  contenido (test de regresión en `physicalConsoleEntry.test.ts`).
- Navegador: barra de turbina 0,37 a mitad de animación y 0,75 al final; con CDP
  `prefers-reduced-motion: reduce` todas las animaciones nuevas quedan en `none` y la
  barra muestra su valor final directamente. Vitest 266/266, typecheck y smoke PASS.

## Verificación

| Comando / prueba | Resultado |
|---|---|
| `npx vitest run` | 265/265 (nuevos: revelado de las 6 rondas, fin y reinicio; etiquetas de datos manual/tablero/inválido; pendiente, victoria, derrota y no verificable; flujo causal; entrada de punta a punta con 6 rondas y reinicio) |
| `npm run typecheck` | PASS |
| `npm run test:host-references` | 104/104 |
| `npm run build` | PASS (aviso de tamaño de Phaser ya existente) |
| `npm run test:browser-smoke` | PASS |
| `npm run test:contrast` | PASS |
| `npm run check:docs-links` | 0 enlaces rotos |
| `git diff --check` | limpio |
| WebView 1440×900 y 390×844 | sin desbordamiento (1425/1425, 375/375); capturas en esta carpeta |
| CDP `prefers-reduced-motion: reduce` | `animation-name: none` en tarjeta y flujo; el contenido se actualiza igual |

Las capturas se tomaron antes de dos retoques finales (concordancia «en la ronda 6» y
flechas del flujo más visibles). En la partida capturada (máximo hidro + batería
automática) el scorecard dio victoria 84,7 % / 72,6 %, con carga crítica sin servicio
en la ronda 6.

## Límites

- No hubo revisión humana de UX/juego ni prueba de lector de pantalla real; el teclado
  no cambia (no se añadieron controles) y el smoke cubre el salto al contenido.
- Los casos inválido y desconectado se verificaron con tests, no con el tablero.
- Umbrales, modelos y resultados siguen provisionales; la evaluación no es validación
  científica ni balance aprobado.
