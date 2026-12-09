# ECO-112 — Ciudad en vivo: construir, monedas, mejoras, daños y crisis

- **Estado:** EN CURSO (2026-12-09) — software completo y verificado; balance provisional ajustado por simulación (L6); faltan playtest, revisión UX, HW-HIL y revisión científica. Entrada: respuestas del usuario del 2026-12-09.
- **Alcance:** cambia el objetivo de «sobrevivir seis rondas» a «hacer crecer la ciudad mientras
  se gestiona la energía». Valores y modelos siguen **provisionales** (gameplay, no ciencia).
- **Fuera de alcance:** persistencia entre recargas (guard de `localStorage` intacto), validación
  científica, hardware nuevo.

## Reglas pedidas por el usuario

1. Seis rondas de **120 s** de decisión cada una (tiempo real; el modelo físico sigue con intervalo fijo).
2. La ciudad tiene **viviendas, comercio e industria**. Construir cuesta **energía excedente**.
3. Cada edificio **sube la demanda de forma permanente** (más comercio o industria, más consumo).
4. Comercio e industria generan **monedas**, limitadas por la **población** que aportan las viviendas
   (sin viviendas no hay gente para trabajar).
5. Las monedas mejoran la **fotovoltaica, la hidroeléctrica y la batería** y pagan **reparaciones**.
6. **Daño de la hidro, aleatorio con semilla**: depende de la carga sostenida. Al máximo del
   potenciómetro (200 % de la carga nominal): 80 % de daño tras 6 s; a la mitad (100 %): ~5 %.
   Una hidro dañada **no genera** hasta pagar la reparación, aunque cambie la ronda.
7. **Dos de las seis rondas** traen una crisis de ciudad con más demanda.
8. Si una ronda **no cumple el objetivo energético**, la gente se va; a la **segunda ronda fallida
   seguida** se pierde la partida.

## Decisiones de diseño (provisionales, mías, a revisar)

- **Aleatoriedad reproducible:** PRNG con semilla por partida (`mulberry32` sobre un hash de
  semilla, ronda y canal). Es una función pura: proyectar o reproducir una ronda no consume
  azar. La consola elige la semilla al iniciar o reiniciar la partida.
- **Carga de la hidro** = consigna pedida / 1,5 m³/s (nominal). Riesgo por ronda según la carga
  sostenida ≥ 6 s: 0 con carga ≤ 0,5; lineal hasta 5 % con carga 1; lineal hasta 80 % con carga 2.
  Se sortea **una vez por ronda**.
- **Energía excedente** = energía generada que sobra tras la demanda de la ronda (kWh), acumulada en
  un «fondo de excedente». Construir gasta del fondo.
- **Objetivo energético por ronda:** cobertura crítica ≥ 80 % y total ≥ 70 % de la demanda
  efectiva (mismos umbrales provisionales de la misión; lo recortado por prioridad cuenta como no atendido).
- **Ronda fallida:** la población baja un 25 %; si es la segunda seguida, derrota. Una ronda cumplida
  reinicia la racha y la población crece hacia la capacidad de las viviendas.
- **Crisis:** dos rondas elegidas por semilla entre la 2 y la 6; demanda total ×1,35 esa ronda.
- **Fin:** victoria al terminar la ronda 6 sin derrota; derrota inmediata tras dos fallos seguidos.

## Parámetros iniciales (provisionales)

| Concepto | Valor |
|---|---|
| Ciudad inicial | 2 viviendas, 1 comercio, 1 industria; 20 habitantes; 0 monedas |
| Costo de construir (kWh de excedente) | vivienda 0,3 · comercio 0,5 · industria 0,8 |
| Demanda permanente por edificio | vivienda +3 kW crítica · comercio +5 kW no crítica · industria +8 kW no crítica |
| Capacidad de vivienda / empleos | 10 habitantes por vivienda · comercio 6 empleos · industria 8 empleos |
| Monedas por ronda a plantilla completa | comercio 3 · industria 5 (× min(1, población / empleos)) |
| Mejoras (monedas) | fotovoltaica +25 % de área (5, 3 niveles) · hidro +5 pt de eficiencia (6, 3 niveles) · batería +0,5 kWh (4, 3 niveles) |
| Reparar la hidro | 6 monedas |

## Fases

A dominio puro con tests · B integración en sesión, bridge y reloj · C interfaz (skyline, construir,
monedas, mejoras, reparar) · D docs, evidencia y commits.

## Specs (requisitos del usuario, 2026-12-09, citados)

- **S1** «Seis rondas de 2 minutos reales cada una.»
- **S2** «Construir viviendas, comercios e industrias cuesta energía excedente. Los edificios aumentan permanentemente la demanda.»
- **S3** «Las viviendas aportan población; comercio e industria necesitan trabajadores para generar monedas. Las monedas sirven para mejorar la fotovoltaica, la hidroeléctrica y la batería, y para reparar daños.»
- **S4** «Dos de las seis rondas presentan crisis que elevan la demanda.»
- **S5** «La hidroeléctrica puede dañarse por sobrecarga sostenida: al máximo del potenciómetro, equivalente al 200 % nominal, hay un 80 % de probabilidad tras 6 segundos; a la mitad, 100 % nominal, aproximadamente un 5 %. El daño debe ser aleatorio y reproducible mediante semilla. Si se daña, permanece fuera de servicio entre rondas hasta pagar la reparación.»
- **S6** «Si no se cumple el objetivo energético de una ronda, parte de la población se marcha. Dos rondas fallidas consecutivas causan la derrota.»
- **S7** (revisión pedida) «Que el skyline refleje realmente la construcción y el estado de la ciudad.»
- **S8** «Que proyección, demanda, excedentes, batería, daños, reparación y scorecard sean coherentes entre sí y con el resultado final.»
- **S9** «Que el daño y las crisis sean reproducibles y que las lecturas inválidas o la desconexión no provoquen resultados inventados o duplicados.»
- **S10** «Que los textos, manual y reglas visibles coincidan con el comportamiento real.»
- **S11** «Que los modelos sigan separados de la presentación y que el juego conserve su funcionamiento local/offline y los límites del proyecto híbrido.»

