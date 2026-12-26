'use strict';
/* BattleLands — estrategia casual en tiempo real. JS puro, sin dependencias. */

// ───────────────────────── Datos ─────────────────────────
function viewW() { return Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0, (document.getElementById('app') || {}).clientWidth || 0); }
function viewH() { // alto real visible: en iPad (PWA) innerHeight a veces es menor que la pantalla y deja una franja sin usar abajo
  const vv = window.visualViewport; let h = Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0, (document.getElementById('app') || {}).clientHeight || 0, vv ? Math.round(vv.height + vv.offsetTop) : 0);
  return h;
}
let W = 1000, H = 640; // el ancho del mundo se adapta a la proporción de la ventana (al empezar cada partida)
function fitWorld() { // ancho del mundo = proporción de la ventana (en táctil sin mínimos)
  const touch = matchMedia('(pointer: coarse)').matches, vw = touch ? viewW() : Math.max(viewW(), 900), vh = touch ? viewH() : Math.max(viewH(), 560);
  const sc = H / 640; W = Math.max(840 * sc, Math.min(1400 * sc, Math.round(H * vw / vh)));
}
function refitWorld() { if (G && G.cfg.world) return; // si la ventana cambia de proporción en plena partida (p. ej. pantalla completa), el mapa se estira en horizontal para llenarla
  const old = W; fitWorld(); if (!G || W === old) return;
  const k = W / old; for (const n of G.nodes) n.x *= k; for (const a of G.armies) if (a.x !== undefined) a.x *= k;
  G.terrDirty = true;
}
const VERSION = '1.14.0'; // versión del juego (ver CHANGELOG.md); se muestra en el menú y en Opciones
const GOLD_RATE = 0.5, GOLD_CAP = 150; // oro por segundo de partida y máximo por partida (sin contar minas)
const OWNER_COLOR = ['#b9a98a', '#3b7dd8', '#d8473b', '#4aa84a', '#9a5bc4', '#e08a2a', '#2fb3b3', '#e060a8'];
const OWNER_NAME = ['Neutral', 'Tú', 'Reino Rojo', 'Reino Verde', 'Reino Púrpura', 'Reino Naranja', 'Reino Turquesa', 'Reino Rosa'];
const TYPES = {
  castle:  { name: 'Fortaleza', prod: [1.0, 2.0, 3.0, 4.0, 5.0],   cap: [20, 40, 60, 80, 100], def: 2.0, info: 'defensa ×2' },
  village: { name: 'Casas',     prod: [0.5, 1.0, 1.5, 2.0, 2.5], cap: [10, 20, 30, 40, 50],  def: 1.0, info: 'genera soldados' },
  mine:    { name: 'Mina de oro', prod: [0.25, 0.4, 0.55, 0.7, 0.85], cap: [10, 20, 30, 40, 50], def: 1.0, info: 'da oro (+0.4/s por nivel) y pocas tropas' }, // solo en modos avanzados
  archers: { name: 'Cuartel de arqueros', prod: [0.3, 0.45, 0.6, 0.75, 0.9], cap: [10, 20, 30, 40, 50], def: 1.0, info: 'dispara rápido a los enemigos cercanos (alcance corto) y genera pocas tropas' }, // modos avanzados
  hospital: { name: 'Hospital', prod: [0.2, 0.3, 0.4, 0.5, 0.6], cap: [10, 20, 30, 40, 50], def: 1.0, info: 'cura a los edificios aliados cercanos y recupera parte de las bajas' }, // modos avanzados
  port:    { name: 'Puerto', prod: [0.4, 0.6, 0.8, 1.0, 1.2], cap: [10, 20, 30, 40, 50], def: 1.0, info: 'único acceso por mar: envía barcos a otras islas' }, // Guerra Mundial
  tower:   { name: 'Torre',     prod: [0, 0, 0, 0, 0],         cap: [10, 20, 30, 40, 50],  def: 1.0, info: 'no genera: aloja tropas y dispara a los enemigos' },
  stable:  { name: 'Establo',   prod: [0.35, 0.5, 0.65, 0.8, 0.95], cap: [10, 20, 30, 40, 50],  def: 1.0, info: 'tus tropas salen a caballo (doble de rápidas)' },
  armory:  { name: 'Armería',   prod: [0.35, 0.5, 0.65, 0.8, 0.95], cap: [10, 20, 30, 40, 50],  def: 1.0, info: 'tus tropas salen con doble de fuerza' },
};
const MAX_LVL = 5;
const ARMY_SPEED = 60; // px/s
const DIFFS = [
  { name: 'Teniente', think: 3.5, margin: 1.7,  goldMul: 1.0, reward: 1.0, stage: 0.95, keep: 0.3,  grace: 60 },
  { name: 'Coronel',  think: 2.2, margin: 1.45, goldMul: 1.0, reward: 1.6, stage: 0.8,  keep: 0.22, grace: 40 },
  { name: 'General',  think: 1.0, margin: 1.45, goldMul: 1.0, reward: 2.4, stage: 0.55, keep: 0.12, grace: 15 },
];
// Campaña como en el original: 4 regiones de 9 niveles. La dificultad se elige al jugar.
const WORLDS = [
  { id: 'bosque',   name: 'Bosque',   biome: 'verde',    alt: { 3: 'pantano', 4: 'sakura', 7: 'pantano' }, icon: '🌲', names: ['Claro del bosque', 'Sendero verde', 'El roble viejo', 'Arroyo claro', 'Colinas altas', 'Cruce de caminos', 'Fortaleza del bosque', 'Noche de lobos', 'El trono verde'] },
  { id: 'desierto', name: 'Desierto', biome: 'desierto', icon: '🏜️', names: ['Primer oasis', 'Dunas ardientes', 'Ruinas de arena', 'Caravana perdida', 'Cañón rojo', 'Tormenta de arena', 'Ciudad dorada', 'Sol de plomo', 'El sultán'] },
  { id: 'iceberg',  name: 'Iceberg',  biome: 'nieve',    alt: { 0: 'glaciar', 5: 'glaciar' }, icon: '🧊', names: ['Banquisa', 'Viento blanco', 'Pico helado', 'Cueva de hielo', 'Ventisca', 'Paso congelado', 'Fortín de escarcha', 'Noche polar', 'Rey del hielo'] },
  { id: 'islas',    name: 'Islas',    biome: 'isla',     alt: { 5: 'volcan', 7: 'glaciar' }, icon: '🏝️', names: ['Playa tranquila', 'Archipiélago', 'Laguna azul', 'Bahía de piratas', 'Arrecife', 'Isla volcánica', 'Puerto fortificado', 'Marea alta', 'Señor de las islas'] },
  { id: 'volcan',   name: 'Volcán',   biome: 'volcan',   alt: { 2: 'desierto', 6: 'glaciar' }, icon: '🌋', names: ['Falda ceniza', 'Río de lava', 'Cráter dormido', 'Forja infernal', 'Tormenta de ceniza', 'Puente de obsidiana', 'Fortaleza ígnea', 'Noche de brasas', 'El rey del fuego'] },
  { id: 'sakura',   name: 'Cerezos',  biome: 'sakura',   alt: { 3: 'pantano', 5: 'pantano', 7: 'verde' }, icon: '🌸', names: ['Jardín del alba', 'Puente rojo', 'Templo flotante', 'Ciénaga de niebla', 'Pétalos al viento', 'Aldea escondida', 'Santuario antiguo', 'Luna de cerezos', 'La emperatriz'] },
];
const MISSIONS = [];
WORLDS.forEach((w, wi) => w.names.forEach((name, j) => {
  const gi = wi * 9 + j, prog = gi / 53, mapScale = gi < 6 ? 1 : +(1 + 0.55 * ((gi - 5) / 48)).toFixed(2); // los primeros mapas son pequeños; después crecen
  const n = Math.round((8 + gi * 0.2) * mapScale * mapScale), enemies = wi >= 4 ? (j < 2 ? 3 : j < 5 ? 4 : j < 8 ? 5 : 6) : wi === 0 ? (j < 4 ? 1 : 2) : wi === 1 ? (j < 3 ? 1 : j < 6 ? 2 : 3) : (j < 2 ? 2 : j < 6 ? 3 : wi === 3 ? 5 : 4);
  MISSIONS.push({ name, world: wi, level: j, biome: (w.alt && w.alt[j]) || w.biome, n, enemies, neutral: +(0.7 + 0.04 * j + 0.05 * wi).toFixed(2), towers: +(0.12 + 0.02 * wi + (j > 5 ? 0.04 : 0)).toFixed(2),
    par: 90 + n * 12 + enemies * 45, seed: 100 * wi + 7 * j + 13, diff: 0, mapScale, prog, bigCastles: Math.floor(gi / 9),
    desc: `${enemies} ${enemies > 1 ? 'ejércitos enemigos' : 'ejército enemigo'} · ${n} edificios${mapScale > 1 ? ' · mapa ' + (mapScale >= 1.35 ? 'enorme' : 'grande') : ''}${j === 8 ? ' · ¡JEFE!' : ''}.` });
}));
// Registro de modos: aquí se enchufarán los modos futuros (ver ROADMAP, Fase 4).
// Desafíos tácticos: generados y verificados con un solucionador (sol = solución registrada [origen, destino, fracción]); min = envíos mínimos comprobados
const PUZZLES = [{"name":"Primer paso","pack":0,"min":3,"map":{"nodes":[{"x":125,"y":303,"type":"castle","owner":1,"lvl":2,"troops":39},{"x":357,"y":228,"type":"armory","owner":0,"lvl":1,"troops":3},{"x":613,"y":377,"type":"village","owner":0,"lvl":1,"troops":9},{"x":875,"y":294,"type":"village","owner":2,"lvl":2,"troops":16},{"x":670,"y":187.10359590873122,"type":"village","owner":0,"lvl":1,"troops":8}],"edges":[[0,1],[1,2],[2,3],[2,4]]},"sol":[[0,1,0.5],[0,2,0.5],[1,3,1]]},{"name":"El relevo","pack":0,"min":3,"map":{"nodes":[{"x":94,"y":283,"type":"castle","owner":1,"lvl":3,"troops":58},{"x":378,"y":302,"type":"armory","owner":0,"lvl":1,"troops":4},{"x":613,"y":213,"type":"village","owner":0,"lvl":1,"troops":6},{"x":897,"y":355,"type":"village","owner":2,"lvl":3,"troops":21},{"x":434,"y":475.1115859374404,"type":"stable","owner":0,"lvl":1,"troops":4}],"edges":[[0,1],[1,2],[2,3],[1,4],[2,4]]},"sol":[[0,1,0.5],[0,2,0.5],[1,3,0.5]]},{"name":"Dos frentes","pack":0,"min":3,"map":{"nodes":[{"x":124,"y":251,"type":"castle","owner":1,"lvl":3,"troops":43},{"x":377,"y":377,"type":"armory","owner":0,"lvl":1,"troops":4},{"x":650,"y":353,"type":"village","owner":2,"lvl":1,"troops":7},{"x":908,"y":239,"type":"castle","owner":2,"lvl":1,"troops":16},{"x":705,"y":520,"type":"village","owner":0,"lvl":1,"troops":10}],"edges":[[0,1],[1,2],[2,3],[2,4],[3,4]]},"sol":[[0,1,0.5],[0,2,0.5],[1,3,1]]},{"name":"Camino largo","pack":0,"min":3,"map":{"nodes":[{"x":111,"y":325,"type":"castle","owner":1,"lvl":3,"troops":44},{"x":362,"y":366,"type":"armory","owner":0,"lvl":1,"troops":3},{"x":627,"y":374,"type":"village","owner":2,"lvl":2,"troops":11},{"x":883,"y":311,"type":"village","owner":2,"lvl":2,"troops":17},{"x":362,"y":520,"type":"village","owner":0,"lvl":1,"troops":10}],"edges":[[0,1],[1,2],[2,3],[1,4],[2,4]]},"sol":[[0,1,0.5],[0,2,1],[1,3,0.5]]},{"name":"Rodeo","pack":1,"min":3,"map":{"nodes":[{"x":120,"y":347,"type":"castle","owner":1,"lvl":3,"troops":59},{"x":363,"y":363,"type":"village","owner":0,"lvl":1,"troops":9},{"x":636,"y":340,"type":"armory","owner":2,"lvl":1,"troops":6},{"x":894,"y":257,"type":"village","owner":2,"lvl":3,"troops":25},{"x":422,"y":520,"type":"village","owner":0,"lvl":1,"troops":7}],"edges":[[0,1],[1,2],[2,3],[1,4]]},"sol":[[0,1,0.5],[0,2,1],[2,3,1]]},{"name":"Golpe doble","pack":1,"min":3,"map":{"nodes":[{"x":112,"y":307,"type":"castle","owner":1,"lvl":3,"troops":56},{"x":385,"y":240,"type":"village","owner":0,"lvl":1,"troops":10},{"x":630,"y":280,"type":"village","owner":0,"lvl":1,"troops":3},{"x":902,"y":304,"type":"village","owner":2,"lvl":2,"troops":14},{"x":676,"y":128.60439906828105,"type":"stable","owner":0,"lvl":1,"troops":6},{"x":612,"y":432.6201637648046,"type":"village","owner":0,"lvl":2,"troops":11}],"edges":[[0,1],[1,2],[2,3],[2,4],[2,5],[3,5]]},"sol":[[0,1,0.5],[0,2,0.5],[1,3,1]]},{"name":"Cadena","pack":1,"min":3,"map":{"nodes":[{"x":127,"y":238,"type":"castle","owner":1,"lvl":3,"troops":56},{"x":362,"y":300,"type":"village","owner":0,"lvl":1,"troops":6},{"x":617,"y":297,"type":"stable","owner":0,"lvl":1,"troops":8},{"x":871,"y":305,"type":"village","owner":2,"lvl":2,"troops":18},{"x":409,"y":450.0775704346597,"type":"village","owner":0,"lvl":1,"troops":8},{"x":397,"y":129.605299429968,"type":"village","owner":0,"lvl":1,"troops":6}],"edges":[[0,1],[1,2],[2,3],[1,4],[1,5]]},"sol":[[0,1,0.5],[0,2,0.5],[1,3,1]]},{"name":"El puente","pack":1,"min":3,"map":{"nodes":[{"x":119,"y":273,"type":"castle","owner":1,"lvl":3,"troops":50},{"x":359,"y":314,"type":"armory","owner":0,"lvl":1,"troops":9},{"x":648,"y":265,"type":"village","owner":0,"lvl":1,"troops":7},{"x":881,"y":305,"type":"village","owner":2,"lvl":2,"troops":19},{"x":318,"y":503.83533104881644,"type":"armory","owner":0,"lvl":1,"troops":6},{"x":386,"y":125.80680607445538,"type":"village","owner":0,"lvl":1,"troops":7}],"edges":[[0,1],[1,2],[2,3],[1,4],[2,4],[1,5]]},"sol":[[0,1,0.5],[0,2,0.5],[1,3,1]]},{"name":"Paciencia","pack":2,"min":3,"map":{"nodes":[{"x":123,"y":225,"type":"castle","owner":1,"lvl":2,"troops":39},{"x":384,"y":372,"type":"stable","owner":0,"lvl":1,"troops":4},{"x":626,"y":238,"type":"armory","owner":2,"lvl":2,"troops":14},{"x":896,"y":242,"type":"village","owner":2,"lvl":2,"troops":12},{"x":667,"y":110,"type":"village","owner":0,"lvl":1,"troops":10},{"x":429,"y":520,"type":"stable","owner":0,"lvl":2,"troops":11}],"edges":[[0,1],[1,2],[2,3],[2,4],[1,5],[2,5]]},"sol":[[0,1,0.5],[0,2,1],[1,3,1]]},{"name":"Corona lejana","pack":2,"min":3,"map":{"nodes":[{"x":104,"y":358,"type":"castle","owner":1,"lvl":3,"troops":43},{"x":375,"y":244,"type":"village","owner":0,"lvl":1,"troops":10},{"x":648,"y":239,"type":"armory","owner":2,"lvl":2,"troops":14},{"x":891,"y":273,"type":"village","owner":2,"lvl":2,"troops":13},{"x":616,"y":110,"type":"armory","owner":0,"lvl":1,"troops":4},{"x":406,"y":407.8712586276233,"type":"stable","owner":0,"lvl":1,"troops":8}],"edges":[[0,1],[1,2],[2,3],[2,4],[3,4],[1,5],[2,5]]},"sol":[[0,1,0.5],[0,2,1],[2,3,1]]},{"name":"Último esfuerzo","pack":2,"min":3,"map":{"nodes":[{"x":105,"y":296,"type":"castle","owner":1,"lvl":2,"troops":36},{"x":384,"y":281,"type":"armory","owner":0,"lvl":1,"troops":3},{"x":611,"y":344,"type":"stable","owner":2,"lvl":1,"troops":6},{"x":886,"y":289,"type":"village","owner":2,"lvl":3,"troops":25},{"x":432,"y":119.95878890529275,"type":"stable","owner":0,"lvl":1,"troops":3},{"x":571,"y":167.5024539101869,"type":"armory","owner":0,"lvl":1,"troops":8}],"edges":[[0,1],[1,2],[2,3],[1,4],[2,4],[2,5]]},"sol":[[0,1,0.5],[0,2,0.5],[1,3,1]]},{"name":"Gran maniobra","pack":2,"min":3,"map":{"nodes":[{"x":121,"y":320,"type":"castle","owner":1,"lvl":3,"troops":56},{"x":386,"y":387,"type":"village","owner":0,"lvl":1,"troops":3},{"x":641,"y":340,"type":"armory","owner":2,"lvl":2,"troops":13},{"x":903,"y":332,"type":"village","owner":2,"lvl":3,"troops":23},{"x":589,"y":177.2804952133447,"type":"stable","owner":0,"lvl":1,"troops":7},{"x":419,"y":520,"type":"armory","owner":0,"lvl":1,"troops":5}],"edges":[[0,1],[1,2],[2,3],[2,4],[3,4],[1,5],[2,5]]},"sol":[[0,1,0.5],[0,2,0.5],[1,3,1]]}];
const MODES = [ // tag = etiqueta corta; goal = qué hay que hacer (se muestra en la card); meta = datos rápidos
  { id: 'campaign', name: 'Campaña', tag: 'Historia', desc: '54 niveles en 6 mundos', goal: 'Conquista todos los edificios enemigos. Ganas estrellas según tu rapidez y desbloqueas el siguiente nivel.', meta: ['1 jugador', '5–10 min'], ready: true },
  { id: 'rogue', name: 'Expedición', tag: 'Roguelike', desc: 'Una run, sin segundas oportunidades', goal: 'Encadena batallas cada vez más duras. Tras cada victoria eliges una reliquia con poderes. Si caes, la expedición termina.', meta: ['1 jugador', 'Run de 8 batallas'], ready: true },
  { id: 'survival', name: 'Supervivencia', tag: 'Resistencia', desc: 'Oleadas y jefes', goal: 'Una horda te ataca en oleadas cada vez más fuertes, con jefes. Aguanta lo máximo posible y bate tu récord.', meta: ['1 jugador', 'Sin final'], ready: true },
  { id: 'koth', name: 'Rey de la Colina', tag: 'Territorio', desc: 'Domina el trono', goal: 'El trono está en el centro del mapa. Conquístalo y mantenlo el tiempo indicado antes que tus rivales.', meta: ['Hasta 6 rivales', '3–6 min'], ready: true },
  { id: 'conquest', name: 'Conquista del Reino', tag: 'Estrategia', desc: 'Mapa de regiones por turnos', goal: 'Elige qué región atacar en un mapa por turnos. Cada región conquistada da bonos permanentes. Unifica los 12 territorios.', meta: ['1 jugador', 'Campaña larga'], ready: true },
  { id: 'mundial', name: 'Guerra Mundial', tag: 'Gran escala', desc: 'Islas, puertos y barcos', goal: 'Un archipiélago enorme: mueve el mapa, conquista puertos y envía barcos para dominar todas las islas.', meta: ['Hasta 3 rivales', '15–30 min'], ready: true },
  { id: 'duel', name: 'Duelo local', tag: '2 jugadores', desc: 'Dos personas, una pantalla', goal: 'Tú (azul) contra un amigo (rojo) en el mismo dispositivo. Cada uno toca sus edificios y luego el objetivo; los dos pueden jugar a la vez. Gana quien elimine al otro.', meta: ['2 jugadores', 'Mismo dispositivo'], ready: true },
  { id: 'teams', name: 'Equipos', tag: 'Cooperativo', desc: '2 contra 2 y 3 contra 3', goal: 'Juegas junto a aliados controlados por la IA contra otro equipo. Los aliados te refuerzan y no te atacan. Gana tu equipo cuando no quede ningún rival.', meta: ['Tú + aliados', '4–8 min'], ready: true },
  { id: 'editor', name: 'Creador de mapas', tag: 'Crea y comparte', desc: 'Diseña tu propio campo de batalla', goal: 'Coloca edificios, únelos con caminos, reparte reinos y tropas, prueba el mapa y guárdalo. Compártelo con un código y úsalo en Batalla personalizada, Duelo, Equipos o Decapitación.', meta: ['Editor táctil', 'Mis mapas'], ready: true },
  { id: 'puzzle', name: 'Desafíos tácticos', tag: 'Ingenio', desc: 'Puzzles de estrategia', goal: 'Mapas fijos sin producción de tropas y con un límite de envíos. Piensa el orden de tus ataques: gana 3 estrellas con el mínimo de envíos.', meta: ['1 jugador', '12 desafíos'], ready: true },
  { id: 'decap', name: 'Decapitación', tag: 'Rey y corona', desc: 'Pierde tu castillo, pierdes todo', goal: 'Cada reino tiene un castillo-rey marcado con una corona. Si cae, ese reino queda eliminado al instante. Protege el tuyo y decapita a los demás.', meta: ['Hasta 6 rivales', '3–6 min'], ready: true },
  { id: 'timeattack', name: 'Contrarreloj', tag: 'Puntuación', desc: 'Conquista lo máximo a tiempo', goal: 'Tienes 60, 90 o 120 segundos. Suma puntos por edificios conquistados, tropas y tiempo sobrante si eliminas a todos. Bate tu récord.', meta: ['1 jugador', '1–2 min'], ready: true },
  { id: 'siege', name: 'Asedio', tag: 'Defensa', desc: 'Defiende tu castillo', goal: 'Tu castillo está amurallado. Resiste 10 oleadas de infantería, jinetes y arietes; cada 5 llega un gran asalto. Si cae, pierdes.', meta: ['1 jugador', '8–12 min'], ready: true },
  { id: 'weekly', name: 'Evento semanal', tag: 'Cada semana', desc: 'Una regla nueva cada lunes', goal: 'Cada semana cambia la regla (meteoros, niebla, caos…). Mismo mapa para todos. Primera victoria semanal: bonus de oro y, con 3, un estandarte exclusivo.', meta: ['3 rivales', '5–10 min'], ready: true },
  { id: 'silk', name: 'Ruta de la Seda', tag: 'Economía', desc: 'Gana quien más comercie', goal: 'Las minas dan oro comercial. El primero en reunir 1200 gana. Conquistar una mina rival le roba oro.', meta: ['Hasta 3 rivales', '5–8 min'], ready: true },
  { id: 'code', name: 'Reto por código', tag: 'Reta a un amigo', desc: 'Mismo mapa, mejor tiempo', goal: 'Crea un reto, gánalo y comparte el código: tu amigo juega el mismo mapa y debe superar tu tiempo.', meta: ['1 jugador', 'Comparte un código'], ready: true },
  { id: 'skirmish', name: 'Batalla personalizada', tag: 'A tu medida', desc: 'Tú pones las reglas', goal: 'Configura rivales, tamaño y bioma del mapa. Añade reglas especiales: Imperio (murallas, minas, hospital) o Reserva limitada.', meta: ['Hasta 6 rivales', 'Reglas a elegir'], ready: true },
];

// Tutorial: mapa fijo y pasos guiados. Cada paso detecta por sí solo que lo hiciste.
const TUTORIAL = {
  name: 'Tutorial', mode: 'tutorial', enemies: 1, diff: 0, passive: true, par: 9999, seed: 5, biome: 'verde',
  map: {
    nodes: [
      { x: 140, y: 320, type: 'castle',  owner: 1, troops: 20 },
      { x: 330, y: 190, type: 'village', owner: 0, troops: 4 },
      { x: 330, y: 450, type: 'village', owner: 0, troops: 4 },
      { x: 540, y: 320, type: 'stable',  owner: 0, troops: 6 },
      { x: 730, y: 190, type: 'tower',   owner: 0, troops: 7 },
      { x: 860, y: 400, type: 'castle',  owner: 2, troops: 14 },
      { x: 700, y: 470, type: 'armory',  owner: 0, troops: 6 },
    ],
    edges: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 6], [4, 5], [6, 5]],
  },
  steps: [
    { text: '¡Bienvenido! Esta es tu <b>fortaleza</b> (azul). Genera soldados sola: el número es su guarnición. <b>Tócala</b> para seleccionarla.', hl: [0], done: (G) => G.selected.has(0) },
    { text: 'Ahora toca las <b>casas grises</b> (neutrales). Se envía la <b>mitad</b> de tus tropas. Si superan a las suyas, ¡son tuyas y empiezan a generar soldados!', hl: [1], done: (G) => G.nodes[1].owner === 1 },
    { text: 'Cambia el porcentaje de envío a <b>100%</b> (botón o tecla 4).', el: '#pctGrp button[data-pct="1"]', done: (G) => G.pct === 1 },
    { text: 'También puedes <b>arrastrar</b>: mantén pulsada tu fortaleza y suéltala sobre las otras casas. (Si falla, espera a tener más tropas.)', hl: [2], done: (G) => G.nodes[2].owner === 1 },
    { text: 'Mejorar un edificio <b>cuesta la mitad de sus tropas</b>, pero sube su capacidad (10→20→30→40→50) y su producción. Pulsa la <b>flecha roja</b> que hay sobre tu fortaleza.', hl: [0], onEnter: (G) => { G.nodes[0].troops = Math.max(G.nodes[0].troops, 20); G.selected = new Set([0]); updateInfo(); }, done: (G) => G.nodes[0].lvl >= 2 },
    { text: 'El <b>establo</b>: las tropas que salen de él cabalgan al <b>doble de velocidad</b>. Selecciona tu fortaleza y toca el establo para tomarlo.', hl: [3], done: (G) => G.nodes[3].owner === 1 },
    { text: 'La <b>torre</b> no genera tropas, pero <b>dispara a los enemigos</b> dentro de su círculo. Tómala (lleva suficientes soldados).', hl: [4], done: (G) => G.nodes[4].owner === 1 },
    { text: 'Pulsa <b>Menu</b> (o la tecla <b>Espacio</b>) para pausar. Úsalo para planear con calma; reanuda desde el menú o con Espacio.', el: '#btnMenu', done: (G) => G.paused },
    { text: '¡Ahora el <b>Reino Rojo</b> despierta! La <b>armería</b> da <b>doble de fuerza</b> a las tropas que salen de ella. Conquista su fortaleza para ganar.', hl: [5], onEnter: (G) => { if (G.paused) togglePause(); G.passive = false; }, done: () => false },
  ],
};

// ───────────────────────── Utilidades ─────────────────────────
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const $ = (s) => document.querySelector(s);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fmtTime = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ───────────────────────── Audio (sintetizado) ─────────────────────────

// ───────────────────────── Generación de mapa ─────────────────────────
function generateMap(opts) {
  const R = rng(opts.seed);
  const pts = [];
  const margin = 55, minD = opts.n > 16 ? 100 : 115;
  const bid = BIOMES[opts.biome] ? opts.biome : BIOME_LIST[(opts.seed || 1) % BIOME_LIST.length], rs = rng((opts.seed || 1) * 13 + 1);
  const sea = !BIOMES[bid].sea && !opts.demo && rs() < 0.7 ? { side: (rs() * 4) | 0, d0: 70 + rs() * 55 } : null; // bahía de mar en un borde; ningún edificio cae en ella
  const seaD = (p) => (!sea ? 1e9 : sea.side === 0 ? p.y : sea.side === 1 ? H - p.y : sea.side === 2 ? p.x : W - p.x);
  let tries = 0;
  while (pts.length < opts.n && tries++ < 20000) {
    const p = { x: margin + R() * (W - 2 * margin), y: margin + 40 + R() * (H - 2 * margin - 80) };
    if (seaD(p) < (sea ? sea.d0 + 90 : 0)) continue;
    if (pts.every((q) => dist(p, q) >= minD)) pts.push(p);
  }
  const nodes = pts.map((p, i) => ({ id: i, x: p.x, y: p.y, type: 'village', lvl: 1, owner: 0, troops: 0 }));
  // Tipos
  for (const nd of nodes) {
    const r = R(), t = opts.towers ?? 0.14;
    nd.type = r < t ? 'tower' : r < t + 0.09 ? 'stable' : r < t + 0.18 ? 'armory' : 'village';
  }
  // Aristas: grafo de Gabriel (planar y conexo)
  const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  let edges = [];
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const dij = d2(nodes[i], nodes[j]);
    let ok = true;
    for (let k = 0; k < nodes.length && ok; k++) if (k !== i && k !== j && d2(nodes[i], nodes[k]) + d2(nodes[k], nodes[j]) < dij) ok = false;
    if (ok) edges.push([i, j, Math.sqrt(dij)]);
  }
  // Quitar caminos muy largos si el grafo sigue conexo
  const connected = (es) => {
    const seen = new Set([0]), st = [0];
    while (st.length) { const c = st.pop(); for (const [a, b] of es) { const o = a === c ? b : b === c ? a : -1; if (o >= 0 && !seen.has(o)) { seen.add(o); st.push(o); } } }
    return seen.size === nodes.length;
  };
  edges.sort((a, b) => b[2] - a[2]);
  for (const e of edges.slice()) {
    if (e[2] < 260) break;
    const rest = edges.filter((x) => x !== e);
    if (connected(rest)) edges = rest;
  }
  const adj = nodes.map(() => []);
  for (const [a, b, l] of edges) { adj[a].push({ to: b, len: l }); adj[b].push({ to: a, len: l }); }

  // Posiciones iniciales: el jugador a la izquierda, rivales lo más lejos posible
  const starts = [];
  const first = nodes.reduce((m, n) => (n.x < m.x ? n : m), nodes[0]);
  starts.push(first);
  while (starts.length < opts.enemies + 1) {
    let best = null, bd = -1;
    for (const nd of nodes) {
      if (starts.includes(nd)) continue;
      const md = Math.min(...starts.map((s) => dist(s, nd)));
      if (md > bd) { bd = md; best = nd; }
    }
    starts.push(best);
  }
  starts.forEach((s, i) => { s.type = 'castle'; s.owner = i + 1; s.troops = 20; if (i > 0 && opts.prog) { s.lvl = 1 + (opts.prog > 0.35) + (opts.prog > 0.7); s.troops = Math.min(TYPES.castle.cap[s.lvl - 1], Math.round(20 + opts.prog * 30)); } }); // el enemigo empieza más fuerte a medida que avanza la campaña
  if (opts.bigCastles) { const far = nodes.filter((nd) => !nd.owner).sort((a, b) => Math.min(...starts.map((s) => dist(b, s))) - Math.min(...starts.map((s) => dist(a, s)))).slice(0, opts.bigCastles); far.forEach((nd) => { nd.type = 'castle'; nd.big = true; }); } // castillos neutrales bien defendidos
  for (const nd of nodes) if (!nd.owner) { // el original: neutrales llenos; algunos ya vienen mejorados (más grandes y más difíciles)
    const r = opts.lvlVar === 0 ? 1 : R(); nd.lvl = r > 0.94 ? 3 : r > 0.72 ? 2 : 1;
    const cp = TYPES[nd.type].cap[nd.lvl - 1]; nd.troops = Math.min(cp, Math.round(cp * (opts.neutral || 1)));
  }
  if (opts.mines) for (const nd of nodes) if (!nd.owner && nd.type === 'village' && R() < opts.mines) nd.type = 'mine'; // minas de oro (Imperio)
  if (opts.archers) for (const nd of nodes) if (!nd.owner && nd.type === 'village' && R() < opts.archers) nd.type = 'archers';
  if (opts.hospitals) for (const nd of nodes) if (!nd.owner && nd.type === 'village' && R() < opts.hospitals) nd.type = 'hospital';
  // Garantizar al menos una granja o aldea cerca de cada castillo
  return { nodes, edges, adj, sea, decor: Array.from({ length: 70 }, () => ({ x: R() * W, y: R() * H, s: 0.7 + R() * 0.8, k: R() < 0.8 ? 0 : 1 })) };
}


// Guerra Mundial: archipiélago enorme. Cada isla tiene su grupo de edificios unidos por caminos; las islas solo se comunican por PUERTOS (rutas marítimas).
function worldMap(cfg) {
  const R = rng(cfg.seed || 1), nIs = Math.max(4, Math.min(9, cfg.islands || 7));
  const centers = []; let sp = 700;
  for (let tr = 0; tr < 9000 && centers.length < nIs; tr++) {
    if (tr && tr % 1500 === 0) sp -= 50;
    const p = { x: 330 + R() * (W - 660), y: 300 + R() * (H - 600) };
    if (centers.every((q) => dist(p, q) >= sp)) centers.push(p);
  }
  const nodes = [], isl = [];
  centers.forEach((ct, ii) => {
    const cnt = 5 + Math.floor(R() * 3), rad = 70 + cnt * 15, ids = [];
    for (let tr = 0; tr < 400 && ids.length < cnt; tr++) {
      const a = R() * 6.283, d = Math.sqrt(R()) * rad, p = { x: ct.x + Math.cos(a) * d, y: ct.y + Math.sin(a) * d * 0.8 };
      if (ids.every((id) => dist(p, nodes[id]) >= 122)) { ids.push(nodes.length); nodes.push({ id: nodes.length, x: p.x, y: p.y, type: 'village', lvl: 1, owner: 0, troops: 0, isl: ii }); }
    }
    const cx = ids.reduce((s, id) => s + nodes[id].x, 0) / ids.length, cy = ids.reduce((s, id) => s + nodes[id].y, 0) / ids.length;
    isl.push({ ids, cx, cy, x: cx, y: cy, links: 0 });
  });
  for (const nd of nodes) { const r = R(), t = cfg.towers ?? 0.14; nd.type = r < t ? 'tower' : r < t + 0.09 ? 'stable' : r < t + 0.18 ? 'armory' : 'village'; }
  // caminos dentro de cada isla (grafo de Gabriel)
  const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2, edges = [];
  for (const I of isl) {
    let es = [];
    for (const i of I.ids) for (const j of I.ids) if (i < j) {
      const dij = d2(nodes[i], nodes[j]); let ok = true;
      for (const k of I.ids) if (k !== i && k !== j && d2(nodes[i], nodes[k]) + d2(nodes[k], nodes[j]) < dij) { ok = false; break; }
      if (ok) es.push([i, j, Math.sqrt(dij)]);
    }
    const conn = (list) => { const seen = new Set([I.ids[0]]), st = [I.ids[0]]; while (st.length) { const c0 = st.pop(); for (const [a, b] of list) { const o = a === c0 ? b : b === c0 ? a : -1; if (o >= 0 && !seen.has(o)) { seen.add(o); st.push(o); } } } return seen.size === I.ids.length; };
    es.sort((a, b) => b[2] - a[2]);
    for (const e of es.slice()) { if (e[2] < 195) break; const rest = es.filter((x) => x !== e); if (conn(rest)) es = rest; }
    edges.push(...es);
  }
  // rutas marítimas: árbol mínimo entre islas + algunos enlaces extra; cada uno acaba en un puerto de cada isla
  const pairs = []; for (let i = 0; i < isl.length; i++) for (let j = i + 1; j < isl.length; j++) pairs.push([i, j, dist(isl[i], isl[j])]);
  pairs.sort((a, b) => a[2] - b[2]);
  const par = isl.map((_, i) => i), find = (x) => (par[x] === x ? x : (par[x] = find(par[x]))), links = [];
  for (const p of pairs) if (find(p[0]) !== find(p[1])) { par[find(p[0])] = find(p[1]); links.push(p); isl[p[0]].links++; isl[p[1]].links++; }
  for (const p of pairs) if (!links.includes(p) && p[2] < sp * 1.25 && isl[p[0]].links < 3 && isl[p[1]].links < 3) { links.push(p); isl[p[0]].links++; isl[p[1]].links++; }
  const portFor = (I, toward) => { // el edificio de la isla más cercano a la otra isla
    const ang = Math.atan2(toward.cy - I.cy, toward.cx - I.cx);
    let best = null, bs = -1e9; for (const id of I.ids) { const n = nodes[id], s = (n.x - I.cx) * Math.cos(ang) + (n.y - I.cy) * Math.sin(ang) + (n.type === 'port' ? 80 : 0); if (s > bs) { bs = s; best = n; } }
    return best;
  };
  for (const [i, j] of links) {
    const A = portFor(isl[i], isl[j]), B = portFor(isl[j], isl[i]); A.type = 'port'; B.type = 'port';
    if (!edges.some((e) => e[0] === Math.min(A.id, B.id) && e[1] === Math.max(A.id, B.id) && e[3])) edges.push([Math.min(A.id, B.id), Math.max(A.id, B.id), dist(A, B), true]);
  }
  const adj = nodes.map(() => []);
  for (const [a, b, l, sea] of edges) { adj[a].push({ to: b, len: l, sea: !!sea }); adj[b].push({ to: a, len: l, sea: !!sea }); }
  // reinos: islas lo más separadas posible, castillo en un edificio que no sea puerto
  const starts = [isl.reduce((m, I, i) => (I.cx < isl[m].cx ? i : m), 0)];
  while (starts.length < cfg.enemies + 1 && starts.length < isl.length) {
    let best = -1, bd = -1; isl.forEach((I, i) => { if (starts.includes(i)) return; const md = Math.min(...starts.map((s) => dist(I, isl[s]))); if (md > bd) { bd = md; best = i; } });
    starts.push(best);
  }
  starts.forEach((si, o) => {
    const I = isl[si], cand = I.ids.map((id) => nodes[id]).filter((n) => n.type !== 'port').sort((a, b) => dist(a, I) - dist(b, I))[0];
    cand.type = 'castle'; cand.owner = o + 1; cand.troops = 20;
  });
  for (const nd of nodes) if (!nd.owner) {
    const r = cfg.lvlVar === 0 ? 1 : R(); nd.lvl = r > 0.94 ? 3 : r > 0.72 ? 2 : 1;
    const cp = TYPES[nd.type].cap[nd.lvl - 1]; nd.troops = Math.min(cp, Math.round(cp * (cfg.neutral || 1)));
  }
  if (cfg.mines) for (const nd of nodes) if (!nd.owner && nd.type === 'village' && R() < cfg.mines) nd.type = 'mine';
  if (cfg.archers) for (const nd of nodes) if (!nd.owner && nd.type === 'village' && R() < cfg.archers) nd.type = 'archers';
  if (cfg.hospitals) for (const nd of nodes) if (!nd.owner && nd.type === 'village' && R() < cfg.hospitals) nd.type = 'hospital';
  return { nodes, edges, adj, sea: null, decor: [] };
}

function customMap(m) {
  const R = rng(7);
  const sx = (W - 1000) / 2, nodes = m.nodes.map((n, i) => ({ id: i, lvl: 1, ...n, x: n.x + sx }));
  const adj = nodes.map(() => []), edges = [];
  for (const [a, b] of m.edges) { const l = dist(nodes[a], nodes[b]); edges.push([a, b, l]); adj[a].push({ to: b, len: l }); adj[b].push({ to: a, len: l }); }
  return { nodes, edges, adj, decor: Array.from({ length: 70 }, () => ({ x: R() * W, y: R() * H, s: 0.7 + R() * 0.8, k: R() < 0.8 ? 0 : 1 })) };
}

// ───────────────────────── Estado de juego ─────────────────────────
let G = null; // partida actual

function newGame(cfg) {
  if (cfg.world) { W = WORLD_W; H = WORLD_H; } else { H = Math.round(640 * (cfg.mapScale || 1)); fitWorld(); }
  const map = cfg.map ? customMap(cfg.map) : cfg.world ? worldMap(cfg) : generateMap(cfg);
  G = {
    cfg, nodes: map.nodes, edges: map.edges, adj: map.adj, decor: map.decor, sea: map.sea || null, armies: [],
    owners: {}, time: 0, paused: false, speed: 1, selected: new Set(), pct: 0.5,
    demo: !!cfg.demo, over: null, passive: !!cfg.passive, tut: cfg.mode === 'tutorial' ? { step: -1 } : null, terrDirty: true, parts: [], aiTimers: {}, drag: null, mouse: { x: 0, y: 0 }, fx: [],
  };
  G.puzzle = cfg.puzzle ? { min: cfg.puzzle.min, max: cfg.puzzle.min + 2, sends: 0, hints: 0 } : null;
  pzHintBtn();
  G.duel = cfg.mode === 'duel'; G.selBy = {}; G.selT = {}; G.ptr = new Map();
  G.humans = new Set(cfg.humans || [1]); G.me = [...G.humans][0]; G.team = cfg.teams || {}; // reinos controlados por personas, reino activo en la entrada y equipos (reino -> id de equipo)
  for (let o = 1; o <= cfg.enemies + 1; o++) {
    G.owners[o] = { gold: (cfg.gold || 0) + 30, ai: !G.humans.has(o), alive: true, diff: cfg.diffs && cfg.diffs[o] !== undefined ? cfg.diffs[o] : cfg.diff };
    G.aiTimers[o] = Math.random() * 2;
  }
  const sv = loadSave();
  G.mods = { speed: 1 + 0.12 * (sv.speedLv || 0), str: 1 + 0.1 * (sv.strLv || 0) };
  G.haste = 0; G.spCd = {}; G.casting = null;
  G.bonus = cfg.bonus || null; G.spDisc = 1;
  if (cfg.relics) { const R = relicFx(cfg.relics); G.bonus = R.bonus; G.mods.speed *= R.speed; G.mods.str *= R.str; G.spDisc = R.spell; if (R.start > 1) for (const n of G.nodes) if (n.owner === 1) n.troops = Math.round(n.troops * R.start); }
  if (!G.duel && !G.puzzle && cfg.mode !== 'tutorial' && !cfg.demo && (sv.prodLv || sv.defLv || sv.guardLv || sv.spellLv)) { // mejoras de la tienda
    G.bonus = Object.assign({ gold: 0, prod: 0, def: 0, troops: 0 }, G.bonus); G.bonus.prod += 0.05 * (sv.prodLv || 0); G.bonus.def += 0.05 * (sv.defLv || 0); G.bonus.troops += 3 * (sv.guardLv || 0); G.spDisc *= 1 - 0.08 * (sv.spellLv || 0);
  }
  if (!G.duel && !G.puzzle && cfg.mode !== 'tutorial' && !cfg.demo) { // provisiones de la tienda: cada una dura varias batallas
    const sv2 = loadSave(), pv = Object.assign({}, sv2.prov), act = [];
    for (const p of PROVS) if ((pv[p.key] || 0) > 0) { pv[p.key]--; act.push(p.short); if (p.key === 'drums') G.mods.speed *= 1.2; if (p.key === 'arcane') G.spDisc *= 0.7; if (p.key === 'recruits') { G.bonus = Object.assign({ gold: 0, prod: 0, def: 0, troops: 0 }, G.bonus); G.bonus.prod += 0.15; } }
    if (act.length) { sv2.prov = pv; writeSave(sv2); const g0 = G; setTimeout(() => { if (G === g0 && !G.over) toast('Provisiones activas: ' + act.join(', ')); }, 700); }
  }
  G.prodMul = cfg.prodMul || 1; G.events = cfg.events ? { next: 28 + Math.random() * 10, warn: null } : null; G.fog = !!cfg.fog; G.plague = null; G.storm = 0;
  G.rules = cfg.rules || null; if (G.rules && G.rules.limited) for (const o in G.owners) G.owners[o].reserve = G.rules.limited; // reglas extra de los modos avanzados; null = Modo Original (idéntico al juego de referencia)
  if (G.bonus) { // bonos permanentes de las regiones conquistadas
    G.owners[1].gold += G.bonus.gold || 0;
    const home = G.nodes.find((n) => n.owner === 1 && n.type === 'castle'); if (home) home.troops += G.bonus.troops || 0;
  }
  if (cfg.mode === 'survival') { // el reino 2 es "la horda": sin edificios, solo oleadas
    for (const n of G.nodes) if (n.owner === 2) { n.owner = 0; n.troops = 22; }
    G.owners[2].ai = false; G.surv = { wave: 0, next: 32 };
  }
  if (typeof m2Init === 'function') m2Init(cfg);
  if (cfg.mode === 'decap') { G.decap = true; for (const o in G.owners) { const h = G.nodes.find((n) => n.owner == o && n.type === 'castle') || G.nodes.find((n) => n.owner == o); if (h) h.king = +o; } } // cada reino marca su castillo inicial como rey
  if (cfg.mode === 'timeattack') { G.tl = cfg.limit || 90; G.taLeft = G.tl; }
  if (cfg.mode === 'koth') { // el trono: el castillo más cercano al centro
    const hill = G.nodes.filter((n) => !n.owner).sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2))[0];
    hill.hill = true; hill.type = 'castle'; hill.troops = 45;
    G.hillTime = {}; for (const o in G.owners) G.hillTime[o] = 0;
    G.goal = cfg.goal || 100;
  }
  $('#missionName').textContent = cfg.label || '';
  if (!cfg.demo) { Sound.music('game'); Sound.horn(); }
  G.seaEdges = G.edges.filter((e) => e[3]); G.seaSet = new Set(); for (const [a, b] of G.seaEdges) { G.seaSet.add(a + '-' + b); G.seaSet.add(b + '-' + a); }
  G.bgBuilt = false; cam.z = 1; cam.x = 0; cam.y = 0; lastScale = 0; resize(); // ajusta el lienzo al nuevo ancho del mundo y construye el fondo
  if (cfg.world) { const home = G.nodes.find((n) => n.owner === G.me) || G.nodes[0]; cam.z = Math.max(camBounds().minZ, Math.min(1, camBounds().maxZ)); cam.x = home.x - cv.clientWidth / cam.z / 2; cam.y = home.y - cv.clientHeight / cam.z / 2; clampCam(); }
  $('#camUI').classList.remove('hidden'); $('#camUI').classList.toggle('flat', !cfg.world);
  showHud(true);
  if (!cfg.demo) { G.speed = OPTS.speed || 1; $('#btnSpeed').textContent = 'x' + G.speed; }
  setPct(0.5);
  $('#hud').classList.toggle('duel', G.duel); renderSpells();
  updateInfo(); updateModeInfo();
  if (G.tut) tutGo(0); else $('#tut').classList.add('hidden');
}

function shortestPath(from, to) {
  const n = G.nodes.length, d = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = Array(n).fill(false);
  d[from] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || d[i] < d[u])) u = i;
    if (u < 0 || d[u] === Infinity) break;
    done[u] = true;
    for (const e of G.adj[u]) if (d[u] + e.len < d[e.to]) { d[e.to] = d[u] + e.len; prev[e.to] = u; }
  }
  if (d[to] === Infinity) return null;
  const path = [];
  for (let c = to; c !== -1; c = prev[c]) path.unshift(c);
  return { path, len: d[to] };
}

const rule = (k) => !!(G && G.rules && G.rules[k]); // ¿está activa esta regla extra?
function nodeCap(n) { return TYPES[n.type].cap[n.lvl - 1]; }
const PROD_SCALE = 0.5; // regeneración más lenta que la medida en el original (pedido del usuario): los edificios de nivel alto eran casi imposibles de conquistar
const isHuman = (o) => !!G && !!G.humans && G.humans.has(+o); // ¿lo controla una persona?
const allied = (a, b) => +a === +b || !!(G && G.team && G.team[a] !== undefined && G.team[a] === G.team[b]); // mismo reino o mismo equipo
function plagued(n) { const p = G.plague; return !!p && p.t > 0 && Math.hypot(n.x - p.x, n.y - p.y) < p.r; }
function nodeProd(n) { return PROD_SCALE * (G.puzzle ? 0 : 1) * (G.prodMul || 1) * (plagued(n) ? 0 : 1) * TYPES[n.type].prod[n.lvl - 1] * (G.bonus && isHuman(n.owner) ? 1 + G.bonus.prod : 1); }
function nodeDef(n) { return TYPES[n.type].def * (G.bonus && isHuman(n.owner) ? 1 + G.bonus.def : 1) * (1 + 0.4 * (n.wall || 0)); }
function upgradeCost(n) { return Math.floor(n.troops / 2); } // como en el original: cuesta la mitad de las tropas

function sendArmy(from, toId, frac) {
  const src = G.nodes[from.id ?? from], dst = G.nodes[toId];
  if (!src || src.id === dst.id) return false;
  const sp = shortestPath(src.id, dst.id);
  if (!sp) return false;
  const count = Math.floor(src.troops * frac);
  if (count < 1) return false;
  if (G.puzzle && isHuman(src.owner)) { if (G.puzzle.sends >= G.puzzle.max) { toast('Sin envíos: reinicia el desafío'); return false; } const P = G.puzzle, st = PUZZLES[G.cfg.puzzle.index].sol[P.sends]; P.onSol = (P.sends === 0 || P.onSol) && !!st && st[0] === src.id && st[1] === toId && Math.abs(st[2] - frac) < 0.06; P.sends++; updateModeInfo(); }
  src.troops -= count;
  const mine = isHuman(src.owner);
  G.armies.push({ owner: src.owner, count, path: sp.path, seg: 0, pos: 0, x: src.x, y: src.y,
    spd: (src.type === 'stable' ? 2 : 1) * (G.cfg.world ? 1.8 : 1) * (mine ? G.mods.speed : 1), pow: (src.type === 'armory' ? 2 : 1) * (mine ? G.mods.str : 1), fast: src.type === 'stable', gold: src.type === 'armory' });
  return true;
}

const UPGRADE_TIME = 3; // segundos que tarda una mejora
const canUpgrade = (n) => !(G && G.puzzle) && !(G && G.rules && G.rules.limited) && n.lvl < MAX_LVL && !(n.up > 0) && n.troops >= nodeCap(n) / 2; // se puede mejorar al llegar a la mitad de la capacidad
function upgradeNode(n) {
  if (!canUpgrade(n)) return false;
  n.troops -= upgradeCost(n); n.up = UPGRADE_TIME;
  addFx(n.x, n.y, '🔨', '#ffe27a'); n.pop = 0.3;
  return true;
}
function finishUpgrade(n) {
  n.up = 0; n.lvl++; n.pop = 0.5; G.terrDirty = true;
  addFx(n.x, n.y, '▲', '#ffe27a'); celebrate(n.x, n.y, '#ffd24a'); if (isHuman(n.owner)) Sound.up();
}

// ── Efectos de impacto: sacudida de pantalla, vibración y viñeta de daño ──
let shk = { t0: 0, dur: 0, amp: 0 };
function impact(amp, dur = 0.35, buzzMs = 0) {
  if (!OPTS.impact || (G && G.demo)) return;
  if (amp >= shk.amp * (1 - (performance.now() - shk.t0) / 1000 / Math.max(0.01, shk.dur))) shk = { t0: performance.now(), dur, amp };
  if (buzzMs && navigator.vibrate) { try { navigator.vibrate(buzzMs); } catch (e) { /* sin vibración */ } }
}
function applyShake() {
  const el = performance.now() - shk.t0, k = el / 1000 / (shk.dur || 1);
  if (!OPTS.impact || k >= 1) { if (cv.style.transform) cv.style.transform = ''; return; }
  const a = shk.amp * (1 - k) * (1 - k), t = el / 22;
  cv.style.transform = `translate(${(Math.sin(t * 12.9898) * a).toFixed(1)}px,${(Math.cos(t * 7.233) * a).toFixed(1)}px)`;
}
function emit(k, x, y, o) { G.parts.push(Object.assign({ k, x, y, vx: 0, vy: 0, t: 0, life: 1, col: '#fff', size: 3, rot: 0 }, o)); }
function burst(x, y, big) {
  const n = big ? 20 : 9;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = 60 + Math.random() * 130; emit('spark', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, g: 320, life: 0.35 + Math.random() * 0.35, col: Math.random() < 0.5 ? '#ffe27a' : '#ffffff', size: 2 + Math.random() * 2 }); }
  for (let i = 0; i < (big ? 8 : 4); i++) emit('dust', x + (Math.random() - 0.5) * 26, y + 6 + (Math.random() - 0.5) * 10, { vx: (Math.random() - 0.5) * 50, vy: -Math.random() * 24, drag: 1.2, life: 0.8 + Math.random() * 0.5, col: '#d9c9a0', size: 8 + Math.random() * 7 });
}
function celebrate(x, y, col) {
  for (let i = 0; i < 30; i++) emit('confetti', x, y - 10, { vx: (Math.random() - 0.5) * 190, vy: -130 - Math.random() * 130, g: 280, life: 1.1 + Math.random() * 0.6, col: [col, '#ffffff', '#ffe27a'][i % 3], size: 3 + Math.random() * 2.5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14 });
  emit('ring', x, y + 14, { life: 0.8, col, size: 22 }); emit('ring', x, y + 14, { life: 1.0, col: '#ffffff', size: 8 });
}
const nodeScale = (n) => 0.66 + 0.06 * (n.lvl - 1);
function chimney(n) { const sc = nodeScale(n); return { x: n.x + (64 - 55) * sc, y: n.y + 16 + (37 - 84) * sc }; }
const shooter = (n) => n.type === 'tower' || n.type === 'archers';
const HOSP_R = 130, hospRange = (n) => HOSP_R + 8 * (n.lvl - 1);
const towerRange = (n) => n.type === 'archers' ? 62 + 14 * (n.lvl - 1) : 80 + 25 * (n.lvl - 1); // 80 · 105 · 130 · 155 px: el círculo de tiro crece con cada mejora
function addFx(x, y, text, color) { G.fx.push({ x, y, text, color, t: 0 }); }

function stats() { return (G.stats = G.stats || { killed: 0, lost: 0, cap: 0, blost: 0 }); }
function arrive(a, node) {
  const last = a.seg + 1 >= a.path.length - 1;
  if (allied(node.owner, a.owner)) { // propio o aliado: refuerza
    if (last) { node.troops += a.count; node.pop = 0.3; return true; }
    return false; // sigue de paso
  }
  const def = nodeDef(node), defPow = node.troops * def, prevTroops = node.troops, pw = a.pow || 1, atk = a.count * pw;
  node.hit = 0.4; node.fight = 1.1; burst(node.x, node.y + 4, true); Sound.clash();
  if (isHuman(a.owner) || isHuman(node.owner)) {
    const S = stats(), win = atk > defPow, deadAtk = win ? defPow / pw : a.count, deadDef = win ? prevTroops : atk / def;
    if (isHuman(a.owner)) { S.killed += deadDef; S.lost += deadAtk; if (win) S.cap++; } else { S.killed += deadAtk; S.lost += deadDef; if (win) S.blost++; }
  }
  if (G.rules) { const win0 = atk > defPow; hospitalRecover(a.owner, win0 ? defPow / pw : a.count); hospitalRecover(node.owner, win0 ? prevTroops : atk / def); }
  if (atk > defPow) {
    const prevOwner = node.owner;
    node.owner = a.owner; node.lvl = 1; node.up = 0; node.wall = 0; // al conquistar vuelve al nivel 1
    node.troops = Math.max(1, (atk - defPow) / pw);
    G.terrDirty = true; node.pop = 0.6;
    if (G.rules && G.rules.limited && prevOwner) { // botín: quien conquista un edificio enemigo recibe refuerzos a su reserva
      const loot = Math.round(6 + prevTroops * 0.5 + 4 * node.lvl); G.owners[a.owner].reserve += loot; addFx(node.x, node.y - 40, '🪖 +' + loot, '#ffe27a');
    }
    addFx(node.x + 24, node.y - 6, '-' + Math.round(prevTroops), '#ff6b5a');
    celebrate(node.x, node.y, OWNER_COLOR[a.owner]);
    emit('ring', node.x, node.y + 14, { life: 0.7, col: OWNER_COLOR[a.owner], size: 18 }); emit('ring', node.x, node.y + 14, { life: 1, col: '#fff', size: 34 });
    if (isHuman(a.owner)) { Sound.capture(); impact(5 + Math.min(4, node.lvl), 0.32, 22); } else if (isHuman(prevOwner)) { Sound.lose(); impact(8, 0.45, [40, 40, 60]); G.hurt = performance.now(); }
  } else {
    node.troops = Math.max(0, (defPow - atk) / def);
    addFx(node.x + 24, node.y - 6, '-' + Math.round(atk / def), '#ff6b5a');
    addFx(node.x - 26, node.y + 10, '☠' + Math.round(a.count), OWNER_COLOR[a.owner]);
  }
  return true;
}

// ───────── Reglas extra de los modos avanzados (Imperio). El Modo Original no pasa por aquí (G.rules === null) ─────────
const WALL_COST = [40, 90];
function hospitalRecover(owner, dead) { // el hospital devuelve una parte de las bajas del bando
  if (!rule('hospital') || !owner || dead < 1) return;
  const hs = G.nodes.filter((n) => n.owner === owner && n.type === 'hospital'); if (!hs.length) return;
  const pct = Math.min(0.5, 0.12 * hs.reduce((s, h) => s + h.lvl, 0)), tgt = hs.sort((a, b) => a.troops / nodeCap(a) - b.troops / nodeCap(b))[0];
  const add = Math.min(nodeCap(tgt) - tgt.troops, Math.floor(dead * pct)); if (add < 1) return;
  tgt.troops += add; addFx(tgt.x, tgt.y - 14, '✚ +' + add, '#6fe08a');
}
function imperioTick(dt) {
  let inc = 0;
  if (rule('walls')) for (const o in G.owners) if (+o !== 1 && G.owners[o].ai) G.owners[o].gold += 0.6 * dt; // ingresos de la IA para sus murallas
  if (G.rules.limited && G.time > 45) { // hambruna: pasado un tiempo, las guarniciones ociosas se van desgastando; hay que conquistar para sobrevivir
    const h = 0.025 * (1 + (G.time - 45) / 90) * dt;
    for (const n of G.nodes) { if (!n.owner || (G.surv && n.owner === 2)) continue; const fl = G.owners[n.owner].reserve < 1 ? 0 : 3; if (n.troops > fl) n.troops = Math.max(fl, n.troops - h * (0.5 + n.troops / 20)); }
  }
  for (const n of G.nodes) {
    if (!n.owner || (G.surv && n.owner === 2)) continue;
    const cap = nodeCap(n), full = n.troops >= cap - 0.05;
    n.fullT = full ? (n.fullT || 0) + dt : 0; n.xfer = Math.max(0, (n.xfer || 0) - dt);
    if (rule('mines') && n.type === 'mine' && isHuman(n.owner)) inc += 0.4 * n.lvl;
    if (rule('autolevel') && full && n.fullT > 1.5 && n.lvl < MAX_LVL && !(n.up > 0)) { // sube de nivel solo (gratis) cuando está lleno
      n.up = UPGRADE_TIME; n.fullT = 0; addFx(n.x, n.y, '▲ auto', '#ffe27a'); n.pop = 0.3; continue;
    }
    if (rule('transfer') && full && n.fullT > 2 && n.xfer <= 0 && !(n.up > 0) && (n.lvl >= MAX_LVL || !rule('autolevel'))) { // el excedente pasa al aliado vecino más flojo
      let best = null, br = 0.6;
      for (const e of G.adj[n.id]) { const m = G.nodes[e.to]; if (m.owner !== n.owner || m.up > 0) continue; const r = m.troops / nodeCap(m); if (r < br) { br = r; best = m; } }
      n.xfer = 5; if (best && sendArmy(n, best.id, 0.5)) addFx(n.x, n.y - 10, '➜', '#9ad0ff');
    }
  }
  if (rule('hospital')) for (const h of G.nodes) { // aura del hospital: los edificios aliados cercanos se recuperan más rápido
    if (h.type !== 'hospital' || !h.owner) continue;
    const r = hospRange(h); h.heal = (h.heal || 0) - dt;
    for (const m of G.nodes) if (m.owner === h.owner && m !== h && m.troops < nodeCap(m) && Math.hypot(m.x - h.x, m.y - h.y) < r) {
      m.troops = Math.min(nodeCap(m), m.troops + 0.4 * h.lvl * dt);
      if (h.heal <= 0 && Math.random() < 0.5) { addFx(m.x + 18, m.y - 24, '✚', '#6fe08a'); h.heal = 0.5; }
    }
  }
  if (!G.demo && !G.passive && rule('mines')) { // oro de las minas
    G.rate = inc; G.mineAcc = (G.mineAcc || 0) + inc * dt;
    if (G.mineAcc >= 1) { const k = Math.floor(G.mineAcc); G.mineAcc -= k; const s = loadSave(); s.gold += k; writeSave(s); }
  }
}
const wallBtnPos = (n) => { const b = upBtnPos(n); return { x: b.x + 27, y: b.y }; };
const wallBtnOn = (n) => rule('walls') && n.owner === G.me && (n.wall || 0) < 2 && !G.over && (G.selected.has(n.id) || Math.hypot(G.mouse.x - n.x, G.mouse.y - n.y) < 58);
function wallBtnAt(x, y) { for (const n of G.nodes) if (wallBtnOn(n)) { const b = wallBtnPos(n); if (Math.hypot(b.x - x, b.y - y) < (IS_TOUCH ? 28 : 14)) return n; } return null; }
function buildWall(n) {
  const cost = WALL_COST[n.wall || 0], s = loadSave();
  if (s.gold < cost) { toast(`Una muralla cuesta ${cost} de oro (tienes ${s.gold})`); return false; }
  s.gold -= cost; writeSave(s); n.wall = (n.wall || 0) + 1; n.pop = 0.4; addFx(n.x, n.y, '🧱', '#d8d0c0'); Sound.wall(); return true;
}
function update(dt) {
  if (G.over) return;
  G.time += dt;
  if (G.surv) survTick(dt);
  if (G.hillTime) hillTick(dt);
  if (G.m2) m2Tick(dt);
  if (G.events) eventsTick(dt);
  if (G.tl && !G.over) { G.taLeft -= dt; if (G.taLeft <= 0) { G.taLeft = 0; endGame(true); } }
  if (G.haste > 0) G.haste -= dt;
  if (!G.demo && !G.passive && !G.duel && G.cfg.mode !== 'tutorial' && G.cfg.mode !== 'conquest' && (G.earned || 0) < GOLD_CAP) { // oro por segundo de partida, con tope por partida (evita acumular oro dejando la partida abierta)
    G.goldAcc = (G.goldAcc || 0) + dt * GOLD_RATE;
    if (G.goldAcc >= 1) { const k = Math.floor(G.goldAcc); G.goldAcc -= k; G.earned = (G.earned || 0) + k; const s = loadSave(); s.gold += k; writeSave(s); }
  }
  for (const k in G.spCd) if (G.spCd[k] > 0) G.spCd[k] -= dt;
  if (G.rules) imperioTick(dt);
  for (const nd of G.nodes) {
    if (!nd.owner || (G.surv && nd.owner === 2)) continue;
    const cap = nodeCap(nd), pr = nodeProd(nd) * (isHuman(nd.owner) && G.haste > 0 ? 2 : 1);
    if (nd.troops < cap) {
      let inc = pr * dt;
      if (G.rules && G.rules.limited) { const ow = G.owners[nd.owner]; inc = Math.min(inc, Math.max(0, ow.reserve)); ow.reserve -= Math.min(inc, cap - nd.troops); } // Soldados Limitados: cada soldado nuevo sale de la reserva
      nd.troops = Math.min(cap, nd.troops + inc);
    }
    else if (!G.puzzle) nd.troops = Math.max(cap, nd.troops - 1.0 * dt); // lo que excede la capacidad se desperdicia
  }
  for (const o in G.owners) G.owners[o].income = 0;
  // Ejércitos
  for (const a of G.armies) {
    let move = ARMY_SPEED * dt * (a.spd || 1) * (G.storm > 0 ? 0.55 : 1);
    while (move > 0 && a.count > 0) {
      const A = G.nodes[a.path[a.seg]], B = G.nodes[a.path[a.seg + 1]];
      const len = dist(A, B), left = len - a.pos;
      if (move < left) { a.pos += move; move = 0; } else {
        move -= left; a.pos = 0;
        const done = arrive(a, B);
        a.seg++;
        if (done) { a.count = 0; break; }
      }
    }
    if (a.count > 0) {
      const A = G.nodes[a.path[a.seg]], B = G.nodes[a.path[a.seg + 1]], t = a.pos / dist(A, B);
      const ep = edgePoint(G.nodes, a.path[a.seg], a.path[a.seg + 1], t), ep2 = edgePoint(G.nodes, a.path[a.seg], a.path[a.seg + 1], Math.min(1, t + 0.03));
      a.x = ep.x; a.y = ep.y + 8; a.fx = ep2.x >= ep.x ? 1 : -1;
    }
  }
  // Torres: disparan a los ejércitos enemigos dentro de su círculo
  for (const n of G.nodes) {
    if (!shooter(n) || !n.owner) continue;
    n.cd = (n.cd || 0) - dt; if (n.cd > 0) continue;
    const r = towerRange(n); let tgt = null, bd = r;
    for (const a of G.armies) { if (allied(a.owner, n.owner) || a.count <= 0) continue; const d = Math.hypot(a.x - n.x, a.y - (n.y + 16)); if (d < bd) { bd = d; tgt = a; } }
    if (!tgt) { n.cd = 0.15; continue; }
    if (n.type === 'archers') { n.cd = 0.55 * Math.pow(0.78, n.lvl - 1); tgt.count -= 0.8 + 0.25 * (n.lvl - 1); } else { n.cd = 1.1 * Math.pow(0.7, n.lvl - 1); tgt.count -= 1 + 0.3 * (n.lvl - 1); }
    Sound.arrow();
    const sc = nodeScale(n); emit('arrow', n.x, n.y + 16 - 46 * sc, { tx: tgt.x - (tgt.fx || 1) * 4, ty: tgt.y - 6, life: 0.4 });
    emit('spark', tgt.x, tgt.y - 4, { vx: (Math.random() - 0.5) * 60, vy: -40, g: 300, life: 0.3, col: '#ffe27a', size: 2 });
  }
  // Choques en el camino
  for (let i = 0; i < G.armies.length; i++) for (let j = i + 1; j < G.armies.length; j++) {
    const a = G.armies[i], b = G.armies[j];
    if (a.count <= 0 || b.count <= 0 || allied(a.owner, b.owner)) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) < 9) {
      const pa = a.count * (a.pow || 1), pb = b.count * (b.pow || 1), d = Math.min(pa, pb);
      a.count -= d / (a.pow || 1); b.count -= d / (b.pow || 1);
      if (isHuman(a.owner) || isHuman(b.owner)) { const S = stats(); const mine = isHuman(a.owner) ? a : b, theirs = isHuman(a.owner) ? b : a; S.killed += d / (theirs.pow || 1); S.lost += d / (mine.pow || 1); }
      addFx((a.x + b.x) / 2, (a.y + b.y) / 2 - 12, '⚔', '#fff'); burst((a.x + b.x) / 2, (a.y + b.y) / 2, false);
    }
  }
  G.armies = G.armies.filter((a) => a.count > 0.01);
  // Partículas, animaciones de edificios y polvo de marcha
  for (const p of G.parts) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += (p.vr || 0) * dt;
    if (p.g) p.vy += p.g * dt;
    if (p.drag) { p.vx *= Math.max(0, 1 - p.drag * dt); p.vy *= Math.max(0, 1 - p.drag * dt); }
  }
  G.parts = G.parts.filter((p) => p.t < p.life);
  if (G.parts.length > 500) G.parts.splice(0, G.parts.length - 500);
  for (const n of G.nodes) {
    if (n.up > 0) { n.up -= dt; if (n.up <= 0) { if (n.owner) finishUpgrade(n); else n.up = 0; } }
    if (n.pop > 0) n.pop = Math.max(0, n.pop - dt);
    if (n.hit > 0) n.hit = Math.max(0, n.hit - dt);
    if (n.fight > 0) n.fight = Math.max(0, n.fight - dt);
    if (n.owner && n.type === 'village') {
      n.smoke = (n.smoke === undefined ? Math.random() : n.smoke) - dt;
      if (n.smoke <= 0) { n.smoke = 0.6 + Math.random() * 0.5; const ch = chimney(n); emit('smoke', ch.x, ch.y, { vx: 6 + Math.random() * 6, vy: -16 - Math.random() * 6, life: 1.8, col: '#ece6dc', size: 3 }); }
    }
  }
  for (const a of G.armies) { a.dust = (a.dust || 0) - dt; if (a.dust <= 0 && a.path && G.seaSet && G.seaSet.has(a.path[a.seg] + '-' + a.path[a.seg + 1])) { a.dust = 0.22; emit('dust', a.x - (a.fx || 1) * 14, a.y + 14, { vy: -2, life: 0.9, col: '#ffffff', size: 4, drag: 1.5 }); } else if (a.dust <= 0) { a.dust = 0.16; emit('dust', a.x - (a.fx || 1) * 6, a.y + 9, { vy: -6, life: 0.6, col: '#d9c9a0', size: 4, drag: 1 }); } }
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < 1);

  for (const o in G.owners) if (G.owners[o].ai && !G.passive) aiThink(+o, dt);
  checkEnd();
}

const SURV_TYPES = { normal: { name: 'Horda', n: 1, spd: 1, pow: 1, groups: 0 }, veloz: { name: 'Jinetes veloces', n: 0.75, spd: 1.8, pow: 1, groups: 0, fast: true }, blindada: { name: 'Vanguardia blindada', n: 0.6, spd: 0.85, pow: 1.7, groups: -1 }, enjambre: { name: 'Enjambre', n: 1.5, spd: 1.1, pow: 0.7, groups: 1 }, jefe: { name: 'JEFE', n: 1.7, spd: 0.9, pow: 1.5, groups: 0 } };
function survType(w) { if (w % 5 === 0) return 'jefe'; return w === 1 ? 'normal' : ['normal', 'veloz', 'blindada', 'enjambre'][Math.floor(rng(w * 977 + (G ? G.cfg.seed : 0))() * 4)]; }
function survTick(dt) {
  const S = G.surv; S.next -= dt;
  if (S.next > 0) return;
  S.wave++; S.next = Math.max(16, 38 - S.wave * 1.4);
  const ty = survType(S.wave), T = SURV_TYPES[ty], boss = ty === 'jefe', total = Math.round((6 + S.wave * 4.2) * T.n), groups = Math.max(1, Math.min(5, 1 + Math.floor(S.wave / 4) + T.groups));
  const mine = G.nodes.filter((n) => n.owner === 1);
  if (!mine.length) return;
  const cx = mine.reduce((s, n) => s + n.x, 0) / mine.length, cy = mine.reduce((s, n) => s + n.y, 0) / mine.length;
  const spawns = G.nodes.filter((n) => n.owner !== 1).sort((a, b) => Math.hypot(b.x - cx, b.y - cy) - Math.hypot(a.x - cx, a.y - cy)).slice(0, Math.max(groups, 3));
  for (let i = 0; i < groups; i++) {
    const sp = spawns[(i + S.wave) % spawns.length], tg = mine[(Math.random() * mine.length) | 0];
    const sh = sp && shortestPath(sp.id, tg.id);
    if (!sh || sh.path.length < 2) continue;
    G.armies.push({ owner: 2, count: Math.round(total / groups), path: sh.path, seg: 0, pos: 0, x: sp.x, y: sp.y, boss, spd: T.spd, pow: T.pow, fast: !!T.fast });
    burst(sp.x, sp.y, true);
  }
  const prevBoss = S.wave > 5 && (S.wave - 1) % 5 === 0, bonus = prevBoss ? 8 : 3; // tras un jefe: más refuerzos y hechizos listos
  for (const n of G.nodes) if (n.owner === 1) n.troops = Math.min(nodeCap(n), n.troops + bonus);
  if (prevBoss) G.spCd = {};
  toast(boss ? `¡Oleada ${S.wave}: JEFE! (+${bonus} tropas)` : `Oleada ${S.wave}: ${T.name} (+${bonus} tropas${prevBoss ? ' y hechizos listos' : ''})`);
  Sound.lose();
}
function hillTick(dt) {
  const h = G.nodes.find((n) => n.hill);
  if (!h || !h.owner) return;
  G.hillTime[h.owner] += dt;
  if (G.hillTime[h.owner] >= G.goal) endGame(isHuman(h.owner));
}
function drawMini() { // minimapa de Guerra Mundial: terreno, edificios por dueño y recuadro de la vista
  const mc = $('#mini'); if (!mc || !G || !G.mini) return;
  if (mc.width !== G.mini.width) { mc.width = G.mini.width; mc.height = G.mini.height; }
  const c = mc.getContext('2d'), f = mc.width / W; c.clearRect(0, 0, mc.width, mc.height); c.drawImage(G.mini, 0, 0);
  for (const [a, b] of G.seaEdges || []) { c.strokeStyle = '#ffffff88'; c.lineWidth = 1; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(G.nodes[a].x * f, G.nodes[a].y * f); c.lineTo(G.nodes[b].x * f, G.nodes[b].y * f); c.stroke(); } c.setLineDash([]);
  for (const n of G.nodes) { c.fillStyle = OWNER_COLOR[n.owner]; c.strokeStyle = '#000'; c.lineWidth = 1; const r = n.type === 'castle' ? 4 : n.type === 'port' ? 3.4 : 2.6; c.beginPath(); if (n.type === 'port') c.rect(n.x * f - r, n.y * f - r, r * 2, r * 2); else c.arc(n.x * f, n.y * f, r, 0, 7); c.fill(); c.stroke(); }
  for (const a of G.armies) { c.fillStyle = OWNER_COLOR[a.owner]; c.fillRect(a.x * f - 1.5, a.y * f - 1.5, 3, 3); }
  c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.strokeRect(cam.x * f, cam.y * f, cv.clientWidth / cam.z * f, cv.clientHeight / cam.z * f);
}
function miniJump(e) { const mc = $('#mini'), r = mc.getBoundingClientRect(), f = W / r.width; cam.x = (e.clientX - r.left) * f - cv.clientWidth / cam.z / 2; cam.y = (e.clientY - r.top) * f - cv.clientHeight / cam.z / 2; clampCam(); }
{
  const mc = $('#mini'); let down = false;
  mc.addEventListener('pointerdown', (e) => { down = true; mc.setPointerCapture(e.pointerId); miniJump(e); e.stopPropagation(); });
  mc.addEventListener('pointermove', (e) => { if (down) miniJump(e); });
  mc.addEventListener('pointerup', () => { down = false; });
  const zc = (f) => zoomAt(f, cv.clientWidth / 2, cv.clientHeight / 2);
  $('#zIn').onclick = () => zc(1.3); $('#zOut').onclick = () => zc(1 / 1.3);
  $('#zFit').onclick = () => { if (!isWorld()) { cam.z = camBounds().minZ; cam.x = 0; cam.y = 0; return; } const home = G.nodes.find((n) => n.owner === G.me); cam.z = camBounds().minZ; cam.x = 0; cam.y = 0; clampCam(); if (G.fitted && home) { cam.z = 1; cam.x = home.x - cv.clientWidth / 2; cam.y = home.y - cv.clientHeight / 2; clampCam(); } G.fitted = !G.fitted; };
}
function updateModeInfo() {
  const el = $('#modeInfo');
  if (G.m2 && m2Info(el)) return;
  if (G.surv) { el.classList.remove('hidden'); el.textContent = `Oleada ${G.surv.wave} · ${Math.max(0, Math.ceil(G.surv.next))} s · Próx: ${SURV_TYPES[survType(G.surv.wave + 1)].name}`; }
  else if (G.rules && G.rules.limited) { el.classList.remove('hidden'); el.textContent = '🪖 Reserva: ' + Object.keys(G.owners).map((o) => `${+o === 1 ? 'Tú' : OWNER_NAME[o].replace('Reino ', '')} ${Math.max(0, Math.floor(G.owners[o].reserve))}`).join(' · '); }
  else if (G.cfg.mode === 'teams') { const nm = (o) => (+o === 1 ? 'Tú' : OWNER_NAME[o].replace('Reino ', '')), al = Object.keys(G.owners).filter((o) => +o !== 1 && allied(1, o)).map(nm), en = Object.keys(G.owners).filter((o) => !allied(1, o) && !G.owners[o].out && G.owners[o].alive !== false).map(nm); el.classList.remove('hidden'); el.textContent = `🤝 Tú + ${al.join(', ')}  ⚔ ${en.join(', ')}`; }
  else if (G.puzzle) { const P = G.puzzle; el.classList.remove('hidden'); el.textContent = `Envíos ${P.sends}/${P.max} · ★★★ con ${P.min} o menos`; }
  else if (G.tl) { el.classList.remove('hidden'); el.textContent = `⏱ ${Math.ceil(G.taLeft)} s · Puntos ${taScore()}`; }
  else if (G.decap) { el.classList.remove('hidden'); el.textContent = '👑 Reyes en pie: ' + Object.keys(G.owners).filter((o) => !G.owners[o].out && G.nodes.some((n) => n.king === +o && n.owner === +o)).length; }
  else if (G.hillTime) { el.classList.remove('hidden'); el.textContent = '👑 ' + Object.keys(G.hillTime).map((o) => `${+o === 1 ? 'Tú' : OWNER_NAME[o]} ${Math.floor(G.hillTime[o])}/${G.goal}`).join(' · '); }
  else el.classList.add('hidden');
}
function startDemo() {
  newGame({ demo: true, mode: 'demo', seed: 1 + Math.floor(Math.random() * 9999), n: 14, enemies: 2, diff: 1, neutral: 0.8, par: 1 });
  for (const o in G.owners) G.owners[o].ai = true;
  G.speed = 2; showHud(false);
}
function checkEnd() {
  if (G.demo) {
    const alive = Object.keys(G.owners).filter((o) => G.nodes.some((n) => n.owner == o) || G.armies.some((a) => a.owner == o));
    if (alive.length <= 1 && (G.demoEnd = (G.demoEnd || 0) + 1) > 90) startDemo();
    return;
  }
  if (G.decap) for (const o in G.owners) { // rey caído: el reino queda eliminado y sus edificios pasan a neutrales
    const K = G.nodes.find((n) => n.king === +o);
    if (K && K.owner !== +o && !G.owners[o].out) {
      G.owners[o].out = true; for (const n of G.nodes) if (n.owner == o) { n.owner = 0; n.troops = Math.max(2, Math.min(n.troops, 12)); n.pop = 0.5; } for (const a of G.armies) if (a.owner == o) a.count = 0;
      G.terrDirty = true; addFx(K.x, K.y - 40, '👑 ¡Rey caído!', '#ffd24a'); impact(7, 0.4, 40);
    }
  }
  let aliveFoes = 0, humanAlive = false; const aliveTeams = new Set();
  for (const o in G.owners) {
    let alive = G.nodes.some((n) => n.owner == o) || G.armies.some((a) => a.owner == o);
    if (alive && G.rules && G.rules.limited && G.owners[o].reserve < 1 && !G.armies.some((a) => a.owner == o && a.count > 0) && !G.nodes.some((n) => n.owner == o && n.troops >= 1)) { // sin soldados ni reserva: eliminado
      alive = false; if (!G.owners[o].out) { G.owners[o].out = true; for (const n of G.nodes) if (n.owner == o) { n.owner = 0; n.troops = 2; } G.terrDirty = true; addFx(W / 2, 60, '🪖 ' + (isHuman(o) ? 'Te quedaste sin soldados' : OWNER_NAME[o] + ' se quedó sin soldados'), '#ffd0a0'); }
    }
    G.owners[o].alive = alive;
    if (alive) { aliveTeams.add(G.team[o] !== undefined ? 't' + G.team[o] : 'o' + o); if (isHuman(o)) humanAlive = true; else if (![...G.humans].some((h) => allied(h, o))) aliveFoes++; }
  }
  if (G.cfg.versus) { // duelo entre personas: gana el último equipo en pie
    if (aliveTeams.size <= 1) { const w = Object.keys(G.owners).find((o) => G.owners[o].alive); G.winner = w ? +w : 0; endGame(!!w && allied(G.me, w)); }
    return;
  }
  if (G.puzzle && !G.over && aliveFoes > 0) { // sin envíos o sin tropas con las que atacar: desafío fallido
    const flying = G.armies.some((a) => isHuman(a.owner) && a.count > 0), canSend = G.nodes.some((n) => isHuman(n.owner) && n.troops >= 1);
    if (!flying && (G.puzzle.sends >= G.puzzle.max || !canSend)) { endGame(false); return; }
  }
  if (G.m2 && m2Check(humanAlive)) return;
  if (!humanAlive) endGame(false);
  else if (G.surv) { if (G.nodes.every((n) => n.owner === 1) && !G.armies.some((a) => a.owner !== 1 && a.count > 0)) endGame(true); return; } // supervivencia: ganas al conquistar todos los edificios y vencer a la horda en pie; si no, resistes
  else if (aliveFoes === 0) endGame(true);
}

// ───────────────────────── IA ─────────────────────────
function aiThink(me, dt) {
  G.aiTimers[me] -= dt;
  if (G.aiTimers[me] > 0) return;
  const D0 = DIFFS[G.owners[me].diff], pg = (G.cfg && G.cfg.prog) || 0, D = pg ? { ...D0, think: D0.think * (1 - 0.3 * pg), margin: D0.margin * (1 - 0.1 * pg) } : D0; // la IA piensa más rápido y arriesga más según avanza la campaña
  G.aiTimers[me] = D.think * (0.8 + Math.random() * 0.4);
  // presión: si la partida se alarga, la IA se arriesga más (evita tablas eternas)
  const press = G.rules && (G.rules.limited || G.rules.world) ? Math.min(1, Math.max(0, G.time - D.grace) / 40) : Math.min(1, Math.max(0, G.time - D.grace - 60) / 180), margin = Math.max(0.85, D.margin * (1 - 0.6 * press)), keep = D.keep * (1 - 0.6 * press);
  const mine = G.nodes.filter((n) => n.owner === me);
  if (!mine.length) return;
  const ow = G.owners[me];
  // 1) Mejorar el edificio más rentable
  const calm = (n) => !G.adj[n.id].some((e) => { const o = G.nodes[e.to]; return !allied(o.owner, me) && o.owner !== 0 && o.troops > n.troops * 0.8; });
  const ups = mine.filter((n) => canUpgrade(n) && n.troops >= nodeCap(n) * 0.9 && calm(n)).sort((a, b) => TYPES[b.type].prod[b.lvl - 1] - TYPES[a.type].prod[a.lvl - 1]);
  if (ups.length && G.time > 8) upgradeNode(ups[0]);
  if (rule('walls') && !isHuman(me)) { // Imperio: la IA también fortifica los edificios de la frontera con su oro
    const wn = mine.filter((n) => (n.wall || 0) < 2 && n.troops >= 8 && G.adj[n.id].some((e) => { const o = G.nodes[e.to]; return o.owner && !allied(o.owner, me); })).sort((a, b) => b.troops - a.troops)[0];
    if (wn && ow.gold >= WALL_COST[wn.wall || 0]) { ow.gold -= WALL_COST[wn.wall || 0]; wn.wall = (wn.wall || 0) + 1; wn.pop = 0.4; addFx(wn.x, wn.y, '🧱', '#d8d0c0'); }
  }
  const hostile = (n) => !allied(n.owner, me);
  const isFront = (n) => G.adj[n.id].some((e) => hostile(G.nodes[e.to]));
  const front = mine.filter(isFront);
  // 2) Concentrar fuerzas: el excedente del interior marcha hacia la frontera
  for (const n of mine) {
    if (isFront(n) || n.troops < nodeCap(n) * D.stage) continue;
    let bestF = null;
    for (const f of front) { const sp = shortestPath(n.id, f.id); if (sp && sp.path.every((id) => G.nodes[id].owner === me) && (!bestF || sp.len < bestF.len)) bestF = { id: f.id, len: sp.len }; }
    if (bestF) sendArmy(n, bestF.id, 0.7);
  }
  // 3) Atacar: reunir tropas de todos los edificios cercanos contra el mejor objetivo adyacente
  const cand = new Set();
  for (const n of front) for (const e of G.adj[n.id]) if (hostile(G.nodes[e.to])) cand.add(e.to);
  const hillNode = G.nodes.find((n) => n.hill && !allied(n.owner, me));
  if (hillNode) cand.add(hillNode.id); // el trono siempre es un objetivo, aunque no esté en la frontera
  let best = null;
  for (const id of cand) {
    const t = G.nodes[id];
    if (t.owner !== 0 && G.time < D.grace) continue; // periodo de gracia: solo expande a tierras neutrales
    const need = t.troops * nodeDef(t) * margin + 3;
    let avail = 0; const srcs = [];
    for (const n of mine) {
      const sp = shortestPath(n.id, id);
      if (!sp || sp.len > (G.cfg.world ? 1500 : 720)) continue;
      const threatened = G.adj[n.id].some((e) => { const o = G.nodes[e.to]; return !allied(o.owner, me) && o.owner !== 0 && o.troops > n.troops * 0.8; });
      const a = Math.floor(n.troops * (1 - (threatened ? 0.5 : keep)));
      if (a >= 3) { srcs.push({ n, a, len: sp.len }); avail += a; }
    }
    if (avail < need) continue;
    const val = { castle: 3, stable: 2.1, armory: 2.1, village: 1.6, tower: 1.4, mine: 1.9, archers: 1.8, hospital: 1.6, port: 2.0 }[t.type] * (t.hill ? 4 : 1) * (isHuman(t.owner) ? 1.15 : 1) * (t.king && t.owner === t.king ? 1.5 : 1);
    const score = val / (need + 5) * 30 / (1 + srcs.reduce((s, x) => s + x.len, 0) / srcs.length / 250);
    if (!best || score > best.score) best = { id, need, srcs, score };
  }
  if (!best) return;
  best.srcs.sort((a, b) => a.len - b.len);
  let remaining = best.need * 1.12;
  if (G.cfg.world) { // mapa enorme: el objetivo se refuerza durante el viaje (sobre todo por mar), así que se ataca con holgura y los edificios que acumulan tropas de más las lanzan
    remaining = best.need * 1.3 + 5;
    for (const s of best.srcs) { const extra = Math.floor((s.n.troops - nodeCap(s.n)) * 0.8); if (extra >= 5) { const send = Math.min(s.a, extra); sendArmy(s.n, best.id, send / Math.max(1, s.n.troops)); remaining -= send; s.a -= send; } }
  }
  for (const s of best.srcs) {
    if (remaining <= 0) break;
    const send = Math.min(s.a, Math.ceil(remaining));
    sendArmy(s.n, best.id, send / Math.max(1, s.n.troops));
    remaining -= send;
  }
}

// ───────────────────────── Render ─────────────────────────
const cv = $('#cv'), ctx = cv.getContext('2d');
let scale = 1, terr = null, terrCtx = null;

// Calidad adaptable: tope de resolución interna y bajada automática si los fps son bajos
const IS_TOUCH = matchMedia('(pointer: coarse)').matches; // iPad / móvil: todo se puede hacer con el dedo
const Q = { cap: +(localStorage.getItem('battlelands.qcap') || (IS_TOUCH ? 1.6 : 1.3)), low: false, fixed: false, ultra: false, ultraOff: false };
Q.low = Q.cap < 1.05;
const WORLD_W = 2800, WORLD_H = 1800;
const cam = { x: 0, y: 0, z: 1 }; // Guerra Mundial: cámara (z = píxeles CSS por unidad de mundo)
const isWorld = () => !!(G && G.cfg && G.cfg.world);
let lastScale = 0;
const camBounds = () => (isWorld() ? { minZ: Math.max(viewW() / W, viewH() / H), maxZ: 1.7 } : { minZ: scale, maxZ: scale * 2.4 }); // mapas normales: zoom desde «ver todo» hasta x2,4
function clampCam() { // en mapas normales se permite mover un poco más allá del borde para alcanzar edificios que quedan bajo la barra superior
  const vw = cv.clientWidth / cam.z, vh = cv.clientHeight / cam.z, m = isWorld() ? 0 : 90;
  cam.x = Math.max(-m, Math.min(Math.max(-m, W - vw + m), cam.x)); cam.y = Math.max(-m, Math.min(Math.max(-m, H - vh + m), cam.y));
}
function zoomAt(f, sx, sy) { // sx, sy: posición en píxeles CSS dentro del lienzo
  const wx = cam.x + sx / cam.z, wy = cam.y + sy / cam.z, b = camBounds();
  cam.z = Math.max(b.minZ, Math.min(b.maxZ, cam.z * f)); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam();
}
function resize() {
  if (isWorld()) { // el lienzo ocupa toda la ventana; el mapa se mueve con la cámara
    const vw = viewW(), vh = viewH(), kk = Math.min(window.devicePixelRatio || 1, Q.cap);
    scale = 1; cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; cv.width = Math.round(vw * kk); cv.height = Math.round(vh * kk); cv._k = kk;
    const hud = $('#hud'); hud.style.width = vw + 'px'; hud.style.height = vh + 'px';
    const touch2 = matchMedia('(pointer: coarse)').matches, ui = touch2 ? 1 : Math.max(1, Math.min(1.15, Math.min(vw / 1400, vh / 820)));
    document.documentElement.style.setProperty('--ui', (vw < 1100 ? Math.max(0.72, vw / 1100) : ui).toFixed(2)); fitPin();
    hud.style.fontSize = '16px'; hud.classList.toggle('narrow', vw < 900);
    const b = camBounds(); cam.z = Math.max(b.minZ, Math.min(b.maxZ, cam.z)); clampCam();
    if (!G.bgBuilt) { G.bgBuilt = true; buildBackground(); }
    return;
  }
  refitWorld();
  const touch = matchMedia('(pointer: coarse)').matches; // en táctil no hay mínimos: se ajusta a la pantalla
  const vw = touch ? viewW() : Math.max(viewW(), 900), vh = touch ? viewH() : Math.max(viewH(), 560); // ancho/alto mínimos solo en escritorio
  scale = Math.min(vw / W, vh / H);
  const dpr = window.devicePixelRatio || 1;
  cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
  const kk = Math.min(scale * dpr, Q.cap);
  cv.width = Math.round(W * kk); cv.height = Math.round(H * kk);
  cv._k = cv.width / W;
  const hud = $('#hud'); hud.style.width = W * scale + 'px'; hud.style.height = H * scale + 'px';
  const touch2 = matchMedia('(pointer: coarse)').matches, ui = touch2 ? 1 : Math.max(1, Math.min(1.15, Math.min(viewW() / 1400, viewH() / 820))); // interfaz más grande en pantallas grandes
  { const hw = W * scale, sm = Math.max(0.72, Math.min(1, hw / 1100)); document.documentElement.style.setProperty('--ui', (hw < 1100 ? sm : ui).toFixed(2)); } fitPin(); // pantallas pequeñas: se reduce toda la interfaz en vez de recolocarla
  const fs = Math.max(11, Math.min(18, 16 * scale)); hud.style.fontSize = fs + 'px'; hud.classList.toggle('narrow', W * scale < (IS_TOUCH ? 900 : 700));
  { const rel = lastScale && cam.z ? cam.z / lastScale : 1, b = camBounds(); lastScale = scale; cam.z = Math.max(b.minZ, Math.min(b.maxZ, scale * rel)); clampCam(); }
  if (G) buildBackground();
}
let rsT = 0;
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(resize, 150); });
window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(resize, 150); });

function buildBackground() {
  Art.build(G, G.cfg.world ? 1.1 : cv._k, W, H);
  if (G.cfg.world) { // minimapa: el terreno reducido, una sola vez
    const mm = document.createElement('canvas'); mm.width = 220; mm.height = Math.round(220 * H / W); mm.getContext('2d').drawImage(Art.base, 0, 0, mm.width, mm.height); G.mini = mm;
  }
  if (Art.isl && Art.bi.boats) Art.boats(W, H); else Art.boatLines = [];
  terr = document.createElement('canvas'); terr.width = G.cfg.world ? Math.round(W / 6) : 200; terr.height = G.cfg.world ? Math.round(H / 6) : 128; terrCtx = terr.getContext('2d');
  G.terrDirty = true;
}

function buildTerritory() {
  const cw = terr.width, ch = terr.height, img = terrCtx.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const px = (x + 0.5) * (W / cw), py = (y + 0.5) * (H / ch);
    if (!Art.isLand(px, py)) continue;
    let bd = Infinity, bn = null;
    for (const n of G.nodes) { const d = Math.hypot(n.x - px, n.y + 8 - py) / (1 + 0.1 * n.lvl); if (d < bd) { bd = d; bn = n; } }
    if (!bn || !bn.owner || bd > terrR(bn)) continue;
    const col = OWNER_COLOR[bn.owner], i = (y * cw + x) * 4;
    img.data[i] = parseInt(col.slice(1, 3), 16); img.data[i + 1] = parseInt(col.slice(3, 5), 16); img.data[i + 2] = parseInt(col.slice(5, 7), 16);
    img.data[i + 3] = 70;
  }
  terrCtx.putImageData(img, 0, 0);
  G.terrDirty = false;
}
const terrR = (n) => 84 + n.lvl * 8;

// Borde punteado alrededor de cada territorio (unión de círculos por dueño)
function drawBorders(c) {
  c.lineCap = 'round';
  for (const n of G.nodes) {
    if (!n.owner) continue;
    const r = terrR(n), cy = n.y + 8, N = 56;
    c.strokeStyle = OWNER_COLOR[n.owner]; c.lineWidth = 3.4;
    for (let i = 0; i < N; i += 2) {
      const a0 = (i / N) * 6.2832, a1 = ((i + 1.1) / N) * 6.2832, mx = n.x + Math.cos(a0) * r, my = cy + Math.sin(a0) * r;
      if (G.nodes.some((m) => m !== n && m.owner === n.owner && Math.hypot(mx - m.x, my - (m.y + 8)) < terrR(m) - 2)) continue;
      c.beginPath(); c.arc(n.x, cy, r, a0, a1); c.stroke();
    }
  }
}

function lg2(c, y) { const gr = c.createLinearGradient(0, y - 10, 0, y + 12); gr.addColorStop(0, '#fff1a0'); gr.addColorStop(1, '#d99a1c'); return gr; }
function drawParticles(c) {
  for (const p of G.parts) {
    const u = p.t / p.life, al = Math.max(0, 1 - u);
    c.globalAlpha = al;
    if (p.k === 'spark') { c.strokeStyle = p.col; c.lineWidth = p.size; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); c.stroke(); }
    else if (p.k === 'dust' || p.k === 'smoke') { c.globalAlpha = al * (p.k === 'smoke' ? 0.6 : 0.45); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.size * (1 + u * (p.k === 'smoke' ? 2.4 : 1.2)), 0, 7); c.fill(); }
    else if (p.k === 'arrow') {
      c.globalAlpha = 1; const px = p.x + (p.tx - p.x) * u, py = p.y + (p.ty - p.y) * u - 30 * Math.sin(u * Math.PI);
      const dx = p.tx - p.x, dy = p.ty - p.y - 30 * Math.PI * Math.cos(u * Math.PI), L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      c.strokeStyle = '#4a3320'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(px - ux * 9, py - uy * 9); c.lineTo(px, py); c.stroke();
      c.fillStyle = '#e8ecef'; c.beginPath(); c.moveTo(px + ux * 3.5, py + uy * 3.5); c.lineTo(px - uy * 1.8, py + ux * 1.8); c.lineTo(px + uy * 1.8, py - ux * 1.8); c.fill();
    }
    else if (p.k === 'confetti') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.size, -p.size / 2, p.size * 2, p.size); c.restore(); }
    else if (p.k === 'ring') { c.strokeStyle = p.col; c.lineWidth = 5 * al; c.beginPath(); c.ellipse(p.x, p.y, p.size + u * 70, (p.size + u * 70) * 0.5, 0, 0, 7); c.stroke(); }
  }
  c.globalAlpha = 1;
}

function drawSoldierRaw(c, x, y, col, f, ph, s, walk, gold, u) {
  const bob = walk ? Math.abs(Math.sin(ph)) * 1.8 : 0, sw = walk ? Math.sin(ph) * 3.5 : 0;
  c.save(); c.translate(x, y); c.scale(s, s); c.translate(-x, -y);
  c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x, y + 8, 5.5, 2.2, 0, 0, 7); c.fill();
  c.strokeStyle = '#2a1a08'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 1.5, y + 3 - bob); c.lineTo(x - 1.5 + sw, y + 8); c.moveTo(x + 1.5, y + 3 - bob); c.lineTo(x + 1.5 - sw, y + 8); c.stroke();
  c.strokeStyle = '#6b4a22'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + f * 3, y + 4 - bob); c.lineTo(x + f * 7, y - 15 - bob); c.stroke();
  c.fillStyle = '#d8dde2'; c.beginPath(); c.moveTo(x + f * 7, y - 18 - bob); c.lineTo(x + f * 5.4, y - 14 - bob); c.lineTo(x + f * 8.6, y - 14.5 - bob); c.fill();
  if (u) { c.fillStyle = shade(col, -0.32); c.strokeStyle = '#1b1208'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x - f * 2.4, y - 4 - bob); c.quadraticCurveTo(x - f * 8.5, y + 1 - bob, x - f * 7 + sw * 0.3, y + 6.5); c.lineTo(x - f * 1.2, y + 3 - bob); c.closePath(); c.fill(); c.stroke(); } // capa
  c.fillStyle = col; c.strokeStyle = '#1b1208'; c.lineWidth = 1; c.beginPath(); c.roundRect(x - 3.6, y - 4 - bob, 7.2, 8, 2); c.fill(); c.stroke();
  if (u) { c.fillStyle = '#6b4a22'; c.fillRect(x - 3.6, y + 0.8 - bob, 7.2, 1.4); c.fillStyle = shade(col, 0.35); c.fillRect(x - 3, y - 3.4 - bob, 2.2, 3.2); } // cinturón y brillo
  c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(x, y - 7.2 - bob, 3.3, 0, 7); c.fill(); c.stroke();
  c.fillStyle = gold ? '#f0c63e' : '#aeb4bc'; c.beginPath(); c.arc(x, y - 8 - bob, 3.4, Math.PI, 0); c.fill(); c.stroke();
  if (u) { c.fillStyle = col; c.beginPath(); c.moveTo(x - f * 0.6, y - 11.2 - bob); c.quadraticCurveTo(x - f * 2, y - 16.5 - bob, x - f * 6.4, y - 14 - bob + sw * 0.15); c.quadraticCurveTo(x - f * 3.6, y - 13 - bob, x + f * 0.8, y - 11 - bob); c.fill(); c.stroke(); } // penacho
  c.fillStyle = col; c.strokeStyle = gold ? '#ffd84a' : '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(x - f * 4, y - 0.5 - bob, 3.3, 0, 7); c.fill(); c.stroke();
  c.restore();
}
// Caché de soldados: cada pose se dibuja una vez en un sprite y luego solo se estampa (antes: ~15 trazados por soldado y fotograma)
const SOLD = {};
function unitSprite(kind, col, f, fr, gold, u) {
  const key = kind + col + f + '|' + fr + '|' + (gold ? 1 : 0) + (u ? 'u' : ''), hit = SOLD[key]; if (hit) return hit;
  const SC = u ? 3 : 2.4, knight = kind === 'k', w = knight ? 46 : 30, h = 42, ox = knight ? 20 : 15, oy = 30;
  const o = document.createElement('canvas'); o.width = Math.ceil(w * SC); o.height = Math.ceil(h * SC);
  const g = o.getContext('2d'); g.scale(SC, SC);
  if (knight) drawKnightRaw(g, ox, oy, col, f, fr * Math.PI * 2 / 12 / 1.25, 1, gold, u); else drawSoldierRaw(g, ox, oy, col, f, kind === 'g' ? 0 : fr * Math.PI * 2 / 12, 1, kind === 's', gold, u);
  return (SOLD[key] = { o, w, h, ox, oy });
}
function drawSoldier(c, x, y, col, f, ph, s, walk, gold) {
  const fr = walk ? Math.floor((((ph % 6.2832) + 6.2832) % 6.2832) / 6.2832 * 12) % 12 : 0, u = Q.ultra, sp = unitSprite(walk ? 's' : 'g', col, f, fr, gold, u);
  c.drawImage(sp.o, x - sp.ox * s, y - sp.oy * s, sp.w * s, sp.h * s);
}
function drawKnight(c, x, y, col, f, ph, s, gold) {
  const fr = Math.floor((((ph * 1.25) % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 12) % 12, sp = unitSprite('k', col, f, fr, gold, Q.ultra);
  c.drawImage(sp.o, x - sp.ox * s, y - sp.oy * s, sp.w * s, sp.h * s);
}
// Guardias parados junto al edificio: se ve cuántas tropas hay dentro
const GARR = [[-34, 12], [34, 12], [-45, 18], [45, 18], [-27, 21], [27, 21]];
function drawGarrison(c, n, sc) {
  if (n.type !== 'castle') return; // solo el castillo muestra guardias
  const k = Math.min(6, Math.ceil(n.troops / (n.owner ? 7 : 9)));
  if (k < 1) return;
  const col = n.owner ? OWNER_COLOR[n.owner] : '#8f8f7c', t = performance.now() / 1000;
  for (let i = 0; i < k; i++) {
    const [dx, dy] = GARR[i], f = dx < 0 ? 1 : -1, sway = Math.sin(t * 1.6 + n.id * 1.3 + i) * 0.4;
    drawSoldier(c, n.x + dx * (0.9 + 0.1 * sc) + sway, n.y + 16 + dy, col, f, 0, 0.82, false);
  }
}

function drawKnightRaw(c, x, y, col, f, ph, s, gold, u) {
  const sw = Math.sin(ph * 1.25) * 3.2, bob = Math.abs(Math.sin(ph * 1.25)) * 1.2;
  c.save(); c.translate(x, y); c.scale(f * s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = '#0003'; c.beginPath(); c.ellipse(0, 9, 11, 2.6, 0, 0, 7); c.fill();
  c.strokeStyle = '#3a2412'; c.lineWidth = 2.2; c.beginPath();
  c.moveTo(-6, 5 - bob); c.lineTo(-6 + sw, 10); c.moveTo(-3, 5 - bob); c.lineTo(-3 - sw, 10); c.moveTo(5, 5 - bob); c.lineTo(5 + sw, 10); c.moveTo(8, 5 - bob); c.lineTo(8 - sw, 10); c.stroke();
  c.fillStyle = '#8a5a30'; c.strokeStyle = '#1b1208'; c.lineWidth = 1;
  c.beginPath(); c.ellipse(0, 3 - bob, 10, 4.8, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(6, 0 - bob); c.lineTo(10, -8 - bob); c.lineTo(15, -9 - bob); c.lineTo(17, -5 - bob); c.lineTo(13, -3 - bob); c.lineTo(10, 1 - bob); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#2a1a0c'; c.beginPath(); c.moveTo(-9, 1 - bob); c.quadraticCurveTo(-14, 4 - bob, -12, 9); c.lineTo(-9, 5 - bob); c.fill();
  c.fillStyle = col; c.beginPath(); c.rect(-3, -1 - bob, 7, 3.2); c.fill(); c.stroke(); // manta
  c.fillStyle = col; c.beginPath(); c.roundRect(-3.2, -9 - bob, 6.4, 8, 2); c.fill(); c.stroke();
  c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(0, -11.5 - bob, 3, 0, 7); c.fill(); c.stroke();
  c.fillStyle = gold ? '#f0c63e' : '#aeb4bc'; c.beginPath(); c.arc(0, -12.3 - bob, 3.1, Math.PI, 0); c.fill(); c.stroke();
  if (u) { c.fillStyle = col; c.beginPath(); c.moveTo(-0.5, -14.8 - bob); c.quadraticCurveTo(-2, -20 - bob, -7, -17.5 - bob + Math.sin(ph) * 0.8); c.quadraticCurveTo(-4, -16.5 - bob, 0.8, -14.6 - bob); c.fill(); c.stroke(); c.fillStyle = shade(col, 0.3); c.fillRect(-9.5, 1 - bob, 2.2, 3.4); c.strokeStyle = '#d8d0b0'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(7.5, -1.5 - bob); c.lineTo(10, -7 - bob); c.stroke(); }
  c.strokeStyle = '#6b4a22'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(2, -4 - bob); c.lineTo(19, -14 - bob); c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(17, -13 - bob); c.lineTo(22, -11 - bob + Math.sin(ph) * 1); c.lineTo(17, -9.5 - bob); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = col; c.strokeStyle = gold ? '#ffd84a' : '#fff'; c.beginPath(); c.arc(-3.5, -3 - bob, 3, 0, 7); c.fill(); c.stroke();
  c.restore();
}
// Punto del camino a una distancia d detrás del líder (para marchar en fila siguiendo las curvas)
function armyPointAt(a, d) {
  let seg = a.seg, pos = a.pos - d;
  while (pos < 0 && seg > 0) { seg--; pos += dist(G.nodes[a.path[seg]], G.nodes[a.path[seg + 1]]); }
  if (pos < 0) return null; // todavía dentro del edificio de origen
  const i = a.path[seg], j = a.path[seg + 1]; if (j === undefined) return null;
  const t = pos / dist(G.nodes[i], G.nodes[j]), p = edgePoint(G.nodes, i, j, t), q = edgePoint(G.nodes, i, j, Math.min(1, t + 0.03));
  return { x: p.x, y: p.y + 8, dx: q.x - p.x, dy: q.y - p.y };
}
function drawShip(c, a) { // ejército en el mar: viaja en barco
  const col = OWNER_COLOR[a.owner], t = performance.now() / 1000, p = armyPointAt(a, 0) || { dx: 1, dy: 0 }, f = p.dx >= 0 ? 1 : -1, bob = Math.sin(t * 2.6 + a.x * 0.04) * 1.8, sc = 1 + Math.min(0.55, a.count / 120);
  c.save(); c.translate(a.x, a.y + 6 + bob); c.scale(f * sc, sc); c.rotate(Math.sin(t * 2.2 + a.y * 0.03) * 0.04); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-2, 9, 25, 4.5, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(0,30,60,.25)'; c.beginPath(); c.ellipse(0, 11, 20, 3, 0, 0, 7); c.fill();
  c.fillStyle = '#7b4a22'; c.strokeStyle = '#1b1208'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-23, -5); c.lineTo(22, -5); c.quadraticCurveTo(19, 7, 7, 9); c.lineTo(-13, 9); c.quadraticCurveTo(-21, 6, -23, -5); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#a56d36'; c.fillRect(-22, -5, 43, 3.4); c.strokeRect(-22, -5, 43, 3.4);
  c.fillStyle = col; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-15 + i * 8, 1.5, 2.6, 0, 7); c.fill(); c.stroke(); } // escudos en el casco
  c.strokeStyle = '#4a2f16'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-1, -5); c.lineTo(-1, -44); c.stroke();
  c.fillStyle = '#f4eddb'; c.strokeStyle = '#1b1208'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, -42); c.quadraticCurveTo(17, -28, 15, -12); c.lineTo(0, -12); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = col; c.fillRect(2, -31, 11, 6); c.fillStyle = col; const wv = Math.sin(t * 6) * 1.6; c.beginPath(); c.moveTo(-1, -44); c.lineTo(-12, -41 + wv); c.lineTo(-1, -37); c.closePath(); c.fill(); c.stroke();
  c.restore();
  const t2 = String(Math.round(a.count)); c.font = 'bold 14px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.strokeStyle = '#1b1208'; c.strokeText(t2, a.x, a.y - 56 * sc + 6); c.fillStyle = '#fff'; c.fillText(t2, a.x, a.y - 56 * sc + 6);
}
// ── Eventos caóticos: cada 25–40 s, avisados 3 s antes (terremoto, plaga, tormenta) ──
function eventsTick(dt) {
  const E = G.events; if (G.plague) { G.plague.t -= dt; if (G.plague.t <= 0) G.plague = null; } if (G.storm > 0) G.storm -= dt;
  if (E.warn) {
    E.warn.t -= dt;
    if (E.warn.t <= 0) {
      const w = E.warn; E.warn = null;
      if (w.type === 'quake') { const n = G.nodes[w.id]; if (n.owner) { const lost = Math.floor(n.troops * 0.4); n.troops -= lost; addFx(n.x, n.y - 30, '💥 -' + lost, '#ff9a6a'); impact(8, 0.5, 60); } n.pop = 0.5; }
      else if (w.type === 'plague') { G.plague = { x: w.x, y: w.y, r: 260, t: 20 }; toast('☣ La plaga detiene la producción de la zona'); }
      else { G.storm = 15; toast('⛈ ¡Tormenta! Los ejércitos van más lentos'); }
    }
    return;
  }
  E.next -= dt; if (E.next > 0) return;
  E.next = 25 + Math.random() * 15;
  const type = ['quake', 'plague', 'storm'][(Math.random() * 3) | 0], owned = G.nodes.filter((n) => n.owner), pick = (owned.length ? owned : G.nodes)[(Math.random() * (owned.length || G.nodes.length)) | 0];
  E.warn = { type, t: 3, id: pick.id, x: pick.x, y: pick.y };
  toast(type === 'quake' ? '⚠ ¡Terremoto en 3 s!' : type === 'plague' ? '⚠ ¡Plaga en 3 s!' : '⚠ ¡Tormenta en 3 s!');
}
function drawEvents(c, vx0, vy0, vwu, vhu, t) {
  const E = G.events; if (!E) return;
  if (E.warn && E.warn.type !== 'storm') { const w = E.warn, r = (w.type === 'quake' ? 70 : 260) * (0.85 + 0.15 * Math.sin(t * 14)); c.strokeStyle = w.type === 'quake' ? '#ff7a3a' : '#9be05a'; c.lineWidth = 5; c.setLineDash([12, 8]); c.beginPath(); c.arc(w.x, w.y + 16, r, 0, 7); c.stroke(); c.setLineDash([]); }
  if (G.plague) { const p = G.plague, a = Math.min(1, p.t / 3); c.fillStyle = `rgba(120,200,60,${0.16 * a + 0.04 * Math.sin(t * 3)})`; c.beginPath(); c.arc(p.x, p.y + 16, p.r, 0, 7); c.fill(); c.strokeStyle = `rgba(140,220,70,${0.6 * a})`; c.lineWidth = 3; c.stroke(); }
  if (G.storm > 0 || (E.warn && E.warn.type === 'storm')) {
    const a = G.storm > 0 ? Math.min(1, G.storm / 2) : 0.25; c.fillStyle = `rgba(20,30,60,${0.28 * a})`; c.fillRect(vx0, vy0, vwu, vhu);
    c.strokeStyle = `rgba(190,210,255,${0.45 * a})`; c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i < 70; i++) { const x = vx0 + ((i * 97.3 + t * 260) % vwu), y = vy0 + ((i * 61.7 + t * 520) % vhu); c.moveTo(x, y); c.lineTo(x - 6, y + 16); } c.stroke();
  }
}
function drawFog(c, k, setW, vx0, vy0, vwu, vhu) { // niebla de guerra: solo se ve cerca de tus edificios y ejércitos
  const w = cv.width, h = cv.height; if (!G.fogC || G.fogC.width !== w || G.fogC.height !== h) { G.fogC = document.createElement('canvas'); G.fogC.width = w; G.fogC.height = h; }
  const f = G.fogC.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, w, h);
  f.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k); f.fillStyle = 'rgba(6,10,18,.97)'; f.fillRect(vx0 - 4, vy0 - 4, vwu + 8, vhu + 8); f.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => { const gr = f.createRadialGradient(x, y, r * 0.55, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = gr; f.fillRect(x - r, y - r, 2 * r, 2 * r); };
  for (const n of G.nodes) if (allied(G.me, n.owner) && n.owner) hole(n.x, n.y + 10, 230 + 25 * n.lvl);
  for (const a of G.armies) if (allied(G.me, a.owner) && a.count > 0) hole(a.x, a.y, 120);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(G.fogC, 0, 0); setW();
}
function drawArmy(c, a) {
  if (a.path && G.seaSet && G.seaSet.has(a.path[a.seg] + '-' + a.path[a.seg + 1])) return drawShip(c, a);
  const f = a.fx || 1, t = performance.now() / 1000, col = OWNER_COLOR[a.owner];
  if (a.boss) { c.strokeStyle = '#ff3a2a'; c.lineWidth = 3; c.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 120); c.beginPath(); c.ellipse(a.x - 10 * f, a.y + 4, 40, 24, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
  if (Q.ultra && a.path) { // polvo del camino tras la columna
    for (let i = 0; i < 4; i++) { const p = armyPointAt(a, 16 + i * 13); if (!p) break; const wv = Math.sin(t * 3 + i * 1.9 + a.x * 0.05); c.fillStyle = `rgba(196,172,128,${0.2 - i * 0.04})`; c.beginPath(); c.arc(p.x - wv * 2, p.y + 2 - i * 1.5 - Math.abs(wv) * 2, 4.5 + i * 2.4, 0, 7); c.fill(); }
  }
  const knights = a.fast, n = Math.max(1, Math.min(a.boss ? 24 : 150, Math.round(a.count))); // un soldado por cada unidad
  const s = knights ? Math.max(0.75, 1.05 - n * 0.01) : Math.max(0.82, 1.25 - n * 0.015);
  const abreast = n <= 20 ? 1 : n <= 60 ? 2 : n <= 120 ? 3 : 4, sp = (knights ? 17 : 9.5) * s, lat = (knights ? 13 : 9) * s;
  const slots = [];
  for (let i = 0; i < n; i++) {
    const rank = Math.floor(i / abreast), lane = i % abreast;
    const p = a.path ? armyPointAt(a, rank * sp + (lane % 2) * sp * 0.5) : { x: a.x - rank * sp * f, y: a.y, dx: f, dy: 0 };
    if (!p) continue;
    const L = Math.hypot(p.dx, p.dy) || 1, nx = -p.dy / L, ny = p.dx / L, off = (lane - (abreast - 1) / 2) * lat;
    slots.push([p.x + nx * off, p.y + ny * off * 0.8, i, p.dx >= 0 ? 1 : -1]);
  }
  if (!slots.length) slots.push([a.x, a.y, 0, f]);
  slots.sort((p, q) => p[1] - q[1]);
  for (const [px2, py2, i, ff] of slots) { if (knights) drawKnight(c, px2, py2, col, ff, t * 10 + i * 1.7, s, a.gold); else drawSoldier(c, px2, py2, col, ff, t * 10 + i * 1.7, s, true, a.gold); }
  // estandarte del grupo (al frente de la fila)
  const px = a.x + 4 * f, py = a.y - 10 * s; c.strokeStyle = '#5a3a1c'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(px, py + 4); c.lineTo(px, py - 24); c.stroke();
  const wv = Math.sin(t * 7) * 1.5; c.fillStyle = col; c.strokeStyle = '#1b1208'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(px, py - 24); c.lineTo(px + 10 * f, py - 22 + wv); c.lineTo(px + 8.5 * f, py - 18.5 - wv * 0.5); c.lineTo(px + 10 * f, py - 15 + wv); c.lineTo(px, py - 14); c.closePath(); c.fill(); c.stroke();
  const t2 = String(Math.round(a.count));
  c.font = 'bold 14px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 3.5; c.strokeStyle = '#1b1208'; c.strokeText(t2, a.x - 8 * f, a.y + 22); c.fillStyle = '#fff'; c.fillText(t2, a.x - 8 * f, a.y + 22);
}

// Flechas de selección y de ataque: qué tengo seleccionado y hacia dónde voy a enviar
function arrowHead(c, x, y, ang, sz, col) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col; c.strokeStyle = '#1b1208'; c.lineWidth = 1.6; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-sz, -sz * 0.62); c.lineTo(-sz * 0.7, 0); c.lineTo(-sz, sz * 0.62); c.closePath(); c.fill(); c.stroke(); c.restore();
}
function drawSelectionArrows(c) {
  if (!OPTS.arrows) return;
  const srcs = new Set(G.selected); if (G.drag) { srcs.add(G.drag.from); if (G.dragSel) G.dragSel.forEach((id) => srcs.add(id)); }
  if (!srcs.size) return;
  const t = performance.now() / 1000, bob = Math.sin(t * 6) * 3;
  for (const id of srcs) { // flechas laterales que apuntan al edificio seleccionado
    const n = G.nodes[id]; if (!n || n.owner !== G.me) continue; const sc = nodeScale(n), off = 46 * sc + 8 + bob, y = n.y + 8;
    arrowHead(c, n.x - off, y, 0, 11, '#ffe27a'); arrowHead(c, n.x + off, y, Math.PI, 11, '#ffe27a');
  }
  const tgt = nodeAt(G.mouse.x, G.mouse.y);
  if (!tgt) return;
  const mine = tgt.owner === G.me, col = mine ? '#7dff8a' : '#ff6b5a';
  let any = false;
  for (const id of srcs) {
    const n = G.nodes[id]; if (!n || n.owner !== G.me || n.id === tgt.id) continue;
    const sp = shortestPath(n.id, tgt.id); if (!sp) continue; any = true;
    const pts = sp.path.map((i) => [G.nodes[i].x, G.nodes[i].y + 10]);
    c.save(); c.setLineDash([9, 7]); c.lineDashOffset = -t * 30; c.lineWidth = 4; c.strokeStyle = '#1b1208cc'; c.lineJoin = 'round';
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    c.lineWidth = 2.4; c.strokeStyle = col; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.restore();
    const [x1, y1] = pts[pts.length - 2], [x2, y2] = pts[pts.length - 1], ang = Math.atan2(y2 - y1, x2 - x1), r = 30;
    arrowHead(c, x2 - Math.cos(ang) * r, y2 - Math.sin(ang) * r, ang, 14, col);
  }
  if (any) { // marca del objetivo: flecha que baja sobre él y anillo
    const sc = nodeScale(tgt), fp = Art.flagPos(tgt.type, tgt.lvl), ty = tgt.y + 16 + (fp[1] - 84) * sc - 26 + bob;
    c.strokeStyle = col; c.lineWidth = 3; c.globalAlpha = 0.9; c.beginPath(); c.ellipse(tgt.x, tgt.y + 16, 46 * sc + 8, 23 * sc + 4, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
    arrowHead(c, tgt.x, ty + 14, Math.PI / 2, 14, col);
  }
}

function drawSwords(c, x, y, a, sc) { // espadas cruzadas sobre el edificio en combate
  const s = 0.9 + 0.25 * sc, bob = Math.sin(performance.now() / 90) * 1.5;
  c.save(); c.translate(x, y + bob); c.scale(s, s); c.globalAlpha = a; c.lineCap = 'round';
  c.fillStyle = 'rgba(40,10,5,.55)'; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill();
  for (const d of [-1, 1]) {
    c.save(); c.rotate(d * 0.78);
    c.strokeStyle = '#2a1a08'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -13); c.lineTo(0, 7); c.stroke();
    c.strokeStyle = '#e8eef4'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 6); c.stroke();
    c.strokeStyle = '#2a1a08'; c.lineWidth = 5; c.beginPath(); c.moveTo(-5, 6); c.lineTo(5, 6); c.stroke();
    c.strokeStyle = '#e0a82a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-4.5, 6); c.lineTo(4.5, 6); c.stroke();
    c.strokeStyle = '#6b4423'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 7); c.lineTo(0, 12); c.stroke();
    c.restore();
  }
  c.restore();
}
function drawLabel(c, n, x, y) { // placa metálica con el color del dueño
  const own = n.owner > 0, txt = `${Math.floor(n.troops)} / ${Math.floor(nodeCap(n))}`;
  c.font = 'bold 14px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(txt).width + 18, col = own ? OWNER_COLOR[n.owner] : '#7a8a5a', x0 = x - w / 2, y0 = y - 11;
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(x0 + 1, y0 + 3, w, 22, 7); c.fill(); // sombra
  c.fillStyle = '#1b1208'; c.beginPath(); c.roundRect(x0, y0, w, 22, 7); c.fill();              // marco
  const gr = c.createLinearGradient(0, y0, 0, y0 + 22); gr.addColorStop(0, '#f2d98a'); gr.addColorStop(0.5, '#b8902f'); gr.addColorStop(1, '#7a5a18');
  c.fillStyle = gr; c.beginPath(); c.roundRect(x0 + 1, y0 + 1, w - 2, 20, 6); c.fill();           // borde dorado
  const fg = c.createLinearGradient(0, y0, 0, y0 + 22); fg.addColorStop(0, shade(col, 0.28)); fg.addColorStop(0.5, col); fg.addColorStop(1, shade(col, -0.28));
  c.fillStyle = fg; c.beginPath(); c.roundRect(x0 + 3, y0 + 3, w - 6, 16, 4); c.fill();
  c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.roundRect(x0 + 4, y0 + 4, w - 8, 6, 3); c.fill();
  c.fillStyle = '#e8d08a'; for (const sx of [x0 + 4.5, x0 + w - 4.5]) { c.beginPath(); c.arc(sx, y, 1, 0, 7); c.fill(); } // remaches
  c.lineWidth = 3; c.strokeStyle = '#1b1208'; c.lineJoin = 'round'; c.strokeText(txt, x, y + 1); c.fillStyle = '#fff'; c.fillText(txt, x, y + 1);
}

const SHD = new WeakMap();
function shadowOf(spr) { // sombra proyectada ya inclinada (se hornea una vez; luego es un drawImage normal de 160×26 unidades)
  let o = SHD.get(spr); if (o) return o;
  const S = spr.width / 110, g0 = Math.round(spr.height * 84 / 110); o = document.createElement('canvas'); o.width = Math.ceil(160 * S); o.height = Math.ceil(26 * S);
  const g = o.getContext('2d'); g.setTransform(S, 0, -0.6 * S, -0.3 * S, 55 * S, 0); g.drawImage(spr, 0, 0, spr.width, g0, -55, -84, 110, 84);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(24,16,6,.34)'; g.fillRect(0, 0, o.width, o.height);
  SHD.set(spr, o); return o;
}
let _glow, _vig;
function glowSprite() {
  if (_glow) return _glow; _glow = document.createElement('canvas'); _glow.width = _glow.height = 64; const g = _glow.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,214,120,.95)'); r.addColorStop(0.35, 'rgba(255,150,50,.45)'); r.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return _glow;
}
function vignetteSprite() {
  if (_vig) return _vig; _vig = document.createElement('canvas'); _vig.width = 256; _vig.height = 160; const g = _vig.getContext('2d'), r = g.createRadialGradient(128, 80, 50, 128, 80, 165);
  r.addColorStop(0, 'rgba(12,6,0,0)'); r.addColorStop(1, 'rgba(12,6,0,.34)'); g.fillStyle = r; g.fillRect(0, 0, 256, 160); return _vig;
}
function render() {
  if (!G) return;
  const c = ctx, t = performance.now() / 1000, wm = isWorld(), cw = cv.clientWidth || 1, ch = cv.clientHeight || 1, k = (cv.width / cw) * cam.z; // la cámara se usa en todos los mapas (en los normales, con z = «ver todo» se ve igual que antes)
  const vwu = cw / cam.z, vhu = ch / cam.z, vx0 = cam.x, vy0 = cam.y;
  const setW = () => c.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  Art.cam = { s: k, x: cam.x, y: cam.y, vw: vwu, vh: vhu };
  if (!wm) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0c1410'; c.fillRect(0, 0, cv.width, cv.height); }
  { const ap = 2 * (Art.pad || 0); Art.drawBase(c, t, W + ap, H + ap, Q.low); } Art.drawFalls(c, t);
  setW();
  c.imageSmoothingEnabled = true;
  // Alcance de las torres: el único círculo del mapa
  for (const n of G.nodes) {
    if (n.type === 'hospital') { if (!n.owner) continue; const hr = hospRange(n), cy0 = n.y + 16; c.fillStyle = '#5ad87a14'; c.beginPath(); c.arc(n.x, cy0, hr, 0, 7); c.fill(); c.strokeStyle = '#5ad87a88'; c.lineWidth = 2; c.setLineDash([3, 8]); c.lineCap = 'round'; c.beginPath(); c.arc(n.x, cy0, hr, 0, 7); c.stroke(); c.setLineDash([]); continue; }
    if (!shooter(n)) continue;
    const r = towerRange(n), col = n.owner ? OWNER_COLOR[n.owner] : '#e8e2cc', cy = n.y + 16;
    c.fillStyle = col + (n.owner ? '1c' : '12'); c.beginPath(); c.arc(n.x, cy, r, 0, 7); c.fill();
    c.strokeStyle = col + (n.owner ? 'cc' : '88'); c.lineWidth = 2.6; c.setLineDash([9, 7]); c.lineDashOffset = -performance.now() / 90; c.beginPath(); c.arc(n.x, cy, r, 0, 7); c.stroke(); c.setLineDash([]);
  }
  // Rutas marítimas entre puertos
  if (G.seaEdges) for (const [a, b] of G.seaEdges) {
    const A = G.nodes[a], B = G.nodes[b]; if (Math.max(A.x, B.x) < vx0 - 80 || Math.min(A.x, B.x) > vx0 + vwu + 80 || Math.max(A.y, B.y) < vy0 - 80 || Math.min(A.y, B.y) > vy0 + vhu + 80) continue;
    const sel = isSel(a) || isSel(b);
    c.strokeStyle = sel ? '#ffffffdd' : '#ffffff66'; c.lineWidth = sel ? 4 : 3; c.lineCap = 'round'; c.setLineDash([1, 13]); c.lineDashOffset = -performance.now() / 70;
    c.beginPath(); for (let i = 0; i <= 48; i++) { const p = edgePoint(G.nodes, a, b, i / 48); i ? c.lineTo(p.x, p.y + 8) : c.moveTo(p.x, p.y + 8); } c.stroke(); c.setLineDash([]);
  }
  // Línea de arrastre
  if (G.drag) {
    const from = G.nodes[G.drag.from];
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.setLineDash([10, 7]); c.lineCap = 'round';
    c.beginPath(); c.moveTo(from.x, from.y + 8); c.lineTo(G.mouse.x, G.mouse.y); c.stroke(); c.setLineDash([]);
  }
  // Nodos (ordenados por Y para dar profundidad)
  const hover = nodeAt(G.mouse.x, G.mouse.y);
  for (const n of [...G.nodes].sort((a, b) => a.y - b.y)) {
    if (n.x < vx0 - 140 || n.x > vx0 + vwu + 140 || n.y < vy0 - 170 || n.y > vy0 + vhu + 110) continue; // fuera de pantalla: no se dibuja
    const sc = nodeScale(n);
    const ring = (col, lw, grow) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(n.x, n.y + 16, 44 * sc + grow, 22 * sc + grow / 2, 0, 0, 7); c.stroke(); };
    if (isSel(n.id)) ring('#ffe27a', 5, 4); else if (hover === n) ring('#ffffffcc', 3.5, 3);
    const pp = n.pop > 0 ? 1 + 0.16 * Math.sin((n.pop / 0.6) * Math.PI) : 1, ox = n.hit > 0 ? Math.sin(performance.now() / 18) * 3 * (n.hit / 0.4) : 0;
    const WL = n.wall ? Art.wall(n.wall, n.type === 'castle') : null, wsc = WL ? sc * (n.type === 'castle' ? 1.04 : 0.98) : 0; // muralla: mitad trasera
    if (WL) c.drawImage(WL.back, n.x - WL.cx * wsc, n.y + 18 - WL.cy * wsc, WL.w * wsc, WL.h * wsc);
    const spr = Art.sprite(n.type, n.owner, n.lvl);
    if (Q.ultra) { c.drawImage(shadowOf(spr), n.x - 55 * sc, n.y + 16, 160 * sc, 26 * sc); } // sombra proyectada
    c.save(); c.translate(n.x + ox, n.y + 16); c.scale(pp, pp);
    c.drawImage(spr, -55 * sc, -84 * sc, 110 * sc, 110 * sc);
    if (n.hit > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 * (n.hit / 0.4); c.drawImage(spr, -55 * sc, -84 * sc, 110 * sc, 110 * sc); }
    c.restore();
    if (WL) c.drawImage(WL.front, n.x - WL.cx * wsc, n.y + 18 - WL.cy * wsc, WL.w * wsc, WL.h * wsc); // mitad delantera
    if (Q.ultra && n.owner && n.type === 'castle') { // antorchas encendidas: brillo que parpadea
      const g = glowSprite(), tn = performance.now() / 1000; c.save(); c.globalCompositeOperation = 'lighter';
      for (const tx of [41, 69]) { const r = (13 + 3 * Math.sin(tn * 11 + tx + n.id)) * sc; c.globalAlpha = 0.55 + 0.25 * Math.sin(tn * 13 + tx * 3 + n.id * 2); c.drawImage(g, n.x + (tx - 55) * sc - r, n.y + 16 + (61 - 84) * sc - r, 2 * r, 2 * r); }
      c.restore();
    }
    if (n.owner) { const fp = Art.flagPos(n.type, n.lvl); Art.drawFlag(c, n.x + ox + (fp[0] - 55) * sc * pp, n.y + 16 + (fp[1] - 84) * sc * pp, n.owner, performance.now() / 1000, sc * 1.1, n.id); }
    c.fillStyle = '#ffd24a'; c.strokeStyle = '#2a1a08'; c.lineWidth = 1;
    for (let i = 0; i < n.lvl; i++) { c.beginPath(); c.arc(n.x - (n.lvl - 1) * 6 + i * 12, n.y + 45 + (n.wall ? 24 : 0), 4.2, 0, 7); c.fill(); c.stroke(); }
    if (n.fight > 0) drawSwords(c, n.x, n.y + 16 - 84 * sc - 12, Math.min(1, n.fight / 0.4), sc);
    if (n.king) { // corona del castillo-rey (apagada si ya cayó)
      const ky = n.y + 16 - 84 * sc - 18 + Math.sin(performance.now() / 400 + n.id) * 2, alive = n.owner === n.king;
      c.save(); c.globalAlpha = alive ? 1 : 0.35; c.fillStyle = '#ffd23a'; c.strokeStyle = '#6a3d00'; c.lineWidth = 2; c.beginPath();
      c.moveTo(n.x - 12, ky + 8); c.lineTo(n.x - 14, ky - 6); c.lineTo(n.x - 6, ky); c.lineTo(n.x, ky - 10); c.lineTo(n.x + 6, ky); c.lineTo(n.x + 14, ky - 6); c.lineTo(n.x + 12, ky + 8); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    if (n.hill) {
      const pu = 0.5 + 0.5 * Math.sin(performance.now() / 300), hold = n.owner ? G.hillTime[n.owner] / G.goal : 0, cy = n.y + 16;
      c.lineWidth = 6; c.strokeStyle = '#ffd24a' + (n.owner ? '66' : 'cc'); c.beginPath(); c.ellipse(n.x, cy, 54 * sc, 28 * sc, 0, 0, 7); c.stroke();
      if (n.owner) { c.strokeStyle = OWNER_COLOR[n.owner]; c.lineWidth = 7; c.beginPath(); c.ellipse(n.x, cy, 54 * sc, 28 * sc, 0, -Math.PI / 2, -Math.PI / 2 + hold * 6.2832); c.stroke(); }
      const kx = n.x, ky = n.y + 16 - 84 * sc - 22 - pu * 3;
      c.fillStyle = lg2(c, ky); c.strokeStyle = '#5a3a08'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(kx - 14, ky + 12); c.lineTo(kx - 16, ky - 6); c.lineTo(kx - 7, ky + 2); c.lineTo(kx, ky - 10); c.lineTo(kx + 7, ky + 2); c.lineTo(kx + 16, ky - 6); c.lineTo(kx + 14, ky + 12); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#e0463a'; c.beginPath(); c.arc(kx, ky + 5, 2.6, 0, 7); c.fill();
    }
    if (upBtnOn(n) && !G.over) { // flecha de mejora, late suavemente
      const b = upBtnPos(n), pu = 1 + 0.08 * Math.sin(performance.now() / 260), hv = Math.hypot(b.x - G.mouse.x, b.y - G.mouse.y) < 16;
      c.save(); c.translate(b.x, b.y); c.scale(pu * (hv ? 1.15 : 1) * (IS_TOUCH ? 1.45 : 1), pu * (hv ? 1.15 : 1) * (IS_TOUCH ? 1.45 : 1));
      c.fillStyle = hv ? '#ff7a4a' : '#e0463a'; c.strokeStyle = '#2a0e08'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff3d0'; c.beginPath(); c.moveTo(0, -7); c.lineTo(7, 1); c.lineTo(3, 1); c.lineTo(3, 7); c.lineTo(-3, 7); c.lineTo(-3, 1); c.lineTo(-7, 1); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
    if (wallBtnOn(n)) { // botón de muralla
      const b = wallBtnPos(n), hv = Math.hypot(b.x - G.mouse.x, b.y - G.mouse.y) < 14, ok = loadSave().gold >= WALL_COST[n.wall || 0];
      c.save(); c.translate(b.x, b.y); c.scale((hv ? 1.15 : 1) * (IS_TOUCH ? 1.4 : 1), (hv ? 1.15 : 1) * (IS_TOUCH ? 1.4 : 1));
      c.fillStyle = ok ? '#8a8478' : '#5c574f'; c.strokeStyle = '#1e1a12'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.stroke();
      c.font = '12px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🧱', 0, 1);
      c.font = 'bold 9px sans-serif'; c.fillStyle = ok ? '#ffe9a0' : '#c9a0a0'; c.strokeStyle = '#1e1a12'; c.lineWidth = 2.4; c.strokeText(WALL_COST[n.wall || 0], 0, 17); c.fillText(WALL_COST[n.wall || 0], 0, 17);
      c.restore();
    }
    if (n.up > 0) { // mejora en curso: anillo de progreso con martillo
      const b = upBtnPos(n), f = 1 - n.up / UPGRADE_TIME;
      c.fillStyle = 'rgba(30,20,10,.82)'; c.strokeStyle = '#2a1a08'; c.lineWidth = 1.5; c.beginPath(); c.arc(b.x, b.y, 11, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = '#ffd24a'; c.lineWidth = 3.2; c.beginPath(); c.arc(b.x, b.y, 8.6, -Math.PI / 2, -Math.PI / 2 + f * 6.2832); c.stroke();
      c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff3d0'; c.fillText('🔨', b.x, b.y + 0.5);
    }
    drawGarrison(c, n, sc);
    drawLabel(c, n, n.x, n.y + 31 + (n.wall ? 24 : 0));
  }
  if (!Q.low) { // clima y nubes: se desactivan en calidad baja
    Art.drawAmbient(c, performance.now() / 1000, W + 2 * (Art.pad || 0), H + 2 * (Art.pad || 0)); setW();
    const tt = performance.now() / 1000; c.fillStyle = 'rgba(0,25,50,0.09)';
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(((tt * 7 + i * 420) % (W + 500)) - 250, 130 + i * 190, 150, 52, 0, 0, 7); c.fill(); }
  }
  // Ejércitos y partículas
  drawSelectionArrows(c);
  for (const a of G.armies) drawArmy(c, a);
  drawParticles(c);
  // Resaltado del tutorial
  if (G.tut && TUTORIAL.steps[G.tut.step]) {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 180);
    for (const id of TUTORIAL.steps[G.tut.step].hl || []) {
      const n = G.nodes[id];
      c.strokeStyle = `rgba(255,255,255,${0.6 + 0.4 * pulse})`; c.lineWidth = 5;
      c.beginPath(); c.ellipse(n.x, n.y + 10, 52 + pulse * 8, 40 + pulse * 6, 0, 0, 7); c.stroke();
    }
  }
  drawEvents(c, vx0, vy0, vwu, vhu, performance.now() / 1000);
  if (G.fog) drawFog(c, k, setW, vx0, vy0, vwu, vhu);
  // Efectos
  for (const f of G.fx) {
    c.globalAlpha = 1 - f.t; c.fillStyle = f.color; c.strokeStyle = '#1b1208'; c.lineWidth = 5; c.lineJoin = 'round'; c.font = 'bold 26px Georgia'; c.textAlign = 'center';
    c.strokeText(f.text, f.x, f.y - f.t * 25); c.fillText(f.text, f.x, f.y - f.t * 25); c.globalAlpha = 1;
  }
  if (G.casting === 'meteor') { c.strokeStyle = '#ff9f3a'; c.fillStyle = '#ff9f3a22'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.arc(G.mouse.x, G.mouse.y, 85, 0, 7); c.fill(); c.stroke(); c.setLineDash([]); }
  if (G.casting === 'eye') { const hn = nodeAt(G.mouse.x, G.mouse.y); if (hn && !allied(G.me, hn.owner)) { c.strokeStyle = '#c58bff'; c.lineWidth = 4; c.beginPath(); c.ellipse(hn.x, hn.y + 16, 52, 28, 0, 0, 7); c.stroke(); } }
  if (Q.ultra) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(vignetteSprite(), 0, 0, cv.width, cv.height); c.restore(); } // viñeteado cinematográfico
  if (G.hurt && performance.now() - G.hurt < 700) { const k = 1 - (performance.now() - G.hurt) / 700, cx0 = vx0 + vwu / 2, cy0 = vy0 + vhu / 2, gr = c.createRadialGradient(cx0, cy0, Math.min(vwu, vhu) * 0.35, cx0, cy0, Math.max(vwu, vhu) * 0.75); gr.addColorStop(0, 'rgba(200,20,10,0)'); gr.addColorStop(1, `rgba(200,20,10,${0.6 * k})`); c.fillStyle = gr; c.fillRect(vx0, vy0, vwu, vhu); }
  if (G.flash && performance.now() - G.flash < 350) { c.fillStyle = `rgba(255,240,200,${0.55 * (1 - (performance.now() - G.flash) / 350)})`; c.fillRect(vx0, vy0, vwu, vhu); }
  if (G.paused && !G.over) {
    c.fillStyle = '#0008'; c.fillRect(vx0, vy0, vwu, vhu);
    c.fillStyle = '#fff'; c.font = 'bold 48px Georgia'; c.textAlign = 'center'; c.fillText('PAUSA', vx0 + vwu / 2, vy0 + vhu / 2);
  }
  if (wm) drawMini();
}

// ───────────────────────── Entrada ─────────────────────────
function toWorld(e) {
  const r = cv.getBoundingClientRect();
  return { x: cam.x + (e.clientX - r.left) / cam.z, y: cam.y + (e.clientY - r.top) / cam.z };
}
function nodeAt(x, y) {
  if (!G) return null;
  let best = null, bd = 1e9;
  for (const n of G.nodes) { const d = Math.hypot(n.x - x, n.y - 2 - y); if (d < (IS_TOUCH ? 58 : 50) && d < bd) { bd = d; best = n; } }
  return best;
}
// Botón de mejora flotante sobre el edificio (como el original): flecha que aparece si se puede mejorar
function upBtnPos(n) { const sc = nodeScale(n), fp = Art.flagPos(n.type, n.lvl); return { x: n.x + (fp[0] - 55) * sc, y: n.y + 16 + (fp[1] - 84) * sc - 30 }; }
const upBtnOn = (n) => (G.duel ? isHuman(n.owner) : n.owner === G.me) && canUpgrade(n);
function upBtnAt(x, y) {
  if (!G) return null;
  for (const n of G.nodes) if (upBtnOn(n)) { const b = upBtnPos(n); if (Math.hypot(b.x - x, b.y - y) < (IS_TOUCH ? 30 : 16)) return n; }
  return null;
}

// ── Duelo local: cada dedo es de un jugador; cada jugador tiene su propia selección ──
const isSel = (id) => G.selected.has(id) || (G.duel && Object.values(G.selBy).some((s) => s.has(id)));
function setMe(p) { if (!G || p === G.me) return; G.selBy[G.me] = G.selected; G.me = p; G.selected = G.selBy[p] || new Set(); }
function selOf(h) { const s = h === G.me ? G.selected : G.selBy[h]; if (s && s.size && G.selT[h] && performance.now() - G.selT[h] > 6000) s.clear(); return s || new Set(); } // una selección sin usar caduca a los 6 s
function duelPlayer(n, e) { // ¿qué jugador toca? Por el edificio tocado y por quién tiene algo seleccionado
  const H = [...G.humans];
  if (n && isHuman(n.owner)) { const q = H.find((x) => x !== n.owner); return q && selOf(q).size && !selOf(n.owner).size ? q : n.owner; }
  const act = H.filter((h) => selOf(h).size); if (act.length === 1) return act[0];
  const r = cv.getBoundingClientRect(); let best = H[0], bd = 1e9;
  for (const h of H) { const c = G.nodes.find((x) => x.owner === h && x.type === 'castle') || G.nodes.find((x) => x.owner === h); if (c) { const d = Math.hypot(r.left + (c.x - cam.x) * cam.z - e.clientX, r.top + (c.y - cam.y) * cam.z - e.clientY); if (d < bd) { bd = d; best = h; } } }
  return best;
}
{
  const root = $('#app') || document.body, ld = (st) => { G.pdown = st.pdown || null; G.drag = st.drag || null; G.dragSel = st.dragSel || null; }, sv = (st) => { st.pdown = G.pdown; st.drag = G.drag; st.dragSel = G.dragSel; G.pdown = null; G.drag = null; G.dragSel = null; };
  root.addEventListener('pointerdown', (e) => {
    if (!G || !G.duel || G.over || G.paused || e.target !== cv) return;
    const p = toWorld(e), st = { player: duelPlayer(nodeAt(p.x, p.y), e) }; G.ptr.set(e.pointerId, st); setMe(st.player); ld(st);
  }, true);
  root.addEventListener('pointermove', (e) => { if (!G || !G.duel) return; const st = G.ptr.get(e.pointerId); if (st) { setMe(st.player); ld(st); } }, true);
  root.addEventListener('pointerup', (e) => { if (!G || !G.duel) return; const st = G.ptr.get(e.pointerId); if (st) { setMe(st.player); ld(st); } }, true);
  const post = (e) => { if (!G || !G.duel) return; const st = G.ptr.get(e.pointerId); if (!st) return; sv(st); if (G.selected.size) G.selT[G.me] = performance.now(); if (e.type !== 'pointermove') updateInfo(); if (e.type === 'pointerup' || e.type === 'pointercancel') G.ptr.delete(e.pointerId); };
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t) => root.addEventListener(t, post, false));
}
let lastTap = { id: -1, t: 0 };
function sendSelected(targetId) {
  let sent = false;
  for (const id of G.selected) {
    const n = G.nodes[id];
    if (n.owner === G.me && n.id !== targetId && sendArmy(n, targetId, G.pct)) sent = true;
  }
  if (sent) { Sound.send(); G.selected.clear(); } // como en el original: tras enviar, hay que volver a seleccionar
  return sent;
}

const ptrs = new Map();
cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); if (G) { G.pan = null; G.pinch = 0; } });
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (G && G.duel) return; const r = cv.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0014), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
cv.addEventListener('pointerdown', (e) => {
  if (!G || G.over || G.paused) return;
  cv.setPointerCapture(e.pointerId);
  const p = toWorld(e); G.mouse = p;
  const n = nodeAt(p.x, p.y);
  if (e.button === 2) return;
  const ub = G.casting ? null : upBtnAt(p.x, p.y);
  const wb = G.casting ? null : wallBtnAt(p.x, p.y);
  if (wb) { if (buildWall(wb)) G.terrDirty = true; updateInfo(); return; }
  if (ub) { if (upgradeNode(ub)) { Sound.up(); G.terrDirty = true; } updateInfo(); return; }
  if (true) { // cámara (todos los mapas): dos dedos = zoom; arrastrar sobre terreno vacío (o botón central) = mover el mapa
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && !G.duel) { const [a, b] = [...ptrs.values()]; G.pinch = Math.hypot(a.x - b.x, a.y - b.y); G.pan = null; G.pdown = null; G.drag = null; G.dragSel = null; return; }
    if (!G.duel && (e.button === 1 || (!n && !G.casting))) G.pan = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
  }
  if (G.casting) { G.pdown = { x: p.x, y: p.y, node: n }; return; }
  G.pdown = { x: p.x, y: p.y, node: n };
  if (n && n.owner === G.me) { G.drag = { from: n.id }; G.dragSel = new Set([n.id]); }
});
cv.addEventListener('pointermove', (e) => {
  if (!G) return;
  if (ptrs.has(e.pointerId)) {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && G.pinch) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = cv.getBoundingClientRect(); zoomAt(d / G.pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); G.pinch = d; return; }
  }
  if (G.pan) {
    const dx = e.clientX - G.pan.sx, dy = e.clientY - G.pan.sy;
    if (G.pan.moved || Math.hypot(dx, dy) > 7) { G.pan.moved = true; G.drag = null; G.dragSel = null; cam.x = G.pan.cx - dx / cam.z; cam.y = G.pan.cy - dy / cam.z; clampCam(); }
  }
  G.mouse = toWorld(e);
  if (G.drag && G.dragSel) { const h = nodeAt(G.mouse.x, G.mouse.y); if (h && h.owner === G.me) G.dragSel.add(h.id); } // al arrastrar sobre tus edificios se van sumando
});
cv.addEventListener('pointerup', (e) => {
  ptrs.delete(e.pointerId); if (G && ptrs.size < 2) G.pinch = 0;
  if (G && G.pan) { const mv = G.pan.moved; G.pan = null; if (mv) { G.pdown = null; return; } }
  if (!G || G.over || G.paused || !G.pdown) return;
  const p = toWorld(e), n = nodeAt(p.x, p.y), down = G.pdown;
  G.pdown = null; const drag = G.drag; G.drag = null;
  if (G.casting) { applySpellAt(p); return; }
  const moved = Math.hypot(p.x - down.x, p.y - down.y) > 12;
  const passed = G.dragSel || new Set(); G.dragSel = null;
  if (drag && moved) {
    // los edificios tuyos por los que pasó el arrastre se seleccionan todos; si termina en otro edificio, atacan/refuerzan juntos
    const base = G.selected.has(drag.from) ? [...G.selected] : [];
    G.selected = new Set([...base, ...passed, drag.from].filter((id) => G.nodes[id].owner === G.me));
    if (n && n.id !== drag.from) sendSelected(n.id);
  } else if (n) {
    if (n.owner === G.me) {
      const now = performance.now(), dbl = lastTap.id === n.id && now - lastTap.t < 380; lastTap = { id: n.id, t: now };
      if (dbl && [...G.selected].some((id) => id !== n.id && G.nodes[id].owner === G.me)) { // doble clic: movilizar tropas hacia este edificio
        G.selected.delete(n.id); sendSelected(n.id); G.selected.clear(); lastTap = { id: -1, t: 0 };
      } else { G.selected.has(n.id) ? G.selected.delete(n.id) : (G.selected.add(n.id), Sound.select()); }
    }
    else if (G.selected.size) sendSelected(n.id);
  } else G.selected.clear();
  updateInfo();
});
cv.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (!G || G.over) return;
  const n = nodeAt(...Object.values(toWorld(e)));
  if (n && G.selected.size) { sendSelected(n.id); updateInfo(); }
});
window.addEventListener('keydown', (e) => {
  if (!G || $('#hud').classList.contains('hidden')) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); togglePause(); }
  else if (k >= '1' && k <= '4') setPct([0.25, 0.5, 0.75, 1][+k - 1]);
  else if (k === 'u') upgradeSelected();
  else if (k === 'a') selectAll();
  else if (k === 'f') cycleSpeed();
  else if (G.duel && (k.startsWith('arrow') || k === '+' || k === '=' || k === '-' || k === '_')) { /* sin cámara en el duelo */ }
  else if (k.startsWith('arrow')) { e.preventDefault(); const d = 70 / cam.z; if (k === 'arrowleft') cam.x -= d; else if (k === 'arrowright') cam.x += d; else if (k === 'arrowup') cam.y -= d; else cam.y += d; clampCam(); }
  else if (k === '+' || k === '=' || k === '-' || k === '_') zoomAt(k === '-' || k === '_' ? 1 / 1.25 : 1.25, cv.clientWidth / 2, cv.clientHeight / 2);
  else if (k === 'escape') { if (G.casting || G.selected.size) { G.casting = null; spellMarks(); G.selected.clear(); updateInfo(); } else pauseMenu(); }
  else if (k === 'q') castSpell('eye'); else if (k === 'w') castSpell('meteor'); else if (k === 'e') castSpell('haste');
});

// ───────────────────────── Hechizos (artefactos de los antiguos) ─────────────────────────
const SPELLS = [
  { id: 'eye',    icon: 'eye', name: 'Ojo maligno', cost: 60,  key: 'q', desc: 'Elige un edificio enemigo: pierde la mitad de sus tropas.' },
  { id: 'meteor', icon: 'meteor', name: 'Meteorito',   cost: 100, key: 'w', desc: 'Elige una zona: destruye ejércitos y daña edificios enemigos.' },
  { id: 'haste',  icon: 'bolt', name: 'Frenesí',     cost: 50,  key: 'e', desc: 'Tus edificios producen el doble durante 20 s.' },
];
function renderSpells() {
  const box = $('#spells');
  if (!G || G.cfg.mode === 'tutorial' || G.duel || G.puzzle) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  box.innerHTML = SPELLS.map((s) => `<button data-id="${s.id}" title="${s.name} (${s.key.toUpperCase()}): ${s.desc}"><span>${ico(s.icon)}</span><small><i class="coin"></i>${s.cost}</small></button>`).join('');
  box.querySelectorAll('button').forEach((b) => b.onclick = () => castSpell(b.dataset.id));
}
function spellMarks() { document.querySelectorAll('#spells button').forEach((b) => b.classList.toggle('on', G && G.casting === b.dataset.id)); cv.style.cursor = G && G.casting ? 'crosshair' : ''; }
function castSpell(id) {
  if (!G || G.over || G.paused || $('#spells').classList.contains('hidden')) return;
  const sp = SPELLS.find((s) => s.id === id);
  if (G.casting === id) { G.casting = null; spellMarks(); return; }
  if ((G.spCd[id] || 0) > 0) { toast(`${sp.name}: recarga ${Math.ceil(G.spCd[id])} s`); return; }
  if (wallet() < spCost(sp)) { toast(`Necesitas ${spCost(sp)} de oro (tienes ${wallet()}). Gana oro completando niveles.`); return; }
  if (id === 'haste') { spendSpell(sp, () => { G.haste = 20; toast('⚡ ¡Frenesí! Producción x2 durante 20 s'); for (const n of G.nodes) if (n.owner === G.me) { n.pop = 0.5; emit('ring', n.x, n.y + 16, { life: 0.8, col: '#ffe27a', size: 14 }); } }); return; }
  G.casting = id; G.selected.clear(); updateInfo(); toast(id === 'eye' ? '👁 Toca un edificio enemigo (Esc o ✖ cancela)' : '☄️ Toca la zona del impacto (Esc o ✖ cancela)'); spellMarks();
}
const spCost = (sp) => Math.round(sp.cost * ((G && G.spDisc) || 1));
function spendSpell(sp, fn) { const s = loadSave(); s.gold -= spCost(sp); s.stat = Object.assign({ spells: 0 }, s.stat); s.stat.spells++; writeSave(s); G.spCd[sp.id] = 15; fn(); Sound.spell(sp.id === 'meteor' ? 'meteor' : sp.id === 'eye' ? 'bolt' : 'magic'); }
function applySpellAt(p) {
  const id = G.casting, sp = SPELLS.find((s) => s.id === id);
  if (id === 'eye') {
    const n = nodeAt(p.x, p.y);
    if (!n || allied(G.me, n.owner)) { toast('Elige un edificio enemigo o neutral'); return; }
    spendSpell(sp, () => { impact(4, 0.25, 20); const loss = Math.max(4, Math.floor(n.troops / 2)); n.troops = Math.max(0, n.troops - loss); n.hit = 0.5; addFx(n.x, n.y - 14, '👁 −' + loss, '#d9a8ff'); for (let i = 0; i < 3; i++) emit('ring', n.x, n.y + 14, { life: 0.9, col: '#c58bff', size: 8 + i * 8 }); burst(n.x, n.y, true); });
  } else if (id === 'meteor') {
    spendSpell(sp, () => {
      const R = 85; G.flash = performance.now(); impact(14, 0.6, [30, 30, 80]);
      for (const a of G.armies) if (!allied(G.me, a.owner) && Math.hypot(a.x - p.x, a.y - p.y) < R) { addFx(a.x, a.y - 10, '☠', '#fff'); burst(a.x, a.y, false); a.count = 0; }
      for (const n of G.nodes) if (!allied(G.me, n.owner) && Math.hypot(n.x - p.x, n.y - p.y) < R) { const loss = Math.floor(n.troops * 0.4); n.troops -= loss; n.hit = 0.5; addFx(n.x, n.y - 14, '−' + loss, '#ffb04a'); }
      for (let i = 0; i < 3; i++) { emit('ring', p.x, p.y, { life: 0.9, col: '#ff9f3a', size: 14 + i * 14 }); burst(p.x + (Math.random() - 0.5) * 50, p.y + (Math.random() - 0.5) * 30, true); }
    });
  }
  G.casting = null; spellMarks();
}

// ───────────────────────── HUD ─────────────────────────
function showHud(v) { $('#hud').classList.toggle('hidden', !v); if (!v) document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse')); }
function setPct(p) {
  G.pct = p;
  document.querySelectorAll('#pctGrp button[data-pct]').forEach((b) => b.classList.toggle('on', +b.dataset.pct === p));
  $('#pctVal').textContent = Math.round(p * 100) + '%'; $('#pctGrp').style.setProperty('--p', p * 100); $('#pctGrp').classList.remove('open');
}
function togglePause() { if (G && !G.over) { G.paused = !G.paused; } }
function cycleSpeed() { if (!G) return; G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 3 : 1; $('#btnSpeed').textContent = 'x' + G.speed; }
function selectAll() { G.selected = new Set(G.nodes.filter((n) => n.owner === G.me).map((n) => n.id)); updateInfo(); }
function upgradeSelected() {
  let any = false;
  for (const id of G.selected) { const n = G.nodes[id]; if (n.owner === G.me && upgradeNode(n)) any = true; }
  if (any) { Sound.up(); G.terrDirty = true; } else toast('Necesita la mitad de su capacidad en tropas (y no estar mejorándose ni al nivel máximo)');
  updateInfo();
}
let toastT = 0;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800); }
function updatePower() {
  // barra de dominio: proporción de fuerza de cada jugador (sin contar neutrales), se desplaza suavemente
  const pw = {}; let tot = 0;
  for (const n of G.nodes) { if (!n.owner) continue; const v = n.troops + 8 * n.lvl; pw[n.owner] = (pw[n.owner] || 0) + v; tot += v; }
  for (const a of G.armies) { if (!a.owner) continue; pw[a.owner] = (pw[a.owner] || 0) + a.count; tot += a.count; }
  const bar = $('#power'), ids = Object.keys(pw).sort();
  if (!tot) { bar.innerHTML = ''; return; }
  if (bar.children.length !== ids.length || [...bar.children].some((el, i) => el.dataset.o !== ids[i])) bar.innerHTML = ids.map((o) => `<i data-o="${o}" style="background:${OWNER_COLOR[o]}"></i>`).join('');
  ids.forEach((o, i) => { bar.children[i].style.width = (pw[o] / tot * 100).toFixed(1) + '%'; });
}
function updateInfo() {
  if (!G) return;
  const sel = [...G.selected].map((id) => G.nodes[id]).filter((n) => n.owner === G.me);
  const info = $('#info');
  info.classList.toggle('faded', !sel.length && G.time > 30 && !G.tut && !G.demo); // la pista se oculta cuando ya sabes jugar
  if (!sel.length) info.textContent = 'Toca tus edificios para seleccionarlos y luego un destino. Arrastra sobre varios edificios tuyos y suelta en el objetivo para atacar con todos; doble clic sobre uno tuyo para reforzarlo.';
  else if (sel.length === 1) {
    const n = sel[0];
    info.textContent = `${TYPES[n.type].name} nv.${n.lvl} · ⚔ ${Math.floor(n.troops)}/${nodeCap(n)} · ${TYPES[n.type].info}` + (n.lvl >= MAX_LVL ? ' · nivel máx.' : n.up > 0 ? ' · mejorando…' : n.troops >= nodeCap(n) / 2 ? ` · mejora: −${upgradeCost(n)} tropas, ${UPGRADE_TIME} s` : ` · mejora al llegar a ${Math.ceil(nodeCap(n) / 2)} tropas`);
  } else info.textContent = `${sel.length} edificios seleccionados`;

}

function tutGo(i) {
  const st = TUTORIAL.steps[i], box = $('#tut');
  G.tut.step = i;
  document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
  if (st.el) { document.querySelector(st.el).classList.add('pulse'); if (st.el.includes('pctGrp')) $('#pctGrp').classList.add('open'); }
  if (st.onEnter) st.onEnter(G);
  box.classList.remove('hidden');
  $('#tutText').innerHTML = st.text;
  $('#tutStep').textContent = `Paso ${i + 1}/${TUTORIAL.steps.length}`;
}
function tutCheck() {
  if (!G || !G.tut || G.over) return;
  const i = G.tut.step;
  if (TUTORIAL.steps[i].done(G) && i + 1 < TUTORIAL.steps.length) { Sound.up(); tutGo(i + 1); }
}

// ───────────────────────── Persistencia ─────────────────────────
const SAVE_KEY = 'battlelands.save.v1';
const SAVE_DEF = { unlocked: 1, stars: {}, gold: 150, prov: {}, skins: [], skin: 'azul', speedLv: 0, strLv: 0, prodLv: 0, defLv: 0, guardLv: 0, spellLv: 0, cUnlocked: 1, cStars: {}, cBest: {} };
function loadSave() { try { return Object.assign({}, SAVE_DEF, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { return Object.assign({}, SAVE_DEF); } }
const wallet = () => loadSave().gold;
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* ignorar */ } }

// ───────────────────────── Pantallas ─────────────────────────
const scr = $('#screen');
function screen(html, over) { scr.className = 'panel' + (over ? ' over' : ''); scr.innerHTML = `<div class="pin ${/class="lobby[ "]/.test(html) ? 'lobby' : /class="crest"/.test(html) ? 'menu' : /class="gate"/.test(html) ? 'gatep' : /class="(rs|pm|splash)[ "]/.test(html) ? 'plain' : 'frame'}">${html}</div>`; scr.classList.remove('hidden'); gameify(scr.firstElementChild); fitPin(); }

// ── "Gameify": convierte los formularios sencillos (h2 + selects + botones) en pantallas de videojuego ──
const HERO = [[/Supervivencia/, 'tower', 1], [/Rey de la Colina/, 'castle', 4], [/diario/i, 'armory', 3], [/Imperio/, 'castle', 5], [/Limitados/, 'archers', 4], [/Mundial/, 'port', 4], [/Escaramuza/, 'castle', 2], [/:/, 'castle', 3]];
function gameify(pin) {
  if (!pin || !pin.classList.contains('frame')) return;
  const h2 = pin.querySelector(':scope > h2'); if (!h2) return;
  const title = h2.textContent.trim().replace(/^[^\p{L}\p{N}¡¿]+/u, '');
  const long = title.length > 22, hero = HERO.find((x) => x[0].test(title));
  h2.outerHTML = `<div class="gBanner ${long ? 'long' : ''}"><i></i><h3>${title}</h3><i></i></div>${hero ? '<div class="hero"><canvas width="220" height="220"></canvas></div>' : ''}`;
  if (hero) { const c = pin.querySelector('.hero canvas'); try { c.getContext('2d').drawImage(Art.sprite(hero[1], 1, hero[2]), 0, 0, 220, 220); } catch (e) { /* sin sprites */ } }
  pin.querySelectorAll('label').forEach((lb) => {
    const sel = lb.querySelector('select'), inp = lb.querySelector('input[type=number]');
    if (sel) {
      sel.style.display = 'none'; lb.classList.add('fld');
      const box = document.createElement('div'); box.className = 'chips';
      [...sel.options].forEach((o) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (o.selected ? ' on' : ''); b.textContent = o.textContent; b.onclick = () => { sel.value = o.value; box.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b)); Sound.click && Sound.click(); }; box.appendChild(b); });
      lb.appendChild(box);
    } else if (inp) {
      lb.classList.add('fld', 'seed'); const d = document.createElement('button'); d.type = 'button'; d.className = 'dice'; d.title = 'Otra semilla'; d.innerHTML = ico('dice');
      d.onclick = () => { inp.value = Math.floor(Math.random() * 99999); }; inp.after(d);
    }
  });
  pin.querySelectorAll('.row:has(.fld)').forEach((r) => r.classList.add('fields'));
  pin.querySelectorAll(':scope > button.big').forEach((b) => { b.className = 'gbtn main'; const t = b.textContent; b.innerHTML = `${b.id === 'go' ? ico('play') : ''}<span>${t}</span>`; });
  pin.querySelectorAll(':scope > button#back').forEach((b) => { b.className = 'gbtn'; b.innerHTML = `${ico('back')}<span>${b.textContent}</span>`; });
}
function gconfirm(msg, yes, no) { // diálogo dentro del juego (sustituye a confirm() del navegador)
  screen(`<div class="pm"><div class="pmTitle"><i></i><h3>¿SEGURO?</h3><i></i></div><p class="rsSub">${msg}</p>
    <div class="pmGrid"><button class="gbtn red" id="cfYes">${ico('check')}<span>Sí</span></button><button class="gbtn" id="cfNo">${ico('close')}<span>No</span></button></div></div>`, true);
  $('#cfYes').onclick = yes; $('#cfNo').onclick = no;
}
function splashScreen(after) { // pantalla de inicio: el toque también desbloquea el audio en iOS
  screen(`<div class="splash"><div class="spLogo">BattleLands</div><div class="spTag">CONQUISTA TIERRAS · FUNDA TU REINO</div>
    <div class="hero big"><canvas width="260" height="260"></canvas></div><div class="spTap">TOCA PARA JUGAR</div><div class="spBar"><i></i></div></div>`, true);
  try { scr.querySelector('canvas').getContext('2d').drawImage(Art.sprite('castle', 1, 3), 0, 0, 260, 260); } catch (e) { /* sin sprites */ }
  let done = false; const go = () => { if (done) return; done = true; scr.removeEventListener('pointerdown', go); document.removeEventListener('keydown', go); if (Sound.click) Sound.click(); after(); };
  setTimeout(() => { scr.addEventListener('pointerdown', go); document.addEventListener('keydown', go); scr.classList.add('ready'); }, 900);
}
function fitPin() { // si el contenido de la pantalla no cabe en la ventana, se reduce su escala hasta que quepa
  const pin = scr.firstElementChild; if (!pin || scr.classList.contains('hidden') || pin.classList.contains('lobby')) return;
  pin.style.zoom = ''; const h = pin.getBoundingClientRect().height, avail = viewH() - 24;
  if (h > avail) pin.style.zoom = Math.max(0.45, (parseFloat(getComputedStyle(pin).zoom) || 1) * avail / h);
}
function hideScreen() { scr.classList.add('hidden'); }
new MutationObserver(() => document.documentElement.classList.toggle('ovl', !scr.classList.contains('hidden'))).observe(scr, { attributes: true, attributeFilter: ['class'] });

function lbTopHtml(act, sv, rank, lvl) {
  return `<div class="lbTop">
      <div class="lbLogo"><svg viewBox="0 0 120 130" width="34" height="37"><defs><linearGradient id="lgd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#e2b13e"/><stop offset="1" stop-color="#8a5a12"/></linearGradient><linearGradient id="lrd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4392a"/><stop offset="1" stop-color="#7a1a10"/></linearGradient></defs><path d="M60 124C26 108 12 86 12 50V22L60 8l48 14v28c0 36-14 58-48 74z" fill="#1a0e04"/><path d="M60 118C30 104 18 84 18 52V27L60 14l42 13v25c0 32-12 52-42 66z" fill="url(#lgd)"/><path d="M60 110C34 98 25 80 25 54V32l35-10 35 10v22c0 26-9 44-35 56z" fill="url(#lrd)"/><g transform="translate(60 66) rotate(42)"><rect x="-3.5" y="-38" width="7" height="62" rx="2" fill="#e8edf2" stroke="#2a1a08" stroke-width="2"/></g><g transform="translate(60 66) rotate(-42)"><rect x="-3.5" y="-38" width="7" height="62" rx="2" fill="#e8edf2" stroke="#2a1a08" stroke-width="2"/></g></svg><b>BattleLands</b></div>
      <nav class="lbNav"><button class="${act === 'play' ? 'on' : ''}" id="mPlay">Jugar</button><button class="${act === 'modes' ? 'on' : ''}" id="mModes">Modos</button><button class="${act === 'shop' ? 'on' : ''}" id="mShop">Tienda</button><button class="${act === 'tro' ? 'on' : ''}" id="mTro">Trofeos</button><button class="${act === 'opts' ? 'on' : ''}" id="mOpts">Opciones</button><button class="${act === 'help' ? 'on' : ''}" id="mHelp">Ayuda</button></nav>
      <div class="lbRight"><button class="lbCoin" id="mCoin" title="Tienda"><i class="coin"></i>${wallet()}</button><button class="ib" id="mReload" title="Buscar actualización y recargar">${ico('reload')}</button><button class="ib" id="mFull" title="Pantalla completa">${ico('full')}</button><button class="lbAvatar" id="mProf" title="Perfil"><svg viewBox="0 0 40 40" width="34" height="34"><circle cx="20" cy="20" r="19" fill="#27425f"/><path d="M8 34c2-9 8-12 12-12s10 3 12 12z" fill="#e0b050"/><circle cx="20" cy="15" r="7" fill="#f0cfa0"/><path d="M12 14c0-7 5-9 8-9s8 2 8 9c-3-3-5-4-8-4s-5 1-8 4z" fill="#b8c2cc"/></svg><em>${lvl}</em>${dmReady() ? '<u class="dot"></u>' : ''}</button></div>
    </div>`;
}
async function forceReload() {
  toast('Buscando actualización…');
  try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map((r) => r.unregister())); const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); } catch (e) {}
  location.replace(location.pathname + '?v=' + Date.now());
}
const inGameUI = () => !!G && !G.cfg.demo && !$('#hud').classList.contains('hidden');
function LP(act, inner) { const st = lbStats(); return `<div class="lobby lbModes lbPage">${lbTopHtml(act, st.sv, st.rank, st.lvl)}<div class="lbBody">${inner}</div></div>`; }
function lbWire() {
  const lg = scr.querySelector('.lbLogo'); if (lg) { lg.style.cursor = 'pointer'; lg.onclick = menuScreen; }
  $('#mProf').onclick = profileScreen; $('#mCoin').onclick = () => shopScreen(menuScreen);
  $('#mReload').onclick = forceReload;
  $('#mShop').onclick = () => shopScreen(menuScreen); $('#mTro').onclick = trophyScreen; $('#mModes').onclick = modesScreen; $('#mHelp').onclick = helpScreen; $('#mFull').onclick = toggleFullscreen; $('#mOpts').onclick = () => optionsScreen(menuScreen); $('#mPlay').onclick = menuScreen;
}
function lbStats() {
  const sv = loadSave(), stars = Object.values(sv.stars || {}).reduce((a, b) => a + b, 0) + Object.values(sv.cStars || {}).reduce((a, b) => a + b, 0);
  const RANKS = [[0, 'Escudero'], [6, 'Soldado'], [15, 'Capitán'], [30, 'Comandante'], [50, 'General'], [80, 'Rey']];
  return { sv, stars, rank: RANKS.filter((r) => stars >= r[0]).pop()[1], lvl: Math.max(1, (sv.unlocked || 1) + Math.floor(stars / 4)) };
}
function menuScreen() {
  Sound.music('menu'); Sound.setIntensity(0); scr.onclick = null;
  startDemo();
  const sv = loadSave(), stars = Object.values(sv.stars || {}).reduce((a, b) => a + b, 0) + Object.values(sv.cStars || {}).reduce((a, b) => a + b, 0);
  const RANKS = [[0, 'Escudero'], [6, 'Soldado'], [15, 'Capitán'], [30, 'Comandante'], [50, 'General'], [80, 'Rey']], rank = RANKS.filter((r) => stars >= r[0]).pop()[1];
  const lvl = Math.max(1, (sv.unlocked || 1) + Math.floor(stars / 4)), tro = Object.keys(sv.tro || {}).length;
  const pct = Math.min(1, (stars % 4) / 4 + 0.04);
  screen(`<div class="lobby"><span class="verTag" id="verTag">v${VERSION}</span>
    ${lbTopHtml('play', sv, rank, lvl)}
    <div class="lbLeft">
      <button class="lbNews" id="mTut"><span class="lbNewsTxt"><small>${sv.tutDone ? 'Repasar' : 'Primeros pasos'}</small>Aprende a jugar</span></button>
      <div class="lbMode">
        <div class="lbModeArt"><canvas id="lbMC" width="200" height="200"></canvas><span class="lbTag">MODO ORIGINAL</span><b>Conquista<br>las tierras</b></div>
        <button class="lbPlay" id="mCamp">${ico('play')} Campaña</button>
        <button class="lbAlt" id="mMore">Más modos ${ico('next', 'tiny')}</button>
      </div>
    </div>
    <div class="lbHero">
      <h1 class="lbTitle">BattleLands</h1><div class="lbTag2">Conquista tierras · Funda tu reino</div>
    </div>
    <div class="lbSide">
      <button class="lbRank" id="mRank" title="Perfil"><svg viewBox="0 0 100 100" width="104" height="104"><circle cx="50" cy="50" r="44" fill="#1a1006cc" stroke="#3a2a14" stroke-width="9"/><circle cx="50" cy="50" r="44" fill="none" stroke="#ffd24a" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(pct * 276).toFixed(0)} 276" transform="rotate(-90 50 50)"/></svg><span><small>NIVEL</small><b>${lvl}</b></span></button>
      <button class="lbChip" id="mRank2"><b>${rank}</b><small>★ ${stars} estrellas</small></button>
      <button class="lbChip" id="mTro2"><b>🏆 ${tro}/${TROPHIES.length}</b><small>trofeos</small></button>
    </div>
    <div class="lbFoot"><span>Modo Original · ${MODES.filter((m) => m.ready).length} modos disponibles</span><span>Próximamente: ${MODES.filter((m) => !m.ready).map((m) => m.name).join(' · ') || '—'}</span></div>
  </div>`);
  const paint = (id, type, lvl, sz) => { const cvs = $('#' + id); if (!cvs) return; const c = cvs.getContext('2d'); c.clearRect(0, 0, sz, sz); try { const spr = Art.sprite(type, 1, lvl), f = sz / 110; c.imageSmoothingQuality = 'high'; c.drawImage(spr, 0, -10 * f * 0, sz, sz); } catch (e) { /* aún sin sprites */ } };
  paint('lbMC', 'castle', 3, 200);
  lbWire(); $('#mPlay').onclick = campaignScreen; $('#mRank').onclick = $('#mRank2').onclick = profileScreen; $('#mTro2').onclick = trophyScreen;
  $('#mTut').onclick = startTutorial; $('#mCamp').onclick = campaignScreen; $('#mMore').onclick = modesScreen;
}

// ───────────────────────── Opciones y menú de pausa ─────────────────────────
const OPT_KEY = 'battlelands.opts.v1';
const OPTS = Object.assign({ vol: 0.8, music: 0.5, sfx: 1, quality: 'ultra', arrows: true, speed: 1, impact: !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) }, (() => { try { return JSON.parse(localStorage.getItem(OPT_KEY)) || {}; } catch (e) { return {}; } })());
const QUALITY = { auto: { cap: 1.3, fixed: false }, ultra: { cap: 2, fixed: true, ultra: true }, alta: { cap: 2, fixed: true }, media: { cap: 1.3, fixed: true }, baja: { cap: 0.8, fixed: true } };
function saveOpts() { try { localStorage.setItem(OPT_KEY, JSON.stringify(OPTS)); } catch (e) { /* ignorar */ } }
if ((OPTS.qv | 0) < 2) { OPTS.quality = 'ultra'; OPTS.qv = 2; saveOpts(); } // v1.13: la calidad por defecto es la máxima
const PAL_NORMAL = OWNER_COLOR.slice(), PAL_CB = ['#b9a98a', '#0072B2', '#E69F00', '#56B4E9', '#F0E442', '#CC79A7', '#009E73', '#D55E00']; // Okabe-Ito: distinguible con daltonismo
function applyOpts() {
  const pal = (OPTS.cb ? PAL_CB : PAL_NORMAL).slice(), sk = SKINS.find((x) => x.id === loadSave().skin);
  if (!OPTS.cb && sk) pal[1] = sk.color; // estandarte elegido en la tienda
  if (OWNER_COLOR[1] !== pal[1]) { pal.forEach((c, i) => { OWNER_COLOR[i] = c; ROOF[i] = c; }); if (Art.sprites) for (const k of Object.keys(Art.sprites)) delete Art.sprites[k]; }
  Sound.vol = OPTS.vol; Sound.mvol = OPTS.music; Sound.svol = OPTS.sfx; Sound.apply();
  const q = QUALITY[OPTS.quality] || QUALITY.auto;
  if (OPTS.quality !== 'auto') { Q.cap = q.cap; Q.fixed = true; Q.low = q.cap < 1.05; } else Q.fixed = false;
  const ul = !!q.ultra && !Q.ultraOff;
  if (Q.ultra !== ul || Art.ultra !== ul) { Q.ultra = ul; Art.ultra = ul; if (Art.sprites) for (const k of Object.keys(Art.sprites)) delete Art.sprites[k]; }
}
function optionsScreen(back) {
  const seg = (key, vals) => vals.map(([v, l]) => `<button class="seg${OPTS[key] === v ? ' on' : ''}" data-k="${key}" data-v="${v}">${l}</button>`).join('');
  const sl = (ic, name, id, v) => `<label class="orow"><span class="oi">${ico(ic)}</span><span class="ol">${name}</span><input type="range" id="${id}" min="0" max="100" value="${Math.round(v * 100)}" style="--v:${Math.round(v * 100)}%"><b id="${id}T">${Math.round(v * 100)}%</b></label>`;
  const sg = (ic, name, body) => `<div class="orow"><span class="oi">${ico(ic)}</span><span class="ol">${name}</span><span class="segs">${body}</span></div>`;
  const LB = back === menuScreen, W = (h) => LB ? LP('opts', h) : h;
  screen(W(`<div class="gscr wide"><div class="gBanner"><i></i><h3>OPCIONES</h3><i></i></div>
    <div class="opts">
      <h4>Sonido</h4>
      ${sl('sound', 'Volumen', 'oVol', OPTS.vol)}${sl('music', 'Música', 'oMus', OPTS.music)}${sl('sword', 'Efectos', 'oSfx', OPTS.sfx)}
      <h4>Juego</h4>
      ${sg('bolt', 'Sacudida y vibración', seg('impact', [[true, 'Sí'], [false, 'No']]))}
      ${sg('star', 'Calidad gráfica', seg('quality', [['auto', 'Auto'], ['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta'], ['ultra', 'Ultra']]))}
      ${sg('eye', 'Modo daltónico', seg('cb', [[true, 'Sí'], [false, 'No']]))}
      ${sg('up', 'Flechas de selección', seg('arrows', [[true, 'Sí'], [false, 'No']]))}
      ${sg('speed', 'Velocidad inicial', seg('speed', [[1, 'x1'], [2, 'x2'], [3, 'x3']]))}
      <h4>Aplicación</h4>
      ${sg('star', 'Versión', `<span class="seg on" id="oVer">v${VERSION}</span>`)}
      ${sg('full', 'Ventana', `<span class="seg on" id="oWin">${viewW()}×${viewH()} · pantalla ${SCR0.w}×${SCR0.h} · abajo ${(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;bottom:0;height:env(safe-area-inset-bottom,0px)'; document.body.appendChild(d); const v = d.offsetHeight; d.remove(); return v; })()}px</span>`)}
      ${sg('reload', 'Actualización', `<button class="seg" id="oReload">Buscar actualización</button>`)}
      ${sg('full', 'Pantalla', `<button class="seg" id="oFull">Pantalla completa</button>`)}
    </div>
    <button class="gbtn main" id="back">${ico('back')}<span>Volver</span></button></div>`), !LB && inGameUI());
  if (LB) { lbWire(); $('#mOpts').onclick = () => optionsScreen(menuScreen); }
  $('#oVol').oninput = (e) => { e.target.style.setProperty('--v', e.target.value + '%'); OPTS.vol = e.target.value / 100; $('#oVolT').textContent = e.target.value + '%'; Sound.vol = OPTS.vol; Sound.apply(); saveOpts(); };
  $('#oMus').oninput = (e) => { e.target.style.setProperty('--v', e.target.value + '%'); OPTS.music = e.target.value / 100; $('#oMusT').textContent = e.target.value + '%'; Sound.mvol = OPTS.music; Sound.apply(); saveOpts(); };
  $('#oSfx').oninput = (e) => { e.target.style.setProperty('--v', e.target.value + '%'); OPTS.sfx = e.target.value / 100; $('#oSfxT').textContent = e.target.value + '%'; Sound.svol = OPTS.sfx; Sound.apply(); saveOpts(); };
  $('#oSfx').onchange = () => Sound.clash();
  $('#oVol').onchange = () => Sound.capture();
  scr.querySelectorAll('button.seg[data-k]').forEach((b) => b.onclick = () => {
    const k = b.dataset.k, raw = b.dataset.v; OPTS[k] = raw === 'true' ? true : raw === 'false' ? false : isNaN(+raw) ? raw : +raw;
    if (k === 'quality') Q.ultraOff = false; saveOpts(); applyOpts(); if (k === 'quality') resize(); optionsScreen(back);
  });
  $('#oReload').onclick = forceReload;
  $('#oFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  $('#back').onclick = back;
}

function resultHtml(o) { // pantalla de resultado estilo videojuego
  const stars = o.stars != null ? `<div class="rsStars">${[0, 1, 2].map((i) => `<span class="${i < o.stars ? 'on' : ''}" style="--d:${0.35 + i * 0.35}s">${ico('star')}</span>`).join('')}</div>` : '';
  const tiles = (o.tiles || []).map(([ic, v, l]) => `<div class="rsTile">${ico(ic)}<b>${v}</b><small>${l}</small></div>`).join('');
  return `<div class="rs ${o.win ? 'win' : 'lose'}"><div class="rsBanner"><i></i><h3>${o.title}</h3><i></i></div>
    ${stars}${o.sub ? `<p class="rsSub">${o.sub}</p>` : ''}
    ${o.chips ? `<div class="rsChips">${o.chips.map((c) => `<span>${c}</span>`).join('')}</div>` : ''}
    <div class="rsTiles">${tiles}</div>
    ${o.trophy ? `<p class="rsTrophy">${ico('trophy')} ¡Trofeo desbloqueado! ${o.trophy}</p>` : ''}
    <div class="rsBtns">${o.btns.map((b) => `<button class="gbtn ${b.cls || ''}" id="${b.id}">${b.ic ? ico(b.ic) : ''}<span>${b.t}</span></button>`).join('')}</div></div>`;
}
function pauseMenu() {
  if (!G || G.over || $('#hud').classList.contains('hidden') || G.cfg.demo) return;
  if (!G.pausedByMenu) G.wasPaused = G.paused;
  G.pausedByMenu = true; G.paused = true;
  const sv = loadSave(), st = stats();
  screen(`<div class="pm"><div class="pmTitle"><i></i><h3>PAUSA</h3><i></i></div>
    <div class="pmChips"><span>${ico('clock')} ${fmtTime(G.time)}</span><span><i class="coin"></i>${Math.floor(G.gold || 0)}</span><span>${ico('sword')} ${Math.round(st.killed)}</span><span>${ico('castle')} ${st.cap}</span></div>
    <button class="gbtn main" id="pmResume">${ico('play')}<span>Reanudar</span></button>
    <div class="pmGrid">
      <button class="gbtn" id="pmRestart">${ico('restart')}<span>Reiniciar</span></button>
      <button class="gbtn" id="pmOpts">${ico('gear')}<span>Opciones</span></button>
      <button class="gbtn" id="pmHelp">${ico('help')}<span>Cómo jugar</span></button>
      ${G.cfg.testMap ? `<button class="gbtn" id="pmEd">${ico('back')}<span>Volver al editor</span></button>` : ''}
      <button class="gbtn red" id="pmQuit">${ico('door')}<span>Abandonar</span></button>
    </div></div>`, true);
  const resume = () => { G.pausedByMenu = false; G.paused = !!G.wasPaused; hideScreen(); };
  $('#pmResume').onclick = resume;
  $('#pmRestart').onclick = () => gconfirm('Perderás el progreso de esta partida.', () => { hideScreen(); newGame(G.cfg); }, pauseMenu);
  if ($('#pmEd')) $('#pmEd').onclick = () => { G.pausedByMenu = false; editorScreen(); };
  $('#pmOpts').onclick = () => optionsScreen(pauseMenu);
  $('#pmHelp').onclick = () => { helpScreen(); $('#back').onclick = pauseMenu; scr.classList.add('over'); };
  $('#pmQuit').onclick = () => gconfirm('Abandonarás la partida en curso.', () => { G.pausedByMenu = false; menuScreen(); }, pauseMenu);
}
// ───────────────────────── Conquista del Reino ─────────────────────────
const CQ_KEY = 'battlelands.conquest.v1';
const CQ_REGIONS = [
  { name: 'Valle Real',        x: 120, y: 330, biome: 'verde',    perk: { troops: 12 },  desc: '+12 tropas en tu fortaleza' },
  { name: 'Bosque Susurrante', x: 250, y: 140, biome: 'verde',    perk: { prod: 0.1 },   desc: '+10% producción de tropas' },
  { name: 'Colinas Doradas',   x: 260, y: 510, biome: 'otono',    perk: { troops: 10 },  desc: '+10 tropas en tu fortaleza' },
  { name: 'Cruce del Rey',     x: 410, y: 320, biome: 'verde',    perk: { def: 0.1 },    desc: '+10% defensa' },
  { name: 'Picos del Norte',   x: 470, y: 110, biome: 'nieve',    perk: { troops: 14 },  desc: '+14 tropas en tu fortaleza' },
  { name: 'Mar de Dunas',      x: 480, y: 530, biome: 'desierto', perk: { prod: 0.15 },  desc: '+15% producción de tropas' },
  { name: 'Bosque Carmesí',    x: 620, y: 230, biome: 'otono',    perk: { def: 0.1 },    desc: '+10% defensa' },
  { name: 'Ruinas Antiguas',   x: 630, y: 410, biome: 'desierto', perk: { troops: 15 },  desc: '+15 tropas en tu fortaleza' },
  { name: 'Tierras Heladas',   x: 770, y: 100, biome: 'nieve',    perk: { troops: 12 },  desc: '+12 tropas en tu fortaleza' },
  { name: 'Fortaleza Roja',    x: 890, y: 250, biome: 'otono',    perk: { prod: 0.1 },   desc: '+10% producción de tropas' },
  { name: 'Oasis Verde',       x: 790, y: 510, biome: 'desierto', perk: { def: 0.12 },   desc: '+12% defensa' },
  { name: 'Cumbres Blancas',   x: 910, y: 540, biome: 'nieve',    perk: { troops: 10 },  desc: '+10 tropas en tu fortaleza' },
];
const CQ_ADJ = [[0, 1], [0, 2], [0, 3], [1, 3], [1, 4], [2, 3], [2, 5], [3, 4], [3, 5], [3, 6], [3, 7], [4, 6], [4, 8], [5, 7], [5, 10], [6, 7], [6, 8], [6, 9], [7, 9], [7, 10], [8, 9], [9, 10], [9, 11], [10, 11]];
const CQ_HOMES = [9, 10]; // capitales rivales
const cqNeighbors = (i) => CQ_ADJ.filter(([a, b]) => a === i || b === i).map(([a, b]) => (a === i ? b : a));
function cqLoad() { try { const s = JSON.parse(localStorage.getItem(CQ_KEY)); return s && s.owners && s.owners.length === CQ_REGIONS.length ? s : null; } catch (e) { return null; } }
function cqSave(s) { try { localStorage.setItem(CQ_KEY, JSON.stringify(s)); } catch (e) { /* ignorar */ } }
function cqNew() { return { turn: 1, owners: [1, 0, 0, 0, 0, 0, 2, 3, 2, 2, 3, 3], g: [20, 9, 10, 12, 11, 10, 18, 18, 20, 30, 30, 22], log: ['Tu reino comienza en el Valle Real. ¡Conquista las regiones vecinas!'] }; }
function cqBonus(st) {
  const b = { gold: 0, prod: 0, def: 0, troops: 0 };
  st.owners.forEach((o, i) => { if (o === 1) for (const k in CQ_REGIONS[i].perk) b[k] += CQ_REGIONS[i].perk[k]; });
  return b;
}
function cqAiPhase(st) {
  st.owners.forEach((o, i) => { if (o) st.g[i] = Math.min(o === 1 ? 30 : 40, st.g[i] + 1); });
  const bonus = cqBonus(st);
  for (const k of [2, 3]) {
    const owned = st.owners.map((o, i) => (o === k ? i : -1)).filter((i) => i >= 0);
    if (!owned.length || Math.random() > 0.5) continue;
    let best = null;
    for (const src of owned) for (const tgt of cqNeighbors(src)) {
      if (st.owners[tgt] === k) continue;
      const sc = st.g[src] * 0.7 - st.g[tgt] + (st.owners[tgt] === 1 ? 2 : 0) + Math.random() * 4;
      if (!best || sc > best.sc) best = { src, tgt, sc };
    }
    if (!best) continue;
    const { src, tgt } = best, defOwner = st.owners[tgt];
    const atk = st.g[src] * (0.8 + Math.random() * 0.5), def = st.g[tgt] * (0.8 + Math.random() * 0.5) * (defOwner === 1 ? 1 + bonus.def : 1);
    if (atk > def) {
      st.owners[tgt] = k; st.g[tgt] = Math.max(5, Math.floor(atk - def) + 4); st.g[src] = Math.max(6, Math.floor(st.g[src] * 0.6));
      st.log.push(`${OWNER_NAME[k]} conquistó ${CQ_REGIONS[tgt].name}${defOwner === 1 ? ' ¡Te la arrebató!' : ''}`);
    } else {
      st.g[src] = Math.max(5, st.g[src] - 3);
      if (defOwner === 1) st.log.push(`🛡 Tu guarnición de ${CQ_REGIONS[tgt].name} repelió un ataque del ${OWNER_NAME[k]}.`);
    }
  }
}
let cqSel = -1;
function conquestScreen() {
  const st = cqLoad();
  if (!st) { cqSave(cqNew()); cqSel = -1; return cqMapScreen(); }
  screen(`<div class="gscr"><div class="gBanner"><i></i><h3>Conquista del Reino</h3><i></i></div>
    <div class="hero"><canvas width="200" height="200"></canvas></div>
    <p class="rsSub">Campaña en curso</p>
    <div class="rsTiles"><div class="rsTile">${ico('clock')}<b>${st.turn}</b><small>Turno</small></div><div class="rsTile">${ico('castle')}<b>${st.owners.filter((o) => o === 1).length}/${CQ_REGIONS.length}</b><small>Regiones</small></div></div>
    <button class="gbtn main" id="cont">${ico('play')}<span>Continuar</span></button><button class="gbtn" id="new">${ico('restart')}<span>Nueva campaña</span></button><button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div>`);
  try { scr.querySelector('.hero canvas').getContext('2d').drawImage(Art.sprite('castle', 1, 3), 0, 0, 200, 200); } catch (e) { /* sin sprites */ }
  $('#cont').onclick = () => { cqSel = -1; cqMapScreen(); };
  $('#new').onclick = () => gconfirm('Empezarás una campaña nueva y perderás tu progreso.', () => { cqSave(cqNew()); cqSel = -1; cqMapScreen(); }, conquestScreen);
  $('#back').onclick = modesScreen;
}
function cqMapScreen() {
  const st = cqLoad(), b = cqBonus(st), mine = st.owners.filter((o) => o === 1).length;
  const adjToMe = (i) => cqNeighbors(i).some((j) => st.owners[j] === 1);
  const BIOME = { verde: '#7fbf5a', otono: '#d08a3a', desierto: '#e0c070', nieve: '#e8f2f8', isla: '#6ac0d0', volcan: '#b05a3a', glaciar: '#bfe4f0', pantano: '#6a8a4a', sakura: '#f0a8c0' };
  const svg = `<svg viewBox="0 0 1000 640" class="cqmap" preserveAspectRatio="xMidYMid meet">
    ${CQ_REGIONS.map((r) => `<circle cx="${r.x}" cy="${r.y}" r="105" fill="${BIOME[r.biome] || '#7fbf5a'}" opacity=".38"/>`).join('')}
    ${CQ_ADJ.map(([a, b2]) => `<line x1="${CQ_REGIONS[a].x}" y1="${CQ_REGIONS[a].y}" x2="${CQ_REGIONS[b2].x}" y2="${CQ_REGIONS[b2].y}" class="cqroad"/>`).join('')}
    ${CQ_REGIONS.map((r, i) => {
      const o = st.owners[i], sel = i === cqSel, can = o !== 1 && adjToMe(i);
      return `<g class="cqreg ${can ? 'can' : ''} ${sel ? 'sel' : ''}" data-i="${i}"><circle cx="${r.x}" cy="${r.y + 3}" r="50" fill="#0004"/><circle cx="${r.x}" cy="${r.y}" r="48" fill="${OWNER_COLOR[o]}" stroke="${sel ? '#fff' : can ? '#ffe27a' : '#3a2410'}" stroke-width="${sel || can ? 5 : 3}"/>
        ${ico(CQ_HOMES.includes(i) ? 'castle' : 'sword').replace('<svg ', `<svg x="${r.x - 14}" y="${r.y - 36}" width="28" height="28" style="color:#fff" `)}
        <text x="${r.x}" y="${r.y + 22}" class="cqg" text-anchor="middle">${st.g[i]}</text>
        <text x="${r.x}" y="${r.y + 80}" class="cqname" text-anchor="middle">${r.name}</text></g>`;
    }).join('')}</svg>`;
  const log = st.log.slice(-4).map((l) => `<div>• ${l}</div>`).join('');
  screen(LP('modes', `<div class="cqwrap"><div class="cqchips"><span class="gChip">${ico('clock')}<b>Turno ${st.turn}</b></span><span class="gChip">${ico('castle')}<b>${mine}/${CQ_REGIONS.length}</b></span>
      <span class="gChip" title="Bonos de tus regiones"><i class="coin"></i><b>+${b.gold}</b> ${ico('bolt')}<b>+${Math.round(b.prod * 100)}%</b> ${ico('castle')}<b>+${Math.round(b.def * 100)}%</b> ${ico('sword')}<b>+${b.troops}</b></span><button class="gbtn" id="back">${ico('back')}<span>Salir</span></button></div>
    ${svg}<div id="cqInfo" class="cqinfo"></div><div class="cqlog">${log}</div></div>`));
  lbWire();
  $('#back').onclick = modesScreen;
  scr.querySelectorAll('.cqreg').forEach((el) => el.onclick = () => { cqSel = +el.dataset.i; cqMapScreen(); });
  cqInfo(st, adjToMe);
}
function cqInfo(st, adjToMe) {
  const el = $('#cqInfo'); if (cqSel < 0) { el.innerHTML = 'Toca una región para ver sus detalles. Las que brillan en dorado se pueden atacar.'; return; }
  const r = CQ_REGIONS[cqSel], o = st.owners[cqSel];
  let act = '';
  if (o === 1) act = `<button class="gbtn" id="fort">${ico('up')}<span>Reforzar (+6) y pasar turno</span></button>`;
  else if (adjToMe(cqSel)) act = `<button class="gbtn main" id="atk">${ico('sword')}<span>¡Atacar!</span></button>`;
  else act = '<i>No es adyacente a tus tierras.</i>';
  el.innerHTML = `<b>${r.name}</b> · ${o ? OWNER_NAME[o] : 'Sin dueño'} · guarnición ${st.g[cqSel]} · ${r.desc} ${act}`;
  if ($('#atk')) $('#atk').onclick = () => cqAttack(cqSel);
  if ($('#fort')) $('#fort').onclick = () => { st.g[cqSel] = Math.min(40, st.g[cqSel] + 6); st.log = [`Reforzaste ${r.name}.`]; cqEndTurn(st); };
}
function cqEndTurn(st) {
  st.turn++; cqAiPhase(st);
  if (!st.owners.includes(1)) { localStorage.removeItem(CQ_KEY); screen(resultHtml({ win: false, title: 'Reino perdido', sub: 'Tus rivales conquistaron todas tus tierras.', tiles: [['clock', st.turn, 'Turnos jugados']], btns: [{ id: 'menu', t: 'Menú', ic: 'home', cls: 'main' }] }), true); $('#menu').onclick = menuScreen; return; }
  cqSave(st); cqMapScreen();
}
function cqAttack(i) {
  const st = cqLoad(), r = CQ_REGIONS[i], o = st.owners[i], gr = st.g[i], b = cqBonus(st);
  hideScreen();
  newGame({ mode: 'conquest', label: `Conquista: ${r.name}`, region: i, n: 10 + Math.min(6, Math.floor(gr / 6)), enemies: CQ_HOMES.includes(i) ? 2 : 1, diff: gr < 12 ? 0 : gr < 22 ? 1 : 2, neutral: o ? 1 : 0.7, seed: 500 + i * 37 + st.turn, par: 420, biome: r.biome, bonus: b });
}
function cqBattleEnd(win) {
  const c = G.cfg, st = cqLoad(), r = CQ_REGIONS[c.region];
  if (win) { st.owners[c.region] = 1; st.g[c.region] = 8; st.log = [`¡Conquistaste ${r.name}! Bono: ${r.desc}.`]; Sound.capture(); } else { st.log = [`Fuiste derrotado en ${r.name}.`]; Sound.lose(); }
  const done = st.owners.every((o) => o === 1);
  setTimeout(() => {
    if (done) { localStorage.removeItem(CQ_KEY); screen(resultHtml({ win: true, stars: 3, title: '¡Reino unificado!', sub: `Conquistaste las ${CQ_REGIONS.length} regiones.`, tiles: [['clock', st.turn, 'Turnos'], ['castle', CQ_REGIONS.length, 'Regiones']], btns: [{ id: 'menu', t: 'Menú', ic: 'home', cls: 'main' }] }), true); $('#menu').onclick = menuScreen; return; }
    screen(resultHtml({ win, title: win ? '¡Región conquistada!' : 'Batalla perdida', sub: st.log[0].replace(/^[^\wÁ-ú¡]+/, ''), tiles: [['castle', st.owners.filter((o) => o === 1).length + '/' + CQ_REGIONS.length, 'Regiones'], ['clock', st.turn, 'Turno']], btns: [{ id: 'map', t: 'Volver al mapa', ic: 'next', cls: 'main' }] }), true);
    $('#map').onclick = () => { cqSel = -1; cqEndTurn(st); };
  }, 900);
}
const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// ───────────────────────── Sala de trofeos ─────────────────────────
const worldDone = (s, w) => { for (let j = 0; j < 9; j++) if (!s.cStars[w * 9 + j]) return false; return true; };
const starTotal = (s) => Object.values(s.cStars).reduce((a, b) => a + b, 0);
const TROPHIES = [
  { id: 'w1', icon: '🥇', name: 'Primera sangre', desc: 'Gana tu primera partida', test: (s) => (s.stat || {}).wins >= 1 },
  { id: 'w10', icon: '🏅', name: 'Veterano', desc: 'Gana 10 partidas', test: (s) => (s.stat || {}).wins >= 10 },
  { id: 'w50', icon: '🎖', name: 'Leyenda', desc: 'Gana 50 partidas', test: (s) => (s.stat || {}).wins >= 50 },
  { id: 'cap50', icon: '🏰', name: 'Conquistador', desc: 'Captura 50 edificios', test: (s) => (s.stat || {}).cap >= 50 },
  { id: 'kill500', icon: '⚔', name: 'Azote del reino', desc: 'Abate 500 soldados enemigos', test: (s) => (s.stat || {}).killed >= 500 },
  { id: 'cw0', icon: '🌲', name: 'Señor del Bosque', desc: 'Completa el Bosque', test: (s) => worldDone(s, 0) },
  { id: 'cw1', icon: '🏜', name: 'Señor del Desierto', desc: 'Completa el Desierto', test: (s) => worldDone(s, 1) },
  { id: 'cw2', icon: '❄', name: 'Señor del Hielo', desc: 'Completa el tercer mundo', test: (s) => worldDone(s, 2) },
  { id: 'cw3', icon: '🏝', name: 'Señor de las Islas', desc: 'Completa las Islas', test: (s) => worldDone(s, 3) },
  { id: 'cw4', icon: '🌋', name: 'Señor del Fuego', desc: 'Completa el Volcán', test: (s) => worldDone(s, 4) },
  { id: 'cw5', icon: '🌸', name: 'Emperador de los Cerezos', desc: 'Completa los Cerezos: campaña terminada', test: (s) => worldDone(s, 5) },
  { id: 'star30', icon: '⭐', name: 'Estrella naciente', desc: 'Reúne 30 estrellas', test: (s) => starTotal(s) >= 30 },
  { id: 'star100', icon: '🌟', name: 'Constelación', desc: 'Reúne 100 estrellas', test: (s) => starTotal(s) >= 100 },
  { id: 'gen', icon: '👑', name: 'General', desc: 'Gana un nivel de campaña como General', test: (s) => Object.keys(s.cBest || {}).some((k) => k.endsWith('_2')) },
  { id: 'surv10', icon: '🛡', name: 'Resistencia', desc: 'Llega a la oleada 10 en Supervivencia', test: (s) => (s.survBest || {}).wave >= 10 },
  { id: 'koth', icon: '👸', name: 'Rey de la Colina', desc: 'Gana una partida del Trono', test: (s) => (s.stat || {}).koth >= 1 },
  { id: 'mage', icon: '✨', name: 'Aprendiz de mago', desc: 'Lanza 10 hechizos', test: (s) => (s.stat || {}).spells >= 10 },
  { id: 'rich', icon: '💰', name: 'Tesoro real', desc: 'Acumula 1000 de oro', test: (s) => s.gold >= 1000 },
];
function checkTrophies() { // devuelve los trofeos nuevos y los guarda
  const s = loadSave(), have = new Set(s.tro || []), fresh = TROPHIES.filter((t) => !have.has(t.id) && t.test(s));
  if (fresh.length) { s.tro = [...have, ...fresh.map((t) => t.id)]; writeSave(s); }
  return fresh;
}
function trophyScreen() {
  checkTrophies(); const s = loadSave(), have = new Set(s.tro || []);
  screen(LP('tro', `<div class="gscr wide"><div class="gBanner"><i></i><h3>TROFEOS</h3><i></i></div>
    <div class="gChip">${ico('trophy')}<b>${have.size} / ${TROPHIES.length}</b></div>
    <div class="tgrid">${TROPHIES.map((t) => `<div class="troph ${have.has(t.id) ? 'on' : ''}"><div class="ti">${have.has(t.id) ? t.icon : ico('lock')}</div><b>${t.name}</b><small>${t.desc}</small></div>`).join('')}</div>
    <button class="gbtn main" id="back">${ico('back')}<span>Volver</span></button></div>`)); lbWire(); $('#mTro').onclick = trophyScreen;
  $('#back').onclick = menuScreen;
}
// ── Vistas previas animadas de cada modo (se reproducen al pasar el ratón / siempre en táctil) ──
const PV = { // escenas de vista previa: b = edificios [tipo, dueño, nivel, x, y, tamaño]; a = ejércitos [desde, hasta, dueño, n, velocidad, desfase, x0, y0]
  campaign: { bg: 'grass', b: [['castle', 1, 3, .2, .72, .44], ['village', 0, 2, .55, .45, .28], ['village', 2, 2, .82, .3, .3], ['tower', 2, 2, .8, .8, .28]], a: [[0, 1, 1, 5, .12, 0], [1, 2, 1, 4, .1, .4], [0, 3, 1, 4, .09, .7]], hud: 'Campaña · nivel 3 ★★☆' },
  rogue: { bg: 'dusk', b: [['castle', 1, 3, .5, .66, .5], ['village', 2, 2, .15, .3, .28], ['tower', 2, 2, .86, .3, .28]], a: [[0, 1, 1, 5, .12, 0], [0, 2, 1, 5, .1, .5]], relic: true, hud: 'Expedición · batalla 3/8' },
  skirmish: { bg: 'grass', b: [['castle', 1, 3, .2, .7, .46], ['village', 2, 2, .78, .3, .3], ['stable', 3, 2, .8, .8, .34], ['tower', 0, 1, .46, .36, .26]], a: [[0, 3, 1, 5, .12, 0], [2, 1, 3, 4, .1, .4], [0, 2, 1, 4, .11, .7]], hud: 'Batalla personalizada' },
  duel: { bg: 'grass', b: [['castle', 1, 3, .16, .6, .42], ['castle', 2, 3, .84, .4, .42], ['village', 0, 2, .5, .5, .28], ['tower', 0, 1, .5, .2, .24]], a: [[0, 2, 1, 5, .12, 0], [1, 2, 2, 5, .11, .5], [1, 0, 2, 4, .1, .2]], hud: 'Duelo local · J1 vs J2' },
  teams: { bg: 'grass', b: [['castle', 1, 3, .18, .66, .4], ['castle', 3, 3, .34, .34, .36], ['castle', 2, 3, .82, .3, .4], ['castle', 4, 3, .68, .7, .36]], a: [[0, 2, 1, 5, .12, 0], [1, 3, 3, 4, .1, .4], [2, 0, 2, 4, .1, .7]], hud: 'Equipos · 2 contra 2' },
  decap: { bg: 'dusk', b: [['castle', 1, 4, .2, .66, .46], ['castle', 2, 4, .8, .34, .46], ['village', 0, 2, .5, .5, .26]], a: [[0, 2, 1, 5, .12, 0], [1, 0, 2, 4, .1, .4]], crown: true, hud: 'Decapitación' },
  timeattack: { bg: 'grass', b: [['castle', 1, 3, .2, .7, .44], ['village', 0, 2, .6, .35, .28], ['village', 0, 2, .82, .72, .28]], a: [[0, 1, 1, 5, .16, 0], [0, 2, 1, 5, .15, .5]], hud: 'Contrarreloj · 1:30' },
  survival: { bg: 'night', b: [['tower', 1, 4, .5, .6, .56]], a: [[null, 0, 2, 6, .1, 0, .05, .1], [null, 0, 2, 6, .1, .33, .95, .12], [null, 0, 2, 6, .1, .66, .5, .97]], ring: true, hud: 'wave' },
  koth: { bg: 'dusk', b: [['castle', 1, 4, .5, .6, .6]], a: [[null, 0, 1, 5, .11, 0, .05, .2], [null, 0, 2, 5, .11, .35, .95, .25], [null, 0, 3, 5, .11, .7, .5, .96]], crown: true, hud: 'throne' },
  conquest: { bg: 'parch', b: [['castle', 1, 2, .2, .75, .34], ['castle', 2, 3, .78, .3, .34], ['tower', 3, 2, .8, .82, .26], ['village', 0, 2, .45, .5, .24]], a: [[0, 3, 1, 5, .1, 0], [3, 1, 1, 4, .1, .4], [1, 2, 2, 4, .09, .5], [0, 2, 1, 4, .11, .8]], hud: 'Conquista del Reino · turno 3' },
  mundial: { bg: 'sea', b: [['port', 1, 4, .2, .66, .4], ['port', 2, 3, .82, .42, .36], ['village', 3, 2, .5, .86, .24]], ship: [0, 1], ship2: [1, 2], hud: 'Guerra Mundial · islas y barcos' },
};
function pvRng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function pvBG(id, W, H, sc) { // terreno de la vista previa (se dibuja una vez y se reutiliza)
  const o = document.createElement('canvas'); o.width = W; o.height = H; const c = o.getContext('2d'), R = pvRng([...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
  const P = { grass: ['#8fd45a', '#5fa83a', '#3f7a28'], night: ['#3a3a66', '#26264a', '#14142c'], dusk: ['#e8a24a', '#c06a34', '#7a3a24'], parch: ['#f0dca4', '#d9bd7e', '#b8955a'], sea: ['#5ad0f0', '#2a8ad0', '#124c90'], forest: ['#6aa84a', '#3f7a2c', '#244a1c'], dirt: ['#c9a06a', '#a5784a', '#6a4a2a'] }[sc.bg];
  const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, P[0]); gr.addColorStop(.6, P[1]); gr.addColorStop(1, P[2]); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  for (let k = 0; k < 90; k++) { c.fillStyle = R() < .5 ? '#ffffff14' : '#00000018'; c.beginPath(); c.ellipse(R() * W, R() * H, 10 + R() * 40, 5 + R() * 20, 0, 0, 7); c.fill(); }
  const Bs = sc.b.map(([, , , x, y]) => ({ x: x * W, y: y * H })), near = (x, y, d) => Bs.some((b) => Math.hypot(b.x - x, b.y - y) < d);
  if (sc.bg === 'sea') { Bs.forEach((b, k) => { const rr = (sc.b[k][5] * W) * .75; const g2 = c.createRadialGradient(b.x, b.y + 6, rr * .3, b.x, b.y + 6, rr); g2.addColorStop(0, '#6ab84a'); g2.addColorStop(.7, '#4a9a38'); g2.addColorStop(.86, '#e8d89a'); g2.addColorStop(1, '#e8d89a00'); c.fillStyle = g2; c.beginPath(); c.ellipse(b.x, b.y + 6, rr, rr * .6, 0, 0, 7); c.fill(); }); return o; }
  if (sc.bg === 'parch') { c.strokeStyle = '#8a5a26'; c.lineWidth = 3; c.setLineDash([2, 9]); c.lineCap = 'round'; Bs.forEach((b, k) => { const n = Bs[(k + 1) % Bs.length]; c.beginPath(); c.moveTo(b.x, b.y); c.quadraticCurveTo((b.x + n.x) / 2 + 20, (b.y + n.y) / 2 - 20, n.x, n.y); c.stroke(); }); c.setLineDash([]); for (let k = 0; k < 7; k++) { const x = R() * W, y = R() * H; if (near(x, y, 70)) continue; c.fillStyle = '#3f7a28'; c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x - 9, y + 4); c.lineTo(x + 9, y + 4); c.fill(); } return o; }
  // camino de tierra entre edificios
  c.lineCap = 'round'; c.lineJoin = 'round';
  const path = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); Bs.forEach((b, k) => { if (!k) c.moveTo(b.x, b.y + 10); else { const p = Bs[k - 1]; c.quadraticCurveTo((p.x + b.x) / 2 + 30, (p.y + b.y) / 2 + 24, b.x, b.y + 10); } }); c.stroke(); };
  if (Bs.length > 1) { path(26, '#00000022'); path(20, '#d2ae78'); path(8, '#e4c796aa'); }
  else { c.fillStyle = '#d2ae7888'; c.beginPath(); c.ellipse(Bs[0].x, Bs[0].y + 14, W * .28, W * .1, 0, 0, 7); c.fill(); }
  for (let k = 0; k < 34; k++) { const x = R() * W, y = R() * H; if (near(x, y, 78)) continue; const s = 14 + R() * 14, night = sc.bg === 'night';
    if (R() < .22) { c.fillStyle = night ? '#4a4a6a' : '#9a9a9a'; c.beginPath(); c.ellipse(x, y, s * .7, s * .45, 0, 0, 7); c.fill(); continue; }
    c.fillStyle = '#00000030'; c.beginPath(); c.ellipse(x, y + s * .8, s * .9, s * .35, 0, 0, 7); c.fill(); c.fillStyle = '#5a3a1a'; c.fillRect(x - 2.5, y, 5, s * .8);
    const gc = night ? ['#2a3a5a', '#34466a'] : sc.bg === 'dusk' ? ['#a8602a', '#c98a3a'] : sc.bg === 'dirt' ? ['#6a7a3a', '#8a9a4a'] : ['#2f8a3a', '#46b04a'];
    [[0, -s * .5, s], [-s * .45, -s * .15, s * .75], [s * .45, -s * .15, s * .75]].forEach(([dx, dy, r], q) => { c.fillStyle = gc[q ? 0 : 1]; c.beginPath(); c.arc(x + dx, y + dy, r * .62, 0, 7); c.fill(); }); }
  return o;
}
function pvSoldier(c, x, y, col, s, t) {
  const bob = Math.sin(t * 14 + x) * 1.2 * s;
  c.fillStyle = '#0005'; c.beginPath(); c.ellipse(x, y + 5 * s, 4 * s, 1.6 * s, 0, 0, 7); c.fill();
  c.strokeStyle = '#3a2a14'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(x + 4 * s, y + 4 * s + bob); c.lineTo(x + 5 * s, y - 8 * s + bob); c.stroke();
  c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(x - 3 * s, y - 3 * s + bob, 6 * s, 8 * s, 2 * s) : c.rect(x - 3 * s, y - 3 * s + bob, 6 * s, 8 * s); c.fill();
  c.fillStyle = '#f0cfa0'; c.beginPath(); c.arc(x, y - 5 * s + bob, 2.8 * s, 0, 7); c.fill();
  c.fillStyle = '#c9ced6'; c.beginPath(); c.arc(x, y - 6 * s + bob, 2.8 * s, Math.PI, 0); c.fill();
}
function pvChip(c, x, y, txt, s, col = '#2f6fdb') { c.font = `700 ${11 * s}px Georgia,serif`; const w = c.measureText(txt).width + 12 * s; c.fillStyle = '#120a03cc'; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - 9 * s, w, 18 * s, 9 * s) : c.rect(x - w / 2, y - 9 * s, w, 18 * s); c.fill(); c.stroke(); c.fillStyle = '#ffe9a8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 1); }
function drawPreview(cvs, id, t) {
  const sc = PV[id]; if (!sc) return; const c = cvs.getContext('2d'), W = cvs.width, H = cvs.height, S = W / 190, COL = ['#8a8a8a', '#2f6fdb', '#d4392a', '#2f9e44'];
  if (!cvs._bg) cvs._bg = pvBG(id, W, H, sc);
  c.clearRect(0, 0, W, H); c.drawImage(cvs._bg, 0, 0);
  if (sc.bg === 'sea') { c.strokeStyle = '#ffffff66'; c.lineWidth = 2; for (let k = 0; k < 9; k++) { const y = H * (.12 + k * .1), o = (t * 28 + k * 53) % W; c.beginPath(); for (let x = -20; x < W + 20; x += 8) c.lineTo(x, y + Math.sin((x + o) / 13) * 4); c.stroke(); } }
  const sh = c.createLinearGradient(0, 0, W, 0), ph = (t * .08) % 1; c.fillStyle = '#00000018'; c.beginPath(); c.ellipse(((ph * 1.6) - .3) * W, H * .35, W * .3, H * .12, .3, 0, 7); c.fill(); // sombra de nube
  const B = sc.b.map(([ty, ow, lv, x, y, s]) => ({ ty, ow, lv, x: Math.min(W - s * W * .42, Math.max(s * W * .42, x * W)), y: Math.min(H * .86, y * H), s: s * W * .92, show: ow }));
  const items = [], fx = [];
  (sc.a || []).forEach(([fi, ti, ow, n, sp, off, sx, sy]) => {
    const from = fi == null ? { x: sx * W, y: sy * H } : B[fi], to = B[ti], u = t * sp + off, p = u % 1;
    if (p > .8) { fx.push([to.x, to.y - to.s * .3, p, ow]); if (p > .9) to.show = ow; }
    const pp = Math.min(p / .8, 1);
    for (let k = 0; k < n; k++) { const q = pp - k * 0.035; if (q < 0 || p > .82) continue; const x = from.x + (to.x - from.x) * q + (k % 2 ? 5 : -5), y = from.y + (to.y - from.y) * q + (k % 2 ? 4 : -4); items.push({ y, f: () => pvSoldier(c, x, y, COL[ow], S, t + k) }); }
  });
  B.forEach((b) => items.push({ y: b.y, f: () => { try { c.drawImage(Art.sprite(b.ty, b.show, b.lv), b.x - b.s / 2, b.y - b.s * .72, b.s, b.s); } catch (e) { /* sin sprites */ } if (b.ty !== 'tower' || sc.hud !== 'wave') { const n = Math.round(12 + 8 * Math.sin(t * 1.3 + b.x)); pvChip(c, b.x, b.y + b.s * .3, `${n} / ${b.lv * 10 + 10}`, S, COL[b.show]); } } }));
  items.sort((a, b) => a.y - b.y).forEach((i) => i.f());
  fx.forEach(([x, y, p, ow]) => { const k = (p - .8) / .2; for (let q = 0; q < 7; q++) { const ang = q * 0.9 + p * 9, r = 8 + k * 30; c.fillStyle = q % 2 ? '#ffd24a' : '#fff'; c.globalAlpha = 1 - k * .7; c.beginPath(); c.arc(x + Math.cos(ang) * r, y + Math.sin(ang) * r * .6, 2.6 * S, 0, 7); c.fill(); } c.globalAlpha = 1; c.font = `900 ${15 * S}px Georgia,serif`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = '#7a1008'; c.lineWidth = 3; c.strokeText('-' + (3 + Math.floor(p * 7) % 6), x, y - k * 26 - 10); c.fillText('-' + (3 + Math.floor(p * 7) % 6), x, y - k * 26 - 10); });
  if (sc.ring) { c.strokeStyle = '#ffd24acc'; c.lineWidth = 3; c.setLineDash([8, 8]); c.lineDashOffset = -t * 30; c.beginPath(); c.ellipse(B[0].x, B[0].y + 6, W * .3, W * .13, 0, 0, 7); c.stroke(); c.setLineDash([]); }
  if (sc.wall) { for (const [w, col] of [[11, '#6a5e48'], [7, '#a89c82'], [2, '#d4c8ae']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(B[0].x, B[0].y + 14, W * .36, W * .16, 0, 0, 7); c.stroke(); } const g = Math.floor(t * 2) % 2 ? '+8' : '+12'; c.fillStyle = '#ffd23a'; c.font = `900 ${14 * S}px Georgia`; c.fillText(g, W * .88, H * .15 + Math.sin(t * 3) * 4); }
  if (sc.relic) { for (let k = 0; k < 3; k++) { const x = W * (.25 + k * .25), y = H * .2 + Math.sin(t * 2 + k * 2) * 8, gl = c.createRadialGradient(x, y, 2, x, y, 26); gl.addColorStop(0, ['#ffd24acc', '#7ad8ffcc', '#d98affcc'][k]); gl.addColorStop(1, '#0000'); c.fillStyle = gl; c.fillRect(x - 28, y - 28, 56, 56); c.fillStyle = ['#ffd24a', '#7ad8ff', '#d98aff'][k]; c.strokeStyle = '#2a1608'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 11); c.lineTo(x + 8, y); c.lineTo(x, y + 11); c.lineTo(x - 8, y); c.closePath(); c.fill(); c.stroke(); } }
  if (sc.crown) { const y = B[0].y - B[0].s * .78 + Math.sin(t * 3) * 5, x = B[0].x; c.fillStyle = '#ffd23a'; c.strokeStyle = '#6a3d00'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 18, y + 14); c.lineTo(x - 20, y - 6); c.lineTo(x - 9, y + 3); c.lineTo(x, y - 12); c.lineTo(x + 9, y + 3); c.lineTo(x + 20, y - 6); c.lineTo(x + 18, y + 14); c.closePath(); c.fill(); c.stroke(); }
  if (sc.arrows) { c.strokeStyle = '#3a2a14'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { const p = (t * 1.1 + k * .17) % 1, ang = k * 1.05 + .6, x = B[0].x + Math.cos(ang) * p * W * .4, y = B[0].y - 24 + Math.sin(ang) * p * W * .2 - Math.sin(p * Math.PI) * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * 10, y + Math.sin(ang) * 4); c.stroke(); } }
  const ship = (pair, off) => { const [fa, ta] = pair, p = (Math.sin(t * .6 + off) + 1) / 2, x = B[fa].x + (B[ta].x - B[fa].x) * p, y = B[fa].y + (B[ta].y - B[fa].y) * p + 26 + Math.sin(t * 4 + off) * 3, dir = Math.cos(t * .6 + off) >= 0 ? 1 : -1; c.save(); c.translate(x, y); c.scale(dir * S * .9, S * .9); c.fillStyle = '#00000033'; c.beginPath(); c.ellipse(0, 9, 26, 5, 0, 0, 7); c.fill(); c.fillStyle = '#6a3d18'; c.strokeStyle = '#2a1608'; c.lineWidth = 2; c.beginPath(); c.moveTo(-22, -4); c.lineTo(24, -4); c.lineTo(16, 8); c.lineTo(-16, 8); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#3a2a14'; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -34); c.stroke(); c.fillStyle = '#f4f0e4'; c.beginPath(); c.moveTo(2, -32); c.lineTo(20, -8); c.lineTo(2, -8); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#2f6fdb'; c.fillRect(-1, -38, 9, 5); c.restore(); };
  if (sc.ship) { ship(sc.ship, 0); ship(sc.ship2 || sc.ship, 2.2); }
  if (sc.bg === 'night') { c.fillStyle = '#05051a55'; c.fillRect(0, 0, W, H); for (let k = 0; k < 14; k++) { const x = (k * 97 + Math.sin(t + k) * 20) % W, y = (k * 53 + Math.cos(t * .8 + k) * 18) % H; c.fillStyle = `rgba(255,240,150,${.4 + .4 * Math.sin(t * 3 + k)})`; c.beginPath(); c.arc(x, y, 1.8 * S, 0, 7); c.fill(); } if (Math.sin(t * 1.7) > .985 || (t % 5) < .12) { c.fillStyle = '#ffffff55'; c.fillRect(0, 0, W, H); } }
  if (sc.bg === 'dusk') { const g3 = c.createRadialGradient(W * .8, H * .1, 5, W * .8, H * .1, W * .7); g3.addColorStop(0, '#ffd27a55'); g3.addColorStop(1, '#0000'); c.fillStyle = g3; c.fillRect(0, 0, W, H); }
  // etiqueta de modo (como un fragmento de la interfaz real)
  const TX = 'Georgia,serif';
  if (sc.hud === 'wave') { const w = 1 + Math.floor(t / 6) % 9, left = 6 - (t % 6); pvChip(c, W / 2, 20 * S, `Oleada ${w} · próxima en ${Math.ceil(left)} s`, S, '#d4392a'); }
  else if (sc.hud === 'throne') { const p = (t * .12) % 1; pvChip(c, W / 2, 20 * S, `Trono ${Math.round(p * 100)} / 100 s`, S, '#ffd23a'); c.fillStyle = '#120a03'; c.fillRect(W * .25, 34 * S, W * .5, 5 * S); c.fillStyle = '#ffd23a'; c.fillRect(W * .25, 34 * S, W * .5 * p, 5 * S); }
  else if (sc.hud === 'reserve') { pvChip(c, W / 2, 20 * S, `Reserva: ${Math.max(0, 150 - Math.floor(t * 6) % 150)} soldados`, S, '#e8a24a'); }
  else if (sc.hud) pvChip(c, W / 2, 20 * S, sc.hud, S, '#e2c06a');
}
function modesScreen() {
  const s = loadSave(), sb = s.survBest, key = dateKey(new Date()), cdone = Object.values(s.cStars || {}).filter((x) => x > 0).length, rb = s.rogueBest;
  const info = { campaign: `${cdone}/${MISSIONS.length} niveles`, rogue: rb ? `Mejor run: ${rb.won ? '¡completada!' : `batalla ${rb.battle}/${ROGUE_LEN}`}` : 'Sin runs aún', survival: sb ? `Récord: oleada ${sb.wave}` : 'Sin récord aún', koth: 'Trono: 100 s', conquest: (() => { const q = cqLoad(); return q ? `En curso: turno ${q.turn} · ${q.owners.filter((o) => o === 1).length}/${CQ_REGIONS.length}` : '12 regiones'; })(), mundial: '40 edificios · islas', skirmish: 'Clásicas · Imperio · Reserva', duel: 'Multitáctil · sin IA', decap: 'Castillo-rey 👑', teams: '2v2 · 3v3', puzzle: (() => { const s = loadSave().puz || {}; return Object.values(s).reduce((a, b) => a + b, 0) + '/' + PUZZLES.length * 3 + ' ★'; })(), editor: (() => { const n = savedMaps().length; return n ? n + (n === 1 ? ' mapa guardado' : ' mapas guardados') : 'Sin mapas aún'; })(), timeattack: (() => { const t = loadSave().taBest || {}; return Object.keys(t).length ? 'Récord: ' + Math.max(...Object.values(t)) : 'Sin récord aún'; })() , siege: (() => { const b = loadSave().siegeBest; return b ? (b.won ? 'Completado 10/10' : 'Mejor: oleada ' + b.wave) : '10 oleadas'; })(), weekly: (() => { const r = weekRule(), w = loadSave().weekly; return r.name + (w && w.week === weekNo() && w.done ? ' ✓' : ''); })(), silk: 'Meta: 1200 de oro', code: 'Comparte un código' };
  const CAT = { campaign: 'solo', rogue: 'solo', survival: 'solo', puzzle: 'solo', timeattack: 'solo', siege: 'solo', silk: 'solo', weekly: 'event', code: 'event', conquest: 'strat', mundial: 'strat', koth: 'strat', decap: 'strat', duel: 'multi', teams: 'multi', skirmish: 'multi', editor: 'multi' };
  const ORDER = ['campaign', 'rogue', 'survival', 'siege', 'puzzle', 'timeattack', 'silk', 'weekly', 'conquest', 'mundial', 'koth', 'decap', 'skirmish', 'teams', 'duel', 'code', 'editor'];
  const list = ORDER.map((id) => MODES.find((m) => m.id === id)).filter(Boolean).concat(MODES.filter((m) => !ORDER.includes(m.id)));
  const art = { campaign: ['castle', 3], rogue: ['castle', 4], skirmish: ['castle', 3], duel: ['castle', 3], decap: ['castle', 4], teams: ['castle', 3], editor: ['village', 2], puzzle: ['armory', 2], timeattack: ['castle', 2], survival: ['tower', 1], koth: ['castle', 4], conquest: ['castle', 2], mundial: ['port', 4], siege: ['tower', 4], weekly: ['castle', 5], silk: ['mine', 3], code: ['stable', 3] };
  const nuevo = { siege: 1, weekly: 1, silk: 1, code: 1 }, st = lbStats(), CATN = { solo: 'Un jugador', event: 'Eventos y retos', strat: 'Estrategia', multi: 'Con amigos y creación' };
  screen(`<div class="lobby lbModes mz mzg">${lbTopHtml('modes', st.sv, st.rank, st.lvl)}
    <div class="lbBody"><div class="gBanner big"><i></i><h3>Modos de juego</h3><i></i></div>
    <div class="mzGrid">${list.map((m) => `<div class="mzc ${m.ready ? '' : 'soon'}" data-id="${m.id}" data-cat="${CAT[m.id] || 'solo'}" title="${CATN[CAT[m.id] || 'solo']}">${nuevo[m.id] ? '<em class="mzNew">NUEVO</em>' : ''}<canvas width="200" height="200"></canvas><div class="mzt"><b>${m.name}</b><span class="mzTag">${m.tag}</span><small>${m.desc}</small><i class="mzInfo">${m.ready ? info[m.id] : 'En desarrollo'}</i></div></div>`).join('')}</div>
    <div class="mzDet" id="mzDet">Toca un modo para jugar. <span>Los colores del borde agrupan: <b class="c-solo">un jugador</b> · <b class="c-event">eventos</b> · <b class="c-strat">estrategia</b> · <b class="c-multi">amigos y creación</b>.</span></div>
    <button id="back" class="gbtn"><span>Volver</span></button></div></div>`);
  lbWire();
  const grid = scr.querySelector('.mzGrid'), anim = new Set(); let raf = 0, last = 0;
  const loop = (ts) => { if (!grid.isConnected) { cancelAnimationFrame(raf); Sound.theme(null); return; } raf = requestAnimationFrame(loop); if (ts - last < 50) return; last = ts; anim.forEach((cv) => drawPreview(cv, cv.closest('.mzc').dataset.id, ts / 1000)); };
  const det = $('#mzDet'), def = det.innerHTML;
  scr.querySelectorAll('.mzc').forEach((el) => {
    const id = el.dataset.id, cvs = el.querySelector('canvas'), m = MODES.find((x) => x.id === id);
    if (PV[id]) drawPreview(cvs, id, 1.2);
    else if (art[id]) { try { cvs.getContext('2d').drawImage(Art.sprite(art[id][0], 1, art[id][1]), 0, 0, 200, 200); } catch (e) { /* sin sprites */ } } else cvs.remove();
    el.addEventListener('pointerenter', (e) => { det.innerHTML = `<b>${m.name}</b> — ${m.goal} <span>${m.meta.join(' · ')}</span>`; if (e.pointerType === 'mouse' && PV[id]) { anim.add(cvs); Sound.theme(id); } });
    el.addEventListener('pointerleave', () => { det.innerHTML = def; if (PV[id]) { anim.delete(cvs); drawPreview(cvs, id, 1.2); Sound.theme(null); } });
  });
  raf = requestAnimationFrame(loop);
  scr.querySelectorAll('.mzc:not(.soon)').forEach((el) => el.onclick = () => ({ campaign: campaignScreen, rogue: rogueScreen, skirmish: skirmishScreen, duel: duelScreen, puzzle: puzzleScreen, editor: editorScreen, teams: teamsScreen, decap: decapScreen, timeattack: taScreen, survival: survivalScreen, koth: kothScreen, conquest: conquestScreen, mundial: worldScreen, siege: siegeScreen, weekly: weeklyScreen, silk: silkScreen, code: codeScreen })[el.dataset.id]());
  $('#back').onclick = menuScreen;
}
// ── Misiones diarias: 3 objetivos que se renuevan cada día y dan oro ──
const DAILY_POOL = [
  { id: 'win', stat: 'wins', n: [1, 2, 3], name: (n) => `Gana ${n} partida${n > 1 ? 's' : ''}`, gold: 40, icon: 'trophy' },
  { id: 'cap', stat: 'cap', n: [6, 10, 15], name: (n) => `Captura ${n} edificios`, gold: 35, icon: 'castle' },
  { id: 'kill', stat: 'killed', n: [40, 80, 150], name: (n) => `Derrota ${n} soldados`, gold: 35, icon: 'sword' },
  { id: 'spell', stat: 'spells', n: [1, 2], name: (n) => `Lanza ${n} hechizo${n > 1 ? 's' : ''}`, gold: 30, icon: 'bolt' },
  { id: 'games', stat: 'games', n: [2, 3, 4], name: (n) => `Juega ${n} partidas`, gold: 25, icon: 'play' },
];
function dailyMissions(save) { // devuelve las misiones de hoy; crea la línea base de progreso si es un día nuevo
  const key = dateKey(new Date()), S = save.stat || {};
  if (!save.dm || save.dm.key !== key) {
    const R = rng([...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 5)), pool = DAILY_POOL.slice(), pick = [];
    while (pick.length < 3) { const m = pool.splice(Math.floor(R() * pool.length), 1)[0], n = m.n[Math.min(m.n.length - 1, Math.floor(R() * m.n.length))]; pick.push({ id: m.id, n }); }
    save.dm = { key, base: { wins: S.wins || 0, cap: S.cap || 0, killed: S.killed || 0, spells: S.spells || 0, games: S.games || 0 }, pick, claimed: [] };
    writeSave(save);
  }
  return save.dm.pick.map((p, i) => { const def = DAILY_POOL.find((d) => d.id === p.id), prog = Math.max(0, Math.round((S[def.stat] || 0) - save.dm.base[def.stat])); return { i, def, n: p.n, prog: Math.min(prog, p.n), done: prog >= p.n, claimed: save.dm.claimed.includes(i) }; });
}
const dmReady = () => dailyMissions(loadSave()).filter((m) => m.done && !m.claimed).length;
function profileScreen() {
  const st = lbStats(), s = st.sv, S = s.stat || {}, done = Object.values(s.cStars || {}).filter((x) => x > 0).length;
  screen(LP('', `<div class="gscr wide"><div class="gBanner"><i></i><h3>PERFIL</h3><i></i></div>
    <div class="hero"><canvas width="220" height="220"></canvas></div>
    <div class="gChip"><b>${st.rank}</b></div><p class="rsSub">Nivel ${st.lvl} · ★ ${st.stars} estrellas</p>
    <div class="rsTiles">${[['trophy', `${(s.tro || []).length}/${TROPHIES.length}`, 'Trofeos'], ['sword', S.wins || 0, 'Victorias'], ['castle', S.cap || 0, 'Edificios capturados'], ['star', `${done}/${MISSIONS.length}`, 'Misiones completadas']].map(([ic, v, l]) => `<div class="rsTile">${ico(ic)}<b>${v}</b><small>${l}</small></div>`).join('')}</div>
    <div class="gBanner small"><i></i><h3>MISIONES DE HOY</h3><i></i></div>
    <div class="dmList">${dailyMissions(s).map((m) => `<div class="dm${m.claimed ? ' got' : ''}"><span class="hi">${ico(m.def.icon)}</span><div><b>${m.def.name(m.n)}</b><div class="dmBar"><i style="width:${m.prog / m.n * 100}%"></i></div><small>${m.prog} / ${m.n}</small></div><button class="buy" data-i="${m.i}" ${m.done && !m.claimed ? '' : 'disabled'}>${m.claimed ? ico('check') : `<i class="coin"></i>${m.def.gold}`}</button></div>`).join('')}</div>
    <button class="gbtn main" id="back">${ico('back')}<span>Volver</span></button></div>`));
  lbWire();
  scr.querySelectorAll('.dm .buy').forEach((b) => b.onclick = () => { const sv = loadSave(), m = dailyMissions(sv)[+b.dataset.i]; if (!m.done || m.claimed) return; sv.gold += m.def.gold; sv.dm.claimed.push(m.i); writeSave(sv); Sound.coin(); profileScreen(); });
  try { scr.querySelector('.hero canvas').getContext('2d').drawImage(Art.sprite('castle', 1, Math.min(5, 1 + Math.floor(st.stars / 18))), 0, 0, 220, 220); } catch (e) { /* sin sprites */ }
  $('#back').onclick = menuScreen;
}
// ── Expedición (rogue-lite): 8 batallas seguidas, una reliquia tras cada victoria; si caes, la run termina ──
const ROGUE_LEN = 8, ROGUE_KEY = 'battlelands.rogue';
const RELICS = [
  { id: 'estandarte', name: 'Estandarte de guerra', icon: 'sword', desc: '+15% fuerza de tus tropas', fx: (f) => { f.str *= 1.15; } },
  { id: 'botas', name: 'Botas aladas', icon: 'speed', desc: '+20% velocidad de tropas', fx: (f) => { f.speed *= 1.2; } },
  { id: 'cuerno', name: 'Cuerno de abundancia', icon: 'up', desc: '+15% producción de soldados', fx: (f) => { f.bonus.prod += 0.15; } },
  { id: 'escudo', name: 'Escudo ancestral', icon: 'castle', desc: '+15% defensa de tus edificios', fx: (f) => { f.bonus.def += 0.15; } },
  { id: 'guardia', name: 'Guardia real', icon: 'trophy', desc: '+10 soldados en tu fortaleza al empezar', fx: (f) => { f.bonus.troops += 10; } },
  { id: 'cofre', name: 'Cofre del tesoro', icon: 'shop', desc: '+60 de oro en cada batalla', fx: (f) => { f.bonus.gold += 60; } },
  { id: 'grimorio', name: 'Grimorio', icon: 'bolt', desc: 'Hechizos un 30% más baratos', fx: (f) => { f.spell *= 0.7; } },
  { id: 'reclutas', name: 'Reclutas veteranos', icon: 'skull', desc: '+40% de soldados iniciales', fx: (f) => { f.start *= 1.4; } },
  { id: 'martillo', name: 'Martillo del herrero', icon: 'star', desc: '+25% fuerza, −10% velocidad', fx: (f) => { f.str *= 1.25; f.speed *= 0.9; } },
];
function relicFx(ids) { const f = { speed: 1, str: 1, spell: 1, start: 1, bonus: { gold: 0, prod: 0, def: 0, troops: 0 } }; ids.forEach((id) => { const r = RELICS.find((x) => x.id === id); if (r) r.fx(f); }); return f; }
const rogueLoad = () => { try { return JSON.parse(localStorage.getItem(ROGUE_KEY)); } catch (e) { return null; } };
const rogueSave = (r) => { try { r ? localStorage.setItem(ROGUE_KEY, JSON.stringify(r)) : localStorage.removeItem(ROGUE_KEY); } catch (e) { /* ignorar */ } };
function rogueCfg(r) { // configuración de la batalla actual de la run
  const b = r.battle, boss = b === 4 || b === ROGUE_LEN, en = 1 + Math.floor((b - 1) / 3) + (boss ? 1 : 0);
  return { mode: 'rogue', label: `Expedición · batalla ${b}/${ROGUE_LEN}${boss ? ' (jefe)' : ''}`, n: Math.max(9 + b + (boss ? 2 : 0), 2 * en + 8), enemies: en, diff: b <= 3 ? 0 : b <= 6 ? 1 : 2, neutral: 0.9, seed: r.seed + b * 37, par: 400, relics: r.relics, battle: b, gold: 0 };
}
function rogueRelicRow(ids) { return ids.length ? `<div class="rgRelics">${ids.map((id) => { const r = RELICS.find((x) => x.id === id); return `<span class="rgR" title="${r.name}: ${r.desc}">${ico(r.icon)}</span>`; }).join('')}</div>` : '<p class="sub">Aún no tienes reliquias.</p>'; }
function rogueScreen() {
  const r = rogueLoad(), rb = loadSave().rogueBest;
  screen(`<div class="gscr"><div class="gBanner"><i></i><h3>Expedición</h3><i></i></div>
    <div class="hero"><canvas width="200" height="200"></canvas></div>
    <p class="rsSub">Ocho batallas seguidas. Tras cada victoria eliges una reliquia. Si caes, la expedición termina.</p>
    <div class="rsTiles"><div class="rsTile">${ico('sword')}<b>${r ? r.battle : 1}/${ROGUE_LEN}</b><small>Batalla</small></div><div class="rsTile">${ico('star')}<b>${r ? r.relics.length : 0}</b><small>Reliquias</small></div><div class="rsTile">${ico('trophy')}<b>${rb ? (rb.won ? '8/8' : `${rb.battle}/${ROGUE_LEN}`) : '—'}</b><small>Mejor run</small></div></div>
    ${r ? rogueRelicRow(r.relics) : ''}
    <button class="gbtn main" id="go">${ico('play')}<span>${r ? 'Continuar expedición' : 'Empezar expedición'}</span></button>${r ? `<button class="gbtn" id="new">${ico('restart')}<span>Nueva expedición</span></button>` : ''}<button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div>`);
  try { scr.querySelector('.hero canvas').getContext('2d').drawImage(Art.sprite('castle', 1, 4), 0, 0, 200, 200); } catch (e) { /* sin sprites */ }
  const start = (run) => { rogueSave(run); hideScreen(); newGame(rogueCfg(run)); };
  $('#go').onclick = () => start(r || { battle: 1, relics: [], seed: 1 + Math.floor(Math.random() * 90000) });
  if (r) $('#new').onclick = () => gconfirm('Abandonarás la expedición actual.', () => start({ battle: 1, relics: [], seed: 1 + Math.floor(Math.random() * 90000) }), rogueScreen);
  $('#back').onclick = modesScreen;
}
function rogueEnd(win) {
  const r = rogueLoad() || { battle: G.cfg.battle || 1, relics: [], seed: 1 }, S = stats(), s = loadSave();
  const best = s.rogueBest || { battle: 0 };
  if (win) Sound.victory(); else Sound.defeat();
  endGate(win, () => {
    if (!win) { // fin de la run
      rogueSave(null);
      const gain = r.battle * 12; s.gold += gain; if (r.battle > best.battle || (r.battle === best.battle && !best.won)) s.rogueBest = { battle: r.battle, won: false }; writeSave(s);
      screen(resultHtml({ win: false, title: 'La expedición termina', sub: `Caíste en la batalla ${r.battle} de ${ROGUE_LEN}.`, chips: [`<i class="coin"></i>+${gain}`, `${r.relics.length} reliquias`], tiles: [['sword', Math.round(S.killed), 'Enemigos abatidos'], ['skull', Math.round(S.lost), 'Soldados perdidos'], ['castle', S.cap, 'Edificios capturados'], ['clock', fmtTime(G.time), 'Tiempo']], btns: [{ id: 'again', t: 'Nueva expedición', ic: 'restart', cls: 'main' }, { id: 'menu', t: 'Menú', ic: 'door' }] }), true);
      $('#again').onclick = () => { hideScreen(); const run = { battle: 1, relics: [], seed: 1 + Math.floor(Math.random() * 90000) }; rogueSave(run); newGame(rogueCfg(run)); }; $('#menu').onclick = menuScreen; return;
    }
    if (r.battle >= ROGUE_LEN) { // run completada
      rogueSave(null); const gain = 200; s.gold += gain; s.rogueBest = { battle: ROGUE_LEN, won: true }; writeSave(s);
      screen(resultHtml({ win: true, stars: 3, title: '¡Expedición completada!', sub: `Superaste las ${ROGUE_LEN} batallas con ${r.relics.length} reliquias.`, chips: [`<i class="coin"></i>+${gain}`], tiles: [['sword', Math.round(S.killed), 'Enemigos (última)'], ['star', r.relics.length, 'Reliquias'], ['castle', S.cap, 'Edificios capturados'], ['clock', fmtTime(G.time), 'Tiempo']], btns: [{ id: 'again', t: 'Nueva expedición', ic: 'restart', cls: 'main' }, { id: 'menu', t: 'Menú', ic: 'door' }] }), true);
      $('#again').onclick = () => { hideScreen(); const run = { battle: 1, relics: [], seed: 1 + Math.floor(Math.random() * 90000) }; rogueSave(run); newGame(rogueCfg(run)); }; $('#menu').onclick = menuScreen; return;
    }
    // elegir reliquia
    const owned = new Set(r.relics), pool = RELICS.filter((x) => !owned.has(x.id)), R = rng(r.seed + r.battle * 101), opts = [];
    while (opts.length < 3 && pool.length) opts.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
    screen(`<div class="gscr wide"><div class="gBanner"><i></i><h3>Elige una reliquia</h3><i></i></div><p class="rsSub">Batalla ${r.battle} superada · siguiente: ${r.battle + 1}/${ROGUE_LEN}${r.battle + 1 === 4 || r.battle + 1 === ROGUE_LEN ? ' (jefe)' : ''}</p>
      <div class="rgPick">${opts.map((o) => `<button class="rgCard" data-id="${o.id}"><span class="hi">${ico(o.icon)}</span><b>${o.name}</b><small>${o.desc}</small></button>`).join('')}</div>${rogueRelicRow(r.relics)}</div>`, true);
    scr.querySelectorAll('.rgCard').forEach((b) => b.onclick = () => { r.relics.push(b.dataset.id); r.battle++; rogueSave(r); Sound.capture(); hideScreen(); newGame(rogueCfg(r)); });
  });
}
function survivalScreen() {
  const sb = loadSave().survBest;
  screen(`<div class="gscr"><div class="gBanner"><i></i><h3>Supervivencia</h3><i></i></div>
    <div class="hero"><canvas width="200" height="200"></canvas></div>
    <p class="rsSub">Una horda ataca tu reino en oleadas. Cada una trae un tipo de enemigo distinto, y cada 5 llega un <b>jefe</b>. Tras un jefe recibes refuerzos extra y tus hechizos quedan listos.</p>
    <div class="rsTiles"><div class="rsTile">${ico('trophy')}<b>${sb ? sb.wave : '—'}</b><small>Récord de oleada</small></div><div class="rsTile">${ico('clock')}<b>${sb ? fmtTime(sb.time) : '—'}</b><small>Tiempo del récord</small></div><div class="rsTile"><i class="coin"></i><b>+6</b><small>Oro por oleada</small></div></div>
    <p class="sub">Para ganar, conquista todos los edificios y derrota a la horda. Si caes, se guarda tu mejor oleada.</p>
    <button class="gbtn main" id="go">${ico('play')}<span>¡Resistir!</span></button><button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div>`);
  try { scr.querySelector('.hero canvas').getContext('2d').drawImage(Art.sprite('tower', 1, 4), 0, 0, 200, 200); } catch (e) { /* sin sprites */ }
  $('#go').onclick = () => { hideScreen(); newGame({ mode: 'survival', label: 'Supervivencia', n: 14, enemies: 1, diff: 1, neutral: 0.9, gold: 60, seed: 1 + Math.floor(Math.random() * 99999), par: 1 }); };
  $('#back').onclick = modesScreen;
}
function kothScreen() {
  screen(`<h2>👑 Rey de la Colina</h2><p>El <b>trono</b> está en el centro del mapa. Quien lo mantenga el tiempo indicado gana. ¡Todos lo querrán!</p>
    <div class="row"><label>Rivales<select id="kEn"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
    <label>Dificultad<select id="kDf"><option value="0">Teniente</option><option value="1" selected>Coronel</option><option value="2">General</option></select></label>
    <label>Tiempo en el trono<select id="kGl"><option value="60">60 s</option><option value="100" selected>100 s</option><option value="150">150 s</option></select></label></div>
    <button class="big" id="go">¡A por el trono!</button><button id="back">Volver</button>`);
  $('#go').onclick = () => { hideScreen(); newGame({ mode: 'koth', label: 'Rey de la Colina', n: Math.max(15, 2 * +$('#kEn').value + 8), enemies: +$('#kEn').value, diff: +$('#kDf').value, neutral: 1, seed: 1 + Math.floor(Math.random() * 99999), par: 420, goal: +$('#kGl').value }); };
  $('#back').onclick = modesScreen;
}
function helpScreen() {
  if (!inGameUI()) return helpPage();
  const LB = false, W = (x) => LB ? LP('help', `<div class="gscr wide"><div class="gBanner"><i></i><h3>CÓMO JUGAR</h3><i></i></div>${x}</div>`) : `<h2>Cómo jugar</h2>${x}`;
  screen(W(`<div class="helpcol">
    <p><b>Objetivo:</b> conquista todos los edificios enemigos. Ganas más estrellas cuanto más rápido lo logres.</p>
    <p><b>Enviar tropas:</b> toca uno de tus edificios y luego el objetivo: sale la <b>mitad</b> de sus soldados (o el % elegido). También puedes arrastrar. Si superan a la guarnición, el edificio es tuyo.</p>
    <p><b>Atacar con varios a la vez:</b> mantén pulsado uno de tus edificios y, sin soltar, pasa el ratón sobre los demás edificios tuyos que quieras sumar; suelta sobre el objetivo y todos atacan juntos.</p>
    <p><b>Reforzar:</b> selecciona uno o varios edificios tuyos y haz <b>doble clic</b> sobre otro edificio tuyo para pasarle tropas (así mejoras más rápido, y las torres, que no generan soldados, también). La <b>flecha roja</b> sobre un edificio lo mejora al pulsarla.</p>
    <p><b>Edificios:</b> 🏰 <b>Fortaleza</b> (defiende mejor) · 🏠 <b>Casas</b> (generan soldados) · 🗼 <b>Torre</b> (no genera; dispara a los enemigos que pasan por su círculo) · 🐎 <b>Establo</b> (tropas al doble de velocidad) · ⚔ <b>Armería</b> (tropas con doble fuerza).</p>
    <p><b>Mejorar</b> cuesta la <b>mitad de las tropas</b> del edificio y sube su capacidad y producción. Lo que excede la capacidad se pierde.</p>
    <p><b>Oro:</b> se gana al ganar niveles (más en dificultades altas). Úsalo en la <b>Tienda</b> (velocidad y fuerza de tropas) y en <b>hechizos</b> durante la partida: 👁 Ojo maligno (Q), ☄️ Meteorito (W), ⚡ Frenesí (E).</p>
    <p><b>Con el dedo (iPad / móvil):</b> toca para seleccionar y vuelve a tocar el destino; arrastra desde un edificio tuyo para atacar; <b>doble toque</b> para reforzar; usa los botones <b>✔ Todos</b>, <b>⬆ Mejorar</b> y <b>✖</b> de abajo; en mapas grandes arrastra el terreno para moverte y <b>pellizca</b> para el zoom.</p>
    <p><b>Atajos:</b> Espacio pausa · 1-4 % de envío · A seleccionar todo · U mejorar · F velocidad · Esc cancelar.</p></div>
    <button class="big" id="back">Volver</button>`));
  if (LB) { lbWire(); $('#mHelp').onclick = helpScreen; }
  $('#back').onclick = menuScreen;
}
const HELP = {
  Básico: [
    ['sword', 'Objetivo', 'Conquista todos los edificios enemigos. Cuanto más rápido ganes, más <b>estrellas</b> obtienes.'],
    ['play', 'Enviar tropas', 'Toca uno de tus edificios y luego el objetivo: sale la <b>mitad</b> de sus soldados (o el % elegido). Si superan a la guarnición, el edificio es tuyo.'],
    ['castle', 'Ataque en grupo', 'Mantén pulsado un edificio tuyo y pasa sobre los demás que quieras sumar; suelta sobre el objetivo y <b>todos atacan juntos</b>.'],
    ['next', 'Reforzar', '<b>Doble clic</b> (o doble toque) sobre otro edificio tuyo para pasarle tropas. Así mejoras más rápido, y las torres también.'],
    ['up', 'Mejorar', 'Pulsa la <b>flecha roja</b> de un edificio. Cuesta la <b>mitad de sus tropas</b> y sube capacidad y producción. Lo que excede la capacidad se pierde.'],
  ],
  Edificios: [['castle', 'Fortaleza', 'Defiende mejor que el resto.', 'castle'], ['village', 'Casas', 'Generan soldados con el tiempo.', 'village'], ['tower', 'Torre', 'No genera tropas; dispara a los enemigos que pasan por su círculo.', 'tower'], ['stable', 'Establo', 'Tus tropas viajan al doble de velocidad.', 'stable'], ['armory', 'Armería', 'Tus tropas luchan con doble fuerza.', 'armory'], ['archers', 'Arqueros', 'Disparan a distancia a quien se acerque.', 'archers'], ['hospital', 'Hospital', 'Cura y recupera soldados.', 'hospital'], ['port', 'Puerto', 'Envía barcos a otras islas.', 'port']],
  Hechizos: [
    ['eye', 'Ojo maligno (Q)', 'Revela y marca a los enemigos. Cuesta oro al lanzarlo en partida.'],
    ['meteor', 'Meteorito (W)', 'Cae sobre una zona y destruye las tropas que haya.'],
    ['bolt', 'Frenesí (E)', 'Tus tropas se mueven y luchan mucho más rápido un rato.'],
    ['shop', 'Oro y Tienda', 'Ganas oro al superar niveles (más en dificultades altas). Gástalo en la <b>Tienda</b>: velocidad y fuerza de tropas.'],
  ],
  Control: [
    ['eye', 'Con el dedo', 'Toca para seleccionar y vuelve a tocar el destino. Arrastra desde un edificio tuyo para atacar. <b>Doble toque</b> para reforzar.'],
    ['check', 'Botones de abajo', '<b>Todos</b> selecciona todo, <b>Mejorar</b> sube de nivel y <b>✖</b> cancela. El dial elige el % de tropas a enviar.'],
    ['full', 'Mapas grandes', 'Arrastra el terreno para moverte y <b>pellizca</b> para hacer zoom.'],
    ['gear', 'Atajos de teclado', '<b>Espacio</b> pausa · <b>1-4</b> % de envío · <b>A</b> seleccionar todo · <b>U</b> mejorar · <b>F</b> velocidad · <b>Esc</b> cancelar.'],
  ],
};
function helpPage(tab = 'Básico') {
  const rows = tab === 'Edificios'
    ? `<div class="hlpGrid b">${HELP[tab].map(([, n, d, t]) => `<div class="hlpCard bld"><canvas width="120" height="120" data-t="${t}"></canvas><b>${n}</b><small>${d}</small></div>`).join('')}</div>`
    : `<div class="hlpGrid">${HELP[tab].map(([ic, n, d]) => `<div class="hlpCard"><span class="hi">${ico(ic)}</span><div><b>${n}</b><small>${d}</small></div></div>`).join('')}</div>`;
  screen(LP('help', `<div class="gscr wide"><div class="gBanner"><i></i><h3>CÓMO JUGAR</h3><i></i></div>
    <div class="tabs">${Object.keys(HELP).map((k) => `<button class="tab${k === tab ? ' on' : ''}" data-t="${k}">${k}</button>`).join('')}</div>${rows}
    <button class="gbtn main" id="back">${ico('back')}<span>Volver</span></button></div>`));
  lbWire(); $('#mHelp').onclick = () => helpPage();
  scr.querySelectorAll('.tabs .tab').forEach((b) => b.onclick = () => helpPage(b.dataset.t));
  scr.querySelectorAll('canvas[data-t]').forEach((cv) => { try { cv.getContext('2d').drawImage(Art.sprite(cv.dataset.t, 1, 3), 0, 0, 120, 120); } catch (e) { /* sin sprites */ } });
  $('#back').onclick = menuScreen;
}
const SHOP = [ // mejoras permanentes: se compran con oro y se aplican en todas las partidas (excepto duelo local, puzles y tutorial las de producción/defensa/guardia)
  { key: 'speedLv', icon: 'speed', name: 'Velocidad de tropas', desc: '+12% de velocidad por nivel', costs: [120, 260, 520, 950, 1700] },
  { key: 'strLv',   icon: 'sword', name: 'Fuerza de tropas',    desc: '+10% de fuerza por nivel',   costs: [150, 320, 640, 1100, 1900] },
  { key: 'prodLv',  icon: 'up',    name: 'Reclutamiento',       desc: '+5% de producción de soldados por nivel', costs: [200, 420, 800, 1400, 2300] },
  { key: 'defLv',   icon: 'castle', name: 'Murallas de piedra', desc: '+5% de defensa de tus edificios por nivel', costs: [250, 520, 950, 1600] },
  { key: 'guardLv', icon: 'trophy', name: 'Guardia de honor',   desc: '+3 soldados en tu fortaleza al empezar, por nivel', costs: [180, 380, 700, 1200] },
  { key: 'spellLv', icon: 'bolt',  name: 'Maestro de hechizos', desc: '-8% al costo de los hechizos por nivel', costs: [200, 420, 800, 1400] },
];
const PROVS = [ // consumibles: se compran en lotes de 5 batallas (máx. 15) y se gastan al empezar cada partida
  { key: 'drums',    icon: 'speed', name: 'Tambores de guerra', short: 'tambores', desc: '+20% de velocidad de tropas', cost: 120 },
  { key: 'arcane',   icon: 'bolt',  name: 'Pergaminos arcanos', short: 'pergaminos', desc: '-30% al costo de los hechizos', cost: 150 },
  { key: 'recruits', icon: 'up',    name: 'Reclutas de refresco', short: 'reclutas', desc: '+15% de producción de soldados', cost: 140 },
];
const SKINS = [ // estandartes: solo cambian el color de tu reino
  { id: 'azul',   name: 'Azul real', color: '#3b7dd8', cost: 0 },
  { id: 'dorado', name: 'Dorado', color: '#e0b020', cost: 400 },
  { id: 'onix',   name: 'Ónix', color: '#4a4a5a', cost: 400 },
  { id: 'marfil', name: 'Marfil', color: '#e6e0cc', cost: 400 },
  { id: 'evento', name: 'Evento', color: '#b04bd8', cost: 0, wins: 3 }, // se desbloquea ganando 3 eventos semanales
];
function shopScreen(back, tab = 'Mejoras') {
  const s = loadSave(), LB = back === menuScreen, tabs = ['Mejoras', 'Provisiones', 'Estandartes'];
  const upg = (it) => { const lv = s[it.key] || 0, max = lv >= it.costs.length;
    return `<div class="shopitem"><span class="si">${ico(it.icon)}</span><div class="sbody"><b>${it.name}</b><small>${it.desc}</small><div class="pips">${it.costs.map((_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</div></div>
      <button class="buy" data-k="${it.key}" ${max || s.gold < it.costs[lv] ? 'disabled' : ''}>${max ? 'MÁX.' : `<i class="coin"></i>${it.costs[lv]}`}</button></div>`; };
  const prv = (p) => { const n = (s.prov || {})[p.key] || 0;
    return `<div class="shopitem"><span class="si">${ico(p.icon)}</span><div class="sbody"><b>${p.name}</b><small>${p.desc}</small><small>Quedan: <b>${n}</b> batalla${n === 1 ? '' : 's'}</small></div>
      <button class="buy" data-p="${p.key}" ${n >= 15 || s.gold < p.cost ? 'disabled' : ''}>${n >= 15 ? 'LLENO' : `+5 <i class="coin"></i>${p.cost}`}</button></div>`; };
  const skn = (k) => { const own = (!k.cost && !k.wins) || (s.skins || []).includes(k.id), cur = (s.skin || 'azul') === k.id;
    return `<div class="shopitem"><span class="si"><i style="display:block;width:36px;height:36px;border-radius:50%;border:3px solid #120a03;background:radial-gradient(circle at 35% 30%,#fff9,${k.color} 60%)"></i></span><div class="sbody"><b>${k.name}</b><small>${own ? (cur ? 'En uso' : 'Desbloqueado') : k.wins ? `Gana ${k.wins} eventos semanales para desbloquearlo` : 'Color de tu reino en las partidas'}</small></div>
      <button class="buy" data-s="${k.id}" ${cur || (!own && (k.wins || s.gold < k.cost)) ? 'disabled' : ''}>${cur ? 'EN USO' : own ? 'USAR' : k.wins ? 'BLOQUEADO' : `<i class="coin"></i>${k.cost}`}</button></div>`; };
  const body = tab === 'Provisiones' ? PROVS.map(prv).join('') : tab === 'Estandartes' ? SKINS.map(skn).join('') : SHOP.map(upg).join('');
  const sub = tab === 'Provisiones' ? 'Se gastan una por batalla (no en duelo, puzles ni tutorial). Ideales para los niveles difíciles.' : tab === 'Estandartes' ? 'Cambian el color de tu reino; no afectan al juego. No se ven con el modo daltónico activado.' : `Los hechizos (${ico('eye', 'tiny')} ${ico('meteor', 'tiny')} ${ico('bolt', 'tiny')}) se pagan con oro al usarlos durante la partida.`;
  screen((LB ? (x) => LP('shop', x) : (x) => x)(`<div class="gscr"><div class="gBanner"><i></i><h3>TIENDA</h3><i></i></div>
    <div class="gChip"><i class="coin"></i><b>${s.gold}</b></div>
    <div class="tabs">${tabs.map((k) => `<button class="tab${k === tab ? ' on' : ''}" data-t="${k}">${k}</button>`).join('')}</div>
    <div class="shop">${body}</div>
    <p class="sub">${sub}</p>
    <button class="gbtn main" id="back">${ico('back')}<span>Volver</span></button></div>`));
  if (LB) { lbWire(); $('#mShop').onclick = () => shopScreen(menuScreen); }
  scr.querySelectorAll('.tabs .tab').forEach((b) => b.onclick = () => shopScreen(back, b.dataset.t));
  scr.querySelectorAll('.shopitem button').forEach((b) => b.onclick = () => {
    const st = loadSave(); let ok = false;
    if (b.dataset.k) { const it = SHOP.find((x) => x.key === b.dataset.k), lv = st[it.key] || 0; if (lv < it.costs.length && st.gold >= it.costs[lv]) { st.gold -= it.costs[lv]; st[it.key] = lv + 1; ok = true; } }
    else if (b.dataset.p) { const p = PROVS.find((x) => x.key === b.dataset.p); st.prov = Object.assign({}, st.prov); if ((st.prov[p.key] || 0) < 15 && st.gold >= p.cost) { st.gold -= p.cost; st.prov[p.key] = Math.min(15, (st.prov[p.key] || 0) + 5); ok = true; } }
    else if (b.dataset.s) { const k = SKINS.find((x) => x.id === b.dataset.s), own = (!k.cost && !k.wins) || (st.skins || []).includes(k.id); if (own) { st.skin = k.id; ok = true; } else if (!k.wins && st.gold >= k.cost) { st.gold -= k.cost; st.skins = (st.skins || []).concat(k.id); st.skin = k.id; ok = true; } }
    if (ok) { writeSave(st); Sound.coin(); applyOpts(); shopScreen(back, tab); }
  });
  $('#back').onclick = back;
}
const rewardOf = (i, d) => Math.round((20 + 4 * i) * DIFFS[d].reward);
// ── Mapa de campaña: pergamino con ruta serpenteante, nodos "?" / estrella / candado y panel con récords ──
function campLayout(w) { // posiciones de los 9 nodos (en serpiente) con pequeña variación determinista por mundo
  const R = rng(900 + w * 31), pts = [];
  for (let i = 0; i < 9; i++) {
    const r = Math.floor(i / 3), c = i % 3, x = r % 2 ? 600 - c * 250 : 100 + c * 250, y = [440, 270, 110][r];
    pts.push({ x: x + (R() - 0.5) * 50, y: y + (R() - 0.5) * 40 });
  }
  return pts;
}
function campDecor(w, pts) { // adornos del mapa según la región
  const R = rng(77 + w * 13), out = [];
  for (let k = 0, t = 0; k < 16 && t < 200; t++) {
    const x = 30 + R() * 640, y = 30 + R() * 480; if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < 62)) continue; k++;
    const s = 0.7 + R() * 0.7;
    if (w === 0) out.push(`<g transform="translate(${x},${y}) scale(${s})"><rect x="-2" y="6" width="4" height="9" fill="#6b4423"/><path d="M0-22L-13 8H13Z" fill="#3f7a3a" stroke="#244a22" stroke-width="1.4"/><path d="M0-12L-10 12H10Z" fill="#4f9a48" stroke="#244a22" stroke-width="1.2" transform="translate(0,-2)"/></g>`);
    else if (w === 1) out.push(R() < 0.5 ? `<g transform="translate(${x},${y}) scale(${s})"><rect x="-3" y="-16" width="6" height="30" rx="3" fill="#5f9a3e" stroke="#2f5a1e" stroke-width="1.3"/><rect x="-12" y="-6" width="5" height="12" rx="2.5" fill="#5f9a3e" stroke="#2f5a1e" stroke-width="1.2"/><rect x="7" y="-10" width="5" height="12" rx="2.5" fill="#5f9a3e" stroke="#2f5a1e" stroke-width="1.2"/></g>` : `<path d="M${x - 24 * s} ${y}q${12 * s}-${14 * s} ${24 * s} 0t${24 * s} 0" fill="none" stroke="#b58a45" stroke-width="2.2" stroke-linecap="round"/>`);
    else if (w === 2) out.push(`<g transform="translate(${x},${y}) scale(${s})"><path d="M0-20L-14 10H14Z" fill="#dcecf8" stroke="#6b8db0" stroke-width="1.5"/><path d="M0-20L-5 -4L3 0L-2 10H-14Z" fill="#b8d4ea" opacity=".7"/></g>`);
    else out.push(R() < 0.5 ? `<g transform="translate(${x},${y}) scale(${s})"><path d="M0 14Q-2 0 2-14" stroke="#7a5a2a" stroke-width="3" fill="none"/><path d="M2-14Q-12-22-20-10M2-14Q14-24 22-12M2-14Q-6-26-10-24M2-14Q10-26 14-26" stroke="#3f8a3a" stroke-width="3" fill="none" stroke-linecap="round"/></g>` : `<path d="M${x - 22 * s} ${y}q${5.5 * s}-${6 * s} ${11 * s} 0t${11 * s} 0t${11 * s} 0t${11 * s} 0" fill="none" stroke="#4a8fb8" stroke-width="2.4" stroke-linecap="round"/>`);
  }
  return out.join('');
}
let campWorld = 0, campSel = -1;
function campaignScreen(w, sel) {
  const s = loadSave(), cu = s.cUnlocked;
  if (typeof w !== 'number') w = Math.min(WORLDS.length - 1, Math.floor((cu - 1) / 9));
  campWorld = w;
  const first = w * 9, cur = Math.min(cu - 1, first + 8); // siguiente nivel por jugar de esta región
  let selIdx = typeof sel === 'number' ? sel : (campSel >= first && campSel < first + 9 && campSel < cu ? campSel : Math.max(first, cur));
  campSel = selIdx;
  const pts = campLayout(w);
  let d = ''; pts.forEach((p, i) => { d += i ? `Q${(pts[i - 1].x + p.x) / 2 + (i % 2 ? 40 : -40)} ${(pts[i - 1].y + p.y) / 2} ${p.x} ${p.y}` : `M${p.x} ${p.y}`; });
  const nodes = pts.map((p, j) => {
    const idx = first + j, locked = idx >= cu, done = !!s.cStars[idx], st = s.cStars[idx] || 0, on = idx === selIdx;
    const face = locked ? '' : done ? '★' : '?';
    const fill = locked ? '#9a8e78' : done ? '#e9b830' : '#f4e2b0';
    return `<g class="cnode ${locked ? 'locked' : ''} ${on ? 'sel' : ''} ${!locked && !done && idx === cur ? 'next' : ''}" data-i="${idx}" transform="translate(${p.x},${p.y})">
      ${on ? '<circle r="34" fill="none" stroke="#b3261e" stroke-width="3" stroke-dasharray="6 5"/>' : ''}
      <circle r="25" fill="#00000030" cx="2" cy="4"/><circle class="face" r="25" fill="${fill}" stroke="#5a3a14" stroke-width="3"/>
      ${locked ? '<g transform="translate(-11,-12) scale(.92)" fill="#5a4a30" stroke="#5a4a30">' + IC.lock.replace('fill="#1a0e04"', 'fill="#9a8e78"') + '</g>' : `<text y="9" text-anchor="middle" font-size="26" font-weight="700" fill="#5a3a14">${face}</text>`}
      <text y="-41" text-anchor="middle" font-size="14" font-weight="700" fill="#4a2e0e">${j + 1}</text>
      ${j === 8 ? '<text y="-56" text-anchor="middle" font-size="17">👑</text>' : ''}
      ${done ? `<text y="42" text-anchor="middle" font-size="14" fill="#c98a00" stroke="#5a3a14" stroke-width=".6">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</text>` : ''}</g>`;
  }).join('');
  const m = MISSIONS[selIdx], wd = WORLDS[w];
  let dd = Math.min(2, s.lastDiff || 0);
  const best = (k) => s.cBest && s.cBest[selIdx + '_' + k];
  const side = () => `<div class="cside"><h3>${wd.icon} ${wd.name} ${m.level + 1}</h3><b>${m.name}</b><p>${m.desc}</p>
    <div class="drows">${DIFFS.map((D, k) => `<button class="dsel ${k === dd ? 'on' : ''}" data-d="${k}"><span>${D.name}</span><small><i class="coin"></i>×${D.reward}</small><em>${best(k) ? ico('clock', 'tiny') + ' ' + fmtTime(best(k)) : '—'}</em></button>`).join('')}</div>
    <p class="sub">★★★ en ${fmtTime(m.par)} · Recompensa: <i class="coin"></i>${rewardOf(selIdx, dd)}+</p>
    <button class="gbtn main" id="go">${ico('play')}<span>Jugar</span></button>${storyKey('pre' + w) || selIdx > w * 9 ? '<button class="gbtn" id="stRe"><span>📖 Repasar historia</span></button>' : ''}</div>`;
  screen(`<div class="gBanner"><i></i><h3>CAMPAÑA</h3><i></i></div><div class="tabs">${WORLDS.map((wx, i) => `<button class="tab ${i === w ? 'on' : ''}" data-w="${i}" ${i * 9 >= cu ? 'disabled' : ''}>${i * 9 >= cu ? ico('lock', 'tiny') : wx.icon} ${wx.name}</button>`).join('')}</div>
    <div class="cmap"><svg class="parch" viewBox="0 0 700 520" preserveAspectRatio="xMidYMid meet">
      <defs><radialGradient id="pg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#f5e6b8"/><stop offset=".7" stop-color="#e6cc92"/><stop offset="1" stop-color="#c9a15a"/></radialGradient></defs>
      <rect x="6" y="6" width="688" height="508" rx="18" fill="url(#pg)" stroke="#7a4e1e" stroke-width="6"/>
      ${campDecor(w, pts)}
      <path d="${d}" fill="none" stroke="#7a4e1e" stroke-width="9" stroke-linecap="round" opacity=".25" transform="translate(2,4)"/>
      <path d="${d}" fill="none" stroke="#8a5a26" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12"/>
      ${nodes}</svg>${side()}</div>
    <div class="cBar"><div class="gChip"><i class="coin"></i><b>${s.gold}</b></div><button class="gbtn" id="shop">${ico('shop')}<span>Tienda</span></button><button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div>`);
  scr.querySelectorAll('.tab:not([disabled])').forEach((el) => el.onclick = () => campaignScreen(+el.dataset.w));
  scr.querySelectorAll('.cnode:not(.locked)').forEach((el) => el.onclick = () => { campSel = +el.dataset.i; campaignScreen(w, campSel); });
  scr.querySelectorAll('.dsel').forEach((b) => b.onclick = () => { dd = +b.dataset.d; const sv = loadSave(); sv.lastDiff = dd; writeSave(sv); scr.querySelector('.cside').outerHTML = side(); rebind(); });
  const rebind = () => { scr.querySelectorAll('.dsel').forEach((b) => b.onclick = () => { dd = +b.dataset.d; const sv = loadSave(); sv.lastDiff = dd; writeSave(sv); scr.querySelector('.cside').outerHTML = side(); rebind(); }); $('#go').onclick = () => { const sv = loadSave(); sv.lastDiff = dd; writeSave(sv); startMission(selIdx, dd); }; };
  rebind();
  scr.onclick = (e) => { if (!e.target.closest('#stRe')) return; storyScreen({ key: 'replay', beats: [...STORY.pre[w], ...(selIdx % 9 === 8 || s.cStars[w * 9 + 8] ? STORY.boss[w] : [])] }, () => campaignScreen(w, selIdx)); };
  $('#shop').onclick = () => shopScreen(() => campaignScreen(w, selIdx)); $('#back').onclick = menuScreen;
}
function missionBrief(i) {
  const m = MISSIONS[i], wd = WORLDS[m.world]; let d = loadSave().lastDiff || 0;
  const draw = () => {
    screen(`<h2>${wd.icon} ${wd.name} ${m.level + 1}: ${m.name}</h2><p>${m.desc}</p>
      <div class="row">${DIFFS.map((D, k) => `<button class="dsel ${k === d ? 'on' : ''}" data-d="${k}">${D.name}<small><i class="coin"></i> ×${D.reward}</small></button>`).join('')}</div>
      <p class="sub">Tiempo para ★★★: ${fmtTime(m.par)} · Recompensa: <i class="coin"></i>${rewardOf(i, d)}+</p>
      <button class="big" id="go">¡A la batalla!</button><button id="back">Volver</button>`);
    scr.querySelectorAll('.dsel').forEach((b) => b.onclick = () => { d = +b.dataset.d; draw(); });
    $('#go').onclick = () => { const s = loadSave(); s.lastDiff = d; writeSave(s); startMission(i, d); };
    $('#back').onclick = () => campaignScreen(m.world);
  };
  draw();
}
const IMPERIO_RULES = { autolevel: true, transfer: true, walls: true, mines: true, hospital: true };
function loadingThen(msg, fn) { // el mapa enorme tarda unos segundos en construirse: se avisa antes de bloquear la pestaña
  toast(msg); requestAnimationFrame(() => setTimeout(fn, 60));
}
function worldScreen() {
  screen(`<h2>🌍 Guerra Mundial</h2><p class="sub">Un archipiélago <b>enorme</b>: mueve el mapa (arrastra el terreno, flechas o el minimapa) y acércate o aléjate con la rueda del ratón o los botones ＋ －. Cada reino nace en una isla; para llegar a otras islas hay que conquistar <b>puertos</b> ⚓ y enviar <b>barcos</b> por las rutas marítimas. Incluye minas, arqueros y hospitales.</p><div class="row">
    <label>Enemigos<select id="sEn"><option>1</option><option selected>2</option><option>3</option></select></label>
    <label>Islas<select id="sIs"><option>5</option><option selected>7</option><option>9</option></select></label>
    <label>Dificultad<select id="sDf"><option value="0">Teniente</option><option value="1" selected>Coronel</option><option value="2">General</option></select></label>
    <label>Semilla<input id="sSeed" type="number" value="${Math.floor(Math.random() * 99999)}"></label></div>
    <button class="big" id="go">Jugar</button><button id="back">Volver</button>`);
  $('#go').onclick = () => {
    const go = () => { hideScreen(); newGame({ mode: 'skirmish', label: 'Guerra Mundial', world: true, biome: 'isla', n: 40, enemies: +$('#sEn').value, islands: +$('#sIs').value, diff: +$('#sDf').value, neutral: 1, seed: +$('#sSeed').value || 1, par: 900, mines: 0.12, archers: 0.1, hospitals: 0.08, rules: { world: true, mines: true, hospital: true } }); };
    $('#go').disabled = true; $('#go').textContent = '⏳ Construyendo el mundo…'; loadingThen('🌍 Construyendo el mundo…', go);
  };
  $('#back').onclick = modesScreen;
}
function skirmishScreen() { // Batalla personalizada (antes Escaramuza): incluye las reglas de Imperio y Reserva limitada
  screen(`<h2>Batalla personalizada</h2><div class="row">
    <label>Reglas<select id="sRl"><option value="">Clásicas</option><option value="imperio">Imperio</option><option value="limited">Reserva limitada</option></select></label>
    <label id="lRes" hidden>Reserva inicial<select id="sRes"><option value="60">60 (brutal)</option><option value="100">100</option><option value="150" selected>150</option><option value="250">250</option></select></label>
    <label>Enemigos<select id="sEn"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
    <label>Dificultad<select id="sDf"><option value="0">Teniente</option><option value="1" selected>Coronel</option><option value="2">General</option></select></label>
    <label>Edificios<select id="sN"><option>10</option><option selected>14</option><option>18</option><option>22</option><option>28</option></select></label>
    <label>Bioma<select id="sBi"><option value="">Aleatorio</option><option value="verde">Praderas</option><option value="otono">Bosque otoñal</option><option value="desierto">Desierto</option><option value="nieve">Nieve</option><option value="isla">Islas</option><option value="volcan">Isla volcánica</option><option value="glaciar">Glaciar</option><option value="pantano">Pantano</option><option value="sakura">Valle de cerezos</option></select></label>
    <label>Semilla<input id="sSeed" type="number" value="${Math.floor(Math.random() * 99999)}"></label>${mapPick()}</div>
    <div class="row" id="sExtra"><span class="lbl">Extras</span>
      <button type="button" class="chip tg" data-k="fog" title="Solo ves cerca de tus edificios y tropas">🌫 Niebla</button>
      <button type="button" class="chip tg" data-k="events" title="Terremotos, plagas y tormentas, avisados 3 s antes">⚡ Eventos caóticos</button>
      <button type="button" class="chip tg" data-k="notowers" title="El mapa no tiene torres">🚫 Sin torres</button>
      <button type="button" class="chip tg" data-k="prod2" title="Todos los edificios producen el doble">⏩ Producción doble</button></div>
    <p class="sub" id="sRlInfo"></p>
    <button class="big" id="go">Jugar</button><button id="back">Volver</button>`);
  const INFO = { '': 'Las reglas del juego original: sin añadidos.', imperio: 'Autonivel, traspaso de tropas, murallas, minas de oro, arqueros y hospitales.', limited: 'Reserva fija de soldados: producen solo mientras quede reserva, no se mejora y hay hambruna. Conquistar da botín.' };
  const upd = () => { const r = $('#sRl').value; $('#lRes').hidden = r !== 'limited'; $('#sRlInfo').textContent = INFO[r]; };
  scr.querySelectorAll('.chips').forEach((b) => b.addEventListener('click', upd)); upd();
  $('#go').onclick = () => {
    const r = $('#sRl').value, en = +$('#sEn').value;
    const cfg = { mode: 'skirmish', label: r === 'imperio' ? 'Imperio' : r === 'limited' ? 'Reserva limitada' : 'Batalla personalizada', n: Math.max(+$('#sN').value, 2 * en + 8), enemies: en, diff: +$('#sDf').value, neutral: 1, seed: +$('#sSeed').value || 1, par: r ? 500 : 400, biome: $('#sBi').value || undefined };
    if (r === 'imperio') Object.assign(cfg, { mines: 0.16, archers: 0.14, hospitals: 0.12, rules: IMPERIO_RULES });
    if (r === 'limited') cfg.rules = { limited: +$('#sRes').value };
    const ex = [...scr.querySelectorAll('#sExtra .tg.on')].map((b) => b.dataset.k);
    applyMap(cfg);
    if (ex.includes('fog')) cfg.fog = true;
    if (ex.includes('events')) cfg.events = true;
    if (ex.includes('notowers')) cfg.towers = 0;
    if (ex.includes('prod2')) cfg.prodMul = 2;
    if (ex.length && cfg.label === 'Batalla personalizada') cfg.label = 'Personalizada · ' + ex.length + (ex.length === 1 ? ' extra' : ' extras');
    hideScreen(); newGame(cfg);
  };
  scr.querySelectorAll('#sExtra .tg').forEach((b) => { b.onclick = () => b.classList.toggle('on'); });
  $('#back').onclick = modesScreen;
}
function duelScreen() { // Duelo local: dos personas en el mismo dispositivo
  screen(`<h2>Duelo local</h2><p class="sub">Jugador 1 (azul) y Jugador 2 (rojo) comparten la pantalla. Cada uno toca sus edificios y luego el objetivo; <b>podéis jugar a la vez</b>. Gana quien elimine al otro. Sin IA, sin hechizos ni cámara: todo el mapa se ve de un vistazo.</p>
    <div class="row">
    <label>Edificios<select id="dN"><option>10</option><option selected>14</option><option>18</option><option>22</option></select></label>
    <label>Bioma<select id="dBi"><option value="">Aleatorio</option><option value="verde">Praderas</option><option value="otono">Bosque otoñal</option><option value="desierto">Desierto</option><option value="nieve">Nieve</option></select></label>
    <label>Semilla<input id="dSeed" type="number" value="${Math.floor(Math.random() * 99999)}"></label>${mapPick()}</div>
    <button class="big" id="go">Empezar duelo</button><button id="back">Volver</button>`);
  $('#go').onclick = () => { const cfg = { mode: 'duel', label: 'Duelo local', n: +$('#dN').value, enemies: 1, diff: 1, neutral: 1, humans: [1, 2], versus: true, seed: +$('#dSeed').value || 1, par: 9999, biome: $('#dBi').value || undefined }; if (!applyMap(cfg, (k) => k === 2)) { toast('Para el duelo el mapa debe tener exactamente 2 reinos'); return; } hideScreen(); newGame(cfg); };
  $('#back').onclick = modesScreen;
}
// ───────────────────────── Creador de mapas ─────────────────────────
const MAPS_KEY = 'battlelands.maps', ED_TYPES = ['village', 'tower', 'stable', 'armory', 'mine', 'archers', 'hospital', 'castle'];
const ED_TNAME = { village: 'Aldea', tower: 'Torre', stable: 'Establo', armory: 'Armería', mine: 'Mina', archers: 'Arqueros', hospital: 'Hospital', castle: 'Castillo' };
function savedMaps() { try { const a = JSON.parse(localStorage.getItem(MAPS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function writeMaps(a) { try { localStorage.setItem(MAPS_KEY, JSON.stringify(a)); } catch (e) { /* sin espacio */ } }
function cleanMap(m) { // valida y limpia un mapa de cualquier origen (guardado o importado)
  if (!m || !Array.isArray(m.nodes) || !Array.isArray(m.edges)) return null;
  const nodes = m.nodes.slice(0, 60).map((n) => ({ x: Math.max(30, Math.min(970, +n.x || 0)), y: Math.max(50, Math.min(600, +n.y || 0)), type: ED_TYPES.includes(n.type) ? n.type : 'village', owner: Math.max(0, Math.min(7, n.owner | 0)), lvl: Math.max(1, Math.min(5, (n.lvl | 0) || 1)), troops: Math.max(0, Math.min(200, Math.round(+n.troops || 0))) }));
  const seen = new Set(), edges = [];
  for (const e of m.edges) { const a = e[0] | 0, b = e[1] | 0; if (a === b || a < 0 || b < 0 || a >= nodes.length || b >= nodes.length) continue; const k = Math.min(a, b) + '-' + Math.max(a, b); if (!seen.has(k)) { seen.add(k); edges.push([Math.min(a, b), Math.max(a, b)]); } }
  return { v: 1, name: String(m.name || 'Mi mapa').replace(/[<>&"]/g, '').slice(0, 24) || 'Mi mapa', biome: BIOMES[m.biome] ? m.biome : 'verde', nodes, edges };
}
function validateMap(m) { // devuelve la lista de problemas (vacía = el mapa es jugable)
  const errs = [], N = m.nodes.length; if (N < 4) errs.push('Pon al menos 4 edificios.');
  const owners = [...new Set(m.nodes.map((n) => n.owner).filter(Boolean))].sort((a, b) => a - b);
  if (owners.length < 2) errs.push('Hacen falta al menos 2 reinos (asigna dueño a edificios).');
  else if (owners.some((o, i) => o !== i + 1)) errs.push('Los reinos deben ser consecutivos: Azul, Rojo, Verde… sin saltos.');
  if (N) { const adj = m.nodes.map(() => []); for (const [a, b] of m.edges) { adj[a].push(b); adj[b].push(a); } const seen = new Set([0]), st = [0]; while (st.length) for (const o of adj[st.pop()]) if (!seen.has(o)) { seen.add(o); st.push(o); } if (seen.size < N) errs.push(`Hay edificios sin conexión (${N - seen.size}). Usa «Auto-conectar» o une los caminos.`); }
  return errs;
}
function mapOwners(m) { return Math.max(0, ...m.nodes.map((n) => n.owner)); }
function mapCode(m) { return 'BL1:' + btoa(unescape(encodeURIComponent(JSON.stringify({ n: m.name, b: m.biome, a: m.nodes.map((n) => [Math.round(n.x), Math.round(n.y), ED_TYPES.indexOf(n.type), n.owner, n.lvl, n.troops]), e: m.edges })))); }
function parseMapCode(s) {
  try {
    s = String(s || '').trim(); if (!s.startsWith('BL1:')) return null; const o = JSON.parse(decodeURIComponent(escape(atob(s.slice(4)))));
    return cleanMap({ name: o.n, biome: o.b, nodes: o.a.map(([x, y, t, ow, lv, tr]) => ({ x, y, type: ED_TYPES[t], owner: ow, lvl: lv, troops: tr })), edges: o.e });
  } catch (e) { return null; }
}
function mapPick() { // selector de mapa propio para las pantallas de partida
  const ms = savedMaps(); if (!ms.length) return '';
  return `<label>Mapa<select id="mapSel"><option value="">Aleatorio</option>${ms.map((m, i) => `<option value="${i}">${m.name}</option>`).join('')}</select></label>`;
}
function applyMap(cfg, need) { // aplica el mapa elegido a la configuración; devuelve false si no sirve para este modo
  const el = $('#mapSel'); if (!el || el.value === '') return true;
  const m = cleanMap(savedMaps()[+el.value]); if (!m) return true;
  const k = mapOwners(m); if (need && !need(k)) return false;
  cfg.map = { nodes: m.nodes, edges: m.edges }; cfg.enemies = Math.max(1, k - 1); cfg.biome = m.biome; cfg.n = m.nodes.length; return true;
}
let ED = null; // estado del editor (se conserva al probar el mapa)
function editorScreen() {
  if (!ED) ED = { nodes: [], edges: [], tool: 'place', type: 'village', owner: 0, lvl: 1, biome: 'verde', sel: -1, link: -1, name: 'Mi mapa' };
  const OWN = ['Neutral', ...OWNER_NAME.slice(1, 8).map((n, i) => (i === 0 ? 'Azul' : n.replace('Reino ', '')))];
  screen(`<h2>Creador de mapas</h2><div class="edw">
    <div class="edBar" id="edTools">${[['place', 'Colocar'], ['move', 'Mover'], ['link', 'Conectar'], ['del', 'Borrar']].map(([k, t]) => `<button type="button" class="chip tl${ED.tool === k ? ' on' : ''}" data-t="${k}">${t}</button>`).join('')}
      <span class="sep"></span><button type="button" class="chip" id="edAuto">Auto-conectar</button><button type="button" class="chip" id="edClear">Limpiar</button></div>
    <div class="edBar" id="edTypes">${ED_TYPES.map((t) => `<button type="button" class="chip ty${ED.type === t ? ' on' : ''}" data-ty="${t}">${ED_TNAME[t]}</button>`).join('')}</div>
    <div class="edBar edProps"><span>Dueño <select id="edOwn">${OWN.map((n, i) => `<option value="${i}"${ED.owner === i ? ' selected' : ''}>${n}</option>`).join('')}</select></span>
      <span>Nivel <select id="edLvl">${[1, 2, 3, 4, 5].map((l) => `<option${ED.lvl === l ? ' selected' : ''}>${l}</option>`).join('')}</select></span>
      <span>Tropas <input id="edTr" type="number" min="0" max="200" placeholder="auto" style="width:64px"></span>
      <span>Bioma <select id="edBi">${Object.keys(BIOMES).filter((b) => !BIOMES[b].sea).map((b) => `<option value="${b}"${ED.biome === b ? ' selected' : ''}>${b}</option>`).join('')}</select></span>
      <span>Nombre <input id="edName" maxlength="24" value="${ED.name}" style="width:130px"></span></div>
    <canvas id="edCv" width="1000" height="620"></canvas>
    <p class="sub" id="edMsg">Toca el mapa para colocar edificios. Con «Mover» arrastras; con «Conectar» tocas dos edificios para unirlos o separarlos.</p>
    <div class="edBar"><button type="button" class="chip" id="edVal">Validar</button><button type="button" class="chip on" id="edTest">▶ Probar</button><button type="button" class="chip" id="edSave">Guardar</button><button type="button" class="chip" id="edList">Mis mapas</button><button type="button" class="chip" id="edShare">Compartir / Importar</button></div></div>
    <button class="big" id="back">Salir</button>`);
  const cvE = $('#edCv'), c = cvE.getContext('2d'), msg = (t, bad) => { const m = $('#edMsg'); m.textContent = t; m.style.color = bad ? '#ff9a8a' : ''; };
  const cur = () => ED.nodes[ED.sel];
  const syncProps = () => { const n = cur(); if (n) { $('#edOwn').value = n.owner; $('#edLvl').value = n.lvl; $('#edTr').value = n.troops; } };
  const defTroops = (n) => { const cap = TYPES[n.type].cap[n.lvl - 1]; return n.owner ? (n.type === 'castle' ? 20 : Math.min(cap, 10)) : Math.round(cap * 0.6); };
  const draw = () => {
    c.clearRect(0, 0, 1000, 620); const gr = c.createLinearGradient(0, 0, 0, 620); gr.addColorStop(0, '#4e7a3a'); gr.addColorStop(1, '#385a2a'); c.fillStyle = gr; c.fillRect(0, 0, 1000, 620);
    c.strokeStyle = '#ffffff14'; c.lineWidth = 1; for (let x = 0; x <= 1000; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 620); c.stroke(); } for (let y = 0; y <= 620; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(1000, y); c.stroke(); }
    c.lineCap = 'round'; for (const [a, b] of ED.edges) { const A = ED.nodes[a], B = ED.nodes[b]; c.strokeStyle = '#2a1a08'; c.lineWidth = 9; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke(); c.strokeStyle = '#d9c28a'; c.lineWidth = 5; c.stroke(); }
    ED.nodes.forEach((n, i) => {
      try { c.drawImage(Art.sprite(n.type, n.owner, n.lvl), n.x - 38, n.y - 52, 76, 76); } catch (e) { c.fillStyle = OWNER_COLOR[n.owner]; c.beginPath(); c.arc(n.x, n.y, 18, 0, 7); c.fill(); }
      c.font = 'bold 15px Georgia'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#000'; c.fillStyle = '#fff'; c.strokeText(n.troops, n.x, n.y + 38); c.fillText(n.troops, n.x, n.y + 38);
      if (i === ED.sel) { c.strokeStyle = '#ffe27a'; c.lineWidth = 3; c.beginPath(); c.ellipse(n.x, n.y + 14, 38, 24, 0, 0, 7); c.stroke(); }
      if (i === ED.link) { c.strokeStyle = '#7ad8ff'; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath(); c.ellipse(n.x, n.y + 14, 44, 28, 0, 0, 7); c.stroke(); c.setLineDash([]); }
    });
  };
  const at = (x, y) => { let best = -1, bd = 34; ED.nodes.forEach((n, i) => { const d = Math.hypot(n.x - x, n.y + 6 - y); if (d < bd) { bd = d; best = i; } }); return best; };
  const pt = (e) => { const r = cvE.getBoundingClientRect(); return { x: (e.clientX - r.left) * 1000 / r.width, y: (e.clientY - r.top) * 620 / r.height }; };
  let dragging = -1;
  cvE.onpointerdown = (e) => {
    const p = pt(e), i = at(p.x, p.y); cvE.setPointerCapture(e.pointerId);
    if (ED.tool === 'place') { if (i >= 0) { ED.sel = i; syncProps(); } else if (ED.nodes.length < 60) { const n = { x: Math.max(30, Math.min(970, p.x)), y: Math.max(50, Math.min(600, p.y)), type: ED.type, owner: ED.owner, lvl: ED.lvl, troops: 0 }; n.troops = +$('#edTr').value || defTroops(n); ED.nodes.push(n); ED.sel = ED.nodes.length - 1; } }
    else if (ED.tool === 'move') { if (i >= 0) { ED.sel = i; dragging = i; syncProps(); } }
    else if (ED.tool === 'del') { if (i >= 0) { ED.nodes.splice(i, 1); ED.edges = ED.edges.filter(([a, b]) => a !== i && b !== i).map(([a, b]) => [a > i ? a - 1 : a, b > i ? b - 1 : b]); ED.sel = -1; ED.link = -1; } }
    else if (ED.tool === 'link') { if (i >= 0) { if (ED.link < 0) ED.link = i; else if (ED.link === i) ED.link = -1; else { const a = Math.min(ED.link, i), b = Math.max(ED.link, i), k = ED.edges.findIndex((x) => x[0] === a && x[1] === b); if (k >= 0) ED.edges.splice(k, 1); else ED.edges.push([a, b]); ED.link = -1; } } else ED.link = -1; }
    draw();
  };
  cvE.onpointermove = (e) => { if (dragging < 0) return; const p = pt(e), n = ED.nodes[dragging]; n.x = Math.max(30, Math.min(970, p.x)); n.y = Math.max(50, Math.min(600, p.y)); draw(); };
  cvE.onpointerup = cvE.onpointercancel = () => { dragging = -1; };
  scr.querySelectorAll('#edTools .tl').forEach((b) => b.onclick = () => { ED.tool = b.dataset.t; ED.link = -1; scr.querySelectorAll('#edTools .tl').forEach((x) => x.classList.toggle('on', x === b)); draw(); });
  scr.querySelectorAll('#edTypes .ty').forEach((b) => b.onclick = () => { ED.type = b.dataset.ty; scr.querySelectorAll('#edTypes .ty').forEach((x) => x.classList.toggle('on', x === b)); const n = cur(); if (n && ED.tool !== 'place') { n.type = ED.type; draw(); } });
  $('#edOwn').onchange = () => { ED.owner = +$('#edOwn').value; const n = cur(); if (n && ED.tool !== 'place') { n.owner = ED.owner; draw(); } };
  $('#edLvl').onchange = () => { ED.lvl = +$('#edLvl').value; const n = cur(); if (n && ED.tool !== 'place') { n.lvl = ED.lvl; draw(); } };
  $('#edTr').onchange = () => { const n = cur(); if (n && ED.tool !== 'place') { n.troops = Math.max(0, Math.min(200, +$('#edTr').value || 0)); draw(); } };
  $('#edBi').onchange = () => { ED.biome = $('#edBi').value; }; $('#edName').oninput = () => { ED.name = $('#edName').value; };
  $('#edAuto').onclick = () => { // grafo de Gabriel: caminos naturales, sin cruces
    const N = ED.nodes, d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2; ED.edges = [];
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const dij = d2(N[i], N[j]); let ok = true; for (let k = 0; k < N.length && ok; k++) if (k !== i && k !== j && d2(N[i], N[k]) + d2(N[k], N[j]) < dij) ok = false; if (ok) ED.edges.push([i, j]); }
    msg(`${ED.edges.length} caminos creados. Puedes quitar o añadir los que quieras con «Conectar».`); draw();
  };
  $('#edClear').onclick = () => gconfirm('Se borrará todo el mapa del editor.', () => { ED.nodes = []; ED.edges = []; ED.sel = -1; ED.link = -1; editorScreen(); }, editorScreen);
  const build = () => cleanMap({ name: ED.name, biome: ED.biome, nodes: ED.nodes, edges: ED.edges });
  $('#edVal').onclick = () => { const e = validateMap(build()); msg(e.length ? '⚠ ' + e.join(' ') : '✔ El mapa es válido: ' + mapOwners(build()) + ' reinos, ' + ED.nodes.length + ' edificios.', !!e.length); };
  $('#edTest').onclick = () => {
    const m = build(), e = validateMap(m); if (e.length) { msg('⚠ ' + e.join(' '), true); return; }
    hideScreen(); newGame({ mode: 'skirmish', label: 'Prueba: ' + m.name, testMap: true, map: { nodes: m.nodes, edges: m.edges }, enemies: Math.max(1, mapOwners(m) - 1), diff: 1, neutral: 1, seed: 1, par: 9999, biome: m.biome });
  };
  $('#edSave').onclick = () => { const m = build(), e = validateMap(m); if (e.length) { msg('⚠ ' + e.join(' '), true); return; } const a = savedMaps(), k = a.findIndex((x) => x.name === m.name); if (k >= 0) a[k] = m; else a.push(m); writeMaps(a.slice(-20)); msg(`✔ «${m.name}» guardado en Mis mapas.`); };
  $('#edList').onclick = () => { // Mis mapas: cargar / borrar
    const a = savedMaps(); scr.querySelector('#edMsg').innerHTML = a.length ? a.map((m, i) => `<span class="mm"><b>${m.name}</b> · ${m.nodes.length} edif. <button type="button" class="chip" data-l="${i}">Abrir</button><button type="button" class="chip" data-d="${i}">Borrar</button></span>`).join('<br>') : 'Aún no has guardado mapas.';
    scr.querySelectorAll('#edMsg [data-l]').forEach((b) => b.onclick = () => { const m = cleanMap(savedMaps()[+b.dataset.l]); if (m) { ED = { ...ED, nodes: m.nodes, edges: m.edges, biome: m.biome, name: m.name, sel: -1, link: -1 }; editorScreen(); } });
    scr.querySelectorAll('#edMsg [data-d]').forEach((b) => b.onclick = () => { const a2 = savedMaps(); a2.splice(+b.dataset.d, 1); writeMaps(a2); $('#edList').onclick(); });
  };
  $('#edShare').onclick = () => {
    const m = build(), code = mapCode(m); $('#edMsg').innerHTML = `Código de este mapa (cópialo para compartirlo):<br><textarea id="edCode" rows="3" style="width:100%" readonly>${code}</textarea><br><button type="button" class="chip" id="edCopy">Copiar</button> · Pega un código para importar:<br><textarea id="edImp" rows="2" style="width:100%" placeholder="BL1:…"></textarea><button type="button" class="chip" id="edDoImp">Importar</button>`;
    $('#edCopy').onclick = () => { try { navigator.clipboard.writeText(code); $('#edCopy').textContent = '¡Copiado!'; } catch (e) { $('#edCode').select(); } };
    $('#edDoImp').onclick = () => { const mm = parseMapCode($('#edImp').value); if (!mm) { $('#edImp').style.outline = '2px solid #ff6a5a'; return; } ED = { ...ED, nodes: mm.nodes, edges: mm.edges, biome: mm.biome, name: mm.name, sel: -1, link: -1 }; editorScreen(); };
  };
  $('#back').onclick = modesScreen;
  draw();
}

// ───────────────────────── Desafíos tácticos ─────────────────────────
const PUZZLE_PACKS = ['Primeros pasos', 'Estrategia', 'Maestría'];
function puzzleScreen() {
  const sv = loadSave().puz || {};
  screen(`<h2>Desafíos tácticos</h2><p class="sub">Sin producción de tropas y con envíos limitados. <b>★★★</b> con el mínimo de envíos, ★★ con uno más, ★ con dos más.</p>
    ${PUZZLE_PACKS.map((pk, k) => `<h3 class="pzH">${pk}</h3><div class="pzGrid">${PUZZLES.map((p, i) => [p, i]).filter(([p]) => p.pack === k).map(([p, i]) => `<button type="button" class="pz" data-i="${i}"><b>${i + 1}</b><span>${p.name}</span><em>${'★'.repeat(sv[i] || 0)}${'☆'.repeat(3 - (sv[i] || 0))}</em></button>`).join('')}</div>`).join('')}
    <button class="big" id="back">Volver</button>`);
  scr.querySelectorAll('.pz').forEach((b) => b.onclick = () => startPuzzle(+b.dataset.i));
  $('#back').onclick = modesScreen;
}
function startPuzzle(i) {
  const p = PUZZLES[i]; hideScreen();
  newGame({ mode: 'puzzle', label: `Desafío ${i + 1}: ${p.name}`, puzzle: { min: p.min, index: i }, map: p.map, enemies: 1, diff: 1, neutral: 1, seed: 1, par: 9999, biome: p.biome || 'verde', passive: true });
}
// Pista: marca el siguiente envío de la solución registrada (si ya te saliste de ella, avisa). Usarla limita la nota a ★★.
function pzHintBtn() {
  let b = document.getElementById('pzHint'); if (!G.puzzle) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.id = 'pzHint'; b.type = 'button'; b.textContent = '💡 Pista'; document.getElementById('app').appendChild(b); b.onclick = pzHint; }
}
function pzHint() {
  const P = G.puzzle; if (!P || G.over) return; const sol = PUZZLES[G.cfg.puzzle.index].sol, st = sol[P.sends];
  if (!st || (P.sends > 0 && !P.onSol)) { toast(P.sends ? 'Ya no estás en la solución guardada: reinicia el desafío.' : 'Sin pista disponible'); return; }
  const [a, b, f] = st, A = G.nodes[a], B = G.nodes[b]; P.hints++;
  for (const n of [A, B]) { emit('ring', n.x, n.y + 14, { life: 1.6, col: '#ffd24a', size: 46 }); emit('ring', n.x, n.y + 14, { life: 2.2, col: '#fff', size: 70 }); }
  toast(`Pista: envía ${Math.round(f * 100)} % desde el edificio marcado (${TYPES[A.type].name}, ${Math.round(A.troops)} tropas) hacia ${TYPES[B.type].name}${B.owner === 2 ? ' enemigo' : B.owner ? '' : ' neutral'}. Con pista, máximo ★★.`);
}
function puzzleEnd(win) {
  const c = G.cfg, P = G.puzzle, i = c.puzzle.index, stars = win ? Math.min(P.hints ? 2 : 3, P.sends <= P.min ? 3 : P.sends <= P.min + 1 ? 2 : 1) : 0, s = loadSave();
  document.getElementById('pzHint')?.remove();
  s.puz = s.puz || {}; const first = win && !s.puz[i]; if (win) s.puz[i] = Math.max(s.puz[i] || 0, stars); if (first) s.gold += 20 * stars; writeSave(s);
  if (win) Sound.victory(); else Sound.defeat();
  endGate(win, () => {
    const next = win && i + 1 < PUZZLES.length;
    screen(resultHtml({ win, title: win ? '¡Desafío superado!' : 'Sin salida', stars: win ? stars : null, sub: win ? (stars === 3 ? '¡Solución perfecta!' : `Se puede con ${P.min} envíos.`) : 'Te quedaste sin envíos o sin tropas. ¡Piénsalo de otro modo!',
      chips: [`Envíos ${P.sends}/${P.max}`, first ? `<i class="coin"></i>+${20 * stars}` : ''].filter(Boolean),
      btns: [next ? { id: 'next', t: 'Siguiente desafío', ic: 'next', cls: 'main' } : null, { id: 'retry', t: 'Reintentar', ic: 'restart', cls: next ? '' : 'main' }, { id: 'list', t: 'Desafíos', ic: 'menu' }].filter(Boolean) }), true);
    if (next) $('#next').onclick = () => startPuzzle(i + 1);
    $('#retry').onclick = () => startPuzzle(i); $('#list').onclick = puzzleScreen;
  });
}
function teamsScreen() { // Equipos: tú y aliados de la IA contra otro equipo
  screen(`<h2>Equipos</h2><p class="sub">Tú y tus <b>aliados</b> (controlados por la IA) contra el equipo rival. Los aliados no te atacan, refuerzan tus edificios y ayudan a conquistar. Ganáis cuando no quede ningún rival.</p>
    <div class="row"><label>Formato<select id="tF"><option value="2">2 contra 2</option><option value="3">3 contra 3</option><option value="23">2 contra 3 (difícil)</option></select></label>
    <label>Dificultad<select id="tD"><option value="0">Teniente</option><option value="1" selected>Coronel</option><option value="2">General</option></select></label>
    <label>Edificios<select id="tN"><option>18</option><option selected>22</option><option>28</option></select></label>${mapPick()}
    <label>Bioma<select id="tB"><option value="">Aleatorio</option><option value="verde">Praderas</option><option value="otono">Bosque otoñal</option><option value="desierto">Desierto</option><option value="nieve">Nieve</option></select></label></div>
    <button class="big" id="go">¡Al combate!</button><button id="back">Volver</button>`);
  $('#go').onclick = () => {
    const f = $('#tF').value, mine = f === '3' ? 3 : 2, foe = f === '2' ? 2 : 3, total = mine + foe, teams = {};
    for (let o = 1; o <= total; o++) teams[o] = o <= mine ? 'a' : 'b';
    const cfg = { mode: 'teams', label: `Equipos ${mine}v${foe}`, n: Math.max(+$('#tN').value, 2 * total + 8), enemies: total - 1, teams, diff: +$('#tD').value, neutral: 1, seed: 1 + Math.floor(Math.random() * 99999), par: 300, biome: $('#tB').value || undefined };
    if (!applyMap(cfg, (k) => k >= 3)) { toast('Para Equipos el mapa necesita al menos 3 reinos'); return; }
    if (cfg.map) { const k = cfg.enemies + 1, a = Math.ceil(k / 2); cfg.teams = {}; for (let o = 1; o <= k; o++) cfg.teams[o] = o <= a ? 'a' : 'b'; cfg.label = 'Equipos ' + a + 'v' + (k - a); }
    hideScreen(); newGame(cfg);
  };
  $('#back').onclick = modesScreen;
}
function decapScreen() {
  screen(`<h2>Decapitación</h2><p class="sub">Cada reino tiene un <b>castillo-rey</b> con una corona 👑. Si cae, ese reino queda <b>eliminado</b> y sus edificios pasan a neutrales. Gana el último rey en pie.</p>
    <div class="row"><label>Rivales<select id="dEn"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option></select></label>
    <label>Dificultad<select id="dDf"><option value="0">Teniente</option><option value="1" selected>Coronel</option><option value="2">General</option></select></label>
    <label>Edificios<select id="dN"><option>12</option><option selected>16</option><option>20</option><option>26</option></select></label>${mapPick()}</div>
    <button class="big" id="go">¡Por la corona!</button><button id="back">Volver</button>`);
  $('#go').onclick = () => { const en = +$('#dEn').value, cfg = { mode: 'decap', label: 'Decapitación', n: Math.max(+$('#dN').value, 2 * en + 8), enemies: en, diff: +$('#dDf').value, neutral: 1, seed: 1 + Math.floor(Math.random() * 99999), par: 240 }; applyMap(cfg); hideScreen(); newGame(cfg); };
  $('#back').onclick = modesScreen;
}
const taScore = () => { const mine = G.nodes.filter((n) => isHuman(n.owner)); return Math.round(stats().cap * 100 + mine.reduce((s, n) => s + n.troops, 0) + (G.taBonus || 0)); };
function taScreen() {
  const b = loadSave().taBest || {};
  screen(`<h2>Contrarreloj</h2><p class="sub">Conquista todo lo que puedas antes de que acabe el tiempo. <b>100 puntos</b> por edificio conquistado + tus tropas. Si eliminas a todos antes, ganas <b>10 puntos por segundo</b> sobrante.</p>
    <div class="row"><label>Tiempo<select id="tL"><option value="60">60 s${b[60] ? ' · récord ' + b[60] : ''}</option><option value="90" selected>90 s${b[90] ? ' · récord ' + b[90] : ''}</option><option value="120">120 s${b[120] ? ' · récord ' + b[120] : ''}</option></select></label>
    <label>Rivales<select id="tEn"><option>1</option><option selected>2</option><option>3</option></select></label>
    <label>Dificultad<select id="tDf"><option value="0">Teniente</option><option value="1" selected>Coronel</option><option value="2">General</option></select></label></div>
    <button class="big" id="go">¡Reloj en marcha!</button><button id="back">Volver</button>`);
  $('#go').onclick = () => { const en = +$('#tEn').value; hideScreen(); newGame({ mode: 'timeattack', label: 'Contrarreloj', limit: +$('#tL').value, n: 14 + 2 * en, enemies: en, diff: +$('#tDf').value, neutral: 1.2, seed: 1 + Math.floor(Math.random() * 99999), par: 9999 }); };
  $('#back').onclick = modesScreen;
}
function taEnd(win) {
  const c = G.cfg, early = win && G.taLeft > 0.5; if (early) G.taBonus = Math.round(G.taLeft * 10);
  const lost = !G.nodes.some((n) => isHuman(n.owner)) && !G.armies.some((a) => isHuman(a.owner)), score = lost ? 0 : taScore(), s = loadSave(); s.taBest = s.taBest || {};
  const rec = score > (s.taBest[c.limit] || 0) && !lost; if (rec) s.taBest[c.limit] = score; const gain = Math.round(score / 40); s.gold += gain; writeSave(s);
  if (lost) Sound.defeat(); else Sound.victory();
  endGate(!lost, () => {
    screen(resultHtml({ win: !lost, title: lost ? 'Derrota' : early ? '¡Reino conquistado!' : '¡Tiempo!', sub: lost ? 'Tu reino cayó antes de tiempo.' : rec ? '¡Nuevo récord!' : `Récord: ${s.taBest[c.limit] || score}`,
      chips: [`<b>${score}</b> puntos`, early ? `+${G.taBonus} por tiempo` : '', `<i class="coin"></i>+${gain}`].filter(Boolean),
      tiles: [['castle', stats().cap, 'Edificios conquistados'], ['sword', Math.round(stats().killed), 'Enemigos abatidos'], ['clock', c.limit - Math.ceil(G.taLeft) + ' s', 'Tiempo jugado'], ['skull', Math.round(stats().lost), 'Soldados perdidos']],
      btns: [{ id: 'retry', t: 'Reintentar', ic: 'restart', cls: 'main' }, { id: 'menu', t: 'Menú', ic: 'home' }] }), true);
    $('#retry').onclick = () => { hideScreen(); newGame({ ...c, seed: 1 + Math.floor(Math.random() * 99999) }); };
    $('#menu').onclick = menuScreen;
  });
}
function duelEnd() {
  const w = G.winner || 1, nm = ['', 'Jugador 1', 'Jugador 2'][w] || OWNER_NAME[w], c = G.cfg;
  Sound.victory();
  endGate(true, () => {
    screen(resultHtml({ win: true, title: `¡Gana ${nm}!`, sub: w === 1 ? 'Reino azul' : 'Reino rojo', chips: [`${ico('clock')} ${fmtTime(G.time)}`],
      btns: [{ id: 'retry', t: 'Revancha', ic: 'restart', cls: 'main' }, { id: 'menu', t: 'Menú', ic: 'home' }] }), true);
    $('#retry').onclick = () => { hideScreen(); newGame({ ...c, seed: (c.seed || 1) + 1 }); };
    $('#menu').onclick = menuScreen;
  });
}
function startTutorial() {
  hideScreen(); newGame(TUTORIAL);
  $('#missionName').textContent = 'Tutorial';
}
// ───────────────────────── Modo historia ─────────────────────────
// Personajes: Elara (consejera), el Regente (tú) y los seis señores que se repartieron el Sello del Alba. Texto original.
const CHAR = {
  elara: { name: 'Elara, consejera', sp: ['tower', 1, 3] }, you: { name: 'Tú, el Regente', sp: ['castle', 1, 3] },
  zarza: { name: 'Barón Zarza', sp: ['castle', 3, 3] }, zahira: { name: 'Sultana Zahira', sp: ['castle', 5, 3] }, hilda: { name: 'Hilda Escarcha', sp: ['castle', 6, 3] },
  marea: { name: 'Capitán Marea', sp: ['castle', 4, 3] }, ignis: { name: 'Ignis, Señor de la Forja', sp: ['castle', 2, 3] }, sakura: { name: 'La Emperatriz Haru', sp: ['castle', 7, 3] },
};
const STORY = {
  pre: [ // antes del primer nivel de cada mundo
    [['elara', 'El Reino de Azur cayó en una sola noche. Seis señores de la guerra se repartieron las tierras y se llevaron el Sello del Alba, la corona que nos mantenía unidos.'],
     ['you', 'Entonces no queda más que recuperarlo. ¿Por dónde empezamos, Elara?'], ['elara', 'Por el Bosque Verde. El Barón Zarza guarda el primer fragmento. Reúne soldados: cada aldea que liberes nos dará fuerza.']],
    [['elara', 'El bosque ya es nuestro. Ahora el desierto: la Sultana Zahira domina los oasis y manda caravanas armadas. Cuidado con sus establos: sus jinetes son veloces.']],
    [['elara', 'Al norte, el Iceberg. Hilda Escarcha congeló pasos y puentes. Las torres de su fortín disparan a quien se acerque sin plan.'], ['you', 'Entonces avanzaremos con calma y con refuerzos.']],
    [['elara', 'Cuatro fragmentos recuperados. En las Islas manda el Capitán Marea; solo se llega por puertos y barcos. No hay atajos por tierra.']],
    [['elara', 'El Volcán. Ignis forjó un ejército entero con fuego y obsidiana. Sus armerías hacen que cada soldado valga por dos.'], ['you', 'Que arda lo que tenga que arder. Seguimos.']],
    [['elara', 'Solo queda el último fragmento, en los Cerezos. La Emperatriz Haru no es la más fuerte, sino la más paciente. No te confíes.']],
  ],
  boss: [ // antes del jefe de cada mundo (nivel 9)
    [['zarza', 'Un Regente sin corona, jugando a la guerra. Vuelve a tu castillo, niño: el bosque me pertenece.'], ['you', 'El bosque pertenece a quien lo defiende. Y yo vengo a defenderlo.']],
    [['zahira', 'El desierto devora ejércitos enteros. Tus tropas son solo arena para mis dunas.'], ['you', 'La arena también se barre, Sultana.']],
    [['hilda', 'Aquí el aire congela hasta las promesas. Te quedarás en mi hielo para siempre.'], ['you', 'Prefiero derretirlo.']],
    [['marea', 'Todas las rutas pasan por mis puertos, Regente. Sin mi permiso, ni un barco zarpa.'], ['you', 'Entonces tomaré los puertos y el permiso.']],
    [['ignis', 'Mi forja nunca se apaga. Cada espada que ves la hice yo, y cada una lleva tu nombre.'], ['you', 'Hoy se enfrían todas.']],
    [['sakura', 'Has llegado lejos, pequeño Regente. Pero el último fragmento no se toma: se merece.'], ['you', 'Ya lo he merecido, Emperatriz. Cada batalla lo prueba.']],
  ],
  post: [ // tras vencer al jefe
    [['zarza', 'Imposible… Toma tu fragmento. El bosque nunca fue mío, solo lo guardaba.'], ['elara', 'Uno recuperado. El Sello vuelve a brillar un poco.']],
    [['zahira', 'Así que el desierto también cae. Llévate el fragmento; las caravanas hablarán de ti.'], ['elara', 'Dos fragmentos. Los reinos del sur nos miran con otros ojos.']],
    [['hilda', 'El hielo se rompe… Que el deshielo sea breve. Aquí tienes lo que buscabas.'], ['elara', 'Tres fragmentos. El Sello ya cabe en tu mano.']],
    [['marea', 'Marea baja, entonces. El fragmento es tuyo, y mis puertos también.'], ['elara', 'Cuatro. Solo quedan el fuego y las flores.']],
    [['ignis', 'La forja… se apaga. Toma el fragmento. Pocos han visto el fondo de mi volcán y siguen en pie.'], ['elara', 'Cinco. Ya casi, Regente.']],
    [['sakura', 'Los cerezos florecen aunque pierdan. Aquí está el último fragmento. Haz buen uso de la corona.'], ['elara', 'Seis de seis. El Sello del Alba está completo.']],
  ],
  end: [['elara', 'Regente… el Sello brilla otra vez. Los seis reinos te han visto luchar y ahora te escuchan.'], ['you', 'No quiero un trono construido sobre castillos caídos. Quiero un reino donde cada tierra tenga voz.'], ['elara', 'Entonces empieza hoy: Azur renace. Y esta vez, unido.']],
};
// Qué escenas toca ver antes/después de cada misión (se muestran una sola vez; las del jefe se repiten si pierdes y vuelves).
const storyKey = (k) => { const s = loadSave(); return !!(s.story && s.story[k]); };
const storyMark = (k) => { const s = loadSave(); s.story = s.story || {}; s.story[k] = 1; writeSave(s); };
function storyPre(i) {
  const m = MISSIONS[i], key = m.level === 0 ? 'pre' + m.world : m.level === 8 ? 'boss' + m.world : null; if (!key || storyKey(key)) return null;
  const beats = m.level === 0 ? (m.world === 0 ? [...STORY.pre[0]] : STORY.pre[m.world]) : STORY.boss[m.world]; return { key, beats };
}
function storyPost(i) {
  const m = MISSIONS[i]; if (m.level !== 8 || storyKey('post' + m.world)) return null;
  return { key: 'post' + m.world, beats: m.world === WORLDS.length - 1 ? [...STORY.post[m.world], ...STORY.end] : STORY.post[m.world] };
}
function storyThen(st, fn) { if (st) storyScreen(st, fn); else fn(); }
function storyScreen(st, done) {
  let k = 0; const beats = st.beats, W2 = beats.length;
  const show = () => {
    const [who, text] = beats[k], c = CHAR[who];
    screen(`<div class="splash stor"><div class="storBox"><canvas class="storP" width="160" height="160"></canvas><div class="storT"><b>${c.name}</b><p>${text}</p></div></div>
      <div class="storBar"><span>${k + 1}/${W2}</span><button type="button" class="gbtn" id="stSkip"><span>Omitir</span></button><button type="button" class="gbtn main" id="stNext">${ico('next')}<span>${k + 1 < W2 ? 'Continuar' : 'Seguir'}</span></button></div></div>`, true);
    try { scr.querySelector('.storP').getContext('2d').drawImage(Art.sprite(c.sp[0], c.sp[1], c.sp[2]), 0, 0, 160, 160); } catch (e) { /* sin sprites */ }
    $('#stNext').onclick = () => { if (++k < W2) show(); else fin(); }; $('#stSkip').onclick = fin;
  };
  const fin = () => { storyMark(st.key); hideScreen(); done(); };
  show();
}

function startMission(i, diff) {
  const m = MISSIONS[i], d = diff === undefined ? (loadSave().lastDiff || 0) : diff;
  storyThen(storyPre(i), () => {
    hideScreen(); newGame({ ...m, world: false, region: m.world, diff: d, mode: 'campaign', index: i });
    $('#missionName').textContent = `${WORLDS[m.world].name} ${m.level + 1}: ${m.name}`;
  });
}
// Pantalla de resultado: primero un cartel y "haz clic para continuar" (como en el original)
function endGate(win, fn) {
  setTimeout(() => {
    if (navigator.webdriver && !Q.gate) { fn(); return; } // las pruebas automáticas saltan el cartel
    screen(`<div class="gate"><h1 class="${win ? 'win' : 'lose'}">${win ? '¡VICTORIA!' : 'DERROTA'}</h1><p class="sub blink">Haz clic para continuar</p></div>`, true);
    const go = () => { scr.onclick = null; document.removeEventListener('keydown', go); fn(); };
    scr.onclick = go; document.addEventListener('keydown', go);
  }, 900);
}
function endGame(win) {
  if (G.over) return;
  G.over = win ? 'win' : 'lose'; impact(win ? 7 : 10, 0.7, win ? [30, 40, 30, 40, 90] : [120]);
  if (!G.demo && G.cfg.mode !== 'tutorial' && !G.duel && !G.puzzle) { // estadísticas acumuladas para los trofeos
    const s = loadSave(), st = (s.stat = Object.assign({ games: 0, wins: 0, killed: 0, cap: 0, lost: 0, spells: 0, koth: 0, time: 0 }, s.stat)), S = stats();
    st.games++; if (win) st.wins++; st.killed += Math.round(S.killed); st.cap += S.cap; st.lost += Math.round(S.lost); st.time += Math.round(G.time);
    if (win && G.cfg.mode === 'koth') st.koth++;
    writeSave(s);
  }
  const c = G.cfg; let stars = 0, extra = '', shareText = '';
  document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
  $('#tut').classList.add('hidden');
  if (c.mode === 'tutorial') {
    if (win) { const s = loadSave(); s.tutDone = true; writeSave(s); Sound.victory(); }
    setTimeout(() => {
      screen(win ? resultHtml({ win: true, stars: 3, title: '¡Tutorial completado!', sub: 'Ya sabes lo básico. ¡Hora de conquistar el reino!', btns: [{ id: 'camp', t: 'Ir a la campaña', ic: 'sword', cls: 'main' }, { id: 'menu', t: 'Menú', ic: 'home' }] })
        : resultHtml({ win: false, title: 'Derrota', sub: 'Tu reino cayó. ¡Inténtalo otra vez!', btns: [{ id: 'retry', t: 'Reintentar', ic: 'restart', cls: 'main' }, { id: 'menu', t: 'Menú', ic: 'home' }] }), true);
      if (win) $('#camp').onclick = campaignScreen; else $('#retry').onclick = () => { hideScreen(); newGame(TUTORIAL); };
      $('#menu').onclick = menuScreen;
    }, 900);
    return;
  }
  if (c.mode === 'duel') { duelEnd(); return; }
  if (c.mode === 'puzzle') { puzzleEnd(win); return; }
  if (c.mode === 'timeattack') { taEnd(win); return; }
  if (c.mode === 'conquest') { cqBattleEnd(win); return; }
  if (c.mode === 'rogue') { rogueEnd(win); return; }
  if (typeof M2_MODES !== 'undefined' && M2_MODES.includes(c.mode)) { m2End(win); return; }
  if (c.mode === 'survival') {
    const wave = G.surv.wave, s = loadSave(), prev = s.survBest || { wave: 0, time: 0 };
    const record = wave > prev.wave || (wave === prev.wave && G.time > prev.time);
    const gain = wave * 6 + (win ? 60 : 0); s.gold += gain; if (record) s.survBest = { wave, time: Math.round(G.time) }; writeSave(s);
    if (win) Sound.victory(); else Sound.defeat();
    endGate(win, () => {
      screen(resultHtml({ win, title: win ? '¡VICTORIA!' : '¡TU REINO CAYÓ!', sub: record ? '¡Nuevo récord!' : `Récord: oleada ${prev.wave} (${fmtTime(prev.time)})`,
        chips: [`Oleada ${wave}`, `${ico('clock')} ${fmtTime(G.time)}`, `<i class="coin"></i>+${gain}`],
        tiles: [['sword', Math.round(stats().killed), 'Enemigos abatidos'], ['skull', Math.round(stats().lost), 'Soldados perdidos'], ['castle', stats().cap, 'Edificios capturados'], ['rubble', stats().blost, 'Edificios perdidos']],
        btns: [{ id: 'retry', t: 'Reintentar', ic: 'restart', cls: 'main' }, { id: 'menu', t: 'Menú', ic: 'door' }] }), true);
      $('#retry').onclick = () => { hideScreen(); newGame(c); }; $('#menu').onclick = menuScreen;
    });
    return;
  }
  if (win) {
    stars = G.time <= c.par ? 3 : G.time <= c.par * 1.6 ? 2 : 1;
    if (c.mode === 'campaign') {
      const s = loadSave(), first = !s.cStars[c.index];
      s.cStars[c.index] = Math.max(s.cStars[c.index] || 0, stars);
      s.cBest = s.cBest || {}; { const k = c.index + '_' + c.diff, t = Math.round(G.time); if (!s.cBest[k] || t < s.cBest[k]) s.cBest[k] = t; }
      s.cUnlocked = Math.max(s.cUnlocked, Math.min(MISSIONS.length, c.index + 2));
      const gain = Math.round(rewardOf(c.index, c.diff) * (0.75 + 0.25 * stars) * (first ? 1 : 0.3));
      s.gold += gain; writeSave(s); extra += ` · +🪙${gain}`;
    }
    if (c.mode === 'skirmish' || c.mode === 'teams') { const s = loadSave(), gain = Math.round(9 * DIFFS[c.diff].reward); s.gold += gain; writeSave(s); extra += ` · +🪙${gain}`; }
    Sound.victory();
  } else Sound.defeat();
  const hasNext = win && c.mode === 'campaign' && c.index + 1 < MISSIONS.length;
  endGate(win, () => storyThen(win && c.mode === 'campaign' ? storyPost(c.index) : null, () => {
    const tro = checkTrophies();
    const sx = stats(), gm = (extra.match(/\+🪙(\d+)/) || [])[1], dm = (extra.match(/Mejor de hoy: ([\d:]+)/) || [])[1], sk = (extra.match(/Racha: (\d+)/) || [])[1];
    screen(resultHtml({ win, title: win ? '¡VICTORIA!' : 'DERROTA', stars: win ? stars : null, sub: win ? '' : 'Tu reino ha caído…',
      chips: [`${ico('clock')} ${fmtTime(G.time)}`, gm ? `<i class="coin"></i>+${gm}` : '', dm ? `Mejor de hoy ${dm}` : '', sk ? `🔥 Racha ${sk}` : ''].filter(Boolean),
      tiles: [['sword', Math.round(sx.killed), 'Enemigos abatidos'], ['skull', Math.round(sx.lost), 'Soldados perdidos'], ['castle', sx.cap, 'Edificios capturados'], ['rubble', sx.blost, 'Edificios perdidos']],
      trophy: tro.length ? tro.map((t) => t.icon + ' ' + t.name).join(' · ') : '',
      btns: [hasNext ? { id: 'next', t: 'Siguiente misión', ic: 'next', cls: 'main' } : null, { id: 'retry', t: 'Reintentar', ic: 'restart', cls: hasNext ? '' : 'main' }, shareText ? { id: 'share', t: 'Copiar resultado', ic: 'copy' } : null, { id: 'menu', t: 'Menú', ic: 'door' }].filter(Boolean) }), true);
    if (hasNext) $('#next').onclick = () => startMission(c.index + 1, c.diff);
    if (shareText) $('#share').onclick = () => { try { navigator.clipboard.writeText(shareText); } catch (e) { /* sin portapapeles */ } $('#share span').textContent = '¡Copiado!'; };
    $('#retry').onclick = () => (c.mode === 'campaign' ? startMission(c.index, c.diff) : (hideScreen(), newGame(c)));
    $('#menu').onclick = menuScreen;
  }));
}

$('#btnSpeed').onclick = cycleSpeed;
$('#btnMute').onclick = () => { Sound.muted = !Sound.muted; Sound.apply(); setIco($('#btnMute'), Sound.muted ? 'mute' : 'sound'); };
function toggleFullscreen() { // pantalla completa del navegador (F11 hace lo mismo); si el navegador la rechaza, se ignora
  try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => toast('Pulsa F11 para pantalla completa')); } catch (e) { toast('Pulsa F11 para pantalla completa'); }
}
$('#btnFull').onclick = toggleFullscreen;
document.addEventListener('fullscreenchange', () => { setIco($('#btnFull'), document.fullscreenElement ? 'exitfull' : 'full'); setTimeout(resize, 100); });
$('#btnMenu').onclick = pauseMenu;
$('#btnAll').onclick = () => { if (G && !G.over && !G.paused) { selectAll(); Sound.select(); } };
$('#btnUp').onclick = () => { if (G && !G.over && !G.paused) { if (!G.selected.size) selectAll(); upgradeSelected(); updateInfo(); } };
$('#btnCancel').onclick = () => { if (G) { G.casting = null; spellMarks(); G.selected.clear(); G.drag = null; updateInfo(); } };
if (!document.documentElement.requestFullscreen || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) { document.documentElement.classList.add('nofs'); } // iPhone/algunos navegadores no la tienen
['gesturestart', 'gesturechange', 'dblclick'].forEach((ev) => document.addEventListener(ev, (e) => { if (e.target === cv || e.target.closest('#hud')) e.preventDefault(); }, { passive: false }));
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
if (IS_TOUCH) document.documentElement.classList.add('touch');
$('#tutSkip').onclick = () => { G.passive = false; G.tut = null; $('#tut').classList.add('hidden'); document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse')); toast('Tutorial omitido: ¡derrota al Reino Rojo!'); };


document.querySelectorAll('#pctGrp button[data-pct]').forEach((b) => b.onclick = () => { setPct(+b.dataset.pct); if (Sound.click) Sound.click(); });
$('#pctMain').onclick = () => $('#pctGrp').classList.toggle('open');
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#pctGrp')) $('#pctGrp').classList.remove('open'); }, true);

// ───────────────────────── Loop ─────────────────────────
let last = performance.now(), acc = 0, hudT = 0, qAcc = 0, qN = 0, qSkip = 0, uAcc = 0, uN = 0, uSkip = 60;
const STEP = 1 / 30;
function frame(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.25, raw); last = now;
  if (G && !G.paused && !$('#hud').classList.contains('hidden') && !Q.fixed) { // ¿va fluido? si no, bajar calidad
    if (qSkip > 0) qSkip--; else if (raw < 0.5) { qAcc += raw; qN++; }
    if (qN >= 100) {
      if (qAcc / qN > 0.036 && Q.cap > 0.8) { Q.cap = Math.max(0.75, Q.cap * 0.8); Q.low = true; try { localStorage.setItem('battlelands.qcap', Q.cap); } catch (e) { /* ignorar */ } resize(); qSkip = 20; }
      qAcc = 0; qN = 0;
    }
  }
  if (G && Q.ultra && !G.paused && !$('#hud').classList.contains('hidden')) { // si ni así va fluido, se apagan solo los extras Ultra (no la resolución)
    if (uSkip > 0) uSkip--; else if (raw < 0.5) { uAcc += raw; uN++; }
    if (uN >= 120) { if (uAcc / uN > 0.045) { Q.ultraOff = true; applyOpts(); toast('Rendimiento bajo: detalles Ultra desactivados en esta sesión'); } uAcc = 0; uN = 0; }
  }
  if (G && !G.paused) {
    acc += dt * G.speed;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
  }
  if (G) {
    hudT += dt;
    if (hudT > 0.2) { hudT = 0; if (G && !G.demo) Sound.setIntensity(Math.min(1, G.armies.length / 10 + G.nodes.filter((n) => n.fight > 0).length * 0.25)); $('#gold').textContent = wallet(); $('#income').textContent = G.earned ? (() => { const r = ((G.earned || 0) < GOLD_CAP ? GOLD_RATE : 0) + (G.rate || 0); return r ? '+' + r.toFixed(r % 1 ? 1 : 0) + '/s' : 'tope'; })() : ''; $('#clock').textContent = fmtTime(G.time); updatePower(); updateModeInfo(); updateInfo(); }
    tutCheck(); render(); applyShake();
  }
  requestAnimationFrame(frame);
}
resize();
applyOpts();
if (navigator.webdriver) menuScreen(); else splashScreen(menuScreen);
// Sonido de toque en todos los botones (se siente como un juego)
document.addEventListener('pointerdown', (e) => { if (e.target.closest('button:not(:disabled), .card:not(.soon), .cnode:not(.locked)') && !e.target.closest('#hud #pctGrp .fan, #spells') && Sound.click) Sound.click(); }, true);
requestAnimationFrame(frame);

// Exponer para pruebas automáticas
window.BL = { VERSION, requireOnline, pzHint, puzzleScreen, startPuzzle, editorScreen, duelScreen, skirmishScreen, parseMapCode, cleanMap, Q, cam, zoomAt, clampCam, isWorld, worldMap,  rule, upBtnPos, get W() { return W; }, nodeCap, upgradeNode, sendArmy, arrive, castSpell, applySpellAt, SPELLS, WORLDS, TUTORIAL, startTutorial, tutCheck, get G() { return G; }, newGame, update, MISSIONS, startMission };

document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button,.card,.cnode')) Sound.click(); }, true);

// ───────────────────────── PWA: instalar en la pantalla de inicio ─────────────────────────
// Conexión: el juego es 100 % local; solo las funciones multijugador futuras necesitan internet (requireOnline).
function requireOnline(fn, what) { if (navigator.onLine !== false) return fn(); toast(`Sin conexión: ${what || 'esta función'} necesita internet. El resto del juego funciona sin conexión.`); }
function netBadge() {
  let b = document.getElementById('netBadge');
  if (!b) { b = document.createElement('div'); b.id = 'netBadge'; b.textContent = 'Sin conexión · modo local'; document.getElementById('app').appendChild(b); }
  b.classList.toggle('on', navigator.onLine === false);
}
window.addEventListener('offline', () => { netBadge(); toast('Sin conexión: puedes seguir jugando. Solo el multijugador en línea no estará disponible.'); });
window.addEventListener('online', () => { netBadge(); toast('Conexión recuperada'); });
netBadge();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
{
  const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferred = null;
  const showHint = (html, withBtn) => {
    if (standalone() || localStorage.getItem('battlelands.pwaHint') || document.getElementById('pwaHint')) return;
    const d = document.createElement('div'); d.id = 'pwaHint';
    d.innerHTML = `<span>${html}</span>${withBtn ? '<button id="pwaGo">Instalar</button>' : ''}<button id="pwaX" title="Cerrar">${ico('close')}</button>`;
    document.body.appendChild(d);
    $('#pwaX').onclick = () => { localStorage.setItem('battlelands.pwaHint', '1'); d.remove(); };
    if (withBtn) $('#pwaGo').onclick = async () => { d.remove(); if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; } };
  };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; setTimeout(() => showHint('📲 Instala BattleLands para jugar a pantalla completa y sin conexión.', true), 2500); });
  window.addEventListener('appinstalled', () => { const d = document.getElementById('pwaHint'); if (d) d.remove(); });
  if (ios && /^https?:$/.test(location.protocol)) setTimeout(() => showHint(`📲 Para instalar: toca <b>Compartir</b> <span class="shareI">${ico('share')}</span> y luego <b>Añadir a pantalla de inicio</b>.`, false), 3500);
}
