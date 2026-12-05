/* 오프라인 캐시: 한 번 접속하면 인터넷 없이도 실행됩니다. 파일을 고치면 VERSION을 올려 주세요. */
const VERSION = 'ppong-v8';
const FILES = [
  './', './index.html', './style.css', './manifest.json',
  './js/core.js', './js/shop.js', './js/story.js', './js/comic.js', './js/audio.js', './js/art.js', './js/three.min.js', './js/r3d.js', './js/game.js', './js/ui.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return res;
    }).catch(() => caches.match('./index.html')))
  );
});
