# ECO-112 — Ciudad en vivo: construir, monedas, mejoras, daños y crisis

- **Estado:** EN CURSO (2026-12-09). Entrada: respuestas del usuario del 2026-12-09.
- **Alcance:** cambia el objetivo de «sobrevivir seis rondas» a «hacer crecer la ciudad mientras
  se gestiona la energía». Valores y modelos siguen **provisionales** (gameplay, no ciencia).
- **Fuera de alcance:** persistencia entre recargas (guard de `localStorage` intacto), validación
  científica, hardware nuevo.

## Reglas pedidas por el usuario

1. Seis rondas de **120 s** de decisión cada una (tiempo real; el modelo físico sigue con intervalo fijo).
2. La ciudad tiene **viviendas, comercio e industria**. Construir cuesta **energía excedente**.
3. Cada edificio **sube la demanda de forma permanente** (más comercio o industria, más consumo).
4. Comercio e industria generan **monedas**, limitadas por la **población** que aportan las viviendas
   (sin viviendas no hay gente para trabajar).
5. Las monedas mejoran la **fotovoltaica, la hidroeléctrica y la batería** y pagan **reparaciones**.
6. **Daño de la hidro, aleatorio con semilla**: depende de la carga sostenida. Al máximo del
   potenciómetro (200 % de la carga nominal): 80 % de daño tras 6 s; a la mitad (100 %): ~5 %.
   Una hidro dañada **no genera** hasta pagar la reparación, aunque cambie la ronda.
7. **Dos de las seis rondas** traen una crisis de ciudad con más demanda.
8. Si una ronda **no cumple el objetivo energético**, la gente se va; a la **segunda ronda fallida
   seguida** se pierde la partida.

## Decisiones de diseño (provisionales, mías, a revisar)

- **Aleatoriedad reproducible:** PRNG con semilla por partida (`mulberry32` sobre un hash de
  semilla, ronda y canal). Es una función pura: proyectar o reproducir una ronda no consume
  azar. La consola elige la semilla al iniciar o reiniciar la partida.
- **Carga de la hidro** = consigna pedida / 1,5 m³/s (nominal). Riesgo por ronda según la carga
  sostenida ≥ 6 s: 0 con carga ≤ 0,5; lineal hasta 5 % con carga 1; lineal hasta 80 % con carga 2.
  Se sortea **una vez por ronda**.
- **Energía excedente** = energía generada que sobra tras la demanda de la ronda (kWh), acumulada en
  un «fondo de excedente». Construir gasta del fondo.
- **Objetivo energético por ronda:** cobertura crítica ≥ 80 % y total ≥ 70 % de la demanda
  efectiva (mismos umbrales provisionales de la misión; lo recortado por prioridad cuenta como no atendido).
- **Ronda fallida:** la población baja un 25 %; si es la segunda seguida, derrota. Una ronda cumplida
  reinicia la racha y la población crece hacia la capacidad de las viviendas.
- **Crisis:** dos rondas elegidas por semilla entre la 2 y la 6; demanda total ×1,35 esa ronda.
- **Fin:** victoria al terminar la ronda 6 sin derrota; derrota inmediata tras dos fallos seguidos.

## Parámetros iniciales (provisionales)

| Concepto | Valor |
|---|---|
| Ciudad inicial | 2 viviendas, 1 comercio, 1 industria; 20 habitantes; 0 monedas |
| Costo de construir (kWh de excedente) | vivienda 0,3 · comercio 0,5 · industria 0,8 |
| Demanda permanente por edificio | vivienda +3 kW crítica · comercio +5 kW no crítica · industria +8 kW no crítica |
| Capacidad de vivienda / empleos | 10 habitantes por vivienda · comercio 6 empleos · industria 8 empleos |
| Monedas por ronda a plantilla completa | comercio 3 · industria 5 (× min(1, población / empleos)) |
| Mejoras (monedas) | fotovoltaica +25 % de área (5, 3 niveles) · hidro +5 pt de eficiencia (6, 3 niveles) · batería +0,5 kWh (4, 3 niveles) |
| Reparar la hidro | 6 monedas |

## Fases

A dominio puro con tests · B integración en sesión, bridge y reloj · C interfaz (skyline, construir,
monedas, mejoras, reparar) · D docs, evidencia y commits.
