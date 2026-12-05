// Basil Garden service worker. vite.config.js fills in VERSION and PRECACHE at build time.
const VERSION = __VERSION__;
const PRECACHE = __PRECACHE__;
const SHELL = `bg-shell-${VERSION}`;
const RUNTIME = 'bg-runtime';
const FONTS = 'bg-fonts';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if ((key.startsWith('bg-shell-') && key !== SHELL) || key === RUNTIME) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return; // audio streams use ranges: leave them to the network
  const url = new URL(req.url);

  // Fonts: cache first, they never change.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(cacheFirst(req, FONTS));
    return;
  }
  // Anything else off-site (Firebase, Firestore, auth) goes straight to the network.
  if (url.origin !== self.location.origin) return;

  // Pages: network first so a new release shows up, the cached shell when offline.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(SHELL)).put('./', res.clone());
        return res;
      } catch {
        return (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }
  // Built files have hashed names, so a cached copy is always right.
  e.respondWith(cacheFirst(req, RUNTIME));
});

async function cacheFirst(req, name) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') (await caches.open(name)).put(req, res.clone());
  return res;
}
