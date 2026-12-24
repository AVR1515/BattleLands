# Guía de arte

Todo el arte se dibuja por código con Canvas 2D (sin imágenes). Esto permite cambiar paletas, tamaños y detalles editando funciones.

## Edificios (`buildings.js`)
- Cada sprite (`village`, `tower`, `castle`, `stable`, `armory`) se dibuja sobre un lienzo de ~110×100 px y se **supersamplea ×1.5**; se cachea por `tipo+dueño+nivel` en `Art.sprites`.
- Helpers reutilizables: `ground` (sombra/césped bajo el edificio), `bricks` (mampostería), `cyl` (cilindro con luz), `tiles`/`roofShade` (tejas), `arch`/`windowArch`, `barrel`, `fence`, `hayBale`, `shield`, `horseHead`, `outline` (contorno oscuro estilo cartoon).
- El color del dueño aparece en banderas, escudos y tejados (`OWNER_COLOR` en `game.js`).
- `Art.flagPos(tipo, nivel)` da el punto donde va la bandera. Escala en el mapa: `nodeScale = 0.84 + 0.08·(nivel−1)`.
- Para ajustar tamaño global de edificios: `nodeScale` en `game.js`. Para detalle: funciones de cada sprite.

## Terreno (`art.js`)
- `BIOMES`: paleta de agua, hierba, tierra, camino, vegetación (`mix` interior, `edge` borde) por bioma: `verde, otono, desierto, nieve, isla`.
- `Art.build`: máscara de tierra (todo es tierra menos ríos/lagunas; en `isla` es mar con masas de tierra), costas con espuma/arena/acantilado, suelo con manchas y matas, **caminos anchos** con piedrecillas, puentes, vegetación densa con reglas de no solapamiento, árboles gigantes y rocas en los bordes, viñeta.
- Animación: agua (`drawBase`, solo recortada a la región de agua), cascada (`drawFalls`), nubes/clima/aves/barcos (`drawAmbient`).

## Unidades (`game.js`)
- `drawSoldier`, `drawKnight` (jinetes de establo), `drawGarrison` (guardias alrededor del edificio), `drawArmy` (grupo con pancarta y número). Dorado = salió de armería.

## UI
- HUD de madera en `style.css`; variables de color al principio. Móvil: clase `.narrow`.

## Cómo comparar con el original
1. Captura el mismo tipo de pantalla en el original y en BattleLands (misma resolución).
2. Mide en píxeles (ver `FIDELITY_CHECKLIST.md`) y ajusta constantes: `nodeScale`, tamaños en `drawSoldier`, ancho de camino (`lineWidth` 32/27/15 en `Art.build`), densidad (`mix`).
3. Guarda las capturas de referencia propias en `docs/original-reference/` **solo si el usuario lo autoriza y son capturas de pantalla para comparar**, nunca archivos del juego.
