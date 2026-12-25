// Fase 5: creador de mapas (colocar, conectar, validar, guardar, código, probar) y uso en modos
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { localStorage.removeItem('battlelands.maps'); BL.editorScreen(); }); await p.waitForTimeout(400);
  const pos = (x, y) => p.evaluate(([x, y]) => { const r = document.getElementById('edCv').getBoundingClientRect(); return [r.left + x * r.width / 1000, r.top + y * r.height / 620]; }, [x, y]);
  const tap = async (x, y) => { const [sx, sy] = await pos(x, y); await p.touchscreen.tap(sx, sy); await p.waitForTimeout(80); };
  const setOwner = (v) => p.evaluate((v) => { const s = document.getElementById('edOwn'); s.value = v; s.onchange(); }, v);
  await p.tap('[data-ty="castle"]'); await setOwner(1); await tap(120, 300);
  await setOwner(2); await tap(880, 300);
  await p.tap('[data-ty="village"]'); await setOwner(0); await tap(330, 180); await tap(330, 440); await tap(560, 300); await tap(700, 150);
  await p.tap('#edVal'); const bad = await p.evaluate(() => document.getElementById('edMsg').textContent);
  await p.tap('#edAuto'); await p.tap('#edVal'); const good = await p.evaluate(() => document.getElementById('edMsg').textContent);
  await p.fill('#edName', 'Mapa de prueba'); await p.tap('#edSave');
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('battlelands.maps')));
  await p.tap('#edShare'); const code = await p.evaluate(() => document.getElementById('edCode').value);
  const round = await p.evaluate((c) => { const m = parseMapCode(c); return m && { n: m.nodes.length, e: m.edges.length, name: m.name }; }, code);
  const garbage = await p.evaluate(() => [parseMapCode('xx'), parseMapCode('BL1:@@@'), cleanMap({ nodes: [{ x: 99999, y: -5, type: 'zzz', owner: 99 }], edges: [[0, 0], [0, 5]] })]);
  await p.tap('#edTest'); await p.waitForTimeout(700);
  const play = await p.evaluate(() => ({ mode: G.cfg.mode, nodes: G.nodes.length, owners: Object.keys(G.owners).length, test: !!G.cfg.testMap }));
  await p.screenshot({ path: 'editor_play.png' });
  // usar el mapa guardado en Duelo local y en Batalla personalizada
  const duel = await p.evaluate(() => { BL.duelScreen(); const s = document.getElementById('mapSel'); s.value = '0'; document.getElementById('go').click(); return { duel: G.duel, nodes: G.nodes.length, humans: [...G.humans] }; });
  const sk = await p.evaluate(() => { BL.skirmishScreen(); const s = document.getElementById('mapSel'); s.value = '0'; document.getElementById('go').click(); return { mode: G.cfg.mode, nodes: G.nodes.length }; });
  console.log(JSON.stringify({ bad: bad.slice(0, 60), good: good.slice(0, 60), saved: saved.length, round, garbage: [garbage[0], garbage[1], garbage[2] && garbage[2].nodes[0]], play, duel, sk }));
  const ok = /sin conexión|Hay edificios/.test(bad) === true && /válido/.test(good) && saved.length === 1 && round && round.n === 6 && round.name === 'Mapa de prueba' && !garbage[0] && !garbage[1] && garbage[2].nodes[0].x === 970 && garbage[2].edges.length === 0
    && play.mode === 'skirmish' && play.nodes === 6 && play.owners === 2 && play.test && duel.duel && duel.nodes === 6 && sk.nodes === 6 && !errs.length;
  console.log(ok ? 'OK' : 'FALLO', errs); await b.close(); process.exit(ok ? 0 : 1);
})();
