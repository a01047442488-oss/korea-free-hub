/* 중개데스크 1번지 (Broker Desk 1st) v1.0 — 앱 로직
 * 로컬 저장(localStorage) · 서버 전송 없음 · 외부 라이브러리 0건
 */
(function () {
  'use strict';

  var BD = window.BrokerDesk;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var K_STATE = 'brokerdesk1st_state_v1';
  var K_FONT = 'brokerdesk1st_font';

  /* ---------------- utils ---------------- */
  function uid(p) { return (p || 'x') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function num(v) { var n = Number(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
  function hasNum(v) { return String(v == null ? '' : v).trim() !== '' && isFinite(Number(String(v).replace(/,/g, ''))); }
  function fmt(n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR'); }
  function wonFromMan(man) { return Math.round((Number(man) || 0) * 10000); }
  function fmtWon(w) { return fmt(w) + '원'; }
  function manLabel(man) { return fmt(man) + '만원'; }

  function pad(n) { return String(n).padStart(2, '0'); }
  function parseD(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s).trim());
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]); d.setHours(12, 0, 0, 0); return d;
  }
  function todayD() { var d = new Date(); d.setHours(12, 0, 0, 0); return d; }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDaysStr(base, days) {
    var d = parseD(base) || todayD(); d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function diffDays(s) { var d = parseD(s); if (!d) return null; return Math.round((d - todayD()) / 86400000); }
  function fmtDateKo(s) {
    var d = parseD(s); if (!d) return '—';
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function fmtDateShort(s) { var d = parseD(s); if (!d) return '—'; return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function fmtDateSlash(s) { var d = parseD(s); if (!d) return '—'; return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()); }
  function ddayInfo(s) {
    var n = diffDays(s);
    if (n === null) return null;
    if (n === 0) return { n: 0, cls: 'd-today', main: 'D-DAY', sub: '오늘' };
    if (n > 0) return { n: n, cls: n <= 3 ? 'd-soon' : '', main: 'D-' + n, sub: n <= 7 ? '임박' : '예정' };
    return { n: n, cls: 'd-over', main: 'D+' + (-n), sub: '지남' };
  }
  function monthDiff(a, b) {
    var da = parseD(a), db = parseD(b); if (!da || !db) return null;
    var m = (db.getFullYear() - da.getFullYear()) * 12 + (db.getMonth() - da.getMonth());
    if (db.getDate() < da.getDate()) m -= 1;
    return m;
  }
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      toast(ok ? (okMsg || '복사했습니다') : '복사에 실패했습니다. 문구를 직접 선택해 복사해 주세요.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다'); }, fallback);
    } else fallback();
  }
  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function debounce(fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms || 120); }; }

  /* ---------------- state ---------------- */
  var state = null;

  function defaultState() {
    var s = BD.makeSample();
    s.version = 1; s.docDraft = null; s.settings = { font: 0 };
    return s;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(K_STATE);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && Array.isArray(p.customers) && Array.isArray(p.contracts)) {
          if (!Array.isArray(p.sent)) p.sent = [];
          if (!Array.isArray(p.docsSaved)) p.docsSaved = [];
          if (!p.settings) p.settings = { font: 0 };
          state = p; return;
        }
      }
    } catch (e) {}
    state = defaultState();
    saveState();
  }
  function saveState() {
    try { localStorage.setItem(K_STATE, JSON.stringify(state)); }
    catch (e) { toast('저장 공간이 부족해 저장하지 못했습니다.'); }
  }

  /* ---------------- tabs ---------------- */
  var TABS = ['home', 'crm', 'docs', 'alerts', 'tools', 'about'];
  var currentTab = 'home';

  function switchTab(name, opts) {
    if (TABS.indexOf(name) === -1) return;
    currentTab = name;
    $$('.tab', $('#tabbar')).forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    $$('.tab-panel').forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-panel') === name);
    });
    if (!opts || !opts.silent) {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    }
  }

  /* ================= HOME ================= */
  function renderHome() {
    var cs = state.customers || [], ks = state.contracts || [];
    var active = cs.filter(function (c) { return c.stage !== '계약완료' && c.stage !== '장기보류'; });
    var week = cs.filter(function (c) { var n = diffDays(c.nextDate); return n !== null && n >= 0 && n <= 7; });
    var mat60 = ks.filter(function (k) { var n = diffDays(k.endDate); return n !== null && n >= 0 && n <= 60; });
    var inProgress = ks.filter(function (k) { return k.stage === '계약준비'; });

    $('#dashKpis').innerHTML = [
      kpi('is-indigo', 'ic-users', active.length, '명', '활성 고객 (상담 진행 중)'),
      kpi('is-teal', 'ic-clock', week.length, '건', '이번 주 약속'),
      kpi('is-coral', 'ic-key', mat60.length, '건', '만기·갱신 60일 이내'),
      kpi('is-amber', 'ic-doc', inProgress.length, '건', '진행 중 계약 (계약준비)')
    ].join('');

    var hc = $('#heroChips');
    if (hc) {
      hc.innerHTML =
        '<span class="chip"><svg class="ico" aria-hidden="true"><use href="#ic-users"></use></svg>고객 ' + cs.length + '명</span>' +
        '<span class="chip chip-teal"><svg class="ico" aria-hidden="true"><use href="#ic-clock"></use></svg>이번 주 약속 ' + week.length + '건</span>' +
        '<span class="chip chip-coral"><svg class="ico" aria-hidden="true"><use href="#ic-key"></use></svg>만기 60일 내 ' + mat60.length + '건</span>' +
        '<span class="chip chip-amber"><svg class="ico" aria-hidden="true"><use href="#ic-shield"></use></svg>무료 · 내 기기에만 저장</span>';
    }

    // followups
    var fu = cs.filter(function (c) {
      var n = diffDays(c.nextDate);
      return n !== null && n <= 7 && n >= -30 && c.stage !== '장기보류';
    }).sort(function (a, b) { return diffDays(a.nextDate) - diffDays(b.nextDate); }).slice(0, 6);
    var fuEl = $('#dashFollowups');
    if (!fu.length) fuEl.innerHTML = emptyBox('이번 주 예정된 팔로업이 없습니다. 고객을 추가하고 다음 약속일을 정해 보세요.');
    else fuEl.innerHTML = fu.map(function (c) {
      var dd = ddayInfo(c.nextDate);
      return '<div class="row-item">' +
        '<span class="row-ico"><svg aria-hidden="true"><use href="#' + roleIcon(c.role) + '"></use></svg></span>' +
        '<div class="row-main"><div class="row-title">' + esc(c.name) + '</div>' +
        '<div class="row-sub">' + esc(c.role) + ' · ' + esc(c.deal || '-') + ' · ' + esc(c.region || '지역 미정') + ' · ' + esc(c.stage) + '</div></div>' +
        '<div class="row-side"><span class="dday ' + dd.cls + '"><span>' + dd.main + '</span><small>' + esc(fmtDateShort(c.nextDate)) + '</small></span>' +
        '<button class="btn btn-sm btn-soft" type="button" data-goto="crm" data-edit="' + esc(c.id) + '">열기</button></div></div>';
    }).join('');

    // maturities
    var mats = ks.filter(function (k) {
      var n = diffDays(k.endDate); return n !== null && n <= 120 && n >= -60;
    }).sort(function (a, b) { return diffDays(a.endDate) - diffDays(b.endDate); }).slice(0, 6);
    var matEl = $('#dashMaturities');
    if (!mats.length) matEl.innerHTML = emptyBox('만기·갱신 임박 계약이 없습니다. 「서류 초안 → 만기 일정에 추가」로 계약 만기를 등록해 보세요.');
    else matEl.innerHTML = mats.map(function (k) {
      var dd = ddayInfo(k.endDate);
      return '<div class="row-item">' +
        '<span class="row-ico" style="background:var(--amber-3)"><svg aria-hidden="true"><use href="#ic-key"></use></svg></span>' +
        '<div class="row-main"><div class="row-title">' + esc(k.title) + '</div>' +
        '<div class="row-sub">' + esc(k.type || '계약') + ' · ' + esc(k.counterparty || '-') + ' · 만기 ' + esc(fmtDateSlash(k.endDate)) + '</div></div>' +
        '<div class="row-side"><span class="dday ' + dd.cls + '"><span>' + dd.main + '</span><small>만기</small></span>' +
        '<button class="btn btn-sm btn-teal" type="button" data-goto="alerts" data-alert-renewal="' + esc(k.id) + '">갱신 안내</button></div></div>';
    }).join('');

    // contracts in progress
    var cEl = $('#dashContracts');
    var cl = ks.slice().sort(function (a, b) {
      var pa = a.stage === '계약준비' ? 0 : 1, pb = b.stage === '계약준비' ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return (diffDays(a.endDate) == null ? 9999 : diffDays(a.endDate)) - (diffDays(b.endDate) == null ? 9999 : diffDays(b.endDate));
    }).slice(0, 5);
    if (!cl.length) cEl.innerHTML = emptyBox('등록된 계약이 없습니다. 「서류 초안」에서 계약을 만들고 만기 일정에 추가하세요.');
    else cEl.innerHTML = cl.map(function (k) {
      var dd = ddayInfo(k.endDate);
      var money = '보증금 ' + fmt(num(k.deposit)) + '만' + (num(k.rent) > 0 ? ' / 월 ' + fmt(num(k.rent)) + '만' : '');
      return '<div class="row-item">' +
        '<span class="row-ico" style="background:#e6fbf7"><svg aria-hidden="true"><use href="#ic-doc"></use></svg></span>' +
        '<div class="row-main"><div class="row-title">' + esc(k.title) + '</div>' +
        '<div class="row-sub"><span class="chip ' + (k.stage === '계약준비' ? 'chip-coral' : 'chip-teal') + '" style="font-size:.64rem;padding:1px 7px">' + esc(k.stage || '-') + '</span> ' + esc(money) + '</div></div>' +
        '<div class="row-side">' + (dd ? '<span class="dday ' + dd.cls + '"><span>' + dd.main + '</span><small>만기</small></span>' : '') + '</div></div>';
    }).join('');

    // recent
    var rEl = $('#dashRecent');
    var rec = cs.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); }).slice(0, 5);
    if (!rec.length) rEl.innerHTML = emptyBox('상담 기록이 없습니다. 「고객관리」에서 첫 고객을 추가해 보세요.');
    else rEl.innerHTML = rec.map(function (c) {
      return '<div class="row-item">' +
        '<span class="row-ico" style="background:var(--coral-3)"><svg aria-hidden="true"><use href="#' + roleIcon(c.role) + '"></use></svg></span>' +
        '<div class="row-main"><div class="row-title">' + esc(c.name) + ' <span class="chip chip-gray" style="font-size:.62rem;padding:1px 6px">' + esc(c.stage) + '</span></div>' +
        '<div class="row-sub">' + esc(c.role) + ' · ' + esc(c.budget || '예산 미정') + ' · ' + esc(c.memo || '메모 없음') + '</div></div>' +
        '<div class="row-side"><button class="btn btn-sm" type="button" data-goto="crm" data-edit="' + esc(c.id) + '">보기</button></div></div>';
    }).join('');
  }
  function kpi(cls, icon, val, unit, label) {
    return '<div class="kpi ' + cls + '"><div class="kpi-ico"><svg aria-hidden="true"><use href="#' + icon + '"></use></svg></div>' +
      '<div class="kpi-val">' + fmt(val) + '<small>' + unit + '</small></div><div class="kpi-label">' + esc(label) + '</div></div>';
  }
  function emptyBox(t) { return '<div class="empty">' + esc(t) + '</div>'; }
  function roleIcon(role) {
    return role === '매도' ? 'ic-house' : role === '상가' ? 'ic-store' : role === '임대' ? 'ic-key' : role === '임차' ? 'ic-house' : 'ic-users';
  }

  /* ================= CRM ================= */
  var crmView = 'kanban';
  var crmFilter = { q: '', role: '', stage: '' };

  function fillSelect(sel, arr, firstLabel) {
    if (!sel) return;
    sel.innerHTML = '<option value="">' + esc(firstLabel) + '</option>' + arr.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('');
  }

  function filteredCustomers() {
    var q = crmFilter.q.trim().toLowerCase();
    return (state.customers || []).filter(function (c) {
      if (crmFilter.role && c.role !== crmFilter.role) return false;
      if (crmFilter.stage && c.stage !== crmFilter.stage) return false;
      if (q) {
        var hay = [c.name, c.role, c.deal, c.budget, c.region, c.area, c.stage, c.memo].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
  }

  function renderCrm() {
    var list = filteredCustomers();
    var total = (state.customers || []).length;
    var cnt = $('#c-count'); if (cnt) cnt.textContent = list.length + ' / ' + total + '명';
    var board = $('#crmBoard');
    if (!list.length) {
      board.innerHTML = emptyBox(total ? '검색·필터 조건에 맞는 고객이 없습니다.' : '아직 고객이 없습니다. 오른쪽 위 「고객 추가」로 첫 상담을 기록해 보세요.');
      return;
    }
    if (crmView === 'kanban') {
      board.innerHTML = '<div class="kanban">' + BD.STAGES.map(function (st) {
        var items = list.filter(function (c) { return c.stage === st; });
        return '<div class="kan-col" data-stage="' + esc(st) + '">' +
          '<div class="kan-head"><span class="kan-dot"></span>' + esc(st) + '<span class="cnt">' + items.length + '</span></div>' +
          '<div class="kan-list">' + (items.length ? items.map(kanCard).join('') : '<div class="tiny dim" style="padding:6px 4px">' + esc(BD.STAGE_DESC[st] || '') + '</div>') + '</div></div>';
      }).join('') + '</div>';
    } else {
      board.innerHTML = '<div class="table-wrap"><table class="tbl"><thead><tr>' +
        '<th>별칭</th><th>구분</th><th>거래</th><th>예산</th><th>지역 · 면적</th><th>단계</th><th>다음 약속</th><th>메모</th><th></th>' +
        '</tr></thead><tbody>' + list.map(function (c) {
          var dd = ddayInfo(c.nextDate);
          return '<tr>' +
            '<td><b>' + esc(c.name) + '</b></td><td>' + esc(c.role) + '</td><td>' + esc(c.deal || '-') + '</td>' +
            '<td>' + esc(c.budget || '-') + '</td><td>' + esc((c.region || '-') + (c.area ? ' · ' + c.area : '')) + '</td>' +
            '<td><span class="chip">' + esc(c.stage) + '</span></td>' +
            '<td>' + (dd ? esc(fmtDateShort(c.nextDate)) + ' <span class="tiny dim">' + dd.main + '</span>' : '-') + '</td>' +
            '<td style="max-width:240px">' + esc(c.memo || '-') + '</td>' +
            '<td class="acts"><button class="btn btn-sm" type="button" data-edit="' + esc(c.id) + '">수정</button> ' +
            '<button class="btn btn-sm btn-danger" type="button" data-del="' + esc(c.id) + '">삭제</button></td></tr>';
        }).join('') + '</tbody></table></div>';
    }
  }
  function kanCard(c) {
    var dd = ddayInfo(c.nextDate);
    var idx = BD.STAGES.indexOf(c.stage);
    return '<div class="kan-card" data-edit="' + esc(c.id) + '" tabindex="0" role="button" aria-label="' + esc(c.name) + ' 수정">' +
      '<div class="kc-name">' + esc(c.name) + '</div>' +
      '<div class="kc-meta">' + esc(c.role) + ' · ' + esc(c.deal || '-') + '<br>' + esc(c.budget || '예산 미정') + (c.region ? ' · ' + esc(c.region) : '') + '</div>' +
      '<div class="kc-tags">' + (dd ? '<span class="chip ' + (dd.cls === 'd-today' || dd.cls === 'd-soon' ? 'chip-coral' : 'chip-gray') + '">' + dd.main + ' · ' + esc(fmtDateShort(c.nextDate)) + '</span>' : '') +
      (c.area ? '<span class="chip chip-teal">' + esc(c.area) + '</span>' : '') + '</div>' +
      '<div class="kan-move">' +
      (idx > 0 ? '<button type="button" data-move="-1" data-id="' + esc(c.id) + '" aria-label="이전 단계로">← ' + esc(BD.STAGES[idx - 1]) + '</button>' : '<span></span>') +
      (idx < BD.STAGES.length - 1 ? '<button type="button" data-move="1" data-id="' + esc(c.id) + '" aria-label="다음 단계로">' + esc(BD.STAGES[idx + 1]) + ' →</button>' : '') +
      '</div></div>';
  }

  function openCustomerForm(cust) {
    var card = $('#custFormCard'); if (!card) return;
    card.hidden = false;
    $('#custFormTitle').textContent = cust ? '고객 수정' : '새 고객 추가';
    $('#c-id').value = cust ? cust.id : '';
    $('#c-name').value = cust ? (cust.name || '') : '';
    $('#c-role').value = cust ? (cust.role || BD.ROLES[0]) : BD.ROLES[0];
    $('#c-deal').value = cust ? (cust.deal || BD.DEAL_TYPES[0]) : BD.DEAL_TYPES[0];
    $('#c-stage').value = cust ? (cust.stage || BD.STAGES[0]) : BD.STAGES[0];
    $('#c-budget').value = cust ? (cust.budget || '') : '';
    $('#c-region').value = cust ? (cust.region || '') : '';
    $('#c-area').value = cust ? (cust.area || '') : '';
    $('#c-next').value = cust ? (cust.nextDate || '') : '';
    $('#c-memo').value = cust ? (cust.memo || '') : '';
    $('#c-delete').hidden = !cust;
    $('#c-edit-note').hidden = !cust;
    $('#c-save').innerHTML = '<svg class="ico" aria-hidden="true"><use href="#ic-save"></use></svg>' + (cust ? '수정 저장' : '저장');
    try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    setTimeout(function () { try { $('#c-name').focus({ preventScroll: true }); } catch (e) {} }, 200);
  }
  function closeCustomerForm() {
    var card = $('#custFormCard'); if (card) card.hidden = true;
    var f = $('#customerForm'); if (f) f.reset();
    $('#c-id').value = '';
  }
  function findCustomer(id) { return (state.customers || []).filter(function (c) { return c.id === id; })[0] || null; }

  function saveCustomer(e) {
    if (e) e.preventDefault();
    var name = $('#c-name').value.trim();
    if (!name) { toast('고객명(별칭)을 입력해 주세요'); $('#c-name').focus(); return; }
    var id = $('#c-id').value;
    var data = {
      name: name,
      role: $('#c-role').value,
      deal: $('#c-deal').value,
      stage: $('#c-stage').value,
      budget: $('#c-budget').value.trim(),
      region: $('#c-region').value.trim(),
      area: $('#c-area').value.trim(),
      nextDate: $('#c-next').value,
      memo: $('#c-memo').value.trim(),
      updatedAt: Date.now()
    };
    if (id) {
      var c = findCustomer(id);
      if (c) { for (var k in data) c[k] = data[k]; }
      toast('고객 정보를 수정했습니다');
    } else {
      data.id = uid('c'); data.createdAt = Date.now();
      state.customers.push(data);
      toast('고객을 추가했습니다');
    }
    saveState(); renderCrm(); renderHome(); closeCustomerForm(); renderAlertCustomers();
  }
  function deleteCustomer(id) {
    var c = findCustomer(id); if (!c) return;
    if (!confirm('「' + c.name + '」 고객을 삭제할까요? 되돌릴 수 없습니다.')) return;
    state.customers = state.customers.filter(function (x) { return x.id !== id; });
    saveState(); renderCrm(); renderHome(); closeCustomerForm(); renderAlertCustomers();
    toast('삭제했습니다');
  }
  function moveStage(id, dir) {
    var c = findCustomer(id); if (!c) return;
    var i = BD.STAGES.indexOf(c.stage); var ni = Math.max(0, Math.min(BD.STAGES.length - 1, i + dir));
    if (ni === i) return;
    c.stage = BD.STAGES[ni]; c.updatedAt = Date.now();
    saveState(); renderCrm(); renderHome();
  }
  function exportCsv() {
    var list = filteredCustomers();
    if (!list.length) { toast('내보낼 고객이 없습니다'); return; }
    function q(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
    var head = ['별칭', '구분', '거래유형', '예산', '희망지역', '희망면적', '상담단계', '핵심 요구사항', '다음 약속일', '등록일', '수정일'];
    var rows = list.map(function (c) {
      return [c.name, c.role, c.deal, c.budget, c.region, c.area, c.stage, c.memo, c.nextDate, c.createdAt ? new Date(c.createdAt).toLocaleString('ko-KR') : '', c.updatedAt ? new Date(c.updatedAt).toLocaleString('ko-KR') : ''].map(q).join(',');
    });
    var csv = '\uFEFF' + head.map(q).join(',') + '\r\n' + rows.join('\r\n');
    download('broker-desk-customers-' + todayStr() + '.csv', csv, 'text/csv;charset=utf-8');
    toast(list.length + '명의 고객을 CSV로 내보냈습니다');
  }

  /* ================= DOCS ================= */
  var activeDocView = 'contract';

  function docType() {
    var id = $('#d-type').value;
    return BD.DOC_TYPES.filter(function (t) { return t.id === id; })[0] || BD.DOC_TYPES[0];
  }
  function scopeKey(t) { return t.kind === 'housing' || t.kind === 'officetel' ? 'res' : 'store'; }

  function buildSpecials() {
    var wrap = $('#d-specials'); if (!wrap) return;
    wrap.innerHTML = BD.SPECIALS.map(function (s) {
      return '<label class="check"><input type="checkbox" data-special="' + esc(s.id) + '" value="' + esc(s.id) + '">' +
        '<span>' + esc(s.label) + '<small>' + (s.scope === 'store' ? '상가' : s.scope === 'res' ? '주택·오피스텔' : '공통') + '</small></span></label>';
    }).join('');
  }
  function defaultSpecialsFor(t) {
    var sc = scopeKey(t);
    var defs = t.lease === 'jeonse' ? ['movein', 'restore', 'earlyend', 'facilities', 'report', 'guarantee']
      : sc === 'store' ? ['premium', 'restore', 'earlyend', 'facilities', 'mgmt'] : ['movein', 'restore', 'earlyend', 'facilities', 'report'];
    $$('#d-specials input[type=checkbox]').forEach(function (cb) {
      var s = BD.SPECIALS.filter(function (x) { return x.id === cb.value; })[0];
      var ok = s && (s.scope === 'all' || s.scope === sc) && defs.indexOf(s.id) !== -1;
      cb.checked = !!ok;
    });
  }
  function onTypeChange() {
    var t = docType();
    var rentEl = $('#d-rent');
    if (t.lease === 'jeonse') { rentEl.value = 0; rentEl.disabled = true; rentEl.placeholder = '전세는 0'; }
    else { rentEl.disabled = false; rentEl.placeholder = '예: 75'; if (num(rentEl.value) === 0) rentEl.value = ''; }
    defaultSpecialsFor(t);
    scheduleDocRender();
  }

  function collectDocData() {
    var t = docType();
    var deposit = num($('#d-deposit').value), rent = t.lease === 'jeonse' ? 0 : num($('#d-rent').value);
    var downRaw = $('#d-down').value;
    var down = hasNum(downRaw) ? num(downRaw) : Math.round(deposit * 0.1);
    var mid = num($('#d-mid').value);
    var balance = Math.max(0, deposit - down - mid);
    var specials = $$('#d-specials input[type=checkbox]').filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
    return {
      typeId: t.id, typeLabel: t.label, kind: t.kind, lease: t.lease, short: t.short, law: t.law,
      date: $('#d-date').value, address: $('#d-address').value.trim(), area: $('#d-area').value.trim(), area2: $('#d-area2').value.trim(), floor: $('#d-floor').value.trim(),
      landlord: $('#d-landlord').value.trim(), tenant: $('#d-tenant').value.trim(),
      deposit: deposit, rent: rent, mgmt: num($('#d-mgmt').value), mgmtItems: $('#d-mgmt-items').value.trim(),
      start: $('#d-start').value, end: $('#d-end').value, down: down, mid: mid, balance: balance, balanceDate: $('#d-balancedate').value,
      office: $('#d-office').value.trim(), agent: $('#d-agent').value.trim(), regno: $('#d-regno').value.trim(),
      feeRate: $('#d-fee-rate').value.trim(), vat: $('#d-vat').checked,
      specials: specials, extra: $('#d-extra').value
    };
  }

  function applyDocData(d) {
    if (!d || !d.typeId) return;
    $('#d-type').value = d.typeId;
    var t = docType(); var rentEl = $('#d-rent');
    if (t.lease === 'jeonse') { rentEl.disabled = true; rentEl.placeholder = '전세는 0'; } else { rentEl.disabled = false; rentEl.placeholder = '예: 75'; }
    $('#d-date').value = d.date || ''; $('#d-address').value = d.address || ''; $('#d-area').value = d.area || ''; $('#d-area2').value = d.area2 || '';
    $('#d-floor').value = d.floor || ''; $('#d-landlord').value = d.landlord || ''; $('#d-tenant').value = d.tenant || '';
    $('#d-deposit').value = d.deposit || ''; $('#d-rent').value = d.rent || 0; $('#d-mgmt').value = d.mgmt || ''; $('#d-mgmt-items').value = d.mgmtItems || '';
    $('#d-start').value = d.start || ''; $('#d-end').value = d.end || ''; $('#d-down').value = d.down == null ? '' : d.down; $('#d-mid').value = d.mid || ''; $('#d-balancedate').value = d.balanceDate || '';
    $('#d-office').value = d.office || ''; $('#d-agent').value = d.agent || ''; $('#d-regno').value = d.regno || ''; $('#d-fee-rate').value = d.feeRate || '';
    $('#d-vat').checked = !!d.vat; $('#d-extra').value = d.extra || '';
    $$('#d-specials input[type=checkbox]').forEach(function (cb) { cb.checked = (d.specials || []).indexOf(cb.value) !== -1; });
  }

  function fillDefaultDates() {
    $('#d-date').value = todayStr();
    $('#d-start').value = todayStr();
    $('#d-end').value = addDaysStr(todayStr(), 365 * 2 - 1);
    $('#d-balancedate').value = addDaysStr(todayStr(), 0);
  }

  function feeForDoc(d) {
    var kind = d.kind;
    if (kind === 'officetel') {
      var a = parseFloat(d.area);
      if (isFinite(a) && a > 85) kind = 'other';
    }
    return BD.calcFee({ kind: kind, lease: d.lease, deposit: d.deposit, rent: d.rent, transaction: 'lease' });
  }
  function negAmt(man) { return fmt(wonFromMan(man)) + '원'; }

  function renderContract(d) {
    var fee = feeForDoc(d);
    var months = monthDiff(d.start, d.end);
    var period = (d.start ? fmtDateKo(d.start) : '____년 __월 __일') + '부터 ' + (d.end ? fmtDateKo(d.end) : '____년 __월 __일') + '까지' + (months ? ' <b>(' + months + '개월)</b>' : '');
    var specials = d.specials.map(function (id) { var s = BD.SPECIALS.filter(function (x) { return x.id === id; })[0]; return s ? s.text : ''; }).filter(Boolean);
    var extras = (d.extra || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var allSpecials = specials.concat(extras);
    var isStore = d.kind === 'other';
    var law = d.law || (isStore ? '상가건물임대차보호법' : '주택임대차보호법');

    return '<h2>임 대 차 계 약 서</h2>' +
      '<div class="paper-sub">[초안 · 법적 효력 없음] · ' + esc(d.typeLabel) + ' · ' + esc(law) + ' 참고</div>' +
      '<p>임대인 <b>' + esc(d.landlord || '__________') + '</b> (이하 “임대인”이라 한다)과 임차인 <b>' + esc(d.tenant || '__________') + '</b> (이하 “임차인”이라 한다)은 아래 표시 부동산에 관하여 다음과 같이 임대차계약을 체결한다.</p>' +
      '<h5>제1조 (목적)</h5><p>임대인은 아래 표시 부동산을 임대차 목적으로 사용하게 하고, 임차인은 차임을 지급하기로 약정한다.</p>' +
      '<h5>제2조 (임대차 목적물의 표시)</h5><table>' +
      '<tr><th>소재지</th><td>' + esc(d.address || '__________') + '</td></tr>' +
      '<tr><th>물건 종류</th><td>' + esc(d.typeLabel) + '</td></tr>' +
      '<tr><th>면적</th><td>전용 ' + esc(d.area || '____') + '㎡' + (d.area2 ? ' / 공급 ' + esc(d.area2) + '㎡' : '') + '</td></tr>' +
      '<tr><th>층 · 용도</th><td>' + esc(d.floor || '__________') + '</td></tr></table>' +
      '<h5>제3조 (계약금 · 차임 · 관리비)</h5><table>' +
      '<tr><th>보증금</th><td>금 ' + negAmt(d.deposit) + ' (' + manLabel(d.deposit) + ')</td></tr>' +
      '<tr><th>계약금</th><td>금 ' + negAmt(d.down) + ' — 계약 시 지급</td></tr>' +
      (d.mid > 0 ? '<tr><th>중도금</th><td>금 ' + negAmt(d.mid) + ' — 잔금일 전 지급</td></tr>' : '') +
      '<tr><th>잔금</th><td>금 ' + negAmt(d.balance) + ' — ' + fmtDateKo(d.balanceDate) + ' 지급</td></tr>' +
      (d.rent > 0 ? '<tr><th>차임(월세)</th><td>월 ' + negAmt(d.rent) + ' — 매월 임대차 시작일에 해당하는 날에 지급</td></tr>' : '<tr><th>차임(월세)</th><td>없음 (전세)</td></tr>') +
      (d.mgmt > 0 ? '<tr><th>관리비</th><td>월 ' + negAmt(d.mgmt) + (d.mgmtItems ? ' (' + esc(d.mgmtItems) + ')' : '') + '</td></tr>' : '') +
      '</table>' +
      '<h5>제4조 (임대차 기간)</h5><p>' + period + '</p>' +
      '<h5>제5조 (사용 · 수익 및 관리)</h5><p>임차인은 목적물을 계약상 용도 외에 사용하거나 제3자에게 전대(전대차)할 수 없으며, 구조·설비를 변경할 때에는 임대인의 동의를 받는다. 임차인은 목적물의 관리 상태를 선량한 관리자의 주의로 유지하고, 수리 필요 사항이 발생하면 지체 없이 임대인에게 알린다.</p>' +
      '<h5>제6조 (계약의 해지)</h5><p>당사자 일방이 채무를 이행하지 아니하거나 계약을 위반한 경우 상대방은 상당한 기간을 정하여 이행을 최고한 뒤 계약을 해지할 수 있다. 임차인의 차임 연체 등 해지 사유는 「' + esc(law) + '」 및 관련 법령에서 정한 바에 따른다.</p>' +
      '<h5>제7조 (원상복구 및 보증금 반환)</h5><p>임대차가 종료되면 임차인은 목적물을 원상으로 복구하여 임대인에게 반환하고, 임대인은 보증금에서 미납 차임·관리비·손해배상액을 공제한 잔액을 임차인에게 반환한다. 이 조항은 특약사항이 있는 경우 그에 따른다.</p>' +
      '<h5>제8조 (특약사항)</h5>' + (allSpecials.length ? '<ol>' + allSpecials.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '<p>별도의 특약사항은 없다.</p>') +
      '<p style="margin-top:12px"><b>본 계약을 증명하기 위하여 계약서 2부를 작성하고, 임대인과 임차인이 각 1부씩 보관한다.</b></p>' +
      '<p><b>계약일 : ' + fmtDateKo(d.date) + '</b></p>' +
      '<div class="sig"><div><b>임대인</b> ' + esc(d.landlord || '__________') + ' (서명 또는 인)</div><div><b>임차인</b> ' + esc(d.tenant || '__________') + ' (서명 또는 인)</div></div>' +
      '<div class="stamp">개업공인중개사 : ' + esc(d.office || '__________') + ' · 대표 ' + esc(d.agent || '__________') + ' · 등록번호 ' + esc(d.regno || '__________') + '<br>중개보수 법정 상한 참고 : ' + manLabel(fee.fee) + ' (한쪽 기준, 부가세 별도)</div>' +
      '<div class="warnline">※ 이 문서는 ‘중개데스크 1번지’가 입력값으로 만든 <b>작성 보조용 초안</b>이며 법적 효력이 없습니다. 서명 전 등기부등본·건축물대장·토지이용계획확인서와 최신 법정 서식을 반드시 확인하세요. 실제 전자계약은 국토교통부 부동산거래전자계약시스템을 이용하세요.</div>';
  }

  function renderChecklist(d) {
    var fee = feeForDoc(d);
    var rows = [
      ['대상물건의 표시', '소재지·면적·용도·구조가 등기사항증명서·건축물대장과 일치하는지 확인'],
      ['토지 및 건물의 권리관계', '등기부등본 갑구·을구(소유권, 근저당권·가압류·신탁 등) 및 소유권 외의 권리(임차권·지상권) 확인'],
      ['토지이용계획', '용도지역, 건폐율·용적률, 토지거래허가구역, 지구단위계획 등 확인'],
      ['건축물대장', '위반건축물 표시, 용도·연면적·층수, 사용승인일 확인'],
      ['임대차 관련', '전입세대 열람, 확정일자, 관리비, 보증금·차임, 선순위 임차인 보증금 확인'],
      ['중개보수 · 실비', '상한요율·한도액, 부가가치세 별도 여부, 실제 협의 요율 확인'],
      ['거래당사자 확인', '신분증·등기사항 확인, 대리인 계약 시 위임장·인감증명서 확인'],
      ['기타 고지사항', '재해 위험, 수리 필요 사항, 위생·환경, 주차·소음 등 현장 확인']
    ];
    var docs = [
      '등기부등본 (대법원 인터넷등기소)', '건축물대장 (정부24)', '토지대장·토지이용계획확인서', '주민등록 전입세대 열람 (본인 동의·정부24)',
      '신분증·대리권 확인 서류', '임대차 신고 (계약일부터 30일 이내)', '확정일자 (주민센터 또는 전자계약 자동 신청)', '전자계약 시 공동인증서·거래당사자 본인인증'
    ];
    return '<h2>중개대상물 확인 · 설명서</h2>' +
      '<div class="paper-sub">[체크 초안 · 공인중개사법 시행규칙 별지 제20호 서식 참고] · 실제 교부 시 최신 법정 서식 사용</div>' +
      '<table>' +
      '<tr><th>중개업자</th><td>' + esc(d.office || '__________') + ' · 대표 ' + esc(d.agent || '__________') + ' · 등록번호 ' + esc(d.regno || '__________') + '</td></tr>' +
      '<tr><th>중개대상물</th><td>' + esc(d.address || '__________') + ' (' + esc(d.typeLabel) + ', 전용 ' + esc(d.area || '____') + '㎡)</td></tr>' +
      '<tr><th>중개의뢰인</th><td>임대인 ' + esc(d.landlord || '__________') + ' / 임차인 ' + esc(d.tenant || '__________') + '</td></tr>' +
      '<tr><th>거래 내용</th><td>보증금 ' + manLabel(d.deposit) + (d.rent > 0 ? ' · 월세 ' + manLabel(d.rent) : ' · 전세') + (d.mgmt > 0 ? ' · 관리비 ' + manLabel(d.mgmt) : '') + '</td></tr>' +
      '<tr><th>계약기간</th><td>' + (d.start ? fmtDateSlash(d.start) : '____') + ' ~ ' + (d.end ? fmtDateSlash(d.end) : '____') + ' · 계약일 ' + fmtDateSlash(d.date) + '</td></tr>' +
      '<tr><th>중개보수 참고</th><td>한쪽 기준 법정 상한 참고 ' + manLabel(fee.fee) + ' (상한요율 ' + fee.rate + '%' + (fee.cap ? ', 한도액 ' + fee.cap + '만원' : '') + ', 부가세 별도)</td></tr>' +
      '</table>' +
      '<h5>확인 · 설명 항목 체크 (현장 확인 후 표시)</h5>' +
      '<table class="chk">' + rows.map(function (r, i) {
        return '<tr><td>' + (i + 1) + '. ' + esc(r[0]) + '</td><td>' + esc(r[1]) + ' <span class="chk-status">확인 필요</span></td></tr>';
      }).join('') + '</table>' +
      '<h5>계약 전 확인 서류 체크리스트</h5><ul>' + docs.map(function (x) { return '<li>☐ ' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<div class="warnline">※ 이 표는 ‘중개데스크 1번지’가 만든 <b>학습·작성 보조용 체크 초안</b>이며 법정 서식 원문이 아닙니다. 실제 교부 시 공인중개사법 시행규칙 별지 제20호 서식(주거용·비주거용)과 등기부등본·건축물대장 등 공적장부를 직접 확인하세요.</div>';
  }

  function renderSettle(d) {
    var fee = feeForDoc(d);
    var rate = hasNum(d.feeRate) ? num(d.feeRate) : fee.rate;
    var cap = fee.cap;
    var rawFee = fee.value * rate / 100;
    var appliedFee = (cap !== null && rawFee > cap) ? cap : rawFee;
    appliedFee = Math.round(appliedFee * 10) / 10;
    var vat = d.vat ? appliedFee * 0.1 : 0;
    var total = appliedFee + vat;

    return '<h2>정 산 요 약 표</h2>' +
      '<div class="paper-sub">[참고 계산 · 계약서 초안 부속] · 중개보수는 공인중개사법 시행규칙 별표 1·제20조 법정 상한 기준</div>' +
      '<div class="settle-big">' +
      '<div><span>보증금</span><b>' + manLabel(d.deposit) + '</b></div>' +
      '<div><span>계약금</span><b>' + manLabel(d.down) + '</b></div>' +
      '<div><span>잔금 (예정)</span><b>' + manLabel(d.balance) + '</b></div>' +
      '<div><span>월 차임</span><b>' + (d.rent > 0 ? manLabel(d.rent) + '/월' : '전세') + '</b></div>' +
      '</div>' +
      '<h5>1. 중개보수 법정 상한 참고 (한쪽 기준)</h5>' +
      '<table>' +
      '<tr><th>거래금액 산정</th><td>' + esc(fee.formula) + '</td></tr>' +
      '<tr><th>적용 구간 · 상한요율</th><td>' + fee.rate + '%' + (fee.cap !== null ? ' · 한도액 ' + fmt(fee.cap) + '만원' : ' · 한도액 없음') + ' <span class="tiny dim">(' + esc(fee.note) + ')</span></td></tr>' +
      '<tr><th>상한액</th><td>' + manLabel(fee.fee) + (fee.capped ? ' <span class="tiny dim">(요율 곱한 값이 한도액을 초과하여 한도액 적용)</span>' : '') + '</td></tr>' +
      '<tr><th>적용 요율 (협의)</th><td>' + rate + '% ' + (hasNum(d.feeRate) ? '(직접 입력)' : '(상한 자동)') + ' → ' + manLabel(appliedFee) + (cap !== null && rawFee > cap ? ' <span class="tiny dim">(한도액 적용)</span>' : '') + '</td></tr>' +
      '<tr><th>부가가치세</th><td>' + (d.vat ? manLabel(vat) + ' (일반과세자 10% 가정)' : '별도 표시 안 함 — 실제 과세유형 확인') + '</td></tr>' +
      '<tr><th>합계 (한쪽 기준)</th><td><b>' + manLabel(total) + '</b> ' + (d.vat ? '(부가세 포함)' : '(부가세 별도)') + '</td></tr></table>' +
      '<h5>2. 대금 지급 일정 요약</h5><table>' +
      '<tr><th>계약일</th><td>' + fmtDateKo(d.date) + ' — 계약금 ' + manLabel(d.down) + '</td></tr>' +
      (d.mid > 0 ? '<tr><th>중도금</th><td>' + manLabel(d.mid) + '</td></tr>' : '') +
      '<tr><th>잔금일</th><td>' + fmtDateKo(d.balanceDate) + ' — 잔금 ' + manLabel(d.balance) + (d.rent > 0 ? ' / 차임 ' + manLabel(d.rent) + ' 매월' : '') + (d.mgmt > 0 ? ' / 관리비 ' + manLabel(d.mgmt) + ' 매월' : '') + '</td></tr>' +
      '<tr><th>계약기간</th><td>' + fmtDateKo(d.start) + ' ~ ' + fmtDateKo(d.end) + (monthDiff(d.start, d.end) ? ' (' + monthDiff(d.start, d.end) + '개월)' : '') + '</td></tr>' +
      '</table>' +
      '<div class="warnline">※ 중개보수는 임대인·임차인 <b>각각</b>이 상한 범위 안에서 협의해 지급합니다. 실제 요율은 중개사무소 소재지 시·도 조례, 과세유형(일반·간이), 협의 요율에 따라 달라집니다. 이 표는 참고용이며 법적·세무 판단의 근거가 아닙니다.</div>';
  }

  function renderDocs() {
    var d = collectDocData();
    $('#doc-contract').innerHTML = renderContract(d);
    $('#doc-checklist').innerHTML = renderChecklist(d);
    $('#doc-settle').innerHTML = renderSettle(d);
    // save draft silently
    state.docDraft = d; saveState();
  }
  var scheduleDocRender = debounce(function () { renderDocs(); }, 140);
  function setDocView(v) {
    activeDocView = v;
    $$('.doc-tab').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-docview') === v ? 'true' : 'false'); });
    $$('.doc-view').forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-docview') === v); });
  }
  function renderSavedDocs() {
    var sel = $('#d-saved'); if (!sel) return;
    var opts = '<option value="">저장한 초안…</option>' + (state.docsSaved || []).slice().reverse().map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>';
    }).join('');
    sel.innerHTML = opts;
  }
  function saveDocDraft() {
    var d = collectDocData();
    var nm = (d.short + ' · ' + (d.tenant || d.address || '이름 없음') + ' · ' + todayStr());
    var item = { id: uid('d'), name: nm.slice(0, 60), at: Date.now(), data: d };
    state.docsSaved.push(item);
    if (state.docsSaved.length > 30) state.docsSaved = state.docsSaved.slice(-30);
    saveState(); renderSavedDocs();
    $('#d-saved').value = item.id;
    toast('초안 입력을 저장했습니다');
  }
  function toContract() {
    var d = collectDocData();
    if (!d.address && !d.tenant) { toast('소재지나 임차인을 먼저 입력해 주세요'); return; }
    var title = (d.short + ' ' + (d.address || d.tenant)).slice(0, 50);
    state.contracts.push({
      id: uid('k'), title: title, type: d.typeLabel, counterparty: d.tenant || '-', address: d.address || '',
      deposit: String(d.deposit), rent: String(d.rent), startDate: d.start || todayStr(), endDate: d.end || addDaysStr(todayStr(), 729),
      stage: '계약준비', memo: '서류 초안에서 추가 · 만기 갱신 안내 예정'
    });
    saveState(); renderHome();
    toast('홈의 만기·갱신 D-Day에 추가했습니다');
  }

  /* ================= ALERTS ================= */
  var currentTpl = 't01';

  function renderAlertTemplates() {
    var wrap = $('#a-templates'); if (!wrap) return;
    wrap.innerHTML = BD.TEMPLATES.map(function (t) {
      return '<button type="button" class="tpl" data-tpl="' + esc(t.id) + '" aria-pressed="' + (t.id === currentTpl ? 'true' : 'false') + '">' +
        '<b>' + esc(t.title) + '</b><small>' + esc(t.cat) + ' · ' + esc(t.when) + '</small></button>';
    }).join('');
  }
  function renderAlertCustomers() {
    var sel = $('#a-customer'); if (!sel) return;
    var cur = sel.value;
    sel.innerHTML = '<option value="">— 직접 입력 —</option>' + (state.customers || []).map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.name) + ' · ' + esc(c.role) + ' · ' + esc(c.stage) + '</option>';
    }).join('');
    if (cur && sel.querySelector('option[value="' + cur + '"]')) sel.value = cur;
  }
  function tplById(id) { return BD.TEMPLATES.filter(function (t) { return t.id === id; })[0] || BD.TEMPLATES[0]; }
  function selectTpl(id) {
    currentTpl = id;
    $$('.tpl').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tpl') === id ? 'true' : 'false'); });
    var t = tplById(id);
    var titleEl = $('#a-title'); if (titleEl) titleEl.textContent = '3. 문구 확인 · 복사 — ' + t.title;
    applyTemplate();
  }
  function applyTemplate() {
    var t = tplById(currentTpl);
    var name = $('#a-name').value.trim() || '고객';
    var office = $('#a-office').value.trim() || '○○공인중개사사무소';
    var region = $('#a-region').value.trim() || '희망 지역';
    var budget = $('#a-budget').value.trim() || '예산';
    var cond = $('#a-condition').value.trim() || '말씀하신 조건';
    var prop = $('#a-property').value.trim() || '해당 매물';
    var date = $('#a-date').value ? fmtDateShort($('#a-date').value) : '날짜';
    var time = $('#a-time').value.trim();
    var when = date + (time ? ' ' + time : '');
    var place = $('#a-place').value.trim() || '사무소';
    var parts = prop.split(/[,，\/\n]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var p1 = parts[0] || '후보 매물 1';
    var p2 = parts[1] || '후보 매물 2';
    var p3 = parts[2] || '후보 매물 3';
    var map = {
      '고객명': name, '사무소명': office, '지역': region, '예산': budget, '조건': cond,
      '매물': prop, '매물1': p1, '매물2': p2, '매물3': p3, '일시': when, '날짜': date, '시간': time || '시간',
      '장소': place, '금액': budget, '링크': '(매물 링크를 여기에 붙여넣으세요)'
    };
    var out = t.body.replace(/\{([^{}]+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : m; });
    $('#a-output').value = out;
    updateMsgLen();
  }
  function updateMsgLen() {
    var v = $('#a-output').value || '';
    var len = v.length;
    var sms = Math.max(1, Math.ceil(len / 90));
    var l = $('#a-len'); if (l) l.textContent = fmt(len) + '자';
    var s = $('#a-sms'); if (s) s.textContent = '문자 90자 기준 약 ' + sms + '건 분량 (LMS ' + (len <= 2000 ? '가능' : '초과') + ')';
  }
  function saveSent() {
    var out = $('#a-output').value.trim();
    if (!out) { toast('문구가 비어 있습니다'); return; }
    var cid = $('#a-customer').value;
    var c = cid ? findCustomer(cid) : null;
    var name = ($('#a-name').value.trim() || (c ? c.name : '') || '이름 없음');
    var t = tplById(currentTpl);
    state.sent.unshift({ id: uid('s'), customerId: cid || '', name: name, title: t.title, at: Date.now(), preview: out.slice(0, 70) });
    if (state.sent.length > 60) state.sent = state.sent.slice(0, 60);
    if (c) { c.updatedAt = Date.now(); }
    saveState(); renderSentLog(); renderHome(); renderCrm();
    toast('발송 완료로 기록했습니다 (실제 발송은 직접 하셨어야 합니다)');
  }
  function renderSentLog() {
    var el = $('#a-log'); if (!el) return;
    if (!state.sent.length) { el.innerHTML = emptyBox('아직 발송 완료 기록이 없습니다. 문구를 복사해 보낸 뒤 「발송 완료 체크」를 누르면 여기에 기록됩니다.'); return; }
    el.innerHTML = state.sent.slice(0, 10).map(function (s) {
      var d = new Date(s.at);
      var when = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
      return '<div class="row-item"><span class="row-ico" style="background:var(--teal-3)"><svg aria-hidden="true"><use href="#ic-check"></use></svg></span>' +
        '<div class="row-main"><div class="row-title">' + esc(s.name) + ' · ' + esc(s.title) + '</div><div class="row-sub">' + esc(s.preview) + '</div></div>' +
        '<div class="row-side"><span class="tiny dim">' + esc(when) + '</span></div></div>';
    }).join('');
  }

  /* ================= TOOLS ================= */
  function applyFont(level) {
    level = Math.max(0, Math.min(2, Number(level) || 0));
    document.documentElement.setAttribute('data-fs', String(level));
    try { localStorage.setItem(K_FONT, String(level)); } catch (e) {}
    var lbl = ['가', '가+', '가++'][level];
    var fb = $('#fontToggle'); if (fb) fb.textContent = lbl;
    $$('[data-fontset]').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-fontset')) === level)); });
    state.settings.font = level;
  }
  function cycleFont() {
    var cur = Number(document.documentElement.getAttribute('data-fs') || 0);
    var next = (cur + 1) % 3;
    applyFont(next); saveState();
    toast('글씨 크기: ' + ['기본', '크게', '아주 크게'][next]);
  }
  function renderSim() {
    var price = num($('#sim-price').value), n = Math.max(0, num($('#sim-count').value));
    var churn = Math.max(0, Math.min(100, num($('#sim-churn').value)));
    var unit = Math.max(0, num($('#sim-cost').value)), fixed = Math.max(0, num($('#sim-fixed').value));
    var mrr = price * n;
    var cost = unit * n + fixed;
    var profit = mrr - cost;
    var arr = mrr * 12;
    var after12 = n * Math.pow(1 - churn / 100, 12);
    var breakEven = price > unit ? Math.ceil(fixed / (price - unit)) : null;
    function cell(label, val, cls) {
      return '<div class="sim-cell ' + (cls || '') + '"><span>' + esc(label) + '</span><b>' + val + '</b></div>';
    }
    function eok(w) { return w >= 100000000 ? (w / 100000000).toFixed(2).replace(/\.00$/, '') + '억 원' : fmt(Math.round(w / 10000)) + '만 원'; }
    $('#simOut').innerHTML =
      cell('월 반복매출 (MRR)', eok(mrr), 'teal') +
      cell('월 영업이익 (세전)', (profit < 0 ? '−' : '') + eok(Math.abs(profit)), profit < 0 ? 'coral' : '') +
      cell('연 매출 (ARR)', eok(arr)) +
      cell('손익분기 사무실 수', breakEven === null ? '—' : fmt(breakEven) + '곳', 'coral') +
      cell('12개월 후 구독 사무실 수 (해지 반영)', fmt(Math.round(after12)) + '곳') +
      cell('월 총 원가', eok(cost)) +
      cell('사무실 1곳당 월 기여이익', fmt(price - unit) + '원') +
      cell('월 구독료', fmt(price) + '원');

    var counts = [10, 30, 50, 100, 300];
    var html = '<thead><tr><th>월 구독료</th>' + counts.map(function (c) { return '<th>' + c + '곳</th>'; }).join('') + '</tr></thead><tbody>';
    [30000, 40000, 50000].forEach(function (p) {
      html += '<tr><td><b>' + fmt(p) + '원</b></td>' + counts.map(function (c) {
        var rev = p * c, pf = rev - (unit * c + fixed);
        return '<td>매출 ' + Math.round(rev / 10000) + '만<br><span class="' + (pf >= 0 ? 'tiny' : 'tiny') + '" style="color:' + (pf >= 0 ? '#0f766e' : '#b91c1c') + ';font-weight:800">이익 ' + (pf < 0 ? '−' : '') + Math.round(Math.abs(pf) / 10000) + '만</span></td>';
      }).join('') + '</tr>';
    });
    html += '</tbody>';
    $('#simTable').innerHTML = html;
  }
  function renderStats() {
    var el = $('#t-stats'); if (!el) return;
    var bytes = 0;
    try { bytes = new Blob([JSON.stringify(state)]).size; } catch (e) { bytes = JSON.stringify(state).length; }
    el.textContent = '현재 저장: 고객 ' + state.customers.length + '명 · 계약 ' + state.contracts.length + '건 · 발송 기록 ' + state.sent.length + '건 · 저장한 초안 ' + state.docsSaved.length + '건 · 약 ' + (bytes / 1024).toFixed(1) + ' KB';
  }
  function restoreFromFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var p = JSON.parse(reader.result);
        if (!p || !Array.isArray(p.customers) || !Array.isArray(p.contracts)) throw new Error('bad');
        if (!confirm('백업 파일의 고객 ' + p.customers.length + '명 · 계약 ' + p.contracts.length + '건으로 현재 데이터를 덮어씁니다. 계속할까요?')) return;
        state.customers = p.customers; state.contracts = p.contracts;
        state.sent = Array.isArray(p.sent) ? p.sent : [];
        state.docsSaved = Array.isArray(p.docsSaved) ? p.docsSaved : [];
        if (p.docDraft) state.docDraft = p.docDraft;
        saveState(); renderAll();
        if (state.docDraft) { applyDocData(state.docDraft); renderDocs(); }
        toast('복원 완료: 고객 ' + state.customers.length + '명 · 계약 ' + state.contracts.length + '건');
      } catch (err) { toast('백업 파일을 읽지 못했습니다. 이 앱에서 내려받은 JSON인지 확인해 주세요.'); }
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ================= ABOUT ================= */
  function renderAbout() {
    var ht = $('#howtoList');
    if (ht) ht.innerHTML = BD.HOWTO.map(function (x) { return '<li><b>' + esc(x.t) + '</b> — ' + esc(x.d) + '</li>'; }).join('');
    var au = $('#audienceList');
    if (au) au.innerHTML = BD.AUDIENCE.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');

    var bt = $('#benchTable');
    if (bt) {
      bt.innerHTML = '<thead><tr><th>#</th><th>유형</th><th>지역</th><th>핵심 기능</th><th>가격 모델 (공개 기준)</th><th>강점</th><th>한계</th><th>이 도구가 가져온 것</th></tr></thead><tbody>' +
        BD.BENCHMARKS.map(function (b, i) {
          return '<tr><td>' + (i + 1) + '</td><td><b><span class="bench-dot"></span>' + esc(b.name) + '</b></td><td>' + esc(b.region) + '</td><td>' + esc(b.focus) + '</td><td>' + esc(b.price) + '</td><td>' + esc(b.strength) + '</td><td>' + esc(b.limit) + '</td><td>' + esc(b.ours) + '</td></tr>';
        }).join('') + '</tbody>';
      var bc = $('#benchCount'); if (bc) bc.textContent = BD.BENCHMARKS.length + '개 유형';
    }

    var vl = $('#verifyList');
    if (vl) vl.innerHTML = BD.VERIFY.map(function (v) {
      return '<li><b>' + esc(v.k) + ' <span class="chip ' + (v.tag === '일치' ? 'chip-teal' : v.tag === '보정' || v.tag === '일부 보완' ? 'chip-amber' : 'chip-gray') + '" style="font-size:.62rem;padding:1px 6px">' + esc(v.tag) + '</span></b>' + esc(v.v) + '</li>';
    }).join('');

    var fl = $('#faqList');
    if (fl) fl.innerHTML = BD.FAQ.map(function (f, i) {
      return '<details class="faq-item"' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.q) + '</summary><div class="faq-a">' + esc(f.a) + '</div></details>';
    }).join('');

    var sl = $('#sourceList');
    if (sl) sl.innerHTML = BD.SOURCES.map(function (s) {
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a></li>';
    }).join('');
  }

  /* ================= INIT ================= */
  function renderAll() {
    renderHome(); renderCrm(); renderAlertCustomers(); renderAlertTemplates(); renderSentLog(); renderSavedDocs(); renderStats(); renderSim();
  }

  function init() {
    loadState();

    // options
    fillSelect($('#c-role'), BD.ROLES, '구분 선택');
    $('#c-role').innerHTML = BD.ROLES.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('');
    fillSelect($('#c-deal'), BD.DEAL_TYPES, '거래 유형');
    $('#c-deal').innerHTML = BD.DEAL_TYPES.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('');
    $('#c-stage').innerHTML = BD.STAGES.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('');
    fillSelect($('#c-filter-role'), BD.ROLES, '구분 전체');
    fillSelect($('#c-filter-stage'), BD.STAGES, '단계 전체');
    $('#d-type').innerHTML = BD.DOC_TYPES.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.label) + '</option>'; }).join('');

    buildSpecials();
    renderAlertTemplates();

    // docs defaults
    var hadDraft = false;
    if (state.docDraft) {
      try { applyDocData(state.docDraft); hadDraft = true; } catch (e) {}
    }
    if (!hadDraft) {
      fillDefaultDates();
      $('#d-type').value = 'apt-monthly';
      $('#d-address').value = '경상북도 포항시 북구 흥해읍 초곡리 000-0 아파트 101동 1203호';
      $('#d-area').value = '84.97'; $('#d-area2').value = '110.2'; $('#d-floor').value = '12층 / 공동주택(아파트)';
      $('#d-landlord').value = '홍길동'; $('#d-tenant').value = '김철수';
      $('#d-deposit').value = '2000'; $('#d-rent').value = '75'; $('#d-mgmt').value = '8'; $('#d-mgmt-items').value = '일반관리비·청소·공용수도·공용전기';
      $('#d-office').value = '○○공인중개사사무소'; $('#d-agent').value = '박공인'; $('#d-regno').value = '000-00-00000';
      defaultSpecialsFor(docType());
    }
    onTypeChangeSilent();

    // font
    var fl = 0; try { fl = Number(localStorage.getItem(K_FONT) || state.settings.font || 0); } catch (e) { fl = state.settings.font || 0; }
    applyFont(fl);

    // tab events
    $('#tabbar').addEventListener('click', function (e) {
      var b = e.target.closest('.tab'); if (!b) return;
      switchTab(b.getAttribute('data-tab'));
    });
    $('#tabbar').addEventListener('keydown', function (e) {
      var b = e.target.closest('.tab'); if (!b) return;
      var i = TABS.indexOf(b.getAttribute('data-tab'));
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); var n = TABS[(i + 1) % TABS.length]; switchTab(n); $('#tabbtn-' + n).focus(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); var p = TABS[(i - 1 + TABS.length) % TABS.length]; switchTab(p); $('#tabbtn-' + p).focus(); }
    });

    // global delegated clicks
    document.addEventListener('click', function (e) {
      var t = e.target;
      var gotoEl = t.closest('[data-goto]');
      if (gotoEl) {
        var tab = gotoEl.getAttribute('data-goto');
        switchTab(tab);
        if (gotoEl.getAttribute('data-action') === 'new-customer') { setTimeout(function () { openCustomerForm(null); }, 60); }
        var editId = gotoEl.getAttribute('data-edit');
        if (editId) { var c = findCustomer(editId); if (c) { setTimeout(function () { openCustomerForm(c); }, 60); } }
        var renewId = gotoEl.getAttribute('data-alert-renewal');
        if (renewId) {
          var k = state.contracts.filter(function (x) { return x.id === renewId; })[0];
          if (k) {
            setTimeout(function () {
              var cust = state.customers.filter(function (c) { return k.counterparty && c.name.indexOf(k.counterparty.split('(')[0]) !== -1; })[0];
              if (cust) $('#a-customer').value = cust.id;
              $('#a-name').value = cust ? cust.name : (k.counterparty || '').split('(')[0];
              $('#a-property').value = k.title;
              $('#a-budget').value = '보증금 ' + fmt(num(k.deposit)) + '만원' + (num(k.rent) > 0 ? ' / 월세 ' + fmt(num(k.rent)) + '만원' : '');
              $('#a-date').value = k.endDate || '';
              selectTpl('t11');
            }, 80);
          }
        }
        return;
      }
      var mv = t.closest('[data-move]');
      if (mv) { e.stopPropagation(); moveStage(mv.getAttribute('data-id'), Number(mv.getAttribute('data-move'))); return; }
      var del = t.closest('[data-del]');
      if (del) { deleteCustomer(del.getAttribute('data-del')); return; }
      var edit2 = t.closest('[data-edit]');
      if (edit2) {
        var c2 = findCustomer(edit2.getAttribute('data-edit')); if (c2) openCustomerForm(c2);
        return;
      }
      var tplBtn = t.closest('[data-tpl]');
      if (tplBtn) { selectTpl(tplBtn.getAttribute('data-tpl')); return; }
      var fs = t.closest('[data-fontset]');
      if (fs) { applyFont(fs.getAttribute('data-fontset')); saveState(); return; }
    });

    // CRM events
    $('#btnNewCustomer').addEventListener('click', function () { openCustomerForm(null); });
    $('#c-cancel').addEventListener('click', closeCustomerForm);
    $('#c-delete').addEventListener('click', function () { var id = $('#c-id').value; if (id) deleteCustomer(id); });
    $('#customerForm').addEventListener('submit', saveCustomer);
    $('#c-search').addEventListener('input', debounce(function (e) { crmFilter.q = e.target.value; renderCrm(); }, 120));
    $('#c-filter-role').addEventListener('change', function (e) { crmFilter.role = e.target.value; renderCrm(); });
    $('#c-filter-stage').addEventListener('change', function (e) { crmFilter.stage = e.target.value; renderCrm(); });
    $('#c-view-kanban').addEventListener('click', function () { crmView = 'kanban'; this.setAttribute('aria-pressed', 'true'); $('#c-view-list').setAttribute('aria-pressed', 'false'); renderCrm(); });
    $('#c-view-list').addEventListener('click', function () { crmView = 'list'; this.setAttribute('aria-pressed', 'true'); $('#c-view-kanban').setAttribute('aria-pressed', 'false'); renderCrm(); });
    $('#btnCsv').addEventListener('click', exportCsv);
    $('#crmBoard').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { var cardEl = e.target.closest('.kan-card'); if (cardEl) { e.preventDefault(); var c = findCustomer(cardEl.getAttribute('data-edit')); if (c) openCustomerForm(c); } }
    });

    // docs events
    $('#d-type').addEventListener('change', onTypeChange);
    var docForm = $('#docForm');
    docForm.addEventListener('input', function (e) {
      if (e.target.id === 'd-type') return;
      scheduleDocRender();
    });
    docForm.addEventListener('change', function (e) { if (e.target.id !== 'd-type') scheduleDocRender(); });
    $('#d-generate').addEventListener('click', function () { renderDocs(); toast('초안을 새로 만들었습니다'); });
    $('#d-save').addEventListener('click', saveDocDraft);
    $('#d-toContract').addEventListener('click', toContract);
    $$('.doc-tab').forEach(function (b) { b.addEventListener('click', function () { setDocView(b.getAttribute('data-docview')); }); });
    $('#d-copy').addEventListener('click', function () {
      var el = $('.doc-view.is-active');
      var txt = el ? el.innerText.replace(/\n{3,}/g, '\n\n').trim() : '';
      copyText(txt, '현재 문서 초안을 복사했습니다');
    });
    $('#d-print').addEventListener('click', function () { window.print(); });
    $('#d-load').addEventListener('click', function () {
      var id = $('#d-saved').value; if (!id) { toast('불러올 초안을 선택해 주세요'); return; }
      var it = (state.docsSaved || []).filter(function (s) { return s.id === id; })[0];
      if (!it) return;
      applyDocData(it.data); renderDocs(); toast('초안을 불러왔습니다');
    });
    $('#d-del-saved').addEventListener('click', function () {
      var id = $('#d-saved').value; if (!id) { toast('삭제할 초안을 선택해 주세요'); return; }
      if (!confirm('저장한 초안을 삭제할까요?')) return;
      state.docsSaved = state.docsSaved.filter(function (s) { return s.id !== id; });
      saveState(); renderSavedDocs(); toast('삭제했습니다');
    });

    // alerts events
    $('#a-customer').addEventListener('change', function () {
      var c = findCustomer(this.value);
      if (c) {
        $('#a-name').value = c.name || '';
        $('#a-region').value = c.region || '';
        $('#a-budget').value = c.budget || '';
        $('#a-condition').value = c.memo || '';
      }
      applyTemplate();
    });
    $('#a-apply').addEventListener('click', function () { applyTemplate(); toast('문구에 채웠습니다'); });
    $('#a-reset').addEventListener('click', function () {
      ['a-name', 'a-office', 'a-region', 'a-budget', 'a-property', 'a-date', 'a-time', 'a-place', 'a-condition'].forEach(function (id) { $('#' + id).value = ''; });
      $('#a-customer').value = '';
    });
    ['a-name', 'a-office', 'a-region', 'a-budget', 'a-condition', 'a-property', 'a-date', 'a-time', 'a-place'].forEach(function (id) {
      $('#' + id).addEventListener('input', debounce(applyTemplate, 160));
      $('#' + id).addEventListener('change', debounce(applyTemplate, 60));
    });
    $('#a-output').addEventListener('input', updateMsgLen);
    $('#a-copy').addEventListener('click', function () { copyText($('#a-output').value, '문구를 복사했습니다 — 문자·카톡에 붙여넣어 보내세요'); });
    $('#a-sent').addEventListener('click', saveSent);

    // tools events
    $('#t-backup').addEventListener('click', function () {
      var payload = { app: 'broker-desk-1st', version: 1, exportedAt: new Date().toISOString(), customers: state.customers, contracts: state.contracts, sent: state.sent, docsSaved: state.docsSaved, docDraft: state.docDraft };
      download('broker-desk-1st-backup-' + todayStr() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
      toast('백업 파일을 내려받았습니다');
    });
    $('#t-restore').addEventListener('click', function () { $('#t-restore-file').click(); });
    $('#t-restore-file').addEventListener('change', function () { restoreFromFile(this.files && this.files[0]); this.value = ''; });
    $('#t-sample').addEventListener('click', function () {
      if (!confirm('샘플 고객 6명·계약 4건으로 다시 채울까요? 현재 데이터는 사라집니다.')) return;
      var s = defaultState(); state.customers = s.customers; state.contracts = s.contracts; state.sent = []; state.docsSaved = [];
      saveState(); renderAll(); toast('샘플 데이터를 다시 불러왔습니다');
    });
    $('#t-clear').addEventListener('click', function () {
      if (!confirm('모든 고객·계약·발송 기록을 비울까요? 되돌릴 수 없습니다.')) return;
      state.customers = []; state.contracts = []; state.sent = [];
      saveState(); renderAll(); toast('비웠습니다. 이제 내 고객만 추가하세요');
    });
    ['sim-price', 'sim-count', 'sim-churn', 'sim-cost', 'sim-fixed'].forEach(function (id) { $('#' + id).addEventListener('input', renderSim); $('#' + id).addEventListener('change', renderSim); });
    $('#fontToggle').addEventListener('click', cycleFont);

    // keyboard
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
      if (!e.altKey) return;
      var m = /^Digit([1-6])$/.exec(e.code || '');
      if (m) { e.preventDefault(); switchTab(TABS[Number(m[1]) - 1]); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); switchTab(TABS[(TABS.indexOf(currentTab) + 1) % TABS.length]); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); switchTab(TABS[(TABS.indexOf(currentTab) - 1 + TABS.length) % TABS.length]); }
    });

    renderAbout();
    renderAll();
    renderDocs();
    selectTpl('t01');
    setDocView('contract');
    switchTab('home', { silent: true });
  }

  // on type change without resetting checked specials unnecessarily (initial)
  function onTypeChangeSilent() {
    var t = docType();
    var rentEl = $('#d-rent');
    if (t.lease === 'jeonse') { rentEl.disabled = true; rentEl.placeholder = '전세는 0'; } else { rentEl.disabled = false; rentEl.placeholder = '예: 75'; }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
