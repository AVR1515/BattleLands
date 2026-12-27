const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  // 1) Móvil táctil: menú -> escaramuza -> seleccionar y enviar con toque
  const ctx = await b.newContext({ ...devices['Pixel 7 landscape'], hasTouch: true }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('m:'+e.message)); p.on('console', m => m.type()==='error' && errs.push('m:'+m.text()));
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+''); await p.waitForTimeout(600);
  await p.screenshot({ path: 'qa_m_menu.png' });
  await p.evaluate(()=>modesScreen()); await p.click('.mzr[data-id="skirmish"]'); await p.click('#mzPlay').catch(async()=>{ console.log('no #mSkirmish; botones:', await p.$$eval('#screen button',bs=>bs.map(x=>x.id+':'+x.innerText))); });
  if (process.env.SEED) await p.fill('#sSeed', process.env.SEED);
  await p.waitForTimeout(300);
  console.log('pantalla tras skirmish:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | ').slice(0,140));
  const go = await p.$('#go'); if (go) await go.tap(); await p.waitForTimeout(600);
  const geo = await p.evaluate(() => { const G=BL.G, cv=document.getElementById('game')||document.querySelector('canvas'); const r=cv.getBoundingClientRect(); const me=G.nodes.find(n=>n.owner===1), en=G.nodes.find(n=>n.owner===0); return { r:[r.x,r.y,r.width,r.height], me:[me.x,me.y], en:[en.x,en.y], troops:me.troops, W:BL.W,H:640 }; });
  const pt = (n)=>[geo.r[0]+n[0]/geo.W*geo.r[2], geo.r[1]+n[1]/geo.H*geo.r[3]];
  const [mx,my]=pt(geo.me), [ex,ey]=pt(geo.en);
  const hit=(x,y)=>p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e?(e.id||e.tagName):null},[x,y]); console.log('toque en', await hit(mx,my), await hit(ex,ey), 'seed', await p.evaluate(()=>BL.G.cfg.seed));
  await p.touchscreen.tap(mx,my); await p.waitForTimeout(150); await p.touchscreen.tap(ex,ey); await p.waitForTimeout(400);
  console.log('móvil: ejércitos tras toque', await p.evaluate(()=>BL.G.armies.length), 'canvas', geo.r.map(Math.round));
  await p.screenshot({ path: 'qa_m_game.png' });
  if (process.env.ONLY_MOBILE) { console.log('errores:', errs); await b.close(); return; }
  // rotar a horizontal
  await p.setViewportSize({ width: 740, height: 360 }); await p.waitForTimeout(500); // móvil pequeño en horizontal
  console.log('tras rotar, canvas', await p.evaluate(()=>{const c=document.querySelector('canvas').getBoundingClientRect(); return [c.width,c.height].map(Math.round)}));
  await p.screenshot({ path: 'qa_m_land.png' });
  await ctx.close();
  // 2) Redimensionado en escritorio, partida en curso
  const p2 = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p2.on('pageerror', e => errs.push('r:'+e.message));
  await p2.goto('file://'+require('path').resolve(__dirname,'..','index.html')+'');
  await p2.evaluate(()=>{ document.getElementById('screen').classList.add('hidden'); BL.Q.fixed=true; BL.newGame({mode:'skirmish',n:14,enemies:2,diff:1,neutral:1,seed:5,par:1}); });
  for (const [w,h] of [[800,600],[1600,700],[500,900],[1280,720]]) { await p2.setViewportSize({width:w,height:h}); await p2.waitForTimeout(400);
    const d = await p2.evaluate(()=>{const c=document.querySelector('canvas'), r=c.getBoundingClientRect(); return {cw:Math.round(r.width),ch:Math.round(r.height),fit:r.width<=innerWidth+1&&r.height<=innerHeight+1,buf:c.width}}); console.log('resize',w,h,JSON.stringify(d)); }
  // 3) Calidad automática con CPU x6 y partida normal
  const ctx3 = await b.newContext({ viewport: { width: 1920, height: 1080 } }); const p3 = await ctx3.newPage();
  p3.on('pageerror', e => errs.push('q:'+e.message));
  const cdp = await ctx3.newCDPSession(p3); await cdp.send('Emulation.setCPUThrottlingRate',{rate:6});
  await p3.goto('file://'+require('path').resolve(__dirname,'..','index.html')+''); await p3.evaluate(()=>localStorage.removeItem('battlelands.qcap'));
  await p3.evaluate(()=>{ document.getElementById('screen').classList.add('hidden'); BL.newGame({mode:'skirmish',n:14,enemies:2,diff:1,neutral:1,seed:5,par:1}); });
  const before = await p3.evaluate(()=>[BL.Q.cap,BL.Q.low]); await p3.waitForTimeout(25000);
  console.log('calidad auto: antes', before, 'después', await p3.evaluate(()=>[BL.Q.cap,BL.Q.low, document.querySelector('canvas').width]));
  console.log('errores:', errs); await b.close();
})();
