/* 알뜰체크 v2.2 · 오늘의 AI 편의점 매대 · 최저가 비교 & 가격 변동 알림 — 오프라인 셸 캐시 서비스워커 (자체 제작 · 외부 의존 0) */
'use strict';

var CACHE_NAME = 'pricewatch-shell-v2.2.1'; /* v2.2.1: 문구 정리 + 모바일 플로팅 버튼 도크 여백 보정 */
var CACHE_PREFIX = 'pricewatch-shell-'; /* 자기 prefix 캐시만 삭제 — 다른 앱 캐시 보호 */
var SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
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
  /* 이 앱 폴더 밖(예: ../shared/pwa-install.js)은 가로채지 않아 공용 모듈이 항상 최신으로 유지됩니다. */
  if (self.registration && self.registration.scope && url.href.indexOf(self.registration.scope) !== 0) return;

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
              return shell || caches.match('./') || new Response('오프라인 상태입니다. 알뜰체크 v2.2 · 오늘의 AI 편의점 매대 · 최저가 비교 & 가격 변동 알림을(를) 다시 열려면 온라인으로 한 번 접속해 주세요.', {
                status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' }
              });
            });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
