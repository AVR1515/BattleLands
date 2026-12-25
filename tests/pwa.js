// Prueba de PWA: manifiesto válido, iconos, service worker activo y funcionamiento sin conexión (servidor HTTP local)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((ok) => srv.listen(0, ok)); const url = `http://localhost:${srv.address().port}/`; const errs = [];
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage(); p.on('pageerror', (x) => errs.push(x.message));
  await p.goto(url); await p.waitForTimeout(800);
  const R = await p.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready; const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
    const ic = await Promise.all(m.icons.map((i) => fetch(i.src).then((r) => r.ok && r.headers.get('content-type') === 'image/png')));
    const keys = await caches.keys(); const files = (await (await caches.open(keys[0])).keys()).length;
    return { sw: !!reg.active, name: m.name, display: m.display, iconsOk: ic.every(Boolean), cacheFiles: files, apple: !!document.querySelector('link[rel=apple-touch-icon]') };
  });
  await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(900);
  const off = await p.evaluate(() => ({ title: document.title, menu: !!document.querySelector('#mCamp'), game: typeof BL !== 'undefined' }));
  console.log(JSON.stringify({ ...R, offline: off }), errs);
  const ok = R.sw && R.iconsOk && R.cacheFiles >= 10 && R.apple && R.display === 'standalone' && off.menu && off.game && !errs.length;
  console.log(ok ? 'OK' : 'FALLO'); await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
