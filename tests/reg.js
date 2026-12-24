const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+'');
  const r = await p.evaluate(() => { const out=[]; const t0=performance.now();
    for (let m=0;m<8;m++){ BL.startMission(m); for(let i=0;i<30*90;i++) BL.update(1/30); out.push(Art.biomeId+(Art.spring?'+cascada':'')); }
    for (let s=1;s<=12;s++){ BL.newGame({mode:'skirmish',n:10+s,enemies:1+s%3,diff:1,neutral:1,seed:s*13,par:400}); for(let i=0;i<30*20;i++) BL.update(1/30); }
    BL.startTutorial(); return [out.join(','), Math.round(performance.now()-t0)+'ms']; });
  console.log(r, errs); await b.close();
})();
