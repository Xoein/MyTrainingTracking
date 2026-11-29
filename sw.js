// Service worker : fonctionne hors ligne (salle de sport sans réseau).
// App : "stale-while-revalidate" (réponse immédiate depuis le cache, mise à jour en arrière-plan).
// Images d'exercices : mises en cache à la première consultation.
const CACHE = 'mtt-v10';
const IMG_CACHE = 'mtt-img-v1';
const FILES = ['./', 'index.html', 'styles.css', 'data.js', 'app.js','instructions.json', 'instructions.fr.json','manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

// cache:'reload' : on ignore le cache HTTP du navigateur pour ne jamais mélanger ancienne et nouvelle version
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== IMG_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.startsWith('https://raw.githubusercontent.com/yuhonas/free-exercise-db/')) {
    e.respondWith(caches.open(IMG_CACHE).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r;
    }));
    return;
  }
  if (!req.url.startsWith(self.location.origin)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const cached = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => cached);
    return cached || net;
  }));
});
