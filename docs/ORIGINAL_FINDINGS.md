# Hallazgos al observar el original (sesión parcial)

Fecha: 2026-12-24. Versión observada: 1.2.5 (build 26131) en Windows, pantalla completa 16:9, perfil con 1 nivel completado (Bosque 1) y puntuación 323.

**Alcance honesto:** esta sesión cubrió solo el mapa de Bosque, el nivel *Forest 2* (con su tutorial), los menús principal y de partida y la sala de trofeos. Se midieron reglas y cifras. No se tomaron especificaciones de arte para reproducir el aspecto del original: BattleLands debe conservar su arte propio, así que de arte solo se anotan funciones y disposición general. Los vídeos y las pruebas de otros mundos, de tienda, hechizos, torres, establos, armerías y de la IA **no se hicieron** (ver al final).

Confianza: **[MEDIDO]** visto directamente con el reloj del juego; **[APROX]** medido con pocas muestras; **[SIN VERIFICAR]** no observado.

## 1. Reglas (mayor impacto)

| # | Hallazgo | Confianza | Cambio propuesto |
|---|---|---|---|
| R1 | Los edificios empiezan **llenos** (tropas = capacidad): 40/40, 30/30, 20/20, 10/10. | MEDIDO | En la carga de nivel de `game.js`, inicializar `troops = cap[level]` también en neutrales y rivales (hoy el castillo empieza en 20). |
| R2 | Capacidades observadas: **10, 20, 30, 40**. No se vio ningún 50. | MEDIDO (solo Forest 2) | Revisar `cap` en `TYPES` (`game.js:8-14`): `[10,20,30,50]` → probar `[10,20,30,40]`; castillo `[20,40,60,100]` queda sin verificar. |
| R3 | Un edificio de capacidad 40 produce **≈2 tropas/s** (32,34,36,38,40 en muestras de 1 s; 20→38 en 11 s ≈1.6/s). BattleLands: castillo nivel 1 (cap 20) produce 1.0/s, casas (cap 10) 0.5/s. Hipótesis: producción ≈ capacidad ÷ 20 por segundo. | APROX (un solo punto) | Si se confirma con otro tamaño, definir `prod = cap/20` en `TYPES` en vez de la tabla manual. Medir un edificio de 20 y otro de 10 antes de cambiar. |
| R4 | Al enviar sale **exactamente la mitad**: 40/40 → 20/40, repetido dos veces. | MEDIDO | Coincide con BattleLands (50 %). Sin cambio. |
| R5 | Selección: clic en edificio propio (aparece un anillo) y clic en el destino. **Arrastrar no selecciona.** El tutorial enseña a volver a seleccionar rápido para enviar más sin esperar. | MEDIDO | Verificar que BattleLands acepte clic+clic y documentar la reselección rápida. |
| R6 | Combate: 20 atacantes contra un neutral de 20/20 **no lo capturaron**; el contador del neutral hizo 20→9→14→20. No es una resta simple. | MEDIDO (1 prueba) | No cambiar `atk−def` todavía. Hacen falta 5–6 pruebas (10 vs 8, 10 vs 10, 10 vs 12…) pausando entre muestras. |
| R7 | En los ~2 min observados de Forest 2 no se vio ningún ataque del rival (el rival se quedó en 40/40 y 10/10). | APROX | Sin cambio; la IA queda SIN VERIFICAR. |
| R8 | **Oro en partida: +1 por segundo** desde 0 (5 a los 9 s, 15 a los 19 s, 115 a 1:57) y se muestra en el HUD con icono de monedas. En BattleLands el oro solo llega al ganar (`rewardOf`, `game.js:1077`). Puede ser un contador de puntuación; no se comprobó en qué se gasta. | MEDIDO el ritmo; uso SIN VERIFICAR | Probar un contador de oro/puntos en el HUD que sume 1/s y, si se confirma, usarlo en `rewardOf`. |
| R9 | Cada nivel tiene **3 dificultades** con un récord de tiempo cada una y un "Time to beat" (Forest 2, primera: 00:04:39). | MEDIDO | Mostrar mejor tiempo por dificultad en la selección de nivel. |

