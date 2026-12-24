# Lista de fidelidad (qué medir en el original)

Para cada fila: **Original** = lo medido en el juego real (vacío = sin verificar). **BattleLands** = valor actual. Al verificar, copia el valor al código y a `GAME_DESIGN.md` y cambia la etiqueta a [CONFIRMADO].
Cómo medir: tiempos con cronómetro del sistema o contando en vídeo; píxeles sobre capturas a resolución conocida (anota la resolución de la ventana del original).

## A. Reglas y números
| # | Qué medir | BattleLands hoy | Original |
|---|---|---|---|
| A1 | Tropas iniciales del jugador y de cada rival en nivel 1 | castillo 20 | Forest 2: jugador (rojo) 40/40; rival (verde) 40/40 + dos chozas 10/10; neutrales de 20, 30, 30, 30 y 40. Los edificios empiezan LLENOS (tropas = capacidad). Medido, ver 03_. |
| A2 | Capacidad por nivel de cada edificio (casas, fortaleza, torre, establo, armería) | 10/20/30/50 y 20/40/60/100 | Capacidades vistas: 10, 20, 30 y 40; no hay 50. Una choza capturada pasó de cap 10 a cap 20 al mejorarla. Aplicado: cap [10,20,30,40]. Torres, establos y armerías: SIN VERIFICAR. Medido parcial, ver 03_. |
| A3 | Producción por segundo por tipo y nivel (cuenta unidades en 30 s sin enviar nada) | ver `TYPES` | Producción = capacidad ÷ 20 por segundo: cap 40 jugador ≈2/s (32,34,36,38,40 en muestras de 1 s), neutral cap 30 ≈1.4/s (9→16 en 5 s), neutral cap 20 ≈1/s. Aplicado en TYPES (castle y village). Establo, armería y torre: SIN VERIFICAR. Medido. |
| A4 | Nº de niveles de mejora por edificio y qué cuesta cada uno | 4 niveles, mitad de tropas | Mejorar cuesta la MITAD de las tropas actuales (10→5) y sube la capacidad un nivel (10→20); no gasta oro. Al capturar una choza de 20 quedó en cap 10 y mostró una flecha roja de mejora. Medido. |
| A5 | Tropas mínimas para poder mejorar | 6 | |
| A6 | Fracción enviada por clic (¿siempre mitad? ¿hay selector?) | 50 % + selector | Al enviar sale exactamente la mitad: 40/40 → 20/40 (dos veces). Selección: clic en el edificio propio y clic en el objetivo. Medido, ver 04_. |
| A7 | Qué pasa con el exceso sobre la capacidad | decae 1/s | |
| A8 | Bono de defensa de la fortaleza | ×2 (antes ×1.5) | La ayuda del juego dice que el castillo es el doble de difícil de atacar. Aplicado en TYPES.castle.def = 2. Medido (texto de ayuda, no probado en combate). |
| A9 | Torre: alcance (px y relativo al sprite), cadencia, daño, qué ve el jugador al disparar | 92 px, 0.95 s, 1 | La ayuda dice que la torre dispara a los combatientes enemigos y no genera soldados. Alcance, cadencia y daño: SIN VERIFICAR. |
| A10 | Velocidad de una tropa a pie (px/s o tiempo para cruzar un camino de longitud conocida) | 75 px/s (BattleLands: 60) | |
| A11 | Establo: factor de velocidad exacto; ¿son caballos visibles? | ×2 | La ayuda dice caballería ×2 de velocidad y que se envían tropas normales AL establo para convertirlas en caballería. Sin probar en partida. |
| A12 | Armería: factor de fuerza exacto; ¿cómo se distingue visualmente? | ×2 | La ayuda dice soldados ×2 de fuerza y que se envían tropas normales A la armería para volverlas más fuertes. Sin probar en partida. |
| A13 | Resolución de combate cuando atacan N contra M (haz 5–6 pruebas controladas y anota N, M, resultado) | atk−def | Pruebas: 19 vs 13 capturó con 6 restantes; 30 vs 30 dejó al neutral en 9/30 y no lo capturó (los grupos llegan por separado); 20 vs 20 no capturó; el contador del neutral pasó 20→9→14→20. No parece una simple resta atk-def. Resolución exacta SIN VERIFICAR (faltan pruebas con otras cantidades). Medido, parcial. |
| A14 | Choque de ejércitos enemigos en el camino: ¿ocurre? ¿cómo se resuelve? | sí, por poder | |
| A15 | Tropas que quedan al capturar | (atk−def)/poder | Caso medido: 19 atacantes contra 13 defensores dejaron 6/10 al capturar, y la captura dio "You pillaged 10 coins!". Medido (1 caso). |
| A16 | Tiempo y condición exactos de victoria/derrota | sin edificios | Victoria al capturar el último edificio rival (Forest 2, partida del usuario: 2:12, con los neutrales ya capturados). Derrota: SIN VERIFICAR. Medido en vídeo. |
| A17 | Umbrales de 1/2/3 estrellas y si hay límite de tiempo por nivel | par×1/1.6 | Cada nivel guarda 3 récords de tiempo (uno por dificultad) y muestra "Time to beat" (Forest 2: 00:04:39 en la primera). Hay cronómetro en el HUD. Umbrales de estrellas: SIN VERIFICAR. Medido parcial, ver 02_. |

