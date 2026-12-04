/* Coleta Assist – service worker: app e mapas disponíveis sem internet */
const APP = 'ca-app-v1', MAPA = 'ca-mapa';
const ARQS = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const BLOCOS = /arcgisonline\.com|basemaps\.cartocdn\.com|tile\.openstreetmap\.org/;
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(ARQS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ca-app-') && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (BLOCOS.test(u.hostname)) { // imagens do mapa: primeiro do aparelho, depois da internet (e guarda)
    e.respondWith(caches.open(MAPA).then(async c => { const hit = await c.match(r.url); if (hit) return hit; try { const resp = await fetch(r); if (resp.ok) c.put(r.url, resp.clone()); return resp; } catch (err) { return new Response('', { status: 504 }); } }));
    return;
  }
  if (u.origin === location.origin) { // app: tenta a internet (para pegar atualizações) e usa o salvo se estiver sem sinal
    e.respondWith(fetch(r).then(resp => { const cp = resp.clone(); caches.open(APP).then(c => c.put(r, cp)); return resp; }).catch(() => caches.match(r).then(h => h || caches.match('index.html'))));
  }
});
