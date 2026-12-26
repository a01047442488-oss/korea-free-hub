/* 소기업총무실 (SMB Office Hub) v2.0 — 업그레이드 모듈 (신사업 아이디어 25건 반영)
   · 6개 신규 탭(taxaudit · cashflow · hrplus · corpadmin · receipts · outsource)에 25개 모듈
   · 모든 데이터는 기존 state(localStorage)의 state.v2 아래에만 저장 — v1.0 데이터 구조 100% 보존
   · 외부 전송·외부 API 0건. 실제 이체·신고·OTP·결제 연동 없음(대표 승인 체크 · 로컬 시뮬레이션만) */
(function () {
  'use strict';
  var H = window.__SMBHUB__;
  if (!H || !H.getState) return;

  var ZONES = ['taxaudit', 'cashflow', 'hrplus', 'corpadmin', 'receipts', 'outsource'];
  var UB = {};            /* 액션(버튼) 핸들러 맵 */
  var ZR = {};            /* 구역(탭) 렌더러 맵 */
  var PHOTO = { fl: '', rc: '' };   /* 사진 미리보기(세션 메모리 전용 — 새로고침 시 사라짐) */

  /* ---------- 공통 유틸 (app.js 브리지) ---------- */
  function st() { return H.getState(); }
  function ic(n, c) { return H.ic(n, c); }
  function esc(s) { return H.esc(s); }
  function toast(m) { H.toast(m); }
  function save() { H.save(); }
  function num(v) { return H.num(v); }
  function fmtN(n) { return H.fmtN(n); }
  function fmtW(n) { return H.fmtW(n); }
  function todayYMD() { return H.todayYMD(); }
  function addDays(a, n) { return H.addDays(a, n); }
  function diffDays(a, b) { return H.diffDays(a, b); }
  function weekdayKR(d) { return H.weekdayKR(d); }
  function uid(p) { return H.uid(p); }
  function clone(o) { return H.clone(o); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function profile() { return st().profile || {}; }
  function dd(dateStr) { return H.ddayInfo(dateStr, todayYMD()); }
  function ddBadge(dateStr) { var i = dd(dateStr); return '<span class="dday ' + i.cls + '">' + i.label + '</span>'; }

  /* ---------- state.v2 접근 ---------- */
  var SAMPLE = {
    vouchers: [
      { id: 'v1', date: '2026-12-03', vendor: '가상김밥천국', amount: 36000, ev: '신용카드', account: '복리후생비', kind: '매입', inc: '', memo: '직원 식대', taxDone: true },
      { id: 'v2', date: '2026-12-05', vendor: '가상포차', amount: 210000, ev: '신용카드', account: '접대비', kind: '매입', inc: '', memo: '거래처 접대', taxDone: true },
      { id: 'v3', date: '2026-12-07', vendor: '가상텔레콤', amount: 66000, ev: '세금계산서', account: '통신비', kind: '매입', inc: '', memo: '12월 통신료', taxDone: true },
      { id: 'v4', date: '2026-12-10', vendor: '가상상사', amount: 33000, ev: '간이영수증', account: '소모품비', kind: '매입', inc: '', memo: '현장 소모품 — 3만 원 초과 간이영수증', taxDone: true },
      { id: 'v5', date: '2026-12-12', vendor: '가상세무사무소', amount: 300000, ev: '세금계산서', account: '지급수수료', kind: '매입', inc: '사업소득(3.3%)', memo: '기장료 — 원천세 처리 확인 필요', taxDone: false }
    ],
    threeWay: [
      { id: 'tw1', po: 'PO-2612-01', vendor: '가상안전피복', ordered: 640000, received: 640000, billed: 640000, memo: '안전피복 12월분' },
      { id: 'tw2', po: 'PO-2612-02', vendor: '가상오피스 문구', ordered: 120000, received: 120000, billed: 132000, memo: '청구서에 문구 12,000원 더 청구됨' },
      { id: 'tw3', po: 'PO-2612-03', vendor: '가상청소용역', ordered: 800000, received: 800000, billed: 0, memo: '12월 세금계산서 미도착' },
      { id: 'tw4', po: 'PO-2612-04', vendor: '가상주유소', ordered: 300000, received: 280000, billed: 280000, memo: '부분 납품(검수 280,000원)' }
    ],
    partnerReq: [
      { id: 'rq1', title: '11월 카드 매출전표 사본', dir: '세무사 → 회사', due: '2026-12-24', status: '요청', owner: '총무', memo: '미제출 시 기장 지연' },
      { id: 'rq2', title: '12월 급여대장·원천세 명세', dir: '회사 → 세무사', due: '2026-12-31', status: '요청', owner: '대표', memo: '급여 확정 후 전달' },
      { id: 'rq3', title: '4대보험 납부 확인서', dir: '세무사 → 회사', due: '2026-12-20', status: '회신완료', owner: '총무', memo: '' },
      { id: 'rq4', title: '2025년 결산 재무제표 사본', dir: '회사 → 세무사', due: '2027-01-10', status: '요청', owner: '대표', memo: '' }
    ],
    settlement: [
      { id: 'st1', vendor: '가상안전피복', item: '안전화', contractUnit: 38000, qty: 20, billedUnit: 38000, billedTotal: 760000, paid: 760000, due: '2026-12-15' },
      { id: 'st2', vendor: '가상소모품', item: '무전기 배터리', contractUnit: 12000, qty: 30, billedUnit: 13500, billedTotal: 405000, paid: 300000, due: '2026-12-20' },
      { id: 'st3', vendor: '가상청소용역', item: '12월 용역', contractUnit: 800000, qty: 1, billedUnit: 800000, billedTotal: 800000, paid: 0, due: '2026-11-30' },
      { id: 'st4', vendor: '가상주유소', item: '법인 유류', contractUnit: 1600, qty: 200, billedUnit: 1640, billedTotal: 328000, paid: 328000, due: '2026-12-10' }
    ],
    reminders: [
      { id: 'rm1', title: '부가세 신고 자료 마감', date: '2027-01-15', memo: '세금계산서 합계표·카드 전표 취합', done: false },
      { id: 'rm2', title: '경비원 배치신고 재점검', date: '2027-01-08', memo: '특수경비원 배치 전 신고 확인', done: false }
    ],
    fixedCosts: [
      { id: 'fx1', name: '사무실 월세', amount: 850000, day: 5 },
      { id: 'fx2', name: '사무실 관리비', amount: 250000, day: 5 },
      { id: 'fx3', name: '청소·방역 외주비', amount: 800000, day: 15 },
      { id: 'fx4', name: '통신·인터넷', amount: 66000, day: 7 },
      { id: 'fx5', name: '법인카드 결제(예상)', amount: 1200000, day: 25 }
    ],
    receivables: [
      { id: 'ar1', client: '가상물류센터', amount: 2400000, due: '2026-12-31', status: '미수', memo: '12월 경비용역비' },
      { id: 'ar2', client: '가상빌딩 관리단', amount: 800000, due: '2026-11-30', status: '미수', memo: '11월 주차장 경비' },
      { id: 'ar3', client: '가상상사', amount: 450000, due: '2026-12-20', status: '회수완료', memo: '' }
    ],
    transfers: [
      { id: 'tr1', kind: '월세', to: '가상빌딩(사무실 임대인)', amount: 850000, day: '매월 5일', status: '예정', memo: '계좌이체 · 세금계산서 없음(임대차)', approvedAt: '' },
      { id: 'tr2', kind: '관리비', to: '가상빌딩 관리단', amount: 250000, day: '매월 5일', status: '승인대기', memo: '', approvedAt: '' },
      { id: 'tr3', kind: '외주비', to: '가상청소용역', amount: 800000, day: '매월 15일', status: '예정', memo: '세금계산서 수취 후 지급', approvedAt: '' },
      { id: 'tr4', kind: '보증금', to: '가상창고 임대인', amount: 5000000, day: '2027-01-10', status: '승인대기', memo: '창고 임차 보증금', approvedAt: '' }
    ],
    quotes: [
      { id: 'q1', name: 'CCTV 렌즈 교체', qty: 2, unit: 'EA', price: 85000 },
      { id: 'q2', name: '비상구 유도등 교체', qty: 3, unit: 'EA', price: 32000 }
    ],
    fieldLogs: [],
    safetyLog: [],
    corpCustom: [],
    candidates: [
      { id: 'c1', name: '김지원', role: '경비원(야간)', phone: '000-0000-0101', slot: '2026-12-29 14:00', status: '제안', memo: '경비 신임교육 이수(가상)' },
      { id: 'c2', name: '박하은', role: '카페 스태프', phone: '000-0000-0102', slot: '2026-12-30 11:00', status: '확정', memo: '주말 근무 가능' }
    ],
    attendance: [],
    invoices: [],
    approvals: [
      { id: 'ap1', title: '12월 청소용역 외주비 지급', amount: 800000, to: '가상청소용역', reason: '12월 용역 완료 · 검수 확인', status: '대기', ts: '2026-12-24 09:30', by: '' }
    ],
    instructions: [
      { id: 'in1', to: '이영호', text: '지하주차장 3번 출입문 시건 상태 사진으로 올려줘', status: '지시됨', ts: '2026-12-26 08:40' }
    ],
    receipts: [
      { id: 'rs1', date: '2026-12-01', merchant: '(주)가상오피스 문구', amount: 48000, cur: 'KRW', fx: 1, krw: 48000, cat: '소모품·비품', account: '소모품비', memo: '사무용품' },
      { id: 'rs2', date: '2026-12-04', merchant: '가상주유소', amount: 82000, cur: 'KRW', fx: 1, krw: 82000, cat: '차량·유류', account: '차량유지비', memo: '' },
      { id: 'rs3', date: '2026-12-11', merchant: '가상호텔 접대 (USD)', amount: 85, cur: 'USD', fx: 1380, krw: 117300, cat: '접대비', account: '접대비', memo: '해외 거래처 접대(가상)' },
      { id: 'rs4', date: '2026-12-18', merchant: '가상사무용품 (USD)', amount: 30, cur: 'USD', fx: 1380, krw: 41400, cat: '소모품·비품', account: '소모품비', memo: '' }
    ],
    taxinv: [
      { id: 'ti1', date: '2026-12-07', vendor: '가상텔레콤', supply: 60000, vat: 6000, total: 66000 },
      { id: 'ti2', date: '2026-12-08', vendor: '가상안전피복', supply: 581818, vat: 58182, total: 640000 },
      { id: 'ti3', date: '2026-12-15', vendor: '가상청소용역', supply: 800000, vat: 80000, total: 880000 }
    ]
  };

  function defV2() {
    var lists = {};
    Object.keys(SAMPLE).forEach(function (k) { lists[k] = clone(SAMPLE[k]); });
    return { v: 2, checks: {}, fields: {}, undo: [], log: [], lists: lists };
  }
  var _v2created = false;
  function V() {
    var s = st();
    if (!s.v2 || typeof s.v2 !== 'object') { s.v2 = defV2(); _v2created = true; }
    var v = s.v2;
    v.checks = v.checks || {}; v.fields = v.fields || {}; v.lists = v.lists || {};
    v.undo = v.undo || []; v.log = v.log || [];
    Object.keys(SAMPLE).forEach(function (k) { if (!Array.isArray(v.lists[k])) { v.lists[k] = clone(SAMPLE[k]); _v2created = true; } });
    if (_v2created) { _v2created = false; save(); }
    return v;
  }
  function L(n) { var v = V(); if (!Array.isArray(v.lists[n])) v.lists[n] = []; return v.lists[n]; }
  function F(k, d) { var f = V().fields; return (f[k] !== undefined && f[k] !== null) ? f[k] : (d !== undefined ? d : ''); }
  function FN(k, d) { return num(F(k, d)); }
  function CK(k) { return !!V().checks[k]; }

  /* ---------- 수정 이력 · 실행취소(Undo) ---------- */
  function snapBefore() { var v = V(); return JSON.stringify({ checks: v.checks, fields: v.fields, lists: v.lists }); }
  function mut(label, fn) {
    var v = V(); var before = snapBefore();
    fn();
    v.undo.push({ t: Date.now(), label: label, before: before });
    if (v.undo.length > 12) v.undo.shift();
    v.log.unshift({ t: Date.now(), label: label });
    if (v.log.length > 20) v.log.pop();
    save();
  }
  function undoLast() {
    var v = V();
    if (!v.undo.length) { toast('되돌릴 수정이 없습니다'); return; }
    var u = v.undo.pop(); var o = JSON.parse(u.before);
    v.checks = o.checks; v.fields = o.fields; v.lists = o.lists;
    v.log.unshift({ t: Date.now(), label: '↩ 실행취소 — ' + u.label });
    if (v.log.length > 20) v.log.pop();
    save(); toast('실행취소: ' + u.label); renderAllU();
  }
  function tsStr(t) { var d = new Date(t); return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }

  /* ---------- 공통 UI 조각 ---------- */
  function tag(txt, cls) { return '<span class="badge ' + (cls || 'slate') + '">' + esc(txt) + '</span>'; }
  function modCard(code, icon, title, desc, inner) {
    return '<section class="card u-mod" data-uitem="' + esc(code) + '">' +
      '<div class="card-head"><h3>' + ic(icon) + ' ' + esc(title) + ' <span class="u-tag">업그레이드 ' + esc(code) + '</span></h3>' +
      '<span class="card-sub">' + desc + '</span></div>' + inner + '</section>';
  }
  function chkGrid(prefix, items) {
    var html = '<div class="u-checkgrid">';
    items.forEach(function (it, i) {
      var k = prefix + ':' + i;
      var t = typeof it === 'string' ? it : it.t;
      var d = typeof it === 'string' ? '' : (it.d || '');
      html += '<label class="check u-chk"><input type="checkbox" data-uchk="' + esc(k) + '"' + (CK(k) ? ' checked' : '') + '>' +
        '<span><b>' + esc(t) + '</b>' + (d ? '<small>' + esc(d) + '</small>' : '') + '</span></label>';
    });
    return html + '</div>';
  }
  function chkCount(prefix, n) { var c = 0; for (var i = 0; i < n; i++) if (CK(prefix + ':' + i)) c++; return c; }
  function meter(done, total, label) {
    var pct = total ? Math.round(done / total * 100) : 0;
    return '<div class="u-meter"><div class="u-bar"><i style="width:' + pct + '%"></i></div><b class="u-mut">' + (label || (done + ' / ' + total + ' · ' + pct + '%')) + '</b></div>';
  }
  function tbl(headers, rowsHtml) {
    return '<div class="u-table-wrap"><table class="u-tbl"><thead><tr>' + headers.map(function (h) { return '<th>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
  }
  function inp(key, def, attrs) { return '<input type="text" data-uf="' + esc(key) + '" value="' + esc(F(key, def)) + '"' + (attrs ? ' ' + attrs : '') + '>'; }
  function numIn(key, def, attrs) { return '<input type="number" data-uf="' + esc(key) + '" value="' + esc(F(key, def)) + '"' + (attrs ? ' ' + attrs : '') + '>'; }
  function dateIn(key, def, attrs) { return '<input type="date" data-uf="' + esc(key) + '" value="' + esc(F(key, def)) + '"' + (attrs ? ' ' + attrs : '') + '>'; }
  function sel(key, def, options) {
    var cur = String(F(key, def));
    return '<select data-uf="' + esc(key) + '">' + options.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(v) + '"' + (String(v) === cur ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('') + '</select>';
  }
  function ta(key, def, attrs) { return '<textarea data-uf="' + esc(key) + '"' + (attrs ? ' ' + attrs : '') + '>' + esc(F(key, def)) + '</textarea>'; }
  function fld(label, inner, cls) { return '<label class="field ' + (cls || '') + '"><span>' + label + '</span>' + inner + '</label>'; }
  function btn(label, ub, id, cls, icon) {
    return '<button type="button" class="btn ' + (cls || 'ghost small') + '" data-ub="' + ub + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + '>' + (icon ? ic(icon, 'sm') : '') + label + '</button>';
  }
  function a4HeadHtml() {
    var p = profile();
    return '<div class="a4-head"><div class="co">' + esc(p.company || '회사명 미입력') +
      '<br><span style="font-weight:600;font-size:11px">대표자 ' + esc(p.owner || '—') + ' · 사업자등록번호 ' + esc(p.bizNo || '—') + '</span></div>' +
      '<div class="meta">발행일 ' + todayYMD() + '<br>' + esc(p.address || '') + '<br>' + esc(p.phone || '') + '</div></div>';
  }
  function a4Note(txt) { return '<div class="a4-note">' + txt + '</div>'; }

  /* ---------- 렌더링 ---------- */
  function activeZone() {
    var p = document.querySelector('.tab-panel.active');
    return p ? p.getAttribute('data-panel') : '';
  }
  function renderZone(z) {
    var el = document.getElementById('uz-' + z);
    if (!el || !ZR[z]) return;
    el.innerHTML = ZR[z]();
    /* 펼쳐 둔 추가 폼(details.add-box)의 열림 상태 유지 (입력 중 재렌더로 닫히지 않게) */
    var ds = el.querySelectorAll('details.add-box');
    for (var i = 0; i < ds.length; i++) {
      var ok = V().fields['ui.open.' + z + '.' + i];
      if (ok === true || ok === 'true') ds[i].open = true;
    }
  }
  function renderAllU() {
    ZONES.forEach(renderZone);
    renderDashStrip();
    if (H.injectIcons) H.injectIcons(document);
  }
  function rerenderKeepFocus(z) {
    var ae = document.activeElement;
    var fk = (ae && ae.getAttribute) ? ae.getAttribute('data-uf') : null;
    var cs = null, ce = null;
    if (fk && typeof ae.selectionStart === 'number') { try { cs = ae.selectionStart; ce = ae.selectionEnd; } catch (e) {} }
    renderZone(z);
    if (fk) {
      var el = document.querySelector('#uz-' + z + ' [data-uf="' + fk.replace(/"/g, '\\"') + '"]');
      if (el) {
        try { el.focus(); } catch (e) {}
        if (cs !== null && typeof el.setSelectionRange === 'function') { try { el.setSelectionRange(cs, ce); } catch (e) {} }
      }
    }
    if (H.injectIcons) H.injectIcons(document.getElementById('uz-' + z));
  }

  /* ---------- 대시보드 상단 v2 요약 스트립 ---------- */
  function renderDashStrip() {
    var box = document.getElementById('uzDashStrip');
    if (!box) return;
    var today = todayYMD();
    var out = [];
    /* 1) 현금 부족 경보 */
    try {
      var cashRes = cashTimeline();
      if (cashRes.neg) out.push({ ub: 'jump-cashflow', icon: 'coins', cls: 'coral', title: '현금 부족 예상 ' + cashRes.negDate, sub: '부족액 ' + fmtN(cashRes.negAmt) + '원 · ' + cashRes.negDay + ' 후' });
    } catch (e) {}
    /* 2) 미수금 */
    var ar = L('receivables').filter(function (r) { return r.status !== '회수완료'; });
    var arSum = ar.reduce(function (a, r) { return a + num(r.amount); }, 0);
    if (arSum > 0) out.push({ ub: 'jump-cashflow', icon: 'hourglass', cls: 'gold', title: '미수금 ' + fmtN(arSum) + '원', sub: ar.length + '건 · 연체 확인' });
    /* 3) 증빙 누락 */
    var miss = L('vouchers').filter(function (v) { var e = voucherEval(v); return e.vatDeduct === false; }).length;
    if (miss > 0) out.push({ ub: 'jump-taxaudit', icon: 'receipt', cls: 'coral', title: '증빙 누락·불공제 리스크 ' + miss + '건', sub: '전표 초안 점검 필요' });
    /* 4) 결재 대기 */
    var pend = L('approvals').filter(function (a) { return a.status === '대기'; }).length + L('transfers').filter(function (t) { return t.status === '승인대기'; }).length;
    if (pend > 0) out.push({ ub: 'jump-outsource', icon: 'checkCircle', cls: 'violet', title: '대표 승인 대기 ' + pend + '건', sub: '전자결재 · 정기 송금 승인 허브' });
    /* 5) 오늘 마감(기존 레이더) 요약 */
    try {
      var dl = H.getDeadlines(today)[0];
      if (dl) out.push({ ub: 'jump-dash', icon: 'bell', cls: 'blue', title: '다음 마감 ' + (dl.days === 0 ? 'D-DAY' : ('D-' + dl.days)), sub: dl.title });
    } catch (e) {}
    box.innerHTML = out.map(function (o) {
      return '<button type="button" class="u-s ' + o.cls + '" data-ub="' + o.ub + '">' + ic(o.icon) + '<span><b>' + esc(o.title) + '</b><small>' + esc(o.sub) + '</small></span></button>';
    }).join('');
    if (H.injectIcons) H.injectIcons(box);
  }
  UB['jump-cashflow'] = function () { H.switchTab('cashflow'); };
  UB['jump-taxaudit'] = function () { H.switchTab('taxaudit'); };
  UB['jump-outsource'] = function () { H.switchTab('outsource'); };
  UB['jump-dash'] = function () { H.switchTab('dashboard'); };
  /* ============================================================
     ZONE 1 — 세무점검 · 결산  (6-1 · 17-1 · 18-4 · 29-4)
     ============================================================ */
  var EV_TYPES = ['세금계산서', '신용카드', '현금영수증', '간이영수증', '증빙없음'];
  var V_ACCOUNTS = ['복리후생비', '접대비', '통신비', '소모품비', '지급수수료', '임차료·관리비', '차량유지비', '피복비·장비', '광고선전비', '세금과공과', '보험료', '기타'];
  var INC_TYPES = [['', '없음 (원천세 대상 아님)'], ['사업소득(3.3%)', '사업소득 — 3.3%'], ['기타소득(8.8%)', '기타소득 — 8.8%']];

  function voucherEval(v) {
    var amt = num(v.amount);
    var supply = Math.round(amt / 1.1), vat = amt - supply;
    var ev = v.ev || '증빙없음';
    var out = { supply: supply, vat: vat, vatDeduct: false, risks: [], wht: 0 };
    if (v.kind === '매출') {
      out.vatDeduct = null;
      if (ev === '증빙없음') out.risks.push('매출 증빙 없음 — 매출 누락·신고 불부합 리스크');
      return out;
    }
    if (ev === '세금계산서' || ev === '신용카드' || ev === '현금영수증') out.vatDeduct = true;
    else if (ev === '간이영수증') {
      if (amt > 30000) out.risks.push('3만 원 초과 간이영수증 — 부가세 매입세액 불공제·경비 불인정 리스크');
      else out.vatDeduct = true;
    } else out.risks.push('증빙 없음 — 부가세 불공제 + 법인세 경비 불인정 리스크');
    if (v.account === '접대비' && amt > 30000 && ev === '간이영수증') out.risks.push('접대비 3만 원 초과 적격증빙 미비 — 한도·불공제 리스크');
    if (v.account === '차량유지비' && amt > 30000 && ev !== '세금계산서' && ev !== '신용카드' && ev !== '현금영수증') out.risks.push('차량유지비 적격증빙 확인 필요 — 비영업용 승용차 비용은 특별한 사정 없는 한 불인정');
    if (v.inc) {
      var rate = String(v.inc).indexOf('3.3') >= 0 ? 0.033 : 0.088;
      out.wht = Math.round(amt * rate / 10) * 10;
      if (!v.taxDone) out.risks.push(String(v.inc) + ' 원천세 ' + fmtN(out.wht) + '원 — 지급 시 원천징수·다음 달 10일 신고 확인 필요');
    }
    return out;
  }

  function buildVoucherDoc() {
    var list = L('vouchers');
    var rows = '', totAmt = 0, totVatOk = 0, totVatNo = 0, totWht = 0;
    list.forEach(function (v) {
      var e = voucherEval(v);
      totAmt += num(v.amount);
      if (e.vatDeduct === true) totVatOk += e.vat;
      if (e.vatDeduct === false) totVatNo += e.vat;
      totWht += e.wht || 0;
      var debit = v.kind === '매출' ? '외상매출금(매출)' : (v.account || '기타');
      var credit = v.kind === '매출' ? '매출(부가세예수금)' : (v.ev === '신용카드' ? '법인카드(미지급금)' : '보통예금(미지급금)');
      rows += '<tr><td>' + esc(v.date || '') + '</td><td>' + esc(v.vendor || '') + '</td><td>' + esc(debit) + '</td><td>' + esc(credit) + '</td><td class="num">' + fmtN(v.amount) + '</td><td class="num">' + fmtN(e.supply) + '</td><td class="num">' + fmtN(e.vat) + '</td><td>' + esc(v.ev || '') + '</td><td>' + (e.vatDeduct === false ? '불공제 추정' : (e.vatDeduct === true ? '공제 가능' : '매출')) + '</td></tr>';
    });
    var riskHtml = '';
    list.forEach(function (v) {
      var e = voucherEval(v);
      if (e.risks.length) {
        riskHtml += '<li><b>' + esc(v.date || '') + ' ' + esc(v.vendor || '') + ' (' + fmtN(v.amount) + '원)</b> — ' + e.risks.map(esc).join(' / ') + '</li>';
      }
    });
    return '<h1>전표 초안 · 세무 리스크 점검</h1><div class="a4-sub">증빙 점검 기반 자동 초안 — 회계 전기 전 검토용 참고 자료</div>' + a4HeadHtml() +
      '<h2>1. 전표 초안 (' + list.length + '건)</h2>' +
      '<table><thead><tr><th>일자</th><th>거래처</th><th>차변</th><th>대변</th><th class="num">금액</th><th class="num">공급가액</th><th class="num">세액</th><th>증빙</th><th>판정</th></tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td colspan="4">합계</td><td class="num">' + fmtN(totAmt) + '</td><td colspan="4">공제 가능 매입세액 ' + fmtN(totVatOk) + '원 · 불공제 추정 ' + fmtN(totVatNo) + '원 · 원천세 예상 ' + fmtN(totWht) + '원</td></tr></tfoot></table>' +
      '<h2>2. 부가세 · 원천세 리스크 체크</h2>' + (riskHtml ? '<ul class="a4-check" style="list-style:none;padding:0">' + riskHtml + '</ul>' : '<div class="a4-box">발견된 리스크가 없습니다.</div>') +
      a4Note('※ 본 전표 초안은 이 브라우저 안의 규칙(증빙 유형·금액·원천세 구분)만으로 만든 참고 자료이며, 회계 프로그램에 자동 전기·자동 신고되지 않습니다. 최종 처리는 세무사·회계 담당자에게 확인하세요.');
  }

  function modTax61() {
    var list = L('vouchers');
    var tot = { amt: 0, vatOk: 0, vatNo: 0, wht: 0, risk: 0 };
    var rows = list.map(function (v) {
      var e = voucherEval(v);
      tot.amt += num(v.amount); tot.wht += e.wht || 0; tot.risk += e.risks.length;
      if (e.vatDeduct === true) tot.vatOk += e.vat;
      if (e.vatDeduct === false) tot.vatNo += e.vat;
      var verdict;
      if (e.vatDeduct === true) verdict = tag('매입세액 공제 가능 ' + fmtN(e.vat), 'emerald');
      else if (e.vatDeduct === false) verdict = tag('불공제 추정 ' + fmtN(e.vat), 'coral');
      else verdict = tag('매출', 'blue');
      if (e.wht) verdict += ' <label class="check u-mini"><input type="checkbox" data-uledit="vouchers|' + v.id + '|taxDone"' + (v.taxDone ? ' checked' : '') + '> 원천세 반영</label>';
      var riskHtml = e.risks.length ? '<ul class="u-risklist">' + e.risks.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' : '<span class="u-mut">이상 없음</span>';
      return '<tr class="' + (e.risks.length ? 'row-warn' : '') + '">' +
        '<td class="date-cell">' + esc(v.date || '') + '</td><td class="merchant">' + esc(v.vendor || '') + '</td>' +
        '<td class="num">' + fmtN(v.amount) + '</td><td class="u-nw">' + esc(v.ev || '') + '</td><td class="u-nw">' + esc(v.account || '') + '</td>' +
        '<td>' + verdict + '</td><td>' + riskHtml + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="del-voucher" data-id="' + v.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="8"><div class="empty">등록된 증빙·전표 항목이 없습니다.</div></td></tr>';

    var inner =
      '<div class="kpi-grid small u-kpi4">' +
      '<div class="kpi blue"><div class="kpi-label">' + ic('receipt', 'sm') + '증빙·전표</div><div class="kpi-value">' + list.length + '<small>건</small></div><div class="kpi-sub">합계 ' + fmtN(tot.amt) + '원</div></div>' +
      '<div class="kpi emerald"><div class="kpi-label">' + ic('checkCircle', 'sm') + '공제 가능 매입세액</div><div class="kpi-value">' + fmtN(tot.vatOk) + '<small>원</small></div><div class="kpi-sub">세금계산서·카드·현금영수증 기준</div></div>' +
      '<div class="kpi coral"><div class="kpi-label">' + ic('alert', 'sm') + '불공제 추정</div><div class="kpi-value">' + fmtN(tot.vatNo) + '<small>원</small></div><div class="kpi-sub">증빙 없음·3만 원 초과 간이영수증</div></div>' +
      '<div class="kpi gold"><div class="kpi-label">' + ic('bell', 'sm') + '리스크 · 원천세</div><div class="kpi-value">' + tot.risk + '<small>건</small></div><div class="kpi-sub">원천세 예상 ' + fmtN(tot.wht) + '원</div></div>' +
      '</div>' +
      tbl(['일자', '거래처', '금액', '증빙', '계정과목', '판정', '리스크 (부가세·원천세)', ''], rows) +
      '<details class="add-box"><summary><span class="plus-dot">+</span> 증빙·전표 항목 추가</summary>' +
      '<div class="form-grid u-form4">' +
      fld('일자', dateIn('vf.date', todayYMD())) + fld('거래처', inp('vf.vendor', '', 'placeholder="예: 가상문구"')) +
      fld('금액 (원)', numIn('vf.amount', '', 'min="0" step="1000" placeholder="0"')) + fld('증빙 유형', sel('vf.ev', '세금계산서', EV_TYPES)) +
      fld('계정과목', sel('vf.account', '소모품비', V_ACCOUNTS)) + fld('구분', sel('vf.kind', '매입', ['매입', '매출'])) +
      fld('지급 구분 (원천세)', sel('vf.inc', '', INC_TYPES)) + fld('메모', inp('vf.memo', '', 'placeholder="적요"')) +
      '</div><div class="form-row"><button type="button" class="btn primary" data-ub="add-voucher"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 항목 추가</button>' +
      '<button type="button" class="btn ghost" data-ub="voucher-print"><span class="btn-ic">' + ic('print', 'sm') + '</span> 전표 초안 A4 인쇄/PDF</button>' +
      '<button type="button" class="btn ghost" data-ub="voucher-csv"><span class="btn-ic">' + ic('download', 'sm') + '</span> 전표 초안 CSV</button>' +
      '<button type="button" class="btn ghost" data-ub="voucher-sample"><span class="btn-ic">' + ic('refresh', 'sm') + '</span> 가상 샘플 복원</button></div></details>' +
      '<p class="hint"><b>정직 고지:</b> 증빙 판정은 일반적인 참고 기준(세금계산서·신용카드·현금영수증 = 공제 가능, 3만 원 초과 간이영수증 = 불공제 등)에 따른 <b>로컬 규칙 기반 추정</b>입니다. 실제 매입세액 공제·경비 인정 여부는 세무사·홈택스 안내로 확인하세요. 이 앱은 전표를 회계 프로그램에 전기하거나 홈택스에 전송하지 않습니다.</p>';
    return modCard('6-1', 'receipt', '전표 초안 · 부가세/원천세 리스크 체크 · 증빙 누락 점검', '증빙 분석 → 전표 초안 + 부가세·원천세 리스크 근거', inner);
  }
  UB['add-voucher'] = function () {
    var amount = num(F('vf.amount', ''));
    if (!amount) { toast('금액을 입력하세요'); return; }
    mut('전표 항목 추가', function () {
      L('vouchers').push({
        id: uid('v'), date: F('vf.date', todayYMD()) || todayYMD(), vendor: F('vf.vendor', '') || '거래처', amount: amount,
        ev: F('vf.ev', '세금계산서'), account: F('vf.account', '소모품비'), kind: F('vf.kind', '매입'), inc: F('vf.inc', ''),
        memo: F('vf.memo', ''), taxDone: false
      });
      ['vf.vendor', 'vf.amount', 'vf.memo'].forEach(function (k) { V().fields[k] = ''; });
    });
    toast('증빙·전표 항목을 추가했습니다'); renderZone('taxaudit');
  };
  UB['del-voucher'] = function (el, id) {
    mut('전표 항목 삭제', function () { V().lists.vouchers = L('vouchers').filter(function (x) { return x.id !== id; }); });
    renderZone('taxaudit');
  };
  UB['voucher-sample'] = function () { mut('증빙 샘플 복원', function () { V().lists.vouchers = clone(SAMPLE.vouchers); }); renderZone('taxaudit'); toast('가상 샘플을 복원했습니다'); };
  UB['voucher-print'] = function () { H.printDoc('전표 초안 · 세무 리스크 점검', buildVoucherDoc()); };
  UB['voucher-csv'] = function () {
    var rows = [['일자', '거래처', '구분', '계정과목', '금액', '공급가액', '세액', '증빙', '매입세액공제', '원천세 구분', '원천세 예상', '리스크']];
    L('vouchers').forEach(function (v) {
      var e = voucherEval(v);
      rows.push([v.date, v.vendor, v.kind, v.account, v.amount, e.supply, e.vat, v.ev, e.vatDeduct === true ? '공제 가능' : (e.vatDeduct === false ? '불공제 추정' : '매출'), v.inc || '', e.wht || 0, e.risks.join(' / ')]);
    });
    H.downloadFile('smb-voucher-draft-' + todayYMD() + '.csv', H.toCSVBOM(rows), 'text/csv;charset=utf-8');
    toast('전표 초안 CSV를 내려받았습니다');
  };

  /* ---- 17-1 결산 22항목 + 발주/검수/청구 3자 대조 ---- */
  var CLOSE22 = [
    '시산표·시산잔액 일치 확인', '미지급금·미지급비용 계상 확인', '선급금·선급비용 잔액 확인', '매출 누락·귀속기간 확인(세금계산서 합계표 대조)',
    '매입·매출 세금계산서 합계표 일치', '재고자산 실사·재고차이 반영', '감가상각비 누락 확인', '가지급금·인정이자 검토',
    '대여금·예치금 잔액 확인', '미수금 연령·대손 여부 검토', '부가세 예수금·미환급세액 확인', '원천세·지방소득세 미납 확인',
    '4대보험 미납·정산 확인', '퇴직급여충당부채·퇴직연금 확인', '법인세·지방소득세 비용 계상', '세금과공과 잔액 확인',
    '이월결손금·세액공제 검토', '특수관계자 거래·접대비 한도 확인', '차입금·이자비용 확인', '보증·우발채무 확인',
    '계정과목 적정성·전기 비교', '재무제표 주석·부속명세서 확인'
  ];
  function twEval(r) {
    var o = num(r.ordered), rc = num(r.received), b = num(r.billed);
    if (!b) return { cls: 'gold', label: '청구 미도착', detail: '발주 ' + fmtN(o) + '원 — 세금계산서·청구서 확인 필요', diff: 0 };
    if (o === rc && rc === b) return { cls: 'emerald', label: '3자 일치', detail: '', diff: 0 };
    var parts = [];
    if (rc !== o) parts.push('검수 차이 ' + (rc - o > 0 ? '+' : '') + fmtN(rc - o) + '원');
    if (b !== rc) parts.push('청구 차이 ' + (b - rc > 0 ? '+' : '') + fmtN(b - rc) + '원');
    return { cls: 'coral', label: '불일치', detail: parts.join(' · '), diff: b - o };
  }
  function modTax171() {
    var done = chkCount('close22', CLOSE22.length);
    var tw = L('threeWay');
    var twDiffTot = 0, twBad = 0;
    var twRows = tw.map(function (r) {
      var e = twEval(r);
      if (e.label !== '3자 일치') twBad++;
      twDiffTot += e.diff;
      return '<tr class="' + (e.label === '3자 일치' ? '' : (e.cls === 'coral' ? 'row-urgent' : 'row-warn')) + '">' +
        '<td class="merchant">' + esc(r.po) + '</td><td>' + esc(r.vendor) + '</td>' +
        '<td class="num">' + fmtN(r.ordered) + '</td><td class="num">' + fmtN(r.received) + '</td><td class="num">' + fmtN(r.billed) + '</td>' +
        '<td class="num">' + (e.diff ? (e.diff > 0 ? '+' : '') + fmtN(e.diff) : '0') + '</td>' +
        '<td>' + tag(e.label, e.cls) + (e.detail ? '<div class="u-mut">' + esc(e.detail) + '</div>' : '') + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="del-tw" data-id="' + r.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="8"><div class="empty">등록된 3자 대조 항목이 없습니다.</div></td></tr>';

    var inner =
      '<div class="u-two-col"><div>' +
      '<div class="mini-head">' + ic('clipboard', 'sm') + ' 결산 22개 항목 점검 <span class="u-tag">' + done + ' / ' + CLOSE22.length + '</span></div>' +
      meter(done, CLOSE22.length) + chkGrid('close22', CLOSE22) +
      '</div><div>' +
      '<div class="mini-head">' + ic('scales', 'sm') + ' 발주 · 검수 · 청구 3자 대조 <span class="u-tag">불일치 ' + twBad + '건</span></div>' +
      tbl(['발주번호', '거래처', '발주금액', '검수금액', '청구금액', '차이(청구−발주)', '판정', ''], twRows) +
      '<div class="form-grid u-form4" style="margin-top:10px">' +
      fld('발주번호', inp('tw.po', '', 'placeholder="PO-..."')) + fld('거래처', inp('tw.vendor', '')) +
      fld('발주금액', numIn('tw.ordered', '', 'min="0" step="1000"')) + fld('검수금액', numIn('tw.received', '', 'min="0" step="1000"')) +
      fld('청구금액', numIn('tw.billed', '', 'min="0" step="1000"')) + fld('메모', inp('tw.memo', '')) +
      '</div><div class="form-row"><button type="button" class="btn primary" data-ub="add-tw"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 대조 항목 추가</button>' +
      '<span class="u-mut">청구−발주 차이 합계 ' + fmtN(twDiffTot) + '원</span></div>' +
      '<p class="hint">발주서·검수확인서·세금계산서(청구서) 금액이 셋 다 같아야 <b>3자 일치</b>입니다. 차이가 나면 지급 전에 공급사에 확인하세요. 대조 결과는 결산 자료로 [전표 초안]·세무사 전달 자료에 함께 보낼 수 있습니다.</p>' +
      '</div></div>';
    return modCard('17-1', 'clipboard', '결산 22개 항목 점검 · 발주/검수/청구 3자 대조', '결산 체크리스트 22항목 + 3자 대조표', inner);
  }
  UB['add-tw'] = function () {
    if (!num(F('tw.ordered', '')) && !num(F('tw.billed', ''))) { toast('발주금액 또는 청구금액을 입력하세요'); return; }
    mut('3자 대조 항목 추가', function () {
      L('threeWay').push({ id: uid('tw'), po: F('tw.po', '') || ('PO-' + todayYMD().replace(/-/g, '').slice(2)), vendor: F('tw.vendor', '') || '거래처', ordered: num(F('tw.ordered', '')), received: num(F('tw.received', '')), billed: num(F('tw.billed', '')), memo: F('tw.memo', '') });
      ['tw.po', 'tw.vendor', 'tw.ordered', 'tw.received', 'tw.billed', 'tw.memo'].forEach(function (k) { V().fields[k] = ''; });
    });
    toast('3자 대조 항목을 추가했습니다'); renderZone('taxaudit');
  };
  UB['del-tw'] = function (el, id) { mut('3자 대조 삭제', function () { V().lists.threeWay = L('threeWay').filter(function (x) { return x.id !== id; }); }); renderZone('taxaudit'); };

  /* ---- 18-4 세무사↔소기업 자료 요청/회신 추적 + 기한 알림 + 결산서 요약 + 규정 변경 이관 ---- */
  var RULE6 = ['연말정산·원천세 변경사항 반영 확인', '4대보험 요율 변경 반영 확인', '최저임금·주휴수당 기준 변경 확인', '법인세·부가세 신고기한 변경 확인', '세액공제·감면 변동 확인', '전자세금계산서·현금영수증 제도 변경 확인'];

  function parseBS(text) {
    var lines = String(text || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var out = [];
    lines.forEach(function (ln) {
      var m = ln.match(/(-?[\d,]+(?:\.\d+)?)/);
      if (m) out.push({ line: ln, val: m[1] });
    });
    return out.slice(0, 15);
  }
  function modTax184() {
    var reqs = L('partnerReq');
    var pending = reqs.filter(function (r) { return r.status === '요청'; });
    var over = pending.filter(function (r) { var d = diffDays(todayYMD(), r.due); return d !== null && d < 0; });
    var reqRows = reqs.map(function (r) {
      var i = dd(r.due);
      var done = r.status === '회신완료';
      return '<tr class="' + (done ? '' : (i.days !== null && i.days < 0 ? 'row-urgent' : (i.days !== null && i.days <= 3 ? 'row-warn' : ''))) + '">' +
        '<td class="merchant">' + esc(r.title) + (r.memo ? '<div class="u-mut">' + esc(r.memo) + '</div>' : '') + '</td>' +
        '<td>' + tag(r.dir, r.dir.indexOf('세무사 →') === 0 ? 'violet' : 'blue') + '</td>' +
        '<td class="date-cell">' + esc(r.due || '') + '</td>' +
        '<td>' + (done ? tag('회신완료', 'emerald') : '<span class="dday ' + i.cls + '">' + i.label + '</span>') + '</td>' +
        '<td>' + esc(r.owner || '') + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="req-toggle" data-id="' + r.id + '">' + (done ? '재요청' : '회신완료') + '</button> ' +
        '<button type="button" class="btn tiny ghost" data-ub="del-req" data-id="' + r.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="6"><div class="empty">등록된 자료 요청·회신 항목이 없습니다.</div></td></tr>';

    var parsed = parseBS(F('bs.text', ''));
    var bsTable = parsed.length ? tbl(['결산서 문장', '추출 숫자'], parsed.map(function (p) { return '<tr><td>' + esc(p.line) + '</td><td class="num"><b>' + esc(p.val) + '</b></td></tr>'; }).join('')) : '<div class="u-info">위 칸에 결산서(재무제표) 요약 문장을 붙여넣으면 숫자가 있는 줄을 표로 뽑아 드립니다. (PDF 파일을 직접 읽지 않습니다 — 텍스트 복사·붙여넣기 방식)</div>';

    var inner =
      '<div class="u-pill-row" style="margin-bottom:10px">' + tag('요청 대기 ' + pending.length + '건', pending.length ? 'gold' : 'emerald') + tag('기한 지남 ' + over.length + '건', over.length ? 'coral' : 'slate') + tag('전체 ' + reqs.length + '건', 'blue') + '</div>' +
      tbl(['자료명', '방향', '기한', 'D-Day', '담당', ''], reqRows) +
      '<details class="add-box"><summary><span class="plus-dot">+</span> 자료 요청·회신 추가</summary><div class="form-grid u-form4">' +
      fld('자료명', inp('rq.title', '', 'placeholder="예: 12월 카드 전표 사본"')) +
      fld('방향', sel('rq.dir', '세무사 → 회사', ['세무사 → 회사', '회사 → 세무사'])) +
      fld('기한', dateIn('rq.due', todayYMD())) + fld('담당', inp('rq.owner', '총무')) + fld('메모', inp('rq.memo', '')) +
      '</div><div class="form-row"><button type="button" class="btn primary" data-ub="add-req"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 추가</button></div></details>' +
      '<div class="u-two-col" style="margin-top:14px"><div>' +
      '<div class="mini-head">' + ic('doc', 'sm') + ' 결산서 요약 붙여넣기 → 숫자 추출</div>' +
      '<label class="field"><span>결산서(재무제표) 요약 문장 붙여넣기</span>' + ta('bs.text', '', 'rows="4" placeholder="예) 매출액 420,000,000\n영업이익 12,000,000\n당기순이익 9,500,000"') + '</label>' +
      '<div style="margin-top:8px">' + bsTable + '</div></div>' +
      '<div><div class="mini-head">' + ic('refresh', 'sm') + ' 규정 변경 이관 체크</div>' +
      chkGrid('rule6', RULE6) +
      '<label class="field" style="margin-top:8px"><span>이관 메모 (무엇이 바뀌었는지)</span>' + ta('rule.note', '', 'rows="2" placeholder="예: 2027년 4대보험 요율 고시 반영 — 세무사 안내 메일 기준"') + '</label>' +
      '<p class="hint">세무·노무 규정은 자주 바뀝니다. 변경 사항을 이곳에 적어 두고 항목별로 확인·이관했는지 체크하세요. 정확한 내용은 세무사·공식 공고를 확인해야 합니다.</p></div></div>';
    return modCard('18-4', 'mail', '세무사↔소기업 자료 요청/회신 추적 · 기한 알림 · 결산서 요약 · 규정 변경 이관', '누가 언제 뭘 줬는지 추적 + 기한 D-Day', inner);
  }
  UB['add-req'] = function () {
    if (!F('rq.title', '').trim()) { toast('자료명을 입력하세요'); return; }
    mut('자료 요청 추가', function () {
      L('partnerReq').push({ id: uid('rq'), title: F('rq.title', '').trim(), dir: F('rq.dir', '세무사 → 회사'), due: F('rq.due', todayYMD()), status: '요청', owner: F('rq.owner', ''), memo: F('rq.memo', '') });
      ['rq.title', 'rq.memo'].forEach(function (k) { V().fields[k] = ''; });
    });
    toast('자료 요청을 추가했습니다'); renderZone('taxaudit');
  };
  UB['req-toggle'] = function (el, id) {
    mut('자료 요청 상태 변경', function () {
      var r = L('partnerReq').filter(function (x) { return x.id === id; })[0]; if (!r) return;
      r.status = r.status === '회신완료' ? '요청' : '회신완료';
    });
    renderZone('taxaudit');
  };
  UB['del-req'] = function (el, id) { mut('자료 요청 삭제', function () { V().lists.partnerReq = L('partnerReq').filter(function (x) { return x.id !== id; }); }); renderZone('taxaudit'); };

  /* ---- 29-4 종소세·부가세 증빙 누락 점검 · 정액 준비 키트 ---- */
  var KIT_VAT = [
    '세금계산서 매출·매입 합계표 (홈택스 조회분)', '신용카드 매출전표·현금영수증 자료', '매입처 세금계산서 원본·전자세금계산서 수신 확인', '간이영수증·증빙 누락 거래 목록',
    '미환급·예정신고 납부세액 확인', '전자신고 세액공제·기한후신고 여부 확인', '신고서 초안(예정·확정 구분)', '납부 계좌·가상계좌 확인',
    '매출 누락·귀속 연월 점검', '면세·영세율 매출 구분 확인', '공제·감면 신청서(해당 시)', '신고 후 납부 확인(홈택스·위택스)'
  ];
  var KIT_INC = [
    '전년도 종합소득세 신고서·납부 확인', '사업장 현황·매출·비용 증빙(장부)', '세금계산서·카드·현금영수증 합계표', '4대보험·노란우산공제 납부 증빙',
    '인적공제 증빙(가족관계 등)', '의료비·교육비·기부금 영수증', '연금저축·퇴직연금 세액공제 증빙', '중간예납·기납부 세액 확인',
    '소득금액증명원(필요 시)', '감가상각·재고 자료', '성실신고 해당 여부 확인', '신고·납부 후 확인증 보관'
  ];
  var KIT_TYPES = ['부가세 확정신고', '부가세 예정신고', '간이과세 부가세 신고', '종합소득세 신고'];
  function modTax294() {
    var type = String(F('kit.type', KIT_TYPES[0]));
    var ti = Math.max(0, KIT_TYPES.indexOf(type));
    var items = ti <= 2 ? KIT_VAT : KIT_INC;
    var prefix = 'kit' + ti;
    var done = chkCount(prefix, items.length);
    var missV = L('vouchers').filter(function (v) { var e = voucherEval(v); return e.vatDeduct === false; });
    var missAmt = missV.reduce(function (a, v) { return a + num(v.amount); }, 0);
    var missHtml = missV.length ? '<ul class="u-risklist">' + missV.slice(0, 8).map(function (v) { return '<li>' + esc(v.date || '') + ' · ' + esc(v.vendor || '') + ' · ' + fmtN(v.amount) + '원 · ' + esc(v.ev || '') + '</li>'; }).join('') + '</ul>' : '<div class="u-ok">증빙 누락 의심 거래가 없습니다.</div>';

    var inner =
      '<div class="form-row">' + fld('신고 유형', sel('kit.type', KIT_TYPES[0], KIT_TYPES)) +
      '<div class="u-pill-row">' + tag('준비율 ' + done + '/' + items.length, done === items.length ? 'emerald' : 'gold') + tag('증빙 누락 의심 ' + missV.length + '건 · ' + fmtN(missAmt) + '원', missV.length ? 'coral' : 'emerald') + '</div></div>' +
      meter(done, items.length) +
      '<div class="u-two-col" style="margin-top:12px"><div><div class="mini-head">' + ic('clipboard', 'sm') + ' ' + esc(type) + ' 정액 준비 키트 (' + items.length + '항목)</div>' + chkGrid(prefix, items) + '</div>' +
      '<div><div class="mini-head">' + ic('alert', 'sm') + ' 증빙 누락 점검 (증빙·전표 항목 기준)</div>' + missHtml +
      '<div class="u-info" style="margin-top:10px"><b>진행 순서</b> ① 증빙 모으기 → ② 분류·정리 → ③ 매출·매입 대조 → ④ 신고서 작성·제출. 위 체크리스트를 모두 채우면 제출 준비가 끝난 것입니다.</div>' +
      '<p class="hint">키트 항목은 일반적인 준비 서류 참고 목록입니다. 신고 대상·기한·서류는 사업 형태에 따라 다르므로 홈택스 안내와 세무사 확인이 필요합니다.</p></div></div>';
    return modCard('29-4', 'folder', '종소세·부가세 증빙 누락 점검 · 정액 준비 키트', '신고 유형별 준비 키트 체크리스트', inner);
  }

  ZR['taxaudit'] = function () {
    return '<div class="u-zone-intro">' + tag('v2.0 업그레이드', 'violet') + ' 세무·결산 점검 모듈 4개 · 6-1 전표 초안 · 17-1 결산 22항목 + 3자 대조 · 18-4 세무사 자료 추적 · 29-4 신고 준비 키트</div>' +
      modTax61() + modTax171() + modTax184() + modTax294();
  };
  /* ============================================================
     ZONE 2 — 자금·미수·송금  (9-1 · 21-4 · 22-2 · 37-1 · 37-2 · 40-3)
     ============================================================ */

  /* ---- 현금 타임라인 계산 (22-2 · 40-3 · 대시보드 스트립 공용) ---- */
  function cashEvents() {
    var today = todayYMD();
    var ym = today.slice(0, 7);
    var tot = H.payrollMonthTotals(ym);
    var ev = [];
    var d10 = H.nextMonthlyDay(10, today);
    ev.push({ date: d10, name: '4대보험 · 원천세 납부 (매월 10일)', out: tot.workerIns + tot.employer + tot.tax + tot.local });
    var pd = Math.min(31, Math.max(1, num(profile().payrollDay) || 10));
    var dp = H.nextMonthlyDay(pd, today);
    ev.push({ date: dp, name: '급여 지급 (실지급 · ' + tot.count + '명)', out: tot.net });
    var ty = Number(today.slice(0, 4));
    var vat = H.generateTaxItems(ty).concat(H.generateTaxItems(ty + 1)).filter(function (it) { return it.cat === '부가세' && it.date >= today; })[0];
    if (vat) ev.push({ date: vat.date, name: vat.title + ' (예상 납부액)', out: FN('cash.vatDue', 1240000) });
    L('fixedCosts').forEach(function (fc) {
      ev.push({ date: H.nextMonthlyDay(Number(fc.day) || 1, today), name: '고정비 · ' + fc.name, out: num(fc.amount) });
    });
    L('receivables').filter(function (r) { return r.status !== '회수완료'; }).forEach(function (r) {
      if (r.due) ev.push({ date: r.due < today ? today : r.due, name: '미수금 입금 예정 · ' + r.client, in: num(r.amount) });
    });
    ev.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    return ev;
  }
  function cashTimeline() {
    var today = todayYMD();
    var opening = FN('cash.balance', 3200000);
    var bal = opening;
    var rows = [], neg = null;
    cashEvents().forEach(function (e) {
      bal += (e.in || 0) - (e.out || 0);
      rows.push({ date: e.date, name: e.name, in: e.in || 0, out: e.out || 0, bal: bal });
      if (!neg && bal < 0) neg = { date: e.date, amt: -bal };
    });
    if (neg) { neg.negDate = neg.date; neg.negAmt = neg.amt; neg.negDay = diffDays(today, neg.date); }
    return { rows: rows, neg: neg, end: bal, opening: opening };
  }

  /* ---- 9-1 납품 단가 변동 · 정산 오차 · 미수금 탐지 + 거래처 재협상 초안 ---- */
  function settleEval(r) {
    var qty = num(r.qty), cu = num(r.contractUnit), bu = num(r.billedUnit);
    var expected = Math.round(cu * qty);
    var billed = num(r.billedTotal) || Math.round(bu * qty);
    var diff = billed - expected;
    var rate = cu ? ((bu - cu) / cu * 100) : 0;
    var ar = Math.max(0, billed - num(r.paid));
    return { expected: expected, billed: billed, diff: diff, rate: rate, ar: ar };
  }
  function negoDraft() {
    var rows = L('settlement');
    var overRows = rows.filter(function (r) { return settleEval(r).diff > 0; });
    var underRows = rows.filter(function (r) { return settleEval(r).diff < 0; });
    var arRows = rows.filter(function (r) { return settleEval(r).ar > 0; });
    var lines = [];
    lines.push('[정산 오차 · 미수금 재협상 요청 초안 — 참고용]');
    lines.push('발신: ' + (profile().company || '회사명') + ' 대표 ' + (profile().owner || '') + '   작성일: ' + todayYMD());
    lines.push('수신: (거래처 담당자 성명·직책)');
    lines.push('');
    lines.push('안녕하세요. 아래 정산 내역을 확인해 주시기 바랍니다.');
    lines.push('');
    if (overRows.length) {
      lines.push('1. 계약 단가보다 높게 청구된 항목');
      overRows.forEach(function (r) {
        var e = settleEval(r);
        lines.push(' - ' + r.vendor + ' · ' + r.item + ': 계약단가 ' + fmtN(r.contractUnit) + '원 → 청구단가 ' + fmtN(r.billedUnit) + '원 (변동률 ' + e.rate.toFixed(1) + '%) · 수량 ' + r.qty + ' · 정산 오차 +' + fmtN(e.diff) + '원');
      });
      lines.push('');
    }
    if (underRows.length) {
      lines.push('2. 계약 단가보다 낮게 청구된 항목 (상계·확인 요청)');
      underRows.forEach(function (r) { var e = settleEval(r); lines.push(' - ' + r.vendor + ' · ' + r.item + ': 정산 오차 ' + fmtN(e.diff) + '원'); });
      lines.push('');
    }
    if (arRows.length) {
      lines.push('3. 미수금 지급 요청');
      arRows.forEach(function (r) {
        var e = settleEval(r);
        var late = r.due ? diffDays(r.due, todayYMD()) : null;
        lines.push(' - ' + r.vendor + ' · ' + r.item + ': 미수금 ' + fmtN(e.ar) + '원 (지급기한 ' + (r.due || '미정') + (late !== null && late > 0 ? ', 기한 ' + late + '일 경과' : '') + ')');
      });
      lines.push('');
    }
    if (!overRows.length && !underRows.length && !arRows.length) lines.push(' 현재 정산 오차·미수금으로 탐지된 항목이 없습니다.');
    lines.push('4. 요청 사항');
    lines.push(' - 계약 단가 기준으로 재정산하고, 차액은 다음 정산에서 상계(또는 환입)해 주세요.');
    lines.push(' - 미수금은 회신해 주시는 일정까지 지급해 주세요.');
    lines.push(' - 발주서·납품 확인서·세금계산서 사본을 근거로 함께 보내 주세요.');
    lines.push('');
    lines.push('※ 이 초안은 로컬 입력값으로 자동 생성된 참고 문안입니다. 발송은 메일·문자 등으로 직접 하세요.');
    return lines.join('\n');
  }
  function modCash91() {
    var rows = L('settlement');
    var totDiff = 0, totAr = 0, overCnt = 0;
    var html = rows.map(function (r) {
      var e = settleEval(r);
      totDiff += e.diff; totAr += e.ar; if (e.diff > 0) overCnt++;
      var late = r.due ? diffDays(r.due, todayYMD()) : null;
      var arCell = e.ar > 0 ? '<b class="u-coral">' + fmtN(e.ar) + '</b>' + (late !== null && late > 0 ? ' <span class="u-mut">(' + late + '일 경과)</span>' : '') : '<span class="u-mut">0</span>';
      return '<tr class="' + (e.diff > 0 || e.ar > 0 ? 'row-warn' : '') + '">' +
        '<td class="merchant">' + esc(r.vendor) + '<div class="u-mut">' + esc(r.item) + '</div></td>' +
        '<td class="num">' + fmtN(r.contractUnit) + '</td><td class="num">' + fmtN(r.billedUnit) + '</td>' +
        '<td>' + (e.rate > 0 ? tag('+' + e.rate.toFixed(1) + '%', 'coral') : (e.rate < 0 ? tag(e.rate.toFixed(1) + '%', 'blue') : tag('변동 없음', 'slate'))) + '</td>' +
        '<td class="num">' + fmtN(e.billed) + '</td><td class="num">' + fmtN(e.expected) + '</td>' +
        '<td class="num">' + (e.diff ? (e.diff > 0 ? '+' : '') + fmtN(e.diff) : '0') + '</td>' +
        '<td class="num">' + arCell + '</td><td class="date-cell">' + esc(r.due || '—') + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="del-st" data-id="' + r.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="10"><div class="empty">등록된 정산 항목이 없습니다.</div></td></tr>';

    var inner =
      '<div class="kpi-grid small u-kpi3">' +
      '<div class="kpi coral"><div class="kpi-label">' + ic('alert', 'sm') + '정산 오차 합계</div><div class="kpi-value">' + fmtN(totDiff) + '<small>원</small></div><div class="kpi-sub">단가 인상 탐지 ' + overCnt + '건</div></div>' +
      '<div class="kpi gold"><div class="kpi-label">' + ic('hourglass', 'sm') + '미수금 합계</div><div class="kpi-value">' + fmtN(totAr) + '<small>원</small></div><div class="kpi-sub">청구액 − 기지급액</div></div>' +
      '<div class="kpi blue"><div class="kpi-label">' + ic('list', 'sm') + '정산 항목</div><div class="kpi-value">' + rows.length + '<small>건</small></div><div class="kpi-sub">계약단가 × 수량 기준 대조</div></div>' +
      '</div>' +
      tbl(['거래처 · 품목', '계약단가', '청구단가', '단가변동', '청구액', '계약기준액', '정산오차', '미수금', '지급기한', ''], html) +
      '<details class="add-box"><summary><span class="plus-dot">+</span> 정산 항목 추가</summary><div class="form-grid u-form4">' +
      fld('거래처', inp('st.vendor', '')) + fld('품목', inp('st.item', '')) +
      fld('계약단가 (원)', numIn('st.contractUnit', '', 'min="0" step="100"')) + fld('수량', numIn('st.qty', '1', 'min="0" step="1"')) +
      fld('청구단가 (원)', numIn('st.billedUnit', '', 'min="0" step="100"')) + fld('청구금액 (비우면 단가×수량)', numIn('st.billedTotal', '', 'min="0" step="1000"')) +
      fld('기지급액 (원)', numIn('st.paid', '0', 'min="0" step="1000"')) + fld('지급기한', dateIn('st.due', '')) +
      '</div><div class="form-row"><button type="button" class="btn primary" data-ub="add-st"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 정산 항목 추가</button>' +
      '<button type="button" class="btn ghost" data-ub="st-sample"><span class="btn-ic">' + ic('refresh', 'sm') + '</span> 가상 샘플 복원</button></div></details>' +
      '<div class="mini-head" style="margin-top:14px">' + ic('pen', 'sm') + ' 거래처 재협상 초안 (자동 생성)</div>' +
      '<pre class="u-pre" id="uzNegoOut">' + esc(negoDraft()) + '</pre>' +
      '<div class="form-row" style="margin-top:8px"><button type="button" class="btn ghost small" data-ub="nego-copy"><span class="btn-ic">' + ic('copy', 'sm') + '</span> 초안 복사</button>' +
      '<button type="button" class="btn ghost small" data-ub="nego-print"><span class="btn-ic">' + ic('print', 'sm') + '</span> 초안 A4 인쇄</button></div>';
    return modCard('9-1', 'scales', '납품 단가 변동 · 정산 오차 · 미수금 탐지 + 거래처 재협상 초안', '계약단가 대비 청구단가·정산 오차·미수금 자동 탐지', inner);
  }
  UB['add-st'] = function () {
    if (!F('st.vendor', '').trim()) { toast('거래처를 입력하세요'); return; }
    mut('정산 항목 추가', function () {
      L('settlement').push({
        id: uid('st'), vendor: F('st.vendor', '').trim(), item: F('st.item', '') || '품목', contractUnit: num(F('st.contractUnit', '')), qty: num(F('st.qty', '1')) || 1,
        billedUnit: num(F('st.billedUnit', '')) || num(F('st.contractUnit', '')), billedTotal: num(F('st.billedTotal', '')), paid: num(F('st.paid', '0')), due: F('st.due', '')
      });
      ['st.vendor', 'st.item', 'st.contractUnit', 'st.billedUnit', 'st.billedTotal', 'st.paid'].forEach(function (k) { V().fields[k] = ''; });
    });
    toast('정산 항목을 추가했습니다'); renderZone('cashflow');
  };
  UB['del-st'] = function (el, id) { mut('정산 항목 삭제', function () { V().lists.settlement = L('settlement').filter(function (x) { return x.id !== id; }); }); renderZone('cashflow'); };
  UB['st-sample'] = function () { mut('정산 샘플 복원', function () { V().lists.settlement = clone(SAMPLE.settlement); }); renderZone('cashflow'); toast('가상 샘플을 복원했습니다'); };
  UB['nego-copy'] = function () { H.copyText(negoDraft(), '재협상 초안을 복사했습니다'); };
  UB['nego-print'] = function () {
    var d = esc(negoDraft()).replace(/\n/g, '<br>');
    H.printDoc('거래처 재협상 요청 초안', '<h1>정산 오차 · 미수금 재협상 요청</h1><div class="a4-sub">참고용 초안</div>' + a4HeadHtml() + '<div class="a4-box" style="line-height:1.9">' + d + '</div>' + a4Note('※ 본 초안은 로컬 입력값으로 자동 생성된 참고 문안입니다.'));
  };

  /* ---- 21-4 자금흐름 · 미수금 · 부가세 마감 미리 알림 보드 ---- */
  function vatNext() {
    var today = todayYMD(), ty = Number(today.slice(0, 4));
    return H.generateTaxItems(ty).concat(H.generateTaxItems(ty + 1)).filter(function (it) { return it.cat === '부가세' && it.date >= today; })[0] || null;
  }
  function modCash214() {
    var today = todayYMD();
    var items = [];
    var vat = vatNext();
    if (vat) items.push({ date: vat.date, title: vat.title, src: '부가세', icon: 'building2' });
    items.push({ date: H.nextMonthlyDay(10, today), title: '원천세 · 4대보험 납부 (매월 10일)', src: '세금·보험', icon: 'receipt' });
    items.push({ date: H.nextMonthlyDay(Math.min(31, Math.max(1, num(profile().payrollDay) || 10)), today), title: '급여 지급일', src: '급여', icon: 'wallet' });
    L('receivables').filter(function (r) { return r.status !== '회수완료'; }).forEach(function (r) { if (r.due) items.push({ date: r.due, title: '미수금 회수 · ' + r.client + ' ' + fmtN(r.amount) + '원', src: '미수금', icon: 'coins' }); });
    L('reminders').forEach(function (r) { if (!r.done && r.date) items.push({ date: r.date, title: r.title, src: '내 알림', icon: 'bell', id: r.id }); });
    items.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    var overdueCnt = 0;
    var listHtml = items.map(function (it) {
      var i = dd(it.date);
      if (i.days !== null && i.days < 0) overdueCnt++;
      return '<div class="radar-item"><span class="radar-ic">' + ic(it.icon) + '</span><div class="radar-main"><div class="radar-title">' + esc(it.title) + ' ' + tag(it.src, 'blue') + '</div>' +
        '<div class="radar-sub">' + esc(it.date) + ' (' + weekdayKR(it.date) + ') · ' + (i.days < 0 ? Math.abs(i.days) + '일 지남' : (i.days === 0 ? '오늘' : i.days + '일 남음')) + '</div></div>' +
        '<span class="dday ' + i.cls + '">' + i.label + '</span></div>';
    }).join('') || '<div class="empty">알림이 없습니다.</div>';

    var vatDue = FN('vat.reserve', 1240000);
    var vatInfo = '';
    if (vat) {
      var dv = diffDays(today, vat.date);
      var monthsLeft = Math.max(1, Math.ceil(dv / 30));
      vatInfo = '<div class="u-info"><b>' + esc(vat.title) + '</b> — ' + esc(vat.date) + ' (' + weekdayKR(vat.date) + ') · <b>D-' + dv + '</b> · 예상 납부액 ' + fmtN(vatDue) + '원 · 지금부터 매월 ' + fmtN(Math.ceil(vatDue / monthsLeft)) + '원씩 적립하면 준비 완료</div>';
    }
    var arSum = L('receivables').filter(function (r) { return r.status !== '회수완료'; }).reduce(function (a, r) { return a + num(r.amount); }, 0);

    var remRows = L('reminders').map(function (r) {
      return '<tr class="' + (r.done ? '' : (diffDays(today, r.date) < 0 ? 'row-urgent' : '')) + '"><td>' + ddBadge(r.date) + '</td><td class="merchant">' + esc(r.title) + (r.memo ? '<div class="u-mut">' + esc(r.memo) + '</div>' : '') + '</td><td class="date-cell">' + esc(r.date) + '</td>' +
        '<td><label class="check"><input type="checkbox" data-uledit="reminders|' + r.id + '|done"' + (r.done ? ' checked' : '') + '> 완료</label></td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="del-rem" data-id="' + r.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="5"><div class="empty">직접 추가한 알림이 없습니다.</div></td></tr>';

    var inner =
      '<div class="u-form-row"><label class="field"><span>부가세 예상 납부액 (원)</span>' + numIn('vat.reserve', 1240000, 'min="0" step="10000"') + '</label>' +
      '<div class="u-pill-row">' + tag('미수금 합계 ' + fmtN(arSum) + '원', 'gold') + tag('지남·임박 알림 ' + overdueCnt + '건', overdueCnt ? 'coral' : 'slate') + '</div></div>' +
      vatInfo +
      '<div style="margin-top:12px">' + listHtml + '</div>' +
      '<div class="mini-head" style="margin-top:14px">' + ic('bell', 'sm') + ' 내 미리 알림 (직접 추가)</div>' +
      tbl(['D-Day', '알림', '날짜', '완료', ''], remRows) +
      '<div class="form-row" style="margin-top:10px">' +
      fld('알림 내용', inp('rem.title', '', 'placeholder="예: 부가세 신고 자료 마감"')) + fld('날짜', dateIn('rem.date', todayYMD())) + fld('메모', inp('rem.memo', '')) +
      '<button type="button" class="btn primary" data-ub="add-rem"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 알림 추가</button></div>' +
      '<p class="hint">부가세·원천세·4대보험·급여일은 기존 세무 캘린더와 회사 프로필(급여일)을 그대로 읽어 자동으로 보여 줍니다. 미수금은 아래 [현금 부족 D-Day 경보]의 미수금 목록과 연결됩니다.</p>';
    return modCard('21-4', 'bell', '자금흐름 · 미수금 · 부가세 마감 미리 알림 보드', '다가오는 부가세·원천세·급여일·미수금을 한 보드에', inner);
  }
  UB['add-rem'] = function () {
    if (!F('rem.title', '').trim()) { toast('알림 내용을 입력하세요'); return; }
    mut('미리 알림 추가', function () {
      L('reminders').push({ id: uid('rm'), title: F('rem.title', '').trim(), date: F('rem.date', todayYMD()) || todayYMD(), memo: F('rem.memo', ''), done: false });
      ['rem.title', 'rem.memo'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('cashflow'); toast('미리 알림을 추가했습니다');
  };
  UB['del-rem'] = function (el, id) { mut('미리 알림 삭제', function () { V().lists.reminders = L('reminders').filter(function (x) { return x.id !== id; }); }); renderZone('cashflow'); };

  /* ---- 22-2 급여일·부가세·고정비 현금 부족 D-Day 경보 · 미수금 관리 ---- */
  function modCash222() {
    var tl = cashTimeline();
    var rows = tl.rows.map(function (r) {
      var i = dd(r.date);
      return '<tr class="' + (r.bal < 0 ? 'row-urgent' : (r.bal < 500000 ? 'row-warn' : '')) + '">' +
        '<td class="date-cell">' + esc(r.date) + ' (' + weekdayKR(r.date) + ')</td><td>' + esc(r.name) + '</td>' +
        '<td class="num u-emerald">' + (r.in ? '+' + fmtN(r.in) : '') + '</td><td class="num u-coral">' + (r.out ? '-' + fmtN(r.out) : '') + '</td>' +
        '<td class="num"><b>' + fmtN(r.bal) + '</b></td><td>' + '<span class="dday ' + i.cls + '">' + i.label + '</span></td></tr>';
    }).join('') || '<tr><td colspan="6"><div class="empty">예정된 현금 일정이 없습니다.</div></td></tr>';

    var warn = '';
    if (tl.neg) warn = '<div class="u-warn">' + ic('alert', 'sm') + ' <b>현금 부족 예상 — ' + tl.neg.negDate + ' (' + weekdayKR(tl.neg.negDate) + ' · D-' + tl.neg.negDay + ')</b> · 예상 부족액 ' + fmtN(tl.neg.negAmt) + '원. 미수금 회수 일정을 앞당기거나 지출 순서를 조정하세요.</div>';
    else warn = '<div class="u-ok">' + ic('checkCircle', 'sm') + ' 이번 조회 범위 안에는 잔고가 음수로 떨어지는 시점이 없습니다. (종료 잔고 ' + fmtN(tl.end) + '원)</div>';

    var arList = L('receivables');
    var arOpen = arList.filter(function (r) { return r.status !== '회수완료'; });
    var arSum = arOpen.reduce(function (a, r) { return a + num(r.amount); }, 0);
    var arOver = arOpen.filter(function (r) { return r.due && diffDays(r.due, todayYMD()) < 0; });
    var arRows = arList.map(function (r) {
      var done = r.status === '회수완료';
      var i = dd(r.due);
      return '<tr class="' + (done ? '' : (i.days !== null && i.days < 0 ? 'row-urgent' : '')) + '"><td class="merchant">' + esc(r.client) + (r.memo ? '<div class="u-mut">' + esc(r.memo) + '</div>' : '') + '</td>' +
        '<td class="num">' + fmtN(r.amount) + '</td><td class="date-cell">' + esc(r.due || '—') + '</td>' +
        '<td>' + (done ? tag('회수완료', 'emerald') : '<span class="dday ' + i.cls + '">' + i.label + '</span>') + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="ar-toggle" data-id="' + r.id + '">' + (done ? '미수로 되돌리기' : '회수 완료') + '</button> ' +
        '<button type="button" class="btn tiny ghost" data-ub="del-ar" data-id="' + r.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="5"><div class="empty">등록된 미수금이 없습니다.</div></td></tr>';

    var inner =
      '<div class="form-row"><label class="field"><span>현재 보유 현금 · 통장 잔액 (원)</span>' + numIn('cash.balance', 3200000, 'min="0" step="10000"') + '</label>' +
      '<label class="field"><span>부가세 예상 납부액 (원)</span>' + numIn('cash.vatDue', 1240000, 'min="0" step="10000"') + '</label>' +
      '<div class="u-pill-row">' + tag('미수금 ' + fmtN(arSum) + '원 · ' + arOpen.length + '건', 'gold') + tag('연체 ' + arOver.length + '건', arOver.length ? 'coral' : 'emerald') + '</div></div>' +
      warn +
      '<div style="margin-top:10px">' + tbl(['날짜', '현금 일정', '유입', '유출', '예상 잔고', 'D-Day'], rows) + '</div>' +
      '<p class="hint">급여(실지급)·4대보험·원천세·부가세·고정비는 기존 데이터(급여대장 계산·세무 캘린더·회사 프로필 급여일)에서 자동으로 가져옵니다. 고정비는 아래 [자금흐름 예보]의 고정비 목록을 수정하면 함께 반영됩니다.</p>' +
      '<div class="mini-head" style="margin-top:14px">' + ic('hourglass', 'sm') + ' 미수금 관리</div>' +
      tbl(['거래처', '금액', '약정일', '상태', ''], arRows) +
      '<div class="form-row" style="margin-top:10px">' + fld('거래처', inp('ar.client', '')) + fld('금액 (원)', numIn('ar.amount', '', 'min="0" step="10000"')) +
      fld('약정일', dateIn('ar.due', addDays(todayYMD(), 14))) + fld('메모', inp('ar.memo', '')) +
      '<button type="button" class="btn primary" data-ub="add-ar"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 미수금 추가</button></div>';
    return modCard('22-2', 'coins', '급여일 · 부가세 · 고정비 현금 부족 D-Day 경보 · 미수금 관리', '통장 잔액 기준 30일 현금 타임라인 + 부족 예상일', inner);
  }
  UB['add-ar'] = function () {
    if (!F('ar.client', '').trim() || !num(F('ar.amount', ''))) { toast('거래처와 금액을 입력하세요'); return; }
    mut('미수금 추가', function () {
      L('receivables').push({ id: uid('ar'), client: F('ar.client', '').trim(), amount: num(F('ar.amount', '')), due: F('ar.due', ''), status: '미수', memo: F('ar.memo', '') });
      ['ar.client', 'ar.amount', 'ar.memo'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('cashflow'); toast('미수금을 추가했습니다');
  };
  UB['ar-toggle'] = function (el, id) {
    mut('미수금 상태 변경', function () { var r = L('receivables').filter(function (x) { return x.id === id; })[0]; if (r) r.status = r.status === '회수완료' ? '미수' : '회수완료'; });
    renderZone('cashflow');
  };
  UB['del-ar'] = function (el, id) { mut('미수금 삭제', function () { V().lists.receivables = L('receivables').filter(function (x) { return x.id !== id; }); }); renderZone('cashflow'); };

  /* ---- 37-1 정기 송금 정산 체크리스트 · 승인 허브 ---- */
  var TR_CHECKS = ['수취처 · 계좌 끝자리 일치 확인', '금액 · 부가세 포함 여부 확인', '통장 잔액 확인', '세금계산서 · 영수증 수취 확인', '대표 최종 승인'];
  var TR_KINDS = ['월세', '관리비', '외주비', '보증금', '기타'];
  function modCash371() {
    var list = L('transfers');
    var pending = list.filter(function (t) { return t.status === '승인대기'; });
    var doneSum = list.filter(function (t) { return t.status === '승인완료'; }).reduce(function (a, t) { return a + num(t.amount); }, 0);
    var pendSum = pending.reduce(function (a, t) { return a + num(t.amount); }, 0);
    var selId = String(F('tr.sel', ''));
    var rows = list.map(function (t) {
      var stCls = t.status === '승인완료' ? 'emerald' : (t.status === '승인대기' ? 'gold' : 'slate');
      return '<tr class="' + (t.status === '승인대기' ? 'row-warn' : '') + '"><td>' + tag(t.kind, 'blue') + '</td><td class="merchant">' + esc(t.to) + (t.memo ? '<div class="u-mut">' + esc(t.memo) + '</div>' : '') + '</td>' +
        '<td class="num">' + fmtN(t.amount) + '</td><td>' + esc(t.day) + '</td><td>' + tag(t.status, stCls) + (t.approvedAt ? '<div class="u-mut">' + esc(t.approvedAt) + '</div>' : '') + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="tr-sel" data-id="' + t.id + '">' + (selId === t.id ? '닫기' : '승인 체크') + '</button> ' +
        '<button type="button" class="btn tiny ghost" data-ub="del-tr" data-id="' + t.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="6"><div class="empty">등록된 정기 송금이 없습니다.</div></td></tr>';

    var detail = '';
    var selT = list.filter(function (t) { return t.id === selId; })[0];
    if (selT) {
      var prefix = 'trchk:' + selT.id;
      var doneCnt = chkCount(prefix, TR_CHECKS.length);
      detail = '<div class="u-info" style="margin-top:12px"><div class="mini-head">' + ic('lock', 'sm') + ' 승인 허브 — ' + esc(selT.to) + ' · ' + fmtN(selT.amount) + '원</div>' +
        meter(doneCnt, TR_CHECKS.length) + chkGrid(prefix, TR_CHECKS) +
        '<div class="form-row" style="margin-top:10px">' +
        '<button type="button" class="btn primary" data-ub="tr-approve" data-id="' + selT.id + '"' + (selT.status === '승인완료' ? ' disabled' : '') + '>' + ic('checkCircle', 'sm') + ' 대표 승인 체크 (로컬 시뮬레이션)</button>' +
        '<button type="button" class="btn ghost" data-ub="tr-pending" data-id="' + selT.id + '">승인 대기로 보내기</button>' +
        '</div><p class="hint"><b>정직 고지:</b> 이 앱은 은행 계좌에 접근하지 않으며 <b>어떤 이체도 실행하지 않습니다.</b> 승인 체크는 송금 전 확인 사항을 기록하는 <b>로컬 시뮬레이션</b>이며, 실제 이체는 은행 앱·인터넷뱅킹에서 대표 본인이 직접 진행하세요.</p></div>';
    }

    var inner =
      '<div class="u-pill-row" style="margin-bottom:10px">' + tag('승인 대기 ' + pending.length + '건 · ' + fmtN(pendSum) + '원', pending.length ? 'gold' : 'emerald') + tag('승인 완료 누적 ' + fmtN(doneSum) + '원', 'emerald') + tag('정기 송금 ' + list.length + '건', 'blue') + '</div>' +
      tbl(['유형', '수취처', '금액', '지급일', '상태', ''], rows) + detail +
      '<details class="add-box"><summary><span class="plus-dot">+</span> 정기 송금 항목 추가</summary><div class="form-grid u-form4">' +
      fld('유형', sel('tr.kind', '월세', TR_KINDS)) + fld('수취처', inp('tr.to', '')) + fld('금액 (원)', numIn('tr.amount', '', 'min="0" step="10000"')) +
      fld('지급일 (예: 매월 5일)', inp('tr.day', '매월 5일')) + fld('메모', inp('tr.memo', '')) +
      '</div><div class="form-row"><button type="button" class="btn primary" data-ub="add-tr"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 송금 항목 추가</button></div></details>';
    return modCard('37-1', 'send', '정기 송금(월세·관리비·외주비·보증금) 정산 체크리스트 · 승인 허브', '송금 전 확인 체크 → 대표 승인 체크(로컬) · 실제 이체 미실행', inner);
  }
  UB['add-tr'] = function () {
    if (!F('tr.to', '').trim() || !num(F('tr.amount', ''))) { toast('수취처와 금액을 입력하세요'); return; }
    mut('정기 송금 추가', function () {
      L('transfers').push({ id: uid('tr'), kind: F('tr.kind', '월세'), to: F('tr.to', '').trim(), amount: num(F('tr.amount', '')), day: F('tr.day', '매월 5일'), status: '예정', memo: F('tr.memo', ''), approvedAt: '' });
      ['tr.to', 'tr.amount', 'tr.memo'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('cashflow'); toast('정기 송금 항목을 추가했습니다');
  };
  UB['del-tr'] = function (el, id) { mut('정기 송금 삭제', function () { V().lists.transfers = L('transfers').filter(function (x) { return x.id !== id; }); }); renderZone('cashflow'); };
  UB['tr-sel'] = function (el, id) { V().fields['tr.sel'] = String(F('tr.sel', '')) === id ? '' : id; save(); renderZone('cashflow'); };
  UB['tr-approve'] = function (el, id) {
    mut('정기 송금 대표 승인', function () {
      var t = L('transfers').filter(function (x) { return x.id === id; })[0]; if (!t) return;
      t.status = '승인완료'; t.approvedAt = todayYMD() + ' ' + new Date().toTimeString().slice(0, 5) + ' 승인(로컬 기록)';
    });
    toast('대표 승인 체크를 기록했습니다 — 실제 이체는 은행 앱에서 직접 진행하세요'); renderZone('cashflow');
  };
  UB['tr-pending'] = function (el, id) { mut('정기 송금 승인대기 전환', function () { var t = L('transfers').filter(function (x) { return x.id === id; })[0]; if (t) { t.status = '승인대기'; t.approvedAt = ''; } }); renderZone('cashflow'); };

  /* ---- 37-2 흑자 부도 예방 · 다음 달 현금 경고 진단 · 전문가 검토 연결 ---- */
  function modCash372() {
    var rev = FN('p5.rev', 42000000), cost = FN('p5.cost', 39000000), cash = FN('p5.cash', 3200000);
    var ar = FN('p5.ar', 3200000), inv = FN('p5.inv', 1500000), ap = FN('p5.ap', 1200000);
    var loan = FN('p5.loan', 600000), living = FN('p5.living', 3000000);
    var nextRev = FN('p5.nextRev', 42000000), nextOut = FN('p5.nextOut', 44600000);
    var op = rev - cost;
    var margin = rev ? op / rev * 100 : 0;
    var gap = ar + inv - ap;
    var nextCash = cash + nextRev - nextOut;
    var fixedSum = L('fixedCosts').reduce(function (a, f) { return a + num(f.amount); }, 0);
    var verdict, vCls;
    if (op > 0 && nextCash < 0) { verdict = '흑자 부도 위험 — 장부상으로는 이익이지만 다음 달 말 현금이 ' + fmtN(-nextCash) + '원 부족해집니다.'; vCls = 'u-warn'; }
    else if (op > 0 && nextCash < fixedSum * 2) { verdict = '흑자 부도 주의 — 이익은 나지만 다음 달 말 현금(' + fmtN(nextCash) + '원)이 고정비 2개월분보다 적습니다.'; vCls = 'u-warn'; }
    else if (op <= 0) { verdict = '적자 구간 — 영업손실 ' + fmtN(-op) + '원. 매출·비용 구조 점검이 먼저 필요합니다.'; vCls = 'u-warn'; }
    else { verdict = '현금 여유 양호 — 다음 달 말 예상 현금 ' + fmtN(nextCash) + '원.'; vCls = 'u-ok'; }

    var advice = [];
    if (ar > rev * 0.15) advice.push('미수금(' + fmtN(ar) + '원)이 월 매출의 ' + Math.round(ar / (rev || 1) * 100) + '%입니다 — 회수 기한을 짧게(예: 15일) 계약에 명시하세요.');
    if (gap > cash) advice.push('운전자본 갭(미수금+재고−외상매입금 = ' + fmtN(gap) + '원)이 보유 현금보다 큽니다 — 단기 차입·외상 조건 협의를 검토하세요.');
    if (living > op && op > 0) advice.push('대표 생활비(' + fmtN(living) + '원)가 영업이익(' + fmtN(op) + '원)보다 큽니다 — 회사 현금이 빠져나가지 않게 급여로 고정하세요.');
    if (loan > 0) advice.push('대출 상환액 ' + fmtN(loan) + '원은 이익 계상과 무관하게 현금이 나갑니다 — 상환 일정표를 현금 타임라인에 넣어 두세요.');
    if (!advice.length) advice.push('현재 입력값에서 특별한 경고는 없습니다. 매달 이 화면으로 현금 경고를 확인하세요.');

    var expert = [
      '[전문가 검토 요청서 — 참고 초안]',
      '회사: ' + (profile().company || '회사명') + ' / 대표: ' + (profile().owner || ''),
      '작성일: ' + todayYMD(),
      '요청 대상: 세무사 · 노무사 · 경영지도사 등 (거래 전문가에게 직접 발송)',
      '',
      '[요약 수치]',
      ' · 이번 달 매출(발생) ' + fmtN(rev) + '원 / 비용(발생) ' + fmtN(cost) + '원 / 영업이익 ' + fmtN(op) + '원 (' + margin.toFixed(1) + '%)',
      ' · 보유 현금 ' + fmtN(cash) + '원 / 미수금 ' + fmtN(ar) + '원 / 재고 ' + fmtN(inv) + '원 / 외상매입금 ' + fmtN(ap) + '원',
      ' · 다음 달 예상 유입 ' + fmtN(nextRev) + '원 / 예상 유출 ' + fmtN(nextOut) + '원 → 다음 달 말 예상 현금 ' + fmtN(nextCash) + '원',
      ' · 판정: ' + verdict,
      '',
      '[검토 요청 사항]',
      ' 1. 흑자 부도 위험 여부와 현금 부족 시점 — 위 수치로 진단이 맞는지 확인',
      ' 2. 미수금 회수·지급 조건 개선안 (계약서 조항 등)',
      ' 3. 부가세·원천세 납부 일정과 현금 준비 계획',
      ' 4. 절세·비용 인정 관련 점검 사항'
    ].join('\n');

    var inner =
      '<div class="form-grid u-form5">' +
      fld('이번 달 매출 (발생)', numIn('p5.rev', 42000000, 'min="0" step="100000"')) + fld('이번 달 비용 (발생)', numIn('p5.cost', 39000000, 'min="0" step="100000"')) +
      fld('보유 현금', numIn('p5.cash', 3200000, 'min="0" step="100000"')) + fld('미수금', numIn('p5.ar', 3200000, 'min="0" step="100000"')) +
      fld('재고자산', numIn('p5.inv', 1500000, 'min="0" step="100000"')) + fld('외상매입금 (지급 예정)', numIn('p5.ap', 1200000, 'min="0" step="100000"')) +
      fld('대출 상환액 (월)', numIn('p5.loan', 600000, 'min="0" step="100000"')) + fld('대표 생활비·급여 (월)', numIn('p5.living', 3000000, 'min="0" step="100000"')) +
      fld('다음 달 유입 (예상 매출 회수)', numIn('p5.nextRev', 42000000, 'min="0" step="100000"')) + fld('다음 달 유출 (변동비+고정비+상환+생활비)', numIn('p5.nextOut', 44600000, 'min="0" step="100000"')) +
      '</div>' +
      '<div class="' + vCls + '" style="margin-bottom:10px">' + ic('alert', 'sm') + ' <b>' + esc(verdict) + '</b></div>' +
      '<div class="calc-cards">' +
      '<div class="calc-mini"><span>영업이익 (발생)</span><b>' + fmtN(op) + '원</b></div>' +
      '<div class="calc-mini ' + (margin >= 0 ? 'emerald' : 'gold') + '"><span>영업이익률</span><b>' + margin.toFixed(1) + '%</b></div>' +
      '<div class="calc-mini"><span>운전자본 갭 (미수+재고−외상)</span><b>' + fmtN(gap) + '원</b></div>' +
      '<div class="calc-mini ' + (nextCash < 0 ? 'gold' : 'emerald') + '"><span>다음 달 말 예상 현금</span><b>' + fmtN(nextCash) + '원</b></div>' +
      '</div>' +
      '<ul class="u-risklist" style="margin-top:10px"><li style="background:none;border:0;padding-left:0">' + advice.map(esc).join('</li><li style="background:none;border:0;padding-left:0">') + '</li></ul>' +
      '<div class="mini-head" style="margin-top:12px">' + ic('pen', 'sm') + ' 전문가 검토 요청서 (자동 생성)</div>' +
      '<pre class="u-pre">' + esc(expert) + '</pre>' +
      '<div class="form-row" style="margin-top:8px"><button type="button" class="btn ghost small" data-ub="p5-copy"><span class="btn-ic">' + ic('copy', 'sm') + '</span> 검토 요청서 복사</button></div>' +
      '<p class="hint">이 진단은 입력값 단순 계산(발생 이익 vs 현금 변동)으로, 회계·세무 자문이 아닙니다. 전문가 검토 요청서는 메일·문자로 직접 보내세요(앱이 자동 발송하지 않습니다).</p>';
    return modCard('37-2', 'shieldCheck', '흑자 부도 예방 · 다음 달 현금 경고 진단 · 전문가 검토 연결', '장부상 이익과 현금의 괴리 진단 + 검토 요청서 초안', inner);
  }
  UB['p5-copy'] = function () {
    var lines = [];
    var rev = FN('p5.rev', 42000000), cost = FN('p5.cost', 39000000), cash = FN('p5.cash', 3200000), ar = FN('p5.ar', 3200000), inv = FN('p5.inv', 1500000), ap = FN('p5.ap', 1200000);
    var nextRev = FN('p5.nextRev', 42000000), nextOut = FN('p5.nextOut', 44600000);
    lines.push('[전문가 검토 요청서 — 참고 초안]');
    lines.push('회사: ' + (profile().company || '회사명') + ' / 대표: ' + (profile().owner || '') + ' / 작성일: ' + todayYMD());
    lines.push('이번 달 매출 ' + fmtN(rev) + '원 · 비용 ' + fmtN(cost) + '원 · 영업이익 ' + fmtN(rev - cost) + '원');
    lines.push('보유 현금 ' + fmtN(cash) + '원 · 미수금 ' + fmtN(ar) + '원 · 재고 ' + fmtN(inv) + '원 · 외상매입금 ' + fmtN(ap) + '원');
    lines.push('다음 달 예상 유입 ' + fmtN(nextRev) + '원 · 예상 유출 ' + fmtN(nextOut) + '원 → 다음 달 말 예상 현금 ' + fmtN(cash + nextRev - nextOut) + '원');
    H.copyText(lines.join('\n'), '전문가 검토 요청서를 복사했습니다');
  };

  /* ---- 40-3 자금흐름 예보 · 고정비 점검 · 수정 이력/실행취소(Undo) 로그 ---- */
  function fcMonths() { var d = new Date(); return [pad2(d.getMonth() + 1)].concat([])[0]; }
  function modCash403() {
    var cash = FN('fc.cash', 3200000), inc = FN('fc.in', 42000000), varPct = FN('fc.var', 45), loan = FN('fc.loan', 600000);
    var months = Math.max(1, Math.min(12, Math.round(FN('fc.months', 6))));
    var vat = FN('fc.vat', 1240000);
    var fixedSum = L('fixedCosts').reduce(function (a, f) { return a + num(f.amount); }, 0);
    var now = new Date();
    var bal = cash, rows = '';
    for (var i = 1; i <= months; i++) {
      var d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      var mm = pad2(d.getMonth() + 1);
      var out = Math.round(inc * varPct / 100) + fixedSum + loan + (['01', '04', '07', '10'].indexOf(mm) >= 0 ? vat : 0);
      var net = inc - out; bal += net;
      var state = bal < 0 ? ['위험 — 잔고 음수', 'coral'] : (bal < fixedSum ? ['경고 — 고정비 1개월분 미만', 'gold'] : ['양호', 'emerald']);
      rows += '<tr class="' + (bal < 0 ? 'row-urgent' : (bal < fixedSum ? 'row-warn' : '')) + '"><td>' + d.getFullYear() + '-' + mm + '</td><td class="num">' + fmtN(inc) + '</td><td class="num">' + fmtN(out) + '</td>' +
        '<td class="num">' + (net >= 0 ? '+' : '') + fmtN(net) + '</td><td class="num"><b>' + fmtN(bal) + '</b></td><td>' + tag(state[0], state[1]) + '</td></tr>';
    }
    var ratio = inc ? Math.round(fixedSum / inc * 100) : 0;
    var fxBars = L('fixedCosts').map(function (f) {
      var pct = fixedSum ? Math.round(num(f.amount) / fixedSum * 100) : 0;
      return '<div class="u-fx" data-id="' + f.id + '"><div class="u-fx-main"><b>' + esc(f.name) + '</b><span class="u-mut">매월 ' + f.day + '일 · ' + fmtN(f.amount) + '원 (' + pct + '%)</span></div>' +
        '<div class="u-bar" style="flex:1 1 90px"><i style="width:' + pct + '%"></i></div>' +
        '<button type="button" class="btn tiny ghost" data-ub="del-fx" data-id="' + f.id + '">' + ic('trash', 'sm') + '</button></div>';
    }).join('') || '<div class="empty">등록된 고정비가 없습니다.</div>';

    var logs = (V().log || []).slice(0, 10).map(function (l) { return '<li><span class="u-mut">' + tsStr(l.t) + '</span> ' + esc(l.label) + '</li>'; }).join('') || '<li class="u-mut">아직 수정 이력이 없습니다.</li>';
    var undoN = (V().undo || []).length;

    var inner =
      '<div class="form-grid u-form5">' +
      fld('시작 현금 (원)', numIn('fc.cash', 3200000, 'min="0" step="100000"')) + fld('월 평균 입금 (매출)', numIn('fc.in', 42000000, 'min="0" step="100000"')) +
      fld('변동비율 (%)', numIn('fc.var', 45, 'min="0" max="100" step="1"')) + fld('월 대출 상환액 (원)', numIn('fc.loan', 600000, 'min="0" step="100000"')) +
      fld('부가세 납부액 (1·4·7·10월)', numIn('fc.vat', 1240000, 'min="0" step="100000"')) + fld('예보 개월 수', numIn('fc.months', 6, 'min="1" max="12" step="1"')) +
      '</div>' +
      tbl(['월', '입금', '지출(변동비+고정비+상환+부가세)', '순증감', '월말 잔고', '상태'], rows) +
      '<div class="u-two-col" style="margin-top:14px"><div>' +
      '<div class="mini-head">' + ic('list', 'sm') + ' 고정비 점검 — 월 ' + fmtN(fixedSum) + '원 · 매출 대비 ' + ratio + '%</div>' +
      (ratio >= 50 ? '<div class="u-warn">고정비가 월 입금의 ' + ratio + '%입니다. 50% 이상이면 경기 하락 시 바로 적자로 바뀝니다 — 절감·변동비 전환 검토.</div>' : '<div class="u-ok">고정비 비율 ' + ratio + '% — 50% 미만으로 관리되고 있습니다.</div>') +
      '<div style="margin-top:8px">' + fxBars + '</div>' +
      '<div class="form-row" style="margin-top:8px">' + fld('고정비 항목', inp('fx.name', '', 'placeholder="예: 창고 임대료"')) + fld('월 금액', numIn('fx.amount', '', 'min="0" step="10000"')) + fld('지급일', numIn('fx.day', '25', 'min="1" max="31" step="1"')) +
      '<button type="button" class="btn primary small" data-ub="add-fx"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 고정비 추가</button></div></div>' +
      '<div><div class="mini-head">' + ic('refresh', 'sm') + ' 수정 이력 · 실행취소(Undo) 로그 <span class="u-tag">되돌릴 수정 ' + undoN + '개</span></div>' +
      '<div class="form-row"><button type="button" class="btn gold small" data-ub="undo" id="uzUndoBtn"><span class="btn-ic">' + ic('refresh', 'sm') + '</span> 마지막 수정 실행취소</button>' +
      '<span class="u-mut">구조 변경(추가·삭제·승인·체크)만 되돌릴 수 있습니다</span></div>' +
      '<ul class="u-log">' + logs + '</ul></div></div>';
    return modCard('40-3', 'chart', '자금흐름 예보 · 고정비 점검 · 수정 이력/실행취소(Undo) 로그', '6개월 잔고 예보 + 고정비 비율 + 되돌리기 로그', inner);
  }
  UB['add-fx'] = function () {
    if (!F('fx.name', '').trim() || !num(F('fx.amount', ''))) { toast('고정비 항목과 금액을 입력하세요'); return; }
    mut('고정비 추가', function () {
      L('fixedCosts').push({ id: uid('fx'), name: F('fx.name', '').trim(), amount: num(F('fx.amount', '')), day: Math.max(1, Math.min(31, num(F('fx.day', '25')) || 25)) });
      ['fx.name', 'fx.amount'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('cashflow'); toast('고정비를 추가했습니다');
  };
  UB['del-fx'] = function (el, id) { mut('고정비 삭제', function () { V().lists.fixedCosts = L('fixedCosts').filter(function (x) { return x.id !== id; }); }); renderZone('cashflow'); };
  UB['undo'] = function () { undoLast(); };

  ZR['cashflow'] = function () {
    return '<div class="u-zone-intro">' + tag('v2.0 업그레이드', 'violet') + ' 자금·미수·송금 모듈 6개 · 9-1 단가·정산오차 · 21-4 알림 보드 · 22-2 현금 부족 D-Day · 37-1 정기 송금 승인 허브 · 37-2 흑자 부도 진단 · 40-3 자금 예보·Undo 로그</div>' +
      modCash91() + modCash214() + modCash222() + modCash371() + modCash372() + modCash403();
  };
  /* ============================================================
     ZONE 3 — 근태·채용·홍보  (9-5 · 10-5 · 32-4 · 33-1)
     ============================================================ */

  /* ---- 9-5 알바 근무시간 → 주휴수당 · 예상 급여 · 4대보험 점검 + 지급 전 승인 체크리스트 ---- */
  var AL_CHECKS = [
    '근무시간표(출퇴근 기록)와 급여 계산 시간 일치 확인',
    '주휴수당 대상 여부 확인 (주 15시간 이상)',
    '최저임금 이상 여부 확인',
    '4대보험 가입 대상 여부 확인 (월 60시간 기준 등)',
    '비과세 한도(식대 등 월 20만 원) 확인',
    '원천세·지방소득세 반영 확인',
    '급여 계좌·이체 금액 확인 (이체는 은행 앱에서 직접)',
    '급여명세서 교부 후 대표 최종 승인'
  ];
  function alCalc() {
    var hourly = FN('al.hourly', 12000), days = FN('al.days', 5), hours = FN('al.hours', 4), minW = FN('al.minWage', 10320);
    var weekly = days * hours;
    var holEligible = weekly >= 15;
    var holHours = holEligible ? Math.min(8, Math.round(weekly / 40 * 8 * 100) / 100) : 0;
    var weeklyPay = Math.round(weekly * hourly + holHours * hourly);
    var monthlyHours = Math.round((weekly + holHours) * 4.345 * 10) / 10;
    var monthly = Math.round(monthlyHours * hourly);
    var insEligible = monthlyHours >= 60;
    var ins = insEligible ? H.calcInsurance(monthly, st().rates) : null;
    return { hourly: hourly, days: days, hours: hours, minW: minW, weekly: weekly, holEligible: holEligible, holHours: holHours, weeklyPay: weeklyPay, monthlyHours: monthlyHours, monthly: monthly, insEligible: insEligible, ins: ins };
  }
  function modHr95() {
    var c = alCalc();
    var done = chkCount('alchk', AL_CHECKS.length);
    var lowWage = c.hourly < c.minW;
    var inner =
      '<div class="form-grid u-form5">' +
      fld('근로자 이름 (가명 가능)', inp('al.name', '단시간 근로자')) + fld('시급 (원)', numIn('al.hourly', 12000, 'min="0" step="100"')) +
      fld('주 근무일수 (일)', numIn('al.days', 5, 'min="1" max="7" step="1"')) + fld('하루 근무시간', numIn('al.hours', 4, 'min="1" max="12" step="0.5"')) +
      fld('최저시급 기준 (원, 직접 확인)', numIn('al.minWage', 10320, 'min="0" step="10"')) +
      '</div>' +
      (lowWage ? '<div class="u-warn">' + ic('alert', 'sm') + ' 시급 ' + fmtN(c.hourly) + '원이 입력된 최저시급 기준(' + fmtN(c.minW) + '원)보다 낮습니다 — 최저임금 위반 위험. 최저시급은 매년 고시되므로 최신 고시금액을 확인하세요.</div>' : '') +
      '<div class="calc-cards">' +
      '<div class="calc-mini"><span>주 근무시간</span><b>' + c.weekly + '시간</b></div>' +
      '<div class="calc-mini ' + (c.holEligible ? 'emerald' : '') + '"><span>주휴 시간 (주 15시간 이상)</span><b>' + c.holHours + '시간</b></div>' +
      '<div class="calc-mini gold"><span>주급 (주휴 포함)</span><b>' + fmtN(c.weeklyPay) + '원</b></div>' +
      '<div class="calc-mini emerald"><span>월 예상 급여 (4.345주)</span><b>' + fmtN(c.monthly) + '원</b></div>' +
      '<div class="calc-mini"><span>월 환산 근로시간</span><b>' + c.monthlyHours + '시간</b></div>' +
      '<div class="calc-mini ' + (c.insEligible ? 'gold' : '') + '"><span>4대보험 가입 대상 추정</span><b>' + (c.insEligible ? '대상 (월 60시간 이상)' : '비대상 추정') + '</b></div>' +
      '</div>' +
      (c.ins ? '<div class="hint">4대보험 참고(월 보수 ' + fmtN(c.monthly) + '원 기준 · [설정] 요율): 근로자 공제 ' + fmtN(c.ins.worker.total) + '원 · 사업주 부담 ' + fmtN(c.ins.employer.total) + '원 → <b>예상 실지급 ' + fmtN(c.monthly - c.ins.worker.total) + '원</b> (세금 별도)</div>'
        : '<div class="hint">주 15시간 미만(월 60시간 미만)은 주휴수당·4대보험 가입 대상이 아닌 것으로 보는 것이 일반적입니다 — 정확한 기준은 공단·노무사 확인.</div>') +
      '<div class="mini-head" style="margin-top:14px">' + ic('clipboard', 'sm') + ' 지급 전 승인 체크리스트 <span class="u-tag">' + done + ' / ' + AL_CHECKS.length + '</span></div>' +
      meter(done, AL_CHECKS.length) + chkGrid('alchk', AL_CHECKS) +
      (done === AL_CHECKS.length ? '<div class="u-ok" style="margin-top:8px">' + ic('checkCircle', 'sm') + ' <b>지급 전 승인 완료 — 대표 승인 체크 기록됨(로컬).</b> 실제 급여 이체는 은행 앱에서 직접 진행하세요.</div>' : '') +
      '<p class="hint">주휴수당 = (1주 근로시간 ÷ 40) × 8시간 × 시급 (주 15시간 이상, 최대 8시간). 월 환산은 4.345주 기준 <b>참고 계산</b>이며, 실제 근로계약·근무표·휴게시간에 따라 달라집니다. 알바 급여 지급 전에는 반드시 근무 기록과 대조하세요.</p>';
    return modCard('9-5', 'clock', '알바 근무시간 → 주휴수당 · 예상 급여 · 4대보험 점검 + 지급 전 승인', '시급·근무일·시간으로 주휴수당과 월 예상 급여 자동 계산', inner);
  }

  /* ---- 10-5 채용공고 코칭 · 어조 변환 · 면접 질문지 · 근로계약 체크표 ---- */
  var JC_CHECKS17 = ['임금 (수당·상여금 계산 기준 포함)', '소정근로시간', '휴일 (주휴일 포함)', '연차유급휴가', '취업의 장소와 종사할 업무', '계약기간과 취업 개시일', '근로일 및 근로일별 근로시간', '사회보험(4대보험) 적용 여부'];
  var JC_CONTRACT = [
    '근로계약서 서면 2부 작성 · 각 1부 교부 (근로기준법 제17조)',
    '임금(수당·상여금·성과급 계산 기준 포함) 명시',
    '소정근로시간 · 휴게시간 명시',
    '휴일(주휴일) · 연차유급휴가 명시',
    '취업의 장소와 업무 명시',
    '계약기간 · 취업 개시일 명시',
    '근로일 및 근로일별 근로시간 명시',
    '사회보험(4대보험) 적용 여부 명시',
    '경비원은 감시·단속적 근로 승인 여부 확인'
  ];
  var JC_QS = {
    '경비원': ['경비·경호 업무 경력이 몇 년이신가요? 어느 현장(아파트·빌딩·공장)이었나요?', '야간 근무와 교대 근무가 가능하신가요?', '경비원 신임교육을 이수하셨나요? 이수증을 제출할 수 있나요?', '범죄·성범죄 경력 조회 동의에 문제가 없으신가요?', '순찰·출입 통제 중 문제가 생기면 어떻게 보고하시나요?', '언제부터 근무가 가능하신가요?'],
    '카페·매장': ['카페·음식점에서 일해 보신 경력이 있으신가요? 얼마나 오래 하셨나요?', '주말·오전·오후 중 어느 시간대가 가능하신가요?', '음료 제조·포스기·마감 정산 중 해 보신 업무가 있나요?', '손님이 많은 시간에 응대가 밀리면 어떻게 하시나요?', '위생·청결 관리는 어떻게 하시나요?', '언제부터 근무가 가능하신가요?']
  };
  JC_QS['사무·총무'] = ['회계·총무·인사 업무 경력이 있으신가요?', '엑셀이나 회계 프로그램(더존 등)을 다뤄 보셨나요?', '급여·4대보험·세무 자료 정리 경험이 있으신가요?', '거래처·기관과 전화 응대가 익숙하신가요?', '오전 근무(단시간)가 가능하신가요?', '언제부터 근무가 가능하신가요?'];

  function jcCheck() {
    var t = (F('jc.text', '') + ' ' + F('jc.title', '') + ' ' + F('jc.duty', '') + ' ' + F('jc.hours', '') + ' ' + F('jc.type', '') + ' ' + F('jc.prefer', '')).trim();
    var wage = F('jc.wage', '');
    var missing = [];
    if (!/\d/.test(wage)) missing.push('임금');
    if (!/시간|근무/.test(t)) missing.push('소정근로시간');
    if (!/휴일|주휴|주 5일|주5일/.test(t)) missing.push('휴일');
    if (!/연차/.test(t)) missing.push('연차유급휴가');
    if (!F('jc.place', '').trim() && !/장소|근무지/.test(t)) missing.push('취업 장소');
    if (!F('jc.duty', '').trim() && !/업무/.test(t)) missing.push('업무 내용');
    if (!/기간|개시|계약/.test(t)) missing.push('계약기간·개시일');
    if (!/요일|주 \d일|주\d일|교대/.test(t)) missing.push('근로일·근로시간');
    if (!/4대보험|보험/.test(t)) missing.push('4대보험 적용 여부');
    var bad = [];
    if (/\d{2}\s*[~\-]\s*\d{2}\s*세/.test(t) || /(20|30|40|50)대\s*(남|여)/.test(t)) bad.push('나이 제한으로 보이는 표현 (모집연령 제한은 고용상 연령차별금지법 위반 소지)');
    if (/(남성|여성|남자|여자)\s*(만|우선|한|만을|구함)/.test(t)) bad.push('성별 제한으로 보이는 표현');
    if (/미혼|기혼/.test(t)) bad.push('혼인 상태 표현');
    if (/신장|체중|외모/.test(t)) bad.push('신체 조건·외모 표현');
    if (/출신지|출신 지역/.test(t)) bad.push('출신 지역 표현');
    var m = String(wage).match(/([\d,]{4,})\s*원?/);
    var minW = FN('al.minWage', 10320);
    var wageWarn = '';
    if (m && num(m[1]) > 0 && num(m[1]) < minW && /시급/.test(wage + t)) wageWarn = '시급 ' + fmtN(num(m[1])) + '원이 최저시급 기준(' + fmtN(minW) + '원)보다 낮습니다.';
    return { missing: missing, bad: bad, wageWarn: wageWarn };
  }
  function jcToneDraft() {
    var tone = String(F('jc.tone', '정중한'));
    var co = profile().company || '회사명';
    var title = F('jc.title', '') || '채용 공고';
    var duty = F('jc.duty', '') || '(직무 내용)';
    var type = F('jc.type', '') || '주 5일 근무';
    var wage = F('jc.wage', '') || '(급여)';
    var hours = F('jc.hours', '') || '(근무시간)';
    var place = F('jc.place', '') || '(근무지)';
    var prefer = F('jc.prefer', '') || '없음';
    var phone = profile().phone || '(연락처)';
    if (tone === '간결한') {
      return '[채용] ' + title + '\n· 회사: ' + co + '\n· 업무: ' + duty + '\n· 고용형태: ' + type + '\n· 급여: ' + wage + '\n· 근무시간: ' + hours + '\n· 근무지: ' + place + '\n· 우대: ' + prefer + '\n· 지원·문의: ' + phone + ' (전화·문자)\n· 4대보험 적용 · 근로계약서 서면 교부';
    }
    if (tone === '친근한') {
      return ' 함께 일할 든든한 동료를 찾습니다!\n\n' + co + '에서 ' + title + '로 함께하실 분을 모십니다.\n\n■ 이런 일을 해요\n - ' + duty + '\n■ 이렇게 근무해요\n - 고용 형태: ' + type + '\n - 급여: ' + wage + '\n - 근무 시간: ' + hours + '\n - 근무지: ' + place + '\n■ 있으면 좋아요\n - ' + prefer + '\n■ 지원 방법\n - 전화·문자로 편하게 연락 주세요: ' + phone + '\n - 4대보험 적용, 근로계약서는 서면으로 교부합니다.\n - 면접 일정은 통화 후 문자로 안내드려요.';
    }
    return '[채용 공고] ' + title + '\n\n' + co + '에서 아래와 같이 함께하실 분을 모십니다.\n\n1. 모집 직무\n - ' + duty + '\n2. 근무 조건\n - 고용 형태: ' + type + '\n - 급여: ' + wage + '\n - 근무 시간: ' + hours + '\n - 근무지: ' + place + '\n3. 우대 사항\n - ' + prefer + '\n4. 지원 방법\n - 전화·문자 접수: ' + phone + '\n - 서류: 이력서(자유 양식)\n5. 기타\n - 4대보험 적용, 근로계약서 서면 교부, 면접 일정은 개별 안내\n\n문의: ' + phone;
  }
  function modHr105() {
    var c = jcCheck();
    var role = String(F('jc.role', '경비원'));
    var qs = JC_QS[role] || JC_QS['경비원'];
    var done = chkCount('jccontract', JC_CONTRACT.length);
    var inner =
      '<div class="form-grid u-form5">' +
      fld('공고 제목', inp('jc.title', '', 'placeholder="예: 야간 경비원 모집"')) + fld('직무 구분', sel('jc.role', '경비원', ['경비원', '카페·매장', '사무·총무'])) +
      fld('직무 내용', inp('jc.duty', '', 'placeholder="예: 야간 순찰·출입 관리"')) + fld('고용 형태', inp('jc.type', '주 5일 · 교대', '')) +
      fld('급여 (예: 시급 12,000원)', inp('jc.wage', '', 'placeholder="시급 12,000원"')) + fld('근무 시간', inp('jc.hours', '', 'placeholder="야간 18:00~06:00"')) +
      fld('근무지', inp('jc.place', '', 'placeholder="예: 포항시 북구 ○○빌딩"')) + fld('우대·자격', inp('jc.prefer', '경비 신임교육 이수자, 운전 가능자')) +
      fld('어조', sel('jc.tone', '정중한', ['정중한', '친근한', '간결한'])) +
      '</div>' +
      '<label class="field"><span>공고문 직접 입력 (있으면 점검에 함께 반영)</span>' + ta('jc.text', '', 'rows="3" placeholder="지원자에게 노출할 공고문 전문을 붙여넣어도 됩니다"') + '</label>' +
      '<div class="u-two-col" style="margin-top:12px"><div>' +
      '<div class="mini-head">' + ic('search', 'sm') + ' 공고문 점검 결과</div>' +
      (c.missing.length ? '<div class="u-warn">필수 기재 누락 의심 ' + c.missing.length + '개: ' + esc(c.missing.join(', ')) + '</div>' : '<div class="u-ok">근로기준법 제17조 필수 기재사항이 모두 보입니다.</div>') +
      (c.bad.length ? '<div class="u-warn" style="margin-top:6px">주의 표현 ' + c.bad.length + '건:<br>' + c.bad.map(esc).join('<br>') + '</div>' : '<div class="u-ok" style="margin-top:6px">차별·제한으로 보이는 표현은 발견되지 않았습니다.</div>') +
      (c.wageWarn ? '<div class="u-warn" style="margin-top:6px">' + esc(c.wageWarn) + '</div>' : '') +
      '<div class="mini-head" style="margin-top:12px">' + ic('megaphone', 'sm') + ' 어조 변환 결과 (' + esc(String(F('jc.tone', '정중한'))) + ')</div>' +
      '<pre class="u-pre">' + esc(jcToneDraft()) + '</pre>' +
      '<div class="form-row" style="margin-top:6px"><button type="button" class="btn ghost small" data-ub="jc-copy"><span class="btn-ic">' + ic('copy', 'sm') + '</span> 공고문 복사</button></div>' +
      '</div><div>' +
      '<div class="mini-head">' + ic('users', 'sm') + ' 면접 질문지 (' + esc(role) + ')</div>' +
      '<ol class="u-ol">' + qs.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol>' +
      '<div class="mini-head" style="margin-top:12px">' + ic('contract', 'sm') + ' 근로계약 체크표 <span class="u-tag">' + done + ' / ' + JC_CONTRACT.length + '</span></div>' +
      meter(done, JC_CONTRACT.length) + chkGrid('jccontract', JC_CONTRACT) +
      '<div class="mini-head" style="margin-top:12px">' + ic('list', 'sm') + ' 필수 기재사항 8 (근로기준법 제17조)</div>' +
      '<div class="u-pill-row">' + JC_CHECKS17.map(function (x) { return tag(x, 'blue'); }).join('') + '</div>' +
      '</div></div>';
    return modCard('10-5', 'megaphone', '채용공고 코칭 · 어조 변환 · 면접 질문지 · 근로계약 체크표', '구인공고 필수 기재·주의 표현 점검 + 톤 바꾸기', inner);
  }
  UB['jc-copy'] = function () { H.copyText(jcToneDraft(), '채용공고 문구를 복사했습니다'); };

  /* ---- 32-4 지원서 요약 · 1차 전화 질문지 · 면접 일정 조율 ---- */
  var AP_KEYS = ['경비원', '경비 신임교육', '신임교육', '특수경비', '1종보통', '2종보통', '운전', '바리스타', '커피', '포스', '엑셀', '회계', '컴활', '한자', '정보처리'];
  var AP_TIME = ['주간', '야간', '오전', '오후', '주말', '평일', '즉시', '협의'];
  function apSummarize() {
    var txt = String(F('ap.text', '')).trim();
    var name = F('ap.name', '') || '지원자';
    var role = String(F('ap.role', '경비원'));
    if (!txt) return '지원서 내용을 붙여넣으면 요약을 만들어 드립니다.';
    var years = 0; var ym = txt.match(/(\d{1,2})\s*년/); if (ym) years = Math.max(years, num(ym[1]));
    var ym2 = txt.match(/(\d{1,2})\s*개월/); if (ym2 && !years) years = Math.round(num(ym2[1]) / 12 * 10) / 10;
    var keys = AP_KEYS.filter(function (k) { return txt.indexOf(k) >= 0; });
    var times = AP_TIME.filter(function (k) { return txt.indexOf(k) >= 0; });
    var sents = txt.replace(/\n/g, ' ').split(/(?<=[.다요])\s+/).filter(function (s) { return s.trim().length > 5; });
    var first = (sents.slice(0, 2).join(' ') || txt).slice(0, 140);
    var out = [];
    out.push('[지원서 요약 — 로컬 텍스트 분석]');
    out.push('· 지원자: ' + name + ' / 지원 직무: ' + role);
    out.push('· 경력: ' + (years ? '약 ' + years + '년 (문서에 기재된 숫자 기준)' : '경력 기간 미기재 → 전화로 확인 필요'));
    out.push('· 자격·키워드: ' + (keys.length ? keys.join(', ') : '해당 키워드 없음'));
    out.push('· 가능 시간대: ' + (times.length ? times.join(', ') : '미기재 → 확인 질문 필요'));
    out.push('· 요약: ' + first);
    out.push('· 1차 확인 포인트: ' + (years ? '경력 기간·직전 근무처·퇴사 사유' : '경력 유무') + ' / ' + (times.length ? '가능 시간대 일치 여부' : '근무 가능 시간') + ' / 경비원은 신임교육 이수증·경력조회 동의 여부');
    return out.join('\n');
  }
  function apQuestions() {
    var role = String(F('ap.role', '경비원'));
    return JC_QS[role] || JC_QS['경비원'];
  }
  function apMessage(c) {
    return '안녕하세요 ' + c.name + '님, ' + (profile().company || '회사명') + '입니다.\n' + c.role + ' 채용 면접 일정을 안내드립니다.\n\n· 일시: ' + (c.slot || '(일시 협의)') + '\n· 장소: ' + (profile().address || '(회사 주소)') + '\n· 문의: ' + (profile().phone || '(연락처)') + '\n\n위 시간에 가능하신지 회신 부탁드립니다. 다른 시간이 필요하시면 말씀해 주세요.\n감사합니다.';
  }
  function modHr324() {
    var role = String(F('ap.role', '경비원'));
    var qs = apQuestions();
    var cands = L('candidates');
    var rows = cands.map(function (c) {
      var stc = c.status === '확정' ? 'emerald' : (c.status === '제안' ? 'gold' : (c.status === '불가' ? 'coral' : 'slate'));
      return '<tr><td class="merchant">' + esc(c.name) + '<div class="u-mut">' + esc(c.role) + ' · ' + esc(c.phone || '') + '</div></td>' +
        '<td><input class="u-inline-in" type="text" data-uledit="candidates|' + c.id + '|slot" value="' + esc(c.slot || '') + '" placeholder="2026-12-29 14:00"></td>' +
        '<td>' + tag(c.status, stc) + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="ap-msg" data-id="' + c.id + '">안내 문자</button> ' +
        '<button type="button" class="btn tiny ghost" data-ub="ap-status" data-id="' + c.id + '">상태 변경</button> ' +
        '<button type="button" class="btn tiny ghost" data-ub="del-cand" data-id="' + c.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="4"><div class="empty">면접 후보가 없습니다.</div></td></tr>';
    var msg = F('ap.msg', '');
    var inner =
      '<div class="u-two-col"><div>' +
      '<div class="mini-head">' + ic('doc', 'sm') + ' 지원서 붙여넣기 → 요약</div>' +
      '<div class="form-row">' + fld('지원자 이름', inp('ap.name', '', 'placeholder="예: 김지원"')) + fld('지원 직무', sel('ap.role', '경비원', ['경비원', '카페·매장', '사무·총무'])) + '</div>' +
      '<label class="field"><span>지원서 내용 붙여넣기</span>' + ta('ap.text', '', 'rows="4" placeholder="이력서·지원서 텍스트를 그대로 붙여넣으세요 (예: 경비원 경력 5년, 야간 가능, 경비 신임교육 이수)"') + '</label>' +
      '<div class="form-row" style="margin-top:8px"><button type="button" class="btn primary small" data-ub="ap-summary"><span class="btn-ic">' + ic('sparkle', 'sm') + '</span> 지원서 요약</button></div>' +
      '<pre class="u-pre">' + esc(F('ap.summary', '위에 지원서를 붙여넣고 [지원서 요약]을 누르세요.')) + '</pre>' +
      '<div class="mini-head" style="margin-top:12px">' + ic('mobile', 'sm') + ' 1차 전화 질문지 (' + esc(role) + ')</div>' +
      '<ol class="u-ol">' + qs.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol>' +
      '</div><div>' +
      '<div class="mini-head">' + ic('calendar', 'sm') + ' 면접 일정 조율</div>' +
      tbl(['후보者', '제안 일시 (수정 가능)', '상태', ''], rows) +
      '<div class="form-row" style="margin-top:10px">' + fld('이름', inp('cd.name', '')) + fld('직무', inp('cd.role', '경비원')) + fld('연락처', inp('cd.phone', '')) + fld('제안 일시', inp('cd.slot', '')) +
      '<button type="button" class="btn primary small" data-ub="add-cand"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 후보 추가</button></div>' +
      (msg ? '<div class="mini-head" style="margin-top:10px">' + ic('send', 'sm') + ' 면접 안내 문자 초안</div><pre class="u-pre">' + esc(msg) + '</pre>' +
        '<div class="form-row" style="margin-top:6px"><button type="button" class="btn ghost small" data-ub="ap-copy"><span class="btn-ic">' + ic('copy', 'sm') + '</span> 문자 복사</button></div>' : '') +
      '<p class="hint">경비업·카페처럼 반복 채용이 잦은 일은 지원서 요약 → 1차 전화 → 면접 일정 순서로 같은 화면에서 처리하세요. 문자는 앱이 보내지 않으니 복사해서 직접 발송합니다.</p>' +
      '</div></div>';
    return modCard('32-4', 'users', '지원서 요약 · 1차 전화 질문지 · 면접 일정 조율', '경비업·카페 반복 채용용 스크리닝 키트', inner);
  }
  UB['ap-summary'] = function () { V().fields['ap.summary'] = apSummarize(); save(); renderZone('hrplus'); toast('지원서 요약을 만들었습니다'); };
  UB['add-cand'] = function () {
    if (!F('cd.name', '').trim()) { toast('이름을 입력하세요'); return; }
    mut('면접 후보 추가', function () {
      L('candidates').push({ id: uid('c'), name: F('cd.name', '').trim(), role: F('cd.role', '경비원'), phone: F('cd.phone', ''), slot: F('cd.slot', ''), status: '제안', memo: '' });
      ['cd.name', 'cd.phone', 'cd.slot'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('hrplus');
  };
  UB['del-cand'] = function (el, id) { mut('면접 후보 삭제', function () { V().lists.candidates = L('candidates').filter(function (x) { return x.id !== id; }); }); renderZone('hrplus'); };
  UB['ap-msg'] = function (el, id) { var c = L('candidates').filter(function (x) { return x.id === id; })[0]; if (!c) return; V().fields['ap.msg'] = apMessage(c); save(); renderZone('hrplus'); };
  UB['ap-copy'] = function () { H.copyText(F('ap.msg', ''), '면접 안내 문자를 복사했습니다'); };
  UB['ap-status'] = function (el, id) {
    mut('면접 상태 변경', function () {
      var c = L('candidates').filter(function (x) { return x.id === id; })[0]; if (!c) return;
      var order = ['제안', '확정', '불가', '보류'];
      c.status = order[(order.indexOf(c.status) + 1) % order.length];
    });
    renderZone('hrplus');
  };

  /* ---- 33-1 영수증 전표 정리 · QR 출퇴근(로컬) · 전자근로계약 체크 · 홍보 템플릿 ---- */
  var ESIGN_CHECKS = ['전자문서로 작성·발송하고 근로자가 내용을 확인할 수 있게 함', '서면(전자문서 포함) 교부·보관', '근로기준법 제17조 필수 사항 포함', '본인 확인·전자서명 수단으로 서명', '근로자가 1부를 보관·열람할 수 있음', '내용 변경 시 서면 합의·재교부', '전자문서 보관·출력 가능', '개인정보 수집·이용 동의'];
  var PT_TYPES = ['신규 메뉴·서비스 오픈', '채용 공고', '이벤트·할인', '방문 감사·리뷰 요청'];
  function qrCells(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = (h * 16777619) >>> 0; }
    var out = [];
    for (var r = 0; r < 11; r++) {
      for (var c = 0; c < 11; c++) {
        h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
        var finder = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
        out.push(finder ? ((r === 1 || c === 1 || r === 7 || c === 7) && !(r === 1 && c === 1 && false) ? true : true) : (h % 100 < 48));
      }
    }
    return out;
  }
  function ptDraft() {
    var type = String(F('pt.type', PT_TYPES[0]));
    var biz = F('pt.biz', '') || profile().company || '우리 가게';
    var offer = F('pt.offer', '') || '(내용을 입력하세요)';
    var period = F('pt.period', '') || '이번 달 말까지';
    if (type === '채용 공고') return '[' + biz + ' 채용] ' + offer + '\n· 문의·지원: ' + (profile().phone || '(연락처)' ) + '\n· 4대보험 적용 · 근로계약서 서면 교부\n지금 함께할 동료를 기다립니다!';
    if (type === '이벤트·할인') return '[' + biz + ' 이벤트] ' + offer + '\n· 기간: ' + period + '\n· 문의: ' + (profile().phone || '(연락처)') + '\n많은 관심 부탁드립니다!';
    if (type === '방문 감사·리뷰 요청') return '[' + biz + '] 찾아 주셔서 감사합니다.\n' + offer + '\n방문 후기를 남겨 주시면 큰 힘이 됩니다. · 문의: ' + (profile().phone || '(연락처)');
    return '[' + biz + ' 새 소식] ' + offer + '\n· 오픈 기간: ' + period + '\n· 문의: ' + (profile().phone || '(연락처)') + '\n많이 찾아 주세요!';
  }
  function modHr331() {
    var active = H.getActiveEmployees();
    var empOpts = active.map(function (e) { return [e.id, e.name + ' · ' + (e.duty || '')]; });
    if (!empOpts.length) empOpts = [['', '직원 없음']];
    var today = todayYMD();
    var att = L('attendance').filter(function (a) { return a.date === today; });
    var attHtml = att.map(function (a) {
      return '<li><b>' + esc(a.name) + '</b> <span class="u-mut">' + esc(a.time) + '</span> ' + tag(a.type, a.type === '출근' ? 'emerald' : 'blue') + '</li>';
    }).join('') || '<li class="u-mut">오늘 기록이 없습니다.</li>';
    /* 오늘 근무시간 계산 */
    var hours = {};
    att.forEach(function (a) {
      if (!hours[a.name]) hours[a.name] = { in: '', out: '' };
      if (a.type === '출근' && !hours[a.name].in) hours[a.name].in = a.time;
      if (a.type === '퇴근') hours[a.name].out = a.time;
    });
    var hoursHtml = Object.keys(hours).map(function (n) {
      var h = hours[n], txt = '출근 전';
      if (h.in && h.out) { var p1 = h.in.split(':'), p2 = h.out.split(':'); var mins = (Number(p2[0]) * 60 + Number(p2[1])) - (Number(p1[0]) * 60 + Number(p1[1])); if (mins > 0) txt = (Math.round(mins / 6) / 10) + '시간'; }
      else if (h.in) txt = '근무 중 (' + h.in + ' 출근)';
      return '<li><b>' + esc(n) + '</b> — ' + esc(txt) + '</li>';
    }).join('');
    var cells = qrCells(today);
    var qrHtml = '<div class="u-qr" aria-hidden="true">' + cells.map(function (on) { return '<i class="' + (on ? 'on' : '') + '"></i>'; }).join('') + '</div>';
    var esigned = chkCount('esign', ESIGN_CHECKS.length);

    var inner =
      '<div class="u-two-col"><div>' +
      '<div class="mini-head">' + ic('receipt', 'sm') + ' 영수증 → 전표 정리 (법인카드 분류 탭으로 전송)</div>' +
      '<div class="form-grid u-form4">' + fld('사용처', inp('rc.merchant', '', 'placeholder="예: 가상문구"')) + fld('금액 (원)', numIn('rc.amount', '', 'min="0" step="1000"')) +
      fld('결제수단', sel('rc.kind', '카드', ['카드', '계좌', '현금'])) + fld('일자', dateIn('rc.date', today)) + '</div>' +
      '<div class="form-row"><button type="button" class="btn primary small" data-ub="add-rc-txn"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 분류해서 법인카드 내역에 추가</button>' +
      '<span class="u-mut">' + esc(F('rc.last', '아직 추가한 영수증이 없습니다')) + '</span></div>' +
      '<div class="mini-head" style="margin-top:14px">' + ic('mobile', 'sm') + ' QR 출퇴근 (로컬) — 오늘 ' + esc(today) + '</div>' +
      '<div class="u-qr-row">' + qrHtml + '<div class="u-qr-side"><p class="hint" style="margin:0"><b>로컬 출퇴근 코드</b> · SMB-' + esc(today.replace(/-/g, '')) + '<br>매장에 붙여 둔 코드 대신, 직원이 이 화면에서 이름을 고르고 <b>출근/퇴근</b>을 누르면 기록됩니다. (실제 카메라 QR 스캔·서버 인증 없음)</p>' +
      '<div class="form-row" style="margin-top:8px">' + fld('직원', sel('qr.emp', empOpts[0][0], empOpts)) +
      '<button type="button" class="btn primary small" data-ub="att-in">출근</button><button type="button" class="btn ghost small" data-ub="att-out">퇴근</button></div></div></div>' +
      '<ul class="u-log">' + attHtml + '</ul>' +
      (hoursHtml ? '<ul class="u-log">' + hoursHtml + '</ul>' : '') +
      '</div><div>' +
      '<div class="mini-head">' + ic('contract', 'sm') + ' 전자근로계약 체크 <span class="u-tag">' + esigned + ' / ' + ESIGN_CHECKS.length + '</span></div>' +
      meter(esigned, ESIGN_CHECKS.length) + chkGrid('esign', ESIGN_CHECKS) +
      '<div class="mini-head" style="margin-top:14px">' + ic('megaphone', 'sm') + ' 홍보 템플릿</div>' +
      '<div class="form-grid u-form4">' + fld('템플릿', sel('pt.type', PT_TYPES[0], PT_TYPES)) + fld('가게·회사 이름', inp('pt.biz', '', 'placeholder="비우면 회사 프로필 사용"')) +
      fld('내용 (소개·혜택)', inp('pt.offer', '', 'placeholder="예: 12월 신메뉴 수제 생강라떼 출시"')) + fld('기간', inp('pt.period', '이번 달 말까지')) + '</div>' +
      '<pre class="u-pre">' + esc(ptDraft()) + '</pre>' +
      '<div class="form-row" style="margin-top:6px"><button type="button" class="btn ghost small" data-ub="pt-copy"><span class="btn-ic">' + ic('copy', 'sm') + '</span> 홍보 문구 복사</button></div>' +
      '</div></div>';
    return modCard('33-1', 'store', '영수증 전표 정리 · QR 출퇴근(로컬) · 전자근로계약 체크 · 홍보 템플릿', '소상공인 매장 운영 올인원 키트', inner);
  }
  UB['add-rc-txn'] = function () {
    var m = F('rc.merchant', '').trim(), amt = num(F('rc.amount', ''));
    if (!m || !amt) { toast('사용처와 금액을 입력하세요'); return; }
    var cat = H.classify(m), acc = H.accountOf(cat);
    var d = F('rc.date', todayYMD()) || todayYMD();
    state().transactions.push({ id: uid('t'), date: d, time: new Date().toTimeString().slice(0, 5), merchant: m, amount: amt, kind: F('rc.kind', '카드'), category: cat === '미분류' ? '' : cat, memo: '' });
    V().fields['rc.last'] = '최근 추가: ' + m + ' ' + fmtN(amt) + '원 → ' + cat + ' / ' + acc;
    V().log.unshift({ t: Date.now(), label: '영수증 전표 추가 (' + m + ' ' + fmtN(amt) + '원)' });
    save(); if (H.renderExpenses) H.renderExpenses(); if (H.renderDashboard) H.renderDashboard();
    ['rc.merchant', 'rc.amount'].forEach(function (k) { V().fields[k] = ''; });
    renderZone('hrplus'); toast('법인카드 분류 탭에 전표를 추가했습니다 (' + cat + ')');
  };
  function state() { return st(); }
  function attMark(type) {
    var eid = F('qr.emp', '');
    var emp = H.empById(eid);
    var name = emp ? emp.name : (eid || '직원');
    var now = new Date();
    var d = todayYMD();
    mut('출퇴근 ' + type + ' 기록', function () {
      L('attendance').push({ id: uid('at'), name: name, date: d, time: pad2(now.getHours()) + ':' + pad2(now.getMinutes()), type: type });
    });
    renderZone('hrplus'); toast(name + ' ' + type + ' 기록');
  }
  UB['att-in'] = function () { attMark('출근'); };
  UB['att-out'] = function () { attMark('퇴근'); };
  UB['pt-copy'] = function () { H.copyText(ptDraft(), '홍보 문구를 복사했습니다'); };

  ZR['hrplus'] = function () {
    return '<div class="u-zone-intro">' + tag('v2.0 업그레이드', 'violet') + ' 근태·채용·홍보 모듈 4개 · 9-5 알바 주휴수당·승인 · 10-5 채용공고 코칭 · 32-4 지원서 요약·면접 조율 · 33-1 영수증 전표·QR 출퇴근·홍보 템플릿</div>' +
      modHr95() + modHr105() + modHr324() + modHr331();
  };
  /* ============================================================
     ZONE 4 — 법인행정 · 현장  (10-4 · 14-2 · 15-1 · 19-5)
     ============================================================ */

  /* ---- 10-4 법인 행정 월별 마감 캘린더 ---- */
  var CORP_PLAN = [
    { m: 1, items: [['세무', '부가세 2기 확정신고·납부 (1/25)'], ['세무', '12월분 원천세·4대보험 납부 (1/10)'], ['등기', '임원·주소 변동 시 2주 내 등기 확인'], ['주주명부', '주주명부 최신화(연초)'], ['지원사업', '올해 지원사업 공고 일정 확인']] },
    { m: 2, items: [['세무', '연말정산 원천징수이행상황신고 (2/10)'], ['근태', '1월 근태·연차 마감'], ['지원사업', '소상공인·고용 지원사업 공고 모니터링'], ['스톡옵션', '부여·행사 일정 점검']] },
    { m: 3, items: [['주총', '정기주주총회 (12월 결산 법인 — 3월 이내)'], ['주주명부', '주총 후 주주명부 작성·확정'], ['세무', '법인세 신고·납부 (3/31) · 지급명세서 (3/10)'], ['세무', '건강보험 보수총액 신고 (3/10)'], ['등기', '주총 결과(임원 변경) 등기 — 2주 내']] },
    { m: 4, items: [['세무', '부가세 1기 예정신고 (4/25) · 법인 지방소득세 (4/30)'], ['등기', '본점 이전 계획 시 2주 내 등기 확인'], ['스톡옵션', '행사 현황·세무 처리 점검']] },
    { m: 5, items: [['세무', '종합소득세 신고 (대표·개인사업자 — 5/31)'], ['근태', '연차 사용 촉진·잔여 점검'], ['지원사업', '상반기 지원사업 신청 일정 확인']] },
    { m: 6, items: [['근태', '상반기 근태·연차 정산'], ['지원사업', '지원사업 중간 점검·보고'], ['주주명부', '주식 변동(양도·증자) 확인']] },
    { m: 7, items: [['세무', '부가세 1기 확정신고 (7/25)'], ['세무', '원천세 반기납 해당 시 확인'], ['근태', '하반기 근무표·교대 편성']] },
    { m: 8, items: [['세무', '법인세 중간예납 (8/31)'], ['스톡옵션', '행사·소멸 일정 점검'], ['등기', '정관 변경 사항 확인']] },
    { m: 9, items: [['지원사업', '하반기 지원사업 공고 확인'], ['근태', '하반기 연차 계획'], ['주주명부', '주주 변동 확인']] },
    { m: 10, items: [['세무', '부가세 2기 예정신고 (10/25)'], ['세무', '법인카드·경비 증빙 점검'], ['등기', '등기부 변동사항 열람 확인']] },
    { m: 11, items: [['세무', '연말정산 사전 준비(서류 안내)'], ['스톡옵션', '소멸·행사 마감 점검'], ['근태', '연차 잔여·연차수당 점검']] },
    { m: 12, items: [['세무', '결산 준비(재고·미지급·감가상각)'], ['주총', '이사회·주총 안건 정리'], ['지원사업', '다음 연도 예산·지원사업 계획']] }
  ];
  var CORP_CATS = ['등기', '주총', '주주명부', '스톡옵션', '근태', '지원사업', '세무', '기타'];
  function modCorp104() {
    var yr = Number(todayYMD().slice(0, 4));
    var curM = Number(todayYMD().slice(5, 7));
    var tot = 0, done = 0;
    var html = CORP_PLAN.map(function (p) {
      var rows = p.items.map(function (it, i) {
        var k = 'corp:' + yr + ':' + p.m + ':' + i;
        tot++;
        if (CK(k)) done++;
        return '<label class="check u-chk u-chk-row"><input type="checkbox" data-uchk="' + esc(k) + '"' + (CK(k) ? ' checked' : '') + '><span><b>' + esc(it[1]) + '</b></span>' + tag(it[0], 'blue') + '</label>';
      }).join('');
      var custom = L('corpCustom').filter(function (c) { return Number(c.month) === p.m; }).map(function (c) {
        var k = 'corp:' + yr + ':' + p.m + ':c:' + c.id;
        tot++; if (CK(k)) done++;
        return '<label class="check u-chk u-chk-row"><input type="checkbox" data-uchk="' + esc(k) + '"' + (CK(k) ? ' checked' : '') + '><span><b>' + esc(c.title) + '</b></span>' + tag(c.cat, 'violet') +
          ' <button type="button" class="btn tiny ghost" data-ub="del-corp" data-id="' + c.id + '">' + ic('trash', 'sm') + '</button></label>';
      }).join('');
      return '<div class="u-month' + (p.m === curM ? ' now' : '') + '"><div class="u-month-h"><b>' + p.m + '월</b>' + (p.m === curM ? tag('이번 달', 'coral') : '') + '</div>' + rows + custom + '</div>';
    }).join('');

    var inner =
      '<div class="u-pill-row" style="margin-bottom:10px">' + tag('연간 항목 ' + tot + '개', 'blue') + tag('완료 ' + done + '개', 'emerald') + tag('법인 행정 = 등기·주총·주주명부·스톡옵션·근태·지원사업', 'violet') + '</div>' +
      meter(done, tot) +
      '<div class="u-months" style="margin-top:12px">' + html + '</div>' +
      '<div class="form-row" style="margin-top:10px">' + fld('월', sel('cp.month', String(curM), CORP_PLAN.map(function (p) { return [String(p.m), p.m + '월']; }))) +
      fld('구분', sel('cp.cat', '등기', CORP_CATS)) + fld('할 일', inp('cp.title', '', 'placeholder="예: 정관 개정 등기"')) +
      '<button type="button" class="btn primary small" data-ub="add-corp"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 내 일정 추가</button></div>' +
      '<p class="hint">월별 항목은 12월 결산 법인·일반적인 소기업 기준의 <b>참고 캘린더</b>입니다. 등기 기한·주총 시기·신고 일정은 회사 형태와 결산월에 따라 다르므로 등기사무소·세무사와 확인하세요.</p>';
    return modCard('10-4', 'building2', '법인 행정 월별 마감 캘린더 (등기·주총·주주명부·스톡옵션·근태·지원사업)', '1~12월 법인 행정·세무 마감 체크 캘린더', inner);
  }
  UB['add-corp'] = function () {
    if (!F('cp.title', '').trim()) { toast('할 일을 입력하세요'); return; }
    mut('법인 행정 일정 추가', function () {
      L('corpCustom').push({ id: uid('cp'), month: Number(F('cp.month', todayYMD().slice(5, 7))), cat: F('cp.cat', '기타'), title: F('cp.title', '').trim() });
      V().fields['cp.title'] = '';
    });
    renderZone('corpadmin'); toast('법인 행정 일정을 추가했습니다');
  };
  UB['del-corp'] = function (el, id) { mut('법인 행정 일정 삭제', function () { V().lists.corpCustom = L('corpCustom').filter(function (x) { return x.id !== id; }); }); renderZone('corpadmin'); };

  /* ---- 14-2 경비원 교대·결원 대체 배치 스케줄러 ---- */
  function next7() {
    var out = [], t = todayYMD();
    for (var i = 0; i < 7; i++) { var d = addDays(t, i); out.push({ date: d, dow: weekdayKR(d) }); }
    return out;
  }
  function schedDefault(date, slot) {
    var gs = H.getGuards();
    if (!gs.length) return '';
    var dayG = gs.filter(function (g) { return String(g.shift || '').indexOf('주간') >= 0; });
    var nightG = gs.filter(function (g) { return String(g.shift || '').indexOf('야간') >= 0; });
    if (slot === 'day') return (dayG[0] || gs[0]).id;
    return (nightG[0] || gs[Math.min(1, gs.length - 1)]).id;
  }
  function modCorp142() {
    var gs = H.getGuards();
    var gOpts = [['', '— 미배정 —'], ['__off', '⚠ 결원']].concat(gs.map(function (g) { return [g.id, g.name + ' (' + (g.shift || '교대 미지정') + ')']; }));
    var days = next7();
    var emptySlots = 0, offSlots = 0;
    var rows = days.map(function (d) {
      var dk = 'sched.' + d.date + '.day', nk = 'sched.' + d.date + '.night';
      var dv = String(F(dk, schedDefault(d.date, 'day')));
      var nv = String(F(nk, schedDefault(d.date, 'night')));
      if (dv === '__off') offSlots++; else if (!dv) emptySlots++;
      if (nv === '__off') offSlots++; else if (!nv) emptySlots++;
      var daySel = '<select data-uf="' + dk + '">' + gOpts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === dv ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
      var nightSel = '<select data-uf="' + nk + '">' + gOpts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === nv ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
      var fixBtns = '';
      if (dv === '__off') fixBtns += '<button type="button" class="btn tiny gold" data-ub="sched-fix" data-id="' + d.date + '|day">주간 대체 제안</button> ';
      if (nv === '__off') fixBtns += '<button type="button" class="btn tiny gold" data-ub="sched-fix" data-id="' + d.date + '|night">야간 대체 제안</button> ';
      return '<tr class="' + ((dv === '__off' || nv === '__off') ? 'row-urgent' : '') + '"><td class="date-cell">' + esc(d.date.slice(5)) + ' (' + d.dow + ')</td>' +
        '<td>' + daySel + '</td><td>' + nightSel + '</td><td>' + (fixBtns || '<span class="u-mut">—</span>') + '</td></tr>';
    }).join('');
    var lastFix = F('sched.lastFix', '');

    var inner =
      '<div class="u-pill-row" style="margin-bottom:10px">' + tag('다음 7일 편성', 'blue') + tag('결원 ' + offSlots + '슬롯', offSlots ? 'coral' : 'emerald') + tag('미배정 ' + emptySlots + '슬롯', emptySlots ? 'gold' : 'emerald') + tag('가용 경비원 ' + gs.length + '명', 'violet') + '</div>' +
      tbl(['날짜', '주간조 (06~18)', '야간조 (18~06)', '결원 대체'], rows) +
      (lastFix ? '<div class="u-info" style="margin-top:8px">' + esc(lastFix) + '</div>' : '') +
      '<div class="u-info" style="margin-top:10px"><b>' + ic('shield', 'sm') + ' 경찰서 배치신고 연계 체크</b><br>· 20일 이상 배치·연장 → 배치 후 <b>7일 이내</b> 배치신고 (별지 제15호)<br>· 특수경비원·집단민원 우려 → <b>배치 전까지</b> 신고 (+ 별도 병력신고)<br>· 배치폐지 → 폐지한 날부터 7일 이내<br> · 대체 근무가 20일 이상 이어지면 신규 배치로 보고 배치신고 대상인지 확인하세요. ' +
      '<button type="button" class="btn tiny ghost" data-tabjump="security">경비업·경찰서 탭에서 대장 확인</button></div>' +
      '<p class="hint">근무표는 이 화면에서 대표가 직접 바꿉니다(로컬 저장). 결원이 생기면 해당 슬롯을 [⚠ 결원]으로 바꾸고 [대체 제안]을 눌러 같은 날 근무하지 않는 경비원 중 1명을 자동 제안받으세요. 실제 배치신고는 경찰민원24에서 직접 하세요.</p>';
    return modCard('14-2', 'shield', '경비원 교대 · 결원 대체 배치 스케줄러', '주간·야간 교대표 + 결원 시 대체 인력 제안 + 배치신고 연계 체크', inner);
  }
  UB['sched-fix'] = function (el, id) {
    var parts = String(id).split('|'); var date = parts[0], slot = parts[1];
    var gs = H.getGuards();
    var dk = 'sched.' + date + '.day', nk = 'sched.' + date + '.night';
    var dayId = String(F(dk, schedDefault(date, 'day'))), nightId = String(F(nk, schedDefault(date, 'night')));
    var busy = [dayId, nightId];
    var cands = gs.filter(function (g) { return busy.indexOf(g.id) < 0; });
    if (!cands.length) { toast('같은 날 대체 가능한 경비원이 없습니다 — 다른 날 인력과 교대를 검토하세요'); return; }
    var prefer = cands.filter(function (g) { return String(g.shift || '').indexOf(slot === 'day' ? '주간' : '야간') >= 0; })[0] || cands[0];
    mut('결원 대체 배치', function () {
      V().fields['sched.' + date + '.' + slot] = prefer.id;
      V().fields['sched.lastFix'] = date + ' ' + (slot === 'day' ? '주간조' : '야간조') + ' 결원 → ' + prefer.name + '(으)로 대체 배치 제안·적용. 같은 날 ' + (busy.filter(function (b) { return b && b !== '__off'; }).length) + '개 슬롯 근무 중 · 20일 이상 이어지면 경찰서 배치신고(7일 이내) 확인.';
    });
    renderZone('corpadmin'); toast(prefer.name + '님을 대체 배치했습니다');
  };

  /* ---- 15-1 현장 음성+사진 → 점검일지 · 견적 · 증빙 PDF ---- */
  var FL_CHECKS = ['출입문·시건 상태', 'CCTV·녹화 상태', '소화기·비상구 확보', '조명·전원 상태', '주차장·차량 이상', '낙하물·적치물', '배관·누수·결로', '방범·배회자 특이사항'];
  function quoteTotals() {
    var qs = L('quotes'), sum = 0;
    qs.forEach(function (q) { sum += num(q.qty) * num(q.price); });
    var vat = Math.round(sum * 0.1);
    return { supply: sum, vat: vat, total: sum + vat };
  }
  function flLogDoc() {
    var site = F('fl.site', ''), who = F('fl.who', ''), date = F('fl.date', todayYMD()), note = F('fl.note', '');
    var chk = '';
    FL_CHECKS.forEach(function (c, i) { chk += '<li>' + (CK('flchk:' + i) ? '☑' : '☐') + ' ' + esc(c) + '</li>'; });
    var q = quoteTotals();
    return '<h1>현장 점검일지</h1><div class="a4-sub">경비 순찰 · 시설관리 현장 기록</div>' + a4HeadHtml() +
      '<table><tbody><tr><th style="width:22%">현장명</th><td>' + esc(site || '—') + '</td><th style="width:18%">점검자</th><td>' + esc(who || '—') + '</td></tr>' +
      '<tr><th>점검일</th><td>' + esc(date || '—') + ' (' + weekdayKR(date) + ')</td><th>연락처</th><td>' + esc(profile().phone || '—') + '</td></tr></tbody></table>' +
      '<h2>점검 항목</h2><ul class="a4-check">' + chk + '</ul>' +
      '<h2>특이사항 · 음성 메모</h2><div class="a4-box">' + (esc(note || '특이사항 없음').replace(/\n/g, '<br>')) + '</div>' +
      (q.supply ? '<h2>보수 견적 요약</h2><table><thead><tr><th>품목</th><th class="num">수량</th><th class="num">단가</th><th class="num">금액</th></tr></thead><tbody>' +
        L('quotes').map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td class="num">' + fmtN(x.qty) + '</td><td class="num">' + fmtN(x.price) + '</td><td class="num">' + fmtN(num(x.qty) * num(x.price)) + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td colspan="3">합계 (부가세 별도)</td><td class="num">' + fmtN(q.supply) + '</td></tr></tfoot></table>' : '') +
      (PHOTO.fl ? '<h2>현장 사진</h2><img src="' + PHOTO.fl + '" alt="현장 사진" style="max-width:100%;border:1px solid #c9d2e3;border-radius:4px">' : '') +
      '<div class="a4-sign">' + esc(date || todayYMD()) + '<br>점검자 ' + esc(who || '') + ' (서명) &nbsp;&nbsp; 확인자 ' + esc(profile().owner || '') + ' (서명)</div>' +
      a4Note('※ 본 점검일지는 로컬 입력(음성 메모·사진·체크리스트)으로 만든 참고 문서입니다. 실제 조치·견적은 담당자 확인 후 확정하세요.');
  }
  function quoteDoc() {
    var q = quoteTotals();
    return '<h1>견적서</h1><div class="a4-sub">현장 보수·시설관리 견적 (참고)</div>' + a4HeadHtml() +
      '<table><tbody><tr><th style="width:22%">현장</th><td>' + esc(F('fl.site', '—')) + '</td><th style="width:18%">작성일</th><td>' + todayYMD() + '</td></tr></tbody></table>' +
      '<table><thead><tr><th>품목</th><th class="num">수량</th><th class="num">단가</th><th class="num">금액</th></tr></thead><tbody>' +
      (L('quotes').map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td class="num">' + fmtN(x.qty) + '</td><td class="num">' + fmtN(x.price) + '</td><td class="num">' + fmtN(num(x.qty) * num(x.price)) + '</td></tr>'; }).join('') || '<tr><td colspan="4">품목이 없습니다.</td></tr>') +
      '</tbody><tfoot><tr><td colspan="3">공급가액</td><td class="num">' + fmtN(q.supply) + '</td></tr><tr><td colspan="3">부가세 (10%)</td><td class="num">' + fmtN(q.vat) + '</td></tr><tr><td colspan="3">합계</td><td class="num">' + fmtN(q.total) + '</td></tr></tfoot></table>' +
      '<div class="a4-box">비고: ' + esc(F('fl.note', '').slice(0, 200) || '—') + '</div>' +
      '<div class="a4-sign">' + esc(profile().company || '') + ' 대표 ' + esc(profile().owner || '') + ' (서명)</div>' +
      a4Note('※ 참고 견적서입니다. 부가세율·단가는 실제 계약 조건에 맞게 확인하세요.');
  }
  function modCorp151() {
    var q = quoteTotals();
    var chkDone = chkCount('flchk', FL_CHECKS.length);
    var qRows = L('quotes').map(function (x) {
      return '<tr><td>' + esc(x.name) + '</td><td class="num">' + fmtN(x.qty) + '</td><td>' + esc(x.unit || '') + '</td><td class="num">' + fmtN(x.price) + '</td><td class="num">' + fmtN(num(x.qty) * num(x.price)) + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="del-quote" data-id="' + x.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="6"><div class="empty">견적 품목이 없습니다.</div></td></tr>';
    var logs = L('fieldLogs').slice().reverse().map(function (l) {
      return '<tr><td class="date-cell">' + esc(l.date) + '</td><td class="merchant">' + esc(l.site) + '</td><td>' + esc(l.who) + '</td><td>' + esc(l.chk) + '</td><td class="num">' + fmtN(l.quote) + '</td><td class="u-mut">' + esc(l.note.slice(0, 40)) + '</td></tr>';
    }).join('');

    var inner =
      '<div class="form-grid u-form5">' +
      fld('현장명', inp('fl.site', '가상타워 지하주차장')) + fld('점검자', inp('fl.who', '이영호')) + fld('점검일', dateIn('fl.date', todayYMD())) +
      '</div>' +
      '<label class="field"><span>현장 음성·메모 (특이사항)</span>' + ta('fl.note', '', 'rows="3" placeholder="예: 지하 2층 비상구 유도등 2개 소등, CCTV 3번 카메라 녹화 정상. 3번 출입문 시건 불량 의심."') + '</label>' +
      '<div class="form-row" style="margin-top:6px">' +
      '<button type="button" class="btn ghost small" data-ub="fl-voice"><span class="btn-ic">' + ic('mic', 'sm') + '</span> 음성 받아쓰기</button>' +
      '<label class="btn ghost small file-btn"><span class="btn-ic">' + ic('upload', 'sm') + '</span> 사진 첨부 (자동 축소)<input type="file" id="uzFlPhoto" accept="image/*"></label>' +
      (PHOTO.fl ? '<button type="button" class="btn ghost small" data-ub="fl-photo-clear">사진 지우기</button>' : '') +
      '<span class="u-mut">' + (PHOTO.fl ? '사진 첨부됨 — 인쇄·PDF에 포함됩니다 (화면을 닫으면 사라짐 · 새로고침 시 초기화)' : '사진은 브라우저 안에서만 미리보기 · 인쇄 PDF에 포함') + '</span>' +
      '</div>' +
      (PHOTO.fl ? '<img class="u-photo" id="uzFlPhotoPrev" src="' + PHOTO.fl + '" alt="첨부한 현장 사진">' : '<div id="uzFlPhotoPrev"></div>') +
      '<div class="u-two-col" style="margin-top:12px"><div>' +
      '<div class="mini-head">' + ic('clipboard', 'sm') + ' 점검 항목 <span class="u-tag">' + chkDone + ' / ' + FL_CHECKS.length + '</span></div>' + chkGrid('flchk', FL_CHECKS) +
      '<div class="mini-head" style="margin-top:10px">' + ic('scales', 'sm') + ' 보수 견적 입력</div>' +
      tbl(['품목', '수량', '', '단가', '금액', ''], qRows) +
      '<div class="form-row" style="margin-top:8px">' + fld('품목', inp('ql.name', '', 'placeholder="예: CCTV 렌즈 교체"')) + fld('수량', numIn('ql.qty', '1', 'min="0" step="1"')) +
      fld('단위', inp('ql.unit', 'EA')) + fld('단가', numIn('ql.price', '', 'min="0" step="1000"')) +
      '<button type="button" class="btn primary small" data-ub="add-quote"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 품목 추가</button></div>' +
      '<div class="u-pill-row">' + tag('공급가액 ' + fmtN(q.supply) + '원', 'blue') + tag('부가세 ' + fmtN(q.vat) + '원', 'gold') + tag('합계 ' + fmtN(q.total) + '원', 'emerald') + '</div>' +
      '</div><div>' +
      '<div class="mini-head">' + ic('print', 'sm') + ' 출력 · 저장</div>' +
      '<div class="form-row"><button type="button" class="btn primary small" data-ub="fl-log-print"><span class="btn-ic">' + ic('print', 'sm') + '</span> 점검일지 A4 인쇄/PDF</button>' +
      '<button type="button" class="btn ghost small" data-ub="fl-quote-print"><span class="btn-ic">' + ic('print', 'sm') + '</span> 견적서 A4 인쇄/PDF</button>' +
      '<button type="button" class="btn ghost small" data-ub="fl-save"><span class="btn-ic">' + ic('save', 'sm') + '</span> 일지 저장</button></div>' +
      '<div class="mini-head" style="margin-top:10px">' + ic('folder', 'sm') + ' 저장된 현장 점검일지 (' + L('fieldLogs').length + '건)</div>' +
      (L('fieldLogs').length ? tbl(['일자', '현장', '점검자', '점검', '견적 합계', '특이사항'], logs) : '<div class="u-info">아직 저장된 점검일지가 없습니다. [일지 저장]으로 기록을 남겨 두면 현장 증빙으로 쓸 수 있습니다.</div>') +
      '<p class="hint"><b>음성 받아쓰기</b>는 브라우저가 음성 인식을 지원하는 경우(Chrome 등)에만 동작합니다. 지원되지 않으면 아래 메모에 직접 입력하세요. A4 인쇄 창에서 “PDF로 저장”을 고르면 증빙 PDF가 됩니다.</p>' +
      '</div></div>';
    return modCard('15-1', 'pen', '현장 음성+사진 → 점검일지 · 견적 · 증빙 PDF', '경비 순찰·시설관리: 음성 메모·사진 첨부 → 일지·견적서 A4/PDF', inner);
  }
  UB['add-quote'] = function () {
    if (!F('ql.name', '').trim() || !num(F('ql.price', ''))) { toast('품목과 단가를 입력하세요'); return; }
    mut('견적 품목 추가', function () {
      L('quotes').push({ id: uid('q'), name: F('ql.name', '').trim(), qty: num(F('ql.qty', '1')) || 1, unit: F('ql.unit', 'EA') || 'EA', price: num(F('ql.price', '')) });
      ['ql.name', 'ql.price'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('corpadmin');
  };
  UB['del-quote'] = function (el, id) { mut('견적 품목 삭제', function () { V().lists.quotes = L('quotes').filter(function (x) { return x.id !== id; }); }); renderZone('corpadmin'); };
  UB['fl-voice'] = function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('이 브라우저는 음성 받아쓰기를 지원하지 않습니다 — 메모에 직접 입력하세요'); return; }
    var rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 1;
    toast('음성 받아쓰기를 시작합니다 — 말씀하세요 (브라우저가 마이크 권한을 물을 수 있습니다)');
    rec.onresult = function (ev) {
      var txt = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      V().fields['fl.note'] = (F('fl.note', '') ? F('fl.note', '') + ' ' : '') + txt;
      save(); renderZone('corpadmin'); toast('음성 메모를 받아썼습니다');
    };
    rec.onerror = function (ev) { toast('음성 인식 오류(' + (ev.error || '') + ') — 메모에 직접 입력하세요'); };
    try { rec.start(); } catch (e) { toast('음성 인식을 시작할 수 없습니다 — 메모에 직접 입력하세요'); }
  };
  UB['fl-photo-clear'] = function () { PHOTO.fl = ''; renderZone('corpadmin'); };
  UB['fl-save'] = function () {
    mut('현장 점검일지 저장', function () {
      L('fieldLogs').push({ id: uid('fl'), date: F('fl.date', todayYMD()), site: F('fl.site', '현장'), who: F('fl.who', ''), note: F('fl.note', ''), chk: chkCount('flchk', FL_CHECKS.length) + '/' + FL_CHECKS.length, quote: quoteTotals().total });
    });
    renderZone('corpadmin'); toast('현장 점검일지를 저장했습니다');
  };
  UB['fl-log-print'] = function () { H.printDoc('현장 점검일지', flLogDoc()); };
  UB['fl-quote-print'] = function () { H.printDoc('견적서', quoteDoc()); };

  /* ---- 19-5 현장 안전·점검 체크리스트(지게차·작업자·장비) · 승인 기록부 ---- */
  var SAFE_FORK = ['운전자 자격·교육 이수 확인', '운전 전 일상점검표 작성', '안전벨트·헤드가드 확인', '적재 하중·화물 고정 상태', '시야 확보(후진·거울·경고음)', '주행 속도·통행로 준수'];
  var SAFE_WORK = ['안전모·안전화·보호구 착용', '작업 전 안전교육·위험요인 공유(TBM)', '2인 1조 작업·신호수 배치', '건강 상태·컨디션 확인', '추락·끼임 위험 구역 출입 통제', '비상연락처·대피로 확인'];
  var SAFE_EQ = ['정기검사·안전인증 유효기간', '방호장치·비상정지 작동', '전원 차단·잠금(LOTO)', '유압·윤활·누유 점검', '작업등·조명·배선 상태', '소화기·비상구 확보'];
  function modCorp195() {
    var d1 = chkCount('sf:fork', SAFE_FORK.length), d2 = chkCount('sf:work', SAFE_WORK.length), d3 = chkCount('sf:eq', SAFE_EQ.length);
    var totDone = d1 + d2 + d3, totAll = SAFE_FORK.length + SAFE_WORK.length + SAFE_EQ.length;
    var logs = L('safetyLog').slice().reverse().map(function (l) {
      var stc = l.status === '승인' ? 'emerald' : (l.status === '반려' ? 'coral' : 'gold');
      return '<tr><td class="date-cell">' + esc(l.date) + '</td><td class="merchant">' + esc(l.place) + '</td><td>' + esc(l.who) + '</td><td>' + esc(l.chk) + '</td><td>' + tag(l.status, stc) + (l.approvedAt ? '<div class="u-mut">' + esc(l.approvedAt) + '</div>' : '') + '</td>' +
        '<td>' + (l.status === '승인 대기' ? '<button type="button" class="btn tiny primary" data-ub="sf-approve" data-id="' + l.id + '">승인</button> <button type="button" class="btn tiny ghost" data-ub="sf-reject" data-id="' + l.id + '">반려</button>' : '<span class="u-mut">처리 완료</span>') + '</td></tr>';
    }).join('');

    var inner =
      '<div class="form-grid u-form4">' + fld('작업 장소', inp('sf.place', '가상물류센터 하역장')) + fld('점검일', dateIn('sf.date', todayYMD())) + fld('점검·담당자', inp('sf.who', '이영호')) + fld('메모', inp('sf.memo', '')) + '</div>' +
      '<div class="u-three-col">' +
      '<div><div class="mini-head">' + ic('truck', 'sm') + ' 지게차 <span class="u-tag">' + d1 + '/' + SAFE_FORK.length + '</span></div>' + chkGrid('sf:fork', SAFE_FORK) + '</div>' +
      '<div><div class="mini-head">' + ic('users', 'sm') + ' 작업자 <span class="u-tag">' + d2 + '/' + SAFE_WORK.length + '</span></div>' + chkGrid('sf:work', SAFE_WORK) + '</div>' +
      '<div><div class="mini-head">' + ic('gear', 'sm') + ' 장비 <span class="u-tag">' + d3 + '/' + SAFE_EQ.length + '</span></div>' + chkGrid('sf:eq', SAFE_EQ) + '</div>' +
      '</div>' +
      '<div class="form-row" style="margin-top:10px"><button type="button" class="btn primary" data-ub="sf-request"><span class="btn-ic">' + ic('send', 'sm') + '</span> 점검 결과 승인 요청</button>' +
      '<span class="u-mut">' + totDone + ' / ' + totAll + ' 항목 체크 — 승인 요청 시 항목 수·메모가 기록부에 남습니다</span></div>' +
      '<div class="mini-head" style="margin-top:14px">' + ic('clipboard', 'sm') + ' 승인 기록부 (' + L('safetyLog').length + '건)</div>' +
      (L('safetyLog').length ? tbl(['일자', '장소', '담당', '체크', '상태', ''], logs) : '<div class="u-info">아직 기록이 없습니다. 체크 후 [승인 요청]을 누르면 사람 승인 대기 기록이 남습니다.</div>') +
      '<p class="hint">데이터 변경 전 <b>사람 승인</b>을 남기는 방식입니다 — 승인 버튼은 화면에서 누르는 <b>로컬 기록</b>이며, 외부 결재 시스템·전자서명과 연결되지 않습니다.</p>';
    return modCard('19-5', 'shieldCheck', '현장 안전·점검 체크리스트 (지게차·작업자·장비) · 승인 기록부', '현장 안전 18항목 점검 + 승인 이력 기록', inner);
  }
  UB['sf-request'] = function () {
    var d1 = chkCount('sf:fork', SAFE_FORK.length), d2 = chkCount('sf:work', SAFE_WORK.length), d3 = chkCount('sf:eq', SAFE_EQ.length);
    mut('현장 안전 점검 승인 요청', function () {
      L('safetyLog').push({ id: uid('sf'), date: F('sf.date', todayYMD()), place: F('sf.place', '현장'), who: F('sf.who', ''), chk: (d1 + d2 + d3) + ' / ' + (SAFE_FORK.length + SAFE_WORK.length + SAFE_EQ.length), status: '승인 대기', approvedAt: '', memo: F('sf.memo', '') });
    });
    renderZone('corpadmin'); toast('승인 요청을 기록했습니다');
  };
  UB['sf-approve'] = function (el, id) {
    mut('현장 안전 점검 승인', function () { var l = L('safetyLog').filter(function (x) { return x.id === id; })[0]; if (l) { l.status = '승인'; l.approvedAt = todayYMD() + ' ' + new Date().toTimeString().slice(0, 5) + ' 승인'; } });
    renderZone('corpadmin'); toast('승인 처리했습니다');
  };
  UB['sf-reject'] = function (el, id) { mut('현장 안전 점검 반려', function () { var l = L('safetyLog').filter(function (x) { return x.id === id; })[0]; if (l) { l.status = '반려'; l.approvedAt = ''; } }); renderZone('corpadmin'); };

  ZR['corpadmin'] = function () {
    return '<div class="u-zone-intro">' + tag('v2.0 업그레이드', 'violet') + ' 법인행정·현장 모듈 4개 · 10-4 법인 행정 캘린더 · 14-2 경비원 교대·결원 대체 · 15-1 현장 음성+사진 점검일지 · 19-5 현장 안전 체크·승인 기록부</div>' +
      modCorp104() + modCorp142() + modCorp151() + modCorp195();
  };
  /* ============================================================
     ZONE 5 — 영수증·경리마감  (15-2 · 15-4)
     ============================================================ */
  var CUR_LIST = ['KRW', 'USD', 'JPY', 'EUR', 'CNY'];
  var CUR_FX_DEF = { KRW: '1', USD: '1380', JPY: '9.2', EUR: '1500', CNY: '190' };
  var CUR_SYM = { KRW: '원', USD: '$', JPY: '¥', EUR: '€', CNY: '¥' };

  /* ---- 15-2 영수증 사진 → 경비 분류 · 세금계산서 대조 · 다통화 · CSV 마감 ---- */
  function modRc152() {
    var cur = String(F('rs.cur', 'KRW'));
    var fx = FN('rs.fx_' + cur, CUR_FX_DEF[cur] || 1);
    var list = L('receipts');
    var krwTot = 0; var byCur = {}, byCat = {};
    list.forEach(function (r) {
      krwTot += num(r.krw === undefined ? num(r.amount) * num(r.fx || 1) : r.krw);
      byCur[r.cur || 'KRW'] = (byCur[r.cur || 'KRW'] || 0) + num(r.amount);
      byCat[r.cat || '미분류'] = (byCat[r.cat || '미분류'] || 0) + num(r.krw);
    });
    var rows = list.slice().reverse().map(function (r) {
      var krw = num(r.krw === undefined ? num(r.amount) * num(r.fx || 1) : r.krw);
      return '<tr><td class="date-cell">' + esc(r.date) + '</td><td class="merchant">' + esc(r.merchant) + (r.memo ? '<div class="u-mut">' + esc(r.memo) + '</div>' : '') + '</td>' +
        '<td class="num">' + (r.cur || 'KRW').replace('KRW', '') + ' ' + fmtN(r.amount) + '</td><td class="num">' + (r.cur && r.cur !== 'KRW' ? fmtN(r.fx) + '원' : '—') + '</td>' +
        '<td class="num"><b>' + fmtN(krw) + '</b></td><td>' + tag(r.cat || '미분류', r.cat === '미분류' ? 'coral' : 'blue') + '</td><td class="u-mut">' + esc(r.account || '') + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="del-rc" data-id="' + r.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="8"><div class="empty">등록된 영수증이 없습니다.</div></td></tr>';

    /* 세금계산서 대조 */
    var invs = L('taxinv');
    var invRows = invs.map(function (v) {
      var sum = list.filter(function (r) { return String(r.merchant).indexOf(v.vendor) >= 0 || String(v.vendor).indexOf(String(r.merchant)) >= 0; }).reduce(function (a, r) { return a + num(r.krw === undefined ? num(r.amount) * num(r.fx || 1) : r.krw); }, 0);
      var diff = sum - num(v.total);
      var stt = sum === 0 ? ['자료 없음', 'slate'] : (diff === 0 ? ['일치', 'emerald'] : ['차이 ' + (diff > 0 ? '+' : '') + fmtN(diff) + '원', 'coral']);
      return '<tr class="' + (stt[1] === 'coral' ? 'row-warn' : '') + '"><td class="date-cell">' + esc(v.date) + '</td><td class="merchant">' + esc(v.vendor) + '</td>' +
        '<td class="num">' + fmtN(v.supply) + '</td><td class="num">' + fmtN(v.vat) + '</td><td class="num">' + fmtN(v.total) + '</td><td class="num">' + fmtN(sum) + '</td><td>' + tag(stt[0], stt[1]) + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="del-inv" data-id="' + v.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="8"><div class="empty">등록된 세금계산서가 없습니다.</div></td></tr>';

    var curPills = Object.keys(byCur).map(function (c) { return tag(c + ' ' + fmtN(byCur[c]), 'blue'); }).join('');
    var catPills = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; }).slice(0, 5).map(function (c) { return tag(c + ' ' + fmtN(byCat[c]) + '원', 'gold'); }).join('');

    var inner =
      '<div class="form-grid u-form5">' +
      fld('일자', dateIn('rs.date', todayYMD())) + fld('사용처', inp('rs.merchant', '', 'placeholder="예: 가상호텔 접대 (USD)"')) +
      fld('금액', numIn('rs.amount', '', 'min="0" step="0.01"')) + fld('통화', sel('rs.cur', 'KRW', CUR_LIST)) +
      fld('환율 (1 ' + esc(cur) + ' = ? 원)', numIn('rs.fx_' + cur, CUR_FX_DEF[cur] || 1, 'min="0" step="0.01"')) +
      fld('메모', inp('rs.memo', '')) +
      '</div>' +
      '<div class="form-row">' +
      '<label class="btn ghost small file-btn"><span class="btn-ic">' + ic('upload', 'sm') + '</span> 영수증 사진 첨부<input type="file" id="uzRcPhoto" accept="image/*"></label>' +
      (PHOTO.rc ? '<button type="button" class="btn ghost small" data-ub="rc-photo-clear">사진 지우기</button>' : '') +
      '<button type="button" class="btn primary small" data-ub="add-rc"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 영수증 추가 (자동 분류)</button>' +
      '<button type="button" class="btn ghost small" data-ub="rc-csv"><span class="btn-ic">' + ic('download', 'sm') + '</span> CSV 마감 내려받기</button>' +
      '<span class="u-mut">' + (PHOTO.rc ? '사진 첨부됨 (화면 닫으면 사라짐)' : '영수증 사진은 미리보기용 — 사진 내용을 자동으로 읽지 않습니다. 아래에 금액·사용처를 입력하세요.') + '</span></div>' +
      (PHOTO.rc ? '<img class="u-photo" src="' + PHOTO.rc + '" alt="첨부한 영수증 사진" style="max-width:260px">' : '') +
      '<div class="u-pill-row" style="margin:10px 0">' + tag('원화 합계 ' + fmtN(krwTot) + '원', 'emerald') + curPills + catPills + '</div>' +
      tbl(['일자', '사용처', '통화·금액', '환율', '원화 환산', '분류', '계정과목', ''], rows) +
      '<div class="mini-head" style="margin-top:14px">' + ic('scales', 'sm') + ' 세금계산서 대조 (거래처별 영수증 합계 vs 세금계산서 합계)</div>' +
      tbl(['발행일', '거래처', '공급가액', '세액', '세금계산서 합계', '영수증 합계', '대조', ''], invRows) +
      '<details class="add-box"><summary><span class="plus-dot">+</span> 세금계산서 추가</summary><div class="form-grid u-form4">' +
      fld('발행일', dateIn('ti.date', todayYMD())) + fld('거래처', inp('ti.vendor', '')) + fld('공급가액', numIn('ti.supply', '', 'min="0" step="1000"')) + fld('세액', numIn('ti.vat', '', 'min="0" step="100"')) +
      fld('합계 (비우면 공급가+세액)', numIn('ti.total', '', 'min="0" step="1000"')) +
      '</div><div class="form-row"><button type="button" class="btn primary small" data-ub="add-inv"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 세금계산서 추가</button></div></details>' +
      '<p class="hint">분류는 기존 [법인카드 분류]의 키워드 규칙을 그대로 사용합니다(사용처에 키워드가 들어 있으면 자동 분류). 해외 결제(USD 등)는 입력한 환율로 원화 환산합니다 — 환율은 참고값이니 카드 명세서의 실제 청구액으로 확인하세요.</p>';
    return modCard('15-2', 'receipt', '영수증 사진 → 경비 분류 · 세금계산서 대조 · 다통화 · CSV/엑셀 마감', '영수증 입력·분류·외화 환산·세금계산서 대조·CSV 마감', inner);
  }
  UB['add-rc'] = function () {
    var amt = num(F('rs.amount', ''));
    if (!amt) { toast('금액을 입력하세요'); return; }
    var cur = String(F('rs.cur', 'KRW'));
    var fx = cur === 'KRW' ? 1 : FN('rs.fx_' + cur, CUR_FX_DEF[cur] || 1);
    var merchant = F('rs.merchant', '').trim() || '거래처';
    var cat = H.classify(merchant), acc = H.accountOf(cat);
    mut('영수증 추가', function () {
      L('receipts').push({ id: uid('rs'), date: F('rs.date', todayYMD()) || todayYMD(), merchant: merchant, amount: amt, cur: cur, fx: fx, krw: Math.round(amt * fx), cat: cat, account: acc, memo: F('rs.memo', '') });
      ['rs.merchant', 'rs.amount', 'rs.memo'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('receipts'); toast('영수증을 추가했습니다 — 분류: ' + cat);
  };
  UB['del-rc'] = function (el, id) { mut('영수증 삭제', function () { V().lists.receipts = L('receipts').filter(function (x) { return x.id !== id; }); }); renderZone('receipts'); };
  UB['rc-photo-clear'] = function () { PHOTO.rc = ''; renderZone('receipts'); };
  UB['add-inv'] = function () {
    var sp = num(F('ti.supply', '')), vt = num(F('ti.vat', ''));
    var tt = num(F('ti.total', '')) || (sp + vt);
    if (!tt) { toast('금액을 입력하세요'); return; }
    mut('세금계산서 추가', function () {
      L('taxinv').push({ id: uid('ti'), date: F('ti.date', todayYMD()) || todayYMD(), vendor: F('ti.vendor', '').trim() || '거래처', supply: sp, vat: vt, total: tt });
      ['ti.vendor', 'ti.supply', 'ti.vat', 'ti.total'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('receipts');
  };
  UB['del-inv'] = function (el, id) { mut('세금계산서 삭제', function () { V().lists.taxinv = L('taxinv').filter(function (x) { return x.id !== id; }); }); renderZone('receipts'); };
  UB['rc-csv'] = function () {
    var rows = [['일자', '사용처', '통화', '금액', '환율', '원화환산', '분류', '계정과목', '메모']];
    L('receipts').forEach(function (r) { rows.push([r.date, r.merchant, r.cur || 'KRW', r.amount, r.fx || 1, r.krw === undefined ? num(r.amount) * num(r.fx || 1) : r.krw, r.cat, r.account, r.memo || '']); });
    H.downloadFile('smb-receipts-' + todayYMD() + '.csv', H.toCSVBOM(rows), 'text/csv;charset=utf-8');
    toast('영수증 마감 CSV를 내려받았습니다 (엑셀에서 바로 열림)');
  };

  /* ---- 15-4 월간 경리 21개 마감 체크리스트 · 증빙 누락 알림 · 대표 승인 시뮬레이션 ---- */
  var CLOSE21 = [
    { g: '급여·인사', t: '급여대장 확정 (직원별 지급·공제)' }, { g: '급여·인사', t: '급여 이체 결과 확인 (은행 앱에서 직접)' }, { g: '급여·인사', t: '급여명세서 교부 확인' },
    { g: '급여·인사', t: '입·퇴사자 4대보험 취득·상실 신고' }, { g: '급여·인사', t: '근태·연차 마감' },
    { g: '세금·신고', t: '원천세 신고·납부 (매월 10일)' }, { g: '세금·신고', t: '지방소득세 납부' }, { g: '세금·신고', t: '부가세 신고 자료 정리 (해당 월)' },
    { g: '세금·신고', t: '세금계산서 매출·매입 합계표 확인' }, { g: '세금·신고', t: '전자세금계산서 발행·전송 확인' },
    { g: '비용·증빙', t: '법인카드 매출전표 수집' }, { g: '비용·증빙', t: '현금영수증·간이영수증 정리' }, { g: '비용·증빙', t: '증빙 누락 거래 확인·보완' },
    { g: '비용·증빙', t: '접대비·복리후생비 한도 확인' }, { g: '비용·증빙', t: '거래처 세금계산서 대조' }, { g: '비용·증빙', t: '미지급금·미수금 확인' },
    { g: '자금·결산', t: '통장·카드 거래내역 대사' }, { g: '자금·결산', t: '고정비 납부 확인' }, { g: '자금·결산', t: '4대보험 납부 확인' },
    { g: '자금·결산', t: '미수금 회수 점검' }, { g: '자금·결산', t: '대표 승인 (이체·세금계산서 발행)' }
  ];
  function modRc154() {
    var ym = todayYMD().slice(0, 7);
    var prefix = 'cl:' + ym;
    var done = chkCount(prefix, CLOSE21.length);
    var missV = L('vouchers').filter(function (v) { var e = voucherEval(v); return e.vatDeduct === false; });
    var missHtml = missV.length
      ? '<ul class="u-risklist">' + missV.map(function (v) { return '<li>' + esc(v.date) + ' · ' + esc(v.vendor) + ' · ' + fmtN(v.amount) + '원 (' + esc(v.ev) + ')</li>'; }).join('') + '</ul>'
      : '<div class="u-ok">증빙 누락 의심 거래가 없습니다.</div>';
    var rows = '';
    var lastG = '';
    CLOSE21.forEach(function (it, i) {
      if (it.g !== lastG) { rows += '<div class="u-group-h">' + esc(it.g) + '</div>'; lastG = it.g; }
      var k = prefix + ':' + i;
      rows += '<label class="check u-chk u-chk-row"><input type="checkbox" data-uchk="' + esc(k) + '"' + (CK(k) ? ' checked' : '') + '><span><b>' + esc(it.t) + '</b></span></label>';
    });
    var apprs = L('clApprovals');
    var apprRows = apprs.slice().reverse().map(function (a) { return '<li><span class="u-mut">' + esc(a.t) + '</span> ' + esc(a.ym) + ' 마감 ' + esc(a.done) + ' · 승인번호 ' + esc(a.code) + '</li>'; }).join('');
    var lastAppr = F('cl.approvedAt', '');

    var inner =
      '<div class="u-pill-row" style="margin-bottom:8px">' + tag('대상 월 ' + ym, 'blue') + tag('완료 ' + done + ' / ' + CLOSE21.length, done === CLOSE21.length ? 'emerald' : 'gold') + tag('증빙 누락 알림 ' + missV.length + '건', missV.length ? 'coral' : 'emerald') + '</div>' +
      meter(done, CLOSE21.length) +
      '<div class="u-two-col" style="margin-top:12px"><div>' +
      '<div class="mini-head">' + ic('clipboard', 'sm') + ' 월간 경리 마감 21개 (' + ym + ')</div>' + rows + '</div>' +
      '<div><div class="mini-head">' + ic('alert', 'sm') + ' 증빙 누락 알림</div>' + missHtml +
      '<div class="mini-head" style="margin-top:14px">' + ic('lock', 'sm') + ' 대표 OTP 승인 (로컬 시뮬레이션)</div>' +
      '<div class="u-info">이체·세금계산서 발행 같은 <b>돈이 나가는 일</b>은 대표가 승인번호를 넣어야 마감 완료로 표시됩니다. (실제 은행·홈택스 OTP 아님 · 앱은 어떤 이체·발행도 하지 않습니다)</div>' +
      '<div class="form-row" style="margin-top:8px">' + fld('대표 승인번호 (6자리, 아무 숫자나 입력)', inp('cl.otp', '', 'inputmode="numeric" maxlength="6" placeholder="예: 123456"')) +
      '<button type="button" class="btn primary small" data-ub="cl-approve"><span class="btn-ic">' + ic('lock', 'sm') + '</span> 대표 승인 실행</button></div>' +
      (lastAppr ? '<div class="u-ok">최근 대표 승인 — ' + esc(lastAppr) + '</div>' : '') +
      '<ul class="u-log">' + (apprRows || '<li class="u-mut">승인 기록이 없습니다.</li>') + '</ul>' +
      '<p class="hint">승인번호는 어디에도 전송되지 않고 이 브라우저에 마지막 두 자리만 표시 형태로 남습니다. 실제 이체·세금계산서 발행은 은행 앱·홈택스에서 대표 본인이 직접 하세요.</p>' +
      '</div></div>';
    return modCard('15-4', 'clipboard', '월간 경리 21개 마감 체크리스트 · 증빙 누락 알림 · 대표 승인(시뮬레이션)', '매월 반복 경리 21개 할 일 + 증빙 누락 알림 + 대표 승인 체크', inner);
  }
  UB['cl-approve'] = function () {
    var code = String(F('cl.otp', '')).replace(/\D/g, '');
    if (code.length < 4) { toast('대표 승인번호 4자리 이상을 입력하세요 (로컬 시뮬레이션)'); return; }
    var ym = todayYMD().slice(0, 7);
    var done = chkCount('cl:' + ym, CLOSE21.length);
    mut('대표 승인 (경리 마감)', function () {
      L('clApprovals').push({ t: todayYMD() + ' ' + new Date().toTimeString().slice(0, 5), ym: ym, done: done + '/' + CLOSE21.length, code: '••••' + code.slice(-2) });
      V().fields['cl.approvedAt'] = todayYMD() + ' ' + new Date().toTimeString().slice(0, 5) + ' · 마감 ' + done + '/' + CLOSE21.length + ' · 승인번호 ••••' + code.slice(-2);
      V().fields['cl.otp'] = '';
    });
    renderZone('receipts'); toast('대표 승인 체크를 기록했습니다 (로컬 시뮬레이션)');
  };

  ZR['receipts'] = function () {
    return '<div class="u-zone-intro">' + tag('v2.0 업그레이드', 'violet') + ' 영수증·경리마감 모듈 2개 · 15-2 영수증 분류·세금계산서 대조·다통화·CSV 마감 · 15-4 월간 경리 21개 마감·대표 승인</div>' +
      modRc152() + modRc154();
  };
  /* ============================================================
     ZONE 6 — 외주·MCP·승인  (10-3 · 21-1 · 26-3 · 29-2 · 38-5)
     ============================================================ */

  /* ---- 10-3 권한별(사장·직원) 재무 · 청구서 초안 · 결제링크 · 이체 권한 차단 ---- */
  function invoiceText(iv) {
    if (!iv) return '';
    return '[청구서 초안 — 참고]\n청구번호: ' + iv.no + '\n받는 분: ' + iv.to + '\n공급자: ' + (profile().company || '회사명') + ' (대표 ' + (profile().owner || '') + ')\n\n■ 청구 내역\n - ' + iv.item + ': ' + fmtN(iv.amount) + '원 (부가세 별도 여부 확인)\n■ 청구일: ' + iv.date + ' · 입금기한: ' + (iv.due || '협의') + '\n■ 입금 계좌: ' + (iv.acct || '(계좌 메모)') + '\n' + (iv.memo ? '■ 메모: ' + iv.memo + '\n' : '') + '\n※ 이 청구서는 로컬 초안이며 자동 발송되지 않습니다.';
  }
  function paymentLinkText(iv) {
    return '[결제링크 초안 — 동작하지 않는 예시]\n' + (iv ? iv.to + '님께 ' + fmtN(iv.amount) + '원(' + iv.item + ') 결제 안내\n' : '') +
      '결제 페이지: https://pay.example.invalid/inv/' + (iv ? iv.no : 'DEMO') + '\n\n※ 이 앱은 결제대행사(PG)·계좌이체 서비스와 연동되지 않아 실제 결제 링크를 만들 수 없습니다. 위 주소는 예시이며 동작하지 않습니다.\n실제 결제 링크는 사용 중인 카드결제·계좌이체·청구 서비스에서 직접 발급해 발송하세요.';
  }
  function modOut103() {
    var role = String(F('perm.role', 'owner'));
    var staff = role === 'staff';
    var list = L('invoices');
    var selId = String(F('inv.sel', ''));
    var selIv = list.filter(function (x) { return x.id === selId; })[0] || list[list.length - 1] || null;

    var rows = list.slice().reverse().map(function (iv) {
      return '<tr><td class="date-cell">' + esc(iv.no) + '</td><td class="merchant">' + esc(iv.to) + '<div class="u-mut">' + esc(iv.item) + '</div></td><td class="num">' + fmtN(iv.amount) + '</td><td class="date-cell">' + esc(iv.due || '—') + '</td>' +
        '<td><button type="button" class="btn tiny ghost" data-ub="inv-sel" data-id="' + iv.id + '">보기</button> <button type="button" class="btn tiny ghost" data-ub="del-invoice" data-id="' + iv.id + '">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="5"><div class="empty">청구서 초안이 없습니다.</div></td></tr>';

    /* 이체 권한 차단 목록 — 승인 대기 송금 + 지급 결재 */
    var blocked = L('transfers').filter(function (t) { return t.status !== '승인완료'; }).map(function (t) { return { id: t.id, name: t.kind + ' · ' + t.to, amt: t.amount }; })
      .concat(L('approvals').filter(function (a) { return a.status === '대기'; }).map(function (a) { return { id: a.id, name: '결재 · ' + a.title, amt: a.amount }; }));
    var blockRows = blocked.map(function (b) {
      return '<div class="u-block-row"><span>' + esc(b.name) + ' <b>' + fmtN(b.amt) + '원</b></span>' +
        '<button type="button" class="btn tiny ghost u-locked" data-ub="transfer-blocked" title="이 앱은 이체 권한이 없습니다">' + ic('lock', 'sm') + ' 이체 실행 (차단됨)</button></div>';
    }).join('') || '<div class="u-ok">차단할 지급 요청이 없습니다.</div>';

    var inner =
      '<div class="form-row"><div class="u-pill-row"><button type="button" class="btn ' + (staff ? 'ghost' : 'primary') + ' small" data-ub="perm-role" data-id="owner">' + ic('key', 'sm') + ' 사장(대표) 보기</button>' +
      '<button type="button" class="btn ' + (staff ? 'primary' : 'ghost') + ' small" data-ub="perm-role" data-id="staff">' + ic('users', 'sm') + ' 직원(경리 보조) 보기</button></div>' +
      tag(staff ? '현재: 직원(경리 보조) 권한' : '현재: 사장(대표) 권한', staff ? 'gold' : 'emerald') + '</div>' +
      (staff ? '<div class="u-warn">' + ic('lock', 'sm') + ' <b>직원 권한 안내:</b> 청구서 초안 작성·조회만 가능하고, 이체·지급 승인·발행 확정 버튼은 잠깁니다. (아래 “이체 실행” 버튼은 어느 권한에서도 동작하지 않습니다 — 이 앱은 이체 기능이 없습니다)</div>'
        : '<div class="u-info">' + ic('key', 'sm') + ' <b>사장 권한 안내:</b> 승인·발행 확인을 할 수 있지만 이 앱은 <b>어떤 이체·결제도 실행하지 않습니다.</b> 실제 이체는 은행 앱에서 대표가 직접 합니다.</div>') +
      '<div class="u-two-col" style="margin-top:12px"><div>' +
      '<div class="mini-head">' + ic('pen', 'sm') + ' 청구서 초안 만들기</div>' +
      '<div class="form-grid u-form4">' + fld('받는 분', inp('inv.to', '')) + fld('청구 항목', inp('inv.item', '12월 경비용역비')) +
      fld('금액 (원)', numIn('inv.amount', '', 'min="0" step="10000"')) + fld('청구일', dateIn('inv.date', todayYMD())) +
      fld('입금기한', dateIn('inv.due', addDays(todayYMD(), 14))) + fld('입금 계좌 메모', inp('inv.acct', '가상은행 000-0000-0000 (예금주: 회사명)')) +
      fld('메모', inp('inv.memo', '')) + '</div>' +
      '<div class="form-row"><button type="button" class="btn primary small" data-ub="add-invoice"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 청구서 초안 만들기</button>' +
      '<button type="button" class="btn ghost small" data-ub="inv-link"' + (staff ? ' disabled' : '') + '>' + ic('lock', 'sm') + ' 결제링크 초안</button>' +
      '<button type="button" class="btn ghost small" data-ub="inv-print"><span class="btn-ic">' + ic('print', 'sm') + '</span> 청구서 A4 인쇄</button>' +
      '<button type="button" class="btn ghost small" data-ub="inv-copy"><span class="btn-ic">' + ic('copy', 'sm') + '</span> 청구서 복사</button></div>' +
      tbl(['청구번호', '받는 분 · 항목', '금액', '입금기한', ''], rows) +
      '</div><div>' +
      '<div class="mini-head">' + ic('doc', 'sm') + ' 청구서 미리보기</div>' +
      '<pre class="u-pre" id="uzInvOut">' + esc(selIv ? invoiceText(selIv) : '청구서를 만들면 여기에 초안이 표시됩니다.') + '</pre>' +
      (F('inv.link', '') ? '<div class="mini-head" style="margin-top:10px">' + ic('link', 'sm') + ' 결제링크 초안</div><pre class="u-pre">' + esc(F('inv.link', '')) + '</pre>' : '') +
      '<div class="mini-head" style="margin-top:14px">' + ic('lock', 'sm') + ' 이체 권한 차단 모드 — 지급 요청 ' + blocked.length + '건</div>' +
      '<div class="u-block-list">' + blockRows + '</div>' +
      '<p class="hint">이 앱은 계좌·카드·결제대행사와 연결되지 않습니다. “이체 실행” 버튼은 눌러도 차단되며, 청구서·결제링크는 <b>초안 문구</b>만 만듭니다.</p>' +
      '</div></div>';
    return modCard('10-3', 'key', '권한별(사장·직원) 재무 · 청구서 초안 · 결제링크 · 이체 권한 차단', '역할 전환 · 청구서 초안 · 결제링크 초안 · 이체 원천 차단', inner);
  }
  UB['perm-role'] = function (el, id) { V().fields['perm.role'] = id; save(); renderZone('outsource'); toast(id === 'staff' ? '직원(경리 보조) 권한으로 보기' : '사장(대표) 권한으로 보기'); };
  UB['add-invoice'] = function () {
    if (!F('inv.to', '').trim() || !num(F('inv.amount', ''))) { toast('받는 분과 금액을 입력하세요'); return; }
    var n = L('invoices').length + 1;
    mut('청구서 초안 만들기', function () {
      var iv = { id: uid('iv'), no: 'INV-' + todayYMD().replace(/-/g, '') + '-' + pad2(n), to: F('inv.to', '').trim(), item: F('inv.item', '용역비'), amount: num(F('inv.amount', '')), date: F('inv.date', todayYMD()) || todayYMD(), due: F('inv.due', ''), acct: F('inv.acct', ''), memo: F('inv.memo', '') };
      L('invoices').push(iv); V().fields['inv.sel'] = iv.id;
      ['inv.to', 'inv.amount', 'inv.memo'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('outsource'); toast('청구서 초안을 만들었습니다');
  };
  UB['del-invoice'] = function (el, id) { mut('청구서 삭제', function () { V().lists.invoices = L('invoices').filter(function (x) { return x.id !== id; }); }); renderZone('outsource'); };
  UB['inv-sel'] = function (el, id) { V().fields['inv.sel'] = id; save(); renderZone('outsource'); };
  UB['inv-link'] = function () {
    if (String(F('perm.role', 'owner')) === 'staff') { toast('직원 권한에서는 결제링크 초안을 만들 수 없습니다'); return; }
    var list = L('invoices'); var selId = String(F('inv.sel', '')); var iv = list.filter(function (x) { return x.id === selId; })[0] || list[list.length - 1];
    if (!iv) { toast('먼저 청구서 초안을 만드세요'); return; }
    V().fields['inv.link'] = paymentLinkText(iv); save(); renderZone('outsource'); toast('결제링크 초안(동작하지 않는 예시)을 만들었습니다');
  };
  UB['inv-copy'] = function () { var list = L('invoices'); var selId = String(F('inv.sel', '')); var iv = list.filter(function (x) { return x.id === selId; })[0] || list[list.length - 1]; if (!iv) return; H.copyText(invoiceText(iv), '청구서 초안을 복사했습니다'); };
  UB['inv-print'] = function () {
    var list = L('invoices'); var selId = String(F('inv.sel', '')); var iv = list.filter(function (x) { return x.id === selId; })[0] || list[list.length - 1];
    if (!iv) { toast('먼저 청구서 초안을 만드세요'); return; }
    var html = '<h1>청 구 서</h1><div class="a4-sub">참고 초안 · ' + esc(iv.no) + '</div>' + a4HeadHtml() +
      '<table><tbody><tr><th style="width:22%">받는 분</th><td>' + esc(iv.to) + '</td><th style="width:18%">청구일</th><td>' + esc(iv.date) + '</td></tr>' +
      '<tr><th>입금기한</th><td>' + esc(iv.due || '협의') + '</td><th>청구번호</th><td>' + esc(iv.no) + '</td></tr></tbody></table>' +
      '<table><thead><tr><th>항목</th><th class="num">금액</th></tr></thead><tbody><tr><td>' + esc(iv.item) + '</td><td class="num">' + fmtN(iv.amount) + '</td></tr></tbody><tfoot><tr><td>합계</td><td class="num">' + fmtN(iv.amount) + '</td></tr></tfoot></table>' +
      '<div class="a4-box">입금 계좌: ' + esc(iv.acct || '—') + (iv.memo ? '<br>메모: ' + esc(iv.memo) : '') + '</div>' +
      '<div class="a4-sign">' + esc(profile().company || '') + ' 대표 ' + esc(profile().owner || '') + ' (서명)</div>' + a4Note('※ 참고 초안이며 자동 발송되지 않습니다.');
    H.printDoc('청구서 초안', html);
  };
  UB['transfer-blocked'] = function () { toast('차단됨 — 이 앱은 이체·결제 권한이 없습니다. 은행 앱에서 직접 진행하세요'); };

  /* ---- 21-1 관리형 경리·세무 대행 패키지 플랜 비교/준비 ---- */
  var MG_PLANS = [
    { id: 'lite', name: '라이트 (기장 중심)', fee: '월 8~15만 원대 (참고)', inc: ['장부 기장', '증빙 정리', '월별 재무 요약'], fit: '영수증·카드 정리가 어느 정도 되는 1인 기업' },
    { id: 'std', name: '스탠다드 (기장+신고)', fee: '월 20~35만 원대 (참고)', inc: ['라이트 포함', '부가세·원천세 신고 준비', '원천세 납부 확인', '급여대장 검토'], fit: '직원 3~5명 · 급여·원천세·부가세를 모두 챙겨야 하는 소기업' },
    { id: 'full', name: '풀케어 (급여·4대보험·결산)', fee: '월 40~80만 원대 (참고)', inc: ['스탠다드 포함', '급여·4대보험 신고 대행', '결산·법인세 자료', '세무사·노무사 검토 연계'], fit: '경비업처럼 교대 근무·현장 인력이 있는 법인' }
  ];
  var MG_DOCS = ['사업자등록증 사본', '대표 신분증·인감(서명) 증명', '법인 등기사항전부증명서(법인)', '통장 거래내역 (최근 3개월)', '법인카드 명세서 (최근 3개월)', '급여대장·4대보험 가입자 명부'];
  function modOut211() {
    var picked = String(F('mg.plan', 'std'));
    var docsDone = chkCount('mgdoc', MG_DOCS.length);
    var ym = todayYMD().slice(0, 7);
    var txs = st().transactions.filter(function (t) { return String(t.date || '').slice(0, 7) === ym; });
    var unCat = txs.filter(function (t) { return !t.category && H.classify(t.merchant) === '미분류'; }).length;
    var rcCount = L('receipts').length, miss = L('vouchers').filter(function (v) { return voucherEval(v).vatDeduct === false; }).length;
    var hours = FN('mg.hours', 20);
    var saved = Math.round(hours * 0.7);
    var planRows = MG_PLANS.map(function (p) {
      var on = p.id === picked;
      return '<tr class="' + (on ? 'row-warn' : '') + '"><td class="merchant">' + esc(p.name) + (on ? ' ' + tag('선택됨', 'emerald') : '') + '</td><td>' + esc(p.fee) + '</td><td>' + p.inc.map(function (x) { return tag(x, 'blue'); }).join(' ') + '</td><td class="u-mut">' + esc(p.fit) + '</td>' +
        '<td><button type="button" class="btn tiny ' + (on ? 'ghost' : 'primary') + '" data-ub="mg-pick" data-id="' + p.id + '">' + (on ? '선택됨' : '이 플랜 선택') + '</button></td></tr>';
    }).join('');

    var inner =
      tbl(['플랜', '월 예상 비용', '포함 업무', '이런 회사에', ''], planRows) +
      '<p class="hint">요금은 <b>참고 범위</b>일 뿐이며 실제 요금은 사무소·업무량에 따라 다릅니다. 민간 브랜드 실명은 넣지 않았습니다 — 지역 세무·회계·노무 사무소에 직접 견적을 문의하세요(정부 지원사업의 무료 상담 활용 가능).</p>' +
      '<div class="u-two-col" style="margin-top:12px"><div>' +
      '<div class="mini-head">' + ic('folder', 'sm') + ' 대행 준비 ① 서류 업로드 준비 <span class="u-tag">' + docsDone + ' / ' + MG_DOCS.length + '</span></div>' +
      meter(docsDone, MG_DOCS.length) + chkGrid('mgdoc', MG_DOCS) +
      '<div class="mini-head" style="margin-top:12px">' + ic('refresh', 'sm') + ' ② 자동 정리 현황 (이 앱의 로컬 데이터)</div>' +
      '<div class="u-pill-row">' + tag('이달 거래내역 ' + txs.length + '건', 'blue') + tag('미분류 ' + unCat + '건', unCat ? 'coral' : 'emerald') + tag('영수증 정리 ' + rcCount + '건', 'blue') + tag('증빙 누락 의심 ' + miss + '건', miss ? 'coral' : 'emerald') + '</div>' +
      '<p class="hint">거래내역 분류는 [법인카드 분류] 탭에서, 영수증은 [영수증·경리마감] 탭에서 정리하면 이 현황이 자동으로 바뀝니다. 파일은 어디에도 업로드되지 않습니다(로컬 정리).</p>' +
      '</div><div>' +
      '<div class="mini-head">' + ic('send', 'sm') + ' ③ 전문가 검토 요청 체크</div>' +
      chkGrid('mgstep3', ['정리된 장부·증빙 목록 확인', '세무사에게 전달할 자료 목록 작성(26-3 탭의 전달 패키지)', '검토 질문 3가지 정리', '검토 결과 반영·재정리']) +
      '<div class="form-row" style="margin-top:10px">' + fld('지금 내가 쓰는 월 경리 시간 (시간)', numIn('mg.hours', 20, 'min="0" max="200" step="1"')) +
      '<div class="u-ok">대행 전환 시 월 약 <b>' + saved + '시간</b> 절감 추정 (' + hours + '시간 × 70%)</div></div>' +
      '<p class="hint">절감 시간은 단순 추정치입니다. 대행 비용과 절감 시간을 비교해 플랜을 고르세요.</p>' +
      '</div></div>';
    return modCard('21-1', 'briefcase', '관리형 경리·세무 대행 패키지 플랜 비교/준비', '서류 업로드 → 자동 정리 → 전문가 검토 3단계 + 플랜 비교', inner);
  }
  UB['mg-pick'] = function (el, id) { V().fields['mg.plan'] = id; save(); renderZone('outsource'); toast('플랜을 선택했습니다'); };

  /* ---- 26-3 개인 AI 비서 전달용 장부·세무 자료 정리 + 세무사 전달 체크리스트 ---- */
  var SEND_CHECKS = ['이번 달 급여대장·급여명세서 교부 확인', '4대보험 납부 내역 확인', '원천세 신고·납부 확인', '세금계산서 매출·매입 합계표 확인', '법인카드·통장 내역 분류 확인', '증빙 누락 거래 보완', '미수금·미지급금 잔액 확인', '고정자산 변동(취득·처분) 확인', '전달 파일 이름·기준월 표기 확인', '세무사 회신 기한 확인'];
  function aiPackText() {
    var ym = todayYMD().slice(0, 7);
    var tot = H.payrollMonthTotals(ym);
    var p = profile();
    var txs = st().transactions.filter(function (t) { return String(t.date || '').slice(0, 7) === ym; });
    var byCat = {};
    txs.forEach(function (t) { var c = t.category || H.classify(t.merchant); byCat[c] = (byCat[c] || 0) + num(t.amount); });
    var catLines = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; }).map(function (c) { return '  · ' + c + ' ' + fmtN(byCat[c]) + '원'; }).join('\n');
    var ar = L('receivables').filter(function (r) { return r.status !== '회수완료'; });
    var miss = L('vouchers').filter(function (v) { return voucherEval(v).vatDeduct === false; });
    var vat = vatNext();
    var pendingReq = L('partnerReq').filter(function (r) { return r.status === '요청'; });
    var lines = [
      '■ 소기업총무실 장부·세무 전달 패키지 (기준일 ' + todayYMD() + ' · 기준월 ' + ym + ')',
      '',
      '[1] 회사',
      ' 상호: ' + (p.company || '—') + ' / 대표: ' + (p.owner || '—') + ' / 사업자등록번호: ' + (p.bizNo || '—') + ' / 관할 세무서: ' + (p.taxOffice || '—'),
      '',
      '[2] 급여·4대보험 (' + ym + ')',
      ' 재직 ' + tot.count + '명 · 급여총액 ' + fmtN(tot.gross) + '원 · 실지급 ' + fmtN(tot.net) + '원',
      ' 원천세(소득세+지방소득세) ' + fmtN(tot.tax + tot.local) + '원 · 4대보험 근로자 공제 ' + fmtN(tot.workerIns) + '원 · 사업주 부담 ' + fmtN(tot.employer) + '원',
      ' 총인건비(사업주 부담 포함) ' + fmtN(tot.totalCost) + '원',
      '',
      '[3] 카드·통장 지출 (' + ym + ', ' + txs.length + '건, ' + fmtN(txs.reduce(function (a, t) { return a + num(t.amount); }, 0)) + '원)',
      catLines || '  · 거래 없음',
      '',
      '[4] 미수금: ' + ar.length + '건 ' + fmtN(ar.reduce(function (a, r) { return a + num(r.amount); }, 0)) + '원',
      '[5] 증빙 누락·불공제 의심: ' + miss.length + '건 ' + fmtN(miss.reduce(function (a, v) { return a + num(v.amount); }, 0)) + '원',
      '[6] 다음 부가세 마감: ' + (vat ? vat.title + ' — ' + vat.date : '확인 필요'),
      '[7] 세무사 자료 요청 대기: ' + pendingReq.length + '건',
      '',
      '※ 이 문단을 개인 AI 비서 또는 세무사에게 붙여넣으면 이번 달 정리 상태를 요약해 물어볼 수 있습니다. 외부로 자동 전송되지 않습니다.'
    ];
    return lines.join('\n');
  }
  function modOut263() {
    var done = chkCount('sendchk', SEND_CHECKS.length);
    var inner =
      '<div class="form-row"><button type="button" class="btn primary" data-ub="ai-pack"><span class="btn-ic">' + ic('sparkle', 'sm') + '</span> 전달 패키지 만들기</button>' +
      '<button type="button" class="btn ghost" data-ub="ai-pack-copy"><span class="btn-ic">' + ic('copy', 'sm') + '</span> 텍스트 복사</button>' +
      '<button type="button" class="btn ghost" data-ub="ai-pack-json"><span class="btn-ic">' + ic('download', 'sm') + '</span> JSON 내려받기</button></div>' +
      '<pre class="u-pre" id="uzAiPack">' + esc(F('ai.pack', '') || ' [전달 패키지 만들기]를 누르면 이번 달 급여·지출·미수금·증빙 상태를 한 덩어리 글로 정리해 드립니다.') + '</pre>' +
      '<div class="mini-head" style="margin-top:14px">' + ic('clipboard', 'sm') + ' 세무사 전달 체크리스트 <span class="u-tag">' + done + ' / ' + SEND_CHECKS.length + '</span></div>' +
      meter(done, SEND_CHECKS.length) + chkGrid('sendchk', SEND_CHECKS) +
      '<p class="hint">패키지에는 이 브라우저에 저장된 로컬 데이터만 들어갑니다. [텍스트 복사]로 개인 AI 비서 대화창이나 세무사 메일에 직접 붙여넣으세요 — 이 앱은 아무것도 자동 전송하지 않습니다.</p>';
    return modCard('26-3', 'robot', '개인 AI 비서 전달용 장부·세무 자료 정리 + 세무사 전달 체크리스트', '이번 달 급여·지출·미수·증빙 상태를 한 덩어리로 정리', inner);
  }
  UB['ai-pack'] = function () { V().fields['ai.pack'] = aiPackText(); save(); renderZone('outsource'); toast('전달 패키지를 만들었습니다'); };
  UB['ai-pack-copy'] = function () { if (!F('ai.pack', '')) V().fields['ai.pack'] = aiPackText(); H.copyText(F('ai.pack', ''), '전달 패키지를 복사했습니다'); };
  UB['ai-pack-json'] = function () {
    var ym = todayYMD().slice(0, 7); var tot = H.payrollMonthTotals(ym);
    var obj = { generatedAt: todayYMD(), month: ym, profile: profile(), payroll: { count: tot.count, gross: tot.gross, net: tot.net, tax: tot.tax, local: tot.local, workerIns: tot.workerIns, employer: tot.employer, totalCost: tot.totalCost }, receivables: L('receivables'), vouchers: L('vouchers'), receipts: L('receipts') };
    H.downloadFile('smb-handoff-pack-' + ym + '.json', JSON.stringify(obj, null, 2), 'application/json;charset=utf-8');
    toast('전달용 JSON을 내려받았습니다');
  };

  /* ---- 29-2 MCP 규격 전자결재 · 월 결산 · 현금 소진율 · 예산 · PDF 보고서 + 아웃소싱 하이브리드 ---- */
  var MCP_SPEC = {
    server: 'smb-office-hub', version: '2.0.0', note: '예시 규격(JSON) — 이 앱은 외부 AI 대화창·MCP 서버와 실제로 연결되지 않습니다',
    tools: [
      { name: 'approval.request', description: '전자결재 상신(로컬)', inputSchema: { type: 'object', properties: { title: { type: 'string' }, amount: { type: 'number' }, to: { type: 'string' }, reason: { type: 'string' } }, required: ['title', 'amount'] } },
      { name: 'approval.decide', description: '결재 승인/반려(로컬)', inputSchema: { type: 'object', properties: { id: { type: 'string' }, decision: { enum: ['approve', 'reject'] } }, required: ['id', 'decision'] } },
      { name: 'closing.monthly_report', description: '월 결산 요약(매출·비용·영업이익)', inputSchema: { type: 'object', properties: { month: { type: 'string' } }, required: ['month'] } },
      { name: 'cash.burn_rate', description: '현금 소진율·잔여 개월 계산', inputSchema: { type: 'object', properties: { cash: { type: 'number' }, monthlyBurn: { type: 'number' } }, required: ['cash', 'monthlyBurn'] } },
      { name: 'budget.status', description: '항목별 예산 대비 실제 지출', inputSchema: { type: 'object', properties: { month: { type: 'string' } }, required: ['month'] } }
    ]
  };
  var BD_DEFS = [
    ['ins', '4대보험', 1500000], ['welfare', '식대·복리후생', 500000], ['car', '차량·유류', 400000], ['rent', '임차료·관리비', 1600000],
    ['supply', '소모품·비품(피복·장비 포함)', 700000], ['enter', '접대비', 300000], ['etc', '기타(통신·세금·광고 등)', 600000]
  ];
  var HYB_ROWS = ['급여대장 작성', '원천세 신고', '부가세 신고', '4대보험 신고', '경리 마감 체크', '결산·법인세 자료'];
  var HYB_OPTS = ['내부 처리', '하이브리드(내부 작성+외부 검토)', '아웃소싱'];
  function bdBucket(cat) {
    if (cat === '4대보험') return 'ins'; if (cat === '식대·복리후생') return 'welfare'; if (cat === '차량·유류') return 'car'; if (cat === '임차료·관리비') return 'rent';
    if (cat === '소모품·비품' || cat === '경비피복·장비') return 'supply'; if (cat === '접대비') return 'enter'; return 'etc';
  }
  function monthlyFin() {
    var ym = todayYMD().slice(0, 7);
    var tot = H.payrollMonthTotals(ym);
    var txs = st().transactions.filter(function (t) { return String(t.date || '').slice(0, 7) === ym; });
    var exp = txs.reduce(function (a, t) { return a + num(t.amount); }, 0);
    var rev = FN('mcp.rev', 42000000);
    var cash = FN('mcp.cash', 3200000);
    var op = rev - exp - tot.totalCost;
    var burn = exp + tot.totalCost;
    var runway = burn ? Math.round(cash / burn * 10) / 10 : 0;
    return { ym: ym, tot: tot, txs: txs, exp: exp, rev: rev, cash: cash, op: op, burn: burn, runway: runway };
  }
  function modOut292() {
    var f = monthlyFin();
    var apps = L('approvals');
    var appRows = apps.slice().reverse().map(function (a) {
      var stc = a.status === '승인' ? 'emerald' : (a.status === '반려' ? 'coral' : (a.status === '보완요청' ? 'gold' : 'gold'));
      return '<tr class="' + (a.status === '대기' ? 'row-warn' : '') + '"><td class="date-cell">' + esc(a.ts || '') + '</td><td class="merchant">' + esc(a.title) + '<div class="u-mut">' + esc(a.to) + ' · ' + esc(a.reason || '') + '</div></td><td class="num">' + fmtN(a.amount) + '</td><td>' + tag(a.status, stc) + '</td>' +
        '<td>' + (a.status === '대기' ? '<button type="button" class="btn tiny primary" data-ub="ap-approve" data-id="' + a.id + '">승인</button> <button type="button" class="btn tiny ghost" data-ub="ap-reject" data-id="' + a.id + '">반려</button>' : '<span class="u-mut">처리됨</span>') + '</td></tr>';
    }).join('') || '<tr><td colspan="5"><div class="empty">결재 상신 내역이 없습니다.</div></td></tr>';

    /* 예산 대비 실제 */
    var actual = {}; BD_DEFS.forEach(function (d) { actual[d[0]] = 0; });
    f.txs.forEach(function (t) { var b = bdBucket(t.category || H.classify(t.merchant)); actual[b] += num(t.amount); });
    var bdRows = BD_DEFS.map(function (d) {
      var budget = FN('bd.' + d[0], d[2]); var act = actual[d[0]];
      var pct = budget ? Math.round(act / budget * 100) : 0;
      return '<tr class="' + (act > budget ? 'row-urgent' : '') + '"><td>' + esc(d[1]) + '</td>' +
        '<td><input class="u-inline-in" type="number" data-uf="bd.' + d[0] + '" value="' + esc(F('bd.' + d[0], d[2])) + '" min="0" step="10000"></td>' +
        '<td class="num">' + fmtN(act) + '</td><td class="num">' + (budget - act >= 0 ? '' : '-') + fmtN(Math.abs(budget - act)) + '</td>' +
        '<td style="min-width:90px"><div class="u-bar"><i style="width:' + Math.min(100, pct) + '%"></i></div><span class="u-mut">' + pct + '%</span></td>' +
        '<td>' + (act > budget ? tag('예산 초과', 'coral') : tag('OK', 'emerald')) + '</td></tr>';
    }).join('');

    var hybRows = HYB_ROWS.map(function (name, i) {
      return '<tr><td class="merchant">' + esc(name) + '</td><td>' + sel('hyb.' + i, '하이브리드(내부 작성+외부 검토)', HYB_OPTS) + '</td></tr>';
    }).join('');

    var inner =
      '<div class="u-two-col"><div>' +
      '<div class="mini-head">' + ic('checkCircle', 'sm') + ' 전자결재 (로컬 · 외부 결재 시스템 연동 없음)</div>' +
      tbl(['상신일', '제목 · 지급처 · 사유', '금액', '상태', ''], appRows) +
      '<div class="form-row" style="margin-top:8px">' + fld('제목', inp('ap2.title', '', 'placeholder="예: 12월 외주비 지급"')) + fld('금액', numIn('ap2.amount', '', 'min="0" step="10000"')) +
      fld('지급처', inp('ap2.to', '')) + fld('사유', inp('ap2.reason', '')) +
      '<button type="button" class="btn primary small" data-ub="ap2-submit"><span class="btn-ic">' + ic('send', 'sm') + '</span> 결재 상신</button></div>' +
      '<div class="mini-head" style="margin-top:12px">' + ic('chart', 'sm') + ' 월 결산 (' + f.ym + ')</div>' +
      '<div class="form-row">' + fld('이번 달 매출 (원)', numIn('mcp.rev', 42000000, 'min="0" step="100000"')) + fld('보유 현금 (원)', numIn('mcp.cash', 3200000, 'min="0" step="100000"')) + '</div>' +
      '<div class="calc-cards">' +
      '<div class="calc-mini"><span>매출</span><b>' + fmtN(f.rev) + '원</b></div>' +
      '<div class="calc-mini gold"><span>비용 (카드·통장 ' + f.txs.length + '건 + 인건비)</span><b>' + fmtN(f.exp + f.tot.totalCost) + '원</b></div>' +
      '<div class="calc-mini ' + (f.op >= 0 ? 'emerald' : 'gold') + '"><span>영업이익 (참고)</span><b>' + fmtN(f.op) + '원</b></div>' +
      '</div>' +
      '<div class="u-info" style="margin-top:8px">' + ic('coins', 'sm') + ' <b>현금 소진율:</b> 월 지출 ' + fmtN(f.burn) + '원(카드·통장 + 총인건비) · 보유 현금 ' + fmtN(f.cash) + '원 → <b>약 ' + f.runway + '개월</b> 버틸 수 있습니다. (부가세·대출 상환 제외 단순 계산)</div>' +
      '<div class="form-row" style="margin-top:8px"><button type="button" class="btn ghost small" data-ub="mcp-report"><span class="btn-ic">' + ic('print', 'sm') + '</span> 월간 재무 보고서 A4/PDF</button>' +
      '<button type="button" class="btn ghost small" data-ub="mcp-json"><span class="btn-ic">' + ic('copy', 'sm') + '</span> MCP 도구 규격 JSON 복사</button></div>' +
      '</div><div>' +
      '<div class="mini-head">' + ic('target', 'sm') + ' 항목별 예산 대비 실제 지출 (' + f.ym + ')</div>' +
      '<div class="u-table-wrap"><table class="u-tbl"><thead><tr><th>항목</th><th>월 예산</th><th>실제</th><th>잔여</th><th>사용률</th><th>상태</th></tr></thead><tbody>' + bdRows + '</tbody></table></div>' +
      '<div class="mini-head" style="margin-top:12px">' + ic('scales', 'sm') + ' 경리 아웃소싱 하이브리드 플랜</div>' +
      tbl(['업무', '우리 회사 처리 방식'], hybRows) +
      '<p class="hint">“내부 작성 + 외부 검토” 하이브리드가 비용을 줄이면서 실수를 막는 방식입니다. 세무사·노무사에게 검토만 맡기려면 [20-3] 영수증 정리와 [26-3] 전달 패키지를 함께 쓰세요.</p>' +
      '<details class="add-box"><summary><span class="plus-dot">+</span> MCP 규격 도구 카탈로그 (JSON 예시)</summary><pre class="u-pre">' + esc(JSON.stringify(MCP_SPEC, null, 2)) + '</pre></details>' +
      '</div></div>';
    return modCard('29-2', 'send', 'MCP 규격 전자결재 · 월 결산 · 현금 소진율 · 예산 · PDF 보고서 + 아웃소싱 하이브리드 플랜', '결재 상신·승인 · 월 결산 · 예산 대비 · 소진율 · 보고서', inner);
  }
  UB['ap2-submit'] = function () {
    if (!F('ap2.title', '').trim() || !num(F('ap2.amount', ''))) { toast('제목과 금액을 입력하세요'); return; }
    mut('전자결재 상신', function () {
      L('approvals').push({ id: uid('ap'), title: F('ap2.title', '').trim(), amount: num(F('ap2.amount', '')), to: F('ap2.to', ''), reason: F('ap2.reason', ''), status: '대기', ts: todayYMD() + ' ' + new Date().toTimeString().slice(0, 5), by: '' });
      ['ap2.title', 'ap2.amount', 'ap2.to', 'ap2.reason'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('outsource'); toast('전자결재를 상신했습니다');
  };
  UB['ap-approve'] = function (el, id) { mut('전자결재 승인', function () { var a = L('approvals').filter(function (x) { return x.id === id; })[0]; if (a) { a.status = '승인'; a.by = profile().owner || '대표'; } }); renderZone('outsource'); toast('승인했습니다'); };
  UB['ap-reject'] = function (el, id) { mut('전자결재 반려', function () { var a = L('approvals').filter(function (x) { return x.id === id; })[0]; if (a) { a.status = '반려'; } }); renderZone('outsource'); toast('반려했습니다'); };
  UB['mcp-json'] = function () { H.copyText(JSON.stringify(MCP_SPEC, null, 2), 'MCP 도구 규격 JSON(예시)을 복사했습니다'); };
  UB['mcp-report'] = function () {
    var f = monthlyFin();
    var rows = BD_DEFS.map(function (d) {
      var act = 0; f.txs.forEach(function (t) { if (bdBucket(t.category || H.classify(t.merchant)) === d[0]) act += num(t.amount); });
      return '<tr><td>' + esc(d[1]) + '</td><td class="num">' + fmtN(FN('bd.' + d[0], d[2])) + '</td><td class="num">' + fmtN(act) + '</td></tr>';
    }).join('');
    var html = '<h1>월간 재무 보고서</h1><div class="a4-sub">' + f.ym + ' · 참고용 (로컬 데이터 기준)</div>' + a4HeadHtml() +
      '<h2>1. 손익 요약</h2><table><tbody><tr><th>매출</th><td class="num">' + fmtN(f.rev) + '</td></tr><tr><th>카드·통장 지출</th><td class="num">' + fmtN(f.exp) + '</td></tr>' +
      '<tr><th>인건비(총인건비)</th><td class="num">' + fmtN(f.tot.totalCost) + '</td></tr><tr><th>영업이익(참고)</th><td class="num">' + fmtN(f.op) + '</td></tr>' +
      '<tr><th>보유 현금</th><td class="num">' + fmtN(f.cash) + '</td></tr><tr><th>현금 소진율(잔여 개월)</th><td class="num">' + f.runway + '개월</td></tr></tbody></table>' +
      '<h2>2. 항목별 예산 대비 실제</h2><table><thead><tr><th>항목</th><th class="num">예산</th><th class="num">실제</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="a4-sign">' + todayYMD() + '<br>' + esc(profile().company || '') + ' 대표 ' + esc(profile().owner || '') + '</div>' +
      a4Note('※ 이 보고서는 로컬 입력값(거래내역·급여대장·예산 입력)을 단순 집계한 참고 자료이며 회계·세무 자문이 아닙니다.');
    H.printDoc('월간 재무 보고서', html);
  };

  /* ---- 38-5 현장 모바일 승인 대시보드 (1분 지시 · 초안 승인 · 체크) ---- */
  function modOut385() {
    var today = todayYMD();
    var ins = L('instructions');
    var insHtml = ins.slice().reverse().map(function (x) {
      var stc = x.status === '완료' ? 'emerald' : (x.status === '확인' ? 'blue' : 'gold');
      return '<div class="u-mob-card"><div class="u-mob-top"><b>' + esc(x.to || '—') + '</b> ' + tag(x.status, stc) + '<span class="u-mut">' + esc(x.ts || '') + '</span></div>' +
        '<p>' + esc(x.text) + '</p>' +
        '<div class="form-row" style="margin:0">' +
        (x.status === '지시됨' ? '<button type="button" class="btn tiny ghost" data-ub="ins-check" data-id="' + x.id + '">확인</button>' : '') +
        (x.status !== '완료' ? '<button type="button" class="btn tiny primary" data-ub="ins-done" data-id="' + x.id + '">완료</button>' : '') +
        '<button type="button" class="btn tiny ghost" data-ub="del-ins" data-id="' + x.id + '">' + ic('trash', 'sm') + '</button></div></div>';
    }).join('') || '<div class="u-info">등록된 지시가 없습니다.</div>';

    var apprPending = L('approvals').filter(function (a) { return a.status === '대기'; });
    var trPending = L('transfers').filter(function (t) { return t.status === '승인대기'; });
    var pendHtml = apprPending.map(function (a) {
      return '<div class="u-mob-card"><div class="u-mob-top"><b>결재 · ' + esc(a.title) + '</b>' + tag('대기', 'gold') + '</div><p>' + esc(a.to) + ' · <b>' + fmtN(a.amount) + '원</b><br><span class="u-mut">' + esc(a.reason || '') + '</span></p>' +
        '<div class="form-row" style="margin:0"><button type="button" class="btn tiny primary" data-ub="ap-approve" data-id="' + a.id + '">승인</button><button type="button" class="btn tiny ghost" data-ub="ap-reject" data-id="' + a.id + '">반려</button></div></div>';
    }).join('') + trPending.map(function (t) {
      return '<div class="u-mob-card"><div class="u-mob-top"><b>송금 · ' + esc(t.kind) + ' ' + esc(t.to) + '</b>' + tag('승인대기', 'gold') + '</div><p><b>' + fmtN(t.amount) + '원</b> · ' + esc(t.day) + '</p>' +
        '<div class="form-row" style="margin:0"><button type="button" class="btn tiny primary" data-ub="tr-approve" data-id="' + t.id + '">승인 체크</button><button type="button" class="btn tiny ghost" data-ub="tr-pending" data-id="' + t.id + '">보류</button></div></div>';
    }).join('') || '<div class="u-ok">지금 승인 대기 중인 초안이 없습니다.</div>';

    var dls = H.getDeadlines(today).slice(0, 5);
    var tDone = 0;
    var dlHtml = dls.map(function (d, i) {
      var k = 'today:' + today + ':' + i;
      if (CK(k)) tDone++;
      var info = dd(d.date);
      return '<label class="check u-chk u-chk-row"><input type="checkbox" data-uchk="' + esc(k) + '"' + (CK(k) ? ' checked' : '') + '><span><b>' + esc(d.title) + '</b><small>' + esc(d.date) + ' (' + weekdayKR(d.date) + ') · ' + esc(d.sub || '') + '</small></span><span class="dday ' + info.cls + '">' + info.label + '</span></label>';
    }).join('') || '<div class="u-info">오늘 마감 항목이 없습니다.</div>';

    var inner =
      meter(tDone, dls.length || 1, '오늘 체크 ' + tDone + ' / ' + dls.length) +
      '<div class="u-two-col" style="margin-top:12px"><div>' +
      '<div class="mini-head">' + ic('send', 'sm') + ' 1분 지시 (현장에 바로 전달할 한 줄)</div>' +
      '<div class="form-row">' + fld('대상', inp('ins.to', '', 'placeholder="예: 이영호"')) + '</div>' +
      '<label class="field"><span>지시 내용</span>' + inp('ins.text', '', 'placeholder="예: 3번 출입문 시건 상태 사진으로 올려줘"') + '</label>' +
      '<div class="form-row" style="margin-top:6px"><button type="button" class="btn primary small" data-ub="ins-add"><span class="btn-ic">' + ic('plus', 'sm') + '</span> 지시 등록</button></div>' +
      '<div class="u-mob-list" style="margin-top:8px">' + insHtml + '</div>' +
      '</div><div>' +
      '<div class="mini-head">' + ic('checkCircle', 'sm') + ' 초안 승인 대기 (' + (apprPending.length + trPending.length) + '건)</div>' +
      '<div class="u-mob-list">' + pendHtml + '</div>' +
      '<div class="mini-head" style="margin-top:14px">' + ic('bell', 'sm') + ' 오늘 체크 (다가오는 마감 한눈에)</div>' +
      dlHtml +
      '<p class="hint">현장에서 폰으로 열어 지시를 등록하고, 초안(결재·송금)을 승인·보류하고, 마감 항목을 체크하는 <b>모바일 승인 대시보드</b>입니다. 실제 이체·문자 발송은 하지 않습니다 — 지시·문자는 직접 전달하세요.</p>' +
      '</div></div>';
    return modCard('38-5', 'mobile', '현장 모바일 승인 대시보드 (1분 지시 · 초안 승인 · 체크)', '폰에서 볼 수 있는 큰 카드형 승인 화면', inner);
  }
  UB['ins-add'] = function () {
    if (!F('ins.text', '').trim()) { toast('지시 내용을 입력하세요'); return; }
    mut('현장 1분 지시 등록', function () {
      L('instructions').push({ id: uid('in'), to: F('ins.to', '') || '현장', text: F('ins.text', '').trim(), status: '지시됨', ts: todayYMD() + ' ' + new Date().toTimeString().slice(0, 5) });
      ['ins.text'].forEach(function (k) { V().fields[k] = ''; });
    });
    renderZone('outsource'); toast('지시를 등록했습니다');
  };
  UB['ins-check'] = function (el, id) { mut('지시 확인 처리', function () { var x = L('instructions').filter(function (i) { return i.id === id; })[0]; if (x) x.status = '확인'; }); renderZone('outsource'); };
  UB['ins-done'] = function (el, id) { mut('지시 완료 처리', function () { var x = L('instructions').filter(function (i) { return i.id === id; })[0]; if (x) x.status = '완료'; }); renderZone('outsource'); };
  UB['del-ins'] = function (el, id) { mut('지시 삭제', function () { V().lists.instructions = L('instructions').filter(function (i) { return i.id !== id; }); }); renderZone('outsource'); };

  ZR['outsource'] = function () {
    return '<div class="u-zone-intro">' + tag('v2.0 업그레이드', 'violet') + ' 외주·MCP·승인 모듈 5개 · 10-3 권한별 청구서·이체 차단 · 21-1 관리형 대행 플랜 · 26-3 AI 비서 전달 패키지 · 29-2 MCP 전자결재·월 결산·예산 · 38-5 모바일 승인 대시보드</div>' +
      modOut103() + modOut211() + modOut263() + modOut292() + modOut385();
  };

  window.SMBU = {
    version: '2.0.0',
    renderAll: renderAllU,
    renderZone: renderZone,
    undoLast: undoLast,
    state: V,
    items: ['6-1', '9-1', '9-5', '10-3', '10-4', '10-5', '14-2', '15-1', '15-2', '15-4', '17-1', '18-4', '19-5', '21-1', '21-4', '22-2', '26-3', '29-2', '29-4', '32-4', '33-1', '37-1', '37-2', '38-5', '40-3']
  };
  /* ============================================================
     이벤트 위임 · 사진 첨부 · 초기화
     ============================================================ */
  var inputTimer = null;

  function onInput(ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    if (t.id === 'uzFlPhoto' || t.id === 'uzRcPhoto') return;
    if (t.hasAttribute('data-uledit')) {
      var p = t.getAttribute('data-uledit').split('|');
      var row = L(p[0]).filter(function (x) { return x.id === p[1]; })[0];
      if (row) { row[p[2]] = (t.type === 'checkbox') ? t.checked : t.value; save(); }
      return;
    }
    var k = t.getAttribute('data-uf');
    if (k === null) return;
    V().fields[k] = (t.type === 'checkbox') ? t.checked : t.value;
    save();
    var z = activeZone();
    if (ZONES.indexOf(z) >= 0) {
      clearTimeout(inputTimer);
      inputTimer = setTimeout(function () { rerenderKeepFocus(z); }, 260);
    }
  }
  function onChange(ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    if (t.id === 'uzFlPhoto' || t.id === 'uzRcPhoto') { handlePhoto(t); return; }
    var z = activeZone();
    if (t.hasAttribute('data-uchk')) {
      V().checks[t.getAttribute('data-uchk')] = t.checked; save();
      if (ZONES.indexOf(z) >= 0) renderZone(z);
      return;
    }
    if (t.hasAttribute('data-uledit')) {
      var p = t.getAttribute('data-uledit').split('|');
      var row = L(p[0]).filter(function (x) { return x.id === p[1]; })[0];
      if (row) {
        row[p[2]] = (t.type === 'checkbox') ? t.checked : t.value;
        save();
        if (ZONES.indexOf(z) >= 0) { clearTimeout(inputTimer); rerenderKeepFocus(z); }
      }
      return;
    }
    if (t.hasAttribute('data-uf')) {
      var k = t.getAttribute('data-uf');
      V().fields[k] = (t.type === 'checkbox') ? t.checked : t.value;
      save();
      if (ZONES.indexOf(z) >= 0) { clearTimeout(inputTimer); rerenderKeepFocus(z); }
    }
  }
  function onClickU(ev) {
    var t = ev.target.closest ? ev.target.closest('[data-ub]') : null;
    if (!t) return;
    var b = t.getAttribute('data-ub');
    var id = t.getAttribute('data-id') || '';
    if (UB[b]) { ev.preventDefault(); UB[b](t, id); }
  }
  function handlePhoto(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    var isFl = input.id === 'uzFlPhoto';
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 640, w = img.width, h = img.height, sc = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
        try { c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); } catch (e) {}
        var data;
        try { data = c.toDataURL('image/jpeg', 0.72); } catch (e) { data = ''; }
        if (isFl) PHOTO.fl = data; else PHOTO.rc = data;
        renderZone(isFl ? 'corpadmin' : 'receipts');
        toast('사진을 첨부했습니다 (브라우저에서 자동 축소 · 인쇄 PDF에 포함)');
      };
      img.onerror = function () { toast('이미지를 읽을 수 없습니다'); };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function onToggle(ev) {
    var t = ev.target;
    if (!t || !t.matches || !t.matches('details.add-box')) return;
    var zEl = t.closest ? t.closest('[id^="uz-"]') : null;
    if (!zEl) return;
    var z = zEl.id.slice(3);
    if (ZONES.indexOf(z) < 0) return;
    var ds = zEl.querySelectorAll('details.add-box');
    var idx = Array.prototype.indexOf.call(ds, t);
    if (idx < 0) return;
    V().fields['ui.open.' + z + '.' + idx] = !!t.open;
    save();
  }

  function boot() {
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('click', onClickU);
    document.addEventListener('toggle', onToggle, true);
    try { V(); renderAllU(); } catch (e) { if (window.console) console.error('[SMBU]', e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
