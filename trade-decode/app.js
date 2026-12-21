/* 상권해독 (TradeDecode) v1.0 — 앱 로직 (외부 요청 0건 · localStorage 저장) */
(function () {
  'use strict';

  var DATA = window.TD_DATA;
  var DISTRICTS = DATA.DISTRICTS;
  var PREFERENCES = DATA.PREFERENCES;
  var BIZ = DATA.BUSINESS_TYPES;
  var CUST = DATA.CUSTOMER_TYPES;
  var CHECKLIST = DATA.CHECKLIST;
  var STORE_KEY = 'tradedecode-v1.0';
  var SW_URL = './sw.js';

  /* ---------- utils ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function f(n) { return Math.round(n * 10) / 10; }
  function nfmt(n) {
    var v = Math.round(Number(n) || 0);
    return v.toLocaleString('en-US');
  }
  function signed(n) {
    var v = Math.round(Number(n) || 0);
    return (v > 0 ? '+' : '') + v.toLocaleString('en-US');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function clampNum(v, lo, hi, dflt) {
    var n = Number(v);
    if (!isFinite(n)) n = dflt;
    return Math.max(lo, Math.min(hi, n));
  }
  function getD(id) {
    for (var i = 0; i < DISTRICTS.length; i++) if (DISTRICTS[i].id === id) return DISTRICTS[i];
    return DISTRICTS[0];
  }
  function getB(id) {
    for (var i = 0; i < BIZ.length; i++) if (BIZ[i].id === id) return BIZ[i];
    return BIZ[0];
  }
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._tm);
    toast._tm = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------- state ---------- */
  function defaultWeights() {
    var base = CUST.find(function (c) { return c.id === 'cafe-food'; });
    return Object.assign({}, base.weights);
  }
  function defaultState() {
    return {
      districtId: 'heunghae',
      businessId: 'cafe',
      customerType: 'cafe-food',
      weights: defaultWeights(),
      sim: null,
      candidates: ['heunghae', 'jangnyang', 'duho'],
      customCandidates: [],
      schoolMemo: {},
      reportMemo: '',
      reportDate: todayISO(),
      checklist: {},
      fontStep: 0,
      guideOpen: true
    };
  }
  function normalizeState(s) {
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    if (typeof s.districtId === 'string' && DISTRICTS.some(function (x) { return x.id === s.districtId; })) d.districtId = s.districtId;
    if (typeof s.businessId === 'string' && BIZ.some(function (x) { return x.id === s.businessId; })) d.businessId = s.businessId;
    if (s.weights && typeof s.weights === 'object') {
      PREFERENCES.forEach(function (p) {
        var v = Number(s.weights[p.key]);
        if (isFinite(v)) d.weights[p.key] = Math.max(0, Math.min(5, Math.round(v)));
      });
    }
    if (typeof s.customerType === 'string') d.customerType = s.customerType;
    if (s.sim && typeof s.sim === 'object') {
      var sim = {};
      ['deposit', 'monthly', 'maint', 'staff', 'costRate', 'avgPrice', 'dailyCustomers', 'days'].forEach(function (k) {
        var v = Number(s.sim[k]);
        if (isFinite(v) && v >= 0) sim[k] = v;
      });
      if (Object.keys(sim).length === 8) {
        sim.days = Math.max(1, Math.min(31, sim.days));
        sim.costRate = Math.max(0, Math.min(100, sim.costRate));
        d.sim = sim;
      }
    }
    if (Array.isArray(s.candidates)) {
      d.candidates = [];
      s.candidates.forEach(function (id) {
        if (DISTRICTS.some(function (x) { return x.id === id; }) && d.candidates.indexOf(id) < 0 && d.candidates.length < 3) d.candidates.push(id);
      });
    }
    if (Array.isArray(s.customCandidates)) {
      d.customCandidates = [];
      s.customCandidates.forEach(function (c, i) {
        if (c && typeof c.name === 'string' && c.name.trim() && d.customCandidates.length < 3) {
          d.customCandidates.push({
            id: typeof c.id === 'string' ? c.id : 'c' + i,
            name: c.name.slice(0, 40),
            pop: clampNum(c.pop, 0, 1e8, 0),
            school: clampNum(c.school, 0, 100, 50),
            pref: clampNum(c.pref, 0, 100, 50),
            deposit: clampNum(c.deposit, 0, 1e7, 0),
            rent: clampNum(c.rent, 0, 1e7, 0),
            strengths: typeof c.strengths === 'string' ? c.strengths.slice(0, 120) : '',
            cautions: typeof c.cautions === 'string' ? c.cautions.slice(0, 120) : ''
          });
        }
      });
    }
    if (s.schoolMemo && typeof s.schoolMemo === 'object') {
      Object.keys(s.schoolMemo).forEach(function (k) {
        if (typeof s.schoolMemo[k] === 'string') d.schoolMemo[k] = s.schoolMemo[k].slice(0, 400);
      });
    }
    if (typeof s.reportMemo === 'string') d.reportMemo = s.reportMemo.slice(0, 600);
    if (typeof s.reportDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.reportDate)) d.reportDate = s.reportDate;
    if (s.checklist && typeof s.checklist === 'object') {
      CHECKLIST.forEach(function (c) { d.checklist[c.id] = !!s.checklist[c.id]; });
    }
    if (s.fontStep === 0 || s.fontStep === 1 || s.fontStep === 2) d.fontStep = s.fontStep;
    if (typeof s.guideOpen === 'boolean') d.guideOpen = s.guideOpen;
    return d;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
  }

  var state = null;

  /* ---------- domain calculations ---------- */
  function getAxes(d) {
    var sum = 0;
    PREFERENCES.forEach(function (p) { sum += d.life[p.key]; });
    return {
      demand: d.axes.demand,
      competition: d.axes.competition,
      school: d.axes.school,
      pref: Math.round(sum / PREFERENCES.length),
      stability: d.axes.stability
    };
  }
  function indexBreakdown(d) {
    var a = getAxes(d);
    var parts = [
      { key: 'demand', label: '배후수요', val: a.demand, w: 0.30, color: 'c1' },
      { key: 'competition', label: '경쟁 여유', val: a.competition, w: 0.20, color: 'c2' },
      { key: 'school', label: '학군', val: a.school, w: 0.15, color: 'c3' },
      { key: 'pref', label: '생활선호', val: a.pref, w: 0.20, color: 'c4' },
      { key: 'stability', label: '안정성', val: a.stability, w: 0.15, color: 'c5' }
    ];
    var total = 0;
    parts.forEach(function (p) { p.contrib = p.val * p.w; total += p.contrib; });
    return { parts: parts, score: Math.round(total), raw: total };
  }
  function indexOf(d) { return indexBreakdown(d).score; }

  function fitBreakdown(d, b) {
    var ageKeys = ['teen', 'twenties', 'thirties', 'forties', 'fifties', 'sixties'];
    var wAge = b.target.age;
    var maxA = Math.max.apply(null, wAge) || 1;
    var ageMatch = 0;
    ageKeys.forEach(function (k, i) { ageMatch += (d.ages[k] / 100) * wAge[i]; });
    ageMatch = ageMatch / maxA * 100;

    var hKeys = ['single', 'two', 'family', 'large'];
    var wH = b.target.house;
    var maxH = Math.max.apply(null, wH) || 1;
    var houseMatch = 0;
    hKeys.forEach(function (k, i) { houseMatch += (d.households[k] / 100) * wH[i]; });
    houseMatch = houseMatch / maxH * 100;

    var sh = d.demand.shares;
    var wd = b.target.demand;
    var maxD = Math.max(wd.resident, wd.worker, wd.floating) || 1;
    var demandMatch = (sh.resident * wd.resident + sh.worker * wd.worker + sh.floating * wd.floating) / maxD * 100;

    var lifeAvg = 0;
    b.target.life.forEach(function (k) { lifeAvg += d.life[k]; });
    lifeAvg = lifeAvg / b.target.life.length;

    var wS = b.target.schoolWeight;
    var wL = 0.20 + (0.15 - wS);
    var score = ageMatch * 0.25 + houseMatch * 0.15 + demandMatch * 0.25 + lifeAvg * wL + d.schools.score * wS;
    return {
      age: ageMatch, house: houseMatch, demand: demandMatch, life: lifeAvg, school: d.schools.score,
      weights: { age: 0.25, house: 0.15, demand: 0.25, life: wL, school: wS },
      score: Math.round(score)
    };
  }
  function fitOf(d, b) { return fitBreakdown(d, b).score; }
  function fitLabel(score) {
    if (score >= 85) return '매우 적합';
    if (score >= 72) return '적합';
    if (score >= 58) return '보통';
    return '주의';
  }
  function fitClass(score) {
    if (score >= 85) return 'badge-teal';
    if (score >= 72) return 'badge-blue';
    if (score >= 58) return 'badge-amber';
    return 'badge-coral';
  }

  function prefScore(d, weights) {
    var sw = 0, sum = 0;
    PREFERENCES.forEach(function (p) {
      var w = Number(weights[p.key]) || 0;
      sw += w;
      sum += d.life[p.key] * w;
    });
    return sw > 0 ? sum / sw : 0;
  }
  function topPrefOf(d, weights) {
    var best = PREFERENCES[0], bs = -1;
    PREFERENCES.forEach(function (p) {
      var w = Number(weights[p.key]) || 0;
      var v = d.life[p.key] * (0.5 + w / 5);
      if (v > bs) { bs = v; best = p; }
    });
    return best;
  }

  function defaultSim(d, b) {
    var fit = fitOf(d, b);
    return {
      deposit: d.rent.deposit,
      monthly: d.rent.monthly,
      maint: d.rent.maint,
      staff: b.staff,
      costRate: b.costRate,
      avgPrice: b.avgPrice,
      dailyCustomers: Math.max(1, Math.round(b.baseCustomers * fit / 100)),
      days: 26
    };
  }
  function calcSim(d, b, sIn) {
    var s = sIn || state.sim;
    var deposit = Number(s.deposit) || 0;
    var monthly = Number(s.monthly) || 0;
    var maint = Number(s.maint) || 0;
    var staff = Number(s.staff) || 0;
    var costRate = Math.max(0, Math.min(100, Number(s.costRate) || 0));
    var avgPrice = Number(s.avgPrice) || 0;
    var daily = Number(s.dailyCustomers) || 0;
    var days = Math.max(1, Number(s.days) || 26);

    var fixed = monthly + maint + staff; // 만원
    var contribution = avgPrice * (1 - costRate / 100); // 원/명
    var monthlyBepCust = contribution > 0 ? (fixed * 10000) / contribution : Infinity;
    var dailyBep = contribution > 0 ? Math.ceil(monthlyBepCust / days) : Infinity;
    var monthlySales = daily * days * avgPrice / 10000; // 만원
    var monthlyNet = monthlySales * (1 - costRate / 100) - fixed; // 만원
    var payback = deposit <= 0 ? 0 : (monthlyNet > 0 ? Math.ceil(deposit / monthlyNet) : null);
    var scenarios = [-20, -10, 0, 10, 20].map(function (pct) {
      var sales = monthlySales * (1 + pct / 100);
      var net = sales * (1 - costRate / 100) - fixed;
      return { pct: pct, sales: sales, net: net };
    });
    return {
      deposit: deposit, monthly: monthly, maint: maint, staff: staff, costRate: costRate, avgPrice: avgPrice,
      daily: daily, days: days, fixed: fixed, contribution: contribution, monthlyBepCust: monthlyBepCust,
      dailyBep: dailyBep, monthlySales: monthlySales, monthlyNet: monthlyNet, payback: payback,
      scenarios: scenarios, ok: daily >= dailyBep, fit: fitOf(d, b)
    };
  }

  /* ---------- SVG chart builders ---------- */
  function gaugeSVG(score) {
    score = Math.max(0, Math.min(100, Math.round(score)));
    var cx = 120, cy = 122, r = 86;
    var ang = Math.PI * (1 - score / 100);
    var x = cx + r * Math.cos(ang), y = cy - r * Math.sin(ang);
    var large = score >= 100 ? 1 : 0;
    var ticks = '';
    for (var t = 0; t <= 4; t++) {
      var a = Math.PI * (1 - t / 4);
      var x1 = cx + (r - 14) * Math.cos(a), y1 = cy - (r - 14) * Math.sin(a);
      var x2 = cx + (r + 12) * Math.cos(a), y2 = cy - (r + 12) * Math.sin(a);
      ticks += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="#C7D8F3" stroke-width="2" stroke-linecap="round"/>';
    }
    var valueArc = score <= 0 ? '' :
      '<path d="M ' + (cx - r) + ' ' + cy + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + f(x) + ' ' + f(y) + '" fill="none" stroke="url(#gGauge)" stroke-width="18" stroke-linecap="round"/>';
    return '<svg class="gauge-svg" viewBox="0 0 240 152" role="img" aria-label="종합 입지 지수 ' + score + '점">' +
      '<path d="M ' + (cx - r) + ' ' + cy + ' A ' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy + '" fill="none" stroke="#E3ECFA" stroke-width="18" stroke-linecap="round"/>' +
      valueArc + ticks +
      '<text x="' + (cx - r - 4) + '" y="147" font-size="11" font-weight="800" fill="#647196">0</text>' +
      '<text x="' + (cx + r - 4) + '" y="147" text-anchor="end" font-size="11" font-weight="800" fill="#647196">100</text>' +
      '<text x="' + cx + '" y="117" text-anchor="middle" font-size="46" font-weight="900" fill="#1E3A8A">' + score + '</text>' +
      '<text x="' + cx + '" y="136" text-anchor="middle" font-size="11" font-weight="800" fill="#647196">/ 100</text>' +
      '</svg>';
  }

  function radarSVG(labels, values, opts) {
    opts = opts || {};
    var W = 380, H = 330, cx = 190, cy = 166, R = 101;
    var n = labels.length;
    function pt(i, v) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      var rr = R * Math.max(0, Math.min(100, v)) / 100;
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="레이더 차트">';
    [25, 50, 75, 100].forEach(function (ring) {
      var pts = [];
      for (var i = 0; i < n; i++) { var p = pt(i, ring); pts.push(f(p[0]) + ',' + f(p[1])); }
      s += '<polygon points="' + pts.join(' ') + '" fill="' + (ring === 100 ? '#F6FAFF' : 'none') + '" stroke="' + (ring === 100 ? '#C7D8F3' : '#E1EAF8') + '" stroke-width="' + (ring === 100 ? 1.6 : 1) + '"/>';
    });
    for (var i = 0; i < n; i++) {
      var e = pt(i, 100);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f(e[0]) + '" y2="' + f(e[1]) + '" stroke="#D6E3F7" stroke-width="1.2"/>';
    }
    var pts = [];
    for (i = 0; i < n; i++) { var p = pt(i, values[i]); pts.push(f(p[0]) + ',' + f(p[1])); }
    s += '<polygon points="' + pts.join(' ') + '" fill="url(#gRadar)" stroke="#2563EB" stroke-width="2.6" stroke-linejoin="round"/>';
    if (opts.second) {
      var p2 = [];
      for (i = 0; i < n; i++) { var q = pt(i, opts.second[i]); p2.push(f(q[0]) + ',' + f(q[1])); }
      s += '<polygon points="' + p2.join(' ') + '" fill="none" stroke="#F43F5E" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>';
    }
    for (i = 0; i < n; i++) {
      var pp = pt(i, values[i]);
      s += '<circle cx="' + f(pp[0]) + '" cy="' + f(pp[1]) + '" r="4" fill="#fff" stroke="#2563EB" stroke-width="2.4"/>';
    }
    for (i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      var lx = cx + (R + 22) * Math.cos(a), ly = cy + (R + 22) * Math.sin(a);
      var anchor = Math.cos(a) > 0.25 ? 'start' : (Math.cos(a) < -0.25 ? 'end' : 'middle');
      var dy = Math.sin(a) < -0.5 ? -4 : 4;
      s += '<text x="' + f(lx) + '" y="' + f(ly + dy) + '" text-anchor="' + anchor + '" font-size="12.5" font-weight="800" fill="#334066">' + esc(labels[i]) + '</text>';
      if (opts.showValues) {
        s += '<text x="' + f(lx) + '" y="' + f(ly + dy + 14) + '" text-anchor="' + anchor + '" font-size="10.5" font-weight="700" fill="#647196">' + Math.round(values[i]) + '</text>';
      }
    }
    s += '</svg>';
    return s;
  }

  function ageBarsSVG(ages) {
    var rows = [
      { k: 'teen', label: '10대 이하', color: 'gBarCoral' },
      { k: 'twenties', label: '20대', color: 'gBarAmber' },
      { k: 'thirties', label: '30대', color: 'gBarEmerald' },
      { k: 'forties', label: '40대', color: 'gBarSky' },
      { k: 'fifties', label: '50대', color: 'gBarBlue' },
      { k: 'sixties', label: '60대 이상', color: 'gBarViolet' }
    ];
    var W = 560, top = 8, rowH = 36, barX = 96, barW = 350;
    var maxV = 0;
    rows.forEach(function (r) { if (ages[r.k] > maxV) maxV = ages[r.k]; });
    maxV = Math.ceil(maxV / 5) * 5 + 5;
    var H = top + rows.length * rowH + 22;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="연령대별 비율 가로 막대">';
    for (var g = 0; g <= 4; g++) {
      var gx = barX + barW * g / 4;
      s += '<line x1="' + f(gx) + '" y1="' + top + '" x2="' + f(gx) + '" y2="' + (top + rows.length * rowH) + '" stroke="#E6EEF9" stroke-width="1"/>';
      s += '<text x="' + f(gx) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#647196">' + Math.round(maxV * g / 4) + '%</text>';
    }
    rows.forEach(function (r, i) {
      var y = top + i * rowH;
      var v = ages[r.k];
      var w = Math.max(4, v / maxV * barW);
      s += '<text x="4" y="' + (y + 22) + '" font-size="12.5" font-weight="800" fill="#334066">' + r.label + '</text>';
      s += '<rect x="' + barX + '" y="' + (y + 8) + '" width="' + barW + '" height="20" rx="10" fill="#EEF4FC"/>';
      s += '<rect x="' + barX + '" y="' + (y + 8) + '" width="' + f(w) + '" height="20" rx="10" fill="url(#' + r.color + ')"/>';
      s += '<text x="' + f(barX + w + 9) + '" y="' + (y + 23) + '" font-size="12" font-weight="900" fill="#1E3A8A">' + v + '%</text>';
    });
    s += '</svg>';
    return s;
  }

  function donutSVG(h) {
    var segs = [
      { k: 'single', color: '#F43F5E' },
      { k: 'two', color: '#F59E0B' },
      { k: 'family', color: '#0EA5E9' },
      { k: 'large', color: '#7C3AED' }
    ];
    var r = 76, C = 2 * Math.PI * r, off = 0;
    var s = '<svg viewBox="0 0 240 240" role="img" aria-label="가구 유형 도넛 차트" style="max-width:250px;margin:0 auto">';
    s += '<circle cx="120" cy="120" r="76" fill="none" stroke="#EEF4FC" stroke-width="30"/>';
    segs.forEach(function (sg) {
      var v = h[sg.k];
      var len = C * v / 100;
      s += '<circle cx="120" cy="120" r="76" fill="none" stroke="' + sg.color + '" stroke-width="30" stroke-dasharray="' + f(len) + ' ' + f(C - len) + '" stroke-dashoffset="' + f(-off) + '" transform="rotate(-90 120 120)"/>';
      off += len;
    });
    s += '<circle cx="120" cy="120" r="56" fill="#fff"/>';
    s += '<text x="120" y="114" text-anchor="middle" font-size="24" font-weight="900" fill="#1E3A8A">' + nfmt(h.total) + '</text>';
    s += '<text x="120" y="134" text-anchor="middle" font-size="11.5" font-weight="800" fill="#647196">총 가구(예시)</text>';
    s += '</svg>';
    return s;
  }

  function demandLineSVG(dm) {
    var W = 560, H = 250, ml = 36, mr = 14, mt = 14, mb = 30;
    var pw = W - ml - mr, ph = H - mt - mb;
    var hours = dm.hours, n = hours.length;
    function X(i) { return ml + pw * i / (n - 1); }
    function Y(v) { return mt + ph * (1 - v / 100); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="시간대별 수요 곡선">';
    [0, 25, 50, 75, 100].forEach(function (t) {
      var y = Y(t);
      s += '<line x1="' + ml + '" y1="' + f(y) + '" x2="' + (W - mr) + '" y2="' + f(y) + '" stroke="#E6EEF9" stroke-width="1"/>';
      s += '<text x="' + (ml - 6) + '" y="' + f(y + 3.5) + '" text-anchor="end" font-size="10" font-weight="700" fill="#647196">' + t + '</text>';
    });
    [0, 3, 6, 9, 12, 15, 17].forEach(function (i) {
      if (i < n) s += '<text x="' + f(X(i)) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#647196">' + hours[i] + '시</text>';
    });
    var series = [{ k: 'resident', c: '#2563EB' }, { k: 'worker', c: '#7C3AED' }, { k: 'floating', c: '#10B981' }];
    series.forEach(function (se) {
      var pts = dm[se.k].map(function (v, i) { return f(X(i)) + ',' + f(Y(v)); }).join(' ');
      s += '<polyline points="' + pts + '" fill="none" stroke="' + se.c + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
      dm[se.k].forEach(function (v, i) {
        s += '<circle cx="' + f(X(i)) + '" cy="' + f(Y(v)) + '" r="2.6" fill="#fff" stroke="' + se.c + '" stroke-width="1.8"/>';
      });
    });
    s += '</svg>';
    return s;
  }

  function scenarioSVG(calc) {
    var sc = calc.scenarios;
    var W = 560, H = 250, ml = 50, mr = 16, mt = 24, mb = 42;
    var pw = W - ml - mr, ph = H - mt - mb;
    var vals = sc.map(function (x) { return x.net; });
    var maxV = Math.max(0, Math.max.apply(null, vals));
    var minV = Math.min(0, Math.min.apply(null, vals));
    if (maxV === minV) { maxV += 10; minV -= 10; }
    var padV = (maxV - minV) * 0.16;
    maxV += padV; minV -= padV;
    function Y(v) { return mt + ph * (maxV - v) / (maxV - minV); }
    var y0 = Y(0);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="매출 시나리오별 월 예상 순수익 막대 차트">';
    [maxV, (maxV + minV) / 2, minV].forEach(function (t) {
      var y = Y(t);
      s += '<line x1="' + ml + '" y1="' + f(y) + '" x2="' + (W - mr) + '" y2="' + f(y) + '" stroke="#E6EEF9" stroke-width="1" stroke-dasharray="4 4"/>';
      s += '<text x="' + (ml - 6) + '" y="' + f(y + 3.5) + '" text-anchor="end" font-size="10" font-weight="700" fill="#647196">' + nfmt(t) + '</text>';
    });
    var gw = pw / sc.length;
    var bw = Math.min(56, gw * 0.52);
    sc.forEach(function (x, i) {
      var cx = ml + gw * i + gw / 2;
      var yv = Y(x.net);
      var top = Math.min(yv, y0);
      var h = Math.max(2, Math.abs(yv - y0));
      var fill = x.net >= 0 ? 'url(#gBarEmerald)' : 'url(#gBarCoral)';
      s += '<rect x="' + f(cx - bw / 2) + '" y="' + f(top) + '" width="' + f(bw) + '" height="' + f(h) + '" rx="8" fill="' + fill + '"/>';
      var ly = x.net >= 0 ? top - 7 : top + h + 15;
      s += '<text x="' + f(cx) + '" y="' + f(ly) + '" text-anchor="middle" font-size="11.5" font-weight="900" fill="' + (x.net >= 0 ? '#047857' : '#BE123C') + '">' + signed(x.net) + '만</text>';
      s += '<text x="' + f(cx) + '" y="' + (H - 20) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#334066">' + (x.pct > 0 ? '+' : '') + x.pct + '%</text>';
      s += '<text x="' + f(cx) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#647196">월매출 ' + nfmt(x.sales) + '만</text>';
    });
    s += '<line x1="' + ml + '" y1="' + f(y0) + '" x2="' + (W - mr) + '" y2="' + f(y0) + '" stroke="#647196" stroke-width="1.6"/>';
    s += '</svg>';
    return s;
  }

  function compareBarsSVG(entries) {
    if (!entries.length) {
      return '<div class="small muted" style="padding:20px;text-align:center">비교할 후보를 아직 추가하지 않았습니다. 위에서 후보를 추가하세요.</div>';
    }
    var W = 560, H = 260, ml = 34, mr = 12, mt = 18, mb = 48;
    var pw = W - ml - mr, ph = H - mt - mb;
    var metrics = [
      { k: 'index', c: 'url(#gBarBlue)' },
      { k: 'school', c: 'url(#gBarViolet)' },
      { k: 'pref', c: 'url(#gBarEmerald)' }
    ];
    var gw = pw / entries.length;
    var bw = Math.min(26, (gw * 0.72) / 3);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="후보지 비교 막대 차트">';
    [0, 25, 50, 75, 100].forEach(function (t) {
      var y = mt + ph * (1 - t / 100);
      s += '<line x1="' + ml + '" y1="' + f(y) + '" x2="' + (W - mr) + '" y2="' + f(y) + '" stroke="#E6EEF9" stroke-width="1"/>';
      s += '<text x="' + (ml - 6) + '" y="' + f(y + 3.5) + '" text-anchor="end" font-size="10" font-weight="700" fill="#647196">' + t + '</text>';
    });
    entries.forEach(function (e, i) {
      var gx = ml + gw * i + gw / 2;
      var totalW = bw * 3 + 6;
      metrics.forEach(function (m, j) {
        var v = Math.max(0, Math.min(100, Number(e[m.k]) || 0));
        var x = gx - totalW / 2 + j * (bw + 3);
        var h = Math.max(2, ph * v / 100);
        s += '<rect x="' + f(x) + '" y="' + f(mt + ph - h) + '" width="' + f(bw) + '" height="' + f(h) + '" rx="5" fill="' + m.c + '"/>';
        s += '<text x="' + f(x + bw / 2) + '" y="' + f(mt + ph - h - 4) + '" text-anchor="middle" font-size="10" font-weight="900" fill="#334066">' + Math.round(v) + '</text>';
      });
      var nm = e.short || e.name;
      if (nm.length > 10) nm = nm.slice(0, 10) + '…';
      s += '<text x="' + f(gx) + '" y="' + (H - 16) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#334066">' + esc(nm) + '</text>';
    });
    s += '</svg>';
    return s;
  }

  function histogramSVG(bins, min, max) {
    var W = 560, H = 220, ml = 40, mr = 14, mt = 16, mb = 34;
    var pw = W - ml - mr, ph = H - mt - mb;
    var maxC = Math.max.apply(null, bins.map(function (b) { return b.count; })) || 1;
    var gw = pw / bins.length;
    var bw = Math.max(6, gw * 0.72);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="수치형 컬럼 분포 히스토그램">';
    [0, 0.5, 1].forEach(function (t) {
      var y = mt + ph * (1 - t);
      s += '<line x1="' + ml + '" y1="' + f(y) + '" x2="' + (W - mr) + '" y2="' + f(y) + '" stroke="#E6EEF9" stroke-width="1"/>';
      s += '<text x="' + (ml - 6) + '" y="' + f(y + 3.5) + '" text-anchor="end" font-size="10" font-weight="700" fill="#647196">' + Math.round(maxC * t) + '</text>';
    });
    bins.forEach(function (b, i) {
      var h = Math.max(1, ph * b.count / maxC);
      var x = ml + gw * i + (gw - bw) / 2;
      s += '<rect x="' + f(x) + '" y="' + f(mt + ph - h) + '" width="' + f(bw) + '" height="' + f(h) + '" rx="5" fill="url(#gBarSky)"/>';
      if (b.count > 0) s += '<text x="' + f(x + bw / 2) + '" y="' + f(mt + ph - h - 4) + '" text-anchor="middle" font-size="10" font-weight="900" fill="#334066">' + b.count + '</text>';
    });
    s += '<text x="' + ml + '" y="' + (H - 8) + '" font-size="10.5" font-weight="800" fill="#647196">' + esc(nfmt(min)) + '</text>';
    s += '<text x="' + (W - mr) + '" y="' + (H - 8) + '" text-anchor="end" font-size="10.5" font-weight="800" fill="#647196">' + esc(nfmt(max)) + '</text>';
    s += '</svg>';
    return s;
  }

  function catBarsSVG(list) {
    var W = 560, rowH = 32, top = 6;
    var maxC = Math.max.apply(null, list.map(function (x) { return x.count; })) || 1;
    var H = top + list.length * rowH + 8;
    var labelW = 130, barX = 140, barW = 340;
    var colors = ['url(#gBarBlue)', 'url(#gBarViolet)', 'url(#gBarEmerald)', 'url(#gBarSky)', 'url(#gBarAmber)', 'url(#gBarCoral)'];
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="범주형 컬럼 빈도 가로 막대">';
    list.forEach(function (x, i) {
      var y = top + i * rowH;
      var nm = String(x.label);
      if (nm.length > 12) nm = nm.slice(0, 12) + '…';
      var w = Math.max(4, barW * x.count / maxC);
      s += '<text x="2" y="' + (y + 20) + '" font-size="11.5" font-weight="800" fill="#334066">' + esc(nm) + '</text>';
      s += '<rect x="' + barX + '" y="' + (y + 7) + '" width="' + barW + '" height="18" rx="9" fill="#EEF4FC"/>';
      s += '<rect x="' + barX + '" y="' + (y + 7) + '" width="' + f(w) + '" height="18" rx="9" fill="' + colors[i % colors.length] + '"/>';
      s += '<text x="' + f(barX + w + 8) + '" y="' + (y + 21) + '" font-size="11.5" font-weight="900" fill="#1E3A8A">' + x.count + '</text>';
    });
    s += '</svg>';
    return s;
  }

  /* ---------- rendering: dashboard / hero ---------- */
  function renderDashboard() {
    var d = getD(state.districtId);
    var bd = indexBreakdown(d);
    var meta = DATA.TYPE_META[d.typeKey];
    var inCand = state.candidates.indexOf(d.id) >= 0;

    $('dashIndexCard').innerHTML =
      '<div class="row-between"><div class="card-title" style="margin:0"><svg aria-hidden="true"><use href="#ico-gauge"/></svg>종합 입지 지수</div><span class="badge badge-example"><svg aria-hidden="true"><use href="#ico-info"/></svg>예시·참고</span></div>' +
      '<div class="gauge-wrap">' + gaugeSVG(bd.score) +
        '<div class="gauge-meta">' +
          '<div class="gauge-label">종합 입지 지수 (0~100)</div>' +
          '<span class="sr-only" id="dashScore">' + bd.score + '</span>' +
          '<div class="type-pill"><svg aria-hidden="true"><use href="#' + meta.icon + '"/></svg>' + esc(meta.label) + '</div>' +
          '<div class="small muted" style="margin-top:6px">' + esc(d.name) + '<br>' + esc(d.region) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="small muted" style="margin-top:8px;line-height:1.6"><b>' + esc(d.tagline) + '</b></div>' +
      '<div class="axis-list" style="margin-top:12px">' +
        bd.parts.map(function (p, i) {
          return '<div class="axis-row"><span>' + p.label + ' <small class="muted">' + Math.round(p.w * 100) + '%</small></span>' +
            '<div class="tr"><div class="fl c' + (i + 1) + '" style="width:' + p.val + '%"></div></div>' +
            '<span class="val">' + p.val + '</span></div>';
        }).join('') +
      '</div>' +
      '<div class="row" style="margin-top:12px">' +
        '<button type="button" class="btn btn-xs btn-soft" id="btnFormula2"><svg aria-hidden="true"><use href="#ico-magnify"/></svg>산식·기여도 보기</button>' +
        '<span class="small muted">배후 인구 ' + nfmt(d.pop) + '명 · 총 ' + nfmt(d.households.total) + '가구</span>' +
      '</div>';

    var axes = getAxes(d);
    $('dashRadarCard').innerHTML =
      '<div class="row-between"><div class="card-title" style="margin:0"><svg aria-hidden="true"><use href="#ico-radar"/></svg>5축 입지 레이더</div><span class="badge badge-blue">배후·경쟁·학군·선호·안정</span></div>' +
      '<div class="chart-box">' + radarSVG(['배후수요', '경쟁 여유', '학군', '생활선호', '안정성'], [axes.demand, axes.competition, axes.school, axes.pref, axes.stability], {}) + '</div>' +
      '<div class="small muted" style="line-height:1.6">경쟁 여유 = 수요 대비 경쟁 여유도(높을수록 유리). 생활선호 = 10개 생활 항목 평균.</div>';

    $('dashSignalCard').innerHTML =
      '<div class="row-between"><div class="card-title" style="margin:0"><svg aria-hidden="true"><use href="#ico-sparkle"/></svg>강점·주의 신호 요약</div></div>' +
      '<div class="signal-title"><svg aria-hidden="true"><use href="#ico-check"/></svg>강점 신호</div>' +
      '<ul class="signal-list">' + d.strengths.map(function (s) { return '<li><svg aria-hidden="true"><use href="#ico-check"/></svg><span>' + esc(s) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="signal-title"><svg aria-hidden="true"><use href="#ico-warn"/></svg>주의 신호</div>' +
      '<ul class="signal-list">' + d.cautions.map(function (s) { return '<li><svg aria-hidden="true"><use href="#ico-warn"/></svg><span>' + esc(s) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="legend-dots" style="margin-top:12px">' +
        '<span class="legend-dot">보증금 <b>' + nfmt(d.rent.deposit) + '만</b></span>' +
        '<span class="legend-dot">월세 <b>' + nfmt(d.rent.monthly) + '만</b></span>' +
        '<span class="legend-dot">관리비 <b>' + nfmt(d.rent.maint) + '만</b></span>' +
      '</div>' +
      '<div class="small muted" style="margin-top:6px">' + esc(d.rent.note) + '</div>';

    var btn = $('btnFormula2');
    if (btn) btn.addEventListener('click', openFormula);

    var t = $('btnToggleCand');
    if (t) {
      $('toggleCandLabel').textContent = inCand ? '후보지에서 빼기' : '후보지에 추가';
      t.classList.toggle('btn-emerald', !inCand);
      t.classList.toggle('btn-warm', inCand);
    }
  }

  function renderHeroPreview() {
    var d = getD(state.districtId);
    var bd = indexBreakdown(d);
    var meta = DATA.TYPE_META[d.typeKey];
    var el = $('heroPreview');
    if (!el) return;
    el.innerHTML =
      '<div class="hv-body">' + gaugeSVG(bd.score) +
        '<div>' +
          '<div class="small" style="font-weight:900;font-size:.82rem;letter-spacing:-.02em;margin-bottom:4px">' + esc(d.short) + ' · ' + esc(meta.label.split(' ')[0]) + '</div>' +
          bd.parts.slice(0, 4).map(function (p, i) {
            return '<div class="axis-row" style="grid-template-columns:74px 1fr 30px;font-size:.7rem;margin-bottom:5px"><span>' + p.label + '</span><div class="tr" style="height:9px"><div class="fl c' + (i + 1) + '" style="width:' + p.val + '%"></div></div><span class="val">' + p.val + '</span></div>';
          }).join('') +
        '</div>' +
      '</div>';
  }

  function openFormula() {
    var d = getD(state.districtId);
    var bd = indexBreakdown(d);
    var a = getAxes(d);
    var rows = bd.parts.map(function (p) {
      return '<tr><td>' + p.label + '</td><td>' + p.val + '점</td><td>× ' + Math.round(p.w * 100) + '%</td><td><b>' + f(p.contrib) + '</b></td></tr>';
    }).join('');
    $('formulaBody').innerHTML =
      '<div class="formula"><b>종합 입지 지수 =</b> <code>배후수요×0.30 + 경쟁 여유×0.20 + 학군×0.15 + 생활선호×0.20 + 안정성×0.15</code><br>' +
      '각 축은 0~100점이며 가중 합계가 그대로 종합 지수(0~100)가 됩니다. <b>생활선호</b>는 10개 생활 선호 항목 점수의 단순 평균(' + a.pref + '점), <b>경쟁 여유</b>는 수요 대비 경쟁 여유도(높을수록 유리)입니다.</div>' +
      '<div class="tbl-wrap"><table class="tbl" style="min-width:420px"><thead><tr><th>축</th><th>점수</th><th>가중치</th><th>기여도</th></tr></thead><tbody>' + rows +
      '<tr><td>합계</td><td>—</td><td>100%</td><td><b>' + f(bd.raw) + ' → ' + bd.score + '점</b></td></tr></tbody></table></div>' +
      '<div class="small muted" style="margin-top:10px;line-height:1.65">적용 권역: <b>' + esc(d.name) + '</b> · 상권 유형: ' + esc(DATA.TYPE_META[d.typeKey].label) + '.<br>' +
      '※ 내장 수치는 구조화 예시·참고 시뮬레이션 모델입니다. 업종 적합도 산식(연령 25%·가구 15%·시간대 수요 25%·생활환경 20%·학군 업종별 2~25%)은 03 섹션에서 설명합니다.</div>';
    $('formulaModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeFormula() {
    $('formulaModal').hidden = true;
    document.body.style.overflow = '';
  }

  function renderDistrictGrid() {
    var html = DISTRICTS.map(function (d) {
      var meta = DATA.TYPE_META[d.typeKey];
      var on = d.id === state.districtId;
      var cand = state.candidates.indexOf(d.id) >= 0;
      var idx = indexOf(d);
      return '<button type="button" class="dcard' + (on ? ' on' : '') + (cand ? ' cand' : '') + '" data-id="' + d.id + '" aria-pressed="' + on + '">' +
        '<div class="dcard-top"><svg aria-hidden="true"><use href="#' + meta.icon + '"/></svg><div><div class="dcard-name">' + esc(d.short) + '</div><div class="dcard-region">' + esc(d.region) + '</div></div></div>' +
        '<div class="dcard-meta"><span>' + esc(meta.label.split(' ')[0]) + '</span><span>인구 ' + nfmt(d.pop) + '</span><span>월세 ' + nfmt(d.rent.monthly) + '만</span></div>' +
        '<div class="dcard-idx">종합 지수 <b>' + idx + '</b>점 · ' + esc(d.name.split(' (')[0]) + '</div>' +
        '</button>';
    }).join('');
    $('districtGrid').innerHTML = html;
  }

  /* ---------- rendering: demographics ---------- */
  function renderDemo() {
    var d = getD(state.districtId);
    var b = getB(state.businessId);
    $('demoTitle').textContent = d.short;

    var ageLabels = { teen: '10대 이하', twenties: '20대', thirties: '30대', forties: '40대', fifties: '50대', sixties: '60대 이상' };
    var mainAge = 'forties', mainAgeV = -1;
    Object.keys(d.ages).forEach(function (k) { if (d.ages[k] > mainAgeV) { mainAgeV = d.ages[k]; mainAge = k; } });
    var young = d.ages.twenties + d.ages.thirties;

    $('demoKpis').innerHTML =
      '<div class="kpi"><div class="kpi-l">배후 인구 (반경 예시)</div><div class="kpi-v">' + nfmt(d.pop) + '<small>명</small></div><div class="kpi-s">' + esc(d.region) + '</div></div>' +
      '<div class="kpi k2"><div class="kpi-l">총 가구 (예시)</div><div class="kpi-v">' + nfmt(d.households.total) + '<small>가구</small></div><div class="kpi-s">1인 ' + d.households.single + '% · 2인 ' + d.households.two + '%</div></div>' +
      '<div class="kpi k3"><div class="kpi-l">1인 가구 비율</div><div class="kpi-v">' + d.households.single + '<small>%</small></div><div class="kpi-s">3~4인 ' + d.households.family + '% · 5인+ ' + d.households.large + '%</div></div>' +
      '<div class="kpi k4"><div class="kpi-l">주력 연령대</div><div class="kpi-v">' + ageLabels[mainAge] + '</div><div class="kpi-s">' + mainAgeV + '% · 20~30대 ' + young + '%</div></div>';

    $('ageChart').innerHTML = ageBarsSVG(d.ages);

    var h = d.households;
    $('householdChart').innerHTML = donutSVG(h);
    $('householdLegend').innerHTML =
      '<span class="legend-dot"><i style="background:#F43F5E"></i>1인 가구 <b>' + h.single + '%</b></span>' +
      '<span class="legend-dot"><i style="background:#F59E0B"></i>2인 가구 <b>' + h.two + '%</b></span>' +
      '<span class="legend-dot"><i style="background:#0EA5E9"></i>3~4인 가구 <b>' + h.family + '%</b></span>' +
      '<span class="legend-dot"><i style="background:#7C3AED"></i>5인 이상 <b>' + h.large + '%</b></span>';

    $('demandChart').innerHTML = demandLineSVG(d.demand);

    var fb = fitBreakdown(d, b);
    var lbl = fitLabel(fb.score);
    var cls = fitClass(fb.score);
    var mainTarget = topTargetText(d, b);
    $('fitSummary').innerHTML =
      '<div class="row" style="margin-bottom:8px"><span class="badge ' + cls + '"><svg aria-hidden="true"><use href="#ico-target"/></svg>' + esc(b.name) + ' 적합도 ' + fb.score + '점 · ' + lbl + '</span></div>' +
      '<div class="axis-list">' +
        '<div class="axis-row"><span>연령 매칭 <small class="muted">25%</small></span><div class="tr"><div class="fl c1" style="width:' + Math.min(100, fb.age) + '%"></div></div><span class="val">' + Math.round(fb.age) + '</span></div>' +
        '<div class="axis-row"><span>가구 매칭 <small class="muted">15%</small></span><div class="tr"><div class="fl c2" style="width:' + Math.min(100, fb.house) + '%"></div></div><span class="val">' + Math.round(fb.house) + '</span></div>' +
        '<div class="axis-row"><span>시간대 수요 <small class="muted">25%</small></span><div class="tr"><div class="fl c3" style="width:' + Math.min(100, fb.demand) + '%"></div></div><span class="val">' + Math.round(fb.demand) + '</span></div>' +
        '<div class="axis-row"><span>생활환경 <small class="muted">' + Math.round(fb.weights.life * 100) + '%</small></span><div class="tr"><div class="fl c4" style="width:' + Math.min(100, fb.life) + '%"></div></div><span class="val">' + Math.round(fb.life) + '</span></div>' +
        '<div class="axis-row"><span>학군 가중 <small class="muted">' + Math.round(fb.weights.school * 100) + '%</small></span><div class="tr"><div class="fl c5" style="width:' + Math.min(100, fb.school) + '%"></div></div><span class="val">' + Math.round(fb.school) + '</span></div>' +
      '</div>' +
      '<div class="small muted" style="margin-top:8px;line-height:1.65"><b>핵심 타깃 판정:</b> ' + esc(mainTarget) + '<br>' + esc(b.tip) + '</div>';

    $('fitList').innerHTML = BIZ.map(function (bb) {
      var s = fitOf(d, bb);
      return '<div class="fit-row' + (bb.id === state.businessId ? ' on' : '') + '" data-bid="' + bb.id + '" role="button" tabindex="0" aria-label="' + esc(bb.name) + ' 적합도 ' + s + '점 선택">' +
        '<svg aria-hidden="true"><use href="#' + bb.icon + '"/></svg><span>' + esc(bb.name) + '</span>' +
        '<div class="tr"><div class="fl" style="width:' + s + '%"></div></div><span class="pct">' + s + '점</span></div>';
    }).join('');
  }

  function topTargetText(d, b) {
    var wAge = b.target.age;
    var bestI = 0;
    for (var i = 1; i < wAge.length; i++) if (wAge[i] > wAge[bestI]) bestI = i;
    var ageName = ['10대 이하', '20대', '30대', '40대', '50대', '60대 이상'][bestI];
    var sh = d.demand.shares;
    var dom = '상주';
    if (sh.worker >= sh.resident && sh.worker >= sh.floating) dom = '직장';
    if (sh.floating >= sh.resident && sh.floating >= sh.worker) dom = '유동';
    var lifeNames = b.target.life.map(function (k) {
      var p = PREFERENCES.find(function (x) { return x.key === k; });
      return p ? p.short : k;
    }).join('·');
    return ageName + ' 중심 고객, 이 권역은 ' + dom + ' 수요 우위 — 중시 생활환경: ' + lifeNames;
  }

  /* ---------- rendering: school ---------- */
  function renderSchool() {
    var d = getD(state.districtId);
    var s = d.schools;
    var memo = state.schoolMemo[d.id] || '';
    var elemOk = s.elem >= 3;
    var acadOk = s.academies >= 80;
    var careOk = (s.libraries + s.kids) >= 12;
    $('schoolBody').innerHTML =
      '<div class="row-between" style="margin-bottom:10px"><div class="card-title" style="margin:0"><svg aria-hidden="true"><use href="#ico-school"/></svg>' + esc(d.short) + ' 학군·육아 인프라</div>' +
      '<span class="badge badge-example"><svg aria-hidden="true"><use href="#ico-info"/></svg>예시·참고 모델</span></div>' +
      '<div class="school-grid">' +
        '<div>' +
          '<div class="kpi-grid">' +
            '<div class="kpi"><div class="kpi-l">초등학교</div><div class="kpi-v">' + s.elem + '<small>개교</small></div><div class="kpi-s">도보·통학권 예시</div></div>' +
            '<div class="kpi k2"><div class="kpi-l">중·고등학교</div><div class="kpi-v">' + (s.mid + s.high) + '<small>개교</small></div><div class="kpi-s">중 ' + s.mid + ' · 고 ' + s.high + '</div></div>' +
            '<div class="kpi k3"><div class="kpi-l">학원 수</div><div class="kpi-v">' + nfmt(s.academies) + '<small>곳</small></div><div class="kpi-s">학원가 밀도 예시</div></div>' +
            '<div class="kpi k4"><div class="kpi-l">도서관 · 키즈/돌봄</div><div class="kpi-v">' + s.libraries + '<small>관</small> · ' + s.kids + '<small>곳</small></div><div class="kpi-s">육아 인프라 예시</div></div>' +
          '</div>' +
          '<div class="axis-list" style="margin-top:12px">' +
            '<div class="axis-row" style="grid-template-columns:120px 1fr 44px"><span>학령인구 선호도</span><div class="tr"><div class="fl c3" style="width:' + s.score + '%"></div></div><span class="val">' + s.score + '</span></div>' +
          '</div>' +
          '<div class="small muted" style="margin-top:6px;line-height:1.6">학령인구 선호도 점수는 학군·교육 항목과 학교 수를 바탕으로 자체 구성한 예시 점수(0~100)입니다.</div>' +
        '</div>' +
        '<div class="check-list">' +
          checkRow(elemOk, '초등 접근성', s.access) +
          checkRow(true, '배정·학구', s.assignment) +
          checkRow(acadOk, '학원가 밀도', '학원 ' + nfmt(s.academies) + '곳 · ' + (acadOk ? '학원가 수요를 기대할 수 있는 밀도(예시)' : '학원가가 상대적으로 적어 학원 업종은 주의')) +
          checkRow(careOk, '도서관·키즈/돌봄', '도서관 ' + s.libraries + '관 · 키즈/돌봄 ' + s.kids + '곳 · ' + (careOk ? '육아 가구 배후 기대(예시)' : '돌봄 인프라가 적은 편(예시)')) +
        '</div>' +
      '</div>' +
      '<div class="notice info" style="margin-top:12px"><svg aria-hidden="true"><use href="#ico-globe"/></svg><div><b>공식 실측:</b> <a href="https://www.schoolinfo.go.kr/" target="_blank" rel="noopener noreferrer">학교알리미 (schoolinfo.go.kr) 바로가기 ↗</a> — 학교별 학급·학생 수·학구·급식·안전 정보를 공식 공시로 확인하세요. (새 창에서 열림)</div></div>' +
      '<div class="field" style="margin-top:10px"><label for="schoolMemo">이 권역 학군·육아 메모 (이 브라우저에 저장)</label>' +
      '<textarea class="inp" id="schoolMemo" rows="2" maxlength="400" placeholder="예: 흥해초 도보 7분, 학원가 오후 5시 정체, 키즈카페 2곳">' + esc(memo) + '</textarea></div>';
    var ta = $('schoolMemo');
    if (ta) ta.addEventListener('input', function () {
      state.schoolMemo[d.id] = ta.value.slice(0, 400);
      saveState();
    });
  }
  function checkRow(ok, title, text) {
    return '<div class="check-row"><svg aria-hidden="true"><use href="#' + (ok ? 'ico-check' : 'ico-warn') + '"/></svg><div><b>' + esc(title) + '</b> — ' + esc(text) + '</div></div>';
  }

  /* ---------- rendering: preference ---------- */
  function buildSliders() {
    $('sliderList').innerHTML = PREFERENCES.map(function (p) {
      var v = state.weights[p.key] || 0;
      return '<div class="slider-row" data-key="' + p.key + '">' +
        '<svg aria-hidden="true"><use href="#' + p.icon + '"/></svg>' +
        '<div><div class="sl-name">' + esc(p.label) + '</div><div class="sl-desc">' + esc(p.desc) + '</div></div>' +
        '<div class="sl-range"><input type="range" min="0" max="5" step="1" value="' + v + '" id="w-' + p.key + '" aria-label="' + esc(p.label) + ' 가중치"></div>' +
        '<span class="sl-val" id="wv-' + p.key + '">' + v + '</span></div>';
    }).join('');
  }
  function syncSliders() {
    PREFERENCES.forEach(function (p) {
      var inp = $('w-' + p.key);
      if (inp) inp.value = state.weights[p.key];
      var lab = $('wv-' + p.key);
      if (lab) lab.textContent = state.weights[p.key];
    });
  }
  function renderPresets() {
    $('presetRow').innerHTML = CUST.map(function (c) {
      return '<button type="button" class="preset-chip' + (state.customerType === c.id ? ' on' : '') + '" data-cid="' + c.id + '">' + c.emoji + ' ' + esc(c.name) + '</button>';
    }).join('') + '<button type="button" class="preset-chip' + (state.customerType === 'custom' ? ' on' : '') + '" data-cid="custom">✏️ 직접 조정</button>';
  }
  function renderPrefOutputs() {
    var d = getD(state.districtId);
    $('prefRadarTitle').textContent = d.short;
    var vals = PREFERENCES.map(function (p) { return d.life[p.key]; });
    var maxW = 0;
    PREFERENCES.forEach(function (p) { if ((state.weights[p.key] || 0) > maxW) maxW = state.weights[p.key]; });
    var wv = PREFERENCES.map(function (p) { return maxW > 0 ? (state.weights[p.key] / maxW) * 100 : 0; });
    $('prefRadar').innerHTML = radarSVG(PREFERENCES.map(function (p) { return p.short; }), vals, { second: wv, showValues: true });

    var ranked = DISTRICTS.map(function (dd) {
      return { d: dd, score: prefScore(dd, state.weights) };
    }).sort(function (a, b) { return b.score - a.score; });
    $('rankList').innerHTML = ranked.map(function (r, i) {
      return '<div class="rank-row' + (r.d.id === state.districtId ? ' on' : '') + '" data-id="' + r.d.id + '" role="button" tabindex="0">' +
        '<span class="rank-num">' + (i + 1) + '</span><span class="rank-name">' + esc(r.d.short) + '</span>' +
        '<div class="rank-bar"><i style="width:' + Math.max(2, r.score) + '%"></i></div>' +
        '<span style="text-align:right;font-weight:900;color:#1D4ED8">' + r.score.toFixed(1) + '</span></div>';
    }).join('');
  }

  /* ---------- rendering: simulator ---------- */
  function syncSimInputs() {
    $('simDeposit').value = state.sim.deposit;
    $('simMonthly').value = state.sim.monthly;
    $('simMaint').value = state.sim.maint;
    $('simStaff').value = state.sim.staff;
    $('simCostRate').value = state.sim.costRate;
    $('simAvgPrice').value = state.sim.avgPrice;
    $('simDailyCustomers').value = state.sim.dailyCustomers;
    $('simDays').value = state.sim.days;
  }
  function readSimInputs() {
    state.sim.deposit = clampNum($('simDeposit').value, 0, 1e7, 0);
    state.sim.monthly = clampNum($('simMonthly').value, 0, 1e7, 0);
    state.sim.maint = clampNum($('simMaint').value, 0, 1e7, 0);
    state.sim.staff = clampNum($('simStaff').value, 0, 1e7, 0);
    state.sim.costRate = clampNum($('simCostRate').value, 0, 100, 0);
    state.sim.avgPrice = clampNum($('simAvgPrice').value, 0, 1e9, 0);
    state.sim.dailyCustomers = clampNum($('simDailyCustomers').value, 0, 1e6, 0);
    state.sim.days = clampNum($('simDays').value, 1, 31, 26);
  }
  function renderSimOutputs() {
    var d = getD(state.districtId);
    var b = getB(state.businessId);
    var c = calcSim(d, b);
    var fb = fitBreakdown(d, b);
    var badge = $('simFitBadge');
    badge.className = 'badge ' + fitClass(fb.score);
    badge.textContent = '권역·업종 적합도 ' + fb.score + '점 · ' + fitLabel(fb.score);

    var bepTxt = isFinite(c.dailyBep) ? nfmt(c.dailyBep) : '—';
    var monthlyBepTxt = isFinite(c.monthlyBepCust) ? nfmt(Math.ceil(c.monthlyBepCust)) : '—';
    var paybackTxt = c.payback === null ? '회수 불가' : (c.payback === 0 ? '보증금 없음' : nfmt(c.payback) + '개월');
    var paybackSub = c.payback === null ? '현재 조건은 월 적자입니다' : (c.payback === 0 ? '보증금 0만원 기준' : '보증금 ' + nfmt(c.deposit) + '만원 기준 · 시설비 제외');

    $('simResults').innerHTML =
      '<div class="result-box"><div class="rl">일 최소 필요 손님 수</div><div class="rv" id="outDailyBep">' + bepTxt + '<small>명</small></div><div class="rs">월 ' + monthlyBepTxt + '명 · 하루 예상 ' + nfmt(c.daily) + '명</div></div>' +
      '<div class="result-box"><div class="rl">월 고정비</div><div class="rv" id="outFixed">' + nfmt(c.fixed) + '<small>만원</small></div><div class="rs">월세 ' + nfmt(c.monthly) + ' + 관리비 ' + nfmt(c.maint) + ' + 인건비 ' + nfmt(c.staff) + '</div></div>' +
      '<div class="result-box ' + (c.monthlyNet >= 0 ? 'good' : 'warn') + '"><div class="rl">월 예상 순수익</div><div class="rv" id="outNet">' + signed(c.monthlyNet) + '<small>만원</small></div><div class="rs">월 매출 ' + nfmt(c.monthlySales) + '만원 · 원가율 ' + Math.round(c.costRate) + '%</div></div>' +
      '<div class="result-box ' + (c.payback !== null ? '' : 'warn') + '"><div class="rl">보증금 회수 개월 수</div><div class="rv" id="outPayback">' + paybackTxt + '</div><div class="rs">' + paybackSub + '</div></div>';

    var flag = $('simTip');
    flag.style.display = 'block';
    if (c.ok) {
      flag.className = 'bep-flag ok';
      flag.textContent = '흑자 구간: 하루 예상 손님 ' + nfmt(c.daily) + '명이 최소 필요 ' + bepTxt + '명을 넘어섭니다 (여유 ' + nfmt(c.daily - c.dailyBep) + '명). 객단가·회전율·원가율을 조정해 시나리오를 다시 확인해 보세요.';
    } else {
      flag.className = 'bep-flag no';
      flag.textContent = '손익분기 미달: 하루 예상 손님 ' + nfmt(c.daily) + '명이 최소 필요 ' + bepTxt + '명보다 ' + nfmt(c.dailyBep - c.daily) + '명 부족합니다. 임대료·인건비 조정, 객단가·회전율 개선 또는 다른 권역·업종 비교가 필요합니다.';
    }
    $('simChart').innerHTML = scenarioSVG(c);
  }

  /* ---------- rendering: compare ---------- */
  function buildEntries() {
    var b = getB(state.businessId);
    var entries = [];
    state.candidates.forEach(function (id) {
      var d = getD(id);
      var bd = indexBreakdown(d);
      var sim = Object.assign({}, state.sim, { deposit: d.rent.deposit, monthly: d.rent.monthly, maint: d.rent.maint });
      var c = calcSim(d, b, sim);
      entries.push({
        kind: 'district', id: d.id, name: d.name, short: d.short, typeLabel: DATA.TYPE_META[d.typeKey].label,
        pop: d.pop, index: bd.score, school: d.schools.score, pref: Math.round(prefScore(d, state.weights)),
        deposit: d.rent.deposit, monthly: d.rent.monthly, dailyBep: c.dailyBep, net: c.monthlyNet, payback: c.payback,
        strengths: d.strengths.slice(0, 2).join(' · '), cautions: d.cautions.slice(0, 2).join(' · ')
      });
    });
    state.customCandidates.forEach(function (cc) {
      var sim = Object.assign({}, state.sim, { deposit: cc.deposit, monthly: cc.rent, maint: state.sim.maint });
      var c = calcSim({ id: cc.id, ages: { teen: 0, twenties: 0, thirties: 0, forties: 0, fifties: 0, sixties: 0 }, households: { total: 0, single: 0, two: 0, family: 0, large: 0 }, demand: { shares: { resident: 1, worker: 0, floating: 0 } }, life: { transit: 50, parking: 50, medical: 50, mart: 50, park: 50, culture: 50, safety: 50, edu: 50, work: 50, view: 50 }, schools: { score: cc.school } }, b, sim);
      entries.push({
        kind: 'custom', id: cc.id, name: cc.name, short: cc.name, typeLabel: '직접 입력 후보',
        pop: cc.pop, index: Math.round(cc.pref * 0.6 + cc.school * 0.4), school: cc.school, pref: cc.pref,
        deposit: cc.deposit, monthly: cc.rent, dailyBep: c.dailyBep, net: c.monthlyNet, payback: c.payback,
        strengths: cc.strengths || '직접 입력', cautions: cc.cautions || '직접 입력'
      });
    });
    return entries;
  }

  function renderCompare() {
    var entries = buildEntries();
    var total = state.candidates.length + state.customCandidates.length;
    $('candCount').textContent = total;

    $('candChips').innerHTML = state.candidates.length ? state.candidates.map(function (id) {
      var d = getD(id);
      return '<span class="cand-chip"><svg aria-hidden="true"><use href="#ico-pin"/></svg>' + esc(d.short) + '<button type="button" data-remove="' + id + '" aria-label="' + esc(d.short) + ' 후보에서 빼기">✕</button></span>';
    }).join('') : '<span class="small muted">후보가 없습니다. 01에서 [후보지에 추가]를 누르거나 커스텀 후보를 추가하세요.</span>';

    $('customChips').innerHTML = state.customCandidates.map(function (cc) {
      return '<span class="cand-chip" style="border-color:#DCCEFF"><svg aria-hidden="true"><use href="#ico-memo"/></svg>' + esc(cc.name) + ' <b style="color:#7C3AED;font-size:.66rem">직접 입력</b><button type="button" data-remove-custom="' + esc(cc.id) + '" aria-label="' + esc(cc.name) + ' 삭제">✕</button></span>';
    }).join('');

    $('compareChart').innerHTML = compareBarsSVG(entries);

    if (!entries.length) {
      $('compareTable').innerHTML = '<div class="small muted" style="padding:20px;text-align:center">비교할 후보가 없습니다.</div>';
    } else {
      var rows = [
        { label: '후보', get: function (e) { return esc(e.name) + (e.kind === 'custom' ? ' <span class="badge badge-violet" style="font-size:.6rem">직접 입력</span>' : ''); }, noBest: true },
        { label: '상권 유형', get: function (e) { return esc(e.typeLabel); }, noBest: true },
        { label: '배후 인구 (명)', get: function (e) { return nfmt(e.pop); }, num: true, dir: 'high', raw: function (e) { return e.pop; } },
        { label: '종합 입지 지수', get: function (e) { return e.index + '점' + (e.kind === 'custom' ? ' (추정)' : ''); }, num: true, dir: 'high', raw: function (e) { return e.index; } },
        { label: '학군 점수', get: function (e) { return e.school + '점'; }, num: true, dir: 'high', raw: function (e) { return e.school; } },
        { label: '가중 생활 선호도', get: function (e) { return e.pref + '점'; }, num: true, dir: 'high', raw: function (e) { return e.pref; } },
        { label: '보증금 (만원)', get: function (e) { return nfmt(e.deposit); }, num: true, dir: 'low', raw: function (e) { return e.deposit; } },
        { label: '월세 (만원)', get: function (e) { return nfmt(e.monthly); }, num: true, dir: 'low', raw: function (e) { return e.monthly; } },
        { label: '일 최소 필요 손님', get: function (e) { return isFinite(e.dailyBep) ? nfmt(e.dailyBep) + '명' : '—'; }, num: true, dir: 'low', raw: function (e) { return e.dailyBep; } },
        { label: '월 예상 순수익 (만원)', get: function (e) { return signed(e.net); }, num: true, dir: 'high', raw: function (e) { return e.net; } },
        { label: '보증금 회수 개월', get: function (e) { return e.payback === null ? '회수 불가' : (e.payback === 0 ? '—' : nfmt(e.payback) + '개월'); }, num: true, dir: 'low', raw: function (e) { return e.payback === null ? Infinity : (e.payback === 0 ? 0 : e.payback); } },
        { label: '강점', get: function (e) { return esc(e.strengths); }, noBest: true },
        { label: '주의', get: function (e) { return esc(e.cautions); }, noBest: true }
      ];
      var thead = '<thead><tr><th>비교 항목</th>' + entries.map(function (e) { return '<th>' + esc(e.short) + '</th>'; }).join('') + '</tr></thead>';
      var tbody = '<tbody>' + rows.map(function (r) {
        var cells = entries.map(function (e) { return { e: e, v: r.raw ? r.raw(e) : null }; });
        var bestIdx = -1;
        if (!r.noBest && entries.length >= 2) {
          var valid = cells.filter(function (c) { return isFinite(c.v); });
          if (valid.length >= 2) {
            var bestV = r.dir === 'high' ? Math.max.apply(null, valid.map(function (c) { return c.v; })) : Math.min.apply(null, valid.map(function (c) { return c.v; }));
            var allSame = valid.every(function (c) { return c.v === bestV; });
            if (!allSame) {
              cells.forEach(function (c, i) { if (c.v === bestV) bestIdx = i; });
            }
          }
        }
        return '<tr><td>' + r.label + '</td>' + cells.map(function (c, i) {
          return '<td' + (i === bestIdx ? ' class="best"' : '') + '>' + r.get(c.e) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody>';
      $('compareTable').innerHTML = '<table class="tbl" style="min-width:' + Math.max(560, 180 + entries.length * 190) + 'px">' + thead + tbody + '</table>';
    }

    var addBtn = $('btnAddCand2');
    var inCand = state.candidates.indexOf(state.districtId) >= 0;
    addBtn.disabled = inCand || total >= 3;
    addBtn.textContent = inCand ? '현재 권역은 이미 후보' : (total >= 3 ? '후보 3곳 가득 참' : '현재 권역 후보에 추가');
  }

  /* ---------- rendering: portals & category comparison (built once) ---------- */
  function renderStatics() {
    $('portalGrid').innerHTML = DATA.PORTALS.map(function (p) {
      return '<a class="portal-card" href="' + p.url + '" target="_blank" rel="noopener noreferrer">' +
        '<div class="portal-top"><svg aria-hidden="true"><use href="#' + p.icon + '"/></svg><div><div class="portal-name">' + esc(p.name) + '</div><div class="portal-use">' + esc(p.use) + '</div></div></div>' +
        '<div class="portal-desc">' + esc(p.desc) + '</div>' +
        '<span class="portal-go">공식 포털 열기 ↗ <svg aria-hidden="true"><use href="#ico-arrow"/></svg></span></a>';
    }).join('');
    var ct = DATA.COMPARE_TABLE;
    $('compareCatTable').innerHTML = '<table class="tbl" style="min-width:760px"><thead><tr>' +
      ct.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      ct.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table>';
  }

  /* ---------- checklist ---------- */
  function buildChecklist() {
    $('checklistList').innerHTML = CHECKLIST.map(function (c) {
      var on = !!state.checklist[c.id];
      return '<label class="cl-item' + (on ? ' on' : '') + '" data-cid="' + c.id + '"><input type="checkbox" ' + (on ? 'checked' : '') + ' aria-label="' + esc(c.label) + '"><span><b>' + esc(c.label) + '</b><small>' + esc(c.hint) + '</small></span></label>';
    }).join('');
    updateChecklistProgress();
  }
  function updateChecklistProgress() {
    var done = CHECKLIST.filter(function (c) { return !!state.checklist[c.id]; }).length;
    var el = $('clProgress');
    if (el) el.textContent = done + ' / ' + CHECKLIST.length + ' 확인';
  }

  /* ---------- report ---------- */
  function reportModel() {
    var d = getD(state.districtId);
    var b = getB(state.businessId);
    var bd = indexBreakdown(d);
    var meta = DATA.TYPE_META[d.typeKey];
    var c = calcSim(d, b);
    var fit = fitOf(d, b);
    var ws = prefScore(d, state.weights);
    var tp = topPrefOf(d, state.weights);
    var done = CHECKLIST.filter(function (x) { return !!state.checklist[x.id]; }).length;
    return { d: d, b: b, bd: bd, meta: meta, c: c, fit: fit, ws: ws, tp: tp, done: done };
  }
  function renderReport() {
    var m = reportModel();
    var d = m.d, b = m.b, c = m.c, bd = m.bd;
    var dateStr = state.reportDate || todayISO();
    var memo = state.reportMemo || '';
    var paybackTxt = c.payback === null ? '회수 불가(월 적자)' : (c.payback === 0 ? '보증금 없음' : nfmt(c.payback) + '개월');
    var bepTxt = isFinite(c.dailyBep) ? nfmt(c.dailyBep) + '명' : '—';
    var html =
      '<div class="rp-head">' +
        '<div class="rp-brand"><svg aria-hidden="true"><use href="#ico-logo"/></svg><div><b>상권해독 리포트</b><small>상권해독 (TradeDecode) v1.0 · 입지·손익분기 해독 요약</small></div></div>' +
        '<div class="rp-date">확인일 ' + esc(dateStr) + ' · 출력 ' + esc(todayISO()) + '</div>' +
      '</div>' +
      '<div class="rp-title">' + esc(d.name) + ' — ' + esc(b.name) + ' 입지 해독 요약</div>' +
      '<p class="rp-sub">' + esc(d.region) + ' · ' + esc(m.meta.label) + ' · 고객 응대용 요약 <span class="badge badge-example">예시·참고 모델 기반</span></p>' +
      '<div class="rp-meta">' +
        '<div><span>종합 입지 지수</span>' + bd.score + ' / 100점</div>' +
        '<div><span>상권 유형</span>' + esc(m.meta.label) + '</div>' +
        '<div><span>배후 인구(예시)</span>' + nfmt(d.pop) + '명 · ' + nfmt(d.households.total) + '가구</div>' +
      '</div>' +
      '<div class="rp-two">' +
        '<div class="rp-sec"><h4>5축 입지 점수 (가중치 공개)</h4><div class="rp-kv">' +
          bd.parts.map(function (p) { return '<div><b>' + p.label + '</b> ' + p.val + ' × ' + Math.round(p.w * 100) + '%</div>'; }).join('') +
        '</div></div>' +
        '<div class="rp-sec"><h4>' + esc(b.name) + ' 손익분기 요약</h4><div class="rp-kv">' +
          '<div>일 최소 필요 손님 <b>' + bepTxt + '</b></div><div>하루 예상 손님 <b>' + nfmt(c.daily) + '명</b></div>' +
          '<div>월 고정비 <b>' + nfmt(c.fixed) + '만원</b></div><div>월 예상 순수익 <b>' + signed(c.monthlyNet) + '만원</b></div>' +
          '<div>보증금 회수 <b>' + paybackTxt + '</b></div><div>업종 적합도 <b>' + m.fit + '점(' + fitLabel(m.fit) + ')</b></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="rp-two">' +
        '<div class="rp-sec"><h4>학군·교육·육아</h4><p>초 ' + d.schools.elem + '개교 · 중 ' + d.schools.mid + ' · 고 ' + d.schools.high + ' · 학원 ' + nfmt(d.schools.academies) + '곳 · 도서관 ' + d.schools.libraries + '관 · 키즈/돌봄 ' + d.schools.kids + '곳</p><p>학령인구 선호도 <b>' + d.schools.score + '점</b> · ' + esc(d.schools.assignment) + '</p></div>' +
        '<div class="rp-sec"><h4>임대 조건(예시) · 가중 선호도</h4><p>보증금 <b>' + nfmt(d.rent.deposit) + '만원</b> · 월세 <b>' + nfmt(d.rent.monthly) + '만원</b> · 관리비 <b>' + nfmt(d.rent.maint) + '만원</b></p><p>가중 생활 선호도 <b>' + m.ws.toFixed(1) + '점</b> · 선호 1순위 <b>' + esc(m.tp.label) + '</b> · 1인 가구 ' + d.households.single + '%</p></div>' +
      '</div>' +
      '<div class="rp-sec"><h4>강점 신호</h4><ul>' + d.strengths.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="rp-sec"><h4>주의 신호</h4><ul>' + d.cautions.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="rp-sec"><h4>현장 임장 체크리스트 (' + m.done + ' / ' + CHECKLIST.length + ' 확인)</h4><div class="rp-check">' +
        CHECKLIST.map(function (x) { var ok = !!state.checklist[x.id]; return '<span class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '○') + ' ' + esc(x.label) + '</span>'; }).join('') +
      '</div></div>' +
      '<div class="rp-sec"><h4>중개인 메모' + (state.schoolMemo[d.id] ? ' · 학군 메모' : '') + '</h4><div class="rp-memo">' + (memo ? esc(memo) : '메모 없음') + (state.schoolMemo[d.id] ? '\n[학군 메모] ' + esc(state.schoolMemo[d.id]) : '') + '</div></div>' +
      '<div class="rp-note"><b>데이터 출처·한계 고지.</b> 이 리포트의 내장 수치는 공개 통계의 구조를 참고해 자체 구성한 "구조화 예시·참고 시뮬레이션 모델"이며 실제 공식 통계가 아닙니다. GitHub Pages 정적 웹앱이라 공공 API를 실시간 호출하지 않습니다. 계약·출점 전 소상공인365(bigdata.sbiz.or.kr), 서울시 우리마을가게 상권분석(golmok.seoul.go.kr), KOSIS(kosis.kr), 통계지리정보서비스 SGIS(sgis.kostat.go.kr), 학교알리미(schoolinfo.go.kr), 공공데이터포털(data.go.kr)에서 최종 실측하세요. 손익 계산은 단순 시뮬레이션이며 세금·시설투자·권리금은 제외됩니다.</div>';
    $('reportSheet').innerHTML = html;
  }

  /* ---------- CSV / JSON analyzer ---------- */
  var lastDataset = null;

  function parseCSVText(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false;
        } else cur += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
      else if (ch === '\r') { /* skip */ }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
    if (rows.length < 2) throw new Error('CSV에 헤더와 데이터 행이 2줄 이상 필요합니다.');
    var headers = rows[0].map(function (h, i) { return (String(h).trim() || ('컬럼' + (i + 1))); });
    var out = [];
    for (var r = 1; r < rows.length; r++) {
      var obj = {};
      headers.forEach(function (h, ci) { obj[h] = rows[r][ci] != null ? String(rows[r][ci]).trim() : ''; });
      out.push(obj);
    }
    return { headers: headers, rows: out };
  }
  function parseJSONText(text) {
    var j = JSON.parse(text);
    var arr = null;
    if (Array.isArray(j)) arr = j;
    else if (j && typeof j === 'object') {
      var keys = Object.keys(j);
      for (var i = 0; i < keys.length; i++) {
        if (Array.isArray(j[keys[i]]) && j[keys[i]].length && typeof j[keys[i]][0] === 'object') { arr = j[keys[i]]; break; }
      }
      if (!arr) arr = [j];
    }
    if (!arr || !arr.length || typeof arr[0] !== 'object') throw new Error('JSON에서 객체 배열을 찾지 못했습니다.');
    var headers = [];
    arr.forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) { if (headers.indexOf(k) < 0) headers.push(k); });
    });
    var rows = arr.filter(function (o) { return o && typeof o === 'object'; }).map(function (o) {
      var r = {};
      headers.forEach(function (h) { r[h] = o[h] == null ? '' : (typeof o[h] === 'object' ? JSON.stringify(o[h]) : String(o[h])); });
      return r;
    });
    return { headers: headers, rows: rows };
  }
  function toNumber(v) {
    if (v === null || v === undefined) return NaN;
    var s = String(v).trim().replace(/,/g, '');
    if (s === '') return NaN;
    if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
    return Number(s);
  }
  function analyzeDataset(name, size, ds) {
    var headers = ds.headers, rows = ds.rows;
    var numericCols = [], catCols = [], colStats = {};
    headers.forEach(function (h) {
      var nums = [], nonEmpty = 0, counts = {};
      rows.forEach(function (r) {
        var raw = r[h];
        if (raw !== '' && raw != null) nonEmpty++;
        var n = toNumber(raw);
        if (isFinite(n)) nums.push(n);
        var key = String(raw == null ? '(빈값)' : raw);
        counts[key] = (counts[key] || 0) + 1;
      });
      var isNum = nums.length >= 2 && nums.length >= nonEmpty * 0.8;
      if (isNum) {
        var sum = nums.reduce(function (s, v) { return s + v; }, 0);
        var sorted = nums.slice().sort(function (a, b) { return a - b; });
        var mid = Math.floor(sorted.length / 2);
        var median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        var stat = { count: nums.length, sum: sum, avg: sum / nums.length, min: sorted[0], max: sorted[sorted.length - 1], median: median };
        numericCols.push(h); colStats[h] = stat;
      } else {
        var uniq = Object.keys(counts).length;
        if (uniq >= 1 && uniq <= 40) catCols.push(h);
        colStats[h] = { unique: uniq, counts: counts };
      }
    });
    lastDataset = { name: name, size: size, ds: ds, headers: headers, numericCols: numericCols, catCols: catCols, colStats: colStats };
    renderCsvResult('', '');
  }
  function renderCsvResult(pickNum, pickCat) {
    var D = lastDataset;
    if (!D) return;
    var el = $('csvResult');
    var numCol = D.numericCols.indexOf(pickNum) >= 0 ? pickNum : D.numericCols[0];
    var catCol = D.catCols.indexOf(pickCat) >= 0 ? pickCat : D.catCols[0];
    var html = '<div class="row" style="margin-bottom:8px">' +
      '<span class="badge badge-teal"><svg aria-hidden="true"><use href="#ico-csv"/></svg>' + esc(D.name) + ' · ' + nfmt(D.ds.rows.length) + '행 × ' + D.headers.length + '열</span>' +
      '<span class="badge badge-blue">숫자 컬럼 ' + D.numericCols.length + '개</span>' +
      '<span class="badge badge-violet">범주 컬럼 ' + D.catCols.length + '개</span>' +
      '<span class="badge badge-honest"><svg aria-hidden="true"><use href="#ico-shield"/></svg>외부 전송 0건 · 브라우저 내 처리</span>' +
      '</div>';
    if (D.numericCols.length) {
      html += '<div class="row" style="margin-bottom:8px"><label for="csvNumSel" class="small" style="font-weight:800">분포 차트 숫자 컬럼</label>' +
        '<select class="sel" id="csvNumSel" style="width:auto;min-width:180px">' + D.numericCols.map(function (c) { return '<option value="' + esc(c) + '"' + (c === numCol ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>';
    }
    if (D.catCols.length) {
      html += '<div class="row" style="margin-bottom:8px"><label for="csvCatSel" class="small" style="font-weight:800">빈도 차트 범주 컬럼</label>' +
        '<select class="sel" id="csvCatSel" style="width:auto;min-width:180px">' + D.catCols.map(function (c) { return '<option value="' + esc(c) + '"' + (c === catCol ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>';
    }
    html += '<div class="csv-cols">';
    if (numCol) {
      var st = D.colStats[numCol];
      var nums = D.ds.rows.map(function (r) { return toNumber(r[numCol]); }).filter(function (v) { return isFinite(v); });
      var min = Math.min.apply(null, nums), max = Math.max.apply(null, nums);
      var nb = 8, bins = [];
      for (var i = 0; i < nb; i++) bins.push({ count: 0 });
      if (max === min) bins[0].count = nums.length;
      else nums.forEach(function (v) { var bi = Math.min(nb - 1, Math.floor((v - min) / (max - min) * nb)); bins[bi].count++; });
      html += '<div class="card" style="box-shadow:none;background:rgba(246,250,255,.8)"><div class="card-title" style="font-size:.9rem">' + esc(numCol) + ' 분포</div>' +
        '<div class="chart-box">' + histogramSVG(bins, min, max) + '</div>' +
        '<div class="stat-list" style="margin-top:8px">' +
          '<div class="stat-row"><span>건수</span><b>' + nfmt(st.count) + '</b></div>' +
          '<div class="stat-row"><span>합계</span><b>' + nfmt(st.sum) + '</b></div>' +
          '<div class="stat-row"><span>평균</span><b>' + Math.round(st.avg * 100) / 100 + '</b></div>' +
          '<div class="stat-row"><span>중앙값</span><b>' + Math.round(st.median * 100) / 100 + '</b></div>' +
          '<div class="stat-row"><span>최소 ~ 최대</span><b>' + nfmt(st.min) + ' ~ ' + nfmt(st.max) + '</b></div>' +
        '</div></div>';
    } else {
      html += '<div class="card" style="box-shadow:none"><div class="small muted">숫자형 컬럼이 감지되지 않았습니다.</div></div>';
    }
    if (catCol) {
      var cs = D.colStats[catCol];
      var list = Object.keys(cs.counts).map(function (k) { return { label: k, count: cs.counts[k] }; }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);
      html += '<div class="card" style="box-shadow:none;background:rgba(246,250,255,.8)"><div class="card-title" style="font-size:.9rem">' + esc(catCol) + ' 빈도 (상위 ' + list.length + '/' + cs.unique + ')</div>' +
        '<div class="chart-box">' + catBarsSVG(list) + '</div></div>';
    } else {
      html += '<div class="card" style="box-shadow:none"><div class="small muted">범주형 컬럼이 감지되지 않았습니다.</div></div>';
    }
    html += '</div>';

    var preview = D.ds.rows.slice(0, 8);
    html += '<div class="tbl-wrap" style="margin-top:12px"><table class="tbl" style="min-width:' + Math.max(480, D.headers.length * 120) + 'px"><thead><tr>' +
      D.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      preview.map(function (r) { return '<tr>' + D.headers.map(function (h) { return '<td>' + esc(r[h]) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>' +
      '<div class="small muted" style="margin-top:6px">미리보기 ' + preview.length + '행 / 전체 ' + nfmt(D.ds.rows.length) + '행 · 파일은 서버로 전송되지 않고 이 브라우저 안에서만 집계됩니다.</div>';
    el.innerHTML = html;

    var selN = $('csvNumSel'); if (selN) selN.addEventListener('change', function () { renderCsvResult(selN.value, catCol); });
    var selC = $('csvCatSel'); if (selC) selC.addEventListener('change', function () { renderCsvResult(numCol, selC.value); });
  }
  function handleCsvText(name, size, text) {
    try {
      var ds;
      var trimmed = String(text || '').trim();
      if (/\.json$/i.test(name) || /^[\{\[]/.test(trimmed)) ds = parseJSONText(trimmed);
      else ds = parseCSVText(text);
      if (!ds.rows.length) throw new Error('데이터 행이 없습니다.');
      analyzeDataset(name, size, ds);
      toast(name + ' 분석 완료 — ' + nfmt(ds.rows.length) + '행 · ' + ds.headers.length + '열 (브라우저 내 처리)');
    } catch (err) {
      $('csvResult').innerHTML = '<div class="notice"><svg aria-hidden="true"><use href="#ico-warn"/></svg><div><b>파일을 읽지 못했습니다.</b> ' + esc(err.message || err) + ' — CSV(첫 줄 헤더, 쉼표 구분) 또는 객체 배열 JSON 파일인지 확인해 주세요.</div></div>';
      toast('CSV/JSON 분석 실패 — 형식을 확인해 주세요.');
    }
  }
  function handleCsvFile(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast('5MB 이하 파일을 권장합니다.'); return; }
    var reader = new FileReader();
    reader.onload = function () { handleCsvText(file.name || 'upload', file.size, String(reader.result)); };
    reader.onerror = function () { toast('파일을 읽지 못했습니다.'); };
    reader.readAsText(file, 'utf-8');
  }

  /* ---------- backup / download ---------- */
  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }
  function stamp() {
    var d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  }
  function buildTXT() {
    var m = reportModel();
    var d = m.d, b = m.b, c = m.c, bd = m.bd;
    var lines = [];
    lines.push('상권해독 (TradeDecode) v1.0 — 입지 해독 리포트');
    lines.push('확인일: ' + (state.reportDate || todayISO()) + ' / 출력: ' + todayISO());
    lines.push('대상 권역: ' + d.name + ' (' + d.region + ')');
    lines.push('상권 유형: ' + m.meta.label);
    lines.push('종합 입지 지수: ' + bd.score + ' / 100');
    bd.parts.forEach(function (p) { lines.push('  - ' + p.label + ': ' + p.val + ' × ' + Math.round(p.w * 100) + '% = ' + f(p.contrib)); });
    lines.push('배후 인구(예시): ' + nfmt(d.pop) + '명 / 총 가구: ' + nfmt(d.households.total) + '가구 (1인 ' + d.households.single + '%)');
    lines.push('강점: ' + d.strengths.join(' / '));
    lines.push('주의: ' + d.cautions.join(' / '));
    lines.push('');
    lines.push('[' + b.name + ' 손익분기]');
    lines.push('보증금 ' + nfmt(c.deposit) + '만 / 월세 ' + nfmt(c.monthly) + '만 / 관리비 ' + nfmt(c.maint) + '만 / 인건비 ' + nfmt(c.staff) + '만');
    lines.push('원가율 ' + Math.round(c.costRate) + '% / 객단가 ' + nfmt(c.avgPrice) + '원 / 하루 예상 손님 ' + nfmt(c.daily) + '명 / 월 영업일 ' + c.days + '일');
    lines.push('월 고정비: ' + nfmt(c.fixed) + '만원');
    lines.push('일 최소 필요 손님: ' + (isFinite(c.dailyBep) ? nfmt(c.dailyBep) + '명' : '—'));
    lines.push('월 예상 순수익: ' + signed(c.monthlyNet) + '만원');
    lines.push('보증금 회수: ' + (c.payback === null ? '회수 불가' : (c.payback === 0 ? '보증금 없음' : nfmt(c.payback) + '개월')));
    c.scenarios.forEach(function (s) { lines.push('  매출 ' + (s.pct > 0 ? '+' : '') + s.pct + '% → 월매출 ' + nfmt(s.sales) + '만 / 순수익 ' + signed(s.net) + '만'); });
    lines.push('');
    lines.push('[학군·육아] 초 ' + d.schools.elem + ' / 중 ' + d.schools.mid + ' / 고 ' + d.schools.high + ' / 학원 ' + nfmt(d.schools.academies) + ' / 학령 점수 ' + d.schools.score);
    lines.push('[가중 생활 선호도] ' + m.ws.toFixed(1) + '점 (1순위 ' + m.tp.label + ')');
    lines.push('[임장 체크리스트] ' + m.done + ' / ' + CHECKLIST.length);
    CHECKLIST.forEach(function (x) { lines.push('  ' + (state.checklist[x.id] ? '[v]' : '[ ]') + ' ' + x.label); });
    lines.push('[중개인 메모] ' + (state.reportMemo || '메모 없음'));
    if (state.schoolMemo[d.id]) lines.push('[학군 메모] ' + state.schoolMemo[d.id]);
    lines.push('');
    lines.push(DATA.notice);
    return lines.join('\n');
  }
  function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
  function buildCSVOut() {
    var m = reportModel();
    var d = m.d, b = m.b, c = m.c, bd = m.bd;
    var rows = [['구분', '항목', '값']];
    rows.push(['기본', '브랜드', '상권해독 (TradeDecode) v1.0']);
    rows.push(['기본', '확인일', state.reportDate || todayISO()]);
    rows.push(['기본', '권역', d.name]);
    rows.push(['기본', '지역', d.region]);
    rows.push(['기본', '상권유형', m.meta.label]);
    rows.push(['지수', '종합입지지수', bd.score]);
    bd.parts.forEach(function (p) { rows.push(['지수', p.label + '(' + Math.round(p.w * 100) + '%)', p.val]); });
    rows.push(['인구', '배후인구(예시)', d.pop]);
    rows.push(['인구', '총가구(예시)', d.households.total]);
    rows.push(['인구', '1인가구비율(%)', d.households.single]);
    rows.push(['학군', '초등학교', d.schools.elem]);
    rows.push(['학군', '중학교', d.schools.mid]);
    rows.push(['학군', '고등학교', d.schools.high]);
    rows.push(['학군', '학원수', d.schools.academies]);
    rows.push(['학군', '학령인구선호도', d.schools.score]);
    rows.push(['선호도', '가중생활선호도', m.ws.toFixed(1)]);
    rows.push(['선호도', '1순위항목', m.tp.label]);
    rows.push(['손익', '업종', b.name]);
    rows.push(['손익', '업종적합도', m.fit]);
    rows.push(['손익', '보증금(만원)', c.deposit]);
    rows.push(['손익', '월세(만원)', c.monthly]);
    rows.push(['손익', '관리비(만원)', c.maint]);
    rows.push(['손익', '인건비(만원)', c.staff]);
    rows.push(['손익', '원가율(%)', c.costRate]);
    rows.push(['손익', '객단가(원)', c.avgPrice]);
    rows.push(['손익', '하루예상손님(명)', c.daily]);
    rows.push(['손익', '월고정비(만원)', c.fixed]);
    rows.push(['손익', '일최소필요손님(명)', isFinite(c.dailyBep) ? c.dailyBep : '']);
    rows.push(['손익', '월예상순수익(만원)', Math.round(c.monthlyNet)]);
    rows.push(['손익', '보증금회수(개월)', c.payback === null ? '회수불가' : c.payback]);
    c.scenarios.forEach(function (s) { rows.push(['시나리오', '매출 ' + (s.pct > 0 ? '+' : '') + s.pct + '% 월매출(만원)', Math.round(s.sales)]); rows.push(['시나리오', '매출 ' + (s.pct > 0 ? '+' : '') + s.pct + '% 순수익(만원)', Math.round(s.net)]); });
    CHECKLIST.forEach(function (x) { rows.push(['체크리스트', x.label, state.checklist[x.id] ? '확인' : '미확인']); });
    rows.push(['메모', '중개인메모', state.reportMemo || '']);
    rows.push(['고지', '데이터출처·한계', DATA.notice]);
    return '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }
  function buildReportHTML() {
    var m = reportModel();
    var title = '상권해독 리포트 — ' + m.d.short + ' (' + (state.reportDate || todayISO()) + ')';
    var css = 'body{margin:0;background:#F4F9FF;color:#0F1E46;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;line-height:1.55}' +
      '.sheet{max-width:820px;margin:24px auto;background:#fff;padding:28px;border-radius:18px;border:1px solid #DCE7F8}' +
      '.rp-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:12px;border-bottom:2.5px solid #2563EB;flex-wrap:wrap}' +
      '.rp-brand{display:flex;align-items:center;gap:9px}.rp-brand b{font-size:1.15rem;font-weight:900;display:block}.rp-brand small{font-size:.68rem;color:#647196;font-weight:800}' +
      '.rp-date{font-size:.74rem;font-weight:800;color:#334066}.rp-title{font-size:1.18rem;font-weight:900;margin:14px 0 4px}.rp-sub{font-size:.74rem;color:#647196;font-weight:700;margin:0 0 12px}' +
      '.rp-meta{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}.rp-meta div{background:#F6FAFF;border:1px solid #EAF1FC;border-radius:11px;padding:7px 10px;font-size:.72rem;font-weight:800}.rp-meta span{display:block;font-size:.64rem;color:#647196;font-weight:700}' +
      '.rp-two{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.rp-sec{margin-top:12px}.rp-sec h4{font-size:.84rem;font-weight:900;margin:0 0 6px;padding-bottom:4px;border-bottom:1px dashed #CFDDF5}' +
      '.rp-sec p,.rp-sec li{font-size:.76rem;line-height:1.62;color:#334066;margin:0 0 3px}.rp-kv{display:grid;grid-template-columns:repeat(2,1fr);gap:4px 10px;font-size:.74rem}' +
      '.rp-check{display:grid;grid-template-columns:repeat(2,1fr);gap:2px 12px;font-size:.72rem}.rp-check .ok{color:#047857;font-weight:800}.rp-check .no{color:#647196}' +
      '.rp-note{margin-top:12px;padding:9px 11px;border-radius:10px;background:#FFF7E4;border:1px solid #FBD9B5;font-size:.68rem;color:#7A4A10;line-height:1.6}' +
      '.rp-memo{margin-top:6px;padding:9px 11px;border-radius:10px;background:#F6FAFF;border:1px solid #EAF1FC;font-size:.75rem;white-space:pre-wrap;min-height:38px;line-height:1.6}' +
      '.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.62rem;font-weight:900;background:#FFF3D6;color:#B45309;border:1px solid #F9D98E}' +
      '@media print{body{background:#fff}.sheet{border:0;margin:0;padding:0;max-width:none}}';
    var html = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title><style>' + css + '</style></head><body><div class="sheet">' +
      $('reportSheet').innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '') + '</div></body></html>';
    return html;
  }
  function buildBackupJSON() {
    return JSON.stringify({ app: 'tradedecode', version: DATA.version, exportedAt: new Date().toISOString(), state: state }, null, 2);
  }
  function restoreBackup(text) {
    try {
      var j = JSON.parse(text);
      if (!j || (j.app !== 'tradedecode' && !j.state)) throw new Error('상권해독 JSON 백업 파일이 아닙니다.');
      var next = normalizeState(j.state || j);
      if (!next.sim) next.sim = defaultSim(getD(next.districtId), getB(next.businessId));
      state = next;
      saveState();
      applyFont(); applyGuide();
      syncSliders(); renderPresets();
      buildChecklist();
      syncSimInputs();
      $('reportMemo').value = state.reportMemo;
      $('reportDate').value = state.reportDate;
      $('districtSelect').value = state.districtId;
      $('bizSelectSim').value = state.businessId;
      $('bizSelectDemo').value = state.businessId;
      renderAll();
      toast('백업을 복원했습니다.');
    } catch (e) {
      toast('복원 실패 — ' + (e.message || 'JSON 형식을 확인해 주세요.'));
    }
  }

  /* ---------- share ---------- */
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { legacyCopy(text, okMsg); });
    } else legacyCopy(text, okMsg);
  }
  function legacyCopy(text, okMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      toast(ok ? okMsg : '복사할 내용을 선택해 주세요.');
    } catch (e) { toast('복사에 실패했습니다.'); }
  }
  function shareApp() {
    var url = location.href.split('#')[0];
    var data = {
      title: '상권해독 (TradeDecode)',
      text: '상권 입지·손익분기·학군·생활선호도 해독 무료 도우미 — 상권해독 (TradeDecode)',
      url: url
    };
    if (navigator.share) {
      navigator.share(data).then(function () { toast('공유 창을 열었습니다.'); }, function () {
        copyText(data.text + ' ' + data.url, '공유 문구와 주소를 복사했습니다.');
      });
    } else copyText(data.text + ' ' + data.url, '공유 문구와 주소를 복사했습니다.');
  }
  function shareReport() {
    var m = reportModel();
    var d = m.d, b = m.b, c = m.c, bd = m.bd;
    var url = location.href.split('#')[0];
    var text = '[상권해독 리포트] ' + d.name + ' — 종합 입지 지수 ' + bd.score + '점 (' + m.meta.label + '), ' +
      b.name + ' 일 최소 필요 손님 ' + (isFinite(c.dailyBep) ? nfmt(c.dailyBep) + '명' : '—') +
      ' · 월 예상 순수익 ' + signed(c.monthlyNet) + '만원 · 보증금 회수 ' + (c.payback === null ? '회수 불가' : (c.payback === 0 ? '보증금 없음' : nfmt(c.payback) + '개월')) +
      ' · 임장 체크 ' + m.done + '/' + CHECKLIST.length + ' (예시·참고 모델, 계약 전 공공 포털 실측 필요)';
    var data = { title: '상권해독 리포트 — ' + d.short, text: text, url: url };
    if (navigator.share) {
      navigator.share(data).then(function () { toast('리포트 공유 창을 열었습니다.'); }, function () {
        copyText(text + ' ' + url, '리포트 공유 문구와 주소를 복사했습니다.');
      });
    } else copyText(text + ' ' + url, '리포트 공유 문구와 주소를 복사했습니다.');
  }

  /* ---------- state mutations ---------- */
  function setDistrict(id) {
    if (!DISTRICTS.some(function (d) { return d.id === id; })) return;
    state.districtId = id;
    var d = getD(id), b = getB(state.businessId);
    state.sim.deposit = d.rent.deposit;
    state.sim.monthly = d.rent.monthly;
    state.sim.maint = d.rent.maint;
    state.sim.dailyCustomers = Math.max(1, Math.round(b.baseCustomers * fitOf(d, b) / 100));
    $('districtSelect').value = id;
    syncSimInputs();
    renderAll();
    saveState();
  }
  function setBusiness(id) {
    if (!BIZ.some(function (b) { return b.id === id; })) return;
    state.businessId = id;
    var d = getD(state.districtId), b = getB(id);
    state.sim.staff = b.staff;
    state.sim.costRate = b.costRate;
    state.sim.avgPrice = b.avgPrice;
    state.sim.dailyCustomers = Math.max(1, Math.round(b.baseCustomers * fitOf(d, b) / 100));
    $('bizSelectSim').value = id;
    $('bizSelectDemo').value = id;
    syncSimInputs();
    renderAll();
    saveState();
  }
  function applyCustomerType(cid) {
    var c = CUST.find(function (x) { return x.id === cid; });
    if (!c) return;
    state.customerType = c.id;
    state.weights = Object.assign({}, c.weights);
    syncSliders();
    renderPresets();
    renderPrefOutputs();
    renderCompare();
    renderReport();
    saveState();
    toast('가중치 프리셋: ' + c.name);
  }
  function toggleCandidate(id) {
    if (!DISTRICTS.some(function (d) { return d.id === id; })) return;
    var idx = state.candidates.indexOf(id);
    if (idx >= 0) {
      state.candidates.splice(idx, 1);
      toast('후보지에서 뺐습니다.');
    } else {
      if (state.candidates.length + state.customCandidates.length >= 3) { toast('후보지는 최대 3곳까지 비교할 수 있습니다.'); return; }
      state.candidates.push(id);
      toast('후보지에 추가했습니다. (' + (state.candidates.length + state.customCandidates.length) + '/3)');
    }
    renderDistrictGrid();
    renderDashboard();
    renderCompare();
    saveState();
  }
  function renderAll() {
    renderDashboard();
    renderHeroPreview();
    renderDistrictGrid();
    renderDemo();
    renderSchool();
    renderPrefOutputs();
    renderSimOutputs();
    renderCompare();
    renderReport();
  }

  /* ---------- font / guide ---------- */
  var FONT_LABELS = ['글씨 보통', '글씨 크게', '글씨 아주 크게'];
  function applyFont() {
    var step = state.fontStep % 3;
    document.documentElement.setAttribute('data-font', ['md', 'lg', 'xl'][step]);
    $('fontLabel').textContent = FONT_LABELS[step];
    $('btnFont').setAttribute('aria-pressed', step > 0 ? 'true' : 'false');
  }
  function applyGuide() {
    var body = $('pggBody'), btn = $('pggToggle');
    if (state.guideOpen) {
      body.classList.remove('hide'); btn.textContent = '접기'; btn.setAttribute('aria-expanded', 'true');
    } else {
      body.classList.add('hide'); btn.textContent = '펼치기'; btn.setAttribute('aria-expanded', 'false');
    }
  }

  /* ---------- init & events ---------- */
  function buildSelects() {
    $('districtSelect').innerHTML = DISTRICTS.map(function (d) {
      return '<option value="' + d.id + '">' + esc(d.short) + ' — ' + esc(d.name) + '</option>';
    }).join('');
    $('districtSelect').value = state.districtId;
    var bizOpts = BIZ.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + '</option>'; }).join('');
    $('bizSelectSim').innerHTML = bizOpts;
    $('bizSelectDemo').innerHTML = bizOpts;
    $('bizSelectSim').value = state.businessId;
    $('bizSelectDemo').value = state.businessId;
  }

  function bindAll() {
    $('btnHeaderShare').addEventListener('click', shareApp);
    $('btnShareReport').addEventListener('click', shareReport);
    $('btnTopPrint').addEventListener('click', function () { window.print(); });
    $('btnPrint').addEventListener('click', function () { window.print(); });

    $('btnFont').addEventListener('click', function () {
      state.fontStep = (state.fontStep + 1) % 3;
      applyFont(); saveState();
      toast(FONT_LABELS[state.fontStep] + '로 바꿨습니다.');
    });

    $('pggToggle').addEventListener('click', function () {
      state.guideOpen = !state.guideOpen;
      applyGuide(); saveState();
    });

    $('districtSelect').addEventListener('change', function () { setDistrict(this.value); });
    $('bizSelectSim').addEventListener('change', function () { setBusiness(this.value); });
    $('bizSelectDemo').addEventListener('change', function () { setBusiness(this.value); });

    $('districtGrid').addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('.dcard') : null;
      if (card) setDistrict(card.getAttribute('data-id'));
    });

    $('btnFormula').addEventListener('click', openFormula);
    $('btnCloseFormula').addEventListener('click', closeFormula);
    $('formulaModal').addEventListener('click', function (e) { if (e.target === $('formulaModal')) closeFormula(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('formulaModal').hidden) closeFormula(); });

    $('btnToggleCand').addEventListener('click', function () { toggleCandidate(state.districtId); });
    $('btnAddCand2').addEventListener('click', function () { toggleCandidate(state.districtId); });
    $('btnClearCands').addEventListener('click', function () {
      state.candidates = []; state.customCandidates = [];
      renderDistrictGrid(); renderDashboard(); renderCompare(); saveState();
      toast('비교 후보를 모두 비웠습니다.');
    });
    $('candChips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-remove]') : null;
      if (b) toggleCandidate(b.getAttribute('data-remove'));
    });
    $('customChips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-remove-custom]') : null;
      if (!b) return;
      var cid = b.getAttribute('data-remove-custom');
      state.customCandidates = state.customCandidates.filter(function (c) { return c.id !== cid; });
      renderCompare(); saveState();
    });
    $('btnAddCustom').addEventListener('click', function () {
      var name = ($('custName').value || '').trim();
      if (!name) { toast('후보 이름을 입력해 주세요.'); $('custName').focus(); return; }
      if (state.candidates.length + state.customCandidates.length >= 3) { toast('후보지는 최대 3곳까지 비교할 수 있습니다.'); return; }
      state.customCandidates.push({
        id: 'c' + Date.now(),
        name: name.slice(0, 40),
        pop: clampNum($('custPop').value, 0, 1e8, 0),
        school: clampNum($('custSchool').value, 0, 100, 50),
        pref: clampNum($('custPref').value, 0, 100, 50),
        deposit: clampNum($('custDeposit').value, 0, 1e7, 0),
        rent: clampNum($('custRent').value, 0, 1e7, 0),
        strengths: ($('custStrengths').value || '').trim().slice(0, 120),
        cautions: ($('custCautions').value || '').trim().slice(0, 120)
      });
      ['custName', 'custPop', 'custSchool', 'custPref', 'custDeposit', 'custRent', 'custStrengths', 'custCautions'].forEach(function (id) { $(id).value = ''; });
      renderCompare(); saveState();
      toast('직접 입력 후보를 추가했습니다.');
    });

    // fit list & business select (demo)
    $('fitList').addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('.fit-row') : null;
      if (row) setBusiness(row.getAttribute('data-bid'));
    });
    $('fitList').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var row = e.target.closest ? e.target.closest('.fit-row') : null;
      if (row) { e.preventDefault(); setBusiness(row.getAttribute('data-bid')); }
    });

    // preference sliders
    $('sliderList').addEventListener('input', function (e) {
      var inp = e.target;
      if (!inp || inp.type !== 'range') return;
      var row = inp.closest('.slider-row');
      if (!row) return;
      var key = row.getAttribute('data-key');
      var v = Math.max(0, Math.min(5, Math.round(Number(inp.value) || 0)));
      state.weights[key] = v;
      var lab = $('wv-' + key);
      if (lab) lab.textContent = v;
      if (state.customerType !== 'custom') {
        state.customerType = 'custom';
        renderPresets();
      }
      renderPrefOutputs();
      renderCompare();
      renderReport();
      saveState();
    });
    $('presetRow').addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('.preset-chip') : null;
      if (!chip) return;
      var cid = chip.getAttribute('data-cid');
      if (cid === 'custom') return;
      applyCustomerType(cid);
    });
    $('btnResetWeights').addEventListener('click', function () {
      applyCustomerType('cafe-food');
      toast('가중치를 카페·외식 프리셋 기본값으로 되돌렸습니다.');
    });
    $('rankList').addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('.rank-row') : null;
      if (row) setDistrict(row.getAttribute('data-id'));
    });

    // simulator inputs
    ['simDeposit', 'simMonthly', 'simMaint', 'simStaff', 'simCostRate', 'simAvgPrice', 'simDailyCustomers', 'simDays'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        readSimInputs();
        saveState();
        renderSimOutputs();
        renderCompare();
        renderReport();
      });
    });
    $('btnResetSim').addEventListener('click', function () {
      var d = getD(state.districtId), b = getB(state.businessId);
      state.sim = defaultSim(d, b);
      syncSimInputs();
      saveState();
      renderSimOutputs();
      renderCompare();
      renderReport();
      toast('권역·업종 기본값으로 되돌렸습니다.');
    });

    // CSV
    var drop = $('csvDrop'), fileInp = $('csvFile');
    drop.addEventListener('click', function () { fileInp.click(); });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInp.click(); } });
    fileInp.addEventListener('change', function () { handleCsvFile(fileInp.files && fileInp.files[0]); fileInp.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      var files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length) handleCsvFile(files[0]);
    });
    $('btnCsvSample').addEventListener('click', function () {
      var text = DATA.SAMPLE_CSV;
      handleCsvText('sample-상권-예시.csv', text.length, text);
    });
    $('btnCsvDownload').addEventListener('click', function () {
      download('상권해독-샘플-상권데이터.csv', '\uFEFF' + DATA.SAMPLE_CSV, 'text/csv;charset=utf-8');
      toast('샘플 CSV를 내려받았습니다.');
    });

    // checklist
    $('checklistList').addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp || inp.type !== 'checkbox') return;
      var item = inp.closest('.cl-item');
      if (!item) return;
      var cid = item.getAttribute('data-cid');
      state.checklist[cid] = inp.checked;
      item.classList.toggle('on', inp.checked);
      updateChecklistProgress();
      saveState();
      renderReport();
    });

    // report settings
    $('reportDate').addEventListener('input', function () { state.reportDate = this.value; saveState(); renderReport(); });
    $('reportMemo').addEventListener('input', function () { state.reportMemo = this.value.slice(0, 600); saveState(); renderReport(); });

    // exports & backup
    $('btnHtml').addEventListener('click', function () { download('상권해독-리포트-' + stamp() + '.html', buildReportHTML(), 'text/html;charset=utf-8'); toast('HTML 리포트를 저장했습니다.'); });
    $('btnTxt').addEventListener('click', function () { download('상권해독-리포트-' + stamp() + '.txt', buildTXT(), 'text/plain;charset=utf-8'); toast('TXT 리포트를 저장했습니다.'); });
    $('btnCsv').addEventListener('click', function () { download('상권해독-리포트-' + stamp() + '.csv', buildCSVOut(), 'text/csv;charset=utf-8'); toast('CSV(BOM) 리포트를 저장했습니다.'); });
    $('btnBackup').addEventListener('click', function () { download('상권해독-백업-' + stamp() + '.json', buildBackupJSON(), 'application/json;charset=utf-8'); toast('JSON 백업을 저장했습니다.'); });
    $('btnRestore').addEventListener('click', function () { $('restoreFile').click(); });
    $('restoreFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { restoreBackup(String(reader.result)); };
      reader.onerror = function () { toast('백업 파일을 읽지 못했습니다.'); };
      reader.readAsText(f, 'utf-8');
      this.value = '';
    });
    $('btnResetAll').addEventListener('click', function () {
      if (!window.confirm('저장된 입력·후보·체크리스트·메모를 모두 지우고 처음 상태로 되돌릴까요?')) return;
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      location.reload();
    });
  }

  function registerSW() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register(SW_URL).catch(function () { /* offline shell optional */ });
      });
    }
  }

  function init() {
    state = normalizeState(loadState());
    if (!state.sim) state.sim = defaultSim(getD(state.districtId), getB(state.businessId));
    $('reportMemo').value = state.reportMemo;
    $('reportDate').value = state.reportDate;
    buildSelects();
    buildSliders();
    renderPresets();
    buildChecklist();
    renderStatics();
    applyFont();
    applyGuide();
    syncSimInputs();
    bindAll();
    renderAll();
    saveState();
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // expose small debug API for automated verification (no external effects)
  window.__TD__ = {
    version: DATA.version,
    getState: function () { return state; },
    calcSim: function () { return calcSim(getD(state.districtId), getB(state.businessId)); },
    indexOf: indexOf,
    fitOf: fitOf,
    prefScore: prefScore
  };
})();
