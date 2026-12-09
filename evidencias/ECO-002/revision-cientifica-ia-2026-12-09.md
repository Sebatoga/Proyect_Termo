# Revisión científica asistida por IA de los modelos de EcoGrid (2026-12-09)

**Alcance:** modelos físicos implementados en `src/simulation/` (fotovoltaica con balance
térmico, hidroeléctrica de pasada, batería y bus) y su uso en la partida
(`createPhysicalRoundSession`, escenario `src/console/physicalScenario.ts`), contra el contrato
`docs/02_MODELOS_FISICOS.md` y la bibliografía del proyecto.

**Quién y cómo:** la realizó Claude Code (Claude Opus 5.5) por pedido del usuario. Es una
revisión técnica por lectura de código y verificación computacional independiente. **No es**
una revisión de un experto humano independiente ni una validación experimental: no hay
mediciones de una instalación real. La revisión docente queda a cargo del equipo.

**Evidencia ejecutable:** `tests/scientificReview.test.ts` (8 pruebas) recalcula la física a
mano en lugar de reutilizar las fórmulas del código. Se suma a las pruebas existentes de
vectores de referencia (`tests/generationModels.test.ts`, `tests/batteryDispatch.test.ts`).

## Veredicto

Los modelos son **dimensionalmente consistentes, conservan la energía y respetan el caudal
ecológico**, verificado computacionalmente. Son una simplificación educativa válida bajo las
hipótesis declaradas. Las debilidades principales son de **plausibilidad de parámetros** (C-rate
de la batería, coeficiente de convección) y de **escala temporal** (60 s simulados por ronda),
que hace que el efecto térmico sobre el resultado sea real pero pequeño.

## Lo verificado y correcto

| Aspecto | Comprobación | Resultado |
|---|---|---|
| Unidades SI y conversiones | kW → kWh con Δt_h = Δt_s/3600; K·Q² con K en s²/m⁵ da metros; ηρgQH da W | Consistente |
| 1.ª ley en el bus | 4000 despachos aleatorios con semilla, todos los modos y estados de carga: P_gen + P_d = P_serv + P_c + P_vert | Error < 1e-9 |
| Balance de la batería | Mismos casos: (P_c − P_d)·Δt = ΔE + pérdidas; 0 ≤ E ≤ E_max; nunca carga y descarga a la vez; pérdidas ≥ 0 | Cumple |
| Prioridad de cargas | Si se sirve carga no crítica, la crítica está completa | Cumple |
| Auditoría de partida completa | Normal y Difícil, seis rondas: entradas = salidas y ΔE de batería = carga neta − pérdidas | Error < 1e-9 |
| Continuidad hidráulica | Malla de ríos 0–8 m³/s y consignas 0–5 m³/s: Q_t + Q_bypass = Q_río; Q_bypass ≥ min(Q_río, Q_eco) | Cumple |
| Potencia hidro | P = ηρgQ(H_b − KQ²) recalculada a mano: 32,67 kW a 1,5 m³/s y 49,44 kW a 3 m³/s | Coincide |
| Potencia FV | Coeficiente lineal de temperatura (forma estándar, Duffie & Beckman): 20 kW a 25 °C; 18,4 kW con celda a 45 °C | Coincide |
| Consistencia térmica | P_elec < αAG siempre; el código rechaza lo contrario | Cumple |
| Puntaje | Coberturas como cociente de sumas de energía, no promedio de porcentajes | Correcto |

## Hallazgos

### Importantes (conviene explicarlos ante el jurado)

**H1. C-rate de la batería poco realista.** 30 kW sobre 1 kWh equivale a 30 C (vaciarla en
2 minutos). Las baterías de ion-litio operan típicamente entre 0,5 y 2 C. La eficiencia de ida
y vuelta 0,9 × 0,8 = 72 % es más propia de plomo-ácido que de ion-litio (85–95 %).
*Lectura:* es un escalado de juego para rondas de 60 s; debe presentarse así, no como una
batería real.

