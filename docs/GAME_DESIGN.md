# Diseño del juego (modo Clásico)

Cada dato lleva una etiqueta de confianza:
- **[CONFIRMADO]** lo dicen varias fuentes sobre el original (ver `ORIGINAL_RESEARCH.md`).
- **[ESTIMADO]** lo inferí de comentarios/reseñas o es una decisión mía. Hay que verificarlo contra el original (ver `FIDELITY_CHECKLIST.md`).
- **[PROPIO]** no existe en el original o es una decisión de diseño de BattleLands.

Los valores salen de `game.js` (tablas `TYPES`, `DIFFS`, `SHOP`, `SPELLS`, `WORLDS`, `MISSIONS`). Si cambias un número allí, cámbialo aquí.

## 1. Bucle de juego
- Mapa = grafo de edificios (nodos) unidos por caminos. Cada edificio pertenece a Neutral (0), Jugador (1) o a un rival (2–4). **[CONFIRMADO]**
- Clic en un edificio propio y luego en un destino: se envía **la mitad** de las tropas por defecto (selector 25/50/75/100 %). **[CONFIRMADO: mitad]** **[PROPIO: selector]**
- Las tropas marchan por los caminos (pathfinding Dijkstra por nodos). Si llegan a un edificio enemigo/neutral con más fuerza que su defensa, lo capturan. **[CONFIRMADO]**
- Los edificios propios generan tropas solos hasta su capacidad. Lo que sobra de la capacidad se pierde (en BattleLands decae 1/s). **[CONFIRMADO: se pierde]** **[ESTIMADO: forma exacta]**
- Gana quien deja a los rivales sin edificios. Estrellas según tiempo (par por nivel). **[CONFIRMADO: estrellas por tiempo]** **[ESTIMADO: umbrales]**

## 2. Edificios (`TYPES`)
| Tipo | Nombre | Produce (tropas/s por nivel 1–4) | Capacidad (nivel 1–4) | Defensa | Especial |
|---|---|---|---|---|---|
| castle | Fortaleza | 1.0 / 2.0 / 3.0 / 5.0 | 20 / 40 / 60 / 100 | ×2 | Defensa ×2 **[CONFIRMADO: ayuda del original]**; producción = capacidad ÷ 20 **[CONFIRMADO]**; capacidades de castillo **[ESTIMADO]** |
| village | Casas | 0.5 / 1.0 / 1.5 / 2.0 | 10 / 20 / 30 / 40 | ×1 | Genera soldados. Capacidades 10/20/30/40 y producción = capacidad ÷ 20 por segundo **[CONFIRMADO: medido en el original]** |
| tower | Torre | 0 | 10 / 20 / 30 / 50 | ×1 | No genera. Aloja tropas y dispara a ejércitos enemigos en su radio **[CONFIRMADO]** |
| stable | Establo | 0.35 / 0.5 / 0.65 / 0.8 | 10 / 20 / 30 / 50 | ×1 | Tropas enviadas desde aquí van al **doble de velocidad** **[CONFIRMADO]** |
| armory | Armería | 0.35 / 0.5 / 0.65 / 0.8 | 10 / 20 / 30 / 50 | ×1 | Tropas enviadas desde aquí tienen **doble de fuerza** **[CONFIRMADO]** |

- Generación de mapas: ~14 % torres, 9 % establos, 9 % armerías, resto casas; los jugadores empiezan en una fortaleza. **[PROPIO]**
- Torre: radio `92 + 10·(nivel−1)` px; dispara 1 vez cada `0.95 − 0.12·(nivel−1)` s, daño `1 + 0.3·(nivel−1)` tropas por disparo. Muestra su círculo de alcance. **[CONFIRMADO: dispara y círculo]** **[ESTIMADO: números]**
- Velocidad base de ejército: 60 px/s en un mapa lógico de 1000×640 (antes 75; pedido del usuario: ejércitos algo más lentos). **[ESTIMADO]**. Escala de edificios: 0.66 + 0.06 por nivel (antes 0.84 + 0.08).

## 3. Mejoras
- Mejorar un edificio cuesta **la mitad de sus tropas actuales** (no oro). Requiere ≥ 6 tropas. Máx. nivel 4. **[CONFIRMADO: cuesta tropas]** **[ESTIMADO: "mitad" exacto y niveles]**
- Mejorar sube capacidad, producción y tamaño visual (`0.84 + 0.08·(nivel−1)`).

