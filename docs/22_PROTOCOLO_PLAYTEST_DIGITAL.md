# Protocolo de primer playtest digital exploratorio

**Estado del playtest digital:** `NOT_RUN`  
**Versión del instrumento:** 1  
**Fecha de preparación:** 2026-12-03  
**Alcance:** una sesión exploratoria con un grupo de 2–4 personas, un moderador y un dispositivo.

> Este documento prepara una observación futura. No registra participantes ni resultados. Todos los campos de la hoja están vacíos deliberadamente. No completar datos de memoria ni a partir de otra sesión.

## Lista de preparación del documento

Antes de invitar al grupo, el moderador debe poder marcar cada punto. Si falta una condición esencial, no se inicia la observación y se conserva el estado `NOT_RUN`.

- [ ] Se confirma que el ensayo es del prototipo digital local de seis rondas, no del juego en papel ni del hardware.
- [ ] Se prepara un dispositivo con navegador y la build local, siguiendo la sección «Preparación local».
- [ ] Se comprueba el endpoint de salud y se anota el identificador de build mostrado por el servidor.
- [ ] Se dispone de esta hoja en papel o en un archivo local sin sincronización externa.
- [ ] El moderador conoce el guion, las definiciones de métricas, la política de privacidad y las reglas de detención.
- [ ] Se invitará a 2–4 personas; nadie está obligado a participar ni a completar la partida.
- [ ] No se grabarán audio, imágenes, pantalla, rostro ni datos de contacto.
- [ ] Se confirma que la observación no se presentará como aceptación académica, validación científica ni resultado de balance.

## Propósito y alcance

Observar dónde un grupo nuevo entiende, interpreta o encuentra fricción al usar la partida digital cooperativa de EcoGrid en un dispositivo. La sesión cubre la primera lectura de la consola, las decisiones digitales de hidro y batería, el avance por las seis rondas y la consulta de la scorecard final. Es una exploración formativa: sirve para identificar problemas concretos de comprensión y operación que convenga revisar.

La interfaz describe una ciudad ficticia, seis rondas provisionales, decisiones de hidro y batería y resultados también provisionales. La partida funciona localmente en un solo dispositivo, sin sensores ni conexión física. Las seis condiciones aparecen en este orden: base, temperatura alta, río bajo, pico de demanda, luz reducida y combinación final. El resultado del juego, ganar o perder, no es el éxito de esta observación.

La evidencia registrada de ECO-401 (`evidencias/ECO-401/software-game-2026-12-03.md`) es un recorrido manual de software en navegador, junto con checks técnicos reportados: observó inicio, rechazo de una entrada hidro inválida, seis rondas, scorecard, reinicio y replay. No participaron usuarios en esa evidencia y no mide comprensión, usabilidad, duración con jugadores ni balance. No se deben atribuir a este playtest los resultados técnicos ni las cifras de aquella partida.

El reporte `REPORTED_PARTIAL` del ensayo en papel de ECO-110 del 2026-11-18 (`evidencias/ECO-110/playtest-papel-2026-11-18.md`) es independiente: reportó dos personas y seis rondas, pero no registró duración ni comprensión en 90 segundos, entre otros datos. No trasladar, completar ni combinar esos resultados con esta hoja. `docs/20_PROTOCOLO_PLAYTEST_ECO_004.md` corresponde a otro propósito y no es el instrumento para esta sesión.

## Grupo y límites de la muestra

Una sesión, un grupo de 2–4 personas que juegan juntas en un dispositivo y un moderador que observa. Se busca detectar obstáculos iniciales, no representar a una población. No se comparan grupos ni versiones, y no se generalizan porcentajes a futuros jugadores. Registrar únicamente la cantidad de participantes y sus códigos anónimos P1–P4, asignados en el orden en que se presentan al moderador. No anotar nombres, iniciales, edad, género, institución, experiencia identificable ni combinaciones que permitan reconocer a alguien.

Este grupo pequeño no satisface el criterio CA-02 de al menos tres participantes en un ensayo registrado: ese criterio también exige observar comprensión de objetivo y primer control en 90 segundos, y esta única sesión exploratoria no equivale a su evaluación de aceptación. Aunque asistan tres o cuatro personas, no declarar CA-02 satisfecho. Tampoco establece balance o validez científica, no otorga aceptación académica y no prueba hardware, sensores, accesibilidad de teclado o tecnologías asistivas. Los modelos, cifras, umbrales y resultados del juego siguen siendo provisionales.

