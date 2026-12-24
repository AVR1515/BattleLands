// Tutorial de punta a punta con los controles actuales: clic para seleccionar, clic en destino,
// arrastre, flecha de mejora sobre el edificio, pausa. Cada paso se verifica por el estado real.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.evaluate(() => localStorage.clear());
  await p.click('#mTut'); await p.waitForTimeout(300);
  const pos = (id, dy = 0) => p.evaluate(([id, dy]) => { const r = document.getElementById('cv').getBoundingClientRect(), s = r.width / 1000, n = BL.G.nodes[id]; return { x: r.left + n.x * s, y: r.top + (n.y + dy) * s }; }, [id, dy]);
  const click = async (id) => { const q = await pos(id); await p.mouse.click(q.x, q.y); };
  const step = () => p.evaluate(() => { BL.tutCheck(); return BL.G.tut.step; });
  const wait = (s) => p.evaluate((s) => { for (let i = 0; i < s * 30; i++) BL.update(1 / 30); }, s);
  const fail = []; const expect = (name, ok) => { console.log(ok ? 'OK  ' : 'FALLA', name); if (!ok) fail.push(name); };

  await p.evaluate(() => { if (BL.G.paused) document.getElementById('btnPause').click(); });
  expect('paso 0 al iniciar', await step() === 0);
  await click(0); expect('seleccionar fortaleza -> paso 1', await step() === 1);
  await click(1); await wait(14); expect('capturar casas 1 -> paso 2', await step() === 2 && await p.evaluate(() => BL.G.nodes[1].owner === 1));
  await p.keyboard.press('4'); expect('100% (tecla 4) -> paso 3', await step() === 3);
  await wait(20); // regenerar tropas para el arrastre
  const a = await pos(0), t = await pos(2); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(t.x, t.y, { steps: 10 }); await p.mouse.up();
  await wait(16); expect('arrastrar y capturar casas 2 -> paso 4', await step() === 4 && await p.evaluate(() => BL.G.nodes[2].owner === 1));
  expect('onEnter dejó la fortaleza con >=20 y seleccionada', await p.evaluate(() => BL.G.nodes[0].troops >= 20 && BL.G.selected.has(0)));
  // flecha de mejora sobre el edificio
  const up = await p.evaluate(() => { const n = BL.G.nodes[0], r = document.getElementById('cv').getBoundingClientRect(), s = r.width / 1000; const q = BL.upBtnPos ? BL.upBtnPos(n) : null; return q && { x: r.left + q.x * s, y: r.top + q.y * s }; });
  const usedArrow = !!up; if (up) { await p.mouse.click(up.x, up.y); } else { await p.keyboard.press('u'); }
  await wait(4); expect('mejorar fortaleza -> paso 5', await step() === 5 && await p.evaluate(() => BL.G.nodes[0].lvl >= 2));
  await wait(20); await p.keyboard.press('a'); await click(3); await wait(16); expect('tomar establo -> paso 6', await step() === 6 && await p.evaluate(() => BL.G.nodes[3].owner === 1));
  await p.evaluate(() => { const G = BL.G; G.nodes[3].troops = 40; G.nodes[1].troops = 20; G.nodes[2].troops = 20; });
  await p.keyboard.press('a'); await click(4); await wait(18); expect('tomar torre -> paso 7', await step() === 7 && await p.evaluate(() => BL.G.nodes[4].owner === 1));
  await p.keyboard.press(' '); await wait(1);
  expect('pausar -> paso 8 (el último paso reanuda solo y despierta al rival)', await step() === 8 && await p.evaluate(() => !BL.G.paused && BL.G.passive === false));
  // ganar: capturar la fortaleza enemiga
  await p.evaluate(() => { const G = BL.G; G.nodes[3].owner = 1; G.nodes[3].troops = 100; G.armies.push({ owner: 1, count: 80, path: [3, 4, 5], seg: 0, pos: 0, x: 0, y: 0 }); for (let i = 0; i < 900; i++) BL.update(1 / 30); });
  await p.waitForTimeout(1200);
  const end = (await p.evaluate(() => document.getElementById('screen').innerText)).replace(/\n+/g, ' | ');
  expect('pantalla final del tutorial', /Tutorial completado/.test(end));
  console.log('flecha de mejora usada con clic real:', usedArrow); console.log('errores de consola:', errs); if (errs.length) fail.push('errores');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
