const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  const r = await p.evaluate(() => { document.getElementById('screen').classList.add('hidden'); window.toast = () => {}; const out = [];
    for (const i of [0, 4, 9, 18, 27, 40, 53]) { let w = 0, l = 0, tt = 0; const N = 4;
      for (let s = 0; s < N; s++) { BL.newGame({ ...MISSIONS[i], world: false, seed: MISSIONS[i].seed + s, diff: 1, mode: 'campaign', index: i }); const G = BL.G; G.owners[1].ai = true; G.owners[1].diff = 1; G.demo = true; G.passive = false; let t = 0;
        for (; t < 30 * 900; t++) { BL.update(1 / 30); const mine = G.nodes.some((x) => x.owner === 1), foes = G.nodes.some((x) => x.owner > 1); if (!mine || !foes) break; }
        if (G.nodes.some((x) => x.owner === 1) && !G.nodes.some((x) => x.owner > 1)) w++; else if (!G.nodes.some((x) => x.owner === 1)) l++; tt += t / 30; }
      out.push({ i, w, l, avgT: Math.round(tt / N) }); }
    return out; });
  console.log(JSON.stringify(r)); await b.close(); })();