## 2. Arte (solo notas funcionales)
- Colores de bando: **jugador rojo, rival verde, neutral gris**. BattleLands usa jugador azul. Decisión de diseño: mantener azul (arte propio) o cambiar; no afecta a las reglas. MEDIDO, ver `03_`.
- Cada edificio muestra una etiqueta redondeada debajo con `tropas / capacidad` (capacidad visible siempre) en el color del bando; BattleLands muestra solo una píldora con tropas. Propuesta: añadir `/capacidad` al indicador. MEDIDO.
- Un icono de espadas cruzadas aparece sobre un edificio mientras hay combate en él. Propuesta: indicador equivalente propio. MEDIDO, ver `04_`.
- Un anillo rodea el edificio seleccionado. MEDIDO.
- Barra inferior de fuerza relativa rojo/verde. Propuesta: añadir barra de fuerza al HUD. MEDIDO.

## 3. Interfaz
- Menú principal: carteles de madera para jugar/ajustes, escudo con nombre de perfil y "Change player". Ver `01_`.
- Campaña: mapa de pergamino con ruta y nodos; "?" en los no jugados, estrella en completados; panel con Play y tres récords; puntuación del perfil arriba a la izquierda; icono de cáliz que abre una **sala de trofeos con 20 casillas** (no es la tienda). Ver `02_`, `06_`.
- Partida: arriba izquierda Menu + nombre del nivel; arriba derecha cronómetro y oro; abajo derecha pausa; abajo izquierda "?" ayuda. Antes de empezar, "Click anywhere to continue" con el reloj a cero. Ver `03_`.
- Menú de partida: Options, Help, Restart, Map, Main Menu, Back. Ver `05_`.
- Tutorial de Forest 2: cuadros de texto que avanzan con clic y demuestran la táctica de envío. Ver `04_`.
- Propuesta: añadir botón "Mapa" y "Ayuda" al menú de pausa de BattleLands y una sala de trofeos (20 logros) como funcionalidad opcional.

## 4. Lo que NO se midió y por qué
- **Vídeo:** no se grabó ninguno; el control del PC no incluye grabadora y no se arrancó la del sistema.
- **Pruebas controladas de combate, mejoras, torres, establos, armerías, tienda, hechizos, victoria/derrota, 3 mundos restantes, IA:** no se llegaron a hacer. El juego corre en tiempo real mientras se capturan imágenes (cada captura tarda 1–4 s), así que las pruebas exactas requieren pausar entre muestras o grabar vídeo.
- **Velocidad de tropas (A10):** no se midió.
- **Música y efectos (D9):** no evaluados.
- Capturas guardadas en `docs/original-reference/` (ignoradas por git): `01_` a `06_`.

## 5. Segunda sesión: mediciones nuevas y cambios aplicados a BattleLands
Mediciones nuevas (Forest 2, reloj del juego):
- **Producción = capacidad ÷ 20 por segundo** (jugador cap 40 ≈ 2/s; neutral cap 30 ≈ 1.4/s; neutral cap 20 ≈ 1/s). MEDIDO.
- **Mejorar cuesta la mitad de las tropas** (10→5) y sube la capacidad un nivel (10→20); el oro no se gasta. MEDIDO.
- **Capturar da monedas** ("You pillaged 10 coins!") y la choza capturada queda en capacidad 10, con flecha roja de mejora. MEDIDO (1 caso). No aplicado: falta saber el valor general del saqueo.
- **Selección múltiple:** con dos edificios propios seleccionados, cada uno envía la mitad de lo suyo al mismo destino (20 + 10 = 30). MEDIDO.
- **Combate:** 19 contra 13 capturó dejando 6; 30 contra 30 dejó al neutral en 9/30. La resta simple no explica el segundo caso. Sigue sin resolverse. APROX.
- **Velocidad de tropa:** unos 3–4 s para ~220 px de pantalla en una captura de 1456 px de ancho (≈0.04–0.05 anchos de pantalla por segundo, camino curvo). BattleLands ≈0.075. APROX, no cambiado.

