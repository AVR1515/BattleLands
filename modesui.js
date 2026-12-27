'use strict';
/* Pantallas de selección de partida (v1.15): lista de Modos con panel de detalle y Batalla personalizada en 4 pasos.
   Se carga después de game.js y modes2.js. Los datos de cada modo están en MODES (game.js). */

// Escenas de vista previa extra (las demás están en PV, game.js); se añaden la primera vez que se abre una pantalla
const PV_EXTRA = {
  silk: { bg: 'dusk', b: [['castle', 1, 3, .18, .7, .4], ['mine', 0, 3, .55, .38, .3], ['mine', 2, 3, .84, .66, .3]], a: [[0, 1, 1, 5, .12, 0], [2, 1, 2, 4, .1, .4]], hud: '🪙 Tú 340/1200' },
  weekly: { bg: 'night', b: [['castle', 1, 4, .2, .7, .42], ['castle', 2, 4, .8, .32, .42], ['village', 0, 2, .52, .52, .26]], a: [[0, 2, 1, 5, .12, 0], [1, 0, 2, 4, .1, .4]], hud: '📅 Evento semanal' },
  code: { bg: 'grass', b: [['castle', 1, 3, .2, .7, .42], ['village', 0, 2, .56, .4, .28], ['castle', 2, 3, .82, .3, .4]], a: [[0, 1, 1, 5, .13, 0], [0, 2, 1, 4, .11, .5]], hud: '🔗 Tiempo a batir 2:30' },
  puzzle: { bg: 'parch', b: [['armory', 1, 2, .2, .7, .36], ['tower', 2, 2, .8, .3, .3], ['village', 0, 2, .5, .5, .26]], a: [[0, 2, 1, 4, .1, 0], [0, 1, 1, 3, .09, .5]], hud: 'Envíos 1/3' },
};
function pvExtra() { if (!PV.silk) Object.assign(PV, PV_EXTRA); }

