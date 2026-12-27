/* 중개사무소 올인원 팩 — 서비스워커 (자체 제작 · 외부 요청 0)
 * 앱 고유 캐시 prefix 'broker-office-pack-'로 격리되어 같은 오리진의 다른 앱 캐시는 건드리지 않습니다.
 *
 * 전략:
 *  - HTML(페이지 이동) · .js · .css : network-first (cache: 'no-store').
 *    네트워크 성공 시 캐시를 갱신하고 최신 응답을 반환, 실패(오프라인)일 때만 캐시 폴백.
 *    → 비밀번호(솔트·해시)를 바꿔 배포해도 인앱 브라우저에 구버전 app.js가 남지 않습니다.
 *  - 아이콘 등 정적 자산 : cache-first.
 *  - activate에서 구버전 캐시를 지우고, 구버전 캐시가 있었다면 열린 창을 1회 새로 열어
 *    새 셸(index.html · app.js?v=1.0)을 즉시 받게 합니다.
 */
'use strict';

var CACHE_NAME = 'broker-office-pack-v1.0';
var CACHE_PREFIX = 'broker-office-pack-';
var APP_CSS = './styles.css?v=1.0';
var APP_JS = './app.js?v=1.0';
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
        var oldKeys = keys.filter(function (k) {
          return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME;
        });
        return Promise.all(oldKeys.map(function (k) { return caches.delete(k); }))
          .then(function () { return oldKeys.length > 0; });
      })
      .then(function (hadOld) {
        return self.clients.claim().then(function () {
          // 구버전 캐시가 있던 기기만 1회 새로 열어 새 셸(새 app.js · 새 해시)을 즉시 반영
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

  // ---- HTML · JS · CSS : network-first ----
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

  // ---- 아이콘·이미지 등 정적 자산 : cache-first ----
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
