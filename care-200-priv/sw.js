/* 200세 주치의 · 나의 장수 기록실 — 오프라인 셸 서비스워커
 * 앱 고유 캐시 prefix 'care-200-priv-'로 격리되어 다른 앱의 캐시는 건드리지 않습니다.
 * 외부 네트워크 요청은 하지 않으며, 같은 범위(scope) 안의 파일만 캐시합니다.
 *
 * 전략 (v4):
 *  - HTML(페이지 이동) · .js · .css : network-first (cache: 'no-store').
 *    네트워크가 성공하면 캐시를 갱신하고 최신 응답을 반환, 실패(오프라인)일 때만 캐시로 폴백.
 *    → 인앱 브라우저 등에서 예전 app.js(옛 비밀번호 해시)가 재사용되는 문제를 막습니다.
 *  - 아이콘 등 정적 자산 : cache-first.
 */
'use strict';

var CACHE_NAME = 'care-200-priv-v4';
var CACHE_PREFIX = 'care-200-priv-';
var APP_CSS = './app.css?v=1.4';
var APP_JS = './app.js?v=1.4';
var SHELL_FILES = [
  './',
  './index.html',
  APP_CSS,
  APP_JS,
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
      .then(function (cache) {
        return cache.addAll(SHELL_FILES.map(function (u) {
          return new Request(u, { cache: 'no-store' });
        }));
      })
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

function isFreshAsset(req, url) {
  if (req.mode === 'navigate') return true;
  var p = url.pathname;
  if (p === new URL(self.registration.scope).pathname) return true;
  return /\.(?:html|js|css)$/i.test(p);
}

function cachePut(key, res) {
  try {
    var copy = res.clone();
    caches.open(CACHE_NAME).then(function (c) { return c.put(key, copy); }).catch(function () {});
  } catch (e) {}
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;

  var isPage = req.mode === 'navigate';

  // ---- HTML · JS · CSS: network-first ----
  if (isFreshAsset(req, url)) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          cachePut(req, res);
          if (isPage) cachePut('./index.html', res);
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: false }).then(function (cached) {
          if (cached) return cached;
          if (isPage) return caches.match('./index.html');
          if (/\.css$/i.test(url.pathname)) return caches.match(APP_CSS);
          if (/\.js$/i.test(url.pathname)) return caches.match(APP_JS);
          return caches.match(req, { ignoreSearch: true }).then(function (c2) {
            return c2 || Response.error();
          });
        });
      })
    );
    return;
  }

  // ---- 아이콘 등 정적 자산: cache-first ----
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') cachePut(req, res);
        return res;
      }).catch(function () { return Response.error(); });
    })
  );
});
