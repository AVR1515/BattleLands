const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1180, height: 820 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file:///home/user/BattleLands/index.html'); await p.waitForTimeout(600);
  const R = await p.evaluate(() => {
    startPuzzle(0); const P = G.puzzle, sol = PUZZLES[0].sol, o = {}; o.btn = !!document.getElementById('pzHint');
    pzHint(); o.h1 = P.hints; BL.sendArmy(G.nodes[sol[0][0]], sol[0][1], sol[0][2]); for (let k = 0; k < 800 && G.armies.length; k++) update(0.1); o.on = P.onSol;
    pzHint(); o.h2 = P.hints;
    BL.sendArmy(G.nodes[sol[1][0]], sol[1][1], 0.25); for (let k = 0; k < 800 && G.armies.length; k++) update(0.1); o.off = P.onSol; pzHint(); o.h3 = P.hints;
    return o; });
  const ok = R.btn && R.h1 === 1 && R.on === true && R.h2 === 2 && R.off === false && R.h3 === 2 && !errs.length;
  console.log(JSON.stringify(R), errs); console.log(ok ? 'OK' : 'FALLO'); await b.close(); process.exit(ok ? 0 : 1); })();