Cambios aplicados en `game.js` (verificados con simulación en el navegador):
1. `TYPES`: capacidades `[10,20,30,40]` para casas, torre, establo y armería; producción de casas `0.5/1/1.5/2` y de fortaleza `1/2/3/5` (= capacidad ÷ 20). Establo, armería y torre conservan sus valores estimados.
2. Neutrales generados empiezan llenos (`TYPES[tipo].cap[0]`, ×1.3 en torres) en vez de 4–12 al azar.
3. `drawLabel`: los neutrales también muestran `tropas / capacidad`.
Comprobado: fortaleza +5 tropas en 5 s, casa nivel 2 +5 en 5 s, mejora cuesta 5 con 10 tropas, sin errores de consola.

## 6. Tercera sesión: red de caminos, capturas e IA (Forest 2)
- **Solo se envía a edificios conectados por camino.** Clics sobre un destino no vecino no envían nada; hay que encadenar capturas. MEDIDO. BattleLands ya usa `G.adj`; sin cambio.
- **Capturar un neutral lo deja en capacidad 10 (nivel 1)**, sea cual fuera la capacidad original (20, 30 y 40 observados; también cuando lo captura la IA). Los neutrales del original tienen niveles distintos (en Forest 2: 20, 30, 30, 30 y 40). MEDIDO (4 casos). No aplicado: en BattleLands todos los neutrales son nivel 1 y habría que rediseñar generación y saqueo.
- **Saqueo al capturar:** +~10 monedas con un neutral de 20. Con uno de 30 la cifra no se leyó. No aplicado.
- **Combate:** tres casos más (30 contra 30 → quedan ≈2–3 al neutral; 35 contra 30 → quedan 3 al capturar; 26 contra 30 → quedan ~4) son compatibles con la resta simple con una pequeña ventaja del defensor (≤10 %) o con redondeos. APROX. Sin cambio en `arrive()`.
- **Mejora confirmada otra vez:** 10→20 paga 5, 20→30 paga 10 (la mitad), sube un nivel de capacidad. MEDIDO.
- **IA:** ver filas E1–E3 del checklist. Mejora antes de atacar y su primer objetivo es un neutral, no el jugador. En BattleLands `aiThink` ya mejora cuando está lleno (`game.js` ~línea 434); queda por comprobar si ataca neutrales antes que al jugador.
- Sin medir todavía: torre, establo, armería, tienda, hechizos, victoria/derrota y estrellas (no se terminó el nivel), velocidad de tropa, mundos Desierto/Iceberg/Islas, audio, vídeo.

## 7. Cuarta sesión: ayuda del juego y partida completa de Forest 2
- **Ayuda integrada (3 páginas), leída y resumida con mis palabras:**
  - Atacar: clic en mis edificios y luego en el enemigo. Reforzar: clic en mis edificios y **doble clic** en el edificio amigo. Mejorar: flecha roja sobre el edificio. **Clic derecho deselecciona todo.** MEDIDO (texto).
  - **Armería:** las tropas son el doble de fuertes; se envían tropas normales a la armería para fortalecerlas. **Establo:** caballería al doble de velocidad; se envían tropas normales al establo. **Castillo:** el doble de difícil de atacar y genera oro al doble de ritmo. **Torre:** dispara a enemigos y no genera soldados. MEDIDO (texto); sin probar en combate.
  - Idea de diseño importante: armería y establo parecen ser *estaciones de conversión*: no se dice que produzcan soldados. BattleLands les da producción baja propia (0.35–0.8/s, estimada). Verificar si producen o no antes de cambiar.
