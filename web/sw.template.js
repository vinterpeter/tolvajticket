// Offline gyorsítótár (terv 8. pont, K18): verziózott név, előtöltés, gyorsítótár-először; a régi gyorsítótár törlődik.
const CACHE = 'tolvajticket-__VERZIO__';
const FAJLOK = __FAJLOK__;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FAJLOK)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(v => v || fetch(e.request)));
});
