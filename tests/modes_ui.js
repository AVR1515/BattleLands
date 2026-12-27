// Prueba de la pantalla de Modos (lista + panel) y de la Batalla personalizada en 4 pasos: abre cada modo y lanza cada objetivo
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', (x) => errs.push('PE ' + x.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('CE ' + m.text()); });
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  const R = await p.evaluate(async () => {
    const out = { modes: {}, custom: {} }, ids = MODES.map((m) => m.id); out.count = ids.length;
    modesScreen();
    for (const id of ids) { // seleccionar cada modo: el panel debe mostrar su nombre y un botón Jugar
      document.querySelector(`.mzr[data-id="${id}"]`).click();
      const pn = document.getElementById('mzPanel'); out.modes[id] = pn.textContent.includes(MODES.find((m) => m.id === id).name) && !!document.getElementById('mzPlay');
    }
    for (const id of ids) { // abrir la pantalla de cada modo con Jugar y volver
      modesScreen(id); document.getElementById('mzPlay').click(); out.modes[id + '_open'] = document.getElementById('screen').innerText.length > 40 || !document.getElementById('hud').classList.contains('hidden');
    }
    // personalizada: cada objetivo, con equipos, Imperio y Reserva
    const run = (label) => { document.getElementById('go').click(); const c = G.cfg; for (let i = 0; i < 30 * 25 && !G.over; i++) update(1 / 30); out.custom[label] = { mode: c.mode, nodes: G.nodes.length, over: G.over || null, rules: c.rules ? Object.keys(c.rules).join(',') : '' }; };
    CU = null;
    for (const o of ['skirmish', 'koth', 'decap', 'timeattack', 'silk', 'code']) { skirmishScreen({ obj: o }); run(o); }
    skirmishScreen({ obj: 'code' }); document.getElementById('cCode').value = codeMake({ seed: 777, en: 1, diff: 0, n: 12, time: 90 }); run('code_pegado'); out.codeSeed = G.cfg.seed; out.codeBad = (skirmishScreen({ obj: 'code' }), document.getElementById('cCode').value = 'BL-xx', document.getElementById('go').click(), /no válido/.test(document.getElementById('cMsg').textContent));
    skirmishScreen({ obj: 'teams' }); run('teams'); CU.form = '';
    skirmishScreen({ obj: 'skirmish' }); CU.rules = 'imperio'; CU.ex = ['fog', 'prod2']; skirmishScreen(); run('imperio+extras');
    CU.rules = 'limited'; skirmishScreen(); run('reserva'); CU.rules = ''; CU.ex = [];
    out.hudHidden = false;
    return out;
  });
  console.log(JSON.stringify(R, null, 1)); console.log('errores', errs);
  const bad = Object.entries(R.modes).filter(([, v]) => !v).map(([k]) => k).concat(Object.entries(R.custom).filter(([k, v]) => !v.nodes).map(([k]) => k));
  console.log(bad.length || errs.length ? 'FALLO ' + bad : 'OK');
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
