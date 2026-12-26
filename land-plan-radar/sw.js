/* 국토선점 레이더 (Land Plan Radar) v2.0 — 오프라인 셸 캐시 서비스워커
 * 앱 고유 캐시 prefix 'land-plan-radar-'만 관리합니다. 다른 앱 캐시는 건드리지 않습니다.
 */
'use strict';

var CACHE_NAME = 'land-plan-radar-v2.0';
var CACHE_PREFIX = 'land-plan-radar-';
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './auction-data.js',
  './data.js',
  './app.js',
  './manifest.webmanifest',
  './llms.txt',
  './og-image.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png'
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

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/land-plan-radar/') === -1) return;

  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        }
        return res;
      })
      .catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate') {
            return caches.match('./index.html').then(function (shell) {
              return shell || caches.match('./') || new Response('오프라인 상태입니다. 국토선점 레이더를 다시 열려면 온라인으로 한 번 접속해 주세요.', {
                status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' }
              });
            });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