## Invitación, consentimiento y privacidad

Leer en voz alta, sin añadir promesas ni anticipar la duración objetivo:

> «Estamos observando cómo se entiende este prototipo digital cooperativo. Participar es voluntario: puedes no empezar, hacer una pausa o retirarte en cualquier momento, sin dar explicaciones. No anotaremos tu nombre ni datos de contacto, y no grabaremos audio, imágenes ni pantalla. Tomaremos notas anónimas sobre acciones, tiempos, dudas e incidencias de este grupo. Los resultados del juego son provisionales y la actividad no es un examen. ¿Aceptas participar con estas condiciones?»

No comenzar la observación si alguien no acepta. Si una persona se retira, detener la sesión si su salida deja al grupo por debajo de dos participantes; si el grupo decide continuar, volver a confirmar que todas las personas restantes consienten y anotar el cambio sin registrar el motivo. La persona puede pedir que se eliminen sus notas mientras el moderador aún pueda identificar el código anónimo asociado. No se puede prometer retirar una contribución una vez que se haya mezclado y no sea posible atribuirla a un código. No recolectar nombres, contactos, firmas con nombre, audio, fotos, video, capturas ni identificadores del dispositivo.

Usar solo códigos P1–P4. Guardar la hoja localmente y con acceso limitado al equipo del proyecto; no subirla a servicios externos. Registrar observaciones durante la sesión. No reconstruir campos vacíos después ni convertir impresiones en hechos. Si no se observó una medida, dejarla vacía y marcar la métrica como no disponible en la nota correspondiente. No inventar valores ni resultados retrospectivos.

## Preparación local

Realizar estos pasos antes de que llegue el grupo. No requieren internet y no se debe abrir el panel técnico opcional, conectar hardware ni usar entradas manuales de dispositivo.

1. Desde la raíz del repositorio, construir explícitamente la versión que se observará:

   ```bash
   npm run build
   ```

   Si el comando falla, detener la preparación. No usar una build anterior ni continuar con `dist` cuya procedencia no se haya confirmado.

2. Iniciar el servidor local previsto:

   ```bash
   npm run serve:offline
   ```

   Debe mostrar `ECOGRID_LOCAL_READY url=http://127.0.0.1:4174/ build=<sha256>`. Conservar abierta esa terminal durante la sesión. Si el puerto 4174 está ocupado, el comando termina sin seleccionar otro puerto. No detener un proceso desconocido ni cambiar puertos a escondidas. Solo si se confirma que el 4174 está ocupado, usar el puerto alternativo 4180 documentado en `README.md`:

   ```bash
   node tools/local-console-server.mjs --root dist --host 127.0.0.1 --port 4180
   ```

3. En el mismo puerto que sirve la consola, abrir el endpoint de salud en el navegador. Para el puerto habitual:

   ```text
   http://127.0.0.1:4174/.well-known/ecogrid-health
   ```

   Debe mostrar JSON con `schema` igual a `ecogrid-health/v1`, `product` igual a `ecogrid-local-console` y `buildId` con el mismo valor SHA-256 que `build` en el marcador de arranque. Para el alternativo, usar `http://127.0.0.1:4180/.well-known/ecogrid-health` y la consola en ese mismo puerto. Si el endpoint no responde, la identidad no coincide o el contenido es inesperado, no comenzar. Dejar anotado el identificador observado; no asumirlo desde una build anterior.

4. Abrir la consola correspondiente en el mismo equipo: `http://127.0.0.1:4174/` o, si se eligió el alternativo, `http://127.0.0.1:4180/`. Confirmar visualmente que aparece EcoGrid y que la consola permite iniciar la partida desde su estado inicial. No resolver rondas antes de la observación.

5. Al terminar la sesión, detener solo la instancia iniciada para este ensayo con `Ctrl+C` en su terminal. No ejecutar una solicitud de cierre contra servicios o procesos ajenos.

**Detención por preparación incompleta:** fallo de build, servidor que no inicia, puerto ocupado sin alternativa confirmada, endpoint ausente o con schema/producto/buildId inesperado, consola que no carga, o partida que no está en estado inicial. No improvisar una reparación frente al grupo ni usar otra fuente de datos. Registrar el resultado como `INCOMPLETE` solo si el ensayo ya había empezado; si aún no había comenzado, conservar `NOT_RUN` y anotar el bloqueo sin datos de participantes.

