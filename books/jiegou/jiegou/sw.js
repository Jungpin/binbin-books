// 離線快取：第一次開啟時存下程式與全部資料（約 2.5 MB），之後不需網路。
const CACHE = 'bb-jiegou-pwa-v0.1.4-r2';
const CORE = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest',
  'data/meta.js', 'data/chars.js', 'data/dict.js', 'data/parts.js', 'data/parts.png', 'data/editor.js', 'data/auto.js',
  'legal/conciseddict_license.txt', 'legal/cns11643_license.txt',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return res;
  })));
});