## B. Progresión y economía
| # | Qué medir | BattleLands hoy | Original |
|---|---|---|---|
| B1 | Nº de mundos, niveles por mundo, nombres | 4×9 | Mapa de Bosque con ruta de ~10 niveles ("Forest 2" visible). Resto de mundos y nombres: SIN VERIFICAR. Ver 02_. |
| B2 | Cómo se desbloquean mundos y niveles | por progreso | Un nivel completado muestra estrella; los no jugados salen como "?". Desbloqueo de mundos: SIN VERIFICAR. Ver 02_. |
| B3 | Oro por nivel según dificultad y estrellas | ver `rewardOf` | Oro en partida: +1 por segundo desde 0 mientras corre el reloj (5 a los 9 s, 15 a los 19 s, 115 a 1:57). Puntuación acumulada del perfil: 323. Oro por nivel y dificultad: SIN VERIFICAR. |
| B4 | Lista completa de la tienda: nombre, efecto, niveles, precio | velocidad, fuerza | SIN VERIFICAR. El icono del cáliz del mapa NO es la tienda: abre una sala de trofeos con 20 casillas (1 desbloqueada). Ver 06_. |
| B5 | Hechizos/artefactos: nombre, efecto exacto, precio, enfriamiento, cómo se lanzan | 3 hechizos | |
| B6 | Moneda premium (diamantes), si existe | no | |
| B7 | Dificultades: qué cambia exactamente (tropas del rival, IA, oro) | ver `DIFFS` | Hay 3 dificultades por nivel (3 filas de récord). Qué cambia: SIN VERIFICAR. |
| B8 | Nº de enemigos y colores de los reinos por nivel | 1–3 | Forest 2: 1 rival (verde) y neutrales grises. Colores: jugador ROJO, rival VERDE, neutral GRIS (en BattleLands el jugador es azul). Medido, ver 03_. |

## C. Mapa y arte
| # | Qué medir | BattleLands hoy | Original |
|---|---|---|---|
| C1 | Resolución/proporción de la vista de juego | 1000×640 lógico (≈1.56:1) | Pantalla completa 16:9 (capturas de 1456×819 escaladas); mapa a pantalla completa con HUD superpuesto. Medido, ver 03_. |
| C2 | Nº de edificios por mapa (min/máx) por mundo | 8–20 | |
| C3 | Tamaño en px de cada edificio en pantalla respecto al alto de pantalla | ~90–110 px a 800 px de alto | |
| C4 | Tamaño de un soldado y de un grupo marchando | ver `drawSoldier` | |
| C5 | Ancho del camino, color, textura; ¿hay bordes? | 32 px, tierra | |
| C6 | Cómo se ve cada edificio por nivel (¿cambia el sprite al mejorar?) | cambia detalle/escala | |
| C7 | Indicador de tropas: forma, posición, color por dueño, fuente | píldora bajo edificio | Etiqueta rectangular redondeada bajo el edificio con "tropas / capacidad"; fondo rojo (jugador), verde (rival) o gris (neutral); texto blanco. Medido, ver 03_. |
| C8 | Colores exactos de los dueños (jugador, rojo, verde, morado…) | azul/rojo/verde/morado | Rojo = jugador, verde = rival, gris = neutral. Medido, ver 03_. |
| C9 | Paletas por mundo (agua, hierba, arena, nieve) — muestras de color en hex | ver `BIOMES` | |
| C10 | Elementos del escenario por mundo (árboles, rocas, cascadas, puentes, volcanes) | ver `BIOMES` | |
| C11 | Efectos: captura, combate, torre disparando, mejora, hechizos | partículas propias | |
| C12 | Animaciones ambientales (agua, nubes, aves, barcos) | propias | |

