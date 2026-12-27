/* 200세 주치의 · 나의 장수 기록실 — 오프라인 셸 서비스워커
 * 앱 고유 캐시 prefix 'care-200-priv-'로 격리되어 다른 앱의 캐시는 건드리지 않습니다.
 * 외부 네트워크 요청은 하지 않으며, 같은 범위(scope) 안의 파일만 캐시합니다.
 */
'use strict';

var CACHE_NAME = 'care-200-priv-v3';
var CACHE_PREFIX = 'care-200-priv-';
var SHELL_FILES = [
  './',
  './index.html',
  './app.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(SHELL_FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) {
          return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME;
        }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(new URL(self.registration.scope).pathname) !== 0) return;

  var isPage = req.mode === 'navigate';
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      if (cached) {
        // 페이지는 백그라운드에서 최신 셸을 갱신해 다음 열림에 반영
        if (isPage) {
          event.waitUntil(
            fetch(req).then(function (res) {
              if (res && res.ok) return caches.open(CACHE_NAME).then(function (c) { return c.put('./index.html', res.clone()); });
            }).catch(function () {})
          );
        }
        return cached;
      }
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        if (isPage) return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
