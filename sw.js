// Core Stream — a small service worker so the app installs and the shell loads
// instantly. Nothing private is cached: only the shell and its assets.
const CACHE = 'core-stream-v2';
const SHELL = ['/', '/index.html', '/styles.css', '/app.js', '/config.js', '/logo.png', '/logo-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Never touch API calls, media streams, or anything on another origin.
  if (url.origin !== location.origin) return;
  if (/^\/(x|v|d|l|p|e)\//.test(url.pathname)) return;

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && /\.(css|js|png|webmanifest|html)$/.test(url.pathname) || url.pathname === '/') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match('/index.html'))),
  );
});
