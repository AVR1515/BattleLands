# Lista de fidelidad (qué medir en el original)

Para cada fila: **Original** = lo medido en el juego real (vacío = sin verificar). **BattleLands** = valor actual. Al verificar, copia el valor al código y a `GAME_DESIGN.md` y cambia la etiqueta a [CONFIRMADO].
Cómo medir: tiempos con cronómetro del sistema o contando en vídeo; píxeles sobre capturas a resolución conocida (anota la resolución de la ventana del original).

## A. Reglas y números
| # | Qué medir | BattleLands hoy | Original |
|---|---|---|---|
| A1 | Tropas iniciales del jugador y de cada rival en nivel 1 | castillo 20 | |
| A2 | Capacidad por nivel de cada edificio (casas, fortaleza, torre, establo, armería) | 10/20/30/50 y 20/40/60/100 | |
| A3 | Producción por segundo por tipo y nivel (cuenta unidades en 30 s sin enviar nada) | ver `TYPES` | |
| A4 | Nº de niveles de mejora por edificio y qué cuesta cada uno | 4 niveles, mitad de tropas | |
| A5 | Tropas mínimas para poder mejorar | 6 | |
| A6 | Fracción enviada por clic (¿siempre mitad? ¿hay selector?) | 50 % + selector | |
| A7 | Qué pasa con el exceso sobre la capacidad | decae 1/s | |
| A8 | Bono de defensa de la fortaleza | ×1.5 | |
| A9 | Torre: alcance (px y relativo al sprite), cadencia, daño, qué ve el jugador al disparar | 92 px, 0.95 s, 1 | |
| A10 | Velocidad de una tropa a pie (px/s o tiempo para cruzar un camino de longitud conocida) | 75 px/s | |
| A11 | Establo: factor de velocidad exacto; ¿son caballos visibles? | ×2 | |
| A12 | Armería: factor de fuerza exacto; ¿cómo se distingue visualmente? | ×2 | |
| A13 | Resolución de combate cuando atacan N contra M (haz 5–6 pruebas controladas y anota N, M, resultado) | atk−def | |
| A14 | Choque de ejércitos enemigos en el camino: ¿ocurre? ¿cómo se resuelve? | sí, por poder | |
| A15 | Tropas que quedan al capturar | (atk−def)/poder | |
| A16 | Tiempo y condición exactos de victoria/derrota | sin edificios | |
| A17 | Umbrales de 1/2/3 estrellas y si hay límite de tiempo por nivel | par×1/1.6 | |

## B. Progresión y economía
| # | Qué medir | BattleLands hoy | Original |
|---|---|---|---|
| B1 | Nº de mundos, niveles por mundo, nombres | 4×9 | |
| B2 | Cómo se desbloquean mundos y niveles | por progreso | |
| B3 | Oro por nivel según dificultad y estrellas | ver `rewardOf` | |
| B4 | Lista completa de la tienda: nombre, efecto, niveles, precio | velocidad, fuerza | |
| B5 | Hechizos/artefactos: nombre, efecto exacto, precio, enfriamiento, cómo se lanzan | 3 hechizos | |
| B6 | Moneda premium (diamantes), si existe | no | |
| B7 | Dificultades: qué cambia exactamente (tropas del rival, IA, oro) | ver `DIFFS` | |
| B8 | Nº de enemigos y colores de los reinos por nivel | 1–3 | |

## C. Mapa y arte
| # | Qué medir | BattleLands hoy | Original |
|---|---|---|---|
| C1 | Resolución/proporción de la vista de juego | 1000×640 lógico (≈1.56:1) | |
| C2 | Nº de edificios por mapa (min/máx) por mundo | 8–20 | |
| C3 | Tamaño en px de cada edificio en pantalla respecto al alto de pantalla | ~90–110 px a 800 px de alto | |
| C4 | Tamaño de un soldado y de un grupo marchando | ver `drawSoldier` | |
| C5 | Ancho del camino, color, textura; ¿hay bordes? | 32 px, tierra | |
| C6 | Cómo se ve cada edificio por nivel (¿cambia el sprite al mejorar?) | cambia detalle/escala | |
| C7 | Indicador de tropas: forma, posición, color por dueño, fuente | píldora bajo edificio | |
| C8 | Colores exactos de los dueños (jugador, rojo, verde, morado…) | azul/rojo/verde/morado | |
| C9 | Paletas por mundo (agua, hierba, arena, nieve) — muestras de color en hex | ver `BIOMES` | |
| C10 | Elementos del escenario por mundo (árboles, rocas, cascadas, puentes, volcanes) | ver `BIOMES` | |
| C11 | Efectos: captura, combate, torre disparando, mejora, hechizos | partículas propias | |
| C12 | Animaciones ambientales (agua, nubes, aves, barcos) | propias | |

## D. Interfaz y flujo
| # | Qué medir | BattleLands hoy | Original |
|---|---|---|---|
| D1 | Menú principal: botones, orden, fondo, logo | menú con demo IA | |
| D2 | Mapa de campaña / selección de niveles: aspecto y flujo | tarjetas por mundo | |
| D3 | Pantalla de briefing previa al nivel | sí | |
| D4 | HUD en partida: elementos, posición, tamaño, iconos | barra superior e inferior | |
| D5 | Cómo se selecciona y envía (clic, arrastre, selección múltiple, selector de %) | ver README | |
| D6 | Pantallas de victoria/derrota, estrellas, recompensa | sí | |
| D7 | Tutorial: pasos y textos | 9 pasos | |
| D8 | Pausa, opciones, sonido, idioma | pausa/sonido | |
| D9 | Música y efectos: cuándo suena cada uno, estilo (describir, no copiar) | sintetizados | |

## E. Comportamiento de la IA
| # | Qué observar | Notas |
|---|---|---|
| E1 | ¿Cuándo ataca el rival por primera vez? (tiempo en cada dificultad) | |
| E2 | ¿Ataca con la mitad igual que el jugador? ¿Mejora edificios? | |
| E3 | ¿Prioriza algún tipo de edificio? ¿Defiende? ¿Se coordina entre varios reinos? | |
| E4 | ¿Los rivales pelean entre sí? | |
