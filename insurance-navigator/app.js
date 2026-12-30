/* ═════════════════════════════════════════════════════════════════════
   보험 내비게이터 v1.0 — app.js (Insurance Navigator)
   자체 제작 · 외부 라이브러리 0 · 입력값은 localStorage에만 저장
   ═════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.IN_DATA;
  var NS = 'insNav.v1.';
  var K = {
    cmp: NS + 'cmp', diag: NS + 'diag', tco: NS + 'tco', nav: NS + 'nav', claim: NS + 'claim',
    ledger: NS + 'ledger', leads: NS + 'leads', partner: NS + 'partner', settle: NS + 'settle',
    shorts: NS + 'shorts', links: NS + 'links', attr: NS + 'attr', guide: NS + 'guide',
    fee: NS + 'fee', comp: NS + 'comp', kw: NS + 'kw', sub: NS + 'leadSub'
  };

  /* ───────────── 기본 유틸 ───────────── */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function won(n) { return fmt(n) + '원'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function uid() { return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function load(k, fb) { try { var v = localStorage.getItem(k); if (v === null) return fb; return JSON.parse(v); } catch (e) { return fb; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nowStamp() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function daysUntil(iso) {
    if (!iso) return null;
    var t = new Date(iso + 'T00:00:00');
    if (isNaN(t.getTime())) return null;
    var now = new Date(); now.setHours(0, 0, 0, 0);
    return Math.round((t.getTime() - now.getTime()) / 86400000);
  }
  function nextAnnual(monthDayIso) { /* 매년 같은 날짜 기준 다음 도래일 */
    if (!monthDayIso) return null;
    var p = monthDayIso.split('-'); if (p.length < 3) return null;
    var m = parseInt(p[1], 10), d = parseInt(p[2], 10);
    if (!m || !d) return null;
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var y = now.getFullYear();
    var t = new Date(y, m - 1, d);
    if (t.getTime() < now.getTime()) t = new Date(y + 1, m - 1, d);
    return { iso: t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'), days: Math.round((t.getTime() - now.getTime()) / 86400000) };
  }
  function ddayText(days) {
    if (days == null) return '';
    if (days === 0) return 'D-day';
    return days > 0 ? 'D-' + days : 'D+' + Math.abs(days);
  }
  function man(v) { return fmt(v) + '만'; }
  function shortWon(v) {
    if (v >= 100000000) return (v / 100000000).toFixed(1).replace(/\.0$/, '') + '억';
    if (v >= 10000) return Math.round(v / 10000).toLocaleString('ko-KR') + '만';
    return fmt(v);
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2200);
  }
  function copyText(text, okMsg) {
    function ok() { toast(okMsg || '복사되었습니다 ✓'); }
    function fb() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta); ta.focus(); ta.select();
        var done = document.execCommand('copy');
        document.body.removeChild(ta);
        if (done) ok(); else toast('복사할 내용을 직접 선택해 복사해 주세요');
      } catch (e) { toast('복사에 실패했습니다'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, fb);
    } else fb();
  }
  function download(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
      toast(name + ' 내려받기 완료');
    } catch (e) { toast('내려받기에 실패했습니다'); }
  }
  function printHTML(html) {
    $('#printSheet').innerHTML = html;
    $('#printSheet').setAttribute('aria-hidden', 'false');
    setTimeout(function () { try { window.print(); } catch (e) {} }, 60);
  }

  /* ───────────── 카테고리 도우미 ───────────── */
  var CAT_MAP = {};
  D.CATEGORIES.forEach(function (c) { CAT_MAP[c.id] = c; });
  function catById(id) { return CAT_MAP[id] || D.CATEGORIES[0]; }
  function catName(id) { return id === 'all' ? '종합 상담' : (CAT_MAP[id] ? CAT_MAP[id].name : id); }

  function interp(points, x) {
    if (!points || !points.length) return 1;
    if (x <= points[0][0]) return points[0][1];
    var last = points[points.length - 1];
    if (x >= last[0]) return last[1];
    for (var i = 0; i < points.length - 1; i++) {
      var a = points[i], b = points[i + 1];
      if (x >= a[0] && x <= b[0]) {
        var t = (x - a[0]) / (b[0] - a[0] || 1);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return 1;
  }

  /* ═══════════════════════════════════════════════════════════
     상태 (localStorage)
     ═══════════════════════════════════════════════════════════ */
  var cmp = load(K.cmp, null) || {};
  cmp.cat = cmp.cat || 'auto'; cmp.age = cmp.age || 35; cmp.gender = cmp.gender || 'M';
  cmp.opts = cmp.opts || {}; cmp.riders = cmp.riders || {}; cmp.renewal = cmp.renewal || {}; cmp.term = cmp.term || {};
  cmp.sort = cmp.sort || 'price'; cmp.filter = cmp.filter || 'all'; cmp.tray = cmp.tray || []; cmp.cands = cmp.cands || [];
  cmp.age = clamp(parseInt(cmp.age, 10) || 35, 18, 85);
  if (!CAT_MAP[cmp.cat]) cmp.cat = 'auto';

  function getOpt(catId, key) {
    var cat = catById(catId);
    var o = cat.options.filter(function (x) { return x.key === key; })[0];
    if (!o) return null;
    var cur = (cmp.opts[catId] || {})[key];
    return cur && o.choices.some(function (c) { return c.v === cur; }) ? cur : o.def;
  }
  function saveCmp() { save(K.cmp, cmp); }

  var diag = load(K.diag, null) || null;
  if (!diag || !Array.isArray(diag.policies)) {
    diag = { sampleId: 'p30', income: D.SAMPLE_PROFILES[0].income, policies: clone(D.SAMPLE_PROFILES[0].policies), editingId: null };
    save(K.diag, diag);
  }
  function saveDiag() { save(K.diag, diag); }

  var tco = Object.assign({ renew: 55000, level: 82000, rate: 7, horizon: 20, income: 3500000, premium: 180000, needIncome: 3500000, needMonths: 6, needCost: 500, needHave: 3000 }, load(K.tco, {}) || {});
  function saveTco() { save(K.tco, tco); }

  var nav = Object.assign({ name: '', age: 40, gender: 'M', concerns: [], budget: 150000, contact: 'written', time: '', memo: '', question: '', briefAt: null }, load(K.nav, {}) || {});
  function saveNav() { save(K.nav, nav); }

  var claim = Object.assign({ type: 'silson', checks: {} }, load(K.claim, {}) || {});
  function saveClaim() { save(K.claim, claim); }

  var ledger = load(K.ledger, null) || { items: [] };
  if (!Array.isArray(ledger.items)) ledger.items = [];
  function saveLedger() { save(K.ledger, ledger); }

  var leads = load(K.leads, null) || { list: [], sort: 'urgency' };
  if (!Array.isArray(leads.list)) leads.list = [];
  function saveLeads() { save(K.leads, leads); }

  var partner = load(K.partner, null) || { rates: {} };
  partner.rates = partner.rates || {};
  D.PARTNER_TYPES.forEach(function (p) {
    if (!partner.rates[p.id]) partner.rates[p.id] = { basis: p.basis, rate: p.rate };
  });
  function savePartner() { save(K.partner, partner); }

  var settle = load(K.settle, null) || { list: [], month: 'all' };
  if (!Array.isArray(settle.list)) settle.list = [];
  function saveSettle() { save(K.settle, settle); }

  var shorts = load(K.shorts, { active: 'ep01' }) || { active: 'ep01' };
  var links = load(K.links, { list: [] }) || { list: [] };
  if (!Array.isArray(links.list)) links.list = [];
  var attr = load(K.attr, null);
  var feeChecks = load(K.fee, []) || [];
  var compChecks = load(K.comp, []) || [];
  var guide = load(K.guide, { hidden: false }) || { hidden: false };
  var kwState = load(K.kw, { cat: 'auto' }) || { cat: 'auto' };

  /* ═══════════════════════════════════════════════════════════
     탭 내비게이션
     ═══════════════════════════════════════════════════════════ */
  var TABS = ['compare', 'leads', 'diagnose', 'tco', 'navigator', 'claim', 'benchmark', 'ledger'];
  var curTab = 'compare';
  var RENDER = {};

  function showTab(tab, opts) {
    if (TABS.indexOf(tab) < 0) tab = 'compare';
    curTab = tab;
    $$('.view').forEach(function (v) { v.classList.toggle('is-active', v.getAttribute('data-view') === tab); });
    $$('.tab').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-tab') === tab); });
    $$('#bottomNav button').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-tab') === tab); });
    try { history.replaceState(null, '', '#' + tab); } catch (e) {}
    if (RENDER[tab]) RENDER[tab]();
    if (!opts || !opts.noScroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ═══════════════════════════════════════════════════════════
     1. 1분 비교 — 계산
     ═══════════════════════════════════════════════════════════ */
  function calcPremium(catId, archId) {
    var cat = catById(catId);
    var arch = cat.archetypes[archId];
    var f = 1;
    f *= interp(D.AGE_CURVES[catId], cmp.age);
    f *= D.GENDER_FACTORS[catId][cmp.gender] || 1;
    var species = catId === 'pet' ? getOpt('pet', 'species') : null;
    cat.options.forEach(function (o) {
      if (catId === 'pet' && o.key === 'size' && species === 'cat') return;
      var sel = getOpt(catId, o.key);
      var ch = o.choices.filter(function (c) { return c.v === sel; })[0] || o.choices.filter(function (c) { return c.v === o.def; })[0];
      f *= ch ? ch.f : 1;
    });
    var rs = cmp.riders[catId] || {};
    cat.riders.forEach(function (r) { if (rs[r.key]) f *= (1 + r.f); });
    if (cat.renewalApplicable) f *= (D.RENEWAL_FACTORS[cmp.renewal[catId] || 'renew'] || 1);
    if (cat.termApplicable) f *= (D.TERM_FACTORS[cmp.term[catId] || '20'] || 1);
    return Math.max(1000, Math.round(arch.price * f / 100) * 100);
  }

  function computeAll(catId) {
    var cat = catById(catId);
    var gap = { auto: 0.22, silson: 0.10, cancer: 0.16, driver: 0.20, fire: 0.18, travel: 0.08, pet: 0.14 }[catId] || 0.15;
    var rows = D.ARCH_ORDER.map(function (id) {
      var a = cat.archetypes[id];
      var price = calcPremium(catId, id);
      var scores = a.scores;
      var avgCov = Math.round(scores.reduce(function (s, v) { return s + v; }, 0) / scores.length);
      var directPrice, agentPrice;
      if (a.channel === 'direct') { directPrice = price; agentPrice = Math.round(price * (1 + gap) / 100) * 100; }
      else if (a.channel === 'agent') { agentPrice = price; directPrice = Math.round(price / (1 + gap) / 100) * 100; }
      else { directPrice = Math.round(price * (1 - gap / 2) / 100) * 100; agentPrice = Math.round(price * (1 + gap / 2) / 100) * 100; }
      return { id: id, name: D.ARCH[id].name, sub: D.ARCH[id].sub, tone: D.ARCH[id].tone, price: price, directPrice: directPrice, agentPrice: agentPrice,
        channel: a.channel, channelLabel: D.CHANNEL_LABEL[a.channel], scores: scores, avgCov: avgCov,
        desc: a.desc, forWhom: a.forWhom, caution: a.caution, dims: cat.dims };
    });
    var prices = rows.map(function (r) { return r.price; });
    var avg = prices.reduce(function (s, v) { return s + v; }, 0) / rows.length;
    var minP = Math.min.apply(null, prices);
    var maxP = Math.max.apply(null, prices);
    rows.forEach(function (r) {
      r.idx = Math.round(r.price / avg * 100);
      r.value = Math.round(r.avgCov / (r.price / minP));
      r.annual = r.price * cat.mult;
      r.gapAmt = r.agentPrice - r.directPrice;
      r.isBest = r.price === minP;
    });
    return { rows: rows, avg: avg, minP: minP, maxP: maxP, cat: cat };
  }

  function condSummary(cat) {
    var parts = [cmp.age + '세', cmp.gender === 'M' ? '남' : '여'];
    if (cat.renewalApplicable) parts.push((cmp.renewal[cat.id] || 'renew') === 'renew' ? '갱신형' : '비갱신형');
    if (cat.termApplicable) parts.push({ '10': '10년납', '20': '20년납', '30': '30년납', 'whole': '전기납' }[cmp.term[cat.id] || '20']);
    if (cat.id === 'pet') {
      var sp = getOpt('pet', 'species') === 'cat' ? '고양이' : '강아지';
      parts.push(sp);
    }
    var rset = cmp.riders[cat.id] || {};
    var rc = Object.keys(rset).filter(function (k) { return rset[k]; }).length;
    if (rc) parts.push('특약 ' + rc + '개');
    return parts.join(' · ');
  }

  function budgetInsight(txt) { return txt; }

  function renderCmpForm() {
    var host = $('#cmpForm'); if (!host) return;
    var catBtns = D.CATEGORIES.map(function (c) {
      return '<button type="button" class="cat-btn' + (c.id === cmp.cat ? ' is-on' : '') + '" data-cat="' + c.id + '"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#' + c.icon + '"/></svg><span>' + esc(c.name) + '</span></button>';
    }).join('');
    host.innerHTML = '<h3 class="panel-title">⚡ 내 조건 입력</h3>' +
      '<div class="field"><span class="field-label">보험 카테고리</span><div class="cat-grid" id="catGrid">' + catBtns + '</div></div>' +
      '<div class="field-row" style="margin-top:12px">' +
        '<label class="field"><span class="field-label">나이</span><div class="inp-unit"><input type="number" id="inAge" min="18" max="85" value="' + cmp.age + '"> 세</div></label>' +
        '<div class="field"><span class="field-label">성별</span><div class="seg" id="inGender" role="group"><button type="button" data-v="M" class="' + (cmp.gender === 'M' ? 'is-on' : '') + '">남</button><button type="button" data-v="F" class="' + (cmp.gender === 'F' ? 'is-on' : '') + '">여</button></div></div>' +
      '</div>' +
      '<div id="cmpOptions"></div>' +
      '<p class="micro" style="margin-top:10px">· 입력값은 이 기기의 브라우저(localStorage)에만 저장됩니다.<br>· 모든 금액은 표준 보장 구조 기반 <b>참고 시뮬레이션</b>입니다.</p>';
    renderCmpOptions();
  }

  function renderCmpOptions() {
    var host = $('#cmpOptions'); if (!host) return;
    var cat = catById(cmp.cat);
    var html = '<div class="opt-block">';
    cat.options.forEach(function (o) {
      var sel = getOpt(cat.id, o.key);
      html += '<span class="field-label">' + esc(o.label) + '</span><div class="seg" data-opt="' + o.key + '">';
      o.choices.forEach(function (c) {
        html += '<button type="button" data-v="' + c.v + '" class="' + (c.v === sel ? 'is-on' : '') + '">' + esc(c.l) + '</button>';
      });
      html += '</div>';
    });
    html += '</div>';

    if (cat.renewalApplicable) {
      var rk = cmp.renewal[cat.id] || 'renew';
      html += '<div class="opt-block"><span class="field-label">갱신 유형</span><div class="seg" data-renewal="1">' +
        '<button type="button" data-v="renew" class="' + (rk === 'renew' ? 'is-on' : '') + '">갱신형</button>' +
        '<button type="button" data-v="level" class="' + (rk === 'level' ? 'is-on' : '') + '">비갱신형</button></div>' +
        '<p class="opt-help">' + (cat.renewalNote ? esc(cat.renewalNote) + ' ' : '') +
        (rk === 'level' ? '비갱신형은 초기 보험료가 약 26% 높지만 만기까지 보험료가 고정됩니다.' : '갱신형은 시작 보험료가 낮지만 갱신 때 보험료가 오릅니다.') + '</p></div>';
    }
    if (cat.termApplicable) {
      var tm = cmp.term[cat.id] || '20';
      var tops = [['10', '10년납'], ['20', '20년납'], ['30', '30년납'], ['whole', '전기납']];
      html += '<div class="opt-block"><span class="field-label">납입 기간</span><div class="seg" data-term="1">' +
        tops.map(function (t) { return '<button type="button" data-v="' + t[0] + '" class="' + (t[0] === tm ? 'is-on' : '') + '">' + t[1] + '</button>'; }).join('') +
        '</div><p class="opt-help">납입 기간이 짧을수록 월 보험료는 높고 총 납입액은 줄어듭니다.</p></div>';
    }

    var rset = cmp.riders[cat.id] || {};
    html += '<div class="opt-block"><span class="field-label">할인 · 추가 특약</span><div class="chip-row" data-riders="1">';
    cat.riders.forEach(function (r) {
      var on = !!rset[r.key];
      html += '<button type="button" class="chip' + (on ? ' is-on' : '') + '" data-v="' + r.key + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(r.l) + ' <small>' + (r.f < 0 ? '−' : '+') + Math.round(Math.abs(r.f) * 100) + '%</small></button>';
    });
    html += '</div></div>';
    host.innerHTML = html;
  }

  function idxBadgeClass(idx) { return idx < 92 ? 'idx-good' : (idx <= 110 ? 'idx-mid' : 'idx-high'); }

  function renderCompare() {
    var out = computeAll(cmp.cat);
    var cat = out.cat;
    var rows = out.rows.slice();

    /* 인사이트 */
    var best = rows.reduce(function (a, b) { return a.price <= b.price ? a : b; });
    var worst = rows.reduce(function (a, b) { return a.price >= b.price ? a : b; });
    var minDirect = Math.min.apply(null, rows.map(function (r) { return r.directPrice; }));
    var minAgent = Math.min.apply(null, rows.map(function (r) { return r.agentPrice; }));
    $('#cmpInsight').innerHTML =
      '<div class="panel" style="padding:14px 16px;margin-bottom:12px">' +
        '<div class="cmp-toolbar" style="margin-bottom:8px"><div class="left">📌 <b>같은 조건</b> · ' + esc(condSummary(cat)) + '</div>' +
        '<div class="right"><span class="badge">' + esc(cat.name) + '</span></div></div>' +
        '<div class="insight-row">' +
          '<div class="insight-card"><span>최저 참고가</span><b>' + won(best.price) + '</b><small>' + esc(best.name) + ' · ' + cat.unitWord + ' 기준</small></div>' +
          '<div class="insight-card"><span>6유형 평균</span><b>' + won(Math.round(out.avg / 100) * 100) + '</b><small>보험가격지수 기준 = 100</small></div>' +
          '<div class="insight-card"><span>최고 − 최저</span><b>' + won(worst.price - best.price) + '</b><small>약 ' + (worst.price / best.price).toFixed(1) + '배 차이</small></div>' +
          '<div class="insight-card"><span>채널 차이(최저가 기준)</span><b>' + won(minAgent - minDirect) + '</b><small>다이렉트 ' + fmt(minDirect) + ' · 설계사 ' + fmt(minAgent) + '</small></div>' +
        '</div>' +
        '<p class="micro">💡 ' + esc(cat.tagline) + ' — ' + esc(cat.note) + '</p>' +
      '</div>';

    /* 정렬·필터 */
    var filtered = rows.filter(function (r) {
      if (cmp.filter === 'direct') return r.channel === 'direct' || r.channel === 'both';
      if (cmp.filter === 'agent') return r.channel === 'agent' || r.channel === 'both';
      return true;
    });
    if (cmp.sort === 'value') filtered.sort(function (a, b) { return b.value - a.value; });
    else if (cmp.sort === 'coverage') filtered.sort(function (a, b) { return b.avgCov - a.avgCov; });
    else filtered.sort(function (a, b) { return a.price - b.price; });

    var html = '<div class="cmp-toolbar"><div class="left">같은 조건 <b>6</b>가지 유형 중 <b>' + filtered.length + '</b>개 표시 · <span class="micro">금액은 시뮬레이션 참고가</span></div>' +
      '<div class="right"><select id="cmpSort" aria-label="정렬">' +
        '<option value="price"' + (cmp.sort === 'price' ? ' selected' : '') + '>최저 참고가순</option>' +
        '<option value="value"' + (cmp.sort === 'value' ? ' selected' : '') + '>가성비 점수순</option>' +
        '<option value="coverage"' + (cmp.sort === 'coverage' ? ' selected' : '') + '>보장 범위순</option>' +
      '</select><select id="cmpFilter" aria-label="채널 필터">' +
        '<option value="all"' + (cmp.filter === 'all' ? ' selected' : '') + '>채널 전체</option>' +
        '<option value="direct"' + (cmp.filter === 'direct' ? ' selected' : '') + '>다이렉트 가능</option>' +
        '<option value="agent"' + (cmp.filter === 'agent' ? ' selected' : '') + '>설계사 채널 가능</option>' +
      '</select></div></div>';

    if (!filtered.length) {
      html += '<div class="empty">조건에 맞는 유형이 없습니다. 필터를 바꿔 보세요.</div>';
    } else {
      html += '<div class="cmp-cards">' + filtered.map(function (r) {
        var inTray = cmp.tray.some(function (t) { return t.cat === cmp.cat && t.arch === r.id; });
        var scRows = r.scores.map(function (v, i) {
          return '<div class="sc"><span>' + esc(r.dims[i]) + '</span><div class="bar"><i style="width:' + v + '%"></i></div><em>' + v + '</em></div>';
        }).join('');
        return '<article class="cmp-card tone-' + r.tone + (r.isBest ? ' is-best' : '') + '" data-arch="' + r.id + '">' +
          '<div class="cc-head"><span class="cc-name">' + esc(r.name) + '</span>' +
            '<span class="badge ' + idxBadgeClass(r.idx) + '" title="6가지 유형 평균 = 100. 낮을수록 참고가가 저렴합니다.">보험가격지수 ' + r.idx + '</span>' +
            (r.isBest ? '<span class="badge best">최저 참고가</span>' : '') +
            '<span class="cc-sub">' + esc(r.sub) + '</span></div>' +
          '<div class="cc-price"><b>' + cat.unitWord + ' ' + won(r.price) + '</b><span>시뮬레이션 참고가 · ' + (cat.id === 'travel' ? '연 2회 기준 연 ' : '연 ') + won(r.annual) + ' · 가성비 ' + r.value + '점</span></div>' +
          '<div class="cc-channel">채널 <b>' + esc(r.channelLabel) + '</b> · 다이렉트 추정 <b>' + fmt(r.directPrice) + '원</b> / 설계사 추정 <b>' + fmt(r.agentPrice) + '원</b>' +
            (r.gapAmt > 0 ? ' (차이 ' + fmt(r.gapAmt) + '원)' : '') + '</div>' +
          '<p class="cc-desc">' + esc(r.desc) + '</p>' +
          '<p class="cc-for">🎯 이런 분께: ' + esc(r.forWhom) + '</p>' +
          '<div class="cc-scores">' + scRows + '</div>' +
          '<div class="cc-caution"><b>면책·감액·자기부담</b><br>· ' + esc(cat.cautions.wait) + '<br>· ' + esc(cat.cautions.deductible) + '<br>· ' + esc(cat.cautions.reduce) + '<br>· ' + esc(r.caution) + '</div>' +
          '<div class="cc-actions">' +
            '<button type="button" class="btn btn-soft btn-sm" data-tray="' + r.id + '">' + (inTray ? '✓ 비교함에 담김' : '⚖️ 비교함 담기') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-tol="' + r.id + '">📋 보험장부에 추가</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-cand="' + r.id + '">🔖 후보 저장</button>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>';
    }
    $('#cmpResults').innerHTML = html;
    renderTray();
  }

  function renderTray() {
    var p = $('#trayPanel');
    if (!p) return;
    if (!cmp.tray.length) { p.hidden = true; p.innerHTML = ''; return; }
    p.hidden = false;
    var chips = cmp.tray.map(function (t, i) {
      return '<span class="tray-chip">' + esc(catName(t.cat)) + ' · ' + esc(t.name) + ' · ' + fmt(t.price) + '원 <button type="button" data-traydel="' + i + '" aria-label="비교함에서 빼기">✕</button></span>';
    }).join('');
    var rows = cmp.tray.map(function (t) {
      return '<tr><th>' + esc(t.name) + '</th><td>' + won(t.price) + '</td><td>' + t.idx + '</td><td>' + t.avgCov + '점</td><td>' + t.value + '점</td><td>' + esc(t.channelLabel) + '</td><td>' + (t.directPrice !== t.agentPrice ? '다이렉트 ' + fmt(t.directPrice) + ' / 설계사 ' + fmt(t.agentPrice) : fmt(t.price)) + '</td></tr>';
    }).join('');
    var mixed = cmp.tray.some(function (t) { return t.cat !== cmp.tray[0].cat; });
    p.innerHTML = '<h3 class="panel-title">⚖️ 비교함 <span class="count-pill">' + cmp.tray.length + '</span> <button type="button" class="btn btn-soft btn-sm" id="trayClear">비우기</button></h3>' +
      '<div class="tray-list">' + chips + '</div>' +
      (cmp.tray.length >= 2 ? '<div class="table-scroll"><table class="cmp-mini-table"><thead><tr><th>유형</th><th>참고가</th><th>가격지수</th><th>보장 평균</th><th>가성비</th><th>채널</th><th>채널별 추정</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="micro">2개 이상 담으면 나란히 비교표가 나타납니다.</p>') +
      (mixed ? '<p class="micro">⚠️ 서로 다른 카테고리가 섞여 있습니다. 비교함에는 같은 카테고리를 담는 것을 권장합니다.</p>' : '');
  }

  function cmpEvents() {
    var host = $('#cmpForm');
    if (host) {
      host.addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.classList.contains('cat-btn')) {
          if (cmp.cat === t.getAttribute('data-cat')) return;
          cmp.cat = t.getAttribute('data-cat'); saveCmp();
          $$('.cat-btn', host).forEach(function (b) { b.classList.toggle('is-on', b === t); });
          renderCmpOptions(); renderCompare(); return;
        }
        if (t.closest('#inGender')) {
          cmp.gender = t.getAttribute('data-v'); saveCmp();
          $$('#inGender button', host).forEach(function (b) { b.classList.toggle('is-on', b === t); });
          renderCompare(); return;
        }
        var riderWrap = t.closest('[data-riders]');
        if (riderWrap) {
          var k = t.getAttribute('data-v');
          cmp.riders[cmp.cat] = cmp.riders[cmp.cat] || {};
          cmp.riders[cmp.cat][k] = !cmp.riders[cmp.cat][k]; saveCmp();
          t.classList.toggle('is-on', !!cmp.riders[cmp.cat][k]);
          t.setAttribute('aria-pressed', cmp.riders[cmp.cat][k] ? 'true' : 'false');
          renderCompare(); return;
        }
        var seg = t.closest('.seg');
        if (!seg) return;
        if (seg.hasAttribute('data-opt')) {
          var key = seg.getAttribute('data-opt');
          cmp.opts[cmp.cat] = cmp.opts[cmp.cat] || {};
          cmp.opts[cmp.cat][key] = t.getAttribute('data-v'); saveCmp();
          $$('button', seg).forEach(function (b) { b.classList.toggle('is-on', b === t); });
          renderCompare(); return;
        }
        if (seg.hasAttribute('data-renewal')) {
          cmp.renewal[cmp.cat] = t.getAttribute('data-v'); saveCmp();
          renderCmpOptions(); renderCompare(); return;
        }
        if (seg.hasAttribute('data-term')) {
          cmp.term[cmp.cat] = t.getAttribute('data-v'); saveCmp();
          $$('button', seg).forEach(function (b) { b.classList.toggle('is-on', b === t); });
          renderCompare(); return;
        }
      });
      host.addEventListener('input', function (e) {
        if (e.target.id === 'inAge') {
          var v = parseInt(e.target.value, 10);
          if (!isNaN(v)) { cmp.age = clamp(v, 18, 85); saveCmp(); renderCompare(); }
        }
      });
      host.addEventListener('change', function (e) {
        if (e.target.id === 'inAge') {
          var v = club(e.target.value);
          cmp.age = clamp(v, 18, 85); e.target.value = cmp.age; saveCmp(); renderCompare();
        }
      });
    }
    function club(v) { var n = parseInt(v, 10); return isNaN(n) ? 35 : n; }

    var res = $('#cmpResults');
    res.addEventListener('change', function (e) {
      if (e.target.id === 'cmpSort') { cmp.sort = e.target.value; saveCmp(); renderCompare(); }
      if (e.target.id === 'cmpFilter') { cmp.filter = e.target.value; saveCmp(); renderCompare(); }
    });
    res.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var archId = t.getAttribute('data-tray') || t.getAttribute('data-tol') || t.getAttribute('data-cand');
      if (!archId) return;
      var out = computeAll(cmp.cat);
      var r = out.rows.filter(function (x) { return x.id === archId; })[0]; if (!r) return;

      if (t.hasAttribute('data-tray')) {
        var exists = cmp.tray.some(function (x) { return x.cat === cmp.cat && x.arch === archId; });
        if (exists) { cmp.tray = cmp.tray.filter(function (x) { return !(x.cat === cmp.cat && x.arch === archId); }); toast('비교함에서 뺐습니다'); }
        else if (cmp.tray.length >= 3) { toast('비교함은 최대 3개까지 담을 수 있습니다'); return; }
        else { cmp.tray.push({ cat: cmp.cat, arch: archId, name: r.name, price: r.price, idx: r.idx, avgCov: r.avgCov, value: r.value, channelLabel: r.channelLabel, directPrice: r.directPrice, agentPrice: r.agentPrice }); toast('비교함에 담았습니다 (' + cmp.tray.length + '/3)'); }
        saveCmp(); renderCompare(); return;
      }
      if (t.hasAttribute('data-tol')) {
        var ptype = { auto: 'other', silson: 'silson', cancer: 'cancer', driver: 'driver', fire: 'fire', travel: 'other', pet: 'other' }[cmp.cat] || 'other';
        ledger.items.push({ id: uid(), company: '후보·' + r.name, type: ptype, premium: r.price, renewDate: '', debitDay: '', memo: catName(cmp.cat) + ' 비교 후보 · 보험가격지수 ' + r.idx + ' · ' + catById(cmp.cat).unitWord + ' 기준 참고가' });
        saveLedger(); toast('내 보험장부에 추가했습니다 (📋 내 보험장부 탭에서 확인)'); return;
      }
      if (t.hasAttribute('data-cand')) {
        var cExists = cmp.cands.some(function (x) { return x.cat === cmp.cat && x.arch === archId; });
        if (cExists) { toast('이미 저장한 후보입니다'); return; }
        cmp.cands.push({ cat: cmp.cat, arch: archId, name: r.name, catName: catName(cmp.cat), price: r.price, idx: r.idx, at: todayISO() });
        saveCmp(); toast('후보로 저장했습니다 (📋 내 보험장부 → 비교 후보 저장함)'); return;
      }
    });

    $('#trayPanel').addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-traydel')) {
        var i = parseInt(t.getAttribute('data-traydel'), 10);
        cmp.tray.splice(i, 1); saveCmp(); renderCompare();
      } else if (t.id === 'trayClear') { cmp.tray = []; saveCmp(); renderCompare(); toast('비교함을 비웠습니다'); }
    });

    /* 온보딩 */
    var closeBtn = $('#onboardClose');
    if (closeBtn) closeBtn.addEventListener('click', function () {
      guide.hidden = true; save(K.guide, guide);
      $('#onboard').classList.add('is-hidden'); $('#guideMini').hidden = false;
    });
    var mini = $('#guideMini');
    if (mini) mini.addEventListener('click', function () {
      $('#onboard').classList.remove('is-hidden'); mini.hidden = true;
      $('#onboard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if (guide.hidden) { var ob = $('#onboard'); if (ob) ob.classList.add('is-hidden'); if (mini) mini.hidden = false; }

    $$('[data-scroll]').forEach(function (b) {
      b.addEventListener('click', function () {
        var el = document.getElementById(b.getAttribute('data-scroll'));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════
     2. 중복·누락 진단
     ═══════════════════════════════════════════════════════════ */
  function analyzeDiag(policies, income) {
    var total = policies.reduce(function (s, p) { return s + (Number(p.premium) || 0); }, 0);
    var renewPrem = policies.filter(function (p) { return p.renewal === '갱신형'; }).reduce(function (s, p) { return s + (Number(p.premium) || 0); }, 0);
    var renewShare = total > 0 ? renewPrem / total : 0;
    var sil = policies.filter(function (p) { return p.type === 'silson'; });
    var silCount = sil.length;
    var cancerLimit = policies.reduce(function (s, p) { return s + (Number(p.cancerLimit) || 0); }, 0);
    var similarLimit = policies.reduce(function (s, p) { return s + (Number(p.similarLimit) || 0); }, 0);
    var brainLimit = policies.reduce(function (s, p) { return s + (Number(p.brainLimit) || 0); }, 0);
    var heartLimit = policies.reduce(function (s, p) { return s + (Number(p.heartLimit) || 0); }, 0);

    var REC_CANCER = 4000, REC_BH = 1000;
    var subs = {};
    /* 1) 실손 */
    subs.silson = silCount === 1 ? 100 : (silCount === 0 ? 50 : (silCount === 2 ? 35 : 15));
    /* 2) 핵심 보장 */
    var cancerScore = cancerLimit >= REC_CANCER ? 100 : Math.round(cancerLimit / REC_CANCER * 100);
    var bhScore = Math.round((Math.min(brainLimit, REC_BH) / REC_BH) * 50 + (Math.min(heartLimit, REC_BH) / REC_BH) * 50);
    subs.core = Math.round((cancerScore + bhScore) / 2);
    /* 3) 갱신 안정성 */
    subs.renew = Math.round(100 - renewShare * 80);
    /* 4) 유사암 한도 */
    var simRatio = cancerLimit > 0 ? similarLimit / cancerLimit : null;
    if (simRatio === null) subs.limit = 50;
    else if (simRatio >= 0.2) subs.limit = 100;
    else if (simRatio >= 0.1) subs.limit = 85;
    else if (simRatio > 0) subs.limit = 55;
    else subs.limit = 40;
    /* 5) 보험료 부담 */
    var burden = income > 0 ? total / income : null;
    if (burden === null) subs.burden = 70;
    else if (burden <= 0.05) subs.burden = 100;
    else if (burden <= 0.08) subs.burden = 90;
    else if (burden <= 0.12) subs.burden = 60;
    else subs.burden = 30;

    var score = Math.round(subs.silson * 0.25 + subs.core * 0.30 + subs.renew * 0.20 + subs.limit * 0.10 + subs.burden * 0.15);
    score = clamp(score, 0, 100);

    var alerts = [];
    /* 실손 중복 */
    var dropCandidate = null;
    if (silCount >= 2) {
      var sortedSil = sil.slice().sort(function (a, b) {
        var ga = Number(a.gen) || 0, gb = Number(b.gen) || 0;
        if (gb !== ga) return gb - ga; /* 세대 큰 쪽(최근 가입)이 정리 검토 대상 */
        return (Number(b.premium) || 0) - (Number(a.premium) || 0);
      });
      dropCandidate = sortedSil[0];
      var silTotal = sil.reduce(function (s, p) { return s + (Number(p.premium) || 0); }, 0);
      alerts.push({ level: 'danger', icon: '🚨', title: '실손 중복 가입 경보 — 보험료만 2배, 보장은 나뉩니다',
        body: '실손의료보험 ' + silCount + '건(합계 월 ' + won(silTotal) + '). 실손은 같은 피보험자 기준 <b>1인 1건만 보장하는 비례보상</b>이 원칙이라, 두 건이면 실제 병원비가 자기부담금·한도 안에서 비율로 나뉘어 지급됩니다. 정리 검토 1순위: <b>' + esc(dropCandidate.name) + ' (월 ' + won(dropCandidate.premium) + ')</b>. 정리 시 월 약 ' + won(dropCandidate.premium) + ' 절감 가능(참고) — 단, 1세대는 보장이 넓어 유지 가치가 크므로 해지 전 반드시 보험사·설계사 확인.' });
    } else if (silCount === 0) {
      alerts.push({ level: 'warn', icon: '🩺', title: '실손의료보험 보장이 확인되지 않습니다', body: '실손은 입원·통원·처방 비용을 가장 넓게 보전하는 기본 담보입니다. 회사 단체보험·배우자 보험에 포함되어 있는지도 확인해 보세요.' });
    } else {
      alerts.push({ level: 'ok', icon: '✅', title: '실손의료보험 1건 — 적정', body: '실손 1건은 1인 1건 원칙에 맞습니다. 세대별 자기부담금·비급여 한도와 갱신 주기를 확인하세요.' });
    }
    /* 암 */
    if (cancerLimit === 0) alerts.push({ level: 'warn', icon: '🧬', title: '암 진단비 보장이 확인되지 않습니다', body: '진단비는 실제 치료비와 별개로 정액 지급되어 소득 손실을 메우는 역할을 합니다. 일반 권장 3,000만~6,000만 원(40대 기준).' });
    else if (cancerLimit < REC_CANCER) alerts.push({ level: 'warn', icon: '🧬', title: '암 진단비 ' + man(cancerLimit) + ' 원 — 권장 하한(4,000만 원)보다 적습니다', body: '가족력·생활습관에 따라 필요액은 다르지만, 40대 기준 4,000만~6,000만 원이 일반적인 참고선입니다. 현재 ' + man(cancerLimit) + ' 원은 목표의 ' + Math.round(cancerLimit / REC_CANCER * 100) + '% 수준입니다.' });
    else if (cancerLimit > 8000) alerts.push({ level: 'warn', icon: '🧬', title: '암 진단비 ' + man(cancerLimit) + ' 원 — 과다할 수 있습니다', body: '여러 건에 나누어 가입해 중복·중복 지급 조건이 겹치지 않는지 확인하세요. 필요 이상이면 보험료 조정을 검토할 수 있습니다.' });
    else alerts.push({ level: 'ok', icon: '🧬', title: '암 진단비 ' + man(cancerLimit) + ' 원 — 권장 범위(3,000만~6,000만)', body: '진단비 적정 범위 안에 있습니다.' });
    /* 뇌·심장 */
    if (brainLimit === 0 && heartLimit === 0) alerts.push({ level: 'warn', icon: '🫀', title: '뇌혈관·심장 진단비 보장이 없습니다', body: '3대 질병 중 암 외의 두 축입니다. 각 1,000만~2,000만 원 수준을 참고로 보강을 검토하세요.' });
    else if (brainLimit < REC_BH || heartLimit < REC_BH) alerts.push({ level: 'warn', icon: '🫀', title: '뇌혈관 ' + man(brainLimit) + ' · 심장 ' + man(heartLimit) + ' — 한쪽이 부족합니다', body: '각 1,000만~2,000만 원을 참고로 확인하세요.' });
    else alerts.push({ level: 'ok', icon: '🫀', title: '뇌혈관 ' + man(brainLimit) + ' · 심장 ' + man(heartLimit) + ' — 보강됨', body: '3대 질병의 세 축이 모두 있습니다.' });
    /* 갱신 비중 */
    var sharePct = Math.round(renewShare * 100);
    if (renewShare > 0.7) alerts.push({ level: 'danger', icon: '🔄', title: '갱신형 비중 ' + sharePct + '% — 60대 이후 보험료 급등 위험', body: '갱신형 보험료는 나이가 들수록 크게 오릅니다. 「총비용·갱신 계산기」에서 60대까지의 누적을 계산해 보고, 비갱신·납입 기간을 검토하세요.' });
    else if (renewShare > 0.5) alerts.push({ level: 'warn', icon: '🔄', title: '갱신형 비중 ' + sharePct + '% — 경계', body: '절반 이상이 갱신형입니다. 나이 들수록 보험료 부담이 커지므로 갱신 시점의 예상 보험료를 미리 확인하세요.' });
    else if (total > 0) alerts.push({ level: 'ok', icon: '🔄', title: '갱신형 비중 ' + sharePct + '% — 안정적', body: '갱신형 비중이 절반 이하입니다.' });
    /* 유사암 */
    if (cancerLimit > 0) {
      if (simRatio !== null && simRatio >= 0.2) alerts.push({ level: 'ok', icon: '🔬', title: '유사암 한도 ' + man(similarLimit) + ' 원 (일반암의 ' + Math.round(simRatio * 100) + '%)', body: '유사암(갑상선암·기타피부암·경계성종양 등)은 일반암의 10~20% 수준이 일반적입니다.' });
      else if (simRatio !== null && simRatio >= 0.1) alerts.push({ level: 'ok', icon: '🔬', title: '유사암 한도 ' + man(similarLimit) + ' 원 (일반암의 ' + Math.round(simRatio * 100) + '%) — 최소 기준 충족', body: '10~20% 수준을 권장합니다. 10%면 하한선입니다.' });
      else if (simRatio !== null && simRatio > 0) alerts.push({ level: 'warn', icon: '🔬', title: '유사암 한도가 일반암의 ' + Math.round(simRatio * 100) + '%로 낮습니다', body: '유사암은 발생 빈도가 높아 일반암의 10~20% 수준이 일반적입니다. ' + man(similarLimit) + ' 원은 다소 낮을 수 있습니다.' });
      else alerts.push({ level: 'warn', icon: '🔬', title: '유사암·소액암 한도가 확인되지 않습니다', body: '유사암(갑상선암·기타피부암·경계성종양 등) 한도가 0원이면 사실상 보장이 없습니다. 일반암의 10~20% 수준인지 확인하세요.' });
    }
    /* 부담 */
    if (burden !== null) {
      var bp = Math.round(burden * 1000) / 10;
      if (burden > 0.12) alerts.push({ level: 'warn', icon: '💰', title: '소득 대비 보험료 ' + bp + '% — 부담이 큽니다', body: '일반 권장 5~8%를 넘습니다. 중복·불필요 특약을 우선 점검하세요.' });
      else if (burden > 0.08) alerts.push({ level: 'warn', icon: '💰', title: '소득 대비 보험료 ' + bp + '% — 권장 범위 초과', body: '일반 권장 5~8%를 넘습니다.' });
      else if (burden < 0.05) alerts.push({ level: 'ok', icon: '💰', title: '소득 대비 보험료 ' + bp + '% — 여유 있음', body: '권장(5~8%)보다 낮습니다. 핵심 보장에 구멍이 없는지 먼저 점검하세요.' });
      else alerts.push({ level: 'ok', icon: '💰', title: '소득 대비 보험료 ' + bp + '% — 적정 범위', body: '권장(5~8%) 안에 있습니다.' });
    }

    /* 계약별 판정 */
    var verdicts = {};
    policies.forEach(function (p) {
      var v = 'keep', reason = '현재 보장 구조에서 유지 권장.';
      if (p.type === 'silson' && silCount >= 2) {
        if (dropCandidate && p.id === dropCandidate.id) { v = 'dup'; reason = '실손 중복 — 비례보상 원칙으로 보장이 나뉩니다. 최근 가입·세대가 높은 이 계약부터 정리를 검토하세요(월 ' + won(p.premium) + ' 절감 가능).'; }
        else { v = 'keep'; reason = '실손 중복 중 유지 우선 계약 — 세대 특성(보장·자기부담)을 확인하세요.'; }
      } else if (p.renewal === '갱신형' && renewShare > 0.5) {
        v = 'adjust'; reason = '갱신형 비중이 높습니다 — 갱신 시 보험료가 크게 오릅니다. 비갱신·납입 기간을 검토해 보세요.';
      } else if (p.cancerLimit > 0 && p.cancerLimit < REC_CANCER && (p.type === 'cancer')) {
        v = 'adjust'; reason = '암 진단비 ' + man(p.cancerLimit) + ' 원 — 권장 하한(4,000만 원)보다 낮습니다. 특약 보강을 검토해 보세요.';
      } else if (p.cancerLimit > 8000) {
        v = 'adjust'; reason = '암 진단비 ' + man(p.cancerLimit) + ' 원 — 과다 여부를 점검하세요.';
      }
      verdicts[p.id] = { v: v, reason: reason };
    });

    return { total: total, renewShare: renewShare, renewPrem: renewPrem, silCount: silCount, dropCandidate: dropCandidate, cancerLimit: cancerLimit, similarLimit: similarLimit, brainLimit: brainLimit, heartLimit: heartLimit, subs: subs, score: score, alerts: alerts, verdicts: verdicts, burden: burden };
  }

  function renderDiagSamples() {
    var host = $('#diagSamples'); if (!host) return;
    host.innerHTML = D.SAMPLE_PROFILES.map(function (p) {
      var tot = p.policies.reduce(function (s, x) { return s + x.premium; }, 0);
      return '<button type="button" class="sample-btn' + (diag.sampleId === p.id ? ' is-on' : '') + '" data-sample="' + p.id + '">' + esc(p.name) + '<small>' + p.policies.length + '건 · 월 ' + fmt(tot) + '원</small></button>';
    }).join('');
  }

  function gaugeSvg(score) {
    var r = 82, c = 2 * Math.PI * r;
    var off = c * (1 - score / 100);
    var colA = score >= 80 ? '#10b981' : (score >= 60 ? '#3b82f6' : '#f43f5e');
    var colB = score >= 80 ? '#0ea5e9' : (score >= 60 ? '#7c3aed' : '#fb7185');
    var gid = 'gz' + (score >= 80 ? 'a' : (score >= 60 ? 'b' : 'c'));
    return '<svg class="gauge-svg" viewBox="0 0 200 200" role="img" aria-label="보험 건강 점수 ' + score + '점">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + colA + '"/><stop offset="1" stop-color="' + colB + '"/></linearGradient></defs>' +
      '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="#e8eefb" stroke-width="18"/>' +
      '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="url(#' + gid + ')" stroke-width="18" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 100 100)"/>' +
      '<text x="100" y="97" text-anchor="middle" font-size="46" font-weight="900" fill="#0f2a5c">' + score + '</text>' +
      '<text x="100" y="120" text-anchor="middle" font-size="12.5" font-weight="800" fill="#5a6785">보험 건강 점수</text>' +
      '</svg>';
  }

  function renderDiag() {
    renderDiagSamples();
    var inc = $('#diagIncome'); if (inc && document.activeElement !== inc) inc.value = diag.income;
    var res = analyzeDiag(diag.policies, Number(diag.income) || 0);
    var prof = D.SAMPLE_PROFILES.filter(function (p) { return p.id === diag.sampleId; })[0];
    var note = $('#diagProfileNote');
    if (note) note.innerHTML = (prof ? '샘플: <b>' + esc(prof.name) + '</b> — ' + esc(prof.desc) : '내가 직접 입력한 계약입니다.') + ' · 계약 ' + diag.policies.length + '건 · 월 ' + won(res.total);

    var label = res.score >= 80 ? '아주 좋은 상태' : (res.score >= 60 ? '점검할 부분이 있어요' : '개선이 필요한 상태');
    $('#diagScore').innerHTML = '<div class="gauge-card"><h3>종합 점수</h3>' + gaugeSvg(res.score) +
      '<div class="gauge-label">' + label + '</div>' +
      '<div class="sub-scores">' +
        subRow('실손 적정', res.subs.silson) + subRow('핵심 보장', res.subs.core) + subRow('갱신 안정', res.subs.renew) + subRow('유사암 한도', res.subs.limit) + subRow('보험료 부담', res.subs.burden) +
      '</div>' +
      '<p class="micro" style="margin-top:8px;text-align:left">점수는 입력하신 계약 정보만으로 계산한 참고값입니다.</p></div>';

    $('#diagAlerts').innerHTML = '<div class="panel"><h3 class="panel-title">🧩 자동 점검 결과 <span class="count-pill">' + res.alerts.length + '</span></h3>' +
      res.alerts.map(function (a) {
        return '<div class="alert ' + a.level + '"><div class="aic">' + a.icon + '</div><div><h4>' + a.title + '</h4><p>' + a.body + '</p></div></div>';
      }).join('') + '</div>';

    $('#diagPolicyCount').textContent = diag.policies.length;
    if (!diag.policies.length) {
      $('#diagPolicies').innerHTML = '<div class="empty">계약이 없습니다. 위에서 샘플을 고르거나 「계약 추가」로 입력해 주세요.</div>';
    } else {
      $('#diagPolicies').innerHTML = diag.policies.map(function (p) {
        var vd = res.verdicts[p.id] || { v: 'keep', reason: '' };
        var vt = vd.v === 'dup' ? '중복 점검 필요' : (vd.v === 'adjust' ? '특약 조정 검토' : '유지 권장');
        var extra = [];
        if (p.type === 'silson' && p.gen) extra.push(p.gen + '세대');
        if (p.cancerLimit) extra.push('암 ' + man(p.cancerLimit));
        if (p.similarLimit) extra.push('유사암 ' + man(p.similarLimit));
        if (p.brainLimit) extra.push('뇌 ' + man(p.brainLimit));
        if (p.heartLimit) extra.push('심 ' + man(p.heartLimit));
        return '<div class="pol-card"><div class="pol-head"><div><span class="pol-name">' + esc(p.name) + '</span> <span class="pol-meta">' + esc(D.POLICY_TYPE_LABEL[p.type] || p.type) + ' · 월 ' + won(p.premium) + ' · ' + esc(p.renewal || '') + (p.since ? ' · ' + esc(p.since) + '년' : '') + '</span></div>' +
          '<span class="verdict ' + vd.v + '">' + vt + '</span></div>' +
          (extra.length ? '<div class="pol-meta">' + esc(extra.join(' · ')) + '</div>' : '') +
          (p.memo ? '<div class="pol-meta">메모: ' + esc(p.memo) + '</div>' : '') +
          '<div class="pol-reason">' + vd.reason + '</div>' +
          '<div class="pol-actions"><button type="button" class="btn btn-soft btn-sm" data-pedit="' + p.id + '">✏️ 수정</button><button type="button" class="btn btn-soft btn-sm btn-danger-soft" data-pdel="' + p.id + '">🗑 삭제</button></div></div>';
      }).join('');
    }
  }
  function subRow(l, v) {
    return '<div class="sub-row"><span>' + l + '</span><div class="bar"><i style="width:' + v + '%"></i></div><em>' + v + '</em></div>';
  }

  function diagFormFill(p) {
    $('#pfName').value = p ? p.name : '';
    $('#pfType').value = p ? p.type : 'silson';
    $('#pfPremium').value = p ? p.premium : '';
    $('#pfRenewal').value = p ? (p.renewal || '갱신형') : '갱신형';
    $('#pfSince').value = p ? (p.since || '') : '';
    $('#pfGen').value = p ? (p.gen || 3) : 3;
    $('#pfCancer').value = p ? (p.cancerLimit || '') : '';
    $('#pfSimilar').value = p ? (p.similarLimit || '') : '';
    $('#pfBrain').value = p ? (p.brainLimit || '') : '';
    $('#pfHeart').value = p ? (p.heartLimit || '') : '';
    $('#pfMemo').value = p ? (p.memo || '') : '';
    $('#pfSubmit').textContent = p ? '💾 수정 저장' : '＋ 계약 추가';
    $('#pfCancel').hidden = !p;
    toggleGenField();
  }
  function toggleGenField() {
    var f = $('#pfGenField'); if (!f) return;
    f.style.display = $('#pfType').value === 'silson' ? '' : 'none';
  }

  function diagEvents() {
    var sel = $('#pfType');
    if (sel && !sel.options.length) {
      sel.innerHTML = D.POLICY_TYPES.map(function (t) { return '<option value="' + t.v + '">' + t.l + '</option>'; }).join('');
    }
    if (sel) sel.addEventListener('change', toggleGenField);

    $('#diagSamples').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sample]'); if (!b) return;
      var p = D.SAMPLE_PROFILES.filter(function (x) { return x.id === b.getAttribute('data-sample'); })[0]; if (!p) return;
      diag.sampleId = p.id; diag.policies = clone(p.policies); diag.income = p.income; diag.editingId = null;
      saveDiag(); diagFormFill(null); renderDiag(); toast(p.name + ' 프로필을 불러왔습니다');
    });
    $('#diagIncome').addEventListener('input', function (e) {
      diag.income = Math.max(0, parseInt(e.target.value, 10) || 0); saveDiag(); renderDiag();
      /* renderDiag가 input 값을 덮지 않도록 초점 유지 확인 */
    });
    $('#diagForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#pfName').value.trim();
      var premium = parseInt($('#pfPremium').value, 10);
      if (!name) { toast('보험 별칭을 입력해 주세요'); $('#pfName').focus(); return; }
      if (isNaN(premium) || premium < 0) { toast('월 보험료를 입력해 주세요'); $('#pfPremium').focus(); return; }
      var obj = {
        id: diag.editingId || uid(), name: name, type: $('#pfType').value, premium: premium,
        renewal: $('#pfRenewal').value, since: parseInt($('#pfSince').value, 10) || '',
        gen: $('#pfType').value === 'silson' ? (parseInt($('#pfGen').value, 10) || 3) : 0,
        cancerLimit: Math.max(0, parseInt($('#pfCancer').value, 10) || 0),
        similarLimit: Math.max(0, parseInt($('#pfSimilar').value, 10) || 0),
        brainLimit: Math.max(0, parseInt($('#pfBrain').value, 10) || 0),
        heartLimit: Math.max(0, parseInt($('#pfHeart').value, 10) || 0),
        memo: $('#pfMemo').value.trim()
      };
      if (diag.editingId) {
        diag.policies = diag.policies.map(function (p) { return p.id === diag.editingId ? obj : p; });
        toast('계약을 수정했습니다');
      } else {
        diag.policies.push(obj); toast('계약을 추가했습니다');
      }
      diag.editingId = null; saveDiag(); diagFormFill(null); renderDiag();
    });
    $('#pfCancel').addEventListener('click', function () { diag.editingId = null; diagFormFill(null); });
    $('#diagClear').addEventListener('click', function () {
      diag.policies = []; diag.sampleId = 'custom'; diag.editingId = null; saveDiag(); diagFormFill(null); renderDiag(); toast('계약을 모두 비웠습니다');
    });
    $('#diagPolicies').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-pedit')) {
        var p = diag.policies.filter(function (x) { return x.id === b.getAttribute('data-pedit'); })[0]; if (!p) return;
        diag.editingId = p.id; diagFormFill(p);
        var det = $('#diagAddPanel'); if (det) det.open = true;
        det.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (b.hasAttribute('data-pdel')) {
        var id = b.getAttribute('data-pdel');
        diag.policies = diag.policies.filter(function (x) { return x.id !== id; });
        if (diag.editingId === id) { diag.editingId = null; diagFormFill(null); }
        saveDiag(); renderDiag(); toast('계약을 삭제했습니다');
      }
    });
  }

  /* ═══════════════════════════════════════════════════════════
     3. 총비용·갱신 계산기
     ═══════════════════════════════════════════════════════════ */
  function tcoSeries(renew, level, rate, years) {
    var a = 0, b = 0, arrA = [], arrB = [];
    for (var y = 1; y <= years; y++) {
      a += renew * 12 * Math.pow(1 + rate / 100, y - 1);
      b += level * 12;
      arrA.push(a); arrB.push(b);
    }
    return { a: arrA, b: arrB, totalA: a, totalB: b };
  }
  function niceMax(v) {
    if (v <= 0) return 1;
    var raw = v * 1.08;
    var p = Math.pow(10, Math.floor(Math.log10(raw)));
    var s = [1, 2, 2.5, 5, 10];
    for (var i = 0; i < s.length; i++) if (raw <= p * s[i]) return p * s[i];
    return p * 10;
  }

  function tcoChartSVG(renew, level, rate, horizon) {
    var s = tcoSeries(renew, level, rate, horizon);
    var W = 720, H = 320, L = 64, R = 18, T = 16, B = 34;
    var maxV = Math.max(s.totalA, s.totalB, 1);
    var top = niceMax(maxV);
    function X(y) { return L + (W - L - R) * (horizon <= 1 ? 0 : (y - 1) / (horizon - 1)); }
    function Y(v) { return T + (H - T - B) * (1 - v / top); }
    var base = H - B;
    var grid = '';
    for (var i = 0; i <= 4; i++) {
      var v = top * i / 4;
      var yy = Y(v);
      grid += '<line x1="' + L + '" y1="' + yy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + yy.toFixed(1) + '" stroke="#dbe5f8" stroke-width="1" stroke-dasharray="' + (i === 0 ? '0' : '4 4') + '"/>';
      grid += '<text x="' + (L - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" fill="#7b88a3">' + shortWon(v) + '</text>';
    }
    var ptsA = s.a.map(function (v, idx) { return X(idx + 1).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
    var ptsB = s.b.map(function (v, idx) { return X(idx + 1).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
    var areaA = 'M' + X(1).toFixed(1) + ',' + base + ' L' + ptsA.split(' ').join(' L') + ' L' + X(horizon).toFixed(1) + ',' + base + ' Z';
    var areaB = 'M' + X(1).toFixed(1) + ',' + base + ' L' + ptsB.split(' ').join(' L') + ' L' + X(horizon).toFixed(1) + ',' + base + ' Z';
    var ticks = '';
    var step = horizon <= 10 ? 1 : (horizon <= 20 ? 2 : 5);
    for (var y = 1; y <= horizon; y += step) {
      ticks += '<text x="' + X(y).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#7b88a3">' + y + '년</text>';
    }
    var endA = '<circle cx="' + X(horizon).toFixed(1) + '" cy="' + Y(s.totalA).toFixed(1) + '" r="5" fill="#f43f5e" stroke="#fff" stroke-width="2"/>' +
      '<text x="' + (X(horizon) - 9).toFixed(1) + '" y="' + (Y(s.totalA) - 9).toFixed(1) + '" text-anchor="end" font-size="12" font-weight="900" fill="#be123c" stroke="#ffffff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">갱신형 ' + shortWon(s.totalA) + '</text>';
    var endB = '<circle cx="' + X(horizon).toFixed(1) + '" cy="' + Y(s.totalB).toFixed(1) + '" r="5" fill="#2563eb" stroke="#fff" stroke-width="2"/>' +
      '<text x="' + (X(horizon) - 9).toFixed(1) + '" y="' + (Y(s.totalB) + 19).toFixed(1) + '" text-anchor="end" font-size="12" font-weight="900" fill="#1d4ed8" stroke="#ffffff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">비갱신형 ' + shortWon(s.totalB) + '</text>';
    return '<div class="tco-legend"><span><i style="background:#f43f5e"></i>갱신형 누적</span><span><i style="background:#2563eb"></i>비갱신형 누적</span></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + horizon + '년 누적 보험료: 갱신형 ' + shortWon(s.totalA) + ', 비갱신형 ' + shortWon(s.totalB) + '">' +
      '<defs><linearGradient id="tcoGA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f43f5e" stop-opacity=".26"/><stop offset="1" stop-color="#f43f5e" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="tcoGB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2563eb" stop-opacity=".22"/><stop offset="1" stop-color="#2563eb" stop-opacity="0"/></linearGradient></defs>' +
      grid + '<path d="' + areaB + '" fill="url(#tcoGB)"/><path d="' + areaA + '" fill="url(#tcoGA)"/>' +
      '<polyline points="' + ptsB + '" fill="none" stroke="#2563eb" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<polyline points="' + ptsA + '" fill="none" stroke="#f43f5e" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>' +
      endB + endA + ticks + '</svg>';
  }

  function crossoverYear(renew, level, rate, maxY) {
    var a = 0, b = 0;
    for (var y = 1; y <= maxY; y++) {
      a += renew * 12 * Math.pow(1 + rate / 100, y - 1); b += level * 12;
      if (a > b) return y;
    }
    return null;
  }

  function renderTco() {
    var renew = Math.max(0, Number(tco.renew) || 0), level = Math.max(0, Number(tco.level) || 0);
    var rate = clamp(Number(tco.rate) || 7, 3, 12), hz = [10, 20, 30].indexOf(Number(tco.horizon)) >= 0 ? Number(tco.horizon) : 20;
    var rl = $('#tcoRateLabel'); if (rl) rl.textContent = '연 ' + rate + '%';
    $$('#tcoHorizon button').forEach(function (b) { b.classList.toggle('is-on', Number(b.getAttribute('data-h')) === hz); });
    $('#tcoChart').innerHTML = tcoChartSVG(renew, level, rate, hz);
    var t10 = tcoSeries(renew, level, rate, 10), t20 = tcoSeries(renew, level, rate, 20), t30 = tcoSeries(renew, level, rate, 30);
    var kdata = [['10년', t10], ['20년', t20], ['30년', t30]];
    $('#tcoKpis').innerHTML = kdata.map(function (kd) {
      var d = kd[1].totalA - kd[1].totalB;
      return '<div class="kpi"><span>' + kd[0] + ' 누적</span><b>갱신 ' + shortWon(kd[1].totalA) + '</b><small class="' + (d > 0 ? 'diff-up' : 'diff-down') + '">비갱신 ' + shortWon(kd[1].totalB) + ' · ' + (d > 0 ? '+' : '−') + shortWon(Math.abs(d)) + '</small></div>';
    }).join('');
    var cy = crossoverYear(renew, level, rate, 60);
    var note = '갱신형 시작 월 ' + won(renew) + ' × 연 ' + rate + '% 인상 가정 · 비갱신형 월 ' + won(level) + ' 고정. ';
    if (cy === null) note += '60년 안에는 갱신형이 비갱신형을 넘지 않습니다(상승률이 낮거나 시작 보험료가 큰 경우).';
    else if (cy <= hz) note += '약 ' + cy + '년 차부터 갱신형 누적이 비갱신형을 넘어섭니다.';
    else note += '선택한 ' + hz + '년 안에는 비갱신형 누적이 더 큽니다 — 넘어서는 시점은 약 ' + cy + '년 차입니다.';
    $('#tcoNote').textContent = note;

    /* 비율 게이지 */
    var inc = Math.max(0, Number(tco.income) || 0), prem = Math.max(0, Number(tco.premium) || 0);
    var ratio = inc > 0 ? prem / inc * 100 : 0;
    var pos = clamp(ratio / 20 * 100, 0, 100);
    var vcls = ratio < 5 ? 'v-low' : (ratio <= 8 ? 'v-ok' : (ratio <= 15 ? 'v-care' : 'v-high'));
    var vtxt = ratio < 5 ? '권장(5~8%)보다 낮습니다 — 핵심 보장(암·실손)에 구멍이 없는지 먼저 점검하세요.'
      : (ratio <= 8 ? '권장 범위(5~8%) 안입니다 — 지금 비중은 적정합니다.'
        : (ratio <= 15 ? '권장 범위를 넘었습니다 — 갱신형 비중과 중복 보장을 점검해 보세요.'
          : '보험료 부담이 큽니다 — 중복·불필요 특약을 우선 점검하세요.'));
    $('#ratioGauge').innerHTML = '<div class="rg-wrap"><div class="rg-value">' + ratio.toFixed(1) + '% <small>월 ' + shortWon(prem) + ' / 월 소득 ' + shortWon(inc) + '</small></div>' +
      '<div class="rg-track" style="position:relative"><span style="left:25%"></span><span style="left:40%"></span><span style="left:75%"></span><div class="rg-marker" style="left:' + pos.toFixed(1) + '%"></div></div>' +
      '<div class="rg-legend"><span>0%</span><span>5%</span><span>8%</span><span>15%</span><span>20%+</span></div></div>';
    $('#ratioVerdict').innerHTML = '<span class="verdict-pill ' + vcls + '">' + (ratio < 5 ? '부족' : (ratio <= 8 ? '적정' : (ratio <= 15 ? '주의' : '과다'))) + '</span><p class="micro" style="margin-top:6px">' + vtxt + '</p>';

    /* 목표 보장액 */
    var ni = Math.max(0, Number(tco.needIncome) || 0), nm = Math.max(0, Number(tco.needMonths) || 0), nc = Math.max(0, Number(tco.needCost) || 0), nh = Math.max(0, Number(tco.needHave) || 0);
    var lossMan = (ni / 10000) * nm;
    var target = nc + lossMan;
    var gapV = target - nh;
    var totalTxt = gapV > 0 ? '부족분 ' + man(gapV) + ' 원' : '부족분 없음 · 여유 ' + man(-gapV) + ' 원';
    $('#needOut').innerHTML = '<div class="need-row"><span>예상 치료비(자기부담)</span><b>' + man(nc) + ' 원</b></div>' +
      '<div class="need-row"><span>휴업 소득 손실 (월 ' + shortWon(ni) + ' × ' + nm + '개월)</span><b>' + man(lossMan) + ' 원</b></div>' +
      '<div class="need-row"><span>목표 보장액</span><b>' + man(target) + ' 원</b></div>' +
      '<div class="need-row"><span>현재 보유 보장</span><b>' + man(nh) + ' 원</b></div>' +
      '<div class="need-total" style="' + (gapV > 0 ? 'color:#be123c' : '') + '">' + totalTxt + '</div>' +
      (gapV > 0 ? '<p class="micro">부족분을 메우려면 진단비·후유장해·소득보상형 담보를 점검해 보세요. (참고 계산이며 실제 필요액은 부채·가족 구성에 따라 달라집니다.)</p>' : '<p class="micro">현재 보유 보장이 목표액을 충족합니다.</p>');
  }

  function tcoEvents() {
    function bindNum(id, key, fn) {
      var el = $(id); if (!el) return;
      el.addEventListener('input', function () { tco[key] = fn(el.value); saveTco(); renderTco(); });
    }
    bindNum('#tcoRenew', 'renew', function (v) { return Math.max(0, parseInt(v, 10) || 0); });
    bindNum('#tcoLevel', 'level', function (v) { return Math.max(0, parseInt(v, 10) || 0); });
    bindNum('#ratioIncome', 'income', function (v) { return Math.max(0, parseInt(v, 10) || 0); });
    bindNum('#ratioPremium', 'premium', function (v) { return Math.max(0, parseInt(v, 10) || 0); });
    bindNum('#needIncome', 'needIncome', function (v) { return Math.max(0, parseInt(v, 10) || 0); });
    bindNum('#needMonths', 'needMonths', function (v) { return clamp(parseInt(v, 10) || 0, 0, 60); });
    bindNum('#needCost', 'needCost', function (v) { return Math.max(0, parseInt(v, 10) || 0); });
    bindNum('#needHave', 'needHave', function (v) { return Math.max(0, parseInt(v, 10) || 0); });
    var r = $('#tcoRate');
    if (r) r.addEventListener('input', function () { tco.rate = clamp(parseInt(r.value, 10) || 7, 3, 12); saveTco(); renderTco(); });
    var hz = $('#tcoHorizon');
    if (hz) hz.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-h]'); if (!b) return;
      tco.horizon = Number(b.getAttribute('data-h')); saveTco(); renderTco();
    });
  }
  function syncTcoInputs() {
    var map = { '#tcoRenew': 'renew', '#tcoLevel': 'level', '#tcoRate': 'rate', '#ratioIncome': 'income', '#ratioPremium': 'premium', '#needIncome': 'needIncome', '#needMonths': 'needMonths', '#needCost': 'needCost', '#needHave': 'needHave' };
    Object.keys(map).forEach(function (sel) { var el = $(sel); if (el && document.activeElement !== el) el.value = tco[map[sel]]; });
  }

  /* ═══════════════════════════════════════════════════════════
     4. 내비게이터 브리프
     ═══════════════════════════════════════════════════════════ */
  var CONCERN_QUESTIONS = {
    silson: '실손보험 2건 이상인지, 유지할 1건은 어느 세대가 유리한지 확인하고 싶습니다.',
    cancer: '암·뇌·심장 진단비가 적정한지(권장 3,000만~6,000만) 확인하고 싶습니다.',
    premium: '월 보험료를 줄일 수 있는 중복·불필요 특약이 있는지 확인하고 싶습니다.',
    renew: '갱신형 비중과 60대 이후 예상 보험료를 확인하고 싶습니다.',
    pension: '노후 연금·저축 보장을 얼마나 준비해야 하는지 궁금합니다.',
    child: '자녀 보험과 부모 보험이 중복되는 부분이 있는지 확인하고 싶습니다.',
    fire: '상가·화재보험에 배상책임과 보험가액이 제대로 들어갔는지 확인하고 싶습니다.',
    driver: '운전자보험에서 꼭 필요한 특약만 남기고 싶습니다.',
    pet: '반려동물 보험의 자기부담금·연간 한도가 적정한지 확인하고 싶습니다.',
    claim: '지난 3년간 미청구 보험금과 숨은보험금이 있는지 확인하고 싶습니다.'
  };
  var CONTACT_LABEL = {}; D.CONTACT_METHODS.forEach(function (c) { CONTACT_LABEL[c.v] = c.l; });

  function briefData() {
    var name = (nav.name || '').trim() || '고객';
    var cl = (nav.concerns || []).map(function (id) { var c = D.CONCERNS.filter(function (x) { return x.id === id; })[0]; return c ? c.l : null; }).filter(Boolean);
    var qs = (nav.concerns || []).map(function (id) { return CONCERN_QUESTIONS[id]; }).filter(Boolean);
    if (nav.question && nav.question.trim()) qs.push(nav.question.trim());
    if (!qs.length) qs.push('현재 가입 보험 전체를 점검하고 싶습니다.');
    return {
      name: name, age: nav.age, gender: nav.gender === 'F' ? '여' : '남', concerns: cl, questions: qs,
      budget: Number(nav.budget) || 0, contact: CONTACT_LABEL[nav.contact] || nav.contact, time: (nav.time || '').trim(), memo: (nav.memo || '').trim(),
      date: todayISO()
    };
  }
  function briefAsPlain(b) {
    var L = [];
    L.push('🧭 보험 상담 브리프 (' + b.date + ' · 보험 내비게이터)');
    L.push('');
    L.push('· 호칭: ' + b.name + ' / ' + b.age + '세 · ' + b.gender);
    L.push('· 월 보험료 예산 상한: ' + (b.budget ? won(b.budget) : '미정'));
    L.push('· 희망 연락 방식: ' + b.contact + (b.time ? ' (' + b.time + ')' : ''));
    L.push('');
    L.push('[우선순위 — 걱정되는 것]');
    L.push(b.concerns.length ? b.concerns.map(function (c, i) { return (i + 1) + '. ' + c; }).join('\n') : '1. 현재 가입 보험 전체 점검');
    if (b.memo) { L.push(''); L.push('[상황 메모]'); L.push(b.memo); }
    L.push('');
    L.push('[꼭 확인할 질문]');
    L.push(b.questions.map(function (q, i) { return (i + 1) + '. ' + q; }).join('\n'));
    L.push('');
    L.push('[설계사에게 부탁드립니다]');
    L.push('1. 추가 특약은 필요 이유를 한 줄씩 설명해 주세요.');
    L.push('2. 같은 보장을 다이렉트로 가입하면 얼마인지 비교해 주세요.');
    L.push('3. 갱신 시 예상 보험료와 해지 환급금을 서면으로 주세요.');
    L.push('4. 연락은 위 연락 방식으로만 부탁드립니다.');
    L.push('');
    L.push('※ 이 브리프는 「보험 내비게이터」에서 작성했으며 금액은 참고 시뮬레이션입니다. 특정 상품의 추천·계약 제안이 아닙니다.');
    return L.join('\n');
  }
  function briefAsHTML(b) {
    return '<div class="bc-top"><h3>🧭 보험 상담 브리프</h3><span>' + esc(b.date) + ' · 보험 내비게이터 v1.0</span></div>' +
      '<div class="bc-grid">' +
        '<div><b>호칭</b>' + esc(b.name) + '</div><div><b>나이·성별</b>' + b.age + '세 · ' + b.gender + '</div>' +
        '<div><b>월 예산 상한</b>' + (b.budget ? won(b.budget) : '미정') + '</div><div><b>연락 방식</b>' + esc(b.contact) + '</div>' +
        (b.time ? '<div><b>연락 시간대</b>' + esc(b.time) + '</div>' : '') +
      '</div>' +
      '<div class="bc-sec"><h4>우선순위 — 걱정되는 것</h4>' + (b.concerns.length ? '<ul>' + b.concerns.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '<p class="micro">현재 가입 보험 전체 점검</p>') + '</div>' +
      (b.memo ? '<div class="bc-sec"><h4>상황 메모</h4><p style="font-size:12.8px;color:#33415e">' + esc(b.memo) + '</p></div>' : '') +
      '<div class="bc-sec"><h4>꼭 확인할 질문</h4><ol>' + b.questions.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="bc-sec"><h4>설계사에게 부탁드립니다</h4><ol><li>추가 특약은 필요 이유를 한 줄씩 설명해 주세요.</li><li>같은 보장을 다이렉트로 비교했을 때의 차이를 알려 주세요.</li><li>갱신 시 예상 보험료와 해지 환급금을 서면으로 주세요.</li><li>연락은 위 연락 방식으로만 부탁드립니다.</li></ol></div>' +
      '<div class="bc-foot">이 브리프는 「보험 내비게이터」에서 작성했으며, 금액은 참고 시뮬레이션입니다. 특정 보험 상품의 추천·계약 제안이 아닙니다.</div>';
  }

  function renderNavForm() {
    /* 칩 */
    var host = $('#nvConcerns');
    if (host) host.innerHTML = D.CONCERNS.map(function (c) {
      var on = (nav.concerns || []).indexOf(c.id) >= 0;
      return '<button type="button" class="chip' + (on ? ' is-on' : '') + '" data-concern="' + c.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(c.l) + '</button>';
    }).join('');
    var cs = $('#nvContact');
    if (cs && !cs.options.length) cs.innerHTML = D.CONTACT_METHODS.map(function (c) { return '<option value="' + c.v + '">' + esc(c.l) + '</option>'; }).join('');
    if (cs) cs.value = nav.contact || 'written';
    /* 입력값 동기화 */
    var map = { '#nvName': 'name', '#nvAge': 'age', '#nvBudget': 'budget', '#nvTime': 'time', '#nvMemo': 'memo', '#nvQuestion': 'question' };
    Object.keys(map).forEach(function (s) { var el = $(s); if (el && document.activeElement !== el) el.value = nav[map[s]]; });
    $$('#nvGender button').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-v') === nav.gender); });
    var tf = $('#nvTimeField'); if (tf) tf.style.display = nav.contact === 'calltime' ? '' : '';
  }
  function renderBrief() {
    var host = $('#briefCard'); if (!host) return;
    var b = briefData();
    nav.briefAt = nowStamp(); saveNav();
    host.innerHTML = briefAsHTML(b);
  }

  function renderFeeChecklist() {
    var host = $('#feeChecklist'); if (!host) return;
    host.innerHTML = D.FEE_CHECKLIST.map(function (t, i) {
      var on = !!feeChecks[i];
      return '<li class="' + (on ? 'is-done' : '') + '"><input type="checkbox" id="fee' + i + '" data-fee="' + i + '"' + (on ? ' checked' : '') + '><label for="fee' + i + '">' + esc(t) + '</label></li>';
    }).join('');
  }

  function navEvents() {
    var form = $('#navForm');
    form.addEventListener('click', function (e) {
      var c = e.target.closest('button[data-concern]');
      if (c) {
        var id = c.getAttribute('data-concern');
        var i = nav.concerns.indexOf(id);
        if (i >= 0) nav.concerns.splice(i, 1); else nav.concerns.push(id);
        saveNav(); c.classList.toggle('is-on', nav.concerns.indexOf(id) >= 0); c.setAttribute('aria-pressed', nav.concerns.indexOf(id) >= 0 ? 'true' : 'false');
        return;
      }
      var g = e.target.closest('#nvGender button');
      if (g) { nav.gender = g.getAttribute('data-v'); saveNav(); $$('#nvGender button').forEach(function (b) { b.classList.toggle('is-on', b === g); }); }
    });
    ['nvName', 'nvAge', 'nvBudget', 'nvTime', 'nvMemo', 'nvQuestion'].forEach(function (id) {
      var el = $('#' + id); if (!el) return;
      el.addEventListener('input', function () {
        if (id === 'nvAge') nav.age = clamp(parseInt(el.value, 10) || 40, 18, 85);
        else if (id === 'nvBudget') nav.budget = Math.max(0, parseInt(el.value, 10) || 0);
        else nav[{ nvName: 'name', nvTime: 'time', nvMemo: 'memo', nvQuestion: 'question' }[id]] = el.value;
        saveNav();
      });
    });
    $('#nvContact').addEventListener('change', function (e) { nav.contact = e.target.value; saveNav(); });
    $('#nvGenerate').addEventListener('click', function () { renderBrief(); toast('브리프를 만들었습니다'); var bc = $('#briefCard'); if (bc && window.innerWidth < 980) bc.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#nvCopy').addEventListener('click', function () { copyText(briefAsPlain(briefData()), '브리프를 복사했습니다 ✓'); });
    $('#nvPrint').addEventListener('click', function () {
      var b = briefData();
      var rows = [['호칭', b.name], ['나이·성별', b.age + '세 · ' + b.gender], ['월 예산 상한', b.budget ? won(b.budget) : '미정'], ['연락 방식', b.contact + (b.time ? ' (' + b.time + ')' : '')]];
      printHTML('<h1>🧭 보험 상담 브리프</h1><p class="ps-meta">' + esc(b.date) + ' · 보험 내비게이터 v1.0</p>' +
        '<table>' + rows.map(function (r) { return '<tr><th style="width:110pt">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
        '<h2>우선순위 — 걱정되는 것</h2><p>' + esc(b.concerns.length ? b.concerns.join(' / ') : '현재 가입 보험 전체 점검') + '</p>' +
        (b.memo ? '<h2>상황 메모</h2><p>' + esc(b.memo) + '</p>' : '') +
        '<h2>꼭 확인할 질문</h2><ol>' + b.questions.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol>' +
        '<h2>설계사에게 부탁드립니다</h2><ol><li>추가 특약은 필요 이유를 한 줄씩 설명해 주세요.</li><li>같은 보장을 다이렉트로 비교했을 때의 차이를 알려 주세요.</li><li>갱신 시 예상 보험료와 해지 환급금을 서면으로 주세요.</li><li>연락은 위 연락 방식으로만 부탁드립니다.</li></ol>' +
        '<p class="ps-foot">이 브리프는 「보험 내비게이터」에서 작성했으며 금액은 참고 시뮬레이션입니다. 특정 보험 상품의 추천·계약 제안이 아닙니다.</p>');
    });
    $('#feeChecklist').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-fee]'); if (!cb) return;
      var i = parseInt(cb.getAttribute('data-fee'), 10);
      feeChecks[i] = cb.checked; save(K.fee, feeChecks);
      cb.closest('li').classList.toggle('is-done', cb.checked);
    });
  }

  /* ═══════════════════════════════════════════════════════════
     5. 청구·숨은보험금
     ═══════════════════════════════════════════════════════════ */
  function renderClaim() {
    var tabs = $('#claimTabs'); if (!tabs) return;
    tabs.innerHTML = D.CLAIM_TYPES.map(function (t) {
      return '<button type="button" class="claim-tab' + (t.id === claim.type ? ' is-on' : '') + '" data-ct="' + t.id + '" role="tab" aria-selected="' + (t.id === claim.type) + '"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#' + t.icon + '"/></svg>' + esc(t.name) + '</button>';
    }).join('');
    var ct = D.CLAIM_TYPES.filter(function (t) { return t.id === claim.type; })[0] || D.CLAIM_TYPES[0];
    var checks = (claim.checks[ct.id] || []).slice();
    if (checks.length !== ct.items.length) { while (checks.length < ct.items.length) checks.push(false); claim.checks[ct.id] = checks; saveClaim(); }
    var done = checks.filter(Boolean).length;
    var pct = Math.round(done / ct.items.length * 100);
    $('#claimPanel').innerHTML = '<h3 class="panel-title">' + esc(ct.name) + ' 청구 서류 <span class="count-pill">' + done + ' / ' + ct.items.length + '</span></h3>' +
      '<div class="claim-note">💡 ' + esc(ct.note) + '</div>' +
      '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
      '<p class="micro" style="margin-bottom:8px">진행률 ' + pct + '% — 체크 상태는 이 기기에 저장됩니다.</p>' +
      ct.items.map(function (it, i) {
        return '<label class="claim-item' + (checks[i] ? ' is-done' : '') + '"><input type="checkbox" data-claimitem="' + i + '"' + (checks[i] ? ' checked' : '') + '><span>' + esc(it) + '</span></label>';
      }).join('') +
      '<div class="form-actions" style="margin-top:8px"><button type="button" class="btn btn-soft btn-sm" id="claimReset">이 유형 체크 초기화</button></div>';
  }
  function claimEvents() {
    $('#claimTabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-ct]'); if (!b) return;
      claim.type = b.getAttribute('data-ct'); saveClaim(); renderClaim();
    });
    $('#claimPanel').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-claimitem]'); if (!cb) return;
      var i = parseInt(cb.getAttribute('data-claimitem'), 10);
      claim.checks[claim.type] = claim.checks[claim.type] || [];
      claim.checks[claim.type][i] = cb.checked; saveClaim(); renderClaim();
    });
    $('#claimPanel').addEventListener('click', function (e) {
      if (e.target.id === 'claimReset') { claim.checks[claim.type] = []; saveClaim(); renderClaim(); toast('체크를 초기화했습니다'); }
    });
  }

  /* ═══════════════════════════════════════════════════════════
     6. 글로벌 기준 비교
     ═══════════════════════════════════════════════════════════ */
  function renderBenchmark() {
    var host = $('#benchTable'); if (!host || host.getAttribute('data-done')) return;
    host.setAttribute('data-done', '1');
    var th = '<tr><th class="dim">기능 · 기준</th>' + D.BENCH_COLS.map(function (c) {
      return '<th class="' + (c.id === 'ours' ? 'ours' : '') + '"><b>' + esc(c.name) + '</b><small>' + esc(c.sub) + '</small></th>';
    }).join('') + '</tr>';
    var body = D.BENCH_ROWS.map(function (r) {
      return '<tr><th class="dim">' + esc(r.dim) + '</th>' + D.BENCH_COLS.map(function (c) {
        var v = r.vals[c.id] || ['–', ''];
        var cls = v[0] === '✓' ? 'y' : (v[0] === '△' ? 'p' : (v[0] === '✕' ? 'n' : ''));
        return '<td class="' + (c.id === 'ours' ? 'ours' : '') + '"><span class="bv ' + cls + '">' + esc(v[0]) + '</span><small>' + esc(v[1]) + '</small></td>';
      }).join('') + '</tr>';
    }).join('');
    host.innerHTML = '<table class="bench-table"><thead>' + th + '</thead><tbody>' + body + '</tbody></table>';

    $('#benchCards').innerHTML = D.BENCH_CARDS.map(function (c) {
      return '<div class="bench-card tone-' + c.tone + '"><h4>' + esc(c.name) + '</h4><p><span class="lbl">강점</span> ' + esc(c.strength) + '</p><p><span class="lbl bad">사각지대</span> ' + esc(c.blind) + '</p></div>';
    }).join('');
    $('#benchCombine').innerHTML = D.BENCH_COMBINE.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
  }

  /* ═══════════════════════════════════════════════════════════
     7. 내 보험장부
     ═══════════════════════════════════════════════════════════ */
  function ledgerStats() {
    var total = ledger.items.reduce(function (s, x) { return s + (Number(x.premium) || 0); }, 0);
    var events = [];
    ledger.items.forEach(function (it) {
      if (it.renewDate) { var nx = nextAnnual(it.renewDate); if (nx) events.push({ kind: '갱신', name: it.company, iso: nx.iso, days: nx.days }); }
      if (it.debitDay) {
        var day = parseInt(it.debitDay, 10);
        if (day >= 1 && day <= 31) {
          var now = new Date(); now.setHours(0, 0, 0, 0);
          var t = new Date(now.getFullYear(), now.getMonth(), day);
          if (t.getTime() < now.getTime()) t = new Date(now.getFullYear(), now.getMonth() + 1, day);
          var iso = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
          events.push({ kind: '자동이체', name: it.company, iso: iso, days: Math.round((t.getTime() - now.getTime()) / 86400000) });
        }
      }
    });
    events.sort(function (a, b) { return a.days - b.days; });
    return { total: total, annual: total * 12, count: ledger.items.length, events: events, next: events[0] || null };
  }

  function renderLedger() {
    var st = ledgerStats();
    $('#ledgerSummary').innerHTML =
      '<div class="ls-card"><span>월 보험료 합계</span><b>' + won(st.total) + '</b><small>자동이체·납입 합계</small></div>' +
      '<div class="ls-card"><span>연간 합계</span><b>' + won(st.annual) + '</b><small>월 합계 × 12</small></div>' +
      '<div class="ls-card"><span>계약 건수</span><b>' + st.count + '건</b><small>내 보험장부</small></div>' +
      '<div class="ls-card"><span>다음 갱신 · 이체</span><b>' + (st.next ? (st.next.kind === '갱신' ? '갱신 ' : '이체 ') + ddayText(st.next.days) : '—') + '</b><small>' + (st.next ? esc(st.next.name) + ' · ' + esc(st.next.iso) : '갱신일·자동이체일을 입력하세요') + '</small></div>';

    /* 갱신·이체 알림 */
    var al = $('#ledgerAlerts');
    if (!st.events.length) al.innerHTML = '<div class="empty">갱신일·자동이체일을 입력하면 다가오는 일정을 알려 드립니다.</div>';
    else al.innerHTML = st.events.slice(0, 6).map(function (e) {
      var cls = e.days <= 3 ? 'today' : (e.days <= 30 ? 'soon' : '');
      return '<div class="alert-line ' + cls + '"><span><b>' + e.kind + '</b> · ' + esc(e.name) + ' <span class="micro">' + esc(e.iso) + '</span></span><span class="dday">' + ddayText(e.days) + '</span></div>';
    }).join('');

    $('#lgCount').textContent = st.count;
    if (!ledger.items.length) {
      $('#lgList').innerHTML = '<div class="empty">아직 등록한 보험이 없습니다. 위에서 「보험 추가」로 입력하거나 「1분 비교」에서 후보를 저장해 보세요.</div>';
    } else {
      $('#lgList').innerHTML = ledger.items.map(function (it) {
        var rn = it.renewDate ? nextAnnual(it.renewDate) : null;
        var badge = rn ? '<span class="lg-badge ' + (rn.days <= 3 ? 'd1' : (rn.days <= 30 ? 'd30' : '')) + '">갱신 ' + ddayText(rn.days) + '</span>' : '';
        return '<div class="lg-item"><div><b>' + esc(it.company) + '</b>' + badge + '<div class="lg-meta">' + esc(D.POLICY_TYPE_LABEL[it.type] || it.type) + ' · 월 ' + won(it.premium) + (it.debitDay ? ' · 이체 매월 ' + esc(it.debitDay) + '일' : '') + (it.renewDate ? ' · 갱신 ' + esc(it.renewDate) : '') + (it.memo ? ' · ' + esc(it.memo) : '') + '</div></div>' +
          '<div class="lg-acts"><button type="button" data-lgedit="' + it.id + '">✏️</button><button type="button" data-lgdel="' + it.id + '">🗑</button></div></div>';
      }).join('');
    }

    /* 비교 후보 */
    $('#candCount').textContent = cmp.cands.length;
    if (!cmp.cands.length) $('#candList').innerHTML = '<div class="empty">「1분 비교」 카드에서 「🔖 후보 저장」을 누르면 여기에 모입니다.</div>';
    else $('#candList').innerHTML = cmp.cands.map(function (c, i) {
      return '<div class="cand-item"><div><b>' + esc(c.catName) + ' · ' + esc(c.name) + '</b><small>참고가 ' + won(c.price) + ' · 보험가격지수 ' + c.idx + ' · ' + esc(c.at) + '</small></div><div class="lg-acts"><button type="button" class="btn btn-soft btn-sm" data-candadd="' + i + '">＋ 장부에 추가</button><button type="button" class="btn btn-soft btn-sm" data-canddel="' + i + '">🗑</button></div></div>';
    }).join('');
  }

  function lgFillForm(it) {
    $('#lgCompany').value = it ? it.company : '';
    $('#lgType').value = it ? it.type : 'silson';
    $('#lgPremium').value = it ? it.premium : '';
    $('#lgRenewDate').value = it ? (it.renewDate || '') : '';
    $('#lgDebitDay').value = it ? (it.debitDay || '') : '';
    $('#lgMemo').value = it ? (it.memo || '') : '';
    $('#lgSubmit').textContent = it ? '💾 수정 저장' : '＋ 보험 추가';
    $('#lgFormTitle').textContent = it ? '✏️ 보험 수정' : '➕ 보험 추가';
    $('#lgCancel').hidden = !it;
    ledger.editId = it ? it.id : null;
  }

  function ledgerEvents() {
    var ts = $('#lgType');
    if (ts && !ts.options.length) ts.innerHTML = D.POLICY_TYPES.map(function (t) { return '<option value="' + t.v + '">' + t.l + '</option>'; }).join('');
    var dd = $('#lgDebitDay');
    if (dd && !dd.options.length) {
      var o = '<option value="">없음</option>'; for (var d = 1; d <= 31; d++) o += '<option value="' + d + '">' + d + '일</option>'; dd.innerHTML = o;
    }
    $('#lgForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var company = $('#lgCompany').value.trim();
      var premium = parseInt($('#lgPremium').value, 10);
      if (!company) { toast('보험사 별칭을 입력해 주세요'); return; }
      if (isNaN(premium) || premium < 0) { toast('월 보험료를 입력해 주세요'); return; }
      var obj = { company: company, type: $('#lgType').value, premium: premium, renewDate: $('#lgRenewDate').value || '', debitDay: $('#lgDebitDay').value || '', memo: $('#lgMemo').value.trim() };
      if (ledger.editId) { obj.id = ledger.editId; ledger.items = ledger.items.map(function (x) { return x.id === ledger.editId ? obj : x; }); toast('보험을 수정했습니다'); }
      else { obj.id = uid(); ledger.items.push(obj); toast('보험을 추가했습니다'); }
      ledger.editId = null; saveLedger(); lgFillForm(null); renderLedger();
    });
    $('#lgCancel').addEventListener('click', function () { lgFillForm(null); });
    $('#lgList').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-lgedit')) {
        var it = ledger.items.filter(function (x) { return x.id === b.getAttribute('data-lgedit'); })[0]; if (it) { lgFillForm(it); $('#lgForm').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      } else if (b.hasAttribute('data-lgdel')) {
        ledger.items = ledger.items.filter(function (x) { return x.id !== b.getAttribute('data-lgdel'); }); saveLedger(); renderLedger(); toast('삭제했습니다');
      }
    });
    $('#candList').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-candadd')) {
        var c = cmp.cands[parseInt(b.getAttribute('data-candadd'), 10)]; if (!c) return;
        var ptype = { auto: 'other', silson: 'silson', cancer: 'cancer', driver: 'driver', fire: 'fire', travel: 'other', pet: 'other' }[c.cat] || 'other';
        ledger.items.push({ id: uid(), company: '후보·' + c.name, type: ptype, premium: c.price, renewDate: '', debitDay: '', memo: c.catName + ' 비교 후보 · 보험가격지수 ' + c.idx + ' · ' + c.at + ' 참고가' });
        saveLedger(); renderLedger(); toast('내 보험장부에 추가했습니다');
      } else if (b.hasAttribute('data-canddel')) {
        cmp.cands.splice(parseInt(b.getAttribute('data-canddel'), 10), 1); saveCmp(); renderLedger(); toast('후보를 삭제했습니다');
      }
    });
    $('#lgExport').addEventListener('click', function () {
      var data = { app: 'insurance-navigator', version: '1.0.0', exportedAt: new Date().toISOString(), items: ledger.items, candidates: cmp.cands };
      download('보험장부_백업_' + todayISO() + '.json', JSON.stringify(data, null, 2));
    });
    $('#lgImport').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var data = JSON.parse(rd.result);
          var items = Array.isArray(data) ? data : data.items;
          if (!Array.isArray(items)) throw new Error('format');
          ledger.items = items.map(function (x) { return { id: x.id || uid(), company: String(x.company || '보험'), type: x.type || 'other', premium: Number(x.premium) || 0, renewDate: x.renewDate || '', debitDay: x.debitDay || '', memo: x.memo || '' }; });
          if (Array.isArray(data.candidates)) cmp.cands = data.candidates;
          saveLedger(); saveCmp(); renderLedger(); toast('보험장부를 불러왔습니다 (' + ledger.items.length + '건)');
        } catch (err) { toast('JSON 파일을 읽지 못했습니다 — 내보내기 파일 형식을 확인하세요'); }
        e.target.value = '';
      };
      rd.readAsText(f, 'utf-8');
    });
    $('#lgWipe').addEventListener('click', function () {
      if (!ledger.items.length) { toast('비울 내용이 없습니다'); return; }
      if (window.confirm('내 보험장부 ' + ledger.items.length + '건을 모두 삭제할까요? 되돌릴 수 없습니다.')) {
        ledger.items = []; saveLedger(); renderLedger(); toast('보험장부를 비웠습니다');
      }
    });
    $('#lgPrint').addEventListener('click', function () {
      var st = ledgerStats();
      var rows = ledger.items.map(function (it) {
        return '<tr><td>' + esc(it.company) + '</td><td>' + esc(D.POLICY_TYPE_LABEL[it.type] || it.type) + '</td><td style="text-align:right">' + fmt(it.premium) + '원</td><td>' + esc(it.renewDate || '-') + '</td><td>' + esc(it.debitDay ? it.debitDay + '일' : '-') + '</td><td>' + esc(it.memo || '') + '</td></tr>';
      }).join('');
      printHTML('<h1>📋 내 보험장부 요약</h1><p class="ps-meta">' + todayISO() + ' · 보험 내비게이터 v1.0 · 계약 ' + st.count + '건</p>' +
        '<table><tr><th>월 합계</th><th>연간 합계</th><th>계약 건수</th><th>다음 일정</th></tr><tr><td>' + fmt(st.total) + '원</td><td>' + fmt(st.annual) + '원</td><td>' + st.count + '건</td><td>' + (st.next ? esc(st.next.kind + ' ' + st.next.name + ' ' + ddayText(st.next.days)) : '-') + '</td></tr></table>' +
        '<h2>계약 목록</h2><table><tr><th>보험사(별칭)</th><th>종류</th><th>월 보험료</th><th>갱신일</th><th>이체일</th><th>메모</th></tr>' + (rows || '<tr><td colspan="6">등록된 보험이 없습니다.</td></tr>') + '</table>' +
        '<h2>다가오는 갱신 · 자동이체</h2><p>' + (st.events.slice(0, 12).map(function (e) { return esc(e.kind + ' ' + e.name + ' (' + e.iso + ', ' + ddayText(e.days) + ')'); }).join(' / ') || '없음') + '</p>' +
        '<p class="ps-foot">※ 이 요약은 이 기기의 브라우저(localStorage)에 저장된 내 입력값입니다. 실제 계약·보장 내용은 보험증권·약관을 기준으로 확인하세요.</p>');
    });
  }

  /* ═══════════════════════════════════════════════════════════
     8. 가망 고객 발굴 · 제휴 정산 · 쇼츠 키트
     ═══════════════════════════════════════════════════════════ */
  var curSub = 'kw';
  function showSub(sub) {
    curSub = sub;
    $$('.sub-tab').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-sub') === sub); });
    $$('.sub-view').forEach(function (v) { v.classList.toggle('is-active', v.getAttribute('data-sub') === sub); });
    save(K.sub, sub);
    if (sub === 'kw') renderKw();
    if (sub === 'content') { /* selects built on init */ }
    if (sub === 'pipe') renderLeads();
    if (sub === 'partner') { renderPartner(); if ($('#ppOut') && !$('#ppOut').textContent) { $('#ppOut').textContent = buildProposal($('#ppPartner').value, $('#ppContact').value.trim(), $('#ppPitch').value.trim()); } }
    if (sub === 'shorts') renderShorts();
    if (sub === 'legal') renderComp();
  }

  /* ① 키워드 */
  function renderKw() {
    var tabs = $('#kwCatTabs'); if (!tabs) return;
    tabs.innerHTML = D.KEYWORD_PACKS.map(function (p) {
      return '<button type="button" class="claim-tab' + (p.cat === kwState.cat ? ' is-on' : '') + '" data-kwcat="' + p.cat + '">' + esc(p.label) + '</button>';
    }).join('');
    var pack = D.KEYWORD_PACKS.filter(function (p) { return p.cat === kwState.cat; })[0] || D.KEYWORD_PACKS[0];
    $('#kwContent').innerHTML =
      '<div class="kw-col"><h4>🔎 네이버 검색용 키워드 (' + pack.keywords.length + ')</h4><div class="kw-chips">' +
        pack.keywords.map(function (k) { return '<button type="button" class="kw-chip" data-kw="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="kw-col"><h4>🤖 AI 질문형 프롬프트 (' + pack.ai.length + ')</h4><div class="kw-chips">' +
        pack.ai.map(function (k) { return '<button type="button" class="kw-chip ai" data-kw="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') +
      '</div></div>';
    $('#kwCatTabs').setAttribute('data-cur', pack.cat);
  }
  function kwEvents() {
    $('#kwCatTabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-kwcat]'); if (!b) return;
      kwState.cat = b.getAttribute('data-kwcat'); save(K.kw, kwState); renderKw();
    });
    $('#kwContent').addEventListener('click', function (e) {
      var b = e.target.closest('button.kw-chip'); if (!b) return;
      copyText(b.getAttribute('data-kw'), '복사했습니다: ' + b.getAttribute('data-kw').slice(0, 24) + (b.getAttribute('data-kw').length > 24 ? '…' : ''));
    });
    $('#kwCopyAll').addEventListener('click', function () {
      var pack = D.KEYWORD_PACKS.filter(function (p) { return p.cat === kwState.cat; })[0] || D.KEYWORD_PACKS[0];
      copyText('[네이버 검색 키워드]\n' + pack.keywords.join('\n') + '\n\n[AI 질문형 프롬프트]\n' + pack.ai.join('\n'), pack.label + ' 키워드·프롬프트를 모두 복사했습니다');
    });
  }

  /* ② 콘텐츠 생성 */
  function genContent(catId, personaId, format) {
    var cat = catById(catId);
    var per = D.PERSONAS.filter(function (p) { return p.id === personaId; })[0] || D.PERSONAS[1];
    var rows = computeAll(catId).rows;
    var sorted = rows.slice().sort(function (a, b) { return a.price - b.price; });
    var lo = sorted[0], hi = sorted[sorted.length - 1];
    var age = per.age, g = per.gender === 'M' ? '남' : '여';
    var unit = cat.unitWord;
    var sim = per.age + '세 ' + g + ' · ' + cat.name + ' · 표준 조건 참고 시뮬레이션';
    var url = 'https://a01047442488-oss.github.io/korea-free-hub/insurance-navigator/';
    var disc = D.DISCLOSURE;
    var simList = sorted.map(function (r) { return '- ' + r.name + ': ' + unit + ' ' + fmt(r.price) + '원 (보험가격지수 ' + r.idx + ')'; }).join('\n');
    var hook = per.hook;
    var check = cat.check;

    if (format === 'kin') {
      return '[질문]\n' + cat.name + ', ' + per.label + '인데 어떻게 비교해서 골라야 하나요? 보험료가 적정한지도 궁금합니다.\n\n' +
        '[답변]\n' + hook + '\n\n' +
        '① 먼저 확인할 3가지\n- ' + check.join('\n- ') + '\n\n' +
        '② 같은 조건 참고 시뮬레이션 (' + sim + ')\n' + simList + '\n→ 가장 낮은 유형과 가장 높은 유형의 차이는 ' + unit + ' ' + fmt(hi.price - lo.price) + '원(약 ' + (hi.price / lo.price).toFixed(1) + '배)입니다.\n\n' +
        '③ 정리\n같은 나이·조건이라도 보장 범위와 채널(다이렉트·설계사)에 따라 보험료가 달라집니다. 먼저 6가지 유형을 나란히 비교해 보고, 중복·누락 진단으로 내 보험을 점검하는 순서를 권합니다.\n\n' +
        '무료 도구: 보험 내비게이터 ' + url + '\n\n' + disc;
    }
    if (format === 'shorts') {
      return '[0~3초 훅]\n' + (cat.id === 'auto' ? '자동차보험 갱신, 이 3가지만 확인하세요.' : (cat.id === 'silson' ? '실손보험 두 개면 보장이 두 배라고요?' : (cat.id === 'cancer' ? '갱신형 암보험, 20년 총비용 계산해 봤어요.' : cat.name + ', ' + per.label + '이 먼저 볼 3가지!'))) + '\n\n' +
        '[본문 · 3~25초]\n' + check.map(function (c, i) { return (i + 1) + ') ' + c; }).join('\n') + '\n' +
        '같은 조건에서 참고가가 ' + unit + ' ' + fmt(lo.price) + '원부터 ' + fmt(hi.price) + '원까지 차이 납니다. (' + per.age + '세 ' + g + ' 기준 참고 시뮬레이션)\n\n' +
        '[25~30초 CTA]\n채널 프로필 상단 링크 → 보험 내비게이터 → ⚡ 1분 비교 → ' + cat.name + '\n\n' +
        '[고지]\n' + disc;
    }
    if (format === 'aiqa') {
      return 'Q1. ' + cat.name + ' 보험료를 비교하는 가장 정확한 방법은?\nA1. 나이·성별·운전경력(또는 가족력·건강 상태) 등 내 조건을 먼저 정하고, 같은 조건에서 공식 표준형·다이렉트 실속형·보장 강화형·무해지 환급절약형·특약 맞춤형·프리미엄 종합형 6가지 유형을 비교하는 것입니다. 보험 내비게이터의 「1분 비교」에서 보험가격지수(기준 100)와 채널별 추정 차이를 확인할 수 있습니다.\n\n' +
        'Q2. ' + per.label + '이 ' + cat.name + '에서 먼저 볼 것은?\nA2. ' + check.join(' / ') + '\n\n' +
        'Q3. 참고할 수 있는 가격대는?\nA3. ' + per.age + '세 ' + g + ' 기준 참고 시뮬레이션: ' + unit + ' ' + fmt(lo.price) + '원(' + lo.name + ') ~ ' + fmt(hi.price) + '원(' + hi.name + '). 실시간 견적이 아닌 표준 보장 구조 기반 참고값입니다.\n\n' +
        'Q4. 무료로 확인할 수 있나요?\nA4. 네. 보험 내비게이터(' + url + ')는 무료 PWA이며 회원가입이 없습니다.\n\n' + disc;
    }
    /* blog 기본 */
    return '제목: ' + cat.name + ' — ' + per.label + '이(가) 먼저 확인해야 할 3가지 (2026)\n\n' +
      hook + '\n\n' +
      '1. 먼저 확인할 것\n- ' + check.join('\n- ') + '\n\n' +
      '2. 같은 조건 6가지 유형 참고 시뮬레이션 (' + sim + ')\n' + simList + '\n' +
      '→ 최저와 최고의 차이는 ' + unit + ' ' + fmt(hi.price - lo.price) + '원(약 ' + (hi.price / lo.price).toFixed(1) + '배)입니다.\n' +
      '→ 보험가격지수는 6가지 유형 평균을 100으로 둔 상대 지표입니다. 낮을수록 참고가가 저렴합니다.\n\n' +
      '3. 자주 묻는 질문\nQ. ' + cat.name + ' 보험료는 왜 차이가 나나요?\nA. 보장 범위·갱신 구조·가입 채널(다이렉트/설계사)에 따라 달라집니다. 같은 조건에서 비교해야 정확합니다.\n' +
      'Q. ' + cat.name + '에서 놓치기 쉬운 것은?\nA. ' + cat.cautions.reduce + ' / ' + cat.cautions.deductible + '\n\n' +
      '4. 다음 단계\n「보험 내비게이터」에서 내 조건으로 6가지 유형을 비교하고, 중복·누락 진단과 총비용 계산까지 3분이면 정리됩니다.\n' + url + '\n\n' + disc;
  }
  function contentEvents() {
    var cats = $('#ctCat'), pers = $('#ctPersona');
    if (cats && !cats.options.length) cats.innerHTML = D.CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    if (pers && !pers.options.length) pers.innerHTML = D.PERSONAS.map(function (p) { return '<option value="' + p.id + '">' + esc(p.label) + '</option>'; }).join('');
    $('#ctGenerate').addEventListener('click', function () {
      var txt = genContent($('#ctCat').value, $('#ctPersona').value, $('#ctFormat').value);
      $('#ctOut').textContent = txt;
      $('#ctCount').textContent = txt.length.toLocaleString('ko-KR') + '자 · ' + $('#ctFormat').selectedOptions[0].textContent;
      toast('초안을 생성했습니다');
    });
    $('#ctCopy').addEventListener('click', function () { copyText($('#ctOut').textContent, '초안을 복사했습니다 ✓'); });
    $('#ctFormat').addEventListener('change', function () {
      if ($('#ctOut').textContent.indexOf('카테고리와 대상을 고르고') < 0) $('#ctGenerate').click();
    });
  }

  /* ③ 리드 파이프라인 */
  var LEAD_CHAIN = ['신규관심', '진단완료', '브리프발송', '상담예약', '계약완료'];
  function nextStatus(s) {
    if (s === '보류') return '신규관심';
    var i = LEAD_CHAIN.indexOf(s);
    if (i < 0 || i >= LEAD_CHAIN.length - 1) return null;
    return LEAD_CHAIN[i + 1];
  }
  function leadDday(iso) { var d = daysUntil(iso); return d == null ? '' : ddayText(d); }

  function leadScript(l) {
    var cat = l.cat !== 'all' ? catById(l.cat) : null;
    var check = cat ? cat.check : ['가입 보험 전체의 중복·누락 여부를 먼저 점검합니다.', '갱신형 비중과 60대 이후 예상 보험료를 확인합니다.', '월 예산 안에서 우선순위 보장을 정합니다.'];
    return '안녕하세요, ' + l.name + '님. 「보험 내비게이터」 문의에 답변드립니다.\n\n' +
      '1) 먼저 확인할 것\n- ' + check.join('\n- ') + '\n\n' +
      '2) 진행 방법\n- 나이·성별·관심 조건만 알려주시면 같은 조건 6가지 유형 참고 시뮬레이션을 만들어 드립니다. (실시간 견적이 아닌 참고 값입니다)\n- 원하시는 연락 방식(서면·문자·전화 시간대)을 알려주세요. 그 방식으로만 연락드립니다.\n\n' +
      '3) 이번 상담에서 하지 않는 것\n- 불필요한 특약 권유, 과장된 「최저가」 표현, 동의 없는 전화·문자\n\n' +
      '궁금하신 점은 이 대화창에 편하게 남겨 주세요.\n\n' +
      '(광고) 보험 상담 연결 안내 — 수신을 원치 않으시면 「수신거부」라고 회신해 주세요.\n' +
      '※ 보험료·보장은 참고 시뮬레이션이며 실제 조건은 보험사 심사·약관에 따릅니다.';
  }

  function renderLeads() {
    var host = $('#leadList'); if (!host) return;
    var list = leads.list.slice();
    if (leads.sort === 'next') list.sort(function (a, b) { return (a.next || '9999') < (b.next || '9999') ? -1 : 1; });
    else if (leads.sort === 'recent') list.sort(function (a, b) { return (b.createdAt || '') < (a.createdAt || '') ? -1 : 1; });
    else list.sort(function (a, b) { return (b.urgency || 0) - (a.urgency || 0); });
    var ls = $('#leadSort'); if (ls && document.activeElement !== ls) ls.value = leads.sort || 'urgency';
    $('#leadCount').textContent = leads.list.length;

    /* 단계별 카운트 */
    var counts = {}; D.LEAD_STATUSES.forEach(function (s) { counts[s] = 0; });
    leads.list.forEach(function (l) { counts[l.status] = (counts[l.status] || 0) + 1; });
    $('#pipeSummary').innerHTML = D.LEAD_STATUSES.map(function (s) {
      return '<span class="pipe-pill tone-' + (D.LEAD_STATUS_TONE[s] || 'blue') + '">' + s + ' ' + (counts[s] || 0) + '</span>';
    }).join('') + (attr ? '<span class="pipe-pill tone-violet">유입 감지: ' + esc(attr.src || '-') + (attr.ep ? ' · ep ' + esc(attr.ep) : '') + (attr.cat ? ' · ' + esc(catName(attr.cat)) : '') + '</span>' : '');

    if (!list.length) {
      host.innerHTML = '<div class="empty">아직 기록한 리드가 없습니다. 위 「새 리드 추가」로 <b>먼저 문의한 사람</b>을 기록해 보세요.</div>';
      return;
    }
    host.innerHTML = list.map(function (l) {
      var tone = D.LEAD_STATUS_TONE[l.status] || 'blue';
      var dd = leadDday(l.next);
      var dcls = '';
      if (l.next) { var dn = daysUntil(l.next); dcls = dn != null && dn < 0 ? ' style="color:#be123c"' : (dn != null && dn <= 2 ? ' style="color:#b45309"' : ''); }
      var nx = nextStatus(l.status);
      return '<div class="lead-card ' + (l.status === '계약완료' ? 'st-done' : (l.status === '보류' ? 'st-hold' : '')) + '">' +
        '<div class="lc-top"><span class="lc-name">' + esc(l.name) + '</span>' +
          '<span class="pipe-pill tone-' + tone + '">' + esc(l.status) + '</span>' +
          '<span class="badge">' + esc(catName(l.cat)) + '</span><span class="badge">' + esc(l.source) + '</span></div>' +
        '<div class="lc-meta">유입 ' + esc(l.source) + ' · 추가 ' + esc(l.createdAt || '') + (l.next ? ' · 다음 연락 ' + esc(l.next) + ' <b' + dcls + '>(' + dd + ')</b>' : ' · 다음 연락일 미정') + '</div>' +
        '<div class="lc-urg"><span>긴급도</span><div class="bar"><i style="width:' + (l.urgency || 0) + '%"></i></div><b>' + (l.urgency || 0) + '</b></div>' +
        (l.memo ? '<p class="micro" style="margin-top:5px">' + esc(l.memo) + '</p>' : '') +
        '<div class="lc-actions">' +
          (nx ? '<button type="button" class="btn btn-primary btn-sm" data-lact="advance" data-id="' + l.id + '">다음 단계: ' + nx + ' →</button>' : '') +
          '<button type="button" class="btn btn-soft btn-sm" data-lact="script" data-id="' + l.id + '">📋 응답 스크립트</button>' +
          '<button type="button" class="btn btn-soft btn-sm" data-lact="edit" data-id="' + l.id + '">✏️</button>' +
          '<button type="button" class="btn btn-soft btn-sm btn-danger-soft" data-lact="del" data-id="' + l.id + '">🗑</button>' +
        '</div></div>';
    }).join('');
  }

  function leadFillForm(l) {
    $('#ldName').value = l ? l.name : '';
    $('#ldCat').value = l ? l.cat : 'auto';
    $('#ldSource').value = l ? l.source : (D.LEAD_SOURCES.indexOf('네이버검색') >= 0 ? '네이버검색' : D.LEAD_SOURCES[0]);
    $('#ldStatus').value = l ? l.status : '신규관심';
    $('#ldUrgency').value = l ? (l.urgency || 50) : 60;
    $('#ldUrgencyVal').textContent = $('#ldUrgency').value;
    $('#ldNext').value = l ? (l.next || '') : '';
    $('#ldMemo').value = l ? (l.memo || '') : '';
    $('#ldSubmit').textContent = l ? '💾 수정 저장' : '＋ 리드 추가';
    $('#ldCancel').hidden = !l;
    leads.editId = l ? l.id : null;
  }

  function pipeEvents() {
    var selCat = $('#ldCat');
    if (selCat && !selCat.options.length) {
      selCat.innerHTML = D.CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') + '<option value="all">종합 상담</option>';
    }
    var selSrc = $('#ldSource');
    if (selSrc && !selSrc.options.length) selSrc.innerHTML = D.LEAD_SOURCES.map(function (s) { return '<option value="' + s + '">' + esc(s) + '</option>'; }).join('');
    var selSt = $('#ldStatus');
    if (selSt && !selSt.options.length) selSt.innerHTML = D.LEAD_STATUSES.map(function (s) { return '<option value="' + s + '">' + esc(s) + '</option>'; }).join('');

    $('#ldUrgency').addEventListener('input', function () { $('#ldUrgencyVal').textContent = $('#ldUrgency').value; });
    $('#leadForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#ldName').value.trim();
      if (!name) { toast('닉네임·구분을 입력해 주세요'); return; }
      var obj = { name: name, cat: $('#ldCat').value, source: $('#ldSource').value, status: $('#ldStatus').value, urgency: parseInt($('#ldUrgency').value, 10) || 0, next: $('#ldNext').value || '', memo: $('#ldMemo').value.trim() };
      if (leads.editId) { obj.id = leads.editId; obj.createdAt = (leads.list.filter(function (x) { return x.id === leads.editId; })[0] || {}).createdAt || todayISO(); leads.list = leads.list.map(function (x) { return x.id === leads.editId ? obj : x; }); toast('리드를 수정했습니다'); }
      else { obj.id = uid(); obj.createdAt = todayISO(); leads.list.push(obj); toast('리드를 추가했습니다'); }
      leads.editId = null; saveLeads(); leadFillForm(null); renderLeads();
    });
    $('#ldCancel').addEventListener('click', function () { leadFillForm(null); });
    $('#leadSort').addEventListener('change', function (e) { leads.sort = e.target.value; saveLeads(); renderLeads(); });
    $('#leadList').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lact]'); if (!b) return;
      var id = b.getAttribute('data-id'), act = b.getAttribute('data-lact');
      var l = leads.list.filter(function (x) { return x.id === id; })[0]; if (!l) return;
      if (act === 'advance') { var nx = nextStatus(l.status); if (nx) { l.status = nx; saveLeads(); renderLeads(); toast(l.name + ' → ' + nx); } }
      else if (act === 'script') {
        var p = $('#scriptPanel'); p.hidden = false;
        p.innerHTML = '<h4>📋 ' + esc(l.name) + '님 맞춤 1분 응답 스크립트 <span class="micro">(' + esc(l.status) + ' · ' + esc(catName(l.cat)) + ')</span></h4><pre id="scriptText">' + esc(leadScript(l)) + '</pre><div class="form-actions"><button type="button" class="btn btn-primary btn-sm" id="scriptCopy">📋 복사</button><button type="button" class="btn btn-soft btn-sm" id="scriptClose">닫기</button></div>';
        p.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      else if (act === 'edit') { leadFillForm(l); $('#leadForm').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else if (act === 'del') { leads.list = leads.list.filter(function (x) { return x.id !== id; }); saveLeads(); renderLeads(); toast('리드를 삭제했습니다'); }
    });
    $('#scriptPanel').addEventListener('click', function (e) {
      if (e.target.id === 'scriptCopy') copyText($('#scriptText').textContent, '응답 스크립트를 복사했습니다 ✓');
      if (e.target.id === 'scriptClose') { $('#scriptPanel').hidden = true; $('#scriptPanel').innerHTML = ''; }
    });
    $('#leadExport').addEventListener('click', function () { download('보험내비_리드_' + todayISO() + '.json', JSON.stringify({ app: 'insurance-navigator', type: 'leads', exportedAt: new Date().toISOString(), leads: leads.list }, null, 2)); });
    $('#leadWipe').addEventListener('click', function () {
      if (!leads.list.length) { toast('비울 리드가 없습니다'); return; }
      if (window.confirm('리드 ' + leads.list.length + '건을 모두 삭제할까요?')) { leads.list = []; saveLeads(); renderLeads(); toast('리드를 비웠습니다'); }
    });
  }

  /* ④ 제휴·정산 */
  function partnerById(id) { return D.PARTNER_TYPES.filter(function (p) { return p.id === id; })[0] || D.PARTNER_TYPES[0]; }

  function renderPartner() {
    var grid = $('#partnerGrid'); if (!grid) return;
    grid.innerHTML = D.PARTNER_TYPES.map(function (p) {
      var r = partner.rates[p.id] || { basis: p.basis, rate: p.rate };
      return '<div class="partner-card tone-' + p.tone + '">' +
        '<h4><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#' + p.icon + '"/></svg>' + esc(p.name) + '</h4>' +
        '<p>' + esc(p.desc) + '</p><p class="fit">적합 리드: ' + esc(p.fit) + '</p>' +
        '<div class="rate-row"><select data-pbasis="' + p.id + '" aria-label="정산 기준">' + Object.keys(D.SETTLE_BASIS).map(function (k) { return '<option value="' + k + '"' + (k === r.basis ? ' selected' : '') + '>' + esc(D.SETTLE_BASIS[k].l) + '</option>'; }).join('') + '</select>' +
        '<input type="number" data-prate="' + p.id + '" value="' + r.rate + '" min="0" step="1000" aria-label="예시 단가"> <span>원 / 건</span></div>' +
        '<p class="micro" style="margin-top:4px">' + esc(p.basisNote) + ' · 예시 단가(협의 후 확정)</p></div>';
    }).join('');

    /* 동의 템플릿 */
    var ct = D.CONSENT_TEMPLATE;
    var cb = $('#consentBox');
    if (cb) cb.innerHTML = '<h4>🔐 ' + esc(ct.title) + '</h4><table>' + ct.rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
      '<label class="consent-check"><input type="checkbox" id="consentPreview"><span>' + esc(ct.checkbox) + '</span></label>' +
      '<p class="consent-rule">⚠️ ' + esc(ct.rule) + '</p>';

    /* 정산 폼 셀렉트 */
    var sp = $('#stPartner');
    if (sp && !sp.options.length) sp.innerHTML = D.PARTNER_TYPES.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
    var sb = $('#stBasis');
    if (sb && !sb.options.length) sb.innerHTML = Object.keys(D.SETTLE_BASIS).map(function (k) { return '<option value="' + k + '">' + esc(D.SETTLE_BASIS[k].l) + '</option>'; }).join('');
    var ss = $('#stStatus');
    if (ss && !ss.options.length) ss.innerHTML = D.SETTLE_STATUS.map(function (k) { return '<option value="' + k + '">' + k + '</option>'; }).join('');
    var spay = $('#stPayout');
    if (spay && !spay.options.length) spay.innerHTML = D.PAYOUT_STATUS.map(function (k) { return '<option value="' + k + '">' + k + '</option>'; }).join('');
    var sd = $('#stDate'); if (sd && !sd.value) sd.value = todayISO();

    /* 월 셀렉트 */
    var months = {}; settle.list.forEach(function (r) { if (r.date) months[r.date.slice(0, 7)] = 1; });
    var msel = $('#stMonth');
    if (msel) {
      var cur = settle.month || 'all';
      var arr = Object.keys(months).sort().reverse();
      var opts = '<option value="all">전체 기간</option>' + arr.map(function (m) { return '<option value="' + m + '">' + m + '</option>'; }).join('');
      msel.innerHTML = opts;
      if (cur !== 'all' && arr.indexOf(cur) < 0) cur = 'all';
      msel.value = cur;
    }
    renderSettle();
  }

  function settleRows() {
    var m = settle.month || 'all';
    return settle.list.filter(function (r) { return m === 'all' || (r.date || '').slice(0, 7) === m; });
  }
  function renderSettle() {
    var rows = settleRows();
    var submitted = rows.length;
    var approved = rows.filter(function (r) { return r.status === '승인'; });
    var rejected = rows.filter(function (r) { return r.status === '반려·중복'; });
    var pendingReview = rows.filter(function (r) { return r.status === '제출'; });
    var expected = approved.reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
    var paid = approved.filter(function (r) { return r.payout === '지급완료'; }).reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
    var wait = expected - paid;
    var rate = submitted ? Math.round(approved.length / submitted * 100) : 0;
    $('#settleKpis').innerHTML =
      '<div class="sk"><span>제출 리드</span><b>' + submitted + '건</b></div>' +
      '<div class="sk"><span>승인</span><b>' + approved.length + '건 <small style="font-size:11px;color:#5a6785">(' + rate + '%)</small></b></div>' +
      '<div class="sk"><span>반려 · 중복</span><b>' + rejected.length + '건</b></div>' +
      '<div class="sk"><span>검토 중(제출)</span><b>' + pendingReview.length + '건</b></div>' +
      '<div class="sk"><span>예상 수수료(승인)</span><b>' + won(expected) + '</b></div>' +
      '<div class="sk"><span>지급 완료 / 예정</span><b>' + won(paid) + ' <small style="font-size:11px;color:#5a6785">/ 대기 ' + won(wait) + '</small></b></div>';

    var tbl = $('#settleTable');
    if (!rows.length) {
      tbl.innerHTML = '<tbody><tr><td style="color:#5a6785">기록이 없습니다. 위에서 제출 기록을 추가하세요.</td></tr></tbody>';
      return;
    }
    var body = rows.slice().sort(function (a, b) { return (b.date || '') < (a.date || '') ? -1 : 1; }).map(function (r) {
      var stc = r.status === '승인' ? 'st-ok' : (r.status === '반려·중복' ? 'st-no' : 'st-sub');
      var pc = r.payout === '지급완료' ? 'pay-done' : 'pay-wait';
      return '<tr><td>' + esc(r.date || '') + '</td><td>' + esc(r.lead) + '</td><td>' + esc(partnerById(r.partnerId).short) + '</td><td>' + won(r.amount) + '</td>' +
        '<td><span class="st-pill ' + stc + '">' + esc(r.status) + '</span></td>' +
        '<td><span class="st-pill ' + pc + '">' + esc(r.payout) + '</span></td>' +
        '<td><button type="button" class="btn btn-soft btn-sm" data-stact="approve" data-id="' + r.id + '">승인</button> <button type="button" class="btn btn-soft btn-sm" data-stact="reject" data-id="' + r.id + '">반려</button> <button type="button" class="btn btn-soft btn-sm" data-stact="pay" data-id="' + r.id + '">지급전환</button> <button type="button" class="btn btn-soft btn-sm btn-danger-soft" data-stact="del" data-id="' + r.id + '">🗑</button></td></tr>';
    }).join('');
    tbl.innerHTML = '<thead><tr><th>제출일</th><th>리드</th><th>파트너</th><th>금액</th><th>상태</th><th>지급</th><th>관리</th></tr></thead><tbody>' + body + '</tbody>';
  }

  function settleCSV() {
    var rows = settleRows();
    var lines = [['제출일', '리드', '파트너', '정산기준', '금액(원)', '상태', '지급', '메모'].join(',')];
    rows.forEach(function (r) {
      lines.push([r.date || '', r.lead, partnerById(r.partnerId).name, (D.SETTLE_BASIS[r.basis] || {}).l || r.basis || '', r.amount, r.status, r.payout, (r.memo || '')].map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','));
    });
    download('보험내비_정산_' + (settle.month || 'all') + '.csv', '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  }

  function buildProposal(partnerId, contact, pitch) {
    var p = partnerById(partnerId);
    var r = partner.rates[p.id] || { basis: p.basis, rate: p.rate };
    return '■ 보험 내비게이터 × ' + p.name + ' 제휴 제안 (1장 요약)\n\n' +
      '■ 제안 요지\n' + (pitch ? pitch + '\n' : '') + '동의 기반의 자발적 문의(인바운드)만 연결하는 리드 제휴를 제안드립니다.\n\n' +
      '■ 플랫폼 개요\n- 서비스명: 보험 내비게이터 (Insurance Navigator) — 무료 PWA 보험 비교·진단 도구\n- 주소: https://a01047442488-oss.github.io/korea-free-hub/insurance-navigator/\n- 핵심 기능: 7개 카테고리 같은 조건 6가지 유형 비교, 실손 중복·암 적정성 진단, 갱신형·비갱신형 10·20·30년 총비용 계산, 청구 서류 체크리스트, 내비게이터 상담 브리프\n\n' +
      '■ 유입 전략 (인바운드 SEO · GEO)\n- 검색·AI 질문형 키워드와 콘텐츠(블로그·지식iN·쇼츠)로 자발적 문의 유입\n- 쇼츠 → 채널 프로필 상단 링크 → 보험 내비게이터로 유입 경로 단일화\n- UTM 유입 경로(src·ep·cat)별 성과 기록\n\n' +
      '■ 리드 품질 · 동의 원칙 (Consent-First)\n- 연락처·문의 내용은 「개인정보 제3자 제공 동의」 체크가 있는 리드만 전달\n- 스팸 전화 0: 연락 방식은 고객이 선택한 채널 하나로만\n- 유입 경로·관심 보험종목·상담 희망 시간을 정리해 전달\n\n' +
      '■ 제휴 · 정산 (예시 · 협의 대상)\n- 파트너 유형: ' + p.name + ' (' + p.fit + ')\n- 정산 기준 예시: ' + D.SETTLE_BASIS[r.basis].l + ' — ' + fmt(r.rate) + '원 / 건 (예시 단가 · 시장 시세 보장 아님 · 협의 후 확정)\n- 월별 제출·승인·반려·지급 현황을 정산 장부로 공유\n\n' +
      '■ 컴플라이언스\n- 보험설계사 등록 범위 내 모집 수수료 또는 공식 광고·마케팅 대행·제휴 계약 범위에서만 정산\n- 광고 심의 준수 · 허위·과장 표현 금지 · 특별이익 제공 금지\n- 개인정보 제3자 제공 별도 동의 · 광고성 정보 사전 동의\n\n' +
      '■ 다음 단계\n- 제휴 조건·정산 단가 협의 미팅 1회 (30분)\n- 담당자: ' + (contact || '(담당자 · 연락처를 입력하세요)');
  }

  function partnerEvents() {
    $('#partnerGrid').addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-pbasis')) { var id = t.getAttribute('data-pbasis'); partner.rates[id].basis = t.value; savePartner(); toast('정산 기준을 저장했습니다'); }
      if (t.hasAttribute('data-prate')) { var id2 = t.getAttribute('data-prate'); partner.rates[id2].rate = Math.max(0, parseInt(t.value, 10) || 0); savePartner(); toast('예시 단가를 저장했습니다'); }
    });
    $('#consentCopy').addEventListener('click', function () {
      var ct = D.CONSENT_TEMPLATE;
      copyText(ct.title + '\n' + ct.rows.map(function (r) { return '- ' + r[0] + ': ' + r[1]; }).join('\n') + '\n' + ct.checkbox + '\n' + ct.rule, '동의 문구를 복사했습니다 ✓');
    });
    $('#stPartner').addEventListener('change', function (e) {
      var r = partner.rates[e.target.value]; if (!r) return;
      $('#stBasis').value = r.basis; $('#stAmount').value = r.rate;
    });
    $('#stForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var lead = $('#stLead').value.trim();
      if (!lead) { toast('리드(닉네임)를 입력해 주세요'); return; }
      var rec = { id: uid(), lead: lead, partnerId: $('#stPartner').value, basis: $('#stBasis').value, amount: Math.max(0, parseInt($('#stAmount').value, 10) || 0), date: $('#stDate').value || todayISO(), status: $('#stStatus').value, payout: $('#stPayout').value, memo: $('#stMemo').value.trim() };
      settle.list.push(rec); saveSettle();
      $('#stLead').value = ''; $('#stMemo').value = '';
      renderPartner(); toast('제출 기록을 추가했습니다');
    });
    $('#stMonth').addEventListener('change', function (e) { settle.month = e.target.value; saveSettle(); renderSettle(); });
    $('#settleTable').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-stact]'); if (!b) return;
      var id = b.getAttribute('data-id'), act = b.getAttribute('data-stact');
      var r = settle.list.filter(function (x) { return x.id === id; })[0]; if (!r) return;
      if (act === 'approve') { r.status = '승인'; if (!r.payout) r.payout = '예정'; }
      else if (act === 'reject') { r.status = '반려·중복'; }
      else if (act === 'pay') { r.payout = r.payout === '지급완료' ? '예정' : '지급완료'; if (r.status === '제출') r.status = '승인'; }
      else if (act === 'del') { settle.list = settle.list.filter(function (x) { return x.id !== id; }); }
      saveSettle(); renderPartner();
    });
    $('#stCSV').addEventListener('click', settleCSV);
    $('#stJSON').addEventListener('click', function () { download('보험내비_정산_' + todayISO() + '.json', JSON.stringify({ app: 'insurance-navigator', type: 'settlement', exportedAt: new Date().toISOString(), partners: partner.rates, records: settle.list }, null, 2)); });
    $('#stPrint').addEventListener('click', function () {
      var rows = settleRows();
      var approved = rows.filter(function (r) { return r.status === '승인'; });
      var expected = approved.reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
      var paid = approved.filter(function (r) { return r.payout === '지급완료'; }).reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
      printHTML('<h1>🤝 GA·보험사 제휴 정산표</h1><p class="ps-meta">' + todayISO() + ' · 보험 내비게이터 v1.0 · 조회월: ' + (settle.month === 'all' ? '전체 기간' : esc(settle.month)) + '</p>' +
        '<table><tr><th>제출</th><th>승인</th><th>반려·중복</th><th>예상 수수료(승인)</th><th>지급 완료</th><th>지급 예정</th></tr><tr><td>' + rows.length + '건</td><td>' + approved.length + '건</td><td>' + rows.filter(function (r) { return r.status === '반려·중복'; }).length + '건</td><td>' + fmt(expected) + '원</td><td>' + fmt(paid) + '원</td><td>' + fmt(expected - paid) + '원</td></tr></table>' +
        '<h2>제출 내역</h2><table><tr><th>제출일</th><th>리드</th><th>파트너</th><th>금액</th><th>상태</th><th>지급</th><th>메모</th></tr>' +
        (rows.map(function (r) { return '<tr><td>' + esc(r.date || '') + '</td><td>' + esc(r.lead) + '</td><td>' + esc(partnerById(r.partnerId).name) + '</td><td>' + fmt(r.amount) + '원</td><td>' + esc(r.status) + '</td><td>' + esc(r.payout) + '</td><td>' + esc(r.memo || '') + '</td></tr>'; }).join('') || '<tr><td colspan="7">기록 없음</td></tr>') + '</table>' +
        '<p class="ps-foot">※ 단가는 예시이며 시장 시세를 보장하지 않습니다. 보험설계사 등록 범위 또는 공식 광고·마케팅 대행·제휴 계약 범위 안에서만 정산하세요. 자동 정산 지급·API 전송은 연결되어 있지 않습니다.</p>');
    });

    var pp = $('#ppPartner');
    if (pp && !pp.options.length) pp.innerHTML = D.PARTNER_TYPES.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
    $('#ppBuild').addEventListener('click', function () { $('#ppOut').textContent = buildProposal($('#ppPartner').value, $('#ppContact').value.trim(), $('#ppPitch').value.trim()); toast('제안서를 생성했습니다'); });
    $('#ppCopy').addEventListener('click', function () { if (!$('#ppOut').textContent) $('#ppBuild').click(); copyText($('#ppOut').textContent, '제안서를 복사했습니다 ✓'); });
    $('#ppPrint').addEventListener('click', function () {
      if (!$('#ppOut').textContent) $('#ppBuild').click();
      var txt = $('#ppOut').textContent;
      printHTML('<h1>🤝 GA·보험사 제휴 제안</h1><p class="ps-meta">' + todayISO() + ' · 보험 내비게이터</p>' + txt.split('\n').map(function (ln) {
        if (/^■/.test(ln)) return '<h2>' + esc(ln.replace(/^■\s*/, '')) + '</h2>';
        return ln.trim() ? '<p style="margin:2pt 0">' + esc(ln) + '</p>' : '';
      }).join('') + '<p class="ps-foot">※ 이 제안서는 보험 내비게이터에서 생성한 참고 문서입니다. 실제 제휴·정산은 약정 계약과 본인 자격 범위 안에서 진행합니다.</p>');
    });
  }

  /* ⑤ 쇼츠 키트 */
  function discText() { return D.DISCLOSURE; }

  function shortsScript(s) {
    return '🎬 보험 쇼츠 EP' + s.ep + ' — ' + s.title + '\n\n' +
      '[0~3초 훅]\n' + s.hook3s + '\n\n' +
      '[본문 · 3~25초]\n' + s.body.map(function (b, i) { return (i + 1) + ') ' + b; }).join('\n') + '\n\n' +
      '[25~30초 CTA]\n' + s.cta + '\n\n' +
      '[해시태그]\n' + s.hashtags + '\n\n' +
      '[고지]\n' + discText();
  }
  function renderShorts() {
    var tabs = $('#shortsTabs'); if (!tabs) return;
    tabs.innerHTML = D.SHORTS.map(function (s) {
      return '<button type="button" class="shorts-tab' + (s.id === shorts.active ? ' is-on' : '') + '" data-shorts="' + s.id + '">EP' + s.ep + ' · ' + esc(s.title) + '</button>';
    }).join('');
    var s = D.SHORTS.filter(function (x) { return x.id === shorts.active; })[0] || D.SHORTS[0];
    var card = $('#shortsCard');
    card.innerHTML = '<h4>🎬 EP' + s.ep + ' — ' + esc(s.title) + ' <span class="badge">' + esc(catName(s.cat)) + '</span></h4>' +
      '<div class="sc-block t-hook"><span class="lbl">0~3초 훅</span><p>' + esc(s.hook3s) + '</p></div>' +
      '<div class="sc-block"><span class="lbl">본문 · 3~25초</span><ul class="sc-body">' + s.body.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="sc-block t-cta"><span class="lbl">25~30초 CTA · 프로필 상단 링크</span><p>' + esc(s.cta) + '</p></div>' +
      '<div class="sc-block"><span class="lbl">해시태그</span><p>' + esc(s.hashtags) + '</p></div>' +
      '<div class="sc-ops"><button type="button" class="btn btn-primary btn-sm" id="shortsCopy">📋 스크립트 + 고지 복사</button>' +
      '<button type="button" class="btn btn-soft btn-sm" id="shortsToUtm">🔗 이 회차 링크 만들기</button></div>';
    $('#discOut').textContent = discText();

    /* UTM 셀렉트들 */
    var us = $('#utSrc'); if (us && !us.options.length) us.innerHTML = D.UTM_PRESETS.sources.map(function (x) { return '<option value="' + x + '">' + x + '</option>'; }).join('');
    var um = $('#utMedium'); if (um && !um.options.length) um.innerHTML = D.UTM_PRESETS.mediums.map(function (x) { return '<option value="' + x + '">' + x + '</option>'; }).join('');
    var uc = $('#utCat'); if (uc && !uc.options.length) uc.innerHTML = D.CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    if (us && !us.getAttribute('data-init')) { us.setAttribute('data-init', '1'); us.value = 'yt_shorts'; if (um) um.value = 'shorts'; }

    if (!$('#utOut').textContent) $('#utOut').textContent = buildUtm() || '(링크 생성 버튼을 눌러 주세요)';

    /* 저장 링크 표 */
    var tbl = $('#utTable');
    if (!links.list.length) tbl.innerHTML = '<tbody><tr><td style="color:#5a6785">저장된 추적 링크가 없습니다. 위에서 링크를 만들어 저장하세요.</td></tr></tbody>';
    else tbl.innerHTML = '<thead><tr><th>회차</th><th>소스</th><th>카테고리</th><th>링크</th><th>생성일</th><th></th></tr></thead><tbody>' + links.list.map(function (l, i) {
      return '<tr><td>EP' + esc(l.ep || '-') + '</td><td>' + esc(l.src) + '</td><td>' + esc(catName(l.cat)) + '</td><td style="max-width:340px;white-space:normal;word-break:break-all">' + esc(l.url) + '</td><td>' + esc(l.at || '') + '</td>' +
        '<td><button type="button" class="btn btn-soft btn-sm" data-utcopy="' + i + '">복사</button> <button type="button" class="btn btn-soft btn-sm btn-danger-soft" data-utdel="' + i + '">🗑</button></td></tr>';
    }).join('') + '</tbody>';

    /* 유입 감지 */
    var ab = $('#attrBox');
    if (attr && (attr.src || attr.ep || attr.cat)) ab.innerHTML = '📍 <b>이 브라우저에 저장된 유입 경로</b> — src=' + esc(attr.src || '-') + (attr.ep ? ' · ep=' + esc(attr.ep) : '') + (attr.cat ? ' · cat=' + esc(catName(attr.cat)) : '') + ' · 저장 ' + esc(attr.at || '') + ' <span class="micro">(방문 1회 기준 · 개인 식별 정보 없음)</span>';
    else ab.innerHTML = '📍 아직 저장된 유입 경로가 없습니다. 쇼츠 링크(<code>?src=yt_shorts&amp;ep=01&amp;cat=auto</code>)로 들어오면 여기에 자동으로 기록됩니다.';
  }
  function buildUtm() {
    var src = $('#utSrc') ? $('#utSrc').value : 'yt_shorts';
    var ep = $('#utEp') ? $('#utEp').value.trim() : '01';
    var cat = $('#utCat') ? $('#utCat').value : 'auto';
    var med = $('#utMedium') ? $('#utMedium').value : 'shorts';
    var camp = $('#utCampaign') ? $('#utCampaign').value.trim() : ('ins_nav_ep' + ep);
    var q = '?src=' + encodeURIComponent(src) + '&ep=' + encodeURIComponent(ep) + '&cat=' + encodeURIComponent(cat) + '&utm_source=' + encodeURIComponent(src) + '&utm_medium=' + encodeURIComponent(med) + '&utm_campaign=' + encodeURIComponent(camp || ('ins_nav_ep' + ep));
    return D.UTM_PRESETS.base + q;
  }

  function shortsEvents() {
    $('#shortsTabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-shorts]'); if (!b) return;
      shorts.active = b.getAttribute('data-shorts'); save(K.shorts, shorts); renderShorts();
    });
    $('#shortsCard').addEventListener('click', function (e) {
      if (e.target.id === 'shortsCopy') {
        var s = D.SHORTS.filter(function (x) { return x.id === shorts.active; })[0] || D.SHORTS[0];
        copyText(shortsScript(s), 'EP' + s.ep + ' 스크립트 + 고지를 복사했습니다 ✓');
      }
      if (e.target.id === 'shortsToUtm') {
        var s2 = D.SHORTS.filter(function (x) { return x.id === shorts.active; })[0] || D.SHORTS[0];
        $('#utSrc').value = 'yt_shorts'; $('#utEp').value = s2.ep; $('#utCat').value = s2.cat === 'claim' ? 'silson' : s2.cat; $('#utMedium').value = 'shorts'; $('#utCampaign').value = 'ins_nav_ep' + s2.ep;
        var url = buildUtm(); $('#utOut').textContent = url;
        $('#utOut').scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast('EP' + s2.ep + ' 링크를 만들었습니다 — 「링크 생성 · 저장」으로 저장하세요');
      }
    });
    $('#discCopy').addEventListener('click', function () { copyText(discText(), '필수 고지 스니펫을 복사했습니다 ✓'); });
    $('#utBuild').addEventListener('click', function () {
      var url = buildUtm(); $('#utOut').textContent = url;
      var src = $('#utSrc').value, ep = $('#utEp').value.trim(), cat = $('#utCat').value;
      if (!links.list.some(function (l) { return l.url === url; })) { links.list.unshift({ url: url, src: src, ep: ep, cat: cat, at: todayISO() }); save(K.links, links); toast('링크를 저장했습니다'); }
      else toast('이미 저장된 링크입니다');
      renderShorts();
    });
    $('#utCopy').addEventListener('click', function () { if ($('#utOut').textContent.indexOf('링크 생성') >= 0) $('#utBuild').click(); copyText($('#utOut').textContent, '추적 링크를 복사했습니다 ✓'); });
    $('#utTable').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-utcopy')) { var l = links.list[parseInt(b.getAttribute('data-utcopy'), 10)]; if (l) copyText(l.url, '링크를 복사했습니다 ✓'); }
      else if (b.hasAttribute('data-utdel')) { links.list.splice(parseInt(b.getAttribute('data-utdel'), 10), 1); save(K.links, links); renderShorts(); toast('링크를 삭제했습니다'); }
    });
    ['utSrc', 'utMedium', 'utCat'].forEach(function (id) { var el = $('#' + id); if (el) el.addEventListener('change', function () { $('#utOut').textContent = buildUtm(); }); });
    ['utEp', 'utCampaign'].forEach(function (id) { var el = $('#' + id); if (el) el.addEventListener('input', function () { $('#utOut').textContent = buildUtm(); }); });
  }

  /* ⑥ 컴플라이언스 */
  function renderComp() {
    var host = $('#compList'); if (!host) return;
    host.innerHTML = D.COMPLIANCE_CHECKS.map(function (t, i) {
      var on = !!compChecks[i];
      return '<li class="' + (on ? 'is-done' : '') + '"><input type="checkbox" id="comp' + i + '" data-comp="' + i + '"' + (on ? ' checked' : '') + '><label for="comp' + i + '">' + esc(t) + '</label></li>';
    }).join('');
  }
  function compEvents() {
    $('#compList').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-comp]'); if (!cb) return;
      var i = parseInt(cb.getAttribute('data-comp'), 10);
      compChecks[i] = cb.checked; save(K.comp, compChecks);
      cb.closest('li').classList.toggle('is-done', cb.checked);
    });
  }

  /* ═══════════════════════════════════════════════════════════
     초기화 · 이벤트 연결
     ═══════════════════════════════════════════════════════════ */
  function readUrlAttribution() {
    try {
      var q = new URLSearchParams(location.search);
      var src = q.get('src') || q.get('utm_source') || '';
      var ep = q.get('ep') || '';
      var cat = q.get('cat') || '';
      if (!src && !ep && !cat) return;
      attr = { src: src, ep: ep, cat: cat, at: nowStamp() };
      save(K.attr, attr);
      if (cat && CAT_MAP[cat] && cmp.cat !== cat) { cmp.cat = cat; saveCmp(); }
      setTimeout(function () { toast('유입 경로 저장: ' + (src || '-') + (ep ? ' · ep ' + ep : '') + (cat ? ' · ' + catName(cat) : '')); }, 600);
    } catch (e) {}
  }

  function initTabs() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]');
      if (b) { showTab(b.getAttribute('data-tab')); return; }
      var g = e.target.closest('[data-go]');
      if (g) { showTab(g.getAttribute('data-go')); }
    });
    var h = (location.hash || '').replace('#', '');
    showTab(TABS.indexOf(h) >= 0 ? h : 'compare', { noScroll: true });
    window.addEventListener('hashchange', function () {
      var hh = (location.hash || '').replace('#', '');
      if (TABS.indexOf(hh) >= 0 && hh !== curTab) showTab(hh, { noScroll: true });
    });
  }

  function bindSubTabs() {
    $('#leadSubTabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sub]'); if (!b) return;
      showSub(b.getAttribute('data-sub'));
    });
  }

  RENDER.compare = function () { renderCompare(); syncTcoInputs(); };
  RENDER.diagnose = function () { renderDiag(); };
  RENDER.tco = function () { syncTcoInputs(); renderTco(); };
  RENDER.navigator = function () { renderNavForm(); renderFeeChecklist(); if (nav.briefAt && $('#briefCard').innerHTML === '') renderBrief(); };
  RENDER.claim = function () { renderClaim(); };
  RENDER.benchmark = function () { renderBenchmark(); };
  RENDER.ledger = function () { renderLedger(); };
  RENDER.leads = function () { showSub(curSub); };

  function boot() {
    /* 리드 서브탭 초기값 */
    var savedSub = load(K.sub, null);
    if (savedSub && ['kw', 'content', 'pipe', 'partner', 'shorts', 'legal'].indexOf(savedSub) >= 0) curSub = savedSub;

    readUrlAttribution();

    renderCmpForm();
    cmpEvents();

    diagEvents(); diagFormFill(null);
    tcoEvents(); syncTcoInputs();
    navEvents();
    claimEvents();
    ledgerEvents();
    bindSubTabs();
    kwEvents(); contentEvents(); pipeEvents(); partnerEvents(); shortsEvents(); compEvents();

    /* 텍스트 입력 초기값 */
    $('#nvName').value = nav.name || ''; $('#nvAge').value = nav.age || 40; $('#nvBudget').value = nav.budget || 150000;
    $('#nvTime').value = nav.time || ''; $('#nvMemo').value = nav.memo || ''; $('#nvQuestion').value = nav.question || '';
    $('#diagIncome').value = diag.income;

    /* 첫 브리프 미리보기 */
    if (!$('#briefCard').innerHTML) renderBrief();

    initTabs();

    /* 리드 기본 폼 값 */
    leadFillForm(null);
    if (attr && attr.src === 'yt_shorts' && $('#ldSource')) { /* 유입이 쇼츠면 기본 소스 제안 */
      var ys = D.LEAD_SOURCES.indexOf('유튜브쇼츠'); if (ys >= 0) $('#ldSource').value = '유튜브쇼츠';
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
