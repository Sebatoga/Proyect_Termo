# GDD — Game Design Document v0.2

## Pivote operativo vigente — 2026-12-03
El producto actual se redefine por instrucción del usuario como juego cooperativo
digital, local y offline, para un dispositivo y seis rondas fijas. Cada ronda ofrece
decisiones digitales de hidro y batería, consecuencias visibles, scorecard,
recuperación de errores y reinicio. DOM es la fuente autoritativa de interacción y
estado visible; Phaser aporta una vista complementaria sin reglas ni estado propio.
La partida completa, el error recuperable, scorecard, reset y replay se observaron
en navegador (ECO-401–405), por lo que existe un prototipo software-only jugable.
Esto no acredita comprensión o aceptación de jugadores. Valores, modelos, reglas de
balance y umbrales continúan provisionales.

Este pivote **no cumple** el requisito específico de Liga 4 de juego de mesa más
electrónica donde variables reales afecten la partida. No consta aprobación del
profesor. ADR-010 y las decisiones históricas se mantienen como registro, no como
descripción del producto operativo actual.

## Premisa
De 2 a 4 personas cooperan en un único dispositivo para mantener una ciudad alimentada por renovables durante seis rondas. Las decisiones digitales de hidro y batería cambian el resultado provisional; la interfaz explica sus consecuencias.

## Fantasía de jugador
«Somos el equipo que mantiene viva la ciudad: acordamos cómo distribuir hidro y batería cuando cambian las condiciones de cada ronda».

## Experiencia deseada
- Partidas de seis rondas y 8–12 minutos, sujetas a playtesting.
- Decisiones frecuentes pero inteligibles; no menús llenos de ecuaciones.
- La tensión aumenta por eventos predecibles parcialmente, sin trampas irremediables.
- Resultado verificable: cobertura crítica, cobertura total, cumplimiento ambiental, estado de batería y registro de decisiones; el score ponderado queda fuera del MVP.
- El equipo puede perder y mejorar al repetir una configuración documentada.

## Flujo de ronda
Revelar demanda/evento → revisar condiciones digitales de la ronda → acordar decisiones de hidro y batería → confirmar → validar entradas digitales → resolver modelos provisionales → mostrar consecuencias y scorecard → permitir recuperación de error cuando aplique.

## Alcance operativo software-only
1. Una partida local offline cooperativa en un único dispositivo, con seis rondas fijas.
2. Decisiones digitales de hidro y batería y consecuencias visibles por ronda.
3. Scorecard final explicable, errores recuperables y reinicio de partida.
4. DOM autoritativo; Phaser aporta una vista sin reglas ni estado de partida. La app se sirve por HTTP loopback, sin backend ni red externa.
5. El flujo completo se observó en navegador (ECO-401–405): es un prototipo jugable software-only, sin validación humana/científica ni aceptación académica.

Este alcance operativo no sustituye el requisito académico de Liga 4. El requisito
de mesa + electrónica con variables reales permanece **NO SATISFECHO**; no hay
aprobación docente registrada. Los criterios de aceptación software se complementan
con `docs/05_CRITERIOS_ACEPTACION.md` y el plan `docs/21_PLAN_SOFTWARE_ONLY_48_72H.md`.

## Referencia de alcance híbrido histórico (no flujo actual)
1. Tablero físico de ciudad, río, PV, batería/bus y cargas críticas/no críticas; cartas o marcadores de ronda y fichas de energía/estado.
2. Electrónica mínima integrada: microcontrolador compatible, sensor de luz, sensor de temperatura, potenciómetro o slider hidro, selector de batería, botón confirmar y LEDs.
3. Batería con SOC y límite de potencia, electricidad demandada y cargas críticas.
4. Proxy de luz calibrado para gameplay y temperatura ambiente medida; estados inválido y desconectado visibles.
5. Consigna hidro física, modo batería y prioridad de cargas; el tablero y los controles alteran la resolución de cada ronda.
6. Consola local offline secundaria con variables, unidades, alertas y explicación causal breve.
7. Se excluyen del MVP: eólica, mapa isométrico, campaña, móvil, audio, backend y score ponderado.

