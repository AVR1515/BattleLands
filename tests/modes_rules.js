// El Modo Original no usa reglas extra; los modos avanzados las activan por partida.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.evaluate(() => localStorage.clear());
  const R = await p.evaluate(() => {
    document.getElementById('screen').classList.add('hidden');
    BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1, biome: 'verde' });
    const orig = { rules: BL.G.rules, rule: BL.rule('autolevel') };
    BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1, biome: 'verde', rules: { autolevel: true } });
    return { orig, adv: { rules: BL.G.rules, rule: BL.rule('autolevel'), otra: BL.rule('walls') } };
  });
  const I = await p.evaluate(() => { // Imperio: autonivel, traspaso, muralla
    document.getElementById('screen').classList.add('hidden');
    BL.newGame({ mode: 'skirmish', n: 14, enemies: 1, diff: 1, neutral: 1, seed: 4, par: 1, biome: 'verde', mines: 0.3, rules: { autolevel: true, transfer: true, walls: true, mines: true } });
    const G = BL.G; G.passive = true; const h = G.nodes.find((n) => n.owner === 1);
    for (let i = 0; i < 30 * 12; i++) BL.update(1 / 30);
    const def0 = 1; h.wall = 1; const nodeLvl = h.lvl;
    return { lvl: nodeLvl, minas: G.nodes.filter((n) => n.type === 'mine').length };
  });
  const H = await p.evaluate(() => { // cuartel de arqueros y hospital
    BL.newGame({ mode: 'skirmish', n: 14, enemies: 1, diff: 1, neutral: 1, seed: 5, par: 1, biome: 'verde', archers: 0.4, hospitals: 0.4, rules: { hospital: true } });
    const G = BL.G; G.passive = true; const tipos = new Set(G.nodes.map((n) => n.type));
    const h = G.nodes.find((n) => n.type === 'hospital'); h.owner = 1; h.troops = 5; h.lvl = 3;
    const v = G.nodes.find((n) => n !== h && n.owner === 0 && Math.hypot(n.x - h.x, n.y - h.y) < 150); if (v) { v.owner = 1; v.troops = 0; }
    const e = G.nodes.find((n) => n.owner === 2); h.troops = 2;
    BL.arrive({ owner: 2, count: 10, pow: 1, path: [e.id, h.id], seg: 0, pos: 0 }, h); // pierde el hospital pero el bando 1 recupera bajas si queda otro hospital
    return { arqueros: tipos.has('archers'), hospital: tipos.has('hospital'), vecino: !!v };
  });
  const L = await p.evaluate(() => { // Soldados Limitados: la producción consume la reserva y quien se queda sin soldados es eliminado
    BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 8, par: 1, biome: 'verde', rules: { limited: 12 } });
    const G = BL.G; G.passive = true; const me = G.nodes.filter((n) => n.owner === 1); me.forEach((n) => (n.troops = 0));
    for (let i = 0; i < 30 * 60; i++) BL.update(1 / 30);
    const res = G.owners[1].reserve, ganado = me.reduce((s, n) => s + n.troops, 0);
    const mine = me[0]; mine.troops = 40; const sinMejora = !BL.upgradeNode(mine) && mine.lvl === 1;
    const en = G.nodes.find((n) => n.owner === 2); G.owners[1].reserve = 0; en.troops = 2; en.lvl = 1; BL.arrive({ owner: 1, count: 30, pow: 1, path: [mine.id, en.id], seg: 0, pos: 0 }, en);
    return { reserva: +res.toFixed(1), ganado: +ganado.toFixed(1), sinMejora, botin: G.owners[1].reserve > 5 };
  });
  const okL = L.sinMejora && L.botin && L.reserva < 1 && L.ganado > 10 && L.ganado <= 12.5;
  R.limitados = L;
  const WM = await p.evaluate(() => { // Guerra Mundial: islas unidas solo por puertos, cámara con zoom
    BL.newGame({ mode: 'skirmish', world: true, biome: 'isla', n: 40, enemies: 2, islands: 7, diff: 1, neutral: 1, seed: 5, par: 900, rules: { world: true } });
    const G = BL.G, seaOk = G.seaEdges.length > 0 && G.seaEdges.every(([a, b]) => G.nodes[a].type === 'port' && G.nodes[b].type === 'port' && G.nodes[a].isl !== G.nodes[b].isl);
    const landOk = G.edges.filter((e) => !e[3]).every(([a, b]) => G.nodes[a].isl === G.nodes[b].isl);
    const w0 = BL.W, z0 = BL.cam.z; BL.zoomAt(100, 300, 200); const zmax = BL.cam.z; BL.zoomAt(0.0001, 300, 200); const zmin = BL.cam.z;
    const owners = new Set(G.nodes.filter((n) => n.owner).map((n) => n.isl)).size;
    return { seaOk, landOk, ancho: w0, zmax, zmin, owners, puertos: G.nodes.filter((n) => n.type === 'port').length };
  });
  const okW = WM.seaOk && WM.landOk && WM.ancho === 2800 && WM.zmax > WM.zmin && WM.zmax <= 1.71 && WM.owners === 3;
  R.mundial = WM;
  const back = await p.evaluate(() => { BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1, biome: 'verde' }); return { W: BL.W, world: BL.isWorld() }; });
  const okB = back.W < 1500 && !back.world; R.vuelta = back;
  R.nuevos = H; const okH = H.arqueros && H.hospital;
  R.imperio = I; const okI = I.lvl >= 2 && I.minas >= 1;
  console.log(JSON.stringify(R));
  const ok = okI && okH && okL && okW && okB && R.orig.rules === null && !R.orig.rule && R.adv.rule && !R.adv.otra;
  console.log(ok ? 'OK' : 'FALLO', 'errores', errs); process.exit(ok && !errs.length ? 0 : 1);
})();
