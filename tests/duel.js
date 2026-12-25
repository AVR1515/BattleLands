// Duelo local: dos dedos a la vez, cada jugador con su selección; fin de partida por eliminación.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: q.id !== undefined ? q.id : i })) });
  await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { document.getElementById('screen').classList.add('hidden'); BL.Q.fixed = true; BL.newGame({ mode: 'duel', label: 'Duelo local', n: 14, enemies: 1, diff: 1, neutral: 1, humans: [1, 2], versus: true, seed: 9, par: 9999, biome: 'verde' }); });
  await p.waitForTimeout(600);
  const info = await p.evaluate(() => { const G = BL.G, r = document.getElementById('cv').getBoundingClientRect(), s = (n) => ({ x: r.left + (n.x - BL.cam.x) * BL.cam.z, y: r.top + (n.y + 4 - BL.cam.y) * BL.cam.z });
    const out = { duel: G.duel, ai: [G.owners[1].ai, G.owners[2].ai] }, tg = {};
    for (const o of [1, 2]) { const h = G.nodes.find((n) => n.owner === o && n.type === 'castle') || G.nodes.find((n) => n.owner === o); out['h' + o] = s(h); out['hid' + o] = h.id; const adj = G.adj[h.id].map((e) => G.nodes[e.to]).filter((n) => !n.owner).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y)); tg[o] = adj[0] ? { id: adj[0].id, ...s(adj[0]) } : null; }
    out.tg = tg; return out; });
  const a = info.h1, c = info.h2;
  // los dos tocan sus castillos a la vez
  await touch('touchStart', [[a.x, a.y], [c.x, c.y]]); await touch('touchEnd', []); await p.waitForTimeout(200);
  const sel = await p.evaluate(() => ({ s1: [...(BL.G.me === 1 ? BL.G.selected : BL.G.selBy[1] || [])], s2: [...(BL.G.me === 2 ? BL.G.selected : BL.G.selBy[2] || [])] }));
  // y a la vez tocan sus objetivos
  const t1 = info.tg[1], t2 = info.tg[2];
  if (t1 && t2) { await touch('touchStart', [[t1.x, t1.y], [t2.x, t2.y]]); await touch('touchEnd', []); }
  await p.waitForTimeout(300);
  const arm = await p.evaluate(() => ({ o1: BL.G.armies.filter((a) => a.owner === 1).length, o2: BL.G.armies.filter((a) => a.owner === 2).length, cam: BL.cam.z }));
  // fin: el jugador 2 queda sin edificios
  const end = await p.evaluate(() => { const G = BL.G; G.nodes.forEach((n) => { if (n.owner === 2) n.owner = 1; }); G.armies.length = 0; checkEnd(); return { over: G.over, winner: G.winner }; });
  await p.waitForTimeout(1500); const txt = await p.evaluate(() => document.getElementById('screen').innerText.slice(0, 80));
  await p.screenshot({ path: 'duel_end.png' });
  console.log(JSON.stringify({ duel: info.duel, ai: info.ai, sel, arm, end, txt }));
  const ok = info.duel && !info.ai[0] && !info.ai[1] && sel.s1.includes(info.hid1) && sel.s2.includes(info.hid2) && arm.o1 >= 1 && arm.o2 >= 1 && !!end.over && end.winner === 1 && /Jugador 1/.test(txt) && !errs.length;
  console.log(ok ? 'OK' : 'FALLO', errs); await b.close(); process.exit(ok ? 0 : 1);
})();
