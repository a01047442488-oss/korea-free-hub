/*!
 * korea-free-hub 공용 PWA 설치 버튼 · 설치 안내 모듈 (자체 제작 · 외부 의존 0)
 * ---------------------------------------------------------------------------
 * 사용법 — 각 앱 index.html 의 </head> 앞에 한 줄:
 *   <script src="../shared/pwa-install.js" defer data-app="앱 이름"></script>
 *   <script src="../shared/pwa-install.js" defer data-app="앱 이름" data-sw="sw.js"></script>
 *
 * 설정(data-*):
 *   data-app       앱 표시 이름 (모달 제목·앱 이름에 사용)
 *   data-sw        서비스워커 경로. 아직 SW 등록이 없는 페이지에만 넘깁니다.
 *   data-lang      "en"이면 안내 문구를 영어로 표시(기본 ko)
 *   data-no-fab    "1"이면 기본 알약 버튼을 만들지 않음(페이지 자체 버튼에서 PWAInstall.open() 호출)
 *   data-adopt     "1"이면 페이지에 이미 있는 「앱 설치」 버튼(#{btnInstall, installBtn, installBtnTop,
 *                  installBtnHero, pwaInstallBtn, installOpen, btnInstall2, topInstall, heroInstall,
 *                  [data-install], .btn-install, .install-btn, .header-install})을 자동으로 찾아
 *                  공용 환경별 안내 모달에 연결하고, hidden·display:none으로 가려진 버튼은 상시 노출로 되돌립니다.
 *                  (버튼을 찾으면 기본 알약 버튼은 만들지 않음 — data-keep-fab="1"이면 둘 다 유지, 버튼이 없으면 알약 버튼 생성)
 *   data-keep-fab  "1"이면 data-adopt로 버튼을 찾아도 기본 알약 버튼을 함께 유지
 *   data-pos       "bl"이면 왼쪽 아래, 기본은 오른쪽 아래(br)
 *
 * 동작:
 *   1) 오른쪽 아래 「📲 앱 설치」 알약 버튼(FAB). 하단 고정 바가 있으면 그 위로 자동 회피.
 *   2) 클릭 → 설치 안내 모달(Android·Chrome / iPhone·Safari / PC·Chrome·Edge / 인앱 브라우저).
 *   3) beforeinstallprompt 를 받아 두면 모달의 「지금 설치하기」로 즉시 설치 프롬프트 호출.
 *   4) 인앱 브라우저(카카오톡·네이버·인스타그램·페이스북·라인·다음·밴드·에브리타임·피클·Android WebView)면 상단 강조 배너.
 *   5) 이미 설치(standalone) 상태면 FAB·배너 숨김.
 *   6) window.PWAInstall = { open, close, isStandalone, isInApp, promptAvailable }
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  if (window.__kfhPwaInstallLoaded) return;
  window.__kfhPwaInstallLoaded = true;

  /* ---------- 스크립트 설정 읽기 ---------- */
  var script = document.currentScript;
  if (!script) {
    var found = document.querySelectorAll('script[src*="pwa-install.js"]');
    script = found[found.length - 1];
  }
  var DS = (script && script.dataset) || {};
  var APP_NAME = DS.app || '';
  var SW_URL = DS.sw || '';
  var LANG = (DS.lang || 'ko').toLowerCase() === 'en' ? 'en' : 'ko';
  var NO_FAB = DS.noFab === '1' || DS.noFab === 'true';
  var ADOPT = DS.adopt === '1' || DS.adopt === 'true';
  var KEEP_FAB = DS.keepFab === '1' || DS.keepFab === 'true';
  var POS = DS.pos === 'bl' ? 'bl' : 'br';

  /* ---------- 기존 앱 설치 버튼 자동 인계(data-adopt) ---------- */
  var ADOPT_SELECTOR = [
    '#btnInstall', '#installBtn', '#installBtnTop', '#installBtnHero', '#pwaInstallBtn',
    '#installOpen', '#btnInstall2', '#topInstall', '#heroInstall', '#btnInstallTop',
    '[data-install]', '.btn-install', '.install-btn', '.header-install'
  ].join(',');
  var ADOPT_EXCLUDE = /(close|now|prompt|tab|panel|status|note|wrap|icon|ico|badge|modal|overlay|backdrop|guide)/i;
  var adoptTargets = [];

  function isInsideDialog(el) {
    try {
      return !!(el.closest && el.closest('[role="dialog"],dialog,.modal,.modal-backdrop,.modal-overlay,.overlay,.drawer'));
    } catch (e) { return false; }
  }

  function adoptButton(el) {
    if (!el || el.__kfhpiAdopted) return;
    if (el.id && /^kfhpi-/.test(el.id)) return;
    var key = (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '');
    if (el.id && ADOPT_EXCLUDE.test(el.id)) return;
    if (!el.id && ADOPT_EXCLUDE.test(key)) return;
    if (isInsideDialog(el)) return;
    el.__kfhpiAdopted = true;
    el.setAttribute('data-kfhpi-adopted', '1');
    var orig = el.style.display === 'none' ? '' : (el.style.display || '');
    el.dataset.kfhpiOrigDisplay = orig;
    el.removeAttribute('hidden');
    el.style.display = orig;
    el.setAttribute('aria-haspopup', 'dialog');
    el.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openModal();
    }, true);
    adoptTargets.push(el);
    try {
      if (window.MutationObserver) {
        var mo = new MutationObserver(function () {
          if (!isStandalone() && (el.hidden || el.style.display === 'none')) {
            el.hidden = false;
            el.style.display = el.dataset.kfhpiOrigDisplay || '';
          }
        });
        mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'style'] });
      }
    } catch (e) { /* ignore */ }
  }

  function runAdopt() {
    if (!ADOPT || !document.querySelectorAll) return;
    var list = document.querySelectorAll(ADOPT_SELECTOR);
    for (var i = 0; i < list.length; i++) adoptButton(list[i]);
  }

  /* ---------- 문구 ---------- */
  var T = LANG === 'en' ? {
    fab: '📲 Install app',
    eyebrow: 'PWA INSTALL · FREE WEB APP',
    titlePrefix: '📲 Install ',
    titleSuffix: ' as an app',
    titleGeneric: '📲 Install as an app',
    lead: 'Add it to your home screen and open it like an app — even offline.',
    standalone: 'This app is already running as an installed app window.',
    canPrompt: 'This browser can open the install window right now. Tap [Install now].',
    noPrompt: 'This browser cannot open the install window directly. Follow the steps below.',
    installNow: 'Install now',
    close: 'Close',
    how: 'How to install',
    steps: [
      '<b>Android · Chrome</b> — top-right <b>⋮</b> → <b>Install app</b> or <b>Add to Home screen</b>',
      '<b>iPhone · Safari</b> — bottom <b>Share (□↑)</b> → <b>Add to Home Screen</b>',
      '<b>PC · Chrome / Edge</b> — <b>install icon</b> at the right of the address bar → <b>Install</b>',
      '<b>In-app browser (KakaoTalk · Naver · Instagram · Facebook · Line · Daum)</b> — top-right <b>⋮ → Open in Chrome</b>, then tap [Install app] again'
    ],
    inappTitle: 'You are in an in-app browser.',
    inappBody: 'Tap ⋮ (top right) → “Open in Chrome”, then tap [Install app] again.',
    banner: '📲 You are in an in-app browser — top-right <b>⋮ → Open in Chrome</b>, then tap [Install app].',
    hint: 'Menu names may differ slightly by device and browser version.',
    foot: 'Installing is free — no account, no fees. A 100% free web app.',
    bannerClose: 'Close notice',
    modalClose: 'Close install guide',
    installed: 'Installed! Open it from your home screen.'
  } : {
    fab: '📲 앱 설치',
    eyebrow: 'PWA INSTALL · 무료 웹앱',
    titlePrefix: '📲 ',
    titleSuffix: ' 앱으로 설치하기',
    titleGeneric: '📲 웹앱으로 설치하기',
    lead: '홈 화면에 추가하면 인터넷이 없어도 앱처럼 바로 열려요.',
    standalone: '지금 이미 앱처럼(독립 창) 실행 중이에요. 설치가 완료되어 있어요. 🎉',
    canPrompt: '이 브라우저는 설치 창을 바로 띄울 수 있어요. 아래 [지금 설치하기]를 눌러 주세요.',
    noPrompt: '설치 창을 바로 띄울 수 없는 브라우저예요. 아래 순서대로 홈 화면에 추가해 주세요.',
    installNow: '지금 설치하기',
    close: '닫기',
    how: '설치 방법',
    steps: [
      '<b>Android · Chrome</b> — 오른쪽 위 <b>⋮</b> → <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>',
      '<b>iPhone · Safari</b> — 하단 <b>공유 버튼(□↑)</b> → <b>홈 화면에 추가</b>',
      '<b>PC · Chrome / Edge</b> — 주소창 오른쪽 <b>설치 아이콘</b> → <b>설치</b>',
      '<b>인앱 브라우저(카카오톡 · 네이버 · 인스타그램 · 페이스북 · 라인 · 다음)</b> — 오른쪽 위 <b>⋮ → Chrome으로 열기</b> 후 다시 [앱 설치]'
    ],
    inappTitle: '지금 인앱 브라우저에서 열려 있어요.',
    inappBody: "오른쪽 위 ⋮ → 'Chrome으로 열기'를 누른 뒤 다시 [앱 설치]를 눌러 주세요.",
    banner: '📲 인앱 브라우저예요 — 오른쪽 위 <b>⋮ → Chrome으로 열기</b> 뒤 [앱 설치]를 눌러 주세요.',
    hint: '기기·브라우저 버전에 따라 메뉴 이름이 조금 다를 수 있어요.',
    foot: '설치해도 추가 요금·계정 가입이 없어요. 100% 무료 웹앱입니다.',
    bannerClose: '인앱 브라우저 안내 닫기',
    modalClose: '설치 안내 닫기',
    installed: '설치 완료! 홈 화면에서 열어 보세요.'
  };

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }

  /* ---------- 환경 감지 ---------- */
  function isStandalone() {
    try {
      if (window.navigator.standalone === true) return true;
      if (window.matchMedia) {
        if (window.matchMedia('(display-mode: standalone)').matches) return true;
        if (window.matchMedia('(display-mode: fullscreen)').matches) return true;
      }
      if (document.referrer && document.referrer.indexOf('android-app://') === 0) return true;
    } catch (e) { /* ignore */ }
    return false;
  }

  function isInApp() {
    var ua = navigator.userAgent || '';
    // 카카오톡 · 네이버 인앱(NAVER) · 인스타그램 · 페이스북 · 라인 · 다음 · 밴드 · 에브리타임 · 피클 · Android WebView(일반)
    return /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|FB_IAB|Line\/\d|DaumApps|;\s*wv\)|Pickle|EveryTimeApp|BAND\//i.test(ua);
  }

  /* ---------- beforeinstallprompt 보관 ---------- */
  var deferredPrompt = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    try { e.preventDefault(); } catch (err) {}
    deferredPrompt = e;
    refreshModal();
    refreshBanner();
  }, { passive: false });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    if (fab) fab.hidden = true;
    if (banner) banner.hidden = true;
    hideAdopted(true);
    hideModal();
  });

  /* ---------- 스타일 주입 (한 번만) ---------- */
  var FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,-apple-system,"Segoe UI",sans-serif';

  function injectCSS() {
    if (document.getElementById('kfhpi-style')) return;
    var css = [
      /* 알약 FAB */
      '#kfhpi-fab{position:fixed;right:14px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:2147482000;display:inline-flex;align-items:center;justify-content:center;gap:6px;margin:0;padding:12px 18px;border:1.5px solid #f7cd72;border-radius:999px;background:linear-gradient(135deg,#0d2b52 0%,#155a96 52%,#0fa3a3 100%);color:#fff;font:800 14px/1 ' + FONT + ';letter-spacing:-.01em;white-space:nowrap;box-shadow:0 10px 24px rgba(7,22,42,.42),inset 0 1px 0 rgba(255,255,255,.25);cursor:pointer;-webkit-tap-highlight-color:transparent;text-shadow:0 1px 1px rgba(0,0,0,.25);transition:transform .15s ease,box-shadow .15s ease;box-sizing:border-box;text-align:center}',
      '#kfhpi-fab:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(7,22,42,.5),inset 0 1px 0 rgba(255,255,255,.3)}',
      '#kfhpi-fab:active{transform:scale(.96)}',
      '#kfhpi-fab:focus-visible{outline:3px solid #f7cd72;outline-offset:2px}',
      '#kfhpi-fab[hidden]{display:none!important}',
      '#kfhpi-fab.kfhpi-bl{left:14px;right:auto}',
      '@media (max-width:420px){#kfhpi-fab{padding:11px 15px;font-size:13.5px}}',

      /* 인앱 브라우저 상단 배너 */
      '#kfhpi-banner{position:fixed;left:0;right:0;top:0;z-index:2147482100;display:flex;align-items:center;gap:10px;margin:0;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px 14px;background:linear-gradient(90deg,#ff9d2e 0%,#ffc24d 100%);color:#3d2600;font:700 13px/1.45 ' + FONT + ';box-shadow:0 6px 18px rgba(60,35,0,.25);box-sizing:border-box;text-align:left}',
      '#kfhpi-banner[hidden]{display:none!important}',
      '#kfhpi-banner span{flex:1 1 auto;min-width:0}',
      '#kfhpi-banner button{flex:0 0 auto;margin:0;border:0;border-radius:999px;background:rgba(61,38,0,.16);color:#3d2600;font:800 12px/1 ' + FONT + ';padding:8px 11px;cursor:pointer;white-space:nowrap}',

      /* 모달 */
      '#kfhpi-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(7,16,28,.64);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);box-sizing:border-box}',
      '#kfhpi-overlay[hidden]{display:none!important}',
      '#kfhpi-card{width:min(520px,100%);max-height:88vh;overflow:auto;box-sizing:border-box;background:#fff;color:#17232e;border-radius:20px;box-shadow:0 24px 64px rgba(0,0,0,.45);padding:22px 22px 16px;font:400 15px/1.65 ' + FONT + ';text-align:left;-webkit-overflow-scrolling:touch}',
      '#kfhpi-card *{box-sizing:border-box}',
      '#kfhpi-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}',
      '#kfhpi-eyebrow{font:800 10.5px/1 ' + FONT + ';letter-spacing:.12em;color:#a06b12}',
      '#kfhpi-title{margin:6px 0 0;font-size:20px;line-height:1.3;letter-spacing:-.02em;color:#0d2b52}',
      '#kfhpi-appname{margin:4px 0 0;font-size:13px;color:#60707f}',
      '#kfhpi-x{margin:0;border:0;background:none;color:#60707f;font-size:20px;line-height:1;padding:6px 9px;cursor:pointer;border-radius:9px}',
      '#kfhpi-x:hover{background:#eef3f7;color:#0d2b52}',
      '#kfhpi-inapp{margin:12px 0 0;padding:11px 13px;border-radius:12px;background:#fff3d2;border:1px solid #f2bf48;color:#5a3a04;font-size:13.5px;line-height:1.55}',
      '#kfhpi-inapp b{display:block;font-size:13.5px}',
      '#kfhpi-inapp[hidden]{display:none!important}',
      '#kfhpi-status{margin:12px 0 0;padding:10px 12px;border-radius:11px;background:#eef5fb;color:#2c4257;font-size:13px;line-height:1.5}',
      '#kfhpi-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
      '#kfhpi-install{flex:1 1 160px;margin:0;padding:13px 16px;border-radius:11px;border:0;background:linear-gradient(135deg,#0d2b52,#1564a8);color:#fff;font:800 14.5px/1 ' + FONT + ';cursor:pointer;box-shadow:0 8px 18px rgba(13,43,82,.28)}',
      '#kfhpi-install:active{transform:scale(.98)}',
      '#kfhpi-install[hidden]{display:none!important}',
      '#kfhpi-close{flex:0 0 auto;margin:0;padding:13px 18px;border-radius:11px;border:1px solid #cdd9e3;background:#fff;color:#2c4257;font:700 14px/1 ' + FONT + ';cursor:pointer}',
      '#kfhpi-how{margin:15px 0 0;font-size:13px;font-weight:800;color:#0d2b52}',
      '#kfhpi-steps{margin:6px 0 0;padding:0;list-style:none;counter-reset:kfhpi}',
      '#kfhpi-steps li{position:relative;counter-increment:kfhpi;margin:0;padding:8px 0 8px 30px;font-size:13.5px;line-height:1.55;border-top:1px solid #edf1f5;color:#2c4257}',
      '#kfhpi-steps li:first-child{border-top:0}',
      '#kfhpi-steps li::before{content:counter(kfhpi);position:absolute;left:0;top:9px;width:21px;height:21px;border-radius:50%;background:#e8f1f9;color:#0d2b52;font:800 11.5px/21px ' + FONT + ';text-align:center}',
      '#kfhpi-hint{margin:10px 0 0;font-size:12px;color:#77869a;line-height:1.55}',
      '#kfhpi-foot{margin:6px 0 0;font-size:12px;color:#77869a;line-height:1.55}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'kfhpi-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- DOM 참조 ---------- */
  var fab = null, overlay = null, banner = null;
  var statusEl = null, inappEl = null, nowBtn = null;

  /* ---------- 하단 고정 바 회피 ---------- */
  function placeFab() {
    if (!fab) return;
    try {
      var vw = window.innerWidth, vh = window.innerHeight;
      var topMost = null;
      var kids = document.body ? document.body.children : [];
      for (var i = 0; i < kids.length; i++) {
        var el = kids[i];
        if (el === fab || el === overlay || el === banner) continue;
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'LINK') continue;
        var cs = window.getComputedStyle(el);
        if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
        var r = el.getBoundingClientRect();
        if (r.height <= 0 || r.height > vh * 0.35) continue; /* 전체 화면 오버레이·드로어 배경 제외 */
        if (r.width < vw * 0.5) continue;
        if (r.left >= vw - 1 || r.right <= 1) continue; /* 화면 밖 드로어 제외 */
        if (r.bottom >= vh - 4 && r.top < vh) {
          if (topMost === null || r.top < topMost) topMost = r.top;
        }
      }
      if (topMost !== null) {
        fab.style.bottom = 'calc(' + Math.round(vh - topMost + 12) + 'px + env(safe-area-inset-bottom,0px))';
      } else {
        fab.style.bottom = '';
      }
    } catch (e) { /* ignore */ }
  }

  /* ---------- 배너 ---------- */
  function refreshBanner() {
    if (!banner) return;
    var show = isInApp() && !isStandalone();
    banner.hidden = !show;
  }

  function buildBanner() {
    if (banner) return;
    injectCSS();
    banner = document.createElement('div');
    banner.id = 'kfhpi-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = '<span>' + T.banner + '</span><button type="button" aria-label="' + T.bannerClose + '">✕</button>';
    banner.querySelector('button').addEventListener('click', function () { banner.hidden = true; });
    document.body.appendChild(banner);
    refreshBanner();
  }

  /* ---------- 모달 ---------- */
  function buildModal() {
    if (overlay) return;
    injectCSS();

    overlay = document.createElement('div');
    overlay.id = 'kfhpi-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'kfhpi-title');

    var steps = '';
    for (var i = 0; i < T.steps.length; i++) steps += '<li>' + T.steps[i] + '</li>';

    var title = APP_NAME ? (escapeHtml(T.titlePrefix) + escapeHtml(APP_NAME) + escapeHtml(T.titleSuffix)) : escapeHtml(T.titleGeneric);

    overlay.innerHTML =
      '<div id="kfhpi-card">' +
        '<div id="kfhpi-head">' +
          '<div>' +
            '<div id="kfhpi-eyebrow">' + escapeHtml(T.eyebrow) + '</div>' +
            '<h3 id="kfhpi-title">' + title + '</h3>' +
            '<div id="kfhpi-appname">' + escapeHtml(APP_NAME || document.title || '') + '</div>' +
          '</div>' +
          '<button type="button" id="kfhpi-x" aria-label="' + escapeHtml(T.modalClose) + '">✕</button>' +
        '</div>' +
        '<div id="kfhpi-inapp" hidden><b>⚠️ ' + escapeHtml(T.inappTitle) + '</b>' + escapeHtml(T.inappBody) + '</div>' +
        '<div id="kfhpi-status"></div>' +
        '<div id="kfhpi-actions">' +
          '<button type="button" id="kfhpi-install" hidden>' + escapeHtml(T.installNow) + '</button>' +
          '<button type="button" id="kfhpi-close">' + escapeHtml(T.close) + '</button>' +
        '</div>' +
        '<div id="kfhpi-how">' + escapeHtml(T.how) + '</div>' +
        '<ol id="kfhpi-steps">' + steps + '</ol>' +
        '<p id="kfhpi-hint">' + escapeHtml(T.hint) + '</p>' +
        '<p id="kfhpi-foot">' + escapeHtml(T.foot) + '</p>' +
      '</div>';
    document.body.appendChild(overlay);

    statusEl = overlay.querySelector('#kfhpi-status');
    inappEl = overlay.querySelector('#kfhpi-inapp');
    nowBtn = overlay.querySelector('#kfhpi-install');

    overlay.addEventListener('click', function (e) { if (e.target === overlay) hideModal(); });
    overlay.querySelector('#kfhpi-x').addEventListener('click', hideModal);
    overlay.querySelector('#kfhpi-close').addEventListener('click', hideModal);
    nowBtn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      var evt = deferredPrompt;
      deferredPrompt = null;
      try {
        evt.prompt();
        if (evt.userChoice && typeof evt.userChoice.then === 'function') {
          evt.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') {
              if (fab) fab.hidden = true;
              if (banner) banner.hidden = true;
              hideModal();
            } else {
              refreshModal();
            }
          }).catch(function () {});
        } else {
          hideModal();
        }
      } catch (e) { /* ignore */ }
    });

    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && overlay && !overlay.hidden) hideModal();
    });
  }

  function refreshModal() {
    if (!overlay) return;
    if (isStandalone()) statusEl.textContent = T.standalone;
    else if (deferredPrompt) statusEl.textContent = T.canPrompt;
    else statusEl.textContent = T.noPrompt;
    nowBtn.hidden = !deferredPrompt;
    inappEl.hidden = !isInApp();
  }

  function openModal() {
    if (!document.body) return;
    injectCSS();
    buildModal();
    refreshModal();
    overlay.hidden = false;
    var x = overlay.querySelector('#kfhpi-x');
    if (x) { try { x.focus(); } catch (e) {} }
  }

  function hideModal() {
    if (overlay) overlay.hidden = true;
  }

  /* ---------- FAB ---------- */
  function buildFab() {
    if (NO_FAB || fab) return;
    injectCSS();
    fab = document.createElement('button');
    fab.id = 'kfhpi-fab';
    fab.type = 'button';
    fab.setAttribute('aria-label', T.fab);
    fab.setAttribute('aria-haspopup', 'dialog');
    if (POS === 'bl') fab.className = 'kfhpi-bl';
    fab.textContent = T.fab;
    fab.addEventListener('click', openModal);
    document.body.appendChild(fab);

    placeFab();
    window.addEventListener('resize', placeFab);
    window.addEventListener('orientationchange', function () { setTimeout(placeFab, 120); });
    window.addEventListener('scroll', placeFab, { passive: true });
    window.addEventListener('load', placeFab);
    setTimeout(placeFab, 350);
    setTimeout(placeFab, 1200);
    try {
      if (window.MutationObserver && document.body) {
        var mo = new MutationObserver(function () { placeFab(); });
        mo.observe(document.body, { childList: true });
      }
    } catch (e) { /* ignore */ }
  }

  function hideAdopted(hide) {
    for (var i = 0; i < adoptTargets.length; i++) {
      var el = adoptTargets[i];
      if (hide) {
        el.hidden = true;
        el.style.display = 'none';
      } else {
        el.hidden = false;
        el.style.display = el.dataset.kfhpiOrigDisplay || '';
      }
    }
  }

  function syncVisibility() {
    var installed = isStandalone();
    if (fab) fab.hidden = installed;
    hideAdopted(installed);
    if (banner) {
      if (installed) banner.hidden = true;
      else refreshBanner();
    }
  }

  /* ---------- 준비 ---------- */
  function afterReady() {
    if (!document.body) return;
    runAdopt();
    if (!(ADOPT && adoptTargets.length > 0 && !KEEP_FAB)) buildFab();
    buildBanner();
    syncVisibility();

    try {
      if (window.matchMedia) {
        var mq = window.matchMedia('(display-mode: standalone)');
        if (mq.addEventListener) mq.addEventListener('change', syncVisibility);
        else if (mq.addListener) mq.addListener(syncVisibility);
      }
    } catch (e) { /* ignore */ }

    if (SW_URL && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      try {
        navigator.serviceWorker.register(SW_URL).catch(function () { /* 등록 실패는 조용히 무시 */ });
      } catch (e) { /* ignore */ }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', afterReady);
  else afterReady();

  /* ---------- 공개 API ---------- */
  window.PWAInstall = {
    open: openModal,
    close: hideModal,
    isStandalone: isStandalone,
    isInApp: isInApp,
    promptAvailable: function () { return !!deferredPrompt; }
  };
})();
