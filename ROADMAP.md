# BattleLands — Roadmap

Juego de estrategia casual en tiempo real, ambientado en la Edad Media: conquista de territorio, gestión ligera de recursos y batallas contra reyes rivales. **Web-based** (HTML5 Canvas + JavaScript puro): sin game engine, sin dependencias, sin paso de build. Corre en cualquier navegador, incluso en PCs y móviles modestos.

> BattleLands es un juego original. Toma del género (conquista de territorio en tiempo real) la idea general, pero tiene su propio nombre, arte, reglas y contenido.

## Principios técnicos

- **Cero dependencias**: `index.html` + `style.css` + `game.js`. Se abre con doble clic o se sirve con cualquier servidor estático.
- **Rendimiento primero**: Canvas 2D, ~20 nodos por mapa, territorio en baja resolución cacheado. Debe mantener 60 FPS en hardware viejo.
- **Simulación separada del render**: la lógica (`update`) no depende del dibujo, así que luego se podrá hacer multijugador, replays y tests automáticos.
- **Datos, no código**: tipos de edificio, misiones y modos se definen en tablas (`TYPES`, `MISSIONS`, `MODES`) para añadir contenido sin tocar el motor.
- **Mobile friendly**: pointer events (mouse + touch), UI responsiva.

---

## Fase 0 — Fundamentos ✅
- [x] Repositorio, estructura de archivos, loop de juego con timestep fijo.
- [x] Canvas escalable (fit a la ventana, soporte HiDPI).
- [x] Menú principal y navegación entre pantallas.

## Fase 1 — Juego base (MVP) ✅
Objetivo: una partida completa jugable de principio a fin.
- [x] Mapas generados por semilla: nodos conectados por caminos (grafo de Gabriel, planar y conexo).
- [x] 5 tipos de edificio: Castillo, Aldea, Granja, Mina, Torre (producción de tropas, oro y defensa distintos).
- [x] Tropas que se generan solas y marchan por los caminos (con pathfinding multi-salto).
- [x] Combate: ataque vs. guarnición con bonus defensivo, y choque de ejércitos en el camino.
- [x] Territorio coloreado por dueño.
- [x] Recursos: oro global + mejora de edificios (nivel 1–3).
- [x] IA enemiga con 3 dificultades (coordina ataques desde varios nodos, mejora edificios).
- [x] Controles: click/tap, arrastrar, multi-selección, % de tropas a enviar, click derecho para reforzar, atajos de teclado.
- [x] Campaña de 8 misiones con progresión, estrellas y guardado en `localStorage`.
- [x] Modo Escaramuza (mapa aleatorio configurable).
- [x] Pausa, velocidad x1/x2/x3, sonidos sintetizados (WebAudio, sin archivos).

## Fase 2 — Pulido del núcleo
- [x] Tutorial interactivo: mapa fijo, 9 pasos que detectan tus acciones, resaltado de botones y edificios, opción de omitir.
- [x] Animaciones: chispas y polvo en combate, flash y sacudida al ser atacado, confeti y anillo al capturar, números de bajas, soldados que caminan, banderas ondeando, humo en aldeas, sombras de nubes.
- [x] Arte procedural v1: agua animada, isla con costa/arena/acantilado, vegetación, edificios con detalle por nivel, bordes de territorio, HUD de madera.
- [x] Ríos sinuosos con corriente animada y puentes de madera donde los caminos los cruzan.
- [x] 4 biomas (praderas, bosque otoñal, desierto, nieve) con paleta, vegetación y clima propios; manantial con cascada animada que da origen a un río.
- [x] Pulido: caminos curvos (los ejércitos los siguen), barcos y gaviotas, placa de color bajo cada edificio, viñeta, pantallas con banners y fondo difuminado.
- [x] Terreno continuo (sin océano) estilo juego real: ríos y lagunas, caminos anchos de tierra, sotobosque denso (helechos, hierba, flores, hongos), árboles gigantes y rocas que enmarcan los bordes, edificios más grandes.
- [ ] Arte v2: animaciones de edificios, puentes con efecto en el juego (puntos de choque), biomas extra (pantano, volcán).
- [ ] Música ambiental y SFX mejorados (cargados bajo demanda).
- [ ] Opciones: volumen, idioma (ES/EN), accesibilidad (daltonismo, tamaño de texto).
- [ ] Balance: telemetría local de partidas para ajustar costos/producción/IA.
- [ ] Ajustes de IA: reforzar frontera, retirada, defensa reactiva, personalidades (agresivo / económico / defensivo).

## Fase 3 — Contenido extra y economía profunda
- [ ] Nuevos edificios: Cuartel (unidades especiales), Muralla, Puerto, Mercado (comerciar recursos).
- [ ] Recursos adicionales: madera/piedra/comida con cadenas de producción simples.
- [ ] Unidades: arqueros, caballería, catapultas (piedra-papel-tijera suave).
- [ ] Héroes con habilidades activas (bonus de ataque, curación, "Gritar a la carga").
- [ ] Hechizos / eventos: peste, tormenta, bendición, mercenarios.
- [ ] Facciones jugables con pasivas únicas (p. ej. Norte: defensa, Desierto: oro, Bosque: velocidad).

