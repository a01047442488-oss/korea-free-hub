/* 알짜 공장 레이더 v1.0 — 비공개 개인 전용 PWA Service Worker (network-first) */
const CACHE = 'factory-radar-p8x3-v1.0.0';
const CORE = [
  './', './index.html', './app.css', './app.js', './data.p8.js', './manifest.webmanifest',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('factory-radar-p8x3-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* 외부 요청은 건드리지 않음(트래커 없음) */

  /* 비디오·포스터 등 대용량 파일은 캐시 우선(오프라인 재생), 그 외는 network-first */
  const isMedia = /\.(mp4|jpg|png|svg)$/i.test(url.pathname);
  if (isMedia) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req)))
    );
    return;
  }

  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
