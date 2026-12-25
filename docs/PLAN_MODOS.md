# Plan: nuevos modos, reglas y editor de mapas

Estado de partida: 7 modos (Campaña, Expedición, Supervivencia, Rey de la Colina, Conquista del Reino, Guerra Mundial, Batalla personalizada). **Desafío diario eliminado.**

## Lo que ya sabemos del código (condiciona el plan)

- Hay ~43 comprobaciones `owner === 1` / `!== 1` que asumen "el jugador = reino 1". Duelo local y Equipos necesitan sustituirlas por `esHumano(o)` y `aliados(a, b)`.
- La IA (`aiThink`) elige objetivos entre todos los reinos distintos de sí misma. Con equipos debe ignorar aliados.
- Fin de partida (`checkEnd`): gana el jugador si no quedan enemigos vivos. Hay que generalizarlo a condiciones por modo (equipo vivo, rey vivo, tiempo).
- La entrada táctil/ratón (`pointerdown` en el canvas, dial `#pctGrp`, botones de acción) existe una sola vez y está pensada para un jugador.
- `generateMap(opts)` produce nodos + aristas; es el formato que el editor debe leer y escribir.

## Fase 0 · Base común (prerrequisito de todo)

1. `G.humans` (conjunto de reinos humanos) y `G.team[o]` (equipo de cada reino). Funciones `isHuman(o)`, `allies(a,b)`, `enemies(a,b)`.
2. Sustituir los `owner === 1` por esas funciones; los combates entre aliados no ocurren; las tropas aliadas se pueden reforzar entre sí.
3. `checkEnd` por modo: `cfg.win` = `'all'` (actual) | `'king'` | `'team'` | `'timer'`.
4. Formato de mapa serializable `{v:1, w,h,biome, nodes:[{x,y,type,owner,troops,lvl}], edges:[[a,b]]}` y `loadMap(cfg.map)` en `newGame`.
- **Pruebas:** todas las actuales deben seguir pasando sin cambios (la refactorización no cambia el comportamiento).

## Fase 1 · Duelo local (2 jugadores, mismo dispositivo)

- Pantalla de configuración: mapa, tamaño, bioma, quién empieza en cada lado.
- Reinos 1 y 2 humanos. El iPad en horizontal se divide: jugador 1 abajo/izquierda, jugador 2 arriba/derecha, cada uno con su dial y botones (el HUD de J2 va girado 180° en táctil).
- Selección por jugador: un toque pertenece al jugador cuyo edificio toca primero (así se permiten toques simultáneos en multitáctil).
- Sin IA en los reinos humanos; opción de añadir una IA neutral como tercer reino.
- **Riesgo:** el más alto (entrada multitáctil y HUD duplicado). Se prueba con emulación de dos punteros en Playwright.

## Fase 2 · Decapitación y Contrarreloj

- **Decapitación:** cada reino marca su castillo inicial como rey (corona). Si lo pierde, queda eliminado y sus edificios pasan a neutrales. Victoria al quedar un solo rey.
- **Contrarreloj:** 90 s (opciones 60/90/120). Puntuación = edificios conquistados × 100 + tropas restantes + bonus por tiempo. Récord guardado por duración.

## Fase 3 · Reglas de Batalla personalizada

Selector de reglas pasa de uno a **varios** interruptores (Imperio y Reserva limitada siguen siendo exclusivos entre sí):
1. **Niebla de guerra:** solo se dibujan edificios, números y ejércitos enemigos dentro de un radio de tus edificios y tropas; la IA no cambia.
2. **Eventos caóticos:** cada 25–40 s un evento aleatorio avisado 3 s antes: terremoto (daña tropas de un edificio), plaga (detiene producción de una zona 20 s), tormenta (frena ejércitos 15 s).
3. **Variantes de mapa:** sin torres / producción doble (`towers:0`, `G.prodMul`).

## Fase 4 · Equipos (2 contra 2, 3 contra 3)

- Colores de equipo y un anillo del color del equipo en los edificios aliados.
- IA que coopera: no ataca aliados y refuerza al aliado más débil.
- Victoria cuando todos los rivales están eliminados; derrota solo si caen todos los de tu equipo.
- Se puede combinar con Duelo local (2 humanos en el mismo equipo).

## Fase 5 · Creador de mapas

