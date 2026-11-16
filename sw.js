// Service worker for offline use. Strategy: precache the app shell, then
// cache-as-you-browse everything else same-origin so the whole site becomes
// available offline simply by having visited it. Code (HTML, JS, CSS) is
// network-first so a new deploy shows up on the next launch; per-genus data
// stays stale-while-revalidate so a launch doesn't re-check 300+ files.
// app-update.js (index.html) notices new deploys while the app stays open.

const CACHE_VERSION = 'dinosauria-v7';
const CODE = /\.(?:html?|m?js|css|webmanifest)$/i;
const SHELL_URLS = [
  './',
  './index.html',
  './manifest.json',
  './Dinosaur_Wiki_Logo.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/existing-dinosaurs.js',
  './data/nhm-imported-dinosaurs.js',
  './data/pbdb-enrichment.js',
  './data/wiki-enrichment.js',
  './data/genera-index.js',
  './assets/maps/world-base.jpg',
  './assets/profile.css?v=7',
  './assets/profile.js?v=5',
  './assets/vendor/js-yaml.min.js',
  // Per-genus files (data/genera/<id>.json) are not precached: index.html
  // prefetches all of them in idle time, and the stale-while-revalidate
  // handler below stores each one as it arrives, so a single visit still
  // makes every profile available offline.
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        // Only Dinosauria's own caches: every app on georgephilippou.github.io
        // shares one Cache Storage, so deleting the rest wipes other apps.
        keys.filter((key) => key.startsWith('dinosauria-') && key !== CACHE_VERSION).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    const isCode = request.mode === 'navigate' || url.pathname.endsWith('/') || CODE.test(url.pathname);
    event.respondWith(isCode ? networkFirst(request) : staleWhileRevalidate(request));
  } else if (request.destination === 'image') {
    // Species and figure photos are hotlinked from Wikimedia Commons rather
    // than bundled. They're immutable once published, so once a photo has
    // been viewed it's kept for good -- cache-first, no revalidation.
    event.respondWith(cacheFirstCrossOrigin(request));
  }
});

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);

  const networkFetch = fetch(request)
    .then((response) => {
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);

  if (cached) {
    // Serve the cached copy immediately; refresh the cache in the background
    // so the next load reflects whatever changed once we're back online.
    networkFetch.catch(() => {});
    return cached;
  }

  const fresh = await networkFetch;
  if (fresh) return fresh;

  if (request.mode === 'navigate') {
    const shell = await cache.match('./index.html');
    if (shell) return shell;
  }

  return new Response('Offline and not yet cached.', {
    status: 503,
    statusText: 'Offline',
    headers: { 'Content-Type': 'text/plain' },
  });
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    // 'no-cache' revalidates with the server instead of trusting the HTTP
    // cache. A navigation Request can't be re-issued with options, so fetch its URL.
    const response = request.mode === 'navigate'
      ? await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' })
      : await fetch(request, { cache: 'no-cache' });
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request) || await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const shell = await cache.match('./index.html');
      if (shell) return shell;
    }
    return new Response('Offline and not yet cached.', {
      status: 503,
      statusText: 'Offline',
      headers: { 'Content-Type': 'text/plain' },
    });
  }
}

async function cacheFirstCrossOrigin(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    // <img> requests are same-origin-restricted to 'no-cors', so the response
    // is opaque (status 0, unreadable) -- still perfectly cacheable and replayable.
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return Response.error();
  }
}
