# Pruebas

Son scripts de Playwright (Node) que cargan `index.html` y avanzan la simulación con `BL.update`. No hay framework de tests.

```bash
npm i -D playwright      # una vez; luego "npx playwright install chromium" si hace falta
node tests/rules.js      # reglas clásicas: mejoras, capacidad, establo, armería
node tests/tutorial.js   # tutorial completo de punta a punta
node tests/flow_ui.js    # campaña → briefing → partida → hechizos → victoria → tienda → 36 niveles
node tests/reg.js        # regresión de misiones y mapas de escaramuza
node tests/modes.js      # supervivencia, rey de la colina, reto diario
node tests/cq.js         # Conquista del Reino
node tests/bal.js        # balance IA vs IA (24 semillas)
node tests/qa_perf.js    # FPS en 1280×720 y 1920×1080
node tests/qa_more.js    # móvil, redimensionado, calidad automática
node tests/isl.js        # bioma Islas (captura isl_*.png)
node tests/sprites.js    # hoja de sprites de edificios (captura)
```

Estado en el último commit: todas pasan sin errores de consola; rendimiento ~58–60 fps; balance Coronel vs Coronel 9–15, Coronel vence a Teniente 24–0, General vence a Coronel 16–8.

Notas: los scripts guardan capturas PNG en el directorio actual. `tutorial.js` depende del tiempo simulado; si un paso devuelve un valor distinto la primera vez, repítelo.
