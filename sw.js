const CACHE_NAME = 'cv-mobile-lite-v013';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './app.js?v=013',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './watermark.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', response.clone());
        }
        return response;
      } catch (_error) {
        return (
          await caches.match('./index.html') ||
          await caches.match('./') ||
          new Response('CV Inventory Mobile Lite is not cached yet. Connect to Wi-Fi, open the app once, and wait for Offline ready.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          })
        );
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_error) {
      if (request.destination === 'image') {
        return await caches.match('./icon-192.png');
      }
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