**H2. Coeficiente de convección bajo.** Con h = 10 W/(m²·K) sobre una sola cara, el estado
estacionario de la celda a 1000 W/m² y aire a 25 °C es ≈ 101 °C; un módulo real ronda
45 °C en condiciones NOCT (800 W/m², 20 °C, viento 1 m/s). Un h efectivo de 25 W/(m²·K)
(ambas caras, convección + radiación linealizada) daría ≈ 54 °C.
*Por qué el juego no lo muestra:* la constante de tiempo térmica es τ = C/(hA) = 1000 s,
mucho mayor que los 360 s simulados de toda la partida; la celda solo llega de 25 a 43 °C.

**H3. Escala temporal corta: el efecto térmico es real pero pequeño.** Cada ronda representa
60 s de operación. En una partida típica la potencia solar baja de 20,0 a 19,0 kW por
calentamiento (≈ 5 %); en la ronda «Temperatura elevada» la FV queda en 19,66 kW (−1,7 %
frente a la ronda 1, sumando el calor del aire y el calentamiento acumulado de la celda). La termodinámica
sí cambia el resultado, pero su peso es menor que el de la hidráulica y la batería. Para
reforzarlo habría que aumentar Δt o el acoplamiento térmico, lo que exige re-balancear.

### Menores

**H4. Error del paso explícito (Euler).** Frente a la solución exacta de la ecuación lineal
C·dT/dt = a − b·T, el error acumulado tras seis rondas es 0,52 K (≈ 2,4 % del calentamiento;
< 0,3 % en potencia). Aceptable; el código además rechaza pasos con dt·A·máx(h, |Gηβ − h|)/C > 0,1.

**H5. Pérdida de carga alta.** Con K = 0,1 s²/m⁵, a 3 m³/s se pierden 0,9 m de 3 m de salto
(30 %); en diseño se busca 5–10 %. Sirve como penalización didáctica del caudal alto.

**H6. Avería de la turbina: regla de juego, no modelo físico.** Se nombra «nominal»
1,5 m³/s y «máximo» 3 m³/s; la probabilidad (5 % al 100 %, 80 % al 200 %) es una abstracción
de sobrecarga, no un modelo de cavitación o fatiga.

**H7. Excedente como recurso de construcción.** Reutilizar la energía vertida como «moneda»
es una abstracción de juego; no viola la conservación porque solo usa energía no atendida ni
almacenada.

**H8. Acoplamiento de sensores grueso.** La fotorresistencia elige solo dos irradiancias
(300 o 1000 W/m²) y no está calibrada como piranómetro; la temperatura del aire influye solo
a través de la FV (ver H3).

**H9. Documentación desactualizada.** El vector de referencia hidro de `docs/02` usa
H = 20 m; el juego usa 3 m (ajuste de balance documentado en la consola). Conviene anotar
ambos para evitar confusión.

**Corregido hoy:** la mejora fotovoltaica aumentaba el área sin la masa térmica y volvía
inestable el paso de temperatura (commit `b2b5ced`); ahora la capacidad térmica escala con el área.

## Recomendaciones

1. Antes de la feria (sin cambiar el póster): preparar respuestas sobre H1–H3 explicando que son
   escalados de juego y cuantificando el efecto térmico (≈ 5 % de FV).
2. Después de la feria: usar h ≈ 25 W/(m²·K), batería con C-rate ≤ 2 C y Δt mayor, y
   re-balancear con el arnés `tests/cityBalanceHarness.ts`.
3. Validación experimental pendiente: calibrar la fotorresistencia contra un luxómetro o
   piranómetro y contrastar la temperatura de un panel real.

## Referencias

- Y. A. Çengel y M. A. Boles, *Thermodynamics: An Engineering Approach*, 9.ª ed., McGraw-Hill, 2019.
- Y. A. Çengel y J. M. Cimbala, *Fluid Mechanics: Fundamentals and Applications*, 4.ª ed., McGraw-Hill, 2018.
- J. A. Duffie y W. A. Beckman, *Solar Engineering of Thermal Processes*, 4.ª ed., Wiley, 2013.