## Guion de sesión

### 1. Consentimiento y contexto

Leer la invitación y confirmar consentimiento de todas las personas. Decir solamente que jugarán en cooperación, en un solo dispositivo, y que el moderador observará cómo se entiende el prototipo. No dar clase de energía, no explicar la estrategia, no señalar botones ni enseñar controles antes de observar la primera acción. No mostrar instrucciones adicionales ni anticipar las respuestas esperadas.

### 2. Tarea neutral

Leer una vez, exactamente:

> «Por favor, exploren esta consola en equipo e intenten completar la partida y llegar a su resultado final. Decidan entre ustedes qué hacer. Avísenme cuando crean que terminaron o si prefieren parar.»

Iniciar el cronómetro justo al terminar de leer esta tarea. Dejar que el grupo lea e interactúe con la pantalla. No orientar la mirada a una zona, traducir términos, sugerir valores o indicar qué control usar. La consola ya presenta el juego y sus controles; observar qué hace el grupo con esa información.

### 3. Conducta del moderador y registro de ayuda

Mantener tono neutral. No elogiar ni corregir una elección, no confirmar si una respuesta es correcta, no jugar por el grupo ni pulsar controles en su nombre. Permitir el debate y los silencios. No mencionar el objetivo provisional de duración de 8–12 minutos antes de cerrar la sesión. Si preguntan «¿qué hago?» o solicitan ayuda, esperar unos segundos y responder solo: «¿Qué probarían ustedes?» Si el problema impide continuar, se puede ofrecer la mínima ayuda operativa indispensable, sin sugerir decisiones ni explicar reglas; registrar literalmente la pregunta, la respuesta dada, el código de quien preguntó si se conoce, la ronda y la hora. Toda indicación adicional, manipulación del dispositivo por el moderador, explicación de regla, repetición de instrucción, recuperación técnica o pausa cuenta como intervención.

No inducir entradas inválidas, errores, reinicios o confusiones. Si surge una entrada inválida espontáneamente, no corregirla por la persona: observar si la explicación permite recuperarse y registrar el hecho. No pedir que repitan una ronda para producir datos. Si una recuperación natural o un reinicio impide medir la partida original, anotarlo y aplicar el estado de sesión correspondiente.

### 4. Observación de las seis rondas y cierre

Registrar los tiempos reales observados, una decisión del grupo y la consecuencia visible que intenten interpretar en cada ronda. No evaluar la estrategia ni premiar el resultado. Al aparecer la scorecard, detener el cronómetro de duración. Formular las preguntas neutrales de comprensión definidas abajo, sin dar pistas. Después de registrar las respuestas, se puede explicar que el resultado y sus valores son provisionales; no incluir esa explicación como respuesta del participante.

### 5. Reglas de detención

Detener inmediatamente si alguien retira su consentimiento, muestra malestar, pide parar, o si aparece información personal que no deba anotarse. No escribir la información personal; dejar solo la marca de que se detuvo por privacidad, sin describirla. Detener también si se pierde el servidor o build verificados, la partida entra en estado que no puede recuperarse con seguridad, el resultado o historial visible es ambiguo, o una incidencia técnica hace imposible verificar qué rondas se resolvieron. No reconstruir resultados de memoria, inventar estado ni cambiar de build. Registrar lo mínimo no identificable y clasificar como `INCOMPLETE` cuando la observación empezó y ya no puede completarse de forma verificable. Una interrupción voluntaria también es `INCOMPLETE`, no un fracaso de la persona. Si no se inicia ninguna actividad con participantes, el estado sigue `NOT_RUN`.

## Definiciones operativas y denominadores

Registrar tiempos como `mm:ss` desde el inicio de la tarea neutral. Mantener el mismo cronómetro para toda la sesión. Si se detiene por una pausa, registrar hora de pausa y reanudación, pero conservar también el tiempo transcurrido total de pared; no restar pausas silenciosamente. No estimar tiempos después.

