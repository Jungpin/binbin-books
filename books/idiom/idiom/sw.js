// 離線快取：第一次開啟時把程式與成語典資料全部存起來，之後不需網路。
const CACHE = 'bb2-idiom-pwa-v0.2-2020_20260929-r2';
const FILES = ['./', 'index.html', 'app.css', 'bbdata.js', 'app.js', 'manifest.webmanifest',
  'data/meta.json.js', 'data/moe.json.js', 'data/supp.json.js', 'data/editor_notes.json.js', 'data/concised4.json.js',
  'legal/idiomsdict_license.txt.js', 'legal/conciseddict_license.txt.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return res;
  })));
});
