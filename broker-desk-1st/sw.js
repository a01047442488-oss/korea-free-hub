/* 중개데스크 1번지 (Broker Desk 1st) v1.4 — 오프라인 셸 캐시 서비스워커
 * 앱 고유 캐시 prefix 'broker-desk-1st-'로 격리 — 다른 앱 캐시는 건드리지 않습니다.
 * v1.2: 수선·유지보수 접수 & 견적 요청서(문자/메일 초안·완료 체크리스트) 추가
 * v1.3: ⚡ 승인형 액션 데스크(승인형 워크플로우 허브·메모 추출·하루 자동 배치·TOP 3 비교 보드) 추가
 * v1.4: 💬 카톡·당근 AI 영업실(대화형 매물·대안 매칭·카톡 상담 응답기·당근 스튜디오·리드 CRM·MCP 매물카드·TOP 3 비교 보드) 추가
 */
'use strict';

var CACHE_NAME = 'broker-desk-1st-v1.4';
var CACHE_PREFIX = 'broker-desk-1st-';
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './app.js',
  './actiondesk.js',
  './salesdesk.js',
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
        var oldKeys = keys.filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME; });
        return Promise.all(oldKeys.map(function (k) { return caches.delete(k); }))
          .then(function () { return oldKeys.length > 0; });
      })
      .then(function (hadOld) {
        return self.clients.claim().then(function () {
          /* 구버전 캐시(v1.3)로 열려 있던 화면은 한 번 새로 열어 새 셸(v1.4)을 바로 받게 함 */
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
  if (url.pathname.indexOf('/broker-desk-1st/') === -1) return;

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
              return shell || caches.match('./') || new Response('오프라인 상태입니다. 중개데스크 1번지를 다시 열려면 온라인으로 한 번 접속해 주세요.', {
                status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' }
              });
            });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
