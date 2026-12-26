'use strict';
/* Modos añadidos en v1.14: Asedio, Evento semanal, Ruta de la Seda y Reto por código.
   Se carga después de game.js y usa sus globales (newGame, screen, resultHtml, endGate, loadSave…).
   Ganchos en game.js: m2Init (newGame), m2Tick (update), m2Info (HUD), m2Check (checkEnd) y m2End (endGame). */

const M2_MODES = ['siege', 'weekly', 'silk', 'code'];

// ───────── Asedio: defiende tu castillo amurallado contra 10 oleadas ─────────
const SIEGE_TOTAL = 10;
function siegeWaveInfo(w) { // tipo de la oleada w (1..10)
  if (w % 5 === 0) return { name: 'Gran asalto', mul: 1, spd: 0.9, pow: 2.6, boss: true, hit: 'castle' };
  const k = w % 3;
  if (k === 1) return { name: 'Infantería', mul: 1, spd: 1, pow: 1.15, hit: 'any' };
  if (k === 2) return { name: 'Jinetes', mul: 0.8, spd: 1.8, pow: 1.1, fast: true, hit: 'any' };
  return { name: 'Arietes', mul: 0.4, spd: 0.65, pow: 3.6, hit: 'castle' };
}
function siegeSetup() {
  for (const n of G.nodes) if (n.owner === 2) { n.owner = 0; n.troops = 10; }
  G.owners[2].ai = false;
  const home = G.nodes.find((n) => n.owner === 1 && n.type === 'castle') || G.nodes.find((n) => n.owner === 1);
  home.type = 'castle'; home.lvl = 3; home.wall = 2; home.troops = 40;
  const near = G.nodes.filter((n) => !n.owner).sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y)).slice(0, 2);
  for (const n of near) { n.type = 'tower'; n.owner = 1; n.lvl = 2; n.wall = 1; n.troops = 14; n.pop = 0.5; }
  G.terrDirty = true;
  G.m2 = { kind: 'siege', wave: 0, next: 22, home: home.id };
}
function siegeTick(dt) {
  const M = G.m2; if (M.wave >= SIEGE_TOTAL) return;
  M.next -= dt; if (M.next > 0) return;
  const w = ++M.wave, T = siegeWaveInfo(w);
  M.next = Math.max(18, 34 - w); if (w >= SIEGE_TOTAL) M.next = 1e9;
  const total = Math.round((18 + w * 10) * T.mul), groups = Math.min(3, 1 + Math.floor(w / 3));
  const mine = G.nodes.filter((n) => n.owner === 1), home = G.nodes[M.home];
  if (!mine.length) return;
  const spawns = G.nodes.filter((n) => n.owner !== 1).sort((a, b) => Math.hypot(b.x - home.x, b.y - home.y) - Math.hypot(a.x - home.x, a.y - home.y)).slice(0, Math.max(groups, 3));
  for (let i = 0; i < groups; i++) {
    const sp = spawns[(i + w) % spawns.length], tg = T.hit === 'castle' && home.owner === 1 ? home : mine[(Math.random() * mine.length) | 0];
    const sh = sp && shortestPath(sp.id, tg.id);
    if (!sh || sh.path.length < 2) continue;
    G.armies.push({ owner: 2, count: Math.round(total / groups), path: sh.path, seg: 0, pos: 0, x: sp.x, y: sp.y, boss: !!T.boss, spd: T.spd, pow: T.pow, fast: !!T.fast });
    burst(sp.x, sp.y, true);
  }
  for (const n of G.nodes) if (n.owner === 1) n.troops = Math.min(nodeCap(n), n.troops + 4);
  if (w === 5) G.spCd = {};
  toast(`Oleada ${w}/${SIEGE_TOTAL}: ${T.name}${w === SIEGE_TOTAL ? ' · ¡la última!' : ''}`); Sound.lose();
}