- Editor en pantalla completa: herramientas Colocar (tipo de edificio), Mover, Borrar, Conectar (aristas manuales o "auto-conectar" con los vecinos más cercanos), dueño y tropas por nodo, bioma, tamaño.
- Validación: grafo conexo, al menos 2 reinos, ≥ 2 edificios por reino.
- **Probar** con un botón ("jugar este mapa") y volver al editor.
- Guardar en `localStorage` (lista "Mis mapas"), **exportar/importar** por código de texto para compartir.
- Los mapas propios se pueden elegir en Batalla personalizada, Duelo local, Equipos y Decapitación.
- **Riesgo:** medio-alto en usabilidad táctil (arrastrar, zoom). Se prueba con touch emulado.

## Fase 6 · Desafíos tácticos (puzzles)

- Mapas hechos a mano con el formato del editor, sin producción de tropas, objetivo y **límite de envíos** (3★ con el mínimo, 2★ con +1, 1★ con +2).
- Contador de envíos en el HUD y reinicio rápido.
- Primera entrega: 12 desafíos en 3 packs; progreso y estrellas guardados.
- Cada desafío se valida en pruebas con una solución registrada (secuencia de envíos) para garantizar que se puede resolver.

## Orden y criterio de cierre por fase

Fase 0 → 1 → 2 → 3 → 4 → 5 → 6. Cada fase termina con: `node --check`, pruebas de `tests/` (más una prueba nueva por fase), captura de pantalla, commit en `main`, actualización del artefacto y de `docs/MODOS.md`.
La Fase 6 va al final porque reutiliza el formato y el editor de la Fase 5.

## Registro de avance

- **Fase 0 (hecha):** `G.humans`, `G.me`, `G.team`, `isHuman()` y `allied()`. Entrada/UI usa `G.me`; combate, torres, IA y llegada de ejércitos respetan aliados; `checkEnd` admite `cfg.versus` (último equipo en pie, `G.winner`). Quedan `owner === 1` a propósito solo en lo específico de un modo (pasos del tutorial, reliquias/bonos, Supervivencia). Prueba: `tests/phase0.js`.
- **Fase 1 (hecha):** Duelo local (`mode: 'duel'`, `duelScreen`, `duelEnd`). Cada puntero tiene jugador y estado propios (`G.ptr`), selecciones por jugador (`G.selBy`, caducan a 6 s), sin IA/hechizos/cámara/oro. Atribución del toque: por el edificio tocado y por quién tiene selección; si ambos la tienen y se toca terreno neutral, se asigna al jugador cuyo castillo esté más cerca del dedo. Prueba: `tests/duel.js`. Sin probar con dos personas reales.
- **Fase 2 (hecha):** Decapitación (`mode: 'decap'`, `n.king`, corona, reino eliminado al caer su rey, IA valora más el rey rival) y Contrarreloj (`mode: 'timeattack'`, 60/90/120 s, puntuación = capturas×100 + tropas + 10/s sobrante, récord por duración en `taBest`). Prueba: `tests/phase2.js`. Equilibrio sin jugar a mano.
- **Fase 3 (hecha):** extras combinables en Batalla personalizada: niebla (`cfg.fog`, solo ves cerca de lo tuyo), eventos caóticos (`cfg.events`: terremoto/plaga/tormenta cada 25–40 s, aviso de 3 s), sin torres (`cfg.towers = 0`) y producción doble (`cfg.prodMul`). Prueba: `tests/phase3.js`.

## Fase 7 · Repensar la Campaña (pedido del usuario)

- **Modo historia:** una trama con personajes y diálogos breves entre misiones (introducción de cada mundo, jefe final, epílogo). Texto original, redactado para este juego.
- **Dificultad progresiva:** la IA, las reservas iniciales y el número de rivales crecen de forma continua a lo largo de los 54 niveles, no solo por mundo.
- **Mapas más grandes y con más contenido:** los primeros niveles siguen siendo pequeños; el número de edificios, castillos y rivales crece progresivamente. Los sprites se reducen de tamaño (escala por mapa) para que quepan más edificios sin saturar.
- **Duración:** que una partida no termine demasiado rápido (objetivo 5–12 min en la segunda mitad).
- Riesgo: toca `MISSIONS`/`WORLDS` y el generador de mapas; hay que re-probar el equilibrio con `tests/bal.js`.

## Registro: alineación de la interfaz

Se unificó la rejilla del HUD: la barra de dominio, la medalla de porcentaje y los botones Todos/Mejorar/Cancelar comparten la misma altura central (`--row`), los márgenes laterales son iguales (`--mx`), los botones de zoom quedan alineados con la medalla de porcentaje y los hechizos con el botón de la derecha. En pantallas pequeñas no se recoloca nada: toda la interfaz se reduce (`--ui`, mínimo 0,72) y conserva las mismas posiciones.
- **Fase 4 (hecha):** Equipos (`mode: 'teams'`, 2v2 / 3v3 / 2v3): tú + aliados IA contra otro equipo, usando `G.team`. Prueba: `tests/phase4.js`.