## Tasks

Rama `feat/eco-112-live-city` (worktree desde `origin/main` 09d179b). Runner: Vitest + `tsc`.

| ID | Specs | Ruta | Estado | Evidencia |
|---|---|---|---|---|
| T1 dominio previo (reglas, modelo, riesgo, integración en sesión) | S1–S6 | inline (sesión anterior) | HECHA | a9b7420, d808945 |
| T2 coherencia de dominio: excedente = energía no atendida ni almacenada; acciones bloqueadas durante la ronda o con partida terminada; cierre idempotente; canal de azar de crisis separado del de daño; resultado final único ciudad + scorecard | S2, S5, S6, S8, S9 | inline | HECHA | 6e779b1, 11cb33d |
| T3 ronda efectiva (plan de ciudad + crisis + daño) en proyección, escena y objetivo de ronda proyectado | S7, S8 | inline | HECHA | 6e779b1 |
| T4 skyline dinámico desde la composición de la ciudad y la avería | S7 | inline | HECHA | 6e779b1 |
| T5 final coherente en consola (derrota anticipada, evaluación, tarjeta, reloj) y semilla visible/reproducible | S6, S8, S9 | inline | HECHA | 6e779b1 |
| T6 textos: manual en la app, docs/17, alertas | S10 | inline | HECHA | dca1887 |
| T7 verificación integral (typecheck, Vitest, build, navegador) y docs 04/07/08/00 + evidencia | S1–S11 | inline | HECHA (offline smoke NO EJECUTADO) | evidencias/ECO-112/ECO112-1 |

Ruta: inline (sin Writer trigger: una sola unidad de comportamiento encadenada; sin paralelismo).

## Log

- **L1** (2026-12-09, pedido del usuario, resumen literal de requisitos en `## Specs`): «Mi objetivo es que completes lo que falta de ECO-112. Antes de modificar código, inspecciona el estado real y distingue lo ya implementado de lo pendiente.»
- **L2** (2026-12-09) Auditoría: implementado dominio (`cityRules`, `cityModel`, `cityRisk`, `createCityGame`), plan por ronda en el bridge, reloj 120 s, vigilancia de daño en el controlador y panel «Tu ciudad». Defectos: proyección y escena usan la demanda base del escenario (no la de la ciudad/crisis); skyline fijo de 6 edificios; el excedente suma también lo que entró a la batería (doble conteo); «Victoria» de ciudad puede contradecir la scorecard y la derrota anticipada deja la evaluación «pendiente»; semilla `Date.now()` no visible; manual sin reglas de ciudad; backlog/estado/IA sin ECO-112. Baseline: typecheck PASS, Vitest 394/394.
- **L3** (2026-12-09) Implementado T2–T6 (commits 6e779b1, dca1887). Simulación de 200 semillas reveló un bloqueo real: descarga completa dejaba −5,6e-17 kWh y la ronda siguiente era irresoluble; corregido en `batteryDispatch` con invariante de 200 semillas (11cb33d; RED sin arreglo, GREEN con él). Verificación: typecheck PASS, Vitest 430/430, build PASS, contraste 2/2, browser smoke PASS, recorrido real en navegador (semilla 4242: construcción, avería, reparación, derrota anticipada coherente; 375 px sin desbordamiento). Offline smoke NO EJECUTADO (`/tmp/opencode/` ausente). Evidencia `evidencias/ECO-112/ECO112-1-ciudad-en-vivo-2026-12-09.md`.
- **L4** (2026-12-09) Balance: con los parámetros provisionales todas las estrategias simuladas pierden por éxodo; la ronda 6 genera ~17 kW frente a 100 kW y no puede cumplir el objetivo; crisis sobre las rondas 4–5 vuelven casi segura la doble falla. No se reajustó: requiere decisión del usuario (umbrales por ronda, crisis, escenario de la ronda 6) y playtest.
- **L5** (2026-12-09, usuario) «ahora sigamos con el arreglo del balance». Restricción adoptada: no cambiar valores impresos en el póster de la feria.
- **L6** (2026-12-09) Arnés `tests/cityBalanceHarness.ts`; halló un segundo bloqueo (mejora FV sin masa térmica → `UNSTABLE_STEP`), corregido en b2b5ced. Perfil nuevo: demanda base 22/10, 22/10, 28/12, 40/25, 30/15, 40/20 kW; batería inicial 0,8 (Normal) y 0,4 kWh (Difícil). Resultados y verificación en `evidencias/ECO-112/ECO112-2-rebalanceo-2026-12-09.md`; `tests/cityBalance.test.ts` fija los rangos. Vitest 435/435.