- **Oro:** aparecen etiquetas flotantes "+$N" sobre los edificios, así que el oro lo generan los edificios (castillo al doble). El ritmo total observado fue ≈1/s con la base inicial. Aplicación pendiente: BattleLands solo da oro al ganar.
- **Atacar a distancia:** funciona cuando el camino hasta el objetivo pasa solo por edificios propios (cinco edificios enviaron a la vez a un neutral lejano). Corrige la nota de la sección 6: antes no salía nada porque entre medias había un neutral o enemigo. MEDIDO.
- **Capturar a un enemigo (no solo a un neutral) también baja el edificio a capacidad 10** (casa de 30 recuperada pasó a 10/10). MEDIDO.
- **Exceso de capacidad:** un edificio capturado mostró 16/10 y estaba en 10/10 unos 9 s después (decae al menos ~0.7/s). APROX.
- **IA:** en la segunda partida, la IA despertó a los ~90 s, mejoró sus chozas a 20/30/40 y empezó a recapturar mis casas pequeñas mientras yo atacaba. Es agresiva con edificios de capacidad 10.
- **Trofeos:** hay logros con nombre (p. ej. uno por pulsar Restart). Sala de 20 casillas. MEDIDO.
- **No conseguí ganar Forest 2**, así que los niveles con torres, establos y armerías siguen bloqueados y **no se pudieron medir en partida** (alcance, daño y cadencia de torre; producción de establo y armería).
- **Cambio aplicado:** `TYPES.castle.def = 2` (antes 1.5).

## 8. Vídeo del usuario: partida completa de Forest 2 (clip de 2:46, partida de 2:12)
Revisado fotograma a fotograma (cada ~10 s) en el navegador integrado; el vídeo original no se copia al repositorio.
- **Estrategia ganadora:** capturar rápido los dos neutrales cercanos (casa de arriba y casa de la izquierda), **mejorar casi todo al nivel máximo (capacidad 40)** en cuanto se puede, y mandar **ejércitos combinados de 4–5 edificios a la vez** contra un mismo objetivo. Ganó antes de que la IA creciera. La partida terminó a 2:12, mucho mejor que el tiempo a batir (4:39).
- **Pantalla de resultados:** tiempo, mensaje si se bate el "Master's Record" (el "Time to beat" del mapa es ese récord), 930 puntos, y cuatro estadísticas: enemigos destruidos (275), soldados perdidos (433), edificios capturados (11) y perdidos (3). MEDIDO. No se vio el oro final ni las estrellas.
- **Victoria:** al capturar el último edificio del rival (los neutrales ya eran suyos). Animación: espada atravesando la pantalla y escudo con el nombre del perfil. MEDIDO.
- **Oro en vídeo:** el contador subió de 0 a 573 en 2:12 con ~11 capturas (≈1/s más el saqueo por captura). MEDIDO aprox.
- **Cambio aplicado en BattleLands:** la pantalla de victoria/derrota muestra ahora enemigos abatidos, soldados perdidos, edificios capturados y perdidos (`stats()`, `arrive()` y los choques en `update()`). Comprobado en el navegador con un caso calculado a mano (30/20/1/1).
- **Sigue sin medir:** estrellas, oro por nivel, puntos (fórmula de 930), derrota, torres, establos y armerías.

## 9. Evolución visual de los edificios (4 niveles = 3 mejoras)
Regla del original: cada tipo cambia de aspecto en cada una de las 3 mejoras. En BattleLands el nivel 4 se veía igual que el 3 (casas, torres, establos, armería, castillo). Ahora cada nivel es distinto, con dibujo propio por código (no se copian sprites):
- **Casa:** 1 casa → 2 casas y cerca → 3 casas y árbol → 4 casas, puesto de mercado con toldo y farol.
- **Torre:** torre baja → torre alta con plinto → torre con dos torreones → torre mayor con cuatro torreones, muralla con estandartes y brasero.
- **Establo:** 1 cuadra → farol y 2 cuadras → 3 cuadras y trampilla → henil con buhardilla, veleta, grúa y arcos dorados.
- **Armería:** + escudos y estandarte, y en el nivel 4 remate dorado, segundo yunque con fragua.
- **Castillo:** nivel 4 con cúpula dorada en el torreón, rematas doradas y torres extra.
Las banderas de propietario se recolocan por nivel (`Art.flagPos`). Comprobado en hoja de sprites y en partida, sin errores de consola.

Pulido posterior: el establo ahora crece de ancho con cada nivel (54/68/76 px) además de ganar cuadras, y la aldea de nivel 4 agranda las casas laterales y añade una pequeña al fondo, sin amontonar.

