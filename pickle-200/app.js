/* ==========================================================================
   피클 활용 200% 가이드 v2.0 — app.js (자체 제작 · 의존 라이브러리 0)
   ========================================================================== */
(function () {
  'use strict';
  if (window.__p200Ready) return;

  var D = window.P200 || {};
  var IDEAS = window.P200_IDEAS || [];
  var MONEY = window.P200_MONEY || { models: [], cases: [], cautions: [] };
  var PROMPTS = window.P200_PROMPTS || [];
  var ROADMAP = window.P200_ROADMAP || [];
  var DIAG = window.P200_DIAG || { timeOptions: [], jobBoost: {} };
  var SOURCES = window.P200_SOURCES || [];
  var ABOUT = window.P200_ABOUT || {};
  var ALL = (D.items || []).concat(IDEAS);
  var BY_ID = {};
  ALL.forEach(function (it) { BY_ID[it.id] = it; });
  var PROMPT_BY_ID = {};
  PROMPTS.forEach(function (p) { PROMPT_BY_ID[p.id] = p; });

  var CAT = {};
  (D.categories || []).forEach(function (c) { CAT[c.id] = c; });
  var CAT_ORDER = ['daily', 'work', 'biz', 'estate', 'create', 'travel', 'study', 'family'];
  var JOBS = {};
  (D.jobs || []).forEach(function (j) { JOBS[j.id] = j.name; });
  var INTERESTS = {};
  (D.interests || []).forEach(function (j) { INTERESTS[j.id] = j.name; });

  var LEVEL_NAME = { 1: '입문', 2: '실전', 3: '마스터' };
  var TIME_NAME = { 1: '10분 이내', 2: '30분 전후', 3: '1시간 이상' };
  var KIND_CLASS = { '확인된 결과': 'k-ok', '작성자 주장': 'k-claim', '추정·계산': 'k-calc', '실패 사례': 'k-fail' };
  var PROMPT_CATS = [
    { id: 'all', name: '전체' }, { id: 'safety', name: '안전·규칙' }, { id: 'daily', name: '일상·생활' },
    { id: 'work', name: '직장·업무' }, { id: 'biz', name: '소상공인' }, { id: 'estate', name: '부동산' },
    { id: 'create', name: '창작·마케팅' }, { id: 'travel', name: '여행·쇼핑' }, { id: 'study', name: '학습·외국어' },
    { id: 'family', name: '시니어·가족' }
  ];
  var PAGE_SIZE = 24;

  /* ---------- 유틸 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }
  function ico(id, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function catIco(catId, cls) {
    var c = CAT[catId];
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 48 48" aria-hidden="true"><use href="#' + (c ? c.icon : 'ic-tab-cases') + '"/></svg>';
  }
  function debounce(fn, ms) {
    var t;
    return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); };
  }
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  /* ---------- 저장소 ---------- */
  var KEY = 'pickle200.v1';
  var state = { bookmarks: {}, notes: {}, checklist: {} };
  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          state.bookmarks = (o.bookmarks && typeof o.bookmarks === 'object') ? o.bookmarks : {};
          state.notes = (o.notes && typeof o.notes === 'object') ? o.notes : {};
          state.checklist = (o.checklist && typeof o.checklist === 'object') ? o.checklist : {};
        }
      }
    } catch (e) { /* 저장소 사용 불가 시 메모리로 동작 */ }
  }
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify({ app: 'pickle200', version: 1, updatedAt: new Date().toISOString(), bookmarks: state.bookmarks, notes: state.notes, checklist: state.checklist })); } catch (e) {}
  }
  function isSaved(id) { return !!state.bookmarks[id]; }
  function toggleSave(id) {
    if (state.bookmarks[id]) { delete state.bookmarks[id]; toast('저장을 해제했어요'); }
    else { state.bookmarks[id] = { ts: Date.now() }; toast('「해봤어요」에 저장했어요'); }
    saveState(); refreshSavedUI();
  }
  function refreshSavedUI() {
    $$('.case-card').forEach(function (card) {
      var id = card.getAttribute('data-id');
      var on = isSaved(id);
      card.classList.toggle('is-saved', on);
      var b = $('.cc-saved', card);
      if (on && !b) {
        var s = document.createElement('span'); s.className = 'cc-saved'; s.innerHTML = ico('ic-star') + '해봤어요'; card.appendChild(s);
      } else if (!on && b) { b.remove(); }
    });
    $$('.prompt-card').forEach(function (card) {
      var id = card.getAttribute('data-id');
      var on = isSaved(id);
      card.classList.toggle('saved', on);
      var btn = $('.star', card);
      if (btn) { btn.classList.toggle('on', on); btn.innerHTML = ico('ic-star') + (on ? '저장됨' : '저장'); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    });
    renderRecordSummary();
    renderMyBookmarks();
  }

  /* ---------- 탭 ---------- */
  var TABS = ['home', 'cases', 'money', 'prompts', 'roadmap', 'diagnose', 'biz', 'about'];
  var curTab = 'home';
  function showTab(name, opts) {
    if (TABS.indexOf(name) < 0) name = 'home';
    curTab = name;
    TABS.forEach(function (t) {
      var p = document.getElementById('panel-' + t);
      if (p) p.hidden = (t !== name);
    });
    $$('#tabbar .tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (!opts || !opts.noHash) { try { history.replaceState(null, '', '#' + name); } catch (e) { } }
    if (!opts || !opts.noScroll) {
      /* 탭 이동 시 항상 맨 위로 — 부드러운 스크롤 애니메이션에 막히지 않게 즉시 이동 */
      try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
    }
  }

  /* ---------- 공통 카드 ---------- */
  function sourceDate(it) { return (it.source && it.source.date) || ''; }
  function levelBadges(it) {
    var html = '';
    if (it.type === 'case') {
      html += '<span class="pill case">실제 공개 사례</span>';
      if (it.region === 'global') html += '<span class="pill region">해외 · ' + (it.country === 'JP' ? '일본' : it.country === 'US' ? '미국' : '글로벌') + '</span>';
      else html += '<span class="pill region">국내</span>';
    } else {
      html += '<span class="pill idea">응용 아이디어</span>';
    }
    html += '<span class="pill level">' + (LEVEL_NAME[it.level] || '입문') + '</span>';
    return html;
  }
  function cardHTML(it) {
    var c = CAT[it.cat] || { color: '#10b981', tint: '#d1fae5', name: it.cat };
    var saved = isSaved(it.id);
    var h = '';
    h += '<article class="case-card' + (it.type === 'idea' ? ' is-idea' : '') + (saved ? ' is-saved' : '') + '" data-id="' + esc(it.id) + '" tabindex="0" role="button" aria-label="' + esc(it.title) + ' 자세히 보기" style="--tint:' + c.tint + ';--cc:' + c.color + '">';
    h += '<div class="cc-top"><span class="cc-ico">' + catIco(it.cat) + '</span><div class="cc-meta"><div class="cc-badges">' + levelBadges(it) + '</div><h3>' + esc(it.title) + '</h3><span class="cc-who">' + esc(it.who || '') + '</span></div></div>';
    h += '<p class="cc-sum">' + esc(it.summary) + '</p>';
    if (it.result) h += '<div class="cc-result">✦ ' + esc(it.result) + '</div>';
    var srcName = it.type === 'case' && it.source ? it.source.name : '검증 전 응용 아이디어 · 공개 사례에서 재구성';
    h += '<div class="cc-foot"><span class="cc-src">' + esc(srcName) + (sourceDate(it) ? ' · ' + esc(sourceDate(it)) : '') + '</span><span class="cc-go">자세히 ' + ico('ic-arrow') + '</span></div>';
    if (saved) h += '<span class="cc-saved">' + ico('ic-star') + '해봤어요</span>';
    h += '</article>';
    return h;
  }
  function renderCardList(container, list) {
    if (!container) return;
    if (!list.length) {
      container.innerHTML = '<p class="empty-note">조건에 맞는 활용법이 없습니다. 검색어나 필터를 바꿔 보세요.</p>';
      return;
    }
    container.innerHTML = list.map(function (it) { return cardHTML(it); }).join('');
  }

  /* ---------- 홈 ---------- */
  function renderHome() {
    var cases = ALL.filter(function (x) { return x.type === 'case'; });
    var kr = cases.filter(function (x) { return x.region === 'kr'; });
    var gl = cases.filter(function (x) { return x.region === 'global'; });
    var sc = $('#statCases'), si = $('#statIdeas');
    if (sc) sc.textContent = cases.length;
    if (si) si.textContent = IDEAS.length;

    var roadmapSteps = ROADMAP.reduce(function (a, r) { return a + r.items.length; }, 0);
    var statData = [
      { icon: 'ic-cat-work', tint: '#d1fae5', num: cases.length, unit: '건', label: '실제 공개 사례', sub: '국내 ' + kr.length + ' · 해외 ' + gl.length, kpi: 'case', aria: '실제 공개 사례 ' + cases.length + '건 보기 — 활용법 탭에서 실제 공개 사례만 보기' },
      { icon: 'ic-cat-create', tint: '#fef9c3', num: IDEAS.length, unit: '건', label: '응용 아이디어', sub: '검증 전 시나리오', kpi: 'idea', aria: '응용 아이디어 ' + IDEAS.length + '건 보기 — 활용법 탭에서 응용 아이디어만 보기' },
      { icon: 'ic-tab-money', tint: '#fce7f3', num: MONEY.models.length, unit: '가지', label: '수익 모델', sub: '실제 사례 ' + MONEY.cases.length + '건', kpi: 'money', aria: '수익 모델 ' + MONEY.models.length + '가지 비교 — 수익화 탭 보기' },
      { icon: 'ic-tab-prompts', tint: '#e0e7ff', num: PROMPTS.length, unit: '개', label: '복사용 요청 문장', sub: '원클릭 복사', kpi: 'prompts', aria: '복사용 요청 문장 ' + PROMPTS.length + '개 — 프롬프트 탭 보기' },
      { icon: 'ic-tab-roadmap', tint: '#e0f2fe', num: roadmapSteps, unit: '단계', label: '로드맵 체크', sub: '입문 → 마스터 200%', kpi: 'roadmap', aria: '로드맵 체크 ' + roadmapSteps + '단계 — 로드맵 탭 보기' }
    ];
    var hs = $('#homeStats');
    if (hs) {
      hs.innerHTML = statData.map(function (s) {
        return '<div class="stat-card" role="button" tabindex="0" data-kpi-go="' + s.kpi + '" aria-label="' + esc(s.aria) + '" style="--tint:' + s.tint + '">' +
          '<span class="s-go" aria-hidden="true">' + ico('ic-arrow') + '</span>' +
          '<span class="s-ico">' + ico(s.icon) + '</span><strong>' + s.num + '<small>' + s.unit + '</small></strong><span class="s-label">' + s.label + '</span><span class="s-label" style="font-size:.68rem;opacity:.85">' + s.sub + '</span></div>';
      }).join('');
      /* stat icons: tab icons are 48-viewBox — wrap fixed */
      $$('#homeStats .stat-card .s-ico svg').forEach(function (svg) { svg.setAttribute('viewBox', '0 0 48 48'); });
    }

    /* 오늘의 추천 3 */
    var quickIds = ['c01', 'c34', 'c58'];
    var qp = $('#quickPicks');
    if (qp) {
      qp.innerHTML = quickIds.map(function (id) {
        var it = BY_ID[id]; if (!it) return '';
        var c = CAT[it.cat];
        return '<article class="quick-card" data-open="' + it.id + '" tabindex="0" role="button" style="--tint:' + c.tint + '">' +
          '<div class="q-top"><span class="q-ico">' + catIco(it.cat) + '</span><div><h3>' + esc(it.title) + '</h3><span class="cc-who">' + esc(it.who) + '</span></div></div>' +
          '<p>' + esc(it.summary) + '</p><div class="q-foot">' + levelBadges(it) + '<span class="q-go">요청 문장 보기 ' + ico('ic-arrow') + '</span></div></article>';
      }).join('');
      $$('#quickPicks .quick-card .q-ico svg').forEach(function (svg) { svg.setAttribute('viewBox', '0 0 48 48'); });
    }

    /* 분야별 바로가기 */
    var cg = $('#catGrid');
    if (cg) {
      cg.innerHTML = (D.categories || []).map(function (c) {
        var n = ALL.filter(function (x) { return x.cat === c.id; }).length;
        var nc = ALL.filter(function (x) { return x.cat === c.id && x.type === 'case'; }).length;
        return '<button type="button" class="cat-card" data-cat-go="' + c.id + '" style="--tint:' + c.tint + ';--cc:' + c.color + '">' +
          '<span class="c-ico">' + catIco(c.id) + '</span><strong>' + esc(c.name) + '</strong><span>' + esc(c.desc) + '</span>' +
          '<em>실제 사례 ' + nc + ' · 아이디어 ' + (n - nc) + '</em></button>';
      }).join('');
      $$('#catGrid .cat-card .c-ico svg').forEach(function (svg) { svg.setAttribute('viewBox', '0 0 48 48'); });
    }

    /* 최신 실제 공개 사례 */
    var latest = cases.slice().sort(function (a, b) {
      return String(sourceDate(b)).localeCompare(String(sourceDate(a)));
    }).slice(0, 6);
    renderCardList($('#homeLatest'), latest);
    $$('#homeLatest .case-card .cc-ico svg').forEach(function (svg) { svg.setAttribute('viewBox', '0 0 48 48'); });

    /* 수익화 미리보기 */
    var mm = $('#moneyMini');
    if (mm) {
      mm.innerHTML = '<div class="model-grid">' + MONEY.models.slice(0, 6).map(function (m) {
        return '<div class="model-card" style="--mc:' + m.color + ';--mtint:' + hexTint(m.color) + '"><div class="model-top"><span class="model-ico"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#' + m.icon + '"/></svg></span><div><h3>' + esc(m.name) + '</h3><div class="model-meta"><span class="mchip">난이도 ' + m.difficulty + '/5</span><span class="mchip">' + esc(m.cost) + '</span><span class="mchip">' + esc(m.period) + '</span></div></div></div><p class="m-how">' + esc(m.how) + '</p></div>';
      }).join('') + '</div>';
    }
  }
  function hexTint(hex) {
    var map = { '#10b981': '#d1fae5', '#f59e0b': '#fef3c7', '#ec4899': '#fce7f3', '#f97316': '#ffedd5', '#6366f1': '#e0e7ff', '#0ea5e9': '#e0f2fe' };
    return map[hex] || '#e6f6f1';
  }

  /* ---------- 활용법 백과 ---------- */
  var fstate = { type: 'all', region: 'all', cat: 'all', level: 'all', sort: 'cat', q: '', page: 1 };
  function buildCaseCatChips() {
    var box = $('#caseCatChips'); if (!box) return;
    var html = '<button type="button" class="chip active" data-cat="all">전체 분야 <small>' + ALL.length + '</small></button>';
    (D.categories || []).forEach(function (c) {
      var n = ALL.filter(function (x) { return x.cat === c.id; }).length;
      html += '<button type="button" class="chip" data-cat="' + c.id + '" style="--cc:' + c.color + '"><span class="dot"></span>' + esc(c.name) + ' <small>' + n + '</small></button>';
    });
    box.innerHTML = html;
  }
  function filteredCases() {
    var q = fstate.q.trim().toLowerCase();
    var list = ALL.filter(function (it) {
      if (fstate.type !== 'all' && it.type !== fstate.type) return false;
      if (fstate.region !== 'all') { if (it.region !== fstate.region) return false; }
      if (fstate.cat !== 'all' && it.cat !== fstate.cat) return false;
      if (fstate.level !== 'all' && String(it.level) !== String(fstate.level)) return false;
      if (q) {
        var c = CAT[it.cat];
        var hay = [it.title, it.who, it.summary, it.result, it.prompt, (it.tags || []).join(' '), it.source && it.source.name, c && c.name, JOBS[it.jobs && it.jobs[0]]].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (fstate.sort === 'recent') {
      list.sort(function (a, b) { return String(sourceDate(b)).localeCompare(String(sourceDate(a))) || a.id.localeCompare(b.id); });
    } else if (fstate.sort === 'easy') {
      list.sort(function (a, b) { return (a.level - b.level) || (a.time - b.time) || a.id.localeCompare(b.id); });
    } else {
      list.sort(function (a, b) {
        return (CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat)) || (a.type === b.type ? 0 : (a.type === 'case' ? -1 : 1)) || (a.level - b.level) || a.id.localeCompare(b.id);
      });
    }
    return list;
  }
  function renderCases() {
    var list = filteredCases();
    var shown = list.slice(0, fstate.page * PAGE_SIZE);
    renderCardList($('#caseGrid'), shown);
    $$('#caseGrid .case-card .cc-ico svg').forEach(function (svg) { svg.setAttribute('viewBox', '0 0 48 48'); });
    var allStats = list.reduce(function (a, it) { a[it.type] = (a[it.type] || 0) + 1; return a; }, {});
    var kr = list.filter(function (x) { return x.type === 'case' && x.region === 'kr'; }).length;
    var gl = list.filter(function (x) { return x.type === 'case' && x.region === 'global'; }).length;
    var cnt = $('#caseCount'), det = $('#caseCountDetail');
    if (cnt) cnt.textContent = list.length;
    if (det) det.textContent = '· 실제 공개 사례 ' + (allStats.case || 0) + '건(국내 ' + kr + ' · 해외 ' + gl + ') + 응용 아이디어 ' + (allStats.idea || 0) + '건' + (shown.length < list.length ? ' · 지금 ' + shown.length + '건 표시 중' : '');
    var lm = $('#loadMore');
    if (lm) { lm.hidden = shown.length >= list.length; lm.textContent = '더 보기 (' + (list.length - shown.length) + '건 남음)'; }
  }
  function bindCaseFilters() {
    var segT = $('#typeSeg'), segR = $('#regionSeg');
    if (segT) segT.addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn'); if (!b) return;
      fstate.type = b.getAttribute('data-type'); fstate.page = 1;
      $$('.seg-btn', segT).forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      renderCases();
    });
    if (segR) segR.addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn'); if (!b) return;
      fstate.region = b.getAttribute('data-region'); fstate.page = 1;
      $$('.seg-btn', segR).forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      renderCases();
    });
    var chips = $('#caseCatChips');
    if (chips) chips.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      fstate.cat = b.getAttribute('data-cat'); fstate.page = 1;
      $$('.chip', chips).forEach(function (x) { x.classList.toggle('active', x === b); });
      renderCases();
    });
    var lv = $('#levelSel'); if (lv) lv.addEventListener('change', function () { fstate.level = lv.value; fstate.page = 1; renderCases(); });
    var so = $('#sortSel'); if (so) so.addEventListener('change', function () { fstate.sort = so.value; fstate.page = 1; renderCases(); });
    var sc = $('#caseSearch'); if (sc) sc.addEventListener('input', debounce(function () { fstate.q = sc.value; fstate.page = 1; renderCases(); }, 180));
    var clr = $('#clearFilters'); if (clr) clr.addEventListener('click', function () { resetCaseFilters(); renderCases(); });
    var lm = $('#loadMore'); if (lm) lm.addEventListener('click', function () { fstate.page += 1; renderCases(); });
  }
  /* 검색어·지역·분야·난이도·정렬을 모두 기본값으로 되돌림 (홈 KPI 카드에서 진입할 때 이전 필터 잔상 제거) */
  function resetCaseFilters() {
    fstate = { type: 'all', region: 'all', cat: 'all', level: 'all', sort: 'cat', q: '', page: 1 };
    var sc = $('#caseSearch'); if (sc) sc.value = '';
    var lv = $('#levelSel'); if (lv) lv.value = 'all';
    var so = $('#sortSel'); if (so) so.value = 'cat';
    var segT = $('#typeSeg'); if (segT) $$('.seg-btn', segT).forEach(function (x) { var on = x.getAttribute('data-type') === 'all'; x.classList.toggle('active', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    var segR = $('#regionSeg'); if (segR) $$('.seg-btn', segR).forEach(function (x) { var on = x.getAttribute('data-region') === 'all'; x.classList.toggle('active', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    var chips = $('#caseCatChips'); if (chips) $$('.chip', chips).forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-cat') === 'all'); });
  }
  function goCasesWith(opts) {
    resetCaseFilters();
    if (opts && opts.cat) {
      fstate.cat = opts.cat;
      var chips = $('#caseCatChips');
      if (chips) $$('.chip', chips).forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-cat') === opts.cat); });
    }
    if (opts && opts.type) {
      fstate.type = opts.type;
      var segT = $('#typeSeg');
      if (segT) $$('.seg-btn', segT).forEach(function (x) { var on = x.getAttribute('data-type') === opts.type; x.classList.toggle('active', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    }
    renderCases();
    showTab('cases');
  }
  /* 홈 KPI 카드 → 해당 탭·필터로 이동 */
  function goFromKpi(kind) {
    if (kind === 'case' || kind === 'idea') { goCasesWith({ type: kind }); return; }
    if (kind === 'prompts') { resetPromptFilters(); renderPrompts(); showTab('prompts'); return; }
    if (kind === 'money' || kind === 'roadmap') { showTab(kind); return; }
  }

  /* ---------- 상세 모달 ---------- */
  var lastFocus = null;
  function openDetail(id) {
    var it = BY_ID[id]; if (!it) return;
    var c = CAT[it.cat] || { color: '#10b981', tint: '#d1fae5', name: it.cat };
    var saved = isSaved(it.id);
    var h = '';
    h += '<div class="detail-head"><span class="detail-ico" style="--tint:' + c.tint + '">' + catIco(it.cat) + '</span><div><div class="detail-badges">' + levelBadges(it) + '<span class="pill region" style="background:' + c.tint + ';color:#0b3b31;border-color:transparent">' + esc(c.name) + '</span></div><h3 class="detail-title" id="detailTitle">' + esc(it.title) + '</h3><p class="detail-who">' + esc(it.who || '') + ' · ' + TIME_NAME[it.time] + ' · 난이도 ' + (LEVEL_NAME[it.level] || '입문') + '</p></div></div>';
    if (it.result) h += '<div class="detail-sec"><div class="detail-result">✦ ' + esc(it.result) + '</div></div>';
    h += '<div class="detail-sec"><h4>' + ico('ic-spark') + '어떤 활용인가요</h4><p>' + esc(it.summary) + '</p></div>';
    if (it.steps && it.steps.length) h += '<div class="detail-sec"><h4>' + ico('ic-check') + '진행 순서</h4><ol class="detail-steps">' + it.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>';
    h += '<div class="detail-sec"><h4>' + ico('ic-copy') + '이렇게 요청해 보세요</h4><div class="detail-prompt" id="detailPrompt">' + esc(it.prompt) + '</div><div class="detail-actions" style="border-top:0;padding-top:8px;margin-top:8px"><button type="button" class="btn btn-primary" data-copy-prompt="' + esc(it.id) + '">' + ico('ic-copy') + '요청 문장 복사</button><button type="button" class="btn ' + (saved ? 'btn-lemon' : 'btn-ghost') + '" id="detailSave" data-save="' + esc(it.id) + '" aria-pressed="' + (saved ? 'true' : 'false') + '">' + ico('ic-star') + (saved ? '해봤어요 저장됨' : '해봤어요 저장') + '</button></div></div>';
    if (it.type === 'case' && it.source) {
      h += '<div class="detail-sec"><h4>' + ico('ic-link') + '출처</h4><a class="detail-source" href="' + esc(it.source.url) + '" target="_blank" rel="noopener noreferrer"><span>🔗 ' + esc(it.source.name) + '</span><span class="sd">' + esc(it.source.date) + '</span></a><p style="font-size:.76rem;color:#7b938d;margin-top:6px;font-weight:700">결과·숫자는 작성자가 공개한 값이며 이 가이드가 검증한 것이 아닙니다. 기능·화면·정책은 시점에 따라 달라질 수 있습니다.</p></div>';
    } else {
      h += '<div class="detail-sec"><h4>' + ico('ic-spark') + '구분</h4><p style="font-size:.82rem;color:#7b8278">응용 아이디어는 공개된 실제 사례에서 재구성한 <b>검증 전 시나리오</b>입니다. 직접 한 번 시험해 본 뒤 사용하세요.</p></div>';
    }
    h += '<div class="detail-sec"><h4>' + ico('ic-report') + '내 메모 (이 기기에만 저장)</h4><textarea class="detail-note" id="detailNote" data-note="' + esc(it.id) + '" placeholder="써 보고 느낀 점, 내 상황에 맞게 바꾼 문장 등을 적어 두세요.">' + esc(state.notes[it.id] || '') + '</textarea></div>';
    var body = $('#detailBody'); body.innerHTML = h;
    $$('#detailBody .detail-ico svg').forEach(function (svg) { svg.setAttribute('viewBox', '0 0 48 48'); });
    lastFocus = document.activeElement;
    openModal('#detailModal');
    var dt = $('#detailTitle'); if (dt) { dt.setAttribute('tabindex', '-1'); try { dt.focus({ preventScroll: true }); } catch (e) {} }
  }
  function openModal(sel) {
    var m = $(sel); if (!m) return;
    m.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
  function closeModal(sel) {
    var m = $(sel); if (!m) return;
    m.hidden = true;
    if (($('#detailModal') && !$('#detailModal').hidden) || ($('#installModal') && !$('#installModal').hidden)) return;
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') { try { lastFocus.focus(); } catch (e) {} }
  }

  /* ---------- 복사 ---------- */
  function copyText(text, label) {
    var ok = function () { toast('복사했어요' + (label ? ' · ' + label : '')); };
    var fail = function () {
      try {
        var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); ok();
      } catch (e) { toast('복사가 어려워요. 문장을 길게 눌러 직접 복사해 주세요.'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(fail);
    } else fail();
  }

  /* ---------- 수익화 ---------- */
  function renderMoney() {
    var intro = $('#moneyIntro'); if (intro) intro.textContent = MONEY.intro || '';
    var tb = $('#moneyTable tbody');
    if (tb) {
      tb.innerHTML = (MONEY.models || []).map(function (m) {
        var dots = ''; for (var i = 1; i <= 5; i++) dots += '<i class="' + (i <= m.difficulty ? 'on' : '') + '"></i>';
        return '<tr><td>' + esc(m.name) + '</td><td><span class="cmp-dots" aria-label="난이도 5점 중 ' + m.difficulty + '">' + dots + '</span> ' + m.difficulty + '/5</td><td>' + esc(m.cost) + '</td><td>' + esc(m.period) + '</td><td>' + esc((m.fit || []).join(' · ')) + '</td></tr>';
      }).join('');
    }
    var mg = $('#modelGrid');
    if (mg) {
      mg.innerHTML = (MONEY.models || []).map(function (m) {
        return '<article class="model-card" style="--mc:' + m.color + ';--mtint:' + hexTint(m.color) + '">' +
          '<div class="model-top"><span class="model-ico"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#' + m.icon + '"/></svg></span><div><h3>' + esc(m.name) + '</h3><div class="model-meta"><span class="mchip">난이도 ' + m.difficulty + '/5</span><span class="mchip">초기비용 ' + esc(m.cost) + '</span><span class="mchip">기간 ' + esc(m.period) + '</span><span class="mchip">' + esc((m.fit || []).join(' · ')) + '</span></div></div></div>' +
          '<p class="m-how">' + esc(m.how) + '</p>' +
          '<div class="model-evidence"><b>공개 근거</b>' + esc(m.evidence) + '</div>' +
          '<ul class="model-risks">' + (m.risks || []).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
          '<div class="model-prompt"><b>시작 요청 문장</b>' + esc(m.prompt) + '<div><button type="button" class="mini-btn mini-copy" data-copy-text="' + esc(m.id) + '">' + ico('ic-copy') + '복사</button></div></div>' +
          '</article>';
      }).join('');
    }
    var mc = $('#moneyCases');
    if (mc) {
      mc.innerHTML = (MONEY.cases || []).map(function (m) {
        var kc = KIND_CLASS[m.kind] || 'k-claim';
        return '<article class="money-case"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="kind ' + kc + '">' + esc(m.kind) + '</span><span class="pill region">' + esc(m.date) + '</span></div>' +
          '<h3>' + esc(m.title) + '</h3><div class="mc-amount">💰 ' + esc(m.amount) + '</div><p>' + esc(m.note) + '</p>' +
          '<div class="mc-foot"><span>👤 ' + esc(m.who) + '</span><a href="' + esc(m.src) + '" target="_blank" rel="noopener noreferrer">출처 보기 ↗</a></div></article>';
      }).join('');
    }
    var mcc = $('#moneyCaseCount'); if (mcc) mcc.textContent = '(' + (MONEY.cases || []).length + '건)';
    var cl = $('#moneyCautions');
    if (cl) cl.innerHTML = (MONEY.cautions || []).map(function (c) { return '<li>⚠️ ' + esc(c) + '</li>'; }).join('');
  }

  /* ---------- 프롬프트 ---------- */
  var pstate = { cat: 'all', q: '' };
  function resetPromptFilters() {
    pstate = { cat: 'all', q: '' };
    var ps = $('#promptSearch'); if (ps) ps.value = '';
    var box = $('#promptCatChips'); if (box) $$('.chip', box).forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-pcat') === 'all'); });
  }
  function renderPromptChips() {
    var box = $('#promptCatChips'); if (!box) return;
    var html = '';
    PROMPT_CATS.forEach(function (c) {
      var n = c.id === 'all' ? PROMPTS.length : PROMPTS.filter(function (p) { return p.cat === c.id; }).length;
      html += '<button type="button" class="chip' + (c.id === 'all' ? ' active' : '') + '" data-pcat="' + c.id + '">' + esc(c.name) + ' <small>' + n + '</small></button>';
    });
    box.innerHTML = html;
  }
  function filteredPrompts() {
    var q = pstate.q.trim().toLowerCase();
    return PROMPTS.filter(function (p) {
      if (pstate.cat !== 'all' && p.cat !== pstate.cat) return false;
      if (q) { var hay = [p.title, p.text, p.tip, p.src].join(' ').toLowerCase(); if (hay.indexOf(q) < 0) return false; }
      return true;
    });
  }
  function renderPrompts() {
    var list = filteredPrompts();
    var g = $('#promptGrid'); if (!g) return;
    if (!list.length) { g.innerHTML = '<p class="empty-note">조건에 맞는 요청 문장이 없습니다.</p>'; }
    else {
      g.innerHTML = list.map(function (p) {
        var on = isSaved(p.id);
        var pc = PROMPT_CATS.filter(function (c) { return c.id === p.cat; })[0];
        return '<article class="prompt-card' + (on ? ' saved' : '') + '" data-id="' + esc(p.id) + '">' +
          '<div class="prompt-top"><h3>' + esc(p.title) + '</h3><span class="pill prompt">' + esc(pc ? pc.name : p.cat) + '</span></div>' +
          '<pre class="prompt-text">' + esc(p.text) + '</pre>' +
          '<div class="prompt-tip">💡 ' + esc(p.tip) + (p.src ? ' · 출처: ' + esc(p.src) : '') + '</div>' +
          '<div class="prompt-actions"><button type="button" class="mini-btn primary copy" data-copy="' + esc(p.id) + '">' + ico('ic-copy') + '복사</button><button type="button" class="mini-btn star' + (on ? ' on' : '') + '" data-star="' + esc(p.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + ico('ic-star') + (on ? '저장됨' : '저장') + '</button></div>' +
          '</article>';
      }).join('');
    }
    var cnt = $('#promptCount'); if (cnt) cnt.textContent = list.length;
  }
  function bindPrompts() {
    var box = $('#promptCatChips');
    if (box) box.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      pstate.cat = b.getAttribute('data-pcat');
      $$('.chip', box).forEach(function (x) { x.classList.toggle('active', x === b); });
      renderPrompts();
    });
    var ps = $('#promptSearch'); if (ps) ps.addEventListener('input', debounce(function () { pstate.q = ps.value; renderPrompts(); }, 160));
  }

  /* ---------- 로드맵 ---------- */
  function rmKey(rmId, idx) { return rmId + ':' + idx; }
  function renderRoadmap() {
    var g = $('#roadmapGrid'); if (!g) return;
    g.innerHTML = ROADMAP.map(function (rm) {
      var done = rm.items.filter(function (_, i) { return state.checklist[rmKey(rm.id, i)]; }).length;
      var total = rm.items.length;
      var pct = total ? Math.round(done / total * 100) : 0;
      var tint = hexTint(rm.color);
      var items = rm.items.map(function (txt, i) {
        var key = rmKey(rm.id, i), chk = !!state.checklist[key];
        return '<li class="rm-item"><label><input type="checkbox" data-rm="' + esc(key) + '"' + (chk ? ' checked' : '') + '><span class="rm-box">' + ico('ic-check') + '</span><span class="rm-text">' + esc(txt) + '</span></label></li>';
      }).join('');
      return '<article class="rm-card' + (rm.id === 'safety' ? ' is-safety' : '') + '" data-rm-card="' + rm.id + '" style="--rc:' + rm.color + ';--rtint:' + tint + '">' +
        '<div class="rm-head"><span class="rm-ico"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#' + rm.icon + '"/></svg></span><div><h3>' + esc(rm.level) + ' — ' + esc(rm.name) + '</h3><p>' + esc(rm.desc) + '</p><span class="rm-period">' + esc(rm.period) + '</span></div></div>' +
        '<div class="rm-progress"><div class="rm-bar"><i style="width:' + pct + '%"></i></div><small>' + done + ' / ' + total + '개 완료 · ' + pct + '%</small></div>' +
        '<ul class="rm-list">' + items + '</ul></article>';
    }).join('');
    updateOverall();
  }
  function updateOverall() {
    var total = 0, done = 0;
    ROADMAP.forEach(function (rm) { rm.items.forEach(function (_, i) { total++; if (state.checklist[rmKey(rm.id, i)]) done++; }); });
    var pct = total ? Math.round(done / total * 100) : 0;
    var ring = $('#overallRing'); if (ring) ring.style.setProperty('--p', pct + '%');
    var op = $('#overallPct'); if (op) op.textContent = pct + '%';
    var od = $('#overallDetail'); if (od) od.textContent = done + ' / ' + total + '개 체크';
    ROADMAP.forEach(function (rm) {
      var card = $('[data-rm-card="' + rm.id + '"]'); if (!card) return;
      var d = rm.items.filter(function (_, i) { return state.checklist[rmKey(rm.id, i)]; }).length;
      var t = rm.items.length, p = t ? Math.round(d / t * 100) : 0;
      var bar = $('.rm-bar i', card); if (bar) bar.style.width = p + '%';
      var sm = $('.rm-progress small', card); if (sm) sm.textContent = d + ' / ' + t + '개 완료 · ' + p + '%';
    });
  }
  function bindRoadmap() {
    var g = $('#roadmapGrid');
    if (g) g.addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-rm]'); if (!cb) return;
      var key = cb.getAttribute('data-rm');
      if (cb.checked) state.checklist[key] = true; else delete state.checklist[key];
      saveState(); updateOverall(); renderRecordSummary();
      if (cb.checked) {
        var label = cb.closest('label'); var txt = label ? $('.rm-text', label) : null;
        if (txt && /마지막|완료|공유/.test(txt.textContent)) toast('좋아요! 체크 완료 ✓');
      }
    });
  }

  /* ---------- 진단 ---------- */
  var dsel = { job: null, interest: null, time: null };
  function renderDiagOptions() {
    var jb = $('#diagJobs');
    if (jb) jb.innerHTML = (D.jobs || []).map(function (j) { return '<button type="button" class="opt-chip" role="radio" aria-checked="false" data-job="' + j.id + '">' + esc(j.name) + '</button>'; }).join('');
    var ib = $('#diagInterests');
    if (ib) ib.innerHTML = (D.interests || []).map(function (j) { return '<button type="button" class="opt-chip" role="radio" aria-checked="false" data-interest="' + j.id + '">' + esc(j.name) + '</button>'; }).join('');
    var tb = $('#diagTime');
    if (tb) tb.innerHTML = (DIAG.timeOptions || []).map(function (t) { return '<button type="button" class="opt-chip" role="radio" aria-checked="false" data-time="' + t.id + '">' + esc(t.name) + ' <small>' + esc(t.desc) + '</small></button>'; }).join('');
  }
  function bindDiag() {
    function pick(container, key, attr) {
      var box = $(container); if (!box) return;
      box.addEventListener('click', function (e) {
        var b = e.target.closest('.opt-chip'); if (!b) return;
        dsel[key] = b.getAttribute(attr);
        $$('.opt-chip', box).forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      });
    }
    pick('#diagJobs', 'job', 'data-job');
    pick('#diagInterests', 'interest', 'data-interest');
    pick('#diagTime', 'time', 'data-time');
    var run = $('#diagRun');
    if (run) run.addEventListener('click', runDiagnose);
    var rs = $('#diagReset');
    if (rs) rs.addEventListener('click', function () {
      dsel = { job: null, interest: null, time: null };
      $$('#panel-diagnose .opt-chip').forEach(function (x) { x.classList.remove('active'); x.setAttribute('aria-checked', 'false'); });
      var r = $('#diagResult'); if (r) r.hidden = true;
    });
  }
  function scoreItem(it, job, interest, time) {
    var score = 0, reasons = [];
    if (it.cat === interest) { score += 3; reasons.push('관심 분야 일치'); }
    if (interest === 'money' && (it.tags || []).indexOf('money') >= 0) { score += 3; reasons.push('수익화·절약에 직접 연결'); }
    if ((it.jobs || []).indexOf(job) >= 0) { score += 2; reasons.push('내 상황(' + JOBS[job] + ')에 맞음'); }
    if (it.time <= time) { score += 1; } else { score -= 0.5; }
    if (it.time === time) { score += 1; reasons.push(TIME_NAME[time] + '에 딱 맞음'); }
    if (time === 1 && it.level === 1) { score += 1; }
    if (it.type === 'case') { score += 1; reasons.push('실제 공개 사례'); }
    if (it.time > time) reasons.push('시간이 더 있을 때 추천');
    return { score: score, reasons: reasons };
  }
  function runDiagnose() {
    if (!dsel.job || !dsel.interest || !dsel.time) { toast('세 가지를 모두 선택해 주세요'); return; }
    var t = parseInt(dsel.time, 10);
    var ranked = ALL.map(function (it) { var s = scoreItem(it, dsel.job, dsel.interest, t); return { it: it, score: s.score, reasons: s.reasons }; })
      .sort(function (a, b) { return b.score - a.score || (a.it.type === b.it.type ? 0 : (a.it.type === 'case' ? -1 : 1)) || a.it.level - b.it.level || a.it.id.localeCompare(b.it.id); })
      .slice(0, 5);
    var res = $('#diagResult'), grid = $('#diagGrid'), title = $('#diagResultTitle');
    if (title) title.textContent = JOBS[dsel.job] + ' · ' + INTERESTS[dsel.interest] + ' · 하루 ' + TIME_NAME[t] + ' → 추천 TOP 5';
    if (grid) {
      grid.innerHTML = ranked.map(function (r, i) {
        var c = CAT[r.it.cat] || { color: '#10b981', tint: '#d1fae5' };
        var saved = isSaved(r.it.id);
        return '<article class="case-card' + (r.it.type === 'idea' ? ' is-idea' : '') + (saved ? ' is-saved' : '') + '" data-id="' + esc(r.it.id) + '" tabindex="0" role="button" aria-label="' + esc(r.it.title) + ' 자세히 보기" style="--tint:' + c.tint + ';--cc:' + c.color + '">' +
          '<div class="cc-top"><span class="cc-ico">' + catIco(r.it.cat) + '</span><div class="cc-meta"><div class="cc-badges"><span class="pill">' + (i + 1) + '위</span>' + levelBadges(r.it) + '</div><h3>' + esc(r.it.title) + '</h3><span class="cc-who">' + esc(r.it.who || '') + '</span></div></div>' +
          '<p class="cc-sum">' + esc(r.it.summary) + '</p>' +
          '<div class="cc-result">추천 이유: ' + esc(r.reasons.join(' · ') || '기본 추천') + '</div>' +
          '<div class="cc-foot"><span class="cc-src">' + esc(r.it.type === 'case' && r.it.source ? r.it.source.name : '응용 아이디어') + '</span><span class="cc-go">자세히 ' + ico('ic-arrow') + '</span></div>' +
          (saved ? '<span class="cc-saved">' + ico('ic-star') + '해봤어요</span>' : '') + '</article>';
      }).join('');
      $$('#diagGrid .case-card .cc-ico svg').forEach(function (svg) { svg.setAttribute('viewBox', '0 0 48 48'); });
    }
    if (res) { res.hidden = false; try { res.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } }
  }

  /* ---------- 안내 ---------- */
  function renderAbout() {
    var w = $('#aboutWhat'); if (w) w.textContent = ABOUT.what || '';
    var h = $('#aboutHow'); if (h) h.innerHTML = (ABOUT.how || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var who = $('#aboutWho'); if (who) who.innerHTML = (ABOUT.who || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var tp = $('#aboutTips'); if (tp) tp.innerHTML = (ABOUT.tips || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var sc = $('#sourceCount'); if (sc) sc.textContent = '(' + SOURCES.length + '곳)';
    var sl = $('#sourceList');
    if (sl) {
      sl.innerHTML = SOURCES.map(function (s) {
        return '<a class="source-item" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer"><span>' + esc(s.name) + '</span><span class="d">' + esc(s.date) + '</span></a>';
      }).join('');
    }
    var ln = $('#legalNotice');
    if (ln) {
      ln.innerHTML = '<b>법적·사실 고지</b><br>· 이 가이드는 2026년 11~12월에 공개된 기사·블로그·유튜브·SNS·앱스토어 후기를 정리한 <b>비공식 사용자 가이드</b>이며 Pickle Inc.와 관계가 없습니다.<br>· 모든 사례는 공개 출처를 표시했지만, 결과·숫자·금액은 작성자의 경험이므로 누구에게나 같게 나오지 않습니다.<br>· 「응용 아이디어」 배지가 붙은 항목은 공개 사례에서 재구성한 검증 전 시나리오입니다.<br>· 수익을 보장하지 않으며, 플랫폼 약관·규정은 시점에 따라 달라집니다. 결제·예약·신청 등 최종 결정은 본인이 확인하세요.<br>· 피클의 기능·요금·사용량 한도·연동 서비스는 앱 업데이트와 지역에 따라 달라질 수 있으므로 앱 안의 최신 안내를 확인하세요.<br>· 이 페이지는 외부로 개인정보를 전송하지 않으며, 저장한 메모·체크리스트는 이 브라우저에만 저장됩니다.<br>· 자료 수집 기준일: 2026-12-23 / 버전 v2.0.0';
    }
    var ts = $('#toggleSources');
    if (ts) ts.addEventListener('click', function () {
      var list = $('#sourceList'); if (!list) return;
      list.hidden = !list.hidden;
      ts.innerHTML = list.hidden ? '펼치기 ' + ico('ic-arrow') : '접기 ' + ico('ic-arrow');
    });
  }
  function renderRecordSummary() {
    var box = $('#recordSummary'); if (!box) return;
    var bmIds = Object.keys(state.bookmarks);
    var items = bmIds.filter(function (id) { return !!BY_ID[id]; });
    var prs = bmIds.filter(function (id) { return !!PROMPT_BY_ID[id]; });
    var notes = Object.keys(state.notes).filter(function (k) { return String(state.notes[k] || '').trim().length > 0; });
    var total = 0, done = 0;
    ROADMAP.forEach(function (rm) { rm.items.forEach(function (_, i) { total++; if (state.checklist[rmKey(rm.id, i)]) done++; }); });
    box.innerHTML =
      '<div class="rec-stat"><strong>' + items.length + '</strong><span>해봤어요 저장 (활용법)</span></div>' +
      '<div class="rec-stat"><strong>' + prs.length + '</strong><span>저장한 요청 문장</span></div>' +
      '<div class="rec-stat"><strong>' + done + ' / ' + total + '</strong><span>로드맵 체크 · 메모 ' + notes.length + '개</span></div>';
  }
  function renderMyBookmarks() {
    var box = $('#myBookmarks'); if (!box) return;
    var ids = Object.keys(state.bookmarks).sort(function (a, b) { return (state.bookmarks[b].ts || 0) - (state.bookmarks[a].ts || 0); });
    if (!ids.length) {
      box.innerHTML = '<p class="my-empty">아직 저장한 활용법이 없어요. 활용법 카드를 열어 ☆ 해봤어요를 누르거나, 프롬프트 탭에서 요청 문장을 저장해 보세요. 저장한 기록은 이 기기에만 보관됩니다.</p>';
      return;
    }
    box.innerHTML = ids.map(function (id) {
      var it = BY_ID[id];
      if (it) {
        var c = CAT[it.cat] || { name: it.cat };
        return '<article class="my-bm" data-bmid="' + esc(id) + '"><div class="bm-top"><div><h4>' + esc(it.title) + '</h4><div class="bm-meta">' + (it.type === 'case' ? '실제 공개 사례' : '응용 아이디어') + ' · ' + esc(c.name) + (sourceDate(it) ? ' · ' + esc(sourceDate(it)) : '') + '</div></div><button type="button" class="mini-btn" data-open="' + esc(id) + '">열기</button></div>' +
          '<textarea data-note="' + esc(id) + '" placeholder="내 메모…">' + esc(state.notes[id] || '') + '</textarea>' +
          '<div class="bm-actions"><button type="button" class="mini-btn primary" data-copy-prompt="' + esc(id) + '">' + ico('ic-copy') + '요청 문장 복사</button><button type="button" class="mini-btn" data-unsave="' + esc(id) + '">저장 해제</button></div></article>';
      }
      var p = PROMPT_BY_ID[id];
      if (p) {
        return '<article class="my-bm" data-bmid="' + esc(id) + '"><div class="bm-top"><div><h4>' + esc(p.title) + '</h4><div class="bm-meta">요청 문장 · ' + esc(p.cat) + '</div></div></div><pre class="prompt-text" style="font-size:.8rem">' + esc(p.text) + '</pre>' +
          '<div class="bm-actions"><button type="button" class="mini-btn primary" data-copy="' + esc(p.id) + '">' + ico('ic-copy') + '복사</button><button type="button" class="mini-btn" data-unsave="' + esc(id) + '">저장 해제</button></div></article>';
      }
      return '';
    }).join('');
  }

  /* ---------- 리포트·백업 ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStamp() { var d = new Date(); return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function buildReportHTML() {
    var ids = Object.keys(state.bookmarks).sort(function (a, b) { return (state.bookmarks[b].ts || 0) - (state.bookmarks[a].ts || 0); });
    var total = 0, done = 0;
    ROADMAP.forEach(function (rm) { rm.items.forEach(function (_, i) { total++; if (state.checklist[rmKey(rm.id, i)]) done++; }); });
    var itemHtml = ids.map(function (id) {
      var it = BY_ID[id], p = PROMPT_BY_ID[id];
      if (!it && !p) return '';
      if (it) {
        var c = CAT[it.cat] || { name: it.cat };
        return '<section class="rep-item"><h3>' + esc(it.title) + '</h3><p class="rep-meta">' + (it.type === 'case' ? '실제 공개 사례' : '응용 아이디어') + ' · ' + esc(c.name) + ' · 난이도 ' + (LEVEL_NAME[it.level] || '') + ' · ' + TIME_NAME[it.time] + '</p><p>' + esc(it.summary) + '</p>' + (it.result ? '<p class="rep-result">✦ ' + esc(it.result) + '</p>' : '') + '<div class="rep-prompt"><b>요청 문장</b>' + esc(it.prompt) + '</div>' + (state.notes[id] ? '<p class="rep-note"><b>내 메모:</b> ' + esc(state.notes[id]) + '</p>' : '') + (it.source ? '<p class="rep-src">출처: <a href="' + esc(it.source.url) + '">' + esc(it.source.name) + '</a> (' + esc(it.source.date) + ')</p>' : '') + '</section>';
      }
      return '<section class="rep-item"><h3>' + esc(p.title) + '</h3><p class="rep-meta">저장한 요청 문장</p><div class="rep-prompt">' + esc(p.text) + '</div><p class="rep-src">' + esc(p.tip) + '</p></section>';
    }).join('') || '<p class="rep-empty">저장한 활용법이 없습니다.</p>';
    var roadHtml = ROADMAP.map(function (rm) {
      return '<h3 class="rep-lv">' + esc(rm.level) + ' — ' + esc(rm.name) + ' <small>(' + esc(rm.period) + ')</small></h3><ul>' + rm.items.map(function (txt, i) {
        var on = !!state.checklist[rmKey(rm.id, i)];
        return '<li>' + (on ? '☑' : '☐') + ' ' + esc(txt) + '</li>';
      }).join('') + '</ul>';
    }).join('');
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>피클 활용 200% 가이드 — 내 기록 리포트 (' + todayStamp() + ')</title><style>' +
      'body{font-family:"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;color:#12302b;background:#f1fbf7;margin:0;padding:28px 16px;line-height:1.65}' +
      '.wrap{max-width:820px;margin:0 auto;background:#fff;border:1.5px solid #d6efe6;border-radius:22px;padding:28px 26px;box-shadow:0 12px 30px rgba(15,102,86,.1)}' +
      'h1{font-size:1.6rem;margin:0 0 4px;letter-spacing:-.03em}h1 span{color:#059669}.sub{color:#5a7770;font-size:.86rem;margin:0 0 16px}' +
      '.sum{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 18px}.sum div{background:#ecfdf5;border:1.5px solid #a7f3d0;border-radius:14px;padding:10px 14px;font-weight:800;font-size:.84rem;color:#065f46}' +
      'h2{font-size:1.15rem;margin:24px 0 10px;padding-bottom:6px;border-bottom:2px solid #d6efe6}' +
      '.rep-item{border:1.5px solid #d6efe6;border-radius:16px;padding:14px 16px;margin:0 0 12px}' +
      '.rep-item h3{margin:0 0 4px;font-size:1rem}.rep-meta{margin:0 0 6px;font-size:.76rem;color:#0b8a6a;font-weight:800}' +
      '.rep-item p{margin:4px 0;font-size:.88rem}.rep-result{background:#ecfdf5;border-radius:10px;padding:6px 10px;font-weight:800;color:#065f46}' +
      '.rep-prompt{background:#f0fdfa;border:1.5px solid #99e6d3;border-radius:12px;padding:10px 12px;white-space:pre-wrap;font-size:.85rem;margin:8px 0}.rep-prompt b{display:block;font-size:.7rem;color:#0b8a6a;letter-spacing:.06em;margin-bottom:3px}' +
      '.rep-note{background:#fffbeb;border:1px dashed #fde68a;border-radius:10px;padding:7px 10px;font-size:.84rem}.rep-src{font-size:.74rem;color:#708a84;word-break:break-all}' +
      '.rep-lv{font-size:.95rem;margin:14px 0 4px}.rep-lv small{font-weight:700;color:#708a84}ul{padding-left:20px;font-size:.86rem}li{margin:3px 0}' +
      '.foot{margin-top:22px;font-size:.74rem;color:#708a84;border-top:1px dashed #c9ede2;padding-top:10px}' +
      '</style></head><body><div class="wrap"><h1>피클 활용 <span>200%</span> 가이드 — 내 기록 리포트</h1><p class="sub">생성일 ' + new Date().toLocaleString('ko-KR') + ' · 자료 기준일 ' + esc(D.meta ? D.meta.updated : '') + '</p>' +
      '<div class="sum"><div>해봤어요 ' + ids.filter(function (id) { return !!BY_ID[id]; }).length + '건</div><div>저장한 요청 문장 ' + ids.filter(function (id) { return !!PROMPT_BY_ID[id]; }).length + '건</div><div>로드맵 ' + done + ' / ' + total + '</div></div>' +
      '<h2>저장한 활용법 · 요청 문장</h2>' + itemHtml +
      '<h2>로드맵 체크리스트</h2>' + roadHtml +
      '<p class="foot">이 리포트는 「피클 활용 200% 가이드」에서 내 브라우저에 저장된 기록만으로 만들었습니다. 공개 출처를 정리한 비공식 사용자 가이드이며 Pickle Inc.와 관계없고 수익을 보장하지 않습니다.</p></div></body></html>';
  }
  function downloadBlob(filename, content, type) {
    try {
      var blob = new Blob([content], { type: type });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = filename; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
      toast(filename + ' 저장을 시작했어요');
    } catch (e) { toast('다운로드가 차단됐어요. 브라우저 설정을 확인해 주세요.'); }
  }
  function bindRecords() {
    var br = $('#btnReport'); if (br) br.addEventListener('click', function () { downloadBlob('pickle200-report-' + todayStamp() + '.html', buildReportHTML(), 'text/html;charset=utf-8'); });
    var bv = $('#btnReportView'); if (bv) bv.addEventListener('click', function () {
      try {
        var w = window.open('', '_blank');
        if (w) { w.document.write(buildReportHTML()); w.document.close(); }
        else toast('팝업이 차단됐어요. HTML 리포트 저장을 이용해 주세요.');
      } catch (e) { toast('미리보기를 열 수 없어요. HTML 리포트 저장을 이용해 주세요.'); }
    });
    var be = $('#btnExport'); if (be) be.addEventListener('click', function () {
      var payload = { app: 'pickle200', version: 1, exportedAt: new Date().toISOString(), bookmarks: state.bookmarks, notes: state.notes, checklist: state.checklist };
      downloadBlob('pickle200-backup-' + todayStamp() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    });
    var fi = $('#fileImport'); if (fi) fi.addEventListener('change', function () {
      var file = fi.files && fi.files[0]; if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var o = JSON.parse(String(reader.result));
          if (!o || typeof o !== 'object' || (!o.bookmarks && !o.notes && !o.checklist)) throw new Error('bad');
          var merge = window.confirm('JSON 백업을 불러옵니다.\n\n[확인] 지금 기록에 합치기\n[취소] 지금 기록을 백업 내용으로 덮어쓰기');
          if (merge) {
            Object.keys(o.bookmarks || {}).forEach(function (k) { if (!state.bookmarks[k]) state.bookmarks[k] = o.bookmarks[k]; });
            Object.keys(o.notes || {}).forEach(function (k) { if (!String(state.notes[k] || '').trim()) state.notes[k] = o.notes[k]; });
            Object.keys(o.checklist || {}).forEach(function (k) { if (o.checklist[k]) state.checklist[k] = true; });
          } else {
            state.bookmarks = o.bookmarks || {}; state.notes = o.notes || {}; state.checklist = o.checklist || {};
          }
          saveState(); renderCases(); renderPrompts(); renderRoadmap(); refreshSavedUI(); renderRecordSummary(); renderMyBookmarks();
          toast('백업을 복원했어요');
        } catch (e) { toast('이 파일은 피클 200% 가이드 백업이 아니에요'); }
        fi.value = '';
      };
      reader.readAsText(file);
    });
  }

  /* ---------- 전역 클릭 위임 ---------- */
  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var t = e.target;

      var tabBtn = t.closest('#tabbar .tab-btn');
      if (tabBtn) { showTab(tabBtn.getAttribute('data-tab')); return; }

      var brand = t.closest('#brandHome');
      if (brand) { showTab('home'); return; }

      var kpi = t.closest('[data-kpi-go]');
      if (kpi) { goFromKpi(kpi.getAttribute('data-kpi-go')); return; }

      var goto = t.closest('[data-goto]');
      if (goto) {
        var dest = goto.getAttribute('data-goto');
        if (dest === 'cases' && goto.getAttribute('data-filter-case') === '1') { goCasesWith({ type: 'case' }); }
        else if (dest === 'cases') { goCasesWith({}); }
        else showTab(dest);
        return;
      }

      var catGo = t.closest('[data-cat-go]');
      if (catGo) { goCasesWith({ cat: catGo.getAttribute('data-cat-go') }); return; }

      var openEl = t.closest('[data-open]');
      if (openEl) { openDetail(openEl.getAttribute('data-open')); return; }

      var card = t.closest('.case-card');
      if (card && card.getAttribute('data-id')) { openDetail(card.getAttribute('data-id')); return; }

      var copyPrompt = t.closest('[data-copy-prompt]');
      if (copyPrompt) {
        var it = BY_ID[copyPrompt.getAttribute('data-copy-prompt')];
        if (it) copyText(it.prompt, '요청 문장');
        return;
      }

      var copyBtn = t.closest('[data-copy]');
      if (copyBtn) {
        var p = PROMPT_BY_ID[copyBtn.getAttribute('data-copy')];
        if (p) copyText(p.text, p.title);
        return;
      }

      var copyTextBtn = t.closest('[data-copy-text]');
      if (copyTextBtn) {
        var mid = copyTextBtn.getAttribute('data-copy-text');
        var mm = (MONEY.models || []).filter(function (x) { return x.id === mid; })[0];
        if (mm) copyText(mm.prompt, mm.name);
        return;
      }

      var star = t.closest('[data-star]');
      if (star) { toggleSave(star.getAttribute('data-star')); return; }

      var saveBtn = t.closest('[data-save]');
      if (saveBtn) {
        var sid = saveBtn.getAttribute('data-save');
        toggleSave(sid);
        var on = isSaved(sid);
        saveBtn.classList.toggle('btn-lemon', on); saveBtn.classList.toggle('btn-ghost', !on);
        saveBtn.innerHTML = ico('ic-star') + (on ? '해봤어요 저장됨' : '해봤어요 저장');
        saveBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        return;
      }

      var unsave = t.closest('[data-unsave]');
      if (unsave) { var uid = unsave.getAttribute('data-unsave'); if (state.bookmarks[uid]) toggleSave(uid); return; }

      var go = t.closest('[data-goto-tab]');
      if (go) { showTab(go.getAttribute('data-goto-tab')); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if ($('#detailModal') && !$('#detailModal').hidden) closeModal('#detailModal');
        if ($('#installModal') && !$('#installModal').hidden) closeModal('#installModal');
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') && e.target && e.target.closest) {
        var kpiKey = e.target.closest('[data-kpi-go]');
        if (kpiKey) {
          e.preventDefault();
          goFromKpi(kpiKey.getAttribute('data-kpi-go'));
          return;
        }
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && (e.target.classList.contains('case-card') || e.target.classList.contains('quick-card'))) {
        e.preventDefault();
        var id = e.target.getAttribute('data-id') || e.target.getAttribute('data-open');
        if (id) openDetail(id);
      }
    });

    document.addEventListener('input', function (e) {
      var ta = e.target.closest('[data-note]');
      if (ta) {
        var id = ta.getAttribute('data-note');
        var v = ta.value;
        if (v && v.trim()) state.notes[id] = v; else delete state.notes[id];
        saveState();
        renderRecordSummary();
      }
    });

    var dm = $('#detailModal');
    if (dm) dm.addEventListener('click', function (e) { if (e.target === dm) closeModal('#detailModal'); });
    var dc = $('#detailClose'); if (dc) dc.addEventListener('click', function () { closeModal('#detailModal'); });

    var im = $('#installModal');
    if (im) im.addEventListener('click', function (e) { if (e.target === im) closeModal('#installModal'); });
    var ic = $('#installClose'); if (ic) ic.addEventListener('click', function () { closeModal('#installModal'); });
    var il = $('#installLater'); if (il) il.addEventListener('click', function () { closeModal('#installModal'); });
  }

  /* ---------- PWA 설치 ---------- */
  var deferredPrompt = null;
  function isStandalone() {
    try {
      if (window.navigator.standalone === true) return true;
      if (window.matchMedia) {
        if (window.matchMedia('(display-mode: standalone)').matches) return true;
        if (window.matchMedia('(display-mode: fullscreen)').matches) return true;
        if (window.matchMedia('(display-mode: minimal-ui)').matches) return true;
      }
      if (document.referrer && document.referrer.indexOf('android-app://') === 0) return true;
    } catch (e) { }
    return false;
  }
  function isInApp() {
    var ua = navigator.userAgent || '';
    return /KAKAOTALK|NAVER\(in-app\)|NAVER_INAPP|Instagram|FBAN|FBAV|FB_IAB|Line\/\d|DaumApps|; wv\)/i.test(ua);
  }
  function updateInstallUI() {
    var status = $('#installStatus'), now = $('#installNow');
    if (isStandalone()) {
      if (status) status.textContent = '지금 이미 앱처럼(독립 창) 실행 중이에요. 설치가 완료되었어요 🎉';
      if (now) now.hidden = true;
    } else if (deferredPrompt) {
      if (status) status.textContent = '이 브라우저는 설치 창을 바로 띄울 수 있어요. 아래 [지금 설치하기]를 눌러 주세요.';
      if (now) now.hidden = false;
    } else {
      if (status) status.textContent = '설치 창을 바로 띄울 수 없는 브라우저예요. 아래 순서대로 홈 화면에 추가해 주세요.';
      if (now) now.hidden = true;
    }
  }
  function openInstall() {
    updateInstallUI();
    openModal('#installModal');
  }
  function bindPWA() {
    window.addEventListener('beforeinstallprompt', function (e) {
      try { e.preventDefault(); } catch (err) { }
      deferredPrompt = e;
      updateInstallUI();
    }, { passive: false });
    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      updateInstallUI();
      closeModal('#installModal');
      toast('설치 완료! 홈 화면에서 열어 보세요 🎉');
    });
    var b1 = $('#btnInstall'); if (b1) b1.addEventListener('click', openInstall);
    var b2 = $('#heroInstall'); if (b2) b2.addEventListener('click', openInstall);
    var now = $('#installNow');
    if (now) now.addEventListener('click', function () {
      if (!deferredPrompt) { updateInstallUI(); return; }
      try {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function (choice) {
          if (choice && choice.outcome === 'accepted') toast('설치를 진행했어요');
          deferredPrompt = null; updateInstallUI();
        }).catch(function () { deferredPrompt = null; updateInstallUI(); });
      } catch (e) { deferredPrompt = null; updateInstallUI(); }
    });
    if (isInApp() && !isStandalone()) {
      var banner = $('#inappBanner');
      var dismissed = false;
      try { dismissed = sessionStorage.getItem('pickle200.inappDismissed') === '1'; } catch (e) { }
      if (banner && !dismissed) banner.hidden = false;
      var bc = $('#inappClose');
      if (bc) bc.addEventListener('click', function () {
        if (banner) banner.hidden = true;
        try { sessionStorage.setItem('pickle200.inappDismissed', '1'); } catch (e) { }
      });
    }
    updateInstallUI();
  }

  /* ---------- 서비스워커 ---------- */
  function registerSW() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    var reloaded = false;
    try { reloaded = sessionStorage.getItem('pickle200.swReloaded') === '1'; } catch (e) { }
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (reloaded) return;
      reloaded = true;
      try { sessionStorage.setItem('pickle200.swReloaded', '1'); } catch (e) { }
      try { location.reload(); } catch (e2) { }
    });
    window.addEventListener('load', function () {
      try {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
          var poke = function () { try { reg.update(); } catch (e) { } };
          poke();
          document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') poke(); });
          window.addEventListener('online', poke);
          window.addEventListener('pageshow', function () { poke(); });
          setInterval(function () { if (!document.hidden) poke(); }, 60000);
        }).catch(function () { });
      } catch (e) { }
    });
  }

  /* ---------- 초기화 ---------- */
  function init() {
    loadState();
    var m = D.meta || {};
    document.title = (m.title || '피클 활용 200% 가이드') + ' — ' + (m.subtitle || '');

    buildCaseCatChips();
    renderHome();
    bindCaseFilters();
    renderCases();
    renderMoney();
    renderPromptChips();
    bindPrompts();
    renderPrompts();
    renderRoadmap();
    bindRoadmap();
    renderDiagOptions();
    bindDiag();
    renderAbout();
    renderRecordSummary();
    renderMyBookmarks();
    bindRecords();
    bindGlobal();
    bindPWA();
    registerSW();

    var hash = (location.hash || '').replace('#', '');
    showTab(TABS.indexOf(hash) >= 0 ? hash : 'home', { noHash: true, noScroll: true });
    window.addEventListener('hashchange', function () {
      var h = (location.hash || '').replace('#', '');
      if (TABS.indexOf(h) >= 0 && h !== curTab) showTab(h, { noHash: true });
    });

    window.__p200Ready = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
