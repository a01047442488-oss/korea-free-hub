/* 내 계정 수첩 · 비공개 PWA — 오프라인 셸 서비스워커
 * - 앱 고유 캐시 prefix 'acct-vault-priv-' 로 격리 (다른 앱 캐시는 건드리지 않음)
 * - 외부 도메인 요청은 가로채지 않음 (외부 전송 0건)
 * - HTML · JS · CSS : network-first (cache: 'no-store') → 오프라인일 때만 캐시 폴백
 * - 아이콘 등 정적 자산 : cache-first
 */
'use strict';

var CACHE_NAME = 'acct-vault-priv-v1.0.0';
var CACHE_PREFIX = 'acct-vault-priv-';
var APP_CSS = './styles.css?v=1.0.0';
var APP_JS = './app.js?v=1.0.0';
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
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_FILES.map(function (u) {
        return new Request(u, { cache: 'no-store' });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      var oldKeys = keys.filter(function (k) {
        return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME;
      });
      return Promise.all(oldKeys.map(function (k) { return caches.delete(k); })).then(function () { return oldKeys.length > 0; });
    }).then(function (hadOld) {
      return self.clients.claim().then(function () {
        if (!hadOld) return;
        return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
          cs.forEach(function (c) { try { c.navigate(c.url); } catch (e) { } });
        });
      });
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function isShellRequest(url) {
  var p = url.pathname;
  return /\.(?:html)$/.test(p) || /\/$/.test(p) || /\.(?:js|css)$/.test(p) || p.indexOf('/manifest.webmanifest') >= 0;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; /* 외부 전송 없음 — 외부 요청은 그대로 통과(가로채지 않음) */
  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return; /* 앱 범위 밖은 건드리지 않음 */

  if (req.mode === 'navigate' || isShellRequest(url)) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy).catch(function () { }); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 504, statusText: 'offline' });
        });
      })
    );
    return;
  }

  /* 정적 자산: cache-first */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy).catch(function () { }); });
        }
        return res;
      });
    })
  );
});
