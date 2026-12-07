# EcoGrid — Reglas permanentes del repositorio (OpenCode)

## Misión
Construir **EcoGrid: Ciudad al Límite**, actualmente un juego cooperativo digital, local y offline para un solo dispositivo, de seis rondas, para público abierto. Este producto es un pivote dirigido por el usuario el 2026-12-03 y **no cumple** el criterio académico híbrido de Liga 4; no afirmar aceptación docente ni cierre de ese desajuste. La ciencia disponible sigue siendo provisional.

## Inicio OBLIGATORIO de cada sesión
1. Leer `docs/08_ESTADO_DEL_PROYECTO.md`, `docs/00_DECISIONES_Y_RIESGOS.md` y el backlog.
2. Leer según la tarea: GDD, modelos, arquitectura, matriz de requisitos, pruebas.
3. Identificar fase/tarea activa, artefactos afectados, riesgos, evidencia requerida y siguiente gate.
4. Presentar un plan corto de la **tarea actual** y ejecutarlo. No modificar componentes fuera de alcance.
5. Al terminar, actualizar estado, backlog, decisiones, evidencias y registro de IA; dejar un relevo claro.

## Límites académicos
- El PDF oficial prima sobre suposiciones. Aunque el enunciado general permite varios formatos, **la Liga 4 especifica un sistema híbrido (juego de mesa + electrónica) donde variables reales afectan el juego**; este es el alcance adoptado por el equipo el 2026-10-23.
- El alcance operativo posterior, dirigido por el usuario el 2026-12-03, es software-only y se aparta del criterio específico de Liga 4. Reabrir G-ACA-01 como desajuste académico NO resuelto. La instrucción del usuario no es autorización del profesor; conservar ADR-010 y la historia sin reescribirlas.
- Es obligatorio modelar como mínimo **un fenómeno de termodinámica** y **uno de mecánica de fluidos**, con ecuaciones, unidades SI, hipótesis, entradas/salidas, límites y un procedimiento de validación; deben cambiar el resultado del juego. Por decisión ADR-013, la validación científica independiente y la aceptación integrada se ejecutan al completar el MVP y antes de la entrega final. Hasta entonces, los modelos son candidatos de desarrollo, no resultados validados.
- Integrar de forma funcional ingeniería electrónica o eléctrica y una tercera ingeniería: **ambiental**. No sustituir integración por preguntas tipo trivia.
- Máximo **3 integrantes**; la sustentación pide evidencias, comparaciones, condiciones límite, código, manual, documentación de IA, pitch y póster.

## Invariantes de diseño
- Para el producto operativo actual, la partida es offline y cooperativa en un único dispositivo; DOM es la presentación autoritativa y Phaser aporta una vista sin estado de partida. No diseñar multijugador, backend ni conexión física en el flujo principal; se permite servir la app por HTTP loopback.
- Las decisiones digitales de hidro y batería, consecuencias visibles, scorecard, recuperación de errores y reinicio componen el flujo de seis rondas. La rebanada se recorrió en navegador y puede describirse como prototipo software-only jugable; no equivale a validación de jugadores, ciencia ni aceptación académica.
- Los valores, modelos y umbrales científicos continúan rotulados provisionales; checks de software no son validación científica, aprobación humana ni aceptación académica.
- ECO-109/Web Serial queda fuera del flujo principal. Hasta el cierre del código asociado, solo se conserva como diagnóstico opcional de software; no convierte el producto en híbrido ni habilita entradas físicas al juego.
- El dominio científico NO importa Phaser, DOM, Canvas ni librerías de UI. Fórmulas implementadas y probadas separadamente.
- En el motor físico usar SI y declarar explícitamente conversiones a kW/kWh; distinguir tiempo real de tiempo simulado.
- Separar física, reglas de juego, generación de eventos, control electrónico y presentación. No hardcodear físicas dentro de componentes de interfaz.
- Sensores y controles físicos atraviesan calibración, chequeos de validez y límites de rango antes de cada entrada al dominio; un sensor de luz no calibrado no se presenta como medidor de irradiancia. Estos controles de entrada no equivalen a la validación científica final del modelo.
- El aplazamiento de validación final no aplaza controles de seguridad, límites de entrada, compilación ni pruebas de regresión necesarias durante desarrollo. No energizar ni exponer hardware a participantes antes de completar sus precondiciones de seguridad; no atribuir validez científica a prototipos.
- Para cualquier trabajo futuro que pretenda satisfacer el alcance híbrido académico, la operación requiere USB de baja tensión, carcasa y cableado fijo; excluye agua real, bombas, calor peligroso y baterías de potencia. Esto no define el producto software-only operativo.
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
