# Modos de juego: análisis y decisiones

> Estado actual (v1.16): **10 modos** — 9 individuales + Batalla personalizada (que incluye 6 objetivos). El juego es **solo horizontal**.

Objetivo: que cada modo tenga un propósito claro y que la card del menú Modos lo explique sin abrirla (etiqueta, objetivo, datos rápidos y progreso).

## Reorganización v1.15: modos individuales vs. Batalla personalizada

Criterio: un modo es **individual** si tiene reglas, pantalla o progreso propios (no es la misma partida con otro objetivo). Si solo cambia el objetivo o una opción, va en **Batalla personalizada**.

| Individuales (9) | Por qué |
|---|---|
| Campaña, Expedición, Conquista del Reino | Progresión propia (niveles, run guardada, meta-mapa por turnos) |
| Guerra Mundial | Mapa y mecánica propios (zoom, puertos, barcos) |
| Supervivencia y Asedio | Oleadas contra tu reino (dos variantes en una tarjeta) |
| Desafíos tácticos | Mapas fijos sin producción y con límite de envíos |
| Evento semanal | Cadencia semanal con regla rotativa |
| Duelo local | Dos personas con entrada multitáctil |
| Creador de mapas | Herramienta |
| **Batalla personalizada** | Hub de partidas: Conquista total, Rey de la Colina, Decapitación, Contrarreloj, Ruta de la Seda, Reto por código, Equipos, Imperio, Reserva limitada |

Los antiguos modos Rey de la Colina, Decapitación, Contrarreloj, Ruta de la Seda, Equipos y Reto por código conservan su lógica en el motor (`cfg.mode` = `koth`, `decap`, `timeattack`, `silk`, `teams`, `code`) y se lanzan desde `skirmishScreen` (`modesui.js`). Reglas Imperio/Reserva solo con Conquista, Trono y Decapitación; Equipos solo con Conquista.

## Modos añadidos en v1.14 (archivo `modes2.js`)

| Modo | Etiqueta | Objetivo |
|---|---|---|
| Asedio | Defensa | 10 oleadas contra un castillo amurallado (infantería, jinetes, arietes; gran asalto cada 5). |
| Evento semanal | Cada semana | Regla distinta por semana (`WEEKLY`, rota por número de semana); mapa fijo por semana; bonus de oro y estandarte Evento. |
| Ruta de la Seda | Economía | Oro comercial por minas/aldeas (`silkInc`); meta 1200; conquistar una mina roba hasta 60. |
| Reto por código | Reta a un amigo | Código `BL-seed-en-diff-n-tiempo-checksum`; mismo mapa (la IA no es determinista) y tiempo a batir. |

Ganchos en `game.js`: `m2Init` (newGame), `m2Tick` (update), `m2Info` (HUD), `m2Check` (checkEnd), `m2End` (endGame).

## Catálogo anterior (8)

| Modo | Etiqueta | Objetivo |
|---|---|---|
| Campaña | Historia | 54 niveles en 6 mundos (Bosque, Desierto, Iceberg, Islas, Volcán, Cerezos). Estrellas por rapidez. |
| Expedición | Roguelike | Run de 8 batallas; tras cada victoria se elige 1 de 3 reliquias; si caes termina. Jefes en la 4 y la 8. |
| Supervivencia | Resistencia | Oleadas con tipos distintos (horda, jinetes, blindada, enjambre) y jefe cada 5. Récord de oleada. |
| Rey de la Colina | Territorio | Mantener el trono central N segundos. |

| Conquista del Reino | Estrategia | Meta-mapa por turnos de 12 regiones con bonos permanentes. |
| Guerra Mundial | Gran escala | Archipiélago enorme, puertos y barcos. |
| Batalla personalizada | A tu medida | Partida configurable. Reglas: Clásicas, Imperio o Reserva limitada. |

## Fusiones y eliminaciones

- **Escaramuza** → renombrada **Batalla personalizada** (el nombre anterior no describía que es el modo configurable).
- **Imperio** y **Soldados Limitados** eran la misma partida libre con un conjunto de reglas distinto. Se fusionan en Batalla personalizada como selector "Reglas". Se conserva toda la funcionalidad y se eliminan dos cards casi iguales.
- **Campaña** entra en la lista de Modos (antes solo estaba en el botón Jugar del lobby).
- Se mantienen separados Conquista del Reino y Campaña (uno es meta-mapa por turnos, el otro niveles sueltos) y Rey de la Colina (objetivo distinto: tiempo en el trono).

## Desafío diario: eliminado

Se quitó porque sin ranking global no tenía un objetivo real; la racha y el oro los cubren las misiones diarias del Perfil. Estado anterior:

Implementado: mapa y rivales deterministas por fecha, mejor tiempo del día, racha, estrellas, texto para compartir, recompensa de oro (50 + 10 por día de racha, máx. 100, una vez al día) y tira de 7 días.
No implementado: **ranking global** (requiere servidor); hoy la comparación es compartir el resultado.

## Expedición: reliquias

Estandarte de guerra (+15 % fuerza), Botas aladas (+20 % velocidad), Cuerno de abundancia (+15 % producción), Escudo ancestral (+15 % defensa), Guardia real (+10 soldados), Cofre del tesoro (+60 oro por batalla), Grimorio (hechizos −30 %), Reclutas veteranos (+40 % soldados iniciales), Martillo del herrero (+25 % fuerza, −10 % velocidad).
La run se guarda en `localStorage` (`battlelands.rogue`) y se puede continuar.

## Cámara en todos los mapas
Todos los mapas admiten zoom (rueda, pellizco, +/−, ⌂ = ver todo) y arrastre; en mapas normales se puede mover hasta 90 unidades más allá del borde, donde se ve el terreno reflejado y atenuado. Se quitó el botón de pausa (Menu pausa; Espacio también). La barra de dominio está abajo al centro y el nombre de la partida arriba al centro.
