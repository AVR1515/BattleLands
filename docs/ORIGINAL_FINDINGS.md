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
