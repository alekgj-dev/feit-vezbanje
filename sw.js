// Service worker for the online version (GitHub Pages): the app keeps working without internet.
// Vezbanje.html has everything inlined (KaTeX, fflate, subjects), so caching it is enough.
// The page: network first, so a new build shows up on the next open; the cache only when offline.
// Icons and fonts: cache first. The downloaded single file never uses this (no service workers on file://).
const CACHE = 'vezbanje-1';
const CORE = ['./Vezbanje.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vezbanje-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function page(req) {
  const c = await caches.open(CACHE);
  try {
    const r = await fetch(req, { cache: 'no-cache' });
    if (r.ok && /\/Vezbanje\.html$/.test(new URL(req.url).pathname)) c.put('./Vezbanje.html', r.clone());
    return r;
  } catch (e) {
    return (await c.match('./Vezbanje.html')) || Response.error();
  }
}

async function cacheFirst(req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') c.put(req, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate' || /\/Vezbanje\.html$/.test(url.pathname)) return e.respondWith(page(req));
    if (/\.(png|webmanifest)$/.test(url.pathname)) return e.respondWith(cacheFirst(req));
    return;
  }
  if (FONTS.test(req.url)) e.respondWith(cacheFirst(req));
});
