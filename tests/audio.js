// Audio: fondo del menú mudo, música de victoria/derrota, opciones de sonido y niveles sin errores
const { chromium } = require('playwright'); const path = require('path'); const url = 'file://' + path.join(__dirname, '..', 'index.html');
(async () => {
  const b = await chromium.launch(), errs = [], R = {};
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(800);
  R.demoQuiet = await p.evaluate(() => { const t0 = Sound.quiet; return t0; });                       // el menú arranca con partida de fondo (demo)
  await p.evaluate(() => { Sound.unlock(); Sound.clash(); Sound.capture(); });                         // no deben fallar aunque estén en silencio
  await p.evaluate(() => { hideScreen(); BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1 }); });
  R.gameLoud = await p.evaluate(() => Sound.quiet === false);
  R.endTheme = await p.evaluate(async () => { Sound.music('game'); Sound.victory(); await new Promise((r) => setTimeout(r, 3600)); await new Promise((r) => setTimeout(r, 2500)); const v = Sound.curTheme(); Sound.music('game'); return v + '>' + Sound.curTheme(); });
  await p.evaluate(() => { optionsScreen(menuScreen); });
  R.optsRows = await p.evaluate(() => ['oVol', 'oMus', 'oSfx', 'oCmb'].every((i) => document.getElementById(i)) && document.querySelectorAll('button[data-mix]').length === 4 && document.querySelectorAll('button[data-snd]').length === 4);
  await p.click('button[data-mix="epi"]'); R.mix = await p.evaluate(() => [OPTS.music, OPTS.reverb].join());
  await p.click('button[data-snd="defeat"]'); await p.click('button[data-k="reverb"][data-v="0.1"]'); R.rev = await p.evaluate(() => Sound.rvb);
  console.log(JSON.stringify(R), errs);
  const ok = R.demoQuiet === true && R.gameLoud && R.endTheme === 'victory>base' && R.optsRows && R.mix === '0.7,0.55' && R.rev === 0.1 && !errs.length;
  console.log(ok ? 'OK' : 'FALLO'); await b.close(); process.exit(ok ? 0 : 1);
})();
