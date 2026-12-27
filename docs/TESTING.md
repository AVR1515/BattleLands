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
node tests/modes2.js     # Asedio, Evento semanal, Ruta de la Seda, Reto por código
node tests/audio.js        # fondo del menú mudo, música de victoria/derrota, opciones de sonido
node tests/landscape.js    # solo horizontal: aviso en vertical, pausa y reanudación
node tests/modes_ui.js   # pantalla de Modos (lista+panel) y Batalla personalizada: todos los objetivos
node tests/bal.js        # balance IA vs IA (24 semillas)
node tests/qa_perf.js    # FPS en 1280×720 y 1920×1080
node tests/qa_more.js    # móvil, redimensionado, calidad automática
node tests/isl.js        # bioma Islas (captura isl_*.png)
node tests/sprites.js    # hoja de sprites de edificios (captura)
```

Estado en el último commit: todas pasan sin errores de consola; rendimiento ~56–59 fps a 1x; balance (16 semillas): Coronel vence a Teniente 12–4 y 15–1 según lado, General vence a Coronel ~21–11 sumando ambos lados, Coronel vs Coronel 9–7, Teniente vs Teniente 7–8 (partidas de ~8 min, ya no acaban en tablas).

Notas: los scripts guardan capturas PNG en el directorio actual. `tutorial.js` depende del tiempo simulado; si un paso devuelve un valor distinto la primera vez, repítelo.
- `tests/modes_rules.js`: el Modo Original no activa reglas extra (`G.rules === null`); los modos avanzados las activan por partida.

- `tests/ipad.js`: emulación de iPad (1180×820 y 820×1180, dpr 2, táctil). Comprueba tocar para seleccionar/enviar, botones Todos/Cancelar, tamaño mínimo de botones (≥ 40 px), arrastrar para mover el mapa y pellizcar para el zoom en Guerra Mundial.

**Orientación:** el juego es solo horizontal (tablet/móvil). No se prueba ni se mantiene la vertical; basta con `tests/landscape.js`.