// ───────── Evento semanal: una regla distinta cada semana ─────────
const WEEKLY = [
  { id: 'meteor', name: 'Lluvia de meteoros', ic: 'meteor', desc: 'Cada pocos segundos cae un meteoro sobre un edificio y aniquila el 40 % de su guarnición. Para todos por igual.' },
  { id: 'prod2', name: 'Producción doble', ic: 'up', desc: 'Todos los edificios producen soldados el doble de rápido. Las partidas son vertiginosas.' },
  { id: 'fog', name: 'Noche cerrada', ic: 'eye', desc: 'Niebla de guerra: solo ves cerca de tus edificios y tropas. Explora antes de atacar.' },
  { id: 'chaos', name: 'Semana del caos', ic: 'bolt', desc: 'Terremotos, plagas y tormentas cada pocos segundos (avisan 3 s antes).' },
  { id: 'limited', name: 'Cada soldado cuenta', ic: 'sword', desc: 'Reserva limitada de 120 soldados por reino: cuando se acaba, no hay más.' },
  { id: 'empire', name: 'Semana del Imperio', ic: 'castle', desc: 'Murallas, minas de oro, arqueros y hospitales, con autonivel y traspaso de tropas.' },
];
const WEEKLY_EXTRA_WINS = 3; // victorias semanales para el estandarte de evento
function weekNo(d = new Date()) { return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 + 3) / 7); } // las semanas empiezan el lunes
const weekRule = (w = weekNo()) => WEEKLY[w % WEEKLY.length];
function weekDaysLeft(d = new Date()) { return 7 - ((Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) + 3) % 7); }
function weeklyCfg(w = weekNo()) {
  const r = weekRule(w), cfg = { mode: 'weekly', label: 'Evento · ' + r.name, n: 16, enemies: 3, diff: 1, neutral: 1, seed: 7000 + w * 13, par: 600, week: w, rule: r.id, biome: ['verde', 'otono', 'desierto', 'nieve'][w % 4] };
  if (r.id === 'prod2') cfg.prodMul = 2;
  if (r.id === 'fog') cfg.fog = true;
  if (r.id === 'chaos') cfg.events = true;
  if (r.id === 'limited') cfg.rules = { limited: 120 };
  if (r.id === 'empire') Object.assign(cfg, { mines: 0.16, archers: 0.14, hospitals: 0.12, rules: IMPERIO_RULES });
  return cfg;
}
function meteorTick(dt) {
  const M = G.m2; M.next -= dt; if (M.next > 0) return;
  M.next = 11 + Math.random() * 6;
  const cand = G.nodes.filter((n) => n.owner && n.troops >= 6); if (!cand.length) return;
  const n = cand[(Math.random() * cand.length) | 0], lost = Math.floor(n.troops * 0.4);
  n.troops -= lost; n.hit = 0.4; addFx(n.x, n.y - 40, '☄ -' + lost, '#ffb070'); impact(7, 0.45, 50); burst(n.x, n.y, true);
}

// ───────── Ruta de la Seda: gana quien acumule más oro comercial ─────────
const SILK_GOAL = 1200;
const silkInc = (n) => (n.type === 'mine' ? 2.2 * n.lvl : n.type === 'port' ? 1.2 : n.type === 'castle' ? 0.6 : n.type === 'village' ? 0.35 : 0.2);
function silkSetup() {
  G.m2 = { kind: 'silk', goal: G.cfg.goal || SILK_GOAL, gold: {}, prev: {} };
  for (const o in G.owners) G.m2.gold[o] = 0;
  for (const n of G.nodes) if (n.type === 'mine') G.m2.prev[n.id] = n.owner;
  const g0 = G; setTimeout(() => { if (G === g0 && !G.over) toast('Ruta de la Seda: las minas dan oro comercial. ¡Conquístalas y roba las del rival!'); }, 900);
}
function silkTick(dt) {
  const M = G.m2; M.rate = {};
  for (const n of G.nodes) if (n.owner) { const i = silkInc(n) * (G.prodMul || 1); M.rate[n.owner] = (M.rate[n.owner] || 0) + i; }
  for (const n of G.nodes) if (n.type === 'mine') { // al conquistar una mina se roba parte del oro del dueño anterior
    const p = M.prev[n.id];
    if (p !== n.owner) {
      if (p && n.owner && !allied(p, n.owner)) { const amt = Math.min(M.gold[p] || 0, 60); M.gold[p] -= amt; M.gold[n.owner] += amt; if (amt >= 1) addFx(n.x, n.y - 40, '+' + Math.round(amt) + ' 🪙', '#ffe27a'); }
      M.prev[n.id] = n.owner;
    }
  }
  for (const o in M.rate) {
    if (G.owners[o].out) continue;
    M.gold[o] += M.rate[o] * dt;
    if (M.gold[o] >= M.goal && !G.over) { endGame(isHuman(o) || allied(G.me, o)); return; }
  }
}

