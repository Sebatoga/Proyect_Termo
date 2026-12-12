# Evidencias para la sustentación final (requisito R10)

**Fuente:** documento oficial del proyecto, Entregable 2, «Evidencias obligatorias para la
sustentación final». Este documento reúne tres evidencias que faltaban: la comparación entre
resultados esperados y obtenidos, las instrucciones de operación y seguridad del stand, y los
aportes individuales. El modelo implementado, el registro de decisiones y el código ya están en
[02_MODELOS_FISICOS.md](02_MODELOS_FISICOS.md), [00_DECISIONES_Y_RIESGOS.md](00_DECISIONES_Y_RIESGOS.md)
y el propio repositorio.

Todos los parámetros son provisionales y ficticios para la demostración; no son mediciones de una
instalación real ni han pasado una revisión científica humana independiente.

## 1. Resultados esperados frente a obtenidos

### Cómo se obtuvo cada columna

- **Obtenido:** valores que mostró el juego en la partida de seis rondas con el tablero real del
  2026-12-09 ([ECO109-28](../evidencias/ECO-109/ECO109-28-hil-seis-rondas-2026-12-09.md)).
- **Esperado:** recalculado a mano con las ecuaciones del modelo, sin usar el código del juego,
  por [`tools/expected-vs-obtained/expected-vs-obtained.mjs`](../tools/expected-vs-obtained/expected-vs-obtained.mjs).
  La prueba `tests/expectedVsObtained.test.ts` comprueba las tolerancias de esta tabla.
- **Parámetros del día:** los de `src/console/physicalScenario.ts` en el commit `4b40dab`: caída
  bruta 20 m, pérdida 0,1 s²/m⁵, eficiencia de turbina 0,8, caudal ecológico 1 m³/s, panel de
  100 m² con eficiencia 0,2 y β = 0,004 1/K, batería de 10 kWh con 2 kWh iniciales. Aire medido
  por el DS18B20: 20,88–20,94 °C. Después la partida se rebalanceó (ECO-112), así que los valores
  actuales del juego son distintos.

Ecuaciones aplicadas (ver [02_MODELOS_FISICOS.md](02_MODELOS_FISICOS.md)):

- caudal de turbina = mín(consigna, 3 m³/s, caudal del río − caudal ecológico);
- altura neta = 20 m − 0,1 × caudal², potencia hidro = 0,8 × 1000 × 9,81 × caudal × altura neta;
- potencia solar = 100 m² × irradiancia × 0,2 × (1 − 0,004 × (temperatura de celda − 25 °C));
- temperatura de celda siguiente = actual + 60 s × (calor absorbido − convección − potencia
  eléctrica) / 10⁶ J/K, partiendo de 25 °C.

### Tabla por ronda

| Ronda | Condición | Caudal turbina esperado / obtenido (m³/s) | Caudal ecológico respetado | Hidro esperada / obtenida (kW) | Error hidro | Celda al inicio (°C) | Solar esperada / obtenida (kW) | Error solar |
|---|---|---|---|---|---|---|---|---|
| 1 | Normal: condición base, luz plena | 2,80 / 2,8 | sí, 1,2 m³/s | 422,26 / 421,66 | −0,14 % | 25,00 | 20,00 / 20 | 0,00 % |
| 2 | Normal: luz reducida por la LDR | 2,90 / 2,9 | sí, 1,1 m³/s | 436,04 / 436,12 | +0,02 % | 28,95 | 5,91 / 5,91 | +0,08 % |
| 3 | **Límite:** río bajo, la consigna pide más de lo disponible | 0,50 / 0,5 | sí, 1,0 m³/s (límite activo) | 78,38 / 78,38 | 0,00 % | 29,74 | 5,89 / 5,89 | +0,06 % |
| 4 | Normal: pico de demanda | 1,56 / 1,56 | sí, 2,44 m³/s | 241,88 / 242,59 | +0,29 % | 30,47 | 5,87 / 5,87 | +0,02 % |
| 5 | Normal: luz reducida | 1,56 / 1,56 | sí, 2,44 m³/s | 241,88 / 242,18 | +0,12 % | 31,17 | 5,85 / 5,85 | −0,03 % |
| 6 | **Límite:** río bajo, calor y luz reducida a la vez | 0,50 / 0,5 | sí, 1,0 m³/s (límite activo) | 78,38 / 78,38 | 0,00 % | 31,82 | 5,84 / 5,84 | +0,06 % |

Otros valores comparados:

| Magnitud | Esperado | Obtenido |
|---|---|---|
| Temperatura de celda al terminar la ronda 6 | 32,44 °C | 32,44 °C |
| Carga de la batería tras cargar 24,22 kW durante 60 s con eficiencia 0,9 | 23,63 % | 23,63 % |
| Servicio de la carga crítica | 100 % en las seis rondas | 100 % en las seis rondas |

### Lectura de los errores

- **Solar y batería:** coinciden con error menor a 0,1 %. El calentamiento de la celda (25 →
  32,4 °C) reduce la potencia solar de forma visible ronda a ronda.
- **Hidro:** error máximo de 0,3 %. La causa es el registro, no el modelo: el caudal se anotó con
  dos decimales, y cerca de 1,5 m³/s cada 0,005 m³/s cambian la potencia en unos 0,8 kW. Prueba de
  ello: las rondas 4 y 5 muestran el mismo caudal redondeado (1,56) pero potencias distintas
  (242,59 y 242,18 kW).