// ───────── Pantalla de Modos: lista + panel de detalle ─────────
let mzSel = 'campaign';
function modeInfoLine(id) {
  const s = loadSave();
  if (id === 'campaign') return `${Object.values(s.cStars || {}).filter((x) => x > 0).length}/${MISSIONS.length} niveles`;
  if (id === 'rogue') { const rb = s.rogueBest; return rb ? `Mejor run: ${rb.won ? '¡completada!' : `batalla ${rb.battle}/${ROGUE_LEN}`}` : 'Sin runs aún'; }
  if (id === 'conquest') { const q = cqLoad(); return q ? `En curso: turno ${q.turn} · ${q.owners.filter((o) => o === 1).length}/${CQ_REGIONS.length}` : '12 regiones'; }
  if (id === 'mundial') return '40 edificios · islas';
  if (id === 'survival') { const b = s.siegeBest; return `${s.survBest ? 'Récord: oleada ' + s.survBest.wave : 'Sin récord aún'} · Asedio: ${b ? (b.won ? 'completado' : 'oleada ' + b.wave) : '—'}`; }
  if (id === 'puzzle') return Object.values(s.puz || {}).reduce((a, b) => a + b, 0) + '/' + PUZZLES.length * 3 + ' ★';
  if (id === 'weekly') { const r = weekRule(), w = s.weekly; return r.name + (w && w.week === weekNo() && w.done ? ' ✓' : ''); }
  if (id === 'skirmish') return 'Conquista · Trono · Reloj · Oro · Equipos';
  if (id === 'duel') return 'Multitáctil · sin IA';
  if (id === 'editor') { const n = savedMaps().length; return n ? n + (n === 1 ? ' mapa guardado' : ' mapas guardados') : 'Sin mapas aún'; }
  return '';
}
const MZ_ART = { campaign: ['castle', 3], rogue: ['castle', 4], conquest: ['castle', 2], mundial: ['port', 4], survival: ['tower', 4], puzzle: ['armory', 2], weekly: ['castle', 5], skirmish: ['castle', 3], duel: ['castle', 3], editor: ['village', 2] };
const MZ_OPEN = () => ({ campaign: campaignScreen, rogue: rogueScreen, survival: survivalScreen, conquest: conquestScreen, mundial: worldScreen, puzzle: puzzleScreen, weekly: weeklyScreen, skirmish: skirmishScreen, duel: duelScreen, editor: editorScreen });
function modesScreen(sel) {
  pvExtra();
  if (typeof sel === 'string') mzSel = sel;
  if (!MODES.some((m) => m.id === mzSel)) mzSel = MODES[0].id;
  const st = lbStats(), groups = ['Historia', 'Defensa y retos', 'Partidas'], nuevo = { weekly: 1, survival: 1 };
  screen(`<div class="lobby lbModes mz mzm">${lbTopHtml('modes', st.sv, st.rank, st.lvl)}
    <div class="lbBody"><div class="mzMain">
      <nav class="mzList">${groups.map((g) => `<h4>${g}</h4>${MODES.filter((m) => m.cat === g).map((m) => `<button class="mzr" data-id="${m.id}" data-cat="${g === 'Historia' ? 'h' : g === 'Partidas' ? 'p' : 'r'}"><canvas width="80" height="80"></canvas><span><b>${m.name}</b><small>${m.desc}</small></span>${nuevo[m.id] ? '<em>NUEVO</em>' : ''}</button>`).join('')}`).join('')}</nav>
      <section class="mzPanel" id="mzPanel"></section></div>
      <button id="back" class="gbtn"><span>Volver</span></button></div></div>`);
  lbWire();
  let raf = 0, last = 0, pv = null;
  scr.querySelectorAll('.mzr').forEach((el) => { // iconos de la lista (sprite del edificio del modo)
    const a = MZ_ART[el.dataset.id]; try { el.querySelector('canvas').getContext('2d').drawImage(Art.sprite(a[0], 1, a[1]), 0, 0, 80, 80); } catch (e) { /* sin sprites */ }
  });
  const loop = (ts) => {
    if (!scr.querySelector('.mzm')) { cancelAnimationFrame(raf); Sound.theme(null); document.removeEventListener('keydown', key); return; }
    raf = requestAnimationFrame(loop); if (ts - last < 45) return; last = ts; if (pv && pv.isConnected) drawPreview(pv, pv.dataset.id, ts / 1000);
  };
  const open = (id) => MZ_OPEN()[id]();
  const show = (id) => {
    mzSel = id; const m = MODES.find((x) => x.id === id);
    scr.querySelectorAll('.mzr').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    const inc = id === 'skirmish' ? `<div class="mzInc"><span>Incluye:</span>${[['skirmish', 'Conquista total'], ['koth', 'Rey de la Colina'], ['decap', 'Decapitación'], ['timeattack', 'Contrarreloj'], ['silk', 'Ruta de la Seda'], ['teams', 'Equipos 2v2 / 3v3'], ['code', 'Reto por código']].map(([o, t]) => `<button class="chip" data-obj="${o}">${t}</button>`).join('')}</div>` : id === 'survival' ? `<div class="mzInc"><span>Dos formas:</span><button class="chip" data-go="survival">Supervivencia</button><button class="chip" data-go="siege">Asedio</button></div>` : '';
    $('#mzPanel').innerHTML = `<div class="mzLeft"><div class="mzHero"><canvas id="mzPv" width="420" height="320" data-id="${id}"></canvas>${nuevo[id] ? '<em class="mzNew">NUEVO</em>' : ''}</div>
      <div class="mzMeta">${m.meta.map((x) => `<span>${x}</span>`).join('')}<span class="inf">${modeInfoLine(id)}</span></div></div>
      <div class="mzCol"><span class="mzTag">${m.tag}</span><h2>${m.name}</h2><p class="mzGoal">${m.goal}</p>
      <h5>Cómo se juega</h5><ol>${m.how.map((h) => `<li>${h}</li>`).join('')}</ol>
      ${inc}
      <button class="gbtn main" id="mzPlay">${ico('play')}<span>Jugar</span></button></div>`;
    pv = $('#mzPv');
    if (PV[id]) { drawPreview(pv, id, 1.2); Sound.theme(id); } else { pv.dataset.id = ''; const c = pv.getContext('2d'), a = MZ_ART[id]; c.fillStyle = '#243a2a'; c.fillRect(0, 0, 420, 320); try { c.drawImage(Art.sprite(a[0], 1, a[1]), 60, 0, 300, 300); } catch (e) { /* sin sprites */ } Sound.theme(null); }
    $('#mzPlay').onclick = () => open(id);
    scr.querySelectorAll('.mzInc .chip').forEach((b) => { b.onclick = () => (b.dataset.go ? (b.dataset.go === 'siege' ? siegeScreen() : survivalScreen()) : skirmishScreen({ obj: b.dataset.obj })); });
  };
  scr.querySelectorAll('.mzr').forEach((el) => { el.onclick = () => show(el.dataset.id); el.ondblclick = () => open(el.dataset.id); });
  const key = (e) => { if (!scr.querySelector('.mzm') || scr.classList.contains('hidden')) return; const ids = MODES.map((m) => m.id), i = ids.indexOf(mzSel); if (e.key === 'ArrowDown') { show(ids[Math.min(ids.length - 1, i + 1)]); e.preventDefault(); } else if (e.key === 'ArrowUp') { show(ids[Math.max(0, i - 1)]); e.preventDefault(); } else if (e.key === 'Enter') open(mzSel); };
  document.addEventListener('keydown', key);
  show(mzSel); raf = requestAnimationFrame(loop);
  $('#back').onclick = menuScreen;
}

