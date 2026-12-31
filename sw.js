// Network first, so new lectures show at once; the saved copy is used offline. Videos always need a connection.
const CACHE = 'usmle-companion-5';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'game.js', 'lectures.js', 'questions.js', 'cohort.js', 'oet.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png',
  'ecg/ecg-case-2w7m4q.svg', 'ecg/ecg-case-4n8k2p.svg', 'ecg/ecg-case-6r3t9x.svg', 'ecg/ecg-case-8v5c2h.svg', 'ecg/ecg-case-9q4d7m.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('usmle-companion-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(url.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname))) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || Response.error())));
});
