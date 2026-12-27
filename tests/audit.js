const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(600); p.setDefaultTimeout(250000);
  const R = await p.evaluate(() => { window.toast = () => {}; const out = { m: [], slow: [], bad: [] };
    for (let i = 0; i < MISSIONS.length; i++) { const t0 = performance.now(); try { hideScreen(); BL.newGame({ ...MISSIONS[i], world: false, diff: 2, mode: 'campaign', index: i }); const owners0 = new Set(G.nodes.filter((n) => n.owner).map((n) => n.owner)).size; /* reinos al empezar (después la IA puede eliminar alguno) */ for (let k = 0; k < 900; k++) BL.update(1 / 30);
      const mine = G.nodes.filter((n) => n.owner === 1).length, owners = new Set(G.nodes.filter((n) => n.owner).map((n) => n.owner)).size;
      // conectividad: todos los nodos alcanzables
      const seen = new Set([0]); const q = [0]; while (q.length) { const c = q.pop(); for (const e of G.adj[c]) if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); } }
      if (seen.size !== G.nodes.length) out.bad.push(['desconexo', i]); if (!mine && !G.over) out.bad.push(['sin jugador', i]); if (owners0 < MISSIONS[i].enemies + 1) out.bad.push(['pocos reinos', i, owners0]);
    } catch (e) { out.bad.push(['error', i, String(e)]); } const dt = performance.now() - t0; if (dt > 1500) out.slow.push([i, Math.round(dt)]); }
    return out; });
  console.log(JSON.stringify(R), errs); await b.close(); process.exit(R.bad.length || errs.length ? 1 : 0); })();
