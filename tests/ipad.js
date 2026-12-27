// Prueba táctil en emulación de iPad (solo horizontal: 1180×820 y móvil 844×390, dpr 2): tocar, arrastrar el mapa y pellizcar
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const R = {};
  for (const [w, h, tag] of [[1180, 820, 'land'], [844, 390, 'phone']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); p.on('pageerror', (x) => errs.push(x.message));
    const cdp = await ctx.newCDPSession(p);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: i })) });
    await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(900);
    await p.tap('#mCamp'); await p.waitForTimeout(300); await p.tap('.cnode.open, .cnode:not(.locked)').catch(() => {}); await p.waitForTimeout(300);
    // partida de escaramuza directa
    await p.evaluate(() => { document.getElementById('screen').classList.add('hidden'); BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 500, biome: 'verde' }); });
    await p.waitForTimeout(600);
    const pos = (id) => p.evaluate((id) => { const r = document.getElementById('cv').getBoundingClientRect(), G = BL.G, n = G.nodes[id], z = BL.cam.z; return { x: r.left + (n.x - BL.cam.x) * z, y: r.top + (n.y + 4 - BL.cam.y) * z }; }, id);
    const info = await p.evaluate(() => { const G = BL.G, me = G.nodes.find((n) => n.owner === 1); const tg = G.adj[me.id].map((e) => G.nodes[e.to]).find((n) => n.owner !== 1); return { me: me.id, tg: tg.id }; });
    const a = await pos(info.me), t = await pos(info.tg);
    await p.touchscreen.tap(a.x, a.y); await p.waitForTimeout(150);
    const sel = await p.evaluate(() => BL.G.selected.size);
    await p.touchscreen.tap(t.x, t.y); await p.waitForTimeout(200);
    const armies = await p.evaluate(() => BL.G.armies.length);
    await p.tap('#btnAll'); const all = await p.evaluate(() => BL.G.selected.size); await p.tap('#btnCancel'); const none = await p.evaluate(() => BL.G.selected.size);
    const hud = await p.evaluate(() => [...document.querySelectorAll('#top button,#bottom button')].filter((e) => e.offsetParent && getComputedStyle(e).pointerEvents !== 'none').map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)).reduce((m, v) => Math.min(m, v), 999));
    await p.screenshot({ path: `ipad_${tag}.png` });
    // modo mundial: arrastrar y pellizcar
    await p.evaluate(() => { BL.newGame({ mode: 'skirmish', world: true, biome: 'isla', n: 40, enemies: 2, islands: 7, diff: 1, neutral: 1, seed: 5, par: 900, rules: { world: true } }); });
    await p.waitForTimeout(900);
    const c0 = await p.evaluate(() => ({ x: BL.cam.x, y: BL.cam.y, z: BL.cam.z }));
    const [mx, my] = await p.evaluate(() => { const G = BL.G; for (let y = 300; y < innerHeight - 140; y += 20) for (let x = 60; x < innerWidth - 300; x += 20) { const wx = BL.cam.x + x / BL.cam.z, wy = BL.cam.y + y / BL.cam.z; if (G.nodes.every((n) => Math.hypot(n.x - wx, n.y - wy) > 90)) return [x, y]; } return [innerWidth / 2, innerHeight / 2]; });
    await touch('touchStart', [[mx, my]]); for (let i = 1; i <= 8; i++) await touch('touchMove', [[mx - i * 20, my - i * 8]]); await touch('touchEnd', []);
    const c1 = await p.evaluate(() => ({ x: BL.cam.x, y: BL.cam.y, z: BL.cam.z }));
    await touch('touchStart', [[mx - 40, my], [mx + 40, my]]); for (let i = 1; i <= 8; i++) await touch('touchMove', [[mx - 40 - i * 12, my], [mx + 40 + i * 12, my]]); await touch('touchEnd', []);
    const c2 = await p.evaluate(() => ({ x: BL.cam.x, y: BL.cam.y, z: BL.cam.z }));
    await p.screenshot({ path: `ipad_world_${tag}.png` });
    R[tag] = { sel, armies, all, none, minBtn: Math.round(hud), pan: c1.x !== c0.x || c1.y !== c0.y, zoom: c2.z > c1.z };
    await ctx.close();
  }
  console.log(JSON.stringify(R), errs);
  const ok = Object.values(R).every((r) => r.sel === 1 && r.armies >= 1 && r.all >= 1 && r.none === 0 && r.minBtn >= 32 && r.pan && r.zoom) && !errs.length;
  console.log(ok ? 'OK' : 'FALLO'); await b.close(); process.exit(ok ? 0 : 1);
})();
