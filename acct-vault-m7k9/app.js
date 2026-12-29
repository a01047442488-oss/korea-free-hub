/* 내 계정 수첩 · 박미영님 전용 비공개 계정 정리 PWA
 * - 모든 기록은 이 기기 브라우저의 localStorage에 Web Crypto AES-GCM 256bit 암호문으로만 저장
 * - 외부 서버 전송 0건 (트래커·분석·외부 폰트·CDN 없음)
 * - 소스 코드에 고정된 비밀번호 없음 — 첫 실행 시 사용자가 마스터 암호 직접 설정
 */
(function () {
  'use strict';

  /* ============================================================
   * 0. 상수
   * ============================================================ */
  var LS_KEY = 'acctVault.v1';
  var PBKDF2_ITER = 200000;
  var AUTOLOCK_OPTS = [1, 3, 5, 10];
  var CATEGORIES = ['은행·금융', '이메일', '정부·세무', '부동산·중개', '카페·펜션', '법인(대동기업)', '쇼핑·기타'];
  var CAT_META = {
    '은행·금융': { emoji: '🏦', grad: 'linear-gradient(135deg,#6366F1,#8B5CF6)' },
    '이메일': { emoji: '📧', grad: 'linear-gradient(135deg,#0EA5E9,#22D3EE)' },
    '정부·세무': { emoji: '🏛️', grad: 'linear-gradient(135deg,#F59E0B,#F97316)' },
    '부동산·중개': { emoji: '🏠', grad: 'linear-gradient(135deg,#10B981,#34D399)' },
    '카페·펜션': { emoji: '☕', grad: 'linear-gradient(135deg,#EC4899,#F472B6)' },
    '법인(대동기업)': { emoji: '🛡️', grad: 'linear-gradient(135deg,#2563EB,#3B82F6)' },
    '쇼핑·기타': { emoji: '🛍️', grad: 'linear-gradient(135deg,#A855F7,#EC4899)' }
  };
  var LOGIN_METHODS = ['일반 ID', '카카오', '네이버', '구글', '애플', '휴대폰 인증', '공동인증서', '패스키'];
  var LM_SLUG = { '일반 ID': 'id', '카카오': 'kakao', '네이버': 'naver', '구글': 'google', '애플': 'apple', '휴대폰 인증': 'phone', '공동인증서': 'cert', '패스키': 'passkey' };
  var LM_ICON = { '일반 ID': '🔑', '카카오': '💬', '네이버': '🟢', '구글': '🔵', '애플': '🍎', '휴대폰 인증': '📱', '공동인증서': '📜', '패스키': '🗝️' };
  var VAULT_LOCS = ['기억/직접', 'Google 비밀번호 관리자', '삼성 패스', 'Bitwarden', '1Password', 'Proton Pass', '종이 수첩'];
  var TWOFA_OPTS = ['없음', 'SMS', '앱 OTP', 'PASS', '보안키', '생체인증'];
  var PRIORITY_CATS = ['은행·금융', '이메일', '정부·세무', '법인(대동기업)'];

  var FC_CATEGORIES = ['대출이자', '원리금', '임대료·관리비', '보험', '통신·구독', '세금·공과금', '법인(대동기업)', '기타 고정비'];
  var FC_META = {
    '대출이자': { emoji: '🏦', grad: 'linear-gradient(120deg,#6366F1,#8B5CF6)', color: '#6366F1' },
    '원리금': { emoji: '💳', grad: 'linear-gradient(120deg,#3B82F6,#06B6D4)', color: '#3B82F6' },
    '임대료·관리비': { emoji: '🏪', grad: 'linear-gradient(120deg,#EC4899,#F472B6)', color: '#EC4899' },
    '보험': { emoji: '🛡️', grad: 'linear-gradient(120deg,#10B981,#34D399)', color: '#10B981' },
    '통신·구독': { emoji: '📱', grad: 'linear-gradient(120deg,#F59E0B,#FBBF24)', color: '#F59E0B' },
    '세금·공과금': { emoji: '🏛️', grad: 'linear-gradient(120deg,#EF4444,#F97316)', color: '#EF4444' },
    '법인(대동기업)': { emoji: '🏢', grad: 'linear-gradient(120deg,#0EA5E9,#38BDF8)', color: '#0EA5E9' },
    '기타 고정비': { emoji: '💸', grad: 'linear-gradient(120deg,#A855F7,#EC4899)', color: '#A855F7' }
  };
  var FC_CYCLES = { monthly: { label: '매월', step: 1 }, bimonthly: { label: '격월', step: 2 }, quarterly: { label: '분기', step: 3 }, yearly: { label: '연 1회', step: 12 } };

  var WORD_LIST = ('apple amber angel badge beach berry bloom bread breeze brush cactus candy cedar cherry cloud clover cocoa coral creek crystal daisy dance dolphin dream eagle earth ember fairy flame forest garden ginger grape happy harbor hazel honey island ivory jelly jewel jolly juice jungle kitten koala lemon light lotus lucky magic mango maple meadow melon mint mirror music noodle noble ocean olive orange orbit panda peach pearl pebble pepper pilot planet pocket rainbow river robin rocket ruby shadow silver smile solar spark spring star sunny sweet tiger tulip train velvet violet walnut water whale willow winter wizard yellow zebra').split(' ');

  /* ============================================================
   * 1. 유틸
   * ============================================================ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function todayDate() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function parseISO(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayIso() { return isoOf(todayDate()); }
  function addDays(d, n) { var r = new Date(d.getFullYear(), d.getMonth(), d.getDate()); r.setDate(r.getDate() + n); return r; }
  function daysBetween(a, b) {
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  }
  function addMonthsToDate(d, months) {
    var day = d.getDate();
    var first = new Date(d.getFullYear(), d.getMonth() + months, 1);
    var last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    first.setDate(Math.min(day, last));
    return first;
  }
  function fmtK(d) { return d ? (d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate())) : '—'; }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }
  function wonShort(n) {
    n = Number(n || 0);
    if (n >= 100000000) return (n / 100000000).toFixed(n % 100000000 ? 1 : 0) + '억';
    if (n >= 10000) return (n / 10000).toFixed(n % 10000 ? 1 : 0) + '만';
    return String(n);
  }
  function newId(prefix) { return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function randBytes(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
  function toB64(bytes) {
    var s = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(s);
  }
  function fromB64(str) {
    var bin = atob(str), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /* ============================================================
   * 2. 암호화 · 저장
   * ============================================================ */
  var enc = new TextEncoder();
  var dec = new TextDecoder();

  function deriveKey(password, saltBytes, iter) {
    return crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: saltBytes, iterations: iter, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
      );
    });
  }
  function encryptWith(obj, key) {
    var iv = randBytes(12);
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(JSON.stringify(obj))).then(function (ct) {
      return { iv: toB64(iv), ct: toB64(new Uint8Array(ct)) };
    });
  }
  function decryptVault(vault, password) {
    if (!vault || !vault.ct || !vault.iv || !vault.salt) return Promise.resolve({ ok: false });
    return deriveKey(password, fromB64(vault.salt), Number(vault.iter) || PBKDF2_ITER).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(vault.iv) }, key, fromB64(vault.ct)).then(function (pt) {
        return { ok: true, key: key, state: JSON.parse(dec.decode(pt)) };
      });
    }).catch(function () { return { ok: false }; });
  }
  function readVault() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      var v = JSON.parse(raw);
      if (!v || !v.ct || !v.iv || !v.salt) return null;
      return v;
    } catch (e) { return null; }
  }
  function writeVault(v) { localStorage.setItem(LS_KEY, JSON.stringify(v)); }

  function normalizeState(s) {
    s = (s && typeof s === 'object') ? s : {};
    s.settings = Object.assign({ autoLockMin: 3 }, s.settings || {});
    s.settings.autoLockMin = Number(s.settings.autoLockMin);
    if (AUTOLOCK_OPTS.indexOf(s.settings.autoLockMin) < 0) s.settings.autoLockMin = 3;
    s.accounts = Array.isArray(s.accounts) ? s.accounts : [];
    s.fixedCosts = Array.isArray(s.fixedCosts) ? s.fixedCosts : [];
    s.accounts.forEach(function (a) { if (!Array.isArray(a.tags)) a.tags = []; });
    s.fixedCosts.forEach(function (c) { if (!c.paid || typeof c.paid !== 'object') c.paid = {}; });
    return s;
  }

  var state = null;
  var cryptoKey = null;
  var vaultRaw = null;
  var idleTimer = null;
  var failCount = 0;
  var lockoutUntil = 0;
  var lockoutTimer = null;
  var activeTab = 'cards';
  var infoTab = 'about';
  var ui = { cat: '전체', search: '', sort: 'frequent' };
  var visibleHints = new Map();
  var deferredPrompt = null;
  var genValue = '';
  var hoIncludeHint = false;
  var hoIncludeAmount = true;
  var modalOnClose = null;
  var modalHistoryPushed = false;
  var confirmResolve = null;
  var toastTimer = null;
  var fcView = 'both';
  var fcMonth = null;
  var fcSelectedDay = null;

  function freshState() {
    return { v: 1, createdAt: new Date().toISOString(), settings: { autoLockMin: 3 }, accounts: [], fixedCosts: [] };
  }

  function saveState() {
    if (!state || !cryptoKey) return Promise.resolve();
    state.updatedAt = new Date().toISOString();
    return encryptWith(state, cryptoKey).then(function (r) {
      vaultRaw = Object.assign({}, vaultRaw || {}, {
        v: 1, app: 'acct-vault', kdf: 'PBKDF2-SHA256', iter: Number((vaultRaw && vaultRaw.iter) || PBKDF2_ITER),
        salt: vaultRaw.salt, iv: r.iv, ct: r.ct, updatedAt: state.updatedAt
      });
      writeVault(vaultRaw);
    });
  }

  /* ============================================================
   * 3. 예시 데이터
   * ============================================================ */
  function seedSamples() {
    var t = todayDate(), ti = todayIso();
    var ago = function (n) { return isoOf(addDays(t, -n)); };
    var soon = function (n) { return isoOf(addDays(t, n)); };
    return [
      {
        id: 'sample-bank', name: '예시 은행', site: 'https://www.example.com/bank', category: '은행·금융', loginId: 'example_user01', loginMethod: '일반 ID',
        hint: 'ab12 패턴 · 뒤 4자리 기억 (예시)', vaultLocation: '기억/직접', twofa: '없음', recovery: '가족 수첩 1쪽 (예시)', checkInterval: 3, lastChecked: ti, expiryDate: null,
        memo: '예시 항목이에요. 새 계정을 추가할 때는 ＋ 새 계정, 고칠 때는 ✏️ 편집을 눌러 주세요.', tags: ['예시', '금융'], favorite: true, useCount: 0, lastUsed: null, sample: true, hintRisk: false, createdAt: ti
      },
      {
        id: 'sample-mail', name: '예시 메일', site: 'https://mail.example.com', category: '이메일', loginId: 'miyeong@example.com', loginMethod: '구글',
        hint: 'ab12 패턴 · 뒤 4자리 기억 (예시)', vaultLocation: 'Google 비밀번호 관리자', twofa: '앱 OTP', recovery: 'Printed 2026 (예시)', checkInterval: 6, lastChecked: ago(245), expiryDate: null,
        memo: '예시 항목 — 8개월 전에 점검해서 기한이 지났어요. 보안 진단실에서 확인해 보세요.', tags: ['예시', '메일'], favorite: false, useCount: 0, lastUsed: null, sample: true, hintRisk: false, createdAt: ti
      },
      {
        id: 'sample-gov', name: '예시 공공기관', site: 'https://www.example.com/gov', category: '정부·세무', loginId: 'example_id_03', loginMethod: '공동인증서',
        hint: '앞자리 4자리 기억 · 패턴 (예시)', vaultLocation: '삼성 패스', twofa: '없음', recovery: '집 서류함 (예시)', checkInterval: 12, lastChecked: ago(150), expiryDate: soon(12),
        memo: '예시 항목 — 공동인증서 만료일이 12일 남았어요.', tags: ['예시', '인증서'], favorite: false, useCount: 0, lastUsed: null, sample: true, hintRisk: false, createdAt: ti
      }
    ];
  }

  function seedFixedSamples() {
    var t = todayDate(), td = t.getDate(), ym = t.getMonth() + 1, ti = isoOf(t);
    var day1 = td;
    var day2 = Math.min(31, td + 5);
    var day3 = td > 18 ? td - 10 : td + 10;
    return [
      {
        id: 'sample-fc1', name: '예시 대출 이자', category: '대출이자', day: day1, cycle: 'monthly', anchorMonth: ym, amount: 412000, variable: true,
        account: '○○은행 주택담보대출(끝 1234)', linkedAccountId: 'sample-bank',
        memo: '예시 — 연 4.2% 변동금리 · 만기 2031.05.20 · 중도상환수수료 0.7% · 담당 지점 054-000-0000', paid: {}, sample: true, createdAt: ti
      },
      {
        id: 'sample-fc2', name: '예시 카페 월세', category: '임대료·관리비', day: day2, cycle: 'monthly', anchorMonth: ym, amount: 1650000, variable: false,
        account: '○○은행 사업자통장(끝 5678)', linkedAccountId: '',
        memo: '예시 — 마초마린 임대료 · 관리비 별도 · 자동이체', paid: {}, sample: true, createdAt: ti
      },
      {
        id: 'sample-fc3', name: '예시 통신비', category: '통신·구독', day: day3, cycle: 'monthly', anchorMonth: ym, amount: 66000, variable: false,
        account: '○○카드 자동이체(끝 9012)', linkedAccountId: '',
        memo: '예시 — 휴대폰 + 매장 인터넷 결합', paid: {}, sample: true, createdAt: ti
      }
    ];
  }

  /* ============================================================
   * 4. 잠금 화면 · 잠금 · 자동 잠금
   * ============================================================ */
  function validatePassword(pw) {
    if (/^\d{4,8}$/.test(pw)) return { ok: true, label: '숫자 PIN' };
    if (pw.length >= 6 && pw.length <= 64 && /[A-Za-z]/.test(pw) && /^[\x21-\x7E]+$/.test(pw)) return { ok: true, label: '영문·숫자 암호' };
    return { ok: false, msg: '마스터 암호는 숫자 4~8자리, 또는 영문이 들어간 6자 이상(특수문자 가능)으로 정해 주세요.' };
  }
  function passwordScore(pw) {
    if (!pw) return 0;
    var s = 0;
    if (pw.length >= 4) s += 15;
    if (pw.length >= 6) s += 15;
    if (pw.length >= 8) s += 15;
    if (pw.length >= 12) s += 15;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s += 15;
    if (/\d/.test(pw)) s += 10;
    if (/[^A-Za-z0-9]/.test(pw)) s += 10;
    if (/^\d+$/.test(pw) && pw.length <= 4) s = Math.min(s, 25);
    return Math.min(100, s);
  }
  function pwStrengthLabel(score) { return score >= 80 ? '매우 강함' : score >= 55 ? '강함' : score >= 30 ? '보통' : '약함'; }

  function updateSetupStrength() {
    var pw = $('#setupPw').value || '';
    var sc = passwordScore(pw);
    var box = $('#setupStrength');
    box.firstElementChild.firstElementChild.style.width = sc + '%';
    box.lastElementChild.textContent = pw ? '암호 강도 · ' + pwStrengthLabel(sc) : '암호 강도';
    box.setAttribute('data-level', sc >= 80 ? '4' : sc >= 55 ? '3' : sc >= 30 ? '2' : '1');
  }

  function resetLockForms() {
    var f1 = $('#setupForm'), f2 = $('#unlockForm');
    if (f1) { f1.reset(); }
    if (f2) { f2.reset(); }
    var ack = $('#setupAck'); if (ack) ack.checked = false;
    var sb = $('#setupBtn'); if (sb) { sb.disabled = false; sb.textContent = '🔐 내 수첩 열기'; }
    var ub = $('#unlockBtn'); if (ub) { ub.disabled = false; ub.textContent = '🔓 잠금 풀기'; }
    var up = $('#unlockPw'); if (up) up.disabled = false;
    $$('.pw-eye').forEach(function (b) { b.textContent = '👁'; var i = document.getElementById(b.dataset.eye); if (i) i.type = 'password'; });
    updateSetupStrength();
  }

  function stopLockout() {
    if (lockoutTimer) { clearInterval(lockoutTimer); lockoutTimer = null; }
    lockoutUntil = 0;
    failCount = 0;
    var ub = $('#unlockBtn'); if (ub) { ub.disabled = false; ub.textContent = '🔓 잠금 풀기'; }
    var up = $('#unlockPw'); if (up) up.disabled = false;
  }

  function showLockScreen(mode, msg) {
    stopLockout();
    document.body.classList.add('is-locked');
    var app = $('#app'); if (app) app.hidden = true;
    var lock = $('#lockScreen'); if (lock) lock.hidden = false;
    var sf = $('#setupForm'), uf = $('#unlockForm');
    if (sf) sf.hidden = mode !== 'setup';
    if (uf) uf.hidden = mode !== 'unlock';
    var lm = $('#lockMsg'); if (lm) lm.textContent = msg || '';
    var ls = $('#lockSub');
    if (ls) ls.textContent = mode === 'setup' ? '처음이시군요. 나만의 마스터 암호를 만들어 주세요.' : '마스터 암호로 잠금을 풀어 주세요';
    resetLockForms();
    setTimeout(function () {
      var f = mode === 'setup' ? $('#setupPw') : $('#unlockPw');
      if (f) { try { f.focus({ preventScroll: true }); } catch (e) { try { f.focus(); } catch (e2) { } } }
    }, 60);
  }

  function lockShake() {
    var card = $('.lock-card');
    if (!card) return;
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
  }

  function clearAppDom() {
    ['cardGrid', 'watchSections', 'summaryGrid', 'handoverSheet', 'fcSummary', 'fcBody', 'catChips', 'infoBody'].forEach(function (id) {
      var n = document.getElementById(id); if (n) n.innerHTML = '';
    });
    var go = $('#genOutput'); if (go) go.textContent = '···';
    var sb1 = $('#sampleBar'); if (sb1) sb1.hidden = true;
    var sb2 = $('#fcSampleBar'); if (sb2) sb2.hidden = true;
    var sbar = $('#genStrengthBar'); if (sbar) sbar.style.width = '0%';
  }

  function lockNow(reason) {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    stopLockout();
    visibleHints.forEach(function (t) { clearTimeout(t); });
    visibleHints.clear();
    state = null;
    cryptoKey = null;
    genValue = '';
    fcMonth = null;
    fcSelectedDay = null;
    if (!$('#modalRoot').hidden) closeModal();
    clearAppDom();
    vaultRaw = readVault();
    var msg = reason === 'hidden' ? '다른 화면으로 나가서 자동으로 잠겼어요. 다시 풀어 주세요.'
      : reason === 'idle' ? '오래 쉬어서 자동으로 잠겼어요. 다시 풀어 주세요.'
        : reason === 'import' ? '백업을 불러왔어요. 백업의 마스터 암호로 풀어 주세요.'
          : '';
    showLockScreen(vaultRaw ? 'unlock' : 'setup', msg);
  }

  function resetIdle() {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    if (!state) return;
    var min = Number(state.settings && state.settings.autoLockMin) || 3;
    idleTimer = setTimeout(function () { lockNow('idle'); }, min * 60000);
  }

  function enterApp() {
    document.body.classList.remove('is-locked');
    var lock = $('#lockScreen'); if (lock) lock.hidden = true;
    var app = $('#app'); if (app) app.hidden = false;
    var n = todayDate();
    if (!fcMonth) fcMonth = { y: n.getFullYear(), m: n.getMonth() };
    renderAll();
    switchTab(activeTab || 'cards');
    resetIdle();
  }

  function handleSetupSubmit(e) {
    e.preventDefault();
    var pw = $('#setupPw').value, pw2 = $('#setupPw2').value, ack = $('#setupAck').checked;
    var lm = $('#lockMsg');
    var v = validatePassword(pw);
    if (!v.ok) { lm.textContent = v.msg; lockShake(); return; }
    if (pw !== pw2) { lm.textContent = '두 입력이 서로 달라요. 한 번 더 확인해 주세요.'; lockShake(); return; }
    if (!ack) { lm.textContent = '아래 확인 칸에 체크해 주세요. 마스터 암호는 되찾을 수 없어요.'; lockShake(); return; }
    var btn = $('#setupBtn');
    btn.disabled = true; btn.textContent = '🔐 암호문 만드는 중…';
    lm.textContent = '';
    var salt = randBytes(16);
    deriveKey(pw, salt, PBKDF2_ITER).then(function (key) {
      state = freshState();
      state.accounts = seedSamples();
      state.fixedCosts = seedFixedSamples();
      cryptoKey = key;
      vaultRaw = { v: 1, app: 'acct-vault', kdf: 'PBKDF2-SHA256', iter: PBKDF2_ITER, salt: toB64(salt) };
      return saveState();
    }).then(function () {
      btn.disabled = false; btn.textContent = '🔐 내 수첩 열기';
      $('#setupForm').reset();
      enterApp();
      toast('수첩을 만들었어요. 예시 항목 3개와 예시 고정비 3개로 구조를 보여 드려요.');
    }).catch(function () {
      btn.disabled = false; btn.textContent = '🔐 내 수첩 열기';
      lm.textContent = '암호문을 만드는 중 문제가 생겼어요. 다시 시도해 주세요.';
    });
  }

  function startLockout() {
    lockoutUntil = Date.now() + 10000;
    var ub = $('#unlockBtn'), up = $('#unlockPw'), lm = $('#lockMsg');
    ub.disabled = true; up.disabled = true;
    if (lockoutTimer) clearInterval(lockoutTimer);
    var tick = function () {
      var remain = Math.ceil((lockoutUntil - Date.now()) / 1000);
      if (remain <= 0) {
        clearInterval(lockoutTimer); lockoutTimer = null;
        failCount = 0; lockoutUntil = 0;
        ub.disabled = false; up.disabled = false;
        lm.textContent = '이제 다시 시도할 수 있어요.';
        try { up.focus(); } catch (e) { }
        return;
      }
      lm.textContent = '암호를 5번 틀렸어요. ' + remain + '초 후에 다시 시도할 수 있어요.';
    };
    tick();
    lockoutTimer = setInterval(tick, 250);
    lockShake();
  }

  function handleUnlockSubmit(e) {
    e.preventDefault();
    if (Date.now() < lockoutUntil) return;
    var up = $('#unlockPw'), ub = $('#unlockBtn'), lm = $('#lockMsg');
    var pw = up.value;
    if (!pw) { lm.textContent = '마스터 암호를 입력해 주세요.'; up.focus(); return; }
    var v = readVault();
    if (!v) { showLockScreen('setup', ''); return; }
    ub.disabled = true; ub.textContent = '🔓 확인 중…';
    decryptVault(v, pw).then(function (res) {
      ub.disabled = false; ub.textContent = '🔓 잠금 풀기';
      if (!res.ok) {
        failCount++;
        up.value = '';
        try { up.focus(); } catch (e) { }
        if (failCount >= 5) { startLockout(); }
        else { lm.textContent = '암호가 맞지 않아요. (' + failCount + '/5회)'; lockShake(); }
        return;
      }
      failCount = 0;
      state = normalizeState(res.state);
      cryptoKey = res.key;
      vaultRaw = v;
      lm.textContent = '';
      up.value = '';
      enterApp();
    }).catch(function () {
      ub.disabled = false; ub.textContent = '🔓 잠금 풀기';
      lm.textContent = '잠금을 푸는 중 문제가 생겼어요. 다시 시도해 주세요.';
    });
  }

  /* ============================================================
   * 5. 토스트 · 모달 · 탭
   * ============================================================ */
  function toast(msg, ms) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-show'); }, ms || 2600);
  }

  function openModal(opts) {
    opts = opts || {};
    var root = $('#modalRoot');
    if (root.hidden) {
      root.hidden = false;
      document.body.classList.add('modal-open');
      if (!modalHistoryPushed) {
        try { history.pushState({ acctModal: true }, ''); modalHistoryPushed = true; } catch (e) { }
      }
      requestAnimationFrame(function () { root.classList.add('is-show'); });
    }
    modalOnClose = opts.onClose || null;
    setTimeout(function () { var s = root.querySelector('.modal-sheet'); if (s) { try { s.focus(); } catch (e) { } } }, 40);
  }

  function closeModal(fromPop) {
    var root = $('#modalRoot');
    if (!root || root.hidden) return;
    root.classList.remove('is-show');
    root.hidden = true;
    document.body.classList.remove('modal-open');
    var cb = modalOnClose; modalOnClose = null;
    if (cb) cb();
    /* 뒤로가기 항목은 버튼으로 닫을 때 굳이 되돌리지 않고 남겨 두어, 다음 모달이 그 항목을 재사용한다.
       (연속 확인 모달에서 history.back() 경쟁으로 새 모달이 닫히는 문제 방지)
       실제 뒤로가기(popstate)가 오면 열린 모달은 닫고, 닫힌 상태면 항목만 회수한다. */
    if (fromPop) modalHistoryPushed = false;
  }

  function openConfirm(opts) {
    return new Promise(function (resolve) {
      confirmResolve = resolve;
      $('#modalTitle').textContent = opts.title || '확인';
      $('#modalBody').innerHTML = '<div class="confirm-body">' + (opts.body || '') + '</div>' +
        '<div class="form-actions"><button type="button" class="btn btn-ghost" data-modal-close>' + esc(opts.cancelLabel || '취소') + '</button>' +
        '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" id="confirmYes">' + esc(opts.confirmLabel || '확인') + '</button></div>';
      openModal({
        onClose: function () {
          if (confirmResolve) { var r = confirmResolve; confirmResolve = null; r(false); }
        }
      });
      $('#confirmYes').addEventListener('click', function () {
        var r = confirmResolve; confirmResolve = null;
        closeModal();
        if (r) r(true);
      });
    });
  }

  function switchTab(name) {
    activeTab = name;
    $$('.tab').forEach(function (b) {
      var on = b.dataset.tab === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    if (name === 'watchtower') renderWatchtower();
    if (name === 'handover') renderHandover();
    if (name === 'generator') { syncGenMode(); renderGenerator(); }
    if (name === 'fixed') renderFixed();
    if (name === 'settings') renderSettings();
    try { window.scrollTo(0, 0); } catch (e) { }
  }

  /* ============================================================
   * 6. 내 계정 카드
   * ============================================================ */
  function normalizeUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[\w-]+(\.[\w-]+)+([\/?#].*)?$/i.test(u)) return 'https://' + u;
    return '';
  }
  function hostOf(u) {
    var n = normalizeUrl(u);
    if (!n) return String(u || '');
    try { return new URL(n).hostname.replace(/^www\./, ''); } catch (e) { return n; }
  }
  function dueInfo(a, today) {
    var interval = Number(a.checkInterval) || 6;
    var base = parseISO(a.lastChecked) || parseISO(a.createdAt) || today;
    var next = addMonthsToDate(base, interval);
    var diff = daysBetween(today, next);
    return { next: next, diff: diff, overdue: diff < 0, daysOver: diff < 0 ? -diff : 0, interval: interval };
  }
  function ddayBadge(diff) {
    if (diff < 0) return '<span class="badge badge-danger">D+' + (-diff) + ' · 만료</span>';
    if (diff === 0) return '<span class="badge badge-danger">D-Day</span>';
    if (diff <= 30) return '<span class="badge badge-warn">D-' + diff + '</span>';
    return '<span class="badge badge-info">D-' + diff + '</span>';
  }

  function filteredAccounts() {
    var q = (ui.search || '').trim().toLowerCase();
    var list = state.accounts.filter(function (a) {
      if (ui.cat !== '전체' && a.category !== ui.cat) return false;
      if (!q) return true;
      var hay = [a.name, a.loginId, a.memo, (a.tags || []).join(' '), a.site, a.hint].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    var cmp;
    if (ui.sort === 'name') cmp = function (x, y) { return String(x.name || '').localeCompare(String(y.name || ''), 'ko'); };
    else if (ui.sort === 'checked') cmp = function (x, y) { return String(y.lastChecked || '').localeCompare(String(x.lastChecked || '')); };
    else if (ui.sort === 'expiry') cmp = function (x, y) { return String(x.expiryDate || '9999-12-31').localeCompare(String(y.expiryDate || '9999-12-31')) || String(x.name || '').localeCompare(String(y.name || ''), 'ko'); };
    else cmp = function (x, y) { return (Number(y.useCount) || 0) - (Number(x.useCount) || 0) || String(x.name || '').localeCompare(String(y.name || ''), 'ko'); };
    list.sort(function (x, y) { return ((y.favorite ? 1 : 0) - (x.favorite ? 1 : 0)) || cmp(x, y); });
    return list;
  }

  function accountCardHtml(a) {
    var meta = CAT_META[a.category] || CAT_META['쇼핑·기타'];
    var today = todayDate();
    var hintVisible = visibleHints.has(a.id);
    var di = dueInfo(a, today);
    var twofa = a.twofa || '없음';
    var url = normalizeUrl(a.site);
    var lm = a.loginMethod || '일반 ID';

    var hintHtml;
    if (a.hint) {
      hintHtml = '<div class="hint-box' + (hintVisible ? ' is-open' : '') + '">' +
        '<div class="hint-main"><span class="hint-label">앞자리 힌트</span>' +
        (hintVisible
          ? '<span class="hint-val" data-hint-val="' + esc(a.id) + '">' + esc(a.hint) + '</span>'
          : '<span class="hint-mask" aria-label="가려진 힌트">••••</span>') +
        '</div>' +
        '<button type="button" class="eye-btn' + (hintVisible ? ' is-open' : '') + '" data-action="toggle-hint" data-id="' + esc(a.id) + '" aria-label="' + (hintVisible ? '힌트 가리기' : '힌트 잠깐 보기') + '" aria-pressed="' + hintVisible + '">' + (hintVisible ? '🙈' : '👁') + '</button>' +
        '<span class="badge badge-safe">끝 2자리 제외</span>' +
        (hintVisible ? '<span class="hint-timer">10초 뒤 자동으로 다시 가려져요</span>' : '') +
        '</div>';
    } else {
      hintHtml = '<div class="hint-box empty"><div class="hint-main"><span class="hint-label">앞자리 힌트</span><span class="hint-none">아직 없음 — ✏️ 편집에서 적어 두세요</span></div></div>';
    }

    var dueBadge = di.overdue
      ? '<span class="badge badge-danger">점검 ' + di.daysOver + '일 지남</span>'
      : (di.diff <= 7 ? '<span class="badge badge-warn">점검 D-' + di.diff + '</span>' : '<span class="badge badge-info">다음 점검 D-' + di.diff + '</span>');

    var expiryHtml = '';
    if (a.expiryDate) {
      var ed = parseISO(a.expiryDate);
      if (ed) {
        var diff = daysBetween(today, ed);
        expiryHtml = '<div class="kv"><span class="k">만료일</span><span class="v wrap">' + fmtK(ed) + ' ' + ddayBadge(diff) + '</span></div>';
      }
    }

    var twofaBadge = twofa === '없음'
      ? '<span class="badge badge-warn">2차 인증 없음</span>'
      : '<span class="badge badge-safe">2차 인증 · ' + esc(twofa) + '</span>';

    var tagsHtml = (a.tags || []).map(function (t) { return '<span class="tag">#' + esc(t) + '</span>'; }).join('');

    return '<article class="acct-card' + (a.sample ? ' is-sample' : '') + '" data-card-id="' + esc(a.id) + '" style="--cat-grad:' + meta.grad + '">' +
      '<div class="acct-top">' +
        '<div class="cat-orb" aria-hidden="true">' + meta.emoji + '</div>' +
        '<div class="acct-title">' +
          '<h3 class="acct-name">' + esc(a.name) +
            (a.sample ? ' <span class="badge badge-sample">예시</span>' : '') +
            (a.favorite ? ' <span class="badge badge-fav">⭐ 즐겨찾기</span>' : '') +
            (a.hintRisk ? ' <span class="badge badge-danger">⚠ 전체 비번 의심</span>' : '') +
          '</h3>' +
          '<div class="acct-badges">' +
            '<span class="badge badge-cat">' + meta.emoji + ' ' + esc(a.category) + '</span>' +
            '<span class="lm-badge lm-' + (LM_SLUG[lm] || 'id') + '">' + (LM_ICON[lm] || '🔑') + ' ' + esc(lm) + '</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="fav-btn' + (a.favorite ? ' is-on' : '') + '" data-action="toggle-fav" data-id="' + esc(a.id) + '" aria-label="' + (a.favorite ? '즐겨찾기 해제' : '즐겨찾기') + '" aria-pressed="' + !!a.favorite + '">' + (a.favorite ? '⭐' : '☆') + '</button>' +
      '</div>' +
      (url ? '<a class="site-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" data-action="open-site" data-id="' + esc(a.id) + '">🌐 ' + esc(hostOf(url)) + ' <span class="ext">↗</span></a>' : '') +
      '<div class="kv"><span class="k">아이디</span><span class="v" title="' + esc(a.loginId || '') + '">' + esc(a.loginId || '—') + '</span>' +
        (a.loginId ? '<button type="button" class="copy-btn" data-action="copy-id" data-id="' + esc(a.id) + '" aria-label="아이디 복사">📋 복사</button>' : '') +
      '</div>' +
      hintHtml +
      '<div class="card-rows">' +
        '<div class="kv"><span class="k">비번 금고</span><span class="v"><span class="vault-chip">🗄️ ' + esc(a.vaultLocation || '기억/직접') + '</span></span></div>' +
        '<div class="kv"><span class="k">2차 인증</span><span class="v wrap">' + twofaBadge + '</span></div>' +
        '<div class="kv"><span class="k">복구코드</span><span class="v" title="' + esc(a.recovery || '') + '">' + esc(a.recovery || '—') + '</span></div>' +
        '<div class="kv"><span class="k">점검</span><span class="v wrap">' + di.interval + '개월 주기 · 최근 ' + (a.lastChecked ? fmtK(parseISO(a.lastChecked)) : '기록 없음') + ' ' + dueBadge + '</span></div>' +
        expiryHtml +
        (a.memo ? '<div class="memo" title="' + esc(a.memo) + '">📝 ' + esc(a.memo) + '</div>' : '') +
      '</div>' +
      '<div class="acct-foot">' +
        '<div class="tag-row">' + tagsHtml + (a.sample ? '<span class="sample-note">구조 예시 항목</span>' : '') + '</div>' +
        '<div class="acct-actions">' +
          '<button type="button" class="btn btn-small btn-ghost" data-action="edit" data-id="' + esc(a.id) + '">✏️ 편집</button>' +
          '<button type="button" class="btn btn-small btn-soft-danger" data-action="del" data-id="' + esc(a.id) + '">🗑 삭제</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderHeader() {
    if (!state) return;
    var today = todayDate();
    var overdue = 0, fav = 0;
    state.accounts.forEach(function (a) {
      if (a.favorite) fav++;
      if (dueInfo(a, today).overdue) overdue++;
    });
    var st = $('#statTotal'); if (st) st.textContent = state.accounts.length;
    var sf = $('#statFav'); if (sf) sf.textContent = fav;
    var sd = $('#statDue'); if (sd) sd.textContent = overdue;
  }

  function renderSampleBars() {
    if (!state) return;
    var nA = state.accounts.filter(function (a) { return a.sample; }).length;
    var nF = state.fixedCosts.filter(function (c) { return c.sample; }).length;
    var b1 = $('#sampleBar'); if (b1) b1.hidden = nA === 0;
    var b2 = $('#fcSampleBar'); if (b2) b2.hidden = nF === 0;
  }

  function renderCategoryChips() {
    if (!state) return;
    var counts = { '전체': state.accounts.length };
    CATEGORIES.forEach(function (c) { counts[c] = state.accounts.filter(function (a) { return a.category === c; }).length; });
    var all = ['전체'].concat(CATEGORIES);
    $('#catChips').innerHTML = all.map(function (c) {
      var emoji = c === '전체' ? '🗂️' : (CAT_META[c] || {}).emoji;
      return '<button type="button" class="chip' + (ui.cat === c ? ' is-active' : '') + '" data-cat="' + esc(c) + '" aria-pressed="' + (ui.cat === c) + '">' +
        '<span aria-hidden="true">' + emoji + '</span>' + esc(c) + '<span class="cnt">' + (counts[c] || 0) + '</span></button>';
    }).join('');
  }

  function renderCards() {
    if (!state) return;
    renderHeader();
    renderCategoryChips();
    renderSampleBars();
    var grid = $('#cardGrid');
    var list = filteredAccounts();
    if (!list.length) {
      if (!state.accounts.length) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-orb">📇</div><h3>아직 계정이 없어요</h3><p>＋ 새 계정을 눌러 첫 계정을 추가해 보세요.<br>전체 비밀번호는 넣지 말고, <b>앞자리 힌트</b>와 <b>저장한 곳</b>만 적어요.</p><button type="button" class="btn btn-primary" data-action="add">＋ 새 계정 추가</button></div>';
      } else {
        grid.innerHTML = '<div class="empty-state"><div class="empty-orb">🔍</div><h3>찾는 계정이 없어요</h3><p>검색어나 카테고리를 바꿔 보세요.</p><button type="button" class="btn btn-ghost" data-action="reset-filter">검색·카테고리 초기화</button></div>';
      }
      return;
    }
    grid.innerHTML = list.map(accountCardHtml).join('');
  }

  function optionsHtml(list, selected) {
    return list.map(function (o) { return '<option value="' + esc(o) + '"' + (o === selected ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('');
  }

  function looksLikeFullPassword(s) {
    if (!s) return false;
    var t = String(s).replace(/\s+/g, '');
    if (t.length < 10) return false;
    if (/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(t)) return false; /* 한글이 섞인 힌트 메모는 제외 */
    if (!/^[\x21-\x7E]+$/.test(t)) return false;   /* 영문·숫자·기호만으로 된 문자열만 검사 */
    var hasLower = /[a-z]/.test(t), hasUpper = /[A-Z]/.test(t), hasDigit = /\d/.test(t), hasSym = /[^A-Za-z0-9]/.test(t);
    var classes = (hasLower || hasUpper ? 1 : 0) + (hasDigit ? 1 : 0) + (hasSym ? 1 : 0);
    if (classes >= 3) return true;
    if (classes >= 2 && t.length >= 12) return true;
    if (hasLower && hasUpper && hasDigit && t.length >= 10) return true;
    return false;
  }

  function accountFormHtml(a, isNew) {
    var linkOpts = '<option value="">연결 안 함</option>';
    state.accounts.filter(function (x) { return x.id !== a.id; }).forEach(function (x) {
      linkOpts += '<option value="' + esc(x.id) + '"' + (x.id === a.linkedAccountId ? ' selected' : '') + '>' + esc(x.name) + '</option>';
    });
    return '<form id="acctForm" class="form-grid" novalidate>' +
      '<input type="hidden" name="id" value="' + esc(a.id || '') + '">' +
      '<div class="form-field span2"><label class="field-label" for="fName">서비스명 <b class="req">*</b></label><input id="fName" name="name" type="text" maxlength="60" placeholder="예: 포항은행 · 네이버 · 국세청 홈택스" value="' + esc(a.name || '') + '"></div>' +
      '<div class="form-field"><label class="field-label" for="fSite">웹사이트 주소</label><input id="fSite" name="site" type="url" placeholder="https://..." value="' + esc(a.site || '') + '"></div>' +
      '<div class="form-field"><label class="field-label" for="fCategory">카테고리</label><select id="fCategory" name="category">' + optionsHtml(CATEGORIES, a.category || CATEGORIES[0]) + '</select></div>' +
      '<div class="form-field"><label class="field-label" for="fLoginId">아이디 / 가입 이메일</label><input id="fLoginId" name="loginId" type="text" maxlength="80" placeholder="아이디 또는 이메일" value="' + esc(a.loginId || '') + '"></div>' +
      '<div class="form-field"><label class="field-label" for="fLoginMethod">로그인 방식</label><select id="fLoginMethod" name="loginMethod">' + optionsHtml(LOGIN_METHODS, a.loginMethod || '일반 ID') + '</select></div>' +
      '<div class="form-field span2"><label class="field-label" for="fHint">앞자리 힌트 · 패턴 메모 <small>끝 2~3자리는 빼고 적어 주세요</small></label>' +
        '<textarea id="fHint" name="hint" rows="2" maxlength="200" placeholder="예: 1q2w3e로 시작 · ○○이 이름 + 숫자 2개 (끝 2자리 제외)">' + esc(a.hint || '') + '</textarea>' +
        '<div id="fHintLive" class="soft-warn" hidden>⚠ 혹시 전체 비밀번호를 넣으셨나요? 끝 2자리는 빼고 힌트만 적어 두시는 게 안전해요.</div></div>' +
      '<div class="form-field"><label class="field-label" for="fVault">실제 비번 저장 금고 위치</label><select id="fVault" name="vaultLocation">' + optionsHtml(VAULT_LOCS, a.vaultLocation || VAULT_LOCS[0]) + '</select></div>' +
      '<div class="form-field"><label class="field-label" for="fTwofa">2차 인증(2FA) 방식</label><select id="fTwofa" name="twofa">' + optionsHtml(TWOFA_OPTS, a.twofa || '없음') + '</select></div>' +
      '<div class="form-field"><label class="field-label" for="fRecovery">비상 복구코드 보관 위치</label><input id="fRecovery" name="recovery" type="text" maxlength="100" placeholder="예: 집 서류함 · 종이 수첩 뒤쪽" value="' + esc(a.recovery || '') + '"></div>' +
      '<div class="form-field"><label class="field-label" for="fInterval">점검 주기</label><select id="fInterval" name="checkInterval">' + [3, 6, 12].map(function (m) { return '<option value="' + m + '"' + (Number(a.checkInterval || 6) === m ? ' selected' : '') + '>' + m + '개월</option>'; }).join('') + '</select></div>' +
      '<div class="form-field"><label class="field-label" for="fLastChecked">최근 점검일</label><input id="fLastChecked" name="lastChecked" type="date" value="' + esc(a.lastChecked || todayIso()) + '"></div>' +
      '<div class="form-field"><label class="field-label" for="fExpiry">만료일 <small>인증서·구독·PASS 등</small></label><input id="fExpiry" name="expiryDate" type="date" value="' + esc(a.expiryDate || '') + '"></div>' +
      '<div class="form-field"><label class="field-label" for="fTags">태그 <small>쉼표로 구분</small></label><input id="fTags" name="tags" type="text" maxlength="120" placeholder="예: 급여, 사업자, 2027" value="' + esc((a.tags || []).join(', ')) + '"></div>' +
      '<div class="form-field span2"><label class="field-label" for="fMemo">메모 <small>가입 명의 · 담당자 · 고객센터 번호 등</small></label><textarea id="fMemo" name="memo" rows="2" maxlength="500" placeholder="예: 가입 명의 박미영 · 고객센터 1588-0000 · 지점 054-000-0000">' + esc(a.memo || '') + '</textarea></div>' +
      '<div class="form-field"><label class="field-label" for="fFavWrap">즐겨찾기</label><label class="switch-line small" id="fFavWrap"><input type="checkbox" id="fFav" name="favorite"' + (a.favorite ? ' checked' : '') + '><span>⭐ 즐겨찾기 (목록 맨 위에 고정)</span></label></div>' +
      '<div id="fHintWarn" class="soft-warn danger span2" hidden>⚠ <b>혹시 전체 비밀번호를 넣으셨나요?</b> 끝 2자리는 빼고 힌트만 적어 두시는 게 안전해요. 그래도 이대로 저장하려면 아래 버튼을 한 번 더 눌러 주세요.</div>' +
      '<div id="fErr" class="form-err span2" role="alert" hidden></div>' +
      '<div class="form-actions span2"><button type="button" class="btn btn-ghost" data-modal-close>취소</button><button type="submit" class="btn btn-primary" id="acctSaveBtn">' + (isNew ? '＋ 계정 추가하기' : '💾 저장하기') + '</button></div>' +
      '</form>';
  }

  function openAccountModal(id) {
    if (!state) return;
    var a = id ? state.accounts.find(function (x) { return x.id === id; }) : null;
    var isNew = !a;
    var data = a || { id: '', name: '', site: '', category: CATEGORIES[0], loginId: '', loginMethod: '일반 ID', hint: '', vaultLocation: VAULT_LOCS[0], twofa: '없음', recovery: '', checkInterval: 6, lastChecked: todayIso(), expiryDate: '', memo: '', tags: [], favorite: false };
    $('#modalTitle').textContent = isNew ? '＋ 새 계정 추가' : '✏️ 계정 편집';
    $('#modalBody').innerHTML = accountFormHtml(data, isNew);
    openModal();
    var form = $('#acctForm');
    var hintEl = $('#fHint');
    var live = $('#fHintLive');
    var btn = $('#acctSaveBtn');
    var baseLabel = btn.textContent;
    hintEl.addEventListener('input', function () {
      live.hidden = !looksLikeFullPassword(hintEl.value);
      if (form.dataset.acked === '1') {
        form.dataset.acked = '';
        $('#fHintWarn').hidden = true;
        btn.textContent = baseLabel;
        btn.classList.remove('btn-danger'); btn.classList.add('btn-primary');
      }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('#fErr');
      var name = ($('#fName').value || '').trim();
      if (!name) { err.textContent = '서비스명을 입력해 주세요.'; err.hidden = false; $('#fName').focus(); return; }
      var hint = (hintEl.value || '').trim();
      var suspicious = looksLikeFullPassword(hint);
      if (suspicious && form.dataset.acked !== '1') {
        $('#fHintWarn').hidden = false;
        form.dataset.acked = '1';
        btn.textContent = '그래도 이대로 저장하기';
        btn.classList.remove('btn-primary'); btn.classList.add('btn-danger');
        try { $('#fHintWarn').scrollIntoView({ block: 'nearest' }); } catch (e2) { }
        return;
      }
      var siteRaw = ($('#fSite').value || '').trim();
      var site = siteRaw ? (normalizeUrl(siteRaw) || siteRaw) : '';
      var tags = ($('#fTags').value || '').split(/[,，]/).map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 12);
      var payload = {
        name: name, site: site, category: $('#fCategory').value, loginId: ($('#fLoginId').value || '').trim(), loginMethod: $('#fLoginMethod').value,
        hint: hint, vaultLocation: $('#fVault').value, twofa: $('#fTwofa').value, recovery: ($('#fRecovery').value || '').trim(),
        checkInterval: Number($('#fInterval').value) || 6, lastChecked: $('#fLastChecked').value || todayIso(), expiryDate: $('#fExpiry').value || null,
        memo: ($('#fMemo').value || '').trim(), tags: tags, favorite: $('#fFav').checked, hintRisk: suspicious, updatedAt: new Date().toISOString()
      };
      var saveId;
      if (isNew) {
        saveId = newId('acct');
        state.accounts.unshift(Object.assign({ id: saveId, useCount: 0, lastUsed: null, sample: false, createdAt: todayIso() }, payload));
      } else {
        saveId = a.id;
        Object.assign(a, payload);
      }
      saveState().then(function () {
        closeModal();
        renderAll();
        renderFixed();
        toast(isNew ? '계정을 추가했어요' : '계정을 저장했어요');
      });
    });
  }

  function toggleHint(id) {
    if (!state) return;
    if (visibleHints.has(id)) {
      clearTimeout(visibleHints.get(id));
      visibleHints['delete'](id);
      renderCards();
      return;
    }
    visibleHints.set(id, setTimeout(function () {
      visibleHints['delete'](id);
      if (state) renderCards();
    }, 10000));
    renderCards();
    toast('힌트를 잠깐 보여 드려요. 10초 뒤 자동으로 다시 가려져요.', 2200);
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { }
    ta.remove();
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { legacyCopy(text); });
    }
    legacyCopy(text);
    return Promise.resolve();
  }

  function copyAccountId(id) {
    var a = state.accounts.find(function (x) { return x.id === id; });
    if (!a || !a.loginId) return;
    a.useCount = (Number(a.useCount) || 0) + 1;
    a.lastUsed = todayIso();
    copyText(a.loginId).then(function () {
      toast('아이디를 복사했어요. 끝 2자리 빼고 비밀번호를 직접 확인하세요.');
      return saveState();
    }).then(function () { renderCards(); });
  }

  function toggleFavorite(id) {
    var a = state.accounts.find(function (x) { return x.id === id; });
    if (!a) return;
    a.favorite = !a.favorite;
    saveState().then(function () { renderCards(); toast(a.favorite ? '⭐ 즐겨찾기에 올렸어요' : '즐겨찾기를 해제했어요', 1600); });
  }

  function deleteAccount(id) {
    var a = state.accounts.find(function (x) { return x.id === id; });
    if (!a) return;
    openConfirm({
      title: '계정 삭제', danger: true, confirmLabel: '🗑 삭제',
      body: '<p><b>‘' + esc(a.name) + '’</b> 계정 카드를 삭제할까요?</p><p class="confirm-sub">이 기기에서만 지워지고 되돌릴 수 없어요.</p>'
    }).then(function (ok) {
      if (!ok || !state) return;
      state.accounts = state.accounts.filter(function (x) { return x.id !== id; });
      if (visibleHints.has(id)) { clearTimeout(visibleHints.get(id)); visibleHints['delete'](id); }
      state.fixedCosts.forEach(function (c) { if (c.linkedAccountId === id) c.linkedAccountId = ''; });
      return saveState().then(function () { renderAll(); toast('계정을 삭제했어요'); });
    });
  }

  function clearSamples() {
    if (!state) return;
    var nA = state.accounts.filter(function (a) { return a.sample; }).length;
    var nF = state.fixedCosts.filter(function (c) { return c.sample; }).length;
    if (!nA && !nF) { toast('지울 예시 항목이 없어요'); return; }
    openConfirm({
      title: '예시 항목 지우기', confirmLabel: '예시 한 번에 지우기',
      body: '<p>예시 항목 <b>' + (nA + nF) + '개</b>(계정 ' + nA + ' · 고정비 ' + nF + ')를 지울까요?</p><p class="confirm-sub">직접 추가하거나 고친 기록은 그대로 남아요.</p>'
    }).then(function (ok) {
      if (!ok || !state) return;
      state.accounts = state.accounts.filter(function (a) { return !a.sample; });
      state.fixedCosts = state.fixedCosts.filter(function (c) { return !c.sample; });
      return saveState().then(function () { renderAll(); toast('예시 항목을 지웠어요'); });
    });
  }

  function markChecked(id) {
    var a = state.accounts.find(function (x) { return x.id === id; });
    if (!a) return;
    a.lastChecked = todayIso();
    saveState().then(function () { renderAll(); toast('오늘 점검 완료로 표시했어요. 다음 점검일이 미뤄졌어요.'); });
  }

  /* ============================================================
   * 7. 보안 진단실
   * ============================================================ */
  function normHint(h) { return String(h || '').replace(/\s+/g, '').toLowerCase(); }

  function analyze() {
    var accs = state.accounts, today = todayDate();
    var overdue = [], twofaMissing = [], expiring = [], expired = [], riskyHint = [], dupGroups = [], dupAccounts = [];
    accs.forEach(function (a) {
      var di = dueInfo(a, today);
      if (di.overdue) overdue.push({ a: a, next: di.next, over: di.daysOver, diff: di.diff });
      if (!a.twofa || a.twofa === '없음') twofaMissing.push(a);
      if (a.expiryDate) {
        var ed = parseISO(a.expiryDate);
        if (ed) {
          var diff = daysBetween(today, ed);
          if (diff < 0) expired.push({ a: a, diff: diff });
          else if (diff <= 30) expiring.push({ a: a, diff: diff });
        }
      }
      if (a.hintRisk) riskyHint.push(a);
    });
    overdue.sort(function (x, y) { return y.over - x.over; });
    var prio = function (a) { return PRIORITY_CATS.indexOf(a.category) >= 0 ? 0 : 1; };
    twofaMissing.sort(function (x, y) { return prio(x) - prio(y) || String(x.name).localeCompare(String(y.name), 'ko'); });
    expired.sort(function (x, y) { return x.diff - y.diff; });
    expiring.sort(function (x, y) { return x.diff - y.diff; });

    var groups = new Map();
    accs.forEach(function (a) {
      var k = normHint(a.hint);
      if (k.length >= 2) {
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(a);
      }
    });
    groups.forEach(function (arr) { if (arr.length > 1) dupGroups.push(arr); });
    dupAccounts = dupGroups.reduce(function (acc, arr) { return acc.concat(arr); }, []);

    var priorityMissing = twofaMissing.filter(function (a) { return PRIORITY_CATS.indexOf(a.category) >= 0; });
    var normalMissing = twofaMissing.filter(function (a) { return PRIORITY_CATS.indexOf(a.category) < 0; });

    var deductions = [];
    function add(label, count, per, cap) { if (count > 0) deductions.push({ label: label, count: count, pts: Math.min(count * per, cap) }); }
    add('점검 기한 경과', overdue.length, 5, 20);
    add('우선 카테고리 2차 인증 미설정', priorityMissing.length, 8, 24);
    add('2차 인증 미설정', normalMissing.length, 3, 12);
    add('앞자리 힌트 중복 계정', dupAccounts.length, 6, 18);
    add('만료 지남', expired.length, 6, 18);
    add('30일 내 만료 임박', expiring.length, 3, 12);
    add('전체 비밀번호로 보이는 힌트', riskyHint.length, 5, 10);
    var penalty = deductions.reduce(function (s, d) { return s + d.pts; }, 0);
    var score = Math.max(0, Math.min(100, 100 - penalty));

    return {
      hasAccounts: accs.length > 0, score: score, deductions: deductions, penalty: penalty,
      overdue: overdue, twofaMissing: twofaMissing, priorityMissing: priorityMissing, normalMissing: normalMissing,
      expiring: expiring, expired: expired, riskyHint: riskyHint, dupGroups: dupGroups, dupAccounts: dupAccounts
    };
  }

  function gradeOf(score) {
    if (score >= 90) return { cls: 'g-best', text: '🏆 최상 — 아주 잘 관리하고 있어요' };
    if (score >= 75) return { cls: 'g-good', text: '✨ 양호 — 조금만 더 다듬으면 최상이에요' };
    if (score >= 55) return { cls: 'g-warn', text: '⚠️ 주의 — 보완할 항목이 있어요' };
    return { cls: 'g-danger', text: '🚨 위험 — 바로 점검이 필요해요' };
  }

  function renderWatchtower() {
    if (!state) return;
    var an = analyze();
    var scoreNum = $('#scoreNum'), arc = $('#scoreArc'), grade = $('#scoreGrade'), summary = $('#scoreSummary'), breakdown = $('#scoreBreakdown');
    if (!arc) return;
    var C = 2 * Math.PI * 50;
    arc.style.strokeDasharray = C.toFixed(1);

    if (!an.hasAccounts) {
      scoreNum.textContent = '—';
      arc.style.strokeDashoffset = C.toFixed(1);
      grade.className = 'grade-pill g-empty';
      grade.textContent = '계정을 먼저 추가해 주세요';
      summary.textContent = '「내 계정 카드」 탭에서 ＋ 새 계정으로 첫 계정을 추가하면 진단이 시작돼요.';
      breakdown.innerHTML = '';
      $('#summaryGrid').innerHTML = '';
      $('#watchSections').innerHTML = '<section class="watch-section"><p class="ok-line">계정을 추가하면 점수·중복·2FA·만료 진단이 여기에 나타나요.</p></section>';
      return;
    }

    scoreNum.textContent = an.score;
    arc.style.strokeDashoffset = (C * (1 - an.score / 100)).toFixed(1);

    var g = gradeOf(an.score);
    grade.className = 'grade-pill ' + g.cls;
    grade.textContent = g.text;
    if (an.penalty === 0) {
      summary.textContent = '감점 항목이 하나도 없어요. 이 상태를 유지해 주세요!';
    } else {
      summary.innerHTML = '지금은 <b>' + an.score + '점</b>이에요. 아래 ' + an.deductions.length + '가지 항목으로 <b>' + an.penalty + '점</b>이 빠졌어요. 고치면 점수가 바로 올라가요.';
    }
    breakdown.innerHTML = an.deductions.length
      ? an.deductions.map(function (d) { return '<li><span>' + esc(d.label) + ' · ' + d.count + '건</span><b>-' + d.pts + '점</b></li>'; }).join('')
      : '<li class="ok">✅ 감점 항목이 없어요. 아주 잘 관리하고 있어요!</li>';

    var nExp = an.expiring.length + an.expired.length;
    var cards = [
      { target: 'sec-overdue', icon: '⏰', label: '점검 기한 경과', n: an.overdue.length, sub: '주기 넘은 계정', grad: 'g-red' },
      { target: 'sec-twofa', icon: '🔐', label: '2차 인증 미설정', n: an.twofaMissing.length, sub: '우선 카테고리 ' + an.priorityMissing.length + '건', grad: 'g-amber' },
      { target: 'sec-dup', icon: '🔁', label: '앞자리 힌트 중복', n: an.dupAccounts.length, sub: an.dupGroups.length + '개 패턴', grad: 'g-violet' },
      { target: 'sec-expiry', icon: '📅', label: '만료 임박 (30일)', n: nExp, sub: '지남 ' + an.expired.length + '건 · 임박 ' + an.expiring.length + '건', grad: 'g-blue' }
    ];
    $('#summaryGrid').innerHTML = cards.map(function (c) {
      return '<button type="button" class="summary-card ' + c.grad + (c.n === 0 ? ' is-zero' : '') + '" data-scroll="' + c.target + '">' +
        '<span class="sum-orb">' + c.icon + '</span>' +
        '<span class="sum-text"><b class="sum-n">' + c.n + '</b><span class="sum-label">' + c.label + '</span><span class="sum-sub">' + c.sub + '</span></span>' +
        (c.n === 0 ? '<span class="sum-ok">OK</span>' : '') +
        '</button>';
    }).join('');

    var html = '';

    /* 1) 힌트 중복 */
    var dupBody = an.dupGroups.map(function (arr) {
      var pattern = arr[0].hint || '';
      return '<div class="watch-item"><span class="pattern-chip">패턴 “' + esc(pattern) + '”</span>' +
        arr.map(function (x) {
          return '<span class="watch-name">' + esc(x.name) + ' <span class="badge badge-cat">' + esc(x.category) + '</span></span>';
        }).join('<span class="plus">+</span>') +
        '<span class="watch-note">같은 앞자리 패턴 ' + arr.length + '개 계정</span></div>';
    }).join('');
    html += '<section class="watch-section" id="sec-dup"><div class="watch-head"><h3>🔁 앞자리 힌트 중복 경고 ' + countBadge(an.dupAccounts.length) + '</h3>' +
      '<p class="watch-desc">같은 앞자리 패턴을 여러 계정에 적어 두면 하나가 새면 여러 곳이 한꺼번에 위험해져요. 특히 금융·메일은 서로 다른 패턴이 안전해요.</p></div>' +
      (an.dupAccounts.length ? dupBody : '<p class="ok-line">✅ 중복된 앞자리 힌트가 없어요.</p>') + '</section>';

    /* 2) 점검 기한 경과 */
    var overdueBody = an.overdue.map(function (r) {
      var a = r.a;
      return '<div class="watch-item"><div class="watch-main"><b>' + esc(a.name) + '</b> <span class="badge badge-cat">' + esc(a.category) + '</span>' +
        '<span class="watch-sub">최근 점검 ' + (a.lastChecked ? fmtK(parseISO(a.lastChecked)) : '기록 없음') + ' · ' + (Number(a.checkInterval) || 6) + '개월 주기 · <b class="danger-text">' + r.over + '일 지남</b></span></div>' +
        '<button type="button" class="btn btn-small btn-primary" data-action="check-now" data-id="' + esc(a.id) + '">✅ 오늘 점검 완료</button></div>';
    }).join('');
    html += '<section class="watch-section" id="sec-overdue"><div class="watch-head"><h3>⏰ 점검 기한 경과 ' + countBadge(an.overdue.length) + '</h3>' +
      '<p class="watch-desc">점검 주기를 넘긴 계정이에요. 지금 확인했으면 <b>오늘 점검 완료</b>를 눌러 다음 점검일을 미뤄 주세요.</p></div>' +
      (an.overdue.length ? overdueBody : '<p class="ok-line">✅ 점검 기한을 넘긴 계정이 없어요.</p>') + '</section>';

    /* 3) 2FA 미설정 */
    var twofaBody = an.twofaMissing.map(function (a) {
      var p = PRIORITY_CATS.indexOf(a.category) >= 0;
      return '<div class="watch-item"><div class="watch-main"><b>' + esc(a.name) + '</b> <span class="badge badge-cat">' + esc(a.category) + '</span> ' +
        (p ? '<span class="badge badge-danger">우선</span>' : '') +
        '<span class="watch-sub">2차 인증이 ‘없음’이에요 · 로그인 방식 ' + esc(a.loginMethod || '—') + ' · 비번 금고 ' + esc(a.vaultLocation || '—') + '</span></div>' +
        '<button type="button" class="btn btn-small btn-ghost" data-action="edit" data-id="' + esc(a.id) + '">✏️ 설정하러 가기</button></div>';
    }).join('');
    html += '<section class="watch-section" id="sec-twofa"><div class="watch-head"><h3>🔐 2차 인증(2FA) 미설정 ' + countBadge(an.twofaMissing.length) + '</h3>' +
      '<p class="watch-desc">은행·금융 · 이메일 · 정부·세무 · 법인(대동기업) 계정을 먼저 챙겨요. 2차 인증을 켜면 비밀번호가 새어도 막아 줄 수 있어요.</p></div>' +
      (an.twofaMissing.length ? twofaBody : '<p class="ok-line">✅ 모든 계정에 2차 인증 방식이 적혀 있어요.</p>') + '</section>';

    /* 4) 만료 임박 레이더 */
    var expBody = an.expired.concat(an.expiring).map(function (r) {
      var a = r.a;
      return '<div class="watch-item"><div class="watch-main"><b>' + esc(a.name) + '</b> <span class="badge badge-cat">' + esc(a.category) + '</span>' +
        '<span class="watch-sub">만료일 ' + fmtK(parseISO(a.expiryDate)) + ' · ' + (r.diff < 0 ? '이미 ' + (-r.diff) + '일 지났어요' : (r.diff === 0 ? '오늘이 만료일이에요' : '앞으로 ' + r.diff + '일 남았어요')) + '</span></div>' +
        ddayBadge(r.diff) + '</div>';
    }).join('');
    html += '<section class="watch-section" id="sec-expiry"><div class="watch-head"><h3>📅 만료 임박 레이더 (30일) ' + countBadge(nExp) + '</h3>' +
      '<p class="watch-desc">인증서·구독·PASS처럼 만료일이 있는 계정이에요. 30일 안에 끝나는 항목만 모았어요.</p></div>' +
      (nExp ? expBody : '<p class="ok-line">✅ 30일 안에 만료되는 항목이 없어요.</p>') + '</section>';

    /* 5) 전체 비밀번호 의심 힌트 */
    if (an.riskyHint.length) {
      var riskBody = an.riskyHint.map(function (a) {
        return '<div class="watch-item"><div class="watch-main"><b>' + esc(a.name) + '</b> <span class="badge badge-cat">' + esc(a.category) + '</span>' +
          '<span class="watch-sub">힌트가 전체 비밀번호처럼 보여요. 끝 2~3자리는 빼고 패턴만 남겨 주세요.</span></div>' +
          '<button type="button" class="btn btn-small btn-ghost" data-action="edit" data-id="' + esc(a.id) + '">✏️ 고치기</button></div>';
      }).join('');
      html += '<section class="watch-section" id="sec-risk"><div class="watch-head"><h3>⚠️ 전체 비밀번호로 보이는 힌트 ' + countBadge(an.riskyHint.length) + '</h3>' +
        '<p class="watch-desc">10자 이상의 영문·숫자·특수문자 조합은 전체 비밀번호일 수 있어요. 안전하게 줄여 주세요.</p></div>' + riskBody + '</section>';
    }

    $('#watchSections').innerHTML = html;
  }

  function countBadge(n) {
    return '<span class="count-badge ' + (n > 0 ? 'danger' : 'ok') + '">' + n + '</span>';
  }

  /* ============================================================
   * 8. 비상 인계 지도
   * ============================================================ */
  function renderHandover() {
    if (!state) return;
    var sheet = $('#handoverSheet');
    if (!sheet) return;
    var accounts = state.accounts;
    var groups = [];
    CATEGORIES.forEach(function (c) {
      var list = accounts.filter(function (a) { return a.category === c; });
      if (list.length) groups.push({ c: c, list: list });
    });
    var others = accounts.filter(function (a) { return CATEGORIES.indexOf(a.category) < 0; });
    if (others.length) groups.push({ c: '기타', list: others });

    var now = todayDate();
    var fcRows = fcForMonth(now.getFullYear(), now.getMonth());
    var fcTotal = fcRows.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0);

    var headHint = hoIncludeHint ? '<th>앞자리 힌트</th>' : '';

    var accHtml = groups.length ? groups.map(function (g) {
      return '<h3 class="sheet-cat"><span>' + esc(g.c) + '</span><span>' + g.list.length + '건</span></h3>' +
        '<table class="sheet-table"><thead><tr><th>서비스</th><th>아이디 / 이메일</th><th>로그인 방식</th><th>비번 금고 위치</th><th>2차 인증 · 복구코드</th>' + headHint + '</tr></thead><tbody>' +
        g.list.map(function (a) {
          var dd = '';
          if (a.expiryDate) { var ed = parseISO(a.expiryDate); if (ed) dd = '<div class="sm">만료 ' + fmtK(ed) + '</div>'; }
          return '<tr>' +
            '<td><b>' + esc(a.name) + '</b>' + dd + (a.site ? '<div class="sm">' + esc(hostOf(a.site)) + '</div>' : '') + '</td>' +
            '<td>' + esc(a.loginId || '—') + '</td>' +
            '<td>' + esc(a.loginMethod || '—') + '</td>' +
            '<td>' + esc(a.vaultLocation || '—') + '</td>' +
            '<td>' + esc(a.twofa || '없음') + (a.recovery ? '<div class="sm">복구코드: ' + esc(a.recovery) + '</div>' : '') + '</td>' +
            (hoIncludeHint ? '<td>' + esc(a.hint || '—') + '</td>' : '') +
            '</tr>';
        }).join('') +
        '</tbody></table>';
    }).join('') : '<p class="sheet-empty">아직 등록된 계정 카드가 없어요.</p>';

    var fcHtml = fcRows.length ? '<h3 class="sheet-cat"><span>💸 월별 고정비 · 대출이자 출금 요약 (' + (now.getMonth() + 1) + '월)</span><span>' + fcRows.length + '건' + (hoIncludeAmount ? ' · 합계 ' + won(fcTotal) : '') + '</span></h3>' +
      '<table class="sheet-table fc-sheet-table"><thead><tr><th>출금일</th><th>분류</th><th>항목</th><th>주기</th>' + (hoIncludeAmount ? '<th>금액</th>' : '') + '<th>출금 계좌 별칭</th><th>메모</th></tr></thead><tbody>' +
      fcRows.map(function (r) {
        var c = r.c;
        return '<tr>' +
          '<td><b>' + r.date.getDate() + '일</b></td>' +
          '<td>' + esc(c.category) + '</td>' +
          '<td><b>' + esc(c.name) + '</b>' + (c.variable ? ' <span class="sm">(변동)</span>' : '') + '</td>' +
          '<td>' + esc(fcCycleLabel(c)) + '</td>' +
          (hoIncludeAmount ? '<td class="num">' + won(c.amount) + '</td>' : '') +
          '<td>' + esc(c.account || '—') + '</td>' +
          '<td class="sm">' + esc(c.memo || '—') + '</td>' +
          '</tr>';
      }).join('') +
      '</tbody>' + (hoIncludeAmount ? '<tfoot><tr><td colspan="4" class="num"><b>이번 달 합계</b></td><td class="num"><b>' + won(fcTotal) + '</b></td><td colspan="2"></td></tr></tfoot>' : '') + '</table>'
      : '<h3 class="sheet-cat"><span>💸 월별 고정비 · 대출이자 출금 요약</span><span>0건</span></h3><p class="sheet-empty">등록된 고정비가 없어요.</p>';

    sheet.innerHTML =
      '<div class="sheet-head"><div class="sheet-brand">🔐 내 계정 수첩 · 비상 인계 지도</div><div class="sheet-date">작성일 ' + fmtK(now) + '</div></div>' +
      '<h2 class="sheet-title">어디에 무엇이 있는지 — 비상 인계 지도</h2>' +
      '<p class="sheet-sub">가족이나 대동기업 업무 인계 때 이 한 장만 보여 주세요. 실제 비밀번호는 여기에 없고, 아래 <b>비번 금고 위치</b>에 적힌 곳에서 찾으면 됩니다. 로그인 방식과 2차 인증·복구코드 보관 위치도 함께 적었어요.</p>' +
      accHtml +
      '<div class="sheet-fc">' + fcHtml + '</div>' +
      '<div class="sheet-foot">' +
        '<p>⚠️ 이 지도에는 <b>실제 비밀번호가 없습니다.</b> 앞자리 힌트는 ' + (hoIncludeHint ? '<b>포함</b>되어 있으니 인쇄본 관리에 주의하세요.' : '<b>자동 제외</b>되었어요.') + ' 고정비 금액은 ' + (hoIncludeAmount ? '표시했어요.' : '숨겼어요.') + '</p>' +
        '<p class="sheet-sign">인계자: ____________________　　인수자: ____________________　　날짜: ______________</p>' +
      '</div>';
  }

  /* ============================================================
   * 9. 로컬 비번 생성기
   * ============================================================ */
  function randInt(max) {
    var limit = Math.floor(4294967296 / max) * max;
    var buf = new Uint32Array(1), x;
    do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limit);
    return x % max;
  }
  function pickOne(arr) { return arr[randInt(arr.length)]; }
  function shuffleArr(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = randInt(i + 1);
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function genModeValue() {
    var r = document.querySelector('input[name="genMode"]:checked');
    return r ? r.value : 'chars';
  }
  function syncGenMode() {
    var mode = genModeValue();
    var c = $('#genCharOpts'), w = $('#genWordOpts');
    if (c) c.hidden = mode !== 'chars';
    if (w) w.hidden = mode !== 'words';
  }
  function genChars() {
    var len = clamp(Number($('#genLen').value) || 16, 8, 24);
    var classes = [];
    if ($('#genUpper').checked) classes.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    if ($('#genLower').checked) classes.push('abcdefghijklmnopqrstuvwxyz');
    if ($('#genDigits').checked) classes.push('0123456789');
    if ($('#genSymbols').checked) classes.push('!@#$%^&*()-_=+[]{}?');
    if (!classes.length) { $('#genLower').checked = true; classes.push('abcdefghijklmnopqrstuvwxyz'); }
    var pool = classes.join('');
    var chars = [];
    classes.forEach(function (c) { if (chars.length < len) chars.push(c[randInt(c.length)]); });
    while (chars.length < len) chars.push(pool[randInt(pool.length)]);
    shuffleArr(chars);
    return { value: chars.join(''), entropy: Math.log2(pool.length) * len };
  }
  function genWords() {
    var n = clamp(Number($('#genWords').value) || 4, 3, 5);
    var words = [], used = {};
    while (words.length < n) {
      var w = pickOne(WORD_LIST);
      if (used[w]) continue;
      used[w] = true; words.push(w);
    }
    var num = String(randInt(100)).padStart(2, '0');
    return { value: words.join('-') + '-' + num, entropy: Math.log2(WORD_LIST.length) * n + Math.log2(100) };
  }
  function renderGenerator() {
    if (!state) return;
    var mode = genModeValue();
    var r = mode === 'words' ? genWords() : genChars();
    genValue = r.value;
    var out = $('#genOutput');
    if (out) out.textContent = genValue;
    var ent = r.entropy || 0;
    var pct = clamp(Math.round(ent), 0, 100);
    var bar = $('#genStrengthBar');
    if (bar) {
      bar.style.width = pct + '%';
      bar.dataset.level = ent >= 90 ? '4' : ent >= 65 ? '3' : ent >= 45 ? '2' : '1';
    }
    var txt = $('#genStrengthTxt');
    if (txt) txt.textContent = '강도 · ' + (ent >= 90 ? '매우 강함' : ent >= 65 ? '강함' : ent >= 45 ? '보통' : '약함') + ' (' + Math.round(ent) + '비트)';
  }

  /* ============================================================
   * 10. 대출이자 · 고정비 출금 일정
   * ============================================================ */
  function fcLastDay(y, m0) { return new Date(y, m0 + 1, 0).getDate(); }
  function fcOccurrence(y, m0, daySpec) {
    var last = fcLastDay(y, m0);
    var d = (daySpec === 'last' || daySpec == null || daySpec === '') ? last : Math.min(Number(daySpec), last);
    if (!d || d < 1) d = 1;
    return new Date(y, m0, d);
  }
  function fcActive(c, y, m0) {
    var cyc = c.cycle || 'monthly';
    if (cyc === 'monthly') return true;
    var step = (FC_CYCLES[cyc] || FC_CYCLES.monthly).step;
    var anchor = Number(c.anchorMonth) || 1;
    var diff = ((m0 + 1) - anchor + 12) % 12;
    return diff % step === 0;
  }
  function fcMonthKey(y, m0) { return y + '-' + pad2(m0 + 1); }
  function fcPaid(c, y, m0) { return !!(c.paid && c.paid[fcMonthKey(y, m0)]); }
  function fcForMonth(y, m0) {
    return (state.fixedCosts || []).filter(function (c) { return fcActive(c, y, m0); })
      .map(function (c) { return { c: c, date: fcOccurrence(y, m0, c.day) }; })
      .sort(function (a, b) { return a.date - b.date || String(a.c.name || '').localeCompare(String(b.c.name || ''), 'ko'); });
  }
  function fcCycleLabel(c) {
    var cyc = c.cycle || 'monthly';
    if (cyc === 'bimonthly') return '격월 (' + (c.anchorMonth || 1) + '월부터)';
    if (cyc === 'quarterly') return '분기 (' + (c.anchorMonth || 1) + '월부터)';
    if (cyc === 'yearly') return '연 1회 (매년 ' + (c.anchorMonth || 1) + '월)';
    return '매월';
  }
  function fcDayLabel(c) { return c.day === 'last' ? '말일' : Number(c.day) + '일'; }
  function fcMeta(c) { return FC_META[c.category] || FC_META['기타 고정비']; }
  function fcUpcomingWithin(costs, from, to) {
    var out = [];
    costs.forEach(function (c) {
      for (var off = 0; off <= 1; off++) {
        var base = new Date(from.getFullYear(), from.getMonth() + off, 1);
        var y = base.getFullYear(), m0 = base.getMonth();
        if (!fcActive(c, y, m0)) continue;
        var occ = fcOccurrence(y, m0, c.day);
        if (occ >= from && occ <= to && !fcPaid(c, y, m0)) out.push({ c: c, date: occ });
      }
    });
    out.sort(function (a, b) { return a.date - b.date; });
    return out;
  }

  function fcSummaryHtml() {
    var now = todayDate(), y = now.getFullYear(), m0 = now.getMonth();
    var monthRows = fcForMonth(y, m0);
    var curTotal = monthRows.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0);
    var remaining = monthRows.filter(function (r) { return r.date >= now && !fcPaid(r.c, y, m0); });
    var remainingTotal = remaining.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0);
    var end7 = addDays(now, 7);
    var soon7 = fcUpcomingWithin(state.fixedCosts, now, end7);
    var soon7Total = soon7.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0);
    var biggest = monthRows.slice().sort(function (a, b) { return (Number(b.c.amount) || 0) - (Number(a.c.amount) || 0); })[0];
    var cards = [
      { cls: 'fc-s1', icon: '💰', label: '이번 달 총 고정비·이자', value: won(curTotal), sub: (m0 + 1) + '월 · ' + monthRows.length + '건' },
      { cls: 'fc-s2', icon: '⏳', label: '남은 출금 예정액 (오늘 이후)', value: won(remainingTotal), sub: remaining.length + '건 남음 · 오늘 포함' },
      { cls: 'fc-s3', icon: '🚨', label: '7일 이내 출금 임박', value: soon7.length + '건 · ' + won(soon7Total), sub: '오늘 ~ ' + fmtK(end7) },
      { cls: 'fc-s4', icon: '📌', label: '가장 큰 출금 건', value: biggest ? won(biggest.c.amount) : '—', sub: biggest ? (esc(biggest.c.name) + ' · ' + biggest.date.getDate() + '일') : '고정비를 추가해 주세요' }
    ];
    return cards.map(function (c) {
      return '<div class="fc-sum-card ' + c.cls + '"><div class="fc-sum-orb" aria-hidden="true">' + c.icon + '</div>' +
        '<div class="fc-sum-body"><span class="fc-sum-label">' + c.label + '</span><b class="fc-sum-value">' + c.value + '</b><span class="fc-sum-sub">' + c.sub + '</span></div></div>';
    }).join('');
  }

  function fcCalendarHtml() {
    var y = fcMonth.y, m0 = fcMonth.m;
    var rows = fcForMonth(y, m0);
    var byDay = {};
    rows.forEach(function (r) { var d = r.date.getDate(); (byDay[d] = byDay[d] || []).push(r); });
    var firstDow = new Date(y, m0, 1).getDay();
    var total = fcLastDay(y, m0);
    var today = todayDate();
    var isThisMonth = (y === today.getFullYear() && m0 === today.getMonth());
    var cells = '';
    for (var i = 0; i < firstDow; i++) cells += '<div class="cal-cell is-blank" aria-hidden="true"></div>';
    for (var d = 1; d <= total; d++) {
      var items = byDay[d] || [];
      var amt = items.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0);
      var isToday = isThisMonth && d === today.getDate();
      var isSel = fcSelectedDay === d;
      cells += '<button type="button" class="cal-cell' + (items.length ? ' has-cost' : '') + (isToday ? ' is-today' : '') + (isSel ? ' is-selected' : '') + '" data-action="fc-day" data-day="' + d + '" aria-label="' + (m0 + 1) + '월 ' + d + '일' + (items.length ? ' 출금 ' + won(amt) : '') + '" aria-pressed="' + isSel + '">' +
        '<span class="cal-daynum">' + d + '</span>' +
        (items.length ? '<span class="cal-amt">' + wonShort(amt) + '</span><span class="cal-dots">' + items.slice(0, 4).map(function () { return '<i></i>'; }).join('') + '</span>' : '') +
        '</button>';
    }
    var monthTotal = rows.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0);
    return '<div class="fc-cal-card">' +
      '<div class="cal-head">' +
        '<button type="button" class="cal-nav" data-action="fc-prev" aria-label="이전 달">◀</button>' +
        '<div class="cal-title"><b>' + y + '년 ' + (m0 + 1) + '월</b>' + (isThisMonth ? '<span class="badge badge-info">이번 달</span>' : '') +
          '<button type="button" class="btn btn-small btn-ghost" data-action="fc-today">오늘로</button></div>' +
        '<button type="button" class="cal-nav" data-action="fc-next" aria-label="다음 달">▶</button>' +
      '</div>' +
      '<div class="cal-dows">' + ['일', '월', '화', '수', '목', '금', '토'].map(function (dd, i) { return '<span class="' + (i === 0 ? 'sun' : (i === 6 ? 'sat' : '')) + '">' + dd + '</span>'; }).join('') + '</div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      '<div class="cal-foot"><span><i class="dot-legend"></i> 출금일 · 날짜를 누르면 아래 목록이 그 날만 보여요</span><span>이 달 합계 <b>' + won(monthTotal) + '</b> · ' + rows.length + '건</span></div>' +
      '</div>';
  }

  function fcItemHtml(r, y, m0, today) {
    var c = r.c, date = r.date;
    var paid = fcPaid(c, y, m0);
    var diff = daysBetween(today, date);
    var dday;
    if (paid) dday = '<span class="badge badge-safe">✅ ' + (m0 + 1) + '월 완료</span>';
    else if (diff === 0) dday = '<span class="badge badge-danger">오늘 D-Day</span>';
    else if (diff > 0 && diff <= 7) dday = '<span class="badge badge-warn">D-' + diff + ' · 임박</span>';
    else if (diff > 0) dday = '<span class="badge badge-info">D-' + diff + '</span>';
    else dday = '<span class="badge badge-muted">D+' + (-diff) + ' 지남</span>';
    var meta = fcMeta(c);
    var linked = c.linkedAccountId ? state.accounts.find(function (x) { return x.id === c.linkedAccountId; }) : null;
    var soon = !paid && diff >= 0 && diff <= 7;
    return '<article class="fc-item' + (soon ? ' is-soon' : '') + (paid ? ' is-paid' : '') + (c.sample ? ' is-sample' : '') + '" data-fc-id="' + esc(c.id) + '" style="--fc-color:' + meta.color + '">' +
      '<div class="fc-date-badge" style="background:' + meta.grad + '"><b>' + date.getDate() + '</b><span>' + (m0 + 1) + '월</span></div>' +
      '<div class="fc-item-main">' +
        '<div class="fc-item-top">' +
          '<h4>' + esc(c.name) + (c.sample ? ' <span class="badge badge-sample">예시</span>' : '') + (c.variable ? ' <span class="badge badge-warn">변동 가능</span>' : '') + '</h4>' +
          '<div class="fc-amount">' + won(c.amount) + '</div>' +
        '</div>' +
        '<div class="fc-badges">' +
          '<span class="badge fc-cat-badge" style="background:' + meta.color + '1a;color:' + meta.color + '">' + meta.emoji + ' ' + esc(c.category) + '</span>' +
          '<span class="badge badge-muted">' + esc(fcCycleLabel(c)) + ' · ' + esc(fcDayLabel(c)) + '</span>' +
          dday +
        '</div>' +
        '<div class="fc-meta">' +
          '<span class="fc-acct">🏦 ' + esc(c.account || '출금 계좌 별칭 없음') + '</span>' +
          (linked ? '<button type="button" class="link-card-btn" data-action="fc-open-account" data-id="' + esc(linked.id) + '">📇 ' + esc(linked.name) + ' 카드 보기 →</button>' : '') +
        '</div>' +
        (c.memo ? '<div class="fc-memo">📝 ' + esc(c.memo) + '</div>' : '') +
      '</div>' +
      '<div class="fc-item-side">' +
        '<label class="paid-toggle' + (paid ? ' is-on' : '') + '"><input type="checkbox" data-action="fc-paid" data-id="' + esc(c.id) + '"' + (paid ? ' checked' : '') + '><span>' + (m0 + 1) + '월 완료</span></label>' +
        '<div class="fc-item-btns">' +
          '<button type="button" class="btn btn-small btn-ghost" data-action="fc-edit" data-id="' + esc(c.id) + '">✏️ 편집</button>' +
          '<button type="button" class="btn btn-small btn-soft-danger" data-action="fc-del" data-id="' + esc(c.id) + '" aria-label="고정비 삭제">🗑</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function fcListHtml() {
    var y = fcMonth.y, m0 = fcMonth.m;
    var today = todayDate();
    var rows = fcForMonth(y, m0);
    if (fcSelectedDay) rows = rows.filter(function (r) { return r.date.getDate() === fcSelectedDay; });
    var total = rows.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0);
    var head = '<div class="fc-list-head"><div><b>' + y + '년 ' + (m0 + 1) + '월 출금 일정</b> <span class="fc-count">' + rows.length + '건 · 합계 ' + won(total) + '</span></div>' +
      (fcSelectedDay ? '<button type="button" class="filter-chip" data-action="fc-clear-day">📅 ' + (m0 + 1) + '월 ' + fcSelectedDay + '일만 보기 ✕</button>' : '') + '</div>';
    if (!state.fixedCosts.length) {
      return head + '<div class="empty-state small"><div class="empty-orb">💸</div><h3>아직 고정비가 없어요</h3><p>＋ 고정비 추가를 눌러 대출 이자·월세·통신비처럼<br>매달 빠져나가는 항목을 적어 보세요.</p><button type="button" class="btn btn-primary" data-action="fc-add">＋ 고정비 추가</button></div>';
    }
    if (!rows.length) return head + '<p class="ok-line pad">이 달' + (fcSelectedDay ? ' ' + fcSelectedDay + '일' : '') + '에는 출금 일정이 없어요.</p>';
    return head + '<div class="fc-list">' + rows.map(function (r) { return fcItemHtml(r, y, m0, today); }).join('') + '</div>';
  }

  function fcShareHtml() {
    var y = fcMonth.y, m0 = fcMonth.m;
    var rows = fcForMonth(y, m0);
    var total = rows.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0);
    var groups = FC_CATEGORIES.map(function (cat) {
      var list = rows.filter(function (r) { return r.c.category === cat; });
      return { cat: cat, list: list, amt: list.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0) };
    }).filter(function (g) { return g.list.length > 0; }).sort(function (a, b) { return b.amt - a.amt; });
    var unknown = rows.filter(function (r) { return FC_CATEGORIES.indexOf(r.c.category) < 0; });
    if (unknown.length) groups.push({ cat: '기타 고정비', list: unknown, amt: unknown.reduce(function (s, r) { return s + (Number(r.c.amount) || 0); }, 0) });

    var bars = groups.map(function (g) {
      var meta = FC_META[g.cat] || FC_META['기타 고정비'];
      var pct = total > 0 ? Math.round((g.amt / total) * 100) : 0;
      return '<div class="share-row">' +
        '<div class="share-label"><span><span class="share-emoji" style="background:' + meta.grad + '">' + meta.emoji + '</span>' + esc(g.cat) + ' <small>(' + g.list.length + '건)</small></span><b>' + won(g.amt) + ' <small>' + pct + '%</small></b></div>' +
        '<div class="share-bar"><span style="width:' + Math.max(pct, 2) + '%;background:' + meta.grad + '"></span></div>' +
        '<div class="share-items">' + g.list.map(function (r) { return esc(r.c.name) + ' ' + wonShort(r.c.amount) + ' · ' + r.date.getDate() + '일'; }).join(' ｜ ') + '</div>' +
      '</div>';
    }).join('');

    return '<div class="fc-share-card">' +
      '<div class="fc-list-head"><div><b>' + y + '년 ' + (m0 + 1) + '월 분류별 비중</b> <span class="fc-count">총 ' + won(total) + '</span></div></div>' +
      (groups.length ? bars : '<p class="ok-line pad">이 달에는 분류별로 보여 줄 출금 항목이 없어요.</p>') +
      '</div>';
  }

  function renderFixed() {
    if (!state) return;
    if (!fcMonth) { var n = todayDate(); fcMonth = { y: n.getFullYear(), m: n.getMonth() }; }
    var sum = $('#fcSummary');
    if (sum) sum.innerHTML = fcSummaryHtml();
    renderSampleBars();
    $$('.view-pill').forEach(function (p) { p.classList.toggle('is-active', p.dataset.fcview === fcView); });
    var body = $('#fcBody');
    if (!body) return;
    var html = '';
    if (fcView === 'list') html = '<div class="fc-list-wrap">' + fcListHtml() + '</div>';
    else if (fcView === 'calendar') html = fcCalendarHtml() + (fcSelectedDay ? '<div class="fc-list-wrap cal-filter-list">' + fcListHtml() + '</div>' : '');
    else if (fcView === 'share') html = fcShareHtml();
    else html = '<div class="fc-both">' + '<div class="fc-cal-wrap">' + fcCalendarHtml() + '</div>' + '<div class="fc-list-wrap">' + fcListHtml() + '</div>' + '</div>';
    body.innerHTML = html;
  }

  function openFixedModal(id) {
    if (!state) return;
    var c = id ? state.fixedCosts.find(function (x) { return x.id === id; }) : null;
    var isNew = !c;
    var now = todayDate();
    var d = c || { id: '', name: '', category: '대출이자', day: now.getDate(), cycle: 'monthly', anchorMonth: now.getMonth() + 1, amount: '', variable: false, account: '', linkedAccountId: '', memo: '', paid: {}, sample: false };
    $('#modalTitle').textContent = isNew ? '＋ 고정비 추가' : '✏️ 고정비 편집';
    var dayOpts = '';
    for (var i = 1; i <= 31; i++) dayOpts += '<option value="' + i + '"' + (String(d.day) === String(i) ? ' selected' : '') + '>' + i + '일</option>';
    dayOpts += '<option value="last"' + (d.day === 'last' ? ' selected' : '') + '>말일 (그 달 마지막 날)</option>';
    var accOpts = '<option value="">연결 안 함</option>' + state.accounts.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (a.id === d.linkedAccountId ? ' selected' : '') + '>' + esc(a.name) + ' (' + esc(a.category) + ')</option>';
    }).join('');
    var anchorOpts = '';
    for (var m = 1; m <= 12; m++) anchorOpts += '<option value="' + m + '"' + (Number(d.anchorMonth || now.getMonth() + 1) === m ? ' selected' : '') + '>' + m + '월</option>';

    $('#modalBody').innerHTML = '<form id="fcForm" class="form-grid" novalidate>' +
      '<input type="hidden" name="id" value="' + esc(d.id || '') + '">' +
      '<div class="form-field span2"><label class="field-label" for="fcName">항목명 <b class="req">*</b></label><input id="fcName" name="name" maxlength="60" placeholder="예: 주택담보 대출 이자 · 카페 임대료 · 전기요금" value="' + esc(d.name || '') + '"></div>' +
      '<div class="form-field"><label class="field-label" for="fcCategory">분류</label><select id="fcCategory" name="category">' + optionsHtml(FC_CATEGORIES, d.category || FC_CATEGORIES[0]) + '</select></div>' +
      '<div class="form-field"><label class="field-label" for="fcCycle">주기</label><select id="fcCycle" name="cycle">' +
        '<option value="monthly"' + ((d.cycle || 'monthly') === 'monthly' ? ' selected' : '') + '>매월</option>' +
        '<option value="bimonthly"' + (d.cycle === 'bimonthly' ? ' selected' : '') + '>격월 (2달마다)</option>' +
        '<option value="quarterly"' + (d.cycle === 'quarterly' ? ' selected' : '') + '>분기 (3달마다)</option>' +
        '<option value="yearly"' + (d.cycle === 'yearly' ? ' selected' : '') + '>연 1회</option>' +
      '</select></div>' +
      '<div class="form-field" id="fcAnchorWrap"><label class="field-label" for="fcAnchorMonth">주기 기준 월 <small>이 달부터 주기 시작</small></label><select id="fcAnchorMonth" name="anchorMonth">' + anchorOpts + '</select></div>' +
      '<div class="form-field"><label class="field-label" for="fcDay">매월 출금일</label><select id="fcDay" name="day">' + dayOpts + '</select></div>' +
      '<div class="form-field"><label class="field-label" for="fcAmount">예상·고정 금액(원)</label><input id="fcAmount" name="amount" type="text" inputmode="numeric" placeholder="예: 412000" value="' + (Number(d.amount) ? Number(d.amount).toLocaleString('ko-KR') : '') + '">' +
        '<label class="switch-line small"><input type="checkbox" id="fcVariable" name="variable"' + (d.variable ? ' checked' : '') + '><span>💧 변동 가능 (매달 금액이 달라져요)</span></label></div>' +
      '<div class="form-field span2"><label class="field-label" for="fcAccount">출금 은행 / 계좌 별칭 <small>실제 전체 계좌번호는 쓰지 마세요</small></label><input id="fcAccount" name="account" maxlength="80" placeholder="예: ○○은행 급여통장(끝 4자리)" value="' + esc(d.account || '') + '"></div>' +
      '<div class="form-field span2"><label class="field-label" for="fcLinked">연결 계정 <small>「내 계정 카드」의 항목과 연결하면 원클릭으로 볼 수 있어요</small></label><select id="fcLinked" name="linkedAccountId">' + accOpts + '</select></div>' +
      '<div class="form-field span2"><label class="field-label" for="fcMemo">메모 <small>예: 이율 · 만기일 · 중도상환 조건 · 담당 지점</small></label><textarea id="fcMemo" name="memo" rows="2" maxlength="400" placeholder="예: 연 4.2% 변동금리 · 만기 2031.05.20 · 중도상환수수료 0.7% · 담당 지점 054-000-0000">' + esc(d.memo || '') + '</textarea></div>' +
      '<div id="fcErr" class="form-err span2" role="alert" hidden></div>' +
      '<div class="form-actions span2"><button type="button" class="btn btn-ghost" data-modal-close>취소</button><button type="submit" class="btn btn-primary" id="fcSaveBtn">' + (isNew ? '＋ 고정비 추가하기' : '💾 저장하기') + '</button></div>' +
      '</form>';
    openModal();

    var amt = $('#fcAmount');
    amt.addEventListener('input', function () {
      var digits = amt.value.replace(/[^\d]/g, '').slice(0, 12);
      amt.value = digits ? Number(digits).toLocaleString('ko-KR') : '';
    });
    var cyc = $('#fcCycle'), anchorWrap = $('#fcAnchorWrap');
    var syncAnchor = function () { anchorWrap.style.display = cyc.value === 'monthly' ? 'none' : ''; };
    cyc.addEventListener('change', syncAnchor);
    syncAnchor();

    $('#fcForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('#fcErr');
      var name = ($('#fcName').value || '').trim();
      if (!name) { err.textContent = '항목명을 입력해 주세요.'; err.hidden = false; $('#fcName').focus(); return; }
      var digits = ($('#fcAmount').value || '').replace(/[^\d]/g, '');
      if (!digits || Number(digits) <= 0) { err.textContent = '금액을 숫자로 입력해 주세요. (예: 412000)'; err.hidden = false; $('#fcAmount').focus(); return; }
      var dayVal = $('#fcDay').value;
      var payload = {
        name: name, category: $('#fcCategory').value, cycle: $('#fcCycle').value,
        anchorMonth: Number($('#fcAnchorMonth').value) || (new Date().getMonth() + 1),
        day: dayVal === 'last' ? 'last' : Number(dayVal),
        amount: Number(digits), variable: $('#fcVariable').checked,
        account: ($('#fcAccount').value || '').trim(), linkedAccountId: $('#fcLinked').value || '',
        memo: ($('#fcMemo').value || '').trim(), updatedAt: new Date().toISOString()
      };
      if (isNew) {
        state.fixedCosts.unshift(Object.assign({ id: newId('fc'), paid: {}, sample: false, createdAt: todayIso() }, payload));
      } else {
        Object.assign(c, payload);
      }
      saveState().then(function () {
        closeModal();
        renderFixed();
        renderHandover();
        toast(isNew ? '고정비를 추가했어요' : '고정비를 저장했어요');
      });
    });
  }

  function deleteFixed(id) {
    var c = state.fixedCosts.find(function (x) { return x.id === id; });
    if (!c) return;
    openConfirm({
      title: '고정비 삭제', danger: true, confirmLabel: '🗑 삭제',
      body: '<p><b>‘' + esc(c.name) + '’</b> 고정비 항목을 삭제할까요?</p><p class="confirm-sub">이 기기에서만 지워지고 되돌릴 수 없어요.</p>'
    }).then(function (ok) {
      if (!ok || !state) return;
      state.fixedCosts = state.fixedCosts.filter(function (x) { return x.id !== id; });
      return saveState().then(function () { renderFixed(); renderHandover(); toast('고정비를 삭제했어요'); });
    });
  }

  function gotoLinkedAccount(id) {
    var a = state.accounts.find(function (x) { return x.id === id; });
    if (!a) return;
    ui.cat = '전체'; ui.search = a.name; ui.sort = 'frequent';
    var si = $('#searchInput'); if (si) si.value = a.name;
    var ss = $('#sortSelect'); if (ss) ss.value = 'frequent';
    switchTab('cards');
    renderCards();
    setTimeout(function () {
      var card = document.querySelector('[data-card-id="' + id + '"]');
      if (card) {
        try { card.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
        card.classList.add('flash');
        setTimeout(function () { card.classList.remove('flash'); }, 1900);
      }
    }, 60);
    toast('연결된 계정 카드로 왔어요: ' + a.name);
  }

  /* ============================================================
   * 11. 설정 · 백업 · 안내
   * ============================================================ */
  var INFO_HTML = {
    about: '<div class="info-grid">' +
      '<div class="info-block"><h4>🧭 이 앱은?</h4><p>앞부분이 기억나지 않을 때, <b>끝자리 2~3자리를 뺀 앞자리 힌트·패턴</b>과 <b>실제 비밀번호를 어디에 저장했는지</b>만 정리해 두는 박미영님 전용 비공개 수첩이에요. 전체 비밀번호는 여기에 넣지 않아요.</p></div>' +
      '<div class="info-block"><h4>🗂️ 7가지 카테고리</h4><p>은행·금융 · 이메일 · 정부·세무 · 부동산·중개 · 카페·펜션 · 법인(대동기업) · 쇼핑·기타 — 일곱 갈래로 나눠 카드로 보여요.</p></div>' +
      '<div class="info-block"><h4>📝 쓰는 방법</h4><ol><li><b>내 계정 카드</b> — ＋ 새 계정으로 서비스명·아이디·앞자리 힌트·비번 금고 위치를 적어요.</li><li><b>보안 진단실</b> — 100점 만점 점수와 점검 기한·2FA·힌트 중복·만료 임박을 확인해요.</li><li><b>비상 인계 지도</b> — 인쇄하거나 PDF로 저장해 가족·대동기업 업무 인계에 대비해요.</li><li><b>대출이자·고정비</b> — 매월 빠져나가는 날짜와 금액을 달력·리스트로 정리해요.</li></ol></div>' +
      '<div class="info-block"><h4>🔒 비공개 약속</h4><p>검색·목록에 노출되지 않아요(noindex,nofollow). 앱부티크에도 올리지 않았고, 박상준님 쪽과도 공유하지 않아요. 이 주소를 아는 내 기기에서만 열어 주세요.</p></div>' +
      '</div>',
    security: '<ul class="sec-list">' +
      '<li><b>🔐 Web Crypto AES-GCM 256비트</b> — 입력한 모든 기록(계정 카드 · 고정비)은 이 기기에서 암호화된 뒤에만 저장돼요.</li>' +
      '<li><b>🧂 PBKDF2-SHA256 200,000회 + 무작위 16바이트 salt</b> — 마스터 암호로만 키를 만들고, 마스터 암호 자체는 어디에도 저장·전송하지 않아요.</li>' +
      '<li><b>📡 외부 전송 0건</b> — 방문 집계·분석·광고·외부 폰트·CDN을 하나도 불러오지 않아요. GitHub Pages에서는 빈 앱 코드만 내려받고, 비행기 모드에서도 열려요.</li>' +
      '<li><b>🚪 자동 잠금</b> — 다른 앱·홈 화면으로 전환하면 즉시 잠기고 화면이 가려지며 메모리 속 평문을 버려요. 3분(1/3/5/10분 변경) 무동작 시에도 잠겨요.</li>' +
      '<li><b>🛡️ 5회 오류 시 10초 대기</b> — 마스터 암호를 연속 5번 틀리면 10초 뒤에 다시 시도할 수 있어요.</li>' +
      '<li><b>💾 암호화 백업</b> — 백업 파일(.json)도 암호문 그대로예요. 마스터 암호가 없으면 열 수 없어요.</li>' +
      '</ul>' +
      '<div class="info-warn"><b>⚠️ 솔직한 한계</b><ul>' +
      '<li>마스터 암호를 잊으면 <b>아무도 되찾을 수 없어요.</b></li>' +
      '<li>브라우저의 사이트 데이터·캐시를 직접 지우면 기록도 사라져요. 가끔 <b>암호화 백업</b>을 받아 두세요.</li>' +
      '<li>폰의 잠금이 풀린 채 남아 있거나 악성 앱이 설치되면 보호가 제한될 수 있어요.</li>' +
      '<li>이 앱은 전체 비밀번호를 저장하는 금고가 아니라 <b>앞자리 힌트·보관 위치 수첩</b>이에요. 전체 비밀번호는 절대 입력하지 마세요.</li>' +
      '</ul></div>',
    top3: '<div class="table-scroll"><table class="top3-table">' +
      '<thead><tr><th>항목</th><th>Bitwarden</th><th>1Password</th><th>Proton Pass</th><th class="col-ours">🔐 내 계정 수첩</th></tr></thead><tbody>' +
      '<tr><th>핵심 강점</th><td>무료 플랜·오픈소스·자체 호스팅</td><td>Watchtower 진단·가족 비상 인계·정교한 UI</td><td>프라이버시 중심·이메일 별칭·간결함</td><td class="col-ours">기기 밖으로 아무것도 안 나가는 로컬 전용 수첩</td></tr>' +
      '<tr><th>실제 비밀번호 저장</th><td>✅ 암호화 금고(클라우드)</td><td>✅ 암호화 금고(클라우드)</td><td>✅ 암호화 금고(클라우드)</td><td class="col-ours">❌ 저장 안 함 — 앞자리 힌트만</td></tr>' +
      '<tr><th>외부 전송</th><td>암호화 동기화</td><td>암호화 동기화</td><td>암호화 동기화</td><td class="col-ours">0건 (빈 앱 코드만 열림)</td></tr>' +
      '<tr><th>보안 진단</th><td>점검·유출 알림</td><td>Watchtower</td><td>보안 점검</td><td class="col-ours">🛡️ 보안 진단실 (점수 0~100)</td></tr>' +
      '<tr><th>비상 인계</th><td>Emergency Access</td><td>Emergency Kit·가족</td><td>긴급 접근</td><td class="col-ours">🚨 인쇄용 비상 인계 지도</td></tr>' +
      '<tr><th>2차 인증·패스키</th><td>✅</td><td>✅</td><td>✅</td><td class="col-ours">기록·점검만 (방식·복구코드 위치)</td></tr>' +
      '<tr><th>자동 잠금</th><td>✅</td><td>✅</td><td>✅</td><td class="col-ours">✅ 3분 기본 + 화면 전환 즉시 잠금</td></tr>' +
      '<tr><th>고정비 출금 일정</th><td>—</td><td>—</td><td>—</td><td class="col-ours">✅ 대출이자·고정비 달력</td></tr>' +
      '<tr><th>이 앱에 가져온 것</th><td>무료·투명 정신, 비상 인계 발상</td><td>Watchtower식 진단, 점검 주기, 2FA·복구코드 항목</td><td>프라이버시 우선, 간결한 카드 UI, 패스키 배지</td><td class="col-ours">위 장점을 기기 전용·외부 전송 0건으로 새로 구현</td></tr>' +
      '</tbody></table></div>' +
      '<p class="info-foot">위 세 서비스의 기능·요금은 2026년 기준 공개된 일반 정보를 요약한 것이며, 실제 플랜과 가격은 각 서비스에서 확인하세요. 이 앱은 세 서비스와 제휴·보증 관계가 없어요.</p>'
  };

  function renderSettings() {
    if (!state) return;
    var sel = $('#autoLockSelect');
    if (sel) sel.value = String(state.settings.autoLockMin || 3);
    $$('.info-tab').forEach(function (b) {
      var on = b.dataset.info === infoTab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var body = $('#infoBody');
    if (body) body.innerHTML = INFO_HTML[infoTab] || INFO_HTML.about;
  }

  function exportBackup() {
    if (!state) return;
    var v = readVault();
    if (!v) return;
    var stamp = todayIso().replace(/-/g, '') + '-' + pad2(new Date().getHours()) + pad2(new Date().getMinutes());
    var blob = new Blob([JSON.stringify({ app: 'acct-vault-backup', exportedAt: new Date().toISOString(), vault: v }, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'acct-vault-backup-' + stamp + '.json');
    toast('암호화 백업(.json)을 내려받았어요. 마스터 암호 없이는 열 수 없어요.');
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
  }

  function handleImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var obj;
      try { obj = JSON.parse(String(reader.result || '')); } catch (e) { toast('백업 파일을 읽을 수 없어요. JSON 파일인지 확인해 주세요.'); return; }
      var v = obj && obj.vault ? obj.vault : obj;
      if (!v || !v.ct || !v.iv || !v.salt || !v.iter) { toast('이 파일은 내 계정 수첩 백업 파일이 아니에요.'); return; }
      openConfirm({
        title: '백업 가져오기 (복원)', danger: true, confirmLabel: '⬆️ 이 백업으로 바꾸기',
        body: '<p>지금 기기의 기록을 <b>백업 파일의 내용으로 바꿉니다.</b></p><p class="confirm-sub">가져온 뒤에는 <b>백업을 만들 때의 마스터 암호</b>를 입력해 열게 돼요. 지금 기기의 기록은 사라지니 되돌릴 수 없어요.</p>'
      }).then(function (ok) {
        if (!ok) { var fi = $('#importFile'); if (fi) fi.value = ''; return; }
        vaultRaw = { v: 1, app: 'acct-vault', kdf: v.kdf || 'PBKDF2-SHA256', iter: Number(v.iter) || PBKDF2_ITER, salt: v.salt, iv: v.iv, ct: v.ct, updatedAt: new Date().toISOString() };
        writeVault(vaultRaw);
        var fi = $('#importFile'); if (fi) fi.value = '';
        lockNow('import');
      });
    };
    reader.readAsText(file);
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v).replace(/\r?\n/g, ' ');
    if (/[",]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function openCsvModal() {
    if (!state) return;
    $('#modalTitle').textContent = '📄 평문 CSV 내보내기 (주의)';
    $('#modalBody').innerHTML = '<div class="warn-box"><b>⚠️ 잠깐! 평문 파일이에요</b><p>CSV는 엑셀에서 바로 열리는 <b>암호화되지 않은 파일</b>이에요. 이 파일을 받으면 아이디·메모·보관 위치가 그대로 보여요. 꼭 필요할 때만, 안전한 곳에 보관하고 다 쓰면 지워 주세요.</p></div>' +
      '<label class="switch-line big"><input type="checkbox" id="csvNoHint" checked><span>🛡️ <b>힌트 제외 (아이디·위치만)</b> — 기본 켜짐 · 권장</span></label>' +
      '<p class="confirm-sub">체크를 끄면 앞자리 힌트까지 CSV에 들어가요.</p>' +
      '<div class="form-actions"><button type="button" class="btn btn-ghost" data-modal-close>취소</button><button type="button" class="btn btn-danger" id="csvGo">📄 평문 CSV 내려받기</button></div>';
    openModal();
    $('#csvGo').addEventListener('click', function () {
      var noHint = $('#csvNoHint').checked;
      var header = ['서비스명', '웹사이트', '카테고리', '아이디/이메일', '로그인 방식', '앞자리 힌트', '비번 금고 위치', '2차 인증', '복구코드 위치', '점검 주기(개월)', '최근 점검일', '만료일', '메모', '태그'];
      var rows = [header.map(csvCell).join(',')];
      state.accounts.forEach(function (a) {
        rows.push([
          a.name, a.site || '', a.category, a.loginId || '', a.loginMethod || '', noHint ? '(힌트 제외)' : (a.hint || ''),
          a.vaultLocation || '', a.twofa || '', a.recovery || '', a.checkInterval || '', a.lastChecked || '', a.expiryDate || '',
          a.memo || '', (a.tags || []).join(' ')
        ].map(csvCell).join(','));
      });
      var csv = '\uFEFF' + rows.join('\r\n');
      var stamp = todayIso().replace(/-/g, '');
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'acct-vault-plain-' + stamp + '.csv');
      closeModal();
      toast(noHint ? '힌트를 뺀 평문 CSV를 내려받았어요. 안전하게 보관하고 다 쓰면 지워 주세요.' : '⚠️ 힌트까지 포함한 평문 CSV를 내려받았어요. 안전하게 보관하세요.', 3600);
    });
  }

  function wipeAll() {
    if (!state) return;
    openConfirm({
      title: '전체 데이터 삭제 (1/2)', danger: true, confirmLabel: '계속',
      body: '<p>이 기기의 <b>모든 계정 카드 · 고정비 · 설정 · 암호문</b>을 완전히 지워요. 계속할까요?</p>'
    }).then(function (ok1) {
      if (!ok1) return;
      return openConfirm({
        title: '정말 삭제할까요? (2/2)', danger: true, confirmLabel: '🗑 완전히 삭제',
        body: '<p><b>되돌릴 수 없어요.</b> 마스터 암호를 다시 만들고 처음부터 시작하게 돼요.<br>암호화 백업 파일이 있다면 나중에 복원할 수 있어요.</p>'
      }).then(function (ok2) {
        if (!ok2) return;
        try { localStorage.removeItem(LS_KEY); } catch (e) { }
        var finish = function () {
          state = null; cryptoKey = null; vaultRaw = null; genValue = '';
          visibleHints.forEach(function (t) { clearTimeout(t); }); visibleHints.clear();
          if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
          fcMonth = null; fcSelectedDay = null; ui = { cat: '전체', search: '', sort: 'frequent' };
          var si = $('#searchInput'); if (si) si.value = '';
          clearAppDom();
          showLockScreen('setup', '모든 데이터를 삭제했어요. 새 마스터 암호로 다시 시작해 주세요.');
          toast('모든 데이터를 삭제했어요');
        };
        if (window.caches && caches.keys) {
          caches.keys().then(function (keys) {
            return Promise.all(keys.filter(function (k) { return k.indexOf('acct-vault-priv-') === 0; }).map(function (k) { return caches.delete(k); }));
          }).then(finish).catch(finish);
        } else finish();
      });
    });
  }

  function changePassword() {
    if (!state) return;
    var cur = $('#pwCur').value, np = $('#pwNew').value, np2 = $('#pwNew2').value;
    var msg = $('#pwChangeMsg'), btn = $('#pwChangeBtn');
    msg.textContent = '';
    if (!cur) { msg.textContent = '현재 마스터 암호를 입력해 주세요.'; return; }
    var v = validatePassword(np);
    if (!v.ok) { msg.textContent = v.msg; return; }
    if (np !== np2) { msg.textContent = '새 암호 두 입력이 서로 달라요. 한 번 더 확인해 주세요.'; return; }
    btn.disabled = true; btn.textContent = '🔐 다시 암호화하는 중…';
    decryptVault(vaultRaw, cur).then(function (res) {
      if (!res.ok) { btn.disabled = false; btn.textContent = '🔐 새 암호로 다시 암호화'; msg.textContent = '현재 마스터 암호가 맞지 않아요.'; return; }
      var salt = randBytes(16);
      return deriveKey(np, salt, PBKDF2_ITER).then(function (key) {
        return encryptWith(state, key).then(function (r) {
          vaultRaw = Object.assign({}, vaultRaw, { salt: toB64(salt), iter: PBKDF2_ITER, iv: r.iv, ct: r.ct, updatedAt: new Date().toISOString() });
          writeVault(vaultRaw);
          cryptoKey = key;
          btn.disabled = false; btn.textContent = '🔐 새 암호로 다시 암호화';
          $('#pwCur').value = ''; $('#pwNew').value = ''; $('#pwNew2').value = '';
          msg.textContent = '✅ 마스터 암호를 바꾸고 기록을 새 암호로 다시 암호화했어요.';
          $('#pwChangeForm').hidden = true;
          $('#pwToggleBtn').textContent = '마스터 암호 바꾸기 ▾';
          toast('마스터 암호를 바꿨어요. 다음 잠금부터 새 암호를 쓰세요.');
        });
      });
    }).catch(function () {
      btn.disabled = false; btn.textContent = '🔐 새 암호로 다시 암호화';
      msg.textContent = '다시 암호화하는 중 문제가 생겼어요. 다시 시도해 주세요.';
    });
  }

  function openInstallGuide() {
    $('#modalTitle').textContent = '📲 홈 화면에 앱 설치하기';
    $('#modalBody').innerHTML = '<p class="modal-lead">이 수첩을 앱처럼 홈 화면에 설치하면 아이콘을 눌러 한 번에 열 수 있고, 인터넷 없이도 열려요. (외부 전송 0건은 그대로예요.)</p>' +
      '<div class="guide-grid">' +
      '<div class="guide-card"><div class="guide-orb g-chrome">🌐</div><h4>Android · Chrome</h4><ol><li>주소창 오른쪽 <b>⋮</b> 메뉴를 누르세요.</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 고르세요.</li><li><b>설치</b>를 누르면 홈 화면에 아이콘이 생겨요.</li></ol></div>' +
      '<div class="guide-card"><div class="guide-orb g-samsung">🌌</div><h4>Android · 삼성 인터넷</h4><ol><li>오른쪽 아래 <b>☰</b> 메뉴를 누르세요.</li><li><b>페이지 추가</b> → <b>홈 화면</b>을 고르세요.</li><li>이름을 확인하고 <b>추가</b>를 누르세요.</li></ol></div>' +
      '<div class="guide-card"><div class="guide-orb g-apple">🍎</div><h4>iPhone · Safari</h4><ol><li>아래 <b>공유</b> 버튼을 누르세요.</li><li><b>홈 화면에 추가</b>를 고르세요.</li><li>오른쪽 위 <b>추가</b>를 누르세요.</li></ol></div>' +
      '<div class="guide-card"><div class="guide-orb g-pc">💻</div><h4>PC · Chrome / Edge</h4><ol><li>주소창 오른쪽의 <b>설치 아이콘</b>을 누르세요.</li><li>또는 메뉴 ⋮ → <b>저장 및 공유</b> → <b>앱 설치</b>.</li></ol></div>' +
      '</div>' +
      '<div class="form-actions"><button type="button" class="btn btn-primary" data-modal-close>알겠어요</button></div>';
    openModal();
  }

  function handleInstall() {
    if (deferredPrompt) {
      try { deferredPrompt.prompt(); } catch (e) { }
      var p = deferredPrompt;
      deferredPrompt = null;
      if (p.userChoice && p.userChoice.then) p.userChoice.then(function () { }, function () { });
      return;
    }
    openInstallGuide();
  }

  /* ============================================================
   * 12. 이벤트 처리
   * ============================================================ */
  function handleAction(el, ev) {
    var action = el.dataset.action;
    var id = el.dataset.id || '';
    if (action === 'install') { ev.preventDefault(); handleInstall(); return; }
    if (action === 'lock') { ev.preventDefault(); lockNow('manual'); return; }
    if (!state) return;
    switch (action) {
      case 'add': ev.preventDefault(); openAccountModal(null); break;
      case 'edit': ev.preventDefault(); openAccountModal(id); break;
      case 'del': ev.preventDefault(); deleteAccount(id); break;
      case 'toggle-fav': ev.preventDefault(); toggleFavorite(id); break;
      case 'toggle-hint': ev.preventDefault(); toggleHint(id); break;
      case 'copy-id': ev.preventDefault(); copyAccountId(id); break;
      case 'open-site': {
        var a = state.accounts.find(function (x) { return x.id === id; });
        if (a) { a.useCount = (Number(a.useCount) || 0) + 1; a.lastUsed = todayIso(); saveState(); }
        break; /* 기본 새 탭 열기 유지 */
      }
      case 'clear-samples': ev.preventDefault(); clearSamples(); break;
      case 'check-now': ev.preventDefault(); markChecked(id); break;
      case 'recheck': ev.preventDefault(); renderWatchtower(); toast('다시 진단했어요'); break;
      case 'print-handover': ev.preventDefault(); renderHandover(); setTimeout(function () { try { window.print(); } catch (e) { } }, 60); break;
      case 'gen-regen': ev.preventDefault(); renderGenerator(); break;
      case 'gen-copy': ev.preventDefault(); if (genValue) copyText(genValue).then(function () { toast('전체 비밀번호를 복사했어요. 비밀번호 관리자에 저장하세요.'); }); break;
      case 'gen-copy-prefix': ev.preventDefault();
        if (genValue.length > 2) { copyText(genValue.slice(0, -2)).then(function () { toast('끝 2자리를 뺀 앞부분만 복사했어요. 마지막 2자리는 직접 입력하세요.', 3200); }); }
        break;
      case 'toggle-pw-form': ev.preventDefault();
        var pf = $('#pwChangeForm');
        pf.hidden = !pf.hidden;
        el.textContent = pf.hidden ? '마스터 암호 바꾸기 ▾' : '마스터 암호 바꾸기 ▴';
        if (!pf.hidden) { try { $('#pwCur').focus(); } catch (e) { } }
        break;
      case 'backup-export': ev.preventDefault(); exportBackup(); break;
      case 'backup-import': ev.preventDefault(); { var fi = $('#importFile'); if (fi) fi.click(); } break;
      case 'csv-export': ev.preventDefault(); openCsvModal(); break;
      case 'wipe': ev.preventDefault(); wipeAll(); break;
      case 'reset-filter': ev.preventDefault(); ui.cat = '전체'; ui.search = ''; var si = $('#searchInput'); if (si) si.value = ''; renderCards(); break;
      /* fixed costs */
      case 'fc-add': ev.preventDefault(); openFixedModal(null); break;
      case 'fc-edit': ev.preventDefault(); openFixedModal(id); break;
      case 'fc-del': ev.preventDefault(); deleteFixed(id); break;
      case 'fc-day': ev.preventDefault();
        { var d = Number(el.dataset.day); fcSelectedDay = (fcSelectedDay === d ? null : d); renderFixed(); }
        break;
      case 'fc-prev': ev.preventDefault(); fcMonth = { y: fcMonth.m === 0 ? fcMonth.y - 1 : fcMonth.y, m: fcMonth.m === 0 ? 11 : fcMonth.m - 1 }; fcSelectedDay = null; renderFixed(); break;
      case 'fc-next': ev.preventDefault(); fcMonth = { y: fcMonth.m === 11 ? fcMonth.y + 1 : fcMonth.y, m: fcMonth.m === 11 ? 0 : fcMonth.m + 1 }; fcSelectedDay = null; renderFixed(); break;
      case 'fc-today': ev.preventDefault(); { var n = todayDate(); fcMonth = { y: n.getFullYear(), m: n.getMonth() }; fcSelectedDay = null; renderFixed(); } break;
      case 'fc-clear-day': ev.preventDefault(); fcSelectedDay = null; renderFixed(); break;
      case 'fc-open-account': ev.preventDefault(); gotoLinkedAccount(id); break;
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var closer = e.target.closest ? e.target.closest('[data-modal-close]') : null;
      if (closer) { e.preventDefault(); closeModal(); return; }
      var tabBtn = e.target.closest ? e.target.closest('.tab[data-tab]') : null;
      if (tabBtn && state) { switchTab(tabBtn.dataset.tab); return; }
      var chip = e.target.closest ? e.target.closest('.chip[data-cat]') : null;
      if (chip && state) { ui.cat = chip.dataset.cat; renderCategoryChips(); renderCards(); return; }
      var pill = e.target.closest ? e.target.closest('.view-pill[data-fcview]') : null;
      if (pill && state) { fcView = pill.dataset.fcview; renderFixed(); return; }
      var itab = e.target.closest ? e.target.closest('.info-tab[data-info]') : null;
      if (itab && state) { infoTab = itab.dataset.info; renderSettings(); return; }
      var sc = e.target.closest ? e.target.closest('[data-scroll]') : null;
      if (sc && state) {
        var tgt = document.getElementById(sc.dataset.scroll);
        if (tgt) { try { tgt.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e2) { } }
        return;
      }
      var eye = e.target.closest ? e.target.closest('.pw-eye[data-eye]') : null;
      if (eye) {
        var inp = document.getElementById(eye.dataset.eye);
        if (inp) { var on = inp.type === 'password'; inp.type = on ? 'text' : 'password'; eye.textContent = on ? '🙈' : '👁'; }
        return;
      }
      var actEl = e.target.closest ? e.target.closest('[data-action]') : null;
      if (actEl) handleAction(actEl, e);
    });

    document.addEventListener('input', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'searchInput') { ui.search = t.value; if (state) renderCards(); return; }
      if (t.id === 'setupPw') { updateSetupStrength(); return; }
      if (t.id === 'genLen') { var lv = $('#genLenVal'); if (lv) lv.textContent = t.value; if (state) renderGenerator(); return; }
      if (t.id === 'genWords') { var wv = $('#genWordsVal'); if (wv) wv.textContent = t.value; if (state) renderGenerator(); return; }
      if (t.matches && t.matches('#genUpper,#genLower,#genDigits,#genSymbols')) { if (state) renderGenerator(); return; }
      if (t.name === 'genMode') { syncGenMode(); if (state) renderGenerator(); return; }
    });

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'sortSelect') { ui.sort = t.value; if (state) renderCards(); return; }
      if (t.matches && t.matches('input[data-action="fc-paid"]')) {
        if (!state || !fcMonth) return;
        var c = state.fixedCosts.find(function (x) { return x.id === t.dataset.id; });
        if (!c) return;
        c.paid = c.paid || {};
        var key = fcMonthKey(fcMonth.y, fcMonth.m);
        if (t.checked) c.paid[key] = true; else delete c.paid[key];
        saveState().then(function () { renderFixed(); toast(t.checked ? (fcMonth.m + 1) + '월 완료로 표시했어요' : '완료 표시를 해제했어요', 1800); });
        return;
      }
      if (t.id === 'hoIncludeHint') { hoIncludeHint = t.checked; if (state) renderHandover(); return; }
      if (t.id === 'hoIncludeAmount') { hoIncludeAmount = t.checked; if (state) renderHandover(); return; }
      if (t.id === 'autoLockSelect') {
        if (!state) return;
        state.settings.autoLockMin = Number(t.value) || 3;
        saveState().then(function () { resetIdle(); toast('자동 잠금을 ' + state.settings.autoLockMin + '분으로 바꿨어요'); });
        return;
      }
      if (t.id === 'importFile') { handleImportFile(t.files && t.files[0]); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#modalRoot').hidden) closeModal();
    });

    var setupForm = $('#setupForm'), unlockForm = $('#unlockForm');
    if (setupForm) setupForm.addEventListener('submit', handleSetupSubmit);
    if (unlockForm) unlockForm.addEventListener('submit', handleUnlockSubmit);

    var pwForm = $('#pwChangeForm');
    if (pwForm) pwForm.addEventListener('submit', function (e) { e.preventDefault(); changePassword(); });

    var modalRoot = $('#modalRoot');
    if (modalRoot) modalRoot.addEventListener('click', function (e) { if (e.target === modalRoot) closeModal(); });

    window.addEventListener('popstate', function () {
      if (!$('#modalRoot').hidden) closeModal(true);
      else modalHistoryPushed = false;
    });

    /* 무동작 자동 잠금 타이머 리셋 */
    ['pointerdown', 'keydown', 'touchstart', 'input'].forEach(function (ev) {
      document.addEventListener(ev, function () { if (state) resetIdle(); }, { passive: true, capture: true });
    });

    /* 다른 앱/홈 화면 전환 → 즉시 잠금 + 평문 파기 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state) lockNow('hidden');
    });
    window.addEventListener('pagehide', function () { if (state) lockNow('hidden'); });

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      $$('[data-action="install"]').forEach(function (b) { b.classList.add('can-install'); });
    });
    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      toast('앱을 설치했어요! 홈 화면 아이콘으로 열 수 있어요.');
    });
  }

  /* ============================================================
   * 13. 전체 렌더 · 초기화
   * ============================================================ */
  function renderAll() {
    if (!state) return;
    renderHeader();
    renderCategoryChips();
    renderCards();
    renderWatchtower();
    renderHandover();
    renderFixed();
    renderSettings();
  }

  function init() {
    bindEvents();

    if (!(window.crypto && crypto.subtle)) {
      var lm = $('#lockMsg');
      if (lm) lm.textContent = '이 브라우저는 암호화 기능(Web Crypto)을 지원하지 않아요. Chrome · Samsung Internet · Safari 최신 버전으로 열어 주세요.';
    }

    var v = readVault();
    vaultRaw = v;
    if (v) showLockScreen('unlock', '');
    else showLockScreen('setup', '');

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        try { navigator.serviceWorker.register('./sw.js').catch(function () { }); } catch (e) { }
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트·디버그용 읽기 전용 진단 훅 (민감 정보 없음) */
  window.__acctVaultInfo = function () {
    return { version: '1.0.0', mode: state ? 'unlocked' : 'locked', storageKey: LS_KEY, pbkdf2Iterations: PBKDF2_ITER, hasVault: !!readVault() };
  };
})();
