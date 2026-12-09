# ECO112-2 — Rebalanceo provisional de la ciudad en vivo (2026-12-09)

Rama `feat/eco-112-live-city`. Parámetros de **gameplay provisionales**: la simulación usa
jugadores simulados con semilla; no es playtest con personas ni validación científica.

## Restricción

El póster de la feria (`entregables/poster/`) ya fijó valores impresos: costos de
construcción, demanda por edificio, monedas, mejoras, objetivo 80 %/70 %, crisis ×1,35,
curva de avería, reparación, constantes físicas, batería de 1 kWh y río 1,5–4 m³/s. **Ninguno
se cambió.** Solo se ajustaron valores que no aparecen en el póster.

## Cambios

| Valor | Antes | Ahora |
|---|---|---|
| Demanda base crítica / no crítica por ronda (kW) | 40/20, 40/20, 40/20, 60/40, 40/20, 60/40 | 22/10, 22/10, 28/12, 40/25, 30/15, 40/20 |
| Energía inicial de batería, Normal / Difícil | 0,3 / 0,15 kWh | 0,8 / 0,4 kWh |

## Defecto hallado por el arnés y corregido

Mejorar la fotovoltaica aumentaba el área sin su masa térmica; el paso explícito de la
temperatura de celda se volvía inestable y la ronda no se podía resolver (`pv:
UNSTABLE_STEP`, p. ej. semilla 29 con tres mejoras). Ahora la capacidad térmica escala con
el área (misma masa por m²). Commit `b2b5ced`, prueba RED→GREEN en `tests/cityCoherence.test.ts`.

## Arnés de balance

`tests/cityBalanceHarness.ts` juega partidas completas con semilla y aplica la avería como
si la consigna se sostuviera 6 s. Estrategias: pasiva (0 m³/s), temeraria (3 m³/s),
constante (1,5 m³/s, auto), planificador que lee la proyección (riesgo ≤ 5 %, guarda
batería), planificador que además crece la ciudad, y planificador arriesgado (≤ 80 %).

### Antes (200 semillas, Normal)

Todas las estrategias perdían; incluso el planificador: 0 victorias, 200 éxodos.

### Después (150 semillas)

| Estrategia | Normal: victorias | Edificios/partida | Difícil: victorias |
|---|---|---|---|
| Pasiva | 0 % | 0 | 0 % |
| Turbina al máximo | ≈ 6 % | 0 | ≈ 3 % |
| Constante 1,5 m³/s | ≈ 93 % | 0 | ≈ 89 % |
| Planificador sin crecer | ≈ 97 % | 0 | ≈ 91 % |
| Planificador que crece | ≈ 95 % (población final ≈ 24 vs 16) | ≈ 1,6 | ≈ 60 % |

Con el mismo caudal de 1 m³/s, batería en «auto» gana y batería «inactiva» pierde
(scorecard): la gestión de la batería decide. `tests/cityBalance.test.ts` fija estos
rangos con 80 semillas (RED con el perfil anterior, GREEN con el nuevo; ~11 s).

## Verificación

typecheck PASS; Vitest 48 archivos, 435/435; build PASS; contraste 2/2; enlaces de
documentación 7/7 y auditoría 150/66/0; browser smoke PASS (`javascript_errors=0`).
Navegador (semilla 4242, crisis en rondas 5 y 6): un plan con batería en «reserva» en la
ronda 5 y sin mejoras perdió por éxodo en la ronda 6; con mejoras de batería/FV y «auto» en
las rondas de crisis, la misma semilla terminó en **victoria** (solo la ronda 6 falló). Panel
de ciudad, evaluación y alertas coincidieron en ambos finales.

## Pendiente

Playtest con personas (tiempo real, avería por potenciómetro real), revisión UX y de juego,
partida con el tablero físico y revisión científica.
