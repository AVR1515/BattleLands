# Historial de versiones

Formato `vMAYOR.MENOR.PARCHE`. La versión actual está en `game.js` (`const VERSION`), en `version.json` y en la caché del `sw.js` (`battlelands-v<versión>`); se muestra abajo en el menú principal y en Opciones → Aplicación. Para comprobar que juegas la última publicada: compara ese número con `version.json` del repositorio / GitHub Pages.

**Cómo subir una versión:** cambia el número en esos tres sitios (`VERSION`, `version.json`, `CACHE` en `sw.js`), añade una entrada aquí, haz commit, `git tag vX.Y.Z` y empuja el tag.
- PARCHE: correcciones y ajustes pequeños.
- MENOR: funciones o modos nuevos.
- MAYOR: cambios que rompen partidas guardadas o rediseños grandes.

## v1.9.2 — Franja inferior (2026-12-26)
- Fondo de la app en negro puro (página, tema de la PWA) para que cualquier franja sin usar abajo se funda con el marco de la tablet.
- Opciones → Aplicación: nueva línea «Ventana» con el tamaño real de ventana, pantalla y margen inferior, para diagnosticar la franja.

## v1.9.1 — Ajustes de interfaz (2026-12-25)
- La barra de dominio ya no se ve sobre el menú/Opciones durante la partida.
- Opciones: el panel tiene altura máxima y se desplaza, ya no llega hasta arriba de la pantalla.
- El abanico de porcentajes ya no choca con los botones de zoom (se subieron los botones de zoom).
- Barra de dominio, selector de porcentaje y botones de acción bajan unos píxeles.
- Se usa el alto real visible (visualViewport/dvh) para eliminar la franja sin usar en la parte inferior del iPad.

## v1.9.0 — Primera versión completa (2026-12-25)
Primera versión numerada. Reúne todo el trabajo previo; el 1.x marca que es un juego completo y jugable, y el .9 que quedan pendientes el ajuste de dificultad con jugadores reales y el multijugador en línea (previsto para v2.0.0).

- **Campaña con historia** (Fase 7): 54 misiones, 6 regiones, diálogos y jefes (👑), repaso de la historia, mapas que crecen y dificultad progresiva.
- **Modo sin conexión** (Fase 8): PWA con precache completo, aviso de red y `requireOnline`.
- **Desafíos tácticos** (Fase 6): 12 puzzles verificados por solucionador, límite de envíos, estrellas y botón de pista.
- **Creador de mapas** (Fase 5), **Equipos** (Fase 4), **Contrarreloj/Decapitación y reglas de Batalla personalizada** (Fases 2–3: niebla, eventos), **Duelo local** (Fase 1), base multijugador local (Fase 0).
- **Interfaz**: HUD alineado, cámara con zoom y arrastre en todos los mapas, sin botón de pausa, UI que escala en pantallas pequeñas.
- **Accesibilidad**: modo daltónico.
- Contenido previo: Expedición (roguelike), Supervivencia, Rey de la Colina, Conquista del Reino, Guerra Mundial, tienda, trofeos, tutorial.

Pendiente conocido: ajustar dificultad con jugadores reales; probar en iPad real; multijugador en línea; héroes; inglés.