## 10. Revisión en internet de los edificios en sus fases avanzadas
Fuentes: vídeos públicos de partidas en YouTube (canal "sipason": niveles de Island 1–3, y una partida de Android en Forest 4), vistos solo como referencia visual y en baja resolución (360p). No se descargó ni se copió ningún recurso al repositorio. Las reseñas web confirman 27 niveles (otros hablan de 45), 5 tipos de edificio y 3 dificultades.
- **Casa (original):** casita redondeada de pared crema con base lavanda, tejado de tejas con aleros curvados hacia arriba, buhardilla puntiaguda con ventana redonda "de ojo", chimenea de bloques crema; en la fase más alta añade un cobertizo lateral. Los tejados llevan el color del dueño. MEDIDO en pantalla propia (Forest 2) y confirmado en vídeos. **Aplicado:** la casa de BattleLands se rehízo con ese estilo, por código.
- **Torre (original):** torre esbelta y alta, de piedra, sobre un peñasco, con una esfera luminosa en la punta, bandas del color del dueño y un círculo rojo de alcance. Capacidades vistas hasta 50/50. **Aplicado:** esfera luminosa en la punta de las torres. La capacidad 50 NO se aplicó (sin verificar si es un quinto nivel o una variante de otro mundo).
- **Castillo (original):** edificio de piedra clara con 3 torretas puntiagudas del color del dueño y puerta en arco; en niveles altos, más torretas. Se vio con capacidad 40/40 y 50/50 en los mundos Forest 4 e Island. Hay que comprobar si el castillo llega a 50 (BattleLands usa 100 en nivel 4, estimado).
- **Establo y armería:** en los vídeos solo se ven como cobertizos pequeños de tablas con pendón rojo y capacidades 10/10 y 20/20; la resolución no permite distinguir el aspecto por nivel ni cuál es cuál. **SIN VERIFICAR.** Se necesita una captura propia (usuario) de uno mejorado.
- **Mapa de Island:** hay hasta 4 bandos a la vez (rojo, azul, verde, amarillo), puentes de madera entre islas y torres neutrales de nivel alto que paran refuerzos. Una guía de un vídeo menciona que los verdes no atacan hasta mejorar 3 edificios.

## 11. Capturas aportadas por el usuario (edificios en fases altas)
Cinco recortes de partida del original, vistos solo como referencia (no se guardan en el repositorio).
- **Establo (lectura probable, no segura):** casita de tejados en capas del color del dueño, torreta pequeña de techo cónico y un pendón alto y puntiagudo con silueta de caballo, más placas con flechas. Aplicado: pendón con caballo (nivel 2+) y torreta (nivel 3+).
- **Armería (fragua):** tejado rojo, chimenea alta y arco de horno encendido al frente, con vigas de madera. Aplicado: brillo en la chimenea de la fragua.
- **Casa en fases altas:** alas de tejado a ambos lados, una pila de monedas junto a la casa y capacidades 40 y 50 (16/50, 8/40).
- **Capacidades:** aparecen 60/50 y 79/50 (exceso sobre la capacidad) y 50 como tope en casas y otros tipos. **Pregunta abierta:** ¿hay un quinto nivel o la capacidad sube por mejoras de la tienda? En Forest 2 el tope fue 40. No se cambió la capacidad.

## 12. Reforzar con doble clic y botón de mejora (aplicado)
Según la ayuda del original: reforzar = clic en tus edificios y doble clic en el edificio amigo; la mejora se hace con una flecha roja sobre el edificio. En BattleLands: doble clic (en menos de 380 ms) sobre un edificio propio manda el % elegido de tropas desde todos los seleccionados hacia él, y una flecha roja sobre cada edificio mejorable (propio, nivel < 4, 6+ tropas) lo mejora al pulsarla. Probado con clics simulados: castillo 40→20 tropas, la torre recibe y sube de nivel 1 a 2.

