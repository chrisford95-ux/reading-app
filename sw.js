/* ==========================================================================
   ClearRead AAC — Offline Service Worker (sw.js)
   Pre-caches app shell + bundled samples; Network-First with Offline Fallback
   ========================================================================== */
const CACHE_NAME = 'clearread-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './builder.js',
  './visuals.js',
  './player.js',
  './reports.js',
  './manifest.json',
  './icon.svg'
];

const SAMPLE_ASSETS = [
  './samples/stage_1.json',
  './samples/stage_2.json',
  './samples/stage_3.json',
  './samples/stage_4.json',
  './samples/stage_5.json',
  './samples/stage_6.json',
  './samples/stage_7.json',
  './samples/stage_8.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(CORE_ASSETS);
      // Best-effort sample caching so a missing sample never blocks app install
      await Promise.allSettled(SAMPLE_ASSETS.map(url => cache.add(url)));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request, { ignoreSearch: true });
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return Response.error();
      })
  );
});
