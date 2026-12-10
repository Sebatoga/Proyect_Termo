# Requisitos oficiales → implementación → evidencia

**Fuente primaria:** `referencias/Proyecto Termodinamica y MF 2026-2.pdf`, págs. 1–4; esta matriz es interpretación de requisitos, no transcripción completa. Consultar el PDF ante cualquier discrepancia.

## Estado vigente — actualizado el 2026-12-10

Desde el rebaseline del 2026-12-08 hubo evidencia física nueva:

- **Banco y flash (ECO109-27, 2026-12-08):** ESP32-C6 identificada, firmware EcoGrid
  grabado, LDR calibrada (`ldr10k-gpio0-20261209`) y las seis entradas observadas como
  válidas. [Evidencia](../evidencias/ECO-109/ECO109-27-banco-ldr-flash-2026-12-08.md).
- **Partida de seis rondas con el tablero real (ECO109-28, 2026-12-09):** por Web
  Serial; la luz real sobre la LDR cambió la generación solar (20 → 5,9 kW), el
  potenciómetro fijó el caudal y la generación hidro, el caudal ecológico limitó la
  turbina en los ríos bajos y el modo de batería cambió el despacho.
  [Evidencia](../evidencias/ECO-109/ECO109-28-hil-seis-rondas-2026-12-09.md).
- **Revisión científica asistida por IA (ECO-002, 2026-12-09):** unidades SI, primera
  ley en bus y batería, continuidad y caudal ecológico verificados computacionalmente
  (`tests/scientificReview.test.ts`). No es revisión humana independiente.
  [Evidencia](../evidencias/ECO-002/revision-cientifica-ia-2026-12-09.md).
- **Juego en vivo (ECO-112 a ECO-116, 2026-12-09/10):** economía de ciudad, retos,
  escena animada y mercado de batería sobre la misma sesión física. Vitest 426/426.

La partida con el tablero real es una prueba **informal**: no sustituye los casos
formales `HW-SAFE-01`/`HW-HIL-01/02`, la revisión eléctrica independiente ni la
aceptación docente. Los parámetros y modelos siguen provisionales. G-ACA-01 sigue
abierto: no se registra respuesta del profesor.

## Historia — dirección híbrida seleccionada por el usuario (2026-12-08)

El usuario selecciona perseguir el objetivo híbrido de Liga 4: juego de mesa y
electrónica donde variables físicas verificadas afecten las rondas. Esta es una
dirección de producto, no evidencia de implementación ni aprobación docente.
R13/G-ACA-01 siguen abiertos hasta demostrar la causalidad física, seguridad y
aceptación exigibles; no se registra respuesta del profesor. La rebanada digital
ECO-401–405 queda como evidencia histórica y software reutilizable. En esa fecha el
preflight ECO109-25 solo demostraba la build CDC genérica; el flash, el serial físico,
los sensores y la partida con el tablero llegaron después (ver «Estado vigente»).

## Overlay del pivote software-only histórico — 2026-12-03
El producto pedido por el usuario es software-only, local offline, cooperativo y de
seis rondas en un dispositivo. Esta decisión de producto no cambia la fuente
académica. R13 permanece **NO SATISFECHO** por ausencia del juego de mesa y la
integración electrónica con variables reales; G-ACA-01 se reabre. No se registra
aprobación docente. Los requisitos R01–R15 continúan sujetos a su evidencia y ningún
test del flujo digital constituye validación de ciencia, hardware o aceptación del
curso. Los módulos de simulación/UI existentes se reutilizaron; ECO-401–405 están
cerradas como gates de software y el flujo completo se observó como prototipo jugable.
Esto no cierra R13 ni los gates humanos, científicos, de hardware o académicos. Ver
backlog ECO-401–406 y plan de 48–72 horas.

