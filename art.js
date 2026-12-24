'use strict';
/* Arte procedural de BattleLands: agua, isla, vegetación y edificios.
   Todo se dibuja por código (sin imágenes externas) y se cachea en canvases. */

const ROOF = ['#c9a86a', '#3b7dd8', '#e0463a', '#4cae4c', '#a35fd0', '#e8922e', '#30bcbc', '#e865b0'];

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt > 0 ? 255 - v : v))));
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
}
function lg(c, x0, y0, x1, y1, a, b) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function tint(src, color) {
  const o = mkCanvas(src.width, src.height), c = o.getContext('2d');
  c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, o.width, o.height);
  return o;
}
function dilate(src, r, n = 16, dx = 0, dy = 0) {
  const o = mkCanvas(src.width, src.height), c = o.getContext('2d');
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.drawImage(src, Math.cos(a) * r + dx, Math.sin(a) * r + dy); }
  c.drawImage(src, dx, dy);
  return o;
}
function blob(c, x, y, r, R) {
  const ph = [R() * 6, R() * 6, R() * 6], N = 30;
  c.beginPath();
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rr = r * (0.86 + 0.1 * Math.sin(a * 3 + ph[0]) + 0.06 * Math.sin(a * 5 + ph[1]) + 0.04 * Math.sin(a * 8 + ph[2]));
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
}
function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

// Caminos curvos: la curva es simétrica (misma forma de a→b que de b→a)
// Bézier cúbica con curvas en S; devuelve los 4 puntos orientados de a→b (dy desplaza todo en vertical)
function edgeBez(nodes, a, b, dy) {
  dy = dy || 0;
  const lo = Math.min(a, b), hi = Math.max(a, b), P = nodes[lo], Q = nodes[hi];
  const len = Math.hypot(Q.x - P.x, Q.y - P.y) || 1, nx = -(Q.y - P.y) / len, ny = (Q.x - P.x) / len;
  const hs = (k) => ((((lo * 73856093 + k * 83492791) ^ (hi * 19349663)) >>> 0) % 1000) / 1000 - 0.5;
  const m = Math.min(len, 260), o1 = hs(1) * 0.8 * m, o2 = (hs(2) < 0 ? -1 : 1) * (0.12 + Math.abs(hs(3))) * 0.6 * m * (hs(4) > 0.15 ? -1 : 1);
  const t1 = 0.26 + hs(5) * 0.12, t2 = 0.74 + hs(6) * 0.12;
  const c1 = { x: P.x + (Q.x - P.x) * t1 + nx * o1, y: P.y + (Q.y - P.y) * t1 + ny * o1 + dy };
  const c2 = { x: P.x + (Q.x - P.x) * t2 + nx * o2, y: P.y + (Q.y - P.y) * t2 + ny * o2 + dy };
  const p0 = { x: P.x, y: P.y + dy }, p3 = { x: Q.x, y: Q.y + dy };
  return lo === a ? { p0, c1, c2, p3 } : { p0: p3, c1: c2, c2: c1, p3: p0 };
}
function edgePoint(nodes, a, b, t) { // punto a lo largo del camino a→b (t de 0 a 1)
  const e = edgeBez(nodes, a, b), v = 1 - t, w0 = v * v * v, w1 = 3 * v * v * t, w2 = 3 * v * t * t, w3 = t * t * t;
  return { x: w0 * e.p0.x + w1 * e.c1.x + w2 * e.c2.x + w3 * e.p3.x, y: w0 * e.p0.y + w1 * e.c1.y + w2 * e.c2.y + w3 * e.p3.y };
}

const BIOME_LIST = ['verde', 'otono', 'desierto', 'nieve', 'sakura', 'pantano', 'volcan', 'glaciar', 'isla'];
const BIOMES = {
  verde: { name: 'Praderas', water: ['#1f8fe0', '#0f4fa8'], grass: '#5fae35', blotch: ['#b4e45a', '#25702a'], tuft: ['#a6e05acc', '#2e8a30aa'], sand: '#e6cf8c', cliff: '#5d4a30', rock: ['#cfc8bb', '#6c665c'], fern: ['#2d8a34', '#8be05a'],
    dirt: ['#b98d58ee', '#c49a6aaa', '#c49a6a00'], road: ['#6a4a2acc', '#c9a06a', '#e0bf8a'],
    pal: [['#1f7a34', '#3fa545', '#8be06a'], ['#23703f', '#3f9a5e', '#7fd49a'], ['#2f8a2a', '#58b838', '#a6e46a'], ['#1f7a34', '#3fa545', '#8be06a'], ['#a8661c', '#d48e2a', '#f2c456']],
    mix: [['tree', 0.07], ['pine', 0.03], ['fern', 0.3], ['grass', 0.2], ['bush', 0.12], ['flower', 0.14], ['rock', 0.06], ['mush', 0.04], ['bigtree', 0.015]],
    edge: [['tree', 0.4], ['bigtree', 0.14], ['pine', 0.1], ['rockmass', 0.12], ['fern', 0.14], ['bush', 0.1]], fruit: true },
  isla: { name: 'Islas', sea: true, boats: true, water: ['#16b8d8', '#0a68a8'], grass: '#78c64a', blotch: ['#c4f06a', '#2f8a30'], tuft: ['#b6ee66cc', '#3a9a34aa'], sand: '#f6e7a8', cliff: '#6a5a3a', rock: ['#d8d0c0', '#76705e'], fern: ['#2f9a3a', '#9be860'],
    dirt: ['#c9a066ee', '#d4ae78aa', '#d4ae7800'], road: ['#7a5a34cc', '#d2b07a', '#e8cc98'],
    pal: [['#1f8a3a', '#3fb84a', '#9ae66a'], ['#2f9a2a', '#5cc83a', '#b4f06a']],
    mix: [['palm', 0.2], ['tree', 0.12], ['bigtree', 0.02], ['fern', 0.16], ['grass', 0.14], ['bush', 0.14], ['flower', 0.14], ['rock', 0.06], ['reed', 0.02]],
    edge: [['palm', 0.55], ['tree', 0.12], ['rockmass', 0.1], ['rock', 0.08], ['bush', 0.1], ['fern', 0.05]], fruit: true },
  otono: { name: 'Bosque otoñal', water: ['#2a8fc4', '#134f8c'], grass: '#a3a23a', blotch: ['#e6c25a', '#6e4a1c'], tuft: ['#e3c25fcc', '#8a5a1faa'], sand: '#e2c68a', cliff: '#52402b', rock: ['#bdb09e', '#6a5f52'], fern: ['#8a5a1f', '#e0a040'],
    dirt: ['#a8743eee', '#b5844daa', '#b5844d00'], road: ['#5e4024cc', '#c49a60', '#dcb882'],
    pal: [['#9a3a18', '#d6652a', '#f2994a'], ['#a8741a', '#e0a22e', '#f7d060'], ['#7a2a16', '#bf4a26', '#e87a45'], ['#4d6a24', '#8aa63c', '#c2d66a']],
    mix: [['tree', 0.09], ['pine', 0.03], ['fern', 0.3], ['grass', 0.2], ['bush', 0.12], ['flower', 0.1], ['rock', 0.06], ['mush', 0.06], ['bigtree', 0.015]],
    edge: [['tree', 0.46], ['bigtree', 0.14], ['pine', 0.06], ['rockmass', 0.12], ['fern', 0.12], ['bush', 0.1]], fruit: true },
  desierto: { name: 'Desierto', water: ['#25b3c9', '#12708f'], grass: '#d8b062', blotch: ['#f8e2a0', '#a8742e'], tuft: ['#f0d38ccc', '#a87a38aa'], sand: '#f6e6b0', cliff: '#7a4e28', rock: ['#dcc096', '#8a6a46'], fern: ['#9a7a30', '#dcc068'],
    dirt: ['#b0794aee', '#bf8a58aa', '#bf8a5800'], road: ['#7a5230cc', '#c08e58', '#d8ac76'],
    pal: [['#6b7a2a', '#8fa23c', '#bcd05a']],
    mix: [['cactus', 0.1], ['palm', 0.04], ['rock', 0.14], ['bush', 0.12], ['dead', 0.06], ['fern', 0.28], ['grass', 0.2], ['rockmass', 0.03]],
    edge: [['rockmass', 0.3], ['cactus', 0.2], ['palm', 0.2], ['rock', 0.15], ['dead', 0.15]] },
  nieve: { name: 'Tierras nevadas', water: ['#3a86c8', '#173f80'], grass: '#e2ecf4', blotch: ['#ffffff', '#8fa8c4'], tuft: ['#ffffffdd', '#b0c4dcaa'], sand: '#cfe0ee', cliff: '#667890', rock: ['#d0d8e2', '#7a8696'], fern: ['#6a869c', '#e4f0fa'],
    dirt: ['#a39484ee', '#b3a595aa', '#b3a59500'], road: ['#5a606ccc', '#c2baae', '#e0dacd'], snow: true,
    pal: [['#2f5f4c', '#4f8a72', '#9ac2ae']],
    mix: [['pine', 0.1], ['dead', 0.05], ['fern', 0.28], ['grass', 0.22], ['rock', 0.12], ['bush', 0.14], ['rockmass', 0.03]],
    edge: [['pine', 0.55], ['rockmass', 0.18], ['dead', 0.1], ['bush', 0.1], ['rock', 0.07]] },
  // Biomas nuevos. `sea`: la tierra son islas rodeadas de líquido; `foam`: color de la espuma de orillas; `wave`: color de las olas (r,g,b)
  volcan: { name: 'Isla volcánica', sea: true, lava: true, foam: '#ffb347', wave: '255,200,90', water: ['#ff8a1c', '#b01800'], grass: '#5b4b45', blotch: ['#7e665c', '#2e2220'], tuft: ['#8a6a5acc', '#3a2a26aa'], sand: '#4a3a34', cliff: '#1c1412', rock: ['#7a6a66', '#2a2220'], fern: ['#6a3a2a', '#d0642a'],
    dirt: ['#3a2a24ee', '#4a3830aa', '#4a383000'], road: ['#241812cc', '#8a6a52', '#b8926e'],
    pal: [['#4a2210', '#8a4018', '#e0802a'], ['#2e2422', '#5a4038', '#9a7060']],
    mix: [['dead', 0.1], ['rock', 0.14], ['rockmass', 0.04], ['fern', 0.25], ['grass', 0.2], ['bush', 0.12], ['mush', 0.03], ['flower', 0.03]],
    edge: [['rockmass', 0.4], ['dead', 0.3], ['rock', 0.2], ['bush', 0.1]] },
  glaciar: { name: 'Glaciar', sea: true, snow: true, foam: '#ffffff', water: ['#7fd8f4', '#1c6cb0'], grass: '#eef5fb', blotch: ['#ffffff', '#9fb8d4'], tuft: ['#ffffffdd', '#b8ccdeaa'], sand: '#ffffff', cliff: '#7ea6c8', rock: ['#d8e2ee', '#7a8ea6'], fern: ['#6a96b4', '#eaf4fc'],
    dirt: ['#a8b0bcee', '#b8c0ccaa', '#b8c0cc00'], road: ['#5a6a7ccc', '#c8d2de', '#e8eef6'],
    pal: [['#2f5f4c', '#4f8a72', '#9ac2ae']],
    mix: [['pine', 0.1], ['dead', 0.03], ['fern', 0.26], ['grass', 0.22], ['rock', 0.12], ['bush', 0.14], ['rockmass', 0.04]],
    edge: [['pine', 0.45], ['rockmass', 0.3], ['rock', 0.15], ['bush', 0.1]] },
  pantano: { name: 'Pantano', ponds: 5, water: ['#5a7a46', '#22402a'], grass: '#62823a', blotch: ['#9ab252', '#2a4420'], tuft: ['#a6c25acc', '#2e5a2aaa'], sand: '#a89a62', cliff: '#3e3a24', rock: ['#a2a090', '#4e4c40'], fern: ['#2a5a30', '#86b852'],
    dirt: ['#6a5a34ee', '#7a6a40aa', '#7a6a4000'], road: ['#4a3a20cc', '#a08a58', '#c0a878'], fog: true,
    pal: [['#233f1e', '#3f6a2a', '#7aa84a'], ['#2e4e22', '#52803a', '#94b85a']],
    mix: [['tree', 0.09], ['bigtree', 0.012], ['reed', 0.1], ['bush', 0.2], ['mush', 0.1], ['fern', 0.26], ['grass', 0.12], ['flower', 0.04], ['rock', 0.03]],
    edge: [['tree', 0.5], ['bigtree', 0.14], ['bush', 0.16], ['reed', 0.1], ['rockmass', 0.1]] },
  sakura: { name: 'Valle de cerezos', water: ['#5ccbe6', '#2a7ab8'], grass: '#8fcf64', blotch: ['#d0f08a', '#3a8a3a'], tuft: ['#b8f070cc', '#3a9a3caa'], sand: '#f4e6b4', cliff: '#6a5a44', rock: ['#d8d0c4', '#7a7266'], fern: ['#3a9a44', '#a6e86a'], petals: true,
    dirt: ['#c29a6aee', '#cfa87aaa', '#cfa87a00'], road: ['#7a5a3acc', '#d2b088', '#ecd2a8'],
    pal: [['#c24a78', '#f08ab0', '#ffd8e8'], ['#d86a98', '#f7a8c6', '#ffe8f0'], ['#3a9a4a', '#6ac85a', '#b4f08a']],
    mix: [['tree', 0.1], ['bigtree', 0.018], ['pine', 0.01], ['fern', 0.26], ['grass', 0.2], ['bush', 0.12], ['flower', 0.18], ['rock', 0.05], ['mush', 0.02]],
    edge: [['tree', 0.5], ['bigtree', 0.16], ['rockmass', 0.1], ['fern', 0.12], ['bush', 0.1]] },
};

