/* 중개홍보 1번지 (Broker Promo 1st) v1.5 — 오프라인 셸 캐시 서비스워커
 * 앱 고유 캐시 prefix 'broker-assist-1st-'로 격리 — 다른 앱 캐시는 건드리지 않습니다.
 */
'use strict';

var CACHE_NAME = 'broker-assist-1st-v1.5';
var CACHE_PREFIX = 'broker-assist-1st-';
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './app.js',
  './manifest.webmanifest',
  './llms.txt',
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
        var oldKeys = keys.filter(function (k) {
          return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME;
        });
        return Promise.all(oldKeys.map(function (k) { return caches.delete(k); }))
          .then(function () { return oldKeys.length > 0; });
      })
      .then(function (hadOld) {
        return self.clients.claim().then(function () {
          /* 구버전 캐시(v1.4)로 열려 있던 화면은 한 번 새로 열어 새 셸(v1.5)을 바로 받게 함 */
          if (!hadOld) return;
          return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
            cs.forEach(function (c) {
              try {
                if (c.url && c.url.indexOf(self.registration.scope) === 0) {
                  var p = c.navigate(c.url);
                  if (p && p.catch) p.catch(function () {});
                }
              } catch (e) {}
            });
          });
        });
      })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/broker-assist-1st/') === -1) return;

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
              return shell || caches.match('./') || new Response('오프라인 상태입니다. 중개홍보 1번지를 다시 열려면 온라인으로 한 번 접속해 주세요.', {
                status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' }
              });
            });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
