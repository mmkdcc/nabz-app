/* Service worker: آفلاین برای پوسته سایت؛ داده آب‌وهوا همیشه تازه از شبکه */
const CACHE = 'weather-shell-v33';
/* مدل معنایی (۲۹۳KB) عمداً در precache نیست؛ فقط وقتی چت باز شود دانلود و همان‌جا کش می‌شود */
const SHELL = ['./', 'index.html', 'weather.html', 'city.html', 'widget.html', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'assets/style.css?v=33', 'assets/engine.js?v=33', 'assets/ui.js?v=33', 'assets/settings.js?v=33',
  'assets/assistant.js?v=33', 'assets/panel.js?v=33', 'assets/search.js?v=33', 'assets/semantic.js?v=33'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // API آب‌وهوا: فقط شبکه (داده تازه)؛ کش داده در خود صفحه با localStorage است
  if (url.hostname.endsWith('open-meteo.com')) return;
  // صفحات: شبکه اول، آفلاین از کش
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
    );
    return;
  }
  // دارایی نسخه‌دار (?v=): کش اول — نسخه عوض شود URL عوض می‌شود، پس هرگز کهنه نمی‌ماند
  if (/\.(css|js)$/.test(url.pathname) && url.searchParams.has('v')) {
    e.respondWith(
      caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
        if (resp.ok) { const copy = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return resp;
      }))
    );
    return;
  }
  // CSS/JS بدون نسخه: شبکه اول تا نسخه قدیمی با HTML جدید قاطی نشود؛ آفلاین از کش
  if (/\.(css|js)$/.test(url.pathname)) {
    e.respondWith(
      fetch(e.request)
        .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  // بقیه (فونت، آیکون): کش اول
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      if (resp.ok) { const copy = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return resp;
    }))
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return clients.openWindow('./weather.html');
  }));
});
