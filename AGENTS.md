# EcoGrid — Reglas permanentes del repositorio (OpenCode)

## Misión
Construir **EcoGrid: Ciudad al Límite** como juego cooperativo híbrido de mesa y electrónica para Liga 4, con variables reales verificadas que afecten sus seis rondas. Esta dirección fue seleccionada nuevamente por el usuario el 2026-12-08; no equivale a aprobación docente ni a integración física terminada. La build actual sigue siendo un prototipo digital/software y la ciencia disponible es provisional; mantener G-ACA-01, G1 y los gates científicos abiertos hasta evidencia real.

## Inicio OBLIGATORIO de cada sesión
1. Leer `docs/08_ESTADO_DEL_PROYECTO.md`, `docs/00_DECISIONES_Y_RIESGOS.md` y el backlog.
2. Leer según la tarea: GDD, modelos, arquitectura, matriz de requisitos, pruebas.
3. Identificar fase/tarea activa, artefactos afectados, riesgos, evidencia requerida y siguiente gate.
4. Presentar un plan corto de la **tarea actual** y ejecutarlo. No modificar componentes fuera de alcance.
5. Al terminar, actualizar estado, backlog, decisiones, evidencias y registro de IA; dejar un relevo claro.

## Límites académicos
- El PDF oficial prima sobre suposiciones. Aunque el enunciado general permite varios formatos, **la Liga 4 especifica un sistema híbrido (juego de mesa + electrónica) donde variables reales afectan el juego**; este es el alcance adoptado por el equipo el 2026-10-23.
- ADR-014 registra el pivote software-only dirigido por el usuario el 2026-12-03 y sus gates de software; conservarlo como historia y evidencia reutilizable. La dirección vigente seleccionada por el usuario el 2026-12-08 retoma el objetivo híbrido, sin sustituir la necesidad de aprobación docente. G-ACA-01 continúa abierto hasta cumplir el requisito y obtener/registrar la decisión del profesor; no reescribir ADR-010 ni falsificar autorización.
- Es obligatorio modelar como mínimo **un fenómeno de termodinámica** y **uno de mecánica de fluidos**, con ecuaciones, unidades SI, hipótesis, entradas/salidas, límites y un procedimiento de validación; deben cambiar el resultado del juego. Por decisión ADR-013, la validación científica independiente y la aceptación integrada se ejecutan al completar el MVP y antes de la entrega final. Hasta entonces, los modelos son candidatos de desarrollo, no resultados validados.
- Integrar de forma funcional ingeniería electrónica o eléctrica y una tercera ingeniería: **ambiental**. No sustituir integración por preguntas tipo trivia.
- Máximo **3 integrantes**; la sustentación pide evidencias, comparaciones, condiciones límite, código, manual, documentación de IA, pitch y póster.

## Invariantes de diseño
- El objetivo de producto es un juego cooperativo híbrido de mesa y electrónica, de seis rondas, en una estación local offline. El tablero y los controles físicos son la experiencia principal; la consola DOM apoya estado, causas y alertas, y Phaser aporta una vista complementaria sin reglas. La partida debe ser utilizable sin red externa; no diseñar multijugador ni backend.
- Existe una rebanada digital local observada en navegador, que se conserva como prototipo y base de pruebas. No es todavía el flujo híbrido: desde ECO109-26 `createPhysicalHostBridge` es la sesión de la partida primaria (dispositivo o respaldo manual), pero ECO-109/Web Serial no se considera integrado al jugador hasta que una entrada física validada afecte causalmente la resolución de una ronda en la mesa.
- Los valores, modelos y umbrales científicos continúan rotulados provisionales; checks de software no son validación científica, aprobación humana ni aceptación académica.
- ECO-109/Web Serial es la ruta provisional prevista para integrar las entradas electrónicas al host; el preflight CDC compila, pero no hubo flash, puerto abierto, lectura física ni prueba de placa. No habilitarlo en una partida ni describirlo como integración hasta pasar G1, banco, calibración y HIL.
- El dominio científico NO importa Phaser, DOM, Canvas ni librerías de UI. Fórmulas implementadas y probadas separadamente.
- En el motor físico usar SI y declarar explícitamente conversiones a kW/kWh; distinguir tiempo real de tiempo simulado.
- Separar física, reglas de juego, generación de eventos, control electrónico y presentación. No hardcodear físicas dentro de componentes de interfaz.
- Sensores y controles físicos atraviesan calibración, chequeos de validez y límites de rango antes de cada entrada al dominio; un sensor de luz no calibrado no se presenta como medidor de irradiancia. Estos controles de entrada no equivalen a la validación científica final del modelo.
- El aplazamiento de validación final no aplaza controles de seguridad, límites de entrada, compilación ni pruebas de regresión necesarias durante desarrollo. No energizar ni exponer hardware a participantes antes de completar sus precondiciones de seguridad; no atribuir validez científica a prototipos.
- La operación híbrida requiere USB de baja tensión, montaje protegido, carcasa y cableado fijo; excluye agua real, bombas, calor peligroso y baterías de potencia. Ningún firmware con GPIO puede grabarse/energizarse hasta identificar la portadora, revisar el esquema desenergizado y superar los gates de seguridad.
- Cada parámetro físico incluye unidad, rango y fuente/estatus (documentado, estimación para gameplay o calibración pendiente).
- No atribuir capacidades imposibles: la energía no surge de la nada, el almacenamiento tiene pérdidas, PV no genera de noche, turbinas no extraen más caudal que el disponible tras caudal ecológico.
- Escenarios reproducibles con semilla y reloj de simulación a paso fijo; no usar `Math.random()` sin semilla en lógica de dominio.
- La interfaz debe dejar ver consecuencias y ofrecer explicaciones breves accesibles, sin exigir conocimientos universitarios para jugar.
- Primero asegurar un bucle jugable breve y agradable, no construir un simulador industrial excesivamente complejo.
- Documentar las simplificaciones y límites educativos; no presentar la simulación como predicción real de una instalación.

