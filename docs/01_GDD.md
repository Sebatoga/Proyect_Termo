# GDD — Game Design Document v0.2

## Dirección de producto vigente — híbrido Liga 4, ADR-015 (2026-12-08)

EcoGrid se dirige como juego cooperativo de mesa con electrónica. Durante seis
rondas, decisiones y variables físicas medidas con rango/estado documentados deben
afectar causalmente los resultados de PV, hidro, batería y cargas; el tablero es la
superficie principal y la consola local offline aporta estado y explicaciones. La
selección de esta dirección por el usuario no es aprobación docente ni evidencia
de implementación.

**Estado real:** la rebanada digital ECO-401–405 se conserva como prototipo de
software. El firmware CDC genérico compila, pero no hay firmware cargado, sensor
de luz conectado/calibrado, controles/LEDs verificados, tablero integrado ni HIL.
El flujo híbrido descrito en este GDD es un objetivo de diseño, no una partida
física que ya pueda operarse. Modelos, valores, reglas de balance y umbrales siguen
provisionales; G-ACA-01 y ECO-002 permanecen abiertos y no consta aprobación del
profesor.

## Premisa
De 2 a 4 personas cooperan alrededor del tablero para sostener una ciudad con
energía solar, una hidroeléctrica de pasada y batería, respetando el caudal
ecológico. Sensores y controles físicos afectan la disponibilidad y las decisiones
de cada ronda. La consola acompaña el juego; no sustituye tablero, componentes o
feedback físico.

## Fantasía de jugador
«Somos el equipo que mantiene viva la ciudad: observamos los recursos reales,
acordamos cómo distribuir hidro y batería y vemos las consecuencias en el tablero».

## Experiencia deseada
- Partidas de seis rondas y 8–12 minutos, sujetas a playtesting.
- Decisiones frecuentes pero inteligibles; no menús llenos de ecuaciones.
- La tensión aumenta por eventos predecibles parcialmente, sin trampas irremediables.
- Resultado verificable: cobertura crítica, cobertura total, cumplimiento ambiental, estado de batería y registro de decisiones; el score ponderado queda fuera del MVP.
- El equipo puede perder y mejorar al repetir una configuración documentada.

## Flujo de ronda
Revelar carta y demanda → comprobar estado físico de sensores/controles → leer
tablero, caudal y reserva → acordar prioridad, consigna hidro y modo de batería →
confirmar con el control físico → validar entradas y calibración → resolver los
modelos provisionales → mover fichas y presentar feedback/causas en tablero y
consola → recuperar de forma segura ante error o desconexión.

## Criterios de diseño híbrido objetivo
1. Partida cooperativa de mesa para 2–4 personas, seis rondas, objetivo 8–12 minutos (duración pendiente de playtest).
2. Tablero/fichas representan PV, río, hidro, reserva/batería y cargas; cada movimiento y decisión debe corresponder a una regla o estado observable.
3. Variables físicas reales pasan por rango, validez y calibración antes de alterar el dominio: proxy de luz de gameplay, temperatura, controles hidro/batería/prioridad y confirmación.
4. Cambios físicos alteran causalmente la resolución de la ronda: generación térmica PV, caudal ecológico e hidro, despacho/batería y servicio de cargas.
5. Datos inválidos/desconectados pausan la resolución; no se inventan valores ni se reutilizan lecturas anteriores.
6. La consola local/offline secundaria muestra conexión, validez, causas y resultados; el montaje requiere USB de baja tensión, cableado fijo y carcasa.
7. Eólica, agua real, bombas, calor peligroso, batería de potencia, campaña, mapa isométrico, móvil y backend quedan fuera del MVP.
8. Los criterios de aceptación de `docs/05_CRITERIOS_ACEPTACION.md` se cierran solo con evidencia física, HIL, playtest y aprobación que corresponda; G-ACA-01 y ECO-002 permanecen abiertos.

## Prototipo digital de software — corte histórico ECO-401–405 / ADR-014

El flujo local de seis rondas, decisiones digitales, scorecard, recuperación y
reinicio se observó completo en navegador. Es un prototipo jugable de software y
una base de regresión reutilizable, no el producto híbrido ni evidencia de
sensores, mesa integrada, calibración, HIL, aceptación humana o aprobación
académica. Su evidencia está en
`evidencias/ECO-401/software-game-2026-12-03.md`; el plan de 60 horas de
`docs/21_PLAN_SOFTWARE_ONLY_48_72H.md` es histórico, no una estimación del MVP
híbrido.

## Acciones y consecuencias del objetivo híbrido (provisional, aún no integrado)
La tabla describe causalidad que debe implementarse y verificarse en banco/HIL;
no es evidencia de que el hardware actual produzca esos efectos.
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

## Tablero, controles y consola del objetivo híbrido
El tablero representa río, central de pasada, PV, batería/bus y cargas críticas/no
críticas; cartas/fichas registran rondas y estados. Controles y LEDs se fijarán en
un montaje protegido. Esta es la estructura objetivo, no una descripción de
hardware ya probado: la identidad de la portadora y el cableado no se han cotejado,
la LDR no está conectada y el firmware CDC solo tiene build genérico.

## Dirección artística
Optimismo eco-futurista sin propaganda; cyan/azules para energía, verde para conservación, ámbar para atención y rojo para fallo. Tablero, símbolos, fichas, controles, LEDs y consola deben diferenciar PV, río, hidro, batería/bus y cargas mediante forma, texto y color redundantes.

## Seguridad del objetivo híbrido
Usar USB de baja tensión, carcasa, cableado fijo y montaje protegido; excluir agua
real, bombas, calor peligroso y baterías de potencia. Inspeccionar desenergizado,
verificar niveles y límites antes de energizar y repetir inspección antes de
exponerlo a participantes. Estos gates están pendientes; el montaje no se considera
seguro por el mero hecho de enumerar USB.

## Accesibilidad y playtesting
Texto en español, unidades visibles, jerarquía clara y controles físicos/digitales
identificables; estado y feedback redundantes al color. El recorrido de teclado
Playwright del prototipo digital está registrado, pero el playtest con participantes
no se ha realizado. ECO-202 medirá si comprenden el propósito y la primera acción en
menos de 90 segundos; revisión asistiva y legibilidad a distancia siguen pendientes.

## Evitar
- Trivias, preguntas de opción múltiple como mecánica principal.
- Variables físicas convertidas en puntos sin ecuaciones.
- «Subir potencia de paneles» mágicamente a voluntad del jugador.
- Generalizaciones del tipo «toda extracción de agua causa daño permanente»: enseñar límites y compromisos con contexto.
