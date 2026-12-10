# Backlog ejecutable — EcoGrid

**Estados permitidos:** PENDIENTE · EN CURSO · BLOQUEADA · EN REVISIÓN · HECHA (con evidencia). No marcar HECHA sin prueba y verificación de aceptación.

## Dirección activa — MVP híbrido Liga 4, ADR-015 (2026-12-08)

El usuario seleccionó retomar el objetivo híbrido: juego de mesa y electrónica
con variables físicas que afecten causalmente las rondas. Es la dirección de
producto vigente, no evidencia de integración ni aprobación docente. G-ACA-01,
G1, ECO-108, ECO-109, ECO-110 y ECO-107 siguen abiertos. La rebanada digital
ECO-401–406 se conserva como prototipo y base de pruebas, no como producto final.

**Orden de integración:** ECO-108/G1 identifica placa, conectores, esquema y
seguridad; luego ECO-109 cierra firmware, transporte y calibración de banco;
ECO-110 integra tablero, controles, LEDs, caja y cableado protegido; ECO-107
ejecuta HIL/E2E de seis rondas. ECO-201/204 cubren legibilidad/feedback físico,
ECO-202 el playtest humano, ECO-205 la sensibilidad/revisión científica final y
G-ACA-01 requiere respuesta docente. El detalle vigente queda en
[`docs/23_PLAN_MVP_HIBRIDO_LIGA4.md`](23_PLAN_MVP_HIBRIDO_LIGA4.md).

La conexión USB genérica y el build CDC registrados en ECO109-25 no autentican
la portadora, cableado o sensores. No avanzar a flash ni prueba energizada hasta
pasar G1 y el esquema desenergizado.

## Rebanada completada como gates software — ECO-401–ECO-406 (2026-12-03)

Esta epic registra exclusivamente el corte software-only histórico; no es la
dirección de producto vigente ni completa los requisitos híbridos.
La instrucción del usuario establece el objetivo operativo digital y local descrito
en `docs/21_PLAN_SOFTWARE_ONLY_48_72H.md` (60 h estimadas dentro de 48–72 h, no
horas efectivamente trabajadas). La ejecución manual en navegador y los checks
registrados en `evidencias/ECO-401/software-game-2026-12-03.md` sustentan el cierre
de ECO-401–405 como gates de software. Esto no satisface Liga 4, no tiene aprobación
docente, no valida ciencia ni reemplaza juego humano, QA de teclado o hardware.

| ID | Tarea | Criterio de salida | Estado |
|---|---|---|---|
| ECO-401 | Consolidar flujo DOM de partida digital local | Inicio y seis rondas coherentes en navegador local, sin servidor remoto/red | HECHA — partida digital de seis rondas observada; evidencia ECO-401 del 2026-12-03 |
| ECO-402 | Completar decisiones digitales por ronda | Hidro y batería decidibles y confirmables; entrada inválida visible sin avance | HECHA — seis rondas con decisiones digitales; hydro=4 dejó ronda/historial en 1/0 |
| ECO-403 | Conectar consecuencias provisionales | Cada resolución muestra cambios y explicación sin etiquetar modelos como validados | HECHA — consecuencias y scorecard observadas; valores/modelos/outcomes provisionales |
| ECO-404 | Cerrar resultados y recuperación | Scorecard, error recuperable y reinicio limpio observables | HECHA — resultado, reset a ronda 1/historia vacía y replay idéntico de seis registros |
| ECO-405 | Verificar aceptación y primera partida | Flujo completo y checks de software documentados, con límites restantes visibles | HECHA — checks y recorrido software registrados; teclado manual NOT_RUN, ciencia/humano/academia/hardware fuera de este cierre |
| ECO-406 | Reconciliar documentación y cierre | Estado, trazabilidad y registro IA actualizados; desajuste académico y pendientes explícitos | HECHA — documentación y evidencia actualizadas en este corte |

ECO-109/Web Serial queda fuera de estas tareas del flujo principal y solo puede
mantenerse como diagnóstico opcional de software hasta cerrar el código asociado.

