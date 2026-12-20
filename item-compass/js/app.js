/* 아이템나침반 — app.js (외부 요청 없음 · 저장은 localStorage에만) */
(function () {
  'use strict';

  var DATA = window.ITEMBUZA_DATA || { meta: {}, categories: [], keywords: [] };
  var KEYWORDS = Array.isArray(DATA.keywords) ? DATA.keywords : [];

  var CONFIG = {
    appName: '아이템나침반',
    freeOpenPeriod: true,          // 첫 1개월 전면 무료 기간
    freeDailyLookups: 5,            // 무료 플랜: 하루 키워드 조회 5회
    freeBookmarkLimit: 10,          // 무료 플랜: 북마크 10개
    proMonthly: 3900,
    proAnnualMonthly: 2900,
    targetVisitors: 100
  };

  var K = {
    bookmarks: 'itemcompass.v1.bookmarks',
    usage: 'itemcompass.v1.usage',
    roadmaps: 'itemcompass.v1.roadmaps',
    alerts: 'itemcompass.v1.alerts',
    admin: 'itemcompass.v1.adminVisits',
    alertSignup: 'itemcompass.v1.alertSignup'
  };

  var SCORE_GO = 60;
  var SCORE_NICHE = 45;

  var GRADES = {
    go: {
      key: 'go', label: '지금 들어가도 되는 키워드', shortText: '지금 들어가도 됨',
      color: '#1E7A54',
      tip: '수요 대비 경쟁이 낮아요. 지금 시작하기 좋은 키워드입니다.'
    },
    niche: {
      key: 'niche', label: '틈새 공략 키워드', shortText: '틈새 공략',
      color: '#B89352',
      tip: '수요와 경쟁이 비슷해요. 지역·대상·시즌을 좁혀 틈새로 노려 보세요.'
    },
    avoid: {
      key: 'avoid', label: '피해야 할 키워드', shortText: '피하세요',
      color: '#A9453A',
      tip: '경쟁이 수요보다 훨씬 강해요. 다른 키워드를 골라 보세요.'
    }
  };

  var STEPS = [
    {
      num: 'STEP 1', title: '소싱 — 공급처·마진 확인',
      desc: function (kw) { return '‘' + kw + '’로 검색되는 상품 10개를 골라 판매가·원가·배송비를 표로 적어 보세요. 마진이 25% 이상 남는지 확인하고, 안 되면 공급처 2~3곳을 더 비교합니다.'; }
    },
    {
      num: 'STEP 2', title: '상품등록 — 제목·사진·가격',
      desc: function (kw) { return '제목 앞쪽에 ‘' + kw + '’를 그대로 넣고, 첫 사진은 흰 배경에 상품이 크게 보이게 올리세요. 가격은 눈에 띄는 경쟁 상품보다 3~5% 낮게 시작해 반응을 봅니다.'; }
    },
    {
      num: 'STEP 3', title: '키워드 배치 — 제목·태그·상세',
      desc: function (kw) { return '‘' + kw + '’와 비슷한 키워드를 제목 앞부분·태그·상세 첫 문단에 자연스럽게 배치하세요. 상세에는 수요·경쟁 참고 지표와 추세를 근거로 고객이 얻는 이점을 적습니다.'; }
    },
    {
      num: 'STEP 4', title: '첫 판매까지 — 리뷰·광고 테스트',
      desc: function (kw) { return '첫 리뷰 3개를 먼저 모으고, 소액 광고를 3일만 테스트해 클릭당 비용을 확인하세요. 2주 안에 판매가 없으면 가격·사진을 바꾸거나 다른 키워드로 1단계부터 다시 봅니다.'; }
    }
  ];

  /* ------------------------------------------------------------ 유틸 */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function avg(arr) { return arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : 0; }
  function readJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 저장소를 못 쓰는 환경 */ }
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* ------------------------------------------------------------ 점수 */
  function scoreOf(demand, competition) {
    return Math.round(Math.sqrt(Math.max(1, demand) * Math.max(1, 100 - competition)));
  }
  function gradeOf(score) {
    return score >= SCORE_GO ? 'go' : (score >= SCORE_NICHE ? 'niche' : 'avoid');
  }
  function keyOf(item) { return item.key || item.id || ('c:' + norm(item.keyword)); }
  function snapshot(item) {
    return {
      key: keyOf(item),
      keyword: item.keyword,
      category: item.category || '직접 검색',
      demand: Number(item.demand) || 0,
      competition: Number(item.competition) || 0,
      trend: item.trend || '—',
      note: item.note || '',
      evidence: item.evidence || ''
    };
  }

  var ITEM_BY_ID = {};
  KEYWORDS.forEach(function (k) {
    k.id = k.id || ('k' + KEYWORDS.indexOf(k));
    ITEM_BY_ID[k.id] = k;
  });

  /* ------------------------------------------------------------ 상태 */
  var state = {
    category: '전체',
    grade: 'all',
    sort: 'score',
    limit: 24,
    bookmarks: [],
    alerts: [],
    roadmaps: {},
    selected: null,
    search: null,
    usage: { date: todayKey(), lookups: 0 }
  };

  var nodes = {};

  function initStorage() {
    var b = readJSON(K.bookmarks, []);
    state.bookmarks = Array.isArray(b) ? b.filter(function (x) { return x && x.key && x.keyword; }) : [];
    var a = readJSON(K.alerts, []);
    state.alerts = Array.isArray(a) ? a : [];
    var r = readJSON(K.roadmaps, {});
    state.roadmaps = (r && typeof r === 'object') ? r : {};
    var u = readJSON(K.usage, null);
    if (!u || u.date !== todayKey() || typeof u.lookups !== 'number') u = { date: todayKey(), lookups: 0 };
    state.usage = u;
  }
  function saveUsage() { writeJSON(K.usage, state.usage); }
  function canLookupFree() {
    if (CONFIG.freeOpenPeriod) return true;
    return state.usage.lookups < CONFIG.freeDailyLookups;
  }

  /* ------------------------------------------------------------ 토스트 */
  var toastTimer = null;
  function toast(msg) {
    if (!nodes.toast) return;
    nodes.toast.textContent = msg;
    nodes.toast.classList.add('show');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { nodes.toast.classList.remove('show'); }, 2600);
  }

  /* ------------------------------------------------------------ 검색 평가 */
  function heuristicEval(q) {
    var factors = ['내장 데이터에 없는 키워드 → 글자 수·단어 특성으로 추정 계산'];
    var d = 55, c = 52;
    var compact = q.replace(/\s+/g, '');
    if (compact.length >= 7) { d += 6; c -= 10; factors.push('긴 꼬리 키워드(7자 이상) → 경쟁 −10, 수요 +6'); }
    else if (compact.length <= 3) { c += 10; d += 2; factors.push('짧고 포괄적인 단어(3자 이하) → 경쟁 +10, 수요 +2'); }
    else { factors.push('보통 길이의 키워드 → 기본값 적용'); }
    var regions = ['포항', '경주', '흥해', '보문', '천북', '영일대', '울산', '부산', '대구', '서울'];
    if (regions.some(function (w) { return q.indexOf(w) !== -1; })) { d += 5; c -= 8; factors.push('지역명 포함 → 경쟁 −8, 수요 +5'); }
    var broad = ['추천', '인기', '베스트', '무료', '할인', '가성비', '최저가', '순위'];
    if (broad.some(function (w) { return q.indexOf(w) !== -1; })) { d += 4; c += 8; factors.push('범용 수식어(추천·인기 등) 포함 → 경쟁 +8, 수요 +4'); }
    var season = ['크리스마스', '겨울', '여름', '봄', '가을', '벚꽃', '단풍', '연말', '새해'];
    if (season.some(function (w) { return q.indexOf(w) !== -1; })) { d += 4; factors.push('시즌 단어 포함 → 수요 +4'); }
    return { demand: clamp(d, 15, 95), competition: clamp(c, 15, 95), factors: factors, matched: [] };
  }

  function evaluate(q) {
    var nq = norm(q);
    var exact = null;
    for (var i = 0; i < KEYWORDS.length; i++) {
      if (norm(KEYWORDS[i].keyword) === nq) { exact = KEYWORDS[i]; break; }
    }
    if (exact) {
      var factors = ['내장 데이터와 정확히 일치', '수요 지수 ' + exact.demand + ' · 경쟁 지수 ' + exact.competition];
      if (exact.evidence) factors.push(exact.evidence);
      if (exact.note) factors.push(exact.note);
      return { keyword: exact.keyword, demand: exact.demand, competition: exact.competition, factors: factors, matched: [exact], source: 'exact' };
    }
    var tokens = q.toLowerCase().split(/\s+/).filter(function (t) { return t.length >= 2; });
    var matched = KEYWORDS.filter(function (k) {
      var nk = norm(k.keyword);
      return nk.indexOf(nq) !== -1 || nq.indexOf(nk) !== -1 || tokens.some(function (t) { return nk.indexOf(t) !== -1; });
    });
    if (matched.length) {
      matched.sort(function (a, b) {
        var na = norm(a.keyword), nb = norm(b.keyword);
        var sa = (na.indexOf(nq) !== -1 ? 20 : 0) + tokens.filter(function (t) { return na.indexOf(t) !== -1; }).length - Math.abs(na.length - nq.length) * 0.1;
        var sb = (nb.indexOf(nq) !== -1 ? 20 : 0) + tokens.filter(function (t) { return nb.indexOf(t) !== -1; }).length - Math.abs(nb.length - nq.length) * 0.1;
        return sb - sa;
      });
      matched = matched.slice(0, 5);
      var d = Math.round(avg(matched.map(function (m) { return m.demand; })));
      var c = Math.round(avg(matched.map(function (m) { return m.competition; })));
      var f = [
        '내장 데이터 유사 키워드 ' + matched.length + '개 평균',
        '유사 키워드: ' + matched.map(function (m) { return m.keyword; }).join(', '),
        '평균 수요 지수 ' + d + ' · 평균 경쟁 지수 ' + c
      ];
      return { keyword: q, demand: d, competition: c, factors: f, matched: matched, source: 'similar' };
    }
    var h = heuristicEval(q);
    return { keyword: q, demand: h.demand, competition: h.competition, factors: h.factors, matched: [], source: 'heuristic' };
  }

  /* ------------------------------------------------------------ 검색 결과 렌더 */
  function metricRow(label, value, barClass) {
    var wrap = el('div', 'metric');
    var lab = document.createElement('label');
    lab.appendChild(el('span', '', label));
    lab.appendChild(el('b', '', String(value)));
    var bar = el('div', 'bar ' + barClass);
    var fill = document.createElement('i');
    fill.style.width = clamp(value, 0, 100) + '%';
    bar.appendChild(fill);
    wrap.appendChild(lab);
    wrap.appendChild(bar);
    return wrap;
  }

  function renderResult(res) {
    var card = nodes.resultCard;
    card.textContent = '';
    var score = scoreOf(res.demand, res.competition);
    var g = gradeOf(score);
    var grade = GRADES[g];

    var main = el('div', 'result-main');

    var ring = el('div', 'score-ring');
    ring.style.setProperty('--p', String(score));
    ring.style.setProperty('--ring', grade.color);
    ring.setAttribute('role', 'img');
    ring.setAttribute('aria-label', '기회점수 ' + score + '점');
    var inner = el('div', 'ring-inner');
    inner.appendChild(el('span', 'ring-num', String(score)));
    inner.appendChild(el('span', 'ring-sub', '기회점수'));
    ring.appendChild(inner);

    var info = el('div', 'result-info');
    info.appendChild(el('p', 'result-kicker', '검색 결과 · 기회점수'));
    info.appendChild(el('h2', '', res.keyword));
    var vrow = el('div', 'verdict-row');
    vrow.appendChild(el('span', 'verdict ' + g, grade.label));
    vrow.appendChild(el('span', 'result-tip', grade.tip));
    info.appendChild(vrow);

    var metrics = el('div', 'metrics');
    metrics.appendChild(metricRow('수요 지수', res.demand, 'demand'));
    metrics.appendChild(metricRow('경쟁 지수', res.competition, 'competition'));
    info.appendChild(metrics);

    main.appendChild(ring);
    main.appendChild(info);
    card.appendChild(main);

    // 액션 버튼
    var actions = el('div', 'result-actions');
    var item = {
      key: res.source === 'exact' && res.matched[0] ? res.matched[0].id : ('c:' + norm(res.keyword)),
      keyword: res.keyword,
      category: res.source === 'exact' && res.matched[0] ? res.matched[0].category : (res.matched[0] ? res.matched[0].category : '직접 검색'),
      demand: res.demand,
      competition: res.competition,
      trend: res.matched[0] ? res.matched[0].trend : '—',
      note: res.matched[0] ? res.matched[0].note : '검색으로 계산한 참고 점수 (내장 데이터 외 키워드)',
      evidence: res.matched[0] ? res.matched[0].evidence : ''
    };
    res.item = item;

    var saved = isSaved(item.key);
    var bmBtn = el('button', 'btn-primary' + (saved ? ' saved' : ''), saved ? '★ 저장됨 · 내 아이템' : '☆ 북마크에 저장');
    bmBtn.type = 'button';
    bmBtn.id = 'resBookmarkBtn';
    bmBtn.addEventListener('click', function () { toggleBookmark(item); });

    var roadBtn = el('button', 'btn-soft', '실행 로드맵 보기 →');
    roadBtn.type = 'button';
    roadBtn.addEventListener('click', function () { selectForRoadmap(item, true); });

    var detailBtn = el('button', 'btn-text detail-toggle', '경쟁 상세 분석');
    detailBtn.type = 'button';
    detailBtn.id = 'resDetailBtn';
    detailBtn.setAttribute('aria-expanded', 'false');
    detailBtn.appendChild(el('span', 'pro-tag', '프로'));
    detailBtn.appendChild(document.createTextNode(' ▾'));
    var detailPanel = el('div', 'detail-panel');
    detailPanel.id = 'resDetailPanel';
    detailPanel.hidden = true;

    var dgrid = el('div', 'detail-grid');
    function detailCell(small, strong) {
      var c = el('div', 'detail-cell');
      c.appendChild(el('small', '', small));
      c.appendChild(el('strong', '', strong));
      return c;
    }
    dgrid.appendChild(detailCell('수요 지수', String(res.demand)));
    dgrid.appendChild(detailCell('경쟁 지수', String(res.competition)));
    dgrid.appendChild(detailCell('추세', item.trend || '—'));
    dgrid.appendChild(detailCell('판정', grade.shortText));
    detailPanel.appendChild(el('h4', '', '경쟁 상세 분석 · 프로 기능 미리보기'));
    detailPanel.appendChild(dgrid);
    var sourceText = res.source === 'exact' ? '내장 데이터와 정확히 일치하는 키워드입니다.' :
      (res.source === 'similar' ? '내장 데이터의 유사 키워드 평균으로 계산했습니다.' : '내장 데이터에 없는 키워드라 단어 특성으로 추정 계산했습니다.');
    detailPanel.appendChild(el('p', 'detail-note', sourceText + (CONFIG.freeOpenPeriod ? ' 무료 오픈 기간에는 프로 기능을 무료로 열어 둡니다.' : ' 프로 플랜에서 전체 공개됩니다.')));

    detailBtn.addEventListener('click', function () {
      if (!CONFIG.freeOpenPeriod) { toast('프로 기능이에요 — 곧 유료 전환 예정입니다.'); return; }
      var open = detailPanel.hidden;
      detailPanel.hidden = !open;
      detailBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    actions.appendChild(bmBtn);
    actions.appendChild(roadBtn);
    actions.appendChild(detailBtn);
    card.appendChild(actions);
    card.appendChild(detailPanel);

    // 계산 근거
    var factors = el('div', 'result-factors');
    factors.appendChild(el('h3', '', '왜 이 점수인가요'));
    var ul = el('ul', 'factor-list');
    res.factors.forEach(function (f) { ul.appendChild(el('li', '', f)); });
    factors.appendChild(ul);
    factors.appendChild(el('p', 'factor-small', '계산 기준: 기회점수 = √(수요 지수 × (100 − 경쟁 지수)) · 수요·경쟁 지표로 계산한 참고 점수입니다. 실제 검색량 실시간 조회값이 아닙니다.'));
    card.appendChild(factors);

    // 유사 키워드
    var matchedIds = res.matched.filter(function (m) { return m && m.id; });
    if (matchedIds.length > 0 && !(res.source === 'exact' && matchedIds.length === 1 && matchedIds[0].keyword === res.keyword)) {
      var rel = el('div', 'related-box');
      rel.appendChild(el('p', '', res.source === 'exact' ? '비슷한 내장 키워드' : '내장 데이터의 유사 키워드 — 눌러서 바로 검색'));
      var chips = el('div', 'related-chips');
      matchedIds.forEach(function (m) {
        if (m.keyword === res.keyword) return;
        var b = el('button', 'chip', m.keyword);
        b.type = 'button';
        b.addEventListener('click', function () { runSearch(m.keyword); });
        chips.appendChild(b);
      });
      if (chips.children.length) { rel.appendChild(chips); card.appendChild(rel); }
    }
  }

  function renderQuotaNotice() {
    var card = nodes.resultCard;
    card.textContent = '';
    var box = el('div', 'result-factors');
    box.style.borderTop = '0';
    box.style.paddingTop = '0';
    box.appendChild(el('h3', '', '오늘의 무료 조회를 모두 사용했어요'));
    box.appendChild(el('p', 'result-tip', '무료 플랜은 하루 키워드 조회 ' + CONFIG.freeDailyLookups + '회까지예요. 내일 다시 ' + CONFIG.freeDailyLookups + '회가 열립니다. 무료 오픈 기간에는 제한 없이 쓸 수 있습니다.'));
    card.appendChild(box);
    nodes.resultPlaceholder.hidden = true;
    card.hidden = false;
  }

  /* ------------------------------------------------------------ 북마크 */
  function isSaved(key) {
    return state.bookmarks.some(function (b) { return b.key === key; });
  }

  function toggleBookmark(item) {
    var key = keyOf(item);
    var idx = -1;
    for (var i = 0; i < state.bookmarks.length; i++) { if (state.bookmarks[i].key === key) { idx = i; break; } }
    if (idx >= 0) {
      state.bookmarks.splice(idx, 1);
      writeJSON(K.bookmarks, state.bookmarks);
      toast('내 아이템 목록에서 뺐어요.');
    } else {
      if (!CONFIG.freeOpenPeriod && state.bookmarks.length >= CONFIG.freeBookmarkLimit) {
        toast('무료 플랜 북마크는 ' + CONFIG.freeBookmarkLimit + '개까지예요. 곧 프로 플랜에서 무제한으로 열려요.');
        return;
      }
      state.bookmarks.push(snapshot(item));
      writeJSON(K.bookmarks, state.bookmarks);
      toast('내 아이템 목록에 저장했어요.');
    }
    syncBookmarkUI();
  }

  function syncBookmarkUI() {
    var count = state.bookmarks.length;
    nodes.headerBookmarkCount.textContent = String(count);
    nodes.bookmarkQuota.textContent = CONFIG.freeOpenPeriod
      ? (count + '개 저장 · 오픈 기간 제한 없음')
      : (count + ' / ' + CONFIG.freeBookmarkLimit);

    // 아이템 카드 별 상태
    $all('.item-card', nodes.itemGrid).forEach(function (card) {
      var key = card.dataset.key;
      var star = $('.star-btn', card);
      if (!star) return;
      var on = isSaved(key);
      star.classList.toggle('active', on);
      star.textContent = on ? '★' : '☆';
      star.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    // 검색 결과 버튼 상태
    if (state.search && state.search.item) {
      var btn = $('#resBookmarkBtn'); // 문서 내 1개
      if (btn) {
        var on2 = isSaved(state.search.item.key);
        btn.classList.toggle('saved', on2);
        btn.textContent = on2 ? '★ 저장됨 · 내 아이템' : '☆ 북마크에 저장';
      }
    }
    renderBookmarks();
  }

  function renderBookmarks() {
    var list = nodes.bookmarkList;
    list.textContent = '';
    var empty = state.bookmarks.length === 0;
    nodes.bookmarkEmpty.classList.toggle('show', empty);
    if (empty) return;

    state.bookmarks.forEach(function (b) {
      var score = scoreOf(b.demand, b.competition);
      var g = gradeOf(score);
      var card = el('article', 'bookmark-card');
      card.dataset.key = b.key;

      var main = el('div', 'b-main');
      main.appendChild(el('span', 'cat', b.category || '직접 검색'));
      main.appendChild(el('h3', '', b.keyword));
      main.appendChild(el('p', 'b-note', b.note || '검색으로 계산한 참고 점수'));

      var nums = el('div', 'b-numbers');
      nums.appendChild(el('span', 'verdict ' + g, GRADES[g].shortText));
      var bs = el('span', 'b-score');
      bs.appendChild(document.createTextNode(String(score)));
      bs.appendChild(el('small', '', '점'));
      nums.appendChild(bs);

      var acts = el('div', 'b-actions');
      var road = el('button', 'btn-text', '실행 로드맵 →');
      road.type = 'button'; road.dataset.action = 'roadmap';
      var alerted = state.alerts.indexOf(b.key) !== -1;
      var alertBtn = el('button', 'btn-text' + (alerted ? ' alerted' : ''), alerted ? '알림 예약됨 ✓' : '키워드 알림 예약');
      alertBtn.type = 'button'; alertBtn.dataset.action = 'alert';
      var rm = el('button', 'btn-text danger', '삭제');
      rm.type = 'button'; rm.dataset.action = 'remove';
      acts.appendChild(road); acts.appendChild(alertBtn); acts.appendChild(rm);

      card.appendChild(main);
      card.appendChild(nums);
      card.appendChild(acts);
      list.appendChild(card);
    });
  }

  function onBookmarkListClick(e) {
    var btn = e.target.closest('button[data-action]');
    if (!btn) return;
    var card = btn.closest('.bookmark-card');
    if (!card) return;
    var key = card.dataset.key;
    var b = null;
    for (var i = 0; i < state.bookmarks.length; i++) { if (state.bookmarks[i].key === key) { b = state.bookmarks[i]; break; } }
    if (!b) return;
    var action = btn.dataset.action;
    if (action === 'remove') {
      toggleBookmark(b);
    } else if (action === 'roadmap') {
      selectForRoadmap(b, true);
    } else if (action === 'alert') {
      if (!CONFIG.freeOpenPeriod) { toast('키워드 알림은 프로 기능이에요 — 곧 유료 전환 예정입니다.'); return; }
      var idx = state.alerts.indexOf(key);
      if (idx >= 0) { state.alerts.splice(idx, 1); toast('키워드 알림 예약을 해제했어요.'); }
      else { state.alerts.push(key); toast('알림 예약을 저장했어요. (이 브라우저에만 저장 · 실제 발송 전)'); }
      writeJSON(K.alerts, state.alerts);
      renderBookmarks();
    }
  }

  /* ------------------------------------------------------------ 아이템 목록 */
  function filteredItems() {
    var list = KEYWORDS.filter(function (k) {
      if (state.category !== '전체' && k.category !== state.category) return false;
      if (state.grade !== 'all') {
        if (gradeOf(scoreOf(k.demand, k.competition)) !== state.grade) return false;
      }
      return true;
    });
    list.sort(function (a, b) {
      if (state.sort === 'demand') return b.demand - a.demand || scoreOf(b.demand, b.competition) - scoreOf(a.demand, a.competition);
      if (state.sort === 'competition') return a.competition - b.competition || scoreOf(b.demand, b.competition) - scoreOf(a.demand, a.competition);
      if (state.sort === 'name') return a.keyword.localeCompare(b.keyword, 'ko');
      return scoreOf(b.demand, b.competition) - scoreOf(a.demand, a.competition) || b.demand - a.demand;
    });
    return list;
  }

  function trendClass(trend) {
    if (trend === '상승') return 'up';
    if (trend === '하락') return 'down';
    return '';
  }

  function buildItemCard(k) {
    var s = scoreOf(k.demand, k.competition);
    var g = gradeOf(s);
    var card = el('article', 'item-card grade-' + g);
    card.dataset.key = k.id;

    var top = el('div', 'item-top');
    top.appendChild(el('span', 'cat', k.category));
    top.appendChild(el('span', 'trend ' + trendClass(k.trend), '추세 ' + (k.trend || '—')));

    var title = el('h3', 'item-kw', k.keyword);

    var row = el('div', 'item-score-row');
    var badge = el('div', 'score-badge');
    badge.appendChild(el('strong', '', String(s)));
    badge.appendChild(el('span', '', '기회점수'));
    row.appendChild(badge);
    row.appendChild(el('span', 'verdict ' + g, GRADES[g].shortText));

    var mini = el('div', 'mini-metrics');
    mini.appendChild(el('span', '', '수요 ' + k.demand));
    mini.appendChild(el('span', '', '경쟁 ' + k.competition));

    var note = el('p', 'item-note', k.note || '');

    var actions = el('div', 'item-actions');
    var road = el('button', 'btn-text', '실행 로드맵 →');
    road.type = 'button'; road.dataset.action = 'roadmap';
    var on = isSaved(k.id);
    var star = el('button', 'star-btn' + (on ? ' active' : ''), on ? '★' : '☆');
    star.type = 'button'; star.dataset.action = 'bookmark';
    star.setAttribute('aria-label', k.keyword + ' 북마크');
    star.setAttribute('aria-pressed', on ? 'true' : 'false');
    actions.appendChild(road);
    actions.appendChild(star);

    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(row);
    card.appendChild(mini);
    card.appendChild(note);
    card.appendChild(actions);
    return card;
  }

  function renderItems(reset) {
    if (reset) state.limit = 24;
    var list = filteredItems();
    var grid = nodes.itemGrid;
    grid.textContent = '';
    var slice = list.slice(0, state.limit);
    var frag = document.createDocumentFragment();
    slice.forEach(function (k) { frag.appendChild(buildItemCard(k)); });
    grid.appendChild(frag);

    var total = KEYWORDS.length;
    nodes.itemsCount.textContent = '전체 ' + total + '개 중 ' + slice.length + '개 표시 · 조건에 맞는 키워드 ' + list.length + '개';
    if (list.length > slice.length) {
      nodes.loadMoreWrap.style.display = 'flex';
      nodes.loadMoreBtn.textContent = '더 보기 (+' + Math.min(24, list.length - slice.length) + '개)';
    } else {
      nodes.loadMoreWrap.style.display = 'none';
    }
  }

  function renderCategoryChips() {
    var wrap = nodes.categoryChips;
    wrap.textContent = '';
    var cats = ['전체'].concat(Array.isArray(DATA.categories) ? DATA.categories : []);
    cats.forEach(function (c) {
      var b = el('button', 'chip' + (state.category === c ? ' active' : ''), c);
      b.type = 'button';
      b.dataset.cat = c;
      b.setAttribute('aria-pressed', state.category === c ? 'true' : 'false');
      wrap.appendChild(b);
    });
  }

  /* ------------------------------------------------------------ 로드맵 */
  function selectForRoadmap(item, shouldScroll) {
    state.selected = snapshot(item);
    renderRoadmap();
    if (shouldScroll && nodes.roadmapSection) {
      nodes.roadmapSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function getChecks(key) {
    var arr = state.roadmaps[key];
    if (!Array.isArray(arr) || arr.length !== STEPS.length) arr = STEPS.map(function () { return false; });
    return arr;
  }

  function renderRoadmap() {
    var sel = state.selected;
    if (!sel) return;
    var score = scoreOf(sel.demand, sel.competition);
    var g = gradeOf(score);
    nodes.roadmapKeyword.textContent = sel.keyword;
    nodes.roadmapMeta.textContent = (sel.category || '직접 검색') + ' · 기회점수 ' + score + '점 · ' + GRADES[g].shortText + ' · 수요 ' + sel.demand + ' · 경쟁 ' + sel.competition;

    var checks = getChecks(sel.key);
    var list = nodes.roadmapSteps;
    list.textContent = '';
    STEPS.forEach(function (st, i) {
      var li = el('li', 'step' + (checks[i] ? ' done' : ''));
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = 'step-' + i;
      cb.checked = !!checks[i];
      cb.dataset.step = String(i);
      var body = el('div', 'step-body');
      var head = el('div', 'step-head');
      head.appendChild(el('span', 'step-num', st.num));
      head.appendChild(el('label', 'step-title', st.title));
      head.firstChild.nextSibling.setAttribute('for', 'step-' + i);
      body.appendChild(head);
      body.appendChild(el('p', 'step-desc', st.desc(sel.keyword)));
      li.appendChild(cb);
      li.appendChild(body);
    list.appendChild(li);
    });
    updateRoadmapProgress(checks);

    // 같은 카테고리 추천
    var nextWrap = nodes.roadmapNext;
    nextWrap.textContent = '';
    var nexts = KEYWORDS.filter(function (k) {
      return k.category === sel.category && norm(k.keyword) !== norm(sel.keyword) && gradeOf(scoreOf(k.demand, k.competition)) === 'go';
    }).sort(function (a, b) { return scoreOf(b.demand, b.competition) - scoreOf(a.demand, a.competition); }).slice(0, 3);
    if (nexts.length === 0) {
      nextWrap.appendChild(el('span', 'chips-label', '이 카테고리에는 더 추천할 키워드가 없어요.'));
    } else {
      nexts.forEach(function (k) {
        var b = el('button', 'chip', k.keyword + ' · ' + scoreOf(k.demand, k.competition) + '점');
        b.type = 'button';
        b.dataset.nextKey = k.id;
        nextWrap.appendChild(b);
      });
    }
  }

  function updateRoadmapProgress(checks) {
    var done = checks.filter(Boolean).length;
    nodes.roadmapProgressText.textContent = done + ' / ' + STEPS.length + ' 단계 완료';
    nodes.roadmapProgressBar.style.width = (done / STEPS.length * 100) + '%';
  }

  /* ------------------------------------------------------------ 내보내기 · 알림 등 */
  function csvCell(v) { return '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"'; }

  function exportCsv() {
    if (!CONFIG.freeOpenPeriod) { toast('엑셀(CSV) 내보내기는 프로 기능이에요 — 곧 유료 전환 예정입니다.'); return; }
    if (state.bookmarks.length === 0) { toast('먼저 저장할 아이템을 골라 주세요.'); return; }
    var rows = [['키워드', '카테고리', '수요 지수', '경쟁 지수', '기회점수', '판정', '메모']];
    state.bookmarks.forEach(function (b) {
      var sc = scoreOf(b.demand, b.competition);
      rows.push([b.keyword, b.category, b.demand, b.competition, sc, GRADES[gradeOf(sc)].shortText, b.note || '']);
    });
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '아이템나침반_내아이템목록.csv';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 600);
    toast('엑셀(CSV) 파일로 내려받았어요.');
  }

  /* 관리자용 로컬 카운터 / 전환 게이지 */
  function getAdminCount() {
    var n = readJSON(K.admin, 0);
    n = Number(n);
    if (!isFinite(n)) n = 0;
    return clamp(Math.round(n), 0, CONFIG.targetVisitors);
  }
  function renderVisitor() {
    var n = getAdminCount();
    if (n > 0) {
      nodes.visitorCountText.textContent = n + ' / ' + CONFIG.targetVisitors + '명';
      nodes.visitorSubText.textContent = '로컬 테스트 카운터 기준 · 실제 집계 아님';
      nodes.visitorGaugeFill.style.width = clamp(n / CONFIG.targetVisitors * 100, 0, 100) + '%';
    } else {
      nodes.visitorCountText.textContent = '집계 준비 중';
      nodes.visitorSubText.textContent = '실제 방문자 집계 전';
      nodes.visitorGaugeFill.style.width = '0%';
    }
    nodes.adminCount.textContent = String(n);
  }

  /* 무료 오픈 알림 (로컬 시연) */
  function refreshAlertStatus() {
    var saved = readJSON(K.alertSignup, null);
    var on = !!(saved && saved.saved);
    if (on) {
      nodes.alertStatus.textContent = '알림 신청됨 · 이 브라우저에만 저장됨 (실제 발송 없음)';
      nodes.alertStatus.classList.add('saved');
      nodes.alertCtaStatus.textContent = '알림 신청됨 · 로컬 저장';
      nodes.alertCtaStatus.classList.add('saved');
      nodes.alertSaveBtn.textContent = '알림 신청 저장됨 ✓';
    } else {
      nodes.alertStatus.textContent = '아직 신청하지 않았어요.';
      nodes.alertStatus.classList.remove('saved');
      nodes.alertCtaStatus.textContent = '아직 신청 전';
      nodes.alertCtaStatus.classList.remove('saved');
      nodes.alertSaveBtn.textContent = '알림 신청 저장 (로컬)';
    }
  }
  function openAlertModal() {
    refreshAlertStatus();
    nodes.alertModal.hidden = false;
    document.body.style.overflow = 'hidden';
    nodes.alertSaveBtn.focus();
  }
  function closeAlertModal() {
    nodes.alertModal.hidden = true;
    document.body.style.overflow = '';
    nodes.alertOpenBtn.focus();
  }

  /* ------------------------------------------------------------ 검색 실행 */
  function runSearch(raw) {
    var q = String(raw === undefined || raw === null ? nodes.searchInput.value : raw).trim();
    if (!q) {
      nodes.searchForm.classList.remove('shake');
      void nodes.searchForm.offsetWidth;
      nodes.searchForm.classList.add('shake');
      toast('검색할 키워드를 입력해 주세요.');
      nodes.searchInput.focus();
      return;
    }
    if (q.length < 2) {
      toast('키워드는 두 글자 이상 입력해 주세요.');
      nodes.searchInput.focus();
      return;
    }
    nodes.searchInput.value = q;

    if (!canLookupFree()) {
      renderQuotaNotice();
      nodes.resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    state.usage.lookups += 1;
    saveUsage();

    var res = evaluate(q);
    res.score = scoreOf(res.demand, res.competition);
    res.grade = gradeOf(res.score);
    state.search = res;
    renderResult(res);
    nodes.resultPlaceholder.hidden = true;
    nodes.resultCard.hidden = false;
    nodes.resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ------------------------------------------------------------ 초기화 */
  function cacheNodes() {
    nodes = {
      searchForm: $('#searchForm'), searchInput: $('#searchInput'),
      resultPlaceholder: $('#resultPlaceholder'), resultCard: $('#resultCard'),
      totalCount: $('#totalCount'), methodCount: $('#methodCount'),
      categoryChips: $('#categoryChips'), gradeSelect: $('#gradeSelect'), sortSelect: $('#sortSelect'),
      itemsCount: $('#itemsCount'), itemGrid: $('#itemGrid'), loadMoreBtn: $('#loadMoreBtn'),
      loadMoreWrap: $('.load-more-wrap'),
      roadmapSection: $('#roadmap'), roadmapKeyword: $('#roadmapKeyword'), roadmapMeta: $('#roadmapMeta'),
      roadmapProgressText: $('#roadmapProgressText'), roadmapProgressBar: $('#roadmapProgressBar'),
      roadmapSteps: $('#roadmapSteps'), roadmapNext: $('#roadmapNext'),
      headerBookmarkCount: $('#headerBookmarkCount'), bookmarkQuota: $('#bookmarkQuota'),
      exportCsvBtn: $('#exportCsvBtn'), bookmarkList: $('#bookmarkList'), bookmarkEmpty: $('#bookmarkEmpty'),
      adminToggle: $('#adminToggle'), adminPanel: $('#adminPanel'), adminCount: $('#adminCount'),
      adminPlus: $('#adminPlus'), adminReset: $('#adminReset'),
      visitorCountText: $('#visitorCountText'), visitorSubText: $('#visitorSubText'), visitorGaugeFill: $('#visitorGaugeFill'),
      alertOpenBtn: $('#alertOpenBtn'), alertCtaStatus: $('#alertCtaStatus'), alertModal: $('#alertModal'),
      alertStatus: $('#alertStatus'), alertSaveBtn: $('#alertSaveBtn'), alertModalClose: $('#alertModalClose'),
      alertCloseBtn: $('#alertCloseBtn'), toast: $('#toast')
    };
  }

  function bindEvents() {
    nodes.searchForm.addEventListener('submit', function (e) { e.preventDefault(); runSearch(); });

    $all('.js-example').forEach(function (b) {
      b.addEventListener('click', function () {
        $all('.js-example').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        nodes.searchInput.value = b.dataset.kw;
        runSearch(b.dataset.kw);
      });
    });

    nodes.categoryChips.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cat]');
      if (!b) return;
      state.category = b.dataset.cat;
      renderCategoryChips();
      renderItems(true);
    });
    nodes.gradeSelect.addEventListener('change', function () { state.grade = nodes.gradeSelect.value; renderItems(true); });
    nodes.sortSelect.addEventListener('change', function () { state.sort = nodes.sortSelect.value; renderItems(true); });
    nodes.loadMoreBtn.addEventListener('click', function () { state.limit += 24; renderItems(false); });

    nodes.itemGrid.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-action]');
      if (!btn) return;
      var card = btn.closest('.item-card');
      if (!card) return;
      var item = ITEM_BY_ID[card.dataset.key];
      if (!item) return;
      if (btn.dataset.action === 'bookmark') toggleBookmark(item);
      else if (btn.dataset.action === 'roadmap') selectForRoadmap(item, true);
    });

    nodes.roadmapSteps.addEventListener('change', function (e) {
      var target = e.target;
      if (!target || target.type !== 'checkbox') return;
      if (!state.selected) return;
      var checks = getChecks(state.selected.key);
      var idx = Number(target.dataset.step);
      if (idx >= 0 && idx < STEPS.length) checks[idx] = !!target.checked;
      state.roadmaps[state.selected.key] = checks;
      writeJSON(K.roadmaps, state.roadmaps);
      var li = target.closest('.step');
      if (li) li.classList.toggle('done', !!target.checked);
      updateRoadmapProgress(checks);
    });

    nodes.roadmapNext.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-next-key]');
      if (!b) return;
      var item = ITEM_BY_ID[b.dataset.nextKey];
      if (item) selectForRoadmap(item, false);
    });

    nodes.bookmarkList.addEventListener('click', onBookmarkListClick);
    nodes.exportCsvBtn.addEventListener('click', exportCsv);

    nodes.adminToggle.addEventListener('click', function () {
      var hidden = !nodes.adminPanel.hidden;
      nodes.adminPanel.hidden = hidden;
      nodes.adminToggle.setAttribute('aria-expanded', hidden ? 'false' : 'true');
      nodes.adminToggle.textContent = hidden ? '관리자용 로컬 카운터 열기' : '관리자용 로컬 카운터 닫기';
    });
    nodes.adminPlus.addEventListener('click', function () {
      var n = clamp(getAdminCount() + 1, 0, CONFIG.targetVisitors);
      writeJSON(K.admin, n);
      renderVisitor();
      toast('로컬 테스트 카운터 +1 (실제 방문자 집계 아님)');
    });
    nodes.adminReset.addEventListener('click', function () {
      writeJSON(K.admin, 0);
      renderVisitor();
      toast('로컬 테스트 카운터를 0으로 되돌렸어요.');
    });

    nodes.alertOpenBtn.addEventListener('click', openAlertModal);
    nodes.alertModalClose.addEventListener('click', closeAlertModal);
    nodes.alertCloseBtn.addEventListener('click', closeAlertModal);
    nodes.alertModal.addEventListener('click', function (e) { if (e.target === nodes.alertModal) closeAlertModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !nodes.alertModal.hidden) closeAlertModal();
    });
    nodes.alertSaveBtn.addEventListener('click', function () {
      writeJSON(K.alertSignup, { saved: true, at: new Date().toISOString() });
      refreshAlertStatus();
      toast('로컬 시연으로 알림 신청 표시를 저장했어요. 외부로 보내지 않았습니다.');
    });
  }

  function init() {
    cacheNodes();
    initStorage();
    if (window.matchMedia && window.matchMedia('(max-width: 520px)').matches) {
      nodes.searchInput.setAttribute('placeholder', '키워드를 입력하세요. 예: 포항 브런치');
    }

    var count = KEYWORDS.length;
    if (nodes.totalCount) nodes.totalCount.textContent = String(count);
    if (nodes.methodCount) nodes.methodCount.textContent = String(count);

    renderCategoryChips();
    renderItems(true);
    syncBookmarkUI();
    renderVisitor();
    refreshAlertStatus();

    // 기본 로드맵: 기회점수 1위 키워드
    var top = KEYWORDS.slice().sort(function (a, b) {
      return scoreOf(b.demand, b.competition) - scoreOf(a.demand, a.competition) || b.demand - a.demand;
    })[0];
    if (top) selectForRoadmap(top, false);

    bindEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
