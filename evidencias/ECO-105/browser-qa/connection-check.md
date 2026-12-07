# ECO-105 — comprobación de acceso BrowserSkill

**Fecha:** 2026-11-24  
**Estado:** sesión `nmvj` sincronizada; interacción funcional y capturas posteriores parciales. QA visual completa y revisión humana siguen pendientes.

## Comprobaciones solicitadas

- `bsk doctor`: PASS. CLI 0.5.0, daemon activo PID 18675, protocolo 1.9,
  identidad local verificada, una extensión conectada y compatible.
- `bsk status`: PASS. Daemon 0.5.0, protocolo 1.9, un browser conectado.
- `browser-doctor.mjs --json`: `state=ready`, Chrome 158, extensión 0.5.0 y una
  instancia conectada (`ad7069e5`).
- `curl --head http://127.0.0.1:4181/`: HTTP 200 para la build productiva de Vite.

## Intentos iniciales, contexto histórico

Se iniciaron sesiones BrowserSkill adjuntas (`focused: false`) y se solicitó abrir
la consola local. Con el preview ya respondiendo HTTP 200, una nueva sesión volvió
a fallar al ejecutar `navigate()`. El resultado fue:

```text
BskRpcError: Page frames cannot be observed: 0 (about:)
code=permission_denied
reason=frame_unobservable
effect_state=none
```

En este intento inicial no se guardó captura porque el browser expuso solo una
página `about:`. Este resultado es histórico y no describe la sincronización
posterior de `nmvj`.

El seguimiento de esa primera secuencia mostró un tab de Agent Window y un tab de
usuario, ninguno con la URL local. Esos resultados son antecedentes del bloqueo de
navegación, no el estado final de la comprobación.

## Sesión `nmvj`, después del cambio

La sesión sincronizada ejercitó seis confirmaciones reales; cada fila mostró la
explicación de su propio evento. En el replay `idle`, la última ronda limitó la
turbina a 0.5 m3/s y dejó 16.02 kW no críticos sin atender. Un replay con modo
`auto` mostró carga de batería de 30 kW en excedentes y descarga de 16.02 kW para
cubrir el déficit. También se probó hydro=4 (error inline, misma ronda e historia
vacía) y reset (historia vacía otra vez).

Capturas full-page posteriores al cambio, todas desde `nmvj`:

| Captura | Tamaño | Revisión |
|---|---:|---|
| `after-final-current.png` | 390px × 5877px | Seis explicaciones por ronda; sin clipping u overflow visible |
| `after-six-rounds-1440-final.png` | 1440px × 3878px | Salidas y explicaciones legibles; controles y paneles inferiores visibles |
| `after-six-rounds-1920-final.png` | 1920px × 3878px | Seis explicaciones y resultados visibles; sin clipping u overlap observado |
| `after-invalid-desktop.png` | 1455px × 900px | Error junto al input; round 1 e historia vacía conservadas |

La primera captura full-page a 1920px devolvió `user_cancelled`; la captura final
se completó en el reintento autorizado y quedó inspeccionada. El replay `auto`
mostró una absorción de 30 kW en rondas 1–5 y una entrega de 16.02 kW en la ronda 6.
La primera tecla Tab de la verificación manual fue rechazada por BrowserSkill con
`observation_required`; no se intentó por otra vía. La navegación manual por
teclado, la revisión de tecnologías asistivas y la revisión humana UX siguen
pendientes. ECO-105 permanece EN CURSO, sin declaración de compliance.
