// Fase 4: equipos (aliados IA)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1180, height: 820 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(700);
  const R = await p.evaluate(() => {
    const out = {}; document.getElementById('screen').classList.add('hidden'); BL.Q.fixed = true;
    BL.newGame({ mode: 'teams', label: 'Equipos 2v2', n: 22, enemies: 3, teams: { 1: 'a', 2: 'a', 3: 'b', 4: 'b' }, diff: 1, neutral: 1, seed: 12, par: 300 });
    out.humans = [...G.humans]; out.ai = [2, 3, 4].map((o) => G.owners[o].ai); out.al = [allied(1, 2), allied(1, 3), allied(3, 4)]; out.info = document.getElementById('modeInfo').textContent;
    const prev = G.nodes.map((n) => n.owner), bad = []; let caps = 0;
    for (let i = 0; i < 80 * 20 && !G.over; i++) { update(1 / 20); G.nodes.forEach((n, k) => { if (n.owner !== prev[k]) { caps++; if (prev[k] && allied(prev[k], n.owner)) bad.push(1); prev[k] = n.owner; } }); }
    out.caps = caps; out.bad = bad.length;
    BL.newGame({ mode: 'teams', label: 'Equipos 2v2', n: 22, enemies: 3, teams: { 1: 'a', 2: 'a', 3: 'b', 4: 'b' }, diff: 1, neutral: 1, seed: 12, par: 300 });
    G.nodes.forEach((n) => { if (n.owner === 3 || n.owner === 4) n.owner = 1; }); G.armies.length = 0; checkEnd(); out.win = G.over; // el aliado 2 sigue vivo y no cuenta como rival
    return out;
  });
  console.log(JSON.stringify(R));
  const ok = R.humans.join() === '1' && R.ai.every(Boolean) && R.al.join() === 'true,false,true' && /Tú/.test(R.info) && R.caps > 0 && R.bad === 0 && R.win === 'win' && !errs.length;
  console.log(ok ? 'OK' : 'FALLO', errs); await b.close(); process.exit(ok ? 0 : 1);
})();
