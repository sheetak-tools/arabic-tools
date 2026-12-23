/* يخلي الأدوات تفتح من غير إنترنت بعد أول فتح، وفي نفس الوقت أي تحديث بيوصل فوراً.
   - صفحات الأدوات: بنجيبها من النت الأول (عشان التحديثات تبان على طول)، ولو مفيش نت بنقراها من الكاش.
   - الملفات الثابتة (أيقونات/مانيفست): من الكاش الأول.
   - لو النت قطع والصفحة مش في الكاش: بنرجّع الصفحة الرئيسية. */
const CACHE = 'arabic-tools-v3';
const SHELL = [
  './',
  './index.html',
  './1-invoices-inventory.html',
  './shop.html',
  './crm.html',
  './qr.html',
  './pm.html',
  './expenses.html',
  './presentations.html',
  './image-editor.html',
  './cv-builder.html',
  './quiz.html',
  './manifest.webmanifest',
  './manifest-invoices.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

const OFFLINE = () => new Response('أوفلاين', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // كل ملف لوحده، عشان ملف ناقص ما يفشّلش التثبيت كله
    await Promise.all(SHELL.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isPage = req.mode === 'navigate'
    || (req.headers.get('accept') || '').includes('text/html')
    || url.pathname.endsWith('.html');
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isPage) {
      try {
        const res = await fetch(req, {cache: 'no-cache'});
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch (err) {
        const hit = await cache.match(req, {ignoreSearch: true});
        if (hit) return hit;
        const fallback = await cache.match('./index.html');
        return fallback || OFFLINE();
      }
    }
    const hit = await cache.match(req, {ignoreSearch: true});
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      return OFFLINE();
    }
  })());
});
