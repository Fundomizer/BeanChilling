// Keeps the checker working without signal once a phone has opened it.
// The page itself: fresh from the server when there is signal, the saved copy when not.
// The big files (detector, onnxruntime): saved copy first. Only THIS version's cache is read.
const CACHE = 'leaf-checker-v50';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/';
// The detector and onnxruntime's wasm are NOT downloaded here: the page saves its own download of them into this
// cache (OFFLINE_CACHE in index.html, keep the two names equal), so the first open fetches them once, not twice.
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
               './icon-180.png', ORT + 'ort.wasm.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Not handled here: uploads/API calls, and other sites (the Gist with the server's address) except onnxruntime.
  if (e.request.method !== 'GET' || url.pathname.includes('/api/') || (url.origin !== location.origin && !url.href.startsWith(ORT))) return;
  const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  e.respondWith(caches.open(CACHE).then(async c => {
    if (isPage) {
      try {
        const res = await fetch(url.href, { cache: 'no-store' });
        if (res.ok) { c.put(e.request, res.clone()); return res; }
        // An error page (e.g. the tunnel's 502 while the server is down): open the saved app instead.
        return (await c.match(e.request)) || (await c.match('./')) || res;
      } catch (err) {
        return (await c.match(e.request)) || (await c.match('./')) || Response.error();
      }
    }
    const hit = await c.match(e.request);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) c.put(e.request, res.clone());
    return res;
  }));
});
