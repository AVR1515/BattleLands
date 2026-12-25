// Fase 6: desafíos tácticos: cada uno se resuelve con su solución registrada y no antes de tiempo
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1180, height: 820 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(700);
  const R = await p.evaluate(() => {
    document.getElementById('screen').classList.add('hidden'); BL.Q.fixed = true; localStorage.removeItem('battlelands.save');
    const out = { n: PUZZLES.length, res: [] };
    PUZZLES.forEach((pz, i) => {
      startPuzzle(i); const r = { i, min: pz.min, prod: 0, ok: false, fewer: false };
      const t0 = G.nodes.map((n) => n.troops).join(); for (let k = 0; k < 40; k++) update(0.5); r.prod = G.nodes.map((n) => n.troops).join() === t0 ? 0 : 1;
      startPuzzle(i);
      for (const [a, c, f] of pz.sol) { BL.sendArmy(G.nodes[a], c, f); for (let k = 0; k < 800 && G.armies.length; k++) update(0.1); }
      r.ok = !G.nodes.some((n) => n.owner === 2); r.sends = G.puzzle.sends; r.over = G.over; out.res.push(r);
    });
    startPuzzle(0); const s = G.puzzle.max; for (let k = 0; k < s + 1; k++) BL.sendArmy(G.nodes.find((n) => isHuman(n.owner) && n.troops >= 2), G.nodes.findIndex((n) => n.owner === 2), 0.25); out.limit = G.puzzle.sends === s;
    return out;
  });
  console.log(JSON.stringify(R).slice(0, 600));
  const ok = R.n === 12 && R.res.every((r) => r.ok && r.prod === 0 && r.sends === r.min) && R.limit && !errs.length;
  console.log(ok ? 'OK' : 'FALLO', errs); await b.close(); process.exit(ok ? 0 : 1);
})();