// ───────── Reto por código: mismo mapa para ti y tus amigos ─────────
const codeSum = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 1296; return h.toString(36).padStart(2, '0'); };
function codeMake(c) { const body = [c.seed.toString(36), c.en, c.diff, c.n.toString(36), c.time ? Math.round(c.time).toString(36) : '0'].join('-'); return 'BL-' + body + '-' + codeSum(body); }
function codeParse(txt) {
  const p = String(txt || '').trim().toLowerCase().replace(/\s+/g, '').split('-');
  if (p.length !== 7 || p[0] !== 'bl') return null;
  if (codeSum(p.slice(1, 6).join('-')) !== p[6]) return null;
  const c = { seed: parseInt(p[1], 36), en: +p[2], diff: +p[3], n: parseInt(p[4], 36), time: parseInt(p[5], 36) || 0 };
  if (![c.seed, c.en, c.diff, c.n].every(Number.isFinite) || c.en < 1 || c.en > 5 || c.diff < 0 || c.diff > 2 || c.n < 10 || c.n > 30 || c.seed < 1) return null;
  return c;
}
function codeCfg(c) {
  return { mode: 'code', label: 'Reto por código', n: Math.max(c.n, 2 * c.en + 8), enemies: c.en, diff: c.diff, neutral: 1, seed: c.seed, par: c.time || 420, biome: ['verde', 'otono', 'desierto', 'nieve'][c.seed % 4], code: c };
}

