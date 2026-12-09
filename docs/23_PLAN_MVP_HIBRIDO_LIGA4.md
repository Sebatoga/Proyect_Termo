# Plan vigente del MVP híbrido EcoGrid: Ciudad al Límite

**Dirección seleccionada:** 2026-12-08, por instrucción explícita del usuario.  
**Base académica:** documento oficial del curso, Liga 4 «Mundo Renovable».  
**Estado:** PLAN EN CURSO; MVP híbrido no implementado ni aceptado.  
**Aprobación docente:** no registrada. G-ACA-01 permanece abierto.

## Objetivo y límite de afirmaciones

Completar un juego cooperativo de mesa con electrónica donde variables reales
validadas (como luz de gameplay y temperatura ambiente) y controles físicos
cambien causalmente las decisiones y consecuencias de seis rondas. El tablero es
la superficie principal; la aplicación local/offline muestra apoyo, estado y
explicaciones. El producto final requiere controles de seguridad, evidencia de
banco, integración y HIL, prueba humana, revisión científica y respuesta docente.

La rebanada digital local ECO-401–405 es una base de software observada, no el
producto híbrido ni aceptación de jugadores. Los modelos, valores, umbrales y
resultados científicos siguen provisionales hasta el gate final de ECO-002 según
ADR-013. La selección del usuario retoma la meta académica, pero no afirma que el
profesor haya autorizado el cambio ni que la implementación cumpla ya Liga 4.

No hay calendario fiable mientras se desconocen placa/partes verificadas,
fabricación, participantes y disponibilidad de revisores. Las 60 horas del plan
software-only anterior no estiman el trabajo híbrido pendiente.

## Estado de partida y evidencia existente

- El perfil Arduino para ESP32-C6 genérico habilita CDC nativo
  (`CDCOnBoot=cdc`) y compila. `evidencias/ECO-109/ECO109-25-usb-preflight-2026-12-08.md`
  registra el build y sus límites: no se abrió el puerto, no se recibió telemetría
  y no se flasheó una placa.
- El host detecta un dispositivo USB Serial/JTAG Espressif genérico `303a:1001`.
  Esto no autentica la portadora `V1711`, el conector, el pinout ni el cableado.
- La sesión local no tiene acceso serial normal: `/dev/ttyACM0` pertenece a
  `root:dialout`, y la autenticación de `sudo` requiere intervención local.
- El preflight registra que el usuario reporta una placa `Nano ESP32-C6 V1.0` /
  `V1711`; no hay inspección física cotejada ni esquema versionado del montaje.
- Desde ECO109-27 (2026-12-08) la LDR está en GPIO0 con 1 kΩ a GND, calibrada como
  proxy de gameplay `ldr1k-gpio0-20261208`, y el firmware EcoGrid está grabado; las
  seis entradas llegaron válidas. El DS18B20 falla por rachas (posible contacto). El DS18B20, controles, LEDs y circuitos tampoco tienen
  resultados físicos observados en esta sesión.
- `src/application/round-session/createPhysicalHostBridge.ts` valida snapshots
  normalizados y, desde ECO109-26 (2026-12-08), es la sesión única de la partida
  primaria: entradas del dispositivo aceptadas resuelven la ronda y el formulario
  queda como respaldo manual. Solo se ejerció con fixtures, líneas pegadas y un
  puerto serie falso; ninguna telemetría física ha resuelto una ronda.
- El recorrido de teclado registrado en
  `evidencias/ECO-105/browser-qa/keyboard-qa-2026-12-08.md` usa eventos Playwright.
  No es evaluación humana, prueba con teclado físico ni revisión asistiva.

## Secuencia de gates

### 1. Dirección y paquete de trabajo — en curso

