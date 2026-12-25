// Fase 2: Decapitación (rey caído = reino eliminado) y Contrarreloj (puntuación y fin por tiempo)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1180, height: 820 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(700);
  const R = await p.evaluate(() => {
    const out = {}; document.getElementById('screen').classList.add('hidden'); BL.Q.fixed = true;
    BL.newGame({ mode: 'decap', label: 'Decapitación', n: 16, enemies: 2, diff: 1, neutral: 1, seed: 4, par: 240 });
    out.kings = G.nodes.filter((n) => n.king).map((n) => [n.king, n.owner]);
    const k2 = G.nodes.find((n) => n.king === 2); k2.owner = 1; // el jugador captura el rey rojo
    const before = G.nodes.filter((n) => n.owner === 2).length; checkEnd();
    out.afterKing = { out2: !!G.owners[2].out, left: G.nodes.filter((n) => n.owner === 2).length, before, over: G.over };
    G.nodes.find((n) => n.king === 3).owner = 1; checkEnd(); out.win = G.over;
    BL.newGame({ mode: 'timeattack', label: 'Contrarreloj', limit: 60, n: 18, enemies: 2, diff: 1, neutral: 1.2, seed: 6, par: 9999 });
    out.ta0 = { left: G.taLeft, score: taScore() };
    for (let i = 0; i < 61 * 20 && !G.over; i++) update(1 / 20); out.ta1 = { over: G.over, left: G.taLeft };
    return out;
  });
  await p.waitForTimeout(1500); const txt = await p.evaluate(() => document.getElementById('screen').innerText.slice(0, 120).replace(/\n+/g, ' | '));
  console.log(JSON.stringify(R), txt);
  const ok = R.kings.length === 3 && R.kings.every(([k, o]) => k === o) && R.afterKing.out2 && R.afterKing.left === 0 && !R.afterKing.over && R.win === 'win'
    && R.ta0.left === 60 && R.ta1.over === 'win' && R.ta1.left === 0 && /puntos/i.test(txt) && !errs.length;
  console.log(ok ? 'OK' : 'FALLO', errs); await b.close(); process.exit(ok ? 0 : 1);
})();