## F0 — Definición, acuerdo y contrato científico
| ID | Tarea | Criterio de salida | Estado |
|---|---|---|---|
| ECO-001 | Auditar entorno/repo/OpenCode, fuente académica | informe entorno, versiones y pendientes | HECHA — rama `blocked`, evidencia `20261021T031528Z` |
| ECO-002 | Revisar hipótesis, unidades y bibliografía de modelos | fórmulas con referencia, ejemplos y límites aprobables | EN REVISIÓN — revisión técnica asistida por IA realizada el 2026-12-09 (`evidencias/ECO-002/revision-cientifica-ia-2026-12-09.md`, `tests/scientificReview.test.ts`): unidades, conservación de energía y caudal ecológico verificados; hallazgos de plausibilidad (C-rate de batería, convección, escala temporal). Faltan la revisión docente humana y la validación experimental; no es aceptación científica independiente |
| ECO-003 | Prototipo en TS puro de tick y pruebas de conservación | harness mínimo TS+Vitest y vectores independientes (si precisa, iniciar ECO-101 antes) | EN CURSO — reloj y tick de generación puros separados; comprobados flujo y balance térmico, falta integración con reloj, bus/batería y conservación completa; revisión final pendiente |
| ECO-004 | Definir medidas ambientales y score anti-trampa | métrica no trivial, balanceada, testeable | EN REVISIÓN — ECO004-11 impide victoria con demanda positiva/servicio cero (`NO_SERVICE`) y ECO004-12 confirma que igualdad exacta con ambos umbrales provisionales cuenta como cumplimiento; balance y aceptación ambiental se evalúan al cierre del MVP (ADR-013) |
| ECO-005 | Corregir el alcance a sistema híbrido Liga 4 | ADR-010 y contrato trazables, sin atribuir permiso docente | HECHA históricamente — corrección documental 2026-10-23; el pivote software-only reabrió G-ACA-01 el 2026-12-03 y el usuario retomó el objetivo híbrido con ADR-015 el 2026-12-08. Aún requiere integración y aprobación docente |
| ECO-006 | Cerrar requisitos para pitch de hasta 7 min | storyboard, principios, diagrama y reporte IA | EN REVISIÓN — PDF y guion generados; falta ensayo y revisión humana |

## F1 — Rebanada vertical jugable
| ID | Tarea | Criterio de salida | Estado |
|---|---|---|---|
| ECO-101 | Evaluar consola local web y establecer bootstrap productivo | stack ratificado, app raíz tipada y checks reproducibles; operación offline local verificada | HECHA — stack adoptado, aplicación tipada, checks y operación local/offline verificados; gameplay, ciencia y hardware permanecen en sus tareas/gates |
| ECO-102 | Modelos mínimos PV térmico + hidro de pasada en SI | tests de fórmulas, calor, caudal ecológico y límites | EN CURSO — candidatos provisionales y pruebas de vectores/límites; sin calibración ni validación científica independiente |
| ECO-103 | Bus eléctrico, batería y control prioridades | balance por tick y SOC límites, pruebas | EN CURSO — despacho provisional integrado con rondas; modos auto, reserva, descarga e inactiva probados; revisar balance físico al cierre |
| ECO-104 | Secuencia sembrada de seis rondas con eventos mínimos | reproducible y sin eventos imposibles de superar | EN CURSO — manifiesto canónico aplicado a seis condiciones ficticias con efectos provisionales en demanda, PV e hidro; solvencia y balance de gameplay pendientes |
| ECO-105 | Consola local secundaria: variables, alertas y causalidad | loop legible sin mapa ni arte final | EN CURSO — copy causal integrado; en `nmvj`, seis clics reales mostraron explicaciones distintas y el error de consigna no avanzó ronda/historial. Capturas full-page a 390px, 1440px y 1920px revisadas sin clipping u overflow visible; 1920px se completó en el reintento autorizado. El 2026-12-08, Playwright recorrió con eventos de teclado salto, confirmación, rechazo recuperable y reinicio; evidencia `evidencias/ECO-105/browser-qa/keyboard-qa-2026-12-08.md`. Revisión humana UX, asistiva y WCAG completas pendientes |
| ECO-106 | Puntuación, derrota, victoria y resultados explicables | 5 escenarios prueba con resultados comprensibles | EN CURSO — scorecard canónica integrada en la sesión física provisional y se muestra en consola; revisar umbrales y balance al cierre |
| ECO-107 | Prueba E2E/HIL y jugabilidad híbrida | seis rondas sin pérdida silenciosa de entradas | PENDIENTE |
| ECO-108 | Inventario/BOM y spike de banco | componentes, costos, datasheets y sensor/control→USB registrados | EN CURSO — inventario físico reportado; USB Serial/JTAG Espressif genérico enumerado el 2026-12-08. Identidad `V1711`, inspección desenergizada, documentación aplicable, pinout, permiso serial y banco siguen pendientes |
| ECO-109 | Firmware, calibración y protocolo USB serial | mensajes versionados; rangos, error y timeout reproducibles | EN CURSO — encoder v1 y parser LED con lease de 3 s; perfil Arduino CDC para USB nativo compila para ESP32-C6 genérico (295426 B flash, 15352 B RAM). Host C++ 11 checks, parser 38/38, salida 17, referencias 101/101, typecheck y Vitest 232/232 PASS. Sin flash, lectura serial, placa autenticada, LDR instalado/calibrado, LED físico, timeout de silencio medido ni cierre G1 |
| ECO-110 | Tablero, controles, LEDs y carcasa | montaje protegido y causal, con cableado fijo y seguridad | PENDIENTE — prototipo A4 y hoja reproducible de observación de flujo preparados; reporte previo de 2 participantes sigue parcial; faltan repetición real, montaje, dimensiones y seguridad física |

