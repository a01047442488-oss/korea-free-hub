/* =========================================================================
   연계고용 B2B 매칭허브 (LinkedB2B Hub) v1.1 — app.js
   탭 · 글씨 크기 · 계산기 · 마진 설계기 · 리스크 비교기 · 제안서 · 체크리스트 · 조사
   외부 요청 0건 · localStorage 2개 키(linkedb2b-v1 / linkedb2b-checklist-v1)
   ========================================================================= */
(function () {
  'use strict';

  var D = window.LB_DATA;
  var STORE_KEY = 'linkedb2b-v1';
  var CHECK_KEY = 'linkedb2b-checklist-v1';
  var BASE = D.legal.base;                 /* 1,295,000 */
  var BASE_NONE = 2156880;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (id) { return document.getElementById(id); };

  function ic(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function num(v, d) { var n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : (d || 0); }
  function fmt(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function wonExact(n) { return fmt(n) + '원'; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pct1(v) { return (Math.round(v * 10) / 10).toLocaleString('ko-KR') + '%'; }
  function round1(v) { return Math.round(v * 10) / 10; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function wonShort(n) {
    n = Math.round(n);
    var neg = n < 0; n = Math.abs(n); var s;
    if (n >= 100000000) { var e = n / 100000000; s = (e >= 100 ? Math.round(e).toLocaleString('ko-KR') : (Math.round(e * 100) / 100).toLocaleString('ko-KR')) + '억 원'; }
    else if (n >= 10000) { s = Math.round(n / 10000).toLocaleString('ko-KR') + '만 원'; }
    else { s = n.toLocaleString('ko-KR') + '원'; }
    return (neg ? '-' : '') + s;
  }
  function wonKo(n) {
    n = Math.round(n);
    var neg = n < 0; n = Math.abs(n);
    if (n === 0) return '0원';
    var eok = Math.floor(n / 100000000), man = Math.floor((n % 100000000) / 10000), won = n % 10000, p = [];
    if (eok) p.push(eok.toLocaleString('ko-KR') + '억');
    if (man) p.push(man.toLocaleString('ko-KR') + '만');
    if (won) p.push(won.toLocaleString('ko-KR') + '원');
    else if (p.length) p[p.length - 1] += ' 원';
    return (neg ? '-' : '') + p.join(' ');
  }
  function man(n) { return fmt(n) + '만 원'; }
  function dots(n, max, cls) {
    var h = '<span class="dots ' + (cls || '') + '" aria-hidden="true">';
    for (var i = 1; i <= max; i++) h += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return h + '</span>';
  }

  var toastTimer = null;
  function toast(msg) {
    var t = el('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      toast(ok ? okMsg : '복사가 차단되었습니다. 길게 눌러 선택해 복사하세요.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
    } else fallback();
  }

  /* ================= 상태 저장 ================= */
  var state = { fs: 0, tab: 'dashboard', calc: null, margin: null, risk: null, proposal: null };
  function loadState() {
    try { var raw = localStorage.getItem(STORE_KEY); if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') state = Object.assign(state, o); } } catch (e) {}
  }
  function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }

  /* ================= 글씨 크기 (가 / 가+ / 가++) ================= */
  function setFs(n) {
    n = clamp(n | 0, 0, 2);
    state.fs = n;
    document.documentElement.setAttribute('data-fs', String(n));
    $$('.fs-btn').forEach(function (b) {
      var on = (b.getAttribute('data-size') | 0) === n;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    saveState();
  }

  /* ================= 탭 ================= */
  function setTab(name, scroll) {
    if (!document.querySelector('.tab-panel[data-panel="' + name + '"]')) return;
    state.tab = name;
    $$('.tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-panel') === name); });
    saveState();
    if (scroll) {
      var tb = el('tabbar');
      var y = tb.getBoundingClientRect().top + window.pageYOffset - 66;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
    }
  }

  /* =========================================================================
     1. 대시보드
     ========================================================================= */
  function renderDashboard() {
    var L = D.legal, S = D.stats;
    el('dashKpis').innerHTML = [
      '<div class="kpi"><div class="k-label">' + ic('users') + ' 민간 의무고용률 (2026)</div><div class="k-value">3.1<small>%</small></div><div class="k-sub"><b>2027년 3.3%</b> · 2029년 3.5% · 공공 3.8%</div></div>',
      '<div class="kpi k-gold"><div class="k-label">' + ic('coin') + ' 2026 부담기초액</div><div class="k-value">129.5<small>만 원 / 월</small></div><div class="k-sub">1인당 · 미고용 시 <b>215.7만 원</b> · 3/4 미만 고용 시 가산</div></div>',
      '<div class="kpi k-royal"><div class="k-label">' + ic('shield') + ' 연계고용 감면 한도</div><div class="k-value">90<small>%</small> · 50<small>%</small></div><div class="k-sub">부담금 총액의 90% · 도급액의 50% 중 <b>작은 금액</b></div></div>',
      '<div class="kpi k-em"><div class="k-label">' + ic('building') + ' 장애인 표준사업장 (2025 말)</div><div class="k-value">873<small>개소</small></div><div class="k-sub">장애인 근로자 <b>34,887명</b> · 2026.9 <b>921개소</b></div></div>',
      '<div class="kpi"><div class="k-label">' + ic('doc') + ' 감면 승인 건수</div><div class="k-value">1,525<small>건</small></div><div class="k-sub">2025년 · 2024년 1,213건 → 2025년 1,525건(공단 자료 인용)</div></div>',
      '<div class="kpi k-gold"><div class="k-label">' + ic('trend') + ' 연계고용 감면액 (2024)</div><div class="k-value">254.99<small>억 원</small></div><div class="k-sub">민간 <b>237.03억</b> · 공공 17.96억 · 1000인 이상 161.16억</div></div>'
    ].join('');

    el('productGrid').innerHTML = D.products.map(function (p) {
      return '<article class="p-card" data-theme="' + p.theme + '">' +
        '<div class="p-head"><span class="p-ic">' + ic(p.icon) + '</span><div><h4>' + esc(p.name) + '</h4><small>' + esc(p.short) + ' · 등록 ' + p.domainCount + '개소</small></div></div>' +
        '<p class="tag">' + esc(p.tagline) + '</p>' +
        '<dl class="p-stats">' +
          '<div><dt>초기 투자</dt><dd>' + p.initMin + '~' + p.initMax + '만 원</dd></div>' +
          '<div><dt>재고 회전</dt><dd>' + (p.turnoverDays[0] === 0 ? '즉시(용역)' : p.turnoverDays[0] + '~' + p.turnoverDays[1] + '일') + '</dd></div>' +
          '<div><dt>영업이익률</dt><dd>' + p.marginMin + '~' + p.marginMax + '%</dd></div>' +
          '<div><dt>권장 월 단가</dt><dd>' + p.monthlyTicket + '만 원~</dd></div>' +
        '</dl>' +
        '<div class="hint" style="display:flex;flex-wrap:wrap;gap:10px;margin-top:0">' +
          '<span>연계고용 적합도 ' + dots(p.fit, 5, 'gold') + ' ' + p.fit + '/5</span>' +
          '<span>감가 위험 ' + dots(p.depreciation, 5, 'rose') + ' ' + p.depreciation + '/5</span>' +
        '</div>' +
        '<div class="p-foot"><span class="p-domain">' + esc(p.domainNote) + '</span>' +
          '<button type="button" class="btn soft sm" data-apply-product="' + p.id + '">계산기·마진에 적용</button></div>' +
      '</article>';
    }).join('');

    /* 초기 투자 비교 */
    var maxInit = 1000;
    var clsMap = { gold: 'gold', teal: '', royal: 'royal', indigo: 'royal', emerald: 'em' };
    el('cmpInit').innerHTML = D.products.map(function (p) {
      var mid = (p.initMin + p.initMax) / 2;
      var w = clamp(mid / maxInit * 100, 4, 100);
      return '<div class="bar-row"><span class="b-name">' + ic(p.icon, 'sm') + ' ' + esc(p.short) + '</span>' +
        '<span class="bar-track"><span class="bar-fill ' + clsMap[p.theme] + '" style="width:' + w.toFixed(1) + '%"></span></span>' +
        '<span class="b-val">' + p.initMin + '~' + p.initMax + '만</span></div>';
    }).join('');

    /* 회전 · 감가 */
    var riskHtml = '<div class="hint" style="margin:0 0 6px;font-weight:800;color:var(--teal-d)">재고 회전 — 짧을수록 유리</div>';
    D.products.forEach(function (p) {
      var avg = (p.turnoverDays[0] + p.turnoverDays[1]) / 2;
      var w = avg === 0 ? 3 : clamp(avg / 30 * 100, 3, 100);
      var lbl = p.turnoverDays[0] === 0 ? '즉시(용역)' : p.turnoverDays[0] + '~' + p.turnoverDays[1] + '일';
      riskHtml += '<div class="bar-row"><span class="b-name">' + esc(p.short) + '</span><span class="bar-track"><span class="bar-fill em" style="width:' + w.toFixed(1) + '%"></span></span><span class="b-val">' + lbl + '</span></div>';
    });
    riskHtml += '<div class="hint" style="margin:14px 0 8px;font-weight:800;color:var(--rose-d)">감가 위험 — 낮을수록 유리 (5점 만점)</div>';
    D.products.forEach(function (p) {
      var lbl = p.depreciation <= 2 ? '낮음' : (p.depreciation === 3 ? '보통' : '높음');
      riskHtml += '<div class="bar-row"><span class="b-name">' + esc(p.short) + '</span><span>' + dots(p.depreciation, 5, 'rose') + '</span><span class="b-val">' + p.depreciation + '/5 · ' + lbl + '</span></div>';
    });
    el('cmpRisk').innerHTML = riskHtml;

    $$('[data-apply-product]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-apply-product');
        applyProduct(id, true);
      });
    });
  }

  function applyProduct(id, go) {
    var p = D.products.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    if (p.preset) { /* noop */ }
    var preset = MARGIN_PRESETS[id]; if (preset) {
      el('mTicket').value = preset.ticket; el('mFreq').value = preset.freq; el('mCost').value = preset.cost;
      el('mShip').value = preset.ship; el('mLoss').value = preset.loss; el('mLabor').value = preset.labor;
      updateMargin();
    }
    el('calcContract').value = p.monthlyTicket * 12 * 10000;   /* 권장 월 단가 × 12개월 */
    updateCalc();
    if (go) { setTab('calc', true); toast(p.name + ' 기준으로 연간 도급액(' + wonShort(p.monthlyTicket * 12 * 10000) + ')과 마진 기본값을 채웠습니다'); }
  }

  /* =========================================================================
     2. 부담금 · 감면 계산기
     ========================================================================= */
  function readCalc() {
    var c = {
      type: (document.querySelector('input[name="calcType"]:checked') || {}).value || 'private',
      workers: Math.max(0, Math.floor(num(el('calcWorkers').value, 0))),
      disabled: Math.max(0, Math.floor(num(el('calcDisabled').value, 0))),
      severe: Math.max(0, Math.floor(num(el('calcSevere').value, 0))),
      contract: Math.max(0, num(el('calcContract').value, 0)),
      partnerDisabled: Math.max(0, Math.floor(num(el('calcPartnerDisabled').value, 0))),
      partnerSevere: Math.max(0, Math.floor(num(el('calcPartnerSevere').value, 0))),
      revenue: Math.max(0, num(el('calcPartnerRevenue').value, 0))
    };
    return c;
  }

  function computeCalc(c) {
    var warns = [];
    var rate = c.type === 'public' ? 3.8 : 3.1;
    var severe = c.severe, pSevere = c.partnerSevere;
    if (severe > c.disabled) { severe = c.disabled; warns.push('중증 장애인 수가 전체 고용 인원보다 커서 전체 인원(' + c.disabled + '명)으로 맞췄습니다.'); }
    if (pSevere > c.partnerDisabled) { pSevere = c.partnerDisabled; warns.push('대상 사업장의 중증 인원이 장애인 근로자 수보다 커서 근로자 수로 맞췄습니다.'); }

    var recognized = (c.disabled - severe) + severe * 2;
    var duty = Math.floor(c.workers * rate / 100);           /* 월 의무고용인원 = 상시근로자 × 31/1000(소수점 버림) */
    var shortfall = Math.max(0, duty - recognized);

    var base = 0, tierKey = 'none', tierLabel = '—';
    if (duty > 0) {
      if (recognized <= 0) { base = 2156880; tierKey = 'none'; tierLabel = '장애인을 한 명도 고용하지 않은 경우'; }
      else if (recognized >= Math.floor(duty * 0.75)) { base = 1295000; tierKey = 'over34'; tierLabel = '의무고용인원의 3/4 이상 고용'; }
      else if (recognized >= Math.floor(duty * 0.5)) { base = 1372700; tierKey = 'half34'; tierLabel = '1/2 이상 ~ 3/4 미만 고용'; }
      else if (recognized >= Math.floor(duty * 0.25)) { base = 1554000; tierKey = 'quarter12'; tierLabel = '1/4 이상 ~ 1/2 미만 고용'; }
      else { base = 1813000; tierKey = 'under14'; tierLabel = '1/4 미만 고용 (1명 이상)'; }
    }

    var levyEligible = c.workers >= 100;                    /* 월 평균 상시 100명 이상 */
    var annualLevy = levyEligible ? shortfall * base * 12 : 0;

    var pRecog = (c.partnerDisabled - pSevere) + pSevere * 2;
    var ratio = c.revenue > 0 ? Math.floor((c.contract / c.revenue) * 10000) / 10000 : 0;
    if (ratio > 1) ratio = 1;
    var monthlyCalc = ratio * pRecog * BASE;
    var annualCalc = monthlyCalc * 12;
    var capLevy = annualLevy * 0.9;
    var capContract = c.contract * 0.5;
    var exemption = Math.max(0, Math.min(annualCalc, capLevy, capContract, annualLevy));
    exemption = Math.floor(exemption / 10) * 10;
    var remaining = Math.max(0, annualLevy - exemption);
    var monthlyContract = c.contract / 12;
    var monthlyExemption = exemption / 12;
    var effectiveMonthly = monthlyContract - monthlyExemption;
    var discountRate = c.contract > 0 ? exemption / c.contract * 100 : 0;

    var cappedBy = '';
    if (exemption > 0) {
      if (exemption === Math.floor(capContract / 10) * 10 && capContract <= Math.min(annualCalc, capLevy)) cappedBy = 'contract';
      else if (capLevy <= Math.min(annualCalc, capContract)) cappedBy = 'levy';
      else cappedBy = 'calc';
    }

    return {
      type: c.type, rate: rate, workers: c.workers, disabled: c.disabled, severe: severe, recognized: recognized,
      duty: duty, shortfall: shortfall, base: base, tierKey: tierKey, tierLabel: tierLabel,
      levyEligible: levyEligible, annualLevy: annualLevy,
      contract: c.contract, partnerDisabled: c.partnerDisabled, partnerSevere: pSevere, pRecog: pRecog,
      revenue: c.revenue, ratio: ratio, monthlyCalc: monthlyCalc, annualCalc: annualCalc,
      capLevy: capLevy, capContract: capContract, exemption: exemption, remaining: remaining,
      monthlyContract: monthlyContract, monthlyExemption: monthlyExemption, effectiveMonthly: effectiveMonthly,
      discountRate: discountRate, cappedBy: cappedBy, warns: warns
    };
  }

  function updateCalc(silent) {
    var c = readCalc(); var r = computeCalc(c);
    state.calc = c; state.calcResult = { annualLevy: r.annualLevy, exemption: r.exemption, duty: r.duty, remaining: r.remaining, contract: r.contract, discountRate: r.discountRate, workers: r.workers, rate: r.rate };
    if (!silent) saveState();

    /* 경고 */
    var w = '';
    if (c.workers < 50) w += '<div class="note-box warn"><svg class="ic" aria-hidden="true"><use href="#i-warn"/></svg><div><b>상시근로자 50명 미만</b> — 장애인 의무고용 대상이 아닙니다. 부담금·감면은 0원으로 계산됩니다. 이 경우 “부담금 절감”보다 ESG·사회적 가치·지역 구매 논거로 제안하세요.</div></div>';
    else if (c.workers < 100) w += '<div class="note-box warn"><svg class="ic" aria-hidden="true"><use href="#i-warn"/></svg><div><b>상시근로자 50~99명</b> — 의무고용은 있으나 부담금 신고·납부 대상은 아닙니다(100명 이상). 부담금이 0이라 감면 효과도 없지만, 장애인 고용·표준사업장 구매 실적은 ESG 자료로 쓸 수 있습니다.</div></div>';
    if (r.duty > 0 && r.shortfall === 0) w += '<div class="note-box ok"><svg class="ic" aria-hidden="true"><use href="#i-shield"/></svg><div><b>의무고용 충족</b> — 미달 인원이 0명입니다. 초과 고용 인원은 별도로 고용장려금 대상이 될 수 있습니다.</div></div>';
    if (c.contract === 0) w += '<div class="note-box"><svg class="ic" aria-hidden="true"><use href="#i-info"/></svg><div>연계고용 도급 계약 금액이 0원이면 감면액도 0원입니다. 계산기 아래 <b>연계고용 연간 도급 계약 금액</b>을 입력하세요.</div></div>';
    if (r.exemption > 0 && r.cappedBy === 'contract') w += '<div class="note-box warn"><svg class="ic" aria-hidden="true"><use href="#i-warn"/></svg><div><b>도급액의 50% 한도에 걸렸습니다.</b> 산정 감면액 ' + wonExact(r.annualCalc) + ' 중 도급액의 50%(' + wonExact(r.capContract) + ')까지만 감면됩니다. 도급을 늘리면 감면 여력도 커집니다.</div></div>';
    if (r.exemption > 0 && r.cappedBy === 'levy') w += '<div class="note-box warn"><svg class="ic" aria-hidden="true"><use href="#i-warn"/></svg><div><b>부담금 총액의 90% 한도에 걸렸습니다.</b> 남은 부담금 ' + wonExact(r.remaining) + '은 납부해야 합니다.</div></div>';
    r.warns.forEach(function (t) { w += '<div class="note-box"><svg class="ic" aria-hidden="true"><use href="#i-info"/></svg><div>' + esc(t) + '</div></div>'; });
    el('calcWarnings').innerHTML = w;

    /* 결과 카드 */
    var recogSub = '경증 ' + (c.disabled - r.severe) + '명 + 중증 ' + r.severe + '명 × 2 = ' + r.recognized + '명';
    el('calcOut').innerHTML =
      '<div class="result-grid">' +
        '<div class="res hero-res"><div class="r-label">' + ic('shield', 'sm') + ' 예상 연간 감면액</div><div class="r-value">' + wonKo(r.exemption) + '</div><div class="r-sub">' + (r.exemption > 0 ? '산정액 · 부담금 90% · 도급액 50% 중 최소값' : '감면액 0원 — 조건을 확인하세요') + '</div></div>' +
        '<div class="res"><div class="r-label">' + ic('coin', 'sm') + ' 예상 연간 부담금 (감면 전)</div><div class="r-value">' + wonShort(r.annualLevy) + '</div><div class="r-sub">' + fmt(r.annualLevy) + '원 · 미달 ' + r.shortfall + '명 × ' + fmt(r.base) + '원 × 12개월</div></div>' +
        '<div class="res gold-res"><div class="r-label">' + ic('check', 'sm') + ' 감면 후 잔여 부담금</div><div class="r-value">' + wonShort(r.remaining) + '</div><div class="r-sub">' + fmt(r.remaining) + '원' + (r.annualLevy > 0 ? ' · 납부액의 ' + pct1(r.remaining / r.annualLevy * 100) : '') + '</div></div>' +
        '<div class="res"><div class="r-label">' + ic('users', 'sm') + ' 의무고용인원 · 미달</div><div class="r-value">' + r.duty + '<small>명</small> · ' + r.shortfall + '<small>명</small></div><div class="r-sub">상시 ' + fmt(c.workers) + '명 × ' + r.rate + '% (소수점 버림)</div></div>' +
        '<div class="res"><div class="r-label">' + ic('users', 'sm') + ' 인정 고용 인원</div><div class="r-value">' + r.recognized + '<small>명</small></div><div class="r-sub">' + recogSub + '</div></div>' +
        '<div class="res royal-res"><div class="r-label">' + ic('trend', 'sm') + ' 실질 구독 체감 단가 (월)</div><div class="r-value">' + wonShort(r.effectiveMonthly) + '</div><div class="r-sub">월 도급 ' + wonShort(r.monthlyContract) + ' − 월 감면 ' + wonShort(r.monthlyExemption) + ' · 체감 ' + pct1(r.discountRate) + ' 절감</div></div>' +
      '</div>' +
      '<div class="kv">' +
        kv('적용 부담기초액 (월·1인)', fmt(r.base) + '원', r.tierLabel) +
        kv('연계고용 감면 산정액 (연)', fmt(r.annualCalc) + '원', '수급액 비율 ' + r.ratio.toFixed(4) + ' × 인정 ' + r.pRecog + '명 × 1,295,000원 × 12개월') +
        kv('한도 ① 연간 부담금의 90%', fmt(r.capLevy) + '원', '부담금 ' + fmt(r.annualLevy) + '원 × 90%') +
        kv('한도 ② 연간 도급액의 50%', fmt(r.capContract) + '원', '도급 ' + fmt(r.contract) + '원 × 50%') +
        kv('최종 예상 감면액', fmt(r.exemption) + '원', r.cappedBy === 'contract' ? '도급액 50% 한도 적용' : (r.cappedBy === 'levy' ? '부담금 90% 한도 적용' : (r.exemption > 0 ? '산정액 그대로 적용' : '—')), 'total') +
        kv('감면 후 잔여 부담금', fmt(r.remaining) + '원', '부담금 − 최종 감면액', 'total') +
      '</div>';

    el('calcFormulaLevy').textContent = '연간 부담금 = 미달 고용인원(' + r.shortfall + '명) × 부담기초액(' + fmt(r.base) + '원) × 12개월 = ' + fmt(r.annualLevy) + '원';
    el('calcFormulaExempt').textContent = '월 감면액 = 수급액 비율(' + r.ratio.toFixed(4) + ') × 인정 장애인근로자(' + r.pRecog + '명) × 1,295,000원 = ' + fmt(r.monthlyCalc) + '원 → 연 ' + fmt(r.annualCalc) + '원';
    el('calcFormulaCap').textContent = '최종 감면액 = min(산정 ' + fmt(r.annualCalc) + '원, 부담금 90% ' + fmt(r.capLevy) + '원, 도급액 50% ' + fmt(r.capContract) + '원) = ' + fmt(r.exemption) + '원';

    el('calcQuick').innerHTML =
      kv('월 도급액', wonExact(r.monthlyContract)) +
      kv('월 예상 감면액', wonExact(r.monthlyExemption)) +
      kv('실질 월 구독 부담', wonExact(r.effectiveMonthly)) +
      kv('도급 대비 체감 절감률', pct1(r.discountRate));

    el('calcYearBadge').textContent = r.type === 'public' ? '공공 3.8% · 2026 고시 기준' : '민간 3.1% · 2026 고시 기준';
  }

  function kv(k, v, sub, cls) {
    return '<div class="kv-row ' + (cls || '') + '"><div class="k">' + k + (sub ? '<small>' + sub + '</small>' : '') + '</div><div class="v ' + (cls === 'minus' ? 'minus' : '') + '">' + v + '</div></div>';
  }

  var CALC_PRESETS = {
    '150': { type: 'private', workers: 150, disabled: 2, severe: 0, contract: 15000000, partnerDisabled: 8, partnerSevere: 3, revenue: 100000000 },
    '300': { type: 'private', workers: 300, disabled: 3, severe: 0, contract: 20000000, partnerDisabled: 10, partnerSevere: 5, revenue: 120000000 },
    '1000': { type: 'private', workers: 1000, disabled: 8, severe: 2, contract: 60000000, partnerDisabled: 15, partnerSevere: 7, revenue: 300000000 }
  };
  function fillCalc(p) {
    $$('input[name="calcType"]').forEach(function (r) { r.checked = (r.value === p.type); });
    el('calcWorkers').value = p.workers; el('calcDisabled').value = p.disabled; el('calcSevere').value = p.severe;
    el('calcContract').value = p.contract; el('calcPartnerDisabled').value = p.partnerDisabled;
    el('calcPartnerSevere').value = p.partnerSevere; el('calcPartnerRevenue').value = p.revenue;
    updateCalc();
  }

  /* =========================================================================
     3. 마진 설계기
     ========================================================================= */
  var MARGIN_PRESETS = {
    flower:   { ticket: 150000, freq: 2, cost: 72000,  ship: 6000,  loss: 5, labor: 1200000, clients: 15 },
    coffee:   { ticket: 120000, freq: 3, cost: 68000,  ship: 4000,  loss: 1, labor: 1000000, clients: 12 },
    hygiene:  { ticket: 250000, freq: 1, cost: 90000,  ship: 20000, loss: 0, labor: 1200000, clients: 12 },
    office:   { ticket: 90000,  freq: 3, cost: 42000,  ship: 3000,  loss: 2, labor: 900000,  clients: 10 },
    facility: { ticket: 350000, freq: 1, cost: 150000, ship: 20000, loss: 0, labor: 1500000, clients: 12 }
  };

  function readMargin() {
    return {
      ticket: Math.max(0, num(el('mTicket').value, 0)), freq: Math.max(1, Math.floor(num(el('mFreq').value, 1))),
      clients: Math.max(1, Math.floor(num(el('mClients').value, 1))), cost: Math.max(0, num(el('mCost').value, 0)),
      ship: Math.max(0, num(el('mShip').value, 0)), labor: Math.max(0, num(el('mLabor').value, 0)),
      loss: clamp(num(el('mLoss').value, 0), 0, 100)
    };
  }
  function marginAt(m, clients) {
    var rev = m.ticket * m.freq * clients;
    var cogs = m.cost * m.freq * clients * (1 + m.loss / 100);
    var ship = m.ship * m.freq * clients;
    var op = rev - cogs - ship - m.labor;
    return { rev: rev, cogs: cogs, ship: ship, labor: m.labor, op: op, rate: rev > 0 ? op / rev * 100 : 0 };
  }
  function updateMargin(silent) {
    var m = readMargin(); var cur = marginAt(m, m.clients);
    state.margin = m; if (!silent) saveState();

    var contrib = (m.ticket - m.cost * (1 + m.loss / 100) - m.ship) * m.freq;
    var bep = contrib > 0 ? Math.ceil(m.labor / contrib) : Infinity;
    var arr = cur.rev * 12;
    var bepTxt = isFinite(bep) ? bep + '곳' : '불가';
    var bepSub = isFinite(bep) ? '월 인건비 ' + wonShort(m.labor) + ' ÷ 거래처당 월 기여이익 ' + wonShort(contrib) : '거래처당 기여이익이 0 이하 — 단가·원가를 점검하세요';

    var badge = el('marginBadge');
    if (cur.op > 0) { badge.textContent = '흑자'; badge.className = 'badge em'; }
    else if (cur.op === 0) { badge.textContent = '손익분기'; badge.className = 'badge gold'; }
    else { badge.textContent = '적자'; badge.className = 'badge rose'; }

    el('marginOut').innerHTML =
      '<div class="result-grid">' +
        '<div class="res ' + (cur.op >= 0 ? 'hero-res' : 'rose-res') + '"><div class="r-label">' + ic('trend', 'sm') + ' 월 영업이익</div><div class="r-value">' + wonKo(cur.op) + '</div><div class="r-sub">영업이익률 ' + pct1(cur.rate) + ' · 거래처 ' + m.clients + '곳 기준</div></div>' +
        '<div class="res"><div class="r-label">' + ic('coin', 'sm') + ' 월 매출</div><div class="r-value">' + wonShort(cur.rev) + '</div><div class="r-sub">객단가 ' + wonExact(m.ticket) + ' × 월 ' + m.freq + '회 × ' + m.clients + '곳</div></div>' +
        '<div class="res gold-res"><div class="r-label">' + ic('chart', 'sm') + ' 연간 반복매출 (ARR)</div><div class="r-value">' + wonShort(arr) + '</div><div class="r-sub">월 매출 × 12개월 · 재계약이 유지된다는 가정</div></div>' +
        '<div class="res"><div class="r-label">' + ic('scale', 'sm') + ' 손익분기 거래처 수</div><div class="r-value">' + bepTxt + '</div><div class="r-sub">' + bepSub + '</div></div>' +
        '<div class="res"><div class="r-label">' + ic('users', 'sm') + ' 거래처당 월 기여이익</div><div class="r-value">' + wonShort(contrib) + '</div><div class="r-sub">(객단가 − 원가×(1+손실률) − 배송비) × 월 횟수</div></div>' +
        '<div class="res ' + (m.clients >= bep ? '' : 'royal-res') + '"><div class="r-label">' + ic('check', 'sm') + ' 현재 상태</div><div class="r-value" style="font-size:1.05rem">' + (m.clients >= bep ? '손익분기 이상' : '거래처 ' + (isFinite(bep) ? (bep - m.clients) : '—') + '곳 부족') + '</div><div class="r-sub">현재 ' + m.clients + '곳 · 손익분기 ' + bepTxt + '</div></div>' +
      '</div>';

    /* 매출 구성 막대 */
    var total = cur.rev > 0 ? cur.rev : 1;
    var segs = [
      { name: '원가+손실', val: cur.cogs, color: '#0f766e', cls: '' },
      { name: '배송비', val: cur.ship, color: '#60a5fa', cls: 'royal' },
      { name: '인건비', val: cur.labor, color: '#c9a227', cls: 'gold' },
      { name: '영업이익', val: Math.max(0, cur.op), color: '#10b981', cls: 'em' }
    ];
    var stack = '<div class="stack-bar">';
    segs.forEach(function (s) { stack += '<span style="width:' + (clamp(s.val / total * 100, 0, 100)).toFixed(1) + '%;background:' + s.color + '"></span>'; });
    stack += '</div><div class="stack-legend">' + segs.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + s.name + ' ' + wonShort(s.val) + ' (' + pct1(s.val / total * 100) + ')</span>'; }).join('') + '</div>';
    var barHtml = stack;
    barHtml += '<div style="margin-top:12px">' +
      row('월 매출', cur.rev, cur.rev, 'em') +
      row('원가 + 손실', cur.cogs, total, '') +
      row('배송비', cur.ship, total, 'royal') +
      row('인건비 (고정)', cur.labor, total, 'gold') +
      row('영업이익', cur.op, total, cur.op >= 0 ? 'em' : 'rose') +
      '</div>';
    if (cur.op < 0) barHtml += '<div class="note-box rose" style="margin-top:10px"><svg class="ic" aria-hidden="true"><use href="#i-warn"/></svg><div>영업이익이 <b>적자</b>입니다. 손익분기 거래처 수(' + bepTxt + ')를 넘기거나 객단가·원가를 조정하세요.</div></div>';
    el('marginBars').innerHTML = barHtml;

    /* 거래처 수별 표 */
    var rowsC = [5, 10, 20, 30];
    if (isFinite(bep) && rowsC.indexOf(bep) < 0 && bep <= 60) rowsC.push(bep);
    if (rowsC.indexOf(m.clients) < 0) rowsC.push(m.clients);
    rowsC = rowsC.filter(function (v, i, a) { return a.indexOf(v) === i && v > 0; }).sort(function (a, b) { return a - b; });
    var th = '<thead><tr><th>거래처</th><th>월 매출</th><th>월 영업이익</th><th>이익률</th></tr></thead><tbody>';
    rowsC.forEach(function (n) {
      var r = marginAt(m, n);
      var hl = (n === m.clients) ? ' class="hl"' : '';
      th += '<tr' + hl + '><td>' + n + '곳' + (n === m.clients ? ' (현재)' : '') + (isFinite(bep) && n === bep ? ' ⚑ BEP' : '') + '</td><td class="num">' + wonShort(r.rev) + '</td><td class="num" style="color:' + (r.op >= 0 ? '#047857' : '#9f1239') + '">' + wonShort(r.op) + '</td><td class="num">' + pct1(r.rate) + '</td></tr>';
    });
    th += '</tbody>';
    el('marginTable').innerHTML = th;

    function row(name, val, base, cls) {
      var w = base > 0 ? clamp(Math.abs(val) / base * 100, 0, 100) : 0;
      return '<div class="bar-row"><span class="b-name">' + name + '</span><span class="bar-track"><span class="bar-fill ' + cls + '" style="width:' + w.toFixed(1) + '%"></span></span><span class="b-val">' + wonShort(val) + '</span></div>';
    }
  }

  function renderMarginPresets() {
    el('marginPresets').innerHTML = D.products.map(function (p, i) {
      return '<label><input type="radio" name="marginPreset" value="' + p.id + '"' + (p.id === 'flower' ? ' checked' : '') + '><span>' + ic(p.icon, 'sm') + ' ' + esc(p.short) + '</span></label>';
    }).join('');
    $$('input[name="marginPreset"]').forEach(function (r) {
      r.addEventListener('change', function () {
        var pr = MARGIN_PRESETS[r.value]; if (!pr) return;
        el('mTicket').value = pr.ticket; el('mFreq').value = pr.freq; el('mCost').value = pr.cost;
        el('mShip').value = pr.ship; el('mLoss').value = pr.loss; el('mLabor').value = pr.labor; el('mClients').value = pr.clients;
        updateMargin();
        var p = D.products.filter(function (x) { return x.id === r.value; })[0];
        toast(p.name + ' 프리셋을 적용했습니다');
      });
    });
  }

  /* =========================================================================
     4. 리스크 비교기
     ========================================================================= */
  function readRisk() {
    return {
      bInit: Math.max(0, num(el('rB2bInit').value, 0)), bRev: Math.max(0, num(el('rB2bRev').value, 0)),
      bCost: clamp(num(el('rB2bCost').value, 0), 0, 100), bFix: Math.max(0, num(el('rB2bFix').value, 0)),
      bResale: clamp(num(el('rB2bResale').value, 0), 0, 100),
      uInit: Math.max(0, num(el('rUnInit').value, 0)), uRev: Math.max(0, num(el('rUnRev').value, 0)),
      uCost: clamp(num(el('rUnCost').value, 0), 0, 100), uFix: Math.max(0, num(el('rUnFix').value, 0)),
      uMach: clamp(num(el('rUnMachShare').value, 0), 0, 100), uMachResale: clamp(num(el('rUnMachResale').value, 0), 0, 100)
    };
  }
  function updateRisk(silent) {
    var x = readRisk(); state.risk = x; if (!silent) saveState();

    var bp = x.bRev * (1 - x.bCost / 100) - x.bFix;         /* 만원 / 월 */
    var up = x.uRev * (1 - x.uCost / 100) - x.uFix;
    var bPay = bp > 0 ? x.bInit / bp : Infinity;
    var uPay = up > 0 ? x.uInit / up : Infinity;
    var b24 = -x.bInit + bp * 24;
    var u24 = -x.uInit + up * 24;
    var bResaleVal = x.bInit * x.bResale / 100;
    var uResaleVal = x.uInit * (x.uMach / 100) * (x.uMachResale / 100);
    var bSunk = x.bInit - bResaleVal;
    var uSunk = x.uInit - uResaleVal;

    el('riskOut').innerHTML =
      '<div class="result-grid">' +
        '<div class="res hero-res"><div class="r-label">' + ic('box', 'sm') + ' B2B 구독 · 24개월 누적손익</div><div class="r-value">' + (b24 >= 0 ? '+' : '') + wonKo(b24 * 10000) + '</div><div class="r-sub">월 영업이익 ' + wonShort(bp * 10000) + ' × 24 − 초기 투자 ' + man(x.bInit) + '</div></div>' +
        '<div class="res ' + (u24 >= 0 ? 'gold-res' : 'rose-res') + '"><div class="r-label">' + ic('building', 'sm') + ' 무인매장 · 24개월 누적손익</div><div class="r-value">' + (u24 >= 0 ? '+' : '') + wonKo(u24 * 10000) + '</div><div class="r-sub">월 영업이익 ' + wonShort(up * 10000) + ' × 24 − 초기 투자 ' + man(x.uInit) + '</div></div>' +
        '<div class="res"><div class="r-label">' + ic('clock', 'sm') + ' B2B 원금 회수</div><div class="r-value">' + (isFinite(bPay) ? (Math.round(bPay * 10) / 10) + '<small>개월</small>' : '회수 불가') + '</div><div class="r-sub">' + (isFinite(bPay) ? '초기 투자 ÷ 월 영업이익' : '월 영업이익이 0 이하') + '</div></div>' +
        '<div class="res ' + (isFinite(uPay) ? '' : 'rose-res') + '"><div class="r-label">' + ic('clock', 'sm') + ' 무인매장 원금 회수</div><div class="r-value">' + (isFinite(uPay) ? (Math.round(uPay * 10) / 10) + '<small>개월</small>' : '회수 불가') + '</div><div class="r-sub">' + (isFinite(uPay) ? '초기 투자 ÷ 월 영업이익' : '월 영업이익이 0 이하 — 고정비가 매출을 잠식') + '</div></div>' +
        '<div class="res"><div class="r-label">' + ic('trend', 'sm') + ' B2B 월 영업이익</div><div class="r-value">' + wonShort(bp * 10000) + '</div><div class="r-sub">매출 ' + man(x.bRev) + ' × ' + pct1(100 - x.bCost) + ' − 고정비 ' + man(x.bFix) + ' (임대료 0)</div></div>' +
        '<div class="res"><div class="r-label">' + ic('trend', 'sm') + ' 무인매장 월 영업이익</div><div class="r-value">' + wonShort(up * 10000) + '</div><div class="r-sub">매출 ' + man(x.uRev) + ' × ' + pct1(100 - x.uCost) + ' − 고정비 ' + man(x.uFix) + '</div></div>' +
      '</div>' +
      '<div class="kv">' +
        kv('폐업 시 돌려받는 돈 — B2B 구독', man(Math.round(bResaleVal)), '초기 투자 ' + man(x.bInit) + ' × 회수율 ' + x.bResale + '% (재고·설비·거래처)') +
        kv('폐업 시 돌려받는 돈 — 무인매장', man(Math.round(uResaleVal)), '기계 비중 ' + x.uMach + '% × 잔존가치율 ' + x.uMachResale + '% · 인테리어는 회수 0') +
        kv('회수 불가 매몰비용 — B2B 구독', man(Math.round(bSunk)), '초기 투자 − 회수액') +
        kv('회수 불가 매몰비용 — 무인매장', man(Math.round(uSunk)), '초기 투자 − 회수액', 'total') +
      '</div>';

    var gap = b24 - u24;
    var concl = '';
    if (gap > 0) concl = '같은 조건이라면 <b>24개월 뒤 B2B 무점포 정기구독이 ' + wonShort(gap * 10000) + ' 더 남습니다.</b>';
    else if (gap < 0) concl = '이 조건에서는 무인매장이 ' + wonShort(-gap * 10000) + ' 앞섭니다. 다만 초기 투자의 ' + pct1(uSunk / (x.uInit || 1) * 100) + '가 회수 불가 매몰비용이고, 폐업 시절 중고 기기 값은 더 떨어질 수 있습니다.';
    else concl = '두 사업의 24개월 누적손익이 같습니다.';
    var pctSunk = x.uInit > 0 ? uSunk / x.uInit * 100 : 0;
    el('riskOut').insertAdjacentHTML('beforeend',
      '<div class="note-box ' + (gap >= 0 ? 'ok' : 'warn') + '" style="margin-top:12px"><svg class="ic" aria-hidden="true"><use href="#i-' + (gap >= 0 ? 'shield' : 'warn') + '"/></svg><div>' + concl +
      ' 무인매장은 초기 투자의 <b>' + pct1(pctSunk) + '</b>가 문을 닫을 때 회수되지 않는 구조입니다(셀프사진관 키오스크 신품 1,000만 원+ → 중고 200~300만 원, 급매 100만 원대 보도).</div></div>');

    /* 24개월 누적손익 차트 */
    renderRiskChart(x, bp, up);

    /* 데이터 근거 카드 */
    el('riskFacts').innerHTML = D.riskFacts.map(function (f) {
      return '<div class="flag-card"><div class="f-top">' + ic(f.label.indexOf('B2B') >= 0 || f.label.indexOf('재계약') >= 0 ? 'trend' : 'building') + '<h4>' + esc(f.label) + '</h4></div>' +
        '<div class="f-head">' + esc(f.value) + '</div><p class="hint" style="margin:0 0 6px">' + esc(f.sub) + '</p>' +
        '<div class="f-lesson"><b>출처</b> ' + esc(f.src) + '</div></div>';
    }).join('');
  }

  function renderRiskChart(x, bp, up) {
    var W = 640, H = 280, L = 62, R = 16, T = 16, B = 30;
    var iw = W - L - R, ih = H - T - B;
    var bY = [], uY = [], m;
    for (m = 0; m <= 24; m++) { bY.push(-x.bInit + bp * m); uY.push(-x.uInit + up * m); }
    var all = bY.concat(uY).concat([0]);
    var minY = Math.min.apply(null, all), maxY = Math.max.apply(null, all);
    if (minY === maxY) { maxY += 1; minY -= 1; }
    var pad = (maxY - minY) * 0.08; minY -= pad; maxY += pad;
    var sx = function (mm) { return L + mm / 24 * iw; };
    var sy = function (v) { return T + (maxY - v) / (maxY - minY) * ih; };

    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="B2B 정기구독과 무인매장의 24개월 누적 손익 비교 선 그래프">';
    svg += '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="14" fill="#ffffff" opacity=".65"/>';
    for (var g = 0; g <= 4; g++) {
      var gv = minY + (maxY - minY) * g / 4, gy = sy(gv);
      svg += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="#0f766e" stroke-opacity=".10" stroke-width="1"/>';
      svg += '<text x="' + (L - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="10" font-weight="700" fill="#55707f">' + Math.round(gv).toLocaleString('ko-KR') + '</text>';
    }
    var zy = sy(0);
    svg += '<line x1="' + L + '" y1="' + zy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + zy.toFixed(1) + '" stroke="#0c2230" stroke-opacity=".45" stroke-width="1.4" stroke-dasharray="4 3"/>';
    [0, 6, 12, 18, 24].forEach(function (mm) {
      svg += '<text x="' + sx(mm).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#55707f">' + (mm === 0 ? '개업' : mm + '개월') + '</text>';
    });
    function poly(arr, color) { return '<polyline fill="none" stroke="' + color + '" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" points="' + arr.map(function (v, i) { return sx(i).toFixed(1) + ',' + sy(v).toFixed(1); }).join(' ') + '"/>'; }
    svg += poly(uY, '#c9a227');
    svg += poly(bY, '#0f766e');
    svg += '<circle cx="' + sx(24).toFixed(1) + '" cy="' + sy(bY[24]).toFixed(1) + '" r="5" fill="#0f766e" stroke="#fff" stroke-width="2"/>';
    svg += '<circle cx="' + sx(24).toFixed(1) + '" cy="' + sy(uY[24]).toFixed(1) + '" r="5" fill="#c9a227" stroke="#fff" stroke-width="2"/>';
    svg += '<circle cx="' + sx(0).toFixed(1) + '" cy="' + sy(bY[0]).toFixed(1) + '" r="4.5" fill="#0f766e"/><circle cx="' + sx(0).toFixed(1) + '" cy="' + sy(uY[0]).toFixed(1) + '" r="4.5" fill="#c9a227"/>';
    var bLab = (bY[24] >= 0 ? '+' : '') + Math.round(bY[24]).toLocaleString('ko-KR') + '만';
    var uLab = (uY[24] >= 0 ? '+' : '') + Math.round(uY[24]).toLocaleString('ko-KR') + '만';
    var bLy = sy(bY[24]) - 10 < T + 24 ? sy(bY[24]) + 18 : sy(bY[24]) - 10;
    var uLy = sy(uY[24]) - 10 < T + 24 ? sy(uY[24]) + 18 : sy(uY[24]) - 10;
    svg += '<text x="' + (sx(24) - 8).toFixed(1) + '" y="' + bLy.toFixed(1) + '" text-anchor="end" font-size="11" font-weight="900" fill="#0b4f4a">' + bLab + '</text>';
    svg += '<text x="' + (sx(24) - 8).toFixed(1) + '" y="' + uLy.toFixed(1) + '" text-anchor="end" font-size="11" font-weight="900" fill="#8a6c16">' + uLab + '</text>';
    /* 범례 */
    svg += '<g font-size="11" font-weight="800">' +
      '<rect x="' + (L + 10) + '" y="' + (T + 6) + '" width="20" height="4" rx="2" fill="#0f766e"/><text x="' + (L + 36) + '" y="' + (T + 13) + '" fill="#0b4f4a">B2B 무점포 정기구독</text>' +
      '<rect x="' + (L + 180) + '" y="' + (T + 6) + '" width="20" height="4" rx="2" fill="#c9a227"/><text x="' + (L + 206) + '" y="' + (T + 13) + '" fill="#8a6c16">무인매장 · 셀프사진관</text></g>';
    svg += '<text x="' + (W - R) + '" y="' + (T + 13) + '" text-anchor="end" font-size="10" font-weight="700" fill="#55707f">단위: 만원 · 누적손익</text>';
    svg += '</svg>';
    el('riskChart').innerHTML = svg;
  }

  /* =========================================================================
     5. 제안서 생성기
     ========================================================================= */
  function renderProductSelect() {
    el('pProduct').innerHTML = D.products.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
  }
  function readProposal() {
    return {
      company: (el('pCompany').value || '대상 기업').trim(), industry: (el('pIndustry').value || '업종').trim(),
      workers: Math.max(1, Math.floor(num(el('pWorkers').value, 1))), contact: (el('pContact').value || '담당자님').trim(),
      productId: el('pProduct').value, levy: Math.max(0, num(el('pLevy').value, 0)), exemption: Math.max(0, num(el('pExemption').value, 0)),
      contract: Math.max(0, num(el('pContract').value, 0)), sender: (el('pSender').value || '지역 연계고용 공급기업 담당자').trim()
    };
  }
  function renderProposal(silent) {
    var p = readProposal(); state.proposal = p; if (!silent) saveState();
    var prod = D.products.filter(function (x) { return x.id === p.productId; })[0] || D.products[0];
    var rate = 3.1, duty = Math.floor(p.workers * rate / 100);
    var monthly = p.contract / 12;
    var discount = p.contract > 0 ? Math.min(100, p.exemption / p.contract * 100) : 0;
    var dutyTxt = '약 ' + duty + '명';
    var pRateTxt = p.workers * rate / 100 - duty;

    var email =
      '[제안] 장애인 연계고용 도급 — ' + p.company + ' 고용부담금 부담을 줄이는 ' + prod.name + ' 정기 납품\n\n' +
      p.contact + ', 안녕하세요.\n' +
      p.company + '의 ' + p.industry + ' 현장에 정기 납품을 제안드리는 ' + p.sender + '입니다.\n\n' +
      '저희는 장애인 직업재활시설·장애인 표준사업장(연계고용 대상 사업장)에서 생산·제공하는 ' + prod.name + '을(를) 기업 정기구독 형태로 공급하고 있습니다.\n' +
      '「장애인고용촉진 및 직업재활법」 제33조의 연계고용 제도를 활용하면, 같은 납품이라도 기업의 장애인 고용부담금을 줄이는 효과가 함께 생깁니다.\n\n' +
      '■ ' + p.company + '에 제안드리는 내용\n' +
      '1. 납품 품목: ' + prod.name + ' — ' + prod.contract + '\n' +
      '2. 기준 규모: 상시근로자 약 ' + fmt(p.workers) + '명 → 의무고용인원 ' + dutyTxt + ' (' + rate + '% 적용, 2026년 기준)\n' +
      '3. 예상 연간 부담금: ' + (p.levy > 0 ? wonExact(p.levy) : '현재 고용 인원에 따라 산정 필요') + '\n' +
      '4. 예상 연간 감면액: ' + (p.exemption > 0 ? wonExact(p.exemption) : '도급 금액에 따라 산정 필요') + ' — 최종 감면액은 한국장애인고용공단 심사 기준에 따릅니다\n' +
      '5. 연간 도급 계약 ' + (p.contract > 0 ? wonExact(p.contract) + ' (월 ' + wonExact(monthly) + ')' : '금액 협의') + (p.exemption > 0 && p.contract > 0 ? ' · 도급 대비 예상 감면 ' + pct1(discount) : '') + '\n\n' +
      '■ 연계고용 제도 요약\n' +
      '- 감면 총액은 해당 연도 부담금 납부 총액의 90% 이내, 연간 도급액의 50% 이내\n' +
      '- 계약기간 1년 이상(국가·지자체·교육청은 3개월 이상), 하도급 금지\n' +
      '- 민간기업·공공기관은 다음 연도 1월 10일까지 공단에 감면 신청 (공공기관은 4월 30일까지 반환 신청)\n\n' +
      '■ 함께 얻는 것\n' +
      '- ESG·사회적 가치 실적: 장애인 고용 확대와 지역 사회적기업·표준사업장 판로 지원\n' +
      '- 운영 편의: 월 정기 배송으로 발주·검수·정산을 한 번에 정리\n\n' +
      '부담 없이 20분 정도 방문해 수치와 샘플을 보여드리고 싶습니다. 가능하신 날짜와 시간을 알려 주시면 맞추겠습니다.\n\n' +
      '감사합니다.\n' + p.sender + ' 드림';

    el('propEmail').textContent = email;

    var doc =
      '<div class="a4-top"><div><h1>장애인 연계고용 도급 · B2B 정기구독 제안</h1><small>고용부담금 절감과 ESG 구매를 한 계약으로</small></div>' +
      '<div style="text-align:right"><small>제안일 2026-12-24</small><br><strong>' + esc(p.sender) + '</strong></div></div>' +
      '<h2>1. 제안 요약</h2>' +
      '<p>' + esc(p.company) + '(' + esc(p.industry) + ', 상시근로자 약 ' + fmt(p.workers) + '명)의 장애인 의무고용 부담을 낮추기 위해, 연계고용 대상 사업장(장애인 직업재활시설·장애인 표준사업장)의 <strong>' + esc(prod.name) + '</strong> 정기 납품을 제안드립니다.</p>' +
      '<table class="a4-table">' +
        '<tr><th>대상 기업</th><td>' + esc(p.company) + ' · ' + esc(p.industry) + ' · 상시근로자 약 ' + fmt(p.workers) + '명</td></tr>' +
        '<tr><th>제안 품목</th><td>' + esc(prod.name) + ' — ' + esc(prod.contract) + '</td></tr>' +
        '<tr><th>의무고용인원</th><td>' + dutyTxt + ' (민간 3.1% · 2026년 기준, 소수점 버림)' + (pRateTxt > 0 ? ' · 소수 ' + round1(pRateTxt) + '명' : '') + '</td></tr>' +
        '<tr><th>예상 연간 부담금</th><td>' + (p.levy > 0 ? wonExact(p.levy) : '계산기에서 산정') + '</td></tr>' +
        '<tr><th>예상 연간 감면액</th><td>' + (p.exemption > 0 ? wonExact(p.exemption) + ' (도급액의 ' + pct1(discount) + ')' : '도급 금액에 따라 산정') + '</td></tr>' +
        '<tr><th>연간 도급 계약</th><td>' + (p.contract > 0 ? wonExact(p.contract) + ' (월 ' + wonExact(monthly) + ')' : '금액 협의') + '</td></tr>' +
      '</table>' +
      '<h2>2. 왜 연계고용인가</h2><ul>' +
        '<li>「장애인고용촉진 및 직업재활법」 제33조에 따라 연계고용 도급계약을 체결하고 생산품을 납품받으면, 대상 사업장의 장애인 근로자를 고용한 것으로 보아 부담금을 감면합니다.</li>' +
        '<li>감면 총액은 연간 부담금의 90% 이내, 연간 도급액의 50% 이내에서 결정됩니다.</li>' +
        '<li>도급계약은 1년 이상(국가·지자체·교육청은 3개월 이상)이며, 도급 내용·보수 산출내역·완성 시기를 계약서에 명시합니다.</li>' +
      '</ul>' +
      '<h2>3. 기대 효과</h2><ul>' +
        '<li>부담금 절감: 연 약 ' + (p.exemption > 0 ? wonExact(p.exemption) : '산정 예정') + ' — 최종 감면액은 한국장애인고용공단 심사 결과에 따릅니다.</li>' +
        '<li>ESG 경영: 장애인 고용 확대·사회적기업 판로 지원 실적을 내부 보고와 지속가능경영 자료로 활용할 수 있습니다.</li>' +
        '<li>운영 편의: 월 정기 배송으로 발주·검수·정산 업무를 한 번에 정리합니다.</li>' +
      '</ul>' +
      '<h2>4. 진행 절차</h2><ul>' +
        '<li>① 도급계약 체결(1년 이상) → ② 월별 납품·세금계산서·보수 지급 → ③ 다음 연도 1월 10일까지 공단에 감면 신청(국가·지자체·교육청은 4월 30일) → ④ 접수 후 15일 이내 감면 결정·통지</li>' +
      '</ul>' +
      '<h2>5. 유의사항</h2><ul>' +
        '<li>예상 금액은 입력 조건 기준 참고치이며, 실제 부담금·감면액은 상시근로자·장애인 근로자 수 변동과 공단 심사에 따라 달라집니다.</li>' +
        '<li>대상 사업장이 다른 사업장에 하도급을 준 경우 감면 대상에서 제외됩니다.</li>' +
        '<li>이 문서는 법률·세무 자문이 아니며, 계약 전 공단 관할 지사와 세무·노무 전문가의 확인을 권장합니다.</li>' +
      '</ul>' +
      '<div class="a4-sign">' + esc(p.sender) + '</div>' +
      '<div class="a4-foot">연계고용 B2B 매칭허브 (LinkedB2B Hub) v1.1에서 생성 · 2026년 고용노동부 고시(제2025-133호) 부담기초액 기준 · 고용노동부 고시 제2024-100호 감면기준</div>';
    el('proposalDoc').innerHTML = doc;
    state.proposalDocText = p.company + ' 장애인 연계고용 도급 · B2B 정기구독 제안\n\n' + el('proposalDoc').innerText;
    state.proposalEmailText = email;
  }

  function loadCalcIntoProposal() {
    var c = readCalc(); var r = computeCalc(c);
    el('pWorkers').value = c.workers; el('pLevy').value = Math.round(r.annualLevy); el('pExemption').value = Math.round(r.exemption); el('pContract').value = Math.round(c.contract);
    renderProposal();
  }

  /* =========================================================================
     6. 체크리스트
     ========================================================================= */
  var checks = {};
  function loadChecks() { try { var raw = localStorage.getItem(CHECK_KEY); checks = raw ? JSON.parse(raw) || {} : {}; } catch (e) { checks = {}; } }
  function saveChecks() { try { localStorage.setItem(CHECK_KEY, JSON.stringify(checks)); } catch (e) {} }

  function renderChecklist() {
    el('ckList').innerHTML = D.checklist.map(function (c, i) {
      var on = !!checks[c.id];
      return '<label class="check-item' + (on ? ' done' : '') + '" for="' + c.id + '">' +
        '<input type="checkbox" id="' + c.id + '" data-ck="' + c.id + '"' + (on ? ' checked' : '') + '>' +
        '<span class="check-box">' + ic('tick') + '</span>' +
        '<span class="check-body"><span class="check-title"><span class="c-num">STEP ' + (i + 1) + '</span> ' + esc(c.title) + '</span>' +
        '<p class="check-desc">' + esc(c.desc) + '</p><span class="check-tip">' + esc(c.tip) + '</span></span></label>';
    }).join('');
    $$('[data-ck]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        checks[cb.getAttribute('data-ck')] = cb.checked;
        if (!cb.checked) delete checks[cb.getAttribute('data-ck')];
        saveChecks(); updateCheckProgress();
        cb.closest('.check-item').classList.toggle('done', cb.checked);
      });
    });
    el('ckTimeline').innerHTML = D.timeline.map(function (t, i) {
      return '<div class="tl-step"><span class="tl-num">0' + (i + 1) + '</span><span class="tl-ic">' + ic(t.icon) + '</span><b>' + esc(t.step) + '</b><small>' + esc(t.text) + '</small></div>';
    }).join('');
    el('ckDocs').innerHTML = D.docs.map(function (d, i) { return '<span class="doc-chip"><b>' + (i + 1) + '</b> ' + esc(d) + '</span>'; }).join('');
    updateCheckProgress();
  }
  function updateCheckProgress() {
    var total = D.checklist.length, done = D.checklist.filter(function (c) { return !!checks[c.id]; }).length;
    el('ckCount').textContent = done + ' / ' + total;
    el('ckProgress').style.width = (total ? done / total * 100 : 0) + '%';
  }

  /* =========================================================================
     7. 시장 조사
     ========================================================================= */
  function renderResearch() {
    var f = D.flip;
    el('flipCard').innerHTML =
      '<div class="card-head"><h3><span class="ci">' + ic('flower') + '</span> 국내 대표 사례 — ' + esc(f.name) + ' <small>꽃 정기구독 + 청각장애 플로리스트 고용</small></h3><span class="badge gold">' + esc(f.badge) + '</span></div>' +
      '<p style="font-size:.9rem;color:var(--ink2)">' + esc(f.summary) + '</p>' +
      '<div class="p-stats" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin:10px 0 4px">' +
        f.numbers.map(function (n) { return '<div><dt>' + esc(n.label) + '</dt><dd style="white-space:normal;font-size:.86rem">' + esc(n.value) + '</dd></div>'; }).join('') +
      '</div>' +
      '<p class="hint" style="margin-top:8px">' + esc(f.founded) + ' · ' + esc(f.ceo) + ' · 가격: ' + esc(f.price) + '</p>' +
      '<div class="table-wrap" style="margin-top:10px"><table class="compare-table"><thead><tr><th>시점</th><th>주요 변화</th></tr></thead><tbody>' +
        f.timeline.map(function (t) { return '<tr><td>' + esc(t.date) + '</td><td>' + esc(t.text) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<div class="note-box warn" style="margin-top:12px"><svg class="ic" aria-hidden="true"><use href="#i-bulb"/></svg><div><b>배울 점</b> — ' + esc(f.takeaway) + '</div></div>';

    var L = D.legal, S = D.stats;
    var h = '';

    h += '<h4 style="font-size:.9rem;font-weight:900;margin:6px 0 4px;color:var(--teal-d)">① 의무고용률 (연도별)</h4>';
    h += '<div class="table-wrap"><table class="compare-table"><thead><tr><th>구분</th><th>2024</th><th>2025</th><th>2026</th><th>2027</th><th>2029~</th></tr></thead><tbody>' +
      '<tr><td>민간기업 (50명 이상)</td><td class="num">3.1%</td><td class="num">3.1%</td><td class="num">3.1%</td><td class="num">3.3%</td><td class="num">3.5%</td></tr>' +
      '<tr><td>국가·지자체·공공기관</td><td class="num">3.8%</td><td class="num">3.8%</td><td class="num">3.8%</td><td class="num">3.8%</td><td class="num">3.8%</td></tr>' +
      '</tbody></table></div>';

    h += '<h4 style="font-size:.9rem;font-weight:900;margin:16px 0 4px;color:var(--teal-d)">② 2026년 장애인 고용부담금 부담기초액 (월·1인)</h4>';
    h += '<div class="table-wrap"><table class="compare-table"><thead><tr><th>고용 수준</th><th>부담기초액</th></tr></thead><tbody>' +
      L.baseTiers.map(function (t) { return '<tr' + (t.key === 'over34' ? ' class="hl"' : '') + '><td>' + esc(t.label) + '</td><td class="num">' + fmt(t.amount) + '원</td></tr>'; }).join('') +
      '</tbody></table></div><p class="hint">고용노동부고시 제2025-133호 · 적용기간 2026.1.1~12.31 · 장애인 고용부담금 = 월 미달고용인원 × 부담기초액의 연간 합계 − 장려금 − 연계고용 감면 승인액</p>';

    h += '<h4 style="font-size:.9rem;font-weight:900;margin:16px 0 4px;color:var(--teal-d)">③ 연계고용 부담금 감면 제도</h4>';
    h += '<div class="table-wrap"><table class="compare-table"><thead><tr><th>항목</th><th>내용</th></tr></thead><tbody>' +
      '<tr><td>대상 사업장</td><td>장애인 직업재활시설(보호작업장·근로사업장 등) 또는 인증 장애인표준사업장 · <b>자회사형 표준사업장은 제외</b></td></tr>' +
      '<tr><td>계약 요건</td><td>연계고용 도급계약 1년 이상(국가·지자체·교육청 3개월 이상) · 도급내용·보수 산출내역·완성 시기 명시 · 하도급 금지</td></tr>' +
      '<tr><td>감면 산식</td><td>월 감면액 = 수급액 비율(수급액 ÷ 대상 사업장 매출) × 인정 장애인근로자 수(중증 2배) × 부담기초액 1,295,000원</td></tr>' +
      '<tr class="hl"><td>감면 한도</td><td>연간 부담금 납부 총액의 <b>90% 이내</b> · 연간 도급액의 <b>50% 이내</b> 중 작은 금액</td></tr>' +
      '<tr><td>신청 기한</td><td>민간·공공기관 <b>다음 연도 1월 10일까지</b> / 국가·지자체·교육청 4월 30일까지 · 접수 후 15일 이내 결정</td></tr>' +
      '<tr><td>감면액 추이</td><td>2022년 205.34억 → 2023년 233.32억 → 2024년 <b>254.99억 원</b> (민간 237.03억 · 공공 17.96억 · 1000인 이상 161.16억)</td></tr>' +
      '<tr><td>등록 사업장</td><td>184개소(2024) — 세탁 60 · 인쇄 27 · 식품·음료 24 · 청소·위생 17 · 기타</td></tr>' +
      '<tr><td>감면 승인</td><td>1,213건(2024) → <b>1,525건(2025)</b> (공단 자료 인용 보도)</td></tr>' +
      '</tbody></table></div>';

    h += '<h4 style="font-size:.9rem;font-weight:900;margin:16px 0 4px;color:var(--teal-d)">④ 장애인 표준사업장 현황</h4>';
    h += '<div class="table-wrap"><table class="compare-table"><thead><tr><th>연도</th><th>인증 업체 수</th><th>비고</th></tr></thead><tbody>' +
      S.standard2025.map(function (s) { return '<tr><td>' + s.year + '</td><td class="num">' + fmt(s.count) + '개소</td><td>' + (s.year === '2025' ? '장애인 근로자 34,887명 · 중증 15,645명' : '') + '</td></tr>'; }).join('') +
      '<tr class="hl"><td>2026.6</td><td class="num">' + S.standard2026Jun + '개소</td><td>인증 반납 50건(2025) — 2024년 24건의 2배</td></tr>' +
      '<tr><td>2026.9</td><td class="num">' + S.standard2026Sep.total + '개소</td><td>본점 기준 · 자회사형 ' + S.standard2026Sep.subsidiary + '개소</td></tr>' +
      '</tbody></table></div>';

    h += '<h4 style="font-size:.9rem;font-weight:900;margin:16px 0 4px;color:var(--teal-d)">⑤ B2B 구독 시장 참고 수치</h4>';
    h += '<div class="table-wrap"><table class="compare-table"><thead><tr><th>구분</th><th>수치</th><th>출처</th></tr></thead><tbody>' +
      '<tr><td>오피스 커피 구독 고객사</td><td>550개 돌파(2022) · 97%가 24개월 이상 이용</td><td>서울경제 2022-11-18</td></tr>' +
      '<tr><td>사무실 커피 원두 구독 재계약률</td><td>99% · 누적 계약 3,000건 · 누적 매출 140억(2025)</td><td>머니투데이 2025-04-09</td></tr>' +
      '<tr><td>B2B 구독 라인업</td><td>간식 · 커피 원두(100대+) · 복사용지 · 오피스용품 케어</td><td>시민일보 2026-04-13</td></tr>' +
      '<tr><td>꽃 정기구독 사례</td><td>월 3,000여 건 · 재구매율 84% · 2025 매출 10.2억</td><td>농촌여성신문 · 인크루트</td></tr>' +
      '</tbody></table></div>';
    el('statTables').innerHTML = h;

    el('globalGrid').innerHTML = D.global.map(function (g) {
      return '<div class="flag-card"><div class="f-top">' + ic(g.icon) + '<span class="badge royal">' + esc(g.country) + '</span><h4>' + esc(g.title) + '</h4></div>' +
        '<div class="f-head">' + esc(g.headline) + '</div><p class="hint" style="margin:0 0 6px">' + esc(g.org) + '</p>' +
        '<ul>' + g.points.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        '<div class="f-lesson"><b>시사점</b> ' + esc(g.lesson) + '</div></div>';
    }).join('');

    el('flagGrid').innerHTML = D.riskFacts.map(function (f2) {
      return '<div class="flag-card"><div class="f-head">' + esc(f2.label) + ' — ' + esc(f2.value) + '</div><p class="hint" style="margin:0 0 6px">' + esc(f2.sub) + '</p><div class="f-lesson"><b>출처</b> ' + esc(f2.src) + '</div></div>';
    }).join('');

    el('limitList').innerHTML = D.limits.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    el('sourceList').innerHTML = D.sources.map(function (s) {
      return '<li><span class="s-id">' + s.id + '</span><div><span class="s-org">' + esc(s.org) + '</span> — <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + '</a><span class="s-note">' + esc(s.note) + '</span></div></li>';
    }).join('');
  }

  /* =========================================================================
     초기화 · 이벤트
     ========================================================================= */
  function bindEvents() {
    $$('.fs-btn').forEach(function (b) { b.addEventListener('click', function () { setFs(b.getAttribute('data-size') | 0); }); });

    $$('.tab-btn').forEach(function (b) { b.addEventListener('click', function () { setTab(b.getAttribute('data-tab'), true); }); });
    $$('[data-go]').forEach(function (b) { b.addEventListener('click', function () { setTab(b.getAttribute('data-go'), true); }); });

    el('btnShare').addEventListener('click', function () {
      var data = { title: '연계고용 B2B 매칭허브 (LinkedB2B Hub) v1.1', text: '의무고용 부담금 감면 계산기 · B2B 정기구독 마진 설계 · 무인매장 리스크 비교 · B2B 영업 메일 키트', url: location.href };
      if (navigator.share) { navigator.share(data).catch(function () { copyText(location.href, '주소를 복사했습니다'); }); }
      else copyText(location.href, '주소를 복사했습니다');
    });

    /* 계산기 */
    ['calcWorkers', 'calcDisabled', 'calcSevere', 'calcContract', 'calcPartnerDisabled', 'calcPartnerSevere', 'calcPartnerRevenue'].forEach(function (id) {
      el(id).addEventListener('input', function () { updateCalc(); });
    });
    $$('input[name="calcType"]').forEach(function (r) { r.addEventListener('change', function () { updateCalc(); }); });
    $$('[data-calc-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = CALC_PRESETS[b.getAttribute('data-calc-preset')]; if (!p) return;
        fillCalc(p); toast('예시 조건을 적용했습니다');
      });
    });
    el('btnCalcReset').addEventListener('click', function () { fillCalc(CALC_PRESETS['300']); toast('기본값으로 되돌렸습니다'); });
    el('btnCalcToProposal').addEventListener('click', function () {
      loadCalcIntoProposal(); setTab('proposal', true); toast('계산 결과를 제안서에 반영했습니다');
    });

    /* 마진 */
    ['mTicket', 'mFreq', 'mClients', 'mCost', 'mShip', 'mLabor', 'mLoss'].forEach(function (id) {
      el(id).addEventListener('input', function () { updateMargin(); });
    });

    /* 리스크 */
    ['rB2bInit', 'rB2bRev', 'rB2bCost', 'rB2bFix', 'rB2bResale', 'rUnInit', 'rUnRev', 'rUnCost', 'rUnFix', 'rUnMachShare', 'rUnMachResale'].forEach(function (id) {
      el(id).addEventListener('input', function () { updateRisk(); });
    });

    /* 제안서 */
    ['pCompany', 'pIndustry', 'pWorkers', 'pContact', 'pLevy', 'pExemption', 'pContract', 'pSender', 'pProduct'].forEach(function (id) {
      el(id).addEventListener('input', function () { renderProposal(); });
      el(id).addEventListener('change', function () { renderProposal(); });
    });
    el('btnProposalLoad').addEventListener('click', function () { loadCalcIntoProposal(); toast('계산기 결과를 불러왔습니다'); });
    el('btnCopyEmail').addEventListener('click', function () { copyText(el('propEmail').textContent, '이메일 초안을 복사했습니다'); });
    el('btnCopyDoc').addEventListener('click', function () { copyText(el('proposalDoc').innerText, '방문 제안서를 복사했습니다'); });
    el('btnPrintDoc').addEventListener('click', function () { window.print(); });
    el('btnTxtDoc').addEventListener('click', function () {
      try {
        var blob = new Blob(['\ufeff' + (state.proposalDocText || el('proposalDoc').innerText)], { type: 'text/plain;charset=utf-8' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = '연계고용_B2B_제안서.txt'; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); document.body.removeChild(a); }, 500);
        toast('TXT 파일로 저장했습니다');
      } catch (e) { toast('저장을 지원하지 않는 환경입니다'); }
    });

    /* 체크리스트 */
    el('btnCkAll').addEventListener('click', function () {
      D.checklist.forEach(function (c) { checks[c.id] = true; }); saveChecks();
      $$('[data-ck]').forEach(function (cb) { cb.checked = true; cb.closest('.check-item').classList.add('done'); });
      updateCheckProgress(); toast('8단계를 모두 체크했습니다');
    });
    el('btnCkReset').addEventListener('click', function () {
      checks = {}; saveChecks();
      $$('[data-ck]').forEach(function (cb) { cb.checked = false; cb.closest('.check-item').classList.remove('done'); });
      updateCheckProgress(); toast('체크를 초기화했습니다');
    });
  }

  function restoreInputs() {
    if (state.calc) {
      var c = state.calc;
      $$('input[name="calcType"]').forEach(function (r) { r.checked = (r.value === (c.type || 'private')); });
      if (typeof c.workers === 'number') el('calcWorkers').value = c.workers;
      if (typeof c.disabled === 'number') el('calcDisabled').value = c.disabled;
      if (typeof c.severe === 'number') el('calcSevere').value = c.severe;
      if (typeof c.contract === 'number') el('calcContract').value = c.contract;
      if (typeof c.partnerDisabled === 'number') el('calcPartnerDisabled').value = c.partnerDisabled;
      if (typeof c.partnerSevere === 'number') el('calcPartnerSevere').value = c.partnerSevere;
      if (typeof c.revenue === 'number') el('calcPartnerRevenue').value = c.revenue;
    }
    if (state.margin) {
      var m = state.margin;
      ['ticket:mTicket', 'freq:mFreq', 'clients:mClients', 'cost:mCost', 'ship:mShip', 'labor:mLabor', 'loss:mLoss'].forEach(function (pair) {
        var kvp = pair.split(':');
        if (typeof m[kvp[0]] === 'number') el(kvp[1]).value = m[kvp[0]];
      });
    }
    if (state.risk) {
      var x = state.risk;
      [['bInit', 'rB2bInit'], ['bRev', 'rB2bRev'], ['bCost', 'rB2bCost'], ['bFix', 'rB2bFix'], ['bResale', 'rB2bResale'],
       ['uInit', 'rUnInit'], ['uRev', 'rUnRev'], ['uCost', 'rUnCost'], ['uFix', 'rUnFix'], ['uMach', 'rUnMachShare'], ['uMachResale', 'rUnMachResale']].forEach(function (p) {
        if (typeof x[p[0]] === 'number') el(p[1]).value = x[p[0]];
      });
    }
    if (state.proposal) {
      var p = state.proposal;
      if (p.company) el('pCompany').value = p.company;
      if (p.industry) el('pIndustry').value = p.industry;
      if (typeof p.workers === 'number') el('pWorkers').value = p.workers;
      if (p.contact) el('pContact').value = p.contact;
      if (p.productId) el('pProduct').value = p.productId;
      if (typeof p.levy === 'number') el('pLevy').value = p.levy;
      if (typeof p.exemption === 'number') el('pExemption').value = p.exemption;
      if (typeof p.contract === 'number') el('pContract').value = p.contract;
      if (p.sender) el('pSender').value = p.sender;
    }
  }

  function init() {
    loadState(); loadChecks();
    setFs(state.fs || 0);
    renderDashboard();
    renderMarginPresets();
    renderProductSelect();
    renderResearch();
    restoreInputs();
    updateCalc(true);
    updateMargin(true);
    updateRisk(true);
    renderProposal(true);
    renderChecklist();
    bindEvents();
    setTab(state.tab || 'dashboard', false);
    if (!(state.fs)) setFs(0);

    /* 서비스워커 등록 (shared/pwa-install.js 가 data-sw 로 등록하지만 직접 접근 시에도 보장) */
    if ('serviceWorker' in navigator && !navigator.serviceWorker.controller) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
