/* =========================================================
   돌봄안심 1번지 v2.0 — 안부·퇴원 돌봄(carelog) 추가 모듈
   14-4 요양시설 상태 일지·보호자 알림 브릿지
   17-5 시니어·1인 가구 생활 변화 체크·안부 시나리오
   20-5 퇴원·만성질환 안부·예약 리마인드 시퀀스
   외부 요청 0 · localStorage 저장 · 실제 발송·진단 없음
   ========================================================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr() { var d = new Date(); return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate())); }
  function parseYMD(s) { var m = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return isNaN(d.getTime()) ? null : d; }
  function addDaysStr(s, n) { var d = parseYMD(s) || new Date(); var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return ymd(x); }
  function diffDays(a, b) { var da = parseYMD(a), db = parseYMD(b); if (!da || !db) return null; return Math.round((db - da) / 86400000); }
  function num(sel) { var el = $(sel); var v = Number(String(el && el.value != null ? el.value : '').replace(/[^\d.-]/g, '')); return isFinite(v) ? v : 0; }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function load(k, f) { try { var raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : f; } catch (e) { return f; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function uid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }
  function copyText(text, ok) {
    if (!text) { toast('복사할 내용이 없습니다.'); return; }
    function fb() {
      try {
        var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.focus(); ta.select();
        var okc = document.execCommand('copy'); document.body.removeChild(ta);
        toast(okc ? (ok || '복사했습니다.') : '복사가 되지 않았어요. 길게 눌러 직접 복사해 주세요.');
      } catch (e) { toast('복사가 되지 않았어요. 길게 눌러 직접 복사해 주세요.'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(ok || '복사했습니다.'); }, fb);
    else fb();
  }

  var K = {
    res: 'cb1_cl_residents_v1', logs: 'cb1_cl_logs_v1', change: 'cb1_cl_change_v1',
    dcDone: 'cb1_cl_dc_done_v1', dcHist: 'cb1_cl_dc_hist_v1'
  };

  /* ---------- 서브탭 ---------- */
  var CL_IDS = { log: 'clLog', change: 'clChange', discharge: 'clDischarge' };
  $$('#clNav [data-cl]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var k = btn.getAttribute('data-cl');
      $$('#clNav [data-cl]').forEach(function (b) { var on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
      Object.keys(CL_IDS).forEach(function (k2) { var p = document.getElementById(CL_IDS[k2]); if (p) p.classList.toggle('active', CL_IDS[k2] === CL_IDS[k]); });
    });
  });

  /* =========================================================
     1) 요양시설 상태 일지 · 보호자 알림 브릿지
     ========================================================= */
  var residents = load(K.res, []);
  if (!Array.isArray(residents)) residents = [];
  var logs = load(K.logs, []);
  if (!Array.isArray(logs)) logs = [];
  function saveRes() { save(K.res, residents); }
  function saveLogs() { save(K.logs, logs); }
  function resById(id) { for (var i = 0; i < residents.length; i++) { if (residents[i].id === id) return residents[i]; } return null; }
  function renderResSelect() {
    var sel = $('#clLogRes'); if (!sel) return;
    var cur = sel.value;
    if (!residents.length) { sel.innerHTML = '<option value="">대상자를 먼저 추가하세요</option>'; return; }
    sel.innerHTML = residents.map(function (r) { return '<option value="' + r.id + '">' + esc(r.name + ' · ' + r.room) + '</option>'; }).join('');
    if (cur && resById(cur)) sel.value = cur;
  }
  function logText(l) {
    var res = resById(l.resId);
    var base = (res ? (res.name + ' (' + res.room + ')') : l.resName) + ' · ' + l.date + ' ' + l.slot;
    return base + '\n· 상태: ' + l.state + ' / 식사: ' + l.meal + ' / 수면: ' + l.sleep + ' / 기분·의식: ' + l.mood + ' / 수분: ' + l.hydration +
      (l.act ? '\n· 활동: ' + l.act : '') + (l.note ? '\n· 특이사항: ' + l.note : '');
  }
  function renderLogList() {
    var box = $('#clLogList'); if (!box) return;
    if ($('#clLogCount')) $('#clLogCount').textContent = logs.length + '건';
    if (!logs.length) { box.innerHTML = '<li><span class="cl-lsub">아직 저장된 상태 일지가 없습니다.</span></li>'; return; }
    box.innerHTML = logs.slice(0, 30).map(function (l) {
      var cls = l.state === '이상' ? 'coral' : (l.state === '주의' ? 'amber' : 'mint');
      return '<li><div class="cl-ltop"><span class="cl-tag ' + cls + '">' + esc(l.state) + '</span>' + esc(l.resName) + ' · ' + esc(l.date) + ' ' + esc(l.slot) +
        '<span class="cl-lsub">식사 ' + esc(l.meal) + ' · 수면 ' + esc(l.sleep) + ' · ' + esc(l.mood) + '</span></div>' +
        (l.act ? '<div class="cl-lbody">활동: ' + esc(l.act) + '</div>' : '') +
        (l.note ? '<div class="cl-lbody">특이사항: ' + esc(l.note) + '</div>' : '') +
        '<div class="cl-acts"><button type="button" class="cl-mini" data-cl-logcopy="' + l.id + '">일지 복사</button>' +
        '<button type="button" class="cl-mini coral" data-cl-logdel="' + l.id + '">삭제</button></div></li>';
    }).join('');
  }
  function latestLogOf(resId) {
    for (var i = 0; i < logs.length; i++) { if (logs[i].resId === resId) return logs[i]; }
    return null;
  }
  function buildAlertMsg(level) {
    var resId = $('#clLogRes') ? $('#clLogRes').value : '';
    var res = resById(resId);
    var l = latestLogOf(resId) || logs[0];
    if (!l) return '';
    if (!res && l) res = resById(l.resId) || { name: l.resName, room: '', guardian: '보호자', phone: '' };
    var guardian = res ? (res.guardian || '보호자') : '보호자';
    var who = res ? res.name : l.resName;
    var head, tail;
    if (level === '긴급') {
      head = '[' + who + ' ' + l.date + ' ' + l.slot + ' 긴급 알림] 지금 ' + who + '님 상태가 “' + l.state + '”로 확인되었습니다.';
      tail = '담당 간호사에게 전달했으며, 보호자님(' + guardian + ')께서 즉시 연락 부탁드립니다.';
    } else if (level === '주의') {
      head = '[' + who + ' ' + l.date + ' ' + l.slot + ' 주의 알림] 오늘 ' + who + '님 상태는 “' + l.state + '”입니다.';
      tail = '식사·수면 변화가 있어 지켜보고 있습니다. 시간 되실 때 확인 전화 부탁드립니다.';
    } else {
      head = '[' + who + ' ' + l.date + ' ' + l.slot + ' 상태 안내] 오늘 ' + who + '님은 “' + l.state + '” 상태입니다.';
      tail = '편안한 하루 보내고 계십니다. 궁금한 점 있으시면 연락 주세요.';
    }
    var lines = [head];
    if (res && res.room) lines.push('· 호실: ' + res.room);
    lines.push('· 식사: ' + l.meal + ' / 수면: ' + l.sleep + ' / 기분·의식: ' + l.mood + ' / 수분: ' + l.hydration);
    if (l.act) lines.push('· 활동: ' + l.act);
    if (l.note) lines.push('· 특이사항: ' + l.note);
    lines.push(tail);
    lines.push('— 담당 케어팀 (이 문구는 앱에서 만든 초안이며 자동 발송되지 않았습니다)');
    return lines.join('\n');
  }

  /* =========================================================
     2) 생활 변화 체크 · 안부 시나리오
     ========================================================= */
  var changeHist = load(K.change, []);
  if (!Array.isArray(changeHist)) changeHist = [];
  var lastChange = null;
  var CH_METRICS = [
    { key: 'act', label: '활동 (외출·산책·운동)', unit: '회/주' },
    { key: 'sleep', label: '수면', unit: '시간/일' },
    { key: 'meal', label: '식사', unit: '끼/일' },
    { key: 'soc', label: '교류 (전화·방문·모임)', unit: '회/주' }
  ];
  function readChange() {
    var prev = { act: num('#clChActPrev'), sleep: num('#clChSleepPrev'), meal: num('#clChMealPrev'), soc: num('#clChSocPrev') };
    var now = { act: num('#clChActNow'), sleep: num('#clChSleepNow'), meal: num('#clChMealNow'), soc: num('#clChSocNow') };
    var pct = {}, signal = 'ok', reasons = [];
    CH_METRICS.forEach(function (m) {
      var p = prev[m.key], n = now[m.key];
      var v = p > 0 ? Math.round(((n - p) / p) * 100) : (n > 0 ? 100 : 0);
      pct[m.key] = v;
      if (v <= -30) { signal = 'check'; reasons.push(m.label + ' ' + v + '%'); }
      else if (v <= -15 && signal === 'ok') { signal = 'watch'; reasons.push(m.label + ' ' + v + '%'); }
    });
    // 수면은 1시간 이상 감소도 관찰 신호
    if (prev.sleep - now.sleep >= 1 && signal === 'ok') { signal = 'watch'; reasons.push('수면 ' + (Math.round((prev.sleep - now.sleep) * 10) / 10) + '시간 감소'); }
    // 식사 1끼 이상 감소
    if (prev.meal - now.meal >= 1) { signal = signal === 'ok' ? 'watch' : signal; reasons.push('식사 ' + (prev.meal - now.meal) + '끼 감소'); }
    return { prev: prev, now: now, pct: pct, signal: signal, reasons: reasons };
  }
  function signalLabel(s) { return s === 'check' ? '안부 확인 필요' : (s === 'watch' ? '관찰 필요' : '안정'); }
  function renderChangeResult() {
    var box = $('#clChResult'); if (!box) return;
    var r = readChange(); lastChange = r;
    var html = '<div class="cl-verdict ' + (r.signal === 'check' ? 'coral' : (r.signal === 'watch' ? 'warn' : '')) + '">' +
      '종합 신호: <span class="cl-signal ' + (r.signal === 'check' ? 'check' : (r.signal === 'watch' ? 'watch' : 'ok')) + '">' + signalLabel(r.signal) + '</span>' +
      (r.reasons.length ? ' — ' + esc(r.reasons.join(' · ')) : ' — 지난주와 큰 변화가 없습니다.') + '</div>';
    html += '<div class="cl-table-wrap"><table class="cl-table"><thead><tr><th>항목</th><th>지난주</th><th>이번 주</th><th>변화</th><th>변화율</th></tr></thead><tbody>';
    CH_METRICS.forEach(function (m) {
      var p = r.prev[m.key], n = r.now[m.key], v = r.pct[m.key];
      var cls = v <= -30 ? 'coral' : (v <= -15 ? 'amber' : 'mint');
      html += '<tr><td>' + esc(m.label) + '</td><td>' + p + ' ' + m.unit + '</td><td>' + n + ' ' + m.unit + '</td><td>' + (n - p > 0 ? '+' : '') + (Math.round((n - p) * 10) / 10) + '</td>' +
        '<td><span class="cl-tag ' + cls + '">' + (v > 0 ? '+' : '') + v + '%</span><div class="cl-bar"><i style="width:' + Math.max(4, Math.min(100, Math.abs(v))) + '%"></i></div></td></tr>';
    });
    html += '</tbody></table></div>';
    box.innerHTML = html;
  }
  function buildScenarioText() {
    var r = lastChange || readChange();
    var lvl = signalLabel(r.signal);
    var lines = ['[안부 확인 시나리오 · 신호: ' + lvl + (r.reasons.length ? ' (' + r.reasons.join(', ') + ')' : '') + ']'];
    lines.push('※ 다른 사람과 비교하지 않고, 이분의 지난주와 이번 주 변화만 본 결과입니다.');
    lines.push('');
    lines.push('1단계 · 오늘: 안부 전화');
    lines.push('  - 식사·수면·외출 여부를 평소처럼 묻고, 평소와 다른 점이 있는지 확인합니다.');
    lines.push('  - 전화를 받지 않으면 30분 뒤 한 번 더 걸고, 그래도 안 되면 2단계로 넘어갑니다.');
    lines.push('');
    lines.push('2단계 · 3일 안: 방문 또는 이웃·관리사무소 확인');
    lines.push('  - 방문 가능한 사람이 방문해 안색·식사·집 안 상태를 확인합니다.');
    lines.push('  - 방문이 어려우면 이웃·관리사무소·경로당에 최근 외출·불빛을 확인해 달라고 부탁합니다.');
    lines.push('');
    lines.push('3단계 · 연결: 지자체·복지관 안부확인 서비스 문의');
    lines.push('  - 거주지 주민센터(맞춤형 복지팀) 또는 지역 복지관에 안부확인·돌봄 서비스 상담을 문의합니다.');
    lines.push('  - 응급 상황(쓰러짐·호흡곤란·흉통·의식 저하)이면 바로 119에 연락합니다.');
    lines.push('');
    lines.push('※ 이 앱은 지자체·복지관에 자동으로 연결하지 않습니다. 안내 문구만 제공합니다.');
    return lines.join('\n');
  }
  function renderChangeHist() {
    var box = $('#clChHist'); if (!box) return;
    if ($('#clChHistCount')) $('#clChHistCount').textContent = changeHist.length + '건';
    if (!changeHist.length) { box.innerHTML = '<li><span class="cl-lsub">저장된 주간 기록이 없습니다.</span></li>'; return; }
    box.innerHTML = changeHist.slice(0, 12).map(function (h) {
      return '<li><div class="cl-ltop"><span class="cl-tag ' + (h.signal === 'check' ? 'coral' : (h.signal === 'watch' ? 'amber' : 'mint')) + '">' + signalLabel(h.signal) + '</span>' + esc(h.date) +
        '<span class="cl-lsub">활동 ' + h.now.act + '회 · 수면 ' + h.now.sleep + '시간 · 식사 ' + h.now.meal + '끼 · 교류 ' + h.now.soc + '회</span></div>' +
        '<div class="cl-acts"><button type="button" class="cl-mini coral" data-cl-chdel="' + h.id + '">삭제</button></div></li>';
    }).join('');
  }

  /* =========================================================
     3) 퇴원·만성질환 안부 · 예약 리마인드 시퀀스
     ========================================================= */
  var dcDone = load(K.dcDone, {});
  if (!dcDone || typeof dcDone !== 'object') dcDone = {};
  var dcHist = load(K.dcHist, []);
  if (!Array.isArray(dcHist)) dcHist = [];
  var dcItems = [];
  var DC_WARN = ['체온 38.5℃ 이상 발열이 2일 이상', '숨이 차거나 호흡곤란', '가슴 통증·두근거림', '어지럼·쓰러짐·말이 어눌해짐', '복약을 2회 이상 거른 경우', '상처 부위 발적·붓기·고름'];
  function buildDcItems(o) {
    var items = [];
    var name = o.name || '대상자';
    var cond = o.condition || '관리 항목';
    var meds = o.meds;
    var hosp = o.hosp || '담당 병원';
    items.push({ id: 'd1', day: 'D+1', date: addDaysStr(o.date, 1), title: '퇴원 다음 날 안부 전화',
      text: name + '님, 어제 퇴원하셨죠? 집에 잘 도착하셨는지, 밤사이 불편한 곳은 없으셨는지 여쭙습니다. 복약(' + meds + ')은 지시대로 하셨나요?' });
    items.push({ id: 'd3', day: 'D+3', date: addDaysStr(o.date, 3), title: '복약·식사 확인',
      text: name + '님, 약 잘 챙겨 드시고 계신지, 식사는 잘 되는지 여쭙습니다. ' + cond + ' 관련 불편이 있으시면 알려 주세요.' });
    items.push({ id: 'd7', day: 'D+7', date: addDaysStr(o.date, 7), title: '회복 상태 점검',
      text: name + '님, 일주일 지나서 안부 여쭙습니다. 어지럽거나 아픈 곳은 없으신지, ' + (o.visit ? '다음 외래일(' + o.visit + ')은 잊지 않으셨는지 확인드려요.' : '다음 외래 일정이 잡히면 알려 주세요.') });
    items.push({ id: 'd14', day: 'D+14', date: addDaysStr(o.date, 14), title: '생활 복귀·재활 안내',
      text: name + '님, 2주가 지났어요. 집 안에서 넘어질 곳은 없는지, 재활·운동은 잘 하고 계신지 확인해 주세요. 무리하지 말고 천천히 하셔도 됩니다.' });
    items.push({ id: 'd30', day: 'D+30', date: addDaysStr(o.date, 30), title: '한 달 정리',
      text: name + '님, 퇴원한 지 한 달이 되었어요. 지난 한 달 동안 불편했던 점을 메모해 두시면 다음 진료 때 큰 도움이 됩니다. ' + hosp + '에서 만나요.' });
    if (o.visit) {
      items.push({ id: 'v1', day: '외래 D-1', date: addDaysStr(o.visit, -1), title: '외래 예약 하루 전', text: name + '님, 내일 ' + hosp + ' 외래 예약이 있습니다. 신분증·약봉투·질문 메모를 챙겨 주세요. 이동이 어려우면 미리 연락 주세요.' });
      items.push({ id: 'v0', day: '외래 당일', date: o.visit, title: '외래 당일 안내', text: name + '님, 오늘 ' + hosp + ' 외래 진료일입니다. 복용 중인 약을 모두 챙겨 오시고, 궁금한 점은 메모해서 의료진에게 꼭 물어보세요.' });
    }
    items.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    return items;
  }
  function renderDcSeq() {
    var box = $('#clDcSeq'); if (!box) return;
    if (!dcItems.length) { box.innerHTML = '<li><span class="cl-body">퇴원 정보를 넣고 [시퀀스 만들기]를 누르면 퇴원 후 안부·예약 리마인드 일정이 만들어집니다.</span></li>'; if ($('#clDcDoneTag')) $('#clDcDoneTag').textContent = '0/0 완료'; return; }
    var doneN = dcItems.filter(function (it) { return dcDone[it.id]; }).length;
    if ($('#clDcDoneTag')) $('#clDcDoneTag').textContent = doneN + '/' + dcItems.length + ' 완료';
    box.innerHTML = dcItems.map(function (it) {
      var dd = diffDays(todayStr(), it.date);
      var badgeCls = it.day.indexOf('외래') !== -1 ? 'amber' : (it.id === 'd1' ? 'warn' : '');
      return '<li><span class="cl-day ' + badgeCls + '">' + esc(it.day) + '</span><div class="cl-body"><b>' + esc(it.title) + '</b> · ' + esc(it.date) +
        (dd !== null ? ' <span class="cl-tag' + (dd < 0 ? ' coral' : (dd <= 1 ? ' amber' : '')) + '">' + (dd === 0 ? '오늘' : (dd > 0 ? 'D-' + dd : 'D+' + (-dd))) + '</span>' : '') +
        '<small>' + esc(it.text) + '</small>' +
        '<div class="cl-acts"><label class="cl-mini" style="display:inline-flex;gap:5px;align-items:center;"><input type="checkbox" data-cl-dcchk="' + it.id + '" ' + (dcDone[it.id] ? 'checked' : '') + ' style="width:16px;height:16px;accent-color:var(--brand);"> 완료</label>' +
        '<button type="button" class="cl-mini" data-cl-dccopy="' + it.id + '">문구 복사</button></div></div></li>';
    }).join('');
  }
  function renderDcHist() {
    var box = $('#clDcHist'); if (!box) return;
    if ($('#clDcHistCount')) $('#clDcHistCount').textContent = dcHist.length + '건';
    if (!dcHist.length) { box.innerHTML = '<li><span class="cl-lsub">저장한 퇴원 관리 기록이 없습니다.</span></li>'; return; }
    box.innerHTML = dcHist.slice(0, 12).map(function (h) {
      return '<li><div class="cl-ltop">' + esc(h.name) + ' · 퇴원 ' + esc(h.date) + (h.visit ? ' · 외래 ' + esc(h.visit) : '') + '</div>' +
        '<div class="cl-lbody">' + esc(h.condition || '') + ' · ' + esc(h.meds || '') + '</div>' +
        '<div class="cl-acts"><button type="button" class="cl-mini" data-cl-dcload="' + h.id + '">불러오기</button><button type="button" class="cl-mini coral" data-cl-dcdel="' + h.id + '">삭제</button></div></li>';
    }).join('');
  }
  function renderWarn() {
    var box = $('#clDcWarn'); if (!box) return;
    box.innerHTML = DC_WARN.map(function (w, i) { return '<li><input type="checkbox" id="clw' + i + '" disabled><label for="clw' + i + '">' + esc(w) + ' → 즉시 119 · 담당 병원 응급실</label></li>'; }).join('');
  }

  /* =========================================================
     이벤트
     ========================================================= */
  function bind() {
    // 1) log
    $('#clResAdd').addEventListener('click', function () {
      var nm = clean($('#clResName').value);
      if (!nm) { toast('대상자 이니셜을 적어 주세요.'); return; }
      residents.unshift({ id: uid(), name: nm, room: clean($('#clResRoom').value) || '호실 미정', guardian: $('#clResGuardian').value, phone: clean($('#clResPhone').value) });
      saveRes(); renderResSelect(); $('#clResName').value = ''; $('#clResRoom').value = ''; $('#clResPhone').value = '';
      toast('대상자를 저장했습니다.');
    });
    $('#clResSeed').addEventListener('click', function () {
      residents.unshift({ id: uid(), name: '김○자', room: '712호', guardian: '아들', phone: '2488' });
      residents.unshift({ id: uid(), name: '박○순', room: '715호', guardian: '딸', phone: '1071' });
      saveRes(); renderResSelect(); toast('예시 대상자 2명을 넣었습니다.');
    });
    $('#clLogSave').addEventListener('click', function () {
      var resId = $('#clLogRes').value; var res = resById(resId);
      if (!res) { toast('대상자를 먼저 추가해 주세요.'); return; }
      var l = { id: uid(), resId: res.id, resName: res.name, date: $('#clLogDate').value || todayStr(), slot: $('#clLogSlot').value, state: $('#clLogState').value, meal: $('#clLogMeal').value, sleep: $('#clLogSleep').value, mood: $('#clLogMood').value, hydration: $('#clLogHydration').value, act: clean($('#clLogAct').value), note: clean($('#clLogNote').value), at: new Date().toISOString() };
      logs.unshift(l); saveLogs(); renderLogList(); $('#clLogNote').value = ''; $('#clLogAct').value = '';
      toast(res.name + ' 상태 일지를 저장했습니다.');
    });
    $('#clLogCopy').addEventListener('click', function () { if (!logs.length) { toast('복사할 일지가 없습니다.'); return; } copyText(logText(logs[0]), '최근 상태 일지를 복사했습니다.'); });
    $('#clLogList').addEventListener('click', function (ev) {
      var c = ev.target.closest('[data-cl-logcopy]'); if (c) { var l = logs.filter(function (x) { return x.id === c.getAttribute('data-cl-logcopy'); })[0]; if (l) copyText(logText(l), '일지를 복사했습니다.'); return; }
      var d = ev.target.closest('[data-cl-logdel]'); if (d) { logs = logs.filter(function (x) { return x.id !== d.getAttribute('data-cl-logdel'); }); saveLogs(); renderLogList(); toast('일지를 삭제했습니다.'); return; }
    });
    $('#clAlertBuild').addEventListener('click', function () {
      var lvl = (document.querySelector('input[name="clAlertLevel"]:checked') || {}).value || '정기';
      var msg = buildAlertMsg(lvl);
      if (!msg) { toast('먼저 상태 일지를 저장해 주세요.'); return; }
      $('#clAlertMsg').value = msg; toast(lvl + ' 알림 문구를 만들었습니다.');
    });
    $('#clAlertCopy').addEventListener('click', function () { copyText($('#clAlertMsg').value, '보호자 알림 문구를 복사했습니다.'); });

    // 2) change
    $('#clChRun').addEventListener('click', function () { renderChangeResult(); toast('생활 변화를 계산했습니다.'); });
    $('#clChSave').addEventListener('click', function () {
      var r = lastChange || readChange();
      changeHist.unshift({ id: uid(), date: todayStr(), prev: r.prev, now: r.now, pct: r.pct, signal: r.signal });
      save(K.change, changeHist); renderChangeHist(); toast('이번 주 기록을 저장했습니다.');
    });
    $('#clChScenarioBtn').addEventListener('click', function () { var t = buildScenarioText(); $('#clChScenarioText').value = t; $('#clChScenario').innerHTML = '<div class="cl-verdict ' + ((lastChange || readChange()).signal === 'ok' ? '' : 'warn') + '">안부 시나리오를 만들었습니다. 아래 텍스트를 복사해 두고 순서대로 확인하세요.</div>'; toast('안부 시나리오를 만들었습니다.'); });
    $('#clChScenarioCopy').addEventListener('click', function () { if (!$('#clChScenarioText').value) $('#clChScenarioText').value = buildScenarioText(); copyText($('#clChScenarioText').value, '안부 시나리오를 복사했습니다.'); });
    $('#clChHist').addEventListener('click', function (ev) {
      var d = ev.target.closest('[data-cl-chdel]'); if (!d) return;
      changeHist = changeHist.filter(function (x) { return x.id !== d.getAttribute('data-cl-chdel'); });
      save(K.change, changeHist); renderChangeHist(); toast('기록을 삭제했습니다.');
    });

    // 3) discharge
    $('#clDcBuild').addEventListener('click', function () {
      var o = { name: clean($('#clDcName').value) || '대상자', date: $('#clDcDate').value, visit: $('#clDcVisit').value, condition: clean($('#clDcCondition').value), meds: $('#clDcMeds').value, hosp: clean($('#clDcHosp').value) };
      if (!o.date) { toast('퇴원일을 넣어 주세요.'); return; }
      dcItems = buildDcItems(o); renderDcSeq();
      dcLast = o;
      toast(dcItems.length + '단계 안부·예약 시퀀스를 만들었습니다.');
    });
    $('#clDcSeed').addEventListener('click', function () {
      $('#clDcDate').value = addDaysStr(todayStr(), -2);
      $('#clDcVisit').value = addDaysStr(todayStr(), 7);
      $('#clDcHosp').value = '○○병원 내과';
      toast('예시 값을 넣었습니다.');
    });
    $('#clDcSeq').addEventListener('change', function (ev) {
      var c = ev.target.closest('[data-cl-dcchk]'); if (!c) return;
      dcDone[c.getAttribute('data-cl-dcchk')] = c.checked; save(K.dcDone, dcDone); renderDcSeq();
    });
    $('#clDcSeq').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-cl-dccopy]'); if (!b) return;
      var it = dcItems.filter(function (x) { return x.id === b.getAttribute('data-cl-dccopy'); })[0]; if (it) copyText(it.text, '안부 문구를 복사했습니다.');
    });
    $('#clDcHist').addEventListener('click', function (ev) {
      var ld = ev.target.closest('[data-cl-dcload]'); if (ld) {
        var h = dcHist.filter(function (x) { return x.id === ld.getAttribute('data-cl-dcload'); })[0]; if (!h) return;
        $('#clDcName').value = h.name; $('#clDcDate').value = h.date; $('#clDcVisit').value = h.visit || ''; $('#clDcCondition').value = h.condition || ''; $('#clDcMeds').value = h.meds || '1일 2회'; $('#clDcHosp').value = h.hosp || '';
        dcItems = buildDcItems(h); renderDcSeq(); toast('저장한 퇴원 관리를 불러왔습니다.'); return;
      }
      var d = ev.target.closest('[data-cl-dcdel]'); if (d) { dcHist = dcHist.filter(function (x) { return x.id !== d.getAttribute('data-cl-dcdel'); }); save(K.dcHist, dcHist); renderDcHist(); toast('기록을 삭제했습니다.'); return; }
    });
  }
  var dcLast = null;

  /* ---------- Init ---------- */
  function initCarelog() {
    if (!$('#panel-carelog')) return;
    if ($('#clLogDate') && !$('#clLogDate').value) $('#clLogDate').value = todayStr();
    if ($('#clDcDate') && !$('#clDcDate').value) $('#clDcDate').value = addDaysStr(todayStr(), -1);
    renderResSelect(); renderLogList(); renderChangeResult(); renderChangeHist(); renderWarn(); renderDcSeq(); renderDcHist();
    bind();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCarelog);
  else initCarelog();

  window.__carelog = {
    state: function () { return { residents: residents.length, logs: logs.length, changeHist: changeHist.length, dcItems: dcItems.length }; },
    readChange: readChange
  };
})();