## Fase 4 — Nuevos modos de juego (el contenido que el original nunca tuvo)
| Modo | Descripción |
|---|---|
| **Supervivencia** | Oleadas infinitas de enemigos; aguanta lo más posible. Ranking local. |
| **Conquista del Reino** | Meta-mapa estilo Risk: cada victoria conquista una región; las regiones dan bonus permanentes. |
| **Rey de la Colina** | Mantén el castillo central X minutos mientras todos te atacan. |
| **Modo Rogue-lite** | Runs con mejoras aleatorias (cartas/reliquias) y permadeath; meta-progresión entre runs. |
| **Contrarreloj / Desafíos diarios** | Mapa y reglas fijadas por la fecha; puntaje comparable. |
| **Escaramuza avanzada** | Equipos, aliados IA, handicaps, reglas personalizadas (sin torres, oro x2, niebla de guerra). |
| **Niebla de guerra** | Solo ves lo que rodean tus edificios; exploración y emboscadas. |
| **Editor de mapas** | Crear, guardar y compartir mapas (exportar/importar JSON o código). |
| **Multijugador asíncrono** | Compartir semilla + resultado para competir por mejor tiempo. |

**Hecho en Fase 4:** ✅ Supervivencia (oleadas con jefes cada 5, récord local) · ✅ Rey de la Colina (trono central, tiempo configurable) · ✅ Desafío diario (mapa por fecha, racha y botón para compartir resultado). ✅ Conquista del Reino (meta-mapa de 12 regiones por turnos, bonos permanentes, IA rival, guardado). **Pendiente:** Rogue-lite, Niebla de guerra, Editor de mapas, Escaramuza avanzada.

## Fase 5 — Multijugador
- [ ] Hot-seat 2 jugadores local (mismo dispositivo).
- [ ] Multijugador online con WebSocket/WebRTC (simulación determinista + lockstep o servidor autoritativo).
- [ ] Lobbies, códigos de sala, reconexión.
- [ ] Ranking y partidas con amigos.

## Fase 6 — Lanzamiento y comunidad
- [ ] PWA (instalable, offline).
- [ ] Empaquetado móvil (Capacitor/TWA) y escritorio (Tauri/Electron) opcional.
- [ ] Hosting estático (GitHub Pages / itch.io).
- [ ] Logros, estadísticas, guardado en la nube opcional.
- [ ] Soporte de mods: misiones y mapas en JSON cargables.
- [ ] Pruebas automáticas de simulación (IA vs IA) para CI y balance.

---

## Orden recomendado de trabajo
1. Fase 1 (hecha) → jugarla y anotar qué se siente mal.
2. Fase 2 (tutorial + pulido) antes de añadir más contenido.
3. Fase 4: Supervivencia y Conquista del Reino primero (más impacto, poco código nuevo).
4. Fase 3 en paralelo, a medida que los modos pidan nuevas mecánicas.
5. Fases 5 y 6 al final.

**Pulido y rendimiento:** ✅ capa base fusionada (agua+tierra+viñeta en un solo blit), agua animada recortada a ríos/lagos, costas a media resolución, tope de resolución interna y calidad automática (baja clima/nubes si los fps caen).

**Rediseño de edificios y tropas:** ✅ sprites detallados (ladrillo, tejas, entramado, postigos, antorchas, vagoneta) integrados al terreno con parche de tierra y vegetación · ✅ edificios más pequeños · ✅ torres con círculo de alcance real y disparo de flechas (único círculo del mapa; se quitó el tinte de territorio) · ✅ tropas más grandes con estandarte y guardias visibles junto a cada edificio.

**Modo Clásico fiel al original (reglas):** ✅ 5 tipos de edificio (fortaleza, casas, torre, establo ×2 velocidad, armería ×2 fuerza) · ✅ mejorar cuesta la mitad de las tropas (capacidades 10/20/30/50, 4 niveles) · ✅ exceso sobre la capacidad se pierde · ✅ oro solo al ganar niveles (×1 / ×1.6 / ×2.4 según Teniente / Coronel / General) · ✅ tienda (velocidad y fuerza de tropas) · ✅ hechizos (Ojo maligno, Meteorito, Frenesí) · ✅ campaña de 36 niveles en 4 regiones (Bosque, Desierto, Iceberg, Islas) · ✅ estrellas por tiempo.
**Pendiente de fidelidad:** bioma volcán, más artefactos, ajuste fino de números con el original, música/sonidos.
**Mapa de campaña en pergamino y orillas suaves:** ✅ ruta serpenteante con nodos ?/★/🔒, panel con dificultades y récord de tiempo por dificultad (`cBest`); orillas de ríos y lagos con degradado, espuma blanda y hierba que se funde con la arena.
**Islas reales:** ✅ bioma Islas con archipiélago, mar con profundidad, olas, destellos, barcos y puentes de madera entre islas.
