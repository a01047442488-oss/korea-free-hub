/* ============================================================
   돌봄안심 1번지 (CareTrust 1st) v2.1 — app.js
   모든 계산·생성은 이 파일에서 자체 처리 · 외부 라이브러리 0
   ============================================================ */
(function () {
  'use strict';

  var D = window.CB_DATA;
  if (!D) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var LS = {
    sim: 'cb1_sim_v1',
    checks: 'cb1_checks_v1',
    contract: 'cb1_contract_v1',
    clauses: 'cb1_clauses_v1',
    savedContracts: 'cb1_saved_contracts_v1',
    logs: 'cb1_logs_v1',
    selfcheck: 'cb1_selfcheck_v1'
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
  function won(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function wonRange(a, b) { return won(a) + ' ~ ' + won(b) + '원'; }
  function ico(name, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + name + '"></use></svg>'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function fmtDateKo(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (p.length !== 3) return iso;
    return p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일';
  }
  function addDays(iso, days) {
    if (!iso) return '';
    var p = iso.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + Math.max(0, (Number(days) || 1) - 1));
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
  var TAB_NAMES = ['home', 'calc', 'verify', 'forms', 'support', 'bench', 'cards', 'info', 'carelog', 'senior'];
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
     1. 홈 — 시장 기준 데이터
     ============================================================ */
  function renderMarket() {
    var wrap = $('#marketGrid');
    if (!wrap) return;
    wrap.innerHTML = D.market.map(function (m) {
      return '<div class="stat-card">' +
        '<span class="ico-bubble blue">' + ico(m.icon) + '</span>' +
        '<div><div class="stat-label">' + m.label + '</div>' +
        '<div class="stat-value">' + m.value + '</div>' +
        '<div class="stat-sub">' + m.sub + '</div>' +
        '<div class="stat-src">출처: ' + m.src + '</div></div>' +
        '</div>';
    }).join('');
  }

  /* ============================================================
     2. 비용·매칭 계산기
     ============================================================ */
  var defaultSim = { place: 'hospital', type: 'private', sev: 'moderate', region: 'city', days: 14, meal: true, ins: false, fee: false };
  var sim = Object.assign({}, defaultSim, load(LS.sim, {}));
  if (!D.cost.types[sim.place]) sim.place = 'hospital';
  if (!D.cost.types[sim.place].some(function (t) { return t.id === sim.type; })) sim.type = D.cost.types[sim.place][0].id;
  if (!D.cost.severities.some(function (s) { return s.id === sim.sev; })) sim.sev = 'moderate';
  if (!D.cost.regions.some(function (r) { return r.id === sim.region; })) sim.region = 'city';
  sim.days = Math.min(365, Math.max(1, Number(sim.days) || 14));

  function renderSimControls() {
    var placeWrap = $('#placeSeg');
    if (!placeWrap) return;
    placeWrap.innerHTML = D.cost.places.map(function (p) {
      return '<button type="button" class="seg-btn col' + (sim.place === p.id ? ' active' : '') + '" data-place="' + p.id + '">' +
        '<span style="display:flex;align-items:center;gap:6px;">' + ico(p.icon) + p.label + '</span><small>' + p.desc + '</small></button>';
    }).join('');
    $$('[data-place]', placeWrap).forEach(function (b) {
      b.addEventListener('click', function () {
        sim.place = b.getAttribute('data-place');
        var types = D.cost.types[sim.place];
        if (!types.some(function (t) { return t.id === sim.type; })) sim.type = types[0].id;
        renderSimControls(); updateSim();
      });
    });

    var typeWrap = $('#typeSeg');
    typeWrap.innerHTML = D.cost.types[sim.place].map(function (t) {
      return '<button type="button" class="seg-btn col' + (sim.type === t.id ? ' active' : '') + '" data-type="' + t.id + '">' +
        t.label + '<small>' + t.note + ' · ' + wonRange(t.base[0], t.base[1]).replace('원', '원/일') + '</small></button>';
    }).join('');
    $$('[data-type]', typeWrap).forEach(function (b) {
      b.addEventListener('click', function () { sim.type = b.getAttribute('data-type'); renderSimControls(); updateSim(); });
    });

    var sevWrap = $('#sevSeg');
    sevWrap.innerHTML = D.cost.severities.map(function (s) {
      return '<button type="button" class="seg-btn col' + (sim.sev === s.id ? ' active' : '') + '" data-sev="' + s.id + '">' + s.label + '<small>' + s.desc + '</small></button>';
    }).join('');
    $$('[data-sev]', sevWrap).forEach(function (b) {
      b.addEventListener('click', function () { sim.sev = b.getAttribute('data-sev'); renderSimControls(); updateSim(); });
    });

    var regWrap = $('#regSeg');
    regWrap.innerHTML = D.cost.regions.map(function (r) {
      return '<button type="button" class="seg-btn' + (sim.region === r.id ? ' active' : '') + '" data-reg="' + r.id + '">' + r.label + '</button>';
    }).join('');
    $$('[data-reg]', regWrap).forEach(function (b) {
      b.addEventListener('click', function () { sim.region = b.getAttribute('data-reg'); renderSimControls(); updateSim(); });
    });

    var dr = $('#daysRange'), dn = $('#daysNum');
    dr.value = Math.min(90, sim.days);
    dn.value = sim.days;
    $('#daysVal').textContent = sim.days + '일';
    $('#optMeal').checked = !!sim.meal;
    $('#optIns').checked = !!sim.ins;
    $('#optFee').checked = !!sim.fee;
    $$('.check-row').forEach(function (row) {
      var inp = $('input', row);
      if (inp) row.classList.toggle('on', inp.checked);
    });
  }

  function calcSim() {
    var t = D.cost.types[sim.place].filter(function (x) { return x.id === sim.type; })[0] || D.cost.types[sim.place][0];
    var s = D.cost.severities.filter(function (x) { return x.id === sim.sev; })[0];
    var r = D.cost.regions.filter(function (x) { return x.id === sim.region; })[0];
    var days = sim.days;

    var dl = Math.round((t.base[0] * s.factor[0] * r.factor[0]) / 1000) * 1000;
    var dh = Math.round((t.base[1] * s.factor[1] * r.factor[1]) / 1000) * 1000;
    if (dl < 10000) dl = 10000;

    var careL = dl * days, careH = dh * days;
    var mealL = sim.meal ? D.cost.mealPerDay[0] * days : 0;
    var mealH = sim.meal ? D.cost.mealPerDay[1] * days : 0;
    var insL = sim.ins ? D.cost.insurancePerDay[0] * days : 0;
    var insH = sim.ins ? D.cost.insurancePerDay[1] * days : 0;
    var feeL = sim.fee ? careL * D.cost.feeRate[0] / 100 : 0;
    var feeH = sim.fee ? careH * D.cost.feeRate[1] / 100 : 0;

    var totalL = careL + mealL + insL + feeL;
    var totalH = careH + mealH + insH + feeH;
    var dayL = totalL / days, dayH = totalH / days;

    return {
      type: t, sev: s, reg: r, days: days,
      dl: dl, dh: dh, careL: careL, careH: careH,
      mealL: mealL, mealH: mealH, insL: insL, insH: insH,
      feeL: feeL, feeH: feeH, totalL: totalL, totalH: totalH, dayL: dayL, dayH: dayH
    };
  }

  function placeLabel() {
    return D.cost.places.filter(function (p) { return p.id === sim.place; })[0].label;
  }

  function updateSim() {
    save(LS.sim, sim);
    var c = calcSim();
    var days = c.days;

    $('#resTotal').innerHTML = wonRange(c.totalL, c.totalH);
    $('#resSub').textContent = placeLabel() + ' · ' + c.type.label + ' · ' + c.sev.label + ' · ' + c.reg.label + ' · ' + days + '일 기준';
    $('#resDaily').textContent = wonRange(c.dayL, c.dayH);
    $('#resMonth').textContent = wonRange(c.dayL * 30, c.dayH * 30);
    $('#resMid').textContent = '약 ' + won((c.dayL + c.dayH) / 2) + '원';

    var rows = [];
    rows.push('<div class="break-row"><span class="bl">' + ico('ic-hand') + '<span>간병·돌봄 서비스료<small>1일 ' + wonRange(c.dl, c.dh) + ' × ' + days + '일</small></span></span><b>' + wonRange(c.careL, c.careH) + '</b></div>');
    rows.push('<div class="break-row"><span class="bl">' + ico('ic-pill') + '<span>식대 (3식/일)<small>' + (sim.meal ? '1일 ' + wonRange(D.cost.mealPerDay[0], D.cost.mealPerDay[1]) : '별도 포함하지 않음') + '</small></span></span><b>' + (sim.meal ? wonRange(c.mealL, c.mealH) : '0원') + '</b></div>');
    rows.push('<div class="break-row"><span class="bl">' + ico('ic-umbrella') + '<span>배상책임보험 비용<small>' + (sim.ins ? '1일 약 ' + wonRange(D.cost.insurancePerDay[0], D.cost.insurancePerDay[1]) + ' · 보통 기관 부담' : '별도 포함하지 않음(보통 기관·단체 가입)') + '</small></span></span><b>' + (sim.ins ? wonRange(c.insL, c.insH) : '0원') + '</b></div>');
    rows.push('<div class="break-row"><span class="bl">' + ico('ic-receipt') + '<span>소개·중개 수수료<small>' + (sim.fee ? '간병료의 ' + D.cost.feeRate[0] + '~' + D.cost.feeRate[1] + '% 별도 가정' : '별도 포함하지 않음(포함 여부 확인 필요)') + '</small></span></span><b>' + (sim.fee ? wonRange(c.feeL, c.feeH) : '0원') + '</b></div>');
    rows.push('<div class="break-row total"><span class="bl">' + ico('ic-calc') + '<span><b>총 예상 비용</b><small>' + days + '일 · 1일 평균 약 ' + won((c.dayL + c.dayH) / 2) + '원</small></span></span><b>' + wonRange(c.totalL, c.totalH) + '</b></div>');
    $('#breakdown').innerHTML = rows.join('');

    var notes = [];
    var iw = D.cost.integratedWard;
    if (sim.place === 'hospital') {
      notes.push('<div class="note-box green"><b>대안 — 간호·간병통합서비스</b><br>' + iw.note + ' (' + iw.cut + '% 절감). 입원 병원에 통합병동이 있는지 먼저 확인하세요.</div>');
    } else if (sim.place === 'nursing') {
      notes.push('<div class="note-box blue"><b>대안 — 요양병원 간병비 급여화</b><br>의료 필요도가 높은 환자부터 건강보험 적용 시범사업(2026~2030 로드맵)이 추진 중입니다. 참여 병원·대상 여부를 병원 원무과에 확인하세요.</div>');
    } else {
      notes.push('<div class="note-box green"><b>대안 — 장기요양 방문요양</b><br>노인장기요양등급이 있으면 방문요양 재가급여(본인부담 15%, 소득별 40~60% 경감, 기초수급 면제)와 비용을 비교해 보세요. 「지원제도 점검」 탭에서 확인할 수 있습니다.</div>');
    }
    if (sim.sev === 'severe') {
      notes.push('<div class="note-box pink"><b>중증 환자 주의</b><br>와상·석션·경관식·욕창·치매 섬망이 있으면 공동간병이 제한되는 경우가 많습니다. 1:1 전담과 추가 요금(석션·경관식 등) 포함 여부를 계약 전에 확인하세요.</div>');
    }
    if (sim.type.id === 'shared' || sim.type.id === 'multi') {
      notes.push('<div class="note-box"><b>공동·다인간병 확인 사항</b><br>담당 환자 수, 교대 방식, 야간 인력 배치를 확인하세요. 환자 상태가 나빠지면 다인간병이 중단될 수 있습니다.</div>');
    }
    notes.push('<div class="note-box"><b>추가 요금 체크</b> — 석션·경관식(1일 1~2만원), 격리병동(1일 2~5만원), 식대(끼니 5,000~8,000원), 휴일·야간 가산, 소개 수수료 포함 여부를 서면으로 확인하세요.</div>');
    $('#calcNotes').innerHTML = notes.slice(0, 4).join('');

    renderMatches(c);
    renderReqCard(c);
  }

  function renderMatches(c) {
    var wrap = $('#matchCards');
    if (!wrap) return;
    var list = [];
    var sev = sim.sev, type = sim.type, place = sim.place;

    if (place === 'hospital') {
      list.push({
        title: '병원 1:1 정찰제 매칭형', score: type === 'private' ? 96 : (type === 'visit' ? 87 : (sev === 'severe' ? 84 : 76)),
        desc: '일당·결제 내역을 앱에서 확인하는 정찰제 병원 간병. 수술 후·중증·집중 돌봄이 필요할 때 적합합니다.',
        tags: ['정찰제 일당', '배상책임보험', '프로필 선택'], icon: 'ic-hospital'
      });
      list.push({
        title: '병원 공동간병 절감형', score: type === 'shared' ? 93 : (sev === 'mild' ? 82 : 60),
        desc: '간병인 1명이 2~4명을 함께 돌봐 비용을 낮춥니다. 거동이 가능한 경증 환자에 적합합니다.',
        tags: ['하루 3~6만원', '경증 추천', '교대 확인'], icon: 'ic-users'
      });
      list.push({
        title: '병원 통합병동 대안', score: 72,
        desc: '간호·간병통합서비스 병동은 1일 약 2만 4천원 수준. 입원 예정 병원에 병동이 있는지 먼저 확인하세요.',
        tags: ['건강보험', '83.9% 절감', '병원 확인'], icon: 'ic-shield'
      });
    } else if (place === 'nursing') {
      list.push({
        title: '요양병원 다인 케어형', score: type === 'multi' ? 94 : (sev === 'mild' ? 82 : 66),
        desc: '3:1~6:1 다인간병으로 비용을 낮추는 요양병원의 일반 방식. 상태가 안정된 장기 입원에 적합합니다.',
        tags: ['하루 3~6만원', '장기 입원', '배상보험 확인'], icon: 'ic-bed'
      });
      list.push({
        title: '요양병원 1:1 중증 전담형', score: type === 'private' ? 95 : (sev === 'severe' ? 84 : 70),
        desc: '와상·석션·경관식 등 처치가 많은 중증 환자를 전담합니다. 추가 요금 항목을 반드시 확인하세요.',
        tags: ['중증 전담', '추가요금 확인', '교대 방식'], icon: 'ic-health'
      });
      list.push({
        title: '간병비 급여화 시범사업 확인', score: 71,
        desc: '의료 필요도가 높은 환자부터 건강보험 적용이 추진 중입니다. 참여 병원·대상 여부를 원무과에 문의하세요.',
        tags: ['건강보험', '시범사업', '원무과 문의'], icon: 'ic-lifebuoy'
      });
    } else {
      list.push({
        title: '재택 종일 상주형', score: type === 'live24' ? 95 : (type === 'visit' ? 84 : 79),
        desc: '간병인이 집에서 종일 또는 주·야간으로 돌봅니다. 거동이 어렵거나 치매가 있을 때 적합합니다.',
        tags: ['종일 돌봄', '가족 알림', '일일 리포트'], icon: 'ic-home'
      });
      list.push({
        title: '재택 시간제 방문형', score: type === 'visit' ? 93 : 76,
        desc: '하루 4시간 전후로 방문해 식사·위생·병원 동행을 돕습니다. 비용을 줄이고 가족이 함께 돌볼 수 있습니다.',
        tags: ['시간제', '유연한 예약', '동행·가사'], icon: 'ic-clock'
      });
      list.push({
        title: '장기요양 방문요양 연계형', score: 74,
        desc: '장기요양등급이 있으면 국비 지원 방문요양·주야간보호와 민간 간병을 함께 설계할 수 있습니다.',
        tags: ['본인부담 15%', '등급 필요', '국비 지원'], icon: 'ic-lifebuoy'
      });
    }

    list.sort(function (a, b) { return b.score - a.score; });
    wrap.innerHTML = list.slice(0, 3).map(function (m, i) {
      return '<div class="match-card' + (i === 0 ? ' top' : '') + '">' +
        '<div class="mc-top"><div class="mc-title">' + ico(m.icon) + m.title + '</div><span class="mc-score">궁합 ' + m.score + '%</span></div>' +
        '<div class="mc-desc">' + m.desc + '</div>' +
        '<div class="mc-tags">' + m.tags.map(function (t) { return '<span class="mini-tag teal">' + t + '</span>'; }).join('') + '</div>' +
        '</div>';
    }).join('');
  }

  function buildReqText(c) {
    var lines = [];
    lines.push('[돌봄안심 1번지 — 케어 매칭 의뢰 요약 (참고 양식)]');
    lines.push('· 돌봄 장소: ' + placeLabel());
    lines.push('· 희망 형태: ' + c.type.label);
    lines.push('· 환자 상태: ' + c.sev.label + ' (' + c.sev.desc + ')');
    lines.push('· 지역: ' + c.reg.label);
    lines.push('· 예상 기간: ' + c.days + '일');
    lines.push('· 참고 일당: ' + wonRange(c.dl, c.dh) + ' (식대 ' + (sim.meal ? '별도 포함 가정' : '미포함 가정') + ')');
    lines.push('· 예상 총비용: ' + wonRange(c.totalL, c.totalH) + (sim.fee ? ' (소개·중개 수수료 별도 가정 포함)' : ''));
    lines.push('');
    lines.push('아래 5가지를 꼭 회신해 주세요.');
    lines.push('1) 정찰제 일당과 추가 요금(석션·경관식·격리·식대·야간·휴일) 포함 여부');
    lines.push('2) 배상책임보험 가입증명서 사본');
    lines.push('3) 결근 시 대체 인력 투입까지 걸리는 시간');
    lines.push('4) 최근 건강검진·범죄경력 조회 결과와 교육 수료 여부');
    lines.push('5) 2주 체험 기간·중도 교체·환불 조건');
    lines.push('');
    lines.push('※ 위 금액은 공개 시세 기반 참고 범위입니다. 실제 견적을 회신해 주세요.');
    return lines.join('\n');
  }

  function renderReqCard(c) {
    var el = $('#reqBody');
    if (el) el.textContent = buildReqText(c);
  }

  function bindSimEvents() {
    var dr = $('#daysRange'), dn = $('#daysNum');
    if (!dr) return;
    dr.addEventListener('input', function () {
      sim.days = Math.min(365, Math.max(1, Number(dr.value) || 1));
      dn.value = sim.days;
      $('#daysVal').textContent = sim.days + '일';
      updateSim();
    });
    dn.addEventListener('input', function () {
      var v = Math.min(365, Math.max(1, Number(dn.value) || 1));
      sim.days = v;
      dr.value = Math.min(90, v);
      $('#daysVal').textContent = v + '일';
      updateSim();
    });
    $('#optMeal').addEventListener('change', function () { sim.meal = this.checked; renderSimControls(); updateSim(); });
    $('#optIns').addEventListener('change', function () { sim.ins = this.checked; renderSimControls(); updateSim(); });
    $('#optFee').addEventListener('change', function () { sim.fee = this.checked; renderSimControls(); updateSim(); });
    $('#copyReq').addEventListener('click', function () { copyText(buildReqText(calcSim()), '매칭 의뢰 카드를 복사했습니다.'); });
  }

  /* ============================================================
     3. 검증 배지 체크리스트
     ============================================================ */
  var checked = load(LS.checks, {});
  if (!checked || typeof checked !== 'object') checked = {};

  function badgeState() {
    var n = D.badges.filter(function (b) { return !!checked[b.id]; }).length;
    return { n: n, total: D.badges.length, pct: Math.round(n / D.badges.length * 100) };
  }

  function renderBadges() {
    var wrap = $('#badgeGrid');
    if (!wrap) return;
    wrap.innerHTML = D.badges.map(function (b) {
      var on = !!checked[b.id];
      return '<label class="badge-item' + (on ? ' on' : '') + '" for="bd-' + b.id + '">' +
        '<input type="checkbox" id="bd-' + b.id + '" data-badge="' + b.id + '"' + (on ? ' checked' : '') + '>' +
        '<span class="badge-check">' + ico('ic-check') + '</span>' +
        '<span class="badge-body"><span class="bt">' + b.title + '</span>' +
        '<span class="bd">' + b.desc + '</span>' +
        '<span class="tip">' + b.tip + '</span></span>' +
        '</label>';
    }).join('');
    $$('[data-badge]', wrap).forEach(function (inp) {
      inp.addEventListener('change', function () {
        checked[inp.getAttribute('data-badge')] = inp.checked;
        if (!inp.checked) delete checked[inp.getAttribute('data-badge')];
        save(LS.checks, checked);
        renderBadges();
      });
    });
    updateTrust();
  }

  function trustVerdict(n) {
    if (n === 0) return ['아직 확인한 배지가 없습니다', '상담 전에 최소 5개(신원·범죄경력·배상보험·건강검진·리뷰)는 확인하는 것을 권합니다.'];
    if (n <= 3) return ['추가 확인이 필요합니다', n + '개 확인 · 신원·배상책임보험·최근 리뷰까지 확인해야 안심할 수 있습니다.'];
    if (n <= 5) return ['기본 확인 단계입니다', n + '개 확인 · 노쇼 보증·정찰제·건강검진 항목을 더 확인해 보세요.'];
    if (n <= 7) return ['신뢰할 수 있는 수준입니다', n + '개 확인 · 남은 항목 1개까지 확인하면 최상위 신뢰입니다.'];
    return ['8가지 모두 확인 완료!', '최상위 신뢰 단계입니다. 가입증명서·조회 결과는 사본으로 보관하세요.'];
  }

  function updateTrust() {
    var s = badgeState();
    var ring = $('#trustRing');
    if (!ring) return;
    ring.style.setProperty('--p', s.pct);
    $('#trustScore').innerHTML = s.n + '<small>/' + s.total + '</small>';
    var v = trustVerdict(s.n);
    $('#trustVerdict').textContent = v[0];
    $('#trustDesc').textContent = v[1];
    $('#trustBar').style.width = s.pct + '%';
  }

  function checklistText() {
    var s = badgeState();
    var lines = ['[돌봄안심 1번지 — 간병인·기관 검증 배지 체크리스트]', '확인 ' + s.n + '/' + s.total + ' (' + s.pct + '%)', ''];
    D.badges.forEach(function (b) {
      lines.push((checked[b.id] ? '☑ ' : '☐ ') + b.title + ' — ' + b.desc);
    });
    lines.push('');
    lines.push('※ 신원·범죄경력·배상책임보험은 가입증명서·조회 결과 사본으로 직접 확인하세요.');
    return lines.join('\n');
  }

  function requestMsgText() {
    return [
      '[간병인·기관 확인 요청 문구]',
      '안녕하세요. 간병 시작 전에 아래 5가지를 확인하고 싶습니다.',
      '1. 간병인 성함·경력과 신원 확인 절차(신분증·본인 명의 휴대폰)',
      '2. 성범죄·아동학대 등 범죄경력 조회 동의 및 최근 조회 결과',
      '3. 배상책임보험 가입증명서 사본(사고당 보장 한도·총 보상 한도 표시)',
      '4. 최근 1년 이내 건강검진 결과와 요양보호사 자격·교육 수료 여부',
      '5. 갑작스러운 결근 시 대체 인력 투입까지 걸리는 시간과 취소·환불 규정',
      '추가로 일당·식대·소개 수수료·석션·경관식 등 추가 요금 항목을 서면으로 부탁드립니다.',
      '감사합니다.'
    ].join('\n');
  }

  /* ============================================================
     4. 계약 특약 · 일일 돌봄 리포트
     ============================================================ */
  var CT_FIELDS = ['ctPatient', 'ctGuardian', 'ctCarer', 'ctPlace', 'ctStart', 'ctDays', 'ctRate', 'ctMeal', 'ctHours', 'ctPay', 'ctReplace', 'ctPhone'];
  var ctState = load(LS.contract, {});
  var clausesOn = load(LS.clauses, {});
  D.clauses.forEach(function (c) { if (typeof clausesOn[c.id] === 'undefined') clausesOn[c.id] = true; });

  function fillContractDefaults() {
    var today = todayStr();
    var compact = { ctPatient: '김○자', ctGuardian: '박○영', ctCarer: '○○간병센터', ctPlace: '○○병원 7병동 712호', ctStart: today, ctDays: 14, ctRate: 130000, ctMeal: 0, ctHours: '24시간 (상주)', ctPay: '매주 일요일 정산', ctReplace: '12', ctPhone: '' };
    CT_FIELDS.forEach(function (id) {
      var el = $('#' + id);
      if (!el) return;
      var v = (ctState && ctState[id] !== undefined) ? ctState[id] : compact[id];
      el.value = v;
    });
  }

  function readContract() {
    var o = {};
    CT_FIELDS.forEach(function (id) { var el = $('#' + id); o[id] = el ? el.value : ''; });
    return o;
  }

  function renderClauseList() {
    var wrap = $('#clauseList');
    if (!wrap) return;
    wrap.innerHTML = D.clauses.map(function (c) {
      var on = !!clausesOn[c.id];
      return '<label class="chip-toggle' + (on ? ' on' : '') + '"><input type="checkbox" data-clause="' + c.id + '"' + (on ? ' checked' : '') + '><span><b>' + c.title + '</b> — ' + c.text.replace(/\{[a-zA-Z]+\}/g, '…') + '</span></label>';
    }).join('');
    $$('[data-clause]', wrap).forEach(function (inp) {
      inp.addEventListener('change', function () {
        clausesOn[inp.getAttribute('data-clause')] = inp.checked;
        save(LS.clauses, clausesOn);
        renderClauseList(); renderContract();
      });
    });
  }

  function buildContractText() {
    var o = readContract();
    var days = Math.max(1, Number(o.ctDays) || 1);
    var rate = Math.max(0, Number(String(o.ctRate).replace(/[^0-9]/g, '')) || 0);
    var meal = Math.max(0, Number(String(o.ctMeal).replace(/[^0-9]/g, '')) || 0);
    var start = o.ctStart || todayStr();
    var end = addDays(start, days);
    var total = rate * days + meal * days;

    var L = [];
    L.push('간병 서비스 안전 계약서 (특약 포함)');
    L.push('');
    L.push('갑(보호자): ' + (o.ctGuardian || '____________'));
    L.push('을(간병인·기관): ' + (o.ctCarer || '____________'));
    L.push('환자: ' + (o.ctPatient || '____________'));
    L.push('돌봄 장소: ' + (o.ctPlace || '____________'));
    L.push('계약 기간: ' + fmtDateKo(start) + ' ~ ' + fmtDateKo(end) + ' (' + days + '일)');
    L.push('근무 시간: ' + (o.ctHours || ''));
    L.push('요금: 일당 ' + won(rate) + '원 · 식대 ' + (meal > 0 ? won(meal) + '원/일' : '없음(별도 없음)'));
    L.push('총 예상 금액: ' + won(total) + '원 (간병료 ' + won(rate * days) + '원 + 식대 ' + won(meal * days) + '원)');
    L.push('정산 방법: ' + (o.ctPay || ''));
    if (o.ctPhone) L.push('비상 연락처: ' + o.ctPhone);
    L.push('');
    L.push('■ 특약 사항');
    var n = 0;
    D.clauses.forEach(function (c) {
      if (!clausesOn[c.id]) return;
      n++;
      var t = c.text
        .replace(/\{rate\}/g, won(rate))
        .replace(/\{meal\}/g, meal > 0 ? '1일 ' + won(meal) + '원' : '없음(별도 없음)')
        .replace(/\{replaceHours\}/g, o.ctReplace || '12')
        .replace(/\{hours\}/g, o.ctHours || '');
      L.push('제' + n + '조 (' + c.title + ') ' + t);
    });
    if (n === 0) L.push('선택한 특약이 없습니다. 기본 특약을 3개 이상 선택하는 것을 권합니다.');
    L.push('');
    L.push('■ 서명');
    L.push('갑(보호자): ' + (o.ctGuardian || '____________') + '  (서명) __________');
    L.push('을(간병인·기관): ' + (o.ctCarer || '____________') + '  (서명) __________');
    L.push('');
    L.push('작성일: ' + fmtDateKo(todayStr()));
    L.push('');
    L.push('※ 본 문서는 참고용 양식이며 법률 자문이 아닙니다. 실제 계약 전 쌍방이 내용을 확인하고, 기관·병원의 규정과 요금을 함께 확인하세요.');
    return L.join('\n');
  }

  function renderContract() {
    var el = $('#contractPreview');
    if (el) el.textContent = buildContractText();
    ctState = readContract();
    save(LS.contract, ctState);
  }

  function renderSavedContracts() {
    var wrap = $('#savedContracts');
    if (!wrap) return;
    var list = load(LS.savedContracts, []);
    if (!list.length) {
      wrap.innerHTML = '<div class="empty">저장한 계약서가 없습니다. 위 「계약서 저장」을 누르면 이 기기에 저장됩니다.</div>';
      return;
    }
    wrap.innerHTML = list.map(function (it, idx) {
      return '<div class="saved-item">' + ico('ic-doc') +
        '<div class="si-main"><div>' + it.name + '</div><div class="si-sub">' + it.savedAt + ' 저장</div></div>' +
        '<button class="icon-btn" type="button" data-ct-copy="' + idx + '" aria-label="복사">' + ico('ic-copy') + '</button>' +
        '<button class="icon-btn" type="button" data-ct-load="' + idx + '" aria-label="불러오기">' + ico('ic-save') + '</button>' +
        '<button class="icon-btn" type="button" data-ct-del="' + idx + '" aria-label="삭제">' + ico('ic-trash') + '</button>' +
        '</div>';
    }).join('');
    $$('[data-ct-copy]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        var it = load(LS.savedContracts, [])[Number(b.getAttribute('data-ct-copy'))];
        if (it) copyText(it.text, '저장한 계약서를 복사했습니다.');
      });
    });
    $$('[data-ct-load]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        var it = load(LS.savedContracts, [])[Number(b.getAttribute('data-ct-load'))];
        if (!it) return;
        CT_FIELDS.forEach(function (id) { if (it.fields && it.fields[id] !== undefined && $('#' + id)) $('#' + id).value = it.fields[id]; });
        if (it.clauses) { clausesOn = it.clauses; save(LS.clauses, clausesOn); renderClauseList(); }
        renderContract();
        activateTab('forms');
        toast('계약서를 불러왔습니다.');
      });
    });
    $$('[data-ct-del]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        var arr = load(LS.savedContracts, []);
        var i = Number(b.getAttribute('data-ct-del'));
        if (arr[i]) { arr.splice(i, 1); save(LS.savedContracts, arr); renderSavedContracts(); toast('삭제했습니다.'); }
      });
    });
  }

  function bindContractEvents() {
    CT_FIELDS.forEach(function (id) {
      var el = $('#' + id);
      if (el) el.addEventListener('input', renderContract);
      if (el && el.tagName === 'SELECT') el.addEventListener('change', renderContract);
    });
    $('#copyContract').addEventListener('click', function () { copyText(buildContractText(), '계약서를 복사했습니다.'); });
    $('#printContract').addEventListener('click', function () { printText('간병 서비스 안전 계약서 (특약 포함)', buildContractText()); });
    $('#saveContract').addEventListener('click', function () {
      var arr = load(LS.savedContracts, []);
      var o = readContract();
      arr.unshift({
        name: (o.ctPatient || '환자') + ' · ' + (o.ctStart || todayStr()) + ' · ' + (Number(o.ctDays) || 1) + '일',
        savedAt: new Date().toLocaleString('ko-KR'),
        fields: o, clauses: Object.assign({}, clausesOn), text: buildContractText()
      });
      arr = arr.slice(0, 20);
      save(LS.savedContracts, arr);
      renderSavedContracts();
      toast('계약서를 저장했습니다.');
    });
    $('#resetContract').addEventListener('click', function () {
      ctState = {}; save(LS.contract, {});
      D.clauses.forEach(function (c) { clausesOn[c.id] = true; });
      save(LS.clauses, clausesOn);
      fillContractDefaults(); renderClauseList(); renderContract();
      toast('기본값으로 되돌렸습니다.');
    });
  }

  /* ---------- 일일 돌봄 리포트 ---------- */
  var LOG_FIELDS = ['lgDate', 'lgWriter', 'lgPatient', 'lgB', 'lgL', 'lgD', 'lgBp', 'lgPulse', 'lgTemp', 'lgSpo2', 'lgBowel', 'lgTurn', 'lgSleep', 'lgMood', 'lgNote'];

  function readLogForm() {
    var o = {};
    LOG_FIELDS.forEach(function (id) { var el = $('#' + id); o[id] = el ? el.value : ''; });
    o.meds = $$('.lgMed').filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
    return o;
  }

  function buildLogText(o) {
    o = o || readLogForm();
    var allMeds = ['아침', '점심', '저녁', '취침 전'];
    var missing = allMeds.filter(function (m) { return o.meds.indexOf(m) === -1; });
    var L = [];
    L.push('일일 돌봄 리포트');
    L.push('');
    L.push('· 날짜: ' + (o.lgDate || todayStr()));
    L.push('· 환자: ' + (o.lgPatient || '-') + ' / 작성자: ' + (o.lgWriter || '-'));
    L.push('· 식사: 아침 ' + o.lgB + ' · 점심 ' + o.lgL + ' · 저녁 ' + o.lgD);
    L.push('· 복약: ' + (o.meds.length ? o.meds.join(', ') + ' 완료' : '복약 없음') + (missing.length ? ' / 미체크: ' + missing.join(', ') : ' / 4회 모두 체크'));
    L.push('· 활력: 혈압 ' + (o.lgBp || '-') + ' · 맥박 ' + (o.lgPulse || '-') + ' · 체온 ' + (o.lgTemp || '-') + ' · 산소포화도 ' + (o.lgSpo2 || '-'));
    L.push('· 배변·배뇨: ' + o.lgBowel);
    L.push('· 체위변경: ' + o.lgTurn);
    L.push('· 수면: ' + o.lgSleep + ' / 기분·의식: ' + o.lgMood);
    L.push('· 특이사항·간호사 보고: ' + (o.lgNote || '없음'));
    L.push('');
    L.push('※ 위 기록은 간병인·보호자가 작성한 참고 기록입니다. 이상 징후가 있으면 즉시 병원 의료진에게 알리세요.');
    return L.join('\n');
  }

  function renderLogPreview() {
    var el = $('#logPreview');
    if (el) el.textContent = buildLogText();
  }

  function renderSavedLogs() {
    var wrap = $('#savedLogs');
    if (!wrap) return;
    var list = load(LS.logs, []);
    var cnt = $('#logCount');
    if (cnt) cnt.textContent = list.length + '건';
    if (!list.length) {
      wrap.innerHTML = '<div class="empty">저장한 리포트가 없습니다. 날짜를 확인하고 「오늘 리포트 저장」을 누르세요.</div>';
      return;
    }
    wrap.innerHTML = list.map(function (it, idx) {
      return '<div class="saved-item">' + ico('ic-health') +
        '<div class="si-main"><div>' + it.date + ' · ' + (it.patient || '환자') + '</div><div class="si-sub">식사 ' + it.meal + ' · 활력 ' + it.vital + ' · ' + it.writer + '</div></div>' +
        '<button class="icon-btn" type="button" data-lg-copy="' + idx + '" aria-label="복사">' + ico('ic-copy') + '</button>' +
        '<button class="icon-btn" type="button" data-lg-print="' + idx + '" aria-label="인쇄">' + ico('ic-print') + '</button>' +
        '<button class="icon-btn" type="button" data-lg-del="' + idx + '" aria-label="삭제">' + ico('ic-trash') + '</button>' +
        '</div>';
    }).join('');
    $$('[data-lg-copy]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        var it = load(LS.logs, [])[Number(b.getAttribute('data-lg-copy'))];
        if (it) copyText(it.text, '리포트를 복사했습니다.');
      });
    });
    $$('[data-lg-print]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        var it = load(LS.logs, [])[Number(b.getAttribute('data-lg-print'))];
        if (it) printText('일일 돌봄 리포트 · ' + it.date, it.text);
      });
    });
    $$('[data-lg-del]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        var arr = load(LS.logs, []);
        var i = Number(b.getAttribute('data-lg-del'));
        if (arr[i]) { arr.splice(i, 1); save(LS.logs, arr); renderSavedLogs(); toast('삭제했습니다.'); }
      });
    });
  }

  function bindLogEvents() {
    var form = ['lgDate', 'lgWriter', 'lgPatient', 'lgB', 'lgL', 'lgD', 'lgBp', 'lgPulse', 'lgTemp', 'lgSpo2', 'lgBowel', 'lgTurn', 'lgSleep', 'lgMood', 'lgNote'];
    form.forEach(function (id) {
      var el = $('#' + id);
      if (el) { el.addEventListener('input', renderLogPreview); el.addEventListener('change', renderLogPreview); }
    });
    $$('.lgMed').forEach(function (c) { c.addEventListener('change', renderLogPreview); });
    $('#lgDate').value = todayStr();
    renderLogPreview();

    $('#copyLog').addEventListener('click', function () { copyText(buildLogText(), '리포트 미리보기를 복사했습니다.'); });
    $('#printLog').addEventListener('click', function () { printText('일일 돌봄 리포트 · ' + ($('#lgDate').value || todayStr()), buildLogText()); });
    $('#saveLog').addEventListener('click', function () {
      var o = readLogForm();
      var arr = load(LS.logs, []);
      arr.unshift({
        date: o.lgDate || todayStr(),
        patient: o.lgPatient,
        writer: o.lgWriter || '-',
        meal: o.lgB.charAt(0) + '/' + o.lgL.charAt(0) + '/' + o.lgD.charAt(0),
        vital: (o.lgBp || '-') + ' / ' + (o.lgPulse || '-'),
        text: buildLogText(o)
      });
      arr = arr.slice(0, 90);
      save(LS.logs, arr);
      renderSavedLogs();
      toast('오늘의 돌봄 리포트를 저장했습니다.');
    });
    $('#clearLogForm').addEventListener('click', function () {
      ['lgBp', 'lgPulse', 'lgTemp', 'lgSpo2', 'lgNote'].forEach(function (id) { $('#' + id).value = ''; });
      $('#lgB').value = '전량'; $('#lgL').value = '전량'; $('#lgD').value = '전량';
      $('#lgBowel').value = '정상'; $('#lgTurn').value = '2시간마다 (12회)'; $('#lgSleep').value = '잘 잤음'; $('#lgMood').value = '명료·안정';
      renderLogPreview();
    });
  }

  /* ============================================================
     5. 지원제도 자가점검
     ============================================================ */
  var sc = load(LS.selfcheck, { age: null, need: null, mobility: null, dementia: null, care: null, income: null });
  var DEMENTIA_OPTS = [{ id: 'yes', label: '있음 (치매 진단)' }, { id: 'no', label: '없음' }];

  var SC_QUESTIONS = [
    { key: 'age', n: 1, q: '연령 · 노인성 질병은?', opts: D.selfcheck.ageOptions },
    { key: 'need', n: 2, q: '6개월 이상 다른 사람의 도움이 필요한가요?', opts: D.selfcheck.needOptions },
    { key: 'mobility', n: 3, q: '거동·일상생활 수준은?', opts: D.selfcheck.mobilityOptions },
    { key: 'dementia', n: 4, q: '치매 진단을 받았나요?', opts: DEMENTIA_OPTS },
    { key: 'care', n: 5, q: '현재 돌봄 상황은?', opts: D.selfcheck.careOptions },
    { key: 'income', n: 6, q: '소득 구분은?', opts: D.selfcheck.incomeOptions }
  ];

  function renderSelfcheck() {
    var wrap = $('#selfcheckForm');
    if (!wrap) return;
    wrap.innerHTML = SC_QUESTIONS.map(function (q) {
      return '<div class="q-block"><div class="q-title"><span class="q-num">' + q.n + '</span>' + q.q + '</div><div class="opt-list" data-q="' + q.key + '">' +
        q.opts.map(function (o) {
          return '<button type="button" class="opt-btn' + (sc[q.key] === o.id ? ' active' : '') + '" data-qkey="' + q.key + '" data-qval="' + o.id + '">' + o.label + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    $$('[data-qkey]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        sc[b.getAttribute('data-qkey')] = b.getAttribute('data-qval');
        save(LS.selfcheck, sc);
        renderSelfcheck();
        renderSelfcheckResult();
      });
    });
    renderSelfcheckResult();
  }

  function renderSelfcheckResult() {
    var title = $('#gradeTitle'), desc = $('#gradeDesc'), listEl = $('#supportList');
    if (!title) return;
    var done = SC_QUESTIONS.every(function (q) { return sc[q.key]; });
    var eligible = !!(sc.age && sc.need && D.selfcheck.ageOptions.filter(function (o) { return o.id === sc.age; })[0].ok && D.selfcheck.needOptions.filter(function (o) { return o.id === sc.need; })[0].ok);
    var mob = D.selfcheck.mobilityOptions.filter(function (o) { return o.id === sc.mobility; })[0];

    if (!done) {
      title.textContent = '문항을 모두 선택해 주세요';
      desc.textContent = '선택한 답변에 따라 예상 등급과 해당 가능성이 높은 지원제도를 안내합니다. 아직 ' + SC_QUESTIONS.filter(function (q) { return !sc[q.key]; }).length + '개 문항이 남았습니다.';
    } else if (!eligible) {
      title.textContent = '장기요양 신청 대상 가능성이 낮습니다';
      desc.textContent = '65세 이상이 아니거나 6개월 이상 지속적인 도움 필요가 확인되지 않으면 등급 신청이 어려울 수 있습니다. 최근 입원·수술 등 급성기 질환은 판정이 보류될 수 있으니, 필요하면 공단(1577-1000)에 상담하세요. 아래 지원제도도 함께 확인해 보세요.';
    } else {
      var g = mob ? mob.grade : '등급 판정 필요';
      if (sc.dementia === 'yes' && mob && mob.id !== 'dementia') g = g + ' · 치매 보완서류 필요';
      title.textContent = '신청 권장 — ' + g;
      desc.textContent = '자가점검상 등급 가능성이 있습니다. 실제 등급은 공단 방문조사(90개 항목)와 의사소견서, 등급판정위원회 심의로 확정되며 신청 후 30일 이내 통지됩니다.';
    }

    // 지원제도 카드
    var care = sc.care, inc = sc.income;
    var items = [];
    items.push({
      icon: 'ic-lifebuoy', title: '노인장기요양보험 (재가·시설·복지용구)',
      hit: eligible, pill: eligible ? '신청 권장' : '해당 가능성 낮음',
      desc: '등급 판정 시 방문요양·주야간보호·요양원·복지용구 이용. 본인부담 재가 15%·시설 20%·복지용구 15%, 소득별 40~60% 경감, 기초수급자는 면제.',
      meta: '신청: 국민건강보험공단 지사 · 전화 1577-1000 · 정부24 · 「건강보험25시」 앱'
    });
    items.push({
      icon: 'ic-hospital', title: '간호·간병통합서비스 (병원 입원)',
      hit: care === 'hospital', pill: care === 'hospital' ? '확인 권장' : '입원 시 확인',
      desc: '일반병동 입원료+간병비 1일 146,292원 vs 통합병동 1일 23,620원(2026 복지부 분석, 83.9% 절감). 병원 병동별 참여 여부가 다릅니다.',
      meta: '입원 병원 원무과·간호부에 통합병동 여부와 본인부담금 문의'
    });
    items.push({
      icon: 'ic-bed', title: '요양병원 간병비 급여화 (시범사업 추진)',
      hit: care === 'nursing', pill: care === 'nursing' ? '확인 권장' : '요양병원 입원 시 확인',
      desc: '의료 필요도가 높은 환자부터 건강보험 적용을 단계적으로 확대하는 로드맵이 추진 중입니다. 대상·일정은 최신 공고에 따라 달라질 수 있습니다.',
      meta: '요양병원 원무과에 참여 여부·대상 여부 문의'
    });
    items.push({
      icon: 'ic-coins', title: '지자체 간병비 지원 (저소득·1인가구·중증질환)',
      hit: inc === 'basic' || inc === 'near', pill: (inc === 'basic' || inc === 'near') ? '신청 가능성 높음' : '거주지 확인',
      desc: '저소득층·1인가구·4대 중증질환자를 위한 지자체별 사업. 예: 경기도 간병 SOS 연 최대 120만원, 성남시 1인가구 연 최대 70만원(1일 10만원·7일 이내).',
      meta: '주민센터 · 정부24 보조금24 · 지자체 복지과 문의 (구비서류: 간병일지·입퇴원확인서·영수증·진단서)'
    });
    items.push({
      icon: 'ic-umbrella', title: '민간 간병보험 (간병인 사용일당·가족간병)',
      hit: true, pill: '가입 약관 확인',
      desc: '가족간병 보장 여부, 중증 기준, 일당 한도(2025년 5월 보장 기준 강화)를 약관으로 확인하세요. 가족간병 등록 시 간병일지·확인서가 필요할 수 있습니다.',
      meta: '가입 보험사 고객센터 · 보험 설계사 · 청구 서류 목록 확인'
    });
    items.push({
      icon: 'ic-home', title: '돌봄 공백·1인가구 지원 (공공 돌봄)',
      hit: inc === 'basic' || inc === 'near' || care === 'home', pill: '확인 권장',
      desc: '노인맞춤돌봄서비스, 응급안전안심서비스, 통합사례관리 등 공공 돌봄을 함께 확인하세요. 보호자가 없거나 돌봄 공백이 큰 경우 우선 연결됩니다.',
      meta: '주민센터 맞춤형복지팀 · 국민건강보험공단 · 노인맞춤돌봄 수행기관'
    });

    if (listEl) {
      listEl.innerHTML = items.map(function (it) {
        return '<div class="support-card' + (it.hit ? ' hit' : '') + '">' +
          '<span class="ico-bubble ' + (it.hit ? 'teal' : 'blue') + '">' + ico(it.icon) + '</span>' +
          '<div class="sc-body"><div class="sc-title">' + it.title + ' <span class="' + (it.hit ? 'pill-ok' : 'pill-maybe') + '">' + it.pill + '</span></div>' +
          '<div class="sc-desc">' + it.desc + '</div><div class="sc-meta">' + it.meta + '</div></div></div>';
      }).join('');
    }

    var noteEl = $('#supportPrep');
    if (!noteEl) {
      var hero = $('#gradeHero');
      if (hero && hero.parentNode) {
        noteEl = document.createElement('div');
        noteEl.id = 'supportPrep';
        noteEl.className = 'note-box blue';
        noteEl.style.marginTop = '10px';
        hero.parentNode.insertBefore(noteEl, hero.nextSibling);
      }
    }
    if (noteEl) {
      noteEl.innerHTML = '<b>지금 준비할 서류</b> — 간병일지(개인간병), 입·퇴원확인서, 간병비 영수증(1일·시간당 단가 표시), 진단서·의사소견서, 통장사본, 신분증. 지자체 사업은 중복 지원이 제한되니 먼저 확인하세요.';
    }
  }

  /* ============================================================
     6. 벤치마크 · 7. 예시 카드 · 8. 출처
     ============================================================ */
  function renderBench() {
    var merged = $('#mergedGrid');
    if (merged) {
      merged.innerHTML = D.merged.map(function (m, i) {
        var tone = ['teal', 'blue', 'violet', 'pink', 'amber', 'green'][i % 6];
        return '<div class="merged-card"><span class="ico-bubble ' + tone + '">' + ico(m.icon) + '</span><div><b>' + m.title + '</b><span>' + m.desc + '</span></div></div>';
      }).join('');
    }
    var body = $('#benchBody');
    if (body) {
      body.innerHTML = D.benchmarks.map(function (b) {
        var rc = b.region === '국내' ? 'kr' : 'gl';
        return '<tr>' +
          '<td class="b-no">' + b.no + '</td>' +
          '<td class="b-type"><span class="region-chip ' + rc + '">' + b.region + '</span><br>' + b.type + '<small>' + b.tag + '</small></td>' +
          '<td>' + b.strength + '</td>' +
          '<td>' + b.limit + '</td>' +
          '<td><b>' + b.adopt + '</b></td>' +
          '<td>' + b.evidence + '</td>' +
          '<td style="font-size:.75rem;color:var(--muted);">' + b.src + '</td>' +
          '</tr>';
      }).join('');
    }
  }

  var cardFilter = '전체';
  var CARD_FILTERS = ['전체', '병원', '요양병원', '재택', '치매', '와상', '시간제'];
  var BADGE_ICON = {};
  D.badges.forEach(function (b) { BADGE_ICON[b.id] = b.icon; });

  function renderCards() {
    var fWrap = $('#cardFilters');
    if (fWrap) {
      fWrap.innerHTML = CARD_FILTERS.map(function (f) {
        return '<button type="button" class="filter-btn' + (cardFilter === f ? ' active' : '') + '" data-filter="' + f + '">' + f + '</button>';
      }).join('');
      $$('[data-filter]', fWrap).forEach(function (b) {
        b.addEventListener('click', function () { cardFilter = b.getAttribute('data-filter'); renderCards(); });
      });
    }
    var grid = $('#careGrid');
    if (!grid) return;
    var list = D.examples.filter(function (c) {
      if (cardFilter === '전체') return true;
      return c.tags.indexOf(cardFilter) !== -1;
    });
    if (!list.length) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1;">조건에 맞는 예시 카드가 없습니다. 다른 필터를 눌러 보세요.</div>';
      return;
    }
    grid.innerHTML = list.map(function (c, i) {
      var av = (i % 6) + 1;
      var badgeHtml = D.badges.map(function (b) {
        var has = c.badges.indexOf(b.id) !== -1;
        return '<span class="bmini' + (has ? '' : ' off') + '" title="' + b.title + (has ? ' 확인' : ' 미확인') + '">' + ico(BADGE_ICON[b.id]) + '</span>';
      }).join('');
      return '<article class="care-card">' +
        '<div class="care-top"><span class="avatar av-' + av + '">' + c.name.charAt(0) + '</span>' +
        '<div><div class="care-name">' + c.name + ' <small style="font-weight:700;color:var(--muted);font-size:.76rem;">' + c.gender + ' · ' + c.age + '</small></div>' +
        '<div class="care-meta">' + c.region + ' · 경력 ' + c.years + '년 · ' + c.avail + '</div>' +
        '<div class="care-rate">' + c.rate + ' <span style="color:var(--muted);font-weight:700;font-size:.74rem;">/ 1일 참고</span></div></div></div>' +
        '<div class="care-intro">' + c.intro + '</div>' +
        '<div class="care-tags">' + c.tags.map(function (t) { return '<span class="mini-tag teal">' + t + '</span>'; }).join('') + '</div>' +
        '<div class="care-badges" aria-label="검증 배지 ' + c.badges.length + '개">' + badgeHtml + '</div>' +
        '<div class="care-foot"><span>평점 ' + c.rating + ' (' + c.reviews + ')</span><span>배지 ' + c.badges.length + '/' + D.badges.length + '</span></div>' +
        '</article>';
    }).join('');
  }

  function renderSources() {
    var el = $('#sourceList');
    if (!el) return;
    el.innerHTML = D.sources.map(function (s) { return '<li>' + s + '</li>'; }).join('');
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    renderMarket();
    renderSimControls();
    bindSimEvents();
    updateSim();

    renderBadges();
    $('#copyChecklist').addEventListener('click', function () { copyText(checklistText(), '체크리스트를 복사했습니다.'); });
    $('#printChecklist').addEventListener('click', function () { printText('간병인·기관 검증 배지 체크리스트', checklistText()); });
    $('#requestMsg').textContent = requestMsgText();
    $('#copyRequestMsg').addEventListener('click', function () { copyText(requestMsgText(), '요청 문구를 복사했습니다.'); });

    fillContractDefaults();
    renderClauseList();
    bindContractEvents();
    renderContract();
    renderSavedContracts();

    bindLogEvents();
    renderSavedLogs();

    renderSelfcheck();
    $('#resetSelfcheck').addEventListener('click', function () {
      sc = { age: null, need: null, mobility: null, dementia: null, care: null, income: null };
      save(LS.selfcheck, sc);
      renderSelfcheck();
    });

    renderBench();
    renderCards();
    renderSources();

    var h = (location.hash || '').replace('#', '');
    if (h && TAB_NAMES.indexOf(h) !== -1) activateTab(h, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
