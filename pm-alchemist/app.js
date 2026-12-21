/* ⚗️ PM 연금술사 (PM Alchemist) v1.0 — app.js
 * 정적 클라이언트 계산 · localStorage 저장 · 외부 요청 0건
 */
(function () {
  'use strict';

  var D = window.PA_DATA;
  var PYEONG = D.PYEONG;

  /* ======================= Helpers ======================= */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clamp(v, a, b) { v = +v; if (!isFinite(v)) v = 0; return Math.max(a, Math.min(b, v)); }
  function zeros(n) { var a = new Array(n); for (var i = 0; i < n; i++) a[i] = 0; return a; }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) { var ks = p.split('.'), cur = o; for (var i = 0; i < ks.length - 1; i++) { if (cur[ks[i]] == null) cur[ks[i]] = {}; cur = cur[ks[i]]; } cur[ks[ks.length - 1]] = v; }
  function mergeDeep(base, src) {
    if (src == null || typeof src !== 'object' || Array.isArray(src)) return base;
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(src).forEach(function (k) {
      var bv = out[k], sv = src[k];
      if (sv && typeof sv === 'object' && !Array.isArray(sv) && bv && typeof bv === 'object' && !Array.isArray(bv)) out[k] = mergeDeep(bv, sv);
      else if (sv !== undefined) out[k] = sv;
    });
    return out;
  }
  function n(v) { v = +v; return isFinite(v) ? v : 0; }

  /* 만원 → 보기 좋은 금액 */
  function fmtEok(v) {
    if (v == null || !isFinite(v)) return '-';
    var sign = v < 0 ? '-' : ''; var a = Math.abs(v);
    if (a >= 10000) {
      var eok = a / 10000;
      var s = eok >= 100 ? Math.round(eok).toLocaleString('ko-KR') : (Math.round(eok * 10) / 10).toLocaleString('ko-KR');
      return sign + s + '억';
    }
    return sign + Math.round(a).toLocaleString('ko-KR') + '만';
  }
  function fmtMan(v) { if (v == null || !isFinite(v)) return '-'; return Math.round(v).toLocaleString('ko-KR'); }
  function fmtWon(v) { // 만원 → "X,XXX만원"
    if (v == null || !isFinite(v)) return '-';
    return (Math.round(v)).toLocaleString('ko-KR') + '만원';
  }
  function fmtPct(v, d) { if (v == null || !isFinite(v)) return '산출 불가'; var p = Math.pow(10, d == null ? 1 : d); return (Math.round(v * p) / p).toLocaleString('ko-KR') + '%'; }
  function fmtNum(v, d) { if (v == null || !isFinite(v)) return '-'; var p = Math.pow(10, d || 0); return (Math.round(v * p) / p).toLocaleString('ko-KR'); }
  function rateClass(v) { if (v == null) return 'bad'; if (v >= 30) return 'good'; if (v >= 10) return 'warnv'; return 'bad'; }
  function heatClass(v) { if (v == null) return 'h5'; if (v >= 30) return 'h1'; if (v >= 15) return 'h2'; if (v >= 5) return 'h3'; if (v >= 0) return 'h4'; return 'h5'; }

  /* 월 단위 IRR → 연환산(%) */
  function irrPct(cfs) {
    var hasPos = false, hasNeg = false;
    for (var i = 0; i < cfs.length; i++) { if (cfs[i] > 1e-9) hasPos = true; if (cfs[i] < -1e-9) hasNeg = true; }
    if (!hasPos || !hasNeg) return null;
    function npv(r) { var s = 0; for (var i = 0; i < cfs.length; i++) s += cfs[i] / Math.pow(1 + r, i); return s; }
    var lo = -0.95, hi = 4;
    var vlo = npv(lo), vhi = npv(hi);
    var found = false;
    if (isFinite(vlo) && isFinite(vhi) && vlo * vhi <= 0) found = true;
    if (!found) {
      var prevR = lo, prevV = vlo;
      for (var k = 1; k <= 700; k++) {
        var rr = lo + (hi - lo) * k / 700;
        var vv = npv(rr);
        if (prevV === 0 || prevV * vv < 0) { lo = prevR; hi = rr; found = true; break; }
        prevR = rr; prevV = vv;
      }
    }
    if (!found) return null;
    for (var j = 0; j < 80; j++) {
      var mid = (lo + hi) / 2; var vm = npv(mid);
      if (npv(lo) * vm <= 0) hi = mid; else lo = mid;
    }
    var m = (lo + hi) / 2;
    var ann = Math.pow(1 + m, 12) - 1;
    if (!isFinite(ann)) return null;
    return ann * 100;
  }

  /* ======================= 3D Inline SVG Icons ======================= */
  var GRAD = {
    flask: 'pg-violet', pin: 'pg-coral', ruler: 'pg-sky', scale: 'pg-royal', waves: 'pg-sky', target: 'pg-gold',
    contrast: 'pg-emerald', chart: 'pg-royal', gauge: 'pg-gold', stress: 'pg-coral', layers: 'pg-violet',
    file: 'pg-royal', doc: 'pg-emerald', store: 'pg-teal', share: 'pg-gold', download: 'pg-emerald', upload: 'pg-sky',
    save: 'pg-royal', trash: 'pg-coral', plus: 'pg-emerald', print: 'pg-violet', copy: 'pg-sky', check: 'pg-emerald',
    warn: 'pg-gold', sparkle: 'pg-gold', bank: 'pg-royal', calendar: 'pg-sky', coin: 'pg-gold', lock: 'pg-slate',
    refresh: 'pg-emerald', users: 'pg-violet', building: 'pg-royal', key: 'pg-gold', clock: 'pg-sky', info: 'pg-sky',
    list: 'pg-royal', target30: 'pg-gold'
  };
  var GLYPH = {
    flask: '<path d="M19 9h10M21 9v10L12 36a3 3 0 0 0 2.6 4.5h18.8A3 3 0 0 0 36 36L27 19V9"/><path d="M16 32h16"/><circle cx="21" cy="37.4" r="1.5" fill="#fff" stroke="none"/><circle cx="27" cy="34.6" r="1.3" fill="#fff" stroke="none"/>',
    pin: '<path d="M24 7a12 12 0 0 0-12 12c0 9 12 21 12 21s12-12 12-21A12 12 0 0 0 24 7z"/><circle cx="24" cy="19" r="4.2"/>',
    ruler: '<path d="M9 31 30 10l9 9L18 40z"/><path d="M15 25l3 3M19 21l3 3M23 17l3 3M27 13l3 3"/>',
    scale: '<path d="M24 9v30M13 39h22M9 17h30M9 17l-5 11h10zM39 17l-5 11h10z"/><circle cx="24" cy="9" r="2.5"/>',
    waves: '<path d="M7 18c4-4 8 4 12 0s8 4 12 0 6 1 10 0M7 27c4-4 8 4 12 0s8 4 12 0 6 1 10 0M7 36c4-4 8 4 12 0s8 4 12 0 6 1 10 0"/>',
    target: '<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="8.5"/><circle cx="24" cy="24" r="2.6" fill="#fff"/><path d="M24 24 37 11M32 11h5v5"/>',
    contrast: '<path d="M8 39h32M13 39V25M22 39V11M31 39V20M40 39V29"/>',
    chart: '<path d="M9 40V8M9 40h31M14 32l8-9 6 5 12-14"/><circle cx="22" cy="23" r="1.8" fill="#fff"/><circle cx="40" cy="14" r="1.8" fill="#fff"/>',
    gauge: '<path d="M8 33a16 16 0 1 1 32 0"/><path d="M24 33l9-11"/><circle cx="24" cy="33" r="2.8" fill="#fff"/><path d="M9 40h30"/>',
    stress: '<path d="M24 8 42 39H6z"/><path d="M24 20v10"/><circle cx="24" cy="35" r="1.6" fill="#fff"/>',
    layers: '<path d="M24 8 41 17 24 26 7 17zM7 25l17 9 17-9M7 33l17 9 17-9"/>',
    file: '<path d="M13 7h14l9 9v26H13zM27 7v9h9M18 23h12M18 30h12M18 37h8"/>',
    doc: '<path d="M12 8h16l8 8v24H12zM28 8v8h8"/><path d="M17 25l4 4 8-8"/>',
    store: '<path d="M8 17 24 9l16 8v17l-16 8-16-8zM8 17l16 8 16-8M24 25v17"/>',
    share: '<path d="M24 29V9M16 16l8-7 8 7M10 26v13h28V26"/>',
    download: '<path d="M24 8v22M15 22l9 9 9-9M10 39h28"/>',
    upload: '<path d="M24 30V8M15 16l9-9 9 9M10 39h28"/>',
    save: '<path d="M10 8h22l6 6v26H10zM16 8v10h13V8M16 28h16v12H16z"/>',
    trash: '<path d="M10 14h28M18 14V9h12v5M14 14l2 26h16l2-26M20 20v14M28 20v14"/>',
    plus: '<path d="M24 10v28M10 24h28"/>',
    print: '<path d="M13 18V8h22v10M8 18h32v17h-8M16 35h16v6H16zM16 29h16"/>',
    copy: '<rect x="16" y="15" width="24" height="24" rx="3"/><path d="M12 32H8V8h24v4"/>',
    check: '<path d="M8 25l10 10L40 12"/>',
    warn: '<circle cx="24" cy="24" r="16"/><path d="M24 14v13"/><circle cx="24" cy="33" r="1.7" fill="#fff"/>',
    sparkle: '<path d="M24 6l5 13 13 5-13 5-5 13-5-13-13-5 13-5z"/>',
    bank: '<path d="M6 20 24 8l18 12M10 20v18M18 20v18M30 20v18M38 20v18M6 40h36"/>',
    calendar: '<rect x="9" y="10" width="30" height="29" rx="4"/><path d="M9 19h30M17 7v6M31 7v6"/><circle cx="17" cy="26" r="1.5" fill="#fff"/><circle cx="24" cy="26" r="1.5" fill="#fff"/><circle cx="31" cy="26" r="1.5" fill="#fff"/><circle cx="17" cy="33" r="1.5" fill="#fff"/><circle cx="24" cy="33" r="1.5" fill="#fff"/>',
    coin: '<circle cx="24" cy="24" r="16"/><path d="M17 13l7 11 7-11M24 24v12M16 27h16M16 32h16"/>',
    lock: '<rect x="11" y="21" width="26" height="19" rx="4"/><path d="M17 21v-6a7 7 0 0 1 14 0v6"/><circle cx="24" cy="30" r="2.2" fill="#fff"/>',
    refresh: '<path d="M39 24a15 15 0 1 1-4.4-10.6M39 8v8h-8"/>',
    users: '<circle cx="18" cy="17" r="6"/><path d="M6 40c1-9 6-13 12-13s11 4 12 13"/><circle cx="34" cy="19" r="5"/><path d="M32 29c6-1 10 3 11 10"/>',
    building: '<path d="M11 40V12h15v28M26 23h12v17M8 40h33M17 18h3M17 24h3M17 30h3M17 36h3M31 28h3M31 34h3"/>',
    key: '<circle cx="16" cy="24" r="7"/><path d="M23 24h18M35 24v6M41 24v5"/>',
    clock: '<circle cx="24" cy="24" r="16"/><path d="M24 14v11l7 4"/>',
    info: '<circle cx="24" cy="24" r="16"/><path d="M24 22v11"/><circle cx="24" cy="15" r="1.7" fill="#fff"/>',
    list: '<path d="M8 13h4M16 13h24M8 24h4M16 24h24M8 35h4M16 35h24"/>'
  };
  function ic(name, cls) {
    var g = GRAD[name] || 'pg-royal', glyph = GLYPH[name] || GLYPH.sparkle;
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
      '<rect x="3" y="3" width="42" height="42" rx="13" fill="url(#' + g + ')"/>' +
      '<rect x="4" y="4" width="40" height="20" rx="10" fill="url(#pg-gloss)" opacity=".5"/>' +
      '<g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" filter="url(#pg-soft)">' + glyph + '</g>' +
      '<rect x="3.5" y="3.5" width="41" height="41" rx="12.5" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/>' +
      '</svg>';
  }

  var HERO_SVG = '' +
    '<svg viewBox="0 0 360 330" role="img" aria-label="연금술 플라스크와 상승하는 빌딩·금화 일러스트">' +
    '<ellipse cx="180" cy="306" rx="122" ry="16" fill="#1a138a" opacity=".13"/>' +
    '<circle cx="180" cy="150" r="138" fill="url(#pg-gloss)" opacity=".55"/>' +
    // rising building bars
    '<g>' +
    '<rect x="44" y="176" width="30" height="112" rx="7" fill="url(#pg-royal)" opacity=".9"/>' +
    '<rect x="80" y="138" width="30" height="150" rx="7" fill="url(#pg-violet)" opacity=".92"/>' +
    '<rect x="252" y="156" width="30" height="132" rx="7" fill="url(#pg-emerald)" opacity=".92"/>' +
    '<rect x="288" y="190" width="28" height="98" rx="7" fill="url(#pg-sky)" opacity=".9"/>' +
    '<path d="M46 182h26M82 145h26M254 163h26M290 197h24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
    '<path d="M120 268 158 214l30 18 34-46 30 24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>' +
    '<path d="M244 190l8 1 1 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>' +
    '</g>' +
    // flask
    '<path d="M150 40h60v26h-10v50l54 98a28 28 0 0 1-24.5 41h-99A28 28 0 0 1 106 214l54-98V66h-10z" fill="url(#pg-flask)" stroke="#120b5c" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M119 196h122l15 27a24 24 0 0 1-21 36h-110a24 24 0 0 1-21-36z" fill="url(#pg-liquid)"/>' +
    '<path d="M119 196h122l4.5 8h-131z" fill="#fff3bf" opacity=".75"/>' +
    '<ellipse cx="164" cy="228" rx="20" ry="8" fill="#fff" opacity=".28"/>' +
    '<path d="M149 74v40l-38 70" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".4"/>' +
    '<rect x="146" y="34" width="68" height="14" rx="7" fill="url(#pg-coin)" stroke="#8a4d00" stroke-width="2"/>' +
    '<circle cx="158" cy="248" r="9" fill="url(#pg-bubble)"/>' +
    '<circle cx="204" cy="240" r="5.5" fill="url(#pg-bubble)"/>' +
    '<circle cx="184" cy="262" r="7" fill="url(#pg-bubble)"/>' +
    '<circle cx="211" cy="258" r="4" fill="url(#pg-bubble)"/>' +
    // gold coins floating
    '<g>' +
    '<ellipse cx="94" cy="96" rx="22" ry="22" fill="url(#pg-coin)" stroke="#8a4d00" stroke-width="2.5"/><text x="94" y="104" text-anchor="middle" font-size="22" font-weight="900" fill="#7a4200" font-family="sans-serif">₩</text>' +
    '<ellipse cx="282" cy="112" rx="19" ry="19" fill="url(#pg-coin)" stroke="#8a4d00" stroke-width="2.5"/><text x="282" y="119" text-anchor="middle" font-size="19" font-weight="900" fill="#7a4200" font-family="sans-serif">₩</text>' +
    '<ellipse cx="300" cy="72" rx="14" ry="14" fill="url(#pg-coin)" stroke="#8a4d00" stroke-width="2"/><text x="300" y="78" text-anchor="middle" font-size="14" font-weight="900" fill="#7a4200" font-family="sans-serif">₩</text>' +
    '<ellipse cx="70" cy="60" rx="13" ry="13" fill="url(#pg-coin)" stroke="#8a4d00" stroke-width="2"/><text x="70" y="65" text-anchor="middle" font-size="13" font-weight="900" fill="#7a4200" font-family="sans-serif">₩</text>' +
    '</g>' +
    '<circle cx="128" cy="34" r="5" fill="url(#pg-bubble)"/><circle cx="238" cy="30" r="6.5" fill="url(#pg-bubble)"/><circle cx="264" cy="44" r="3.5" fill="url(#pg-bubble)"/>' +
    '</svg>';

  /* ======================= State ======================= */
  function baseScenario() {
    var s = clone(D.PRESETS[0].scenario);
    s.cost.curve = 'scurve';
    s.reg.saleRate = s.revenue.saleRate;
    s.im.checklist = {};
    return s;
  }
  function normalizeScenario(s) {
    var out = mergeDeep(baseScenario(), s || {});
    var saleRate = n(out.revenue.saleRate);
    if (out.reg.saleRate == null || !isFinite(+out.reg.saleRate)) out.reg.saleRate = saleRate;
    out.reg.year = +out.reg.year || 2027;
    out.reg.saleRate = n(out.reg.saleRate);
    if (!out.cost.curve) out.cost.curve = 'scurve';
    out.pm.landlordOn = (out.pm.landlordOn === true || out.pm.landlordOn === 'true');
    if (!out.im.checklist || typeof out.im.checklist !== 'object') out.im.checklist = {};
    return out;
  }

  var TABS = [
    { id: 'dashboard', label: '대시보드', icon: 'flask' },
    { id: 'studio', label: '토지·규모·일정', icon: 'pin' },
    { id: 'reg', label: '2026 PF 규제', icon: 'scale' },
    { id: 'cashflow', label: '현금흐름', icon: 'waves' },
    { id: 'reverse', label: '30% 역산기', icon: 'target' },
    { id: 'compare', label: '분양 vs 임대·매각', icon: 'contrast' },
    { id: 'stress', label: '스트레스', icon: 'stress' },
    { id: 'waterfall', label: 'PM 수수료·워터폴', icon: 'layers' },
    { id: 'im', label: '대주 심사·IM', icon: 'doc' },
    { id: 'about', label: '비교·한계·저장소', icon: 'store' }
  ];

  var state = { scenario: baseScenario(), ui: { fs: 0, tab: 'dashboard' }, saved: [] };
  var cache = { model: null, judge: null, stress: null, reverse: null };
  var reverseApply = {};
  var renderTimer = null;

  function loadState() {
    try {
      var raw = localStorage.getItem(D.STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.scenario) {
          state.scenario = normalizeScenario(parsed.scenario);
          state.ui = Object.assign({ fs: 0, tab: 'dashboard' }, parsed.ui || {});
        }
      }
      var rs = localStorage.getItem(D.SAVED_KEY);
      if (rs) { var arr = JSON.parse(rs); if (Array.isArray(arr)) state.saved = arr.slice(0, D.MAX_SAVED); }
    } catch (e) { /* ignore corrupt storage */ }
  }
  function saveState() {
    try { localStorage.setItem(D.STORAGE_KEY, JSON.stringify({ scenario: state.scenario, ui: state.ui })); } catch (e) {}
  }
  function saveSaved() {
    try { localStorage.setItem(D.SAVED_KEY, JSON.stringify(state.saved.slice(0, D.MAX_SAVED))); } catch (e) {}
  }

  /* ======================= Engine: derive ======================= */
  function derive(sc) {
    var area = Math.max(0, n(sc.land.area));
    var pyeong = area / PYEONG;
    var far = Math.max(0, n(sc.far));
    var bcr = Math.max(0, n(sc.bcr));
    var gfaAuto = area * far / 100;
    var gfa = n(sc.gfaOverride) > 0 ? n(sc.gfaOverride) : gfaAuto;
    var gfaPyeong = gfa / PYEONG;
    var bldgArea = area * bcr / 100;

    var mode = sc.land.mode === 'auction' ? 'auction' : 'sale';
    var landPrice, acqBase, broker = 0, eviction = 0, arrears = 0;
    if (mode === 'auction') {
      landPrice = Math.max(0, n(sc.land.bidPrice));
      acqBase = landPrice;
      eviction = Math.max(0, n(sc.land.eviction));
      arrears = Math.max(0, n(sc.land.arrears));
    } else {
      landPrice = Math.max(0, n(sc.land.price));
      acqBase = landPrice;
      broker = landPrice * Math.max(0, n(sc.land.brokerFeePct)) / 100;
    }
    var acqTax = acqBase * Math.max(0, n(sc.land.taxPct)) / 100;
    var landTotal = landPrice + acqTax + broker + eviction + arrears;

    var constrPerPyeong = Math.max(0, n(sc.cost.constrPerPyeong));
    var constr = gfaPyeong * constrPerPyeong;
    var design = constr * Math.max(0, n(sc.cost.designPct)) / 100;
    var contingency = (landTotal + constr) * Math.max(0, n(sc.cost.contingencyPct)) / 100;
    var other = Math.max(0, n(sc.cost.other));

    var salePotential = gfaPyeong * Math.max(0, n(sc.revenue.salePerPyeong));
    var saleRate = clamp(n(sc.revenue.saleRate), 0, 100);
    var saleRevenue = salePotential * saleRate / 100;
    var monthlyRent = Math.max(0, n(sc.revenue.rentMonthly));
    var annualRentGross = monthlyRent * 12;
    var strategy = sc.revenue.strategy || 'sale';
    var sellingBase = strategy === 'sale' ? salePotential : annualRentGross;
    var selling = sellingBase * Math.max(0, n(sc.cost.sellingPct)) / 100;

    return {
      area: area, pyeong: pyeong, gfa: gfa, gfaAuto: gfaAuto, gfaPyeong: gfaPyeong, bldgArea: bldgArea, bcr: bcr, far: far,
      mode: mode, landPrice: landPrice, acqTax: acqTax, broker: broker, eviction: eviction, arrears: arrears, landTotal: landTotal,
      constrPerPyeong: constrPerPyeong, constr: constr, design: design, contingency: contingency, other: other, selling: selling,
      salePotential: salePotential, saleRate: saleRate, saleRevenue: saleRevenue, monthlyRent: monthlyRent, annualRentGross: annualRentGross
    };
  }

  /* ======================= Engine: simulate ======================= */
  function simulate(sc) {
    var d = derive(sc);
    var sched = sc.schedule;
    var prep = Math.max(0, Math.round(n(sched.prep)));
    var permit = Math.max(0, Math.round(n(sched.permit)));
    var build = Math.max(1, Math.round(n(sched.build)));
    var saleMonths = Math.max(0, Math.round(n(sched.saleMonths)));
    var post = Math.max(0, Math.round(n(sched.post)));
    var ext = Math.max(0, Math.round(n(sc.finance.bridgeExtMonths)));
    var cStart = prep + permit;
    var cEnd = cStart + build;
    var strategy = sc.revenue.strategy || 'sale';
    var hold = Math.max(1, Math.round(n(sc.revenue.holdMonths)));
    var refiOffset = Math.max(1, Math.round(n(sc.revenue.refiMonth)));
    var refiAt, exitMonth, N;
    if (strategy === 'sale') {
      N = Math.max(cEnd + Math.max(post, 1), cStart + Math.max(saleMonths, 1) + 1);
      exitMonth = N - 1; refiAt = -1;
    } else if (strategy === 'rent_sell') {
      exitMonth = cEnd + hold; N = exitMonth + 2; refiAt = -1;
    } else {
      refiAt = cEnd + refiOffset; exitMonth = refiAt + hold; N = exitMonth + 2;
    }
    N = Math.min(N, 360);
    if (exitMonth >= N - 1) exitMonth = N - 2;

    var outLand = zeros(N), outCon = zeros(N), outSoft = zeros(N), outSell = zeros(N), outOther = zeros(N), outExit = zeros(N);
    var inflow = zeros(N), dist = zeros(N);

    /* ---- 토지비 ---- */
    if (d.mode === 'auction') {
      outLand[0] += d.landTotal;
    } else if (cStart <= 1) {
      outLand[0] += d.landTotal;
    } else {
      outLand[0] += d.landTotal * 0.1;
      outLand[Math.max(1, Math.floor(cStart / 2))] += d.landTotal * 0.4;
      outLand[Math.min(cStart - 1, N - 1)] += d.landTotal * 0.5;
    }
    /* ---- 설계·감리·인허가 (준비·인허가 60%, 공사 40%) ---- */
    if (cStart > 0) {
      for (var a = 0; a < Math.min(cStart, N); a++) outSoft[a] += d.design * 0.6 / cStart;
    } else outSoft[0] += d.design * 0.6;
    for (var b = 0; b < build; b++) { if (cStart + b < N) outSoft[cStart + b] += d.design * 0.4 / build; }
    /* ---- 예비비·기타 ---- */
    outSoft[Math.min(cStart, N - 1)] += d.contingency * 0.5;
    outSoft[Math.min(cEnd - 1, N - 1)] += d.contingency * 0.5;
    outOther[Math.min(cStart, N - 1)] += d.other;
    /* ---- 공사비 (S-커브 20/60/20 또는 균등) ---- */
    var curveEven = sc.cost.curve === 'even' || build < 3;
    var wsum = 0; var wts = [];
    for (var i = 0; i < build; i++) {
      var w;
      if (curveEven) w = 1;
      else { var pos = i / build; w = pos < 1 / 3 ? 0.2 : (pos < 2 / 3 ? 0.6 : 0.2); }
      wts.push(w); wsum += w;
    }
    for (var i2 = 0; i2 < build; i2++) { if (cStart + i2 < N) outCon[cStart + i2] += d.constr * wts[i2] / wsum; }
    /* ---- 분양·판관비 ---- */
    var sellLen = strategy === 'sale' ? Math.max(1, saleMonths) : build;
    var sellCount = 0;
    for (var s = 0; s < sellLen; s++) { if (cStart + s < N) sellCount++; }
    if (sellCount > 0) { for (var s2 = 0; s2 < sellLen; s2++) { if (cStart + s2 < N) outSell[cStart + s2] += d.selling / sellCount; } }
    else outSell[Math.min(cStart, N - 1)] += d.selling;

    /* ---- 수입 (전략별) ---- */
    var noi = 0, baseValue = 0, valueAtRefi = 0, valExit = 0, exitFeePct = Math.max(0, n(sc.revenue.exitFeePct));
    if (strategy === 'sale') {
      var rev = d.saleRevenue;
      if (rev > 0) {
        if (sc.revenue.collection === 'completion') {
          inflow[Math.min(cEnd, N - 1)] += rev;
        } else {
          var s0 = Math.min(cStart, N - 1);
          inflow[s0] += rev * 0.1;
          var midCount = Math.max(1, Math.min(Math.max(saleMonths, 1), N - s0));
          for (var q = 0; q < midCount; q++) inflow[Math.min(s0 + q, N - 1)] += rev * 0.6 / midCount;
          inflow[Math.min(cEnd, N - 1)] += rev * 0.3;
        }
      }
    } else {
      var vac = clamp(n(sc.revenue.vacancyPct), 0, 100);
      var opex = clamp(n(sc.revenue.opexPct), 0, 100);
      noi = d.monthlyRent * (1 - vac / 100) * (1 - opex / 100);
      for (var r = cEnd; r < exitMonth && r < N; r++) inflow[r] += noi;
      baseValue = n(sc.revenue.exitValue) > 0 ? n(sc.revenue.exitValue) : (n(sc.revenue.capRate) > 0 ? noi * 12 / (n(sc.revenue.capRate) / 100) : 0);
      var g = 1 + n(sc.revenue.valueGrowthPct) / 100;
      valExit = baseValue * Math.pow(g, Math.max(0, exitMonth - cEnd) / 12);
      inflow[exitMonth] += valExit;
      outExit[exitMonth] += valExit * exitFeePct / 100;
      if (strategy === 'refi') valueAtRefi = baseValue * Math.pow(g, Math.max(0, refiAt - cEnd) / 12);
    }

    /* 분양대금은 준공 전까지 자금관리(신탁)에 유보 → 준공 시 PF 상환에 투입(가용 현금 기준) */
    var inflowEff = inflow.slice();
    if (strategy === 'sale') {
      var accHeld = 0;
      for (var hm = 0; hm < cEnd && hm < N; hm++) { accHeld += inflow[hm]; inflowEff[hm] = 0; }
      inflowEff[Math.min(cEnd, N - 1)] += accHeld;
    }

    var preEquity = Math.max(0, n(sc.finance.equity));
    var pfLtc = clamp(n(sc.finance.pfLtc), 0, 100);
    var bridgeLimit = d.landTotal * Math.max(0, n(sc.finance.bridgeLtv)) / 100;
    var bridgeRate = Math.max(0, n(sc.finance.bridgeRate));
    var pfRate = Math.max(0, n(sc.finance.pfRate));
    var refiRate = Math.max(0, n(sc.revenue.refiRate));
    var extRate = Math.max(0, n(sc.finance.bridgeExtRate));

    function runOnce(pfLimit) {
      var bridgeFee = bridgeLimit * Math.max(0, n(sc.finance.bridgeFeePct)) / 100;
      var pfFee = Math.max(0, pfLimit) * Math.max(0, n(sc.finance.pfFeePct)) / 100;
      var cash = 0, held = 0, bridgeBal = 0, pfBal = 0, refiBal = 0, eqUsed = 0, eqShortTotal = 0;
      var interestArr = zeros(N), feeArr = zeros(N), bridgeArr = zeros(N), pfArr = zeros(N), refiArr = zeros(N);
      var eqInject = zeros(N), eqShortArr = zeros(N), cashArr = zeros(N), cumArr = zeros(N);
      var totalInterest = 0, totalFees = 0, maxBridge = 0, maxPf = 0, maxRefi = 0, peakFunding = 0, equityReturn = 0;
      var cashOutRefi = 0, refiLoan = 0, refiDone = false, netCum = 0;
      for (var m = 0; m < N; m++) {
        cash += inflowEff[m];
        if (m === cStart) {
          var bconv = bridgeBal;
          pfBal += bconv; bridgeBal = 0;
          var extFee = bconv * extRate / 100 * (ext / 12);
          var f = pfFee + extFee;
          feeArr[m] += f; totalFees += f; cash -= f;
        }
        if (m === 0 && bridgeFee > 0) { feeArr[0] += bridgeFee; totalFees += bridgeFee; cash -= bridgeFee; }
        if (strategy === 'refi' && m === refiAt && !refiDone) {
          refiDone = true;
          var newLoan = Math.max(0, valueAtRefi * clamp(n(sc.revenue.refiLtv), 0, 100) / 100);
          var rFee = newLoan * Math.max(0, n(sc.revenue.refiFeePct)) / 100;
          var payPf = Math.min(pfBal, Math.max(0, newLoan - rFee));
          pfBal -= payPf;
          var co = newLoan - payPf - rFee;
          refiBal += newLoan;
          refiLoan = newLoan;
          feeArr[m] += rFee; totalFees += rFee;
          if (co > 0) { dist[m] += co; cashOutRefi = co; } else { cash += co; }
        }
        var intr = bridgeBal * bridgeRate / 1200 + pfBal * pfRate / 1200 + refiBal * refiRate / 1200;
        interestArr[m] = intr; totalInterest += intr;
        var outflow = outLand[m] + outCon[m] + outSoft[m] + outSell[m] + outOther[m] + outExit[m] + intr;
        cash -= outflow;
        netCum += inflowEff[m] - outflow;
        if (cash < 0) {
          var need = -cash;
          if (m < cStart) {
            /* 착공 전: 브릿지론(토지비) → 자기자본 */
            var db = Math.min(need, Math.max(0, bridgeLimit - bridgeBal));
            if (db > 0) { bridgeBal += db; need -= db; cash += db; }
            if (need > 1e-6) {
              var de1 = Math.min(need, Math.max(0, preEquity - eqUsed));
              if (de1 > 0) { eqUsed += de1; eqInject[m] += de1; need -= de1; cash += de1; }
            }
          } else {
            /* 착공 후: 자기자본(약정분) → 본PF */
            var de2 = Math.min(need, Math.max(0, preEquity - eqUsed));
            if (de2 > 0) { eqUsed += de2; eqInject[m] += de2; need -= de2; cash += de2; }
            if (need > 1e-6) {
              var dp = Math.min(need, Math.max(0, pfLimit - pfBal));
              if (dp > 0) { pfBal += dp; need -= dp; cash += dp; }
            }
          }
          if (need > 1e-6) { eqUsed += need; eqInject[m] += need; eqShortArr[m] += need; eqShortTotal += need; cash += need; }
        } else if (cash > 1e-6) {
          var rep = cash;
          var r1 = Math.min(rep, refiBal); refiBal -= r1; rep -= r1;
          var r2 = Math.min(rep, pfBal); pfBal -= r2; rep -= r2;
          if (m < cStart) { var r3 = Math.min(rep, bridgeBal); bridgeBal -= r3; rep -= r3; }
          cash = rep;
        }
        bridgeArr[m] = bridgeBal; pfArr[m] = pfBal; refiArr[m] = refiBal;
        cashArr[m] = cash; cumArr[m] = netCum;
        if (bridgeBal > maxBridge) maxBridge = bridgeBal;
        if (pfBal > maxPf) maxPf = pfBal;
        if (refiBal > maxRefi) maxRefi = refiBal;
        var funded = bridgeBal + pfBal + refiBal + eqUsed;
        if (funded > peakFunding) peakFunding = funded;
      }
      cash += held;
      cash += held;
      equityReturn = cash - (bridgeBal + pfBal + refiBal);
      return {
        interestArr: interestArr, feeArr: feeArr, bridgeArr: bridgeArr, pfArr: pfArr, refiArr: refiArr, eqInject: eqInject,
        eqShortArr: eqShortArr, cashArr: cashArr, cumArr: cumArr, dist: dist,
        totalInterest: totalInterest, totalFees: totalFees, maxBridge: maxBridge, maxPf: maxPf, maxRefi: maxRefi,
        peakFunding: peakFunding, equityReturn: equityReturn, eqUsed: eqUsed, eqShortTotal: eqShortTotal, heldEnd: held,
        cashOutRefi: cashOutRefi, refiLoan: refiLoan, endCash: cash, endDebt: bridgeBal + pfBal + refiBal
      };
    }

    /* 총사업비 기준으로 본PF 한도 수렴 */
    var pfLimit = 1e15;
    var r = null;
    for (var pass = 0; pass < 6; pass++) {
      r = runOnce(pfLimit);
      var totalUses0 = sum(outLand) + sum(outCon) + sum(outSoft) + sum(outSell) + sum(outOther) + sum(outExit);
      var tc = totalUses0 + r.totalInterest + r.totalFees;
      var cap = tc * pfLtc / 100;
      var needDebt = Math.max(0, tc - preEquity);
      var nl = Math.min(cap, needDebt);
      if (Math.abs(nl - pfLimit) < 1) { pfLimit = nl; break; }
      pfLimit = nl;
    }
    r = runOnce(pfLimit);

    var totalUses = sum(outLand) + sum(outCon) + sum(outSoft) + sum(outSell) + sum(outOther) + sum(outExit);
    var totalCost = totalUses + r.totalInterest + r.totalFees;
    var totalRevenue = sum(inflowEff);
    var profit = totalRevenue - totalCost;
    var eqCF = zeros(N);
    for (var e = 0; e < N; e++) eqCF[e] = -r.eqInject[e] + r.dist[e];
    eqCF[N - 1] += r.equityReturn;
    var projCF = zeros(N);
    for (var p2 = 0; p2 < N; p2++) projCF[p2] = inflowEff[p2] - (outLand[p2] + outCon[p2] + outSoft[p2] + outSell[p2] + outOther[p2] + outExit[p2]);
    var equityIRR = irrPct(eqCF);
    var projectIRR = irrPct(projCF);
    var totalDist = sum(r.dist) + r.equityReturn;
    var eqUsed = r.eqUsed;
    var eqMultiple = eqUsed > 0 ? totalDist / eqUsed : null;
    var simpleAnnual = eqUsed > 0 ? (profit / eqUsed) * 100 * 12 / N : null;
    var debtAtComp = r.pfArr[Math.min(cEnd, N - 1)] || 0;
    var annualNOI = noi * 12;
    var dscr = (strategy !== 'sale' && debtAtComp > 0 && pfRate > 0) ? annualNOI / (debtAtComp * pfRate / 100) : null;
    var dscrRefi = (strategy === 'refi' && r.refiLoan > 0 && refiRate > 0) ? annualNOI / (r.refiLoan * refiRate / 100) : null;
    var breakEvenSaleRate = (strategy === 'sale' && d.salePotential > 0) ? totalCost / d.salePotential * 100 : null;
    var repaySaleRate = (strategy === 'sale' && d.salePotential > 0) ? (r.maxPf + r.totalInterest + r.totalFees) / d.salePotential * 100 : null;
    var equityRatio = totalCost > 0 ? eqUsed / totalCost * 100 : 0;

    var phases = [];
    for (var m2 = 0; m2 < N; m2++) {
      var ph;
      if (m2 < prep) ph = '준비';
      else if (m2 < cStart) ph = '인허가';
      else if (m2 < cEnd) ph = '공사';
      else if (strategy === 'sale') ph = m2 === cEnd ? '준공' : '정리';
      else if (m2 === exitMonth) ph = '매각';
      else if (strategy === 'refi' && m2 === refiAt) ph = '리파이낸싱';
      else ph = '운영';
      phases.push(ph);
    }

    return {
      derived: d, strategy: strategy, N: N, prep: prep, permit: permit, build: build, saleMonths: saleMonths, post: post,
      cStart: cStart, cEnd: cEnd, exitMonth: exitMonth, refiAt: refiAt,
      outLand: outLand, outCon: outCon, outSoft: outSoft, outSell: outSell, outOther: outOther, outExit: outExit, inflow: inflow,
      interestArr: r.interestArr, feeArr: r.feeArr, bridgeArr: r.bridgeArr, pfArr: r.pfArr, refiArr: r.refiArr, eqInject: r.eqInject,
      eqShortArr: r.eqShortArr, cumArr: r.cumArr, dist: r.dist, phases: phases,
      totalUses: totalUses, totalInterest: r.totalInterest, totalFees: r.totalFees, totalCost: totalCost, totalRevenue: totalRevenue,
      profit: profit, equityIRR: equityIRR, projectIRR: projectIRR, eqMultiple: eqMultiple, simpleAnnual: simpleAnnual,
      eqUsed: eqUsed, eqShort: r.eqShortTotal, equityRatio: equityRatio, equityReturn: r.equityReturn, totalDist: totalDist,
      maxBridge: r.maxBridge, maxPf: r.maxPf, maxRefi: r.maxRefi, peakFunding: r.peakFunding, pfLimit: pfLimit, bridgeLimit: bridgeLimit,
      noi: noi, annualNOI: annualNOI, baseValue: baseValue, valExit: valExit, valueAtRefi: valueAtRefi, cashOutRefi: r.cashOutRefi, refiLoan: r.refiLoan,
      dscr: dscr, dscrRefi: dscrRefi, breakEvenSaleRate: breakEvenSaleRate, repaySaleRate: repaySaleRate, debtAtComp: debtAtComp
    };
  }

  /* ======================= 2026 PF 규제 판정 ======================= */
  function gradeB(eqA) { if (eqA == null) return null; if (eqA >= 15) return 10; if (eqA >= 10) return 5; return 3; }
  function regJudge(sc, totalCost, equityRatio) {
    var rg = sc.reg || {}; var year = +rg.year || 2027; var lenderId = rg.lender || 'bank';
    var lenderObj = D.REG.LENDERS.filter(function (l) { return l.id === lenderId; })[0] || D.REG.LENDERS[0];
    var group = lenderObj.group; // bank | sec | nonbank
    var useType = sc.useType === 'nonres' ? 'nonres' : 'res';
    var exception = rg.exception || 'none';
    if (sc.useType === 'lh') exception = 'lh';
    var eqA = D.REG.EQUITY_A[useType][year];
    var rwKey = useType === 'nonres' ? 'nonres' : ((group === 'bank' || group === 'sec') ? 'res_bank' : 'res_nonbank');
    var rwThr = D.REG.RW_THRESHOLD[rwKey][year];
    var saleRate = n(rg.saleRate != null ? rg.saleRate : sc.revenue.saleRate);
    var saleMin = D.REG.SALE_RATE_MIN[sc.region === 'capital' ? 'capital' : 'noncap'];
    var saleOK = saleRate >= saleMin;
    var ratio = n(equityRatio);
    var out = {
      year: year, lenderId: lenderId, lenderLabel: lenderObj.label, group: group, useType: useType, exception: exception,
      eqA: eqA, rwKey: rwKey, rwThr: rwThr, saleRate: saleRate, saleMin: saleMin, saleOK: saleOK, ratio: ratio,
      totalCost: totalCost, minEquityAmt: 0, shortageAmt: 0, shortagePp: 0, rw: 150, rwEnabled: false,
      grade: null, gradeLabel: '해당 없음', provision: '해당 없음', verdict: '', badge: 'info', preRule: false, exempt: false,
      notes: []
    };

    /* 기준 자기자본비율 미달/충족 */
    if (eqA != null) {
      out.okA = ratio >= eqA;
      out.shortagePp = Math.max(0, eqA - ratio);
      out.minEquityAmt = totalCost * eqA / 100;
      out.shortageAmt = totalCost * out.shortagePp / 100;
      var bB = gradeB(eqA);
      if (ratio >= eqA) { out.grade = 'A'; out.gradeLabel = '양호(A) · 정상'; out.provision = '정상'; out.badge = 'ok'; }
      else if (ratio >= bB) { out.grade = 'B'; out.gradeLabel = '보통(B) · 요주의'; out.provision = '요주의'; out.badge = 'warn'; }
      else if (ratio >= 2) { out.grade = 'C'; out.gradeLabel = '유의(C) · 고정'; out.provision = '고정'; out.badge = 'warn'; }
      else { out.grade = 'D'; out.gradeLabel = '부실우려(D) · 회수의문'; out.provision = '회수의문'; out.badge = 'bad'; }
    } else {
      out.okA = null;
      if (year === 2026) { out.preRule = true; out.badge = 'info'; }
      else { out.exempt = true; out.badge = 'info'; }
    }

    /* 위험가중치 */
    if (rwThr != null && year >= 2027) {
      if (group === 'nonbank' && useType === 'res' && D.REG.RW_THRESHOLD.res_nonbank[year] == null) {
        out.rwEnabled = false;
      } else {
        out.rwEnabled = ratio >= rwThr;
      }
      if (group === 'sec') {
        out.rw = out.rwEnabled ? (saleOK ? 100 : 120) : (saleOK ? 130 : 150);
        out.rwNote = '증권사는 별도 위험가중치 체계(착공 전 브릿지 60~90%, 본PF 24~36% 등)가 적용됩니다. 위 수치는 은행·저축·여전 참고 매트릭스와 동일한 방식으로 계산한 참고값입니다.';
      } else {
        out.rw = out.rwEnabled ? (saleOK ? 100 : 120) : (saleOK ? 130 : 150);
        out.rwNote = '';
      }
    } else {
      out.rw = 150; out.rwEnabled = false;
      out.rwNote = '이 연도·용도·업권에는 위험가중치 완화 기준이 아직 적용되지 않습니다(기본 150% 기준).';
    }

    /* 종합 판정 */
    var exNote = (exception === 'public' || exception === 'lh') ? (exception === 'public' ? 'HUG·HF 공적보증' : 'LH 시행·매입약정') : null;
    if (exNote) {
      out.verdict = '예외 검토 대상 (' + exNote + ') — 완화·예외 가능, 자동 면제 아님';
      if (eqA != null && !out.okA) out.badge = 'warn';
      else out.badge = out.badge === 'ok' ? 'ok' : 'info';
      out.notes.push('공적보증(HUG·HF) 또는 LH 시행·매입약정 사업장은 예외·완화 요건을 충족하면 대출취급 요건·위험가중치 우대를 검토할 수 있습니다. 다만 자동 면제가 아니므로 대주·보증기관 확인이 필요합니다.');
    } else if (out.preRule) {
      out.verdict = '2026년 — 규제 시행 전 (2027년 취급분부터 적용)';
      out.notes.push('비주거는 2027년, 주거는 2029년부터 자기자본비율 규제가 단계 적용됩니다. 2027년 취급 예정이라면 미리 기준을 맞춰 두세요.');
    } else if (out.exempt) {
      out.verdict = '주거사업장 2년 유예 — 건전성·대출취급 미적용 (2029년 5%부터)';
      out.notes.push('주거(주택+노인복지주택+오피스텔 연면적 70%↑)는 2027~2028년 건전성·충당금·대출취급 요건이 유예됩니다. 단, 은행·증권의 위험가중치 완화 기준(5%)은 2027년부터 적용됩니다.');
      if (rwThr != null && !out.rwEnabled) { out.badge = 'warn'; out.verdict += ' · 위험가중치 기준 미달'; }
    } else if (out.okA && saleOK) {
      out.verdict = '적격 — 자기자본·분양률 요건 충족 (위험가중치 ' + out.rw + '%)';
      out.badge = 'ok';
    } else if (out.okA && !saleOK) {
      out.verdict = '조건부 적격 — 자기자본 충족, 분양률 요건 미달 (위험가중치 ' + out.rw + '%)';
      out.badge = 'warn';
      out.notes.push('분양률 요건(서울·수도권 80% / 비수도권 70%)에 ' + fmtNum(out.saleMin - saleRate, 1) + '%p 부족합니다. 위험가중치 완화(100%)를 받으려면 분양률 요건도 충족해야 합니다.');
    } else {
      out.verdict = '부적격 위험 — 법정 최소 자기자본비율 미달 (' + fmtNum(out.shortagePp, 1) + '%p 부족)';
      out.badge = 'bad';
      out.notes.push('최소 자기자본비율까지 ' + fmtMoney(out.shortageAmt) + ' 추가 자기자본이 필요합니다(총사업비 ' + fmtMoney(totalCost) + ' 기준).');
    }
    if (exception === 'none' && sc.useType === 'lh') {
      out.notes.push('LH 시행·매입약정형으로 선택되어 예외 검토 대상으로 표시했습니다.');
    }
    if (group === 'nonbank') out.notes.push('저축은행·여전사·상호금융·새마을금고는 자기자본비율 충족 시에만 PF대출을 취급하는 「대출취급 요건」 대상입니다(2027년 비주거 5%부터). 상호금융은 조합 순자본비율 분모에 부동산·건설업 대출 110% 가중이 별도 적용됩니다.');
    else if (group === 'bank') out.notes.push('은행은 중소업권 「대출취급 요건」 대상은 아니지만, 전 금융권 공통 「건전성·충당금」 평가와 위험가중치 규제가 적용됩니다.');
    if (year >= 2027 && year <= 2032) out.notes.push('단계 상향 기간 중에는 최초 취급 시점의 자기자본비율 기준이 사업 종료까지 적용되는 구조입니다(예: 2027년 브릿지 5% 적용 시 2029년 본PF 전환에도 5% 기준).');
    return out;
  }
  function fmtMoney(v) { return fmtEok(v) + (Math.abs(v) < 10000 ? '' : ' (' + fmtMan(v) + '만원)'); }

  /* ======================= 스트레스 테스트 ======================= */
  function computeStress(sc, base) {
    var levels = {
      constr: [0, 5, 10, 15, 20],
      rate: [0, 1, 1.5, 2, 3],
      delay: [0, 3, 6, 9, 12],
      vac: [0, 5, 10, 15, 20]
    };
    function run(mut) {
      var c = clone(sc); if (mut) mut(c); var m = simulate(c);
      return { irr: m.equityIRR, profit: m.profit, totalCost: m.totalCost };
    }
    var rows = [
      { key: 'constr', label: '공사비 상승', sub: '평당 공사비 기준', vals: [], unit: '%' },
      { key: 'rate', label: 'PF 금리 상승', sub: '브릿지·본PF 금리 동반', vals: [], unit: '%p' },
      { key: 'delay', label: '분양/공기 지연', sub: '공사기간 연장', vals: [], unit: '개월' },
      { key: 'vac', label: (sc.revenue.strategy === 'sale' ? '미분양 (분양률 하락)' : '공실률 상승'), sub: (sc.revenue.strategy === 'sale' ? '분양률 −%p' : '공실률 +%p'), vals: [], unit: '%p' }
    ];
    rows.forEach(function (row) {
      levels[row.key].forEach(function (lv) {
        var res = run(function (c) {
          if (row.key === 'constr') c.cost.constrPerPyeong = n(c.cost.constrPerPyeong) * (1 + lv / 100);
          else if (row.key === 'rate') { c.finance.pfRate = n(c.finance.pfRate) + lv; c.finance.bridgeRate = n(c.finance.bridgeRate) + lv; if (c.revenue.strategy === 'refi') c.revenue.refiRate = n(c.revenue.refiRate) + lv; }
          else if (row.key === 'delay') c.schedule.build = Math.max(1, Math.round(n(c.schedule.build)) + lv);
          else if (row.key === 'vac') {
            if (c.revenue.strategy === 'sale') c.revenue.saleRate = Math.max(0, n(c.revenue.saleRate) - lv);
            else c.revenue.vacancyPct = Math.min(100, n(c.revenue.vacancyPct) + lv);
          }
        });
        row.vals.push(res);
      });
    });

    /* 손익분기 탐색 */
    function maxWhere(fn, hi, step) {
      var best = 0, foundBase = fn(0);
      if (foundBase.profit < 0) return 0;
      for (var x = step; x <= hi + 1e-9; x += step) { if (fn(x).profit >= 0) best = x; else break; }
      return best;
    }
    var delayMax = maxWhere(function (x) { return run(function (c) { c.schedule.build = Math.round(n(c.schedule.build)) + x; }); }, 60, 1);
    var delayIRR0 = maxWhere(function (x) { return run(function (c) { c.schedule.build = Math.round(n(c.schedule.build)) + x; }); }, 60, 1);
    var constrMax = maxWhere(function (x) { return run(function (c) { c.cost.constrPerPyeong = n(c.cost.constrPerPyeong) * (1 + x / 100); }); }, 200, 1);
    var rateMax = maxWhere(function (x) { return run(function (c) { c.finance.pfRate = n(c.finance.pfRate) + x; c.finance.bridgeRate = n(c.finance.bridgeRate) + x; if (c.revenue.strategy === 'refi') c.revenue.refiRate = n(c.revenue.refiRate) + x; }); }, 30, 0.25);
    var vacMax;
    if (sc.revenue.strategy === 'sale') {
      vacMax = maxWhere(function (x) { return run(function (c) { c.revenue.saleRate = Math.max(0, n(c.revenue.saleRate) - x); }); }, n(sc.revenue.saleRate), 1);
    } else {
      vacMax = maxWhere(function (x) { return run(function (c) { c.revenue.vacancyPct = Math.min(100, n(c.revenue.vacancyPct) + x); }); }, 100 - n(sc.revenue.vacancyPct), 1);
    }
    /* 자기자본 수익률 0% 미만 전환 지연 */
    var zeroIrrDelay = null;
    for (var d2 = 1; d2 <= 60; d2++) { var r2 = run(function (c) { c.schedule.build = Math.round(n(c.schedule.build)) + d2; }); if (r2.irr != null && r2.irr < 0) { zeroIrrDelay = d2; break; } if (r2.profit < 0) { zeroIrrDelay = zeroIrrDelay == null ? d2 : zeroIrrDelay; } }
    var worst = rows.map(function (row) { return row.vals[row.vals.length - 1].irr; }).filter(function (v) { return v != null; });
    var worstIrr = worst.length ? Math.min.apply(null, worst) : null;
    var negCount = 0;
    rows.forEach(function (row) { row.vals.forEach(function (v, i) { if (i > 0 && v.profit < 0) negCount++; }); });
    return {
      levels: levels, rows: rows, delayMax: delayMax, constrMax: constrMax, rateMax: rateMax, vacMax: vacMax,
      zeroIrrDelay: zeroIrrDelay, worstIrr: worstIrr, negCount: negCount,
      base: { irr: base.equityIRR, profit: base.profit }
    };
  }

  /* ======================= 30% 역산기 ======================= */
  function computeReverse(sc, base, judge) {
    var target = 30;
    var cur = base.equityIRR;
    var res = { current: cur, target: target, gap: cur == null ? null : target - cur, achieved: cur != null && cur >= target, levers: [] };
    var ACH = res.achieved;
    reverseApply = {};
    function evalWith(mut) { var c = clone(sc); mut(c); return simulate(c).equityIRR; }
    function findMin(apply, lo, hi) {
      var hiV = apply(hi);
      if (hiV == null || hiV < target) return null;
      var loV = apply(lo);
      if (loV != null && loV >= target) return lo;
      for (var i = 0; i < 32; i++) { var mid = (lo + hi) / 2; var v = apply(mid); if (v != null && v >= target) hi = mid; else lo = mid; }
      return hi;
    }
    /* ① 토지 할인 */
    var d1 = findMin(function (x) {
      return evalWith(function (c) {
        if (c.land.mode === 'auction') { c.land.bidPrice = Math.max(0, n(c.land.bidPrice) * (1 - x / 100)); if (n(c.land.appraisal) > 0) c.land.bidRate = c.land.bidPrice / c.land.appraisal * 100; }
        else c.land.price = Math.max(0, n(c.land.price) * (1 - x / 100));
      });
    }, 0, 92);
    var landAfter = null;
    if (d1 != null) { var c1 = clone(sc); if (c1.land.mode === 'auction') { c1.land.bidPrice = n(c1.land.bidPrice) * (1 - d1 / 100); c1.land.bidRate = c1.land.bidPrice / Math.max(1, n(c1.land.appraisal)) * 100; } else c1.land.price = n(c1.land.price) * (1 - d1 / 100); landAfter = derive(c1).landTotal; }
    res.levers.push({
      key: 'land', num: '①', title: '토지 매입·낙찰 할인', icon: 'pin', cls: '',
      desc: (sc.land.mode === 'auction' ? '낙찰가를' : '토지 매입가를') + ' 목표 달성까지 낮춘다고 가정',
      ok: d1 != null, value: d1, unit: '%',
      big: d1 == null ? '할인만으로는 30% 미달' : (d1 <= 0.01 ? '조정 불필요 (이미 달성)' : '−' + fmtNum(d1, 1) + '% 할인'),
      meta: d1 == null ? '최대 92% 할인 가정으로도 30% 도달 불가 — 다른 레버와 병행 필요' : (d1 <= 0.01 ? '현재 조건에서 이미 30% 달성 — 조정 불필요 (토지비 ' + fmtEok(base.derived.landTotal) + ')' : '토지비 ' + fmtEok(base.derived.landTotal) + ' → ' + fmtEok(landAfter) + ' (절감 ' + fmtEok(base.derived.landTotal - landAfter) + ')')
    });
    if (d1 != null && d1 > 0.01) reverseApply.land = function () {
      if (state.scenario.land.mode === 'auction') { state.scenario.land.bidPrice = Math.round(n(state.scenario.land.bidPrice) * (1 - d1 / 100)); if (n(state.scenario.land.appraisal) > 0) state.scenario.land.bidRate = Math.round(state.scenario.land.bidPrice / n(state.scenario.land.appraisal) * 1000) / 10; }
      else state.scenario.land.price = Math.round(n(state.scenario.land.price) * (1 - d1 / 100));
    };

    /* ② 평당 공사비 절감 */
    var cpp = Math.max(0, n(sc.cost.constrPerPyeong));
    var d2 = findMin(function (x) { return evalWith(function (c) { c.cost.constrPerPyeong = Math.max(0, cpp - x); }); }, 0, cpp);
    res.levers.push({
      key: 'constr', num: '②', title: '평당 공사비 절감', icon: 'ruler', cls: 'lv-sky',
      desc: '평당 공사비를 목표 달성까지 낮춘다고 가정',
      ok: d2 != null, value: d2, unit: '만원/평',
      big: d2 == null ? '공사비 절감만으로는 30% 미달' : (d2 <= 0.01 ? '조정 불필요 (이미 달성)' : '−' + fmtNum(d2, 0) + '만원/평'),
      meta: d2 == null ? '공사비 0원(전액 절감) 가정으로도 30% 도달 불가' : (d2 <= 0.01 ? '현재 조건에서 이미 30% 달성 — 조정 불필요 (평당 ' + fmtNum(cpp, 0) + '만원)' : '평당 ' + fmtNum(cpp, 0) + ' → ' + fmtNum(cpp - d2, 0) + '만원 (' + fmtNum(cpp > 0 ? d2 / cpp * 100 : 0, 1) + '% 절감) · 공사비 ' + fmtEok(base.derived.constr) + ' → ' + fmtEok(base.derived.constr * (cpp - d2) / Math.max(1, cpp)))
    });
    if (d2 != null && d2 > 0.01) reverseApply.constr = function () { state.scenario.cost.constrPerPyeong = Math.max(0, Math.round((cpp - d2) * 10) / 10); };

    /* ③ 분양가·임대료 상향 */
    var d3 = findMin(function (x) {
      return evalWith(function (c) {
        if (c.revenue.strategy === 'sale') c.revenue.salePerPyeong = n(c.revenue.salePerPyeong) * (1 + x / 100);
        else { c.revenue.rentMonthly = n(c.revenue.rentMonthly) * (1 + x / 100); if (n(c.revenue.exitValue) > 0) c.revenue.exitValue = n(c.revenue.exitValue) * (1 + x / 100); }
      });
    }, 0, 120);
    var priceBase = sc.revenue.strategy === 'sale' ? n(sc.revenue.salePerPyeong) : n(sc.revenue.rentMonthly);
    var priceUnit = sc.revenue.strategy === 'sale' ? '만원/평' : '만원/월';
    res.levers.push({
      key: 'price', num: '③', title: (sc.revenue.strategy === 'sale' ? '분양가 상향' : '월 임대료 상향'), icon: 'coin', cls: 'lv-emerald',
      desc: (sc.revenue.strategy === 'sale' ? '분양가를' : '월 임대료를') + ' 목표 달성까지 올린다고 가정',
      ok: d3 != null, value: d3, unit: '%',
      big: d3 == null ? '가격 상향만으로는 30% 미달' : (d3 <= 0.01 ? '조정 불필요 (이미 달성)' : '+' + fmtNum(d3, 1) + '% 상향'),
      meta: d3 == null ? '최대 120% 상향 가정으로도 30% 도달 불가' : (d3 <= 0.01 ? '현재 조건에서 이미 30% 달성 — 조정 불필요 (' + priceUnit.replace('만원/', '') + ' ' + fmtNum(priceBase, 0) + (sc.revenue.strategy === 'sale' ? '만원/평' : '만원/월') + ')' : priceUnit.replace('만원/', '') + ' ' + fmtNum(priceBase, 0) + ' → ' + fmtNum(priceBase * (1 + d3 / 100), 0) + (sc.revenue.strategy === 'sale' ? '만원/평' : '만원/월') + (sc.revenue.strategy === 'sale' ? ' (총 분양수입 +' + fmtEok(base.derived.salePotential * d3 / 100) + ')' : ' (연 임대수입 +' + fmtEok(base.derived.annualRentGross * d3 / 100) + ')'))
    });
    if (d3 != null && d3 > 0.01) reverseApply.price = function () {
      if (state.scenario.revenue.strategy === 'sale') state.scenario.revenue.salePerPyeong = Math.round(n(state.scenario.revenue.salePerPyeong) * (1 + d3 / 100));
      else { state.scenario.revenue.rentMonthly = Math.round(n(state.scenario.revenue.rentMonthly) * (1 + d3 / 100)); if (n(state.scenario.revenue.exitValue) > 0) state.scenario.revenue.exitValue = Math.round(n(state.scenario.revenue.exitValue) * (1 + d3 / 100)); }
    };

    /* ④ 금리·기간 */
    var minRate = Math.min(n(sc.finance.bridgeRate), n(sc.finance.pfRate), sc.revenue.strategy === 'refi' ? n(sc.revenue.refiRate) : 999);
    var maxCut = Math.max(0, minRate - 1.0);
    var d4a = maxCut > 0 ? findMin(function (x) {
      return evalWith(function (c) {
        c.finance.bridgeRate = Math.max(0, n(c.finance.bridgeRate) - x); c.finance.pfRate = Math.max(0, n(c.finance.pfRate) - x);
        if (c.revenue.strategy === 'refi') c.revenue.refiRate = Math.max(0, n(c.revenue.refiRate) - x);
      });
    }, 0, maxCut) : null;
    function cutSchedule(c, k) {
      var rem = Math.max(0, Math.round(k));
      var b = Math.max(1, Math.round(n(c.schedule.build))); var tb = Math.min(rem, Math.max(0, b - 4)); c.schedule.build = b - tb; rem -= tb;
      var p = Math.max(0, Math.round(n(c.schedule.permit))); var tp = Math.min(rem, p); c.schedule.permit = p - tp; rem -= tp;
      var pr = Math.max(0, Math.round(n(c.schedule.prep))); var tpr = Math.min(rem, Math.max(0, pr - 1)); c.schedule.prep = pr - tpr; rem -= tpr;
      return rem;
    }
    var maxPeriodCut = Math.max(0, Math.round(n(sc.schedule.build)) - 4) + Math.round(n(sc.schedule.permit)) + Math.max(0, Math.round(n(sc.schedule.prep)) - 1);
    var d4b = maxPeriodCut > 0 ? findMin(function (x) { return evalWith(function (c) { cutSchedule(c, x); }); }, 0, maxPeriodCut) : null;
    var cutInfo = '';
    if (d4b != null && d4b > 0.01) {
      var cPeriod = clone(sc); cutSchedule(cPeriod, d4b);
      cutInfo = '공사 ' + n(cPeriod.schedule.build) + '개월(기존 ' + Math.round(n(sc.schedule.build)) + ') · 인허가 ' + n(cPeriod.schedule.permit) + '개월(기존 ' + Math.round(n(sc.schedule.permit)) + ')';
    }
    res.levers.push({
      key: 'money', num: '④', title: '금리 인하 · 기간 단축', icon: 'clock', cls: 'lv-violet',
      desc: '금리 인하(%p) 또는 인허가·공기 단축(개월) 각각 단독 기준',
      ok: (d4a != null) || (d4b != null), value: d4a, unit: '%p',
      big2: true,
      big: d4a == null ? '금리 인하 한도(최저 1%)로도 미달' : (d4a <= 0.01 ? '금리 조정 불필요 (이미 달성)' : '금리 −' + fmtNum(d4a, 2) + '%p'),
      bigb: d4b == null ? '기간 단축만으로는 미달' : (d4b <= 0.01 ? '기간 조정 불필요 (이미 달성)' : '기간 −' + Math.round(d4b) + '개월 단축'),
      meta: ACH ? '현재 조건에서 이미 30% 달성 — 금리·기간 조정 불필요' : ((d4a != null && d4a > 0.01 ? '금리 인하 시 ' + fmtNum(n(sc.finance.bridgeRate), 2) + '% → ' + fmtNum(Math.max(0, n(sc.finance.bridgeRate) - d4a), 2) + '% (브릿지) · ' + fmtNum(n(sc.finance.pfRate), 2) + '% → ' + fmtNum(Math.max(0, n(sc.finance.pfRate) - d4a), 2) + '% (본PF). ' : '') + (cutInfo ? '기간 단축 시 ' + cutInfo : ''))
    });
    if (d4a != null && d4a > 0.01) reverseApply.rate = function () {
      state.scenario.finance.bridgeRate = Math.max(0, Math.round((n(state.scenario.finance.bridgeRate) - d4a) * 100) / 100);
      state.scenario.finance.pfRate = Math.max(0, Math.round((n(state.scenario.finance.pfRate) - d4a) * 100) / 100);
      if (state.scenario.revenue.strategy === 'refi') state.scenario.revenue.refiRate = Math.max(0, Math.round((n(state.scenario.revenue.refiRate) - d4a) * 100) / 100);
    };
    if (d4b != null && d4b > 0.01) reverseApply.period = function () { cutSchedule(state.scenario, d4b); };

    /* ⑤ 자기자본·후순위/공동투자 레버리지 */
    var E0 = Math.max(0, n(sc.finance.equity));
    var regMin = judge.eqA != null ? judge.eqA : 0;
    var ltcFloor = 100 - clamp(n(sc.finance.pfLtc), 0, 100);
    var minPct = Math.max(regMin, ltcFloor, 1);
    var lowE = base.totalCost * minPct / 100;
    var newE = null, newRatio = null, newModel = null;
    if (E0 > lowE + 1) {
      var fLow = evalWith(function (c) { c.finance.equity = lowE; });
      if (fLow != null && fLow >= target) {
        var lo = lowE, hi = E0;
        for (var it = 0; it < 32; it++) { var mid = (lo + hi) / 2; var v = evalWith(function (c) { c.finance.equity = mid; }); if (v != null && v >= target) hi = mid; else lo = mid; }
        newE = hi;
        var tmp = clone(sc); tmp.finance.equity = newE; newModel = simulate(tmp); newRatio = newModel.equityRatio;
      }
    }
    var reason5;
    if (E0 <= lowE + 1) reason5 = '이미 규제·LTC 최소 자기자본 수준 (하한 ' + fmtNum(minPct, 1) + '%) — 추가 레버리지 여지 없음';
    else if (newE == null) reason5 = '규제 최소 자기자본(' + fmtNum(minPct, 1) + '%)까지 낮춰도 30% 미달 — 다른 레버 병행 필요';
    else reason5 = '';
    res.levers.push({
      key: 'equity', num: '⑤', title: '자기자본·후순위/공동투자 레버리지', icon: 'bank', cls: 'lv-coral',
      desc: '규제 최소치·본PF LTC 한도를 지키는 범위에서 자기자본을 줄인다고 가정',
      ok: newE != null, value: newE, unit: '만원',
      big: newE == null ? reason5 : (E0 - newE < 1 ? '조정 불필요 (이미 달성)' : '자기자본비율 ' + fmtNum(base.equityRatio, 1) + '% → ' + fmtNum(newRatio, 1) + '%'),
      meta: newE == null ? reason5 : (E0 - newE < 1 ? '현재 조건에서 이미 30% 달성 — 자기자본 조정 불필요 (하한 ' + fmtNum(minPct, 1) + '%)' : '자기자본 ' + fmtEok(E0) + ' → ' + fmtEok(newE) + ' (' + fmtEok(E0 - newE) + ' 절감·후순위/공동투자 활용) · 규제 최소 ' + fmtNum(minPct, 1) + '% 준수')
    });
    if (newE != null && E0 - newE >= 1) reverseApply.equity = function () { state.scenario.finance.equity = Math.round(newE); };

    res.anyAvailable = Object.keys(reverseApply).length > 0;
    return res;
  }

  /* ======================= Waterfall ======================= */
  function computeWaterfall(sc, base) {
    var pm = sc.pm || {};
    var d = base.derived;
    var planning = Math.max(0, n(pm.planning)), permitFee = Math.max(0, n(pm.permit));
    var constrMgmt = base.derived.constr * Math.max(0, n(pm.constrMgmtPct)) / 100;
    var marketing = base.totalRevenue * Math.max(0, n(pm.marketingPct)) / 100;
    var pmBase = planning + permitFee + constrMgmt + marketing;
    var devProfitPre = base.totalRevenue - base.totalCost; // PM 수수료 차감 전
    var successPool = Math.max(0, devProfitPre - pmBase);
    var success = successPool * Math.max(0, n(pm.successPct)) / 100;
    var pmTotal = pmBase + success;
    var netProfit = devProfitPre - pmTotal;
    var landlordOn = !!pm.landlordOn;
    var landVal = landlordOn ? Math.max(0, n(pm.landlordLandValue)) : 0;
    var investor = Math.max(0, n(pm.investorAmount));
    var months = base.N;
    var invPref = investor * Math.max(0, n(pm.investorPrefRate)) / 100 * months / 12;
    var landPref = landVal * Math.max(0, n(pm.landlordPrefRate)) / 100 * months / 12;
    var invShare = clamp(n(pm.investorSharePct), 0, 100);
    var landShare = landlordOn ? clamp(n(pm.landlordSharePct), 0, 100 - invShare) : 0;
    var devShare = Math.max(0, 100 - invShare - landShare);
    var capitalReturn = investor + landVal;
    var pool = Math.max(0, devProfitPre) + capitalReturn;
    if (devProfitPre < 0) pool = Math.max(0, devProfitPre + capitalReturn); // 손실 시 출자원금 일부만 회수
    var steps = [
      { name: '1. PM 기본수수료', detail: '기획·인허가 정액 + 시공관리 ' + fmtNum(n(pm.constrMgmtPct), 1) + '% + 마케팅 ' + fmtNum(n(pm.marketingPct), 1) + '%', want: pmBase, who: ['PM사'] },
      { name: '2. 투자자 우선수익', detail: '출자금 ' + fmtEok(investor) + ' × 연 ' + fmtNum(n(pm.investorPrefRate), 1) + '% × ' + fmtNum(months / 12, 1) + '년', want: invPref, who: ['투자자'] },
      { name: '3. 투자자 원금 반환', detail: '공동투자자 출자금', want: investor, who: ['투자자'] },
      { name: '4. 지주 토지가치 보전', detail: landlordOn ? '토지 현물출자 평가액' : '지주공동개발 미적용', want: landVal, who: ['지주'] },
      { name: '5. 지주 우선수익', detail: landlordOn ? '토지가치 × 연 ' + fmtNum(n(pm.landlordPrefRate), 1) + '% × ' + fmtNum(months / 12, 1) + '년' : '—', want: landPref, who: ['지주'] },
      { name: '6. PM 성과보수', detail: '개발이익(' + fmtEok(successPool) + ') × ' + fmtNum(n(pm.successPct), 1) + '%', want: success, who: ['PM사'] },
      { name: '7. 잔여이익 배분', detail: '시행사 ' + fmtNum(devShare, 1) + '% · 투자자 ' + fmtNum(invShare, 1) + '%' + (landlordOn ? ' · 지주 ' + fmtNum(landShare, 1) + '%' : ''), want: null, who: ['시행사', '투자자', '지주'] }
    ];
    var remain = pool, tot = { pm: 0, investor: 0, landlord: 0, dev: 0, shortfall: 0 };
    var outSteps = [];
    steps.forEach(function (st, i) {
      var amt, parts = [];
      if (st.want == null) {
        amt = Math.max(0, remain);
        var dAmt = amt * devShare / 100, iAmt = amt * invShare / 100, lAmt = landlordOn ? amt * landShare / 100 : 0;
        parts = [{ who: '시행사', amt: dAmt }, { who: '투자자', amt: iAmt }, { who: '지주', amt: lAmt }];
        tot.dev += dAmt; tot.investor += iAmt; tot.landlord += lAmt;
        remain = 0;
      } else {
        amt = Math.min(st.want, Math.max(0, remain));
        var sf = Math.max(0, st.want - amt);
        if (st.who[0] === 'PM사') tot.pm += amt; else if (st.who[0] === '투자자') tot.investor += amt; else if (st.who[0] === '지주') tot.landlord += amt;
        tot.shortfall += sf;
        remain -= amt;
        parts = [{ who: st.who[0], amt: amt, short: sf }];
      }
      outSteps.push({ name: st.name, detail: st.detail, amt: amt, want: st.want, parts: parts, short: Math.max(0, (st.want || 0) - amt) });
    });
    return {
      planning: planning, permitFee: permitFee, constrMgmt: constrMgmt, marketing: marketing, pmBase: pmBase, success: success, pmTotal: pmTotal,
      pmRateOfCost: base.totalCost > 0 ? pmTotal / base.totalCost * 100 : 0, devProfitPre: devProfitPre, netProfit: netProfit,
      pool: pool, steps: outSteps, tot: tot, monthCount: months, months: months / 12,
      landlordOn: landlordOn, landVal: landVal, investor: investor, devShare: devShare, invShare: invShare, landShare: landShare
    };
  }

  /* ======================= Render: helpers ======================= */
  function badge(text, cls) { return '<span class="badge ' + cls + '">' + text + '</span>'; }
  function kpi(label, value, sub, cls) {
    return '<div class="kpi ' + (cls || '') + '"><div class="kpi-label">' + label + '</div><div class="kpi-value ' + (cls === 'v-good' ? 'good' : cls === 'v-bad' ? 'bad' : cls === 'v-warn' ? 'warnv' : '') + '">' + value + '</div><div class="kpi-sub">' + (sub || '') + '</div></div>';
  }
  function switchTab(id) {
    if (!TABS.some(function (t) { return t.id === id; })) return;
    state.ui.tab = id;
    $$('.tab-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === id); b.setAttribute('aria-selected', b.getAttribute('data-tab') === id ? 'true' : 'false'); });
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-panel') === id); });
    saveState();
    var nav = $('#tabbar'); var active = $('.tab-btn.active');
    if (nav && active) { try { nav.scrollLeft = Math.max(0, active.offsetLeft - nav.clientWidth / 2 + active.offsetWidth / 2); } catch (e) {} }
    if (!switchTab._noScroll) { var panel = $('.tab-panel[data-panel="' + id + '"]'); if (panel && panel.getBoundingClientRect().top < 0 && nav) window.scrollTo({ top: Math.max(0, nav.offsetTop - 66), behavior: 'auto' }); }
  }

  /* ======================= Render: tabs ======================= */
  function renderTabs() {
    var nav = $('#tabbar');
    nav.innerHTML = TABS.map(function (t, i) {
      return '<button type="button" class="tab-btn" role="tab" id="tab-' + t.id + '" data-tab="' + t.id + '" aria-controls="panel-' + t.id + '" aria-selected="false"><span class="tab-num">' + (i + 1) + '</span>' + ic(t.icon) + '<span>' + t.label + '</span></button>';
    }).join('');
  }

  function renderDashboard(sc, m, judge, stress, rev) {
    $('#dashStrategy').innerHTML = '현재 출구 전략: <b>' + ({ sale: '① 즉시 분양형', rent_sell: '② 5년 보유 임대+매각형', refi: '③ 임대 안정화 후 리파이낸싱형' }[m.strategy]) + '</b> · ' + esc(sc.name || '사업명 없음') + ' · 총 ' + m.N + '개월';
    var irr = m.equityIRR;
    var irrCls = rateClass(irr);
    var rateSub = irr == null ? '자기자본 회수 불가' : (irr >= 30 ? '목표 달성 ✓' : '목표 미달 (' + fmtNum(Math.max(0, 30 - irr), 1) + '%p 부족)');
    var dscrTxt = m.strategy === 'sale' ? (m.breakEvenSaleRate != null ? fmtNum(m.breakEvenSaleRate, 1) + '%' : '-') : (m.dscr != null ? fmtNum(m.dscr, 2) + '배' : '-');
    var dscrSub = m.strategy === 'sale' ? '손익분기 분양률' : '준공 시점 DSCR';
    var html = '';
    html += kpi('총사업비', fmtEok(m.totalCost) + '<small>' + fmtMan(m.totalCost) + '만원</small>', '평당 ' + fmtNum(m.totalCost / Math.max(1, m.derived.gfaPyeong), 0) + '만원 · 금융비 ' + fmtEok(m.totalInterest + m.totalFees), 'k-royal');
    html += kpi('자기자본 (비율)', fmtEok(m.eqUsed) + '<small>' + fmtNum(m.equityRatio, 1) + '%</small>', '규제 최소 ' + (judge.eqA != null ? judge.eqA + '%' : '미적용') + (m.eqShort > 1 ? ' · 추가필요 ' + fmtEok(m.eqShort) : '') + ' · 배수 ' + (m.eqMultiple != null ? fmtNum(m.eqMultiple, 2) + '배' : '-'), 'k-gold');
    html += kpi('브릿지론 → 본PF', fmtEok(m.maxBridge) + '<small>건</small>', '본PF 최대 ' + fmtEok(m.maxPf) + ' · 피크 자금 ' + fmtEok(m.peakFunding), 'k-violet');
    html += kpi('개발이익 (세전)', fmtEok(m.profit), '총수입 ' + fmtEok(m.totalRevenue) + ' · 개발이익률 ' + fmtNum(m.totalRevenue > 0 ? m.profit / m.totalRevenue * 100 : 0, 1) + '%', m.profit >= 0 ? 'k-emerald' : 'k-coral');
    html += kpi('자기자본 IRR (연환산)', fmtPct(irr), rateSub, irrCls === 'good' ? 'k-emerald v-good' : 'k-coral v-bad');
    html += kpi('무차입 사업 IRR', fmtPct(m.projectIRR), '금융비용 제외 사업 현금흐름 기준', 'k-sky');
    html += kpi('자기자본 배수 · 단순 연환산', (m.eqMultiple != null ? fmtNum(m.eqMultiple, 2) + '배' : '-') + '<small>' + fmtPct(m.simpleAnnual) + '</small>', '총 회수 ' + fmtEok(m.totalDist) + ' / 투입 ' + fmtEok(m.eqUsed), 'k-gold');
    html += kpi(dscrSub, dscrTxt, m.strategy === 'sale' ? 'PF 상환한계 ' + fmtPct(m.repaySaleRate) : ('연 NOI ' + fmtEok(m.annualNOI)), 'k-emerald');
    $('#dashKpis').innerHTML = html;

    /* 연 30% 게이지 */
    var g = $('#goalGauge');
    if (irr == null) {
      g.innerHTML = '<div class="gauge-wrap"><div class="gauge-top"><div><div class="gauge-big bad">산출 불가</div><div class="gauge-note">자기자본 회수 현금흐름이 (+)로 전환되지 않아 IRR을 계산할 수 없습니다.</div></div>' + badge('미달 · 자기자본 잠식', 'bad') + '</div><button type="button" class="btn gold" data-goto="reverse">30% 역산기에서 갭 확인 →</button></div>';
    } else {
      var maxScale = 60;
      var fill = clamp(irr / maxScale * 100, 0, 100);
      var targetPos = 30 / maxScale * 100;
      g.innerHTML = '<div class="gauge-wrap">' +
        '<div class="gauge-top"><div><div class="gauge-big ' + rateClass(irr) + '">' + fmtPct(irr) + '</div><div class="gauge-note">자기자본 IRR 연환산 (세전) · 목표 30%</div></div>' +
        (irr >= 30 ? badge('목표 달성 ✓ +' + fmtNum(irr - 30, 1) + '%p', 'ok') : badge('미달 · ' + fmtNum(30 - irr, 1) + '%p 부족', 'bad')) + '</div>' +
        '<div class="gauge-track"><div class="gauge-fill" style="width:' + fill + '%"></div><div class="gauge-marker target" style="left:calc(' + targetPos + '% - 1px)" title="목표 30%"></div></div>' +
        '<div class="gauge-scale"><span>0%</span><span>15%</span><span>30% 목표</span><span>45%</span><span>60%+</span></div>' +
        '<div class="gauge-note">' + (irr >= 30 ? '현재 가정으로 연 30% 목표를 <b>달성</b>했습니다. 다만 [스트레스 테스트]에서 downside를 반드시 확인하세요.' : '현재 가정으로는 연 30%에 <b>' + fmtNum(30 - irr, 1) + '%p 미달</b>입니다. [30% 역산기]에서 5가지 레버의 필요 조정폭을 확인하세요.') + '</div>' +
        '<div><button type="button" class="btn gold" data-goto="reverse">30% 역산기 열기 →</button></div></div>';
    }

    /* 자금조달 구조 */
    var den = Math.max(m.peakFunding, m.eqUsed, m.maxBridge + m.maxPf, 1);
    function bar(label, val, cls) {
      return '<div class="bar-row"><div class="bar-label">' + label + '</div><div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + clamp(val / den * 100, 0, 100) + '%"></div></div><div class="bar-val">' + fmtEok(val) + '</div></div>';
    }
    $('#fundingBars').innerHTML =
      bar('자기자본', m.eqUsed, 'bf-equity') + bar('브릿지 최대', m.maxBridge, 'bf-bridge') + bar('본PF 최대', m.maxPf, 'bf-pf') + bar('피크 자금', m.peakFunding, 'bf-cost') +
      '<div class="calc-grid" style="margin-top:8px">' +
      '<div class="cg-item"><span>자기자본 비율</span><b>' + fmtNum(m.equityRatio, 1) + '%</b></div>' +
      '<div class="cg-item"><span>브릿지 한도</span><b>' + fmtEok(m.bridgeLimit) + '</b></div>' +
      '<div class="cg-item"><span>본PF 한도(LTC ' + fmtNum(n(sc.finance.pfLtc), 0) + '%)</span><b>' + fmtEok(m.pfLimit) + '</b></div>' +
      '<div class="cg-item"><span>총 금융비용</span><b>' + fmtEok(m.totalInterest + m.totalFees) + '</b></div>' +
      '<div class="cg-item"><span>추가 자기자본(부족)</span><b style="color:' + (m.eqShort > 1 ? '#d21d4d' : 'inherit') + '">' + fmtEok(m.eqShort) + '</b></div>' +
      '<div class="cg-item"><span>자기자본 회수</span><b>' + fmtEok(m.totalDist) + '</b></div></div>' +
      (m.eqShort > 1 ? '<p class="hint">⚠️ 자기자본·대출 한도 합계가 총사업비에 부족합니다(추가 자기자본 ' + fmtEok(m.eqShort) + '). 자기자본 증액 또는 LTC 조정을 검토하세요.</p>' : '');

    /* 규제 요약 */
    $('#dashRegSub').textContent = judge.year + '년 · ' + judge.lenderLabel + ' · ' + (judge.useType === 'nonres' ? '비주거' : '주거 70%↑') + (judge.exception !== 'none' ? ' · 예외 검토' : '');
    $('#dashReg').innerHTML = '<div class="gauge-top"><div><div class="gauge-big ' + (judge.badge === 'ok' ? 'good' : judge.badge === 'bad' ? 'bad' : 'warnv') + '">' + fmtNum(judge.ratio, 1) + '%</div><div class="gauge-note">현재 자기자본비율 · 최소 기준 ' + (judge.eqA != null ? judge.eqA + '%' : '미적용') + '</div></div>' + badge(esc(judge.verdict), judge.badge) + '</div>' +
      '<div class="calc-grid" style="margin-top:8px">' +
      '<div class="cg-item"><span>법정 최소(양호 A)</span><b>' + (judge.eqA != null ? judge.eqA + '%' : '미적용') + '</b></div>' +
      '<div class="cg-item"><span>부족분</span><b>' + (judge.eqA != null ? fmtNum(judge.shortagePp, 1) + '%p (' + fmtEok(judge.shortageAmt) + ')' : '-') + '</b></div>' +
      '<div class="cg-item"><span>위험가중치</span><b>' + judge.rw + '%</b></div>' +
      '<div class="cg-item"><span>충당금 등급</span><b>' + esc(judge.gradeLabel) + '</b></div>' +
      '<div class="cg-item"><span>분양률 (' + (sc.region === 'capital' ? '수도권 80%' : '비수도권 70%') + ')</span><b>' + fmtNum(judge.saleRate, 0) + '% ' + (judge.saleOK ? '✓' : '✗') + '</b></div>' +
      '<div class="cg-item"><span>위험가중치 기준</span><b>' + (judge.rwThr != null ? judge.rwThr + '%' : '미적용') + '</b></div></div>' +
      '<div style="margin-top:8px"><button type="button" class="btn ghost small" data-goto="reg">규제 판정기 자세히 →</button></div>';

    /* 스트레스 미니 */
    var worstTxt = stress.worstIrr == null ? '산출 불가' : fmtPct(stress.worstIrr);
    $('#dashStressMini').innerHTML = '<div class="calc-grid">' +
      '<div class="cg-item"><span>최악 셀 IRR (4×5)</span><b style="color:' + (stress.worstIrr != null && stress.worstIrr < 0 ? '#d21d4d' : '#b86b00') + '">' + worstTxt + '</b></div>' +
      '<div class="cg-item"><span>손익분기까지 버티는 지연</span><b>+' + stress.delayMax + '개월</b></div>' +
      '<div class="cg-item"><span>손익분기 공사비 상승</span><b>+' + stress.constrMax + '%</b></div>' +
      '<div class="cg-item"><span>손익분기 금리 상승</span><b>+' + fmtNum(stress.rateMax, 2) + '%p</b></div>' +
      '<div class="cg-item"><span>' + (m.strategy === 'sale' ? '손익분기 미분양' : '손익분기 추가 공실') + '</span><b>−' + fmtNum(stress.vacMax, 0) + '%p</b></div>' +
      '<div class="cg-item"><span>적자 셀 개수</span><b>' + stress.negCount + ' / 16</b></div></div>' +
      '<div style="margin-top:8px"><button type="button" class="btn ghost small" data-goto="stress">스트레스 히트맵 →</button></div>';

    /* 지금 할 일 */
    var acts = [];
    if (irr == null || irr < 30) acts.push({ tab: 'reverse', icon: 'target', t: '연 30% 역산기 — 부족분 ' + (irr == null ? '산출 불가' : fmtNum(30 - irr, 1) + '%p'), s: '5가지 레버의 최소 조정폭을 확인하고 시나리오에 반영' });
    if (judge.eqA != null && judge.ratio < judge.eqA) acts.push({ tab: 'reg', icon: 'scale', t: '2026 PF 자기자본비율 미달', s: '최소 ' + judge.eqA + '%까지 ' + fmtEok(judge.shortageAmt) + ' 부족 — 자기자본 증액·예외(공적보증/LH) 검토' });
    if (judge.eqA != null && judge.ratio >= judge.eqA && !judge.saleOK) acts.push({ tab: 'reg', icon: 'scale', t: '분양률 요건 미달', s: (sc.region === 'capital' ? '수도권 80%' : '비수도권 70%') + ' 기준 대비 부족 — 위험가중치 완화 불가' });
    if (m.eqShort > 1) acts.push({ tab: 'cashflow', icon: 'bank', t: '자금조달 부족 ' + fmtEok(m.eqShort), s: '자기자본 증액 또는 LTC·브릿지 한도 조정' });
    if (m.profit < 0) acts.push({ tab: 'compare', icon: 'contrast', t: '개발이익 적자', s: '출구 전략(분양·임대·매각)과 사업비 구조 재검토' });
    if (stress.negCount > 0) acts.push({ tab: 'stress', icon: 'stress', t: '스트레스 적자 구간 ' + stress.negCount + '개', s: '공사비·금리·지연·공실 악화 시 자기자본 잠식 구간 확인' });
    var todo = D.CHECKLIST.filter(function (c) { var r = sc.im.checklist && sc.im.checklist[c.id]; return !r || r.status !== 'done'; }).length;
    if (todo > 0) acts.push({ tab: 'im', icon: 'doc', t: 'IM 10대 체크리스트 미완료 ' + todo + '건', s: '책임준공·신탁·인허가 항목을 점검하고 A4 요약서를 인쇄' });
    if (!acts.length) acts.push({ tab: 'im', icon: 'check', t: '모든 핵심 점검 통과 — IM 요약서 인쇄', s: '대주 심사 제출용 1장 요약서를 만들고 시나리오를 저장하세요' });
    acts.push({ tab: 'about', icon: 'save', t: '시나리오 저장·백업', s: '최대 20개 저장 · JSON/CSV 내보내기' });
    $('#dashActions').innerHTML = acts.map(function (a) { return '<button type="button" class="quick-item" data-goto="' + a.tab + '">' + ic(a.icon) + '<span><strong>' + esc(a.t) + '</strong><span>' + esc(a.s) + '</span></span></button>'; }).join('');
  }

  function renderStudio(sc, m, d) {
    $('#presetRow').innerHTML = D.PRESETS.map(function (p, i) {
      return '<button type="button" class="preset-btn' + (sc._presetId === p.id ? ' active' : '') + '" data-preset="' + p.id + '">' + ic(['building', 'bank', 'key', 'store', 'ruler'][i] || 'building', 'p-ic') + '<strong>' + esc(p.name) + '</strong><small>' + esc(p.tag) + '</small></button>';
    }).join('');
    var cur = D.PRESETS.filter(function (p) { return p.id === sc._presetId; })[0];
    $('#presetDesc').innerHTML = (cur ? '<b>' + esc(cur.name) + '</b> — ' + esc(cur.desc) + ' ' : '') + '<span class="badge warn">참고 예시 시뮬레이션</span>';
    $('#areaPyeong').textContent = '≈ ' + fmtNum(d.pyeong, 1) + '평';
    $('#saleFields').style.display = d.mode === 'auction' ? 'none' : '';
    $('#auctionFields').style.display = d.mode === 'auction' ? '' : 'none';
    var landPerP = d.pyeong > 0 ? d.landTotal / d.pyeong : 0;
    $('#studioCalc').innerHTML = '<div class="calc-grid">' +
      '<div class="cg-item"><span>대지면적</span><b>' + fmtNum(d.area, 0) + '㎡ (' + fmtNum(d.pyeong, 1) + '평)</b></div>' +
      '<div class="cg-item"><span>건축면적 (건폐율 ' + fmtNum(d.bcr, 0) + '%)</span><b>' + fmtNum(d.bldgArea, 0) + '㎡</b></div>' +
      '<div class="cg-item"><span>법정 연면적 (용적률 ' + fmtNum(d.far, 0) + '%)</span><b>' + fmtNum(d.gfaAuto, 0) + '㎡</b></div>' +
      '<div class="cg-item"><span>계획 연면적</span><b>' + fmtNum(d.gfa, 0) + '㎡ (' + fmtNum(d.gfaPyeong, 0) + '평)</b></div>' +
      '<div class="cg-item"><span>토지비 총액 (취득세·부대비 포함)</span><b>' + fmtEok(d.landTotal) + '</b></div>' +
      '<div class="cg-item"><span>평당 토지비</span><b>' + fmtNum(landPerP, 0) + '만원/평</b></div>' +
      '<div class="cg-item"><span>공사비 (평당 ' + fmtNum(d.constrPerPyeong, 0) + '만원)</span><b>' + fmtEok(d.constr) + '</b></div>' +
      '<div class="cg-item"><span>설계·감리·예비비·기타</span><b>' + fmtEok(d.design + d.contingency + d.other) + '</b></div></div>' +
      '<p class="hint" style="margin-top:8px">취득세 등 ' + fmtEok(d.acqTax) + (d.broker ? ' · 중개보수 ' + fmtEok(d.broker) : '') + (d.eviction ? ' · 명도·인도비 ' + fmtEok(d.eviction) : '') + (d.arrears ? ' · 체납 승계 ' + fmtEok(d.arrears) : '') + ' — 세율·요율은 [입력값] 기준의 참고 계산입니다.</p>';

    /* 타임라인 */
    var totalM = Math.max(1, m.cEnd + Math.max(m.post, 1));
    var parts = [
      { cls: 'tl-prep', label: '준비', len: m.prep },
      { cls: 'tl-permit', label: '인허가', len: m.permit },
      { cls: 'tl-build', label: '공사 (착공·본PF)', len: m.build },
      { cls: 'tl-post', label: '준공 후 정리', len: Math.max(m.post, 1) }
    ].filter(function (p) { return p.len > 0; });
    var barHtml = parts.map(function (p) { return '<div class="tl-seg ' + p.cls + '" style="flex:' + p.len + ' 1 0;min-width:34px">' + p.label + '<small>' + p.len + '개월</small></div>'; }).join('');
    var saleLen = m.strategy === 'sale' ? Math.max(1, m.saleMonths) : 0;
    var sub = '';
    if (m.strategy === 'sale') {
      sub = '<div class="tl-bar" style="min-height:30px;margin-top:6px;background:rgba(58,46,224,.06)">' +
        '<div style="flex:' + Math.max(0, m.cStart) + ' 1 0;min-width:6px"></div>' +
        '<div class="tl-seg tl-sale" style="flex:' + Math.max(1, m.saleMonths) + ' 1 0;min-width:34px">분양·수납<small>' + Math.max(1, m.saleMonths) + '개월</small></div>' +
        '<div style="flex:' + Math.max(0, totalM - m.cStart - Math.max(1, m.saleMonths)) + ' 1 0;min-width:2px"></div></div>';
    } else {
      sub = '<div class="tl-bar" style="min-height:30px;margin-top:6px;background:rgba(58,46,224,.06)">' +
        '<div style="flex:' + Math.max(0, m.cEnd) + ' 1 0;min-width:6px"></div>' +
        '<div class="tl-seg tl-post" style="flex:' + Math.max(1, m.exitMonth - m.cEnd) + ' 1 0;min-width:34px">' + (m.strategy === 'refi' ? '운영→리파이낸싱→매각' : '임대 운영→매각') + '<small>' + Math.max(1, m.exitMonth - m.cEnd) + '개월</small></div>' +
        '<div style="flex:1 1 0;min-width:2px"></div></div>';
    }
    $('#timelineViz').innerHTML = '<div class="timeline"><div class="tl-bar">' + barHtml + '</div>' + sub +
      '<div class="tl-marks"><span>M0 시작</span><span>M' + m.cStart + ' 착공 · 본PF 전환</span><span>M' + m.cEnd + ' 준공</span><span>전체 ' + m.N + '개월</span></div></div>';
  }

  function renderReg(sc, m, judge) {
    $('#regScenario').innerHTML = '<div class="calc-grid">' +
      '<div class="cg-item"><span>사업명</span><b>' + esc(sc.name) + '</b></div>' +
      '<div class="cg-item"><span>총사업비</span><b>' + fmtEok(m.totalCost) + '</b></div>' +
      '<div class="cg-item"><span>자기자본 (실제 투입)</span><b>' + fmtEok(m.eqUsed) + '</b></div>' +
      '<div class="cg-item"><span>자기자본비율</span><b>' + fmtNum(m.equityRatio, 1) + '%</b></div>' +
      '<div class="cg-item"><span>적용 용도 구분</span><b>' + (sc.useType === 'nonres' ? '비주거 (상가·근생 등)' : sc.useType === 'lh' ? 'LH 시행·매입약정형' : '주거 70%↑') + '</b></div>' +
      '<div class="cg-item"><span>지역</span><b>' + (sc.region === 'capital' ? '서울·수도권 (분양률 80%)' : '비수도권 (분양률 70%)') + '</b></div></div>' +
      '<p class="hint">아래 판정의 자기자본비율은 [현금흐름]의 자기자본·총사업비에서 자동 계산됩니다. 자기자본을 바꾸면 판정이 즉시 갱신됩니다.</p>';

    var stat = function (label, val, sub, cls) { return '<div class="sum-item">' + ic(cls || 'info') + '<div><strong>' + label + '</strong><span>' + val + (sub ? ' · ' + sub : '') + '</span></div></div>'; };
    var verdictBox = '<div class="card" style="border-left:6px solid ' + (judge.badge === 'ok' ? '#12b886' : judge.badge === 'bad' ? '#ff5d7a' : '#f7a325') + '">' +
      '<div class="card-head"><h3>' + ic('scale') + ' 종합 판정 <span style="margin-left:8px">' + badge(esc(judge.verdict), judge.badge) + '</span></h3><span class="card-sub">' + judge.year + '년 취급 · ' + judge.lenderLabel + ' · ' + (judge.useType === 'nonres' ? '비주거' : '주거 70%↑') + ' · 자기자본비율 ' + fmtNum(judge.ratio, 1) + '%</span></div>' +
      '<div class="sum-grid">' +
      stat('법정 최소 자기자본비율 (양호 A 기준)', judge.eqA != null ? judge.eqA + '% · 최소 ' + fmtEok(judge.minEquityAmt) : (judge.preRule ? '2026년 미적용 (2027년 시행 전)' : '2027~2028년 유예 (2029년 5%부터)'), null, 'target') +
      stat('현재 자기자본비율', fmtNum(judge.ratio, 1) + '%', '총사업비 ' + fmtEok(judge.totalCost) + ' · 자기자본 ' + fmtEok(m.eqUsed), 'coin') +
      stat('부족분', judge.eqA == null ? '해당 없음' : (judge.shortagePp > 0 ? fmtNum(judge.shortagePp, 1) + '%p · ' + fmtEok(judge.shortageAmt) + ' 부족' : '충족 ✓ 여유 ' + fmtNum(judge.ratio - judge.eqA, 1) + '%p'), null, judge.shortagePp > 0 ? 'warn' : 'check') +
      stat('은행·증권 위험가중치 (완화 기준 ' + (judge.rwThr != null ? judge.rwThr + '%' : '미적용') + ')', judge.rw + '%', judge.rwThr == null ? '차등화 미적용(기본 150%)' : (judge.rwEnabled ? '자기자본 기준 충족' : '자기자본 기준 미달'), 'bank') +
      stat('충당금 등급 (사업성 평가 추정)', esc(judge.gradeLabel), judge.grade != null ? 'PF 사업성평가 → ' + esc(judge.provision) + ' 매칭' : null, 'lock') +
      stat('분양률 요건 (' + (sc.region === 'capital' ? '수도권 80%' : '비수도권 70%') + ')', fmtNum(judge.saleRate, 0) + '% · ' + (judge.saleOK ? '충족 ✓' : '미달 ✗ (' + fmtNum(Math.max(0, judge.saleMin - judge.saleRate), 1) + '%p 부족)'), null, judge.saleOK ? 'check' : 'warn') +
      '</div>' +
      (judge.notes.length ? '<ul class="fact-list" style="margin-top:12px">' + judge.notes.map(function (nt) { return '<li>' + esc(nt) + '</li>'; }).join('') + '</ul>' : '') +
      (judge.rwNote ? '<p class="hint">※ ' + esc(judge.rwNote) + '</p>' : '') +
      '</div>';
    $('#regOut').innerHTML = verdictBox;

    /* 연도별 일정표 */
    var years = D.REG.YEARS.slice(1); // 2027..2032
    function cell(v, hl) { return '<td' + (hl ? ' class="row-hl"' : '') + ' style="text-align:center;font-weight:900' + (v == null ? ';color:#9aa1c4' : '') + '">' + (v == null ? '—' : v + '%') + '</td>'; }
    function row(label, obj, hlKey) {
      return '<tr><td class="l">' + label + '</td>' + years.map(function (y) { return cell(obj[y], y === judge.year); }).join('') + '</tr>';
    }
    var d1 = function (o) { return o; };
    var tbl = '<div class="table-wrap"><table><thead><tr><th class="l">구분 (최소 자기자본비율)</th>' + years.map(function (y) { return '<th style="text-align:center;' + (y === judge.year ? 'background:rgba(58,46,224,.22);color:#1a138a' : '') + '">' + y + (y === judge.year ? ' ◀' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      row('비주거 · 건전성·충당금 / 대출취급', D.REG.EQUITY_A.nonres) +
      row('주거 · 건전성·충당금 / 대출취급', D.REG.EQUITY_A.res) +
      row('비주거 · 위험가중치 완화 기준', D.REG.RW_THRESHOLD.nonres) +
      row('주거 · 위험가중치 완화 기준 (은행·증권)', D.REG.RW_THRESHOLD.res_bank) +
      row('주거 · 위험가중치 완화 기준 (저축·여전·상호·새마을)', D.REG.RW_THRESHOLD.res_nonbank) +
      '</tbody></table><div class="tbl-note">— 표시는 해당 연도 미적용(유예 또는 시행 전). 2026년은 제도 시행 전(준비기간)입니다. 위험가중치 완화: 자기자본 기준 충족 & 분양률 충족 시 100% · 자기자본 충족/분양률 미달 120% · 자기자본 미달/분양률 충족 130% · 둘 다 미달 150%(은행·저축·여전 기본 150%).</div></div>';
    $('#regTables').innerHTML = tbl;
    $('#regFacts').innerHTML = D.REG.FACT_BULLETS.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
    $('#regDisclaimer').textContent = '※ ' + D.REG.DISCLAIMER;
  }

  function renderCashflow(sc, m) {
    var d = m.derived;
    $('#cfKpis').innerHTML =
      kpi('총사업비', fmtEok(m.totalCost), fmtMan(m.totalCost) + '만원', 'k-royal') +
      kpi('총 금융비용', fmtEok(m.totalInterest + m.totalFees), '이자 ' + fmtEok(m.totalInterest) + ' · 수수료 ' + fmtEok(m.totalFees), 'k-coral') +
      kpi('브릿지 최대잔액', fmtEok(m.maxBridge), '한도 ' + fmtEok(m.bridgeLimit), 'k-violet') +
      kpi('본PF 최대잔액', fmtEok(m.maxPf), '한도 ' + fmtEok(m.pfLimit), 'k-royal') +
      kpi('피크 자금 소요', fmtEok(m.peakFunding), '자기자본+차입 최대 동원', 'k-gold') +
      kpi('추가 자기자본(부족)', fmtEok(m.eqShort), m.eqShort > 1 ? '자금조달 부족 — 증액 필요' : '부족 없음 ✓', m.eqShort > 1 ? 'k-coral v-bad' : 'k-emerald');
    $('#cfChart').innerHTML = buildCfChart(m);

    var head = '<tr><th class="l">월</th><th class="l">단계</th><th>토지비</th><th>공사비</th><th>설계·기타</th><th>분양비</th><th>이자</th><th>수수료</th><th>유입(수입)</th><th>브릿지 잔액</th><th>본PF 잔액</th><th>자기자본 누계</th><th>누적 순현금</th></tr>';
    var rows = ''; var eqCum = 0;
    for (var i = 0; i < m.N; i++) {
      eqCum += m.eqInject[i];
      var soft = m.outSoft[i] + m.outOther[i] + m.outExit[i];
      var cls = m.inflow[i] > 0 ? ' class="row-hl"' : (m.cumArr[i] < 0 ? '' : '');
      rows += '<tr' + cls + '><td class="l">M' + i + '</td><td class="l">' + m.phases[i] + '</td><td>' + (m.outLand[i] ? fmtMan(m.outLand[i]) : '') + '</td><td>' + (m.outCon[i] ? fmtMan(m.outCon[i]) : '') + '</td><td>' + (soft ? fmtMan(soft) : '') + '</td><td>' + (m.outSell[i] ? fmtMan(m.outSell[i]) : '') + '</td><td>' + (m.interestArr[i] ? fmtMan(m.interestArr[i]) : '') + '</td><td>' + (m.feeArr[i] ? fmtMan(m.feeArr[i]) : '') + '</td><td style="color:#06724f">' + (m.inflow[i] + m.dist[i] ? fmtMan(m.inflow[i] + m.dist[i]) : '') + '</td><td>' + (m.bridgeArr[i] ? fmtMan(m.bridgeArr[i]) : '') + '</td><td>' + (m.pfArr[i] + m.refiArr[i] ? fmtMan(m.pfArr[i] + m.refiArr[i]) : '') + '</td><td>' + fmtMan(eqCum) + '</td><td style="color:' + (m.cumArr[i] < 0 ? '#c81e4e' : '#06724f') + '">' + fmtMan(m.cumArr[i]) + '</td></tr>';
    }
    var tot = '<tr class="row-total"><td class="l">합계</td><td class="l">' + m.strategy + '</td><td>' + fmtMan(sum(m.outLand)) + '</td><td>' + fmtMan(sum(m.outCon)) + '</td><td>' + fmtMan(sum(m.outSoft) + sum(m.outOther) + sum(m.outExit)) + '</td><td>' + fmtMan(sum(m.outSell)) + '</td><td>' + fmtMan(m.totalInterest) + '</td><td>' + fmtMan(m.totalFees) + '</td><td>' + fmtMan(m.totalRevenue) + '</td><td colspan="3" class="l">총 자기자본 ' + fmtMan(m.eqUsed) + ' · 회수 ' + fmtMan(m.totalDist) + '</td><td>' + fmtMan(m.profit) + '</td></tr>';
    $('#cfTable').innerHTML = '<table><thead>' + head + '</thead><tbody>' + rows + tot + '</tbody></table><div class="tbl-note">단위: 만원 · 이자·수수료는 발생 월 기준. 자기자본은 부족분(추가 자기자본)을 포함합니다. 유입(수입)은 분양대금·임대수익(NOI)·매각대금입니다.</div>';
  }

  function buildCfChart(m) {
    var N = m.N, W = Math.max(760, Math.min(1360, N * 22 + 130)), H = 300;
    var padL = 56, padR = 16, padT = 16, padB = 34, plotW = W - padL - padR, plotH = H - padT - padB;
    var maxV = 1;
    for (var i = 0; i < N; i++) {
      var o = m.outLand[i] + m.outCon[i] + m.outSoft[i] + m.outOther[i] + m.outExit[i] + m.outSell[i] + m.interestArr[i] + m.feeArr[i];
      maxV = Math.max(maxV, o, m.bridgeArr[i], m.pfArr[i] + m.refiArr[i]);
    }
    maxV *= 1.12;
    var bw = plotW / N;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="월별 사업비와 대출 잔액 차트" preserveAspectRatio="xMidYMid meet">';
    for (var g = 0; g <= 4; g++) {
      var gy = padT + plotH - plotH * g / 4;
      svg += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - padR) + '" y2="' + gy + '" stroke="rgba(58,46,224,.12)" stroke-width="1"/>';
      svg += '<text x="' + (padL - 6) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="10" fill="#5d6696">' + fmtEok(maxV * g / 4) + '</text>';
    }
    function y(v) { return padT + plotH - clamp(v / maxV, 0, 1) * plotH; }
    var step = Math.max(1, Math.ceil(N / 14));
    for (var i2 = 0; i2 < N; i2++) {
      var x = padL + i2 * bw; var w = Math.max(1.6, bw * 0.68);
      var land = m.outLand[i2], con = m.outCon[i2], soft = m.outSoft[i2] + m.outOther[i2] + m.outExit[i2], sell = m.outSell[i2], fin = m.interestArr[i2] + m.feeArr[i2];
      var acc = 0;
      var segs = [[land, '#f7a325', '토지비'], [con, '#5b4bff', '공사비'], [soft, '#2ea8ff', '설계·기타'], [sell, '#0ea5a5', '분양비'], [fin, '#ff5d7a', '이자·수수료']];
      var tip = 'M' + i2 + ' (' + m.phases[i2] + ') 토지 ' + fmtMan(land) + ' · 공사 ' + fmtMan(con) + ' · 기타 ' + fmtMan(soft) + ' · 분양비 ' + fmtMan(sell) + ' · 금융 ' + fmtMan(fin) + ' · 유입 ' + fmtMan(m.inflow[i2]);
      svg += '<g><title>' + esc(tip) + '</title>';
      segs.forEach(function (sg) {
        if (sg[0] <= 0) return;
        var h = sg[0] / maxV * plotH; var yy = padT + plotH - acc - h;
        svg += '<rect x="' + x.toFixed(1) + '" y="' + yy.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(0.6, h).toFixed(1) + '" rx="1.5" fill="' + sg[1] + '" opacity=".9"/>';
        acc += h;
      });
      svg += '</g>';
      if (i2 % step === 0) svg += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="10" fill="#5d6696">M' + i2 + '</text>';
    }
    function poly(arr, color, dash) {
      var pts = [];
      for (var k = 0; k < N; k++) pts.push((padL + (k + 0.5) * bw).toFixed(1) + ',' + y(arr[k]).toFixed(1));
      return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"' + (dash ? ' stroke-dasharray="5 4"' : '') + '/>';
    }
    var pfComb = []; for (var k2 = 0; k2 < N; k2++) pfComb.push(m.pfArr[k2] + m.refiArr[k2]);
    svg += poly(m.bridgeArr, '#8b5cf6'); svg += poly(pfComb, '#1a138a');
    /* phase boundaries */
    [[m.cStart, '착공·본PF'], [m.cEnd, '준공']].forEach(function (b) {
      if (b[0] > 0 && b[0] < N) {
        var bx = padL + b[0] * bw;
        svg += '<line x1="' + bx.toFixed(1) + '" y1="' + padT + '" x2="' + bx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#141a4a" stroke-width="1.2" stroke-dasharray="3 4" opacity=".5"/>';
        svg += '<text x="' + (bx + 4).toFixed(1) + '" y="' + (padT + 11) + '" font-size="10" font-weight="700" fill="#141a4a">' + b[1] + '</text>';
      }
    });
    if (m.strategy === 'refi' && m.refiAt > 0 && m.refiAt < N) { var rx = padL + m.refiAt * bw; svg += '<line x1="' + rx.toFixed(1) + '" y1="' + padT + '" x2="' + rx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#12b886" stroke-width="1.2" stroke-dasharray="3 4"/><text x="' + (rx + 4).toFixed(1) + '" y="' + (padT + 24) + '" font-size="10" font-weight="700" fill="#06724f">리파이낸싱</text>'; }
    if (m.strategy !== 'sale' && m.exitMonth > 0 && m.exitMonth < N) { var ex = padL + m.exitMonth * bw; svg += '<line x1="' + ex.toFixed(1) + '" y1="' + padT + '" x2="' + ex.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#f7a325" stroke-width="1.4" stroke-dasharray="4 3"/><text x="' + (ex - 4).toFixed(1) + '" y="' + (padT + 11) + '" text-anchor="end" font-size="10" font-weight="700" fill="#8a4e00">매각(Exit)</text>'; }
    svg += '</svg>';

    /* 누적 순현금 미니 차트 */
    var H2 = 96, padB2 = 20, plotH2 = H2 - padT - padB2;
    var minC = 0, maxC = 0; for (var c = 0; c < N; c++) { minC = Math.min(minC, m.cumArr[c]); maxC = Math.max(maxC, m.cumArr[c]); }
    var span = Math.max(1, maxC - minC);
    var svg2 = '<svg viewBox="0 0 ' + W + ' ' + H2 + '" role="img" aria-label="누적 순현금 흐름" preserveAspectRatio="xMidYMid meet" style="margin-top:2px">';
    function y2(v) { return padT + (maxC - v) / span * plotH2; }
    var zy = y2(0);
    svg2 += '<line x1="' + padL + '" y1="' + zy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + zy.toFixed(1) + '" stroke="#141a4a" stroke-width="1" stroke-dasharray="3 3" opacity=".45"/>';
    var pts2 = []; for (var c2 = 0; c2 < N; c2++) pts2.push((padL + (c2 + 0.5) * bw).toFixed(1) + ',' + y2(m.cumArr[c2]).toFixed(1));
    svg2 += '<polyline points="' + pts2.join(' ') + '" fill="none" stroke="#12b886" stroke-width="2.6" stroke-linejoin="round"/>';
    svg2 += '<circle cx="' + (padL + (N - 0.5) * bw).toFixed(1) + '" cy="' + y2(m.cumArr[N - 1]).toFixed(1) + '" r="3.6" fill="#12b886"/>';
    svg2 += '<text x="' + (padL - 6) + '" y="' + (padT + 8) + '" text-anchor="end" font-size="9" fill="#5d6696">' + fmtEok(maxC) + '</text>';
    svg2 += '<text x="' + (padL - 6) + '" y="' + (H2 - 4) + '" text-anchor="end" font-size="9" fill="#5d6696">' + fmtEok(minC) + '</text>';
    svg2 += '<text x="' + (padL + 4) + '" y="' + (H2 - 4) + '" font-size="10" fill="#06724f" font-weight="700">누적 순현금 (영업 유입 − 지출) — 0선 돌파 = 누적 손익분기</text>';
    svg2 += '</svg>';
    return svg + svg2;
  }

  function renderReverse(sc, m, rev) {
    var cur = rev.current;
    var head;
    if (cur == null) {
      head = '<div class="gauge-top"><div><div class="gauge-big bad">산출 불가</div><div class="gauge-note">자기자본 회수 현금흐름이 (+)가 되지 않아 IRR을 계산할 수 없습니다. 개발이익 적자 여부를 먼저 확인하세요.</div></div>' + badge('미달 · 자기자본 잠식', 'bad') + '</div>';
    } else {
      var achieved = rev.achieved;
      head = '<div class="gauge-top"><div><div class="gauge-big ' + rateClass(cur) + '">' + fmtPct(cur) + '</div><div class="gauge-note">현재 자기자본 IRR 연환산 (세전) · 목표 30%</div></div>' +
        (achieved ? badge('목표 달성 ✓ +' + fmtNum(cur - 30, 1) + '%p', 'ok') : badge('미달 · ' + fmtNum(30 - cur, 1) + '%p 부족', 'bad')) + '</div>' +
        '<div class="gauge-track" style="margin-top:10px"><div class="gauge-fill" style="width:' + clamp(cur / 60 * 100, 0, 100) + '%"></div><div class="gauge-marker target" style="left:calc(50% - 1px)" title="목표 30%"></div></div>' +
        '<div class="gauge-scale"><span>0%</span><span>15%</span><span>30% 목표</span><span>45%</span><span>60%+</span></div>' +
        '<p class="hint" style="margin-top:8px">' + (achieved ? '이미 30%를 달성했습니다. 아래는 "하나만 조정할 때 필요한 최소 조정폭"이며, 달성 상태에서는 각 레버가 0 또는 조정 불필요로 표시됩니다. 스트레스로 downside를 확인하세요.' : '아래 5가지 레버는 <b>각각 단독으로</b> 30%에 도달하기 위한 최소 조정폭입니다. [이 조정 반영]으로 시나리오에 바로 적용할 수 있습니다.') + '</p>';
    }
    $('#revHead').innerHTML = head;

    var cards = rev.levers.map(function (lv) {
      var canApply = !!(reverseApply[lv.key] || (lv.key === 'money' && (reverseApply.rate || reverseApply.period)));
      var btns = '';
      if (lv.key === 'money') {
        btns += reverseApply.rate ? '<button type="button" class="btn ghost small" data-apply="rate">금리 인하 반영</button> ' : '';
        btns += reverseApply.period ? '<button type="button" class="btn ghost small" data-apply="period">기간 단축 반영</button> ' : '';
      } else if (canApply) {
        btns += '<button type="button" class="btn ghost small" data-apply="' + lv.key + '">이 조정 반영</button>';
      }
      if (!btns) btns = '<span class="hint">반영할 조정값 없음</span>';
      var bigHtml = lv.big2
        ? '<div class="lever-big" style="font-size:1.15rem">' + lv.big + '</div><div class="lever-big" style="font-size:1.15rem;margin-top:2px;color:' + (lv.ok ? '#1a138a' : '#b3123f') + '">' + lv.bigb + '</div>'
        : '<div class="lever-big' + (lv.ok ? '' : ' na') + '">' + lv.big + '</div>';
      return '<div class="lever-card ' + lv.cls + '" data-lever="' + lv.key + '"><div class="lever-head">' + ic(lv.icon) + '<h3>' + lv.num + ' ' + lv.title + '</h3></div><p class="lever-desc">' + lv.desc + '</p>' + bigHtml + '<div class="lever-meta">' + lv.meta + '</div>' + btns + '</div>';
    }).join('');
    $('#revLevers').innerHTML = cards;
  }

  function renderCompare(sc, m) {
    var active = sc.revenue.strategy;
    $('#saleRevFields').style.display = active === 'sale' ? '' : 'none';
    $('#rentRevFields').style.display = active === 'sale' ? 'none' : '';

    var list = [{ key: 'sale', cls: '', title: '① 즉시 분양형', sub: '준공 후 전량 분양' }, { key: 'rent_sell', cls: 'c2', title: '② 5년 보유 임대+매각', sub: '월세 수익 + Cap Rate 매각' }, { key: 'refi', cls: 'c3', title: '③ 임대 안정화 후 리파이낸싱', sub: '장기대출 차환 + Cash-out + 보유 매각' }];
    var models = list.map(function (it) { var c = clone(sc); c.revenue.strategy = it.key; return simulate(c); });
    var cards = list.map(function (it, i) {
      var mm = models[i]; var irr = mm.equityIRR;
      var lines;
      if (it.key === 'sale') {
        lines = [['총 분양수입', fmtEok(mm.totalRevenue)], ['총사업비', fmtEok(mm.totalCost)], ['개발이익', fmtEok(mm.profit)], ['자기자본 배수', mm.eqMultiple != null ? fmtNum(mm.eqMultiple, 2) + '배' : '-'], ['손익분기 분양률', fmtPct(mm.breakEvenSaleRate)], ['PF 상환한계 분양률', fmtPct(mm.repaySaleRate)]];
      } else if (it.key === 'rent_sell') {
        lines = [['연 NOI (임대수익−공실·운영비)', fmtEok(mm.annualNOI)], ['매각가 (Cap Rate 기준)', fmtEok(mm.valExit)], ['총수입 (임대+매각)', fmtEok(mm.totalRevenue)], ['개발이익', fmtEok(mm.profit)], ['DSCR (준공 PF)', mm.dscr != null ? fmtNum(mm.dscr, 2) + '배' : '-'], ['자기자본 배수', mm.eqMultiple != null ? fmtNum(mm.eqMultiple, 2) + '배' : '-']];
      } else {
        lines = [['리파이낸싱 대출액', fmtEok(mm.refiLoan)], ['Cash-out (자기자본 회수)', fmtEok(mm.cashOutRefi)], ['연 NOI', fmtEok(mm.annualNOI)], ['Exit 매각가', fmtEok(mm.valExit)], ['DSCR (리파이낸싱)', mm.dscrRefi != null ? fmtNum(mm.dscrRefi, 2) + '배' : '-'], ['개발이익', fmtEok(mm.profit)]];
      }
      return '<div class="cmp-card ' + it.cls + (it.key === active ? ' active' : '') + '" data-cmp="' + it.key + '">' +
        '<h3>' + it.title + (it.key === active ? ' ' + badge('현재 적용', 'info') : '') + '</h3><div class="card-sub">' + it.sub + '</div>' +
        '<div class="cmp-rate ' + rateClass(irr) + '" style="margin-top:8px">' + (irr == null ? '적자 · 회수 불가' : fmtPct(irr)) + ' <small style="font-size:.72rem;font-weight:800;color:#5d6696">' + (irr == null ? 'IRR 미산출' : '연환산 IRR') + '</small></div>' +
        (irr == null ? badge('개발이익 적자', 'bad') : (irr >= 30 ? badge('30% 달성 ✓', 'ok') : badge('30% 미달', 'bad'))) +
        '<div class="cmp-list">' + lines.map(function (l) { return '<div><span>' + l[0] + '</span><b>' + l[1] + '</b></div>'; }).join('') + '</div>' +
        '<div style="margin-top:10px"><button type="button" class="btn ghost small" data-cmp-apply="' + it.key + '"' + (it.key === active ? ' disabled' : '') + '>' + (it.key === active ? '현재 전략' : '이 전략 적용') + '</button></div></div>';
    }).join('');
    $('#cmpCards').innerHTML = cards;

    var maxIrr = 30; models.forEach(function (mm) { if (mm.equityIRR != null) maxIrr = Math.max(maxIrr, mm.equityIRR); });
    var scaleMax = Math.ceil(maxIrr / 15) * 15 || 60;
    $('#cmpBars').innerHTML = list.map(function (it, i) {
      var irr = models[i].equityIRR; var w = irr == null ? 0 : clamp(irr / scaleMax * 100, 0, 100);
      return '<div class="hbar-row"><div class="bar-label">' + it.title + '</div><div class="hbar-track"><div class="hbar-fill ' + (irr != null && irr >= 30 ? 'good' : irr != null && irr < 0 ? 'bad' : '') + '" style="width:' + w + '%"></div><div class="hbar-target" style="left:' + (30 / scaleMax * 100) + '%" title="30% 목표"></div></div><div class="bar-val">' + fmtPct(irr) + '</div></div>';
    }).join('') + '<p class="hint">세로 표시선 = 목표 30% · 축 최대 ' + scaleMax + '% · 세 전략 모두 같은 사업비·자기자본·금리 가정을 사용합니다.</p>';

    var rowsDef = [
      ['총수입', function (mm) { return fmtEok(mm.totalRevenue); }],
      ['총사업비 (금융비 포함)', function (mm) { return fmtEok(mm.totalCost); }],
      ['개발이익', function (mm) { return fmtEok(mm.profit); }],
      ['자기자본 (실제 투입)', function (mm) { return fmtEok(mm.eqUsed); }],
      ['자기자본 IRR (연환산)', function (mm) { return fmtPct(mm.equityIRR); }],
      ['무차입 사업 IRR', function (mm) { return fmtPct(mm.projectIRR); }],
      ['자기자본 배수', function (mm) { return mm.eqMultiple != null ? fmtNum(mm.eqMultiple, 2) + '배' : '-'; }],
      ['단순 연환산 수익률', function (mm) { return fmtPct(mm.simpleAnnual); }],
      ['DSCR (준공 PF)', function (mm) { return mm.dscr != null ? fmtNum(mm.dscr, 2) + '배' : '-'; }],
      ['매각가치 (Exit)', function (mm) { return mm.strategy === 'sale' ? '-' : fmtEok(mm.valExit); }],
      ['리파이낸싱 Cash-out', function (mm) { return mm.strategy === 'refi' ? fmtEok(mm.cashOutRefi) : '-'; }],
      ['총 금융비용', function (mm) { return fmtEok(mm.totalInterest + mm.totalFees); }],
      ['손익분기 분양률', function (mm) { return fmtPct(mm.breakEvenSaleRate); }]
    ];
    $('#cmpTable').innerHTML = '<table><thead><tr><th class="l">지표</th><th>① 즉시 분양</th><th>② 5년 임대+매각</th><th>③ 리파이낸싱</th></tr></thead><tbody>' +
      rowsDef.map(function (r) { return '<tr><td class="l">' + r[0] + '</td>' + models.map(function (mm) { return '<td>' + r[1](mm) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table><div class="tbl-note">매각가 = 연 NOI ÷ Cap Rate(직접입력 시 우선) × 가치상승률. 리파이낸싱 대출 = 안정화 가치 × LTV. 손익분기·상환한계 분양률은 단순 참고치입니다. 세금(법인세·양도세 등) 미반영.</div>';
  }

  function renderStress(sc, m, stress) {
    var cols = ['기준', '+완만', '+중간', '+심각', '+최악'];
    var lv = stress.levels;
    function colLabel(key, i) {
      var v = lv[key][i];
      if (i === 0) return '기준';
      if (key === 'constr') return '+' + v + '%';
      if (key === 'rate') return '+' + v + '%p';
      if (key === 'delay') return '+' + v + '개월';
      return (sc.revenue.strategy === 'sale' ? '−' : '+') + v + '%p';
    }
    var h = '<table class="heat-table"><thead><tr><th>악화 요인 (행) \\ 단계 (열)</th>' + cols.map(function (c, i) { return '<th>' + c + '<br><small>' + ['기준', '완만', '중간', '심각', '최악'][i] + '</small></th>'; }).join('') + '</tr></thead><tbody>';
    stress.rows.forEach(function (row) {
      h += '<tr><td>' + row.label + '<br><small style="font-weight:600;color:#5d6696">' + row.sub + '</small></td>';
      row.vals.forEach(function (v, i) {
        var cls = i === 0 ? 'c-old ' + heatClass(v.irr) : heatClass(v.irr);
        var txt = v.irr == null ? '—' : fmtNum(v.irr, 1) + '%';
        if (v.profit < 0 && i > 0) txt += ' ⚠';
        h += '<td class="heat ' + cls + '" title="' + row.label + ' ' + colLabel(row.key, i) + ' · 자기자본 IRR ' + (v.irr == null ? '산출불가' : fmtNum(v.irr, 1) + '%') + ' · 개발이익 ' + fmtEok(v.profit) + '"><div>' + txt + '</div><small style="font-weight:700;opacity:.85">' + colLabel(row.key, i) + '</small></td>';
      });
      h += '</tr>';
    });
    h += '</tbody></table><div class="tbl-note">셀 값 = 자기자본 IRR 연환산(%) · ⚠ = 개발이익 적자(자기자본 잠식) · 기준 열(흐리게) = 현재 시나리오 ' + fmtPct(stress.base.irr) + '</div>';
    $('#stressMatrix').innerHTML = h;

    var delayTxt = stress.delayMax >= 60 ? '60개월 이상' : '+' + stress.delayMax + '개월';
    var vacLabel = sc.revenue.strategy === 'sale' ? '미분양(분양률 하락) 한계' : '공실률 상승 한계';
    var vacTxt = sc.revenue.strategy === 'sale' ? '분양률 ' + fmtNum(stress.vacMax, 0) + '%p 하락까지 손익분기 (현재 ' + fmtNum(n(sc.revenue.saleRate), 0) + '%)' : '공실률 추가 +' + fmtNum(stress.vacMax, 0) + '%p까지 손익분기 (현재 ' + fmtNum(n(sc.revenue.vacancyPct), 0) + '%)';
    $('#stressSummary').innerHTML = '<div class="sum-grid">' +
      '<div class="sum-item">' + ic('clock') + '<div><strong>손익분기까지 버틸 수 있는 지연: ' + delayTxt + '</strong><span>공사기간을 늘렸을 때 개발이익이 0 이상을 유지하는 최대 개월 수입니다. IRR 0% 미만 전환은 ' + (stress.zeroIrrDelay != null ? '+' + stress.zeroIrrDelay + '개월' : '탐색 범위 내 없음') + '.</span></div></div>' +
      '<div class="sum-item">' + ic('building') + '<div><strong>공사비 손익분기 상승률: +' + stress.constrMax + '%</strong><span>평당 공사비가 이보다 더 오르면 개발이익이 적자로 전환됩니다.</span></div></div>' +
      '<div class="sum-item">' + ic('bank') + '<div><strong>금리 손익분기 상승폭: +' + fmtNum(stress.rateMax, 2) + '%p</strong><span>브릿지·본PF 금리가 이보다 더 오르면 적자 전환.</span></div></div>' +
      '<div class="sum-item">' + ic('store') + '<div><strong>' + vacLabel + ': ' + vacTxt + '</strong><span>이 한계를 넘으면 자기자본 잠식 구간에 들어갑니다.</span></div></div>' +
      '<div class="sum-item">' + ic('stress') + '<div><strong>최악 셀 자기자본 IRR: ' + fmtPct(stress.worstIrr) + '</strong><span>4×5 매트릭스 16개 스트레스 셀 중 가장 낮은 자기자본 IRR입니다.</span></div></div>' +
      '<div class="sum-item">' + ic('warn') + '<div><strong>적자 셀 ' + stress.negCount + '개 / 16개</strong><span>' + (stress.negCount > 0 ? '악화 시 자기자본 잠식 구간이 존재합니다. 대주 심사에서 Buffer·추가 자기자본 계획을 준비하세요.' : '기준 가정에서는 16개 스트레스 셀 모두 개발이익 흑자를 유지합니다.') + '</span></div></div>' +
      '</div>';
  }

  function renderWaterfall(sc, m, wf) {
    function seg(cls, v) { var w = wf.pool > 0 ? clamp(v / wf.pool * 100, 0, 100) : 0; return '<div class="wf-seg ' + cls + '" style="width:' + w + '%" title="' + fmtEok(v) + '">' + (w > 7 ? fmtEok(v) : '') + '</div>'; }
    var pmBase = wf.steps[0].amt, invPref = wf.steps[1].amt, invPrin = wf.steps[2].amt, landVal = wf.steps[3].amt, landPref = wf.steps[4].amt, success = wf.steps[5].amt, resid = wf.steps[6].amt;
    var html = '<div class="card"><div class="card-head"><h3>' + ic('layers') + ' 분배 워터폴 (분배 재원 ' + fmtEok(wf.pool) + ')</h3><span class="card-sub">분배 재원 = 개발이익 + 출자원금·토지가치 반환분 · 세전</span></div>' +
      '<div class="wf-top">' +
      kpi('PM 총괄 수수료', fmtEok(wf.pmTotal), '총사업비 대비 ' + fmtNum(wf.pmRateOfCost, 2) + '%', 'k-violet') +
      kpi('개발이익 (PM 수수료 차감 전)', fmtEok(wf.devProfitPre), 'PM 차감 후 ' + fmtEok(wf.netProfit), wf.devProfitPre >= 0 ? 'k-emerald' : 'k-coral') +
      kpi('분배 재원', fmtEok(wf.pool), '출자원금 반환분 포함', 'k-gold') +
      kpi('시행사 몫 (잔여이익 ' + fmtNum(wf.devShare, 1) + '%)', fmtEok(wf.tot.dev), 'PM사 ' + fmtEok(wf.tot.pm) + ' · 투자자 ' + fmtEok(wf.tot.investor) + ' · 지주 ' + fmtEok(wf.tot.landlord), 'k-royal') +
      '</div>' +
      '<div class="wf-stack">' + seg('wf-1', pmBase) + seg('wf-2', invPref + invPrin) + seg('wf-3', landVal + landPref) + seg('wf-4', success) + seg('wf-5', resid) + '</div>' +
      '<div class="wf-legend"><span><i class="wf-1" style="background:#3a2ee0"></i>PM 기본수수료</span><span><i style="background:#8b5cf6"></i>투자자 우선수익+원금</span><span><i style="background:#f7a325"></i>지주 토지가치+우선수익</span><span><i style="background:#12b886"></i>PM 성과보수</span><span><i style="background:#ff5d7a"></i>잔여이익(시행사·투자자·지주)</span></div>' +
      '<div class="table-wrap"><table><thead><tr><th class="l">단계</th><th class="l">산정 근거</th><th>배분액</th><th class="l">귀속</th><th>부족/미지급</th></tr></thead><tbody>' +
      wf.steps.map(function (st) {
        var who = st.parts.map(function (p) { return (p.who || p) + ' ' + fmtEok(p.amt); }).join(' · ');
        return '<tr><td class="l"><b>' + st.name + '</b></td><td class="l" style="white-space:normal;min-width:180px">' + esc(st.detail) + '</td><td>' + fmtEok(st.amt) + '</td><td class="l">' + who + '</td><td>' + (st.short > 0 ? '<span style="color:#c81e4e">' + fmtEok(st.short) + '</span>' : '—') + '</td></tr>';
      }).join('') +
      '<tr class="row-total"><td class="l">합계</td><td class="l">분배 재원 ' + fmtEok(wf.pool) + '</td><td>' + fmtEok(wf.pool - Math.max(0, wf.tot.shortfall)) + '</td><td class="l">시행사 ' + fmtEok(wf.tot.dev) + ' · PM사 ' + fmtEok(wf.tot.pm) + ' · 투자자 ' + fmtEok(wf.tot.investor) + ' · 지주 ' + fmtEok(wf.tot.landlord) + '</td><td>' + (wf.tot.shortfall > 0 ? '<span style="color:#c81e4e">' + fmtEok(wf.tot.shortfall) + '</span>' : '—') + '</td></tr>' +
      '</tbody></table><div class="tbl-note">' + (wf.devProfitPre < 0 ? '⚠ 개발이익이 적자입니다 — 분배 재원이 출자원금 반환에도 못 미쳐 일부 단계가 미지급됩니다. ' : '') + '지주공동개발 ' + (wf.landlordOn ? '적용(토지 현물출자 ' + fmtEok(wf.landVal) + ')' : '미적용(일반 매매)') + ' · 공동투자자 출자 ' + fmtEok(wf.investor) + ' · 기간 ' + fmtNum(wf.months, 1) + '년 기준 단리 우선수익. 세금·수수료 별도.</div></div>';
    $('#wfOut').innerHTML = html;
  }

  var CHECK_STATUS = [{ id: 'todo', label: '미확인' }, { id: 'doing', label: '검토중' }, { id: 'done', label: '완료' }, { id: 'na', label: '해당없음' }];
  function renderIM(sc, m, judge, stress, wf) {
    var ck = sc.im.checklist || {};
    $('#imChecklist').innerHTML = D.CHECKLIST.map(function (c, i) {
      var r = ck[c.id] || { status: 'todo', memo: '' };
      return '<div class="form-row" style="align-items:center;border-bottom:1px dashed rgba(58,46,224,.12);padding-bottom:8px">' +
        '<div style="flex:1 1 320px;min-width:0"><b style="font-size:.86rem">' + (i + 1) + '. ' + esc(c.title) + '</b><div class="hint" style="margin-top:2px">' + esc(c.hint) + '</div></div>' +
        '<label class="field" style="min-width:110px"><span>상태</span><select data-im-id="' + c.id + '" data-im-field="status">' + CHECK_STATUS.map(function (s) { return '<option value="' + s.id + '"' + (r.status === s.id ? ' selected' : '') + '>' + s.label + '</option>'; }).join('') + '</select></label>' +
        '<label class="field" style="flex:1 1 200px"><span>메모</span><input type="text" data-im-id="' + c.id + '" data-im-field="memo" value="' + esc(r.memo || '') + '" placeholder="확인일·담당·비고"></label>' +
        '</div>';
    }).join('');

    var stMap = { done: ['○ 완료', 'st-ok'], doing: ['△ 검토중', 'st-wait'], todo: ['✕ 미확인', 'st-no'], na: ['— 해당없음', 'st-wait'] };
    var doneCnt = D.CHECKLIST.filter(function (c) { return (ck[c.id] || {}).status === 'done'; }).length;
    var today = new Date();
    var dateStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    var stratLabel = { sale: '① 즉시 분양형', rent_sell: '② 5년 보유 임대+매각형', refi: '③ 임대 안정화 후 리파이낸싱형' }[m.strategy];

    var imHtml = '<h2>사업성 검토 요약서 (IM Summary)</h2><div class="im-sub">⚗️ PM 연금술사 v1.0 — 대주(은행) 심사·PM 전 과정 요약 · 참고용 시뮬레이션(세전)</div>' +
      '<div class="im-meta">' +
      '<div><b>사업명</b>' + esc(sc.name || '-') + '</div><div><b>위치 (참고)</b>' + esc(sc.im.location || '-') + '</div>' +
      '<div><b>대주 (금융기관)</b>' + esc(sc.im.lenderName || '-') + '</div><div><b>작성일 · 버전</b>' + dateStr + ' · v1.0</div>' +
      '</div>' +
      '<div class="im-sec"><h4>1. 사업 개요</h4><div class="im-kv">' +
      imkv('취득 방식', m.derived.mode === 'auction' ? '경매 낙찰' : '일반 매매') + imkv('대지면적', fmtNum(m.derived.area, 0) + '㎡ (' + fmtNum(m.derived.pyeong, 1) + '평)') + imkv('용도지역', sc.zone) +
      imkv('건폐율 / 용적률', fmtNum(m.derived.bcr, 0) + '% / ' + fmtNum(m.derived.far, 0) + '%') + imkv('계획 연면적', fmtNum(m.derived.gfa, 0) + '㎡ (' + fmtNum(m.derived.gfaPyeong, 0) + '평)') + imkv('평당 공사비', fmtNum(m.derived.constrPerPyeong, 0) + '만원/평') +
      imkv('사업기간', '총 ' + m.N + '개월 (착공 M' + m.cStart + ' · 준공 M' + m.cEnd + ')') + imkv('토지비 총액', fmtEok(m.derived.landTotal)) + imkv('출구 전략', stratLabel) +
      '</div></div>' +
      '<div class="im-sec"><h4>2. 2026 PF 자기자본 규제 충족</h4><div class="im-kv">' +
      imkv('용도 구분', judge.useType === 'nonres' ? '비주거' : '주거 70%↑') + imkv('취급 연도 · 업권', judge.year + '년 · ' + judge.lenderLabel) + imkv('자기자본비율', fmtNum(judge.ratio, 1) + '% (기준 ' + (judge.eqA != null ? judge.eqA + '%' : '미적용') + ')') +
      imkv('판정', judge.verdict) + imkv('위험가중치', judge.rw + '% (완화 기준 ' + (judge.rwThr != null ? judge.rwThr + '%' : '미적용') + ')') + imkv('충당금 등급', judge.gradeLabel) +
      imkv('분양률', fmtNum(judge.saleRate, 0) + '% (기준 ' + judge.saleMin + '% · ' + (judge.saleOK ? '충족' : '미달') + ')') + imkv('예외 검토', judge.exception === 'none' ? '해당 없음' : (judge.exception === 'public' ? 'HUG·HF 공적보증' : 'LH 시행·매입약정')) + imkv('부족 자기자본', judge.shortagePp > 0 ? fmtNum(judge.shortagePp, 1) + '%p (' + fmtEok(judge.shortageAmt) + ')' : '없음') +
      '</div></div>' +
      '<div class="im-sec"><h4>3. 자금조달 · 상환계획</h4><div class="im-kv">' +
      imkv('총사업비', fmtEok(m.totalCost)) + imkv('자기자본 (비율)', fmtEok(m.eqUsed) + ' (' + fmtNum(m.equityRatio, 1) + '%)') + imkv('브릿지론 한도 · 최대잔액', fmtEok(m.bridgeLimit) + ' · ' + fmtEok(m.maxBridge)) +
      imkv('본PF 한도 · 최대잔액', fmtEok(m.pfLimit) + ' · ' + fmtEok(m.maxPf)) + imkv('피크 자금 소요', fmtEok(m.peakFunding)) + imkv('금융비용 (이자+수수료)', fmtEok(m.totalInterest + m.totalFees)) +
      imkv('총수입', fmtEok(m.totalRevenue)) + imkv('개발이익 (세전)', fmtEok(m.profit)) + imkv('추가 자기자본 필요', m.eqShort > 1 ? fmtEok(m.eqShort) : '없음') +
      '</div></div>' +
      '<div class="im-sec"><h4>4. 수익성 · Exit</h4><div class="im-kv">' +
      imkv('자기자본 IRR (연환산)', fmtPct(m.equityIRR) + (m.equityIRR != null && m.equityIRR >= 30 ? ' ✓ 30% 달성' : ' ✗ 30% 미달')) + imkv('무차입 사업 IRR', fmtPct(m.projectIRR)) + imkv('자기자본 배수', m.eqMultiple != null ? fmtNum(m.eqMultiple, 2) + '배' : '-') +
      imkv('단순 연환산 수익률', fmtPct(m.simpleAnnual)) + imkv('손익분기 분양률', fmtPct(m.breakEvenSaleRate)) + imkv(m.strategy === 'sale' ? 'PF 상환한계 분양률' : 'DSCR / 매각가치', m.strategy === 'sale' ? fmtPct(m.repaySaleRate) : ((m.dscr != null ? fmtNum(m.dscr, 2) + '배' : '-') + ' / ' + fmtEok(m.valExit))) +
      '</div></div>' +
      '<div class="im-sec"><h4>5. 리스크 · 스트레스 테스트 요약</h4><div class="im-kv">' +
      imkv('최악 셀 자기자본 IRR', fmtPct(stress.worstIrr)) + imkv('적자 셀', stress.negCount + ' / 16개') + imkv('손익분기 지연 한계', '+' + stress.delayMax + '개월') +
      imkv('공사비 손익분기', '+' + stress.constrMax + '%') + imkv('금리 손익분기', '+' + fmtNum(stress.rateMax, 2) + '%p') + imkv(sc.revenue.strategy === 'sale' ? '미분양 한계' : '공실 한계', (sc.revenue.strategy === 'sale' ? '분양률 −' : '공실 +') + fmtNum(stress.vacMax, 0) + '%p') +
      '</div></div>' +
      '<div class="im-sec"><h4>6. 인허가 · 책임준공 · 신탁 10대 체크리스트 (' + doneCnt + '/10 완료)</h4>' +
      '<table class="im-check"><thead><tr><th style="width:28px">#</th><th>점검 항목</th><th style="width:68px">상태</th><th>메모</th></tr></thead><tbody>' +
      D.CHECKLIST.map(function (c, i) { var r = ck[c.id] || { status: 'todo', memo: '' }; var sm = stMap[r.status] || stMap.todo; return '<tr><td>' + (i + 1) + '</td><td>' + esc(c.title) + '</td><td class="st ' + sm[1] + '">' + sm[0] + '</td><td>' + esc(r.memo || '') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<div class="im-foot">※ 본 요약서는 정적 웹앱(PM 연금술사 v1.0)에서 사용자 입력 가정치와 참고 예시 프리셋으로 생성한 세전 시뮬레이션입니다. 실시간 등기·건축HUB·금리 API 미연동, 세금·법률 자문 아님. 2026 PF 규제 판정은 2026-10-13 금융위·국토부 발표 실행방안 보도자료 기반 단순화 모델이며, 실제 대출·심사 조건은 대주(금융회사)와 최신 규정에 따라 확인해야 합니다.</div>';
    $('#imDoc').innerHTML = imHtml;
  }
  function imkv(k, v) { return '<div><span>' + k + '</span><b>' + v + '</b></div>'; }

  function imPlainText() {
    var d = $('#imDoc');
    if (!d) return '';
    return d.innerText.replace(/\n{3,}/g, '\n\n').trim();
  }

  function renderAbout(sc, m) {
    var tbl = '<table><thead><tr>' + D.COMPARE_HEAD.map(function (h, i) { return '<th' + (i === 0 || i === 5 ? ' class="l"' : '') + (i === 5 ? ' style="background:rgba(58,46,224,.2);color:#1a138a"' : '') + '>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      D.COMPARE_ROWS.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i === 0 || i === 5 ? ' class="l"' : '') + (i === 5 ? ' style="background:rgba(58,46,224,.07);font-weight:800;white-space:normal;min-width:220px"' : ' style="white-space:normal;min-width:150px"') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table><div class="tbl-note">경쟁사 실명 0건 — 일반 카테고리 기준 비교이며, 각 카테고리의 실제 기능·요금은 제품마다 다릅니다.</div>';
    $('#compareTable').innerHTML = tbl;
    $('#limitList').innerHTML = D.LIMITS.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('');
    renderSaved();
  }

  function renderSaved() {
    var el = $('#savedList'); if (!el) return;
    if (!state.saved.length) { el.innerHTML = '<div class="empty-note">아직 저장된 시나리오가 없습니다. 위에 이름을 적고 [현재 시나리오 저장]을 눌러 보세요. (최대 ' + D.MAX_SAVED + '개 · localStorage)</div>'; return; }
    el.innerHTML = state.saved.map(function (s, i) {
      var dt = (s.savedAt || '').replace('T', ' ').slice(0, 16);
      var sc2 = s.scenario || {};
      var extra = (sc2.revenue ? ({ sale: '즉시 분양', rent_sell: '임대+매각', refi: '리파이낸싱' }[sc2.revenue.strategy] || '') : '') + (sc2.finance ? ' · 자기자본 ' + fmtEok(n(sc2.finance.equity)) : '');
      return '<div class="saved-item"><div><strong>' + esc(s.name || '이름 없음') + '</strong><small>' + esc(dt) + ' · ' + extra + '</small></div><div class="saved-actions"><button type="button" class="btn ghost small" data-saved-load="' + i + '">불러오기</button><button type="button" class="btn ghost small" data-saved-del="' + i + '">삭제</button></div></div>';
    }).join('');
  }

  /* ======================= Master render ======================= */
  function renderAll() {
    var sc = state.scenario;
    var m = simulate(sc);
    var judge = regJudge(sc, m.totalCost, m.equityRatio);
    var stress = computeStress(sc, m);
    var rev = computeReverse(sc, m, judge);
    var wf = computeWaterfall(sc, m);
    cache = { model: m, judge: judge, stress: stress, reverse: rev, wf: wf };

    renderDashboard(sc, m, judge, stress, rev);
    renderStudio(sc, m, m.derived);
    renderReg(sc, m, judge);
    renderCashflow(sc, m);
    renderReverse(sc, m, rev);
    renderCompare(sc, m);
    renderStress(sc, m, stress);
    renderWaterfall(sc, m, wf);
    renderIM(sc, m, judge, stress, wf);
    renderAbout(sc, m);
  }
  function scheduleRender() {
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(function () { renderTimer = null; renderAll(); }, 60);
  }

  /* ======================= Input binding ======================= */
  function writeInputs() {
    var sc = state.scenario;
    $$('[data-bind]').forEach(function (el) {
      var p = el.getAttribute('data-bind'); var v = getPath(sc, p);
      if (el.type === 'checkbox') el.checked = !!v;
      else if (p === 'pm.landlordOn') el.value = v ? 'true' : 'false';
      else el.value = v == null ? '' : v;
    });
    var ry = $('#regYear'), rl = $('#regLender'), re = $('#regException'), rr = $('#regSaleRate');
    if (ry) ry.value = String(sc.reg.year);
    if (rl) rl.value = sc.reg.lender;
    if (re) re.value = sc.reg.exception;
    if (rr) rr.value = sc.reg.saleRate;
    $$('.fs-btn').forEach(function (b) { b.classList.toggle('active', +b.getAttribute('data-size') === +state.ui.fs); });
    document.documentElement.setAttribute('data-fs', String(state.ui.fs || 0));
  }

  function readBind(el) {
    var p = el.getAttribute('data-bind'); var sc = state.scenario;
    var val;
    if (p === 'pm.landlordOn') val = el.value === 'true';
    else if (el.tagName === 'SELECT' && el.type === 'number') val = n(el.value);
    else if (el.type === 'number' || el.type === 'range') val = n(el.value);
    else if (el.tagName === 'SELECT') val = (el.value === 'true' || el.value === 'false') ? (el.value === 'true') : el.value;
    else val = el.value;
    if (p === 'land.taxPct') {
      /* sale·auction 양쪽 필드가 같은 값을 공유 */
      setPath(sc, p, n(val));
    } else setPath(sc, p, val);

    /* 종속 필드 */
    if (p === 'zone') {
      var z = D.ZONES.filter(function (x) { return x.id === val; })[0];
      if (z) { sc.bcr = z.bcr; sc.far = z.far; var b = $('[data-bind="bcr"]'), f = $('[data-bind="far"]'); if (b) b.value = z.bcr; if (f) f.value = z.far; }
    }
    if (p === 'land.bidRate' || p === 'land.appraisal') {
      sc.land.bidPrice = Math.round(n(sc.land.appraisal) * n(sc.land.bidRate) / 100);
      var bp = $('[data-bind="land.bidPrice"]'); if (bp) bp.value = sc.land.bidPrice;
    }
    if (p === 'land.bidPrice') {
      if (n(sc.land.appraisal) > 0) { sc.land.bidRate = Math.round(n(sc.land.bidPrice) / n(sc.land.appraisal) * 1000) / 10; var br = $('[data-bind="land.bidRate"]'); if (br) br.value = sc.land.bidRate; }
    }
    if (p === 'revenue.saleRate') { sc.reg.saleRate = n(val); var rr = $('#regSaleRate'); if (rr) rr.value = sc.reg.saleRate; }
    if (p === 'finance.equity' || p === 'cost.constrPerPyeong' || p === 'revenue.salePerPyeong') sc._presetId = '';
  }

  function loadPreset(id) {
    var p = D.PRESETS.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    state.scenario = normalizeScenario(clone(p.scenario));
    state.scenario._presetId = id;
    writeInputs(); saveState(); renderAll();
    toast('프리셋 「' + p.name + '」을 불러왔습니다 (참고 예시 시뮬레이션)');
  }

  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    if (toast._tm) clearTimeout(toast._tm);
    toast._tm = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }
  function copyText(text, okMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); toast(okMsg || '복사했습니다');
      } catch (e) { toast('복사에 실패했습니다 — 길게 눌러 직접 복사해 주세요'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다'); }).catch(fallback);
    else fallback();
  }
  function download(name, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 300);
  }
  function csvCell(v) { var s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function buildCsv() {
    var m = cache.model; if (!m) return '';
    var lines = [];
    lines.push(['PM 연금술사 v1.0 — 월별 현금흐름 (단위: 만원)'].map(csvCell).join(','));
    lines.push(['사업명', state.scenario.name, '전략', m.strategy, '총사업비', Math.round(m.totalCost), '자기자본 IRR(%)', m.equityIRR == null ? '' : (Math.round(m.equityIRR * 100) / 100)].map(csvCell).join(','));
    lines.push(['월', '단계', '토지비', '공사비', '설계·기타', '분양비', '이자', '수수료', '유입', '브릿지잔액', '본PF잔액', '자기자본투입', '자기자본누계', '누적순현금'].map(csvCell).join(','));
    var eqCum = 0;
    for (var i = 0; i < m.N; i++) {
      eqCum += m.eqInject[i];
      lines.push(['M' + i, m.phases[i], Math.round(m.outLand[i]), Math.round(m.outCon[i]), Math.round(m.outSoft[i] + m.outOther[i] + m.outExit[i]), Math.round(m.outSell[i]), Math.round(m.interestArr[i]), Math.round(m.feeArr[i]), Math.round(m.inflow[i] + m.dist[i]), Math.round(m.bridgeArr[i]), Math.round(m.pfArr[i] + m.refiArr[i]), Math.round(m.eqInject[i]), Math.round(eqCum), Math.round(m.cumArr[i])].map(csvCell).join(','));
    }
    return '\uFEFF' + lines.join('\r\n');
  }

  /* ======================= Events ======================= */
  function bindEvents() {
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (t && t.matches && t.matches('[data-bind]')) {
        readBind(t); saveState(); scheduleRender();
      }
      if (t && t.matches && t.matches('[data-im-id]')) {
        var id = t.getAttribute('data-im-id'), f = t.getAttribute('data-im-field');
        if (!state.scenario.im.checklist[id]) state.scenario.im.checklist[id] = { status: 'todo', memo: '' };
        state.scenario.im.checklist[id][f] = t.value; saveState(); scheduleRender();
      }
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.matches && t.matches('[data-bind]')) { readBind(t); saveState(); scheduleRender(); }
      if (t && t.matches && t.matches('[data-im-id]')) {
        var id = t.getAttribute('data-im-id'), f = t.getAttribute('data-im-field');
        if (!state.scenario.im.checklist[id]) state.scenario.im.checklist[id] = { status: 'todo', memo: '' };
        state.scenario.im.checklist[id][f] = t.value; saveState(); scheduleRender();
      }
    });
    ['#regYear', '#regLender', '#regException'].forEach(function (sel) {
      var el = $(sel); if (!el) return;
      el.addEventListener('change', function () {
        if (sel === '#regYear') state.scenario.reg.year = +el.value;
        if (sel === '#regLender') state.scenario.reg.lender = el.value;
        if (sel === '#regException') state.scenario.reg.exception = el.value;
        saveState(); renderAll();
      });
    });
    var rsr = $('#regSaleRate');
    if (rsr) rsr.addEventListener('input', function () { state.scenario.reg.saleRate = n(rsr.value); saveState(); scheduleRender(); });

    /* 탭 */
    $('#tabbar').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.tab-btn') : null;
      if (b) switchTab(b.getAttribute('data-tab'));
    });
    /* 공통 클릭 위임 */
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var go = t.closest('[data-goto]');
      if (go) { switchTab(go.getAttribute('data-goto')); var nav = $('#tabbar'); if (nav) window.scrollTo({ top: Math.max(0, nav.offsetTop - 64), behavior: 'smooth' }); return; }
      var pb = t.closest('[data-preset]');
      if (pb) { loadPreset(pb.getAttribute('data-preset')); return; }
      var ap = t.closest('[data-apply]');
      if (ap) {
        var k = ap.getAttribute('data-apply');
        var fn = reverseApply[k];
        if (fn) { fn(); writeInputs(); saveState(); renderAll(); toast('역산 조정값을 시나리오에 반영했습니다'); }
        return;
      }
      var ca = t.closest('[data-cmp-apply]');
      if (ca) {
        var st = ca.getAttribute('data-cmp-apply');
        state.scenario.revenue.strategy = st; writeInputs(); saveState(); renderAll(); toast('출구 전략을 변경했습니다: ' + ({ sale: '즉시 분양형', rent_sell: '5년 보유 임대+매각형', refi: '리파이낸싱형' }[st]));
        return;
      }
      var sl = t.closest('[data-saved-load]');
      if (sl) {
        var i = +sl.getAttribute('data-saved-load'); var item = state.saved[i]; if (!item) return;
        state.scenario = normalizeScenario(clone(item.scenario)); writeInputs(); saveState(); renderAll(); toast('저장된 시나리오 「' + (item.name || '') + '」을 불러왔습니다');
        return;
      }
      var sd = t.closest('[data-saved-del]');
      if (sd) {
        var j = +sd.getAttribute('data-saved-del'); var it = state.saved[j]; if (!it) return;
        if (confirm('저장된 시나리오 「' + (it.name || '') + '」을 삭제할까요?')) { state.saved.splice(j, 1); saveSaved(); renderSaved(); toast('삭제했습니다'); }
        return;
      }
      var fsz = t.closest('.fs-btn');
      if (fsz) { state.ui.fs = +fsz.getAttribute('data-size') || 0; saveState(); writeInputs(); return; }
    });

    /* 글자 크기 */
    $$('.fs-btn').forEach(function (b) { b.addEventListener('click', function () { state.ui.fs = +b.getAttribute('data-size') || 0; saveState(); writeInputs(); }); });

    /* 저장소 */
    var btnSave = $('#btnSaveProj');
    if (btnSave) btnSave.addEventListener('click', function () {
      var nameEl = $('#saveName'); var nm = (nameEl && nameEl.value.trim()) || state.scenario.name || '내 시나리오';
      state.saved.unshift({ id: Date.now(), name: nm, savedAt: new Date().toISOString(), scenario: clone(state.scenario) });
      state.saved = state.saved.slice(0, D.MAX_SAVED); saveSaved(); renderSaved();
      if (nameEl) nameEl.value = '';
      toast('「' + nm + '」 저장 완료 (최대 ' + D.MAX_SAVED + '개 · 이 브라우저에만)');
    });
    var btnJson = $('#btnExportJson');
    if (btnJson) btnJson.addEventListener('click', function () {
      var payload = { app: 'PM 연금술사 (PM Alchemist)', version: D.VERSION, exportedAt: new Date().toISOString(), scenario: state.scenario };
      download('pm-alchemist-scenario.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
      toast('시나리오 JSON을 내려받았습니다');
    });
    var imp = $('#importFile');
    if (imp) imp.addEventListener('change', function () {
      var f = imp.files && imp.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var obj = JSON.parse(rd.result); var scn = obj.scenario || obj;
          if (!scn || !scn.land || !scn.finance) throw new Error('형식');
          state.scenario = normalizeScenario(scn); writeInputs(); saveState(); renderAll(); toast('JSON 시나리오를 불러왔습니다');
        } catch (err) { toast('JSON 파일을 읽지 못했습니다 — 이 앱에서 내보낸 파일인지 확인하세요'); }
        imp.value = '';
      };
      rd.readAsText(f, 'utf-8');
    });
    var btnReset = $('#btnReset');
    if (btnReset) btnReset.addEventListener('click', function () { loadPreset(D.PRESETS[0].id); });
    var btnCsv = $('#btnCfCsv');
    if (btnCsv) btnCsv.addEventListener('click', function () { download('pm-alchemist-cashflow.csv', buildCsv(), 'text/csv;charset=utf-8'); toast('월별 현금흐름 CSV를 내려받았습니다'); });

    /* 공유 */
    var btnShare = $('#btnShare');
    if (btnShare) btnShare.addEventListener('click', function () {
      var url = location.href.split('#')[0];
      var data = { title: '⚗️ PM 연금술사 (PM Alchemist) — 부동산 개발 PM·PF 타당성 워크벤치', text: '토지→인허가→브릿지→본PF→시공→분양·임대·매각. 2026 PF 자기자본 규제 판정 + 연 30% 수익 역산기 (무료 오프라인 PWA)', url: url };
      if (navigator.share) { navigator.share(data).then(function () { toast('공유했습니다'); }).catch(function (err) { if (err && err.name === 'AbortError') return; copyText(data.url + ' — ' + data.title, '공유 링크를 복사했습니다'); }); }
      else copyText(data.url + ' — ' + data.title, '공유 링크를 복사했습니다');
    });

    /* IM 인쇄·복사 */
    var btnPrint = $('#btnImPrint');
    if (btnPrint) btnPrint.addEventListener('click', function () {
      document.body.classList.add('printing');
      try { window.print(); } catch (e) {}
      setTimeout(function () { document.body.classList.remove('printing'); }, 800);
    });
    window.addEventListener('beforeprint', function () { document.body.classList.add('printing'); });
    window.addEventListener('afterprint', function () { document.body.classList.remove('printing'); });
    var btnCopy = $('#btnImCopy');
    if (btnCopy) btnCopy.addEventListener('click', function () { copyText(imPlainText(), 'IM 요약 텍스트를 복사했습니다'); });

    /* 키보드 접근성: 탭 화살표 */
    $('#tabbar').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var idx = TABS.findIndex(function (t) { return t.id === state.ui.tab; });
      var next = e.key === 'ArrowRight' ? (idx + 1) % TABS.length : (idx - 1 + TABS.length) % TABS.length;
      switchTab(TABS[next].id); var b = $('#tab-' + TABS[next].id); if (b) b.focus();
    });
  }

  /* ======================= Init ======================= */
  function init() {
    loadState();
    /* 정적 아이콘 채우기 */
    $$('[data-ic]').forEach(function (el) { el.innerHTML = ic(el.getAttribute('data-ic')); });
    var bl = $('#brandLogo'); if (bl) bl.innerHTML = ic('flask');
    var hv = $('#heroVisual'); if (hv) hv.innerHTML = HERO_SVG;
    var he = $('#heroEyebrowIc'); if (he) he.innerHTML = ic('sparkle');
    var hi = $('#honestIc'); if (hi) hi.innerHTML = ic('warn');
    var gi = $('#guideIc'); if (gi) gi.innerHTML = ic('sparkle');
    var si = $('#shareIcon'); if (si) si.innerHTML = ic('share');

    /* select 옵션 */
    var zs = $('#zoneSelect');
    if (zs) zs.innerHTML = D.ZONES.map(function (z) { return '<option value="' + esc(z.id) + '">' + esc(z.label) + '</option>'; }).join('');
    var ry = $('#regYear');
    if (ry) ry.innerHTML = D.REG.YEARS.map(function (y) { return '<option value="' + y + '">' + y + '년' + (y === 2026 ? ' (시행 전)' : '') + '</option>'; }).join('');
    var rl = $('#regLender');
    if (rl) rl.innerHTML = D.REG.LENDERS.map(function (l) { return '<option value="' + l.id + '">' + esc(l.label) + '</option>'; }).join('');

    renderTabs();
    if (!state.scenario._presetId) state.scenario._presetId = D.PRESETS[0].id;
    writeInputs();
    bindEvents();
    renderAll();
    switchTab(state.ui.tab && TABS.some(function (t) { return t.id === state.ui.tab; }) ? state.ui.tab : 'dashboard');

    /* Service Worker */
    if ('serviceWorker' in navigator) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    }
    window.PMAlchemist = { getState: function () { return state; }, getModel: function () { return cache.model; }, getJudge: function () { return cache.judge; }, getStress: function () { return cache.stress; }, getReverse: function () { return cache.reverse; }, simulate: simulate };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
