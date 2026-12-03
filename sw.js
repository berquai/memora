/*
 * TakeCar-e service worker — uygulamanın internet yokken de açılabilmesi için.
 * Kendi dosyalarımız: önce ağ, olmazsa önbellek (güncellemeler hemen gelsin).
 * Firebase SDK (sürümlü gstatic adresleri): önce önbellek.
 * Firestore / Google giriş istekleri hiç ele alınmaz; onların çevrimdışı kuyruğu Firebase'in kendisindedir.
 */
const CACHE = 'takecare-v2';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'assets/styles.css', 'assets/config.js', 'assets/app.js', 'assets/sync.js', 'assets/icon.svg'];
const FB = 'https://www.gstatic.com/firebasejs/11.0.2/';
const FB_FILES = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => FB + f);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
    await Promise.all(FB_FILES.map(u => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
        return res;
      } catch {
        const c = await caches.open(CACHE);
        return (await c.match(req, { ignoreSearch: true })) ||
          (req.mode === 'navigate' ? await c.match('index.html') : undefined) ||
          Response.error();
      }
    })());
    return;
  }

  if (url.href.startsWith('https://www.gstatic.com/firebasejs/')) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    })());
  }
});