const Art = {
  K: 1, water: null, land: null, md: null, mw: 0, sprites: {},

  isLand(x, y) {
    const px = Math.round(x * this.K), py = Math.round(y * this.K);
    if (px < 0 || py < 0 || px >= this.mw || py >= this.mh) return false;
    return this.md[(py * this.mw + px) * 4 + 3] > 128;
  },

  build(G, k, W, H) {
    this.K = k; this.sprites = {}; this.treeSp = {}; this.treeList = [];
    const w = Math.round(W * k), h = Math.round(H * k); this.mw = w; this.mh = h;
    const R = rng((G.cfg.seed || 1) * 7 + 3);
    this.biomeId = BIOMES[G.cfg.biome] ? G.cfg.biome : BIOME_LIST[(G.cfg.seed || 1) % BIOME_LIST.length];
    const BI = BIOMES[this.biomeId]; this.bi = BI;

    // Agua (solo se ve en ríos y lagos; las olas se animan aparte)
    const wa = mkCanvas(w, h), wc = wa.getContext('2d');
    wc.fillStyle = lg(wc, 0, 0, w * 0.4, h, BI.water[0], BI.water[1]); wc.fillRect(0, 0, w, h);
    if (BI.sea) { // mar con zonas profundas y bajíos
      wc.scale(k, k);
      for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * H, r = 70 + R() * 130, deep = i % 2, gr = wc.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, deep ? 'rgba(0,30,100,.28)' : 'rgba(150,240,255,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); wc.fillStyle = gr; wc.fillRect(x - r, y - r, r * 2, r * 2); }
      wc.setTransform(1, 0, 0, 1, 0, 0);
    }
    this.water = wa;

    // Máscara: todo el mapa es tierra, menos ríos y lagos
    const isl = !!BI.sea; this.isl = isl;
    const M = mkCanvas(w, h), m = M.getContext('2d'); m.scale(k, k); m.fillStyle = '#000'; m.strokeStyle = '#000'; if (!isl) m.fillRect(0, 0, W, H);
    const dn = (x, y) => Math.min(...G.nodes.map((n) => Math.hypot(n.x - x, n.y - y)));
    this.rivers = []; this.spring = null;
    const nr = isl ? 0 : G.nodes.length >= 17 ? 2 : 1, RW = 66;
    let bs = -1; // manantial con cascada: lo más lejos posible de los edificios
    if (!isl) for (let i = 0; i < 400; i++) { const x = 120 + R() * (W - 240), y = 150 + R() * (H - 230), d = dn(x, y); if (d > 105 && d > bs) { bs = d; this.spring = { x, y }; } }
    for (let i = 0; i < nr; i++) this.rivers.push(this.riverPts(R, G.nodes, W, H, i, i === 0 ? this.spring : null));
    if (isl) { // islas: una masa de tierra por edificio, unidas por tierra si están cerca; el resto es mar
      m.lineCap = 'round'; m.lineJoin = 'round';
      for (const n of G.nodes) blob(m, n.x, n.y + 6, 88 + R() * 14, R);
      m.lineWidth = 74;
      for (const [a, b] of G.edges) {
        const A = G.nodes[a], B = G.nodes[b];
        if (Math.hypot(A.x - B.x, A.y - B.y) > 200) continue;
        const e = edgeBez(G.nodes, a, b, 8); m.beginPath(); m.moveTo(e.p0.x, e.p0.y); m.bezierCurveTo(e.c1.x, e.c1.y, e.c2.x, e.c2.y, e.p3.x, e.p3.y); m.stroke();
      }
      for (let t = 0, nIs = 0; t < 120 && nIs < 5; t++) { // islotes decorativos
        const x = 60 + R() * (W - 120), y = 60 + R() * (H - 120);
        if (dn(x, y) > 150) { blob(m, x, y, 24 + R() * 24, R); nIs++; }
      }
    }
    m.globalCompositeOperation = 'destination-out'; m.lineWidth = RW; m.lineJoin = 'round'; m.lineCap = 'round';
    for (const r of this.rivers) m.stroke(this.riverPath(r));
    this.ponds = [];
    for (let i = 0; i < (BI.ponds || 2) && !isl && (BI.ponds || R() < 0.7); i++) { // lagunas
      for (let t = 0; t < 40; t++) {
        const x = 90 + R() * (W - 180), y = 90 + R() * (H - 180);
        if (dn(x, y) < 120 || (this.spring && Math.hypot(x - this.spring.x, y - this.spring.y) < 130)) continue;
        if (this.rivers.some((r) => r.some((p) => Math.hypot(p.x - x, p.y - y) < 110))) continue;
        const pr = 34 + R() * 20; this.ponds.push({ x, y, r: pr }); blob(m, x, y, pr, R); break;
      }
    }
    m.globalCompositeOperation = 'source-over';
    if (!isl) { // profundidad: el cauce es más oscuro en el centro y las lagunas tienen fondo
      wc.save(); wc.scale(k, k); wc.lineCap = 'round'; wc.lineJoin = 'round';
      for (const [lw, a] of [[54, 0.12], [38, 0.14], [22, 0.16], [10, 0.12]]) { wc.strokeStyle = `rgba(0,20,70,${a})`; wc.lineWidth = lw; for (const r of this.rivers) wc.stroke(this.riverPath(r)); }
      for (const p of this.ponds) { const gr = wc.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r); gr.addColorStop(0, 'rgba(0,20,70,.4)'); gr.addColorStop(1, 'rgba(0,20,70,0)'); wc.fillStyle = gr; wc.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
      wc.restore();
    }
    this.md =m.getImageData(0, 0, w, h).data;
    this.boatLines = [];

    // Orillas de ríos y lagos
    const L = mkCanvas(w, h), c = L.getContext('2d');
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), M2 = mkCanvas(hw, hh); M2.getContext('2d').drawImage(M, 0, 0, hw, hh);
    const coast = (r, color, alpha, dy = 0) => { c.globalAlpha = alpha; c.drawImage(tint(dilate(M2, (r * k) / 2, 10, 0, (dy * k) / 2), color), 0, 0, w, h); c.globalAlpha = 1; };
    const FC = BI.foam || '#9ff0ee'; coast(24, FC, 0.14); coast(16, FC, 0.22); coast(9, FC, 0.3);
    coast(6, '#ffffff', 0.75); coast(7, BI.cliff, 1, 7); coast(5, BI.sand, 1);

    // Suelo: césped con manchas de color, matas densas y claros de tierra
    const g = tint(M, BI.grass), gc = g.getContext('2d');
    gc.globalCompositeOperation = 'source-atop'; gc.scale(k, k);
    for (let i = 0; i < 110; i++) {
      const x = R() * W, y = R() * H, r = 45 + R() * 100, col = R() < 0.5 ? BI.blotch[0] : BI.blotch[1];
      const d = gc.createRadialGradient(x, y, 4, x, y, r); d.addColorStop(0, col + '66'); d.addColorStop(1, col + '00'); gc.fillStyle = d; gc.fillRect(x - r, y - r, r * 2, r * 2);
    }
    gc.lineCap = 'round';
    for (let i = 0; i < 4200; i++) {
      const x = R() * W, y = R() * H; gc.strokeStyle = R() < 0.5 ? BI.tuft[0] : BI.tuft[1]; gc.lineWidth = 1.1 + R() * 0.6;
      for (let j = 0; j < 3; j++) { gc.beginPath(); gc.moveTo(x + j * 2, y); gc.quadraticCurveTo(x + j * 2 + (j - 1) * 2, y - 4, x + j * 3 - 3, y - 6 - R() * 5); gc.stroke(); }
    }
    for (const n of G.nodes) { // claros de tierra alrededor de cada edificio
      const d = gc.createRadialGradient(n.x, n.y + 14, 10, n.x, n.y + 14, 84);
      d.addColorStop(0, BI.dirt[0]); d.addColorStop(0.6, BI.dirt[1]); d.addColorStop(1, BI.dirt[2]);
      gc.fillStyle = d; gc.fillRect(n.x - 90, n.y - 70, 180, 180);
    }
    c.drawImage(g, 0, 0);

    // Caminos anchos de tierra con bordes irregulares, piedrecillas y hierba en los lados
    const Rc = mkCanvas(w, h), rc = Rc.getContext('2d'); rc.scale(k, k); rc.lineCap = 'round'; rc.lineJoin = 'round';
    const roadPts = [];
    // Una pasada por capa para TODOS los caminos (un solo trazo por capa): los cruces se funden sin bordes encima del relleno
    for (const [lw, col, j] of [[32, BI.road[0], 2.5], [27, BI.road[1], 2], [27, BI.road[1], -2], [15, BI.road[2], 0]]) {
      rc.strokeStyle = col; rc.lineWidth = lw; rc.globalAlpha = lw === 15 ? 0.55 : 1; rc.beginPath();
      for (const [a, b] of G.edges) { const e = edgeBez(G.nodes, a, b, 8 + j); rc.moveTo(e.p0.x + j * 0.5, e.p0.y); rc.bezierCurveTo(e.c1.x, e.c1.y, e.c2.x, e.c2.y, e.p3.x, e.p3.y); }
      rc.stroke();
    }
    rc.globalAlpha = 1;
    for (const [a, b] of G.edges) {
      const A = G.nodes[a], B = G.nodes[b];
      const len = Math.hypot(B.x - A.x, B.y - A.y), steps = Math.max(8, Math.round(len / 5));
      let prev = null;
      for (let i = 0; i <= steps; i++) {
        const p = edgePoint(G.nodes, a, b, i / steps), q = { x: p.x, y: p.y + 8 };
        if (i % 2 === 0) roadPts.push(q);
        const nx = prev ? -(q.y - prev.y) : 0, ny = prev ? q.x - prev.x : 1, nl = Math.hypot(nx, ny) || 1;
        for (let j = 0; j < 2; j++) { // piedrecillas
          const o = (R() - 0.5) * 22; rc.fillStyle = R() < 0.5 ? '#00000030' : '#ffffff40'; rc.beginPath(); rc.arc(q.x + (nx / nl) * o, q.y + (ny / nl) * o, 0.8 + R() * 1.6, 0, 7); rc.fill();
        }
        if (i % 3 === 0 && prev) { // hierba en los bordes del camino
          for (const sd of [-1, 1]) { const ox = q.x + (nx / nl) * sd * (13 + R() * 3), oy = q.y + (ny / nl) * sd * (13 + R() * 3); rc.strokeStyle = BI.tuft[i % 2]; rc.lineWidth = 1.4; for (let t = 0; t < 3; t++) { rc.beginPath(); rc.moveTo(ox + t * 2 - 2, oy); rc.lineTo(ox + t * 3 - 3, oy - 5 - R() * 4); rc.stroke(); } }
        }
        prev = q;
      }
    }
    rc.setTransform(1, 0, 0, 1, 0, 0); rc.globalCompositeOperation = 'destination-in'; rc.drawImage(M, 0, 0);
    c.drawImage(Rc, 0, 0);
    c.save(); c.scale(k, k); c.lineCap = 'round';
    this.bridges = isl ? this.findBridgesSea(G) : this.findBridges(G);
    for (const br of this.bridges) this.bridge(c, br, br.len || RW + 46);
    if (this.spring) this.cliffFall(c, this.spring.x, this.spring.y, BI);

    // Vegetación densa
    const near = (arr, p, d) => arr.some((q) => Math.abs(q.x - p.x) < d && Math.abs(q.y - p.y) < d && Math.hypot(q.x - p.x, q.y - p.y) < d);
    const props = [], trees = [], palette = BI.pal;
    const pick = (mix) => { let r = R(); for (const [name, wgt] of mix) { if (r < wgt) return name; r -= wgt; } return mix[mix.length - 1][0]; };
    const tryAdd = (p, mix, minSpace) => {
      if (!this.isLand(p.x, p.y) || !this.isLand(p.x - 12, p.y) || !this.isLand(p.x + 12, p.y)) return false;
      if (G.nodes.some((n) => Math.hypot(n.x - p.x, n.y + 6 - p.y) < 58)) return false;
      if (near(roadPts, p, 24)) return false;
      if (this.spring && Math.hypot(p.x - this.spring.x, p.y - this.spring.y) < 70) return false;
      const t = pick(mix), big = t === 'tree' || t === 'bigtree' || t === 'pine' || t === 'rockmass' || t === 'palm';
      if (big && this.spring && Math.abs(p.x - this.spring.x) < 95 && p.y > this.spring.y - 30 && p.y < this.spring.y + 150) return false; // no tapar la cascada
      if (big) {
        const reach = t === 'bigtree' ? 92 : t === 'palm' ? 50 : t === 'rockmass' ? 40 : 60, half = t === 'bigtree' ? 44 : t === 'rockmass' ? 36 : 26;
        if (G.nodes.some((n) => Math.abs(n.x - p.x) < half + 62 && p.y > n.y - 100 && p.y - reach < n.y + 44)) return false;
        if (roadPts.some((q) => Math.abs(q.x - p.x) < half + 16 && q.y > p.y - reach && q.y < p.y + 16)) return false;
        if (near(trees, p, minSpace)) return false;
      }
      const o = { ...p, t, snow: !!BI.snow, rk: BI.rock, fern: BI.fern, fruit: !!BI.fruit, s: Math.round(((t === 'bigtree' ? 1.0 : 0.85) + R() * 0.5) / 0.15) * 0.15, v: (R() * 2) | 0, pal: palette[(R() * palette.length) | 0] };
      if (big) trees.push(o);
      if (t === 'tree' || t === 'bigtree' || t === 'pine' || t === 'palm') { this.treeList.push(o); return true; } // se dibujan aparte, con balanceo
      props.push(o); return true;
    };
    for (let i = 0; i < 3400; i++) tryAdd({ x: 6 + R() * (W - 12), y: 14 + R() * (H - 14) }, BI.mix, 54);
    for (let i = 0; i < 900; i++) { // marco: bosque y rocas densos en los bordes
      const side = (R() * 4) | 0, d = R() * 70, p = side === 0 ? { x: R() * W, y: 18 + d * 0.8 } : side === 1 ? { x: R() * W, y: H - 6 - d * 0.7 } : side === 2 ? { x: 6 + d, y: R() * H } : { x: W - 6 - d, y: R() * H };
      tryAdd(p, BI.edge, 30);
    }
    for (let i = 0; i < 260; i++) { // juncos en las orillas
      const p = { x: R() * W, y: R() * H }, a = R() * 6.28;
      if (!this.isLand(p.x, p.y) || this.isLand(p.x + Math.cos(a) * 34, p.y + Math.sin(a) * 34) || near(roadPts, p, 22)) continue;
      if (BI.snow || this.biomeId === 'desierto') { props.push({ ...p, t: 'rock', rk: BI.rock, s: 0.8 + R() * 0.6, pal: palette[0] }); continue; }
      props.push({ ...p, t: 'reed', fern: BI.fern, s: 0.8 + R() * 0.5, pal: palette[0] });
    }
    props.sort((a, b) => a.y - b.y); this.treeList.sort((a, b) => a.y - b.y);
    for (const p of props) Art.prop(c, p);
    c.restore();
    this.land = L;
    // Capa base fusionada (agua + tierra + viñeta): un solo blit por fotograma
    const base = mkCanvas(w, h), bc = base.getContext('2d');
    if (isl) { // mar debajo, olas animadas encima, y las islas por delante
      bc.drawImage(wa, 0, 0); this.base = base;
      const top = mkCanvas(w, h), tc = top.getContext('2d'); tc.drawImage(L, 0, 0); tc.scale(k, k);
      const vg2 = tc.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); vg2.addColorStop(0, 'rgba(0,0,0,0)'); vg2.addColorStop(1, 'rgba(0,10,30,0.32)'); tc.fillStyle = vg2; tc.fillRect(0, 0, W, H);
      this.top = top; const P = new Path2D(); P.rect(0, 0, W, H); this.riverClip = P; return;
    }
    this.top = null;
    bc.drawImage(wa, 0, 0); bc.drawImage(L, 0, 0);
    bc.scale(k, k); const vg = bc.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,30,0.32)');
    bc.fillStyle = vg; bc.fillRect(0, 0, W, H);
    this.base = base; this.riverClip = this.makeRiverClip();
  },
  makeRiverClip() { // región del agua: la animación solo se dibuja ahí
    const P = new Path2D(), hw = 26;
    for (const r of this.rivers) {
      const A = [], B = [];
      for (let i = 0; i < r.length; i++) {
        const p = r[Math.max(0, i - 1)], q = r[Math.min(r.length - 1, i + 1)]; let dx = q.x - p.x, dy = q.y - p.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        A.push([r[i].x - dy * hw, r[i].y + dx * hw]); B.push([r[i].x + dy * hw, r[i].y - dx * hw]);
      }
      P.moveTo(A[0][0], A[0][1]); for (const p of A) P.lineTo(p[0], p[1]); for (let i = B.length - 1; i >= 0; i--) P.lineTo(B[i][0], B[i][1]); P.closePath();
    }
    for (const p of this.ponds) { P.moveTo(p.x + p.r * 0.75, p.y); P.arc(p.x, p.y, p.r * 0.75, 0, 6.2832); }
    return P;
  },
  drawBase(c, t, W, H, low) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.base, 0, 0);
    c.setTransform(this.K, 0, 0, this.K, 0, 0); c.save(); c.clip(this.riverClip);
    c.lineWidth = 2; c.lineCap = 'round';
    const nw = this.isl ? (low ? 22 : 70) : low ? 10 : 30;
    for (let i = 0; i < nw; i++) {
      const bx = (i * 173.7) % W, by = (i * 97.3) % H, x = (bx + t * (8 + (i % 5) * 2)) % (W + 80) - 40, a = 0.12 + 0.12 * Math.sin(t * 1.3 + i);
      c.strokeStyle = `rgba(${this.bi.wave || '255,255,255'},${a})`; c.beginPath(); c.moveTo(x, by); c.quadraticCurveTo(x + 10, by - 4, x + 20, by); c.quadraticCurveTo(x + 30, by + 4, x + 40, by); c.stroke();
    }
    this.drawFlow(c, t);
    if (this.isl) { // destellos del sol y barcos, siempre por detrás de las islas
      for (let i = 0; i < (low ? 8 : 26); i++) { const gx = (i * 211.3) % W, gy = (i * 131.9 + 40) % H, a = Math.max(0, Math.sin(t * 1.7 + i * 2.1)); if (a > 0.4) { c.fillStyle = `rgba(255,255,255,${a * 0.7})`; c.fillRect(gx - 3, gy, 6, 1.4); c.fillRect(gx - 0.7, gy - 2.4, 1.4, 5.2); } }
      for (const l of this.boatLines || []) { const x = (((t * 9 * l.dir + l.ph * W) % (W + 160)) + W + 160) % (W + 160) - 80; this.drawBoat(c, x, l.y, l.dir, l.c, t); }
    }
    c.restore();
    if (this.top) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.top, 0, 0); }
    this.drawTrees(c, t, low);
  },

  // Árboles dinámicos: cada uno se pinta una vez en un sprite y se dibuja cada fotograma con un balanceo suave
  treeSprite(p) {
    const key = [p.t, p.pal[1], p.s, p.v, p.fruit ? 1 : 0, p.snow ? 1 : 0].join('|');
    this.treeSp = this.treeSp || {};
    if (this.treeSp[key]) return this.treeSp[key];
    const s = p.s, k = this.K, big = p.t === 'bigtree';
    const hw = (p.t === 'pine' ? 24 : p.t === 'palm' ? 44 : big ? 62 : 40) * s, up = (p.t === 'pine' ? 74 : p.t === 'palm' ? 64 : big ? 108 : 70) * s, dn = 12;
    const cv2 = mkCanvas(Math.ceil(2 * hw * k), Math.ceil((up + dn) * k)), c = cv2.getContext('2d');
    c.scale(k, k); c.translate(hw, up);
    if (p.t === 'tree' || p.t === 'bigtree') this.drawLeafy(c, p, big);
    else this.prop(c, { ...p, x: 0, y: 0 });
    return (this.treeSp[key] = { cv: cv2, hw, up });
  },
  drawLeafy(c, p, big) {
    const s = p.s * (big ? 0.82 : 1), rnd = rng(p.v * 977 + 31), pal = p.pal;
    const R0 = (big ? 40 : 25) * s, th = (big ? 30 : 17) * s, cy = -th - R0 * 0.55, N = big ? 17 : 11;
    c.fillStyle = '#0000003a'; c.beginPath(); c.ellipse(4 * s, 2, R0 * 0.95, R0 * 0.28, 0, 0, 7); c.fill();
    // tronco con raíces, corteza y dos ramas hacia la copa
    const tw = (big ? 7 : 4.2) * s;
    c.fillStyle = lg(c, -tw, 0, tw, 0, '#8a5c2e', '#3e220e'); c.strokeStyle = '#25140a'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-tw * 1.9, 3); c.quadraticCurveTo(-tw * 0.7, -2, -tw * 0.8, -th); c.lineTo(tw * 0.8, -th); c.quadraticCurveTo(tw * 0.7, -2, tw * 1.9, 3); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#25140a55'; c.lineWidth = 0.8; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(i * tw * 0.45, -2); c.lineTo(i * tw * 0.35, -th * 0.9); } c.stroke();
    c.strokeStyle = '#4a2c14'; c.lineWidth = tw * 0.45; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -th * 0.7); c.lineTo(-R0 * 0.45, cy + R0 * 0.1); c.moveTo(0, -th * 0.8); c.lineTo(R0 * 0.4, cy + R0 * 0.2); c.stroke();
    // copa: lóbulos irregulares en tres capas (sombra, color, luz)
    const lobes = [];
    for (let i = 0; i < N; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R0 * 0.78; lobes.push({ x: Math.cos(a) * d * 1.2, y: cy + Math.sin(a) * d * 0.78, r: R0 * (0.3 + rnd() * 0.2) }); }
    lobes.sort((a, b) => a.y - b.y);
    c.fillStyle = shade(pal[0], -0.35); for (const l of lobes) { c.beginPath(); c.arc(l.x + 1, l.y + 1.5, l.r + 1.6, 0, 7); c.fill(); }
    for (const l of lobes) { c.fillStyle = lg(c, l.x - l.r, l.y - l.r, l.x + l.r * 0.8, l.y + l.r, pal[1], pal[0]); c.beginPath(); c.arc(l.x, l.y, l.r, 0, 7); c.fill(); }
    for (const l of lobes) if (l.y < cy + R0 * 0.25) { const gr = c.createRadialGradient(l.x - l.r * 0.35, l.y - l.r * 0.4, 1, l.x - l.r * 0.2, l.y - l.r * 0.25, l.r * 0.8); gr.addColorStop(0, pal[2]); gr.addColorStop(1, pal[2] + '00'); c.fillStyle = gr; c.beginPath(); c.arc(l.x, l.y, l.r * 0.92, 0, 7); c.fill(); }
    for (let i = 0; i < (big ? 60 : 28); i++) { // hojas sueltas
      const l = lobes[(rnd() * lobes.length) | 0], a = rnd() * 6.283, d = Math.sqrt(rnd()) * l.r * 0.85, hx = l.x + Math.cos(a) * d, hy = l.y + Math.sin(a) * d;
      c.fillStyle = rnd() < 0.5 ? pal[2] + 'aa' : shade(pal[0], -0.2) + '88'; c.beginPath(); c.ellipse(hx, hy, 2.2 * s, 1.3 * s, a, 0, 7); c.fill();
    }
    if (p.fruit) for (let i = 0; i < (big ? 7 : 3); i++) { const l = lobes[(rnd() * lobes.length) | 0]; c.fillStyle = i % 2 ? '#ffb22e' : '#ff6b3a'; c.strokeStyle = '#5a2a08'; c.lineWidth = 0.7; c.beginPath(); c.arc(l.x + (rnd() - 0.5) * l.r, l.y + rnd() * l.r * 0.6, 2.6 * s, 0, 7); c.fill(); c.stroke(); }
  },
  drawTrees(c, t, low) {
    const K = this.K, list = this.treeList || [];
    for (const p of list) {
      const sp = p._sp || (p._sp = this.treeSprite(p));
      const amp = p.t === 'palm' ? 0.05 : p.t === 'pine' ? 0.022 : 0.032;
      const sw = low ? 0 : (Math.sin(t * 1.15 + p.x * 0.011 + p.y * 0.017) * 0.6 + Math.sin(t * 2.4 + p.x * 0.031) * 0.25) * amp;
      c.setTransform(K, 0, -sw * K, K, p.x * K, p.y * K);
      c.drawImage(sp.cv, -sp.hw, -sp.up, sp.cv.width / K, sp.cv.height / K);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  },

  riverPts(R, nodes, W, H, idx, start) {
    const horiz = (idx % 2 === 0) === (R() < 0.6);
    let p, tgt;
    if (horiz) { p = { x: 80 + R() * (W - 160), y: -30 }; tgt = { x: 80 + R() * (W - 160), y: H + 30 }; }
    else { p = { x: -30, y: 80 + R() * (H - 160) }; tgt = { x: W + 30, y: 80 + R() * (H - 160) }; }
    if (start) { p = { x: start.x, y: start.y }; tgt = R() < 0.5 ? { x: -30, y: 80 + R() * (H - 160) } : { x: W + 30, y: 80 + R() * (H - 160) }; }
    const pts = [p]; let ang = start ? Math.PI / 2 : Math.atan2(tgt.y - p.y, tgt.x - p.x);
    for (let i = 0; i < 160 && Math.hypot(tgt.x - p.x, tgt.y - p.y) > 24; i++) {
      let d = Math.atan2(tgt.y - p.y, tgt.x - p.x) - ang; d = Math.atan2(Math.sin(d), Math.cos(d));
      ang += d * 0.14 + (R() - 0.5) * 0.28;
      let nx = p.x + Math.cos(ang) * 22, ny = p.y + Math.sin(ang) * 22;
      for (const n of nodes) { // los edificios nunca quedan en el agua
        const dd = Math.hypot(nx - n.x, ny - (n.y + 6));
        if (dd < 90) { const f = 90 / (dd || 1); nx = n.x + (nx - n.x) * f; ny = n.y + 6 + (ny - n.y - 6) * f; }
      }
      p = { x: nx, y: ny }; pts.push(p);
    }
    pts.push(tgt);
    return pts;
  },
  riverPath(pts) {
    const P = new Path2D(); P.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) P.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    P.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    return P;
  },
  findBridgesSea(G) { // caminos que cruzan el mar entre islas
    const out = [], N = 60;
    for (const [a, b] of G.edges) {
      const pts = []; for (let i = 0; i <= N; i++) { const p = edgePoint(G.nodes, a, b, i / N); pts.push({ x: p.x, y: p.y + 8 }); }
      let s = -1;
      for (let i = 0; i <= N; i++) {
        const wet = !this.isLand(pts[i].x, pts[i].y);
        if (wet && s < 0) s = i;
        if (s >= 0 && (!wet || i === N)) {
          const A = pts[Math.max(0, s - 1)], B = pts[Math.min(N, i)];
          out.push({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, ang: Math.atan2(B.y - A.y, B.x - A.x), len: Math.hypot(B.x - A.x, B.y - A.y) + 34 }); s = -1;
        }
      }
    }
    return out;
  },
  findBridges(G) {
    const out = [], N = 14;
    for (const [a, b] of G.edges) {
      const pts = []; for (let i = 0; i <= N; i++) { const p = edgePoint(G.nodes, a, b, i / N); pts.push({ x: p.x, y: p.y + 8 }); }
      for (let e = 0; e < N; e++) for (const r of this.rivers) for (let i = 0; i < r.length - 1; i++) {
        const A = pts[e], B = pts[e + 1], p = r[i], q = r[i + 1], d1x = B.x - A.x, d1y = B.y - A.y, d2x = q.x - p.x, d2y = q.y - p.y;
        const den = d1x * d2y - d1y * d2x; if (Math.abs(den) < 1e-6) continue;
        const t = ((p.x - A.x) * d2y - (p.y - A.y) * d2x) / den, u = ((p.x - A.x) * d1y - (p.y - A.y) * d1x) / den;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const f = (e + t) / N; if (f < 0.08 || f > 0.92) continue;
        const x = A.x + d1x * t, y = A.y + d1y * t;
        if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 40)) continue;
        out.push({ x, y, ang: Math.atan2(d1y, d1x) });
      }
    }
    return out;
  },
  bridge(c, br, len) {
    const wd = 30;
    c.save(); c.translate(br.x, br.y); c.rotate(br.ang);
    c.fillStyle = '#0a2a4a55'; c.fillRect(-len / 2 + 2, -wd / 2 + 9, len, wd);          // sombra en el agua
    for (let x = -len / 2; x < len / 2; x += 7) {                                       // tablones
      c.fillStyle = (x / 7) & 1 ? '#b8854e' : '#a5733f'; c.fillRect(x, -wd / 2, 7, wd);
      c.strokeStyle = '#5a3a1a'; c.lineWidth = 0.8; c.strokeRect(x, -wd / 2, 7, wd);
    }
    c.strokeStyle = '#4a2f16'; c.lineWidth = 3.2;                                        // barandas
    for (const y of [-wd / 2, wd / 2]) { c.beginPath(); c.moveTo(-len / 2, y); c.lineTo(len / 2, y); c.stroke(); }
    c.fillStyle = '#6b4423'; c.strokeStyle = '#2a1a08'; c.lineWidth = 1;
    for (let x = -len / 2 + 3; x <= len / 2; x += 22) for (const y of [-wd / 2, wd / 2]) { c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); c.stroke(); }
    c.restore();
  },

  prop(c, p) {
    const { x, y, s } = p;
    const shadow = (rx, ry) => { c.fillStyle = '#0000003a'; c.beginPath(); c.ellipse(x + 3 * s, y + 2, rx * s, ry * s, 0, 0, 7); c.fill(); };
    const ball = (bx, by, r, pal) => { const gr = c.createRadialGradient(bx - r * 0.3, by - r * 0.4, r * 0.1, bx, by, r); gr.addColorStop(0, pal[2]); gr.addColorStop(0.55, pal[1]); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill(); };
    switch (p.t) {
      case 'tree': {
        shadow(17, 6);
        c.fillStyle = lg(c, x - 4 * s, 0, x + 4 * s, 0, '#7a4e26', '#43260f');
        c.beginPath(); c.moveTo(x - 4 * s, y + 2); c.lineTo(x - 2.4 * s, y - 18 * s); c.lineTo(x + 2.4 * s, y - 18 * s); c.lineTo(x + 4 * s, y + 2); c.fill();
        for (const [dx, dy, r] of [[0, -30, 16], [-12, -22, 13], [12, -22, 13], [-6, -39, 12], [7, -37, 12], [0, -25, 14]]) ball(x + dx * s, y + dy * s, r * s, p.pal);
        c.fillStyle = p.pal[2] + '99'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + (-12 + i * 6) * s, y + (-40 + (i % 2) * 8) * s, 2.2 * s, 0, 7); c.fill(); }
        break;
      }
      case 'bigtree': {
        shadow(30, 9);
        c.fillStyle = lg(c, x - 12 * s, 0, x + 12 * s, 0, '#8a5a2a', '#3e220e'); c.strokeStyle = '#2a1608'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(x - 14 * s, y + 3); c.quadraticCurveTo(x - 5 * s, y - 4 * s, x - 6 * s, y - 28 * s); c.lineTo(x + 6 * s, y - 28 * s); c.quadraticCurveTo(x + 5 * s, y - 4 * s, x + 14 * s, y + 3); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = '#2a160866'; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(x + i * 3 * s, y - 2); c.lineTo(x + i * 2 * s, y - 24 * s); } c.stroke();
        for (const [dx, dy, r] of [[0, -58, 26], [-26, -46, 20], [26, -46, 20], [-14, -70, 19], [16, -68, 19], [0, -46, 22]]) ball(x + dx * s, y + dy * s, r * s, p.pal);
        if (p.fruit) for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffb22e' : '#ff6b3a'; c.strokeStyle = '#5a2a08'; c.lineWidth = 0.8; c.beginPath(); c.arc(x + Math.sin(i * 2.3) * 30 * s, y + (-48 + Math.cos(i * 1.7) * 18) * s, 3.4 * s, 0, 7); c.fill(); c.stroke(); }
        break;
      }
      case 'pine': {
        shadow(14, 5);
        c.fillStyle = '#5a3a1c'; c.fillRect(x - 2 * s, y - 6 * s, 4 * s, 8 * s);
        for (let i = 0; i < 4; i++) {
          const yy = y - 4 * s - i * 9 * s, ww = (17 - i * 3.6) * s;
          c.fillStyle = lg(c, x - ww, yy, x + ww, yy, shade(p.pal[1], -0.1), shade(p.pal[0], -0.3));
          c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x, yy - 15 * s); c.lineTo(x + ww, yy); c.closePath(); c.fill();
          if (p.snow) { c.fillStyle = '#f4f9ff'; c.beginPath(); c.moveTo(x - ww * 0.62, yy - 6 * s); c.lineTo(x, yy - 15 * s); c.lineTo(x + ww * 0.62, yy - 6 * s); c.quadraticCurveTo(x, yy - 2 * s, x - ww * 0.62, yy - 6 * s); c.fill(); }
        }
        break;
      }
      case 'fern': case 'grass': {
        const n = p.t === 'fern' ? 8 : 10;
        c.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i - (n - 1) / 2) * (p.t === 'fern' ? 0.4 : 0.26), len = ((p.t === 'fern' ? 15 : 11) + ((i * 7) % 5)) * s;
          c.strokeStyle = p.fern[i % 2]; c.lineWidth = (p.t === 'fern' ? 2.6 : 1.8) * Math.min(1.2, s);
          c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.9, x + Math.cos(a) * len, y + Math.sin(a) * len * 0.7 + len * 0.15); c.stroke();
        }
        break;
      }
      case 'mush': {
        c.fillStyle = '#f2e8d0'; c.fillRect(x - 1.5 * s, y - 5 * s, 3 * s, 5 * s);
        c.fillStyle = '#d8452e'; c.beginPath(); c.ellipse(x, y - 6 * s, 6 * s, 4 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#fff'; for (const dx of [-3, 0, 3]) { c.beginPath(); c.arc(x + dx * s, y - 7.5 * s, 0.9 * s, 0, 7); c.fill(); }
        break;
      }
      case 'bush': {
        shadow(13, 4.5);
        for (const [dx, dy, r] of [[-7, -4, 6.5], [7, -4, 6.5], [0, -8, 7.5], [-3, -3, 6], [4, -2, 6]]) ball(x + dx * s, y + dy * s, r * s, p.pal);
        break;
      }
      case 'rock': {
        shadow(12, 4);
        c.fillStyle = lg(c, x - 10, y - 14, x + 10, y, p.rk[0], p.rk[1]); c.strokeStyle = '#3a352e'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x - 11 * s, y); c.lineTo(x - 7 * s, y - 11 * s); c.lineTo(x + 3 * s, y - 14 * s); c.lineTo(x + 11 * s, y - 4 * s); c.lineTo(x + 9 * s, y); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffffff55'; c.beginPath(); c.moveTo(x - 7 * s, y - 11 * s); c.lineTo(x + 3 * s, y - 14 * s); c.lineTo(x - 1 * s, y - 7 * s); c.closePath(); c.fill();
        break;
      }
      case 'rockmass': {
        shadow(34, 9);
        for (const [dx, dy, r] of [[-18, 0, 13], [10, -1, 17], [-3, -12, 13], [24, 2, 10], [-28, 3, 9], [6, -22, 9]]) {
          c.fillStyle = lg(c, x + dx - r, y + dy - r * 1.3, x + dx + r, y + dy, p.rk[0], p.rk[1]); c.strokeStyle = '#3a352e'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(x + (dx - r) * s, y + dy * s); c.lineTo(x + (dx - r * 0.6) * s, y + (dy - r * 1.1) * s); c.lineTo(x + (dx + r * 0.2) * s, y + (dy - r * 1.4) * s); c.lineTo(x + (dx + r * 0.9) * s, y + (dy - r * 0.6) * s); c.lineTo(x + (dx + r) * s, y + dy * s); c.closePath(); c.fill(); c.stroke();
          c.fillStyle = '#ffffff44'; c.beginPath(); c.moveTo(x + (dx - r * 0.6) * s, y + (dy - r * 1.1) * s); c.lineTo(x + (dx + r * 0.2) * s, y + (dy - r * 1.4) * s); c.lineTo(x + (dx - r * 0.2) * s, y + (dy - r * 0.5) * s); c.closePath(); c.fill();
        }
        if (p.snow) { c.fillStyle = '#f4f9ff'; for (const [dx, r] of [[-3, 9], [10, 11]]) { c.beginPath(); c.ellipse(x + dx * s, y - 22 * s, r * s, 3.5 * s, 0, 0, 7); c.fill(); } }
        break;
      }
      case 'reed': {
        c.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const hh = (12 + (i * 5) % 9) * s, dx = (i - 2.5) * 2.6 * s;
          c.strokeStyle = '#3f7a2e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + dx, y); c.quadraticCurveTo(x + dx + 2, y - hh * 0.6, x + dx + (i % 2 ? 3 : -3), y - hh); c.stroke();
          if (i % 2 === 0) { c.fillStyle = '#6b3f1c'; c.beginPath(); c.ellipse(x + dx + (i % 2 ? 3 : -3), y - hh, 1.6, 4, 0, 0, 7); c.fill(); }
        }
        break;
      }
      case 'cactus': {
        shadow(11, 4);
        c.fillStyle = lg(c, x - 5, 0, x + 5, 0, '#5aa04a', '#2f6e32'); c.strokeStyle = '#1f4a22'; c.lineWidth = 1;
        c.beginPath(); c.roundRect(x - 4 * s, y - 28 * s, 8 * s, 30 * s, 4 * s); c.fill(); c.stroke();
        c.beginPath(); c.roundRect(x - 13 * s, y - 20 * s, 6 * s, 14 * s, 3 * s); c.fill(); c.stroke(); c.fillRect(x - 13 * s, y - 8 * s, 10 * s, 5 * s);
        c.beginPath(); c.roundRect(x + 7 * s, y - 24 * s, 6 * s, 14 * s, 3 * s); c.fill(); c.stroke(); c.fillRect(x + 1 * s, y - 12 * s, 10 * s, 5 * s);
        break;
      }
      case 'palm': {
        shadow(16, 5);
        c.strokeStyle = '#7a5226'; c.lineWidth = 4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5 * s, y - 16 * s, x + 2 * s, y - 32 * s); c.stroke();
        c.fillStyle = '#3f9a3a'; c.strokeStyle = '#1f5a22'; c.lineWidth = 1;
        for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.6; c.beginPath(); c.moveTo(x + 2 * s, y - 32 * s); c.quadraticCurveTo(x + 2 * s + Math.cos(a) * 14 * s, y - 32 * s + Math.sin(a) * 14 * s - 6 * s, x + 2 * s + Math.cos(a) * 25 * s, y - 32 * s + Math.sin(a) * 18 * s + 8 * s); c.quadraticCurveTo(x + 2 * s + Math.cos(a) * 14 * s, y - 32 * s + Math.sin(a) * 14 * s + 2 * s, x + 2 * s, y - 32 * s); c.fill(); c.stroke(); }
        break;
      }
      case 'dead': {
        c.strokeStyle = p.snow ? '#4a3a2c' : '#6a4a2a'; c.lineWidth = 3 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 24 * s); c.moveTo(x, y - 12 * s); c.lineTo(x - 9 * s, y - 22 * s); c.moveTo(x, y - 17 * s); c.lineTo(x + 8 * s, y - 27 * s); c.stroke();
        if (p.snow) { c.strokeStyle = '#f4f9ff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 3, y - 24 * s); c.lineTo(x + 3, y - 24 * s); c.stroke(); }
        break;
      }
      default: { // flor
        const cols = ['#ff6b8a', '#ffd84a', '#ffffff', '#9a7bff', '#ff9a3c'];
        for (let i = 0; i < 9; i++) {
          const fx = x + ((i * 7) % 15 - 7) * s, fy = y - ((i * 5) % 6) * s;
          c.strokeStyle = '#2f7a2e'; c.lineWidth = 1; c.beginPath(); c.moveTo(fx, fy + 4); c.lineTo(fx, fy); c.stroke();
          c.fillStyle = cols[(i + ((x * 7) | 0)) % 5]; c.beginPath(); c.arc(fx, fy - 1, 2.2 * s, 0, 7); c.fill();
        }
      }
    }
  },
  cliffFall(c, x, y, BI) { // acantilado de estratos del que cae la cascada
    c.save(); c.lineJoin = 'round';
    const rk = BI.rock;
    // poza de arriba (el río llega al borde)
    c.fillStyle = lg(c, x, y - 72, x, y - 54, shade(BI.water[0], 0.25), BI.water[0]); c.beginPath(); c.ellipse(x, y - 60, 24, 7, 0, 0, 7); c.fill();
    c.fillStyle = lg(c, x - 52, y - 56, x + 52, y, shade(rk[0], 0.12), rk[1]); c.strokeStyle = '#2f2a24'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 56, y - 2); c.lineTo(x - 50, y - 30); c.lineTo(x - 38, y - 52); c.lineTo(x - 22, y - 62); c.lineTo(x + 2, y - 64); c.lineTo(x + 26, y - 60); c.lineTo(x + 44, y - 48); c.lineTo(x + 54, y - 26); c.lineTo(x + 56, y - 2); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#0003'; c.lineWidth = 1.2; // estratos y grietas
    for (const yy of [-16, -30, -44]) { c.beginPath(); c.moveTo(x - 52 + Math.abs(yy) * 0.2, y + yy); c.quadraticCurveTo(x, y + yy - 4, x + 52 - Math.abs(yy) * 0.2, y + yy + 1); c.stroke(); }
    for (const [a, b, d, e] of [[-44, -34, -38, -8], [-26, -56, -30, -30], [30, -54, 36, -26], [46, -30, 42, -6]]) { c.beginPath(); c.moveTo(x + a, y + b); c.lineTo(x + d, y + e); c.stroke(); }
    c.fillStyle = '#ffffff22'; c.beginPath(); c.moveTo(x - 38, y - 52); c.lineTo(x - 22, y - 62); c.lineTo(x - 28, y - 40); c.closePath(); c.fill();
    c.fillStyle = BI.snow ? '#f4f9ff' : shade(BI.grass, -0.05); // hierba / nieve en la cima y musgo
    c.beginPath(); c.moveTo(x - 38, y - 52); c.quadraticCurveTo(x - 22, y - 70, x + 2, y - 64); c.quadraticCurveTo(x + 28, y - 62, x + 44, y - 48); c.lineTo(x + 38, y - 45); c.quadraticCurveTo(x + 6, y - 56, x - 32, y - 44); c.closePath(); c.fill();
    if (!BI.snow) { c.fillStyle = '#3f7a3066'; for (const [a, b, r] of [[-44, -14, 7], [-36, -6, 5], [42, -12, 6], [48, -4, 4]]) { c.beginPath(); c.ellipse(x + a, y + b, r, r * 0.6, 0, 0, 7); c.fill(); } }
    // cuerpo de la cascada: curva suave en el borde y ancho creciente
    const g = c.createLinearGradient(0, y - 62, 0, y); g.addColorStop(0, shade(BI.water[0], 0.35)); g.addColorStop(0.5, BI.water[0]); g.addColorStop(1, shade(BI.water[0], 0.15));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 14, y - 61); c.quadraticCurveTo(x - 17, y - 30, x - 20, y - 2); c.lineTo(x + 20, y - 2); c.quadraticCurveTo(x + 17, y - 30, x + 14, y - 61); c.quadraticCurveTo(x, y - 57, x - 14, y - 61); c.fill();
    c.fillStyle = '#0a2a4a33'; c.beginPath(); c.ellipse(x, y + 2, 34, 8, 0, 0, 7); c.fill(); // sombra de la poza
    c.restore();
  },
  drawFalls(c, t) { // cascada animada: hilos de agua, niebla, ondas y salpicaduras
    if (!this.spring) return;
    const { x, y } = this.spring;
    c.setTransform(this.K, 0, 0, this.K, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round';
    for (let j = 0; j < 11; j++) { // hilos con ondulación lateral, anchos y velocidades distintos
      const fx = -15 + j * 3, sp = 60 + (j * 37 % 50), w = 1.6 + (j % 3) * 0.9;
      c.setLineDash([10 + (j % 4) * 5, 8 + (j % 3) * 6]); c.lineDashOffset = -t * sp - j * 9;
      c.strokeStyle = `rgba(255,255,255,${0.4 + 0.3 * ((j + 1) % 3) / 2})`; c.lineWidth = w;
      c.beginPath();
      for (let s = 0; s <= 10; s++) { const yy = y - 61 + s * 6, k = s / 10, px = x + fx * (0.7 + 0.3 * k) + Math.sin(t * 3 + j + s * 0.6) * (0.6 + k); s ? c.lineTo(px, yy) : c.moveTo(px, yy); }
      c.stroke();
    }
    c.setLineDash([]);
    const lip = 0.5 + 0.5 * Math.sin(t * 4); c.strokeStyle = `rgba(255,255,255,${0.5 + 0.2 * lip})`; c.lineWidth = 2.4; // espuma en el borde superior
    c.beginPath(); c.moveTo(x - 14, y - 61); c.quadraticCurveTo(x, y - 56, x + 14, y - 61); c.stroke();
    for (let i = 0; i < 3; i++) { const u = (t * 0.45 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - u)})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y + 1, 12 + u * 30, 3 + u * 8, 0, 0, 7); c.stroke(); } // ondas en la poza
    const pu = 0.5 + 0.5 * Math.sin(t * 6); c.fillStyle = `rgba(255,255,255,${0.6 + 0.2 * pu})`; c.beginPath(); c.ellipse(x, y - 1, 19 + pu * 3, 5 + pu * 1.5, 0, 0, 7); c.fill();
    for (let i = 0; i < 9; i++) { const u = (t * 0.6 + i * 0.37) % 1, sd = (i % 2 ? 1 : -1), px = x + sd * (6 + u * 26 + (i % 3) * 3), py = y - 6 - Math.sin(u * Math.PI) * (12 + (i % 3) * 5); c.fillStyle = `rgba(255,255,255,${0.7 * (1 - u)})`; c.beginPath(); c.arc(px, py, 1.4, 0, 7); c.fill(); } // gotas
    for (let i = 0; i < 9; i++) { const u = (t * 0.32 + i / 9) % 1; c.fillStyle = `rgba(255,255,255,${0.26 * Math.sin(u * Math.PI)})`; c.beginPath(); c.arc(x + Math.sin(i * 2.7) * 18 + u * 8, y - 6 - u * 34, 6 + u * 12, 0, 7); c.fill(); } // niebla
  },
  drawAmbient(c, t, W, H) { // clima / vida según el bioma
    c.setTransform(this.K, 0, 0, this.K, 0, 0);
    const b = this.biomeId;
    if (b === 'nieve') {
      c.fillStyle = '#fff';
      for (let i = 0; i < 70; i++) { c.globalAlpha = 0.5 + (i % 4) * 0.12; c.beginPath(); c.arc((i * 137.5 + t * (9 + (i % 7)) + Math.sin(t * 0.8 + i) * 14) % W, (i * 91.3 + t * (24 + (i % 5) * 7)) % H, 1.2 + (i % 3) * 0.7, 0, 7); c.fill(); }
    } else if (b === 'otono') {
      const cols = ['#d6652a', '#e0a22e', '#bf4a26', '#f2c456'];
      for (let i = 0; i < 26; i++) { const x = (i * 211 + t * (26 + i % 6 * 4)) % (W + 40) - 20, y = (i * 83 + t * (16 + i % 4 * 5) + Math.sin(t * 2 + i) * 22) % H; c.save(); c.translate(x, y); c.rotate(t * 2 + i); c.globalAlpha = 0.85; c.fillStyle = cols[i % 4]; c.beginPath(); c.ellipse(0, 0, 4, 2, 0, 0, 7); c.fill(); c.restore(); }
    } else if (b === 'volcan') { // brasas que suben y humo
      for (let i = 0; i < 46; i++) { const u = ((t * (0.07 + (i % 5) * 0.02) + i * 0.137) % 1), x = (i * 97 + Math.sin(t + i) * 20 + u * 40) % W, y = H - u * (H + 30); c.fillStyle = `rgba(255,${120 + (i % 4) * 30},40,${0.9 * Math.sin(u * Math.PI)})`; c.beginPath(); c.arc(x, y, 1 + (i % 3) * 0.7, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(40,30,30,0.05)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(((t * 9 + i * 330) % (W + 400)) - 200, 120 + i * 140, 190, 50, 0, 0, 7); c.fill(); }
    } else if (b === 'glaciar') {
      c.fillStyle = '#fff';
      for (let i = 0; i < 50; i++) { c.globalAlpha = 0.45 + (i % 4) * 0.12; c.beginPath(); c.arc((i * 137.5 + t * (6 + (i % 7)) + Math.sin(t * 0.8 + i) * 14) % W, (i * 91.3 + t * (20 + (i % 5) * 7)) % H, 1.1 + (i % 3) * 0.6, 0, 7); c.fill(); }
      c.globalAlpha = 1; c.fillStyle = 'rgba(190,230,255,0.07)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(((t * 12 + i * 420) % (W + 500)) - 250, 150 + i * 180, 200, 40, 0, 0, 7); c.fill(); }
    } else if (b === 'pantano') { // luciérnagas y niebla baja
      c.fillStyle = 'rgba(200,225,190,0.07)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(((t * 7 + i * 260) % (W + 400)) - 200, 90 + i * 120 + Math.sin(t * 0.4 + i) * 12, 190, 36, 0, 0, 7); c.fill(); }
      for (let i = 0; i < 22; i++) { const x = (i * 151 + Math.sin(t * 0.7 + i) * 30) % W, y = (i * 83 + Math.cos(t * 0.9 + i * 2) * 24) % H, a = Math.max(0, Math.sin(t * 2 + i * 1.9)); c.fillStyle = `rgba(230,255,120,${a * 0.9})`; c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); c.fillStyle = `rgba(230,255,120,${a * 0.18})`; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); }
    } else if (b === 'sakura') { // pétalos
      for (let i = 0; i < 34; i++) { const x = (i * 211 + t * (22 + i % 6 * 4) + Math.sin(t + i) * 14) % (W + 40) - 20, y = (i * 83 + t * (18 + i % 4 * 5)) % H; c.save(); c.translate(x, y); c.rotate(t * 1.6 + i); c.globalAlpha = 0.9; c.fillStyle = i % 3 ? '#ffc2d8' : '#ffe4ee'; c.beginPath(); c.ellipse(0, 0, 3.6, 2, 0, 0, 7); c.fill(); c.restore(); }
    } else if (b === 'desierto') {
      c.lineCap = 'round';
      for (let i = 0; i < 14; i++) { const x = (i * 173 + t * (70 + i % 5 * 20)) % (W + 160) - 80, y = (i * 97 + 40) % H; c.strokeStyle = `rgba(255,240,200,${0.1 + 0.08 * Math.sin(t + i)})`; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30, y - 6, x + 64, y); c.stroke(); }
    } else {
      for (let i = 0; i < 9; i++) { // mariposas
        const x = (i * 131 + t * 16) % (W + 40) - 20 + Math.sin(t * 1.7 + i) * 30, y = (i * 67 + 60) % (H - 120) + 40 + Math.sin(t * 2.3 + i * 2) * 26, f = Math.abs(Math.sin(t * 14 + i));
        c.fillStyle = ['#ff8ac4', '#ffe27a', '#ffffff', '#9ad0ff'][i % 4]; c.strokeStyle = '#2a1a08'; c.lineWidth = 0.6;
        for (const sgn of [-1, 1]) { c.beginPath(); c.ellipse(x + sgn * 3 * f, y, 3.4 * f + 0.6, 4, sgn * 0.5, 0, 7); c.fill(); c.stroke(); }
      }
    }
    c.globalAlpha = 1;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < (b === 'volcan' ? 0 : 3); i++) { // gaviotas
      const x = ((t * (34 + i * 7) + i * 380) % (W + 160)) - 80, y = 70 + i * 170 + Math.sin(t * 0.6 + i) * 18 + x * 0.04, f = Math.sin(t * 6 + i * 2) * 4.5;
      c.fillStyle = 'rgba(0,25,50,0.13)'; c.beginPath(); c.ellipse(x, y + 62, 8, 2.4, 0, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 10, y + f * 0.4); c.quadraticCurveTo(x - 5, y - 5 - f, x, y); c.quadraticCurveTo(x + 5, y - 5 - f, x + 10, y + f * 0.4); c.stroke();
    }
  },
  boats(W, H) { // líneas de navegación por las zonas con más agua
    const ls = [];
    for (let y = 50; y < H - 40; y += 30) { let wtr = 0; for (let x = 0; x < W; x += 20) if (!this.isLand(x, y)) wtr++; ls.push({ y, f: wtr / (W / 20) }); }
    ls.sort((a, b) => b.f - a.f);
    this.boatLines = ls.slice(0, 3).filter((l) => l.f > 0.3).map((l, i) => ({ y: l.y, dir: i % 2 ? -1 : 1, ph: i * 0.37 + 0.1, c: ['#f4ead2', '#ffd9d0', '#d8ecff'][i % 3] }));
  },
  drawBoat(c, x, y, dir, col, t) {
    c.save(); c.translate(x, y + Math.sin(t * 1.6 + x * 0.02) * 1.6); c.scale(dir, 1);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 5); c.quadraticCurveTo(-30, 7, -46, 4); c.moveTo(-12, 8); c.quadraticCurveTo(-26, 10, -38, 9); c.stroke();
    c.fillStyle = '#0003'; c.beginPath(); c.ellipse(1, 8, 16, 3, 0, 0, 7); c.fill();
    c.fillStyle = '#7a4a22'; c.strokeStyle = '#2a1a08'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-14, 0); c.lineTo(15, 0); c.lineTo(10, 7); c.lineTo(-9, 7); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#3a2410'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -22); c.stroke();
    c.fillStyle = col; c.strokeStyle = '#8a7a60'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(1.5, -21); c.quadraticCurveTo(14, -12, 12, -3); c.lineTo(1.5, -3); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-1.5, -17); c.quadraticCurveTo(-9, -10, -10, -3); c.lineTo(-1.5, -3); c.closePath(); c.fill(); c.stroke();
    c.restore();
  },
  drawWater(c, t, W, H) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.water, 0, 0);
    c.setTransform(this.K, 0, 0, this.K, 0, 0);
    c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const bx = (i * 173.7) % W, by = (i * 97.3) % H;
      const x = (bx + t * (8 + (i % 5) * 2)) % (W + 80) - 40, a = 0.1 + 0.12 * Math.sin(t * 1.3 + i);
      c.strokeStyle = `rgba(255,255,255,${a})`; c.beginPath();
      c.moveTo(x, by); c.quadraticCurveTo(x + 10, by - 4, x + 20, by); c.quadraticCurveTo(x + 30, by + 4, x + 40, by); c.stroke();
    }
    for (const l of this.boatLines || []) { const x = (((t * 9 * l.dir + l.ph * W) % (W + 160)) + W + 160) % (W + 160) - 80; this.drawBoat(c, x, l.y, l.dir, l.c, t); }
  },

  drawFlow(c, t) {
    c.setTransform(this.K, 0, 0, this.K, 0, 0); c.lineCap = 'round';
    this.rivers.forEach((r, i) => {
      const P = this.riverPath(r);
      [[2.6, 0.3, 34, -14], [1.8, 0.2, 22, -6], [3, 0.16, 15, 0], [1.6, 0.26, 28, 6], [2.2, 0.2, 19, 13]].forEach(([lw, a, sp, off], j) => {
        c.setLineDash([14 + j * 3, 26 + j * 9]); c.lineDashOffset = -t * sp * (i % 2 ? -1 : 1) + j * 19;
        c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = lw; c.translate(0, off * 0.5); c.stroke(P); c.translate(0, -off * 0.5);
      });
      c.setLineDash([]);
      for (let k = 0; k < r.length; k += 2) { // destellos del sol sobre la corriente
        const a = Math.sin(t * 2.2 + k * 1.7); if (a < 0.7) continue;
        c.fillStyle = `rgba(255,255,255,${(a - 0.7) * 2})`; c.beginPath(); c.ellipse(r[k].x + Math.sin(k * 3.1) * 12, r[k].y + Math.cos(k * 2.3) * 8, 2.4, 1, 0, 0, 7); c.fill();
      }
    });
    c.setLineDash([]);
  },

  flagPos(type, lvl) {
    if (type === 'village') return [55, 38];
    if (type === 'tower') return [55, 82 - (34 + (lvl >= 3 ? 8 : 0)) - 36];
    if (type === 'castle') return [55, 14];
    if (type === 'farm') return [68, 30];
    return [60, 24];
  },
  drawFlag(c, x, y, owner, t, s, seed = 0) {
    c.strokeStyle = '#4a3320'; c.lineWidth = 1.8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 18 * s); c.stroke();
    const top = y - 18 * s, N = 7, up = [], dn = [];
    for (let i = 0; i <= N; i++) {
      const px = x + i * 2.1 * s, w = Math.sin(t * 6 - i * 0.8 + seed * 1.7) * 1.8 * (i / N) * s;
      up.push([px, top + w + i * 0.3]); dn.push([px, top + (8 - i * 0.9) * s + w + i * 0.3]);
    }
    c.fillStyle = ROOF[owner]; c.strokeStyle = '#1b1208'; c.lineWidth = 1; c.beginPath();
    up.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    dn.reverse().forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke();
  },

  // ─── Sprites de edificios ───
  sprite(type, owner, lvl) {
    const key = type + owner + lvl;
    if (this.sprites[key]) return this.sprites[key];
    const SZ = 110, o = mkCanvas(SZ * this.K, SZ * this.K), c = o.getContext('2d');
    c.scale(this.K, this.K);
    c.fillStyle = '#0004'; c.beginPath(); c.ellipse(55, 84, 34, 10, 0, 0, 7); c.fill();
    const roof = ROOF[owner];
    ({ village: Art.village, farm: Art.farm, mine: Art.mine, tower: Art.tower, castle: Art.castle })[type].call(Art, c, roof, lvl, owner);
    return (this.sprites[key] = o);
  },
  flag(c, x, y, owner, s = 1) {
    return; // las banderas se animan en tiempo real (drawFlag)
    if (!owner) return;
    c.strokeStyle = '#4a3320'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 17 * s); c.stroke();
    c.fillStyle = ROOF[owner]; c.strokeStyle = '#1b1208'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, y - 17 * s); c.lineTo(x + 12 * s, y - 13 * s); c.lineTo(x, y - 9 * s); c.closePath(); c.fill(); c.stroke();
  },
  house(c, x, y, s, roof) {
    const w = 26 * s, h = 16 * s;
    c.strokeStyle = '#3b2814'; c.lineWidth = 1.4; c.lineJoin = 'round';
    c.fillStyle = '#8a8478'; c.fillRect(x + w * 0.22, y - h - 16 * s, 5 * s, 12 * s); // chimenea
    c.fillStyle = lg(c, x - w / 2, y - h, x + w / 2, y, '#f8ebc8', '#d3b985');
    c.beginPath(); c.rect(x - w / 2, y - h, w, h); c.fill(); c.stroke();
    c.fillStyle = '#6b4423'; c.beginPath(); c.rect(x - 2.6 * s, y - 9 * s, 5.2 * s, 9 * s); c.fill(); c.stroke();
    c.fillStyle = '#8fd4ee';
    for (const dx of [-9, 5]) { c.beginPath(); c.rect(x + dx * s, y - 13 * s, 4.5 * s, 4.5 * s); c.fill(); c.stroke(); }
    c.fillStyle = lg(c, x, y - h - 18 * s, x, y - h, shade(roof, 0.25), shade(roof, -0.2));
    c.beginPath(); c.moveTo(x - w / 2 - 5 * s, y - h + 1); c.lineTo(x, y - h - 19 * s); c.lineTo(x + w / 2 + 5 * s, y - h + 1); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#0002'; c.beginPath(); c.moveTo(x, y - h - 19 * s); c.lineTo(x + w / 2 + 5 * s, y - h + 1); c.lineTo(x, y - h + 1); c.closePath(); c.fill();
  },
  village(c, roof, lvl, owner) {
    const hs = [[55, 80, 1.15]];
    if (lvl >= 2) hs.unshift([34, 72, 0.85]);
    if (lvl >= 3) hs.unshift([78, 70, 0.85]);
    hs.sort((a, b) => a[1] - b[1]).forEach(([x, y, s]) => this.house(c, x, y, s, roof));
    this.flag(c, 55, 38, owner);
  },
  tower(c, roof, lvl, owner) {
    const tiers = lvl >= 3 ? 2 : 1;
    c.strokeStyle = '#3a3026'; c.lineWidth = 1.5; c.lineJoin = 'round';
    const base = 82, bw = 26, bh = 34 + (tiers - 1) * 8;
    c.fillStyle = lg(c, 55 - bw / 2, 0, 55 + bw / 2, 0, '#c7c0b2', '#8d8678');
    c.beginPath(); c.rect(55 - bw / 2, base - bh, bw, bh); c.fill(); c.stroke();
    c.strokeStyle = '#5a5246'; c.lineWidth = 0.8;
    for (let y = base - 6; y > base - bh; y -= 7) { c.beginPath(); c.moveTo(55 - bw / 2, y); c.lineTo(55 + bw / 2, y); c.stroke(); }
    c.fillStyle = '#2a2018'; c.beginPath(); c.rect(52, base - 12, 6, 12); c.fill();
    c.fillRect(53, base - bh + 8, 4, 9);
    const top = base - bh;
    c.strokeStyle = '#3a3026'; c.lineWidth = 1.5; c.fillStyle = '#a8a193';
    c.beginPath(); c.rect(55 - 17, top - 5, 34, 7); c.fill(); c.stroke();
    c.fillStyle = lg(c, 0, top - 36, 0, top - 4, shade(roof, 0.3), shade(roof, -0.25));
    c.beginPath(); c.moveTo(55 - 17, top - 4); c.lineTo(55, top - 38); c.lineTo(55 + 17, top - 4); c.closePath(); c.fill(); c.stroke();
    this.flag(c, 55, top - 36, owner);
  },
  castle(c, roof, lvl, owner) {
    c.lineJoin = 'round'; const st = '#3a3026';
    const wall = (x, w, top) => {
      c.fillStyle = lg(c, x, 0, x + w, 0, '#d1cabb', '#968f80'); c.strokeStyle = st; c.lineWidth = 1.5;
      c.beginPath(); c.rect(x, top, w, 82 - top); c.fill(); c.stroke();
      c.fillStyle = '#a8a193';
      for (let i = 0; i < 3; i++) { c.fillRect(x + 1 + i * (w - 6) / 2.4, top - 4, 5, 5); }
    };
    const tower = (x, w, top) => {
      wall(x, w, top);
      c.fillStyle = lg(c, 0, top - 30, 0, top, shade(roof, 0.3), shade(roof, -0.25));
      c.beginPath(); c.moveTo(x - 3, top - 3); c.lineTo(x + w / 2, top - 30); c.lineTo(x + w + 3, top - 3); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#2a2018'; c.fillRect(x + w / 2 - 1.5, top + 8, 3, 8);
    };
    if (lvl >= 3) { wall(8, 14, 54); wall(88, 14, 54); }
    wall(24, 62, 52); // muralla
    tower(14, 20, 34); tower(76, 20, 34);
    wall(40, 30, 40);
    c.fillStyle = lg(c, 0, 14, 0, 40, shade(roof, 0.3), shade(roof, -0.25)); c.strokeStyle = st;
    c.beginPath(); c.moveTo(37, 38); c.lineTo(55, 12); c.lineTo(73, 38); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#4a2f18'; c.beginPath(); c.moveTo(47, 82); c.lineTo(47, 68); c.quadraticCurveTo(55, 58, 63, 68); c.lineTo(63, 82); c.closePath(); c.fill(); c.stroke();
    this.flag(c, 55, 14, owner, 1.1);
  },
  farm(c, roof, lvl, owner) {
    c.fillStyle = '#d6b24a'; c.strokeStyle = '#8a6a1c'; c.lineWidth = 1; // campo
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(24, 76 + i * 3, 18, 3, 0, 0, 7); c.fill(); c.stroke(); }
    c.strokeStyle = '#3b2814'; c.lineWidth = 1.5; c.lineJoin = 'round';
    c.fillStyle = lg(c, 40, 0, 90, 0, '#c4573f', '#8f3a28'); c.beginPath(); c.rect(48, 48, 40, 34); c.fill(); c.stroke();
    c.fillStyle = lg(c, 0, 26, 0, 50, shade(roof, 0.25), shade(roof, -0.25));
    c.beginPath(); c.moveTo(44, 50); c.lineTo(52, 30); c.lineTo(84, 30); c.lineTo(92, 50); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#f1e2bd'; c.beginPath(); c.rect(60, 60, 16, 22); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(60, 60); c.lineTo(76, 82); c.moveTo(76, 60); c.lineTo(60, 82); c.stroke();
    c.fillStyle = '#e7c04a';
    for (const [x, y] of [[40, 82], [93, 82], ...(lvl >= 2 ? [[100, 76]] : [])]) { c.beginPath(); c.ellipse(x, y, 7, 5, 0, 0, 7); c.fill(); c.stroke(); }
    if (lvl >= 3) { c.fillStyle = '#b8b0a0'; c.beginPath(); c.rect(94, 34, 10, 30); c.fill(); c.stroke(); }
    this.flag(c, 68, 30, owner);
  },
  mine(c, roof, lvl, owner) {
    c.strokeStyle = '#3a3026'; c.lineWidth = 1.5; c.lineJoin = 'round';
    c.fillStyle = lg(c, 20, 30, 90, 84, '#b3aa98', '#6e675a');
    c.beginPath(); c.moveTo(14, 84); c.lineTo(30, 44); c.lineTo(46, 36); c.lineTo(60, 22); c.lineTo(78, 40); c.lineTo(96, 84); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#f2ece0aa'; c.beginPath(); c.moveTo(60, 22); c.lineTo(78, 40); c.lineTo(66, 38); c.closePath(); c.fill();
    c.fillStyle = '#1b130b'; c.beginPath(); c.moveTo(42, 84); c.lineTo(42, 62); c.quadraticCurveTo(55, 48, 68, 62); c.lineTo(68, 84); c.closePath(); c.fill();
    c.strokeStyle = '#7a5226'; c.lineWidth = 3; c.beginPath(); c.moveTo(41, 84); c.lineTo(41, 62); c.moveTo(69, 84); c.lineTo(69, 62); c.moveTo(41, 63); c.lineTo(69, 63); c.stroke();
    c.fillStyle = '#ffd84a'; c.strokeStyle = '#8a6a1c'; c.lineWidth = 1;
    const n = 3 + lvl * 2;
    for (let i = 0; i < n; i++) { c.beginPath(); c.arc(78 + (i % 3) * 5, 82 - ((i / 3) | 0) * 4, 3, 0, 7); c.fill(); c.stroke(); }
    c.fillStyle = '#6b4423'; c.fillRect(22, 74, 14, 8); c.fillStyle = '#222'; c.beginPath(); c.arc(25, 84, 3, 0, 7); c.arc(33, 84, 3, 0, 7); c.fill();
    this.flag(c, 60, 24, owner);
  },
};
