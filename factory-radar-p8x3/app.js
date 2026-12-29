/* ═══════════════════════════════════════════════════════════════
   알짜 공장 레이더 v1.0 — 비공개 개인 전용 PWA (자체 제작)
   마스터키 잠금: PBKDF2-SHA256(310,000회) + AES-GCM 256비트
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VAULT_KEY = 'fr_vault_v1';
  var USER_KEY = 'fr_user_v1';
  var ITER = 310000;
  var AUTOLOCK_MS = 180000; /* 무동작 3분 */

  var state = {
    data: null,
    key: null,
    tab: 'radar',
    filter: { region: '전체', failed: 2, ratio: 0, tag: '전체', q: '', sort: 'score' },
    user: loadUser(),
    idleTimer: null,
    installEvt: null
  };

  /* ─────────────── 공통 유틸 ─────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function krw(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function wonShort(n) {
    n = Number(n || 0);
    if (n >= 1e8) {
      var e = n / 1e8;
      return (e >= 10 ? e.toFixed(1) : e.toFixed(2)).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1') + '억';
    }
    if (n >= 1e4) return Math.round(n / 1e4).toLocaleString('ko-KR') + '만';
    return n.toLocaleString('ko-KR');
  }
  function b64ToBytes(b64) {
    var bin = atob(b64), len = bin.length, out = new Uint8Array(len);
    for (var i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesToB64(bytes) {
    var bin = '', arr = new Uint8Array(bytes), chunk = 0x8000;
    for (var i = 0; i < arr.length; i += chunk) bin += String.fromCharCode.apply(null, arr.subarray(i, i + chunk));
    return btoa(bin);
  }
  function randBytes(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }

  function loadUser() {
    try {
      var raw = localStorage.getItem(USER_KEY);
      if (!raw) return { star: {}, memo: {}, todos: {}, checks: {}, calcPreset: '' };
      var o = JSON.parse(raw);
      return { star: o.star || {}, memo: o.memo || {}, todos: o.todos || {}, checks: o.checks || {}, calcPreset: o.calcPreset || '' };
    } catch (e) { return { star: {}, memo: {}, todos: {}, checks: {}, calcPreset: '' }; }
  }
  function saveUser() {
    try { localStorage.setItem(USER_KEY, JSON.stringify(state.user)); } catch (e) {}
  }

  /* ─────────────── 암호화 (PBKDF2 + AES-GCM 256) ─────────────── */
  function deriveKey(pass, saltB64) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (baseKey) {
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: b64ToBytes(saltB64), iterations: ITER, hash: 'SHA-256' },
        baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function encryptJson(key, ivBytes, obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: ivBytes }, key, bytes).then(function (ct) {
      return bytesToB64(new Uint8Array(ct));
    });
  }
  function decryptJson(key, ivB64, ctB64) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(ivB64) }, key, b64ToBytes(ctB64)).then(function (pt) {
      return JSON.parse(new TextDecoder('utf-8').decode(new Uint8Array(pt)));
    });
  }
  function readVault() {
    try { var raw = localStorage.getItem(VAULT_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }

  /* ─────────────── 잠금 화면 제어 ─────────────── */
  function showLock(mode, msg) {
    $('app').hidden = true;
    $('lockScreen').hidden = false;
    $('setupForm').hidden = (mode !== 'setup');
    $('unlockForm').hidden = (mode !== 'unlock');
    $('setupMsg').textContent = msg || '';
    $('unlockMsg').textContent = msg || '';
    $('setupKey1').value = ''; $('setupKey2').value = ''; $('unlockKey').value = '';
    setTimeout(function () {
      var inp = mode === 'setup' ? $('setupKey1') : $('unlockKey');
      if (inp) inp.focus();
    }, 60);
  }
  function lockNow() {
    state.data = null; state.key = null;
    clearTimeout(state.idleTimer);
    try { document.querySelectorAll('video').forEach(function (v) { v.pause(); }); } catch (e) {}
    ['radarList', 'checklist', 'benchCards', 'lectureList', 'matrixTable', 'upgradeList', 'filterBar', 'calcResult', 'calcPreset', 'calcNote'].forEach(function (id) {
      var el = $(id); if (el) el.innerHTML = '';
    });
    $('radarSummary').textContent = '';
    $('checkProgressTxt').textContent = '0 / 0';
    $('checkProgressBar').style.width = '0%';
    window.scrollTo(0, 0);
    showLock('unlock');
  }
  function resetIdle() {
    if (!state.key) return;
    clearTimeout(state.idleTimer);
    state.idleTimer = setTimeout(function () { if (state.key) lockNow(); }, AUTOLOCK_MS);
  }

  /* ─────────────── 첫 설정 / 잠금 해제 ─────────────── */
  function initLock() {
    var vault = readVault();
    if (vault && vault.ct) showLock('unlock');
    else showLock('setup');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initLock();

    $('setupForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var k1 = $('setupKey1').value, k2 = $('setupKey2').value, msg = $('setupMsg');
      msg.className = 'lock-msg';
      if (k1.length < 6) { msg.textContent = '마스터키는 6자 이상이어야 합니다.'; return; }
      if (k1 !== k2) { msg.textContent = '두 입력의 마스터키가 서로 다릅니다.'; return; }
      if (typeof window.__FR_SEED_B64__ !== 'string') { msg.textContent = '데이터 시드를 읽지 못했습니다.'; return; }
      msg.textContent = '마스터키를 설정하는 중…';
      var seedStr = new TextDecoder('utf-8').decode(b64ToBytes(window.__FR_SEED_B64__));
      var data = JSON.parse(seedStr);
      var saltB64 = bytesToB64(randBytes(16));
      var ivBytes = randBytes(12);
      deriveKey(k1, saltB64).then(function (key) {
        return encryptJson(key, ivBytes, data).then(function (ctB64) {
          var vault = { v: 1, iter: ITER, alg: 'AES-GCM-256+PBKDF2-SHA256', salt: saltB64, iv: bytesToB64(ivBytes), ct: ctB64, createdAt: new Date().toISOString() };
          localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
          state.key = key; state.data = data;
          startApp();
        });
      }).catch(function (e) {
        msg.textContent = '설정 중 오류가 발생했습니다: ' + (e && e.message ? e.message : e);
      });
    });

    $('unlockForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var pass = $('unlockKey').value, msg = $('unlockMsg');
      msg.className = 'lock-msg';
      var vault = readVault();
      if (!vault) { showLock('setup'); return; }
      if (!pass) { msg.textContent = '마스터키를 입력해 주세요.'; return; }
      msg.textContent = '확인 중…';
      deriveKey(pass, vault.salt).then(function (key) {
        return decryptJson(key, vault.iv, vault.ct).then(function (data) {
          state.key = key; state.data = data;
          $('unlockKey').value = '';
          startApp();
        });
      }).catch(function () {
        msg.textContent = '마스터키가 맞지 않습니다. 다시 입력해 주세요.';
      });
    });

    $('resetVaultBtn').addEventListener('click', function () {
      if (!confirm('마스터키를 초기화하면 저장된 잠금이 해제되고, 처음 설정 화면으로 돌아갑니다.\n(관심 물건·메모는 유지됩니다) 계속할까요?')) return;
      try { localStorage.removeItem(VAULT_KEY); } catch (e) {}
      showLock('setup');
    });

    $('lockNowBtn').addEventListener('click', function () { lockNow(); });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.key) lockNow();
    });
    ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (evt) {
      document.addEventListener(evt, resetIdle, { passive: true });
    });

    /* 탭 */
    $('tabs').addEventListener('click', function (e) {
      var btn = e.target.closest('.tab'); if (!btn) return;
      switchTab(btn.getAttribute('data-tab'));
    });

    /* 설치 */
    $('installBtn').addEventListener('click', doInstall);
    $('installClose').addEventListener('click', function () { $('installModal').hidden = true; });
    $('installModal').addEventListener('click', function (e) { if (e.target === $('installModal')) $('installModal').hidden = true; });
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); state.installEvt = e; });

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {});
      });
    }
  });

  function doInstall() {
    if (state.installEvt) {
      state.installEvt.prompt();
      state.installEvt.userChoice.then(function () { state.installEvt = null; }).catch(function () {});
      return;
    }
    var ua = navigator.userAgent || '';
    var isIOS = /iPhone|iPad|iPod/i.test(ua);
    var body = '<p>이 앱을 휴대폰 홈 화면에 설치하면 주소창 없이 앱처럼 열립니다.</p><ol>' +
      (isIOS
        ? '<li>Safari 하단의 <b>공유</b> 버튼을 누릅니다.</li><li><b>홈 화면에 추가</b>를 선택합니다.</li><li>오른쪽 위 <b>추가</b>를 누릅니다.</li>'
        : '<li>Chrome 오른쪽 위 <b>⋮</b> 메뉴를 누릅니다.</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 선택합니다.</li><li><b>설치</b>를 누르면 홈 화면에 아이콘이 생깁니다.</li>') +
      '</ol><p style="font-size:12px;color:#5b7186">이미 설치됐거나 브라우저가 자동 설치를 지원하면 위 버튼만으로 설치 창이 바로 뜹니다.<br>외부 트래커·광고 없음 · 비공개 개인 전용</p>';
    $('installBody').innerHTML = body;
    $('installModal').hidden = false;
  }

  /* ─────────────── 앱 시작 ─────────────── */
  function startApp() {
    $('lockScreen').hidden = true;
    $('app').hidden = false;
    resetIdle();
    switchTab('radar');
    renderFilters();
    renderRadar();
    renderCalcPresets();
    renderChecklist();
    renderBench();
    renderLectures();
  }

  function switchTab(name) {
    state.tab = name;
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === name); });
    document.querySelectorAll('.panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-' + name); });
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* ─────────────── 레이더: 필터 ─────────────── */
  var REGIONS = ['전체', '대구·경북', '부울경', '수도권', '충청', '호남'];
  var RATIOS = [
    { v: 0, t: '비율 전체' }, { v: 50, t: '50% 이하' }, { v: 40, t: '40% 이하' }, { v: 30, t: '30% 이하' }
  ];

  function renderFilters() {
    var d = state.data, f = state.filter;
    var tags = ['전체'];
    d.items.forEach(function (it) { it.tags.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); });
    var html = '';
    html += '<div class="frow"><span class="flabel">권역</span>' + REGIONS.map(function (r) {
      return '<button type="button" class="chip' + (f.region === r ? ' on' : '') + '" data-region="' + esc(r) + '">' + esc(r) + '</button>';
    }).join('') + '</div>';
    html += '<div class="frow"><span class="flabel">유찰횟수</span>' + [2, 3, 4].map(function (n) {
      return '<button type="button" class="chip' + (f.failed === n ? ' on' : '') + '" data-failed="' + n + '">' + n + '회 이상</button>';
    }).join('') +
      '<select class="fselect" id="fRatio" aria-label="감정가 대비 비율">' + RATIOS.map(function (r) {
        return '<option value="' + r.v + '"' + (f.ratio === r.v ? ' selected' : '') + '>' + r.t + '</option>';
      }).join('') + '</select>' +
      '<select class="fselect" id="fTag" aria-label="업종 태그">' + tags.map(function (t) {
        return '<option value="' + esc(t) + '"' + (f.tag === t ? ' selected' : '') + '>' + (t === '전체' ? '업종 태그 전체' : '#' + esc(t)) + '</option>';
      }).join('') + '</select></div>';
    html += '<div class="frow"><span class="flabel">검색</span>' +
      '<input class="finput" id="fQuery" type="search" placeholder="지역 · 사건번호 · 업종 키워드 (예: 포항, 식품, 2025타경)" value="' + esc(f.q) + '">' +
      '<select class="fselect" id="fSort" aria-label="정렬">' +
      [['score', '알짜 점수순'], ['min', '최저가 낮은순'], ['ratio', '감정가 대비 낮은순'], ['failed', '유찰 많은순'], ['date', '매각기일 빠른순']].map(function (s) {
        return '<option value="' + s[0] + '"' + (f.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>';
      }).join('') + '</select>' +
      '<button type="button" class="chip" id="fReset">↺ 초기화</button></div>';
    $('filterBar').innerHTML = html;

    $('filterBar').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-region')) { state.filter.region = b.getAttribute('data-region'); }
      else if (b.hasAttribute('data-failed')) { state.filter.failed = Number(b.getAttribute('data-failed')); }
      else if (b.id === 'fReset') { state.filter = { region: '전체', failed: 2, ratio: 0, tag: '전체', q: '', sort: 'score' }; }
      else return;
      renderFilters(); renderRadar();
    };
    $('fRatio').addEventListener('change', function () { state.filter.ratio = Number(this.value); renderRadar(); });
    $('fTag').addEventListener('change', function () { state.filter.tag = this.value; renderRadar(); });
    $('fSort').addEventListener('change', function () { state.filter.sort = this.value; renderRadar(); });
    var qi = $('fQuery');
    qi.addEventListener('input', function () { state.filter.q = this.value; renderRadar(); });
  }

  function filteredItems() {
    var f = state.filter, q = (f.q || '').trim().toLowerCase();
    var arr = state.data.items.filter(function (it) {
      if (f.region !== '전체' && it.region !== f.region) return false;
      if (it.failed < f.failed) return false;
      if (f.ratio > 0 && it.ratio > f.ratio) return false;
      if (f.tag !== '전체' && it.tags.indexOf(f.tag) < 0) return false;
      if (q) {
        var hay = [it.name, it.district, it.region, it.address, it.road, it.caseNo, it.tags.join(' '), it.badges.join(' '), it.riskNote].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var s = f.sort;
    arr.sort(function (a, b) {
      if (s === 'score') return b.score.total - a.score.total;
      if (s === 'min') return a.minPrice - b.minPrice;
      if (s === 'ratio') return a.ratio - b.ratio;
      if (s === 'failed') return b.failed - a.failed || a.ratio - b.ratio;
      if (s === 'date') return a.dateShort < b.dateShort ? -1 : 1;
      return 0;
    });
    return arr;
  }

  function riskClass(r) { return r === '안전' ? 'safe' : (r === '주의' ? '' : 'warn'); }

  function renderRadar() {
    var arr = filteredItems(), d = state.data;
    $('radarSummary').innerHTML = '<span>표시 <b>' + arr.length + '건</b> / 알짜 후보 ' + d.items.length + '건 · 탱크옥션 조회 ' + d.meta.total + '건 (' + esc(d.meta.generatedAt) + ')</span>' +
      '<span>⭐ 관심 저장 ' + Object.keys(state.user.star).filter(function (k) { return state.user.star[k]; }).length + '건</span>';
    if (!arr.length) {
      $('radarList').innerHTML = '<div class="empty">조건에 맞는 물건이 없습니다. 필터를 완화해 보세요.</div>';
      return;
    }
    $('radarList').innerHTML = arr.map(cardHtml).join('');
    bindCardEvents();
  }

  function cardHtml(it) {
    var s = it.score, u = state.user;
    var starred = !!(u.star && u.star[it.id]);
    var w = state.data.meta.weights;
    var pct = function (v, max) { return Math.max(4, Math.round(v / max * 100)); };
    var memoOpen = memoDrawerOpen[it.id];
    var h = '';
    h += '<article class="pcard" data-id="' + esc(it.id) + '" id="card-' + esc(it.id) + '">';
    h += '<div class="pcard-top"><div>';
    h += '<div class="pcard-badges">';
    h += '<span class="badge ' + (it.ratio <= 34 ? 'rose' : (it.ratio <= 49 ? 'gold' : 'sky')) + '">감정가 대비 ' + it.ratio + '%</span>';
    h += '<span class="badge sky">유찰 ' + it.failed + '회</span>';
    h += '<span class="badge ' + (it.risk === '안전' ? 'emerald' : (it.risk === '주의' ? 'gold' : 'rose')) + '">권리 ' + esc(it.risk) + '</span>';
    if (it.npl) h += '<span class="badge violet">NPL</span>';
    it.tags.forEach(function (t) { h += '<span class="badge slate">#' + esc(t) + '</span>'; });
    h += '</div>';
    h += '<h3>' + esc(it.name) + '</h3>';
    h += '<p class="pcard-case"><b>' + esc(it.caseNo) + '</b> · ' + esc(it.court) + ' · 매각 <b>' + esc(it.date) + '</b></p>';
    h += '<p class="pcard-addr">📍 ' + esc(it.address) + '<br>🚚 ' + esc(it.road) + '</p>';
    h += '</div>';
    h += '<div class="score-box"><div><div class="score-num">' + s.total + '</div><div class="score-lab">알짜 종합 점수 / 100</div></div><div class="score-ring"><i style="width:' + s.total + '%"></i></div></div>';
    h += '</div>';

    h += '<div class="pmetrics">';
    h += '<div class="pm"><span>감정가</span><b>' + wonShort(it.appraisal) + ' 원</b></div>';
    h += '<div class="pm red"><span>최저입찰가 (' + it.ratio + '%)</span><b>' + wonShort(it.minPrice) + ' 원</b></div>';
    h += '<div class="pm"><span>유찰횟수</span><b>' + it.failed + '회</b></div>';
    h += '<div class="pm amber"><span>보증금</span><b>' + wonShort(it.deposit) + ' 원</b></div>';
    h += '<div class="pm"><span>토지</span><b>' + it.landPyeong.toLocaleString('ko-KR') + '평</b></div>';
    h += '<div class="pm"><span>건물</span><b>' + it.buildingPyeong.toLocaleString('ko-KR') + '평</b></div>';
    h += '<div class="pm green"><span>토지 평당(최저)</span><b>' + Math.round(it.minPrice * (it.landPyeong ? 1 / it.landPyeong : 0) / 10000).toLocaleString('ko-KR') + '만 원</b></div>';
    h += '<div class="pm"><span>다음 회차 최저</span><b>' + wonShort(it.nextMin) + ' 원</b></div>';
    h += '</div>';

    h += '<div class="pscore-mini">';
    [['입지·교통', s.loc, w.loc], ['가격·유찰', s.price, w.price], ['인력·클러스터', s.labor, w.labor], ['설비·기계', s.equip, w.equip], ['전환·성장성', s.growth, w.growth]].forEach(function (x) {
      h += '<div class="smx"><span>' + x[0] + ' <b>' + x[1] + '/' + x[2] + '</b></span><div class="sbar"><i style="width:' + pct(x[1], x[2]) + '%"></i></div></div>';
    });
    h += '</div>';

    h += '<div class="pinfo">';
    h += '<div><b>용도지역</b>' + esc(it.zoning) + '</div>';
    h += '<div><b>물건·매각</b>' + esc(it.type) + ' · ' + esc(it.trade) + '</div>';
    h += '<div><b>건물</b>' + esc(it.building) + '</div>';
    h += '<div><b>기계·설비</b>' + esc(it.machine) + '</div>';
    h += '<div><b>임차인</b>' + esc(it.tenants) + '</div>';
    h += '<div><b>권리분석</b>' + esc(it.rights) + '</div>';
    h += '<div><b>위치·환경</b>' + esc(it.location) + '</div>';
    h += '<div><b>시세·매각사례</b>' + esc(it.comps) + '</div>';
    h += '</div>';

    h += '<div class="pnotice ' + riskClass(it.risk) + '">' + (it.risk === '안전' ? '🛡 권리분석 안전 · ' : (it.risk === '주의' ? '⚠ 확인 필요 · ' : '🚨 인수위험 · ')) + esc(it.riskNote) + ' · <b>탱크옥션 화면 요약 기준, 원문 공부·현장 임장 미확인</b></div>';

    /* ── 4단 리포트 ── */
    h += '<div class="report">';
    h += '<div class="report-head"><b>📋 물건 하단 4단 분석 리포트</b><span>근거: 탱크옥션 공개 정보 · 2026-12-29 · 분석 의견</span></div>';
    h += '<div class="report-grid">';
    h += '<div class="rblock reason"><h4><span class="ric">✨</span>1. 추천 사유 (3~4가지)</h4><ol>' + it.report.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol></div>';
    h += '<div class="rblock basis"><h4><span class="ric">📈</span>2. 추천 근거</h4><ul>' + it.report.basis.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="rblock strategy"><h4><span class="ric">🎯</span>3. 추천 입찰·인수 전략</h4><ul>' + it.report.strategy.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<div class="check-mini"><b>⚠ 유의사항</b><ul>' + it.report.cautions.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div></div>';
    h += '<div class="rblock tracks"><h4><span class="ric">🚀</span>4. 향후 활용 방안 (4트랙)</h4><div>' + it.report.tracks.map(function (t) {
      return '<div class="track"><b>' + esc(t.name) + ' <i>' + esc(t.fit) + '</i></b><p>' + esc(t.text) + '</p></div>';
    }).join('') + '</div></div>';
    h += '</div></div>';

    /* ── 버튼 ── */
    h += '<div class="pactions">';
    h += '<button type="button" class="act star' + (starred ? ' on' : '') + '" data-act="star">' + (starred ? '★ 관심 저장됨' : '☆ 관심 저장') + '</button>';
    h += '<button type="button" class="act" data-act="memo">📝 메모·체크리스트</button>';
    h += '<button type="button" class="act calc" data-act="calc">💰 이 물건으로 계산</button>';
    h += '<a class="act link" href="https://www.tankauction.com/ca/inc/component/popup/caView.php?tid=' + esc(it.tid) + '" target="_blank" rel="noopener noreferrer">🔗 탱크옥션 상세</a>';
    h += '</div>';

    /* ── 메모 드로어 ── */
    h += '<div class="memo-drawer" data-memo="' + esc(it.id) + '"' + (memoOpen ? '' : ' hidden') + '>';
    h += '<h5>📝 나만의 메모 & 입찰 체크리스트</h5>';
    h += '<textarea data-memo-input placeholder="예) 1/5 임장 예정 · 수전 용량 확인 필요 · 담당 법무사 문의" rows="3">' + esc((u.memo && u.memo[it.id]) || '') + '</textarea>';
    h += '<div class="memo-todos">' + ['🔎 법원 공부·매각물건명세서 재확인', '🚗 현장 임장 완료', '📐 전력·층고·진입도로 실사', '💰 자금계획·입찰 상한선 확정'].map(function (t, i) {
      var ck = !!(u.todos && u.todos[it.id] && u.todos[it.id][i]);
      return '<label><input type="checkbox" data-todo="' + i + '"' + (ck ? ' checked' : '') + '>' + t + '</label>';
    }).join('') + '</div>';
    h += '<span class="save-flag" data-flag="' + esc(it.id) + '"></span>';
    h += '</div>';

    h += '</article>';
    return h;
  }

  var memoDrawerOpen = {};
  var saveTimer = null;

  function bindCardEvents() {
    var list = $('radarList');
    list.onclick = function (e) {
      var card = e.target.closest('.pcard'); if (!card) return;
      var id = card.getAttribute('data-id');
      var btn = e.target.closest('[data-act]');
      if (btn) {
        var act = btn.getAttribute('data-act');
        if (act === 'star') {
          state.user.star[id] = !state.user.star[id];
          saveUser();
          btn.classList.toggle('on', !!state.user.star[id]);
          btn.textContent = state.user.star[id] ? '★ 관심 저장됨' : '☆ 관심 저장';
          renderRadarCountStar();
        } else if (act === 'memo') {
          var dr = card.querySelector('.memo-drawer');
          memoDrawerOpen[id] = dr.hidden;
          dr.hidden = !dr.hidden;
          if (!dr.hidden) { var ta = dr.querySelector('textarea'); if (ta) ta.focus(); }
        } else if (act === 'calc') {
          loadCalcPreset(id);
          switchTab('calc');
        }
        return;
      }
      if (e.target.hasAttribute('data-todo')) {
        var i = e.target.getAttribute('data-todo');
        state.user.todos[id] = state.user.todos[id] || {};
        state.user.todos[id][i] = e.target.checked;
        saveUser();
        flagSaved(id);
      }
    };
    list.oninput = function (e) {
      if (e.target.matches('[data-memo-input]')) {
        var card = e.target.closest('.pcard'), id = card.getAttribute('data-id');
        state.user.memo[id] = e.target.value;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () { saveUser(); flagSaved(id); }, 250);
      }
    };
  }
  function flagSaved(id) {
    var el = document.querySelector('[data-flag="' + id + '"]');
    if (!el) return;
    el.textContent = '저장됨 ✓';
    setTimeout(function () { if (el) el.textContent = ''; }, 1400);
  }
  function renderRadarCountStar() {
    var span = $('radarSummary').querySelector('span:last-child');
    var n = Object.keys(state.user.star).filter(function (k) { return state.user.star[k]; }).length;
    if (span) span.textContent = '⭐ 관심 저장 ' + n + '건';
  }

  /* ─────────────── 원가 계산기 ─────────────── */
  var CALC_FIELDS = [
    ['cBid', 'bid'], ['cTaxRate', 'taxRate'], ['cEvict', 'evict'], ['cRepair', 'repair'], ['cMachine', 'machineFix'], ['cWorking', 'working'],
    ['cRent', 'rent'], ['cPower', 'power'], ['cMgmt', 'mgmt'], ['cLoanRatio', 'loanRatio'], ['cLoanRate', 'loanRate']
  ];

  function renderCalcPresets() {
    var sel = $('calcPreset');
    sel.innerHTML = '<option value="">— 직접 입력 —</option>' + state.data.items.map(function (it) {
      return '<option value="' + esc(it.id) + '">' + esc(it.name) + ' (' + esc(it.caseNo) + ')</option>';
    }).join('');
    sel.addEventListener('change', function () {
      state.user.calcPreset = this.value; saveUser();
      if (this.value) loadCalcPreset(this.value, true); else computeCalc();
    });
    CALC_FIELDS.forEach(function (f) { $(f[0]).addEventListener('input', function () { state.user.calcPreset = ''; sel.value = ''; computeCalc(); }); });
    if (state.user.calcPreset) { sel.value = state.user.calcPreset; loadCalcPreset(state.user.calcPreset, true); }
    else { applyCalcDefaults(defaultCalc()); computeCalc(); }
  }
  function defaultCalc() { return { bid: 500000000, taxRate: 4.6, evict: 15000000, repair: 20000000, machineFix: 5000000, working: 15000000, rent: 2500000, power: 700000, mgmt: 250000, loanRatio: 60, loanRate: 5.0 }; }
  function loadCalcPreset(id, silent) {
    var it = state.data.items.filter(function (x) { return x.id === id; })[0];
    if (!it) return;
    if (!silent) { state.user.calcPreset = id; saveUser(); $('calcPreset').value = id; }
    applyCalcDefaults(it.calc, it);
    computeCalc();
  }
  function applyCalcDefaults(c, it) {
    CALC_FIELDS.forEach(function (f) { if (c[f[1]] != null) $(f[0]).value = c[f[1]]; });
    $('calcNote').innerHTML = it
      ? '📌 <b>' + esc(it.name) + '</b> 기본값 — 입찰가 ' + wonShort(it.minPrice) + ' 원(최저 ' + it.ratio + '%), 감정가 ' + wonShort(it.appraisal) + ' 원 · 예상 임대료·전력비는 분석 추정치이므로 직접 수정해 계산하세요. <b>손익분기</b>는 자기자본 회수 기간입니다.'
      : '직접 입력 모드 — 입찰가와 비용을 자유롭게 바꿔 계산할 수 있습니다.';
  }
  function num(id) { var v = parseFloat($(id).value); return isNaN(v) ? 0 : v; }
  function computeCalc() {
    var bid = num('cBid'), taxRate = num('cTaxRate'), evict = num('cEvict'), repair = num('cRepair'), machine = num('cMachine'), working = num('cWorking');
    var rent = num('cRent'), power = num('cPower'), mgmt = num('cMgmt'), loanRatio = num('cLoanRatio'), loanRate = num('cLoanRate');
    var tax = Math.round(bid * taxRate / 100);
    var total = bid + tax + evict + repair + machine + working;
    var loan = Math.round(bid * loanRatio / 100);
    var equity = total - loan;
    var monthlyInterest = Math.round(loan * loanRate / 100 / 12);
    var monthlyNet = rent - power - mgmt - monthlyInterest;
    var annualNet = monthlyNet * 12;
    var surfaceYield = total > 0 ? (rent * 12 - (power + mgmt) * 12) / total * 100 : 0;
    var equityYield = equity > 0 ? annualNet / equity * 100 : 0;
    var beMonths = monthlyNet > 0 ? Math.ceil(equity / monthlyNet) : null;

    var h = '<h3>📊 계산 결과</h3>';
    h += '<div class="res-big"><span>총투자금 (입찰가+취득세+부대비용)</span><b>' + wonShort(total) + ' 원</b></div>';
    h += '<div class="res-rows">';
    h += '<div class="res-row"><span>취득세 (' + taxRate + '%)</span><b>' + krw(tax) + ' 원</b></div>';
    h += '<div class="res-row"><span>자기자본 (총투자금 − 대출 ' + wonShort(loan) + ')</span><b>' + krw(equity) + ' 원</b></div>';
    h += '<div class="res-row"><span>월 대출 이자</span><b>' + krw(monthlyInterest) + ' 원</b></div>';
    h += '<div class="res-row ' + (monthlyNet > 0 ? 'hi' : 'warn') + '"><span>월 순수익 (임대 − 전력·관리·이자)</span><b>' + krw(monthlyNet) + ' 원</b></div>';
    h += '<div class="res-row"><span>연 순수익</span><b>' + krw(annualNet) + ' 원</b></div>';
    h += '<div class="res-row"><span>표면 임대 수익률 (임대−전력·관리 ÷ 총투자금)</span><b>' + surfaceYield.toFixed(2) + '%</b></div>';
    h += '<div class="res-row ' + (equityYield >= 5 ? 'hi' : 'warn') + '"><span>자기자본 수익률 (연 순수익 ÷ 자기자본)</span><b>' + equityYield.toFixed(2) + '%</b></div>';
    h += '<div class="res-row"><span>손익분기 (자기자본 회수)</span><b>' + (beMonths ? beMonths + '개월 (' + (beMonths / 12).toFixed(1) + '년)' : '회수 불가') + '</b></div>';
    h += '</div>';
    var verdict, vcls = '';
    if (monthlyNet <= 0) { verdict = '월 순수익이 0 이하입니다. 임대만으로는 이자·비용을 못 버티므로 <b>직접 운영·업종 전환</b> 매출 계획 없이는 위험합니다.'; vcls = ''; }
    else if (equityYield >= 8) { verdict = '자기자본 수익률 ' + equityYield.toFixed(1) + '% — 임대만으로도 매력적인 구간입니다. 단, 임대 수요·공실 확인 필수.'; vcls = 'good'; }
    else if (equityYield >= 4) { verdict = '자기자본 수익률 ' + equityYield.toFixed(1) + '% — 은행 이자보다 높지만, 수선·공실 리스크를 감안하면 직접 운영/업종 전환 계획을 함께 세우세요.'; vcls = ''; }
    else { verdict = '자기자본 수익률 ' + equityYield.toFixed(1) + '% — 임대만으로는 낮습니다. 직접 운영·업종 전환 매출이나 저가 낙찰(다음 회차) 없이는 수익성이 약합니다.'; vcls = ''; }
    h += '<div class="res-verdict ' + vcls + '">💡 ' + verdict + '</div>';
    $('calcResult').innerHTML = h;
  }

  /* ─────────────── 공장 실무 체크 ─────────────── */
  function renderChecklist() {
    var list = state.data.checklist, total = 0, done = 0;
    var html = list.map(function (c) {
      var inner = c.items.map(function (t, i) {
        var key = c.no + '-' + i, ck = !!(state.user.checks && state.user.checks[key]);
        total++; if (ck) done++;
        return '<label><input type="checkbox" data-check="' + key + '"' + (ck ? ' checked' : '') + '><span>' + esc(t) + '</span></label>';
      }).join('');
      return '<article class="chk-card"><div class="chk-top"><span class="chk-ic">' + c.ic + '</span><div><h3>' + c.no + '. ' + esc(c.title) + '</h3><p class="sub">' + esc(c.desc) + '</p></div></div><div class="chk-list">' + inner + '</div></article>';
    }).join('');
    $('checklist').innerHTML = html;
    updateCheckProgress(total, done);
    $('checklist').onchange = function (e) {
      if (!e.target.hasAttribute('data-check')) return;
      state.user.checks[e.target.getAttribute('data-check')] = e.target.checked;
      saveUser();
      var t = 0, d = 0;
      document.querySelectorAll('#checklist input[data-check]').forEach(function (x) { t++; if (x.checked) d++; });
      updateCheckProgress(t, d);
    };
  }
  function updateCheckProgress(total, done) {
    $('checkProgressTxt').textContent = done + ' / ' + total + ' (' + (total ? Math.round(done / total * 100) : 0) + '%)';
    $('checkProgressBar').style.width = (total ? Math.round(done / total * 100) : 0) + '%';
  }

  /* ─────────────── TOP 3 벤치마크 ─────────────── */
  function renderBench() {
    $('benchCards').innerHTML = state.data.benchmarks.map(function (b) {
      return '<article class="bcard ' + b.tone + '">' +
        '<span class="bcard-rank">TOP ' + b.rank + ' · ' + esc(b.country) + '</span>' +
        '<h3>' + b.ic + ' ' + esc(b.name) + '</h3>' +
        '<div class="big">' + esc(b.big) + '</div>' +
        '<h4>✅ 강점</h4><ul>' + b.strengths.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
        '<h4>⚠ 한계</h4><ul class="weak">' + b.weaknesses.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
        '<div class="up">🚀 ' + esc(b.upgrade) + '</div>' +
        '</article>';
    }).join('');

    var cols = ['알짜 공장 레이더', '팩토리온 (한국)', 'LoopNet (미국)', 'Crexi (미국)'];
    var rows = [
      ['한국 법원 경매 유찰·최저가 데이터', 'y', 'n', 'n', 'n'],
      ['제조 실사 스펙(전력·층고·기계)', 'y', 'p', 'n', 'n'],
      ['권리분석(대항력·유치권·보조금)', 'y', 'n', 'n', 'n'],
      ['물건별 4단 추천 리포트', 'y', 'n', 'n', 'p'],
      ['수익·원가 계산기 (취득세·BEP)', 'y', 'n', 'n', 'n'],
      ['공적 인허가·산단 입주 정보', 'p', 'y', 'n', 'n'],
      ['글로벌 매물 검색', 'n', 'n', 'y', 'y'],
      ['마스터키 비공개 잠금', 'y', 'n', 'n', 'n'],
      ['무료 (구독 없음)', 'y', 'y', 'p', 'p']
    ];
    var txt = { y: '✔ 지원', n: '✘ 없음', p: '△ 부분 · 유료' };
    var mh = '<table class="mtable"><thead><tr><th>기능</th>' + cols.map(function (c, i) { return '<th' + (i === 0 ? ' class="hl"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      mh += '<tr><td>' + esc(r[0]) + '</td>' + r.slice(1).map(function (v, i) {
        var cls = (i === 0 ? 'hl' : v);
        return '<td class="' + cls + '">' + txt[v] + '</td>';
      }).join('') + '</tr>';
    });
    mh += '</tbody></table>';
    $('matrixTable').innerHTML = mh;

    $('upgradeList').innerHTML = [
      '공장 전문 공인중개사 8대 현장 체크리스트를 앱 안에 내장 — 유효 층고·호이스트·하중, 수전(kW)·용수·폐수, 20ft/40ft 진출입·회전반경·도크, 용도·업종·환경 인허가, 기계 포함 여부·철거비, 통근권·클러스터, IC·항만·철도, 사양 산업·전환 비용.',
      '탱크옥션 실제 조회 데이터(공장·진행물건·유찰 2~10회 = 362건)에서 알짜 후보 10건 선별 — 감정가 대비 최저 24~49%, 실제 사건번호·소재지·면적·권리·임차인·기계 포함 여부·매각기일 수록.',
      '물건마다 ✨추천 사유 · 📈추천 근거 · 🎯입찰·인수 전략 · 🚀활용 방안(직접 운영/업종 전환/임대·공유공장/리모델링 매각) 4단 리포트를 카드 하단에 직접 붙임.',
      '알짜 종합 점수 0~100 — 입지·교통 25 / 가격·유찰 25 / 인력·클러스터 20 / 설비·기계 15 / 전환·성장성 15.',
      '투자·운영 원가 계산기 — 입찰가 + 취득세(4.6% 기본, 조정 가능) + 명도·수선·기계정비 + 운전자금 → 월 전력·관리·이자 차감 손익분기·임대 수익률.',
      'TOP 3(팩토리온·LoopNet·Crexi)의 공적 인허가·글로벌 경매·유료 리서치 기능을 무료·비공개 안에 흡수.'
    ].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  }

  /* ─────────────── 박쌤 3분 특강 ─────────────── */
  function renderLectures() {
    $('lectureList').innerHTML = state.data.lectures.map(function (L) {
      return '<article class="lec-card">' +
        '<video controls playsinline preload="metadata" poster="' + esc(L.poster) + '" data-lec="' + L.no + '"><source src="' + esc(L.file) + '" type="video/mp4">이 브라우저는 동영상을 지원하지 않습니다.</video>' +
        '<div class="lec-body"><span class="lec-no">🎓 특강 ' + L.no + ' / 3</span><h3>' + esc(L.title) + '</h3>' +
        '<div class="lec-meta">⏱ ' + esc(L.dur) + ' · 1280×720 · MP4 · 음성 AI 합성(박쌤 톤)</div>' +
        '<ul>' + L.summary.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
        '<a class="dl" href="' + esc(L.file) + '" download>⬇ 강의 MP4 내려받기</a></div></article>';
    }).join('');
  }

})();