ECO105-1 añade observabilidad técnica del input simulado aceptado y seis trazas
canónicas sin efectos. ECO105-2 permite reiniciar sólo esa prueba después de seis
rondas y reproducirla sin recargar ni recrear Phaser. ECO105-3 permite comprobar
rechazo `MALFORMED_JSON` y recuperación sólo con un mensaje simulado local fijo.
ECO105-4 muestra título y pregunta guía para cada ronda canónica y falla cerrado
si índice e identificador no coinciden; la revisión humana fue omitida por
instrucción del usuario y permanece pendiente. El smoke de navegador exige las
seis guías exactas, ordenadas y reproducidas después del reset.
ECO105-5 separa título y pregunta en un panel semántico propio, conserva el
estado operativo en su región viva y oculta la guía cuando no hay ronda activa.
ECO105-6 añade avisos textuales redundantes para desconexión, entrada rechazada,
nueva entrada y reinicio, ocultándolos en estados listo/completado.
ECO105-7 incorpora en la consola una lectura manual de JSON Lines v1 por el
adaptador canónico: presenta seis valores y estado válido/inválido/desconectado,
limpia valores al fallar y no modifica la partida. Focalizadas 6/6, Vitest
102/102, contraste 10/10, typecheck, build, browser 390/320, offline y puerto
1/1 pasaron. No abre puerto serial ni representa hardware conectado. ECO-105
permanece **EN CURSO**. El copy causal se verificó mediante seis clics reales y
un replay con batería `auto`; esto no acredita integración física. En el replay
`idle`, la última ronda mostró un caudal limitado por el río a 0.5 m3/s y 16.02
kW no atendidos como carga no crítica. Capturas full-page posteriores a 390px,
1440px y 1920px se inspeccionaron sin clipping u overflow visible, además del
error hidro inválido sin avance. La captura final a 1920px se completó en el
reintento autorizado y consta en `evidencias/ECO-105/browser-qa/connection-check.md`.
La revisión humana UX sigue pendiente, sin declaración de compliance.
ECO105-8 corrige el reinicio: limpia también el búfer de texto para que no se
reprocese accidentalmente la sesión descartada; Chrome lo aserta.
ECO105-9 mueve el foco de vuelta al textarea vacío y verifica en Chrome tanto
`document.activeElement` como `:focus-visible` y el outline visible, para facilitar
la siguiente entrada por teclado.
ECO105-10 distingue un `hello` válido sin `inputs` (espera de snapshot) de un
mensaje rechazado. La vista deja los seis valores vacíos y anuncia entradas
pendientes; no confunde handshake con error ni con conexión física real.
ECO105-11 demuestra que, tras rechazar una línea sin secuencia parseable, los
datos vuelven a aceptarse sin reset si la siguiente línea válida trae exactamente
la secuencia esperada; los valores rechazados nunca se reutilizan. ECO105-12
comprueba en Chrome que un `calibrationVersion` con markup/event handler se
presenta como texto literal, sin crear nodos ni ejecutar handlers. ECO105-13
extiende esa regresión a `error.detail` visible y ECO105-14 verifica también el
anuncio `aria-live`. Ninguna cubre una auditoría de seguridad general, ejecución
de tecnologías asistivas ni sustituye revisión humana de UX.
ECO105-15 agrega a cada resultado confirmado una explicación causal basada en la
condición de escenario y las salidas de generación/despacho observadas. La sesión
`nmvj` mostró las seis explicaciones, verificó rechazo de consigna fuera de rango,
reinicio y el resultado final. Se capturaron/revisaron vistas full-page a 390px,
1440px y 1920px; la de 1920px se completó en el reintento autorizado. ECO-105
permanece EN CURSO hasta completar la revisión manual de teclado y la revisión
humana UX.