// ───────── Batalla personalizada en 4 pasos ─────────
const CUST_OBJ = [
  { id: 'skirmish', name: 'Conquista total', ic: 'sword', desc: 'Elimina a todos los rivales.', how: 'La partida clásica: conquista todos los edificios enemigos. Puedes jugar por equipos y con reglas especiales.', max: 6, rules: true, teams: true, map: true },
  { id: 'koth', name: 'Rey de la Colina', ic: 'castle', desc: 'Domina el trono central.', how: 'Aparece un trono en el centro del mapa. Quien lo conquiste y lo mantenga el tiempo indicado, gana.', max: 6, rules: true, opt: { k: 'goal', label: 'Tiempo en el trono', vals: [[60, '60 s'], [100, '100 s'], [150, '150 s']], def: 100 } },
  { id: 'decap', name: 'Decapitación', ic: 'skull', desc: 'Si cae tu castillo-rey, caes tú.', how: 'Cada reino tiene un castillo-rey con corona. Si lo pierde, queda eliminado al instante. Gana el último rey en pie.', max: 5, rules: true, map: true },
  { id: 'timeattack', name: 'Contrarreloj', ic: 'clock', desc: 'Conquista lo máximo a tiempo.', how: 'Tienes un tiempo limitado. Sumas puntos por edificios conquistados y tropas, y bonus si eliminas a todos antes.', max: 3, opt: { k: 'limit', label: 'Tiempo', vals: [[60, '60 s'], [90, '90 s'], [120, '120 s']], def: 90 } },
  { id: 'code', name: 'Reto por código', ic: 'copy', desc: 'Mismo mapa, mejor tiempo.', how: 'Crea un reto, gánalo y comparte el código BL-…: tu amigo juega exactamente el mismo mapa y debe superar tu tiempo. También puedes pegar el código que te envíen.', max: 3, code: true },
  { id: 'silk', name: 'Ruta de la Seda', ic: 'shop', desc: 'Gana quien reúna más oro.', how: 'Las minas dan oro comercial. El primero en llegar a la meta gana; conquistar una mina rival le roba oro.', max: 3, opt: { k: 'sgoal', label: 'Meta de oro', vals: [[800, '800'], [1200, '1200'], [1800, '1800']], def: 1200 } },
];
const CUST_BIOMES = [['', 'Aleatorio'], ['verde', 'Praderas'], ['otono', 'Bosque otoñal'], ['desierto', 'Desierto'], ['nieve', 'Nieve'], ['isla', 'Islas'], ['volcan', 'Isla volcánica'], ['glaciar', 'Glaciar'], ['pantano', 'Pantano'], ['sakura', 'Valle de cerezos']];
const CUST_EXTRAS = [['fog', '🌫 Niebla', 'Solo ves cerca de tus edificios y tropas'], ['events', '⚡ Caos', 'Terremotos, plagas y tormentas, avisados 3 s antes'], ['notowers', '🚫 Sin torres', 'El mapa no tiene torres'], ['prod2', '⏩ Producción doble', 'Todos los edificios producen el doble']];
const CUST_RULES = [['', 'Clásicas', 'Las reglas del juego original: sin añadidos.'], ['imperio', 'Imperio', 'Autonivel, traspaso de tropas, murallas, minas de oro, arqueros y hospitales.'], ['limited', 'Reserva limitada', 'Cada reino tiene una reserva fija de soldados: producen solo mientras quede reserva y quien se queda sin soldados, cae.']];
let CU = null; // estado de la pantalla (se conserva al volver a abrirla en la misma sesión)
function skirmishScreen(preset) {
  pvExtra();
  if (!CU) CU = { obj: 'skirmish', en: 2, diff: 1, form: '', rules: '', res: 150, n: 14, biome: '', seed: 1 + Math.floor(Math.random() * 99999), goal: 100, limit: 90, sgoal: 1200, ex: [], map: '' };
  if (preset && preset.obj) { if (preset.obj === 'teams') { CU.obj = 'skirmish'; CU.form = '22'; } else { CU.obj = preset.obj; if (preset.obj !== 'skirmish') CU.form = ''; } }
  const draw = () => {
    const O = CUST_OBJ.find((o) => o.id === CU.obj), teamsOn = !!O.teams && !!CU.form, rulesOn = !!O.rules, ms = O.map ? savedMaps() : [];
    CU.en = Math.min(CU.en, O.max);
    const seg = (key, vals, cur) => vals.map(([v, l]) => `<button type="button" class="cs${String(cur) === String(v) ? ' on' : ''}" data-k="${key}" data-v="${v}">${l}</button>`).join('');
    const sum = [O.name, teamsOn ? `Equipos ${CU.form[0]} vs ${CU.form[1]}` : `${CU.en} rival${CU.en > 1 ? 'es' : ''}`, DIFFS[CU.diff].name, rulesOn && CU.rules ? CUST_RULES.find((r) => r[0] === CU.rules)[1] : '', `${CU.n} edificios`, CU.ex.length ? `${CU.ex.length} extra${CU.ex.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
    screen(LP('modes', `<div class="cust"><div class="gBanner small"><i></i><h3>Batalla personalizada</h3><i></i></div>
      <div class="cgrid">
        <section class="cc"><h4><b>1</b> Objetivo</h4><div class="cobj">${CUST_OBJ.map((o) => `<button type="button" class="co${o.id === CU.obj ? ' on' : ''}" data-obj="${o.id}">${ico(o.ic)}<span><b>${o.name}</b><small>${o.desc}</small></span></button>`).join('')}</div>
          <div class="cexp"><canvas id="cPv" width="300" height="170"></canvas><p>${O.how}</p></div>
          ${O.opt ? `<div class="crow"><label>${O.opt.label}</label><div class="csg">${seg(O.opt.k, O.opt.vals, CU[O.opt.k])}</div></div>` : ''}</section>
        <section class="cc"><h4><b>2</b> Participantes</h4>
          ${O.teams ? `<div class="crow"><label>Formación</label><div class="csg">${seg('form', [['', 'Todos contra todos'], ['22', '2 vs 2'], ['33', '3 vs 3'], ['23', '2 vs 3']], CU.form)}</div></div>` : `<p class="cnote">Los equipos solo están en «Conquista total».</p>`}
          ${teamsOn ? `<p class="cnote">Tú y tus aliados (controlados por la IA) contra el otro equipo. Los aliados no te atacan.</p>` : `<div class="crow"><label>Rivales</label><div class="csg">${seg('en', [1, 2, 3, 4, 5, 6].filter((x) => x <= O.max).map((x) => [x, x]), CU.en)}</div></div>`}
          <div class="crow"><label>Dificultad</label><div class="csg">${seg('diff', DIFFS.map((d, i) => [i, d.name]), CU.diff)}</div></div>
          <h4 class="h2"><b>3</b> Reglas</h4>
          ${rulesOn ? `<div class="csg wrap">${seg('rules', CUST_RULES.map((r) => [r[0], r[1]]), CU.rules)}</div><p class="cnote">${CUST_RULES.find((r) => r[0] === CU.rules)[2]}</p>${CU.rules === 'limited' ? `<div class="crow"><label>Reserva inicial</label><div class="csg">${seg('res', [[60, '60'], [100, '100'], [150, '150'], [250, '250']], CU.res)}</div></div>` : ''}` : `<p class="cnote">Este objetivo usa sus propias reglas (no admite Imperio ni Reserva).</p>`}</section>
        <section class="cc"><h4><b>4</b> Mapa y extras</h4>
          <div class="crow"><label>Edificios</label><div class="csg">${seg('n', [10, 14, 18, 22, 28].map((x) => [x, x]), CU.n)}</div></div>
          ${O.code ? `<div class="crow"><label>¿Tienes un código?</label><div class="csg"><input id="cCode" placeholder="BL-…" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%"></div><p class="cnote" id="cMsg">Pégalo y pulsa Jugar. Si lo dejas vacío, se crea un reto nuevo con estos ajustes (el bioma lo fija la semilla; sin extras).</p></div>` : ''}
          ${O.code ? '' : `<div class="crow"><label>Bioma</label><select id="cBi">${CUST_BIOMES.map(([v, l]) => `<option value="${v}"${v === CU.biome ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`}
          <div class="crow"><label>Semilla</label><div class="csg"><input id="cSeed" type="number" value="${CU.seed}"><button type="button" class="cs" id="cDice">${ico('dice')}</button></div></div>
          ${ms.length ? `<div class="crow"><label>Mapa propio</label><select id="mapSel"><option value="">Aleatorio</option>${ms.map((m, i) => `<option value="${i}"${String(i) === String(CU.map) ? ' selected' : ''}>${m.name}</option>`).join('')}</select></div>` : ''}
          ${O.code ? '' : `<div class="crow"><label>Extras</label><div class="csg wrap">${CUST_EXTRAS.map(([k, l, t]) => `<button type="button" class="cs${CU.ex.includes(k) ? ' on' : ''}" data-ex="${k}" title="${t}">${l}</button>`).join('')}</div></div>`}</section>
      </div>
      <div class="csum"><span>${sum}</span></div>
      <div class="cbtns"><button class="gbtn main" id="go">${ico('play')}<span>Jugar</span></button><button class="gbtn" id="back">${ico('back')}<span>Volver</span></button></div></div>`));
    lbWire();
    try { const cv = $('#cPv'); const id = CU.obj === 'skirmish' && teamsOn ? 'teams' : CU.obj; if (PV[id]) drawPreview(cv, id, 1.2); } catch (e) { /* sin vista previa */ }
    scr.querySelectorAll('.co').forEach((b) => { b.onclick = () => { CU.obj = b.dataset.obj; if (CU.obj !== 'skirmish') CU.form = ''; draw(); }; });
    scr.querySelectorAll('.cs[data-k]').forEach((b) => { b.onclick = () => { const k = b.dataset.k; CU[k] = k === 'rules' || k === 'form' ? b.dataset.v : +b.dataset.v; draw(); }; });
    scr.querySelectorAll('.cs[data-ex]').forEach((b) => { b.onclick = () => { const k = b.dataset.ex, i = CU.ex.indexOf(k); if (i < 0) CU.ex.push(k); else CU.ex.splice(i, 1); draw(); }; });
    if ($('#cBi')) $('#cBi').onchange = (e) => { CU.biome = e.target.value; };
    $('#cSeed').onchange = (e) => { CU.seed = +e.target.value || 1; };
    $('#cDice').onclick = () => { CU.seed = 1 + Math.floor(Math.random() * 99999); $('#cSeed').value = CU.seed; };
    if ($('#mapSel')) $('#mapSel').onchange = (e) => { CU.map = e.target.value; };
    $('#go').onclick = start;
    $('#back').onclick = modesScreen;
  };
  const start = () => {
    CU.seed = +$('#cSeed').value || CU.seed; const O = CUST_OBJ.find((o) => o.id === CU.obj), en = CU.en, base = { neutral: 1, seed: CU.seed, diff: CU.diff, biome: CU.biome || undefined };
    let cfg;
    if (CU.obj === 'code') { // reto por código: pegar uno existente o crear uno nuevo con estos ajustes
      const txt = ($('#cCode') || {}).value || '', pc = txt.trim() ? codeParse(txt) : { seed: CU.seed, en, diff: CU.diff, n: CU.n, time: 0 };
      if (!pc) { $('#cMsg').textContent = 'Código no válido: revisa que esté completo.'; return; }
      hideScreen(); newGame(codeCfg(pc)); return;
    }
    if (CU.obj === 'skirmish' && CU.form) { // equipos
      const mine = +CU.form[0], foe = +CU.form[1], total = mine + foe, teams = {}; for (let o = 1; o <= total; o++) teams[o] = o <= mine ? 'a' : 'b';
      cfg = { ...base, mode: 'teams', label: `Equipos ${mine}v${foe}`, n: Math.max(CU.n, 2 * total + 8), enemies: total - 1, teams, par: 300 };
      if (!applyMap(cfg, (k) => k >= 3)) { toast('Para Equipos el mapa necesita al menos 3 reinos'); return; }
      if (cfg.map) { const k = cfg.enemies + 1, a = Math.ceil(k / 2); cfg.teams = {}; for (let o = 1; o <= k; o++) cfg.teams[o] = o <= a ? 'a' : 'b'; cfg.label = 'Equipos ' + a + 'v' + (k - a); }
    } else if (CU.obj === 'skirmish') {
      cfg = { ...base, mode: 'skirmish', label: CU.rules === 'imperio' ? 'Imperio' : CU.rules === 'limited' ? 'Reserva limitada' : 'Batalla personalizada', n: Math.max(CU.n, 2 * en + 8), enemies: en, par: CU.rules ? 500 : 400 };
      applyMap(cfg);
    } else if (CU.obj === 'koth') cfg = { ...base, mode: 'koth', label: 'Rey de la Colina', n: Math.max(15, CU.n, 2 * en + 8), enemies: en, par: 420, goal: CU.goal };
    else if (CU.obj === 'decap') { cfg = { ...base, mode: 'decap', label: 'Decapitación', n: Math.max(CU.n, 2 * en + 8), enemies: en, par: 240 }; applyMap(cfg); }
    else if (CU.obj === 'timeattack') cfg = { ...base, mode: 'timeattack', label: 'Contrarreloj', limit: CU.limit, n: Math.max(CU.n, 14 + 2 * en), enemies: en, neutral: 1.2, par: 9999 };
    else cfg = { ...base, mode: 'silk', label: 'Ruta de la Seda', n: Math.max(CU.n, 12 + 2 * en), enemies: en, mines: 0.6, goal: CU.sgoal, par: 420 };
    if (O.rules) { if (CU.rules === 'imperio') Object.assign(cfg, { mines: 0.16, archers: 0.14, hospitals: 0.12, rules: IMPERIO_RULES }); if (CU.rules === 'limited') cfg.rules = { limited: CU.res }; }
    if (CU.ex.includes('fog')) cfg.fog = true;
    if (CU.ex.includes('events')) cfg.events = true;
    if (CU.ex.includes('notowers')) cfg.towers = 0;
    if (CU.ex.includes('prod2')) cfg.prodMul = 2;
    if (CU.ex.length && cfg.label === 'Batalla personalizada') cfg.label = 'Personalizada · ' + CU.ex.length + (CU.ex.length === 1 ? ' extra' : ' extras');
    hideScreen(); newGame(cfg);
  };
  draw();
}