| ID | Fuente del PDF | Requisito derivado | Solución/archivo | Evidencia actual | Estado (2026-12-10) |
|---|---|---|---|---|---|
| R01 | p.1, §1, «Alcance técnico mínimo» | fenómeno termo + fluidos activos | `docs/02_MODELOS_FISICOS.md`; `src/simulation/pv.ts` (FV con balance térmico), `src/simulation/hydro.ts` (hidro de pasada) | `tests/generationModels.test.ts` (vectores de referencia); ECO109-28: la luz real cambió la FV y el potenciómetro el caudal y la potencia hidro | **IMPLEMENTADO Y OBSERVADO (provisional)** — validación científica independiente pendiente |
| R02 | p.1, §1, «Alcance técnico mínimo» | hipótesis, I/O, ecuaciones, unidades, límites, validación | `docs/02_MODELOS_FISICOS.md`, `docs/09_PLAN_PRUEBAS.md` | contrato SI con hipótesis, límites y vectores; `tests/scientificReview.test.ts`; revisión ECO-002 del 2026-12-09 | **DOCUMENTADO** — validación por revisor humano y tolerancias pendientes |
| R03 | p.1, «Propósito formativo» | balances de masa/energía, calor, flujo, presión, eficiencia, entropía como conocimiento aplicable | balance térmico de la celda, continuidad del río (turbina + bypass), balance del bus y la batería, eficiencias | revisión ECO-002: primera ley en bus y batería y continuidad verificadas | **PARCIAL** — entropía y ciclos de potencia no se modelan (ver brechas); gate final |
| R04 | p.2, Regla I | no trivia; termo+fluidos determinan juego | `docs/01_GDD.md`; sesión de rondas `src/application/round-session/` | ECO109-28: consigna del jugador → caudal → potencia; caudal ecológico limita la turbina; luz y temperatura cambian la FV | **CUMPLIDO EN PROTOTIPO** — falta playtest con público |
| R05 | p.2, Regla I | eléctrica/electrónica + tercera ingeniería | [25_INTEGRACION_INTERDISCIPLINARIA.md](25_INTEGRACION_INTERDISCIPLINARIA.md); módulo ESP32-C6 (`firmware/esp32-c6/`), bus y batería (`src/simulation/batteryDispatch.ts`); ingeniería ambiental vía caudal ecológico y felicidad por cuidar el río | aporte de cada área, relación de variables y qué no funcionaría sin cada una, verificado contra el código; ECO109-27/28 | **CUMPLIDO** — el equipo debe revisarlo y poder explicarlo |
| R06 | p.2, Regla II | acabado, identidad, historia y hardware integrado/protegido | nombre, identidad visual, narrativa y mascota en la consola; `entregables/manual/`; montaje | ECO109-28 registra falsos contactos del DS18B20 y desconexiones USB; pendiente rotular botones y fijar cableado | **ABIERTO — riesgo alto**: identidad lista; no hay evidencia de montaje terminado y protegido |
| R07 | p.2, Regla III | IA documentada, autoría/verificación | `docs/07_PROCESO_IA.md`; evidencias por tarea | bitácora completa hasta el 2026-12-10, con herramienta, propósito, resultado, correcciones y verificación; donde no quedó constancia de la herramienta se indica | **CUMPLIDO** — mantenerla al día en cada sesión |
| R08 | p.1, §2 | máximo 3 integrantes | `docs/10_ENTREGABLES_ACADEMICOS.md` | tabla de roles con responsables `PENDIENTE` | **PENDIENTE** — completar nombres y roles |
| R09 | p.2–3, Entregable 1 | pitch <=7 minutos, concepto, principio, integración, diagrama bloques, IA | `docs/10_ENTREGABLES_ACADEMICOS.md`, `entregables/pitch/` | PDF general y técnico con guion cronometrado; ensayo humano pendiente | EN REVISIÓN |
| R10 | p.3, Entregable 2 | modelo, comparación esperado/real, casos límite, código, manual, IA, aportes | [24_EVIDENCIAS_SUSTENTACION.md](24_EVIDENCIAS_SUSTENTACION.md), `docs/09_PLAN_PRUEBAS.md`, `docs/10_ENTREGABLES_ACADEMICOS.md`, `docs/17_COMO_JUGAR.md` | código y pruebas; registro de decisiones en `docs/00`; manual; comparación esperado/obtenido de las seis rondas con el tablero real (error ≤ 0,3 %) y de entradas en condiciones normales y límite, comprobada por `tests/expectedVsObtained.test.ts`; instrucciones de operación y seguridad del stand | **CASI COMPLETO** — faltan los nombres y aportes individuales; ECO-302 `NOT_RUN` |
| R11 | p.3, Entregable 2 | feria, stand y póster | `entregables/poster/` | póster 70×100 cm en PDF | **EN REVISIÓN** — falta ensayo del stand |
| R12 | p.4, §5, Liga 4 | termo aplicada a energía alternativa | FV con proxy de luz y efecto térmico; hidro de pasada; batería/bus | ECO109-28; revisión ECO-002 (el calor reduce la FV ≈ 5 % a la escala de 60 s por ronda) | **IMPLEMENTADO (provisional)** — hallazgos de ECO-002 por explicar |
| R13 | p.4, §5, Liga 4 | **juego de mesa + electrónica; variables reales afectan el juego** | `docs/23_PLAN_MVP_HIBRIDO_LIGA4.md`; módulo físico + consola por Web Serial | ECO109-28: seis rondas con el tablero real; causalidad de luz, potenciómetro y batería observada | **DEMOSTRADO DE FORMA INFORMAL** — faltan HW-SAFE/HW-HIL formales, montaje seguro y aceptación; G-ACA-01 abierto sin aprobación docente |
| R14 | p.3, Seguridad | operación segura para aula/feria | baja tensión USB; sin agua, calor ni batería de potencia (`docs/18_MANUAL_HARDWARE.md`, «Seguridad obligatoria») | reglas documentadas; sin acta de inspección | **PENDIENTE** — falta análisis de riesgos e inspección antes de probar con público |
| R15 | p.2, Evaluación | rigor, integración, coherencia, hardware/software, validación, calidad | `docs/05_CRITERIOS_ACEPTACION.md` | revisión conjunta al cierre del MVP | PENDIENTE — gate final |

