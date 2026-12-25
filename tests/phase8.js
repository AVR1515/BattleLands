// Fase 8: todo funciona sin conexión (SW real + servidor local); aviso solo para funciones en línea
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((ok) => srv.listen(0, ok)); const url = `http://localhost:${srv.address().port}/`; const errs = [];
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } }); const p = await ctx.newPage(); p.on('pageerror', (x) => errs.push(x.message));
  await p.goto(url); await p.waitForTimeout(1200); await p.evaluate(() => navigator.serviceWorker.ready);
  const cached = await p.evaluate(async () => { const c = await caches.open((await caches.keys())[0]); return (await c.keys()).map((k) => new URL(k.url).pathname); });
  await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(900);
  const R = await p.evaluate(async () => {
    const badge = document.getElementById('netBadge').classList.contains('on');
    let ran = 0, msg = ''; const t = window.toast; BL.requireOnline(() => ran++, 'El multijugador'); msg = document.querySelector('#toast')?.textContent || '';
    document.getElementById('screen').classList.add('hidden'); BL.newGame({ mode: 'skirmish', n: 10, enemies: 1, diff: 0, neutral: 1, seed: 5, par: 1 }); for (let i = 0; i < 300; i++) BL.update(1 / 30);
    return { badge, ran, msg, game: !!BL.G && BL.G.nodes.length > 4 };
  });
  await ctx.setOffline(false); await p.waitForTimeout(200);
  const back = await p.evaluate(() => BL.requireOnline(() => 'ok'));
  console.log(JSON.stringify({ cached: cached.length, hasMask: cached.some((x) => x.includes('maskable')), ...R, back }), errs);
  const ok = cached.length >= 15 && R.badge && R.ran === 0 && R.game && back === 'ok' && !errs.length;
  console.log(ok ? 'OK' : 'FALLO'); await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
