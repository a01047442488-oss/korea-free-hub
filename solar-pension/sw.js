/* 태양광 노후든든 (v1.2) — network-first 오프라인 셸 캐시 서비스워커 · 강의 MP4는 캐시 제외 */
'use strict';

var CACHE_NAME = 'solar-pension-v1.2.0';
var CACHE_PREFIX = 'solar-pension-'; /* 자기 prefix 캐시만 삭제 — 다른 앱 캐시 보호 */
/* 강의 영상(./lectures/*.mp4)은 프리캐시 목록에 넣지 않으며, fetch 핸들러에서도 캐시하지 않습니다. */
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './app.js',
  './gate.js',
  './lectures.js',
  './lectures.css',
  './offline.html',
  './manifest.webmanifest',
  './llms.txt',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './assets/instructor_main.jpg',
  './assets/instructor_explaining.jpg',
  './assets/instructor_cheering.jpg'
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

  /* 강의 영상(MP4)과 /lectures/ 경로는 프리캐시·런타임 캐시에서 제외 (Range 스트리밍·용량 보호).
     respondWith를 호출하지 않고 브라우저 기본 네트워크 처리에 맡깁니다. */
  if (/\.mp4$/i.test(url.pathname) || url.pathname.indexOf('/lectures/') >= 0) return;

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
              if (shell) return shell;
              return caches.match('./offline.html').then(function (off) {
                return off || new Response('오프라인 상태입니다. 태양광 노후든든을 다시 열려면 온라인으로 한 번 접속해 주세요.', {
                  status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' }
                });
              });
            });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
