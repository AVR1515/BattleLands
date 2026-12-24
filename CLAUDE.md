# Notas para agentes (Claude Code)

- Proyecto: BattleLands, clon fiel de LandGrabbers en JS puro + Canvas 2D. Sin dependencias, sin build. Archivos: `index.html`, `style.css`, `art.js` (terreno), `buildings.js` (sprites de edificios, se carga después de art.js), `game.js` (todo lo demás).
- Lee primero `docs/ARCHITECTURE.md` y `docs/GAME_DESIGN.md`. Lo que esté marcado **[ESTIMADO]** puede cambiarse al verificar con el original.
- Idioma: responde y escribe textos de UI en español.
- Antes de subir cambios: `node --check game.js art.js buildings.js` y corre las pruebas de `tests/` relevantes (ver `docs/TESTING.md`).
- No copies archivos, sprites, sonidos ni textos del juego original al repositorio. Se mide, se documenta y se redibuja por código.
- No pongas identificadores de modelo en commits ni en código. No abras PRs si no se piden.