## Acciones y consecuencias del diseño híbrido histórico (no flujo actual)
| Acción | Beneficio | Costo/riesgo | Ingeniería implicada |
|---|---|---|---|
| Abrir compuerta de turbina | ↑ generación hidro | ↓ caudal bypass; límite ecológico | hidráulica/ambiental/control |
| Reducir carga no crítica | prioriza hospital/servicios | satisfacción ciudadana menor | electrónica/operación |
| Descargar batería | cubre déficit inmediato | baja SOC y energía restante | electrónica/energía |
| Cargar batería | reserva ante evento | deja de servir carga presente o usa excedente; pérdidas | electrónica/termo |
| Cambiar luz o temperatura medida | modifica la condición PV de la ronda | exige calibración y puede resultar inválida | termo/electrónica |

## Objetivos, derrota y puntuación
- **Meta:** terminar todas las rondas abasteciendo suficientemente las cargas críticas y el conjunto de la demanda, sin incumplimiento ambiental atribuible al equipo.
- **Dimensiones visibles:** cobertura crítica, cobertura total y cumplimiento ambiental; no se combinan en un score ponderado.
- **Decisión adoptada:** ADR-011 fija esta estructura multidimensional sin pesos; no fija valores oficiales ni acredita balance.
- **Victoria:** todas las rondas esperadas están resueltas, ambas coberturas agregadas alcanzan los umbrales impresos por la misión y el estado ambiental es verificable y conforme.
- **Derrota:** un ledger completo y puntuable incumple al menos una dimensión. Apagar una demanda positiva o servir únicamente las cargas críticas no permite ganar si falla la cobertura total.
- **Incompleta:** datos inválidos, evidencia ambiental no verificable o rondas faltantes/sin resolver impiden puntuar; no cuentan como derrota jugable.
- Los umbrales se inyectan por misión y son **provisionales** hasta playtesting reproducible; no existen umbrales oficiales todavía.
- La indisponibilidad natural verificable no se atribuye al equipo ni se penaliza como incumplimiento. Esta semántica ambiental es provisional y no sustituye la revisión de ECO-002.
- Motivos y métricas son visibles; jamás penalizar por una entrada natural o sensor inválido sin explicar.

## Referencia híbrida histórica: tablero, controles y consola
Este diseño describe el alcance híbrido anterior y no forma parte del producto
operativo software-only: el tablero representaba río, central de pasada, PV,
batería/bus y cargas; los controles y LEDs iban fijados al montaje físico. En el
prototipo actual, la interfaz DOM presenta la partida y no se requiere tablero,
controles físicos ni LEDs.

## Dirección artística
Optimismo eco-futurista sin propaganda; cyan/azules para energía, verde para conservación, ámbar para atención y rojo para fallo. La interfaz digital debe diferenciar PV, río, hidro, batería/bus y cargas mediante forma, texto y color redundantes.

## Seguridad de un futuro prototipo híbrido
Estas restricciones aplicarían si se retoma el alcance físico para satisfacer Liga 4;
no son requisitos del MVP software-only. Usar USB de baja tensión, carcasa, cableado
fijo y montaje protegido; excluir agua real, bombas, calor peligroso y baterías de
potencia.

## Accesibilidad y playtesting
Interfaz en español, unidades visibles, jerarquía de texto clara, controles digitales
identificables, contraste y símbolos redundantes además del color. El playtest con
participantes no técnicos sigue pendiente; se evaluará si comprenden el propósito y
la primera acción en menos de 90 segundos.

## Evitar
- Trivias, preguntas de opción múltiple como mecánica principal.
- Variables físicas convertidas en puntos sin ecuaciones.
- «Subir potencia de paneles» mágicamente a voluntad del jugador.
- Generalizaciones del tipo «toda extracción de agua causa daño permanente»: enseñar límites y compromisos con contexto.