## Fase 8 · Modo sin conexión (pedido del usuario)

- Revisar que la app instalada (PWA / «Añadir a pantalla de inicio» / escritorio) funcione **completa sin internet**: precaché de todos los archivos (`index.html`, `style.css`, `theme.css`, `art.js`, `buildings.js`, `audio.js`, `uiicons.js`, `game.js`, iconos, manifest) y arranque sin red.
- Probar en navegador emulando `offline` tras la primera carga, y tras actualizar la versión del service worker.
- Todo lo de un jugador (Campaña, Expedición, Supervivencia, Rey de la Colina, Conquista, Guerra Mundial, Batalla personalizada, Duelo local, Decapitación, Contrarreloj, Equipos, Creador de mapas, Desafíos) debe funcionar sin red.
- Aviso al usuario cuando no hay conexión **solo** en funciones que la necesiten (multijugador en línea, si se implementa): indicador `navigator.onLine` + eventos `online/offline`, y mensaje claro («Sin conexión: el multijugador no está disponible»). Dejar preparada una utilidad `requireOnline(fn)` para futuras funciones de red.
- Comprobar también guardados (localStorage) y que la actualización del service worker no deje la app a medias sin red.
- **Fase 5 (hecha):** Creador de mapas (`editorScreen`): Colocar/Mover/Conectar/Borrar, auto-conectar (grafo de Gabriel), dueño/nivel/tropas/bioma, validación, probar y volver al editor desde la pausa, Mis mapas (`battlelands.maps`, máx. 20) y código `BL1:` para compartir. Los mapas guardados se eligen en Batalla personalizada, Duelo (exactamente 2 reinos), Equipos (≥3 reinos) y Decapitación. Prueba: `tests/phase5.js`.
- **Fase 6 (hecha):** Desafíos tácticos (`mode: 'puzzle'`, `PUZZLES`, `puzzleScreen/startPuzzle/puzzleEnd`): sin producción, sin pérdida por exceso de capacidad, sin mejoras ni hechizos, límite de envíos = mínimo + 2, estrellas guardadas en `puz`. Los 12 mapas se generaron y se verificaron con un solucionador (búsqueda por envíos con 25/50/75/100 %); todos tienen mínimo 3 comprobado (no hay solución en 2) y llevan su solución registrada, que `tests/phase6.js` reproduce en el juego real. La dificultad crece por tamaño del mapa, no por mínimo de envíos.
- **Fase 7 (hecha, parcial):** Campaña con historia: escenas con diálogos originales (Elara, el Regente y los 6 señores) al empezar cada región, antes y después de cada jefe, y un final (`STORY`, `storyScreen`; se muestran una vez, con «Omitir»). Progresión continua en las 54 misiones: mapas de 8 a 45 edificios y lienzo de ×1 a ×1,55 (los sprites se ven más pequeños), castillos neutrales fuertes desde la región 2, castillos enemigos con más tropas/nivel y IA más rápida según `prog`. Corregido: las misiones de regiones 2+ llevaban `world` truthy en `newGame` (ahora `region`). Pendiente de ajustar con jugadores reales: el equilibrio (con IA como jugador en FFA no hay forma de medir la dificultad humana).
- **Fase 8 (hecha):** Modo sin conexión: el service worker precachea todos los archivos (incluido el icono maskable) y, sin red, cualquier navegación cae a `index.html`. Aviso «Sin conexión · modo local» (`#netBadge`) y avisos al perder/recuperar la red; `requireOnline(fn, qué)` queda listo para las funciones multijugador futuras. `tests/phase8.js` recarga sin red con el SW real y juega una partida.
- **Extra (hecho):** Modo daltónico en Opciones (paleta Okabe-Ito para edificios, ejércitos y barra de dominio; `OPTS.cb`).
- **Extra (hecho):** Pista en Desafíos tácticos (botón «💡 Pista»: marca el siguiente envío de la solución registrada; con pista, máximo ★★). `tests/phase9.js`.
- **Extra (hecho):** Campaña: corona 👑 en el jefe de cada región y botón «Repasar historia».
- **Versionado (hecho):** desde `v1.9.0` el juego lleva número de versión (`VERSION` en `game.js`, `version.json`, caché del `sw.js`), visible en el menú y en Opciones. Historial y procedimiento en `CHANGELOG.md`. El tag git `v1.9.0` (commit `ade12a7`) debe crearse desde GitHub (Releases), porque desde la sesión no se pudo subir.
