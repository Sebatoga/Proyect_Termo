# ECO202-3 — Balance provisional de la partida, 2026-12-09

**Estado:** ajuste de parámetros de gameplay respaldado por simulación determinista.
No es playtest humano (ECO-202 sigue pendiente) ni validación científica (ECO-002).
Los valores son estimaciones de juego, no mediciones de una instalación.

## Problema observado

En la partida con el tablero real (ECO109-28) se ganó sin tomar decisiones: el hidro
generaba hasta 436 kW frente a 40–100 kW de demanda, la batería de 10 kWh cubría ~10
rondas de déficit y la prioridad «solo críticas» quitaba la demanda no crítica del
cálculo de cobertura, dando un 100 % artificial.

Simulación con los valores anteriores (seis rondas del escenario, irradiancia del
escenario): «máximo hidro + batería inactiva» ganaba con 100 % / 96,4 %; cualquier
estrategia con hidro ≥ 1 m³/s ganaba.

## Cambios

1. **Regla de prioridad:** la prioridad limita la carga no crítica que se atiende
   (`nonCriticalServiceFraction`), pero la demanda completa sigue contando en la
   cobertura total; lo recortado cuenta como no atendido.
2. **Parámetros provisionales** (`src/console/physicalScenario.ts`):
   salto bruto 20 → **3 m** (río de baja caída); batería 10 → **1 kWh**, energía
   inicial 2 → **0,3 kWh**. Modelos físicos sin cambios.

## Resultado de la simulación (cobertura crítica / total; umbrales 80 % / 70 %)

| Prioridad | Máx. hidro + inactiva | Máx. hidro + auto | Hidro 1 m³/s + inactiva | Hidro mínimo + auto | Máx. + carga temprano / descarga tarde |
|---|---|---|---|---|---|
| Confort (1) | derrota 81,5 / 66,3 | **victoria 84,7 / 72,6** | derrota 70,8 / 46,3 | derrota 37 / 23,5 | victoria 84,7 / 72,6 |
| Equilibrada (0,5) | derrota 81,5 / 60,6 | **victoria 90,2 / 71** | derrota 70,8 / 46,3 | derrota 37 / 23,5 | victoria 88,9 / 70,2 |
| Solo críticas (0) | derrota 81,5 / 51,9 | derrota 95,5 / 60,7 | derrota 70,8 / 45,1 | derrota 37 / 23,5 | derrota 95,5 / 60,7 |

Lectura: el hidro bajo pierde; dejar la batería inactiva pierde; «solo críticas»
protege la carga crítica pero pierde por cobertura total. Ganar exige hidro alto,
gestionar la batería y elegir una prioridad intermedia. El margen de victoria es
estrecho (≈ 71–73 % total), lo que da tensión pero conviene confirmarlo con personas.

## Verificación

Vitest 256/256 (tests que fijaban números del escenario anterior ahora derivan los
valores del escenario o de la regla), typecheck, referencias host 104/104, build y
browser smoke PASS. Pendiente: probar la partida con el tablero y con jugadores.
