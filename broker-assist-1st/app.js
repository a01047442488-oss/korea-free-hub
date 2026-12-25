/* ============================================================
   중개홍보 1번지 (Broker Promo 1st) v1.1 — app.js
   16개 채널 · 자유 홍보 메모 자동 변환 · SNS 홍보 영상 스튜디오
   로컬 저장 · 외부 의존 0 · 자동 전송/로그인 대행 없음
   ============================================================ */
(function () {
  'use strict';
  var BA = window.BA;
  if (!BA) return;

  var STORE = 'broker-assist-1st-v1';
  var TABS = ['home', 'listing', 'ads', 'video', 'shield', 'calc', 'brief', 'board', 'about'];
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
    if (l.deal === '월세') return '월세 보증금 ' + manText(l.deposit) + ' / ' + manText(l.monthly);
    return (num(l.price) ? manText(l.price) : num(l.deposit) ? '보증금 ' + manText(l.deposit) : '가격 확인 필요');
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
      version: 2, fontLevel: 0,
      office: sample.office,
      listings: sample.listings,
      checks: { visit: {}, photo: {}, confirm: {} },
      ui: { adsId: sample.listings[0].id, shieldId: sample.listings[0].id, briefId: sample.listings[0].id, tplListing: sample.listings[0].id, adsSource: 'listing' },
      shieldText: '',
      shieldUseListing: true,
      memo: '',
      tone: 'trust',
      video: { ratio: '9:16', dur: 15, theme: 'blue', captions: true, specs: true, legal: true, contact: true, bgm: true, source: 'listing' },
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
      s.ui = s.ui || {}; s.ui.adsSource = s.ui.adsSource || 'listing'; s.tpl = s.tpl || d.tpl;
      if (typeof s.memo !== 'string') s.memo = '';
      s.tone = (s.tone === 'warm' || s.tone === 'hype') ? s.tone : 'trust';
      var v = s.video || {};
      s.video = { ratio: v.ratio || d.video.ratio, dur: Number(v.dur) || d.video.dur, theme: v.theme || d.video.theme, captions: v.captions !== false, specs: v.specs !== false, legal: v.legal !== false, contact: v.contact !== false, bgm: v.bgm !== false, source: v.source || 'listing' };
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
    if (name === 'video') initVideoTab();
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
    if (miss.length) { toast('필수 항목을 채워주세요: ' + miss.join(', ')); return false; }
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
    renderBrandKit('brandKitAds'); renderBrandKit('brandKitVideo');
    if (goAds) { switchTab('ads'); } else { renderListingList(); }
    return true;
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
     ADS — 16개 채널 규격 변환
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
    base.push('#부동산', '#공인중개사', '#매물추천', '#부동산중개', '#집구하기', '#이사', '#포항', '#경북', '#부동산광고', '#중개홍보1번지');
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
  function regionWord(l) {
    var toks = String(l && l.addr || '').replace(/,/g, ' ').split(/\s+/).filter(Boolean);
    for (var i = toks.length - 1; i >= 0; i--) {
      if (/^[가-힣]{2,}(?:읍|면|동)$/.test(toks[i]) && !/^\d/.test(toks[i])) return toks[i];
    }
    for (var j = 0; j < toks.length; j++) {
      if (/(아파트|빌라|오피스텔|상가|빌딩|타워|맨션|주택)/.test(toks[j])) return toks[j - 1] || toks[j];
    }
    return toks[toks.length - 1] || '';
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
    var dong = regionWord(l);
    var t = '[' + dong + '] ' + (l.kind || '') + ' ' + l.deal + ' 매물 소개합니다';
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
  /* ---------- v1.1 신규 8채널 (9~16) ---------- */
  function chCafe(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var dong = regionWord(l);
    var title = '[공지] ' + dong + ' ' + (l.kind || '') + ' ' + l.deal + ' — ' + priceText(l);
    if (title.length > 40) title = title.slice(0, 39) + '…';
    var body = [
      '안녕하세요, ' + (o.name || '공인중개사사무소') + '입니다.',
      '새 매물이 나와서 짧게 공유드립니다.',
      '',
      '· 위치: ' + addrShort(l),
      '· 조건: ' + priceText(l) + ' / ' + areaText(l),
      '· 포인트: ' + (f.slice(0, 3).join(', ') || '현장 확인 완료'),
      '· 입주: ' + (l.moveIn || '협의') + ' · 문의: ' + (o.tel || '사무소 대표번호'),
      '',
      '관심 있으신 분은 댓글이나 사무소 대표번호로 문의 주세요. 계약 전 등기부등본·건축물대장은 함께 확인해 드립니다.',
      '※ 이 글은 개업공인중개사가 직접 올립니다. 중개보조원 연락처가 아닙니다.',
      officeLine(o)
    ].join('\n');
    return [
      { title: '제목 (공지형)', text: title },
      { title: '본문', text: body },
      { title: '고정 안내 댓글', text: '문의는 ' + (o.name || '') + ' ' + (o.tel || '') + ' (' + (o.rep || '') + ' 공인중개사)로 주세요. 매물 정보는 변동될 수 있어 방문 전 꼭 확인해 주세요.' },
      { title: '태그 6개', text: hashes(l, 6).join(' ') }
    ];
  }
  function chPlace(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var dong = regionWord(l);
    var t = '[' + l.deal + '] ' + l.title;
    if (t.length > 22) t = t.slice(0, 21) + '…';
    var body = [
      '새 매물이 등록되었습니다.',
      priceText(l) + ' · ' + areaText(l) + (l.direction ? ' · ' + l.direction : ''),
      (f.slice(0, 2).join(', ') || '현장 확인 완료') + ' · 입주 ' + (l.moveIn || '협의') + '.',
      '문의: ' + (o.name || '') + ' ' + (o.tel || '')
    ].join('\n');
    var kws = [dong + '부동산', dong + l.deal, (l.kind || '') + '매매', (l.kind || '') + l.deal, '매물추천'].filter(function (x) { return x.trim().length > 2; });
    return [
      { title: '소식 제목', text: t },
      { title: '짧은 소식글', text: body },
      { title: '안내 문구 (명시사항)', text: (o.name || '—') + ' · ' + (o.rep || '—') + ' 공인중개사 · 등록번호 ' + (o.regNo || '—') + ' · ' + (o.addr || '—') + ' · ' + (o.tel || '—') },
      { title: '키워드 5개', text: kws.join(', ') }
    ];
  }
  function chBand(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var dong = regionWord(l) || '우리 동네';
    var title = dong + ' ' + (l.kind || '') + ' ' + l.deal + ' 안내드립니다';
    var p1 = '안녕하세요. ' + dong + '에서 ' + (o.name || '공인중개사사무소') + '를 하는 ' + (o.rep || '') + ' 공인중개사입니다.\n\n' + dong + '에 ' + (l.kind || '') + ' ' + l.deal + ' 매물이 나왔습니다. 가격은 ' + priceText(l) + '입니다. 면적은 ' + areaText(l) + '입니다.';
    var p2 = '집에서 좋은 점은 다음과 같습니다.\n' + (f.length ? f.slice(0, 3).map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') : '1. 현장을 직접 보고 확인했습니다.') + '\n\n방향은 ' + (l.direction || '현장 확인 필요') + ', 입주는 ' + (l.moveIn || '협의') + '입니다.';
    var p3 = '궁금하신 점은 편하게 물어보세요. 전화는 ' + (o.tel || '사무소 대표번호') + '입니다.\n\n계약 전에 등기부등본과 건축물대장을 꼭 같이 확인합니다. 과장하지 않고 있는 그대로 안내드립니다.\n\n' + (o.name || '') + ' · ' + (o.rep || '') + ' 공인중개사 · 등록번호 ' + (o.regNo || '') + ' · ' + (o.addr || '');
    return [
      { title: '제목 (쉬운 말)', text: title },
      { title: '문단 1 — 어떤 매물인가요', text: p1 },
      { title: '문단 2 — 좋은 점', text: p2 },
      { title: '문단 3 — 문의 안내', text: p3 }
    ];
  }
  function chEmail(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var subject = '[' + (o.name || '중개사무소') + '] ' + l.title + ' ' + l.deal + ' 제안 — ' + priceText(l);
    var intro = '안녕하세요, ' + (o.addr || '') + '의 ' + (o.name || '공인중개사사무소') + ' ' + (o.rep || '') + ' 공인중개사입니다.\n\n고객님께서 관심 가질 만한 매물이 있어 정리해 보내드립니다.';
    var body = [
      '■ 매물 요약',
      '- 소재지: ' + addrShort(l),
      '- 종류·거래: ' + (l.kind || '—') + ' / ' + l.deal,
      '- 가격: ' + priceText(l),
      '- 면적: ' + areaText(l),
      '- 층·방향: ' + (l.floor || '—') + ' / ' + (l.direction || '—'),
      '- 입주가능일: ' + (l.moveIn || '—') + ' · 주차: ' + (l.parking || '—'),
      '- 관리비: ' + mgmtText(l),
      '',
      '■ 검토 포인트',
      (f.length ? f.slice(0, 4).map(function (x, i) { return (i + 1) + ') ' + x; }).join('\n') : '1) 현장에서 직접 확인한 매물입니다.'),
      '',
      '■ 확인해 드릴 사항',
      '등기부등본·건축물대장 최신본, 임대차 현황, 관리비 부과 내역은 상담 시 함께 확인해 드립니다. 위반건축물 여부: ' + (l.violation || '—') + ' · 미등기 여부: ' + (l.unregistered || '—'),
      '',
      '회신 주시면 원하시는 시간에 맞춰 현장 안내를 잡아드리겠습니다. 감사합니다.'
    ].join('\n');
    var sig = '— ' + (o.name || '중개사무소') + '\n개업공인중개사 ' + (o.rep || '—') + ' · 등록번호 ' + (o.regNo || '—') + '\n' + (o.addr || '—') + ' · ' + (o.tel || '—') + '\n※ 본 메일은 매물 소개 참고 자료이며, 계약 전 공적장부와 현장 확인이 필요합니다.';
    return [
      { title: '메일 제목', text: subject },
      { title: '본문', text: intro + '\n\n' + body },
      { title: '서명 블록 (법정 명시사항)', text: sig }
    ];
  }
  function chVideoDesc(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var dong = regionWord(l);
    var titles = [
      dong + ' ' + (l.kind || '') + ' ' + l.deal + ' ' + priceText(l) + ' — ' + l.title,
      '[매물 소개] ' + l.title + ' ' + areaText(l),
      dong + ' ' + l.deal + ' 추천 매물 | ' + priceText(l) + ' · ' + (f[0] || l.kind || '')
    ].map(function (t) { return t.length > 70 ? t.slice(0, 69) + '…' : t; });
    var desc = [
      l.title + ' — ' + priceText(l),
      '',
      '■ 매물 정보',
      '· 소재지: ' + addrShort(l),
      '· 종류·거래: ' + (l.kind || '—') + ' / ' + l.deal,
      '· 가격: ' + priceText(l),
      '· 면적: ' + areaText(l),
      '· 층·방향: ' + (l.floor || '—') + ' / ' + (l.direction || '—'),
      '· 방·욕실: ' + (l.rooms || '—') + '개 / ' + (l.baths || '—') + '개 · 입주 ' + (l.moveIn || '—'),
      '· 주차: ' + (l.parking || '—') + ' · 관리비: ' + mgmtText(l),
      '· 사용승인일: ' + (l.approval ? fmtDateKo(l.approval) : '—'),
      '· 위반건축물: ' + (l.violation || '—') + ' · 미등기: ' + (l.unregistered || '—'),
      '',
      '■ 이런 점이 좋습니다',
      (f.length ? f.slice(0, 4).map(function (x) { return '· ' + x; }).join('\n') : '· 현장에서 직접 확인한 매물입니다.'),
      '',
      officeBlock(o),
      '※ 실제 조건은 현장 확인 후 안내드리며, 계약 전 등기부등본·건축물대장 최신본을 확인하세요. 과장·보장 표현을 쓰지 않았습니다.',
      '',
      hashes(l, 20).join(' ')
    ].join('\n');
    var pinned = '📍 ' + l.title + ' · ' + priceText(l) + ' · ' + areaText(l) + '\n문의: ' + (o.name || '') + ' ' + (o.tel || '') + ' (' + (o.rep || '') + ' 공인중개사)\n' + (o.addr || '') + ' · 등록번호 ' + (o.regNo || '') + '\n※ 영상 설명란의 표시·광고 필수 정보를 함께 확인해 주세요.';
    return [
      { title: '영상 제목 3안', text: '1) ' + titles[0] + '\n2) ' + titles[1] + '\n3) ' + titles[2] },
      { title: '설명란', text: desc },
      { title: '고정 댓글', text: pinned },
      { title: '해시태그 20개', text: hashes(l, 20).join(' ') }
    ];
  }
  function wonText(l) {
    if (l.deal === '매매') return 'KRW ' + fmt(num(l.price) * 10000) + ' (' + priceText(l) + ')';
    if (l.deal === '전세') return 'Deposit KRW ' + fmt(num(l.deposit) * 10000) + ' (' + priceText(l) + ')';
    if (l.deal === '월세') return 'Deposit KRW ' + fmt(num(l.deposit) * 10000) + ' / Monthly KRW ' + fmt(num(l.monthly) * 10000) + ' (' + priceText(l) + ')';
    return 'Price on request';
  }
  function chGlobal(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var dealEn = l.deal === '매매' ? 'Sale' : l.deal === '전세' ? 'Lease (Jeonse)' : l.deal === '월세' ? 'Monthly rent' : 'Deal type to confirm';
    var kindEn = /아파트/.test(l.kind) ? 'Apartment' : /오피스텔/.test(l.kind) ? 'Officetel' : /상가/.test(l.kind) ? 'Commercial unit' : /사무실/.test(l.kind) ? 'Office' : /토지/.test(l.kind) ? 'Land' : /빌라|다세대/.test(l.kind) ? 'Villa / multi-household' : /단독|다가구/.test(l.kind) ? 'House' : (l.kind || 'Property');
    var en = [
      '[PROPERTY SUMMARY — ' + kindEn + ' · ' + dealEn + ']',
      l.title,
      'Address: ' + addrShort(l),
      'Type / Deal: ' + kindEn + ' / ' + dealEn,
      'Price: ' + wonText(l),
      'Area: ' + (num(l.area) ? l.area + ' m² (excl. shared) · ' + (l.area / 3.305785).toFixed(1) + ' pyeong approx.' : '—') + (num(l.supply) ? ' / supply ' + l.supply + ' m²' : ''),
      'Floor: ' + (l.floor || '—') + ' of ' + (l.totalFloor || '—'),
      'Rooms / Bath: ' + (l.rooms || '—') + ' / ' + (l.baths || '—'),
      'Direction: ' + (l.direction || '—'),
      'Move-in: ' + (l.moveIn || '—') + ' · Parking: ' + (l.parking || '—'),
      'Maintenance fee: ' + (l.mgmtType === '없음' ? 'None (to confirm)' : mgmtText(l)),
      'Approval date: ' + (l.approval ? fmtDateKo(l.approval) : '—'),
      'Violation / Unregistered: ' + (l.violation || '—') + ' / ' + (l.unregistered || '—'),
      'Highlights: ' + (f.slice(0, 4).join(' / ') || 'Verified on site'),
      '',
      'Office: ' + (o.name || '—') + ' · Licensed realtor ' + (o.rep || '—') + ' · Reg. No. ' + (o.regNo || '—'),
      'Tel: ' + (o.tel || '—') + ' · Address: ' + (o.addr || '—'),
      '※ KRW amounts are approximate; highlights keep the original Korean wording. Confirm with a translator and check the registry/building ledger before contract.'
    ].join('\n');
    return [
      { title: 'English summary card (영문 요약)', text: en },
      { title: '한국어 한 줄 요약', text: l.title + ' · ' + priceText(l) + ' · ' + areaText(l) + ' · ' + (l.direction || '') },
      { title: '안내 문구 (한·영)', text: '실제 조건은 현장 확인 후 안내합니다. / Actual conditions are subject to on-site confirmation. 계약서는 국문 원문이 우선입니다. / The Korean contract text prevails.' }
    ];
  }
  function chCobroker(l) {
    var o = state.office || {};
    var code = 'BA-' + String(l.id || 'X').slice(-4).toUpperCase();
    var table = [
      ['접수번호', code],
      ['물건', l.title + ' (' + (l.kind || '—') + ')'],
      ['소재지', addrShort(l)],
      ['거래형태', l.deal || '—'],
      ['가격', priceText(l)],
      ['면적', areaText(l)],
      ['층·방향', (l.floor || '—') + ' / ' + (l.direction || '—')],
      ['방·욕실', (l.rooms || '—') + '개 / ' + (l.baths || '—') + '개'],
      ['입주', l.moveIn || '—'],
      ['관리비', mgmtText(l)],
      ['위반건축물·미등기', (l.violation || '—') + ' / ' + (l.unregistered || '—')],
      ['중개보수', '법정 한도 내 · 공동중개 분담은 별도 서면 협의'],
      ['공동중개 연락처', (o.name || '') + ' ' + (o.tel || '') + ' (' + (o.rep || '') + ' 공인중개사, ' + (o.regNo || '') + ')']
    ];
    var txt = '[공동중개 매물 공유]\n' + table.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n\n※ 고객·임대인 개인정보 없음. 문의는 개업공인중개사 대표번호로만.\n※ 전달 사본 광고도 같은 표시·광고 기준이 적용됩니다.';
    return [
      { title: '공동중개 공유 카드', table: table, copy: txt, copyLabel: '카드 전체 복사' },
      { title: '전달 시 유의 사항', text: '※ 고객·임대인 개인정보 없음 — 문의는 개업공인중개사 대표번호로만 받습니다.\n※ 공동중개 조건(중개보수 분담)은 서면으로 따로 정하고, 전달받은 사본 광고에도 같은 표시·광고 기준이 적용됩니다.' },
      { title: '한 줄 공유 문구', text: '[공동중개 ' + code + '] ' + l.title + ' ' + priceText(l) + ' · ' + areaText(l) + ' · 문의 ' + (o.tel || '') }
    ];
  }
  function chB2b(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var gross = '';
    if (l.deal === '월세' && num(l.price) > 0 && num(l.monthly) > 0) {
      var invest = Math.max(num(l.price) - num(l.deposit), 1);
      gross = (num(l.monthly) * 12 / invest * 100).toFixed(2) + '% (연간 월세 ÷ 투자금, 메모 조건 기준 추정치)';
    }
    var rows = [
      ['물건', l.title + ' · ' + (l.kind || '—')],
      ['입지', addrShort(l)],
      ['면적', areaText(l)],
      ['층·방향', (l.floor || '—') + ' / ' + (l.direction || '—')],
      ['거래조건', priceText(l)],
      ['관리비', mgmtText(l)],
      ['예상 수익률', gross || '임대 조건 입력 시 표시 — 추정치이며 수익을 보장하지 않습니다'],
      ['권리 조건', '권리금·부가세·선순위 보증금·근저당 확인 필요 · 위반건축물 ' + (l.violation || '—') + ' · 미등기 ' + (l.unregistered || '—')],
      ['사용승인일', l.approval ? fmtDateKo(l.approval) : '—'],
      ['입주·주차', (l.moveIn || '—') + ' / ' + (l.parking || '—')]
    ];
    var txt = '[상가·빌딩 B2B 요약]\n' + rows.map(function (r) { return '■ ' + r[0] + ': ' + r[1]; }).join('\n') +
      '\n\n■ 입지·수요 포인트: ' + (f.slice(0, 4).join(', ') || '현장 실사 필요') +
      '\n\n■ 확인해 드리는 사항: 등기부등본·건축물대장·임대차 현황·관리비 부과 내역·시설 상태는 계약 전 최신 원문과 현장 실사로 확인합니다.' +
      '\n※ 수익률은 제시된 조건으로 계산한 참고 추정치이며 실제 수익을 보장하지 않습니다.' +
      '\n\n' + officeBlock(o);
    return [
      { title: 'B2B 요약 브리프', table: rows, copy: txt, copyLabel: '브리프 전체 복사' },
      { title: '투자자용 한 줄', text: '[B2B] ' + l.title + ' · ' + priceText(l) + ' · ' + areaText(l) + (gross ? ' · 예상 수익률 ' + gross.split(' ')[0] + ' (추정)' : '') }
    ];
  }
  var GEN = { portal: chPortal, blog: chBlog, sns: chSns, community: chCommunity, sms: chSms, shorts: chShorts, print: chPrint, notify: chNotify,
    cafe: chCafe, place: chPlace, band: chBand, email: chEmail, videodesc: chVideoDesc, global: chGlobal, cobroker: chCobroker, b2b: chB2b };

  function renderChannelTabs() {
    $('channelTabs').innerHTML = BA.CHANNELS.map(function (c) {
      return '<button type="button" class="chan-btn' + (c.id === adsChannel ? ' is-active' : '') + '" data-channel="' + c.id + '"><svg class="ico" aria-hidden="true"><use href="#' + c.icon + '"></use></svg>' + esc(c.name) + '</button>';
    }).join('');
  }
  function renderAds() {
    if (!$('adsSelect').value) refreshSelects();
    renderChannelTabs();
    renderToneToggles();
    renderBrandKit('brandKitAds');
    renderMemoPanel();
    var src = state.ui.adsSource || 'listing';
    if ($('adsSource')) $('adsSource').value = src;
    var ch = BA.CHANNELS.filter(function (c) { return c.id === adsChannel; })[0] || BA.CHANNELS[0];
    var l = currentAdsListing();
    $('chanTitle').textContent = ch.name;
    $('chanBadge').textContent = ch.badge;
    $('chanLimit').textContent = ch.limit;
    $('chanDesc').textContent = ch.desc;
    $('adsSteps').innerHTML = ch.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    $('chanTip').innerHTML = '<b>팁</b> · ' + esc(ch.tip);
    if ($('adsSrcChip')) $('adsSrcChip').textContent = src === 'memo' ? '자유 홍보 메모 기준 · 비어 있는 항목은 — 또는 확인 필요로 표시' : '등록 매물 기준';
    if ($('adsToneNote')) {
      var tn = TONES.filter(function (t) { return t.id === (state.tone || 'trust'); })[0] || TONES[0];
      $('adsToneNote').textContent = '톤: ' + tn.name + ' — ' + tn.desc;
    }
    if (!l) { $('adsOutput').innerHTML = '<div class="note">' + (src === 'memo' ? '자유 홍보 메모 칸에 1~3줄을 입력하거나 「예시 메모 넣기」를 눌러 주세요.' : '먼저 「매물 등록」에서 매물을 저장하세요.') + '</div>'; currentOutputs = []; return; }
    currentOutputs = GEN[ch.id] ? applyToneToBlocks(GEN[ch.id](l), ch.id, l, state.tone || 'trust') : [];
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
     v1.1 — 자유 홍보 메모 → 채널·영상 자동 변환 / 톤 / 상호 채널 키트
     ============================================================ */
  var TONES = [
    { id: 'trust', name: '신뢰 기본형', mark: '🤝', desc: '사실·조건 중심의 기본 문체' },
    { id: 'warm', name: '따뜻한 상담형', mark: '💬', desc: '친근하고 편안한 상담 문체' },
    { id: 'hype', name: '🔥 리액션 고후킹형', mark: '', desc: '3초 질문 훅·감탄·강조 리듬 — 위험 표현은 과태료 스캐너가 자동으로 안전 치환' }
  ];
  var SAFE_FIX = {
    'r-super': '좋은', 'r-guarantee': '가능합니다(현장 확인 필요)', 'r-bait': '조건 확인', 'r-market': '실거래가 기준 확인',
    'r-develop': '고시·공고 확인 필요', 'r-safe': '보증보험은 기관 심사 후 확인', 'r-title': '', 'r-mgmt': '관리비 월 ○○원(비목별 확인)', 'r-phone': ''
  };
  function safeFixText(text) {
    var out = String(text == null ? '' : text);
    BA.RISK_RULES.forEach(function (r) {
      if (r.id === 'r-pyeong') return;
      var re = new RegExp(r.re, r.flags || 'g');
      out = out.replace(re, SAFE_FIX[r.id] != null ? SAFE_FIX[r.id] : '');
    });
    out = out.replace(/(남향|북향|동향|서향|남동향|남서향|북동향|북서향)\s*(거실|안방|주실|주방|침실)(?!\s*기준)/g, '$1($2 기준)');
    out = out.replace(/(남향|북향|동향|서향|남동향|남서향|북동향|북서향)(?!\s*기준)(?!\s*\()/g, '$1 (거실 기준)');
    return out.replace(/[ \t]{2,}/g, ' ').replace(/\n[ \t]+/g, '\n').trim();
  }
  function sanitizeBlocks(blocks) {
    return (blocks || []).map(function (b) {
      var c = {}; Object.keys(b).forEach(function (k) { c[k] = b[k]; });
      if (c.text) c.text = safeFixText(c.text);
      if (c.copy) c.copy = safeFixText(c.copy);
      if (c.table) c.table = c.table.map(function (row) { return row.map(function (cell) { return safeFixText(cell); }); });
      return c;
    });
  }
  function hypeHookFor(chId, l) {
    var dong = regionWord(l);
    var pool = [
      '⏸ 잠깐! 혹시 ' + (dong ? dong + ' ' : '') + (l.deal || '') + ' ' + (l.kind || '') + ' 찾으셨나요? 3초만 봐 주세요.',
      '👀 이 조건, 그냥 지나치기 아까워요. ' + priceText(l) + ' · ' + areaText(l),
      '📣 방금 나온 매물, 조건부터 빠르게 확인해 보세요.',
      '🙋 이런 ' + (l.kind || '매물') + ' 찾고 계셨다면 여기예요. ' + priceText(l)
    ];
    var h = 0; for (var i = 0; i < chId.length; i++) h = (h * 31 + chId.charCodeAt(i)) % 997;
    return pool[h % pool.length];
  }
  function warmIntroFor(l) {
    var o = state.office || {};
    return '안녕하세요 :) ' + (o.name || '공인중개사사무소') + '입니다. ' + l.title + ' 조건을 편안하게 안내드릴게요.';
  }
  function applyToneToBlocks(blocks, chId, l, tone) {
    var out = sanitizeBlocks(blocks);
    if (tone === 'hype') {
      var hook = hypeHookFor(chId, l);
      if (chId === 'blog') {
        out = out.map(function (b) { if (b.title.indexOf('본문') !== -1 && b.text) b.text = hook + '\n\n' + b.text; return b; });
      } else if (['sms', 'print', 'portal', 'cobroker'].indexOf(chId) === -1) {
        out.unshift({ title: '🔥 리액션 훅 (스캐너 통과 안전 표현)', text: hook });
      }
    } else if (tone === 'warm') {
      if (chId === 'blog') {
        out = out.map(function (b) { if (b.title.indexOf('본문') !== -1 && b.text) b.text = warmIntroFor(l) + '\n\n' + b.text; return b; });
      }
    }
    return out;
  }
  function renderToneToggles() {
    var html = TONES.map(function (t) {
      var on = (state.tone || 'trust') === t.id;
      return '<button type="button" class="tone-btn' + (on ? ' is-active' : '') + '" data-tone="' + t.id + '" title="' + esc(t.desc) + '">' + esc((t.mark ? t.mark + ' ' : '') + t.name) + '</button>';
    }).join('');
    ['toneToggleAds', 'toneToggleVideo'].forEach(function (id) { var el = $(id); if (el) el.innerHTML = html; });
  }
  function setTone(tone) {
    if (['trust', 'warm', 'hype'].indexOf(tone) === -1) return;
    state.tone = tone; saveState(); renderToneToggles();
    if ($('panel-ads') && $('panel-ads').classList.contains('is-active')) renderAds();
    if ($('panel-video') && $('panel-video').classList.contains('is-active')) { refreshVideoText(); }
    var t = TONES.filter(function (x) { return x.id === tone; })[0];
    toast('톤을 「' + t.name + '」으로 바꿨습니다');
  }

  /* ---------- 자유 홍보 메모 파서 ---------- */
  function parseAmountStr(s) {
    s = String(s || '').replace(/\s+/g, '');
    if (!s) return 0;
    var eok = 0, man = 0, any = false;
    var m = /(\d+(?:\.\d+)?)억/.exec(s);
    if (m) { eok = parseFloat(m[1]); any = true; }
    var rest = s.replace(/\d+(?:\.\d+)?억/, '');
    var m2 = /(\d[\d,]*(?:\.\d+)?)(?:만)?(?:원)?/.exec(rest);
    if (m2) { var v = parseFloat(m2[1].replace(/,/g, '')); if (isFinite(v) && v > 0) { man = v; any = true; } }
    if (!any) return 0;
    return eok * 10000 + man;
  }
  function parseMemo(text) {
    var raw = String(text || '').trim();
    var out = {
      id: 'memo', title: '', kind: '', deal: '', addr: '', area: 0, supply: 0, price: 0, deposit: 0, monthly: 0,
      floor: '', totalFloor: '', direction: '', rooms: '', baths: '', approval: '', moveIn: '', parking: '',
      mgmtType: '확인 필요', mgmtTotal: 0, mgmt: {}, features: '', violation: '확인 필요', unregistered: '확인 필요',
      source: '자유 홍보 메모', memo: '', photos: 0, status: '등록중', expireDate: '', leaseEnd: '', fromMemo: true
    };
    var notes = [];
    if (!raw) return { listing: out, risks: [], missing: [], hasMemo: false, notes: notes };

    if (/월세/.test(raw)) out.deal = '월세';
    else if (/전세/.test(raw)) out.deal = '전세';
    else if (/매매|매도|분양/.test(raw)) out.deal = '매매';

    var pm = /매매[가]?[^0-9]{0,6}((?:\d+(?:\.\d+)?\s*억)?\s*\d[\d,]*(?:\.\d+)?\s*(?:만\s*)?원?)/.exec(raw);
    if (pm) out.price = parseAmountStr(pm[1]);
    var dm = /(?:보증금|보증)[^0-9]{0,6}((?:\d+(?:\.\d+)?\s*억)?\s*\d[\d,]*(?:\.\d+)?\s*(?:만\s*)?원?)/.exec(raw);
    if (dm) out.deposit = parseAmountStr(dm[1]);
    var mm = /(?:월세|월\s*임대료|월차임)(?!\s*(?:보증금|보증))[^0-9]{0,6}((?:\d+(?:\.\d+)?\s*억)?\s*\d[\d,]*(?:\.\d+)?\s*(?:만\s*)?원?)/.exec(raw);
    if (mm) out.monthly = parseAmountStr(mm[1]);
    var sl = /(\d[\d,]*)\s*\/\s*(\d[\d,]*)/.exec(raw);
    if (sl) {
      var s1 = parseAmountStr(sl[1]), s2 = parseAmountStr(sl[2]);
      if (!out.deposit) out.deposit = s1;
      if (!out.monthly || out.monthly === out.deposit) out.monthly = s2;
    }
    if (!out.deposit) {
      var jm = /전세[^0-9]{0,6}((?:\d+(?:\.\d+)?\s*억)?\s*\d[\d,]*(?:\.\d+)?\s*(?:만\s*)?원?)/.exec(raw);
      if (jm) out.deposit = parseAmountStr(jm[1]);
    }
    if (!out.price && out.deal === '매매') {
      var sm = /((?:\d+(?:\.\d+)?\s*억)\s*\d[\d,]*(?:\.\d+)?\s*만?원?|\d[\d,]{3,}\s*만?원?)/.exec(raw);
      if (sm) out.price = parseAmountStr(sm[1]);
    }
    if (!out.deal) {
      if (out.monthly) out.deal = '월세';
      else if (out.deposit) out.deal = '전세';
      else if (out.price) out.deal = '매매';
    }

    var am = /(\d+(?:\.\d+)?)\s*(?:㎡|m²|m2|제곱미터)/i.exec(raw);
    if (am) out.area = parseFloat(am[1]);
    else {
      var py = /(\d+(?:\.\d+)?)\s*평/.exec(raw);
      if (py) { out.area = Math.round(parseFloat(py[1]) * 3.305785 * 10) / 10; notes.push('평 표기를 ㎡로 환산'); }
    }
    var supm = /공급[^0-9]{0,4}(\d+(?:\.\d+)?)\s*(?:㎡|m²|평)/i.exec(raw);
    if (supm) out.supply = /평/.test(supm[0]) ? Math.round(parseFloat(supm[1]) * 3.305785 * 10) / 10 : parseFloat(supm[1]);

    if (/아파트/.test(raw)) out.kind = '아파트';
    else if (/오피스텔/.test(raw)) out.kind = '오피스텔';
    else if (/다세대|빌라/.test(raw)) out.kind = '다세대·빌라';
    else if (/단독|다가구/.test(raw)) out.kind = '단독·다가구';
    else if (/상가|근린상가|점포/.test(raw)) out.kind = '상가';
    else if (/사무실|오피스/.test(raw)) out.kind = '사무실';
    else if (/토지|대지|임야/.test(raw)) out.kind = '토지';

    var addr = '';
    var lm = /(?:소재지|위치|주소)[:\s]*([^\n]+)/.exec(raw);
    if (lm) addr = lm[1].split(/[,·]\s*/).slice(0, 3).join(' ').trim();
    if (!addr) {
      var tokens = raw.replace(/\n/g, ' ').split(/\s+/);
      var bIdx = -1;
      for (var bi = 0; bi < tokens.length; bi++) if (/(아파트|빌라|오피스텔|상가|빌딩|타워|맨션|주택)/.test(tokens[bi])) { bIdx = bi; break; }
      if (bIdx !== -1) {
        var st = Math.max(0, bIdx - 1), en = bIdx + 1;
        while (en < tokens.length && /^\d+(동|호|층)$/.test(tokens[en].replace(/[.,]/g, ''))) en++;
        addr = tokens.slice(st, en).join(' ').trim();
      } else {
        for (var ti = 0; ti < tokens.length; ti++) {
          if (/^[가-힣]+(?:시|군|구|읍|면|동|로|길)$/.test(tokens[ti].replace(/[.,]/g, ''))) {
            addr = tokens.slice(ti, Math.min(tokens.length, ti + 3)).join(' ').replace(/[.,].*$/, '').trim(); break;
          }
        }
      }
    }
    out.addr = addr;

    var flm = /(?:^|\s)(\d+)\s*층/.exec(raw);
    if (flm) out.floor = flm[1] + '층';
    var tfm = /(?:총|전체|건물)\s*(\d+)\s*층|(\d+)\s*층\s*(?:건물|규모|짜리)/.exec(raw);
    if (tfm) out.totalFloor = (tfm[1] || tfm[2]) + '층';
    var dirm = /(남동향|남서향|북동향|북서향|남향|북향|동향|서향)(?:\s*[\(（]([^\)）]+)[\)）])?/.exec(raw);
    if (dirm) out.direction = dirm[1] + (dirm[2] ? '(' + dirm[2] + ')' : '');
    var rm = /(\d+)\s*방|방\s*(\d+)\s*개/.exec(raw);
    if (rm) out.rooms = rm[1] || rm[2];
    var bm = /욕실\s*(\d+)/.exec(raw);
    if (bm) out.baths = bm[1];
    if (/즉시\s*입주/.test(raw)) out.moveIn = '즉시입주';
    else {
      var dmv = /(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})\s*(?:입주)?/.exec(raw);
      if (dmv) out.moveIn = dmv[1] + '-' + pad(dmv[2]) + '-' + pad(dmv[3]);
      else { var kmv = /(\d{1,2})월\s*(\d{1,2})일[^\n]{0,4}입주/.exec(raw); if (kmv) out.moveIn = kmv[1] + '월 ' + kmv[2] + '일 입주'; }
    }
    var apm = /(?:사용승인일?|준공일?)[^0-9]{0,4}(\d{4})[-.\/](\d{1,2})[-.\/]?(\d{1,2})?/.exec(raw);
    if (apm) out.approval = apm[1] + '-' + pad(apm[2]) + '-' + pad(apm[3] || 1);
    var pkm = /주차\s*(?:대수)?[:\s]*([^,·\n.]{1,16})/.exec(raw);
    if (pkm) out.parking = pkm[1].trim();
    var mgm = /관리비[^0-9]{0,4}([\d,]+)\s*(만\s*)?원/.exec(raw);
    if (mgm) { out.mgmtTotal = parseAmountStr(mgm[1]) * (mgm[2] ? 10000 : 1); out.mgmtType = '정액'; }
    else if (/관리비\s*없음|관리비\s*무료/.test(raw)) out.mgmtType = '없음';

    var title = '';
    if (addr && /아파트|빌라|오피스텔|상가|빌딩|타워|맨션|주택/.test(addr)) title = addr;
    else title = raw.split('\n')[0].trim();
    if (title.length > 40) title = title.slice(0, 39) + '…';
    out.title = title || '자유 메모 매물';

    var phrases = raw.split(/[,·\n]|\.\s+/).map(function (p) { return p.trim(); }).filter(function (p) {
      if (p.length < 3 || p.length > 34) return false;
      if (/[0-9]\s*(억|만원|㎡|m²|평)|매매|전세|월세|보증금|문의|연락|전화|아이디|\/\s*\d/.test(p)) return false;
      if (p === out.title || p === out.addr) return false;
      return true;
    });
    out.features = phrases.slice(0, 6).join(', ');
    notes.push('메모에서 추출한 값은 규칙 기반 추정이며, 메모에 없는 항목은 「확인 필요」로 남깁니다.');

    var found = scanText(raw);
    var missing = memoMissing(out);
    return { listing: out, risks: found, missing: missing, hasMemo: true, notes: notes };
  }
  function memoMissing(l) {
    var o = state.office || {};
    var miss = [];
    BA.REQUIRED.forEach(function (r) {
      var ok = false;
      if (r.group === 'office') {
        var map = { officeName: o.name, officeAddr: o.addr, officeTel: o.tel, officeReg: o.regNo, officeRep: o.rep };
        ok = has(map[r.key]);
      } else {
        switch (r.key) {
          case 'addr': ok = has(l.addr); break;
          case 'area': ok = num(l.area) > 0; break;
          case 'price': ok = l.deal === '매매' ? num(l.price) > 0 : (num(l.deposit) > 0 || num(l.monthly) > 0); break;
          case 'use': ok = has(l.kind) && has(l.violation) && l.violation !== '확인 필요'; break;
          case 'deal': ok = has(l.deal); break;
          case 'totalFloor': ok = has(l.totalFloor); break;
          case 'moveIn': ok = has(l.moveIn); break;
          case 'rooms': ok = has(l.rooms) && has(l.baths); break;
          case 'approval': ok = has(l.approval); break;
          case 'parking': ok = has(l.parking); break;
          case 'mgmt': ok = l.mgmtType === '정액' && num(l.mgmtTotal) > 0; break;
          case 'direction': ok = has(l.direction) && /(기준|거실|안방|주실|주출입구)/.test(l.direction); break;
          case 'violation': ok = has(l.violation) && l.violation !== '확인 필요'; break;
        }
      }
      if (!ok && miss.indexOf(r.label) === -1) miss.push(r.label);
    });
    return miss;
  }
  var memoCache = { raw: null, res: null };
  function memoResult() {
    if (memoCache.raw !== state.memo) { memoCache.raw = state.memo; memoCache.res = parseMemo(state.memo); }
    return memoCache.res;
  }
  function memoListing() { return memoResult().listing; }
  function currentAdsListing() {
    var src = state.ui.adsSource || 'listing';
    if (src === 'memo') { var m = memoResult(); return m.hasMemo ? m.listing : null; }
    return listingById($('adsSelect') ? $('adsSelect').value : state.ui.adsId) || null;
  }
  function renderMemoPanel() {
    var box = $('memoResult'); if (!box) return;
    if ($('memoText') && $('memoText').value !== state.memo) $('memoText').value = state.memo || '';
    var res = memoResult();
    if (!res.hasMemo) {
      box.innerHTML = '<div class="tiny dim">메모를 입력하면 여기에 추출 결과와 과태료 스캐너 점검 결과가 표시됩니다. 입력 후 Enter를 누르면 16개 채널+블로그+영상 자동 제작이 시작됩니다.</div>';
      return;
    }
    var l = res.listing;
    var chips = [
      ['거래형태', l.deal || '미확인'], ['가격', priceText(l)], ['면적', areaText(l)], ['종류', l.kind || '미확인'],
      ['위치', l.addr || '미기재'], ['특징', (featuresOf(l).length + '개')]
    ];
    var html = '<div class="memo-chips">' + chips.map(function (c) { return '<span class="chip chip-blue">' + esc(c[0]) + ' · ' + esc(c[1]) + '</span>'; }).join('') + '</div>';
    if (res.risks.length) {
      html += '<div class="riskline bad"><b>⚠ 과태료 스캐너: 위험 표현 ' + res.risks.length + '건</b> — ' + esc(res.risks.slice(0, 4).map(function (f) { return f.rule.label; }).join(', ')) + (res.risks.length > 4 ? ' 외' : '') + ' · 채널 생성 시 안전 문구로 자동 치환됩니다.</div>';
    } else {
      html += '<div class="riskline ok"><b>✓ 과태료 스캐너: 위험 표현 0건</b> — 이 메모로 만든 16개 채널 문구도 안전 표현으로 맞춰집니다.</div>';
    }
    if (res.missing.length) html += '<div class="riskline warn"><b>메모에 없는 명시사항 ' + res.missing.length + '종:</b> ' + esc(res.missing.join(', ')) + '</div>';
    html += '<div class="tiny dim" style="margin-top:4px">※ ' + esc(res.notes.join(' ')) + '</div>';
    box.innerHTML = html;
  }
  function memoToForm() {
    var res = memoResult(); if (!res.hasMemo) { toast('먼저 자유 홍보 메모를 입력하세요'); return; }
    editingId = null;
    switchTab('listing');
    fillListingForm(res.listing);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast('메모 내용을 매물 등록 폼에 채웠습니다 — 빠진 항목을 채우고 저장하세요');
  }
  function memoToShield() {
    if (!state.memo || !state.memo.trim()) { toast('먼저 자유 홍보 메모를 입력하세요'); return; }
    state.shieldText = state.memo; state.shieldUseListing = false;
    $('shieldText').value = state.memo; $('shieldUseListing').checked = false;
    switchTab('shield'); renderShield(false);
    toast('자유 메모를 과태료 방어 스캐너로 보냈습니다');
  }

  /* ---------- 고후킹 블로그 글 ---------- */
  function chBlogHook(l) {
    var o = state.office || {};
    var f = featuresOf(l);
    var dong = regionWord(l);
    var tone = state.tone || 'trust';
    var titles = [
      (dong ? dong + ' ' : '') + (l.deal || '') + ' ' + (l.kind || '') + ', 지금 어떤 조건일까요? — ' + priceText(l),
      (tone === 'hype' ? '잠깐! ' : '') + l.title + ' ' + l.deal + ', 조건부터 확인하세요',
      l.title + ' 한눈에 보기 | ' + areaText(l) + ' · ' + (l.direction || '')
    ].map(function (t) { return t.length > 50 ? t.slice(0, 49) + '…' : t; });
    var hook = tone === 'hype'
      ? '⏸ 잠깐! 혹시 ' + (dong ? dong + ' ' : '') + (l.deal || '') + ' ' + (l.kind || '') + ' 찾고 계셨나요?\n오늘은 ' + l.title + ' — 가격·면적·입주 조건까지 3분 만에 정리해 드립니다. 끝까지 확인해 보세요.'
      : tone === 'warm'
        ? '안녕하세요, ' + (o.name || '공인중개사사무소') + '입니다.\n오늘은 ' + l.title + ' 조건을 편안하게 하나씩 안내드릴게요.'
        : l.title + ' 매물을 정리해 드립니다. 아래 핵심 조건부터 확인하세요.';
    var lines = [
      hook, '',
      '■ 한눈에 보는 조건',
      '- 소재지: ' + addrShort(l),
      '- 종류·거래: ' + (l.kind || '—') + ' / ' + (l.deal || '—'),
      '- 가격: ' + priceText(l),
      '- 면적: ' + areaText(l),
      '- 층·방향: ' + (l.floor || '—') + ' / ' + (l.direction || '—'),
      '- 방·욕실: ' + (l.rooms || '—') + '개 / ' + (l.baths || '—') + '개 · 입주: ' + (l.moveIn || '—'),
      '- 주차·관리비: ' + (l.parking || '—') + ' / ' + mgmtText(l),
      '- 사용승인일: ' + (l.approval ? fmtDateKo(l.approval) : '—') + ' · 위반건축물: ' + (l.violation || '—'), '',
      '■ 이런 점이 눈에 들어옵니다',
      (f.length ? f.slice(0, 5).map(function (x, i) { return (i + 1) + ') ' + x; }).join('\n') : '1) 현장에서 직접 확인한 매물입니다.'), '',
      '■ 계약 전 꼭 확인하세요',
      '① 등기부등본·건축물대장 최신본 ② 관리비 부과 내역 ③ 선순위 보증금·근저당 ④ 실제 입주 가능일·주차 ⑤ 계약서 특약(원상복구·반려동물·주차)', '',
      '■ 문의',
      officeBlock(o), '',
      '※ 실제 조건은 현장 확인 후 안내하며, 계약 전 공적장부를 확인합니다. 과장·보장 표현을 쓰지 않았습니다.', '',
      hashes(l, 10).join(' ')
    ];
    var body = lines.join('\n');
    return [
      { title: '고후킹 블로그 제목 3안', text: '1) ' + titles[0] + '\n2) ' + titles[1] + '\n3) ' + titles[2] },
      { title: '고후킹 블로그 글 (복사해 붙여넣기)', text: body },
      { title: '해시태그 10개', text: hashes(l, 10).join(' ') }
    ];
  }
  var autoOutputs = [];
  function renderAutoResult(l) {
    var box = $('autoResult'); if (!box) return;
    if (!l) { box.innerHTML = '<div class="tiny dim">매물을 등록하거나 자유 홍보 메모를 입력한 뒤 버튼을 누르세요.</div>'; return; }
    var blocks = sanitizeBlocks(chBlogHook(l));
    autoOutputs = blocks;
    var riskN = 0;
    var allBlocks = [];
    BA.CHANNELS.forEach(function (c) { if (GEN[c.id]) { try { allBlocks = allBlocks.concat(sanitizeBlocks(GEN[c.id](l))); } catch (e) {} } });
    [blocks].concat([allBlocks]).forEach(function (arr) { arr.forEach(function (b) { var t = b.text || b.copy || (b.table ? b.table.map(function (r) { return r.join(' '); }).join('\n') : ''); if (t) riskN += scanText(t).length; }); });
    var toneName = (TONES.filter(function (t) { return t.id === (state.tone || 'trust'); })[0] || TONES[0]).name;
    var sCnt = vstate.slides.length;
    if (!sCnt) { try { sCnt = buildSlides(l, readVideoConfig()).length; } catch (e) { sCnt = 0; } }
    box.innerHTML = '<div class="auto-done"><span class="chip chip-teal">✓ 16개 채널 준비</span><span class="chip chip-blue">✓ 고후킹 블로그 글</span><span class="chip chip-violet">✓ 영상 슬라이드 ' + sCnt + '장</span><span class="chip chip-amber">톤: ' + esc(toneName) + '</span><span class="chip ' + (riskN ? 'chip-coral' : 'chip-teal') + '">과태료 스캐너 위험 표현 ' + riskN + '건</span></div>' +
      blocks.map(function (b, i) {
        return '<div class="out-block"><div class="out-head"><b>' + esc(b.title) + '</b><button type="button" class="btn btn-sm btn-soft" data-copy-auto="' + i + '">복사</button></div><div class="out-text">' + esc(b.text) + '</div></div>';
      }).join('') +
      '<div class="tiny dim" style="margin-top:6px">※ 리액션 고후킹형에서도 허위·과장·최상급·보장 표현은 과태료 스캐너 규칙으로 자동 안전 치환됩니다. 영상 스튜디오로 자동 이동해 미리보기를 시작합니다…</div>';
  }
  function runAutoAll() {
    var src = state.ui.adsSource || 'listing';
    var l = currentAdsListing();
    if (!l) { toast(src === 'memo' ? '자유 홍보 메모를 먼저 입력하세요' : '매물을 먼저 등록하세요'); return; }
    state.video.source = src === 'memo' ? 'memo' : (($('adsSelect') && $('adsSelect').value) || state.ui.adsId);
    saveState();
    switchTab('ads');
    renderAds();
    renderAutoResult(l);
    toast('⚡ 16개 채널 + 고후킹 블로그 + 영상 스튜디오 자동 제작 시작');
    autoTimer = setTimeout(function () {
      switchTab('video');
      initVideoTab();
      videoAutoStart();
    }, 750);
  }
  var autoTimer = null;

  /* ---------- 내 상호 홍보 채널 키트 ---------- */
  var kitTexts = {};
  var OFFICE_KEYS = [['name', '중개사무소 명칭'], ['addr', '소재지'], ['tel', '연락처'], ['regNo', '등록번호'], ['rep', '개업공인중개사 성명']];
  var ROMAN_I = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  var ROMAN_M = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  var ROMAN_F = ['', 'k', 'k', 'ks', 'n', 'nj', 'nh', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 'h'];
  function romanizeHangul(s) {
    var out = ''; s = String(s || '');
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) {
        var idx = c - 0xAC00;
        out += ROMAN_I[Math.floor(idx / 588)] + ROMAN_M[Math.floor((idx % 588) / 28)] + ROMAN_F[idx % 28];
      } else if (/[a-zA-Z0-9]/.test(s[i])) out += s[i].toLowerCase();
    }
    return out;
  }
  function brandKit(o) {
    o = o || {};
    var name = String(o.name || '').trim();
    var cityM = /([가-힣]+?)(?:시|군)\s/.exec((o.addr || '') + ' ');
    var dongM = /([가-힣]+?)(?:읍|면|동)\s/.exec((o.addr || '') + ' ');
    var city = cityM ? cityM[1] : '', dong = dongM ? dongM[1] : '';
    var region = [city, dong].filter(Boolean).join(' ');
    var disp = name || '[상호 입력]';
    var regionDisp = region || '[지역]';
    var names = [disp + ' 매물노트', disp + ' TV', disp + ' 부동산 브리핑', regionDisp + ' ' + disp, disp + ' 현장기록'];
    var rn = romanizeHangul(name);
    var rr0 = romanizeHangul(city + dong);
    var handles = [
      '@' + (rn.slice(0, 22) || 'my_office'),
      '@' + ((rr0 || 'region') + '_realty').slice(0, 24),
      '@' + ((romanizeHangul(name.split(' ')[0]).slice(0, 18) || 'office') + '_maemul'),
      '@' + (name.replace(/\s+/g, '').slice(0, 16) || '상호직접입력'),
      '@' + ((rn.slice(0, 16) || 'office') + '_official')
    ];
    var missing = OFFICE_KEYS.filter(function (kv) { return !has(o[kv[0]]); }).map(function (kv) { return kv[1]; });
    var intro = '안녕하세요, ' + (o.addr || '[사무소 소재지]') + '에서 ' + disp + '를 운영하는 개업공인중개사 ' + (o.rep || '[성명]') + '입니다.\n이 채널에는 지역 매물 소개와 계약 전 꼭 확인할 사항을 정기적으로 올립니다.\n\n■ 중개사무소 정보\n- 명칭: ' + (o.name || '[미입력]') + '\n- 소재지: ' + (o.addr || '[미입력]') + '\n- 연락처: ' + (o.tel || '[미입력]') + '\n- 등록번호: ' + (o.regNo || '[미입력]') + '\n- 개업공인중개사: ' + (o.rep || '[미입력]') + '\n\n※ 모든 매물 정보는 현장 확인 후 안내하며, 계약 전 등기부등본·건축물대장 최신본을 확인합니다. 과장·보장 표현을 쓰지 않습니다.';
    var introShort = disp + ' — ' + regionDisp + ' 공인중개사사무소. 매물 소개와 계약 전 확인사항을 올립니다. (' + (o.tel || '연락처 미입력') + ' · 개업공인중개사 ' + (o.rep || '미입력') + ' · 등록번호 ' + (o.regNo || '미입력') + ')';
    var topLink = '[상단 고정 링크 안내]\n· 채널 소개 상단에 아래 5줄을 그대로 적어 주세요.\n  명칭: ' + (o.name || '[미입력]') + ' | 소재지: ' + (o.addr || '[미입력]') + ' | 연락처: ' + (o.tel || '[미입력]') + ' | 등록번호: ' + (o.regNo || '[미입력]') + ' | 개업공인중개사: ' + (o.rep || '[미입력]') + '\n· 외부 링크는 사무소 대표번호·지도 검색으로만 연결하고, 고객 후기·사진은 동의받은 것만 씁니다.';
    return { name: name, disp: disp, region: region, names: names, handles: handles, intro: intro, introShort: introShort, topLink: topLink, missing: missing };
  }
  function renderBrandKit(containerId) {
    var box = document.getElementById(containerId); if (!box) return;
    var kit = brandKit(state.office || {});
    kitTexts.names = kit.names.join('\n');
    kitTexts.handles = kit.handles.join('\n');
    kitTexts.intro = kit.intro;
    kitTexts.introShort = kit.introShort;
    kitTexts.topLink = kit.topLink;
    kitTexts.all = '[채널명 후보 5안]\n' + kit.names.join('\n') + '\n\n[핸들 후보]\n' + kit.handles.join('\n') + '\n\n[채널 소개문]\n' + kit.intro + '\n\n' + kit.topLink;
    var warn = kit.missing.length
      ? '<div class="warn-badge"><b>⚠ 명시사항 누락 경고 — ' + esc(kit.missing.join(', ')) + '</b><div class="tiny">공인중개사법 제18조의2 표시·광고 명시사항(명칭·소재지·연락처·등록번호·개업공인중개사 성명)이 빠지면 100만원 이하 과태료 대상입니다. 「매물 등록」 탭의 중개사무소 정보 5종을 채워 주세요.</div></div>'
      : '<div class="ok-badge"><b>✓ 법정 명시사항 5종 완비</b> — 상호를 바꾸면 키트·영상 워터마크·설명란에 즉시 반영됩니다.</div>';
    box.innerHTML = '<h3><svg class="ico" aria-hidden="true"><use href="#ic-star"></use></svg>내 상호 홍보 채널 키트 <span class="chip chip-violet">' + esc(kit.disp) + '</span></h3>' +
      '<div class="tiny dim">중개사무소 상호·소재지만으로 채널명·핸들·소개문·상단 링크 안내를 자동 생성합니다. 실제 채널 개설·아이디 중복 확인은 각 플랫폼에서 직접 하세요. (자동 개설 아님)</div>' + warn +
      '<div class="bk-grid">' +
        '<div class="bk-block"><div class="out-head"><b>채널명 후보 5안</b><button type="button" class="btn btn-sm btn-soft" data-copy-kit="names">복사</button></div><div class="out-text">' + kit.names.map(function (n, i) { return (i + 1) + '. ' + esc(n); }).join('\n') + '</div></div>' +
        '<div class="bk-block"><div class="out-head"><b>핸들(@아이디) 후보</b><button type="button" class="btn btn-sm btn-soft" data-copy-kit="handles">복사</button></div><div class="out-text">' + kit.handles.map(function (n) { return esc(n); }).join('\n') + '<div class="tiny dim">※ 실제 사용 가능 여부는 각 플랫폼에서 중복 확인 필요</div></div></div>' +
        '<div class="bk-block"><div class="out-head"><b>채널 소개문 (법정 명시사항 5종 포함)</b><button type="button" class="btn btn-sm btn-soft" data-copy-kit="intro">복사</button></div><div class="out-text">' + esc(kit.intro) + '</div></div>' +
        '<div class="bk-block"><div class="out-head"><b>짧은 소개문</b><button type="button" class="btn btn-sm btn-soft" data-copy-kit="introShort">복사</button></div><div class="out-text">' + esc(kit.introShort) + '</div></div>' +
        '<div class="bk-block bk-wide"><div class="out-head"><b>상단 고정 링크 안내 문구</b><button type="button" class="btn btn-sm btn-soft" data-copy-kit="topLink">복사</button></div><div class="out-text">' + esc(kit.topLink) + '</div></div>' +
      '</div>' +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn btn-sm btn-soft" data-copy-kit="all">키트 전체 복사</button><button type="button" class="btn btn-sm btn-ghost" data-go="listing">중개사무소 정보 입력 →</button></div>';
  }

  /* ============================================================
     SNS 홍보 영상 스튜디오 — Canvas + MediaRecorder (외부 서버·API·과금 0)
     ============================================================ */
  var VIDEO_RATIOS = {
    '9:16': { w: 720, h: 1280, label: '9:16 세로형 (숏폼·릴스)', maxW: 320, maxH: 560 },
    '1:1': { w: 720, h: 720, label: '1:1 정사각 (SNS 피드·썸네일)', maxW: 480, maxH: 480 },
    '16:9': { w: 1280, h: 720, label: '16:9 가로형 (가로 영상·웹 삽입)', maxW: 720, maxH: 420 }
  };
  var VIDEO_THEMES = {
    blue: { name: '블루', bg: ['#eef4ff', '#dbeafe', '#c7d2fe'], accent: '#4338ca', accent2: '#2563eb', sky: '#0ea5e9', ink: '#101a3c', sub: '#3b4a6b' },
    emerald: { name: '에메랄드', bg: ['#ecfdf5', '#ccfbf1', '#a7f3d0'], accent: '#0f766e', accent2: '#10b981', sky: '#14b8a6', ink: '#0b2b27', sub: '#2f5b55' },
    sunset: { name: '선셋', bg: ['#fff7ed', '#ffedd5', '#fecdd3'], accent: '#be123c', accent2: '#f97316', sky: '#fb7185', ink: '#3b0a1e', sub: '#6b3b4a' },
    gold: { name: '골드', bg: ['#fffbeb', '#fef3c7', '#fde68a'], accent: '#92400e', accent2: '#d97706', sky: '#ca8a04', ink: '#3b2606', sub: '#6b5320' }
  };
  var videoPhotos = [];
  var videoOutputs = [];
  var vstate = { canvas: null, slides: [], cfg: null, listing: null, recording: false, playing: false, raf: 0, t0: 0, dur: 15, lastDraw: 0, rec: null, chunks: [], blob: null, url: null, audio: null, shareFile: null, narration: '' };
  var voiceBuf = null, voiceName = '', decodeCtx = null;

  function vFont(px, weight) { return (weight || 700) + ' ' + Math.max(10, Math.round(px)) + 'px "Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif'; }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function hexA(hex, a) {
    var h = String(hex || '#000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); if (!isFinite(n)) n = 0;
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function wrapLines(ctx, text, maxW, maxLines) {
    var out = []; var paras = String(text == null ? '' : text).split('\n');
    paras.forEach(function (para) {
      if (!para.trim()) { out.push(''); return; }
      var line = '';
      for (var i = 0; i < para.length; i++) {
        var ch = para[i];
        if (ctx.measureText(line + ch).width > maxW && line) {
          var sp = line.lastIndexOf(' ');
          if (sp > 0 && sp >= line.length - 8) { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; }
          else { out.push(line); line = ch; }
        } else line += ch;
      }
      if (line) out.push(line);
    });
    if (maxLines && out.length > maxLines) {
      out = out.slice(0, maxLines);
      var last = out[maxLines - 1];
      out[maxLines - 1] = last.length > 1 ? last.slice(0, last.length - 1) + '…' : last + '…';
    }
    return out;
  }
  function drawTextBlock(ctx, text, x, y, maxW, size, weight, color, lineH, maxLines) {
    ctx.font = vFont(size, weight); ctx.fillStyle = color; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    var lines = wrapLines(ctx, text, maxW, maxLines);
    lines.forEach(function (ln, i) { ctx.fillText(ln, x, y + i * (lineH || size * 1.3)); });
    return y + lines.length * (lineH || size * 1.3);
  }
  function drawCentered(ctx, text, cx, y, maxW, size, weight, color, lineH, maxLines) {
    ctx.font = vFont(size, weight); ctx.fillStyle = color; ctx.textBaseline = 'top'; ctx.textAlign = 'center';
    var lines = wrapLines(ctx, text, maxW, maxLines);
    lines.forEach(function (ln, i) { ctx.fillText(ln, cx, y + i * (lineH || size * 1.3)); });
    ctx.textAlign = 'left';
    return y + lines.length * (lineH || size * 1.3);
  }
  function drawBg(ctx, W, H, th) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, th.bg[0]); g.addColorStop(0.55, th.bg[1]); g.addColorStop(1, th.bg[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    [[0.12, 0.1, 0.42], [0.92, 0.22, 0.4], [0.18, 0.96, 0.4], [0.88, 0.9, 0.36], [0.5, 0.5, 0.3]].forEach(function (b, i) {
      var cx = W * b[0], cy = H * b[1], r = Math.min(W, H) * b[2];
      var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, i % 2 ? 'rgba(255,255,255,0.85)' : hexA(th.accent2, 0.16));
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    });
  }
  function drawWatermark(ctx, W, H, th, o) {
    var name = String((o && o.name) || '').trim() || '중개사무소 상호 미입력';
    var sz = Math.max(20, Math.min(W, H) * 0.034);
    ctx.font = vFont(sz, 800); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    var tw = ctx.measureText(name).width;
    var h = sz * 1.9, x = 24, y = 24;
    rr(ctx, x, y, tw + 36, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,0.84)'; ctx.fill();
    ctx.fillStyle = th.accent; ctx.fillText(name, x + 18, y + h / 2 + 1);
  }
  function drawCaption(ctx, W, H, th, slide, cfg, U, dark) {
    if (!cfg.captions || !slide.caption) return;
    var pad = 26 * U;
    var yTop = (W > H * 1.4) ? H - 112 * U : H - 156 * U;
    ctx.font = vFont(29 * U, 800); ctx.textAlign = 'left';
    var lines = wrapLines(ctx, slide.caption, W - pad * 2 - 56 * U, 2);
    var bh = 24 * U + lines.length * 38 * U;
    rr(ctx, pad, yTop, W - pad * 2, bh, 22 * U);
    ctx.fillStyle = dark ? 'rgba(8,14,36,0.58)' : hexA(th.ink, 0.86); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'top';
    lines.forEach(function (ln, i) { ctx.fillText(ln, pad + 28 * U, yTop + 12 * U + i * 38 * U); });
  }
  function drawProgress(ctx, W, H, th, overall, idx, n, U, dark) {
    var bh = 8 * U, y = H - 20 * U;
    rr(ctx, 24 * U, y, W - 48 * U, bh, bh / 2); ctx.fillStyle = dark ? 'rgba(255,255,255,0.3)' : 'rgba(16,26,60,0.12)'; ctx.fill();
    var fw = Math.max(bh, (W - 48 * U) * Math.min(1, Math.max(0, overall)));
    rr(ctx, 24 * U, y, fw, bh, bh / 2); ctx.fillStyle = th.accent2; ctx.fill();
    ctx.font = vFont(20 * U, 800); ctx.fillStyle = dark ? 'rgba(255,255,255,0.92)' : th.sub; ctx.textBaseline = 'bottom'; ctx.textAlign = 'right';
    ctx.fillText((idx + 1) + ' / ' + n, W - 24 * U, y - 6 * U); ctx.textAlign = 'left';
  }
  function drawRows(ctx, x, y, w, h, rows, th, U) {
    var n = rows.length; if (!n) return;
    var gap = 8 * U, rh = Math.min(72 * U, (h - gap * (n - 1)) / n);
    rows.forEach(function (r, i) {
      var ry = y + i * (rh + gap);
      rr(ctx, x, ry, w, rh, 16 * U); ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.94)'; ctx.fill();
      ctx.font = vFont(Math.min(24 * U, rh * 0.44), 800); ctx.fillStyle = th.accent; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText(r[0], x + 22 * U, ry + rh / 2 + 1);
      var val = String(r[1] == null ? '—' : r[1]);
      ctx.font = vFont(Math.min(26 * U, rh * 0.46), 800); ctx.fillStyle = th.ink;
      var maxW = w - 250 * U;
      if (ctx.measureText(val).width > maxW) { while (ctx.measureText(val + '…').width > maxW && val.length > 3) val = val.slice(0, -1); val += '…'; }
      ctx.textAlign = 'right'; ctx.fillText(val, x + w - 22 * U, ry + rh / 2 + 1); ctx.textAlign = 'left';
    });
  }
  function specRows(l) {
    return [
      ['거래형태', l.deal || '—'], ['가격', priceText(l)], ['면적', areaText(l)],
      ['층 / 총층', (l.floor || '—') + ' / ' + (l.totalFloor || '—')],
      ['방 / 욕실', (l.rooms || l.baths) ? ((l.rooms || '—') + '개 / ' + (l.baths || '—') + '개') : '—'], ['방향', l.direction || '—'],
      ['입주가능일', l.moveIn || '—'], ['주차', l.parking || '—'],
      ['관리비', mgmtText(l)], ['사용승인일', l.approval ? fmtDateKo(l.approval) : '—']
    ];
  }
  function drawCover(ctx, W, H, th, l, o, cfg, U, ty, slide) {
    var pad = W * 0.075, cw = W - pad * 2, wide = W > H * 1.4, fs = wide ? 0.78 : 1;
    var ch = H * (wide ? 0.68 : 0.64), cx = pad, cy = (wide ? H * 0.15 : Math.max(H * 0.14, 120 * U)) + ty;
    ctx.save(); ctx.shadowColor = 'rgba(37,63,150,0.18)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
    rr(ctx, cx, cy, cw, ch, 40 * U); ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill(); ctx.restore();
    rr(ctx, cx, cy, cw, 92 * U * fs, 40 * U); ctx.fillStyle = hexA(th.accent, 0.12); ctx.fill();
    var chipTxt = (slide.hook ? slide.hook + '  ' : '') + '매물 소개 · ' + (l.deal || '');
    ctx.font = vFont(24 * U * fs, 800); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    var chipW = Math.min(cw - 60 * U, ctx.measureText(chipTxt).width + 44 * U);
    rr(ctx, cx + 30 * U, cy + 26 * U * fs, chipW, 46 * U * fs, 23 * U); ctx.fillStyle = th.accent; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(chipTxt, cx + 50 * U, cy + 50 * U * fs);
    var y = cy + 92 * U * fs;
    y = drawTextBlock(ctx, l.title || '매물 정보', cx + 34 * U, y, cw - 68 * U, 50 * U * fs, 900, th.ink, 58 * U * fs, 2);
    ctx.font = vFont(56 * U * fs, 900); ctx.fillStyle = th.accent; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    var priceLines = wrapLines(ctx, priceText(l), cw - 68 * U, 2);
    priceLines.forEach(function (ln, i) { ctx.fillText(ln, cx + 34 * U, y + 10 * U + i * 64 * U * fs); });
    y += 10 * U + priceLines.length * 64 * U * fs + 6 * U;
    y = drawTextBlock(ctx, areaText(l), cx + 34 * U, y, cw - 68 * U, 32 * U * fs, 800, th.accent2, 40 * U * fs, 2);
    if (l.direction || l.moveIn) y = drawTextBlock(ctx, [l.direction, l.moveIn ? '입주 ' + l.moveIn : ''].filter(Boolean).join(' · '), cx + 34 * U, y + 4 * U, cw - 68 * U, 26 * U * fs, 700, th.sub, 34 * U * fs, 1);
    drawTextBlock(ctx, '📍 ' + addrShort(l), cx + 34 * U, Math.min(y + 10 * U, cy + ch - 92 * U), cw - 68 * U, 24 * U * fs, 700, th.sub, 30 * U * fs, 2);
    ctx.font = vFont(21 * U * fs, 700); ctx.fillStyle = th.sub; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left';
    ctx.fillText('문의 · ' + (String((o && o.name) || '').trim() || '중개사무소 상호 미입력'), cx + 34 * U, cy + ch - 26 * U);
  }
  function drawPhotoSlide(ctx, W, H, th, slide, p, l, o, cfg, U) {
    var img = slide.img;
    var zoom = 1 + 0.07 * p;
    var s = Math.max(W / img.width, H / img.height) * zoom;
    var dw = img.width * s, dh = img.height * s;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    var g = ctx.createLinearGradient(0, H * 0.4, 0, H);
    g.addColorStop(0, 'rgba(8,14,36,0)'); g.addColorStop(0.55, 'rgba(8,14,36,0.55)'); g.addColorStop(1, 'rgba(8,14,36,0.88)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    drawWatermark(ctx, W, H, th, o);
    var x = W * 0.075, maxW = W - x * 2, wide = W > H * 1.4;
    var y = wide ? H * 0.48 : H * 0.56;
    y = drawTextBlock(ctx, areaText(l) + (l.direction ? ' · ' + l.direction : ''), x, y, maxW, 27 * U, 700, 'rgba(255,255,255,0.85)', 36 * U, 1);
    y = drawTextBlock(ctx, l.title, x, y + 6 * U, maxW, 44 * U, 900, '#ffffff', 54 * U, 3);
    ctx.font = vFont(48 * U, 900); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText(priceText(l), x, y + 4 * U);
    drawCaption(ctx, W, H, th, slide, cfg, U, true);
    drawProgress(ctx, W, H, th, slide._overall || 0, slide._idx || 0, slide._n || 1, U, true);
  }
  function drawBigCard(ctx, W, H, th, slide, l, o, cfg, U, ty) {
    var pad = W * 0.07, wide = W > H * 1.4, fs = wide ? 0.84 : 1;
    ctx.font = vFont(32 * U * fs, 800); ctx.fillStyle = th.accent2; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText(slide.label || '', pad, H * 0.15 + ty);
    var cw = W - pad * 2, ch = H * 0.34, cy = H * 0.16 + 58 * U * fs + ty;
    ctx.save(); ctx.shadowColor = 'rgba(37,63,150,0.16)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
    rr(ctx, pad, cy, cw, ch, 40 * U); ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill(); ctx.restore();
    var bigTxt = String(slide.big || '');
    var fsz = Math.min(84 * U, cw / 7);
    ctx.font = vFont(fsz, 900);
    while (fsz > 26 * U && ctx.measureText(bigTxt).width > cw - 80 * U) { fsz -= 2; ctx.font = vFont(fsz, 900); }
    ctx.fillStyle = th.accent; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    var lines = wrapLines(ctx, bigTxt, cw - 80 * U, 2);
    var lh = fsz * 1.15, totalH = lines.length * lh, ly = cy + (ch - totalH) / 2;
    lines.forEach(function (ln, i) { ctx.fillText(ln, pad + 40 * U, ly + i * lh); });
    if (slide.sub) drawTextBlock(ctx, slide.sub, pad, cy + ch + 20 * U, cw, 30 * U * fs, 800, th.sub, 40 * U * fs, 2);
  }
  function drawSpecs(ctx, W, H, th, l, o, cfg, U, ty) {
    var pad = W * 0.07, wide = W > H * 1.4, fs = wide ? 0.82 : 1;
    ctx.font = vFont(44 * U * fs, 900); ctx.fillStyle = th.ink; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText('핵심 스펙', pad, H * 0.12 + ty);
    var rows = specRows(l);
    var top = H * 0.12 + 70 * U * fs + ty, availH = H * 0.78 - 70 * U * fs - ty;
    if (wide) drawRows(ctx, pad, top, W - pad * 2, Math.min(availH, 6 * 68 * U), rows.slice(0, 6), th, U * fs);
    else drawRows(ctx, pad, top, W - pad * 2, Math.min(availH, 9 * 70 * U), rows.slice(0, 9), th, U * fs);
  }
  function drawPoints(ctx, W, H, th, l, o, cfg, U, ty) {
    var pad = W * 0.07, wide = W > H * 1.4, fs = wide ? 0.84 : 1;
    ctx.font = vFont(44 * U * fs, 900); ctx.fillStyle = th.ink; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText('이런 점이 좋아요', pad, H * 0.12 + ty);
    var f = featuresOf(l);
    var pts = (f.length ? f : ['현장에서 직접 확인한 매물입니다.', areaText(l), (l.direction || '') + (l.moveIn ? ' · 입주 ' + l.moveIn : '')]).slice(0, 3);
    var y = H * 0.12 + 80 * U * fs + ty, cw = W - pad * 2;
    var bh = Math.min(146 * U, (H * 0.72 - 80 * U) / 3 - 16 * U);
    pts.forEach(function (t, i) {
      var by = y + i * (bh + 16 * U);
      ctx.save(); ctx.shadowColor = 'rgba(37,63,150,0.14)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
      rr(ctx, pad, by, cw, bh, 26 * U); ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.arc(pad + 54 * U, by + bh / 2, 28 * U, 0, Math.PI * 2); ctx.fillStyle = [th.accent, th.accent2, th.sky][i % 3]; ctx.fill();
      ctx.font = vFont(28 * U, 900); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), pad + 54 * U, by + bh / 2 + 1); ctx.textAlign = 'left';
      var tl = wrapLines(ctx, t, cw - 130 * U, 2);
      var th0 = tl.length * 36 * U;
      drawTextBlock(ctx, t, pad + 102 * U, by + bh / 2 - th0 / 2, cw - 130 * U, 30 * U * fs, 800, th.ink, 36 * U, 2);
    });
  }
  function drawLegal(ctx, W, H, th, l, o, cfg, U, ty) {
    var pad = W * 0.07, wide = W > H * 1.4, fs = wide ? 0.8 : 1;
    ctx.font = vFont(40 * U * fs, 900); ctx.fillStyle = th.ink; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText('표시·광고 필수 정보', pad, H * 0.1 + ty);
    var rows = [
      ['중개사무소 명칭', o.name || '미입력(확인 필요)'], ['개업공인중개사', o.rep || '미입력(확인 필요)'],
      ['등록번호', o.regNo || '미입력(확인 필요)'], ['연락처', o.tel || '미입력(확인 필요)'],
      ['소재지', o.addr || '미입력(확인 필요)'], ['위반건축물 · 미등기', (l.violation || '—') + ' / ' + (l.unregistered || '—')]
    ];
    var top = H * 0.1 + 66 * U * fs + ty, availH = H * 0.8 - 66 * U * fs - ty;
    drawRows(ctx, pad, top, W - pad * 2, Math.min(availH - 34 * U, 6 * 66 * U), rows, th, U * fs);
    ctx.font = vFont(20 * U * fs, 700); ctx.fillStyle = th.sub; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left';
    ctx.fillText('계약 전 등기부등본·건축물대장 최신본 확인 · 과장·보장 표현을 쓰지 않았습니다', pad, H - 66 * U);
  }
  function drawContact(ctx, W, H, th, l, o, cfg, U, ty) {
    var pad = W * 0.08, wide = W > H * 1.4, fs = wide ? 0.86 : 1;
    var name = String((o && o.name) || '').trim() || '중개사무소 상호 미입력';
    var y = drawCentered(ctx, name, W / 2, H * 0.14 + ty, W - pad * 2, 46 * U * fs, 900, th.ink, 58 * U * fs, 2);
    y = drawCentered(ctx, (o.rep ? o.rep + ' 공인중개사' : '개업공인중개사 미입력') + ' · 등록번호 ' + (o.regNo || '미입력'), W / 2, y + 6 * U, W - pad * 2, 26 * U * fs, 800, th.sub, 34 * U * fs, 1);
    var tel = o.tel || '연락처 미입력';
    ctx.font = vFont(54 * U * fs, 900);
    var pw = Math.min(W - pad * 2, ctx.measureText(tel).width + 90 * U), px = (W - pw) / 2, py = H * 0.4 + ty, ph = 104 * U * fs;
    ctx.save(); ctx.shadowColor = hexA(th.accent, 0.35); ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
    rr(ctx, px, py, pw, ph, ph / 2); var g = ctx.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, th.accent); g.addColorStop(1, th.accent2); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tel, W / 2, py + ph / 2 + 2); ctx.textAlign = 'left';
    var yy = py + ph + 22 * U * fs;
    yy = drawCentered(ctx, '📍 ' + (o.addr || '소재지 미입력'), W / 2, yy, W - pad * 2, 24 * U * fs, 700, th.sub, 32 * U * fs, 2);
    var kit = brandKit(o);
    drawCentered(ctx, '채널명 추천 · ' + kit.names[0], W / 2, yy + 12 * U, W - pad * 2, 22 * U * fs, 800, th.accent, 30 * U * fs, 1);
    ctx.font = vFont(18 * U * fs, 700); ctx.fillStyle = th.sub; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('본 영상은 매물 소개 참고용 · 계약 전 공적장부 확인 · 문의는 사무소 대표번호로', W / 2, H - 66 * U); ctx.textAlign = 'left';
  }
  function drawSlideAt(slide, p, idx, n, overall, l, cfg) {
    var cv = vstate.canvas, ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    var th = VIDEO_THEMES[cfg.theme] || VIDEO_THEMES.blue;
    var o = state.office || {};
    var U = Math.min(W, H) / 720;
    slide._overall = overall; slide._idx = idx; slide._n = n;
    ctx.clearRect(0, 0, W, H);
    if (slide.type === 'photo' && slide.img) { drawPhotoSlide(ctx, W, H, th, slide, p, l, o, cfg, U); return; }
    drawBg(ctx, W, H, th);
    drawWatermark(ctx, W, H, th, o);
    var ease = 1 - Math.pow(1 - Math.min(1, p * 5 + 0.3), 3);
    var ty = (1 - ease) * 26 * U;
    ctx.save(); ctx.globalAlpha = ease;
    if (slide.type === 'cover') drawCover(ctx, W, H, th, l, o, cfg, U, ty, slide);
    else if (slide.type === 'specs') drawSpecs(ctx, W, H, th, l, o, cfg, U, ty);
    else if (slide.type === 'points') drawPoints(ctx, W, H, th, l, o, cfg, U, ty);
    else if (slide.type === 'legal') drawLegal(ctx, W, H, th, l, o, cfg, U, ty);
    else if (slide.type === 'contact') drawContact(ctx, W, H, th, l, o, cfg, U, ty);
    else drawBigCard(ctx, W, H, th, slide, l, o, cfg, U, ty);
    ctx.restore();
    drawCaption(ctx, W, H, th, slide, cfg, U, false);
    drawProgress(ctx, W, H, th, overall, idx, n, U, false);
  }
  function drawAt(t) {
    if (!vstate.canvas || !vstate.slides.length || !vstate.cfg || !vstate.listing) return;
    var cfg = vstate.cfg, n = vstate.slides.length, per = cfg.dur / n;
    var idx = Math.min(n - 1, Math.max(0, Math.floor(t / per)));
    var p = per > 0 ? Math.min(1, Math.max(0, (t - idx * per) / per)) : 1;
    drawSlideAt(vstate.slides[idx], p, idx, n, Math.min(1, t / cfg.dur), vstate.listing, cfg);
  }
  function toneHooks(l, tone) {
    var o = state.office || {};
    var dong = (l.addr || '').split(' ').slice(-1)[0] || '';
    var f0 = featuresOf(l)[0] || '현장 모습';
    var h;
    if (tone === 'hype') {
      h = { chip: '⏸ 잠깐!', cover: '잠깐! 혹시 ' + (dong ? dong + ' ' : '') + (l.deal || '') + ' ' + (l.kind || '') + ' 찾으셨나요? ' + priceText(l) + ', 3초만 확인해 보세요.',
        photo: f0 + ' — 직접 보면 더 와닿아요.', price: '가격부터 확인해 보세요! ' + priceText(l), area: '면적도 챙겨 보세요. ' + areaText(l),
        specs: '핵심 조건만 빠르게 훑어보세요.', points: '여기, 눈이 가는 포인트 ' + Math.min(3, Math.max(1, featuresOf(l).length)) + '가지!',
        legal: '표시·광고 필수 정보도 꼭 확인하세요.', contact: '궁금하면 지금 바로 문의하세요. ' + (o.tel || '') };
    } else if (tone === 'warm') {
      h = { chip: '☀ 오늘의 매물', cover: '안녕하세요, 오늘 함께 살펴볼 매물은 ' + l.title + '입니다. ' + priceText(l) + '이에요.', photo: f0 + '을 함께 봐요.',
        price: '가격은 ' + priceText(l) + '입니다.', area: '면적은 ' + areaText(l) + '입니다.', specs: '꼼꼼하게 체크해 볼게요.', points: '이런 점이 마음에 듭니다.',
        legal: '계약 전 꼭 확인하실 정보입니다.', contact: '편하게 문의해 주세요. ' + (o.tel || '') };
    } else {
      h = { chip: '', cover: '오늘 소개할 매물은 ' + l.title + '입니다. ' + priceText(l) + '입니다.', photo: l.title + ' · ' + priceText(l), price: '가격 ' + priceText(l), area: '면적 ' + areaText(l),
        specs: '핵심 스펙입니다.', points: '이런 점이 좋습니다.', legal: '표시·광고 필수 정보입니다.', contact: '문의 ' + (o.tel || '') };
    }
    Object.keys(h).forEach(function (k) { h[k] = safeFixText(h[k]); });
    return h;
  }
  function buildSlides(l, cfg) {
    var tone = state.tone || 'trust';
    var nh = toneHooks(l, tone);
    var slides = [{ type: 'cover', hook: nh.chip, caption: nh.cover }];
    var photos = videoPhotos.slice(0, 6);
    if (photos.length) {
      photos.forEach(function (ph) { slides.push({ type: 'photo', img: ph.img, caption: nh.photo }); });
    } else {
      slides.push({ type: 'big', label: '가격', big: priceText(l), sub: areaText(l), caption: nh.price });
      if (num(l.area)) slides.push({ type: 'big', label: '면적', big: l.area + '㎡', sub: (l.area / 3.305785).toFixed(1) + '평' + (num(l.supply) ? ' · 공급 ' + l.supply + '㎡' : ''), caption: nh.area });
      else slides.push({ type: 'big', label: '입주 · 주차', big: l.moveIn || '확인 필요', sub: '주차 ' + (l.parking || '확인 필요'), caption: nh.area });
    }
    if (cfg.specs) slides.push({ type: 'specs', caption: nh.specs });
    slides.push({ type: 'points', caption: nh.points });
    if (cfg.legal) slides.push({ type: 'legal', caption: nh.legal });
    if (cfg.contact) slides.push({ type: 'contact', caption: nh.contact });
    while (slides.length * 1.2 > cfg.dur) {
      var pi = -1;
      for (var i = 0; i < slides.length; i++) if (slides[i].type === 'photo' || slides[i].type === 'big') { pi = i; break; }
      if (pi === -1 || slides.length <= 4) break;
      slides.splice(pi, 1);
    }
    return slides;
  }
  function videoListingFor(cfg) {
    if (cfg.source === 'memo') { var m = memoResult(); return m.hasMemo ? m.listing : null; }
    var l = listingById(cfg.source); if (!l) l = state.listings[0];
    return l || null;
  }
  function readVideoConfig() {
    var v = state.video || {};
    return {
      source: $('videoSourceSel') ? $('videoSourceSel').value : (v.source || 'memo'),
      ratio: $('videoRatio') ? $('videoRatio').value : (v.ratio || '9:16'),
      dur: Number($('videoDur') ? $('videoDur').value : (v.dur || 15)) || 15,
      theme: $('videoTheme') ? $('videoTheme').value : (v.theme || 'blue'),
      captions: $('videoCaptions') ? $('videoCaptions').checked : v.captions !== false,
      specs: $('videoSpecs') ? $('videoSpecs').checked : v.specs !== false,
      legal: $('videoLegal') ? $('videoLegal').checked : v.legal !== false,
      contact: $('videoContact') ? $('videoContact').checked : v.contact !== false,
      bgm: $('videoBgm') ? $('videoBgm').checked : v.bgm !== false
    };
  }
  function saveVideoConfig() {
    var c = readVideoConfig();
    state.video.ratio = c.ratio; state.video.dur = c.dur; state.video.theme = c.theme;
    state.video.captions = c.captions; state.video.specs = c.specs; state.video.legal = c.legal; state.video.contact = c.contact; state.video.bgm = c.bgm;
    state.video.source = c.source;
    saveState();
  }
  function refreshVideoSelect() {
    var sel = $('videoSourceSel'); if (!sel) return;
    var cur = state.video.source || 'memo';
    sel.innerHTML = '<option value="memo">✎ 자유 홍보 메모</option>' + state.listings.map(function (l) {
      return '<option value="' + esc(l.id) + '">' + esc(l.title) + ' — ' + esc(priceText(l)) + '</option>';
    }).join('');
    if (cur !== 'memo' && !listingById(cur)) cur = state.listings.length ? state.listings[0].id : 'memo';
    sel.value = cur; state.video.source = cur;
    toggleVideoMemoBox();
  }
  function toggleVideoMemoBox() {
    var wrap = $('videoMemoWrap'), sel = $('videoSourceSel'); if (!wrap || !sel) return;
    wrap.classList.toggle('hidden', sel.value !== 'memo');
    var ta = $('videoMemo'); if (ta && ta.value !== state.memo) ta.value = state.memo || '';
  }
  function renderNarration(l, cfg) {
    var ta = $('narrationScript'); if (!ta || !l) return;
    var h = toneHooks(l, state.tone || 'trust');
    var lines = [
      '[0~3초 훅] ' + h.cover,
      '[가격] ' + h.price,
      '[면적] ' + h.area,
      '[스펙] ' + h.specs + ' ' + areaText(l),
      '[포인트] ' + h.points,
      '[필수 정보] ' + h.legal,
      '[문의] ' + h.contact
    ].join('\n');
    ta.value = lines; vstate.narration = lines;
  }
  function renderVideoCopy(l) {
    var box = $('videoCopyBox'); if (!box) return;
    if (!l) { box.innerHTML = '<div class="tiny dim">매물 또는 자유 홍보 메모를 고르면 업로드용 제목·설명란·고정 댓글·해시태그가 생성됩니다.</div>'; videoOutputs = []; return; }
    videoOutputs = applyToneToBlocks(chVideoDesc(l), 'videodesc', l, state.tone || 'trust');
    box.innerHTML = videoOutputs.map(function (b, i) {
      return '<div class="out-block"><div class="out-head"><b>' + esc(b.title) + '</b><button type="button" class="btn btn-sm btn-soft" data-copy-vout="' + i + '">복사</button></div><div class="out-text">' + esc(b.text) + '</div></div>';
    }).join('');
  }
  function prepareVideo(cfg, l) {
    var cv = $('videoCanvas'); if (!cv || !l) return;
    var ratio = VIDEO_RATIOS[cfg.ratio] || VIDEO_RATIOS['9:16'];
    vstate.canvas = cv;
    if (cv.width !== ratio.w || cv.height !== ratio.h) { cv.width = ratio.w; cv.height = ratio.h; }
    cv.style.maxWidth = ratio.maxW + 'px'; cv.style.maxHeight = ratio.maxH + 'px';
    vstate.cfg = cfg; vstate.listing = l; vstate.dur = cfg.dur;
    vstate.slides = buildSlides(l, cfg);
    if (vstate.recording || vstate.playing) { return; }
    renderVideoCopy(l); renderNarration(l, cfg);
    drawAt(0);
    var pb = $('videoProgress'); if (pb) pb.style.width = '0%';
    var pt = $('videoProgressText'); if (pt) pt.textContent = '0.0 / ' + cfg.dur + '초 · 슬라이드 ' + vstate.slides.length + '장';
    var sm = $('videoSlideMeta'); if (sm) sm.textContent = ratio.label + ' · ' + ratio.w + '×' + ratio.h + ' · 슬라이드 ' + vstate.slides.length + '장 · 테마 ' + (VIDEO_THEMES[cfg.theme] || VIDEO_THEMES.blue).name + ' · 배경음 ' + (cfg.bgm ? '켬' : '끔') + (voiceBuf ? ' · 본인 녹음 믹싱' : '');
  }
  function initVideoTab() {
    if (!$('videoCanvas')) return;
    refreshVideoSelect();
    renderToneToggles();
    renderBrandKit('brandKitVideo');
    var v = state.video;
    if ($('videoRatio')) $('videoRatio').value = v.ratio;
    if ($('videoDur')) $('videoDur').value = String(v.dur);
    if ($('videoTheme')) $('videoTheme').value = v.theme;
    if ($('videoCaptions')) $('videoCaptions').checked = v.captions !== false;
    if ($('videoSpecs')) $('videoSpecs').checked = v.specs !== false;
    if ($('videoLegal')) $('videoLegal').checked = v.legal !== false;
    if ($('videoContact')) $('videoContact').checked = v.contact !== false;
    if ($('videoBgm')) $('videoBgm').checked = v.bgm !== false;
    if ($('videoStatus') && !vstate.recording && !vstate.playing && !vstate.blob) $('videoStatus').textContent = '매물을 고르고 「미리보기 재생」 또는 「영상 만들기」를 누르세요.';
    var cfg = readVideoConfig();
    var l = videoListingFor(cfg);
    if (l) prepareVideo(cfg, l);
    else { renderVideoCopy(null); if ($('videoCopyBox')) $('videoCopyBox').innerHTML = '<div class="tiny dim">자유 홍보 메모를 입력하거나 매물을 등록하면 업로드용 문구가 생성됩니다.</div>'; }
    refreshTtsVoices();
  }
  function refreshVideoText() {
    if (!$('videoCanvas')) return;
    var cfg = readVideoConfig();
    var l = videoListingFor(cfg);
    if (!l) return;
    if (!vstate.playing && !vstate.recording) prepareVideo(cfg, l);
    else { renderVideoCopy(l); renderNarration(l, cfg); }
  }
  function setProgress(frac, t, dur) {
    var pb = $('videoProgress'); if (pb) pb.style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%';
    var pt = $('videoProgressText'); if (pt) pt.textContent = (Math.round(t * 10) / 10).toFixed(1) + ' / ' + dur + '초' + (vstate.slides.length ? ' · 슬라이드 ' + vstate.slides.length + '장' : '');
  }
  function pickVideoMime() {
    if (!window.MediaRecorder) return '';
    var cands = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (var i = 0; i < cands.length; i++) { try { if (MediaRecorder.isTypeSupported(cands[i])) return cands[i]; } catch (e) {} }
    return '';
  }
  function setupAudioForRecord(dur) {
    var useVoice = !!voiceBuf, useBgm = state.video.bgm !== false && !useVoice;
    if (!useVoice && !useBgm) return null;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var ctx = new AC(); if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} }
    var master = ctx.createGain(); master.gain.value = 1;
    var dest = ctx.createMediaStreamDestination(); master.connect(dest); try { master.connect(ctx.destination); } catch (e) {}
    var t0 = ctx.currentTime + 0.08, sources = [];
    if (useVoice) {
      var src = ctx.createBufferSource(); src.buffer = voiceBuf; var g = ctx.createGain(); g.gain.value = 0.95;
      src.connect(g); g.connect(master); src.start(t0); try { src.stop(t0 + dur); } catch (e) {}
      sources.push(src);
    } else {
      var bg = ctx.createGain(); bg.gain.value = 0.06; bg.connect(master);
      var chords = [[261.63, 329.63, 392.0], [293.66, 369.99, 440.0], [246.94, 311.13, 392.0], [220.0, 277.18, 329.63]];
      var step = 2.5, cnt = Math.ceil(dur / step);
      for (var i = 0; i < cnt; i++) {
        chords[i % chords.length].forEach(function (freq) {
          var os = ctx.createOscillator(); os.type = 'triangle'; os.frequency.value = freq;
          var gg = ctx.createGain();
          gg.gain.setValueAtTime(0.0001, t0 + i * step);
          gg.gain.linearRampToValueAtTime(0.5, t0 + i * step + 0.7);
          gg.gain.linearRampToValueAtTime(0.0001, t0 + i * step + step - 0.05);
          os.connect(gg); gg.connect(bg); os.start(t0 + i * step); os.stop(t0 + i * step + step); sources.push(os);
        });
      }
    }
    return { ctx: ctx, dest: dest, master: master, sources: sources };
  }
  function closeAudio() {
    if (vstate.audio) { try { vstate.audio.ctx.close(); } catch (e) {} vstate.audio = null; }
  }
  function startTick(dur, isRecord) {
    vstate.t0 = performance.now(); vstate.dur = dur; vstate.lastDraw = 0;
    if (vstate.raf) cancelAnimationFrame(vstate.raf);
    function tick() {
      var now = performance.now();
      var t = Math.min(dur, (now - vstate.t0) / 1000);
      if (now - vstate.lastDraw >= 30) { drawAt(t); vstate.lastDraw = now; setProgress(t / dur, t, dur); }
      if (t >= dur) { onTickEnd(isRecord); return; }
      vstate.raf = requestAnimationFrame(tick);
    }
    vstate.raf = requestAnimationFrame(tick);
  }
  function onTickEnd(isRecord) {
    if (isRecord) {
      if (vstate.rec && vstate.rec.state !== 'inactive') { try { vstate.rec.stop(); } catch (e) {} }
    } else {
      vstate.playing = false;
      if ($('videoStatus')) $('videoStatus').textContent = '미리보기 재생이 끝났습니다. 마음에 들면 「영상 만들기」로 파일을 생성하세요.';
      if ($('btnVideoPlay')) $('btnVideoPlay').disabled = false;
      if ($('btnVideoRecord')) $('btnVideoRecord').disabled = false;
      setProgress(1, vstate.dur, vstate.dur);
    }
  }
  function startPreview() {
    if (vstate.recording || vstate.playing) return;
    var cfg = readVideoConfig(), l = videoListingFor(cfg);
    if (!l) { toast('매물을 먼저 저장하거나 자유 홍보 메모를 입력하세요'); return; }
    prepareVideo(cfg, l);
    if (!vstate.slides.length) { toast('슬라이드를 만들 내용이 부족합니다'); return; }
    vstate.playing = true;
    if ($('btnVideoPlay')) $('btnVideoPlay').disabled = true;
    if ($('btnVideoRecord')) $('btnVideoRecord').disabled = true;
    if ($('videoStatus')) $('videoStatus').textContent = '미리보기 재생 중… (화면만 재생 · 소리는 「영상 만들기」에 함께 들어갑니다)';
    startTick(cfg.dur, false);
  }
  function startRecording() {
    if (vstate.recording) return;
    var cfg = readVideoConfig(), l = videoListingFor(cfg);
    if (!l) { toast('매물을 먼저 저장하거나 자유 홍보 메모를 입력하세요'); return; }
    if (vstate.playing) stopActive(true);
    prepareVideo(cfg, l);
    if (!vstate.slides.length) { toast('슬라이드를 만들 내용이 부족합니다'); return; }
    var mime = pickVideoMime();
    var cv = $('videoCanvas');
    if (!window.MediaRecorder || !cv.captureStream || !mime) {
      if ($('videoStatus')) $('videoStatus').textContent = '이 브라우저는 영상 녹화(MediaRecorder)를 지원하지 않습니다. 최신 Chrome·Edge·Safari에서 다시 시도해 주세요.';
      return;
    }
    try {
      var stream = cv.captureStream(30);
      var audio = null;
      try { audio = setupAudioForRecord(cfg.dur); } catch (e) { audio = null; }
      if (audio && audio.dest && audio.dest.stream.getAudioTracks().length) stream.addTrack(audio.dest.stream.getAudioTracks()[0]);
      vstate.audio = audio; vstate.chunks = [];
      var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2200000 });
      vstate.rec = rec;
      rec.ondataavailable = function (e) { if (e.data && e.data.size) vstate.chunks.push(e.data); };
      rec.onstop = function () { finishRecording(cfg, mime); };
      rec.start(200);
      vstate.recording = true; vstate.dur = cfg.dur; vstate.cfg = cfg; vstate.listing = l;
      if ($('videoStatus')) $('videoStatus').textContent = '영상 만드는 중… ' + cfg.dur + '초 (실시간 녹화 · 탭을 닫지 마세요) · ' + (audio ? (voiceBuf ? '본인 녹음 믹싱' : '배경음') : '무음') + ' · ' + (mime.indexOf('mp4') !== -1 ? 'MP4' : 'WebM');
      if ($('btnVideoRecord')) $('btnVideoRecord').disabled = true;
      if ($('btnVideoPlay')) $('btnVideoPlay').disabled = true;
      startTick(cfg.dur, true);
    } catch (e) {
      if ($('videoStatus')) $('videoStatus').textContent = '녹화를 시작하지 못했습니다: ' + (e && e.message ? e.message : e);
      closeAudio();
    }
  }
  function stopActive(silent) {
    if (vstate.recording && vstate.rec) {
      try { vstate.rec.stop(); } catch (e) {}
      return;
    }
    if (vstate.playing) {
      vstate.playing = false;
      if (vstate.raf) cancelAnimationFrame(vstate.raf);
      if ($('btnVideoPlay')) $('btnVideoPlay').disabled = false;
      if ($('btnVideoRecord')) $('btnVideoRecord').disabled = false;
      if (!silent && $('videoStatus')) $('videoStatus').textContent = '미리보기를 멈췄습니다.';
    }
  }
  function finishRecording(cfg, mime) {
    vstate.recording = false; vstate.playing = false;
    if (vstate.raf) cancelAnimationFrame(vstate.raf);
    closeAudio();
    var type = mime.split(';')[0];
    var blob = new Blob(vstate.chunks, { type: type });
    vstate.chunks = [];
    vstate.blob = blob;
    if (vstate.url) { try { URL.revokeObjectURL(vstate.url); } catch (e) {} }
    vstate.url = URL.createObjectURL(blob);
    var player = $('videoPlayer');
    if (player) {
      player.src = vstate.url;
      player.dataset.size = String(blob.size); player.dataset.mime = mime; player.dataset.duration = String(cfg.dur); player.dataset.ext = type === 'video/mp4' ? 'mp4' : 'webm';
      player.classList.remove('hidden');
    }
    var meta = $('videoMeta');
    if (meta) meta.textContent = '완성: ' + cfg.dur + '초 · ' + (blob.size / 1024).toFixed(0) + 'KB · ' + (type === 'video/mp4' ? 'MP4' : 'WebM') + ' · 비율 ' + cfg.ratio + ' · 테마 ' + (VIDEO_THEMES[cfg.theme] || VIDEO_THEMES.blue).name + (voiceBuf ? ' · 본인 녹음' : (cfg.bgm ? ' · 배경음' : ' · 무음'));
    if ($('btnVideoDownload')) $('btnVideoDownload').disabled = blob.size === 0;
    setupShare(blob);
    if ($('videoStatus')) $('videoStatus').textContent = blob.size > 0 ? '영상 완성! 아래 미리보기에서 재생하거나 「영상 내려받기」로 저장하세요. (' + (blob.size / 1024).toFixed(0) + 'KB)' : '녹화 결과가 비어 있습니다. 다시 시도해 주세요.';
    if ($('btnVideoRecord')) $('btnVideoRecord').disabled = false;
    if ($('btnVideoPlay')) $('btnVideoPlay').disabled = false;
    setProgress(1, cfg.dur, cfg.dur);
    drawAt(0);
  }
  function setupShare(blob) {
    var btn = $('btnVideoShare'), hint = $('videoShareHint');
    if (!btn) return;
    btn.disabled = true; btn.dataset.ready = '0'; vstate.shareFile = null;
    try {
      var ext = blob.type.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
      var file = new File([blob], 'broker-assist-video-' + todayStr() + '.' + ext, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        btn.disabled = false; btn.dataset.ready = '1'; vstate.shareFile = file;
        if (hint) hint.textContent = '이 기기에서는 공유 버튼으로 바로 공유 시트를 열 수 있습니다.';
      } else if (hint) hint.textContent = '이 기기·브라우저에서는 파일 공유 시트를 지원하지 않아 「영상 내려받기」를 사용하세요.';
    } catch (e) { if (hint) hint.textContent = '공유 기능을 지원하지 않는 브라우저입니다. 「영상 내려받기」를 사용하세요.'; }
  }
  function shareVideo() {
    if (!vstate.shareFile || !navigator.share) { toast('이 기기에서는 공유 시트를 지원하지 않습니다. 영상 내려받기를 사용하세요.'); return; }
    navigator.share({ files: [vstate.shareFile], title: '중개홍보 1번지 매물 영상', text: '매물 홍보 영상' }).then(function () { toast('공유 시트를 열었습니다'); }).catch(function () {});
  }
  function downloadVideo() {
    if (!vstate.blob || !vstate.url) { toast('먼저 「영상 만들기」로 영상을 생성하세요'); return; }
    var ext = vstate.blob.type.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
    var a = document.createElement('a'); a.href = vstate.url; a.download = 'broker-assist-video-' + todayStr() + '.' + ext;
    document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 400);
    toast('영상 파일을 내려받았습니다 (' + ext + ')')
  }
  function makeThumb() {
    var cfg = readVideoConfig(), l = videoListingFor(cfg);
    if (!l) { toast('매물 또는 자유 홍보 메모를 먼저 준비하세요'); return; }
    if (vstate.playing || vstate.recording) stopActive(true);
    prepareVideo(cfg, l);
    drawAt(0);
    var cv = $('videoCanvas');
    try {
      cv.toBlob(function (blob) {
        if (!blob) { toast('썸네일을 만들지 못했습니다'); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a'); a.href = url; a.download = 'broker-assist-1st-thumb-' + todayStr() + '.png';
        document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 600);
        toast('썸네일 PNG를 저장했습니다 (상호 워터마크 포함)');
      }, 'image/png');
    } catch (e) { toast('썸네일 저장에 실패했습니다'); }
  }
  function loadVideoPhotos(files) {
    var list = Array.prototype.slice.call(files || []);
    list.forEach(function (f) {
      if (videoPhotos.length >= 6) { toast('사진은 최대 6장까지 올릴 수 있습니다'); return; }
      if (!/^image\//.test(f.type)) return;
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          videoPhotos.push({ name: f.name, img: img });
          renderVideoPhotos();
          if ($('videoCanvas') && !vstate.playing && !vstate.recording) refreshVideoText();
          else renderVideoPhotos();
        };
        img.src = String(fr.result);
      };
      fr.readAsDataURL(f);
    });
  }
  function renderVideoPhotos() {
    var box = $('videoPhotoList'); if (!box) return;
    var info = $('videoPhotoInfo');
    if (info) info.textContent = videoPhotos.length ? videoPhotos.length + ' / 6장 · 사진이 있으면 슬라이드 배경으로 자동 배치됩니다.' : '사진 없이도 자체 디자인 그라데이션 슬라이드로 영상이 만들어집니다.';
    box.innerHTML = videoPhotos.map(function (ph, i) {
      return '<div class="vphoto"><img src="' + ph.img.src + '" alt="' + esc(ph.name) + '"><button type="button" data-vphoto-del="' + i + '" aria-label="사진 빼기">×</button></div>';
    }).join('');
  }
  function refreshTtsVoices() {
    var sel = $('ttsVoice'); if (!sel || !('speechSynthesis' in window)) return;
    try {
      var voices = window.speechSynthesis.getVoices().filter(function (v) { return /ko/i.test(v.lang); });
      var cur = sel.value;
      sel.innerHTML = '<option value="">기본 한국어 음성</option>' + voices.map(function (v) { return '<option value="' + esc(v.voiceURI) + '">' + esc(v.name) + '</option>'; }).join('');
      if (cur) sel.value = cur;
      var st = $('ttsStatus');
      if (st && !st.textContent) st.textContent = ('speechSynthesis' in window) ? '브라우저 내장 한국어 음성으로 대본을 미리 들을 수 있습니다.' : '이 브라우저는 음성 합성(TTS)을 지원하지 않습니다.';
    } catch (e) {}
  }
  function speakNarration() {
    if (!('speechSynthesis' in window)) { toast('이 브라우저는 음성 합성(TTS)을 지원하지 않습니다'); return; }
    var ta = $('narrationScript'); var text = ta ? ta.value.trim() : '';
    if (!text) { toast('내레이션 대본이 비어 있습니다'); return; }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = Math.max(0.5, Math.min(1.6, parseFloat($('ttsRate') && $('ttsRate').value) || 1));
      u.pitch = Math.max(0.5, Math.min(1.5, parseFloat($('ttsPitch') && $('ttsPitch').value) || 1));
      var sel = $('ttsVoice');
      if (sel && sel.value) { var voices = window.speechSynthesis.getVoices(); var v = voices.filter(function (x) { return x.voiceURI === sel.value; })[0]; if (v) u.voice = v; }
      window.speechSynthesis.speak(u);
      if ($('ttsStatus')) $('ttsStatus').textContent = 'TTS 미리듣기 재생 중 (브라우저 내장 음성 · ' + u.rate + '배속) · 본인 목소리 녹음을 올리면 그 음성이 영상에 들어갑니다.';
    } catch (e) { toast('TTS 재생을 시작하지 못했습니다'); }
  }
  function stopTts() {
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
    if ($('ttsStatus')) $('ttsStatus').textContent = 'TTS를 멈췄습니다.';
  }
  function handleVoiceUpload(file) {
    if (!file) return;
    if (!/^audio\//.test(file.type || '') && !/\.(mp3|m4a|wav|ogg|webm)$/i.test(file.name || '')) { toast('오디오 파일(.mp3/.m4a/.wav)을 올려 주세요'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) throw new Error('no audio');
        if (!decodeCtx) decodeCtx = new AC();
        var p = decodeCtx.decodeAudioData(fr.result);
        var onOk = function (buf) {
          voiceBuf = buf; voiceName = file.name;
          if ($('voiceStatus')) $('voiceStatus').textContent = '본인 녹음 준비됨: ' + file.name + ' · ' + buf.duration.toFixed(1) + '초 — 영상 녹화 시 배경음 대신 자동 믹싱됩니다.';
          var sm = $('videoSlideMeta'); if (sm) sm.textContent += ' · 본인 녹음 믹싱';
          toast('본인 녹음 파일을 불러왔습니다');
        };
        var onBad = function () { if ($('voiceStatus')) $('voiceStatus').textContent = '오디오를 해석하지 못했습니다. .mp3/.wav 파일로 다시 시도해 주세요.'; };
        if (p && typeof p.then === 'function') p.then(onOk, onBad); else decodeCtx.decodeAudioData(fr.result, onOk, onBad);
      } catch (e) { if ($('voiceStatus')) $('voiceStatus').textContent = '오디오를 읽지 못했습니다: ' + e.message; }
    };
    fr.readAsArrayBuffer(file);
  }
  function videoAutoStart() {
    try {
      var cfg = readVideoConfig(), l = videoListingFor(cfg);
      if (!l) return;
      if (vstate.playing || vstate.recording) stopActive(true);
      prepareVideo(cfg, l);
      drawAt(0);
      if ($('videoStatus')) $('videoStatus').textContent = '원클릭 자동 제작 — 슬라이드 ' + vstate.slides.length + '장 준비 완료, 미리보기 렌더를 시작합니다.';
      setTimeout(function () { if (!vstate.recording && !vstate.playing && $('videoCanvas') && $('panel-video').classList.contains('is-active')) startPreview(); }, 300);
    } catch (e) {}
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
          version: 2, fontLevel: data.fontLevel || 0, office: data.office || d.office, listings: data.listings,
          checks: data.checks || d.checks, ui: data.ui || d.ui, shieldText: data.shieldText || '', shieldUseListing: data.shieldUseListing !== false, tpl: data.tpl || d.tpl,
          memo: typeof data.memo === 'string' ? data.memo : '', video: data.video || d.video, tone: data.tone || 'trust'
        };
        state.ui.adsSource = state.ui.adsSource || 'listing';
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
    renderToneToggles(); renderBrandKit('brandKitAds'); renderMemoPanel();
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
      var tn2 = t.getAttribute('data-tone'); if (tn2) { setTone(tn2); return; }
      var ck = t.getAttribute('data-copy-kit'); if (ck) { copyText(kitTexts[ck] || '', '상호 키트 문구를 복사했습니다'); return; }
      var ca = t.getAttribute('data-copy-auto'); if (ca !== null) { var ab = autoOutputs[+ca]; if (ab) copyText(ab.copy || ab.text || ''); return; }
      var cv2 = t.getAttribute('data-copy-vout'); if (cv2 !== null) { var vb = videoOutputs[+cv2]; if (vb) copyText(vb.copy || vb.text || ''); return; }
      var vd = t.getAttribute('data-vphoto-del'); if (vd !== null) { videoPhotos.splice(+vd, 1); renderVideoPhotos(); if ($('videoCanvas') && !vstate.playing && !vstate.recording) refreshVideoText(); else renderVideoPhotos(); return; }
    });

    qsa('.font-toggle button').forEach(function (b) { b.addEventListener('click', function () { applyFont(b.getAttribute('data-font')); }); });

    $('btnSaveListing').addEventListener('click', function () { saveListing(false); });
    $('btnSaveAndAds').addEventListener('click', function () { saveListing(true); });
    if ($('btnSaveAuto')) $('btnSaveAuto').addEventListener('click', function () {
      if (saveListing(false)) { state.ui.adsSource = 'listing'; saveState(); runAutoAll(); }
    });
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
      var lines = ['[중개홍보 1번지 과태료 방어 점검 결과]', '방어 점수: ' + $('scoreVal').textContent + '점 — ' + $('scoreGrade').textContent, '위험 문구 ' + found.length + '건 · 누락 명시사항 ' + miss.length + '건'];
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
      if (e.altKey && /^[1-9]$/.test(e.key)) { e.preventDefault(); switchTab(TABS[+e.key - 1]); }
      if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        var cur = TABS.indexOf(qs('.tab.is-active').getAttribute('data-tab'));
        var next = (cur + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
        e.preventDefault(); switchTab(TABS[next]);
      }
    });

    /* ---------- v1.1 바인딩: 자유 메모 · 톤 · 자동 제작 · 상호 키트 · 영상 · 내레이션 ---------- */
    if ($('memoText')) {
      $('memoText').addEventListener('input', debounce(function () {
        state.memo = $('memoText').value; saveState(); renderMemoPanel();
        if ((state.ui.adsSource || 'listing') === 'memo') renderAds();
      }, 180));
      $('memoText').addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          state.memo = this.value; state.ui.adsSource = 'memo'; saveState();
          runAutoAll();
        }
      });
    }
    if ($('videoMemo')) {
      $('videoMemo').addEventListener('input', debounce(function () {
        state.memo = $('videoMemo').value; saveState();
        if ($('memoText')) $('memoText').value = state.memo;
        renderMemoPanel();
        if (!vstate.playing && !vstate.recording) refreshVideoText();
      }, 220));
    }
    if ($('adsSource')) $('adsSource').addEventListener('change', function () { state.ui.adsSource = this.value; saveState(); renderAds(); });
    if ($('btnAutoAll')) $('btnAutoAll').addEventListener('click', function () { runAutoAll(); });
    if ($('btnAutoMemo')) $('btnAutoMemo').addEventListener('click', function () {
      state.memo = $('memoText') ? $('memoText').value : state.memo;
      if (!state.memo.trim()) { toast('자유 홍보 메모를 먼저 입력하세요'); return; }
      state.ui.adsSource = 'memo'; saveState(); renderAds(); runAutoAll();
    });
    if ($('btnMemoSample')) $('btnMemoSample').addEventListener('click', function () {
      state.memo = BA.SAMPLE_MEMO; if ($('memoText')) $('memoText').value = state.memo;
      saveState(); renderMemoPanel(); renderAds(); toast('예시 메모를 넣었습니다');
    });
    if ($('btnMemoClear')) $('btnMemoClear').addEventListener('click', function () {
      state.memo = ''; if ($('memoText')) $('memoText').value = ''; saveState(); renderMemoPanel();
      if ((state.ui.adsSource || 'listing') === 'memo') renderAds();
    });
    if ($('btnMemoAnalyze')) $('btnMemoAnalyze').addEventListener('click', function () {
      state.memo = $('memoText') ? $('memoText').value : state.memo; saveState();
      if (!state.memo.trim()) { toast('자유 홍보 메모를 입력하세요'); return; }
      state.ui.adsSource = 'memo'; saveState(); renderAds();
      toast('메모를 16개 채널 초안으로 변환했습니다 — 채널을 골라 복사하세요');
      if ($('channelTabs') && $('channelTabs').scrollIntoView) $('channelTabs').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    if ($('btnMemoToListing')) $('btnMemoToListing').addEventListener('click', memoToForm);
    if ($('btnMemoShield')) $('btnMemoShield').addEventListener('click', memoToShield);
    if ($('listingFormCard')) {
      $('listingFormCard').addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target && e.target.tagName === 'INPUT') {
          e.preventDefault();
          if (saveListing(false)) { state.ui.adsSource = 'listing'; saveState(); runAutoAll(); }
        }
      });
    }
    if ($('videoSourceSel')) $('videoSourceSel').addEventListener('change', function () {
      state.video.source = this.value; saveState(); toggleVideoMemoBox();
      if (!vstate.playing && !vstate.recording) refreshVideoText();
    });
    ['videoRatio', 'videoDur', 'videoTheme', 'videoCaptions', 'videoSpecs', 'videoLegal', 'videoContact', 'videoBgm'].forEach(function (id) {
      if (!$(id)) return;
      $(id).addEventListener('change', function () { saveVideoConfig(); if (!vstate.playing && !vstate.recording) refreshVideoText(); });
    });
    if ($('videoPhotoInput')) $('videoPhotoInput').addEventListener('change', function () { loadVideoPhotos(this.files); this.value = ''; });
    if ($('btnVideoPlay')) $('btnVideoPlay').addEventListener('click', function () { if (vstate.playing || vstate.recording) stopActive(); else startPreview(); });
    if ($('btnVideoStop')) $('btnVideoStop').addEventListener('click', function () { stopActive(); });
    if ($('btnVideoRecord')) $('btnVideoRecord').addEventListener('click', startRecording);
    if ($('btnVideoDownload')) $('btnVideoDownload').addEventListener('click', downloadVideo);
    if ($('btnVideoThumb')) $('btnVideoThumb').addEventListener('click', makeThumb);
    if ($('btnVideoShare')) $('btnVideoShare').addEventListener('click', shareVideo);
    if ($('voiceInput')) $('voiceInput').addEventListener('change', function () { handleVoiceUpload(this.files && this.files[0]); this.value = ''; });
    if ($('btnVoiceClear')) $('btnVoiceClear').addEventListener('click', function () {
      voiceBuf = null; voiceName = '';
      if ($('voiceStatus')) $('voiceStatus').textContent = '본인 녹음 없음 — 배경음(또는 무음)으로 영상이 만들어집니다.';
      toast('본인 녹음을 뺐습니다');
    });
    if ($('btnNarrationCopy')) $('btnNarrationCopy').addEventListener('click', function () { copyText($('narrationScript') ? $('narrationScript').value : '', '내레이션 대본을 복사했습니다'); });
    if ($('btnNarrationSpeak')) $('btnNarrationSpeak').addEventListener('click', speakNarration);
    if ($('btnNarrationStop')) $('btnNarrationStop').addEventListener('click', stopTts);
    if ('speechSynthesis' in window) { try { window.speechSynthesis.onvoiceschanged = refreshTtsVoices; } catch (e) {} }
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
    try { window.__baVideo = vstate; } catch (e) {}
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
    renderToneToggles();
    renderBrandKit('brandKitAds');
    renderMemoPanel();
    // 초기 탭
    switchTab('home', { noScroll: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
