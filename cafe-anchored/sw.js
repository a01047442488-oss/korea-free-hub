/* 닻을 내린 카페 (Cafe Anchored) — 오프라인 셸 캐시 서비스워커
   - HTML: network-first (4초 타임아웃 → 캐시 폴백)
   - 자산: cache-first + 백그라운드 갱신
   - 자기 prefix(cafe-anchored-) 캐시만 정리 — 다른 앱 캐시 보호 */
'use strict';

var CACHE_NAME = 'cafe-anchored-v1.0.0';
var CACHE_PREFIX = 'cafe-anchored-';
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/favicon-64.png',
  './assets/emblem.png',
  './assets/hero_wide.jpg',
  './assets/hero_poster.jpg',
  './assets/ep01_poster.jpg',
  './assets/char_haewon.jpg',
  './assets/char_siyu.jpg',
  './assets/char_seoyeon.jpg',
  './assets/char_taesan.jpg',
  './assets/loc_byeolchae.jpg',
  './assets/scene_envelope.jpg',
  './assets/scene_letter.jpg'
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

function isNavigate(req) {
  return req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/cafe-anchored/') === -1) return; /* shared/* 등은 기본 네트워크 처리 */

  if (isNavigate(req)) {
    event.respondWith(
      new Promise(function (resolve) {
        var done = false;
        var timer = setTimeout(function () {
          if (done) return; done = true;
          caches.match('./index.html').then(function (c) { resolve(c || fetch(req)); });
        }, 4000);
        fetch(req).then(function (res) {
          if (done) return; done = true; clearTimeout(timer);
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (c) { c.put('./index.html', copy); });
          }
          resolve(res);
        }).catch(function () {
          if (done) return; done = true; clearTimeout(timer);
          caches.match('./index.html').then(function (c) { resolve(c || Response.error()); });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
