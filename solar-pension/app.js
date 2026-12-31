/*!
 * 태양광 노후든든 — 태양광 수익으로 노후가 든든하다 (v1.0)
 * app.js · 추천 물건 레이더 · 3대 수익 비교 시뮬레이터(지원금·대출·20년 현금흐름·시나리오) · 가이드 · 리스크 · 로드맵
 * 외부 자산 0건 · 자체 제작
 */
(function () {
  'use strict';

  var D = window.SP_DATA;
  if (!D) return;

  /* ────────────────────────────────────────────
   * 0. 공통 도구
   * ──────────────────────────────────────────── */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function fmtEok(n) {
    var a = Math.abs(n);
    if (a >= 100000000) {
      var v = n / 100000000;
      return (v >= 100 ? v.toFixed(0) : v.toFixed(1)) + '억';
    }
    if (a >= 10000) return Math.round(n / 10000).toLocaleString('ko-KR') + '만';
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }
  function fmtMan(n) { return Math.round(n / 10000).toLocaleString('ko-KR'); }
  function fmtWon(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function fmtKw(v) { return Math.round(v).toLocaleString('ko-KR'); }

  var STORE = {
    saved: 'solarPension.v1.saved',
    risk: 'solarPension.v1.risk',
    guide: 'solarPension.v1.guide',
    sim: 'solarPension.v1.sim',
    scenario: 'solarPension.v1.scenario'
  };
  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
  }

  /* ────────────────────────────────────────────
   * 1. 물건 파생값 (예상 용량·할인율·추천점수·잔여일)
   * ──────────────────────────────────────────── */
  var TYPE_LABEL = { factory: '공장', warehouse: '창고', farmland: '영농형 토지', land: '노지형 토지' };
  var TYPE_CLASS = { factory: 'type-factory', warehouse: 'type-warehouse', farmland: 'type-farmland', land: 'type-land' };
  var TAG_WARN = ['유치권', '법정지상권', '분묘기지권', '맹지', '대항력 있는 임차인', '임금채권자', '건물전부·토지지분', '농지취득자격증명', '경매/공매 동시'];

  function estKw(l) {
    var roof = l.bldg > 0 ? Math.round(l.bldg * 0.62 / 6.5) : 0;
    var landKw = 0;
    if (l.type === 'farmland') landKw = Math.round(l.land / 40);
    else if (l.type === 'land') landKw = Math.round(l.land * 0.08);
    if (l.type === 'factory' || l.type === 'warehouse') {
      if (roof >= 15) return { kw: roof, mode: 'roof', roof: roof, landKw: Math.round(l.land * 0.08) };
      var lk = Math.max(roof, Math.round(l.land * 0.08));
      return { kw: lk, mode: 'land', roof: roof, landKw: Math.round(l.land * 0.08) };
    }
    return { kw: landKw, mode: (l.type === 'farmland' ? 'farm' : 'ground'), roof: roof, landKw: landKw };
  }
  function discountRate(l) { return Math.max(0, 100 - l.disc); }
  function modesOf(l) {
    var k = estKw(l);
    if (l.type === 'farmland') return ['farm', 'lease'];
    if (l.type === 'land') return ['ground', 'lease'];
    if (k.mode === 'land') return ['ground', 'lease', 'roof'];
    return ['roof', 'lease', 'dual'];
  }
  var TODAY = new Date();
  function daysLeft(l) {
    var t = Date.parse(l.bidDate + 'T' + (l.bidTime || '10:00') + ':00+09:00');
    if (!isFinite(t)) return null;
    return Math.ceil((t - TODAY.getTime()) / 86400000);
  }
  function scoreListing(l) {
    var dr = discountRate(l);
    var kw = estKw(l).kw;
    var s = 46;
    s += Math.min(dr, 66) * 0.62;
    if (l.zone === '포항') s += 15; else if (l.zone === '경주') s += 11; else if (l.sido === '경북') s += 7; else s += 4;
    s += Math.min(kw, 300) * 0.06;
    if (l.tags.indexOf('유치권') >= 0) s -= 14;
    if (l.tags.indexOf('법정지상권') >= 0) s -= 6;
    if (l.tags.indexOf('분묘기지권') >= 0) s -= 5;
    if (l.tags.indexOf('대항력 있는 임차인') >= 0) s -= 5;
    if (l.tags.indexOf('건물전부·토지지분') >= 0) s -= 8;
    if (l.tags.indexOf('맹지') >= 0) s -= 4;
    if (l.tags.indexOf('농지취득자격증명') >= 0) s -= 2;
    if (l.status === '신건') s += 4;
    return Math.round(clamp(s, 1, 100));
  }
  function byId(id) { for (var i = 0; i < D.listings.length; i++) if (D.listings[i].id === id) return D.listings[i]; return null; }

  /* ────────────────────────────────────────────
   * 1-B. 접근 코드 잠금(파일럿) 헬퍼 — gate.js(window.PSJGate) 연동
   *      무료: 물건 목록·무료 미리보기 3건 상세·가이드·리스크·로드맵
   *      잠금: 프리미엄 물건 상세(29건)·3대 수익 시뮬레이터·2~10강
   * ──────────────────────────────────────────── */
  var FREE_PREVIEW_N = 3;
  var _freePreviewIds = null;
  function gateUnlocked() { return !!(window.PSJGate && window.PSJGate.isUnlocked()); }
  function openGate(reason) { if (window.PSJGate && window.PSJGate.openModal) window.PSJGate.openModal({ reason: reason || 'generic' }); }
  function freePreviewIds() {
    if (!_freePreviewIds) {
      _freePreviewIds = D.listings.slice().sort(function (a, b) { return scoreListing(b) - scoreListing(a); })
        .slice(0, FREE_PREVIEW_N).map(function (l) { return l.id; });
    }
    return _freePreviewIds;
  }
  function isListingLocked(id) { return !gateUnlocked() && freePreviewIds().indexOf(id) < 0; }

  /* ────────────────────────────────────────────
   * 2. 상태
   * ──────────────────────────────────────────── */
  var state = {
    tab: 'radar',
    scenario: loadJSON(STORE.scenario, 'base'),
    saved: loadJSON(STORE.saved, []),
    filters: { type: 'all', region: 'all', mode: 'all', disc: 0, sort: 'score', q: '' },
    sim: null,
    simMeta: null,
    risk: loadJSON(STORE.risk, { listingId: 'all', checks: {} }),
    guideChecks: loadJSON(STORE.guide, {}),
    detailId: null
  };
  if (!state.saved || !Array.isArray(state.saved)) state.saved = [];
  if (!SCEN_OK(state.scenario)) state.scenario = 'base';
  function SCEN_OK(s) { return s === 'conservative' || s === 'base' || s === 'optimistic'; }

  var SCEN = {
    conservative: { key: 'conservative', label: '보수', smp: 0.85, rec: 0.75, hours: 0.94 },
    base: { key: 'base', label: '기준', smp: 1.00, rec: 1.00, hours: 1.00 },
    optimistic: { key: 'optimistic', label: '낙관', smp: 1.10, rec: 1.20, hours: 1.05 }
  };

  /* ────────────────────────────────────────────
   * 3. 탭 전환
   * ──────────────────────────────────────────── */
  function setTab(name, opts) {
    var names = ['radar', 'lectures', 'sim', 'guide', 'risk', 'roadmap', 'about'];
    if (names.indexOf(name) < 0) name = 'radar';
    state.tab = name;
    $$('.tabbtn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tabpanel').forEach(function (p) {
      p.hidden = p.id !== ('tab-' + name);
    });
    if (opts && opts.scroll) {
      try {
        var tb = $('#tabbar');
        window.scrollTo({ top: Math.max(0, tb.offsetTop - 70), behavior: 'smooth' });
      } catch (e) { /* ignore */ }
    }
  }
  function initTabs() {
    $$('.tabbtn').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-tab'), { scroll: true }); });
    });
    $$('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-go'), { scroll: true }); });
    });
  }

  /* ────────────────────────────────────────────
   * 4. 추천 물건 레이더
   * ──────────────────────────────────────────── */
  function isClosed(l) { return !!(l.status && (l.status.indexOf('낙찰') >= 0 || l.status.indexOf('취하') >= 0)); }
  function statusLabel(l) {
    if (l.status === '신건') return '신건 · 감정가 100%';
    if (isClosed(l)) return l.status;
    return l.status + ' · 감정가 ' + l.disc + '%';
  }
  function dateLabel(l) {
    if (isClosed(l)) return l.bidDate + ' 기일 · ' + (l.status.indexOf('낙찰') >= 0 ? '낙찰(종결)' : '미진행');
    var d = daysLeft(l);
    if (d === null) return l.bidDate + ' ' + (l.bidTime || '');
    if (d < 0) return '기일 경과 (' + l.bidDate + ')';
    if (d === 0) return '오늘 입찰 · ' + (l.bidTime || '10:00');
    return l.bidDate + ' (' + l.bidTime + ') · D-' + d;
  }
  function tagsHtml(l) {
    return l.tags.map(function (t) {
      var warn = TAG_WARN.indexOf(t) >= 0;
      return '<span class="tag' + (warn ? ' tag-warn' : '') + '">' + esc(t) + '</span>';
    }).join('');
  }
  function cardHtml(l, mini) {
    var k = estKw(l);
    var d = daysLeft(l);
    var urgent = d !== null && d >= 0 && d <= 7;
    var saved = state.saved.indexOf(l.id) >= 0;
    var locked = isListingLocked(l.id);
    if (mini) {
      return '' +
        '<article class="lcard' + (locked ? ' is-locked' : '') + '" data-id="' + esc(l.id) + '">' +
          '<div class="lcard-top"><span class="type-badge ' + TYPE_CLASS[l.type] + '">' + (l.emoji || '') + ' ' + esc(TYPE_LABEL[l.type]) + '</span>' + (locked ? '<span class="lock-chip">🔒 잠금</span>' : '') + '</div>' +
          '<h3>' + esc(l.name) + '</h3>' +
          '<div class="lcard-metrics">' +
            '<div><span>최저가</span><strong>' + fmtEok(l.minBid) + '</strong></div>' +
            '<div><span>예상 용량</span><strong>' + fmtKw(k.kw) + ' kW</strong></div>' +
            '<div><span>입찰일</span><strong>' + esc(l.bidDate.slice(2)) + '</strong></div>' +
          '</div>' +
          '<div class="lcard-foot">' +
            '<button type="button" class="btn btn-ghost btn-save is-saved" data-save="' + esc(l.id) + '">★ 저장됨</button>' +
            '<button type="button" class="btn btn-primary' + (locked ? ' btn-detail-lock' : '') + '" data-detail="' + esc(l.id) + '">' + (locked ? '🔒 상세' : '상세') + '</button>' +
          '</div>' +
        '</article>';
    }
    return '' +
      '<article class="lcard' + (locked ? ' is-locked' : '') + '" data-id="' + esc(l.id) + '">' +
        '<div class="lcard-top">' +
          '<span class="type-badge ' + TYPE_CLASS[l.type] + '">' + (l.emoji || '') + ' ' + esc(TYPE_LABEL[l.type]) + '</span>' +
          '<span class="status-badge ' + (l.status === '신건' ? 'st-new' : (isClosed(l) ? 'st-closed' : '')) + '">' + esc(statusLabel(l)) + '</span>' +
          (urgent ? '<span class="status-badge st-urgent">⏰ ' + (d === 0 ? '오늘' : 'D-' + d) + '</span>' : '') +
          '<span class="status-badge" title="추천 점수">추천 ' + scoreListing(l) + '</span>' +
          (locked ? '<span class="lock-chip">🔒 접근 코드</span>' : '<span class="lock-chip lock-chip-free">무료 미리보기</span>') +
        '</div>' +
        '<h3>' + esc(l.name) + '</h3>' +
        '<p class="lcard-addr">' + esc(l.addr) + (l.road ? '<br>' + esc(l.road) : '') + '</p>' +
        '<div class="lcard-metrics">' +
          '<div><span>감정가</span><strong>' + fmtEok(l.appraisal) + '</strong></div>' +
          '<div><span>최저가</span><strong>' + fmtEok(l.minBid) + '</strong></div>' +
          '<div><span>감정가 대비</span><strong>' + l.disc + '%' + (discountRate(l) > 0 ? ' (−' + discountRate(l) + '%)' : '') + '</strong></div>' +
        '</div>' +
        '<div class="lcard-metrics">' +
          '<div><span>토지</span><strong>' + Math.round(l.land).toLocaleString('ko-KR') + '㎡</strong></div>' +
          '<div><span>건물</span><strong>' + (l.bldg > 0 ? Math.round(l.bldg).toLocaleString('ko-KR') + '㎡' : '—') + '</strong></div>' +
          '<div><span>예상 용량</span><strong>' + fmtKw(k.kw) + ' kW</strong></div>' +
        '</div>' +
        '<p class="lcard-note">' + esc(l.note) + '</p>' +
        '<div class="lcard-tags">' + tagsHtml(l) + '</div>' +
        '<div class="lcard-foot">' +
          '<span class="lcard-date' + (urgent ? ' urgent' : '') + '">' + esc(l.court) + ' · ' + esc(dateLabel(l)) + '</span>' +
          '<button type="button" class="btn btn-ghost btn-save' + (saved ? ' is-saved' : '') + '" data-save="' + esc(l.id) + '">' + (saved ? '★ 저장됨' : '☆ 관심 저장') + '</button>' +
          '<button type="button" class="btn btn-primary' + (locked ? ' btn-detail-lock' : '') + '" data-detail="' + esc(l.id) + '">' + (locked ? '🔒 상세' : '상세') + '</button>' +
        '</div>' +
      '</article>';
  }

  function filteredListings() {
    var f = state.filters;
    var q = (f.q || '').trim().toLowerCase();
    var out = D.listings.filter(function (l) {
      if (f.type !== 'all' && l.type !== f.type) return false;
      if (f.region !== 'all' && l.zone !== f.region) return false;
      if (f.mode !== 'all' && modesOf(l).indexOf(f.mode) < 0) return false;
      if (f.disc > 0 && discountRate(l) < Number(f.disc)) return false;
      if (q) {
        var hay = (l.name + ' ' + l.addr + ' ' + (l.road || '') + ' ' + l.caseNo + ' ' + l.court + ' ' + l.zone + ' ' + l.tags.join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var sort = f.sort;
    out.sort(function (a, b) {
      if (sort === 'date') {
        var da = a.bidDate + a.bidTime, db = b.bidDate + b.bidTime;
        return da < db ? -1 : da > db ? 1 : 0;
      }
      if (sort === 'disc') return discountRate(b) - discountRate(a) || scoreListing(b) - scoreListing(a);
      if (sort === 'kw') return estKw(b).kw - estKw(a).kw;
      if (sort === 'min') return a.minBid - b.minBid;
      return scoreListing(b) - scoreListing(a);
    });
    return out;
  }

  function renderRadar() {
    var list = filteredListings();
    var grid = $('#radarGrid');
    if (grid) {
      grid.innerHTML = list.length ? list.map(function (l) { return cardHtml(l); }).join('') :
        '<div class="grid-empty">조건에 맞는 물건이 없습니다. 필터를 초기화해 보세요.</div>';
    }
    var cnt = $('#radarCount'); if (cnt) cnt.textContent = list.length + '건';
    renderSaved();
    var strip = $('#radarLockStrip');
    if (strip) {
      var unlocked = gateUnlocked();
      strip.hidden = unlocked;
      if (!unlocked) {
        var freeN = freePreviewIds().length;
        var lt = $('#radarLockTitle'), ld = $('#radarLockDesc');
        if (lt) lt.textContent = '프리미엄 물건 상세 ' + (D.listings.length - freeN) + '건은 접근 코드 전용입니다';
        if (ld) ld.textContent = '무료 미리보기 ' + freeN + '건은 코드 없이 상세를 볼 수 있고, 나머지 ' + (D.listings.length - freeN) + '건의 상세(3대 수익 대안·권리 태그)와 3대 수익 시뮬레이터는 접근 코드 인증 후 열립니다.';
      }
    }
  }

  function renderSaved() {
    var ids = state.saved;
    var items = ids.map(byId).filter(Boolean);
    var grid = $('#savedGrid');
    var empty = $('#savedEmpty');
    var cnt = $('#savedCount');
    if (cnt) cnt.textContent = items.length + '건';
    if (grid) grid.innerHTML = items.map(function (l) { return cardHtml(l, true); }).join('');
    if (empty) empty.hidden = items.length > 0;
  }

  function toggleSave(id) {
    var i = state.saved.indexOf(id);
    if (i >= 0) { state.saved.splice(i, 1); toast('관심 물건에서 뺐습니다.'); }
    else { state.saved.push(id); toast('관심 물건에 저장했습니다.'); }
    saveJSON(STORE.saved, state.saved);
    renderRadar();
    if (state.detailId === id) renderDetail(id);
  }

  function initFilters() {
    var map = { fType: 'type', fRegion: 'region', fMode: 'mode', fDisc: 'disc', fSort: 'sort' };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', function () {
        state.filters[map[id]] = id === 'fDisc' ? Number(el.value) : el.value;
        renderRadar();
      });
    });
    var q = $('#fQuery');
    if (q) q.addEventListener('input', function () { state.filters.q = q.value; renderRadar(); });
    var reset = $('#fReset');
    if (reset) reset.addEventListener('click', function () {
      state.filters = { type: 'all', region: 'all', mode: 'all', disc: 0, sort: 'score', q: '' };
      $('#fType').value = 'all'; $('#fRegion').value = 'all'; $('#fMode').value = 'all';
      $('#fDisc').value = '0'; $('#fSort').value = 'score'; $('#fQuery').value = '';
      renderRadar();
    });
  }

  function initRadarDelegation() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-save], [data-detail], [data-ru-open]') : null;
      if (!t) return;
      if (t.hasAttribute('data-save')) { e.preventDefault(); toggleSave(t.getAttribute('data-save')); return; }
      if (t.hasAttribute('data-detail')) { e.preventDefault(); openDetail(t.getAttribute('data-detail')); return; }
      if (t.hasAttribute('data-ru-open')) { e.preventDefault(); openDetail(t.getAttribute('data-ru-open')); return; }
    });
  }

  /* ────────────────────────────────────────────
   * 5. 물건 상세 모달
   * ──────────────────────────────────────────── */
  function openDetail(id) {
    var l = byId(id);
    if (!l) return;
    if (isListingLocked(id)) { openGate('listing'); return; }
    state.detailId = id;
    renderDetail(id);
    var m = $('#detailModal');
    if (m) { m.hidden = false; document.body.style.overflow = 'hidden'; }
  }
  function closeDetail() {
    state.detailId = null;
    var m = $('#detailModal');
    if (m) m.hidden = true;
    document.body.style.overflow = '';
  }
  function renderDetail(id) {
    var l = byId(id);
    if (!l) return;
    var k = estKw(l);
    var sim = defaultsFor(l);
    var base = runModel(sim, 'base');
    var saved = state.saved.indexOf(id) >= 0;
    var warnTags = l.tags.filter(function (t) { return TAG_WARN.indexOf(t) >= 0; });
    var html = '' +
      '<div class="detail-meta">' +
        '<span class="type-badge ' + TYPE_CLASS[l.type] + '">' + (l.emoji || '') + ' ' + esc(TYPE_LABEL[l.type]) + '</span>' +
        '<span class="status-badge ' + (l.status === '신건' ? 'st-new' : (isClosed(l) ? 'st-closed' : '')) + '">' + esc(statusLabel(l)) + '</span>' +
        '<span class="status-badge">' + esc(l.court) + ' · ' + esc(l.caseNo) + '</span>' +
      '</div>' +
      '<p class="detail-addr"><b>' + esc(l.addr) + '</b>' + (l.road ? '<br>' + esc(l.road) : '') + '</p>' +
      '<div class="detail-kv">' +
        '<div><span>감정가</span><strong>' + fmtWon(l.appraisal) + '</strong></div>' +
        '<div><span>최저 입찰가</span><strong>' + fmtWon(l.minBid) + '</strong></div>' +
        '<div><span>감정가 대비 · 유찰</span><strong>' + l.disc + '% · ' + (l.unfl ? '유찰 ' + l.unfl + '회' : '신건') + '</strong></div>' +
        '<div><span>매각기일</span><strong>' + esc(dateLabel(l)) + '</strong></div>' +
        '<div><span>토지면적</span><strong>' + Math.round(l.land).toLocaleString('ko-KR') + '㎡ (' + Math.round(l.land / 3.3058).toLocaleString('ko-KR') + '평)</strong></div>' +
        '<div><span>건물면적</span><strong>' + (l.bldg > 0 ? Math.round(l.bldg).toLocaleString('ko-KR') + '㎡ (' + Math.round(l.bldg / 3.3058).toLocaleString('ko-KR') + '평)' : '없음(토지)') + '</strong></div>' +
        '<div><span>예상 설치용량</span><strong>' + fmtKw(k.kw) + ' kW (' + esc(k.mode === 'roof' ? '지붕형' : k.mode === 'farm' ? '영농형' : k.mode === 'ground' ? '노지형' : '노지형·토지활용') + ')</strong></div>' +
        '<div><span>예상 연 발전량</span><strong>' + Math.round(k.kw * 365 * sim.hours).toLocaleString('ko-KR') + ' kWh</strong></div>' +
      '</div>' +
      '<p class="detail-note">' + esc(l.note) + '</p>' +
      (gateUnlocked()
        ? ('<div class="detail-section"><h4>3가지 수익 대안 미리보기 (기준 시나리오 · 기본 가정)</h4><div class="mini-alt">' +
            '<div><h5>① 직접 설치형</h5><b>' + fmtEok(base.alt.direct.cumNet) + '</b><p>20년 누적 순수익<br>초기 순투자 ' + fmtEok(base.alt.direct.equity) + ' · BEP ' + bepText(base.alt.direct.bep) + '</p></div>' +
            '<div><h5>② 지붕·부지 임대형</h5><b>' + fmtEok(base.alt.lease.annualAvg) + '/년</b><p>연 임대료 평균 (kW×' + sim.roofRent.toLocaleString('ko-KR') + '원, 선지급 ' + (sim.prepaid || '없음') + ')<br>초기 태양광 투자 0원</p></div>' +
            '<div><h5>③ 복합 이중 수익형</h5><b>' + fmtEok(base.alt.dual.cumNet) + '</b><p>본업 임대 + 지붕 발전<br>초기 순투자 ' + fmtEok(base.alt.dual.equity) + ' · BEP ' + bepText(base.alt.dual.bep) + '</p></div>' +
          '</div></div>')
        : ('<div class="detail-section"><h4>3가지 수익 대안 미리보기</h4><div class="lock-teaser"><b>🔒 접근 코드로 열립니다</b><p>20년 현금흐름·손익분기(BEP)·3대 수익 대안 비교는 접근 코드 인증 후 확인할 수 있습니다. 이 물건은 무료 미리보기 3건에 포함되어 기본 정보와 유의 태그를 먼저 볼 수 있습니다.</p><button type="button" class="btn btn-primary btn-sm" data-open-gate="listing">접근 코드 입력</button></div></div>')) +
      '<div class="detail-section"><h4>권리·현황 태그</h4><div class="lcard-tags">' + tagsHtml(l) + '</div>' +
        (warnTags.length ? '<p class="detail-warn">⚠ 유의 태그: ' + esc(warnTags.join(', ')) + ' — 낙찰 전 등기부등본·현황조사서·물건명세서로 반드시 확인하세요.</p>' : '<p class="detail-note">특별한 위험 태그가 없는 물건입니다. 다만 현황조사서·등기부등본 확인은 필수입니다.</p>') +
      '</div>' +
      '<div class="btn-row">' +
        (gateUnlocked()
          ? '<button type="button" class="btn btn-primary" data-sim-id="' + esc(l.id) + '"><svg viewBox="0 0 64 64" width="18" height="18" aria-hidden="true"><use href="#spi-calc"/></svg> 이 물건으로 시뮬레이터 열기</button>'
          : '<button type="button" class="btn btn-soft" data-open-gate="sim">🔒 시뮬레이터는 접근 코드 전용</button>') +
        '<button type="button" class="btn btn-ghost btn-save' + (saved ? ' is-saved' : '') + '" data-save="' + esc(l.id) + '">' + (saved ? '★ 저장됨' : '☆ 관심 저장') + '</button>' +
        '<button type="button" class="btn btn-ghost" id="detailClose2">닫기</button>' +
      '</div>';
    var c = $('#detailContent');
    if (c) c.innerHTML = html;
    var t = $('#detailTitle');
    if (t) t.textContent = l.name + (l.emoji ? ' ' + l.emoji : '');
  }
  function initDetailModal() {
    var close = $('#detailClose');
    if (close) close.addEventListener('click', closeDetail);
    var m = $('#detailModal');
    if (m) m.addEventListener('click', function (e) { if (e.target === m) closeDetail(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.detailId) closeDetail(); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-sim-id], #detailClose2') : null;
      if (!b) return;
      if (b.id === 'detailClose2') { closeDetail(); return; }
      if (!gateUnlocked()) { closeDetail(); openGate('sim'); return; }
      var id = b.getAttribute('data-sim-id');
      closeDetail();
      applyListingToSim(id);
      setTab('sim', { scroll: true });
      toast('물건 정보를 시뮬레이터에 반영했습니다.');
    });
  }

  /* ────────────────────────────────────────────
   * 6. 시뮬레이터 — 기본값·읽기·쓰기
   * ──────────────────────────────────────────── */
  function defaultsFor(l) {
    var k = estKw(l);
    var isLand = (l.type === 'farmland' || l.type === 'land' || k.mode === 'land');
    var isFarm = (l.type === 'farmland' || k.mode === 'farm');
    var unit = isLand ? 1150000 : 1200000;
    var gridPerKw = isLand ? 120000 : 150000;
    var resPerKw = isLand ? 80000 : 200000;
    return {
      listingId: l.id,
      isLand: isLand,
      bldgArea: l.bldg,
      bid: l.minBid,
      deedRate: 4.6,
      legalFee: 5000000,
      deposit: 0,
      reLoanRatio: 70,
      reLoanRate: 4.5,
      reGrace: 2,
      reTerm: 15,
      area: isLand ? l.land : Math.round(l.bldg * 0.62),
      kw: k.kw,
      unitCost: unit,
      gridCost: Math.round(k.kw * gridPerKw / 100000) * 100000,
      reserveCost: Math.round(k.kw * resPerKw / 100000) * 100000,
      natSubsidy: 0,
      localSubsidy: 0,
      recRestricted: false,
      policyLimit: 80,
      policyRate: 2.25,
      policyGrace: 5,
      policyTerm: 10,
      rentPerSqm: l.bldg > 0 ? 4000 : 0,
      vacancy: 10,
      roofRent: 40000,
      prepaid: 0,
      smp: 130,
      rec: 65000,
      weight: isFarm ? 1.2 : (isLand ? 1.0 : 1.5),
      hours: 3.5,
      degrade: 0.5,
      om: 20000,
      ins: 8000,
      safety: k.kw >= 100 ? 1000000 : 0
    };
  }

  var SIM_FIELDS = [
    ['simBid', 'bid'], ['simDeedRate', 'deedRate'], ['simLegalFee', 'legalFee'], ['simDeposit', 'deposit'],
    ['simReLoanRatio', 'reLoanRatio'], ['simReLoanRate', 'reLoanRate'], ['simReGrace', 'reGrace'], ['simReTerm', 'reTerm'],
    ['simArea', 'area'], ['simKw', 'kw'], ['simUnitCost', 'unitCost'], ['simGridCost', 'gridCost'], ['simReserveCost', 'reserveCost'],
    ['simNatSubsidy', 'natSubsidy'], ['simLocalSubsidy', 'localSubsidy'], ['simPolicyLimit', 'policyLimit'], ['simPolicyRate', 'policyRate'],
    ['simPolicyGrace', 'policyGrace'], ['simPolicyTerm', 'policyTerm'],
    ['simSmp', 'smp'], ['simRec', 'rec'], ['simWeight', 'weight'], ['simHours', 'hours'], ['simDegrade', 'degrade'],
    ['simOm', 'om'], ['simIns', 'ins'], ['simSafety', 'safety'],
    ['simRentPerSqm', 'rentPerSqm'], ['simVacancy', 'vacancy'], ['simRoofRent', 'roofRent'], ['simPrepaid', 'prepaid']
  ];
  var SIM_META_FIELDS = ['listingId', 'recRestricted', 'isLand', 'bldgArea'];

  function writeSimToDOM() {
    var s = state.sim;
    if (!s) return;
    SIM_FIELDS.forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (el) el.value = s[p[1]];
    });
    var cb = $('#simRecRestricted');
    if (cb) cb.checked = !!s.recRestricted;
    var sel = $('#simListing');
    if (sel) sel.value = s.listingId || '';
    $$('#scenarioSeg .segbtn').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-scenario') === state.scenario);
    });
  }
  function readSimFromDOM() {
    var s = state.sim || {};
    SIM_FIELDS.forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (!el) return;
      if (p[1] === 'prepaid' || el.type === 'number') s[p[1]] = num(el.value, 0);
      else s[p[1]] = el.value;
    });
    var cb = $('#simRecRestricted');
    if (cb) s.recRestricted = !!cb.checked;
    // 안전 가드
    s.kw = Math.max(0, s.kw); s.bid = Math.max(0, s.bid); s.unitCost = Math.max(0, s.unitCost);
    s.policyLimit = clamp(s.policyLimit, 0, 100); s.natSubsidy = clamp(s.natSubsidy, 0, 100); s.localSubsidy = clamp(s.localSubsidy, 0, 100);
    s.reLoanRatio = clamp(s.reLoanRatio, 0, 100); s.vacancy = clamp(s.vacancy, 0, 100);
    s.reGrace = Math.max(0, Math.round(s.reGrace)); s.reTerm = Math.max(1, Math.round(s.reTerm) || 1);
    s.policyGrace = Math.max(0, Math.round(s.policyGrace)); s.policyTerm = Math.max(1, Math.round(s.policyTerm) || 1);
    state.sim = s;
    return s;
  }

  function applyListingToSim(id) {
    var l = byId(id);
    if (!l) return;
    var s = defaultsFor(l);
    s.isLand = (l.type === 'farmland' || l.type === 'land' || estKw(l).mode === 'land');
    s.bldgArea = l.bldg;
    state.sim = s;
    writeSimToDOM();
    updateSimListingHint(l);
    saveJSON(STORE.sim, s);
    recompute();
  }
  function updateSimListingHint(l) {
    var h = $('#simListingHint');
    if (!h) return;
    if (!l) { h.textContent = '자유 입력 모드 — 값을 직접 입력하세요.'; return; }
    var k = estKw(l);
    h.textContent = l.name + ' · ' + l.court + ' ' + l.caseNo + ' · 최저가 ' + fmtWon(l.minBid) + ' · 예상 ' + fmtKw(k.kw) + 'kW (' + (k.mode === 'roof' ? '지붕형' : k.mode === 'farm' ? '영농형' : '노지형') + ') — 값을 자유롭게 고쳐 시뮬레이션할 수 있습니다.';
  }
  function initSimListingSelect() {
    var sel = $('#simListing');
    if (!sel) return;
    sel.innerHTML = D.listings.map(function (l) {
      return '<option value="' + esc(l.id) + '">' + (l.emoji || '') + ' ' + esc(l.name) + ' · 최저 ' + fmtEok(l.minBid) + ' · ' + fmtKw(estKw(l).kw) + 'kW</option>';
    }).join('');
    sel.addEventListener('change', function () { applyListingToSim(sel.value); });
    var btn = $('#btnApplyListing');
    if (btn) btn.addEventListener('click', function () { applyListingToSim(sel.value); toast('물건 정보를 반영했습니다.'); });
    var rst = $('#btnResetSim');
    if (rst) rst.addEventListener('click', function () {
      var l = byId(sel.value) || D.listings[0];
      sel.value = l.id;
      applyListingToSim(l.id);
      toast('기본값으로 되돌렸습니다.');
    });
  }
  function initSimInputs() {
    var panel = $('#tab-sim');
    if (!panel) return;
    var handler = function () {
      readSimFromDOM();
      syncPolicyPresetLabel();
      saveJSON(STORE.sim, state.sim);
      recompute();
    };
    panel.addEventListener('input', function (e) {
      if (!e.target || e.target.id === 'simPolicyPreset') return;
      if (e.target.closest && e.target.closest('.sim-inputs')) handler();
    });
    panel.addEventListener('change', function (e) {
      if (!e.target || e.target.id === 'simPolicyPreset') return;
      if (e.target.closest && e.target.closest('.sim-inputs')) handler();
    });
    var preset = $('#simPolicyPreset');
    if (preset) {
      preset.addEventListener('change', function () {
        var v = Number(preset.value);
        var el = $('#simPolicyLimit');
        if (el) el.value = v;
        readSimFromDOM();
        saveJSON(STORE.sim, state.sim);
        recompute();
      });
    }
    $$('#scenarioSeg .segbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.scenario = b.getAttribute('data-scenario');
        saveJSON(STORE.scenario, state.scenario);
        writeSimToDOM();
        recompute();
      });
    });
  }
  function syncPolicyPresetLabel() {
    var preset = $('#simPolicyPreset');
    var lim = $('#simPolicyLimit');
    if (!preset || !lim) return;
    var v = String(Math.round(num(lim.value, 0)));
    $$('option', preset).forEach(function (o) {
      // 같은 값(85) 옵션은 첫 번째 라벨 유지
      if (o.value === v) o.selected = true;
    });
    // 값이 옵션에 없으면 그대로 둠
    var has = $$('option', preset).some(function (o) { return o.value === v; });
    if (!has) preset.selectedIndex = -1;
  }

  /* ────────────────────────────────────────────
   * 7. 시뮬레이터 — 계산 엔진
   * ──────────────────────────────────────────── */
  function annuity(P, ratePct, n) {
    if (P <= 0 || n <= 0) return 0;
    var r = ratePct / 100;
    if (r <= 0) return P / n;
    return P * r / (1 - Math.pow(1 + r, -n));
  }
  function fundingOf(m) {
    var install = m.kw * m.unitCost;
    var total = install + m.gridCost + m.reserveCost;
    var natSub = total * m.natSubsidy / 100;
    var localSub = (total - natSub) * m.localSubsidy / 100;
    var ownerCost = Math.max(0, total - natSub - localSub);
    var loanCap = total * m.policyLimit / 100;
    var loan = Math.min(ownerCost, loanCap);
    var equity = Math.max(0, ownerCost - loan);
    var acq = m.bid * m.deedRate / 100 + m.legalFee;
    var reLoan = m.bid * m.reLoanRatio / 100;
    var propNet = m.bid + acq - reLoan - m.deposit;
    return {
      install: install, total: total, natSub: natSub, localSub: localSub,
      ownerCost: ownerCost, loanCap: loanCap, loan: loan, equity: equity,
      acq: acq, reLoan: reLoan, propNet: propNet, totalNet: propNet + equity,
      subsidySum: natSub + localSub
    };
  }

  function runMode(m, f, mode, sc) {
    var useSolar = (mode === 'direct' || mode === 'dual');
    var useBuilding = (mode === 'dual' || mode === 'dualLease');
    var useRoofLease = (mode === 'lease' || mode === 'dualLease');
    var s = SCEN[sc] || SCEN.base;

    var equity = f.propNet + (useSolar ? f.equity : 0);
    var polPrincipal = useSolar ? f.loan : 0;
    var rePrincipal = f.reLoan;

    var payRe = annuity(rePrincipal, m.reLoanRate, m.reTerm);
    var payPol = annuity(polPrincipal, m.policyRate, m.policyTerm);

    var hours = m.hours * s.hours;
    var smpPrice = m.smp * s.smp;
    var recPrice = m.rec * s.rec;
    var buildingRent = 0;
    if (useBuilding) {
      var rentArea = m.bldgArea != null ? m.bldgArea : m.area;
      buildingRent = rentArea * m.rentPerSqm * 12 * (1 - m.vacancy / 100);
    }
    var roofLeaseAnnual = useRoofLease ? m.kw * m.roofRent : 0;
    var opexAnnual = useSolar ? (m.kw * m.om + m.kw * m.ins + m.safety) : 0;
    var depAnnual = useSolar ? (f.total / 20) : 0;

    var reBal = rePrincipal, polBal = polPrincipal;
    var cum = 0, bep = null, prevCum = 0;
    var rows = [];
    var totInt = 0, totPrin = 0, sumNet = 0;

    for (var y = 1; y <= 20; y++) {
      var gen = useSolar ? m.kw * 365 * hours * Math.pow(1 - m.degrade / 100, y - 1) : 0;
      var smpRev = gen * smpPrice;
      var recRev = (useSolar && !m.recRestricted) ? (gen / 1000) * m.weight * recPrice : 0;
      var solarRev = smpRev + recRev;
      var roofRev = 0, prepaidLump = 0;
      if (useRoofLease) {
        if (m.prepaid > 0) {
          if (y === 1) prepaidLump = roofLeaseAnnual * m.prepaid;
          if (y <= m.prepaid) roofRev = 0; else roofRev = roofLeaseAnnual;
        } else {
          roofRev = roofLeaseAnnual;
        }
      }
      var otherRev = (useBuilding ? buildingRent : 0) + roofRev + prepaidLump;

      var reInt = 0, rePrin = 0, polInt = 0, polPrin = 0;
      var reActive = reBal > 0.5, polActive = polBal > 0.5;
      if (reActive) {
        if (y <= m.reGrace) { reInt = reBal * m.reLoanRate / 100; }
        else if (y <= m.reGrace + m.reTerm) {
          reInt = reBal * m.reLoanRate / 100;
          rePrin = Math.min(reBal, Math.max(0, payRe - reInt));
          reBal -= rePrin;
        }
      }
      if (polActive) {
        if (y <= m.policyGrace) { polInt = polBal * m.policyRate / 100; }
        else if (y <= m.policyGrace + m.policyTerm) {
          polInt = polBal * m.policyRate / 100;
          polPrin = Math.min(polBal, Math.max(0, payPol - polInt));
          polBal -= polPrin;
        }
      }
      var interest = reInt + polInt, principal = rePrin + polPrin;
      var opex = opexAnnual;
      var net = (solarRev + otherRev) - opex - interest - principal;

      var stillOutstanding = (reBal > 0.5 || polBal > 0.5);
      var hadDebt = (rePrincipal > 0 || polPrincipal > 0);
      var phase;
      if (!hadDebt) phase = '부채없음';
      else if (principal > 0) phase = '상환(원리금)';
      else if (stillOutstanding) phase = '거치(이자만)';
      else phase = '상환완료';

      prevCum = cum;
      cum += net;
      if (bep === null && cum >= equity && net > 0) {
        var frac = (equity - prevCum) / net;
        bep = (y - 1) + clamp(frac, 0, 1);
      }
      totInt += interest; totPrin += principal; sumNet += net;
      rows.push({
        y: y, gen: gen, smpRev: smpRev, recRev: recRev, solarRev: solarRev,
        otherRev: otherRev, opex: opex, interest: interest, principal: principal,
        net: net, cum: cum - equity, cumRaw: cum, phase: phase, dep: depAnnual,
        netAfterDep: net - depAnnual
      });
    }
    if (equity <= 0) bep = 0;

    return {
      mode: mode, equity: equity, rows: rows,
      bep: bep, cumRaw: cum, cumNet: cum - equity,
      annualAvg: sumNet / 20, firstYearNet: rows[0].net,
      totalInterest: totInt, totalPrincipal: totPrin,
      roe: equity > 0 ? (sumNet / 20) / equity : null,
      buildingRent: buildingRent, roofLeaseAnnual: roofLeaseAnnual,
      opexAnnual: opexAnnual, depAnnual: depAnnual,
      solarAnnualBase: useSolar ? (m.kw * 365 * m.hours * (m.smp + (m.recRestricted ? 0 : m.weight * m.rec / 1000))) : 0
    };
  }

  function runModel(m, sc) {
    var f = fundingOf(m);
    var alt = {
      direct: runMode(m, f, 'direct', sc),
      lease: runMode(m, f, 'lease', sc),
      dual: runMode(m, f, 'dual', sc),
      dualLease: runMode(m, f, 'dualLease', sc)
    };
    return { f: f, alt: alt, sc: sc };
  }

  function bepText(b) {
    if (b === null || b === undefined) return '20년 내 미회수';
    if (b <= 0) return '즉시 회수';
    return b.toFixed(1) + '년';
  }
  function pct(v) { return (v >= 0 ? '' : '') + (v * 100).toFixed(1) + '%'; }

  /* ────────────────────────────────────────────
   * 8. 시뮬레이터 — 렌더
   * ──────────────────────────────────────────── */
  function recompute() {
    var m = state.sim;
    if (!m) return;
    var model = runModel(m, state.scenario);
    var f = model.f;
    var s = state.sim;
    var scen = SCEN[state.scenario];

    renderInvestSummary(m, f);
    renderFundingFlow(m, f);
    renderFundingTable(m, f);
    renderAltCards(m, f, model);
    renderScenarioTable(m, f);
    renderCashflow(m, model);
    updateRecWarning(m);
    updateHeroScenarioPill(scen);
  }

  function updateHeroScenarioPill(scen) {
    var p = $('#altScenarioPill');
    if (p) p.textContent = (scen ? scen.label : '기준') + ' 시나리오';
  }

  function updateRecWarning(m) {
    var w = $('#recWarning');
    if (!w) return;
    var hasSub = (m.natSubsidy > 0 || m.localSubsidy > 0 || m.recRestricted);
    w.hidden = !hasSub;
    var box = $('#simRecRestricted');
    if (box) box.checked = !!m.recRestricted;
  }

  function renderInvestSummary(m, f) {
    var el = $('#investSummary');
    if (!el) return;
    el.innerHTML = '' +
      '<div class="inv-box inv-a">' +
        '<span>① 부동산 낙찰 순실투자금</span>' +
        '<strong>' + fmtEok(f.propNet) + '</strong>' +
        '<div class="formula">낙찰가 ' + fmtEok(m.bid) + ' + 부대비용 ' + fmtEok(f.acq) + ' − 부동산 대출 ' + fmtEok(f.reLoan) + ' − 보증금 ' + fmtEok(m.deposit) + '</div>' +
        '<small>취득세 ' + m.deedRate + '% · 법무·명도 등 ' + fmtWon(m.legalFee) + ' · 부동산 대출 ' + m.reLoanRatio + '% (연 ' + m.reLoanRate + '%, 거치 ' + m.reGrace + '년·상환 ' + m.reTerm + '년)</small>' +
      '</div>' +
      '<div class="inv-box inv-b">' +
        '<span>② 태양광 설치 순자부담</span>' +
        '<strong>' + fmtEok(f.equity) + '</strong>' +
        '<div class="formula">총 사업비 ' + fmtEok(f.total) + ' − 보조금 ' + fmtEok(f.subsidySum) + ' − 정책융자 ' + fmtEok(f.loan) + '</div>' +
        '<small>총 사업비 = 설치비 ' + fmtEok(f.install) + ' + 계통연계비 ' + fmtEok(m.gridCost) + ' + 구조보강·인허가 예비비 ' + fmtEok(m.reserveCost) + ' · 정책금융 ' + m.policyLimit + '% (연 ' + m.policyRate + '%, 거치 ' + m.policyGrace + '년·상환 ' + m.policyTerm + '년)</small>' +
      '</div>' +
      '<div class="inv-box inv-total">' +
        '<span>총 순투자 금액 = ① + ②</span>' +
        '<strong>' + fmtEok(f.totalNet) + '</strong>' +
        '<div class="formula">① ' + fmtEok(f.propNet) + ' + ② ' + fmtEok(f.equity) + ' = ' + fmtWon(f.totalNet) + '</div>' +
        '<small>총 순투자 중 태양광 자기자본 비중 ' + (f.totalNet > 0 ? pct(f.equity / f.totalNet) : '—') + ' · 보조금 ' + fmtEok(f.subsidySum) + ' 반영</small>' +
      '</div>';
  }

  function flowStep(label, amount, note, cls) {
    return '<div class="flow-step ' + (cls || '') + '"><div class="fs-label">' + label + '</div><div class="fs-amount">' + fmtEok(amount) + '</div><div class="fs-note">' + note + '</div></div>';
  }
  function arrow() { return '<div class="flow-arrow" aria-hidden="true">→</div>'; }

  function renderFundingFlow(m, f) {
    var el = $('#fundingFlow');
    if (!el) return;
    el.innerHTML = '' +
      flowStep('총 사업비', f.total, '설치 ' + fmtEok(f.install) + ' + 계통 ' + fmtEok(m.gridCost) + ' + 예비 ' + fmtEok(m.reserveCost), 'fs-total') + arrow() +
      flowStep('− 국비 보조금 (' + m.natSubsidy + '%)', f.natSub, '총사업비 × ' + m.natSubsidy + '%', 'fs-sub') + arrow() +
      flowStep('− 지방비 보조 (' + m.localSubsidy + '%)', f.localSub, '(총사업비 − 국비) × ' + m.localSubsidy + '%', 'fs-sub') + arrow() +
      flowStep('= 사업자 부담액', f.ownerCost, '총사업비 − 국비 − 지방비', '') + arrow() +
      flowStep('− 정책융자 (' + m.policyLimit + '%)', f.loan, 'min(사업자 부담, 총사업비 × ' + m.policyLimit + '%)', 'fs-loan') + arrow() +
      flowStep('= 태양광 자기자본(자부담)', f.equity, '사업자 부담 − 정책융자', 'fs-equity') + arrow() +
      flowStep('+ 부동산 낙찰 순실투자금', f.propNet, '낙찰가 + 부대비용 − 부동산 대출 − 보증금', 'fs-loan') + arrow() +
      flowStep('= 총 순투자 금액', f.totalNet, '① + ②', 'fs-total');
  }

  function renderFundingTable(m, f) {
    var tbody = $('#fundingTable tbody');
    if (!tbody) return;
    var recCell = '—';
    var recRestrictNote = (m.recRestricted ? '<b style="color:#be123c">REC 발급 제한 적용 중(REC 수익 0원)</b>' : '보조금 수령 설비는 원칙적으로 REC 발급 제한 가능성 — 현재 미적용 가정');
    var rows = [
      ['1', '설치비', f.install, '예상 설치용량 ' + fmtKw(m.kw) + 'kW × 단가 ' + fmtWon(m.unitCost) + '/kW', '사용자 입력 단가 (2026 시장 참고치)', '—', '—', ''],
      ['1', '한전 계통연계비', m.gridCost, '입력값 (통상 kW당 10~15만 원 수준)', '한전 계통연계 사전검토 필요', '—', '—', ''],
      ['1', '구조보강·인허가 예비비', m.reserveCost, '입력값 (지붕 보강·인허가·감리 예비비)', '건축법 제48조 구조안전확인서 · 건축법 시행령 제118조', '—', '—', ''],
      ['1', '<strong>총 사업비 합계</strong>', f.total, '설치비 + 계통연계비 + 구조보강·인허가 예비비', '—', '—', '—', 'row-total'],
      ['2', '국비 보조금 (융복합 등)', f.natSub, '총사업비 × ' + m.natSubsidy + '%', '신재생에너지 융복합·보급사업 2026 공고 (공고별 지원비율 상이)', '지방비 보조와 병행 가능(총사업비 범위 내)', '보조금 수령 설비는 원칙적으로 REC 발급 제한 가능성(국회예산정책처 분석 등)', 'row-sub'],
      ['3', '지방비(지자체) 추가 지원', f.localSub, '(총사업비 − 국비) × ' + m.localSubsidy + '%', '지자체 조례·공모 지원사업 (포항시·경주시 등)', '국비 보조와 병행 가능(지자체 상한 확인)', '동일 — 보조금 수령 시 REC 발급 제한 가능성', 'row-sub'],
      ['4', '<strong>사업자 부담액</strong>', f.ownerCost, '총사업비 − 국비 보조 − 지방비 보조', '—', '—', '—', ''],
      ['5', '정책금융 융자 (재생에너지 금융지원사업)', f.loan, 'min(사업자 부담액, 총사업비 × ' + m.policyLimit + '%)', '기후에너지환경부 공고 제2026-311호·제2026-671호 / 중소기업 80%·중견 75%·대기업 45% / 산단·공장 우선지원 +5%p / 햇빛소득마을 최대 85% / 2027.1분기 기준 연 ' + m.policyRate + '% 변동(한국에너지공단 2026-12-29) / ' + m.policyGrace + '년 거치 ' + m.policyTerm + '년 분할 / 모듈 탄소배출 655kgCO₂/kW 이하', '보조금 차감 후 잔액 범위 내', '융자만으로는 REC 발급 제한 없음 (보조금과 구별)', 'row-loan'],
      ['6', '<strong>태양광 자기자본(자부담)</strong>', f.equity, '사업자 부담액 − 정책융자', '—', '—', recRestrictNote, 'row-equity'],
      ['7', '① 부동산 낙찰 순실투자금', f.propNet, '낙찰가 ' + fmtEok(m.bid) + ' + 취득세·법무·명도 ' + fmtEok(f.acq) + ' − 부동산 대출 ' + fmtEok(f.reLoan) + ' − 보증금 ' + fmtEok(m.deposit), '취득세율 ' + m.deedRate + '% (사용자 입력) · 법무·명도 ' + fmtWon(m.legalFee), '—', '—', ''],
      ['8', '<strong>총 순투자 금액</strong>', f.totalNet, '① 부동산 순실투자금 + ⑥ 태양광 자기자본', '—', '—', '—', 'row-total']
    ];
    tbody.innerHTML = rows.map(function (r) {
      return '<tr class="' + r[7] + '"><td>' + r[0] + '</td><td>' + r[1] + '</td><td class="num">' + fmtWon(r[2]) + '</td><td>' + r[3] + '</td><td>' + r[4] + '</td><td>' + r[5] + '</td><td>' + (r[6] === recCell ? '—' : r[6]) + '</td></tr>';
    }).join('');
  }

  function altCardHtml(key, title, sub, ic, cls, a, extra, isBest) {
    return '' +
      '<div class="alt-card ' + cls + (isBest ? ' is-best' : '') + '" data-alt="' + key + '">' +
        '<div class="alt-head">' +
          '<span class="alt-ic"><svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true"><use href="' + ic + '"/></svg></span>' +
          '<div><h4>' + title + '</h4><small>' + sub + '</small></div>' +
          (isBest ? '<span class="alt-badge">★ 최고 20년 순수익</span>' : '') +
        '</div>' +
        '<div class="alt-metrics">' +
          '<div><span>초기 순투자</span><strong>' + fmtEok(a.equity) + '</strong></div>' +
          '<div><span>연평균 순현금</span><strong class="' + (a.annualAvg >= 0 ? 'pos' : 'neg') + '">' + fmtEok(a.annualAvg) + '</strong></div>' +
          '<div><span>20년 누적 순수익</span><strong class="' + (a.cumNet >= 0 ? 'pos' : 'neg') + '">' + fmtEok(a.cumNet) + '</strong></div>' +
          '<div><span>손익분기(BEP)</span><strong>' + bepText(a.bep) + '</strong></div>' +
        '</div>' +
        '<div class="alt-detail">' +
          '<div><span>연 자기자본 수익률(ROE)</span><b>' + (a.roe === null ? '—' : pct(a.roe)) + '</b></div>' +
          '<div><span>1년차 순현금</span><b>' + fmtEok(a.firstYearNet) + '</b></div>' +
          '<div><span>20년 대출 이자 합계</span><b>' + fmtEok(a.totalInterest) + '</b></div>' +
          extra +
        '</div>' +
      '</div>';
  }

  function renderAltCards(m, f, model) {
    var el = $('#altCards');
    if (!el) return;
    var a = model.alt;
    var best = 'direct';
    var bestVal = -Infinity;
    ['direct', 'lease', 'dual', 'dualLease'].forEach(function (k) { if (a[k].cumNet > bestVal) { bestVal = a[k].cumNet; best = k; } });

    var rentNote = (m.bldgArea != null && m.bldgArea > 0) ? ('본업 임대 ' + fmtEok(a.dual.buildingRent) + '/년 (공실률 ' + m.vacancy + '%)') : '본업 임대 없음(토지형)';
    var leaseNote = '지붕·부지 임대료 ' + fmtWon(m.roofRent) + '/kW·년 × ' + fmtKw(m.kw) + 'kW' + (m.prepaid > 0 ? ' · ' + m.prepaid + '년 선지급' : '');
    var recNote = m.recRestricted ? 'REC 수익 0원(제한 가정)' : 'REC 가중치 ' + m.weight;

    var html = '' +
      altCardHtml('direct', '① 직접 설치형', '자부담 + 정책금융 + 보조금 → 발전수익', '#spi-roof', 'alt-direct', a.direct,
        '<div><span>연 발전수익(기준)</span><b>' + fmtEok(a.direct.solarAnnualBase) + '</b></div>' +
        '<div><span>연 운영비</span><b>' + fmtEok(a.direct.opexAnnual) + '</b></div>' +
        '<div><span>REC 가정</span><b>' + recNote + '</b></div>', best === 'direct') +
      altCardHtml('lease', '② 지붕·부지 임대형', '초기 투자 0원 · 연 임대료 수령', '#spi-coin', 'alt-lease', a.lease,
        '<div><span>연 임대료(평균)</span><b>' + fmtEok(a.lease.roofLeaseAnnual) + '</b></div>' +
        '<div><span>태양광 사업비·유지비</span><b>0원 (발전사업자 부담)</b></div>' +
        '<div><span>임대 조건</span><b>' + esc(leaseNote) + '</b></div>', best === 'lease') +
      altCardHtml('dual', '③ 복합 이중 수익형', '본업 임대 + 지붕 직접 발전', '#spi-building', 'alt-dual', a.dual,
        '<div><span>본업 임대수익</span><b>' + fmtEok(a.dual.buildingRent) + '</b></div>' +
        '<div><span>태양광 발전수익(기준)</span><b>' + fmtEok(a.dual.solarAnnualBase) + '</b></div>' +
        '<div><span>임대 조건</span><b>' + esc(rentNote) + '</b></div>', best === 'dual') +
      altCardHtml('dualLease', '③-B 복합(본업임대+지붕임대)', '본업 임대 + 지붕만 임대', '#spi-leaf', 'alt-dual2', a.dualLease,
        '<div><span>본업 임대수익</span><b>' + fmtEok(a.dualLease.buildingRent) + '</b></div>' +
        '<div><span>지붕 임대수익</span><b>' + fmtEok(a.dualLease.roofLeaseAnnual) + '</b></div>' +
        '<div><span>태양광 투자</span><b>0원</b></div>', best === 'dualLease');

    el.innerHTML = html;

    var adv = $('#simAdvice');
    if (adv) {
      var names = { direct: '① 직접 설치형', lease: '② 지붕·부지 임대형', dual: '③ 복합 이중 수익형', dualLease: '③-B 복합(본업임대+지붕임대)' };
      var allNeg = ['direct', 'lease', 'dual', 'dualLease'].every(function (k) { return a[k].cumNet < 0; });
      if (allNeg) {
        adv.className = 'callout callout-warn';
        adv.innerHTML = '<svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true"><use href="#spi-warn"/></svg><p><b>현재 입력 조건에서는 모든 대안의 20년 누적 순수익이 음수입니다.</b> 낙찰가가 감정가 100%(신건)이거나 부동산 대출 비중·금리가 높을 때 나타납니다. 보조금·정책금융 한도, 부동산 대출 비율·상환기간, 지붕임대 단가, 본업 임대료를 조정해 보세요.</p>';
      } else {
        adv.className = 'callout callout-info';
        adv.innerHTML = '<svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true"><use href="#spi-coin"/></svg><p>현재 조건에서 <b>' + names[best] + '</b>의 20년 누적 순수익이 가장 크고, BEP는 <b>' + bepText(a[best].bep) + '</b>입니다. 시나리오를 <b>보수</b>로 바꿔 최악의 경우도 회수 가능한지 확인해 보세요.</p>';
      }
      adv.hidden = false;
    }
  }

  function renderScenarioTable(m, f) {
    var tbody = $('#scenarioTable tbody');
    if (!tbody) return;
    var defs = [
      ['direct', '① 직접 설치형'], ['lease', '② 지붕·부지 임대형'],
      ['dual', '③ 복합 이중 수익형'], ['dualLease', '③-B 복합(본업임대+지붕임대)']
    ];
    var keys = ['conservative', 'base', 'optimistic'];
    var res = {};
    keys.forEach(function (k) { res[k] = runModel(m, k).alt; });
    tbody.innerHTML = defs.map(function (d) {
      var cells = keys.map(function (k) {
        var a = res[k][d[0]];
        var hl = (k === state.scenario) ? ' style="font-weight:900;color:#0b4a8a"' : '';
        return '<td class="num"' + hl + '>' + fmtEok(a.cumNet) + '</td><td class="num"' + hl + '>' + bepText(a.bep) + '</td>';
      }).join('');
      return '<tr data-mode="' + d[0] + '"><td><strong>' + d[1] + '</strong></td>' + cells + '</tr>';
    }).join('');
  }

  function phaseBadge(phase) {
    if (phase === '거치(이자만)') return '<span class="st st-grace">거치(이자만)</span>';
    if (phase === '상환(원리금)') return '<span class="st st-repay">상환(원리금)</span>';
    if (phase === '상환완료') return '<span class="st st-done">상환완료</span>';
    if (phase === '부채없음') return '<span class="st st-done">부채없음</span>';
    return '<span class="st">-</span>';
  }

  function renderCashflow(m, model) {
    var a = model.alt.direct;
    var tbody = $('#cashflowTable tbody');
    var sumEl = $('#cashflowSummary');
    if (sumEl) {
      sumEl.innerHTML = '' +
        '<div class="chip">초기 순투자<b>' + fmtEok(a.equity) + '</b></div>' +
        '<div class="chip">20년 누적 순현금<b>' + fmtEok(a.cumRaw) + '</b></div>' +
        '<div class="chip">20년 누적 순수익(초기 차감)<b>' + fmtEok(a.cumNet) + '</b></div>' +
        '<div class="chip">손익분기(BEP)<b>' + bepText(a.bep) + '</b></div>' +
        '<div class="chip">연평균 순현금<b>' + fmtEok(a.annualAvg) + '</b></div>' +
        '<div class="chip">1년차 순현금<b>' + fmtEok(a.firstYearNet) + '</b></div>' +
        '<div class="chip">연 자기자본 수익률<b>' + (a.roe === null ? '—' : pct(a.roe)) + '</b></div>' +
        '<div class="chip">20년 대출 이자 합계<b>' + fmtEok(a.totalInterest) + '</b></div>' +
        '<div class="chip">연 감가(비현금)<b>' + fmtEok(a.depAnnual) + '</b></div>' +
        '<div class="chip">연 운영비 구성 (유지관리+보험+안전관리자)<b>' + fmtEok(m.kw * m.om) + ' + ' + fmtEok(m.kw * m.ins) + ' + ' + fmtEok(m.safety) + '</b></div>' +
        '<div class="chip">1년차 이자 구성 (부동산+정책)<b>' + fmtEok(model.f.reLoan * m.reLoanRate / 100) + ' + ' + fmtEok(model.f.loan * m.policyRate / 100) + '</b></div>' +
        '<div class="chip">패널 효율저하<b>연 ' + m.degrade + '%</b></div>';
    }
    if (!tbody) return;
    var bepYear = (a.bep !== null && a.bep > 0) ? Math.ceil(a.bep) : -1;
    var prevCum = -a.equity;
    tbody.innerHTML = a.rows.map(function (r) {
      var cls = (r.y === bepYear) ? 'row-bep' : '';
      return '<tr class="' + cls + '">' +
        '<td>' + r.y + '년차</td>' +
        '<td>' + phaseBadge(r.phase) + '</td>' +
        '<td class="num">' + Math.round(r.gen).toLocaleString('ko-KR') + '</td>' +
        '<td class="num">' + fmtMan(r.smpRev) + '</td>' +
        '<td class="num">' + fmtMan(r.recRev) + '</td>' +
        '<td class="num">' + fmtMan(r.otherRev) + '</td>' +
        '<td class="num">' + fmtMan(r.opex) + '</td>' +
        '<td class="num">' + fmtMan(r.interest) + '</td>' +
        '<td class="num">' + fmtMan(r.principal) + '</td>' +
        '<td class="num ' + (r.net >= 0 ? 'pos' : 'neg') + '">' + fmtMan(r.net) + '</td>' +
        '<td class="num ' + (r.cum >= 0 ? 'pos' : 'neg') + '">' + fmtMan(r.cum) + '</td>' +
        '<td class="num">' + fmtMan(r.dep) + '</td>' +
      '</tr>';
    }).join('');
  }

  /* ────────────────────────────────────────────
   * 9. 가이드 탭
   * ──────────────────────────────────────────── */
  /* ────────────────────────────────────────────
   * 9-B. 3회차 점검 결과(물건 상태 변동) · 정책 업데이트 렌더
   * ──────────────────────────────────────────── */
  function renderRoundUpdate() {
    var el = $('#roundUpdate');
    var ru = D.roundUpdate;
    if (!el || !ru) return;
    var ch = (ru.changes || []).map(function (c) {
      return '<li><button type="button" class="ru-link" data-ru-open="' + esc(c.id) + '"><b>' + esc(c.caseNo) + '</b> ' + esc(c.name) + '</button><span>' + esc(c.text) + '</span></li>';
    }).join('');
    var ad = (ru.added || []).map(function (c) {
      return '<li><button type="button" class="ru-link is-new" data-ru-open="' + esc(c.id) + '"><b>' + esc(c.caseNo) + '</b> ' + esc(c.name) + '</button><span>' + esc(c.text) + '</span></li>';
    }).join('');
    var nt = (ru.noted || []).map(function (c) {
      return '<li class="ru-noted"><b>' + esc(c.caseNo) + '</b> ' + esc(c.name) + '<span>' + esc(c.text) + '</span></li>';
    }).join('');
    el.innerHTML = '<div class="ru-head"><span class="ru-badge">' + esc(ru.round) + '</span><div><h3>🔄 ' + esc(ru.date) + ' 경매 물건 상태 점검 — ' + esc(ru.headline) + '</h3><p>' + esc(ru.checked) + ' 기준 · 기존 32건 전수 재조회(변동 없음 ' + esc(ru.unchanged) + '건)</p></div></div>' +
      '<ul class="ru-list"><li class="ru-sub">변동 ' + (ru.changes || []).length + '건</li>' + ch + ad + '<li class="ru-sub">참고(미수록) ' + (ru.noted || []).length + '건</li>' + nt + '</ul>' +
      '<p class="hint">목록 조회 수치 기준이며 권리·계통연계·구조안전·현황조사서 원문은 미확인입니다. 상세 사유·매각허가 여부 등은 법원 공고문으로 확인하세요.</p>';
  }
  function renderPolicyUpdates() {
    var el = $('#policyUpdates');
    if (!el || !D.policyUpdates) return;
    el.innerHTML = D.policyUpdates.map(function (u) {
      return '<article class="pu-card tone-' + esc(u.tone) + '" data-policy="' + esc(u.id) + '">' +
        '<div class="pu-head"><span class="pu-date">' + esc(u.date) + '</span><span class="pu-tag">' + esc(u.tag) + '</span></div>' +
        '<h3>' + esc(u.title) + '</h3>' +
        '<ul>' + u.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        '<p class="pu-src">출처: ' + esc(u.source) + '</p>' +
      '</article>';
    }).join('');
  }
  function renderGuide() {
    var wrap = $('#guideList');
    if (wrap) {
      wrap.innerHTML = D.guide.map(function (g) {
        var rows = g.rows.map(function (r) {
          return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]).replace(/가중치·REC|655kgCO₂/g, function (mm) { return mm; }) + '</td></tr>';
        }).join('');
        return '<article class="guide-card" data-guide="' + esc(g.id) + '">' +
          '<div class="guide-head">' +
            '<span class="g-ic"><svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><use href="#spi-bank"/></svg></span>' +
            '<div><h3>' + esc(g.title) + '</h3><span class="g-tag">' + esc(g.tag) + '</span></div>' +
          '</div>' +
          '<table><tbody>' + rows + '</tbody></table>' +
        '</article>';
      }).join('');
    }
    renderGuideChecklist();
  }
  function renderGuideChecklist() {
    var el = $('#guideChecklist');
    if (!el) return;
    var c = state.guideChecks || {};
    el.innerHTML = D.guideChecklist.map(function (it) {
      return '<label class="check-item' + (c[it.id] ? ' is-checked' : '') + '"><input type="checkbox" data-guide-check="' + esc(it.id) + '"' + (c[it.id] ? ' checked' : '') + '><span>' + esc(it.label) + '</span></label>';
    }).join('');
    var done = D.guideChecklist.filter(function (it) { return !!c[it.id]; }).length;
    var pill = $('#guideProgressPill'); if (pill) pill.textContent = done + ' / ' + D.guideChecklist.length;
    var bar = $('#guideProgressBar'); if (bar) bar.style.width = Math.round(done / D.guideChecklist.length * 100) + '%';
  }
  function initGuide() {
    var el = $('#guideChecklist');
    if (el) el.addEventListener('change', function (e) {
      var cb = e.target;
      if (!cb || !cb.getAttribute) return;
      var id = cb.getAttribute('data-guide-check');
      if (!id) return;
      state.guideChecks[id] = cb.checked;
      saveJSON(STORE.guide, state.guideChecks);
      renderGuideChecklist();
    });
    var rst = $('#btnResetGuide');
    if (rst) rst.addEventListener('click', function () { state.guideChecks = {}; saveJSON(STORE.guide, {}); renderGuideChecklist(); toast('체크를 초기화했습니다.'); });
  }

  /* ────────────────────────────────────────────
   * 10. 리스크 12항목
   * ──────────────────────────────────────────── */
  var TAG_TO_RISK = {
    '법정지상권': 'r7', '분묘기지권': 'r7', '건물전부·토지지분': 'r7',
    '대항력 있는 임차인': 'r8', '유치권': 'r8', '경매/공매 동시': 'r8',
    '농지취득자격증명': 'r11', '맹지': 'r11', '위반건축물': 'r11'
  };
  function renderRiskSelect() {
    var sel = $('#riskListing');
    if (!sel) return;
    sel.innerHTML = '<option value="all">전체 (물건 미선택)</option>' + D.listings.map(function (l) {
      return '<option value="' + esc(l.id) + '">' + (l.emoji || '') + ' ' + esc(l.name) + '</option>';
    }).join('');
    sel.value = state.risk.listingId || 'all';
    if (sel.value !== (state.risk.listingId || 'all')) sel.value = 'all';
  }
  function renderRisk() {
    var el = $('#riskList');
    if (!el) return;
    var c = (state.risk && state.risk.checks) || {};
    var lid = state.risk.listingId || 'all';
    var l = (lid !== 'all') ? byId(lid) : null;
    el.innerHTML = D.risks.map(function (r) {
      var v = c[r.id] || '';
      var flag = '';
      if (l) {
        var hits = l.tags.filter(function (t) { return TAG_TO_RISK[t] === r.id; });
        if (hits.length) flag = '<div class="risk-flag">' + hits.map(function (h) { return '<span class="tag tag-warn">이 물건 태그: ' + esc(h) + '</span>'; }).join('') + '</div>';
      }
      return '' +
        '<div class="risk-item' + (v === 'ok' ? ' is-ok' : v === 'na' ? ' is-na' : '') + '" data-risk="' + r.id + '">' +
          '<div class="risk-main">' +
            '<div><span class="risk-group rg-' + esc(r.group) + '">' + esc(r.group) + '</span><h4>' + esc(r.title) + '</h4><span class="risk-law">' + esc(r.law) + '</span></div>' +
            '<p>' + esc(r.desc) + '</p>' + flag +
          '</div>' +
          '<div class="risk-actions">' +
            '<label class="' + (v === 'ok' ? 'is-ok' : '') + '"><input type="radio" name="rk-' + r.id + '" value="ok" data-risk-check="' + r.id + '"' + (v === 'ok' ? ' checked' : '') + '><span>확인됨</span></label>' +
            '<label class="' + (v === 'na' ? 'is-na' : '') + '"><input type="radio" name="rk-' + r.id + '" value="na" data-risk-check="' + r.id + '"' + (v === 'na' ? ' checked' : '') + '><span>해당 없음</span></label>' +
          '</div>' +
        '</div>';
    }).join('');
    var done = D.risks.filter(function (r) { return c[r.id] === 'ok' || c[r.id] === 'na'; }).length;
    var okCnt = D.risks.filter(function (r) { return c[r.id] === 'ok'; }).length;
    var naCnt = D.risks.filter(function (r) { return c[r.id] === 'na'; }).length;
    var pill = $('#riskProgressPill'); if (pill) pill.textContent = done + ' / ' + D.risks.length;
    var bar = $('#riskProgressBar'); if (bar) bar.style.width = Math.round(done / D.risks.length * 100) + '%';

    var warn = $('#riskTagWarn'); var wt = $('#riskTagWarnText');
    if (warn && wt) {
      if (l) {
        var wTags = l.tags.filter(function (t) { return TAG_WARN.indexOf(t) >= 0; });
        if (wTags.length) {
          wt.innerHTML = '<b>' + esc(l.name) + '</b> 태그: ' + esc(wTags.join(', ')) + ' — 해당 항목(' + esc(Array.from(new Set(wTags.map(function (t) { return TAG_TO_RISK[t]; }).filter(Boolean))).join(', ')) + ')을 특히 꼼꼼히 확인하세요.';
          warn.hidden = false;
        } else { warn.hidden = true; }
      } else { warn.hidden = true; }
    }
    var note = $('#riskNote');
    if (note) note.textContent = '진행률: 확인됨 ' + okCnt + ' · 해당 없음 ' + naCnt + ' · 미확인 ' + (D.risks.length - done) + ' — 체크 상태는 이 브라우저(localStorage)에 저장됩니다.';
  }
  function initRisk() {
    renderRiskSelect();
    renderRisk();
    var sel = $('#riskListing');
    if (sel) sel.addEventListener('change', function () {
      state.risk.listingId = sel.value;
      saveJSON(STORE.risk, state.risk);
      renderRisk();
    });
    var el = $('#riskList');
    if (el) el.addEventListener('change', function (e) {
      var cb = e.target;
      if (!cb || !cb.getAttribute) return;
      var id = cb.getAttribute('data-risk-check');
      if (!id) return;
      state.risk.checks = state.risk.checks || {};
      if (cb.checked) state.risk.checks[id] = cb.value;
      saveJSON(STORE.risk, state.risk);
      renderRisk();
    });
    var rst = $('#btnResetRisk');
    if (rst) rst.addEventListener('click', function () { state.risk.checks = {}; saveJSON(STORE.risk, state.risk); renderRisk(); toast('체크를 초기화했습니다.'); });
  }

  /* ────────────────────────────────────────────
   * 11. 로드맵
   * ──────────────────────────────────────────── */
  function renderRoadmap() {
    var el = $('#roadmapList');
    if (!el) return;
    el.innerHTML = D.roadmap.map(function (r) {
      return '<div class="rm-step">' +
        '<div class="rm-num">' + r.n + '</div>' +
        '<div class="rm-body"><h3>' + esc(r.title) + '</h3><p>' + esc(r.desc) + '</p>' +
        '<ul class="rm-checks">' + r.checks.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
      '</div>';
    }).join('');
  }

  /* ────────────────────────────────────────────
   * 12. 소개·출처·백업·인쇄
   * ──────────────────────────────────────────── */
  function renderSources() {
    var el = $('#sourceList');
    if (el) el.innerHTML = D.sources.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
  }

  function buildReportHtml() {
    var sim = state.sim;
    var model = sim ? runModel(sim, state.scenario) : null;
    var l = sim && sim.listingId ? byId(sim.listingId) : null;
    var saved = state.saved.map(byId).filter(Boolean);
    var riskChecks = (state.risk && state.risk.checks) || {};
    var riskDone = D.risks.filter(function (r) { return riskChecks[r.id]; }).length;
    var guideDone = D.guideChecklist.filter(function (it) { return state.guideChecks && state.guideChecks[it.id]; }).length;
    var parts = [];
    parts.push('<h1>태양광 노후든든 — 태양광 수익으로 노후가 든든하다</h1>');
    parts.push('<p class="p-muted">생성일: ' + new Date().toLocaleString('ko-KR') + ' · 기준 데이터: ' + esc(D.updated) + ' · 시나리오: ' + esc(SCEN[state.scenario].label) + '</p>');

    if (l && model) {
      parts.push('<h2>1. 검토 물건</h2>');
      parts.push('<p><b>' + esc(l.name) + '</b> · ' + esc(l.court) + ' ' + esc(l.caseNo) + ' · ' + esc(l.addr) + (l.road ? ' (' + esc(l.road) + ')' : '') + '</p>');
      parts.push('<p>감정가 ' + fmtWon(l.appraisal) + ' · 최저가 ' + fmtWon(l.minBid) + ' · 감정가 대비 ' + l.disc + '% · ' + esc(statusLabel(l)) + ' · 매각기일 ' + esc(dateLabel(l)) + ' · 태그: ' + esc(l.tags.join(', ') || '없음') + '</p>');

      parts.push('<h2>2. 총 사업비·지원금 차감 후 실제 자부담</h2>');
      var f = model.f;
      parts.push('<table><thead><tr><th>구분</th><th>금액(원)</th></tr></thead><tbody>' +
        '<tr><td>설치비</td><td>' + fmtWon(f.install) + '</td></tr>' +
        '<tr><td>한전 계통연계비</td><td>' + fmtWon(sim.gridCost) + '</td></tr>' +
        '<tr><td>구조보강·인허가 예비비</td><td>' + fmtWon(sim.reserveCost) + '</td></tr>' +
        '<tr><td>총 사업비</td><td>' + fmtWon(f.total) + '</td></tr>' +
        '<tr><td>− 국비 보조금 (' + sim.natSubsidy + '%)</td><td>' + fmtWon(f.natSub) + '</td></tr>' +
        '<tr><td>− 지방비 보조 (' + sim.localSubsidy + '%)</td><td>' + fmtWon(f.localSub) + '</td></tr>' +
        '<tr><td>= 사업자 부담액</td><td>' + fmtWon(f.ownerCost) + '</td></tr>' +
        '<tr><td>− 정책융자 (' + sim.policyLimit + '%, 연 ' + sim.policyRate + '%, ' + sim.policyGrace + '년 거치 ' + sim.policyTerm + '년 상환)</td><td>' + fmtWon(f.loan) + '</td></tr>' +
        '<tr><td>= 태양광 자기자본(자부담)</td><td>' + fmtWon(f.equity) + '</td></tr>' +
        '<tr><td>① 부동산 낙찰 순실투자금</td><td>' + fmtWon(f.propNet) + '</td></tr>' +
        '<tr><td><b>총 순투자 금액 (①+②)</b></td><td><b>' + fmtWon(f.totalNet) + '</b></td></tr>' +
        '</tbody></table>');
      parts.push('<p class="p-muted">취득세율 ' + sim.deedRate + '% · 법무·명도 ' + fmtWon(sim.legalFee) + ' · 보증금 ' + fmtWon(sim.deposit) + ' · 부동산 대출 ' + sim.reLoanRatio + '% (연 ' + sim.reLoanRate + '%, 거치 ' + sim.reGrace + '년·상환 ' + sim.reTerm + '년) · REC ' + (sim.recRestricted ? '발급 제한 적용(수익 0원)' : '가중치 ' + sim.weight) + '</p>');

      parts.push('<h2>3. 3대 수익 대안 비교 (' + SCEN[state.scenario].label + ' 시나리오)</h2>');
      parts.push('<table><thead><tr><th>대안</th><th>초기 순투자</th><th>연평균 순현금</th><th>20년 누적 순수익</th><th>BEP</th><th>연 ROE</th></tr></thead><tbody>' +
        [['direct', '① 직접 설치형'], ['lease', '② 지붕·부지 임대형'], ['dual', '③ 복합 이중 수익형'], ['dualLease', '③-B 복합(본업임대+지붕임대)']].map(function (d) {
          var a = model.alt[d[0]];
          return '<tr><td>' + d[1] + '</td><td>' + fmtEok(a.equity) + '</td><td>' + fmtEok(a.annualAvg) + '</td><td>' + fmtEok(a.cumNet) + '</td><td>' + bepText(a.bep) + '</td><td>' + (a.roe === null ? '—' : pct(a.roe)) + '</td></tr>';
        }).join('') + '</tbody></table>');

      parts.push('<h2>4. 시나리오 민감도 (20년 누적 순수익 · BEP)</h2>');
      parts.push('<table><thead><tr><th>대안</th><th>보수</th><th>기준</th><th>낙관</th></tr></thead><tbody>' +
        [['direct', '① 직접 설치형'], ['lease', '② 지붕·부지 임대형'], ['dual', '③ 복합 이중 수익형'], ['dualLease', '③-B 복합(본업+지붕임대)']].map(function (d) {
          return '<tr><td>' + d[1] + '</td>' + ['conservative', 'base', 'optimistic'].map(function (k) {
            var a = runModel(sim, k).alt[d[0]];
            return '<td>' + fmtEok(a.cumNet) + ' / ' + bepText(a.bep) + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table>');

      parts.push('<h2>5. 20년 현금흐름 — ① 직접 설치형 (단위: 만원)</h2>');
      parts.push('<table><thead><tr><th>연차</th><th>구분</th><th>발전량(kWh)</th><th>SMP</th><th>REC</th><th>기타</th><th>운영비</th><th>이자</th><th>원금</th><th>순현금</th><th>누적</th></tr></thead><tbody>' +
        model.alt.direct.rows.filter(function (r) { return r.y <= 5 || r.y % 5 === 0; }).map(function (r) {
          return '<tr><td>' + r.y + '</td><td>' + esc(r.phase) + '</td><td>' + Math.round(r.gen).toLocaleString('ko-KR') + '</td><td>' + fmtMan(r.smpRev) + '</td><td>' + fmtMan(r.recRev) + '</td><td>' + fmtMan(r.otherRev) + '</td><td>' + fmtMan(r.opex) + '</td><td>' + fmtMan(r.interest) + '</td><td>' + fmtMan(r.principal) + '</td><td>' + fmtMan(r.net) + '</td><td>' + fmtMan(r.cum) + '</td></tr>';
        }).join('') + '</tbody></table>');
    }

    parts.push('<h2>6. 리스크 12항목 체크 현황 (' + riskDone + ' / ' + D.risks.length + ')</h2>');
    parts.push('<table><thead><tr><th>항목</th><th>상태</th></tr></thead><tbody>' +
      D.risks.map(function (r) {
        var v = riskChecks[r.id];
        return '<tr><td>' + esc(r.title) + ' (' + esc(r.law) + ')</td><td>' + (v === 'ok' ? '확인됨' : v === 'na' ? '해당 없음' : '미확인') + '</td></tr>';
      }).join('') + '</tbody></table>');

    parts.push('<h2>7. 지원금 자격 체크리스트 (' + guideDone + ' / ' + D.guideChecklist.length + ')</h2>');
    parts.push('<ul>' + D.guideChecklist.map(function (it) { return '<li>' + (state.guideChecks && state.guideChecks[it.id] ? '✔ ' : '☐ ') + esc(it.label) + '</li>'; }).join('') + '</ul>');

    parts.push('<h2>8. 관심 물건 (' + saved.length + '건)</h2>');
    parts.push(saved.length ? '<table><thead><tr><th>물건</th><th>사건번호</th><th>최저가</th><th>예상 kW</th><th>매각기일</th></tr></thead><tbody>' +
      saved.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.caseNo) + '</td><td>' + fmtEok(x.minBid) + '</td><td>' + fmtKw(estKw(x).kw) + '</td><td>' + esc(x.bidDate) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p>저장된 관심 물건이 없습니다.</p>');

    parts.push('<h2>법적 고지</h2>');
    parts.push('<p class="p-muted">수익·보조금·세금 계산은 공개 법령과 참고 단가에 기반한 시뮬레이션이며 법적·세무·구조기술 검토를 대체하지 않습니다. 실제 입찰·설치 전 한전 계통연계, 구조안전확인서, 지자체 개발행위허가·조례를 반드시 확인하세요. 경매 물건 정보는 ' + esc(D.updated) + ' 조회 기준이며 변동될 수 있습니다.</p>');
    return parts.join('');
  }

  function openPrintPreview() {
    var html = buildReportHtml();
    var sheet = $('#printSheet'); if (sheet) sheet.innerHTML = html;
    var area = $('#printArea'); if (area) area.innerHTML = html;
    var ov = $('#printOverlay'); if (ov) ov.hidden = false;
  }
  function initPrint() {
    var b = $('#btnPrintReport');
    if (b) b.addEventListener('click', openPrintPreview);
    var close = $('#btnClosePrint');
    if (close) close.addEventListener('click', function () { $('#printOverlay').hidden = true; });
    var ov = $('#printOverlay');
    if (ov) ov.addEventListener('click', function (e) { if (e.target === ov) ov.hidden = true; });
    var dp = $('#btnDoPrint');
    if (dp) dp.addEventListener('click', function () {
      var area = $('#printArea'); if (area && !area.innerHTML) area.innerHTML = buildReportHtml();
      try { window.print(); } catch (e) { toast('인쇄 창을 열 수 없습니다.'); }
    });
  }

  function collectBackup() {
    return {
      app: 'solar-pension', version: D.version,
      exportedAt: new Date().toISOString(),
      saved: state.saved,
      scenario: state.scenario,
      sim: state.sim,
      risk: state.risk,
      guideChecks: state.guideChecks
    };
  }
  function applyBackup(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (Array.isArray(obj.saved)) { state.saved = obj.saved.filter(function (id) { return !!byId(id); }); saveJSON(STORE.saved, state.saved); }
    if (SCEN_OK(obj.scenario)) { state.scenario = obj.scenario; saveJSON(STORE.scenario, state.scenario); }
    if (obj.sim && typeof obj.sim === 'object') {
      var l = byId(obj.sim.listingId) || D.listings[0];
      var base = defaultsFor(l);
      Object.keys(base).forEach(function (k) { if (obj.sim[k] !== undefined) base[k] = obj.sim[k]; });
      base.isLand = (l.type === 'farmland' || l.type === 'land' || estKw(l).mode === 'land');
      base.bldgArea = l.bldg;
      state.sim = base;
      saveJSON(STORE.sim, state.sim);
    }
    if (obj.risk && typeof obj.risk === 'object') { state.risk = { listingId: obj.risk.listingId || 'all', checks: obj.risk.checks || {} }; saveJSON(STORE.risk, state.risk); }
    if (obj.guideChecks && typeof obj.guideChecks === 'object') { state.guideChecks = obj.guideChecks; saveJSON(STORE.guide, state.guideChecks); }
    return true;
  }
  function initBackup() {
    var exp = $('#btnExportJson');
    if (exp) exp.addEventListener('click', function () {
      try {
        var blob = new Blob([JSON.stringify(collectBackup(), null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        var d = new Date();
        var name = 'solar-pension-backup-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.json';
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        toast('JSON 백업 파일을 내려받았습니다.');
      } catch (e) { toast('백업 파일을 만들지 못했습니다.'); }
    });
    var fi = $('#fileImport');
    if (fi) fi.addEventListener('change', function () {
      var file = fi.files && fi.files[0];
      if (!file) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var obj = JSON.parse(String(fr.result));
          if (applyBackup(obj)) { refreshAll(); toast('백업을 가져왔습니다.'); }
          else toast('백업 형식이 아닙니다.');
        } catch (e) { toast('JSON을 읽지 못했습니다.'); }
      };
      fr.readAsText(file);
      fi.value = '';
    });
    var rst = $('#btnResetAll');
    if (rst) rst.addEventListener('click', function () {
      if (rst.getAttribute('data-armed') !== '1') {
        rst.setAttribute('data-armed', '1');
        rst.textContent = '한 번 더 누르면 전체 초기화';
        setTimeout(function () { rst.removeAttribute('data-armed'); rst.textContent = '전체 초기화'; }, 3500);
        return;
      }
      state.saved = []; state.guideChecks = {}; state.risk = { listingId: 'all', checks: {} }; state.scenario = 'base';
      state.sim = null;
      saveJSON(STORE.saved, []); saveJSON(STORE.guide, {}); saveJSON(STORE.risk, state.risk); saveJSON(STORE.scenario, 'base');
      try { localStorage.removeItem(STORE.sim); } catch (e) {}
      initSimDefault();
      refreshAll();
      rst.removeAttribute('data-armed'); rst.textContent = '전체 초기화';
      toast('전체 초기화했습니다.');
    });
  }

  /* ────────────────────────────────────────────
   * 13. 초기화
   * ──────────────────────────────────────────── */
  function topListing() {
    var best = D.listings[0], bs = -1;
    D.listings.forEach(function (l) { var sc = scoreListing(l); if (sc > bs) { bs = sc; best = l; } });
    return best;
  }
  function initSimDefault() {
    var savedSim = loadJSON(STORE.sim, null);
    var l = (savedSim && byId(savedSim.listingId)) ? byId(savedSim.listingId) : topListing();
    if (savedSim && byId(savedSim.listingId)) {
      var base = defaultsFor(l);
      Object.keys(base).forEach(function (k) { if (savedSim[k] !== undefined) base[k] = savedSim[k]; });
      base.isLand = (l.type === 'farmland' || l.type === 'land' || estKw(l).mode === 'land');
      base.bldgArea = l.bldg;
      state.sim = base;
    } else {
      state.sim = defaultsFor(l);
      state.sim.isLand = (l.type === 'farmland' || l.type === 'land' || estKw(l).mode === 'land');
      state.sim.bldgArea = l.bldg;
    }
    writeSimToDOM();
    updateSimListingHint(l);
    syncPolicyPresetLabel();
  }

  function initHero() {
    var cnt = D.listings.length;
    var sumKw = D.listings.reduce(function (a, l) { return a + estKw(l).kw; }, 0);
    var maxDisc = D.listings.reduce(function (a, l) { return Math.max(a, discountRate(l)); }, 0);
    var minDays = D.listings.reduce(function (a, l) { var d = daysLeft(l); return (d !== null && d >= 0 && d < a) ? d : a; }, 9999);
    var el;
    el = $('#statCount'); if (el) el.textContent = cnt + '건';
    el = $('#statKw'); if (el) el.textContent = Math.round(sumKw / 100) * 100 + '+';
    el = $('#statDisc'); if (el) el.textContent = maxDisc + '%';
    el = $('#statDays'); if (el) el.textContent = (minDays === 9999 ? '—' : minDays) + '일';
    el = $('#radarTotalPill'); if (el) el.textContent = cnt + '건';
  }

  function initTopActions() {
    var sh = $('#btnShare');
    if (sh) sh.addEventListener('click', function () {
      var url = location.href;
      var title = '태양광 노후든든 — 태양광 수익으로 노후가 든든하다';
      if (navigator.share) {
        navigator.share({ title: title, text: title, url: url }).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { toast('주소를 복사했습니다.'); }, function () { toast(url); });
      } else { toast(url); }
    });
    var inst = $('#btnInstall');
    if (inst) inst.addEventListener('click', function () {
      if (window.PWAInstall && window.PWAInstall.open) window.PWAInstall.open();
      else toast('브라우저 메뉴에서 「앱 설치」 또는 「홈 화면에 추가」를 선택하세요.');
    });
  }

  function initSWGuard() {
    if (!('serviceWorker' in navigator)) return;
    var hadController = !!navigator.serviceWorker.controller;
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloading) return;
      reloading = true;
      try { location.reload(); } catch (e) {}
    });
  }

  function refreshAll() {
    writeSimToDOM();
    renderRadar();
    renderGuideChecklist();
    renderRiskSelect();
    renderRisk();
    if (state.sim) recompute();
  }

  function applyGateUI() {
    var unlocked = gateUnlocked();
    var simBody = $('#simBody'), simLock = $('#simLockPanel');
    if (simBody) simBody.hidden = !unlocked;
    if (simLock) simLock.hidden = unlocked;
    if (state.detailId) closeDetail();
    renderRadar();
  }

  function initQueryTab() {
    try {
      var t0 = new URLSearchParams(location.search).get('tab');
      if (t0 && ['radar', 'lectures', 'sim', 'guide', 'risk', 'roadmap', 'about'].indexOf(t0) >= 0) {
        setTab(t0, { scroll: false });
      }
    } catch (e) { /* ignore */ }
  }

  function init() {
    initTabs();
    initQueryTab();
    initHero();
    initFilters();
    initRadarDelegation();
    initDetailModal();
    initSimListingSelect();
    initSimInputs();
    initSimDefault();
    renderRoundUpdate();
    renderPolicyUpdates();
    renderGuide();
    initGuide();
    initRisk();
    renderRoadmap();
    renderSources();
    initPrint();
    initBackup();
    initTopActions();
    initSWGuard();
    applyGateUI();
    window.addEventListener('psj-gate-change', applyGateUI);
    recompute();
    writeSimToDOM();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
