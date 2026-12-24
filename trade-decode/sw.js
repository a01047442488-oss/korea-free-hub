/* 상권해독 (TradeDecode) v2.0 — 오프라인 셸 서비스워커
 * CACHE_NAME: tradedecode-shell-v2.0.0 (network-first · 구 캐시 전부 삭제 · 오프라인 재로드 지원) */
'use strict';
var CACHE_NAME = 'tradedecode-shell-v2.0.0';
var CACHE_PREFIX = 'tradedecode-shell-'; /* 자기 prefix 캐시만 삭제 — 다른 앱 캐시 보호 */
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './app.js',
  './manifest.webmanifest',
  './offline.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        return Promise.all(SHELL_FILES.map(function (u) {
          return fetch(new Request(u, { cache: 'reload' })).then(function (res) {
            if (res && res.ok) return cache.put(u, res);
          }).catch(function () { return cache.add(u).catch(function () {}); });
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate') {
            return caches.match('./index.html').then(function (idx) { return idx || caches.match('./offline.html'); });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
