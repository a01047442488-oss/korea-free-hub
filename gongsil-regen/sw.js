/* 공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 — network-first 오프라인 셸 캐시 서비스워커
 * v1.3: 🏛️ 정부 로드맵·RE:CORE(roadmap.js/css) · 🎬 박쌤 강의(lectures.js/data/css) · proposal.html · assets
 * v1.4: 🧾 공실 IM·담보검토(imdesk.js/css) 추가 — 기존 16탭·강의 11편·proposal.html 그대로 보존
 * v1.5: 📋 인허가·보완 자동화(permit.js/css) 추가 — 기존 17탭·강의 11편·proposal.html 그대로 보존
 * 강의 영상(./lectures/*.mp4)과 .mp4·/lectures/·/videos/ 경로는 프리캐시 목록에 넣지 않으며,
 * fetch 핸들러에서도 캐시하지 않습니다(브라우저 기본 네트워크·Range 스트리밍에 맡김).
 */
'use strict';

var CACHE_NAME = 'gongsil-regen-shell-v1.5.0';
var CACHE_PREFIX = 'gongsil-regen-shell-'; /* 자기 prefix 캐시만 삭제 — 다른 앱 캐시 보호 */
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './roadmap.css',
  './lectures.css',
  './data.js',
  './app.js',
  './roadmap.js',
  './lectures-data.js',
  './lectures.js',
  './imdesk.css',
  './imdesk.js',
  './permit.css',
  './permit.js',
  './proposal.html',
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
        var oldKeys = keys.filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME; });
        return Promise.all(oldKeys.map(function (k) { return caches.delete(k); }))
          .then(function () { return oldKeys.length > 0; });
      })
      .then(function (hadOld) {
        return self.clients.claim().then(function () {
          /* 구버전 캐시(v1.3.0 이하)로 열려 있던 화면은 한 번 새로 열어 새 셸(v1.4.0)을 바로 받게 함 */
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

  /* 강의 영상(MP4)과 /lectures/ · /videos/ 경로는 프리캐시·런타임 캐시에서 제외 (Range 스트리밍·용량 보호).
     respondWith를 호출하지 않고 브라우저 기본 네트워크 처리에 맡깁니다. */
  if (/\.mp4$/i.test(url.pathname) || url.pathname.indexOf('/lectures/') >= 0 || url.pathname.indexOf('/videos/') >= 0) return;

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
              return shell || caches.match('./') || new Response('오프라인 상태입니다. 공실 상가 재생 프로젝트를 다시 열려면 온라인으로 한 번 접속해 주세요.', {
                status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' }
              });
            });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
