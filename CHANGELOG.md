# Historial de versiones

Formato `vMAYOR.MENOR.PARCHE`. La versión actual está en `game.js` (`const VERSION`), en `version.json` y en la caché del `sw.js` (`battlelands-v<versión>`); se muestra abajo en el menú principal y en Opciones → Aplicación. Para comprobar que juegas la última publicada: compara ese número con `version.json` del repositorio / GitHub Pages.

**Cómo subir una versión:** cambia el número en esos tres sitios (`VERSION`, `version.json`, `CACHE` en `sw.js`), añade una entrada aquí, haz commit, `git tag vX.Y.Z` y empuja el tag.
- PARCHE: correcciones y ajustes pequeños.
- MENOR: funciones o modos nuevos.
- MAYOR: cambios que rompen partidas guardadas o rediseños grandes.

## v1.20.0 — Pantallas anchas en dos columnas (2026-12-27)
- **Tienda**: artículos en dos columnas (cabe sin scroll en iPad).
- **Trofeos**: cinco columnas, los 25 trofeos casi sin scroll.
- **Perfil**: ficha y estadísticas a la izquierda, misiones de hoy a la derecha.
- **Supervivencia, Evento semanal, Asedio y Expedición**: imagen a la izquierda, texto, datos y botones a la derecha, en vez de una columna estrecha.
- **Móvil en horizontal**: listas con más altura útil (Tienda, Trofeos) y sin el título grande repetido.

## v1.19.1 — Opciones sin amontonar (2026-12-27)
- La pantalla de Opciones usa casi todo el ancho: dos columnas (Sonido | Juego y Aplicación) en iPad y PC, una en móvil vertical estrecho. Las filas con varios botones (Mezcla rápida, Probar sonidos, Calidad, Ventana) ponen la etiqueta arriba y los botones debajo, sin solaparse. Etiquetas de volumen más cortas, barra de navegación del móvil en horizontal sin textos pegados y sin título grande en pantallas bajas.

## v1.19.0 — Música de victoria/derrota y opciones de sonido nuevas (2026-12-27)
- **Menú principal**: el fondo animado ya no hace sonidos de juego (choques, flechas, conquistas…); solo suena la música.
- **Música de victoria y de derrota**: tras la fanfarria, la música normal da paso a una pieza propia — brillante con trompetas, arpa, pandero y campanas al ganar; lenta y grave con cuernos, bordón y campana de duelo al perder. Al jugar otra vez o volver al menú se recupera la música normal.
- **Opciones de sonido rehechas**: el volumen sigue una curva perceptual (antes casi no se notaba subir o bajar) y el compresor es más suave. Nuevos controles: «Fanfarrias e interfaz» y «Combate (choques, flechas)» por separado, **Reverberación** (Poca/Normal/Mucha), **Mezcla rápida** (Equilibrada, Más música, Más efectos, Épica) y botones para **probar** Conquista, Combate, Victoria y Derrota.
- Prueba nueva: `tests/audio.js`.

## v1.18.0 — Sonido más medieval (2026-12-27)
- **Voces nuevas** (todo sintetizado por código): trompeta y cuerno de guerra (metal con filtro que se abre, formante y vibrato), timbales, campana, platillo, redoble y multitud que vitorea.
- **Conquistar un edificio**: mini fanfarria de trompetas con timbal, banderola y campanilla. **Perder uno**: cuerno grave descendente con golpe sordo y campana.
- **Victoria**: fanfarria completa a dos trompetas y cuernos, timbales, redoble, platillo, campanas y vítores. **Derrota**: marcha fúnebre con cuernos graves, redoble apagado y campana de duelo.
- **Inicio de partida**: cuerno de guerra con timbales. **Mejorar edificio**: yunque + trompeta y campana. **Enviar tropas**: whoosh con timbal y toque de cuerno.
- **Música**: entran cuernos de guerra cuando sube el combate, y una campana lejana suena en el menú.

## v1.17.2 — Viñeta del menú detrás de la interfaz (2026-12-27)
- La viñeta oscura del menú principal ya no se dibuja encima de los botones: va en el fondo del panel (sobre el mapa animado, bajo la interfaz), así los botones laterales se ven con su color normal.

## v1.17.1 — Intento nuevo contra la franja inferior de la PWA en iPad (2026-12-27)
- La raíz y `#app` miden con `100lvh` (altura grande del visor) en vez de `100%`/`inset:0`, que en la PWA de iPad dejan ~30 px sin cubrir abajo. `viewH()` también usa una sonda `100lvh`.
- Diagnóstico: en Opciones, toca el número de versión para ver inner, pantalla, visualViewport y alturas vh/lvh/dvh. Si `lvh` sale igual que `inner`, la causa es otra.

