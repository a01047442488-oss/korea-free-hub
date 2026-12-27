/* ============================================================================
   200세 주치의 · 나의 장수 기록실 — app.js
   - 100% 기기 내 저장(localStorage) · 외부 네트워크 요청 0건
   - 잠금 화면: 솔트 + SHA-256 해시 비교(평문 비밀번호 없음)
   - 사용자가 입력한 모든 값은 textContent / DOM 노드로만 렌더(XSS 방지)
   ========================================================================== */
(function () {
  'use strict';

  /* --------------------------------------------------------------------------
     0. 잠금 상수 — 솔트와 SHA-256 해시만 저장합니다.
     -------------------------------------------------------------------------- */
  var AUTH_SALT = '10faacdbb421a44d762c4785';
  var AUTH_HASH = 'a01c95d5f37b1c80a0713f7cb1d8e5869d459962ec973acf12b0cbfd893c5761';
  var KEY_PREFIX = 'longevity200.';
  var APP_VERSION = '1.1';

  /* --------------------------------------------------------------------------
     1. SHA-256 (동기 구현, 외부 라이브러리 없음)
     -------------------------------------------------------------------------- */
  function sha256Hex(str) {
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

    var bytes;
    if (typeof TextEncoder !== 'undefined') {
      bytes = Array.prototype.slice.call(new TextEncoder().encode(str));
    } else {
      var utf8 = unescape(encodeURIComponent(str));
      bytes = [];
      for (var i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
    }
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) >>> 0;
      }
      for (var t2 = 16; t2 < 64; t2++) {
        var s0 = rotr(w[t2 - 15], 7) ^ rotr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3);
        var s1 = rotr(w[t2 - 2], 17) ^ rotr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10);
        w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var t3 = 0; t3 < 64; t3++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + K[t3] + w[t3]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    var out = '';
    for (var j = 0; j < 8; j++) out += ('00000000' + H[j].toString(16)).slice(-8);
    return out;
  }

  /* --------------------------------------------------------------------------
     2. DOM helpers
     -------------------------------------------------------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function appendKids(node, kids) {
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k == null || k === false) continue;
      if (Array.isArray(k)) { appendKids(node, k); continue; }
      if (k instanceof Node) node.appendChild(k);
      else node.appendChild(document.createTextNode(String(k)));
    }
  }

  function el(tag, props) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v == null || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v; // 정적 상수 아이콘 전용
        else if (k === 'dataset') { Object.keys(v).forEach(function (dk) { node.dataset[dk] = v[dk]; }); }
        else if (k === 'style') { if (typeof v === 'string') node.style.cssText = v; else Object.assign(node.style, v); }
        else if (k === 'on') { Object.keys(v).forEach(function (ev) { node.addEventListener(ev, v[ev]); }); }
        else if (k === 'attrs') { Object.keys(v).forEach(function (a) { if (v[a] !== false && v[a] != null) node.setAttribute(a, v[a]); }); }
        else if (k in node) { try { node[k] = v; } catch (e) { node.setAttribute(k, v); } }
        else node.setAttribute(k, v);
      });
    }
    appendKids(node, Array.prototype.slice.call(arguments, 2));
    return node;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function svgEl(str) {
    var t = document.createElement('template');
    t.innerHTML = str; // 숫자·고정 문자열만 조립된 신뢰 문자열
    return t.content.firstElementChild;
  }

  var ICON_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var ICON_TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M7 7l1 12h8l1-12M10 11v5M14 11v5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  /* --------------------------------------------------------------------------
     3. 저장소 · 날짜 helpers
     -------------------------------------------------------------------------- */
  var store = {
    get: function (k) {
      try { var raw = localStorage.getItem(KEY_PREFIX + k); return raw == null ? null : JSON.parse(raw); }
      catch (e) { return null; }
    },
    set: function (k, v) { localStorage.setItem(KEY_PREFIX + k, JSON.stringify(v)); },
    getRaw: function (k) { return localStorage.getItem(KEY_PREFIX + k); },
    setRaw: function (k, v) { localStorage.setItem(KEY_PREFIX + k, v); },
    del: function (k) { localStorage.removeItem(KEY_PREFIX + k); },
    keys: function () {
      var out = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(KEY_PREFIX) === 0) out.push(k.slice(KEY_PREFIX.length));
      }
      return out;
    }
  };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() { return localISO(new Date()); }
  function localISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(s) {
    var p = String(s).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function isValidISO(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
    var d = parseISO(s);
    return !isNaN(d.getTime()) && localISO(d) === s;
  }
  function addDays(iso, n) {
    var d = parseISO(iso); d.setDate(d.getDate() + n); return localISO(d);
  }
  function addMonths(iso, n) {
    var d = parseISO(iso); var day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last)); return localISO(d);
  }
  function diffDays(fromISO, toISO) {
    return Math.round((parseISO(toISO).getTime() - parseISO(fromISO).getTime()) / 86400000);
  }
  function fmtDot(iso) { return iso ? iso.replace(/-/g, '.') : ''; }
  function fmtMD(iso) {
    if (!iso) return '';
    var p = iso.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일';
  }
  function fmtMMDD(iso) { if (!iso) return ''; var p = iso.split('-'); return p[1] + '/' + p[2]; }
  function weekdayKR(iso) { return ['일', '월', '화', '수', '목', '금', '토'][parseISO(iso).getDay()]; }

  function ageInfo(p) {
    if (!p || !isValidISO(p.birthdate)) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.birthdate);
    var by = +m[1], bm = +m[2], bd = +m[3];
    var now = new Date();
    var y = now.getFullYear(), mo = now.getMonth() + 1, da = now.getDate();
    var age = y - by;
    var hadBirthday = (mo > bm) || (mo === bm && da >= bd);
    if (!hadBirthday) age--;
    var yearAge = y - by;
    var isEvenBirth = (by % 2) === 0;
    var isEvenYear = (y % 2) === 0;
    var isTargetYear = (by % 2) === (y % 2);
    var nb = new Date(y, bm - 1, bd);
    if (nb < new Date(y, mo - 1, da)) nb = new Date(y + 1, bm - 1, bd);
    var daysToBday = Math.round((nb.getTime() - new Date(y, mo - 1, da).getTime()) / 86400000);
    return { age: age, yearAge: yearAge, by: by, bm: bm, bd: bd, isEvenBirth: isEvenBirth, isEvenYear: isEvenYear, isTargetYear: isTargetYear, year: y, daysToBday: daysToBday };
  }

  /* --------------------------------------------------------------------------
     4. 데이터 — 바이오마커 44개
        normal: 일반 정상 범위, optimal: 장수·예방의학 참고 최적 범위(참고용)
     -------------------------------------------------------------------------- */
  var CATS = [
    { id: 'all', name: '전체' },
    { id: 'heart', name: '심혈관' },
    { id: 'meta', name: '대사' },
    { id: 'liver', name: '간·신장' },
    { id: 'hormone', name: '호르몬·영양·혈액' },
    { id: 'func', name: '기능·노화' }
  ];

  var BIOMARKERS = [
    /* --- 심혈관 (12) --- */
    { id: 'apoB', ko: 'ApoB (아포지질단백질 B)', short: 'ApoB', cat: 'heart', unit: 'mg/dL', normal: [40, 100], optimal: [40, 70], dec: 0, note: '심혈관 위험을 예측하는 입자 수 지표예요. Function Health와 Peter Attia(Medicine 3.0)가 LDL보다 우선해 보는 핵심 수치입니다. 위험 인자가 있으면 60 이하도 참고합니다.' },
    { id: 'lpa', ko: 'Lp(a) 지단백(a)', short: 'Lp(a)', cat: 'heart', unit: 'nmol/L', normal: [0, 75], optimal: [0, 50], dec: 0, note: '평생 거의 변하지 않는 유전성 위험 인자예요. 한 번은 확인해 두는 것이 좋습니다.' },
    { id: 'ldl', ko: 'LDL 콜레스테롤', short: 'LDL-C', cat: 'heart', unit: 'mg/dL', normal: [0, 130], optimal: [0, 70], dec: 0, note: '동맥경화를 일으키는 콜레스테롤이에요. 심혈관 위험이 있으면 더 낮게 관리합니다.' },
    { id: 'hdl', ko: 'HDL 콜레스테롤', short: 'HDL-C', cat: 'heart', unit: 'mg/dL', normal: [40, 100], optimal: [55, 90], dec: 0, note: '혈관을 청소하는 콜레스테롤이에요. 여성은 50~55 이상을 참고 최적으로 봅니다.' },
    { id: 'tg', ko: '중성지방', short: 'TG', cat: 'heart', unit: 'mg/dL', normal: [0, 150], optimal: [0, 100], dec: 0, note: '탄수화물·알코올·인슐린 저항의 영향을 받아요. 공복 기준으로 적어 주세요.' },
    { id: 'tc', ko: '총콜레스테롤', short: 'TC', cat: 'heart', unit: 'mg/dL', normal: [0, 200], optimal: [120, 190], dec: 0, note: 'LDL·HDL·중성지방을 합친 값이에요. 단독보다 ApoB·LDL과 함께 봅니다.' },
    { id: 'hscrp', ko: '고감도 CRP', short: 'hs-CRP', cat: 'heart', unit: 'mg/L', normal: [0, 3], optimal: [0, 1], dec: 1, note: '혈관 염증의 민감한 지표예요. 감염 직후에는 일시적으로 오를 수 있습니다.' },
    { id: 'bpsys', ko: '수축기 혈압', short: 'SBP', cat: 'heart', unit: 'mmHg', normal: [90, 139], optimal: [90, 120], dec: 0, note: '가정혈압 기준 참고값이에요. 안정된 상태에서 여러 번 재어 평균을 보세요. 일지에 매일 적으면 자동으로 반영됩니다.' },
    { id: 'bpdia', ko: '이완기 혈압', short: 'DBP', cat: 'heart', unit: 'mmHg', normal: [60, 89], optimal: [60, 80], dec: 0, note: '수축기 혈압과 함께 기록하세요.' },
    { id: 'homocys', ko: '호모시스테인', short: 'Hcy', cat: 'heart', unit: 'µmol/L', normal: [5, 15], optimal: [5, 9], dec: 1, note: '엽산·비타민 B12·B6 대사와 연관된 혈관 지표예요.' },
    { id: 'omega3', ko: '오메가-3 지수', short: 'Omega-3 Index', cat: 'heart', unit: '%', normal: [4, 12], optimal: [8, 12], dec: 1, note: '적혈구 막의 오메가-3 비율이에요. 8% 이상이 심혈관 참고 최적입니다.' },
    { id: 'rhr', ko: '안정 맥박', short: 'RHR', cat: 'heart', unit: 'bpm', normal: [50, 90], optimal: [50, 65], dec: 0, note: '일어나기 전 아침에 잰 맥박이 가장 정확해요. 일지의 맥박도 자동 반영됩니다.' },

    /* --- 대사 (8) --- */
    { id: 'hba1c', ko: '당화혈색소', short: 'HbA1c', cat: 'meta', unit: '%', normal: [4.0, 5.6], optimal: [4.5, 5.3], dec: 1, note: '최근 2~3개월 평균 혈당이에요. 5.6%를 넘으면 당뇨 전 단계로 봅니다.' },
    { id: 'fbg', ko: '공복 혈당', short: 'FBG', cat: 'meta', unit: 'mg/dL', normal: [70, 99], optimal: [70, 90], dec: 0, note: '8시간 이상 금식 후 측정한 값이에요.' },
    { id: 'fins', ko: '공복 인슐린', short: 'Fasting Insulin', cat: 'meta', unit: 'µIU/mL', normal: [2.6, 18], optimal: [2.6, 6], dec: 1, note: '인슐린 저항성을 가장 먼저 보여 주는 지표예요.' },
    { id: 'homair', ko: 'HOMA-IR', short: 'HOMA-IR', cat: 'meta', unit: '', normal: [0.5, 2.5], optimal: [0.5, 1.5], dec: 2, note: '공복혈당 × 공복인슐린 ÷ 405로 계산해요. 1.5 이하가 참고 최적입니다. 공복혈당·인슐린을 입력하면 자동 계산값을 제안해 드려요.' },
    { id: 'uric', ko: '요산', short: 'Uric Acid', cat: 'meta', unit: 'mg/dL', normal: [2.4, 6.0], optimal: [3.0, 5.5], dec: 1, note: '통풍뿐 아니라 대사·혈압 위험과도 연관돼요.' },
    { id: 'waist', ko: '허리둘레', short: 'Waist', cat: 'meta', unit: 'cm', normal: [55, 90], optimal: [55, 85], dec: 0, note: '복부 지방을 반영해요. 여성 85cm 이상·남성 90cm 이상이면 복부비만 기준입니다.' },
    { id: 'bmi', ko: '체질량지수', short: 'BMI', cat: 'meta', unit: 'kg/m²', normal: [18.5, 25], optimal: [18.5, 23], dec: 1, note: '대한비만학회 정상은 18.5~22.9예요. 체중(kg) ÷ 키(m)².' },
    { id: 'bodyfat', ko: '체지방률', short: 'Body Fat', cat: 'meta', unit: '%', normal: [15, 30], optimal: [15, 25], dec: 1, note: '측정 기기·시간대에 따라 달라요. 같은 조건에서 추세로 보세요.' },

    /* --- 간·신장 (8) --- */
    { id: 'ast', ko: 'AST (간수치)', short: 'AST', cat: 'liver', unit: 'U/L', normal: [0, 40], optimal: [0, 30], dec: 0, note: '간·근육·심장 손상에 반응하는 효소예요.' },
    { id: 'alt', ko: 'ALT (간수치)', short: 'ALT', cat: 'liver', unit: 'U/L', normal: [0, 40], optimal: [0, 25], dec: 0, note: '간 지방·손상에 가장 민감한 간수치예요.' },
    { id: 'ggt', ko: '감마지티피', short: 'GGT', cat: 'liver', unit: 'U/L', normal: [10, 60], optimal: [10, 25], dec: 0, note: '음주·간담도·산화 스트레스와 연관돼요.' },
    { id: 'cr', ko: '크레아티닌', short: 'Cr', cat: 'liver', unit: 'mg/dL', normal: [0.5, 1.2], optimal: [0.6, 1.0], dec: 2, note: '신장 여과 기능을 반영해요.' },
    { id: 'egfr', ko: '신사구체여과율', short: 'eGFR', cat: 'liver', unit: 'mL/min/1.73㎡', normal: [60, 120], optimal: [90, 120], dec: 0, note: '90 이상이 참고 최적이에요. 나이가 들면 완만히 낮아질 수 있습니다.' },
    { id: 'bun', ko: '혈액요소질소', short: 'BUN', cat: 'liver', unit: 'mg/dL', normal: [6, 20], optimal: [10, 16], dec: 1, note: '수분 상태와 신장 기능을 함께 봐요.' },
    { id: 'albumin', ko: '알부민', short: 'Albumin', cat: 'liver', unit: 'g/dL', normal: [3.5, 5.5], optimal: [4.3, 5.2], dec: 1, note: '영양 상태와 만성 염증을 반영하는 장수 지표예요.' },
    { id: 'uacr', ko: '요 알부민/크레아티닌', short: 'UACR', cat: 'liver', unit: 'mg/g', normal: [0, 30], optimal: [0, 10], dec: 1, note: '신장·혈관 내피 손상의 이른 신호예요.' },

    /* --- 호르몬·영양·혈액 (12) --- */
    { id: 'tsh', ko: '갑상선 자극 호르몬', short: 'TSH', cat: 'hormone', unit: 'µIU/mL', normal: [0.4, 4.5], optimal: [0.5, 2.5], dec: 2, note: '갑상선 기능의 기본 지표예요.' },
    { id: 'ft4', ko: '유리 T4', short: 'Free T4', cat: 'hormone', unit: 'ng/dL', normal: [0.8, 1.8], optimal: [1.0, 1.5], dec: 2, note: 'TSH와 함께 해석해요.' },
    { id: 'cortisol', ko: '코르티솔 (아침)', short: 'Cortisol', cat: 'hormone', unit: 'µg/dL', normal: [5, 25], optimal: [8, 18], dec: 1, note: '아침 7~9시 기준이에요. 스트레스와 수면 리듬의 영향을 받습니다.' },
    { id: 'vitd', ko: '비타민 D (25-OH)', short: '25-OH Vit D', cat: 'hormone', unit: 'ng/mL', normal: [20, 100], optimal: [40, 70], dec: 1, note: '골격·면역·근육 기능에 중요해요. 결핍이면 보충을 의사와 상담하세요.' },
    { id: 'b12', ko: '비타민 B12', short: 'B12', cat: 'hormone', unit: 'pg/mL', normal: [200, 900], optimal: [500, 900], dec: 0, note: '인지·신경·빈혈과 연관돼요. 위장약을 오래 먹으면 낮아질 수 있습니다.' },
    { id: 'folate', ko: '엽산', short: 'Folate', cat: 'hormone', unit: 'ng/mL', normal: [3, 20], optimal: [10, 20], dec: 1, note: '호모시스테인 대사와 세포 분열에 필요해요.' },
    { id: 'ferritin', ko: '페리틴', short: 'Ferritin', cat: 'hormone', unit: 'ng/mL', normal: [15, 200], optimal: [40, 150], dec: 0, note: '저장 철이에요. 여성은 40 이상을 참고 최적으로 봅니다.' },
    { id: 'iron', ko: '혈청 철', short: 'Iron', cat: 'hormone', unit: 'µg/dL', normal: [60, 170], optimal: [80, 150], dec: 0, note: '페리틴·포화도와 함께 해석해요.' },
    { id: 'magnesium', ko: '마그네슘 (RBC)', short: 'Mg', cat: 'hormone', unit: 'mg/dL', normal: [1.7, 2.4], optimal: [2.0, 2.3], dec: 1, note: '가능하면 적혈구 마그네슘으로 확인해요.' },
    { id: 'dhea', ko: 'DHEA-S', short: 'DHEA-S', cat: 'hormone', unit: 'µg/dL', normal: [30, 400], optimal: [100, 300], dec: 0, note: '부신 호르몬이에요. 연령·성별에 따라 기준이 크게 달라 의사와 해석하세요.' },
    { id: 'wbc', ko: '백혈구 수', short: 'WBC', cat: 'hormone', unit: '×10³/µL', normal: [4, 10], optimal: [4, 6.5], dec: 1, note: '감염·염증·면역 상태를 보여 줘요.' },
    { id: 'rdw', ko: '적혈구 분포폭', short: 'RDW', cat: 'hormone', unit: '%', normal: [11.5, 14.5], optimal: [11.5, 13], dec: 1, note: '혈액 노화·염증의 조용한 지표예요.' },

    /* --- 기능·노화 (4) --- */
    { id: 'vo2max', ko: 'VO₂ Max (심폐체력)', short: 'VO₂ Max', cat: 'func', unit: 'mL/kg/min', normal: [20, 50], optimal: [30, 50], dec: 0, note: '모든 원인 사망률과 가장 강하게 연관된 체력 지표예요. 연령·성별 또래 상위 25%를 목표로 보세요.' },
    { id: 'grip', ko: '악력', short: 'Grip', cat: 'func', unit: 'kg', normal: [15, 50], optimal: [28, 50], dec: 0, note: '근감소증·노쇠를 보여 주는 간단한 지표예요(여성 28kg·남성 40kg 이상 참고).' },
    { id: 'bmd', ko: '골밀도 T-점수', short: 'T-score', cat: 'func', unit: 'SD', normal: [-1.0, 2.0], optimal: [-0.5, 2.0], dec: 1, note: 'DEXA 기준이에요. -1.0 미만이면 골감소증, -2.5 이하면 골다공증으로 봅니다.' },
    { id: 'pace', ko: '노화 속도 (DunedinPACE 등)', short: 'Pace of Aging', cat: 'func', unit: '배속', normal: [0.7, 1.3], optimal: [0.5, 0.95], dec: 2, note: '1.0이 평균 노화 속도예요. DNA 메틸화 검사(연구실 검사)의 참고값입니다.' }
  ];
  var BIO_BY_ID = {};
  BIOMARKERS.forEach(function (b) { BIO_BY_ID[b.id] = b; });

  var STATUS_META = {
    optimal: { label: '최적', cls: 'b-optimal' },
    good: { label: '양호', cls: 'b-good' },
    watch: { label: '관찰', cls: 'b-watch' },
    empty: { label: '미입력', cls: 'b-empty' }
  };

  var CORE_MISSING_IDS = ['apoB', 'lpa', 'ldl', 'hba1c', 'fbg', 'fins', 'hscrp', 'bpsys', 'bpdia', 'tsh', 'vitd', 'ferritin', 'b12', 'cr', 'egfr', 'ast', 'alt', 'ggt', 'vo2max', 'grip'];

  var AREAS = [
    { id: 'meta', name: '대사', markers: ['hba1c', 'fbg', 'fins', 'homair', 'tg', 'hdl', 'uric', 'waist', 'bmi', 'bodyfat'] },
    { id: 'heart', name: '심혈관', markers: ['apoB', 'lpa', 'ldl', 'tc', 'hscrp', 'homocys', 'omega3', 'bpsys', 'bpdia', 'rhr'] },
    { id: 'strength', name: '근골격·체력', markers: ['vo2max', 'grip', 'bmd', 'waist', 'bodyfat'] },
    { id: 'sleep', name: '수면·회복', markers: ['cortisol', 'dhea', 'tsh', 'vitd', 'magnesium', 'ferritin'] },
    { id: 'mind', name: '정신·인지', markers: ['b12', 'folate', 'homocys', 'tsh', 'rdw'] }
  ];

  /* --------------------------------------------------------------------------
     5. 데이터 — 일일 장수 프로토콜 (19개 · 5개 시간대 · 6개 기둥)
     -------------------------------------------------------------------------- */
  var PILLARS = {
    cardio: { name: '유산소', cls: 'p-cardio' },
    strength: { name: '근골격·체력', cls: 'p-strength' },
    nutrition: { name: '영양·대사', cls: 'p-nutrition' },
    sleep: { name: '수면·회복', cls: 'p-sleep' },
    mind: { name: '정신·인지', cls: 'p-mind' },
    care: { name: '수지침·자율케어', cls: 'p-care' }
  };

  var TIMES = [
    { id: 'wake', name: '기상', sub: '하루의 리듬을 켜는 아침' },
    { id: 'morning', name: '오전', sub: '체력과 대사의 기반' },
    { id: 'midday', name: '낮', sub: '혈당과 심폐를 깨우는 시간' },
    { id: 'evening', name: '저녁', sub: '근력과 사회적 연결' },
    { id: 'night', name: '취침', sub: '회복과 수면의 질' }
  ];

  var ROUTINE_ITEMS = [
    { id: 'w-water', time: 'wake', pillar: 'nutrition', label: '물 500mL 마시기', desc: '자는 동안 마른 몸을 깨우고 혈액순환을 도와요.' },
    { id: 'w-sun', time: 'wake', pillar: 'sleep', label: '아침 햇빛 5~10분', desc: '일주기 리듬을 맞춰 밤 수면의 질을 높여요.' },
    { id: 'w-move', time: 'wake', pillar: 'strength', label: '기상 스트레칭·관절 가동성 2분', desc: '몸을 펴고 낙상 위험을 줄이는 첫 움직임이에요.' },
    { id: 'w-breath', time: 'wake', pillar: 'mind', label: '호흡·명상 5분', desc: '느린 호흡으로 교감신경을 가라앉혀요.' },
    { id: 'm-zone2', time: 'morning', pillar: 'cardio', label: 'Zone 2 유산소 30~45분', desc: '대화가 겨우 가능할 정도의 숨찬 강도로 미토콘드리아 체력을 키워요.' },
    { id: 'm-protein', time: 'morning', pillar: 'nutrition', label: '첫 식사에 단백질 30g 이상', desc: '근감소증 예방의 핵심이에요. 달걀·두부·생선·닭가슴살 등.' },
    { id: 'm-meridian', time: 'morning', pillar: 'care', label: '수지침·자율 컨디션 셀프케어 5분', desc: '손·발의 반사점 자극과 컨디션 메모(선택 항목)예요.' },
    { id: 'd-walk', time: 'midday', pillar: 'cardio', label: '10분 이상 빠르게 걷기', desc: '식후 혈당 스파이크를 낮추는 가장 쉬운 방법이에요.' },
    { id: 'd-vo2', time: 'midday', pillar: 'cardio', label: 'VO₂ Max 인터벌 또는 계단 4~8세트', desc: '최대 심폐체력은 장수와 가장 강하게 연결돼요. 주 2~3회면 충분해요.' },
    { id: 'd-order', time: 'midday', pillar: 'nutrition', label: '식사 순서: 채소 → 단백질 → 탄수화물', desc: '같은 밥도 혈당 반응을 완만하게 만들어요.' },
    { id: 'd-stand', time: 'midday', pillar: 'strength', label: '1시간마다 일어나 2분 움직이기', desc: '오래 앉아 있는 시간을 끊어 주세요.' },
    { id: 'e-strength', time: 'evening', pillar: 'strength', label: '근력운동 20~30분 (하체·코어)', desc: '하체 근육은 100세까지의 이동 능력이에요. 스쿼트·런지·밴드.' },
    { id: 'e-balance', time: 'evening', pillar: 'strength', label: '한 발 서기·밸런스 1분', desc: '낙상 예방이에요. 익숙해지면 눈을 감고도 도전해 보세요.' },
    { id: 'e-dinner', time: 'evening', pillar: 'nutrition', label: '취침 3시간 전 저녁 마치기', desc: '시간제한식사로 밤 인슐린을 낮춰요.' },
    { id: 'e-connect', time: 'evening', pillar: 'mind', label: '가족·친구와 대화, 스트레스 해소 10분', desc: '사회적 연결은 장수 마을의 공통된 특징이에요.' },
    { id: 'n-dim', time: 'night', pillar: 'sleep', label: '취침 30분 전 조명 낮추기', desc: '멜라토닌 분비를 돕는 어두운 방을 만들어요.' },
    { id: 'n-sleep', time: 'night', pillar: 'sleep', label: '7~8시간 수면, 일정한 기상 시간', desc: '수면 부족은 혈당·혈압·면역을 모두 악화시켜요.' },
    { id: 'n-relax', time: 'night', pillar: 'sleep', label: '취침 전 호흡·이완 3분', desc: '4초 들이쉬고 6초 내쉬기를 반복해요.' },
    { id: 'n-grat', time: 'night', pillar: 'mind', label: '오늘의 기록·감사 한 줄', desc: '하루를 정리하면 스트레스가 줄고 루틴이 이어져요.' }
  ];
  var ROUTINE_GOAL = 10;

  /* --------------------------------------------------------------------------
     6. 데이터 — 생애주기 예방검진 (국가검진·암검진·치과·눈·피부·영상·예방접종·노화)
     -------------------------------------------------------------------------- */
  var CHK_GROUPS = [
    { id: 'national', name: '국가 일반검진', sub: '2년 주기 · 본인부담 0원' },
    { id: 'cancer', name: '국가 암검진', sub: '6종 · 검진기간 연장 없음' },
    { id: 'sensory', name: '치과 · 눈 · 피부', sub: '스케일링은 매년 12/31 마감' },
    { id: 'advanced', name: '심장 · 뇌 · 영상', sub: '의사 상담 후 선택' },
    { id: 'vaccine', name: '예방접종', sub: '연령·상태에 따라 상담' },
    { id: 'aging', name: '노화 · 유전체', sub: '선택 검사' },
    { id: 'custom', name: '내가 추가한 검진', sub: '직접 추가한 항목' }
  ];

  function chkCtx() {
    var info = ageInfo(state.profile);
    if (!info) return { ok: false, year: new Date().getFullYear() };
    return {
      ok: true,
      year: info.year, yearAge: info.yearAge, by: info.by,
      parityOk: info.isTargetYear,
      parityLabel: info.isEvenYear ? '짝수 해' : '홀수 해',
      sex: (state.profile && state.profile.sex) || ''
    };
  }

  var CHECKUPS = [
    { id: 'nhisGeneral', group: 'national', name: '국가 일반건강검진', cycleMonths: 24, period: 'year',
      desc: '혈액·소변·흉부 X선·구강검진 포함. 만 20세 이상, 본인부담 0원. 비사무직 직장가입자는 매년 대상이에요.',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = c.parityOk && c.yearAge >= 20;
        return { target: t, tag: t ? c.year + '년 ' + c.parityLabel + ' 대상' : '올해 대상 아님 · 다음 ' + (c.year + 1) + '년', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'cHep', group: 'national', name: 'C형간염 항체 검사', cycleMonths: null, period: 'year',
      desc: '만 56세에 1회 실시하는 국가검진 항목이에요. 항체 양성이면 RNA 확진검사(다음 해 3/31까지).',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = c.yearAge === 56;
        return { target: t, tag: t ? '만 56세 · 올해 대상' : '만 56세 해당 연도 1회', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'lungFn', group: 'national', name: '폐기능 검사', cycleMonths: null, period: 'year',
      desc: '만 56세·66세에 실시하는 국가검진 항목이에요. 기침·숨참이 잦으면 미리 상담해 보세요.',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = (c.yearAge === 56 || c.yearAge === 66);
        return { target: t, tag: t ? '만 ' + c.yearAge + '세 · 올해 대상' : '만 56·66세 대상', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'bmd', group: 'national', name: '골밀도 검사 (DEXA)', cycleMonths: null, period: 'year',
      desc: '만 54·60·66세 여성 국가지원 항목이에요. 골다공증·골감소증을 조기에 찾아냅니다.',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = c.sex === 'F' && [54, 60, 66].indexOf(c.yearAge) >= 0;
        return { target: t, tag: c.sex === 'F' ? '만 54·60·66세 여성' : '여성 대상(만 54·60·66세)', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'caGastric', group: 'cancer', name: '위암 검진 (위내시경)', cycleMonths: 24, period: 'year',
      desc: '만 40세 이상, 2년마다. 위내시경이 어려우면 위장조영검사. 본인부담 10%.',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = c.parityOk && c.yearAge >= 40;
        return { target: t, tag: '만 40세 이상 · 2년마다', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'caColon', group: 'cancer', name: '대장암 검진 (분변잠혈)', cycleMonths: 12, period: 'year',
      desc: '만 50세 이상, 매년. 무료. 분변잠혈 양성이면 대장내시경 2단계(다음 해 1/31까지) 지원.',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = c.yearAge >= 50;
        return { target: t, tag: '만 50세 이상 · 매년', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'caBreast', group: 'cancer', name: '유방암 검진 (유방촬영)', cycleMonths: 24, period: 'year',
      desc: '만 40세 이상 여성, 2년마다 유방촬영술. 본인부담 10%.',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = c.sex === 'F' && c.parityOk && c.yearAge >= 40;
        return { target: t, tag: '만 40세 이상 여성 · 2년마다', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'caCervical', group: 'cancer', name: '자궁경부암 검진', cycleMonths: 24, period: 'year',
      desc: '만 20세 이상 여성, 2년마다 자궁경부세포검사. 무료.',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = c.sex === 'F' && c.parityOk && c.yearAge >= 20;
        return { target: t, tag: '만 20세 이상 여성 · 2년마다', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'caLung', group: 'cancer', name: '폐암 검진 (저선량 흉부 CT)', cycleMonths: 24, period: 'none',
      desc: '만 54~74세 중 30갑년 이상 흡연 고위험군이 2년마다 대상이에요. 본인부담 10%.',
      elig: function (c) {
        return { target: false, tag: '만 54~74세 · 흡연 고위험군(30갑년) 해당 시' };
      } },
    { id: 'caLiver', group: 'cancer', name: '간암 검진 (간초음파)', cycleMonths: 6, period: 'none',
      desc: '만 40세 이상 간경변·B형/C형 간염 등 고위험군이 6개월마다 대상이에요.',
      elig: function (c) {
        return { target: false, tag: '만 40세 이상 · 고위험군(6개월마다)' };
      } },

    { id: 'scaling', group: 'sensory', name: '치과 스케일링 (치석제거)', cycleMonths: 12, period: 'year',
      desc: '만 19세 이상 연 1회 건강보험(본인 30%). 예약일이 아니라 실제 시술일 기준이며, 12/31까지 받아야 올해 몫이 인정되고 이월되지 않아요.',
      elig: function (c) {
        if (!c.ok) return { target: false, tag: '생년월일 입력 필요' };
        var t = c.yearAge >= 19;
        return { target: t, tag: '만 19세 이상 · 매년 1회(이월 불가)', due: t ? c.year + '-12-31' : null };
      } },
    { id: 'dentalCheck', group: 'sensory', name: '치과 정기검진', cycleMonths: 6, period: 'cycle',
      desc: '6개월마다 치과 검진과 스케일링 일정을 확인해요. 국가 구강검진(2년)은 일반검진에 포함돼요.',
      elig: function (c) { return { target: false, tag: '6개월마다 권장' }; } },
    { id: 'eyeExam', group: 'sensory', name: '안과 검진 (안저·안압)', cycleMonths: 12, period: 'cycle',
      desc: '40세 이상 매년 권장. 녹내장·당뇨망막병증·황반변성을 조기에 찾아요.',
      elig: function (c) {
        var t = !c.ok || c.yearAge >= 40;
        return { target: t, tag: '40세 이상 · 매년 권장' };
      } },
    { id: 'moleCheck', group: 'sensory', name: '피부(몰) 검사', cycleMonths: 12, period: 'cycle',
      desc: '매년 피부과 검진. 새로 생기거나 변하는 점이 있으면 바로 확인해요.',
      elig: function (c) { return { target: false, tag: '매년 권장' }; } },

    { id: 'cac', group: 'advanced', name: '심장칼슘점수 (CAC CT)·경동맥초음파', cycleMonths: null, period: 'none',
      desc: '40세 이후 1회 상담 권장. 관상동맥 석회화와 경동맥 플라크를 직접 확인해 심혈관 위험을 판단해요.',
      elig: function (c) {
        var t = !c.ok || c.yearAge >= 40;
        return { target: t, tag: '40세 이상 · 1회 상담' };
      } },
    { id: 'mri', group: 'advanced', name: '전신 MRI (선택)', cycleMonths: 24, period: 'cycle',
      desc: 'Fountain Life·Biograph 방식의 선택 검사예요. 40세 이상 의사 상담 후 1~2년 간격으로 고려해요.',
      elig: function (c) {
        var t = !c.ok || c.yearAge >= 40;
        return { target: t, tag: '선택 · 40세 이상 상담(1~2년)' };
      } },

    { id: 'vFlu', group: 'vaccine', name: '독감 예방접종', cycleMonths: 12, period: 'cycle',
      desc: '매년 가을(9~11월) 접종을 권장해요. 보건소·의료기관.',
      elig: function (c) { return { target: false, tag: '매년 가을' }; } },
    { id: 'vTdap', group: 'vaccine', name: '파상풍·디프테리아 (Tdap)', cycleMonths: 120, period: 'cycle',
      desc: '성인은 10년마다 1회 추가 접종해요.',
      elig: function (c) { return { target: false, tag: '성인 10년마다' }; } },
    { id: 'vShingles', group: 'vaccine', name: '대상포진 예방접종', cycleMonths: null, period: 'cycle',
      desc: '50세 이상 2회 접종 상담. 65세 이상은 국가 지원 대상이에요.',
      elig: function (c) {
        var t = c.ok && c.yearAge >= 50;
        return { target: t, tag: '50세 이상 상담 · 65세 이상 지원' };
      } },
    { id: 'vPneumo', group: 'vaccine', name: '폐렴구균 예방접종', cycleMonths: null, period: 'cycle',
      desc: '65세 이상 1회 국가 지원이에요.',
      elig: function (c) {
        var t = c.ok && c.yearAge >= 65;
        return { target: t, tag: '65세 이상' };
      } },

    { id: 'bioAge', group: 'aging', name: '노화 속도·생물학적 나이 검사', cycleMonths: 24, period: 'cycle',
      desc: 'DunedinPACE(노화 속도)·GlycanAge 등 연구실 검사예요. 2~3년마다 추세를 참고해요.',
      elig: function (c) { return { target: false, tag: '선택 · 2~3년마다' }; } }
  ];
  var CHK_BY_ID = {};
  CHECKUPS.forEach(function (d) { CHK_BY_ID[d.id] = d; });

  /* --------------------------------------------------------------------------
     7. 데이터 — 글로벌 최상위 장수·예방의학 플랫폼 벤치마크
        (2026-12-27 확인 · 가격·조건은 변동될 수 있음)
     -------------------------------------------------------------------------- */
  var BENCH = [
    { name: 'Function Health', region: '미국 · 정기 혈액검사 멤버십', price: '연 $365 (약 $1/일)',
      features: ['연 160+개 혈액 검사 · 연 2회(첫 회 100+, 3~6개월 뒤 60+)', '의사 검토 노트, 결과 기반 맞춤 Action Plan', 'Private AI Chat·Protocols(베타), Biological Age', '연 2,000+ 검사소 또는 방문 채혈, HSA/FSA 가능'],
      absorbed: '일반 정상 범위와 최적 범위 구분, 연 2회 추세 그래프, 지표별 진료 질문 자동 생성, 프로토콜 체크리스트',
      src: [{ label: 'functionhealth.com/pricing', url: 'https://www.functionhealth.com/pricing' }, { label: 'functionhealth.com/what-we-test', url: 'https://www.functionhealth.com/what-we-test' }] },
    { name: 'InsideTracker', region: '미국 · 혈액+DNA+웨어러블 분석', price: '멤버십 $149/년 + Ultimate 검사 $340 (첫 해 $489)',
      features: ['Ultimate 최대 48~54개 혈액 지표', '나이·성별·습관에 맞춘 개인화 “Optimal Zone”', '10개 healthspan 카테고리 0~100 점수', 'InnerAge 생물학적 나이, DNA 키트, 웨어러블 연동, 3~6개월 재검'],
      absorbed: '지표별 최적 구간과 5대 영역 밸런스 점수, 3~6개월 재검 주기 안내',
      src: [{ label: 'store.insidetracker.com', url: 'https://store.insidetracker.com/products/ultimate' }, { label: 'insidetracker.com/blood-test', url: 'https://info.insidetracker.com/blood-test' }] },
    { name: 'Superpower', region: '미국 · 올인원 롱제비티 멤버십', price: '연 $199 (NY·NJ $399)',
      features: ['100+ 바이오마커 1회 채혈(Qual 2,000+ 검사소)', '17개 건강 점수 + 생물학적 나이', '맞춤 프로토콜(식단·운동·영양제), Superpower AI·케어팀', '과거 검사 업로드, Apple Health·Whoop·Oura 연동'],
      absorbed: '5대 영역 밸런스, 생체지표(혈압·맥박·수면) 일지 연동, 영양제 관리',
      src: [{ label: 'superpower.com/faqs', url: 'https://superpower.com/faqs' }, { label: 'superpower.com/how-it-works', url: 'https://superpower.com/how-it-works' }] },
    { name: 'Mito Health', region: '미국 · 원가 패널 + 월 멤버십', price: '멤버십 $9/월($99/년) + 패널별 비용 (Core $197.59 회원가)',
      features: ['Essential 138 · Core 161 · Pro 190 바이오마커 패널', '임상의 검토, 대부분 3일 내 결과', '모든 지표·방문을 한 곳에 쌓는 연속 기록(Health Vault)', 'ApoB·Lp(a)·NMR 입자·호르몬·중금속·Omega-3/6 비율'],
      absorbed: '44개 지표 카탈로그와 카테고리 구성, 누적 이력·추세 추적',
      src: [{ label: 'mitohealth.com/membership', url: 'https://mitohealth.com/membership' }, { label: 'mitohealth.com/products/mito-core', url: 'https://mitohealth.com/products/mito-core' }] },
    { name: 'Blueprint · Bryan Johnson', region: '미국 · 생활 프로토콜 + Biomarkers 앱', price: 'Biomarkers 앱 연 $365 · 160+ 측정 · 연 2회',
      features: ['영양(2,250 kcal·단백질 130g 등)·영양제 스택·운동·일일 루틴 프로토콜', '측정 주기: 혈액 3~6개월, 전신 MRI 연 1회(40세 이상), 몰 검사 연 1회, 치과 6개월, 안과 연 1회, CGM', '근력·골밀도·심폐체력 등 신체 기능 지표 추적', 'AI Health Companion·프로토콜 빌더'],
      absorbed: '일일 장수 프로토콜 체크리스트(식사·운동·수면), 검진 주기 캘린더, 기능·노화 지표',
      src: [{ label: 'protocol.bryanjohnson.com', url: 'https://protocol.bryanjohnson.com/' }] },
    { name: 'Peter Attia · Medicine 3.0', region: '미국 · 예방의학 패러다임(Outlive)', price: '저서·교육 콘텐츠 무료 참고',
      features: ['운동 4기둥: 근력·안정성·Zone 2 유산소 효율·VO₂ Max 최대 산소섭취', 'LDL보다 ApoB(입자 수)를 우선 — 저위험 60, 고위험 30~40 mg/dL 참고', 'CT 관상동맥 조영 등 직접 위험 평가, 위험을 조기에 관리', 'VO₂ Max 최하위 25%와 상위 2.5%의 사망 위험비 약 5배'],
      absorbed: '4대 기둥 프로토콜, ApoB·VO₂ Max 강조, 진료 브리프의 의사 질문 설계',
      src: [{ label: 'peterattiamd.com/longevity101', url: 'https://peterattiamd.com/longevity101/' }, { label: 'Huberman Lab #303', url: 'https://www.hubermanlab.com/episode/dr-peter-attia-improve-vitality-emotional-physical-health-and-lifespan' }] },
    { name: 'Fountain Life', region: '미국 · 컨시어지 롱제비티 클리닉', price: 'CORE $10,500/년 · APEX $21,500/년',
      features: ['100+ 혈액 지표, 전신·뇌 MRI(AI), DEXA(골밀도·체성분)', '관상동맥 CT 혈관조영(Cleverly AI 플라크 분석)', '전장 유전체, 저선량 폐 CT, 연중 의사·케어팀', '연 1회 진단 평가 + 정기 추적'],
      absorbed: '생애주기 예방검진 캘린더(국가검진·암검진·DEXA·CAC·MRI·피부·안과), 다음 예정일 관리',
      src: [{ label: 'fountainlife.com/membership', url: 'https://www.fountainlife.com/membership' }, { label: 'ScanGlean 롱제비티 클리닉 비교(2026-07)', url: 'https://scanglean.com/blog/longevity-clinics-compared/' }] },
    { name: 'Human Longevity · Health Nucleus', region: '미국 · 유전체+영상 정밀 검진', price: 'HNX $4,950 첫 해/$2,950 갱신 · Platinum $25,000(3년)',
      features: ['전장 유전체, 전신 MRI, 관상동맥 석회화, 심초음파', '2주 심전도, 대사체·마이크로바이옴, DEXA, 인지검사', '약 120개 혈액 검사 항목', '다학제 데이터 중심 검진 모델'],
      absorbed: '포괄 검진 카테고리(영상·유전체·인지)·암검진 6종 정리, 선택 검사 항목',
      src: [{ label: 'ScanGlean 비교표(2026-07)', url: 'https://scanglean.com/blog/longevity-clinics-compared/' }] },
    { name: 'Biograph', region: '미국 · 원데이 정밀 롱제비티 검진', price: 'Core $7,500(첫 해) · Black $17,500',
      features: ['Core 20+ / Black 30+ 항목: 전신 MRI, 혈액 패널, DEXA, VO₂ Max', '관상동맥 CT 혈관조영, 다중모달 뇌 건강, 다중암 조기검사', 'CGM·수면검사·중간 혈액검사(Black)', '운동생리학자·영양사 상담 포함'],
      absorbed: 'VO₂ Max·DEXA·CGM·수면검사를 검진 캘린더와 기능 지표에 반영',
      src: [{ label: 'biograph.com/memberships', url: 'https://www.biograph.com/memberships' }] },
    { name: 'WHOOP', region: '웨어러블 · 회복·수면·부하 추적', price: '구독형(약 $30/월 수준)',
      features: ['밤사이 HRV(RMSSD), 안정심박, 수면이 강점', 'Strain·Recovery 점수', '밴드형(화면 없음)으로 24시간 착용'],
      absorbed: '일일 일지의 안정 맥박·수면시간·컨디션 점수 항목',
      src: [{ label: 'evidencebasedlongevity.com/wearables (2026-08)', url: 'https://evidencebasedlongevity.com/wearables' }] },
    { name: 'Oura Ring', region: '웨어러블 · 수면·회복', price: '구독형(약 $5.99/월)',
      features: ['수면 시간·단계, Readiness, HRV, 피부 체온 추세', '수면/각성 정확도 연구 91.7%(2024)', '가벼워서 밤 착용률이 높음'],
      absorbed: '수면·회복 영역 점수, 일지의 수면시간·컨디션 반영',
      src: [{ label: 'evidencebasedlongevity.com/wearables (2026-08)', url: 'https://evidencebasedlongevity.com/wearables' }] },
    { name: 'Levels · 연속혈당측정(CGM)', region: '미국 · 대사 건강', price: '센서·구독 비용 별도',
      features: ['식후 혈당 반응, 음식별 개인 반응, 야간 저혈당', '비당뇨 성인용 OTC 센서(Dexcom Stelo, Abbott Lingo) 등장', '2~4주 패턴 탐색에 유용, 평생 착용은 권장되지 않음'],
      absorbed: '식사 순서·식후 걷기·시간제한식사 프로토콜, HbA1c·공복인슐린·HOMA-IR 추적',
      src: [{ label: 'evidencebasedlongevity.com/wearables (2026-08)', url: 'https://evidencebasedlongevity.com/wearables' }] },
    { name: 'DunedinPACE', region: '뉴질랜드 Dunedin Study · 노화 속도(DNA 메틸화)', price: '연구실 검사',
      features: ['1.0 = 평균 노화 속도, 20년 추적 코호트 기반 3세대 시계', '질병·장애·사망 및 인지장애·치매 위험과 연관(eLife 2022)', '개입의 효과를 측정하는 속도 지표로 설계'],
      absorbed: '“노화 속도(Pace of Aging)” 지표와 생물학적 나이 선택 검진 항목',
      src: [{ label: 'eLife 73420 (2022)', url: 'https://elifesciences.org/articles/73420' }, { label: 'PMC9576288', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9576288/' }] },
    { name: 'GlycanAge', region: 'IgG 당질화 기반 생물학적 나이', price: '검사 키트',
      features: ['IgG Fc 당질화 프로파일로 생물학적 나이 추정', '염증(post)과 면역 노화를 반영하는 지표로 연구됨'],
      absorbed: '노화·유전체 선택 항목 안내, 생물학적 나이 추세의 참고 개념',
      src: [{ label: 'PMC13262722 (2026-06)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13262722/' }] }
  ];

  /* --------------------------------------------------------------------------
     8. 앱 상태
     -------------------------------------------------------------------------- */
  var state = {
    tab: 'home',
    profile: null,
    unlocked: false,
    bioCat: 'all',
    bioQuery: '',
    protoDate: todayISO(),
    diaryDate: todayISO(),
    diaryCond: null,
    diaryMood: null,
    deferredPrompt: null,
    installed: false
  };

  /* --------------------------------------------------------------------------
     9. 토스트 · 복사 · 시트
     -------------------------------------------------------------------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  var activeSheet = null;
  function closeSheet() {
    if (!activeSheet) return;
    var s = activeSheet; activeSheet = null;
    if (s.backdrop && s.backdrop.parentNode) s.backdrop.parentNode.removeChild(s.backdrop);
    document.body.classList.remove('no-scroll');
    if (s.restore && s.restore.focus) { try { s.restore.focus({ preventScroll: true }); } catch (e) {} }
  }
  function openSheet(title, sub, buildFn) {
    var prevFocus = document.activeElement;
    closeSheet();
    var root = $('#sheetRoot');
    var closeBtn = el('button', { type: 'button', class: 'sheet-close', attrs: { 'aria-label': '닫기' }, html: ICON_X, on: { click: closeSheet } });
    var head = el('div', { class: 'sheet-head' },
      el('div', null, el('h2', { text: title }), sub ? el('p', { class: 'sheet-sub', text: sub }) : null),
      closeBtn
    );
    var body = el('div', { class: 'sheet-body' });
    var sheet = el('div', { class: 'sheet', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': title } }, head, body);
    var backdrop = el('div', { class: 'sheet-backdrop', on: { click: function (e) { if (e.target === backdrop) closeSheet(); } } }, sheet);
    root.appendChild(backdrop);
    document.body.classList.add('no-scroll');
    activeSheet = { backdrop: backdrop, restore: prevFocus };
    buildFn(body);
    closeBtn.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  /* --------------------------------------------------------------------------
     10. 잠금 화면
     -------------------------------------------------------------------------- */
  function authKey() { return KEY_PREFIX + 'auth'; }
  function isUnlocked() {
    try {
      return localStorage.getItem(authKey()) === AUTH_HASH || sessionStorage.getItem(authKey()) === AUTH_HASH;
    } catch (e) { return false; }
  }
  function wipeAppView() {
    closeSheet();
    $$('.panel').forEach(function (p) { clear(p); });
    state.profile = null;
  }
  function showLock() {
    state.unlocked = false;
    wipeAppView();
    $('#app').hidden = true;
    $('#lock').hidden = false;
    var pw = $('#lockPw');
    if (pw) { pw.value = ''; pw.type = 'password'; var tg = $('#pwToggle'); if (tg) tg.textContent = '보기'; }
    var rm = $('#rememberMe'); if (rm) rm.checked = false;
    var err = $('#lockErr'); if (err) { err.hidden = true; err.textContent = ''; }
  }
  function lockNow() {
    try { localStorage.removeItem(authKey()); sessionStorage.removeItem(authKey()); } catch (e) {}
    showLock();
    toast('잠갔어요. 다시 열려면 비밀번호를 입력해 주세요.');
    setTimeout(function () { var pw = $('#lockPw'); if (pw) pw.focus(); }, 60);
  }
  function unlockUI() {
    state.unlocked = true;
    state.profile = store.get('profile') || null;
    $('#lock').hidden = true;
    $('#app').hidden = false;
    state.tab = 'home';
    renderHeader();
    switchTab('home', true);
    window.scrollTo(0, 0);
  }
  function tryUnlock() {
    var pwInput = $('#lockPw');
    var errEl = $('#lockErr');
    var lock = $('#lock');
    var val = pwInput.value;
    function fail(msg) {
      errEl.textContent = msg;
      errEl.hidden = false;
      lock.classList.remove('shake');
      void lock.offsetWidth;
      lock.classList.add('shake');
      pwInput.select();
      pwInput.focus();
    }
    if (!val) { fail('비밀번호를 입력해 주세요.'); return; }
    var hash = sha256Hex(AUTH_SALT + ':' + val).toLowerCase();
    if (hash === AUTH_HASH) {
      try {
        if ($('#rememberMe').checked) {
          localStorage.setItem(authKey(), AUTH_HASH);
          sessionStorage.removeItem(authKey());
        } else {
          sessionStorage.setItem(authKey(), AUTH_HASH);
          localStorage.removeItem(authKey());
        }
      } catch (e) {}
      errEl.hidden = true; errEl.textContent = '';
      pwInput.value = '';
      unlockUI();
      toast('잠금을 풀었어요. 오늘의 기록을 시작해 볼까요?');
    } else {
      fail('비밀번호가 맞지 않아요. 초대받은 비밀번호를 다시 확인해 주세요.');
    }
  }

  /* --------------------------------------------------------------------------
     11. 바이오마커 계산 helpers
     -------------------------------------------------------------------------- */
  function bioStatus(b, v) {
    if (v == null || !isFinite(v)) return 'empty';
    if (v < b.normal[0] || v > b.normal[1]) return 'watch';
    if (v >= b.optimal[0] && v <= b.optimal[1]) return 'optimal';
    return 'good';
  }
  function fmtVal(b, v) {
    if (v == null || !isFinite(v)) return '—';
    try {
      return Number(v).toLocaleString('ko-KR', { minimumFractionDigits: 0, maximumFractionDigits: b.dec || 0 });
    } catch (e) { return String(v); }
  }
  function rangeText(r) {
    if (r[0] <= 0 && r[1] > 0) return r[1] + ' 이하';
    if (r[1] <= 0) return r[1] + ' 이하';
    return r[0] + '~' + r[1];
  }
  function getBioEntries(id) {
    var o = store.get('bio.' + id);
    if (!o || !Array.isArray(o.entries)) return [];
    return o.entries.filter(function (e) { return e && isFinite(e.v) && isValidISO(e.d); })
      .slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }
  function latestBio(id) {
    var arr = getBioEntries(id);
    return arr.length ? arr[arr.length - 1] : null;
  }
  function saveBioEntry(id, v, d, n) {
    var arr = getBioEntries(id);
    var idx = -1;
    for (var i = 0; i < arr.length; i++) if (arr[i].d === d) { idx = i; break; }
    var entry = { v: v, d: d };
    if (n) entry.n = n;
    if (idx >= 0) arr[idx] = entry; else arr.push(entry);
    arr.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    store.set('bio.' + id, { entries: arr });
  }
  function deleteBioEntry(id, d) {
    var arr = getBioEntries(id).filter(function (e) { return e.d !== d; });
    if (arr.length) store.set('bio.' + id, { entries: arr }); else store.del('bio.' + id);
  }
  function bioCounts() {
    var c = { optimal: 0, good: 0, watch: 0, empty: 0, total: BIOMARKERS.length };
    BIOMARKERS.forEach(function (b) {
      var e = latestBio(b.id);
      var s = e ? bioStatus(b, e.v) : 'empty';
      c[s]++;
    });
    return c;
  }

  function autoQuestion(b, e) {
    if (!b || !e) return null;
    var s = bioStatus(b, e.v);
    var unit = b.unit ? ' ' + b.unit : '';
    var val = fmtVal(b, e.v) + unit;
    if (s === 'watch') {
      return b.ko + ' 수치가 ' + val + '로 일반 정상 범위(' + rangeText(b.normal) + ')를 벗어났습니다. 원인이 무엇이고 추가 검사나 치료가 필요할까요?';
    }
    if (s === 'good') {
      var dir = e.v > b.optimal[1] ? '최적 범위(' + rangeText(b.optimal) + ')보다 높습니다' : '최적 범위(' + rangeText(b.optimal) + ')보다 낮습니다';
      return b.ko + ' 수치가 ' + val + '로 정상 범위 안이지만 ' + dir + '. 생활습관·영양으로 조절할 수 있을까요? 목표 범위와 추적 간격을 어떻게 잡을까요?';
    }
    return null;
  }

  /* --------------------------------------------------------------------------
     12. 프로토콜 · 일지 helpers
     -------------------------------------------------------------------------- */
  function routineOn(date, id) { return store.getRaw('routine.' + date + '.' + id) === '1'; }
  function toggleRoutine(date, id) {
    var k = 'routine.' + date + '.' + id;
    if (store.getRaw(k) === '1') store.del(k); else store.setRaw(k, '1');
  }
  function routineCount(date) {
    var n = 0;
    for (var i = 0; i < ROUTINE_ITEMS.length; i++) if (routineOn(date, ROUTINE_ITEMS[i].id)) n++;
    return n;
  }
  function computeStreak() {
    var streak = 0;
    var d = todayISO();
    if (routineCount(d) < ROUTINE_GOAL) d = addDays(d, -1);
    while (routineCount(d) >= ROUTINE_GOAL) {
      streak++;
      d = addDays(d, -1);
      if (streak > 3660) break;
    }
    return streak;
  }

  function getDiary(date) {
    var d = store.get('diary.' + date);
    return (d && typeof d === 'object') ? d : null;
  }
  function listDiaryDates() {
    return store.keys().filter(function (k) { return k.indexOf('diary.') === 0 && isValidISO(k.slice(6)); })
      .map(function (k) { return k.slice(6); }).sort().reverse();
  }
  function getDiaryRange(n) {
    var out = [];
    var t = todayISO();
    for (var i = n - 1; i >= 0; i--) {
      var d = addDays(t, -i);
      var v = getDiary(d);
      if (v) out.push({ date: d, data: v });
    }
    return out;
  }

  /* --------------------------------------------------------------------------
     13. 5대 영역 점수 · 레이더
     -------------------------------------------------------------------------- */
  function computeAreaScores() {
    function scoreOf(b, v) {
      var s = bioStatus(b, v);
      return s === 'optimal' ? 100 : s === 'good' ? 75 : s === 'watch' ? 40 : null;
    }
    function mean(arr) { return arr.length ? arr.reduce(function (a, c) { return a + c; }, 0) / arr.length : null; }
    function nums(arr) { return arr.filter(function (x) { return typeof x === 'number' && isFinite(x); }); }

    var marker = {};
    AREAS.forEach(function (a) {
      var sc = [];
      a.markers.forEach(function (id) {
        var b = BIO_BY_ID[id]; var e = latestBio(id);
        if (b && e) { var s = scoreOf(b, e.v); if (s != null) sc.push(s); }
      });
      marker[a.id] = mean(sc);
    });

    var d7 = getDiaryRange(7).map(function (x) { return x.data; });
    var sys = mean(nums(d7.map(function (x) { return x.sys; })));
    var dia = mean(nums(d7.map(function (x) { return x.dia; })));
    var pulse = mean(nums(d7.map(function (x) { return x.pulse; })));
    var sleep = mean(nums(d7.map(function (x) { return x.sleep; })));
    var cond = mean(nums(d7.map(function (x) { return x.cond; })));
    var mood = mean(nums(d7.map(function (x) { return x.mood; })));

    var heartParts = [];
    if (sys != null) heartParts.push(scoreOf(BIO_BY_ID.bpsys, sys));
    if (dia != null) heartParts.push(scoreOf(BIO_BY_ID.bpdia, dia));
    if (pulse != null) heartParts.push(scoreOf(BIO_BY_ID.rhr, pulse));
    var heartD = mean(heartParts.filter(function (v) { return v != null; }));

    var sleepD = null;
    if (sleep != null) {
      sleepD = (sleep >= 7 && sleep <= 9) ? 100 : ((sleep >= 6 && sleep < 7) || (sleep > 9 && sleep <= 10)) ? 75 : ((sleep >= 5 && sleep < 6) || (sleep > 10 && sleep <= 11)) ? 50 : 35;
    }
    var mindParts = [];
    if (cond != null) mindParts.push(Math.max(0, Math.min(100, (cond - 1) / 4 * 100)));
    if (mood != null) mindParts.push(Math.max(0, Math.min(100, (mood - 1) / 4 * 100)));
    var mindD = mean(mindParts);

    function combine(m, d) {
      if (m == null) return d == null ? null : Math.round(d);
      if (d == null) return Math.round(m);
      return Math.round(m * 0.7 + d * 0.3);
    }

    return [
      { id: 'meta', name: '대사', score: combine(marker.meta, null) },
      { id: 'heart', name: '심혈관', score: combine(marker.heart, heartD) },
      { id: 'strength', name: '근골격·체력', score: combine(marker.strength, null) },
      { id: 'sleep', name: '수면·회복', score: combine(marker.sleep, sleepD) },
      { id: 'mind', name: '정신·인지', score: combine(marker.mind, mindD) }
    ];
  }

  function radarSvg(areas) {
    var W = 320, H = 304, cx = 160, cy = 150, R = 96;
    var n = areas.length;
    function ang(i) { return -Math.PI / 2 + i * 2 * Math.PI / n; }
    function pt(i, val) {
      var x = cx + Math.cos(ang(i)) * R * val / 100;
      var y = cy + Math.sin(ang(i)) * R * val / 100;
      return [x, y];
    }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="5대 영역 밸런스 레이더 차트">';
    [25, 50, 75, 100].forEach(function (r) {
      var pts = areas.map(function (_, i) { var p = pt(i, r); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      s += '<polygon class="radar-grid" points="' + pts + '"/>';
    });
    areas.forEach(function (_, i) {
      var p = pt(i, 100);
      s += '<line class="radar-axis" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"/>';
    });
    var tp = areas.map(function (_, i) { var p = pt(i, 85); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    s += '<polygon class="radar-target" points="' + tp + '"/>';
    var dp = areas.map(function (a, i) { var p = pt(i, a.score == null ? 0 : a.score); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    s += '<polygon class="radar-area" points="' + dp + '"/>';
    areas.forEach(function (a, i) {
      if (a.score != null) {
        var p = pt(i, a.score);
        s += '<circle class="radar-dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4"/>';
      }
    });
    areas.forEach(function (a, i) {
      var c = Math.cos(ang(i)), sn = Math.sin(ang(i));
      var lx = cx + c * (R + 24), ly = cy + sn * (R + 24);
      var anchor = Math.abs(c) < 0.2 ? 'middle' : (c > 0 ? 'start' : 'end');
      var dy = sn < -0.5 ? -10 : (sn > 0.5 ? 12 : 4);
      s += '<text class="radar-label" x="' + lx.toFixed(1) + '" y="' + (ly + dy).toFixed(1) + '" text-anchor="' + anchor + '">' + a.name + '</text>';
      s += '<text class="radar-value" x="' + lx.toFixed(1) + '" y="' + (ly + dy + 14).toFixed(1) + '" text-anchor="' + anchor + '">' + (a.score == null ? '—' : a.score) + '</text>';
    });
    s += '</svg>';
    return svgEl(s);
  }

  function sparklineSvg(b, entries) {
    var W = 92, H = 34, P = 5;
    if (!entries.length) return null;
    var vals = entries.map(function (e) { return e.v; });
    var lo = Math.min.apply(null, vals.concat([b.optimal[0], b.normal[0]]));
    var hi = Math.max.apply(null, vals.concat([b.optimal[1], b.normal[1]]));
    if (hi === lo) hi = lo + 1;
    function x(i) { return entries.length === 1 ? W / 2 : P + i * (W - 2 * P) / (entries.length - 1); }
    function y(v) { return H - P - (v - lo) / (hi - lo) * (H - 2 * P); }
    var last = entries[entries.length - 1];
    var cls = bioStatus(b, last.v);
    var stroke = cls === 'optimal' ? 'var(--emerald-2)' : cls === 'watch' ? '#C0432A' : 'var(--gold)';
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    s += '<line x1="0" x2="' + W + '" y1="' + (H - P).toFixed(1) + '" y2="' + (H - P).toFixed(1) + '" stroke="var(--line)" stroke-width="1"/>';
    if (entries.length > 1) {
      var pts = entries.map(function (e, i) { return x(i).toFixed(1) + ',' + y(e.v).toFixed(1); }).join(' ');
      s += '<polyline points="' + pts + '" fill="none" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    s += '<circle cx="' + x(entries.length - 1).toFixed(1) + '" cy="' + y(last.v).toFixed(1) + '" r="3.2" fill="' + stroke + '"/>';
    s += '</svg>';
    return svgEl(s);
  }

  /* --------------------------------------------------------------------------
     14. 렌더: 헤더
     -------------------------------------------------------------------------- */
  function renderHeader() {
    var p = state.profile || {};
    var name = (p.nickname || '').trim();
    var chip = $('#profileChipName');
    var av = $('#avatarInitial');
    if (name) { chip.textContent = name; av.textContent = name.charAt(0); }
    else { chip.textContent = '프로필'; av.textContent = '나'; }
    var ib = $('#installBtn');
    if (ib) {
      var standalone = false;
      try { standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) {}
      var on = standalone || state.installed;
      ib.classList.toggle('is-installed', on);
      var lab = ib.querySelector('.btn-label');
      if (lab) lab.textContent = on ? '설치됨' : '설치';
    }
  }

  /* --------------------------------------------------------------------------
     15. 렌더: 홈 대시보드
     -------------------------------------------------------------------------- */
  function urgentItems() {
    var c = chkCtx();
    if (!c.ok) return [];
    var today = todayISO();
    var out = [];
    CHECKUPS.forEach(function (def) {
      if (def.period !== 'year') return;
      var elig = def.elig(c);
      if (!elig.target || !elig.due) return;
      var rec = store.get('checkup.' + def.id);
      var doneThisYear = rec && rec.done && rec.done.slice(0, 4) === String(c.year);
      if (doneThisYear) return;
      out.push({ def: def, elig: elig, due: elig.due, dday: diffDays(today, elig.due) });
    });
    out.sort(function (a, b) { return a.dday - b.dday; });
    return out;
  }

  function renderHome() {
    var root = $('#panel-home');
    clear(root);

    var info = ageInfo(state.profile);
    var prof = state.profile || {};
    var today = todayISO();
    var doneToday = routineCount(today);
    var total = ROUTINE_ITEMS.length;
    var rate = Math.round(doneToday / total * 100);
    var streak = computeStreak();

    /* ---------- Hero ---------- */
    var hero = el('section', { class: 'hero' });
    hero.appendChild(svgEl(
      '<svg class="hero-art" viewBox="0 0 420 420" aria-hidden="true">' +
      '<g fill="none" stroke="#E7C685" stroke-opacity=".34" stroke-width="1.2">' +
      '<circle cx="300" cy="180" r="70"/><circle cx="300" cy="180" r="110"/><circle cx="300" cy="180" r="155"/>' +
      '<circle cx="300" cy="180" r="200" stroke-dasharray="3 9"/>' +
      '<path d="M40 340 Q 180 260 420 330" stroke-opacity=".22"/>' +
      '<path d="M40 380 Q 200 300 420 370" stroke-opacity=".16"/>' +
      '</g>' +
      '<g fill="#F8E4B0" opacity=".75"><circle cx="200" cy="96" r="2.4"/><circle cx="352" cy="68" r="1.8"/><circle cx="118" cy="180" r="2"/><circle cx="392" cy="268" r="1.6"/></g>' +
      '</svg>'
    ));
    var inner = el('div', { class: 'hero-inner' });

    var ring1 = ringEl({ pct: info ? Math.min(100, info.age / 200 * 100) : 0, size: 88, main: info ? String(info.age) : '—', sub: '만 나이', tone: 'gold' });
    var ring2 = ringEl({ pct: rate, size: 88, main: rate + '%', sub: '오늘 루틴', tone: 'emerald' });
    var rings = el('div', { class: 'hero-rings', attrs: { 'aria-hidden': 'true' } }, ring1, ring2);

    var ctxLine = info
      ? (info.by + '년생 · ' + (info.isEvenBirth ? '짝수년생' : '홀수년생') + ' · ' + (info.isTargetYear ? info.year + '년 검진 대상' : '다음 검진 ' + (info.year + 1) + '년'))
      : '프로필 미설정';
    var greet = (prof.nickname ? prof.nickname + '님, ' : '') + (info ? '오늘도 100년 뒤의 나를 위해 한 줄 기록해요.' : '닉네임과 생년월일을 넣으면 만 나이·검진 대상·200세 로드맵을 자동으로 계산해 드려요.');
    var greetBox = el('div', { class: 'hero-greet' },
      el('p', { class: 'hero-context', text: ctxLine }),
      el('h1', { class: 'hero-title', text: '200세 프로젝트' }),
      el('p', { class: 'hero-sub', text: greet }),
      !info ? el('button', { type: 'button', class: 'btn btn-gold btn-sm', style: 'margin-top:12px', text: '프로필 설정하기', on: { click: openProfileSheet } }) : null
    );
    inner.appendChild(el('div', { class: 'hero-top' }, greetBox, rings));

    function stat(k, v, unit, hint) {
      return el('div', { class: 'hero-stat' },
        el('span', { class: 'k', text: k }),
        el('span', { class: 'v' }, v, unit ? el('small', { text: unit }) : null),
        el('span', { class: 'hint', text: hint })
      );
    }
    inner.appendChild(el('div', { class: 'hero-stats' },
      stat('만 나이', info ? String(info.age) : '—', info ? '세' : '', info ? (info.daysToBday === 0 ? '오늘 생일이에요' : '생일까지 ' + info.daysToBday + '일') : '생년월일 입력 필요'),
      stat('200세까지', info ? String(200 - info.age) : '—', info ? '년' : '', info ? '현재 ' + info.age + ' / 200세' : '상징적 장기 비전'),
      stat('오늘 루틴', doneToday + '/' + total, '', rate + '% 달성 · 하루 ' + ROUTINE_GOAL + '개 목표'),
      stat('연속 달성', String(streak), '일', streak > 0 ? '지금 이어가는 중' : '오늘 ' + ROUTINE_GOAL + '개부터')
    ));

    if (info) {
      var pct = Math.max(0, Math.min(100, info.age / 200 * 100));
      var vision = el('div', { class: 'vision' },
        el('div', { class: 'vision-head' }, el('strong', { text: '200세 비전 트래커' }), el('span', { text: info.age + '세 / 200세 · ' + pct.toFixed(0) + '%' })),
        el('div', { class: 'vision-track' },
          el('div', { class: 'vision-fill', style: { width: pct + '%' } }),
          el('div', { class: 'vision-mid' }),
          el('div', { class: 'vision-marker', style: { left: pct + '%' } })
        ),
        el('div', { class: 'vision-labels' }, el('span', { text: '0세' }), el('span', { text: '100세 건강수명' }), el('span', { text: '200세 비전' }))
      );
      inner.appendChild(vision);
    }
    hero.appendChild(inner);
    root.appendChild(hero);

    /* ---------- 홈 그리드 ---------- */
    var grid = el('div', { class: 'home-grid' });
    var colL = el('div', { class: 'home-col' });
    var colR = el('div', { class: 'home-col' });
    grid.appendChild(colL); grid.appendChild(colR);
    root.appendChild(grid);

    /* --- 지금 꼭 챙길 것 --- */
    colL.appendChild(renderUrgentCard());

    /* --- 5대 영역 밸런스 --- */
    var areas = computeAreaScores();
    var anyScore = areas.some(function (a) { return a.score != null; });
    var radarBox = el('div', { class: 'radar-box' });
    radarBox.appendChild(radarSvg(areas));
    if (!anyScore) radarBox.appendChild(el('div', { class: 'radar-empty' }, el('span', { text: '바이오마커나 일지를 입력하면 5대 영역 밸런스가 그려져요' })));
    var areaList = el('div', { class: 'area-list' });
    areas.forEach(function (a) {
      areaList.appendChild(el('div', { class: 'area-row' },
        el('span', { class: 'an', text: a.name }),
        el('div', { class: 'area-bar' }, el('i', { style: { width: (a.score == null ? 0 : a.score) + '%' } })),
        el('span', { class: 'av', text: a.score == null ? '—' : String(a.score) })
      ));
    });
    var balanceCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' },
        el('div', null, el('h2', { class: 'card-title', text: '5대 영역 밸런스' }), el('p', { class: 'card-sub', text: '최신 바이오마커와 최근 7일 일지로 계산한 참고 점수예요. 금색 점선 = 참고 목표 85.' }))
      ),
      el('div', { class: 'balance-wrap' }, radarBox, areaList)
    );
    colL.appendChild(balanceCard);

    /* --- 바이오마커 한눈에 --- */
    var cnt = bioCounts();
    function tile(n, label, cls) {
      return el('div', { class: 'stat-tile ' + cls }, el('span', { class: 'n', text: String(n) }), el('span', { class: 'l', text: label }));
    }
    var flags = [];
    BIOMARKERS.forEach(function (b) {
      var e = latestBio(b.id);
      if (e) { var s = bioStatus(b, e.v); if (s === 'watch' || s === 'good') flags.push({ b: b, e: e, s: s }); }
    });
    flags.sort(function (a, b) { return (a.s === 'watch' ? 0 : 1) - (b.s === 'watch' ? 0 : 1); });
    var flagList = el('div', { class: 'flag-list' });
    if (!flags.length) {
      flagList.appendChild(el('div', { class: 'empty-hint', text: '아직 입력한 바이오마커가 없거나 모든 지표가 참고 최적 범위예요. 최근 검사 결과부터 하나씩 넣어 보세요.' }));
    } else {
      flags.slice(0, 3).forEach(function (f) {
        flagList.appendChild(el('button', {
          type: 'button', class: 'flag-row', dataset: { bioId: f.b.id },
          on: { click: function () { openBioSheet(f.b.id); } }
        },
          el('span', { class: 'fn', text: f.b.ko }),
          el('span', { class: 'fv' }, el('span', { text: fmtVal(f.b, f.e.v) + (f.b.unit ? ' ' + f.b.unit : '') }), el('span', { class: 'badge ' + STATUS_META[f.s].cls, text: STATUS_META[f.s].label }))
        ));
      });
    }
    var bioCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' },
        el('div', null, el('h2', { class: 'card-title', text: '바이오마커 한눈에' }), el('p', { class: 'card-sub', text: '총 ' + cnt.total + '개 핵심 지표 · 일반 정상 범위와 장수 참고 최적 범위를 나눠서 추적해요.' })),
        el('button', { type: 'button', class: 'card-link', text: '전체 보기 →', on: { click: function () { switchTab('bio'); } } })
      ),
      el('div', { class: 'stat-grid' }, tile(cnt.optimal, '최적', 't-opt'), tile(cnt.good, '양호', 't-good'), tile(cnt.watch, '관찰', 't-watch'), tile(cnt.empty, '미입력', 't-empty')),
      flagList
    );
    colR.appendChild(bioCard);

    /* --- 오늘의 프로토콜 미니 --- */
    var nextItems = ROUTINE_ITEMS.filter(function (it) { return !routineOn(today, it.id); }).slice(0, 3);
    var mini = el('div', { class: 'mini-proto' });
    if (!nextItems.length) {
      mini.appendChild(el('div', { class: 'urgent-clear', text: '오늘 루틴을 모두 마쳤어요. 수고하셨어요!' }));
    } else {
      nextItems.forEach(function (it) {
        mini.appendChild(el('button', {
          type: 'button', class: 'mini-proto-row', attrs: { 'aria-label': it.label + ' 완료 체크' },
          on: { click: function () { toggleRoutine(today, it.id); renderHome(); toast('"' + it.label + '" 체크!'); } }
        },
          el('span', { class: 'tick', attrs: { 'aria-hidden': 'true' } }),
          el('span', { class: 'mp-label', text: it.label })
        ));
      });
    }
    var protoCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' },
        el('div', null, el('h2', { class: 'card-title', text: '오늘의 장수 프로토콜' }), el('p', { class: 'card-sub', text: doneToday + ' / ' + total + ' 완료 · 연속 ' + streak + '일 · 하루 목표 ' + ROUTINE_GOAL + '개' })),
        el('button', { type: 'button', class: 'card-link', text: '전체 보기 →', on: { click: function () { state.protoDate = today; switchTab('protocol'); } } })
      ),
      mini
    );
    colR.appendChild(protoCard);

    /* --- 최근 생체지표 일지 --- */
    var recent = listDiaryDates().slice(0, 4);
    var diaryCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' },
        el('div', null, el('h2', { class: 'card-title', text: '최근 생체지표 일지' }), el('p', { class: 'card-sub', text: '혈압·맥박·수면·컨디션을 최근 기록부터 보여 드려요.' })),
        el('button', { type: 'button', class: 'card-link', text: '일지 쓰기 →', on: { click: function () { state.diaryDate = today; switchTab('meds'); } } })
      )
    );
    if (!recent.length) {
      diaryCard.appendChild(el('div', { class: 'empty-hint', text: '아직 일지가 없어요. 오늘의 혈압·수면·컨디션을 한 줄 적어 두면 진료 브리프와 5대 영역 점수에 자동 반영돼요.' }));
    } else {
      var dl = el('div', { class: 'diary-recent' });
      recent.forEach(function (d) {
        var v = getDiary(d) || {};
        var parts = [];
        if (v.sys != null || v.dia != null) parts.push('혈압 ' + (v.sys != null ? v.sys : '-') + '/' + (v.dia != null ? v.dia : '-'));
        if (v.pulse != null) parts.push('맥박 ' + v.pulse);
        if (v.sleep != null) parts.push('수면 ' + v.sleep + 'h');
        if (v.cond != null) parts.push('컨디션 ' + v.cond + '/5');
        if (!parts.length) parts.push('메모 기록');
        dl.appendChild(el('button', { type: 'button', class: 'diary-row', on: { click: function () { state.diaryDate = d; switchTab('meds'); } } },
          el('span', { class: 'dr-date', text: d.slice(5).replace('-', '.') + ' (' + weekdayKR(d) + ')' }),
          el('span', { class: 'dr-vals', text: parts.join(' · ') })
        ));
      });
      diaryCard.appendChild(dl);
    }
    colR.appendChild(diaryCard);
  }

  function ringEl(opt) {
    var size = opt.size || 88;
    var r = 42;
    var c = 2 * Math.PI * r;
    var pct = Math.max(0, Math.min(100, opt.pct || 0));
    var off = c * (1 - pct / 100);
    var wrap = el('div', { class: 'ring-wrap' });
    wrap.style.width = size + 'px';
    wrap.style.height = size + 'px';
    wrap.innerHTML = '<svg viewBox="0 0 100 100" class="ring-svg ' + (opt.tone === 'emerald' ? 'tone-emerald' : '') + '" aria-hidden="true">' +
      '<circle class="ring-bg" cx="50" cy="50" r="' + r + '"/>' +
      '<circle class="ring-fg" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '" transform="rotate(-90 50 50)"/>' +
      '</svg>';
    wrap.appendChild(el('div', { class: 'ring-center' }, el('strong', { text: opt.main }), el('small', { text: opt.sub })));
    return wrap;
  }

  function renderUrgentCard() {
    var c = chkCtx();
    var today = todayISO();
    var card = el('section', { class: 'card urgent-card' });
    if (!c.ok) {
      card.appendChild(el('div', { class: 'card-head' },
        el('div', null, el('h2', { class: 'card-title', text: '지금 꼭 챙길 것' }), el('p', { class: 'card-sub', text: '생년월일을 입력하면 올해 검진 대상과 마감 D-day를 자동으로 계산해 드려요.' }))
      ));
      card.appendChild(el('button', { type: 'button', class: 'btn btn-gold btn-sm', text: '생년월일 입력하기', on: { click: openProfileSheet } }));
      var info = ageInfo(state.profile);
      if (info) card.appendChild(el('p', { class: 'urgent-note', text: '검진 대상 확인: 국민건강보험공단 건강모아 → 나의 건강 → 검진대상 조회 · 건강보험25시 앱 · 1577-1000' }));
      return card;
    }
    var info = ageInfo(state.profile);
    var items = urgentItems();
    if (!items.length) {
      card.appendChild(el('div', { class: 'card-head' },
        el('div', null, el('h2', { class: 'card-title', text: '지금 꼭 챙길 것' }), el('p', { class: 'card-sub', text: c.year + '년 ' + c.parityLabel + ' 기준' }))
      ));
      card.appendChild(el('div', { class: 'urgent-clear', text: '올해 대상 검진을 모두 챙겼어요. 스케일링·예방접종 일정도 검진 캘린더에서 볼 수 있어요.' }));
      return card;
    }
    var soonest = items[0];
    var dd = soonest.dday;
    var sealTxt = dd > 0 ? 'D-' + dd : dd === 0 ? 'D-DAY' : 'D+' + (-dd);
    card.appendChild(el('div', { class: 'urgent-head' },
      el('div', { class: 'urgent-seal', attrs: { 'aria-label': '마감 ' + sealTxt } }, el('span', { text: sealTxt }), el('small', { text: '마감' })),
      el('div', null,
        el('h2', { class: 'card-title', text: '지금 꼭 챙길 것' }),
        el('p', { class: 'card-sub', text: c.year + '년 ' + c.parityLabel + ' · ' + fmtMD(soonest.due) + ' 마감 · ' + items.length + '건 남았어요' })
      )
    ));
    var list = el('div', { class: 'urgent-list' });
    items.slice(0, 4).forEach(function (it) {
      var ddt = it.dday > 0 ? 'D-' + it.dday : it.dday === 0 ? 'D-DAY' : 'D+' + (-it.dday);
      list.appendChild(el('div', { class: 'urgent-item' },
        el('div', { class: 'u-main' },
          el('span', { class: 'u-name', text: it.def.name }),
          el('span', { class: 'u-meta', text: fmtDot(it.due) + ' 마감 · ' + ddt + (it.def.id === 'nhisGeneral' ? ' · 본인부담 0원' : it.def.id === 'scaling' ? ' · 이월 불가' : ' · 기간 연장 없음') })
        ),
        el('button', { type: 'button', class: 'btn btn-gold btn-sm', text: '완료', attrs: { 'aria-label': it.def.name + ' 완료로 표시' }, on: { click: function () { markCheckupDone(it.def.id); toast(it.def.name + ' 완료로 표시했어요.'); renderHome(); } } })
      ));
    });
    card.appendChild(list);
    if (items.length > 4) {
      card.appendChild(el('button', { type: 'button', class: 'btn btn-soft btn-sm', style: 'margin-top:8px', text: '나머지 ' + (items.length - 4) + '건 보기 →', on: { click: function () { switchTab('checkup'); } } }));
    }
    card.appendChild(el('p', { class: 'urgent-note', text: '국가 암검진은 기간 연장이 없고(12/31 마감), 스케일링은 연 1회 이월 불가예요. 일반검진을 놓쳤다면 내년 1월 공단에 ‘전년도 미수검자 추가신청’을 할 수 있어요. 대상 여부는 건강보험공단 건강모아·건강보험25시·1577-1000에서 확인하세요.' }));
    return card;
  }

  /* --------------------------------------------------------------------------
     16. 렌더: 바이오마커 탭
     -------------------------------------------------------------------------- */
  function renderBio() {
    var root = $('#panel-bio');
    clear(root);

    var cnt = bioCounts();
    root.appendChild(el('div', null,
      el('h2', { class: 'section-title', text: '바이오마커 · 정밀 트래커' }),
      el('p', { class: 'section-sub', text: '핵심 ' + BIOMARKERS.length + '개 지표를 일반 정상 범위와 장수 참고 최적 범위로 나눠 추적해요. 값·검사일·메모를 넣으면 추세와 진료 질문이 자동으로 만들어져요.' })
    ));

    var summary = el('section', { class: 'card' },
      el('div', { class: 'stat-grid' },
        el('div', { class: 'stat-tile t-opt' }, el('span', { class: 'n', text: String(cnt.optimal) }), el('span', { class: 'l', text: '최적' })),
        el('div', { class: 'stat-tile t-good' }, el('span', { class: 'n', text: String(cnt.good) }), el('span', { class: 'l', text: '양호' })),
        el('div', { class: 'stat-tile t-watch' }, el('span', { class: 'n', text: String(cnt.watch) }), el('span', { class: 'l', text: '관찰' })),
        el('div', { class: 'stat-tile t-empty' }, el('span', { class: 'n', text: String(cnt.empty) }), el('span', { class: 'l', text: '미입력' }))
      )
    );
    root.appendChild(summary);

    var toolbar = el('div', { class: 'bio-toolbar' });
    var searchWrap = el('div', { class: 'bio-search' });
    searchWrap.innerHTML = ICON_SEARCH;
    var searchInput = el('input', { class: 'input', type: 'search', placeholder: '지표 이름·약어 검색 (예: ApoB, 당화혈색소)', attrs: { 'aria-label': '바이오마커 검색' }, value: state.bioQuery });
    searchInput.addEventListener('input', function () {
      state.bioQuery = searchInput.value;
      fillBioGrid(gridEl);
    });
    searchWrap.appendChild(searchInput);
    toolbar.appendChild(searchWrap);

    var chips = el('div', { class: 'chip-row scroll', attrs: { role: 'group', 'aria-label': '카테고리 필터' } });
    CATS.forEach(function (c) {
      var list = c.id === 'all' ? BIOMARKERS : BIOMARKERS.filter(function (b) { return b.cat === c.id; });
      var entered = list.filter(function (b) { return latestBio(b.id); }).length;
      var btn = el('button', { type: 'button', class: 'chip' + (state.bioCat === c.id ? ' is-active' : ''), attrs: { 'aria-pressed': state.bioCat === c.id ? 'true' : 'false' } },
        el('span', { text: c.name }), el('span', { class: 'chip-count', text: entered + '/' + list.length })
      );
      btn.addEventListener('click', function () { state.bioCat = c.id; renderBio(); });
      chips.appendChild(btn);
    });
    toolbar.appendChild(chips);
    root.appendChild(toolbar);

    var gridEl = el('div', { class: 'bio-grid' });
    root.appendChild(gridEl);
    fillBioGrid(gridEl);
  }

  function fillBioGrid(gridEl) {
    clear(gridEl);
    var q = (state.bioQuery || '').trim().toLowerCase();
    var list = BIOMARKERS.filter(function (b) {
      if (state.bioCat !== 'all' && b.cat !== state.bioCat) return false;
      if (!q) return true;
      return (b.ko + ' ' + b.short + ' ' + b.id).toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      gridEl.appendChild(el('div', { class: 'empty-hint', text: '검색 결과가 없어요. 다른 이름이나 약어로 찾아보세요.' }));
      return;
    }
    list.forEach(function (b) { gridEl.appendChild(bioCardEl(b)); });
  }

  function bioCardEl(b) {
    var entries = getBioEntries(b.id);
    var latest = entries.length ? entries[entries.length - 1] : null;
    var st = latest ? bioStatus(b, latest.v) : 'empty';
    var card = el('button', { type: 'button', class: 'bio-card s-' + st, dataset: { bioId: b.id }, attrs: { 'aria-label': b.ko + ' 상세 보기' } });
    card.addEventListener('click', function () { openBioSheet(b.id); });

    card.appendChild(el('div', { class: 'bio-card-top' },
      el('div', { class: 'bio-name' }, el('strong', { text: b.ko }), el('small', { text: b.short + (b.unit ? ' · ' + b.unit : '') })),
      el('span', { class: 'badge ' + STATUS_META[st].cls, text: STATUS_META[st].label })
    ));

    var side = el('div', { class: 'bio-side' });
    if (latest) side.appendChild(el('span', { class: 'bio-date', text: fmtDot(latest.d).slice(5) }));
    var sp = sparklineSvg(b, entries);
    if (sp) side.appendChild(el('div', { class: 'spark' }, sp));

    card.appendChild(el('div', { class: 'bio-mid' },
      el('div', { class: 'bio-val' + (latest ? '' : ' none') },
        el('span', { class: 'v', text: latest ? fmtVal(b, latest.v) : '미입력' }),
        latest && b.unit ? el('span', { class: 'u', text: b.unit }) : null
      ),
      side
    ));
    card.appendChild(el('div', { class: 'bio-ranges' },
      el('span', null, el('b', { text: '일반 ' }), rangeText(b.normal) + (b.unit ? ' ' + b.unit : '')),
      el('span', null, el('b', { text: '최적 ' }), rangeText(b.optimal) + (b.unit ? ' ' + b.unit : ''))
    ));
    return card;
  }

  function rangeBarEl(b, v) {
    var n = b.normal, o = b.optimal;
    var dmin = Math.min(n[0], o[0]), dmax = Math.max(n[1], o[1]);
    var pad = (dmax - dmin) * 0.16 || 1;
    var lo = dmin - pad, hi = dmax + pad;
    if (n[0] >= 0 && o[0] >= 0) lo = Math.max(0, lo);
    function pct(x) { return Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100)); }
    var track = el('div', { class: 'rangebar-track' });
    track.appendChild(el('div', { class: 'rangebar-normal', style: { left: pct(n[0]) + '%', width: (pct(n[1]) - pct(n[0])) + '%' } }));
    track.appendChild(el('div', { class: 'rangebar-opt', style: { left: pct(o[0]) + '%', width: (pct(o[1]) - pct(o[0])) + '%' } }));
    if (v != null && isFinite(v)) {
      track.appendChild(el('div', { class: 'rangebar-pin' + (bioStatus(b, v) === 'watch' ? ' s-watch' : ''), style: { left: pct(v) + '%' } }));
    }
    function tick(x) { return Number(x).toLocaleString('ko-KR', { maximumFractionDigits: b.dec || 0 }); }
    return el('div', { class: 'rangebar' },
      track,
      el('div', { class: 'rangebar-scale' }, el('span', { text: tick(lo) }), el('span', { text: tick(hi) })),
      el('div', { class: 'rangebar-legend' },
        el('span', null, el('i', { class: 'lg-norm' }), '일반 정상 ' + rangeText(n)),
        el('span', null, el('i', { class: 'lg-opt' }), '장수 참고 최적 ' + rangeText(o))
      )
    );
  }

  function trendChartEl(b, entries) {
    var W = 560, H = 210, L = 46, R = 16, T = 16, B = 30;
    var pw = W - L - R, ph = H - T - B;
    var n = b.normal, o = b.optimal;
    var vals = entries.map(function (e) { return e.v; });
    var dmin = Math.min.apply(null, vals.concat([n[0], o[0]]));
    var dmax = Math.max.apply(null, vals.concat([n[1], o[1]]));
    if (dmax === dmin) dmax = dmin + 1;
    var pad = (dmax - dmin) * 0.08;
    var lo = dmin - pad, hi = dmax + pad;
    function y(v) { return T + ph - (v - lo) / (hi - lo) * ph; }
    function x(i) { return entries.length === 1 ? L + pw / 2 : L + i * pw / (entries.length - 1); }

    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="추세 그래프">';
    s += '<rect class="chart-band-normal" x="' + L + '" y="' + y(n[1]).toFixed(1) + '" width="' + pw + '" height="' + Math.max(0, y(n[0]) - y(n[1])).toFixed(1) + '"/>';
    s += '<rect class="chart-band" x="' + L + '" y="' + y(o[1]).toFixed(1) + '" width="' + pw + '" height="' + Math.max(0, y(o[0]) - y(o[1])).toFixed(1) + '"/>';
    for (var g = 0; g <= 4; g++) {
      var gv = lo + (hi - lo) * g / 4;
      var gy = y(gv);
      s += '<line class="chart-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '"/>';
      s += '<text class="chart-axis" x="' + (L - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end">' + Number(gv).toLocaleString('ko-KR', { maximumFractionDigits: b.dec || 0 }) + '</text>';
    }
    if (entries.length > 1) {
      var pts = entries.map(function (e, i) { return x(i).toFixed(1) + ',' + y(e.v).toFixed(1); }).join(' ');
      s += '<polyline class="chart-line" points="' + pts + '"/>';
    }
    entries.forEach(function (e, i) {
      s += '<circle class="chart-dot" cx="' + x(i).toFixed(1) + '" cy="' + y(e.v).toFixed(1) + '" r="' + (i === entries.length - 1 ? 4.5 : 3.5) + '"/>';
    });
    s += '<text class="chart-axis" x="' + L + '" y="' + (H - 8) + '" text-anchor="start">' + fmtDot(entries[0].d) + '</text>';
    if (entries.length > 2) {
      var mid = entries[Math.floor((entries.length - 1) / 2)];
      s += '<text class="chart-axis" x="' + (L + pw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + fmtDot(mid.d) + '</text>';
    }
    if (entries.length > 1) {
      s += '<text class="chart-axis" x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end">' + fmtDot(entries[entries.length - 1].d) + '</text>';
    }
    s += '</svg>';
    return svgEl(s);
  }

  function openBioSheet(id) {
    var b = BIO_BY_ID[id];
    if (!b) return;
    var entries = getBioEntries(id);
    var latest = entries.length ? entries[entries.length - 1] : null;
    var st = latest ? bioStatus(b, latest.v) : 'empty';
    openSheet(b.ko, b.short + (b.unit ? ' · ' + b.unit : '') + ' · ' + (CATS.filter(function (c) { return c.id === b.cat; })[0] || {}).name, function (body) {

      /* 상단 값 */
      body.appendChild(el('div', { class: 'bio-detail-top' },
        el('div', { class: 'bio-detail-val' },
          el('span', { class: 'v', text: latest ? fmtVal(b, latest.v) : '—' }),
          latest && b.unit ? el('span', { class: 'u', text: b.unit }) : null,
          latest ? el('span', { class: 'd', text: latest.d }) : null
        ),
        el('span', { class: 'badge ' + STATUS_META[st].cls, text: STATUS_META[st].label })
      ));

      body.appendChild(rangeBarEl(b, latest ? latest.v : null));

      /* 설명 */
      body.appendChild(el('p', { class: 'disclaimer', style: 'font-size:13px;color:var(--ink-2)', text: b.note }));

      /* HOMA-IR 자동 계산 제안 */
      if (id === 'homair') {
        var fbgE = latestBio('fbg'), finsE = latestBio('fins');
        if (fbgE && finsE && fbgE.v > 0 && finsE.v > 0) {
          var calc = (fbgE.v * finsE.v / 405);
          body.appendChild(el('div', { class: 'question-box' },
            el('p', { text: '공복혈당 ' + fmtVal(BIO_BY_ID.fbg, fbgE.v) + ' mg/dL × 공복인슐린 ' + fmtVal(BIO_BY_ID.fins, finsE.v) + ' µIU/mL ÷ 405 = ' + calc.toFixed(2) }),
            el('button', { type: 'button', class: 'btn btn-soft btn-sm', text: '이 계산값 사용하기', on: { click: function () {
              saveBioEntry('homair', Math.round(calc * 100) / 100, todayISO(), '공복혈당·인슐린으로 자동 계산');
              toast('HOMA-IR 계산값을 저장했어요.'); renderTabIf('bio'); if (state.tab === 'home') renderHome(); openBioSheet('homair');
            } } })
          ));
        }
      }

      /* 추세 그래프 */
      var trendBox = el('div', { class: 'trend-box' });
      trendBox.appendChild(el('div', { class: 'trend-title' }, el('span', { text: '추세 그래프' }), el('span', { class: 'mono', style: 'font-weight:500;color:var(--ink-3)', text: entries.length + '회 기록' })));
      if (!entries.length) {
        trendBox.appendChild(el('div', { class: 'trend-empty', text: '아직 기록이 없어요. 아래에 첫 검사 결과를 넣어 보세요.' }));
      } else {
        trendBox.appendChild(trendChartEl(b, entries));
        trendBox.appendChild(el('div', { class: 'rangebar-legend' }, el('span', null, el('i', { class: 'lg-norm' }), '일반 정상'), el('span', null, el('i', { class: 'lg-opt' }), '장수 참고 최적')));
        if (entries.length === 1) trendBox.appendChild(el('div', { class: 'trend-empty', text: '2회 이상 기록하면 변화 선이 그려져요.' }));
      }
      body.appendChild(trendBox);

      /* 입력 폼 */
      var valInput = el('input', { class: 'input mono', type: 'number', step: 'any', inputmode: 'decimal', placeholder: '예: ' + (b.optimal[1] || b.normal[1]), attrs: { 'aria-label': b.ko + ' 수치' }, value: latest ? String(latest.v) : '' });
      var dateInput = el('input', { class: 'input', type: 'date', attrs: { 'aria-label': '검사일' }, value: latest ? latest.d : todayISO() });
      var memoInput = el('input', { class: 'input', type: 'text', placeholder: '메모 (예: 공복 10시간, ○○병원)', attrs: { 'aria-label': '메모' }, value: '' });
      var formErr = el('p', { class: 'disclaimer', style: 'color:var(--st-watch-ink);font-weight:700', hidden: true });
      var form = el('div', { class: 'entry-form' },
        el('div', { class: 'field' }, el('label', { text: '수치 (' + (b.unit || '단위 없음') + ')' }), valInput),
        el('div', { class: 'field' }, el('label', { text: '검사일' }), dateInput),
        el('div', { class: 'field span-2' }, el('label', { text: '메모 (선택)' }), memoInput),
        formErr,
        el('button', { type: 'button', class: 'btn btn-primary span-2', text: '기록 저장', on: { click: function () {
          var raw = valInput.value.trim();
          var v = Number(raw);
          if (raw === '' || !isFinite(v)) { formErr.textContent = '숫자로 된 수치를 입력해 주세요.'; formErr.hidden = false; valInput.focus(); return; }
          if (!isValidISO(dateInput.value)) { formErr.textContent = '검사일을 정확히 선택해 주세요.'; formErr.hidden = false; return; }
          if (dateInput.value > todayISO()) { formErr.textContent = '검사일은 오늘 이후로 정할 수 없어요.'; formErr.hidden = false; return; }
          saveBioEntry(id, v, dateInput.value, memoInput.value.trim());
          toast(b.ko + ' 기록을 저장했어요.');
          renderTabIf('bio');
          if (state.tab === 'home') renderHome();
          openBioSheet(id);
        } } })
      );
      body.appendChild(el('div', null, el('h3', { style: 'margin:0 0 8px;font-size:15.5px', text: '새 기록 넣기 · 같은 날짜는 덮어써요' }), form));

      /* 이력 */
      if (entries.length) {
        body.appendChild(el('div', null,
          el('h3', { style: 'margin:0 0 8px;font-size:15.5px', text: '기록 이력' }),
          (function () {
            var list = el('div', { class: 'history-list' });
            entries.slice().reverse().forEach(function (e) {
              var delBtn = el('button', { type: 'button', class: 'h-icon-btn', attrs: { 'aria-label': e.d + ' 기록 삭제' }, html: ICON_TRASH });
              delBtn.addEventListener('click', function () {
                if (delBtn.dataset.confirm !== '1') {
                  delBtn.dataset.confirm = '1';
                  delBtn.style.width = 'auto';
                  delBtn.style.padding = '0 12px';
                  delBtn.style.background = 'var(--st-watch-bg)';
                  delBtn.style.color = 'var(--st-watch-ink)';
                  delBtn.textContent = '삭제?';
                  delBtn.style.fontSize = '12.5px';
                  delBtn.style.fontWeight = '700';
                  return;
                }
                deleteBioEntry(id, e.d);
                toast('기록을 삭제했어요.');
                renderTabIf('bio');
                if (state.tab === 'home') renderHome();
                openBioSheet(id);
              });
              var es = bioStatus(b, e.v);
              list.appendChild(el('div', { class: 'history-item' },
                el('div', { class: 'h-main' },
                  el('span', { class: 'h-val', text: fmtVal(b, e.v) + (b.unit ? ' ' + b.unit : '') }),
                  el('span', { class: 'h-date', text: e.d }),
                  el('span', { class: 'badge ' + STATUS_META[es].cls, style: 'margin-left:6px', text: STATUS_META[es].label }),
                  e.n ? el('span', { class: 'h-note', text: e.n }) : null
                ),
                delBtn
              ));
            });
            return list;
          })()
        ));
      }

      /* 진료 질문 */
      var q = latest ? autoQuestion(b, latest) : null;
      if (q) {
        var qBox = el('div', { class: 'question-box' },
          el('p', { text: q }),
          el('button', { type: 'button', class: 'btn btn-soft btn-sm', text: '진료 질문 복사', on: { click: function () {
            copyText(q).then(function (ok) { toast(ok ? '진료 질문을 복사했어요. 진료 브리프에도 담겨요.' : '복사에 실패했어요.'); });
          } } })
        );
        body.appendChild(el('div', null, el('h3', { style: 'margin:0 0 8px;font-size:15.5px', text: '의사에게 물어볼 질문' }), qBox));
      } else if (latest) {
        body.appendChild(el('div', { class: 'question-box' }, el('p', { text: '현재 참고 최적 범위 안이에요. 다음 검진에서 이 범위를 잘 유지하고 있는지 확인해 보세요.' })));
      }

      body.appendChild(el('p', { class: 'disclaimer', text: '참고 범위는 검사 기관·연령·성별·임상 상황에 따라 달라질 수 있어요. 해석과 치료 결정은 반드시 의사와 상담하세요.' }));
    });
  }

  /* --------------------------------------------------------------------------
     17. 렌더: 프로토콜 탭
     -------------------------------------------------------------------------- */
  function renderProtocol() {
    var root = $('#panel-protocol');
    clear(root);
    var today = todayISO();
    var date = isValidISO(state.protoDate) ? state.protoDate : today;
    state.protoDate = date;
    var doneCount = routineCount(date);
    var total = ROUTINE_ITEMS.length;
    var pct = Math.round(doneCount / total * 100);
    var streak = computeStreak();
    var isToday = date === today;

    root.appendChild(el('div', null,
      el('h2', { class: 'section-title', text: '일일 장수 프로토콜' }),
      el('p', { class: 'section-sub', text: '4대 기둥(Zone 2 · VO₂ Max · 근력·균형 · 수면)과 영양·시간제한식사·스트레스·사회적 연결, 수지침 셀프케어를 시간대별로 원탭 체크해요. 하루 ' + ROUTINE_GOAL + '개 이상이면 달성일!' })
    ));

    /* 상단 요약 */
    var dateInput = el('input', { class: 'input', type: 'date', attrs: { 'aria-label': '기록 날짜' }, value: date });
    dateInput.addEventListener('change', function () {
      if (isValidISO(dateInput.value)) { state.protoDate = dateInput.value; renderProtocol(); }
    });
    var ring = ringEl({ pct: pct, size: 86, main: doneCount + '/' + total, sub: pct + '%', tone: 'emerald' });
    ring.classList.add('proto-ring');
    var sumCard = el('section', { class: 'card proto-top' },
      el('div', { class: 'proto-date-row' },
        dateInput,
        el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: '오늘', on: { click: function () { state.protoDate = today; renderProtocol(); } } }),
        !isToday ? el('span', { class: 'badge b-target', text: (date > today ? '미래 날짜' : '지난 기록') }) : null
      ),
      el('div', { class: 'proto-summary' },
        ring,
        el('div', { class: 'proto-summary-text' },
          el('strong', { text: isToday ? '오늘의 달성률 ' + pct + '%' : fmtMD(date) + ' (' + weekdayKR(date) + ') 달성률 ' + pct + '%' }),
          el('span', { text: '연속 달성 ' + streak + '일 · 하루 ' + ROUTINE_GOAL + '개 이상 체크하면 달성일로 셉니다' }),
          el('span', { text: doneCount >= ROUTINE_GOAL ? '오늘 목표를 채웠어요!' : (ROUTINE_GOAL - doneCount) + '개 더 체크하면 오늘 달성!' })
        )
      )
    );
    /* 최근 7일 heat strip */
    var heat = el('div', { class: 'heat-row' });
    for (var i = 6; i >= 0; i--) {
      var d = addDays(today, -i);
      var c = routineCount(d);
      var lvl = c === 0 ? 0 : (c >= ROUTINE_GOAL ? 3 : c >= 5 ? 2 : 1);
      var cell = el('button', {
        type: 'button', class: 'heat-cell' + (lvl ? ' lv' + lvl : '') + (d === date ? ' is-sel' : ''),
        attrs: { 'aria-label': fmtMD(d) + ' ' + c + '개 완료' },
        on: { click: function (dd) { return function () { state.protoDate = dd; renderProtocol(); }; }(d) }
      },
        el('span', { text: weekdayKR(d) }),
        el('b', { text: String(c) })
      );
      heat.appendChild(cell);
    }
    sumCard.appendChild(heat);
    sumCard.appendChild(el('div', { class: 'heat-legend' }, el('span', { text: '최근 7일 · 칸을 누르면 그날 기록으로 이동' }), el('span', { text: '진할수록 많이 완료' })));
    root.appendChild(sumCard);

    /* 기둥 범례 */
    var legend = el('div', { class: 'pillar-legend' });
    Object.keys(PILLARS).forEach(function (k) {
      var p = PILLARS[k];
      legend.appendChild(el('span', { class: 'pillar-tag ' + p.cls }, el('span', { class: 'pillar-dot' }), p.name));
    });
    root.appendChild(legend);

    /* 시간대별 그룹 */
    TIMES.forEach(function (tm) {
      var items = ROUTINE_ITEMS.filter(function (it) { return it.time === tm.id; });
      var doneInGroup = items.filter(function (it) { return routineOn(date, it.id); }).length;
      var grp = el('section', { class: 'card proto-group' },
        el('div', { class: 'proto-group-head' }, el('h3', { text: tm.name }), el('span', { text: doneInGroup + ' / ' + items.length + ' · ' + tm.sub }))
      );
      var list = el('div', { class: 'proto-list' });
      items.forEach(function (it) {
        var on = routineOn(date, it.id);
        var p = PILLARS[it.pillar];
        var btn = el('button', {
          type: 'button', class: 'proto-item' + (on ? ' done' : ''), dataset: { itemId: it.id },
          attrs: { 'aria-pressed': on ? 'true' : 'false', 'aria-label': it.label + (on ? ' 완료 취소' : ' 완료 체크') }
        },
          el('span', { class: 'box', attrs: { 'aria-hidden': 'true' }, html: ICON_CHECK }),
          el('span', { class: 'pi-body' },
            el('span', { class: 'pi-label', text: it.label }),
            el('span', { class: 'pi-desc', text: it.desc }),
            el('span', { class: 'pillar-tag ' + p.cls }, el('span', { class: 'pillar-dot' }), p.name)
          )
        );
        btn.addEventListener('click', function () {
          toggleRoutine(date, it.id);
          var nowOn = routineOn(date, it.id);
          if (nowOn) toast('"' + it.label + '" 체크!'); else toast('체크를 풀었어요.');
          renderProtocol();
        });
        list.appendChild(btn);
      });
      grp.appendChild(list);
      root.appendChild(grp);
    });

    /* 수지침·자율 컨디션 메모 */
    var noteKey = 'protocol.note.' + date;
    var noteInput = el('textarea', { class: 'input', placeholder: '오늘의 컨디션, 수지침·자율신경 셀프케어, 몸의 느낌을 자유롭게 적어 주세요. (예: 손·발 반사점 5분, 어깨 뻐근함, 수면 7시간)', attrs: { 'aria-label': '프로토콜 메모' } });
    noteInput.value = store.getRaw(noteKey) || '';
    var noteTimer = null;
    noteInput.addEventListener('input', function () {
      if (noteTimer) clearTimeout(noteTimer);
      noteTimer = setTimeout(function () {
        if (noteInput.value) store.setRaw(noteKey, noteInput.value); else store.del(noteKey);
      }, 400);
    });
    var noteCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('div', null, el('h2', { class: 'card-title', text: '수지침 · 자율 컨디션 관리 메모' }), el('p', { class: 'card-sub', text: fmtMD(date) + ' · 선택 항목이에요. 적으면 진료 브리프의 최근 메모에도 함께 담겨요.' }))),
      noteInput,
      el('div', { class: 'note-save-row' },
        el('span', { class: 'tiny muted', text: '입력하면 자동 저장돼요.' }),
        el('button', { type: 'button', class: 'btn btn-primary btn-sm', text: '메모 저장', on: { click: function () {
          if (noteTimer) clearTimeout(noteTimer);
          if (noteInput.value) store.setRaw(noteKey, noteInput.value); else store.del(noteKey);
          toast('메모를 저장했어요.');
        } } })
      )
    );
    root.appendChild(noteCard);
  }

  /* --------------------------------------------------------------------------
     18. 렌더: 검진 캘린더 탭
     -------------------------------------------------------------------------- */
  function cycleText(def) {
    if (def.cycleMonths == null) return '1회 또는 의사 상담';
    if (def.cycleMonths === 6) return '6개월마다';
    if (def.cycleMonths === 12) return '1년마다';
    if (def.cycleMonths === 120) return '10년마다';
    if (def.cycleMonths % 12 === 0) return (def.cycleMonths / 12) + '년마다';
    return def.cycleMonths + '개월마다';
  }
  function markCheckupDone(id) {
    var t = todayISO();
    var def = CHK_BY_ID[id];
    var rec = store.get('checkup.' + id) || {};
    var next = (def && def.cycleMonths) ? addMonths(t, def.cycleMonths) : null;
    var out = { done: t };
    if (rec.next && !next) out.next = rec.next; else if (next) out.next = next;
    store.set('checkup.' + id, out);
  }
  function undoCheckup(id) {
    var rec = store.get('checkup.' + id);
    if (!rec) return;
    if (rec.next) store.set('checkup.' + id, { next: rec.next }); else store.del('checkup.' + id);
  }
  function setCheckupNext(id, nextDate) {
    var def = CHK_BY_ID[id];
    var rec = store.get('checkup.' + id) || {};
    if (nextDate) rec.next = nextDate; else delete rec.next;
    if (!rec.done && !rec.next) store.del('checkup.' + id); else store.set('checkup.' + id, rec);
  }
  function listCustomCheckups() {
    return store.keys().filter(function (k) { return k.indexOf('checkup.custom.') === 0; }).map(function (k) {
      var o = store.get('' + k);
      return { cid: k.slice('checkup.custom.'.length), key: k, data: o };
    }).filter(function (x) { return x.data && x.data.name; }).sort(function (a, b) { return (a.data.createdAt || 0) - (b.data.createdAt || 0); });
  }

  function renderCheckup() {
    var root = $('#panel-checkup');
    clear(root);
    var c = chkCtx();
    var today = todayISO();

    root.appendChild(el('div', null,
      el('h2', { class: 'section-title', text: '생애주기 예방검진 · 주치의 캘린더' }),
      el('p', { class: 'section-sub', text: '출생연도·만 나이에 따라 국가검진·암검진 대상과 주기를 자동으로 계산해요. 완료 날짜와 다음 예정일을 기록해 두세요.' })
    ));

    /* 요약 */
    var sumCard = el('section', { class: 'card chk-summary' });
    if (!c.ok) {
      sumCard.appendChild(el('p', { text: '생년월일을 입력하면 만 나이, 짝수/홀수년생 여부, 올해 검진 대상과 성·연령별 항목(56세 C형간염·폐기능, 여성 골밀도 등)을 자동으로 표시해 드려요.' }));
      sumCard.appendChild(el('button', { type: 'button', class: 'btn btn-gold btn-sm', style: 'align-self:flex-start', text: '프로필 입력하기', on: { click: openProfileSheet } }));
    } else {
      var info = ageInfo(state.profile);
      sumCard.appendChild(el('div', { class: 'chk-summary-row' },
        el('span', { class: 'badge b-soft', text: '만 ' + info.age + '세' }),
        el('span', { class: 'badge b-soft', text: info.by + '년생 · ' + (info.isEvenBirth ? '짝수년생' : '홀수년생') }),
        el('span', { class: 'badge ' + (info.isTargetYear ? 'b-target' : 'b-empty'), text: info.isTargetYear ? info.year + '년 검진 대상' : '다음 검진 ' + (info.year + 1) + '년' })
      ));
      if (info.isTargetYear) {
        sumCard.appendChild(el('p', { text: info.year + '년은 ' + c.parityLabel + '이라 일반건강검진·2년 주기 암검진 대상이에요(비사무직 직장가입자는 매년). 검진 기간은 12/31까지이고 암검진은 기간 연장이 없어요. 스케일링도 연 1회 이월되지 않아요.' }));
      } else {
        sumCard.appendChild(el('p', { text: info.year + '년은 ' + c.parityLabel + '이라 일반검진 대상이 아니에요. 다음 일반검진은 ' + (info.year + 1) + '년이며, 매년 받는 대장암 검진·스케일링과 나이별 항목은 아래에서 확인하세요.' }));
      }
      sumCard.appendChild(el('p', { text: '확인 방법: 국민건강보험공단 건강모아 → 나의 건강 → 검진대상 조회 · 건강보험25시 앱 · 고객센터 1577-1000' }));
    }
    root.appendChild(sumCard);

    /* 그룹별 카드 */
    CHK_GROUPS.forEach(function (g) {
      var defs = CHECKUPS.filter(function (d) { return d.group === g.id; });
      var customs = g.id === 'custom' ? listCustomCheckups() : [];
      if (!defs.length && !customs.length && g.id === 'custom') {
        var gh0 = el('div', { class: 'chk-group' });
        gh0.appendChild(el('div', { class: 'chk-group-head' }, el('h3', { text: g.name }), el('span', { text: g.sub })));
        gh0.appendChild(el('div', { class: 'empty-hint', text: '직접 추가한 검진이 없어요. 아래에서 검사 이름과 주기를 넣어 나만의 검진 항목을 추가해 보세요.' }));
        root.appendChild(gh0);
        return;
      }
      var gh = el('div', { class: 'chk-group' });
      gh.appendChild(el('div', { class: 'chk-group-head' }, el('h3', { text: g.name }), el('span', { text: g.sub })));
      var grid = el('div', { class: 'chk-grid' });
      defs.forEach(function (def) { grid.appendChild(chkCardEl(def, c, today)); });
      customs.forEach(function (cu) {
        var d = cu.data;
        var pseudo = { id: cu.key, name: d.name, cycleMonths: d.months || 12, desc: d.note || '직접 추가한 검진 항목이에요.', elig: function () { return { target: false, tag: cycleText({ cycleMonths: d.months || 12 }) }; }, isCustom: true, cid: cu.cid };
        grid.appendChild(chkCardEl(pseudo, c, today));
      });
      gh.appendChild(grid);
      root.appendChild(gh);
    });

    /* 사용자 추가 폼 */
    var cName = el('input', { class: 'input', type: 'text', placeholder: '예: 갑상선 초음파', attrs: { 'aria-label': '검진 이름' } });
    var cMonths = el('select', { class: 'input', attrs: { 'aria-label': '권장 주기' } },
      el('option', { value: '6', text: '6개월마다' }), el('option', { value: '12', text: '1년마다' }), el('option', { value: '24', text: '2년마다' }), el('option', { value: '36', text: '3년마다' }), el('option', { value: '60', text: '5년마다' }));
    cMonths.value = '12';
    var cNote = el('input', { class: 'input', type: 'text', placeholder: '메모 (예: ○○병원, 의사 권장)', attrs: { 'aria-label': '검진 메모' } });
    var addCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('div', null, el('h2', { class: 'card-title', text: '검진 항목 직접 추가' }), el('p', { class: 'card-sub', text: '병원에서 권고받은 검사·영양·치료 일정을 나만의 항목으로 넣어 관리해요.' }))),
      el('div', { class: 'form-grid' },
        el('div', { class: 'field span-2' }, el('label', { text: '검진 이름' }), cName),
        el('div', { class: 'field' }, el('label', { text: '권장 주기' }), cMonths),
        el('div', { class: 'field' }, el('label', { text: '메모 (선택)' }), cNote),
        el('button', { type: 'button', class: 'btn btn-gold span-2', text: '검진 항목 추가', on: { click: function () {
          var nm = cName.value.trim();
          if (!nm) { toast('검진 이름을 입력해 주세요.'); cName.focus(); return; }
          var cid = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
          store.set('checkup.custom.' + cid, { name: nm.slice(0, 60), months: Number(cMonths.value) || 12, note: cNote.value.trim().slice(0, 160), done: null, next: null, createdAt: Date.now() });
          toast('검진 항목을 추가했어요.');
          renderCheckup();
        } } })
      )
    );
    root.appendChild(addCard);

    root.appendChild(el('p', { class: 'disclaimer', style: 'padding:0 4px', text: '국가검진 대상·항목은 국민건강보험공단 안내(2026년 기준)를 참고했어요. 실제 대상 여부와 검사 항목은 공단 조회 결과와 검진 기관 안내를 우선하세요. 선택 검사(CAC·MRI·유전체 등)는 비용·위험을 의사와 상의한 뒤 결정하세요.' }));
  }

  function chkCardEl(def, c, today) {
    var key = def.isCustom ? ('custom.' + def.cid) : def.id;
    var fullKey = def.isCustom ? ('checkup.custom.' + def.cid) : ('checkup.' + def.id);
    var rec = store.get(fullKey) || {};
    var elig = def.elig ? def.elig(c) : { target: false, tag: '' };
    var done = !!rec.done;
    var doneThisYear = def.period === 'year' && done && rec.done.slice(0, 4) === String(c.year);
    var next = rec.next || (done && def.cycleMonths ? addMonths(rec.done, def.cycleMonths) : null);

    var card = el('div', { class: 'chk-card' + (done ? ' is-done' : '') + (elig.target && def.period === 'year' && !doneThisYear ? ' is-target' : '') });
    var badge;
    if (done) badge = el('span', { class: 'badge b-optimal', text: '완료' });
    else if (def.period === 'year' && elig.target) badge = el('span', { class: 'badge b-target', text: '올해 대상' });
    else if (elig.target) badge = el('span', { class: 'badge b-soft', text: '권장' });
    else badge = el('span', { class: 'badge b-empty', text: '해당 시' });

    card.appendChild(el('div', { class: 'chk-top' },
      el('div', null, el('h4', { text: def.name }), el('p', { class: 'chk-tag', text: elig.tag || '' })),
      badge
    ));
    card.appendChild(el('p', { class: 'chk-desc', text: def.desc }));

    var meta = el('div', { class: 'chk-meta' }, el('span', null, '주기 ', el('b', { text: cycleText(def) })));
    if (rec.done) meta.appendChild(el('span', null, '완료 ', el('b', { text: fmtDot(rec.done) })));
    if (next) meta.appendChild(el('span', null, '다음 예정 ', el('b', { text: fmtDot(next) })));
    card.appendChild(meta);

    var nextInput = el('input', { class: 'input', type: 'date', attrs: { 'aria-label': def.name + ' 다음 예정일' }, value: rec.next || '' });
    nextInput.addEventListener('change', function () {
      var nv = isValidISO(nextInput.value) ? nextInput.value : '';
      if (def.isCustom) {
        var cu = store.get(fullKey) || {};
        cu.next = nv || null; store.set(fullKey, cu);
      } else {
        setCheckupNext(key, nv);
      }
      toast(nv ? '다음 예정일을 ' + fmtDot(nv) + '로 저장했어요.' : '다음 예정일을 지웠어요.');
      renderCheckup();
    });
    var actions = el('div', { class: 'chk-actions' });
    if (done) {
      actions.appendChild(el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: '완료 취소', on: { click: function () {
        if (def.isCustom) { var cu = store.get(fullKey) || {}; cu.done = null; store.set(fullKey, cu); }
        else undoCheckup(key);
        toast('완료 표시를 취소했어요.'); renderCheckup();
      } } }));
    } else {
      actions.appendChild(el('button', { type: 'button', class: 'btn btn-primary btn-sm', text: '완료 기록', attrs: { 'aria-label': def.name + ' 완료 기록' }, on: { click: function () {
        var t = todayISO();
        if (def.isCustom) { var cu = store.get(fullKey) || {}; cu.done = t; cu.next = addMonths(t, def.cycleMonths || 12); store.set(fullKey, cu); }
        else markCheckupDone(key);
        toast(def.name + ' 완료! 다음 예정일을 계산했어요.'); renderCheckup();
      } } }));
    }
    if (def.isCustom) {
      actions.appendChild(el('button', { type: 'button', class: 'btn btn-danger btn-sm', text: '삭제', on: { click: function () { store.del(fullKey); toast('항목을 삭제했어요.'); renderCheckup(); } } }));
    }
    actions.appendChild(el('div', { class: 'chk-next' }, el('span', { text: '다음 예정일 직접 설정' }), nextInput));
    card.appendChild(actions);
    return card;
  }

  /* --------------------------------------------------------------------------
     19. 렌더: 약·일지 탭
     -------------------------------------------------------------------------- */
  function listSupps() {
    var order = { '기상': 0, '아침': 1, '점심': 2, '저녁': 3, '취침': 4, '필요시': 5 };
    return store.keys().filter(function (k) { return k.indexOf('supp.') === 0; }).map(function (k) {
      var o = store.get('' + k) || {};
      return { id: k.slice(5), key: k, data: o };
    }).filter(function (x) { return x.data && x.data.name; }).sort(function (a, b) {
      var oa = order[a.data.when] != null ? order[a.data.when] : 9, ob = order[b.data.when] != null ? order[b.data.when] : 9;
      if (oa !== ob) return oa - ob;
      return String(a.data.name).localeCompare(String(b.data.name), 'ko');
    });
  }
  function normName(s) { return String(s || '').toLowerCase().replace(/[\s\-_()/·.,+]/g, ''); }
  function dupPairs(supps) {
    var out = [];
    for (var i = 0; i < supps.length; i++) for (var j = i + 1; j < supps.length; j++) {
      var a = normName(supps[i].data.name), b = normName(supps[j].data.name);
      if (!a || !b) continue;
      if (a === b || (Math.min(a.length, b.length) >= 2 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0))) out.push([supps[i].data.name, supps[j].data.name]);
    }
    return out;
  }

  function renderMeds() {
    var root = $('#panel-meds');
    clear(root);
    var today = todayISO();
    if (!isValidISO(state.diaryDate)) state.diaryDate = today;

    root.appendChild(el('div', null,
      el('h2', { class: 'section-title', text: '복용약 · 영양제 · 일일 생체지표 일지' }),
      el('p', { class: 'section-sub', text: '복용 중인 영양제·처방약과 매일의 혈압·맥박·체중·수면·컨디션을 기록해요. 약·영양제 목록과 최근 7일 일지는 진료 브리프에 자동으로 정리돼요.' })
    ));

    var grid = el('div', { class: 'meds-grid' });
    var colA = el('div', { class: 'meds-col' });
    var colB = el('div', { class: 'meds-col' });
    grid.appendChild(colA); grid.appendChild(colB);
    root.appendChild(grid);

    /* ---------- 영양제·복용약 ---------- */
    var supps = listSupps();
    var sName = el('input', { class: 'input', type: 'text', placeholder: '이름 (예: 비타민 D3)', attrs: { 'aria-label': '영양제·약 이름' } });
    var sDose = el('input', { class: 'input', type: 'text', placeholder: '용량 (예: 2000 IU)', attrs: { 'aria-label': '용량' } });
    var sWhen = el('select', { class: 'input', attrs: { 'aria-label': '복용 시점' } },
      el('option', { value: '기상', text: '기상' }), el('option', { value: '아침', text: '아침' }), el('option', { value: '점심', text: '점심' }),
      el('option', { value: '저녁', text: '저녁' }), el('option', { value: '취침', text: '취침' }), el('option', { value: '필요시', text: '필요시' }));
    sWhen.value = '아침';
    var sKind = el('select', { class: 'input', attrs: { 'aria-label': '종류' } },
      el('option', { value: '영양제', text: '영양제' }), el('option', { value: '처방약', text: '처방약' }), el('option', { value: '일반약', text: '일반약' }));
    var sNote = el('input', { class: 'input span-2', type: 'text', placeholder: '메모 (예: 식후, 처방 의원명)', attrs: { 'aria-label': '메모' } });
    var sAsk = el('input', { type: 'checkbox' });
    var sAskLabel = el('label', { class: 'small', style: 'display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer' }, sAsk, '의사·약사와 상담이 필요한 항목으로 표시');
    var suppForm = el('div', { class: 'supp-form' },
      el('div', { class: 'field' }, el('label', { text: '추가할 약·영양제' }), sName),
      el('div', { class: 'supp-row' },
        el('div', { class: 'field' }, el('label', { text: '용량' }), sDose),
        el('div', { class: 'field' }, el('label', { text: '복용 시점' }), sWhen)
      ),
      el('div', { class: 'supp-row' },
        el('div', { class: 'field' }, el('label', { text: '종류' }), sKind),
        el('div', { class: 'field' }, el('label', { text: '메모 (선택)' }), sNote)
      ),
      sAskLabel,
      el('button', { type: 'button', class: 'btn btn-primary', text: '약·영양제 추가', on: { click: function () {
        var nm = sName.value.trim();
        if (!nm) { toast('이름을 입력해 주세요.'); sName.focus(); return; }
        var id = 's' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
        store.set('supp.' + id, { name: nm.slice(0, 60), dose: sDose.value.trim().slice(0, 40), when: sWhen.value, kind: sKind.value, note: sNote.value.trim().slice(0, 120), ask: !!sAsk.checked, createdAt: Date.now() });
        toast('"' + nm + '" 추가했어요.');
        renderMeds();
      } } })
    );

    var suppCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' },
        el('div', null, el('h2', { class: 'card-title', text: '영양제 · 복용약' }), el('p', { class: 'card-sub', text: '현재 ' + supps.length + '개 복용 중 · 새 항목은 바로 아래 폼에서 추가해요.' }))
      ),
      suppForm
    );
    var dups = dupPairs(supps);
    if (dups.length) {
      suppCard.appendChild(el('div', { class: 'warn-banner', text: '같은 성분이 겹칠 수 있어요: ' + dups.map(function (p) { return p[0] + ' ↔ ' + p[1]; }).join(', ') + '. 의사·약사와 중복·상호작용을 꼭 확인하세요.' }));
    }
    if (supps.length) {
      var sl = el('div', { class: 'supp-list' });
      supps.forEach(function (s) {
        var d = s.data;
        var askBtn = el('button', { type: 'button', class: 'btn btn-sm ' + (d.ask ? 'btn-gold' : 'btn-ghost'), text: d.ask ? '상담 체크 ✓' : '상담 체크', attrs: { 'aria-pressed': d.ask ? 'true' : 'false' }, on: { click: function () {
          d.ask = !d.ask; store.set(s.key, d); renderMeds();
        } } });
        var delBtn = el('button', { type: 'button', class: 'btn btn-danger btn-sm', text: '삭제', on: { click: function () { store.del(s.key); toast('삭제했어요.'); renderMeds(); } } });
        sl.appendChild(el('div', { class: 'supp-item' },
          el('div', { class: 's-main' },
            el('h4', null, el('span', { text: d.name }), el('span', { class: 'badge ' + (d.kind === '영양제' ? 'b-soft' : 'b-target'), text: d.kind || '영양제' })),
            el('div', { class: 's-meta', text: (d.dose ? d.dose + ' · ' : '') + (d.when || '') }),
            d.note ? el('div', { class: 's-note', text: d.note }) : null
          ),
          el('div', { class: 's-actions' }, askBtn, delBtn)
        ));
      });
      suppCard.appendChild(sl);
    } else {
      suppCard.appendChild(el('div', { class: 'empty-hint', style: 'margin-top:12px', text: '복용 중인 영양제·약이 없어요. 이름과 용량을 넣어 두면 진료 브리프에 자동으로 정리돼요.' }));
    }
    suppCard.appendChild(el('p', { class: 'disclaimer', style: 'margin-top:10px', text: '영양제·약은 의료인의 지시 없이 시작·중단·용량 변경하지 마세요. 처방약과 영양제의 상호작용은 약사·의사에게 확인하세요.' }));
    colA.appendChild(suppCard);

    /* ---------- 일일 생체지표 일지 ---------- */
    var d = getDiary(state.diaryDate) || {};
    state.diaryCond = (d.cond != null) ? d.cond : null;
    state.diaryMood = (d.mood != null) ? d.mood : null;

    var dateInput = el('input', { class: 'input', type: 'date', attrs: { 'aria-label': '일지 날짜' }, value: state.diaryDate });
    dateInput.addEventListener('change', function () {
      if (isValidISO(dateInput.value)) { state.diaryDate = dateInput.value; renderMeds(); }
    });

    var fSys = numInput('수축기', d.sys, 'mmHg');
    var fDia = numInput('이완기', d.dia, 'mmHg');
    var fPulse = numInput('맥박', d.pulse, '회/분');
    var fWeight = numInput('체중', d.weight, 'kg', true);
    var fWaist = numInput('허리둘레', d.waist, 'cm', true);
    var fSleep = numInput('수면', d.sleep, '시간', true);
    var fSymptom = el('textarea', { class: 'input', placeholder: '증상 메모 (예: 아침 어지럼, 무릎 통증, 두통)', attrs: { 'aria-label': '증상 메모' } });
    fSymptom.value = d.symptom || '';
    var fMemo = el('textarea', { class: 'input', placeholder: '자유 메모 (예: 수지침 5분, 산책 40분)', attrs: { 'aria-label': '자유 메모' } });
    fMemo.value = d.memo || '';

    var bpBadge = el('span', { class: 'badge b-empty', text: '혈압 미입력' });
    function updateBpBadge() {
      var sv = parseFloat(fSys.el.value), dv = parseFloat(fDia.el.value);
      if (!isFinite(sv) && !isFinite(dv)) { bpBadge.className = 'badge b-empty'; bpBadge.textContent = '혈압 미입력'; return; }
      var scores = [];
      if (isFinite(sv)) { var s1 = bioStatus(BIO_BY_ID.bpsys, sv); scores.push(s1); }
      if (isFinite(dv)) { var s2 = bioStatus(BIO_BY_ID.bpdia, dv); scores.push(s2); }
      var worst = scores.indexOf('watch') >= 0 ? 'watch' : scores.every(function (x) { return x === 'optimal'; }) ? 'optimal' : 'good';
      bpBadge.className = 'badge ' + STATUS_META[worst].cls;
      bpBadge.textContent = '혈압 ' + (isFinite(sv) ? sv : '-') + '/' + (isFinite(dv) ? dv : '-') + ' · ' + STATUS_META[worst].label;
    }
    [fSys.el, fDia.el].forEach(function (inp) { inp.addEventListener('input', updateBpBadge); });

    /* 컨디션·기분 세그먼트 */
    var condLabels = ['매우 피곤', '피곤', '보통', '좋음', '최고'];
    var moodLabels = ['매우 낮음', '낮음', '보통', '좋음', '매우 좋음'];
    var condRow = el('div', { class: 'seg-row', attrs: { role: 'group', 'aria-label': '컨디션 점수' } });
    condLabels.forEach(function (lb, i) {
      var n = i + 1;
      var b = el('button', { type: 'button', class: 'seg-btn' + (state.diaryCond === n ? ' is-on' : ''), text: lb, attrs: { 'aria-pressed': state.diaryCond === n ? 'true' : 'false' } });
      b.addEventListener('click', function () {
        state.diaryCond = (state.diaryCond === n) ? null : n;
        $$('.seg-btn', condRow).forEach(function (x, ix) { var on = state.diaryCond === ix + 1; x.className = 'seg-btn' + (on ? ' is-on' : ''); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      });
      condRow.appendChild(b);
    });
    var moodRow = el('div', { class: 'seg-row', attrs: { role: 'group', 'aria-label': '기분 점수' } });
    moodLabels.forEach(function (lb, i) {
      var n = i + 1;
      var b = el('button', { type: 'button', class: 'seg-btn' + (state.diaryMood === n ? ' is-on' : ''), text: lb, attrs: { 'aria-pressed': state.diaryMood === n ? 'true' : 'false' } });
      b.addEventListener('click', function () {
        state.diaryMood = (state.diaryMood === n) ? null : n;
        $$('.seg-btn', moodRow).forEach(function (x, ix) { var on = state.diaryMood === ix + 1; x.className = 'seg-btn' + (on ? ' is-on' : ''); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      });
      moodRow.appendChild(b);
    });

    var diaryCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' },
        el('div', null, el('h2', { class: 'card-title', text: '일일 생체지표 일지' }), el('p', { class: 'card-sub', text: fmtMD(state.diaryDate) + ' (' + weekdayKR(state.diaryDate) + ') · 매일 같은 시간(아침 기상 직후)에 재면 가장 좋아요.' }))
      ),
      el('div', { class: 'diary-top-row', style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
        el('div', { class: 'field', style: 'flex:1 1 160px' }, el('label', { text: '날짜' }), dateInput),
        el('button', { type: 'button', class: 'btn btn-ghost btn-sm', style: 'align-self:flex-end', text: '오늘', on: { click: function () { state.diaryDate = today; renderMeds(); } } })
      ),
      el('div', { class: 'form-grid', style: 'margin-top:10px' },
        fSys.field, fDia.field, fPulse.field, fSleep.field, fWeight.field, fWaist.field,
        el('div', { class: 'span-2 bp-status' }, bpBadge, el('span', { class: 'tiny muted', text: '수축기 90~120 · 이완기 60~80이 참고 최적' }))
      ),
      el('div', { class: 'field', style: 'margin-top:10px' }, el('label', { text: '오늘의 컨디션 (1~5)' }), condRow),
      el('div', { class: 'field', style: 'margin-top:10px' }, el('label', { text: '오늘의 기분 (1~5)' }), moodRow),
      el('div', { class: 'field', style: 'margin-top:10px' }, el('label', { text: '증상 메모' }), fSymptom),
      el('div', { class: 'field', style: 'margin-top:10px' }, el('label', { text: '자유 메모' }), fMemo),
      el('button', { type: 'button', class: 'btn btn-primary btn-block', style: 'margin-top:12px', text: '일지 저장', on: { click: function () {
        var obj = {};
        function putNum(key, input) { var raw = input.value.trim(); if (raw !== '' && isFinite(Number(raw))) obj[key] = Number(raw); }
        putNum('sys', fSys.el); putNum('dia', fDia.el); putNum('pulse', fPulse.el); putNum('weight', fWeight.el); putNum('waist', fWaist.el); putNum('sleep', fSleep.el);
        if (state.diaryCond != null) obj.cond = state.diaryCond;
        if (state.diaryMood != null) obj.mood = state.diaryMood;
        if (fSymptom.value.trim()) obj.symptom = fSymptom.value.trim().slice(0, 400);
        if (fMemo.value.trim()) obj.memo = fMemo.value.trim().slice(0, 400);
        if (state.diaryCond == null && state.diaryMood == null && Object.keys(obj).length === 0) { toast('입력한 값이 없어요. 혈압·수면·컨디션 중 하나를 적어 주세요.'); return; }
        store.set('diary.' + state.diaryDate, obj);
        toast(fmtMD(state.diaryDate) + ' 일지를 저장했어요.');
        renderMeds();
      } } })
    );
    updateBpBadge();

    /* 최근 기록 목록 */
    var dates = listDiaryDates();
    if (dates.length) {
      diaryCard.appendChild(el('h3', { style: 'margin:16px 0 4px;font-size:15.5px', text: '최근 기록 (누르면 불러와요)' }));
      var recentList = el('div', { class: 'diary-recent' });
      dates.slice(0, 7).forEach(function (dd) {
        var v = getDiary(dd) || {};
        var parts = [];
        if (v.sys != null || v.dia != null) parts.push('혈압 ' + (v.sys != null ? v.sys : '-') + '/' + (v.dia != null ? v.dia : '-'));
        if (v.pulse != null) parts.push('맥박 ' + v.pulse);
        if (v.sleep != null) parts.push('수면 ' + v.sleep + 'h');
        if (v.weight != null) parts.push('체중 ' + v.weight + 'kg');
        if (v.cond != null) parts.push('컨디션 ' + v.cond + '/5');
        if (v.symptom) parts.push('증상: ' + v.symptom);
        if (!parts.length) parts.push(v.memo || '메모');
        recentList.appendChild(el('button', { type: 'button', class: 'diary-row' + (dd === state.diaryDate ? ' is-sel' : ''), on: { click: function () { state.diaryDate = dd; renderMeds(); window.scrollTo({ top: 0, behavior: 'smooth' }); } } },
          el('span', { class: 'dr-date', text: dd.slice(5).replace('-', '.') + ' (' + weekdayKR(dd) + ')' }),
          el('span', { class: 'dr-vals', text: parts.join(' · ') })
        ));
      });
      diaryCard.appendChild(recentList);

      /* 미니 차트: 혈압 · 수면 */
      var asc = dates.slice(0, 14).reverse();
      var bpPts = asc.map(function (dd) { var v = getDiary(dd) || {}; return { d: dd, sys: v.sys, dia: v.dia }; }).filter(function (p) { return p.sys != null || p.dia != null; });
      if (bpPts.length >= 2) diaryCard.appendChild(bpMiniChart(bpPts));
      var sleepPts = asc.map(function (dd) { var v = getDiary(dd) || {}; return { d: dd, sleep: v.sleep }; }).filter(function (p) { return p.sleep != null; });
      if (sleepPts.length >= 2) diaryCard.appendChild(sleepMiniChart(sleepPts));
    }
    colB.appendChild(diaryCard);

    root.appendChild(el('p', { class: 'disclaimer', style: 'padding:0 4px', text: '이 일지는 참고 기록이에요. 혈압이 180/120 이상이거나 가슴 통증·호흡곤란·갑작스러운 마비·언어 장애가 있으면 즉시 119에 연락하세요.' }));
  }

  function numInput(label, val, unit, stepAny) {
    var inp = el('input', { class: 'input mono', type: 'number', step: stepAny ? 'any' : '1', inputmode: 'decimal', placeholder: unit, attrs: { 'aria-label': label } });
    if (val != null) inp.value = String(val);
    return { el: inp, field: el('div', { class: 'field' }, el('label', { text: label + (unit ? ' (' + unit + ')' : '') }), inp) };
  }

  function bpMiniChart(pts) {
    var W = 520, H = 170, L = 36, R = 10, T = 12, B = 22;
    var pw = W - L - R, ph = H - T - B;
    var all = [];
    pts.forEach(function (p) { if (p.sys != null) all.push(p.sys); if (p.dia != null) all.push(p.dia); });
    var lo = Math.min.apply(null, all) - 12, hi = Math.max.apply(null, all) + 12;
    if (hi - lo < 30) { hi += 15; lo -= 15; }
    function x(i) { return pts.length === 1 ? L + pw / 2 : L + i * pw / (pts.length - 1); }
    function y(v) { return T + ph - (v - lo) / (hi - lo) * ph; }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 혈압 추이">';
    [lo, (lo + hi) / 2, hi].forEach(function (gv) {
      s += '<line class="chart-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(gv).toFixed(1) + '" y2="' + y(gv).toFixed(1) + '"/>';
      s += '<text class="chart-axis" x="' + (L - 6) + '" y="' + (y(gv) + 3.5).toFixed(1) + '" text-anchor="end">' + Math.round(gv) + '</text>';
    });
    var sysPts = pts.map(function (p, i) { return p.sys != null ? x(i).toFixed(1) + ',' + y(p.sys).toFixed(1) : null; }).filter(Boolean).join(' ');
    var diaPts = pts.map(function (p, i) { return p.dia != null ? x(i).toFixed(1) + ',' + y(p.dia).toFixed(1) : null; }).filter(Boolean).join(' ');
    if (sysPts) s += '<polyline class="chart-line" points="' + sysPts + '"/>';
    if (diaPts) s += '<polyline class="chart-line alt" points="' + diaPts + '"/>';
    pts.forEach(function (p, i) {
      if (p.sys != null) s += '<circle class="chart-dot" cx="' + x(i).toFixed(1) + '" cy="' + y(p.sys).toFixed(1) + '" r="3"/>';
      if (p.dia != null) s += '<circle class="chart-dot alt" cx="' + x(i).toFixed(1) + '" cy="' + y(p.dia).toFixed(1) + '" r="3"/>';
    });
    s += '<text class="chart-axis" x="' + L + '" y="' + (H - 6) + '" text-anchor="start">' + fmtMMDD(pts[0].d) + '</text>';
    s += '<text class="chart-axis" x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + fmtMMDD(pts[pts.length - 1].d) + '</text>';
    s += '</svg>';
    return el('div', { class: 'mini-chart' }, el('h4', { text: '최근 혈압 추이 · 초록=수축기, 금색=이완기 (mmHg)' }), svgEl(s));
  }

  function sleepMiniChart(pts) {
    var W = 520, H = 150, L = 30, R = 10, T = 12, B = 22;
    var pw = W - L - R, ph = H - T - B;
    var maxV = Math.max.apply(null, pts.map(function (p) { return p.sleep; }).concat([10]));
    function x(i) { return L + i * pw / pts.length; }
    function y(v) { return T + ph - (v / maxV) * ph; }
    var bw = Math.max(4, Math.min(28, pw / pts.length * 0.55));
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 수면시간">';
    [0, Math.round(maxV / 2), Math.round(maxV)].forEach(function (gv) {
      s += '<line class="chart-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(gv).toFixed(1) + '" y2="' + y(gv).toFixed(1) + '"/>';
      s += '<text class="chart-axis" x="' + (L - 5) + '" y="' + (y(gv) + 3.5).toFixed(1) + '" text-anchor="end">' + gv + 'h</text>';
    });
    pts.forEach(function (p, i) {
      var cx = x(i) + pw / pts.length / 2;
      var top = y(p.sleep);
      s += '<rect class="chart-bar" x="' + (cx - bw / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1, (T + ph - top)).toFixed(1) + '" rx="3"/>';
    });
    s += '<text class="chart-axis" x="' + L + '" y="' + (H - 6) + '" text-anchor="start">' + fmtMMDD(pts[0].d) + '</text>';
    s += '<text class="chart-axis" x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + fmtMMDD(pts[pts.length - 1].d) + '</text>';
    s += '</svg>';
    return el('div', { class: 'mini-chart' }, el('h4', { text: '최근 수면시간 (시간)' }), svgEl(s));
  }

  /* --------------------------------------------------------------------------
     20. 렌더: 주치의 진료 브리프
     -------------------------------------------------------------------------- */
  function buildBrief() {
    var today = todayISO();
    var info = ageInfo(state.profile);
    var prof = state.profile || {};
    var who = prof.nickname ? prof.nickname : '프로필 미설정';
    var meta = who + (info ? ' · 만 ' + info.age + '세 (' + info.by + '년생, ' + (info.isEvenBirth ? '짝수년생' : '홀수년생') + ')' : ' · 생년월일 미입력') + ' · ' + fmtDot(today) + ' 작성';
    var blocks = [];
    var plain = ['■ 진료 브리프 · 200세 주치의', meta, '※ 참고용 개인 기록 요약입니다. 진단·처방을 대신하지 않으며, 응급 시 119.'];
    function h(t) { blocks.push({ h: t }); plain.push('', '[' + t + ']'); }
    function p(t) { blocks.push({ p: t }); plain.push(t); }
    function ul(items) {
      if (!items.length) { p('없음'); return; }
      blocks.push({ ul: items });
      items.forEach(function (it) { plain.push('- ' + (typeof it === 'string' ? it : it.text)); });
    }
    function ol(items) {
      if (!items.length) { p('없음'); return; }
      blocks.push({ ol: items });
      items.forEach(function (it, i) { plain.push((i + 1) + '. ' + it); });
    }

    var watch = [], good = [], optimal = [];
    BIOMARKERS.forEach(function (b) {
      var e = latestBio(b.id);
      if (!e) return;
      var st = bioStatus(b, e.v);
      var line = b.ko + ': ' + fmtVal(b, e.v) + (b.unit ? ' ' + b.unit : '') + ' (' + e.d + ') — 일반 ' + rangeText(b.normal) + ', 참고 최적 ' + rangeText(b.optimal) + (e.n ? ' · 메모: ' + e.n : '');
      if (st === 'watch') watch.push({ text: line, cls: 'lvl-watch' });
      else if (st === 'good') good.push({ text: line });
      else if (st === 'optimal') optimal.push(b.ko + ' ' + fmtVal(b, e.v) + (b.unit ? ' ' + b.unit : ''));
    });

    h('1. 우선 확인이 필요한 지표 — 일반 정상 범위 밖 (관찰)');
    ul(watch);
    h('2. 정상 범위이지만 장수 참고 최적 범위 밖 (양호)');
    ul(good);
    h('3. 참고 최적 범위 유지 (' + optimal.length + '개)');
    if (optimal.length) p(optimal.join(', ')); else p('없음');

    var missing = CORE_MISSING_IDS.filter(function (id) { return !latestBio(id); }).map(function (id) { return BIO_BY_ID[id].ko; });
    h('4. 아직 기록이 없는 핵심 지표');
    if (missing.length) p(missing.slice(0, 14).join(', ') + (missing.length > 14 ? ' 외 ' + (missing.length - 14) + '개' : ''));
    else p('모두 기록되어 있어요.');

    var supps = listSupps();
    h('5. 복용 중인 영양제·약 (' + supps.length + '개)');
    ul(supps.map(function (s) {
      var d = s.data;
      return (d.name || '') + (d.dose ? ' ' + d.dose : '') + ' — ' + (d.when || '') + (d.kind ? ' / ' + d.kind : '') + (d.note ? ' · ' + d.note : '') + (d.ask ? ' [의사 상담 체크]' : '');
    }));

    h('6. 최근 7일 생체지표 일지');
    var rows = [];
    var d7 = getDiaryRange(7);
    d7.forEach(function (x) {
      var v = x.data;
      var parts = [];
      if (v.sys != null || v.dia != null) parts.push('혈압 ' + (v.sys != null ? v.sys : '-') + '/' + (v.dia != null ? v.dia : '-'));
      if (v.pulse != null) parts.push('맥박 ' + v.pulse);
      if (v.sleep != null) parts.push('수면 ' + v.sleep + '시간');
      if (v.weight != null) parts.push('체중 ' + v.weight + 'kg');
      if (v.waist != null) parts.push('허리 ' + v.waist + 'cm');
      if (v.cond != null) parts.push('컨디션 ' + v.cond + '/5');
      if (v.mood != null) parts.push('기분 ' + v.mood + '/5');
      if (v.symptom) parts.push('증상: ' + v.symptom);
      if (v.memo) parts.push('메모: ' + v.memo);
      if (parts.length) { rows.push(fmtMMDD(x.date) + ' (' + weekdayKR(x.date) + ') — ' + parts.join(', ')); }
    });
    for (var i = 6; i >= 0; i--) {
      var dd = addDays(today, -i);
      var note = store.getRaw('protocol.note.' + dd);
      if (note) rows.push(fmtMMDD(dd) + ' 프로토콜 메모 — ' + note);
    }
    ul(rows);

    h('7. 이번 연도 검진·예방 기록');
    var c = chkCtx();
    var doneList = [], pending = [];
    CHECKUPS.forEach(function (def) {
      var rec = store.get('checkup.' + def.id);
      if (rec && rec.done) doneList.push(def.name + ' ' + fmtDot(rec.done));
      if (c.ok && def.period === 'year') {
        var el2 = def.elig(c);
        if (el2.target && el2.due && !(rec && rec.done && rec.done.slice(0, 4) === String(c.year))) pending.push(def.name + ' (마감 ' + fmtDot(el2.due) + ')');
      }
    });
    listCustomCheckups().forEach(function (cu) { if (cu.data.done) doneList.push(cu.data.name + ' ' + fmtDot(cu.data.done)); });
    if (c.ok) {
      p('완료: ' + (doneList.length ? doneList.join(', ') : '없음'));
      p('이번 연도 대상 중 미완료: ' + (pending.length ? pending.join(', ') : '없음'));
    } else {
      p('완료: ' + (doneList.length ? doneList.join(', ') : '없음') + ' · 생년월일을 입력하면 올해 대상 항목을 계산해요.');
    }

    h('8. 의사에게 물어볼 질문');
    var qs = [];
    BIOMARKERS.forEach(function (b) {
      var e = latestBio(b.id);
      if (!e) return;
      var q = autoQuestion(b, e);
      if (q) qs.push(q);
    });
    if (missing.length) qs.push('아직 확인하지 않은 핵심 지표(' + missing.slice(0, 8).join(', ') + ')를 이번 검진에서 추가로 검사할 수 있을까요?');
    if (!qs.length && !d7.length) qs.push('건강 기록이 아직 없습니다. 이번 검진에서 ApoB·HbA1c·hs-CRP·비타민 D·갑상선(TSH)을 먼저 확인하고 싶습니다.');
    ol(qs.slice(0, 16));

    return { title: '주치의 진료 브리프', meta: meta, blocks: blocks, plain: plain.join('\n') };
  }

  function renderBrief() {
    var root = $('#panel-brief');
    clear(root);
    root.appendChild(el('div', null,
      el('h2', { class: 'section-title', text: '주치의 진료 브리프' }),
      el('p', { class: 'section-sub', text: '입력한 바이오마커·약·최근 7일 일지·검진 기록을 병원에서 바로 보여 주거나 복사해 붙여넣을 수 있는 상담 요약으로 자동 정리해요.' })
    ));

    var brief = buildBrief();

    var acts = el('div', { class: 'card brief-actions no-print' },
      el('button', { type: 'button', class: 'btn btn-primary', text: '진료 브리프 복사', on: { click: function () {
        var fresh = buildBrief();
        copyText(fresh.plain).then(function (ok) {
          toast(ok ? '진료 브리프를 복사했어요. 병원에서 붙여넣어 보여 주세요.' : '복사에 실패했어요. 화면의 내용을 길게 눌러 복사해 주세요.');
        });
      } } }),
      el('button', { type: 'button', class: 'btn btn-ghost', text: '인쇄 / PDF 저장', on: { click: function () { try { window.print(); } catch (e) {} } } }),
      el('span', { class: 'tiny muted', style: 'align-self:center', text: '기록을 바꾸면 이 브리프도 자동으로 새로 만들어져요.' })
    );
    root.appendChild(acts);

    var doc = el('article', { class: 'brief-doc' });
    doc.appendChild(el('h2', { text: brief.title }));
    doc.appendChild(el('p', { class: 'brief-meta', text: brief.meta }));

    var curSec = null;
    brief.blocks.forEach(function (bl) {
      if (bl.h) {
        curSec = el('div', { class: 'brief-sec' });
        curSec.appendChild(el('h3', { text: bl.h }));
        doc.appendChild(curSec);
        return;
      }
      if (!curSec) { curSec = el('div', { class: 'brief-sec' }); doc.appendChild(curSec); }
      if (bl.p) {
        curSec.appendChild(el('p', { text: bl.p }));
      } else if (bl.ul) {
        var ulEl = el('ul');
        bl.ul.forEach(function (it) {
          if (typeof it === 'string') ulEl.appendChild(el('li', { text: it }));
          else ulEl.appendChild(el('li', { class: it.cls || '', text: it.text }));
        });
        curSec.appendChild(ulEl);
      } else if (bl.ol) {
        var olEl = el('ol');
        bl.ol.forEach(function (it) { olEl.appendChild(el('li', { text: it })); });
        curSec.appendChild(olEl);
      }
    });
    doc.appendChild(el('p', { class: 'disclaimer', style: 'margin-top:12px', text: '※ 이 요약은 개인 기록을 정리한 참고 자료이며 의학적 진단·처방이 아닙니다. 응급 상황(가슴 통증, 호흡곤란, 갑작스러운 마비·언어 장애 등)에는 즉시 119에 연락하세요.' }));
    root.appendChild(doc);
  }

  /* --------------------------------------------------------------------------
     21. 렌더: 벤치마크 · 안전 고지 · 설정
     -------------------------------------------------------------------------- */
  function renderBench() {
    var root = $('#panel-bench');
    clear(root);

    root.appendChild(el('div', null,
      el('h2', { class: 'section-title', text: '글로벌 최상위 장수 플랫폼 벤치마크' }),
      el('p', { class: 'section-sub', text: '전 세계 최상위 장수·예방의학·개인 주치의 서비스의 실제 기능과 가격을 조사해(2026-12-27 확인) 이 기록실에 흡수한 기능을 정리했어요.' })
    ));

    var intro = el('section', { class: 'card' },
      el('p', { class: 'bench-intro', text: 'Function Health·InsideTracker·Superpower·Mito Health의 정기 혈액검사와 최적 범위 해석, Peter Attia Medicine 3.0의 운동 4기둥과 ApoB·VO₂ Max 중심 사고, Blueprint의 일일 프로토콜, Fountain Life·Human Longevity·Biograph의 생애주기 검진, WHOOP·Oura·CGM의 생체 리듬 추적, DunedinPACE·GlycanAge의 노화 속도 개념을 하나의 개인 기록실로 합쳤습니다. 가격·조건은 조사 시점 기준이며 바뀔 수 있어요.' })
    );
    root.appendChild(intro);

    var grid = el('div', { class: 'bench-grid' });
    BENCH.forEach(function (p) {
      var card = el('article', { class: 'bench-card' },
        el('div', { class: 'bench-top' },
          el('div', null, el('h3', { text: p.name }), el('div', { class: 'bench-region', text: p.region })),
          el('span', { class: 'badge b-soft', text: '벤치마크' })
        ),
        el('span', { class: 'bench-price', text: p.price })
      );
      var ulEl = el('ul');
      p.features.forEach(function (f) { ulEl.appendChild(el('li', { text: f })); });
      card.appendChild(ulEl);
      card.appendChild(el('div', { class: 'bench-absorbed' }, el('b', { text: '이 앱에 흡수: ' }), p.absorbed));
      var src = el('div', { class: 'bench-src' }, '출처: ');
      p.src.forEach(function (s, i) {
        if (i) src.appendChild(document.createTextNode(' · '));
        src.appendChild(el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.label }));
      });
      card.appendChild(src);
      grid.appendChild(card);
    });
    root.appendChild(grid);

    /* 안전 고지 */
    var safety = el('section', { class: 'card safety-card' },
      el('h3', { text: '정직한 의학적 안전 고지' }),
      el('ul', { class: 'safety-list' },
        el('li', null, el('b', { text: '‘200세 생존’은 의학적으로 보장된 목표가 아닙니다. ' }), '더 오래, 더 건강하게 살기 위한 상징적 장기 비전이에요. 현재 과학으로 개인의 수명을 200세로 늘릴 수 있다는 근거는 없습니다.'),
        el('li', null, el('b', { text: '이 앱은 진단·처방·치료 도구가 아닙니다. ' }), '예방·건강수명 관리를 돕는 비공개 개인 기록 도구이며, 의사·약사 등 전문 의료인의 판단과 처방을 대신하지 않아요.'),
        el('li', null, el('b', { text: '참고 범위는 검사실·연령·성별·임상 상황에 따라 다릅니다. ' }), '화면의 일반 정상 범위와 장수 참고 최적 범위는 공개된 건강정보를 바탕으로 정리한 참고값이에요. 실제 결과 해석과 치료 결정은 반드시 담당 의사와 상담하세요.'),
        el('li', null, el('b', { text: '약·영양제는 의료인의 지시 없이 시작·중단·변경하지 마세요. ' }), '처방약과 영양제의 중복·상호작용은 의사·약사에게 확인하세요.'),
        el('li', null, el('b', { text: '기록의 정확성은 입력한 내용에 달려 있어요. ' }), '이 앱은 검사 결과를 직접 측정하거나 검증하지 않으며, 입력한 수치와 메모를 그대로 정리해 보여 줍니다.')
      ),
      el('div', { class: 'safety-emg', text: '응급 상황(가슴 통증, 호흡곤란, 갑작스러운 마비·언어 장애, 180/120 이상의 혈압 등)에는 즉시 119에 연락하세요.' })
    );
    root.appendChild(safety);

    /* 프라이버시 */
    var privacy = el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('div', null, el('h2', { class: 'card-title', text: '프라이버시 · 초대 전용 안내' }))),
      el('ul', { class: 'safety-list' },
        el('li', null, '이 기록실은 초대 비밀번호를 아는 분만 열 수 있어요. 공개 목록·검색에 노출되지 않으며, 초대받은 분만 주소와 비밀번호를 공유받는 비공개 앱입니다.'),
        el('li', null, '모든 건강 기록은 이 기기 브라우저의 로컬 저장소(localStorage)에만 저장되고 어디로도 전송되지 않아요. 초대받은 사람마다 각자 기기에 따로 저장되어 서로의 기록이 섞이거나 보이지 않습니다.'),
        el('li', null, '앱을 잠그면 이 기기에서 기록 화면이 가려져요. 다만 기기를 쓰는 사람이 브라우저 저장소를 직접 열면 볼 수 있으니, 공용 기기에서는 사용 후 잠그고 브라우저 데이터를 삭제하세요.'),
        el('li', null, '다른 기기로 옮기거나 기록을 보관하려면 아래 ‘기록 백업(JSON 내보내기)’을 써서 파일을 안전한 곳에 보관하세요. 백업 파일에는 건강 기록이 들어 있으니 공유하지 마세요.')
      )
    );
    root.appendChild(privacy);

    /* 설정 · 백업 */
    var fileInput = el('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', attrs: { 'aria-label': '백업 파일 불러오기' } });
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var payload = JSON.parse(String(reader.result || ''));
          if (!payload || payload.app !== 'care-200-longevity' || !payload.data || typeof payload.data !== 'object') throw new Error('bad format');
          var n = 0;
          Object.keys(payload.data).forEach(function (k) {
            if (k === 'auth') return;
            if (!/^[a-z0-9._-]+$/i.test(k)) return;
            var raw = payload.data[k];
            if (typeof raw !== 'string') return;
            try { JSON.parse(raw); } catch (e) { return; }
            localStorage.setItem(KEY_PREFIX + k, raw);
            n++;
          });
          state.profile = store.get('profile') || null;
          renderHeader();
          renderAll();
          toast(n + '개 항목을 복원했어요.');
        } catch (e) {
          toast('백업 파일을 읽지 못했어요. 이 앱에서 내보낸 JSON 파일인지 확인해 주세요.');
        }
        fileInput.value = '';
      };
      reader.readAsText(f);
    });

    var clearBtn = el('button', { type: 'button', class: 'btn btn-danger btn-sm', text: '모든 기록 지우기' });
    clearBtn.addEventListener('click', function () {
      if (clearBtn.dataset.step !== '1') {
        clearBtn.dataset.step = '1';
        clearBtn.textContent = '정말 지우기 (되돌릴 수 없어요)';
        return;
      }
      store.keys().forEach(function (k) { if (k !== 'auth') localStorage.removeItem(KEY_PREFIX + k); });
      state.profile = null;
      state.protoDate = todayISO();
      state.diaryDate = todayISO();
      renderHeader();
      renderAll();
      toast('모든 건강 기록을 지웠어요.');
    });

    var settings = el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('div', null, el('h2', { class: 'card-title', text: '프로필 · 백업 · 설정' }), el('p', { class: 'card-sub', text: '닉네임·생년월일·성별은 언제든 바꿀 수 있어요. 성별은 여성 국가검진(골밀도·유방암·자궁경부암) 안내에만 쓰여요.' }))),
      el('div', { class: 'settings-row' },
        el('button', { type: 'button', class: 'btn btn-primary btn-sm', text: '프로필 편집', on: { click: openProfileSheet } }),
        el('button', { type: 'button', class: 'btn btn-gold btn-sm', text: '앱 설치 안내', on: { click: openInstallGuide } }),
        el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: '기록 백업 (JSON 내보내기)', on: { click: exportData } }),
        el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: '기록 복원 (JSON 불러오기)', on: { click: function () { fileInput.click(); } } }),
        fileInput
      ),
      el('div', { class: 'settings-row', style: 'margin-top:10px' },
        el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: '지금 잠그기', on: { click: lockNow } }),
        clearBtn
      ),
      el('p', { class: 'settings-note', style: 'margin-top:10px', text: '버전 ' + APP_VERSION + ' · 100% 로컬 저장 · 외부 전송 0건 · 화면의 참고 범위와 프로토콜은 공개 건강정보를 정리한 참고용 안내입니다.' })
    );
    root.appendChild(settings);
  }

  function exportData() {
    var data = {};
    var keys = store.keys();
    keys.forEach(function (k) {
      if (k === 'auth') return;
      var raw = localStorage.getItem(KEY_PREFIX + k);
      if (raw != null) data[k] = raw;
    });
    var payload = { app: 'care-200-longevity', version: 1, exportedAt: new Date().toISOString(), data: data };
    try {
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'longevity-backup-' + todayISO() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
      toast('백업 파일을 만들었어요 (' + Object.keys(data).length + '개 항목). 안전한 곳에 보관하세요.');
    } catch (e) {
      toast('백업 파일을 만들지 못했어요.');
    }
  }

  /* --------------------------------------------------------------------------
     22. 프로필 시트
     -------------------------------------------------------------------------- */
  function openProfileSheet() {
    var p = state.profile || {};
    openSheet('프로필', '이름과 생년월일은 만 나이와 국가검진 대상 계산에만 쓰여요.', function (body) {
      var nick = el('input', { class: 'input', type: 'text', maxlength: '20', placeholder: '예: 하늘 (비워도 돼요)', attrs: { 'aria-label': '닉네임' }, value: p.nickname || '' });
      var bd = el('input', { class: 'input', type: 'date', attrs: { 'aria-label': '생년월일' }, value: p.birthdate || '' });
      var sex = el('select', { class: 'input', attrs: { 'aria-label': '성별' } },
        el('option', { value: '', text: '선택 안 함' }), el('option', { value: 'F', text: '여성' }), el('option', { value: 'M', text: '남성' }));
      sex.value = p.sex || '';
      var preview = el('div', { class: 'profile-preview' });
      var err = el('p', { class: 'disclaimer', style: 'color:var(--st-watch-ink);font-weight:700', hidden: true });

      function updatePreview() {
        var tmp = { nickname: nick.value.trim(), birthdate: bd.value, sex: sex.value };
        var info = ageInfo(tmp);
        if (!bd.value) { preview.textContent = '생년월일을 넣으면 만 나이·짝수/홀수년생·올해 검진 대상을 자동으로 계산해 드려요.'; return; }
        if (!info) { preview.textContent = '생년월일을 정확히 선택해 주세요.'; return; }
        preview.textContent = '만 ' + info.age + '세 · ' + info.by + '년생(' + (info.isEvenBirth ? '짝수' : '홀수') + '년생) · ' + (info.isTargetYear ? info.year + '년은 검진 대상 해예요' : info.year + '년은 대상 해가 아니고 다음은 ' + (info.year + 1) + '년이에요') + ' · 200세까지 ' + (200 - info.age) + '년 남았어요.';
      }
      [nick, bd, sex].forEach(function (inp) { inp.addEventListener('input', updatePreview); inp.addEventListener('change', updatePreview); });

      body.appendChild(el('div', { class: 'form-grid' },
        el('div', { class: 'field span-2' }, el('label', { text: '닉네임 (선택)' }), nick),
        el('div', { class: 'field' }, el('label', { text: '생년월일' }), bd),
        el('div', { class: 'field' }, el('label', { text: '성별 (선택 · 국가검진 안내용)' }), sex),
        el('div', { class: 'span-2' }, preview),
        err,
        el('button', { type: 'button', class: 'btn btn-primary span-2', text: '프로필 저장', on: { click: function () {
          var bval = bd.value;
          if (bval && !isValidISO(bval)) { err.textContent = '생년월일을 정확히 선택해 주세요.'; err.hidden = false; return; }
          if (bval && bval > todayISO()) { err.textContent = '생년월일은 오늘 이전이어야 해요.'; err.hidden = false; return; }
          if (bval && Number(bval.slice(0, 4)) < 1900) { err.textContent = '생년월일을 다시 확인해 주세요.'; err.hidden = false; return; }
          var next = { nickname: nick.value.trim().slice(0, 20), birthdate: bval || '', sex: sex.value || '' };
          if (!next.nickname && !next.birthdate && !next.sex) { store.del('profile'); state.profile = null; }
          else { store.set('profile', next); state.profile = next; }
          closeSheet();
          renderHeader();
          renderAll();
          toast('프로필을 저장했어요.');
        } } })
      ));
      updatePreview();
    });
  }

  /* --------------------------------------------------------------------------
     23. PWA 설치 · 인앱 브라우저 안내
     -------------------------------------------------------------------------- */
  function isStandalone() {
    try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { return false; }
  }
  function detectInApp() {
    var ua = navigator.userAgent || '';
    return /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|KAKAOSTORY|everytime|wv\)/i.test(ua);
  }
  function detectOS() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }
  function openInstallGuide() {
    var inApp = detectInApp();
    var os = detectOS();
    openSheet('앱 설치 (홈 화면에 추가)', '한 번 설치하면 앱처럼 전체 화면으로 열리고, 인터넷이 약해도 열려요.', function (body) {
      if (state.installed || isStandalone()) {
        body.appendChild(el('div', { class: 'question-box' }, el('p', { text: '이미 앱으로 설치되어 열려 있어요. 홈 화면의 ‘200세 주치의’ 아이콘으로 바로 들어올 수 있어요.' })));
      }
      if (inApp) {
        body.appendChild(el('div', { class: 'warn-banner', style: 'margin-top:0', text: '지금은 카카오톡·네이버·인스타그램 같은 인앱 브라우저예요. 오른쪽 위 ⋮(또는 …) 메뉴 → ‘다른 브라우저로 열기(Chrome·Safari)’를 누른 뒤 그 브라우저에서 다시 설치해 주세요.' }));
      }
      if (state.deferredPrompt && !inApp) {
        body.appendChild(el('button', { type: 'button', class: 'btn btn-gold btn-block', text: '지금 앱으로 설치하기', on: { click: function () { doInstallPrompt(); } } }));
      }
      var steps = [
        { os: 'android', title: 'Android · Chrome', html: '주소창 오른쪽 <b>⋮</b> 메뉴 → <b>앱 설치</b> 또는 <b>홈 화면에 추가</b> → <b>설치</b>를 누르세요.' },
        { os: 'ios', title: 'iPhone · Safari', html: '하단 가운데 <b>공유</b> 버튼(□↑) → <b>홈 화면에 추가</b> → 오른쪽 위 <b>추가</b>를 누르세요. (Safari에서 열어야 해요)' },
        { os: 'desktop', title: 'PC · Chrome / Edge', html: '주소창 오른쪽의 <b>설치</b> 아이콘(모니터↓)을 누르거나, 브라우저 메뉴 → <b>앱 설치</b>를 선택하세요.' }
      ];
      var olEl = el('ul', { class: 'install-steps' });
      steps.forEach(function (st) {
        var li = el('li', { class: st.os === os ? 'is-yours' : '' });
        li.appendChild(el('span', { class: 'install-os', text: st.title + (st.os === os ? ' · 이 기기' : '') }));
        li.appendChild(el('div', { html: st.html })); // 정적 안내 문구
        olEl.appendChild(li);
      });
      body.appendChild(olEl);
      body.appendChild(el('p', { class: 'disclaimer', text: '설치해도 기록은 이 기기의 저장소에만 남아요. 새 기기로 옮길 때는 벤치마크 탭 아래 ‘기록 백업(JSON 내보내기)’ → ‘기록 복원’을 이용하세요.' }));
    });
  }
  function doInstallPrompt() {
    var dp = state.deferredPrompt;
    if (!dp) { openInstallGuide(); return; }
    state.deferredPrompt = null;
    try {
      dp.prompt();
      dp.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted') { state.installed = true; renderHeader(); toast('앱을 설치했어요. 홈 화면에서 열어 보세요.'); }
        else toast('설치를 취소했어요. 나중에 상단 ‘설치’ 버튼으로 다시 할 수 있어요.');
      }, function () { openInstallGuide(); });
    } catch (e) { openInstallGuide(); }
  }
  function handleInstallClick() {
    if (isStandalone() || state.installed) { toast('이미 앱으로 설치되어 열려 있어요.'); return; }
    if (state.deferredPrompt) { doInstallPrompt(); return; }
    openInstallGuide();
  }
  function initInstall() {
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); state.deferredPrompt = e; });
    window.addEventListener('appinstalled', function () { state.installed = true; state.deferredPrompt = null; renderHeader(); toast('앱을 설치했어요.'); });
    if (isStandalone()) state.installed = true;
  }
  function initSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
  function checkInApp() {
    if (detectInApp()) { var n = $('#lockInApp'); if (n) n.hidden = false; }
  }

  /* --------------------------------------------------------------------------
     24. 탭 전환 · 전체 렌더
     -------------------------------------------------------------------------- */
  var TAB_RENDERERS = {
    home: renderHome,
    bio: renderBio,
    protocol: renderProtocol,
    checkup: renderCheckup,
    meds: renderMeds,
    brief: renderBrief,
    bench: renderBench
  };
  function renderTabIf(tab) {
    if (state.tab === tab && state.unlocked || state.tab === tab) {
      var fn = TAB_RENDERERS[tab];
      if (fn && state.unlocked) fn();
    }
  }
  function renderAll() {
    if (!state.unlocked) return;
    var fn = TAB_RENDERERS[state.tab] || renderHome;
    fn();
  }
  function switchTab(tab, skipScroll) {
    if (!TAB_RENDERERS[tab]) tab = 'home';
    state.tab = tab;
    $$('.tab-btn').forEach(function (b) {
      var on = b.dataset.tab === tab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && b.scrollIntoView && !skipScroll) { try { b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    });
    Object.keys(TAB_RENDERERS).forEach(function (k) {
      var panel = $('#panel-' + k);
      if (panel) panel.hidden = (k !== tab);
    });
    if (state.unlocked) TAB_RENDERERS[tab]();
    if (!skipScroll) window.scrollTo(0, 0);
  }

  /* --------------------------------------------------------------------------
     25. 초기화
     -------------------------------------------------------------------------- */
  function initLock() {
    var form = $('#lockForm');
    form.addEventListener('submit', function (e) { e.preventDefault(); tryUnlock(); });
    $('#pwToggle').addEventListener('click', function () {
      var pw = $('#lockPw');
      var show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      $('#pwToggle').textContent = show ? '숨기기' : '보기';
      $('#pwToggle').setAttribute('aria-label', show ? '비밀번호 숨기기' : '비밀번호 보기');
    });
    $('#lockPw').addEventListener('input', function () { var e = $('#lockErr'); if (e) e.hidden = true; });
  }

  function init() {
    initLock();
    initInstall();
    initSW();
    checkInApp();

    $('#brandHome').addEventListener('click', function () { if (state.unlocked) switchTab('home'); });
    $('#profileBtn').addEventListener('click', function () { if (state.unlocked) openProfileSheet(); });
    $('#lockNowBtn').addEventListener('click', lockNow);
    $('#installBtn').addEventListener('click', handleInstallClick);
    $$('.tab-btn').forEach(function (b) { b.addEventListener('click', function () { switchTab(b.dataset.tab); }); });

    if (isUnlocked()) {
      unlockUI();
    } else {
      showLock();
      setTimeout(function () { var pw = $('#lockPw'); if (pw) pw.focus(); }, 120);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
