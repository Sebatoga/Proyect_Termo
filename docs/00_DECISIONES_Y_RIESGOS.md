# Registro de decisiones (ADR) y riesgos

## Decisiones base e historial
> **Dirección de producto vigente, 2026-12-08:** por instrucción explícita del usuario, se retoma el objetivo híbrido de Liga 4: juego de mesa más electrónica, con variables reales que afecten resultados. Es una selección de alcance del usuario, no una aprobación docente ni evidencia de integración terminada. G-ACA-01 permanece abierto.
>
> El pivote software-only del 2026-12-03 se conserva en ADR-014 y `docs/21_PLAN_SOFTWARE_ONLY_48_72H.md` como historial y evidencia de la rebanada digital reutilizable; ya no define el objetivo operativo final.
- **ADR-001**: Nombre y género: *EcoGrid: Ciudad al Límite*, estrategia de gestión de renovables con crisis y supervivencia energética.
- **ADR-002**: Público abierto; dificultades que permiten jugar sin formación previa.
- **ADR-003**: Ingeniería tercera: ambiental (junto a termodinámica, fluidos y electrónica).
- **ADR-004 (histórica, sustituida)**: Se deseó un videojuego completamente programado en lugar de un juego de mesa con electrónica. No llegó a obtener autorización docente y se conserva como historia de decisión.
- **ADR-010 (adoptada, 2026-10-23)**: El equipo sustituye ADR-004 y adopta para Liga 4 un juego cooperativo de mesa con electrónica donde variables reales afectan consignas y resultados. La consola local es secundaria al tablero y no reemplaza la experiencia física.
- **ADR-005 (adoptada, 2026-11-04)**: La consola local secundaria usa TypeScript `7.0.2`, Phaser `3.90.0`, Vite `8.3.5` y Vitest `5.0.5`, con versiones exactas y lockfile npm. La decisión se apoya en el spike reproducible y en el primer bootstrap productivo; conserva operación local offline y aislamiento del dominio científico. Playwright no forma parte de este primer corte y requeriría una decisión posterior.

## Decisiones propuestas por el kit, ajustables con justificación
- **ADR-006**: Mapa isométrico, campaña, móvil y audio quedan fuera del MVP híbrido. Estado: *sustituido en alcance MVP por ADR-010*.
- **ADR-007**: Partida cooperativa de seis rondas en 8–12 minutos. Estado: *adoptado como objetivo de diseño, pendiente de playtesting*.
- **ADR-008**: MVP con PV térmico, hidro de pasada, batería/bus y prioridad de cargas; eólica queda fuera. Estado: *alcance adoptado, modelos aún sujetos al gate científico ECO-002*.
- **ADR-009**: Juego local offline, sin multijugador ni servidor. Estado: *propuesto*.
- **ADR-011 (adoptada, 2026-11-03)**: La scorecard cooperativa expone tres
  dimensiones sin pesos —cobertura crítica, cobertura total y cumplimiento
  ambiental— y devuelve `victory`, `defeat` o `incomplete` con razones visibles.
  Esta decisión evita que una dimensión compense otra; **no** adopta umbrales
  oficiales ni valida balance, ciencia, hardware o producto. Los umbrales por
  misión y la semántica de indisponibilidad natural siguen provisionales hasta
  el playtesting reproducible y revisión ambiental del cierre del MVP (ADR-013).
- **ADR-012 (provisional, reconciliada 2026-11-15)**: Para ECO-108 se sustituye
  el candidato Arduino Uno por la unidad reportada `Nano ESP32-C6 V1.0`, marcada
  `V1711`, con SoC ESP32-C6 y lógica declarada de 3,3 V. La identidad procede del
  usuario y una publicación comercial inaccesible sin login; todavía no autentica
  fabricante, pinout, revisión eléctrica, memoria, LED integrado ni funciones de
  sus dos conectores USB. Autoriza código C++ neutral y roles sin pines, no banco.
  **Aclaración 2026-11-24:** el usuario confirma ESP32-C6 como SoC objetivo del
  proyecto. Se compiló un test genérico ESP-IDF v5.4.3 para `esp32c6`; esto no
  identifica la placa portadora ni confirma USB, pinout, tolerancias o cableado.
  G1 sigue bloqueando asignación de pines y energización.
  **Observación 2026-12-08, sin cambio de decisión:** el host enumera USB
  Serial/JTAG Espressif genérico `303a:1001`; esto no identifica la portadora ni
  valida el circuito. El perfil de compilación ahora dirige `Serial` a USB CDC,
  pero no se ha grabado ni leído firmware en la placa. G1 permanece abierto.
