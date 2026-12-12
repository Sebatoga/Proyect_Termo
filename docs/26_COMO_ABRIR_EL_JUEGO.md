# Cómo abrir EcoGrid

**La forma más fácil:** abre <https://sebatoga.github.io/Proyect_Termo/> en Chrome o Edge. No hace falta instalar
nada y el tablero también se puede conectar desde ahí.

Esta guía es para abrir el juego en tu propio equipo, por ejemplo sin internet en la feria.
Hay dos caminos: **Docker** (no hace falta instalar Node.js) o **Node.js**.
Los dos sirven la misma consola en el navegador.

## Requisitos

| Para | Necesitas |
|---|---|
| Ver y jugar la consola | Google Chrome o Microsoft Edge de escritorio |
| Camino A | Docker Desktop (Windows/macOS) o Docker Engine con Compose (Linux) |
| Camino B | Node.js 22.12 o superior (incluye npm) |
| Usar el tablero | ESP32-C6 con el firmware de EcoGrid y un cable USB de datos |

**El tablero solo funciona en Chrome o Edge.** La consola habla con la placa por
Web Serial, que Firefox y Safari no tienen. Además, Web Serial solo se habilita
en `localhost` o HTTPS: abre siempre la consola con las direcciones de esta guía.

## Camino A: Docker

Desde la carpeta raíz del repositorio:

```bash
docker compose up --build -d
```

Abre <http://localhost:8080> en Chrome o Edge.

Para detenerlo:

```bash
docker compose down
```

Si no tienes Compose, el equivalente es:

```bash
docker build -t ecogrid-consola .
docker run --rm -p 127.0.0.1:8080:80 ecogrid-consola
```

El contenedor solo sirve la página. La placa se conecta al navegador del equipo,
no al contenedor, así que no hace falta pasar el USB a Docker.

## Camino B: Node.js

Desde la carpeta raíz del repositorio, la primera vez:

```bash
npm ci
```

Luego elige una opción:

- **Rápida (desarrollo):** `npm run dev` y abre <http://localhost:5173>.
- **Igual a la feria (build estática):** `npm run build`, luego
  `npm run serve:offline` y abre <http://127.0.0.1:4174>. El servidor muestra
  `ECOGRID_LOCAL_READY` cuando está listo. Detalles en el
  [README](../README.md#consola-local-desde-una-build-estática).

Para detener cualquiera de las dos, pulsa `Ctrl+C` en la terminal.

## Conectar el tablero

1. Conecta el ESP32-C6 por USB. Si la placa es nueva, primero carga el firmware
   `firmware/esp32-c6/arduino/ecogrid_c6/ecogrid_c6.ino` con Arduino IDE
   (placa ESP32C6 Dev Module, «USB CDC On Boot» activado). Más detalles en el
   [manual de hardware](18_MANUAL_HARDWARE.md).
2. En la consola, pulsa **«Conectar por USB»** y elige el puerto de la placa.
3. Comprueba que la consola muestra la luz y la temperatura del aire que manda
   el tablero.

Si el tablero se desconecta, la partida se conserva: se puede seguir con
decisiones manuales o volver a conectar.

## Jugar sin tablero

La consola también funciona sola. Las decisiones se toman con los controles en
pantalla. Las reglas y el flujo de cada ronda están en
[Cómo jugar](17_COMO_JUGAR.md).

## Problemas frecuentes

| Problema | Solución |
|---|---|
| No aparece «Conectar por USB» o no pasa nada | Usa Chrome o Edge y abre la consola en `localhost` o `127.0.0.1`, no en la IP del equipo. |
| El puerto de la placa no aparece en la lista | Prueba otro cable USB (algunos solo cargan) y otro puerto. En Linux, agrega tu usuario al grupo `dialout` y vuelve a iniciar sesión. |
| Se elige el puerto pero no conecta | Cierra el monitor serie de Arduino IDE u otra pestaña con la consola: solo un programa puede usar el puerto a la vez. |
| El puerto 8080, 5173 o 4174 está ocupado | En Docker, cambia `8080` en `compose.yaml`. Con el servidor estático, usa `--port 4180` como indica el README. |
| `npm ci` falla | Revisa que tengas Node.js 22.12 o superior con `node --version`. |

## Actualizar la versión publicada

El enlace público se sirve desde la rama `gh-pages`, que solo contiene la build.
Después de cambiar el juego, publícalo de nuevo desde la raíz del repositorio:

```bash
bash tools/publish-gh-pages.sh
```

El script corre las pruebas, construye el juego y reemplaza el contenido de
`gh-pages`. El sitio se actualiza en un minuto aproximadamente.
