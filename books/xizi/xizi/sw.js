// 離線快取：第一次開啟時先存程式與辭典資料，筆順資料（64 個分檔）在背景陸續存起來，之後不需網路。
const CACHE = 'bb3-xizi-pwa-v0.2-r2';
const CORE = ['./', 'index.html', 'app.css', 'bbdata.js', 'app.js', 'manifest.webmanifest',
  'data/meta.json.js', 'data/chars.json.js', 'data/dict.json.js', 'legal/conciseddict_license.txt.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png'];
const STROKES = [
  'data/strokes/00.json.js',
  'data/strokes/01.json.js',
  'data/strokes/02.json.js',
  'data/strokes/03.json.js',
  'data/strokes/04.json.js',
  'data/strokes/05.json.js',
  'data/strokes/06.json.js',
  'data/strokes/07.json.js',
  'data/strokes/08.json.js',
  'data/strokes/09.json.js',
  'data/strokes/10.json.js',
  'data/strokes/11.json.js',
  'data/strokes/12.json.js',
  'data/strokes/13.json.js',
  'data/strokes/14.json.js',
  'data/strokes/15.json.js',
  'data/strokes/16.json.js',
  'data/strokes/17.json.js',
  'data/strokes/18.json.js',
  'data/strokes/19.json.js',
  'data/strokes/20.json.js',
  'data/strokes/21.json.js',
  'data/strokes/22.json.js',
  'data/strokes/23.json.js',
  'data/strokes/24.json.js',
  'data/strokes/25.json.js',
  'data/strokes/26.json.js',
  'data/strokes/27.json.js',
  'data/strokes/28.json.js',
  'data/strokes/29.json.js',
  'data/strokes/30.json.js',
  'data/strokes/31.json.js',
  'data/strokes/32.json.js',
  'data/strokes/33.json.js',
  'data/strokes/34.json.js',
  'data/strokes/35.json.js',
  'data/strokes/36.json.js',
  'data/strokes/37.json.js',
  'data/strokes/38.json.js',
  'data/strokes/39.json.js',
  'data/strokes/40.json.js',
  'data/strokes/41.json.js',
  'data/strokes/42.json.js',
  'data/strokes/43.json.js',
  'data/strokes/44.json.js',
  'data/strokes/45.json.js',
  'data/strokes/46.json.js',
  'data/strokes/47.json.js',
  'data/strokes/48.json.js',
  'data/strokes/49.json.js',
  'data/strokes/50.json.js',
  'data/strokes/51.json.js',
  'data/strokes/52.json.js',
  'data/strokes/53.json.js',
  'data/strokes/54.json.js',
  'data/strokes/55.json.js',
  'data/strokes/56.json.js',
  'data/strokes/57.json.js',
  'data/strokes/58.json.js',
  'data/strokes/59.json.js',
  'data/strokes/60.json.js',
  'data/strokes/61.json.js',
  'data/strokes/62.json.js',
  'data/strokes/63.json.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())
  .then(() => caches.open(CACHE)).then(async c => { for (const f of STROKES) if (!(await c.match(f))) { try { await c.add(f); } catch (x) {} } })));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return res;
  })));
});