ADR-015 y los cambios documentales del 2026-12-08 registran la selección híbrida
del usuario sin reescribir ADR-014, ADR-010 o los resultados digitales. La
rebaseline está en `AGENTS.md`, `docs/00_DECISIONES_Y_RIESGOS.md`, `docs/03_ARQUITECTURA.md`,
`docs/04_BACKLOG_Y_FASES.md`, `docs/05_CRITERIOS_ACEPTACION.md`,
`docs/06_MATRIZ_TRAZABILIDAD.md`, `docs/07_PROCESO_IA.md`,
`docs/08_ESTADO_DEL_PROYECTO.md`, `docs/09_PLAN_PRUEBAS.md`,
`docs/17_COMO_JUGAR.md`, `README.md` y los entregables vigentes.

**Salida:** dirección operativa y G-ACA-01 quedan inequívocos; backlog y
trazabilidad contienen tareas, evidencia y estados coherentes. No marca
implementación, revisión humana ni aprobación como hechas.

### 2. G1 / ECO-108 — identificación, inventario y seguridad previa

**Acciones manuales requeridas al usuario / responsable local:**

1. En una terminal local y con autorización de administración, ejecutar
   `sudo usermod -aG dialout "$USER"`, autenticar allí, cerrar sesión Linux e
   iniciar sesión nuevamente. Comprobar con `id -nG` que `dialout` aparece. No
   compartir contraseña. Si se administra por un tercero, pedirle esta
   configuración; no se puede conceder desde la sesión OpenCode sin autenticación
   interactiva.
2. Con la placa desconectada, aportar fotos nítidas de ambas caras, marcajes,
   conectores y cableado/componentes. Incluir inventario y documentación aplicable
   del fabricante. No inferir pinout o funciones desde la etiqueta o el USB ID.
3. Una persona competente compara el montaje real con documentación y un esquema
   versionado desenergizado, verifica tensión/corriente/límites y registra
   responsable, hallazgos y decisión G1. Si identidad, cableado o límites no se
   pueden determinar, G1 permanece `BLOCKED`.

**Salida para avanzar:** identidad/revisión y conector de datos substanciados;
esquema y revisión desenergizada registrados; tensión y límites seguros
aprobados; operador, host y responsabilidades identificados; acceso serial
normal disponible. La enumeración `303a:1001` no cumple por sí sola este gate.

**Stop:** no abrir el puerto, grabar, energizar el montaje nuevo, asignar GPIO o
conectar periféricos antes del gate. No sortear permisos ni elevarlos desde otra
herramienta.

### 3. ECO-109 — banco supervisado y calibración

Tras G1, el operador responsable ejecuta de forma incremental el manual
`docs/18_MANUAL_HARDWARE.md` y registra esperado/obtenido, fecha, montaje, firmware,
versión y resultado para cada caso aplicable:

1. **HW-BANK-01 / arranque y USB:** seleccionar el FQBN/conector verificados;
   grabar solo con esquema y estado seguro aprobados; observar reset, puerto,
   `hello`, snapshots `inputs`, framing y recuperación. Medir el baud físico, no
   inferirlo del sketch.
2. **Temperatura:** verificar identidad, alimentación y pinout DS18B20; medir
   lectura cruda, desconexión, estabilización y error frente a referencia.
3. **Luz:** obtener e instalar un sensor compatible; caracterizar divisor/rango,
   registrar lecturas repetidas y extremos oscuros/claros, rechazo de saturación,
   dispersión y una versión de calibración de proxy para gameplay. No etiquetar el
   proxy como irradiancia ni `W/m²`.
4. **Controles:** medir extremos del potenciómetro, estados batería/prioridad,
   reposo/pulsación, debounce y una confirmación por acción.
5. **LEDs:** revisar resistencias/corriente/polaridad del montaje identificado;
   observar cada estado rotulado y el estado seguro en errores, desconexión y
   expiración de lease.

**Salida:** registros HW-BANK/HW-SER con resultados físicos observados; sensores y
controles tienen rangos/errores/versiones y estados inválidos/desconectados
comprobados; salidas y camino seguro aprobados. Si falta la LDR, no se habilita
un snapshot físico completo ni una ronda de seis entradas reales.