- **ADR-013 (adoptada por instrucción del usuario, 2026-11-22)**: La validación
  científica independiente, reproducción de cálculos y aceptación integrada se
  programan para cuando el MVP esté completo y antes de la entrega académica.
  Durante desarrollo se permite implementar y ensayar modelos candidatos solo
  como prototipos provisionales, con supuestos/valores rotulados y sin afirmar
  aceptación, predicción real ni cumplimiento científico. No se elimina ni
  sustituye la exigencia del PDF de incluir un procedimiento de validación.
  Checks de software pueden ejecutarse durante desarrollo; seguridad eléctrica,
  límites de entrada y precondiciones para energizar/probar con personas siguen
  siendo gates previos a esas actividades.
- **ADR-014 (pivote dirigido por el usuario, 2026-12-03)**: El producto operativo
  pasa a ser un juego cooperativo digital, local y offline en un único dispositivo,
  con seis rondas, decisiones digitales de hidro y batería, consecuencias visibles,
  scorecard, recuperación de errores y reinicio. DOM es autoritativo; `src/main.ts`
  importa Phaser para renderizar una vista complementaria que no posee el estado de
  partida. ECO-401–405 cerraron los gates de software y el flujo se observó completo
  en navegador como prototipo jugable; esto no acredita validación humana, científica
  ni académica.
  La estimación es 60 horas, dentro de la ventana solicitada de 48–72, según
  `docs/21_PLAN_SOFTWARE_ONLY_48_72H.md`. No altera ADR-010 ni el PDF: Liga 4 exige
  mesa + electrónica y variables reales; el pivote no cumple ese requisito. No hay
  aprobación docente ni validación de modelos. ECO-109/Web Serial queda fuera del
  flujo principal y solo como diagnóstico de software opcional hasta cerrar el código.

- **ADR-015 (dirección seleccionada por instrucción explícita del usuario, 2026-12-08; implementación pendiente):** retomar como objetivo de producto el juego cooperativo híbrido de mesa + electrónica de Liga 4. Las entradas físicas de luz, temperatura y controles, una vez identificadas, calibradas y validadas, deberán afectar causalmente las rondas; el tablero es la superficie principal y la consola local offline es apoyo. La rebanada digital observada y el puente Web Serial existente se reutilizan como prototipos de software, pero no constituyen integración física. Esta decisión supersede ADR-014 únicamente como objetivo operativo vigente y preserva íntegra su historia y evidencia. No concede aprobación docente: G-ACA-01, G1/ECO-108, ECO-109, ECO-110, ECO-107, validación ECO-002 y gates humanos siguen pendientes; no afirmar producto híbrido funcional antes de las pruebas de banco/HIL.

## Gate académico G-ACA-01 — ABIERTO / INTEGRACIÓN Y APROBACIÓN PENDIENTES
**Problema:** página 4, numeral 5, Liga 4: *«Sistema híbrido (juego de mesa + electrónica) donde variables reales (luz, calor ambiental, etc.) afecten el juego»*. El documento en página 1 admite juego físico, digital o híbrido en términos generales. NO presuponer que ese enunciado general deroga la exigencia específica.

**Resolución histórica (2026-10-23):** el equipo adoptó el formato híbrido específico de Liga 4. El gate se cerró entonces por corrección de alcance, no por permiso docente. Esa decisión histórica se conserva.

**Estado histórico (2026-12-03):** el usuario dirigió un pivote software-only. El juego digital no satisfacía el requisito híbrido específico y el gate se reabrió; no constó aprobación del profesor.

**Estado vigente (2026-12-08):** el usuario seleccionó nuevamente la ruta híbrida como objetivo operativo. La dirección actual busca satisfacer el requisito, pero aún no hay integración física verificada, entrega ni aprobación docente registrada. El gate permanece abierto hasta contar con evidencia del producto híbrido y la decisión académica correspondiente.

- Aprobación docente del pivote 100 % digital: **NO OBTENIDA** (hecho histórico; ADR-014).
- Aprobación docente de la dirección híbrida retomada: **NO REGISTRADA**. La instrucción del usuario no sustituye la respuesta del profesor.
- Evidencia de la adopción híbrida histórica de 2026-10-23: ADR-010 y `docs/16_PLANTEAMIENTO_HIBRIDO_4_SEMANAS.md`; la selección vigente del usuario queda en ADR-015. El gate no se cierra por adoptar un objetivo: requiere integración causal, seguridad, validación y aceptación aplicables.

