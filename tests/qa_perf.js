const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [vw, vh, label] of [[1280, 720, '1280x720'], [1920, 1080, '1920x1080']]) for (const thr of [1, 4, 6]) {
    const ctx = await b.newContext({ viewport: { width: vw, height: vh } }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: thr });
    await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+'');
    const r = await p.evaluate(async () => { document.getElementById('screen').classList.add('hidden');
      const t0 = performance.now(); BL.Q.fixed=true; BL.newGame({mode:'skirmish',n:16,enemies:2,diff:1,neutral:1,seed:23,par:1,biome:'verde'}); const build = Math.round(performance.now()-t0);
      for(let i=0;i<30*40;i++) BL.update(1/30);
      const s0=performance.now(); let n=0, worst=0, last=s0;
      return new Promise(res=>{ function f(now){ n++; worst=Math.max(worst, now-last); last=now; if(now-s0<3000) requestAnimationFrame(f); else res({build, fps:Math.round(n/3), worstMs:Math.round(worst)}); } requestAnimationFrame(f); }); });
    console.log(label, 'CPU x'+thr, JSON.stringify(r)); await ctx.close();
  }
  await b.close();
})();