// ───────── Ganchos del motor ─────────
function m2Init(cfg) {
  G.m2 = null;
  if (cfg.mode === 'siege') siegeSetup();
  else if (cfg.mode === 'weekly') G.m2 = { kind: 'weekly', next: 9, rule: cfg.rule };
  else if (cfg.mode === 'silk') silkSetup();
  else if (cfg.mode === 'code') G.m2 = { kind: 'code' };
}
function m2Tick(dt) {
  const k = G.m2.kind;
  if (k === 'siege') siegeTick(dt);
  else if (k === 'silk') silkTick(dt);
  else if (k === 'weekly' && G.m2.rule === 'meteor') meteorTick(dt);
}
function m2Info(el) {
  const M = G.m2; if (!M) return false;
  let t = '';
  if (M.kind === 'siege') { const foes = G.armies.filter((a) => a.owner === 2 && a.count > 0).length; t = `🏰 Oleada ${M.wave}/${SIEGE_TOTAL}${M.wave < SIEGE_TOTAL ? ` · próxima en ${Math.max(0, Math.ceil(M.next))} s · Próx: ${siegeWaveInfo(M.wave + 1).name}` : ' · ¡aguanta!'} · Columnas enemigas: ${foes}`; }
  else if (M.kind === 'silk') { const nm = (o) => (+o === 1 ? 'Tú' : OWNER_NAME[o].replace('Reino ', '')); t = '🪙 ' + Object.keys(M.gold).filter((o) => !G.owners[o].out).map((o) => `${nm(o)} ${Math.floor(M.gold[o])}/${M.goal}`).join(' · '); }
  else if (M.kind === 'weekly') t = '📅 ' + weekRule(G.cfg.week).name;
  else if (M.kind === 'code') t = G.cfg.code.time ? `🔗 Tiempo a batir: ${fmtTime(G.cfg.code.time)} · Ahora ${fmtTime(G.time)}` : '🔗 Reto nuevo · ' + fmtTime(G.time);
  if (!t) return false;
  el.classList.remove('hidden'); el.textContent = t; return true;
}
function m2Check(humanAlive) { // true = el modo ya decidió el final y checkEnd no debe seguir
  const M = G.m2; if (!M || M.kind !== 'siege') return false;
  const home = G.nodes[M.home];
  if (home.owner !== 1 || !humanAlive) { endGame(false); return true; }
  if (M.wave >= SIEGE_TOTAL && !G.armies.some((a) => a.owner === 2 && a.count > 0)) endGame(true);
  return true;
}
function m2End(win) {
  const c = G.cfg, s = loadSave(), S = stats(), tiles = [['sword', Math.round(S.killed), 'Enemigos abatidos'], ['skull', Math.round(S.lost), 'Soldados perdidos'], ['castle', S.cap, 'Edificios capturados'], ['rubble', S.blost, 'Edificios perdidos']];
  let title = win ? '¡VICTORIA!' : 'DERROTA', sub = '', chips = [`${ico('clock')} ${fmtTime(G.time)}`], gain = 0, extraBtns = [], onExtra = null;
  if (c.mode === 'siege') {
    const wave = G.m2.wave, rec = wave > ((s.siegeBest || {}).wave || 0) || (win && !(s.siegeBest || {}).won);
    gain = wave * 8 + (win ? 90 : 0); if (rec) s.siegeBest = { wave, won: win };
    title = win ? '¡ASEDIO RECHAZADO!' : '¡EL CASTILLO CAYÓ!'; sub = win ? 'Resististe las 10 oleadas.' : rec ? '¡Nuevo récord de oleada!' : `Récord: oleada ${(s.siegeBest || {}).wave}`;
    chips.unshift(`Oleada ${wave}/${SIEGE_TOTAL}`);
  } else if (c.mode === 'silk') {
    const mine = Math.floor(G.m2.gold[1] || 0); gain = win ? Math.round(10 * DIFFS[c.diff].reward + mine / 60) : 8;
    title = win ? '¡COMERCIANTE SUPREMO!' : 'DERROTA'; sub = win ? '' : 'Los rivales controlaron la ruta.'; chips.unshift(`🪙 ${mine}/${G.m2.goal}`);
  } else if (c.mode === 'weekly') {
    const w = (s.weekly = Object.assign({ week: 0, done: false, wins: 0 }, s.weekly));
    if (w.week !== c.week) { w.week = c.week; w.done = false; }
    gain = win ? 40 : 0;
    if (win) {
      if (!w.done) { w.done = true; w.wins++; gain += 250; sub = '¡Primera victoria de la semana! +250 de bonus.'; if (w.wins >= WEEKLY_EXTRA_WINS && !(s.skins || []).includes('evento')) { s.skins = (s.skins || []).concat('evento'); sub += ' ¡Estandarte de Evento desbloqueado!'; } }
      else sub = 'Evento superado de nuevo.';
    } else sub = 'Inténtalo otra vez: el evento dura toda la semana.';
    title = win ? '¡EVENTO SUPERADO!' : 'DERROTA';
  } else if (c.mode === 'code') {
    const cd = c.code, t = Math.round(G.time); gain = win ? 15 : 0;
    if (win) {
      const mine = codeMake({ seed: cd.seed, en: cd.en, diff: cd.diff, n: cd.n, time: t }), beat = cd.time && t < cd.time;
      title = cd.time ? (beat ? '¡LE GANASTE AL RETO!' : '¡VICTORIA!') : '¡RETO COMPLETADO!';
      sub = cd.time ? (beat ? `Superaste ${fmtTime(cd.time)} con ${fmtTime(t)}.` : `Ganaste, pero el reto era ${fmtTime(cd.time)}. Te faltaron ${t - cd.time} s.`) : 'Comparte tu código y reta a un amigo a hacerlo más rápido.';
      chips.push(`<b>${mine}</b>`); extraBtns = [{ id: 'share', t: 'Copiar código', ic: 'copy' }];
      onExtra = () => { try { navigator.clipboard.writeText(mine); } catch (e) { /* sin portapapeles */ } $('#share span').textContent = '¡Copiado!'; };
    } else sub = 'Tu reino cayó. El mismo código te dará el mismo mapa.';
  }
  if (gain) { s.gold += gain; chips.push(`<i class="coin"></i>+${gain}`); }
  writeSave(s);
  if (win) Sound.victory(); else Sound.defeat();
  endGate(win, () => {
    screen(resultHtml({ win, title, sub, chips, tiles, btns: [{ id: 'retry', t: 'Reintentar', ic: 'restart', cls: 'main' }, ...extraBtns, { id: 'menu', t: 'Menú', ic: 'door' }] }), true);
    $('#retry').onclick = () => { hideScreen(); newGame(c); }; $('#menu').onclick = menuScreen;
    if (onExtra) $('#share').onclick = onExtra;
  });
}