## v1.17.0 — Nueva pantalla de inicio y menú más pulido (2026-12-27)
- **Pantalla de inicio rediseñada**: muralla de ladrillos de piedra, dos antorchas con llama animada y brasas flotando, rayos de luz girando tras el escudo del icono (el mismo de la app), título dorado, cinta roja y botón dorado «Toca para jugar» que late. Barra de carga integrada y versión al pie. Se adapta al móvil en horizontal.
- **Menú principal**: el título va sobre un fondo oscuro con escudos a los lados (ya no se mezcla con el mapa animado), la tarjeta de Campaña es una placa de madera con marco dorado y remaches, y viñeta en los bordes. Se quita la versión duplicada.

## v1.16.0 — Solo horizontal y Reto por código dentro de Batalla personalizada (2026-12-27)
- **Solo horizontal**: en tablet y móvil, si el dispositivo está en vertical aparece «Gira tu dispositivo» y la partida se pausa sola; al volver a horizontal se reanuda. El manifiesto pide `landscape` y se intenta bloquear la orientación. En PC no cambia nada. Ya no se mantiene ni se prueba la vertical.
- **Móvil en horizontal**: los botones de zoom pasan a una fila bajo el botón Menú porque tapaban el castillo inicial.
- **Reto por código fusionado en Batalla personalizada** (nuevo objetivo «Reto por código»): se crea un reto con los ajustes de los pasos 2 y 4, o se pega un código para jugarlo. Los modos pasan de 11 a **10**.
- Pruebas: nueva `tests/landscape.js`; `tests/ipad.js` ahora cubre iPad y móvil en horizontal.

## v1.15.0 — Modos reorganizados: de 17 a 11 y pantalla de Modos nueva (2026-12-27)
- **Pantalla de Modos rediseñada**: lista de 11 modos a la izquierda (agrupados en Historia / Defensa y retos / Partidas) y un panel grande a la derecha con vista previa animada, objetivo, «Cómo se juega» en 3 pasos y tus datos de progreso. Teclado: flechas y Enter.
- **Batalla personalizada en 4 pasos** (Objetivo → Participantes → Reglas → Mapa y extras) con explicación y vista previa de cada objetivo y un resumen antes de jugar. Absorbe cinco modos que eran la misma partida con otro objetivo: **Rey de la Colina, Decapitación, Contrarreloj, Ruta de la Seda y Equipos (2v2, 3v3, 2v3)**. Cada objetivo mantiene sus opciones propias (tiempo en el trono, tiempo límite, meta de oro).
- **Supervivencia y Asedio** comparten tarjeta y se enlazan entre sí.
- **Ayuda**: nueva pestaña «Modos». **Trofeos** nuevos: Muralla viviente, Magnate de la Seda, Fiel al evento, Retador, Decapitador, Compañero de armas y Explorador (cuenta de victorias por modo en `stat.mw`).
- Limpieza: eliminadas las pantallas antiguas de cada modo, 3 funciones sin uso y el texto «Próximamente». Nuevo archivo `modesui.js`; `modes2.js` y `modesui.js` se cargan antes de `game.js`.
- Pruebas nuevas: `tests/modes_ui.js` (abre cada modo y lanza cada objetivo).

## v1.14.0 — 4 modos nuevos y pantalla de Modos en cuadrícula (2026-12-26)
- **Asedio**: defiende tu castillo amurallado (y dos torres) contra 10 oleadas de infantería, jinetes y arietes; cada 5 llega un gran asalto. Récord de oleada y oro por oleada.
- **Evento semanal**: cada lunes cambia la regla (Lluvia de meteoros, Producción doble, Noche cerrada, Semana del caos, Cada soldado cuenta, Semana del Imperio). Mismo mapa para todos. Primera victoria semanal: +250 de oro; con 3 semanas ganadas se desbloquea el estandarte **Evento** (Tienda → Estandartes).
- **Ruta de la Seda**: modo económico. Las minas dan oro comercial (aldeas, puertos y castillos, algo); gana quien llegue a 1200 o elimine a los rivales. Conquistar una mina rival roba hasta 60 de oro.
- **Reto por código**: crea un reto, gánalo y comparte el código `BL-…` (con checksum); tu amigo juega el mismo mapa y debe superar tu tiempo.
- **Pantalla de Modos rediseñada**: cuadrícula de 4 columnas con los 17 modos visibles a la vez, sin carrusel ni scroll (3 columnas en pantallas estrechas). Borde de color por categoría y descripción completa al pasar el ratón.
- **Optimización**: las guarniciones (soldados parados junto al edificio) ya no se dibujan salvo en los castillos; elimina cientos de sprites por fotograma.
- Nuevo archivo `modes2.js` (en la caché del service worker) y prueba `tests/modes2.js`.

