/* =====================================================================
   창업자금 나침반 2027 (Startup Grant Compass) v1.0 — 애플리케이션
   탭 6개: 통합공고 매칭 · 1분 진단 · 자부담 계산 · PSST 초안 · 캘린더·서류 · 벤치마크
   ===================================================================== */
(function () {
  'use strict';

  var D = window.SG;
  if (!D) { return; }

  /* ---------------- 유틸 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function manwon(n) {
    n = Math.round(Number(n) || 0);
    if (n >= 10000) {
      var eok = Math.floor(n / 10000), rest = n % 10000;
      return eok.toLocaleString('ko-KR') + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : '') + ' 원';
    }
    return n.toLocaleString('ko-KR') + '만 원';
  }
  function ic(name, cls) {
    return '<svg class="' + (cls || 'ic') + '" viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-' + name + '"/></svg>';
  }
  function storeGet(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function storeSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) { return; }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '.' + m + '.' + day;
  }
  function progById(id) {
    for (var i = 0; i < D.programs.length; i++) { if (D.programs[i].id === id) { return D.programs[i]; } }
    return null;
  }

  /* ---------------- 글씨 크기 (가 / 가+ / 가++) ---------------- */
  var FS_KEY = 'sg2027_fs';
  function applyFs(v, persist) {
    var val = String(v);
    if (val !== '1' && val !== '2') { val = '0'; }
    document.documentElement.setAttribute('data-fs', val);
    $$('.fs-btn').forEach(function (b) {
      var on = b.getAttribute('data-fs') === val;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (persist) {
      try { localStorage.setItem(FS_KEY, val); } catch (e) {}
      toast(val === '0' ? '글씨 크기: 기본 (가)' : (val === '1' ? '글씨 크기: 큰 글씨 (가+)' : '글씨 크기: 더 큰 글씨 (가++)'));
    }
  }
  function initFs() {
    var saved = '0';
    try { saved = localStorage.getItem(FS_KEY) || '0'; } catch (e) {}
    applyFs(saved, false);
    $$('.fs-btn').forEach(function (b) {
      b.addEventListener('click', function () { applyFs(b.getAttribute('data-fs'), true); });
    });
  }

  /* ---------------- 공유 ---------------- */
  function initShare() {
    var btn = $('#btnShare');
    if (!btn) { return; }
    btn.addEventListener('click', function () {
      var shareData = { title: '창업자금 나침반 2027', text: '2027 창업지원 통합공고를 내 조건에 맞춰 매칭·진단·계산·PSST 초안까지', url: location.href };
      if (navigator.share) {
        navigator.share(shareData).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(location.href).then(function () { toast('링크를 복사했습니다.'); }).catch(function () { toast('주소창의 링크를 복사해 주세요.'); });
      } else {
        toast('주소창의 링크를 복사해 주세요.');
      }
    });
  }

  /* ---------------- 탭 ---------------- */
  var TABS = [
    { key: 'match', label: '통합공고 매칭', icon: 'compass' },
    { key: 'diagnose', label: '1분 진단', icon: 'shield' },
    { key: 'calc', label: '자부담 계산', icon: 'calc' },
    { key: 'psst', label: 'PSST 초안', icon: 'pen' },
    { key: 'calendar', label: '캘린더·서류', icon: 'cal' },
    { key: 'bench', label: '시장·벤치마크', icon: 'chart' }
  ];
  function activateTab(key, opts) {
    opts = opts || {};
    var found = TABS.some(function (t) { return t.key === key; });
    if (!found) { key = 'match'; }
    $$('#tabbar .tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === key;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    $$('.tab-panel').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-panel') === key);
    });
    if (opts.hash !== false) {
      try { history.replaceState(null, '', '#' + key); } catch (e) {}
    }
    if (opts.scroll) {
      var tb = $('#tabbar');
      if (tb) {
        var y = tb.getBoundingClientRect().top + window.pageYOffset - 64;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }
  }
  function initTabs() {
    var bar = $('#tabbar');
    if (!bar) { return; }
    bar.innerHTML = TABS.map(function (t, i) {
      return '<button type="button" class="tab-btn" role="tab" id="tab-' + t.key + '" data-tab="' + t.key + '" aria-controls="panel-' + t.key + '" aria-selected="false" tabindex="-1">' +
        ic(t.icon) + '<span>' + esc(t.label) + '</span></button>';
    }).join('');
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('.tab-btn');
      if (b) { activateTab(b.getAttribute('data-tab'), { scroll: true }); }
    });
    bar.addEventListener('keydown', function (e) {
      var idx = TABS.findIndex(function (t) { return t.key === (document.activeElement && document.activeElement.getAttribute('data-tab')); });
      if (idx < 0) { return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var n = (idx + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
        var nb = $('#tab-' + TABS[n].key);
        activateTab(TABS[n].key, { scroll: false });
        if (nb) { nb.focus(); }
      }
    });
    var h = (location.hash || '').replace('#', '');
    if (h) { activateTab(h, { hash: false }); }
    else { activateTab('match', { hash: false }); }
  }

  /* ---------------- KPI ---------------- */
  function renderKpis() {
    var box = $('#kpiGrid');
    if (!box) { return; }
    box.innerHTML = D.kpis.map(function (k) {
      return '<div class="kpi ' + esc(k.tone) + '">' +
        '<div class="kpi-top"><span class="kpi-ic" aria-hidden="true"><svg viewBox="0 0 64 64"><use href="#ic-' + esc(k.icon) + '"/></svg></span><span class="kpi-label">' + esc(k.label) + '</span></div>' +
        '<div class="kpi-value">' + esc(k.value) + '</div>' +
        '<div class="kpi-sub">' + esc(k.sub) + '</div></div>';
    }).join('');
  }

  /* ---------------- D-day ---------------- */
  function ddayInfo(p) {
    if (p.dateStatus === '상시') { return { cls: 'always', text: '상시', sub: '수시 모집' }; }
    if (!p.estDate) { return { cls: 'always', text: '일정 확인', sub: p.dateStatus || '' }; }
    var t = new Date(p.estDate + 'T00:00:00+09:00');
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var diff = Math.ceil((t.getTime() - now.getTime()) / 86400000);
    if (diff > 0) { return { cls: diff <= 14 ? 'hot' : 'ok', text: 'D-' + diff, sub: '예상' }; }
    if (diff === 0) { return { cls: 'hot', text: 'D-DAY', sub: '예상' }; }
    if (diff > -40) { return { cls: 'ok', text: '공고 시기', sub: '공고문 확인' }; }
    return { cls: 'past', text: '일정 경과', sub: '공고 확인' };
  }
  function dateStatusBadge(p) {
    var cls = p.dateStatus === '예정' ? 'st-예정' : (p.dateStatus === '상시' ? 'st-상시' : 'st-확인');
    return '<span class="date-status ' + cls + '">' + esc(p.dateStatus || '확인 필요') + '</span>';
  }

  /* ---------------- 매칭 로직 ---------------- */
  var F_KEY = 'sg2027_filters';
  var filterState = { stage: '전체', industry: '전체', region: '전체', cash: '전체', tax: '없음', q: '' };
  (function loadFilters() {
    var saved = storeGet(F_KEY, null);
    if (saved && typeof saved === 'object') {
      ['stage', 'industry', 'region', 'cash', 'tax', 'q'].forEach(function (k) { if (typeof saved[k] === 'string') { filterState[k] = saved[k]; } });
    }
  })();
  function saveFilters() { storeGet(F_KEY, null); storeSet(F_KEY, filterState); }

  var CASH_MAP = { '0원': 0, '1,000만 이하': 1000, '3,000만 이하': 3000, '5,000만 이상': 5000 };

  function daysUntil(dateStr) {
    if (!dateStr) { return null; }
    var t = new Date(dateStr + 'T00:00:00+09:00');
    var now = new Date(); now.setHours(0, 0, 0, 0);
    return Math.ceil((t.getTime() - now.getTime()) / 86400000);
  }
  function computeScore(p, f) {
    var s = 62, reasons = [], warns = [];
    // 단계
    if (f.stage && f.stage !== '전체') {
      if (p.filters.indexOf(f.stage) >= 0) { s += 24; reasons.push('단계 일치'); }
      else { s -= 30; warns.push('단계 불일치 — 신청 자격 확인'); }
    } else { s += 4; }
    // 업종
    if (f.industry && f.industry !== '전체') {
      if (p.ind.indexOf(f.industry) >= 0) { s += 10; reasons.push('업종 일치'); }
      else { s -= 5; warns.push('업종 요건 확인'); }
    }
    // 지역
    if (f.region && f.region !== '전체') {
      var rs = p.regionScope;
      if (rs === '전국') { s += 6; reasons.push('전국 대상'); }
      else if (f.region === '전국') { s -= 10; }
      else if (f.region === '수도권') {
        if (rs === '수도권') { s += 8; reasons.push('수도권 대상'); }
        else { s -= 22; warns.push('수도권 대상 아님'); }
      } else if (f.region === '비수도권') {
        if (rs === '비수도권') { s += 10; reasons.push('비수도권 대상'); }
        else if (rs === '지역 한정') { s += 4; }
        else { s -= 14; warns.push('수도권 전용'); }
      } else if (f.region === '지역 한정') {
        if (rs === '지역 한정') { s += 10; reasons.push('지역 사업'); } else { s -= 6; }
      }
    }
    // 자부담 현금 여력
    if (f.cash && f.cash !== '전체' && f.cash in CASH_MAP) {
      var cash = CASH_MAP[f.cash];
      if (p.selfMin > 0) {
        var need = p.supportMaxMan > 0 ? Math.ceil(p.supportMaxMan * p.selfMin / (100 - p.selfMin) / 10) * 10 : 0;
        if (cash === 0) { s -= 14; warns.push('자부담 현금 10% 이상 필요'); }
        else if (need > 0 && cash < need) { s -= 10; warns.push('최대 지원 시 자부담 현금 약 ' + num(need) + '만 원 필요'); }
        else { s += 5; reasons.push('자부담 여력 충분'); }
      } else { s += 3; }
    }
    // 공고 임박도 · 지원 유형(무상 여부) · 규모
    if (p.dateStatus === '예정' && p.estDate) {
      var dd = daysUntil(p.estDate);
      if (dd != null && dd >= 0 && dd <= 45) { s += 8; reasons.push('공고 임박'); }
      else if (dd != null && dd > 45 && dd <= 100) { s += 4; }
      else { s += 1; }
    } else if (p.dateStatus === '상시') { s += 2; }
    else { s -= 4; }
    if (p.supportMaxMan > 0) { s += 5; }
    if (p.budgetEok >= 1000) { s += 3; }
    if (p.regionScope === '전국') { s += 2; }
    // 세금 체납
    if (f.tax === '있음') { s = Math.min(s, 58); warns.push('세금 체납 — 완납 전 신청 제한·감점 위험'); }
    else { s += 2; }
    if (s < 18) { s = 18; }
    if (s > 98) { s = 98; }
    return { score: Math.round(s), reasons: reasons, warns: warns };
  }
  function scoreLabel(score) {
    if (score >= 90) { return '최우선'; }
    if (score >= 78) { return '적합'; }
    if (score >= 64) { return '가능'; }
    return '조건 확인';
  }
  function matchesStage(p, stage) { return stage === '전체' || p.filters.indexOf(stage) >= 0; }
  function matchesRegionFilter(p, region) {
    if (!region || region === '전체') { return true; }
    var rs = p.regionScope;
    if (region === '전국') { return rs === '전국'; }
    if (region === '수도권') { return rs === '전국' || rs === '수도권'; }
    if (region === '비수도권') { return rs === '전국' || rs === '비수도권' || rs === '지역 한정'; }
    if (region === '지역 한정') { return rs === '지역 한정'; }
    return true;
  }
  function matchesQuery(p, q) {
    if (!q) { return true; }
    q = q.trim().toLowerCase();
    if (!q) { return true; }
    var hay = [p.name, p.short, p.agency, p.summary, p.support, p.supportDetail.join(' '), p.eligibility.join(' '), p.budget, p.regionNote].join(' ').toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  function renderFilters() {
    var box = $('#filterRows');
    if (!box) { return; }
    var rows = [
      { key: 'stage', label: '내 단계', opts: D.filterOptions.stage },
      { key: 'industry', label: '업종', opts: D.filterOptions.industry },
      { key: 'region', label: '지역', opts: D.filterOptions.region },
      { key: 'cash', label: '자부담 현금', opts: D.filterOptions.cash },
      { key: 'tax', label: '세금 체납', opts: D.filterOptions.tax }
    ];
    box.innerHTML = rows.map(function (r) {
      return '<div class="filter-row" data-group="' + r.key + '">' +
        '<span class="filter-label">' + esc(r.label) + '</span>' +
        '<div class="filter-chips">' + r.opts.map(function (o) {
          return '<button type="button" class="fchip' + (filterState[r.key] === o ? ' active' : '') + '" data-group="' + r.key + '" data-val="' + esc(o) + '" aria-pressed="' + (filterState[r.key] === o ? 'true' : 'false') + '">' + esc(o) + '</button>';
        }).join('') + '</div></div>';
    }).join('');

    box.addEventListener('click', function (e) {
      var b = e.target.closest('.fchip');
      if (!b) { return; }
      var g = b.getAttribute('data-group'), v = b.getAttribute('data-val');
      filterState[g] = v;
      $$('.fchip[data-group="' + g + '"]', box).forEach(function (x) {
        var on = x.getAttribute('data-val') === v;
        x.classList.toggle('active', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      saveFilters();
      renderPrograms();
    });

    var search = $('#progSearch');
    if (search) {
      search.value = filterState.q || '';
      search.addEventListener('input', function () {
        filterState.q = search.value;
        saveFilters();
        renderPrograms();
      });
    }
    var reset = $('#btnResetFilter');
    if (reset) {
      reset.addEventListener('click', function () {
        filterState = { stage: '전체', industry: '전체', region: '전체', cash: '전체', tax: '없음', q: '' };
        saveFilters();
        renderFilters();
        if (search) { search.value = ''; }
        renderPrograms();
        toast('필터를 초기화했습니다.');
      });
    }
  }

  function renderPrograms() {
    var box = $('#programList');
    if (!box) { return; }
    var q = filterState.q || '';
    var list = D.programs.filter(function (p) {
      return matchesStage(p, filterState.stage) &&
        (filterState.industry === '전체' || p.ind.indexOf(filterState.industry) >= 0) &&
        matchesRegionFilter(p, filterState.region) &&
        matchesQuery(p, q);
    }).map(function (p) {
      var sc = computeScore(p, filterState);
      return { p: p, sc: sc };
    });
    list.sort(function (a, b) {
      if (b.sc.score !== a.sc.score) { return b.sc.score - a.sc.score; }
      var az = a.p.supportMaxMan > 0 ? 1 : 0, bz = b.p.supportMaxMan > 0 ? 1 : 0;
      if (bz !== az) { return bz - az; }
      if ((b.p.supportMaxMan || 0) !== (a.p.supportMaxMan || 0)) { return (b.p.supportMaxMan || 0) - (a.p.supportMaxMan || 0); }
      var ad = daysUntil(a.p.estDate), bd = daysUntil(b.p.estDate);
      if (ad != null && bd != null && ad !== bd) { return ad - bd; }
      return (b.p.budgetEok || 0) - (a.p.budgetEok || 0);
    });

    var sum = $('#matchSummary');
    if (sum) {
      var avg = list.length ? Math.round(list.reduce(function (a, x) { return a + x.sc.score; }, 0) / list.length) : 0;
      var top = list.length ? '<b>' + esc(list[0].p.name) + '</b>' : '—';
      sum.innerHTML = '<span>조건에 맞는 공고 <b>' + list.length + '건</b></span><span class="sep">·</span><span>평균 적합도 <b>' + avg + '점</b></span><span class="sep">·</span><span>1순위 ' + top + '</span>' +
        (filterState.tax === '있음' ? '<span class="sep">·</span><span class="badge danger">세금 체납 — 완납 먼저</span>' : '');
    }

    var empty = $('#programEmpty');
    if (!list.length) {
      box.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        empty.innerHTML = '조건에 맞는 공고가 없습니다. 단계·업종·지역 필터를 「전체」로 넓히거나 검색어를 지워 보세요.';
      }
      return;
    }
    if (empty) { empty.hidden = true; }

    box.innerHTML = list.map(function (item) {
      var p = item.p, sc = item.sc, dd = ddayInfo(p);
      var topReasons = sc.reasons.slice(0, 2).concat(sc.warns.slice(0, 2));
      var tags = p.filters.map(function (f, i) {
        var cl = i === 0 ? '' : (i === 1 ? ' blue' : ' violet');
        return '<span class="ptag' + cl + '">' + esc(f) + '</span>';
      }).join('') + '<span class="ptag slate">' + esc(p.regionScope) + '</span>';
      var reasonsHtml = topReasons.map(function (r) {
        var isWarn = sc.warns.indexOf(r) >= 0;
        return '<span class="ptag ' + (isWarn ? 'gold' : 'violet') + '">' + (isWarn ? '⚠ ' : '✓ ') + esc(r) + '</span>';
      }).join('');

      var sourcesHtml = (p.sourceIds || []).map(function (sid) {
        var src = (D.benchmarks.sources || []).filter(function (x) { return x.id === sid; })[0];
        if (!src) { return ''; }
        return '<a class="src-chip" href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(src.title) + '">출처 ' + esc(sid.replace('s', '')) + ' ↗</a>';
      }).join('');

      return '<article class="prog-card" data-id="' + esc(p.id) + '">' +
        '<div class="prog-top">' +
          '<div class="prog-score" style="--p:' + sc.score + '%" title="적합도 점수 (참고)"><span>' + sc.score + '</span><small>' + esc(scoreLabel(sc.score)) + '</small></div>' +
          '<div class="prog-title-wrap">' +
            '<h3 class="prog-title">' + esc(p.name) + '</h3>' +
            '<div class="prog-agency">' + esc(p.agency) + '</div>' +
            '<div class="prog-tags" style="margin-top:5px">' + tags + reasonsHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<p class="prog-summary">' + esc(p.summary) + '</p>' +
        '<div class="prog-meta">' +
          '<div class="pmeta"><small>2027 예산</small><b>' + esc(p.budget) + '</b></div>' +
          '<div class="pmeta"><small>지원 규모</small><b>' + esc(p.support) + '</b></div>' +
          '<div class="pmeta"><small>자부담</small><b>' + esc(p.selfBurden) + '</b></div>' +
          '<div class="pmeta"><small>신청 자격</small><b>' + esc(p.eligibility[0] || '공고 확인') + '</b></div>' +
        '</div>' +
        '<div class="prog-foot">' +
          '<span class="dday ' + dd.cls + '">' + esc(dd.text) + ' <small>' + esc(dd.sub) + '</small></span>' +
          '<span class="badge soft">' + esc(p.dateLabel) + '</span>' +
          dateStatusBadge(p) +
          '<div class="prog-actions">' +
            '<button type="button" class="btn ghost small btn-toggle-detail" aria-expanded="false">자세히 ▾</button>' +
            '<a class="btn primary small" href="' + esc(p.officialUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(p.officialName) + ' ↗</a>' +
          '</div>' +
        '</div>' +
        '<div class="prog-detail">' +
          '<h4>' + ic('check') + ' 지원 내용</h4><ul>' + (p.supportDetail || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<h4>' + ic('doc') + ' 신청 자격 · 대상</h4><ul>' + (p.eligibility || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<h4>' + ic('warn') + ' 주의 · 리스크</h4><ul class="caution-list">' + (p.cautions || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<h4>' + ic('clock') + ' 2027 일정 · 신청처</h4><ul><li>' + esc(p.dateLabel) + ' (' + esc(p.dateStatus) + ')</li><li>' + esc(p.regionNote) + '</li><li>공식 신청처: <a href="' + esc(p.officialUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(p.officialName) + ' ↗</a></li></ul>' +
          '<div class="prog-src">' + sourcesHtml + '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function initProgramEvents() {
    var box = $('#programList');
    if (!box) { return; }
    box.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-toggle-detail');
      if (!btn) { return; }
      var card = btn.closest('.prog-card');
      var detail = card ? card.querySelector('.prog-detail') : null;
      if (!detail) { return; }
      var open = detail.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '접기 ▴' : '자세히 ▾';
    });
  }

  /* ---------------- 1분 진단기 ---------------- */
  var D_KEY = 'sg2027_diag';
  var diagState = { age: 'mid', biz: 'pre', region: 'noncap', tax: 'none', past: 'none', cash: 1000, industry: '소상공인·지역' };
  (function loadDiag() {
    var saved = storeGet(D_KEY, null);
    if (saved && typeof saved === 'object') {
      Object.keys(diagState).forEach(function (k) { if (saved[k] != null) { diagState[k] = saved[k]; } });
    }
  })();
  var TRACKS = [
    { id: 'pre', title: '예비창업 트랙', icon: 'spark', desc: '사업자등록 전 — 아이디어로 도전하는 단계', biz: ['pre'], progs: ['modoo', 'modoo-local', 'center-uni', 'tourism-venture', 'social-enterprise', 'future-env', 'agri-venture', 'art-startup', 'local-gov', 'edu-startup'] },
    { id: 'early', title: '초기(창업 3년 이내) 트랙', icon: 'rocket', desc: '사업화 자금 최대 1억~1.5억 원 + 창업프로그램', biz: ['early'], progs: ['early-pkg', 'youth-academy', 'center-uni', 'dips', 'pre-tips', 'global-accel', 'ip-package', 'tips-rnd', 'local-gov'] },
    { id: 'leap', title: '도약(3년 초과~7년) 트랙', icon: 'chart', desc: '사업화 최대 2억·스케일업 최대 3.5억 원 + 글로벌·투자', biz: ['leap'], progs: ['leap-pkg', 'startup-city', 'open-innov', 'dips', 'global-collab', 'global-accel', 'ip-package', 'tips-rnd', 'local-gov'] },
    { id: 'retry', title: '재도전 트랙', icon: 'reset', desc: '폐업 후 다시 도전 — 2027년 재도전 예산 1,398억 원으로 확대', biz: ['retry'], progs: ['retry-pkg', 'retry-school', 'retry-cheer', 'restart-loan'] },
    { id: 'small', title: '소상공인 트랙', icon: 'wallet', desc: '소상공인24 지원사업 + 정책자금(융자)', biz: ['old', 'retry', 'leap', 'early', 'pre'], progs: ['smallbiz-support', 'smallbiz-fund', 'modoo-local', 'local-gov'] },
    { id: 'finance', title: '융자 · 보증 트랙 (갚아야 하는 돈)', icon: 'coin', desc: '창업기업지원자금·재창업 융자·기보/신보 보증', biz: ['early', 'leap', 'old', 'retry'], progs: ['startup-fund', 'guarantee', 'restart-loan'] }
  ];
  function bizToStage(b) { return { pre: '예비', early: '초기', leap: '도약', retry: '재도전', old: '소상공인' }[b] || '전체'; }
  function regionToFilter(r) { return { cap: '수도권', noncap: '비수도권', special: '비수도권', local: '지역 한정' }[r] || '전체'; }
  function cashToFilter(c) { c = Number(c) || 0; if (c <= 0) { return '0원'; } if (c <= 1000) { return '1,000만 이하'; } if (c <= 3000) { return '3,000만 이하'; } return '5,000만 이상'; }

  function renderDiagFields() {
    var box = $('#diagFields');
    if (!box) { return; }
    var rows = [
      { key: 'age', label: '나이', opts: D.diagnosis.ageOptions },
      { key: 'biz', label: '업력·상태', opts: D.diagnosis.bizOptions },
      { key: 'region', label: '지역', opts: D.diagnosis.regionOptions },
      { key: 'tax', label: '세금 체납', opts: D.diagnosis.taxOptions },
      { key: 'past', label: '기수혜', opts: D.diagnosis.pastOptions }
    ];
    box.innerHTML = rows.map(function (r) {
      return '<div class="diag-row" data-group="' + r.key + '"><span class="diag-label">' + esc(r.label) + '</span><div class="diag-opts">' +
        r.opts.map(function (o) {
          return '<button type="button" class="opt' + (diagState[r.key] === o.id ? ' active' : '') + '" data-group="' + r.key + '" data-val="' + esc(o.id) + '" aria-pressed="' + (diagState[r.key] === o.id ? 'true' : 'false') + '">' + esc(o.label) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.opt');
      if (!b) { return; }
      var g = b.getAttribute('data-group'), v = b.getAttribute('data-val');
      diagState[g] = v;
      $$('.opt[data-group="' + g + '"]', box).forEach(function (x) {
        var on = x.getAttribute('data-val') === v;
        x.classList.toggle('active', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      storeSet(D_KEY, diagState);
      runDiag();
    });
    var cash = $('#diagCash');
    if (cash) {
      cash.value = diagState.cash;
      cash.addEventListener('input', function () { diagState.cash = Math.max(0, Number(cash.value) || 0); storeSet(D_KEY, diagState); });
      cash.addEventListener('change', function () { runDiag(); });
    }
    var ind = $('#diagIndustry');
    if (ind) {
      ind.value = diagState.industry;
      if (ind.value !== diagState.industry) { ind.selectedIndex = 0; diagState.industry = ind.value; }
      ind.addEventListener('change', function () { diagState.industry = ind.value; storeSet(D_KEY, diagState); runDiag(); });
    }
  }
  function labelOf(options, id) {
    var f = options.filter(function (o) { return o.id === id; })[0];
    return f ? f.label : id;
  }

  function runDiag() {
    var out = $('#diagResult');
    if (!out) { return; }
    var st = diagState;
    var cash = Math.max(0, Number(st.cash) || 0);
    var warnings = [];
    var score = 78;

    // 트랙 판정
    var eligibleTracks = TRACKS.filter(function (t) { return t.biz.indexOf(st.biz) >= 0; });
    var mainIds = eligibleTracks.map(function (t) { return t.id; });
    if (st.biz === 'old') { mainIds = ['finance', 'small']; }

    if (st.tax === 'yes') {
      score -= 28;
      warnings.push({ cls: 'danger', title: '세금 체납 — 완납 먼저', text: '국세·지방세 완납증명서가 필수이고, 체납은 감점·선정 취소 사유가 될 수 있습니다. 체납을 완납한 뒤 신청하세요. (완납증명서·세목별 과세증명서)' });
    }
    if (st.past === 'same') {
      score -= 12;
      warnings.push({ cls: 'warn', title: '동일 사업 기수혜', text: '같은 사업 재참여 제한 여부를 공고에서 확인하세요. 초기창업패키지·창업도약패키지는 각 사업 1개 유형만 수행 가능하고, 두 사업은 모두 신청 가능합니다. 참여기업은 도약패키지 패스트트랙 대상이 될 수 있습니다.' });
    } else if (st.past === 'other') {
      score -= 5;
      warnings.push({ cls: 'warn', title: '다른 사업 수혜 이력', text: '정부지원사업 중복 지원 제한(같은 해 같은 유형, 동일 비목 중복 등)과 자기부담 비율을 공고문 「제한 사항」에서 확인하세요.' });
    }
    if (st.biz === 'pre') {
      warnings.push({ cls: 'warn', title: '예비창업자 사업자등록 시점', text: '2026년 모두의 창업 2기에서는 공고일 기준 사업자가 있으면 예비창업자로 인정하지 않았습니다. 사업자등록은 모집공고의 기준일을 확인한 뒤에 하세요.' });
    }
    if ((st.biz === 'early' || st.biz === 'leap') && cash <= 0) {
      score -= 12;
      warnings.push({ cls: 'danger', title: '자부담 현금 10% 이상 필요', text: '초기·도약패키지는 총사업비의 10~30%를 자기부담으로 냅니다. 이 중 현금이 총사업비의 10% 이상(수도권은 1억 지원 시 약 1,430만 원) 필요합니다. 3번 탭 [자부담 계산]에서 확인하세요.' });
    } else if (st.biz === 'early' || st.biz === 'leap') {
      var refMax = st.biz === 'early' ? 10000 : 20000;
      var refNeedMin = Math.ceil(refMax * 0.1 / 0.9 / 10) * 10;
      var refNeedCap = Math.ceil(refMax * 0.1 / 0.7 / 10) * 10;
      if (cash < refNeedMin) {
        score -= 6;
        warnings.push({ cls: 'warn', title: '자부담 현금이 최대 지원금에 못 미침', text: '최대 ' + manwon(refMax) + ' 지원 시 특별지원 지역(자부담 10%) 기준으로도 현금 약 ' + num(refNeedMin) + '만 원, 수도권(30%)이면 약 ' + num(refNeedCap) + '만 원이 필요합니다. 지금 현금 ' + num(cash) + '만 원이면 지원 규모를 낮추거나 현금을 늘리세요. [자부담 계산] 탭에서 확인.' });
      } else {
        warnings.push({ cls: 'ok', title: '자부담 현금 ' + num(cash) + '만 원 확인됨', text: '3번 탭 [자부담 계산]에서 필요 현금과 현물 한도를 확인하세요. 비율은 사업장 소재지에 따라 10~30%로 달라집니다.' });
      }
    }
    if (st.biz === 'leap') {
      warnings.push({ cls: 'warn', title: '업력 기준일 = 모집공고일', text: '창업 3년 초과 7년 이내가 대상입니다. 개업일(법인은 설립일)부터 3년·7년이 되는 날을 미리 계산해 두고, 경계에 걸치면 공고일 기준으로 다시 계산하세요.' });
    }
    if (st.biz === 'old') {
      warnings.push({ cls: 'warn', title: '창업 7년 초과 — 패키지 대상 아님', text: '초기·도약·창업도시 등 업력 제한 사업은 신청할 수 없습니다. 소상공인·지자체 사업, 정책자금(융자), R&D·글로벌 사업을 중심으로 보세요.' });
    }
    if (st.age === 'senior' && st.biz === 'early') {
      warnings.push({ cls: 'warn', title: '청년창업사관학교 제외', text: '청년창업사관학교는 만 39세 이하 대상입니다. 대신 초기창업패키지·창업중심대학·지자체 중장년 사업을 보세요.' });
    }
    if (st.region === 'special') {
      score += 6;
      warnings.push({ cls: 'ok', title: '지방우대 특별지원 지역', text: '초기·도약패키지 자기부담이 10%로 가장 낮습니다(우대 20%·일반 25%·수도권 30%). 본점이 특별지원 지역인지 공고 붙임으로 확인하세요.' });
    } else if (st.region === 'noncap') {
      score += 3;
      warnings.push({ cls: 'ok', title: '비수도권 — 자부담 20~25% + 프리팁스', text: '비수도권은 자기부담이 20~25%로 수도권(30%)보다 낮고, 비수도권 프리팁스(3월) 대상입니다. 특별·우대지원 지역이면 10~20%까지 내려갑니다.' });
    } else if (st.region === 'cap') {
      warnings.push({ cls: 'warn', title: '수도권 — 자기부담 30%', text: '지방우대 비해당 지역은 자기부담 30%(현금 10% + 현물 20% 한도)입니다. 정부지원 1억 원이면 총사업비 약 1억 4,286만 원, 현금 약 1,430만 원이 필요합니다.' });
    }
    if (st.past === 'none' && st.tax === 'none') { score += 6; }
    if (st.biz === 'pre' && cash === 0) { score -= 4; }

    score = Math.max(22, Math.min(96, score));
    var stageLabel = labelOf(D.diagnosis.bizOptions, st.biz);
    var regionLabel = labelOf(D.diagnosis.regionOptions, st.region);

    // 추천 프로그램 (같은 점수 엔진)
    var f = {
      stage: bizToStage(st.biz === 'old' ? 'old' : st.biz),
      industry: st.industry, region: regionToFilter(st.region),
      cash: cashToFilter(cash), tax: st.tax === 'yes' ? '있음' : '없음', q: ''
    };
    var exactStage = bizToStage(st.biz);
    var recs = D.programs.map(function (p) {
      var sc = computeScore(p, f);
      if (p.filters.indexOf(exactStage) >= 0) { sc.score += 8; }
      if (p.id === 'smallbiz-support' || p.id === 'smallbiz-fund' || p.id === 'local-gov' || p.id === 'modoo-local') { sc.score += 4; }
      if (sc.score > 98) { sc.score = 98; }
      return { p: p, sc: sc };
    }).sort(function (a, b) {
      if (b.sc.score !== a.sc.score) { return b.sc.score - a.sc.score; }
      var az = a.p.supportMaxMan > 0 ? 1 : 0, bz = b.p.supportMaxMan > 0 ? 1 : 0;
      if (bz !== az) { return bz - az; }
      return (b.p.supportMaxMan || 0) - (a.p.supportMaxMan || 0);
    }).slice(0, 6);

    var tracksHtml = TRACKS.map(function (t) {
      var on = mainIds.indexOf(t.id) >= 0;
      var progs = t.progs.map(function (id) { return progById(id); }).filter(Boolean);
      return '<div class="track-card' + (on ? '' : ' no') + '">' +
        '<h4>' + ic(t.icon) + ' ' + esc(t.title) + ' <span class="badge ' + (on ? 'ok' : 'soft') + '">' + (on ? '지원 가능' : '해당 낮음') + '</span></h4>' +
        '<p>' + esc(t.desc) + '</p>' +
        '<div class="track-progs">' + progs.map(function (p) {
          return '<button type="button" class="track-prog' + (on ? '' : ' slate') + '" data-prog="' + esc(p.id) + '">' + esc(p.short) + '</button>';
        }).join('') + '</div></div>';
    }).join('');

    var warnHtml = warnings.map(function (w) {
      return '<div class="warn-item ' + w.cls + '">' + ic(w.cls === 'ok' ? 'check' : 'warn') + '<div><b>' + esc(w.title) + '</b> — ' + esc(w.text) + '</div></div>';
    }).join('');

    var recHtml = recs.map(function (x) {
      var dd = ddayInfo(x.p);
      return '<div class="month-prog"><b>' + esc(x.p.name) + '</b><span class="mp-meta">' + esc(x.p.agency) + '</span><span class="dday ' + dd.cls + '">' + esc(dd.text) + '</span><span class="badge soft">적합도 ' + x.sc.score + '점</span><a href="' + esc(x.p.officialUrl) + '" target="_blank" rel="noopener noreferrer">공식 포털 ↗</a></div>';
    }).join('');

    out.innerHTML =
      '<div class="diag-hero">' +
        '<div class="diag-hero-score" style="--p:' + score + '%"><b>' + score + '</b></div>' +
        '<div class="diag-hero-text">' +
          '<h3>지원 가능 트랙 ' + eligibleTracks.length + '개 · 주의 ' + warnings.filter(function (w) { return w.cls !== 'ok'; }).length + '건</h3>' +
          '<p>아래 트랙은 내 업력·지역·자부담 조건으로 계산한 <b>참고 판정</b>입니다. 최종 자격은 공고문으로 확인하세요.</p>' +
          '<div class="diag-summary-chips">' +
            '<span class="chip">' + esc(labelOf(D.diagnosis.ageOptions, st.age)) + '</span>' +
            '<span class="chip">' + esc(stageLabel) + '</span>' +
            '<span class="chip">' + esc(regionLabel) + '</span>' +
            '<span class="chip">자부담 현금 ' + num(cash) + '만 원</span>' +
            '<span class="chip">' + esc(st.industry) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="diag-section"><h3>' + ic('target') + ' 지원 가능 트랙</h3><div class="track-list">' + tracksHtml + '</div></div>' +
      '<div class="diag-section"><h3>' + ic('warn') + ' 탈락 위험 경보 · 조건 체크</h3><div class="warn-list">' + warnHtml + '</div></div>' +
      '<div class="diag-section"><h3>' + ic('star') + ' 지금 내게 맞는 추천 공고 TOP 6</h3><div class="month-prog-list">' + recHtml + '</div>' +
      '<p class="hint">추천 공고를 누르면 [통합공고 매칭] 탭에서 그 공고의 상세가 열립니다. 점수·판정은 공개 자료 기반 참고용입니다.</p></div>';

    storeSet(D_KEY, diagState);
  }

  function initDiag() {
    renderDiagFields();
    var run = $('#btnDiagRun');
    if (run) { run.addEventListener('click', function () { runDiag(); toast('진단 결과를 갱신했습니다.'); }); }
    var reset = $('#btnDiagReset');
    if (reset) {
      reset.addEventListener('click', function () {
        diagState = { age: 'mid', biz: 'pre', region: 'noncap', tax: 'none', past: 'none', cash: 1000, industry: '소상공인·지역' };
        storeSet(D_KEY, diagState);
        renderDiagFields();
        var c = $('#diagCash'); if (c) { c.value = diagState.cash; }
        var ind = $('#diagIndustry'); if (ind) { ind.value = diagState.industry; }
        runDiag();
        toast('진단 조건을 초기화했습니다.');
      });
    }
    var res = $('#diagResult');
    if (res) {
      res.addEventListener('click', function (e) {
        var b = e.target.closest('.track-prog');
        if (!b) { return; }
        var id = b.getAttribute('data-prog');
        filterState.stage = '전체'; filterState.industry = '전체'; filterState.region = '전체'; filterState.cash = '전체'; filterState.tax = '없음'; filterState.q = '';
        saveFilters();
        renderFilters();
        var s = $('#progSearch'); if (s) { s.value = ''; }
        renderPrograms();
        activateTab('match', { scroll: true });
        setTimeout(function () {
          var card = document.querySelector('.prog-card[data-id="' + id + '"]');
          if (card) {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            var btn = card.querySelector('.btn-toggle-detail');
            var detail = card.querySelector('.prog-detail');
            if (detail && !detail.classList.contains('open') && btn) { detail.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); btn.textContent = '접기 ▴'; }
          }
        }, 420);
      });
    }
    runDiag();
  }

  /* ---------------- 자부담 · 비목 계산기 ---------------- */
  var C_KEY = 'sg2027_calc';
  var calcState = { gov: 3000, region: 'general', cash: 0 };
  (function loadCalc() {
    var saved = storeGet(C_KEY, null);
    if (saved && typeof saved === 'object') { if (saved.gov) { calcState.gov = Number(saved.gov) || 3000; } if (saved.region) { calcState.region = saved.region; } if (saved.cash) { calcState.cash = Number(saved.cash) || 0; } }
  })();
  function calcRegion(id) { return D.calc.regions.filter(function (r) { return r.id === id; })[0] || D.calc.regions[2]; }
  var IMP_KEY = 'sg2027_imp';
  var impChecked = storeGet(IMP_KEY, []);
  if (!Array.isArray(impChecked)) { impChecked = []; }

  function renderCalc() {
    var sel = $('#calcRegion');
    if (!sel) { return; }
    if (!sel.options.length) {
      sel.innerHTML = D.calc.regions.map(function (r) {
        return '<option value="' + r.id + '">' + esc(r.name + ' — 자기부담 ' + r.selfPct + '% 이상') + '</option>';
      }).join('');
    }
    sel.value = calcState.region;
    var govInput = $('#calcGov'); if (govInput) { govInput.value = calcState.gov; }
    var cashInput = $('#calcCash'); if (cashInput) { cashInput.value = calcState.cash; }

    var presets = $('#calcPresets');
    if (presets && !presets.children.length) {
      presets.innerHTML = D.calc.presets.map(function (v) {
        return '<button type="button" class="kchip" data-v="' + v + '">' + (v >= 10000 ? (v / 10000) + '억' : num(v) + '만') + '</button>';
      }).join('');
    }
    $$('#calcPresets .kchip').forEach(function (b) { b.classList.toggle('active', Number(b.getAttribute('data-v')) === Number(calcState.gov)); });

    var r = calcRegion(calcState.region);
    var gov = Math.max(0, Number(calcState.gov) || 0);
    var total = Math.ceil(gov / (1 - r.selfPct / 100));
    var self = total - gov;
    var cashMin = Math.ceil(total * r.cashPct / 100 / 10) * 10;
    var kind = Math.max(0, self - cashMin);
    var cashPrepared = Math.max(0, Number(calcState.cash) || 0);

    var lbl = $('#calcGovLabel'); if (lbl) { lbl.textContent = manwon(gov); }
    var badge = $('#calcRegionBadge'); if (badge) { badge.textContent = r.name + ' · 자기부담 ' + r.selfPct + '%'; }

    var outCards = $('#calcOutCards');
    if (outCards) {
      var six = '<div class="out-card em"><small>총사업비 (A)</small><b>' + num(total) + '만 원</b><span>정부지원 + 자기부담</span></div>' +
        '<div class="out-card blue"><small>정부지원사업비 (B)</small><b>' + num(gov) + '만 원</b><span>입력값</span></div>' +
        '<div class="out-card"><small>자기부담 합계 (C = A−B)</small><b>' + num(self) + '만 원</b><span>총사업비의 ' + r.selfPct + '% 이상</span></div>' +
        '<div class="out-card blue"><small>필요 현금 (최소)</small><b>' + num(cashMin) + '만 원</b><span>총사업비의 ' + r.cashPct + '% 이상</span></div>' +
        '<div class="out-card gold"><small>현물 한도 (최대)</small><b>' + num(kind) + '만 원</b><span>대표·직원 인건비·임차료·기자재</span></div>' +
        '<div class="out-card' + (cashPrepared ? (cashPrepared >= cashMin ? ' em' : ' gold') : '') + '"><small>내 현금 여력</small><b>' + (cashPrepared ? num(cashPrepared) + '만 원' : '미입력') + '</b><span>' + (cashPrepared ? (cashPrepared >= cashMin ? '필요 현금 충족 (+' + num(cashPrepared - cashMin) + '만)' : '필요 현금보다 ' + num(cashMin - cashPrepared) + '만 부족') : '아래 현금 입력 시 비교') + '</span></div>';
      outCards.innerHTML = six;
    }

    var bar = $('#calcBar');
    if (bar) {
      var pg = total ? (gov / total * 100) : 0, pc = total ? (cashMin / total * 100) : 0, pk = total ? (kind / total * 100) : 0;
      bar.innerHTML = '<div class="seg-gov" style="width:' + pg.toFixed(2) + '%"></div><div class="seg-cash" style="width:' + pc.toFixed(2) + '%"></div><div class="seg-kind" style="width:' + pk.toFixed(2) + '%"></div>';
      var legend = '<div class="stack-legend"><span><i style="background:#059669"></i>정부지원 ' + pg.toFixed(1) + '%</span><span><i style="background:#2563eb"></i>현금 자부담 ' + pc.toFixed(1) + '%</span><span><i style="background:#f5c451"></i>현물 자부담 ' + pk.toFixed(1) + '%</span></div>';
      var old = bar.nextElementSibling;
      if (old && old.classList.contains('stack-legend')) { old.outerHTML = legend; } else { bar.insertAdjacentHTML('afterend', legend); }
    }

    var warn = $('#calcWarn');
    if (warn) {
      if (cashPrepared > 0 && cashPrepared < cashMin) {
        warn.hidden = false;
        warn.className = 'warn-box';
        warn.textContent = '자부담 현금이 ' + num(cashMin - cashPrepared) + '만 원 부족합니다. 이 지역에서 정부지원 ' + num(gov) + '만 원을 받으려면 현금 최소 ' + num(cashMin) + '만 원이 필요합니다. (정부지원을 줄이거나 현금을 늘리세요)';
      } else if (cashPrepared >= cashMin && cashMin > 0) {
        warn.hidden = false;
        warn.className = 'warn-box ok';
        warn.textContent = '현금 자부담 충분 — 준비한 ' + num(cashPrepared) + '만 원 ≥ 최소 ' + num(cashMin) + '만 원. 남은 ' + num(cashPrepared - cashMin) + '만 원은 사업비 증액 또는 예비비로 둘 수 있습니다.';
      } else { warn.hidden = true; }
    }

    var formula = $('#calcFormula');
    if (formula) {
      formula.innerHTML = '<b>투명 산식</b><br>' +
        '<code>총사업비 = 정부지원 ÷ (1 − 자기부담률)</code> → ' + num(gov) + ' ÷ (1 − ' + (r.selfPct / 100) + ') = ' + num(total) + '만 원 (올림)<br>' +
        '<code>자기부담 = 총사업비 − 정부지원</code> → ' + num(total) + ' − ' + num(gov) + ' = ' + num(self) + '만 원<br>' +
        '<code>필요 현금 ≥ 총사업비 × ' + r.cashPct + '%</code> → ' + num(cashMin) + '만 원 (10만 원 단위 올림)<br>' +
        '<code>현물 ≤ 지역 한도</code> → ' + num(kind) + '만 원 (' + r.name + ': 현물 최대 ' + r.kindPct + '%)<br>' +
        '<span class="hint">※ 2026년 초기창업패키지 공고 예시(정부지원 1억 원 → 특별 1억 1,112만·우대 1억 2,500만·일반 1억 3,334만·비해당 1억 4,286만)와 같은 방식입니다. 10만 원 단위 올림 때문에 공고 예시와 수만 원 차이가 날 수 있습니다. 2027년 비율은 공고 확인.</span>';
    }

    // 지역별 비교표
    var table = $('#calcRegionTable');
    if (table) {
      var rows = D.calc.regions.map(function (rg) {
        var t = Math.ceil(gov / (1 - rg.selfPct / 100));
        var sf = t - gov;
        var cm = Math.ceil(t * rg.cashPct / 100 / 10) * 10;
        var kd = Math.max(0, sf - cm);
        return '<tr class="' + (rg.id === r.id ? 'hl' : '') + '"><td><b>' + esc(rg.name) + '</b><br><span class="hint">' + esc(rg.note) + '</span></td><td>' + rg.selfPct + '% 이상</td><td><b>' + num(t) + '만 원</b></td><td>' + num(sf) + '만 원</td><td><b>' + num(cm) + '만 원</b></td><td>' + num(kd) + '만 원</td></tr>';
      }).join('');
      table.innerHTML = '<thead><tr><th>지역 구분</th><th>자기부담률</th><th>총사업비</th><th>자기부담 합계</th><th>필요 현금(최소)</th><th>현물(최대)</th></tr></thead><tbody>' + rows + '</tbody>';
    }
    storeSet(C_KEY, calcState);
  }

  function renderBikmok() {
    var pos = $('#possibleList');
    if (pos) {
      pos.innerHTML = D.calc.possible.map(function (x, i) {
        return '<div class="bikmok"><h4>' + ic('check') + ' ' + (i + 1) + '. ' + esc(x.name) + '</h4>' +
          '<p>' + esc(x.desc) + '</p>' +
          '<p class="cond"><b>조건</b> ' + esc(x.cond) + '</p>' +
          '<p class="ev"><b>증빙</b> ' + esc(x.ev) + '</p></div>';
      }).join('');
    }
    var imp = $('#impossibleList');
    if (!imp) { return; }
    if (!imp.children.length) {
      imp.innerHTML = D.calc.impossible.map(function (x) {
        var on = impChecked.indexOf(x.id) >= 0;
        return '<label class="imp-item' + (on ? ' checked' : '') + '"><input type="checkbox" data-imp="' + esc(x.id) + '"' + (on ? ' checked' : '') + '><span><b>' + esc(x.label) + '</b><small>' + esc(x.why) + '</small></span></label>';
      }).join('');
      imp.addEventListener('change', function (e) {
        var cb = e.target.closest('input[data-imp]');
        if (!cb) { return; }
        var id = cb.getAttribute('data-imp');
        if (cb.checked) { if (impChecked.indexOf(id) < 0) { impChecked.push(id); } }
        else { impChecked = impChecked.filter(function (x) { return x !== id; }); }
        cb.closest('.imp-item').classList.toggle('checked', cb.checked);
        storeSet(IMP_KEY, impChecked);
        updateImpSummary();
      });
    }
    updateImpSummary();
  }
  function updateImpSummary() {
    var badge = $('#impBadge');
    var summary = $('#impSummary');
    if (badge) { badge.textContent = impChecked.length + '건 선택'; badge.className = 'badge ' + (impChecked.length ? 'danger' : 'ok'); }
    if (!summary) { return; }
    if (!impChecked.length) {
      summary.hidden = true;
      return;
    }
    var names = D.calc.impossible.filter(function (x) { return impChecked.indexOf(x.id) >= 0; }).map(function (x) { return x.label; });
    summary.hidden = false;
    summary.className = 'warn-box';
    summary.innerHTML = '<b>⚠ 내 계획에 불가·주의 비목 ' + impChecked.length + '건</b><br>' + names.map(function (n) { return '· ' + esc(n); }).join('<br>') + '<br><b>→ 사업비에서 빼거나, 인정되는 대체 비목(재료비·외주용역비·광고선전비 등)으로 바꾸세요.</b>';
  }

  function initCalc() {
    renderCalc();
    renderBikmok();
    var govInput = $('#calcGov');
    if (govInput) {
      govInput.addEventListener('input', function () { calcState.gov = Math.max(0, Number(govInput.value) || 0); renderCalc(); });
    }
    var sel = $('#calcRegion');
    if (sel) { sel.addEventListener('change', function () { calcState.region = sel.value; renderCalc(); }); }
    var cashInput = $('#calcCash');
    if (cashInput) { cashInput.addEventListener('input', function () { calcState.cash = Math.max(0, Number(cashInput.value) || 0); renderCalc(); }); }
    var presets = $('#calcPresets');
    if (presets) {
      presets.addEventListener('click', function (e) {
        var b = e.target.closest('.kchip');
        if (!b) { return; }
        calcState.gov = Number(b.getAttribute('data-v')) || 3000;
        renderCalc();
      });
    }
    var reset = $('#btnCalcReset');
    if (reset) {
      reset.addEventListener('click', function () {
        calcState = { gov: 3000, region: 'general', cash: 0 };
        renderCalc();
        toast('계산기를 초기화했습니다.');
      });
    }
  }

  /* ---------------- PSST 초안 ---------------- */
  var PS_KEY = 'sg2027_psst';
  var PS_FIELDS = ['psName', 'psProgram', 'psOwner', 'psOneline', 'psProblem', 'psSolution', 'psScale', 'psTeam', 'psMarket', 'psEdge', 'psPlan', 'psBudget'];
  var psExample = {
    psName: '마초마린 로컬 디저트 구독',
    psProgram: '2027 모두의 창업',
    psOwner: '홍길동',
    psOneline: '포항·경주 소도시 카페의 비수기 매출을 지역 특산물 디저트 구독으로 채운다',
    psProblem: '포항·경주 소도시 카페는 관광 성수기와 비수기 매출 격차가 크다. 지역 특산물을 활용한 기념품 디저트가 적어 관광객이 구매할 거리가 부족하고, 숙소·카페 간 연계 상품도 거의 없다.',
    psSolution: '지역 특산물(포항 과메기·경주 쌀 등)을 활용한 한정판 디저트와 정기 구독 키트를 만든다. 매장 판매와 함께 숙소·펜션 제휴(객실 웰컴 디저트)와 온라인 정기 구독을 병행해 비수기 매출을 확보한다.',
    psScale: '1~2개월: 시제품 4종 개발·숙소 제휴 10곳. 3~4개월: 온라인 구독 오픈·구독 200명. 5~6개월: 타 지역 카페 3곳에 레시피 라이선스. 6개월 목표 매출 월 1,200만 원, 구독 300명.',
    psTeam: '대표는 10년간 카페 운영·공인중개사 경력으로 지역 상권 네트워크 200곳을 보유. 파티시에 경력 5년 담당 1명, 콘텐츠·마케팅 담당 1명. 지역 농가·가공업체 협력처 3곳 확보.',
    psMarket: '포항·경주 연간 관광객 약 2,000만 명(공개 통계 참고), 인근 카페·펜션 500곳. 1차 목표는 제휴 숙소 10곳과 구독 고객 300명.',
    psEdge: '대형 프랜차이즈와 달리 지역 특산물·숙소 제휴·한정판 스토리를 결합해 관광객과 지역 주민을 동시에 잡는다.',
    psPlan: '1~2개월: 시제품·상표 출원·숙소 제휴 / 3~4개월: 구독몰 오픈·마케팅 / 5~6개월: 라이선스·매출 검증',
    psBudget: '재료비·시제품 1,200만 / 마케팅·광고선전비 500만 / 지식재산권 출원 300만 / 외주용역(구독몰) 1,000만 — 전부 인정 비목, 2,000만 원 초과 외주는 사전심의·견적 2곳'
  };
  function collectPsst() {
    var out = {};
    PS_FIELDS.forEach(function (id) { var el = $('#' + id); out[id] = el ? el.value.trim() : ''; });
    return out;
  }
  function savePsst() { storeSet(PS_KEY, collectPsst()); }
  function psstDocHtml(v) {
    var hasCore = v.psProblem || v.psSolution || v.psScale || v.psTeam;
    if (!hasCore) {
      return '<p class="empty">왼쪽에서 <b>P 문제 · S 해결 · S 성장전략 · T 팀</b>을 입력하고 [초안 생성]을 누르면 이곳에 사업계획서 구조가 만들어집니다.<br>처음이라면 [예시 채우기]로 예시를 불러와 구조를 먼저 볼 수 있습니다.</p>';
    }
    function block(title, key) {
      var t = v[key];
      return '<h2>' + title + '</h2>' + (t ? '<p>' + esc(t) + '</p>' : '<p style="color:#94a3b8">— (입력 필요)</p>');
    }
    var meta = [];
    if (v.psProgram) { meta.push('지원사업: ' + v.psProgram); }
    if (v.psOwner) { meta.push('대표자: ' + v.psOwner); }
    meta.push('작성일: ' + todayStr());
    meta.push('초안 도구: 창업자금 나침반 2027 v1.0');

    var html = '<div class="psst-doc">' +
      '<h1>' + esc(v.psName || '사업계획서 초안') + '</h1>' +
      '<p class="doc-meta">' + esc(meta.join(' · ')) + '</p>' +
      (v.psOneline ? '<p class="doc-oneline">' + esc(v.psOneline) + '</p>' : '') +
      block('Ⅰ. 문제 인식 (Problem)', 'psProblem') +
      block('Ⅱ. 실현 가능성 (Solution)', 'psSolution') +
      (v.psEdge ? '<h3>차별점 · 경쟁 대비 우위</h3><p>' + esc(v.psEdge) + '</p>' : '') +
      (v.psMarket ? '<h3>고객 · 시장 규모</h3><p>' + esc(v.psMarket) + '</p>' : '') +
      block('Ⅲ. 성장전략 (Scale-up)', 'psScale') +
      (v.psPlan ? '<h3>6개월 실행 일정</h3><p>' + esc(v.psPlan) + '</p>' : '') +
      (v.psBudget ? '<h3>자금 사용 계획</h3><p>' + esc(v.psBudget) + '</p>' : '') +
      block('Ⅳ. 팀 구성 (Team)', 'psTeam') +
      '<p class="doc-tip">※ 이 초안은 입력한 내용을 PSST 구조로 정리한 참고 자료입니다. 공고의 평가 항목·배점·글자 수 제한에 맞춰 다듬고, 수치·실적은 증빙 가능한 값만 쓰세요.</p>' +
      '</div>';
    return html;
  }
  function renderPsst() {
    var out = $('#psstOut');
    if (!out) { return; }
    var v = collectPsst();
    out.innerHTML = psstDocHtml(v);
    var total = PS_FIELDS.reduce(function (a, id) { return a + (v[id] ? v[id].length : 0); }, 0);
    var cnt = $('#psstCount'); if (cnt) { cnt.textContent = num(total) + '자'; }
  }
  function psstPlainText(v) {
    var lines = [];
    lines.push((v.psName || '사업계획서 초안'));
    var meta = [];
    if (v.psProgram) { meta.push('지원사업: ' + v.psProgram); }
    if (v.psOwner) { meta.push('대표자: ' + v.psOwner); }
    meta.push('작성일: ' + todayStr());
    lines.push(meta.join(' · '));
    if (v.psOneline) { lines.push('', '[한 줄 아이템] ' + v.psOneline); }
    lines.push('', 'Ⅰ. 문제 인식 (Problem)', v.psProblem || '(입력 필요)');
    lines.push('', 'Ⅱ. 실현 가능성 (Solution)', v.psSolution || '(입력 필요)');
    if (v.psEdge) { lines.push('', '[차별점]', v.psEdge); }
    if (v.psMarket) { lines.push('', '[고객·시장]', v.psMarket); }
    lines.push('', 'Ⅲ. 성장전략 (Scale-up)', v.psScale || '(입력 필요)');
    if (v.psPlan) { lines.push('', '[6개월 실행 일정]', v.psPlan); }
    if (v.psBudget) { lines.push('', '[자금 사용 계획]', v.psBudget); }
    lines.push('', 'Ⅳ. 팀 구성 (Team)', v.psTeam || '(입력 필요)');
    return lines.join('\n');
  }
  function initPsst() {
    var saved = storeGet(PS_KEY, null);
    PS_FIELDS.forEach(function (id) {
      var el = $('#' + id);
      if (!el) { return; }
      if (saved && typeof saved[id] === 'string') { el.value = saved[id]; }
      el.addEventListener('input', function () { savePsst(); renderPsst(); });
    });
    renderPsst();

    var ex = $('#btnPsstExample');
    if (ex) {
      ex.addEventListener('click', function () {
        PS_FIELDS.forEach(function (id) { var el = $('#' + id); if (el) { el.value = psExample[id] || ''; } });
        savePsst(); renderPsst(); toast('예시를 채웠습니다 — 내 내용으로 고쳐 보세요.');
      });
    }
    var gen = $('#btnPsstGen');
    if (gen) {
      gen.addEventListener('click', function () {
        var v = collectPsst();
        if (!(v.psProblem || v.psSolution || v.psScale || v.psTeam)) {
          toast('P 문제·S 해결·S 성장전략·T 팀 중 하나 이상을 입력해 주세요.');
          var p = $('#psProblem'); if (p) { p.focus(); }
          return;
        }
        savePsst(); renderPsst();
        toast('PSST 초안을 생성했습니다.');
      });
    }
    var clear = $('#btnPsstClear');
    if (clear) {
      clear.addEventListener('click', function () {
        PS_FIELDS.forEach(function (id) { var el = $('#' + id); if (el) { el.value = ''; } });
        savePsst(); renderPsst(); toast('입력을 비웠습니다.');
      });
    }
    var copy = $('#btnPsstCopy');
    if (copy) {
      copy.addEventListener('click', function () {
        var v = collectPsst();
        if (!(v.psProblem || v.psSolution || v.psScale || v.psTeam)) { toast('먼저 초안을 생성해 주세요.'); return; }
        var text = psstPlainText(v);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { toast('초안을 복사했습니다.'); }).catch(function () { fallbackCopy(text); });
        } else { fallbackCopy(text); }
      });
    }
    var print = $('#btnPsstPrint');
    if (print) {
      print.addEventListener('click', function () {
        var v = collectPsst();
        if (!(v.psProblem || v.psSolution || v.psScale || v.psTeam)) { toast('먼저 초안을 생성해 주세요.'); return; }
        openPrint(psstDocHtml(v));
      });
    }
    var save = $('#btnPsstSave');
    if (save) { save.addEventListener('click', function () { savePsst(); toast('내 브라우저에 초안을 저장했습니다.'); }); }

    var overlay = $('#printOverlay');
    var closeP = $('#btnClosePrint');
    var doP = $('#btnDoPrint');
    if (closeP) { closeP.addEventListener('click', closePrint); }
    if (doP) { doP.addEventListener('click', function () { window.print(); }); }
    if (overlay) {
      overlay.addEventListener('click', function (e) { if (e.target === overlay) { closePrint(); } });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !overlay.hidden) { closePrint(); } });
    }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('초안을 복사했습니다.'); } catch (e) { toast('복사가 되지 않았습니다 — 길게 눌러 선택해 복사하세요.'); }
    document.body.removeChild(ta);
  }
  function openPrint(html) {
    var ps = $('#printSheet'), pa = $('#printArea'), ov = $('#printOverlay');
    if (ps) { ps.innerHTML = html; }
    if (pa) { pa.innerHTML = html; }
    if (ov) { ov.hidden = false; }
  }
  function closePrint() {
    var ov = $('#printOverlay');
    if (ov) { ov.hidden = true; }
  }

  /* ---------------- 캘린더 & 서류 ---------------- */
  var selectedMonth = 1;
  function programsOfMonth(m) {
    return D.programs.filter(function (p) { return (p.month || []).indexOf(m) >= 0; });
  }
  function renderCalendar() {
    var grid = $('#calGrid');
    if (!grid) { return; }
    grid.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) {
      var ps = programsOfMonth(m);
      var ex = (D.monthExtra && D.monthExtra[m]) || [];
      var names = ps.slice(0, 3).map(function (p) {
        return '<span class="cal-name">' + esc(p.short) + '</span>';
      }).join('');
      var more = (ps.length + ex.length) > 3 ? '<span class="cal-more">+' + (ps.length + ex.length - Math.min(ps.length, 3)) + '개</span>' : '';
      return '<button type="button" class="cal-cell' + (m === selectedMonth ? ' active' : '') + '" data-month="' + m + '" aria-label="2027년 ' + m + '월 일정 보기">' +
        '<span class="cal-month">2027.' + String(m).padStart(2, '0') + ' <small>' + (ps.length ? ps.length + '개 사업' : '상시·수시') + '</small></span>' +
        '<span class="cal-names">' + names + more + '</span>' +
        '<span class="cal-note">' + esc((D.monthNotes && D.monthNotes[m]) || '') + '</span>' +
      '</button>';
    }).join('');
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.cal-cell');
      if (!b) { return; }
      selectedMonth = Number(b.getAttribute('data-month')) || 1;
      $$('.cal-cell', grid).forEach(function (c) { c.classList.toggle('active', Number(c.getAttribute('data-month')) === selectedMonth); });
      renderMonthDetail();
      var card = $('#monthDetailCard');
      if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });

    var tabs = $('#monthTabs');
    if (tabs) {
      tabs.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) {
        return '<button type="button" data-m="' + m + '"' + (m === selectedMonth ? ' class="active"' : '') + '>' + m + '월</button>';
      }).join('');
      tabs.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-m]');
        if (!b) { return; }
        selectedMonth = Number(b.getAttribute('data-m')) || 1;
        $$('.cal-cell', grid).forEach(function (c) { c.classList.toggle('active', Number(c.getAttribute('data-month')) === selectedMonth); });
        $$('button', tabs).forEach(function (x) { x.classList.toggle('active', Number(x.getAttribute('data-m')) === selectedMonth); });
        renderMonthDetail();
      });
    }
    renderMonthDetail();
  }
  function renderMonthDetail() {
    var box = $('#monthDetail');
    var title = $('#monthDetailTitle');
    if (!box) { return; }
    if (title) { title.textContent = '2027년 ' + selectedMonth + '월 일정 상세'; }
    var ps = programsOfMonth(selectedMonth);
    var ex = (D.monthExtra && D.monthExtra[selectedMonth]) || [];
    var html = '<div class="month-detail-note">' + esc((D.monthNotes && D.monthNotes[selectedMonth]) || '') + '</div>';
    html += '<div class="month-prog-list">';
    ps.forEach(function (p) {
      var dd = ddayInfo(p);
      html += '<div class="month-prog"><b>' + esc(p.name) + '</b><span class="mp-meta">' + esc(p.agency) + ' · ' + esc(p.budget) + '</span>' +
        '<span class="mp-date">' + esc(p.dateLabel) + '</span><span class="dday ' + dd.cls + '">' + esc(dd.text) + ' <small>' + esc(dd.sub) + '</small></span>' +
        dateStatusBadge(p) +
        '<a href="' + esc(p.officialUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(p.officialName) + ' ↗</a></div>';
    });
    ex.forEach(function (e) {
      html += '<div class="month-prog"><b>' + esc(e) + '</b><span class="badge soft">메모</span></div>';
    });
    if (!ps.length && !ex.length) {
      html += '<div class="empty-box">이 달에 예정된 주요 창업지원 공고는 없습니다. 수시·상시 사업(여성창업보육센터·보증 등)은 [통합공고 매칭]에서 「상시」로 확인하세요.</div>';
    }
    html += '</div>';
    box.innerHTML = html;
  }

  var DOC_KEY = 'sg2027_docs';
  var docChecked = storeGet(DOC_KEY, {});
  if (!docChecked || typeof docChecked !== 'object') { docChecked = {}; }
  function renderDocs() {
    var box = $('#docGroups');
    if (!box) { return; }
    box.innerHTML = D.docGroups.map(function (g) {
      return '<div class="doc-group"><h3><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-' + esc(g.icon) + '"/></svg> ' + esc(g.title) + '</h3><div class="doc-items">' +
        g.items.map(function (it) {
          var on = !!docChecked[it.id];
          return '<label class="doc-item' + (on ? ' done' : '') + '"><input type="checkbox" data-doc="' + esc(it.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(it.label) + '</span></label>';
        }).join('') + '</div></div>';
    }).join('');
    box.addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-doc]');
      if (!cb) { return; }
      var id = cb.getAttribute('data-doc');
      docChecked[id] = cb.checked;
      if (!cb.checked) { delete docChecked[id]; }
      cb.closest('.doc-item').classList.toggle('done', cb.checked);
      storeSet(DOC_KEY, docChecked);
      updateDocProgress();
    });
    updateDocProgress();

    var reset = $('#btnResetDocs');
    if (reset) {
      var armed = false, tmr = null;
      reset.addEventListener('click', function () {
        if (!armed) {
          armed = true;
          toast('한 번 더 누르면 체크가 모두 해제됩니다.');
          clearTimeout(tmr);
          tmr = setTimeout(function () { armed = false; }, 3200);
          return;
        }
        armed = false;
        docChecked = {};
        storeSet(DOC_KEY, docChecked);
        $$('#docGroups input[data-doc]').forEach(function (cb) { cb.checked = false; cb.closest('.doc-item').classList.remove('done'); });
        updateDocProgress();
        toast('서류 체크를 초기화했습니다.');
      });
    }
  }
  function updateDocProgress() {
    var all = [];
    D.docGroups.forEach(function (g) { g.items.forEach(function (it) { all.push(it.id); }); });
    var done = all.filter(function (id) { return !!docChecked[id]; }).length;
    var pct = all.length ? Math.round(done / all.length * 100) : 0;
    var bar = $('#docProgressBar'); if (bar) { bar.style.width = pct + '%'; }
    var lbl = $('#docProgressLabel'); if (lbl) { lbl.textContent = done + ' / ' + all.length + ' (' + pct + '%)'; }
  }

  /* ---------------- 벤치마크 ---------------- */
  function renderBench() {
    var ig = $('#insightGrid');
    if (ig) {
      ig.innerHTML = D.benchmarks.insights.map(function (x) {
        var src = D.benchmarks.sources.filter(function (s) { return s.id === x.src; })[0];
        return '<div class="insight"><b>' + esc(x.stat) + '</b><p>' + esc(x.text) + '</p>' +
          (src ? '<a href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">출처: ' + esc(src.title.split(' — ')[0]) + ' ↗</a>' : '') + '</div>';
      }).join('');
    }
    var dom = $('#domesticTable');
    if (dom) {
      dom.innerHTML = '<table class="bench-table"><thead><tr><th>플랫폼</th><th>운영</th><th>역할</th><th>강점</th><th>한계 · 불편</th></tr></thead><tbody>' +
        D.benchmarks.domestic.map(function (d) {
          return '<tr><td><span class="bench-name">' + esc(d.name) + '</span><a href="' + esc(d.url) + '" target="_blank" rel="noopener noreferrer">공식 페이지 ↗</a></td>' +
            '<td>' + esc(d.operator) + '</td><td>' + esc(d.role) + '</td><td>' + esc(d.strength) + '</td><td>' + esc(d.limit) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    var glo = $('#globalTable');
    if (glo) {
      glo.innerHTML = '<table class="bench-table"><thead><tr><th>플랫폼</th><th>가격 (확인 2026-11~12)</th><th>핵심 기능</th><th>한계</th></tr></thead><tbody>' +
        D.benchmarks.global.map(function (g) {
          return '<tr><td><span class="bench-name">' + esc(g.name) + '</span><a href="' + esc(g.url) + '" target="_blank" rel="noopener noreferrer">원문 ↗</a></td>' +
            '<td>' + esc(g.price) + '</td><td>' + esc(g.feature) + '</td><td>' + esc(g.limit) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    var src = $('#sourceList');
    if (src) {
      src.innerHTML = D.benchmarks.sources.map(function (s) {
        return '<li>' + esc(s.title) + ' — <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.url) + '</a></li>';
      }).join('');
      var sc = $('#sourceCount'); if (sc) { sc.textContent = D.benchmarks.sources.length + '건'; }
    }
    var lim = $('#limitsList');
    if (lim) { lim.innerHTML = D.limitations.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); }
    var port = $('#portalLinks');
    if (port) {
      port.innerHTML = D.portals.map(function (p) {
        return '<a class="portal" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<svg class="pic" viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-' + esc(p.icon) + '"/></svg>' +
          '<span><b>' + esc(p.name) + ' ↗</b><small>' + esc(p.desc) + '</small></span></a>';
      }).join('');
    }
  }

  /* ---------------- 초기화 ---------------- */
  function init() {
    initFs();
    initShare();
    initTabs();
    renderKpis();
    renderFilters();
    renderPrograms();
    initProgramEvents();
    initDiag();
    initCalc();
    initPsst();
    renderCalendar();
    renderDocs();
    renderBench();

    var hm = $('#btnHeroMatch');
    if (hm) { hm.addEventListener('click', function () { activateTab('match', { scroll: true }); }); }
    var hd = $('#btnHeroDiag');
    if (hd) { hd.addEventListener('click', function () { activateTab('diagnose', { scroll: true }); runDiag(); }); }
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); }
  else { init(); }

  /* 검증용 노출 (앱 로직은 위에서 모두 초기화됨) */
  window.SG_APP = { activateTab: activateTab, computeScore: computeScore, filterState: filterState, renderPrograms: renderPrograms, runDiag: runDiag, renderCalc: renderCalc, renderPsst: renderPsst, renderCalendar: renderCalendar, calcState: calcState };
})();
