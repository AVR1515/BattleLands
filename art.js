'use strict';
/* Arte procedural de BattleLands: agua, isla, vegetación y edificios.
   Todo se dibuja por código (sin imágenes externas) y se cachea en canvases. */

const ROOF = ['#c9a86a', '#3b7dd8', '#e0463a', '#4cae4c', '#a35fd0'];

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

const Art = {
  K: 1, water: null, land: null, md: null, mw: 0, sprites: {},

  isLand(x, y) {
    const px = Math.round(x * this.K), py = Math.round(y * this.K);
    if (px < 0 || py < 0 || px >= this.mw || py >= this.mh) return false;
    return this.md[(py * this.mw + px) * 4 + 3] > 128;
  },

  build(G, k, W, H) {
    this.K = k; this.sprites = {};
    const w = Math.round(W * k), h = Math.round(H * k); this.mw = w; this.mh = h;
    const R = rng((G.cfg.seed || 1) * 7 + 3);

    // Agua (estática; las olas se animan aparte)
    const wa = mkCanvas(w, h), wc = wa.getContext('2d');
    wc.fillStyle = lg(wc, 0, 0, w * 0.4, h, '#2d9bd8', '#1a5fae'); wc.fillRect(0, 0, w, h);
    const vg = wc.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.7);
    vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#0a2a6666'); wc.fillStyle = vg; wc.fillRect(0, 0, w, h);
    this.water = wa;

    // Máscara de tierra
    const M = mkCanvas(w, h), m = M.getContext('2d'); m.scale(k, k); m.fillStyle = '#000'; m.strokeStyle = '#000'; m.lineCap = 'round';
    for (const n of G.nodes) blob(m, n.x, n.y, 82 + R() * 22, R);
    m.lineWidth = 62;
    for (const [a, b] of G.edges) {
      const A = G.nodes[a], B = G.nodes[b];
      m.beginPath(); m.moveTo(A.x, A.y); m.lineTo(B.x, B.y); m.stroke();
      blob(m, (A.x + B.x) / 2 + (R() - 0.5) * 20, (B.y + A.y) / 2 + (R() - 0.5) * 20, 42 + R() * 14, R);
    }
    for (let i = 0; i < 4; i++) { // islotes decorativos
      const p = { x: R() * W, y: R() * H };
      if (G.nodes.every((n) => Math.hypot(n.x - p.x, n.y - p.y) > 170)) blob(m, p.x, p.y, 28 + R() * 30, R);
    }
    // Ríos: cauces sinuosos que esquivan los edificios
    this.rivers = [];
    const nr = G.nodes.length >= 17 ? 2 : 1, RW = 54;
    for (let i = 0; i < nr; i++) this.rivers.push(this.riverPts(R, G.nodes, W, H, i));
    m.globalCompositeOperation = 'destination-out'; m.lineWidth = RW; m.lineJoin = 'round'; m.lineCap = 'round';
    for (const r of this.rivers) m.stroke(this.riverPath(r));
    m.globalCompositeOperation = 'source-over';
    this.md = m.getImageData(0, 0, w, h).data;

    // Capas de costa
    const L = mkCanvas(w, h), c = L.getContext('2d');
    [[40, 0.16], [28, 0.22], [17, 0.3]].forEach(([r, a]) => { c.globalAlpha = a; c.drawImage(tint(dilate(M, r * k), '#9ff0ee'), 0, 0); });
    c.globalAlpha = 0.7; c.drawImage(tint(dilate(M, 11 * k), '#ffffff'), 0, 0); c.globalAlpha = 1;
    c.drawImage(tint(dilate(M, 8 * k, 16, 0, 9 * k), '#6b5638'), 0, 0);   // acantilado
    c.drawImage(tint(dilate(M, 7 * k), '#ecd290'), 0, 0);                  // arena
    // Pasto
    const g = tint(M, '#6bb33d'), gc = g.getContext('2d');
    gc.globalCompositeOperation = 'source-atop';
    gc.fillStyle = lg(gc, 0, 0, w, h, '#8ccd4a55', '#2f7a2e55'); gc.fillRect(0, 0, w, h);
    gc.scale(k, k);
    for (let i = 0; i < 2600; i++) { // matas de hierba
      const x = R() * W, y = R() * H; gc.strokeStyle = R() < 0.5 ? '#9ad65a88' : '#3d8a2c88'; gc.lineWidth = 1.2;
      gc.beginPath(); gc.moveTo(x, y); gc.lineTo(x + (R() - 0.5) * 4, y - 3 - R() * 4); gc.stroke();
    }
    for (const n of G.nodes) { // claros de tierra
      const d = gc.createRadialGradient(n.x, n.y + 12, 8, n.x, n.y + 12, 70);
      d.addColorStop(0, '#b98d58ee'); d.addColorStop(0.6, '#c49a6aaa'); d.addColorStop(1, '#c49a6a00');
      gc.fillStyle = d; gc.fillRect(n.x - 80, n.y - 60, 160, 150);
    }
    c.drawImage(g, 0, 0);
    // Caminos (solo sobre tierra) y puentes donde cruzan un río
    const Rc = mkCanvas(w, h), rc = Rc.getContext('2d'); rc.scale(k, k); rc.lineCap = 'round';
    for (const [a, b] of G.edges) {
      const A = G.nodes[a], B = G.nodes[b];
      for (const [lw, col] of [[15, '#7a5a34aa'], [11, '#d9b878'], [6, '#e8cc92']]) {
        rc.strokeStyle = col; rc.lineWidth = lw; rc.beginPath(); rc.moveTo(A.x, A.y + 8); rc.lineTo(B.x, B.y + 8); rc.stroke();
      }
    }
    rc.setTransform(1, 0, 0, 1, 0, 0); rc.globalCompositeOperation = 'destination-in'; rc.drawImage(M, 0, 0);
    c.drawImage(Rc, 0, 0);
    c.save(); c.scale(k, k); c.lineCap = 'round';
    this.bridges = this.findBridges(G);
    for (const br of this.bridges) this.bridge(c, br, RW + 44);
    // Vegetación
    const props = [], palette = [['#2f8a3a', '#52b04a', '#8fdc6c'], ['#2a7a4a', '#47a06a', '#7fd49a'], ['#b5731f', '#dd9a2e', '#f2c456'], ['#3a8a2a', '#5fb53c', '#a6e46a']];
    for (let i = 0; i < 420; i++) {
      const p = { x: 20 + R() * (W - 40), y: 30 + R() * (H - 50) };
      if (!this.isLand(p.x, p.y) || !this.isLand(p.x - 14, p.y) || !this.isLand(p.x + 14, p.y) || !this.isLand(p.x, p.y + 12)) continue;
      if (G.nodes.some((n) => Math.hypot(n.x - p.x, n.y + 6 - p.y) < 52)) continue;
      if (G.edges.some(([a, b]) => segDist(p, G.nodes[a], G.nodes[b]) < 22)) continue;
      const r = R();
      props.push({ ...p, t: r < 0.5 ? 'tree' : r < 0.65 ? 'pine' : r < 0.8 ? 'bush' : r < 0.9 ? 'rock' : 'flower', s: 0.8 + R() * 0.7, pal: palette[(R() * palette.length) | 0] });
    }
    props.sort((a, b) => a.y - b.y);
    for (const p of props) Art.prop(c, p);
    c.restore();
    this.land = L;
  },

  riverPts(R, nodes, W, H, idx) {
    const horiz = (idx % 2 === 0) === (R() < 0.6);
    let p, tgt;
    if (horiz) { p = { x: 80 + R() * (W - 160), y: -30 }; tgt = { x: 80 + R() * (W - 160), y: H + 30 }; }
    else { p = { x: -30, y: 80 + R() * (H - 160) }; tgt = { x: W + 30, y: 80 + R() * (H - 160) }; }
    const pts = [p]; let ang = Math.atan2(tgt.y - p.y, tgt.x - p.x);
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
  findBridges(G) {
    const out = [];
    for (const [a, b] of G.edges) {
      const A = { x: G.nodes[a].x, y: G.nodes[a].y + 8 }, B = { x: G.nodes[b].x, y: G.nodes[b].y + 8 };
      for (const r of this.rivers) for (let i = 0; i < r.length - 1; i++) {
        const p = r[i], q = r[i + 1], d1x = B.x - A.x, d1y = B.y - A.y, d2x = q.x - p.x, d2y = q.y - p.y;
        const den = d1x * d2y - d1y * d2x; if (Math.abs(den) < 1e-6) continue;
        const t = ((p.x - A.x) * d2y - (p.y - A.y) * d2x) / den, u = ((p.x - A.x) * d1y - (p.y - A.y) * d1x) / den;
        if (t < 0.08 || t > 0.92 || u < 0 || u > 1) continue;
        const x = A.x + d1x * t, y = A.y + d1y * t;
        if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 40)) continue;
        out.push({ x, y, ang: Math.atan2(d1y, d1x) });
      }
    }
    return out;
  },
  bridge(c, br, len) {
    const wd = 24;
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
    c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x, y + 2, 12 * s, 4.5 * s, 0, 0, 7); c.fill();
    if (p.t === 'tree') {
      c.fillStyle = '#6a4423'; c.fillRect(x - 2.5 * s, y - 12 * s, 5 * s, 14 * s);
      [[0, -26, 13], [-8, -19, 10], [8, -19, 10], [0, -34, 9]].forEach(([dx, dy, r], i) => {
        const gr = c.createRadialGradient(x + dx * s - 3, y + dy * s - 4, 1, x + dx * s, y + dy * s, r * s);
        gr.addColorStop(0, p.pal[2]); gr.addColorStop(0.55, p.pal[1]); gr.addColorStop(1, p.pal[0]);
        c.fillStyle = gr; c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill();
      });
    } else if (p.t === 'pine') {
      c.fillStyle = '#5a3a1c'; c.fillRect(x - 2 * s, y - 6 * s, 4 * s, 8 * s);
      for (let i = 0; i < 3; i++) {
        const yy = y - 6 * s - i * 10 * s, ww = (16 - i * 4) * s;
        c.fillStyle = lg(c, x - ww, yy, x + ww, yy, shade(p.pal[1], -0.15), shade(p.pal[0], -0.25));
        c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x, yy - 17 * s); c.lineTo(x + ww, yy); c.closePath(); c.fill();
      }
    } else if (p.t === 'bush') {
      for (const dx of [-6, 0, 6]) { c.fillStyle = dx ? p.pal[1] : p.pal[2]; c.beginPath(); c.arc(x + dx * s, y - 5 * s, 6.5 * s, 0, 7); c.fill(); }
    } else if (p.t === 'rock') {
      c.fillStyle = lg(c, x - 10, y - 14, x + 10, y, '#b9b2a6', '#6f6a62'); c.beginPath();
      c.moveTo(x - 11 * s, y); c.lineTo(x - 7 * s, y - 11 * s); c.lineTo(x + 3 * s, y - 14 * s); c.lineTo(x + 11 * s, y - 4 * s); c.lineTo(x + 9 * s, y); c.closePath(); c.fill();
      c.strokeStyle = '#4a463f'; c.lineWidth = 1; c.stroke();
    } else {
      const cols = ['#ff6b8a', '#ffd84a', '#ffffff', '#9a7bff'];
      for (let i = 0; i < 5; i++) { c.fillStyle = cols[(x * 7 + i) % 4 | 0]; c.beginPath(); c.arc(x + (i - 2) * 4 * s, y - 2 - ((i * 5) % 4), 1.8 * s, 0, 7); c.fill(); }
    }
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
  },

  drawFlow(c, t) {
    c.setTransform(this.K, 0, 0, this.K, 0, 0); c.lineCap = 'round';
    this.rivers.forEach((r, i) => {
      const P = this.riverPath(r);
      [[2.5, 0.28, 34, 1], [1.8, 0.18, 22, -0.6]].forEach(([lw, a, sp, off], j) => {
        c.setLineDash([16, 30 + j * 14]); c.lineDashOffset = -t * sp * (i % 2 ? -1 : 1) + j * 19;
        c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = lw; c.translate(0, j * 7 - 3); c.stroke(P); c.translate(0, -(j * 7 - 3));
      });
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
