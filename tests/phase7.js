const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(700);
  const info = await p.evaluate(() => { const r = []; for (const i of [0, 8, 9, 26, 53]) { hideScreen(); newGame({ ...MISSIONS[i], world: false, diff: 1, mode: 'campaign', index: i }); r.push({ i, n: G.nodes.length, W: Math.round(W), H, own: [...new Set(G.nodes.map((n) => n.owner))].length, bigNeutral: G.nodes.filter((n) => n.big).length, enemyTroops: G.nodes.filter((n) => n.owner === 2).map((n) => n.troops)[0] }); } return r; });
  console.log(JSON.stringify(info));
  // historia: primera misión muestra escenas, luego juego; la del jefe también
  await p.evaluate(() => { localStorage.removeItem('battlelands.story'); const s = loadSave(); delete s.story; writeSave(s); startMission(0, 0); });
  await p.waitForTimeout(300); await p.screenshot({ path: 'story1.png' });
  const t = await p.evaluate(() => document.querySelector('.storT b')?.textContent);
  let steps = 0; while (await p.evaluate(() => { const e = document.querySelector('#stNext'); return !!e && e.offsetParent !== null; })) { await p.evaluate(() => document.querySelector('#stNext').click()); await p.waitForTimeout(80); if (++steps > 10) break; }
  const started = await p.evaluate(() => !!G && G.cfg.index === 0 && !G.over);
  const again = await p.evaluate(() => { startMission(0, 0); const e = document.querySelector('#stNext'); return !!e && e.offsetParent !== null; });
  console.log('t', t, 'steps', steps, 'started', started, 'again', again, 'errs', errs);
  await b.close(); process.exit(errs.length || !started || again ? 1 : 0);
})();
