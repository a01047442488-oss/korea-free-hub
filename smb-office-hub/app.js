/* 소기업총무실 (SMB Office Hub) v2.2 — 앱 로직 (v1.0 코어 + v2.0 업그레이드 모듈은 upgrade.js + v2.1 AI 도입 진단은 aidx.js + v2.2 용역·계약 누수 보드는 leakboard.js)
   모든 데이터는 브라우저 localStorage에만 저장되며 외부로 전송하지 않습니다.
   외부 CDN·웹폰트·외부 이미지·외부 API 요청 0건. */
(function () {
  'use strict';

  var SMB = window.SMB;
  var META = SMB.META;
  var G = SMB.GLYPHS;

  /* ============================================================
     1. 공통 유틸
     ============================================================ */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function ic(name, cls) {
    var g = G[name] || G.doc;
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + g + '</svg>';
  }
  function fmtN(n) { n = Math.round(Number(n) || 0); return n.toLocaleString('ko-KR'); }
  function fmtW(n) { return fmtN(n) + '원'; }
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = Number(String(v == null ? '' : v).replace(/,/g, '').replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toYMD(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYMD(s) {
    if (!s) return null;
    var p = String(s).slice(0, 10).split('-');
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return isNaN(d.getTime()) ? null : d;
  }
  function todayYMD() { return toYMD(new Date()); }
  function addDays(ymd, n) {
    var d = parseYMD(ymd); if (!d) return '';
    d.setDate(d.getDate() + n);
    return toYMD(d);
  }
  function diffDays(from, to) {
    var a = parseYMD(from), b = parseYMD(to);
    if (!a || !b) return null;
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  }
  function nextMonthlyDay(day, today) {
    var t = parseYMD(today) || new Date();
    day = Math.max(1, Math.min(31, Number(day) || 10));
    var y = t.getFullYear(), m = t.getMonth();
    var cand = new Date(y, m, day);
    if (toYMD(cand) < today) cand = new Date(y, m + 1, day);
    return toYMD(cand);
  }
  function ddayInfo(dateStr, today) {
    var days = diffDays(today || todayYMD(), dateStr);
    if (days === null) return { days: null, label: '—', cls: 'calm' };
    var cls, label;
    if (days < 0) { cls = 'over'; label = 'D+' + Math.abs(days) + ' 지남'; }
    else if (days === 0) { cls = 'urgent'; label = 'D-DAY'; }
    else { cls = days <= 7 ? 'urgent' : (days <= 30 ? 'warn' : (days <= 90 ? 'soon' : 'calm')); label = 'D-' + days; }
    return { days: days, label: label, cls: cls };
  }
  function weekdayKR(ymd) { var d = parseYMD(ymd); return d ? ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] : ''; }
  function nextBusinessDay(ymd) {
    var d = parseYMD(ymd); if (!d) return '';
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    return toYMD(d);
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function downloadFile(name, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1200);
  }
  function csvCell(v) {
    v = String(v == null ? '' : v);
    if (/[",\r\n]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
    return v;
  }
  function toCSVBOM(rows) {
    return '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove(); toast(okMsg || '복사했습니다');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다'); }).catch(fallback);
    } else fallback();
  }
  function injectIcons(root) {
    $$('[data-ic]', root || document).forEach(function (el) {
      if (!el.querySelector('svg')) el.innerHTML = ic(el.getAttribute('data-ic'), el.getAttribute('data-ic-cls') || '');
    });
  }

  /* ============================================================
     2. 상태(localStorage)
     ============================================================ */
  var state = null;
  var currentPayMonth = todayYMD().slice(0, 7);
  var staffFilter = 'all';
  var expMonthFilter = 'all';
  var expUncatOnly = false;
  var currentDoc = 'contract';
  var taxYear = Number(todayYMD().slice(0, 4));
  var taxMonth = 'all';
  var editingExpiryId = null;
  var editingPlacementId = null;
  var aiMessages = [];

  function defaultState() {
    return {
      v: 1,
      profile: clone(SMB.SAMPLE_PROFILE),
      rates: clone(SMB.DEFAULT_RATES),
      settings: { fs: 0, payrollFiling: 'monthly' },
      employees: clone(SMB.SAMPLE_EMPLOYEES),
      placements: clone(SMB.SAMPLE_PLACEMENTS),
      transactions: clone(SMB.SAMPLE_TRANSACTIONS),
      expiries: clone(SMB.SAMPLE_EXPIRIES),
      payroll: {},
      taxChecks: {},
      checklist: {},
      docFields: {},
      v2: null /* v2.0 업그레이드 모듈(upgrade.js)이 state.v2 아래에 25개 모듈 데이터를 저장 */
    };
  }
  function blankState() {
    var s = defaultState();
    s.profile = { company: '', owner: '', bizNo: '', taxOffice: '', policeStation: '', address: '', phone: '', payrollDay: 10, memo: '' };
    s.employees = []; s.placements = []; s.transactions = []; s.expiries = [];
    s.payroll = {}; s.taxChecks = {}; s.checklist = {}; s.docFields = {};
    return s;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(META.storageKey);
      if (!raw) return defaultState();
      var st = JSON.parse(raw);
      var d = defaultState();
      Object.keys(d).forEach(function (k) { if (st[k] === undefined) st[k] = d[k]; });
      st.profile = Object.assign({}, d.profile, st.profile || {});
      st.rates = Object.assign({}, d.rates, st.rates || {});
      st.settings = Object.assign({}, d.settings, st.settings || {});
      st.payroll = st.payroll || {}; st.taxChecks = st.taxChecks || {}; st.checklist = st.checklist || {}; st.docFields = st.docFields || {};
      if (st.v2 && typeof st.v2 !== 'object') st.v2 = null;
      return st;
    } catch (e) { return defaultState(); }
  }
  function save() {
    try { localStorage.setItem(META.storageKey, JSON.stringify(state)); }
    catch (e) { toast('브라우저 저장 공간을 사용할 수 없습니다'); }
  }

  /* ============================================================
     3. 계산 로직 — 모두 참고용 계산
     ============================================================ */
  function roleInfo(id) {
    for (var i = 0; i < SMB.ROLES.length; i++) if (SMB.ROLES[i].id === id) return SMB.ROLES[i];
    return SMB.ROLES[0];
  }
  function empById(id) {
    for (var i = 0; i < state.employees.length; i++) if (state.employees[i].id === id) return state.employees[i];
    return null;
  }
  function getActiveEmployees() { return state.employees.filter(function (e) { return e.status !== '퇴사'; }); }
  function getGuards() { return state.employees.filter(function (e) { return roleInfo(e.role).guard && e.status !== '퇴사'; }); }

  /* 4대보험 부담금 (참고 요율, 설정에서 수정 가능) */
  function calcInsurance(base, rates) {
    base = Math.max(0, num(base));
    var r = rates || state.rates;
    var pension = Math.round(base * num(r.pension) / 100);
    var health = Math.round(base * num(r.health) / 100);
    var ltc = Math.round(health * num(r.ltc) / 100);
    var empW = Math.round(base * num(r.empWorker) / 100);
    var empE = Math.round(base * num(r.empEmployer) / 100) + Math.round(base * num(r.empStab) / 100);
    var indE = Math.round(base * num(r.industrial) / 100);
    var wTotal = pension + health + ltc + empW;
    var eTotal = pension + health + ltc + empE + indE;
    return {
      base: base,
      worker: { pension: pension, health: health, ltc: ltc, employment: empW, industrial: 0, total: wTotal },
      employer: { pension: pension, health: health, ltc: ltc, employment: empE, industrial: indE, total: eTotal }
    };
  }

  /* 근로소득세 참고 추정 (간이세액표가 아닌 단순 추정 — 직접 덮어쓰기 가능) */
  function estimateMonthlyIncomeTax(monthlyTaxable, dependents) {
    monthlyTaxable = Math.max(0, num(monthlyTaxable));
    if (monthlyTaxable <= 0) return 0;
    var annual = monthlyTaxable * 12;
    var ded;
    if (annual <= 5000000) ded = annual * 0.7;
    else if (annual <= 15000000) ded = 3500000 + (annual - 5000000) * 0.5;
    else if (annual <= 45000000) ded = 7500000 + (annual - 15000000) * 0.15;
    else if (annual <= 100000000) ded = 12000000 + (annual - 45000000) * 0.10;
    else ded = 14750000 + (annual - 100000000) * 0.05;
    var personal = 1500000 * Math.max(1, num(dependents) || 1);
    var pensionDed = annual * 0.045;
    var taxBase = Math.max(0, annual - ded - personal - pensionDed);
    var tax;
    if (taxBase <= 14000000) tax = taxBase * 0.06;
    else if (taxBase <= 50000000) tax = taxBase * 0.15 - 1260000;
    else if (taxBase <= 88000000) tax = taxBase * 0.24 - 5760000;
    else if (taxBase <= 150000000) tax = taxBase * 0.35 - 15440000;
    else if (taxBase <= 300000000) tax = taxBase * 0.38 - 19940000;
    else if (taxBase <= 500000000) tax = taxBase * 0.40 - 25940000;
    else if (taxBase <= 1000000000) tax = taxBase * 0.42 - 35940000;
    else tax = taxBase * 0.45 - 65940000;
    var credit;
    if (tax <= 1300000) credit = tax * 0.55;
    else credit = 715000 + (tax - 1300000) * 0.30;
    var cap = annual <= 33000000 ? 740000 : (annual <= 70000000 ? 660000 : 500000);
    credit = Math.min(credit, cap);
    tax = Math.max(0, tax - credit);
    return Math.round(tax / 12 / 10) * 10;
  }

  function payDefaults(emp) {
    return {
      base: num(emp.insBase),
      meal: emp.role === 'parttime' ? 100000 : 200000,
      car: 0, ot: 0, night: 0, holiday: 0, bonus: 0,
      otHours: 0, nightHours: 0, holidayHours: 0,
      watchman: !!emp.watchman, taxOverride: null, localOverride: null
    };
  }
  function payRec(empId, ym, create) {
    if (create) {
      if (!state.payroll[ym]) state.payroll[ym] = {};
      if (!state.payroll[ym][empId]) state.payroll[ym][empId] = {};
    }
    return (state.payroll[ym] && state.payroll[ym][empId]) || {};
  }
  function computePayRow(emp, ym) {
    var d = payDefaults(emp);
    var rec = payRec(emp.id, ym, false);
    var v = {
      base: rec.base != null ? num(rec.base) : d.base,
      meal: rec.meal != null ? num(rec.meal) : d.meal,
      car: rec.car != null ? num(rec.car) : d.car,
      ot: rec.ot != null ? num(rec.ot) : 0,
      night: rec.night != null ? num(rec.night) : 0,
      holiday: rec.holiday != null ? num(rec.holiday) : 0,
      bonus: rec.bonus != null ? num(rec.bonus) : 0,
      watchman: rec.watchman != null ? !!rec.watchman : d.watchman
    };
    var mealEx = Math.max(0, v.meal - 200000);
    var carEx = Math.max(0, v.car - 200000);
    var nonTax = Math.min(v.meal, 200000) + Math.min(v.car, 200000);
    var taxable = v.base + v.ot + v.night + v.holiday + v.bonus + mealEx + carEx;
    var gross = taxable + nonTax;
    var ins = calcInsurance(emp.insBase, state.rates);
    var tax = (rec.taxOverride !== null && rec.taxOverride !== undefined && rec.taxOverride !== '')
      ? num(rec.taxOverride) : estimateMonthlyIncomeTax(taxable, 1);
    var local = (rec.localOverride !== null && rec.localOverride !== undefined && rec.localOverride !== '')
      ? num(rec.localOverride) : Math.floor(tax * 0.1 / 10) * 10;
    var deduct = ins.worker.total + tax + local;
    var net = gross - deduct;
    var totalCost = gross + ins.employer.total;
    return {
      emp: emp, v: v, gross: gross, taxable: taxable, nonTax: nonTax, mealEx: mealEx, carEx: carEx,
      ins: ins, tax: tax, local: local, deduct: deduct, net: net, totalCost: totalCost
    };
  }
  function payrollMonthTotals(ym) {
    var act = getActiveEmployees();
    var tot = { count: act.length, gross: 0, nonTax: 0, taxable: 0, workerIns: 0, employer: 0, tax: 0, local: 0, deduct: 0, net: 0, totalCost: 0, rows: [] };
    act.forEach(function (emp) {
      var r = computePayRow(emp, ym);
      tot.rows.push(r);
      tot.gross += r.gross; tot.nonTax += r.nonTax; tot.taxable += r.taxable;
      tot.workerIns += r.ins.worker.total; tot.employer += r.ins.employer.total;
      tot.tax += r.tax; tot.local += r.local; tot.deduct += r.deduct; tot.net += r.net; tot.totalCost += r.totalCost;
    });
    return tot;
  }

  /* 연차 발생·잔여·연차수당 참고 계산 (근로기준법 제60조 참고) */
  function calcAnnualLeave(hireYMD, refYMD, usedDays, monthlyWage, dayHours) {
    var hire = parseYMD(hireYMD), ref = parseYMD(refYMD);
    if (!hire || !ref || ref < hire) return null;
    var totalDays = diffDays(hireYMD, refYMD);
    var fullYears = 0;
    var probe = new Date(hire.getFullYear(), hire.getMonth(), hire.getDate());
    while (true) {
      probe.setFullYear(probe.getFullYear() + 1);
      if (probe > ref) break;
      fullYears++;
    }
    var accrued = 0, phase = '';
    if (fullYears < 1) {
      // 1년 미만: 매월 개근 시 1일 (입사일 기준으로 지난 개월 수, 최대 11일)
      var months = Math.floor(totalDays / 30);
      // 정확한 개월 수: 입사일의 매월 같은 날이 지날 때마다 1일
      months = 0;
      var mprobe = new Date(hire.getFullYear(), hire.getMonth(), hire.getDate());
      for (var i = 0; i < 11; i++) {
        mprobe.setMonth(mprobe.getMonth() + 1);
        if (mprobe <= ref) months++; else break;
      }
      accrued = Math.min(11, months);
      phase = 'under1';
    } else {
      accrued = Math.min(25, 15 + Math.floor((fullYears - 1) / 2));
      phase = 'over1';
    }
    var used = Math.max(0, num(usedDays));
    var remain = Math.max(0, accrued - used);
    var hours = num(dayHours) || 8;
    var monthly = Math.max(0, num(monthlyWage));
    var dailyWage = Math.round(monthly / 209 * hours);
    var allowance = Math.round(dailyWage * remain);
    return { totalDays: totalDays, years: fullYears, phase: phase, accrued: accrued, used: used, remain: remain, dailyWage: dailyWage, allowance: allowance };
  }

  /* 퇴직금 참고 계산 */
  function calcSeverance(hireYMD, retireYMD, avgMonthlyWage, days3M, ordinaryWage) {
    var hire = parseYMD(hireYMD), ret = parseYMD(retireYMD);
    if (!hire || !ret || ret < hire) return null;
    var inDays = diffDays(hireYMD, retireYMD) + 1;
    var eligible = inDays >= 365;
    var total3 = Math.max(0, num(avgMonthlyWage)) * 3;
    var d = num(days3M) || 92;
    var dailyAvg = d > 0 ? total3 / d : 0;
    var dailyOrd = num(ordinaryWage) > 0 ? (num(ordinaryWage) / 209 * 8) : 0;
    var useOrdinary = dailyOrd > dailyAvg;
    var dailyUsed = useOrdinary ? dailyOrd : dailyAvg;
    var sev = eligible ? dailyUsed * 30 * (inDays / 365) : 0;
    return {
      inDays: inDays, years: inDays / 365, eligible: eligible, dailyAvg: dailyAvg, dailyOrd: dailyOrd,
      useOrdinary: useOrdinary, dailyUsed: dailyUsed, severance: Math.round(sev)
    };
  }

  /* 카드·통장 내역 자동 분류 */
  function classify(merchant) {
    var s = String(merchant || '').toUpperCase();
    for (var i = 0; i < SMB.CATEGORY_RULES.length; i++) {
      var r = SMB.CATEGORY_RULES[i];
      for (var j = 0; j < r.kw.length; j++) {
        if (s.indexOf(String(r.kw[j]).toUpperCase()) >= 0) return r.name;
      }
    }
    return '미분류';
  }
  function catOf(t) { return t.category || classify(t.merchant); }
  function accountOf(cat) {
    if (cat === '미분류') return '미분류(검토 필요)';
    for (var i = 0; i < SMB.CATEGORY_RULES.length; i++) if (SMB.CATEGORY_RULES[i].name === cat) return SMB.CATEGORY_RULES[i].account;
    return cat;
  }
  function evidenceInfo(t) {
    var cat = catOf(t);
    if (cat === '미분류') return { cls: 'coral', label: '미분류 — 계정과목 지정 필요', row: 'row-urgent' };
    var d = parseYMD(t.date);
    var dow = d ? d.getDay() : -1;
    var hh = t.time ? Number(String(t.time).slice(0, 2)) : null;
    var weekend = (dow === 0 || dow === 6);
    var night = (hh !== null && isFinite(hh) && (hh >= 22 || hh < 6));
    if (t.amount > 30000 && (weekend || night)) {
      return { cls: 'coral', label: '적격증빙 주의' + (weekend ? ' · 주말' : '') + (night ? ' · 심야' : ''), row: 'row-urgent' };
    }
    if (t.amount > 30000) return { cls: 'gold', label: '3만원 초과 · 증빙 확인', row: 'row-warn' };
    return { cls: 'slate', label: '소액(3만원 이하)', row: '' };
  }

  /* 경비원 배치신고 기한 */
  function placementDeadline(pl) {
    if (!pl) return '';
    if (pl.type === '배치폐지') return pl.endDate ? addDays(pl.endDate, 7) : '';
    var emp = empById(pl.empId);
    var special = pl.kind === '특수경비' || pl.kind === '집단민원 우려' || (emp && roleInfo(emp.role).special);
    if (special) return pl.startDate || '';
    return pl.startDate ? addDays(pl.startDate, 7) : '';
  }
  function placementRuleLabel(pl) {
    if (pl.type === '배치폐지') return '폐지한 날부터 7일 이내';
    var emp = empById(pl.empId);
    if (pl.kind === '특수경비' || pl.kind === '집단민원 우려' || (emp && roleInfo(emp.role).special)) return '배치 전까지 (특수·집단민원)';
    return '배치 후 7일 이내';
  }
  function placementSpecial(pl) {
    var emp = empById(pl.empId);
    return pl.kind === '특수경비' || pl.kind === '집단민원 우려' || !!(emp && roleInfo(emp.role).special);
  }

  /* 세무 캘린더 일정 생성 */
  var MONTHLY_TAX = {};
  function generateTaxItems(year) {
    year = Number(year);
    var items = [];
    function push(month, day, title, desc, cat, icon, monthly) {
      items.push({ key: 't' + year + '-' + month + '-' + day + '-' + items.length, month: month, day: day, date: year + '-' + pad2(month) + '-' + pad2(day), title: title, desc: desc, cat: cat, icon: icon || 'doc', monthly: !!monthly });
    }
    var prevLabel = ['12월', '1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월'];
    for (var m = 1; m <= 12; m++) {
      push(m, 10, prevLabel[m - 1] + '분 원천세 신고·납부', '근로소득세·지방소득세 — 홈택스(원천세)·위택스(지방소득세). 20인 이하 사업장은 반기납(1·7월 10일) 가능', '원천세', 'receipt', true);
      push(m, 10, prevLabel[m - 1] + '분 4대보험료 납부', '국민연금·건강보험·장기요양·고용·산재 — 4대사회보험 정보연계센터·각 공단', '4대보험', 'shield', true);
    }
    push(1, 25, '부가가치세 2기 확정신고·납부 (전년 10~12월)', '법인·개인 일반과세자 — 홈택스', '부가세', 'building2');
    push(2, 10, '연말정산 원천징수이행상황신고 (2월분 급여 지급 시)', '근로자 연말정산 결과 반영 — 홈택스', '연말정산', 'calculator');
    push(3, 10, '근로소득 지급명세서 제출 (전년도분)', '근로·퇴직소득 지급명세서 — 홈택스', '지급명세서', 'doc');
    push(3, 10, '건강보험 보수총액 신고 (전년도분)', '국민건강보험공단 — 4월분 건강보험료 정산 반영', '4대보험', 'idCard');
    push(3, 31, '법인세 신고·납부 (12월 결산)', '사업연도 종료 후 3개월 이내 — 홈택스', '법인세', 'coins');
    push(4, 25, '부가가치세 1기 예정신고·납부 (1~3월)', '법인은 예정신고 의무, 개인 일반과세자는 예정고지 — 홈택스', '부가세', 'building2');
    push(4, 30, '법인 지방소득세 신고·납부', '법인세 신고 후 1개월 이내 — 위택스', '법인세', 'law');
    push(5, 31, '종합소득세·양도소득세 신고 (대표자·개인사업자 해당 시)', '개인 소득 신고 — 홈택스', '소득세', 'pen');
    push(7, 25, '부가가치세 1기 확정신고·납부 (4~6월)', '홈택스', '부가세', 'building2');
    push(8, 31, '법인세 중간예납', '직전 사업연도 법인세의 1/2 — 홈택스', '법인세', 'coins');
    push(10, 25, '부가가치세 2기 예정신고·납부 (7~9월)', '법인 예정신고 — 홈택스', '부가세', 'building2');
    items.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    return items;
  }
  MONTHLY_TAX.items = generateTaxItems;

  /* D-Day 마감 레이더 */
  function getDeadlines(today) {
    today = today || todayYMD();
    var out = [];
    var t = parseYMD(today) || new Date();
    var active = getActiveEmployees();
    var monthly = nextMonthlyDay(10, today);
    out.push({ title: '원천세 신고·납부', sub: '전월 급여분 근로소득세·지방소득세 · 홈택스', date: monthly, icon: 'receipt', tab: 'payroll' });
    out.push({ title: '4대보험료 납부', sub: '국민연금·건강보험·장기요양·고용·산재 · 매월 10일', date: monthly, icon: 'shield', tab: 'taxcal' });
    var payDay = Math.min(31, Math.max(1, num(state.profile.payrollDay) || 10));
    out.push({ title: '급여 지급일', sub: '급여명세서 교부 · 대상 ' + active.length + '명', date: nextMonthlyDay(payDay, today), icon: 'wallet', tab: 'payroll' });
    var ty = t.getFullYear();
    var ty2 = t.getFullYear() + 1;
    var items = generateTaxItems(ty).concat(generateTaxItems(ty2));
    var upcoming = items.filter(function (it) { return !it.monthly && it.date >= today; }).slice(0, 2);
    upcoming.forEach(function (it) { out.push({ title: it.title, sub: it.cat + ' · ' + it.desc, date: it.date, icon: it.icon, tab: 'taxcal' }); });
    state.placements.filter(function (p) { return !p.submitted; }).forEach(function (p) {
      var dl = placementDeadline(p); if (!dl) return;
      var emp = empById(p.empId);
      out.push({
        title: (p.type === '배치폐지' ? '배치폐지 신고' : '경비원 배치신고') + ' — ' + (emp ? emp.name : '경비원'),
        sub: esc(p.site || '') + ' · ' + placementRuleLabel(p), date: dl, icon: 'shield', tab: 'security'
      });
    });
    state.expiries.forEach(function (x) {
      if (x.dueDate) out.push({ title: x.title, sub: '만료일 대장 · ' + x.category + (x.owner ? ' · ' + x.owner : ''), date: x.dueDate, icon: 'hourglass', tab: 'dashboard' });
    });
    getGuards().forEach(function (e) {
      if (e.edu && e.edu.nextDate) out.push({ title: '직무교육 예정 — ' + e.name, sub: (e.edu.institution || '교육기관') + ' · 차기 교육', date: e.edu.nextDate, icon: 'book', tab: 'security' });
    });
    out.forEach(function (o) { o.days = diffDays(today, o.date); });
    out.sort(function (a, b) { return a.days - b.days; });
    return out;
  }

  /* ============================================================
     4. 렌더링 — 탭 · 히어로
     ============================================================ */
  var TABS = [
    { id: 'dashboard', label: '오늘의 총무', icon: 'dashboard' },
    { id: 'staff', label: '직원·4대보험', icon: 'users' },
    { id: 'payroll', label: '급여·원천세', icon: 'wallet' },
    { id: 'security', label: '경비업·경찰서', icon: 'shield' },
    { id: 'expenses', label: '법인카드 분류', icon: 'card' },
    { id: 'taxcal', label: '세무 캘린더', icon: 'calendar' },
    { id: 'docs', label: '문서 양식', icon: 'doc' },
    { id: 'taxaudit', label: '세무점검·결산', icon: 'search' },
    { id: 'cashflow', label: '자금·미수·송금', icon: 'coins' },
    { id: 'hrplus', label: '근태·채용·홍보', icon: 'userPlus' },
    { id: 'corpadmin', label: '법인행정·현장', icon: 'building2' },
    { id: 'receipts', label: '영수증·경리마감', icon: 'receipt' },
    { id: 'outsource', label: '외주·MCP·승인', icon: 'send' },
    { id: 'assistant', label: 'AI 총무 비서', icon: 'robot' },
    { id: 'aidx', label: 'AI 도입 진단', icon: 'target' },
    { id: 'leakboard', label: '용역·계약 누수', icon: 'contract' },
    { id: 'agentdesk', label: '승인형 총무', icon: 'robot' },
    { id: 'compare', label: '비교·공식포털', icon: 'scales' },
    { id: 'settings', label: '설정·백업', icon: 'gear' }
  ];
  function buildTabs() {
    $('#tabbar').innerHTML = TABS.map(function (t, i) {
      return '<button type="button" class="tab-btn' + (i === 0 ? ' active' : '') + '" role="tab" data-tab="' + t.id + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '">' +
        ic(t.icon, 'sm') + '<span class="tab-num">' + pad2(i + 1) + '</span>' + t.label + '</button>';
    }).join('');
  }
  function switchTab(id) {
    $$('#tabbar .tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === id;
      b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-panel') === id); });
    if (id === 'agentdesk' && window.SMBAGENT && window.SMBAGENT.render) { try { window.SMBAGENT.render(); } catch (e) {} }
    var panel = $('.tab-panel[data-panel="' + id + '"]');
    if (panel) {
      var bar = $('#tabbar');
      var hdr = $('.topbar');
      var off = (hdr ? hdr.getBoundingClientRect().height : 60) + 6;
      if (bar) {
        var top = bar.getBoundingClientRect().top + window.scrollY - off;
        try { window.scrollTo({ top: Math.max(0, top), behavior: 'auto' }); } catch (e) { window.scrollTo(0, Math.max(0, top)); }
      }
    }
  }
  function renderHeroArt() {
    $('#heroVisual').innerHTML =
      '<div class="hero-art">' +
      '<div class="art-core">' + ic('office') + '</div>' +
      '<div class="art-tile t1">' + ic('users') + '<span>직원·4대보험<small>보수월액 자동 연동</small></span></div>' +
      '<div class="art-tile t2">' + ic('wallet') + '<span>급여대장<small>명세서·원천세</small></span></div>' +
      '<div class="art-tile t3">' + ic('shield') + '<span>배치신고 D-7<small>경력조회·교육</small></span></div>' +
      '<div class="art-tile t4">' + ic('card') + '<span>법인카드 분류<small>적격증빙 점검</small></span></div>' +
      '</div>';
  }

  /* ============================================================
     5. 탭 1 — 오늘의 총무 데스크 (+ 만료일 D-Day 대장)
     ============================================================ */
  function kpi(cls, icon, label, value, sub) {
    return '<div class="kpi ' + cls + '"><div class="kpi-label">' + ic(icon, 'sm') + esc(label) + '</div>' +
      '<div class="kpi-value">' + value + '</div><div class="kpi-sub">' + sub + '</div></div>';
  }
  function renderDashboard() {
    var today = todayYMD();
    var ym = today.slice(0, 7);
    var active = getActiveEmployees();
    var guards = getGuards();
    var retired = state.employees.filter(function (e) { return e.status === '퇴사'; }).length;
    var tot = payrollMonthTotals(ym);
    var cards = state.transactions.filter(function (t) { return String(t.date || '').slice(0, 7) === ym; });
    var cardSum = cards.reduce(function (a, t) { return a + num(t.amount); }, 0);
    var unCat = cards.filter(function (t) { return catOf(t) === '미분류'; }).length;
    var pendingPl = state.placements.filter(function (p) { return !p.submitted; });
    var bgPending = guards.filter(function (e) { return !(e.bg && e.bg.status === '결격사유 없음'); }).length;
    var eduSoon = 0;
    guards.forEach(function (e) {
      if (e.edu && e.edu.nextDate) { var dd = diffDays(today, e.edu.nextDate); if (dd !== null && dd <= 30) eduSoon++; }
    });
    var pendingTotal = pendingPl.length + bgPending + eduSoon;
    var wTax = tot.tax + tot.local;
    $('#dashToday').textContent = today + ' (' + weekdayKR(today) + ') 기준 · ' + esc(state.profile.company || '회사 프로필 미입력');
    $('#kpiGrid').innerHTML =
      kpi('blue', 'users', '재직 직원', active.length + '<small>명</small>', '경비원 ' + guards.length + '명 · 퇴사 ' + retired + '명') +
      kpi('emerald', 'coins', '예상 월 총인건비', fmtN(tot.totalCost) + '<small>원</small>', '실지급 ' + fmtN(tot.net) + '원 + 사업주 부담 ' + fmtN(tot.employer) + '원') +
      kpi('gold', 'card', '법인카드 이달 지출', fmtN(cardSum) + '<small>원</small>', cards.length + '건 · 미분류 ' + unCat + '건') +
      kpi('coral', 'shield', '미확인 경비업 체크', pendingTotal + '<small>건</small>', '배치·폐지 ' + pendingPl.length + ' · 경력조회 ' + bgPending + ' · 교육 임박 ' + eduSoon) +
      kpi('violet', 'receipt', '이달 예상 원천세', fmtN(wTax) + '<small>원</small>', '소득세 ' + fmtN(tot.tax) + ' + 지방소득세 ' + fmtN(tot.local));

    var dl = getDeadlines(today).slice(0, 10);
    $('#radarList').innerHTML = dl.map(function (o) {
      var info = ddayInfo(o.date, today);
      return '<div class="radar-item">' +
        '<span class="radar-ic">' + ic(o.icon) + '</span>' +
        '<div class="radar-main"><div class="radar-title">' + esc(o.title) + '</div>' +
        '<div class="radar-sub">' + esc(o.sub || '') + ' · ' + esc(o.date) + ' (' + weekdayKR(o.date) + ')</div></div>' +
        '<span class="dday ' + info.cls + '">' + info.label + '</span>' +
        (o.tab && o.tab !== 'dashboard' ? '<button type="button" class="btn tiny ghost" data-tabjump="' + o.tab + '">열기</button>' : '') +
        '</div>';
    }).join('') || '<div class="empty">' + ic('checkCircle') + '다가오는 마감이 없습니다.</div>';

    $('#quickActions').innerHTML =
      '<button type="button" class="quick-btn" data-action="quick-add-emp">' + ic('userPlus') + '직원 추가</button>' +
      '<button type="button" class="quick-btn" data-tabjump="payroll">' + ic('wallet') + '급여대장 열기</button>' +
      '<button type="button" class="quick-btn" data-tabjump="security">' + ic('shield') + '배치신고 등록</button>' +
      '<button type="button" class="quick-btn" data-tabjump="expenses">' + ic('upload') + '카드 CSV 불러오기</button>' +
      '<button type="button" class="quick-btn" data-tabjump="docs">' + ic('doc') + '문서 양식 만들기</button>' +
      '<button type="button" class="quick-btn" data-tabjump="assistant">' + ic('robot') + 'AI 비서에게 묻기</button>';

    var MODS = [
      ['dashboard', 'dashboard', '오늘의 총무 데스크', 'D-Day 마감 레이더 · KPI · 만료일 대장'],
      ['staff', 'users', '직원 명부 · 4대보험', '직원·보수월액·취득/상실 사전표·연차 계산'],
      ['payroll', 'wallet', '급여대장 · 원천세', '급여명세서·원천세 요약·퇴직금 계산'],
      ['security', 'shield', '경비업 · 경찰서', '배치신고 D-7·경력조회 동의·교육 관리'],
      ['expenses', 'card', '법인카드 · 통장 분류', 'CSV 자동 분류·적격증빙 점검·차트'],
      ['taxcal', 'calendar', '세무 캘린더', '연간 일정·완료 체크·.ics 내려받기'],
      ['docs', 'doc', '문서 양식 10종', '자동 채움 A4 양식·인쇄·HTML·복사'],
      ['assistant', 'robot', 'AI 총무 체크 비서', '규칙 기반 오프라인 도우미'],
      ['taxaudit', 'search', '세무점검 · 결산', '전표 초안·결산 22항목·3자 대조·세무사 자료 추적·신고 준비 키트'],
      ['cashflow', 'coins', '자금 · 미수 · 송금', '단가·정산오차·현금 부족 D-Day·정기 송금 승인·자금 예보·Undo 로그'],
      ['hrplus', 'userPlus', '근태 · 채용 · 홍보', '주휴수당·채용공고 코칭·지원서 요약·QR 출퇴근·홍보 템플릿'],
      ['corpadmin', 'building2', '법인행정 · 현장', '법인 행정 캘린더·경비원 교대·결원 대체·현장 점검일지·안전 승인'],
      ['receipts', 'receipt', '영수증 · 경리마감', '영수증 분류·세금계산서 대조·다통화·경리 21개 마감·대표 승인'],
      ['outsource', 'send', '외주 · MCP · 승인', '권한별 청구서·대행 플랜·AI 전달 패키지·MCP 전자결재·모바일 승인'],
      ['agentdesk', 'sparkle', '승인형 총무 에이전트 (v2.3)', 'HITL 승인 허브·공지 체크리스트 구조화·월말 마감 타임라인 보호·TOP 3 비교'],
      ['compare', 'scales', '비교 · 공식 포털', '카테고리 비교표·공식 기관 13곳 직링크'],
      ['settings', 'gear', '설정 · 백업', '회사 프로필·요율·백업/복원·큰 글씨']
    ];
    $('#moduleGrid').innerHTML = MODS.map(function (m) {
      return '<button type="button" class="module-card" data-tabjump="' + m[0] + '">' + ic(m[1]) +
        '<span><b>' + m[2] + '</b><span>' + m[3] + '</span></span></button>';
    }).join('');

    renderExpiries();
  }

  function expiryClass(days) {
    if (days === null) return 'calm';
    if (days < 0) return 'over';
    if (days <= 7) return 'urgent';
    if (days <= 30) return 'warn';
    if (days <= 90) return 'soon';
    return 'calm';
  }
  function renderExpiries() {
    var today = todayYMD();
    var list = state.expiries.slice().sort(function (a, b) { return String(a.dueDate).localeCompare(String(b.dueDate)); });
    var d7 = 0, d30 = 0, over = 0;
    list.forEach(function (x) { var d = diffDays(today, x.dueDate); if (d !== null) { if (d < 0) over++; if (d <= 7) d7++; if (d <= 30) d30++; } });
    $('#expirySummary').innerHTML =
      '<span class="badge blue">전체 ' + list.length + '건</span>' +
      '<span class="badge coral">D-7 이내 ' + d7 + '건</span>' +
      '<span class="badge gold">D-30 이내 ' + d30 + '건</span>' +
      '<span class="badge slate">기한 지남 ' + over + '건</span>' +
      '<span class="hint" style="margin:0 0 0 4px">D-30 주의 · D-7 긴급 경보</span>';
    $('#expiryList').innerHTML = list.map(function (x) {
      var info = ddayInfo(x.dueDate, today);
      var cls = info.days !== null && info.days < 0 ? 'over' : (info.days !== null && info.days <= 7 ? 'urgent' : (info.days !== null && info.days <= 30 ? 'warn' : ''));
      var alert = info.days !== null && info.days <= 7 && info.days >= 0 ? 'D-7 긴급' : (info.days !== null && info.days <= 30 && info.days > 7 ? 'D-30 주의' : '');
      return '<div class="exp-item ' + cls + '" data-exp="' + x.id + '">' +
        '<span class="radar-ic">' + ic(x.category === '차량' ? 'truck' : (x.category === '보험' ? 'shieldCheck' : (x.category === '인허가' ? 'badge' : 'contract'))) + '</span>' +
        '<div class="exp-main"><div class="exp-title">' + esc(x.title) + ' <span class="badge violet">' + esc(x.category) + '</span>' +
        (alert ? ' <span class="badge ' + (alert === 'D-7 긴급' ? 'coral' : 'gold') + '">' + alert + '</span>' : '') + '</div>' +
        '<div class="exp-meta">만료일 ' + esc(x.dueDate) + ' (' + weekdayKR(x.dueDate) + ') · 담당 ' + esc(x.owner || '—') + (x.memo ? ' · ' + esc(x.memo) : '') + '</div></div>' +
        '<span class="dday ' + info.cls + '">' + info.label + '</span>' +
        '<div class="exp-actions">' +
        '<button type="button" class="btn tiny ghost" data-action="edit-expiry" data-id="' + x.id + '">' + ic('edit', 'sm') + ' 수정</button>' +
        '<button type="button" class="btn tiny ghost" data-action="del-expiry" data-id="' + x.id + '">' + ic('trash', 'sm') + ' 삭제</button>' +
        '</div></div>';
    }).join('') || '<div class="empty">' + ic('hourglass') + '등록된 만료일 항목이 없습니다. 아래 [+ 만료일 항목 추가]로 등록하세요.</div>';
    // 구분 select 옵션 (최초 1회)
    var sel = $('#exCategory');
    if (sel && !sel.options.length) sel.innerHTML = SMB.EXPIRY_CATEGORIES.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
  }

  /* ============================================================
     6. 탭 2 — 직원 명부 · 4대보험 · 연차 계산기
     ============================================================ */
  function badgeOf(emp) {
    var role = roleInfo(emp.role);
    var b = '<span class="badge blue">' + esc(role.label) + '</span>';
    if (emp.status === '재직') b += ' <span class="badge emerald">재직</span>';
    else if (emp.status === '휴직') b += ' <span class="badge gold">휴직</span>';
    else b += ' <span class="badge slate">퇴사</span>';
    if (role.guard && emp.watchman) b += ' <span class="badge violet">감시·단속 승인</span>';
    return b;
  }
  function empStatusBadges(emp, today) {
    var out = '';
    var role = roleInfo(emp.role);
    var pls = state.placements.filter(function (p) { return p.empId === emp.id && !p.submitted; });
    if (pls.length) {
      var dl = placementDeadline(pls[0]);
      var dd = dl ? ddayInfo(dl, today) : null;
      out += ' <span class="badge coral">' + ic('shield', 'sm') + ' 배치신고 ' + (dd ? dd.label : '미제출') + '</span>';
    } else if (state.placements.some(function (p) { return p.empId === emp.id && p.type === '배치'; })) {
      out += ' <span class="badge emerald">' + ic('shieldCheck', 'sm') + ' 배치신고 완료</span>';
    }
    if (role.guard) {
      var st = emp.bg ? emp.bg.status : '미확인';
      if (st === '결격사유 없음') out += ' <span class="badge emerald">경력조회 완료</span>';
      else if (st === '조회 요청') out += ' <span class="badge gold">경력조회 요청 중</span>';
      else out += ' <span class="badge coral">경력조회 ' + esc(st || '미확인') + '</span>';
      if (emp.edu && emp.edu.nextDate) {
        var dd2 = ddayInfo(emp.edu.nextDate, today);
        if (dd2.days !== null && dd2.days <= 30) out += ' <span class="badge ' + (dd2.days < 0 ? 'coral' : 'gold') + '">직무교육 ' + dd2.label + '</span>';
      }
    }
    return out;
  }
  function renderStaff() {
    var today = todayYMD();
    var active = getActiveEmployees();
    var guards = getGuards();
    var retired = state.employees.filter(function (e) { return e.status === '퇴사'; });
    var sumBase = active.reduce(function (a, e) { return a + num(e.insBase); }, 0);
    var sumW = 0, sumE = 0;
    active.forEach(function (e) { var r = calcInsurance(e.insBase, state.rates); sumW += r.worker.total; sumE += r.employer.total; });
    $('#staffKpi').innerHTML =
      kpi('blue', 'users', '재직 직원', active.length + '<small>명</small>', '경비원 ' + guards.length + '명 · 퇴사 ' + retired.length + '명') +
      kpi('emerald', 'coins', '월 보수월액 합계', fmtN(sumBase) + '<small>원</small>', '4대보험 신고 기준 보수월액') +
      kpi('gold', 'shield', '근로자 4대보험 공제 합계', fmtN(sumW) + '<small>원</small>', '급여에서 공제되는 참고 금액') +
      kpi('coral', 'briefcase', '사업주 4대보험 부담 합계', fmtN(sumE) + '<small>원</small>', '산재·고용안정 포함 참고 금액');

    var filters = [['all', '전체'], ['active', '재직'], ['guard', '경비원'], ['retired', '퇴사']];
    $('#staffFilter').innerHTML = filters.map(function (f) {
      return '<button type="button" class="chip-tab' + (staffFilter === f[0] ? ' active' : '') + '" data-staff-filter="' + f[0] + '">' + f[1] + '</button>';
    }).join('');

    var list = state.employees.filter(function (e) {
      if (staffFilter === 'active') return e.status !== '퇴사';
      if (staffFilter === 'guard') return roleInfo(e.role).guard;
      if (staffFilter === 'retired') return e.status === '퇴사';
      return true;
    });
    $('#staffList').innerHTML = list.map(function (emp) {
      var role = roleInfo(emp.role);
      var ins = calcInsurance(emp.insBase, state.rates);
      return '<div class="emp-card' + (emp.status === '퇴사' ? ' inactive' : '') + '" data-emp="' + emp.id + '">' +
        '<div class="emp-avatar">' + ic(role.icon) + '</div>' +
        '<div class="emp-main">' +
        '<div class="emp-name">' + esc(emp.name) + ' <small>' + esc(emp.duty || '') + '</small></div>' +
        '<div class="emp-badges">' + badgeOf(emp) + empStatusBadges(emp, today) + '</div>' +
        '<div class="emp-facts">' +
        '<span>입사일 <b>' + esc(emp.hireDate || '—') + '</b></span>' +
        '<span>보수월액 <b>' + fmtW(emp.insBase) + '</b></span>' +
        '<span>근로자 공제 <b>' + fmtW(ins.worker.total) + '</b></span>' +
        '<span>사업주 부담 <b>' + fmtW(ins.employer.total) + '</b></span>' +
        (emp.site ? '<span>근무지 <b>' + esc(emp.site) + '</b></span>' : '') +
        (role.guard && emp.edu && emp.edu.nextDate ? '<span>차기 교육 <b>' + esc(emp.edu.nextDate) + '</b></span>' : '') +
        '</div></div>' +
        '<div class="emp-actions">' +
        '<button type="button" class="btn tiny ghost" data-action="edit-emp" data-id="' + emp.id + '">' + ic('edit', 'sm') + ' 수정</button>' +
        '<button type="button" class="btn tiny ghost" data-action="emp-report" data-id="' + emp.id + '">' + ic('print', 'sm') + ' 4대보험 A4</button>' +
        '<button type="button" class="btn tiny ghost" data-action="del-emp" data-id="' + emp.id + '">' + ic('trash', 'sm') + ' 삭제</button>' +
        '</div></div>';
    }).join('') || '<div class="empty">' + ic('users') + '조건에 맞는 직원이 없습니다. [+ 직원 추가]로 등록하세요.</div>';

    fillSelect('#insEmpSelect', state.employees, function (e) { return e.name + ' · ' + roleInfo(e.role).label + ' (' + fmtN(e.insBase) + '원)'; });
    fillSelect('#alEmpSelect', state.employees, function (e) { return e.name + ' · 입사 ' + (e.hireDate || '—'); }, true);
    renderInsCalc();
    renderAnnualLeave();

    $('#hireList').innerHTML = SMB.HIRE_CHECKLIST.map(function (c) {
      return '<li><span class="dot"></span><div><b>' + esc(c.t) + '</b><span class="d">' + esc(c.d) + '</span></div></li>';
    }).join('');
    $('#retireList').innerHTML = SMB.RETIRE_CHECKLIST.map(function (c) {
      return '<li><span class="dot"></span><div><b>' + esc(c.t) + '</b><span class="d">' + esc(c.d) + '</span></div></li>';
    }).join('');
    $('#staffLinks').innerHTML = portalPills(['https://www.4insure.or.kr', 'https://www.nps.or.kr', 'https://www.nhis.or.kr', 'https://www.comwel.or.kr', 'https://www.ei.go.kr']);
  }
  function fillSelect(sel, items, labelFn, includeDirect) {
    var el = $(sel); if (!el) return;
    var cur = el.value;
    var html = items.map(function (e) { return '<option value="' + e.id + '">' + esc(labelFn(e)) + '</option>'; }).join('');
    if (includeDirect) html += '<option value="__direct">직접 입력</option>';
    el.innerHTML = html;
    if (cur && $$('option', el).some(function (o) { return o.value === cur; })) el.value = cur;
  }
  function portalPills(urls) {
    var map = {};
    SMB.PORTALS.forEach(function (p) { map[p.url] = p; });
    return urls.map(function (u) {
      var p = map[u] || { name: u, url: u, icon: 'link' };
      return '<a class="link-pill" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + ic(p.icon, 'sm') + esc(p.name) + ' ↗</a>';
    }).join('');
  }
  function renderInsCalc() {
    var base = num($('#insBaseInput').value);
    var r = calcInsurance(base, state.rates);
    var totalCost = base + r.employer.total;
    $('#insResult').innerHTML =
      '<div class="tbl-wrap" style="box-shadow:none;border-radius:13px"><table class="calc-tbl">' +
      '<thead><tr><th>항목</th><th class="num">근로자 부담</th><th class="num">사업주 부담</th></tr></thead><tbody>' +
      '<tr><td>국민연금 (' + num(state.rates.pension) + '%)</td><td class="num">' + fmtW(r.worker.pension) + '</td><td class="num">' + fmtW(r.employer.pension) + '</td></tr>' +
      '<tr><td>건강보험 (' + num(state.rates.health) + '%)</td><td class="num">' + fmtW(r.worker.health) + '</td><td class="num">' + fmtW(r.employer.health) + '</td></tr>' +
      '<tr><td>장기요양 (건강보험료 × ' + num(state.rates.ltc) + '%)</td><td class="num">' + fmtW(r.worker.ltc) + '</td><td class="num">' + fmtW(r.employer.ltc) + '</td></tr>' +
      '<tr><td>고용보험 (근로자 ' + num(state.rates.empWorker) + '% / 사업주 ' + (num(state.rates.empEmployer) + num(state.rates.empStab)).toFixed(3) + '%)</td><td class="num">' + fmtW(r.worker.employment) + '</td><td class="num">' + fmtW(r.employer.employment) + '</td></tr>' +
      '<tr><td>산재보험 (' + num(state.rates.industrial) + '%, 사업주 전액)</td><td class="num">—</td><td class="num">' + fmtW(r.employer.industrial) + '</td></tr>' +
      '</tbody><tfoot><tr><td>합계</td><td class="num">' + fmtW(r.worker.total) + '</td><td class="num">' + fmtW(r.employer.total) + '</td></tr></tfoot></table></div>' +
      '<div class="calc-cards">' +
      '<div class="calc-mini"><span>보수월액</span><b>' + fmtW(base) + '</b></div>' +
      '<div class="calc-mini gold"><span>근로자 공제 합계</span><b>' + fmtW(r.worker.total) + '</b></div>' +
      '<div class="calc-mini emerald"><span>사업주 부담 포함 총인건비</span><b>' + fmtW(totalCost) + '</b></div>' +
      '</div>';
  }
  function renderAnnualLeave() {
    var hire = $('#alHire').value, ref = $('#alRef').value, used = $('#alUsed').value, wage = $('#alWage').value, dh = $('#alDayHours').value;
    var res = calcAnnualLeave(hire, ref, used, wage, dh);
    if (!res) { $('#alResult').innerHTML = '<div class="empty">' + ic('calendar') + '입사일과 기준일을 확인해 주세요.</div>'; return; }
    var y = Math.floor(res.totalDays / 365), d = res.totalDays % 365;
    $('#alResult').innerHTML =
      '<div class="calc-cards">' +
      '<div class="calc-mini"><span>발생 연차 (참고)</span><b>' + res.accrued + '일</b></div>' +
      '<div class="calc-mini ' + (res.remain > 0 ? 'gold' : '') + '"><span>사용 ' + res.used + '일 · 잔여</span><b>' + res.remain + '일</b></div>' +
      '<div class="calc-mini emerald"><span>미사용 연차수당 참고액</span><b>' + fmtW(res.allowance) + '</b></div>' +
      '</div>' +
      '<div class="pay-detail">' +
      '<span>근속 <b>' + y + '년 ' + d + '일</b> (' + res.totalDays + '일)</span>' +
      '<span>1일 통상임금 <b>' + fmtW(res.dailyWage) + '</b> (월 ' + fmtN(wage) + ' ÷ 209 × ' + (num(dh) || 8) + '시간)</span>' +
      '<span>' + (res.phase === 'under1' ? '1년 미만 · 매월 개근 시 1일(최대 11일)' : '1년 이상 · 15일 + 최초 1년 초과 2년마다 1일(최대 25일)') + '</span>' +
      '</div>';
  }
  function empOptionsForDoc(docId) {
    return state.employees;
  }

  /* ============================================================
     7. 탭 3 — 급여대장 · 급여명세서 · 원천세 · 퇴직금
     ============================================================ */
  function renderPayroll() {
    var pm = $('#payMonth'); if (pm && pm.value !== currentPayMonth) pm.value = currentPayMonth;
    var pf = $('#payFiling'); if (pf) pf.value = state.settings.payrollFiling || 'monthly';
    var act = getActiveEmployees();
    var tot = payrollMonthTotals(currentPayMonth);
    $('#paySummary').innerHTML =
      kpi('blue', 'users', '급여 대상 (' + currentPayMonth + ')', tot.count + '<small>명</small>', '퇴사자 제외 · 재직·휴직 포함') +
      kpi('emerald', 'wallet', '지급 총액', fmtN(tot.gross) + '<small>원</small>', '과세 ' + fmtN(tot.taxable) + ' + 비과세 ' + fmtN(tot.nonTax)) +
      kpi('gold', 'coins', '실지급 총액', fmtN(tot.net) + '<small>원</small>', '공제 합계 ' + fmtN(tot.deduct) + '원') +
      kpi('coral', 'receipt', '원천세 합계 (참고 추정)', fmtN(tot.tax + tot.local) + '<small>원</small>', '소득세 ' + fmtN(tot.tax) + ' + 지방소득세 ' + fmtN(tot.local)) +
      kpi('violet', 'briefcase', '사업주 부담 포함 총인건비', fmtN(tot.totalCost) + '<small>원</small>', '사업주 4대보험 ' + fmtN(tot.employer) + '원');

    $('#payList').innerHTML = act.map(payCardHTML).join('') || '<div class="empty">' + ic('wallet') + '급여 대상 직원이 없습니다. [직원·4대보험]에서 직원을 추가하세요.</div>';
    fillSelect('#svEmpSelect', state.employees, function (e) { return e.name + ' · ' + roleInfo(e.role).label + ' (' + fmtN(e.insBase) + '원)'; }, true);
    renderWithholding();
    renderSeverance();
  }
  function payField(empId, field, label, val, step, placeholder) {
    return '<label class="field"><span>' + esc(label) + '</span><input type="number" min="0" step="' + (step || 1) + '" data-pay-emp="' + empId + '" data-pay-field="' + field + '" value="' + esc(val) + '"' + (placeholder ? ' placeholder="' + esc(placeholder) + '"' : '') + '></label>';
  }
  function payCardHTML(emp) {
    var r = computePayRow(emp, currentPayMonth);
    var role = roleInfo(emp.role);
    var rec = payRec(emp.id, currentPayMonth, false);
    var taxVal = (rec.taxOverride !== null && rec.taxOverride !== undefined && rec.taxOverride !== '') ? rec.taxOverride : '';
    var acct = accountOf(catOf({ merchant: '급여 ' + emp.name }));
    return '<div class="pay-card" data-pay-emp="' + emp.id + '">' +
      '<div class="pay-head">' +
      '<div class="pay-who">' + ic(role.icon) + esc(emp.name) + ' <span class="badge blue">' + esc(role.label) + '</span> <small>' + esc(emp.duty || '') + ' · 신고 보수월액 ' + fmtW(emp.insBase) + '</small></div>' +
      '<div class="head-actions">' +
      '<button type="button" class="watch-toggle' + (r.v.watchman ? ' on' : '') + '" data-action="toggle-watchman" data-id="' + emp.id + '" title="감시·단속적 근로자 승인 여부">' + ic('shieldCheck', 'sm') + ' 감시·단속적 승인 ' + (r.v.watchman ? 'ON' : 'OFF') + '</button>' +
      '<button type="button" class="btn tiny ghost" data-action="payslip" data-id="' + emp.id + '">' + ic('print', 'sm') + ' 급여명세서 A4</button>' +
      '</div></div>' +
      '<div class="pay-body">' +
      '<div class="pay-inputs">' +
      payField(emp.id, 'base', '기본급 (보수월액 연동)', r.v.base) +
      payField(emp.id, 'meal', '식대 (비과세 20만 한도)', r.v.meal) +
      payField(emp.id, 'car', '자가운전보조금 (비과세 20만 한도)', r.v.car) +
      payField(emp.id, 'bonus', '상여·기타 (과세)', r.v.bonus) +
      payField(emp.id, 'ot', '연장수당 (과세)', r.v.ot) +
      payField(emp.id, 'night', '야간수당 (과세)', r.v.night) +
      payField(emp.id, 'holiday', '휴일수당 (과세)', r.v.holiday) +
      '<label class="field"><span>근로소득세 직접입력 (비우면 자동 추정)</span><input type="number" min="0" step="10" data-pay-emp="' + emp.id + '" data-pay-field="taxOverride" value="' + esc(taxVal) + '" placeholder="비우면 자동 추정"></label>' +
      '</div>' +
      '<div class="pay-hour-row">' +
      '<label class="field"><span>연장 시간</span><input type="number" min="0" step="0.5" data-pay-emp="' + emp.id + '" data-pay-field="otHours" value="' + esc(rec.otHours || 0) + '"></label>' +
      '<label class="field"><span>야간 시간</span><input type="number" min="0" step="0.5" data-pay-emp="' + emp.id + '" data-pay-field="nightHours" value="' + esc(rec.nightHours || 0) + '"></label>' +
      '<label class="field"><span>휴일 시간</span><input type="number" min="0" step="0.5" data-pay-emp="' + emp.id + '" data-pay-field="holidayHours" value="' + esc(rec.holidayHours || 0) + '"></label>' +
      '<button type="button" class="btn tiny ghost" data-action="calc-hours" data-id="' + emp.id + '">' + ic('calculator', 'sm') + ' 시간으로 수당 자동계산</button>' +
      '<span class="hint">' + (r.v.watchman ? '감시·단속적 승인 ON: 연장·야간·휴일 가산(50%) 없이 <b>기본 시급 × 시간</b>으로 계산합니다(승인 범위·최저임금·주휴는 별도 확인).' : '일반: 연장·휴일 × 1.5, 야간 × 0.5 추가 가산 기준으로 계산합니다(5인 미만 사업장 가산 미적용 등 확인).') + '</span>' +
      '</div>' +
      '<div class="pay-result">' +
      '<div class="pay-cell"><span>지급 총액</span><b data-out="gross">' + fmtW(r.gross) + '</b></div>' +
      '<div class="pay-cell"><span>공제 합계</span><b data-out="deduct">' + fmtW(r.deduct) + '</b></div>' +
      '<div class="pay-cell net"><span>실수령액</span><b data-out="net">' + fmtW(r.net) + '</b></div>' +
      '<div class="pay-cell cost"><span>총인건비 (사업주 포함)</span><b data-out="cost">' + fmtW(r.totalCost) + '</b></div>' +
      '</div>' +
      '<div class="pay-detail" data-out="detail">' + payDetailHTML(r) + '</div>' +
      '</div></div>';
  }
  function payDetailHTML(r) {
    return '<span>국민연금 <b>' + fmtN(r.ins.worker.pension) + '</b></span><span>건강보험 <b>' + fmtN(r.ins.worker.health) + '</b></span><span>장기요양 <b>' + fmtN(r.ins.worker.ltc) + '</b></span><span>고용보험 <b>' + fmtN(r.ins.worker.employment) + '</b></span>' +
      '<span>소득세 <b>' + fmtN(r.tax) + '</b></span><span>지방소득세 <b>' + fmtN(r.local) + '</b></span>' +
      '<span>비과세 <b>' + fmtN(r.nonTax) + '</b>' + (r.mealEx + r.carEx > 0 ? ' (한도 초과 과세 ' + fmtN(r.mealEx + r.carEx) + ')' : '') + '</span>' +
      '<span>사업주 부담 <b>' + fmtN(r.ins.employer.total) + '</b></span>';
  }
  function updatePayRowDom(empId) {
    var emp = empById(empId); if (!emp) return;
    var r = computePayRow(emp, currentPayMonth);
    var card = $('.pay-card[data-pay-emp="' + empId + '"]'); if (!card) return;
    var map = { gross: fmtW(r.gross), deduct: fmtW(r.deduct), net: fmtW(r.net), cost: fmtW(r.totalCost) };
    Object.keys(map).forEach(function (k) { var el = $('[data-out="' + k + '"]', card); if (el) el.textContent = map[k]; });
    var detail = $('[data-out="detail"]', card); if (detail) detail.innerHTML = payDetailHTML(r);
  }
  function renderPaySummaryOnly() {
    var tot = payrollMonthTotals(currentPayMonth);
    var el = $('#paySummary');
    if (el) el.innerHTML =
      kpi('blue', 'users', '급여 대상 (' + currentPayMonth + ')', tot.count + '<small>명</small>', '퇴사자 제외 · 재직·휴직 포함') +
      kpi('emerald', 'wallet', '지급 총액', fmtN(tot.gross) + '<small>원</small>', '과세 ' + fmtN(tot.taxable) + ' + 비과세 ' + fmtN(tot.nonTax)) +
      kpi('gold', 'coins', '실지급 총액', fmtN(tot.net) + '<small>원</small>', '공제 합계 ' + fmtN(tot.deduct) + '원') +
      kpi('coral', 'receipt', '원천세 합계 (참고 추정)', fmtN(tot.tax + tot.local) + '<small>원</small>', '소득세 ' + fmtN(tot.tax) + ' + 지방소득세 ' + fmtN(tot.local)) +
      kpi('violet', 'briefcase', '사업주 부담 포함 총인건비', fmtN(tot.totalCost) + '<small>원</small>', '사업주 4대보험 ' + fmtN(tot.employer) + '원');
    renderWithholding();
  }
  function withholdingNote() {
    var semi = state.settings.payrollFiling === 'semi';
    if (semi) return '<b>반기납부</b> 선택 — 1~6월분은 7월 10일, 7~12월분은 다음 해 1월 10일까지 신고·납부(상시 고용 20인 이하 사업장 등 요건 확인).';
    return '<b>매월납부</b> 선택 — 지급일이 속하는 달의 다음 달 10일까지 원천세 신고·납부(홈택스), 지방소득세는 위택스.';
  }
  function renderWithholding() {
    var tot = payrollMonthTotals(currentPayMonth);
    var rows = tot.rows.map(function (r) {
      return '<tr><td>' + esc(r.emp.name) + '</td><td class="num">' + fmtN(r.gross) + '</td><td class="num">' + fmtN(r.tax) + '</td><td class="num">' + fmtN(r.local) + '</td><td class="num">' + fmtN(r.tax + r.local) + '</td><td class="num">' + fmtN(r.ins.worker.total) + '</td><td class="num">' + fmtN(r.net) + '</td></tr>';
    }).join('');
    $('#withholdingBody').innerHTML =
      '<p class="hint" style="margin:0 0 8px"><b>귀속 연월</b> ' + currentPayMonth + ' · <b>신고 방식</b> ' + (state.settings.payrollFiling === 'semi' ? '반기납' : '매월납') + ' · ' + withholdingNote() + '</p>' +
      (tot.rows.length ? '<div class="tbl-wrap" style="box-shadow:none"><table class="withhold-tbl"><thead><tr><th>성명</th><th class="num">지급액(총액)</th><th class="num">소득세</th><th class="num">지방소득세</th><th class="num">원천세 합계</th><th class="num">4대보험(근로자)</th><th class="num">차감 후 실지급</th></tr></thead><tbody>' + rows +
        '</tbody><tfoot><tr><td>합계 (' + tot.count + '명)</td><td class="num">' + fmtN(tot.gross) + '</td><td class="num">' + fmtN(tot.tax) + '</td><td class="num">' + fmtN(tot.local) + '</td><td class="num">' + fmtN(tot.tax + tot.local) + '</td><td class="num">' + fmtN(tot.workerIns) + '</td><td class="num">' + fmtN(tot.net) + '</td></tr></tfoot></table></div>' : '<div class="empty">급여 대상 직원이 없습니다.</div>') +
      '<p class="hint">※ 위 금액은 급여대장의 참고 추정치이며 간이세액표·실제 세액과 다를 수 있습니다. 제출 전 홈택스 원천세 간이계산 또는 세무사 확인을 권장합니다.</p>';
  }
  function renderSeverance() {
    var hire = $('#svHire') ? $('#svHire').value : '';
    var ret = $('#svRetire') ? $('#svRetire').value : '';
    var wage = $('#svWage') ? $('#svWage').value : 0;
    var ordinary = $('#svOrdinary') ? $('#svOrdinary').value : '';
    var days = $('#svDays') ? $('#svDays').value : 92;
    var res = calcSeverance(hire, ret, wage, days, ordinary);
    var el = $('#svResult'); if (!el) return;
    if (!res) { el.innerHTML = '<div class="empty">' + ic('coins') + '입사일·퇴사일·평균 월급을 확인해 주세요.</div>'; return; }
    var y = Math.floor(res.inDays / 365), m = Math.floor((res.inDays % 365) / 30);
    el.innerHTML =
      '<div class="calc-cards">' +
      '<div class="calc-mini"><span>근속기간</span><b>' + y + '년 ' + m + '개월 (' + res.inDays + '일)</b></div>' +
      '<div class="calc-mini"><span>1일 평균임금</span><b>' + fmtW(res.dailyAvg) + '</b></div>' +
      '<div class="calc-mini emerald"><span>예상 퇴직금 참고액</span><b>' + fmtW(res.severance) + '</b></div>' +
      '</div>' +
      '<div class="pay-detail">' +
      '<span>근속 1년 이상 <b>' + (res.eligible ? '해당 (지급 대상)' : '미해당 (1년 미만 — 지급 의무 없음 참고)') + '</b></span>' +
      (res.dailyOrd > 0 ? '<span>1일 통상임금 <b>' + fmtW(res.dailyOrd) + '</b> → ' + (res.useOrdinary ? '<b>통상임금이 더 커서 통상임금 기준으로 계산</b>' : '평균임금이 더 큼') + '</span>' : '<span>통상임금 미입력 — 평균임금 기준으로만 계산</span>') +
      '<span>계산식: 1일 기준임금 <b>' + fmtW(res.dailyUsed) + '</b> × 30일 × (' + res.inDays + '일 ÷ 365)</span>' +
      '</div>';
  }
  function staffCSV() {
    var rows = [['성명', '직무구분', '담당업무', '재직상태', '입사일', '퇴사일', '보수월액', '국민연금(근로자)', '건강보험(근로자)', '장기요양(근로자)', '고용보험(근로자)', '근로자공제합계', '사업주부담합계', '총인건비', '감시단속승인', '연락처', '메모']];
    state.employees.forEach(function (e) {
      var ins = calcInsurance(e.insBase, state.rates);
      rows.push([e.name, roleInfo(e.role).label, e.duty, e.status, e.hireDate, e.retireDate, e.insBase, ins.worker.pension, ins.worker.health, ins.worker.ltc, ins.worker.employment, ins.worker.total, ins.employer.total, e.insBase + ins.employer.total, e.watchman ? 'Y' : 'N', e.phone, e.memo]);
    });
    downloadFile('smb-office-hub-staff-' + todayYMD() + '.csv', toCSVBOM(rows), 'text/csv;charset=utf-8');
    toast('직원 명부·4대보험 부담금 CSV를 내려받았습니다');
  }
  function payrollCSV() {
    var tot = payrollMonthTotals(currentPayMonth);
    var rows = [['귀속연월', '성명', '직무', '기본급', '식대', '자가운전보조금', '연장수당', '야간수당', '휴일수당', '상여·기타', '과세급여', '비과세', '지급총액', '국민연금', '건강보험', '장기요양', '고용보험', '소득세', '지방소득세', '공제합계', '실수령액', '사업주부담', '총인건비']];
    tot.rows.forEach(function (r) {
      rows.push([currentPayMonth, r.emp.name, roleInfo(r.emp.role).label, r.v.base, r.v.meal, r.v.car, r.v.ot, r.v.night, r.v.holiday, r.v.bonus, r.taxable, r.nonTax, r.gross, r.ins.worker.pension, r.ins.worker.health, r.ins.worker.ltc, r.ins.worker.employment, r.tax, r.local, r.deduct, r.net, r.ins.employer.total, r.totalCost]);
    });
    downloadFile('smb-office-hub-payroll-' + currentPayMonth + '.csv', toCSVBOM(rows), 'text/csv;charset=utf-8');
    toast('급여대장 CSV를 내려받았습니다 (' + currentPayMonth + ')');
  }

  /* ============================================================
     8. 탭 4 — 경비업 · 경찰서 행정
     ============================================================ */
  function renderSecurity() {
    var today = todayYMD();
    var guards = getGuards();
    var pending = state.placements.filter(function (p) { return !p.submitted; });
    var soon7 = pending.filter(function (p) { var d = diffDays(today, placementDeadline(p)); return d !== null && d <= 7; });
    var bgPending = guards.filter(function (e) { return !(e.bg && e.bg.status === '결격사유 없음'); });
    var eduSoon = guards.filter(function (e) { if (!e.edu || !e.edu.nextDate) return false; var d = diffDays(today, e.edu.nextDate); return d !== null && d <= 90; });
    $('#secKpi').innerHTML =
      kpi('blue', 'shield', '배치·폐지 신고 미제출', pending.length + '<small>건</small>', '대장 전체 ' + state.placements.length + '건') +
      kpi('coral', 'alert', '7일 내 마감', soon7.length + '<small>건</small>', 'D-7 긴급 경보') +
      kpi('gold', 'police', '경력조회 미확인', bgPending.length + '<small>명</small>', '동의서·조회 결과 확인 필요') +
      kpi('violet', 'book', '교육 만료 임박 (90일)', eduSoon.length + '<small>명</small>', '직무교육 예정일 기준');

    fillSelect('#plEmp', guards, function (e) { return e.name + ' · ' + roleInfo(e.role).label; });

    var pls = state.placements.slice().sort(function (a, b) { return String(placementDeadline(a)).localeCompare(String(placementDeadline(b))); });
    $('#placementList').innerHTML = pls.length ? '<div class="table-wrap"><table class="sec-table"><thead><tr><th>경비원</th><th>유형·구분</th><th>배치장소</th><th>배치·폐지일</th><th>신고기한</th><th>상태</th><th>제출</th><th>관리</th></tr></thead><tbody>' + pls.map(function (p) {
      var emp = empById(p.empId);
      var dl = placementDeadline(p);
      var info = dl ? ddayInfo(dl, today) : { cls: 'calm', label: '—' };
      var urgent = !p.submitted && info.days !== null && info.days <= 7;
      return '<tr class="' + (p.submitted ? 'done' : (urgent ? 'urgent' : '')) + '" data-pl-row="' + p.id + '">' +
        '<td><b>' + esc(emp ? emp.name : '삭제된 직원') + '</b><br><span class="hint">' + esc(emp ? roleInfo(emp.role).label : '') + '</span></td>' +
        '<td><span class="badge ' + (p.type === '배치폐지' ? 'gold' : 'blue') + '">' + esc(p.type) + '</span><br><span class="hint">' + esc(p.kind) + '</span></td>' +
        '<td>' + esc(p.site || '—') + '</td>' +
        '<td>' + esc(p.startDate || '—') + (p.endDate ? '<br><span class="hint">~ ' + esc(p.endDate) + '</span>' : '') + '</td>' +
        '<td><b>' + esc(dl || '—') + '</b><br><span class="hint">' + placementRuleLabel(p) + '</span></td>' +
        '<td>' + (p.submitted ? '<span class="badge emerald">' + ic('checkCircle', 'sm') + ' 제출 완료</span>' : '<span class="dday ' + info.cls + '">' + info.label + '</span>') + '</td>' +
        '<td><label class="check"><input type="checkbox" data-pl-submit="' + p.id + '"' + (p.submitted ? ' checked' : '') + '> <span>제출</span></label></td>' +
        '<td><div class="head-actions"><button type="button" class="btn tiny ghost" data-action="pl-doc" data-id="' + p.id + '">' + ic('doc', 'sm') + ' 준비표</button>' +
        '<button type="button" class="btn tiny ghost" data-action="edit-placement" data-id="' + p.id + '">' + ic('edit', 'sm') + ' 수정</button>' +
        '<button type="button" class="btn tiny ghost" data-action="del-placement" data-id="' + p.id + '">' + ic('trash', 'sm') + ' 삭제</button></div></td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="empty">' + ic('shield') + '등록된 배치신고 항목이 없습니다.</div>';

    var BG_STATUS = ['미확인', '조회 요청', '결격사유 없음', '결격사유 있음', '해당없음'];
    $('#bgList').innerHTML = guards.length ? '<div class="table-wrap"><table class="sec-table"><thead><tr><th>경비원</th><th>동의서 수령</th><th>조회 상태</th><th>요청일</th><th>결과 확인일</th><th>메모</th></tr></thead><tbody>' + guards.map(function (e) {
      var bg = e.bg || { consent: false, status: '미확인', requestedAt: '', checkedAt: '', memo: '' };
      return '<tr data-bg-emp="' + e.id + '"><td><b>' + esc(e.name) + '</b><br><span class="hint">' + esc(e.duty || roleInfo(e.role).label) + '</span></td>' +
        '<td><label class="check"><input type="checkbox" data-bg-field="consent"' + (bg.consent ? ' checked' : '') + '> <span>수령</span></label></td>' +
        '<td><select data-bg-field="status">' + BG_STATUS.map(function (s) { return '<option value="' + s + '"' + (bg.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td>' +
        '<td><input type="date" data-bg-field="requestedAt" value="' + esc(bg.requestedAt || '') + '"></td>' +
        '<td><input type="date" data-bg-field="checkedAt" value="' + esc(bg.checkedAt || '') + '"></td>' +
        '<td><input type="text" data-bg-field="memo" value="' + esc(bg.memo || '') + '" placeholder="예: 동의서 제출 대기"></td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="empty">' + ic('police') + '재직 중인 경비원이 없습니다.</div>';

    $('#eduList').innerHTML = guards.length ? '<div class="table-wrap"><table class="sec-table"><thead><tr><th>경비원</th><th>교육 구분</th><th>교육기관</th><th>이수일</th><th>이수증 번호</th><th>차기 직무교육 예정일</th><th>상태</th></tr></thead><tbody>' + guards.map(function (e) {
      var ed = e.edu || { type: '신임교육', institution: '', doneDate: '', certNo: '', nextDate: '' };
      var info = ed.nextDate ? ddayInfo(ed.nextDate, today) : { cls: 'calm', label: '미입력', days: null };
      var badge = !ed.nextDate ? '<span class="badge slate">미입력</span>' : (info.days < 0 ? '<span class="badge coral">' + info.label + ' · 기한 지남</span>' : (info.days <= 90 ? '<span class="badge ' + (info.days <= 30 ? 'coral' : 'gold') + '">' + info.label + '</span>' : '<span class="badge emerald">예정</span>'));
      return '<tr data-edu-emp="' + e.id + '"><td><b>' + esc(e.name) + '</b></td>' +
        '<td><select data-edu-field="type">' + ['신임교육', '직무교육'].map(function (t) { return '<option' + (ed.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></td>' +
        '<td><input type="text" data-edu-field="institution" value="' + esc(ed.institution || '') + '"></td>' +
        '<td><input type="date" data-edu-field="doneDate" value="' + esc(ed.doneDate || '') + '"></td>' +
        '<td><input type="text" data-edu-field="certNo" value="' + esc(ed.certNo || '') + '"></td>' +
        '<td><input type="date" data-edu-field="nextDate" value="' + esc(ed.nextDate || '') + '"></td>' +
        '<td>' + badge + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="empty">' + ic('book') + '재직 중인 경비원이 없습니다.</div>';

    $('#secLinks').innerHTML = portalPills([
      'https://minwon24.police.go.kr/cvlcpt/cvlcptGdInfo.do?cvlcptId=MW-028',
      'https://minwon24.police.go.kr/cvlcpt/cvlcptGdInfo.do?cvlcptId=MW-145',
      'https://crims.police.go.kr',
      'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=13200000061&HighCtgCD=A08003'
    ]);
  }

  /* ============================================================
     9. 탭 5 — 법인카드 · 통장 내역 CSV 자동 분류
     ============================================================ */
  function renderExpenses() {
    var months = {};
    state.transactions.forEach(function (t) { var m = String(t.date || '').slice(0, 7); if (m) months[m] = true; });
    var keys = Object.keys(months).sort().reverse();
    if (expMonthFilter !== 'all' && keys.indexOf(expMonthFilter) < 0) expMonthFilter = 'all';
    var sel = $('#expMonthFilter');
    if (sel) sel.innerHTML = '<option value="all">전체 월</option>' + keys.map(function (k) { return '<option value="' + k + '">' + k + '</option>'; }).join('');
    if (sel) sel.value = expMonthFilter;
    var cb = $('#expUncatOnly'); if (cb) cb.checked = expUncatOnly;

    var scoped = state.transactions.filter(function (t) { return expMonthFilter === 'all' || String(t.date || '').slice(0, 7) === expMonthFilter; });
    var filtered = scoped.filter(function (t) { return !expUncatOnly || catOf(t) === '미분류'; });
    var sum = scoped.reduce(function (a, t) { return a + num(t.amount); }, 0);
    var unCat = scoped.filter(function (t) { return catOf(t) === '미분류'; });
    var unCatSum = unCat.reduce(function (a, t) { return a + num(t.amount); }, 0);
    var evid = scoped.filter(function (t) { var e = evidenceInfo(t); return e.cls === 'coral' || e.cls === 'gold'; }).length;
    var byCat = {};
    scoped.forEach(function (t) { var c = catOf(t); byCat[c] = (byCat[c] || 0) + num(t.amount); });
    var topCat = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; })[0] || '—';
    $('#expSummary').innerHTML =
      kpi('blue', 'card', '지출 합계' + (expMonthFilter === 'all' ? '' : ' (' + expMonthFilter + ')'), fmtN(sum) + '<small>원</small>', scoped.length + '건 · 카드·계좌 합산') +
      kpi('coral', 'alert', '미분류', unCat.length + '<small>건</small>', fmtN(unCatSum) + '원 — 계정과목 지정 필요') +
      kpi('gold', 'receipt', '적격증빙 점검 필요', evid + '<small>건</small>', '3만 원 초과 · 주말 · 심야 기준') +
      kpi('emerald', 'chart', '최다 카테고리', esc(topCat), topCat !== '—' ? fmtW(byCat[topCat]) + ' · ' + Math.round(byCat[topCat] / (sum || 1) * 100) + '%' : '내역 없음');

    renderExpDonut(scoped);
    renderExpBars();

    var note = $('#expCountNote');
    if (note) note.textContent = '표시 ' + filtered.length + '건 / 전체 ' + state.transactions.length + '건' + (expUncatOnly ? ' (미분류만)' : '');
    $('#expList').innerHTML = filtered.map(function (t) {
      var cat = catOf(t);
      var ev = evidenceInfo(t);
      var opts = SMB.CATEGORIES.map(function (c) { return '<option value="' + esc(c) + '"' + (c === cat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
      return '<tr class="' + ev.row + '" data-txn="' + t.id + '">' +
        '<td class="date-cell">' + esc(t.date) + (t.time ? '<br>' + esc(t.time) : '') + '</td>' +
        '<td class="merchant">' + esc(t.merchant) + '</td>' +
        '<td class="num">' + fmtW(t.amount) + '</td>' +
        '<td><span class="badge ' + (t.kind === '계좌' ? 'emerald' : 'violet') + '">' + esc(t.kind || '카드') + '</span></td>' +
        '<td><select data-txn-cat="' + t.id + '">' + opts + '</select><br><span class="hint">' + esc(accountOf(cat)) + '</span></td>' +
        '<td><span class="badge ' + ev.cls + '">' + esc(ev.label) + '</span></td>' +
        '<td><button type="button" class="btn tiny ghost" data-action="del-txn" data-id="' + t.id + '" aria-label="삭제">' + ic('trash', 'sm') + '</button></td></tr>';
    }).join('') || '<tr><td colspan="7"><div class="empty">' + ic('card') + (expUncatOnly ? '미분류 거래가 없습니다.' : '표시할 거래내역이 없습니다. CSV를 올리거나 [가상 샘플 복원]을 눌러 보세요.') + '</div></td></tr>';
  }
  function renderExpDonut(scoped) {
    var totals = {};
    scoped.forEach(function (t) { var c = catOf(t); totals[c] = (totals[c] || 0) + num(t.amount); });
    var entries = Object.keys(totals).map(function (k) { return { k: k, v: totals[k] }; }).sort(function (a, b) { return b.v - a.v; });
    var total = entries.reduce(function (a, e) { return a + e.v; }, 0);
    if (!total) { $('#expDonut').innerHTML = '<div class="empty">' + ic('donut') + '지출 데이터가 없습니다.</div>'; return; }
    var top = entries.slice(0, 6);
    var rest = entries.slice(6).reduce(function (a, e) { return a + e.v; }, 0);
    if (rest > 0) top.push({ k: '기타', v: rest });
    var palette = ['#2456e6', '#10b981', '#f5a623', '#f2555a', '#8b5cf6', '#38bdf8', '#64748b'];
    var r = 58, C = 2 * Math.PI * r, acc = 0, segs = '';
    top.forEach(function (e, i) {
      var dash = (e.v / total) * C;
      segs += '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="' + palette[i % palette.length] + '" stroke-width="24" stroke-dasharray="' + dash.toFixed(2) + ' ' + (C - dash).toFixed(2) + '" stroke-dashoffset="' + (-acc).toFixed(2) + '" transform="rotate(-90 80 80)"/>';
      acc += dash;
    });
    var centerTxt = total >= 100000000 ? (total / 100000000).toFixed(1) + '억' : fmtN(Math.round(total / 10000)) + '만';
    var svg = '<svg viewBox="0 0 160 160" width="190" height="190" role="img" aria-label="카테고리별 지출 비중">' + segs +
      '<circle cx="80" cy="80" r="36" fill="#fff"/><text x="80" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="#5c6c8c">총 지출</text><text x="80" y="94" text-anchor="middle" font-size="15" font-weight="900" fill="#0b1b3f">' + centerTxt + '</text></svg>';
    var legend = top.map(function (e, i) {
      return '<div class="legend-item"><span class="legend-dot" style="background:' + palette[i % palette.length] + '"></span>' + esc(e.k) + ' <b>' + fmtW(e.v) + ' (' + Math.round(e.v / total * 100) + '%)</b></div>';
    }).join('');
    $('#expDonut').innerHTML = '<div class="chart-box">' + svg + '<div class="legend">' + legend + '</div></div>';
  }
  function renderExpBars() {
    var months = {};
    state.transactions.forEach(function (t) { var m = String(t.date || '').slice(0, 7); if (m) months[m] = (months[m] || 0) + num(t.amount); });
    var keys = Object.keys(months).sort().slice(-6);
    if (!keys.length) { $('#expBars').innerHTML = '<div class="empty">' + ic('chart') + '지출 데이터가 없습니다.</div>'; return; }
    var max = Math.max.apply(null, keys.map(function (k) { return months[k]; })) || 1;
    var W = 360, H = 200, padB = 32, padT = 22, slot = (W - 40) / keys.length, bw = Math.min(46, slot - 16);
    var cols = ['#2456e6', '#10b981', '#f5a623', '#f2555a', '#8b5cf6', '#38bdf8'];
    var bars = keys.map(function (k, i) {
      var x = 24 + i * slot + (slot - bw) / 2;
      var h = Math.max(5, (months[k] / max) * (H - padB - padT));
      var y = H - padB - h;
      return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="8" fill="' + cols[i % cols.length] + '"/>' +
        '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#2a3a5c">' + fmtN(Math.round(months[k] / 10000)) + '만</text>' +
        '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#5c6c8c">' + k.slice(2) + '</text>';
    }).join('');
    $('#expBars').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:440px" role="img" aria-label="월별 지출 합계">' + bars + '</svg>';
  }
  function parseCSVText(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    var firstLine = (text.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; })[0]) || '';
    var delim = firstLine.indexOf('\t') >= 0 ? '\t' : ',';
    var rows = [], row = [], cell = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
        else cell += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (ch === '\r') { /* skip */ }
      else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }
  function parseDateStr(s) {
    var m = String(s || '').match(/(\d{4})[.\-\/]?(\d{1,2})[.\-\/]?(\d{1,2})/);
    if (!m) return null;
    var mm = Number(m[2]), dd = Number(m[3]);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    return m[1] + '-' + pad2(mm) + '-' + pad2(dd);
  }
  function parseTimeStr(s) {
    var m = String(s || '').match(/(\d{1,2}):(\d{2})/);
    if (!m) return '';
    var hh = Number(m[1]), mi = Number(m[2]);
    if (hh > 23 || mi > 59) return '';
    return pad2(hh) + ':' + pad2(mi);
  }
  function importTransactionsFromText(text) {
    var rows = parseCSVText(text);
    if (rows.length < 2) return 0;
    var headers = rows[0].map(function (h) { return String(h).replace(/\s+/g, ''); });
    function findCol(pats) {
      for (var i = 0; i < headers.length; i++) {
        for (var j = 0; j < pats.length; j++) if (new RegExp(pats[j]).test(headers[i])) return i;
      }
      return -1;
    }
    var cDate = findCol(['일자|날짜|거래일|사용일|승인일|이용일|거래일시']);
    var cMerch = findCol(['적요|가맹점|사용처|내용|상호|거래처|이용내역|가맹점명|비고|내역']);
    var cOut = findCol(['출금|사용금액|승인금액|결제금액|지출|출금액']);
    var cIn = findCol(['입금']);
    var cAmt = findCol(['^금액$|금액']);
    var cKind = findCol(['구분|결제수단|카드|계좌|매체']);
    if (cDate < 0) cDate = 0;
    if (cMerch < 0) cMerch = 1;
    if (cOut < 0 && cAmt >= 0) cOut = cAmt;
    if (cOut < 0) return 0;
    var added = [];
    for (var r = 1; r < rows.length; r++) {
      var row = rows[r];
      var rawDate = row[cDate] || '';
      var date = parseDateStr(rawDate);
      if (!date) continue;
      var merch = String(row[cMerch] || '').trim();
      if (!merch) continue;
      var out = num(row[cOut]);
      var inAmt = cIn >= 0 ? num(row[cIn]) : 0;
      var amount;
      if (cIn >= 0 && cOut !== cAmt) { if (out <= 0) continue; amount = out; }
      else { if (out <= 0) continue; amount = out; }
      if (!(amount > 0)) continue;
      var kindCol = cKind >= 0 ? String(row[cKind] || '') : '';
      var kind = /계좌|통장|이체|입금/.test(kindCol) ? '계좌' : '카드';
      var time = parseTimeStr(rawDate) || parseTimeStr(row.join(' '));
      added.push({ id: uid('t'), date: date, time: time, merchant: merch, amount: amount, kind: kind, category: '', memo: '' });
    }
    if (added.length) {
      state.transactions = added.concat(state.transactions);
      save(); renderExpenses(); renderDashboard();
    }
    return added.length;
  }
  function expensesCSV() {
    var scoped = state.transactions.filter(function (t) { return expMonthFilter === 'all' || String(t.date || '').slice(0, 7) === expMonthFilter; });
    var rows = [['일자', '시간', '가맹점·적요', '금액', '구분', '카테고리', '계정과목', '적격증빙점검', '메모']];
    scoped.forEach(function (t) {
      var ev = evidenceInfo(t);
      rows.push([t.date, t.time || '', t.merchant, t.amount, t.kind || '카드', catOf(t), accountOf(catOf(t)), ev.label, t.memo || '']);
    });
    downloadFile('smb-office-hub-expenses-' + (expMonthFilter === 'all' ? 'all' : expMonthFilter) + '.csv', toCSVBOM(rows), 'text/csv;charset=utf-8');
    toast('세무사 전달용 분류 CSV를 내려받았습니다 (' + scoped.length + '건)');
  }

  /* ============================================================
     10. 탭 6 — 세무 캘린더
     ============================================================ */
  function icsEsc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function buildICS(year) {
    var items = generateTaxItems(year);
    var stamp = todayYMD().replace(/-/g, '') + 'T000000Z';
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SMB Office Hub//v2.0//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:소기업총무실 세무 캘린더 ' + year];
    items.forEach(function (it) {
      var d = it.date.replace(/-/g, '');
      var next = addDays(it.date, 1).replace(/-/g, '');
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + it.key + '@smb-office-hub');
      lines.push('DTSTAMP:' + stamp);
      lines.push('DTSTART;VALUE=DATE:' + d);
      lines.push('DTEND;VALUE=DATE:' + next);
      lines.push('SUMMARY:' + icsEsc('[' + it.cat + '] ' + it.title));
      lines.push('DESCRIPTION:' + icsEsc(it.desc + ' — 소기업총무실 참고 일정(주말·공휴일 순연은 공식 포털 확인)'));
      lines.push('BEGIN:VALARM'); lines.push('TRIGGER:-P1D'); lines.push('ACTION:DISPLAY'); lines.push('DESCRIPTION:' + icsEsc(it.title)); lines.push('END:VALARM');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
  }
  function taxChecklistMonth() {
    if (taxMonth !== 'all') return taxYear + '-' + pad2(Number(taxMonth));
    var t = todayYMD();
    return Number(t.slice(0, 4)) === taxYear ? t.slice(0, 7) : taxYear + '-12';
  }
  function renderTaxcal() {
    var curY = Number(todayYMD().slice(0, 4));
    var ySel = $('#taxYear');
    if (ySel && !ySel.options.length) {
      ySel.innerHTML = [curY - 1, curY, curY + 1].map(function (y) { return '<option value="' + y + '">' + y + '년</option>'; }).join('');
    }
    if (ySel) ySel.value = String(taxYear);
    var mSel = $('#taxMonth');
    if (mSel && mSel.getAttribute('data-year') !== String(taxYear)) {
      var mo = '<option value="all">전체 월</option>';
      for (var mm = 1; mm <= 12; mm++) mo += '<option value="' + mm + '">' + mm + '월</option>';
      mSel.innerHTML = mo; mSel.setAttribute('data-year', String(taxYear));
    }
    if (mSel) mSel.value = taxMonth;
    var items = generateTaxItems(taxYear).filter(function (it) { return taxMonth === 'all' || it.month === Number(taxMonth); });
    var doneCount = items.filter(function (it) { return !!state.taxChecks[it.key]; }).length;
    $('#taxProgress').innerHTML = '완료 <b>' + doneCount + '</b> / ' + items.length + '건 (' + Math.round(doneCount / (items.length || 1) * 100) + '%)';
    $('#taxList').innerHTML = items.map(function (it) {
      var wd = weekdayKR(it.date);
      var weekend = (wd === '토' || wd === '일');
      var adj = weekend ? nextBusinessDay(it.date) : '';
      var done = !!state.taxChecks[it.key];
      return '<div class="tax-item' + (done ? ' done' : '') + '" data-tax="' + it.key + '">' +
        '<label class="check"><input type="checkbox" data-tax-check="' + it.key + '"' + (done ? ' checked' : '') + '> <span>완료</span></label>' +
        '<div class="tax-date">' + it.date.slice(5).replace('-', '/') + ' (' + wd + ')' + (weekend ? '<small>→ ' + adj.slice(5).replace('-', '/') + ' (' + weekdayKR(adj) + ') 순연</small>' : '') + '</div>' +
        '<div class="tax-main"><div class="tax-title">' + esc(it.title) + ' <span class="badge blue">' + esc(it.cat) + '</span>' + (weekend ? ' <span class="badge gold">주말 → 순연 대상</span>' : '') + '</div><div class="tax-desc">' + esc(it.desc) + '</div></div></div>';
    }).join('') || '<div class="empty">' + ic('calendar') + '해당 월 일정이 없습니다.</div>';
    renderTaxChecklist();
  }
  function renderTaxChecklist() {
    var ym = taxChecklistMonth();
    $('#taxChecklist').innerHTML = '<p class="hint" style="margin:0 0 8px">기준 월: <b>' + ym + '</b> — 체크 내용은 이 브라우저에만 저장됩니다.</p>' +
      '<div class="tax-checkgrid">' + SMB.PAYROLL_CHECKLIST_MONTHLY.map(function (t, i) {
        var k = 'cl-' + ym + '-' + i;
        return '<label class="check"><input type="checkbox" data-checklist="' + k + '"' + (state.checklist[k] ? ' checked' : '') + '> <span>' + esc(t) + '</span></label>';
      }).join('') + '</div>';
  }

  /* ============================================================
     11. 탭 7 — 문서 양식 라이브러리 (10종 · A4)
     ============================================================ */
  var DOC_FIELDS = {
    contract: [
      { k: 'contractStart', label: '계약 시작일', type: 'date' },
      { k: 'contractEnd', label: '계약 종료일 (빈칸 = 기간 정함 없음)', type: 'date' },
      { k: 'jobDesc', label: '담당 업무', type: 'text' },
      { k: 'workPlace', label: '근무 장소', type: 'text' },
      { k: 'workHours', label: '소정근로시간', type: 'text' },
      { k: 'wage', label: '월 임금 (원)', type: 'number' }
    ],
    payslip: [{ k: 'ym', label: '귀속 연월', type: 'month' }],
    employ: [{ k: 'purpose', label: '용도', type: 'text', def: '금융기관 제출용' }, { k: 'issueDate', label: '발급일', type: 'date' }],
    career: [{ k: 'purpose', label: '용도', type: 'text', def: '재취업 제출용' }, { k: 'duty', label: '담당 업무', type: 'text' }, { k: 'issueDate', label: '발급일', type: 'date' }],
    placement: [{ k: 'plId', label: '배치 기록 선택', type: 'placement' }],
    consent: [{ k: 'dueDate', label: '제출 기한', type: 'date' }],
    expense: [
      { k: 'payDate', label: '지급일', type: 'date' }, { k: 'payee', label: '지급처', type: 'text' },
      { k: 'amount', label: '금액 (원)', type: 'number' }, { k: 'account', label: '계정과목', type: 'text', def: '소모품비' },
      { k: 'reason', label: '지급 사유', type: 'text' }, { k: 'method', label: '지급 방법', type: 'text', def: '계좌이체' }, { k: 'evidence', label: '증빙', type: 'text', def: '전자세금계산서' }
    ],
    memo: [
      { k: 'memoDate', label: '기안일', type: 'date' }, { k: 'title', label: '제목', type: 'text' },
      { k: 'background', label: '배경·목적', type: 'textarea' }, { k: 'content', label: '내용', type: 'textarea' },
      { k: 'cost', label: '예상 비용 (원)', type: 'number' }
    ],
    retire: [{ k: 'retireDate', label: '퇴사일', type: 'date' }],
    taxcover: [
      { k: 'ym', label: '전달 귀속 월', type: 'month' }, { k: 'toWhom', label: '전달 대상', type: 'text', def: '담당 세무사' },
      { k: 'memo', label: '특이사항', type: 'textarea' }
    ]
  };
  var EMP_DOCS = ['contract', 'payslip', 'employ', 'career', 'consent', 'retire'];

  function dfGet(docId) { return state.docFields[docId] || {}; }
  function dfSet(docId, key, val) { if (!state.docFields[docId]) state.docFields[docId] = {}; state.docFields[docId][key] = val; save(); }
  function docVal(docId, key, fallback) {
    var df = dfGet(docId);
    return (df[key] !== undefined && df[key] !== '') ? df[key] : fallback;
  }
  function docEmp(docId) {
    var df = dfGet(docId);
    if (df.empId) { var e0 = empById(df.empId); if (e0) return e0; }
    var list = docId === 'consent' ? getGuards() : getActiveEmployees();
    if (list.length) return list[0];
    return state.employees.length ? state.employees[0] : null;
  }
  function docFieldDefault(docId, f) {
    var emp = docEmp(docId);
    if (['issueDate', 'contractStart', 'payDate', 'memoDate', 'retireDate', 'dueDate'].indexOf(f.k) >= 0) return todayYMD();
    if (f.k === 'ym') return currentPayMonth;
    if (f.k === 'wage' && emp) return emp.insBase;
    if (f.k === 'jobDesc' && emp) return emp.duty || f.def || '';
    if (f.k === 'workPlace' && emp) return emp.site || state.profile.address || f.def || '';
    if (f.k === 'workHours' && emp) return emp.shift || f.def || '';
    if (f.k === 'duty' && emp) return emp.duty || '';
    return f.def != null ? f.def : '';
  }

  function renderDocs() {
    $('#docGrid').innerHTML = SMB.DOCS.map(function (d) {
      return '<button type="button" class="doc-card' + (currentDoc === d.id ? ' active' : '') + '" data-doc="' + d.id + '">' + ic(d.icon) + '<span><b>' + esc(d.name) + '</b><span>' + esc(d.desc) + '</span></span></button>';
    }).join('');
    var d = SMB.DOCS.filter(function (x) { return x.id === currentDoc; })[0] || SMB.DOCS[0];
    $('#docTitle').innerHTML = ic(d.icon) + ' ' + esc(d.name);
    renderDocControls();
    renderDocPreview();
  }
  function renderDocControls() {
    var id = currentDoc;
    var html = '';
    if (EMP_DOCS.indexOf(id) >= 0) {
      if (state.employees.length) {
        var cur = docEmp(id);
        html += '<label class="field"><span>직원 선택</span><select id="docEmp">' + state.employees.map(function (e) {
          return '<option value="' + e.id + '"' + (cur && cur.id === e.id ? ' selected' : '') + '>' + esc(e.name) + ' · ' + esc(roleInfo(e.role).label) + (e.status !== '재직' ? ' (' + esc(e.status) + ')' : '') + '</option>';
        }).join('') + '</select></label>';
      } else {
        html += '<span class="hint">등록된 직원이 없습니다 — [직원·4대보험] 탭에서 먼저 직원을 추가하세요.</span>';
      }
    }
    (DOC_FIELDS[id] || []).forEach(function (f) {
      var val = docVal(id, f.k, docFieldDefault(id, f));
      if (f.type === 'placement') {
        var pid = docVal(id, 'plId', state.placements.length ? state.placements[0].id : '');
        html += '<label class="field grow"><span>' + esc(f.label) + '</span><select data-doc-field="plId">' + (state.placements.length ? state.placements.map(function (p) {
          var e = empById(p.empId);
          return '<option value="' + p.id + '"' + (p.id === pid ? ' selected' : '') + '>' + esc(e ? e.name : '?') + ' · ' + esc(p.site || '') + ' · ' + esc(p.type) + '</option>';
        }).join('') : '<option value="">등록된 배치 없음</option>') + '</select></label>';
      } else if (f.type === 'textarea') {
        html += '<label class="field grow"><span>' + esc(f.label) + '</span><textarea rows="2" data-doc-field="' + f.k + '">' + esc(val) + '</textarea></label>';
      } else {
        html += '<label class="field"><span>' + esc(f.label) + '</span><input type="' + f.type + '" data-doc-field="' + f.k + '" value="' + esc(val) + '"' + (f.type === 'number' ? ' min="0" step="1000"' : '') + '></label>';
      }
    });
    $('#docControls').innerHTML = html;
  }
  function renderDocPreview() {
    var id = currentDoc;
    var emp = docEmp(id);
    var html = '';
    if (EMP_DOCS.indexOf(id) >= 0 && !emp) {
      html = '<div class="empty-doc">직원을 먼저 등록하세요.<br>[직원·4대보험] 탭에서 직원을 추가할 수 있습니다.</div>';
    } else if (id === 'contract') html = docContract(emp);
    else if (id === 'payslip') html = docPayslip(emp);
    else if (id === 'employ') html = docEmploy(emp);
    else if (id === 'career') html = docCareer(emp);
    else if (id === 'placement') html = docPlacementDoc();
    else if (id === 'consent') html = docConsent(emp);
    else if (id === 'expense') html = docExpense();
    else if (id === 'memo') html = docMemoDoc();
    else if (id === 'retire') html = docRetire(emp);
    else if (id === 'taxcover') html = docTaxcover();
    $('#docPreview').innerHTML = html;
  }

  function a4CompanyHead() {
    var p = state.profile;
    return '<div class="a4-head"><div class="co">' + esc(p.company || '회사명 미입력') +
      '<br><span style="font-weight:600;font-size:11px">대표자 ' + esc(p.owner || '—') + ' · 사업자등록번호 ' + esc(p.bizNo || '—') + '</span></div>' +
      '<div class="meta">' + esc(p.address || '') + (p.phone ? '<br>전화 ' + esc(p.phone) : '') + '</div></div>';
  }
  function a4FooterNote() {
    return '<div class="a4-note">참고용 초안 — 실제 법률 효력·최종 제출 전 노무사/세무사 및 공식 서식(홈택스·4대보험·경찰민원24 등)을 확인하세요. · 소기업총무실 (SMB Office Hub) v2.0 · ' + esc(state.profile.company || '') + '</div>';
  }
  function a4Row(th, tdHtml) {
    return '<tr><th style="width:26%">' + esc(th) + '</th><td>' + tdHtml + '</td></tr>';
  }

  function docContract(emp) {
    var p = state.profile, id = 'contract';
    var start = docVal(id, 'contractStart', todayYMD());
    var end = docVal(id, 'contractEnd', '');
    var jobDesc = docVal(id, 'jobDesc', emp.duty || '총무·회계 업무');
    var place = docVal(id, 'workPlace', emp.site || p.address || '본사');
    var hours = docVal(id, 'workHours', emp.shift || '09:00~18:00 (휴게 12:00~13:00)');
    var wage = num(docVal(id, 'wage', emp.insBase || 0));
    return '<h1>표 준 근 로 계 약 서</h1><div class="a4-sub">근로기준법 제17조 필수 기재사항 반영 · 참고 초안</div>' + a4CompanyHead() +
      '<p style="font-size:12px">「근로기준법」에 따라 위 사용자와 아래 근로자는 다음과 같이 근로계약을 체결한다.</p>' +
      '<h2>1. 계약 당사자</h2><table>' +
      a4Row('사용자', '<b>' + esc(p.company || '') + '</b> (대표자 ' + esc(p.owner || '') + ')<br>' + esc(p.address || '')) +
      a4Row('근로자', '<b>' + esc(emp.name) + '</b> (생년월일 ' + esc(emp.birthDate || '—') + ')<br>' + esc(emp.address || '주소: ') + ' · 연락처 ' + esc(emp.phone || '—')) +
      '</table><h2>2. 근로 조건</h2><table>' +
      a4Row('계약 기간', esc(start) + (end ? ' ~ ' + esc(end) : ' ~ 기간의 정함이 없음')) +
      a4Row('근무 장소', esc(place)) +
      a4Row('담당 업무', esc(jobDesc)) +
      a4Row('소정근로시간', esc(hours) + ' <span style="color:#555">(휴게시간 제외)</span>') +
      a4Row('임금', '월 <b>' + fmtW(wage) + '</b> · 지급일 매월 ' + (num(p.payrollDay) || 10) + '일 · 계좌이체 (기본급 및 제수당)') +
      a4Row('휴일·휴가', '주 1일 유급휴일 · 연차유급휴가: 근로기준법 제60조에 따름') +
      a4Row('4대보험', '국민연금 · 건강보험 · 장기요양 · 고용보험 · 산재보험 — 관계 법령에 따라 가입') +
      a4Row('기타', '근로기준법, 취업규칙(있는 경우) 및 관계 법령에 따름') +
      '</table>' +
      '<div class="a4-box">이 계약서는 <b>참고용 초안</b>입니다. 임금·수당·감시·단속적 근로 승인 여부·수습기간 등은 실제 근무 조건에 맞게 수정하고, 작성 후 <b>서명·날인한 2부</b>를 만들어 근로자에게 1부를 교부하세요(근로기준법 제17조).</div>' +
      '<div class="a4-sign">' + esc(start) + '<br>사용자(대표) ' + esc(p.owner || '') + ' (서명·날인) <span class="a4-stamp">직인</span><br>근로자 ' + esc(emp.name) + ' (서명·날인)</div>' + a4FooterNote();
  }

  function docPayslip(emp) {
    var id = 'payslip';
    var ym = docVal(id, 'ym', currentPayMonth);
    var r = computePayRow(emp, ym);
    var p = state.profile;
    var payItems = [
      ['기본급', r.v.base], ['식대(비과세)', r.v.meal], ['자가운전보조금(비과세)', r.v.car],
      ['연장수당', r.v.ot], ['야간수당', r.v.night], ['휴일수당', r.v.holiday], ['상여·기타', r.v.bonus]
    ];
    var dedItems = [
      ['국민연금', r.ins.worker.pension], ['건강보험', r.ins.worker.health], ['장기요양', r.ins.worker.ltc],
      ['고용보험', r.ins.worker.employment], ['근로소득세', r.tax], ['지방소득세', r.local], ['', 0]
    ];
    var rows = '';
    for (var i = 0; i < payItems.length; i++) {
      var d = dedItems[i] || ['', 0];
      rows += '<tr><td>' + esc(payItems[i][0]) + '</td><td class="num">' + fmtN(payItems[i][1]) + '</td><td>' + esc(d[0]) + '</td><td class="num">' + (d[0] ? fmtN(d[1]) : '') + '</td></tr>';
    }
    return '<h1>급 여 명 세 서</h1><div class="a4-sub">귀속 연월 ' + esc(ym) + ' · 근로기준법 제48조 필수 항목 반영</div>' + a4CompanyHead() +
      '<table><tr><th style="width:18%">성명</th><td style="width:32%"><b>' + esc(emp.name) + '</b></td><th style="width:18%">직무</th><td>' + esc(emp.duty || roleInfo(emp.role).label) + '</td></tr>' +
      '<tr><th>입사일</th><td>' + esc(emp.hireDate || '—') + '</td><th>지급일</th><td>매월 ' + (num(p.payrollDay) || 10) + '일</td></tr></table>' +
      '<h2>지급·공제 내역</h2><table><thead><tr><th>지급 항목</th><th class="num" style="width:18%">금액(원)</th><th>공제 항목</th><th class="num" style="width:18%">금액(원)</th></tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><th>지급 합계</th><td class="num"><b>' + fmtN(r.gross) + '</b></td><th>공제 합계</th><td class="num"><b>' + fmtN(r.deduct) + '</b></td></tr>' +
      '<tr><th colspan="3" class="a4-tot">실지급액 (지급 합계 − 공제 합계)</th><td class="num a4-tot">' + fmtN(r.net) + '</td></tr></tfoot></table>' +
      '<div class="a4-box">· 비과세 합계: <b>' + fmtN(r.nonTax) + '원</b> (식대·자가운전보조금 각 20만 원 한도 적용, 초과분은 과세) · 사업주 4대보험 부담: ' + fmtN(r.ins.employer.total) + '원(참고)<br>· 소득세·지방소득세는 <b>참고 추정치</b>이며 간이세액표·실제 세액과 다를 수 있습니다.</div>' +
      '<p style="font-size:11px;color:#555">위 금액을 수령하였음을 확인합니다. &nbsp; ' + esc(ym) + ' &nbsp;&nbsp; 수령인: ________________ (서명)</p>' + a4FooterNote();
  }

  function docEmploy(emp) {
    var id = 'employ';
    var p = state.profile;
    var purpose = docVal(id, 'purpose', '금융기관 제출용');
    var issueDate = docVal(id, 'issueDate', todayYMD());
    return '<h1>재 직 증 명 서</h1><div class="a4-sub">재직 사실·기간·직무 증명</div>' + a4CompanyHead() +
      '<table>' +
      a4Row('성명', '<b>' + esc(emp.name) + '</b>') + a4Row('생년월일', esc(emp.birthDate || '—')) + a4Row('주소', esc(emp.address || '—')) +
      a4Row('재직기간', esc(emp.hireDate || '—') + ' ~ ' + (emp.status === '퇴사' && emp.retireDate ? esc(emp.retireDate) + ' (퇴사)' : '현재')) +
      a4Row('직위·담당업무', esc(emp.duty || roleInfo(emp.role).label)) +
      a4Row('사업장', esc(p.company || '') + ' · ' + esc(p.address || '')) +
      '</table>' +
      '<p style="text-align:center;font-size:15px;margin:26px 0;letter-spacing:2px;font-weight:800">위 사람은 위 회사에 재직 중임을 증명합니다.</p>' +
      '<div class="a4-sign">' + esc(issueDate) + '<br>사용자(대표) ' + esc(p.owner || '') + ' <span class="a4-stamp">직인</span><br><span style="font-size:11px;color:#555">용도: ' + esc(purpose) + '</span></div>' + a4FooterNote();
  }

  function docCareer(emp) {
    var id = 'career';
    var p = state.profile;
    var purpose = docVal(id, 'purpose', '재취업 제출용');
    var duty = docVal(id, 'duty', emp.duty || roleInfo(emp.role).label);
    var issueDate = docVal(id, 'issueDate', todayYMD());
    var retired = (emp.status === '퇴사' && emp.retireDate);
    var endTxt = retired ? emp.retireDate : '재직 중';
    var days = retired ? diffDays(emp.hireDate, emp.retireDate) : diffDays(emp.hireDate, todayYMD());
    var span = days !== null && days >= 0 ? (Math.floor(days / 365) + '년 ' + Math.floor((days % 365) / 30) + '개월') : '—';
    return '<h1>경 력 증 명 서</h1><div class="a4-sub">경력 사실 증명</div>' + a4CompanyHead() +
      '<table>' +
      a4Row('성명', '<b>' + esc(emp.name) + '</b>') + a4Row('생년월일', esc(emp.birthDate || '—')) +
      a4Row('입사일', esc(emp.hireDate || '—')) + a4Row('퇴사일', esc(endTxt)) +
      a4Row('근무기간', esc(span) + ' (' + (days !== null ? days + '일' : '—') + ')') +
      a4Row('직위·담당업무', esc(duty)) +
      '</table>' +
      '<p style="text-align:center;font-size:15px;margin:26px 0;letter-spacing:2px;font-weight:800">위 사람은 위 기간 동안 위 회사에 근무하였음을 증명합니다.</p>' +
      '<div class="a4-sign">' + esc(issueDate) + '<br>사용자(대표) ' + esc(p.owner || '') + ' <span class="a4-stamp">직인</span><br><span style="font-size:11px;color:#555">용도: ' + esc(purpose) + '</span></div>' + a4FooterNote();
  }

  function docPlacementDoc(plArg) {
    var pid = docVal('placement', 'plId', state.placements.length ? state.placements[0].id : '');
    var pl = plArg || state.placements.filter(function (p) { return p.id === pid; })[0] || state.placements[0];
    if (!pl) return '<div class="empty-doc">등록된 배치 기록이 없습니다.<br>[경비업·경찰서] 탭에서 배치신고 항목을 먼저 추가하세요.</div>';
    var emp = empById(pl.empId);
    var p = state.profile;
    var dl = placementDeadline(pl);
    var info = dl ? ddayInfo(dl, todayYMD()) : { label: '—' };
    var special = placementSpecial(pl);
    return '<h1>경비원 배치(배치폐지) 신고 사전 준비표</h1><div class="a4-sub">경비업법 제18조 제2항 · 시행규칙 제24조 · 별지 제15호 서식 기재사항 참고</div>' + a4CompanyHead() +
      '<table>' +
      a4Row('신고인(법인·업체)', '<b>' + esc(p.company || '') + '</b> · 대표자 ' + esc(p.owner || '') + '<br>허가번호: ____________ · 전화: ' + esc(p.phone || '—')) +
      a4Row('관할 경찰서장', '<b>' + esc(p.policeStation || '관할 경찰서 입력') + ' 경찰서장</b> 귀하') +
      a4Row('신고 구분', '<b>' + esc(pl.type) + '</b> (' + esc(pl.kind) + ')') +
      a4Row('경비원 성명', '<b>' + esc(emp ? emp.name : '—') + '</b> · 생년월일 ' + esc(emp && emp.birthDate ? emp.birthDate : '________') + ' · 주민등록번호: ________________ (직접 기재)') +
      a4Row('경비업무·직무', esc(emp ? emp.duty : '') + ' / 근무조 ' + esc(emp && emp.shift ? emp.shift : '—')) +
      a4Row('배치장소', '<b>' + esc(pl.site || '—') + '</b>') +
      a4Row('배치일시', esc(pl.startDate || '—') + (pl.endDate ? ' ~ ' + esc(pl.endDate) : '')) +
      a4Row('신고기한', '<b>' + esc(dl || '—') + ' (' + weekdayKR(dl) + ') · ' + info.label + '</b><br>' + placementRuleLabel(pl)) +
      a4Row('신임교육 이수증 번호', esc(emp && emp.edu && emp.edu.certNo ? emp.edu.certNo : '— (신임교육 받은 경비원만 기재)')) +
      '</table>' +
      '<h2>첨부서류·확인사항</h2><ul class="a4-check">' +
      '<li>별지 제15호 [ ] 경비원 배치 · [ ] 배치폐지 신고서 (수수료 없음)</li>' +
      '<li>특수경비원 배치 시: 별지 제15호의2 병력(病歷) 신고 및 개인정보 이용 동의서 (특수경비원 전원)</li>' +
      '<li>경비원 신임교육 이수증 번호 기재 확인 (신임교육 받은 경비원만)</li>' +
      '<li>배치일시·배치폐지(예정)일시·배치장소·경비 목적(내용) 구체적 기재</li>' +
      '</ul>' +
      '<div class="a4-box">' + (special ? '<b>특수경비원·집단민원 우려:</b> 배치 기간과 관계없이 <b>배치하기 전까지</b> 제출해야 합니다. ' : '<b>일반경비원:</b> 20일 이상 배치·연장 시 <b>배치 후 7일 이내</b> 제출합니다. ') +
      '배치폐지는 폐지한 날부터 7일 이내(신고서에 적은 폐지 예정일에 폐지한 경우 제외) 제출합니다. 실제 제출은 경찰민원24 온라인(또는 방문·FAX·우편)으로 하며, 이 표는 준비용 참고 초안입니다.</div>' +
      '<div class="a4-sign">' + esc(todayYMD()) + '<br>신고인(대표) ' + esc(p.owner || '') + ' (서명 또는 인) <span class="a4-stamp">직인</span></div>' + a4FooterNote();
  }

  function docConsent(emp) {
    var id = 'consent'; var p = state.profile;
    var dueDate = docVal(id, 'dueDate', addDays(todayYMD(), 7));
    return '<h1>범죄·성범죄 경력 조회 본인 동의 요청 안내문</h1><div class="a4-sub">경비업법 제17조 · 시행규칙 제22조 · 별지 제13호의6 동의서</div>' + a4CompanyHead() +
      '<p style="font-size:12.5px">안녕하세요, <b>' + esc(emp.name) + '</b> 님.<br>' + esc(p.company || '') + '은(는) 「경비업법」 제17조 및 같은 법 시행규칙 제22조에 따라 경비업 취업(예정)자의 결격사유 확인을 위한 <b>범죄·성범죄 경력 조회</b>를 실시하고 있습니다. 아래 내용을 확인하시고 <b>' + esc(dueDate) + '</b>까지 동의서를 제출해 주세요.</p>' +
      '<h2>1. 대상자 정보</h2><table>' +
      a4Row('성명', '<b>' + esc(emp.name) + '</b> · 생년월일 ' + esc(emp.birthDate || '—')) +
      a4Row('취업(예정) 직위', esc(roleInfo(emp.role).label) + ' · ' + esc(emp.duty || '')) +
      a4Row('근무 예정지', esc(emp.site || '—')) +
      '</table>' +
      '<h2>2. 제출 서류 및 기한</h2><ul class="a4-check">' +
      '<li>별지 제13호의6서식 취업자(취업예정자) 범죄경력조회 동의서 — <b>본인 서명</b> 필수</li>' +
      '<li>신분증 사본 (대조용)</li>' +
      '<li>제출 기한: <b>' + esc(dueDate) + '</b> (' + weekdayKR(dueDate) + ')</li>' +
      '</ul>' +
      '<h2>3. 유의사항</h2><ul class="a4-check">' +
      '<li>회사는 별지 제13호의5 범죄경력조회 신청서에 경비업 허가증 사본과 동의서를 첨부해 관할 경찰서장(시·도경찰청장)에게 제출합니다.</li>' +
      '<li>경찰민원24 안내 처리기간은 총 14일 이내(근무일 기준)이며, 서식 표기 처리기간은 1일입니다 — 접수 시 관할 경찰서에 확인하세요.</li>' +
      '<li>응하지 않거나 사실과 다르게 기재한 경우 채용이 취소되거나 근로관계가 종료될 수 있습니다.</li>' +
      '<li>제출하신 동의서와 조회 결과는 목적 달성 후 관련 법령·개인정보 처리 기준에 따라 보관·파기합니다.</li>' +
      '</ul>' +
      '<div class="a4-box" style="margin-top:18px"><b>동의서 확인란 (별지 제13호의6)</b><br>본인은 경비업체 <b>' + esc(p.company || '') + '</b>에 (임원 · 경비지도사 · 경비원)으로 취업한 사람(취업예정자)로서, 「경비업법」 제17조 제2항에 따른 범죄경력조회에 동의합니다.</div>' +
      '<div class="a4-sign">' + esc(todayYMD()) + '<br>동의자(대상자) <b>' + esc(emp.name) + '</b> (서명 또는 인) &nbsp;&nbsp;&nbsp; 회사 대표 ' + esc(p.owner || '') + ' <span class="a4-stamp">직인</span></div>' + a4FooterNote();
  }

  function docExpense() {
    var id = 'expense';
    var amount = num(docVal(id, 'amount', 0));
    return '<h1>지 출 결 의 서</h1><div class="a4-sub">지급 내역 및 증빙 확인</div>' + a4CompanyHead() +
      '<table>' +
      a4Row('지급일', esc(docVal(id, 'payDate', todayYMD()))) + a4Row('지급처', esc(docVal(id, 'payee', '—'))) +
      a4Row('금액', '<b>' + fmtW(amount) + '</b>') + a4Row('계정과목', esc(docVal(id, 'account', '소모품비'))) +
      a4Row('지급 사유', esc(docVal(id, 'reason', '—'))) + a4Row('지급 방법', esc(docVal(id, 'method', '계좌이체'))) +
      a4Row('증빙', esc(docVal(id, 'evidence', '전자세금계산서')) + ' · 첨부 ______ 매') +
      '</table>' +
      '<p style="font-size:12px">위와 같이 지출하고자 결의합니다.</p>' +
      '<table style="margin-top:18px"><tr><th style="width:33%;text-align:center">신청 (작성자)</th><th style="width:33%;text-align:center">검토</th><th style="text-align:center">승인 (대표)</th></tr><tr><td style="height:76px;text-align:center;vertical-align:bottom">' + esc(state.profile.owner || '') + ' <span class="a4-stamp" style="width:44px;height:44px;line-height:40px;font-size:9px">직인</span></td><td></td><td></td></tr></table>' + a4FooterNote();
  }

  function docMemoDoc() {
    var id = 'memo';
    return '<h1>업무 기안서 · 품의서</h1><div class="a4-sub">사내 기안 및 승인 요청</div>' + a4CompanyHead() +
      '<table>' +
      a4Row('기안일', esc(docVal(id, 'memoDate', todayYMD()))) + a4Row('기안자', esc(state.profile.owner || '—')) +
      a4Row('제목', '<b>' + esc(docVal(id, 'title', '—')) + '</b>') +
      a4Row('배경·목적', esc(docVal(id, 'background', '—')).replace(/\n/g, '<br>')) +
      a4Row('내용', esc(docVal(id, 'content', '—')).replace(/\n/g, '<br>')) +
      a4Row('예상 비용', fmtW(num(docVal(id, 'cost', 0))) + ' (부가세 별도 참고)') +
      a4Row('요청 사항', '위 내용을 검토하시어 승인해 주시기 바랍니다.') +
      '</table>' +
      '<table style="margin-top:18px"><tr><th style="text-align:center">기안</th><th style="text-align:center">검토</th><th style="text-align:center">승인</th></tr><tr><td style="height:70px"></td><td></td><td></td></tr></table>' + a4FooterNote();
  }

  function docRetire(emp) {
    var id = 'retire';
    var p = state.profile;
    var retireDate = docVal(id, 'retireDate', todayYMD());
    var lossDate = addDays(retireDate, 1);
    var healthDl = addDays(lossDate, 14);
    var d = parseYMD(lossDate);
    var otherDl = d ? toYMD(new Date(d.getFullYear(), d.getMonth() + 1, 15)) : '—';
    var sv = calcSeverance(emp.hireDate, retireDate, emp.insBase, 92, '');
    var pls = state.placements.filter(function (x) { return x.empId === emp.id && !x.submitted; });
    var plTxt = pls.length ? ('미제출 배치 ' + pls.length + '건 — 배치폐지 신고는 폐지일부터 7일 이내') : '미제출 배치신고 없음';
    return '<h1>퇴 직 정 산 · 사 직 체 크 표</h1><div class="a4-sub">퇴사 시 챙길 항목 점검 (참고)</div>' + a4CompanyHead() +
      '<table>' +
      a4Row('직원', '<b>' + esc(emp.name) + '</b> · ' + esc(emp.duty || roleInfo(emp.role).label) + ' · 입사일 ' + esc(emp.hireDate || '—')) +
      a4Row('퇴사일', '<b>' + esc(retireDate) + '</b> (' + weekdayKR(retireDate) + ')') +
      a4Row('4대보험 상실일', '<b>' + esc(lossDate) + '</b> (퇴사일 다음 날)') +
      a4Row('신고 기한', '건강보험: 상실일부터 14일 이내 → <b>' + esc(healthDl) + '</b><br>국민연금·고용·산재: 상실일이 속한 달의 다음 달 15일 → <b>' + esc(otherDl) + '</b>') +
      a4Row('예상 퇴직금 (참고)', sv ? (sv.eligible ? '<b>' + fmtW(sv.severance) + '</b> (근속 ' + sv.inDays + '일 · 평균임금 기준)' : '근속 1년 미만 — 지급 의무 없음(참고)') : '—') +
      a4Row('경비원 배치폐지', esc(plTxt)) +
      '</table>' +
      '<h2>점검 체크리스트</h2><ul class="a4-check">' + SMB.RETIRE_CHECKLIST.map(function (c) { return '<li><b>' + esc(c.t) + '</b> — ' + esc(c.d) + '</li>'; }).join('') + '</ul>' +
      '<div class="a4-sign">' + esc(todayYMD()) + '<br>담당(대표) ' + esc(p.owner || '') + ' (확인) &nbsp;&nbsp; 직원 ' + esc(emp.name) + ' (서명)</div>' + a4FooterNote();
  }

  function docTaxcover() {
    var id = 'taxcover';
    var ym = docVal(id, 'ym', currentPayMonth);
    var items = SMB.PAYROLL_CHECKLIST_MONTHLY.map(function (t, i) {
      var done = !!state.checklist['cl-' + ym + '-' + i];
      return '<li>' + esc(t) + (done ? ' <span style="color:#0f9d76;font-weight:800">(준비 완료)</span>' : '') + '</li>';
    }).join('');
    return '<h1>세무사 월말 자료 전달 커버시트</h1><div class="a4-sub">귀속 월 ' + esc(ym) + ' · 월말 전달 자료 12항목</div>' + a4CompanyHead() +
      '<table>' +
      a4Row('귀속 월', '<b>' + esc(ym) + '</b>') + a4Row('회사', esc(state.profile.company || '') + ' (관할 ' + esc(state.profile.taxOffice || '—') + ')') +
      a4Row('전달 대상', esc(docVal(id, 'toWhom', '담당 세무사'))) + a4Row('전달일', esc(todayYMD())) +
      '</table>' +
      '<h2>전달 자료 체크리스트 (12항목)</h2><ul class="a4-check">' + items + '</ul>' +
      '<h2>특이사항 · 전달 메모</h2><div class="a4-box" style="min-height:64px">' + (esc(docVal(id, 'memo', '')).replace(/\n/g, '<br>') || '&nbsp;') + '</div>' +
      '<p style="font-size:11.5px;color:#555">※ 첨부 파일은 이 브라우저의 데이터(급여대장 CSV·분류 CSV 등)로 직접 내려받아 전달해 주세요. 이 앱은 세무사에게 자동 전송하지 않습니다.</p>' +
      '<div class="a4-sign">' + esc(todayYMD()) + '<br>전달자 ' + esc(state.profile.owner || '') + ' (서명) &nbsp;&nbsp; 수령자 ' + esc(docVal(id, 'toWhom', '담당 세무사')) + ' (서명)</div>' + a4FooterNote();
  }

  function printDoc(title, innerHtml) {
    var pa = $('#printArea');
    pa.innerHTML = '<div class="a4">' + innerHtml + '</div>';
    try { window.print(); } catch (e) {}
    toast(title + ' — A4 인쇄를 준비했습니다');
  }
  var DOC_STANDALONE_CSS = 'body{margin:0;background:#e9eefb;font-family:"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;color:#111;line-height:1.65;word-break:keep-all}' +
    '.a4{width:210mm;min-height:297mm;margin:16px auto;background:#fff;padding:16mm 15mm;box-sizing:border-box;font-size:13px;box-shadow:0 14px 40px rgba(10,25,70,.22)}' +
    '.a4 h1{font-size:23px;text-align:center;letter-spacing:4px;margin:6px 0 4px;color:#0b1b3f}' +
    '.a4 .a4-sub{text-align:center;font-size:12px;color:#444;margin-bottom:18px;letter-spacing:1px}' +
    '.a4 .a4-head{display:flex;justify-content:space-between;gap:12px;border-bottom:2px solid #0b1b3f;padding-bottom:8px;margin-bottom:16px}' +
    '.a4 .a4-head .co{font-weight:900;font-size:14px;color:#0b1b3f}.a4 .a4-head .meta{font-size:11px;color:#444;text-align:right}' +
    '.a4 h2{font-size:14px;color:#0b1b3f;margin:16px 0 6px;padding-left:8px;border-left:4px solid #2456e6}' +
    '.a4 table{width:100%;border-collapse:collapse;margin:6px 0 10px;font-size:12px}.a4 th,.a4 td{border:1px solid #c9d2e3;padding:6px 8px;text-align:left}' +
    '.a4 th{background:#f1f5fd;font-weight:800;color:#13265c}.a4 .num{text-align:right}.a4 .a4-sign{margin-top:26px;text-align:center;line-height:2}' +
    '.a4 .a4-stamp{display:inline-block;border:2px solid #c81e4e;color:#c81e4e;border-radius:50%;width:54px;height:54px;line-height:50px;font-size:10px;font-weight:900;text-align:center;transform:rotate(-8deg)}' +
    '.a4 .a4-note{font-size:11px;color:#555;border-top:1px dashed #b9c4d8;margin-top:16px;padding-top:8px}' +
    '.a4 .a4-box{border:1px solid #c9d2e3;border-radius:6px;padding:10px 12px;margin:8px 0 10px;background:#fbfcff;font-size:12px}' +
    '.a4 .a4-check{list-style:none;padding:0;margin:6px 0}.a4 .a4-check li{padding:5px 0;border-bottom:1px dotted #c9d2e3;font-size:12px}' +
    '.a4 .a4-check li::before{content:"☐ ";font-weight:900;color:#2456e6;margin-right:4px}.a4 .a4-tot{font-weight:900;font-size:14px;color:#0b1b3f}' +
    '@media print{body{background:#fff}.a4{width:auto;min-height:auto;margin:0;padding:0;box-shadow:none}}';
  function downloadDocHtml() {
    var d = SMB.DOCS.filter(function (x) { return x.id === currentDoc; })[0] || SMB.DOCS[0];
    var html = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(d.name) + ' — ' + esc(state.profile.company || '소기업총무실') + '</title><style>' + DOC_STANDALONE_CSS + '</style></head><body><div class="a4">' + $('#docPreview').innerHTML + '</div></body></html>';
    downloadFile('smb-office-hub-' + d.id + '-' + todayYMD() + '.html', html, 'text/html;charset=utf-8');
    toast(d.short + ' HTML 파일을 내려받았습니다');
  }

  /* ============================================================
     12. 탭 8 — AI 총무 체크 비서 (규칙 기반 오프라인)
     ============================================================ */
  function aiMeta() { return '<div class="ai-meta">규칙 기반 오프라인 응답 · 기준일 ' + todayYMD() + ' · 로컬 데이터 기준</div>'; }
  function aiActions(list) {
    return '<div class="ai-actions">' + list.map(function (a) {
      return '<button type="button" class="btn tiny ghost" data-tabjump="' + a.tab + '">' + ic(a.icon || 'arrowRight', 'sm') + esc(a.label) + '</button>';
    }).join('') + '</div>';
  }
  function aiGreeting() {
    var today = todayYMD();
    var tops = getDeadlines(today).slice(0, 3);
    var list = tops.map(function (o) {
      return '<li><b>' + esc(o.title) + '</b> — ' + esc(o.date) + ' ' + aiBadge(o.date, today) + '</li>';
    }).join('');
    return '<b>안녕하세요, AI 총무 체크 비서입니다.</b> 이 기기에 저장된 데이터만 보고 정해진 규칙으로 답합니다.<br>지금 가장 급한 마감은:<ul>' + list + '</ul>' +
      aiActions([{ tab: 'dashboard', label: '오늘의 총무 열기', icon: 'dashboard' }, { tab: 'payroll', label: '급여대장', icon: 'wallet' }, { tab: 'security', label: '경비업·경찰서', icon: 'shield' }]) + aiMeta();
  }
  function aiBadge(date, today) {
    var info = ddayInfo(date, today);
    var cls = (info.cls === 'urgent' || info.cls === 'over') ? 'coral' : (info.cls === 'warn' ? 'gold' : 'blue');
    return '<span class="badge ' + cls + '">' + info.label + '</span>';
  }
  function renderAssistant() {
    var notice = $('#aiNotice');
    if (notice) notice.innerHTML = ic('robot') + '<div><b>규칙 기반 오프라인 도우미</b> — 외부 AI(LLM) API에 연결되어 있지 않습니다. 이 기기에 저장된 데이터(직원·급여대장·미분류 카드·배치신고·세무 일정·만료일)를 바탕으로 정해진 규칙으로 답합니다. 입력한 문장은 어디에도 전송되지 않습니다.</div>';
    var chips = $('#aiChips');
    if (chips) chips.innerHTML = SMB.AI_CHIPS.map(function (c) {
      return '<button type="button" class="quick-btn" data-ai-chip="' + esc(c.q) + '">' + ic(c.icon) + esc(c.label) + '</button>';
    }).join('');
    if (!aiMessages.length) aiMessages.push({ role: 'ai', html: aiGreeting() });
    renderAiLog();
  }
  function renderAiLog() {
    var log = $('#aiLog'); if (!log) return;
    log.innerHTML = aiMessages.map(function (m) {
      if (m.role === 'user') return '<div class="ai-msg user"><div class="ai-bubble">' + esc(m.text) + '</div></div>';
      return '<div class="ai-msg">' + ic('robot') + '<div class="ai-bubble">' + m.html + '</div></div>';
    }).join('');
    log.scrollTop = log.scrollHeight;
  }
  function askAI(q) {
    q = String(q || '').trim(); if (!q) return;
    aiMessages.push({ role: 'user', text: q });
    aiMessages.push({ role: 'ai', html: answerAI(q) });
    if (aiMessages.length > 24) aiMessages = aiMessages.slice(aiMessages.length - 24);
    renderAiLog();
  }
  function answerAI(q) {
    var today = todayYMD();
    var t = today;
    var ym = today.slice(0, 7);

    if (/부가세|부가가치세/.test(q)) {
      var y = Number(today.slice(0, 4));
      var all = generateTaxItems(y).concat(generateTaxItems(y + 1));
      var nextV = all.filter(function (it) { return it.cat === '부가세' && it.date >= today; })[0];
      return '<b>부가가치세 신고 준비입니다.</b><ul>' +
        '<li>다음 일정: <b>' + esc(nextV.title) + '</b> — ' + esc(nextV.date) + ' (' + weekdayKR(nextV.date) + ') ' + aiBadge(nextV.date, today) + '</li>' +
        '<li>준비물: 매출·매입 세금계산서 합계표, 신용카드 매출전표, 현금영수증, 공과금·비용 증빙(3만 원 초과 위주), 수출·영세율 서류(해당 시)</li>' +
        '<li>법인은 예정신고(4·10월 25일)도 의무입니다. 제출은 홈택스에서 직접 진행합니다.</li></ul>' +
        aiActions([{ tab: 'taxcal', label: '세무 캘린더', icon: 'calendar' }, { tab: 'expenses', label: '법인카드 분류', icon: 'card' }]) + aiMeta();
    }
    if (/법인세/.test(q)) {
      var y2 = Number(today.slice(0, 4));
      var its = generateTaxItems(y2).concat(generateTaxItems(y2 + 1));
      var nextC = its.filter(function (it) { return (it.cat === '법인세' || it.cat === '지급명세서') && it.date >= today; })[0];
      return '<b>법인세·지급명세서 일정입니다.</b><ul>' +
        '<li>다음 일정: <b>' + esc(nextC.title) + '</b> — ' + esc(nextC.date) + ' (' + weekdayKR(nextC.date) + ') ' + aiBadge(nextC.date, today) + '</li>' +
        '<li>12월 결산 법인: 법인세 3월 31일, 법인 지방소득세 4월 30일, 중간예납 8월 31일, 지급명세서·건강보험 보수총액 3월 10일</li>' +
        '<li>기한이 주말·공휴일이면 다음 영업일로 순연됩니다 — 홈택스에서 최종 확인하세요.</li></ul>' +
        aiActions([{ tab: 'taxcal', label: '세무 캘린더', icon: 'calendar' }, { tab: 'docs', label: '세무사 커버시트', icon: 'folder' }]) + aiMeta();
    }
    if (/원천세|징수/.test(q)) {
      var due = nextMonthlyDay(10, today);
      var tot = payrollMonthTotals(ym);
      return '<b>원천세 마감을 정리했습니다.</b><ul>' +
        '<li>다음 마감: <b>' + esc(due) + ' (' + weekdayKR(due) + ')</b> ' + aiBadge(due, today) + ' — 전월 급여분 원천세(소득세+지방소득세) 신고·납부</li>' +
        '<li>이번 달(' + ym + ') 급여대장 기준 원천세 합계 <b>' + fmtW(tot.tax + tot.local) + '</b> (소득세 ' + fmtW(tot.tax) + ' + 지방소득세 ' + fmtW(tot.local) + ')</li>' +
        '<li>제출처: 원천세는 홈택스, 지방소득세는 위택스. 20인 이하 사업장은 반기납(1·7월 10일) 가능.</li></ul>' +
        aiActions([{ tab: 'payroll', label: '급여·원천세 열기', icon: 'wallet' }, { tab: 'taxcal', label: '세무 캘린더', icon: 'calendar' }]) + aiMeta();
    }
    if (/급여|월급|명세서/.test(q)) {
      var tot2 = payrollMonthTotals(ym);
      var payDay = Math.min(31, Math.max(1, num(state.profile.payrollDay) || 10));
      var payDue = nextMonthlyDay(payDay, today);
      return '<b>급여날 챙길 것을 순서대로 정리했습니다.</b><ul>' +
        '<li>① 급여대장 확인 — 대상 <b>' + tot2.count + '명</b>, 지급 총액 <b>' + fmtW(tot2.gross) + '</b>, 실지급 총액 <b>' + fmtW(tot2.net) + '</b></li>' +
        '<li>② 급여명세서 교부(근로기준법 제48조) — [급여·원천세]의 각 직원 카드에서 “급여명세서 A4” 버튼</li>' +
        '<li>③ 다음 급여 지급일: <b>' + esc(payDue) + '</b> (' + weekdayKR(payDue) + ') ' + aiBadge(payDue, today) + '</li>' +
        '<li>④ 원천세·4대보험 신고·납부는 매월 10일 마감 — 기한 확인 후 공식 포털에서 직접 제출</li></ul>' +
        aiActions([{ tab: 'payroll', label: '급여대장 열기', icon: 'wallet' }, { tab: 'staff', label: '직원 명부', icon: 'users' }]) + aiMeta();
    }
    if (/4대보험|보험|취득|상실|보수월액/.test(q) && !/배상|책임보험|자동차/.test(q)) {
      var act = getActiveEmployees();
      var sumBase = 0, sumW = 0, sumE = 0;
      act.forEach(function (e) { var ins = calcInsurance(e.insBase, state.rates); sumBase += num(e.insBase); sumW += ins.worker.total; sumE += ins.employer.total; });
      return '<b>4대보험 신고 기한과 이번 달 부담금입니다.</b><ul>' +
        '<li><b>취득신고</b>: 건강보험은 취득일부터 <b>14일 이내</b>, 국민연금·고용·산재는 사유 발생 달의 <b>다음 달 15일</b>까지</li>' +
        '<li><b>상실신고</b>: 건강보험은 상실일부터 14일 이내, 나머지는 다음 달 15일까지 — 상실일은 <b>퇴사일 다음 날</b></li>' +
        '<li>이번 달 참고 금액: 보수월액 합계 ' + fmtW(sumBase) + ' · 근로자 공제 ' + fmtW(sumW) + ' · 사업주 부담 ' + fmtW(sumE) + '</li>' +
        '<li>제출처: 4대사회보험 정보연계센터(4insure.or.kr) 통합 신고</li></ul>' +
        aiActions([{ tab: 'staff', label: '직원·4대보험 열기', icon: 'users' }, { tab: 'compare', label: '공식 포털 모음', icon: 'link' }]) + aiMeta();
    }
    if (/경력|범죄|성범죄|조회/.test(q) && !/배치/.test(q)) {
      var guards = getGuards();
      var pendBg = guards.filter(function (e) { return !(e.bg && e.bg.status === '결격사유 없음'); });
      var listBg = guards.map(function (e) {
        var st = e.bg ? e.bg.status : '미확인';
        var cls = st === '결격사유 없음' ? 'emerald' : (st === '조회 요청' ? 'gold' : 'coral');
        var consent = e.bg && e.bg.consent ? '동의서 수령 완료' : '동의서 미수령';
        return '<li><b>' + esc(e.name) + '</b> — <span class="badge ' + cls + '">' + esc(st) + '</span> · ' + consent + '</li>';
      }).join('');
      return '<b>범죄·성범죄 경력 조회 현황입니다.</b><ul>' + (listBg || '<li>재직 중인 경비원이 없습니다.</li>') + '</ul>' +
        '미확인 <b>' + pendBg.length + '명</b>. 경비업법 제17조·시행규칙 제22조에 따라 <b>별지 제13호의5 신청서 + 별지 제13호의6 본인 동의서 + 경비업 허가증 사본</b>을 경찰민원24 또는 crims.police.go.kr에서 직접 제출합니다. 경찰민원24 안내 처리기간은 14일 이내(근무일 기준)입니다.' +
        aiActions([{ tab: 'security', label: '경비업·경찰서', icon: 'shield' }, { tab: 'docs', label: '동의 요청 안내문', icon: 'doc' }]) + aiMeta();
    }
    if (/경비원|경비업|배치|경찰서|특수경비/.test(q)) {
      var pend = state.placements.filter(function (p) { return !p.submitted; });
      var lines = pend.map(function (p) {
        var e = empById(p.empId);
        var dl = placementDeadline(p);
        return '<li><b>' + esc(e ? e.name : '경비원') + '</b> · ' + esc(p.site || '') + ' · ' + esc(p.type) + ' — 신고기한 <b>' + esc(dl || '—') + '</b> ' + (dl ? aiBadge(dl, today) : '') + ' <span style="color:#5c6c8c">(' + placementRuleLabel(p) + ')</span></li>';
      }).join('');
      return '<b>' + (pend.length ? '미제출 배치(배치폐지) 신고 ' + pend.length + '건이 있습니다.' : '미제출 배치(배치폐지) 신고가 없습니다.') + '</b><ul>' + (lines || '<li>모든 배치신고가 제출 완료로 표시되어 있습니다.</li>') + '</ul>' +
        '기한 규칙: 20일 이상 배치·연장은 <b>배치 후 7일 이내</b>, 특수경비원·집단민원 우려는 <b>배치 전까지</b>, 배치폐지는 <b>폐지 후 7일 이내</b> 별지 제15호를 관할 경찰서장에게 제출합니다(수수료 없음). 특수경비원은 별지 제15호의2 병력신고·개인정보 동의서를 첨부합니다.' +
        aiActions([{ tab: 'security', label: '경비업·경찰서 열기', icon: 'shield' }, { tab: 'docs', label: '배치 준비표', icon: 'doc' }]) + aiMeta();
    }
    if (/교육|직무교육|신임/.test(q)) {
      var gl = getGuards().filter(function (e) { return e.edu && e.edu.nextDate; });
      var rows = gl.map(function (e) {
        return '<li><b>' + esc(e.name) + '</b> — 차기 교육 ' + esc(e.edu.nextDate) + ' ' + aiBadge(e.edu.nextDate, today) + ' · ' + esc(e.edu.institution || '교육기관 미입력') + '</li>';
      }).join('');
      return '<b>신임·직무교육 일정입니다.</b><ul>' + (rows || '<li>등록된 교육 예정일이 없습니다.</li>') + '</ul>교육 주기·시간은 경비업법령과 교육기관 안내를 확인하고, [경비업·경찰서] 탭에서 차기 교육 예정일을 직접 관리하세요.' +
        aiActions([{ tab: 'security', label: '교육 관리 열기', icon: 'book' }]) + aiMeta();
    }
    if (/연차|휴가/.test(q)) {
      var act2 = getActiveEmployees();
      var info = act2.length ? '<b>' + esc(act2[0].name) + '</b> — ' + (function () { var r = calcAnnualLeave(act2[0].hireDate, today, 0, act2[0].insBase, 8); return r ? ('발생 ' + r.accrued + '일 · 잔여 ' + r.remain + '일 · 1일 통상임금 ' + fmtW(r.dailyWage)) : '입사일 확인 필요'; })() : '재직 중인 직원이 없습니다.';
      return '<b>연차 발생·잔여·연차수당은 [직원·4대보험] 탭의 연차 계산기</b>에서 계산합니다.<ul><li>' + info + ' (올해 사용일수 0일 기준)</li>' +
        '<li>1년 미만: 매월 개근 시 1일(최대 11일) / 1년 이상: 15일 + 최초 1년 초과 2년마다 1일(최대 25일)</li>' +
        '<li>연차수당 참고액 = 잔여일수 × 1일 통상임금(월 통상임금 ÷ 209 × 1일 소정근로시간)</li></ul>' +
        aiActions([{ tab: 'staff', label: '연차 계산기 열기', icon: 'calendar' }]) + aiMeta();
    }
    if (/퇴직|퇴사|퇴직금/.test(q)) {
      return '<b>퇴직 정산 안내입니다.</b><ul>' +
        '<li>퇴직금은 계속 근로 <b>1년 이상</b>인 경우 1일 평균임금 × 30일 × (총 근속일수 ÷ 365)로 계산합니다(참고).</li>' +
        '<li>평균임금과 통상임금 중 <b>큰 금액</b>을 기준으로 하며, 상여금·연차수당 포함 여부에 따라 달라집니다.</li>' +
        '<li>[급여·원천세] 탭 아래 <b>퇴직금 참고 계산기</b>에서 직원을 고르면 입사일·급여가 자동 입력됩니다.</li>' +
        '<li>4대보험 상실일은 퇴사일 다음 날, 상실신고는 건강보험 14일 이내·나머지 다음 달 15일까지입니다.</li></ul>' +
        aiActions([{ tab: 'payroll', label: '퇴직금 계산기', icon: 'coins' }, { tab: 'docs', label: '퇴직 정산 체크표', icon: 'clipboard' }]) + aiMeta();
    }
    if (/카드|미분류|지출|통장|영수증|세무사/.test(q)) {
      var unCat = state.transactions.filter(function (x) { return catOf(x) === '미분류'; });
      var sm = unCat.reduce(function (a, x) { return a + num(x.amount); }, 0);
      var top3 = unCat.slice(0, 3).map(function (x) { return '<li>' + esc(x.date) + ' · <b>' + esc(x.merchant) + '</b> · ' + fmtW(x.amount) + '</li>'; }).join('');
      return '<b>법인카드·통장 미분류 내역입니다.</b><ul>' +
        '<li>미분류 <b>' + unCat.length + '건</b> · 합계 <b>' + fmtW(sm) + '</b> (전체 ' + state.transactions.length + '건)</li>' + top3 + '</ul>' +
        (unCat.length ? '미분류 거래는 [법인카드 분류] 탭에서 계정과목을 골라 바로 지정할 수 있습니다. 정리 후 “세무사 전달용 분류 CSV”로 내려받으세요.' : '미분류 거래가 없습니다. 깔끔하게 정리되어 있습니다.') +
        aiActions([{ tab: 'expenses', label: '법인카드 분류 열기', icon: 'card' }]) + aiMeta();
    }
    if (/만료|갱신|임차|차량|인허가|보험갱신|계약/.test(q)) {
      var xs = state.expiries.slice().sort(function (a, b) { return String(a.dueDate).localeCompare(String(b.dueDate)); }).slice(0, 5);
      var rows2 = xs.map(function (x) {
        return '<li><b>' + esc(x.title) + '</b> (' + esc(x.category) + ') — ' + esc(x.dueDate) + ' ' + aiBadge(x.dueDate, today) + '</li>';
      }).join('');
      return '<b>회사 계약·인허가·보험·차량 만료일 D-Day 대장입니다.</b><ul>' + (rows2 || '<li>등록된 만료일 항목이 없습니다.</li>') + '</ul>D-30 주의 · D-7 긴급 경보로 표시됩니다. [오늘의 총무] 탭에서 추가·수정·삭제할 수 있습니다.' +
        aiActions([{ tab: 'dashboard', label: '만료일 대장 열기', icon: 'hourglass' }]) + aiMeta();
    }
    if (/양식|문서|계약서|증명서|기안|결의서|커버/.test(q)) {
      var dl = SMB.DOCS.map(function (d) { return '<li><b>' + esc(d.short) + '</b> — ' + esc(d.desc) + '</li>'; }).join('');
      return '<b>A4 문서 양식 10종이 준비되어 있습니다.</b><ul>' + dl + '</ul>회사 프로필과 직원을 고르면 자동으로 채워지고, A4 인쇄·HTML 저장·텍스트 복사가 됩니다.' +
        aiActions([{ tab: 'docs', label: '문서 양식 열기', icon: 'doc' }]) + aiMeta();
    }
    if (/마감|이번\( 달\)? ?달|할 일|뭐 해|무엇|d-?\d|디데이/.test(q) || q.length < 4) {
      var top = getDeadlines(today).slice(0, 5);
      var lines = top.map(function (o) { return '<li><b>' + esc(o.title) + '</b> — ' + esc(o.date) + ' (' + weekdayKR(o.date) + ') ' + aiBadge(o.date, today) + '<br><span style="font-size:.78rem;color:#5c6c8c">' + esc(o.sub || '') + '</span></li>'; }).join('');
      return '<b>다가오는 마감 TOP 5입니다.</b><ul>' + lines + '</ul>' +
        aiActions([{ tab: 'dashboard', label: '오늘의 총무', icon: 'dashboard' }, { tab: 'taxcal', label: '세무 캘린더', icon: 'calendar' }]) + aiMeta();
    }
    return '<b>이런 질문에 답할 수 있어요:</b><ul><li>“경비원 새로 뽑았어” — 채용·4대보험·경력조회·배치신고 순서</li><li>“급여날 뭐 챙겨?”, “원천세”, “부가세 신고 준비”</li><li>“법인카드 미분류”, “만료일 대장”, “연차”, “퇴직금”</li></ul>' +
      '질문을 조금 더 구체적으로 적어 주시면 로컬 데이터에서 찾아 답해 드립니다.' +
      aiActions([{ tab: 'dashboard', label: '오늘의 총무', icon: 'dashboard' }, { tab: 'assistant', label: '빠른 질문 보기', icon: 'robot' }]) + aiMeta();
  }

  /* ============================================================
     13. 탭 9 — 비교표 · 공식 포털
     ============================================================ */
  var FLOW = [
    ['매월 1일', '지난달 법인카드·통장 CSV를 [법인카드 분류]에 올려 미분류를 정리합니다.'],
    ['급여일 전', '[급여·원천세]에서 급여대장을 확인하고 급여명세서를 인쇄·교부합니다.'],
    ['매월 10일 전', '원천세·4대보험 신고·납부를 공식 포털에서 직접 제출하고 [세무 캘린더]에 완료 체크합니다.'],
    ['수시', '[경비업·경찰서]에서 배치신고 기한(D-7)·경력조회 동의·교육을 챙기고, [오늘의 총무]의 만료일 대장을 확인합니다.'],
    ['분기·연말', '부가세·법인세·지급명세서·연말정산 일정을 확인하고 [문서 양식]의 커버시트로 세무사에게 월말 자료를 전달합니다.']
  ];
  function renderCompare() {
    var cols = SMB.COMPARE_COLS;
    $('#compareTable').innerHTML = '<thead><tr>' + cols.map(function (c, i) {
      return '<th' + (i === cols.length - 1 ? ' style="min-width:190px"' : '') + '>' + esc(c) + '</th>';
    }).join('') + '</tr></thead><tbody>' + SMB.COMPARE_ROWS.map(function (r) {
      return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody>';
    $('#portalGrid').innerHTML = SMB.PORTALS.map(function (p) {
      return '<a class="portal-card" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + ic(p.icon) +
        '<div><b>' + esc(p.name) + '</b><span>' + esc(p.desc) + ' · ' + esc(p.group) + '</span></div><span class="ext">↗</span></a>';
    }).join('');
    $('#flowSteps').innerHTML = FLOW.map(function (f) { return '<li><b>' + esc(f[0]) + '</b> — ' + esc(f[1]) + '</li>'; }).join('');
  }

  /* ============================================================
     14. 탭 10 — 설정 · 프로필 · 요율 · 백업
     ============================================================ */
  function fillProfileForm() {
    var p = state.profile;
    $('#pfCompany').value = p.company || ''; $('#pfOwner').value = p.owner || ''; $('#pfBizNo').value = p.bizNo || '';
    $('#pfTaxOffice').value = p.taxOffice || ''; $('#pfPoliceStation').value = p.policeStation || '';
    $('#pfPayrollDay').value = p.payrollDay || 10; $('#pfAddress').value = p.address || ''; $('#pfPhone').value = p.phone || '';
  }
  function fillRatesForm() {
    var r = state.rates;
    $('#rtPension').value = r.pension; $('#rtHealth').value = r.health; $('#rtLtc').value = r.ltc; $('#rtEmpWorker').value = r.empWorker;
    $('#rtEmpEmployer').value = r.empEmployer; $('#rtEmpStab').value = r.empStab; $('#rtIndustrial').value = r.industrial;
  }
  function renderSettings() {
    fillProfileForm(); fillRatesForm();
    var sz = Math.round(JSON.stringify(state).length / 1024 * 10) / 10;
    var el = $('#dataStats');
    if (el) el.innerHTML = '저장된 데이터: 직원 <b>' + state.employees.length + '명</b> · 배치기록 <b>' + state.placements.length + '건</b> · 거래내역 <b>' + state.transactions.length + '건</b> · 만료일 <b>' + state.expiries.length + '건</b> · 저장 용량 약 <b>' + sz + 'KB</b> (localStorage · 외부 전송 0건)';
  }
  function saveProfile() {
    state.profile.company = $('#pfCompany').value.trim();
    state.profile.owner = $('#pfOwner').value.trim();
    state.profile.bizNo = $('#pfBizNo').value.trim();
    state.profile.taxOffice = $('#pfTaxOffice').value.trim();
    state.profile.policeStation = $('#pfPoliceStation').value.trim();
    state.profile.address = $('#pfAddress').value.trim();
    state.profile.phone = $('#pfPhone').value.trim();
    state.profile.payrollDay = Math.max(1, Math.min(31, Math.round(num($('#pfPayrollDay').value) || 10)));
    save(); renderAll();
    var st = $('#profileStatus'); if (st) st.textContent = '저장됨 · ' + new Date().toLocaleTimeString('ko-KR');
    toast('회사 프로필을 저장했습니다');
  }
  function saveRates() {
    ['pension', 'health', 'ltc', 'empWorker', 'empEmployer', 'empStab', 'industrial'].forEach(function (k) {
      var map = { pension: '#rtPension', health: '#rtHealth', ltc: '#rtLtc', empWorker: '#rtEmpWorker', empEmployer: '#rtEmpEmployer', empStab: '#rtEmpStab', industrial: '#rtIndustrial' };
      state.rates[k] = Math.max(0, num($(map[k]).value));
    });
    save(); renderAll();
    var st = $('#ratesStatus'); if (st) st.textContent = '저장됨 · ' + new Date().toLocaleTimeString('ko-KR');
    toast('4대보험 요율을 저장했습니다');
  }
  function resetRates() {
    state.rates = clone(SMB.DEFAULT_RATES); save(); renderAll(); toast('4대보험 요율을 기본값으로 되돌렸습니다');
  }
  function applyFs(n, silent) {
    n = Math.max(0, Math.min(2, Number(n) || 0));
    document.documentElement.setAttribute('data-fs', String(n));
    $$('.fs-btn').forEach(function (b) { b.classList.toggle('active', Number(b.getAttribute('data-size')) === n); });
    var names = ['기본', '크게', '아주 크게'];
    var st = $('#fsStatus'); if (st) st.textContent = names[n];
    if (!silent && state) { state.settings.fs = n; save(); toast('글자 크기: ' + names[n]); }
  }
  function restoreStateFromObject(obj) {
    if (!obj || typeof obj !== 'object' || (!obj.profile && !obj.employees)) return false;
    var d = defaultState();
    var st = Object.assign({}, d, obj);
    st.profile = Object.assign({}, d.profile, obj.profile || {});
    st.rates = Object.assign({}, d.rates, obj.rates || {});
    st.settings = Object.assign({}, d.settings, obj.settings || {});
    st.employees = Array.isArray(obj.employees) ? obj.employees : [];
    st.placements = Array.isArray(obj.placements) ? obj.placements : [];
    st.transactions = Array.isArray(obj.transactions) ? obj.transactions : [];
    st.expiries = Array.isArray(obj.expiries) ? obj.expiries : [];
    st.payroll = st.payroll || {}; st.taxChecks = st.taxChecks || {}; st.checklist = st.checklist || {}; st.docFields = st.docFields || {};
    state = st; save(); applyFs(state.settings.fs || 0, true); renderAll();
    return true;
  }

  /* ============================================================
     15. A4 사전표 빌더 (4대보험 · 원천세)
     ============================================================ */
  function buildInsReport(emp) {
    var p = state.profile;
    var ins = calcInsurance(emp.insBase, state.rates);
    var role = roleInfo(emp.role);
    return '<h1>4대보험 취득·상실 신고 사전표</h1><div class="a4-sub">보수월액 기준 부담금 참고 계산 · 4대사회보험 정보연계센터 제출 준비</div>' + a4CompanyHead() +
      '<table>' +
      a4Row('성명', '<b>' + esc(emp.name) + '</b> · ' + esc(role.label) + ' · ' + esc(emp.duty || '')) +
      a4Row('재직 상태', esc(emp.status) + (emp.hireDate ? ' · 입사일 ' + esc(emp.hireDate) : '') + (emp.retireDate ? ' · 퇴사일 ' + esc(emp.retireDate) : '')) +
      a4Row('보수월액', '<b>' + fmtW(emp.insBase) + '</b>') +
      a4Row('근무조·근무지', esc((emp.shift || '—') + ' / ' + (emp.site || '—'))) +
      a4Row('감시·단속적 승인', emp.watchman ? '대상 (승인 여부 확인)' : '해당 없음') +
      '</table>' +
      '<h2>4대보험 부담금 참고 계산</h2><table><thead><tr><th>항목</th><th class="num">근로자 부담</th><th class="num">사업주 부담</th></tr></thead><tbody>' +
      '<tr><td>국민연금 (' + num(state.rates.pension) + '%)</td><td class="num">' + fmtN(ins.worker.pension) + '</td><td class="num">' + fmtN(ins.employer.pension) + '</td></tr>' +
      '<tr><td>건강보험 (' + num(state.rates.health) + '%)</td><td class="num">' + fmtN(ins.worker.health) + '</td><td class="num">' + fmtN(ins.employer.health) + '</td></tr>' +
      '<tr><td>장기요양 (건강보험료 × ' + num(state.rates.ltc) + '%)</td><td class="num">' + fmtN(ins.worker.ltc) + '</td><td class="num">' + fmtN(ins.employer.ltc) + '</td></tr>' +
      '<tr><td>고용보험</td><td class="num">' + fmtN(ins.worker.employment) + '</td><td class="num">' + fmtN(ins.employer.employment) + '</td></tr>' +
      '<tr><td>산재보험 (사업주 전액)</td><td class="num">—</td><td class="num">' + fmtN(ins.employer.industrial) + '</td></tr>' +
      '</tbody><tfoot><tr><th>합계</th><td class="num"><b>' + fmtN(ins.worker.total) + '</b></td><td class="num"><b>' + fmtN(ins.employer.total) + '</b></td></tr></tfoot></table>' +
      '<h2>신고 기한·제출처</h2><ul class="a4-check">' +
      '<li><b>취득신고</b>: 건강보험 — 취득일부터 14일 이내 / 국민연금·고용·산재 — 사유 발생 달의 다음 달 15일까지</li>' +
      '<li><b>상실신고</b>: 건강보험 — 상실일부터 14일 이내 / 국민연금·고용·산재 — 상실일이 속한 달의 다음 달 15일까지 (상실일 = 퇴사일 다음 날)</li>' +
      '<li>제출처: 4대사회보험 정보연계센터 (https://www.4insure.or.kr) 전자민원 → 가입자 → 자격취득(상실)신고</li>' +
      '<li>첨부: 사업장가입자 자격취득(상실)신고서 — 4대보험 공통서식</li>' +
      '</ul>' +
      '<div class="a4-box">요율·상·하한액·감면은 반영하지 않은 <b>참고 계산</b>입니다. 실제 금액은 공단 고지서와 4대보험 정보연계센터에서 확인하세요.</div>' +
      '<div class="a4-sign">' + esc(todayYMD()) + '<br>' + esc(p.company || '') + ' 대표 ' + esc(p.owner || '') + ' <span class="a4-stamp">직인</span></div>' + a4FooterNote();
  }
  function buildWithholdingDoc() {
    var tot = payrollMonthTotals(currentPayMonth);
    var rows = tot.rows.map(function (r) {
      return '<tr><td>' + esc(r.emp.name) + '</td><td>' + esc(roleInfo(r.emp.role).label) + '</td><td class="num">' + fmtN(r.gross) + '</td><td class="num">' + fmtN(r.tax) + '</td><td class="num">' + fmtN(r.local) + '</td><td class="num">' + fmtN(r.tax + r.local) + '</td><td class="num">' + fmtN(r.net) + '</td></tr>';
    }).join('');
    return '<h1>원천징수 이행상황신고 사전 요약표</h1><div class="a4-sub">귀속 연월 ' + currentPayMonth + ' · ' + (state.settings.payrollFiling === 'semi' ? '반기납부' : '매월납부') + ' · 참고용</div>' + a4CompanyHead() +
      '<table><thead><tr><th>성명</th><th>직무</th><th class="num">지급액(총액)</th><th class="num">소득세</th><th class="num">지방소득세</th><th class="num">원천세 합계</th><th class="num">실지급액</th></tr></thead><tbody>' + (rows || '<tr><td colspan="7">급여 대상 없음</td></tr>') + '</tbody>' +
      '<tfoot><tr><th colspan="2">합계 (' + tot.count + '명)</th><td class="num"><b>' + fmtN(tot.gross) + '</b></td><td class="num"><b>' + fmtN(tot.tax) + '</b></td><td class="num"><b>' + fmtN(tot.local) + '</b></td><td class="num"><b>' + fmtN(tot.tax + tot.local) + '</b></td><td class="num"><b>' + fmtN(tot.net) + '</b></td></tr></tfoot></table>' +
      '<div class="a4-box">' + withholdingNote() + '<br>지급액은 과세·비과세를 합한 총액이며, 소득세·지방소득세는 <b>참고 추정치</b>입니다. 실제 신고는 홈택스 원천세 메뉴에서 간이계산 후 제출하세요.</div>' + a4FooterNote();
  }

  /* ============================================================
     16. 이벤트 처리
     ============================================================ */
  function openEmpModal(emp) {
    var roleSel = $('#emRole');
    if (!roleSel.options.length) roleSel.innerHTML = SMB.ROLES.map(function (r) { return '<option value="' + r.id + '">' + esc(r.label) + '</option>'; }).join('');
    $('#empModalTitle').textContent = emp ? '직원 수정' : '직원 추가';
    $('#emId').value = emp ? emp.id : '';
    $('#emName').value = emp ? emp.name : '';
    roleSel.value = emp ? emp.role : 'office';
    $('#emDuty').value = emp ? (emp.duty || '') : '';
    $('#emStatus').value = emp ? emp.status : '재직';
    $('#emHireDate').value = emp ? (emp.hireDate || '') : todayYMD();
    $('#emRetireDate').value = emp ? (emp.retireDate || '') : '';
    $('#emInsBase').value = emp ? emp.insBase : 2560000;
    $('#emHourlyWage').value = emp ? (emp.hourlyWage || '') : '';
    $('#emShift').value = emp ? (emp.shift || '') : '';
    $('#emSite').value = emp ? (emp.site || '') : '';
    $('#emBirthDate').value = emp ? (emp.birthDate || '') : '';
    $('#emPhone').value = emp ? (emp.phone || '') : '';
    $('#emAddress').value = emp ? (emp.address || '') : '';
    $('#emMemo').value = emp ? (emp.memo || '') : '';
    $('#emWatchman').checked = emp ? !!emp.watchman : false;
    $('#empModal').hidden = false;
  }
  function closeEmpModal() { $('#empModal').hidden = true; }
  function saveEmployeeFromModal() {
    var id = $('#emId').value;
    var name = $('#emName').value.trim();
    if (!name) { toast('성명을 입력해 주세요'); return; }
    var insBase = Math.max(0, num($('#emInsBase').value));
    var data = {
      name: name, role: $('#emRole').value, duty: $('#emDuty').value.trim(), status: $('#emStatus').value,
      hireDate: $('#emHireDate').value, retireDate: $('#emRetireDate').value, insBase: insBase,
      hourlyWage: Math.max(0, num($('#emHourlyWage').value)), watchman: $('#emWatchman').checked,
      shift: $('#emShift').value.trim(), site: $('#emSite').value.trim(), birthDate: $('#emBirthDate').value,
      phone: $('#emPhone').value.trim(), address: $('#emAddress').value.trim(), memo: $('#emMemo').value.trim()
    };
    if (id) {
      var emp = empById(id); if (emp) Object.assign(emp, data);
      toast(name + ' 직원 정보를 수정했습니다');
    } else {
      var ne = Object.assign({ id: uid('e'), edu: null, eduText: '', bg: null }, data);
      state.employees.push(ne);
      toast(name + ' 직원을 추가했습니다');
    }
    save(); closeEmpModal(); renderAll();
  }
  function startEditExpiry(id) {
    var x = state.expiries.filter(function (v) { return v.id === id; })[0]; if (!x) return;
    editingExpiryId = id;
    $('#exTitle').value = x.title; $('#exCategory').value = x.category; $('#exDue').value = x.dueDate; $('#exOwner').value = x.owner || ''; $('#exMemo').value = x.memo || '';
    $('#btnAddExpiry').innerHTML = ic('save', 'sm') + ' 수정 저장';
    $('#expiryAddBox').open = true;
    try { $('#expiryAddBox').scrollIntoView({ block: 'center' }); } catch (e) {}
    toast('내용을 고친 뒤 [수정 저장]을 누르세요');
  }
  function addOrUpdateExpiry() {
    var title = $('#exTitle').value.trim(), due = $('#exDue').value, cat = $('#exCategory').value, owner = $('#exOwner').value.trim(), memo = $('#exMemo').value.trim();
    if (!title || !due) { toast('항목명과 만료일을 입력해 주세요'); return; }
    if (editingExpiryId) {
      var x = state.expiries.filter(function (v) { return v.id === editingExpiryId; })[0];
      if (x) Object.assign(x, { title: title, category: cat, dueDate: due, owner: owner, memo: memo });
      editingExpiryId = null;
      $('#btnAddExpiry').innerHTML = ic('plus', 'sm') + ' 추가';
      toast('만료일 항목을 수정했습니다');
    } else {
      state.expiries.push({ id: uid('x'), title: title, category: cat, dueDate: due, owner: owner, memo: memo });
      toast('만료일 항목을 추가했습니다');
    }
    $('#exTitle').value = ''; $('#exDue').value = ''; $('#exOwner').value = ''; $('#exMemo').value = '';
    save(); renderDashboard();
  }
  function startEditPlacement(id) {
    var p = state.placements.filter(function (v) { return v.id === id; })[0]; if (!p) return;
    editingPlacementId = id;
    if (empById(p.empId)) $('#plEmp').value = p.empId;
    $('#plSite').value = p.site || ''; $('#plKind').value = p.kind || '일반경비'; $('#plType').value = p.type || '배치';
    $('#plStart').value = p.startDate || ''; $('#plEnd').value = p.endDate || ''; $('#plMemo').value = p.memo || '';
    $('#btnAddPlacement').innerHTML = ic('save', 'sm') + ' 수정 저장';
    $('#placementAddBox').open = true;
    toast('내용을 고친 뒤 [수정 저장]을 누르세요');
  }
  function addOrUpdatePlacement() {
    var empId = $('#plEmp').value, site = $('#plSite').value.trim(), kind = $('#plKind').value, type = $('#plType').value;
    var start = $('#plStart').value, end = $('#plEnd').value, memo = $('#plMemo').value.trim();
    if (!empId) { toast('경비원을 선택해 주세요'); return; }
    if (!site || !start) { toast('배치장소와 배치(개시)일을 입력해 주세요'); return; }
    if (type === '배치폐지' && !end) { toast('배치폐지 유형은 폐지(예정)일이 필요합니다'); return; }
    var data = { empId: empId, site: site, kind: kind, type: type, startDate: start, endDate: end, memo: memo, crowd: kind === '집단민원 우려' };
    if (editingPlacementId) {
      var p = state.placements.filter(function (v) { return v.id === editingPlacementId; })[0];
      if (p) Object.assign(p, data);
      editingPlacementId = null;
      $('#btnAddPlacement').innerHTML = ic('plus', 'sm') + ' 추가';
      toast('배치신고 항목을 수정했습니다');
    } else {
      state.placements.push(Object.assign({ id: uid('p'), submitted: false, submittedDate: '' }, data));
      toast('배치신고 항목을 추가했습니다');
    }
    $('#plSite').value = ''; $('#plStart').value = ''; $('#plEnd').value = ''; $('#plMemo').value = '';
    save(); renderSecurity(); renderStaff(); renderDashboard();
  }
  function sendAi() {
    var inp = $('#aiInput'); var q = inp.value.trim(); if (!q) return;
    inp.value = ''; askAI(q);
  }
  function setParseStatus(msg) { var el = $('#parseStatus'); if (el) el.textContent = msg; toast(msg); }
  function handleTransactionFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '');
      var n = importTransactionsFromText(text);
      if (!n && text.indexOf('\uFFFD') >= 0) {
        var r2 = new FileReader();
        r2.onload = function () {
          var n2 = importTransactionsFromText(String(r2.result || ''));
          setParseStatus(n2 ? 'EUC-KR(CP949) CSV에서 거래내역 ' + n2 + '건을 불러와 자동 분류했습니다.' : 'CSV에서 거래내역을 찾지 못했습니다. 헤더(일자·적요·출금/금액)를 확인하세요.');
        };
        r2.readAsText(file, 'euc-kr');
        return;
      }
      setParseStatus(n ? 'CSV에서 거래내역 ' + n + '건을 불러와 자동 분류했습니다.' : 'CSV에서 거래내역을 찾지 못했습니다. 헤더(일자·적요·출금/금액)를 확인하세요.');
    };
    reader.readAsText(file, 'utf-8');
  }
  function doShare() {
    var url = location.href.split('#')[0];
    var data = { title: '소기업총무실 (SMB Office Hub)', text: '인사·급여·세무·경비업 행정을 한 화면에서 — 소기업총무실 v2.0 (무료 오프라인 PWA)', url: url };
    if (navigator.share) {
      navigator.share(data).then(function () { toast('공유했습니다'); }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyText(data.url + ' — ' + data.title, '공유 링크를 복사했습니다');
      });
    } else {
      copyText(data.url + ' — ' + data.title, '공유 링크를 복사했습니다');
    }
  }
  function openDocWith(docId, preset) {
    currentDoc = docId;
    if (!state.docFields[docId]) state.docFields[docId] = {};
    Object.assign(state.docFields[docId], preset || {});
    save(); renderDocs(); switchTab('docs');
  }
  function handleAction(action, el) {
    var id = el.getAttribute('data-id');
    if (action === 'quick-add-emp') { openEmpModal(null); return; }
    if (action === 'edit-emp') { var e = empById(id); if (e) openEmpModal(e); return; }
    if (action === 'del-emp') {
      var emp = empById(id); if (!emp) return;
      if (!confirm(emp.name + ' 직원을 삭제할까요? 이 직원의 배치 기록도 함께 삭제됩니다.')) return;
      state.employees = state.employees.filter(function (x) { return x.id !== id; });
      state.placements = state.placements.filter(function (x) { return x.empId !== id; });
      save(); renderAll(); toast('직원을 삭제했습니다'); return;
    }
    if (action === 'emp-report') { var e2 = empById(id); if (e2) printDoc('4대보험 취득·상실 신고 사전표', buildInsReport(e2)); return; }
    if (action === 'edit-expiry') { startEditExpiry(id); return; }
    if (action === 'del-expiry') {
      if (!confirm('만료일 항목을 삭제할까요?')) return;
      state.expiries = state.expiries.filter(function (x) { return x.id !== id; });
      save(); renderDashboard(); toast('만료일 항목을 삭제했습니다'); return;
    }
    if (action === 'toggle-watchman') {
      var empW = empById(id); if (!empW) return;
      var rec = payRec(id, currentPayMonth, true);
      var cur = rec.watchman != null ? !!rec.watchman : !!empW.watchman;
      rec.watchman = !cur; save(); renderPayroll(); return;
    }
    if (action === 'calc-hours') {
      var empH = empById(id); if (!empH) return;
      var recH = payRec(id, currentPayMonth, true);
      var base = recH.base != null ? num(recH.base) : num(empH.insBase);
      var hourly = base / 209;
      var watch = recH.watchman != null ? !!recH.watchman : !!empH.watchman;
      var otH = num(recH.otHours), niH = num(recH.nightHours), hoH = num(recH.holidayHours);
      if (watch) { recH.ot = Math.round(hourly * otH); recH.night = Math.round(hourly * niH); recH.holiday = Math.round(hourly * hoH); }
      else { recH.ot = Math.round(hourly * 1.5 * otH); recH.night = Math.round(hourly * 0.5 * niH); recH.holiday = Math.round(hourly * 1.5 * hoH); }
      save(); renderPayroll(); toast('시간 기준으로 수당을 반영했습니다'); return;
    }
    if (action === 'payslip') {
      var empP = empById(id); if (empP) printDoc('급여명세서', docPayslip(empP));
      return;
    }
    if (action === 'pl-doc') { openDocWith('placement', { plId: id }); return; }
    if (action === 'edit-placement') { startEditPlacement(id); return; }
    if (action === 'del-placement') {
      if (!confirm('배치신고 항목을 삭제할까요?')) return;
      state.placements = state.placements.filter(function (x) { return x.id !== id; });
      save(); renderSecurity(); renderStaff(); renderDashboard(); toast('배치신고 항목을 삭제했습니다'); return;
    }
    if (action === 'del-txn') {
      state.transactions = state.transactions.filter(function (x) { return x.id !== id; });
      save(); renderExpenses(); renderDashboard(); toast('거래내역을 삭제했습니다'); return;
    }
  }

  function bindEvents() {
    function onClick(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn); }
    function onChange(id, fn) { var el = $(id); if (el) el.addEventListener('change', fn); }

    onClick('#btnShare', doShare);
    onClick('#btnAddEmployee', function () { openEmpModal(null); });
    onClick('#btnCloseEmpModal', closeEmpModal);
    onClick('#btnCancelEmp', closeEmpModal);
    onClick('#btnSaveEmp', saveEmployeeFromModal);
    onClick('#btnStaffCsv', staffCSV);
    onClick('#btnInsReport', function () {
      var emp = empById(($('#insEmpSelect') || {}).value);
      if (!emp) { toast('직원을 먼저 등록하세요'); return; }
      printDoc('4대보험 취득·상실 신고 사전표', buildInsReport(emp));
    });
    onClick('#btnPayrollSync', function () {
      getActiveEmployees().forEach(function (e) {
        var rec = payRec(e.id, currentPayMonth, true);
        if (rec.base !== undefined) rec.base = num(e.insBase);
      });
      save(); renderPayroll(); toast('기본급을 직원 명부의 보수월액과 동기화했습니다');
    });
    onClick('#btnPayCsv', payrollCSV);
    onClick('#btnWithholding', function () { printDoc('원천징수 이행상황신고 사전 요약표', buildWithholdingDoc()); });
    onClick('#btnWithholdingPrint', function () { printDoc('원천징수 이행상황신고 사전 요약표', buildWithholdingDoc()); });
    onClick('#btnAddPlacement', addOrUpdatePlacement);
    onClick('#btnPlacementReport', function () {
      if (!state.placements.length) { toast('배치신고 항목을 먼저 추가하세요'); return; }
      printDoc('경비원 배치(배치폐지) 신고 사전 준비표', buildPlacementDocById($('#plEmp') && $('#plEmp').value ? null : null));
    });
    onClick('#btnParsePaste', function () {
      var txt = $('#cardPaste').value;
      if (!txt.trim()) { toast('붙여넣은 거래내역이 없습니다'); return; }
      var n = importTransactionsFromText(txt);
      setParseStatus(n ? '붙여넣은 내역에서 거래내역 ' + n + '건을 불러와 자동 분류했습니다.' : '내역을 찾지 못했습니다. 일자·적요·금액 헤더를 확인하세요.');
    });
    onClick('#btnExpSample', function () {
      state.transactions = clone(SMB.SAMPLE_TRANSACTIONS); save(); expMonthFilter = 'all'; expUncatOnly = false; renderExpenses(); renderDashboard(); toast('가상 샘플 거래내역 16건을 복원했습니다');
    });
    onClick('#btnExpCsv', expensesCSV);
    onClick('#btnIcs', function () { downloadFile('smb-office-hub-tax-' + taxYear + '.ics', buildICS(taxYear), 'text/calendar;charset=utf-8'); toast(taxYear + '년 세무 캘린더 .ics 파일을 내려받았습니다'); });
    onClick('#btnTaxcover', function () { currentDoc = 'taxcover'; renderDocs(); switchTab('docs'); });
    onClick('#btnDocPrint', function () {
      var d = SMB.DOCS.filter(function (x) { return x.id === currentDoc; })[0] || SMB.DOCS[0];
      printDoc(d.name, $('#docPreview').innerHTML);
    });
    onClick('#btnDocHtml', downloadDocHtml);
    onClick('#btnDocCopy', function () { copyText($('#docPreview').innerText || '', '문서 텍스트를 복사했습니다'); });
    onClick('#aiSend', sendAi);
    onClick('#btnAddExpiry', addOrUpdateExpiry);
    onClick('#btnSaveProfile', saveProfile);
    onClick('#btnSaveRates', saveRates);
    onClick('#btnResetRates', resetRates);
    onClick('#btnBackup', function () {
      downloadFile('smb-office-hub-backup-' + todayYMD() + '.json', JSON.stringify(state, null, 2), 'application/json;charset=utf-8');
      toast('전체 백업 JSON을 내려받았습니다');
    });
    onClick('#btnRestorePaste', function () {
      try { var obj = JSON.parse($('#backupPaste').value); if (restoreStateFromObject(obj)) toast('붙여넣은 백업으로 복원했습니다'); else toast('백업 형식이 아닙니다'); }
      catch (e) { toast('JSON 형식을 읽을 수 없습니다'); }
    });
    onClick('#btnRestoreSample', function () {
      if (!confirm('현재 데이터를 지우고 가상 샘플 데이터(회사·직원 5명·거래 16건·만료일 4건)로 되돌릴까요?')) return;
      state = defaultState(); save(); applyFs(state.settings.fs || 0, true); renderAll(); toast('가상 샘플 데이터로 복구했습니다');
    });
    onClick('#btnResetAll', function () {
      if (!confirm('모든 데이터(직원·급여·거래·배치·만료일·프로필)를 완전히 초기화할까요? 되돌릴 수 없습니다.')) return;
      state = blankState(); save(); applyFs(0, true); renderAll(); toast('전체 데이터를 초기화했습니다');
    });

    onChange('#payMonth', function () { currentPayMonth = $('#payMonth').value || todayYMD().slice(0, 7); renderPayroll(); });
    onChange('#payFiling', function () { state.settings.payrollFiling = $('#payFiling').value === 'semi' ? 'semi' : 'monthly'; save(); renderWithholding(); });
    onChange('#insEmpSelect', function () { var e = empById($('#insEmpSelect').value); if (e) { $('#insBaseInput').value = e.insBase; renderInsCalc(); } });
    onChange('#alEmpSelect', function () {
      var v = $('#alEmpSelect').value;
      if (v !== '__direct') { var e = empById(v); if (e) { $('#alHire').value = e.hireDate || ''; $('#alWage').value = e.insBase || 0; } }
      renderAnnualLeave();
    });
    onChange('#svEmpSelect', function () {
      var v = $('#svEmpSelect').value;
      if (v !== '__direct') { var e = empById(v); if (e) { $('#svHire').value = e.hireDate || ''; $('#svWage').value = e.insBase || 0; } }
      renderSeverance();
    });
    onChange('#expMonthFilter', function () { expMonthFilter = $('#expMonthFilter').value; renderExpenses(); });
    onChange('#expUncatOnly', function () { expUncatOnly = $('#expUncatOnly').checked; renderExpenses(); });
    onChange('#taxYear', function () { taxYear = Number($('#taxYear').value) || taxYear; taxMonth = 'all'; renderTaxcal(); });
    onChange('#taxMonth', function () { taxMonth = $('#taxMonth').value; renderTaxcal(); });
    onChange('#plEmp', function () {
      var e = empById($('#plEmp').value);
      if (e && roleInfo(e.role).special) $('#plKind').value = '특수경비';
    });
    onChange('#cardCsvFile', function (ev) { var f = ev.target.files && ev.target.files[0]; if (f) { handleTransactionFile(f); ev.target.value = ''; } });
    onChange('#backupFile', function (ev) {
      var f = ev.target.files && ev.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try { var obj = JSON.parse(String(r.result || '')); if (restoreStateFromObject(obj)) toast('백업 파일로 복원했습니다'); else toast('백업 형식이 아닙니다'); }
        catch (e) { toast('JSON 파일을 읽을 수 없습니다'); }
      };
      r.readAsText(f, 'utf-8'); ev.target.value = '';
    });

    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-tab],[data-tabjump],[data-action],[data-doc],[data-staff-filter],[data-ai-chip],.fs-btn') : null;
      if (!t) return;
      if (t.hasAttribute('data-tab')) { switchTab(t.getAttribute('data-tab')); return; }
      if (t.hasAttribute('data-tabjump')) { switchTab(t.getAttribute('data-tabjump')); return; }
      if (t.classList.contains('fs-btn')) { applyFs(Number(t.getAttribute('data-size'))); return; }
      if (t.hasAttribute('data-doc')) { currentDoc = t.getAttribute('data-doc'); renderDocs(); return; }
      if (t.hasAttribute('data-staff-filter')) { staffFilter = t.getAttribute('data-staff-filter'); renderStaff(); return; }
      if (t.hasAttribute('data-ai-chip')) { askAI(t.getAttribute('data-ai-chip')); return; }
      var action = t.getAttribute('data-action');
      if (action) handleAction(action, t);
    });

    document.addEventListener('input', function (ev) {
      var tg = ev.target;
      if (!tg || !tg.matches) return;
      if (tg.matches('[data-pay-field]')) {
        var empId = tg.getAttribute('data-pay-emp');
        var field = tg.getAttribute('data-pay-field');
        var rec = payRec(empId, currentPayMonth, true);
        if (field === 'taxOverride' || field === 'localOverride') rec[field] = tg.value === '' ? null : num(tg.value);
        else rec[field] = Math.max(0, num(tg.value));
        save(); updatePayRowDom(empId); renderPaySummaryOnly(); return;
      }
      if (tg.id === 'insBaseInput') { renderInsCalc(); return; }
      if (['alHire', 'alRef', 'alUsed', 'alWage', 'alDayHours'].indexOf(tg.id) >= 0) { renderAnnualLeave(); return; }
      if (['svHire', 'svRetire', 'svWage', 'svOrdinary', 'svDays'].indexOf(tg.id) >= 0) { renderSeverance(); return; }
    });

    document.addEventListener('change', function (ev) {
      var tg = ev.target;
      if (!tg || !tg.matches) return;
      if (tg.matches('[data-txn-cat]')) {
        var tx = state.transactions.filter(function (x) { return x.id === tg.getAttribute('data-txn-cat'); })[0];
        if (tx) { tx.category = tg.value; save(); renderExpenses(); renderDashboard(); }
        return;
      }
      if (tg.matches('[data-pl-submit]')) {
        var pl = state.placements.filter(function (x) { return x.id === tg.getAttribute('data-pl-submit'); })[0];
        if (pl) { pl.submitted = tg.checked; pl.submittedDate = tg.checked ? todayYMD() : ''; save(); renderSecurity(); renderStaff(); renderDashboard(); }
        return;
      }
      if (tg.matches('[data-bg-field]')) {
        var row = tg.closest('[data-bg-emp]'); if (!row) return;
        var emp = empById(row.getAttribute('data-bg-emp')); if (!emp) return;
        if (!emp.bg) emp.bg = { consent: false, status: '미확인', requestedAt: '', checkedAt: '', memo: '' };
        var f = tg.getAttribute('data-bg-field');
        emp.bg[f] = f === 'consent' ? tg.checked : tg.value;
        save(); renderSecurity(); renderStaff(); renderDashboard();
        return;
      }
      if (tg.matches('[data-edu-field]')) {
        var row2 = tg.closest('[data-edu-emp]'); if (!row2) return;
        var emp2 = empById(row2.getAttribute('data-edu-emp')); if (!emp2) return;
        if (!emp2.edu) emp2.edu = { type: '신임교육', institution: '', doneDate: '', certNo: '', nextDate: '' };
        emp2.edu[tg.getAttribute('data-edu-field')] = tg.value;
        save(); renderSecurity(); renderStaff(); renderDashboard();
        return;
      }
      if (tg.id === 'docEmp') { dfSet(currentDoc, 'empId', tg.value); renderDocs(); return; }
      if (tg.matches('[data-doc-field]')) { var k = tg.getAttribute('data-doc-field'); dfSet(currentDoc, k, tg.value); renderDocPreview(); return; }
      if (tg.matches('[data-tax-check]')) { state.taxChecks[tg.getAttribute('data-tax-check')] = tg.checked; save(); renderTaxcal(); return; }
      if (tg.matches('[data-checklist]')) { state.checklist[tg.getAttribute('data-checklist')] = tg.checked; save(); if (currentDoc === 'taxcover') renderDocPreview(); return; }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('#empModal').hidden) { closeEmpModal(); return; }
      if (ev.key === 'Enter' && ev.target && ev.target.id === 'aiInput') { ev.preventDefault(); sendAi(); }
    });
    var modal = $('#empModal');
    if (modal) modal.addEventListener('click', function (ev) { if (ev.target === modal) closeEmpModal(); });
  }

  function buildPlacementDocById(plId) {
    var pl = null;
    if (plId) pl = state.placements.filter(function (p) { return p.id === plId; })[0] || null;
    if (!pl) {
      var sorted = state.placements.slice().sort(function (a, b) { return String(placementDeadline(a)).localeCompare(String(placementDeadline(b))); });
      pl = sorted.filter(function (p) { return !p.submitted; })[0] || sorted[0] || null;
    }
    if (!pl) return '<div class="empty-doc">등록된 배치 기록이 없습니다.</div>';
    return docPlacementDoc(pl);
  }

  /* ============================================================
     17. 초기화
     ============================================================ */
  function registerSW() {
    if ('serviceWorker' in navigator) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    }
  }
  function renderAll() {
    renderDashboard(); renderStaff(); renderPayroll(); renderSecurity(); renderExpenses(); renderTaxcal(); renderDocs(); renderAssistant(); renderCompare(); renderSettings();
    if (window.SMBU && window.SMBU.renderAll) { try { window.SMBU.renderAll(); } catch (e) {} }
    injectIcons(document);
    applyFs(state.settings.fs || 0, true);
  }
  function init() {
    state = loadState();
    if (!state.settings.payrollFiling) state.settings.payrollFiling = 'monthly';
    currentPayMonth = todayYMD().slice(0, 7);
    taxYear = Number(todayYMD().slice(0, 4));
    var e0 = state.employees[0];
    if ($('#alRef')) $('#alRef').value = todayYMD();
    if ($('#alHire')) $('#alHire').value = e0 ? (e0.hireDate || '') : '';
    if ($('#alWage')) $('#alWage').value = e0 ? e0.insBase : 0;
    if ($('#svRetire')) $('#svRetire').value = todayYMD();
    if ($('#svHire')) $('#svHire').value = e0 ? (e0.hireDate || '') : '';
    if ($('#svWage')) $('#svWage').value = e0 ? e0.insBase : 0;
    $('#brandLogo').innerHTML = ic('office');
    $('#footerLogo').innerHTML = ic('office');
    $('#heroEyebrowIc').innerHTML = ic('sparkle', 'sm');
    $('#honestIc').innerHTML = ic('alert');
    $('#guideIc').innerHTML = ic('bulb');
    var sIcon = $('#shareIcon'); if (sIcon) sIcon.innerHTML = ic('share', 'sm');
    renderHeroArt();
    buildTabs();
    bindEvents();
    applyFs(state.settings.fs || 0, true);
    renderAll();
    registerSW();
  }

  window.__SMBHUB__ = {
    getState: function () { return state; },
    save: save,
    renderAll: renderAll,
    switchTab: switchTab,
    classify: classify,
    accountOf: accountOf,
    calcInsurance: calcInsurance,
    estimateMonthlyIncomeTax: estimateMonthlyIncomeTax,
    calcAnnualLeave: calcAnnualLeave,
    calcSeverance: calcSeverance,
    placementDeadline: placementDeadline,
    generateTaxItems: generateTaxItems,
    parseCSVText: parseCSVText,
    importTransactionsFromText: importTransactionsFromText,
    getDeadlines: getDeadlines,
    buildICS: buildICS,
    /* v2.0 업그레이드 모듈(upgrade.js)용 공용 헬퍼 */
    ic: ic, esc: esc, toast: toast, num: num, fmtN: fmtN, fmtW: fmtW,
    todayYMD: todayYMD, toYMD: toYMD, addDays: addDays, diffDays: diffDays, weekdayKR: weekdayKR, parseYMD: parseYMD,
    uid: uid, clone: clone, downloadFile: downloadFile, copyText: copyText, toCSVBOM: toCSVBOM, printDoc: printDoc,
    ddayInfo: ddayInfo, nextMonthlyDay: nextMonthlyDay, nextBusinessDay: nextBusinessDay,
    empById: empById, getActiveEmployees: getActiveEmployees, getGuards: getGuards, roleInfo: roleInfo,
    payrollMonthTotals: payrollMonthTotals, renderExpenses: renderExpenses, renderDashboard: renderDashboard, renderStaff: renderStaff,
    injectIcons: injectIcons, version: META.version
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
