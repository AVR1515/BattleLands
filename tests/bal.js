const { chromium } = require('playwright');
const arg = process.argv.slice(2); // e.g. "1,0" "n=12" "seeds=20"
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+'');
  const matchups = JSON.parse(process.argv[2] || '[[1,1],[2,1],[1,0],[2,0],[0,0]]');
  const seeds = +(process.argv[3] || 16), n = +(process.argv[4] || 12);
  for (const [d1, d2] of matchups) {
    const r = await p.evaluate(({ d1, d2, seeds, n }) => {
      let w1 = 0, w2 = 0, draw = 0, tsum = 0;
      for (let s = 1; s <= seeds; s++) {
        BL.newGame({ mode: 'skirmish', n, enemies: 1, diff: d1, diffs: { 1: d1, 2: d2 }, neutral: 1, seed: s * 17 + 3, par: 1 });
        const G = BL.G; G.owners[1].ai = true; G.owners[1].diff = d1; G.owners[2].diff = d2; G.passive = false; G.demo = true;
        let t = 0;
        for (; t < 30 * 900; t++) { BL.update(1 / 30); const a1 = G.nodes.some(x => x.owner === 1) || G.armies.some(a => a.owner === 1), a2 = G.nodes.some(x => x.owner === 2) || G.armies.some(a => a.owner === 2); if (!a1 || !a2) break; }
        const a1 = G.nodes.filter(x => x.owner === 1).length, a2 = G.nodes.filter(x => x.owner === 2).length;
        if (!a2 && a1) w1++; else if (!a1 && a2) w2++; else draw++; tsum += t / 30;
      }
      return { w1, w2, draw, avgT: Math.round(tsum / seeds) };
    }, { d1, d2, seeds, n });
    console.log(`diff ${d1} (jug1) vs ${d2} (jug2):`, JSON.stringify(r));
  }
  await b.close();
})();
