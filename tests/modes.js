const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+'');
  await p.click('#mModes'); await p.waitForTimeout(400); await p.screenshot({ path: 'modes.png' });

  // ── Supervivencia: jugador pasivo
  await p.click('.mzr[data-id="survival"]'); await p.click('#mzPlay'); await p.click('#go'); await p.waitForTimeout(300);
  const surv = await p.evaluate(() => { const G = BL.G; let t = 0, snap = null;
    for (; t < 30 * 900 && !G.over; t++) { BL.update(1/30); if (!snap && G.surv.wave === 3) { for (let i=0;i<30*3;i++) BL.update(1/30); snap = true; } if (G.surv.wave===3 && snap===true) { snap = 'taken'; window.__snapT = t; } }
    return { over: G.over, wave: G.surv.wave, t: Math.round(G.time), horde: G.nodes.filter(n=>n.owner===2).length }; });
  console.log('supervivencia pasivo:', JSON.stringify(surv));
  await p.waitForTimeout(1200); console.log('pantalla:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '));
  // captura con oleada en curso
  await p.evaluate(() => { document.getElementById('screen').classList.add('hidden'); BL.newGame({ mode:'survival', label:'Supervivencia', n:14, enemies:1, diff:1, neutral:0.9, gold:60, seed:77, par:1 }); const G=BL.G; for (let i=0;i<30*(32+38+30);i++) BL.update(1/30); G.selected.add(G.nodes.find(n=>n.owner===1).id); });
  await p.waitForTimeout(500); await p.screenshot({ path: 'survival.png' });
  console.log('oleada', await p.evaluate(()=>BL.G.surv.wave), 'ejércitos', await p.evaluate(()=>BL.G.armies.length));

  // ── Rey de la Colina
  await p.evaluate(() => { document.getElementById('screen').classList.add('hidden'); BL.newGame({ mode:'koth', label:'Rey de la Colina', n:15, enemies:2, diff:1, neutral:1, seed:31, par:420, goal:100 }); const G=BL.G; for (let i=0;i<30*40;i++) BL.update(1/30); G.selected.add(G.nodes.find(n=>n.owner===1).id); });
  await p.waitForTimeout(500); await p.screenshot({ path: 'koth.png' });
  const koth = await p.evaluate(() => { const G = BL.G, h = G.nodes.find(n=>n.hill); return { hill: !!h, owner: h.owner, tiempos: G.hillTime }; });
  console.log('koth tras 40s:', JSON.stringify(koth));
  // IA vs IA: ¿se resuelve por trono?
  const kr = await p.evaluate(() => { const res = {}; for (let s=1;s<=10;s++){ BL.newGame({ mode:'koth', n:15, enemies:2, diff:1, neutral:1, seed:s*9, par:1, goal:100 }); const G=BL.G; G.owners[1].ai=true; G.passive=false; G.demo=true; let t=0; for(;t<30*600;t++){ BL.update(1/30); const h=G.nodes.find(n=>n.hill); if (Object.values(G.hillTime).some(v=>v>=G.goal)) break; } const w = Object.keys(G.hillTime).find(o=>G.hillTime[o]>=G.goal)||'-'; res[w]=(res[w]||0)+1; res.t=(res.t||0)+t/30; } res.t=Math.round(res.t/10); return res; });
  console.log('koth IA vs IA (ganador:partidas, t medio s):', JSON.stringify(kr));
  // victoria manual: el jugador mantiene el trono
  await p.evaluate(() => { document.getElementById('screen').classList.remove('hidden'); BL.newGame({ mode:'koth', label:'x', n:15, enemies:2, diff:0, neutral:1, seed:31, par:420, goal:30 }); const G=BL.G; const h=G.nodes.find(n=>n.hill); h.owner=1; h.troops=500; for(let i=0;i<30*31;i++) BL.update(1/30); });
  await p.waitForTimeout(1200); console.log('koth victoria:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '));

  // ── Diario
  await p.evaluate(() => { localStorage.clear(); });
  await p.evaluate(() => menuScreen());
  await p.click('#mModes'); await p.click('.mzr[data-id="survival"]'); await p.click('#mzPlay'); await p.waitForTimeout(200); await p.screenshot({ path: 'daily.png' });
  await p.click('#go'); await p.waitForTimeout(200);
  await p.evaluate(() => { const G = BL.G; G.nodes.forEach(n => { if (n.owner > 1) n.owner = 0; }); G.nodes.forEach(n=>{ if(n.owner===0) {} }); G.armies = []; for (let i=0;i<30;i++) BL.update(1/30); });
  await p.waitForTimeout(1300);
  console.log('diario:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '));
  console.log('save:', await p.evaluate(()=>localStorage.getItem('battlelands.save.v1')));
  console.log('errores:', errs); await b.close();
})();