## 4. Combate
- Ataque = `tropas × poder` (poder ×2 si salió de una armería, ×`strLv` de la tienda). Defensa = `tropas defensoras × defensa del edificio`.
- Si ataque > defensa: captura; quedan `(ataque − defensa)/poder` tropas. Si no: el defensor queda con `(defensa − ataque)/defensa`.
- Dos ejércitos enemigos que se cruzan en un camino pelean comparando poder. **[ESTIMADO]**

## 5. Dificultades (`DIFFS`)
Teniente / Coronel / General **[CONFIRMADO: nombres]**. Multiplicador de oro por victoria: ×1 / ×1.6 / ×2.4 **[ESTIMADO: "más oro en dificultad alta" confirmado]**. La IA cambia en: tiempo entre decisiones, margen de superioridad exigido, reserva defensiva, periodo de gracia inicial. **[PROPIO]**

## 6. Economía y tienda
- Oro por segundo de partida: +0,5/s con tope de 150 por partida (`GOLD_RATE`, `GOLD_CAP`); minas aparte.
- Oro al terminar niveles: `round((20 + 4·índice) × multiplicador)` × `(0.75 + 0.25·estrellas)`; repetir un nivel ya ganado paga 30 %. **[ESTIMADO]**
- Oro inicial 150. **[PROPIO]**
- Tienda (`SHOP`): Velocidad (+12 %/nivel, 5 niv.), Fuerza (+10 %, 5), Reclutamiento (+5 % producción, 5), Murallas de piedra (+5 % defensa, 4), Guardia de honor (+3 soldados iniciales, 4), Maestro de hechizos (−8 % costo, 4). ≈21 000 de oro en total. **[CONFIRMADO: existen mejoras de velocidad/fuerza]** **[ESTIMADO: valores]**
- Provisiones (`PROVS`): consumibles de 5 batallas (tambores +20 % velocidad, pergaminos −30 % hechizos, reclutas +15 % producción). Estandartes (`SKINS`): colores de reino cosméticos, 400 de oro.
- Hechizos (`SPELLS`), enfriamiento 15 s: Ojo maligno 60 (edificio enemigo pierde la mitad), Meteorito 100 (daña zona), Frenesí 50 (producción ×2 durante 20 s). **[CONFIRMADO: existen hechizos/artefactos, "evil eye"]** **[ESTIMADO: efectos y costos]**
- Original: se podían desbloquear mundos con oro/diamantes. BattleLands: se desbloquean por progreso, sin pago. **[PROPIO]**

## 7. Campaña
- 4 regiones × 9 niveles = 36 (`WORLDS`, `MISSIONS`): Bosque, Desierto, Iceberg, Islas. **[CONFIRMADO: 4 regiones; nº de niveles ESTIMADO]**
- Nivel `n` (edificios) = `8 + j + 3·mundo`; enemigos 1–3 según mundo/nivel; `par = 90 + 12n + 45·enemigos` s. **[PROPIO]**
- Límite de tiempo por nivel (existía en el original): **no implementado**.

## 8. Otros modos (BattleLands, no existen en el original) **[PROPIO]**
Escaramuza, Supervivencia (oleadas), Rey de la Colina, Reto diario (semilla por fecha), Conquista del Reino (meta-mapa por turnos de 12 regiones). Corren con las mismas reglas clásicas.

## 9. IA
Una instancia por reino. Cada `think` segundos evalúa objetivos con valor por tipo (`castle 3, stable/armory 2.1, village 1.6, tower 1.4`), concentra fuerzas de varios edificios, deja reserva (`keep`) y mejora edificios al 90 % de capacidad sin amenaza. **Presión:** a partir de `grace + 60 s` el margen exigido y la reserva bajan progresivamente (hasta ×0.4 en 180 s, margen mínimo 0.85) para evitar tablas eternas. Parámetros por dificultad (`DIFFS`): Teniente think 3.5 s / margen 1.7 / reserva 0.3 / gracia 60 s; Coronel 2.2 / 1.45 / 0.22 / 40; General 1.0 / 1.45 / 0.12 / 15. Todo **[PROPIO]**; el comportamiento real de la IA del original sigue sin medirse.

## 10. Interfaz
HUD superior: Menu · nombre de misión · reloj · oro (cartera) · pausa · velocidad · sonido. Inferior: Enviar 25/50/75/100 %, panel de info del edificio, Todo, Mejorar. Columna de hechizos a la derecha. Barra de poder (proporción de edificios por dueño) en el borde inferior. **[PROPIO; la disposición exacta del original está sin verificar]**
