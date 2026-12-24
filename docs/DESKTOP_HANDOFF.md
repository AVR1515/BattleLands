# Prompt para Claude de escritorio (con acceso al LandGrabbers original)

Pega esto en una conversación nueva de Claude Desktop (con "computer use"/control del equipo activado y permiso sobre la carpeta del proyecto). Antes: clona o abre el repositorio https://github.com/AVR1515/BattleLands en una carpeta local.

---

```text
Eres mi asistente para hacer que mi juego BattleLands sea una réplica fiel de LandGrabbers (Nevosoft, 2011). Tengo LandGrabbers instalado en este PC. Quiero que lo juegues y lo observes con detalle para medir cómo funciona y se ve, y que documentes todo para que otro Claude pueda ajustar mi juego al 1:1.

REPOSITORIO: https://github.com/AVR1515/BattleLands (carpeta local: <RUTA_DEL_REPO>). Es JavaScript puro + Canvas 2D; se abre con index.html. Lee primero, en este orden: README.md, CLAUDE.md, docs/ORIGINAL_RESEARCH.md, docs/GAME_DESIGN.md, docs/FIDELITY_CHECKLIST.md, docs/ART_GUIDE.md. Responde y escribe en español.

TU TAREA (solo observar, medir y documentar; no modifiques game.js/art.js/buildings.js todavía):
1. Abre LandGrabbers y también BattleLands (index.html en el navegador) uno al lado del otro.
2. Rellena la columna "Original" de docs/FIDELITY_CHECKLIST.md, fila por fila (A, B, C, D, E). Usa experimentos controlados:
   - Producción/capacidad: sin enviar tropas, anota las tropas de un edificio cada 5 s durante 30–60 s, para cada tipo y nivel.
   - Mejoras: anota tropas antes/después y qué nivel y capacidad resultan.
   - Combate: ataca edificios neutrales con cantidades conocidas (p. ej. 10 vs 8, 10 vs 10, 10 vs 12) y anota cuántas tropas quedan.
   - Velocidad: cronometra cuánto tarda una tropa en recorrer un camino y estima su longitud en píxeles con una captura.
   - Torres, establos, armerías: mide su efecto (alcance, daño por disparo, cadencia, factor de velocidad/fuerza).
   - Tienda y hechizos: anota nombres, efectos, niveles y precios exactos.
   - Campaña: nº de mundos y niveles, nombres, desbloqueos, oro por nivel y dificultad, estrellas, límites de tiempo.
   - Interfaz: describe cada pantalla (menú, selección de nivel, briefing, HUD, victoria/derrota, tutorial) con posiciones y tamaños relativos.
   - Arte: para cada edificio y nivel describe forma, proporciones, colores en hex aproximados, bandera, indicador de tropas (forma, posición, fuente); tamaño de soldados y de grupos; ancho/color/textura de caminos; paleta y elementos de cada mundo; efectos (captura, disparo de torre, mejora).
   - IA: tiempo hasta el primer ataque en cada dificultad y qué prioriza.
3. Además de capturas, graba vídeo de pantalla (la herramienta de grabación de Windows/macOS, p. ej. Win+Alt+R o Cmd+Shift+5, o la que tengas) de estas situaciones, y guárdalos en docs/original-reference/video/ con nombres NN_descripcion.mp4 (también en .gitignore, no se suben):
   - Una partida completa de un nivel de Bosque (inicio a victoria), sin pausar.
   - Cada tipo de edificio en acción: torre disparando a un ejército, establo enviando caballería, armería enviando tropas, mejora de un edificio, captura de un edificio.
   - Un choque entre dos ejércitos en un camino.
   - Cada hechizo lanzado y los efectos de la tienda.
   - Una partida de cada mundo (Bosque, Desierto, Iceberg, Islas) para ver su ambiente: agua, nubes, aves, barcos, clima.
   - Navegación por menús, selección de nivel, briefing, victoria y derrota.
   Para medir tiempos y velocidades, revisa el vídeo cuadro a cuadro (anota la tasa de fotogramas) en vez de fiarte de un cronómetro a ojo. Si no puedes grabar vídeo con tu herramienta, hazlo tú con la grabadora del sistema y pásale los archivos, o dilo en el informe.
   Toma también capturas de pantalla de cada situación y guárdalas SOLO en docs/original-reference/ con nombres NN_descripcion.png. Esa carpeta está en .gitignore a propósito: el repositorio es público y esas imágenes son del juego original; no deben subirse. Anota en el checklist a qué captura corresponde cada medida (p. ej. "ver 07_...").
4. Escribe un informe docs/ORIGINAL_FINDINGS.md con: resumen de diferencias entre el original y BattleLands, ordenadas por impacto (reglas primero, luego arte, luego interfaz), y para cada una el cambio concreto propuesto (archivo, constante o función de mi código, valor nuevo). Marca la confianza de cada dato (medido / estimado).
5. Para el arte, no copies archivos del juego ni extraigas sus recursos (imágenes, sonidos, textos, mapas). Describe y mide lo que ves; luego se redibujará por código.
6. No uses las marcas Nevosoft/LandGrabbers dentro del juego; el nombre sigue siendo BattleLands.

ENTREGA: haz commit de los cambios en docs/ (FIDELITY_CHECKLIST.md y ORIGINAL_FINDINGS.md rellenados) en una rama nueva `fidelity-findings` y súbela a GitHub. No subas capturas del original. No abras Pull Request salvo que te lo pida. Si algo no se puede medir con el juego (por ejemplo la música), dilo en vez de inventarlo.

Si necesitas pedirme permiso para controlar el PC, hazlo. Al final dime qué filas del checklist quedaron sin verificar y por qué.
```

---

## Qué hacer con el resultado
1. Vuelve a esta sesión (o abre una nueva con el repo) y pide: "aplica `docs/ORIGINAL_FINDINGS.md` al juego".
2. Se ajustan `TYPES`, `DIFFS`, `SHOP`, `SPELLS`, tamaños de sprites, interfaz, etc., se corren las pruebas de `tests/` y se actualiza `GAME_DESIGN.md` cambiando las etiquetas a [CONFIRMADO].
3. Con las capturas locales (`docs/original-reference/`) se pueden comparar lado a lado los edificios y mapas y refinar el arte.

## Alternativa si el escritorio no puede controlar el juego
Si el juego original no es controlable por Claude (p. ej. ventana protegida o sin permisos), pídele que te guíe: tú juegas y lees los números en voz alta o por texto, y él rellena el checklist. Las capturas que tú mismo envíes sirven igual.
