/* 다모아0원 → 앱부티크 자동 연결(리디렉트) — 서비스 워커 (오프라인 셸 캐시)
   - 문서(HTML): network-first(4초 타임아웃) → 실패 시 캐시된 셸 (업데이트는 항상 우선 반영)
   - 정적 자산(아이콘·매니페스트): 캐시 우선 + 백그라운드 갱신
   - 같은 출처의 등록 범위(scope) 밖 요청·외부 도메인(지도·공공 포털 등)은 가로채지 않는다
   - 바로숙박 0% / 미식한바퀴 PWA 서비스 워커의 깔끔한 규칙을 다모아0원에 맞춰 적용 */
const VERSION = 'damoa0won-redirect-v3'; /* 캐시 이름(CACHE_NAME) — 구 허브 캐시 정리 후 리디렉트 즉시 반영 */
const SHELL_CACHE = VERSION + '-shell';
const ASSET_CACHE = VERSION + '-assets';
const SCOPE_PATH = (function () {
  try { return new URL(self.registration.scope).pathname; } catch (_) { return '/'; }
})();
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/favicon.ico'
];
const NETWORK_TIMEOUT = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone());
      } catch (_) { /* 항목별로 담고 하나가 없어도 설치는 계속 */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== SHELL_CACHE && k !== ASSET_CACHE && k.indexOf('damoa0won-') === 0).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => { if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting(); });

function timeout(ms) { return new Promise((resolve) => setTimeout(() => resolve(null), ms)); }

async function handleDocument(request) {
  const cache = await caches.open(SHELL_CACHE);
  const fresh = fetch(request, { cache: 'no-store' }).then((res) => {
    if (res && res.ok) {
      cache.put('./index.html', res.clone()).catch(() => {});
      cache.put('./', res.clone()).catch(() => {});
    }
    return res;
  }).catch(() => null);
  const res = await Promise.race([fresh, timeout(NETWORK_TIMEOUT)]);
  if (res) return res;
  const cached = (await cache.match('./index.html')) || (await cache.match('./')) || (await cache.match(request));
  return cached || (await fresh) || Response.error();
}

async function handleAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  const net = fetch(request).then((res) => { if (res && res.ok) cache.put(request, res.clone()).catch(() => {}); return res; }).catch(() => null);
  if (cached) {
    net.catch(() => {});
    return cached;
  }
  return (await net) || (await caches.match(request, { ignoreSearch: true })) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url;
  try { url = new URL(request.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
  if (request.mode === 'navigate' || request.destination === 'document') { event.respondWith(handleDocument(request)); return; }
  event.respondWith(handleAsset(request));
});
