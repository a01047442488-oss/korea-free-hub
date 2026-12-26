/* ============================================================
   농수산무역 설계 1번지 (AgriTrade Lab 1st) v1.1 — app.js
   모든 계산·생성은 이 파일에서 자체 처리 · 외부 라이브러리 0
   ============================================================ */
(function () {
  'use strict';

  var D = window.AT_DATA;
  if (!D) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var LS = {
    model: 'at1_model_v1',
    landed: 'at1_landed_v1',
    check: 'at1_check_v1',
    briefs: 'at1_briefs_v1'
  };

  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v === null || v === undefined ? fallback : v;
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function won(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR') + '원'; }
  function num(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function man(n) {
    n = Math.round(Number(n) || 0);
    var sign = n < 0 ? '-' : '';
    n = Math.abs(n);
    if (n >= 10000) {
      var eok = Math.floor(n / 10000), rest = n % 10000;
      return sign + eok.toLocaleString('ko-KR') + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만원' : '원');
    }
    return sign + n.toLocaleString('ko-KR') + '만원';
  }
  function pct(n) { return (Math.round(Number(n) * 10) / 10).toLocaleString('ko-KR') + '%'; }
  function ico(name, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + String(name).replace(/^#/, '') + '"></use></svg>'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(iso, days) {
    if (!iso) return '';
    var p = iso.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /* ---------- 토스트 / 복사 / 인쇄 ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }
  function copyText(text, okMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        toast(ok ? (okMsg || '복사했습니다.') : '복사가 되지 않았어요. 길게 눌러 직접 복사해 주세요.');
      } catch (e) { toast('복사가 되지 않았어요. 길게 눌러 직접 복사해 주세요.'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다.'); }, fallback);
    } else { fallback(); }
  }
  function printText(title, text) {
    var sheet = $('#printSheet');
    if (!sheet) return;
    sheet.innerHTML = '';
    var h = document.createElement('h1'); h.textContent = title;
    var pre = document.createElement('pre'); pre.textContent = text;
    sheet.appendChild(h); sheet.appendChild(pre);
    setTimeout(function () { window.print(); }, 60);
  }

  /* ---------- 탭 ---------- */
  var TAB_NAMES = ['home', 'model', 'landed', 'docs', 'bench', 'cards', 'info', 'verify', 'managed'];
  function activateTab(name, updateHash) {
    if (TAB_NAMES.indexOf(name) === -1) name = 'home';
    $$('.tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && b.scrollIntoView) {
        try { b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) {}
      }
    });
    $$('.panel').forEach(function (p) {
      p.classList.toggle('active', p.id === 'panel-' + name);
    });
    if (updateHash !== false) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { location.hash = name; }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  $$('.tab-btn').forEach(function (b) {
    b.addEventListener('click', function () { activateTab(b.getAttribute('data-tab')); });
  });
  document.addEventListener('click', function (e) {
    var go = e.target.closest ? e.target.closest('[data-go]') : null;
    if (go) activateTab(go.getAttribute('data-go'));
  });

  /* ============================================================
     0. 홈 — 시장 기준 데이터
     ============================================================ */
  function renderMarket() {
    var wrap = $('#marketGrid');
    if (!wrap) return;
    wrap.innerHTML = D.market.map(function (m) {
      return '<div class="stat-card"><span class="ico-bubble blue">' + ico(m.icon) + '</span>' +
        '<div><div class="stat-label">' + m.label + '</div>' +
        '<div class="stat-value">' + m.value + '</div>' +
        '<div class="stat-sub">' + m.sub + '</div>' +
        '<div class="stat-src">출처: ' + m.src + '</div></div></div>';
    }).join('');
  }

  /* ============================================================
     1. 수익모델 시뮬레이터
     ============================================================ */
  var MD_DEFAULTS = { gmv: 100000, fee: 2.5, data: 150, sgaFee: 700, badFee: 0.3, settle: 15, equity: 5000, rate: 6, cogs: 91, waste: 4, fx: 2, invDays: 75, sgaDirect: 1200, badDirect: 2 };
  var MD_KEYS = [
    ['gmv', '#mdGmv'], ['fee', '#mdFee'], ['data', '#mdData'], ['sgaFee', '#mdSgaFee'], ['badFee', '#mdBadFee'],
    ['settle', '#mdSettle'], ['equity', '#mdEquity'], ['rate', '#mdRate'], ['cogs', '#mdCogs'], ['waste', '#mdWaste'],
    ['fx', '#mdFx'], ['invDays', '#mdInvDays'], ['sgaDirect', '#mdSgaDirect'], ['badDirect', '#mdBadDirect']
  ];

  function readModel() {
    var v = {};
    MD_KEYS.forEach(function (k) {
      var el = $(k[1]);
      var n = el ? parseFloat(el.value) : NaN;
      v[k[0]] = isNaN(n) ? MD_DEFAULTS[k[0]] : n;
    });
    return v;
  }
  function writeModel(v) {
    MD_KEYS.forEach(function (k) { var el = $(k[1]); if (el) el.value = v[k[0]]; });
  }

  function calcModel(v, cogsOverride) {
    var gmv = Math.max(0, v.gmv);
    var cogsRate = cogsOverride !== undefined ? cogsOverride : v.cogs;
    var wcf = Math.min(Math.max(v.settle, 0), 90) / 30;

    // 수수료·데이터형
    var feeRev = gmv * v.fee / 100;
    var feeBad = gmv * v.badFee / 100;
    var feeWc = gmv * wcf;
    var feeBorrow = Math.max(0, feeWc - v.equity);
    var feeInt = feeBorrow * v.rate / 100 / 12;
    var feeRevTot = feeRev + v.data;
    var feeCost = v.sgaFee + feeBad + feeInt;
    var feeProfit = feeRevTot - feeCost;

    var varRate = v.fee / 100 - v.badFee / 100 - wcf * v.rate / 100 / 12;
    var feeBep = null;
    if (v.data >= v.sgaFee) feeBep = 0;
    else if (varRate > 0) {
      var g0 = (v.sgaFee - v.data) / (v.fee / 100 - v.badFee / 100);
      if (g0 < 0) g0 = 0;
      if (g0 * wcf <= v.equity) feeBep = g0;
      else feeBep = (v.sgaFee - v.data + v.equity * v.rate / 100 / 12) / varRate;
    }

    // 직접 매입형
    var dRev = gmv;
    var dCogs = gmv * cogsRate / 100;
    var dWaste = dCogs * v.waste / 100;
    var dFx = gmv * v.fx / 100;
    var dBad = gmv * v.badDirect / 100;
    var dWc = dCogs * Math.max(v.invDays, 0) / 30 + gmv * wcf;
    var dBorrow = Math.max(0, dWc - v.equity);
    var dInt = dBorrow * v.rate / 100 / 12;
    var dCost = dCogs + dWaste + dFx + dBad + v.sgaDirect + dInt;
    var dProfit = dRev - dCost;

    return {
      gmv: gmv, cogsRate: cogsRate,
      feeRev: feeRev, feeData: v.data, feeBad: feeBad, feeWc: feeWc, feeInt: feeInt,
      feeRevTot: feeRevTot, feeSga: v.sgaFee, feeCost: feeCost, feeProfit: feeProfit, feeBep: feeBep,
      feeMargin: gmv > 0 ? feeProfit / gmv * 100 : 0,
      dRev: dRev, dCogs: dCogs, dWaste: dWaste, dFx: dFx, dBad: dBad, dSga: v.sgaDirect,
      dWc: dWc, dInt: dInt, dCost: dCost, dProfit: dProfit,
      dMargin: dRev > 0 ? dProfit / dRev * 100 : 0,
      equity: v.equity, fee: v.fee, rate: v.rate
    };
  }

  function barHtml(parts) {
    var total = 0;
    parts.forEach(function (p) { if (p.v > 0) total += p.v; });
    if (total <= 0) total = 1;
    var html = parts.filter(function (p) { return p.v > 0; }).map(function (p) {
      return '<i class="' + p.cls + '" style="width:' + (p.v / total * 100).toFixed(2) + '%"></i>';
    }).join('');
    return html;
  }
  function legendHtml(parts) {
    var total = 0;
    parts.forEach(function (p) { if (p.v > 0) total += p.v; });
    if (total <= 0) total = 1;
    return parts.filter(function (p) { return p.v > 0; }).map(function (p) {
      return '<span><em class="' + p.cls + '"></em>' + p.label + ' ' + pct(p.v / total * 100) + '</span>';
    }).join('');
  }

  function renderModel() {
    var v = readModel();
    var m = calcModel(v);
    save(LS.model, v);

    $('#mdHeroTotal').textContent = man(m.feeProfit) + ' / 월';
    $('#mdHeroSub').textContent = '거래액 ' + man(m.gmv) + ' · 수수료율 ' + pct(v.fee) + ' · 데이터 수익 ' + man(v.data) + ' · 영업이익률(거래액 대비) ' + pct(m.feeMargin);
    $('#mdHeroDirect').textContent = man(m.dProfit) + ' / 월';
    $('#mdHeroDiff').textContent = man((m.feeProfit - m.dProfit) * 12);
    $('#mdHeroBep').textContent = m.feeBep === null ? '없음 (수수료율<변동비)' : man(m.feeBep);

    // 경고 스트립
    var warn = $('#mdWarn');
    var hot = false, title = '', small = '';
    if (m.dProfit < 0 && m.cogsRate >= 88) {
      hot = true;
      title = '원가율 ' + pct(m.cogsRate) + ' 함정 — 직접 매입형은 월 ' + man(-m.dProfit) + ' 적자입니다.';
      small = '매출 ' + man(m.dRev) + ' 중 매입원가가 ' + man(m.dCogs) + ' (' + pct(m.cogsRate) + '), 여기에 폐기·환율·대손·판관비·이자를 더하면 남는 게 없습니다. 같은 거래를 수수료 ' + pct(v.fee) + '로 중개하면 월 ' + man(m.feeProfit) + '이 남습니다.';
    } else if (m.feeProfit < 0) {
      hot = true;
      title = '수수료형도 적자 — 수수료율·거래액·고정비를 조정해 보세요.';
      small = '월 고정 운영비 ' + man(v.sgaFee) + ' 대비 수수료+데이터 수익 ' + man(m.feeRevTot) + '. 손익분기 거래액은 ' + (m.feeBep === null ? '수수료율이 변동비보다 낮아 계산되지 않습니다.' : man(m.feeBep)) + '입니다.';
    } else if (m.dProfit > m.feeProfit) {
      title = '직접 매입형이 월 ' + man(m.dProfit - m.feeProfit) + ' 더 높게 나오지만, 재고 ' + man(m.dWc) + '·대손·환율 리스크를 떠안습니다.';
      small = '원가율 ' + pct(m.cogsRate) + ' 아래에서만 성립하는 결과입니다. 원가율이 2~3%p만 올라도 적자로 돌아섭니다(아래 민감도 표 확인).';
    } else {
      title = '수수료·데이터형이 월 ' + man(m.feeProfit - m.dProfit) + ' 더 남습니다 (연 ' + man((m.feeProfit - m.dProfit) * 12) + ').';
      small = '재고 ' + man(m.dWc) + '을 보유하지 않아 원가율·폐기·환율 충격에서 자유롭습니다.';
    }
    warn.className = 'warn-strip ' + (hot ? 'hot' : 'ok');
    warn.innerHTML = ico(hot ? '#ic-warning' : '#ic-check') + '<div>' + title + '<small>' + small + '</small></div>';

    // 수수료형 카드
    $('#mdFeeProfit').textContent = man(m.feeProfit) + ' / 월';
    $('#mdFeeProfit').className = 'cmp-big ' + (m.feeProfit >= 0 ? 'pos' : 'neg');
    $('#mdFeeMargin').textContent = '영업이익률(거래액 대비) ' + pct(m.feeMargin) + ' · 연 ' + man(m.feeProfit * 12);
    var feeParts = [
      { label: '고정 운영비', v: m.feeSga, cls: 'seg-sga' },
      { label: '대손', v: m.feeBad, cls: 'seg-loss' },
      { label: '이자', v: m.feeInt, cls: 'seg-vat' },
      { label: '영업이익', v: Math.max(0, m.feeProfit), cls: 'seg-profit' }
    ];
    $('#mdFeeBar').innerHTML = barHtml(feeParts);
    $('#mdFeeLegend').innerHTML = legendHtml(feeParts);
    $('#mdFeeRev1').textContent = man(m.feeRev);
    $('#mdFeeRev2').textContent = man(m.feeData);
    $('#mdFeeSga').textContent = '-' + man(m.feeSga);
    $('#mdFeeBad').textContent = '-' + man(m.feeBad);
    $('#mdFeeWc').textContent = man(m.feeWc);
    $('#mdFeeInt').textContent = '-' + man(m.feeInt);
    $('#mdFeeYear').textContent = man(m.feeProfit * 12);

    // 직접 매입형 카드
    $('#mdDirectProfit').textContent = man(m.dProfit) + ' / 월';
    $('#mdDirectProfit').className = 'cmp-big ' + (m.dProfit >= 0 ? 'pos' : 'neg');
    $('#mdDirectMargin').textContent = '영업이익률(매출 대비) ' + pct(m.dMargin) + ' · 연 ' + man(m.dProfit * 12);
    var dParts = [
      { label: '매출원가', v: m.dCogs, cls: 'seg-cost' },
      { label: '폐기·손실', v: m.dWaste, cls: 'seg-loss' },
      { label: '환율·운송', v: m.dFx, cls: 'seg-freight' },
      { label: '대손', v: m.dBad, cls: 'seg-ins' },
      { label: '판관비', v: m.dSga, cls: 'seg-sga' },
      { label: '이자', v: m.dInt, cls: 'seg-vat' },
      { label: '영업이익', v: Math.max(0, m.dProfit), cls: 'seg-profit' }
    ];
    $('#mdDirectBar').innerHTML = barHtml(dParts);
    $('#mdDirectLegend').innerHTML = legendHtml(dParts);
    $('#mdDirectRev').textContent = man(m.dRev);
    $('#mdDirectCogs').textContent = '-' + man(m.dCogs);
    $('#mdDirectWaste').textContent = '-' + man(m.dWaste);
    $('#mdDirectFx').textContent = '-' + man(m.dFx);
    $('#mdDirectBad').textContent = '-' + man(m.dBad);
    $('#mdDirectSga').textContent = '-' + man(m.dSga);
    $('#mdDirectWc').textContent = man(m.dWc);
    $('#mdDirectInt').textContent = '-' + man(m.dInt);
    $('#mdDirectYear').textContent = man(m.dProfit * 12);

    // 6개월 현금흐름
    var cashBody = $('#mdCashTable tbody');
    var rows = '';
    for (var i = 1; i <= 6; i++) {
      var fc = m.equity + m.feeProfit * i;
      var dc = m.equity + m.dProfit * i;
      var verdict = '';
      var clsD = dc < 0 ? 'neg' : '';
      if (fc >= 0 && dc >= 0) verdict = '<span class="badge-dot">둘 다 유지</span>';
      else if (fc >= 0 && dc < 0) verdict = '<span class="badge-dot warn">직접 매입형 자본잠식</span>';
      else if (fc < 0 && dc >= 0) verdict = '<span class="badge-dot warn">수수료형 적자 누적</span>';
      else verdict = '<span class="badge-dot warn">둘 다 자본잠식</span>';
      rows += '<tr><td>' + i + '개월</td><td class="' + (fc < 0 ? 'neg' : 'pos') + '">' + man(fc) + '</td><td class="' + clsD + '">' + man(dc) + '</td><td>' + verdict + '</td></tr>';
    }
    cashBody.innerHTML = rows;

    // 원가율 민감도
    var cogsBody = $('#mdCogsTable tbody');
    var cogsList = [80, 85, 88, 90, 93, 95];
    cogsBody.innerHTML = cogsList.map(function (c) {
      var mm = calcModel(v, c);
      var diff = mm.feeProfit - mm.dProfit;
      return '<tr><td><b>' + c + '%</b></td><td class="' + (mm.dProfit < 0 ? 'neg' : 'pos') + '">' + man(mm.dProfit) + '</td><td class="' + (mm.feeProfit < 0 ? 'neg' : 'pos') + '">' + man(mm.feeProfit) + '</td><td class="' + (diff < 0 ? 'neg' : 'pos') + '">' + man(diff) + '</td></tr>';
    }).join('');
  }

  function modelSummaryText() {
    var v = readModel();
    var m = calcModel(v);
    var lines = [];
    lines.push('[농수산무역 설계 1번지] 수수료·데이터형 vs 직접 매입형 손익 시뮬레이션');
    lines.push('작성일: ' + todayStr());
    lines.push('');
    lines.push('■ 공통 가정');
    lines.push('· 월 중개 거래액: ' + man(m.gmv));
    lines.push('· 보유 자기자본: ' + man(m.equity) + ' · 차입 금리: 연 ' + v.rate + '% · 정산 대기일: ' + v.settle + '일');
    lines.push('');
    lines.push('■ 수수료·데이터형 (재고 0)');
    lines.push('· 수수료율: ' + pct(v.fee) + ' → 수수료 수익 ' + man(m.feeRev) + ' + 데이터·구독 수익 ' + man(m.feeData));
    lines.push('· 고정 운영비 ' + man(m.feeSga) + ' · 대손 위험 ' + man(m.feeBad) + ' · 운전자본 ' + man(m.feeWc) + '(이자 ' + man(m.feeInt) + ')');
    lines.push('· 월 영업이익: ' + man(m.feeProfit) + ' (연 ' + man(m.feeProfit * 12) + ', 영업이익률 ' + pct(m.feeMargin) + ')');
    lines.push('· 손익분기 거래액: ' + (m.feeBep === null ? '없음(수수료율<변동비)' : man(m.feeBep)));
    lines.push('');
    lines.push('■ 직접 매입형 (재고 보유)');
    lines.push('· 매출 ' + man(m.dRev) + ' · 매출원가율 ' + pct(m.cogsRate) + ' → 매출원가 ' + man(m.dCogs));
    lines.push('· 폐기·손실 ' + man(m.dWaste) + ' · 환율·운송 ' + man(m.dFx) + ' · 대손 ' + man(m.dBad) + ' · 판관비 ' + man(m.dSga) + ' · 이자 ' + man(m.dInt));
    lines.push('· 운전자본(재고+미수): ' + man(m.dWc));
    lines.push('· 월 영업이익: ' + man(m.dProfit) + ' (연 ' + man(m.dProfit * 12) + ', 영업이익률 ' + pct(m.dMargin) + ')');
    lines.push('');
    lines.push('■ 비교');
    lines.push('· 월 차이(수수료형 - 직접매입형): ' + man(m.feeProfit - m.dProfit) + ' · 연 차이: ' + man((m.feeProfit - m.dProfit) * 12));
    lines.push('');
    lines.push('※ 사용자가 입력한 가정에 따른 참고 시뮬레이션입니다. 실제 수익을 보장하지 않으며 세금·관세·환헤지 비용은 별도입니다.');
    return lines.join('\n');
  }

  /* ============================================================
     2. 착지 원가 계산기
     ============================================================ */
  var LC_DEFAULTS = { item: 'chicken', term: 'FOB', qty: 20000, usd: 2.5, fx: 1380, mode: 'frozen_sea', freight: 260, ins: 0.35, mfn: 20, ftaRate: 0, fta: true, vat: 10, vatEx: false, clear: 180000, quar: 60000, handling: 250000, inland: 350000, target: 5200 };

  function readLanded() {
    var v = {};
    v.item = $('#lcItem').value;
    v.term = ($('.seg-btn.active[data-term]') || { getAttribute: function () { return 'FOB'; } }).getAttribute('data-term');
    v.qty = Math.max(0, parseFloat($('#lcQty').value) || 0);
    v.usd = Math.max(0, parseFloat($('#lcUsd').value) || 0);
    v.fx = Math.max(0, parseFloat($('#lcFx').value) || 0);
    v.mode = $('#lcMode').value;
    v.freight = Math.max(0, parseFloat($('#lcFreight').value) || 0);
    v.ins = Math.max(0, parseFloat($('#lcIns').value) || 0);
    v.mfn = Math.max(0, parseFloat($('#lcMfn').value) || 0);
    v.ftaRate = Math.max(0, parseFloat($('#lcFtaRate').value) || 0);
    v.fta = $('#lcFta').checked;
    v.vat = Math.max(0, parseFloat($('#lcVat').value) || 0);
    v.vatEx = $('#lcVatEx').checked;
    v.clear = Math.max(0, parseFloat($('#lcClear').value) || 0);
    v.quar = Math.max(0, parseFloat($('#lcQuar').value) || 0);
    v.handling = Math.max(0, parseFloat($('#lcHandling').value) || 0);
    v.inland = Math.max(0, parseFloat($('#lcInland').value) || 0);
    v.target = Math.max(0, parseFloat($('#lcTarget').value) || 0);
    return v;
  }

  function calcLanded(v, opts) {
    opts = opts || {};
    var fx = opts.fx !== undefined ? opts.fx : v.fx;
    var ftaOn = opts.fta !== undefined ? opts.fta : v.fta;
    var qty = v.qty, usd = v.usd, term = v.term;
    var goods = qty * usd * fx;
    var freight = 0, ins = 0, taxable = 0, duty = 0, vat = 0, fixed = 0, ftaSave = 0;
    var dutyRate = ftaOn ? Math.min(v.mfn, v.ftaRate) : v.mfn;
    var fixedUnit = qty > 0 ? (v.clear + v.quar + v.handling + v.inland) / qty : 0;

    if (term === 'DDP') {
      taxable = goods;
      dutyRate = 0; duty = 0; vat = 0; fixed = 0; ftaSave = 0;
    } else if (term === 'CIF') {
      taxable = goods;
      duty = taxable * dutyRate / 100;
      vat = v.vatEx ? 0 : (taxable + duty) * v.vat / 100;
      fixed = v.clear + v.quar + v.handling + v.inland;
      ftaSave = ftaOn ? taxable * Math.max(0, v.mfn - v.ftaRate) / 100 : 0;
    } else { // FOB
      freight = qty * v.freight;
      ins = (goods + freight) * v.ins / 100;
      taxable = goods + freight + ins;
      duty = taxable * dutyRate / 100;
      vat = v.vatEx ? 0 : (taxable + duty) * v.vat / 100;
      fixed = v.clear + v.quar + v.handling + v.inland;
      ftaSave = ftaOn ? taxable * Math.max(0, v.mfn - v.ftaRate) / 100 : 0;
    }
    var total = goods + freight + ins + duty + vat + fixed;
    var perKg = qty > 0 ? total / qty : 0;
    var margin = v.target > 0 ? (v.target - perKg) / v.target * 100 : 0;
    var bep = qty > 0 ? (taxable + duty + fixed) / qty : 0;

    // 최대 허용 FOB 단가 (목표 판매가 유지)
    var maxUsd = 0;
    if (qty > 0 && fx > 0) {
      if (term === 'DDP') maxUsd = v.target;
      else if (term === 'CIF') {
        var tC = (v.target - fixedUnit) / ((1 + dutyRate / 100) * (1 + (v.vatEx ? 0 : v.vat / 100)));
        maxUsd = tC / fx;
      } else {
        var tF = (v.target - fixedUnit) / ((1 + dutyRate / 100) * (1 + (v.vatEx ? 0 : v.vat / 100)));
        maxUsd = ((tF - v.freight) / (1 + v.ins / 100)) / fx;
      }
      if (maxUsd < 0) maxUsd = 0;
    }

    return {
      fx: fx, goods: goods, freight: freight, ins: ins, taxable: taxable, dutyRate: dutyRate, duty: duty, vat: vat,
      fixed: fixed, total: total, perKg: perKg, margin: margin, bep: bep, maxUsd: maxUsd, ftaSave: ftaSave,
      fixedUnit: fixedUnit, dutyRateUsed: term === 'DDP' ? 0 : dutyRate
    };
  }

  function renderLanded() {
    var v = readLanded();
    save(LS.landed, v);
    var r = calcLanded(v);
    var qty = v.qty || 1;

    $('#lcHeroPerKg').textContent = won(r.perKg) + ' / kg';
    $('#lcHeroSub').textContent = '총 착지 원가 ' + won(r.total) + ' · FOB 단가 USD ' + v.usd + '/kg × ' + num(v.fx) + '원 · ' + num(qty) + 'kg · ' + v.term;
    $('#lcHeroTotal').textContent = won(r.total);
    $('#lcHeroMargin').textContent = (v.target > 0 ? pct(r.margin) : '—');
    $('#lcHeroFta').textContent = (v.term === 'DDP' ? '—' : won(r.ftaSave));

    var warn = $('#lcWarn');
    var hot = false, title = '', small = '';
    if (v.target <= 0) {
      title = '목표 판매가를 입력하면 마진율과 최대 허용 단가를 계산해 드립니다.';
      small = '현재 kg당 착지 원가는 ' + won(r.perKg) + '입니다.';
      hot = false;
    } else if (r.margin < 0) {
      hot = true;
      title = '목표 판매가(' + won(v.target) + '/kg)가 착지 원가(' + won(r.perKg) + '/kg)보다 낮아 kg당 ' + won(r.perKg - v.target) + ' 손실입니다.';
      small = '최대 허용 FOB 단가는 USD ' + r.maxUsd.toFixed(2) + '/kg입니다. 판매가·운임·관세율을 다시 조정해 보세요.';
    } else if (r.margin < 8) {
      hot = true;
      title = '마진율 ' + pct(r.margin) + ' — 얇습니다.';
      small = 'kg당 마진은 ' + won(v.target - r.perKg) + '입니다. 클레임·환율 변동·보관 연장 비용을 감안하면 8~10% 이상 여유를 두는 것이 안전합니다.';
    } else {
      title = '마진율 ' + pct(r.margin) + ' — kg당 마진 ' + won(v.target - r.perKg) + '. 목표가 유지 시 최대 FOB 단가 USD ' + r.maxUsd.toFixed(2) + '/kg.';
      small = (v.term === 'FOB' ? '운임 ' + won(v.freight) + '/kg · 보험료율 ' + v.ins + '% · ' : '') + '관세율 ' + pct(r.dutyRateUsed) + '.' + (v.fta && v.term !== 'DDP' ? ' FTA 적용으로 관세 ' + won(r.ftaSave) + ' 절감.' : '');
    }
    warn.className = 'warn-strip ' + (hot ? 'hot' : 'ok');
    warn.innerHTML = ico(hot ? '#ic-warning' : '#ic-check') + '<div>' + title + '<small>' + small + '</small></div>';

    // 구성 요소
    var parts;
    if (v.term === 'FOB') {
      parts = [
        { label: '물품가(FOB)', v: r.goods, cls: 'seg-cost', unit: r.goods / qty },
        { label: '운임', v: r.freight, cls: 'seg-freight', unit: r.freight / qty },
        { label: '보험료', v: r.ins, cls: 'seg-ins', unit: r.ins / qty },
        { label: '관세(' + pct(r.dutyRate) + ')', v: r.duty, cls: 'seg-duty', unit: r.duty / qty },
        { label: '수입 부가세', v: r.vat, cls: 'seg-vat', unit: r.vat / qty },
        { label: '통관·검역·하역·국내운송', v: r.fixed, cls: 'seg-fixed', unit: r.fixed / qty }
      ];
    } else if (v.term === 'CIF') {
      parts = [
        { label: '물품가(CIF · 운임·보험 포함)', v: r.goods, cls: 'seg-cost', unit: r.goods / qty },
        { label: '관세(' + pct(r.dutyRate) + ')', v: r.duty, cls: 'seg-duty', unit: r.duty / qty },
        { label: '수입 부가세', v: r.vat, cls: 'seg-vat', unit: r.vat / qty },
        { label: '통관·검역·하역·국내운송', v: r.fixed, cls: 'seg-fixed', unit: r.fixed / qty }
      ];
    } else {
      parts = [{ label: '물품가(DDP · 관세·통관 포함)', v: r.goods, cls: 'seg-cost', unit: r.goods / qty }];
    }
    $('#lcBar').innerHTML = barHtml(parts);
    $('#lcLegend').innerHTML = legendHtml(parts);
    var totalForPct = r.total || 1;
    $('#lcBreak').innerHTML = parts.map(function (p) {
      return '<div class="break-row"><span class="bl"><span>' + p.label + '</span></span><b>' + won(p.v) + ' <small style="color:var(--muted);font-weight:600;">(' + won(p.unit) + '/kg · ' + pct(p.v / totalForPct * 100) + ')</small></b></div>';
    }).join('') +
      '<div class="break-row total"><span class="bl"><span>착지 원가 합계</span></span><b>' + won(r.total) + ' <small style="color:var(--muted);font-weight:600;">(' + won(r.perKg) + '/kg)</small></b></div>' +
      (v.term !== 'DDP' ? '<div class="break-row"><span class="bl"><small>사업자 환급 대상</small>수입 부가세</span><b>' + won(r.vat) + '</b></div>' : '');

    $('#lcMaxUsd').textContent = 'USD ' + r.maxUsd.toFixed(2) + '/kg';
    $('#lcBep').textContent = won(r.bep) + '/kg';
    var extraTotal = r.freight + r.ins + r.duty + r.vat + r.fixed;
    $('#lcExtra').textContent = won(extraTotal / qty) + '/kg';

    // 환율 민감도
    var fxBody = $('#lcFxTable tbody');
    var mults = [-0.10, -0.05, 0, 0.05, 0.10];
    fxBody.innerHTML = mults.map(function (mm) {
      var f = Math.round(v.fx * (1 + mm));
      var rr = calcLanded(v, { fx: f });
      return '<tr><td><b>' + num(f) + '</b></td><td>' + (mm === 0 ? '기준' : (mm > 0 ? '+' : '') + Math.round(mm * 100) + '%') + '</td><td>' + won(rr.perKg) + '</td><td class="' + (v.target > 0 && rr.margin < 0 ? 'neg' : 'pos') + '">' + (v.target > 0 ? pct(rr.margin) : '—') + '</td></tr>';
    }).join('');

    // MFN vs FTA
    var dt = $('#lcDutyTable tbody');
    var rM = calcLanded(v, { fta: false });
    var rF = calcLanded(v, { fta: true });
    if (v.term === 'DDP') {
      dt.innerHTML = '<tr><td colspan="5">DDP 조건 — 관세·통관·국내운송은 판매자 부담이므로 이 계산에서는 별도 관세를 계산하지 않습니다.</td></tr>';
    } else {
      dt.innerHTML =
        '<tr><td><b>MFN (일반세율)</b></td><td>' + pct(v.mfn) + '</td><td>' + won(rM.duty) + '</td><td>' + won(rM.total) + '</td><td>' + won(rM.perKg) + '</td></tr>' +
        '<tr><td><b>FTA 협정세율</b>' + (v.fta ? ' <span class="badge-dot">적용</span>' : ' <span class="badge-dot warn">미적용</span>') + '</td><td>' + pct(Math.min(v.mfn, v.ftaRate)) + '</td><td>' + won(rF.duty) + '</td><td>' + won(rF.total) + '</td><td>' + won(rF.perKg) + '</td></tr>' +
        '<tr><td colspan="5">FTA 적용 시 관세 절감 <b>' + won(Math.max(0, rM.duty - rF.duty)) + '</b> · 부가세 포함 총 절감 <b>' + won(Math.max(0, rM.total - rF.total)) + '</b> (' + won(Math.max(0, rM.perKg - rF.perKg)) + '/kg) — 원산지증명서 보유 전제</td></tr>';
    }
  }

  function landedSummaryText() {
    var v = readLanded();
    var r = calcLanded(v);
    var itemName = '';
    D.items.forEach(function (it) { if (it.id === v.item) itemName = it.name; });
    var L = [];
    L.push('[농수산무역 설계 1번지] 착지 원가(Landed Cost) 계산 요약');
    L.push('작성일: ' + todayStr());
    L.push('');
    L.push('■ 거래 조건');
    L.push('· 품목: ' + (itemName || '직접 입력') + ' · 거래조건: ' + v.term);
    L.push('· 수량 ' + num(v.qty) + 'kg · 단가 USD ' + v.usd + '/kg · 환율 ' + num(v.fx) + '원/USD');
    L.push('· 운송 ' + (function () { var nm = ''; D.modes.forEach(function (m) { if (m.id === v.mode) nm = m.name; }); return nm; })() + ' (' + num(v.freight) + '원/kg) · 보험료율 ' + v.ins + '%');
    L.push('· 관세율 MFN ' + pct(v.mfn) + ' / FTA ' + pct(v.ftaRate) + ' (' + (v.fta ? 'FTA 적용' : '미적용') + ') · 부가세 ' + (v.vatEx ? '면제' : pct(v.vat)));
    L.push('');
    L.push('■ 착지 원가');
    L.push('· 물품가: ' + won(r.goods));
    if (v.term === 'FOB') {
      L.push('· 운임: ' + won(r.freight) + ' · 보험료: ' + won(r.ins));
    }
    L.push('· 과세가격: ' + won(r.taxable));
    L.push('· 관세(' + pct(r.dutyRate) + '): ' + won(r.duty) + (v.fta && v.term !== 'DDP' ? ' (FTA 절감 ' + won(r.ftaSave) + ')' : ''));
    L.push('· 수입 부가세: ' + won(r.vat));
    L.push('· 통관·검역·하역·국내운송: ' + won(r.fixed));
    L.push('· 총 착지 원가: ' + won(r.total) + ' → ' + won(r.perKg) + '/kg');
    L.push('· kg당 부대비용 합계: ' + won((r.freight + r.ins + r.duty + r.vat + r.fixed) / (v.qty || 1)));
    L.push('');
    L.push('■ 판매 시나리오');
    L.push('· 목표 판매가: ' + won(v.target) + '/kg → 마진율 ' + pct(r.margin) + ' (kg당 ' + won(v.target - r.perKg) + ')');
    L.push('· 손익분기 판매가(부가세 제외 실질 원가): ' + won(r.bep) + '/kg');
    L.push('· 최대 허용 FOB 단가: USD ' + r.maxUsd.toFixed(2) + '/kg');
    L.push('');
    L.push('※ 참고용 계산이며 실제 세율·운임·요건은 관세청 UNI-PASS, aT KATI, 대상국 검역 당국에서 확인하세요.');
    return L.join('\n');
  }

  /* ============================================================
     3. 검역 체크리스트 · 시즌 캘린더 · 무역 서류 브리프
     ============================================================ */
  var ckState = { cat: 'fruit', country: 'china', dir: 'export', checked: {} };

  function getChecklist(cat, dir, country) {
    var items = [];
    var base = dir === 'export' ? D.checklist.baseExport : D.checklist.baseImport;
    (base || []).forEach(function (x, i) { items.push({ key: 'base-' + dir + '-' + i, tag: '기본', tagCls: '', t: x.t, d: x.d }); });
    (D.checklist.byCat[cat] || []).forEach(function (x, i) { items.push({ key: 'item-' + cat + '-' + i, tag: '품목', tagCls: 'cat-item', t: x.t, d: x.d }); });
    (D.checklist.byCountry[country] || []).forEach(function (x, i) { items.push({ key: 'country-' + country + '-' + i, tag: '국가', tagCls: 'cat-country', t: x.t, d: x.d }); });
    return items;
  }

  function saveCk() { save(LS.check, ckState); }

  function renderChecklist() {
    var list = getChecklist(ckState.cat, ckState.dir, ckState.country);
    var box = $('#ckList');
    box.innerHTML = list.map(function (it) {
      var on = !!ckState.checked[it.key];
      return '<label class="chk-item' + (on ? ' on' : '') + '" data-key="' + it.key + '">' +
        '<input type="checkbox"' + (on ? ' checked' : '') + '>' +
        '<div><b>' + it.t + '<span class="chk-cat ' + it.tagCls + '">' + it.tag + '</span></b><span>' + it.d + '</span></div></label>';
    }).join('');
    $$('#ckList input').forEach(function (c) {
      c.addEventListener('change', function () {
        var key = c.closest('.chk-item').getAttribute('data-key');
        ckState.checked[key] = c.checked;
        c.closest('.chk-item').classList.toggle('on', c.checked);
        saveCk();
        updateCkRing();
      });
    });
    $('#ckCount').textContent = list.length + '건';
    updateCkRing();
  }

  function updateCkRing(list) {
    var items = list || getChecklist(ckState.cat, ckState.dir, ckState.country);
    var done = items.filter(function (it) { return ckState.checked[it.key]; }).length;
    var p = items.length ? Math.round(done / items.length * 100) : 0;
    var ring = $('#ckRing');
    if (ring) { ring.style.setProperty('--p', p); $('#ckRingNum').innerHTML = p + '<small>%</small>'; }
    if ($('#ckVerdict')) $('#ckVerdict').textContent = done + ' / ' + items.length + ' 항목 확인';
    if ($('#ckVerdictSub')) {
      $('#ckVerdictSub').textContent = p === 100 ? '모든 항목 확인 완료 — 실제 요건은 공식 기관에서 최종 확인하세요.' :
        (p >= 60 ? '핵심 항목은 대부분 확인했습니다. 남은 항목을 마저 챙기세요.' : '필요 서류·검역 항목을 체크해 보세요.');
    }
  }

  function checklistText() {
    var items = getChecklist(ckState.cat, ckState.dir, ckState.country);
    var catName = ''; D.categories.forEach(function (c) { if (c.id === ckState.cat) catName = c.name; });
    var ctryName = ''; D.countries.forEach(function (c) { if (c.id === ckState.country) ctryName = c.name; });
    var L = [];
    L.push('[농수산무역 설계 1번지] 검역·서류 체크리스트');
    L.push('조건: ' + (ckState.dir === 'export' ? '수출' : '수입') + ' · ' + catName + ' · ' + ctryName);
    L.push('작성일: ' + todayStr() + ' · ' + items.filter(function (it) { return ckState.checked[it.key]; }).length + '/' + items.length + ' 확인');
    L.push('');
    items.forEach(function (it, i) {
      L.push((ckState.checked[it.key] ? '[x] ' : '[ ] ') + (i + 1) + '. [' + it.tag + '] ' + it.t + ' — ' + it.d);
    });
    L.push('');
    L.push('※ 일반 실무 정보 기반 초안입니다. 실제 요건은 aT KATI·관세청 UNI-PASS·대상국 검역·식품 당국에서 확인하세요.');
    return L.join('\n');
  }

  function renderSeason() {
    var t = $('#seasonTable');
    if (!t) return;
    var html = '<thead><tr><th>품목</th>';
    for (var m = 1; m <= 12; m++) html += '<th>' + m + '월</th>';
    html += '</tr></thead><tbody>';
    D.season.forEach(function (row) {
      html += '<tr><td>' + row.name + '</td>';
      row.m.forEach(function (v) { html += '<td class="' + (v === 2 ? 'peak' : (v === 1 ? 'shoulder' : '')) + '"></td>'; });
      html += '</tr>';
    });
    html += '</tbody>';
    t.innerHTML = html;
  }

  function briefData() {
    return {
      exporter: $('#bfExporter').value.trim(), importer: $('#bfImporter').value.trim(),
      product: $('#bfProduct').value.trim(), qty: parseFloat($('#bfQty').value) || 0, usd: parseFloat($('#bfUsd').value) || 0,
      term: $('#bfTerm').value, from: $('#bfFrom').value.trim(), to: $('#bfTo').value.trim(),
      date: $('#bfDate').value || addDays(todayStr(), 21), pay: $('#bfPay').value,
      cat: $('#bfCat').value, country: $('#bfCountry').value, memo: $('#bfMemo').value.trim()
    };
  }

  var INCOTERM_NOTE = {
    FOB: '판매자: 수출통관·본선 적재까지 / 구매자: 국제 운임·보험·수입통관·관세·국내운송',
    CIF: '판매자: 운임·보험 포함 본선까지 / 구매자: 수입통관·관세·국내운송',
    DDP: '판매자: 수입통관·관세·도착지 인도까지 / 구매자: 도착 후 하역·국내운송'
  };

  function buildBriefText() {
    var b = briefData();
    var catName = ''; D.categories.forEach(function (c) { if (c.id === b.cat) catName = c.name; });
    var ctryName = ''; D.countries.forEach(function (c) { if (c.id === b.country) ctryName = c.name; });
    var docs = getChecklist(b.cat, 'export', b.country);
    var amount = b.qty * b.usd;
    var L = [];
    L.push('[농수산무역 설계 1번지] 무역 서류 브리프 (초안)');
    L.push('작성일: ' + todayStr());
    L.push('');
    L.push('■ 거래 개요');
    L.push('· 품목: ' + (b.product || '(미입력)') + '  /  품목군: ' + catName);
    L.push('· 수출자: ' + (b.exporter || '(미입력)') + '  →  수입자: ' + (b.importer || '(미입력)'));
    L.push('· 수량: ' + num(b.qty) + ' kg · 단가: USD ' + b.usd + '/kg · 거래금액: USD ' + num(amount) + ' (' + b.term + ')');
    L.push('· 선적항 → 도착항: ' + (b.from || '(미입력)') + ' → ' + (b.to || '(미입력)'));
    L.push('· 선적예정일: ' + b.date + ' · 결제방식: ' + b.pay);
    L.push('· 대상국가: ' + ctryName);
    L.push('');
    L.push('■ 인코텀즈 책임 요약 — ' + b.term);
    L.push(INCOTERM_NOTE[b.term] || '');
    L.push('');
    L.push('■ 필요 서류 체크리스트 (' + docs.length + '건)');
    docs.forEach(function (it, i) { L.push('[ ] ' + (i + 1) + '. [' + it.tag + '] ' + it.t + ' — ' + it.d); });
    L.push('');
    L.push('■ 선적일 역산 일정');
    L.push('· D-21 (' + addDays(b.date, -21) + '): 가격·수량 확정, 계약서·P/I 서명');
    L.push('· D-14 (' + addDays(b.date, -14) + '): 원산지증명서·검역증 발급 신청 준비');
    L.push('· D-10 (' + addDays(b.date, -10) + '): 검역·검사 신청, 라벨·표시 사전 확인');
    L.push('· D-7  (' + addDays(b.date, -7) + '): 선적 예약, 선적서류 초안 작성');
    L.push('· D-3  (' + addDays(b.date, -3) + '): 선적 전 검수·검수 사진 확보');
    L.push('· D-Day (' + b.date + '): 선적 및 B/L(AWB) 발급');
    L.push('· D+3  (' + addDays(b.date, 3) + '): 원본 서류 송부·사본 보관');
    L.push('· D+7  (' + addDays(b.date, 7) + '): 도착·수입신고·검역');
    L.push('');
    L.push('■ 메모');
    L.push(b.memo || '(없음)');
    L.push('');
    L.push('※ 본 브리프는 공개된 일반 무역 실무 정보를 바탕으로 만든 초안이며 공식 서류가 아닙니다.');
    L.push('   실제 관세율·검역 요건·서류 양식은 관세청 UNI-PASS, aT KATI, 대상국 당국에서 확인하세요.');
    return L.join('\n');
  }

  function renderBriefPreview() {
    var el = $('#briefPreview');
    if (el) el.textContent = buildBriefText();
  }

  function renderSavedBriefs() {
    var list = load(LS.briefs, []);
    var box = $('#briefSaved');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="empty">저장한 브리프가 없습니다. 위에서 조건을 입력하고 「브리프 저장」을 눌러 보세요.</div>';
      return;
    }
    box.innerHTML = list.map(function (b) {
      return '<div class="saved-item" data-id="' + b.id + '">' +
        '<div class="si-main"><div>' + b.name + '</div><div class="si-sub">' + b.date + ' · ' + b.data.term + ' · ' + num(b.data.qty) + 'kg</div></div>' +
        '<button class="icon-btn" type="button" data-act="load" title="불러오기" aria-label="불러오기">' + ico('#ic-save') + '</button>' +
        '<button class="icon-btn" type="button" data-act="del" title="삭제" aria-label="삭제">' + ico('#ic-trash') + '</button>' +
        '</div>';
    }).join('');
    $$('#briefSaved .icon-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.closest('.saved-item').getAttribute('data-id');
        var arr = load(LS.briefs, []);
        var item = null;
        arr.forEach(function (x) { if (String(x.id) === String(id)) item = x; });
        if (!item) return;
        if (btn.getAttribute('data-act') === 'load') {
          var d = item.data;
          $('#bfExporter').value = d.exporter || ''; $('#bfImporter').value = d.importer || '';
          $('#bfProduct').value = d.product || ''; $('#bfQty').value = d.qty || '';
          $('#bfUsd').value = d.usd || ''; $('#bfTerm').value = d.term || 'FOB';
          $('#bfFrom').value = d.from || ''; $('#bfTo').value = d.to || '';
          $('#bfDate').value = d.date || ''; $('#bfPay').value = d.pay || '';
          $('#bfCat').value = d.cat || 'fruit'; $('#bfCountry').value = d.country || 'china';
          $('#bfMemo').value = d.memo || '';
          renderBriefPreview();
          toast('브리프를 불러왔습니다.');
        } else {
          var next = arr.filter(function (x) { return String(x.id) !== String(id); });
          save(LS.briefs, next);
          renderSavedBriefs();
          toast('브리프를 삭제했습니다.');
        }
      });
    });
  }

  function resetBriefForm() {
    $('#bfExporter').value = ''; $('#bfImporter').value = '';
    $('#bfProduct').value = '신선 배 (냉장)'; $('#bfQty').value = 18000; $('#bfUsd').value = 2.4;
    $('#bfTerm').value = 'FOB'; $('#bfFrom').value = 'Busan, Korea'; $('#bfTo').value = 'Los Angeles, USA';
    $('#bfDate').value = addDays(todayStr(), 21); $('#bfPay').value = 'T/T 30일';
    $('#bfCat').value = 'fruit'; $('#bfCountry').value = 'usa'; $('#bfMemo').value = '';
    renderBriefPreview();
  }

  /* ============================================================
     4. 벤치마크 · 매칭 카드 · 출처
     ============================================================ */
  function renderBench() {
    var tb = $('#benchTable tbody');
    if (tb) {
      tb.innerHTML = D.benchmarks.map(function (b) {
        return '<tr>' +
          '<td><span class="region-chip ' + b.region + '">' + (b.region === 'kr' ? '국내' : '해외') + '</span></td>' +
          '<td class="b-type">' + b.type + '<small>' + b.sub + '</small></td>' +
          '<td>' + b.strength + '</td>' +
          '<td>' + b.limit + '</td>' +
          '<td>' + b.model + '</td>' +
          '<td>' + b.apply + '</td></tr>';
      }).join('');
    }
    var mg = $('#mergedGrid');
    if (mg) {
      mg.innerHTML = D.merged.map(function (m) {
        return '<div class="merged-card"><span class="ico-bubble green">' + ico(m.icon) + '</span><div><b>' + m.title + '</b><span>' + m.desc + '</span></div></div>';
      }).join('');
    }
  }

  var CERT_LIST = ['HACCP', '할랄', '유기농', 'GLOBALG.A.P.', 'FDA', 'ASC'];
  var cardState = { type: 'all', cat: 'all', region: 'all', cond: 'all', cert: 'all' };

  function renderCards() {
    var grid = $('#cardGrid');
    if (!grid) return;
    var list = D.cards.filter(function (c) {
      if (cardState.type !== 'all' && c.type !== cardState.type) return false;
      if (cardState.cat !== 'all' && c.cat !== cardState.cat) return false;
      if (cardState.region !== 'all' && c.region !== cardState.region) return false;
      if (cardState.cond !== 'all' && c.cond !== cardState.cond) return false;
      if (cardState.cert !== 'all' && c.certs.indexOf(cardState.cert) === -1) return false;
      return true;
    });
    $('#cardCount').textContent = '표시 중 ' + list.length + ' / 전체 ' + D.cards.length + '건 · 모두 가상 예시';
    if (!list.length) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1;">조건에 맞는 예시 카드가 없습니다. 필터를 초기화해 보세요.</div>';
      return;
    }
    grid.innerHTML = list.map(function (c) {
      var badges = CERT_LIST.map(function (cert) {
        var on = c.certs.indexOf(cert) !== -1;
        return '<span class="bmini' + (on ? '' : ' off') + '">' + cert + '</span>';
      }).join('');
      return '<div class="care-card ' + c.type + '">' +
        '<div class="care-top"><div class="avatar ' + c.av + '">' + c.avatar + '</div>' +
        '<div><div class="care-name">' + c.name + '</div>' +
        '<div class="care-meta">' + c.region + ' · ' + c.country + ' · ' + c.cat + '</div>' +
        '<div class="care-rate">매칭 적합도 ' + c.match + '% · ' + c.cond + ' ' + c.condNote + '</div></div></div>' +
        '<div class="care-intro"><b>' + c.product + '</b> · ' + c.volume + ' · ' + c.season + '</div>' +
        '<div class="care-intro">' + c.note + '</div>' +
        '<div class="care-tags"><span class="mini-tag ' + (c.type === 'buyer' ? 'teal' : 'green') + '">' + (c.type === 'buyer' ? '바이어' : '공급자') + '</span><span class="mini-tag blue">' + c.cat + '</span><span class="mini-tag amber">' + c.cond + '</span><span class="mini-tag violet">' + c.region + '</span></div>' +
        '<div class="care-badges">' + badges + '</div>' +
        '<div class="care-foot"><span>보유 인증: ' + (c.certs.join(', ') || '없음') + '</span></div>' +
        '</div>';
    }).join('');
  }

  function renderSources() {
    var ul = $('#sourceList');
    if (ul) ul.innerHTML = D.sources.map(function (s) { return '<li>' + s + '</li>'; }).join('');
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    // 홈·벤치·카드·출처
    renderMarket();
    renderBench();
    renderSources();

    // ---- 수익모델 ----
    var savedM = load(LS.model, null);
    writeModel(Object.assign({}, MD_DEFAULTS, savedM || {}));
    MD_KEYS.forEach(function (k) { var el = $(k[1]); if (el) el.addEventListener('input', renderModel); });
    $('#mdCopy').addEventListener('click', function () { copyText(modelSummaryText(), '시뮬레이션 요약을 복사했습니다.'); });
    $('#mdReset').addEventListener('click', function () { writeModel(MD_DEFAULTS); renderModel(); toast('기본값으로 되돌렸습니다.'); });
    renderModel();

    // ---- 착지 원가 ----
    var itemSel = $('#lcItem');
    itemSel.innerHTML = D.items.map(function (it) { return '<option value="' + it.id + '">' + it.name + '</option>'; }).join('');
    var modeSel = $('#lcMode');
    modeSel.innerHTML = D.modes.map(function (m) { return '<option value="' + m.id + '">' + m.name + ' — ' + m.freight + '원/kg</option>'; }).join('');

    function applyItem(id) {
      var it = null;
      D.items.forEach(function (x) { if (x.id === id) it = x; });
      if (!it) return;
      $('#lcQty').value = it.qty; $('#lcUsd').value = it.usd; $('#lcMfn').value = it.mfn; $('#lcFtaRate').value = it.fta;
      $('#lcMode').value = it.mode; $('#lcIns').value = it.ins; $('#lcTarget').value = it.target;
      var md = null; D.modes.forEach(function (m) { if (m.id === it.mode) md = m; });
      if (md) $('#lcFreight').value = md.freight;
    }

    var savedL = load(LS.landed, null);
    if (savedL) {
      itemSel.value = savedL.item || 'chicken';
      $('#lcQty').value = savedL.qty; $('#lcUsd').value = savedL.usd; $('#lcFx').value = savedL.fx;
      modeSel.value = savedL.mode || 'frozen_sea'; $('#lcFreight').value = savedL.freight;
      $('#lcIns').value = savedL.ins; $('#lcMfn').value = savedL.mfn; $('#lcFtaRate').value = savedL.ftaRate;
      $('#lcFta').checked = !!savedL.fta; $('#lcVat').value = savedL.vat; $('#lcVatEx').checked = !!savedL.vatEx;
      $('#lcClear').value = savedL.clear; $('#lcQuar').value = savedL.quar; $('#lcHandling').value = savedL.handling;
      $('#lcInland').value = savedL.inland; $('#lcTarget').value = savedL.target;
      var termBtn = $('.seg-btn[data-term="' + (savedL.term || 'FOB') + '"]');
      if (termBtn) { $$('#lcTermSeg .seg-btn').forEach(function (b) { b.classList.remove('active'); }); termBtn.classList.add('active'); }
    } else {
      itemSel.value = 'chicken'; applyItem('chicken');
      $('#lcQty').value = 20000; $('#lcUsd').value = 2.2; $('#lcFx').value = 1380; $('#lcTarget').value = 5200;
      $('#lcMfn').value = 20; $('#lcFtaRate').value = 0; $('#lcIns').value = 0.35; $('#lcMode').value = 'frozen_sea'; $('#lcFreight').value = 260;
    }

    itemSel.addEventListener('change', function () {
      if (itemSel.value === 'custom') { renderLanded(); return; }
      applyItem(itemSel.value);
      renderLanded();
    });
    modeSel.addEventListener('change', function () {
      var md = null; D.modes.forEach(function (m) { if (m.id === modeSel.value) md = m; });
      if (md) $('#lcFreight').value = md.freight;
      renderLanded();
    });
    $$('#lcTermSeg .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#lcTermSeg .seg-btn').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        renderLanded();
      });
    });
    ['#lcQty', '#lcUsd', '#lcFx', '#lcFreight', '#lcIns', '#lcMfn', '#lcFtaRate', '#lcVat', '#lcFta', '#lcVatEx', '#lcClear', '#lcQuar', '#lcHandling', '#lcInland', '#lcTarget'].forEach(function (s) {
      var el = $(s); if (el) { el.addEventListener('input', renderLanded); el.addEventListener('change', renderLanded); }
    });
    $('#lcCopy').addEventListener('click', function () { copyText(landedSummaryText(), '착지 원가 요약을 복사했습니다.'); });
    $('#lcReset').addEventListener('click', function () {
      try { localStorage.removeItem(LS.landed); } catch (e) {}
      itemSel.value = 'chicken'; applyItem('chicken');
      $('#lcQty').value = 20000; $('#lcUsd').value = 2.2; $('#lcFx').value = 1380; $('#lcTarget').value = 5200;
      $('#lcIns').value = 0.35; $('#lcMode').value = 'frozen_sea'; $('#lcFreight').value = 260;
      $('#lcFta').checked = true; $('#lcVat').value = 10; $('#lcVatEx').checked = false;
      $('#lcClear').value = 180000; $('#lcQuar').value = 60000; $('#lcHandling').value = 250000; $('#lcInland').value = 350000;
      $$('#lcTermSeg .seg-btn').forEach(function (x, i) { x.classList.toggle('active', i === 0); });
      renderLanded();
      toast('기본값으로 되돌렸습니다.');
    });
    renderLanded();

    // ---- 검역·서류 ----
    var catSel = $('#ckCat'), ctrySel = $('#ckCountry'), bfCat = $('#bfCat'), bfCtry = $('#bfCountry');
    var catOpts = D.categories.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('');
    var ctryOpts = D.countries.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('');
    catSel.innerHTML = catOpts; ctrySel.innerHTML = ctryOpts; bfCat.innerHTML = catOpts; bfCtry.innerHTML = ctryOpts;

    var savedCk = load(LS.check, null);
    if (savedCk && savedCk.cat) ckState = Object.assign({ cat: 'fruit', country: 'china', dir: 'export', checked: {} }, savedCk);
    catSel.value = ckState.cat; ctrySel.value = ckState.country;
    $$('#ckDirSeg .seg-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-dir') === ckState.dir);
      b.addEventListener('click', function () {
        $$('#ckDirSeg .seg-btn').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        ckState.dir = b.getAttribute('data-dir'); saveCk(); renderChecklist();
      });
    });
    catSel.addEventListener('change', function () { ckState.cat = catSel.value; saveCk(); renderChecklist(); });
    ctrySel.addEventListener('change', function () { ckState.country = ctrySel.value; saveCk(); renderChecklist(); });
    $('#ckCopy').addEventListener('click', function () { copyText(checklistText(), '체크리스트를 복사했습니다.'); });
    $('#ckPrint').addEventListener('click', function () { printText('검역·서류 체크리스트', checklistText()); });
    $('#ckReset').addEventListener('click', function () { ckState.checked = {}; saveCk(); renderChecklist(); toast('체크 상태를 초기화했습니다.'); });
    renderChecklist();
    renderSeason();

    // 브리프
    bfCat.value = 'fruit'; bfCtry.value = 'usa';
    resetBriefForm();
    ['#bfExporter', '#bfImporter', '#bfProduct', '#bfQty', '#bfUsd', '#bfTerm', '#bfFrom', '#bfTo', '#bfDate', '#bfPay', '#bfCat', '#bfCountry', '#bfMemo'].forEach(function (s) {
      var el = $(s); if (el) { el.addEventListener('input', renderBriefPreview); el.addEventListener('change', renderBriefPreview); }
    });
    $('#bfCopy').addEventListener('click', function () { copyText(buildBriefText(), '무역 서류 브리프를 복사했습니다.'); });
    $('#bfPrint').addEventListener('click', function () { printText('무역 서류 브리프 (초안)', buildBriefText()); });
    $('#bfReset').addEventListener('click', function () { resetBriefForm(); toast('입력을 초기화했습니다.'); });
    $('#bfSave').addEventListener('click', function () {
      var b = briefData();
      var list = load(LS.briefs, []);
      var ctryName = ''; D.countries.forEach(function (c) { if (c.id === b.country) ctryName = c.name; });
      list.unshift({ id: Date.now(), name: (b.product || '품목 미입력') + ' · ' + ctryName + ' (' + b.term + ')', date: todayStr(), data: b, text: buildBriefText() });
      if (list.length > 30) list = list.slice(0, 30);
      save(LS.briefs, list);
      renderSavedBriefs();
      toast('브리프를 저장했습니다.');
    });
    renderBriefPreview();
    renderSavedBriefs();

    // ---- 매칭 카드 필터 ----
    var fMap = [['#fType', 'type'], ['#fCat', 'cat'], ['#fRegion', 'region'], ['#fCond', 'cond'], ['#fCert', 'cert']];
    fMap.forEach(function (f) {
      var el = $(f[0]);
      if (el) el.addEventListener('change', function () { cardState[f[1]] = el.value; renderCards(); });
    });
    $('#cardReset').addEventListener('click', function () {
      cardState = { type: 'all', cat: 'all', region: 'all', cond: 'all', cert: 'all' };
      fMap.forEach(function (f) { var el = $(f[0]); if (el) el.value = 'all'; });
      renderCards();
    });
    renderCards();

    // 해시로 특정 탭 열기
    var h = (location.hash || '').replace('#', '');
    if (h && TAB_NAMES.indexOf(h) !== -1) activateTab(h, false);
    window.addEventListener('hashchange', function () {
      var hh = (location.hash || '').replace('#', '');
      if (hh && TAB_NAMES.indexOf(hh) !== -1) activateTab(hh, false);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