| Medida | Definición y registro | Denominador / interpretación |
|---|---|---|
| Tiempo hasta primer control de juego | Desde el fin de la tarea neutral hasta la primera interacción deliberada de una persona con un control que cambia una decisión: `Consigna hidro`, `Modo de batería` o `Confirmar ronda`. Registrar control, hora y código. Leer, conversar, señalar, hacer scroll, abrir diagnósticos o reiniciar no cuentan. Si no ocurre en 90 s, anotar `>90 s`; no estimar después. | Una sesión grupal iniciada. Informar el tiempo y quién realizó la primera interacción, sin tratar a las personas del grupo como observaciones independientes. |
| Objetivo y primer control identificados en 90 s | Antes de ayuda, registrar si el grupo explica con sus palabras que busca abastecer la ciudad y cumplir objetivos provisionales durante seis rondas, y nombra o localiza un control pertinente para la primera decisión. Si no lo expresa a los 90 s, preguntar una vez: «¿Qué creen que intenta lograr el equipo y qué probarían primero?». Registrar esa respuesta como posterior al límite y asistida; no contarla como logro en 90 s. | Una sesión grupal, denominador 1. Resultado exploratorio sí/no/sin dato. Registrar aparte la explicación espontánea y la primera interacción real con un control. Esta medida no satisface CA-02. |
| Finalización de seis rondas | Una ronda cuenta como completada solo cuando la interfaz muestra su resolución y el grupo alcanza la scorecard después de resolver las seis. No contar rondas intentadas, ni una victoria como éxito del estudio. Anotar estado de ronda e incidencias. | Una sesión grupal iniciada. Resultado binario: llegó verificablemente a scorecard tras 6/6 rondas: sí/no. No usar participantes individuales como denominador de un evento grupal. |
| Tiempo hasta scorecard | Tiempo transcurrido desde el final de la tarea neutral hasta que la scorecard final aparece visible, medido sin detener por debate, pausas o intervención. Registrar aparte pausas y duración total observada si se interrumpe. | Una sesión iniciada que llega a scorecard; para una sesión que no llega, registrar tiempo hasta detención y marcar scorecard no alcanzada, no imputar un tiempo final. El objetivo de referencia de 8–12 minutos es provisional desde tarea hasta resultado; setup no cuenta. Informar si quedó dentro de ese intervalo, sin tratarlo como criterio de aceptación digital. |
| Comprensión de consecuencia de decisión | Tras la scorecard, preguntar: «Elijan una decisión que tomaron. ¿Qué cambió después de confirmarla y por qué creen que cambió?». Marcar comprensión observable si el grupo identifica una decisión propia y una consecuencia visible de esa ronda, con relación causal compatible con lo que mostró la interfaz. Registrar palabras clave o cita breve, ronda y evidencia visible. | Una sesión grupal que llegó al menos a una ronda resuelta y pudo responder. Un solo resultado grupal sí/no; no contar a cada participante como independiente. No inducir una consecuencia ni corregir antes de anotar. |
| Comprensión del resultado final | Preguntar: «¿Qué les dice este resultado sobre cómo terminó la partida? ¿Qué elementos miraron para decidirlo?». Registrar interpretación antes de explicar. Marcar comprensión observable solo si distinguen el estado final mostrado y pueden referirse a las dimensiones/indicadores que lo sustentan; no exigir que consideren científicamente válidos los valores. Si afirman que es una medición o predicción real, registrar esa confusión. | Una sesión grupal con scorecard visible. Un resultado grupal sí/no, con respuesta textual. No tratar victoria/derrota como comprensión ni éxito del estudio. |
| Fricción | Evento observable que interrumpe, demora o desvía el avance: duda explícita, control buscado sin encontrarlo, lectura repetida por confusión, decisión bloqueada por desacuerdo sobre la interfaz/regla, acción deshecha o error espontáneo. Contar cada episodio una vez hasta que el grupo retome la tarea; registrar ronda, inicio/fin, conducta o frase y si se resolvió sin ayuda. No inferir frustración sin conducta o declaración observada. | Conteo bruto por sesión y por ronda. Reportar además eventos por ronda alcanzada (conteo / rondas alcanzadas), identificando numerador y denominador. No calcular tasa si no hubo ronda alcanzada. |
| Intervenciones del moderador | Cada respuesta que aclara, dirige, opera, reexplica o recupera algo para el grupo después de la tarea neutral. Un turno con varias ayudas separables puede contar varias intervenciones, cada una descrita; repetir la tarea neutral por petición cuenta como intervención. | Conteo bruto por sesión, tipo y ronda. Si se informa por ronda, usar intervenciones / rondas alcanzadas y mostrar ambos números. No ocultar asistencia al interpretar comprensión o duración. |