## Flujo de desarrollo obligatorio
- Usar tareas `ECO-###` del backlog. Registrar entrada, plan, implementación, pruebas, evidencia y resultado.
- Antes de codificar cambios físicos leer skill `modelo-fisico`; si no está disponible (ausente en la sesión del 2026-11-24), usar como alternativa el contrato candidato vigente `docs/02_MODELOS_FISICOS.md`, sus fuentes y límites explícitos, sin recrear ni atribuir contenido a la skill. Cualquier implementación anterior al cierre será un prototipo con valores y salidas marcados provisionales. La revisión de `@revisor-fisica` se registra en el gate final según ADR-013.
- Para control y almacenamiento consultar `@revisor-control`; para caudal ecológico e indicadores consultar `@revisor-ambiental` en el gate final. No presentar asesoría no recibida como revisión.
- Para cambios de jugabilidad/UX consultar `@disenador-juego`/`@revisor-ux` cuando aplique.
- Antes de cerrar una fase pedir auditoría al `@auditor-calidad` y verificar pruebas reales (no afirmar que se ejecutaron si no fue así).
- Las revisiones especialistas y reproducciones científicas se programan para el gate final; mientras estén pendientes, el código y los resultados deben identificarse como provisionales y no aptos para afirmaciones científicas o de producto aceptado.
- Los especialistas actúan como revisores de solo lectura; el `ecogrid-director` es el responsable de integrar cambios para prevenir escrituras conflictivas.

## Política de cambios y seguridad
- Antes de editar revisar `git status`, guardar una referencia o commit aprobado si existe código funcionando.
- No borrar código, reescribir todo el proyecto, instalar paquetes no verificados, publicar, usar APIs pagas, crear cuentas ni cambiar plataforma sin consentimiento.
- No habilitar modo de autoaprobación global para comandos peligrosos. Las acciones fuera del repositorio quedan denegadas.
- Nunca declarar «funciona», «se verificó», «cero errores» o «cumple todo» sin evidencia reproducible.
- Si falta herramienta para probar, documentar «NO VERIFICADO» y proponer pasos manuales, no inventar salidas.
- Si una acción rompe tests, corregir antes de continuar a nuevas funcionalidades.

## Definition of Done (cada tarea)
1. Criterio observable implementado o documento completo.
2. Modelos y balances respetados, sin inconsistencias dimensionales.
3. Tests agregados/actualizados y ejecutados, indicando comando y resultado.
4. Al menos una prueba de límite/error pertinente.
5. Revisión de rendimiento y accesibilidad si afecta UX.
6. Estado y registro de IA actualizados; sin secretos ni artefactos temporales innecesarios.

## Comandos previstos (tras inicializar app en F1)
`npm install`, `npm run dev`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:e2e`.
Si aún no existe `package.json`, no fingir que estos comandos funcionan: se crean en F1.

## Respuesta al usuario al finalizar una tarea
Entregar: ID/título de tarea; archivos editados; reglas físicas/UX afectadas; pruebas ejecutadas (con resultados); evidencia visible; pendientes y próximo paso recomendado.
