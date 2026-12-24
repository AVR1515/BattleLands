const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+''); await p.evaluate(()=>localStorage.clear());
  await p.click('#mTut');
  const pt = async (id) => p.evaluate((id)=>{const r=document.getElementById('cv').getBoundingClientRect(),s=r.width/1000,n=BL.G.nodes[id];return {x:r.left+n.x*s,y:r.top+n.y*s}},id);
  const click = async (id) => { const q = await pt(id); await p.mouse.click(q.x,q.y); };
  const step = () => p.evaluate(()=>BL.G.tut.step);
  const wait = async (s)=>p.evaluate((s)=>{for(let i=0;i<s*30;i++)BL.update(1/30)},s);
  const log=[];
  await click(0); log.push(await step());                       // 0->1
  await click(1); await wait(12); log.push(await step());        // 1->2
  await p.keyboard.press('4'); log.push(await step());           // 2->3
  const a=await pt(0), t=await pt(2); await p.mouse.move(a.x,a.y); await p.mouse.down(); await p.mouse.move(t.x,t.y,{steps:8}); await p.mouse.up();
  await wait(12); log.push(await step());                        // 3->4
  await p.keyboard.press('u'); log.push(await step()); log.push('castillo lvl '+await p.evaluate(()=>BL.G.nodes[0].lvl)); // 4->5
  await p.screenshot({path:'tut2.png'});
  await wait(25); await p.keyboard.press('a'); await click(3); await wait(14); log.push(await step()); // 5->6 establo
  await p.evaluate(()=>{ BL.G.nodes[3].troops=40; BL.G.nodes[1].troops=20; BL.G.nodes[2].troops=20; });
  await p.keyboard.press('a'); await click(4); await wait(14); log.push(await step());  // 6->7 torre
  await p.keyboard.press(' '); log.push(await step());           // 7->8 (pausa)
  console.log(log, 'passive', await p.evaluate(()=>BL.G.passive), 'paused', await p.evaluate(()=>BL.G.paused), errs);
  await p.evaluate(()=>{const G=BL.G;G.nodes.forEach(n=>{if(n.owner===0||n.owner===2){n.owner=1;n.troops=5}});G.nodes[5].owner=2;G.nodes[5].troops=0.1;G.nodes[3].troops=100;G.nodes[3].owner=1;G.armies.push({owner:1,count:50,path:[3,4,5],seg:0,pos:0,x:0,y:0});for(let i=0;i<900;i++)BL.update(1/30)});
  await p.waitForTimeout(1200);
  console.log((await p.evaluate(()=>document.getElementById('screen').innerText)).replace(/\n+/g,' | '), errs);
  await b.close();
})();