### 4. Rebanada de software híbrida — puede avanzar en paralelo a G1

Usar fixtures/simulador para desarrollar sin hardware la ruta física primaria:
adaptador fail-closed → política/validación/calibración → modelo → resolución de
ronda → tablero y consola secundaria. Integrar `createPhysicalHostBridge` al flujo
del jugador o reemplazarlo por una composición única en las capas actuales; no
mantener dos sesiones presentadas como equivalentes. La consola muestra cuándo
una entrada es real, simulada, inválida o desconectada.

No inventar unidad, calibración, timestamp de adquisición o timeout. El protocolo
actual no contiene hora de adquisición; `maximumReceiptAgeMs` solo mide tiempo
desde la recepción host. Mantener esa limitación visible y diseñar cambios de
contrato con fixtures versionados si los datos medidos requieren otra frontera.

**Pruebas TDD:** test conductual que falle primero, cambios mínimos y regressions
para snapshot válido→decisión en la ronda primaria; inválido/desconectado/replay
no avanza ni reutiliza datos; confirmación única; reset; seis rondas; modo
offline/fallback claramente rotulado. El puente y los valores de fixture siguen
provisionales; una prueba simulada no cierra G1 ni HIL.

**Salida:** un flujo de software híbrido reproducible con fixtures y regresión,
claramente distinto de la ruta digital histórica; `npm test`, `npm run typecheck`,
`npm run build`, smokes offline y browser aplicables pasan y se registran.

**Estado 2026-12-08:** implementado (ECO109-26). Tests 237/237, typecheck, build y
browser smoke PASS; smoke offline NO EJECUTADO por puerto ocupado. Pendiente: correr
el smoke offline y revisión UX humana del flujo con origen por ronda.

### 5. ECO-110 / ECO-107 — montaje protegido e integración HIL

Después de aprobar pruebas de banco, instalar tablero, controles, electrónica y
LEDs en estructura protegida con cableado fijo, conectores retenidos y alivio de
tensión. Inspeccionar desenergizado y luego energizado antes de invitar
participantes. Excluir agua real, bombas, calor peligroso y batería de potencia.

Ejecutar `HW-SAFE-01`, `HW-HIL-01` y `HW-HIL-02` con versión de hardware/firmware,
calibración, escenario, entradas, decisiones, esperado/obtenido y evidencia:

- cambiar luz/temperatura reales dentro de las condiciones caracterizadas debe
  cambiar PV y consecuencias observables;
- variar consigna hidro debe respetar caudal ecológico, rango y límites medidos;
- modos batería, prioridad y confirmación deben alterar servicio/reserva de forma
  trazable; entrada inválida o desconectada no resuelve ni reutiliza la ronda;
- completar seis rondas, scorecard/reinicio y resincronización tablero-host sin
  doble confirmación ni divergencia silenciosa.

**Salida:** montaje seguro y causalidad real observada a través de firmware,
protocolo, validación, dominio, tablero y consola; repetir y registrar límites y
fallos. Cualquier hallazgo eléctrico o de integridad detiene el test y vuelve al
último gate aprobado.

### 6. ECO-202 / ECO-204 / ECO-201 — personas y legibilidad

Con HIL y seguridad aprobados, ejecutar el protocolo de `docs/22_PROTOCOLO_PLAYTEST_DIGITAL.md`
adaptado a la partida híbrida, sin confundirlo con el recorrido digital o el
reporte de papel anterior. Obtener consentimiento, grupo y tiempos reales; observar
comprensión/primer control en ≤90 s, duración de partida, errores, intervenciones,
legibilidad física y uso de señalización. Registrar datos y límites sin identidad
innecesaria. Probar feedback legible sin depender del color y controles físicos a
distancia; invitar revisión UX/asistiva cuando esté disponible.

