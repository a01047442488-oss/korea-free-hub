/* ============================================================
   중개홍보 1번지 (Broker Promo 1st) v1.5 — app.js
   v1.5: 메모·통화 요약 → 매물 홍보 팩 변환 탭 — 구조화 매물 요약·블로그/당근/릴스/카드뉴스 4종·표시광고 유의 표현 자동 경고
   v1.4: 매물 다중 채널 7일·30일 발행 캘린더 탭 — 채널 맞춤 캡션·표시광고 유의 점검·상태 체크·CSV/복사
   16개 채널 · 자유 홍보 메모 자동 변환 · SNS 홍보 영상 스튜디오
   v1.3: AI 추천 노출(GEO) 보강 홍보 문구 탭 — 구조화 FAQ·요약·블로그 제목·JSON-LD·체크리스트
   로컬 저장 · 외부 의존 0 · 자동 전송/로그인 대행 없음
   ============================================================ */
(function () {
  'use strict';
  var BA = window.BA;
  if (!BA) return;

  var STORE = 'broker-assist-1st-v1';
  var TABS = ['home', 'listing', 'ads', 'mempack', 'calendar', 'geo', 'video', 'shield', 'calc', 'brief', 'board', 'miniweb', 'roi', 'stage', 'about'];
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
      tpl: { id: 't-reject-1', name: '', money: '', date: '' },
      v12: bsDefaultV12(),
      v13: bsDefaultV13()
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
    if (name === 'mempack') renderV15();
    if (name === 'calendar') renderV14();
    if (name === 'geo') renderGeo();
    if (name === 'video') initVideoTab();
    if (name === 'shield') renderShield(true);
    if (name === 'brief') { renderBrief(); renderTpl(); }
    if (name === 'board') renderBoard();
    if (name === 'miniweb') renderMiniweb();
    if (name === 'roi') renderRoi();
    if (name === 'stage') renderStage();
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
    var extra = ['#부동산정보', '#부동산투자', '#전월세', '#전세', '#월세', '#매매', '#아파트', '#빌라', '#오피스텔', '#상가', '#원룸', '#투룸', '#주거', '#이사준비', '#집구하는법', '#부동산시장', '#공인중개사사무소', '#매물정보', '#지역부동산', '#중개홍보'];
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
          memo: typeof data.memo === 'string' ? data.memo : '', video: data.video || d.video, tone: data.tone || 'trust',
          v12: data.v12 || d.v12, v13: data.v13 || d.v13
        };
        state.ui.adsSource = state.ui.adsSource || 'listing';
        state.checks.visit = state.checks.visit || {}; state.checks.photo = state.checks.photo || {}; state.checks.confirm = state.checks.confirm || {};
        editingId = null; saveState(); applyFont(state.fontLevel); renderAll(); toast('복원했습니다 — 매물 ' + state.listings.length + '건');
      } catch (e) { toast('복원 실패: JSON 백업 파일 형식이 아닙니다'); }
    };
    reader.readAsText(file);
  }
  /* ====================================================================== */
  /*   v1.2 신규 3탭 — 매물 미니웹·QR·문자 Q&A(33-3) / 재광고·ROI·공적장부 대조(40-4) */
  /*   / 가상 스테이징·영상 스토리보드·CMA·브리핑 시트(41-3)                    */
  /*   100% 로컬 저장 · 외부 자산 0건 · 자동 업로드/발송 0건                     */
  /* ====================================================================== */
  var BS_TONES = {
    white: { name: '밝은 화이트', wall: '#F7F5F0', floor: '#E6D8C3', sofa: '#FFFFFF', accent: '#7C9A92', rug: '#DDE6E2', cushion: '#F0B9A2', plant: '#5FA37A', wood: '#C9A97E', text: '#2B2F36' },
    wood: { name: '우드 내추럴', wall: '#F3EBDD', floor: '#C89A6B', sofa: '#DDD2BF', accent: '#7B5E3B', rug: '#D8C4A8', cushion: '#B46A4E', plant: '#4F8F63', wood: '#A97944', text: '#3B2A1E' },
    gray: { name: '모던 그레이', wall: '#E9EBEF', floor: '#B7BBC3', sofa: '#5B6472', accent: '#2F3A4A', rug: '#D2D6DD', cushion: '#E8B04B', plant: '#5E8C6A', wood: '#6C5B4A', text: '#1F2630' },
    beige: { name: '포근한 베이지', wall: '#F6EDE2', floor: '#D9BFA1', sofa: '#EFE3D2', accent: '#9C7A5B', rug: '#E9D8C4', cushion: '#C97B63', plant: '#6A9A72', wood: '#B08B62', text: '#3A2E25' }
  };
  var BS_ST_CHECKS = [
    { id: 'light', label: '큰 창·채광 좋음' }, { id: 'dark', label: '전등이 어둡다' }, { id: 'narrow', label: '폭이 좁다' },
    { id: 'old', label: '오래된 몰딩·벽지' }, { id: 'floor', label: '바닥 변색·긁힘' }, { id: 'storage', label: '수납 부족' },
    { id: 'clutter', label: '짐·가구를 덜어내야 함' }, { id: 'plant', label: '화분·소품 있음' }
  ];
  var BS_QA_DEFAULT = '';

  function bsEscAttr(s) { return esc(String(s == null ? '' : s)); }
  function bsNowLocal() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function bsDefaultV12() {
    return {
      mw: { listingId: '', url: '', html: '', built: false, qaSel: '' },
      qa: {},
      roi: { listingId: '', spend: [] },
      pub: { listingId: '', entries: {}, result: null },
      st: { listingId: '', room: '거실', tone: 'white', checks: {}, plan: '', svg: '' },
      vd: { dur: '15', out: '' },
      cma: { cases: [{ name: '', area: '', price: '', date: '', deal: '매매' }, { name: '', area: '', price: '', date: '', deal: '매매' }, { name: '', area: '', price: '', date: '', deal: '매매' }], out: '', summary: null },
      brief: { html: '', text: '' }
    };
  }
  function ensureV12() {
    if (!state.v12 || typeof state.v12 !== 'object') state.v12 = bsDefaultV12();
    var d = bsDefaultV12(); var v = state.v12;
    ['mw', 'roi', 'pub', 'st', 'vd', 'cma', 'brief'].forEach(function (k) { if (!v[k]) v[k] = d[k]; });
    if (!v.qa) v.qa = {};
    if (!v.roi.spend) v.roi.spend = [];
    if (!v.cma.cases) v.cma.cases = d.cma.cases;
    return v;
  }

  /* ====================================================================== */
  /*  QR 코드 생성기 (자체 구현 · byte 모드 · ECC L · 버전 1~9 · 마스크 0)      */
  /* ====================================================================== */
  var BS_QR_V = [null,
    { size: 21, data: 19, ec: 7, blocks: [[1, 19]], align: [] },
    { size: 25, data: 34, ec: 10, blocks: [[1, 34]], align: [6, 18] },
    { size: 29, data: 55, ec: 15, blocks: [[1, 55]], align: [6, 22] },
    { size: 33, data: 80, ec: 20, blocks: [[1, 80]], align: [6, 26] },
    { size: 37, data: 108, ec: 26, blocks: [[1, 108]], align: [6, 30] },
    { size: 41, data: 136, ec: 36, blocks: [[2, 68]], align: [6, 34] },
    { size: 45, data: 156, ec: 40, blocks: [[2, 78]], align: [6, 22, 38] },
    { size: 49, data: 194, ec: 48, blocks: [[2, 97]], align: [6, 24, 42] },
    { size: 53, data: 232, ec: 60, blocks: [[2, 116]], align: [6, 26, 46] }
  ];
  function bsGfMul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function bsRsDivisor(degree) {
    var result = []; for (var i = 0; i < degree; i++) result.push(0);
    result[degree - 1] = 1;
    var root = 1;
    for (var i = 0; i < degree; i++) {
      for (var j = 0; j < degree; j++) {
        result[j] = bsGfMul(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = bsGfMul(root, 2);
    }
    return result;
  }
  function bsRsRemainder(data, divisor) {
    var result = []; for (var i = 0; i < divisor.length; i++) result.push(0);
    for (var k = 0; k < data.length; k++) {
      var factor = data[k] ^ result.shift(); result.push(0);
      for (var i = 0; i < divisor.length; i++) result[i] ^= bsGfMul(divisor[i], factor);
    }
    return result;
  }
  function bsQrFormat(ecBits, mask) {
    var data = (ecBits << 3) | mask; var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }
  function bsQrVersionBits(ver) {
    var rem = ver;
    for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
    return (ver << 12) | rem;
  }
  function bsQrMake(text) {
    var s = unescape(encodeURIComponent(String(text)));
    var bytes = []; for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    var ver = 0;
    for (var v = 1; v <= 9; v++) { if (bytes.length <= BS_QR_V[v].data - 2) { ver = v; break; } }
    if (!ver) return null;
    var info = BS_QR_V[ver];
    var bits = [];
    function push(val, len) { for (var i2 = len - 1; i2 >= 0; i2--) bits.push((val >>> i2) & 1); }
    push(4, 4); push(bytes.length, 8);
    for (var b = 0; b < bytes.length; b++) push(bytes[b], 8);
    var maxBits = info.data * 8;
    for (var t = 0; t < 4 && bits.length < maxBits; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var cw = [];
    for (var bi2 = 0; bi2 < bits.length; bi2 += 8) { var x2 = 0; for (var j2 = 0; j2 < 8; j2++) x2 = (x2 << 1) | bits[bi2 + j2]; cw.push(x2); }
    var padBytes = [0xEC, 0x11]; var pi = 0;
    while (cw.length < info.data) { cw.push(padBytes[pi % 2]); pi++; }
    var blocks = []; var pos = 0;
    info.blocks.forEach(function (bk) { for (var n = 0; n < bk[0]; n++) { blocks.push(cw.slice(pos, pos + bk[1])); pos += bk[1]; } });
    var ecLen = info.ec / blocks.length;
    var divisor = bsRsDivisor(ecLen);
    var ecBlocks = blocks.map(function (bl) { return bsRsRemainder(bl, divisor); });
    var maxLen = 0; blocks.forEach(function (bl) { if (bl.length > maxLen) maxLen = bl.length; });
    var all = [];
    for (var i3 = 0; i3 < maxLen; i3++) blocks.forEach(function (bl) { if (i3 < bl.length) all.push(bl[i3]); });
    for (var i4 = 0; i4 < ecLen; i4++) ecBlocks.forEach(function (bl) { all.push(bl[i4]); });
    var size = info.size;
    var m = []; var fn = [];
    for (var r = 0; r < size; r++) { m.push([]); fn.push([]); for (var c = 0; c < size; c++) { m[r].push(0); fn[r].push(false); } }
    function setF(rr, cc, val) { if (rr < 0 || cc < 0 || rr >= size || cc >= size) return; m[rr][cc] = val ? 1 : 0; fn[rr][cc] = true; }
    function finder(cr, cc) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy));
        setF(cr + dy, cc + dx, d !== 2 && d !== 4);
      }
    }
    finder(3, 3); finder(3, size - 4); finder(size - 4, 3);
    for (var i5 = 8; i5 < size - 8; i5++) { if (!fn[6][i5]) setF(6, i5, i5 % 2 === 0); if (!fn[i5][6]) setF(i5, 6, i5 % 2 === 0); }
    var al = info.align;
    for (var ai = 0; ai < al.length; ai++) for (var aj = 0; aj < al.length; aj++) {
      if ((ai === 0 && aj === 0) || (ai === 0 && aj === al.length - 1) || (ai === al.length - 1 && aj === 0)) continue;
      var cr = al[ai], cc2 = al[aj];
      for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) setF(cr + dy2, cc2 + dx2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
    }
    var fbits = bsQrFormat(1, 0);
    for (var i6 = 0; i6 <= 5; i6++) setF(i6, 8, (fbits >>> i6) & 1);
    setF(7, 8, (fbits >>> 6) & 1); setF(8, 8, (fbits >>> 7) & 1); setF(8, 7, (fbits >>> 8) & 1);
    for (var i7 = 9; i7 < 15; i7++) setF(8, 14 - i7, (fbits >>> i7) & 1);
    for (var i8 = 0; i8 < 8; i8++) setF(8, size - 1 - i8, (fbits >>> i8) & 1);
    for (var i9 = 8; i9 < 15; i9++) setF(size - 15 + i9, 8, (fbits >>> i9) & 1);
    setF(size - 8, 8, 1);
    if (ver >= 7) {
      var vbits = bsQrVersionBits(ver);
      for (var i10 = 0; i10 < 18; i10++) {
        var a = size - 11 + (i10 % 3); var bb = Math.floor(i10 / 3);
        setF(bb, a, (vbits >>> i10) & 1); setF(a, bb, (vbits >>> i10) & 1);
      }
    }
    var dbi = 0; var totalBits = all.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var jj = 0; jj < 2; jj++) {
          var xx = right - jj;
          var upward = ((right + 1) & 2) === 0;
          var yy = upward ? size - 1 - vert : vert;
          if (!fn[yy][xx] && dbi < totalBits) {
            m[yy][xx] = (all[dbi >>> 3] >>> (7 - (dbi & 7))) & 1;
            dbi++;
          }
        }
      }
    }
    for (var r2 = 0; r2 < size; r2++) for (var c2 = 0; c2 < size; c2++) if (!fn[r2][c2] && ((r2 + c2) % 2 === 0)) m[r2][c2] ^= 1;
    return { size: size, m: m, version: ver, bytes: bytes.length };
  }
  function bsQrSvg(qr, px) {
    if (!qr) return '';
    var n = qr.size; var q = 4; var total = n + q * 2; var path = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.m[r][c]) path += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
    var w = px || 220;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="' + w + '" height="' + w + '" role="img" aria-label="QR 코드" shape-rendering="crispEdges"><rect width="' + total + '" height="' + total + '" fill="#ffffff"/><path d="' + path + '" fill="#0b1220"/></svg>';
  }

  /* ====================================================================== */
  /*  33-3 매물별 전용 미니웹 · QR · 문자 Q&A                                  */
  /* ====================================================================== */
  function bsQaFor(l) {
    var price = priceText(l);
    return [
      { id: 'price', q: '가격은 얼마인가요?', a: price + '입니다. 조건 협의 가능 여부는 임대인·매도인과 확인 후 안내드리겠습니다.' },
      { id: 'mgmt', q: '관리비는 얼마인가요?', a: (mgmtText(l) && mgmtText(l) !== '—' ? mgmtText(l) + '입니다.' : '관리비 정보는 중개사무소에 문의해 주세요.') },
      { id: 'movein', q: '입주는 언제 가능한가요?', a: (l.moveIn || '입주 시기는 일정 협의 후 확정됩니다.') },
      { id: 'parking', q: '주차는 되나요?', a: (l.parking ? '주차: ' + l.parking + '입니다.' : '주차 여부는 중개사무소에 확인해 주세요.') },
      { id: 'area', q: '면적은 얼마인가요?', a: areaText(l) + '입니다.' },
      { id: 'loan', q: '대출이나 보증보험은 가능한가요?', a: '전세자금대출·보증보험은 금융기관 심사에 따라 달라집니다. 임대인 협조 후 신청하실 수 있습니다.' },
      { id: 'pet', q: '반려동물을 키울 수 있나요?', a: '반려동물 사육은 임대인의 동의 사항이라 확인 후 안내드리겠습니다.' },
      { id: 'visit', q: '언제 직접 보러 갈 수 있나요?', a: '희망하시는 날짜와 시간을 문자로 알려주시면 임장 일정을 잡아드립니다.' }
    ];
  }
  function bsQaForListing(l) {
    var v = ensureV12();
    var base = bsQaFor(l); var saved = v.qa[l.id] || {};
    return base.map(function (q) { return { id: q.id, q: q.q, a: (saved[q.id] != null && String(saved[q.id]).trim()) ? saved[q.id] : q.a }; });
  }
  function bsQaText(l) {
    var qa = bsQaForListing(l);
    return '[매물 Q&A · ' + l.title + ']\n' + qa.map(function (x, i) { return (i + 1) + '. Q. ' + x.q + '\n   A. ' + x.a; }).join('\n');
  }
  function bsBuildMiniWeb(l, office, url) {
    var o = office || {};
    var qa = bsQaForListing(l);
    var qr = url ? bsQrSvg(bsQrMake(url), 180) : '';
    var feats = featuresOf(l).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
    var rows = [
      ['거래 형태', esc(l.deal || '—')], ['가격', esc(priceText(l))], ['면적', esc(areaText(l))],
      ['층수', esc((l.floor || '—') + (l.totalFloor ? ' / 총 ' + l.totalFloor : ''))], ['방향', esc(l.direction || '—')],
      ['방·욕실', esc((l.rooms || '—') + '방 · 욕실 ' + (l.baths || '—'))], ['주차', esc(l.parking || '—')],
      ['입주 가능', esc(l.moveIn || '—')], ['사용승인일', esc(l.approval || '—')], ['용도', esc(l.use || '—')],
      ['관리비', esc(mgmtText(l))], ['위반건축물', esc(l.violation || '미확인')]
    ].map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('');
    var qaHtml = qa.map(function (x) { return '<details><summary>' + esc(x.q) + '</summary><p>' + esc(x.a) + '</p></details>'; }).join('');
    var css = 'body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;background:#f4f6fc;color:#141c36;line-height:1.6}' +
      '.w{max-width:760px;margin:0 auto;padding:18px 14px 40px}.hd{background:linear-gradient(135deg,#312e81,#0d9488);color:#fff;border-radius:20px;padding:20px 18px}' +
      '.hd small{opacity:.85;font-weight:700}.hd h1{margin:6px 0 4px;font-size:1.35rem;line-height:1.3}.hd .p{font-size:1.15rem;font-weight:900;color:#ffe9b8}' +
      '.c{background:#fff;border-radius:18px;padding:16px 16px;margin-top:14px;box-shadow:0 8px 22px rgba(20,30,80,.08)}' +
      'h2{margin:0 0 10px;font-size:1.02rem}table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{border-bottom:1px solid #e6eaf6;padding:7px 6px;text-align:left;vertical-align:top}th{width:32%;color:#4b5675;font-weight:800}' +
      'ul{margin:0;padding-left:18px}details{border:1px solid #e2e7f5;border-radius:12px;padding:9px 12px;margin-top:7px;background:#fafbff}summary{font-weight:800;cursor:pointer}details p{margin:6px 0 0;color:#39425e}' +
      '.of{font-size:.86rem;color:#39425e}.ft{font-size:.72rem;color:#66708c;margin-top:16px;line-height:1.55}.qr{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.qr svg{border:1px solid #dfe4f2;border-radius:12px}' +
      '.tag{display:inline-block;background:#e6fbf7;color:#0f766e;font-weight:800;border-radius:999px;padding:2px 9px;font-size:.72rem;margin:0 4px 4px 0}';
    return '<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(l.title) + ' — 매물 안내</title>\n<meta name="description" content="' + esc(l.title + ' ' + priceText(l) + ' ' + addrShort(l)) + '">\n<style>' + css + '</style>\n</head>\n<body>\n<div class="w">' +
      '<div class="hd"><small>' + esc(o.name || '공인중개사사무소') + ' · 매물 안내</small><h1>' + esc(l.title) + '</h1><div class="p">' + esc(priceText(l)) + '</div><div>' + esc(addrShort(l)) + '</div></div>' +
      '<div class="c"><h2>매물 정보</h2><table>' + rows + '</table></div>' +
      '<div class="c"><h2>특징</h2>' + (feats ? '<ul>' + feats + '</ul>' : '<p class="of">특징 정보는 중개사무소에 문의해 주세요.</p>') + '</div>' +
      '<div class="c"><h2>자주 묻는 질문 (문자 Q&amp;A)</h2>' + qaHtml + '</div>' +
      (qr ? '<div class="c"><h2>QR로 보기</h2><div class="qr">' + qr + '<div class="of">휴대폰 카메라로 QR을 찍으면 이 매물 안내로 연결됩니다.</div></div></div>' : '') +
      '<div class="c of"><h2>중개사무소</h2><p>명칭: ' + esc(o.name || '—') + '<br>대표(개업공인중개사): ' + esc(o.rep || '—') + '<br>소재지: ' + esc(o.addr || '—') + '<br>연락처: ' + esc(o.tel || '—') + '<br>등록번호: ' + esc(o.regNo || '—') + '</p></div>' +
      '<p class="ft">공인중개사법 제18조의2 및 국토교통부고시 표시·광고 기준에 따라 표시한 매물 안내입니다. 매물 상태·가격·관리비는 변동될 수 있으며, 계약 전 등기사항증명서·건축물대장 등 공부 열람과 현장 확인이 필요합니다. 이 페이지는 중개홍보 1번지 v1.2에서 만든 정적 안내문이며 외부 자산·추적 스크립트를 포함하지 않습니다.</p>' +
      '</div>\n</body>\n</html>';
  }

  function renderMiniweb() {
    var v = ensureV12(); var mw = v.mw;
    var sel = $('bsMwListing');
    if (sel) {
      var opts = state.listings.length ? state.listings.map(function (l) { return '<option value="' + bsEscAttr(l.id) + '">' + esc(l.title + ' — ' + priceText(l)) + '</option>'; }).join('') : '<option value="">매물 없음</option>';
      sel.innerHTML = opts;
      if (!listingById(mw.listingId) && state.listings.length) mw.listingId = state.listings[0].id;
      sel.value = mw.listingId || '';
    }
    var url = $('bsMwUrl'); if (url && document.activeElement !== url) url.value = mw.url || '';
    var l = mw.listingId ? listingById(mw.listingId) : state.listings[0];
    if (l) {
      var qa = bsQaForListing(l);
      var qab = $('bsMwQa');
      if (qab) qab.innerHTML = qa.map(function (x) { return '<div class="bs-item"><label style="font-weight:900;font-size:.8rem" for="bsQa_' + x.id + '">Q. ' + esc(x.q) + '</label><textarea id="bsQa_' + x.id + '" data-bs-qa="' + x.id + '" rows="2" style="width:100%;margin-top:5px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-family:inherit;font-size:.82rem">' + esc(x.a) + '</textarea></div>'; }).join('');
      var qs = $('bsMwQaSel');
      if (qs) { qs.innerHTML = qa.map(function (x) { return '<option value="' + x.id + '">' + esc(x.q) + '</option>'; }).join(''); if (mw.qaSel) qs.value = mw.qaSel; }
      bsMwSmsRender(l);
    } else if ($('bsMwQa')) $('bsMwQa').innerHTML = '<p class="tiny dim" style="margin:0">매물을 먼저 등록하세요.</p>';
    var box = $('bsMwQrBox');
    if (box && mw.url && mw.qr !== false && box.getAttribute('data-built') !== '1') {
      // keep existing rendered QR if same url
    }
    var frame = $('bsMwFrame');
    if (frame && mw.html) frame.srcdoc = mw.html;
  }
  function bsMwSmsRender(l) {
    var v = ensureV12(); var qa = bsQaForListing(l);
    var sel = $('bsMwQaSel'); var qid = sel ? sel.value : (v.mw.qaSel || qa[0].id);
    var item = qa.filter(function (x) { return x.id === qid; })[0] || qa[0];
    var o = state.office || {};
    var txt = '[매물 문의 답변]\nQ. ' + item.q + '\nA. ' + item.a + '\n\n· 매물: ' + l.title + ' (' + priceText(l) + ')\n· 문의: ' + (o.name || '공인중개사사무소') + ' ' + (o.tel || '') + '\n※ 자세한 사항은 현장 확인 후 안내드리겠습니다.';
    var out = $('bsMwSmsOut'); if (out) out.textContent = txt;
    return txt;
  }

  /* ====================================================================== */
  /*  40-4 재광고 타이밍 · 공적장부 불일치 · 광고비 ROI                          */
  /* ====================================================================== */
  function bsRetargetRecs(l) {
    var recs = []; var urgent = false;
    var now = new Date();
    var n = diffDays(l.expireDate);
    if (n !== null) {
      if (n < 0) { urgent = true; recs.push('광고 기간이 종료되었습니다(D+' + (-n) + ') — 같은 조건으로 즉시 재광고(재등록)하세요.'); }
      else if (n === 0) { urgent = true; recs.push('광고 종료일이 오늘입니다 — 지금 재광고 버튼을 누르세요.'); }
      else if (n <= 7) { urgent = true; recs.push('광고 종료 D-' + n + ' — 종료 전에 재광고(재등록)를 준비하거나 연장을 결정하세요.'); }
      else recs.push('광고 종료 D-' + n + ' — 남은 기간 동안 가격·사진·제목을 점검하세요.');
    } else recs.push('광고 종료일이 비어 있습니다 — 재광고 타이밍을 잡으려면 종료일을 입력하세요.');
    var upd = l.updatedAt ? Math.floor((Date.now() - l.updatedAt) / 86400000) : null;
    if (upd !== null && upd >= 14) { recs.push('마지막 수정 후 ' + upd + '일 경과 — 제목·가격·사진을 새로 고친 뒤 재광고하세요.'); }
    else if (upd !== null && upd >= 7) recs.push('마지막 수정 후 ' + upd + '일 — 재광고 전에 문구를 한 번 더 다듬어 보세요.');
    var created = l.createdAt ? Math.floor((Date.now() - l.createdAt) / 86400000) : null;
    if (created !== null && created <= 2) { urgent = true; recs.push('등록 D+' + created + ' — 첫 7일이 노출 집중 구간입니다. 하루 1번은 문구를 다듬어 재게시하세요.'); }
    if (num(l.photos) && num(l.photos) < 5) recs.push('사진 ' + l.photos + '장 — 10장 이상으로 보강한 뒤 재광고하는 것이 좋습니다.');
    if (l.status === '등록중') recs.push('상태가 [등록중]입니다 — 광고를 시작하면 [광고중]으로 바꾸고 첫 7일을 집중 운영하세요.');
    var m = now.getMonth() + 1;
    if (m === 2 || m === 3 || m === 8 || m === 9) recs.push('이사 성수기(' + m + '월) — 재광고 우선순위를 한 단계 올리세요.');
    var dn = diffDays(l.leaseEnd);
    if (dn !== null && dn >= 0 && dn <= 60) { urgent = true; recs.push('계약 만기 D-' + dn + ' — 갱신 의사를 확인하고, 이사 나가면 재광고 시점입니다.'); }
    if (l.status === '광고중' && (n === null || n > 14) && (upd === null || upd < 7)) recs.push('광고 중이고 최근 수정했습니다 — 지금은 노출을 유지할 시점입니다.');
    var grade = urgent ? '지금 재광고' : (recs.some(function (r) { return r.indexOf('경과') >= 0 || r.indexOf('성수기') >= 0; }) ? '재광고 준비' : '유지·점검');
    return { grade: grade, recs: recs };
  }
  function bsPubCompare(l, e) {
    var out = [];
    function cmp(field, a, b, tol) {
      a = String(a == null ? '' : a).trim(); b = String(b == null ? '' : b).trim();
      if (!b) { out.push({ field: field, status: 'skip', detail: '공적장부 값 미입력 — 직접 열람해 확인하세요.' }); return; }
      if (!a) { out.push({ field: field, status: 'warn', detail: '매물에 ' + field + ' 값이 없습니다(공적장부: ' + b + ').' }); return; }
      if (tol) {
        var na = Number(String(a).replace(/[^0-9.]/g, '')); var nb = Number(String(b).replace(/[^0-9.]/g, ''));
        if (isFinite(na) && isFinite(nb) && Math.abs(na - nb) <= tol) { out.push({ field: field, status: 'ok', detail: '일치 (매물 ' + a + ' / 대장 ' + b + ')' }); return; }
        out.push({ field: field, status: 'bad', detail: '불일치 — 매물 ' + a + ' / 대장 ' + b + (isFinite(na) && isFinite(nb) ? ' (차이 ' + (Math.round(Math.abs(na - nb) * 100) / 100) + ')' : '') + ' → 광고 전 수정 필요' });
        return;
      }
      var sa = a.replace(/\s+/g, '').toLowerCase(); var sb = b.replace(/\s+/g, '').toLowerCase();
      if (sa === sb || (sa.indexOf(sb) >= 0) || (sb.indexOf(sa) >= 0)) out.push({ field: field, status: 'ok', detail: '일치 (매물 ' + a + ' / 대장 ' + b + ')' });
      else out.push({ field: field, status: 'bad', detail: '불일치 — 매물 “' + a + '” / 대장 “' + b + '” → 광고 전 수정 필요' });
    }
    cmp('전용면적(㎡)', l.area, e.area, 0.5);
    cmp('층', l.floor, e.floor, 0);
    cmp('사용승인일', l.approval, e.approval, 0);
    cmp('용도', l.use, e.use, 0);
    cmp('위반건축물', l.violation, e.violation, 0);
    cmp('소재지', l.addr, e.addr, 0);
    if (e.owner) out.push({ field: '소유자', status: 'ok', detail: '등기부 소유자 입력됨 (대조 참고): ' + e.owner });
    var must = [['사용승인일', l.approval], ['용도', l.use], ['위반건축물 여부', l.violation], ['방향', l.direction], ['주차', l.parking], ['관리비', l.mgmtTotal || (l.mgmt && l.mgmtType) || l.mgmtType], ['입주 가능일', l.moveIn], ['면적', l.area], ['사진', l.photos]];
    var missing = must.filter(function (x) { return !(x[1] && String(x[1]).trim() && String(x[1]) !== '0'); }).map(function (x) { return x[0]; });
    var bad = out.filter(function (x) { return x.status === 'bad'; }).length;
    return { rows: out, missing: missing, bad: bad, grade: bad ? '불일치 ' + bad + '건 — 광고 전 수정' : (missing.length ? '필수 표시 누락 ' + missing.length + '건' : '대조 통과') };
  }
  function bsRoiCalc(spend, listings) {
    var ls = listings || state.listings;
    function nm(id) { var l = listingById(id); return l ? l.title : '매물 미상'; }
    var rows = spend.map(function (s) {
      var cost = Number(s.cost) || 0; var rev = (Number(s.deals) || 0) * (Number(s.fee) || 0) * 10000;
      return {
        id: s.id, listing: nm(s.listingId), channel: s.channel, cost: cost, start: s.start, end: s.end,
        inq: Number(s.inquiries) || 0, visit: Number(s.visits) || 0, deals: Number(s.deals) || 0, fee: Number(s.fee) || 0,
        rev: rev, roi: cost > 0 ? Math.round((rev - cost) / cost * 1000) / 10 : null,
        cpl: (Number(s.inquiries) || 0) > 0 ? Math.round(cost / s.inquiries) : null,
        cpa: (Number(s.deals) || 0) > 0 ? Math.round(cost / s.deals) : null, memo: s.memo || ''
      };
    });
    var totalCost = rows.reduce(function (a, r) { return a + r.cost; }, 0);
    var totalRev = rows.reduce(function (a, r) { return a + r.rev; }, 0);
    var totalInq = rows.reduce(function (a, r) { return a + r.inq; }, 0);
    var totalDeals = rows.reduce(function (a, r) { return a + r.deals; }, 0);
    return {
      rows: rows, totalCost: totalCost, totalRev: totalRev, totalInq: totalInq, totalDeals: totalDeals,
      roi: totalCost > 0 ? Math.round((totalRev - totalCost) / totalCost * 1000) / 10 : null,
      cpl: totalInq > 0 ? Math.round(totalCost / totalInq) : null,
      cpa: totalDeals > 0 ? Math.round(totalCost / totalDeals) : null
    };
  }
  function bsRoiSummaryText(R) {
    var L = ['[광고비 ROI 요약 · ' + todayStr() + ']'];
    L.push('· 총 광고비: ' + R.totalCost.toLocaleString('ko-KR') + '원 / 추정 중개보수 수익: ' + R.totalRev.toLocaleString('ko-KR') + '원 / ROI: ' + (R.roi === null ? '—' : R.roi + '%'));
    L.push('· 문의 ' + R.totalInq + '건 · 계약 ' + R.totalDeals + '건 · 문의당 비용 ' + (R.cpl === null ? '—' : R.cpl.toLocaleString('ko-KR') + '원') + ' · 계약당 비용 ' + (R.cpa === null ? '—' : R.cpa.toLocaleString('ko-KR') + '원'));
    R.rows.forEach(function (r) { L.push('- ' + r.listing + ' / ' + r.channel + ': 비용 ' + r.cost.toLocaleString('ko-KR') + '원, 문의 ' + r.inq + ', 계약 ' + r.deals + ', ROI ' + (r.roi === null ? '—' : r.roi + '%')); });
    L.push('※ 참고 추정이며 실제 손익은 계약 체결·정산 기준으로 확인하세요.');
    return L.join('\n');
  }

  function renderRoi() {
    var v = ensureV12();
    var optHtml = state.listings.length ? state.listings.map(function (l) { return '<option value="' + bsEscAttr(l.id) + '">' + esc(l.title + ' — ' + priceText(l)) + '</option>'; }).join('') : '<option value="">매물 없음</option>';
    var ro = $('bsRoListing');
    if (ro) { ro.innerHTML = optHtml; if (!listingById(v.pub.listingId) && state.listings.length) v.pub.listingId = state.listings[0].id; ro.value = v.pub.listingId || ''; }
    var rl = $('bsRoiListing');
    if (rl) { rl.innerHTML = optHtml; if (!listingById(v.roi.listingId) && state.listings.length) v.roi.listingId = state.listings[0].id; rl.value = v.roi.listingId || ''; }
    var ch = $('bsRoiChannel');
    if (ch && !ch.options.length) ch.innerHTML = BA.CHANNELS.map(function (c) { return '<option value="' + bsEscAttr(c.name) + '">' + esc(c.name) + '</option>'; }).join('') + '<option>기타</option>';
    // timing
    var l = v.pub.listingId ? listingById(v.pub.listingId) : state.listings[0];
    var tb = $('bsRoTiming');
    if (tb && l) {
      var r = bsRetargetRecs(l);
      tb.innerHTML = '<div class="bs-item ' + (r.grade === '지금 재광고' ? 'is-warn' : 'is-ok') + '"><div class="row" style="flex-wrap:wrap"><span class="bs-tag ' + (r.grade === '지금 재광고' ? 'bad' : 'ok') + '">' + esc(r.grade) + '</span><b>' + esc(l.title) + '</b></div><ul class="small" style="margin:8px 0 0;padding-left:18px">' + r.recs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    } else if (tb) tb.innerHTML = '<p class="tiny dim" style="margin:0">매물을 먼저 등록하세요.</p>';
    // pub entries prefill
    var e = v.pub.entries || {};
    if (l && !e._filled) { /* keep blank for user input */ }
    var map = { bsPubArea: 'area', bsPubFloor: 'floor', bsPubApproval: 'approval', bsPubUse: 'use', bsPubViolation: 'violation', bsPubOwner: 'owner', bsPubAddr: 'addr' };
    Object.keys(map).forEach(function (id) { var el = $(id); if (el && document.activeElement !== el) el.value = e[map[id]] == null ? '' : e[map[id]]; });
    var pr = $('bsPubResult');
    if (pr) {
      if (!v.pub.result) pr.innerHTML = '<p class="tiny dim" style="margin:0">공적장부 값을 입력하고 [대조 점검]을 누르면 불일치·누락 항목이 여기에 표시됩니다.</p>';
      else {
        var R = v.pub.result;
        var h = '<div class="bs-item ' + (R.bad ? 'is-bad' : (R.missing.length ? 'is-warn' : 'is-ok')) + '"><div class="row" style="flex-wrap:wrap"><span class="bs-tag ' + (R.bad ? 'bad' : (R.missing.length ? 'warn' : 'ok')) + '">' + esc(R.grade) + '</span><span class="small dim">대조 ' + R.rows.length + '항목 · 불일치 ' + R.bad + '건 · 필수 표시 누락 ' + R.missing.length + '건</span></div>';
        h += R.rows.map(function (x) {
          var cls = x.status === 'bad' ? 'bs-tag bad' : (x.status === 'ok' ? 'bs-tag ok' : (x.status === 'warn' ? 'bs-tag warn' : 'bs-tag'));
          var lbl = x.status === 'bad' ? '불일치' : (x.status === 'ok' ? '일치' : (x.status === 'warn' ? '누락' : '미입력'));
          return '<div style="margin-top:6px"><span class="' + cls + '">' + esc(x.field) + ' · ' + lbl + '</span> <span class="small">' + esc(x.detail) + '</span></div>';
        }).join('');
        if (R.missing.length) h += '<div style="margin-top:8px"><span class="bs-tag warn">광고 전 필수 표시 누락</span> <span class="small">' + esc(R.missing.join(', ')) + ' — 매물 정보에 입력한 뒤 다시 광고하세요.</span></div>';
        h += '</div>';
        pr.innerHTML = h;
      }
    }
    // ROI
    var R2 = bsRoiCalc(v.roi.spend);
    var kp = $('bsRoiKpis');
    if (kp) {
      kp.innerHTML = '<div class="bs-kpi"><span>총 광고비</span><b>' + R2.totalCost.toLocaleString('ko-KR') + '원</b></div>' +
        '<div class="bs-kpi"><span>추정 중개보수 수익</span><b>' + R2.totalRev.toLocaleString('ko-KR') + '원</b></div>' +
        '<div class="bs-kpi"><span>전체 ROI</span><b>' + (R2.roi === null ? '—' : R2.roi + '%') + '</b></div>' +
        '<div class="bs-kpi"><span>문의당 비용 · 계약당 비용</span><b>' + (R2.cpl === null ? '—' : R2.cpl.toLocaleString('ko-KR') + '원') + ' / ' + (R2.cpa === null ? '—' : R2.cpa.toLocaleString('ko-KR') + '원') + '</b></div>';
    }
    var tbl = $('bsRoiTable');
    if (tbl) {
      if (!R2.rows.length) tbl.innerHTML = '<p class="tiny dim" style="margin:0">지출 기록을 추가하면 매물·채널별 ROI 표가 나옵니다.</p>';
      else {
        var sorted = R2.rows.slice().sort(function (a, b) { return (b.roi === null ? -1e9 : b.roi) - (a.roi === null ? -1e9 : a.roi); });
        tbl.innerHTML = '<table class="bs-tbl"><thead><tr><th>매물</th><th>채널</th><th>기간</th><th>비용</th><th>문의</th><th>임장</th><th>계약</th><th>추정 수익</th><th>ROI</th><th>문의당</th><th>계약당</th></tr></thead><tbody>' +
          sorted.map(function (r) {
            return '<tr><td>' + esc(r.listing) + '</td><td>' + esc(r.channel) + '</td><td>' + esc((r.start || '') + ' ~ ' + (r.end || '')) + '</td><td>' + r.cost.toLocaleString('ko-KR') + '원</td><td>' + r.inq + '</td><td>' + r.visit + '</td><td>' + r.deals + '</td><td>' + r.rev.toLocaleString('ko-KR') + '원</td><td><b>' + (r.roi === null ? '—' : r.roi + '%') + '</b></td><td>' + (r.cpl === null ? '—' : r.cpl.toLocaleString('ko-KR')) + '</td><td>' + (r.cpa === null ? '—' : r.cpa.toLocaleString('ko-KR')) + '</td></tr>';
          }).join('') + '</tbody></table>';
      }
    }
    var list = $('bsRoiList');
    if (list) list.innerHTML = R2.rows.length ? R2.rows.map(function (r) {
      return '<div class="bs-item"><div class="row" style="flex-wrap:wrap"><span class="bs-tag">' + esc(r.channel) + '</span><b>' + esc(r.listing) + '</b><span class="small dim">' + esc((r.start || '') + ' ~ ' + (r.end || '')) + (r.memo ? ' · ' + esc(r.memo) : '') + '</span><span style="flex:1"></span><button class="btn btn-sm" type="button" data-bs-roidel="' + bsEscAttr(r.id) + '">삭제</button></div></div>';
    }).join('') : '';
  }

  /* ====================================================================== */
  /*  41-3 가상 스테이징 · 영상 스토리보드 · CMA · 브리핑 시트                   */
  /* ====================================================================== */
  function bsStagePlan(l, room, toneKey, checks) {
    var T = BS_TONES[toneKey] || BS_TONES.white;
    var c = checks || {};
    var L = ['[가상 스테이징 연출 기획]'];
    L.push('· 공간: ' + room + ' / 톤: ' + T.name);
    L.push('· 색상 팔레트: 벽 ' + T.wall + ' · 바닥 ' + T.floor + ' · 소파·침구 ' + T.sofa + ' · 포인트 ' + T.accent + ' · 러그 ' + T.rug + ' · 쿠션 ' + T.cushion + ' · 식물 ' + T.plant + ' · 우드 ' + T.wood);
    L.push('');
    L.push('① 가구 배치');
    if (room === '침실') {
      L.push('  - 침대는 벽 중앙(머리 방향 벽)에 두고, 좌우에 협탁 1개씩. 침구는 ' + T.sofa + ' 톤 단색 + ' + T.cushion + ' 쿠션 2개.');
      L.push('  - 창가에는 커튼(쉬폰)을 걷어 빛을 최대한 들이고, 작은 러그(' + T.rug + ')로 바닥을 정리.');
    } else if (room === '주방') {
      L.push('  - 조리대 위 물건을 모두 치우고, 중앙에 도마·그릇·과일만 2~3개 남긴다.');
      L.push('  - 싱크대 앞에 작은 매트(' + T.rug + '), 창가 허브 화분(' + T.plant + ') 1개.');
    } else if (room === '욕실') {
      L.push('  - 욕실용품을 모두 치워 칫솔·수건 2개만 띄엄띄엄 두고, 수건은 ' + T.sofa + ' 톤으로 통일.');
      L.push('  - 바닥 물기 제거, 조명은 주광색으로 교체해 밝게.');
    } else if (room === '베란다') {
      L.push('  - 빨래·건조대·잡화를 치우고 의자 1개 + 작은 테이블 + 화분 2개(' + T.plant + ').');
      L.push('  - 창 밖 조망을 살리도록 안쪽에만 소품 배치.');
    } else if (room === '원룸') {
      L.push('  - 침대·책상·수납을 벽으로 붙여 가운데 동선을 확보하고, 접이식 테이블엔 노트북·컵만.');
      L.push('  - 벽면 상단 20%는 비워 두고, 바닥엔 러그(' + T.rug + ') 1장으로 구역 분리.');
    } else {
      L.push('  - 소파는 벽면 중앙에 두고 창을 등지지 않게 배치. 러그(' + T.rug + ') 위에 원목 테이블 1개.');
      L.push('  - 쿠션 2~3개(' + T.cushion + '), 화분 1개(' + T.plant + '), 화병·트레이 등 소품은 3개 이내.');
      L.push('  - TV·잡화는 숨기고, 벽면에 작은 액자 1~2개로 시선 분산.');
    }
    L.push('');
    L.push('② 조건별 보완');
    if (c.dark) L.push('  - 어두움: 전등을 주광색(4000K 이상) 3구로 교체 + 촬영 시 3~4시 자연광과 보조등(스탠드) 함께 켜기.');
    if (c.light) L.push('  - 채광 좋음: 창을 다 열고 커튼을 완전히 걷은 시간대(오전 10~12시·오후 2~4시)에 촬영.');
    if (c.narrow) L.push('  - 좁은 폭: 광각(0.5x)보다 1x로 벽에 붙어 촬영해 왜곡을 줄이고, 가구 폭을 줄여 통로를 확보.');
    if (c.old) L.push('  - 오래된 몰딩·벽지: 같은 계열 무광 페인트나 가리개(커튼·러그)로 시선 분산. 큰 공사는 표시·광고에 사실대로 기재.');
    if (c.floor) L.push('  - 바닥 변색: 러그·매트로 가리고, 촬영 앞으로 1~2m만 먼저 청소.');
    if (c.storage) L.push('  - 수납 부족: 오픈 수납장·바구니(같은 색) 2~3개로 통일감을 주고 빈 공간을 오히려 살린다.');
    if (c.clutter) L.push('  - 짐 정리: 바닥의 8할을 비우고, 개인 물건·약병·충전선은 모두 치운다.');
    if (c.plant) L.push('  - 기존 화분은 잎을 닦아 주고 군집 배치(2~3개 묶음)로 정리.');
    L.push('');
    L.push('③ 촬영 앵글 3컷');
    L.push('  - 1컷(대표): 문에서 정면으로 들어가 약 1.5m 높이, 수평 유지. (광각 왜곡 주의)');
    L.push('  - 2컷(동선): 창가 쪽에서 문 쪽을 바라보며 공간 깊이감을 담기.');
    L.push('  - 3컷(포인트): 소품·조명이 놓인 구석을 클로즈업(디테일 컷).');
    L.push('');
    L.push('④ 가상 스테이징 이미지 프롬프트(외부 이미지 도구에 입력용)');
    L.push('  "' + room + ', ' + T.name + ' 톤 인테리어, ' + (c.light ? '큰 창과 자연광' : (c.dark ? '밝은 간접조명' : '밝은 실내 조명')) + ', ' + (room === '침실' ? '중심에 정돈된 침대와 협탁, 중성 톤 침구' : (room === '주방' ? '정돈된 조리대와 도마·그릇, 허브 화분' : '중심에 소파와 원목 테이블, 러그와 화분')) + ', 색상은 ' + T.wall + ' 벽 · ' + T.floor + ' 바닥 · ' + T.accent + ' 포인트, 깔끔한 부동산 매물 사진, 와이드 앵글, 자연광"');
    L.push('');
    L.push('※ 이 도구는 빈방 사진을 자동 편집·합성하지 않습니다. 연출 기획·프롬프트만 제공하며, 가상 연출 이미지는 표시·광고에 그대로 쓰지 말고 참고용으로만 사용하세요.');
    return L.join('\n');
  }
  function bsStageSvg(toneKey, room) {
    var T = BS_TONES[toneKey] || BS_TONES.white;
    return '<svg viewBox="0 0 360 210" width="100%" role="img" aria-label="연출 시안" style="max-width:420px;border:1px solid var(--line);border-radius:14px;background:#fff">' +
      '<rect x="0" y="0" width="360" height="140" fill="' + T.wall + '"/><rect x="0" y="140" width="360" height="70" fill="' + T.floor + '"/>' +
      '<rect x="18" y="20" width="86" height="86" rx="6" fill="#dff1ff" stroke="' + T.wood + '" stroke-width="4"/><path d="M61 20v86M18 63h86" stroke="' + T.wood + '" stroke-width="3"/>' +
      '<rect x="46" y="160" width="210" height="26" rx="10" fill="' + T.rug + '"/>' +
      '<rect x="70" y="96" width="150" height="56" rx="14" fill="' + T.sofa + '" stroke="' + T.accent + '" stroke-width="2.5"/>' +
      '<rect x="84" y="88" width="42" height="18" rx="8" fill="' + T.cushion + '"/><rect x="132" y="90" width="34" height="14" rx="7" fill="' + T.accent + '" opacity=".55"/>' +
      '<rect x="232" y="120" width="56" height="34" rx="6" fill="' + T.wood + '"/><rect x="244" y="112" width="30" height="8" rx="4" fill="' + T.sofa + '"/>' +
      '<rect x="300" y="128" width="18" height="26" rx="4" fill="#c96f4d"/><circle cx="309" cy="112" r="18" fill="' + T.plant + '"/><circle cx="297" cy="100" r="11" fill="' + T.plant + '" opacity=".85"/>' +
      '<rect x="150" y="12" width="46" height="8" rx="4" fill="' + T.accent + '"/><path d="M173 20v30" stroke="' + T.accent + '" stroke-width="2"/><circle cx="173" cy="56" r="7" fill="#ffe9b8" stroke="' + T.accent + '" stroke-width="2"/>' +
      '<text x="12" y="202" font-size="11" fill="' + T.text + '" font-family="sans-serif">' + esc(T.name) + ' · ' + esc(room || '거실') + ' 연출 시안(참고용)</text></svg>';
  }
  function bsVideoStory(l, dur) {
    var isLong = String(dur) === '30';
    var f = featuresOf(l);
    var feats = f.length ? f.slice(0, 3).join(', ') : (l.features || '매물 특징');
    var L = ['[홍보 영상 스토리보드 · ' + (isLong ? '30초 상세' : '15초 숏폼') + ' · 세로 9:16]', '매물: ' + l.title + ' · ' + priceText(l)];
    var scenes = isLong ? [
      ['0~3초', '훅', '"' + esc(addrShort(l)).split(' ').slice(-1)[0] + ' 이 조건, 아직 있나요?"', '빠른 3컷 몽타주(현관→거실→창가)', '큰 자막: ' + priceText(l)],
      ['3~9초', '외관·동선', '단지/건물 입구부터 현관까지', '핸드헬드 전진 무빙', '자막: 위치·교통·학군 한 줄'],
      ['9~18초', '공간 소개', feats, '거실→주방→방 순서, 슬로우 팬', '자막: 면적 ' + areaText(l) + ' / 층 ' + (l.floor || '—')],
      ['18~24초', '포인트', '채광·수납·주차 등 강점 1가지', '창가 역광 실루엣 컷', '자막: ' + (l.parking ? '주차 ' + l.parking : '관리비 ' + mgmtText(l))],
      ['24~30초', 'CTA', '지금 문의 주시면 임장 일정을 잡아드립니다', '정면 미디엄샷, 텍스트 카드', '자막: ' + ((state.office && state.office.tel) || '연락처') + ' / 중개사무소명']
    ] : [
      ['0~2초', '훅', '이 가격에 이 조건?', '1컷 드론/외관', '자막: ' + priceText(l)],
      ['2~6초', '공간', feats, '거실 슬로우 팬 1컷', '자막: ' + areaText(l)],
      ['6~10초', '포인트', '채광·주차·입주일 중 가장 강한 1가지', '창가 컷', '자막: 입주 ' + (l.moveIn || '협의')],
      ['10~15초', 'CTA', '문의는 프로필·문자로', '정면 클로즈업', '자막: ' + ((state.office && state.office.name) || '중개사무소') + ' ' + ((state.office && state.office.tel) || '')]
    ];
    scenes.forEach(function (s) {
      L.push('');
      L.push('[' + s[0] + '] ' + s[1]);
      L.push('  · 내레이션: ' + s[2]);
      L.push('  · 화면/무빙: ' + s[3]);
      L.push('  · 자막: ' + s[4]);
    });
    L.push('');
    L.push('※ 표시·광고 필수 사항(중개사무소 명칭·소재지·연락처·등록번호·개업공인중개사 성명)을 영상 끝에 넣고, 과장·허위 표현은 [과태료 방어] 탭에서 먼저 점검하세요.');
    return L.join('\n');
  }
  function bsCmaCalc(cases, listing, askMan) {
    var valid = (cases || []).filter(function (c) { return num(c.price) > 0 && num(c.area) > 0; }).map(function (c) {
      return { name: String(c.name || '비교 사례').trim(), area: num(c.area), price: num(c.price), perM2: Math.round(num(c.price) / num(c.area) * 10) / 10, date: c.date || '', deal: c.deal || '매매' };
    });
    if (!valid.length) return null;
    var avg = valid.reduce(function (a, c) { return a + c.price; }, 0) / valid.length;
    var avgPer = valid.reduce(function (a, c) { return a + c.perM2; }, 0) / valid.length;
    var area = listing ? num(listing.area) : 0;
    var est = area ? Math.round(avgPer * area) : Math.round(avg);
    var low = Math.round(est * 0.95); var high = Math.round(est * 1.05);
    var ask = num(askMan) || (listing ? (listing.deal === '매매' ? num(listing.price) : num(listing.deposit)) : 0);
    var pos = '';
    if (ask > 0) pos = ask > high ? ('희망가 ' + manText(ask) + '은 적정 범위 상단보다 ' + manText(ask - high) + ' 높습니다 — 조정 여지를 열어 두세요.') : (ask < low ? ('희망가 ' + manText(ask) + '은 적정 범위 하단보다 ' + manText(low - ask) + ' 낮습니다 — 빠른 거래를 기대할 수 있습니다.') : ('희망가 ' + manText(ask) + '은 적정 범위(' + manText(low) + '~' + manText(high) + ') 안에 있습니다.'));
    return { valid: valid, avg: Math.round(avg), avgPer: Math.round(avgPer * 10) / 10, est: est, low: low, high: high, ask: ask, pos: pos, area: area };
  }
  function bsCmaText(l, S) {
    if (!S) return '비교 사례를 1건 이상 입력하세요(면적·거래가).';
    var L = ['[CMA 요약 · ' + todayStr() + ']'];
    L.push('· 대상: ' + (l ? l.title + ' (' + areaText(l) + ')' : '매물 미선택'));
    L.push('· 비교 사례 ' + S.valid.length + '건');
    S.valid.forEach(function (c) { L.push('  - ' + c.name + ': ' + c.area + '㎡ / ' + manText(c.price) + ' (㎡당 ' + c.perM2 + '만원) · ' + c.deal + ' · ' + (c.date || '일자 미상')); });
    L.push('· 평균 거래가: ' + manText(S.avg) + ' / 평균 ㎡당: ' + S.avgPer + '만원');
    if (S.area) L.push('· 대상 면적 환산 적정가: ' + manText(S.est) + ' (범위 ' + manText(S.low) + ' ~ ' + manText(S.high) + ', ±5%)');
    if (S.pos) L.push('· ' + S.pos);
    L.push('※ 입력한 공개 사례 기준 참고 추정이며, 실제 시세는 현장·권리관계·거래 조건에 따라 달라집니다.');
    return L.join('\n');
  }

  function renderStage() {
    var v = ensureV12();
    var sel = $('bsStListing');
    var opts = state.listings.length ? state.listings.map(function (l) { return '<option value="' + bsEscAttr(l.id) + '">' + esc(l.title + ' — ' + priceText(l)) + '</option>'; }).join('') : '<option value="">매물 없음</option>';
    if (sel) { sel.innerHTML = opts; if (!listingById(v.st.listingId) && state.listings.length) v.st.listingId = state.listings[0].id; sel.value = v.st.listingId || ''; }
    var room = $('bsStRoom'); if (room) room.value = v.st.room || '거실';
    var tone = $('bsStTone'); if (tone) tone.value = v.st.tone || 'white';
    var ck = $('bsStChecks');
    if (ck) ck.innerHTML = BS_ST_CHECKS.map(function (c) { return '<label class="bs-chk"><input type="checkbox" data-bs-stcheck="' + c.id + '"' + (v.st.checks[c.id] ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label>'; }).join('');
    var plan = $('bsStPlan'); if (plan) plan.textContent = v.st.plan || '공간과 톤을 고르고 [연출 기획 만들기]를 누르면 가구 배치·소품·조명·촬영 앵글·가상 스테이징 프롬프트가 여기에 나옵니다.';
    var svg = $('bsStSvg'); if (svg) svg.innerHTML = v.st.svg || '';
    var dur = $('bsVdDur'); if (dur) dur.value = v.vd.dur || '15';
    var vdOut = $('bsVdOut'); if (vdOut) vdOut.textContent = v.vd.out || '[스토리보드 만들기]를 누르면 장면별 대사·자막·카메라 무빙이 여기에 나옵니다.';
    var rows = $('bsCmaRows');
    if (rows) {
      rows.innerHTML = v.cma.cases.map(function (c, i) {
        return '<tr><td>' + (i + 1) + '</td>' +
          '<td><input type="text" id="bsCmaName' + i + '" data-bs-cma="' + i + '|name" value="' + bsEscAttr(c.name || '') + '" placeholder="예: 우정아파트 102동" style="width:100%;min-width:110px"></td>' +
          '<td><input type="text" id="bsCmaArea' + i + '" data-bs-cma="' + i + '|area" value="' + bsEscAttr(c.area || '') + '" inputmode="decimal" placeholder="74.2" style="width:70px"></td>' +
          '<td><input type="text" id="bsCmaPrice' + i + '" data-bs-cma="' + i + '|price" value="' + bsEscAttr(c.price || '') + '" inputmode="numeric" placeholder="28500" style="width:86px"></td>' +
          '<td><input type="date" id="bsCmaDate' + i + '" data-bs-cma="' + i + '|date" value="' + bsEscAttr(c.date || '') + '" style="width:auto"></td>' +
          '<td><select data-bs-cma="' + i + '|deal">' + ['매매', '전세', '월세'].map(function (d) { return '<option' + ((c.deal || '매매') === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></td></tr>';
      }).join('');
    }
    var co = $('bsCmaOut'); if (co) co.textContent = v.cma.out || '비교 사례를 입력하고 [CMA 요약 만들기]를 누르면 평균·㎡당 가격·적정가 범위와 희망가 위치가 나옵니다.';
    var sh = $('cmaSheet'); if (sh && v.brief.html) sh.innerHTML = v.brief.html;
  }

  function renderV12() {
    ensureV12();
    renderMiniweb();
    renderRoi();
    renderStage();
  }

  function bindV12() {
    document.addEventListener('click', function (e) {
      var sub = e.target.closest('.bs-subtab');
      if (sub) {
        var g = sub.getAttribute('data-bsgroup'); var s = sub.getAttribute('data-bssub');
        qsa('.bs-subtab[data-bsgroup="' + g + '"]').forEach(function (b) { b.classList.toggle('is-on', b === sub); });
        qsa('.bs-panel[data-bsgroup="' + g + '"]').forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-bssub') === s); });
        return;
      }
      var t = e.target.closest('button'); if (!t) return;
      var v = ensureV12();
      var l = v.mw.listingId ? listingById(v.mw.listingId) : state.listings[0];
      if (t.id === 'bsMwBuild') {
        if (!l) { toast('매물을 먼저 등록하세요'); return; }
        v.mw.html = bsBuildMiniWeb(l, state.office, v.mw.url || '');
        v.mw.built = true;
        var frame = $('bsMwFrame'); if (frame) frame.srcdoc = v.mw.html;
        saveState(); toast('매물 미니웹 미리보기를 만들었습니다');
        return;
      }
      if (t.id === 'bsMwDownload') {
        if (!l) { toast('매물을 먼저 등록하세요'); return; }
        if (!v.mw.html) { v.mw.html = bsBuildMiniWeb(l, state.office, v.mw.url || ''); }
        download('miniweb-' + (l.id || 'listing') + '.html', v.mw.html, 'text/html;charset=utf-8');
        toast('미니웹 HTML을 내려받았습니다'); return;
      }
      if (t.id === 'bsMwQr') {
        var val = ($('bsMwUrl') && $('bsMwUrl').value || '').trim();
        if (!val) { toast('QR에 담을 링크나 연락처를 입력하세요'); return; }
        v.mw.url = val;
        var qr = bsQrMake(val);
        var box = $('bsMwQrBox');
        if (!qr) { box.innerHTML = '<div class="bs-out" style="flex:1">내용이 너무 깁니다 — 100자 이내 링크로 줄여 주세요.</div>'; return; }
        box.innerHTML = bsQrSvg(qr, 220) + '<div class="small dim" style="flex:1;min-width:140px">담은 내용: <b>' + esc(val) + '</b><br>버전 ' + qr.version + ' · ' + qr.bytes + '바이트<br><button type="button" class="btn btn-sm" id="bsMwQrDl" style="margin-top:6px">QR SVG 내려받기</button></div>';
        v.mw.qrSvg = bsQrSvg(qr, 220); saveState(); toast('QR 코드를 생성했습니다'); return;
      }
      if (t.id === 'bsMwQrDl') { if (v.mw.qrSvg) { download('listing-qr.svg', v.mw.qrSvg, 'image/svg+xml;charset=utf-8'); toast('QR SVG를 내려받았습니다'); } return; }
      if (t.id === 'bsMwQaSave') {
        if (!l) return;
        var o = v.qa[l.id] = v.qa[l.id] || {};
        qsa('#bsMwQa textarea').forEach(function (ta) { o[ta.getAttribute('data-bs-qa')] = ta.value; });
        saveState(); renderMiniweb(); toast('Q&A 답변을 저장했습니다 — 다음 미니웹·문자 답변에 재사용됩니다'); return;
      }
      if (t.id === 'bsMwQaReset') { if (l) { v.qa[l.id] = {}; saveState(); renderMiniweb(); toast('기본 답변으로 되돌렸습니다'); } return; }
      if (t.id === 'bsMwQaCopy') { if (!l) return; copyText(bsQaText(l), 'Q&A 문구를 복사했습니다'); return; }
      if (t.id === 'bsMwSmsCopy') { if (!l) return; var txt = bsMwSmsRender(l); copyText(txt, '문자 답변 문구를 복사했습니다'); return; }
      if (t.id === 'bsRoTimingBtn') {
        if (!l) { toast('매물을 먼저 등록하세요'); return; }
        renderRoi(); toast('재광고 타이밍을 계산했습니다'); return;
      }
      if (t.id === 'bsPubCheck') {
        if (!l) { toast('매물을 먼저 등록하세요'); return; }
        var e2 = v.pub.entries || {};
        v.pub.result = bsPubCompare(l, e2); saveState(); renderRoi();
        toast('공적장부 대조 결과: ' + v.pub.result.grade); return;
      }
      if (t.id === 'bsPubCopy') {
        if (!v.pub.result) { toast('먼저 [대조 점검]을 누르세요'); return; }
        var R = v.pub.result;
        var lines = ['[공적장부 불일치 사전 점검 · ' + todayStr() + ']', '결과: ' + R.grade];
        R.rows.forEach(function (x) { lines.push('- ' + x.field + ': ' + x.detail); });
        if (R.missing.length) lines.push('· 광고 전 필수 표시 누락: ' + R.missing.join(', '));
        lines.push('※ 직접 열람한 공적장부 값과 매물 입력값의 대조 참고이며 최종 확인은 공부 열람으로 하세요.');
        copyText(lines.join('\n'), '점검 결과를 복사했습니다'); return;
      }
      if (t.id === 'bsRoiAdd') {
        var lid = $('bsRoiListing') ? $('bsRoiListing').value : '';
        var cost = Number($('bsRoiCost') && $('bsRoiCost').value || 0);
        if (!(cost > 0)) { toast('지출 비용을 입력하세요'); return; }
        v.roi.spend.unshift({
          id: uid('S'), listingId: lid, channel: $('bsRoiChannel') ? $('bsRoiChannel').value : '기타', cost: cost,
          start: $('bsRoiStart') ? $('bsRoiStart').value : '', end: $('bsRoiEnd') ? $('bsRoiEnd').value : '',
          inquiries: Number($('bsRoiInq') && $('bsRoiInq').value || 0), visits: Number($('bsRoiVisit') && $('bsRoiVisit').value || 0),
          deals: Number($('bsRoiDeals') && $('bsRoiDeals').value || 0), fee: Number($('bsRoiFee') && $('bsRoiFee').value || 0),
          memo: ($('bsRoiMemo') && $('bsRoiMemo').value || '').trim(), createdAt: Date.now()
        });
        ['bsRoiCost', 'bsRoiInq', 'bsRoiVisit', 'bsRoiDeals', 'bsRoiFee', 'bsRoiMemo'].forEach(function (id) { if ($(id)) $(id).value = ''; });
        saveState(); renderRoi(); toast('광고비 지출을 기록했습니다'); return;
      }
      if (t.id === 'bsRoiCopy') { copyText(bsRoiSummaryText(bsRoiCalc(v.roi.spend)), 'ROI 요약을 복사했습니다'); return; }
      var rd = t.getAttribute('data-bs-roidel');
      if (rd) { v.roi.spend = v.roi.spend.filter(function (x) { return x.id !== rd; }); saveState(); renderRoi(); return; }
      if (t.id === 'bsStBuild') {
        if (!l) { toast('매물을 먼저 등록하세요'); return; }
        v.st.plan = bsStagePlan(l, v.st.room || '거실', v.st.tone || 'white', v.st.checks || {});
        v.st.svg = bsStageSvg(v.st.tone || 'white', v.st.room || '거실');
        saveState(); renderStage(); toast('가상 스테이징 연출 기획을 만들었습니다'); return;
      }
      if (t.id === 'bsStCopy') { if (v.st.plan) copyText(v.st.plan, '연출 기획을 복사했습니다'); else toast('먼저 [연출 기획 만들기]를 누르세요'); return; }
      if (t.id === 'bsVdBuild') {
        if (!l) { toast('매물을 먼저 등록하세요'); return; }
        v.vd.out = bsVideoStory(l, v.vd.dur || '15'); saveState(); renderStage(); toast('홍보 영상 스토리보드를 만들었습니다'); return;
      }
      if (t.id === 'bsVdCopy') { if (v.vd.out) copyText(v.vd.out, '스토리보드를 복사했습니다'); else toast('먼저 [스토리보드 만들기]를 누르세요'); return; }
      if (t.id === 'bsVdGo') { if (l) { state.ui.adsId = l.id; state.video = state.video || {}; state.video.source = 'listing'; } saveState(); switchTab('video'); return; }
      if (t.id === 'bsCmaBuild') {
        var ask = $('bsCmaAsk') ? $('bsCmaAsk').value : '';
        v.cma.summary = bsCmaCalc(v.cma.cases, l, ask);
        v.cma.out = bsCmaText(l, v.cma.summary); saveState(); renderStage();
        toast(v.cma.summary ? 'CMA 요약을 만들었습니다' : '비교 사례를 1건 이상 입력하세요'); return;
      }
      if (t.id === 'bsCmaCopy') { if (v.cma.out) copyText(v.cma.out, 'CMA 요약을 복사했습니다'); else toast('먼저 [CMA 요약 만들기]를 누르세요'); return; }
      if (t.id === 'bsBriefBuild') {
        if (!l) { toast('매물을 먼저 등록하세요'); return; }
        if (!v.st.plan) { v.st.plan = bsStagePlan(l, v.st.room || '거실', v.st.tone || 'white', v.st.checks || {}); v.st.svg = bsStageSvg(v.st.tone || 'white', v.st.room || '거실'); }
        if (!v.vd.out) v.vd.out = bsVideoStory(l, v.vd.dur || '15');
        if (!v.cma.out) { v.cma.summary = bsCmaCalc(v.cma.cases, l, $('bsCmaAsk') ? $('bsCmaAsk').value : ''); v.cma.out = bsCmaText(l, v.cma.summary); }
        var o2 = state.office || {};
        var html = '<div style="font-size:.82rem;line-height:1.6">' +
          '<h2>' + esc(l.title) + ' — 매물 브리핑 시트</h2>' +
          '<p class="tiny dim" style="margin:0 0 8px">' + esc(todayStr()) + ' · ' + esc(o2.name || '공인중개사사무소') + ' · ' + esc(o2.rep || '') + ' · ' + esc(o2.tel || '') + ' · 등록번호 ' + esc(o2.regNo || '—') + '</p>' +
          '<h3>1. 매물 요약</h3><table><tr><th>가격</th><td>' + esc(priceText(l)) + '</td></tr><tr><th>소재지</th><td>' + esc(addrShort(l)) + '</td></tr><tr><th>면적</th><td>' + esc(areaText(l)) + '</td></tr><tr><th>층·방향</th><td>' + esc((l.floor || '—') + ' / ' + (l.direction || '—')) + '</td></tr><tr><th>관리비</th><td>' + esc(mgmtText(l)) + '</td></tr><tr><th>입주</th><td>' + esc(l.moveIn || '—') + '</td></tr><tr><th>특징</th><td>' + esc(featuresLine(l)) + '</td></tr></table>' +
          '<h3>2. 가상 스테이징 연출 기획</h3><div style="white-space:pre-wrap">' + esc(v.st.plan) + '</div>' +
          '<h3>3. 홍보 영상 스토리보드</h3><div style="white-space:pre-wrap">' + esc(v.vd.out) + '</div>' +
          '<h3>4. CMA 요약</h3><div style="white-space:pre-wrap">' + esc(v.cma.out) + '</div>' +
          '<p class="tiny dim" style="margin-top:10px">※ 참고용 브리핑 자료이며 계약 전 공적장부·현장 확인이 필요합니다. 단지·브랜드 실명은 외부 피해 방지를 위해 기재를 최소화하세요.</p></div>';
        v.brief.html = html;
        v.brief.text = ['[매물 브리핑 시트 · ' + todayStr() + ']', l.title + ' · ' + priceText(l) + ' · ' + areaText(l), '· 소재지: ' + addrShort(l), '· 관리비: ' + mgmtText(l), '· 입주: ' + (l.moveIn || '—'), '· 특징: ' + featuresLine(l), '', v.st.plan, '', v.vd.out, '', v.cma.out].join('\n');
        saveState();
        var sh = $('cmaSheet'); if (sh) sh.innerHTML = html;
        toast('브리핑 시트를 만들었습니다 — A4 인쇄/PDF로 저장하세요'); return;
      }
      if (t.id === 'bsBriefPrint') {
        if (!v.brief.html) { toast('먼저 [브리핑 시트 만들기]를 누르세요'); return; }
        document.body.classList.add('printing-cma');
        setTimeout(function () { try { window.print(); } catch (e) {} }, 60);
        setTimeout(function () { document.body.classList.remove('printing-cma'); }, 800);
        return;
      }
      if (t.id === 'bsBriefCopy') { if (v.brief.text) copyText(v.brief.text, '브리핑 문구를 복사했습니다'); else toast('먼저 [브리핑 시트 만들기]를 누르세요'); return; }
    });

    document.addEventListener('change', function (e) {
      var v = ensureV12(); var el = e.target;
      if (el.id === 'bsMwListing') { v.mw.listingId = el.value; saveState(); renderMiniweb(); return; }
      if (el.id === 'bsMwQaSel') { v.mw.qaSel = el.value; saveState(); var l = v.mw.listingId ? listingById(v.mw.listingId) : state.listings[0]; if (l) bsMwSmsRender(l); return; }
      if (el.id === 'bsRoListing') { v.pub.listingId = el.value; v.pub.result = null; saveState(); renderRoi(); return; }
      var pubbind = { bsPubArea: 'area', bsPubFloor: 'floor', bsPubApproval: 'approval', bsPubUse: 'use', bsPubViolation: 'violation', bsPubOwner: 'owner', bsPubAddr: 'addr' };
      if (pubbind[el.id]) { v.pub.entries[pubbind[el.id]] = el.value; saveState(); return; }
      if (el.id === 'bsRoiListing') { v.roi.listingId = el.value; saveState(); return; }
      if (el.id === 'bsStListing') {
        v.st.listingId = el.value; v.mw.listingId = el.value; v.pub.listingId = el.value; v.roi.listingId = el.value;
        saveState();
        if (el.value) { var l2 = listingById(el.value); var askEl = $('bsCmaAsk'); if (askEl && l2 && !askEl.value) askEl.placeholder = '매물 가격 ' + manText(l2.deal === '매매' ? l2.price : l2.deposit) + ' 사용'; }
        return;
      }
      if (el.id === 'bsStRoom') { v.st.room = el.value; saveState(); return; }
      if (el.id === 'bsStTone') { v.st.tone = el.value; v.st.svg = bsStageSvg(v.st.tone, v.st.room || '거실'); saveState(); renderStage(); return; }
      if (el.id === 'bsVdDur') { v.vd.dur = el.value; saveState(); return; }
      var stc = el.getAttribute && el.getAttribute('data-bs-stcheck');
      if (stc) { v.st.checks[stc] = el.checked; saveState(); return; }
      var cma = el.getAttribute && el.getAttribute('data-bs-cma');
      if (cma) {
        var parts = cma.split('|'); var i = Number(parts[0]); var k = parts[1];
        if (v.cma.cases[i]) { v.cma.cases[i][k] = el.value; saveState(); }
        return;
      }
    });
    document.addEventListener('input', function (e) {
      var v = ensureV12(); var el = e.target;
      if (el.id === 'bsMwUrl') { v.mw.url = el.value; saveState(); }
      var cma = el.getAttribute && el.getAttribute('data-bs-cma');
      if (cma && el.tagName === 'INPUT') { var parts = cma.split('|'); var i = Number(parts[0]); if (v.cma.cases[i]) v.cma.cases[i][parts[1]] = el.value; }
      var pubbind = { bsPubArea: 'area', bsPubFloor: 'floor', bsPubApproval: 'approval', bsPubUse: 'use', bsPubOwner: 'owner', bsPubAddr: 'addr' };
      if (pubbind[el.id]) { v.pub.entries[pubbind[el.id]] = el.value; }
    });
  }

  /* ====================================================================== */
  /*   v1.3 신규 탭 — AI 추천 노출(GEO) 보강 홍보 문구 (44회차 5번)              */
  /*   구조화 FAQ · 지역/역세권/특징 요약 · 블로그 제목·메타 · JSON-LD · 체크리스트 */
  /*   100% 로컬 저장 · 외부 크롤링/API 0건 · 규칙 기반 참고 문구                 */
  /* ====================================================================== */
  var BS_GEO_CHECKS = [
    { id: 'g1', t: '네이버 플레이스·지도·홈페이지의 상호·주소·전화·운영시간을 같은 문구로 통일했다' },
    { id: 'g2', t: '블로그 글 제목을 고객 질문 형태로 바꿨다' },
    { id: 'g3', t: '블로그 첫 문단에 결론(가격·위치·특징)을 2~3문장으로 먼저 썼다' },
    { id: 'g4', t: '자주 묻는 질문(FAQ)을 본문 소제목(H2)과 Q&A 형태로 넣었다' },
    { id: 'g5', t: 'FAQ·매물 구조화 데이터(JSON-LD)를 페이지에 넣었다' },
    { id: 'g6', t: '사진 파일명·대체텍스트(alt)에 지역·매물명을 넣었다' },
    { id: 'g7', t: '글·페이지에 기준일(최신 확인 날짜)을 표시했다' },
    { id: 'g8', t: '상호·등록번호·소재지·대표·연락처(공인중개사법 표시·광고 명시사항)를 확인했다' },
    { id: 'g9', t: '과장·허위 표현(최고·보장·확정 등)과 확인되지 않은 시세·전망 표현을 뺐다' },
    { id: 'g10', t: '지역 커뮤니티·지자체·언론 등 3자 페이지에 매물·사무소 정보를 노출했다' }
  ];
  var BS_GEO_FIELDS = ['bsGeoName', 'bsGeoRegion', 'bsGeoStation', 'bsGeoKind', 'bsGeoArea', 'bsGeoPrice', 'bsGeoFeature', 'bsGeoExtra'];
  var BS_GEO_KEYS = { bsGeoName: 'name', bsGeoRegion: 'region', bsGeoStation: 'station', bsGeoKind: 'kind', bsGeoArea: 'area', bsGeoPrice: 'price', bsGeoFeature: 'feature', bsGeoExtra: 'extra' };

  function bsDefaultV13() {
    return { geo: { listingId: '', name: '', region: '', station: '', kind: '', area: '', price: '', feature: '', extra: '', faq: '', summary: '', blog: '', jsonld: '', checklist: {}, built: false, updatedAt: '' } };
  }
  function ensureV13() {
    if (!state.v13 || typeof state.v13 !== 'object') state.v13 = bsDefaultV13();
    if (!state.v13.geo || typeof state.v13.geo !== 'object') state.v13.geo = bsDefaultV13().geo;
    if (!state.v13.geo.checklist || typeof state.v13.geo.checklist !== 'object') state.v13.geo.checklist = {};
    return state.v13;
  }
  function geoOffice() { return state.office || {}; }

  function geoInputs() {
    var g = ensureV13().geo;
    var l = g.listingId ? listingById(g.listingId) : null;
    var gv = function (k) { return String(g[k] == null ? '' : g[k]).trim(); };
    var name = gv('name') || (l ? l.title : '') || '해당 매물';
    var region = gv('region') || (l ? String(l.addr || '') : '') || '지역 미입력';
    var station = gv('station');
    var kind = gv('kind') || (l ? [l.kind, l.deal].filter(Boolean).join(' ') : '') || '매물';
    var area = gv('area') || (l && num(l.area) ? areaText(l) : '');
    var price = gv('price') || (l ? priceText(l) : '');
    var feature = gv('feature') || (l ? featuresOf(l).join(', ') : '');
    var extra = gv('extra');
    return { name: name, region: region, station: station, kind: kind, area: area, price: price, feature: feature, extra: extra, deal: l ? l.deal : (/전세/.test(kind) ? '전세' : /월세/.test(kind) ? '월세' : /매매/.test(kind) ? '매매' : ''), office: geoOffice(), today: todayStr() };
  }
  function geoFaqPairs() {
    var d = geoInputs();
    var pairs = [];
    pairs.push(['Q1. ' + d.name + ' 가격은 얼마인가요?', (d.price ? '현재 공개된 매물 정보 기준 ' + d.price + '입니다. ' : '가격은 상담 시 최신 시세로 안내드립니다. ') + '거래 가격은 조건과 시점에 따라 달라질 수 있으므로 방문 전 중개사무소에서 최신 시세를 확인하세요. (기준일 ' + d.today + ')']);
    pairs.push(['Q2. ' + d.region + '에서 어떤 위치·역세권인가요?', d.region + '에 위치한 ' + d.kind + '입니다.' + (d.station ? ' ' + d.station + ' 등 주요 시설과의 이동이 편리합니다.' : ' 구체적인 위치와 이동 시간은 지도에서 확인하세요.')]);
    pairs.push(['Q3. 면적과 구조는 어떻게 되나요?', (d.area ? d.area + '입니다. ' : '정확한 면적·구조는 매물 상세 정보에서 확인하세요. ') + '실제 면적은 공부 열람과 현장 실측으로 확인하는 것이 정확합니다.']);
    pairs.push(['Q4. 주차·관리비 등 거주 조건은 어떤가요?', (d.feature ? '주요 특징은 ' + d.feature + '입니다. ' : '') + (d.extra ? d.extra + ' ' : '') + '주차 대수·관리비·입주 가능 시기는 건축물대장과 현장에서 최종 확인하세요.']);
    pairs.push(['Q5. 주변 생활 편의·학군은 어떤가요?', (d.station ? d.station + ' 등 이동이 편리합니다. ' : '') + (d.feature ? d.feature + '. ' : '') + '주변 학교·상권·교통 정보는 지도와 현장 확인을 권장합니다.']);
    pairs.push(['Q6. 대출·세금·입주 시기는 어떻게 되나요?', '대출 가능 여부·세금·입주 가능 시기는 개인 조건과 시점에 따라 달라집니다. 일반 안내이며 세무·법률 자문이 아니므로 계약 전 전문가와 중개사무소에 확인하세요.']);
    pairs.push(['Q7. 계약 전 꼭 확인해야 할 사항은?', '등기부등본·건축물대장·중개대상물 확인설명서를 확인하고, 소유자 일치·근저당 등 권리관계·관리비 체납·실제 현장 상태를 점검하세요. 공인중개사는 정식으로 등록된 사무소에서 확인합니다.']);
    pairs.push(['Q8. 중개보수(수수료)는 어떻게 되나요?', '주택 중개보수 요율은 공인중개사법 시행규칙, 비주택은 지자체 조례에 따른 법정 범위 내에서 거래금액별로 달라집니다. 상담 시 정확한 금액을 안내드립니다.']);
    return pairs;
  }
  function geoFaqText() { return geoFaqPairs().map(function (p) { return p[0] + '\n' + p[1]; }).join('\n\n'); }

  function geoSummaryText() {
    var d = geoInputs();
    var o = d.office;
    var who = d.deal === '매매' ? '내 집 마련·실거주·갈아타기를 검토하는 고객' : d.deal === '전세' ? '전세·보증금 승계를 검토하는 고객' : d.deal === '월세' ? '초기 자금 부담을 줄여 임차하려는 고객' : '해당 지역 매물을 찾는 고객';
    var L = [];
    L.push('[지역·역세권·특징 요약]');
    L.push(d.name + '은(는) ' + d.region + '에 위치한 ' + d.kind + '입니다.' + (d.price ? ' 가격은 ' + d.price + '이며,' : '') + (d.area ? ' 면적·구조는 ' + d.area + '입니다.' : ''));
    L.push('');
    L.push('· 위치·역세권: ' + d.region + (d.station ? ' / ' + d.station : ''));
    L.push('· 종류·거래: ' + d.kind);
    L.push('· 면적·구조: ' + (d.area || '상세 정보 확인'));
    L.push('· 가격: ' + (d.price || '상담 시 안내'));
    L.push('· 특징: ' + (d.feature || '현장 확인'));
    if (d.extra) L.push('· 추가 정보: ' + d.extra);
    L.push('· 추천 대상: ' + who);
    L.push('');
    L.push('■ 중개사무소 정보 (표시·광고 명시사항)');
    L.push('- 상호: ' + (o.name || '—') + (o.regNo ? ' · 등록번호: ' + o.regNo : ''));
    L.push('- 대표(개업공인중개사): ' + (o.rep || '—'));
    L.push('- 소재지: ' + (o.addr || '—'));
    L.push('- 연락처: ' + (o.tel || '—'));
    L.push('※ 기준일 ' + d.today + '. 가격·매물 상태는 변경될 수 있으니 방문 전 확인하세요. 이 요약은 입력한 사실 정보만 담았으며 과장·보장 표현을 포함하지 않습니다.');
    return L.join('\n');
  }

  function geoBlogText() {
    var d = geoInputs();
    var fShort = d.feature ? d.feature.split(/[,·]/)[0].trim() : '';
    var titles = [
      d.region + ' ' + d.kind + ' — ' + d.name + (d.price ? ' ' + d.price : '') + ' 정보',
      (d.station ? d.station.split(/[,·]/)[0].trim() + ' 근처 ' + d.kind + ' 추천? ' : d.region + ' ' + d.kind + ' 찾는다면? ') + d.name + ' 가격·구조 확인',
      d.name + ' ' + d.kind + ' 한눈에 — ' + [d.area, d.price, fShort].filter(Boolean).join(' · ')
    ];
    var meta = (d.region + ' ' + d.kind + ' 매물 ' + d.name + '. ' + [d.area, d.price, d.station, d.feature].filter(Boolean).join('. ') + '. ' + (d.office.name ? d.office.name + ' 공인중개사무소 상담 안내.' : '')).slice(0, 158);
    var tags = [];
    var tokens = (d.region + ' ' + d.kind + ' ' + d.name).match(/[가-힣A-Za-z0-9]+/g) || [];
    tokens.forEach(function (t) { if (t.length >= 2 && tags.length < 8 && tags.indexOf(t) < 0) tags.push(t); });
    if (d.deal) tags.push(d.deal);
    var first = d.name + '은(는) ' + d.region + '에 있는 ' + d.kind + '입니다. ' + (d.price ? '가격은 ' + d.price + ', ' : '') + (d.area ? '면적·구조는 ' + d.area + '입니다. ' : '') + (d.feature ? d.feature + '. ' : '') + (d.station ? d.station + ' 등 이동이 편리합니다.' : '') + ' (기준일 ' + d.today + ')';
    return ['[블로그 제목 후보]', '1. ' + titles[0], '2. ' + titles[1], '3. ' + titles[2], '', '[메타 설명 · 약 ' + meta.length + '자]', meta, '', '[첫 문단 예시]', first, '', '[해시태그]', tags.map(function (t) { return '#' + t.replace(/\s+/g, ''); }).join(' ') + ' #부동산 #중개홍보1번지'].join('\n');
  }

  function geoJsonLdObj() {
    var d = geoInputs();
    var o = d.office;
    var pairs = geoFaqPairs();
    var faq = {
      '@type': 'FAQPage',
      'mainEntity': pairs.map(function (p) {
        return { '@type': 'Question', 'name': p[0].replace(/^Q\d+\.\s*/, ''), 'acceptedAnswer': { '@type': 'Answer', 'text': p[1] } };
      })
    };
    var agent = { '@type': 'RealEstateAgent', 'name': o.name || '공인중개사사무소', 'telephone': o.tel || '', 'address': { '@type': 'PostalAddress', 'streetAddress': o.addr || '' }, 'areaServed': d.region };
    var listing = { '@type': 'RealEstateListing', 'name': d.name, 'description': [d.region, d.kind, d.area, d.price, d.feature].filter(Boolean).join(' / '), 'datePosted': d.today, 'address': { '@type': 'PostalAddress', 'streetAddress': d.region }, 'broker': { '@type': 'RealEstateAgent', 'name': agent.name } };
    return { '@context': 'https://schema.org', '@graph': [agent, listing, faq] };
  }
  function geoJsonLdText() {
    var json = JSON.stringify(geoJsonLdObj(), null, 2).replace(/</g, '\\u003c');
    return '<script type="application/ld+json">\n' + json + '\n<' + '/script>';
  }
  function geoAllText() {
    var g = ensureV13().geo;
    var d = geoInputs();
    var L = [];
    L.push('[AI 추천 노출(GEO) 보강 홍보 문구 — ' + d.name + ' · 기준일 ' + d.today + ']');
    L.push('※ 규칙 기반 참고 문구 · 외부 AI 서비스 실시간 크롤링/API 미연동 · 게시·수정은 직접');
    L.push('');
    L.push('■ 1. 구조화 FAQ'); L.push(g.faq || geoFaqText()); L.push('');
    L.push('■ 2. 지역·역세권·특징 요약 블록'); L.push(g.summary || geoSummaryText()); L.push('');
    L.push('■ 3. 블로그 제목·메타 설명'); L.push(g.blog || geoBlogText()); L.push('');
    L.push('■ 4. JSON-LD 구조화 데이터'); L.push(g.jsonld || geoJsonLdText()); L.push('');
    L.push('■ 5. 블로그·플레이스 수정 체크리스트');
    BS_GEO_CHECKS.forEach(function (c, i) { L.push('  ' + (i + 1) + '. [' + (g.checklist[c.id] ? '완료' : '미완료') + '] ' + c.t); });
    return L.join('\n');
  }

  function geoFromListing(l) {
    if (!l) return;
    var g = ensureV13().geo;
    g.listingId = l.id;
    g.name = l.title || [addrShort(l), l.kind].filter(function (x) { return x && x !== '—'; }).join(' ');
    g.region = String(l.addr || '').trim();
    g.kind = [l.kind, l.deal].filter(Boolean).join(' ');
    g.area = num(l.area) ? areaText(l) + (l.rooms && num(l.rooms) ? ' · 방 ' + l.rooms + (l.baths && num(l.baths) ? '·욕실 ' + l.baths : '') : '') : '';
    g.price = priceText(l);
    g.feature = featuresOf(l).join(', ');
    var ex = [];
    if (l.floor) ex.push((l.totalFloor ? l.floor + '/' + l.totalFloor : l.floor));
    if (l.direction) ex.push('방향 ' + l.direction);
    if (l.moveIn) ex.push('입주 ' + l.moveIn);
    if (l.parking) ex.push('주차 ' + l.parking);
    if (l.mgmtType && l.mgmtType !== '확인 필요' && l.mgmtType !== '없음') ex.push('관리비 ' + mgmtText(l));
    if (l.memo) ex.push(l.memo);
    g.extra = ex.join(', ');
  }

  function writeGeoFields() {
    var g = ensureV13().geo;
    BS_GEO_FIELDS.forEach(function (id) { var el = $(id); if (el) el.value = g[BS_GEO_KEYS[id]] || ''; });
  }
  function renderGeo() {
    if (!$('panel-geo')) return;
    ensureV13();
    var g = state.v13.geo;
    var autoInit = false;
    if (!g.built && !g.listingId && state.listings.length) { g.listingId = state.listings[0].id; geoFromListing(state.listings[0]); autoInit = true; }
    var sel = $('bsGeoListing');
    if (sel) {
      var opts = state.listings.length ? state.listings.map(function (l) { return '<option value="' + esc(l.id) + '">' + esc(l.title) + ' — ' + esc(priceText(l)) + '</option>'; }).join('') : '<option value="">등록 매물 없음 — 직접 입력</option>';
      sel.innerHTML = opts;
      if (g.listingId && listingById(g.listingId)) sel.value = g.listingId;
    }
    writeGeoFields();
    if (autoInit) { buildGeo(false); }
    renderGeoChecklist();
    if ($('bsGeoFaq')) $('bsGeoFaq').textContent = g.faq || '매물 정보를 채우고 [AI 노출(GEO) 문구 생성]을 누르면 AI 검색 엔진이 인용하기 좋은 Q&A 8개가 여기에 나옵니다.';
    if ($('bsGeoSummary')) $('bsGeoSummary').textContent = g.summary || '지역·역세권·특징을 한 문단과 항목으로 정리한 요약 블록이 여기에 나옵니다.';
    if ($('bsGeoBlog')) $('bsGeoBlog').textContent = g.blog || '질문형 제목 후보 3개와 메타 설명이 여기에 나옵니다.';
    if ($('bsGeoJsonld')) $('bsGeoJsonld').textContent = g.jsonld || 'FAQPage·RealEstateAgent 구조화 데이터(JSON-LD) 스니펫이 여기에 나옵니다.';
    if ($('bsGeoMeta')) $('bsGeoMeta').textContent = g.built ? ('마지막 생성 ' + (g.updatedAt || '').replace('T', ' ') + ' · 말투: 규칙 기반 사실 요약') : '';
  }
  function renderGeoChecklist() {
    var host = $('bsGeoChecklist'); if (!host) return;
    var g = ensureV13().geo;
    var done = 0;
    host.innerHTML = BS_GEO_CHECKS.map(function (c) {
      var on = !!g.checklist[c.id]; if (on) done++;
      return '<label class="bs-chk"><input type="checkbox" data-bs-geochk="' + c.id + '"' + (on ? ' checked' : '') + '><span>' + esc(c.t) + '</span></label>';
    }).join('');
    if ($('bsGeoChkCount')) $('bsGeoChkCount').textContent = done + '/' + BS_GEO_CHECKS.length;
  }
  function buildGeo(showToast) {
    var v = ensureV13(); var g = v.geo;
    BS_GEO_FIELDS.forEach(function (id) { var el = $(id); if (el) g[BS_GEO_KEYS[id]] = el.value || ''; });
    g.faq = geoFaqText();
    g.summary = geoSummaryText();
    g.blog = geoBlogText();
    g.jsonld = geoJsonLdText();
    g.built = true;
    g.updatedAt = bsNowLocal();
    saveState();
    if ($('bsGeoFaq')) $('bsGeoFaq').textContent = g.faq;
    if ($('bsGeoSummary')) $('bsGeoSummary').textContent = g.summary;
    if ($('bsGeoBlog')) $('bsGeoBlog').textContent = g.blog;
    if ($('bsGeoJsonld')) $('bsGeoJsonld').textContent = g.jsonld;
    if ($('bsGeoMeta')) $('bsGeoMeta').textContent = '마지막 생성 ' + g.updatedAt.replace('T', ' ') + ' · 규칙 기반 사실 요약';
    if (showToast) toast('AI 노출(GEO) 보강 문구를 만들었습니다 — 각 블록을 복사해 블로그·플레이스에 붙여넣으세요');
  }
  function renderV13() { ensureV13(); renderGeo(); }

  function bindV13() {
    if (!$('panel-geo')) return;
    ensureV13();
    BS_GEO_FIELDS.forEach(function (id) {
      var el = $(id); if (!el) return;
      el.addEventListener('input', function () { ensureV13().geo[BS_GEO_KEYS[id]] = el.value; saveState(); });
      el.addEventListener('change', function () { ensureV13().geo[BS_GEO_KEYS[id]] = el.value; saveState(); if (ensureV13().geo.built) buildGeo(false); });
    });
    if ($('bsGeoListing')) $('bsGeoListing').addEventListener('change', function () {
      var v = ensureV13(); v.geo.listingId = this.value; saveState();
      var l = listingById(this.value); if (l) { geoFromListing(l); writeGeoFields(); buildGeo(false); }
    });
    if ($('bsGeoLoad')) $('bsGeoLoad').addEventListener('click', function () {
      var l = listingById($('bsGeoListing') ? $('bsGeoListing').value : ''); if (!l) { toast('먼저 등록 매물을 선택하세요'); return; }
      geoFromListing(l); writeGeoFields(); buildGeo(false); toast('선택한 매물 정보로 채우고 GEO 문구를 생성했습니다');
    });
    if ($('bsGeoBuild')) $('bsGeoBuild').addEventListener('click', function () { buildGeo(true); });
    if ($('bsGeoCopyAll')) $('bsGeoCopyAll').addEventListener('click', function () {
      if (!ensureV13().geo.built) buildGeo(false);
      copyText(geoAllText(), 'GEO 보강 문구 전체를 복사했습니다');
    });
    if ($('bsGeoChecklist')) $('bsGeoChecklist').addEventListener('change', function (e) {
      var cb = e.target.closest ? e.target.closest('input[data-bs-geochk]') : null; if (!cb) return;
      var g = ensureV13().geo; var id = cb.getAttribute('data-bs-geochk');
      if (cb.checked) g.checklist[id] = true; else delete g.checklist[id];
      saveState(); renderGeoChecklist();
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.bs-geocopy') : null; if (!b) return;
      var g = ensureV13().geo;
      if (!g.built) buildGeo(false);
      var k = b.getAttribute('data-bs-geocopy');
      var map = { faq: g.faq, summary: g.summary, blog: g.blog, jsonld: g.jsonld };
      copyText(map[k] || g.faq || '', 'GEO 문구를 복사했습니다');
    });
  }

  /* ====================================================================== */
  /* v1.4 (45회차 · Postiz형) — 매물 다중 채널 7일·30일 발행 캘린더            */
  /* 실제 SNS 자동 게시 API 미연동 · 규칙 기반 초안 · 로컬 저장 전용            */
  /* ====================================================================== */
  var BS_CAL_CH = [
    { id: 'blog', name: '네이버 블로그', emoji: '📝', time: '09:00~11:00', types: ['매물 상세 정보 글', '지역·생활권 정보 글', 'Q&A 해설 글'], tag: '#부동산블로그' },
    { id: 'insta', name: '인스타 릴스·피드', emoji: '📸', time: '19:00~21:00', types: ['릴스 15~20초', '피드 카드뉴스', '스토리 질문'], tag: '#부동산' },
    { id: 'shorts', name: '유튜브 쇼츠', emoji: '▶️', time: '18:00~20:00', types: ['쇼츠 30초 투어', '포인트 3컷 쇼츠', 'FAQ 쇼츠'], tag: '#쇼츠' },
    { id: 'danggeun', name: '당근 부동산', emoji: '🥕', time: '08:00~10:00 / 20:00~22:00', types: ['동네 매물 소개 글', '질문 답변 글', '동네 부동산 정보'], tag: '#당근부동산' },
    { id: 'kakao', name: '카카오채널', emoji: '💬', time: '11:30~13:00', types: ['신규 매물 알림', '채널 소식', '상담 안내'], tag: '#카카오채널' },
    { id: 'threads', name: '스레드', emoji: '🧵', time: '12:00~13:00 / 21:00~22:00', types: ['한 줄 팁', '질문·투표', '짧은 소식'], tag: '#스레드' }
  ];
  var BS_CAL_DEFAULT_CH = ['blog', 'insta', 'shorts', 'danggeun'];
  function bsCalCh(id) { for (var i = 0; i < BS_CAL_CH.length; i++) if (BS_CAL_CH[i].id === id) return BS_CAL_CH[i]; return BS_CAL_CH[0]; }

  /* 20개 매물 홍보 각도 — ti: 0 매물·조건 소개 / 1 현장·후기 / 2 Q&A·안내 */
  var BS_CAL_ANGLES = [
    { k: 'intro', label: '매물 첫 소개', ti: 0,
      head: function (d) { return d.regionShort + ' ' + d.kind + ' — ' + d.name + (d.price ? ' · ' + d.price : ''); },
      pts: function (d) { return ['위치: ' + d.region, '가격: ' + (d.price || '상담 시 안내'), '면적·구조: ' + (d.area || '상세 확인')]; } },
    { k: 'points', label: '핵심 포인트 3가지', ti: 1,
      head: function (d) { return d.name + ' 핵심 포인트 3가지'; },
      pts: function (d) { var p = (d.points || []).slice(0, 3); if (!p.length) p = ['채광·구조', '주차·편의', '입지·생활권']; return p.map(function (x, i) { return (i + 1) + ') ' + x; }); } },
    { k: 'price', label: '가격·조건 정리', ti: 0,
      head: function (d) { return d.name + ' 가격·조건 정리'; },
      pts: function (d) { return ['거래형태: ' + d.kind, '가격: ' + (d.price || '상담 시 안내'), '관리비 등 추가 비용: ' + (d.mgmt || '확인 필요')]; } },
    { k: 'area', label: '면적·구조 안내', ti: 1,
      head: function (d) { return d.name + ', 면적·구조 한눈에'; },
      pts: function (d) { return ['면적: ' + (d.area || '상세 확인'), '층·방향: ' + [d.floor, d.direction ? d.direction + ' (거실 기준)' : ''].filter(Boolean).join(' · ') || '확인 필요', '구조: ' + (d.rooms || '상세 확인')]; } },
    { k: 'location', label: '위치·생활권', ti: 2,
      head: function (d) { return d.regionShort + ' — ' + d.name + ' 위치·생활권'; },
      pts: function (d) { return ['주소: ' + d.region, '층·방향: ' + ([d.floor, d.direction].filter(Boolean).join(' · ') || '상세 확인'), '주변 학교·상권·교통은 지도와 현장에서 확인하세요.']; } },
    { k: 'qa', label: '자주 묻는 질문', ti: 2,
      head: function (d) { return 'Q. ' + d.name + ' 관리비·입주·주차는?'; },
      pts: function (d) { return ['관리비: ' + (d.mgmt || '문의로 안내'), '입주 가능: ' + (d.moveIn || '문의로 안내'), '주차: ' + (d.parking || '문의로 안내')]; } },
    { k: 'checklist', label: '계약 전 체크리스트', ti: 2,
      head: function (d) { return (d.deal || '거래') + ' 전 꼭 확인할 5가지'; },
      pts: function () { return ['① 등기부등본·건축물대장 확인', '② 소유자 일치·근저당 등 권리관계', '③ 관리비 체납·실제 상태 점검', '④ 중개대상물 확인·설명서 서명', '⑤ 특약·잔금 일정 서면 확인']; } },
    { k: 'compare', label: '고르는 기준', ti: 1,
      head: function (d) { return d.regionShort + ' ' + d.kind + ' 고르는 기준 3가지'; },
      pts: function (d) { return ['1) 가격만 보지 말고 면적·층·방향을 함께 비교', '2) 관리비·주차·입주일 같은 조건도 확인', '3) 이 매물: ' + (d.price || '상담 안내') + ' · ' + (d.area || '면적 확인')]; } },
    { k: 'visit', label: '임장·방문 상담', ti: 1,
      head: function (d) { return d.name + ' 임장·방문 상담 안내'; },
      pts: function (d) { return ['보고 싶은 시간을 알려 주시면 일정을 잡아 드립니다.', '현장에서 확인할 점: ' + ((d.points || [])[0] || '채광·소음·수압'), '문의: ' + d.officeShort]; } },
    { k: 'detail', label: '현장 디테일', ti: 1,
      head: function (d) { return d.name + ' 현장 디테일 — ' + (d.direction || '채광') + '·' + (d.floor || '층') + ' 정보'; },
      pts: function (d) { return ['방향: ' + (d.direction || '확인 필요') + ' (거실 기준)', '층: ' + (d.floor || '확인 필요'), '특징: ' + (d.feature || '현장 확인')]; } },
    { k: 'market', label: '지역 시장 정보', ti: 2,
      head: function (d) { return d.regionShort + ' ' + (d.deal || '부동산') + ' 시장 한 줄 정리'; },
      pts: function (d) { return ['실거래가·시세는 국토교통부 실거래가 공개시스템과 현장 확인이 기준입니다.', '이 매물 가격: ' + (d.price || '상담 시 안내'), '대출·세금은 개인 조건에 따라 달라집니다 — 상담으로 안내드립니다.']; } },
    { k: 'office', label: '중개사무소 소개', ti: 1,
      head: function (d) { return (d.office.name || '공인중개사사무소') + ' — 믿고 맡기는 이유'; },
      pts: function (d) { return ['상호: ' + (d.office.name || '—') + ' · 등록번호: ' + (d.office.regNo || '—'), '개업공인중개사: ' + (d.office.rep || '—'), '소재지: ' + (d.office.addr || '—') + ' · 연락처: ' + (d.office.tel || '—')]; } },
    { k: 'movein', label: '입주 시기 안내', ti: 2,
      head: function (d) { return d.name + ' 입주 가능 시기 안내'; },
      pts: function (d) { return ['입주 가능: ' + (d.moveIn || '문의로 확인하세요'), '일정은 계약 조건에 따라 조율될 수 있습니다.', '문의: ' + d.officeShort]; } },
    { k: 'parking', label: '주차·편의시설', ti: 2,
      head: function (d) { return d.name + ' 주차·편의시설'; },
      pts: function (d) { return ['주차: ' + (d.parking || '문의로 확인하세요'), '편의시설·주변 정보는 현장에서 확인하세요.', '문의: ' + d.officeShort]; } },
    { k: 'mgmt', label: '관리비 안내', ti: 2,
      head: function (d) { return d.name + ' 관리비 안내'; },
      pts: function (d) { return ['관리비: ' + (d.mgmt || '문의로 확인하세요'), '관리비 항목은 건물 관리 규정에 따라 달라질 수 있습니다.', '문의: ' + d.officeShort]; } },
    { k: 'process', label: '상담 진행 과정', ti: 1,
      head: function (d) { return d.name + ' 상담 진행 과정'; },
      pts: function (d) { return ['① 조건 상담 → ② 현장 임장 → ③ 계약 조건 확인 → ④ 계약·잔금', '현장에서 바로 확인할 수 있도록 준비해 두었습니다.', '문의: ' + d.officeShort]; } },
    { k: 'beginner', label: '초보 가이드', ti: 2,
      head: function (d) { return (d.deal || '집') + '이 처음이라면 이 순서로'; },
      pts: function (d) { return ['① 예산·대출 한도 확인', '② 지역·조건 정리 → ③ 현장 확인 → ④ 등기·대장 확인', '처음이어도 하나씩 같이 확인해 드립니다. 문의: ' + d.officeShort]; } },
    { k: 'available', label: '문의 가능 매물 안내', ti: 0,
      head: function (d) { return '지금 문의 가능한 ' + d.name; },
      pts: function (d) { return ['거래형태: ' + d.kind, '가격: ' + (d.price || '상담 시 안내'), '조건이 궁금하면 문의 주세요 — ' + d.officeShort]; } },
    { k: 'memo', label: '추가 정보 메모', ti: 2,
      head: function (d) { return d.name + ' 추가 정보 메모'; },
      pts: function (d) { return ['메모: ' + (d.memo || '현장에서 추가 안내드려요.'), '특징: ' + (d.feature || '현장 확인'), '문의: ' + d.officeShort]; } },
    { k: 'question', label: '질문 던지기', ti: 2,
      head: function (d) { return d.regionShort + ' ' + d.kind + ', 궁금한 점 있으신가요?'; },
      pts: function (d) { return [d.name + '에 대해 궁금한 점을 댓글로 남겨 주세요.', '가격·관리비·입주일 무엇이든 확인해 드립니다.', '문의: ' + d.officeShort]; } }
  ];

  function bsDefaultV14() {
    return { cal: { listingId: '', period: 7, start: '', channels: BS_CAL_DEFAULT_CH.slice(), built: false, updatedAt: '', items: [] } };
  }
  function ensureV14() {
    if (!state.v14 || typeof state.v14 !== 'object') state.v14 = bsDefaultV14();
    if (!state.v14.cal || typeof state.v14.cal !== 'object') state.v14.cal = bsDefaultV14().cal;
    var c = state.v14.cal;
    if (!Array.isArray(c.items)) c.items = [];
    if (!Array.isArray(c.channels) || !c.channels.length) c.channels = BS_CAL_DEFAULT_CH.slice();
    if (c.period !== 30) c.period = 7;
    return state.v14;
  }
  function bsCalListing() {
    var c = ensureV14().cal;
    var l = c.listingId ? listingById(c.listingId) : null;
    if (!l && state.listings.length) l = state.listings[0];
    return l;
  }
  function bsCalCtx() {
    var l = bsCalListing() || {};
    var o = state.office || {};
    var pts = l.id ? featuresOf(l) : [];
    var floor = l.floor ? (l.totalFloor ? l.floor + '/' + l.totalFloor + '층' : l.floor + '층') : '';
    var rooms = [l.rooms ? '방 ' + l.rooms : '', l.baths ? '욕실 ' + l.baths : ''].filter(Boolean).join(' · ');
    var name = l.title || ([l.addr, l.kind].filter(Boolean).join(' ') || '해당 매물');
    var region = String(l.addr || '').trim() || '지역 미입력';
    var kind = [l.kind, l.deal].filter(Boolean).join(' ') || '매물';
    var officeShort = (o.name || '중개사무소') + (o.tel ? ' ' + o.tel : '');
    var regionShort = String(region).split(/[\s,]+/).filter(function (x) { return x && !/[0-9]/.test(x); }).slice(0, 3).join(' ') || String(region).slice(0, 16);
    return {
      id: l.id || '', name: name, region: region, regionShort: regionShort, kind: kind, deal: l.deal || '', area: l.id && num(l.area) ? areaText(l) : '',
      price: l.id ? priceText(l) : '', feature: pts.join(', '), points: pts, floor: floor, direction: l.direction || '',
      moveIn: l.moveIn || '', parking: l.parking || '', mgmt: l.id ? mgmtText(l) : '', rooms: rooms, memo: String(l.memo || '').trim(),
      office: o, officeShort: officeShort, today: todayStr(),
      cta: '방문 전 ' + (o.name || '중개사무소') + (o.tel ? ' ' + o.tel : '') + '에 문의해 주세요'
    };
  }

  function bsCalCap(ch, a, d) {
    var head = a.head(d), pts = a.pts(d), b = pts.map(function (p) { return '· ' + p; }).join('\n');
    var legal = ['■ 중개사무소 정보 (표시·광고 명시사항)', '- 상호: ' + (d.office.name || '—') + (d.office.regNo ? ' · 등록번호: ' + d.office.regNo : ''), '- 개업공인중개사: ' + (d.office.rep || '—'), '- 소재지: ' + (d.office.addr || '—'), '- 연락처: ' + (d.office.tel || '—')].join('\n');
    switch (ch.id) {
      case 'blog': return head + '\n\n' + pts.join(' ') + '\n\n' + d.cta + '.\n기준일 ' + d.today + ' · 매물 상태·가격은 변경될 수 있습니다.\n\n' + legal;
      case 'insta': return head + '\n\n' + b + '\n\n📌 ' + d.cta + '\n' + (d.office.name || '') + (d.office.tel ? ' · ' + d.office.tel : '');
      case 'shorts': return '제목: 「' + head + '」\n0~3초 훅: ' + pts[0] + '\n본문 컷: ' + (pts[1] || '') + '\n엔딩: ' + d.cta + '\n고지: ' + (d.office.name || '중개사무소') + (d.office.regNo ? ' 등록번호 ' + d.office.regNo : '') + ' · 표시광고 명시사항 표시';
      case 'danggeun': return '[' + d.regionShort + ']\n' + head + '\n' + pts.join('\n') + '\n' + d.cta + '\n※ 개업공인중개사 등록사무소에서 올리는 매물 정보입니다. ' + (d.office.name || '') + (d.office.tel ? ' · ' + d.office.tel : '');
      case 'kakao': return '[ ' + (d.office.name || '중개사무소') + ' ] ' + head + '\n' + pts.join('\n') + '\n▶ ' + d.cta;
      case 'threads': return head + '\n' + pts[0] + '\n' + d.cta;
      default: return head + '\n' + b + '\n' + d.cta;
    }
  }
  function bsCalTags(ch, d) {
    var t = [];
    function add(x) { var k = String(x || '').replace(/[^\w가-힣]/g, ''); if (k.length >= 2) { var tag = '#' + k; if (t.indexOf(tag) === -1) t.push(tag); } }
    (String(d.region).match(/[가-힣A-Za-z0-9]+/g) || []).forEach(add);
    (String(d.name).match(/[가-힣A-Za-z0-9]+/g) || []).forEach(function (w) { if (t.length < 6) add(w); });
    (String(d.kind).match(/[가-힣A-Za-z0-9]+/g) || []).forEach(add);
    if (d.deal) add(d.deal);
    add('부동산');
    add(ch.tag);
    return t.slice(0, 8).join(' ');
  }
  var BS_CAL_RISK = /(최고|최상|최저|최강|보장|확정|100%|무조건|유일|절대|대박|급매|손해\s*없|전국\s*1등|1위)/;
  function bsCalGuard(hook, caption, d) {
    var hit = BS_CAL_RISK.exec(String(hook || '') + ' ' + String(caption || ''));
    var officeOk = !!(d.office && d.office.name && (d.office.tel || d.office.regNo));
    return { risk: hit ? hit[1] : '', office: officeOk };
  }
  function bsCalItemText(it) {
    return '[' + it.date + ' (' + it.dow + ') · ' + it.chName + ' · ' + it.type + ']\n' + it.hook + '\n\n' + it.caption + '\n\n' + it.tags + '\n⏰ 권장 시간대: ' + it.time;
  }
  function bsCalAllText() {
    var items = ensureV14().cal.items || [];
    if (!items.length) return '';
    var d = bsCalCtx();
    var L = ['■ 매물 다중 채널 발행 캘린더 (' + items.length + '일) — ' + d.name + ' · 기준일 ' + (state.v14.cal.updatedAt || '')];
    L.push('※ 실제 SNS 자동 게시 API 미연동 — 복사해서 채널별 예약 게시로 활용하세요.');
    items.forEach(function (it, i) { L.push(''); L.push((i + 1) + '. ' + bsCalItemText(it) + '\n   상태: ' + bsCalStatusLabel(it.status) + (it.guard && it.guard.risk ? '\n   ⚠ 과장·허위 주의 표현: ' + it.guard.risk : '')); });
    return L.join('\n');
  }
  function bsCalCsvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function bsCalCsvText() {
    var items = ensureV14().cal.items || [];
    var head = ['번호', '날짜', '요일', '채널', '콘텐츠 유형', '훅 제목', '캡션 세트', '해시태그', '권장 시간대', '상태', '표시광고 점검', '구분'];
    var rows = [head.map(bsCalCsvCell).join(',')];
    items.forEach(function (it, i) {
      var g = it.guard || {};
      rows.push([i + 1, it.date, it.dow, it.chName, it.type, it.hook, it.caption, it.tags, it.time, bsCalStatusLabel(it.status), (g.risk ? '주의표현:' + g.risk : '이상없음') + (g.office ? ' · 명시사항포함' : ' · 명시사항 누락'), it.angle].map(bsCalCsvCell).join(','));
    });
    return '\uFEFF' + rows.join('\r\n');
  }
  var BS_CAL_STATUS = [{ k: 'todo', label: '작성전' }, { k: 'queue', label: '예약대기' }, { k: 'done', label: '게시완료' }];
  function bsCalStatusLabel(k) { for (var i = 0; i < BS_CAL_STATUS.length; i++) if (BS_CAL_STATUS[i].k === k) return BS_CAL_STATUS[i].label; return '작성전'; }
  function bsEl(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function buildCal(showToast) {
    var v = ensureV14(); var c = v.cal;
    if (!state.listings.length) { toast('먼저 「매물 등록」에서 매물을 1건 등록하세요'); return; }
    var l = bsCalListing();
    if (l && c.listingId !== l.id) c.listingId = l.id;
    var chs = BS_CAL_CH.filter(function (x) { return c.channels.indexOf(x.id) !== -1; });
    if (!chs.length) { toast('채널을 하나 이상 골라 주세요'); return; }
    var d = bsCalCtx();
    var start = parseD(c.start) || (function () { var t = new Date(); t.setHours(12, 0, 0, 0); return t; })();
    var prev = {}; (c.items || []).forEach(function (it) { if (it && it.id) prev[it.id] = it.status; });
    var items = [];
    for (var i = 0; i < c.period; i++) {
      var dt = new Date(start.getTime()); dt.setDate(dt.getDate() + i);
      var ch = chs[i % chs.length];
      var angIdx = (i + Math.floor(i / BS_CAL_ANGLES.length) * 3) % BS_CAL_ANGLES.length;
      var a = BS_CAL_ANGLES[angIdx];
      var ds = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
      var hook = a.head(d), cap = bsCalCap(ch, a, d);
      var id = ds + '|' + ch.id + '|' + a.k;
      items.push({
        id: id, date: ds, dow: ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()], chId: ch.id, chName: ch.name, chEmoji: ch.emoji,
        type: ch.types[a.ti % ch.types.length], angle: a.label, hook: hook, caption: cap, tags: bsCalTags(ch, d), time: ch.time,
        guard: bsCalGuard(hook, cap, d), status: (prev[id] === 'queue' || prev[id] === 'done') ? prev[id] : 'todo'
      });
    }
    c.items = items; c.built = true; c.updatedAt = bsNowLocal();
    saveState();
    renderCalList(); updateCalKpis();
    if (showToast) toast(c.period + '일 · ' + items.length + '건 발행 캘린더를 만들었습니다 — 상태는 내 기기에만 저장됩니다');
  }

  function updateCalKpis() {
    var c = ensureV14().cal; var items = c.items || [];
    var cnt = { todo: 0, queue: 0, done: 0 }; var days = {};
    items.forEach(function (it) { cnt[it.status] = (cnt[it.status] || 0) + 1; days[it.date] = 1; });
    var host = $('bsCalKpis');
    if (host) {
      host.innerHTML = '';
      [['전체 일정', items.length, ''], ['작성전', cnt.todo || 0, 't'], ['예약대기', cnt.queue || 0, 'q'], ['게시완료', cnt.done || 0, 'd']].forEach(function (row) {
        var b = bsEl('div', 'bs-cal-kpi' + (row[2] ? ' ' + row[2] : '')); b.appendChild(bsEl('span', '', row[0])); b.appendChild(bsEl('b', '', String(row[1]))); host.appendChild(b);
      });
    }
    var dc = Object.keys(days).length;
    if ($('bsCalCount')) $('bsCalCount').textContent = dc + '일 · ' + items.length + '건';
    if ($('bsCalPrintHead')) { var d = bsCalCtx(); $('bsCalPrintHead').textContent = '중개홍보 1번지 · 매물 발행 캘린더 (' + dc + '일 · ' + items.length + '건) — ' + d.name + ' · ' + d.region; }
    if ($('bsCalMeta')) $('bsCalMeta').textContent = c.built ? ('마지막 생성 ' + String(c.updatedAt || '').replace('T', ' ') + ' · 자동 게시 API 미연동') : '';
  }

  function renderCalList() {
    var c = ensureV14().cal; var host = $('bsCalList'); if (!host) return;
    host.innerHTML = '';
    var items = c.items || [];
    if (!items.length) {
      host.appendChild(bsEl('div', 'bs-out', '매물을 고르고 [발행 캘린더 만들기]를 누르면 날짜별 채널·콘텐츠 유형·훅 제목·채널 맞춤 캡션·해시태그·권장 시간대·표시광고 점검이 여기에 나옵니다.'));
      return;
    }
    items.forEach(function (it, i) {
      var card = bsEl('article', 'bs-cal-item' + (it.status === 'done' ? ' is-done' : it.status === 'queue' ? ' is-queue' : ''));
      card.setAttribute('data-bs-calcard', String(i));
      var h = bsEl('div', 'bs-cal-head');
      h.appendChild(bsEl('span', 'bs-cal-date', it.date.slice(5, 7) + '.' + it.date.slice(8, 10)));
      h.appendChild(bsEl('span', 'bs-cal-dow' + (it.dow === '일' ? ' sun' : it.dow === '토' ? ' sat' : ''), it.dow));
      h.appendChild(bsEl('span', 'bs-cal-chb', it.chEmoji + ' ' + it.chName));
      h.appendChild(bsEl('span', 'bs-cal-type', it.type));
      h.appendChild(bsEl('span', 'bs-cal-time', '⏰ ' + it.time));
      card.appendChild(h);
      card.appendChild(bsEl('div', 'bs-cal-hook', it.hook));
      card.appendChild(bsEl('pre', 'bs-cal-cap', it.caption));
      card.appendChild(bsEl('div', 'bs-cal-tags', it.tags));
      var g = it.guard || {}; var gd = bsEl('div', 'bs-cal-guard');
      gd.appendChild(bsEl('span', 'bs-cal-badge' + (g.risk ? ' warn' : ''), g.risk ? ('⚠ 과장·허위 주의 표현: ' + g.risk + ' — 게시 전 수정') : '✓ 과장·허위 표현 없음'));
      gd.appendChild(bsEl('span', 'bs-cal-badge' + (g.office ? ' info' : ' warn'), g.office ? '✓ 명시사항(상호·등록번호·연락처) 포함' : '⚠ 중개사무소 정보 미입력 — 매물 등록에서 상호·연락처·등록번호를 확인하세요'));
      gd.appendChild(bsEl('span', 'bs-cal-badge info', '방향은 거실 기준 · 확인된 사실만'));
      card.appendChild(gd);
      var f = bsEl('div', 'bs-cal-foot');
      var sel = document.createElement('select'); sel.className = 'bs-cal-sel'; sel.setAttribute('data-bs-calst', String(i)); sel.setAttribute('data-st', it.status);
      sel.setAttribute('aria-label', it.date + ' ' + it.chName + ' 상태');
      BS_CAL_STATUS.forEach(function (s) { var op = document.createElement('option'); op.value = s.k; op.textContent = s.label; if (s.k === it.status) op.selected = true; sel.appendChild(op); });
      f.appendChild(sel);
      var btn = bsEl('button', 'btn btn-soft btn-sm', '📋 캡션 세트 복사'); btn.type = 'button'; btn.setAttribute('data-bs-calcopy', String(i));
      f.appendChild(btn);
      f.appendChild(bsEl('span', 'bs-cal-angle', it.angle));
      card.appendChild(f);
      host.appendChild(card);
    });
  }

  function renderCalChannels() {
    var host = $('bsCalChannels'); if (!host) return;
    var c = ensureV14().cal; host.innerHTML = '';
    BS_CAL_CH.forEach(function (x) {
      var on = c.channels.indexOf(x.id) !== -1;
      var lab = document.createElement('label'); lab.className = 'bs-cal-ch' + (on ? ' on' : '');
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.value = x.id; cb.checked = on; cb.setAttribute('data-bs-calch', x.id);
      lab.appendChild(cb); lab.appendChild(document.createTextNode(x.emoji + ' ' + x.name));
      host.appendChild(lab);
    });
  }
  function renderCalPeriodBtns() {
    var c = ensureV14().cal;
    qsa('#bsCalPeriod [data-bs-period]').forEach(function (b) {
      var on = Number(b.getAttribute('data-bs-period')) === c.period;
      b.classList.toggle('btn-primary', on); b.classList.toggle('btn-ghost', !on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function renderCalListingSelect() {
    var c = ensureV14().cal; var sel = $('bsCalListing'); if (!sel) return;
    sel.innerHTML = state.listings.length ? state.listings.map(function (l) { return '<option value="' + esc(l.id) + '">' + esc(l.title) + ' — ' + esc(priceText(l)) + '</option>'; }).join('') : '<option value="">등록 매물 없음 — 먼저 매물을 등록하세요</option>';
    if (c.listingId && listingById(c.listingId)) sel.value = c.listingId;
    else if (state.listings.length) { c.listingId = state.listings[0].id; sel.value = c.listingId; }
    var d = bsCalCtx();
    if ($('bsCalListingSummary')) $('bsCalListingSummary').textContent = state.listings.length ? ('선택 매물: ' + d.name + ' · ' + d.region + ' · ' + d.kind + (d.price ? ' · ' + d.price : '') + ' · 주소·특징·중개사무소 정보를 그대로 사용합니다.') : '등록된 매물이 없습니다. 「매물 등록」에서 매물을 먼저 1건 등록해 주세요.';
  }
  function renderV14() {
    if (!$('panel-calendar')) return;
    var c = ensureV14().cal;
    if (!c.start) { var t = new Date(); c.start = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
    renderCalListingSelect();
    if ($('bsCalStart')) $('bsCalStart').value = c.start;
    renderCalPeriodBtns();
    renderCalChannels();
    renderCalList();
    updateCalKpis();
  }
  function bindV14() {
    if (!$('panel-calendar')) return;
    ensureV14();
    if ($('bsCalListing')) $('bsCalListing').addEventListener('change', function () {
      var c = ensureV14().cal; c.listingId = this.value; saveState(); renderCalListingSelect();
      if (c.built) { buildCal(false); toast('매물을 바꿔 캘린더를 다시 만들었습니다'); }
    });
    if ($('bsCalStart')) $('bsCalStart').addEventListener('change', function () { ensureV14().cal.start = this.value; saveState(); if (ensureV14().cal.built) buildCal(false); });
    qsa('#bsCalPeriod [data-bs-period]').forEach(function (b) {
      b.addEventListener('click', function () { ensureV14().cal.period = Number(b.getAttribute('data-bs-period')) === 30 ? 30 : 7; saveState(); renderCalPeriodBtns(); if (ensureV14().cal.built) buildCal(false); });
    });
    if ($('bsCalChannels')) $('bsCalChannels').addEventListener('change', function (ev) {
      var cb = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-bs-calch') ? ev.target : null; if (!cb) return;
      var c = ensureV14().cal; var id = cb.getAttribute('data-bs-calch'); var i = c.channels.indexOf(id);
      if (cb.checked && i === -1) c.channels.push(id);
      if (!cb.checked && i !== -1) c.channels.splice(i, 1);
      saveState(); renderCalChannels();
    });
    if ($('bsCalBuild')) $('bsCalBuild').addEventListener('click', function () { buildCal(true); });
    if ($('bsCalCopyAll')) $('bsCalCopyAll').addEventListener('click', function () { var t = bsCalAllText(); if (!t) { toast('먼저 발행 캘린더를 만들어 주세요'); return; } copyText(t, '발행 캘린더 전체를 복사했습니다'); });
    if ($('bsCalCsv')) $('bsCalCsv').addEventListener('click', function () { if (!ensureV14().cal.items.length) { toast('먼저 발행 캘린더를 만들어 주세요'); return; } download('broker-publish-calendar-' + ensureV14().cal.period + 'd.csv', bsCalCsvText(), 'text/csv;charset=utf-8'); toast('CSV 파일을 내려받았습니다'); });
    if ($('bsCalTxt')) $('bsCalTxt').addEventListener('click', function () { var t = bsCalAllText(); if (!t) { toast('먼저 발행 캘린더를 만들어 주세요'); return; } download('broker-publish-calendar-' + ensureV14().cal.period + 'd.txt', t, 'text/plain;charset=utf-8'); toast('텍스트 파일을 내려받았습니다'); });
    if ($('bsCalPrint')) $('bsCalPrint').addEventListener('click', function () { if (!ensureV14().cal.items.length) { toast('먼저 발행 캘린더를 만들어 주세요'); return; } document.body.classList.add('printing-cal'); try { window.print(); } catch (e) {} setTimeout(function () { document.body.classList.remove('printing-cal'); }, 800); });
    window.addEventListener('afterprint', function () { document.body.classList.remove('printing-cal'); });
    document.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      var st = t.getAttribute('data-bs-calst'); if (st === null) return;
      var i = Number(st); var items = ensureV14().cal.items; if (!items[i]) return;
      items[i].status = (t.value === 'queue' || t.value === 'done') ? t.value : 'todo';
      t.setAttribute('data-st', items[i].status);
      var card = t.closest ? t.closest('.bs-cal-item') : null;
      if (card) { card.classList.toggle('is-done', items[i].status === 'done'); card.classList.toggle('is-queue', items[i].status === 'queue'); }
      saveState(); updateCalKpis();
    });
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-bs-calcopy]') : null; if (!b) return;
      var i = Number(b.getAttribute('data-bs-calcopy')); var it = ensureV14().cal.items[i]; if (!it) return;
      copyText(bsCalItemText(it), '캡션 세트를 복사했습니다 — 채널에 붙여넣으세요');
    });
  }

  /* ============================================================
     v1.5 (47회차 · CaptureFlow형) — 메모·통화 요약 → 매물 홍보 팩 변환
     · 현장 임장 메모·집주인 통화 요약 → 구조화 매물 요약
     · 블로그 / 당근 / 릴스 대본 / 카드뉴스 4종 변환
     · scanText() 표시광고 유의 표현 자동 경고 연동
     · 저장: state.v15.mp (로컬 저장) · 외부 AI·음성인식·링크 크롤링 API 미연동
     ============================================================ */
  function bsDefaultV15() {
    return { mp: { src: '', kind: '', deal: '', built: false, updatedAt: '', summary: null, outputs: null, warn: null } };
  }
  function ensureV15() {
    if (!state.v15 || typeof state.v15 !== 'object') state.v15 = bsDefaultV15();
    if (!state.v15.mp || typeof state.v15.mp !== 'object') state.v15.mp = bsDefaultV15().mp;
    return state.v15;
  }

  var BS_MP_KINDS = ['아파트', '오피스텔', '원룸', '투룸', '쓰리룸', '빌라', '주택', '상가주택', '상가', '사무실', '토지', '공장', '창고', '고시원', '원룸텔'];
  var BS_MP_FEATURES = ['남동향', '남서향', '북동향', '북서향', '남향', '북향', '동향', '서향', '채광', '리모델링', '올수리', '신축', '준신축', '역세권', '초역세권', '학군', '초등학교', '중학교', '고등학교', '조용', '테라스', '마당', '엘리베이터', '주차', '확장', '오션뷰', '바다', '공원', '시장', '병원', '버스', '관리비', '즉시입주', '풀옵션', '에어컨', '인덕션', '붙박이장', '신발장', 'CCTV', '경비', '로얄층', '탑층', '복층', '판상형', '타워형', '도시가스', '대출', '반려동물', '주방', '수압', '방음', '주전자', '현관', '베란다', '발코니'];

  function mpTxt(s) { return String(s == null ? '' : s).replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim(); }
  function mpNum(txt) {
    var s = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!s) return 0;
    var m = s.match(/([\d,]+(?:\.\d+)?)\s*억/);
    if (m) {
      var man = num(m[1]) * 10000;
      var rest = s.slice(m.index + m[0].length);
      var m2 = rest.match(/([\d,]+(?:\.\d+)?)\s*(천만|천|만)/);
      if (m2) { var v = num(m2[1]); man += (m2[2] === '만') ? v : v * 1000; }
      return man;
    }
    m = s.match(/([\d,]+(?:\.\d+)?)\s*만/);
    if (m) return num(m[1]);
    m = s.match(/([\d,]+(?:\.\d+)?)\s*원/);
    if (m) return num(m[1]) / 10000;
    m = s.match(/([\d,]+(?:\.\d+)?)/);
    if (m) return num(m[1]);
    return 0;
  }
  function mpWon(man) {
    man = Math.round(num(man)); if (man <= 0) return '';
    if (man >= 10000) { var e = Math.floor(man / 10000), r = man % 10000; return e + '억' + (r ? ' ' + fmt(r) + '만' : '') + '원'; }
    return fmt(man) + '만원';
  }

  function mpExtract(src, kindSel, dealSel) {
    var raw = String(src || '').replace(/\r/g, '');
    var t = ' ' + raw.replace(/\n+/g, ' \n ').replace(/[ \t]+/g, ' ') + ' ';
    var R = { deal: dealSel || '', kind: kindSel || '', sale: 0, deposit: 0, monthly: 0, jeonse: 0, priceLine: '', area: '', floor: '', rooms: '', baths: '', direction: '', parking: '', moveIn: '', mgmt: '', approval: '', address: '', features: [], extra: [], office: state.office || {} };
    var m, i;
    if (!R.deal) {
      if (/월세/.test(t)) R.deal = '월세';
      else if (/전세/.test(t)) R.deal = '전세';
      else if (/매매|매가|분양/.test(t)) R.deal = '매매';
      else if (/임대/.test(t)) R.deal = '임대';
    }
    if (!R.kind) { for (i = 0; i < BS_MP_KINDS.length; i++) { if (t.indexOf(BS_MP_KINDS[i]) !== -1) { R.kind = BS_MP_KINDS[i]; break; } } }
    var AMT = '([0-9][0-9,\\.]*(?:\\s*(?:억|만|천)\\s*(?:원)?)?(?:\\s*[0-9][0-9,\\.]*\\s*(?:만|천)\\s*(?:원)?)?)';
    if ((m = t.match(new RegExp('(?:매매가|매매|매가|분양가)\\s*[:：]?\\s*' + AMT)))) R.sale = mpNum(m[1]);
    if ((m = t.match(new RegExp('(?:전세(?:가|금)?)\\s*[:：]?\\s*' + AMT)))) R.jeonse = mpNum(m[1]);
    if ((m = t.match(new RegExp('(?:보증금|보증)\\s*[:：]?\\s*' + AMT)))) R.deposit = mpNum(m[1]);
    if ((m = t.match(new RegExp('(?:월세|월\\s*차임)\\s*[:：]?\\s*([0-9][0-9,\\.]*(?:\\s*(?:만|천)\\s*(?:원)?)?)')))) R.monthly = mpNum(m[1]);
    if (!R.monthly && (m = t.match(/[ \n]월\s*([0-9][0-9,]*(?:\s*(?:만|천)\s*원?)?)/))) R.monthly = mpNum(m[1]);
    if (!R.monthly && !R.deposit && (m = t.match(/[ \n](\d[\d,]*)\s*\/\s*(?:월\s*)?(\d[\d,]*)\s*(?:만|원)?[ \n]/))) { R.deposit = num(m[1]); R.monthly = num(m[2]); if (!R.deal) R.deal = '월세'; }
    /* 가격 표시 */
    if (R.deal === '매매') R.priceLine = R.sale ? mpWon(R.sale) : '확인 필요';
    else if (R.deal === '전세') R.priceLine = R.jeonse ? mpWon(R.jeonse) : '확인 필요';
    else if (R.deal === '월세') R.priceLine = '보증금 ' + (R.deposit ? mpWon(R.deposit) : '확인 필요') + ' / 월세 ' + (R.monthly ? mpWon(R.monthly) : '확인 필요');
    else {
      var pp = [];
      if (R.sale) pp.push('매매 ' + mpWon(R.sale));
      if (R.jeonse) pp.push('전세 ' + mpWon(R.jeonse));
      if (R.deposit || R.monthly) pp.push('보증금 ' + (R.deposit ? mpWon(R.deposit) : '확인 필요') + ' / 월세 ' + (R.monthly ? mpWon(R.monthly) : '확인 필요'));
      R.priceLine = pp.length ? pp.join(' · ') : '확인 필요';
    }
    /* 면적 */
    var m2 = t.match(/(\d+(?:\.\d+)?)\s*(?:㎡|m2|m²|제곱미터)/);
    var mp = t.match(/(\d+(?:\.\d+)?)\s*평/);
    var sq = m2 ? num(m2[1]) : (mp ? Math.round(num(mp[1]) * 3.3058 * 10) / 10 : 0);
    if (sq) {
      var py = mp ? mp[1] : String(Math.round(sq / 3.3058 * 10) / 10);
      R.area = sq + '㎡(' + py + '평)';
    }
    /* 층 */
    if ((m = t.match(/(?:지하\s*\d+\s*층|\d+\s*층\s*(?:\/\s*\d+\s*층)?|고층|중층|저층|최상층|탑층|로얄층)/))) R.floor = mpTxt(m[0]);
    /* 방·욕실 */
    if ((m = t.match(/방\s*(\d+)\s*(?:개|룸)?/))) R.rooms = m[1];
    else if ((m = t.match(/(\d+)\s*(?:룸|베드)/))) R.rooms = m[1];
    if ((m = t.match(/욕실\s*(\d+)\s*(?:개)?/))) R.baths = m[1];
    else if ((m = t.match(/화장실\s*(\d+)\s*(?:개)?/))) R.baths = m[1];
    /* 방향 */
    if ((m = t.match(/(남동향|남서향|북동향|북서향|남향|북향|동향|서향)(?:\s*[^\n]{0,8}기준)?/))) {
      var dv = mpTxt(m[0]);
      R.direction = /기준/.test(dv) ? dv : dv + '(거실 기준)';
    }
    /* 주차 */
    if ((m = t.match(/주차\s*[:：]?\s*([^\n,，.。]{1,20})/))) R.parking = mpTxt(m[1]);
    else if (/주차\s*(가능|불가)/.test(t)) R.parking = (t.match(/주차\s*(가능|불가)/) || [])[1] || '';
    /* 입주 */
    if ((m = t.match(/(즉시\s*입주(?:\s*가능)?|즉시|입주\s*가능|입주\s*협의|입주\s*조율|\d{1,2}\s*월\s*입주|\d{4}[-.\/]\d{1,2}(?:[-.\/]\d{1,2})?\s*입주|입주\s*\d{1,2}\s*월)/))) R.moveIn = mpTxt(m[0]);
    /* 관리비 */
    if ((m = t.match(/관리비\s*[:：]?\s*([^\n,，.。]{1,24})/))) {
      var mg = mpTxt(m[1]);
      if (/(없음|포함|무료|별도)/.test(mg)) R.mgmt = mg;
      else { var mv = mpNum(mg); R.mgmt = mv ? mpWon(mv) : mg; }
    }
    /* 준공·사용승인 */
    if ((m = t.match(/(\d{4})\s*년?\s*(\d{1,2})?\s*월?\s*(?:준공|사용승인|승인)/))) R.approval = m[1] + '년' + (m[2] ? ' ' + m[2] + '월' : '') + ' 준공';
    /* 주소 */
    if ((m = t.match(/(?:[가-힣]{2,}(?:시|군|구)\s*)?[가-힣]{2,}(?:읍|면|동)\s*(?:[가-힣A-Za-z0-9]+(?:로|길)\s*)?\d+(?:-\d+)?(?:\s*,?\s*[^\n,，]{0,24}?(?:동\s*\d+\s*호|\d+동\s*\d+호))?/))) R.address = mpTxt(m[0]).replace(/\s+/g, ' ');
    if (!R.address && (m = t.match(/(?:[가-힣]{2,}\s+){1,3}[가-힣A-Za-z0-9]+(?:로|길)\s*\d+(?:-\d+)?(?:\s*,?\s*[^\n,，]{0,16}?\d+\s*호)?/))) { var ad1 = mpTxt(m[0]).replace(/\s+/g, ' '); if (ad1.length >= 8) R.address = ad1; }
    /* 특징 키워드 */
    BS_MP_FEATURES.forEach(function (f) { if (t.indexOf(f) !== -1 && R.features.indexOf(f) === -1) R.features.push(f); });
    /* 남은 현장 메모 문장 (가격·면적·층 등 구조화된 줄을 뺀 나머지) */
    raw.split(/\n|[.。!?]\s*/).forEach(function (line) {
      var c = mpTxt(line).replace(/^[\-•·*]\s*/, '');
      if (c.length < 8 || c.length > 90) return;
      if (/관리비|보증금|월세|매매|전세|㎡|평|층|주차|방\s*\d|욕실|준공|입주/.test(c) && c.length < 30) return;
      if (R.address && c.indexOf(R.address) !== -1) return;
      if (R.extra.indexOf(c) === -1 && R.extra.length < 3) R.extra.push(c);
    });
    return R;
  }

  function mpLegalBlock() {
    var o = state.office || {};
    return ['■ 중개사무소 정보 (표시·광고 명시사항)',
      '- 상호: ' + (o.name || '확인 필요') + (o.regNo ? ' · 등록번호: ' + o.regNo : ''),
      '- 개업공인중개사: ' + (o.rep || '확인 필요'),
      '- 소재지: ' + (o.addr || '확인 필요'),
      '- 연락처: ' + (o.tel || '확인 필요')].join('\n');
  }
  function mpOfficeShort() {
    var o = state.office || {};
    return (o.name || '중개사무소') + (o.tel ? ' ' + o.tel : '');
  }
  function mpSummaryRows(r) {
    var roomTxt = (r.rooms || r.baths) ? ('방 ' + (r.rooms || '?') + ' / 욕실 ' + (r.baths || '?')) : '확인 필요';
    return [
      ['거래 유형', r.deal || '확인 필요'],
      ['매물 유형', r.kind || '확인 필요'],
      ['가격', r.priceLine || '확인 필요'],
      ['소재지', r.address || '확인 필요'],
      ['면적', r.area || '확인 필요'],
      ['층수', r.floor || '확인 필요'],
      ['방·욕실', roomTxt],
      ['방향', r.direction || '확인 필요'],
      ['입주', r.moveIn || '확인 필요'],
      ['주차', r.parking || '확인 필요'],
      ['관리비', r.mgmt || '확인 필요'],
      ['준공', r.approval || '확인 필요'],
      ['특징', r.features.length ? r.features.slice(0, 8).join(', ') : '확인 필요']
    ];
  }
  function mpTitleOf(r) {
    return [r.kind || '매물', r.deal || '', r.priceLine && r.priceLine !== '확인 필요' ? r.priceLine : ''].filter(Boolean).join(' ');
  }
  function mpGenOutputs(r) {
    var rows = mpSummaryRows(r);
    var bullets = rows.map(function (x) { return '· ' + x[0] + ': ' + x[1]; }).join('\n');
    var title = mpTitleOf(r);
    var feat = r.features.filter(function (f) { return ['남동향', '남서향', '북동향', '북서향', '남향', '북향', '동향', '서향', '관리비', '즉시입주', '주차'].indexOf(f) === -1; }).slice(0, 5);
    var featLine = feat.length ? feat.join(', ') : '현장에서 직접 확인해 보세요';
    var extra = r.extra.length ? r.extra.join(' ') : '';
    var o = state.office || {};

    /* 1) 블로그 */
    var blog = [
      '제목 3안',
      '1) [' + (r.address ? r.address.split(/\s+/)[0] : '지역') + '] ' + title + ' — ' + (feat[0] || '매물 소개'),
      '2) ' + (r.kind || '매물') + ' ' + (r.deal || '') + ' ' + (r.priceLine !== '확인 필요' ? r.priceLine : '') + ' | ' + (r.area || '면적 확인 필요') + ' ' + (r.floor || ''),
      '3) ' + (r.kind || '매물') + ' 한눈에 정리 — ' + rows[0][1] + ' · ' + (r.area || '면적') + ' · ' + (feat[1] || feat[0] || '특징'),
      '',
      '안녕하세요, ' + (o.name || '중개사무소') + '입니다.',
      (r.address ? r.address + '에 위치한 ' : '') + (r.kind || '매물') + ' ' + (r.deal || '') + ' 매물을 정리해 안내드립니다.',
      '',
      '■ 매물 한눈에',
      bullets,
      '',
      '■ 이런 매물이에요',
      (extra || (title + ' 매물입니다. ' + featLine + ' 장점을 갖췄습니다.')),
      '',
      '■ 상담 안내',
      '궁금한 점은 ' + mpOfficeShort() + '로 문의해 주세요.',
      '※ 실제 조건은 현장 확인 후 안내드리며, 계약 전 등기부등본·건축물대장 최신본을 확인합니다.',
      '',
      mpLegalBlock()
    ].join('\n');

    /* 2) 당근 */
    var danggeun = [
      '[' + (r.address ? r.address.split(/\s+/).slice(0, 2).join(' ') : '우리 동네') + '] ' + (r.kind || '매물') + ' ' + (r.deal || '') + ' 소식',
      '· 가격: ' + r.priceLine,
      '· 면적: ' + (r.area || '확인 필요'),
      '· 층: ' + (r.floor || '확인 필요') + (r.rooms ? ' · 방 ' + r.rooms : '') + (r.baths ? ' / 욕실 ' + r.baths : ''),
      '· 방향: ' + (r.direction || '확인 필요'),
      '· 입주: ' + (r.moveIn || '확인 필요') + ' · 주차: ' + (r.parking || '확인 필요'),
      '· 관리비: ' + (r.mgmt || '확인 필요'),
      '· 특징: ' + (feat.length ? feat.join(', ') : '현장 확인'),
      '문의: ' + mpOfficeShort(),
      '※ 개업공인중개사 등록사무소에서 올리는 매물 정보입니다. ' + (o.name || '') + (o.regNo ? ' · 등록번호 ' + o.regNo : '')
    ].join('\n');

    /* 3) 릴스 대본 */
    var reels = [
      '제목: 「' + title + '」',
      '[0~3초 · 훅] ' + (feat[0] ? feat[0] + ' ' + (r.kind || '매물') + ', ' + r.priceLine : (r.kind || '매물') + ' ' + r.deal + ' ' + r.priceLine),
      '[3~7초 · 한눈에] 화면: 외관 → 거실 · 자막 "' + (r.area || '') + ' · ' + (r.floor || '') + ' · ' + (r.direction || '') + '"',
      '[7~12초 · 포인트] ' + featLine,
      '[12~18초 · 생활권] ' + (r.address || '위치 확인 필요') + (extra ? ' · ' + extra : ''),
      '[18~22초 · 마무리] ' + mpOfficeShort() + ' 문의 · 방문 상담 환영',
      '자막 키워드: #' + (r.kind || '매물') + ' #' + (r.deal || '부동산') + ' #' + (r.address ? r.address.split(/\s+/).slice(0, 2).join('') : '부동산'),
      '고지: ' + (o.name || '중개사무소') + (o.regNo ? ' 등록번호 ' + o.regNo : '') + ' · 표시광고 명시사항 표시'
    ].join('\n');

    /* 4) 카드뉴스 */
    var cards = [
      '[카드 1/5 · 표지]',
      '제목: ' + title,
      '부제: ' + (feat[0] || '현장 확인') + ' · ' + (r.area || '') + ' · ' + (r.floor || ''),
      '',
      '[카드 2/5 · 기본 정보]',
      '헤드: 가격 · 거래',
      '본문: ' + r.deal + ' · ' + r.priceLine + ' / 관리비 ' + (r.mgmt || '확인 필요'),
      '',
      '[카드 3/5 · 구조]',
      '헤드: 면적 · 구조',
      '본문: ' + (r.area || '확인 필요') + ' · ' + ((r.rooms || r.baths) ? '방 ' + (r.rooms || '?') + '·욕실 ' + (r.baths || '?') : '방·욕실 확인 필요') + ' · ' + (r.direction || '방향 확인 필요'),
      '',
      '[카드 4/5 · 특징]',
      '헤드: 이런 점이 좋아요',
      '본문: ' + featLine + (r.moveIn ? ' · ' + r.moveIn : '') + (r.parking ? ' · 주차 ' + r.parking : ''),
      '',
      '[카드 5/5 · 안내]',
      '헤드: ' + (o.name || '중개사무소'),
      '본문: ' + mpOfficeShort() + (o.regNo ? ' · 등록번호 ' + o.regNo : '') + ' · 개업공인중개사 ' + (o.rep || '확인 필요'),
      'CTA: 방문 상담 문의'
    ].join('\n');

    return { blog: blog, danggeun: danggeun, reels: reels, cardnews: cards };
  }

  var BS_MP_NAMES = { blog: '네이버 블로그', danggeun: '당근', reels: '릴스 대본', cardnews: '카드뉴스' };
  function mpAllText() {
    var v = ensureV15().mp; if (!v.built || !v.outputs) return '';
    var L = ['■ 메모·통화 요약 → 매물 홍보 팩 (' + (v.updatedAt || '') + ')'];
    ['blog', 'danggeun', 'reels', 'cardnews'].forEach(function (k) { L.push(''); L.push('==== ' + BS_MP_NAMES[k] + ' ===='); L.push(v.outputs[k]); });
    return L.join('\n');
  }
  function mpScanWarnings(text) {
    if (typeof scanText !== 'function') return [];
    return scanText(text).map(function (f) {
      return { id: f.rule.id, label: f.rule.label || f.rule.type || '', penalty: f.rule.penalty || '', safe: f.rule.safe || '', samples: (f.samples || []).slice(0, 4), count: f.count || 0 };
    });
  }
  function mpOfficeMissing() {
    var o = state.office || {}, miss = [];
    if (!has(o.name)) miss.push('상호');
    if (!has(o.regNo)) miss.push('등록번호');
    if (!has(o.rep)) miss.push('개업공인중개사 성명');
    if (!has(o.addr)) miss.push('중개사무소 소재지');
    if (!has(o.tel)) miss.push('연락처');
    return miss;
  }

  function mpBuild(showToast) {
    var v = ensureV15().mp;
    v.src = String(($('bsMpSrc') && $('bsMpSrc').value) || '');
    v.kind = $('bsMpKind') ? $('bsMpKind').value : '';
    v.deal = $('bsMpDeal') ? $('bsMpDeal').value : '';
    if (!v.src.trim()) { toast('먼저 임장 메모나 통화 요약을 붙여넣어 주세요'); return; }
    var r = mpExtract(v.src, v.kind, v.deal);
    if ($('bsMpKind') && !$('bsMpKind').value && r.kind) $('bsMpKind').value = r.kind;
    if ($('bsMpDeal') && !$('bsMpDeal').value && r.deal) $('bsMpDeal').value = r.deal;
    var outs = mpGenOutputs(r);
    var all = [v.src].concat([outs.blog, outs.danggeun, outs.reels, outs.cardnews]).join('\n');
    v.summary = { rows: mpSummaryRows(r), title: mpTitleOf(r), features: r.features, extra: r.extra, address: r.address, kind: r.kind, deal: r.deal };
    v.outputs = outs;
    v.warn = { risk: mpScanWarnings(all), missing: mpOfficeMissing() };
    v.built = true; v.updatedAt = bsNowLocal();
    saveState();
    renderMp();
    if (showToast) toast('매물 요약과 4종 홍보 팩을 만들었어요 — 표시광고 유의 표현을 함께 점검했습니다');
  }

  function mpEl(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function renderMp() {
    if (!$('panel-mempack')) return;
    var v = ensureV15().mp;
    if ($('bsMpSrc') && document.activeElement !== $('bsMpSrc')) $('bsMpSrc').value = v.src || '';
    if ($('bsMpKind')) $('bsMpKind').value = v.kind || '';
    if ($('bsMpDeal')) $('bsMpDeal').value = v.deal || '';
    var sumHost = $('bsMpSummary');
    var outs = v.outputs || {};
    ['blog', 'danggeun', 'reels', 'cardnews'].forEach(function (k) {
      var pre = $('bsMp-' + k); if (!pre) return;
      if (v.built && outs[k]) { pre.textContent = outs[k]; pre.classList.remove('bs-mp-empty'); } else { pre.textContent = '메모를 붙여넣고 [🪄 매물 홍보 팩 만들기]를 누르면 여기에 ' + BS_MP_NAMES[k] + ' 용 홍보 문구가 나옵니다.'; pre.classList.add('bs-mp-empty'); }
    });
    if (sumHost) {
      sumHost.innerHTML = '';
      if (v.built && v.summary) {
        var grid = mpEl('div', 'bs-mp-sumgrid');
        v.summary.rows.forEach(function (row) {
          var cell = mpEl('div', 'bs-mp-cell' + (row[1] === '확인 필요' ? ' miss' : ''));
          cell.appendChild(mpEl('span', 'k', row[0]));
          cell.appendChild(mpEl('b', 'v', row[1]));
          grid.appendChild(cell);
        });
        sumHost.appendChild(grid);
        if (v.summary.extra && v.summary.extra.length) sumHost.appendChild(mpEl('div', 'bs-mp-extra', '현장 메모: ' + v.summary.extra.join(' / ')));
        if ($('bsMpCount')) $('bsMpCount').textContent = '항목 ' + v.summary.rows.filter(function (x) { return x[1] !== '확인 필요'; }).length + ' / ' + v.summary.rows.length;
      } else {
        sumHost.appendChild(mpEl('div', 'bs-mp-empty', '메모를 붙여넣고 [🪄 매물 홍보 팩 만들기]를 누르면 거래 유형·가격·면적·층·방향·입주·주차·관리비·특징으로 구조화해 정리합니다.'));
        if ($('bsMpCount')) $('bsMpCount').textContent = '항목 0';
      }
    }
    var warnHost = $('bsMpWarn');
    if (warnHost) {
      warnHost.innerHTML = '';
      if (v.built && v.warn) {
        var risk = v.warn.risk || [], miss = v.warn.missing || [];
        if (risk.length) {
          var h = mpEl('div', 'bs-mp-warnbox bad');
          h.appendChild(mpEl('b', '', '⚠ 표시·광고 유의 표현 ' + risk.length + '건이 감지됐어요 — 게시 전에 고쳐 주세요'));
          var ul = mpEl('ul', 'bs-mp-wlist');
          risk.forEach(function (w) {
            var li = mpEl('li');
            li.appendChild(mpEl('b', '', w.label + (w.penalty ? ' · ' + w.penalty : '')));
            li.appendChild(mpEl('span', '', (w.samples && w.samples.length ? '감지: ' + w.samples.join(', ') + ' — ' : '') + w.safe));
            ul.appendChild(li);
          });
          h.appendChild(ul); warnHost.appendChild(h);
        } else {
          warnHost.appendChild(mpEl('div', 'bs-mp-warnbox ok', '✔ 표시·광고 유의 표현(최상급·보장·호객·시세 과장·개발 단정·보증금 단정·직함 표시·관리비 없음·평 단독·휴대전화 번호)이 감지되지 않았어요.'));
        }
        if (miss.length) {
          warnHost.appendChild(mpEl('div', 'bs-mp-warnbox warn', '⚠ 중개사무소 명시사항 누락: ' + miss.join(', ') + ' — 「매물 등록」 탭에서 중개사무소 정보 5종을 채우면 홍보 팩에 자동으로 들어갑니다.'));
        } else {
          warnHost.appendChild(mpEl('div', 'bs-mp-warnbox ok', '✔ 중개사무소 명시사항 5종(상호·등록번호·개업공인중개사·소재지·연락처)이 홍보 팩에 포함됐어요.'));
        }
      }
    }
  }

  var BS_MP_SAMPLE = '포항 흥해읍 흥해로 210 우정아파트 102동 801호. 남향 거실, 전용 74㎡(22평), 8층/15층. 매매 2억 8천. 방 3, 욕실 2. 주차 세대당 1대. 즉시입주 가능. 관리비 16만원. 2008년 준공.\n주방 리모델링 했고 초등학교 도보 5분, 채광 좋음. 집주인 통화: 가격 조금 조율 가능, 방문 상담 환영.';

  function bindV15() {
    if (!$('panel-mempack')) return;
    ensureV15();
    if ($('bsMpBuild')) $('bsMpBuild').addEventListener('click', function () { mpBuild(true); });
    if ($('bsMpSample')) $('bsMpSample').addEventListener('click', function () {
      var v = ensureV15().mp; v.src = BS_MP_SAMPLE; v.kind = ''; v.deal = '';
      if ($('bsMpSrc')) $('bsMpSrc').value = v.src;
      if ($('bsMpKind')) $('bsMpKind').value = ''; if ($('bsMpDeal')) $('bsMpDeal').value = '';
      mpBuild(true);
    });
    if ($('bsMpReset')) $('bsMpReset').addEventListener('click', function () {
      state.v15.mp = bsDefaultV15().mp; saveState(); renderMp(); toast('메모와 결과를 초기화했어요');
    });
    if ($('bsMpCopyAll')) $('bsMpCopyAll').addEventListener('click', function () { var t = mpAllText(); if (!t) { toast('먼저 [🪄 매물 홍보 팩 만들기]를 눌러 주세요'); return; } copyText(t, '4종 홍보 팩을 한 번에 복사했어요'); });
    if ($('bsMpToShield')) $('bsMpToShield').addEventListener('click', function () {
      var v = ensureV15().mp; if (!v.built || !v.outputs) { toast('먼저 [🪄 매물 홍보 팩 만들기]를 눌러 주세요'); return; }
      state.shieldText = v.outputs.blog; saveState(); if ($('shieldText')) $('shieldText').value = state.shieldText;
      switchTab('shield'); renderShield(true); toast('만든 블로그 문구를 과태료 방어 스캐너로 보냈습니다');
    });
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-bs-mpcopy]') : null; if (!b) return;
      var k = b.getAttribute('data-bs-mpcopy'); var o = (ensureV15().mp.outputs || {})[k]; if (!o) { toast('먼저 [🪄 매물 홍보 팩 만들기]를 눌러 주세요'); return; }
      copyText(o, BS_MP_NAMES[k] + ' 문구를 복사했어요 — 채널에 붙여넣으세요');
    });
  }
  function renderV15() {
    if (!$('panel-mempack')) return;
    renderMp();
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
    renderV12();
    renderV13();
    renderV14();
    renderV15();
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
    ensureV12();
    bindV12();
    ensureV13();
    bindV13();
    ensureV14();
    bindV14();
    ensureV15();
    bindV15();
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
