/*
 * Memora service worker — uygulamanın internet yokken de açılabilmesi için.
 * Kendi dosyalarımız: önce ağ, olmazsa önbellek (güncellemeler hemen gelsin).
 * Google (giriş ve Drive) isteklerine hiç dokunulmaz; çevrimdışıyken eşitleme bekler,
 * bağlantı gelince sync.js kendisi gönderir.
 */
const CACHE = 'memora-v10';
const SHELL = ['./', 'index.html', 'gizlilik.html', 'manifest.webmanifest', 'assets/styles.css', 'assets/config.js', 'assets/i18n.js', 'assets/guide.js', 'assets/app.js', 'assets/sync.js', 'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png', 'assets/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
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
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    try {
      // no-cache: tarayıcının HTTP önbelleği yerine sunucuya sorar (GitHub Pages 10 dk önbellekletiyor)
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
      return res;
    } catch {
      const c = await caches.open(CACHE);
      return (await c.match(req, { ignoreSearch: true })) ||
        (req.mode === 'navigate' ? await c.match('index.html') : undefined) ||
        Response.error();
    }
  })());
});
