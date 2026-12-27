const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  p.on('dialog', d => d.accept());
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+'');
  await p.evaluate(()=>localStorage.clear());
  await p.click('#mModes'); await p.click('.mzr[data-id="conquest"]'); await p.click('#mzPlay'); await p.waitForTimeout(400);
  await p.click('.cqreg[data-i="3"]'); await p.waitForTimeout(300); await p.screenshot({ path: 'cq_map.png' });
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('battlelands.conquest.v1')));
  console.log('inicio:', JSON.stringify((await st()).owners));
  // atacar Cruce del Rey (3) y ganar
  await p.click('#atk'); await p.waitForTimeout(300);
  console.log('batalla:', await p.evaluate(() => `${BL.G.cfg.label} n=${BL.G.nodes.length} diff=${BL.G.cfg.diff} bonus=${JSON.stringify(BL.G.bonus)}`));
  await p.screenshot({ path: 'cq_battle.png' });
  await p.evaluate(() => { const G=BL.G; G.nodes.forEach(n=>{ if(n.owner>1) n.owner=0; }); G.armies=[]; for(let i=0;i<10;i++) BL.update(1/30); });
  await p.waitForTimeout(1300); console.log('resultado:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '));
  await p.click('#map'); await p.waitForTimeout(300);
  let s = await st(); console.log('tras victoria: turno', s.turn, 'owners', JSON.stringify(s.owners), 'log', JSON.stringify(s.log));
  // reforzar y pasar turnos
  for (let i=0;i<6;i++){ await p.click('.cqreg[data-i="0"]'); await p.click('#fort'); await p.waitForTimeout(100); }
  s = await st(); console.log('tras 6 turnos de refuerzo: turno', s.turn, 'owners', JSON.stringify(s.owners), 'g', JSON.stringify(s.g));
  await p.screenshot({ path: 'cq_map2.png' });
  // derrota en batalla
  await p.evaluate(() => { const s=JSON.parse(localStorage.getItem('battlelands.conquest.v1')); const t=s.owners.findIndex((o,i)=>o!==1 && [0,1,2,3,4,5,6,7].some(()=>true) && i!==0); });
  const tgt = s.owners.findIndex((o,i)=>o!==1 && (i===1||i===2||i===3||i===4||i===5||i===6||i===7||i===8) && [0,1,2,3,4,5,6,7,8,9,10,11].filter(j=>s.owners[j]===1).length>0);
  console.log('objetivo derrota', tgt);
  // victoria final forzada
  await p.evaluate(() => { const s=JSON.parse(localStorage.getItem('battlelands.conquest.v1')); for(let i=0;i<s.owners.length;i++) if(i!==11) s.owners[i]=1; s.owners[11]=3; localStorage.setItem('battlelands.conquest.v1', JSON.stringify(s)); });
  await p.evaluate(() => { modesScreen(); }); await p.click('.mzr[data-id="conquest"]'); await p.click('#mzPlay'); await p.click('#cont'); await p.waitForTimeout(300);
  await p.click('.cqreg[data-i="11"]'); await p.click('#atk'); await p.waitForTimeout(300);
  await p.evaluate(() => { const G=BL.G; G.nodes.forEach(n=>{ if(n.owner>1) n.owner=0; }); G.armies=[]; for(let i=0;i<10;i++) BL.update(1/30); });
  await p.waitForTimeout(1300); console.log('final:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '));
  // derrota total
  await p.evaluate(() => { localStorage.setItem('battlelands.conquest.v1', JSON.stringify({turn:9,owners:[1,2,2,2,2,2,2,2,2,2,2,2],g:[5,40,40,40,40,40,40,40,40,40,40,40],log:[]})); modesScreen(); });
  await p.click('.mzr[data-id="conquest"]'); await p.click('#mzPlay'); await p.click('#cont'); await p.waitForTimeout(200);
  for (let i=0;i<30 && !(await p.evaluate(()=>document.getElementById('screen').innerText.includes('Reino perdido')));i++){ await p.click('.cqreg[data-i="0"]'); const f=await p.$('#fort'); if(!f) break; await f.click(); await p.waitForTimeout(60); }
  console.log('derrota total:', (await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '));
  console.log('errores:', errs); await b.close();
})();