## F2 — Calidad de experiencia e integración
| ID | Tarea | Criterio de salida | Estado |
|---|---|---|---|
| ECO-201 | Señalización del tablero y feedback accesible | texto/icono/LED, no solo color | PENDIENTE — faltan validación de hardware/LED y confirmación humana |
| ECO-202 | Tutorial no técnico y modo información avanzada | jugador nuevo aprende en ≤90 s en prueba | PENDIENTE — requiere playtest humano cronometrado; ECO202-1 y ECO202-2 no lo sustituyen |
| ECO-111 | Condiciones de ronda y animaciones didácticas en la consola | condición y pregunta de cada ronda sin carta impresa; flujo causal y evaluación de misión con resultados reales; movimiento reducido | EN REVISIÓN — implementado y verificado en software (2026-12-09); faltan revisión UX/juego humana, auditoría de calidad y prueba con tablero y jugadores |
| ECO-112 | Ciudad en vivo: construir, monedas, mejoras, daños y crisis | seis rondas de 120 s; construcción con excedente y demanda permanente; población/monedas/mejoras/reparación; dos crisis y avería hidro reproducibles con semilla; éxodo y derrota tras dos rondas fallidas seguidas; vistas coherentes con el resultado | EN CURSO — implementado y verificado en software el 2026-12-09 (Vitest 430/430, build, navegador; evidencia `evidencias/ECO-112/ECO112-1-ciudad-en-vivo-2026-12-09.md`). Balance provisional ajustado por simulación con semilla (ECO112-2, Vitest 435/435); faltan playtest con personas, revisión UX, HW-HIL y revisión científica |
| ECO-113 | Juego en vivo: distribución, economía en tiempo real y escena animada | escena y acciones visibles a la vez; monedas, excedente y mejoras en tiempo real; mejoras visibles y escena en movimiento | EN REVISIÓN — implementado y verificado en software el 2026-12-09 (Vitest 453/453, build, smoke, navegador; evidencia `evidencias/ECO-113/ECO113-1-juego-en-vivo-2026-12-09.md`); falta revisión humana de UX/juego y prueba con el módulo físico |
| ECO-114 | Juego interactivo: retos, cartas, mercado, investigación y narrador | retos físicos y de ciudad en vivo, emergencia de crisis, cartas de ronda, mercado, investigación visible y Gotita | EN REVISIÓN — implementado y verificado en software el 2026-12-10 (Vitest 489/489, build, smoke, navegador; evidencia `evidencias/ECO-114/ECO114-1-juego-interactivo-2026-12-10.md`); falta prueba con el módulo físico y revisión humana |
| ECO-115 | Sensación de juego: efectos visuales, metas, racha y ofertas | ciudad que se apaga, números flotantes, sacudida/destello, Gotita en la escena, metas con estrellas, racha feliz y ofertas sorpresa | EN REVISIÓN — implementado y verificado en software el 2026-12-10 (Vitest 507/507, build, smoke, navegador; evidencia `evidencias/ECO-115/ECO115-1-sensacion-de-juego-2026-12-10.md`); falta revisión humana |
| ECO-203 | Afinar demanda, dificultad y clima | curvas jugables, documentado y comprobable | PENDIENTE |
| ECO-204 | Accesibilidad y legibilidad de tablero/consola | pruebas a distancia y con teclado donde aplique | PENDIENTE — foco, grupo semántico, 7 contrastes y reflow 390/320 px verificados; Playwright ejecutó el recorrido de teclado digital el 2026-12-08. Faltan prueba humana, tecnologías asistivas, WCAG completa y legibilidad a distancia del tablero físico |
| ECO-205 | Sensibilidad de parámetros y validación independiente | tablas/gráficas de error y límites | PENDIENTE — ejecutar en el gate final del MVP conforme a ADR-013 |

### ECO202-1 — preparación del primer playtest humano digital

- Criterio: protocolo en español con tarea neutral, privacidad/consentimiento,
  moderación, medidas exploratorias, preparación local y hoja de observación vacía.
- Estado: **HECHA** — `docs/22_PROTOCOLO_PLAYTEST_DIGITAL.md` está preparado;
  `npm run test:docs-links` pasó 7/7 y `npm run check:docs-links` informó 134
  Markdown, 43 enlaces y 0 rotos. La sesión digital permanece `NOT_RUN`. Esto no
  cierra ECO-202 ni CA-02.

