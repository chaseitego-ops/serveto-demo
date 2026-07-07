/**
 * Serveto service worker — çevrimdışı destek.
 * Strateji: aynı kaynaktan GET istekleri için "stale-while-revalidate":
 * önbellekten anında sun, arka planda tazele. Böylece ana ekrana eklenen
 * uygulama internet yokken de açılır (veri zaten cihazda, localStorage'da).
 */
const CACHE = 'serveto-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/serveto-demo/'])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // CDN (tesseract dil paketi vb.) tarayıcıya bırakılır

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((resp) => {
          if (resp.ok) cache.put(request, resp.clone());
          return resp;
        })
        .catch(() => cached);
      return cached ?? network;
    }),
  );
});
