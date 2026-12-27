// Prueba de «solo horizontal»: en táctil vertical aparece el aviso y la partida se pausa; en horizontal desaparece y reanuda; en PC no molesta
const { chromium } = require('playwright'); const path = require('path'); const url = 'file://' + path.join(__dirname, '..', 'index.html');
(async () => {
  const b = await chromium.launch(), errs = [], R = {};
  const vis = (p) => p.evaluate(() => getComputedStyle(document.getElementById('rot')).display !== 'none');
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true }), p = await ctx.newPage(); p.on('pageerror', (x) => errs.push(x.message));
  await p.goto(url); await p.waitForTimeout(600);
  R.landscapeHidden = !(await vis(p));
  await p.evaluate(() => { document.getElementById('screen').classList.add('hidden'); BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1 }); });
  await p.setViewportSize({ width: 820, height: 1180 }); await p.waitForTimeout(1000);
  R.portraitShown = await vis(p); R.pausedInPortrait = await p.evaluate(() => BL.G.paused);
  await p.setViewportSize({ width: 1180, height: 820 }); await p.waitForTimeout(1000);
  R.backHidden = !(await vis(p)); R.resumed = await p.evaluate(() => !BL.G.paused);
  const pc = await (await b.newContext({ viewport: { width: 700, height: 900 } })).newPage(); await pc.goto(url); await pc.waitForTimeout(600);
  R.pcPortraitIgnored = !(await vis(pc));
  const man = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'manifest.webmanifest'), 'utf8')); R.manifest = man.orientation;
  console.log(JSON.stringify(R), errs);
  const ok = R.landscapeHidden && R.portraitShown && R.pausedInPortrait && R.backHidden && R.resumed && R.pcPortraitIgnored && R.manifest === 'landscape' && !errs.length;
  console.log(ok ? 'OK' : 'FALLO'); await b.close(); process.exit(ok ? 0 : 1);
})();