## Riesgos y mitigaciones
| ID | Riesgo | Impacto | Tratamiento |
|---|---|---|---|
| R01 | Confundir producto operativo software-only con cumplimiento de Liga 4 | crítico | Mantener G-ACA-01 reabierto y registrar explícitamente el requisito híbrido incumplido |
| R20 | Presentar modelos provisionales como validados o atribuir aceptación más allá del prototipo software | crítico | Rotular valores/modelos/umbrales provisionales; conservar evidencia ECO-401–405 del flujo jugable y no inferir aceptación humana, científica o académica |
| R02 | Simulación científicamente incorrecta | crítico | modelos SI, casos independientes, revisión experta, balances |
| R03 | Demasiado alcance | alto | MVP estrictamente priorizado; limitar escenas y eventos |
| R04 | Juego aburrido o poco entendible | alto | pruebas con jugadores ajenos al equipo; tutorial corto |
| R05 | Dependencias/Internet en feria | alto | build estática local con activos empaquetados; prueba offline |
| R06 | Caídas de FPS/móvil | medio | métricas básicas, texturas comprimidas, limite de partículas |
| R07 | IA crea código no auditado | alto | commits, revisiones, bitácora y tests independientes |
| R08 | Datos supuestos se confunden con datos reales | alto | etiquetar valores estimados y fuentes; sensibilidad |
| R09 | Pérdida de progreso entre sesiones OpenCode | medio | relevo y estado actualizado obligatorios |
| R14 | Componentes no disponibles o montaje inseguro | crítico | decidir modelos/presupuesto tras inventario; baja tensión, carcasa y cableado fijo |
| R15 | Confundir proxy de luz con irradiancia medida | alto | mantener etiqueta provisional; realizar calibración metrológica en la etapa final antes de atribuir unidades físicas |
| R16 | Presentar la referencia ECO-004 como score balanceado o regla ambiental validada | alto | mantener umbrales inyectables y provisionales; evaluar con playtesting y revisión ambiental al cierre del MVP, antes de la aceptación final |
| R17 | Tratar una publicación comercial volátil o con contenido ajeno como fuente técnica confiable | alto | separar hechos visibles de vendedor; revalidar opción/precio/stock al comprar y autenticar datasheet, identidad y pinout antes de energizar |
| R18 | Inferir pinout, USB o límites eléctricos desde una etiqueta comercial ESP32 | crítico | cotejar `Nano ESP32-C6 V1.0`/`V1711` con documentación aplicable; el USB genérico `303a:1001` no identifica la portadora; revisar esquema desenergizado y verificar por etapas antes de grabar el sketch con GPIO o conectar señales |
| R21 | Reglas provisionales de ciudad (ECO-112) que hacen la partida imposible de ganar o dependiente sólo de la semilla | alto | Simulación con semilla antes de jugar con personas; la ronda 6 actual no puede cumplir el objetivo; mitigado en simulación por ECO112-2 (demanda base y batería inicial, sin tocar valores del póster) y fijado en `tests/cityBalance.test.ts`; validar con playtest; no presentar los parámetros como balanceados |

## Cambios de decisión
Registrar: ADR, fecha, decisión anterior, nueva, fundamento, impacto en física/UX/plazo, responsable y autorización.

## Hallazgos ECO-001 — ejecución `20261021T031528Z`

- La auditoría cerró por la rama permitida `blocked`: `.opencode/` sigue ausente y no se fabricó ni copió contenido porque no existe una fuente original aportada o autorizada.
- ADR-005 conserva el estado **propuesto, no ratificado por el equipo**. Las versiones locales observadas no prueban compatibilidad con TypeScript, Phaser, Vite, Vitest ni Playwright.
- Registro histórico: durante ECO-001, `G-ACA-01` estaba **PENDIENTE** y no se obtuvo autorización docente para un formato completamente digital. ADR-010 lo cerró después por corrección de alcance.
- El expediente verificable está en `evidencias/ECO-001/20261021T031528Z/`; no constituye evidencia de aplicación ejecutable, pruebas del juego ni validación científica.

| ID | Riesgo observado | Impacto | Tratamiento |
|---|---|---|---|
| R10 | Recursos EcoGrid de `.opencode/` ausentes y sin fuente original autorizada | alto | Mantener recuperación bloqueada; exigir procedencia, rutas, bytes y SHA-256 antes de cualquier escritura |
| R11 | Confundir un bootstrap técnico con compatibilidad completa del producto | alto | Conservar versiones exactas, pruebas reproducibles y límites explícitos; validar luego navegador objetivo, operación offline y flujo híbrido |
| R12 | Presentar modelos provisionales como científicamente aceptados | crítico | Permitir prototipado de desarrollo con estado provisional; exigir revisión independiente y gate `accepted_frozen` antes de aceptación científica o entrega final |
| R13 | Los gates históricos incluyen el registro mutable y dejan de verificar al avanzar el puntero vigente | medio | No afirmar reproducibilidad total de gates anteriores; registrar el mismatch y rediseñar el snapshot de metadatos en una corrección futura |

## Hallazgos ECO-002 — gate `ECO-002-GATE-20261022-03`

