// Opens CineMind without a connection. The newest version wins whenever one can be reached in time.
const CACHE = 'cinemind-v1', FILES = ['./', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('cinemind-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (req, r) => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); return caches.open(CACHE).then(c => c.put(req, copy)); } };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  // Letters: once fetched, they never change.
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(caches.match(q).then(h => h || fetch(q).then(r => { e.waitUntil(Promise.resolve(keep(q, r))); return r; })));
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.match(q, { ignoreSearch: true }).then(old => {
    const live = fetch(q).then(r => { const w = keep(q, r); if (w) e.waitUntil(w.catch(() => {})); return r; });
    if (!old) return live;
    return Promise.race([live, new Promise(ok => setTimeout(() => ok(old), 3500))]).catch(() => old);
  }));
});