## 13. Reglas de mejora ajustadas (pedido del usuario)
- Se puede mejorar un edificio cuando sus tropas llegan a la **mitad de su capacidad** (capacidad 30 → desde 15). El coste sigue siendo la mitad de las tropas actuales.
- La mejora **tarda 3 s** (`UPGRADE_TIME`): el coste se paga al empezar, el edificio muestra un anillo de progreso con martillo y sube de nivel al terminar. No se puede mejorar dos veces a la vez.
- Al **conquistar** un edificio (neutral o enemigo) vuelve al nivel 1 y cancela cualquier mejora en curso; el conquistador debe mejorarlo de nuevo (regla medida en el original).
- **Torres:** rediseñadas como atalaya esbelta de uno a tres cuerpos (con bandas del color del dueño y orbe luminoso arriba), sin torreones laterales ni muralla, para no confundirlas con un castillo.
- Probado por simulación: sin mejora con 9 de 10 necesarias, sí con 10; sigue en nivel 2 a los 2 s y sube a nivel 3 a los 3,2 s; con capacidad 30 no mejora a 14 pero sí a 15; capturar un nivel 3 lo deja en nivel 1.

Radio de tiro de la torre: ahora 80 / 105 / 130 / 155 px por nivel (antes 92 + 10 por nivel). Cadencia y daño ya crecían con el nivel. ESTIMADO: el original no se midió en partida.

Selección tras enviar: al mandar tropas (clic, arrastre, clic derecho o doble clic) se deselecciona todo; para enviar más hay que volver a seleccionar los edificios, como en el original. Probado: 2 edificios seleccionados → 2 ejércitos y selección vacía.

## 14. Torres más letales y barra de dominio
- **Cadencia de la torre:** ahora 1,10 s / 0,77 s / 0,54 s / 0,38 s entre disparos por nivel (antes 0,95 → 0,59 s); con el daño por disparo (1 + 0,3 por nivel) la torre de nivel 4 hace ~5 de daño por segundo. ESTIMADO.
- **Barra de dominio:** como en el original, una barra centrada arriba con la proporción de fuerza de cada jugador (tropas + 8 por nivel + ejércitos en marcha; no cuenta neutrales). Los tramos se desplazan suavemente (0,9 s) al capturar o perder edificios. Probado: el azul pasó de 34 % a 71 % al capturar 4 neutrales.

## 15. Cinco niveles por edificio (pedido del usuario)
Todos los tipos suben ahora hasta el **nivel 5** (4 mejoras): capacidad 10/20/30/40/50 (castillo 20/40/60/80/100) y producción = capacidad ÷ 20 (casa 0,5…2,5/s; establo y armería 0,35…0,95/s; castillo 1…5/s). Coincide con los topes de 50 vistos en el original (Island, Forest 4). El nivel 5 tiene dibujo propio: casa con dos cobertizos y tejado dorado, torre con remates dorados y braseros, establo con borde dorado y segundo pendón, armería con espadas doradas y segunda chimenea, castillo con almenas doradas y estandartes. Radio de tiro de la torre de nivel 5: 180 px. Probado: todos suben 1→5 y se detienen en 5.

## 16. Ejércitos con un soldado por unidad y flechas de selección
- **Ejércitos:** cada ejército dibuja ahora un soldado (o jinete) por cada unidad, en formación de filas y columnas (hasta 150 dibujados; los jefes de oleada, 24). 49 unidades = 49 figuras; el número sigue debajo. Antes se dibujaban como máximo 8.
- **Flechas de selección:** dos flechas doradas que botan a los lados de cada edificio seleccionado (o del que se arrastra); al pasar el ratón sobre otro edificio se dibuja la ruta punteada animada desde cada edificio seleccionado, con punta de flecha, anillo y flecha bajando sobre el objetivo (verde si es tuyo, roja si es enemigo o neutral).

## 17. Regeneración más lenta (pedido del usuario)
La producción medida en el original (capacidad ÷ 20 por segundo) hacía casi imposible conquistar edificios de nivel alto en BattleLands (un castillo nivel 5 con defensa ×2 recuperaba 5 tropas/s). Se añadió `PROD_SCALE = 0.5`: toda la producción se reduce a la mitad (castillo nivel 5: 2,5/s; casa nivel 3: 0,75/s). Es una desviación consciente de lo medido; para volver al valor del original basta poner `PROD_SCALE = 1`. Las tablas `prod` de cada tipo siguen con los valores medidos.

