'use strict';
/* Edificios detallados de BattleLands (reemplazan los sprites simples de art.js).
   Cada sprite se dibuja en una caja de 110x110 con el suelo en y≈84 y la luz viniendo de arriba-izquierda. */
(() => {
  const rngf = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
  const INK = '#2e2418', BASE = 86;

  // ── utilidades de dibujo ──
  function ground(c, R, rx, ry, cx = 55, cy = BASE - 2) {
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
    let g = c.createRadialGradient(9, 2, rx * 0.1, 9, 2, rx * 1.05);
    g.addColorStop(0, 'rgba(20,14,6,.55)'); g.addColorStop(1, 'rgba(20,14,6,0)');
    c.fillStyle = g; c.beginPath(); c.arc(9, 2, rx * 1.05, 0, 7); c.fill();
    g = c.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx * 0.95);
    g.addColorStop(0, 'rgba(172,140,90,.9)'); g.addColorStop(0.65, 'rgba(150,120,72,.6)'); g.addColorStop(1, 'rgba(150,120,72,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx * 0.95, 0, 7); c.fill();
    c.restore();
    for (let i = 0; i < 34; i++) {
      const a = R() * 6.283, d = Math.sqrt(R()) * rx * 0.85, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * ry / rx;
      c.fillStyle = R() < 0.5 ? 'rgba(104,82,48,.55)' : 'rgba(214,190,140,.55)'; c.fillRect(x, y, 1.5, 1.1);
    }
  }
  function tuft(c, x, y, s, R, col) {
    c.strokeStyle = col; c.lineWidth = 1.1; c.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 1.2 * s, y); c.quadraticCurveTo(x + i * 1.9 * s, y - 3 * s, x + i * 2.7 * s + (R() - 0.5) * 2, y - (4 + R() * 3.5) * s); c.stroke(); }
  }
  function pebble(c, x, y, s, R) {
    c.fillStyle = shade('#9a9488', (R() - 0.5) * 0.3); c.strokeStyle = 'rgba(30,24,16,.7)'; c.lineWidth = 0.7;
    c.beginPath(); c.ellipse(x, y, 2.6 * s, 1.8 * s, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x - 0.7 * s, y - 0.6 * s, 1 * s, 0.6 * s, 0, 0, 7); c.fill();
  }
  // vegetación y piedras que cubren la línea de unión entre edificio y suelo
  function fringe(c, R, rx, n = 16, cx = 55, cy = BASE) {
    const greens = ['#4f8a2c', '#5fa035', '#3d7424', '#79b43f'];
    for (let i = 0; i < n; i++) {
      const a = (0.06 + 0.88 * (i + R() * 0.6) / n) * Math.PI, x = cx + Math.cos(a) * rx * (0.9 + R() * 0.12), y = cy + Math.sin(a) * rx * 0.2 + 1;
      const r = R();
      if (r < 0.5) tuft(c, x, y, 0.8 + R() * 0.5, R, greens[(R() * 4) | 0]);
      else if (r < 0.75) pebble(c, x, y, 0.8 + R() * 0.7, R);
      else { tuft(c, x, y, 0.7, R, greens[1]); c.fillStyle = ['#ffd84a', '#ff8fb0', '#ffffff'][(R() * 3) | 0]; c.beginPath(); c.arc(x + 1, y - 6, 1.5, 0, 7); c.fill(); }
    }
  }
  function bricks(c, x, y, w, h, base, R, bh = 5, bw = 9) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = shade(base, -0.38); c.fillRect(x, y, w, h);
    for (let r = 0, yy = y; yy < y + h; r++, yy += bh) {
      let xx = x - (r % 2 ? bw / 2 : 0) - R() * 2;
      for (; xx < x + w; xx += bw) { c.fillStyle = shade(base, (R() - 0.5) * 0.2); c.fillRect(xx + 0.5, yy + 0.5, bw - 1, bh - 1); }
    }
    c.restore();
  }
  function cyl(c, x, y, w, h, hi = 0.28, lo = 0.42) { // sombreado de cilindro (luz a la izquierda)
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, `rgba(255,255,255,${hi})`); g.addColorStop(0.3, 'rgba(255,255,255,0.05)'); g.addColorStop(0.62, 'rgba(0,0,0,0.08)'); g.addColorStop(1, `rgba(0,0,0,${lo})`);
    c.fillStyle = g; c.fillRect(x, y, w, h);
  }
  function aoBottom(c, x, y, w, h, a = 0.35) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); c.fillStyle = g; c.fillRect(x, y, w, h); }
  // tejado de tejas dentro de un trazado; col = color del dueño
  function tiles(c, pathFn, bbox, col, R, rowH = 4, tw = 6) {
    const [x0, y0, x1, y1] = bbox;
    c.save(); pathFn(); c.clip();
    c.fillStyle = shade(col, -0.42); c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.lineWidth = 0.6; c.strokeStyle = 'rgba(20,10,4,.55)';
    for (let r = 0, yy = y0; yy < y1 + rowH; r++, yy += rowH) {
      for (let xx = x0 - (r % 2 ? tw / 2 : 0) - 1; xx < x1 + tw; xx += tw) {
        c.fillStyle = shade(col, (R() - 0.5) * 0.22 + (0.1 - (yy - y0) / (y1 - y0) * 0.16));
        c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + tw, yy); c.lineTo(xx + tw, yy + rowH * 0.55); c.quadraticCurveTo(xx + tw / 2, yy + rowH * 1.6, xx, yy + rowH * 0.55); c.closePath(); c.fill(); c.stroke();
      }
    }
    c.restore();
  }
  function roofShade(c, pathFn, midX, x0, x1) { // lado izquierdo iluminado, derecho en sombra
    c.save(); pathFn(); c.clip();
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x0, 0, midX - x0, 200);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(midX, 0, x1 - midX, 200);
    c.restore();
  }
  function outline(c, pathFn, w = 1.2) { pathFn(); c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); }
  function arch(c, x, y, w, h) { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h + w / 2); c.arc(x, y - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y); c.closePath(); }
  function windowArch(c, x, y, w, h, glass = '#9fd6ec') {
    arch(c, x, y, w, h); c.fillStyle = lg(c, x, y - h, x, y, '#2c3e50', glass); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x, y - h + w / 2); c.lineTo(x, y); c.stroke();
  }
  function barrel(c, x, y, s = 1) {
    c.fillStyle = lg(c, x - 4 * s, 0, x + 4 * s, 0, '#a8763c', '#5e3d1c'); c.strokeStyle = INK; c.lineWidth = 0.9;
    c.beginPath(); c.ellipse(x, y, 4 * s, 2 * s, 0, 0, 7); c.rect(x - 4 * s, y - 7 * s, 8 * s, 7 * s); c.fill(); c.stroke();
    c.fillStyle = '#c9965a'; c.beginPath(); c.ellipse(x, y - 7 * s, 4 * s, 2 * s, 0, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = '#2a1c0e'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 4 * s, y - 4.5 * s); c.lineTo(x + 4 * s, y - 4.5 * s); c.moveTo(x - 4 * s, y - 1.5 * s); c.lineTo(x + 4 * s, y - 1.5 * s); c.stroke();
  }
  function fence(c, x0, y0, x1, y1, n, R) {
    c.strokeStyle = '#6b4a28'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x0, y0 - 5); c.lineTo(x1, y1 - 5); c.moveTo(x0, y0 - 2); c.lineTo(x1, y1 - 2); c.stroke();
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      c.fillStyle = '#a07844'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.rect(x - 1.2, y - 8 - R() * 1, 2.4, 9); c.fill(); c.stroke();
    }
  }
  function hayBale(c, x, y, s = 1) {
    c.fillStyle = lg(c, x - 6 * s, y - 8 * s, x + 6 * s, y, '#f0d36a', '#c59a2c'); c.strokeStyle = '#7a5a12'; c.lineWidth = 0.9;
    c.beginPath(); c.ellipse(x, y - 5 * s, 6.5 * s, 6 * s, 0, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(120,84,10,.7)'; c.beginPath(); c.arc(x, y - 5 * s, 4 * s, 0.4, 5.4); c.arc(x, y - 5 * s, 2 * s, 0, 4.5); c.stroke();
  }
  function sapling(c, x, y, s, R) {
    c.fillStyle = '#5a3a1c'; c.fillRect(x - 1.6 * s, y - 10 * s, 3.2 * s, 10 * s);
    const g = ['#3f7d2a', '#4f9633', '#62ab3e'];
    [[0, -18, 9], [-6, -13, 7], [6, -13, 7], [0, -24, 6]].forEach(([dx, dy, r], i) => { c.fillStyle = g[i % 3]; c.strokeStyle = 'rgba(20,40,10,.7)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); c.stroke(); });
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(x - 2 * s, y - 20 * s, 4 * s, 0, 7); c.fill();
  }
  function well(c, x, y, R) {
    bricks(c, x - 8, y - 9, 16, 9, '#a8a294', R, 3.4, 6);
    c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(x - 8, y - 9, 16, 9);
    cyl(c, x - 8, y - 9, 16, 9, 0.25, 0.35);
    c.fillStyle = '#16212b'; c.beginPath(); c.ellipse(x, y - 9, 8, 2.6, 0, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = '#6b4a28'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 7, y - 9); c.lineTo(x - 7, y - 21); c.moveTo(x + 7, y - 9); c.lineTo(x + 7, y - 21); c.stroke();
    c.fillStyle = '#8f5a30'; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - 10, y - 20); c.lineTo(x, y - 27); c.lineTo(x + 10, y - 20); c.closePath(); c.fill(); c.stroke();
  }

  // ── casa de aldea (entramado de madera) ──
  function house(c, x, y, s, roof, R, v = 0) {
    const w = 30 * s, h = 19 * s, rh = 22 * s, ov = 4.5 * s, bx = x - w / 2, ty = y - h;
    const wc = [['#f7ecd2', '#dcc698'], ['#efe0be', '#cdb180'], ['#f4e8d8', '#d8c1a4']][v % 3];
    // chimenea (detrás del tejado)
    const chx = x + w * 0.17, chy = ty - rh * 0.82;
    bricks(c, chx, chy, 5.6 * s, rh * 0.62, '#9a9084', R, 2.6, 4.2); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(chx, chy, 5.6 * s, rh * 0.62);
    c.fillStyle = '#6e665b'; c.fillRect(chx - 0.8 * s, chy - 2 * s, 7.2 * s, 2.4 * s); c.strokeRect(chx - 0.8 * s, chy - 2 * s, 7.2 * s, 2.4 * s);
    // pared
    c.fillStyle = lg(c, bx, ty, bx + w, y, wc[0], wc[1]); c.fillRect(bx, ty, w, h);
    c.strokeStyle = 'rgba(120,90,50,.25)'; c.lineWidth = 0.6; for (let i = 0; i < 6; i++) { const yy = ty + 6 * s + i * 2.4 * s; c.beginPath(); c.moveTo(bx + 1, yy); c.lineTo(bx + w - 1, yy); c.stroke(); }
    // entramado
    c.fillStyle = '#58381c';
    c.fillRect(bx, ty, 2.2 * s, h); c.fillRect(bx + w - 2.2 * s, ty, 2.2 * s, h); c.fillRect(bx, ty + 4 * s, w, 1.8 * s); c.fillRect(x - 0.9 * s, ty + 4 * s, 1.8 * s, 4 * s);
    c.strokeStyle = '#58381c'; c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(bx + 2 * s, ty + 4 * s); c.lineTo(bx + 8 * s, ty + 1 * s); c.moveTo(bx + w - 2 * s, ty + 4 * s); c.lineTo(bx + w - 8 * s, ty + 1 * s); c.stroke();
    // cimiento
    bricks(c, bx - 0.5, y - 4.2 * s, w + 1, 4.2 * s, '#8f887b', R, 2.4 * s, 5 * s);
    aoBottom(c, bx, ty + h * 0.55, w, h * 0.45, 0.18);
    c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(bx, ty, w, h);
    // puerta
    const dw = 6.8 * s, dh = 11.5 * s; arch(c, x, y - 1.2 * s, dw, dh); c.fillStyle = lg(c, x - dw / 2, 0, x + dw / 2, 0, '#8a5a30', '#5a3a1c'); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    c.strokeStyle = 'rgba(30,16,6,.6)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x, y - dh); c.lineTo(x, y - 1.2 * s); c.stroke();
    c.fillStyle = '#e8c860'; c.beginPath(); c.arc(x + 1.5 * s, y - 5.5 * s, 0.7 * s, 0, 7); c.fill();
    c.fillStyle = '#9a948a'; c.fillRect(x - dw / 2 - 1 * s, y - 1.4 * s, dw + 2 * s, 1.6 * s);
    // ventanas con postigos y jardinera
    for (const wx of [bx + 4.2 * s, bx + w - 4.2 * s - 6 * s]) {
      const wy = ty + 8 * s;
      c.fillStyle = shade(roof, -0.05); c.strokeStyle = INK; c.lineWidth = 0.8;
      c.fillRect(wx - 2.4 * s, wy, 2.4 * s, 7 * s); c.strokeRect(wx - 2.4 * s, wy, 2.4 * s, 7 * s);
      c.fillRect(wx + 6 * s, wy, 2.4 * s, 7 * s); c.strokeRect(wx + 6 * s, wy, 2.4 * s, 7 * s);
      c.fillStyle = lg(c, wx, wy, wx + 6 * s, wy + 7 * s, '#bfe8f6', '#6fb2d0'); c.fillRect(wx, wy, 6 * s, 7 * s);
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 2.5 * s, wy); c.lineTo(wx, wy + 4 * s); c.fill();
      c.strokeStyle = '#f6f0e0'; c.lineWidth = 1.1 * s; c.strokeRect(wx, wy, 6 * s, 7 * s);
      c.beginPath(); c.moveTo(wx + 3 * s, wy); c.lineTo(wx + 3 * s, wy + 7 * s); c.moveTo(wx, wy + 3.5 * s); c.lineTo(wx + 6 * s, wy + 3.5 * s); c.stroke();
      c.fillStyle = '#6b4423'; c.strokeStyle = INK; c.lineWidth = 0.7; c.fillRect(wx - 1 * s, wy + 7 * s, 8 * s, 2.2 * s); c.strokeRect(wx - 1 * s, wy + 7 * s, 8 * s, 2.2 * s);
      for (let i = 0; i < 4; i++) { c.fillStyle = ['#ff6b8a', '#ffd84a', '#ffffff', '#ff9f3a'][(i + v) % 4]; c.beginPath(); c.arc(wx + (0.5 + i * 1.75) * s, wy + 6.6 * s, 1 * s, 0, 7); c.fill(); }
    }
    // tejado
    const rp = () => { c.beginPath(); c.moveTo(bx - ov, ty + 2 * s); c.lineTo(x, ty - rh); c.lineTo(bx + w + ov, ty + 2 * s); c.closePath(); };
    tiles(c, rp, [bx - ov, ty - rh, bx + w + ov, ty + 2 * s], roof, R, 3.6 * s, 5.4 * s);
    roofShade(c, rp, x, bx - ov, bx + w + ov);
    outline(c, rp, 1.3);
    c.strokeStyle = shade(roof, -0.45); c.lineWidth = 2 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - ov, ty + 2 * s); c.lineTo(x, ty - rh); c.lineTo(bx + w + ov, ty + 2 * s); c.stroke();
    // sombra del alero sobre la pared
    const eg = c.createLinearGradient(0, ty + 2 * s, 0, ty + 6 * s); eg.addColorStop(0, 'rgba(0,0,0,.35)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = eg; c.fillRect(bx, ty + 2 * s, w, 4 * s);
    // ventana de buhardilla
    if (v === 1) { c.fillStyle = '#2c3e50'; c.beginPath(); c.arc(x, ty - rh * 0.42, 3 * s, Math.PI, 0); c.lineTo(x + 3 * s, ty - rh * 0.42 + 4 * s); c.lineTo(x - 3 * s, ty - rh * 0.42 + 4 * s); c.fill(); c.strokeStyle = '#f6f0e0'; c.lineWidth = 1; c.stroke(); }
  }

  // ── cabaña de cuento (casa): paredes redondeadas crema con base lavanda, tejado de tejas con aleros curvos ──
  const HUT_S = [0.74, 0.92, 1.0, 1.08, 1.14], HUT_H = [15, 21, 22, 24, 26];
  const hutApex = (lvl) => 82 - 17 * HUT_S[lvl - 1] - HUT_H[lvl - 1] * HUT_S[lvl - 1];
  function roofCurve(c, el, er, ey, ax, ay, sag) { // tejado cóncavo con alero levantado
    c.beginPath(); c.moveTo(el - 2, ey - 2);
    c.quadraticCurveTo(el + (ax - el) * 0.62, ey - (ey - ay) * 0.22, ax, ay);
    c.quadraticCurveTo(er - (er - ax) * 0.62, ey - (ey - ay) * 0.22, er + 2, ey - 2);
    c.quadraticCurveTo(ax, ey + sag, el - 2, ey - 2); c.closePath();
  }
  function village(c, roof, lvl, owner, R) {
    ground(c, R, 46, 15);
    const s = HUT_S[lvl - 1], x = lvl >= 4 ? 60 : 55, y = 82, w = 30 * s, h = 17 * s, bx = x - w / 2, ty = y - h;
    if (lvl >= 4) { // cobertizo lateral de tablas
      const sx = 14, sw = 22, sh = 13, st = y - sh;
      c.fillStyle = lg(c, sx, 0, sx + sw, 0, '#b98a58', '#7a5230'); c.fillRect(sx, st, sw, sh); c.strokeStyle = 'rgba(40,22,8,.5)'; c.lineWidth = 0.7;
      for (let i = sx + 3; i < sx + sw; i += 3) { c.beginPath(); c.moveTo(i, st); c.lineTo(i, y); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(sx, st, sw, sh); c.fillStyle = '#2a1a0c'; c.fillRect(sx + 6, st + 4, 8, sh - 4);
      const sp = () => { c.beginPath(); c.moveTo(sx - 4, st + 2); c.lineTo(sx + 4, st - 8); c.lineTo(sx + sw + 8, st - 4); c.lineTo(sx + sw + 4, st + 3); c.closePath(); };
      tiles(c, sp, [sx - 4, st - 8, sx + sw + 8, st + 3], roof, R, 3, 5); roofShade(c, sp, sx + sw / 2, sx - 4, sx + sw + 8); outline(c, sp, 1.2);
    }
    if (lvl >= 5) { // segundo cobertizo a la derecha, con tejado dorado
      const sx = 78, sw = 22, sh = 14, st = y - sh;
      c.fillStyle = lg(c, sx, 0, sx + sw, 0, '#b98a58', '#7a5230'); c.fillRect(sx, st, sw, sh); c.strokeStyle = 'rgba(40,22,8,.5)'; c.lineWidth = 0.7;
      for (let i = sx + 3; i < sx + sw; i += 3) { c.beginPath(); c.moveTo(i, st); c.lineTo(i, y); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(sx, st, sw, sh); c.fillStyle = '#2a1a0c'; c.fillRect(sx + 8, st + 4, 8, sh - 4);
      const sp = () => { c.beginPath(); c.moveTo(sx - 8, st - 4); c.lineTo(sx + sw - 4, st - 9); c.lineTo(sx + sw + 4, st + 2); c.lineTo(sx, st + 3); c.closePath(); };
      tiles(c, sp, [sx - 8, st - 9, sx + sw + 4, st + 3], roof, R, 3, 5); roofShade(c, sp, sx + sw / 2, sx - 8, sx + sw + 4); outline(c, sp, 1.2);
      c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.7; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(70 + i * 3.5, y - 1.5 - (i % 2), 3, 1.5, 0, 0, 7); c.fill(); c.stroke(); } // monedas
    }
    // chimenea de bloques crema
    if (lvl >= 2) { const cx = x + w * 0.2, cy = ty - HUT_H[lvl - 1] * s * 0.95; bricks(c, cx, cy, 6.4 * s, HUT_H[lvl - 1] * s * 0.7, '#e9dfc8', R, 3.2, 4.6); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(cx, cy, 6.4 * s, HUT_H[lvl - 1] * s * 0.7); c.fillStyle = '#c9bd9f'; c.fillRect(cx - 1, cy - 2, 8.4 * s, 2.6); c.strokeRect(cx - 1, cy - 2, 8.4 * s, 2.6); }
    // pared redondeada
    const body = () => { c.beginPath(); c.moveTo(bx, ty); c.lineTo(bx + w, ty); c.lineTo(bx + w, y - 5 * s); c.quadraticCurveTo(bx + w, y, bx + w - 5 * s, y); c.lineTo(bx + 5 * s, y); c.quadraticCurveTo(bx, y, bx, y - 5 * s); c.closePath(); };
    c.save(); body(); c.clip();
    c.fillStyle = lg(c, bx, ty, bx + w, y, '#f6efe0', '#d9cbe0'); c.fillRect(bx, ty, w, h);
    c.fillStyle = lg(c, bx, y - 6 * s, bx, y, '#a898d4', '#7a68b0'); c.fillRect(bx, y - 5.5 * s, w, 6 * s); // base lavanda
    cyl(c, bx, ty, w, h, 0.22, 0.3); aoBottom(c, bx, ty + h * 0.5, w, h * 0.5, 0.15); c.restore(); outline(c, body, 1.2);
    // puerta con marco naranja y ventanas redondas
    const dw = 6.6 * s, dh = 11 * s; arch(c, x, y - 0.5, dw + 2, dh + 1.4); c.fillStyle = '#d9772f'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.9; c.stroke();
    arch(c, x, y - 0.5, dw, dh); c.fillStyle = lg(c, 0, y - dh, 0, y, '#2a1a0c', '#5a3a1c'); c.fill();
    c.fillStyle = '#e8c860'; c.fillRect(x - dw / 2 - 1, y - 1.4, dw + 2, 1.4);
    if (lvl >= 2) for (const wx of [bx + 5.5 * s, bx + w - 5.5 * s]) { c.fillStyle = '#8a74c8'; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.arc(wx, ty + 7 * s, 2.9 * s, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(wx - 0.8 * s, ty + 6 * s, 1 * s, 0, 7); c.fill(); }
    // alero bajo (tercer nivel en adelante: tejado en dos capas)
    if (lvl >= 3) { const lp = () => roofCurve(c, bx - 9 * s, bx + w + 9 * s, ty + 6 * s, x, ty - 6 * s, 3 * s); tiles(c, lp, [bx - 11 * s, ty - 7 * s, bx + w + 11 * s, ty + 10 * s], roof, R, 3.2 * s, 5 * s); roofShade(c, lp, x, bx - 9 * s, bx + w + 9 * s); outline(c, lp, 1.2); }
    // tejado principal
    const ay = hutApex(lvl), ey = ty + (lvl >= 3 ? 1 : 3) * s, ov = (lvl >= 3 ? 4 : 6) * s;
    const rp = () => roofCurve(c, bx - ov, bx + w + ov, ey, x - 1, ay, 3 * s);
    tiles(c, rp, [bx - ov - 2, ay, bx + w + ov + 2, ey + 6], roof, R, 3.4 * s, 5.2 * s); roofShade(c, rp, x, bx - ov, bx + w + ov); outline(c, rp, 1.3);
    c.strokeStyle = shade(roof, -0.45); c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 1, ay + 1); c.lineTo(x - 1, ay + 5); c.stroke();
    if (lvl >= 5) { rp(); c.strokeStyle = '#e9c54a'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.arc(x - 1, ay - 1, 2.4, 0, 7); c.fill(); c.stroke(); }
    // buhardilla puntiaguda con ventana de "ojo"
    if (lvl >= 2) {
      const gx = x - 2 * s, gy = ey + 1, gp = () => roofCurve(c, gx - 8 * s, gx + 8 * s, gy, gx, gy - 14 * s, 2 * s);
      tiles(c, gp, [gx - 10 * s, gy - 15 * s, gx + 10 * s, gy + 4], shade(roof, 0.06), R, 3 * s, 4.6 * s); roofShade(c, gp, gx, gx - 8 * s, gx + 8 * s); outline(c, gp, 1.1);
      c.fillStyle = '#8a74c8'; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.arc(gx, gy - 5 * s, 3.1 * s, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(gx - 0.7 * s, gy - 5.8 * s, 1 * s, 0, 7); c.fill();
    }
    fringe(c, R, 44, 16);
  }

  // ── torre redonda reutilizable ──
  function roundTower(c, cx, base, w, h, roof, R, o = {}) {
    const top = base - h, bw = w * (o.taper || 0.92), L = cx - w / 2, Rr = cx + w / 2, tl = cx - bw / 2, tr = cx + bw / 2;
    const body = () => { c.beginPath(); c.moveTo(L, base); c.lineTo(tl, top); c.lineTo(tr, top); c.lineTo(Rr, base); c.closePath(); };
    c.save(); body(); c.clip();
    bricks(c, L, top, w, h, o.stone || '#b6af9f', R, 4.6, 7.5);
    cyl(c, L, top, w, h, 0.34, 0.5); aoBottom(c, L, base - 14, w, 14, 0.4);
    c.restore(); outline(c, body, 1.4);
    // aspilleras
    for (const [fx, fy] of o.slits || [[0.5, 0.36]]) { const sx = cx + (fx - 0.5) * w, sy = top + h * fy; c.fillStyle = '#17110a'; c.fillRect(sx - 1.1, sy, 2.2, 7); c.fillStyle = '#f6efe0'; c.fillRect(sx - 3, sy - 0.8, 6, 1); }
    if (o.door) { arch(c, cx, base, 8, 13); c.fillStyle = lg(c, cx - 4, 0, cx + 4, 0, '#7b4f27', '#4d3017'); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); c.fillStyle = '#3a2a1a'; c.fillRect(cx - 4, base - 7, 8, 1); c.fillStyle = '#d9b64a'; c.beginPath(); c.arc(cx + 2, base - 5, 0.7, 0, 7); c.fill(); }
    // voladizo (matacanes)
    const bandW = bw + 5, by = top - 1;
    c.fillStyle = lg(c, cx - bandW / 2, 0, cx + bandW / 2, 0, '#b9b2a2', '#6f685b'); c.strokeStyle = INK; c.lineWidth = 1;
    c.beginPath(); c.rect(cx - bandW / 2, by - 4, bandW, 5); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(30,24,16,.6)'; c.lineWidth = 0.7; for (let i = 1; i < 6; i++) { const xx = cx - bandW / 2 + (bandW / 6) * i; c.beginPath(); c.moveTo(xx, by - 4); c.lineTo(xx, by + 1); c.stroke(); }
    if (o.crenel) { // almenas en lugar de tejado
      c.fillStyle = lg(c, cx - bandW / 2, 0, cx + bandW / 2, 0, '#c4bdad', '#7a7366');
      const n = Math.max(3, Math.round(bandW / 7)); for (let i = 0; i < n; i++) { const xx = cx - bandW / 2 + i * (bandW / n) + 0.8; c.fillRect(xx, by - 9, bandW / n - 1.6, 5); c.strokeRect(xx, by - 9, bandW / n - 1.6, 5); }
      return { apex: by - 9 };
    }
    const rh = o.cone || 24, ay = by - 4 - rh, ex = bandW / 2 + 1;
    const cone = () => { c.beginPath(); c.moveTo(cx - ex, by - 3); c.lineTo(cx, ay); c.lineTo(cx + ex, by - 3); c.closePath(); };
    tiles(c, cone, [cx - ex, ay, cx + ex, by], roof, R, 3.4, 5);
    roofShade(c, cone, cx, cx - ex, cx + ex); outline(c, cone, 1.3);
    if (o.orb) { const g = c.createRadialGradient(cx, ay - 2, 0, cx, ay - 2, 9); g.addColorStop(0, 'rgba(190,140,255,.85)'); g.addColorStop(1, 'rgba(190,140,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, ay - 2, 9, 0, 7); c.fill(); c.fillStyle = '#d9b8ff'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.arc(cx, ay - 3, 2.6, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(cx - 0.8, ay - 3.8, 0.9, 0, 7); c.fill(); } else { c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.arc(cx, ay - 0.5, 1.7, 0, 7); c.fill(); c.stroke(); }
    return { apex: ay };
  }

  const TOWER_APEX = { 1: 17, 2: 6, 3: 7, 4: 4, 5: 4 };
  function tower(c, roof, lvl, owner, R) { // atalaya: siempre una sola torre esbelta (para no confundirla con un castillo)
    ground(c, R, 34, 12);
    if (lvl >= 2) { // peñasco / plinto de piedra
      bricks(c, 36, BASE - 6, 38, 6, '#a39d8e', R, 3, 6); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(36, BASE - 6, 38, 6);
    }
    const band = (cx, y, w) => { c.fillStyle = shade(roof, -0.05); c.strokeStyle = INK; c.lineWidth = 0.8; c.fillRect(cx - w / 2, y, w, 4.5); c.strokeRect(cx - w / 2, y, w, 4.5); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(cx - w / 2, y, w * 0.35, 4.5); };
    if (lvl >= 3) { // torre de tres cuerpos: cuerpo ancho con almenas, cuerpo medio y linterna con tejado
      roundTower(c, 55, BASE - 5, 26, lvl >= 4 ? 26 : 28, roof, R, { crenel: true, door: true, slits: [[0.5, 0.4]] });
      const y1 = BASE - 5 - (lvl >= 4 ? 26 : 28) - 6; // cima del primer cuerpo
      if (lvl >= 4) {
        band(55, BASE - 5 - 14, 24);
        roundTower(c, 55, y1 + 4, 20, 18, roof, R, { crenel: true, slits: [[0.5, 0.45]] });
        band(55, y1 + 4 - 12, 18);
        roundTower(c, 55, y1 - 16, 14, 12, roof, R, { orb: true, cone: 13, slits: [[0.5, 0.4]] });
        const g = c.createRadialGradient(55, y1 - 20, 0, 55, y1 - 20, 8); g.addColorStop(0, 'rgba(255,214,110,.8)'); g.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(55, y1 - 20, 8, 0, 7); c.fill();
      } else {
        roundTower(c, 55, y1 + 4, 19, 20, roof, R, { orb: true, cone: 18, slits: [[0.5, 0.4]] });
        band(55, BASE - 5 - 12, 22);
      }
    } else {
      roundTower(c, 55, BASE - (lvl >= 2 ? 5 : 0), lvl >= 2 ? 28 : 26, lvl >= 2 ? 46 : 40, roof, R, { orb: true, cone: 24, door: true, slits: lvl >= 2 ? [[0.5, 0.3], [0.5, 0.62]] : [[0.5, 0.3]] });
    }
    if (lvl >= 2) { c.fillStyle = '#7a5a30'; c.strokeStyle = INK; c.lineWidth = 0.8; for (const sx of [-1, 1]) { c.beginPath(); c.rect(55 + sx * 19 - 3, BASE - 12, 6, 9); c.fill(); c.stroke(); } }
    if (lvl >= 5) { // remates dorados, plinto ancho y dos braseros encendidos
      const gb = (cx, y, w) => { c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.8; c.fillRect(cx - w / 2, y, w, 2.4); c.strokeRect(cx - w / 2, y, w, 2.4); };
      const y1 = BASE - 5 - 26 - 6;
      gb(55, BASE - 5 - 27, 30); gb(55, y1 + 4 - 19, 24);
      bricks(c, 30, BASE - 4, 50, 5, '#b3ad9e', R, 2.6, 5); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(30, BASE - 4, 50, 5);
      for (const bx of [36, 74]) { c.fillStyle = '#4a3320'; c.fillRect(bx - 1, BASE - 16, 2, 13); c.fillStyle = '#6e665b'; c.beginPath(); c.moveTo(bx - 4, BASE - 17); c.lineTo(bx + 4, BASE - 17); c.lineTo(bx + 2.4, BASE - 13); c.lineTo(bx - 2.4, BASE - 13); c.closePath(); c.fill(); c.stroke();
        const g = c.createRadialGradient(bx, BASE - 21, 0, bx, BASE - 21, 8); g.addColorStop(0, 'rgba(255,200,80,.9)'); g.addColorStop(1, 'rgba(255,110,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(bx, BASE - 21, 8, 0, 7); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.ellipse(bx, BASE - 20, 2, 3.6, 0, 0, 7); c.fill(); }
    }
    barrel(c, 28, BASE, 0.8);
    fringe(c, R, 36, 14);
  }

  // ── castillo ──
  const CASTLE_APEX = { 1: 9, 2: 9, 3: 3, 4: 3, 5: 3 };
  function castle(c, roof, lvl, owner, R) {
    ground(c, R, 52, 15);
    const wallTop = 60;
    if (lvl >= 2) for (const cx of [30, 80]) roundTower(c, cx, 66, 13, 30, roof, R, { cone: 16, slits: [[0.5, 0.4]] });
    // torreón (keep)
    const kh = lvl >= 3 ? 52 : 48, kt = BASE - kh, kw = lvl >= 3 ? 34 : 30, kx = 55 - kw / 2;
    const keep = () => { c.beginPath(); c.rect(kx, kt, kw, kh); };
    c.save(); keep(); c.clip(); bricks(c, kx, kt, kw, kh, '#c0b9a8', R, 4.6, 7.5); cyl(c, kx, kt, kw, kh, 0.3, 0.46); aoBottom(c, kx, BASE - 16, kw, 16, 0.3); c.restore(); outline(c, keep, 1.4);
    windowArch(c, 55 - 6, kt + 22, 5.4, 11); windowArch(c, 55 + 6, kt + 22, 5.4, 11);
    c.fillStyle = shade('#c0b9a8', -0.2); c.strokeStyle = INK; c.lineWidth = 0.9; c.fillRect(kx - 2, kt - 1, kw + 4, 4); c.strokeRect(kx - 2, kt - 1, kw + 4, 4);
    const ry = kt - 3, rhK = lvl >= 3 ? 28 : 26, pyr = () => { c.beginPath(); c.moveTo(kx - 4, ry); c.lineTo(55, ry - rhK); c.lineTo(kx + kw + 4, ry); c.closePath(); };
    tiles(c, pyr, [kx - 4, ry - rhK, kx + kw + 4, ry], roof, R, 3.6, 5.4); roofShade(c, pyr, 55, kx - 4, kx + kw + 4); outline(c, pyr, 1.4);
    c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.arc(55, ry - rhK - 0.5, 2, 0, 7); c.fill(); c.stroke();
    if (lvl >= 3) for (const sx of [-1, 1]) roundTower(c, 55 + sx * 22, 62, 10, 20, roof, R, { cone: 12, slits: [[0.5, 0.35]] });
    if (lvl >= 4) { // cúpula dorada en el torreón y banderola grande
      c.strokeStyle = '#e9c54a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(kx - 4, ry); c.lineTo(55, ry - rhK); c.lineTo(kx + kw + 4, ry); c.stroke();
      c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.8; c.fillRect(kx - 3, ry - 2, kw + 6, 3); c.strokeRect(kx - 3, ry - 2, kw + 6, 3);
      c.beginPath(); c.arc(55, ry - rhK - 1, 3.2, 0, 7); c.fill(); c.stroke();
    }
    // muralla
    const wl = 12, wr = 98, wall = () => { c.beginPath(); c.rect(wl, wallTop, wr - wl, BASE - wallTop); };
    c.save(); wall(); c.clip(); bricks(c, wl, wallTop, wr - wl, BASE - wallTop, '#b4ad9d', R, 4.4, 7.2); cyl(c, wl, wallTop, wr - wl, BASE - wallTop, 0.2, 0.3); aoBottom(c, wl, BASE - 12, wr - wl, 12, 0.35); c.restore(); outline(c, wall, 1.4);
    c.fillStyle = lg(c, 0, wallTop - 6, 0, wallTop, '#cfc8b8', '#9a9384'); c.strokeStyle = INK; c.lineWidth = 0.9;
    for (let x = wl; x < wr - 5; x += 8) { c.beginPath(); c.rect(x + 0.5, wallTop - 5, 5.4, 5.4); c.fill(); c.stroke(); }
    // puerta
    const gw = 17, gh = 24; arch(c, 55, BASE, gw + 5, gh + 3); c.fillStyle = '#8d8678'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
    arch(c, 55, BASE, gw, gh); c.fillStyle = '#120c06'; c.fill();
    c.save(); arch(c, 55, BASE, gw, gh); c.clip();
    c.fillStyle = lg(c, 46, 0, 64, 0, '#7e5129', '#4b2f16'); c.fillRect(46.5, BASE - gh, 8.3, gh); c.fillRect(55.2, BASE - gh, 8.3, gh);
    c.strokeStyle = '#2a1a0c'; c.lineWidth = 0.8; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(46.5 + i * 2.1, BASE - gh); c.lineTo(46.5 + i * 2.1, BASE); c.moveTo(55.2 + i * 2.1, BASE - gh); c.lineTo(55.2 + i * 2.1, BASE); c.stroke(); }
    c.strokeStyle = '#2d2d33'; c.lineWidth = 1.4; for (const yy of [BASE - 17, BASE - 7]) { c.beginPath(); c.moveTo(46.5, yy); c.lineTo(63.5, yy); c.stroke(); }
    c.strokeStyle = 'rgba(80,80,90,.9)'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(47 + i * 3.6, BASE - gh); c.lineTo(47 + i * 3.6, BASE - gh + 6); c.stroke(); }
    c.restore();
    // antorchas
    for (const tx of [41, 69]) { c.fillStyle = '#4a3320'; c.fillRect(tx - 0.8, BASE - 22, 1.6, 6); const g = c.createRadialGradient(tx, BASE - 25, 0, tx, BASE - 25, 6); g.addColorStop(0, 'rgba(255,200,80,.9)'); g.addColorStop(1, 'rgba(255,120,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(tx, BASE - 25, 6, 0, 7); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.ellipse(tx, BASE - 24, 1.4, 2.6, 0, 0, 7); c.fill(); }
    // estandartes
    for (const bx of [29, 81]) { c.fillStyle = roof; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(bx - 4, wallTop + 3); c.lineTo(bx + 4, wallTop + 3); c.lineTo(bx + 4, wallTop + 17); c.lineTo(bx, wallTop + 13); c.lineTo(bx - 4, wallTop + 17); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffffff55'; c.fillRect(bx - 4, wallTop + 3, 3, 14); }
    if (lvl >= 4) { // rematas doradas en las almenas y cuatro torres pequeñas
      c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.7; for (let x = wl + 4; x < wr - 8; x += 16) { c.beginPath(); c.moveTo(x, wallTop - 5); c.lineTo(x + 2, wallTop - 11); c.lineTo(x + 4, wallTop - 5); c.closePath(); c.fill(); c.stroke(); }
      for (const sx of [-1, 1]) roundTower(c, 55 + sx * 34, 64, 9, 18, roof, R, { cone: 11, slits: [[0.5, 0.35]] });
    }
    if (lvl >= 5) { // almenas doradas en toda la muralla y gran estandarte sobre el torreón
      c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.7; for (let x = wl; x < wr - 5; x += 8) { c.fillRect(x + 0.5, wallTop - 6.4, 5.4, 1.6); c.strokeRect(x + 0.5, wallTop - 6.4, 5.4, 1.6); }
      c.fillStyle = roof; c.strokeStyle = INK; c.lineWidth = 1; for (const sx of [-1, 1]) { const bx2 = 55 + sx * 22; c.beginPath(); c.moveTo(bx2 - 4, 36); c.lineTo(bx2 + 4, 36); c.lineTo(bx2 + 4, 52); c.lineTo(bx2, 48); c.lineTo(bx2 - 4, 52); c.closePath(); c.fill(); c.stroke(); }
    }
    // torres delanteras
    roundTower(c, 17, BASE - 2, 22, 54, roof, R, { cone: 26, slits: [[0.5, 0.3], [0.5, 0.6]], door: false });
    roundTower(c, 93, BASE - 2, 22, 54, roof, R, { cone: 26, slits: [[0.5, 0.3], [0.5, 0.6]] });
    fringe(c, R, 50, 20);
  }

  // ── granja ──
  function farm(c, roof, lvl, owner, R) {
    ground(c, R, 50, 15, 52, BASE - 2);
    // campo cultivado
    c.save(); c.beginPath(); c.ellipse(26, 82, 26, 9, 0, 0, 7); c.clip();
    c.fillStyle = lg(c, 0, 72, 0, 92, '#8a6238', '#6d4a26'); c.fillRect(0, 70, 60, 24);
    for (let i = 0; i < 6; i++) { const yy = 73 + i * 3.3; c.strokeStyle = 'rgba(40,24,8,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, yy); c.lineTo(60, yy); c.stroke(); for (let x = 2 + (i % 2) * 3; x < 52; x += 6) { c.strokeStyle = i % 3 ? '#6bbd3a' : '#e0c14a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, yy - 0.5); c.lineTo(x - 1, yy - 4.5); c.moveTo(x, yy - 0.5); c.lineTo(x + 1.2, yy - 4); c.stroke(); } }
    c.restore(); c.strokeStyle = 'rgba(40,24,8,.8)'; c.lineWidth = 1; c.beginPath(); c.ellipse(26, 82, 26, 9, 0, 0, 7); c.stroke();
    fence(c, 4, 88, 40, 94, 6, R);
    // granero
    const bx = 52, bw = 44, wt = 58, bt = 84;
    c.fillStyle = lg(c, bx, 0, bx + bw, 0, '#b8503a', '#80301f'); c.fillRect(bx, wt, bw, bt - wt);
    c.strokeStyle = 'rgba(40,10,4,.55)'; c.lineWidth = 0.8; for (let x = bx + 3; x < bx + bw; x += 3.2) { c.beginPath(); c.moveTo(x, wt); c.lineTo(x, bt); c.stroke(); }
    aoBottom(c, bx, bt - 12, bw, 12, 0.35); c.strokeStyle = INK; c.lineWidth = 1.3; c.strokeRect(bx, wt, bw, bt - wt);
    c.fillStyle = '#f3e8d0'; c.fillRect(bx, wt, 2.4, bt - wt); c.fillRect(bx + bw - 2.4, wt, 2.4, bt - wt);
    const dx = bx + 13, dw = 18, dh = 22; c.fillStyle = lg(c, dx, 0, dx + dw, 0, '#9d3f2c', '#6e2618'); c.fillRect(dx, bt - dh, dw, dh); c.strokeStyle = '#f3e8d0'; c.lineWidth = 1.6; c.strokeRect(dx, bt - dh, dw, dh);
    c.beginPath(); c.moveTo(dx, bt - dh); c.lineTo(dx + dw, bt); c.moveTo(dx + dw, bt - dh); c.lineTo(dx, bt); c.moveTo(dx + dw / 2, bt - dh); c.lineTo(dx + dw / 2, bt); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 0.8; c.strokeRect(dx, bt - dh, dw, dh);
    const rp = () => { c.beginPath(); c.moveTo(bx - 5, wt + 2); c.lineTo(bx + 3, wt - 12); c.lineTo(bx + 13, wt - 23); c.lineTo(bx + bw - 13, wt - 23); c.lineTo(bx + bw - 3, wt - 12); c.lineTo(bx + bw + 5, wt + 2); c.closePath(); };
    tiles(c, rp, [bx - 5, wt - 23, bx + bw + 5, wt + 2], roof, R, 3.6, 5.4); roofShade(c, rp, bx + bw / 2, bx - 5, bx + bw + 5); outline(c, rp, 1.4);
    const eg = c.createLinearGradient(0, wt + 2, 0, wt + 6); eg.addColorStop(0, 'rgba(0,0,0,.35)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = eg; c.fillRect(bx, wt + 2, bw, 4);
    // ventana del henil
    c.fillStyle = '#e8c860'; c.strokeStyle = '#f3e8d0'; c.lineWidth = 1.6; c.fillRect(bx + bw / 2 - 5 + 6, wt - 17, 10, 9); c.strokeRect(bx + bw / 2 - 5 + 6, wt - 17, 10, 9);
    c.strokeStyle = 'rgba(120,84,10,.8)'; c.lineWidth = 0.8; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(bx + bw / 2 + 1, wt - 17 + i * 2.2); c.lineTo(bx + bw / 2 + 11, wt - 17 + i * 2.2); c.stroke(); }
    // silo
    if (lvl >= 3) { const sx = 100, sw = 12; c.fillStyle = lg(c, sx, 0, sx + sw, 0, '#d4d0c6', '#8c887c'); c.fillRect(sx - 2, 40, sw, 44); cyl(c, sx - 2, 40, sw, 44, 0.3, 0.4); c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(sx - 2, 40, sw, 44); c.strokeStyle = 'rgba(0,0,0,.35)'; for (let y = 46; y < 84; y += 8) { c.beginPath(); c.moveTo(sx - 2, y); c.lineTo(sx + sw - 2, y); c.stroke(); } c.fillStyle = shade(roof, 0.1); c.beginPath(); c.arc(sx + 4, 40, 6, Math.PI, 0); c.fill(); c.strokeStyle = INK; c.stroke(); }
    hayBale(c, 44, 87, 1); if (lvl >= 2) { hayBale(c, 38, 90, 0.9); hayBale(c, 47, 91, 0.85); }
    fringe(c, R, 48, 18, 52);
  }

  // ── mina ──
  function mine(c, roof, lvl, owner, R) {
    ground(c, R, 48, 14, 55, BASE - 1);
    const mt = () => { c.beginPath(); c.moveTo(8, BASE - 2); c.lineTo(16, 56); c.lineTo(30, 42); c.lineTo(42, 40); c.lineTo(54, 22); c.lineTo(68, 30); c.lineTo(80, 38); c.lineTo(94, 56); c.lineTo(102, BASE - 2); c.closePath(); };
    c.save(); mt(); c.clip();
    c.fillStyle = lg(c, 20, 20, 90, 90, '#bdb4a2', '#6d655a'); c.fillRect(0, 0, 110, 110);
    for (let i = 0; i < 7; i++) { const yy = 30 + i * 8; c.strokeStyle = i % 2 ? 'rgba(60,50,38,.3)' : 'rgba(255,255,255,.14)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, yy + 14); c.bezierCurveTo(30, yy - 2 + R() * 6, 70, yy + 8 + R() * 6, 110, yy - 6); c.stroke(); }
    for (let i = 0; i < 40; i++) { const x = 10 + R() * 90, y = 24 + R() * 60; c.fillStyle = `rgba(${R() < 0.5 ? '40,32,24' : '240,232,214'},${0.12 + R() * 0.15})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3 + R() * 4, y + R() * 3); c.lineTo(x + 1, y + 3 + R() * 3); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(54, 22); c.lineTo(42, 40); c.lineTo(30, 42); c.lineTo(16, 56); c.lineTo(22, 60); c.lineTo(46, 40); c.fill();
    const sg = c.createLinearGradient(54, 0, 102, 0); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = sg; c.fillRect(54, 0, 50, 110);
    for (const [mx, my] of [[30, 44], [70, 34], [88, 54]]) { c.fillStyle = '#5f9a3a'; c.beginPath(); c.ellipse(mx, my, 7, 2.6, 0, 0, 7); c.fill(); }
    c.restore(); outline(c, mt, 1.5);
    // bocamina con marco de madera
    const ex = 55, ew = 24, et = 56; c.fillStyle = '#0d0905'; arch(c, ex, BASE - 2, ew, 30); c.fill();
    const ig = c.createRadialGradient(ex, BASE - 10, 2, ex, BASE - 10, 16); ig.addColorStop(0, 'rgba(255,190,80,.35)'); ig.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = ig; c.fillRect(ex - 14, et, 28, 32);
    c.strokeStyle = '#7a5226'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - ew / 2 - 1, BASE - 2); c.lineTo(ex - ew / 2 - 1, et + 5); c.moveTo(ex + ew / 2 + 1, BASE - 2); c.lineTo(ex + ew / 2 + 1, et + 5); c.moveTo(ex - ew / 2 - 3, et + 5); c.lineTo(ex + ew / 2 + 3, et + 5); c.stroke();
    c.strokeStyle = '#a97a3e'; c.lineWidth = 1; c.beginPath(); c.moveTo(ex - ew / 2 - 2, BASE - 4); c.lineTo(ex - ew / 2 - 2, et + 6); c.moveTo(ex + ew / 2, BASE - 4); c.lineTo(ex + ew / 2, et + 6); c.stroke();
    // farol
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ex - ew / 2 - 1, et + 5); c.lineTo(ex - ew / 2 - 1, et + 11); c.stroke();
    const lgx = ex - ew / 2 - 1, g2 = c.createRadialGradient(lgx, et + 13, 0, lgx, et + 13, 8); g2.addColorStop(0, 'rgba(255,220,120,.9)'); g2.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g2; c.beginPath(); c.arc(lgx, et + 13, 8, 0, 7); c.fill(); c.fillStyle = '#ffe08a'; c.fillRect(lgx - 1.6, et + 11, 3.2, 4);
    // vías y vagoneta
    c.strokeStyle = '#4a4a50'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(ex - 6, BASE - 4); c.lineTo(ex - 12, BASE + 6); c.moveTo(ex + 6, BASE - 4); c.lineTo(ex + 12, BASE + 6); c.stroke();
    c.strokeStyle = '#7a5226'; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const t = i / 3, y = BASE - 3 + t * 9, hw = 7 + t * 5.5; c.beginPath(); c.moveTo(ex - hw - 1, y); c.lineTo(ex + hw + 1, y); c.stroke(); }
    const cx = 38, cy = BASE - 1; c.fillStyle = lg(c, cx - 8, 0, cx + 8, 0, '#8d5e33', '#5b3a1c'); c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 9, cy - 9); c.lineTo(cx + 9, cy - 9); c.lineTo(cx + 7, cy - 1); c.lineTo(cx - 7, cy - 1); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffd84a'; c.strokeStyle = '#8a6a1c'; c.lineWidth = 0.8; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx - 6 + i * 2.5, cy - 10.5 - (i % 2) * 1.5, 2.2, 0, 7); c.fill(); c.stroke(); }
    c.fillStyle = '#333'; c.strokeStyle = INK; for (const wx of [cx - 5, cx + 5]) { c.beginPath(); c.arc(wx, cy, 2.4, 0, 7); c.fill(); c.stroke(); }
    // pepitas y minerales
    const nug = 3 + lvl * 2; for (let i = 0; i < nug; i++) { const px = 74 + (i % 4) * 5.5 + R() * 2, py = BASE - 1 - ((i / 4) | 0) * 4; c.fillStyle = lg(c, px - 3, py - 3, px + 3, py + 3, '#fff0a0', '#d19a1c'); c.strokeStyle = '#7a5a12'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(px - 3, py); c.lineTo(px - 1, py - 3.4); c.lineTo(px + 2.4, py - 2.6); c.lineTo(px + 3, py + 0.6); c.lineTo(px, py + 1.6); c.closePath(); c.fill(); c.stroke(); }
    // pico apoyado
    c.strokeStyle = '#6b4423'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(24, BASE - 1); c.lineTo(30, BASE - 18); c.stroke(); c.strokeStyle = '#8c929a'; c.lineWidth = 2; c.beginPath(); c.moveTo(25, BASE - 19); c.quadraticCurveTo(30, BASE - 23, 36, BASE - 17); c.stroke();
    if (lvl >= 2) { // cobertizo
      const sx = 8, sw = 22, st = 62; c.fillStyle = lg(c, sx, 0, sx + sw, 0, '#9b6e3e', '#6a4624'); c.fillRect(sx, st, sw, BASE - 6 - st); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(sx, st, sw, BASE - 6 - st);
      c.strokeStyle = 'rgba(30,16,6,.5)'; c.lineWidth = 0.7; for (let x = sx + 3; x < sx + sw; x += 3.4) { c.beginPath(); c.moveTo(x, st); c.lineTo(x, BASE - 6); c.stroke(); }
      const rp = () => { c.beginPath(); c.moveTo(sx - 3, st + 2); c.lineTo(sx + sw / 2, st - 10); c.lineTo(sx + sw + 3, st + 2); c.closePath(); };
      tiles(c, rp, [sx - 3, st - 10, sx + sw + 3, st + 2], roof, R, 3.2, 5); roofShade(c, rp, sx + sw / 2, sx - 3, sx + sw + 3); outline(c, rp, 1.2);
      c.fillStyle = '#16100a'; c.fillRect(sx + 7, st + 8, 8, BASE - 6 - st - 8); c.strokeStyle = INK; c.strokeRect(sx + 7, st + 8, 8, BASE - 6 - st - 8);
    }
    if (lvl >= 3) { // torre de extracción
      const hx = 84, hy = 36; c.strokeStyle = '#7a5226'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx - 9, hy + 22); c.lineTo(hx, hy - 6); c.lineTo(hx + 9, hy + 22); c.moveTo(hx - 5, hy + 10); c.lineTo(hx + 5, hy + 10); c.stroke();
      c.fillStyle = '#5a5a62'; c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.arc(hx, hy - 6, 5, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#ddd'; c.lineWidth = 0.8; for (let a = 0; a < 3; a++) { c.beginPath(); c.moveTo(hx + Math.cos(a * 1.05) * 5, hy - 6 + Math.sin(a * 1.05) * 5); c.lineTo(hx - Math.cos(a * 1.05) * 5, hy - 6 - Math.sin(a * 1.05) * 5); c.stroke(); }
    }
    fringe(c, R, 46, 16, 55);
  }


  // ── establo ──
  function horseHead(c, x, y, s, col = '#8a5a30') {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 1; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-6, 0); c.lineTo(-4, -13); c.lineTo(2, -18); c.lineTo(9, -16); c.lineTo(11, -11); c.lineTo(7, -9); c.lineTo(4, -10); c.lineTo(5, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#2a1a0c'; c.beginPath(); c.moveTo(-4, -13); c.lineTo(-1, -19); c.lineTo(2, -18); c.lineTo(-1, -12); c.lineTo(-5, 0); c.lineTo(-7, 0); c.closePath(); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(1, -18); c.lineTo(2, -23); c.lineTo(4.5, -17); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(5, -14, 1, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(5.3, -14, 0.55, 0, 7); c.fill();
    c.fillStyle = '#d9a888'; c.beginPath(); c.ellipse(10, -11.5, 1.8, 2.2, 0.4, 0, 7); c.fill();
    c.restore();
  }
  function stable(c, roof, lvl, owner, R) {
    ground(c, R, 52, 15);
    const bw = [54, 68, 76, 76, 76][lvl - 1], bx = 55 - bw / 2, wt = 56, bt = BASE - 2;
    c.fillStyle = lg(c, bx, 0, bx + bw, 0, '#aa794a', '#6c4626'); c.fillRect(bx, wt, bw, bt - wt);
    c.strokeStyle = 'rgba(40,22,8,.55)'; c.lineWidth = 0.8; for (let x = bx + 3.2; x < bx + bw; x += 3.4) { c.beginPath(); c.moveTo(x, wt); c.lineTo(x, bt); c.stroke(); }
    bricks(c, bx - 0.5, bt - 4.5, bw + 1, 4.5, '#8f887b', R, 2.4, 5);
    aoBottom(c, bx, bt - 16, bw, 16, 0.3); c.strokeStyle = INK; c.lineWidth = 1.3; c.strokeRect(bx, wt, bw, bt - wt);
    c.fillStyle = '#4a2f18'; c.fillRect(bx, wt, 3, bt - wt); c.fillRect(bx + bw - 3, wt, 3, bt - wt);
    const stall = (sx, sw, sh, horse) => {
      arch(c, sx, bt - 4, sw + 4, sh + 2); c.fillStyle = '#4a2f18'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
      arch(c, sx, bt - 4, sw, sh); c.fillStyle = lg(c, 0, bt - sh, 0, bt, '#1a0f07', '#3d2814'); c.fill();
      if (horse) horseHead(c, sx - 1, bt - 5, 1.15, horse);
      c.fillStyle = '#7a5226'; c.fillRect(sx - sw / 2, bt - 12, sw, 2.2); c.strokeRect(sx - sw / 2, bt - 12, sw, 2.2); // media puerta
    };
    stall(55, 22, 23, '#8a5a30');
    if (lvl >= 2) stall(30, 14, 17, '#e9e1d2'); if (lvl >= 3) stall(80, 14, 17, '#3a2a22');
    if (lvl >= 2) { // farol colgante y cartel de herradura dorada
      c.strokeStyle = '#2d2d33'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx + bw + 1, wt + 8); c.lineTo(bx + bw - 7, wt + 8); c.moveTo(bx + bw - 7, wt + 8); c.lineTo(bx + bw - 7, wt + 12); c.stroke();
      const g = c.createRadialGradient(bx + bw - 7, wt + 16, 0, bx + bw - 7, wt + 16, 8); g.addColorStop(0, 'rgba(255,214,110,.8)'); g.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(bx + bw - 7, wt + 16, 8, 0, 7); c.fill();
      c.fillStyle = '#ffe08a'; c.strokeStyle = INK; c.lineWidth = 0.8; c.fillRect(bx + bw - 9.3, wt + 12, 4.6, 6); c.strokeRect(bx + bw - 9.3, wt + 12, 4.6, 6);
    }
    // herradura
    c.strokeStyle = '#d7dbe0'; c.lineWidth = 1.8; c.beginPath(); c.arc(55, wt + 7, 3.4, 0.7, Math.PI - 0.7, true); c.stroke();
    const rp = () => { c.beginPath(); c.moveTo(bx - 6, wt + 3); c.lineTo(bx + 10, wt - 17); c.lineTo(bx + bw - 10, wt - 17); c.lineTo(bx + bw + 6, wt + 3); c.closePath(); };
    tiles(c, rp, [bx - 6, wt - 17, bx + bw + 6, wt + 3], roof, R, 3.6, 5.4); roofShade(c, rp, bx + bw / 2, bx - 6, bx + bw + 6); outline(c, rp, 1.4);
    const eg = c.createLinearGradient(0, wt + 3, 0, wt + 8); eg.addColorStop(0, 'rgba(0,0,0,.4)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = eg; c.fillRect(bx, wt + 3, bw, 5);
    if (lvl === 3) { c.fillStyle = '#7a5226'; c.fillRect(52, wt - 27, 6, 10); c.strokeStyle = INK; c.lineWidth = 0.9; c.strokeRect(52, wt - 27, 6, 10); c.fillStyle = '#e9c54a'; c.beginPath(); c.arc(55, wt - 22, 2, 0, 7); c.fill(); }
    if (lvl >= 4) { // henil con buhardilla, grúa y veleta
      const gp = () => { c.beginPath(); c.moveTo(36, wt - 12); c.lineTo(55, wt - 36); c.lineTo(74, wt - 12); c.closePath(); };
      c.fillStyle = lg(c, 40, 0, 70, 0, '#b9824f', '#6c4626'); c.fillRect(40, wt - 14, 30, 8); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(40, wt - 14, 30, 8);
      arch(c, 55, wt - 6, 11, 16); c.fillStyle = '#1a0f07'; c.fill(); c.stroke();
      c.fillStyle = '#e9c54a'; c.fillRect(52, wt - 12, 6, 2);
      tiles(c, gp, [36, wt - 36, 74, wt - 12], roof, R, 3.4, 5); roofShade(c, gp, 55, 36, 74); outline(c, gp, 1.3);
      c.strokeStyle = '#2d2d33'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(55, wt - 36); c.lineTo(55, wt - 46); c.moveTo(51, wt - 43); c.lineTo(59, wt - 43); c.stroke();
      c.fillStyle = '#e9c54a'; c.beginPath(); c.moveTo(59, wt - 43); c.lineTo(63, wt - 45); c.lineTo(63, wt - 41); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#6b4a28'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(70, wt - 8); c.lineTo(86, wt - 8); c.moveTo(78, wt - 8); c.lineTo(78, wt + 2); c.stroke();
      c.fillStyle = '#d9b64a'; c.fillRect(85, wt - 7, 2, 3);
      c.strokeStyle = '#e9c54a'; c.lineWidth = 1.2; for (const sx of [30, 55, 80]) { arch(c, sx, bt - 4, sx === 55 ? 26 : 18, sx === 55 ? 25 : 19); c.stroke(); }
    }
    if (lvl >= 5) { // tejado con borde dorado, segundo pendón y herradura grande sobre la puerta
      c.strokeStyle = '#e9c54a'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 6, wt + 3); c.lineTo(bx + 10, wt - 17); c.lineTo(bx + bw - 10, wt - 17); c.lineTo(bx + bw + 6, wt + 3); c.stroke();
      const px = 12, pt = wt - 18; c.strokeStyle = '#4a3320'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px, bt - 4); c.lineTo(px, pt - 3); c.stroke();
      c.fillStyle = shade(roof, -0.25); c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(px - 4.5, pt); c.lineTo(px + 4.5, pt); c.lineTo(px + 4.5, pt + 16); c.lineTo(px, pt + 25); c.lineTo(px - 4.5, pt + 16); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#e9c54a'; c.lineWidth = 2.6; c.beginPath(); c.arc(55, wt - 24, 4.6, 0.7, Math.PI - 0.7, true); c.stroke();
    }
    if (lvl >= 3) roundTower(c, bx - 1, bt, 10, 24, roof, R, { cone: 13, slits: [[0.5, 0.4]] }); // torreta de techo cónico
    if (lvl >= 2) { // pendón alto con silueta de caballo
      const px = 98, pt = wt - 22; c.strokeStyle = '#4a3320'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px, bt - 4); c.lineTo(px, pt - 3); c.stroke();
      c.fillStyle = shade(roof, -0.25); c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(px - 4.5, pt); c.lineTo(px + 4.5, pt); c.lineTo(px + 4.5, pt + 16); c.lineTo(px, pt + 25); c.lineTo(px - 4.5, pt + 16); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#f3ecdd'; c.beginPath(); c.moveTo(px - 2.6, pt + 15); c.lineTo(px - 2.2, pt + 8); c.lineTo(px - 0.6, pt + 4.5); c.lineTo(px + 1.4, pt + 5); c.lineTo(px + 1.2, pt + 7); c.lineTo(px + 2.8, pt + 9.5); c.lineTo(px + 1.6, pt + 10.5); c.lineTo(px + 0.4, pt + 9.6); c.lineTo(px + 0.2, pt + 15); c.closePath(); c.fill();
    }
    // bebedero y heno
    c.fillStyle = lg(c, 0, bt - 4, 0, bt + 3, '#8d5e33', '#5b3a1c'); c.strokeStyle = INK; c.lineWidth = 0.9; c.fillRect(90, bt - 3, 14, 5); c.strokeRect(90, bt - 3, 14, 5); c.fillStyle = '#5aa9d8'; c.fillRect(91, bt - 3, 12, 1.6);
    hayBale(c, 12, bt + 3, 0.9); if (lvl >= 2) hayBale(c, 22, bt + 5, 0.8);
    fence(c, Math.max(bx + 8, 20), bt + 6, Math.min(bx + bw - 8, 90), bt + 8, 8, R);
    fringe(c, R, 50, 18, 55);
  }

  // ── armería / herrería ──
  function shield(c, x, y, r, col) {
    c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y - r); c.lineTo(x + r, y); c.quadraticCurveTo(x + r, y + r, x, y + r * 1.5); c.quadraticCurveTo(x - r, y + r, x - r, y); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - r, y - r, r, r * 1.5); c.fillStyle = '#e8ecef'; c.beginPath(); c.arc(x, y - r * 0.2, r * 0.32, 0, 7); c.fill(); c.stroke();
  }
  function armory(c, roof, lvl, owner, R) {
    ground(c, R, 48, 14);
    const bx = 24, bw = 60, wt = 54, bt = BASE - 2;
    const body = () => { c.beginPath(); c.rect(bx, wt, bw, bt - wt); };
    c.save(); body(); c.clip(); bricks(c, bx, wt, bw, bt - wt, '#a79f8e', R, 4.4, 7.2); cyl(c, bx, wt, bw, bt - wt, 0.22, 0.34); aoBottom(c, bx, bt - 12, bw, 12, 0.35); c.restore(); outline(c, body, 1.4);
    c.fillStyle = '#58381c'; c.fillRect(bx, wt, 3, bt - wt); c.fillRect(bx + bw - 3, wt, 3, bt - wt); c.fillRect(bx, wt, bw, 3);
    // chimenea de fragua
    const chx = bx + bw - 16; bricks(c, chx, wt - 26, 9, 28, '#8f887b', R, 3, 4.5); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(chx, wt - 26, 9, 28); c.fillStyle = '#6e665b'; c.fillRect(chx - 1.5, wt - 29, 12, 4); c.strokeRect(chx - 1.5, wt - 29, 12, 4);
    // puerta doble con herrajes
    const dx = 46, dw = 16, dh = 21; arch(c, dx, bt, dw + 3, dh + 2); c.fillStyle = '#3a2a1a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    arch(c, dx, bt, dw, dh); c.fillStyle = lg(c, dx - 8, 0, dx + 8, 0, '#7c512a', '#4b2f16'); c.fill();
    c.strokeStyle = 'rgba(30,16,6,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(dx, bt - dh); c.lineTo(dx, bt); c.stroke();
    c.strokeStyle = '#2d2d33'; c.lineWidth = 1.5; for (const yy of [bt - 15, bt - 6]) { c.beginPath(); c.moveTo(dx - 8, yy); c.lineTo(dx + 8, yy); c.stroke(); }
    { const g = c.createRadialGradient(chx + 4.5, wt - 31, 0, chx + 4.5, wt - 31, 11); g.addColorStop(0, 'rgba(255,170,60,.7)'); g.addColorStop(1, 'rgba(255,100,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(chx + 4.5, wt - 31, 11, 0, 7); c.fill(); } // brillo de la chimenea de la fragua
    // fragua encendida (ventana)
    const fx = bx + 8, fy = wt + 12; c.fillStyle = '#16100a'; c.fillRect(fx, fy, 13, 10); const fg = c.createRadialGradient(fx + 6.5, fy + 6, 0.5, fx + 6.5, fy + 6, 9); fg.addColorStop(0, 'rgba(255,220,100,1)'); fg.addColorStop(0.5, 'rgba(255,120,20,.85)'); fg.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = fg; c.fillRect(fx, fy, 13, 10); c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(fx, fy, 13, 10);
    // rótulo con espadas cruzadas
    c.strokeStyle = '#2d2d33'; c.lineWidth = 1; c.beginPath(); c.moveTo(dx - 9, wt + 5); c.lineTo(dx - 9, wt + 8); c.moveTo(dx + 9, wt + 5); c.lineTo(dx + 9, wt + 8); c.stroke();
    c.fillStyle = '#6b4423'; c.fillRect(dx - 10, wt + 8, 20, 9); c.strokeRect(dx - 10, wt + 8, 20, 9);
    c.strokeStyle = '#e4e8ec'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(dx - 6, wt + 10); c.lineTo(dx + 6, wt + 15.5); c.moveTo(dx + 6, wt + 10); c.lineTo(dx - 6, wt + 15.5); c.stroke();
    // tejado
    const rp = () => { c.beginPath(); c.moveTo(bx - 6, wt + 2); c.lineTo(55, wt - 24); c.lineTo(bx + bw + 6, wt + 2); c.closePath(); };
    c.save(); c.globalCompositeOperation = 'source-over'; c.restore();
    tiles(c, rp, [bx - 6, wt - 24, bx + bw + 6, wt + 2], roof, R, 3.6, 5.4); roofShade(c, rp, 55, bx - 6, bx + bw + 6); outline(c, rp, 1.4);
    c.strokeStyle = shade(roof, -0.45); c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - 6, wt + 2); c.lineTo(55, wt - 24); c.lineTo(bx + bw + 6, wt + 2); c.stroke();
    const eg = c.createLinearGradient(0, wt + 2, 0, wt + 7); eg.addColorStop(0, 'rgba(0,0,0,.4)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = eg; c.fillRect(bx, wt + 2, bw, 5);
    // yunque sobre tocón
    c.fillStyle = lg(c, 0, bt - 6, 0, bt + 2, '#9a6a3a', '#5e3d1c'); c.strokeStyle = INK; c.lineWidth = 0.9; c.fillRect(11, bt - 5, 10, 8); c.strokeRect(11, bt - 5, 10, 8);
    c.fillStyle = '#4b4f58'; c.beginPath(); c.moveTo(7, bt - 9); c.lineTo(24, bt - 9); c.lineTo(21, bt - 6); c.lineTo(19, bt - 5); c.lineTo(13, bt - 5); c.lineTo(11, bt - 7); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(9, bt - 9, 12, 1.4);
    // soporte de armas
    c.strokeStyle = '#6b4a28'; c.lineWidth = 2; c.beginPath(); c.moveTo(90, bt + 2); c.lineTo(90, bt - 20); c.moveTo(103, bt + 2); c.lineTo(103, bt - 20); c.moveTo(88, bt - 17); c.lineTo(105, bt - 17); c.stroke();
    c.strokeStyle = '#6b4423'; c.lineWidth = 1.4; for (const x of [93, 97, 100.5]) { c.beginPath(); c.moveTo(x, bt - 17); c.lineTo(x + 1, bt - 36); c.stroke(); c.fillStyle = '#e4e8ec'; c.beginPath(); c.moveTo(x + 1, bt - 40); c.lineTo(x - 1, bt - 35); c.lineTo(x + 3, bt - 35); c.fill(); }
    shield(c, 96.5, bt - 6, 5.5, roof);
    if (lvl >= 2) { shield(c, 14, bt - 22, 5, roof); }
    if (lvl >= 3) { shield(c, 78, wt + 18, 5, roof); shield(c, 30, wt + 28, 4.2, roof); }
    if (lvl >= 4) { // remate dorado, estandarte y segundo yunque con fragua
      c.strokeStyle = '#e9c54a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(bx - 6, wt + 2); c.lineTo(55, wt - 24); c.lineTo(bx + bw + 6, wt + 2); c.stroke();
      c.fillStyle = '#e9c54a'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.arc(55, wt - 25, 2.4, 0, 7); c.fill(); c.stroke();
      c.fillStyle = roof; c.beginPath(); c.moveTo(36, wt + 20); c.lineTo(44, wt + 20); c.lineTo(44, wt + 34); c.lineTo(40, wt + 30); c.lineTo(36, wt + 34); c.closePath(); c.fill(); c.stroke();
      const g = c.createRadialGradient(20, bt - 12, 0, 20, bt - 12, 12); g.addColorStop(0, 'rgba(255,170,60,.55)'); g.addColorStop(1, 'rgba(255,100,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(20, bt - 12, 12, 0, 7); c.fill();
      shield(c, 14, bt - 34, 5, '#e9c54a');
    }
    if (lvl >= 5) { // espadas doradas en el frontón, segunda chimenea con brillo y dos pendones en el tejado
      c.strokeStyle = '#e9c54a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(48, wt - 6); c.lineTo(62, wt - 17); c.moveTo(62, wt - 6); c.lineTo(48, wt - 17); c.stroke();
      const cx2 = bx + 5; bricks(c, cx2, wt - 22, 8, 22, '#8f887b', R, 3, 4.5); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(cx2, wt - 22, 8, 22); c.fillStyle = '#6e665b'; c.fillRect(cx2 - 1.5, wt - 25, 11, 4); c.strokeRect(cx2 - 1.5, wt - 25, 11, 4);
      const g = c.createRadialGradient(cx2 + 4, wt - 27, 0, cx2 + 4, wt - 27, 10); g.addColorStop(0, 'rgba(255,170,60,.7)'); g.addColorStop(1, 'rgba(255,100,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx2 + 4, wt - 27, 10, 0, 7); c.fill();
      for (const sx of [34, 76]) { c.fillStyle = roof; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(sx - 3.5, wt - 4); c.lineTo(sx + 3.5, wt - 4); c.lineTo(sx + 3.5, wt + 8); c.lineTo(sx, wt + 5); c.lineTo(sx - 3.5, wt + 8); c.closePath(); c.fill(); c.stroke(); }
    }
    barrel(c, 108, bt + 3, 0.8);
    fringe(c, R, 48, 16, 55);
  }


  // ── Cuartel de arqueros (modos avanzados): fortín de troncos con atalaya, diana y carcaj ──
  function archers(c, roof, lvl, owner, R) {
    ground(c, R, 48, 14);
    const bx = 26, bw = 56, wt = 56, bt = BASE - 2;
    const plank = (x, y, w, h, base) => { for (let i = 0; i < w; i += 5) { c.fillStyle = shade(base, ((i / 5) % 2 ? -0.06 : 0.04) + (R() - 0.5) * 0.06); c.fillRect(x + i, y, Math.min(5, w - i), h); } c.strokeStyle = 'rgba(40,22,8,.5)'; c.lineWidth = 0.6; for (let i = 5; i < w; i += 5) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + h); c.stroke(); } };
    // atalaya lateral (a partir del nivel 2 una segunda al otro lado)
    const lookout = (lx, ly, h) => {
      c.fillStyle = '#5e3d1c'; c.strokeStyle = INK; c.lineWidth = 1; for (const dx of [-8, 8]) { c.fillRect(lx + dx - 1.8, ly, 3.6, h); c.strokeRect(lx + dx - 1.8, ly, 3.6, h); }
      c.strokeStyle = '#6b4423'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(lx - 8, ly + h); c.lineTo(lx + 8, ly + h * 0.45); c.moveTo(lx + 8, ly + h); c.lineTo(lx - 8, ly + h * 0.45); c.stroke();
      plank(lx - 12, ly - 7, 24, 8, '#9a6a3a'); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(lx - 12, ly - 7, 24, 8);
      c.fillStyle = '#6b4423'; for (const dx of [-11, -4, 3, 10]) { c.fillRect(lx + dx - 1, ly - 14, 2.4, 8); c.strokeRect(lx + dx - 1, ly - 14, 2.4, 8); }
      c.strokeStyle = '#6b4423'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(lx - 12, ly - 13); c.lineTo(lx + 12, ly - 13); c.stroke();
      const rp = () => { c.beginPath(); c.moveTo(lx - 14, ly - 20); c.lineTo(lx, ly - 34); c.lineTo(lx + 14, ly - 20); c.closePath(); };
      c.strokeStyle = '#5e3d1c'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(lx - 10, ly - 20); c.lineTo(lx - 10, ly - 8); c.moveTo(lx + 10, ly - 20); c.lineTo(lx + 10, ly - 8); c.stroke();
      tiles(c, rp, [lx - 14, ly - 34, lx + 14, ly - 20], roof, R, 3.2, 5); roofShade(c, rp, lx, lx - 14, lx + 14); outline(c, rp, 1.2);
      c.fillStyle = '#d8c9a8'; c.fillRect(lx - 1.4, ly - 19, 2.8, 5); // arquero asomado
      c.fillStyle = '#e6c9a0'; c.beginPath(); c.arc(lx, ly - 21, 2.4, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.7; c.stroke();
    };
    if (lvl >= 2) lookout(18, 46, 40);
    if (lvl >= 4) lookout(92, 50, 36);
    // cuerpo de troncos
    const body = () => { c.beginPath(); c.rect(bx, wt, bw, bt - wt); };
    c.save(); body(); c.clip(); plank(bx, wt, bw, bt - wt, '#8a5a2c'); cyl(c, bx, wt, bw, bt - wt, 0.2, 0.34); aoBottom(c, bx, bt - 12, bw, 12, 0.4);
    c.fillStyle = '#9a9488'; c.fillRect(bx, bt - 9, bw, 9); bricks(c, bx, bt - 9, bw, 9, '#9a9488', R, 4.5, 8); c.restore(); outline(c, body, 1.4); // zócalo de piedra
    c.fillStyle = '#4a2f16'; c.fillRect(bx, wt, 3, bt - wt); c.fillRect(bx + bw - 3, wt, 3, bt - wt);
    // puerta y troneras
    const dx = 54, dw = 14, dh = 20; arch(c, dx, bt, dw + 3, dh + 2); c.fillStyle = '#2e2010'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    arch(c, dx, bt, dw, dh); c.fillStyle = lg(c, dx - 7, 0, dx + 7, 0, '#7c512a', '#4b2f16'); c.fill(); c.strokeStyle = 'rgba(30,16,6,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(dx, bt - dh); c.lineTo(dx, bt); c.stroke();
    for (const wx of [38, 70]) { c.fillStyle = '#140c06'; c.fillRect(wx - 1.4, wt + 8, 2.8, 11); c.strokeStyle = INK; c.lineWidth = 0.7; c.strokeRect(wx - 1.4, wt + 8, 2.8, 11); c.fillRect(wx - 4, wt + 12, 8, 2.6); }
    // emblema: flechas cruzadas
    c.strokeStyle = '#e8dcc0'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(dx - 7, wt + 6); c.lineTo(dx + 7, wt + 15); c.moveTo(dx + 7, wt + 6); c.lineTo(dx - 7, wt + 15); c.stroke();
    // tejado a dos aguas
    const rp = () => { c.beginPath(); c.moveTo(bx - 7, wt + 2); c.lineTo(54, wt - 22); c.lineTo(bx + bw + 7, wt + 2); c.closePath(); };
    tiles(c, rp, [bx - 7, wt - 22, bx + bw + 7, wt + 2], roof, R, 3.6, 5.4); roofShade(c, rp, 54, bx - 7, bx + bw + 7); outline(c, rp, 1.4);
    const eg = c.createLinearGradient(0, wt + 2, 0, wt + 7); eg.addColorStop(0, 'rgba(0,0,0,.4)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = eg; c.fillRect(bx, wt + 2, bw, 5);
    if (lvl >= 3) { c.strokeStyle = '#e9c54a'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 7, wt + 2); c.lineTo(54, wt - 22); c.lineTo(bx + bw + 7, wt + 2); c.stroke(); }
    // diana con flechas clavadas y carcaj
    c.strokeStyle = '#5e3d1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(97, bt + 1); c.lineTo(100, bt - 14); c.moveTo(106, bt + 1); c.lineTo(103, bt - 14); c.stroke();
    for (const [r2, col] of [[9, '#e8e0cc'], [7, '#c8352a'], [5, '#e8e0cc'], [3, '#c8352a'], [1.4, '#e9c54a']]) { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 0.7; c.beginPath(); c.arc(101.5, bt - 20, r2, 0, 7); c.fill(); if (r2 === 9) c.stroke(); }
    c.strokeStyle = '#3a2a18'; c.lineWidth = 1; for (const [ax, ay] of [[99, -22], [104, -18], [101, -25]]) { c.beginPath(); c.moveTo(ax, bt + ay); c.lineTo(ax - 7, bt + ay - 4); c.stroke(); c.fillStyle = '#c8352a'; c.fillRect(ax - 8.5, bt + ay - 5.4, 2, 2.6); }
    c.fillStyle = '#6b4a28'; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.roundRect(14, bt - 14, 8, 15, 2); c.fill(); c.stroke(); c.strokeStyle = '#d8c9a8'; c.lineWidth = 1; for (const x of [16, 18.5, 21]) { c.beginPath(); c.moveTo(x, bt - 14); c.lineTo(x - 1, bt - 21); c.stroke(); }
    hayBale(c, 24, bt + 2, 0.8);
    if (lvl >= 3) shield(c, 36, wt + 28, 4.2, roof);
    if (lvl >= 5) { c.fillStyle = roof; c.strokeStyle = INK; c.lineWidth = 0.9; for (const sx of [32, 76]) { c.beginPath(); c.moveTo(sx - 3.5, wt - 2); c.lineTo(sx + 3.5, wt - 2); c.lineTo(sx + 3.5, wt + 10); c.lineTo(sx, wt + 7); c.lineTo(sx - 3.5, wt + 10); c.closePath(); c.fill(); c.stroke(); } }
    fringe(c, R, 48, 16, 55);
  }


  // ── Puerto (Guerra Mundial): almacén de madera con muelle, grúa y barco amarrado ──
  function port(c, roof, lvl, owner, R) {
    ground(c, R, 48, 14);
    const bx = 14, bw = 48, wt = 58, bt = BASE - 2;
    const plank = (x, y, w, h, base) => { for (let i = 0; i < w; i += 5) { c.fillStyle = shade(base, ((i / 5) % 2 ? -0.06 : 0.04) + (R() - 0.5) * 0.06); c.fillRect(x + i, y, Math.min(5, w - i), h); } c.strokeStyle = 'rgba(40,22,8,.35)'; c.lineWidth = 0.6; for (let i = 5; i < w; i += 5) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + h); c.stroke(); } };
    // muelle: tablones sobre pilotes que entran en el agua
    const dockY = bt - 2, dockH = 9;
    c.fillStyle = '#4a2f16'; c.strokeStyle = INK; c.lineWidth = 0.9; for (const px of [66, 80, 94, 106]) { c.fillRect(px - 1.8, dockY + dockH - 2, 3.6, 11); c.strokeRect(px - 1.8, dockY + dockH - 2, 3.6, 11); }
    plank(60, dockY, 54, dockH, '#a87a44'); c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(60, dockY, 54, dockH);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(60, dockY + dockH - 3, 54, 3);
    // barco amarrado (a partir del nivel 2 más grande)
    const bs = lvl >= 4 ? 1.25 : lvl >= 2 ? 1.05 : 0.85, bxm = 100, byw = dockY + dockH + 9;
    c.save(); c.translate(bxm, byw); c.scale(bs, bs);
    c.fillStyle = '#7b4a22'; c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-17, -9); c.lineTo(15, -9); c.quadraticCurveTo(13, 3, 4, 5); c.lineTo(-10, 5); c.quadraticCurveTo(-16, 2, -17, -9); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#a56d36'; c.fillRect(-16, -9, 30, 3); c.strokeRect(-16, -9, 30, 3);
    c.strokeStyle = '#4a2f16'; c.lineWidth = 2; c.beginPath(); c.moveTo(-1, -9); c.lineTo(-1, -42); c.stroke();
    c.fillStyle = '#f1ead6'; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(13, -28, 11, -14); c.lineTo(0, -14); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = roof; c.fillRect(1.5, -30, 8, 4);
    c.fillStyle = roof; c.beginPath(); c.moveTo(-1, -42); c.lineTo(-9, -39); c.lineTo(-1, -36); c.closePath(); c.fill(); c.stroke();
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(bxm - 2, byw + 5, 22 * bs, 3, 0, 0, 7); c.fill();
    // almacén de madera con zócalo de piedra
    const body = () => { c.beginPath(); c.rect(bx, wt, bw, bt - wt); };
    c.save(); body(); c.clip(); plank(bx, wt, bw, bt - wt, '#9a6a3a'); cyl(c, bx, wt, bw, bt - wt, 0.2, 0.34); aoBottom(c, bx, bt - 12, bw, 12, 0.4);
    c.fillStyle = '#9a9488'; c.fillRect(bx, bt - 8, bw, 8); bricks(c, bx, bt - 8, bw, 8, '#9a9488', R, 4.5, 8); c.restore(); outline(c, body, 1.4);
    c.fillStyle = '#4a2f16'; c.fillRect(bx, wt, 3, bt - wt); c.fillRect(bx + bw - 3, wt, 3, bt - wt);
    const dx = 38; arch(c, dx, bt, 16, 22); c.fillStyle = '#2e2010'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    arch(c, dx, bt, 13, 20); c.fillStyle = lg(c, dx - 7, 0, dx + 7, 0, '#7c512a', '#4b2f16'); c.fill(); c.strokeStyle = 'rgba(30,16,6,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(dx, bt - 20); c.lineTo(dx, bt); c.stroke();
    c.fillStyle = '#dfe8ec'; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.arc(dx, wt + 9, 4.4, 0, 7); c.fill(); c.stroke(); // ancla
    c.strokeStyle = '#2b3a48'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(dx, wt + 6); c.lineTo(dx, wt + 13); c.moveTo(dx - 3, wt + 9); c.lineTo(dx + 3, wt + 9); c.moveTo(dx - 3.4, wt + 12); c.quadraticCurveTo(dx, wt + 15, dx + 3.4, wt + 12); c.stroke();
    const rp = () => { c.beginPath(); c.moveTo(bx - 6, wt + 2); c.lineTo(bx + bw / 2, wt - 20); c.lineTo(bx + bw + 6, wt + 2); c.closePath(); };
    tiles(c, rp, [bx - 6, wt - 20, bx + bw + 6, wt + 2], roof, R, 3.6, 5.4); roofShade(c, rp, bx + bw / 2, bx - 6, bx + bw + 6); outline(c, rp, 1.4);
    if (lvl >= 3) { c.strokeStyle = '#e9c54a'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 6, wt + 2); c.lineTo(bx + bw / 2, wt - 20); c.lineTo(bx + bw + 6, wt + 2); c.stroke(); }
    // grúa de carga (nivel 3+)
    if (lvl >= 3) {
      c.strokeStyle = '#5e3d1c'; c.lineWidth = 3; c.beginPath(); c.moveTo(70, dockY + 1); c.lineTo(70, dockY - 36); c.stroke();
      c.lineWidth = 2.4; c.beginPath(); c.moveTo(70, dockY - 36); c.lineTo(88, dockY - 30); c.moveTo(70, dockY - 22); c.lineTo(80, dockY - 31); c.stroke();
      c.strokeStyle = '#d8c9a8'; c.lineWidth = 1; c.beginPath(); c.moveTo(87, dockY - 30); c.lineTo(87, dockY - 18); c.stroke();
      c.fillStyle = '#8a5a2c'; c.strokeStyle = INK; c.lineWidth = 0.9; c.fillRect(83, dockY - 18, 9, 7); c.strokeRect(83, dockY - 18, 9, 7);
    }
    // cajas y barriles
    c.fillStyle = '#b4854a'; c.strokeStyle = INK; c.lineWidth = 0.9; c.fillRect(64, dockY - 8, 9, 9); c.strokeRect(64, dockY - 8, 9, 9); c.beginPath(); c.moveTo(64, dockY - 8); c.lineTo(73, dockY + 1); c.moveTo(73, dockY - 8); c.lineTo(64, dockY + 1); c.stroke();
    if (lvl >= 2) { c.fillRect(74, dockY - 5, 7, 6); c.strokeRect(74, dockY - 5, 7, 6); }
    barrel(c, 8, bt + 3, 0.8);
    if (lvl >= 5) { c.fillStyle = roof; c.strokeStyle = INK; c.lineWidth = 0.9; for (const sx of [bx + 8, bx + bw - 8]) { c.beginPath(); c.moveTo(sx - 3.5, wt - 2); c.lineTo(sx + 3.5, wt - 2); c.lineTo(sx + 3.5, wt + 10); c.lineTo(sx, wt + 7); c.lineTo(sx - 3.5, wt + 10); c.closePath(); c.fill(); c.stroke(); } }
    fringe(c, R, 48, 16, 55);
  }

  // ── Hospital (modos avanzados): casa encalada con cruz roja, huerto de hierbas y camilla ──
  function hospital(c, roof, lvl, owner, R) {
    ground(c, R, 48, 14);
    const bx = 24, bw = 62, wt = 52, bt = BASE - 2;
    const wing = (x, w, top) => { // ala encalada
      const body = () => { c.beginPath(); c.rect(x, top, w, bt - top); };
      c.save(); body(); c.clip(); bricks(c, x, top, w, bt - top, '#e6dcc2', R, 7, 13); cyl(c, x, top, w, bt - top, 0.18, 0.3); aoBottom(c, x, bt - 12, w, 12, 0.3); c.restore(); outline(c, body, 1.3);
      c.fillStyle = '#7a5230'; c.fillRect(x, top, 3, bt - top); c.fillRect(x + w - 3, top, 3, bt - top); // vigas
    };
    if (lvl >= 2) { wing(8, 22, 62); const rp2 = () => { c.beginPath(); c.moveTo(4, 64); c.lineTo(19, 50); c.lineTo(34, 64); c.closePath(); }; tiles(c, rp2, [4, 50, 34, 64], roof, R, 3.2, 5); roofShade(c, rp2, 19, 4, 34); outline(c, rp2, 1.2); windowArch(c, 19, 78, 6, 9); }
    wing(bx + (lvl >= 2 ? 6 : 0), bw - (lvl >= 2 ? 6 : 0), wt);
    const cx0 = bx + (lvl >= 2 ? 6 : 0), cw = bw - (lvl >= 2 ? 6 : 0), mid = cx0 + cw / 2;
    // puerta con arco y ventanas
    const dx = mid, dw = 14, dh = 21; arch(c, dx, bt, dw + 3, dh + 2); c.fillStyle = '#3a2a1a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    arch(c, dx, bt, dw, dh); c.fillStyle = lg(c, dx - 7, 0, dx + 7, 0, '#8a6038', '#56351a'); c.fill(); c.strokeStyle = 'rgba(30,16,6,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(dx, bt - dh); c.lineTo(dx, bt); c.stroke();
    windowArch(c, cx0 + 11, bt - 18, 7, 11); windowArch(c, cx0 + cw - 11, bt - 18, 7, 11);
    // cruz roja en un disco blanco sobre la puerta
    const cy2 = wt + 17; c.fillStyle = '#fbfaf4'; c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.arc(mid, cy2, 8, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#d4292a'; c.fillRect(mid - 2.2, cy2 - 6, 4.4, 12); c.fillRect(mid - 6, cy2 - 2.2, 12, 4.4);
    // tejado
    const rp = () => { c.beginPath(); c.moveTo(cx0 - 6, wt + 2); c.lineTo(mid, wt - 24); c.lineTo(cx0 + cw + 6, wt + 2); c.closePath(); };
    tiles(c, rp, [cx0 - 6, wt - 24, cx0 + cw + 6, wt + 2], roof, R, 3.6, 5.4); roofShade(c, rp, mid, cx0 - 6, cx0 + cw + 6); outline(c, rp, 1.4);
    const eg = c.createLinearGradient(0, wt + 2, 0, wt + 7); eg.addColorStop(0, 'rgba(0,0,0,.4)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = eg; c.fillRect(cx0, wt + 2, cw, 5);
    if (lvl >= 3) { c.strokeStyle = '#e9c54a'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx0 - 6, wt + 2); c.lineTo(mid, wt - 24); c.lineTo(cx0 + cw + 6, wt + 2); c.stroke(); }
    // chimenea con humo de hierbas
    const chx = cx0 + cw - 14; bricks(c, chx, wt - 20, 8, 22, '#bdb39a', R, 3, 4.5); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(chx, wt - 20, 8, 22); c.fillStyle = '#8a8070'; c.fillRect(chx - 1.5, wt - 23, 11, 4);
    // huerto de hierbas a la derecha
    for (let i = 0; i < 3; i++) { c.fillStyle = '#5a3a1c'; c.beginPath(); c.ellipse(97, bt - 9 + i * 5, 11, 2.6, 0, 0, 7); c.fill(); for (let k = 0; k < 6; k++) { c.fillStyle = k % 3 === 0 ? '#e8e0f4' : '#4aa04a'; c.beginPath(); c.arc(88 + k * 4 + (i % 2) * 2, bt - 11 + i * 5, 1.9, 0, 7); c.fill(); } }
    if (lvl >= 3) fence(c, 84, bt - 14, 108, bt - 14, 4, R);
    // camilla / tienda de campaña
    if (lvl >= 4) { c.fillStyle = '#f2ecd8'; c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(4, bt + 2); c.lineTo(14, bt - 14); c.lineTo(24, bt + 2); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#d4292a'; c.fillRect(12.8, bt - 8, 2.4, 7); c.fillRect(10.8, bt - 6, 6.4, 2.4); }
    barrel(c, 22, bt + 3, 0.7);
    if (lvl >= 5) { for (const sx of [cx0 + 6, cx0 + cw - 6]) { c.fillStyle = '#fbfaf4'; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(sx - 3.5, wt + 18); c.lineTo(sx + 3.5, wt + 18); c.lineTo(sx + 3.5, wt + 30); c.lineTo(sx, wt + 27); c.lineTo(sx - 3.5, wt + 30); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#d4292a'; c.fillRect(sx - 0.9, wt + 20, 1.8, 6); c.fillRect(sx - 2.4, wt + 22, 4.8, 1.8); } }
    fringe(c, R, 48, 16, 55);
  }

  Art.flagPos = function (type, lvl) {
    if (type === 'village') return [lvl >= 4 ? 59 : 54, hutApex(lvl) - 2];
    if (type === 'tower') return [55, TOWER_APEX[lvl] - 2];
    if (type === 'castle') return [55, CASTLE_APEX[lvl] - 2];
    if (type === 'farm') return [74, 34];
    if (type === 'stable') return [55, lvl >= 4 ? 0 : 40];
    if (type === 'armory') return [55, 31];
    if (type === 'archers') return [54, 32];
    if (type === 'hospital') return [55, 28];
    if (type === 'port') return [38, 34];
    return [54, 20];
  };

  Art.sprite = function (type, owner, lvl) {
    const key = type + owner + lvl;
    if (this.sprites[key]) return this.sprites[key];
    const SZ = 110, SS = this.ultra ? 1.9 : 1.5, o = mkCanvas(Math.ceil(SZ * this.K * SS), Math.ceil(SZ * this.K * SS)), c = o.getContext('2d');
    c.scale(this.K * SS, this.K * SS);
    const R = rngf(hash(key) || 1);
    ({ village, farm, mine, tower, castle, stable, armory, archers, hospital, port })[type].call(Art, c, ROOF[owner], lvl, owner, R);
    return (this.sprites[key] = o);
  };

  // ── Murallas: anillo de piedra con sillares, almenas, torreones y portón (mitad trasera y mitad delantera por separado) ──
  Art.wall = function (lvl, big) {
    const key = 'wall' + lvl + (big ? 'B' : 'S');
    if (this.sprites[key]) return this.sprites[key];
    const SS = this.ultra ? 1.9 : 1.5, k = this.K * SS, rx = big ? 82 : 66, ry = rx * 0.5, h = lvl >= 2 ? 25 : 17, top = h + 22, pad = 18;
    const w = Math.ceil(2 * rx + 2 * pad + 20), hh = Math.ceil(2 * ry + top + 2 * pad), cx = w / 2, cy = hh - ry - pad;
    const R = rngf(hash(key));
    const base = lvl >= 2 ? [186, 180, 166] : [166, 158, 142], dark = 'rgba(38,30,20,.4)';
    const rgb = (m) => `rgb(${Math.round(base[0] * m)},${Math.round(base[1] * m)},${Math.round(base[2] * m)})`;
    const lightAt = (th, inner) => { let d = -(Math.cos(th) * 0.86 + Math.sin(th) * 0.5); if (inner) d = -d; return 0.62 + 0.42 * Math.max(-1, Math.min(1, d)); };
    const P = (th, dy = 0, r = 1) => [cx + rx * r * Math.cos(th), cy + ry * r * Math.sin(th) - dy];
    const half = (front) => {
      const cv = mkCanvas(Math.ceil(w * k), Math.ceil(hh * k)), c = cv.getContext('2d'); c.scale(k, k);
      const t0 = front ? 0 : Math.PI, t1 = t0 + Math.PI, step = Math.PI / 90;
      // cara del muro (exterior delante, interior detrás)
      for (let th = t0; th < t1 - 1e-6; th += step) {
        const a = P(th), b = P(th + step), at = P(th, h), bt = P(th + step, h), m = lightAt(th + step / 2, !front);
        c.fillStyle = rgb(m); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(bt[0], bt[1]); c.lineTo(at[0], at[1]); c.closePath(); c.fill();
        c.fillStyle = `rgba(0,0,0,${0.06 + 0.1 * R()})`; if (R() < 0.35) c.fill(); // variación de sillares
      }
      // hiladas y juntas
      c.lineWidth = 0.7; c.strokeStyle = dark; const courses = lvl >= 2 ? 4 : 3;
      for (let i = 1; i < courses; i++) { c.beginPath(); for (let th = t0; th <= t1 + 1e-6; th += step) { const p = P(th, h * i / courses); th === t0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); } c.stroke(); }
      for (let i = 0; i < courses; i++) for (let th = t0 + ((i % 2) ? 0.07 : 0); th < t1; th += 0.14) { const a = P(th, h * i / courses), b = P(th, h * (i + 1) / courses); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      // contorno inferior y pie de muro
      c.strokeStyle = 'rgba(30,22,12,.75)'; c.lineWidth = 1.4; c.beginPath(); for (let th = t0; th <= t1 + 1e-6; th += step) { const p = P(th); th === t0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); } c.stroke();
      // adarve (parte superior) y almenas
      c.strokeStyle = rgb(1.12); c.lineWidth = 5; c.beginPath(); for (let th = t0; th <= t1 + 1e-6; th += step) { const p = P(th, h); th === t0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); } c.stroke();
      c.strokeStyle = 'rgba(30,22,12,.7)'; c.lineWidth = 1; c.beginPath(); for (let th = t0; th <= t1 + 1e-6; th += step) { const p = P(th, h, 1.04); th === t0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); } c.stroke();
      for (let th = t0 + 0.04; th < t1; th += 0.13) {
        const p = P(th, h, 1.02), m = lightAt(th, !front);
        c.fillStyle = rgb(m * 1.02); c.fillRect(p[0] - 2.8, p[1] - 6.5, 5.6, 6.5); c.fillStyle = rgb(Math.min(1.25, m * 1.3)); c.fillRect(p[0] - 2.8, p[1] - 7.4, 5.6, 1.8);
        c.strokeStyle = 'rgba(30,22,12,.7)'; c.lineWidth = 0.8; c.strokeRect(p[0] - 2.8, p[1] - 7.4, 5.6, 7.4);
      }
      // torreones redondos
      const tw = [];
      for (let i = 0; i < 8; i++) { const th = i * Math.PI / 4 + Math.PI / 8 - (i === 2 ? 0 : 0); if ((Math.sin(th) >= 0) === front) tw.push(th); }
      if (front) tw.push(Math.PI / 2 - 0.2, Math.PI / 2 + 0.2);
      tw.sort((a, b) => Math.sin(a) - Math.sin(b));
      for (const th of tw) {
        const [tx, ty] = P(th), tr = 7.5, tH = h + 9, gt = front && Math.abs(th - Math.PI / 2) < 0.25;
        if (gt) continue; // el portón se dibuja entre los dos torreones
        const g = c.createLinearGradient(tx - tr, 0, tx + tr, 0); g.addColorStop(0, rgb(1.12)); g.addColorStop(0.55, rgb(0.9)); g.addColorStop(1, rgb(0.62));
        c.fillStyle = g; c.beginPath(); c.moveTo(tx - tr, ty); c.lineTo(tx - tr, ty - tH); c.ellipse(tx, ty - tH, tr, tr * 0.5, 0, Math.PI, 0, true); c.lineTo(tx + tr, ty); c.ellipse(tx, ty, tr, tr * 0.5, 0, 0, Math.PI); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(30,22,12,.8)'; c.lineWidth = 1.1; c.stroke();
        c.strokeStyle = dark; c.lineWidth = 0.6; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(tx, ty - tH * i / 4, tr, tr * 0.5, 0, 0, Math.PI); c.stroke(); }
        c.fillStyle = rgb(1.18); c.beginPath(); c.ellipse(tx, ty - tH, tr, tr * 0.5, 0, 0, 7); c.fill(); c.stroke();
        if (lvl >= 2) { // tejado cónico
          const rg = c.createLinearGradient(tx - tr, 0, tx + tr, 0); rg.addColorStop(0, '#9a4a3a'); rg.addColorStop(1, '#5a241c');
          c.fillStyle = rg; c.beginPath(); c.moveTo(tx - tr - 1.5, ty - tH); c.lineTo(tx, ty - tH - 15); c.lineTo(tx + tr + 1.5, ty - tH); c.closePath(); c.fill(); c.strokeStyle = '#2a0e08'; c.lineWidth = 1; c.stroke();
        } else for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; c.fillStyle = rgb(1.0); c.fillRect(tx + Math.cos(a) * tr * 0.9 - 1.6, ty - tH + Math.sin(a) * tr * 0.45 - 4.5, 3.2, 4.5); }
        c.fillStyle = '#1c140c'; c.fillRect(tx - 1, ty - tH * 0.6, 2, 6); // saetera
      }
      if (front) { // portón con arco y puertas de madera
        const [gx, gy] = P(Math.PI / 2), gw = 8, gh = h * 0.78;
        const g = c.createLinearGradient(0, gy - gh, 0, gy); g.addColorStop(0, '#4a2f16'); g.addColorStop(1, '#2a1a0a');
        c.fillStyle = rgb(1.1); c.beginPath(); c.moveTo(gx - gw - 2, gy); c.lineTo(gx - gw - 2, gy - gh); c.arc(gx, gy - gh, gw + 2, Math.PI, 0); c.lineTo(gx + gw + 2, gy); c.closePath(); c.fill(); c.strokeStyle = 'rgba(30,22,12,.8)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = g; c.beginPath(); c.moveTo(gx - gw, gy); c.lineTo(gx - gw, gy - gh); c.arc(gx, gy - gh, gw, Math.PI, 0); c.lineTo(gx + gw, gy); c.closePath(); c.fill();
        c.strokeStyle = '#1a0e06'; c.lineWidth = 0.8; for (let x = -gw + 3; x < gw; x += 3.2) { c.beginPath(); c.moveTo(gx + x, gy); c.lineTo(gx + x, gy - gh - Math.sqrt(Math.max(0, gw * gw - x * x))); c.stroke(); }
        c.strokeStyle = '#6a6a6a'; c.lineWidth = 1.3; for (const f of [0.3, 0.65]) { c.beginPath(); c.moveTo(gx - gw, gy - gh * f); c.lineTo(gx + gw, gy - gh * f); c.stroke(); }
        c.fillStyle = '#c9a24d'; c.beginPath(); c.arc(gx - 1.6, gy - gh * 0.4, 0.9, 0, 7); c.arc(gx + 1.6, gy - gh * 0.4, 0.9, 0, 7); c.fill();
      }
      return cv;
    };
    return (this.sprites[key] = { back: half(false), front: half(true), w, h: hh, cx, cy, rx });
  };
})();
