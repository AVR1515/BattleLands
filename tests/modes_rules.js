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
  console.log(JSON.stringify(R));
  const ok = R.orig.rules === null && !R.orig.rule && R.adv.rule && !R.adv.otra;
  console.log(ok ? 'OK' : 'FALLO', 'errores', errs); process.exit(ok && !errs.length ? 0 : 1);
})();