## D. Interfaz y flujo
| # | Qué medir | BattleLands hoy | Original |
|---|---|---|---|
| D1 | Menú principal: botones, orden, fondo, logo | menú con demo IA | Menú con carteles de madera, escudo con el nombre del perfil y "Change player", versión en la esquina. Ver 01_. |
| D2 | Mapa de campaña / selección de niveles: aspecto y flujo | tarjetas por mundo | Mapa de pergamino con ruta punteada y nodos; panel inferior con nombre, Play y 3 récords; Exit abajo izq.; cáliz (trofeos) arriba dcha.; puntuación arriba izq. Ver 02_. |
| D3 | Pantalla de briefing previa al nivel | sí | Al entrar al nivel se ve el mapa con "Click anywhere to continue" y el reloj en 00:00:00 hasta pulsar. Ver 03_. |
| D4 | HUD en partida: elementos, posición, tamaño, iconos | barra superior e inferior | Arriba izq.: Menu + nombre del nivel; arriba dcha.: cronómetro y oro; abajo centro: barra de fuerza rojo/verde; abajo dcha.: pausa; abajo izq.: "?" ayuda. Ver 03_. |
| D5 | Cómo se selecciona y envía (clic, arrastre, selección múltiple, selector de %) | ver README | Clic en edificio propio (aparece anillo) y clic en destino. Arrastrar no selecciona. Ver 04_. |
| D6 | Pantallas de victoria/derrota, estrellas, recompensa | sí | Victoria: animación de espada y escudo con "Victory!" y luego un cuadro con tiempo, aviso si se superó el "Master's Record" (tiempo a batir 4:39), puntos (930) y cuatro cifras: enemigos destruidos 275, soldados perdidos 433, edificios capturados 11, edificios perdidos 3. Estrellas y oro: no se vieron. Aplicado en BattleLands: las cuatro cifras. Medido en vídeo. |
| D7 | Tutorial: pasos y textos | 9 pasos | Forest 2 tiene tutorial por pasos (clic en el cuadro avanza): seleccionar edificio, enviar al enemigo, volver a seleccionar rápido para enviar más. Ver 04_. |
| D8 | Pausa, opciones, sonido, idioma | pausa/sonido | Menú de partida: Options, Help, Restart, Map, Main Menu, Back. Ver 05_. |
| D9 | Música y efectos: cuándo suena cada uno, estilo (describir, no copiar) | sintetizados | SIN VERIFICAR: no se evaluó el audio en esta sesión. |

## E. Comportamiento de la IA
| # | Qué observar | Notas |
|---|---|---|
| E1 | ¿Cuándo ataca el rival por primera vez? (tiempo en cada dificultad) | Forest 2 (dificultad 1ª): la IA se mantuvo quieta durante el tutorial; al acabar, primero MEJORÓ sus 3 edificios a capacidad 40 en ~40 s y su primer ataque fue unos 90 s después. Otras dificultades: SIN VERIFICAR. Medido, 1 nivel. |
| E2 | ¿Ataca con la mitad igual que el jugador? ¿Mejora edificios? | Sí mejora (10→20→30→40, pagando la mitad de sus tropas) y lo hace antes de atacar. Ataca con grupos de ~28–30 tropas. Medido. |
| E3 | ¿Prioriza algún tipo de edificio? ¿Defiende? ¿Se coordina entre varios reinos? | Primer objetivo: el neutral más fuerte y cercano (el de 40), no al jugador; al capturarlo quedó en capacidad 10. Después atacó una casa mía. Defensa y coordinación: SIN VERIFICAR. Medido, 1 nivel. |
| E4 | ¿Los rivales pelean entre sí? | SIN VERIFICAR (Forest 2 solo tiene 1 rival). |
