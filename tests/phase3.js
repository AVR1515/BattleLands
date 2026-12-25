// Fase 3: niebla, eventos caóticos, sin torres, producción doble
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1180, height: 820 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(700);
  const R = await p.evaluate(() => {
    const out = {}; document.getElementById('screen').classList.add('hidden'); BL.Q.fixed = true;
    const base = { mode: 'skirmish', n: 20, enemies: 2, diff: 1, neutral: 1, seed: 8, par: 1, biome: 'verde' };
    BL.newGame({ ...base }); out.towers0 = G.nodes.filter((n) => n.type === 'tower').length;
    BL.newGame({ ...base, towers: 0, prodMul: 2, fog: true, events: true }); out.towers1 = G.nodes.filter((n) => n.type === 'tower').length; out.pm = G.prodMul; out.fog = G.fog;
    const mine = G.nodes.find((n) => n.owner === 1); const p0 = nodeProd(mine); BL.newGame({ ...base }); out.prodRatio = p0 / nodeProd(G.nodes.find((n) => n.owner === 1));
    BL.newGame({ ...base, events: true }); const E = G.events; const kinds = new Set();
    for (let i = 0; i < 40; i++) { E.next = 0; E.warn = null; eventsTick(0.01); kinds.add(E.warn.type); E.warn.t = 0.01; eventsTick(0.05); if (G.plague) { out.plagueProd = nodeProd(G.nodes.reduce((a, n) => (plagued(n) ? n : a), G.nodes[0])); } }
    out.kinds = [...kinds].sort(); out.storm = G.storm;
    G.storm = 5; const a0 = { owner: 1, count: 5, path: [0, G.adj[0][0].to], seg: 0, pos: 0, spd: 1 }; out.stormOk = G.storm > 0;
    BL.newGame({ ...base, fog: true, events: true }); G.events.next = 0.1; return out;
  });
  await p.waitForTimeout(3500); await p.screenshot({ path: 'fog.png' });
  console.log(JSON.stringify(R));
  const ok = R.towers0 > 0 && R.towers1 === 0 && R.pm === 2 && R.fog && Math.abs(R.prodRatio - 2) < 1e-6 && R.kinds.join() === 'plague,quake,storm' && R.plagueProd === 0 && !errs.length;
  console.log(ok ? 'OK' : 'FALLO', errs); await b.close(); process.exit(ok ? 0 : 1);
})();
