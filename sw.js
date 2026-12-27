/* BattleLands — service worker: permite instalarlo como PWA y jugar sin conexión. */
const CACHE = 'battlelands-v1.15.0';
const CORE = ['./', 'index.html', 'style.css', 'theme.css', 'audio.js', 'art.js', 'buildings.js', 'game.js', 'modes2.js', 'modesui.js', 'uiicons.js', 'manifest.webmanifest', 'version.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/icon.svg', 'icons/icon-maskable-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Estrategia: red primero (siempre la versión más nueva si hay conexión); si no hay red o tarda >4 s, usa lo guardado
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? await c.match('index.html') : undefined);
    const net = fetch(r, { cache: 'no-cache' }).then((res) => { if (res && res.ok) c.put(r, res.clone()); return res; });
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise((ok) => setTimeout(() => ok(hit), 4000))]);
  }));
});
