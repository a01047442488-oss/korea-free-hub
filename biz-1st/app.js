/*! 사업자 지원 1번지 (Biz Support 1st) v1.0 — app.js
 *  모든 계산·저장·생성은 브라우저 안에서만 (외부 요청 0, 서버 전송 0)
 */
(function () {
  'use strict';

  var D = window.BIZ1ST_DATA;
  var STORAGE_KEY = 'bizsupport1st:state:v1';
  var STAGES = ['관심', '준비중', '지원완료', '선정', '협약·정산'];
  var KIND_LABEL = { '보조금': '무상 보조금 · 안 갚는 돈', '바우처': '바우처 · 이용권', '융자': '저금리 융자·보증 · 갚는 돈' };
  var KIND_SHORT = { '보조금': '무상 보조금', '바우처': '바우처', '융자': '저리 융자' };
  var KIND_CLASS = { '보조금': 'grant', '바우처': 'voucher', '융자': 'loan' };
  var CERT_LABEL = { youth: '청년(만 39세 이하)', female: '여성기업', disabled: '장애인기업', social: '사회적기업', sogongin: '소공인', onePerson: '1인 창조기업', export: '수출기업' };
  var INDUSTRY_LABEL = {};
  D.industries.forEach(function (i) { INDUSTRY_LABEL[i.id] = i.label; });

  /* =========================================================
     상태
     ========================================================= */
  function defaultProfile() {
    var p = D.presets[0].profile;
    return { bizNo: p.bizNo, region: p.region, industry: p.industry, years: p.years, revenue: p.revenue, employees: p.employees, debtRatio: p.debtRatio, bizTypes: {} };
  }
  function defaultState() {
    return {
      v: 1,
      profile: defaultProfile(),
      diagDone: true,
      favourites: [],
      pipeline: [],
      studio: { programId: 'nat-kstart-pre', section: 'problem', answers: {}, draft: {}, history: [], prompt: '' },
      mock: { text: '', result: null },
      settle: { total: 40000000, self: 10000000, spent: 12000000, days: 45 },
      checks: { dueDate: '2027-01-31', done: {} },
      prefs: { fs: 0, kind: 'all', region: '전체', sort: 'dday', favOnly: false, search: '' }
    };
  }
  var state = defaultState();

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return;
      var d = defaultState();
      state = Object.assign(d, s);
      state.profile = Object.assign(d.profile, s.profile || {});
      state.profile.bizTypes = Object.assign({}, (s.profile && s.profile.bizTypes) || {});
      state.studio = Object.assign(d.studio, s.studio || {});
      state.studio.answers = Object.assign({}, (s.studio && s.studio.answers) || {});
      state.studio.draft = Object.assign({}, (s.studio && s.studio.draft) || {});
      state.studio.history = Array.isArray(state.studio.history) ? state.studio.history : [];
      state.mock = Object.assign(d.mock, s.mock || {});
      state.settle = Object.assign(d.settle, s.settle || {});
      state.checks = Object.assign(d.checks, s.checks || {});
      state.checks.done = Object.assign({}, (s.checks && s.checks.done) || {});
      state.prefs = Object.assign(d.prefs, s.prefs || {});
      state.favourites = Array.isArray(state.favourites) ? state.favourites : [];
      state.pipeline = Array.isArray(state.pipeline) ? state.pipeline : [];
    } catch (e) { state = defaultState(); }
  }
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 환경 무시 */ }
  }

  /* =========================================================
     공통 유틸
     ========================================================= */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;'; }); }
  function toNum(v) { var n = Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, '')); return isFinite(n) ? n : 0; }
  function fmtWon(n) {
    n = Number(n) || 0;
    if (n >= 100000000) { var eok = n / 100000000; return (eok >= 10 ? Math.round(eok) : Math.round(eok * 10) / 10) + '억원'; }
    if (n >= 10000) return Math.round(n / 10000).toLocaleString('ko-KR') + '만원';
    return n.toLocaleString('ko-KR') + '원';
  }
  function fmtNum(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
  function yearBand(y) { y = Number(y) || 0; if (y === 0) return '예비'; if (y <= 1) return '1년 미만'; if (y <= 2) return '1~3년'; if (y <= 5) return '3~7년'; if (y <= 8) return '7~10년'; return '10년 이상'; }
  function empBand(n) { n = Number(n) || 0; if (n === 0) return '0명(혼자)'; if (n <= 4) return '1~4명'; if (n <= 9) return '5~9명'; return '10명 이상'; }
  function revenueBand(v) { v = Number(v) || 0; if (v <= 0) return '매출 없음'; if (v <= 1000) return '1,400만원 이하'; if (v <= 3000) return '1,400만~5,000만원'; if (v <= 7500) return '5,000만~1억원'; if (v <= 20000) return '1억~3억원'; return '3억원 이상'; }
  function todayMidnight() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function parseDate(str) { if (!str) return null; var a = String(str).split('-'); if (a.length !== 3) return null; var d = new Date(+a[0], +a[1] - 1, +a[2]); d.setHours(0, 0, 0, 0); return isNaN(d.getTime()) ? null : d; }
  function daysUntil(str) { var d = parseDate(str); if (!d) return null; return Math.round((d.getTime() - todayMidnight().getTime()) / 86400000); }
  function ddayInfo(p) {
    if (!p.deadline || p.deadline === 'rolling') return { type: 'rolling', dday: null, label: '상시 · 소진 시', cls: 'rolling' };
    var n = daysUntil(p.deadline);
    if (n == null) return { type: 'rolling', dday: null, label: '상시 · 소진 시', cls: 'rolling' };
    if (n < 0) return { type: 'fixed', dday: n, label: '마감', cls: 'closed' };
    if (n === 0) return { type: 'fixed', dday: 0, label: 'D-DAY', cls: 'urgent' };
    return { type: 'fixed', dday: n, label: 'D-' + n, cls: n <= 14 ? 'urgent' : n <= 30 ? 'soon' : '' };
  }
  function ddaySortVal(p) { var i = ddayInfo(p); if (i.type === 'fixed' && i.dday >= 0) return i.dday; if (i.type === 'rolling') return 100000; return 200000 - i.dday; }
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function copyText(text, okMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta);
        ta.select(); var ok = document.execCommand('copy'); document.body.removeChild(ta);
        toast(ok ? okMsg : '복사에 실패했어요. 직접 선택해 복사해 주세요.');
      } catch (e) { toast('복사에 실패했어요. 직접 선택해 복사해 주세요.'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }).catch(fallback);
    } else fallback();
  }
  function downloadBlob(filename, content, mime) {
    try {
      var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      return true;
    } catch (e) { toast('파일 저장을 지원하지 않는 브라우저예요.'); return false; }
  }
  function programById(id) { for (var i = 0; i < D.programs.length; i++) if (D.programs[i].id === id) return D.programs[i]; return null; }

  /* =========================================================
     사업자등록번호 체크섬
     ========================================================= */
  function bizNoCheck(str) {
    var digits = String(str || '').replace(/\D/g, '');
    if (!digits) return { state: 'empty', digits: '', msg: '미입력 (예비창업자 가능)' };
    if (digits.length !== 10) return { state: 'bad', digits: digits, msg: '10자리가 아니에요 (' + digits.length + '자리)' };
    var w = [1, 3, 7, 1, 3, 7, 1, 3, 5], sum = 0, i;
    for (i = 0; i < 9; i++) sum += (+digits[i]) * w[i];
    sum += Math.floor((+digits[8]) * 5 / 10);
    var check = (10 - (sum % 10)) % 10;
    if (check === +digits[9]) return { state: 'ok', digits: digits, msg: '체크섬 통과 ✓ (형식 유효)' };
    return { state: 'bad', digits: digits, msg: '체크섬 불일치 — 번호를 확인하세요' };
  }
  function formatBizNo(str) {
    var d = String(str || '').replace(/\D/g, '').slice(0, 10);
    if (d.length <= 3) return d;
    if (d.length <= 5) return d.slice(0, 3) + '-' + d.slice(3);
    return d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5);
  }

  /* =========================================================
     진단 평가 엔진
     ========================================================= */
  function evaluateProgram(p, profile) {
    var t = p.target || {};
    var checks = [];
    var years = Number(profile.years) || 0;
    var isPre = years === 0;
    var bad = []; // 안내용
    function push(key, label, st, detail) { checks.push({ key: key, label: label, state: st, detail: detail || '' }); }

    /* 사업자등록(예비) 요건 */
    if (isPre) {
      if (t.preOnly) push('biz', '예비창업자 대상', 'met', '사업자등록 전 예비창업자');
      else if (t.allowPre) push('biz', '예비창업자 신청 가능', 'met', '예비창업자 허용 공고');
      else push('biz', '사업자등록 필요', 'unmet', '사업자등록 후 신청 가능');
    } else {
      if (t.preOnly) push('biz', '예비창업자 전용', 'unmet', '사업자등록 없는 예비창업자만 신청');
      else push('biz', '사업자등록 사업자', 'met', '');
    }

    /* 사업자등록번호 형식 (사업자 대상 공고만) */
    if (!isPre && !t.allowPre) {
      var bc = bizNoCheck(profile.bizNo);
      if (bc.state === 'ok') push('bizno', '사업자등록번호 형식 유효', 'met', '체크섬 통과');
      else push('bizno', '사업자등록번호 확인 필요', 'unknown', bc.state === 'empty' ? '번호 미입력' : bc.msg);
    }

    /* 지역 */
    if (p.scope.indexOf('전국') >= 0) push('region', '전국 사업', 'met', '지역 제한 없음');
    else if (p.scope.indexOf(profile.region) >= 0) {
      var extra = p.regionLabel.indexOf('포항') >= 0 ? ' · 포항시 소재 사업장 확인 필요' : '';
      push('region', p.regionLabel + ' 지역', 'met', extra ? extra.slice(3) : '');
    } else push('region', p.scope.join('·') + ' 지역 대상', 'unmet', '내 지역: ' + profile.region);

    /* 업종 */
    if (t.excludeIndustries && t.excludeIndustries.indexOf(profile.industry) >= 0) {
      push('industry', '제외업종 해당 (' + (INDUSTRY_LABEL[profile.industry] || profile.industry) + ')', 'unmet', '정책자금 융자제외 업종');
    } else if (t.industries && t.industries.length && t.industries.indexOf(profile.industry) < 0) {
      push('industry', '업종 제한', 'unmet', '대상 업종 아님');
    } else if (t.excludeIndustries && t.excludeIndustries.length) {
      push('industry', '제외업종 아님', 'met', '');
    }

    /* 업력 */
    if (t.preOnly) { /* 위에서 처리 */ }
    else if (isPre) { /* 예비는 허용 공고만 위에서 통과 */ }
    else {
      if (t.yearsMax != null || t.yearsMin != null) {
        var minY = t.yearsMin == null ? 0 : t.yearsMin;
        var maxY = t.yearsMax == null ? 999 : t.yearsMax;
        if (years < minY) push('years', '업력 ' + minY + '년 이상', 'unmet', '입력 업력 ' + years + '년');
        else if (years > maxY) push('years', '업력 ' + maxY + '년 이내', 'unmet', '입력 업력 ' + years + '년');
        else push('years', '업력 ' + (t.yearsMin != null ? minY + '~' : '') + (t.yearsMax != null ? maxY + '년 이내' : ''), 'met', '입력 업력 ' + years + '년');
      }
    }
    if (isPre && t.allowPre && !t.preOnly && (t.yearsMax != null || t.yearsMin != null)) {
      if (t.yearsMax != null && years > t.yearsMax) push('years', '업력 ' + t.yearsMax + '년 이내', 'unmet', '');
      else push('years', '예비창업자 업력 허용', 'met', '');
    }

    /* 상시근로자 */
    if (t.employeesMax != null) {
      if (Number(profile.employees) > t.employeesMax) push('emp', '상시근로자 ' + t.employeesMax + '명 이하', 'unmet', '입력 ' + empBand(profile.employees));
      else push('emp', '상시근로자 ' + t.employeesMax + '명 이하', 'met', '');
    } else if (t.employeesMax === null && t.cert === 'social') {
      /* social 제한 없음 */
    }

    /* 매출 */
    if (t.revenueMax != null) {
      if (Number(profile.revenue) > t.revenueMax) push('rev', '연매출 ' + fmtWon(t.revenueMax) + ' 이하', 'unmet', '입력 ' + revenueBand(profile.revenue));
      else push('rev', '연매출 ' + fmtWon(t.revenueMax) + ' 이하', 'met', '');
    }

    /* 자격·인증 */
    if (t.cert) {
      var label = CERT_LABEL[t.cert] || t.cert;
      if (profile.bizTypes && profile.bizTypes[t.cert]) push('cert', label + ' 해당', 'met', '');
      else push('cert', label + ' 확인 필요', 'unknown', '인증·자격 해당 여부 미확인');
    }

    /* 상태 판정: 미확인 조건은 충족으로 보지 않음 */
    var hasUnmet = checks.some(function (c) { return c.state === 'unmet'; });
    var hasUnknown = checks.some(function (c) { return c.state === 'unknown'; });
    var status = hasUnmet ? 'excluded' : (hasUnknown ? 'check' : 'eligible');

    /* 점수·등급 */
    var score = status === 'eligible' ? 76 : (status === 'check' ? 52 : 20);
    if (p.kind === '보조금') score += 10; else if (p.kind === '바우처') score += 6; else score += 3;
    if (p.scope.indexOf('전국') < 0) score += 2;
    var amt = p.amount || 0;
    if (amt >= 100000000) score += 10; else if (amt >= 50000000) score += 8; else if (amt >= 10000000) score += 5; else if (amt >= 3000000) score += 2;
    var di = ddayInfo(p);
    if (status !== 'excluded' && di.type === 'fixed' && di.dday >= 0 && di.dday <= 14) score += 2;
    if (status === 'eligible') score += 4;
    score = Math.max(0, Math.min(100, score));
    var grade;
    if (status === 'excluded') grade = 'D';
    else if (score >= 95) grade = 'S';
    else if (score >= 85) grade = 'A';
    else if (score >= 70) grade = 'B';
    else if (score >= 55) grade = 'C';
    else grade = 'D';

    return {
      id: p.id, program: p, status: status, grade: grade, score: score, checks: checks,
      unmet: checks.filter(function (c) { return c.state === 'unmet'; }),
      unknown: checks.filter(function (c) { return c.state === 'unknown'; }),
      dday: di
    };
  }
  function evaluateAll(profile) {
    return D.programs.map(function (p) { return evaluateProgram(p, profile); });
  }
  function evalById(id) {
    var p = programById(id); if (!p) return null;
    return evaluateProgram(p, state.profile);
  }

  /* =========================================================
     탭 전환
     ========================================================= */
  function switchTab(tabId) {
    $$('.tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tabId;
      b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (pn) { pn.classList.toggle('active', pn.getAttribute('data-panel') === tabId); });
    try { history.replaceState(null, '', '#' + tabId); } catch (e) {}
    if (tabId === 'track') { renderPipeline(); renderSettle(); renderChecklist(); }
    if (tabId === 'studio') renderStudio();
    if (tabId === 'search') renderProgramList();
    var bar = $('#tabbar');
    if (bar && window.scrollY > bar.offsetTop + 80) window.scrollTo({ top: bar.offsetTop - 8, behavior: 'smooth' });
  }

  /* =========================================================
     진단 화면
     ========================================================= */
  function initForm() {
    var regionSel = $('#inRegion'), indSel = $('#inIndustry'), yrSel = $('#inYears'), revSel = $('#inRevenue'), empSel = $('#inEmployees');
    regionSel.innerHTML = D.regions.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('');
    indSel.innerHTML = D.industries.map(function (i) { return '<option value="' + esc(i.id) + '">' + esc(i.label) + '</option>'; }).join('');
    yrSel.innerHTML = D.yearsOptions.map(function (o) { return '<option value="' + o.value + '">' + esc(o.label) + '</option>'; }).join('');
    revSel.innerHTML = D.revenueOptions.map(function (o) { return '<option value="' + o.value + '">' + esc(o.label) + '</option>'; }).join('');
    empSel.innerHTML = D.employeeOptions.map(function (o) { return '<option value="' + o.value + '">' + esc(o.label) + '</option>'; }).join('');
    $('#bizTypeRow').innerHTML = D.bizTypes.map(function (b) {
      return '<label class="biz-check"><input type="checkbox" data-cert="' + b.id + '"><span>' + esc(b.label) + '</span></label>';
    }).join('');
    $('#presetRow').innerHTML = D.presets.map(function (pr) {
      return '<button type="button" class="preset-btn" data-preset="' + pr.id + '">' +
        '<svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-' + (pr.icon === 'cafe' ? 'cafe' : pr.icon) + '"/></svg>' +
        '<b>' + esc(pr.title) + '</b><small>' + esc(pr.desc) + '</small></button>';
    }).join('');

    $('#btnDiagnose').addEventListener('click', function (e) { e.preventDefault(); readFormIntoProfile(); state.diagDone = true; saveState(); renderDiagResult(); renderProgramList(); toast('진단을 완료했어요. 결과를 확인해 보세요.'); });
    $('#diagForm').addEventListener('submit', function (e) { e.preventDefault(); });
    $('#btnDiagReset').addEventListener('click', function () {
      state.profile = { bizNo: '', region: '경북', industry: 'cafe', years: 0, revenue: 0, employees: 0, debtRatio: 0, bizTypes: {} };
      state.diagDone = false; saveState(); syncFormFromProfile(); $('#diagResult').innerHTML = ''; renderProgramList();
      toast('입력을 초기화했어요.');
    });
    $('#inBizNo').addEventListener('input', function () {
      var el = this; var f = formatBizNo(el.value); if (el.value !== f) el.value = f;
      state.profile.bizNo = f; updateBizNoBadge(); saveState();
    });
    $('#presetRow').addEventListener('click', function (e) {
      var btn = e.target.closest('.preset-btn'); if (!btn) return;
      var pr = D.presets.filter(function (x) { return x.id === btn.getAttribute('data-preset'); })[0]; if (!pr) return;
      state.profile = JSON.parse(JSON.stringify(pr.profile));
      state.diagDone = true; saveState(); syncFormFromProfile(); renderDiagResult(); renderProgramList();
      $$('.preset-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
      toast('「' + pr.title + '」 프리셋으로 진단했어요.');
    });
    syncFormFromProfile();
  }
  function updateBizNoBadge() {
    var b = bizNoCheck(state.profile.bizNo), el = $('#bizNoState');
    el.className = 'bizno-badge ' + (b.state === 'ok' ? 'ok' : b.state === 'bad' ? 'bad' : 'empty');
    el.textContent = b.msg;
  }
  function syncFormFromProfile() {
    var p = state.profile;
    $('#inBizNo').value = p.bizNo || '';
    $('#inRegion').value = p.region || '경북';
    $('#inIndustry').value = p.industry || 'cafe';
    $('#inYears').value = String(p.years == null ? 0 : p.years);
    $('#inRevenue').value = String(p.revenue == null ? 0 : p.revenue);
    $('#inEmployees').value = String(p.employees == null ? 0 : p.employees);
    $('#inDebt').value = (p.debtRatio === 0 || p.debtRatio) ? p.debtRatio : '';
    $$('#bizTypeRow input').forEach(function (c) { c.checked = !!(p.bizTypes && p.bizTypes[c.getAttribute('data-cert')]); });
    updateBizNoBadge();
    var pid = null;
    D.presets.forEach(function (pr) { if (pr.profile.bizNo === p.bizNo && pr.profile.region === p.region && pr.profile.industry === p.industry && pr.profile.years === p.years && pr.profile.revenue === p.revenue && pr.profile.employees === p.employees) pid = pr.id; });
    $$('.preset-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-preset') === pid); });
  }
  function readFormIntoProfile() {
    var p = state.profile;
    p.bizNo = formatBizNo($('#inBizNo').value);
    p.region = $('#inRegion').value;
    p.industry = $('#inIndustry').value;
    p.years = Number($('#inYears').value) || 0;
    p.revenue = Number($('#inRevenue').value) || 0;
    p.employees = Number($('#inEmployees').value) || 0;
    p.debtRatio = $('#inDebt').value === '' ? 0 : toNum($('#inDebt').value);
    p.bizTypes = {};
    $$('#bizTypeRow input').forEach(function (c) { if (c.checked) p.bizTypes[c.getAttribute('data-cert')] = true; });
    updateBizNoBadge();
  }

  function targetSummary(p) {
    var t = p.target || {}, parts = [];
    parts.push(p.regionLabel);
    if (t.preOnly) parts.push('예비창업자');
    else if (t.allowPre) parts.push('예비·사업자');
    else parts.push('사업자');
    if (t.yearsMin != null || t.yearsMax != null) parts.push('업력 ' + (t.yearsMin != null ? t.yearsMin : 0) + '~' + (t.yearsMax != null ? t.yearsMax : '∞') + '년');
    if (t.employeesMax != null) parts.push('직원 ' + t.employeesMax + '명 이하');
    if (t.cert) parts.push(CERT_LABEL[t.cert] || t.cert);
    return parts.join(' · ');
  }

  function gradeBadge(grade, withLabel) {
    var label = grade === 'S' ? '최상' : grade === 'A' ? '우수' : grade === 'B' ? '양호' : grade === 'C' ? '검토' : '제외';
    return '<span class="grade-wrap"><span class="grade-badge g-' + grade + '" aria-label="적합도 등급 ' + grade + '">' + grade + '</span>' + (withLabel ? '<small>' + label + '</small>' : '') + '</span>';
  }
  function ddayBadge(di) { return '<span class="dday-badge ' + di.cls + '">' + esc(di.label) + '</span>'; }
  function kindBadge(p) { return '<span class="kind-badge kind-' + KIND_CLASS[p.kind] + '">' + esc(KIND_LABEL[p.kind]) + '</span>'; }

  function reqChips(ev) {
    return ev.checks.map(function (c) {
      var mark = c.state === 'met' ? '✓' : c.state === 'unmet' ? '✕' : '?';
      return '<span class="req-chip ' + c.state + '" title="' + esc(c.detail || '') + '">' + mark + ' ' + esc(c.label) + '</span>';
    }).join('');
  }

  function renderDiagResult() {
    var box = $('#diagResult');
    if (!state.diagDone) { box.innerHTML = ''; return; }
    var evals = evaluateAll(state.profile);
    var eligible = evals.filter(function (e) { return e.status === 'eligible'; }).sort(byGrade);
    var check = evals.filter(function (e) { return e.status === 'check'; }).sort(byGrade);
    var excluded = evals.filter(function (e) { return e.status === 'excluded'; }).sort(byGrade);
    var p = state.profile;
    var bc = bizNoCheck(p.bizNo);
    var isPre = (Number(p.years) || 0) === 0;
    var empLimit = p.industry === 'manufacture' ? 9 : 4;
    var alerts = [];

    if (p.debtRatio > 200) alerts.push({ cls: 'alert-danger', icon: 'shield', title: '부채비율 경보 (' + p.debtRatio + '%)', body: '부채비율이 200%를 넘었어요. 융자·보증 심사에서 감점이나 한도 축소 가능성이 있어, 먼저 부채 정리 계획을 세우고 이차보전·보조금 위주로 노려 보세요.' });
    else if (p.debtRatio > 100) alerts.push({ cls: 'alert-warn', icon: 'shield', title: '부채비율 주의 (' + p.debtRatio + '%)', body: '부채비율 100% 초과 상태예요. 융자 신청 시 매출·현금흐름 증빙을 꼼꼼히 준비하세요.' });

    if (p.industry === 'realestate' && !isPre) alerts.push({ cls: 'alert-warn', icon: 'bank', title: '부동산업은 융자제외 업종', body: '소상공인 정책자금(일반·긴급·혁신성장 등)은 부동산업을 융자제외 업종으로 둡니다. 보조금·바우처·지역 특례 지원 위주로 탐색해 보세요.' });
    if (!isPre && Number(p.employees) > empLimit) alerts.push({ cls: 'alert-danger', icon: 'building', title: '소상공인 규모 기준 초과', body: '상시근로자 ' + empBand(p.employees) + '은 소상공인 기준(' + (p.industry === 'manufacture' ? '제조업 10명 미만' : '그 외 5명 미만') + ')을 넘어 소상공인 지원사업 대부분에서 제외됩니다. 중소기업기본법상 소기업·중기업 지원사업을 확인하세요.' });
    if (!isPre && bc.state !== 'ok') alerts.push({ cls: 'alert-warn', icon: 'building', title: '사업자등록번호 확인 필요', body: bc.state === 'empty' ? '사업자등록번호를 비워 두면 사업자 요건 사업은 모두 [확인 필요]로 처리됩니다.' : '입력한 번호가 체크섬 검증을 통과하지 못했어요: ' + bc.msg });
    if (isPre) alerts.push({ cls: 'alert-info', icon: 'rocket', title: '예비창업자로 진단했어요', body: '사업자등록 전에는 예비창업패키지·로컬크리에이터처럼 예비창업자를 허용하는 사업만 충족으로 집계되고, 사업자 요건 사업은 [제외]로 표시됩니다.' });

    /* 중복수혜 위험 */
    var groups = {};
    eligible.concat(check).forEach(function (e) { var g = e.program.overlapGroup || e.id; (groups[g] = groups[g] || []).push(e.program); });
    Object.keys(groups).forEach(function (g) {
      if (groups[g].length >= 2) {
        alerts.push({ cls: 'alert-warn', icon: 'flag', title: '중복수혜 위험 경보 · ' + groups[g].length + '건', body: groups[g].map(function (x) { return x.short || x.name; }).join(' / ') + ' — 같은 사업군은 한도 합산·중복 선정 제한이 있을 수 있습니다. 관심 등록 전에 공고문의 중복지원 제한을 확인하세요.' });
      }
    });

    var summary = '' +
      '<div class="diag-summary">' +
        '<h3>' + esc(p.region) + ' · ' + esc(INDUSTRY_LABEL[p.industry] || p.industry) + ' · ' + (isPre ? '예비창업자' : '업력 ' + yearBand(p.years) + ' · 직원 ' + empBand(p.employees)) + ' · 매출 ' + revenueBand(p.revenue) + '</h3>' +
        '<p>확인한 조건만 충족으로 집계했습니다. 미확인(인증·번호 등) 조건은 충족으로 보지 않고 <b>확인 필요</b>로 분리했어요.</p>' +
        '<div class="diag-stats">' +
          '<div class="diag-stat"><b>' + eligible.length + '</b><span>요건 충족 (등급 S~D)</span></div>' +
          '<div class="diag-stat"><b>' + check.length + '</b><span>확인 필요 (미확인 조건)</span></div>' +
          '<div class="diag-stat"><b>' + excluded.length + '</b><span>제외 (충족 조건 있음)</span></div>' +
          '<div class="diag-stat"><b>' + evals.length + '</b><span>전체 지원사업 (17개 시·도)</span></div>' +
        '</div>' +
      '</div>';

    var alertsHtml = alerts.length ? '<div class="diag-alerts">' + alerts.map(function (a) {
      return '<div class="alert-card ' + a.cls + '"><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-' + a.icon + '"/></svg><div><b>' + esc(a.title) + '</b>' + esc(a.body) + '</div></div>';
    }).join('') + '</div>' : '';

    function rowHtml(e) {
      var prog = e.program;
      var fav = state.favourites.indexOf(prog.id) >= 0;
      var inPipe = state.pipeline.some(function (x) { return x.pid === prog.id; });
      var isEx = e.status === 'excluded';
      var head = isEx
        ? '<span class="req-chip unmet">✕ 제외 사유</span>'
        : gradeBadge(e.grade, true);
      return '<div class="diag-row st-' + e.status + '" data-pid="' + prog.id + '">' +
        '<div class="diag-row-main">' +
          '<div class="diag-row-title"><b>' + esc(prog.name) + '</b>' + kindBadge(prog) + (prog.sim ? '<span class="sim-badge">시뮬레이션</span>' : '') + ddayBadge(e.dday) + '</div>' +
          '<div class="diag-row-org">' + esc(prog.org) + '</div>' +
          '<div class="diag-row-benefit">' + esc(prog.benefit) + ' · ' + esc(prog.selfPay) + '</div>' +
          '<div class="req-chips">' + reqChips(e) + '</div>' +
        '</div>' +
        '<div class="diag-row-side">' +
          '<div>' + head + '</div>' +
          '<div class="diag-row-actions">' +
            (isEx ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-action="studio" data-id="' + prog.id + '">신청서 작업실로</button>') +
            '<button type="button" class="btn btn-ghost btn-sm fav-btn' + (fav ? ' is-on' : '') + '" data-action="fav" data-id="' + prog.id + '">' + (fav ? '★ 관심 등록됨' : '☆ 관심 등록') + '</button>' +
            (isEx ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-action="pipe" data-id="' + prog.id + '">' + (inPipe ? '✓ 파이프라인' : '+ 파이프라인') + '</button>') +
          '</div>' +
        '</div>' +
      '</div>';
    }

    var eligibleHtml = eligible.length
      ? '<div class="diag-group"><div class="diag-group-head"><h4>✓ 요건 충족</h4><span class="count">' + eligible.length + '건 · 입력한 조건을 모두 확인한 사업</span></div>' + eligible.map(rowHtml).join('') + '</div>'
      : '<div class="diag-group"><div class="diag-group-head"><h4>요건 충족</h4></div><div class="empty-state">입력한 조건을 모두 충족하는 사업이 없습니다. 확인 필요 사업의 조건을 확인하거나 입력값을 바꿔 다시 진단해 보세요.</div></div>';
    var checkHtml = check.length
      ? '<div class="diag-group"><div class="diag-group-head"><h4>? 확인 필요</h4><span class="count">' + check.length + '건 · 미확인 조건(인증·번호 등)이 있어 충족으로 세지 않음</span></div>' + check.map(rowHtml).join('') + '</div>'
      : '';
    var excludedHtml = excluded.length
      ? '<details class="diag-group diag-excluded"><summary class="diag-group-head" style="cursor:pointer"><h4 style="display:inline">✕ 제외 ' + excluded.length + '건 펼쳐 보기</h4><span class="count">충족하지 못한 조건이 1개 이상</span></summary>' + excluded.map(rowHtml).join('') + '</details>'
      : '';

    box.innerHTML = summary + alertsHtml + eligibleHtml + checkHtml + excludedHtml;
    var sc = $('#statCount'); if (sc) sc.textContent = String(D.programs.length);
  }
  function byGrade(a, b) {
    var order = { S: 5, A: 4, B: 3, C: 2, D: 1 };
    if (order[b.grade] !== order[a.grade]) return order[b.grade] - order[a.grade];
    if (b.score !== a.score) return b.score - a.score;
    return ddaySortVal(a.program) - ddaySortVal(b.program);
  }

  /* =========================================================
     지원금 탐색
     ========================================================= */
  function initSearch() {
    var kinds = ['all', '보조금', '바우처', '융자'];
    var counts = { all: D.programs.length, '보조금': 0, '바우처': 0, '융자': 0 };
    D.programs.forEach(function (p) { counts[p.kind]++; });
    $('#cntAll').textContent = counts.all; $('#cntGrant').textContent = counts['보조금']; $('#cntVoucher').textContent = counts['바우처']; $('#cntLoan').textContent = counts['융자'];

    var regs = ['전체'].concat(D.regions);
    $('#regionChips').innerHTML = regs.map(function (r) {
      var n = r === '전체' ? D.programs.length : D.programs.filter(function (p) { return p.scope.indexOf('전국') >= 0 || p.scope.indexOf(r) >= 0; }).length;
      return '<button type="button" class="region-chip' + (r === state.prefs.region ? ' active' : '') + '" data-region="' + esc(r) + '">' + esc(r) + '<span class="rc-count">' + n + '</span></button>';
    }).join('');
    $('#inSearch').value = state.prefs.search || '';
    $('#inSort').value = state.prefs.sort || 'dday';
    $('#favOnly').checked = !!state.prefs.favOnly;
    $$('.kind-tab').forEach(function (b) { var on = b.getAttribute('data-kind') === state.prefs.kind; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });

    $('#inSearch').addEventListener('input', function () { state.prefs.search = this.value; saveState(); renderProgramList(); });
    $('#inSort').addEventListener('change', function () { state.prefs.sort = this.value; saveState(); renderProgramList(); });
    $('#favOnly').addEventListener('change', function () { state.prefs.favOnly = this.checked; saveState(); renderProgramList(); });
    $('#kindTabs').addEventListener('click', function (e) {
      var b = e.target.closest('.kind-tab'); if (!b) return;
      state.prefs.kind = b.getAttribute('data-kind'); saveState();
      $$('.kind-tab').forEach(function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
      renderProgramList();
    });
    $('#regionChips').addEventListener('click', function (e) {
      var b = e.target.closest('.region-chip'); if (!b) return;
      state.prefs.region = b.getAttribute('data-region'); saveState();
      $$('.region-chip').forEach(function (x) { x.classList.toggle('active', x === b); });
      renderProgramList();
    });
  }
  function filteredPrograms() {
    var pf = state.prefs, q = (pf.search || '').trim().toLowerCase();
    return D.programs.filter(function (p) {
      if (pf.kind !== 'all' && p.kind !== pf.kind) return false;
      if (pf.region !== '전체' && p.scope.indexOf('전국') < 0 && p.scope.indexOf(pf.region) < 0) return false;
      if (pf.favOnly && state.favourites.indexOf(p.id) < 0) return false;
      if (q) {
        var hay = [p.name, p.org, p.summary, p.benefit, p.regionLabel, (p.tags || []).join(' '), KIND_SHORT[p.kind]].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }
  function renderProgramList() {
    var listEl = $('#programList'); if (!listEl) return;
    var evals = evaluateAll(state.profile);
    var evalMap = {}; evals.forEach(function (e) { evalMap[e.id] = e; });
    var items = filteredPrograms().map(function (p) { return { p: p, e: evalMap[p.id] }; });
    var sort = state.prefs.sort;
    items.sort(function (a, b) {
      if (sort === 'fit') return byGrade(a.e, b.e);
      if (sort === 'amount') return (b.p.amount || 0) - (a.p.amount || 0);
      if (sort === 'name') return a.p.name.localeCompare(b.p.name, 'ko');
      var da = ddaySortVal(a.p), db = ddaySortVal(b.p);
      if (da !== db) return da - db;
      return byGrade(a.e, b.e);
    });
    var cnt = { eligible: 0, check: 0, excluded: 0 };
    evals.forEach(function (e) { cnt[e.status]++; });
    var total = evals.length;
    $('#searchSummary').textContent = '표시 ' + items.length + '건 / 전체 ' + total + '건 · 요건 충족 ' + cnt.eligible + ' · 확인 필요 ' + cnt.check + ' · 제외 ' + cnt.excluded;

    if (!items.length) {
      listEl.innerHTML = '<div class="empty-state">조건에 맞는 사업이 없어요. 검색어·지역·유형 필터를 바꿔 보세요.</div>';
      return;
    }
    listEl.innerHTML = items.map(function (it) {
      var p = it.p, e = it.e;
      var fav = state.favourites.indexOf(p.id) >= 0;
      var inPipe = state.pipeline.some(function (x) { return x.pid === p.id; });
      var stLabel = e.status === 'eligible' ? '요건 충족' : e.status === 'check' ? '확인 필요' : '제외';
      var stCls = e.status === 'eligible' ? 'met' : e.status === 'check' ? 'unknown' : 'unmet';
      return '<article class="program-card kind-' + KIND_CLASS[p.kind] + '" data-pid="' + p.id + '">' +
        '<div class="pc-top">' + kindBadge(p) + (p.sim ? '<span class="sim-badge">시뮬레이션</span>' : '') + '<span class="req-chip ' + stCls + '">' + stLabel + '</span>' + ddayBadge(e.dday) + gradeBadge(e.grade) + '</div>' +
        '<h3 class="pc-title">' + esc(p.name) + '</h3>' +
        '<p class="pc-org">' + esc(p.org) + '</p>' +
        '<p class="pc-summary">' + esc(p.summary) + '</p>' +
        '<div class="pc-benefit"><span>' + esc(p.benefit) + '</span><span>' + esc(p.selfPay) + '</span><span>' + esc(p.limit) + '</span></div>' +
        '<div class="pc-meta"><span><b>대상</b> ' + esc(targetSummary(p)) + '</span><span><b>주기</b> ' + esc(p.cycle) + '</span><span><b>기간</b> ' + esc(p.period) + '</span><span><b>마감</b> ' + esc(p.deadlineNote || p.cycle) + '</span></div>' +
        '<div class="pc-req">' + reqChips(e) + '</div>' +
        '<div class="pc-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm fav-btn' + (fav ? ' is-on' : '') + '" data-action="fav" data-id="' + p.id + '">' + (fav ? '★ 관심 등록됨' : '☆ 관심 등록') + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="studio" data-id="' + p.id + '">신청서 작업실로</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-action="pipe" data-id="' + p.id + '">' + (inPipe ? '✓ 파이프라인' : '+ 파이프라인') + '</button>' +
          '<a class="btn btn-ghost btn-sm" href="' + esc(p.source.url) + '" target="_blank" rel="noopener noreferrer">원문 ↗</a>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* 공통: 관심·파이프라인·작업실 클릭 (진단 결과 + 탐색 목록) */
  function handleProgramAction(e) {
    var btn = e.target.closest('button[data-action]'); if (!btn) return;
    var action = btn.getAttribute('data-action'), id = btn.getAttribute('data-id');
    var prog = programById(id); if (!prog) return;
    if (action === 'fav') {
      var i = state.favourites.indexOf(id);
      if (i >= 0) { state.favourites.splice(i, 1); toast('관심 등록을 해제했어요.'); }
      else { state.favourites.push(id); toast('관심 등록! [선정 후 관리] 파이프라인에서도 볼 수 있어요.'); }
      saveState(); renderDiagResult(); renderProgramList(); renderPipeline();
    } else if (action === 'pipe') {
      if (!state.pipeline.some(function (x) { return x.pid === id; })) {
        state.pipeline.push({ pid: id, stage: 0, addedAt: Date.now() });
        if (state.favourites.indexOf(id) < 0) state.favourites.push(id);
        saveState(); toast('파이프라인 [관심] 단계에 담았어요.');
      } else { toast('이미 파이프라인에 있어요.'); }
      renderDiagResult(); renderProgramList(); renderPipeline();
    } else if (action === 'studio') {
      openStudio(id);
    }
  }

  /* =========================================================
     신청서 작업실
     ========================================================= */
  var pendingReview = null;

  function studioProgram() {
    return programById(state.studio.programId) || D.programs[0];
  }
  function templateFor(prog) {
    var key = (prog && prog.agency) || 'sbiz24';
    return { key: key, tpl: D.hwpTemplates[key] || D.hwpTemplates.sbiz24 };
  }
  function initStudio() {
    var groups = { '보조금': [], '바우처': [], '융자': [] };
    D.programs.forEach(function (p) { groups[p.kind].push(p); });
    var html = '';
    ['보조금', '바우처', '융자'].forEach(function (k) {
      html += '<optgroup label="' + KIND_LABEL[k] + '">';
      groups[k].forEach(function (p) { html += '<option value="' + p.id + '">' + esc(p.name) + (p.sim ? ' (시뮬레이션)' : '') + '</option>'; });
      html += '</optgroup>';
    });
    $('#studioProgram').innerHTML = html;
    if (!programById(state.studio.programId)) state.studio.programId = D.programs[0].id;
    $('#studioProgram').value = state.studio.programId;
    $('#studioProgram').addEventListener('change', function () {
      state.studio.programId = this.value; pendingReview = null; saveState(); hideReview(); renderStudio();
    });
    $('#sectionNav').addEventListener('click', function (e) {
      var b = e.target.closest('.sec-btn'); if (!b) return;
      state.studio.section = b.getAttribute('data-sec'); pendingReview = null; hideReview(); saveState(); renderStudio();
    });
    $('#sectionCard').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-saction]'); if (!b) return;
      var act = b.getAttribute('data-saction');
      if (act === 'review') requestReview();
      else if (act === 'example') {
        var sec = currentSection(), ta = $('#qcText'); if (!ta) return;
        ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + '\n\n' : '') + sec.placeholder.replace(/^예\)\s*/, '');
        ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus();
      } else if (act === 'clear') {
        var t2 = $('#qcText'); if (!t2) return; t2.value = ''; t2.dispatchEvent(new Event('input', { bubbles: true })); t2.focus();
      }
    });
    $('#sectionCard').addEventListener('input', function (e) {
      if (e.target && e.target.id === 'qcText') {
        var sec = currentSection();
        state.studio.answers[sec.id] = e.target.value;
        var cntEl = $('#qcCount'); if (cntEl) cntEl.textContent = e.target.value.replace(/\s/g, '').length + '자';
        saveState();
      }
    });
    $('#studioReview').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-rv]'); if (!b) return;
      var act = b.getAttribute('data-rv');
      if (act === 'apply' && pendingReview) {
        var snap = JSON.parse(JSON.stringify(state.studio.draft));
        state.studio.history.push(snap);
        if (state.studio.history.length > 30) state.studio.history.shift();
        state.studio.draft[pendingReview.sec] = pendingReview.text;
        state.studio.answers[pendingReview.sec] = pendingReview.text;
        pendingReview = null; hideReview(); saveState(); renderStudio();
        toast('문서에 반영했어요. [되돌리기]로 되돌릴 수 있어요.');
        var dp = $('#docPreview'); if (dp) dp.scrollTop = 0;
      } else if (act === 'cancel') { pendingReview = null; hideReview(); }
    });
    $('#btnUndo').addEventListener('click', function () {
      if (!state.studio.history.length) { toast('되돌릴 이전 초안이 없어요.'); return; }
      state.studio.draft = state.studio.history.pop();
      saveState(); renderStudio(); toast('이전 초안으로 되돌렸어요.');
    });
    $('#btnCopyDoc').addEventListener('click', function () { copyText(buildDocText(), '신청서 초안을 클립보드에 복사했어요.'); });
    $('#btnDownloadTxt').addEventListener('click', function () {
      var name = '사업자지원1번지_신청서_' + studioProgram().short + '.txt';
      if (downloadBlob(name, buildDocText(), 'text/plain;charset=utf-8')) toast('.txt 파일로 저장했어요.');
    });
    $('#btnDownloadDoc').addEventListener('click', function () {
      var name = '사업자지원1번지_신청서_' + studioProgram().short + '.doc';
      var body = buildDocText().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
      var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + esc(studioProgram().name) + '</title><style>body{font-family:"Malgun Gothic",sans-serif;font-size:11pt;line-height:1.7;margin:20mm} h1{font-size:16pt} .k{color:#4f46e5}</style></head><body><h1>' + esc(studioProgram().name) + ' 신청서 초안</h1><div>' + body + '</div></body></html>';
      if (downloadBlob(name, html, 'application/msword;charset=utf-8')) toast('.doc 파일로 저장했어요. 한글(HWP)에서 열어 편집하세요.');
    });
    $('#btnPrintBrief').addEventListener('click', function () { openPrint(buildBriefHtml(), '신청서 A4 브리프 미리보기'); });
    $('#btnBuildPrompt').addEventListener('click', function () { state.studio.prompt = buildPrompt(); $('#promptBox').textContent = state.studio.prompt; saveState(); toast('맞춤 프롬프트를 만들었어요.'); });
    $('#btnCopyPrompt').addEventListener('click', function () {
      if (!state.studio.prompt) { state.studio.prompt = buildPrompt(); $('#promptBox').textContent = state.studio.prompt; saveState(); }
      copyText(state.studio.prompt, '프롬프트를 클립보드에 복사했어요.');
    });
    if (state.studio.prompt) $('#promptBox').textContent = state.studio.prompt;
  }
  function currentSection() {
    var id = state.studio.section;
    for (var i = 0; i < D.interviewSections.length; i++) if (D.interviewSections[i].id === id) return D.interviewSections[i];
    return D.interviewSections[0];
  }
  function openStudio(pid) {
    if (programById(pid)) { state.studio.programId = pid; $('#studioProgram').value = pid; }
    pendingReview = null; hideReview(); saveState(); switchTab('studio'); renderStudio();
    toast('「' + (programById(pid) ? programById(pid).short : '공고') + '」 신청서 작업실을 열었어요.');
  }
  function renderStudio() {
    var prog = studioProgram();
    var tplInfo = templateFor(prog);
    var ev = evaluateProgram(prog, state.profile);
    $('#studioProgram').value = prog.id;
    $('#studioMeta').innerHTML = esc(prog.org) + ' · ' + esc(KIND_SHORT[prog.kind]) + ' · ' + esc(prog.benefit) + ' · ' + esc(prog.selfPay) + ' · 마감 ' + esc(prog.deadlineNote || prog.cycle) + ' · 내 진단: <b>' + (ev.status === 'eligible' ? '요건 충족(' + ev.grade + ')' : ev.status === 'check' ? '확인 필요(' + ev.grade + ')' : '제외(D)') + '</b>';
    $('#docTemplateBadge').textContent = tplInfo.tpl.label;

    var secs = D.interviewSections;
    var doneCount = 0;
    $('#sectionNav').innerHTML = secs.map(function (s, i) {
      var done = !!(state.studio.draft[s.id] && state.studio.draft[s.id].trim());
      if (done) doneCount++;
      return '<button type="button" role="tab" aria-selected="' + (state.studio.section === s.id ? 'true' : 'false') + '" class="sec-btn' + (state.studio.section === s.id ? ' active' : '') + (done ? ' done' : '') + '" data-sec="' + s.id + '">' +
        '<svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-' + s.icon + '"/></svg>' +
        '<span class="sec-dot"></span>' +
        '<span><span class="sec-num">' + (i + 1) + '항목</span><br><span class="sec-name">' + esc(s.title) + '</span></span>' +
        '<span class="sec-pts">' + s.weight + '점</span>' +
      '</button>';
    }).join('');
    var pct = Math.round(doneCount / secs.length * 100);
    $('#studioProgressText').textContent = pct + '%';
    $('#studioProgressBar').style.width = pct + '%';

    var sec = currentSection();
    var saved = state.studio.answers[sec.id] || state.studio.draft[sec.id] || '';
    $('#sectionCard').innerHTML =
      '<div class="qc-head"><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-' + sec.icon + '"/></svg>' +
        '<div><h3>' + esc(sec.title) + '</h3><p>' + esc(sec.sub) + '</p></div>' +
        '<span class="pill pill-violet">배점 ' + sec.weight + '점</span></div>' +
      '<div class="ai-ask"><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-bot"/></svg> AI가 먼저 묻습니다 — 세 질문에 자유롭게 답해 주세요</div>' +
      '<ul class="q-list">' + sec.questions.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>' +
      '<label for="qcText" class="sr-only">' + esc(sec.title) + ' 답변 입력</label>' +
      '<textarea id="qcText" class="qc-textarea" placeholder="' + esc(sec.placeholder) + '">' + esc(saved) + '</textarea>' +
      '<div class="qc-foot"><span class="qc-count" id="qcCount">' + saved.replace(/\s/g, '').length + '자</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-saction="example">예시 문장 넣기</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-saction="clear">비우기</button>' +
        '<button type="button" class="btn btn-primary" id="btnReview" data-saction="review"><svg viewBox="0 0 60 60" width="18" height="18" aria-hidden="true"><use href="#bsi-bot"/></svg> 검토 후 반영</button></div>' +
      '<div class="qc-tip">💡 ' + esc(sec.tip) + '</div>';

    $('#btnUndo').disabled = state.studio.history.length === 0;
    $('#docPreview').textContent = buildDocText();
  }
  function hideReview() { var r = $('#studioReview'); if (r) { r.hidden = true; r.innerHTML = ''; } }
  function requestReview() {
    var sec = currentSection(), ta = $('#qcText');
    var text = ta ? ta.value.trim() : '';
    if (!text) { toast('먼저 답변을 적어 주세요.'); if (ta) ta.focus(); return; }
    var chars = text.replace(/\s/g, '').length;
    var hasNum = /[0-9]/.test(text);
    var hits = sec.keywords.filter(function (k) { return text.indexOf(k) >= 0; });
    var checks = [];
    checks.push({ ok: chars >= 80, label: chars >= 80 ? '분량 충분 (' + chars + '자)' : '분량이 짧아요 (' + chars + '자 · 80자 이상 권장)' });
    checks.push({ ok: hasNum, label: hasNum ? '정량 근거(숫자) 포함' : '숫자 근거 없음 — %, 원, 명, 건 중 하나 넣어 보세요' });
    checks.push({ ok: hits.length >= 2, label: hits.length >= 2 ? '핵심 키워드 ' + hits.length + '개 포함 (' + hits.slice(0, 4).join(', ') + ')' : '핵심 키워드가 적어요 (' + (hits.join(', ') || '없음') + ')' });

    var comments = [];
    if (chars < 80) comments.push('답변이 짧아 심사위원이 근거를 확인하기 어렵습니다. 사례 1가지와 숫자 1개를 더해 80자 이상으로 늘려 보세요.');
    else comments.push('분량과 구조가 좋습니다. 첫 문장에 핵심 주장을 두고 뒤에 근거를 붙이면 더 설득력 있습니다.');
    if (!hasNum) comments.push('숫자(예: 상담 20명 중 14명, 매출 8,000만원 → 1억 1,000만원)를 넣으면 정량 근거 점수가 올라갑니다.');
    if (hits.length < 2) comments.push('이 항목의 핵심 키워드(' + sec.keywords.slice(0, 5).join(', ') + ')를 자연스럽게 넣어 보세요.');
    else comments.push('핵심 키워드가 잘 들어 있습니다.');

    pendingReview = { sec: sec.id, text: text };
    var box = $('#studioReview');
    box.hidden = false;
    box.innerHTML =
      '<h4><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-bot"/></svg> AI 검토 카드 — 아직 문서에 반영되지 않았어요</h4>' +
      '<div class="rv-note">' + esc(comments.join(' ')) + '</div>' +
      '<div class="rv-checks">' + checks.map(function (c) { return '<span class="req-chip ' + (c.ok ? 'met' : 'unknown') + '">' + (c.ok ? '✓ ' : '! ') + esc(c.label) + '</span>'; }).join('') + '</div>' +
      '<div class="rv-preview">' + esc(text) + '</div>' +
      '<div class="rv-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-rv="apply">✓ 문서에 반영</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-rv="cancel">취소</button>' +
        '<span class="form-note">보완 팁: ' + esc(D.suggestions[sec.id] || '') + '</span>' +
      '</div>';
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function buildDocText() {
    var prog = studioProgram();
    var tpl = templateFor(prog).tpl;
    var parts = [tpl.header(prog, state.profile)];
    D.interviewSections.forEach(function (s, i) {
      var body = (state.studio.draft[s.id] || '').trim();
      parts.push(tpl.sectionTitle(s.title + ' — ' + s.sub, i + 1));
      parts.push(body || '(아직 작성하지 않았습니다)');
      parts.push('');
    });
    parts.push('──────────────────────────────────────────');
    parts.push('※ 이 초안은 「사업자 지원 1번지 (Biz Support 1st)」에서 작성 지원용으로 생성했습니다.');
    parts.push('※ 최종 확인·제출은 ' + (prog.source ? prog.source.name : '공식 접수처') + '에서 본인 명의로 진행하세요. 데이터 기준일 2026-12-22.');
    return parts.join('\n');
  }
  function buildBriefHtml() {
    var prog = studioProgram();
    var p = state.profile;
    var secsHtml = D.interviewSections.map(function (s, i) {
      var body = (state.studio.draft[s.id] || '').trim();
      return '<div class="a4-section"><h4>' + (i + 1) + '. ' + esc(s.title) + ' (' + s.weight + '점)</h4><div class="a4-body' + (body ? '' : ' a4-empty') + '">' + (body ? esc(body) : '아직 작성하지 않았습니다.') + '</div></div>';
    }).join('');
    return '<div class="a4-sheet">' +
      '<div class="a4-kicker">BIZ SUPPORT 1ST · APPLICATION BRIEF</div>' +
      '<div class="a4-title">' + esc(prog.name) + ' 사업계획 브리프</div>' +
      '<div class="a4-sub">' + esc(prog.org) + ' · ' + esc(KIND_SHORT[prog.kind]) + ' · ' + esc(prog.benefit) + '</div>' +
      '<div class="a4-meta">신청인: ____________________ · 사업자등록번호: ' + esc(p.bizNo || '예비창업자(미등록)') + ' · 지역: ' + esc(p.region) + ' · 업종: ' + esc(INDUSTRY_LABEL[p.industry] || p.industry) + ' · 업력: ' + yearBand(p.years) + ' · 직원: ' + empBand(p.employees) + ' · 연매출: ' + revenueBand(p.revenue) + '<br>자부담: ' + esc(prog.selfPay) + ' · 한도: ' + esc(prog.limit) + ' · 마감: ' + esc(prog.deadlineNote || prog.cycle) + ' · 공식 출처: ' + esc(prog.source.name) + '</div>' +
      secsHtml +
      '<div class="a4-foot">사업자 지원 1번지 (Biz Support 1st) v1.0 · 사업자 지원, 손쉽게! · 2026-12-22 기준 대표 제도 · 이 브리프는 작성 지원용 초안이며 최종 확인·제출은 공식 접수처에서 본인 명의로 진행하세요.</div>' +
    '</div>';
  }
  function buildPrompt() {
    var prog = studioProgram();
    var p = state.profile;
    var lines = [];
    lines.push('너는 한국 정부·지자체 지원사업 심사위원 3인(정책성·사업성·재무/실현성)의 관점에서 아래 사업계획 초안을 보완해 주는 전문 컨설턴트다.');
    lines.push('');
    lines.push('[지원사업]');
    lines.push('- 사업명: ' + prog.name + ' / 주관: ' + prog.org);
    lines.push('- 유형: ' + KIND_LABEL[prog.kind] + ' / 혜택: ' + prog.benefit + ' / 자부담: ' + prog.selfPay);
    lines.push('- 요건: ' + targetSummary(prog));
    lines.push('- 내 진단 결과: ' + (function () { var e = evaluateProgram(prog, p); return e.status === 'eligible' ? '요건 충족(' + e.grade + ')' : e.status === 'check' ? '확인 필요(' + e.grade + ')' : '제외(D)'; })());
    lines.push('');
    lines.push('[내 사업 정보]');
    lines.push('- 사업자등록번호: ' + (p.bizNo || '예비창업자') + ' / 지역: ' + p.region + ' / 업종: ' + (INDUSTRY_LABEL[p.industry] || p.industry));
    lines.push('- 업력: ' + yearBand(p.years) + ' / 연매출 구간: ' + revenueBand(p.revenue) + ' / 상시근로자: ' + empBand(p.employees));
    lines.push('');
    lines.push('[현재 답변 초안]');
    D.interviewSections.forEach(function (s, i) {
      lines.push((i + 1) + ') ' + s.title + ' (배점 ' + s.weight + '점)');
      lines.push((state.studio.draft[s.id] || state.studio.answers[s.id] || '').trim() || '(아직 비어 있음)');
      lines.push('');
    });
    lines.push('[요청]');
    lines.push('1. 평가항목(문제의식·시장성·실현가능성·자금계획·기대효과·지역기여)별로 논리·근거·숫자를 보강한 수정안을 각각 400~800자로 제시해라.');
    lines.push('2. 각 항목마다 심사위원이 물을 반대 질문 1개와 그 답을 함께 적어라.');
    lines.push('3. 자금계획은 항목명 + 금액(원) + 자부담으로 표를 만들어 합계가 맞는지 검산해라.');
    lines.push('4. 과장·허위 수치는 쓰지 말고, 내가 확인해야 할 사실(증빙·통계 출처)은 따로 목록으로 표시해라.');
    lines.push('5. 선정이나 지원금 수령을 보장하는 표현은 쓰지 마라.');
    return lines.join('\n');
  }

  /* =========================================================
     모의 심사위원회
     ========================================================= */
  function hasNum(t) { return /[0-9]/.test(t || ''); }
  function nonWsLen(t) { return (t || '').replace(/\s/g, '').length; }
  function scoreSection(text, kws) {
    var t = text || '';
    if (!t.trim()) return 0;
    var chars = nonWsLen(t);
    var lenPts = Math.min(40, chars / 5);
    var hit = 0; kws.forEach(function (k) { if (t.indexOf(k) >= 0) hit++; });
    var kwPts = Math.min(30, hit * 8);
    var numPts = hasNum(t) ? 20 : 0;
    var sent = t.split(/[.!?。\n]/).filter(function (s) { return s.trim().length > 5; }).length;
    var structPts = sent >= 3 ? 10 : sent === 2 ? 5 : 0;
    return Math.round(Math.min(100, lenPts + kwPts + numPts + structPts));
  }
  function extractSectionTexts(text) {
    var lines = String(text || '').split('\n');
    var heads = [];
    lines.forEach(function (ln, i) {
      var t = ln.trim();
      if (!t || t.length > 48) return;
      for (var k = 0; k < D.interviewSections.length; k++) {
        var s = D.interviewSections[k];
        if (t.indexOf(s.title) >= 0) {
          if (!heads.some(function (h) { return h.sec === s.id; })) heads.push({ sec: s.id, line: i });
          break;
        }
      }
    });
    var out = {}, unstructured = false;
    if (heads.length < 2) {
      unstructured = true;
      D.interviewSections.forEach(function (s) { out[s.id] = String(text || ''); });
      return { texts: out, unstructured: true, found: heads.length };
    }
    heads.sort(function (a, b) { return a.line - b.line; });
    heads.forEach(function (h, i) {
      var end = i + 1 < heads.length ? heads[i + 1].line : lines.length;
      var seg = lines.slice(h.line + 1, end).join('\n').trim();
      out[h.sec] = seg;
    });
    D.interviewSections.forEach(function (s) { if (out[s.id] == null) out[s.id] = ''; });
    return { texts: out, unstructured: false, found: heads.length };
  }
  function runMockAnalysis(text) {
    var ex = extractSectionTexts(text);
    var secScores = {}, has = {}, kwHit = {};
    D.interviewSections.forEach(function (s) {
      secScores[s.id] = scoreSection(ex.texts[s.id], s.keywords);
      has[s.id] = nonWsLen(ex.texts[s.id]);
      kwHit[s.id] = 0; s.keywords.forEach(function (k) { if ((ex.texts[s.id] || '').indexOf(k) >= 0) kwHit[s.id]++; });
    });
    var prog = studioProgram();
    var ev = evaluateProgram(prog, state.profile);
    var fitAdj = ev.status === 'eligible' ? 4 : ev.status === 'check' ? 2 : 0;
    var policy = Math.min(100, Math.round(0.35 * secScores.problem + 0.30 * secScores.effect + 0.35 * secScores.local + fitAdj));
    var market = Math.min(100, Math.round(0.45 * secScores.market + 0.35 * secScores.problem + 0.20 * secScores.feasibility + fitAdj));
    var finance = Math.min(100, Math.round(0.50 * secScores.budget + 0.50 * secScores.feasibility + fitAdj));
    var total = Math.round((policy + market + finance) / 3);
    var totalChars = nonWsLen(text);

    var deductions = [];
    D.interviewSections.forEach(function (s) {
      if (!ex.texts[s.id].trim()) deductions.push({ label: '[' + s.title + '] 미작성', pts: -10 });
      else if (has[s.id] < 60) deductions.push({ label: '[' + s.title + '] 내용이 짧음 (' + has[s.id] + '자)', pts: -5 });
    });
    if (ex.texts.budget.trim() && !hasNum(ex.texts.budget)) deductions.push({ label: '자금계획 정량 근거(금액·항목) 누락', pts: -8 });
    if (totalChars < 600) deductions.push({ label: '전체 분량 부족 (' + totalChars + '자 · 1,500자 이상 권장)', pts: -6 });
    var numMissing = D.interviewSections.filter(function (s) { return ex.texts[s.id].trim() && !hasNum(ex.texts[s.id]); }).map(function (s) { return s.title; });
    if (numMissing.length >= 2) deductions.push({ label: '정량 근거(숫자) 누락 항목: ' + numMissing.join(', '), pts: -4 });

    var suggests = D.interviewSections.filter(function (s) { return secScores[s.id] < 70; }).map(function (s) { return { title: s.title, text: D.suggestions[s.id] }; });
    if (!suggests.length) suggests.push({ title: '전체', text: '모든 항목이 양호합니다. 제출 전 공식 양식 분량·글자 수 제한과 증빙 목록을 확인하세요.' });

    var selfItems = D.selfCheck.map(function (it) {
      var txt = ex.texts[it.section] || '';
      var ok = nonWsLen(txt) >= 60 && hasNum(txt);
      var part = !ok && nonWsLen(txt) >= 30;
      return { id: it.id, label: it.label, points: it.points, status: ok ? 'ok' : part ? 'part' : 'no', earned: ok ? it.points : part ? Math.round(it.points / 2) : 0 };
    });
    var selfEarned = selfItems.reduce(function (a, b) { return a + b.earned; }, 0);

    function mkComment(id) {
      if (id === 'policy') {
        var c = [];
        c.push(secScores.local >= 70 ? '지역 기여·협력 계획이 구체적이어서 정책 부합도가 높습니다.' : '지역 기여 항목이 약합니다. 지역명·협력처·고용 인원을 숫자로 보여 주세요.');
        c.push(secScores.problem >= 70 ? '문제의식이 근거와 함께 정리되어 정책 필요성이 잘 드러납니다.' : '문제의식에 실제 사례와 통계가 부족해 보입니다.');
        c.push(secScores.effect >= 70 ? '기대효과가 수치로 제시되어 설득력이 있습니다.' : '기대효과를 매출·고용·고객 수 숫자로 제시해 주세요.');
        c.push('내 진단상 이 공고는 ' + (ev.status === 'eligible' ? '요건 충족(' + ev.grade + '등급)' : ev.status === 'check' ? '미확인 조건이 있어 확인 필요(' + ev.grade + '등급)' : '요건 제외(D)') + '입니다.');
        return c.join(' ');
      }
      if (id === 'market') {
        var m = [];
        m.push(secScores.market >= 70 ? '고객·경쟁·차별점이 균형 있게 제시되어 사업성이 좋습니다.' : '시장성 항목이 약합니다. 주요 고객, 경쟁 2곳, 우리만의 차별점 1문장을 보강하세요.');
        m.push(kwHit.market >= 3 ? '시장 핵심 키워드를 충분히 다루었습니다.' : '시장·경쟁·차별 키워드가 적어 내용이 추상적으로 보일 수 있습니다.');
        m.push(has.market >= 120 ? '분량도 충분합니다.' : '시장성 설명 분량을 200자 이상으로 늘려 보세요.');
        return m.join(' ');
      }
      var f = [];
      f.push(secScores.budget >= 70 ? '자금계획이 항목·금액 중심으로 정리되어 신뢰성이 높습니다.' : '자금계획이 약합니다. 항목명 + 금액(원) + 자부담 + 집행 일정을 표처럼 적어 주세요.');
      f.push(hasNum(ex.texts.budget) ? '금액 등 정량 근거가 포함되어 있습니다.' : '자금계획에 숫자가 없어 감점 요인이 큽니다.');
      f.push(secScores.feasibility >= 70 ? '실행 일정과 확보 자원이 구체적입니다.' : '일정·인력·확보 자원(공간·장비·협력처)을 월별로 보강하세요.');
      return f.join(' ');
    }

    var grade = total >= 85 ? 'S' : total >= 75 ? 'A' : total >= 65 ? 'B' : total >= 55 ? 'C' : 'D';
    var pass = total >= 70 ? { label: '선정 가능권 (70점 이상)', cls: 'pass', text: '심사 통과선(예비창업패키지 70점·초기창업패키지 60점 기준)을 넘었어요. 감점 요인만 다듬으면 충분히 경쟁력 있습니다.' }
      : total >= 60 ? { label: '보완 후 도전권 (60~69점)', cls: '', text: '통과선 근처입니다. 약한 항목 1~2개에 숫자와 사례를 채우면 70점을 넘길 수 있어요.' }
        : { label: '재작성 권장 (60점 미만)', cls: '', text: '미작성·분량 부족 항목이 많습니다. 6개 항목을 먼저 모두 채운 뒤 다시 심사해 보세요.' };

    return {
      total: total, grade: grade, pass: pass, judges: { policy: policy, market: market, finance: finance },
      comments: { policy: mkComment('policy'), market: mkComment('market'), finance: mkComment('finance') },
      secScores: secScores, has: has, numMissing: numMissing, deductions: deductions, selfItems: selfItems, selfEarned: selfEarned,
      suggests: suggests, unstructured: ex.unstructured, totalChars: totalChars, programName: prog.name
    };
  }
  function renderMockResult(r) {
    var box = $('#mockResult'); if (!box || !r) return;
    var jmeta = { policy: { card: 'j-policy' }, market: { card: 'j-market' }, finance: { card: 'j-finance' } };
    var judgesHtml = D.judges.map(function (j) {
      var sc = r.judges[j.id];
      return '<div class="judge-card ' + jmeta[j.id].card + '" data-judge="' + j.id + '">' +
        '<div class="judge-head"><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-' + j.icon + '"/></svg>' +
          '<div><b>' + esc(j.title) + '</b><small>' + esc(j.name) + ' · ' + esc(j.role) + '</small></div>' +
          '<div class="judge-score">' + sc + '<small> / 100</small></div></div>' +
        '<div class="judge-bar"><span style="width:' + Math.max(2, sc) + '%"></span></div>' +
        '<p class="judge-intro">' + esc(j.intro) + '</p>' +
        '<p class="judge-review">' + esc(r.comments[j.id]) + '</p>' +
      '</div>';
    }).join('');

    var deductHtml = r.deductions.length
      ? '<ul class="deduct-list">' + r.deductions.map(function (d) { return '<li><b>' + d.pts + '점</b><span>' + esc(d.label) + '</span></li>'; }).join('') + '</ul>'
      : '<ul class="deduct-list"><li class="ok-item"><b>✓</b><span>감점 요인 없음 — 모든 항목에 근거와 숫자가 들어 있습니다.</span></li></ul>';

    var selfHtml = '<table class="selfcheck-table"><thead><tr><th>100점 자가점검 항목</th><th style="text-align:right">배점</th><th style="text-align:center">판정</th></tr></thead><tbody>' +
      r.selfItems.map(function (it) {
        return '<tr><td>' + esc(it.label) + '</td><td class="pt">' + it.points + '점</td><td class="st ' + (it.status === 'ok' ? 'ok' : 'no') + '">' + (it.status === 'ok' ? '✓ 충족' : it.status === 'part' ? '△ 보완' : '✗ 미흡') + '</td></tr>';
      }).join('') +
      '<tr><td><b>자가점검 충족 배점</b></td><td class="pt"><b>' + r.selfEarned + ' / 100</b></td><td class="st ' + (r.selfEarned >= 70 ? 'ok' : 'no') + '">' + (r.selfEarned >= 70 ? '양호' : '보완 필요') + '</td></tr>' +
      '</tbody></table>';

    var suggHtml = '<div class="sugg-grid">' + r.suggests.map(function (s) { return '<div class="sugg-item"><b>' + esc(s.title) + ' 보완 예시</b>' + esc(s.text) + '</div>'; }).join('') + '</div>';

    box.innerHTML =
      '<div class="mock-summary">' +
        '<div class="gauge" style="--pct:' + r.total + '%"><div class="gauge-ring"></div><div class="gauge-inner"><b>' + r.total + '</b><span>100점 만점</span></div></div>' +
        '<div class="mock-summary-info">' +
          '<h3>모의 심사위원회 총점 ' + r.total + '점 · 등급 ' + r.grade + '</h3>' +
          '<p>' + esc(r.programName) + ' 기준 · ' + (r.unstructured ? '항목 구분이 없는 자유 본문으로 평가했습니다. ' : '6개 평가항목 구분을 인식했습니다. ') + '총 ' + r.totalChars + '자 분석 · 규칙 기반 자체 채점(외부 AI 호출 없음)</p>' +
          '<div class="mock-badge-row"><span class="mock-badge ' + r.pass.cls + '">' + esc(r.pass.label) + '</span><span class="mock-badge">정책성 ' + r.judges.policy + '</span><span class="mock-badge">사업성 ' + r.judges.market + '</span><span class="mock-badge">재무·실현성 ' + r.judges.finance + '</span></div>' +
          '<p style="margin-top:8px">' + esc(r.pass.text) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="judge-grid">' + judgesHtml + '</div>' +
      '<div class="card"><div class="card-head"><span class="card-ic"><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-chart"/></svg></span><div><h3>감점 요인 · 정량 근거 누락 체크</h3><p>점수를 깎는 요인을 먼저 고치면 가장 빠르게 오릅니다.</p></div></div>' + deductHtml +
        '<p class="form-note" style="margin-top:10px">정량 근거 누락 항목: ' + (r.numMissing.length ? esc(r.numMissing.join(', ')) : '없음') + '</p></div>' +
      '<div class="card"><div class="card-head"><span class="card-ic"><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-check"/></svg></span><div><h3>100점 만점 자가점검표</h3><p>항목별 배점은 문제의식 15 · 시장성 15 · 실현가능성 15 · 자금계획 20 · 기대효과 15 · 지역기여 20점 구성입니다.</p></div></div>' + selfHtml + '</div>' +
      '<div class="card"><div class="card-head"><span class="card-ic"><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-bot"/></svg></span><div><h3>보완 예시 문구</h3><p>약한 항목에 그대로 참고해 다시 써 보세요.</p></div></div>' + suggHtml + '</div>';
  }
  function initMock() {
    $('#mockText').value = state.mock.text || '';
    $('#mockText').addEventListener('input', function () { state.mock.text = this.value; saveState(); });
    $('#btnMockFromDraft').addEventListener('click', function () {
      if (!Object.keys(state.studio.draft).some(function (k) { return (state.studio.draft[k] || '').trim(); })) {
        toast('신청서 작업실에 반영된 내용이 없어요. 먼저 답변을 [문서에 반영]해 주세요.');
        return;
      }
      state.mock.text = buildDocText(); $('#mockText').value = state.mock.text; saveState();
      var done = D.interviewSections.filter(function (s) { return (state.studio.draft[s.id] || '').trim(); }).length;
      $('#mockSourceInfo').textContent = '신청서 작업실 초안 불러옴 · ' + done + '/6 항목 반영됨 · ' + nonWsLen(state.mock.text) + '자';
      toast('신청서 작업실 초안을 불러왔어요.');
    });
    $('#btnRunMock').addEventListener('click', function () {
      var text = $('#mockText').value.trim();
      if (nonWsLen(text) < 30) { toast('심사할 초안이 너무 짧아요. 초안을 불러오거나 30자 이상 붙여 넣어 주세요.'); return; }
      state.mock.text = text;
      var res = runMockAnalysis(text);
      state.mock.result = res; saveState(); renderMockResult(res);
      toast('3인 모의 심사가 끝났어요. 총점 ' + res.total + '점!');
      var el = $('#mockResult'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#btnClearMock').addEventListener('click', function () { state.mock.text = ''; state.mock.result = null; $('#mockText').value = ''; $('#mockResult').innerHTML = ''; $('#mockSourceInfo').textContent = '아직 불러온 초안이 없습니다. 직접 붙여 넣어도 됩니다.'; saveState(); });
    if (state.mock.result) renderMockResult(state.mock.result);
    if (state.mock.text) $('#mockText').value = state.mock.text;
  }

  /* =========================================================
     파이프라인 · 정산 · 체크리스트
     ========================================================= */
  function initTrack() {
    $('#pipelineBoard').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-pact]'); if (!b) return;
      var act = b.getAttribute('data-pact'), idx = Number(b.getAttribute('data-idx'));
      var it = state.pipeline[idx]; if (!it) return;
      if (act === 'left' && it.stage > 0) it.stage--;
      else if (act === 'right' && it.stage < STAGES.length - 1) it.stage++;
      else if (act === 'del') state.pipeline.splice(idx, 1);
      saveState(); renderPipeline(); renderDiagResult(); renderProgramList();
    });
    $('#btnPipelineAdd').addEventListener('click', function () {
      var cand = state.favourites.filter(function (id) { return !state.pipeline.some(function (x) { return x.pid === id; }); });
      if (!cand.length) { toast(state.favourites.length ? '관심 등록한 사업이 모두 파이프라인에 있어요.' : '먼저 [지원금 탐색]에서 [☆ 관심 등록]을 눌러 주세요.'); return; }
      state.pipeline.push({ pid: cand[0], stage: 0, addedAt: Date.now() }); saveState(); renderPipeline(); renderDiagResult(); renderProgramList();
      toast('관심 사업을 파이프라인에 담았어요.');
    });

    $('#stTotal').value = state.settle.total; $('#stSelf').value = state.settle.self; $('#stSpent').value = state.settle.spent; $('#stDays').value = state.settle.days;
    ['stTotal', 'stSelf', 'stSpent', 'stDays'].forEach(function (id) {
      $('#' + id).addEventListener('input', function () {
        state.settle.total = toNum($('#stTotal').value); state.settle.self = toNum($('#stSelf').value);
        state.settle.spent = toNum($('#stSpent').value); state.settle.days = Math.max(1, toNum($('#stDays').value) || 1);
        saveState(); renderSettle();
      });
    });
    $('#checkDueDate').value = state.checks.dueDate || '2027-01-31';
    $('#checkDueDate').addEventListener('change', function () { state.checks.dueDate = this.value; saveState(); renderChecklist(); });
    $('#checkList').addEventListener('change', function (e) {
      var cb = e.target.closest('input[type="checkbox"][data-cid]'); if (!cb) return;
      state.checks.done[cb.getAttribute('data-cid')] = cb.checked; saveState();
      var row = cb.closest('.check-row'); if (row) row.classList.toggle('checked', cb.checked);
    });
  }
  function renderPipeline() {
    var board = $('#pipelineBoard'); if (!board) return;
    board.innerHTML = STAGES.map(function (name, si) {
      var items = [];
      state.pipeline.forEach(function (it, idx) { if (it.stage === si) items.push({ it: it, idx: idx, p: programById(it.pid) }); });
      var inner = items.length ? items.map(function (o) {
        if (!o.p) return '';
        var di = ddayInfo(o.p);
        return '<div class="pipe-item" data-idx="' + o.idx + '">' +
          '<div class="pi-name">' + esc(o.p.short || o.p.name) + '</div>' +
          '<div class="pi-kind">' + esc(KIND_SHORT[o.p.kind]) + ' · ' + esc(di.label) + '</div>' +
          '<div class="pi-actions">' +
            (o.it.stage > 0 ? '<button type="button" data-pact="left" data-idx="' + o.idx + '" aria-label="이전 단계">◀</button>' : '') +
            (o.it.stage < STAGES.length - 1 ? '<button type="button" data-pact="right" data-idx="' + o.idx + '" aria-label="다음 단계">▶</button>' : '') +
            '<button type="button" class="del" data-pact="del" data-idx="' + o.idx + '">삭제</button>' +
          '</div></div>';
      }).join('') : '<div class="pipe-empty">비어 있음</div>';
      return '<div class="pipe-col" data-stage="' + si + '"><div class="pipe-col-head"><b><i></i>' + esc(name) + '</b><span>' + items.length + '</span></div>' + inner + '</div>';
    }).join('');
  }
  function renderSettle() {
    var out = $('#settleOut'); if (!out) return;
    var s = state.settle;
    var total = Math.max(0, s.total), self = Math.max(0, Math.min(total, s.self)), spent = Math.max(0, Math.min(total, s.spent)), days = Math.max(1, s.days);
    if (total <= 0) { out.innerHTML = '<div class="settle-advice">총 사업비를 입력하면 집행 소진율을 계산해 드려요.</div>'; return; }
    var rate = Math.round(spent / total * 1000) / 10;
    var balance = total - spent;
    var daily = Math.ceil(balance / days);
    var expectedMin = Math.max(0, 100 - days * 2);
    var status = rate < expectedMin - 15 ? { cls: 'danger', label: '위험 — 집행 지연' } : rate < expectedMin ? { cls: 'warn', label: '주의 — 조금 서두르세요' } : { cls: 'ok', label: '정상 — 순조롭게 집행 중' };
    var advice = status.cls === 'ok'
      ? '잔액 ' + fmtNum(balance) + '원을 남은 ' + days + '일 동안 하루 평균 ' + fmtNum(daily) + '원씩 집행하면 됩니다. 증빙(세금계산서·이체내역)을 항목별로 모아 두세요.'
      : status.cls === 'warn'
        ? '집행률이 남은 기간 대비 조금 낮아요. 잔액 ' + fmtNum(balance) + '원을 하루 ' + fmtNum(daily) + '원씩 집행해야 합니다. 마감 전 계약·정산 일정을 미리 잡으세요.'
        : '집행률이 남은 기간 대비 크게 낮습니다. 잔액 ' + fmtNum(balance) + '원을 하루 ' + fmtNum(daily) + '원씩 써야 해요. 미집행 사업비는 반납 대상이 될 수 있으니 집행 계획을 다시 점검하세요.';
    out.innerHTML =
      '<div class="settle-top"><span class="settle-pct">' + rate + '%</span><span class="settle-status ' + status.cls + '">' + status.label + '</span><span class="form-note">총 사업비 대비 집행률 (자부담 포함)</span></div>' +
      '<div class="settle-bar"><span style="width:' + Math.min(100, rate) + '%"></span></div>' +
      '<div class="settle-stats">' +
        '<div class="settle-stat"><span>총 사업비 (지원금 ' + fmtWon(total - self) + ')</span><b>' + fmtNum(total) + '원</b></div>' +
        '<div class="settle-stat"><span>현재 집행액</span><b>' + fmtNum(spent) + '원</b></div>' +
        '<div class="settle-stat"><span>남은 잔액</span><b>' + fmtNum(balance) + '원</b></div>' +
        '<div class="settle-stat"><span>하루 필요 집행액 (남은 ' + days + '일)</span><b>' + fmtNum(daily) + '원</b></div>' +
        '<div class="settle-stat"><span>자부담 집행 대상</span><b>' + fmtNum(self) + '원</b></div>' +
        '<div class="settle-stat"><span>권장 최소 집행률</span><b>' + expectedMin.toFixed(0) + '%</b></div>' +
      '</div>' +
      '<div class="settle-advice">' + esc(advice) + '</div>';
  }
  function renderChecklist() {
    var box = $('#checkList'); if (!box) return;
    var due = parseDate(state.checks.dueDate) || parseDate('2027-01-31');
    box.innerHTML = D.settlementChecks.map(function (c) {
      var d = new Date(due.getTime() + c.offset * 86400000);
      var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      var n = daysUntil(iso);
      var cls = n < 0 ? 'past' : n <= 7 ? 'urgent' : n <= 14 ? 'soon' : '';
      var label = n < 0 ? 'D+' + Math.abs(n) + ' 지남' : n === 0 ? 'D-DAY' : 'D-' + n;
      var done = !!state.checks.done[c.id];
      return '<div class="check-row' + (done ? ' checked' : '') + '">' +
        '<input type="checkbox" id="chk-' + c.id + '" data-cid="' + c.id + '"' + (done ? ' checked' : '') + '>' +
        '<label for="chk-' + c.id + '">' + esc(c.label) + '<br><span class="form-note">' + esc(iso) + '</span></label>' +
        '<span class="check-date-badge ' + cls + '">' + label + '</span></div>';
    }).join('');
  }

  /* =========================================================
     매장 도구함
     ========================================================= */
  var PROMO_STATE = { name: '', biz: '', news: '', tone: 'friendly', channel: 'sns', place: '' };
  function initStore() {
    ['pmName', 'pmBiz', 'pmNews', 'pmPlace'].forEach(function (id) {
      $('#' + id).addEventListener('input', function () { PROMO_STATE[{ pmName: 'name', pmBiz: 'biz', pmNews: 'news', pmPlace: 'place' }[id]] = this.value; });
    });
    $('#pmTone').addEventListener('change', function () { PROMO_STATE.tone = this.value; });
    $('#pmChannel').addEventListener('change', function () { PROMO_STATE.channel = this.value; });
    $('#btnPromo').addEventListener('click', renderPromo);
    $('#btnPromoClear').addEventListener('click', function () {
      ['pmName', 'pmBiz', 'pmNews', 'pmPlace'].forEach(function (id) { $('#' + id).value = ''; }); PROMO_STATE = { name: '', biz: '', news: '', tone: 'friendly', channel: 'sns', place: '' }; $('#promoOut').innerHTML = '';
    });
    $('#promoOut').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-copy]'); if (!b) return;
      var idx = Number(b.getAttribute('data-copy')), item = promoCache[idx]; if (!item) return;
      copyText(item.text + (item.tags ? '\n' + item.tags : ''), '홍보 문구를 복사했어요.');
    });

    $('#msgTemplates').innerHTML = D.messageTemplates.map(function (m) {
      return '<div class="msg-item" data-mid="' + m.id + '"><div class="msg-head"><svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bsi-' + m.icon + '"/></svg><b>' + esc(m.title) + '</b><button type="button" class="btn btn-ghost btn-sm" data-msgcopy="' + m.id + '">복사</button></div><textarea aria-label="' + esc(m.title) + ' 템플릿" data-msgid="' + m.id + '">' + esc(m.body) + '</textarea></div>';
    }).join('');
    $('#msgTemplates').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-msgcopy]'); if (!b) return;
      var ta = b.closest('.msg-item').querySelector('textarea');
      copyText(ta.value, '문자 템플릿을 복사했어요.');
    });

    $('#btnNoticePreview').addEventListener('click', function () { openPrint(buildNoticeHtml(), 'A4 안내문 미리보기'); });
  }
  var promoCache = [];
  function renderPromo() {
    var name = (PROMO_STATE.name || '').trim() || '우리 가게';
    var biz = (PROMO_STATE.biz || '').trim() || '대표 메뉴';
    var news = (PROMO_STATE.news || '').trim() || '오늘도 정성껏 준비했습니다';
    var place = (PROMO_STATE.place || '').trim() || '우리 동네';
    var tone = PROMO_STATE.tone, channel = PROMO_STATE.channel;
    var tags = ['#' + name.replace(/\s+/g, ''), '#' + place.replace(/\s+/g, ''), '#동네가게', '#오늘의추천'];
    if (channel === 'daangn') tags = ['#' + place.replace(/\s+/g, ''), '#우리동네', '#이웃가게', '#동네소식'];
    var head = tone === 'premium' ? '✦ ' : tone === 'urgent' ? '⏰ ' : tone === 'story' ? '🌿 ' : '☀️ ';

    var items = [];
    if (channel === 'sns') {
      items.push({
        title: 'SNS · 메인 카피',
        text: head + place + ' ' + name + '\n' + biz + ' — ' + news + '\n' + (tone === 'premium' ? '정성을 다해 준비했습니다. 오늘의 특별한 순간을 만나 보세요.' : tone === 'urgent' ? '오늘 지나면 다음을 기약해야 해요. 서둘러 들러 주세요!' : tone === 'story' ? '작은 변화 하나가 손님의 하루를 바꿉니다. 이야기를 들으러 오세요.' : '편하게 들러 주세요. 오늘도 기분 좋은 한 잔/한 끼 준비했어요 😊'),
        tags: tags.join(' ')
      });
      items.push({ title: 'SNS · 짧은 한 줄', text: name + ' | ' + news + ' — ' + place + '에서 만나요!' + (tone === 'urgent' ? ' (오늘 한정)' : ''), tags: tags.slice(0, 3).join(' ') });
      items.push({ title: 'SNS · 해시태그 묶음', text: tags.join(' ') + ' #' + biz.replace(/[\s·,]+/g, '').slice(0, 10) + ' #소상공인 #가게홍보', tags: '' });
    } else if (channel === 'place') {
      items.push({ title: '포털 지도·플레이스 공지', text: '[가게 소식] ' + name + '\n\n' + news + '\n\n· 업종: ' + biz + '\n· 위치: ' + place + '\n· 문의: 매장으로 편하게 연락 주세요.\n\n늘 찾아 주셔서 감사합니다.', tags: '' });
      items.push({ title: '지도·플레이스 · 한 줄 소식', text: name + ' — ' + news + ' (' + place + ')', tags: '' });
      items.push({ title: '지도·플레이스 · 방문 유도', text: place + '에 오시면 ' + name + '의 ' + biz + '를 만나 보세요. ' + news + '. 주차·예약 문의는 매장으로 연락 주세요.', tags: '' });
    } else {
      items.push({ title: '지역 커뮤니티 · 이웃 소식', text: place + ' 이웃님들 안녕하세요! ' + name + '입니다 😊\n' + biz + ' · ' + news + '\n이웃님들께 정성껏 준비할게요. 편하게 들러 주세요!', tags: tags.join(' ') });
      items.push({ title: '지역 커뮤니티 · 짧은 글', text: '[' + place + '] ' + name + ' · ' + news, tags: tags.slice(0, 2).join(' ') });
      items.push({ title: '지역 커뮤니티 · 이웃 혜택', text: place + ' 이웃님께 ' + name + ' 방문 시 말씀해 주시면 정성껏 대접해 드려요. (' + biz + ')', tags: tags.join(' ') });
    }
    promoCache = items;
    $('#promoOut').innerHTML = items.map(function (it, i) {
      return '<div class="promo-item" data-pi="' + i + '"><div class="pi-head"><b>' + esc(it.title) + '</b><button type="button" class="btn btn-ghost btn-sm" data-copy="' + i + '">복사</button></div><pre>' + esc(it.text) + '</pre>' + (it.tags ? '<div class="pi-tags">' + esc(it.tags) + '</div>' : '') + '</div>';
    }).join('');
    toast('홍보 문구 3종을 만들었어요.');
  }
  function buildNoticeHtml() {
    var title = ($('#ntTitle').value || '').trim() || '매장 안내문';
    var sub = ($('#ntSub').value || '').trim();
    var body = ($('#ntBody').value || '').trim() || '· 안내 내용을 입력해 주세요.';
    var contact = ($('#ntContact').value || '').trim();
    var theme = $('#ntTheme').value || 'indigo';
    var html = '<div class="a4-sheet notice theme-' + theme + '">' +
      '<div class="nt-badge">NOTICE · 매장 안내</div>' +
      '<h2>' + esc(title) + '</h2>' +
      (sub ? '<div class="nt-sub">' + esc(sub) + '</div>' : '') +
      '<div class="nt-body">' + esc(body) + '</div>' +
      (contact ? '<div class="nt-contact">' + esc(contact) + '</div>' : '') +
      '<div class="nt-foot">사업자 지원 1번지 · 매장 A4 안내문 생성기</div>' +
    '</div>';
    var pv = $('#noticePreview'); pv.innerHTML = html; pv.classList.add('show');
    return html;
  }

  /* =========================================================
     인쇄 미리보기
     ========================================================= */
  function openPrint(html, title) {
    $('#printArea').innerHTML = html;
    $('#printSheet').innerHTML = html;
    $('#printModalTitle').textContent = title || 'A4 인쇄 미리보기';
    $('#printOverlay').hidden = false;
  }
  function initPrint() {
    $('#btnDoPrint').addEventListener('click', function () { try { window.print(); } catch (e) { toast('인쇄 창을 열 수 없어요.'); } });
    $('#btnClosePrint').addEventListener('click', function () { $('#printOverlay').hidden = true; });
    $('#printOverlay').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
    document.addEventListener('keydown', function (e) { if ((e.key === 'Escape' || e.key === 'Esc') && !$('#printOverlay').hidden) $('#printOverlay').hidden = true; });
  }

  /* =========================================================
     안내·비교 정적 렌더
     ========================================================= */
  function initAbout() {
    $('#compareBody').innerHTML = D.comparison.platforms.map(function (pl) {
      var gcls = pl.group === '국내' ? 'kr' : 'os';
      return '<tr><td class="c-group ' + gcls + '">' + esc(pl.group) + '</td><td class="c-name">' + esc(pl.name) + '</td><td>' + esc(pl.country) + '</td><td>' + esc(pl.focus) + '</td><td class="c-price">' + esc(pl.price) + '</td><td>' + esc(pl.gap) + '</td><td class="c-edge">' + esc(pl.edge) + '</td></tr>';
    }).join('') +
    '<tr class="self-row"><td class="c-group">이 앱</td><td class="c-name">사업자 지원 1번지 (Biz Support 1st)</td><td>한국</td><td>사업자번호 진단 · 17개 시도 41건 탐색(무상/바우처/융자 분리) · AI 인터뷰 한글 신청서 · 3인 모의 심사 · 파이프라인·정산 · 매장 운영 도구</td><td>₩0 (100% 무료)</td><td>실시간 공공 API·국세청 진위확인 미연동(오프라인 데이터셋)</td><td>진단→탐색→작성→모의심사→정산→매장 도구까지 한 화면 · 계정 0 · 설치형 오프라인 PWA</td></tr>';
    $('#matrixBody').innerHTML = D.comparison.matrixRows.map(function (r) {
      return '<tr><td>' + esc(r.label) + '</td><td class="col-self"><span class="m-self">' + esc(r.self) + '</span></td><td>' + esc(r.kr) + '</td><td>' + esc(r.os) + '</td></tr>';
    }).join('');
    $('#limitsList').innerHTML = D.limits.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('');
  }

  /* =========================================================
     헤더·공통 이벤트
     ========================================================= */
  function initCommon() {
    document.documentElement.setAttribute('data-fs', state.prefs.fs ? '1' : '0');
    $$('.fs-btn').forEach(function (b) {
      b.classList.toggle('active', (b.getAttribute('data-size') === '1') === !!state.prefs.fs);
      b.addEventListener('click', function () {
        state.prefs.fs = b.getAttribute('data-size') === '1' ? 1 : 0; saveState();
        document.documentElement.setAttribute('data-fs', state.prefs.fs ? '1' : '0');
        $$('.fs-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      });
    });
    $$('.tab-btn').forEach(function (b) { b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); }); });
    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]'); if (g) { e.preventDefault(); switchTab(g.getAttribute('data-goto')); }
    });
    document.addEventListener('click', function (e) { if (e.target.closest('#diagResult') || e.target.closest('#programList')) handleProgramAction(e); });
    $('#btnShare').addEventListener('click', function () {
      var url = D.meta.url, text = '사업자 지원 1번지 (Biz Support 1st) — 사업자 지원, 손쉽게!';
      if (navigator.share) navigator.share({ title: '사업자 지원 1번지', text: text, url: url }).catch(function () {});
      else copyText(url, '링크를 복사했어요.');
    });
    $('#btnInstall').addEventListener('click', function () {
      if (window.PWAInstall && typeof window.PWAInstall.open === 'function') window.PWAInstall.open();
      else toast('브라우저 메뉴에서 [홈 화면에 추가]를 눌러 설치해 주세요.');
    });
    var resetBtn = $('#btnResetAll'); var resetArmed = false, resetTimer = null;
    resetBtn.addEventListener('click', function () {
      if (!resetArmed) {
        resetArmed = true; resetBtn.textContent = '한 번 더 누르면 초기화';
        clearTimeout(resetTimer); resetTimer = setTimeout(function () { resetArmed = false; resetBtn.textContent = '저장 데이터 초기화'; }, 3500);
        return;
      }
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      resetArmed = false; resetBtn.textContent = '저장 데이터 초기화';
      state = defaultState(); saveState(); syncFormFromProfile(); initSearch(); initStudio(); initMock(); initTrack(); renderDiagResult(); renderProgramList(); renderPipeline(); renderSettle(); renderChecklist();
      $('#promoOut').innerHTML = ''; $('#noticePreview').innerHTML = ''; $('#noticePreview').classList.remove('show');
      toast('저장 데이터를 초기화하고 기본 프리셋으로 다시 시작했어요.');
    });
  }

  /* =========================================================
     부팅
     ========================================================= */
  function boot() {
    loadState();
    initForm();
    initSearch();
    initStudio();
    initMock();
    initTrack();
    initStore();
    initPrint();
    initAbout();
    initCommon();
    renderDiagResult();
    renderProgramList();
    renderStudio();
    renderPipeline();
    renderSettle();
    renderChecklist();
    /* 해시로 들어온 탭 열기 */
    var h = (location.hash || '').replace('#', '');
    if (h && document.getElementById('tab-' + h)) switchTab(h);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* 검증용 공개 API (읽기 전용 성격) */
  window.BizSupport1st = {
    getState: function () { return state; },
    evaluateAll: function () { return evaluateAll(state.profile); },
    bizNoCheck: bizNoCheck,
    runMockAnalysis: runMockAnalysis,
    buildDocText: buildDocText,
    version: '1.0'
  };
})();
