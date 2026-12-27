/*!
 * 태양광 노후든든 — 접근 코드 잠금 (파일럿) gate.js
 * · SHA-256(pepper + 정규화 코드) 해시만 저장합니다. 코드 원문은 이 파일·저장소·로그 어디에도 없습니다.
 * · unlock 상태는 localStorage에 역할(role)과 해시만 저장하며, 변경 시 window/document에
 *   'psj-gate-change' CustomEvent(detail: {unlocked, role})를 발생시킵니다.
 * · 정적 웹앱 클라이언트 해시 잠금으로 결제·계정 서버와 자동 연동되지 않습니다(파일럿용).
 */
(function () {
  'use strict';

  /* ── SHA-256 (동기 구현 · Web Crypto 없는 환경에서도 동작) ── */
  function sha256(str) {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
    var bytes = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 128) bytes.push(c);
      else if (c < 2048) { bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else { bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
      (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var w = new Array(64), off, t, a, b, d, e, f, g, hh, s0, s1, S0, S1, ch, maj, t1, t2;
    for (off = 0; off < bytes.length; off += 64) {
      for (t = 0; t < 16; t++) {
        w[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) >>> 0;
      }
      for (t = 16; t < 64; t++) {
        s0 = (rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>> 0;
        s1 = (rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      a = h[0]; b = h[1]; c = h[2]; d = h[3]; e = h[4]; f = h[5]; g = h[6]; hh = h[7];
      for (t = 0; t < 64; t++) {
        S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        ch = ((e & f) ^ ((~e) & g)) >>> 0;
        t1 = (hh + S1 + ch + K[t] + w[t]) >>> 0;
        S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    var out = '';
    for (i = 0; i < 8; i++) out += ('00000000' + h[i].toString(16)).slice(-8);
    return out;
  }

  /* ── 잠금 설정: 솔트(pepper) + 코드별 SHA-256 해시만 저장 (원문 없음) ── */
  var STORE_KEY = 'solarPension.gate.v1';
  var SALT = '9328c21b225972b0';
  var PEPPER = 'sp1|' + SALT + '|solar-pension-pilot';
  var ROLE_HASH = { buyer: 'a26479c6fd120b099bf51e4a6b75fc602ca70110be8de37a5f3eca6545688c9b', master: '0ee64d526b1b6d01d52298fd8e9b5bdc1ea263db07a7b5faa8aff0e8237622c8' };
  var ROLE_LABEL = { buyer: '구매자 코드', master: '대표(마스터) 코드' };
  var MAX_FAIL = 5, COOL_MS = 30000;

  var fails = 0, coolUntil = 0;
  var state = readState();

  function normalize(raw) { return String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function hashCode(raw) { return sha256(PEPPER + ':' + normalize(raw)); }
  function readState() {
    try {
      var st = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (st && st.role && ROLE_HASH[st.role] && st.hash === ROLE_HASH[st.role]) return { role: st.role, hash: st.hash, at: st.at || 0 };
    } catch (e) { /* ignore */ }
    return null;
  }
  function fire() {
    var detail = { unlocked: !!state, role: state ? state.role : 'guest' };
    try { window.dispatchEvent(new CustomEvent('psj-gate-change', { detail: detail })); } catch (e) {}
    try { document.dispatchEvent(new CustomEvent('psj-gate-change', { detail: detail })); } catch (e2) {}
  }

  var api = {
    storageKey: STORE_KEY,
    role: function () { return state ? state.role : 'guest'; },
    roleLabel: function () { return state ? (ROLE_LABEL[state.role] || state.role) : ''; },
    isUnlocked: function () { return !!state; },
    isMaster: function () { return !!state && state.role === 'master'; },
    /* 코드 검증: {ok, role} 또는 {ok:false, error:'invalid'|'short'|'cooldown', ...} */
    unlock: function (raw) {
      var now = Date.now();
      if (now < coolUntil) return { ok: false, error: 'cooldown', wait: Math.ceil((coolUntil - now) / 1000) };
      var norm = normalize(raw);
      if (norm.length < 6) return { ok: false, error: 'short' };
      var h = hashCode(raw), role = null;
      if (h === ROLE_HASH.master) role = 'master';
      else if (h === ROLE_HASH.buyer) role = 'buyer';
      if (!role) {
        fails += 1;
        if (fails >= MAX_FAIL) { coolUntil = now + COOL_MS; fails = 0; return { ok: false, error: 'cooldown', wait: Math.ceil(COOL_MS / 1000) }; }
        return { ok: false, error: 'invalid', remaining: MAX_FAIL - fails };
      }
      fails = 0; coolUntil = 0;
      state = { role: role, hash: h, at: now };
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
      fire();
      return { ok: true, role: role };
    },
    lock: function () {
      state = null; fails = 0; coolUntil = 0;
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      fire();
    },
    /* 파일럿 안내 문구(모달 공용) */
    pilotNote: '파일럿 안내 — 이 잠금은 정적 웹앱의 클라이언트 해시 잠금(SHA-256)이며 결제·계정 서버와 자동 연동되지 않습니다. 코드 원문은 저장하지 않고, 인증 상태는 이 브라우저(localStorage)에 역할과 해시만 저장됩니다.',
    openModal: openModal,
    closeModal: closeModal
  };
  window.PSJGate = api;

  /* ── 잠금 모달 UI ── */
  var modal, input, msg, formBox, statusBox, roleLabel, descEl, titleEl, submitBtn;
  var lastFocus = null;
  var REASON_TEXT = {
    lecture: '2~10강은 접근 코드를 입력하면 바로 재생됩니다. 1강은 누구나 무료로 볼 수 있습니다.',
    listing: '프리미엄 물건의 상세(3대 수익 대안·권리 태그 분석)는 접근 코드 인증 후 열립니다. 무료 미리보기 3건은 코드 없이 바로 볼 수 있습니다.',
    sim: '3대 수익 비교 시뮬레이터(지원금·정책금융·20년 현금흐름·BEP·시나리오)는 접근 코드 인증 후 사용할 수 있습니다.',
    generic: '2~10강과 핵심 심화 기능(매물 상세·3대 수익 시뮬레이터)은 접근 코드가 필요합니다. 1강과 지원금 가이드·리스크 12항목·7단계 로드맵은 무료입니다.',
    status: '이 기기에서 접근 코드 인증이 유지되고 있습니다.'
  };

  function openModal(opts) {
    opts = opts || {};
    if (!modal) return;
    lastFocus = document.activeElement;
    var unlocked = !!state;
    if (titleEl) titleEl.textContent = unlocked ? '🔓 접근 코드 인증됨' : '🔒 접근 코드 입력';
    if (descEl) descEl.textContent = REASON_TEXT[opts.reason] || REASON_TEXT.generic;
    if (formBox) formBox.hidden = unlocked;
    if (statusBox) statusBox.hidden = !unlocked;
    if (roleLabel) roleLabel.textContent = unlocked ? ROLE_LABEL[state.role] || state.role : '';
    if (msg) { msg.textContent = ''; msg.className = 'gate-msg'; }
    if (input) input.value = '';
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (!unlocked && input) { try { input.focus(); } catch (e) {} }
  }
  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    if (input) input.value = '';
    if (msg) { msg.textContent = ''; msg.className = 'gate-msg'; }
    if (document.querySelector('#detailModal') && !document.querySelector('#detailModal').hidden) { /* keep */ }
    else document.body.style.overflow = '';
    try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
  }
  function showMsg(text, ok) {
    if (!msg) return;
    msg.textContent = text;
    msg.className = 'gate-msg ' + (ok ? 'is-ok' : 'is-err');
  }
  function submit() {
    if (!input) return;
    var res = api.unlock(input.value);
    if (res.ok) {
      showMsg('인증되었습니다 (' + (ROLE_LABEL[res.role] || res.role) + '). 잠금이 열렸습니다.', true);
      input.value = '';
      if (formBox) formBox.hidden = true;
      if (statusBox) statusBox.hidden = false;
      if (roleLabel) roleLabel.textContent = ROLE_LABEL[res.role] || res.role;
      if (titleEl) titleEl.textContent = '🔓 접근 코드 인증됨';
      setTimeout(closeModal, 700);
      return;
    }
    if (res.error === 'cooldown') showMsg('입력 시도가 많아 잠시 잠겼습니다. ' + res.wait + '초 후 다시 시도해 주세요.', false);
    else if (res.error === 'short') showMsg('접근 코드를 다시 확인해 주세요. (영문·숫자 12자리)', false);
    else showMsg('접근 코드가 올바르지 않습니다. 다시 확인해 주세요. (남은 시도 ' + res.remaining + '회)', false);
    input.select();
  }

  function bind() {
    modal = document.getElementById('gateModal');
    if (!modal) return;
    input = document.getElementById('gateCode');
    msg = document.getElementById('gateMsg');
    formBox = document.getElementById('gateForm');
    statusBox = document.getElementById('gateStatus');
    roleLabel = document.getElementById('gateRoleLabel');
    descEl = document.getElementById('gateDesc');
    titleEl = document.getElementById('gateTitle');
    submitBtn = document.getElementById('gateSubmit');
    if (submitBtn) submitBtn.addEventListener('click', submit);
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    var closeBtn = document.getElementById('gateClose');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
      if (e.key === 'Enter' && modal && !modal.hidden && !formBox.hidden && document.activeElement !== input) { e.preventDefault(); submit(); }
    });
    var lockBtn = document.getElementById('gateLockBtn');
    if (lockBtn) lockBtn.addEventListener('click', function () {
      api.lock();
      showMsg('이 기기에서 잠금 해제 상태를 지웠습니다. 다시 잠겼습니다.', true);
      if (formBox) formBox.hidden = false;
      if (statusBox) statusBox.hidden = true;
      if (titleEl) titleEl.textContent = '🔒 접근 코드 입력';
    });
    /* [data-open-gate] 공용 버튼 */
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-open-gate]') : null;
      if (!t) return;
      e.preventDefault();
      var r = t.getAttribute('data-open-gate');
      if (api.isUnlocked() && r !== 'status') { openModal({ reason: 'status' }); return; }
      openModal({ reason: r || 'generic' });
    });
    /* 상단 접근 코드 버튼 */
    var topBtn = document.getElementById('btnGate');
    if (topBtn) topBtn.addEventListener('click', function () {
      openModal({ reason: api.isUnlocked() ? 'status' : 'generic' });
    });
    /* 상태 표시 갱신 (상단 버튼 라벨) */
    function reflect() {
      if (!topBtn) return;
      var span = topBtn.querySelector('span');
      topBtn.classList.toggle('is-unlocked', !!state);
      if (span) span.textContent = state ? '🔓 인증됨' : '접근 코드';
      topBtn.setAttribute('aria-label', state ? '접근 코드 인증됨 — 관리' : '접근 코드 입력');
    }
    window.addEventListener('psj-gate-change', reflect);
    reflect();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