## Lectura exploratoria

Describir lo observado en este grupo con ejemplos concretos, tiempos y denominadores visibles. Las respuestas individuales de 2–4 personas dentro de una misma conversación no son muestras independientes: el diálogo cooperativo influye en lo que cada persona dice o hace. La sesión puede señalar frases, pantallas o transiciones que conviene revisar; no demuestra frecuencia poblacional, causalidad, superioridad de una versión, balance ni validez de los modelos. Mantener los casos sin respuesta y las observaciones faltantes como tales. No excluir un resultado porque sea incómodo o porque el grupo pierda.

La cantidad de partidas completadas, tiempo, comprensión, fricción e intervenciones son descripciones del ensayo. No declarar aprobado CA-02, CA-01, CA-21 ni criterios científicos a partir de esta sesión. Una victoria no equivale a éxito del estudio y una derrota no equivale a fallo de los participantes.

## Hoja de observación vacía

Completar solo durante una sesión real. No usar esta plantilla para reconstituir el ensayo de papel ni el recorrido ECO-401. Los campos están vacíos intencionalmente.

### Registro de sesión

| Campo | Registro |
|---|---|
| Estado (`NOT_RUN`, `COMPLETE`, `INCOMPLETE`, `EXCLUDED`) | |
| Fecha de la sesión | |
| Inicio de tarea neutral (`hh:mm:ss`) | |
| Fin de observación (`hh:mm:ss`) | |
| Moderador (código, sin nombre) | |
| Participantes consentidos (cantidad: 2–4) | |
| Códigos anónimos usados (P1–P4) | |
| Build ID observado en marcador y endpoint | |
| Puerto local usado (`4174` o `4180`) | |
| Salud (`schema`, `product`, build coincidente: sí/no) | |
| Build y servidor preparados (`npm run build` / `npm run serve:offline` o alternativa documentada) | |
| Motivo si no se inició o se detuvo (sin datos personales) | |
| ¿Se llegó a scorecard? (sí/no) | |
| Estado final mostrado (transcripción breve, sin juzgarlo) | |
| ¿Hubo interrupciones? (cantidad y rangos de hora) | |
| Observaciones generales basadas en conducta/frases | |

### Consentimiento y oportunidad de observación

| Código anónimo | Aceptó antes de iniciar (sí/no) | Vio/oyó tarea neutral (sí/no) | Aporte verbal o interacción observada y hora | Primer control de juego usado (cuál/cuándo) | Aportó a la explicación del objetivo (hora) | Observación breve / sin dato |
|---|---|---|---|---|---|---|
| P1 | | | | | | |
| P2 | | | | | | |
| P3 | | | | | | |
| P4 | | | | | | |

**Primer control de juego del grupo:** hora __________  **Control:** __________________  **Código:** ______

**Objetivo y primer control identificados por el grupo antes de 90 s, sin ayuda:** sí / no / sin dato.  
**Hora de explicación espontánea del objetivo:** __________  **Control nombrado/localizado:** ____________________  
**Datos faltantes y causa observable:** __________________________________________________________

### Cronología de rondas

Anotar tiempos de reloj como `mm:ss` desde el inicio de la tarea. Decisión y consecuencia describen lo ocurrido, no una evaluación de estrategia. Si una ronda no se alcanza, dejar sus campos vacíos.

| Ronda / condición | Hora de inicio | Hora resuelta | Decisión del grupo (breve) | Consecuencia visible a la que atendieron | ¿Fricción? (ID de evento) | ¿Intervención? (ID) | Estado / incidencia observable |
|---|---|---|---|---|---|---|---|
| 1 / Base | | | | | | | |
| 2 / Temperatura alta | | | | | | | |
| 3 / Río bajo | | | | | | | |
| 4 / Pico de demanda | | | | | | | |
| 5 / Luz reducida | | | | | | | |
| 6 / Combinación final | | | | | | | |

### Fricción e intervenciones

Añadir una fila por episodio observable. Describir palabras o acciones, no rasgos personales ni inferencias psicológicas.