Formación: los soldados marchan en fila siguiendo el camino detrás del líder (1 de frente hasta 20 unidades, 2 hasta 60, 3 hasta 120, 4 por encima), y salen del edificio uno tras otro. Función `armyPointAt`.

## 18. Selección por arrastre
Mantener pulsado un edificio propio y pasar el ratón sobre otros edificios propios los suma a la selección; al soltar sobre un edificio, todos los seleccionados atacan (o refuerzan, si el destino es propio). Soltar en terreno vacío deja seleccionados los que se recorrieron. Probado: arrastre desde 1 edificio sobre 2 más hasta un neutral → 3 ejércitos.

## 19. Pantalla completa, caminos y menús
- El ancho del mundo se adapta a la proporción de la ventana al empezar cada partida (840–1400 de ancho, alto fijo 640), así el mapa llena el navegador sin barras. Ancho mínimo 900 px y alto mínimo 560 px (por debajo aparece scroll).
- Caminos: Bézier cúbica con curvas en S (`edgeBez` en art.js) en vez de una sola curva suave.
- Menú de pausa (botón Menu o Esc sin selección): reanudar, reiniciar, opciones, cómo jugar, abandonar. Opciones (también en el menú principal): volumen, calidad gráfica, flechas de selección, velocidad inicial y pantalla completa; se guardan en localStorage.

## 20. Árboles dinámicos
Los árboles (frondoso, grande, pino y palmera) ya no van en la capa de fondo: cada uno se pinta una vez en un sprite (copa de lóbulos irregulares en tres capas, hojas sueltas, tronco con raíces y ramas) y se dibuja cada fotograma con un balanceo suave (`Art.drawTrees`, apagado en calidad baja). Los árboles grandes ya no se colocan delante de la cascada.

Cruces de caminos: el dibujo pasó de "camino por camino" a una pasada por capa (borde, relleno ×2, centro) para todos los caminos a la vez, con un solo trazo por capa, así el borde oscuro de un camino ya no queda sobre el relleno de otro.

## 21. Agua, biomas nuevos y hasta 6 enemigos
- Ríos con profundidad (centro más oscuro, lagunas con fondo), cinco capas de corriente y destellos; cascada con acantilado de estratos, hilos ondulantes, espuma en el borde, ondas en la poza, gotas y niebla.
- Biomas nuevos: **volcán** (islas en un mar de lava, brasas), **glaciar** (islas de hielo), **pantano** (muchas lagunas, luciérnagas y niebla) y **valle de cerezos** (pétalos). El campo `sea` de cada bioma indica que es de islas; `boats` activa los barcos. Aparecen en escaramuza, en el bioma aleatorio y en varios niveles de campaña.
- Hasta **6 enemigos** (7 colores de reino) en escaramuza y rey de la colina; el número de edificios sube solo para que quepan (mínimo 2×enemigos+8). Últimos niveles de Iceberg e Islas con 4 y 5 enemigos.

## 22. Supervivencia: condición de victoria
Antes era infinita y conquistar todo no terminaba la partida. Ahora se gana al poseer todos los edificios sin ejércitos de la horda en pie; la pantalla final muestra la oleada alcanzada. Si caes, sigue guardándose la mejor oleada. El contador de oleada muestra también 🏁 edificios conquistados/total.

## 23. Ríos, cascada, lagos y mares (segunda pasada)
- Ríos con meandros marcados, orillas irregulares y ancho variable (`riverGeom`/`riverPoly`/`riverLane` en art.js); la corriente se dibuja en carriles paralelos que siguen las curvas, sin líneas rectas.
- Cascada de dos saltos sobre un peñasco irregular, con repisa, poza con rocas, espuma, ondas, gotas y niebla.
- Lagos (algunos grandes) y un mar en un borde del mapa: `generateMap` reserva la franja de mar (`G.sea`) para que ningún edificio caiga dentro; el 70 % de los mapas de tierra la tienen.
