// Fase 0: reinos humanos y equipos. El comportamiento por defecto no cambia; con equipos los aliados no se atacan.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(600);
  const R = await p.evaluate(() => {
    const out = {}; document.getElementById('screen').classList.add('hidden'); BL.Q.fixed = true;
    // 1) por defecto: un humano (reino 1), sin equipos
    BL.newGame({ mode: 'skirmish', n: 14, enemies: 2, diff: 1, neutral: 1, seed: 7, par: 1, biome: 'verde' });
    out.def = { humans: [...G.humans], me: G.me, ai1: G.owners[1].ai, ai2: G.owners[2].ai, al12: allied(1, 2), al11: allied(1, 1), al0: allied(0, 0) && !allied(0, 1) };
    // 2) equipos 1+2 contra 3+4: los aliados no se conquistan entre sí en 90 s de simulación
    BL.newGame({ mode: 'skirmish', n: 20, enemies: 3, diff: 1, neutral: 1, seed: 11, par: 1, biome: 'verde', teams: { 1: 'a', 2: 'a', 3: 'b', 4: 'b' } });
    G.owners[1].ai = true; G.aiTimers[1] = 0; // el reino 1 lo juega la IA para observar la cooperación
    const bad = []; let prev = G.nodes.map((n) => n.owner), caps = 0;
    for (let i = 0; i < 90 * 20; i++) { update(1 / 20); G.nodes.forEach((n, k) => { if (n.owner !== prev[k]) { caps++; if (prev[k] && allied(prev[k], n.owner)) bad.push([prev[k], n.owner]); prev[k] = n.owner; } }); if (G.over) break; }
    out.team = { humans: G.humans.size, ai: [2, 3, 4].map((o) => G.owners[o].ai), caps, bad: bad.length };
    // 3) un ejército aliado que llega a un edificio aliado lo refuerza
    BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1, biome: 'verde', teams: { 1: 'a', 2: 'a' } });
    const n2 = G.nodes.find((n) => n.owner === 2), t0 = n2.troops;
    arrive({ owner: 1, count: 9, path: [n2.id, n2.id], seg: 0, pos: 0, x: n2.x, y: n2.y }, n2); out.reinforce = n2.troops - t0;
    // 4) duelo (versus): gana el último equipo en pie
    BL.newGame({ mode: 'skirmish', n: 12, enemies: 1, diff: 1, neutral: 1, seed: 3, par: 1, biome: 'verde', humans: [1, 2], versus: true });
    out.vs = { humans: [...G.humans], ai: [G.owners[1].ai, G.owners[2].ai] };
    G.nodes.forEach((n) => { if (n.owner === 2) n.owner = 1; }); G.armies.length = 0; checkEnd(); out.vsEnd = { over: G.over, winner: G.winner };
    return out;
  });
  console.log(JSON.stringify(R));
  const ok = R.def.humans.join() === '1' && R.def.me === 1 && !R.def.ai1 && R.def.ai2 && !R.def.al12 && R.def.al11 && R.def.al0
    && R.team.humans === 1 && R.team.ai.every(Boolean) && R.team.bad === 0 && R.team.caps > 0 && R.reinforce === 9
    && R.vs.humans.join() === '1,2' && !R.vs.ai[0] && !R.vs.ai[1] && R.vsEnd.over === 'win' && R.vsEnd.winner === 1;
  console.log(ok && !errs.length ? 'OK' : 'FALLO', errs); await b.close(); process.exit(ok && !errs.length ? 0 : 1);
})();
