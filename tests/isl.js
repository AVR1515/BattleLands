const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs=[]; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+'');
  for (const [seed,n] of [[7,17],[22,20]]) {
    const r = await p.evaluate(([seed,n]) => { document.getElementById('screen').classList.add('hidden'); BL.Q.fixed=true; const t0=performance.now(); BL.newGame({mode:'skirmish',n,enemies:2,diff:1,neutral:1,seed,par:1,biome:'isla',towers:0.15}); const build=Math.round(performance.now()-t0);
      const G=BL.G; for(let i=0;i<30*20;i++) BL.update(1/30); G.selected.add(G.nodes.find(x=>x.owner===1).id);
      const dry = G.nodes.filter(x=>!Art.isLand(x.x,x.y+8)).length; return { build, puentes: Art.bridges.length, nodosEnAgua: dry }; }, [seed,n]);
    console.log('seed',seed, JSON.stringify(r)); await p.waitForTimeout(500); await p.screenshot({ path: `isl_${seed}.png` });
  }
  console.log('errores', errs); await b.close();
})();
