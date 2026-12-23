/* 경주 보문채펜션 · 3D 디지털 명함 — 오프라인 셸 캐시 서비스워커 (자체 제작 · 외부 의존 0) */
'use strict';

var CACHE_PREFIX = 'bomunchae-card-';
var CACHE_NAME = 'bomunchae-card-v1.1.0';
var SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/diorama.webp',
  './assets/hero.webp',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/icon.svg'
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
        /* 반드시 이 앱 prefix(bomunchae-card-)로 시작하는 캐시만 삭제 — app-boutique 등 형제 앱 캐시 보호 */
        return Promise.all(keys.filter(function (k) {
          return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME;
        }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function isHtmlRequest(req, url) {
  if (req.mode === 'navigate') return true;
  var path = url.pathname;
  return path.charAt(path.length - 1) === '/' || /\.html?$/i.test(path);
}

function cachePut(req, res) {
  if (res && res.ok && res.type === 'basic') {
    var copy = res.clone();
    caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); }).catch(function () {});
  }
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  /* 이 앱 폴더 밖(../shared/*.js 등)은 가로채지 않아 공용 모듈이 항상 최신으로 유지됩니다. */
  if (self.registration && self.registration.scope && url.href.indexOf(self.registration.scope) !== 0) return;

  /* HTML(문서 내비게이션)은 network-first → 실패 시 캐시 셸로 오프라인 폴백 */
  if (isHtmlRequest(req, url)) {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          cachePut(req, res);
          return res;
        })
        .catch(function () {
          return caches.match(req, { ignoreSearch: true }).then(function (hit) {
            return hit || caches.match('./index.html') || caches.match('./') || new Response(
              '오프라인 상태입니다. 경주 보문채펜션 3D 디지털 명함을 다시 열려면 온라인으로 한 번 접속해 주세요.',
              { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
            );
          });
        })
    );
    return;
  }

  /* 이미지·아이콘·매니페스트 등 정적 자산은 캐시 우선 + 백그라운드 갱신 */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        cachePut(req, res);
        return res;
      }).catch(function () { return null; });
      if (hit) return hit;
      return net.then(function (res) {
        return res || new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});
