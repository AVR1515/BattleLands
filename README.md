# BattleLands

Estrategia casual en tiempo real, ambientada en la Edad Media, que recrea las **reglas y la estructura de LandGrabbers** (Nevosoft, 2011): conquistas edificios, tus tropas marchan por los caminos y derrotas a los reinos rivales. Juego web en **JavaScript puro + Canvas 2D**, sin dependencias ni paso de build.

> Objetivo actual: la versión "Clásica" debe ser **fiel al original** (reglas, números, interfaz, estilo visual). Más adelante habrá una versión personalizada con modos y edificios nuevos. El arte es dibujado por código (procedural); no se usan archivos del juego original.

## Jugar
Abre `index.html` en el navegador, o sirve la carpeta:

```bash
python3 -m http.server 8000
```

y entra a http://localhost:8000.

## Controles
- Clic/tap en tus edificios para seleccionarlos (multi-selección), luego clic en un destino para atacar o reforzar. También puedes arrastrar de un edificio a otro.
- Clic derecho sobre un edificio tuyo: reforzar con la selección.
- `Espacio` pausa · `1-4` % de envío · `A` seleccionar todo · `U` mejorar · `F` velocidad · `Q/W/E` hechizos · `Esc` cancelar.

## Qué hay hoy (versión 1.9.0 — ver [CHANGELOG.md](CHANGELOG.md))
- **Campaña con historia**: 54 misiones en 6 regiones (Bosque, Desierto, Iceberg, Islas, Volcán, Cerezos), con diálogos, jefes, mapas que crecen y dificultad progresiva; 3 dificultades (Teniente, Coronel, General) y estrellas por tiempo.
- **13 modos**: Campaña, Expedición (roguelike), Supervivencia, Rey de la Colina, Conquista del Reino, Guerra Mundial, Duelo local (2 jugadores en una pantalla), Equipos, Creador de mapas (con códigos para compartir), Desafíos tácticos (12 puzzles con pista), Decapitación, Contrarreloj y Batalla personalizada (niebla, eventos, reglas).
- Edificios: Fortaleza, Casas, Torre, Establo, Armería (y más en los modos avanzados). Oro al ganar → tienda, hechizos, trofeos y perfil.
- Tutorial interactivo, opciones de sonido/calidad, **modo daltónico**.
- **Instalable y sin conexión** (PWA): todo el juego funciona sin internet.
- Terreno procedural con ríos, puentes y 8 biomas.

## Limitaciones conocidas
- La dificultad de la campaña y de los modos nuevos se ha medido solo con IA; falta ajustarla con jugadores reales.
- Probado en navegador (emulación de iPad); falta probar en un iPad real, el Duelo con dos personas y el editor en táctil.
- No hay multijugador en línea (`requireOnline` ya está preparado para cuando exista).

## Documentación
| Documento | Contenido |
|---|---|
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | Reglas y números exactos del juego, marcando qué es confirmado y qué es estimado |
| [docs/ORIGINAL_RESEARCH.md](docs/ORIGINAL_RESEARCH.md) | Lo que se sabe del LandGrabbers original y de dónde sale |
| [docs/FIDELITY_CHECKLIST.md](docs/FIDELITY_CHECKLIST.md) | Lista de medidas pendientes de verificar contra el original |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Estructura del código, bucle, mapa, IA, render |
| [docs/ART_GUIDE.md](docs/ART_GUIDE.md) | Cómo se dibuja todo (sprites, terreno, biomas) y cómo ajustarlo |
| [docs/TESTING.md](docs/TESTING.md) | Pruebas automáticas (Playwright) y cómo correrlas |
| [docs/DESKTOP_HANDOFF.md](docs/DESKTOP_HANDOFF.md) | Prompt para Claude de escritorio con acceso al juego original |
| [ROADMAP.md](ROADMAP.md) | Fases y modos planeados |

Capturas del estado actual en [docs/screenshots](docs/screenshots).