- **Caudal ecológico:** en las rondas 3 y 6 la consigna pedía más agua de la disponible y la
  turbina quedó limitada a 0,5 m³/s, dejando exactamente 1 m³/s en el río.

### Pruebas de entradas en condiciones normales y límite

Registro serie de la misma sesión (fase A de ECO109-28):

| Prueba | Condición | Esperado | Obtenido |
|---|---|---|---|
| Luz ambiente | normal | lectura válida, banda de luz reducida (300 W/m²) | 0,13–0,146, válida |
| Linterna sobre la LDR | límite alto | banda de luz plena (1000 W/m²) | 0,745–0,782, válida |
| LDR tapada | límite bajo | lectura válida, banda de luz reducida | 0,011–0,020, válida |
| LDR abierta (0 en crudo) | fuera de rango | lectura rechazada | rechazada como inválida |
| Potenciómetro de extremo a extremo | rango completo | recorrido continuo y lineal | 0,003–0,80, lineal (mitad 0,376) |
| Potenciómetro en ADC = 0 | fuera de rango | lectura rechazada | 1 lectura rechazada |
| Sensor de temperatura sujeto con la mano | normal | sube la temperatura | 21,06 → 28,25 °C |
| Sensor de temperatura con falso contacto | fallo | lectura rechazada sin bloquear el juego | rechazada; tras la corrección del 2026-12-09 el juego sigue |
| Tres botones | normal | un cambio por pulsación, sin rebotes | un cambio por pulsación |
| USB desconectado a mitad de partida | fallo | la partida se conserva al reconectar | continuó |

Pendiente: repetir esta comparación en una partida con los parámetros actuales del juego y
registrarla en los casos formales `HW-HIL-01/02`.

## 2. Instrucciones de operación y seguridad del stand

### Seguridad

- El módulo funciona solo con **baja tensión USB** (5 V) desde el computador. No usa agua, bombas,
  fuentes de calor ni batería de potencia.
- Antes de abrir el stand, con el USB desconectado: revisar que la placa esté fijada, que no haya
  partes conductoras accesibles y que ningún cable esté suelto o tensionado.
- Desconectar el USB antes de tocar cualquier conexión. Nunca recablear con el público jugando.
- La linterna para la prueba de luz es de mano y de baja potencia; no apuntarla a los ojos.
- Si algo huele a quemado, se calienta o hace chispa: desconectar el USB y cerrar la partida.
  Un fallo no autoriza a puentear conexiones durante el juego.

### Puesta en marcha

1. Encender el computador, conectar el módulo por USB y comprobar que el LED de conexión enciende
   al conectar la consola.
2. Generar y servir la consola local: `npm run build` y luego `npm run serve:offline`; abrir
   `http://127.0.0.1:4174/` en Chrome o Edge.
3. En la tarjeta «Módulo físico», conectar el puerto del ESP32-C6 y comprobar que las seis entradas
   aparecen como válidas.
4. Elegir la dificultad y explicar la misión: abastecer la ciudad durante seis rondas sin quitarle
   al río su caudal ecológico.

### Durante la partida

| Control | Qué hace |
|---|---|
| Fotorresistencia | luz sobre el panel solar: linterna = sol pleno; tapada o luz interior = luz reducida |
| Sensor de temperatura | temperatura del aire de la ronda; afecta el rendimiento solar |
| Potenciómetro | caudal pedido a la turbina; el caudal ecológico siempre se respeta |
| Botón de batería | rota inactiva → carga → descarga |
| Botón de prioridad | rota solo críticas → equilibrada → confort |
| Botón de confirmar | cierra la ronda antes de tiempo con las lecturas de ese momento |

LED de alerta encendido: carga crítica sin servicio, lectura inválida o batería por debajo de su
reserva. LED de entradas encendido: alguna lectura es inválida y la ronda no se puede confirmar.

### Si el jurado pide repetir una prueba

- **Luz:** tapar la LDR o acercar la linterna y mostrar el cambio de la potencia solar.
- **Caudal:** girar el potenciómetro y mostrar la potencia hidro; en una ronda de río bajo,
  mostrar que la turbina no pasa de 0,5 m³/s aunque se pida más.
- **Temperatura:** sujetar el sensor y mostrar cómo sube la temperatura del aire.

### Si algo falla

Pausar la ronda, identificar la entrada afectada, reconectar y repetir **la misma ronda**. No
reutilizar de memoria un valor anterior. Si no se puede recuperar con seguridad, cerrar la partida
como incompleta y anotarlo. Más detalle en [17_COMO_JUGAR.md](17_COMO_JUGAR.md) y
[18_MANUAL_HARDWARE.md](18_MANUAL_HARDWARE.md).

## 3. Aportes individuales

**PENDIENTE:** completar con los nombres reales del equipo (máximo 3). No se rellenan nombres sin
información.

| Integrante | Rol | Aportes concretos | Partes que puede explicar ante el jurado |
|---|---|---|---|
| PENDIENTE | Modelado termodinámico y de fluidos | PENDIENTE | PENDIENTE |
| PENDIENTE | Programación y electrónica | PENDIENTE | PENDIENTE |
| PENDIENTE | Diseño, narrativa y ambiental | PENDIENTE | PENDIENTE |

El responsable de hardware del equipo operó el banco y la partida con el tablero real del
2026-12-08 y el 2026-12-09 (ECO109-27 y ECO109-28).
