const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs=[]; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html')+''); await p.evaluate(()=>localStorage.clear());
  const R = await p.evaluate(() => { const out={};
    document.getElementById('screen').classList.add('hidden');
    BL.newGame({mode:'skirmish',n:12,enemies:1,diff:1,neutral:1,seed:3,par:1,biome:'verde'}); const G=BL.G; G.passive=true;
    const types=[...new Set(G.nodes.map(n=>n.type))].sort(); out.tipos=types.join(',');
    const me=G.nodes.find(n=>n.owner===1);
    // 1 mejora: cuesta la mitad, capacidad por nivel
    me.troops=20; const caps=[]; caps.push(BL.nodeCap?BL.nodeCap(me):'-');
    out.mejora=[]; for(let i=0;i<4;i++){ const t0=me.troops; const ok=BL.upgradeNode(me); out.mejora.push(`${ok?'ok':'no'} lvl${me.lvl} tropas ${t0}->${Math.floor(me.troops)}`); me.troops=Math.max(me.troops,40); }
    // 2 poco tropas no mejora
    const v=G.nodes.find(n=>n.type==='village'&&n.owner===0); v.owner=1; v.troops=4; out.pocas=BL.upgradeNode(v);
    // 3 desperdicio sobre capacidad
    v.lvl=1; v.troops=30; for(let i=0;i<30*10;i++) BL.update(1/30); out.exceso=Math.round(v.troops*10)/10;
    // 4 establo/armería: velocidad y fuerza
    const free=G.nodes.filter(n=>n.owner===0||n===v); const st=free[0], ar=free[1]; st.type='stable'; ar.type='armory'; const vi=G.nodes.find(n=>n.owner===1&&n!==st&&n!==ar&&n!==me)||me;
    st.owner=1; st.troops=10; ar.owner=1; ar.troops=10; vi.troops=10;
    G.armies=[]; BL.sendArmy(st, vi.id, 0.5); BL.sendArmy(ar, vi.id, 0.5); BL.sendArmy(vi, st.id, 0.5);
    out.ejercitos=G.armies.map(a=>`spd${a.spd} pow${a.pow} fast${a.fast}`).join(' | ');
    // 5 armería: doble de fuerza al atacar
    const t1=G.nodes.find(n=>n.owner===0&&n!==st&&n!==ar)||G.nodes[G.nodes.length-1]; t1.owner=2; t1.troops=18; t1.type='village';
    G.armies=[{owner:1,count:10,pow:2,path:[me.id,t1.id],seg:0,pos:0,x:0,y:0}]; const before=t1.owner; BL.arrive(G.armies[0], t1); out.armeria=`10 tropas x2 vs 18 casas: ${before}->${t1.owner}`;
    t1.owner=2; t1.troops=18; BL.arrive({owner:1,count:10,pow:1,path:[me.id,t1.id],seg:0,pos:0}, t1); out.sinArmeria=`10 tropas x1 vs 18: dueño ${t1.owner}`;
    return out; });
  console.log(JSON.stringify(R,null,1)); console.log('errores', errs); await b.close();
})();
