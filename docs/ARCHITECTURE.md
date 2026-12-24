# Arquitectura

Sin dependencias ni build: se abre `index.html`. Orden de carga: `art.js` → `buildings.js` → `game.js`.

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Canvas `#cv`, HUD (`#hud`), panel de pantallas (`#screen`), columna de hechizos, tutorial |
| `style.css` | HUD de madera, pantallas, tienda, pestañas, layout móvil (`.narrow` para <700 px) |
| `art.js` | Objeto `Art`: biomas (`BIOMES`), terreno procedural (`Art.build`), ríos/lagos/islas, puentes, vegetación, clima, nubes, barcos, banderas, cascada |
| `buildings.js` | Sobrescribe `Art.sprite` con los sprites de edificios (casas, torre, fortaleza, establo, armería) |
| `game.js` | Datos (`TYPES`, `DIFFS`, `WORLDS`, `MISSIONS`, `SHOP`, `SPELLS`), mapa, simulación, IA, render del juego, pantallas, modos, guardado |

## Simulación (`game.js`)
- **Timestep fijo** `STEP = 1/30`; render desacoplado con `requestAnimationFrame`. `update(dt)` no depende del dibujo.
- **Mundo lógico** 1000×640 (`W`,`H`); el canvas se escala con `cv._k` (limitado por `Q.cap`).
- **Estado global** `G`: `nodes` (edificios: `id,x,y,type,owner,troops,lvl,...`), `edges`, `armies`, `particles`, `cfg`, `time`, `mods`, `haste`, `spCd`, etc.
- **Mapa** (`generateMap(opts)`): puntos con separación mínima, aristas por **grafo de Gabriel** (planar y conexo). Semilla determinista (`rng`).
- **Caminos**: curvas cuadráticas (`edgeCtrl`, `edgePoint`); los ejércitos las siguen. Ruta multi-salto con Dijkstra.
- `sendArmy(node, targetId, frac)` crea un ejército con `spd` (establo ×2), `pow` (armería ×2), mods de tienda.
- `arrive(a, node)` resuelve llegada: refuerzo, captura o desgaste. Choques entre ejércitos enemigos en el camino.
- Producción/capacidad en `update`: ver `TYPES`. Torres disparan en `update` (partículas `arrow`).
- **IA** (`aiThink(me, dt)`): por reino; cada `think` s busca el mejor objetivo por valor/coste, concentra fuerzas de varios edificios, mantiene reserva, mejora cuando está al 90 % de capacidad. Parámetros por dificultad en `DIFFS`.
- **Modos**: `MODES`; Supervivencia (`survTick`), Rey de la Colina (`hillTick`), Reto diario (semilla por fecha), Conquista (`CQ_*`, meta-mapa por turnos).
- **Guardado**: `localStorage` (`battlelands.save.v1`, `battlelands.conquest.v1`, `battlelands.qcap`).
- **Tutorial**: `TUTORIAL` (mapa fijo, 9 pasos con `tutCheck`).

## Render
- `render()` dibuja: base de terreno cacheada (`Art.drawBase`) → cascada → caminos/ejércitos → edificios (sprites cacheados por tipo/dueño/nivel) → banderas, etiquetas de tropas → partículas/clima.
- **Calidad automática** `Q`: si los FPS bajan se reduce resolución y se desactivan nubes/clima (`Q.low`).
- Bioma Islas: `Art.isl` → el mar se anima por debajo y las islas (`Art.top`) se dibujan por encima.

## Ganchos de prueba
`window.BL` expone: `G, newGame, update, sendArmy, arrive, upgradeNode, nodeCap, castSpell, applySpellAt, SPELLS, WORLDS, MISSIONS, startMission, TUTORIAL, startTutorial, tutCheck, Q`. Las pruebas de `tests/` avanzan la simulación llamando `BL.update(1/30)` sin renderizar.

## Cómo añadir cosas
- **Nuevo edificio**: entrada en `TYPES` (+ `generateMap` para su frecuencia), sprite en `buildings.js` (y `Art.flagPos`), valor en la IA.
- **Nuevo bioma**: entrada en `BIOMES` de `art.js` (paleta + `mix`/`edge` de vegetación) y opción en los selects de `game.js`.
- **Nuevo modo**: entrada en `MODES` + lógica en `update`/`endGame`.
