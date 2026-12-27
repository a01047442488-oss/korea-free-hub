/* ============================================================
   중개사무소 올인원 팩 — app.js (자체 제작 · 외부 의존 0)
   - 공개 맛보기 / 요금 토글 / 시뮬레이터 / 1장 제안서 인쇄
   - 체험 신청(로컬 저장) / 회원 비밀번호 잠금(솔트+SHA-256 해시)
   - 회원 전용: 앱 실행 런처 · 1장 안내문 생성기 · 가이드·체크리스트
   - PWA 설치 안내 · 서비스워커
   주의: 비밀번호 평문은 이 파일 어디에도 없습니다(솔트 + SHA-256 해시만 저장).
   ============================================================ */
(function () {
  'use strict';

  /* ============================================================
     0. 회원 잠금 상수 — 솔트와 SHA-256 해시만 저장 (평문 없음)
     ============================================================ */
  var AUTH_SALT = '1aeba712260d5a3455044df16979901f';
  var AUTH_HASH = '074f3394e2ef5ddd05e175e556338fd7704b95f36f8f98b885e3636380c6f9d1';
  var SS_KEY = 'bop_member_session_v1';
  var APPLY_KEY = 'bop_applications_v1';
  var CHECK_KEY = 'bop_checklist_v1';
  var SW_RELOAD_KEY = 'bop_sw_reloaded_once';

  /* ============================================================
     1. 유틸
     ============================================================ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function copyText(text) {
    return new Promise(function (resolve) {
      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-1000px';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
          document.body.removeChild(ta);
          resolve(ok);
        } catch (e) { resolve(false); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }, fallback);
      } else fallback();
    });
  }

  /* ============================================================
     2. SHA-256 (동기 구현 · 외부 라이브러리 없음)
     ============================================================ */
  var SHA_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function sha256Hex(str) {
    var s = unescape(encodeURIComponent(str));
    var bytes = [];
    for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i) & 255);
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 0x100000000);
    var lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
               (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) | 0;
      }
      for (t = 16; t < 64; t++) {
        var x = w[t - 15], y = w[t - 2];
        var s0 = rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3);
        var s1 = rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + SHA_K[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0; d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = '';
    for (i = 0; i < 8; i++) {
      var hex = (H[i] >>> 0).toString(16);
      out += '00000000'.slice(hex.length) + hex;
    }
    return out;
  }

  /* ============================================================
     3. 모달 공통
     ============================================================ */
  var lastFocus = null;
  function openModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    lastFocus = document.activeElement;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    var focusTarget = m.querySelector('input:not([type=hidden]):not([disabled]), select, textarea, button:not([data-close-modal])');
    if (focusTarget) { try { focusTarget.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.hidden = true;
    var anyOpen = $$('.modal').some(function (x) { return !x.hidden; });
    if (!anyOpen) document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeAllModals() {
    $$('.modal').forEach(function (m) { m.hidden = true; });
    document.body.style.overflow = '';
  }

  /* ============================================================
     4. PWA 설치 · 서비스워커 · 인앱 배너 · 모바일 이전 버튼
     ============================================================ */
  var deferredPrompt = null;
  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function isInApp() {
    var ua = navigator.userAgent || '';
    return /KAKAOTALK|NAVER\(inapp|NAVER|Instagram|FBAN|FBAV|Line\/|DaumApps|BAND|everytime|Pickle|; wv\)|Android.*Version\/\d+\.\d+ Chrome/i.test(ua);
  }
  function initPwa() {
    if ('serviceWorker' in navigator) {
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        try { reg.update(); } catch (e) {}
      }).catch(function () {});
      var reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController || reloading) return;
        reloading = true;
        try {
          if (sessionStorage.getItem(SW_RELOAD_KEY) === '1') return;
          sessionStorage.setItem(SW_RELOAD_KEY, '1');
        } catch (e) {}
        location.reload();
      });
    }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      updateInstallStatus();
    });
    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      var btn = $('#btnInstall');
      if (btn) btn.style.display = 'none';
      updateInstallStatus();
      toast('앱이 설치되었어요. 홈 화면에서 열어 보세요.');
    });
    var btnInstall = $('#btnInstall');
    if (btnInstall) {
      if (isStandalone()) btnInstall.style.display = 'none';
      btnInstall.addEventListener('click', function () { openModal('installModal'); updateInstallStatus(); });
    }
    var installNow = $('#installNow');
    if (installNow) {
      installNow.addEventListener('click', function () {
        if (!deferredPrompt) return;
        var p = deferredPrompt;
        deferredPrompt = null;
        p.prompt();
        if (p.userChoice && p.userChoice.then) {
          p.userChoice.then(function (choice) {
            updateInstallStatus();
            if (choice && choice.outcome === 'accepted') { toast('설치를 시작했어요.'); closeModal('installModal'); }
          });
        }
      });
    }
    // 인앱 브라우저 배너
    var banner = $('#inappBanner');
    if (banner && isInApp()) {
      banner.hidden = false;
      var x = $('#inappClose');
      if (x) x.addEventListener('click', function () { banner.hidden = true; });
    }
    // 모바일 ← 이전 버튼
    var back = $('#mbBack');
    if (back) {
      back.addEventListener('click', function () {
        var openM = $$('.modal').filter(function (m) { return !m.hidden; });
        if (openM.length) { closeAllModals(); return; }
        var ref = document.referrer || '';
        if (ref && ref.indexOf(location.origin) === 0 && history.length > 1) { history.back(); return; }
        location.href = '../app-boutique/';
      });
    }
  }
  function updateInstallStatus() {
    var st = $('#installStatus'), now = $('#installNow');
    if (!st || !now) return;
    st.classList.remove('is-ready');
    if (isStandalone()) {
      st.textContent = '이미 앱으로 설치되어 열리고 있어요. 홈 화면의 아이콘으로 다시 열 수 있어요.';
      now.disabled = true;
      return;
    }
    if (deferredPrompt) {
      st.textContent = '이 브라우저에서 바로 설치할 수 있어요. 아래 「지금 설치하기」 버튼을 누르세요.';
      st.classList.add('is-ready');
      now.disabled = false;
      return;
    }
    now.disabled = true;
    st.textContent = '이 브라우저에서는 자동 설치 창이 뜨지 않을 수 있어요. 아래 기기별 방법을 따라 하면 홈 화면에 앱처럼 설치됩니다.';
  }

  /* ============================================================
     5. 회원 비밀번호 잠금
     ============================================================ */
  var failCount = 0;
  var cooldownUntil = 0;
  function isUnlocked() {
    try { return sessionStorage.getItem(SS_KEY) === AUTH_HASH; } catch (e) { return false; }
  }
  function applyAuthState() {
    var unlocked = isUnlocked();
    var lockScreen = $('#lockScreen'), area = $('#memberArea');
    if (lockScreen) lockScreen.hidden = unlocked;
    if (area) area.hidden = !unlocked;
    var chip = $('#authChip'), lockTop = $('#btnLockTop'), navMember = $('#navMember');
    if (chip) {
      chip.textContent = unlocked ? '🔓 회원 인증됨' : '🔒 공개 맛보기';
      chip.classList.toggle('is-locked', !unlocked);
      chip.classList.toggle('is-unlocked', unlocked);
    }
    if (lockTop) lockTop.hidden = !unlocked;
    if (navMember) {
      navMember.innerHTML = unlocked ? '회원 전용 <span class="nav-lock" aria-hidden="true">🔓</span>' : '회원 전용 <span class="nav-lock" aria-hidden="true">🔒</span>';
    }
    if (unlocked) renderBrochure();
  }
  function lockNow(silent) {
    try { sessionStorage.removeItem(SS_KEY); } catch (e) {}
    applyAuthState();
    var pw = $('#lockPw');
    if (pw) pw.value = '';
    var msg = $('#lockMsg');
    if (msg) { msg.textContent = ''; msg.classList.remove('ok'); }
    if (!silent) toast('잠갔어요. 다시 열려면 회원 비밀번호를 입력해 주세요.');
  }
  function initLock() {
    var form = $('#lockForm'), pw = $('#lockPw'), msg = $('#lockMsg'), card = $('#lockScreen');
    var toggle = $('#pwToggle');
    if (toggle && pw) {
      toggle.addEventListener('click', function () {
        var show = pw.type === 'password';
        pw.type = show ? 'text' : 'password';
        toggle.textContent = show ? '숨기기' : '보기';
        toggle.setAttribute('aria-pressed', show ? 'true' : 'false');
        toggle.setAttribute('aria-label', show ? '비밀번호 숨기기' : '비밀번호 보기');
      });
    }
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!pw || !msg) return;
        var now = Date.now();
        if (now < cooldownUntil) {
          msg.textContent = '잠시 후 다시 시도해 주세요. (' + Math.ceil((cooldownUntil - now) / 1000) + '초)';
          return;
        }
        var val = pw.value.trim();
        if (!val) {
          msg.textContent = '비밀번호를 입력해 주세요.';
          msg.classList.remove('ok');
          pw.focus();
          return;
        }
        var hash = sha256Hex(AUTH_SALT + ':' + val).toLowerCase();
        if (hash === AUTH_HASH) {
          failCount = 0;
          try { sessionStorage.setItem(SS_KEY, AUTH_HASH); } catch (er) {}
          msg.textContent = '잠금을 해제했어요. 회원 전용 구역이 열렸습니다.';
          msg.classList.add('ok');
          pw.value = '';
          applyAuthState();
          toast('회원 전용 구역이 열렸어요.');
          var zone = $('#memberZone');
          if (zone) zone.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          failCount++;
          msg.classList.remove('ok');
          if (card) {
            card.classList.remove('shake');
            void card.offsetWidth;
            card.classList.add('shake');
          }
          if (failCount >= 5) {
            cooldownUntil = Date.now() + 8000;
            failCount = 0;
            msg.textContent = '비밀번호가 5회 연속 맞지 않아요. 8초 후 다시 시도해 주세요.';
          } else {
            msg.textContent = '비밀번호가 맞지 않아요. 초대받은 비밀번호를 다시 확인해 주세요. (' + failCount + '/5)';
          }
          pw.select();
        }
      });
    }
    var lockTop = $('#btnLockTop'), lockMember = $('#btnLockMember');
    if (lockTop) lockTop.addEventListener('click', function () {
      lockNow(false);
      var zone = $('#memberZone'); if (zone) zone.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if (lockMember) lockMember.addEventListener('click', function () { lockNow(false); });
    applyAuthState();
  }

  /* ============================================================
     6. 요금표 월/연 토글
     ============================================================ */
  function initPricing() {
    var grid = $('#priceGrid');
    if (!grid) return;
    var monthly = $('#billMonthly'), annual = $('#billAnnual'), note = $('#billNote');
    function setBilling(mode) {
      var isAnnual = mode === 'annual';
      grid.setAttribute('data-billing', isAnnual ? 'annual' : 'monthly');
      $$('.pc-amount', grid).forEach(function (el) {
        el.textContent = isAnnual ? el.getAttribute('data-annual') : el.getAttribute('data-monthly');
      });
      $$('.pc-bill', grid).forEach(function (el) {
        el.textContent = isAnnual ? el.getAttribute('data-annual') : el.getAttribute('data-monthly');
      });
      if (monthly) { monthly.classList.toggle('is-active', !isAnnual); monthly.setAttribute('aria-pressed', String(!isAnnual)); }
      if (annual) { annual.classList.toggle('is-active', isAnnual); annual.setAttribute('aria-pressed', String(isAnnual)); }
      if (note) note.textContent = isAnnual ? '연 결제 기준 · 20% 할인 적용 · 월 환산 금액 표시' : '월 결제 기준 · 언제든 해지 안내';
    }
    if (monthly) monthly.addEventListener('click', function () { setBilling('monthly'); });
    if (annual) annual.addEventListener('click', function () { setBilling('annual'); });
    setBilling('monthly');
  }

  /* ============================================================
     7. 도입 효과 · 매출 시뮬레이터
     ============================================================ */
  function fmtNum(n, digits) {
    if (digits == null) return Math.round(n).toLocaleString('ko-KR');
    return n.toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function initSimulator() {
    var tabO = $('#simTabOffice'), tabB = $('#simTabBiz'), panO = $('#simOffice'), panB = $('#simBiz');
    function selTab(which) {
      var office = which === 'office';
      if (tabO) { tabO.classList.toggle('is-active', office); tabO.setAttribute('aria-selected', String(office)); }
      if (tabB) { tabB.classList.toggle('is-active', !office); tabB.setAttribute('aria-selected', String(!office)); }
      if (panO) panO.hidden = !office;
      if (panB) panB.hidden = office;
    }
    if (tabO) tabO.addEventListener('click', function () { selTab('office'); });
    if (tabB) tabB.addEventListener('click', function () { selTab('biz'); });

    /* --- 사무소 입장 --- */
    var hEl = $('#offHoursWeekly'), vEl = $('#offHourValue'), dEl = $('#offDeals'), fEl = $('#offFee');
    function calcOffice() {
      if (!hEl || !vEl || !dEl || !fEl) return;
      var h = +hEl.value, v = +vEl.value, d = +dEl.value, f = +fEl.value; // f: 만원
      var monthlyHours = h * 4.345;
      var timeValue = monthlyHours * v;
      var revenue = d * f * 10000;
      var total = timeValue + revenue;
      var cost = 29000;
      var net = total - cost;
      var multiple = total / cost;
      var breakeven = cost / (f * 10000);
      $('#offHoursWeeklyOut').textContent = h + '시간';
      $('#offHourValueOut').textContent = fmtNum(v) + '원';
      $('#offDealsOut').textContent = fmtNum(d, d % 1 ? 1 : 0) + '건';
      $('#offFeeOut').textContent = fmtNum(f) + '만 원';
      $('#offOutHours').textContent = fmtNum(monthlyHours, 1) + '시간';
      $('#offOutTimeValue').textContent = won(timeValue);
      $('#offOutRevenue').textContent = won(revenue);
      $('#offOutNet').textContent = won(net);
      $('#offOutMultiple').textContent = fmtNum(multiple, 1) + '배';
      $('#offOutBreakeven').textContent = (breakeven < 0.1 ? breakeven.toFixed(2) : breakeven.toFixed(1)) + '건';
      var callout = $('#offCallout');
      if (callout) {
        if (d > 0) {
          callout.textContent = '홍보로 계약 ' + fmtNum(d, d % 1 ? 1 : 0) + '건만 추가돼도 월 29,000원 대비 ' + fmtNum(multiple, 1) + '배 회수(단순 예시).';
        } else {
          callout.textContent = '추가 계약 없이 절감 시간만으로도 월 29,000원 대비 ' + fmtNum(timeValue / cost, 1) + '배 회수(단순 예시).';
        }
      }
    }
    [hEl, vEl, dEl, fEl].forEach(function (el) { if (el) el.addEventListener('input', calcOffice); });
    calcOffice();

    /* --- 운영자·영업 입장 --- */
    var subsEl = $('#bizSubs');
    var priceBtns = $$('.seg-btn');
    var priceSel = '29000';
    function calcBiz() {
      if (!subsEl) return;
      var subs = +subsEl.value;
      var map = { '19000': 19000, '29000': 29000, 'mixed': 26000 };
      var tablePrice = { '19000': 19000, '29000': 29000, 'mixed': 26000 };
      var unit = map[priceSel] || 29000;
      $('#bizSubsOut').textContent = fmtNum(subs) + '곳';
      $('#bizOutMonthly').textContent = won(subs * unit);
      $('#bizOutYearly').textContent = won(subs * unit * 12);
      $('#bizOutYearly11').textContent = won(subs * unit * 11);
      $('#bizTableCaption').textContent = fmtNum(subs) + '곳';
      ['19000', '29000', 'mixed'].forEach(function (k) {
        var p = tablePrice[k];
        var idk = k === 'mixed' ? 'mix' : k;
        $('#bt' + idk + 'm').textContent = won(subs * p);
        $('#bt' + idk + 'y').textContent = won(subs * p * 12);
        $('#bt' + idk + '11').textContent = won(subs * p * 11);
      });
      $$('#bizTable tbody tr').forEach(function (tr) {
        tr.classList.toggle('is-sel', tr.getAttribute('data-price') === priceSel);
      });
      var hint = $('#bizPriceHint');
      if (hint) {
        hint.textContent = priceSel === '19000' ? '홍보 라이트 19,000원 기준 · 연 결제 시 월 15,200원'
          : priceSel === 'mixed' ? '라이트 30% + 스탠다드 70% 혼합 · 평균 단가 26,000원'
          : '올인원 스탠다드 29,000원 기준 · 연 결제 시 월 23,200원';
      }
    }
    priceBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        priceSel = btn.getAttribute('data-price');
        priceBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        calcBiz();
      });
    });
    if (subsEl) subsEl.addEventListener('input', calcBiz);
    calcBiz();
  }

  /* ============================================================
     8. 1장 제안서 (담당자 입력 + 인쇄)
     ============================================================ */
  function initProposal() {
    var owner = $('#propOwner'), office = $('#propOffice'), contact = $('#propContact');
    var inquiry = $('#propInquiry'), bank = $('#propBank');
    var line = $('#psContactLine'), inqLine = $('#psInquiryLine'), bankLine = $('#psBankLine');
    var inqStrip = $('#stripInquiry'), bankStrip = $('#stripBank');
    var inqRow = $('#psInquiryRow'), inqStripRow = $('#stripInquiryRow');
    var PAY_DEFAULT = '무통장입금 (결제 요청 시 계좌번호 개별 안내)';
    function setSlot(node, val) {
      if (!node) return;
      node.innerHTML = val ? '<span class="ps-blank is-filled">' + esc(val) + '</span>' : '';
    }
    function renderLine() {
      if (!line) return;
      var o = owner ? owner.value.trim() : '';
      var f = office ? office.value.trim() : '';
      var c = contact ? contact.value.trim() : '';
      if (!o && !f && !c) {
        line.innerHTML = '<i class="ps-blank">담당자</i> · <i class="ps-blank">사무소</i> · <i class="ps-blank">연락처</i>';
      } else {
        var parts = [];
        if (o) parts.push('<span class="ps-blank is-filled">' + esc(o) + '</span>');
        if (f) parts.push('<span class="ps-blank is-filled">' + esc(f) + '</span>');
        if (c) parts.push('<span class="ps-blank is-filled">' + esc(c) + '</span>');
        line.innerHTML = parts.join(' · ');
      }
    }
    /* 결제 방식 / (1:1 인쇄용) 입금 계좌·입금 확인 연락처 — 비워 두면 공개용 완성 문구,
       입력하면(=박미영님 1:1 인쇄본 전용) 제안서·맛보기 띠에 동시 반영. 입력값은 저장·전송하지 않음. */
    function renderPay() {
      var iq = inquiry ? inquiry.value.trim() : '';
      var bk = bank ? bank.value.trim() : '';
      var bankHtml = bk
        ? '무통장입금 (<span class="ps-blank is-filled">' + esc(bk) + '</span>)'
        : PAY_DEFAULT;
      if (bankLine) bankLine.innerHTML = bankHtml;
      if (bankStrip) bankStrip.innerHTML = bankHtml;
      setSlot(inqLine, iq);
      setSlot(inqStrip, iq);
      if (inqRow) inqRow.hidden = !iq;
      if (inqStripRow) inqStripRow.hidden = !iq;
    }
    [owner, office, contact].forEach(function (el) { if (el) el.addEventListener('input', renderLine); });
    [inquiry, bank].forEach(function (el) { if (el) el.addEventListener('input', renderPay); });
    renderLine();
    renderPay();

    var btn = $('#btnPrintProposal');
    if (btn) {
      btn.addEventListener('click', function () {
        document.body.classList.remove('print-brochure');
        document.body.classList.add('print-proposal');
        window.print();
      });
    }
    window.addEventListener('afterprint', function () {
      document.body.classList.remove('print-proposal');
      document.body.classList.remove('print-brochure');
    });
    window.addEventListener('beforeprint', function () {
      if (document.body.classList.contains('print-proposal') || document.body.classList.contains('print-brochure')) return;
      var active = document.activeElement && document.activeElement.closest && document.activeElement.closest('#panelBrochure');
      if (active && !$('#memberArea').hidden) document.body.classList.add('print-brochure');
      else document.body.classList.add('print-proposal');
    });
  }

  /* ============================================================
     9. 첫 달 무료 체험 신청 (로컬 저장)
     ============================================================ */
  function readApps() {
    try {
      var raw = localStorage.getItem(APPLY_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeApps(list) {
    try { localStorage.setItem(APPLY_KEY, JSON.stringify(list)); return true; }
    catch (e) { toast('이 브라우저에 저장하지 못했어요. 저장 공간을 확인해 주세요.'); return false; }
  }
  function fmtDateTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso || '';
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function appToText(a) {
    var lines = [
      '[중개사무소 올인원 팩 · 무료 체험 신청]',
      '접수 번호: ' + a.no,
      '접수 일시: ' + fmtDateTime(a.createdAt),
      '사무소명: ' + a.office,
      '성함: ' + a.name,
      '관심 플랜: ' + a.plan
    ];
    if (a.region) lines.push('지역: ' + a.region);
    if (a.phone) lines.push('연락처: ' + a.phone);
    if (a.note) lines.push('하고 싶은 말: ' + a.note);
    lines.push('(이 브라우저에만 저장된 로컬 데모 접수 · 외부 전송·결제 없음)');
    return lines.join('\n');
  }
  function renderApplyHistory() {
    var box = $('#applyHistory'), cnt = $('#applyCount');
    if (!box) return;
    var list = readApps();
    if (cnt) cnt.textContent = list.length + '건';
    if (!list.length) {
      box.innerHTML = '<div class="ah-empty">아직 신청 내역이 없어요.<br>「무료 체험 신청서 작성」을 눌러 첫 신청을 남겨 보세요. (이 브라우저에만 저장)</div>';
      return;
    }
    box.innerHTML = list.slice().reverse().map(function (a) {
      var sub = [];
      if (a.region) sub.push(a.region);
      if (a.phone) sub.push(a.phone);
      if (a.note) sub.push(a.note);
      return '<div class="ah-item" data-no="' + esc(a.no) + '">' +
        '<div class="ah-item-top"><span class="ah-no">' + esc(a.no) + '</span><span class="ah-date">' + esc(fmtDateTime(a.createdAt)) + '</span><span class="ah-plan">' + esc(a.plan) + '</span></div>' +
        '<div class="ah-main">' + esc(a.office) + ' · ' + esc(a.name) + '</div>' +
        (sub.length ? '<div class="ah-sub">' + esc(sub.join(' · ')) + '</div>' : '') +
        '<div class="ah-item-actions"><button type="button" class="btn-mini" data-copy-app="' + esc(a.no) + '">내용 복사</button><button type="button" class="btn-mini danger" data-del-app="' + esc(a.no) + '">삭제</button></div>' +
        '</div>';
    }).join('');
  }
  function genNo(list) {
    var d = new Date();
    var base = 'BOP-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-';
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (var tries = 0; tries < 20; tries++) {
      var tail = '';
      for (var i = 0; i < 4; i++) tail += chars.charAt(Math.floor(Math.random() * chars.length));
      var no = base + tail;
      if (!list.some(function (x) { return x.no === no; })) return no;
    }
    return base + String(Date.now()).slice(-4);
  }
  function initApply() {
    var form = $('#applyForm'), msg = $('#applyMsg');
    var planSel = $('#apPlan');
    function setPlan(plan) {
      if (!planSel || !plan) return;
      var opts = Array.prototype.slice.call(planSel.options);
      for (var i = 0; i < opts.length; i++) {
        if (opts[i].value === plan) { planSel.value = plan; return; }
        if (opts[i].value.indexOf(plan) === 0) { planSel.value = opts[i].value; return; }
      }
    }
    document.addEventListener('click', function (e) {
      var opener = e.target.closest ? e.target.closest('[data-open-apply]') : null;
      if (opener) {
        e.preventDefault();
        if (msg) msg.textContent = '';
        setPlan(opener.getAttribute('data-plan'));
        openModal('applyModal');
        return;
      }
      var closer = e.target.closest ? e.target.closest('[data-close-modal]') : null;
      if (closer) {
        e.preventDefault();
        closeModal(closer.getAttribute('data-close-modal'));
      }
    });
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var office = $('#apOffice').value.trim();
        var name = $('#apName').value.trim();
        var phone = $('#apPhone').value.trim();
        var region = $('#apRegion').value.trim();
        var plan = $('#apPlan').value;
        var note = $('#apNote').value.trim();
        var agree = $('#apAgree').checked;
        if (msg) msg.textContent = '';
        if (!office) { if (msg) msg.textContent = '사무소명을 입력해 주세요.'; $('#apOffice').focus(); return; }
        if (!name) { if (msg) msg.textContent = '성함을 입력해 주세요.'; $('#apName').focus(); return; }
        if (!agree) { if (msg) msg.textContent = '데모 접수 안내에 동의해 주세요.'; $('#apAgree').focus(); return; }
        var list = readApps();
        var rec = {
          no: genNo(list), createdAt: new Date().toISOString(),
          office: office, name: name, phone: phone, region: region, plan: plan, note: note
        };
        list.push(rec);
        if (!writeApps(list)) return;
        form.reset();
        closeModal('applyModal');
        renderApplyHistory();
        // 완료 모달
        var noEl = $('#doneNo'), sum = $('#doneSummary');
        if (noEl) noEl.textContent = rec.no;
        if (sum) {
          var rows = [
            ['사무소명', rec.office], ['성함', rec.name], ['관심 플랜', rec.plan]
          ];
          if (rec.region) rows.push(['지역', rec.region]);
          if (rec.phone) rows.push(['연락처', rec.phone]);
          rows.push(['접수 일시', fmtDateTime(rec.createdAt)]);
          sum.innerHTML = rows.map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('');
        }
        openModal('doneModal');
      });
    }
    var btnDoneList = $('#btnDoneList');
    if (btnDoneList) {
      btnDoneList.addEventListener('click', function () {
        setTimeout(function () {
          var sec = $('#apply');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      });
    }
    var hist = $('#applyHistory');
    if (hist) {
      hist.addEventListener('click', function (e) {
        var cp = e.target.closest ? e.target.closest('[data-copy-app]') : null;
        var del = e.target.closest ? e.target.closest('[data-del-app]') : null;
        if (cp) {
          var no = cp.getAttribute('data-copy-app');
          var rec = readApps().filter(function (x) { return x.no === no; })[0];
          if (rec) copyText(appToText(rec)).then(function (ok) { toast(ok ? '신청 내용을 복사했어요.' : '복사하지 못했어요. 내용을 길게 눌러 복사해 주세요.'); });
        }
        if (del) {
          var dno = del.getAttribute('data-del-app');
          writeApps(readApps().filter(function (x) { return x.no !== dno; }));
          renderApplyHistory();
          toast('신청 내역 1건을 삭제했어요.');
        }
      });
    }
    var copyAll = $('#btnCopyAllApply');
    if (copyAll) {
      copyAll.addEventListener('click', function () {
        var list = readApps();
        if (!list.length) { toast('복사할 신청 내역이 없어요.'); return; }
        var text = list.map(function (a, i) { return '[' + (i + 1) + ']\n' + appToText(a); }).join('\n\n');
        copyText(text).then(function (ok) { toast(ok ? '신청 내역 ' + list.length + '건을 전체 복사했어요.' : '복사하지 못했어요.'); });
      });
    }
    var clearAll = $('#btnClearApply');
    if (clearAll) {
      var armed = false, armTimer = null;
      clearAll.addEventListener('click', function () {
        if (!readApps().length) { toast('삭제할 신청 내역이 없어요.'); return; }
        if (!armed) {
          armed = true;
          clearAll.textContent = '한 번 더 누르면 전체 삭제';
          clearTimeout(armTimer);
          armTimer = setTimeout(function () { armed = false; clearAll.textContent = '전체 삭제'; }, 3200);
          return;
        }
        armed = false;
        clearTimeout(armTimer);
        clearAll.textContent = '전체 삭제';
        writeApps([]);
        renderApplyHistory();
        toast('신청 내역을 모두 삭제했어요.');
      });
    }
    renderApplyHistory();

    // ESC 로 모달 닫기
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var open = $$('.modal').filter(function (m) { return !m.hidden; });
        if (open.length) closeModal(open[open.length - 1].id);
      }
    });
  }

  /* ============================================================
     10. 회원 전용 탭
     ============================================================ */
  function initMemberTabs() {
    var tabs = $$('.mtab');
    function show(name) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-mtab') === name;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      var map = { launcher: 'panelLauncher', brochure: 'panelBrochure', guide: 'panelGuide' };
      Object.keys(map).forEach(function (k) {
        var p = document.getElementById(map[k]);
        if (p) p.hidden = (k !== name);
      });
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { show(t.getAttribute('data-mtab')); });
    });
  }

  /* ============================================================
     11. 1장 안내문 생성기 (회원 전용 · 원본 템플릿 3종 × 채널 3종)
     ============================================================ */
  var genState = { tone: 'polite', channel: 'kakao' };
  function toneLabel(t) { return t === 'polite' ? '정중' : t === 'friendly' ? '친근' : '핵심요약'; }
  function channelLabel(c) { return c === 'kakao' ? '카카오톡' : c === 'sms' ? '문자' : '블로그·카페'; }

  function genParts() {
    var sender = ($('#genSender') ? $('#genSender').value : '').trim();
    var office = ($('#genOffice') ? $('#genOffice').value : '').trim();
    var contact = ($('#genContact') ? $('#genContact').value : '').trim();
    var region = ($('#genRegion') ? $('#genRegion').value : '').trim();
    return { sender: sender, office: office, contact: contact, region: region };
  }
  function fromLine(p) {
    if (p.sender && p.office) return p.sender + ' · ' + p.office;
    if (p.sender) return p.sender;
    if (p.office) return p.office;
    return '';
  }
  var POINTS = [
    '매물 1회 입력 → 16개 채널 광고 변환 + AI 검색 노출(GEO) + SNS 발행 캘린더 + 홍보 영상',
    '상담 기록 CRM · 임대차 계약서·확인설명서 초안 · 고객 알림 문구 12종',
    '실무 16개 모듈 올인원 (독소조항 레드라인·7단계 거래과업 보드)',
    '공실 상가 수지 비교 · 필지 3D 가설계·공사비 견적 · 그린리모델링',
    '임대차·전세·시세 참고 도구 + 휴먼사인 안심확인까지 라이브 앱 11종'
  ];
  var PRICE_LINES = '홍보 라이트 월 19,000원 / 올인원 스탠다드 월 29,000원(⭐추천) / 팀·법인 확장 월 79,000원 · 연 결제 20% 할인';

  function buildBrochure() {
    var p = genParts();
    var tone = genState.tone, ch = genState.channel;
    var regionTxt = p.region ? p.region + '에서 ' : '';
    var from = fromLine(p);
    var sign = from ? '— ' + from : '— 담당자 드림';
    var contactLine = p.contact ? '문의: ' + p.contact : (from ? '' : '문의: 회신 주시면 안내드립니다.');
    var title, greeting, paras = [], cta, hashtags = '';
    var freeNote = '지금 신청하시면 첫 달(30일) 무료 특별 이용권으로 먼저 써 보실 수 있습니다.';

    if (tone === 'polite') {
      title = '보조원 채용 대신, 월 29,000원 — 중개사무소 올인원 팩 안내';
      greeting = '안녕하세요. ' + (p.sender ? p.sender + '입니다.' : '공인중개사 사무소 담당자입니다.');
      paras = [
        regionTxt + '사무소를 운영하시는 공인중개사 사장님께 잠깐 안내드립니다.',
        '보조원 채용 대신 월 3만 원 이내로 쓸 수 있는 「중개사무소 올인원 팩」이 나와 알려드립니다.'
      ];
      cta = '관심 있으시면 편하게 회신 주세요. 자세한 안내와 체험 비밀번호를 드리겠습니다.';
    } else if (tone === 'friendly') {
      title = '사장님, 보조원 없이도 월 29,000원으로 다 되는 팩 나왔어요';
      greeting = '사장님 안녕하세요! ' + (p.sender ? p.sender + '이에요.' : '중개사무소 담당자예요.');
      paras = [
        regionTxt + '사무소 매물 홍보·상담 기록·계약서 초안까지 혼자 다 하시느라 바쁘시죠?',
        '「중개사무소 올인원 팩」 하나면 매물 1회 입력으로 16개 채널 광고가 뚝딱 나와요.'
      ];
      cta = '써 보실래요? "체험"이라고 회신 주시면 첫 달(30일) 무료 이용권 비밀번호를 바로 드릴게요.';
    } else {
      title = '중개사무소 올인원 팩 — 핵심 5줄 요약';
      greeting = (p.sender ? p.sender + '입니다. ' : '') + '핵심만 짧게 정리해 드립니다.';
      paras = [
        '① 무슨 팩? 매물 홍보·상담·계약 검토를 하나로 묶은 1인 사무소 올인원 팩(라이브 중개 웹앱 11종)',
        '② 누구를 위한? 보조원 없이 혼자 운영하는 전국 개업공인중개사 106,935곳',
        '③ 가격은? 라이트 월 19,000원 / 올인원 스탠다드 월 29,000원(추천) / 팀·법인 월 79,000원',
        '④ 혜택은? 첫 달(30일) 무료 특별 이용권 · 연 결제 20% 할인'
      ];
      cta = '⑤ 신청은? 이 메시지에 회신하시면 체험 비밀번호와 안내를 드립니다.';
    }

    var text = '';
    if (ch === 'kakao') {
      text += title + '\n\n' + greeting + '\n\n' + paras.join('\n\n') + '\n\n' + POINTS.map(function (x) { return '· ' + x; }).join('\n') +
        '\n\n' + PRICE_LINES + '\n' + freeNote + '\n전국 개업공인중개사 106,935곳(2026년 3분기 말 국토교통부 통계누리 기준)을 위한 팩입니다.\n\n' + cta;
      if (contactLine) text += '\n' + contactLine;
      text += '\n' + sign;
      if (from) text += '\n(연락처를 남겨 주시면 ' + (p.office || '사무소') + '로 안내드립니다.)';
    } else if (ch === 'sms') {
      var smsIntro = tone === 'polite' ? '안녕하세요, ' + (p.sender || '담당자') + '입니다.' :
        tone === 'friendly' ? '사장님, ' + (p.sender || '담당자') + '이에요!' : '[' + '중개사무소 올인원 팩 핵심요약]';
      text += smsIntro + '\n' +
        '보조원 채용 대신 월 29,000원 — 매물 홍보 16개 채널·AI 노출·상담 CRM·계약서 초안·공실 수지·3D 가설계 라이브 앱 11종.\n' +
        '라이트 19,000 / 올인원 29,000 / 팀·법인 79,000원 (연 결제 20% 할인)\n' +
        '첫 달(30일) 무료 특별 이용권 · 전국 개업공인중개사 106,935곳을 위한 팩.\n' +
        (p.contact ? '문의: ' + p.contact : '회신 주시면 체험 비밀번호를 드립니다.') +
        (from ? '\n— ' + from : '');
    } else { // blog
      text += '[제목] ' + title + '\n\n' + greeting + '\n\n' + paras.join('\n\n') + '\n\n' +
        '■ 포함된 기능\n' + POINTS.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') + '\n\n' +
        '■ 요금\n' + PRICE_LINES + '\n\n' + freeNote + '\n전국 개업공인중개사 106,935곳(2026년 3분기 말 국토교통부 통계누리 기준)을 위한 팩입니다.\n\n' +
        '■ 신청 방법\n' + cta + '\n' + (contactLine ? contactLine + '\n' : '') + (from ? '보내는 사람: ' + from + '\n' : '') +
        '\n#중개사무소올인원팩 #공인중개사 #매물홍보 #중개홍보1번지 #중개사무소 #부동산마케팅 #부동산';
      if (p.region) text += ' #' + p.region.replace(/\s+/g, '');
    }
    text = text.replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n').trim();

    // 인쇄용 A4 1장 HTML
    var savedMask = p.contact; // never logged
    var fromHtml = from ? esc(from) : '<i class="ps-blank">담당자 · 사무소명</i>';
    var contactHtml = savedMask ? esc(savedMask) : '<span>문의</span> <i class="ps-blank">연락처</i>';
    var printHtml =
      '<div class="bs-top">' +
        '<svg class="bs-logo" viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-logo"/></svg>' +
        '<div><div class="bs-kicker">중개사무소 올인원 팩 · 1장 안내문 (' + esc(toneLabel(tone)) + ' · ' + esc(channelLabel(ch)) + ')</div>' +
        '<h2 class="bs-title">' + esc(title) + '</h2></div>' +
        '<span class="bs-tag">첫 달 30일 무료</span>' +
      '</div>' +
      '<p class="bs-greet">' + esc(greeting) + '</p>' +
      '<div class="bs-body">' +
        paras.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') +
        '<ul class="bs-points">' + POINTS.map(function (x) { return '<li>· ' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<h3 class="bs-sec-h">한눈에 보기</h3>' +
        '<div class="bs-stats">' +
          '<div><b>106,935</b><span>전국 개업공인중개사</span></div>' +
          '<div><b>11종</b><span>라이브 중개 웹앱</span></div>' +
          '<div><b>16개</b><span>광고 변환 채널</span></div>' +
          '<div><b>30일</b><span>첫 달 무료 이용권</span></div>' +
        '</div>' +
        '<h3 class="bs-sec-h">요금표 (연 결제 시 20% 할인)</h3>' +
        '<table class="bs-price"><thead><tr><th>플랜</th><th>월 결제</th><th>연 결제(월 환산)</th><th>대상</th></tr></thead><tbody>' +
          '<tr><th>홍보 라이트</th><td>19,000원</td><td>15,200원</td><td>1인 홍보 입문</td></tr>' +
          '<tr class="ps-rec"><th>올인원 스탠다드 ⭐ 추천</th><td><b>29,000원</b></td><td><b>23,200원</b></td><td>1인 사무소 핵심 전체</td></tr>' +
          '<tr><th>팀·법인 확장</th><td>79,000원</td><td>63,200원</td><td>최대 5인 사무소 (향후 확장)</td></tr>' +
        '</tbody></table>' +
        '<p class="bs-note">모든 플랜 첫 달(30일) 무료 특별 이용권 · 별도 옵션: 국토선점 레이더 v2.0 (별도 구독, 스탠다드 월 29,000원~)</p>' +
        '<p>' + esc(freeNote) + ' 전국 개업공인중개사 106,935곳(2026년 3분기 말 국토교통부 통계누리 기준)을 위한 팩입니다.</p>' +
      '</div>' +
      '<p class="bs-cta">' + esc(cta) + (contactLine ? ' ' + esc(contactLine) + '.' : '') + '</p>' +
      '<div class="bs-foot"><div class="bs-sender">' + fromHtml + '</div><div class="bs-contact">' + contactHtml + '</div></div>' +
      '<p class="bs-disc">본 안내문은 영업용 시안입니다. 현재 PG 결제·서버 계정 미연동 · 자체 제작 · 외부 자산 0건 · 통계: 국토교통부 통계누리 2026년 3분기 말. 회원 전용 잠금은 정적 GitHub Pages 기반 클라이언트 잠금(초기 체험·파일럿용)이며, 실제 유료 결제·계정별 자동 만료·공유 차단·개별 앱 서버 보호는 추후 PG(결제)+서버 인증 연동 단계에서 적용됩니다.</p>';
    return { text: text, printHtml: printHtml };
  }
  function renderBrochure() {
    var out = $('#brochurePreview');
    if (!out) return;
    var r = buildBrochure();
    out.textContent = r.text;
    var meta = $('#genMeta');
    if (meta) meta.textContent = toneLabel(genState.tone) + ' · ' + channelLabel(genState.channel);
    var sheet = $('#brochureSheet');
    if (sheet) sheet.innerHTML = r.printHtml;
  }
  function initBrochure() {
    $$('.chip[data-tone]').forEach(function (b) {
      b.addEventListener('click', function () {
        genState.tone = b.getAttribute('data-tone');
        $$('.chip[data-tone]').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-pressed', String(on));
        });
        renderBrochure();
      });
    });
    $$('.chip[data-channel]').forEach(function (b) {
      b.addEventListener('click', function () {
        genState.channel = b.getAttribute('data-channel');
        $$('.chip[data-channel]').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-pressed', String(on));
        });
        renderBrochure();
      });
    });
    ['genSender', 'genOffice', 'genContact', 'genRegion'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', renderBrochure);
    });
    var copyBtn = $('#btnCopyBrochure');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var r = buildBrochure();
        copyText(r.text).then(function (ok) {
          toast(ok ? '안내문을 복사했어요. 카카오톡·문자·블로그에 붙여넣어 보세요.' : '복사하지 못했어요. 미리보기를 길게 눌러 복사해 주세요.');
        });
      });
    }
    var printBtn = $('#btnPrintBrochure');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        renderBrochure();
        document.body.classList.remove('print-proposal');
        document.body.classList.add('print-brochure');
        window.print();
      });
    }
    renderBrochure();
  }

  /* ============================================================
     12. 사용 가이드 체크리스트 (localStorage)
     ============================================================ */
  function initChecklist() {
    var boxes = $$('#checkList input[type=checkbox]');
    if (!boxes.length) return;
    var state = {};
    try { state = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}') || {}; } catch (e) { state = {}; }
    function save() { try { localStorage.setItem(CHECK_KEY, JSON.stringify(state)); } catch (e) {} }
    function render() {
      var done = 0;
      boxes.forEach(function (b) {
        var k = b.getAttribute('data-check');
        b.checked = !!state[k];
        if (b.checked) done++;
      });
      var prog = $('#checkProgress'), bar = $('#checkBar');
      if (prog) prog.textContent = done + ' / ' + boxes.length;
      if (bar) bar.style.width = Math.round(done / boxes.length * 100) + '%';
    }
    boxes.forEach(function (b) {
      b.addEventListener('change', function () {
        state[b.getAttribute('data-check')] = b.checked;
        save();
        render();
      });
    });
    var reset = $('#btnResetChecks');
    if (reset) reset.addEventListener('click', function () {
      state = {};
      save();
      render();
      toast('체크리스트를 초기화했어요.');
    });
    render();
  }

  /* ============================================================
     부트
     ============================================================ */
  function boot() {
    initPwa();
    initLock();
    initPricing();
    initSimulator();
    initProposal();
    initApply();
    initMemberTabs();
    initBrochure();
    initChecklist();
    // 노출용(테스트·디버그) — 비밀번호 관련 값은 노출하지 않음
    window.BOP = {
      version: '1.0',
      sha256Hex: sha256Hex,
      isUnlocked: isUnlocked,
      lockNow: lockNow,
      openModal: openModal,
      closeModal: closeModal
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
