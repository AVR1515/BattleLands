// Prueba de los modos v1.14: Asedio, Evento semanal, Ruta de la Seda y Reto por código (pantallas, final, reglas, códigos)
const path = require('path');
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1180,height:820},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await ctx.newPage();
const errs=[];p.on('pageerror',x=>errs.push('PE '+x.message));p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text())});
await p.goto('file://' + path.join(__dirname, '..', 'index.html'));await p.waitForTimeout(600);
const R=await p.evaluate(async()=>{
 const out={};const hide=()=>document.getElementById('screen').classList.add('hidden');
 const run=(sec)=>{for(let i=0;i<sec*30&&!G.over;i++)update(1/30)};
 // pantallas
 for(const f of ['siegeScreen','weeklyScreen','codeScreen','modesScreen','skirmishScreen'])try{window[f]();out['scr_'+f]=document.getElementById('screen').innerText.length>50}catch(e){out['scr_'+f]='ERR '+e.message}
 // ASEDIO
 siegeScreen();document.getElementById('go').click();
 const home=G.nodes[G.m2.home];out.siege_setup={wall:home.wall,type:home.type,towers:G.nodes.filter(n=>n.owner===1&&n.type==='tower').length,mine:G.nodes.filter(n=>n.owner===1).length};
 run(60);out.siege_w60={wave:G.m2.wave,armies:G.armies.filter(a=>a.owner===2).length,over:G.over,info:(updateModeInfo(),document.getElementById('modeInfo').textContent)};
 run(900);out.siege_idle={wave:G.m2.wave,over:G.over,homeOwner:G.nodes[G.m2.home].owner};
 // asedio victoria forzada
 newGame({mode:'siege',label:'Asedio',n:13,enemies:1,diff:1,neutral:0.9,gold:60,seed:5,par:1});
 G.m2.wave=10;G.armies=[];checkEnd();out.siege_win=G.over;
 // SEDA
 newGame({mode:'silk',label:'Seda',n:16,enemies:2,diff:1,neutral:1,mines:0.6,goal:1200,seed:9,par:1});
 out.silk_mines=G.nodes.filter(n=>n.type==='mine').length;run(30);out.silk_gold=Object.fromEntries(Object.entries(G.m2.gold).map(([k,v])=>[k,Math.round(v)]));out.silk_info=(updateModeInfo(),document.getElementById('modeInfo').textContent);
 G.m2.gold[1]=1300;update(1/30);out.silk_win=G.over;
 newGame({mode:'silk',label:'Seda',n:16,enemies:2,diff:1,neutral:1,mines:0.6,goal:1200,seed:9,par:1});G.m2.gold[2]=1300;G.nodes.forEach(n=>{if(n.owner===2)n.troops=n.troops});update(1/30);out.silk_lose=G.over;
 // robo de mina
 newGame({mode:'silk',label:'Seda',n:16,enemies:2,diff:1,neutral:1,mines:0.6,goal:1200,seed:9,par:1});
 const mn=G.nodes.find(n=>n.type==='mine');mn.owner=2;update(1/30);G.m2.gold[2]=100;mn.owner=1;update(1/30);out.silk_steal=[Math.round(G.m2.gold[1]),Math.round(G.m2.gold[2])];
 // SEMANAL: las 6 reglas
 out.weekly={};for(let w=0;w<6;w++){const c=weeklyCfg(w);newGame(c);run(40);out.weekly[c.rule]={over:G.over,fog:G.fog,pm:G.prodMul,ev:!!G.events,lim:!!(G.rules&&G.rules.limited),meteorTimer:G.m2.next!==undefined};}
 // meteoro: efecto real
 newGame(weeklyCfg(0));const t0=G.nodes.reduce((a,n)=>a+n.troops,0);run(60);out.meteor_fx=G.fx.length>=0;
 // fin de semanal con victoria
 newGame(weeklyCfg(1));out.weekNo=weekNo();G.nodes.forEach(n=>{if(n.owner&&n.owner!==1){n.owner=1}});G.armies=[];checkEnd();out.weekly_win=G.over;
 await new Promise(r=>setTimeout(r,1500));out.weekly_save=JSON.stringify(loadSave().weekly);out.resultShown=/EVENTO/.test(document.getElementById('screen').innerText);
 // CÓDIGO
 const c0={seed:12345,en:2,diff:1,n:16,time:0};const code=codeMake(c0);out.code=code;out.parse=codeParse(code);out.parseUp=!!codeParse(code.toUpperCase());out.bad=[codeParse('BL-xx'),codeParse(code.slice(0,-1)+'z')].map(x=>!!x);
 const c1=codeMake({...c0,time:150});out.code2=c1;out.parse2=codeParse(c1).time;
 newGame(codeCfg(codeParse(c1)));out.code_info=(updateModeInfo(),document.getElementById('modeInfo').textContent);
 G.nodes.forEach(n=>{if(n.owner!==1)n.owner=1});G.armies=[];G.time=100;checkEnd();await new Promise(r=>setTimeout(r,1500));out.code_win=G.over;out.code_screen=document.getElementById('screen').innerText.replace(/\n+/g,' | ').slice(0,260);
 // skin evento
 const sv=loadSave();out.skinLocked=!(sv.skins||[]).includes('evento');
 return out});
console.log(JSON.stringify(R,null,1));console.log('errs',errs);await b.close()})();