**Salida:** observaciones atribuibles, versiones del build/material, defectos,
recomendaciones y criterios ECO-202/201/204 con estado real. El recorrido Playwright
del 2026-12-08 no sustituye esta fase.

### 7. ECO-002 / ECO-205 — aceptación científica independiente

Con el MVP híbrido completo, solicitar las revisiones competentes de PV/termo,
fluidos/hidro, batería/control y ambiente previstas en ADR-013. Reproducir de
forma independiente balances, conversiones, sensibilidad y condiciones límite;
comparar cálculo de referencia con programa y reportar error. Revisar las fuentes
aplicables, geometría, coeficientes, rango, caudal ecológico y estado de
calibración. Corregir hallazgos con tests y repetir HIL afectado.

**Salida:** nuevo gate ECO-002 reproducible con método, cálculo, esperado/obtenido,
tolerancias justificadas, resultados y revisiones humanas. Hasta `accepted_frozen`,
los modelos/resultados permanecen provisionales y no predictivos.

### 8. G-ACA-01 / ECO-303–305 — entrega y decisión docente

Preparar manual híbrido/seguridad, diagrama real, BOM final, contribuciones de los
integrantes (máximo tres), reporte esperado/obtenido, poster/pitch con resultados
solo validados, ensayo offline y contingencias, registro de IA y trazabilidad por
requisito. Presentar al docente la dirección híbrida retomada y solicitar decisión
explícita; registrar fecha, versión entregada, respuesta y restricciones. No
contactar al docente mediante herramientas sin autorización expresa para ese
mensaje.

**Salida final:** ECO-303/304/305 y matriz se cierran solo con artefactos reales,
ensayo, auditoría de calidad y respuesta del profesor. Hasta entonces G-ACA-01
permanece abierto y no afirmar aceptación del curso.

## Estado y dependencias actuales

| Gate | Estado al 2026-12-08 | Dependencia para avanzar |
|---|---|---|
| ADR-015 | Dirección híbrida seleccionada por el usuario | Rebaseline documental; no es permiso docente |
| Software digital ECO-401–405 | Gates software completados históricamente | Reutilizable; no acredita integración híbrida |
| CDC generic build / host tests | PASS | No equivale a flash, serial ni board behavior |
| G1 / HW-BANK-01 | BLOQUEADO | Acceso dialout nuevo, fotos/identidad/connector, cableado y esquema seguro |
| LDR / calibración | CALIBRADA PARA GAMEPLAY (ECO109-27) | Repetir extremos con el montaje fijo; valorar 10 kΩ para más resolución en interiores |
| ECO-109 sensores/LEDs | EN CURSO | G1 y bench responsable |
| ECO-110 protected board | PENDIENTE | Dimensiones, diseño, materiales, fabricación e inspección |
| ECO-107 HIL/E2E | PENDIENTE | Software híbrido, bench y montaje aprobados |
| ECO-202 human playtest | NOT_RUN en la partida híbrida | HIL/seguridad + participantes/moderador |
| ECO-002 science / ECO-205 | BLOQUEADA / PENDIENTE | MVP, referencias/mediciones y revisores humanos competentes |
| G-ACA-01 instructor approval | ABIERTO | Pregunta y decisión explícitas del profesor |

## Reglas de avance

1. Registrar por cada tarea ECO-### plan, responsable, esperado, obtenido, versión,
   comando/prueba, evidencia, estado y defectos. No marcar `HECHA` sin criterio de
   aceptación observado.
2. Separar en reportes el build genérico, host/fake, puerto físico, calibración,
   HIL, playtest humano, revisión científica e instructor approval.
3. Hacer commits pequeños por incremento verificado cuando el usuario los solicite;
   conservar cambios ajenos, nunca reescribir historia publicada sin autorización.
4. No usar más de una sesión de integración para editar los documentos de alcance;
   posteriores propietarios de tareas actualizan evidencias propias y notifican al
   integrador.
5. No avanzar a flash, energización o prueba con público ante G1/safety abierto.
