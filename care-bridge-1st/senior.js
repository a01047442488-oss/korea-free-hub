/* ============================================================
   돌봄안심 1번지 (CareTrust 1st) v2.1 — senior.js
   어르신 모바일 돌봄 비서 & 안부 루틴 (45회차 ④ 효돌·효봇형)
   · 복약·식사·수분·산책·병원 일일 안부 체크 + 가족 공유용 요약 문자
   · 장기요양보험 등급·지원 체크리스트 + 큰 글씨 + 응급 119 / 보건복지상담센터 129 안내
   · 100% 기기 내 저장(localStorage) · 외부 전송 0건 · 돌봄로봇 하드웨어/음성 자동 통화 API 미연동
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr() { var d = new Date(); return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate())); }
  function parseYMD(s) { var m = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return isNaN(d.getTime()) ? null : d; }
  function addDaysStr(s, n) { var d = parseYMD(s) || new Date(); var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return ymd(x); }
  function load(k, f) { try { var raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : f; } catch (e) { return f; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function uid() { return 'sr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function num(v) { var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }
  function copyText(text, ok) {
    function fb() {
      try {
        var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta); ta.focus(); ta.select();
        var okc = false; try { okc = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        toast(okc ? (ok || '복사했습니다.') : '복사가 되지 않았어요. 길게 눌러 직접 복사해 주세요.');
      } catch (e) { toast('복사가 되지 않았어요. 길게 눌러 직접 복사해 주세요.'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(ok || '복사했습니다.'); }, fb);
    else fb();
  }

  var K = {
    cur: 'cb1_sr_cur_v1', hist: 'cb1_sr_hist_v1', ltc: 'cb1_sr_ltc_v1', big: 'cb1_sr_big_v1'
  };

  /* ---------- 일일 안부 루틴 항목 ---------- */
  var ROUTINE = [
    { id: 'med_m', group: 'med', emoji: '💊', label: '아침 복약' },
    { id: 'med_n', group: 'med', emoji: '💊', label: '점심 복약' },
    { id: 'med_e', group: 'med', emoji: '💊', label: '저녁 복약' },
    { id: 'meal_m', group: 'meal', emoji: '🍚', label: '아침 식사' },
    { id: 'meal_n', group: 'meal', emoji: '🍚', label: '점심 식사' },
    { id: 'meal_e', group: 'meal', emoji: '🍚', label: '저녁 식사' },
    { id: 'hosp', group: 'extra', emoji: '🏥', label: '병원·재활 일정 확인' },
    { id: 'vital', group: 'extra', emoji: '🩺', label: '혈압·혈당 등 건강 측정' }
  ];
  var WATER_GOAL = 6;
  var WALK_GOAL = 20;

  /* ---------- 장기요양 자가점검 8문항 ---------- */
  var LTC_Q = [
    { id: 'q1', t: '걷기·서기·일어나기 같은 기본 동작에 다른 사람의 도움이 필요하다' },
    { id: 'q2', t: '식사·목욕·옷 입기·화장실 이용 중 도움이 필요한 동작이 있다' },
    { id: 'q3', t: '최근 6개월간 기억력·판단력이 눈에 띄게 떨어졌다' },
    { id: 'q4', t: '길을 잃거나 같은 말을 반복하는 등 행동 변화가 있다' },
    { id: 'q5', t: '집안일·장보기·약 챙기기 같은 일상생활을 혼자 하기 어렵다' },
    { id: 'q6', t: '낙상·울음·수면 변화 등으로 밤에 돌봄이 자주 필요하다' },
    { id: 'q7', t: '병원·복지관 등 외출 시 동행이 필요하다' },
    { id: 'q8', t: '최근 6개월 이상 도움이 필요해 가족이 돌봄 부담을 크게 느낀다' }
  ];
  var LTC_GRADES = [
    ['1등급', '일상생활에서 전적으로 다른 사람의 도움이 필요한 분'],
    ['2등급', '일상생활에서 상당 부분 다른 사람의 도움이 필요한 분'],
    ['3등급', '일상생활에서 부분적으로 다른 사람의 도움이 필요한 분'],
    ['4등급', '일상생활에서 일정 부분 다른 사람의 도움이 필요한 분'],
    ['5등급', '치매 환자로서 일상생활에서 일정 부분 다른 사람의 도움이 필요한 분'],
    ['인지지원등급', '65세 이상 경증 치매 환자 중 인지활동형 프로그램 이용이 필요한 분']
  ];
  var LTC_BENEFITS = [
    ['재가급여', '방문요양 · 방문목욕 · 방문간호 · 주야간보호 · 단기보호 · 복지용구'],
    ['시설급여', '요양원 · 노인요양시설 등 시설 입소 돌봄'],
    ['특별현금급여', '가족요양비 · 특례요양비 · 요양병원 간병비 지원(기준 충족 시)'],
    ['본인부담금', '재가급여 15% · 시설급여 20% 수준(기초수급자 등 감경, 식재료비 등 별도) — 공개 기준 참고, 변동 가능'],
    ['지자체 지원', '노인맞춤돌봄 · 응급안전안심서비스 · 지자체 간병비·돌봄 지원사업(지역별 상이)']
  ];
  var LTC_STEPS = [
    '신청 — 국민건강보험공단 지사 또는 주민센터(행정복지센터)에 신청 (본인·가족·대리인)',
    '인정조사·의사소견서 — 공단 직원 방문 조사(일상생활 수행능력 등) + 의사소견서 제출',
    '등급판정위원회 — 1~5등급 또는 인지지원등급 판정',
    '이용계획 수립·급여 이용 — 표준 장기요양이용계획서를 받아 제공기관과 계약해 이용'
  ];

  /* ---------- 상태 ---------- */
  function defaultDraft() {
    return { name: '', date: todayStr(), checks: {}, water: 0, walk: 0, nextHosp: '', memo: '', tone: 'short' };
  }
  var draft = load(K.cur, null);
  if (!draft || typeof draft !== 'object') draft = defaultDraft();
  if (!draft.checks || typeof draft.checks !== 'object') draft.checks = {};
  if (!draft.date) draft.date = todayStr();
  if (draft.tone !== 'detail') draft.tone = 'short';

  var hist = load(K.hist, []);
  if (!Array.isArray(hist)) hist = [];
  var ltcChecks = load(K.ltc, {});
  if (!ltcChecks || typeof ltcChecks !== 'object') ltcChecks = {};
  var bigOn = !!load(K.big, false);

  function saveCur() { save(K.cur, draft); }
  function saveHist() { save(K.hist, hist); }

  /* ---------- 계산 ---------- */
  function stats() {
    var med = 0, medT = 0, meal = 0, mealT = 0, extra = 0, extraT = 0;
    var missing = [];
    ROUTINE.forEach(function (it) {
      var on = !!draft.checks[it.id];
      if (it.group === 'med') { medT++; if (on) med++; }
      else if (it.group === 'meal') { mealT++; if (on) meal++; }
      else { extraT++; if (on) extra++; }
      if (!on) missing.push(it.label);
    });
    var water = Math.max(0, Math.min(20, Math.round(num(draft.water))));
    var walk = Math.max(0, Math.min(600, Math.round(num(draft.walk))));
    var units = med + meal + extra + Math.min(1, water / WATER_GOAL) + Math.min(1, walk / WALK_GOAL);
    var total = medT + mealT + extraT + 2;
    var rate = total > 0 ? Math.round(units / total * 100) : 0;
    var verdict = rate >= 80 ? { label: '양호', cls: '' } : (rate >= 50 ? { label: '주의 관찰', cls: 'warn' } : { label: '확인 필요', cls: 'coral' });
    return { med: med, medT: medT, meal: meal, mealT: mealT, extra: extra, extraT: extraT, water: water, walk: walk, rate: rate, verdict: verdict, missing: missing, hospOn: !!draft.checks.hosp };
  }

  function who() { return (draft.name || '').trim() || '어르신'; }

  function shareText() {
    var s = stats();
    var L = [];
    L.push('[' + who() + ' 오늘 안부 요약 · ' + draft.date + ']');
    L.push('· 복약 ' + s.med + '/' + s.medT + ' · 식사 ' + s.meal + '/' + s.mealT + ' · 수분 ' + s.water + '잔 · 산책 ' + s.walk + '분');
    L.push('· 병원·재활 일정 확인: ' + (s.hospOn ? '확인함' : '미확인') + ' · 건강 측정: ' + (draft.checks.vital ? '확인함' : '미확인'));
    L.push('· 달성률 ' + s.rate + '% (' + s.verdict.label + ')');
    L.push('· 특이사항: ' + ((draft.memo || '').trim() || '없음'));
    if ((draft.nextHosp || '').trim()) L.push('· 다음 병원·재활 일정: ' + draft.nextHosp.trim());
    if (draft.tone === 'detail') {
      L.push('· 아직 확인 전: ' + (s.missing.length ? s.missing.join(', ') : '없음(모두 확인)'));
      if (s.water < WATER_GOAL) L.push('· 수분 목표 ' + WATER_GOAL + '잔 중 ' + s.water + '잔 섭취');
      if (s.walk < WALK_GOAL) L.push('· 산책 목표 ' + WALK_GOAL + '분 중 ' + s.walk + '분');
    }
    L.push('');
    L.push('※ 손으로 체크한 안부 기록이며 의료 진단이 아닙니다. 위험 신호가 있으면 즉시 119로 연락하세요.');
    return L.join('\n');
  }

  function recordText(r) {
    var old = draft;
    draft = { name: r.name || '', date: r.date || '', checks: r.checks || {}, water: r.water || 0, walk: r.walk || 0, nextHosp: r.nextHosp || '', memo: r.memo || '', tone: r.tone || 'short' };
    var t = shareText();
    draft = old;
    return t;
  }

  function ltcStats() {
    var n = 0; LTC_Q.forEach(function (q) { if (ltcChecks[q.id]) n++; });
    var res;
    if (n >= 4) res = { label: '장기요양 인정 신청을 권장합니다', cls: 'coral', msg: '도움이 필요한 항목이 ' + n + '개로 많습니다. 국민건강보험공단(1577-1000) 또는 주민센터에 장기요양 인정 신청을 상담해 보세요.' };
    else if (n >= 2) res = { label: '상담·예방 서비스 안내 권장', cls: 'warn', msg: '도움이 필요한 항목이 ' + n + '개입니다. 보건복지상담센터(129)나 지자체 복지관·행정복지센터에 노인맞춤돌봄·예방 서비스를 문의해 보세요.' };
    else res = { label: '현재는 큰 어려움 없음', cls: '', msg: '체크된 항목이 ' + n + '개입니다. 변화가 생기면 다시 점검하고, 갑작스러운 변화는 의료기관에서 확인하세요.' };
    return { n: n, label: res.label, cls: res.cls, msg: res.msg };
  }

  function ltcText() {
    var s = ltcStats();
    var L = ['[노인장기요양보험 자가점검 · ' + todayStr() + ']'];
    L.push('· 확인 항목: ' + s.n + '/' + LTC_Q.length);
    L.push('');
    L.push('[체크한 항목]');
    var any = false;
    LTC_Q.forEach(function (q, i) { if (ltcChecks[q.id]) { any = true; L.push((i + 1) + '. ' + q.t); } });
    if (!any) L.push('· 없음');
    L.push('');
    L.push('[참고 결과] ' + s.label + ' — ' + s.msg);
    L.push('');
    L.push('[신청 절차]');
    LTC_STEPS.forEach(function (t2, i) { L.push((i + 1) + '. ' + t2); });
    L.push('');
    L.push('※ 공단 인정조사·의사소견서·등급판정위원회를 거쳐야 하며 이 자가점검은 참고입니다. 129(보건복지상담센터) · 1577-1000(국민건강보험공단) · 응급 119.');
    L.push('돌봄안심 1번지 (CareTrust 1st) v2.1');
    return L.join('\n');
  }

  /* ---------- 렌더 ---------- */
  function renderRoutine() {
    var host = $('#srRoutineList');
    if (host) {
      host.innerHTML = ROUTINE.map(function (it) {
        var on = !!draft.checks[it.id];
        return '<label class="sr-chk' + (on ? ' done' : '') + '"><input type="checkbox" data-sr-chk="' + esc(it.id) + '"' + (on ? ' checked' : '') + '><span class="sr-emoji" aria-hidden="true">' + it.emoji + '</span><span class="sr-chk-label">' + esc(it.label) + '</span></label>';
      }).join('');
    }
    var w = $('#srWater'); if (w && document.activeElement !== w) w.value = draft.water;
    var wk = $('#srWalk'); if (wk && document.activeElement !== wk) wk.value = draft.walk;
    var nh = $('#srNextHosp'); if (nh && document.activeElement !== nh) nh.value = draft.nextHosp || '';
    var mm = $('#srMemo'); if (mm && document.activeElement !== mm) mm.value = draft.memo || '';
    var nm = $('#srResName'); if (nm && document.activeElement !== nm) nm.value = draft.name || '';
    var dt = $('#srDate'); if (dt && document.activeElement !== dt) dt.value = draft.date || todayStr();
    $$('#srShareTone input[name=srTone]').forEach(function (r) { r.checked = (r.value === draft.tone); });
    refreshOutputs();
  }

  function refreshOutputs() {
    var s = stats();
    if ($('#srTodayBadge')) $('#srTodayBadge').textContent = s.rate + '% 달성';
    if ($('#srVerdict')) {
      $('#srVerdict').innerHTML = '<div class="cl-verdict ' + s.verdict.cls + '"><b>오늘 달성률 ' + s.rate + '% · ' + esc(s.verdict.label) + '</b>' +
        '<div class="sr-bar" style="margin-top:6px"><i style="width:' + s.rate + '%"></i></div>' +
        '<div class="small" style="margin-top:5px;font-weight:700">복약 ' + s.med + '/' + s.medT + ' · 식사 ' + s.meal + '/' + s.mealT + ' · 수분 ' + s.water + '잔(목표 ' + WATER_GOAL + ') · 산책 ' + s.walk + '분(목표 ' + WALK_GOAL + ')' + (s.missing.length ? '<br>아직 확인 전: ' + esc(s.missing.join(', ')) : '<br>모든 항목 확인 완료') + '</div></div>';
    }
    var tx = $('#srShareText'); if (tx) tx.value = shareText();
  }

  function renderHist() {
    var box = $('#srHist');
    if ($('#srHistCount')) $('#srHistCount').textContent = hist.length + '건';
    if (!box) return;
    if (!hist.length) { box.innerHTML = '<li class="sr-empty">아직 저장한 안부 기록이 없습니다. 위 [오늘 안부 루틴 저장]을 누르면 이 기기에 기록이 남습니다.</li>'; return; }
    box.innerHTML = hist.slice(0, 20).map(function (r) {
      return '<li><div class="cl-ltop"><span>' + esc(r.name || '어르신') + ' · ' + esc(r.date || '') + '</span><span class="cl-tag' + (r.rate >= 80 ? ' mint' : ' coral') + '">' + r.rate + '% ' + esc(r.verdict || '') + '</span></div>' +
        '<div class="cl-lsub">복약 ' + r.med + '/' + r.medT + ' · 식사 ' + r.meal + '/' + r.mealT + ' · 수분 ' + r.water + '잔 · 산책 ' + r.walk + '분</div>' +
        (r.memo ? '<div class="cl-lbody">' + esc(r.memo) + '</div>' : '') +
        '<div class="cl-acts"><button type="button" class="cl-mini" data-sr-histcopy="' + esc(r.id) + '">요약 문자 복사</button>' +
        '<button type="button" class="cl-mini" data-sr-histload="' + esc(r.id) + '">불러오기</button>' +
        '<button type="button" class="cl-mini coral" data-sr-histdel="' + esc(r.id) + '">삭제</button></div></li>';
    }).join('');
  }

  function renderLtcResult(showEmpty) {
    var s = ltcStats();
    if ($('#srLtcBadge')) $('#srLtcBadge').textContent = s.n + '/' + LTC_Q.length + ' 확인';
    var box = $('#srLtcResult'); if (!box) return;
    if (!showEmpty && !s.n) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="cl-verdict ' + s.cls + '"><b>' + esc(s.label) + ' (' + s.n + '/' + LTC_Q.length + ')</b><br>' + esc(s.msg) +
      '<div style="font-weight:600;font-size:.78rem;margin-top:6px">※ 공단 인정조사·의사소견서·등급판정위원회를 거쳐야 하며, 이 결과는 자가점검 참고입니다.</div></div>';
  }

  function renderLtc() {
    var host = $('#srLtcList');
    if (host) {
      host.innerHTML = LTC_Q.map(function (q) {
        var on = !!ltcChecks[q.id];
        return '<label class="sr-ltc-item' + (on ? ' on' : '') + '"><input type="checkbox" data-sr-ltc="' + esc(q.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(q.t) + '</span></label>';
      }).join('');
    }
    var tbl = $('#srLtcTable');
    if (tbl) tbl.innerHTML = '<thead><tr><th>등급</th><th>참고 기준</th></tr></thead><tbody>' + LTC_GRADES.map(function (g) { return '<tr><td><b>' + esc(g[0]) + '</b></td><td>' + esc(g[1]) + '</td></tr>'; }).join('') + '</tbody>';
    var ben = $('#srLtcBenefits');
    if (ben) ben.innerHTML = LTC_BENEFITS.map(function (b) { return '<li><div class="cl-ltop">' + esc(b[0]) + '</div><div class="cl-lbody">' + esc(b[1]) + '</div></li>'; }).join('');
    var st = $('#srLtcSteps');
    if (st) st.innerHTML = LTC_STEPS.map(function (t2) { return '<li>' + esc(t2) + '</li>'; }).join('');
    renderLtcResult(false);
  }

  function applyBig() {
    var p = $('#panel-senior'); if (p) p.classList.toggle('sr-big', bigOn);
    var b = $('#srBigToggle');
    if (b) { b.setAttribute('aria-pressed', bigOn ? 'true' : 'false'); b.textContent = bigOn ? '🔠 큰 글씨 끄기' : '🔠 큰 글씨 켜기'; }
  }

  function renderAll() { renderRoutine(); renderHist(); renderLtc(); applyBig(); }

  /* ---------- 저장 ---------- */
  function saveToday() {
    var s = stats();
    var rec = {
      id: uid(), name: (draft.name || '').trim(), date: draft.date || todayStr(),
      checks: JSON.parse(JSON.stringify(draft.checks || {})), water: s.water, walk: s.walk,
      nextHosp: (draft.nextHosp || '').trim(), memo: (draft.memo || '').trim(), tone: draft.tone,
      med: s.med, medT: s.medT, meal: s.meal, mealT: s.mealT, rate: s.rate, verdict: s.verdict.label, savedAt: Date.now()
    };
    hist = hist.filter(function (x) { return !(x.date === rec.date && (x.name || '') === rec.name); });
    hist.unshift(rec);
    if (hist.length > 60) hist = hist.slice(0, 60);
    saveHist(); renderHist();
    toast('오늘 안부 루틴을 저장했습니다 (' + rec.date + ' · ' + rec.rate + '%)');
  }

  function loadRecord(r) {
    draft.name = r.name || '';
    draft.date = r.date || todayStr();
    draft.checks = JSON.parse(JSON.stringify(r.checks || {}));
    draft.water = r.water || 0; draft.walk = r.walk || 0;
    draft.nextHosp = r.nextHosp || ''; draft.memo = r.memo || '';
    saveCur(); renderRoutine(); toast(r.date + ' 기록을 불러왔습니다.');
  }

  /* ---------- 이벤트 ---------- */
  function bind() {
    var SR_IDS = { routine: 'srRoutine', share: 'srShare', ltc: 'srLtc', help: 'srEmergency' };
    $$('#srNav [data-sr]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-sr');
        $$('#srNav [data-sr]').forEach(function (b) { var on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
        Object.keys(SR_IDS).forEach(function (k2) { var p = document.getElementById(SR_IDS[k2]); if (p) p.classList.toggle('active', SR_IDS[k2] === SR_IDS[k]); });
      });
    });

    if ($('#srRoutineList')) $('#srRoutineList').addEventListener('change', function (ev) {
      var c = ev.target.closest ? ev.target.closest('[data-sr-chk]') : null; if (!c) return;
      draft.checks[c.getAttribute('data-sr-chk')] = c.checked; saveCur(); renderRoutine();
    });
    ['srWater', 'srWalk', 'srNextHosp', 'srMemo'].forEach(function (id) {
      var el = $('#' + id); if (!el) return;
      el.addEventListener('input', function () {
        var key = id === 'srWater' ? 'water' : (id === 'srWalk' ? 'walk' : (id === 'srNextHosp' ? 'nextHosp' : 'memo'));
        draft[key] = id === 'srWater' || id === 'srWalk' ? num(el.value) : el.value;
        saveCur(); refreshOutputs();
      });
    });
    var nm = $('#srResName'); if (nm) nm.addEventListener('input', function () { draft.name = nm.value; saveCur(); refreshOutputs(); });
    var dt = $('#srDate'); if (dt) dt.addEventListener('change', function () {
      var nd = dt.value || todayStr();
      if (nd === draft.date) return;
      var rec = hist.filter(function (x) { return x.date === nd && ((x.name || '') === (draft.name || '').trim() || !(draft.name || '').trim()); })[0];
      if (rec) { loadRecord(rec); }
      else { draft.date = nd; draft.checks = {}; draft.water = 0; draft.walk = 0; draft.memo = ''; draft.nextHosp = ''; saveCur(); renderRoutine(); }
    });
    $$('#srShareTone input[name=srTone]').forEach(function (r) {
      r.addEventListener('change', function () { draft.tone = r.value === 'detail' ? 'detail' : 'short'; saveCur(); refreshOutputs(); });
    });
    if ($('#srSave')) $('#srSave').addEventListener('click', saveToday);
    if ($('#srCopySummary')) $('#srCopySummary').addEventListener('click', function () { copyText(shareText(), '오늘 안부 요약 문자를 복사했습니다.'); });
    if ($('#srResetToday')) $('#srResetToday').addEventListener('click', function () {
      if (!confirm('오늘 체크한 안부 루틴을 비울까요? (저장한 기록은 그대로 남습니다)')) return;
      draft.checks = {}; draft.water = 0; draft.walk = 0; draft.memo = ''; draft.nextHosp = '';
      saveCur(); renderRoutine(); toast('오늘 체크를 비웠습니다.');
    });
    if ($('#srShareBuild')) $('#srShareBuild').addEventListener('click', function () { refreshOutputs(); var tx = $('#srShareText'); if (tx) tx.value = shareText(); toast('가족 공유용 요약 문자를 만들었습니다.'); });
    if ($('#srShareCopy')) $('#srShareCopy').addEventListener('click', function () { var tx = $('#srShareText'); copyText((tx && tx.value) || shareText(), '가족 공유용 요약 문자를 복사했습니다.'); });

    if ($('#srLtcList')) $('#srLtcList').addEventListener('change', function (ev) {
      var c = ev.target.closest ? ev.target.closest('[data-sr-ltc]') : null; if (!c) return;
      ltcChecks[c.getAttribute('data-sr-ltc')] = c.checked; save(K.ltc, ltcChecks);
      var item = c.closest('.sr-ltc-item'); if (item) item.classList.toggle('on', c.checked);
      renderLtcResult(true);
    });
    if ($('#srLtcRun')) $('#srLtcRun').addEventListener('click', function () { renderLtcResult(true); toast('자가점검 결과를 계산했습니다.'); });
    if ($('#srLtcCopy')) $('#srLtcCopy').addEventListener('click', function () { copyText(ltcText(), '장기요양 자가점검 결과를 복사했습니다.'); });
    if ($('#srBigToggle')) $('#srBigToggle').addEventListener('click', function () { bigOn = !bigOn; save(K.big, bigOn); applyBig(); toast(bigOn ? '큰 글씨를 켰습니다.' : '큰 글씨를 껐습니다.'); });

    if ($('#srHist')) $('#srHist').addEventListener('click', function (ev) {
      var cp = ev.target.closest ? ev.target.closest('[data-sr-histcopy]') : null;
      if (cp) { var r1 = hist.filter(function (x) { return x.id === cp.getAttribute('data-sr-histcopy'); })[0]; if (r1) copyText(recordText(r1), '저장한 안부 요약을 복사했습니다.'); return; }
      var ld = ev.target.closest ? ev.target.closest('[data-sr-histload]') : null;
      if (ld) { var r2 = hist.filter(function (x) { return x.id === ld.getAttribute('data-sr-histload'); })[0]; if (r2) loadRecord(r2); return; }
      var dl = ev.target.closest ? ev.target.closest('[data-sr-histdel]') : null;
      if (dl) { hist = hist.filter(function (x) { return x.id !== dl.getAttribute('data-sr-histdel'); }); saveHist(); renderHist(); toast('기록을 삭제했습니다.'); return; }
    });
  }

  function initSenior() {
    if (!$('#panel-senior')) return;
    if (!draft.date) draft.date = todayStr();
    if ($('#srDate') && !$('#srDate').value) $('#srDate').value = draft.date;
    bind();
    renderAll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSenior);
  else initSenior();

  window.__senior = {
    state: function () { return { name: draft.name, date: draft.date, rate: stats().rate, verdict: stats().verdict.label, hist: hist.length, ltc: ltcStats().n, big: bigOn }; },
    shareText: shareText,
    ltcText: ltcText,
    stats: stats
  };
})();
