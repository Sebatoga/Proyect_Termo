# Integración interdisciplinaria (requisito R05, Regla I)

**Fuente:** documento oficial del proyecto, Regla I: «Cada equipo deberá explicar qué aporta cada
área, cómo se relacionan sus variables y qué parte del funcionamiento no sería posible sin dicha
integración». EcoGrid integra cuatro áreas: termodinámica, mecánica de fluidos, ingeniería
eléctrica y electrónica, e ingeniería ambiental como tercera disciplina.

Los valores de los modelos son provisionales y no han pasado una revisión científica humana
independiente ([02_MODELOS_FISICOS.md](02_MODELOS_FISICOS.md)).

## Qué aporta cada área

| Área | Qué aporta al juego | Variables propias | Dónde está |
|---|---|---|---|
| **Termodinámica** | La planta solar. Un balance de energía de la celda calcula su temperatura ronda a ronda: absorbe calor del sol, lo pierde por convección con el aire y entrega parte como electricidad. Cuanto más caliente está la celda, menos potencia entrega | irradiancia G (W/m²), temperatura del aire (°C), temperatura de celda (°C), potencia solar (kW) | `src/simulation/pv.ts` |
| **Mecánica de fluidos** | La hidroeléctrica de pasada. Por continuidad, el caudal del río se reparte entre la turbina y el bypass. La potencia sale de ρ·g·Q·H con pérdidas que crecen con Q² | caudal del río, de turbina y de bypass (m³/s), altura neta (m), potencia hidro (kW) | `src/simulation/hydro.ts` |
| **Ingeniería eléctrica y electrónica** | El módulo físico y la red. El ESP32-C6 lee una LDR, un DS18B20, un potenciómetro y tres botones, y los envía por USB con un protocolo validado. La consola reparte la energía entre fuentes, batería y cargas cumpliendo el balance de potencia en cada instante. Cuatro LED muestran el estado de la red en el tablero | lectura de luz, temperatura medida, consigna de caudal, modo de batería, prioridad de cargas; energía de la batería (kWh), carga servida (kW) | `firmware/esp32-c6/`, `src/infrastructure/`, `src/simulation/batteryDispatch.ts` |
| **Ingeniería ambiental** | El límite que protege el río. La turbina nunca puede tomar el caudal ecológico mínimo (1 m³/s) y, si el río trae menos, no se deriva agua. Usar poco caudal (1,5 m³/s o menos) da felicidad a la ciudad, que paga las investigaciones | caudal ecológico mínimo (m³/s), cumplimiento ambiental, felicidad de la ciudad | `src/simulation/hydro.ts`, `src/application/city/cityModel.ts` (`roundHappiness`) |

## Cómo se relacionan sus variables

Cada flecha es una relación de causa a efecto que ocurre en una ronda:

| Del tablero (electrónica) | Pasa por | Llega a | Efecto en el juego |
|---|---|---|---|
| Luz sobre la LDR | banda de irradiancia: 300 o 1000 W/m² (electrónica → termodinámica) | potencia solar | más o menos energía para la ciudad |
| Temperatura del DS18B20 | temperatura del aire → balance térmico → temperatura de celda (termodinámica) | potencia solar | el calor baja el rendimiento solar |
| Giro del potenciómetro | consigna de caudal (electrónica → fluidos) → caudal de turbina, limitado por el caudal ecológico (ambiental) | potencia hidro y bypass | más caudal da más energía pero deja menos agua al río |
| Botón de batería y botón de prioridad | despacho de la red eléctrica | energía de la batería y carga servida | se guarda excedente o se cubre un déficit; se recorta carga no crítica |
| Resultado de la ronda | carga crítica servida, caudal usado | LED del tablero, monedas y felicidad | el tablero avisa una crisis; la ciudad crece o investiga |

La cadena completa: el jugador mueve un control físico → el módulo mide → la física calcula la
energía → la red la reparte → el resultado vuelve al tablero (LED) y a la ciudad. La prueba con el
tablero real del 2026-12-09 observó estas relaciones: la luz cambió la solar de 20 a 5,9 kW, el
potenciómetro cambió la hidro y el caudal ecológico limitó la turbina en los ríos bajos
([ECO109-28](../evidencias/ECO-109/ECO109-28-hil-seis-rondas-2026-12-09.md), comparación con el
cálculo independiente en [24_EVIDENCIAS_SUSTENTACION.md](24_EVIDENCIAS_SUSTENTACION.md)).

## Qué no funcionaría sin cada área

| Sin… | Qué se pierde |
|---|---|
| Termodinámica | La luz y la temperatura reales no tendrían consecuencia física. El calor no reduciría la potencia solar y el juego no mostraría por qué un panel caliente rinde menos. |
| Mecánica de fluidos | El potenciómetro no tendría significado. No habría relación entre caudal, altura y potencia, ni reparto del río entre turbina y bypass. |
| Electrónica | No habría juego híbrido: ninguna variable real del mundo físico entraría a la partida, que es la condición de la Liga 4. Tampoco habría balance de la red ni batería que gestionar, ni LED que avisen en el tablero. |
| Ingeniería ambiental | La mejor estrategia sería secar el río: pedir todo el caudal siempre. El límite ecológico y la felicidad por cuidar el río crean el dilema central del juego, energía para la ciudad frente a agua para el ecosistema. |

## Límites de la integración

- El caudal del río, la altura y la demanda son ficticios para la demostración; no corresponden a
  una cuenca real.
- El caudal ecológico es un mínimo simplificado: no simula hábitat, temperatura del río ni calidad
  del agua.
- La luz entra por dos bandas (300 y 1000 W/m²), no como medida continua de irradiancia.
- No se modelan entropía ni ciclos de potencia; la Liga 4 no los exige.