- El expediente conserva resultado `blocked_with_traceability`; no existe baseline científica aceptada ni autorización para que ECO-003 presente los elementos bloqueados como ciencia aceptada. El uso exploratorio sigue limitado a prototipos provisionales según ADR-013.
- Hay cuatro cálculos documentales y diez casos, pero siguen pendientes reproducciones y revisiones por personas identificadas con competencia evidenciada.
- La cobertura de revisión quedó reconciliada en 22 slices de hasta 400 líneas; el validador ya no reporta rutas omitidas.
- El gate histórico `ECO-002-GATE-20261022-02` fijó el hash del `registry.yaml` mutable. Tras avanzar el registro al gate `...-03`, su comprobación completa falla solo en esa ruta; los gates inmutables no se reescribieron y la limitación quedó documentada.

### Reevaluación documental ECO-002 — 2026-11-22

- El gate vigente `ECO-002-GATE-20261122-03` permanece `blocked_with_traceability`; no se creó baseline ni snapshot.
- JICA (`SRC-022`) localiza una relación hidro en SI y define cabeza efectiva por cabeza total menos pérdidas identificadas. Esto amplía el soporte documental, pero no aprueba el modelo EcoGrid, su conversión W/kW, el término simplificado de pérdidas ni el caudal derivado.
- SAM/PVWatts (`SRC-023`) diferencia la ruta térmica Fuentes de V5 frente al modelo/NOCT de V8; no selecciona ninguno ni valida el balance térmico candidato.
- Leon y Zhu (`SRC-024`, pp. 3–4, ecuaciones 1, 2, 4 y 6) expresan pérdidas de penstock como `Q²` multiplicado por términos de fricción, geometría y pérdidas locales; la observación sobre `f` se limita a las condiciones turbulentas especificadas. Esto no valida un `K_loss` universal ni la aproximación del modelo EcoGrid.
- Siguen pendientes revisión independiente de citas/licencias, revisores humanos competentes, reproducción de cálculos y revisiones de física, control, ambiente y calidad. La investigación no sustituye esas revisiones.
- Para facilitar el cierre sin atribuir aprobaciones, el paquete `evidencias/ECO-002/validation/final-human-review-checklist-2026-11-22.md` asigna cada tarea humana a sus registros, brechas y evidencia requerida. El gate 03 es inmutable y antecede el cierre documental 6.5–6.9; la próxima evaluación debe incluir los documentos actuales y las revisiones nuevas.
- **Calendario de validación — ADR-013:** las revisiones independientes y la aceptación científica final se reservan para el cierre del MVP, antes de la entrega. ECO-002 continúa bloqueada y su gate 03 no cambia; el desarrollo puede avanzar con modelos explícitamente provisionales, sin presentarlos como hechos validados. La inspección de seguridad antes de energizar y los controles de entrada en runtime no se aplazan.

## Spike de compatibilidad ECO-101 — 2026-10-22/23

- El spike descartable `spikes/runtime-smoke/` (retirado del repositorio en ECO-115; sigue en el historial de git) verificó instalación, tipado, test, build y entrega HTTP local con Phaser `3.90.0`, Vite `8.3.5`, TypeScript `7.0.2` y Vitest `5.0.5`.
- La instalación sin versión resolvió inicialmente Phaser `4.2.1`; se corrigió a la línea `3.x` porque ADR-005 propone Phaser 3. El lockfile final conserva `3.90.0`.
- Esta evidencia fue la base técnica para adoptar ADR-005 el 2026-11-04 y crear el bootstrap productivo raíz. No verifica tablero, electrónica, gameplay ni modelos científicos; por tanto, no es el producto final.
- El build emitió una advertencia no bloqueante por un chunk minificado mayor a 500 kB. Si el stack se ratifica, el bootstrap de producción deberá evaluar carga diferida o justificar el tamaño.
- ECO-002 continúa **BLOQUEADA** sin baseline; ECO-003 permanece **PENDIENTE** y ECO-101 pasa a **EN CURSO** con un bootstrap técnico aún sin prueba de navegador productiva.

### Reconciliación de alcance ECO-101 — 2026-11-22

- Se conserva la decisión de que ECO-101 cubre bootstrap técnico, no el cierre de gameplay ni integración híbrida. Esos criterios permanecen en sus tareas y gates.
- El criterio publicado en el backlog —stack adoptado, aplicación raíz tipada, checks reproducibles y operación offline local— quedó verificado; ECO-101 se marca **HECHA** dentro de ese alcance.
- Esta decisión no cambia ECO-002 (**BLOQUEADA**), G1 ni las tareas de física, validación humana, hardware o HIL. Evidencia: `evidencias/ECO-101/bootstrap-closure-2026-11-22.md`.
