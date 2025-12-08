Will this worl const CACHE_VERSION = 'mintza-v1.0.0';
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const MEDIA_CACHE = `media-${CACHE_VERSION}`;
const OFFLINE_PAGE = '/offline.html';

// Files to pre-cache
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/css/style.css',
  '/js/main.js',
  '/js/shorts.js',
  '/js/video-feed.js',
  '/images/logo.png',
];

// Max number of media items to cache
const MEDIA_CACHE_LIMIT = 30;

// ---------- Install ----------
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// ---------- Activate ----------
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.map(key => 
          (key !== STATIC_CACHE && key !== MEDIA_CACHE) ? caches.delete(key) : null
        )
      )
    )
  );
  self.clients.claim();
});

// ---------- Fetch ----------
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Only handle GET requests
  if (req.method !== 'GET') return;

  // Handle media caching separately (videos, thumbnails, audio)
  if (req.destination === 'video' || req.destination === 'audio' || req.destination === 'image') {
    event.respondWith(mediaCache(req));
    return;
  }

  // Handle HTML and other requests
  event.respondWith(
    fetch(req)
      .then(res => {
        const clone = res.clone();
        caches.open(STATIC_CACHE).then(cache => cache.put(req, clone));
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match(OFFLINE_PAGE)))
  );
});

// ---------- Media caching with limit ----------
async function mediaCache(req) {
  const cache = await caches.open(MEDIA_CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;

  try {
    const res = await fetch(req);
    cache.put(req, res.clone());
    limitCacheSize(MEDIA_CACHE, MEDIA_CACHE_LIMIT);
    return res;
  } catch (err) {
    return new Response(null, { status: 503, statusText: 'Offline' });
  }
}

// Limit number of items in a cache
async function limitCacheSize(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    cache.delete(keys[0]).then(() => limitCacheSize(cacheName, maxItems));
  }
}

// ---------- Background Sync ----------
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-messages') event.waitUntil(syncMessages());
  if (event.tag === 'sync-uploads') event.waitUntil(syncUploads());
});

// Offline message sync
async function syncMessages() {
  const messages = await getOfflineMessages(); // Implement IndexedDB storage
  for (const msg of messages) {
    try {
      await fetch(msg.url, { method: 'POST', body: JSON.stringify(msg.data), headers: {'Content-Type':'application/json'} });
      await removeOfflineMessage(msg.id);
    } catch (err) { console.error('[SW] Failed message sync:', err); }
  }
}

// Offline upload sync
async function syncUploads() {
  const uploads = await getPendingUploads(); // Implement IndexedDB storage
  for (const up of uploads) {
    try {
      const formData = new FormData();
      formData.append('file', up.file);
      for (const key in up.metadata) formData.append(key, up.metadata[key]);
      await fetch(up.url, { method: 'POST', body: formData });
      await removePendingUpload(up.id);
    } catch (err) { console.error('[SW] Failed upload sync:', err); }
  }
}

// ---------- Offline Queue helpers (placeholder) ----------
async function getOfflineMessages() { return []; }
async function removeOfflineMessage(id) {}
async function getPendingUploads() { return []; }
async function removePendingUpload(id) {}