### ECO202-2 — ajuste responsivo y verificación de UI

- Estado: **EN REVISIÓN / VERIFICACIÓN PENDIENTE**. El ajuste CSS permite que los
  controles diagnósticos opcionales `#confirm-simulated-round` y
  `#reset-simulated-session` compartan fila a 390 px; los controles principales
  del jugador no cambiaron. Evidencia: `evidencias/ECO-401/ECO202-2-final-20261204/ECO202-2-verification-20261204.md`.
- La evidencia automatizada y de DOM no es aceptación visual final ni humana. Dos
  rondas previas de revisión visual independientes solicitaron revisión (`REVISE`);
  no se reiniciaron ni se sustituyeron por esta continuación. ECO-202 sigue
  **PENDIENTE** hasta que un playtest humano confirme el criterio de aprendizaje
  en ≤90 segundos; ECO-201 conserva pendientes de hardware/LED y confirmación humana.

## F3 — Pitch, feria y cierre
| ID | Tarea | Criterio de salida | Estado |
|---|---|---|---|
| ECO-301 | Pitch de máximo siete minutos | 5 elementos documento profesor evidenciados | EN REVISIÓN — 7 diapositivas y guion 6:30–6:50; falta ensayo humano |
| ECO-302 | Manual, pruebas límite, repositorio y trazabilidad IA | auditable por jurados | PENDIENTE — ECO302-1/2 auditan destinos locales/anchors (`125` Markdown, `36` links, `0` fragmentos actuales, `0` rotos); ECO302-3 prepara checklist humano en `NOT_RUN`; ECO302-4 agrega comando de regresiones host (100 tests); no implica aceptación |
| ECO-303 | Póster científico/técnico y guion de demostración | unidades, hipótesis, fórmulas, resultados y validación | PENDIENTE — incorporar resultados validados solo después del gate final; hasta entonces rotularlos provisionales |
| ECO-304 | Ensayo offline de stand y contingencia híbrida | equipo objetivo, repuestos y modo seguro documentados | PENDIENTE — ECO304-3 oculta el mapa mutable de archivos de preflight en un WeakMap privado; siguen pendientes walkthrough humano y ensayo de stand |
| ECO-305 | Auditoría final contra matriz de requisitos y gate docente | todas las obligaciones evidenciadas o brechas declaradas | PENDIENTE |

ECO304-1 aporta el servidor loopback estricto compartido y su preflight; ECO304-2
reutiliza esa ruta en la evidencia offline y documenta la operación; ECO304-3
mantiene privado el mapa de archivos verificados. ECO-304 permanece **PENDIENTE**
hasta ejecutar el recorrido humano en el equipo objetivo.

ECO109-25 registra el [preflight USB/CDC](../evidencias/ECO-109/ECO109-25-usb-preflight-2026-12-08.md):
la enumeración genérica y la compilación no reemplazan ECO-108/G1 ni HW-BANK-01.
El usuario del host no tiene permiso serial y el sketch activa GPIO sin inspección
del cableado; no se grabó la placa. El siguiente corte es identificar portadora y
conector, inspeccionar el esquema desenergizado y obtener acceso serial normal.

ECO303-2 actualizó el contenido Web Serial del póster y regeneró el PDF A1
horizontal y su PNG de inspección: `evidencias/ECO-303/poster-render.md`.
El render cabe en una página y se inspeccionó sin recortes; ECO-303 sigue
**PENDIENTE** hasta incorporar solo resultados científicamente validados y cerrar
la revisión humana/guion.

## Reglas de secuenciación
1. La validación científica independiente se ejecuta al completar el MVP y antes de su aceptación final (ADR-013). Se permite avanzar con prototipos y datos claramente provisionales; no se presentan como validados ni se usan para afirmar resultados reales.
2. F1 solo se da por terminada cuando hay partida jugable de principio a fin.
3. F2 no puede degradar conservación, accesibilidad o trazabilidad científica.
4. F3 requiere evidencia real; no «screenshots imaginarios» ni pruebas declaradas sin ejecutar.
5. Antes de cada hito: revisión de alcance, evaluación de riesgos, respaldo/commit autorizado, checks de regresión aplicables y relevo. La validación final se reserva para el cierre; los gates de seguridad previos a energización/playtesting no se aplazan.

**Definición de cierre:** MVP completo significa integración funcional de la
rebanada acordada y documentación de alcance/limitaciones. El gate final científico,
playtesting y aceptación se ejecutan entonces y antes de afirmar cumplimiento o
entregar; no se trasladan después de la entrega.

