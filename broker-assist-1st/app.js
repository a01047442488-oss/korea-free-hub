/* ============================================================
   중개보조 1번지 (Broker Assist 1st) v1.0 — app.js
   로컬 저장 · 외부 의존 0 · 자동 전송/로그인 대행 없음
   ============================================================ */
(function () {
  'use strict';
  var BA = window.BA;
  if (!BA) return;

  var STORE = 'broker-assist-1st-v1';
  var TABS = ['home', 'listing', 'ads', 'shield', 'calc', 'brief', 'board', 'about'];
  var state = null;
  var editingId = null;
  var adsChannel = 'portal';
  var currentOutputs = [];
  var calcing = false;

  var $ = function (id) { return document.getElementById(id); };
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function uid(p) { return (p || 'x') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v) { var n = Number(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
  function has(v) { return String(v == null ? '' : v).trim() !== ''; }
  function fmt(n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR'); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseD(s) { if (!s) return null; var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); d.setHours(12, 0, 0, 0); return d; }
  function diffDays(s) { var d = parseD(s); if (!d) return null; var t = new Date(); t.setHours(12, 0, 0, 0); return Math.round((d - t) / 86400000); }
  function fmtDateKo(s) { var d = parseD(s); if (!d) return '—'; return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()); }
  function ddayChip(s) {
    var dd = diffDays(s); if (dd === null) return '';
    var cls = dd < 0 ? 'dday over' : dd <= 7 ? 'dday soon' : 'dday';
    var label = dd < 0 ? 'D+' + Math.abs(dd) + ' 지남' : dd === 0 ? 'D-DAY' : 'D-' + dd;
    return '<span class="' + cls + '">' + label + '</span>';
  }

  /* ---------- 금액·면적 표기 ---------- */
  function manText(man) {
    var n = Math.round(Number(man) || 0); if (n <= 0) return '0원';
    var eok = Math.floor(n / 10000), rest = n % 10000;
    return (eok ? eok.toLocaleString('ko-KR') + '억 ' : '') + (rest ? rest.toLocaleString('ko-KR') + '만원' : (eok ? '' : '0만원'));
  }
  function priceText(l) {
    if (!l) return '—';
    if (l.deal === '매매') return '매매 ' + manText(l.price);
    if (l.deal === '전세') return '전세 ' + manText(l.deposit);
    return '월세 보증금 ' + manText(l.deposit) + ' / ' + manText(l.monthly);
  }
  function areaText(l) {
    var a = num(l.area); if (!a) return '—';
    return a + '㎡(' + (a / 3.305785).toFixed(1) + '평)' + (num(l.supply) ? ' · 공급 ' + l.supply + '㎡' : '');
  }
  var MGMT_LABELS = [['general', '일반(공용)'], ['elec', '전기료'], ['water', '수도료'], ['gas', '가스사용료'], ['heat', '난방비'], ['net', '인터넷'], ['tv', 'TV 사용료'], ['etc', '기타관리비']];
  function mgmtText(l) {
    if (!l) return '—';
    if (l.mgmtType === '없음') return '관리비 없음';
    if (l.mgmtType === '확인 필요' || !l.mgmtType) return '관리비 확인 필요';
    var total = num(l.mgmtTotal); if (!total && l.mgmt) { total = 0; MGMT_LABELS.forEach(function (m) { total += num(l.mgmt[m[0]]); }); }
    var parts = [];
    MGMT_LABELS.forEach(function (m) { var v = num(l.mgmt && l.mgmt[m[0]]); if (v > 0) parts.push(m[1] + ' ' + fmt(v) + '원'); });
    var head = (l.mgmtType === '실비' ? '실비 ' : '월 ') + fmt(total) + '원';
    return parts.length ? head + ' (' + parts.join(' · ') + ')' : head;
  }
  function featuresOf(l) {
    return String(l && l.features || '').split(/[,\n·]/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function featuresLine(l) { return featuresOf(l).join(', ') || '—'; }
  function addrShort(l) { return String(l && l.addr || '').trim() || '—'; }
  function officeLine(o) { o = o || {}; return [o.name, o.rep ? '개업공인중개사 ' + o.rep : '', o.tel, o.regNo ? '등록번호 ' + o.regNo : ''].filter(Boolean).join(' · '); }
  function officeBlock(o) {
    o = o || {};
    return ['■ 중개사무소 정보', '- 명칭: ' + (o.name || '—'), '- 소재지: ' + (o.addr || '—'), '- 연락처: ' + (o.tel || '—'), '- 등록번호: ' + (o.regNo || '—'), '- 개업공인중개사: ' + (o.rep || '—')].join('\n');
  }
  function profitRate(p) { return p; }
  function pcts(rate) { return p; }

  /* ---------- 토스트·복사 ---------- */
  var toastT = null;
  function toast(msg) {
    var el = $('toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(okMsg || '복사했습니다'); } catch (e) { toast('복사에 실패했습니다. 길게 눌러 복사하세요.'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다'); }, fallback);
    } else fallback();
  }
  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  function debounce(fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms || 120); }; }

  /* ---------- 상태 ---------- */
  function defaultState() {
    var sample = BA.makeSample();
    return {
      version: 1, fontLevel: 0,
      office: sample.office,
      listings: sample.listings,
      checks: { visit: {}, photo: {}, confirm: {} },
      ui: { adsId: sample.listings[0].id, shieldId: sample.listings[0].id, briefId: sample.listings[0].id, tplListing: sample.listings[0].id },
      shieldText: '',
      shieldUseListing: true,
      tpl: { id: 't-reject-1', name: '', money: '', date: '' }
    };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.listings)) return defaultState();
      var d = defaultState();
      s.office = s.office || d.office;
      s.checks = s.checks || d.checks; s.checks.visit = s.checks.visit || {}; s.checks.photo = s.checks.photo || {}; s.checks.confirm = s.checks.confirm || {};
      s.ui = s.ui || {}; s.tpl = s.tpl || d.tpl;
      if (s.fontLevel == null) s.fontLevel = 0;
      return s;
    } catch (e) { return defaultState(); }
  }
  function saveState() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
  }
  function listingById(id) { return (state.listings || []).filter(function (l) { return l.id === id; })[0] || null; }
  function uiListing(key) { var l = listingById(state.ui[key]); if (!l && state.listings.length) l = state.listings[0]; return l; }

  /* ---------- 탭 ---------- */
  function switchTab(name, opts) {
    if (TABS.indexOf(name) === -1) return;
    qsa('.tab').forEach(function (b) { var on = b.getAttribute('data-tab') === name; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    qsa('.tabpanel').forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-panel') === name); });
    if (name === 'listing') fillListingForm(editingId ? listingById(editingId) : null);
    if (name === 'ads') renderAds();
    if (name === 'shield') renderShield(true);
    if (name === 'brief') { renderBrief(); renderTpl(); }
    if (name === 'board') renderBoard();
    if (!opts || !opts.noScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ============================================================
     HOME
     ============================================================ */
  function renderHome() {
    var ls = state.listings;
    var active = ls.filter(function (l) { return l.status === '광고중' || l.status === '협의'; }).length;
    var soon = 0, today = todayStr();
    ls.forEach(function (l) {
      ['expireDate', 'leaseEnd'].forEach(function (k) { var dd = diffDays(l[k]); if (dd !== null && dd <= 30 && dd >= -30) soon++; });
    });
    var done = ls.filter(function (l) { return l.status === '계약'; }).length;
    $('homeKpis').innerHTML =
      kpi('ic-list', ls.length, '건', '등록 매물') +
      kpi('ic-mega', active, '건', '광고·협의 중') +
      kpi('ic-clock', soon, '건', '광고종료·만기 30일 내') +
      kpi('ic-check', done, '건', '계약 완료');

    var rows = [];
    ls.forEach(function (l) {
      [['expireDate', '광고 종료'], ['leaseEnd', '계약 만기']].forEach(function (pair) {
        var dd = diffDays(l[pair[0]]); if (dd === null) return;
        rows.push({ l: l, label: pair[1], date: l[pair[0]], dd: dd });
      });
    });
    rows.sort(function (a, b) { return a.dd - b.dd; });
    var top = rows.slice(0, 6);
    $('homeDday').innerHTML = top.length ? top.map(function (r) {
      return '<div class="list-row"><div class="lr-main"><div class="lr-title">' + esc(r.l.title) + '</div><div class="lr-sub">' + r.label + ' · ' + fmtDateKo(r.date) + '</div></div>' + ddayChip(r.date) + '</div>';
    }).join('') + '<div class="row" style="margin-top:8px"><button type="button" class="btn btn-soft btn-sm" data-go="board">보드·만기 전체 보기 →</button></div>'
      : '<div class="note">광고 종료일·계약 만기일을 매물에 입력하면 여기에 D-Day가 모입니다.</div>';

    var recent = ls.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); }).slice(0, 5);
    $('homeRecent').innerHTML = recent.length ? recent.map(function (l) {
      return '<div class="list-row"><div class="lr-main"><div class="lr-title">' + esc(l.title) + '</div><div class="lr-sub">' + esc(l.kind || '') + ' · ' + esc(l.deal) + ' · ' + esc(priceText(l)) + '</div></div><span class="chip chip-gray">' + esc(l.status || '등록중') + '</span><button type="button" class="btn btn-ghost btn-sm" data-ads="' + esc(l.id) + '">광고</button></div>';
    }).join('') : '<div class="note">아직 매물이 없습니다. 「매물 등록」에서 첫 매물을 추가하세요.</div>';
  }
  function kpi(icon, val, unit, label) {
    return '<div class="kpi"><svg class="ico" aria-hidden="true"><use href="#' + icon + '"></use></svg><div><b>' + esc(val) + '<span style="font-size:.55em;font-weight:800;color:var(--ink-3);margin-left:3px">' + esc(unit) + '</span></b><span>' + esc(label) + '</span></div></div>';
  }

  /* ============================================================
     LISTING
     ============================================================ */
  function fillSelectOptions(sel, arr) {
    if (!sel) return;
    sel.innerHTML = arr.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('');
  }
  function fillOfficeInputs() {
    var o = state.office || {};
    $('officeName').value = o.name || ''; $('officeRep').value = o.rep || ''; $('officeReg').value = o.regNo || '';
    $('officeAddr').value = o.addr || ''; $('officeTel').value = o.tel || '';
  }
  function collectOffice() {
    return { name: $('officeName').value.trim(), rep: $('officeRep').value.trim(), regNo: $('officeReg').value.trim(), addr: $('officeAddr').value.trim(), tel: $('officeTel').value.trim() };
  }
  function fillListingForm(l) {
    fillOfficeInputs();
    var set = function (id, v) { var el = $(id); if (el) el.value = v == null ? '' : v; };
    $('formTitle').textContent = l ? '매물 수정 — ' + l.title : '새 매물 등록';
    set('lTitle', l ? l.title : ''); set('lKind', l ? (l.kind || '아파트') : '아파트'); set('lDeal', l ? (l.deal || '매매') : '매매');
    set('lAddr', l ? l.addr : ''); set('lViolation', l ? (l.violation || '해당 없음') : '해당 없음'); set('lUnregistered', l ? (l.unregistered || '해당 없음') : '해당 없음');
    set('lArea', l ? l.area : ''); set('lSupply', l ? l.supply : ''); set('lPrice', l ? (l.price || '') : ''); set('lDeposit', l ? (l.deposit || '') : ''); set('lMonthly', l ? (l.monthly || '') : '');
    set('lFloor', l ? l.floor : ''); set('lTotalFloor', l ? l.totalFloor : ''); set('lDirection', l ? l.direction : ''); set('lApproval', l ? l.approval : '');
    set('lRooms', l ? l.rooms : ''); set('lBaths', l ? l.baths : ''); set('lMoveIn', l ? l.moveIn : ''); set('lParking', l ? l.parking : '');
    set('lMgmtType', l ? (l.mgmtType || '정액') : '정액'); set('lMgmtTotal', l && l.mgmtTotal ? l.mgmtTotal : '');
    var m = (l && l.mgmt) || {};
    set('mgGeneral', m.general || ''); set('mgElec', m.elec || ''); set('mgWater', m.water || ''); set('mgGas', m.gas || '');
    set('mgHeat', m.heat || ''); set('mgNet', m.net || ''); set('mgTv', m.tv || ''); set('mgEtc', m.etc || '');
    set('lFeatures', l ? l.features : ''); set('lStatus', l ? (l.status || '등록중') : '등록중'); set('lExpire', l ? l.expireDate : ''); set('lLeaseEnd', l ? l.leaseEnd : '');
    set('lPhotos', l && l.photos ? l.photos : ''); set('lSource', l ? l.source : ''); set('lMemo', l ? l.memo : '');
    updateAreaReadout();
  }
  function updateAreaReadout() {
    var a = num($('lArea').value);
    $('areaReadout').value = a ? a + '㎡ = ' + (a / 3.305785).toFixed(1) + '평' : '—';
  }
  function collectListing() {
    var mg = {};
    MGMT_LABELS.forEach(function (m) { mg[m[0]] = num($({ general: 'mgGeneral', elec: 'mgElec', water: 'mgWater', gas: 'mgGas', heat: 'mgHeat', net: 'mgNet', tv: 'mgTv', etc: 'mgEtc' }[m[0]]).value); });
    return {
      title: $('lTitle').value.trim(), kind: $('lKind').value, deal: $('lDeal').value, addr: $('lAddr').value.trim(),
      violation: $('lViolation').value, unregistered: $('lUnregistered').value,
      area: num($('lArea').value), supply: num($('lSupply').value), price: num($('lPrice').value), deposit: num($('lDeposit').value), monthly: num($('lMonthly').value),
      floor: $('lFloor').value.trim(), totalFloor: $('lTotalFloor').value.trim(), direction: $('lDirection').value.trim(), approval: $('lApproval').value,
      rooms: $('lRooms').value.trim(), baths: $('lBaths').value.trim(), moveIn: $('lMoveIn').value.trim(), parking: $('lParking').value.trim(),
      mgmtType: $('lMgmtType').value, mgmtTotal: num($('lMgmtTotal').value), mgmt: mg,
      features: $('lFeatures').value.trim(), status: $('lStatus').value, expireDate: $('lExpire').value, leaseEnd: $('lLeaseEnd').value,
      photos: num($('lPhotos').value), source: $('lSource').value.trim(), memo: $('lMemo').value.trim()
    };
  }
  function validateListing(d) {
    var miss = [];
    if (!d.title) miss.push('매물 이름');
    if (!d.addr) miss.push('소재지');
    if (!d.area) miss.push('전용면적');
    if (d.deal === '매매' && !d.price) miss.push('매매가');
    if (d.deal === '전세' && !d.deposit) miss.push('보증금');
    if (d.deal === '월세' && !d.deposit && !d.monthly) miss.push('보증금·월세');
    return miss;
  }
  function saveListing(goAds) {
    var d = collectListing();
    var miss = validateListing(d);
    if (miss.length) { toast('필수 항목을 채워주세요: ' + miss.join(', ')); return; }
    state.office = collectOffice();
    if (editingId) {
      var ex = listingById(editingId);
      if (ex) { Object.keys(d).forEach(function (k) { ex[k] = d[k]; }); ex.updatedAt = Date.now(); }
      toast('매물을 수정했습니다');
    } else {
      d.id = uid('l'); d.createdAt = Date.now(); d.updatedAt = Date.now();
      state.listings.unshift(d);
      editingId = d.id; state.ui.adsId = d.id; state.ui.shieldId = d.id; state.ui.briefId = d.id; state.ui.tplListing = d.id;
      toast('매물을 저장했습니다');
    }
    saveState();
    renderListingList(); renderHome(); fillListingForm(listingById(editingId));
    refreshSelects();
    if (goAds) { switchTab('ads'); } else { renderListingList(); }
  }
  function renderListingList() {
    $('listingCount').textContent = state.listings.length + '건';
    var box = $('listingList');
    if (!state.listings.length) { box.innerHTML = '<div class="note">아직 저장된 매물이 없습니다. 왼쪽 양식에서 첫 매물을 등록하세요.</div>'; return; }
    box.innerHTML = state.listings.map(function (l) {
      return '<div class="list-row" style="align-items:flex-start"><div class="lr-main">' +
        '<div class="lr-title">' + esc(l.title) + '</div>' +
        '<div class="lr-sub">' + esc(l.kind) + ' · ' + esc(l.deal) + ' · ' + esc(priceText(l)) + '</div>' +
        '<div class="lr-sub">' + esc(areaText(l)) + ' · ' + esc(l.addr) + '</div>' +
        '<div class="row" style="margin-top:6px">' +
        '<button type="button" class="btn btn-sm btn-soft" data-edit="' + esc(l.id) + '">수정</button>' +
        '<button type="button" class="btn btn-sm" data-ads="' + esc(l.id) + '">광고 변환</button>' +
        '<button type="button" class="btn btn-sm" data-shield="' + esc(l.id) + '">과태료 점검</button>' +
        '<button type="button" class="btn btn-sm" data-brief="' + esc(l.id) + '">브리핑</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-del="' + esc(l.id) + '">삭제</button>' +
        '</div></div><span class="chip chip-gray">' + esc(l.status || '등록중') + '</span></div>';
    }).join('');
  }
  function deleteListing(id) {
    if (!confirm('이 매물을 삭제할까요?')) return;
    state.listings = state.listings.filter(function (l) { return l.id !== id; });
    if (editingId === id) editingId = null;
    ['adsId', 'shieldId', 'briefId', 'tplListing'].forEach(function (k) { if (state.ui[k] === id) state.ui[k] = state.listings.length ? state.listings[0].id : null; });
    saveState(); renderListingList(); renderHome(); fillListingForm(null); refreshSelects();
    toast('삭제했습니다');
  }

  function refreshSelects() {
    var opts = state.listings.length ? state.listings.map(function (l) { return '<option value="' + esc(l.id) + '">' + esc(l.title) + ' — ' + esc(priceText(l)) + '</option>'; }).join('') : '<option value="">매물 없음</option>';
    ['adsSelect', 'shieldSelect', 'briefSelect', 'tplListing'].forEach(function (id) {
      var sel = $(id); if (!sel) return;
      sel.innerHTML = opts;
      var want = state.ui[{ adsSelect: 'adsId', shieldSelect: 'shieldId', briefSelect: 'briefId', tplListing: 'tplListing' }[id]];
      if (want && listingById(want)) sel.value = want;
    });
  }

  /* ============================================================
     ADS — 8채널 규격 변환
     ============================================================ */
  function hashes(l, n) {
    var base = [];
    var loc = [l.addr || ''];
    var m = /([가-힣]+(?:읍|면|동))/.exec(l.addr || ''); var dong = m ? m[1] : '';
    var m2 = /([가-힣]+(?:시|군))/.exec(l.addr || ''); var city = m2 ? m2[1] : '';
    if (city) base.push('#' + city.replace(/\s/g, '') + '부동산');
    if (dong) { base.push('#' + dong + '부동산'); base.push('#' + dong + l.deal); base.push('#' + dong + '매물'); }
    base.push('#' + (l.kind || '').replace(/[^가-힣A-Za-z0-9]/g, ''));
    base.push('#' + l.deal); base.push('#' + (l.kind || '').replace(/[^가-힣A-Za-z0-9]/g, '') + l.deal);
    if (l.deal === '월세') base.push('#월세매물', '#원룸', '#투룸');
    if (l.deal === '전세') base.push('#전세매물', '#전세자금');
    if (l.deal === '매매') base.push('#아파트매매', '#내집마련');
    base.push('#부동산', '#공인중개사', '#매물추천', '#부동산중개', '#집구하기', '#이사', '#포항', '#경북', '#부동산광고', '#중개보조1번지');
    var out = [], seen = {};
    base.forEach(function (t) { t = t.replace(/##/g, '#'); if (t.length > 1 && !seen[t]) { seen[t] = 1; out.push(t); } });
    var extra = ['#부동산정보', '#부동산투자', '#전월세', '#전세', '#월세', '#매매', '#아파트', '#빌라', '#오피스텔', '#상가', '#원룸', '#투룸', '#주거', '#이사준비', '#집구하는법', '#부동산시장', '#공인중개사사무소', '#매물정보', '#지역부동산', '#중개보조'];
    extra.forEach(function (t) { if (out.length < (n || 20) && !seen[t]) { seen[t] = 1; out.push(t); } });
    return out.slice(0, n || 20);
  }
  function titleShort(l) {
    var t = l.title || (addrShort(l) + ' ' + l.deal);
    return t.length > 40 ? t.slice(0, 39) + '…' : t;
  }
  function listingFacts(l) {
    return [
      ['소재지', l.addr || '—'],
      ['중개대상물 종류(용도)', (l.kind || '—') + (l.violation === '위반건축물' ? ' · 위반건축물' : '') + (l.unregistered === '미등기건물' ? ' · 미등기건물' : '')],
      ['거래형태', l.deal + (l.deal !== '매매' ? (l.deal === '월세' ? ' (월세)' : ' (전세)') : '')],
      ['가격', priceText(l)],
      ['면적', areaText(l)],
      ['해당 층 / 총 층수', (l.floor || '—') + ' / ' + (l.totalFloor || '—')],
      ['방 수 / 욕실 수', (l.rooms || '—') + '개 / ' + (l.baths || '—') + '개'],
      ['방향', l.direction || '—'],
      ['사용승인일', l.approval ? fmtDateKo(l.approval) : '—'],
      ['입주가능일', l.moveIn || '—'],
      ['주차대수', l.parking || '—'],
      ['관리비', mgmtText(l)],
      ['위반건축물 여부', l.violation || '—'],
      ['미등기 여부', l.unregistered || '—']
    ];
  }
  function chPortal(l) {
    var o = state.office || {};
    var rows = listingFacts(l);
    var table = [['제목', '[' + l.deal + '] ' + titleShort(l)], ['한 줄 요약', (l.kind || '') + ' ' + l.deal + ' · ' + priceText(l) + ' · ' + areaText(l)]].concat(rows);
    var txt = table.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n\n' + officeBlock(o);
    return [
      { title: '포털 등록용 구조화 항목표', table: table, copy: txt, copyLabel: '항목표 전체 복사' },
      { title: '사무소 정보 블록 (필수 명시사항)', text: officeBlock(o) },
      { title: '한 줄 요약 (목록 카드용)', text: '[' + l.deal + '] ' + titleShort(l) + ' | ' + priceText(l) + ' | ' + areaText(l) + ' | ' + (l.direction || '') }
    ];
  }
  function chBlog(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var t1 = '[' + l.deal + '] ' + l.title + ' — ' + (l.kind || '') + ' ' + areaText(l) + (f[0] ? ', ' + f[0] : '');
    var t2 = (addrShort(l).split(' ').slice(-3).join(' ')) + ' ' + l.deal + ' 매물 | ' + priceText(l);
    var t3 = l.title + ' ' + priceText(l) + ' · ' + (l.direction || '') + ' ' + (l.kind || '');
    var lines = [];
    lines.push('안녕하세요, ' + (o.name || '공인중개사사무소') + '입니다.');
    lines.push('오늘 소개해 드릴 매물은 ' + addrShort(l) + '에 있는 ' + l.title + '입니다.');
    lines.push('');
    lines.push('■ 매물 개요');
    lines.push('- 거래형태: ' + l.deal);
    lines.push('- 가격: ' + priceText(l));
    lines.push('- 면적: ' + areaText(l));
    lines.push('- 층: ' + (l.floor || '—') + ' / 총 ' + (l.totalFloor || '—'));
    lines.push('- 방·욕실: ' + (l.rooms || '—') + '개 / ' + (l.baths || '—') + '개');
    lines.push('- 방향: ' + (l.direction || '—'));
    lines.push('- 사용승인일: ' + (l.approval ? fmtDateKo(l.approval) : '—'));
    lines.push('- 입주가능일: ' + (l.moveIn || '—'));
    lines.push('- 주차: ' + (l.parking || '—'));
    lines.push('- 관리비: ' + mgmtText(l));
    lines.push('');
    lines.push('■ 이런 점이 좋습니다');
    if (f.length) f.forEach(function (x, i) { lines.push((i + 1) + ') ' + x); }); else lines.push('1) 현장에서 직접 확인한 매물입니다.');
    lines.push('');
    lines.push('■ 확인해 두시면 좋은 점');
    lines.push('등기부등본·건축물대장 최신본과 관리비 부과 내역은 계약 전 함께 확인해 드립니다. 실제 입주 가능일과 주차 가능 대수도 현장에서 다시 확인해 주세요.');
    lines.push('');
    lines.push('궁금한 점은 ' + (o.tel || '사무소 연락처') + '로 편하게 문의해 주세요.');
    lines.push('');
    lines.push(officeBlock(o));
    lines.push('※ 본 글은 2026-12-25 기준 매물 정보이며, 거래 전 공적장부와 현장 확인이 필요합니다.');
    lines.push('');
    lines.push(hashes(l, 10).join(' '));
    return [
      { title: '제목 3안', text: '1) ' + t1 + '\n2) ' + t2 + '\n3) ' + t3 },
      { title: '본문 (복사해 붙여넣기)', text: lines.join('\n'), mono: false }
    ];
  }
  function chSns(l) {
    var f = featuresOf(l);
    var hook = '📍 ' + l.title + '\n💰 ' + priceText(l) + '\n📐 ' + areaText(l) + (l.direction ? ' · ' + l.direction : '');
    var cap = [hook, '', f.slice(0, 3).map(function (x) { return '✔ ' + x; }).join('\n'), '', '📍 ' + addrShort(l), '📞 ' + ((state.office || {}).tel || '사무소 연락처'), '🏢 ' + ((state.office || {}).name || '') + ' (' + ((state.office || {}).rep ? '개업공인중개사 ' + state.office.rep : '') + ')', '', '※ 실제 조건은 현장 확인 후 안내드립니다. 매매·임대차 계약 전 등기부등본·건축물대장을 확인하세요.'].filter(function (x, i) { return !(x === '' && i > 6 && i < 9); }).join('\n');
    var alt = l.title + ' ' + l.deal + ' 매물, ' + priceText(l) + ', 전용 ' + l.area + '제곱미터, ' + (l.direction || '') + ', ' + addrShort(l);
    return [
      { title: '첫 3줄 훅 (사진 카드 문구)', text: hook },
      { title: '캡션', text: cap },
      { title: '해시태그 20개', text: hashes(l, 20).join(' ') },
      { title: '이미지 대체텍스트 (접근성)', text: alt }
    ];
  }
  function chCommunity(l) {
    var f = featuresOf(l);
    var t = '[' + addrShort(l).split(' ').slice(-1)[0] + '] ' + (l.kind || '') + ' ' + l.deal + ' 매물 소개합니다';
    var body = [
      '안녕하세요. ' + ((state.office || {}).name || '공인중개사사무소') + '입니다.',
      '· 위치: ' + addrShort(l),
      '· 조건: ' + priceText(l) + ' / ' + areaText(l) + ' / ' + (l.floor || '') + ' / ' + (l.direction || ''),
      '· 특징: ' + (f.slice(0, 3).join(', ') || '현장 확인 완료') + ' · 입주 ' + (l.moveIn || '협의'),
      '· 문의: ' + ((state.office || {}).tel || '') + ' (' + ((state.office || {}).rep || '') + ' 공인중개사)',
      '',
      '매물 정보는 사정에 따라 달라질 수 있으니 방문 전 꼭 확인 부탁드립니다. 등기부등본·건축물대장 등 공부는 상담 시 함께 확인해 드립니다.',
      '※ 중개보조원 명함·연락처가 아닌 개업공인중개사 연락처입니다.'
    ].join('\n');
    return [
      { title: '제목', text: t },
      { title: '본문 5줄', text: body },
      { title: '태그', text: hashes(l, 5).join(' ') }
    ];
  }
  function byteLen(s) {
    var n = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); n += (c > 127 ? 2 : 1); } return n;
  }
  function smsBlock(label, body) { var b = byteLen(body); return { title: label + ' — ' + b + '바이트 (' + (b <= 90 ? 'SMS 90바이트 이내' : 'LMS 전송 필요') + ')', text: body, warn: b > 90 }; }
  function chSms(l) {
    var o = state.office || {};
    var short = '[' + (o.name || '부동산') + '] ' + l.title + ' ' + priceText(l) + ' ' + l.area + '㎡. 문의 ' + (o.tel || '');
    var detail = '[' + (o.name || '부동산') + '] ' + l.title + '\n' + priceText(l) + '\n' + areaText(l) + '\n' + (l.floor || '') + ' ' + (l.direction || '') + ' · 입주 ' + (l.moveIn || '협의') + '\n특징: ' + featuresOf(l).slice(0, 3).join(', ') + '\n문의: ' + (o.tel || '') + ' (' + (o.rep || '') + ' 공인중개사)';
    var visit = (state.tpl && state.tpl.name ? state.tpl.name + '님, ' : '고객님, ') + l.title + ' 임장 안내드립니다.\n일시: ' + (state.tpl && state.tpl.date ? state.tpl.date : '____년 __월 __일 __시') + '\n장소: ' + addrShort(l) + '\n' + priceText(l) + '\n문의: ' + (o.tel || '') + ' (' + (o.name || '') + ')';
    var out = [smsBlock('① 짧은 안내', short), smsBlock('② 상세 안내', detail), smsBlock('③ 임장 확정 안내', visit)];
    if (o.tel) { var rep = '[' + (o.name || '') + '] ' + (o.rep || '') + ' 공인중개사 · ' + o.tel + ' · 등록번호 ' + (o.regNo || ''); out.push(smsBlock('④ 사무소 고지(광고 표기용)', rep)); }
    return out;
  }
  function chShorts(l) {
    var f = featuresOf(l);
    var rows = [
      ['0~3초', '매물 외관·거실 클로즈업', (l.addr || '').split(' ').slice(-1)[0] + ' ' + l.deal + ' 매물, 3초면 충분합니다', '이런 조건 찾고 계셨다면 잠깐만 봐 주세요.'],
      ['3~10초', '현관→거실 이동', l.title + ' ' + priceText(l), '오늘 소개할 매물은 ' + l.title + '입니다. ' + priceText(l) + '입니다.'],
      ['10~18초', '거실·방·주방', '전용 ' + l.area + '㎡(' + (l.area / 3.305785).toFixed(1) + '평) · ' + (l.rooms || '') + '방 ' + (l.baths || '') + '욕실', '전용면적은 ' + l.area + '제곱미터, 방 ' + (l.rooms || '') + '개, 욕실 ' + (l.baths || '') + '개입니다.'],
      ['18~26초', '특징 장면 3컷', '포인트 3가지', featuresOf(l).slice(0, 3).join(' / ') || '현장에서 직접 확인한 매물입니다.'],
      ['26~33초', '창가·주차장', (l.direction || '') + ' · 입주 ' + (l.moveIn || '협의') + ' · 주차 ' + (l.parking || '—'), '방향은 ' + (l.direction || '현장 확인') + ', 입주는 ' + (l.moveIn || '협의') + ', 주차는 ' + (l.parking || '확인 필요') + '입니다.'],
      ['33~40초', '사무소 로고·연락처 카드', (state.office || {}).name + ' ' + (state.office || {}).tel, '자세한 상담은 ' + ((state.office || {}).name || '') + ', ' + ((state.office || {}).tel || '') + '로 연락 주세요.'],
      ['40~45초', '안내 자막', '매매·임대차 계약 전 등기부등본·건축물대장 확인 필수', '계약 전 공적장부와 현장 확인은 꼭 함께 하시기 바랍니다.']
    ];
    var txt = rows.map(function (r) { return '[' + r[0] + ']\n화면: ' + r[1] + '\n자막: ' + r[2] + '\n나레이션: ' + r[3]; }).join('\n\n');
    return [
      { title: '숏폼 대본 표 (세로형 9:16 · 45초)', table: rows, head: ['시간', '화면', '자막(1줄 16자 이내)', '나레이션'], copy: txt, copyLabel: '대본 전체 복사' },
      { title: '썸네일 문구 후보', text: '1) ' + (l.addr || '').split(' ').slice(-1)[0] + ' ' + l.deal + ' · ' + priceText(l) + '\n2) ' + (l.kind || '') + ' ' + l.area + '㎡ · ' + (l.direction || '') + '\n3) ' + l.title }
    ];
  }
  function chPrint(l) {
    var f = featuresOf(l);
    var head = '[' + l.deal + '] ' + l.title;
    if (head.length > 16) head = l.title.slice(0, 15);
    var pts = [priceText(l), areaText(l), (l.floor || '') + ' · ' + (l.direction || ''), '입주 ' + (l.moveIn || '협의') + ' · 주차 ' + (l.parking || '—')].concat(f.slice(0, 2)).slice(0, 5).map(function (x) { return '• ' + x; });
    var bar = (state.office || {}).name + ' | 개업공인중개사 ' + ((state.office || {}).rep || '') + ' | 등록번호 ' + ((state.office || {}).regNo || '') + ' | ' + ((state.office || {}).tel || '');
    var foot = '관리비: ' + mgmtText(l) + ' · 사용승인일: ' + (l.approval ? fmtDateKo(l.approval) : '—') + ' · 위반건축물: ' + (l.violation || '—') + '\n※ 본 광고는 매물 소개용이며, 계약 전 등기부등본·건축물대장 최신본을 확인하세요. 중개보수는 법정 한도 내 협의입니다.';
    return [
      { title: '헤드라인 (1줄)', text: head },
      { title: '포인트 5줄', text: pts.join('\n') },
      { title: '하단 사무소 바 (필수 명시사항)', text: bar },
      { title: '하단 고지', text: foot }
    ];
  }
  function chNotify(l) {
    var o = state.office || {};
    var head = '[' + l.deal + '] ' + l.title;
    if (head.length > 22) head = head.slice(0, 21) + '…';
    var body = [priceText(l) + ' · ' + areaText(l), (l.direction || '') + ' · 입주 ' + (l.moveIn || '협의'), featuresOf(l).slice(0, 2).join(' · ') || '현장 확인 완료 매물', '문의: ' + (o.tel || '')].join('\n');
    return [
      { title: '제목 (20자 안팎)', text: head },
      { title: '본문 4줄', text: body },
      { title: '버튼 문구 후보', text: '매물 자세히 보기 / 문의하기 / 상담 신청' },
      { title: '하단 고지', text: o.name + ' · ' + o.rep + ' 공인중개사 · ' + o.tel + ' · 등록번호 ' + o.regNo + '\n무료 안내 · 계약 전 공적장부 확인 필수' }
    ];
  }
  var GEN = { portal: chPortal, blog: chBlog, sns: chSns, community: chCommunity, sms: chSms, shorts: chShorts, print: chPrint, notify: chNotify };

  function renderChannelTabs() {
    $('channelTabs').innerHTML = BA.CHANNELS.map(function (c) {
      return '<button type="button" class="chan-btn' + (c.id === adsChannel ? ' is-active' : '') + '" data-channel="' + c.id + '"><svg class="ico" aria-hidden="true"><use href="#' + c.icon + '"></use></svg>' + esc(c.name) + '</button>';
    }).join('');
  }
  function renderAds() {
    if (!$('adsSelect').value) refreshSelects();
    renderChannelTabs();
    var ch = BA.CHANNELS.filter(function (c) { return c.id === adsChannel; })[0] || BA.CHANNELS[0];
    var l = listingById($('adsSelect').value);
    $('chanTitle').textContent = ch.name;
    $('chanBadge').textContent = ch.badge;
    $('chanLimit').textContent = ch.limit;
    $('chanDesc').textContent = ch.desc;
    $('adsSteps').innerHTML = ch.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    $('chanTip').innerHTML = '<b>팁</b> · ' + esc(ch.tip);
    if (!l) { $('adsOutput').innerHTML = '<div class="note">먼저 「매물 등록」에서 매물을 저장하세요.</div>'; currentOutputs = []; return; }
    currentOutputs = GEN[ch.id](l);
    $('adsOutput').innerHTML = currentOutputs.map(function (b, i) {
      var inner = '';
      if (b.table) {
        var head = b.head || null;
        inner = '<div class="table-scroll"><table class="out-table">' + (head ? '<thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' + b.table.map(function (r) {
          if (head) return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
          return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      } else {
        inner = '<div class="out-text' + (b.mono ? ' mono' : '') + '">' + esc(b.text) + '</div>';
      }
      return '<div class="out-block"><div class="out-head"><b>' + esc(b.title) + '</b><button type="button" class="btn btn-sm btn-soft" data-copy-out="' + i + '"><svg class="ico" aria-hidden="true"><use href="#ic-copy"></use></svg>' + esc(b.copyLabel || '복사') + '</button></div>' + inner + (b.warn ? '<div class="tiny" style="color:var(--coral)">※ 90바이트를 넘어 LMS로 보내야 합니다.</div>' : '') + '</div>';
    }).join('');
  }

  /* ============================================================
     SHIELD — 과태료 방어 스캐너
     ============================================================ */
  var FIX = {
    'r-super': '채광 좋은', 'r-guarantee': '가능합니다(확인 필요)', 'r-bait': '조건 확인', 'r-market': '실거래가 기준',
    'r-develop': '고시·공고 확인 필요', 'r-safe': '보증보험은 기관 심사 후 확인', 'r-title': '', 'r-mgmt': '관리비 월 ○○원(비목별)', 'r-pyeong': '', 'r-phone': ''
  };
  function safeAdFromListing(l) {
    var f = featuresOf(l);
    var o = state.office || {};
    var lines = [];
    lines.push('[' + l.deal + '] ' + l.title);
    lines.push('· 소재지: ' + (l.addr || '—'));
    lines.push('· 가격: ' + priceText(l));
    lines.push('· 면적: ' + areaText(l));
    lines.push('· 종류(용도): ' + (l.kind || '—') + (l.violation === '위반건축물' ? ' (위반건축물)' : '') + (l.unregistered === '미등기건물' ? ' (미등기건물)' : ''));
    lines.push('· 층수: ' + (l.floor || '—') + ' / 총 ' + (l.totalFloor || '—'));
    lines.push('· 방·욕실: ' + (l.rooms || '—') + '개 / ' + (l.baths || '—') + '개');
    lines.push('· 방향: ' + (l.direction || '—'));
    lines.push('· 사용승인일: ' + (l.approval ? fmtDateKo(l.approval) : '—'));
    lines.push('· 입주가능일: ' + (l.moveIn || '—'));
    lines.push('· 주차: ' + (l.parking || '—'));
    lines.push('· 관리비: ' + mgmtText(l));
    lines.push('· 특징: ' + (f.slice(0, 4).join(', ') || '현장 확인 완료'));
    lines.push('· ' + (o.name || '') + ' | 개업공인중개사 ' + (o.rep || '') + ' | 등록번호 ' + (o.regNo || '') + ' | ' + (o.tel || '') + ' | ' + (o.addr || ''));
    lines.push('※ 실제 조건은 현장 확인 후 안내드리며, 계약 전 등기부등본·건축물대장 최신본을 확인합니다.');
    return lines.join('\n');
  }
  function scanText(text) {
    var found = [];
    BA.RISK_RULES.forEach(function (r) {
      if (r.id === 'r-pyeong' && /㎡/.test(text)) { /* 평 표기가 있어도 ㎡가 함께 있으면 통과 */ if (!/\d+\s*평[^.]*$/.test('')) { /* fallthrough */ } }
      var re = new RegExp(r.re, r.flags || 'g'), m, n = 0, samples = [];
      while ((m = re.exec(text)) !== null && n < 20) { if (m.index === re.lastIndex) re.lastIndex++; n++; if (samples.indexOf(m[0]) === -1) samples.push(m[0]); }
      if (r.id === 'r-pyeong' && /㎡/.test(text) === false && n > 0) found.push({ rule: r, count: n, samples: samples });
      else if (r.id !== 'r-pyeong' && n > 0) found.push({ rule: r, count: n, samples: samples });
    });
    BA.RISK_CONTEXT.forEach(function (r) {
      if (r.test(text)) found.push({ rule: r, count: 1, samples: [] });
    });
    return found;
  }
  function requiredChecks(text) {
    var l = uiListing('shieldId');
    var useListing = $('shieldUseListing') ? $('shieldUseListing').checked : true;
    var o = state.office || {};
    var isLand = l && l.kind === '토지';
    var keys = BA.REQUIRED.filter(function (r) { return !(isLand && r.group === 'object' && BA.REQUIRED_LAND.indexOf(r.key) === -1); });
    var items = keys.map(function (r) {
      var ok = false, val = '';
      if (r.group === 'office') {
        var map = { officeName: o.name, officeAddr: o.addr, officeTel: o.tel, officeReg: o.regNo, officeRep: o.rep };
        val = map[r.key] || '';
        ok = has(val);
        if (ok && useListing && text && text.trim()) { /* 문구에 없어도 매물에 연결해 자동 첨부되므로 통과 */ }
      } else {
        if (!useListing) { ok = true; val = '(매물 점검 끔)'; }
        else if (!l) { ok = false; val = '매물 없음'; }
        else {
          switch (r.key) {
            case 'addr': ok = has(l.addr); val = l.addr; break;
            case 'area': ok = num(l.area) > 0; val = l.area ? l.area + '㎡' : ''; break;
            case 'price': ok = l.deal === '매매' ? num(l.price) > 0 : (num(l.deposit) > 0 || num(l.monthly) > 0); val = priceText(l); break;
            case 'use': ok = has(l.kind) && has(l.violation); val = (l.kind || '') + (l.violation === '위반건축물' ? '·위반건축물' : ''); break;
            case 'deal': ok = has(l.deal); val = l.deal; break;
            case 'totalFloor': ok = has(l.totalFloor); val = l.totalFloor; break;
            case 'moveIn': ok = has(l.moveIn); val = l.moveIn; break;
            case 'rooms': ok = has(l.rooms) && has(l.baths); val = (l.rooms || '?') + '개/' + (l.baths || '?') + '개'; break;
            case 'approval': ok = has(l.approval); val = l.approval; break;
            case 'parking': ok = has(l.parking); val = l.parking; break;
            case 'mgmt':
              ok = has(l.mgmtType) && l.mgmtType !== '확인 필요' && (l.mgmtType !== '정액' || num(l.mgmtTotal) < 100000 || MGMT_LABELS.some(function (m) { return num(l.mgmt && l.mgmt[m[0]]) > 0; }));
              val = mgmtText(l); break;
            case 'direction': ok = has(l.direction) && /(기준|주출입구|거실|안방|주실)/.test(l.direction); val = l.direction; break;
            case 'violation': ok = has(l.violation); val = l.violation; break;
            default: ok = false;
          }
        }
      }
      return { rule: r, ok: ok, val: val || '' };
    });
    return items;
  }
  function highlight(text, samples) {
    var out = esc(text);
    samples.forEach(function (s) {
      if (!s) return;
      var e = esc(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try { out = out.replace(new RegExp(e, 'g'), '<span class="is-mark">' + esc(s) + '</span>'); } catch (err) {}
    });
    return out;
  }
  function renderShield(resetText) {
    if (!$('shieldSelect').value) refreshSelects();
    if (resetText) $('shieldText').value = state.shieldText || '';
    $('shieldUseListing').checked = state.shieldUseListing !== false;
    var text = $('shieldText').value || '';
    var found = scanText(text);
    var reqs = requiredChecks(text);
    var missReq = reqs.filter(function (r) { return !r.ok; });

    var penalty = 0;
    found.forEach(function (f) {
      var r = f.rule;
      if (r.id === 'r-title') penalty += 12; else if (['r-mgmt', 'r-pyeong', 'r-phone'].indexOf(r.id) !== -1 || r.type === '표시방법') penalty += 8; else penalty += 15;
      penalty = Math.min(penalty, 60);
    });
    penalty += Math.min(missReq.length * 4, 32);
    var score = Math.max(0, Math.min(100, 100 - penalty));
    $('scoreVal').textContent = score;
    var ring = $('scoreRing');
    ring.style.setProperty('--p', String(score));
    ring.style.setProperty('--ring', score >= 90 ? '#0d9488' : score >= 70 ? '#d97706' : '#e11d48');
    var gradeEl = $('scoreGrade');
    gradeEl.className = 'grade ' + (score >= 90 ? 'safe' : score >= 70 ? 'warn' : 'danger');
    gradeEl.textContent = score >= 90 ? '안심 — 큰 위험 신호 없음' : score >= 70 ? '주의 — 수정할 항목이 있습니다' : '위험 — 등록 전 반드시 수정하세요';
    $('scoreSummary').textContent = '위험 문구 ' + found.length + '건 · 누락 명시사항 ' + missReq.length + '건 · 감점 ' + penalty + '점';
    var maxPen = found.reduce(function (a, f) {
      var m = /(\d+)\s*만원/.exec(f.rule.penalty || ''); return Math.max(a, m ? +m[1] : 0);
    }, 0);
    $('scorePenalty').innerHTML = maxPen ? '법령상 최대 참고치 <b>' + maxPen + '만원</b> (실제 부과·감경은 위반 정도에 따라 달라짐)' : '법령상 최대 참고치 해당 없음';

    $('riskCount').textContent = found.length + '건';
    if (!text.trim()) {
      $('shieldIssues').innerHTML = '<div class="note">광고 문구를 입력하면 그 즉시 위험 표현을 찾아냅니다. 「샘플 위험 문구 넣기」로 먼저 체험해 보세요.</div>';
    } else if (!found.length) {
      $('shieldIssues').innerHTML = '<div class="issue safe"><div class="is-head"><svg class="ico" aria-hidden="true" style="width:1.3em;height:1.3em"><use href="#ic-check"></use></svg><b>위험 표현이 발견되지 않았습니다</b></div><div class="is-why">그래도 명시사항 누락과 실제 사실관계(가격·면적·용도·위반건축물)는 원문으로 다시 확인하세요.</div></div>';
    } else {
      $('shieldIssues').innerHTML = found.map(function (f, i) {
        var r = f.rule;
        var sampleTxt = f.samples.length ? ' · 검출: ' + f.samples.map(function (s) { return '<span class="is-mark">' + esc(s) + '</span>'; }).join(' ') : '';
        return '<div class="issue"><div class="is-head"><span class="chip ' + (r.type === '과장·최상급' || r.type === '허위·호객' ? 'chip-coral' : r.type === '보장·단정' ? 'chip-coral' : 'chip-amber') + '">' + esc(r.type) + '</span><b>' + esc(r.label) + '</b><span class="chip chip-gray">' + esc(r.penalty) + '</span></div>' +
          '<div class="is-why">' + esc(r.why) + sampleTxt + '</div>' +
          '<div class="tiny dim" style="margin-top:2px">근거: ' + esc(r.law) + '</div>' +
          '<div class="is-safe">안전 대안: ' + esc(r.safe) + '</div>' +
          '<div class="is-actions"><button type="button" class="btn btn-sm btn-mint" data-fix="' + i + '">안전 문구로 치환</button><button type="button" class="btn btn-sm btn-ghost" data-fixdel="' + i + '">이 표현 지우기</button></div></div>';
      }).join('');
      window.__shieldFound = found;
    }

    $('reqCount').textContent = (reqs.length - missReq.length) + ' / ' + reqs.length;
    $('shieldRequired').innerHTML = reqs.map(function (r) {
      return '<div class="req-item ' + (r.ok ? 'ok' : 'miss') + '" title="' + esc(r.rule.hint) + '"><svg class="ico" aria-hidden="true"><use href="#' + (r.ok ? 'ic-check' : 'ic-warn') + '"></use></svg><span>' + esc(r.rule.label) + (r.ok ? '' : ' <b>누락</b>') + '</span></div>';
    }).join('');
    var isLand = uiListing('shieldId') && uiListing('shieldId').kind === '토지';
    $('shieldReqHint').textContent = (isLand ? '토지 매물은 명시사항 5종(소재지·면적·가격·지목·거래형태)만 점검합니다. ' : '건축물 기준 명시사항은 중개사무소 5종 + 중개대상물 13종입니다. ') + '누락 항목은 공인중개사법 제51조 제3항에 따라 100만원 이하 과태료 대상입니다. 매물 정보를 채우거나 문구에 직접 적으면 통과로 바뀝니다.';
    state.shieldText = text;
    state.shieldUseListing = $('shieldUseListing').checked;
    saveState();
  }

  /* ============================================================
     CALC
     ============================================================ */
  function calcArea() {
    if (calcing) return; calcing = true;
    var src = document.activeElement && document.activeElement.id;
    var m2 = num($('cM2').value), py = num($('cPy').value);
    if (src === 'cM2') { py = m2 ? m2 / 3.305785 : 0; $('cPy').value = py ? py.toFixed(2) : ''; }
    else if (src === 'cPy') { m2 = py ? py * 3.305785 : 0; $('cM2').value = m2 ? m2.toFixed(2) : ''; }
    else if (!m2 && py) { m2 = py * 3.305785; $('cM2').value = m2.toFixed(2); }
    var price = num($('cPriceForPyeong').value);
    var out = '<div class="row-kv"><span>㎡</span><b>' + (m2 ? m2.toFixed(2) + '㎡' : '—') + '</b></div>' +
      '<div class="row-kv"><span>평</span><b>' + (py ? py.toFixed(2) + '평' : '—') + '</b></div>';
    if (m2 && price && py) {
      out += '<div class="row-kv"><span>평당 가격</span><b>' + fmt(price / py) + '만원 / 평</b></div>' +
        '<div class="row-kv"><span>3.3㎡당 가격</span><b>' + fmt(price / (m2 / 3.305785)) + '만원</b></div>';
    }
    $('calcAreaOut').innerHTML = out;
    calcing = false;
  }
  function calcMgmt() {
    var ids = { general: 'cmGeneral', elec: 'cmElec', water: 'cmWater', gas: 'cmGas', heat: 'cmHeat', net: 'cmNet', tv: 'cmTv', etc: 'cmEtc' };
    var total = 0, parts = [];
    MGMT_LABELS.forEach(function (m) { var v = num($(ids[m[0]]).value); total += v; if (v > 0) parts.push(m[1] + ' ' + fmt(v) + '원'); });
    var warn = total >= 100000 && !parts.length ? '<div class="row-kv" style="color:#b45309"><span>주의</span><b>정액 10만원 이상 — 비목별 표시 필요</b></div>' : '';
    var text = '관리비 월 ' + fmt(total) + '원' + (parts.length ? ' (' + parts.join(' · ') + ')' : '');
    $('calcMgmtOut').innerHTML = '<b class="big">' + fmt(total) + '원</b><div class="row-kv"><span>비목 합계</span><b>' + parts.length + '개 비목</b></div>' + warn +
      '<div class="out-text" style="margin-top:6px">' + esc(text) + '</div>';
    window.__mgmtCopy = text;
  }
  function calcFee() {
    var kind = $('cfKind').value, deal = $('cfDeal').value;
    var deposit = num($('cfDeposit').value), monthly = num($('cfMonthly').value), price = num($('cfPrice').value), vat = num($('cfVat').value);
    var value, formula;
    if (deal === 'sale') { value = price || deposit; formula = '거래금액 = ' + fmt(value) + '만원'; }
    else {
      if (monthly > 0) {
        var v100 = deposit + monthly * 100;
        if (v100 < 5000) { value = deposit + monthly * 70; formula = '환산보증금 = 보증금 + 월세×70 = ' + fmt(value) + '만원 (100배 계산값 ' + fmt(v100) + '만원 < 5,000만원)'; }
        else { value = v100; formula = '환산보증금 = 보증금 + 월세×100 = ' + fmt(value) + '만원'; }
      } else { value = deposit; formula = '거래금액 = 보증금 ' + fmt(value) + '만원'; }
    }
    var table = (BA.FEE_RULES[kind] && BA.FEE_RULES[kind][deal]) || BA.FEE_RULES.housing.lease;
    var rate = 0, cap = null;
    for (var i = 0; i < table.length; i++) { if (value < table[i][0]) { rate = table[i][1]; cap = table[i][2]; break; } }
    var raw = value * rate / 100;
    var fee = (cap !== null && raw > cap) ? cap : raw;
    var feeVat = vat ? fee * (1 + vat / 100) : fee;
    var note = kind === 'officetel' ? '오피스텔(전용 85㎡ 이하 주거용 요건 충족 가정) — 요건 미충족 또는 85㎡ 초과 시 0.9%' : kind === 'other' ? '주택 외 중개대상물(상가·토지·빌딩 등) — 상한요율 0.9%' : '주택(아파트·연립·다세대·단독·다가구) — 시·도 조례에 따라 요율이 달라질 수 있음';
    $('calcFeeOut').innerHTML = '<b class="big">' + fmt(feeVat) + '만원' + (vat ? ' (부가세 포함)' : '') + '</b>' +
      '<div class="row-kv"><span>적용 요율</span><b>' + rate + '%' + (cap ? ' · 한도 ' + cap + '만원' : '') + '</b></div>' +
      '<div class="row-kv"><span>산식</span><b>' + esc(formula) + ' × ' + rate + '%' + (cap !== null && raw > cap ? ' → 한도 적용' : '') + '</b></div>' +
      '<div class="row-kv"><span>부가세 별도 시</span><b>' + fmt(fee) + '만원' + (vat ? ' + 세액 ' + fmt(fee * vat / 100) + '만원' : '') + '</b></div>';
    $('calcFeeNote').textContent = note + ' · 공인중개사법 시행규칙 별표 1·제20조의 한도 요율 기준 참고 계산입니다.';
  }
  function calcYield() {
    var dep = num($('cvDeposit').value), mon = num($('cvMonthly').value), rate = num($('cvRate').value), jeon = num($('cvJeonse').value);
    var price = num($('cvPrice').value), cost = num($('cvCost').value), vac = num($('cvVac').value);
    var html = '';
    if (jeon > 0 && mon > 0 && jeon > dep) {
      var realRate = mon * 12 / (jeon - dep) * 100;
      html += '<div class="row-kv"><span>현재 조건의 전환율</span><b>' + realRate.toFixed(2) + '%</b></div>';
    }
    if (rate > 0 && mon > 0) {
      var conv = dep + mon * 12 / (rate / 100);
      html += '<div class="row-kv"><span>전환율 ' + rate + '% 기준 전세 환산 보증금</span><b>' + fmt(conv) + '만원</b></div>';
    }
    if (price > 0 && mon > 0) {
      var gross = mon * 12 / price * 100;
      var invest = Math.max(price - dep, 1);
      var net = (mon * 12 * (1 - vac / 100) - cost) / invest * 100;
      html += '<div class="row-kv"><span>표면 임대수익률(연 월세 ÷ 매매가)</span><b>' + gross.toFixed(2) + '%</b></div>' +
        '<div class="row-kv"><span>순수익률(공실·비용 반영 ÷ 투자금)</span><b>' + net.toFixed(2) + '%</b></div>' +
        '<div class="row-kv"><span>투자금(매매가 − 보증금)</span><b>' + fmt(invest) + '만원</b></div>';
    }
    if (!html) html = '<div class="tiny dim">보증금·월세·전환율 또는 매매가를 입력하면 전환율과 임대수익률을 계산합니다.</div>';
    $('calcYieldOut').innerHTML = html;
  }

  /* ============================================================
     BRIEF — 브리핑 시트 · 응대 · 체크리스트
     ============================================================ */
  function maskText(s) {
    return String(s || '').replace(/(^|[^\d-])(01[016789]|070|0[2-6]\d)[-\s.]?(\d{3,4})[-\s.]?(\d{4})(?![\d-])/g, '$1$2-****-$4');
  }
  function renderBrief() {
    if (!$('briefSelect').value) refreshSelects();
    var l = listingById($('briefSelect').value);
    var mask = $('briefMask').value === '1';
    var o = state.office || {};
    var box = $('briefSheet');
    if (!l) { box.innerHTML = '<div class="note">브리핑 시트를 만들 매물을 선택하세요.</div>'; return; }
    var f = featuresOf(l);
    var rows = [
      ['소재지', addrShort(l)], ['전용 / 공급면적', areaText(l)], ['가격', priceText(l)],
      ['층 / 총층', (l.floor || '—') + ' / ' + (l.totalFloor || '—')], ['방 / 욕실', (l.rooms || '—') + '개 / ' + (l.baths || '—') + '개'],
      ['방향', l.direction || '—'], ['사용승인일', l.approval ? fmtDateKo(l.approval) : '—'], ['입주가능일', l.moveIn || '—'],
      ['주차', l.parking || '—'], ['관리비', mgmtText(l)], ['중개대상물 종류', (l.kind || '—') + (l.violation === '위반건축물' ? ' · 위반건축물' : '') + (l.unregistered === '미등기건물' ? ' · 미등기건물' : '')], ['위반건축물 여부', l.violation || '—']
    ];
    var orgLines = [o.name, (o.rep ? o.rep + ' 공인중개사' : ''), (o.regNo ? '등록번호 ' + o.regNo : ''), o.tel, o.addr].filter(Boolean).join('<br>');
    var money = priceText(l);
    box.innerHTML =
      '<div class="bs-top"><div><span class="chip chip-blue">매물 브리핑 시트</span><h2>' + esc(l.title) + '</h2><div class="tiny dim">' + esc(addrShort(l)) + '</div></div><div class="bs-org">' + esc(o.name || '') + '<br>' + esc(o.rep || '') + ' 공인중개사<br>등록번호 ' + esc(o.regNo || '') + '<br>' + esc(o.tel || '') + '<br>' + esc(o.addr || '') + '</div></div>' +
      '<div class="bs-price">' + esc(money) + '</div>' +
      '<div class="bs-tags"><span class="chip chip-teal">' + esc(l.kind || '') + '</span><span class="chip chip-blue">' + esc(l.deal) + '</span>' + (l.direction ? '<span class="chip">' + esc(l.direction) + '</span>' : '') + (l.moveIn ? '<span class="chip">입주 ' + esc(l.moveIn) + '</span>' : '') + '</div>' +
      '<table class="bs-table"><tbody>' + rows.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h4 style="margin:8px 0 4px">이런 점이 좋습니다</h4><ul class="bs-points">' + (f.length ? f.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li>현장에서 직접 확인한 매물입니다.</li>') + '</ul>' +
      '<div class="bs-note">계약 전 꼭 확인하세요 · 등기부등본·건축물대장 최신본, 실제 현장 상태, 관리비 부과 내역, 선순위 보증금(임대차), 전입신고·확정일자 가능 여부. 중개보수는 법정 한도 내 협의입니다.</div>' +
      '<div class="bs-foot">본 자료는 매물 소개 참고 자료이며 법적 효력이 없습니다. 광고 명시사항은 공인중개사법에 따라 표시했습니다. ' + (mask ? '※ 개인정보 마스킹 적용. ' : '') + '작성일 ' + todayStr() + ' · ' + esc(o.name || '') + ' · ' + esc(o.rep || '') + ' 공인중개사 · ' + esc(o.tel || '') + '</div>';
    if (mask) box.innerHTML = maskText(box.innerHTML);
  }
  function briefPlainText() {
    var sheet = $('briefSheet');
    return sheet ? sheet.innerText : '';
  }
  function fillTplSelects() {
    var sel = $('tplSelect'); if (!sel || sel.options.length) return;
    sel.innerHTML = BA.TEMPLATES.map(function (t) { return '<option value="' + t.id + '">' + esc(t.title) + '</option>'; }).join('');
  }
  function renderTpl() {
    fillTplSelects();
    var tpl = BA.TEMPLATES.filter(function (t) { return t.id === state.tpl.id; })[0] || BA.TEMPLATES[0];
    $('tplSelect').value = tpl.id;
    $('tplName').value = state.tpl.name || ''; $('tplMoney').value = state.tpl.money || ''; $('tplDate').value = state.tpl.date || '';
    var l = listingById($('tplListing').value) || listingById(state.ui.tplListing);
    var o = state.office || {};
    var map = {
      '{고객}': state.tpl.name || '고객', '{금액}': state.tpl.money || (l ? priceText(l) : '금액'), '{날짜}': state.tpl.date || todayStr(),
      '{매물}': l ? l.title : '매물', '{사무소}': o.name || '중개사무소', '{담당}': o.rep ? o.rep + ' 공인중개사' : '담당자'
    };
    var out = tpl.body;
    Object.keys(map).forEach(function (k) { out = out.split(k).join(map[k]); });
    $('tplWhen').textContent = '언제 쓰나요? ' + tpl.when;
    $('tplOut').textContent = out;
    window.__tplOut = out;
  }
  function renderChecklists() {
    var box = $('checkVisit');
    box.innerHTML = BA.CHECK_VISIT.map(function (t, i) {
      return '<label class="check"><input type="checkbox" data-check="visit" data-key="' + i + '"' + (state.checks.visit[i] ? ' checked' : '') + '><span>' + esc(t) + '</span></label>';
    }).join('');
    var pb = $('checkPhoto');
    pb.innerHTML = BA.CHECK_PHOTO.map(function (g) {
      return '<div><div class="chip chip-violet" style="margin-bottom:4px">' + esc(g.group) + '</div>' + g.items.map(function (t, i) {
        var k = g.group + '-' + i;
        return '<label class="check"><input type="checkbox" data-check="photo" data-key="' + esc(k) + '"' + (state.checks.photo[k] ? ' checked' : '') + '><span>' + esc(t) + '</span></label>';
      }).join('') + '</div>';
    }).join('');
    var cb = $('checkConfirm');
    cb.innerHTML = BA.CHECK_CONFIRM.map(function (g) {
      return '<div><div class="chip chip-teal" style="margin-bottom:4px">' + esc(g.group) + '</div>' + g.items.map(function (t, i) {
        var k = g.group + '-' + i;
        return '<label class="check"><input type="checkbox" data-check="confirm" data-key="' + esc(k) + '"' + (state.checks.confirm[k] ? ' checked' : '') + '><span>' + esc(t) + '</span></label>';
      }).join('') + '</div>';
    }).join('');
    updateConfirmProgress();
  }
  function updateConfirmProgress() {
    var total = 0, done = 0;
    BA.CHECK_CONFIRM.forEach(function (g) { g.items.forEach(function (t, i) { total++; if (state.checks.confirm[g.group + '-' + i]) done++; }); });
    var el = $('confirmProgress'); if (el) el.textContent = done + ' / ' + total;
  }

  /* ============================================================
     BOARD
     ============================================================ */
  function renderBoard() {
    var board = $('statusBoard');
    board.innerHTML = BA.STATUS.map(function (st) {
      var items = state.listings.filter(function (l) { return (l.status || '등록중') === st; });
      return '<div class="board-col"><h4><span>' + esc(st) + '</span><span class="chip chip-gray">' + items.length + '</span></h4>' + (items.length ? items.map(function (l) {
        var idx = BA.STATUS.indexOf(st);
        return '<div class="board-card"><div class="bc-title">' + esc(l.title) + '</div><div class="bc-sub">' + esc(priceText(l)) + '</div><div class="bc-sub">' + esc(areaText(l)) + '</div>' +
          '<div class="bc-actions">' + (idx > 0 ? '<button type="button" data-move="' + esc(l.id) + '" data-dir="-1">◀</button>' : '') + (idx < BA.STATUS.length - 1 ? '<button type="button" data-move="' + esc(l.id) + '" data-dir="1">다음 ▶</button>' : '') + '<button type="button" data-edit-go="' + esc(l.id) + '">수정</button></div></div>';
      }).join('') : '<div class="tiny dim" style="padding:4px">없음</div>') + '</div>';
    }).join('');

    var rows = [];
    state.listings.forEach(function (l) {
      [['expireDate', '광고 종료'], ['leaseEnd', '계약 만기']].forEach(function (pair) {
        var dd = diffDays(l[pair[0]]); if (dd === null) return;
        rows.push({ l: l, label: pair[1], date: l[pair[0]], dd: dd });
      });
    });
    rows.sort(function (a, b) { return a.dd - b.dd; });
    $('ddayList').innerHTML = rows.length ? rows.map(function (r) {
      return '<div class="list-row"><div class="lr-main"><div class="lr-title">' + esc(r.l.title) + '</div><div class="lr-sub">' + r.label + ' · ' + fmtDateKo(r.date) + ' · ' + esc(priceText(r.l)) + ' · ' + esc(r.l.status || '') + '</div></div>' + ddayChip(r.date) + '<button type="button" class="btn btn-sm btn-soft" data-ads="' + esc(r.l.id) + '">다시 광고</button></div>';
    }).join('') : '<div class="note">매물의 광고 종료일·계약 만기일을 입력하면 여기에 D-Day가 정렬됩니다.</div>';
    updateConfirmProgress();
  }
  function moveStatus(id, dir) {
    var l = listingById(id); if (!l) return;
    var i = BA.STATUS.indexOf(l.status || '등록중'); i = Math.max(0, Math.min(BA.STATUS.length - 1, i + dir));
    l.status = BA.STATUS[i]; l.updatedAt = Date.now();
    saveState(); renderBoard(); renderHome(); toast('상태를 「' + l.status + '」로 바꿨습니다');
  }

  /* ============================================================
     ABOUT
     ============================================================ */
  function renderAbout() {
    $('compareTable').querySelector('tbody').innerHTML = BA.COMPARE.map(function (c) {
      return '<tr><td>' + esc(c.f) + '</td><td>' + esc(c.theirs) + '</td><td><b>' + esc(c.ours) + '</b></td></tr>';
    }).join('');
    $('benchTable').querySelector('tbody').innerHTML = BA.BENCH.map(function (b) {
      return '<tr><td>' + esc(b.name) + '</td><td>' + esc(b.region) + '</td><td>' + esc(b.focus) + '</td><td>' + esc(b.price) + '</td><td>' + esc(b.strength) + '</td><td>' + esc(b.limit) + '</td><td>' + esc(b.ours) + '</td></tr>';
    }).join('');
    $('factList').innerHTML = BA.FACTS.map(function (f) {
      return '<div class="fact"><b>' + esc(f.k) + '</b><span>' + esc(f.v) + ' <span class="chip ' + (f.tag === '일치' || f.tag === '확인' ? 'chip-teal' : 'chip-amber') + '">' + esc(f.tag) + '</span></span></div>';
    }).join('');
    $('faqList').innerHTML = BA.FAQ.map(function (f) {
      return '<div class="faq-item"><b>Q. ' + esc(f.q) + '</b><span>' + esc(f.a) + '</span></div>';
    }).join('');
    $('sourceList').innerHTML = BA.SOURCES.map(function (s) {
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a></li>';
    }).join('');
  }

  /* ============================================================
     FONT · BACKUP · INIT
     ============================================================ */
  function applyFont(level) {
    level = Math.max(0, Math.min(2, Number(level) || 0));
    document.documentElement.setAttribute('data-font', String(level));
    qsa('.font-toggle button').forEach(function (b) { b.classList.toggle('on', Number(b.getAttribute('data-font')) === level); });
    state.fontLevel = level; saveState();
  }
  function backup() {
    var data = JSON.stringify(state, null, 2);
    download('broker-assist-1st-backup-' + todayStr() + '.json', data, 'application/json;charset=utf-8');
    toast('백업 파일을 내려받았습니다');
  }
  function restoreFromFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.listings)) throw new Error('형식 오류');
        if (!confirm('현재 데이터를 덮어쓰고 백업 파일로 복원할까요? (매물 ' + data.listings.length + '건)')) return;
        var d = defaultState();
        state = {
          version: 1, fontLevel: data.fontLevel || 0, office: data.office || d.office, listings: data.listings,
          checks: data.checks || d.checks, ui: data.ui || d.ui, shieldText: data.shieldText || '', shieldUseListing: data.shieldUseListing !== false, tpl: data.tpl || d.tpl
        };
        state.checks.visit = state.checks.visit || {}; state.checks.photo = state.checks.photo || {}; state.checks.confirm = state.checks.confirm || {};
        editingId = null; saveState(); applyFont(state.fontLevel); renderAll(); toast('복원했습니다 — 매물 ' + state.listings.length + '건');
      } catch (e) { toast('복원 실패: JSON 백업 파일 형식이 아닙니다'); }
    };
    reader.readAsText(file);
  }
  function renderAll() {
    refreshSelects();
    renderHome();
    renderListingList();
    fillListingForm(editingId ? listingById(editingId) : null);
    renderAds();
    renderShield(false);
    calcArea(); calcMgmt(); calcFee(); calcYield();
    renderBrief(); renderTpl();
    renderChecklists();
    renderBoard();
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button, [data-go]') : null;
      if (!t) return;
      var tab = t.getAttribute('data-tab'); if (tab) { switchTab(tab); return; }
      var go = t.getAttribute('data-go'); if (go) { switchTab(go); return; }
      var ch = t.getAttribute('data-channel'); if (ch) { adsChannel = ch; renderAds(); return; }
      var co = t.getAttribute('data-copy-out'); if (co !== null) { var b = currentOutputs[+co]; if (b) copyText(b.copy || b.text || ''); return; }
      var ed = t.getAttribute('data-edit'); if (ed) { editingId = ed; fillListingForm(listingById(ed)); switchTab('listing', { noScroll: true }); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      var ads = t.getAttribute('data-ads'); if (ads) { state.ui.adsId = ads; saveState(); refreshSelects(); $('adsSelect').value = ads; switchTab('ads'); return; }
      var sh = t.getAttribute('data-shield'); if (sh) { state.ui.shieldId = sh; saveState(); refreshSelects(); $('shieldSelect').value = sh; switchTab('shield'); return; }
      var br = t.getAttribute('data-brief'); if (br) { state.ui.briefId = br; saveState(); refreshSelects(); $('briefSelect').value = br; switchTab('brief'); return; }
      var del = t.getAttribute('data-del'); if (del) { deleteListing(del); return; }
      var mv = t.getAttribute('data-move'); if (mv) { moveStatus(mv, Number(t.getAttribute('data-dir'))); return; }
      var eg = t.getAttribute('data-edit-go'); if (eg) { editingId = eg; switchTab('listing'); fillListingForm(listingById(eg)); return; }
      var fx = t.getAttribute('data-fix'); if (fx !== null) { applyFix(+fx, false); return; }
      var fxd = t.getAttribute('data-fixdel'); if (fxd !== null) { applyFix(+fxd, true); return; }
    });

    qsa('.font-toggle button').forEach(function (b) { b.addEventListener('click', function () { applyFont(b.getAttribute('data-font')); }); });

    $('btnSaveListing').addEventListener('click', function () { saveListing(false); });
    $('btnSaveAndAds').addEventListener('click', function () { saveListing(true); });
    $('btnResetForm').addEventListener('click', function () { editingId = null; fillListingForm(null); toast('새 매물 입력으로 비웠습니다'); });
    $('lArea').addEventListener('input', updateAreaReadout);

    $('adsSelect').addEventListener('change', function () { state.ui.adsId = this.value; saveState(); renderAds(); });

    $('shieldSelect').addEventListener('change', function () { state.ui.shieldId = this.value; saveState(); renderShield(false); });
    $('shieldText').addEventListener('input', debounce(function () { renderShield(false); }, 120));
    $('shieldUseListing').addEventListener('change', function () { state.shieldUseListing = this.checked; saveState(); renderShield(false); });
    $('btnShieldSample').addEventListener('click', function () { $('shieldText').value = BA.SAMPLE_AD; renderShield(false); toast('샘플 위험 문구를 넣었습니다'); });
    $('btnShieldClear').addEventListener('click', function () { $('shieldText').value = ''; renderShield(false); });
    $('btnShieldFromListing').addEventListener('click', function () {
      var l = listingById($('shieldSelect').value); if (!l) { toast('매물을 먼저 선택하세요'); return; }
      $('shieldText').value = safeAdFromListing(l); renderShield(false); toast('매물 정보로 안전 문구를 만들었습니다');
    });
    $('btnShieldCopy').addEventListener('click', function () {
      var text = $('shieldText').value || '';
      var found = scanText(text); var reqs = requiredChecks(text); var miss = reqs.filter(function (r) { return !r.ok; });
      var lines = ['[중개보조 1번지 과태료 방어 점검 결과]', '방어 점수: ' + $('scoreVal').textContent + '점 — ' + $('scoreGrade').textContent, '위험 문구 ' + found.length + '건 · 누락 명시사항 ' + miss.length + '건'];
      found.forEach(function (f) { lines.push('- [' + f.rule.type + '] ' + f.rule.label + ' (' + f.rule.penalty + ') ' + f.rule.law); });
      miss.forEach(function (m) { lines.push('- 누락: ' + m.rule.label + ' (' + m.rule.law + ')'); });
      lines.push('※ 참고용 점검이며 법률 자문·과태료 면책이 아닙니다.');
      copyText(lines.join('\n'), '점검 결과를 복사했습니다');
    });

    ['cM2', 'cPy', 'cPriceForPyeong'].forEach(function (id) { $(id).addEventListener('input', calcArea); });
    ['cmGeneral', 'cmElec', 'cmWater', 'cmGas', 'cmHeat', 'cmNet', 'cmTv', 'cmEtc'].forEach(function (id) { $(id).addEventListener('input', calcMgmt); });
    $('btnMgmtCopy').addEventListener('click', function () { copyText(window.__mgmtCopy || '', '관리비 표기 문구를 복사했습니다'); });
    ['cfKind', 'cfDeal', 'cfDeposit', 'cfMonthly', 'cfPrice', 'cfVat'].forEach(function (id) { $(id).addEventListener('input', calcFee); $(id).addEventListener('change', calcFee); });
    ['cvDeposit', 'cvMonthly', 'cvRate', 'cvJeonse', 'cvPrice', 'cvCost', 'cvVac'].forEach(function (id) { $(id).addEventListener('input', calcYield); });

    $('briefSelect').addEventListener('change', function () { state.ui.briefId = this.value; saveState(); renderBrief(); });
    $('briefMask').addEventListener('change', renderBrief);
    $('btnBriefPrint').addEventListener('click', function () { document.body.classList.add('printing'); window.print(); setTimeout(function () { document.body.classList.remove('printing'); }, 600); });
    window.addEventListener('afterprint', function () { document.body.classList.remove('printing'); });
    $('btnBriefCopy').addEventListener('click', function () { copyText(briefPlainText(), '브리핑 문구를 복사했습니다'); });

    $('tplSelect').addEventListener('change', function () { state.tpl.id = this.value; saveState(); renderTpl(); });
    $('tplListing').addEventListener('change', function () { state.ui.tplListing = this.value; saveState(); renderTpl(); });
    ['tplName', 'tplMoney', 'tplDate'].forEach(function (id) { $(id).addEventListener('input', function () { state.tpl[{ tplName: 'name', tplMoney: 'money', tplDate: 'date' }[id]] = this.value; saveState(); renderTpl(); }); });
    $('btnTplCopy').addEventListener('click', function () { copyText(window.__tplOut || '', '응대 문구를 복사했습니다'); });

    document.addEventListener('change', function (e) {
      var cb = e.target.closest ? e.target.closest('input[data-check]') : null;
      if (!cb) return;
      var kind = cb.getAttribute('data-check'), key = cb.getAttribute('data-key');
      state.checks[kind][key] = cb.checked; saveState(); updateConfirmProgress();
    });

    $('btnBackup').addEventListener('click', backup);
    $('fileRestore').addEventListener('change', function () { restoreFromFile(this.files[0]); this.value = ''; });
    $('btnResample').addEventListener('click', function () {
      if (!confirm('샘플 매물 3건으로 되돌릴까요? 현재 매물·체크 상태가 바뀝니다.')) return;
      var s = BA.makeSample(); state.office = s.office; state.listings = s.listings; state.checks = { visit: {}, photo: {}, confirm: {} }; editingId = null;
      state.ui = { adsId: s.listings[0].id, shieldId: s.listings[0].id, briefId: s.listings[0].id, tplListing: s.listings[0].id };
      saveState(); renderAll(); toast('샘플을 다시 불러왔습니다');
    });
    $('btnClearAll').addEventListener('click', function () {
      if (!confirm('모든 매물과 기록을 이 기기에서 지울까요? 되돌릴 수 없습니다.')) return;
      state.listings = []; state.checks = { visit: {}, photo: {}, confirm: {} }; state.shieldText = ''; editingId = null;
      state.ui = { adsId: null, shieldId: null, briefId: null, tplListing: null };
      saveState(); renderAll(); toast('전체 데이터를 비웠습니다');
    });

    document.addEventListener('keydown', function (e) {
      if (e.altKey && /^[1-8]$/.test(e.key)) { e.preventDefault(); switchTab(TABS[+e.key - 1]); }
      if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        var cur = TABS.indexOf(qs('.tab.is-active').getAttribute('data-tab'));
        var next = (cur + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
        e.preventDefault(); switchTab(TABS[next]);
      }
    });
  }

  function applyFix(i, remove) {
    var found = window.__shieldFound || []; var f = found[i]; if (!f) return;
    var r = f.rule; var text = $('shieldText').value || '';
    if (r.id === 'r-dir') {
      text = text.replace(/(남향|북향|동향|서향|남동향|남서향|북동향|북서향)(?!\s*\()/g, '$1 (거실 기준)');
    } else if (r.id === 'r-violation') {
      text = text + '\n※ 위반건축물 여부: 건축물대장 확인 필요';
    } else {
      var re = new RegExp(r.re, 'g');
      text = text.replace(re, remove ? '' : (FIX[r.id] || ''));
    }
    $('shieldText').value = text.replace(/[ \t]{2,}/g, ' ').trim();
    renderShield(false);
    toast(remove ? '해당 표현을 지웠습니다' : '안전 문구로 바꿨습니다 — 다시 점검했습니다');
  }

  function init() {
    state = loadState();
    // 폼 옵션
    fillSelectOptions($('lKind'), BA.KINDS); fillSelectOptions($('lDeal'), BA.DEALS); fillSelectOptions($('lStatus'), BA.STATUS);
    applyFont(state.fontLevel || 0);
    // 기본 선택
    if (!state.ui.adsId && state.listings.length) state.ui.adsId = state.listings[0].id;
    if (!state.ui.shieldId && state.listings.length) state.ui.shieldId = state.listings[0].id;
    if (!state.ui.briefId && state.listings.length) state.ui.briefId = state.listings[0].id;
    if (!state.ui.tplListing && state.listings.length) state.ui.tplListing = state.listings[0].id;
    bindEvents();
    refreshSelects();
    fillListingForm(null);
    renderAbout();
    renderChecklists();
    renderAll();
    // 초기 탭
    switchTab('home', { noScroll: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