## v1.13.0 — Optimización y calidad Ultra (2026-12-26)
- **Calidad Ultra** (nueva, ahora **por defecto**; las opciones ya guardadas pasan a Ultra una vez): Baja · Media · Alta · Ultra (y Auto). Ultra añade sombras proyectadas de los edificios, sprites de edificios más nítidos, soldados y caballeros con capa, cinturón y penacho, polvo tras las columnas, antorchas del castillo que parpadean, más olas en el agua y viñeteado.
- **Optimización**: los soldados y caballeros (guarniciones y ejércitos) se dibujan una vez en un sprite y luego se estampan (antes ~15 trazados por soldado y fotograma): ~22 % menos coste de dibujo con muchos edificios. Los edificios fuera de pantalla ya no se dibujan.
- **Seguro anti-lag**: si Ultra no va fluido (<22 fps sostenidos) se apagan solo sus extras en esa sesión, sin bajar la resolución.

## v1.12.0 — Economía rebalanceada y tienda en 3 pestañas (2026-12-26)
- **Menos oro fácil**: el oro por segundo de partida baja de +1/s a **+0,5/s** y tiene **tope de 150 por partida** (el HUD muestra «tope» al llegar). Las minas siguen sumando aparte.
- **Provisiones** (gasto que se repite): Tambores de guerra (+20 % velocidad), Pergaminos arcanos (−30 % costo de hechizos) y Reclutas de refresco (+15 % producción). Cada compra da 5 batallas (máx. 15); se gastan una por partida, salvo en duelo, puzles y tutorial.
- **Estandartes** (cosmético permanente): Dorado, Ónix y Marfil (400 de oro cada uno) cambian el color de tu reino; no se usan con el modo daltónico.
- La Tienda tiene ahora pestañas: Mejoras, Provisiones y Estandartes.

## v1.11.0 — Mapa extendido sin efecto espejo (2026-12-26)
- **Terreno nuevo alrededor del mapa**: en los mapas normales se genera un margen de 100 unidades por cada lado (ríos, lagos, árboles y rocas propios, no un reflejo). Al mover la cámara hacia una esquina se sigue viendo mapa distinto; el límite de movimiento no cambia. (`Art.pad`; los edificios quedan desplazados dentro del lienzo de terreno; Guerra Mundial no cambia.)
- Se dibuja solo la parte visible del terreno y alineada a píxeles enteros para mantener los fotogramas por segundo.
- Se revierten los cambios 1.10.1 y 1.10.2 sobre la franja inferior del iPad: la franja negra queda **fuera de la ventana de la app** (la zona del indicador de inicio) y empujar el contenido hacia ella cortaba el pie del menú. La línea «Ventana» de Opciones se mantiene como diagnóstico.

## v1.10.2 — Alto de la app en iPad (2026-12-26)
- En PWA táctil, si la ventana mide entre 4 y 80 px menos que la pantalla del dispositivo, la app usa el alto de la pantalla (deja de sobrar una franja abajo).
- El número de versión del menú muestra también `ventana / pantalla` (con * si se usó el alto de la pantalla) para diagnosticar.

## v1.10.1 — Franja inferior en iPad (2026-12-26)
- En pantallas táctiles la app se extiende sobre el margen del indicador de inicio (`env(safe-area-inset-bottom)`), que dejaba una franja sin usar abajo.

## v1.10.0 — Tienda ampliada y economía (2026-12-26)
- **Tienda**: 6 mejoras permanentes con 4–5 niveles cada una (antes 2 con 3 niveles): Velocidad, Fuerza, Reclutamiento (+5 % producción/nivel), Murallas de piedra (+5 % defensa/nivel), Guardia de honor (+3 soldados en la fortaleza/nivel) y Maestro de hechizos (−8 % costo/nivel). Total ≈ 21 000 de oro. Las nuevas no se aplican en duelo local, puzles ni tutorial. La lista se desplaza.
- **Economía**: repetir un nivel ya ganado paga 30 % (antes 40 %); la victoria en escaramuza/equipos paga 9 base (antes 12).
- La app usa todo el alto de la ventana (`#app` con `inset:0`) para intentar eliminar la franja inferior en iPad.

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
