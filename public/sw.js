const CACHE_VERSION = 'mintza-v1.0.1';
const STATIC_CACHE = static-${CACHE_VERSION};
const MEDIA_CACHE = media-${CACHE_VERSION};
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
    caches.open(STATIC_CACHE).then(async (cache) => {
      // safer than addAll (prevents full failure if one file fails)
      await Promise.all(
        STATIC_ASSETS.map(async (url) => {
          try {
            const res = await fetch(url);
            if (res.ok) await cache.put(url, res);
          } catch (e) {
            console.warn('[SW] Failed to cache:', url);
          }
        })
      );
    })
  );
  self.skipWaiting();
});

// ---------- Activate ----------
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== STATIC_CACHE && key !== MEDIA_CACHE) {
            return caches.delete(key);
          }
        })
      )
    )
  );
  self.clients.claim();
});

// ---------- Fetch ----------
self.addEventListener('fetch', (event) => {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 🚫 NEVER cache critical scripts or third-party SDKs
  if (
    url.pathname.endsWith('.js') ||
    url.hostname.includes('stripe') ||
    url.hostname.includes('agora') ||
    url.origin !== self.location.origin
  ) {
    event.respondWith(fetch(req));
    return;
  }

  // 🎥 Media caching (videos/images/audio only)
  if (
    req.destination === 'video' ||
    req.destination === 'audio' ||
    req.destination === 'image'
  ) {
    event.respondWith(mediaCache(req));
    return;
  }

  // 📄 HTML navigation requests (safe to cache)
  if (req.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(() =>
          caches.match(req).then((r) => r || caches.match(OFFLINE_PAGE))
        )
    );
    return;
  }

  // Default: just fetch (no caching)
  event.respondWith(fetch(req));
});

// ---------- Media caching with limit ----------
async function mediaCache(req) {
  const cache = await caches.open(MEDIA_CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;

  try {
    const res = await fetch(req);
    if (res && res.ok) {
      cache.put(req, res.clone());
      limitCacheSize(MEDIA_CACHE, MEDIA_CACHE_LIMIT);
    }
    return res;
  } catch (err) {
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}

// Limit number of items in a cache
async function limitCacheSize(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    await cache.delete(keys[0]);
    return limitCacheSize(cacheName, maxItems);
  }
}

// ---------- Background Sync ----------
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-messages') {
    event.waitUntil(syncMessages());
  }
  if (event.tag === 'sync-uploads') {
    event.waitUntil(syncUploads());
  }
});

// Offline message sync
async function syncMessages() {
  const messages = await getOfflineMessages();
  for (const msg of messages) {
    try {
      await fetch(msg.url, {
        method: 'POST',
        body: JSON.stringify(msg.data),
        headers: { 'Content-Type': 'application/json' },
      });
      await removeOfflineMessage(msg.id);
    } catch (err) {
      console.error('[SW] Failed message sync:', err);
    }
  }
}

// Offline upload sync
async function syncUploads() {
  const uploads = await getPendingUploads();
  for (const up of uploads) {
    try {
      const formData = new FormData();
      formData.append('file', up.file);
      for (const key in up.metadata) {
        formData.append(key, up.metadata[key]);
      }
      await fetch(up.url, { method: 'POST', body: formData });
      await removePendingUpload(up.id);
    } catch (err) {
      console.error('[SW] Failed upload sync:', err);
    }
  }
}

// ---------- Offline Queue helpers ----------
async function getOfflineMessages() {
  return [];
}

async function removeOfflineMessage(id) {}

async function getPendingUploads() {
  return [];
}

async function removePendingUpload(id) {}
