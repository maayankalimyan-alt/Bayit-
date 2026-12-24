// שומר את קבצי האפליקציה כדי שתיפתח מהר גם בקליטה חלשה. הנתונים עצמם תמיד מגיעים מהשרת.
const CACHE = 'bayit-v11';
const SHELL = ['./', './index.html', './styles.css', './app.js', './store.js', './icons.js', './config.js', './vendor-supabase.js', './manifest.webmanifest'];
self.addEventListener('install', (e) => {
  // כל קובץ בנפרד: קובץ אחד שלא נטען לא יעצור את ההתקנה
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // קודם מהרשת (כדי לקבל עדכונים), ואם אין רשת - מהמטמון
  e.respondWith(fetch(e.request).then((r) => {
    const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))));
});

// התראות פוש (משימות באיחור)
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'הבית שלנו', {
    body: d.body || '', icon: './icons/icon-192.png', badge: './icons/icon-192.png', dir: 'rtl', lang: 'he',
    tag: 'bayit-overdue', renotify: true, data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate(target).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(target);
  }));
});