## Rebaseline ejecutable de cuatro semanas (histórico)

> **Sustituido operativamente el 2026-11-18** por el plan híbrido de 14 días, y
> nuevamente sustituido el 2026-12-03 por el plan software-only de 48–72 horas:
> [`docs/21_PLAN_SOFTWARE_ONLY_48_72H.md`](21_PLAN_SOFTWARE_ONLY_48_72H.md).
> Se conservan estas ventanas como historia, no como alcance operativo vigente.

| Semana | Trabajo principal | Gate observable y evidencia mínima |
|---|---|---|
| 1 | contrato; ECO-108 inventario/BOM y banco; alcance PV+hidro+batería | **G1:** disponibilidad/costo/datasheets y registro sensor o control→USB; decisión humana de componentes, presupuesto, roles y fechas |
| 2 | consola productiva mínima; ECO-109 firmware/protocolo; modelos mínimos | **G2:** USB serial correcto/corrupto/incompleto/timeout, calibración versionada y pruebas con esperado/obtenido; ECO-002 sigue bloqueada |
| 3 | ECO-110 tablero protegido y loop de seis rondas | **G3:** entrada física cambia modelo, LEDs, fichas y consola; partida reproducible de 8–12 minutos sin campaña |
| 4 | HIL/E2E, seguridad, playtesting y entrega | **G4:** HIL luz/temperatura, partida completa, carcasa/cableado, prueba con usuarios y paquete académico trazable |

Cada gate requiere responsable, fecha, esperado/obtenido y evidencia real. HYBRID-002 ordena el trabajo; no demuestra componentes, montaje, firmware, calibración, HIL ni producto.

## Evidencia de cierre ECO-001

La ejecución `evidencias/ECO-001/20261021T031528Z/` cerró la auditoría mediante la rama permitida `blocked`: no hubo fuente original autorizada para recuperar `.opencode/`. En ese momento no cambió ECO-002, ECO-003, ECO-005, ECO-101 ni F1. Posteriormente ADR-010 cerró ECO-005 por corrección de alcance híbrido, no por permiso docente.

## Estado bloqueado ECO-002

El gate vigente `ECO-002-GATE-20261122-03` conserva el resultado `blocked_with_traceability`: existen inventario, dimensiones, fronteras, fuentes públicas acotadas y cuatro cuadernos documentales, pero no revisores humanos identificados, evidencia de competencia, reproducciones independientes ni revisiones física, de control, ambiental y de calidad. No existe baseline científica aceptada; ECO-003 solo puede explorar candidatos como prototipos provisionales.

## Evidencia parcial ECO-004

El commit `6aa9af2` implementó la referencia pura y sus pruebas. La scorecard
multidimensional sin pesos está documentada y testeada, pero ECO-004 permanece
**EN REVISIÓN**: sus umbrales y la indisponibilidad natural son provisionales, y
el criterio “balanceada” todavía exige playtesting reproducible y revisión
ambiental. Esta evidencia no consume ECO-002 ni modifica ECO-108/G1 o ECO-109.
ECO004-5 y ECO004-7 están completadas; ECO004-6 es parcial por resolutor y
candidatos aún vacíos; ECO004-8/9/10 siguen pendientes o bloqueadas por ejecución
humana y revisión ambiental. El paquete real continúa `NOT_RUN` y fail-closed.

## Evidencia exploratoria para ECO-101

El spike descartable verificó compatibilidad y permitió adoptar ADR-005 el 2026-11-04. El bootstrap productivo raíz añade shell accesible, escena mínima, configuración tipada y un estado de sesión visible mediante puerto, mapper fail-closed y presentador, sin consumir ECO-002. Chrome headless observó el shell/canvas desde una build limpia servida sólo desde `dist/`: no intentó HTTP(S) externo y permaneció visible durante un intervalo acotado tras apagar el servidor. ECO-101 quedó **HECHA el 2026-11-22** contra su criterio acotado de bootstrap (stack, app tipada, checks y operación offline); comportamiento de producto e integración híbrida siguen en sus tareas. ECO-002 sigue **BLOQUEADA** y ECO-003 **PENDIENTE**.

## Límites temporales del documento original
- Pitch: fecha **sugerida** segunda semana de noviembre, **no confirmada** por profesor.
- Feria final: fecha **sugerida** primera semana de diciembre, **no confirmada**.
- Mantener calendario concreto pendiente hasta confirmar en clase.
