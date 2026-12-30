/* 중개데스크 1번지 (Broker Desk 1st) v1.2 — 앱 로직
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
          state = p; ensureV11(); return;
        }
      }
    } catch (e) {}
    state = defaultState();
    ensureV11();
    saveState();
  }
  function saveState() {
    try { localStorage.setItem(K_STATE, JSON.stringify(state)); }
    catch (e) { toast('저장 공간이 부족해 저장하지 못했습니다.'); }
  }

  /* ---------------- tabs ---------------- */
  var TABS = ['home', 'crm', 'docs', 'alerts', 'score', 'tools', 'notes', 'repair', 'actiondesk', 'sales', 'about'];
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
    if (name === 'score') renderScore();
    if (name === 'notes') renderNotes();
    if (name === 'repair') renderRepair();
    if (name === 'actiondesk' && window.BDActionDesk && window.BDActionDesk.render) { try { window.BDActionDesk.render(); } catch (e) {} }
    if (name === 'sales' && window.BDSalesDesk && window.BDSalesDesk.render) { try { window.BDSalesDesk.render(); } catch (e) {} }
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

  /* ====================================================================== */
  /*   v1.1 신규 2탭 — 수임 점수·견적(7-4·14-5) / 상담·서류 보드(20-1·33-5·39-1) */
  /*   100% 로컬 저장 · 외부 전송 0건 · 자동 발송 0건                          */
  /* ====================================================================== */
  var BX_SIGNALS = [
    { id: 'urgent', label: '급한 일정(이번 주 이사·입주)', pts: 10 },
    { id: 'budget', label: '예산·자금 확정', pts: 6 },
    { id: 'loan', label: '대출·보증보험 가능 확인', pts: 6 },
    { id: 'visit', label: '임장·방문 상담 완료', pts: 8 },
    { id: 'deposit', label: '계약금 준비 완료', pts: 10 }
  ];
  var BX_DOC_PRESETS = ['등기사항증명서', '건축물대장', '토지대장', '신분증', '인감증명서·본인서명사실확인서', '주민등록등본', '가족관계증명서', '소득·재직 증빙', '중개대상물 확인·설명서', '계약서 사본', '확정일자', '임대차 신고서', '전세보증보험 가입 서류', '관리비·공과금 정산서', '기타 서류'];

  function bxTodayStr() { return todayStr(); }
  function bxNowLocal() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function bxEscAttr(s) { return esc(String(s == null ? '' : s)); }

  function ensureV11() {
    if (!state.v11 || typeof state.v11 !== 'object') state.v11 = {};
    var v = state.v11;
    if (!v.signals) v.signals = {};
    if (!v.dl) v.dl = { custId: '', kind: 'housing', deal: 'lease', deposit: '', rent: '', price: '', feeRate: '', quote: '', specials: {}, specialsText: '', result: null, jobs: [] };
    if (!v.dl.jobs) v.dl.jobs = [];
    if (!v.logs) v.logs = [];
    if (!v.voice) v.voice = { text: '', memo: '', schedule: '', sms: '', parsed: null, events: [] };
    if (!v.docs) v.docs = [];
    return v;
  }

  /* ---------------- 7-4 구매 신호 점수 ---------------- */
  function bxScoreOf(c) {
    var v = ensureV11();
    var sig = v.signals[c.id] || {};
    var pts = 0; var reasons = [];
    var stagePts = { '계약준비': 25, '조건협의': 20, '임장예정': 15, '신규문의': 8, '계약완료': 3, '장기보류': 0 };
    var sp = stagePts[c.stage] != null ? stagePts[c.stage] : 5;
    if (sp) { pts += sp; reasons.push('단계 ' + c.stage + ' +' + sp); }
    var nd = diffDays(c.nextDate);
    if (nd !== null) {
      if (nd < 0 && nd >= -30) { pts += 15; reasons.push('약속일 ' + (-nd) + '일 경과 +15'); }
      else if (nd <= 3) { pts += 14; reasons.push('약속 D-' + nd + ' +14'); }
      else if (nd <= 7) { pts += 6; reasons.push('약속 D-' + nd + ' +6'); }
    }
    if (c.budget) { pts += 8; reasons.push('예산 입력 +8'); }
    if (c.area) { pts += 4; reasons.push('면적 조건 입력 +4'); }
    if (c.memo) { pts += 4; reasons.push('메모 있음 +4'); }
    var upd = c.updatedAt ? Math.floor((Date.now() - c.updatedAt) / 86400000) : null;
    if (upd !== null) {
      if (upd <= 1) { pts += 10; reasons.push('최근 1일 내 갱신 +10'); }
      else if (upd <= 7) { pts += 6; reasons.push('7일 내 갱신 +6'); }
      else if (upd <= 30) { pts += 3; reasons.push('30일 내 갱신 +3'); }
    }
    if (/매수|임차/.test(c.role || '')) { pts += 3; reasons.push('수요자(매수·임차) +3'); }
    BX_SIGNALS.forEach(function (sg) { if (sig[sg.id]) { pts += sg.pts; reasons.push(sg.label + ' +' + sg.pts); } });
    pts = Math.min(100, pts);
    var grade = pts >= 80 ? '핫' : (pts >= 60 ? '높음' : (pts >= 40 ? '보통' : '낮음'));
    return { score: pts, grade: grade, reasons: reasons, signals: sig };
  }
  function bxRanked() {
    return (state.customers || []).map(function (c) { return { c: c, s: bxScoreOf(c) }; })
      .sort(function (a, b) { return b.s.score - a.s.score || (diffDays(a.c.nextDate) || 9999) - (diffDays(b.c.nextDate) || 9999); });
  }
  function bxSignalMsg(c, s) {
    var office = '공인중개사사무소';
    var nm = c.name || '고객';
    var base = ' 말씀하신 ' + (c.budget ? c.budget + ' 조건' : '조건') + (c.region ? ' (' + c.region + ')' : '') + ' 기준으로 ';
    if (c.stage === '신규문의') return nm + '님 안녕하세요, ' + office + '입니다. 문의 주셔서 감사합니다. ' + base + '매물을 찾아두고 있습니다. 예산·지역·입주 시기만 한 번 더 확인해 주시면 바로 정리해 드리겠습니다.';
    if (c.stage === '임장예정') return nm + '님 안녕하세요, ' + office + '입니다. ' + base + '임장 일정을 다시 한 번 확인드립니다. 편하신 시간을 알려주시면 동선에 맞춰 정리해 드리겠습니다.';
    if (c.stage === '조건협의') return nm + '님 안녕하세요, ' + office + '입니다. ' + base + '조건 조율 가능성이 있어 연락드립니다. 말씀하신 선호 조건을 기준으로 다시 확인해 보겠습니다.';
    if (c.stage === '계약준비') return nm + '님 안녕하세요, ' + office + '입니다. ' + base + '계약 준비를 도와드리겠습니다. 계약일까지 신분증·도장(서명)·계약금 입금 계좌를 미리 확인해 주세요.';
    if (c.stage === '계약완료') return nm + '님 안녕하세요, ' + office + '입니다. 입주 후 불편한 점은 없으신지 궁금해서 연락드렸습니다. 도움이 필요하신 부분이 있으면 편하게 말씀해 주세요.';
    return nm + '님 안녕하세요, ' + office + '입니다. ' + base + '최근 시세가 조금씩 움직이고 있어 다시 정리해 드릴까 해서 연락드렸습니다. 지금도 알아보고 계실까요?';
  }
  function bxGradeChip(s) {
    var cls = s.grade === '핫' ? 'bad' : (s.grade === '높음' ? 'warn' : (s.grade === '보통' ? '' : 'ok'));
    return '<span class="bx-tag ' + cls + '">' + esc(s.grade) + '</span>';
  }

  function renderScore() {
    var v = ensureV11();
    var rank = bxRanked();
    var rl = $('#bxRankList');
    if (rl) {
      rl.innerHTML = rank.length ? rank.map(function (x, i) {
        var on = v.dl.custId === x.c.id;
        return '<div class="bx-item ' + (x.s.grade === '핫' ? 'is-hot' : (on ? 'is-ok' : '')) + '">' +
          '<div class="bx-score"><span class="bx-rank">' + (i + 1) + '</span>' +
          '<div style="min-width:0;flex:1"><b>' + esc(x.c.name) + '</b> <span class="tiny dim">' + esc(x.c.role || '') + ' · ' + esc(x.c.deal || '') + ' · ' + esc(x.c.stage || '') + '</span>' +
          '<div class="bx-bar" style="margin-top:5px"><i style="width:' + x.s.score + '%"></i></div></div>' +
          '<div style="text-align:right;flex:none"><b style="font-size:1.15rem">' + x.s.score + '</b><span class="tiny dim">점</span> ' + bxGradeChip(x.s) + '</div></div>' +
          '<div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap"><span class="tiny dim">' + esc((x.s.reasons || []).slice(0, 3).join(' · ')) + '</span>' +
          '<span style="flex:1"></span><button class="btn btn-sm btn-soft" type="button" data-bx-pick="' + bxEscAttr(x.c.id) + '">' + (on ? '선택됨' : '신호·메시지 보기') + '</button></div></div>';
      }).join('') : emptyBox('고객을 먼저 추가하세요. 고객을 추가하면 구매 신호 점수와 우선순위가 자동으로 계산됩니다.');
    }
    var det = $('#bxCustDetail');
    if (det) {
      var cur = v.dl.custId ? findCustomer(v.dl.custId) : null;
      if (!cur) det.innerHTML = '<p class="small muted" style="margin:0">왼쪽에서 고객을 선택하면 신호 체크와 맞춤 메시지 초안이 여기에 나옵니다.</p>';
      else {
        var s = bxScoreOf(cur);
        det.innerHTML = '<div class="bx-item ' + (s.grade === '핫' ? 'is-hot' : '') + '"><div class="bx-score"><div style="flex:1"><b>' + esc(cur.name) + '</b><div class="tiny dim">' + esc(cur.role || '') + ' · ' + esc(cur.deal || '') + ' · ' + esc(cur.stage || '') + (cur.nextDate ? ' · 다음 약속 ' + esc(cur.nextDate) : '') + '</div></div><div><b style="font-size:1.5rem">' + s.score + '</b><span class="tiny dim">/100</span></div></div>' +
          '<div class="bx-bar" style="margin-top:6px"><i style="width:' + s.score + '%"></i></div>' +
          '<div class="tiny dim" style="margin-top:6px">계산 근거: ' + esc(s.reasons.join(' · ') || '기본 신호 없음') + '</div></div>' +
          '<h4 style="margin:12px 0 6px">추가 구매 신호 체크</h4><div class="bx-checks">' +
          BX_SIGNALS.map(function (sg) { return '<label class="bx-chk"><input type="checkbox" data-bx-signal="' + bxEscAttr(cur.id + '|' + sg.id) + '"' + (s.signals && s.signals[sg.id] ? ' checked' : '') + '><span>' + esc(sg.label) + ' <b>+' + sg.pts + '</b></span></label>'; }).join('') + '</div>' +
          '<h4 style="margin:12px 0 6px">맞춤 메시지 초안 <span class="tiny dim">(자동 발송 아님 · 복사 후 직접 발송)</span></h4>' +
          '<div class="bx-out" id="bxSignalMsg">' + esc(bxSignalMsg(cur, s)) + '</div>' +
          '<div class="toolbar" style="margin-top:8px"><button class="btn btn-sm btn-primary" type="button" id="bxSignalCopy">메시지 복사</button><button class="btn btn-sm" type="button" id="bxSignalWork">이 고객으로 견적 워크벤치 열기 →</button></div>';
      }
    }
    // 14-5 select
    var dsel = $('#bxDlCust');
    if (dsel) {
      var curId = v.dl.custId || '';
      dsel.innerHTML = '<option value="">— 고객 선택 —</option>' + (state.customers || []).map(function (c) { return '<option value="' + bxEscAttr(c.id) + '">' + esc(c.name + ' · ' + (c.role || '') + ' · ' + (c.stage || '')) + '</option>'; }).join('');
      dsel.value = curId;
    }
    var ksel = $('#bxDlKind'); if (ksel) ksel.value = v.dl.kind || 'housing';
    var ddeal = $('#bxDlDeal'); if (ddeal) ddeal.value = v.dl.deal || 'lease';
    ['bxDlDeposit:deposit', 'bxDlRent:rent', 'bxDlPrice:price', 'bxDlFeeRate:feeRate'].forEach(function (pair) {
      var p = pair.split(':'); var el = $('#' + p[0]); if (el && document.activeElement !== el) el.value = v.dl[p[1]] == null ? '' : v.dl[p[1]];
    });
    var spBox = $('#bxDlSpecials');
    if (spBox) {
      var scope = (v.dl.kind === 'housing' || v.dl.kind === 'officetel') ? 'res' : 'store';
      var list = BD.SPECIALS.filter(function (s) { return s.scope === 'all' || s.scope === scope; });
      spBox.innerHTML = list.map(function (s) { return '<label class="bx-chk"><input type="checkbox" data-bx-special="' + bxEscAttr(s.id) + '"' + (v.dl.specials[s.id] ? ' checked' : '') + '><span>' + esc(s.label) + ' <span class="tiny dim">(' + esc(s.scope === 'all' ? '공통' : (s.scope === 'res' ? '주택' : '상가')) + ')</span></span></label>'; }).join('');
    }
    var dr = $('#bxDlResult');
    if (dr) {
      if (!v.dl.result) dr.innerHTML = '<p class="small muted" style="margin:0">고객·거래금액을 넣고 [수임 점수·견적 계산]을 누르면 결과가 여기에 표시됩니다.</p>';
      else {
        var R = v.dl.result;
        dr.innerHTML = '<div class="grid g-3">' +
          '<div class="bx-item"><div class="tiny dim">수임 점수</div><div class="bx-score"><b>' + R.score + '</b><span class="tiny dim">/100</span> ' + bxGradeChip({ grade: R.grade }) + '</div><div class="bx-tag ' + (R.recommend === '우선 수임' ? 'ok' : (R.recommend === '보류' ? 'bad' : 'warn')) + '" style="margin-top:6px">' + esc(R.recommend) + '</div></div>' +
          '<div class="bx-item"><div class="tiny dim">중개보수 상한 참고</div><b style="font-size:1.15rem">' + R.fee.toLocaleString('ko-KR') + '만원</b><div class="tiny dim">상한요율 ' + R.rate + '% · ' + esc(R.formula) + '</div></div>' +
          '<div class="bx-item"><div class="tiny dim">견적 합계(VAT 별도)</div><b style="font-size:1.15rem">' + R.fee.toLocaleString('ko-KR') + '만원 + VAT ' + Math.round(R.fee * 0.1).toLocaleString('ko-KR') + '만원</b><div class="tiny dim">' + esc(R.note) + '</div></div></div>' +
          '<h4 style="margin:12px 0 6px">견적 초안</h4><div class="bx-out" id="bxQuoteOut">' + esc(v.dl.quote) + '</div>';
      }
    }
    var jb = $('#bxDlJobs');
    if (jb) {
      jb.innerHTML = (v.dl.jobs || []).length ? v.dl.jobs.map(function (j) {
        var dd = ddayInfo(j.due);
        return '<div class="bx-item ' + (j.done ? 'is-ok' : (dd && dd.n <= 3 ? 'is-warn' : '')) + '">' +
          '<div class="row-between" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>' + esc(j.name) + '</b><span class="bx-tag ' + (j.done ? 'ok' : '') + '">' + (j.done ? '정산 완료' : '수임 · 정산 대기') + '</span>' +
          (dd ? '<span class="dday ' + dd.cls + '"><span>' + dd.main + '</span><small>' + esc(fmtDateShort(j.due)) + '</small></span>' : '<span class="bx-tag warn">정산일 미정</span>') + '</div>' +
          '<div class="tiny dim" style="margin-top:4px">' + esc(j.desc) + ' · 중개보수 ' + j.fee.toLocaleString('ko-KR') + '만원(VAT 별도) · 특약 ' + (j.specials || []).length + '개</div>' +
          '<div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap"><input type="date" data-bx-jobdue="' + bxEscAttr(j.id) + '" value="' + bxEscAttr(j.due || '') + '" aria-label="정산 예정일" style="width:auto">' +
          '<button class="btn btn-xs" type="button" data-bx-jobdone="' + bxEscAttr(j.id) + '">' + (j.done ? '완료 취소' : '정산 완료') + '</button>' +
          '<button class="btn btn-xs" type="button" data-bx-jobcopy="' + bxEscAttr(j.id) + '">견적 복사</button>' +
          '<button class="btn btn-xs btn-danger" type="button" data-bx-jobdel="' + bxEscAttr(j.id) + '">삭제</button></div></div>';
      }).join('') : emptyBox('저장된 수임 건이 없습니다. 위에서 계산한 뒤 [수임 건으로 저장]을 누르세요.');
    }
  }

  function bxComputeQuote() {
    var v = ensureV11();
    var d = v.dl;
    var kind = d.kind || 'housing'; var deal = d.deal || 'lease';
    var dep = Number(d.deposit) || 0; var rent = Number(d.rent) || 0; var price = Number(d.price) || 0;
    var res;
    if (deal === 'sale') res = BD.calcFee({ kind: kind, lease: 'sale', deposit: price, rent: 0, transaction: 'sale' });
    else res = BD.calcFee({ kind: kind, lease: 'lease', deposit: dep, rent: rent, transaction: 'lease' });
    var cust = d.custId ? findCustomer(d.custId) : null;
    var s = cust ? bxScoreOf(cust) : null;
    var rec = s ? (s.score >= 70 ? '우선 수임' : (s.score >= 45 ? '조건 확인 후 수임' : '보류')) : '고객 미선택';
    var feeRate = Number(d.feeRate);
    var fee = res.fee;
    var over = false;
    if (isFinite(feeRate) && feeRate > 0) {
      var custom = Math.round(res.value * feeRate / 100 * 10) / 10;
      if (feeRate > res.rate + 1e-9) over = true;
      fee = custom;
    }
    var vat = Math.round(fee * 0.1 * 10) / 10;
    var kindName = kind === 'housing' ? '주택' : (kind === 'officetel' ? '오피스텔' : '상가·토지 등');
    var dealName = deal === 'sale' ? '매매·교환' : '임대차';
    var spec = BD.SPECIALS.filter(function (x) { return (x.scope === 'all' || x.scope === ((kind === 'housing' || kind === 'officetel') ? 'res' : 'store')) && d.specials[x.id]; });
    var lines = [];
    lines.push('[수임 견적 초안 · ' + bxTodayStr() + ']');
    lines.push('· 고객: ' + (cust ? cust.name + ' (' + (cust.role || '') + ' · ' + (cust.stage || '') + ')' : '미선택'));
    lines.push('· 사건: ' + kindName + ' ' + dealName + (deal === 'sale' ? ' / 매매가 ' + price.toLocaleString('ko-KR') + '만원' : ' / 보증금 ' + dep.toLocaleString('ko-KR') + '만원' + (rent ? ' · 월세 ' + rent.toLocaleString('ko-KR') + '만원' : ' · 전세')));
    lines.push('· 거래금액 산정: ' + res.formula);
    lines.push('· 중개보수: ' + fee.toLocaleString('ko-KR') + '만원 + VAT ' + vat.toLocaleString('ko-KR') + '만원 (상한요율 ' + res.rate + '%, ' + res.note + ')');
    if (isFinite(feeRate) && feeRate > 0) lines.push('· 입력 보수율 ' + feeRate + '% ' + (over ? '→ 법정 상한요율(' + res.rate + '%) 초과! 상한 이하로 조정하세요.' : '→ 상한 이하 정상'));
    lines.push('· 별도 비용: 법무사·등기·대출 대행·이사 등은 고객이 직접 선택하며 이 견적에 포함되지 않습니다.');
    lines.push('· 중개대상물 확인·설명서 교부 및 설명은 중개보수에 포함됩니다.');
    lines.push('· 견적 유효기간: 7일 (이후 시세·요율 변동 시 재산정)');
    lines.push('· 수임 판단: ' + (s ? ('구매 신호 ' + s.score + '점(' + s.grade + ') → ' + rec) : '고객을 선택하면 수임 점수가 함께 표시됩니다'));
    lines.push('※ 참고용 견적이며 최종 중개보수는 계약 전 서면 합의로 정합니다. 일반 안내이며 법률·세무 자문이 아닙니다.');
    d.quote = lines.join('\n');
    d.specialsText = spec.length ? ('[특약 초안 — ' + kindName + ' ' + dealName + ']\n' + spec.map(function (x, i) { return (i + 1) + '. (' + x.label + ') ' + x.text; }).join('\n') + '\n\n※ 참고용 초안입니다. 최종 문구는 당사자 합의와 전문가 확인으로 정하세요.') : '[특약 초안]\n선택한 특약 항목이 없습니다. 위에서 특약을 체크하세요.';
    d.result = { score: s ? s.score : 0, grade: s ? s.grade : '-', recommend: rec, fee: fee, rate: res.rate, formula: res.formula, note: res.note, over: over, value: res.value };
    saveState();
    return { result: d.result, quote: d.quote, specialsText: d.specialsText, spec: spec, res: res };
  }

  /* ---------------- 20-1 상담 기록 ---------------- */
  function bxExtract(raw) {
    var t = String(raw || '');
    var tags = [];
    var amounts = t.match(/(보증금|월세|매매가|가격|예산)\s*[:：]?\s*([0-9,]+\s*(억|천|만)?\s*(원|만원)?)/g);
    if (amounts) amounts.forEach(function (a) { if (tags.indexOf(a) < 0) tags.push(a); });
    var dates = [];
    var re = /(오늘|내일|모레|이번\s*주\s*[월화수목금토일]요일|[월화수목금토일]요일|\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\/\d{1,2})/g;
    var m; while ((m = re.exec(t)) !== null) { if (dates.indexOf(m[1]) < 0) dates.push(m[1]); }
    var kws = ['임장', '계약', '갱신', '만기', '대출', '주차', '관리비', '수리', '입주', '전입', '확정일자', '잔금', '가계약', '보증금', '월세'];
    var found = kws.filter(function (k) { return t.indexOf(k) >= 0; });
    var times = t.match(/(오전|오후)?\s*\d{1,2}\s*시(\s*\d{1,2}\s*분)?/g);
    if (times) times.forEach(function (x) { if (tags.indexOf(x) < 0) tags.push(x); });
    return { tags: tags, dates: dates, keywords: found };
  }
  function bxMissingItems() {
    var v = ensureV11();
    var out = [];
    (v.logs || []).forEach(function (l) {
      if (l.nextDate) {
        var n = diffDays(l.nextDate);
        if (n !== null && n < 0 && n >= -60) out.push({ type: '상담 약속 경과', title: (l.custName || '고객') + ' · ' + (l.next || '후속 연락'), due: l.nextDate, n: n, hint: '상담 원문: ' + String(l.raw || '').slice(0, 40) });
      } else {
        var atDay = String(l.at || l.createdAt || '').slice(0, 10);
        var an = diffDays(atDay);
        if (an !== null && an >= -7) out.push({ type: '다음 약속 미입력', title: (l.custName || '고객') + ' · ' + (l.channel || '상담') + ' 기록', due: atDay, n: an, hint: '상담 후 다음 할 일·약속일을 정해 두세요' });
      }
    });
    (state.contracts || []).forEach(function (k) {
      var n = diffDays(k.endDate);
      if (n !== null && n >= -30 && n <= 90) out.push({ type: '계약 만기·갱신', title: k.title + ' (' + (k.counterparty || '') + ')', due: k.endDate, n: n, hint: '만기 전 갱신 의사 확인·안내 필요' });
    });
    (state.customers || []).forEach(function (c) {
      var n = diffDays(c.nextDate);
      if (n !== null && n < 0 && n >= -60 && c.stage !== '장기보류') out.push({ type: '고객 팔로업 지남', title: c.name + ' · ' + (c.stage || ''), due: c.nextDate, n: n, hint: 'CRM 다음 약속일이 지났습니다' });
    });
    out.sort(function (a, b) { return a.n - b.n; });
    return out;
  }
  function renderNotes() {
    var v = ensureV11();
    // selects
    var lc = $('#bxLogCust');
    if (lc) { var cur = v.logCust || ''; lc.innerHTML = '<option value="">— 고객 선택 —</option>' + (state.customers || []).map(function (c) { return '<option value="' + bxEscAttr(c.id) + '">' + esc(c.name + ' · ' + (c.role || '') + ' · ' + (c.stage || '')) + '</option>'; }).join(''); lc.value = cur; }
    var at = $('#bxLogAt'); if (at && !at.value) at.value = bxNowLocal();
    var miss = bxMissingItems();
    var mc = $('#bxMissCount'); if (mc) mc.textContent = miss.length + '건';
    var ml = $('#bxMissList');
    if (ml) {
      ml.innerHTML = miss.length ? miss.map(function (x) {
        var dd = ddayInfo(x.due);
        return '<div class="bx-item ' + (x.n < 0 ? 'is-warn' : '') + '"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="bx-tag ' + (x.n < 0 ? 'bad' : 'warn') + '">' + esc(x.type) + '</span><b>' + esc(x.title) + '</b><span style="flex:1"></span>' + (dd ? '<span class="dday ' + dd.cls + '"><span>' + dd.main + '</span><small>' + esc(fmtDateShort(x.due)) + '</small></span>' : '') + '</div><div class="tiny dim" style="margin-top:4px">' + esc(x.hint || '') + '</div></div>';
      }).join('') : emptyBox('지금은 누락 위험이 없습니다. 상담 기록과 계약 만기·고객 약속일을 계속 쌓으면 여기에서 자동으로 점검합니다.');
    }
    var ll = $('#bxLogList');
    if (ll) {
      ll.innerHTML = (v.logs || []).length ? v.logs.slice().sort(function (a, b) { return String(b.at || b.createdAt).localeCompare(String(a.at || a.createdAt)); }).map(function (l) {
        var ex = l.extracted || { tags: [], dates: [], keywords: [] };
        var dd = ddayInfo(l.nextDate);
        return '<div class="bx-item"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="bx-tag">' + esc(l.channel || '상담') + '</span><b>' + esc(l.custName || '고객') + '</b><span class="tiny dim">' + esc(String(l.at || l.createdAt || '').slice(0, 16).replace('T', ' ')) + '</span><span style="flex:1"></span>' + (dd ? '<span class="dday ' + dd.cls + '"><span>' + dd.main + '</span><small>' + esc(fmtDateShort(l.nextDate)) + '</small></span>' : '<span class="bx-tag warn">다음 약속 없음</span>') + '</div>' +
          '<div class="bx-raw">' + esc(l.raw || '') + '</div>' +
          '<div class="tiny" style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap">' + (ex.keywords || []).map(function (k) { return '<span class="bx-tag">' + esc(k) + '</span>'; }).join('') + (ex.tags || []).map(function (k) { return '<span class="bx-tag ok">' + esc(k) + '</span>'; }).join('') + (ex.dates || []).map(function (k) { return '<span class="bx-tag warn">' + esc(k) + '</span>'; }).join('') + '</div>' +
          (l.next ? '<div class="tiny" style="margin-top:5px"><b>다음 할 일:</b> ' + esc(l.next) + (l.nextDate ? ' · ' + esc(l.nextDate) : '') + '</div>' : '') +
          '<div class="row" style="margin-top:6px;gap:6px"><button class="btn btn-xs" type="button" data-bx-logcust="' + bxEscAttr(l.custId || '') + '">고객 보기</button><button class="btn btn-xs btn-danger" type="button" data-bx-logdel="' + bxEscAttr(l.id) + '">삭제</button></div></div>';
      }).join('') : emptyBox('아직 상담 기록이 없습니다. 위에서 통화·메신저 내용을 원문 그대로 남겨 보세요.');
    }
    // voice
    var vt = $('#bxVoiceText'); if (vt && document.activeElement !== vt) vt.value = v.voice.text || '';
    var vm = $('#bxVoiceMemo'); if (vm) vm.textContent = v.voice.memo || '—';
    var vs = $('#bxVoiceSchedule'); if (vs) vs.textContent = v.voice.schedule || '—';
    var vsm = $('#bxVoiceSms'); if (vsm) vsm.textContent = v.voice.sms || '—';
    var ve = $('#bxVoiceEvents');
    if (ve) ve.innerHTML = (v.voice.events || []).length ? v.voice.events.map(function (ev) {
      var dd = ddayInfo(ev.date);
      return '<div class="bx-item"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="bx-tag ok">일정</span><b>' + esc(ev.title || '일정') + '</b><span class="tiny dim">' + esc(ev.date || '') + ' ' + esc(ev.time || '') + '</span><span style="flex:1"></span>' + (dd ? '<span class="dday ' + dd.cls + '"><span>' + dd.main + '</span><small>' + esc(fmtDateShort(ev.date)) + '</small></span>' : '') + '</div>' + (ev.memo ? '<div class="tiny dim" style="margin-top:4px">' + esc(ev.memo) + '</div>' : '') + '<div class="row" style="margin-top:6px;gap:6px"><button class="btn btn-xs" type="button" data-bx-evcopy="' + bxEscAttr(ev.id) + '">안내 문구 복사</button><button class="btn btn-xs btn-danger" type="button" data-bx-evdel="' + bxEscAttr(ev.id) + '">삭제</button></div></div>';
    }).join('') : emptyBox('저장한 일정이 없습니다. 음성 메모를 정리하고 [일정에 저장]을 누르세요.');
    // docs
    var dc = $('#bxDocCust');
    if (dc) { var dcur = v.docCust || ''; dc.innerHTML = '<option value="">— 고객 선택(선택) —</option>' + (state.customers || []).map(function (c) { return '<option value="' + bxEscAttr(c.id) + '">' + esc(c.name + ' · ' + (c.role || '')) + '</option>'; }).join(''); dc.value = dcur; }
    var dn = $('#bxDocName');
    if (dn && !dn.options.length) dn.innerHTML = BX_DOC_PRESETS.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('');
    var board = $('#bxDocBoard');
    if (board) {
      var docs = (v.docs || []).slice().sort(function (a, b) {
        if (a.target !== b.target) return String(a.target).localeCompare(String(b.target));
        return String(a.due || '9999').localeCompare(String(b.due || '9999'));
      });
      board.innerHTML = docs.length ? docs.map(function (d) {
        var dd = ddayInfo(d.due);
        var done = d.status === '수령 완료' || d.status === '제출 완료';
        return '<div class="bx-item ' + (done ? 'is-ok' : (dd && dd.n < 0 ? 'is-warn' : '')) + '"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="bx-tag ' + (d.dir === '보낼 서류' ? 'warn' : '') + '">' + esc(d.dir || '받을 서류') + '</span><b>' + esc(d.doc) + '</b><span class="tiny dim">' + esc(d.target || '대상 미지정') + '</span><span style="flex:1"></span>' + (dd ? '<span class="dday ' + dd.cls + '"><span>' + dd.main + '</span><small>' + esc(fmtDateShort(d.due)) + '</small></span>' : '<span class="bx-tag">기한 미정</span>') + '</div>' +
          (d.memo ? '<div class="tiny dim" style="margin-top:4px">' + esc(d.memo) + '</div>' : '') +
          '<div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap"><select data-bx-docstatus="' + bxEscAttr(d.id) + '" aria-label="서류 상태" style="width:auto">' + ['요청 전', '요청 완료', '수령 완료', '제출 완료'].map(function (s) { return '<option' + (d.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><button class="btn btn-xs btn-danger" type="button" data-bx-docdel="' + bxEscAttr(d.id) + '">삭제</button></div></div>';
      }).join('') : emptyBox('주고받을 서류를 추가하면 기한 D-Day와 진행 상태가 여기 보드에 모입니다.');
    }
    var ds = $('#bxDocStats');
    if (ds) {
      var all = v.docs || []; var open = all.filter(function (d) { return !(d.status === '수령 완료' || d.status === '제출 완료'); });
      var over = open.filter(function (d) { var n = diffDays(d.due); return n !== null && n < 0; });
      ds.textContent = '전체 ' + all.length + '건 · 미완료 ' + open.length + '건 · 기한 지남 ' + over.length + '건';
    }
  }

  /* ---------------- 33-5 음성 지시·메모 정리 ---------------- */
  function bxParseVoice(text) {
    var t = String(text || '').trim();
    var today = todayStr();
    var base = parseD(today) || new Date();
    var due = ''; var tm = '';
    var mm = t.match(/(오전|오후)?\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?/);
    if (mm) {
      var h = Number(mm[2]);
      if (mm[1] === '오후' && h < 12) h += 12;
      if (mm[1] === '오전' && h === 12) h = 0;
      tm = pad(h) + ':' + pad(Number(mm[3] || 0));
    }
    var wdMap = { '일': 0, '월': 1, '화': 2, '수': 3, '목': 4, '금': 5, '토': 6 };
    if (/오늘/.test(t)) due = today;
    else if (/내일/.test(t)) due = addDaysStr(today, 1);
    else if (/모레/.test(t)) due = addDaysStr(today, 2);
    else {
      var wd = t.match(/([월화수목금토일])요일/);
      var md = t.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
      if (md) {
        var y = base.getFullYear();
        due = y + '-' + pad(Number(md[1])) + '-' + pad(Number(md[2]));
        if (diffDays(due) < 0) due = (y + 1) + '-' + pad(Number(md[1])) + '-' + pad(Number(md[2]));
      } else if (wd) {
        var diff = (wdMap[wd[1]] - base.getDay() + 7) % 7; if (diff === 0) diff = 7;
        due = addDaysStr(today, diff);
      }
    }
    if (!due) due = addDaysStr(today, 1);
    var cust = null;
    (state.customers || []).forEach(function (c) {
      if (!c.name) return;
      var short = String(c.name).replace(/\(.*\)/g, '').trim();
      if (short && t.indexOf(short) >= 0) cust = c;
    });
    var titleBits = [];
    if (/임장/.test(t)) titleBits.push('임장');
    if (/계약/.test(t)) titleBits.push('계약');
    if (/상담/.test(t)) titleBits.push('상담');
    if (/전화/.test(t)) titleBits.push('전화');
    var title = (cust ? cust.name + ' ' : '') + (titleBits.length ? titleBits.join('·') : '약속');
    var place = '';
    var pm = t.match(/([가-힣A-Za-z0-9]+(?:아파트|빌라|오피스텔|상가|주택|원룸)[0-9A-Za-z동호\s]*)/);
    if (pm) place = pm[1].trim();
    var wants = [];
    if (/문자|안내|연락/.test(t)) wants.push('문자 안내');
    if (/준비물|계약금|신분증/.test(t)) wants.push('준비물 안내');
    if (/사진/.test(t)) wants.push('사진 발송');
    if (/예약|잡아/.test(t)) wants.push('일정 확정');
    var sentences = t.split(/[.。!?؟\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    return { text: t, date: due, time: tm, custId: cust ? cust.id : '', custName: cust ? cust.name : '', title: title, place: place, wants: wants, sentences: sentences };
  }
  function bxVoiceOutputs(p) {
    var dt = p.date + (p.time ? ' ' + p.time : '');
    var memo = '[상담 메모 정리]\n· 고객: ' + (p.custName || '(고객 미확인)') + '\n· 일정: ' + dt + (p.place ? '\n· 장소·물건: ' + p.place : '') + '\n· 요청: ' + (p.sentences.join(' / ') || p.text) + '\n· 할 일: ' + (p.wants.join(', ') || '일정 확인');
    var sched = '[일정 추출]\n· 일자: ' + p.date + (p.time ? '\n· 시간: ' + p.time : ' (시간 미지정)') + '\n· 제목: ' + p.title + (p.place ? '\n· 장소·물건: ' + p.place : '');
    var sms = p.custName ? (p.custName + '님 안녕하세요, ' + p.title.replace(p.custName + ' ', '') + ' 일정 안내드립니다.\n· 일시: ' + dt + (p.place ? '\n· 곳: ' + p.place : '') + '\n' + (p.wants.indexOf('준비물 안내') >= 0 ? '· 준비물: 신분증, 도장(서명), 계약금 입금 계좌 확인\n' : '') + '편하신 시간으로 회신 주시면 맞춰드리겠습니다.') : ('안녕하세요, ' + dt + ' 일정 안내드립니다. ' + (p.place ? p.place + ' ' : '') + '확인 부탁드립니다.');
    return { memo: memo, schedule: sched, sms: sms };
  }
  function bxBuildIcs(ev) {
    var d = String(ev.date || '').replace(/-/g, '');
    var tm = String(ev.time || '09:00').replace(':', '') + '00';
    var stamp = bxNowLocal().replace(/[-:T]/g, '') + '00';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BrokerDesk1st//KR//v1.1', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + ev.id + '@brokerdesk1st.local', 'DTSTAMP:' + stamp, 'DTSTART:' + d + 'T' + tm, 'DTEND:' + d + 'T' + tm, 'SUMMARY:' + String(ev.title || '일정').replace(/[,;\\]/g, ' '), 'DESCRIPTION:' + String(ev.memo || '').replace(/\n/g, '\\n').replace(/[,;]/g, ' '), 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }

  /* ---------------- render / bind ---------------- */
  function renderV11() {
    ensureV11();
    renderScore();
    renderNotes();
  }
  function bindNewTabs() {
    // subtabs + delegated clicks inside the two new panels
    document.addEventListener('click', function (e) {
      var sub = e.target.closest('.bx-subtab');
      if (sub) {
        var g = sub.getAttribute('data-bxgroup'); var s = sub.getAttribute('data-bxsub');
        $$('.bx-subtab[data-bxgroup="' + g + '"]').forEach(function (b) { b.classList.toggle('is-on', b === sub); });
        $$('.bx-panel[data-bxgroup="' + g + '"]').forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-bxsub') === s); });
        return;
      }
      var t = e.target.closest('button'); if (!t) return;
      var v = ensureV11();
      var pick = t.getAttribute('data-bx-pick');
      if (pick) { v.dl.custId = pick; saveState(); renderScore(); return; }
      if (t.id === 'bxSignalCopy') { var msgEl = $('#bxSignalMsg'); if (msgEl) copyText(msgEl.textContent, '맞춤 메시지를 복사했습니다'); return; }
      if (t.id === 'bxSignalWork') { var sb = $('.bx-subtab[data-bxgroup="score"][data-bxsub="work"]'); if (sb) sb.click(); return; }
      if (t.id === 'bxDlEval') { bxComputeQuote(); renderScore(); toast('수임 점수·견적을 계산했습니다'); return; }
      if (t.id === 'bxDlQuoteCopy') { if (v.dl.quote) copyText(v.dl.quote, '견적 초안을 복사했습니다'); else toast('먼저 [수임 점수·견적 계산]을 누르세요'); return; }
      if (t.id === 'bxDlSpecCopy') { if (v.dl.specialsText) copyText(v.dl.specialsText, '특약 초안을 복사했습니다'); else toast('먼저 [수임 점수·견적 계산]을 누르세요'); return; }
      if (t.id === 'bxDlSave') {
        if (!v.dl.result) { bxComputeQuote(); }
        var c = v.dl.custId ? findCustomer(v.dl.custId) : null;
        var job = { id: uid('J'), name: c ? c.name : '수임 건', custId: v.dl.custId || '', desc: (v.dl.kind === 'housing' ? '주택' : (v.dl.kind === 'officetel' ? '오피스텔' : '상가·토지')) + ' ' + (v.dl.deal === 'sale' ? '매매' : '임대차'), fee: v.dl.result.fee, quote: v.dl.quote, specials: BD.SPECIALS.filter(function (x) { return v.dl.specials[x.id]; }).map(function (x) { return x.label; }), due: '', done: false, createdAt: Date.now() };
        v.dl.jobs.unshift(job); saveState(); renderScore(); toast('수임 건으로 저장했습니다 — 정산 예정일을 넣어 주세요'); return;
      }
      var jd = t.getAttribute('data-bx-jobdone');
      if (jd) { v.dl.jobs.forEach(function (j) { if (j.id === jd) j.done = !j.done; }); saveState(); renderScore(); return; }
      var jc = t.getAttribute('data-bx-jobcopy');
      if (jc) { var jj = v.dl.jobs.filter(function (j) { return j.id === jc; })[0]; if (jj) copyText(jj.quote || '', '견적을 복사했습니다'); return; }
      var jx = t.getAttribute('data-bx-jobdel');
      if (jx) { v.dl.jobs = v.dl.jobs.filter(function (j) { return j.id !== jx; }); saveState(); renderScore(); return; }
      if (t.id === 'bxLogSample') { var raw = $('#bxLogRaw'); if (raw) raw.value = '전화 옴. 보증금 2천에 월세 70까지 생각 중, 3월 초 입주 희망. 다음 주 화요일 저녁 7시에 임장 가능하다고 함. 주차 1대 필요. 관리비 포함 내역 확인 요청.'; var nx = $('#bxLogNext'); if (nx) nx.value = '화요일 임장 일정 문자로 확인'; var nd = $('#bxLogNextDate'); if (nd) nd.value = addDaysStr(todayStr(), 3); return; }
      if (t.id === 'bxLogSave') {
        var cid = $('#bxLogCust') ? $('#bxLogCust').value : '';
        var rawT = ($('#bxLogRaw') && $('#bxLogRaw').value || '').trim();
        if (!rawT) { toast('상담 원문을 입력해 주세요'); return; }
        var cu = cid ? findCustomer(cid) : null;
        var entry = { id: uid('L'), custId: cid, custName: cu ? cu.name : '고객 미지정', channel: $('#bxLogChannel') ? $('#bxLogChannel').value : '통화', at: $('#bxLogAt') ? $('#bxLogAt').value : bxNowLocal(), raw: rawT, extracted: bxExtract(rawT), next: ($('#bxLogNext') && $('#bxLogNext').value || '').trim(), nextDate: ($('#bxLogNextDate') && $('#bxLogNextDate').value || ''), createdAt: Date.now() };
        v.logs.unshift(entry);
        if (cu) { cu.updatedAt = Date.now(); if (entry.nextDate) cu.nextDate = entry.nextDate; }
        saveState(); $('#bxLogRaw').value = ''; $('#bxLogNext').value = ''; renderNotes(); if (cu) renderHome(); toast('상담 기록을 저장하고 원문을 연결했습니다'); return;
      }
      var ld = t.getAttribute('data-bx-logdel');
      if (ld) { v.logs = v.logs.filter(function (l) { return l.id !== ld; }); saveState(); renderNotes(); return; }
      var lc2 = t.getAttribute('data-bx-logcust');
      if (lc2) { switchTab('crm'); var cc = findCustomer(lc2); if (cc) openCustomerForm(cc); return; }
      if (t.id === 'bxVoiceSample') { var vt = $('#bxVoiceText'); var nm0 = (state.customers && state.customers[0] && state.customers[0].name) ? String(state.customers[0].name).replace(/\(.*\)/g, '').trim() : '김고객'; if (vt) vt.value = nm0 + '님 내일 오후 3시에 흥해 우정아파트 임장 약속 잡아줘. 문자로 안내 보내고 계약금 준비물도 알려줘. 주차 1대 된다고 전해줘.'; return; }
      if (t.id === 'bxVoiceClear') { var vt2 = $('#bxVoiceText'); if (vt2) vt2.value = ''; v.voice.text = ''; v.voice.memo = ''; v.voice.schedule = ''; v.voice.sms = ''; v.voice.parsed = null; saveState(); renderNotes(); return; }
      if (t.id === 'bxVoiceGo') {
        var txt = ($('#bxVoiceText') && $('#bxVoiceText').value || '').trim();
        if (!txt) { toast('음성 지시·메모를 먼저 입력해 주세요'); return; }
        var p = bxParseVoice(txt); var o = bxVoiceOutputs(p);
        v.voice.text = txt; v.voice.parsed = p; v.voice.memo = o.memo; v.voice.schedule = o.schedule; v.voice.sms = o.sms; saveState(); renderNotes(); toast('상담 메모·일정·문자 초안으로 정리했습니다'); return;
      }
      if (t.id === 'bxVoiceMemoCopy') { if (v.voice.memo) copyText(v.voice.memo, '상담 메모를 복사했습니다'); else toast('먼저 [지시 정리]를 누르세요'); return; }
      if (t.id === 'bxVoiceSmsCopy') { if (v.voice.sms) copyText(v.voice.sms, '문자 초안을 복사했습니다'); return; }
      if (t.id === 'bxVoiceEventAdd') {
        if (!v.voice.parsed) { toast('먼저 [지시 정리]를 누르세요'); return; }
        var vp = v.voice.parsed;
        var ev = { id: uid('E'), date: vp.date, time: vp.time || '', title: vp.title, memo: (vp.place ? vp.place + ' · ' : '') + (vp.custName || ''), createdAt: Date.now() };
        v.voice.events.unshift(ev); saveState(); renderNotes(); toast('일정에 저장했습니다 (' + ev.date + ' ' + (ev.time || '') + ')'); return;
      }
      if (t.id === 'bxVoiceIcs') {
        if (!v.voice.parsed) { toast('먼저 [지시 정리]를 누르세요'); return; }
        var vp2 = v.voice.parsed;
        var ev2 = { id: uid('E'), date: vp2.date, time: vp2.time || '09:00', title: vp2.title, memo: vp2.place + ' ' + (v.voice.sms || '') };
        download('broker-desk-schedule-' + vp2.date + '.ics', bxBuildIcs(ev2), 'text/calendar;charset=utf-8'); toast('.ics 파일을 내려받았습니다'); return;
      }
      var ec = t.getAttribute('data-bx-evcopy');
      if (ec) { var e2 = v.voice.events.filter(function (x) { return x.id === ec; })[0]; if (e2) copyText((e2.title || '일정') + ' 안내드립니다. 일시: ' + e2.date + ' ' + (e2.time || '') + (e2.memo ? ' / ' + e2.memo : ''), '일정 안내 문구를 복사했습니다'); return; }
      var ed = t.getAttribute('data-bx-evdel');
      if (ed) { v.voice.events = v.voice.events.filter(function (x) { return x.id !== ed; }); saveState(); renderNotes(); return; }
      if (t.id === 'bxDocAdd') {
        var dcId = $('#bxDocCust') ? $('#bxDocCust').value : '';
        var cu2 = dcId ? findCustomer(dcId) : null;
        var target = [cu2 ? cu2.name : '', ($('#bxDocTarget') && $('#bxDocTarget').value || '').trim()].filter(Boolean).join(' · ');
        if (!target) { toast('고객을 고르거나 물건·사건명을 입력해 주세요'); return; }
        var docName = $('#bxDocName') ? $('#bxDocName').value : '기타 서류';
        var due = ($('#bxDocDue') && $('#bxDocDue').value) || '';
        v.docs.unshift({ id: uid('D'), custId: dcId, target: target, doc: docName, dir: $('#bxDocDir') ? $('#bxDocDir').value : '받을 서류', due: due, status: '요청 전', memo: ($('#bxDocMemo') && $('#bxDocMemo').value || '').trim(), createdAt: Date.now() });
        if ($('#bxDocMemo')) $('#bxDocMemo').value = '';
        saveState(); renderNotes(); toast('서류·기한을 보드에 추가했습니다'); return;
      }
      if (t.id === 'bxDocPreset') {
        var cu3 = ($('#bxDocCust') && $('#bxDocCust').value) ? findCustomer($('#bxDocCust').value) : null;
        var target2 = cu3 ? cu3.name : ((($('#bxDocTarget') && $('#bxDocTarget').value || '').trim()) || '기본 거래 세트');
        var set = ['등기사항증명서', '건축물대장', '신분증', '중개대상물 확인·설명서', '계약서 사본'];
        var base = new Date(); base.setDate(base.getDate() + 3);
        var due3 = base.getFullYear() + '-' + pad(base.getMonth() + 1) + '-' + pad(base.getDate());
        set.forEach(function (dn2) { v.docs.unshift({ id: uid('D'), custId: cu3 ? cu3.id : '', target: target2, doc: dn2, dir: dn2 === '중개대상물 확인·설명서' ? '보낼 서류' : '받을 서류', due: due3, status: '요청 전', memo: '기본 세트', createdAt: Date.now() }); });
        saveState(); renderNotes(); toast('기본 서류 세트 5건을 추가했습니다'); return;
      }
      var ddel = t.getAttribute('data-bx-docdel');
      if (ddel) { v.docs = v.docs.filter(function (x) { return x.id !== ddel; }); saveState(); renderNotes(); return; }
    });
    document.addEventListener('change', function (e) {
      var v = ensureV11();
      var el = e.target;
      var sig = el.getAttribute && el.getAttribute('data-bx-signal');
      if (sig) {
        var parts = sig.split('|'); var cid = parts[0]; var sid = parts[1];
        if (!v.signals[cid]) v.signals[cid] = {};
        v.signals[cid][sid] = el.checked;
        saveState(); renderScore(); return;
      }
      var sp = el.getAttribute && el.getAttribute('data-bx-special');
      if (sp) { v.dl.specials[sp] = el.checked; saveState(); return; }
      if (el.id === 'bxDlCust') { v.dl.custId = el.value; saveState(); renderScore(); return; }
      if (el.id === 'bxDlKind') { v.dl.kind = el.value; saveState(); renderScore(); return; }
      if (el.id === 'bxDlDeal') { v.dl.deal = el.value; saveState(); return; }
      if (el.id === 'bxLogCust') { v.logCust = el.value; saveState(); return; }
      if (el.id === 'bxDocCust') { v.docCust = el.value; saveState(); return; }
      var jd = el.getAttribute && el.getAttribute('data-bx-jobdue');
      if (jd) { v.dl.jobs.forEach(function (j) { if (j.id === jd) j.due = el.value; }); saveState(); renderScore(); return; }
      var ds = el.getAttribute && el.getAttribute('data-bx-docstatus');
      if (ds) { v.docs.forEach(function (d) { if (d.id === ds) d.status = el.value; }); saveState(); renderNotes(); return; }
    });
    document.addEventListener('input', function (e) {
      var v = ensureV11(); var el = e.target; if (!el.id) return;
      var map = { bxDlDeposit: 'deposit', bxDlRent: 'rent', bxDlPrice: 'price', bxDlFeeRate: 'feeRate' };
      if (map[el.id]) { v.dl[map[el.id]] = el.value; saveState(); }
      if (el.id === 'bxVoiceText') { v.voice.text = el.value; }
    });
  }

  /* ====================================================================== */
  /*   v1.2 신규 — 수선·유지보수 접수 & 견적 요청서 (45회차 ② PaiBox형)          */
  /*   100% 로컬 저장 · 외부 시공업체 API/자동 문자 발송 0건                */
  /* ====================================================================== */
  function ensureV12() {
    if (!state.v12 || typeof state.v12 !== 'object') state.v12 = {};
    var v = state.v12;
    if (!Array.isArray(v.repairs)) v.repairs = [];
    if (!v.selId) v.selId = '';
    if (v.mode !== 'mail') v.mode = 'sms';
    return v;
  }
  function repStatusLabel(id) {
    for (var i = 0; i < BD.REPAIR_STATUSES.length; i++) if (BD.REPAIR_STATUSES[i].id === id) return BD.REPAIR_STATUSES[i].label;
    return '접수';
  }
  function repSymptomLabel(id) {
    for (var i = 0; i < BD.REPAIR_SYMPTOMS.length; i++) if (BD.REPAIR_SYMPTOMS[i].id === id) return BD.REPAIR_SYMPTOMS[i].label;
    return '기타';
  }
  function repById(id) {
    var arr = ensureV12().repairs;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function repText(r, mode) {
    var officeEl = $('#d-office');
    var office = (officeEl && officeEl.value && officeEl.value.trim()) || '공인중개사사무소';
    var sym = repSymptomLabel(r.symptom);
    var who = r.name || '요청자 미입력';
    var phone = r.phone4 ? (' · 연락처 끝 ' + r.phone4) : '';
    var L = [];
    if (mode === 'mail') {
      L.push('제목: [수선 견적 요청] ' + (r.place || '현장') + ' — ' + sym + ' (' + (r.urgent || '보통') + ')');
      L.push('');
      L.push('안녕하세요. ' + office + '입니다.');
      L.push('아래 수선 건으로 현장 실측과 견적을 요청드립니다.');
    } else {
      L.push('[수선 견적 요청] ' + (r.place || '현장'));
      L.push('안녕하세요. ' + office + '입니다. 아래 건 견적 부탁드립니다.');
    }
    L.push('');
    L.push('· 현장: ' + (r.place || '미입력'));
    L.push('· 접수 구분: ' + (r.kind || '임차인 요청') + ' / 요청자: ' + who + phone);
    L.push('· 증상·부위: ' + sym + ' / 긴급도: ' + (r.urgent || '보통') + ' / 접수일: ' + (r.date || todayStr()));
    L.push('· 접수 내용: ' + (r.desc || '(상세 내용 미입력)'));
    L.push('· 방문 실측 가능 일정: (조율 가능한 시간을 회신해 주세요)');
    L.push('');
    L.push('[견적서에 꼭 적어 주세요]');
    L.push('1) 자재비·인건비·폐기물 처리비 포함 여부');
    L.push('2) 부가세 포함/별도');
    L.push('3) 착공 가능일과 작업 기간');
    L.push('4) 하자 보증 기간·범위');
    L.push('5) 추가 비용 발생 시 사전 서면 동의 절차');
    L.push('6) 입금 계좌 명의(사업자 명의 일치 여부)·선금/잔금 비율');
    if (mode === 'mail') {
      L.push('');
      L.push('회신 시 사업자등록증·배상책임보험 증권 사본도 함께 보내 주시면 감사하겠습니다.');
      L.push('회신 기한: ○월 ○일까지');
      L.push('');
      L.push('감사합니다.');
      L.push(office + ' 드림');
    } else {
      L.push('');
      L.push('회신 기한은 ○월 ○일까지 부탁드립니다. 감사합니다.');
    }
    L.push('');
    L.push('※ 참고 초안이며 자동 발송되지 않습니다. (중개데스크 1번지 v1.2 · ' + todayStr() + ')');
    return L.join('\n');
  }
  function renderRepair() {
    var v = ensureV12();
    var ks = $('#rqKind'); if (ks && !ks.options.length) ks.innerHTML = BD.REPAIR_KINDS.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('');
    var ss = $('#rqSymptom'); if (ss && !ss.options.length) ss.innerHTML = BD.REPAIR_SYMPTOMS.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.label) + '</option>'; }).join('');
    var us = $('#rqUrgency'); if (us && !us.options.length) us.innerHTML = BD.REPAIR_URGENCY.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('');
    var dt = $('#rqDate'); if (dt && !dt.value) dt.value = todayStr();
    var cnt = $('#bxRepairCount'); if (cnt) cnt.textContent = v.repairs.length + '건';
    var host = $('#bxRepairList');
    if (host) {
      host.innerHTML = v.repairs.length ? v.repairs.map(function (r) {
        var st = r.status || 'recv';
        var sel = v.selId === r.id;
        var doneN = 0; BD.REPAIR_DONE_CHECKS.forEach(function (c) { if (r.checks && r.checks[c.id]) doneN++; });
        return '<div class="bx-item ' + (st === 'done' ? 'is-ok' : (st === 'work' ? 'is-warn' : (sel ? 'is-hot' : ''))) + '">' +
          '<div class="row-between" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>' + esc(r.place || '물건 미입력') + '</b>' +
          '<span class="bx-tag ' + (st === 'done' ? 'ok' : (st === 'work' ? 'warn' : (st === 'quote' ? '' : 'bad'))) + '">' + esc(repStatusLabel(st)) + '</span>' +
          '<span class="bx-tag">' + esc(repSymptomLabel(r.symptom)) + '</span>' + (r.urgent === '긴급' ? '<span class="bx-tag bad">긴급</span>' : '') + '</div>' +
          '<div class="tiny dim" style="margin-top:3px">' + esc(r.kind || '임차인 요청') + ' · ' + esc(r.name || '요청자 미입력') + (r.phone4 ? ' · 연락처 끝 ' + esc(r.phone4) : '') + ' · 접수 ' + esc(r.date || '') + '</div>' +
          (r.desc ? '<div class="bx-raw">' + esc(r.desc) + '</div>' : '') +
          '<div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap;align-items:center">' +
          '<select data-bx-repstatus="' + bxEscAttr(r.id) + '" aria-label="수선 상태" style="width:auto">' + BD.REPAIR_STATUSES.map(function (s) { return '<option value="' + s.id + '"' + (st === s.id ? ' selected' : '') + '>' + esc(s.label) + '</option>'; }).join('') + '</select>' +
          '<button class="btn btn-xs btn-soft" type="button" data-bx-repdraft="' + bxEscAttr(r.id) + '">견적 요청서 만들기</button>' +
          '<button class="btn btn-xs" type="button" data-bx-repcopy="' + bxEscAttr(r.id) + '">요청서 복사</button>' +
          '<button class="btn btn-xs" type="button" data-bx-repdone="' + bxEscAttr(r.id) + '">' + (st === 'done' ? '완료 취소' : '완료 체크') + '</button>' +
          '<button class="btn btn-xs btn-danger" type="button" data-bx-repdel="' + bxEscAttr(r.id) + '">삭제</button>' +
          '<span class="tiny dim">완료 체크 ' + doneN + '/' + BD.REPAIR_DONE_CHECKS.length + '</span></div></div>';
      }).join('') : emptyBox('접수된 수선 요청이 없습니다. 위 [수선 접수 등록]에서 첫 요청을 적어 주세요.');
    }
    var cur = v.selId ? repById(v.selId) : null;
    if ($('#bxRepairDraftWho')) $('#bxRepairDraftWho').textContent = cur ? ((cur.place || '물건 미입력') + ' · ' + repSymptomLabel(cur.symptom) + ' · ' + repStatusLabel(cur.status || 'recv')) : '선택된 접수 없음';
    if ($('#bxRepairOut')) $('#bxRepairOut').textContent = cur ? repText(cur, v.mode) : '접수 목록에서 [견적 요청서 만들기]를 누르면 그 건의 표준 견적 요청 문자·메일 초안이 여기에 나옵니다.';
    var ch = $('#bxRepairChecks');
    if (ch) ch.innerHTML = cur ? BD.REPAIR_DONE_CHECKS.map(function (c) { return '<label class="bx-chk"><input type="checkbox" data-bx-repchk="' + bxEscAttr(cur.id + '|' + c.id) + '"' + ((cur.checks && cur.checks[c.id]) ? ' checked' : '') + '><span>' + esc(c.t) + '</span></label>'; }).join('') : '<span class="tiny dim">견적 요청서를 만들 접수를 먼저 고르세요.</span>';
    $$('.bx-repmode').forEach(function (b) { var on = b.getAttribute('data-bx-repmode') === v.mode; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function bindRepairTab() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button') : null; if (!t) return;
      var v = ensureV12();
      var draftId = t.getAttribute('data-bx-repdraft');
      if (draftId) {
        v.selId = draftId; saveState(); renderRepair(); toast('견적 요청서 초안을 만들었습니다');
        var d = $('#bxRepairDraftCard'); if (d && d.scrollIntoView) { try { d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) {} }
        return;
      }
      var cp = t.getAttribute('data-bx-repcopy');
      if (cp) { var r0 = repById(cp); if (r0) copyText(repText(r0, v.mode), '견적 요청서를 복사했습니다'); return; }
      var dn = t.getAttribute('data-bx-repdone');
      if (dn) { var r1 = repById(dn); if (r1) { r1.status = r1.status === 'done' ? 'work' : 'done'; saveState(); renderRepair(); toast(r1.status === 'done' ? '시공 완료로 표시했습니다' : '완료를 취소했습니다'); } return; }
      var del = t.getAttribute('data-bx-repdel');
      if (del) { v.repairs = v.repairs.filter(function (x) { return x.id !== del; }); if (v.selId === del) v.selId = ''; saveState(); renderRepair(); toast('접수를 삭제했습니다'); return; }
      if (t.id === 'bxRepairAdd') {
        var place = ($('#rqPlace') && $('#rqPlace').value || '').trim();
        var desc = ($('#rqDesc') && $('#rqDesc').value || '').trim();
        if (!place && !desc) { toast('물건·호실 또는 상세 내용을 입력해 주세요'); return; }
        var rec = {
          id: uid('R'), kind: $('#rqKind') ? $('#rqKind').value : '임차인 요청',
          name: ($('#rqName') && $('#rqName').value || '').trim(), place: place || '물건 미입력',
          phone4: ($('#rqPhone') && $('#rqPhone').value || '').replace(/[^0-9]/g, '').slice(0, 4),
          symptom: $('#rqSymptom') ? $('#rqSymptom').value : 'etc', urgent: $('#rqUrgency') ? $('#rqUrgency').value : '보통',
          date: ($('#rqDate') && $('#rqDate').value) || todayStr(), desc: desc, status: 'recv', checks: {}, createdAt: Date.now()
        };
        v.repairs.unshift(rec); v.selId = rec.id; saveState();
        ['rqName', 'rqPlace', 'rqPhone', 'rqDesc'].forEach(function (id) { var el = $('#' + id); if (el) el.value = ''; });
        renderRepair(); toast('수선 접수를 저장했습니다 — 상태를 바꿔 가며 관리하세요');
        return;
      }
      if (t.id === 'bxRepairSample') {
        if ($('#rqKind')) $('#rqKind').value = '임차인 요청';
        if ($('#rqName')) $('#rqName').value = '101호 카페 임차인';
        if ($('#rqPlace')) $('#rqPlace').value = '흥해읍 ○○상가 101호';
        if ($('#rqPhone')) $('#rqPhone').value = '1234';
        if ($('#rqSymptom')) $('#rqSymptom').value = 'leak';
        if ($('#rqUrgency')) $('#rqUrgency').value = '긴급';
        if ($('#rqDate')) $('#rqDate').value = todayStr();
        if ($('#rqDesc')) $('#rqDesc').value = '주방 천장에서 물이 샘. 3일 전부터 시작, 아래 세면대에 양동이 받아두는 중.';
        return;
      }
      if (t.id === 'bxRepairCopy') {
        var rc = v.selId ? repById(v.selId) : null;
        if (rc) copyText(repText(rc, v.mode), '견적 요청서를 복사했습니다'); else toast('먼저 목록에서 [견적 요청서 만들기]를 누르세요');
        return;
      }
      if (t.id === 'bxRepairTxt') {
        var rt = v.selId ? repById(v.selId) : null;
        if (!rt) { toast('먼저 목록에서 [견적 요청서 만들기]를 누르세요'); return; }
        download('broker-desk-repair-request-' + todayStr() + '.txt', repText(rt, v.mode), 'text/plain;charset=utf-8'); toast('TXT 파일을 내려받았습니다'); return;
      }
      var md = t.getAttribute('data-bx-repmode');
      if (md) { v.mode = md === 'mail' ? 'mail' : 'sms'; saveState(); renderRepair(); return; }
    });
    document.addEventListener('change', function (e) {
      var el = e.target; if (!el || !el.getAttribute) return;
      var st = el.getAttribute('data-bx-repstatus');
      if (st) { var r = repById(st); if (r) { r.status = el.value; saveState(); renderRepair(); toast('상태를 「' + repStatusLabel(el.value) + '」로 바꿨습니다'); } return; }
      var ck = el.getAttribute('data-bx-repchk');
      if (ck) { var p = ck.split('|'); var rr = repById(p[0]); if (rr) { if (!rr.checks) rr.checks = {}; rr.checks[p[1]] = el.checked; saveState(); renderRepair(); } return; }
    });
  }

  /* ================= INIT ================= */
  function renderAll() {
    renderHome(); renderCrm(); renderAlertCustomers(); renderAlertTemplates(); renderSentLog(); renderSavedDocs(); renderStats(); renderSim();
    renderV11();
    renderRepair();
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
      var m = /^Digit([1-9])$/.exec(e.code || '');
      if (m) { e.preventDefault(); switchTab(TABS[Number(m[1]) - 1]); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); switchTab(TABS[(TABS.indexOf(currentTab) + 1) % TABS.length]); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); switchTab(TABS[(TABS.indexOf(currentTab) - 1 + TABS.length) % TABS.length]); }
    });

    renderAbout();
    bindNewTabs();
    bindRepairTab();
    ensureV11();
    ensureV12();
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
