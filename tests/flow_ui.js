const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs=[]; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  p.on('dialog', d => d.accept());
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+''); await p.evaluate(()=>localStorage.clear());
  const save = () => p.evaluate(()=>JSON.parse(localStorage.getItem('battlelands.save.v1')||'{}'));
  // Menú -> Campaña: pestañas y brief
  await p.click('#mCamp'); await p.waitForTimeout(300);
  console.log('tabs:', await p.$$eval('.tab',ts=>ts.map(t=>t.innerText.trim()+(t.disabled?'(bloq)':''))));
  console.log('niveles desbloqueados en Bosque:', await p.$$eval('.cnode:not(.locked)',c=>c.length), 'de', await p.$$eval('.cnode',c=>c.length));
  await p.screenshot({ path: 'f_camp.png' });
  await p.click('.cnode[data-i="0"]',{force:true}); await p.waitForTimeout(200); await p.click('.dsel[data-d="1"]'); await p.waitForTimeout(150);
  console.log('brief:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '));
  await p.screenshot({ path: 'f_brief.png' });
  await p.click('#go'); await p.waitForTimeout(500);
  const info = await p.evaluate(()=>({d:BL.G.cfg.diff, n:BL.G.nodes.length, en:BL.G.cfg.enemies, name:document.getElementById('missionName').innerText, spells:!document.getElementById('spells').classList.contains('hidden'), gold:document.getElementById('gold').innerText}));
  console.log('partida:', JSON.stringify(info));
  // Hechizos
  await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('battlelands.save.v1')); s.gold=500; localStorage.setItem('battlelands.save.v1',JSON.stringify(s)); BL.G.passive=true; });
  const sp = await p.evaluate(()=>{ const G=BL.G, out={}; const foe=G.nodes.find(n=>n.owner===2); foe.troops=20; const cv=document.querySelector('canvas').getBoundingClientRect();
    BL.castSpell('eye'); out.casting=G.casting; BL.applySpellAt({x:foe.x,y:foe.y-2}); out.ojo=`20->${Math.floor(foe.troops)}`;
    const e={owner:2,count:15,path:[foe.id,G.nodes.find(n=>n.owner===1).id],seg:0,pos:0,x:300,y:300}; G.armies.push(e); const nb=G.nodes.find(n=>n.owner===0&&Math.hypot(n.x-300,n.y-300)<90); 
    G.spCd={}; BL.castSpell('meteor'); BL.applySpellAt({x:300,y:300}); out.meteoro=`ejército 15->${Math.floor(e.count)}`;
    const me=G.nodes.find(n=>n.owner===1); G.spCd={}; me.troops=0; BL.castSpell('haste'); const t0=me.troops; for(let i=0;i<30*4;i++) BL.update(1/30); out.frenesi=`castillo +${(me.troops-t0).toFixed(1)} en 4s (haste ${Math.round(G.haste)}s)`;
    G.spCd={}; out.recarga=Object.values(G.spCd).length; return out; });
  console.log('hechizos:', JSON.stringify(sp), 'oro tras 3 hechizos:', (await save()).gold, '(500-60-100-50=290)');
  await p.evaluate(()=>{ BL.G.spCd={}; BL.G.over=null; });
  await p.screenshot({ path: 'f_game.png' });
  // Ganar el nivel y comprobar recompensa
  const g0=(await save()).gold;
  await p.evaluate(()=>{ const G=BL.G; G.passive=false; G.nodes.forEach(n=>{ if(n.owner>1) n.owner=0; }); G.armies=G.armies.filter(a=>a.owner===1); BL.update(1/30); });
  await p.waitForTimeout(1300);
  console.log('victoria:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '));
  const s1 = await save(); console.log('oro', g0,'->',s1.gold,' cStars',JSON.stringify(s1.cStars),' cUnlocked',s1.cUnlocked,' lastDiff',s1.lastDiff);
  await p.screenshot({ path: 'f_win.png' });
  // Tienda
  await p.evaluate(()=>menuScreen()); await p.click('#mShop'); await p.waitForTimeout(250); await p.screenshot({ path: 'f_shop.png' });
  const lv0=(await save()).speedLv||0; await p.click('.shopitem button[data-k="speedLv"]'); await p.waitForTimeout(200);
  const s2=await save(); console.log('tienda: velocidad', lv0,'->',s2.speedLv,' oro',s1.gold,'->',s2.gold);
  // mods se aplican en partida
  await p.evaluate(()=>{ document.getElementById('screen').classList.add('hidden'); BL.startMission(0,0); });
  console.log('mods en partida:', JSON.stringify(await p.evaluate(()=>BL.G.mods)));
  // Las 36 misiones se generan completas
  const all = await p.evaluate(()=>{ const bad=[]; BL.MISSIONS.forEach((m,i)=>{ BL.newGame({...m,diff:1,mode:'campaign',index:i}); const G=BL.G; if(G.nodes.length!==m.n) bad.push(`${i}:${G.nodes.length}/${m.n}`); for(let k=0;k<30*30;k++) BL.update(1/30); }); return { total: BL.MISSIONS.length, mundos: BL.WORLDS.map(w=>w.name).join('/'), mapasIncompletos: bad }; });
  console.log('36 niveles:', JSON.stringify(all));
  console.log('errores:', errs); await b.close();
})();