| ID | Tipo (`fricción` / `intervención`) | Ronda y hora | Conducta o pregunta observada (cita breve si posible) | Respuesta/ayuda exacta del moderador | ¿Se retomó sin más ayuda? | Resultado observable |
|---|---|---|---|---|---|---|
| | | | | | | |
| | | | | | | |
| | | | | | | |
| | | | | | | |
| | | | | | | |
| | | | | | | |

**Fricciones:** ____ episodios / ____ rondas alcanzadas.  
**Intervenciones:** ____ episodios / ____ rondas alcanzadas.  
**Pausas:** ____; intervalos de reloj: ____________________________________________________________

### Duración y finalización

| Medida | Registro |
|---|---|
| Tarea neutral leída a (hora) | |
| Scorecard visible a (hora) | |
| Tiempo tarea–scorecard (`mm:ss`, tiempo transcurrido total) | |
| Intervalo provisional de 8–12 min alcanzado (sí/no/no aplica) | |
| Rondas resueltas verificables | ____ / 6 |
| Llegó a scorecard después de 6/6 (sí/no) | |
| Si se detuvo antes, tiempo hasta detención | |
| Pausas/interrupciones que afectaron duración | |

### Comprensión posterior

Registrar la primera respuesta antes de ofrecer cualquier explicación. No convertir el silencio en una respuesta correcta.

| Pregunta neutral | Respuesta breve del grupo | Evidencia observada en la interfaz / ronda | Comprensión observable (sí/no/sin dato) |
|---|---|---|---|
| «Elijan una decisión que tomaron. ¿Qué cambió después de confirmarla y por qué creen que cambió?» | | | |
| «¿Qué les dice este resultado sobre cómo terminó la partida? ¿Qué elementos miraron para decidirlo?» | | | |

**¿Afirmaron que cifras/resultado son medición o predicción real?**  
**Registro textual/conductual, si ocurrió:** ______________________________________________________

### Estado de datos y cierre

Seleccionar un único estado en el registro de sesión:

- `NOT_RUN`: no comenzó ninguna actividad con participantes. No contiene outcomes.
- `COMPLETE`: se observó la sesión hasta su cierre acordado, con los límites y datos faltantes señalados; puede incluir una partida que el grupo no consiguió completar. No significa que el juego haya ganado ni que se haya aprobado.
- `INCOMPLETE`: la observación empezó, pero se detuvo o una incidencia impidió completar el procedimiento o verificar el flujo.
- `EXCLUDED`: la sesión se inició, pero una desviación de protocolo o condición documentada impide interpretar sus observaciones. Conservar la razón no identificable y no borrar selectivamente datos.

**Estado seleccionado:**  
**Razón observable de `INCOMPLETE` o `EXCLUDED`, si aplica:** ____________________________________

**Datos faltantes, sin reconstruir:** ____________________________________________________________

**Notas anónimas de cierre:** __________________________________________________________________

**Confirmación del moderador de que no anotó nombres/contactos ni creó registros de audio, imagen o pantalla:** ____________________

## Fuentes de anclaje

- `index.html`: flujo DOM local, misión, controles digitales, seis rondas y scorecard; resultados y modelos rotulados provisionales; panel técnico separado del flujo principal.
- `docs/17_COMO_JUGAR.md`: orden y nombres de las seis rondas, preparación digital, objetivo cooperativo y límites de la scorecard y del resultado.
- `docs/05_CRITERIOS_ACEPTACION.md`: SW-01–SW-09 y CA-02. El criterio SW describe aceptación técnica de software, no humana; CA-02 especifica al menos tres participantes y comprensión de objetivo/primer control en 90 segundos.
- `evidencias/ECO-401/software-game-2026-12-03.md`: recorrido técnico de navegador y checks reportados, explícitamente sin evidencia de comprensión ni playtesting humano.
- `evidencias/ECO-110/playtest-papel-2026-11-18.md`: reporte parcial separado del juego en papel, sin completar retroactivamente sus métricas.
- `README.md`, sección «Consola local desde una build estática»: construcción, servidor loopback en 4174, health y build ID, cierre de instancia y alternativa 4180 si el puerto está ocupado.
- `AGENTS.md`: el producto operativo actual es local, offline, cooperativo y software-only; una ejecución de navegador no acredita validación de jugadores, ciencia ni aceptación académica.
