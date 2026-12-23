/* يخلي الأدوات تفتح من غير إنترنت بعد أول فتح.
   - صفحات الأدوات: من الكاش فوراً، وتحديث في الخلفية لما النت يرجع.
   - أي طلب تاني من نفس الموقع: من الكاش الأول.
   - لو النت قطع والصفحة مش في الكاش: بنرجّع الصفحة الرئيسية. */
const CACHE = 'arabic-tools-v2';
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
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, {ignoreSearch: true});
    if (hit) {
      // حدّث في الخلفية بهدوء
      fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); }).catch(() => {});
      return hit;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate') {
        const fallback = await cache.match('./index.html');
        if (fallback) return fallback;
      }
      return new Response('أوفلاين', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
    }
  })());
});
