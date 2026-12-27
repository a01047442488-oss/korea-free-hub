/* 소기업총무실 (SMB Office Hub) v2.2 — 용역·공급업체 계약서 누수·만기 보드 (48회차 ④ MARC형)
   · 계약명·업체·분류·월 비용·만기일·자동갱신 → 연간 총액 · 60일 내 만기 경고 · 중복 점검 · 절감 후보 · CSV 백업 · A4 인쇄
   · 모든 데이터는 기존 state(localStorage)의 state.v2.leak 아래에만 저장 — v1.0·v2.0·v2.1 데이터 100% 보존
   · 외부 회계·관리비 시스템 API 연동 없음 — 입력값 기반 참고용 추정 */
(function () {
  'use strict';
  var H = window.__SMBHUB__;
  if (!H || !H.getState) return;

  function st() { return H.getState(); }
  function ic(n, c) { return H.ic(n, c); }
  function esc(s) { return H.esc(s); }
  function toast(m) { H.toast(m); }
  function save() { H.save(); }
  function todayYMD() { return H.todayYMD(); }
  function fmtW(n) { return H.fmtW(n); }
  function num(v) { return H.num(v); }
  function diffDays(a, b) { return H.diffDays(a, b); }

  var CATS = [
    { id: 'security', name: '경비·보안', rate: 0.15, tip: '야간·주말 시간대 축소, CCTV·무인경비 대체로 10~20% 절감 여지가 있어요.' },
    { id: 'cleaning', name: '청소·미화', rate: 0.12, tip: '주 5회 → 주 3회, 공용부만 계약으로 조정해 10~15% 절감 여지가 있어요.' },
    { id: 'elevator', name: '엘리베이터·승강기', rate: 0.10, tip: '유지관리 업체 2곳 이상 견적 비교·부품비 별도 청구 항목을 확인하세요.' },
    { id: 'pest', name: '방역·소독', rate: 0.20, tip: '분기 1회로 조정하거나 계약 외 추가 방역 별도 청구를 확인하세요.' },
    { id: 'insurance', name: '보험', rate: 0.15, tip: '갱신 견적을 2곳 이상 비교하면 10~20% 절감 여지가 있어요.' },
    { id: 'parking', name: '주차관리', rate: 0.10, tip: '무인 정산기·주차권 정산 방식을 점검하고 관리 인력 배치를 조정하세요.' },
    { id: 'telecom', name: '통신·CCTV', rate: 0.20, tip: '약정 만기 후 자동갱신 요금인지 확인하고 재약정·타사 비교를 하세요.' },
    { id: 'maintenance', name: '설비·소방 점검', rate: 0.10, tip: '법정 점검 외 추가 항목이 섞여 있는지 명세서를 확인하세요.' },
    { id: 'other', name: '기타 용역', rate: 0.10, tip: '계약 단가·갱신 조건을 다시 확인하고 2곳 이상 견적을 비교해 보세요.' }
  ];
  function catOf(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i]; return CATS[CATS.length - 1]; }

  function defState() { return { items: [], updatedAt: '' }; }
  function A() {
    var s = st();
    if (!s.v2 || typeof s.v2 !== 'object') s.v2 = {};
    if (!s.v2.leak || typeof s.v2.leak !== 'object') s.v2.leak = defState();
    var a = s.v2.leak;
    if (!Array.isArray(a.items)) a.items = [];
    return a;
  }
  function nid() { return 'ulk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s()\[\]\-_.·]/g, ''); }
  function addDaysYMD(ymd, n) { return H.addDays(ymd, n); }

  var SAMPLES = [
    { name: '본사·물류센터 경비 용역', vendor: '에이경비 주식회사', cat: 'security', monthly: 3200000, days: 25, auto: true },
    { name: '사무실 청소·미화 용역', vendor: '비클린 청소', cat: 'cleaning', monthly: 1200000, days: 45, auto: false },
    { name: '승강기 유지관리', vendor: '다승강기', cat: 'elevator', monthly: 380000, days: 200, auto: false },
    { name: '방역·소독', vendor: '라방역', cat: 'pest', monthly: 200000, days: 12, auto: true },
    { name: '화재·배상책임 보험', vendor: '마보험', cat: 'insurance', monthly: 280000, days: 330, auto: false },
    { name: '인터넷·CCTV 회선', vendor: '바통신', cat: 'telecom', monthly: 160000, days: 50, auto: true },
    { name: '소방시설 정기점검', vendor: '사소방', cat: 'maintenance', monthly: 150000, days: 120, auto: false },
    { name: '경비원 파견 보충 (주말)', vendor: '에이경비 주식회사', cat: 'security', monthly: 900000, days: 80, auto: false }
  ];

  /* ---------- 계산 ---------- */
  function analyze() {
    var a = A(); var items = a.items;
    var today = todayYMD();
    var rows = items.map(function (it) {
      var d = it.expiry ? diffDays(today, it.expiry) : null;
      return { it: it, d: d, annual: (Number(it.monthly) || 0) * 12, cat: catOf(it.cat) };
    });
    var monthlyTotal = rows.reduce(function (s, r) { return s + (Number(r.it.monthly) || 0); }, 0);
    var yearlyTotal = monthlyTotal * 12;
    var due60 = rows.filter(function (r) { return r.d !== null && r.d >= 0 && r.d <= 60; });
    var overdue = rows.filter(function (r) { return r.d !== null && r.d < 0; });
    var autoDue = due60.filter(function (r) { return r.it.auto; });
    /* 중복 점검 */
    var dup = {};
    for (var i = 0; i < rows.length; i++) {
      for (var j = i + 1; j < rows.length; j++) {
        var x = rows[i], y = rows[j];
        if (norm(x.it.name) && norm(x.it.name) === norm(y.it.name)) { dup[x.it.id] = dup[x.it.id] || '같은 계약명'; dup[y.it.id] = dup[y.it.id] || '같은 계약명'; }
        else if (norm(x.it.vendor) && norm(x.it.vendor) === norm(y.it.vendor) && x.it.cat === y.it.cat) { dup[x.it.id] = dup[x.it.id] || '같은 업체·같은 분류'; dup[y.it.id] = dup[y.it.id] || '같은 업체·같은 분류'; }
      }
    }
    var dupRows = rows.filter(function (r) { return !!dup[r.it.id]; });
    /* 절감 후보: 중복은 연 비용 전액, 그 외는 분류별 10~20% 가정 */
    var recs = rows.map(function (r) {
      var r2 = dup[r.it.id] ? r.annual : Math.round(r.annual * r.cat.rate);
      return { r: r, save: r2, isDup: !!dup[r.it.id], reason: dup[r.it.id] || '' };
    }).sort(function (p, q) { return q.save - p.save; });
    var potential = recs.reduce(function (s, x) { return s + x.save; }, 0);
    return { rows: rows, monthlyTotal: monthlyTotal, yearlyTotal: yearlyTotal, due60: due60, overdue: overdue, autoDue: autoDue, dup: dup, dupRows: dupRows, recs: recs, potential: potential, count: rows.length, today: today };
  }
  function ddayTxt(d) { if (d === null || d === undefined) return '—'; if (d < 0) return 'D+' + (-d); if (d === 0) return 'D-Day'; return 'D-' + d; }
  function ddayCls(d) { if (d === null || d === undefined) return 'slate'; if (d < 0) return 'coral'; if (d <= 30) return 'coral'; if (d <= 60) return 'gold'; return 'slate'; }

  /* ---------- 렌더 ---------- */
  function render() {
    var host = document.getElementById('ulk-root');
    if (!host) return;
    var an = analyze();
    var h = [];
    h.push('<div class="u-zone-intro">' + ic('contract', 'sm') + '<span><b>용역·공급업체 계약서 누수·만기 보드</b> — 계약명·업체·월 비용·만기일·자동갱신을 넣으면 연간 총액, 60일 내 만기 경고, 중복 계약 점검, 절감 후보를 한 화면에서 보여 줍니다. 외부 회계·관리비 시스템 API 미연동 · 입력값 기준 참고용 추정.</span></div>');

    /* KPI */
    h.push('<div class="kpi-grid small u-kpi4" style="margin-bottom:14px">' +
      '<div class="kpi blue"><div class="kpi-label">' + ic('coins', 'sm') + '연간 총액</div><div class="kpi-value">' + fmtW(an.yearlyTotal) + '</div><div class="kpi-sub">월 합계 ' + fmtW(an.monthlyTotal) + ' · 계약 ' + an.count + '건</div></div>' +
      '<div class="kpi coral"><div class="kpi-label">' + ic('alert', 'sm') + '60일 내 만기</div><div class="kpi-value">' + (an.due60.length + an.overdue.length) + '<small>건</small></div><div class="kpi-sub">지남 ' + an.overdue.length + '건 · 60일 내 ' + an.due60.length + '건 · 자동갱신 ' + an.autoDue.length + '건</div></div>' +
      '<div class="kpi gold"><div class="kpi-label">' + ic('search', 'sm') + '중복 의심 계약</div><div class="kpi-value">' + an.dupRows.length + '<small>건</small></div><div class="kpi-sub">' + (an.dupRows.length ? '같은 계약명·같은 업체/분류' : '중복 없음') + '</div></div>' +
      '<div class="kpi emerald"><div class="kpi-label">' + ic('chart', 'sm') + '절감 후보 (연)</div><div class="kpi-value">' + fmtW(an.potential) + '</div><div class="kpi-sub">중복 + 분류별 10~20% 가정</div></div>' +
      '</div>');

    /* 경고 */
    var al = [];
    if (an.overdue.length) al.push('<li><b>⛔ 만기 지난 계약 ' + an.overdue.length + '건</b> — ' + an.overdue.map(function (r) { return esc(r.it.name) + '(D+' + (-r.d) + ')'; }).join(', ') + '. 만기가 지나면 묵시적 갱신·자동갱신으로 불리한 조건에 묶일 수 있어요.</li>');
    if (an.due60.length) al.push('<li><b>⏰ 60일 안에 만기 ' + an.due60.length + '건</b> — ' + an.due60.map(function (r) { return esc(r.it.name) + '(D-' + r.d + (r.it.auto ? ' · 자동갱신' : '') + ')'; }).join(', ') + '. 갱신 전에 2곳 이상 견적을 받아 비교하세요.</li>');
    if (an.autoDue.length) al.push('<li><b>♻ 자동갱신 + 60일 내 만기 ' + an.autoDue.length + '건</b> — ' + an.autoDue.map(function (r) { return esc(r.it.name); }).join(', ') + '. 자동갱신은 해지·변경 통지 기한(보통 만기 1~3개월 전)을 넘기면 그대로 연장됩니다. 계약서의 통지 기한을 오늘 확인하세요.</li>');
    if (an.dupRows.length) al.push('<li><b>♻ 중복 의심 ' + an.dupRows.length + '건</b> — ' + an.dupRows.map(function (r) { return esc(r.it.name) + '(' + esc(an.dup[r.it.id]) + ')'; }).join(', ') + '. 같은 용역을 두 번 내고 있지 않은지 계약서·세금계산서를 대조하세요.</li>');
    if (!al.length) al.push('<li style="background:#f3fbf7;border-color:#bfe3d0;color:#1e6b48"><b>✓ 만기 임박·중복으로 표시된 계약이 없습니다.</b> 계약을 추가하면 여기에 경고가 나타납니다.</li>');
    h.push('<div class="card u-mod" style="margin-bottom:14px"><div class="card-head"><div><h3>' + ic('alert', 'sm') + '만기·중복 경고 <span class="u-tag">오늘 ' + an.today + '</span></h3><p class="card-sub">60일 내 만기, 만기 지남, 자동갱신 임박, 중복 의심을 모아 보여 줍니다.</p></div></div><ul class="u-risklist">' + al.join('') + '</ul></div>');

    /* 계약 추가 */
    h.push('<section class="card u-mod" data-uitem="v22-leak-add" style="margin-bottom:14px">');
    h.push('<div class="card-head"><div><h3>' + ic('plus', 'sm') + '계약 추가 <span class="u-tag">계약명·업체·월 비용·만기·자동갱신</span></h3><p class="card-sub">용역·공급업체 계약서를 보고 한 건씩 넣어 주세요. 입력값은 이 브라우저(localStorage)에만 저장됩니다.</p></div></div>');
    h.push('<div class="u-form-row">' +
      '<label class="u-mini" for="ulkName"><b>계약명</b><br><input type="text" id="ulkName" class="u-inline-in" style="max-width:230px" maxlength="50" placeholder="예: 본사 경비 용역"></label>' +
      '<label class="u-mini" for="ulkVendor"><b>업체</b><br><input type="text" id="ulkVendor" class="u-inline-in" style="max-width:180px" maxlength="40" placeholder="예: 에이경비 주식회사"></label>' +
      '<label class="u-mini" for="ulkCat"><b>분류</b><br><select id="ulkCat" class="u-inline-in" style="max-width:170px">' + CATS.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="u-mini" for="ulkMonthly"><b>월 비용 (원)</b><br><input type="number" id="ulkMonthly" class="u-inline-in" min="0" step="10000" inputmode="numeric" placeholder="예: 1800000"></label>' +
      '<label class="u-mini" for="ulkExpiry"><b>만기일</b><br><input type="date" id="ulkExpiry" class="u-inline-in"></label>' +
      '<label class="u-mini" for="ulkAuto" style="display:inline-flex;align-items:center;gap:6px;padding-bottom:6px"><input type="checkbox" id="ulkAuto" style="width:18px;height:18px;accent-color:#2456e6"> <b>자동갱신</b></label>' +
      '<button type="button" class="btn primary small" data-ulkact="add">' + ic('plus', 'sm') + ' 계약 추가</button>' +
      '</div>');
    h.push('<div class="u-pill-row" style="margin-top:4px"><button type="button" class="btn ghost small" data-ulkact="sample">' + ic('sparkle', 'sm') + ' 샘플 8건 불러오기</button><span class="u-mini">가상 샘플입니다 — 실제 계약서 값으로 바꿔 주세요.</span></div>');
    h.push('</section>');

    /* 보드 테이블 */
    h.push('<section class="card u-mod" data-uitem="v22-leak-board" style="margin-bottom:14px">');
    h.push('<div class="card-head"><div><h3>' + ic('contract', 'sm') + '용역·공급업체 계약 보드 <span class="u-tag">' + an.count + '건</span></h3><p class="card-sub">D-Day가 가까운 순서로 정렬됩니다. 월 비용·만기일·자동갱신은 표 안에서 바로 고칠 수 있어요.</p></div><div class="u-pill-row">' +
      '<button type="button" class="btn ghost small" data-ulkact="csv">' + ic('download', 'sm') + ' CSV 백업</button>' +
      '<button type="button" class="btn ghost small" data-ulkact="copy">' + ic('copy', 'sm') + ' 요약 복사</button>' +
      '<button type="button" class="btn gold small" data-ulkact="print">' + ic('print', 'sm') + ' A4 인쇄</button>' +
      '<button type="button" class="btn ghost small" data-ulkact="reset">' + ic('trash', 'sm') + ' 전체 비우기</button>' +
      '</div></div>');
    if (!an.count) {
      h.push('<div class="u-info">' + ic('info', 'sm') + ' 아직 등록한 용역 계약이 없습니다. 위 [계약 추가]로 한 건씩 넣거나 [샘플 8건 불러오기]로 먼저 화면을 확인해 보세요.</div>');
    } else {
      var sorted = an.rows.slice().sort(function (p, q) {
        var a1 = p.d === null ? 99999 : p.d, b1 = q.d === null ? 99999 : q.d;
        return a1 - b1;
      });
      h.push('<div class="u-table-wrap"><table class="u-tbl"><thead><tr><th>계약명</th><th>업체</th><th>분류</th><th class="num">월 비용</th><th class="num">연 비용</th><th>만기일</th><th>D-Day</th><th>자동갱신</th><th></th></tr></thead><tbody>');
      sorted.forEach(function (r) {
        var it = r.it; var rowCls = (r.d !== null && r.d < 0) ? 'row-urgent' : ((r.d !== null && r.d <= 60) ? 'row-warn' : '');
        h.push('<tr class="' + rowCls + '" data-ulkrow="' + esc(it.id) + '">' +
          '<td><b>' + esc(it.name) + '</b>' + (an.dup[it.id] ? ' <span class="badge gold">중복 의심 · ' + esc(an.dup[it.id]) + '</span>' : '') + '</td>' +
          '<td>' + esc(it.vendor || '—') + '</td>' +
          '<td>' + esc(r.cat.name) + '</td>' +
          '<td class="num"><input type="number" class="u-inline-in" data-ulkf="monthly" min="0" step="10000" value="' + (Number(it.monthly) || 0) + '" style="text-align:right;max-width:120px" aria-label="월 비용"></td>' +
          '<td class="num">' + fmtW(r.annual) + '</td>' +
          '<td><input type="date" class="u-inline-in" data-ulkf="expiry" value="' + esc(it.expiry || '') + '" style="max-width:140px" aria-label="만기일"></td>' +
          '<td><span class="badge ' + ddayCls(r.d) + '">' + ddayTxt(r.d) + '</span></td>' +
          '<td><label class="u-mini" style="display:inline-flex;align-items:center;gap:5px"><input type="checkbox" data-ulkf="auto"' + (it.auto ? ' checked' : '') + ' style="width:17px;height:17px;accent-color:#2456e6"> 자동</label></td>' +
          '<td><button type="button" class="btn ghost tiny" data-ulkdel="' + esc(it.id) + '">' + ic('trash', 'sm') + ' 삭제</button></td>' +
          '</tr>');
      });
      h.push('</tbody></table></div>');
      h.push('<p class="u-mini" style="margin-top:8px">※ 월 비용·만기일을 고치면 연간 총액·D-Day·경고가 바로 다시 계산됩니다. 자동갱신 체크는 “계약서에 자동갱신 조항이 있다”는 표시예요.</p>');
    }
    h.push('</section>');

    /* 절감 후보 추천 */
    h.push('<section class="card u-mod" data-uitem="v22-leak-rec" style="margin-bottom:14px">');
    h.push('<div class="card-head"><div><h3>' + ic('bulb', 'sm') + '절감·재협상 후보 <span class="u-tag">참고용 추정</span></h3><p class="card-sub">중복 의심은 연 비용 전액, 그 외는 분류별 통상 절감률(10~20%)을 가정한 확인 후보입니다.</p></div></div>');
    if (!an.count) h.push('<div class="u-info">' + ic('info', 'sm') + ' 계약을 추가하면 절감 후보가 여기에 나옵니다.</div>');
    else {
      h.push('<div class="u-block-list">');
      an.recs.slice(0, 8).forEach(function (x) {
        var r = x.r;
        var tag = x.isDup ? '중복 의심 · ' + x.reason : '견적 비교 ' + Math.round(r.cat.rate * 100) + '%';
        var lead = x.isDup
          ? '「' + esc(r.it.name) + '」 연 ' + fmtW(r.annual) + ' — 실제 이중 계약이면 연 ' + fmtW(r.annual) + ' 절감 후보. '
          : '「' + esc(r.it.name) + '」 연 ' + fmtW(r.annual) + ' · ' + Math.round(r.cat.rate * 100) + '% 가정 시 연 ' + fmtW(x.save) + ' 후보. ';
        h.push('<div class="u-block-row"><span><span class="badge ' + (x.isDup ? 'coral' : 'blue') + '" style="margin-right:6px">' + esc(tag) + '</span>' + lead + esc(r.cat.tip) + (r.d !== null && r.d >= 0 && r.d <= 60 ? ' <b>(D-' + r.d + ' 만기 임박)</b>' : '') + '</span></div>');
      });
      h.push('</div>');
    }
    h.push('</section>');

    h.push('<p class="u-mini" style="margin-top:6px">※ <b>정직 안내</b> — 이 보드는 입력한 계약서 정보만으로 계산하는 참고 도구입니다. 외부 회계·관리비·세무 시스템 API를 연동하지 않으며, 실제 이체·발주·신고를 대신하지 않습니다. 절감 금액은 업계 통상 절감률을 가정한 확인 후보일 뿐 확정액이 아닙니다.</p>');
    host.innerHTML = h.join('');
  }

  /* ---------- 내보내기 ---------- */
  function csvText() {
    var an = analyze();
    var rows = [['계약명', '업체', '분류', '월 비용(원)', '연 비용(원)', '만기일', 'D-Day', '자동갱신', '중복 의심', '절감 후보(연)']];
    an.rows.slice().sort(function (p, q) { return (p.d === null ? 99999 : p.d) - (q.d === null ? 99999 : q.d); }).forEach(function (r) {
      var rec = an.recs.filter(function (x) { return x.r === r; })[0];
      rows.push([r.it.name, r.it.vendor || '', r.cat.name, Number(r.it.monthly) || 0, r.annual, r.it.expiry || '', r.d === null ? '' : (r.d < 0 ? 'D+' + (-r.d) : 'D-' + r.d), r.it.auto ? 'Y' : 'N', an.dup[r.it.id] || '', rec ? rec.save : 0]);
    });
    rows.push([]);
    rows.push(['합계', '', '', an.monthlyTotal, an.yearlyTotal, '', '', '', '', an.potential]);
    return H.toCSVBOM(rows);
  }
  function plainText() {
    var an = analyze(); var L = [];
    L.push('[용역·공급업체 계약서 누수·만기 보드 — ' + an.today + ']');
    L.push('계약 ' + an.count + '건 · 월 합계 ' + fmtW(an.monthlyTotal) + ' · 연간 총액 ' + fmtW(an.yearlyTotal));
    L.push('60일 내 만기 ' + an.due60.length + '건 · 만기 지남 ' + an.overdue.length + '건 · 자동갱신 ' + an.rows.filter(function (r) { return r.it.auto; }).length + '건 · 중복 의심 ' + an.dupRows.length + '건');
    L.push('절감 후보(연): ' + fmtW(an.potential));
    L.push('');
    L.push('■ 계약 목록 (D-Day 순)');
    an.rows.slice().sort(function (p, q) { return (p.d === null ? 99999 : p.d) - (q.d === null ? 99999 : q.d); }).forEach(function (r, i) {
      L.push('  ' + (i + 1) + '. ' + (r.it.name || '(이름 없음)') + ' / ' + (r.it.vendor || '업체 미입력') + ' / ' + r.cat.name + ' / 월 ' + fmtW(r.it.monthly) + ' / 연 ' + fmtW(r.annual) + ' / 만기 ' + (r.it.expiry || '—') + ' (' + ddayTxt(r.d) + ')' + (r.it.auto ? ' / 자동갱신' : '') + (an.dup[r.it.id] ? ' / 중복 의심: ' + an.dup[r.it.id] : ''));
    });
    L.push('');
    L.push('■ 경고');
    if (an.overdue.length) L.push('  - 만기 지남: ' + an.overdue.map(function (r) { return r.it.name + '(D+' + (-r.d) + ')'; }).join(', '));
    if (an.due60.length) L.push('  - 60일 내 만기: ' + an.due60.map(function (r) { return r.it.name + '(D-' + r.d + (r.it.auto ? '·자동갱신' : '') + ')'; }).join(', '));
    if (an.dupRows.length) L.push('  - 중복 의심: ' + an.dupRows.map(function (r) { return r.it.name + '(' + an.dup[r.it.id] + ')'; }).join(', '));
    L.push('');
    L.push('■ 절감·재협상 후보 (연)');
    an.recs.slice(0, 8).forEach(function (x) { L.push('  - ' + x.r.it.name + ': ' + fmtW(x.save) + (x.isDup ? ' (중복 의심)' : ' (' + Math.round(x.r.cat.rate * 100) + '% 가정)')); });
    L.push('');
    L.push('※ 외부 회계·관리비 시스템 API 미연동 — 입력값 기반 참고용 추정입니다.');
    return L.join('\n');
  }
  function a4Doc() {
    var an = analyze();
    var rows = an.rows.slice().sort(function (p, q) { return (p.d === null ? 99999 : p.d) - (q.d === null ? 99999 : q.d); }).map(function (r) {
      return '<tr><td>' + esc(r.it.name) + '</td><td>' + esc(r.it.vendor || '—') + '</td><td>' + esc(r.cat.name) + '</td><td class="num">' + fmtW(r.it.monthly) + '</td><td class="num">' + fmtW(r.annual) + '</td><td>' + esc(r.it.expiry || '—') + '</td><td>' + ddayTxt(r.d) + (r.it.auto ? ' · 자동' : '') + '</td></tr>';
    }).join('');
    return '<h1>용역·공급업체 계약 누수·만기 보드</h1>' +
      '<p class="a4-sub">' + an.today + ' 기준 · 소기업총무실 v2.2</p>' +
      '<div class="a4-head"><div class="co">' + esc((st().profile && st().profile.company) || '우리 회사') + '</div><div class="meta">계약 ' + an.count + '건<br>월 합계 ' + fmtW(an.monthlyTotal) + ' · 연간 ' + fmtW(an.yearlyTotal) + '</div></div>' +
      '<h2>1. 계약 목록 (D-Day 순)</h2><table><thead><tr><th>계약명</th><th>업체</th><th>분류</th><th class="num">월 비용</th><th class="num">연 비용</th><th>만기일</th><th>D-Day</th></tr></thead><tbody>' + (rows || '<tr><td colspan="7">등록된 계약이 없습니다.</td></tr>') + '</tbody></table>' +
      '<h2>2. 만기·중복 경고</h2><ul>' +
      (an.overdue.length ? '<li>만기 지남 ' + an.overdue.length + '건: ' + an.overdue.map(function (r) { return esc(r.it.name) + '(D+' + (-r.d) + ')'; }).join(', ') + '</li>' : '') +
      (an.due60.length ? '<li>60일 내 만기 ' + an.due60.length + '건: ' + an.due60.map(function (r) { return esc(r.it.name) + '(D-' + r.d + (r.it.auto ? '·자동갱신' : '') + ')'; }).join(', ') + '</li>' : '') +
      (an.dupRows.length ? '<li>중복 의심 ' + an.dupRows.length + '건: ' + an.dupRows.map(function (r) { return esc(r.it.name) + '(' + esc(an.dup[r.it.id]) + ')'; }).join(', ') + '</li>' : '') +
      (!an.overdue.length && !an.due60.length && !an.dupRows.length ? '<li>해당 없음</li>' : '') +
      '</ul>' +
      '<h2>3. 절감·재협상 후보 (연간 추정)</h2><table><thead><tr><th>구분</th><th>계약명</th><th class="num">연 비용</th><th class="num">절감 후보</th></tr></thead><tbody>' +
      an.recs.slice(0, 10).map(function (x) { return '<tr><td>' + (x.isDup ? '중복 의심' : Math.round(x.r.cat.rate * 100) + '% 가정') + '</td><td>' + esc(x.r.it.name) + '</td><td class="num">' + fmtW(x.r.annual) + '</td><td class="num">' + fmtW(x.save) + '</td></tr>'; }).join('') +
      '</tbody></table>' +
      '<p class="a4-sub" style="text-align:left;margin-top:12px">※ 입력값 기반 참고용 추정 · 외부 회계·관리비 API 미연동 · 절감 금액은 통상 절감률을 가정한 확인 후보입니다.</p>';
  }

  /* ---------- 이벤트 ---------- */
  function onClick(ev) {
    var b = ev.target.closest ? ev.target.closest('[data-ulkact]') : null;
    if (b) {
      var act = b.getAttribute('data-ulkact');
      if (act === 'add') {
        var name = (document.getElementById('ulkName') || {}).value || '';
        var vendor = (document.getElementById('ulkVendor') || {}).value || '';
        var cat = (document.getElementById('ulkCat') || {}).value || 'other';
        var monthly = num((document.getElementById('ulkMonthly') || {}).value);
        var expiry = (document.getElementById('ulkExpiry') || {}).value || '';
        var auto = !!(document.getElementById('ulkAuto') || {}).checked;
        name = String(name).trim();
        if (!name) { toast('계약명을 입력해 주세요'); return; }
        if (!monthly) { toast('월 비용을 입력해 주세요'); return; }
        var a = A();
        a.items.push({ id: nid(), name: name.slice(0, 50), vendor: String(vendor).trim().slice(0, 40), cat: cat, monthly: monthly, expiry: /^\d{4}-\d{2}-\d{2}$/.test(expiry) ? expiry : '', auto: auto });
        a.updatedAt = todayYMD(); save(); render(); toast('계약을 추가했습니다');
        return;
      }
      if (act === 'sample') {
        var a2 = A();
        if (a2.items.length && !window.confirm('기존 계약에 샘플 8건을 더 추가할까요?')) return;
        SAMPLES.forEach(function (s) { a2.items.push({ id: nid(), name: s.name, vendor: s.vendor, cat: s.cat, monthly: s.monthly, expiry: addDaysYMD(todayYMD(), s.days), auto: s.auto }); });
        a2.updatedAt = todayYMD(); save(); render(); toast('샘플 8건을 불러왔습니다 — 가상 샘플입니다'); return;
      }
      if (act === 'csv') { H.downloadFile('smb-office-hub-service-contract-leak-' + todayYMD() + '.csv', csvText(), 'text/csv;charset=utf-8'); toast('용역 계약 보드 CSV를 내려받았습니다'); return; }
      if (act === 'copy') { H.copyText(plainText(), '용역 계약 요약을 복사했습니다'); return; }
      if (act === 'print') { H.printDoc('용역·공급업체 계약 누수·만기 보드', a4Doc()); return; }
      if (act === 'reset') {
        if (!window.confirm('등록한 용역 계약을 모두 비울까요?')) return;
        var a3 = A(); a3.items = []; a3.updatedAt = todayYMD(); save(); render(); toast('용역 계약 보드를 비웠습니다'); return;
      }
    }
    var del = ev.target.closest ? ev.target.closest('[data-ulkdel]') : null;
    if (del) {
      var id = del.getAttribute('data-ulkdel'); var a4 = A();
      a4.items = a4.items.filter(function (x) { return x.id !== id; }); a4.updatedAt = todayYMD(); save(); render(); toast('계약을 삭제했습니다'); return;
    }
  }
  function onChange(ev) {
    var t = ev.target; if (!t || !t.getAttribute) return;
    var f = t.getAttribute('data-ulkf'); if (!f) return;
    var tr = t.closest ? t.closest('[data-ulkrow]') : null; if (!tr) return;
    var id = tr.getAttribute('data-ulkrow'); var a = A();
    var it = a.items.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    if (f === 'monthly') it.monthly = Math.max(0, num(t.value));
    else if (f === 'expiry') it.expiry = /^\d{4}-\d{2}-\d{2}$/.test(t.value || '') ? t.value : '';
    else if (f === 'auto') it.auto = !!t.checked;
    a.updatedAt = todayYMD(); save(); render();
  }

  function boot() {
    var host = document.getElementById('ulk-root');
    if (!host) return;
    A(); render();
    host.addEventListener('click', onClick);
    host.addEventListener('change', onChange);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.SMBLEAK = { version: '2.2.0', render: render, csv: csvText, text: plainText, a4: a4Doc, analyze: analyze, state: A };
})();