## Brechas conscientes
- El tablero es la superficie principal y la consola el apoyo. Desde ECO109-28 la entrada física resuelve la ronda principal, pero solo en una prueba informal; R13 no se declara satisfecho hasta los casos formales, el montaje seguro y la aceptación.
- ADR-004, ADR-010, ADR-014 y los cortes software-only se conservan como historia. G-ACA-01 cerró históricamente en 2026-10-23 por corrección de alcance, no por autorización docente; se reabrió el 2026-12-03 y permanece abierto tras la selección híbrida del usuario el 2026-12-08 hasta evidencia y decisión académica.
- Entropía y ciclos de potencia aparecen en propósito/evaluación como contenidos de la disciplina, pero Liga 4 no exige implementar **todos** los fenómenos. Evitar atribuir a un modelo PV/hidro una simulación de entropía no desarrollada.
- Fechas en el documento son sugeridas; confirmar en clase.

Actualizar cada fila con evidencia concreta. Los checks de desarrollo pueden
registrarse antes, pero la aceptación científica/integrada se evalúa al completar
el MVP y antes de entrega (ADR-013); distinguir ambos estados y nunca anticipar
un PASS final.

## Overlay ECO-002: requisito académico → evidencia científica

El PDF oficial (`SRC-001` r1) establece obligaciones académicas; no es fuente
técnica de ecuaciones. Los registros `ACA-REQ-*` mantienen esa separación. Este
overlay conecta las obligaciones con evidencia científica y el gate vigente, sin
declarar cumplimiento de implementación:

| Requisito académico | Evidencia del expediente | Estado / frontera |
|---|---|---|
| `ACA-REQ-001` r1: fenómeno termodinámico y de fluidos activos | `SCI-EQ-PV-001` r1 y `SCI-EQ-HYD-004` r1; `BND-PV-001` r1 y `BND-HYD-001` r1 | Modelos propuestos, excluidos del baseline; falta revisión y efecto implementado/observado. |
| `ACA-REQ-002` r1: hipótesis, entradas/salidas, ecuaciones, unidades, límites y validación | `SCI-CLM-CROSS-001` r1; `DIM-PV-001`–`DIM-HYD-003` r1; `BND-PV-001`–`BND-ENV-001` r1 | Procedimiento documentado; validación científica programada al cierre del MVP. Aplicabilidad y tolerancias siguen pendientes. |
| `ACA-REQ-003` r1: simplificaciones justificadas | `SCI-CLM-CROSS-002` r1; `GAP-013` r5; `GAP-015` r3 | Limitaciones trazadas; aprobación física no realizada. |
| `ACA-REQ-004` r1: modelos intervienen en decisiones/resultados | `SCI-CLM-CROSS-003` r1; `docs/01_GDD.md`; `docs/02_MODELOS_FISICOS.md` | Contrato de diseño solamente; no acredita gameplay integrado ni prueba causal. |
| `ACA-REQ-005` r1: rigor, coherencia y calidad de validación | `SCI-CLM-CROSS-001` r1; `CALC-PV-001`, `CALC-HYD-001`, `CALC-WIND-001`, `CALC-BUS-001` r1; `GAP-006` r2, `GAP-016` r1 | Cálculos documentales existen; reproducción independiente y revisiones humanas pendientes. |
| `ACA-REQ-006` r1: esperado/obtenido y casos normales/límite | `BND-*` r1; `CALC-*` r1; `docs/09_PLAN_PRUEBAS.md` | Los límites son expectativas documentales, no tests ejecutados; tests de producto no se afirman. |
| `ACA-REQ-007` r1: Liga 4, termo aplicada a energías alternativas | `SCI-EQ-PV-001` r1; `SRC-016`–`SRC-019` r1 | Fuentes respaldan modelos empíricos/versiones distintos; no seleccionan ni validan el candidato EcoGrid. |
| Requisito ambiental asociado al contrato híbrido | `SCI-PAR-ENV-001`–`SCI-PAR-ENV-002` r1; `SRC-009`–`SRC-012` r1; `GAP-013` r5 | `Qeco` del escenario es ficticio; no se eligió cuenca ni se adopta valor universal; score ECO-004 separado. |

**Gate científico vigente:** `ECO-002-GATE-20261122-03`,
`blocked_with_traceability`. Según ADR-013, el gate final se reevaluará al
completar el MVP. Ningún requisito académico convierte por sí solo una fuente,
cálculo, parámetro o fórmula en evidencia científica aceptada.
