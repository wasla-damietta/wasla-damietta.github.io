/* وصلة — Service Worker
   بيحفظ قشرة التطبيق (الصفحات + الملفات) وبيشتغل من غير نت،
   وبيغيّر الكاش أول ما VERSION يتغيّر. */

const VERSION = 'wasla-v4';
const SHELL = VERSION + '-shell';
const RUNTIME = VERSION + '-rt';

const PRECACHE = [
  "/admin.html",
  "/admin.js",
  "/auth.html",
  "/auth.js",
  "/common.js",
  "/complete.html",
  "/complete.js",
  "/courier.html",
  "/courier.js",
  "/customer.js",
  "/fonts/cairo-arabic.woff2",
  "/fonts/cairo-latin.woff2",
  "/icons.js",
  "/icons/apple-touch-icon-180.png",
  "/icons/favicon-32.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/index.html",
  "/manifest.webmanifest",
  "/offline.html",
  "/pwa.js",
  "/register.html",
  "/register.js",
  "/shop.html",
  "/shop.js",
  "/signup.html",
  "/signup.js",
  "/style.css",
  "/vendor/leaflet/leaflet.css",
  "/vendor/leaflet/leaflet.js"
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // بنحط كل ملف لوحده عشان لو واحد فشل مايوقعش الباقي
    await Promise.all(PRECACHE.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && res.ok) await cache.put(url, res);
      } catch (_) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const APP_PAGES = new Set(['/', '/index.html']);

function offlineJson() {
  return new Response(JSON.stringify({ error: 'offline', message: 'مفيش نت — جرّب تاني أول ما الاتصال يرجع' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // بلاطات الخريطة وأي حاجة برّه الموقع: نت بس
  if (url.origin !== location.origin) return;

  // الـ API: نت بس، ولو مفيش نت نرجّع رد واضح بدل ما الصفحة تتكسر
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(req).catch(() => offlineJson()));
    return;
  }

  // التنقل بين الصفحات: الأحدث من الشبكة، ولو مفيش نت نرجع النسخة المحفوظة
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const c = await caches.open(RUNTIME);
        c.put(req, res.clone());
        return res;
      } catch (_) {
        const hit = await caches.match(req);
        if (hit) return hit;
        if (APP_PAGES.has(url.pathname)) {
          const shell = await caches.match('/index.html');
          if (shell) return shell;
        }
        const off = await caches.match('/offline.html');
        return off || new Response('مفيش نت', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  // باقي الملفات: من الكاش فورًا وبنحدّثه في الخلفية
  e.respondWith((async () => {
    const cached = await caches.match(req);
    const network = fetch(req).then(async (res) => {
      if (res && res.ok) {
        const c = await caches.open(RUNTIME);
        c.put(req, res.clone());
      }
      return res;
    }).catch(() => null);
    return cached || (await network) || new Response('', { status: 504 });
  })());
});
