const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 560 } });
  const errs=[]; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+'');
  await p.evaluate(() => { document.getElementById('screen').classList.add('hidden'); BL.newGame({mode:'skirmish',n:12,enemies:2,diff:1,neutral:1,seed:3,par:1,biome:'isla'});
    const cv=document.createElement('canvas'); cv.width=1400; cv.height=560; cv.style.cssText='position:fixed;left:0;top:0;z-index:99'; document.body.appendChild(cv);
    const c=cv.getContext('2d'); c.fillStyle='#78c64a'; c.fillRect(0,0,1400,560);
    ['stable','armory','village','tower'].forEach((t,ti)=>[1,2,3,4].forEach((l,li)=>{ if(ti<2||li<1) c.drawImage(Art.sprite(t,li%3+1,l), 10+li*340, 10+ti*270, 260, 260); }));
  });
  await p.screenshot({ path: 'sheet2.png' }); console.log('errores', errs); await b.close();
})();
