/* ==========================================================================
   점포승계 1번지 (BizTransfer 1st) v1.0 — app.js
   모든 계산·저장은 이 브라우저 안에서만 동작합니다(외부 전송 0건).
   ========================================================================== */
(function () {
  'use strict';

  var D = window.BT_DATA;
  if (!D) { return; }

  /* ---------- 유틸 ---------- */
  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }
  function num(v, fb) { var n = parseFloat(v); return isFinite(n) ? n : (fb || 0); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function manwon(n) { return fmt(n) + '만 원'; }
  function dfmt(n) { var x = Math.round(Number(n) || 0); return x.toLocaleString('ko-KR'); }
  function pct1(x) { return (Math.round(x * 10) / 10).toLocaleString('ko-KR') + '%'; }
  function icon(id, cls) { id = String(id || '').replace(/^#/, ''); return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function load(key, fb) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; } }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dateKo(s) { if (!s) return '작성일 미지정'; var p = String(s).split('-'); return p.length === 3 ? (p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일') : String(s); }
  function dateTimeKo(iso) { try { var d = new Date(iso); return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); } catch (e) { return ''; } }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function copyText(text, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? (okMsg || '복사했습니다.') : '자동 복사가 안 되었습니다. 문구를 길게 눌러 선택해 복사해 주세요.');
  }

  /* ---------- 탭 ---------- */
  function switchTab(name) {
    var btn = document.querySelector('.tab-btn[data-tab="' + name + '"]');
    if (!btn) return;
    $$('.tab-btn').forEach(function (b) {
      var on = b === btn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-panel') === name);
    });
    var tb = $('tabbar'); if (!tb) return;
    var off = ($('topbar') ? $('topbar').offsetHeight : 60) + 8;
    var y = tb.getBoundingClientRect().top + window.pageYOffset - off;
    if (y > 8) window.scrollTo({ top: y, behavior: 'smooth' });
  }

  function bindNav() {
    $$('.tab-btn').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
    });
    $$('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-goto')); });
    });
    var gt = $('guideToggle');
    if (gt) gt.addEventListener('click', function () {
      var box = $('pgGuideBox');
      var collapsed = box.classList.toggle('collapsed');
      gt.textContent = collapsed ? '펼치기' : '접기';
      gt.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
    var fs = load('bt1st_fs_v1', 0);
    setFs(fs);
    $$('.fs-group button').forEach(function (b) {
      b.addEventListener('click', function () { var v = Number(b.getAttribute('data-fs')) || 0; setFs(v); save('bt1st_fs_v1', v); });
    });
  }
  function setFs(v) {
    v = clamp(Number(v) || 0, 0, 2);
    document.documentElement.setAttribute('data-fs', String(v));
    $$('.fs-group button').forEach(function (b) {
      var on = Number(b.getAttribute('data-fs')) === v;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- SVG 막대 차트 ---------- */
  var chartSeq = 0;
  function hbarSvg(rows, opt) {
    opt = opt || {};
    var seq = ++chartSeq;
    var W = 560, rowH = opt.rowH || 54, top = opt.top || 10, labelW = opt.labelW || 94;
    var barX = labelW + 8, barW = opt.barW || 256, valX = W - 2;
    var H = top * 2 + rows.length * rowH;
    var max = opt.max || Math.max.apply(null, rows.map(function (r) { return r.value; })) || 1;
    var defs = '<defs>';
    rows.forEach(function (r, i) {
      var g = r.grad || ['#818cf8', '#4338ca'];
      defs += '<linearGradient id="hgc' + seq + '_' + i + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + g[0] + '"/><stop offset="1" stop-color="' + g[1] + '"/></linearGradient>';
    });
    defs += '</defs>';
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.aria || '막대 그래프') + '" xmlns="http://www.w3.org/2000/svg" font-family="inherit">' + defs;
    rows.forEach(function (r, i) {
      var y = top + i * rowH, cy = y + rowH / 2;
      var ratio = clamp(r.value / max, 0, 1);
      var bw = r.value > 0 ? Math.max(7, barW * ratio) : 0;
      out += '<text x="0" y="' + (cy - 2) + '" font-size="13" font-weight="800" fill="#3a3962">' + esc(r.label) + '</text>';
      if (r.sub) out += '<text x="0" y="' + (cy + 13) + '" font-size="10.5" font-weight="700" fill="#8a89a8">' + esc(r.sub) + '</text>';
      out += '<rect x="' + barX + '" y="' + (cy - 11) + '" width="' + barW + '" height="22" rx="11" fill="#eef2ff"/>';
      if (bw > 0) out += '<rect x="' + barX + '" y="' + (cy - 11) + '" width="' + bw.toFixed(1) + '" height="22" rx="11" fill="url(#hgc' + seq + '_' + i + ')"/>';
      out += '<text x="' + valX + '" y="' + (cy + 4.5) + '" text-anchor="end" font-size="12.5" font-weight="900" fill="' + (r.highlight ? '#4338ca' : '#1a1a3d') + '">' + esc(r.txt) + '</text>';
    });
    out += '</svg>';
    return out;
  }

  /* ============================================================ 홈 ============================================================ */
  var KPIS = [
    { a: '#4338ca', b: '#818cf8', small: '2025년 폐업 사업자', big: '97.6', unit: '만 곳', p: '전년 100.8만 곳보다 3.2만 감소 · 폐업률 8.64%' },
    { a: '#7c3aed', b: '#c084fc', small: '양도·양수로 폐업', big: '3.5', unit: '만 곳', p: '3.6% · 2021년 5.8%에서 4년 연속 감소' },
    { a: '#f43f5e', b: '#fb7185', small: '권리금 회수율', big: '31.5', unit: '%', p: '창업 1,337만 → 폐업 422만 원' },
    { a: '#f59e0b', b: '#fcd34d', small: '폐업 결심 → 말소', big: '7.7', unit: '개월', p: '지연 1위: 새 인수자 물색 30.6%' },
    { a: '#0d9488', b: '#5eead4', small: '평균 폐업 비용', big: '1,286', unit: '만 원', p: '점포 정리 559만 · 외상 221만' },
    { a: '#0284c7', b: '#7dd3fc', small: '평균 부채 (68.5%)', big: '8,531', unit: '만 원', p: '빚을 안고 문을 닫는 소상공인' }
  ];

  function initHome() {
    var F = D.facts;
    $('dashKpis').innerHTML = KPIS.map(function (k) {
      return '<div class="kpi" style="--kc1:' + k.a + ';--kc2:' + k.b + '"><small>' + esc(k.small) + '</small><b>' + esc(k.big) + '<em>' + esc(k.unit) + '</em></b><p>' + esc(k.p) + '</p></div>';
    }).join('');

    $('closureChart').innerHTML = hbarSvg([
      { label: '사업 부진', value: F.stunted2025, txt: '49.2만 곳 · 50.4%', grad: ['#fbbf24', '#f59e0b'] },
      { label: '양도·양수', value: F.transfer2025, txt: '3.5만 곳 · 3.6%', grad: ['#818cf8', '#4338ca'], highlight: true },
      { label: '기타', value: 436000, txt: '43.6만 곳 · 44.6%', grad: ['#cbd5e1', '#94a3b8'] }
    ], { aria: '2025년 폐업 사유: 사업 부진 50.4%, 양도·양수 3.6%, 기타 44.6%', max: F.stunted2025 });

    $('recoveryChart').innerHTML = hbarSvg([
      { label: '창업 권리금', value: F.recoveryPaid, txt: '1,337만 원', grad: ['#fb7185', '#f43f5e'] },
      { label: '폐업 회수', value: F.recoveryGot, txt: '422만 원 · 31.5%', grad: ['#5eead4', '#0d9488'] },
      { label: '사라진 돈', value: F.recoveryLost, txt: '915만 원', grad: ['#cbd5e1', '#94a3b8'] }
    ], { aria: '창업 권리금 1,337만 원 중 폐업 시 422만 원만 회수, 915만 원 손실', max: F.recoveryPaid });

    $('homeInsights').innerHTML =
      '<div class="insight"><b>양도·양수는 4년 연속 줄었습니다</b><p>2021년 5.1만 곳(5.8%) → 2025년 3.5만 곳(3.6%). 폐업은 늘고 양도는 줄었습니다 — 미리 준비할수록 유리합니다.</p></div>' +
      '<div class="insight amber"><b>늦게 결정할수록 0원에 가깝습니다</b><p>폐업자의 64.4%는 매출이 40% 이상 빠진 뒤에야 결심했습니다. 인수 희망자는 그 줄어든 매출을 기준으로 값을 제시합니다.</p></div>' +
      '<div class="insight teal"><b>권리금은 기타소득 — 실효 원천징수 8.8%</b><p>필요경비 60%를 인정받아 받은 금액의 8.8%를 지급자가 원천징수합니다(소득세법 제21조·시행령 제87조).</p></div>';

    renderSteps($('homeSteps'));
  }

  function renderSteps(root) {
    if (!root) return;
    root.innerHTML = D.steps.map(function (s) { return '<li><b>' + esc(s.t) + '</b><span>' + esc(s.d) + '</span></li>'; }).join('');
  }

  /* ============================================================ 가치평가 ============================================================ */
  var V_KEYS = ['vIndustry', 'vProfit', 'vRevenue', 'vMultiple', 'vLoyalty', 'vFacility', 'vYears', 'vInventory', 'vFloor', 'vOldPremium', 'vDeposit', 'vRent', 'vEvidence', 'vLease', 'vOps', 'vTrend', 'vSellCost', 'vCleanup'];
  var V_PRESETS = {
    cafe:     { industry: 'cafe',    profit: 200, revenue: 2000, loyalty: 50, facility: 3000, years: 2,   inventory: 300, floor: 0,   oldPremium: 1337, deposit: 3000, rent: 200, evidence: 'part', lease: 'normal', ops: 'mixed',  trend: 'flat', sellCost: 0, cleanup: 559 },
    food:     { industry: 'food',    profit: 350, revenue: 3500, loyalty: 60, facility: 5000, years: 3,   inventory: 400, floor: 0,   oldPremium: 2500, deposit: 4000, rent: 300, evidence: 'full', lease: 'stable', ops: 'owner',  trend: 'flat', sellCost: 0, cleanup: 700 },
    unmanned: { industry: 'retail',  profit: 150, revenue: 900,  loyalty: 30, facility: 2500, years: 1.5, inventory: 500, floor: 0,   oldPremium: 2000, deposit: 2000, rent: 150, evidence: 'full', lease: 'normal', ops: 'system', trend: 'up',   sellCost: 0, cleanup: 500 },
    crisis:   { industry: 'food',    profit: -30, revenue: 900,  loyalty: 15, facility: 1500, years: 4,   inventory: 100, floor: 0,   oldPremium: 1337, deposit: 3000, rent: 200, evidence: 'verbal', lease: 'weak', ops: 'owner', trend: 'down', sellCost: 0, cleanup: 559 }
  };

  function initValuation() {
    $('vIndustry').innerHTML = D.industries.map(function (i) { return '<option value="' + i.id + '">' + esc(i.name) + '</option>'; }).join('');
    $('vEvidence').innerHTML = D.corrections.evidence.map(function (c) { return '<option value="' + c.v + '">' + esc(c.label) + ' ×' + c.f.toFixed(2) + '</option>'; }).join('');
    $('vLease').innerHTML = D.corrections.lease.map(function (c) { return '<option value="' + c.v + '">' + esc(c.label) + ' ×' + c.f.toFixed(2) + '</option>'; }).join('');
    $('vOps').innerHTML = D.corrections.ops.map(function (c) { return '<option value="' + c.v + '">' + esc(c.label) + ' ×' + c.f.toFixed(2) + '</option>'; }).join('');
    $('vTrend').innerHTML = D.corrections.trend.map(function (c) { return '<option value="' + c.v + '">' + esc(c.label) + ' ×' + c.f.toFixed(2) + '</option>'; }).join('');
    $('vEvidence').value = 'part'; $('vLease').value = 'normal'; $('vOps').value = 'mixed'; $('vTrend').value = 'flat';

    V_KEYS.forEach(function (id) {
      var e = $(id); if (!e) return;
      e.addEventListener('input', onVInput);
      e.addEventListener('change', onVInput);
    });
    $('vIndustry').addEventListener('change', function () { applyIndustry(true); renderVal(); });
    $('vLoyalty').addEventListener('input', function () { $('vLoyaltyOut').textContent = $('vLoyalty').value; });
    $('btnKrApply').addEventListener('click', function () {
      var ind = currentIndustry();
      if (ind.krMonths) { $('vMultiple').value = ind.krMonths; renderVal(); toast('국내 실매물 회수기간 중앙값 ' + ind.krMonths + '개월을 적용했습니다.'); }
    });
    $$('[data-vpreset]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-vpreset]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        applyVPreset(b.getAttribute('data-vpreset'));
      });
    });
    $('btnValReset').addEventListener('click', function () {
      $$('[data-vpreset]').forEach(function (x) { x.classList.remove('on'); });
      applyVPreset('cafe');
    });
    $('btnValToTeaser').addEventListener('click', valToTeaser);

    applyIndustry(true);
    renderVal();
  }

  function onVInput() {
    $('vLoyaltyOut').textContent = $('vLoyalty').value;
    renderVal();
  }

  function currentIndustry() {
    var id = $('vIndustry').value;
    for (var i = 0; i < D.industries.length; i++) { if (D.industries[i].id === id) return D.industries[i]; }
    return D.industries[D.industries.length - 1];
  }

  function applyIndustry(resetMultiple) {
    var ind = currentIndustry();
    if (resetMultiple) $('vMultiple').value = ind.months;
    var note = '북미 SDE ' + ind.sde.toFixed(2) + '배(연) = 월 ' + ind.months + '개월' + (ind.naCount ? ' · 표본 ' + ind.naCount.toLocaleString() + '건' : '');
    if (ind.krNote) note += ' · ' + ind.krNote;
    $('vMultipleNote').textContent = note;
    $('btnKrApply').hidden = !ind.krMonths;
    if (ind.krMonths) $('btnKrApply').textContent = '국내 실매물 회수기간 ' + ind.krMonths + '개월 적용';
  }

  function applyVPreset(k) {
    var p = V_PRESETS[k] || V_PRESETS.cafe;
    $('vIndustry').value = p.industry;
    applyIndustry(true);
    $('vProfit').value = p.profit; $('vRevenue').value = p.revenue;
    $('vLoyalty').value = p.loyalty; $('vLoyaltyOut').textContent = p.loyalty;
    $('vFacility').value = p.facility; $('vYears').value = p.years;
    $('vInventory').value = p.inventory; $('vFloor').value = p.floor;
    $('vOldPremium').value = p.oldPremium; $('vDeposit').value = p.deposit; $('vRent').value = p.rent;
    $('vEvidence').value = p.evidence; $('vLease').value = p.lease; $('vOps').value = p.ops; $('vTrend').value = p.trend;
    $('vSellCost').value = p.sellCost; $('vCleanup').value = p.cleanup;
    renderVal();
  }

  function getV() {
    return {
      industry: $('vIndustry').value,
      profit: num($('vProfit').value, 0), revenue: num($('vRevenue').value, 0),
      multiple: num($('vMultiple').value, 0), loyalty: num($('vLoyalty').value, 50),
      facility: num($('vFacility').value, 0), years: num($('vYears').value, 0),
      inventory: num($('vInventory').value, 0), floor: num($('vFloor').value, 0),
      oldPremium: num($('vOldPremium').value, 0), deposit: num($('vDeposit').value, 0), rent: num($('vRent').value, 0),
      evidence: $('vEvidence').value, lease: $('vLease').value, ops: $('vOps').value, trend: $('vTrend').value,
      sellCost: num($('vSellCost').value, 0), cleanup: num($('vCleanup').value, 0)
    };
  }
  function factorOf(key, val) {
    var arr = D.corrections[key]; for (var i = 0; i < arr.length; i++) { if (arr[i].v === val) return arr[i].f; }
    return 1;
  }
  function calcV(v) {
    var ev = factorOf('evidence', v.evidence), le = factorOf('lease', v.lease), op = factorOf('ops', v.ops), tr = factorOf('trend', v.trend);
    var loy = 0.90 + 0.20 * clamp(v.loyalty, 0, 100) / 100;
    var factor = ev * le * op * tr * loy;
    var mult = Math.max(0, v.multiple);
    var goodwill = Math.max(0, v.profit) * mult * factor;
    var years = Math.max(0, v.years);
    var resRate = years <= 0 ? 1 : Math.max(0.10, 1 - years / 5);
    var facVal = Math.max(0, v.facility) * resRate;
    var inv = Math.max(0, v.inventory), floor = Math.max(0, v.floor);
    var total = goodwill + facVal + inv + floor;
    return { factor: factor, loy: loy, mult: mult, goodwill: goodwill, resRate: resRate, facVal: facVal, inv: inv, floor: floor, total: total, low: total * 0.85, high: total * 1.15 };
  }

  function renderVal() {
    var v = getV();
    var c = calcV(v);
    var total = Math.round(c.total), low = Math.round(c.low), high = Math.round(c.high);
    $('valHero').innerHTML =
      '<small>기준 적정 인수·양도가치 (만 원)</small>' +
      '<b>' + fmt(total) + '<em>만 원</em></b>' +
      '<p>월 순익 ' + fmt(v.profit) + '만 원 × ' + (Math.round(c.mult * 10) / 10) + '개월 × 보정계수 ' + c.factor.toFixed(2) + ' + 시설 잔존 ' + fmt(c.facVal) + '만 · 재고 ' + fmt(c.inv) + '만</p>';

    $('valRange').innerHTML =
      '<div class="range-chip"><small>보수 (−15%)</small><b>' + fmt(low) + '만</b></div>' +
      '<div class="range-chip base"><small>기준</small><b>' + fmt(total) + '만</b></div>' +
      '<div class="range-chip"><small>공격 (+15%)</small><b>' + fmt(high) + '만</b></div>';

    var parts = [
      { cls: 'b1', label: '영업권', val: Math.round(c.goodwill), note: '순익 × ' + (Math.round(c.mult * 10) / 10) + '개월 × ' + c.factor.toFixed(2) },
      { cls: 'b2', label: '시설 잔존', val: Math.round(c.facVal), note: '투자 × 잔존율 ' + Math.round(c.resRate * 100) + '%' },
      { cls: 'b3', label: '재고·집기', val: Math.round(c.inv), note: '실사 확인 기준' },
      { cls: 'b4', label: '바닥·입지', val: Math.round(c.floor), note: '입력값' }
    ];
    $('valBreak').innerHTML = parts.map(function (p) {
      var w = total > 0 ? Math.max(p.val > 0 ? 3 : 0, Math.round(p.val / total * 100)) : 0;
      return '<div class="break-row ' + p.cls + '"><span class="bl">' + esc(p.label) + '</span><span class="bar"><i style="width:' + w + '%"></i></span><span class="bv">' + fmt(p.val) + '만 원</span></div>';
    }).join('');

    // 회수율 비교 차트
    var old = Math.max(0, v.oldPremium);
    var maxBar = Math.max(old, total, 422, 1);
    $('valCompareSvg').innerHTML = hbarSvg([
      { label: '창업 권리금', value: old, txt: fmt(old) + '만 원', grad: ['#fb7185', '#f43f5e'] },
      { label: '평균 폐업 회수', sub: '실태조사 31.5%', value: 422, txt: '422만 원', grad: ['#cbd5e1', '#94a3b8'] },
      { label: '내 예상 회수', value: total, sub: old > 0 ? (total >= old ? '창업 권리금 이상' : '창업 권리금 미만') : '', txt: fmt(total) + '만 원', grad: ['#818cf8', '#4338ca'], highlight: true }
    ], { max: maxBar, aria: '창업 권리금 ' + fmt(old) + '만 원, 평균 폐업 회수 422만 원, 내 예상 회수 ' + fmt(total) + '만 원 비교', rowH: 50 });

    var recPct = old > 0 ? total / old * 100 : null;
    var invBase = old + Math.max(0, v.facility);
    var invPct = invBase > 0 ? total / invBase * 100 : null;
    $('valRecovery').innerHTML =
      '<div class="rec-chip' + (recPct != null && recPct >= 100 ? ' hi' : '') + '"><small>권리금 회수율</small><b>' + (recPct == null ? '—' : fmt(recPct) + '%') + '</b><p>예상 양도가 ÷ 창업 권리금</p></div>' +
      '<div class="rec-chip' + (invPct != null && invPct >= 100 ? ' hi' : '') + '"><small>창업 총투자 대비</small><b>' + (invPct == null ? '—' : fmt(invPct) + '%') + '</b><p>예상 양도가 ÷ (권리금 + 시설투자)</p></div>';

    // 양도 vs 폐업
    var transferNet = total - Math.max(0, v.sellCost);
    var closeNet = -Math.max(0, v.cleanup);
    var diff = transferNet - closeNet;
    $('valClose').innerHTML =
      '<h3>지금 양도하면 vs 폐업하면 (보증금 제외)</h3>' +
      '<div class="vs-grid">' +
      '<div class="vs-chip window' + (diff >= 0 ? ' win' : '') + '"><small>양도하면</small><b>' + (transferNet >= 0 ? '+' : '−') + fmt(Math.abs(transferNet)) + '만</b></div>' +
      '<div class="vs-chip"><small>폐업하면</small><b>−' + fmt(Math.abs(closeNet)) + '만</b></div>' +
      '<div class="vs-chip' + (diff >= 0 ? ' win' : '') + '"><small>' + (diff >= 0 ? '양도가 유리' : '다시 확인') + '</small><b>' + (diff >= 0 ? '+' : '−') + fmt(Math.abs(diff)) + '만</b></div>' +
      '</div>' +
      '<p>' + (diff >= 0
        ? '지금 양도하면 폐업보다 약 <b>' + fmt(diff) + '만 원</b> 더 남습니다. 폐업 정리비는 평균 559만 원(중기부 2026-06).'
        : '양도 비용이 폐업 정리비보다 큽니다 — 수수료·정리비 입력값을 다시 확인하세요.') + '</p>';

    // 참고 메모
    var notes = [];
    if (v.profit <= 0) notes.push({ ic: '#ic-warn', t: '월 순익이 0 이하 — 영업권 가치는 0으로 계산했습니다. 시설 잔존·재고·바닥 권리 중심으로 협상하세요.' });
    if (yearsCapped(v.years)) notes.push({ ic: '#ic-info', t: '시설 경과 5년 이상 — 잔존율 하한 10%를 적용했습니다.' });
    if (!(v.evidence === 'full' && v.lease === 'stable' && v.ops === 'system' && v.trend === 'up')) notes.push({ ic: '#ic-spark', t: '매출 증빙·임대차 동의·운영 매뉴얼·상승 추세를 모두 갖추면 보정계수가 최대 약 1.61배까지 올라갑니다(단골 100=×1.10 포함).' });
    if (old > 0 && total >= old) notes.push({ ic: '#ic-scale', t: '예상 회수가 창업 권리금 이상이지만, 정부 실태조사 평균 회수율은 31.5%(1,337만→422만 원)였습니다. 매출 증빙과 실사로 가격을 뒷받침하세요.' });
    if (old > 0 && total < old) notes.push({ ic: '#ic-scale', t: '예상 회수가 창업 권리금보다 낮습니다 — 시설·영업권 자료를 보강하거나 폐업 비용(정리비)과 비교해 보세요.' });
    if (v.deposit > 0) notes.push({ ic: '#ic-key', t: '보증금 ' + fmt(v.deposit) + '만 원은 임대차 승계 시 반환 청구권이 함께 넘어갑니다 — 양도가와 별도로 승계·정산 조건을 적으세요.' });
    notes.push({ ic: '#ic-info', t: '이 추정은 입력값과 공개 배수에 기반한 참고값이며 감정평가·법률·세무 자문이 아닙니다.' });
    $('valNotes').innerHTML = notes.map(function (n) { return '<div class="note-item">' + icon(n.ic) + '<span>' + esc(n.t) + '</span></div>'; }).join('');
  }
  function yearsCapped(y) { return Math.max(0, y) >= 5; }

  function valToTeaser() {
    var v = getV(); var c = calcV(v); var ind = currentIndustry();
    if (ind.id !== 'all') $('tIndustry').value = ind.id;
    $('tProfit').value = Math.round(v.profit);
    $('tRevenue').value = Math.round(v.revenue);
    $('tDeposit').value = Math.round(v.deposit);
    $('tRent').value = Math.round(v.rent);
    $('tPremium').value = Math.round(c.total);
    onTeaserChange();
    switchTab('teaser');
    toast('가치평가 결과를 티저에 반영했습니다. 지역·강점을 다듬어 보세요.');
  }

  /* ============================================================ 익명 티저 ============================================================ */
  var TEASER_KEYS = ['tIndustry', 'tRegion', 'tArea', 'tPos', 'tYears', 'tMonths', 'tSize', 'tStaff', 'tRevenue', 'tProfit', 'tDeposit', 'tRent', 'tMaint', 'tPremium', 'tReason', 'tTakeover', 'tVerify', 'tRefund', 'tNote'];
  var T_DEFAULTS = {
    tIndustry: 'cafe', tRegion: '경북', tArea: '포항 흥해권', tPos: '1층 로드샵', tYears: 6, tMonths: 4, tSize: 25, tStaff: 1,
    tRevenue: 2000, tProfit: 200, tDeposit: 3000, tRent: 200, tMaint: 30, tPremium: 7500, tReason: '개인 사정', tTakeover: 2,
    tVerify: 'pos', tRefund: '협의 후 결정', tNote: '', tRange: true, tNego: false
  };
  var T_DEFAULT_STRENGTHS = ['regulars', 'delivery', 'lowRent', 'reviews'];
  var teaserId = null;
  var currentTeaser = { text: '', html: '' };

  var ANON_PATTERNS = [
    { label: '전화번호', re: /0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}/g },
    { label: '사업자등록번호', re: /\d{2,3}[-.\s]\d{2}[-.\s]\d{5}/g },
    { label: '이메일', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
    { label: '도로명 주소', re: /[가-힣A-Za-z0-9]+(?:로|길)\s*\d+(?:-\d+)?/g }
  ];
  function anonClean(s) {
    var found = [];
    s = String(s == null ? '' : s);
    ANON_PATTERNS.forEach(function (p) {
      p.re.lastIndex = 0;
      if (p.re.test(s)) { if (found.indexOf(p.label) < 0) found.push(p.label); }
      p.re.lastIndex = 0;
      s = s.replace(p.re, '○○');
    });
    return { text: s, found: found };
  }

  function newTeaserId() {
    var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out = '';
    for (var i = 0; i < 4; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return 'BT-' + out;
  }

  function initTeaser() {
    $('tIndustry').innerHTML = D.industries.filter(function (i) { return i.id !== 'all'; }).map(function (i) { return '<option value="' + i.id + '">' + esc(i.name) + '</option>'; }).join('');
    $('tRegion').innerHTML = D.regions.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('');
    $('tReason').innerHTML = D.reasons.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('');
    $('tVerify').innerHTML = D.verifyLevels.map(function (v) { return '<option value="' + v.v + '">' + esc(v.label) + '</option>'; }).join('');
    $('tRefund').innerHTML = D.refundTerms.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('');
    $('tStrengthBox').innerHTML = D.strengths.map(function (s) {
      return '<label class="chk-chip" data-sid="' + s.id + '"><input type="checkbox" value="' + s.id + '"><span>' + esc(s.label) + '</span></label>';
    }).join('');

    teaserId = newTeaserId();
    applyTeaserForm(T_DEFAULTS, T_DEFAULT_STRENGTHS);

    var savedForm = load('bt1st_teaser_v1', null);
    if (savedForm && savedForm.id) { teaserId = savedForm.id; applyTeaserForm(savedForm.form || T_DEFAULTS, savedForm.strengths || []); }
    else { save('bt1st_teaser_v1', { id: teaserId, form: readTeaserForm(), strengths: readStrengths() }); }

    TEASER_KEYS.concat(['tRange', 'tNego']).forEach(function (id) {
      var e = $(id); if (!e) return;
      e.addEventListener('input', onTeaserChange);
      e.addEventListener('change', onTeaserChange);
    });
    $('tStrengthBox').addEventListener('change', function (e) {
      var cb = e.target; if (!cb || cb.type !== 'checkbox') return;
      var checked = $$('#tStrengthBox input:checked');
      if (checked.length > 5) { cb.checked = false; toast('강점은 최대 5개까지 고를 수 있습니다.'); }
      syncStrengthChips();
      onTeaserChange();
    });
    $('btnTeaserCopy').addEventListener('click', function () { copyText(currentTeaser.text, '티저 문구를 복사했습니다.'); });
    $('btnTeaserPrint').addEventListener('click', printTeaser);
    $('btnTeaserSave').addEventListener('click', saveTeaser);
    $('btnTeaserReset').addEventListener('click', function () {
      teaserId = newTeaserId();
      applyTeaserForm(T_DEFAULTS, T_DEFAULT_STRENGTHS);
      onTeaserChange();
      toast('티저 입력을 초기화했습니다.');
    });
    $('teaserList').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-act]') : null; if (!b) return;
      var act = b.getAttribute('data-act'), id = b.getAttribute('data-id');
      var list = load('bt1st_teasers_v1', []);
      if (act === 'load') {
        var item = null; for (var i = 0; i < list.length; i++) { if (list[i].id === id) item = list[i]; }
        if (item) { teaserId = item.id; applyTeaserForm(item.form || T_DEFAULTS, item.strengths || []); onTeaserChange(); toast('저장한 티저를 불러왔습니다.'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      } else if (act === 'del') {
        list = list.filter(function (x) { return x.id !== id; });
        save('bt1st_teasers_v1', list); renderTeaserList(); toast('저장한 티저를 삭제했습니다.');
      }
    });

    renderTeaserList();
    renderTeaser();
  }

  function applyTeaserForm(form, strengths) {
    TEASER_KEYS.concat(['tRange', 'tNego']).forEach(function (id) {
      var e = $(id); if (!e) return;
      var v = form[id];
      if (v === undefined || v === null) v = T_DEFAULTS[id];
      if (e.type === 'checkbox') e.checked = !!v; else e.value = v;
    });
    var set = strengths || [];
    $$('#tStrengthBox input').forEach(function (cb) { cb.checked = set.indexOf(cb.value) >= 0; });
    syncStrengthChips();
  }
  function syncStrengthChips() {
    $$('#tStrengthBox .chk-chip').forEach(function (l) {
      var cb = l.querySelector('input');
      l.classList.toggle('on', !!(cb && cb.checked));
    });
  }
  function readTeaserForm() {
    var out = {};
    TEASER_KEYS.concat(['tRange', 'tNego']).forEach(function (id) {
      var e = $(id); if (!e) return;
      out[id] = (e.type === 'checkbox') ? e.checked : e.value;
    });
    return out;
  }
  function readStrengths() { return $$('#tStrengthBox input:checked').map(function (c) { return c.value; }); }

  function onTeaserChange() {
    syncStrengthChips();
    save('bt1st_teaser_v1', { id: teaserId, form: readTeaserForm(), strengths: readStrengths() });
    renderTeaser();
  }

  function rangeText(v) {
    v = Math.max(0, Number(v) || 0);
    if (v >= 1000) { var lo = Math.round(v * 0.9 / 100) * 100, hi = Math.round(v * 1.1 / 100) * 100; return fmt(lo) + '~' + fmt(hi) + '만 원'; }
    if (v >= 100) { var lo2 = Math.round(v * 0.9 / 10) * 10, hi2 = Math.round(v * 1.1 / 10) * 10; return fmt(lo2) + '~' + fmt(hi2) + '만 원'; }
    return fmt(Math.round(v)) + '만 원';
  }
  function moneyOrRange(v, useRange) { return useRange && v >= 100 ? rangeText(v) : manwon(v); }
  function signedManwon(v) { v = Number(v) || 0; return (v < 0 ? '−' : '') + fmt(Math.abs(v)) + '만 원'; }
  function profitRangeText(p, useRange) {
    p = Number(p) || 0;
    if (!useRange || Math.abs(p) < 100 || p < 0) return signedManwon(p);
    var lo = Math.round(p * 0.9 / 10) * 10, hi = Math.round(p * 1.1 / 10) * 10;
    return fmt(lo) + '~' + fmt(hi) + '만 원';
  }

  function teaserModel() {
    var f = readTeaserForm();
    var strengths = readStrengths().map(function (id) {
      for (var i = 0; i < D.strengths.length; i++) if (D.strengths[i].id === id) return D.strengths[i].label;
      return '';
    }).filter(Boolean);
    var ind = null, inds = D.industries;
    for (var i = 0; i < inds.length; i++) if (inds[i].id === f.tIndustry) ind = inds[i];
    if (!ind) ind = inds[0];
    var verify = D.verifyLevels.filter(function (x) { return x.v === f.tVerify; })[0] || D.verifyLevels[0];

    var areaC = anonClean(f.tArea), noteC = anonClean(f.tNote);
    var found = areaC.found.concat(noteC.found.filter(function (x) { return areaC.found.indexOf(x) < 0; }));
    var area = areaC.text.replace(/\s+/g, ' ').trim();
    var note = noteC.text.trim();
    var region = f.tRegion;

    var years = Math.max(0, Math.round(num(f.tYears, 0))), months = clamp(Math.round(num(f.tMonths, 0)), 0, 11);
    var size = Math.max(0, num(f.tSize, 0)), staff = Math.max(0, Math.round(num(f.tStaff, 0)));
    var revenue = num(f.tRevenue, 0), profit = num(f.tProfit, 0), premium = Math.max(0, num(f.tPremium, 0));
    var deposit = Math.max(0, num(f.tDeposit, 0)), rent = Math.max(0, num(f.tRent, 0)), maint = Math.max(0, num(f.tMaint, 0));
    var takeover = Math.max(0, Math.round(num(f.tTakeover, 0)));
    var useRange = !!f.tRange, nego = !!f.tNego;
    var reason = f.tReason || '비공개';

    var loc = region + (area ? ' ' + area : '');
    var period = (years > 0 || months > 0) ? (years + '년' + (months > 0 ? ' ' + months + '개월' : '')) : '1년 미만';
    var staffTxt = staff > 0 ? '직원 ' + staff + '명' : '1인 운영';
    var sizeTxt = (size > 0 ? '약 ' + size + '평' : '면적 미공개') + ' · ' + (f.tPos || '1층');
    var depositTxt = '보증금 ' + fmt(deposit) + '만 · 월세 ' + fmt(rent) + '만' + (maint > 0 ? ' · 관리비 ' + fmt(maint) + '만' : '');
    var verifyCls = verify.v === 'nts' ? 'green' : (verify.v === 'pos' ? 'gold' : '');
    var verifyTxt = verify.v === 'nts' ? '매출 검증 · 국세청 신고 확인' : (verify.v === 'pos' ? '매출 검증 · POS·통장 대조' : '매출 검증 · 미검증');
    var premiumTxt = fmt(premium) + '만 원' + (nego ? ' (협의 가능)' : '');

    return {
      id: teaserId, f: f, found: found,
      industryName: ind.name, loc: loc, period: period, sizeTxt: sizeTxt, staffTxt: staffTxt,
      revenue: revenue, profit: profit, premium: premium, depositTxt: depositTxt,
      revenueTxt: moneyOrRange(revenue, useRange), profitTxt: profitRangeText(profit, useRange),
      premiumTxt: premiumTxt, nego: nego, reason: reason, takeover: takeover,
      verifyTxt: verifyTxt, verifyCls: verifyCls, refund: f.tRefund, note: note, strengths: strengths,
      useRange: useRange, staff: staff, size: size, years: years, months: months
    };
  }

  function renderTeaser() {
    var m = teaserModel();
    var revTxt = m.revenueTxt;
    var profTxt = m.profitTxt;

    var chips = m.strengths.map(function (s) { return '<span class="tchip">' + esc(s) + '</span>'; }).join('');
    if (m.takeover > 0) chips += '<span class="tchip">인수인계 ' + m.takeover + '주</span>';

    var meta = [];
    meta.push('<div><b>운영 기간</b>' + esc(m.period) + '</div>');
    meta.push('<div><b>매장</b>' + esc(m.sizeTxt) + ' · ' + esc(m.staffTxt) + '</div>');
    meta.push('<div><b>보증금·월세</b>' + esc(m.depositTxt) + '</div>');
    meta.push('<div><b>인계 사유</b>' + esc(m.reason === '비공개' ? '비공개' : m.reason) + '</div>');
    meta.push('<div><b>인수인계</b>' + (m.takeover > 0 ? m.takeover + '주 현장·전화 지원' : '협의') + '</div>');
    meta.push('<div><b>계약금</b>' + esc(m.refund) + '</div>');

    var html =
      '<div class="teaser-top">' +
        '<div class="teaser-badges"><span class="tbadge">익명 티저 ' + esc(m.id) + '</span><span class="tbadge ' + m.verifyCls + '">' + esc(m.verifyTxt) + '</span>' +
        (m.nego ? '<span class="tbadge rose">가격 협의 가능</span>' : '') + '</div>' +
        '<h3>' + esc(m.loc) + ' · ' + esc(m.industryName) + '</h3>' +
        '<p>상호·주소·연락처 비공개 · 비밀유지서약(NDA) 후 상세 공개</p>' +
      '</div>' +
      '<div class="teaser-stats">' +
        '<div class="tstat"><small>월매출</small><b>' + esc(revTxt) + '</b></div>' +
        '<div class="tstat"><small>월순익</small><b class="profit">' + esc(profTxt) + '</b></div>' +
        '<div class="tstat"><small>희망 권리금</small><b class="price">' + esc(fmt(m.premium) + '만 원' + (m.nego ? ' · 협의' : '')) + '</b></div>' +
      '</div>' +
      '<div class="teaser-body">' +
        '<h4>강점</h4><div class="teaser-chips">' + (chips || '<span class="tchip">강점 미선택</span>') + '</div>' +
        '<h4>매물 정보</h4><div class="teaser-meta">' + meta.join('') + '</div>' +
        (m.note ? '<p class="teaser-note">“' + esc(m.note) + '”</p>' : '') +
        '<p class="teaser-note">상호·주소 등 식별 정보는 비공개이며, 실사 전 비밀유지서약(NDA) 후 공개합니다.</p>' +
      '</div>' +
      '<div class="teaser-foot">익명 티저 · 점포승계 1번지 (BizTransfer 1st) · 상호·주소·연락처 미기재 · 참고용</div>';

    $('teaserCard').innerHTML = html;

    // 문구 텍스트
    var lines = [];
    lines.push('[익명 매물 티저 · ' + m.id + ']');
    lines.push('■ 업종: ' + m.industryName);
    lines.push('■ 지역: ' + m.loc);
    lines.push('■ 운영 기간: ' + m.period);
    lines.push('■ 매장: ' + m.sizeTxt + ' · ' + m.staffTxt);
    lines.push('■ 월매출: ' + revTxt + ' / 월순익: ' + profTxt);
    lines.push('■ 희망 권리금: ' + m.premiumTxt);
    lines.push('■ 보증금·월세: ' + m.depositTxt);
    lines.push('■ 인계 사유: ' + (m.reason === '비공개' ? '비공개' : m.reason));
    lines.push('■ 강점: ' + (m.strengths.length ? m.strengths.join(' · ') : '미기재'));
    lines.push('■ 인수인계: ' + (m.takeover > 0 ? m.takeover + '주 현장·전화 지원' : '협의'));
    lines.push('■ 매출 검증: ' + m.verifyTxt.replace('매출 검증 · ', ''));
    if (m.note) lines.push('■ 한 줄 소개: ' + m.note);
    lines.push('');
    lines.push('※ 상호·주소·연락처는 비공개이며, 실사 전 비밀유지서약(NDA) 후 공개합니다.');
    lines.push('※ 점포승계 1번지 (BizTransfer 1st) 익명 티저 참고용 · 실제 중개가 아닙니다.');
    var text = lines.join('\n');
    $('teaserText').textContent = text;
    currentTeaser = { text: text, html: html, model: m };

    // 익명성 경고
    var w = $('teaserWarn');
    if (m.found.length) {
      w.hidden = false;
      w.innerHTML = '익명성 주의 — 입력값에서 <b>' + esc(m.found.join('·')) + '</b> 형태를 감지해 티저에서 ○○로 가렸습니다. 상호·주소·연락처가 남지 않았는지 다시 확인하세요.';
    } else if (m.note || m.f.tArea) {
      w.hidden = false; w.className = 'warn-box soft';
      w.innerHTML = '익명성 점검 통과 — 전화번호·사업자번호·이메일·도로명 주소 형태가 감지되지 않았습니다. 상호·브랜드명은 직접 확인하세요.';
    } else { w.hidden = true; }
    if (m.found.length) w.className = 'warn-box';
  }

  function saveTeaser() {
    var m = currentTeaser.model;
    var list = load('bt1st_teasers_v1', []) || [];
    var title = m.loc + ' · ' + m.industryName + ' · ' + m.id;
    var item = { id: m.id, savedAt: new Date().toISOString(), title: title, text: currentTeaser.text, form: readTeaserForm(), strengths: readStrengths() };
    var found = false;
    for (var i = 0; i < list.length; i++) { if (list[i].id === m.id) { list[i] = item; found = true; } }
    if (!found) list.unshift(item);
    if (list.length > 20) list = list.slice(0, 20);
    if (save('bt1st_teasers_v1', list)) { renderTeaserList(); toast(found ? '저장한 티저를 업데이트했습니다.' : '티저를 저장했습니다. (최대 20개)'); }
    else toast('저장 공간이 부족해 저장하지 못했습니다.');
  }
  function renderTeaserList() {
    var list = load('bt1st_teasers_v1', []) || [];
    $('teaserListCount').textContent = list.length + '개';
    if (!list.length) { $('teaserList').innerHTML = '<li class="empty-note">아직 저장한 티저가 없습니다. [저장]을 누르면 이 브라우저에 보관됩니다.</li>'; return; }
    $('teaserList').innerHTML = list.map(function (it) {
      return '<li class="saved-item"><div class="si-tx"><b>' + esc(it.title) + '</b><small>' + esc(dateTimeKo(it.savedAt)) + '</small></div>' +
        '<button type="button" class="btn ghost small" data-act="load" data-id="' + esc(it.id) + '">불러오기</button>' +
        '<button type="button" class="btn ghost small" data-act="del" data-id="' + esc(it.id) + '">삭제</button></li>';
    }).join('');
  }

  function teaserPrintHtml() {
    var m = currentTeaser.model;
    var revTxt = m.revenueTxt;
    var profTxt = m.profitTxt;
    return '<h1>익명 매물 티저</h1>' +
      '<p class="ps-sub">점포승계 1번지 · BizTransfer 1st · ' + esc(m.id) + ' · 참고용 (실제 중개 아님)</p>' +
      '<h2>기본 정보</h2>' +
      '<table><tbody>' +
      '<tr><th>업종</th><td>' + esc(m.industryName) + '</td><th>지역</th><td>' + esc(m.loc) + '</td></tr>' +
      '<tr><th>운영 기간</th><td>' + esc(m.period) + '</td><th>매장</th><td>' + esc(m.sizeTxt) + ' · ' + esc(m.staffTxt) + '</td></tr>' +
      '<tr><th>월매출</th><td>' + esc(revTxt) + '</td><th>월순익</th><td>' + esc(profTxt) + '</td></tr>' +
      '<tr><th>희망 권리금</th><td>' + esc(m.premiumTxt) + '</td><th>보증금·월세</th><td>' + esc(m.depositTxt) + '</td></tr>' +
      '<tr><th>인계 사유</th><td>' + esc(m.reason === '비공개' ? '비공개' : m.reason) + '</td><th>인수인계</th><td>' + (m.takeover > 0 ? m.takeover + '주 현장·전화 지원' : '협의') + '</td></tr>' +
      '<tr><th>매출 검증</th><td>' + esc(m.verifyTxt.replace('매출 검증 · ', '')) + '</td><th>계약금 조건</th><td>' + esc(m.refund) + '</td></tr>' +
      '</tbody></table>' +
      '<h2>강점</h2><p>' + esc(m.strengths.length ? m.strengths.join(' · ') : '미기재') + '</p>' +
      (m.note ? '<h2>한 줄 소개</h2><p>' + esc(m.note) + '</p>' : '') +
      '<h2>안내</h2><p>상호·주소 등 식별 정보는 비공개이며, 실사 전 비밀유지서약(NDA) 후 공개합니다. 이 티저는 계산·문서 초안 도구로 만든 참고 자료이며 실제 중개·거래의 당사자가 아닙니다.</p>' +
      '<p class="ps-foot">점포승계 1번지 (BizTransfer 1st) v1.0 · 2026-12-25 · 입력값은 내 브라우저에만 저장됩니다.</p>';
  }
  function printTeaser() { openPrint('익명 매물 티저', teaserPrintHtml()); }

  /* ============================================================ 실사 30항목 ============================================================ */
  var DD_KEY = 'bt1st_dd_v1';
  var ddState = {};
  var ddItems = [];
  var DD_LABELS = ['미확인', '양호', '주의', '위험'];

  function initDD() {
    ddState = load(DD_KEY, {}) || {};
    var n = 0, html = '';
    ddItems = [];
    D.ddCats.forEach(function (cat) {
      html += '<div class="dd-cat" data-cat="' + cat.id + '">' +
        '<div class="dd-cat-head"><span class="ci ' + cat.color + '">' + icon(cat.icon) + '</span><h3>' + esc(cat.name) + '</h3><span id="ddCatCount-' + cat.id + '"></span></div>';
      cat.items.forEach(function (it) {
        n++;
        var no = (n < 10 ? '0' : '') + n;
        ddItems.push({ no: no, id: it.id, cat: cat.id, w: it.w, t: it.t });
        html += '<div class="dd-item" data-item="' + it.id + '">' +
          '<div class="dd-item-top"><span class="dd-no">' + no + '</span><h4>' + esc(it.t) + '</h4><span class="w-badge w' + it.w + '">가중 ' + it.w + '</span></div>' +
          '<p class="dd-hint">' + esc(it.hint) + '</p>' +
          '<div class="dd-states" role="group" aria-label="' + esc(it.t) + ' 판정">' +
          DD_LABELS.map(function (lbl, st) {
            return '<button type="button" class="dd-st' + (st === 0 ? ' on' : '') + '" data-id="' + it.id + '" data-st="' + st + '" aria-pressed="' + (st === 0 ? 'true' : 'false') + '">' + lbl + '</button>';
          }).join('') +
          '</div></div>';
      });
      html += '</div>';
    });
    $('ddList').innerHTML = html;

    $('ddList').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.dd-st') : null; if (!b) return;
      setDDState(b.getAttribute('data-id'), Number(b.getAttribute('data-st')));
    });
    $('btnDdReset').addEventListener('click', function () {
      ddState = {}; save(DD_KEY, ddState); syncDD(); toast('실사 점검 상태를 모두 초기화했습니다.');
    });
    $('btnDdPrint').addEventListener('click', printDD);
    syncDD();
  }

  function setDDState(id, st) {
    if (!(st >= 0 && st <= 3)) return;
    ddState[id] = st;
    save(DD_KEY, ddState);
    var box = document.querySelector('.dd-item[data-item="' + id + '"]');
    if (box) {
      $$('.dd-st', box).forEach(function (b) {
        var on = Number(b.getAttribute('data-st')) === st;
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    syncDD();
  }

  function ddCompute() {
    var res = { score: null, grade: '—', cls: 'idle', status: '아직 점검 전입니다', sub: '', counts: [0, 0, 0, 0], cats: {}, critical: [], warns: [], unanswered: [], unansweredHigh: 0, answered: 0, total: ddItems.length };
    var got = 0, answeredW = 0;
    ddItems.forEach(function (it) {
      var st = ddState[it.id] || 0;
      res.counts[st]++;
      if (!res.cats[it.cat]) res.cats[it.cat] = { got: 0, w: 0, ans: 0, n: 0 };
      var cc = res.cats[it.cat]; cc.w += it.w; cc.n++;
      if (st !== 0) {
        res.answered++;
        var p = st === 1 ? 1 : (st === 2 ? 0.5 : 0);
        got += it.w * p; answeredW += it.w; cc.got += it.w * p; cc.ans++;
      } else {
        res.unanswered.push(it);
        if (it.w === 3) res.unansweredHigh++;
      }
      if (st === 3) res.critical.push(it);
      if (st === 2) res.warns.push(it);
    });
    res.score = answeredW > 0 ? Math.round(got / answeredW * 100) : null;
    var un = res.total - res.answered;
    if (res.answered === 0) {
      res.cls = 'idle'; res.grade = '—'; res.status = '아직 점검 전입니다'; res.sub = '항목마다 미확인·양호·주의·위험 중 하나를 선택하세요. (30항목 · 가중치 70점)';
    } else if (res.critical.length > 0) {
      res.cls = 'bad'; res.grade = '위험';
      res.status = '치명 리스크 ' + res.critical.length + '개 — 계약 전 해결하거나 보류하세요';
      res.sub = '가중 3(핵심) 항목에 위험 표시가 있습니다. 미확인 ' + un + '개 남음.';
    } else if (res.score >= 85) {
      if (res.unansweredHigh > 0) {
        res.cls = 'warn'; res.grade = '점검 중';
        res.status = '양호하지만 핵심(가중 3) 항목 ' + res.unansweredHigh + '개가 미확인입니다';
        res.sub = '미확인 ' + un + '개 — 가중 3 항목을 먼저 확인하세요.';
      } else if (un > 0) {
        res.cls = 'ok'; res.grade = '양호';
        res.status = '양호 — 남은 미확인 항목만 확인하면 됩니다';
        res.sub = '미확인 ' + un + '개 · 확인된 항목 기준 점수입니다.';
      } else {
        res.cls = 'ok'; res.grade = '양호';
        res.status = '양호 — 계약을 진행할 수 있습니다';
        res.sub = '30항목 모두 확인됐습니다.';
      }
    } else if (res.score >= 70) {
      res.cls = 'warn'; res.grade = '주의';
      res.status = '주의 — 해결 과제를 먼저 정리하세요';
      res.sub = '미확인 ' + un + '개 · 주의 ' + res.warns.length + '개 항목을 확인하세요.';
    } else {
      res.cls = 'bad'; res.grade = '위험';
      res.status = '위험 — 보류하거나 조건을 다시 협의하세요';
      res.sub = '미확인 ' + un + '개 · 위험 ' + res.critical.length + '개 · 주의 ' + res.warns.length + '개.';
    }
    return res;
  }

  function gaugeSvg(score, cls) {
    var p = score == null ? 0 : clamp(score, 0, 100);
    var C = 2 * Math.PI * 70;
    var dash = C * p / 100;
    var col = score == null ? '#c7d2fe' : (cls === 'ok' ? '#14b8a6' : (cls === 'warn' ? '#f59e0b' : '#f43f5e'));
    return '<svg viewBox="0 0 200 180" role="img" aria-label="리스크 점수 ' + (score == null ? '미측정' : score + '점') + '">' +
      '<circle cx="100" cy="90" r="70" fill="none" stroke="#eef2ff" stroke-width="18"/>' +
      '<circle cx="100" cy="90" r="70" fill="none" stroke="' + col + '" stroke-width="18" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 100 90)"/>' +
      '<circle cx="100" cy="90" r="53" fill="none" stroke="' + col + '" stroke-opacity=".25" stroke-width="2.5" stroke-dasharray="3 6"/>' +
      '</svg>';
  }

  function syncDD() {
    var r = ddCompute();
    $('ddGauge').innerHTML = gaugeSvg(r.score, r.cls);
    $('ddScore').textContent = r.score == null ? '—' : r.score;
    $('ddGrade').textContent = r.grade;
    $('ddGrade').style.color = (r.cls === 'ok' ? '#0f766e' : (r.cls === 'warn' ? '#b45309' : (r.cls === 'bad' ? '#be123c' : '#6b6a8a')));
    var st = $('ddStatus'); st.className = 'dd-status ' + r.cls;
    st.innerHTML = esc(r.status) + '<small>' + esc(r.sub) + '</small>';

    $('ddCounts').innerHTML = DD_LABELS.map(function (lbl, i) {
      return '<span class="dcnt st' + i + '">' + lbl + ' ' + r.counts[i] + '</span>';
    }).join('');

    $('ddCatBars').innerHTML = D.ddCats.map(function (cat) {
      var cc = r.cats[cat.id] || { got: 0, w: 1, ans: 0, n: 0 };
      var pv = cc.ans > 0 ? Math.round(cc.got / cc.w * 100) : null;
      return '<div class="catbar"><span>' + esc(cat.short) + '</span><span class="cb"><i style="width:' + (pv == null ? 0 : Math.max(3, pv)) + '%"></i></span><span class="cv" title="' + esc(cat.name) + '">' + (pv == null ? '—' : pv + '%') + ' · ' + cc.ans + '/' + cc.n + '</span></div>';
    }).join('');

    D.ddCats.forEach(function (cat) {
      var cc = r.cats[cat.id]; var el = $('ddCatCount-' + cat.id);
      if (el && cc) el.textContent = cc.ans + '/' + cc.n + ' 확인';
    });

    var todo = [];
    r.critical.forEach(function (it) { todo.push('<span class="todo-chip hi">위험 ' + it.no + ' ' + esc(shorten(it.t, 22)) + '</span>'); });
    r.warns.slice(0, 5).forEach(function (it) { todo.push('<span class="todo-chip mid">주의 ' + it.no + ' ' + esc(shorten(it.t, 22)) + '</span>'); });
    r.unanswered.filter(function (it) { return it.w === 3; }).slice(0, 6).forEach(function (it) { todo.push('<span class="todo-chip lo">미확인 ' + it.no + ' ' + esc(shorten(it.t, 22)) + '</span>'); });
    var todoHtml;
    if (r.answered === 0) todoHtml = '<div class="empty-note">첫 항목부터 선택하면, 계약 전에 먼저 해결할 과제를 여기에 정리해 드립니다.</div>';
    else if (!todo.length) todoHtml = '<div class="empty-note">표시된 위험·주의·핵심 미확인 항목이 없습니다. 실사 결과를 인쇄해 보관하세요.</div>';
    else todoHtml = '<div class="dd-todo-list">' + todo.join('') + '</div>';
    $('ddTodo').innerHTML = '<h3>계약 전 해결 과제 ' + (todo.length ? todo.length + '건' : '없음') + '</h3>' + todoHtml;
  }
  function shorten(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function printDD() {
    var r = ddCompute();
    var rows = '';
    D.ddCats.forEach(function (cat) {
      cat.items.forEach(function (it) {
        var flat = ddItems.filter(function (x) { return x.id === it.id; })[0] || { no: '' };
        var stv = ddState[it.id] || 0;
        rows += '<tr><td>' + esc(cat.short) + '</td><td>' + flat.no + '</td><td>' + esc(it.t) + '</td><td>' + it.w + '</td><td>' + DD_LABELS[stv] + '</td></tr>';
      });
    });
    var html = '<h1>실사(DD) 30항목 점검 결과</h1>' +
      '<p class="ps-sub">점포승계 1번지 · BizTransfer 1st · ' + dateKo(todayStr()) + ' 출력 초안</p>' +
      '<h2>요약</h2>' +
      '<p><b>리스크 점수 ' + (r.score == null ? '—' : r.score + ' / 100') + ' (' + esc(r.grade) + ')</b> — ' + esc(r.status) + '</p>' +
      '<p>미확인 ' + r.counts[0] + ' · 양호 ' + r.counts[1] + ' · 주의 ' + r.counts[2] + ' · 위험 ' + r.counts[3] + ' (30항목 · 가중치 70점)</p>' +
      '<h2>항목별 판정</h2>' +
      '<table><thead><tr><th>영역</th><th>번호</th><th>항목</th><th>가중</th><th>판정</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h2>계약 전 해결 과제</h2><p>' + (r.critical.concat(r.warns).map(function (it) { return it.no + '. ' + esc(it.t); }).join('<br>') || '위험·주의로 표시된 항목이 없습니다.') + '</p>' +
      '<p class="ps-foot">이 점검표는 참고용 도구이며 법률·세무 자문이 아닙니다. 입력값은 내 브라우저에만 저장됩니다.</p>';
    openPrint('실사(DD) 30항목 점검 결과', html);
  }

  /* ============================================================ NDA · 인수인계 ============================================================ */
  var NDA_KEY = 'bt1st_nda_v1';
  var HAND_KEY = 'bt1st_hand_v1';
  var handState = {};

  function initNda() {
    var saved = load(NDA_KEY, null);
    if (saved) {
      ['nGap', 'nEul', 'nDate', 'nPeriod', 'nPenalty', 'nPurpose'].forEach(function (id) { if (saved[id] !== undefined && saved[id] !== null) $(id).value = saved[id]; });
      ['nScopeFinance', 'nScopeLease', 'nScopeCustomer', 'nScopeKnowhow', 'nScopeDeal', 'nNonCompete'].forEach(function (id) { if (saved[id] !== undefined) $(id).checked = !!saved[id]; });
    } else {
      $('nDate').value = todayStr();
    }
    ['nGap', 'nEul', 'nDate', 'nPeriod', 'nPenalty', 'nPurpose'].forEach(function (id) {
      $(id).addEventListener('input', onNdaChange); $(id).addEventListener('change', onNdaChange);
    });
    ['nScopeFinance', 'nScopeLease', 'nScopeCustomer', 'nScopeKnowhow', 'nScopeDeal', 'nNonCompete'].forEach(function (id) {
      $(id).addEventListener('change', onNdaChange);
    });
    $('btnNdaCopy').addEventListener('click', function () { copyText(ndaText(ndaData()), 'NDA 초안을 복사했습니다.'); });
    $('btnNdaPrint').addEventListener('click', function () { openPrint('비밀유지서약서(NDA) 초안', ndaDocHtml(ndaData())); });
    $('btnNdaReset').addEventListener('click', function () {
      $('nGap').value = '양도인(○○)'; $('nEul').value = '양수인(○○)'; $('nDate').value = todayStr(); $('nPeriod').value = '2년';
      $('nPenalty').value = 500; $('nPurpose').value = '점포·사업 양수도 검토';
      ['nScopeFinance', 'nScopeLease', 'nScopeCustomer', 'nScopeKnowhow', 'nScopeDeal'].forEach(function (id) { $(id).checked = true; });
      $('nNonCompete').checked = false;
      onNdaChange(); toast('NDA 초안 입력을 초기화했습니다.');
    });
    renderNda();
  }

  function ndaData() {
    var scopes = [];
    if ($('nScopeFinance').checked) scopes.push('매출·손익·비용 자료');
    if ($('nScopeLease').checked) scopes.push('임대차 계약 조건(보증금·월세·잔여 기간)');
    if ($('nScopeCustomer').checked) scopes.push('거래처·단골 고객·회원 정보');
    if ($('nScopeKnowhow').checked) scopes.push('레시피·제조법·영업 노하우 및 매뉴얼');
    if ($('nScopeDeal').checked) scopes.push('양수도 가격·조건 및 협상 내용');
    return {
      gap: ($('nGap').value || '').trim() || '양도인(○○)',
      eul: ($('nEul').value || '').trim() || '양수인(○○)',
      date: $('nDate').value, dateKo: dateKo($('nDate').value),
      period: $('nPeriod').value, penalty: Math.max(0, num($('nPenalty').value, 0)),
      purpose: ($('nPurpose').value || '').trim() || '점포·사업 양수도 검토',
      scopes: scopes, nonCompete: $('nNonCompete').checked
    };
  }
  function ndaClauses(d) {
    var out = [];
    out.push({ h: '제1조 (목적)', t: '을은 갑이 제공하는 비밀정보를 오직 「' + d.purpose + '」를 위한 검토 목적으로만 사용한다.' });
    out.push({ h: '제2조 (비밀정보의 범위)', t: '비밀정보는 갑이 을에게 서면·전자·구두로 제공하는 다음 정보를 말한다. ' + (d.scopes.length ? d.scopes.map(function (s, i) { return (i + 1) + ') ' + s; }).join(' ') : '(범위 미선택 — 아래 일반 조항만 적용)') });
    out.push({ h: '제3조 (비밀유지 의무)', t: '을은 갑의 사전 서면 동의 없이 비밀정보를 제3자에게 공개·누설하거나, 이 목적 외의 용도로 사용하지 않는다. 을은 비밀정보를 알 필요가 있는 임직원·자문인에게만 최소한으로 공유하고, 그들에게도 같은 의무를 부담시킨다.' });
    out.push({ h: '제4조 (예외)', t: '가) 이미 공개된 정보, 나) 을이 적법하게 보유하거나 독자적으로 개발한 정보, 다) 법령·법원·수사기관의 요구에 따른 공개(즉시 갑에게 통지), 라) 변호사·세무사·노무사 등 전문가의 자문(같은 비밀유지 의무 부담).' });
    out.push({ h: '제5조 (자료의 반환·파기)', t: '검토가 종료되거나 갑의 요청이 있으면 을은 7일 이내에 비밀정보와 그 사본을 반환하거나 파기하고, 그 사실을 서면으로 확인한다.' });
    out.push({ h: '제6조 (비밀유지 기간)', t: '이 서약서의 의무는 서명일부터 ' + d.period + ' 동안 유효하다. 기간이 끝난 뒤에도 비밀정보를 부정하게 이용하거나 공개해서는 안 된다.' });
    if (d.penalty > 0) out.push({ h: '제7조 (위약금)', t: '을이 이 서약서의 의무를 위반하면 갑에게 ' + fmt(d.penalty) + '만 원을 손해배상 예정액으로 지급한다. 법원은 실제 손해액을 고려해 이를 감액할 수 있다.' });
    if (d.nonCompete) out.push({ h: '제' + (d.penalty > 0 ? 8 : 7) + '조 (경업금지)', t: '을은 양수도가 완료된 날부터 1년간 갑의 점포 반경 3km 안에서 동일·유사 업종을 창업·취업·운영하지 않는다. 다만 을이 양수도 자체를 진행하지 않은 경우에는 이 조항을 적용하지 않는다.' });
    out.push({ h: '제' + (out.length + 1) + '조 (분쟁 해결)', t: '이 서약서와 관련한 분쟁은 상호 협의로 해결하고, 협의가 되지 않으면 갑의 사업장 소재지 관할 법원을 제1심 법원으로 한다.' });
    return out;
  }
  function ndaText(d) {
    var L = [];
    L.push('비밀유지서약서 (NDA)');
    L.push('');
    L.push('양도인(갑): ' + d.gap);
    L.push('양수인(을): ' + d.eul);
    L.push('작성일: ' + d.dateKo);
    L.push('');
    L.push('갑과 을은 「' + d.purpose + '」를 위해 비밀정보를 교환하며, 다음과 같이 합의한다.');
    L.push('');
    ndaClauses(d).forEach(function (c) { L.push('[' + c.h + '] ' + c.t); L.push(''); });
    L.push('본 서약서는 참고용 초안이며 법률 자문이 아니다. 서명 전 변호사 검토를 권장한다.');
    L.push('');
    L.push('양도인(갑) ' + d.gap + '  (서명/날인) ____________');
    L.push('양수인(을) ' + d.eul + '  (서명/날인) ____________');
    return L.join('\n');
  }
  function ndaDocHtml(d) {
    var lis = ndaClauses(d).map(function (c) { return '<li><b>' + esc(c.h) + '</b> ' + esc(c.t) + '</li>'; }).join('');
    return '<h1>비밀유지서약서 (NDA)</h1>' +
      '<p class="ps-sub">점포승계 1번지 · BizTransfer 1st · ' + esc(d.dateKo) + ' 작성 초안</p>' +
      '<p><b>양도인(갑):</b> ' + esc(d.gap) + ' &nbsp; / &nbsp; <b>양수인(을):</b> ' + esc(d.eul) + '</p>' +
      '<p>갑과 을은 「' + esc(d.purpose) + '」를 위해 비밀정보를 교환하며, 다음과 같이 합의한다.</p>' +
      '<ol>' + lis + '</ol>' +
      '<div class="ps-sign"><div><b>양도인(갑)</b><br>' + esc(d.gap) + '<br><br>(서명/날인) ____________</div>' +
      '<div><b>양수인(을)</b><br>' + esc(d.eul) + '<br><br>(서명/날인) ____________</div></div>' +
      '<p class="ps-foot">※ 이 초안은 참고용이며 표준 양식·법률 자문이 아닙니다. 서명 전 변호사 검토를 권장합니다. 개인정보(주민등록번호 등)는 적지 마세요.</p>';
  }
  function renderNda() {
    var d = ndaData();
    $('ndaDoc').innerHTML =
      '<h3>비밀유지서약서 (NDA)</h3>' +
      '<p class="doc-sub">점포승계 1번지 초안 · ' + esc(d.dateKo) + '</p>' +
      '<p><b>양도인(갑)</b> ' + esc(d.gap) + ' &nbsp;·&nbsp; <b>양수인(을)</b> ' + esc(d.eul) + '</p>' +
      '<p>갑과 을은 「' + esc(d.purpose) + '」를 위해 비밀정보를 교환하며, 다음과 같이 합의한다.</p>' +
      '<ol>' + ndaClauses(d).map(function (c) { return '<li><b>' + esc(c.h) + '</b> ' + esc(c.t) + '</li>'; }).join('') + '</ol>' +
      '<div class="doc-sign"><div><b>양도인(갑)</b><br>' + esc(d.gap) + '<br>(서명/날인) ________</div><div><b>양수인(을)</b><br>' + esc(d.eul) + '<br>(서명/날인) ________</div></div>' +
      '<p class="doc-foot">※ 참고용 초안이며 표준 양식·법률 자문이 아닙니다. 서명 전 변호사 검토를 권장합니다.</p>';
  }
  function onNdaChange() {
    var st = { nGap: $('nGap').value, nEul: $('nEul').value, nDate: $('nDate').value, nPeriod: $('nPeriod').value, nPenalty: $('nPenalty').value, nPurpose: $('nPurpose').value, nScopeFinance: $('nScopeFinance').checked, nScopeLease: $('nScopeLease').checked, nScopeCustomer: $('nScopeCustomer').checked, nScopeKnowhow: $('nScopeKnowhow').checked, nScopeDeal: $('nScopeDeal').checked, nNonCompete: $('nNonCompete').checked };
    save(NDA_KEY, st); renderNda();
  }

  function initHandover() {
    handState = load(HAND_KEY, {}) || {};
    var tl = D.handoverPhases.map(function (ph) {
      return '<div class="ht-step" data-ph="' + ph.id + '" style="--hc:' + ({ indigo: '#6366f1', violet: '#a855f7', teal: '#14b8a6', amber: '#f59e0b' }[ph.color] || '#6366f1') + '"><small>' + esc(ph.period) + '</small><b>' + esc(ph.name) + '</b><span id="htCount-' + ph.id + '"></span></div>';
    }).join('');
    $('handTimeline').innerHTML = tl;

    $('handList').innerHTML = D.handoverPhases.map(function (ph) {
      var items = D.handoverItems.filter(function (it) { return it.ph === ph.id; });
      return '<div class="hand-group" data-ph="' + ph.id + '"><h4>' + esc(ph.name) + ' <small>' + esc(ph.period) + ' · ' + items.length + '항목 · <span id="hgCount-' + ph.id + '">0/' + items.length + '</span></small></h4>' +
        items.map(function (it) {
          return '<label class="hand-row" data-hid="' + it.id + '"><input type="checkbox" class="hand-cb" data-hid="' + it.id + '"><span class="hr-tx"><b>' + esc(it.t) + '</b><small>' + esc(it.note) + '</small></span></label>';
        }).join('') + '</div>';
    }).join('');

    $('handList').addEventListener('change', function (e) {
      var cb = e.target; if (!cb || !cb.classList.contains('hand-cb')) return;
      var id = cb.getAttribute('data-hid'); handState[id] = cb.checked; save(HAND_KEY, handState); syncHand();
    });
    $('btnHandReset').addEventListener('click', function () { handState = {}; save(HAND_KEY, handState); syncHand(); toast('인수인계 체크를 초기화했습니다.'); });
    $('btnHandPrint').addEventListener('click', printHandover);
    syncHand();
  }

  function syncHand() {
    var done = 0;
    D.handoverItems.forEach(function (it) {
      var on = !!handState[it.id]; if (on) done++;
      var row = document.querySelector('.hand-row[data-hid="' + it.id + '"]');
      if (row) { var cb = row.querySelector('input'); if (cb) cb.checked = on; row.classList.toggle('done', on); }
    });
    D.handoverPhases.forEach(function (ph) {
      var items = D.handoverItems.filter(function (it) { return it.ph === ph.id; });
      var d = items.filter(function (it) { return !!handState[it.id]; }).length;
      var el = $('hgCount-' + ph.id); if (el) el.textContent = d + '/' + items.length;
      var tl = document.querySelector('.ht-step[data-ph="' + ph.id + '"]');
      if (tl) { tl.classList.toggle('done', d === items.length); var c = $('htCount-' + ph.id); if (c) c.textContent = d + '/' + items.length + (d === items.length ? ' 완료' : ''); }
    });
    var total = D.handoverItems.length;
    var pctv = total ? Math.round(done / total * 100) : 0;
    $('handProgress').textContent = done + ' / ' + total;
    $('handPct').textContent = pctv + '%';
    $('handBar').style.width = pctv + '%';
  }

  function handoverPrintHtml() {
    var done = 0;
    var body = D.handoverPhases.map(function (ph) {
      var items = D.handoverItems.filter(function (it) { return it.ph === ph.id; });
      var rows = items.map(function (it) {
        var on = !!handState[it.id]; if (on) done++;
        return '<tr><td>' + (on ? '☑' : '☐') + '</td><td>' + esc(it.t) + '</td><td>' + esc(it.note) + '</td><td>' + (on ? '완료' : '미완료') + '</td></tr>';
      }).join('');
      return '<h2>' + esc(ph.name) + ' (' + esc(ph.period) + ')</h2><table><thead><tr><th>체크</th><th>항목</th><th>메모</th><th>상태</th></tr></thead><tbody>' + rows + '</tbody></table>';
    }).join('');
    return '<h1>인수인계(교육) 체크 시트</h1>' +
      '<p class="ps-sub">점포승계 1번지 · BizTransfer 1st · ' + dateKo(todayStr()) + ' · D-day = 계약(잔금)일 기준</p>' +
      '<p><b>진행:</b> 완료 ' + done + ' / ' + D.handoverItems.length + ' (' + Math.round(done / D.handoverItems.length * 100) + '%)</p>' +
      body +
      '<p class="ps-foot">이 체크 시트는 참고용 도구이며 법률·세무 자문이 아닙니다. 계약 전 공인중개사·변호사·세무사와 확인하세요.</p>';
  }
  function printHandover() { openPrint('인수인계(교육) 체크 시트', handoverPrintHtml()); }

  /* ============================================================ 벤치마크 ============================================================ */
  var BFACTS = [
    { c: '#4338ca', small: '2025년 폐업 사유', b: '3.6%', p: '양도·양수 3.5만 곳 / 폐업 97.6만 곳 (중기부·국세청)' },
    { c: '#f43f5e', small: '권리금 회수율', b: '31.5%', p: '창업 1,337만 → 폐업 422만 원 (실태조사 1,500명)' },
    { c: '#f59e0b', small: '폐업 결심 → 말소', b: '7.7개월', p: '지연 1위: 새 인수자·양도 물색 30.6%' },
    { c: '#0d9488', small: '평균 폐업 비용', b: '1,286만', p: '점포 정리 559만 · 외상 221만 · 퇴직금 205만' },
    { c: '#7c3aed', small: '평균 부채 (68.5%)', b: '8,531만', p: '빚을 안고 문을 닫는 소상공인' },
    { c: '#0284c7', small: '국내 익명 직거래 성사', b: '250건 · 120억', p: '2025년 · 평균 권리금 4,800만 원 · 회원 1.6만' },
    { c: '#db2777', small: '일본 개인 인수 중앙값', b: '1,700~1,800만', p: '190~200만 엔 · 인수자 60%가 회사원 · 누적 1,000건' },
    { c: '#4338ca', small: '북미 평균 SDE 배수', b: '2.61배', p: '2025년 성사 · 업종 1.82~3.25배 · 매출 0.69배' }
  ];

  function initBench() {
    $('benchFacts').innerHTML = BFACTS.map(function (f) {
      return '<div class="bfact" style="--bc:' + f.c + '"><small>' + esc(f.small) + '</small><b>' + esc(f.b) + '</b><p>' + esc(f.p) + '</p></div>';
    }).join('');

    $('benchTbody').innerHTML = D.bench.map(function (b) {
      return '<tr><td><b>' + esc(b.name) + '</b><small>' + esc(b.region) + ' · ' + esc(b.model) + '</small><span class="bsrc">출처: ' + esc(b.src) + '</span></td>' +
        '<td>' + esc(b.fee) + '</td><td>' + esc(b.anon) + '</td><td>' + esc(b.safe) + '</td><td>' + esc(b.dd) + '</td>' +
        '<td>' + esc(b.proof) + '</td><td><b>' + esc(b.learn) + '</b></td></tr>';
    }).join('');

    $('benchCards').innerHTML = D.bench.map(function (b) {
      return '<div class="bcard"><h4>' + esc(b.name) + '<span class="breg">' + esc(b.region) + '</span></h4>' +
        '<dl><dt>수수료</dt><dd>' + esc(b.fee) + '</dd><dt>익명성</dt><dd>' + esc(b.anon) + '</dd>' +
        '<dt>에스크로</dt><dd>' + esc(b.safe) + '</dd><dt>실사 도구</dt><dd>' + esc(b.dd) + '</dd>' +
        '<dt>규모·성과</dt><dd>' + esc(b.proof) + '</dd><dt>출처</dt><dd>' + esc(b.src) + '</dd></dl>' +
        '<p class="blearn">배우는 점 — ' + esc(b.learn) + '</p></div>';
    }).join('');

    $('featureCards').innerHTML = D.features.map(function (f) {
      return '<div class="fcard"><span class="fi ' + f.color + '">' + icon(f.icon) + '</span><h3>' + esc(f.t) + '</h3><p>' + esc(f.d) + '</p></div>';
    }).join('');

    ['feePremium', 'feeDeposit', 'feeRent'].forEach(function (id) { $(id).addEventListener('input', renderFee); });
    renderFee();
  }

  function krSellerPremiumFee(p) {
    if (p <= 4000) return 200;
    if (p <= 10000) return p * 0.05;
    if (p <= 20000) return p * 0.04;
    return p * 0.03;
  }
  function renderFee() {
    var p = Math.max(0, num($('feePremium').value, 0));
    var dep = Math.max(0, num($('feeDeposit').value, 0));
    var rent = Math.max(0, num($('feeRent').value, 0));
    var lease = dep + rent * (dep + rent * 100 < 5000 ? 70 : 100);
    $('feeLease').value = fmt(lease) + '만 원';

    var krSeller = (lease * 0.009 + krSellerPremiumFee(p)) * 1.1;
    var krBuyer = lease * 0.004 + p * 0.02;
    var jpBuyerMin = Math.max(p * 0.02, 315);
    var row = [
      { n: '직거래 (당사자 계약)', s: '수수료 0 · 계약서·실사는 본인이', v: 0, best: true },
      { n: '일본 성사 수수료형', s: '매도인 0 · 매수자 2%(최저 315만 원)', v: 0 },
      { n: '해외 스타트업 인수 마켓형', s: '매도자 성사 8% + 게재 월 $25', v: p * 0.08 + 3.6 },
      { n: '해외 사업체 거래소형 (광고)', s: '성사 0 · 게재 6개월 $74.95~199.95', v: 120, txt: '65~174만 원' },
      { n: '국내 중개형 (매도인)', s: '임대가 0.9% + 권리금 구간 요율 + 부가세', v: krSeller },
      { n: '글로벌 온라인 마켓형 (셀프)', s: '성사 10% + 게재 $29', v: p * 0.10 + 4.2 }
    ];
    row.sort(function (a, b) { return a.v - b.v; });
    var max = Math.max.apply(null, row.map(function (r) { return r.v; })) || 1;
    $('feeOut').innerHTML = row.map(function (r) {
      var w = Math.max(r.v > 0 ? 3 : 0, Math.round(r.v / max * 100));
      var txt = r.txt || ((r.v === 0 ? '0원' : fmt(r.v) + '만 원'));
      return '<div class="fee-row' + (r.best ? ' best' : '') + '"><span class="fr-n">' + esc(r.n) + '<small>' + esc(r.s) + '</small></span>' +
        '<span class="fr-b"><i style="width:' + w + '%"></i></span><span class="fr-v">' + esc(txt) + '</span></div>';
    }).join('') +
      '<p class="tiny-note">매수자 부담 예: 국내 중개형 = 임대가 0.4% + 권리금 2% = <b>' + fmt(krBuyer) + '만 원</b> · 일본 성사 수수료형 = 성사가 2% 또는 최저 315만 원 = <b>' + fmt(jpBuyerMin) + '만 원</b> (매수자 지급).</p>';
  }

  /* ============================================================ 안내 · 출처 ============================================================ */
  function initInfo() {
    renderSteps($('infoSteps'));
    $('infoTargets').innerHTML = D.targets.map(function (t) {
      return '<div class="target-item">' + icon('#ic-star') + '<div><b>' + esc(t.t) + '</b><small>' + esc(t.d) + '</small></div></div>';
    }).join('');
    $('limitList').innerHTML = D.limits.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('');
    $('sourceList').innerHTML = D.sources.map(function (s) {
      return '<li><b>' + esc(s.name) + '</b> ' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.url) + '</a>' : '') + '<small>' + esc(s.note) + '</small></li>';
    }).join('');
  }

  /* ============================================================ 인쇄 모달 ============================================================ */
  function openPrint(title, html) {
    $('printTitle').innerHTML = icon('#ic-print', 'sm') + ' ' + esc(title) + ' · A4 미리보기';
    $('printSheet').innerHTML = '<div class="ps-doc">' + html + '</div>';
    $('printArea').innerHTML = '<div class="ps-doc">' + html + '</div>';
    var m = $('printModal'); m.hidden = false; m.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closePrint() {
    var m = $('printModal'); m.hidden = true; m.classList.remove('open');
    document.body.style.overflow = '';
  }
  function bindPrint() {
    $('btnDoPrint').addEventListener('click', function () { try { window.print(); } catch (e) {} });
    $('btnClosePrint').addEventListener('click', closePrint);
    $('printModal').addEventListener('click', function (e) { if (e.target === $('printModal')) closePrint(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('printModal').hidden) closePrint();
    });
  }

  /* ============================================================ 초기화 ============================================================ */
  function init() {
    bindNav();
    initHome();
    initValuation();
    initTeaser();
    initDD();
    initNda();
    initHandover();
    initBench();
    initInfo();
    bindPrint();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