// ───────── Pantallas ─────────
function m2Hero(type, lvl) { try { scr.querySelector('.hero canvas').getContext('2d').drawImage(Art.sprite(type, 1, lvl), 0, 0, 200, 200); } catch (e) { /* sin sprites */ } }
function siegeScreen() {
  const b = loadSave().siegeBest;
  screen(`<div class="gscr"><div class="gBanner"><i></i><h3>Asedio</h3><i></i></div>
    <div class="hero"><canvas width="200" height="200"></canvas></div>
    <p class="rsSub">Tu castillo está amurallado y te acompañan dos torres. Diez oleadas de <b>infantería</b>, <b>jinetes</b> y <b>arietes</b> (lentos pero devastadores) vienen a por él. Cada 5 llega un <b>gran asalto</b>. Si el castillo cae, pierdes.</p>
    <div class="rsTiles"><div class="rsTile">${ico('trophy')}<b>${b ? (b.won ? '10/10' : b.wave + '/' + SIEGE_TOTAL) : '—'}</b><small>Mejor asedio</small></div><div class="rsTile">${ico('castle')}<b>${SIEGE_TOTAL}</b><small>Oleadas</small></div><div class="rsTile"><i class="coin"></i><b>+8</b><small>Oro por oleada (+90 al ganar)</small></div></div>
    <button class="gbtn main" id="go">${ico('play')}<span>¡Defender!</span></button><button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div>`);
  m2Hero('castle', 3);
  $('#go').onclick = () => { hideScreen(); newGame({ mode: 'siege', label: 'Asedio', n: 13, enemies: 1, diff: 1, neutral: 0.9, gold: 60, seed: 1 + Math.floor(Math.random() * 99999), par: 1 }); };
  $('#back').onclick = modesScreen;
}
function weeklyScreen() {
  const s = loadSave(), w = Object.assign({ week: 0, done: false, wins: 0 }, s.weekly), r = weekRule(), done = w.week === weekNo() && w.done, left = weekDaysLeft();
  screen(`<div class="gscr"><div class="gBanner"><i></i><h3>Evento semanal</h3><i></i></div>
    <div class="hero"><canvas width="200" height="200"></canvas></div>
    <div class="gChip"><b>${ico(r.ic)} ${r.name}</b></div>
    <p class="rsSub">${r.desc}</p>
    <div class="rsTiles"><div class="rsTile">${ico('clock')}<b>${left} d</b><small>Hasta la próxima regla</small></div><div class="rsTile">${ico('trophy')}<b>${w.wins}/${WEEKLY_EXTRA_WINS}</b><small>Semanas ganadas (estandarte)</small></div><div class="rsTile"><i class="coin"></i><b>${done ? '+40' : '+290'}</b><small>${done ? 'Ya cobraste el bonus' : 'Primera victoria: 250 de bonus'}</small></div></div>
    <p class="sub">Mismo mapa para todos esta semana · 3 rivales · Coronel. Con ${WEEKLY_EXTRA_WINS} semanas ganadas desbloqueas el estandarte <b>Evento</b> (Tienda → Estandartes).</p>
    <button class="gbtn main" id="go">${ico('play')}<span>Jugar el evento</span></button><button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div>`);
  m2Hero('castle', 5);
  $('#go').onclick = () => { hideScreen(); newGame(weeklyCfg()); };
  $('#back').onclick = modesScreen;
}
function silkScreen() {
  screen(`<div class="gscr"><div class="gBanner"><i></i><h3>Ruta de la Seda</h3><i></i></div>
    <div class="hero"><canvas width="200" height="200"></canvas></div>
    <p class="rsSub">Aquí manda el comercio. Las <b>minas</b> dan mucho oro comercial; aldeas, puertos y castillos, un poco. El primero que reúna <b>${SILK_GOAL}</b> gana, o eliminando a todos los rivales. Conquistar una mina rival <b>le roba hasta 60 de oro</b>.</p>
    <div class="row"><label>Rivales<select id="kEn"><option>1</option><option selected>2</option><option>3</option></select></label>
    <label>Dificultad<select id="kDf"><option value="0">Teniente</option><option value="1" selected>Coronel</option><option value="2">General</option></select></label></div>
    <button class="gbtn main" id="go">${ico('play')}<span>¡A comerciar!</span></button><button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div>`);
  m2Hero('mine', 3);
  $('#go').onclick = () => { const en = +$('#kEn').value; hideScreen(); newGame({ mode: 'silk', label: 'Ruta de la Seda', n: 12 + 2 * en, enemies: en, diff: +$('#kDf').value, neutral: 1, mines: 0.6, goal: SILK_GOAL, seed: 1 + Math.floor(Math.random() * 99999), par: 420 }); };
  $('#back').onclick = modesScreen;
}
function codeScreen() {
  screen(`<div class="gscr"><div class="gBanner"><i></i><h3>Reto por código</h3><i></i></div>
    <div class="hero"><canvas width="200" height="200"></canvas></div>
    <p class="rsSub">Crea un reto, gánalo y comparte el <b>código</b>: tu amigo jugará exactamente el mismo mapa y tendrá que superar tu tiempo. También puedes pegar el código que te envíen.</p>
    <div class="row"><input id="cCode" placeholder="Pega aquí un código (BL-…)" autocomplete="off" autocapitalize="off" spellcheck="false" style="min-width:min(300px,80vw);text-align:center"><button class="gbtn main" id="cPlay">${ico('play')}<span>Jugar código</span></button></div>
    <p class="sub" id="cMsg"></p>
    <div class="row"><label>Rivales<select id="cEn"><option>1</option><option selected>2</option><option>3</option></select></label>
    <label>Dificultad<select id="cDf"><option value="0">Teniente</option><option value="1" selected>Coronel</option><option value="2">General</option></select></label>
    <label>Edificios<select id="cN"><option>12</option><option selected>16</option><option>22</option></select></label></div>
    <button class="gbtn" id="cNew">${ico('restart')}<span>Crear reto nuevo</span></button><button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div>`);
  m2Hero('stable', 3);
  $('#cPlay').onclick = () => { const c = codeParse($('#cCode').value); if (!c) { $('#cMsg').textContent = 'Código no válido: revisa que esté completo.'; return; } hideScreen(); newGame(codeCfg(c)); };
  $('#cNew').onclick = () => { hideScreen(); newGame(codeCfg({ seed: 1 + Math.floor(Math.random() * 99999), en: +$('#cEn').value, diff: +$('#cDf').value, n: +$('#cN').value, time: 0 })); };
  $('#back').onclick = modesScreen;
}
