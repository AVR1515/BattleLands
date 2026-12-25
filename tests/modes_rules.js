// El Modo Original no usa reglas extra; los modos avanzados las activan por partida.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.evaluate(() => localStorage.clear());
  const R = await p.evaluate(() => {
    document.getElementById('screen').classList.add('hidden');
    BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1, biome: 'verde' });
    const orig = { rules: BL.G.rules, rule: BL.rule('autolevel') };
    BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1, biome: 'verde', rules: { autolevel: true } });
    return { orig, adv: { rules: BL.G.rules, rule: BL.rule('autolevel'), otra: BL.rule('walls') } };
  });
  const I = await p.evaluate(() => { // Imperio: autonivel, traspaso, muralla
    document.getElementById('screen').classList.add('hidden');
    BL.newGame({ mode: 'skirmish', n: 14, enemies: 1, diff: 1, neutral: 1, seed: 4, par: 1, biome: 'verde', mines: 0.3, rules: { autolevel: true, transfer: true, walls: true, mines: true } });
    const G = BL.G; G.passive = true; const h = G.nodes.find((n) => n.owner === 1);
    for (let i = 0; i < 30 * 12; i++) BL.update(1 / 30);
    const def0 = 1; h.wall = 1; const nodeLvl = h.lvl;
    return { lvl: nodeLvl, minas: G.nodes.filter((n) => n.type === 'mine').length };
  });
  R.imperio = I; const okI = I.lvl >= 2 && I.minas >= 1;
  console.log(JSON.stringify(R));
  const ok = okI && R.orig.rules === null && !R.orig.rule && R.adv.rule && !R.adv.otra;
  console.log(ok ? 'OK' : 'FALLO', 'errores', errs); process.exit(ok && !errs.length ? 0 : 1);
})();
