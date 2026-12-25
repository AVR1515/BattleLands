# Plan V2: cerrar el modo Original y crear modos avanzados

Decisión: el juego actual pasa a llamarse **Modo Original** y se mantiene idéntico en reglas al LandGrabbers original (solo se corrigen fallos y se pule). Todo lo nuevo vive en **modos aparte** que activan reglas extra mediante un `ruleset` por partida (`cfg.rules`), de modo que nunca contaminan el original.

## Fase 1 — Lo que faltaba del original (HECHO)
- [x] Oro +1/s durante la partida (contador `+1/s` en el HUD).
- [x] Sala de trofeos (18 trofeos, estadísticas acumuladas, aviso al desbloquear).
- [x] Cartel de fin de partida con "Haz clic para continuar".
- [x] Espadas cruzadas sobre el edificio en combate.
- [x] Neutrales con niveles variados (≈28 % nv.2, ≈6 % nv.3).
- [x] Música ambiental procedural (volumen propio en Opciones) y sonido de choque de espadas.

## Fase 1b — Mejoras
- [x] Número del nodo de campaña ya no queda tapado por el anillo.
- [x] La barra de pistas se oculta tras 30 s si no hay selección.
- [ ] IA: más partidas de balance y dificultad intermedia.
- [ ] Revisión visual bioma por bioma (orillas, puentes, caminos).
- [ ] Rendimiento del fondo al cambiar de tamaño (construcción por tiles / OffscreenCanvas).

## Fase 2 — Infraestructura de modos (HECHO)
- `cfg.rules = { ... }` con banderas (`autolevel`, `walls`, `transfer`, `newBuildings`…). El original usa `rules = null`.
- Menú: "Modo Original" (campaña, escaramuza, modos actuales) y "Modos avanzados".
- Pruebas que garantizan que el original no cambia (`tests/rules.js` con `rules = null`).

## Fase 3 — Primer modo avanzado: **Imperio** (autonivel, traspaso, murallas y minas HECHOS; faltan cuartel de arqueros y hospital)
- Autonivelación: un edificio lleno sube de nivel solo, sin gastar tropas, si el jugador lo activa.
- Transferencia automática: el excedente de un edificio lleno pasa al vecino aliado más débil.
- Murallas: se construyen entre dos edificios propios; frenan y debilitan al atacante.
- Edificios nuevos: mina de oro (genera oro), cuartel de arqueros (disparan como las torres), hospital (recupera bajas).

## Fase 4 — Más modos avanzados
Rogue-lite (reliquias), héroes, multijugador local, editor de mapas.

## Guerra Mundial (modo avanzado) — HECHO
- Mapa enorme (2800×1800) con cámara: arrastrar el terreno / flechas / minimapa para moverse; rueda, pellizco, `+`/`-` o botones ＋ － ⌂ para el zoom (0,46×–1,7×).
- Archipiélago de 5–9 islas; cada isla tiene su red de caminos. Entre islas solo hay **rutas marítimas entre puertos** (`TYPES.port`, sprite propio); los ejércitos que las cruzan se dibujan como barcos.
- La IA cruza el mar usando las mismas rutas. Reglas: `{ world, mines, hospital }` + arqueros/hospitales neutrales.
- Pendiente: ajustar el balance (nº de puertos, velocidad de los barcos), puertos con defensa propia, niebla de guerra opcional.

## Medición de balance (IA contra IA, dificultad Coronel)
Se simulan partidas con las dos partes controladas por la IA (`G.owners[1].ai = true`):
| Modo | Partidas | Victorias J1 / J2 | Duración típica |
|---|---|---|---|
| Original | 24 | 10 / 13 (1 sin terminar) | 3–7 min |
| Imperio | 24 | 15 / 8 (1 sin terminar) | 2–10 min |
| Soldados Limitados | 8 | 3 / 5 | 3–6 min |
| Guerra Mundial (3 reinos) | 8 | J1 2 / J2 5 / J3 0 (1 sin terminar) | 4–19 min (mediana ~6) |
Notas: Imperio favorece algo al jugador 1 (no concluyente con 24 partidas). En Guerra Mundial se subió la velocidad de marcha ×1,8, el alcance de recolección de la IA y la presión de ataque; aún quedan partidas a tres bandas que se alargan.

Guerra Mundial: el estancamiento venía de que la IA mandaba ejércitos del tamaño justo y el objetivo se reforzaba durante el viaje por mar; ahora ataca con holgura y lanza el excedente de los edificios que acumulan tropas. Pendiente: el reino 3 no gana ninguna partida simulada (revisar su isla de inicio).
