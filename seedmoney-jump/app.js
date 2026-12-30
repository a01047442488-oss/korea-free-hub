/* 시드머니 점프 (SeedMoney Jump) v1.5 — app.js
 * 15개 핵심 모듈 + v1.5 3회차 신규 추천 5선(회차 필터) · v1.4 2회차 신규 5선 · v1.1 1회차 신규 5선 · v1.0 기본 5선 보존 · 국내·글로벌 TOP 3 벤치마크 · localStorage 저장 · JSON/CSV · 인쇄/PNG · 오프라인 SW · 외부 전송 0건
 * 모든 계산은 가상 시뮬레이션이며 미래 수익을 보장하지 않습니다. */
(function () {
  'use strict';

  var D = window.SMJ;
  var $ = function (id) { return document.getElementById(id); };
  var LS_STATE = 'smj_state_v1';
  var LS_SC = 'smj_scenarios_v1';
  var APP_VERSION = 'v1.5';
  var APP_DATE = '2026-12-31';
  var MAX_SCENARIOS = 20;
  var state = null;

  /* ---------------- 유틸 ---------------- */
  function clamp(v, a, b) { v = Number(v); if (isNaN(v)) v = a; return Math.max(a, Math.min(b, v)); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function krNum(v) { return Math.round(v).toLocaleString('ko-KR'); }
  function manual(n) { return (Math.round(n * 10) / 10).toLocaleString('ko-KR'); }
  function fmtMoney(n) {
    n = Math.round(Number(n) || 0);
    var sign = n < 0 ? '-' : ''; n = Math.abs(n);
    if (n >= 100000000) {
      var eok = Math.floor(n / 100000000), rest = Math.round((n % 100000000) / 10000);
      return sign + eok.toLocaleString('ko-KR') + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : '') + ' 원';
    }
    if (n >= 10000) {
      var m = n / 10000;
      var s = m >= 100 ? Math.round(m).toLocaleString('ko-KR') : manual(m);
      return sign + s + '만 원';
    }
    return sign + n.toLocaleString('ko-KR') + '원';
  }
  function shortMoney(n) {
    n = Number(n) || 0;
    if (n >= 100000000) { var e = n / 100000000; return manual(e) + '억'; }
    if (n >= 10000) { var m = n / 10000; return (m >= 1000 ? Math.round(m).toLocaleString('ko-KR') : manual(m)) + '만'; }
    return krNum(n);
  }
  function fmtDur(days) {
    days = Math.max(0, days);
    if (days < 31) return krNum(days) + '일';
    var months = days / 30.44;
    if (months >= 120) return krNum(Math.round(months)) + '개월 (' + manual(months / 12) + '년)';
    return '약 ' + manual(months) + '개월';
  }
  function ic(name, cls) {
    var g = D.GLYPHS[name] || D.GLYPHS.spark;
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
      '<rect x="2.5" y="2.5" width="43" height="43" rx="13.5" fill="url(#smjg-' + g.g + ')"/>' +
      '<path d="M5.5 16c1.5-6.5 7-10.5 14-10.5h9.5c6.5 0 11.5 3 13.5 8-8-3.5-17.5-4.5-26.5-2.5-4 .9-7.8 2.4-10.5 5z" fill="#fff" opacity=".26"/>' +
      '<rect x="2.5" y="2.5" width="43" height="43" rx="13.5" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>' +
      g.s + '</svg>';
  }
  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-ic]').forEach(function (el) {
      if (el.getAttribute('data-ic-done')) return;
      el.innerHTML = ic(el.getAttribute('data-ic'));
      el.setAttribute('data-ic-done', '1');
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtLocal(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return String(iso || '').slice(0, 16).replace('T', ' ');
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._tm);
    toast._tm = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }
  function downloadText(filename, text, mime) {
    var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
  }
  function allPrograms() { return D.ALL_PROGRAMS || D.PROGRAMS; }
  function r1Programs() { return D.PROGRAMS_R1 || []; }
  function r2Programs() { return D.PROGRAMS_R2 || []; }
  function r3Programs() { return D.PROGRAMS_R3 || []; }
  function isNewProg(p) { return !!(p && (p.cohort === 'r1' || p.cohort === 'r2' || p.cohort === 'r3')); }
  function isR2Prog(p) { return !!(p && p.cohort === 'r2'); }
  function isR3Prog(p) { return !!(p && p.cohort === 'r3'); }
  function progCohort(p) { return p && p.cohort === 'r3' ? 'r3' : (p && p.cohort === 'r2' ? 'r2' : (p && p.cohort === 'r1' ? 'r1' : 'base')); }
  function programById(id) {
    var all = allPrograms();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return D.PROGRAMS[0];
  }
  function progRankLabel(p) {
    return isNewProg(p) ? (p.round + ' 신규 ' + p.rank + '순위') : ('v1.0 기본 ' + p.rank + '순위');
  }
  function progFilterNow() {
    var f = state && state.progFilter;
    return (f === 'r3' || f === 'r2' || f === 'r1' || f === 'base') ? f : 'all';
  }
  function visiblePrograms() {
    var f = progFilterNow();
    if (f === 'r3') return r3Programs();
    if (f === 'r2') return r2Programs();
    if (f === 'r1') return r1Programs();
    if (f === 'base') return D.PROGRAMS;
    return r3Programs().concat(r2Programs()).concat(r1Programs()).concat(D.PROGRAMS);
  }

  /* ---------------- 상태 ---------------- */
  function defaultState() {
    return {
      seed: 10000000,
      targetMult: 4,
      gross: 45, ad: 8, fee: 6, tax: 12,
      cycleVal: 1, cycleUnit: 'month', reinvest: 100,
      programId: 'p1',
      progFilter: 'all',
      emergencyPct: 28,
      gates: {},
      grantSelf: 800, grantType: '10',
      grantChecks: {},
      loss: JSON.parse(JSON.stringify(D.LOSS_DEFAULTS)),
      weapons: { cert: 1, space: 1, digital: 1, network: 1, time: 2, capital: 1, ai: 1 },
      scam: {},
      fs: 0,
      updatedAt: ''
    };
  }
  function loadState() {
    var s = defaultState();
    try {
      var raw = localStorage.getItem(LS_STATE);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          Object.keys(s).forEach(function (k) {
            if (o[k] === undefined || o[k] === null) return;
            if (typeof s[k] === 'object' && !Array.isArray(s[k]) && typeof o[k] === 'object' && !Array.isArray(o[k])) {
              s[k] = Object.assign({}, s[k], o[k]);
            } else { s[k] = o[k]; }
          });
        }
      }
    } catch (e) { /* 손상된 저장값은 기본값으로 */ }
    s.seed = clamp(s.seed, 1000000, 100000000);
    s.targetMult = [2, 4, 10].indexOf(Number(s.targetMult)) >= 0 ? Number(s.targetMult) : 4;
    s.gross = clamp(s.gross, 5, 95); s.ad = clamp(s.ad, 0, 30); s.fee = clamp(s.fee, 0, 20); s.tax = clamp(s.tax, 0, 30);
    s.reinvest = clamp(s.reinvest, 0, 100);
    s.cycleVal = clamp(s.cycleVal, 1, 365);
    if (['day', 'week', 'month'].indexOf(s.cycleUnit) < 0) s.cycleUnit = 'month';
    if (!D.WEAPON_WEIGHTS[s.programId]) s.programId = 'p1';
    if (['all', 'r3', 'r2', 'r1', 'base'].indexOf(s.progFilter) < 0) s.progFilter = 'all';
    s.emergencyPct = clamp(s.emergencyPct, 25, 30);
    s.fs = Number(s.fs) === 1 ? 1 : 0;
    return s;
  }
  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(LS_STATE, JSON.stringify(state)); } catch (e) { /* 저장 공간 부족 무시 */ }
  }

  function loadScenarios() {
    try {
      var raw = localStorage.getItem(LS_SC);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (x) { return x && x.name && x.data; }) : [];
    } catch (e) { return []; }
  }
  function saveScenarios(arr) {
    try { localStorage.setItem(LS_SC, JSON.stringify(arr)); } catch (e) { toast('저장 공간이 부족합니다'); }
  }

  /* ---------------- 계산 엔진 ---------------- */
  function netMarginPct() {
    return Math.max(0, Math.min(100, (Number(state.gross) || 0) - (Number(state.ad) || 0) - (Number(state.fee) || 0) - (Number(state.tax) || 0)));
  }
  function cycleDaysNow() {
    var v = Number(state.cycleVal) || 1;
    if (state.cycleUnit === 'day') return v;
    if (state.cycleUnit === 'week') return v * 7;
    return v * 30.44;
  }
  function cycleLabel() {
    return state.cycleVal + (state.cycleUnit === 'day' ? '일' : state.cycleUnit === 'week' ? '주' : '개월') + ' 주기';
  }
  function computeSim() {
    var seed = state.seed;
    var net = netMarginPct();
    var reinvest = state.reinvest / 100;
    var cd = cycleDaysNow();
    var res = { net: net, cycleDays: cd, series: [{ n: 0, cap: seed, out: 0 }], reach: { 2: null, 4: null, 10: null }, cycles: 0, finalCap: seed, cashOut: 0, growth: net / 100 * reinvest };
    if (res.growth <= 0) return res;
    var targets = [2, 4, 10], ti = 0, n = 0, cap = seed, out = 0, MAX = 240;
    while (ti < targets.length && n < MAX) {
      var profit = cap * (net / 100);
      var reinv = profit * reinvest;
      out += profit - reinv;
      cap += reinv;
      n += 1;
      res.series.push({ n: n, cap: cap, out: out });
      while (ti < targets.length && cap >= seed * targets[ti] - 1e-6) { res.reach[targets[ti]] = n; ti += 1; }
    }
    res.cycles = n; res.finalCap = cap; res.cashOut = out;
    return res;
  }
  function annualFactor() {
    var g = (netMarginPct() / 100) * (state.reinvest / 100);
    if (g <= 0) return 0;
    var cd = cycleDaysNow();
    if (cd <= 0) return 0;
    var f = Math.pow(1 + g, 365 / cd);
    return isFinite(f) ? Math.min(f, 1e9) : 1e9;
  }
  function annualText(f) {
    if (!(f > 0)) return '연환산 —';
    if (f >= 10000) return '연환산 10,000배+';
    if (f >= 10) return '연환산 ' + (f >= 1000 ? krNum(f) : manual(f)) + '배';
    return '연환산 +' + manual((f - 1) * 100) + '%';
  }
  function reachInfo(sim, mult) {
    var c = sim.reach[mult];
    if (c == null) return { ok: false, cycles: null, days: null, text: '도달 불가', sub: '240회전 내 미도달' };
    var days = c * sim.cycleDays;
    return { ok: true, cycles: c, days: days, text: fmtDur(days), sub: c + '회전 × ' + fmtDur(sim.cycleDays) + ' 주기' };
  }
  function weaponFit() {
    var out = {};
    allPrograms().forEach(function (p) {
      var w = D.WEAPON_WEIGHTS[p.id] || {}, sum = 0, tot = 0;
      D.WEAPONS.forEach(function (wp) {
        var wt = Number(w[wp.id]) || 0;
        sum += (Number(state.weapons[wp.id]) || 0) / 3 * wt;
        tot += wt;
      });
      out[p.id] = tot > 0 ? Math.round(sum / tot * 100) : 0;
    });
    return out;
  }
  function topProgramId() {
    var fit = weaponFit(), best = D.PROGRAMS[0].id, bv = -1;
    allPrograms().forEach(function (p) { if (fit[p.id] > bv) { bv = fit[p.id]; best = p.id; } });
    return best;
  }
  function lossCalc() {
    var invest = state.seed / 3;
    var L = state.loss || D.LOSS_DEFAULTS;
    var invPart = invest * (Number(L.inventoryPct) || 0) / 100;
    var otherPart = invest - invPart;
    var stockLoss = invPart * (Number(L.badStockPct) || 0) / 100 * (Number(L.disposalLossPct) || 0) / 100;
    var priceLoss = invPart * (Number(L.priceDropPct) || 0) / 100;
    var adLoss = (Number(L.adMonthly) || 0) * 10000 * 3 * (Number(L.adFailPct) || 0) / 100;
    var refundLoss = otherPart * (Number(L.refundPct) || 0) / 100 * (Number(L.refundLossPct) || 0) / 100;
    var total = stockLoss + priceLoss + adLoss + refundLoss;
    var pctOfSeed = total / state.seed * 100;
    var grade, cls;
    if (pctOfSeed < 15) { grade = '안전 구간'; cls = 'ok'; }
    else if (pctOfSeed < 30) { grade = '주의 구간'; cls = 'warn'; }
    else if (pctOfSeed < 50) { grade = '위험 구간'; cls = 'danger'; }
    else { grade = '파산 위험'; cls = 'danger'; }
    return { invest: invest, invPart: invPart, otherPart: otherPart, stockLoss: stockLoss, priceLoss: priceLoss, adLoss: adLoss, refundLoss: refundLoss, total: total, pctOfSeed: pctOfSeed, pctOfInvest: total / invest * 100, grade: grade, cls: cls, fullSeed: total * 3 };
  }
  function gateTotals() {
    var done = 0, total = 0, per = [];
    D.GATES.forEach(function (g) {
      var d = 0;
      g.items.forEach(function (_, i) { if (state.gates[g.id + '-' + i]) d += 1; });
      per.push({ id: g.id, done: d, total: g.items.length });
      done += d; total += g.items.length;
    });
    return { done: done, total: total, per: per };
  }
  function riskMetrics() {
    var sim = computeSim();
    var net = netMarginPct();
    var f = annualFactor();
    var fit = weaponFit();
    var progFit = fit[state.programId] || 50;
    var loss = lossCalc();
    var score = 50;
    score += clamp((net - 10) * 0.7, -25, 20);
    if (f >= 4) score -= 18; else if (f >= 2) score -= 8; else if (f >= 1.3) score += 4;
    score += clamp((progFit - 50) * 0.35, -15, 15);
    score -= clamp((loss.pctOfSeed - 10) * 0.8, 0, 25);
    if (sim.reach[state.targetMult]) score += 4;
    score = Math.round(clamp(score, 5, 95));
    var label = score >= 70 ? '우호적 — 그래도 첫 1/3 검증이 먼저' : score >= 45 ? '보통 — 게이트와 손실 컷으로 다져야' : '주의 — 순마진·손실 구조를 먼저 보완';
    return { score: score, label: label, net: net, f: f, progFit: progFit, loss: loss };
  }

  /* ================================================================
   * 탭
   * ================================================================ */
  var TABS = [
    { id: 'dashboard', label: '대시보드', icon: 'home' },
    { id: 'programs', label: '프로그램 20선', icon: 'star', badge: 'v1.5' },
    { id: 'sim', label: '회전 시뮬레이터', icon: 'refresh' },
    { id: 'planner', label: '1/3 플래너', icon: 'pie' },
    { id: 'grants', label: '지원금 캘린더', icon: 'calendar' },
    { id: 'loss', label: '손실 방어', icon: 'shield' },
    { id: 'weapon', label: '무기 진단', icon: 'medal' },
    { id: 'compare', label: '비교·합법성', icon: 'scale' },
    { id: 'plan', label: 'A4 실행서', icon: 'doc' },
    { id: 'store', label: '저장소·히스토리', icon: 'save' },
    { id: 'coach', label: '하루 1과제', icon: 'flag', badge: 'NEW' },
    { id: 'budget', label: '소비·예산 코치', icon: 'wallet', badge: 'v1.3' }
  ];
  function renderTabs() {
    var nav = $('tabbar');
    nav.innerHTML = TABS.map(function (t) {
      return '<button type="button" class="tab-btn" role="tab" data-tab="' + t.id + '" aria-selected="false">' +
        '<span class="ti">' + ic(t.icon) + '</span><span>' + esc(t.label) + '</span>' +
        (t.badge ? '<span class="badge-dot">' + esc(t.badge) + '</span>' : '') + '</button>';
    }).join('');
  }
  function activateTab(id, noScroll) {
    if (!TABS.some(function (t) { return t.id === id; })) id = 'dashboard';
    document.querySelectorAll('#tabbar .tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-panel').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-panel') === id);
    });
    if (!noScroll) {
      var y = document.querySelector('.topbar').offsetHeight + 8;
      window.scrollTo({ top: Math.max(0, y - 8), behavior: 'auto' });
    }
  }

  /* ================================================================
   * 대시보드
   * ================================================================ */
  function renderDashboard() {
    var seed = state.seed;
    var sim = computeSim();
    var info = reachInfo(sim, state.targetMult);
    var lock = seed * state.emergencyPct / 100;
    var first = seed / 3;

    $('dashKpis').innerHTML = [
      { cls: 'em', icon: 'coins', top: '현재 시드머니', val: fmtMoney(seed), sub: '목표 ' + state.targetMult + '× = ' + fmtMoney(seed * state.targetMult) },
      { cls: 'sky', icon: 'refresh', top: '1회전 순마진', val: sim.net + '%', sub: cycleLabel() + ' · 재투자 ' + state.reinvest + '%' },
      { cls: 'violet', icon: 'trend', top: '목표 도달 예상', val: info.ok ? info.text : '도달 불가', sub: info.ok ? info.cycles + '회전 · ' + krNum(info.days) + '일' : '순마진·회전 주기를 조정하세요' },
      { cls: 'coral', icon: 'compass', top: '첫 1/3 검증비', val: fmtMoney(first), sub: '1건 유료 판매 검증에만 사용' },
      { cls: 'gold', icon: 'lock', top: '비상금 잠금 (' + state.emergencyPct + '%)', val: fmtMoney(lock), sub: '마지막 1/3에서 절대 잠금' }
    ].map(function (k) {
      return '<div class="kpi ' + k.cls + '"><div class="k-top">' + ic(k.icon) + '<span>' + esc(k.top) + '</span></div>' +
        '<div class="k-val">' + esc(k.val) + '</div><div class="k-sub">' + esc(k.sub) + '</div></div>';
    }).join('');

    $('seedInput').value = seed;
    document.querySelectorAll('#dashMult button').forEach(function (b) {
      b.classList.toggle('active', Number(b.getAttribute('data-mult')) === state.targetMult);
    });
    document.querySelectorAll('#seedChips .chip-btn').forEach(function (b) {
      b.classList.toggle('active', Number(b.getAttribute('data-seed')) === seed);
    });

    // 로드맵 스텝
    var steps = [2, 4, 10].map(function (m, idx) {
      var r = reachInfo(sim, m);
      var isTarget = m === state.targetMult;
      var color = idx === 0 ? '#fb7185' : idx === 1 ? '#f59e0b' : '#10b981';
      var meta = r.ok ? (r.text + ' · ' + r.cycles + '회전') : r.sub;
      return '<div class="rm-step" style="--rc:' + color + '">' +
        '<div class="rm-rail"><div class="rm-dot">' + m + '×</div><div class="rm-line"></div></div>' +
        '<div class="rm-body"><div class="rm-title"><b>' + fmtMoney(seed) + ' → ' + fmtMoney(seed * m) + '</b>' +
        '<span class="rm-amount">' + (isTarget ? '🎯 내 목표' : '') + '</span></div>' +
        '<div class="rm-meta">' + esc(meta) + '</div>' +
        '<span class="rm-pill">' + (idx === 0 ? '1단계 · 첫 1/3 검증 후' : idx === 1 ? '2단계 · 둘째 1/3 증액 후' : '3단계 · 비상금 지킨 뒤') + '</span></div></div>';
    }).join('');
    $('roadmapSteps').innerHTML = steps;

    // 리스크 게이지
    var rm = riskMetrics();
    var L = Math.PI * 96;
    var dash = (rm.score / 100 * L);
    $('riskGauge').innerHTML =
      '<svg viewBox="0 0 240 136" role="img" aria-label="성공 가능성 참고 지표 ' + rm.score + '점">' +
      '<defs><linearGradient id="smjg-gauge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f43f5e"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#10b981"/></linearGradient></defs>' +
      '<path d="M24 112 A96 96 0 0 1 216 112" fill="none" stroke="#e8f0f7" stroke-width="20" stroke-linecap="round"/>' +
      '<path d="M24 112 A96 96 0 0 1 216 112" fill="none" stroke="url(#smjg-gauge)" stroke-width="20" stroke-linecap="round" ' +
      'stroke-dasharray="' + dash.toFixed(1) + ' ' + L.toFixed(1) + '"/>' +
      '<text x="120" y="100" text-anchor="middle" font-size="40" font-weight="900" fill="#0f1e2e">' + rm.score + '</text>' +
      '<text x="120" y="122" text-anchor="middle" font-size="12" font-weight="800" fill="#5b6b7e">/ 100 (참고 지표)</text>' +
      '<text x="26" y="130" font-size="10" font-weight="800" fill="#94a3b8">주의</text>' +
      '<text x="214" y="130" text-anchor="end" font-size="10" font-weight="800" fill="#94a3b8">우호적</text></svg>';
    $('riskLabel').innerHTML = '성공 가능성 참고 지표 <b>' + rm.score + '</b> / 100 — ' + esc(rm.label);
    var fTxt = rm.f >= 4 ? '비현실 구간' : rm.f >= 2 ? '매우 낙관적' : rm.f >= 1.3 ? '낙관적' : rm.f > 0 ? '보수적' : '증가 없음';
    $('riskFactors').innerHTML = [
      ['순마진', rm.net + '%'], ['연환산', annualText(rm.f).replace('연환산 ', '') + ' · ' + fTxt],
      ['프로그램 적합도', rm.progFit + '점'], ['최대 손실', manual(rm.loss.pctOfSeed) + '% · ' + rm.loss.grade],
      ['1/3 원칙', '적용 · 비상금 ' + state.emergencyPct + '%'], ['Go 게이트', gateTotals().done + '/' + gateTotals().total + ' 체크']
    ].map(function (x) { return '<li><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></li>'; }).join('');

    // 1/3 분할 바
    var lockPct = state.emergencyPct;
    var flexPct = 100 / 3 - lockPct;
    $('dashSplitBar').innerHTML =
      '<div class="split-seg a" style="width:33.333%">검증 1/3</div>' +
      '<div class="split-seg b" style="width:33.333%">증액 1/3</div>' +
      '<div class="split-seg c" style="width:' + lockPct + '%">비상금 ' + lockPct + '%</div>' +
      '<div class="split-seg c2" style="width:' + flexPct.toFixed(2) + '%"></div>';
    $('dashSplitText').innerHTML = '첫 1/3 <b>' + fmtMoney(first) + '</b> (검증비) · 둘째 1/3 <b>' + fmtMoney(first) + '</b> (증액분) · 비상금 잠금 <b>' + fmtMoney(lock) + '</b> (시드의 ' + lockPct + '%) · 2차 증액 예비 <b>' + fmtMoney(first - lock) + '</b>';

    // 지금 내게 맞는 프로그램
    var fit = weaponFit();
    var top = programById(topProgramId());
    var cur = programById(state.programId);
    $('dashRecBody').innerHTML =
      '<div class="weapon-top" style="margin-bottom:10px">' +
      '<div class="wt-label">무기 진단 1순위 추천 · 적합도 ' + fit[top.id] + '점</div>' +
      '<div class="wt-name">' + ic(top.icon) + ' ' + esc(top.name) + '</div>' +
      '<p>' + esc(top.fitNote) + '</p>' +
      '<div class="prog-actions">' +
      '<button type="button" class="btn apply small" data-apply="' + top.id + '">' + ic('refresh', 'sm') + ' 시뮬레이터에 적용</button>' +
      '<button type="button" class="btn ghost small" data-detail="' + top.id + '">' + ic('doc', 'sm') + ' 프로그램 20선에서 보기</button>' +
      '</div></div>' +
      '<p class="hint" style="margin-top:0">현재 선택된 프로그램: <b>' + esc(cur.name) + '</b> (' + esc(cur.margin) + ' · ' + esc(cur.sub) + ')</p>';
  }

  /* ================================================================
   * 추천 프로그램 20선 (v1.5: 2026-12-31 3회차 신규 5선 + v1.4 2회차 신규 5선 + v1.1 1회차 신규 5선 + v1.0 기본 5선)
   * ================================================================ */
  function renderRoundBanner(elId, meta, badgeText, extraCls) {
    var el = $(elId);
    if (!el || !meta) return;
    el.innerHTML = '<div class="vb-head"><span class="vb-badge">' + esc(badgeText) + '</span></div>' +
      '<p>' + esc(meta.note) + '</p>' +
      '<div class="vb-stats">' + meta.stats.map(function (s) {
        return '<span class="vb-stat"><small>' + esc(s[0]) + '</small><b>' + esc(s[1]) + '</b></span>';
      }).join('') + '</div>';
  }
  function renderV15Banner() {
    renderRoundBanner('v15Banner', D.ROUND13, 'NEW · v1.5 · 2026-12-31 3회차 업데이트');
  }
  function renderV14Banner() {
    renderRoundBanner('v14Banner', D.ROUND12, 'NEW · v1.4 · 2026-12-28 2회차 업데이트');
  }
  function renderV11Banner() {
    renderRoundBanner('v11Banner', D.ROUND11, 'NEW · v1.1 · 2026-12-24 1회차 업데이트');
  }
  function renderProgFilters() {
    var el = $('progFilters');
    if (!el) return;
    var f = progFilterNow();
    var n3 = r3Programs().length, n2 = r2Programs().length, n1 = r1Programs().length, nb = D.PROGRAMS.length;
    var defs = [
      { id: 'all', label: '전체', cnt: n3 + n2 + n1 + nb },
      { id: 'r3', label: 'NEW · 2026-12-31 3회차 신규', cnt: n3 },
      { id: 'r2', label: '2026-12-28 2회차 신규', cnt: n2 },
      { id: 'r1', label: '2026-12-24 1회차 신규', cnt: n1 },
      { id: 'base', label: '기본 5선 (v1.0)', cnt: nb }
    ];
    el.innerHTML = defs.map(function (d) {
      var on = f === d.id;
      return '<button type="button" class="prog-filter' + (on ? ' active' : '') + '" data-prog-filter="' + d.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        esc(d.label) + ' <span class="cnt">' + d.cnt + '</span></button>';
    }).join('') + '<span class="prog-count" id="progCount"></span>';
  }
  function progSourcesHtml(p, sep) {
    if (p.sources && p.sources.length) {
      return p.sources.map(function (s) {
        return '<a class="src-link" href="' + esc(s.href) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a>';
      }).join(sep || ' · ');
    }
    return (p.source || []).map(esc).join(sep || ' · ');
  }
  function progCardHtml(p) {
    var sel = p.id === state.programId;
    var nw = isNewProg(p);
    var figs = nw && p.keyFigures ? '<div class="prog-figs">' + p.keyFigures.map(function (f) {
      return '<span class="prog-fig"><small>' + esc(f[0]) + '</small><b>' + esc(f[1]) + '</b></span>';
    }).join('') + '</div>' : '';
    var caution = nw && p.cautionNote ? '<div class="prog-caution"><b>⚠ 주의·리스크</b> ' + esc(p.cautionNote) + '</div>' : '';
    var src = (nw || (p.source && p.source.length)) ? '<div class="prog-sources"><b>원본 출처</b> ' + progSourcesHtml(p, ' · ') + '</div>' : '';
    var co = progCohort(p);
    var rank = co === 'r3'
      ? '<span class="prog-rank">3회차 신규 ' + p.rank + '</span><span class="prog-cohort r3">NEW · 2026-12-31</span>'
      : (co === 'r2'
        ? '<span class="prog-rank">2회차 신규 ' + p.rank + '</span><span class="prog-cohort r2">NEW · 2026-12-28</span>'
        : (co === 'r1'
          ? '<span class="prog-rank">1회차 신규 ' + p.rank + '</span><span class="prog-cohort new">NEW · 2026-12-24</span>'
          : '<span class="prog-rank">추천 ' + p.rank + '순위</span><span class="prog-cohort base">기본 5선 v1.0</span>'));
    return '<article class="prog-card' + (sel ? ' selected' : '') + (nw ? ' is-new' : '') + (co === 'r3' ? ' is-r3' : (co === 'r2' ? ' is-r2' : '')) + '" data-prog="' + p.id + '" data-cohort="' + co + '" style="--ac:' + p.accent + '" tabindex="0" aria-label="' + esc(p.name) + '">' +
      '<div class="prog-top"><span class="prog-ic">' + ic(p.icon) + '</span>' +
      '<div style="min-width:0"><div class="prog-badges">' + rank + '</div><div class="prog-name">' + esc(p.name) + '</div><div class="prog-sub">' + esc(p.sub) + '</div></div></div>' +
      '<div class="prog-tag">' + esc(p.tag) + '</div>' +
      '<p class="prog-summary">' + esc(p.summary) + '</p>' +
      figs +
      '<div class="prog-metrics">' +
      '<div class="pm"><small>마진</small><b>' + esc(p.margin) + '</b></div>' +
      '<div class="pm"><small>자본</small><b>' + esc(p.capital) + '</b></div>' +
      '<div class="pm"><small>첫 수익</small><b>' + esc(p.firstRevenue) + '</b></div>' +
      '<div class="pm"><small>난이도 · 위험</small><b>' + esc(p.difficulty) + ' · ' + esc(p.risk) + '</b></div></div>' +
      caution + src +
      '<div class="prog-actions"><button type="button" class="btn apply small" data-apply="' + p.id + '">' + ic('refresh', 'sm') + ' 시뮬레이터에 적용</button>' +
      '<span class="hint" style="margin:0;align-self:center">' + (sel ? '선택됨' : '카드를 눌러 상세 보기') + '</span></div></article>';
  }
  function renderPrograms() {
    renderProgFilters();
    var f = progFilterNow();
    var list = visiblePrograms();
    var html = '';
    if (f === 'all') {
      html += '<div class="prog-group-label r3"><span>NEW · 2026-12-31 3회차 신규 5선</span><small>v1.5 업데이트 · 공개 공고·사례 기반 참고 전략</small></div>';
      html += r3Programs().map(progCardHtml).join('');
      html += '<div class="prog-group-label r2"><span>2026-12-28 2회차 신규 5선</span><small>v1.4 업데이트 · 그대로 보존</small></div>';
      html += r2Programs().map(progCardHtml).join('');
      html += '<div class="prog-group-label new"><span>2026-12-24 1회차 신규 5선</span><small>v1.1 업데이트 · 그대로 보존</small></div>';
      html += r1Programs().map(progCardHtml).join('');
      html += '<div class="prog-group-label base"><span>v1.0 기본 5선</span><small>2026-12-21 초판 그대로 보존</small></div>';
      html += D.PROGRAMS.map(progCardHtml).join('');
    } else {
      html += list.map(progCardHtml).join('');
    }
    $('programCards').innerHTML = html;
    var pc = $('progCount');
    if (pc) pc.textContent = '표시 중 ' + list.length + ' / ' + allPrograms().length + '선';
    renderProgramDetail();
  }
  function renderProgramDetail() {
    var p = programById(state.programId);
    var fit = weaponFit();
    var nw = isNewProg(p);
    var co = progCohort(p);
    var capOneThird = state.seed / 3;
    var allocHtml = p.allocation.map(function (a) {
      return '<span class="alloc-chip">' + esc(a[0]) + ' ' + a[1] + '% · ' + fmtMoney(capOneThird * a[1] / 100) + '</span>';
    }).join('');
    var figs = nw && p.keyFigures ? '<div class="pd-figs">' + p.keyFigures.map(function (f) {
      return '<span class="prog-fig"><small>' + esc(f[0]) + '</small><b>' + esc(f[1]) + '</b></span>';
    }).join('') + '</div>' : '';
    var change = nw && p.change ? '<div class="pd-change"><b>' + (co === 'r3' ? '3회차 신규 포인트' : co === 'r2' ? '2회차 신규 포인트' : '직전(v1.0) 대비 달라진 점') + '</b> ' + esc(p.change) + '</div>' : '';
    var caution = nw && p.cautionNote ? '<div class="pd-caution"><b>⚠ 주의·리스크</b> ' + esc(p.cautionNote) + '</div>' : '';
    $('programDetail').innerHTML =
      '<div class="pd-head"><span class="prog-ic">' + ic(p.icon) + '</span>' +
      '<div class="pd-title"><h3>' + esc(p.name) + '</h3><p>' + (nw ? 'NEW · ' + esc(p.round) + ' 신규' : 'v1.0 기본 5선') + ' · ' + esc(p.sub) + ' · ' + esc(p.tag) + ' · 내 적합도 ' + fit[p.id] + '점</p></div>' +
      '<div class="prog-actions">' +
      '<button type="button" class="btn apply" data-apply="' + p.id + '">' + ic('refresh', 'sm') + ' 시뮬레이터에 적용</button>' +
      '<button type="button" class="btn ghost" data-goto-plan="1">' + ic('doc', 'sm') + ' A4 실행서에 반영</button>' +
      '<button type="button" class="btn ghost" data-goto-sim="1">' + ic('chart', 'sm') + ' 시뮬레이터 열기</button>' +
      '</div></div>' +
      '<div class="pd-metrics">' +
      [['순마진', p.margin], ['초기 자본', p.capital], ['첫 수익', p.firstRevenue], ['난이도', p.difficulty], ['재고 리스크', p.inventory], ['위험도', p.risk]].map(function (x) {
        return '<div class="pm"><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></div>';
      }).join('') + '</div>' +
      figs + change + caution +
      '<p class="lead" style="margin-bottom:12px">' + esc(p.summary) + '</p>' +
      '<div class="pd-grid">' +
      '<div class="pd-section"><h4>' + ic('compass', 'sm') + ' 실행 방법</h4><ol>' + p.how.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="pd-section"><h4>' + ic('calendar', 'sm') + ' 첫 30일 액션플랜</h4><div class="table-wrap"><table class="data-table" style="min-width:0"><thead><tr><th>주차</th><th>할 일</th></tr></thead><tbody>' +
      p.first30.map(function (w) {
        return '<tr><td><b>' + esc(w.week) + '</b><br><small>' + esc(w.label) + '</small></td><td style="white-space:normal">' + w.tasks.map(function (t) { return '· ' + esc(t); }).join('<br>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="pd-section"><h4>' + ic('pie', 'sm') + ' 첫 1/3 검증비 배분 예시 (' + fmtMoney(capOneThird) + ')</h4><div class="pd-alloc">' + allocHtml + '</div>' +
      '<div class="pd-source"><b>근거 출처</b><br>' + progSourcesHtml(p, '<br>') + (p.presetNote ? '<br><b>시뮬레이터 환산 메모:</b> ' + esc(p.presetNote) : '') + '</div></div>' +
      '<div class="pd-section pd-guard"><h4>' + ic('shield', 'sm') + ' 리스크 가드</h4><ul>' + p.guard.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' +
      '<p class="hint" style="margin-top:8px">' + esc(p.fitNote) + '</p></div>' +
      '</div>';
  }
  function applyProgram(id, stay) {
    var p = programById(id);
    state.programId = p.id;
    state.gross = p.preset.gross; state.ad = p.preset.ad; state.fee = p.preset.fee; state.tax = p.preset.tax;
    state.cycleVal = p.preset.cycleValue; state.cycleUnit = p.preset.cycleUnit; state.reinvest = p.preset.reinvest;
    saveState();
    syncInputsFromState();
    renderAllOutputs();
    if (!stay) activateTab('sim');
    toast('[' + p.name + '] 프리셋을 시뮬레이터에 적용했습니다');
  }

  /* ================================================================
   * 시뮬레이터
   * ================================================================ */
  function renderSimStatic() {
    $('simPresets').innerHTML = D.PROGRAMS.map(function (p) {
      return '<button type="button" class="preset-btn' + (p.id === state.programId ? ' active' : '') + '" data-preset="' + p.id + '">' + esc(p.name.split(' ')[0]) + ' 프리셋</button>';
    }).join('') + r1Programs().map(function (p) {
      return '<button type="button" class="preset-btn new' + (p.id === state.programId ? ' active' : '') + '" data-preset="' + p.id + '">NEW ' + esc(p.short || p.name) + '</button>';
    }).join('') + r2Programs().map(function (p) {
      return '<button type="button" class="preset-btn new r2' + (p.id === state.programId ? ' active' : '') + '" data-preset="' + p.id + '">2회차 ' + esc(p.short || p.name) + '</button>';
    }).join('') + r3Programs().map(function (p) {
      return '<button type="button" class="preset-btn new r3' + (p.id === state.programId ? ' active' : '') + '" data-preset="' + p.id + '">3회차 ' + esc(p.short || p.name) + '</button>';
    }).join('');
    $('simFormulas').innerHTML = D.FORMULAS.map(function (f) {
      return '<div class="formula-row"><b>' + esc(f.name) + '</b><code>' + esc(f.expr) + '</code><small>' + esc(f.note) + '</small></div>';
    }).join('');
  }
  function updateSimOutputs() {
    var seed = state.seed;
    var sim = computeSim();
    var net = netMarginPct();
    var cd = cycleDaysNow();

    $('simSeedLabel').textContent = fmtMoney(seed);
    $('simGrossVal').textContent = state.gross + '%';
    $('simAdVal').textContent = state.ad + '%';
    $('simFeeVal').textContent = state.fee + '%';
    $('simTaxVal').textContent = state.tax + '%';
    $('simReinvestVal').textContent = state.reinvest + '%';
    $('simNet').textContent = net + '%';
    $('simAnnual').textContent = annualText(annualFactor());
    document.querySelectorAll('#simPresets .preset-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-preset') === state.programId);
    });

    // 결과 카드
    $('simOutCards').innerHTML = [2, 4, 10].map(function (m) {
      var r = reachInfo(sim, m);
      var cls = m === 2 ? 'm2' : m === 4 ? 'm4' : 'm10';
      return '<div class="out-card ' + cls + (r.ok ? '' : ' dim') + '">' +
        '<div class="oc-top">' + (m === state.targetMult ? '🎯 내 목표 · ' : '') + m + '× 도달</div>' +
        '<div class="oc-target">' + fmtMoney(seed * m) + '</div>' +
        '<div class="oc-big">' + (r.ok ? r.cycles + '회전' : '도달 불가') + '</div>' +
        '<div class="oc-sub">' + (r.ok ? esc(r.text) + ' · ' + krNum(r.days) + '일' : esc(r.sub)) + '</div></div>';
    }).join('');

    // 경고/안내 박스
    var f = annualFactor();
    var wb = $('simWarn');
    var msgs = [], cls = '';
    if (net <= 0) { cls = 'danger'; msgs.push('⛔ 순마진이 0% 이하입니다. 매출총마진을 올리거나 광고·수수료·세금을 낮춰야 자본이 늘어납니다.'); }
    else if (!sim.reach[state.targetMult]) { cls = 'danger'; msgs.push('⚠ 현재 가정으로는 240회전 안에 ' + state.targetMult + '× 목표에 도달하지 않습니다. 순마진·회전 주기·재투자율을 조정해 보세요.'); }
    if (net > 0 && f >= 3) { if (cls !== 'danger') cls = ''; msgs.push('⚠ ' + annualText(f) + ' — 지속 불가능한 수치일 수 있습니다. 실제 시장에서는 마진·회전 주기가 시간이 지나며 낮아집니다. 보수적 가정으로 다시 확인하세요.'); }
    else if (net > 0 && f >= 1.5) { if (!cls) cls = 'info'; msgs.push('ℹ ' + annualText(f) + ' — 낙관적 가정입니다. 실측 판매 데이터로 검증하며 조정하세요.'); }
    else if (net > 0 && f > 0 && sim.reach[state.targetMult]) { if (!cls) cls = 'ok'; msgs.push('✓ ' + annualText(f) + ' — 보수적 가정 구간입니다. 그래도 첫 1/3 판매 검증이 먼저입니다.'); }
    if (state.programId === 'p3') { msgs.push('ℹ 지원금 트랙 메모: ' + programById('p3').presetNote); if (!cls) cls = 'info'; }
    wb.className = 'warn-box' + (cls ? ' ' + cls : '');
    wb.innerHTML = msgs.join('<br>');
    wb.hidden = msgs.length === 0;

    renderChart(sim);
    renderSimTable(sim);
  }
  function renderChart(sim) {
    var seed = state.seed, target = state.targetMult;
    var series = sim.series;
    var maxN = series.length - 1;
    var horizon = sim.reach[target] || sim.reach[4] || sim.reach[2] || Math.min(maxN, 24);
    if (!(horizon > 0)) horizon = 1;
    horizon = Math.min(horizon, Math.max(maxN, 1));
    var picks = [];
    if (maxN === 0) { picks = [{ n: 0, cap: seed }, { n: 1, cap: seed }]; }
    else {
      var stepN = Math.max(1, Math.ceil(horizon / 70));
      for (var i = 0; i <= horizon; i += stepN) picks.push(series[i]);
      if (picks[picks.length - 1].n !== horizon) picks.push(series[horizon]);
      if (picks.length === 1) picks.push({ n: horizon, cap: picks[0].cap });
    }
    var W = 640, H = 300, L = 70, R = 18, T = 22, B = 40;
    var yMax = Math.max(seed * Math.min(target, 10), picks[picks.length - 1].cap) * 1.08;
    var x = function (n) { return L + (n / horizon) * (W - L - R); };
    var y = function (v) { return H - B - (v / yMax) * (H - T - B); };

    var parts = [];
    parts.push('<defs>' +
      '<linearGradient id="smj-line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0ea5e9"/><stop offset=".55" stop-color="#10b981"/><stop offset="1" stop-color="#84cc16"/></linearGradient>' +
      '<linearGradient id="smj-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10b981" stop-opacity=".32"/><stop offset="1" stop-color="#10b981" stop-opacity="0"/></linearGradient></defs>');
    // 기준선
    [1, 2, 4, 10].forEach(function (m) {
      var v = seed * m;
      if (v > yMax) return;
      var yy = y(v).toFixed(1);
      parts.push('<line x1="' + L + '" y1="' + yy + '" x2="' + (W - R) + '" y2="' + yy + '" stroke="' + (m === 1 ? '#94a3b8' : m === target ? '#f59e0b' : '#cbd5e1') + '" stroke-width="' + (m === target ? 2 : 1.2) + '" stroke-dasharray="' + (m === 1 ? '0' : '5 5') + '"/>');
      parts.push('<text x="' + (L - 8) + '" y="' + (Number(yy) + 4) + '" text-anchor="end" font-size="11" font-weight="800" fill="' + (m === target ? '#b45309' : '#64748b') + '">' + shortMoney(v) + (m > 1 ? ' (' + m + '×)' : '') + '</text>');
    });
    // 면
    var pts = picks.map(function (p) { return x(p.n).toFixed(1) + ',' + y(p.cap).toFixed(1); });
    parts.push('<polygon points="' + x(picks[0].n).toFixed(1) + ',' + y(seed).toFixed(1) + ' ' + pts.join(' ') + ' ' + x(picks[picks.length - 1].n).toFixed(1) + ',' + y(seed).toFixed(1) + '" fill="url(#smj-area)"/>');
    parts.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="url(#smj-line)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>');
    // 마일스톤 점
    [2, 4, 10].forEach(function (m) {
      var c = sim.reach[m];
      if (c == null || c > horizon) return;
      var px = x(c), py = y(seed * m);
      parts.push('<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="6" fill="#fff" stroke="' + (m === target ? '#f59e0b' : '#10b981') + '" stroke-width="3"/>');
      parts.push('<text x="' + px.toFixed(1) + '" y="' + (py - 12).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="900" fill="' + (m === target ? '#b45309' : '#047857') + '">' + m + '× · ' + c + '회전</text>');
    });
    // x축
    var ticks = [0, Math.round(horizon / 2), horizon].filter(function (v, i, a) { return a.indexOf(v) === i; });
    ticks.forEach(function (t) {
      parts.push('<text x="' + x(t).toFixed(1) + '" y="' + (H - B + 18) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#64748b">' + (t === 0 ? '0' : t + '회전') + '</text>');
    });
    parts.push('<text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end" font-size="10.5" font-weight="700" fill="#94a3b8">회전 수 (1회전 = ' + fmtDur(cd0(sim)) + ') · 가상 시뮬레이션</text>');
    $('simChart').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="자본 성장 곡선">' + parts.join('') + '</svg>';
  }
  function cd0(sim) { return sim.cycleDays; }
  function renderSimTable(sim) {
    var shown = Math.min(sim.series.length - 1, 14);
    if (shown < 1) {
      $('simTable').innerHTML = '<tbody><tr><td>순마진이 0% 이하이거나 재투자율이 0%라서 자본이 증가하지 않습니다.</td></tr></tbody>';
      return;
    }
    var reachAt = {};
    [2, 4, 10].forEach(function (m) { if (sim.reach[m] != null) reachAt[sim.reach[m]] = m; });
    var rows = '';
    for (var i = 0; i <= shown; i++) {
      var s = sim.series[i];
      var prev = i === 0 ? state.seed : sim.series[i - 1].cap;
      var mult = s.cap / state.seed;
      var hit = reachAt[i] ? ' class="hit"' : '';
      rows += '<tr' + hit + '><td>' + i + '회전</td><td class="num">' + fmtMoney(s.cap) + '</td><td class="num">' + (i === 0 ? '—' : '+' + fmtMoney(s.cap - prev)) + '</td><td class="num">' + (i === 0 ? '—' : manual(mult) + '×') + (reachAt[i] ? ' 🎯' + reachAt[i] + '×' : '') + '</td><td class="num">' + fmtMoney(s.out) + '</td></tr>';
    }
    if (sim.cycles > shown) {
      rows += '<tr><td>…</td><td class="num" colspan="4">이후 ' + (sim.cycles - shown) + '회전 더 (최종 ' + fmtMoney(sim.finalCap) + ')</td></tr>';
    }
    $('simTable').innerHTML = '<thead><tr><th>회전</th><th>회전 후 자본</th><th>증가액</th><th>배수</th><th>누적 인출</th></tr></thead><tbody>' + rows + '</tbody>';
  }

  /* ================================================================
   * 1/3 플래너
   * ================================================================ */
  function renderPlanner() {
    var seed = state.seed;
    var first = seed / 3;
    var lock = seed * state.emergencyPct / 100;
    var flex = first - lock;
    $('plSeedLabel').textContent = '시드 ' + fmtMoney(seed);
    $('emergencyVal').textContent = state.emergencyPct + '%';
    var ep = $('emergencyPct'); if (ep && Number(ep.value) !== state.emergencyPct) ep.value = state.emergencyPct;

    var lockPct = state.emergencyPct, flexPct = 100 / 3 - lockPct;
    $('splitBar').innerHTML =
      '<div class="split-seg a" style="width:33.333%">첫 1/3 검증비</div>' +
      '<div class="split-seg b" style="width:33.333%">둘째 1/3 증액분</div>' +
      '<div class="split-seg c" style="width:' + lockPct + '%">비상금 잠금 ' + lockPct + '%</div>' +
      '<div class="split-seg c2" style="width:' + flexPct.toFixed(2) + '%"></div>';

    $('splitCards').innerHTML = [
      { cls: 'a', icon: 'compass', g: 'coral', top: '첫 1/3 · 검증비', amt: first, sub: '1건 유료 판매 검증에만 사용 · 첫 1/3의 80% 이상만 쓰기' },
      { cls: 'b', icon: 'trend', g: 'gold', top: '둘째 1/3 · 증액분', amt: first, sub: '1단계 Go 게이트 전부 통과 후에만 해제' },
      { cls: 'c', icon: 'lock', g: 'em', top: '비상금 잠금 (' + lockPct + '%)', amt: lock, sub: '마지막 1/3 중 절대 잠금 · 시드의 ' + lockPct + '%' },
      { cls: 'c2', icon: 'wallet', g: 'sky', top: '2차 증액 예비', amt: flex, sub: '비상금 잠금 후 마지막 1/3에 남은 몫' }
    ].map(function (c) {
      return '<div class="split-card ' + c.cls + '"><div class="sc-top">' + ic(c.icon) + '<span>' + esc(c.top) + '</span></div>' +
        '<div class="sc-amt">' + fmtMoney(c.amt) + '</div><div class="sc-sub">' + esc(c.sub) + '</div></div>';
    }).join('');

    var totals = gateTotals();
    var gatesHtml = D.GATES.map(function (g, gi) {
      var info = totals.per[gi];
      var allDone = info.done === info.total;
      var anyDone = info.done > 0;
      var badge = allDone ? '<span class="badge ok">Go 가능 ✓</span>' : anyDone ? '<span class="badge info">진행 ' + info.done + '/' + info.total + '</span>' : '<span class="badge soft">대기 0/' + info.total + '</span>';
      return '<div class="gate' + (allDone ? ' open' : '') + '" data-gate-card="' + g.id + '">' +
        '<div class="gate-head"><div class="gate-title">' + ic(g.icon) + '<span>' + esc(g.title) + '</span></div>' + badge + '</div>' +
        '<div class="gate-desc">' + esc(g.desc) + '</div>' +
        '<ul class="gate-items">' + g.items.map(function (it, i) {
          var key = g.id + '-' + i;
          var on = !!state.gates[key];
          return '<li><label><input type="checkbox" data-gate="' + key + '"' + (on ? ' checked' : '') + '><span>' + esc(it) + '</span></label></li>';
        }).join('') + '</ul>' +
        '<div class="gate-progress">' + info.done + ' / ' + info.total + ' 체크' + (allDone ? ' — 다음 단계로 진행할 수 있습니다' : '') + '</div></div>';
    }).join('');
    $('gatesWrap').innerHTML = gatesHtml;

    var g1 = totals.per[0], g2 = totals.per[1];
    var status = g1.done === g1.total ? (g2.done === g2.total ? '<span class="badge ok">2단계 Go 가능</span>' : '<span class="badge info">1단계 Go · 2단계 진행</span>') : '<span class="badge soft">1단계 진행 ' + totals.done + '/' + totals.total + '</span>';
    $('plannerStatus').innerHTML = status;
  }

  /* ================================================================
   * 지원금 타임라인
   * ================================================================ */
  function renderGrants() {
    var tl = '<div class="timeline-inner"><div class="tl-months">' +
      D.GRANT_MONTHS.map(function (m, i) { return '<div class="tl-month' + (i === 0 ? ' now' : '') + '">' + esc(i === 0 ? '2026.12' : (i === 1 ? '2027.01' : '2027.' + m)) + '</div>'; }).join('') + '</div>' +
      D.GRANT_PHASES.map(function (ph) {
        var span = ph.to - ph.from + 1;
        return '<div class="tl-row"><div class="tl-bar" style="grid-column:' + (ph.from + 1) + ' / span ' + span + ';background:linear-gradient(135deg,' + ph.color + ',' + ph.color + 'cc)">' + esc(ph.label) + '</div></div>';
      }).join('') + '</div>';
    $('grantTimeline').innerHTML = tl;

    $('grantPhases').innerHTML = D.GRANT_PHASES.map(function (ph) {
      return '<div class="phase-card"><div class="pc-top">' + ic(ph.icon) + '<span>' + esc(ph.label) + '</span></div><p>' + esc(ph.desc) + '</p></div>';
    }).join('');

    $('grantCards').innerHTML = D.GRANTS.map(function (g) {
      return '<article class="grant-card" style="--ac:' + g.accent + '">' +
        '<div class="gc-head"><span class="prog-ic">' + ic(g.icon) + '</span><div><div class="gc-name">' + esc(g.name) + '</div><div class="gc-aud">' + esc(g.audience) + '</div></div></div>' +
        '<div class="gc-nums"><div class="pm"><small>최대 지원</small><b>' + esc(g.max) + '</b></div><div class="pm"><small>평균 지원</small><b>' + esc(g.avg) + '</b></div></div>' +
        '<p class="gc-self">' + esc(g.selfPay) + '</p><p class="gc-note">' + esc(g.note) + '</p>' +
        '<ul class="gc-points">' + g.points.map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') + '</ul></article>';
    }).join('');

    $('grantRules').innerHTML = D.GRANT_RULES.map(function (r) {
      return '<div class="rule-card"><span class="rc-ic">' + ic(r.icon) + '</span><div><b>' + esc(r.title) + '</b><p>' + esc(r.body) + '</p></div></div>';
    }).join('');

    $('grantChecklist').innerHTML = D.GRANT_CHECKLIST.map(function (it, i) {
      var on = !!state.grantChecks[i];
      return '<li class="' + (on ? 'checked' : '') + '"><label><input type="checkbox" data-grantchk="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(it) + '</span></label></li>';
    }).join('');
    updateGrantChkCount();

    $('grantLinks').innerHTML = D.GRANT_LINKS.map(function (l) {
      return '<a class="link-item" href="' + l.href + '" target="_blank" rel="noopener noreferrer">' + ic(l.icon) + '<span>' + esc(l.label) + '</span></a>';
    }).join('');

    $('grantSelf').value = state.grantSelf;
    $('grantType').value = String(state.grantType);
    updateGrantMatch();
  }
  function updateGrantChkCount() {
    var n = 0; Object.keys(state.grantChecks).forEach(function (k) { if (state.grantChecks[k]) n += 1; });
    $('grantChkCount').textContent = n + ' / ' + D.GRANT_CHECKLIST.length;
  }
  function updateGrantMatch() {
    var self = Math.max(0, Number(state.grantSelf) || 0); // 만 원
    var rate = Number(state.grantType);
    var out;
    if (rate === 0) {
      out = '<div class="match-card em"><small>내 자부담</small><b>0원 (무상)</b></div>' +
        '<div class="match-card gold"><small>지원 한도 (최대)</small><b>4,000만 원</b></div>' +
        '<div class="match-card sky"><small>활동비</small><b>연 600만 원 (월 50만)</b></div>' +
        '<p class="match-note">신사업창업사관학교: 100% 무상 + 월 50만 원 활동비 · 실제 지원 규모는 공고문 확인</p>';
    } else {
      var totalMan = self / (rate / 100);
      var govMan = totalMan - self;
      var mult = 100 / rate;
      out = '<div class="match-card em"><small>내 자부담 현금</small><b>' + fmtMoney(self * 10000) + '</b></div>' +
        '<div class="match-card gold"><small>정부 지원 (매칭)</small><b>' + fmtMoney(govMan * 10000) + '</b></div>' +
        '<div class="match-card sky"><small>총 사업비</small><b>' + fmtMoney(totalMan * 10000) + '</b></div>' +
        '<p class="match-note">자부담률 ' + rate + '% 가정 → 약 ' + manual(mult) + '배 매칭 · 예: 자부담 1,000만 원이면 총 사업비 ' + fmtMoney((1000 / (rate / 100)) * 10000) + ' · 실제 비율·규모는 공고문 확인</p>';
    }
    $('grantMatchOut').innerHTML = out;
  }

  /* ================================================================
   * 손실 방어
   * ================================================================ */
  var LOSS_BIND = [
    ['lossAd', 'adMonthly', '만'], ['lossAdFail', 'adFailPct', '%'], ['lossInvPct', 'inventoryPct', '%'],
    ['lossBadStock', 'badStockPct', '%'], ['lossDisposal', 'disposalLossPct', '%'], ['lossRefund', 'refundPct', '%'],
    ['lossRefundLoss', 'refundLossPct', '%'], ['lossPriceDrop', 'priceDropPct', '%']
  ];
  function renderLossInputs() {
    LOSS_BIND.forEach(function (b) {
      var el = $(b[0]);
      if (el) el.value = state.loss[b[1]];
    });
  }
  function updateLossOutputs() {
    LOSS_BIND.forEach(function (b) {
      var el = $(b[0] + 'Val');
      if (el) el.textContent = state.loss[b[1]] + b[2];
    });
    var L = lossCalc();
    $('lossInvested').textContent = '투입액(첫 1/3) ' + fmtMoney(L.invest);
    $('lossTotal').textContent = fmtMoney(L.total);
    $('lossPct').textContent = '시드 대비 ' + manual(L.pctOfSeed) + '% · 투입액 대비 ' + manual(L.pctOfInvest) + '%';
    var gb = $('lossGrade'); gb.textContent = L.grade; gb.className = 'badge ' + L.cls;
    $('lossMeterBar').style.width = Math.min(100, L.pctOfSeed / 60 * 100).toFixed(1) + '%';
    $('lossBreakdown').innerHTML = [
      ['재고 악성화 손실', '재고·도구 투입 ' + fmtMoney(L.invPart) + ' × 악성화율 × 처분 손실률', L.stockLoss],
      ['단가 하락 손실', '재고·도구 투입 × 단가 하락률', L.priceLoss],
      ['광고 낭비 (3개월)', '월 광고비 ' + krNum(state.loss.adMonthly) + '만 원 × 3개월 × 매출 없는 비율', L.adLoss],
      ['환불 손실', '서비스·마케팅 투입 ' + fmtMoney(L.otherPart) + ' × 환불률 × 회수 불가 비중', L.refundLoss]
    ].map(function (r) {
      return '<div class="bd-row"><span>' + esc(r[0]) + '<small>' + esc(r[1]) + '</small></span><b>' + fmtMoney(r[2]) + '</b></div>';
    }).join('') + '<div class="bd-row total"><span>최대 총손실 (첫 1/3 기준)</span><b>' + fmtMoney(L.total) + '</b></div>' +
      '<div class="bd-row"><span>참고: 시드 전체를 같은 비율로 투입했다면<small>같은 손실률이 시드 전체에 적용된다고 가정한 최악의 참고치</small></span><b>' + fmtMoney(L.fullSeed) + '</b></div>';
    var adv = $('lossAdvice');
    if (L.pctOfSeed >= 30) {
      adv.className = 'warn-box danger';
      adv.innerHTML = '⛔ <b>30% 손실 컷 도달</b> — 최대 손실이 시드의 ' + manual(L.pctOfSeed) + '%입니다. 즉시 중단하고 광고·재고·환불 구조를 다시 계산하세요. (30% 컷 기준선: ' + fmtMoney(state.seed * 0.3) + ')';
    } else if (L.pctOfSeed >= 15) {
      adv.className = 'warn-box';
      adv.innerHTML = '⚠ <b>주의 구간</b> — 최대 손실이 시드의 ' + manual(L.pctOfSeed) + '%입니다. 광고·재고 비중을 줄이고 첫 1/3만 유지하세요. (30% 컷 기준선: ' + fmtMoney(state.seed * 0.3) + ')';
    } else {
      adv.className = 'warn-box ok';
      adv.innerHTML = '✓ <b>안전 구간</b> — 최대 손실이 시드의 ' + manual(L.pctOfSeed) + '%로 30% 컷 기준선(' + fmtMoney(state.seed * 0.3) + ') 안에 있습니다. 이 기준을 넘으면 즉시 중단하세요.';
    }
  }

  /* ================================================================
   * 무기 진단
   * ================================================================ */
  function renderWeapon() {
    $('weaponList').innerHTML = D.WEAPONS.map(function (w) {
      var lv = Number(state.weapons[w.id]) || 0;
      return '<div class="weapon-row"><div class="weapon-info">' + ic(w.icon) + '<div><b>' + esc(w.name) + '</b><small>' + esc(w.desc) + '</small></div></div>' +
        '<div class="weapon-levels" role="group" aria-label="' + esc(w.name) + ' 수준">' +
        D.WEAPON_LEVELS.map(function (lab, i) {
          return '<button type="button" class="' + (lv === i ? 'active' : '') + '" data-weapon="' + w.id + '" data-level="' + i + '" aria-pressed="' + (lv === i ? 'true' : 'false') + '">' + lab + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    renderWeaponResults();
  }
  function renderWeaponResults() {
    var fit = weaponFit();
    var sorted = allPrograms().slice().sort(function (a, b) { return fit[b.id] - fit[a.id]; });
    var top = sorted[0];
    $('weaponTop').innerHTML = '<div class="wt-label">' + ic('trophy', 'sm') + ' 1순위 추천 로드맵 · 적합도 ' + fit[top.id] + '점</div>' +
      '<div class="wt-name">' + ic(top.icon) + ' ' + esc(top.name) + '<span class="prog-sub" style="margin-left:8px">' + esc(top.sub) + '</span></div>' +
      '<p>' + esc(top.fitNote) + '</p>' +
      '<div class="prog-actions"><button type="button" class="btn apply" data-apply-top="' + top.id + '">' + ic('refresh', 'sm') + ' 1순위를 시뮬레이터에 적용</button>' +
      '<button type="button" class="btn ghost" data-detail="' + top.id + '">' + ic('doc', 'sm') + ' 프로그램 상세 보기</button></div>';

    $('weaponResults').innerHTML = sorted.map(function (p, i) {
      return '<div class="score-row' + (i === 0 ? ' top' : '') + '"><span>' + (i + 1) + '. ' + esc(p.name) + '</span>' +
        '<span class="score-bar"><i style="width:' + fit[p.id] + '%"></i></span><span class="score-val">' + fit[p.id] + '점</span></div>';
    }).join('');

    $('weaponRoadmap').innerHTML = '<div class="card-head"><h3>' + ic('flag') + ' 1순위 [' + esc(top.name) + '] 3단계 로드맵</h3><span class="badge soft">첫 30일 기준</span></div>' +
      '<div class="roadmap-steps3">' + top.first30.map(function (w, i) {
        return '<div class="rs3"><b>' + (i + 1) + '단계 · ' + esc(w.week) + ' — ' + esc(w.label) + '</b><span>' + w.tasks.map(esc).join('<br>') + '</span></div>';
      }).join('') + '</div>';
  }

  /* ================================================================
   * 비교표 · 합법성
   * ================================================================ */
  function renderCompare() {
    $('compareTable').innerHTML = '<thead><tr>' + D.COMPARE_COLS.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      D.COMPARE_ROWS.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
    $('legalCards').innerHTML = D.LEGAL.map(function (l) {
      return '<div class="legal-card"><div class="lc-top">' + ic(l.icon) + '<span>' + esc(l.title) + '</span></div><p>' + esc(l.body) + '</p></div>';
    }).join('');
    renderBench();
    renderScam();
  }
  function renderBench() {
    var el = $('benchBoard');
    if (!el || !D.BENCHMARKS) return;
    var B = D.BENCHMARKS;
    el.innerHTML = '<div class="card-head"><h3>' + ic('trophy', 'sm') + ' 국내·글로벌 TOP 3 벤치마크 — 수익 모델 탐색 플랫폼에서 배운 점</h3><span class="badge soft">' + esc(B.date) + ' 조사 · 앱 안에 탑재</span></div>' +
      '<p class="lead">' + esc(B.note) + '</p>' +
      '<div class="bench-grid">' + B.groups.map(function (g) {
        return '<div class="bench-group"><div class="bench-group-label">' + esc(g.label) + '</div>' +
          g.items.map(function (it) {
            return '<div class="bench-item"><div class="bench-name">' + esc(it.name) + ' <small>' + esc(it.kind) + '</small></div>' +
              '<ul><li><b>강점</b> ' + esc(it.focus) + '</li><li><b>우리 앱에 반영</b> ' + esc(it.took) + '</li><li><b>한계</b> ' + esc(it.limit) + '</li></ul></div>';
          }).join('') + '</div>';
      }).join('') + '</div>' +
      '<p class="hint">※ 벤치마크는 플랫폼 공개 안내·정책 문서를 정리한 참고 자료이며, 특정 플랫폼 이용을 권유하거나 제휴한 것이 아닙니다.</p>';
  }
  function renderScam() {
    $('scamList').innerHTML = D.SCAM_ITEMS.map(function (it, i) {
      var on = !!state.scam[i];
      return '<li class="' + (on ? 'checked' : '') + '"><label><input type="checkbox" data-scam="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(it) + '</span></label></li>';
    }).join('');
    var n = 0; Object.keys(state.scam).forEach(function (k) { if (state.scam[k]) n += 1; });
    var badge = $('scamResult');
    badge.textContent = n + ' / 9';
    badge.className = 'badge ' + (n === 0 ? 'ok' : 'danger');
    var b = $('scamBanner');
    if (n === 0) {
      b.className = 'warn-box ok';
      b.innerHTML = '✓ 해당 항목 없음 — 그래도 계약서·사업자 등록 정보·수익 구조(원가·수수료·지급처)는 꼭 확인하세요.';
    } else {
      b.className = 'warn-box danger';
      b.innerHTML = '⛔ <b>' + n + '개 항목 해당</b> — 하나라도 해당되면 위험 신호입니다. 입금·계약을 멈추고 가족·전문가와 함께 확인하세요.';
    }
  }

  /* ================================================================
   * A4 실행계획서
   * ================================================================ */
  function planData() {
    var sim = computeSim();
    var p = programById(state.programId);
    var seed = state.seed;
    var first = seed / 3;
    var lock = seed * state.emergencyPct / 100;
    var flex = first - lock;
    var fit = weaponFit();
    var topId = topProgramId();
    var gates = gateTotals();
    var scamN = 0; Object.keys(state.scam).forEach(function (k) { if (state.scam[k]) scamN += 1; });
    var L = lossCalc();
    return {
      p: p, seed: seed, mult: state.targetMult, sim: sim, first: first, lock: lock, flex: flex,
      net: netMarginPct(), cycleLabel: cycleLabel(), emergencyPct: state.emergencyPct,
      r2: reachInfo(sim, 2), r4: reachInfo(sim, 4), r10: reachInfo(sim, 10), rt: reachInfo(sim, state.targetMult),
      fit: fit, top: programById(topId), gates: gates, scamN: scamN, loss: L, date: todayStr()
    };
  }
  function renderPlanSheet() {
    var d = planData();
    $('planProgramNote').textContent = '현재 반영된 프로그램: ' + d.p.name + ' (' + d.p.sub + ') · 프로그램 변경은 [프로그램 20선] 탭에서';
    $('planSheet').innerHTML =
      '<div class="ps-top"><div><h3>시드머니 점프 실행 계획서</h3><small>SeedMoney Jump ' + APP_VERSION + ' · A4 1장 실행서 · ' + d.date + '</small></div>' +
      '<div style="text-align:right"><small><b>시드 ' + fmtMoney(d.seed) + ' → 목표 ' + d.mult + '× (' + fmtMoney(d.seed * d.mult) + ')</b></small><br><small>가상 시뮬레이션 · 수익 보장 아님</small></div></div>' +
      '<p class="ps-program">' + esc(progRankLabel(d.p)) + ' · ' + esc(d.p.name) + ' <span style="font-weight:700;color:#6b7280">— ' + esc(d.p.sub) + '</span></p>' +
      '<p class="ps-sub">' + esc(d.p.tag) + ' · 내 적합도 ' + d.fit[d.p.id] + '점 · 1순위 매칭: ' + esc(d.top.name) + ' (' + d.fit[d.top.id] + '점)</p>' +
      '<div class="ps-grid">' +
      '<div class="ps-cell"><small>현재 시드머니</small><b>' + fmtMoney(d.seed) + '</b></div>' +
      '<div class="ps-cell"><small>목표 금액 (' + d.mult + '×)</small><b>' + fmtMoney(d.seed * d.mult) + '</b></div>' +
      '<div class="ps-cell"><small>목표 도달 예상</small><b>' + (d.rt.ok ? d.rt.text + ' · ' + d.rt.cycles + '회전' : '도달 불가') + '</b></div>' +
      '<div class="ps-cell"><small>1회전 순마진</small><b>' + d.net + '% · ' + esc(d.cycleLabel) + '</b></div></div>' +
      '<h4>1/3 예산 배분 (비상금 보존 ' + d.emergencyPct + '%)</h4>' +
      '<table><thead><tr><th>구간</th><th>역할</th><th>금액</th></tr></thead><tbody>' +
      '<tr><td>첫 1/3 · 검증비</td><td>유료 판매 1건 검증에만 사용 (80% 이상만 집행)</td><td>' + fmtMoney(d.first) + '</td></tr>' +
      '<tr><td>둘째 1/3 · 증액분</td><td>1단계 Go 게이트 전부 통과 후 해제</td><td>' + fmtMoney(d.first) + '</td></tr>' +
      '<tr><td>비상금 잠금 (' + d.emergencyPct + '%)</td><td>마지막 1/3 중 절대 잠금 — 손대지 않음</td><td>' + fmtMoney(d.lock) + '</td></tr>' +
      '<tr><td>2차 증액 예비</td><td>비상금 잠금 후 마지막 1/3에 남은 몫</td><td>' + fmtMoney(d.flex) + '</td></tr></tbody></table>' +
      '<h4>회전 수지 (복리 회전 시뮬레이터 결과)</h4>' +
      '<div class="ps-2col"><table><thead><tr><th>목표</th><th>회전 수</th><th>예상 기간</th></tr></thead><tbody>' +
      [['2×', d.r2, 2], ['4×', d.r4, 4], ['10×', d.r10, 10]].map(function (x) {
        return '<tr><td>' + x[0] + ' · ' + fmtMoney(d.seed * x[2]) + '</td><td>' + (x[1].ok ? x[1].cycles + '회전' : '도달 불가') + '</td><td>' + (x[1].ok ? esc(x[1].text) : '—') + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<table><tbody>' +
      '<tr><th>매출총마진</th><td>' + state.gross + '%</td><th>광고·수수료·세금</th><td>' + state.ad + '% / ' + state.fee + '% / ' + state.tax + '%</td></tr>' +
      '<tr><th>차감 후 순마진</th><td><b>' + d.net + '%</b></td><th>재투자율</th><td>' + state.reinvest + '%</td></tr>' +
      '<tr><th>회전 주기</th><td>' + esc(d.cycleLabel) + '</td><th>누적 인출</th><td>' + fmtMoney(d.sim.cashOut) + '</td></tr></tbody></table></div>' +
      '<h4>첫 30일 액션플랜</h4>' +
      d.p.first30.map(function (w) { return '<div class="ps-week"><b>' + esc(w.week) + ' · ' + esc(w.label) + '</b><span>' + w.tasks.map(esc).join(' · ') + '</span></div>'; }).join('') +
      '<h4>리스크 방어선</h4>' +
      '<div class="ps-guards">' +
      '<div><b>30% 손실 컷:</b> 최대 손실 시드의 ' + manual(d.loss.pctOfSeed) + '% (' + d.loss.grade + ') · 기준선 ' + fmtMoney(d.seed * 0.3) + '</div>' +
      '<div><b>Go/Stop 게이트:</b> ' + d.gates.done + '/' + d.gates.total + ' 체크 · 1단계 통과 전 둘째 1/3 사용 금지</div>' +
      '<div><b>사기 9종 판별:</b> ' + d.scamN + '건 해당 · 하나라도 해당되면 즉시 중단</div>' +
      '<div><b>비상금:</b> ' + fmtMoney(d.lock) + ' 절대 잠금 (시드의 ' + d.emergencyPct + '%)</div></div>' +
      '<h4>꼭 지킬 것</h4><ul>' +
      d.p.guard.slice(0, 3).map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') +
      '<li>수익·지원금·세금·법률 정보는 가상 시뮬레이션과 공개 자료 정리이며, 공식 공고문과 전문가 확인을 거친다.</li></ul>' +
      '<div class="ps-foot"><span>시드머니 점프 (SeedMoney Jump) ' + APP_VERSION + ' · 무료 오프라인 PWA · 외부 전송 0건</span><span>본 실행서는 가상 시뮬레이션이며 수익을 보장하지 않습니다.</span></div>';
  }
  function planText() {
    var d = planData();
    var lines = [];
    lines.push('■ 시드머니 점프 실행 계획서 (SeedMoney Jump ' + APP_VERSION + ' · ' + d.date + ')');
    lines.push(progRankLabel(d.p) + ' · ' + d.p.name + ' — ' + d.p.sub);
    lines.push(d.p.tag + ' · 내 적합도 ' + d.fit[d.p.id] + '점 · 1순위 매칭: ' + d.top.name + ' (' + d.fit[d.top.id] + '점)');
    lines.push('');
    lines.push('▶ 요약');
    lines.push('- 현재 시드머니: ' + fmtMoney(d.seed));
    lines.push('- 목표 금액(' + d.mult + '×): ' + fmtMoney(d.seed * d.mult));
    lines.push('- 목표 도달 예상: ' + (d.rt.ok ? d.rt.text + ' · ' + d.rt.cycles + '회전' : '도달 불가'));
    lines.push('- 1회전 순마진: ' + d.net + '% · ' + d.cycleLabel + ' · 재투자 ' + state.reinvest + '%');
    lines.push('');
    lines.push('▶ 1/3 예산 배분 (비상금 보존 ' + d.emergencyPct + '%)');
    lines.push('- 첫 1/3 검증비: ' + fmtMoney(d.first));
    lines.push('- 둘째 1/3 증액분: ' + fmtMoney(d.first) + ' (1단계 Go 게이트 통과 후)');
    lines.push('- 비상금 잠금: ' + fmtMoney(d.lock) + ' (절대 잠금)');
    lines.push('- 2차 증액 예비: ' + fmtMoney(d.flex));
    lines.push('');
    lines.push('▶ 회전 수지');
    lines.push('- 2× ' + fmtMoney(d.seed * 2) + ': ' + (d.r2.ok ? d.r2.cycles + '회전 · ' + d.r2.text : '도달 불가'));
    lines.push('- 4× ' + fmtMoney(d.seed * 4) + ': ' + (d.r4.ok ? d.r4.cycles + '회전 · ' + d.r4.text : '도달 불가'));
    lines.push('- 10× ' + fmtMoney(d.seed * 10) + ': ' + (d.r10.ok ? d.r10.cycles + '회전 · ' + d.r10.text : '도달 불가'));
    lines.push('- 가정: 총마진 ' + state.gross + '% · 광고 ' + state.ad + '% · 반품·수수료 ' + state.fee + '% · 세금 ' + state.tax + '% → 순마진 ' + d.net + '%');
    lines.push('');
    lines.push('▶ 첫 30일 액션플랜');
    d.p.first30.forEach(function (w) { lines.push('- ' + w.week + ' (' + w.label + '): ' + w.tasks.join(' / ')); });
    lines.push('');
    lines.push('▶ 리스크 방어선');
    lines.push('- 30% 손실 컷: 최대 손실 시드의 ' + manual(d.loss.pctOfSeed) + '% (' + d.loss.grade + ') · 기준선 ' + fmtMoney(d.seed * 0.3));
    lines.push('- Go/Stop 게이트: ' + d.gates.done + '/' + d.gates.total + ' 체크 · 1단계 통과 전 둘째 1/3 사용 금지');
    lines.push('- 사기 9종 판별: ' + d.scamN + '건 해당');
    lines.push('- 비상금: ' + fmtMoney(d.lock) + ' 절대 잠금');
    lines.push('');
    lines.push('▶ 꼭 지킬 것');
    d.p.guard.slice(0, 3).forEach(function (g) { lines.push('- ' + g); });
    lines.push('- 수익·지원금·세금·법률 정보는 가상 시뮬레이션과 공개 자료 정리이며, 공식 공고문과 전문가 확인을 거칩니다.');
    lines.push('');
    lines.push('※ 본 실행서는 가상 시뮬레이션이며 수익을 보장하지 않습니다. · 시드머니 점프 ' + APP_VERSION);
    return lines.join('\n');
  }
  function printPlan() {
    renderPlanSheet();
    activateTab('plan', true);
    setTimeout(function () { window.print(); }, 60);
  }
  function copyPlan() {
    var text = planText();
    var done = function () { toast('실행계획서 텍스트를 복사했습니다'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { legacyCopy(text); done(); });
    } else { legacyCopy(text); done(); }
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* 무시 */ }
    ta.remove();
  }
  function exportPlanPng() {
    var d = planData();
    var W = 794, H = 1123;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    var font = '"Noto Sans CJK KR","Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#059669'; ctx.fillRect(0, 0, W, 14);
    var y = 56;
    function text(t, x, yy, size, weight, color, align) {
      ctx.font = (weight || 700) + ' ' + (size || 13) + 'px ' + font;
      ctx.fillStyle = color || '#111827'; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(t, x, yy);
    }
    function wrap(t, x, yy, maxW, size, weight, color, lh) {
      ctx.font = (weight || 600) + ' ' + (size || 12) + 'px ' + font;
      var words = String(t).split(' ');
      var line = '', curY = yy;
      for (var i = 0; i < words.length; i++) {
        var test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxW && line) {
          text(line, x, curY, size, weight, color);
          curY += lh || size + 4; line = words[i];
        } else line = test;
      }
      if (line) { text(line, x, curY, size, weight, color); curY += lh || size + 4; }
      return curY;
    }
    function section(title, yy) {
      text(title, 40, yy, 15, 900, '#047857');
      ctx.fillStyle = '#10b981'; ctx.fillRect(40, yy + 5, 714, 1.5);
      return yy + 24;
    }
    text('시드머니 점프 실행 계획서', 40, y, 26, 900, '#065f46'); y += 20;
    text('SeedMoney Jump ' + APP_VERSION + ' · A4 1장 실행서 · ' + d.date, 40, y, 10.5, 700, '#6b7280');
    text('가상 시뮬레이션 · 수익 보장 아님', 754, y, 10.5, 700, '#6b7280', 'right'); y += 26;
    text(progRankLabel(d.p) + ' · ' + d.p.name + ' — ' + d.p.sub, 40, y, 17, 900, '#111827'); y += 20;
    y = wrap(d.p.tag + ' · 내 적합도 ' + d.fit[d.p.id] + '점 · 1순위 매칭: ' + d.top.name + ' (' + d.fit[d.top.id] + '점)', 40, y, 714, 11.5, 700, '#6b7280', 16) + 10;

    // 요약 4칸
    var cells = [
      ['현재 시드머니', fmtMoney(d.seed)], ['목표 금액 (' + d.mult + '×)', fmtMoney(d.seed * d.mult)],
      ['목표 도달 예상', d.rt.ok ? d.rt.text + ' · ' + d.rt.cycles + '회전' : '도달 불가'], ['1회전 순마진', d.net + '% · ' + d.cycleLabel]
    ];
    var cw = (714 - 3 * 8) / 4;
    cells.forEach(function (cl, i) {
      var cx = 40 + i * (cw + 8);
      ctx.fillStyle = '#f0fdf7'; ctx.strokeStyle = '#d1fae5'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(cx, y, cw, 48, 6); ctx.fill(); ctx.stroke();
      text(cl[0], cx + 9, y + 17, 9.5, 700, '#6b7280');
      text(cl[1], cx + 9, y + 37, 13.5, 900, '#111827');
    });
    y += 64;

    y = section('1/3 예산 배분 (비상금 보존 ' + d.emergencyPct + '%)', y);
    var rows1 = [
      ['첫 1/3 · 검증비', '유료 판매 1건 검증에만 사용 (80% 이상만 집행)', fmtMoney(d.first)],
      ['둘째 1/3 · 증액분', '1단계 Go 게이트 전부 통과 후 해제', fmtMoney(d.first)],
      ['비상금 잠금 (' + d.emergencyPct + '%)', '마지막 1/3 중 절대 잠금 — 손대지 않음', fmtMoney(d.lock)],
      ['2차 증액 예비', '비상금 잠금 후 마지막 1/3에 남은 몫', fmtMoney(d.flex)]
    ];
    ctx.fillStyle = '#f3faf7'; ctx.fillRect(40, y - 12, 714, 20);
    text('구간', 48, y + 3, 10, 900, '#065f46'); text('역할', 190, y + 3, 10, 900, '#065f46'); text('금액', 754, y + 3, 10, 900, '#065f46', 'right');
    y += 18;
    rows1.forEach(function (r, i) {
      ctx.strokeStyle = '#e5e7eb'; ctx.beginPath(); ctx.moveTo(40, y + 6); ctx.lineTo(754, y + 6); ctx.stroke();
      text(r[0], 48, y, 11, 800, '#111827'); text(r[1], 190, y, 10.5, 600, '#374151'); text(r[2], 754, y, 11, 800, '#111827', 'right');
      y += 17;
    });
    y += 12;

    y = section('회전 수지', y);
    [['2×', d.r2, 2], ['4×', d.r4, 4], ['10×', d.r10, 10]].forEach(function (x) {
      text(x[0] + ' · ' + fmtMoney(d.seed * x[2]), 48, y, 11, 800, '#111827');
      text(x[1].ok ? x[1].cycles + '회전 · ' + x[1].text + ' (' + krNum(x[1].days) + '일)' : '도달 불가', 210, y, 10.5, 600, '#374151');
      y += 16;
    });
    y += 4;
    y = wrap('가정: 매출총마진 ' + state.gross + '% · 광고 ' + state.ad + '% · 반품·수수료 ' + state.fee + '% · 세금 ' + state.tax + '% → 순마진 ' + d.net + '% · 회전 주기 ' + d.cycleLabel + ' · 재투자율 ' + state.reinvest + '% · 누적 인출 ' + fmtMoney(d.sim.cashOut), 48, y, 700, 10.5, 600, '#374151', 15) + 10;

    y = section('첫 30일 액션플랜', y);
    d.p.first30.forEach(function (w) {
      text(w.week + ' · ' + w.label, 48, y, 11, 900, '#047857');
      y = wrap(w.tasks.join(' · '), 190, y, 558, 10.5, 600, '#374151', 15) + 2;
    });
    y += 10;

    y = section('리스크 방어선', y);
    var guards = [
      '30% 손실 컷: 최대 손실 시드의 ' + manual(d.loss.pctOfSeed) + '% (' + d.loss.grade + ') · 기준선 ' + fmtMoney(d.seed * 0.3),
      'Go/Stop 게이트: ' + d.gates.done + '/' + d.gates.total + ' 체크 · 1단계 통과 전 둘째 1/3 사용 금지',
      '사기 9종 판별: ' + d.scamN + '건 해당 · 하나라도 해당되면 즉시 중단',
      '비상금: ' + fmtMoney(d.lock) + ' 절대 잠금 (시드의 ' + d.emergencyPct + '%)'
    ];
    guards.forEach(function (g, i) {
      var gx = i % 2 === 0 ? 40 : 404, gy = y + Math.floor(i / 2) * 40;
      ctx.fillStyle = '#fff7ed'; ctx.strokeStyle = '#fed7aa'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(gx, gy - 16, 350, 34, 5); ctx.fill(); ctx.stroke();
      wrap(g, gx + 8, gy, 334, 9.8, 700, '#9a3412', 13);
    });
    y += 80 + 6;

    y = section('꼭 지킬 것', y);
    var keep = d.p.guard.slice(0, 3).concat(['수익·지원금·세금·법률 정보는 공식 공고문과 전문가 확인을 거칩니다.']);
    keep.forEach(function (g) { y = wrap('• ' + g, 48, y, 700, 10.5, 600, '#374151', 15) + 1; });

    ctx.fillStyle = '#e5e7eb'; ctx.fillRect(40, H - 54, 714, 1);
    text('시드머니 점프 (SeedMoney Jump) ' + APP_VERSION + ' · 무료 오프라인 PWA · 외부 전송 0건', 40, H - 34, 9.5, 600, '#6b7280');
    text('본 실행서는 가상 시뮬레이션이며 수익을 보장하지 않습니다.', 754, H - 34, 9.5, 600, '#6b7280', 'right');

    c.toBlob(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = '시드머니-점프-실행계획서-' + todayStr() + '.png';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
      toast('A4 실행계획서 PNG를 저장했습니다');
    }, 'image/png');
  }

  /* ================================================================
   * 저장소 · 히스토리
   * ================================================================ */
  function nextUpdateDate() {
    var now = new Date();
    for (var i = 0; i < 14; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 8, 0, 0, 0);
      if (d.getTime() > now.getTime() && (d.getDay() === 1 || d.getDay() === 4)) return d;
    }
    return null;
  }
  function fmtDateDot(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function renderStore() {
    var first = D.VERSIONS[0];
    $('versionBadge').textContent = first.v + ' · ' + first.date + ' ' + first.label;
    var nd = nextUpdateDate();
    var dayKo = nd ? ['일', '월', '화', '수', '목', '금', '토'][nd.getDay()] : '';
    $('nextUpdate').innerHTML = nd
      ? '다음 정기 업데이트: <b>' + fmtDateDot(nd) + ' (' + dayKo + ') 08:00</b> · ' + esc(D.UPDATE_SCHEDULE.cadence)
      : '정기 업데이트: ' + esc(D.UPDATE_SCHEDULE.cadence);
    $('versionList').innerHTML = D.VERSIONS.map(function (v) {
      return '<div class="version-item"><div class="vi-top"><span class="vi-v">' + esc(v.v) + '</span><span class="vi-date">' + esc(v.date) + ' ' + esc(v.label) + '</span></div><ul>' +
        v.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
    renderScenarios();
  }
  function scenarioSummary() {
    var sim = computeSim();
    var r2 = reachInfo(sim, 2), r4 = reachInfo(sim, 4), r10 = reachInfo(sim, 10);
    return { net: netMarginPct(), r2: r2.ok ? r2.cycles : null, r4: r4.ok ? r4.cycles : null, r10: r10.ok ? r10.cycles : null, program: programById(state.programId).name };
  }
  function renderScenarios() {
    var list = loadScenarios();
    $('scenarioCount').textContent = list.length + ' / ' + MAX_SCENARIOS;
    if (!list.length) {
      $('scenarioList').innerHTML = '<div class="empty-note">저장된 시나리오가 없습니다. 위에서 이름을 정하고 [저장]을 누르세요. (최대 20개)</div>';
      return;
    }
    $('scenarioList').innerHTML = list.map(function (s) {
      var sm = s.summary || {};
      var meta = fmtMoney(s.data.seed) + ' · ' + (sm.net != null ? sm.net + '%' : '—') + ' · 2× ' + (sm.r2 ? sm.r2 + '회전' : '—') + ' / 4× ' + (sm.r4 ? sm.r4 + '회전' : '—') + ' · ' + (sm.program || '');
      var when = s.savedAt ? fmtLocal(s.savedAt) : '';
      return '<div class="scenario-item" data-id="' + esc(s.id) + '"><div><div class="si-name">' + esc(s.name) + '</div><div class="si-meta">' + esc(meta) + ' · ' + esc(when) + '</div></div>' +
        '<div class="si-actions"><button type="button" class="btn small ghost" data-load="' + esc(s.id) + '">불러오기</button>' +
        '<button type="button" class="btn small ghost" data-del="' + esc(s.id) + '">' + ic('trash', 'sm') + ' 삭제</button></div></div>';
    }).join('');
  }
  function saveScenario() {
    var list = loadScenarios();
    var name = ($('scenarioName').value || '').trim();
    if (!name) name = '시나리오 ' + (list.length + 1);
    var entry = {
      id: 'sc' + Date.now() + Math.floor(Math.random() * 1000),
      name: name,
      savedAt: new Date().toISOString(),
      summary: scenarioSummary(),
      data: {
        seed: state.seed, targetMult: state.targetMult, gross: state.gross, ad: state.ad, fee: state.fee, tax: state.tax,
        cycleVal: state.cycleVal, cycleUnit: state.cycleUnit, reinvest: state.reinvest, programId: state.programId,
        emergencyPct: state.emergencyPct, weapons: JSON.parse(JSON.stringify(state.weapons)), loss: JSON.parse(JSON.stringify(state.loss))
      }
    };
    if (list.length >= MAX_SCENARIOS) { list.shift(); toast('최대 20개 — 가장 오래된 시나리오를 교체했습니다'); }
    list.push(entry);
    saveScenarios(list);
    $('scenarioName').value = '';
    renderScenarios();
    toast('[' + name + '] 시나리오를 저장했습니다');
  }
  function loadScenarioById(id) {
    var list = loadScenarios();
    var s = list.filter(function (x) { return x.id === id; })[0];
    if (!s) { toast('시나리오를 찾을 수 없습니다'); return; }
    var dta = s.data;
    Object.keys(dta).forEach(function (k) {
      if (k === 'weapons' || k === 'loss') state[k] = Object.assign({}, state[k], dta[k]);
      else state[k] = dta[k];
    });
    state.seed = clamp(state.seed, 1000000, 100000000);
    state.emergencyPct = clamp(state.emergencyPct, 25, 30);
    saveState();
    syncInputsFromState();
    renderAllOutputs();
    toast('[' + s.name + '] 시나리오를 불러왔습니다');
  }
  function deleteScenario(id) {
    var list = loadScenarios().filter(function (x) { return x.id !== id; });
    saveScenarios(list);
    renderScenarios();
    toast('시나리오를 삭제했습니다');
  }
  function exportJson() {
    var payload = { app: '시드머니 점프 (SeedMoney Jump)', version: APP_VERSION, exportedAt: new Date().toISOString(), state: state, scenarios: loadScenarios() };
    downloadText('시드머니-점프-백업-' + todayStr().replace(/-/g, '') + '.json', JSON.stringify(payload, null, 2), 'application/json');
    toast('JSON 백업 파일을 저장했습니다');
  }
  function csvCell(v) {
    v = v == null ? '' : String(v);
    return '"' + v.replace(/"/g, '""') + '"';
  }
  function scenarioRow(s) {
    var d = s.data, sm = s.summary || {}, L = d.loss || D.LOSS_DEFAULTS;
    return [s.name, s.savedAt ? fmtLocal(s.savedAt) : '', d.seed, d.targetMult, d.gross, d.ad, d.fee, d.tax, sm.net, d.cycleVal + (d.cycleUnit === 'day' ? '일' : d.cycleUnit === 'week' ? '주' : '개월'), d.reinvest, sm.r2 || '', sm.r4 || '', sm.r10 || '', sm.program || '', d.emergencyPct, d.weapons ? D.WEAPONS.map(function (w) { return w.name + '=' + (d.weapons[w.id] || 0); }).join(' ') : '', L.adMonthly].map(csvCell).join(',');
  }
  function exportCsv() {
    var head = ['이름', '저장시각', '시드머니(원)', '목표배수', '매출총마진(%)', '광고(%)', '반품수수료(%)', '세금(%)', '순마진(%)', '회전주기', '재투자(%)', '2×회전', '4×회전', '10×회전', '프로그램', '비상금보존(%)', '무기진단', '월광고비(만원)'];
    var list = loadScenarios();
    var rows;
    if (list.length) rows = list.map(scenarioRow);
    else rows = [scenarioRow({ name: '현재 상태', savedAt: new Date().toISOString(), summary: scenarioSummary(), data: state })];
    var csv = '\ufeff' + head.map(csvCell).join(',') + '\r\n' + rows.join('\r\n');
    downloadText('시드머니-점프-시나리오-' + todayStr().replace(/-/g, '') + '.csv', csv, 'text/csv');
    toast('CSV 파일을 저장했습니다 (' + rows.length + '건)');
  }
  function importJsonFile(file) {
    if (!file) return;
    file.text().then(function (txt) {
      try {
        var obj = JSON.parse(txt);
        if (obj && obj.state && typeof obj.state === 'object') {
          var def = defaultState();
          Object.keys(def).forEach(function (k) {
            if (obj.state[k] === undefined || obj.state[k] === null) return;
            if (typeof def[k] === 'object' && !Array.isArray(def[k])) state[k] = Object.assign({}, def[k], obj.state[k]);
            else state[k] = obj.state[k];
          });
          state.seed = clamp(state.seed, 1000000, 100000000);
          state.targetMult = [2, 4, 10].indexOf(Number(state.targetMult)) >= 0 ? Number(state.targetMult) : 4;
          state.emergencyPct = clamp(state.emergencyPct, 25, 30);
          if (!D.WEAPON_WEIGHTS[state.programId]) state.programId = 'p1';
        }
        if (Array.isArray(obj.scenarios)) {
          var clean = obj.scenarios.filter(function (x) { return x && x.name && x.data; }).slice(0, MAX_SCENARIOS);
          saveScenarios(clean);
          renderScenarios();
        }
        saveState();
        syncInputsFromState();
        renderAllOutputs();
        toast('백업을 불러왔습니다');
      } catch (e) { toast('JSON 파일을 읽을 수 없습니다'); }
    }).catch(function () { toast('파일을 읽을 수 없습니다'); });
  }

  /* ================================================================
   * 공유
   * ================================================================ */
  function shareText() {
    var sim = computeSim();
    return '시드머니 점프 (SeedMoney Jump) ' + APP_VERSION + ' — ' + fmtMoney(state.seed) + ' → ' + fmtMoney(state.seed * state.targetMult) +
      ' (' + state.targetMult + '×) · 순마진 ' + netMarginPct() + '% · ' + reachInfo(sim, state.targetMult).text +
      ' · 합법 비주식·비코인 시드 성장 로드맵 + 추천 프로그램 20선(기본 5선 + 1회차 5선 + 2회차 5선 + 2026-12-31 3회차 신규 5선)';
  }
  function copyShare() {
    var url = location.href.split('#')[0].split('?')[0];
    var text = shareText() + '\n' + url;
    var done = function () { toast('공유 링크를 복사했습니다'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { legacyCopy(text); done(); });
    } else { legacyCopy(text); done(); }
  }
  function doShare() {
    var url = location.href.split('#')[0].split('?')[0];
    var text = shareText();
    if (navigator.share) {
      navigator.share({ title: '시드머니 점프 (SeedMoney Jump)', text: text, url: url })
        .then(function () { toast('공유 창을 열었습니다'); })
        .catch(function (err) { if (err && err.name === 'AbortError') return; copyShare(); });
    } else { copyShare(); }
  }

  /* ================================================================
   * 글자 크기 · 입력 동기화
   * ================================================================ */
  function applyFs() {
    document.documentElement.setAttribute('data-fs', state.fs ? '1' : '0');
    document.querySelectorAll('.fs-btn').forEach(function (b) {
      b.classList.toggle('active', Number(b.getAttribute('data-size')) === state.fs);
    });
  }
  function setFs(v) {
    state.fs = v === 1 ? 1 : 0;
    applyFs(); saveState();
    toast(state.fs ? '큰 글씨 1.15× 로 설정했습니다' : '보통 글씨로 되돌렸습니다');
  }

  function syncInputsFromState() {
    var s = state;
    var si = $('seedInput'); if (si) si.value = s.seed;
    var ss = $('simSeed'); if (ss) ss.value = s.seed;
    var sn = $('simSeedNum'); if (sn) sn.value = s.seed;
    $('simGross').value = s.gross; $('simAd').value = s.ad; $('simFee').value = s.fee; $('simTax').value = s.tax;
    $('simCycleVal').value = s.cycleVal; $('simCycleUnit').value = s.cycleUnit; $('simReinvest').value = s.reinvest;
    $('emergencyPct').value = s.emergencyPct;
    $('grantSelf').value = s.grantSelf; $('grantType').value = String(s.grantType);
    if (!state.loss) state.loss = JSON.parse(JSON.stringify(D.LOSS_DEFAULTS));
    LOSS_BIND.forEach(function (b) { var el = $(b[0]); if (el) el.value = state.loss[b[1]]; });
    document.querySelectorAll('#dashMult button').forEach(function (b) { b.classList.toggle('active', Number(b.getAttribute('data-mult')) === s.targetMult); });
  }

  function renderAllOutputs() {
    renderDashboard();
    renderPrograms();
    renderSimStatic();
    updateSimOutputs();
    renderPlanner();
    renderGrants();
    renderLossInputs();
    updateLossOutputs();
    renderWeapon();
    renderScam();
    renderPlanSheet();
    renderStore();
  }

  /* ================================================================
   * 이벤트
   * ================================================================ */
  function bindEvents() {
    // 탭
    $('tabbar').addEventListener('click', function (e) {
      var b = e.target.closest('.tab-btn'); if (!b) return;
      activateTab(b.getAttribute('data-tab'));
    });
    // 글자 크기
    document.querySelectorAll('.fs-btn').forEach(function (b) {
      b.addEventListener('click', function () { setFs(Number(b.getAttribute('data-size'))); });
    });
    // 공유
    $('btnShare').addEventListener('click', doShare);

    // hero CTA
    $('btnHeroPrograms').addEventListener('click', function () { activateTab('programs'); });
    $('btnHeroSim').addEventListener('click', function () { activateTab('sim'); });
    $('btnDashPlanner').addEventListener('click', function () { activateTab('planner'); });
    $('btnDashWeapon').addEventListener('click', function () { activateTab('weapon'); });

    // 대시보드
    $('seedInput').addEventListener('input', function () {
      var v = clamp($('seedInput').value, 1000000, 100000000);
      state.seed = Math.round(v / 100000) * 100000 || 1000000; if (state.seed < 1000000) state.seed = 1000000;
      $('simSeed').value = state.seed; $('simSeedNum').value = state.seed;
      saveState(); renderDashboard(); updateSimOutputs(); renderPlanner(); updateLossOutputs(); renderPlanSheet();
    });
    $('dashMult').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-mult]'); if (!b) return;
      state.targetMult = Number(b.getAttribute('data-mult'));
      saveState(); renderDashboard(); updateSimOutputs(); renderPlanSheet();
    });
    $('seedChips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip-btn'); if (!b) return;
      state.seed = Number(b.getAttribute('data-seed'));
      $('simSeed').value = state.seed; $('simSeedNum').value = state.seed;
      saveState(); renderDashboard(); updateSimOutputs(); renderPlanner(); updateLossOutputs(); renderPlanSheet();
      toast('시드머니를 ' + fmtMoney(state.seed) + '로 설정했습니다');
    });
    $('dashRecBody').addEventListener('click', function (e) {
      var ap = e.target.closest('[data-apply]'); if (ap) { applyProgram(ap.getAttribute('data-apply')); return; }
      var dt = e.target.closest('[data-detail]'); if (dt) { state.programId = dt.getAttribute('data-detail'); state.progFilter = 'all'; saveState(); renderPrograms(); renderPlanSheet(); activateTab('programs'); }
    });

    // 프로그램 20선
    $('progFilters').addEventListener('click', function (e) {
      var b = e.target.closest('[data-prog-filter]'); if (!b) return;
      state.progFilter = b.getAttribute('data-prog-filter');
      var list = visiblePrograms();
      if (list.length && !list.some(function (p) { return p.id === state.programId; })) state.programId = list[0].id;
      saveState(); renderPrograms(); renderDashboard(); renderPlanSheet();
    });
    $('programCards').addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var ap = e.target.closest('[data-apply]'); if (ap) { applyProgram(ap.getAttribute('data-apply')); return; }
      var card = e.target.closest('.prog-card'); if (!card) return;
      state.programId = card.getAttribute('data-prog'); saveState(); renderPrograms(); renderDashboard(); renderPlanSheet();
    });
    $('programCards').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.prog-card'); if (!card) return;
      e.preventDefault(); state.programId = card.getAttribute('data-prog'); saveState(); renderPrograms(); renderDashboard(); renderPlanSheet();
    });
    $('programDetail').addEventListener('click', function (e) {
      var ap = e.target.closest('[data-apply]'); if (ap) { applyProgram(ap.getAttribute('data-apply')); return; }
      if (e.target.closest('[data-goto-plan]')) { renderPlanSheet(); activateTab('plan'); return; }
      if (e.target.closest('[data-goto-sim]')) { activateTab('sim'); }
    });

    // 시뮬레이터 입력
    function simChanged(kind, val) {
      if (kind === 'gross') state.gross = clamp(val, 5, 95);
      else if (kind === 'ad') state.ad = clamp(val, 0, 30);
      else if (kind === 'fee') state.fee = clamp(val, 0, 20);
      else if (kind === 'tax') state.tax = clamp(val, 0, 30);
      else if (kind === 'reinvest') state.reinvest = clamp(val, 0, 100);
      else if (kind === 'cycleVal') state.cycleVal = clamp(val, 1, 365);
      else if (kind === 'seed') { state.seed = clamp(val, 1000000, 100000000); $('simSeed').value = state.seed; $('simSeedNum').value = state.seed; $('seedInput').value = state.seed; }
      saveState(); updateSimOutputs(); renderDashboard(); renderPlanner(); updateLossOutputs(); renderPlanSheet();
    }
    $('simGross').addEventListener('input', function () { simChanged('gross', this.value); });
    $('simAd').addEventListener('input', function () { simChanged('ad', this.value); });
    $('simFee').addEventListener('input', function () { simChanged('fee', this.value); });
    $('simTax').addEventListener('input', function () { simChanged('tax', this.value); });
    $('simReinvest').addEventListener('input', function () { simChanged('reinvest', this.value); });
    $('simSeed').addEventListener('input', function () { simChanged('seed', this.value); });
    $('simSeedNum').addEventListener('input', function () { simChanged('seed', this.value); });
    $('simCycleVal').addEventListener('input', function () { simChanged('cycleVal', this.value); });
    $('simCycleUnit').addEventListener('change', function () { state.cycleUnit = this.value; saveState(); updateSimOutputs(); renderDashboard(); renderPlanSheet(); });
    $('simReset').addEventListener('click', function () {
      var d = defaultState();
      state.gross = d.gross; state.ad = d.ad; state.fee = d.fee; state.tax = d.tax; state.cycleVal = d.cycleVal; state.cycleUnit = d.cycleUnit; state.reinvest = d.reinvest;
      saveState(); syncInputsFromState(); renderAllOutputs(); toast('시뮬레이터를 기본값으로 되돌렸습니다');
    });
    $('simPresets').addEventListener('click', function (e) {
      var b = e.target.closest('[data-preset]'); if (!b) return;
      applyProgram(b.getAttribute('data-preset'), true);
    });

    // 1/3 플래너
    $('emergencyPct').addEventListener('input', function () {
      state.emergencyPct = clamp(this.value, 25, 30); saveState(); renderPlanner(); renderDashboard(); renderPlanSheet();
    });
    $('gatesWrap').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-gate]'); if (!cb) return;
      state.gates[cb.getAttribute('data-gate')] = cb.checked; saveState(); renderPlanner(); renderDashboard(); renderPlanSheet();
    });

    // 지원금
    $('grantSelf').addEventListener('input', function () { state.grantSelf = Math.max(0, Number(this.value) || 0); saveState(); updateGrantMatch(); });
    $('grantType').addEventListener('change', function () { state.grantType = this.value; saveState(); updateGrantMatch(); });
    $('grantChecklist').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-grantchk]'); if (!cb) return;
      state.grantChecks[cb.getAttribute('data-grantchk')] = cb.checked; saveState(); renderGrants();
    });

    // 손실 방어
    LOSS_BIND.forEach(function (b) {
      var el = $(b[0]); if (!el) return;
      el.addEventListener('input', function () {
        state.loss[b[1]] = clamp(this.value, Number(this.min) || 0, Number(this.max) || 100);
        saveState(); updateLossOutputs(); renderDashboard(); renderPlanSheet();
      });
    });

    // 무기 진단
    $('weaponList').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-weapon]'); if (!b) return;
      state.weapons[b.getAttribute('data-weapon')] = Number(b.getAttribute('data-level'));
      saveState(); renderWeapon(); renderDashboard(); renderPrograms(); renderPlanSheet();
    });
    $('weaponTop').addEventListener('click', function (e) {
      var ap = e.target.closest('[data-apply-top]'); if (ap) { applyProgram(ap.getAttribute('data-apply-top')); return; }
      var dt = e.target.closest('[data-detail]'); if (dt) { state.programId = dt.getAttribute('data-detail'); state.progFilter = 'all'; saveState(); renderPrograms(); renderPlanSheet(); activateTab('programs'); }
    });

    // 사기 체크
    $('scamList').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-scam]'); if (!cb) return;
      state.scam[cb.getAttribute('data-scam')] = cb.checked; saveState(); renderScam(); renderPlanSheet();
    });

    // 실행서
    $('btnPrint').addEventListener('click', printPlan);
    $('btnCopy').addEventListener('click', copyPlan);
    $('btnPng').addEventListener('click', exportPlanPng);

    // 저장소
    $('btnSaveScenario').addEventListener('click', saveScenario);
    $('scenarioList').addEventListener('click', function (e) {
      var ld = e.target.closest('[data-load]'); if (ld) { loadScenarioById(ld.getAttribute('data-load')); return; }
      var dl = e.target.closest('[data-del]'); if (dl) { deleteScenario(dl.getAttribute('data-del')); }
    });
    $('btnExportJson').addEventListener('click', exportJson);
    $('btnExportCsv').addEventListener('click', exportCsv);
    $('importJson').addEventListener('change', function () { importJsonFile(this.files && this.files[0]); this.value = ''; });
  }

  /* ================================================================
   * 부트
   * ================================================================ */
  function boot() {
    state = loadState();
    try { applyFs(); } catch (e) { /* 무시 */ }
    renderTabs();

    // 고정 아이콘
    var logo = ic('rocket'); $('brandLogo').innerHTML = logo; $('footerLogo').innerHTML = logo;
    $('shareIcon').innerHTML = ic('share');
    $('guideIc').innerHTML = ic('compass');
    $('heroEyebrowIc').innerHTML = ic('spark');
    hydrateIcons(document);

    bindEvents();
    syncInputsFromState();
    renderCompare();     // 정적 표·합법성·벤치마크·사기 체크
    renderV15Banner();   // v1.5 3회차 업데이트 요약
    renderV14Banner();   // v1.4 2회차 업데이트 요약
    renderV11Banner();   // v1.1 1회차 업데이트 요약
    renderAllOutputs();
    activateTab('dashboard', true);

    // 서비스워커
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* 오프라인 등록 실패 무시 */ });
      });
      if (document.readyState === 'complete') {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
