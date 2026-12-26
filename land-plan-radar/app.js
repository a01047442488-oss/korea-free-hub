/* 국토선점 레이더 (Land Plan Radar) v2.0 — 앱 로직 (자체 제작 · 외부 의존 0) */
(function () {
  'use strict';
  var D = window.LPR_DATA;
  if (!D) { console.error('LPR_DATA missing'); return; }

  var LS_KEY = 'lpr_v1';
  var AXIS_KEYS = ['p', 't', 's', 'a'];
  var AXIS_LABELS = { p: '정책 확정성', t: '교통 파급력', s: '공급 희소성', a: '경매 선점 매력' };
  var PALETTE = ['#2563EB', '#7C3AED', '#0891B2', '#D97706', '#DB2777'];

  function qs(s, r) { return (r || document).querySelector(s); }
  function qsa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function won(n) { return Number(n).toLocaleString('ko-KR'); }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function uid() { return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ───────── 데이터 인덱스 ───────── */
  var regionsById = {};
  var axes = [];
  var axesById = {};
  D.regions.forEach(function (r) {
    regionsById[r.id] = r;
    (r.axes || []).forEach(function (a) {
      a.regionId = r.id;
      axes.push(a);
      axesById[a.id] = a;
    });
  });
  var relocById = {};
  D.relocation.forEach(function (x) { relocById[x.id] = x; });

  /* ───────── 상태 ───────── */
  var state = {
    tab: 'auction',
    policySub: 'radar',
    aucGroup: '전체', aucType: '전체', aucDate: 'all', aucSource: 'all', aucRights: 'all', aucSort: 'date', aucSelected: null,
    sido: 'all', pole: 'all', stage: 'all', theme: 'all', term: 'all',
    weights: { p: 30, t: 25, s: 20, a: 25 },
    sort: 'score',
    selectedAxis: null,
    regionTab: 'gyeongbuk',
    chanceAsset: '전체', chanceRegion: '전체',
    deskAxis: 'gyeongbuk-pohang',
    saved: [],
    memos: [],
    checks: {},
    trial: null,
    fs: 0,
    guideCollapsed: false
  };

  function loadState() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      var p = JSON.parse(raw);
      if (p.weights) state.weights = { p: +p.weights.p || 0, t: +p.weights.t || 0, s: +p.weights.s || 0, a: +p.weights.a || 0 };
      if (p.saved && Array.isArray(p.saved)) state.saved = p.saved;
      if (p.memos && Array.isArray(p.memos)) state.memos = p.memos;
      if (p.checks && typeof p.checks === 'object') state.checks = p.checks;
      if (p.trial && p.trial.start) state.trial = p.trial;
      if (typeof p.deskAxis === 'string' && axesById[p.deskAxis]) state.deskAxis = p.deskAxis;
      if (typeof p.regionTab === 'string' && regionsById[p.regionTab]) state.regionTab = p.regionTab;
      if (typeof p.selectedAxis === 'string' && axesById[p.selectedAxis]) state.selectedAxis = p.selectedAxis;
      if (typeof p.fs === 'number') state.fs = p.fs;
      if (p.guideCollapsed) state.guideCollapsed = true;
    } catch (e) { /* ignore corrupt */ }
  }
  function saveState() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        weights: state.weights, saved: state.saved, memos: state.memos, checks: state.checks,
        trial: state.trial, deskAxis: state.deskAxis, regionTab: state.regionTab,
        selectedAxis: state.selectedAxis, fs: state.fs, guideCollapsed: state.guideCollapsed
      }));
    } catch (e) { /* ignore quota */ }
  }

  /* ───────── 점수 ───────── */
  function weightSum(w) { return (w.p + w.t + w.s + w.a) || 1; }
  function scoreOf(axis, w) {
    w = w || state.weights;
    var s = weightSum(w);
    if (!(w.p + w.t + w.s + w.a)) { w = { p: 30, t: 25, s: 20, a: 25 }; s = 100; }
    return Math.round((axis.scores.p * w.p + axis.scores.t * w.t + axis.scores.s * w.s + axis.scores.a * w.a) / s * 10) / 10;
  }
  function lvClass(txt) {
    var s = String(txt || '');
    if (/(확정 전|미확정|검토|계획|협의|정비|기본계획 고시 ·|단계)/.test(s)) return 'warn';
    return 'ok';
  }

  /* ───────── 토스트 ───────── */
  var toastTimer = null;
  function toast(msg) {
    var t = qs('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }

  /* ───────── 필터 ───────── */
  function filteredAxes() {
    return axes.filter(function (a) {
      var r = regionsById[a.regionId];
      if (state.sido !== 'all') {
        if (state.sido === 'pohang-gyeongbuk') { if (a.regionId !== 'gyeongbuk') return false; }
        else if (a.regionId !== state.sido) return false;
      }
      if (state.pole !== 'all' && r.pole !== state.pole) return false;
      if (state.stage !== 'all' && a.stage !== state.stage) return false;
      if (state.theme !== 'all' && a.theme !== state.theme) return false;
      if (state.term !== 'all' && a.term !== state.term) return false;
      return true;
    });
  }
  function sortedFiltered() {
    var list = filteredAxes().map(function (a) { return { a: a, score: scoreOf(a) }; });
    var k = state.sort;
    list.sort(function (x, y) {
      if (k === 'score') return y.score - x.score || x.a.title.localeCompare(y.a.title, 'ko');
      return (y.a.scores[k] - x.a.scores[k]) || (y.score - x.score);
    });
    return list;
  }

  /* ═════════════ 렌더: 필터 칩 ═════════════ */
  function renderFilters() {
    // 시·도 17 + 전국 + 포항·경북
    var h = '<button class="chip' + (state.sido === 'all' ? ' on' : '') + '" data-sido="all">전국 17개 시·도</button>';
    h += '<button class="chip chip-pohang' + (state.sido === 'pohang-gyeongbuk' ? ' on' : '') + '" data-sido="pohang-gyeongbuk">📍 포항·경북</button>';
    D.sidoOrder.forEach(function (id) {
      var r = regionsById[id];
      var cnt = r.axes.length;
      h += '<button class="chip' + (state.sido === id ? ' on' : '') + '" data-sido="' + id + '">' + esc(r.short) + '<span class="n">' + cnt + '</span></button>';
    });
    qs('#sidoChips').innerHTML = h;

    var hp = '<button class="chip' + (state.pole === 'all' ? ' on' : '') + '" data-pole="all">전체</button>';
    D.poles.forEach(function (p) {
      hp += '<button class="chip' + (state.pole === p.id ? ' on' : '') + '" data-pole="' + esc(p.id) + '">' + esc(p.label) + '</button>';
    });
    qs('#poleChips').innerHTML = hp;

    var hs = '<button class="chip' + (state.stage === 'all' ? ' on' : '') + '" data-stage="all">전체 단계</button>';
    D.stages.forEach(function (s) {
      hs += '<button class="chip' + (state.stage === s ? ' on' : '') + '" data-stage="' + esc(s) + '">' + esc(s) + '</button>';
    });
    qs('#stageChips').innerHTML = hs;

    var ht = '<button class="chip' + (state.theme === 'all' ? ' on' : '') + '" data-theme="all">전체 테마</button>';
    D.themes.forEach(function (t) {
      ht += '<button class="chip' + (state.theme === t ? ' on' : '') + '" data-theme="' + esc(t) + '">' + esc(t) + '</button>';
    });
    qs('#themeChips').innerHTML = ht;

    var hm = '<button class="chip' + (state.term === 'all' ? ' on' : '') + '" data-term="all">전체</button>';
    D.terms.forEach(function (t) {
      hm += '<button class="chip' + (state.term === t.id ? ' on' : '') + '" data-term="' + esc(t.id) + '">' + esc(t.label) + '</button>';
    });
    qs('#termChips').innerHTML = hm;
  }

  function renderWeights() {
    qs('#wP').value = state.weights.p; qs('#wT').value = state.weights.t;
    qs('#wS').value = state.weights.s; qs('#wA').value = state.weights.a;
    qs('#wPv').textContent = state.weights.p; qs('#wTv').textContent = state.weights.t;
    qs('#wSv').textContent = state.weights.s; qs('#wAv').textContent = state.weights.a;
    qs('#wSumLabel').textContent = '합계 ' + weightSum(state.weights);
  }

  /* ═════════════ 3단 근거 배지 ═════════════ */
  function evTriad(axis, full) {
    var r = regionsById[axis.regionId];
    var natText = axis.evidence.national;
    var metText = axis.evidence.metro;
    var manText = axis.evidence.manage;
    var metLv = (r.metro && r.metro.status) || '확인 필요';
    var cls = full ? 'ev-triad ev-full' : 'ev-triad';
    return '<div class="' + cls + '">' +
      '<div class="ev ev-national"><span class="ev-tag">국토종합계획 근거</span><span class="ev-lv ' + lvClass('확정 고시') + '">제5차 국토종합계획 · 확정 고시</span><p>' + esc(natText) + '</p></div>' +
      '<div class="ev ev-metro"><span class="ev-tag">시·도 도시기본계획 근거</span><span class="ev-lv ' + lvClass(metLv) + '">' + esc(metLv) + '</span><p>' + esc(metText) + '</p></div>' +
      '<div class="ev ev-manage"><span class="ev-tag">도시관리계획 근거</span><span class="ev-lv ' + lvClass(axis.evidenceLevel) + '">' + esc(axis.evidenceLevel) + '</span><p>' + esc(manText) + '</p></div>' +
      '</div>';
  }

  function scoreBars(axis) {
    return '<div class="score-bars">' + AXIS_KEYS.map(function (k) {
      return '<div class="sb ' + k + '"><div class="sb-top"><span>' + AXIS_LABELS[k] + '</span><b>' + axis.scores[k] + '</b></div><div class="sb-track"><div class="sb-fill" style="width:' + axis.scores[k] + '%"></div></div></div>';
    }).join('') + '</div>';
  }

  function stageClass(s) { return s === '고시·승인' ? '고시승인' : s; }

  function badges(axis, r, includeScore) {
    return '<span class="badge region">' + esc(r.short) + '</span>' +
      '<span class="badge stage-' + stageClass(axis.stage) + '">' + esc(axis.stage) + '</span>' +
      '<span class="badge term">' + esc(axis.theme) + '</span>' +
      '<span class="badge term">' + esc((D.terms.filter(function (t) { return t.id === axis.term; })[0] || {}).label || axis.term) + '</span>' +
      (includeScore ? '<span class="badge trial">선점점수 ' + scoreOf(axis) + '</span>' : '');
  }

  function isSaved(id) { return state.saved.some(function (s) { return s.id === id; }); }

  function axisCard(axis, rank) {
    var r = regionsById[axis.regionId];
    var sc = scoreOf(axis);
    var sv = isSaved(axis.id);
    return '<article class="axis-card' + (state.selectedAxis === axis.id ? ' sel' : '') + '" data-axis-card="' + axis.id + '">' +
      '<div class="ac-top">' + badges(axis, r) + (rank ? '<span class="ac-rank">#' + rank + '</span>' : '') + '</div>' +
      '<h3>' + esc(axis.title) + '</h3>' +
      '<p class="ac-district">' + esc(axis.district) + '</p>' +
      '<div class="ac-score-row"><span class="ac-score"><b>' + sc + '</b><span>선점점수 / 100</span></span>' +
      '<button class="btn btn-sm" type="button" data-act="detail" data-id="' + axis.id + '">상세 근거</button>' +
      '<button class="btn btn-sm" type="button" data-act="desk" data-id="' + axis.id + '">워크벤치로</button></div>' +
      scoreBars(axis) +
      evTriad(axis, false) +
      '<div class="risk-row">' + axis.risk.map(function (x) { return '<span class="risk-chip">' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="ac-actions">' +
      '<button class="btn btn-sm' + (sv ? ' on' : '') + '" type="button" data-act="save" data-id="' + axis.id + '"><svg aria-hidden="true"><use href="#ic-bookmark"></use></svg>' + (sv ? '관심 저장됨' : '관심 저장') + '</button>' +
      '<button class="btn btn-sm" type="button" data-act="region" data-id="' + axis.regionId + '"><svg aria-hidden="true"><use href="#ic-map"></use></svg>' + esc(r.short) + ' 3단 보기</button>' +
      '</div></article>';
  }

  /* ═════════════ 레이더 차트 ═════════════ */
  function polar(cx, cy, r, angDeg) {
    var a = angDeg * Math.PI / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }
  function polygonPoints(vals, cx, cy, R) {
    var angs = { p: -90, t: 0, s: 90, a: 180 };
    return AXIS_KEYS.map(function (k) {
      var pt = polar(cx, cy, R * (vals[k] / 100), angs[k]);
      return pt[0].toFixed(1) + ',' + pt[1].toFixed(1);
    }).join(' ');
  }
  function radarSVG(items, selectedId) {
    var cx = 160, cy = 160, R = 104;
    var svg = '<svg viewBox="0 0 320 320" role="img" aria-label="4축 레이더 차트">';
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#F7FBFF" stroke="#D7E5FB" stroke-width="1"/>';
    [0.25, 0.5, 0.75].forEach(function (f) {
      svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R * f).toFixed(1) + '" fill="none" stroke="#E3EEFC" stroke-width="1" stroke-dasharray="3 3"/>';
    });
    [-90, 0, 90, 180].forEach(function (ang) {
      var pt = polar(cx, cy, R, ang);
      svg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + pt[0].toFixed(1) + '" y2="' + pt[1].toFixed(1) + '" stroke="#CBDDF7" stroke-width="1.2"/>';
    });
    // 축 라벨 (왼쪽·오른쪽은 아래 대각선 바깥으로 내려 폴리곤·수치와 겹치지 않게)
    svg += '<text x="' + cx + '" y="' + (cy - R - 22) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#33456B">정책 확정성</text>';
    svg += '<text x="' + cx + '" y="' + (cy + R + 34) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#33456B">공급 희소성</text>';
    svg += '<text x="' + (cx + R * 0.62).toFixed(1) + '" y="' + (cy + R * 0.62 + 10).toFixed(1) + '" text-anchor="start" font-size="12" font-weight="800" fill="#33456B">교통 파급력</text>';
    svg += '<text x="' + (cx - R * 0.62).toFixed(1) + '" y="' + (cy + R * 0.62 + 10).toFixed(1) + '" text-anchor="end" font-size="12" font-weight="800" fill="#33456B">경매 선점 매력</text>';
    // 상위 5개 (배경)
    items.slice(0, 5).forEach(function (it, i) {
      if (it.a.id === selectedId) return;
      svg += '<polygon points="' + polygonPoints(it.a.scores, cx, cy, R) + '" fill="' + PALETTE[i % PALETTE.length] + '" fill-opacity="0.05" stroke="' + PALETTE[i % PALETTE.length] + '" stroke-width="1.4" stroke-opacity="0.55"/>';
    });
    // 선택 축
    var sel = items.filter(function (it) { return it.a.id === selectedId; })[0] || items[0];
    if (sel) {
      svg += '<polygon points="' + polygonPoints(sel.a.scores, cx, cy, R) + '" fill="url(#g-hero)" fill-opacity="0.38" stroke="#1D4ED8" stroke-width="2.6" stroke-linejoin="round"/>';
      var angs = { p: -90, t: 0, s: 90, a: 180 };
      AXIS_KEYS.forEach(function (k) {
        var pt = polar(cx, cy, R * (sel.a.scores[k] / 100), angs[k]);
        svg += '<circle cx="' + pt[0].toFixed(1) + '" cy="' + pt[1].toFixed(1) + '" r="4" fill="#fff" stroke="#1D4ED8" stroke-width="2"/>';
        var lp = polar(cx, cy, R * (sel.a.scores[k] / 100) + 13, angs[k]);
        var anchor = (k === 'p' || k === 's') ? 'middle' : (k === 't' ? 'start' : 'end');
        if (k === 'p') { lp[1] -= 4; } else if (k === 's') { lp[1] += 6; }
        svg += '<text x="' + lp[0].toFixed(1) + '" y="' + lp[1].toFixed(1) + '" text-anchor="' + anchor + '" font-size="12" font-weight="900" fill="#1D4ED8">' + sel.a.scores[k] + '</text>';
      });
    }
    svg += '</svg>';
    return svg;
  }

  function renderRadar() {
    var list = sortedFiltered();
    var selId = state.selectedAxis;
    var inList = list.some(function (x) { return x.a.id === selId; });
    if (!inList && list.length) { selId = list[0].a.id; state.selectedAxis = selId; }
    qs('#radarChart').innerHTML = list.length ? radarSVG(list, selId) : '<p class="hint" style="padding:30px; text-align:center;">조건에 맞는 선점 축이 없습니다. 필터를 넓혀 보세요.</p>';

    // 범례 (상위 5 + 선택)
    var legIds = {};
    var legItems = [];
    list.slice(0, 5).forEach(function (it) { legIds[it.a.id] = 1; legItems.push(it); });
    var selIt = list.filter(function (it) { return it.a.id === selId; })[0];
    if (selIt && !legIds[selIt.a.id]) legItems.push(selIt);
    qs('#radarLegend').innerHTML = legItems.map(function (it, i) {
      return '<button class="lg-item' + (it.a.id === selId ? ' on' : '') + '" type="button" data-sel-axis="' + it.a.id + '"><span class="lg-dot" style="background:' + PALETTE[i % PALETTE.length] + '"></span>' + esc(it.a.title) + '</button>';
    }).join('');

    // 요약 카드
    if (selIt) {
      var a = selIt.a, r = regionsById[a.regionId];
      var sv = isSaved(a.id);
      qs('#radarSummary').innerHTML =
        '<div class="summary-card">' +
        '<div class="big"><b>' + selIt.score + '</b><span style="font-size:.78rem; font-weight:800; color:var(--muted);">/ 100 선점점수</span><span class="badge trial" style="margin-left:auto;">가중치 ' + state.weights.p + '·' + state.weights.t + '·' + state.weights.s + '·' + state.weights.a + '</span></div>' +
        '<h3>' + esc(a.title) + '</h3>' +
        '<div class="summary-meta">' + badges(a, r) + '</div>' +
        '<p class="sub" style="margin-top:6px;">' + esc(a.district) + ' · ' + esc(a.evidenceLevel) + '</p>' +
        scoreBars(a) +
        evTriad(a, false) +
        '<div class="ac-actions" style="margin-top:10px;">' +
        '<button class="btn btn-primary btn-sm" type="button" data-act="detail" data-id="' + a.id + '">상세 근거 보기</button>' +
        '<button class="btn btn-sm" type="button" data-act="desk" data-id="' + a.id + '">워크벤치로</button>' +
        '<button class="btn btn-sm' + (sv ? ' on' : '') + '" type="button" data-act="save" data-id="' + a.id + '">' + (sv ? '관심 저장됨' : '관심 저장') + '</button>' +
        '</div></div>';
    } else {
      qs('#radarSummary').innerHTML = '<div class="summary-card"><p class="sub">조건에 맞는 선점 축이 없습니다.</p></div>';
    }

    // 17개 시·도 히트 타일
    var bestByRegion = {};
    list.forEach(function (it) {
      var rid = it.a.regionId;
      if (!bestByRegion[rid] || it.score > bestByRegion[rid].score) bestByRegion[rid] = it;
    });
    var hh = D.sidoOrder.map(function (id) {
      var r = regionsById[id];
      var b = bestByRegion[id];
      if (!b) {
        return '<button class="heat-tile lv-low" type="button" data-heat="' + id + '"><span class="ht-name">' + esc(r.short) + '</span><span class="ht-sub">필터 결과 없음</span><div class="ht-score" style="color:#94A3B8;">—</div></button>';
      }
      var lv = b.score >= 75 ? 'lv-high' : (b.score >= 65 ? 'lv-mid' : 'lv-low');
      var col = b.score >= 75 ? '#1D4ED8' : (b.score >= 65 ? '#6D28D9' : '#475569');
      return '<button class="heat-tile ' + lv + (state.sido === id || (state.sido === 'pohang-gyeongbuk' && id === 'gyeongbuk') ? ' on' : '') + '" type="button" data-heat="' + id + '" title="' + esc(b.a.title) + '">' +
        '<span class="ht-name">' + esc(r.short) + '</span><span class="ht-sub">' + esc(b.a.stage) + '</span>' +
        '<div class="ht-score" style="color:' + col + ';">' + b.score + '</div>' +
        (r.merged ? '<span class="ht-merged">통합특별시</span>' : '') + '</button>';
    }).join('');
    qs('#heatGrid').innerHTML = hh;

    // 카드
    qs('#resultCount').textContent = '· ' + list.length + ' / ' + axes.length + '개 축';
    qs('#axisCards').innerHTML = list.map(function (it, i) { return axisCard(it.a, i + 1); }).join('') ||
      '<div class="card" style="grid-column:1/-1; text-align:center;"><p class="sub">조건에 맞는 선점 축이 없습니다. 시·도/권역/단계/테마/시간축 필터를 넓혀 보세요.</p></div>';
    renderSaved();
  }

  function renderSaved() {
    var box = qs('#savedList');
    qs('#savedCount').textContent = state.saved.length + '개';
    qs('#deskSavedCount').textContent = state.saved.length + '개';
    var h = state.saved.length ? state.saved.map(function (s) {
      var a = axesById[s.id]; var r = a ? regionsById[a.regionId] : null;
      return '<div class="row-item"><div class="ri-body"><div class="ri-t">' + esc(s.title) + '</div><div class="ri-d">' + esc(r ? r.short + ' · ' + a.stage + ' · ' + a.theme : '') + ' · 저장 ' + esc((s.ts || '').slice(0, 10)) + '</div></div>' +
        (a ? '<button class="btn btn-sm" type="button" data-act="detail" data-id="' + a.id + '">보기</button>' : '') +
        '<button class="btn btn-sm" type="button" data-act="unsave" data-id="' + s.id + '">삭제</button></div>';
    }).join('') : '<p class="sub">아직 저장한 관심 선점 축이 없습니다. 카드의 「관심 저장」을 눌러 보세요.</p>';
    if (box) box.innerHTML = h;
    var dbox = qs('#deskSavedList');
    if (dbox) dbox.innerHTML = state.saved.length ? state.saved.map(function (s) {
      var a = axesById[s.id];
      return '<div class="row-item"><div class="ri-body"><div class="ri-t">' + esc(s.title) + '</div><div class="ri-d">' + (a ? esc(regionsById[a.regionId].short + ' · ' + a.stage + ' · ' + a.theme) : '') + '</div></div>' +
        (a ? '<button class="btn btn-sm" type="button" data-act="desk" data-id="' + a.id + '">워크벤치</button>' : '') +
        '<button class="btn btn-sm" type="button" data-act="unsave" data-id="' + s.id + '">삭제</button></div>';
    }).join('') : '<p class="sub">저장한 관심 선점 축이 없습니다.</p>';
  }

  function toggleSave(id) {
    var i = state.saved.findIndex(function (s) { return s.id === id; });
    if (i >= 0) { state.saved.splice(i, 1); toast('관심 선점에서 삭제했습니다.'); }
    else {
      var a = axesById[id]; if (!a) return;
      state.saved.unshift({ id: id, title: a.title, regionId: a.regionId, ts: new Date().toISOString() });
      toast('관심 선점에 저장했습니다. (이 기기에 보관)');
    }
    saveState();
    renderRadar();
    if (state.tab === 'desk') renderDeskInfo();
  }

  /* ═════════════ 상세 모달 ═════════════ */
  function openDetail(id) {
    var a = axesById[id]; if (!a) return;
    var r = regionsById[a.regionId];
    state.selectedAxis = id;
    saveState();
    qs('#detailTitle').textContent = a.title;
    qs('#detailSub').textContent = r.full + ' · ' + a.district + ' · 선점점수 ' + scoreOf(a) + '/100';
    var body = '';
    body += '<div class="summary-meta">' + badges(a, r) + '<span class="badge ' + (lvClass(a.evidenceLevel) === 'ok' ? 'ok' : 'warn') + '">' + esc(a.evidenceLevel) + '</span></div>';
    if (r.merged) body += '<p class="hint" style="margin-top:6px;">※ 2026-07-01 ' + esc(r.merged) + ' 출범 — 통합 전 계획 기준입니다.</p>';
    body += '<div class="modal-sec"><div class="radar-svg-wrap" style="min-height:0;">' + radarSVG([{ a: a, score: scoreOf(a) }], a.id) + '</div>' + scoreBars(a) + '</div>';
    body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-check"></use></svg>3단 계획 근거 — 왜 이 축을 추천했나</h4>' + evTriad(a, true) + '</div>';
    body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-alert"></use></svg>주의할 리스크</h4><div class="risk-row">' + a.risk.map(function (x) { return '<span class="risk-chip">' + esc(x) + '</span>'; }).join('') + '</div></div>';
    body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-gavel"></use></svg>경매·공매 추천 검색 조건</h4><div class="tbl-wrap"><table class="tbl"><tbody>' +
      '<tr><th style="width:110px;">용도</th><td>' + esc(a.auction.use) + '</td></tr>' +
      '<tr><th>지목</th><td>' + esc(a.auction.jmok) + '</td></tr>' +
      '<tr><th>면적</th><td>' + esc(a.auction.area) + '</td></tr>' +
      '<tr><th>유찰 횟수</th><td>' + esc(a.auction.fail) + '</td></tr>' +
      '<tr><th>권리 주의</th><td>' + esc(a.auction.rights) + '</td></tr></tbody></table></div></div>';
    body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-map"></use></svg>시·도 계획 요약 — ' + esc(r.full) + '</h4>' +
      '<div class="mini-card"><p style="margin-top:0;"><b>시·도 비전</b> — ' + esc(r.vision) + '</p>' +
      '<p><b>' + esc(r.metro.title) + '</b> (' + esc(r.metro.approved) + ') — ' + esc(r.metro.vision) + '</p>' +
      '<p><b>공간구조</b> — ' + esc(r.metro.structure) + '</p>' +
      '<p><b>2차 공공기관 지방이전</b> — ' + (r.publicMove.count ? esc(r.publicMove.count + '곳 · ') + esc(r.publicMove.note) : esc(r.publicMove.note)) + '</p></div></div>';
    body += '<div class="ac-actions" style="margin-top:14px;">' +
      '<button class="btn btn-primary" type="button" data-act="save" data-id="' + a.id + '">' + (isSaved(a.id) ? '관심 저장됨' : '관심 저장') + '</button>' +
      '<button class="btn" type="button" data-act="desk" data-id="' + a.id + '">경매 워크벤치로</button>' +
      '<button class="btn" type="button" data-act="print" data-id="' + a.id + '"><svg aria-hidden="true"><use href="#ic-print"></use></svg>A4 임장 브리프</button>' +
      '<button class="btn" type="button" data-act="region" data-id="' + r.id + '" data-close="1">' + esc(r.short) + ' 3단 드릴다운</button>' +
      '</div>';
    qs('#detailBody').innerHTML = body;
    qs('#detailModal').classList.add('on');
    document.body.style.overflow = 'hidden';
  }
  function closeDetail() {
    qs('#detailModal').classList.remove('on');
    document.body.style.overflow = '';
    if (state.tab === 'policy' && state.policySub === 'radar') renderRadar();
  }

  /* ═════════════ 시·도 3단 드릴다운 ═════════════ */
  function renderSidoSelect() {
    qs('#sidoSelect').innerHTML = D.sidoOrder.map(function (id) {
      var r = regionsById[id];
      return '<button class="chip' + (state.regionTab === id ? ' on' : '') + '" type="button" data-region="' + id + '">' + esc(r.short) + '</button>';
    }).join('');
  }
  function renderRegion() {
    renderSidoSelect();
    var r = regionsById[state.regionTab];
    if (!r) return;
    var h = '';
    h += '<div class="card">' +
      '<h2><svg aria-hidden="true"><use href="#ic-map"></use></svg>' + esc(r.full) + ' <span class="badge region" style="margin-left:auto;">' + esc(r.pole === '3특' ? '5극3특 · 3특(특별자치도)' : '5극3특 · ' + r.pole) + '</span></h2>' +
      (r.merged ? '<p class="notice warn" style="margin-top:8px;">※ 2026-07-01 <b>' + esc(r.merged) + '</b> 출범(약칭 광주특별시)으로 광주·전남이 통합되었습니다. 이 화면은 <b>통합 전 17개 시·도 체계의 계획</b>을 기준으로 하며, 통합특별시 계획 정비에 따라 달라질 수 있습니다.</p>' : '') +
      '<p class="sub" style="margin-top:8px;"><b>시·도 비전</b> — ' + esc(r.vision) + '</p>' +
      '<div class="kpi-row" style="margin-top:10px;">' +
      '<div class="kpi"><b>' + r.axes.length + '</b><span>선점 축</span></div>' +
      '<div class="kpi"><b>' + (r.publicMove.count || 0) + '</b><span>2차 공공기관(곳)</span></div>' +
      '<div class="kpi"><b>' + topScoreText(r) + '</b><span>최고 선점점수</span></div>' +
      '<div class="kpi"><b>' + esc(r.metro.status) + '</b><span>도시기본계획 상태</span></div>' +
      '</div></div>';

    h += '<div class="sec-title" style="margin-top:16px;"><svg aria-hidden="true"><use href="#ic-scale"></use></svg>3단 연계 — 상위 계획에서 도시관리계획까지</div>';
    h += '<div class="chain">' +
      '<div class="chain-step step-1"><span class="cs-no">1단 · 국토종합계획</span><h4>' + esc(D.national.plan.title) + '</h4><div class="cs-meta">' + esc(D.national.plan.date) + ' · 대통령 공고 제295호 · ' + esc(D.national.plan.authority) + '</div>' +
      '<p><b>비전</b> — ' + esc(D.national.plan.vision) + '</p><p><b>' + esc(r.short) + ' 연결</b> — ' + esc(r.nationalLink) + '</p>' +
      '<p class="hint">수정계획(2026~2040): ' + esc(D.national.revision.status) + ' · 국토정책위원회 심의 2027-01(예정) · 공고 2027-02(목표)</p></div>' +
      '<div class="chain-step step-2"><span class="cs-no">2단 · 시·도 도시기본계획</span><h4>' + esc(r.metro.title) + '</h4><div class="cs-meta">' + esc(r.metro.approved) + ' · 상태: ' + esc(r.metro.status) + '</div>' +
      '<p><b>미래상</b> — ' + esc(r.metro.vision) + '</p><p><b>공간구조</b> — ' + esc(r.metro.structure) + '</p><p><b>인구</b> — ' + esc(r.metro.pop) + '</p><p class="hint">' + esc(r.metro.note) + '</p></div>' +
      '<div class="chain-step step-3"><span class="cs-no">3단 · 도시관리계획</span><h4>' + esc(r.manage.title) + '</h4><div class="cs-meta">상태: ' + esc(r.manage.status) + '</div>' +
      r.manage.points.map(function (p) { return '<p>· ' + esc(p) + '</p>'; }).join('') +
      '<p class="hint">‘공개 계획 기준 · 원문 고시 확인 필요’ — 토지이음 토지이용계획확인원과 지자체 고시공고로 최종 확인하세요.</p></div>' +
      '</div>';

    h += '<div class="grid-2" style="margin-top:14px;">' +
      '<div class="card"><h2><svg aria-hidden="true"><use href="#ic-pin"></use></svg>핵심 거점 · 노선</h2><div class="list-rows" style="margin-top:10px;">' +
      r.nodes.map(function (n) { return '<div class="row-item"><div class="ri-body"><div class="ri-t">' + esc(n.t) + '</div><div class="ri-d">' + esc(n.d) + '</div></div></div>'; }).join('') +
      '</div></div>' +
      '<div class="card"><h2><svg aria-hidden="true"><use href="#ic-bank"></use></svg>2차 공공기관 지방이전 <span class="badge trial" style="margin-left:auto;">' + (r.publicMove.count || 0) + '곳</span></h2>' +
      '<p class="sub" style="margin-top:8px;">' + esc(r.publicMove.note) + '</p>' +
      (r.publicMove.orgs && r.publicMove.orgs.length ? '<div class="chips" style="margin-top:8px;">' + r.publicMove.orgs.map(function (o) { return '<span class="chip" style="cursor:default;">' + esc(o) + '</span>'; }).join('') + '</div>' : '') +
      '<p class="hint" style="margin-top:8px;">2026-12-23 발표 기준 · 기관별 세부 입지·부지·시기는 「배치·처리계획 검토·미확정」</p></div>' +
      '</div>';

    h += '<div class="card" style="margin-top:14px;"><h2><svg aria-hidden="true"><use href="#ic-alert"></use></svg>주의할 리스크</h2><div class="risk-row" style="margin-top:8px;">' +
      r.risks.map(function (x) { return '<span class="risk-chip">' + esc(x) + '</span>'; }).join('') + '</div></div>';

    h += '<div class="sec-title" style="margin-top:16px;"><svg aria-hidden="true"><use href="#ic-star"></use></svg>' + esc(r.short) + ' 추천 선점 축</div>';
    h += '<div class="cards">' + r.axes.map(function (a) { return axisCard(a, 0); }).join('') + '</div>';

    h += '<div class="card" style="margin-top:14px;"><h2><svg aria-hidden="true"><use href="#ic-info"></use></svg>이 시·도 출처</h2><div class="grid-2" style="margin-top:10px;">' +
      (r.sources || []).map(srcItem).join('') + '</div></div>';

    qs('#regionDetail').innerHTML = h;
  }
  function topScoreText(r) {
    var best = 0;
    r.axes.forEach(function (a) { best = Math.max(best, scoreOf(a)); });
    return String(Math.round(best));
  }
  function srcItem(s) {
    return '<div class="src-item"><a href="' + esc(s.u) + '" target="_blank" rel="noopener noreferrer">' + esc(s.t) + '</a>' + (s.d ? '<span>' + esc(s.d) + '</span>' : '') + '</div>';
  }

  /* ═════════════ 공공기관 지방이전 특별찬스 ═════════════ */
  function chanceListFiltered() {
    return D.relocation.filter(function (x) {
      if (state.chanceRegion !== '전체' && x.id !== state.chanceRegion) return false;
      return true;
    });
  }
  function renderChance() {
    // 자산 유형 칩
    var ha = '<button class="chip' + (state.chanceAsset === '전체' ? ' on' : '') + '" data-asset="전체">전체</button>' +
      D.assets.map(function (a) { return '<button class="chip' + (state.chanceAsset === a ? ' on' : '') + '" data-asset="' + esc(a) + '">' + esc(a) + '</button>'; }).join('');
    qs('#assetChips').innerHTML = ha;
    var hr = '<button class="chip' + (state.chanceRegion === '전체' ? ' on' : '') + '" data-chreg="전체">전체 14지역</button>' +
      D.relocation.map(function (x) {
        var label = x.name.replace('(서울·경기·인천)', '');
        if (x.id === 'rel-capital') label = '수도권 종전부동산';
        return '<button class="chip' + (state.chanceRegion === x.id ? ' on' : '') + '" data-chreg="' + x.id + '">' + esc(label) + '<span class="n">' + x.count + '</span></button>';
      }).join('');
    qs('#chanceRegionChips').innerHTML = hr;

    var list = chanceListFiltered();
    qs('#chanceCards').innerHTML = list.map(function (x) {
      var r = regionsById[x.regionIds[0]];
      var assetsHtml;
      if (state.chanceAsset === '전체') {
        assetsHtml = '<div class="asset-grid">' + D.assets.map(function (k) { return assetBox(k, x.assets[k]); }).join('') + '</div>';
      } else {
        assetsHtml = '<div class="asset-grid" style="grid-template-columns:1fr;">' + assetBox(state.chanceAsset, x.assets[state.chanceAsset], true) + '</div>';
      }
      var ev = '<div class="ev-triad">' +
        '<div class="ev ev-national"><span class="ev-tag">국토종합계획 근거</span><span class="ev-lv ok">확정 고시</span><p>' + esc(x.evidence.national) + '</p></div>' +
        '<div class="ev ev-metro"><span class="ev-tag">시·도 도시기본계획 근거</span><span class="ev-lv ' + lvClass(r.metro.status) + '">' + esc(r.metro.status) + '</span><p>' + esc(x.evidence.metro) + '</p></div>' +
        '<div class="ev ev-manage"><span class="ev-tag">도시관리계획 근거</span><span class="ev-lv ' + lvClass(x.evidence.manage) + '">' + (x.id === 'rel-capital' ? '검토·미확정' : '입지 미확정') + '</span><p>' + esc(x.evidence.manage) + '</p></div>' +
        '</div>';
      var cntLabel = x.id === 'rel-capital' ? '0곳' : (x.count + '곳');
      return '<article class="chance-card" data-chance="' + x.id + '">' +
        '<div class="chance-head"><div class="chance-count"><b>' + (x.id === 'rel-capital' ? '0' : x.count) + '</b><span>기관</span></div>' +
        '<div class="chance-hand"><h3>' + esc(x.name) + '</h3><div class="ch-focus">' + esc(x.focus) + '</div></div>' +
        '<span class="badge stage-이전확정" style="margin-left:auto;">' + esc(cntLabel) + ' 이전</span></div>' +
        '<p class="chance-orgs"><b>배치 기관</b> — ' + esc(x.orgs) + '</p>' +
        '<p class="sub"><b>일정</b> — ' + esc(x.timing) + '</p>' +
        ev +
        assetsHtml +
        '<div><h4 style="font-size:.82rem; font-weight:900; margin-bottom:6px;">경매·공매 접근 체크포인트</h4><ul class="check-list">' + x.checkpoints.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
        (x.id !== 'rel-capital' ? chanceAucBlock(x) : '') +
        (x.id !== 'rel-capital' ? '<div class="ac-actions"><button class="btn btn-sm" type="button" data-act="region" data-id="' + x.regionIds[0] + '">' + esc(regionsById[x.regionIds[0]].short) + ' 3단 보기</button><button class="btn btn-sm" type="button" data-act="desk-region" data-id="' + x.regionIds[0] + '">워크벤치에서 보기</button></div>' : '') +
        '</article>';
    }).join('') || '<div class="card" style="grid-column:1/-1;"><p class="sub">해당 지역의 배치 정보가 없습니다.</p></div>';

    renderChancePaywall(list);
  }
  function assetBox(k, text, selected) {
    var icons = { '아파트': 'ic-house', '상가': 'ic-store', '토지': 'ic-land', '오피스텔·기타': 'ic-office' };
    return '<div class="asset-box"' + (selected ? ' style="border-color:#2563EB; box-shadow:0 0 0 2px rgba(37,99,235,.15); background:#F0F7FF;"' : '') + '>' +
      '<div class="ab-t"><svg aria-hidden="true"><use href="#' + icons[k] + '"></use></svg>' + esc(k) + (selected ? ' <span class="badge trial" style="margin-left:auto;">선택</span>' : '') + '</div>' +
      '<p>' + esc(text) + '</p></div>';
  }
  function renderChancePaywall(list) {
    var lockedEl = qs('#chancePaywall'), unEl = qs('#chanceUnlocked');
    if (!lockedEl || !unEl) return;
    if (!trialActive()) {
      lockedEl.style.display = 'block';
      unEl.style.display = 'none';
      lockedEl.innerHTML = '<div class="locked"><svg class="lk-ico" aria-hidden="true"><use href="#ic-lock"></use></svg>' +
        '<h4>프로 기능 — 특별찬스 심층 리포트 · 이전 일정 트래커</h4>' +
        '<p>🎁 첫 달(30일) 무료 특별 이용권으로 열어 볼 수 있습니다. 카드 등록·자동결제 없음 · 만료 후 자동 전환 안 됨.</p>' +
        '<button class="btn btn-amber" type="button" data-goto-trial>30일 무료 체험 시작</button></div>';
      return;
    }
    lockedEl.style.display = 'none';
    unEl.style.display = 'block';
    var x = list[0] || D.relocation[0];
    var tl = ['2026-12-23 제2차 공공기관 지방이전 계획 발표(174곳)', '2027년 1분기 정주여건 개선방안(정부 계획)', '2027년 2분기 종전부동산·재원조달 방안(정부 계획)', '2027년 하반기 임차 이전 우선 착수(정부 계획)'];
    unEl.innerHTML = '<span class="unlocked-badge">🎁 30일 무료 특별 이용권 체험 중 — D-' + trialDaysLeft() + ' (자동결제 없음)</span>' +
      '<div class="mini-card" style="margin-top:10px;"><h4>[샘플] ' + esc(x.name) + ' 특별찬스 심층 리포트</h4>' +
      '<p><b>핵심</b> — ' + esc(x.focus) + ' · 이전 기관 ' + x.count + '곳 · ' + esc(x.timing) + '</p>' +
      '<p><b>자산 점검 순서</b> — ① 토지거래허가구역·개발행위허가 제한 확인 → ② 실거래·낙찰가율 대조 → ③ 입지 미확정 기관 비중 계산 → ④ 실제 입주 시차(5~10년) 대비 보유비용 산정</p>' +
      '<p class="hint">※ 샘플 예시입니다. 실제 구독 리포트는 확정 고시·지자체 협의 반영 시 갱신됩니다.</p></div>' +
      '<div class="mini-card" style="margin-top:8px;"><h4>이전 일정 트래커 (샘플)</h4><ul class="check-list">' + tl.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<p class="hint">알림 발송은 준비 단계이며, 현재는 이 기기에서 관심 저장만 가능합니다.</p></div>';
  }

  /* ═════════════ 경매 선점 워크벤치 ═════════════ */
  var CHECK_GROUPS = [
    { id: 'court', title: '법원경매 · 공매 공개 정보', icon: 'ic-gavel', sub: '법원경매 공개 정보 · 한국자산관리공사 온비드(공매) 등 공식 공개 화면에서 직접 조회', items: [
      '법원·사건번호·물건번호·매각기일 확인',
      '감정평가액·최저매각가격·유찰 횟수 확인',
      '말소기준권리·근저당·가압류·전세권 권리분석',
      '인도명령·유치권·법정지상권·임차인 대항력 확인',
      '등기부등본(표제부·갑구·을구)과 현황조사서 대조',
      '공매 물건(한국자산관리공사 온비드) 병행 검색'
    ] },
    { id: 'eum', title: '토지이음 (국토교통부)', icon: 'ic-map', sub: '토지이용계획확인원 · 도시계획도 · 고시정보', items: [
      '토지이용계획확인원에서 용도지역·지구·구역 확인',
      '도시계획도·지구단위계획구역·개발행위허가 제한 여부 확인',
      '토지거래허가구역·농지취득자격증명(농취증) 해당 여부 확인',
      '규제안내서에서 행위제한·건폐율·용적률 확인'
    ] },
    { id: 'vworld', title: '국토정보플랫폼 · 브이월드(V-World)', icon: 'ic-land', sub: '공간정보로 필지·도로·이용 현황 확인', items: [
      '필지 경계·항공영상으로 실제 이용 현황 확인',
      '개별공시지가·지가변동률 확인',
      '도로 접면 조건·맹지 여부·실제 출입구 확인'
    ] },
    { id: 'notice', title: '지자체 고시공고 · 현장', icon: 'ic-bank', sub: '해당 시·군·구 고시공고와 현장 답사', items: [
      '해당 시·군·구 고시공고 최근 6개월 검색(결정고시·지형도면고시·실시계획인가)',
      '주민의견청취·공람 공고 확인',
      '현장 답사 — 실제 점유·공실·소음·접근성 확인',
      '실거래가·낙찰가율과 감정가 괴리 대조'
    ] }
  ];

  function checkState(axisId) {
    if (!state.checks[axisId]) state.checks[axisId] = {};
    return state.checks[axisId];
  }
  function renderDeskSelect() {
    var h = '';
    D.sidoOrder.forEach(function (rid) {
      var r = regionsById[rid];
      h += '<optgroup label="' + esc(r.full) + '">';
      r.axes.forEach(function (a) {
        h += '<option value="' + a.id + '">' + esc(a.title) + ' — ' + esc(a.stage) + '</option>';
      });
      h += '</optgroup>';
    });
    qs('#deskAxis').innerHTML = h;
    qs('#deskAxis').value = state.deskAxis;
  }
  function renderDeskInfo() {
    var a = axesById[state.deskAxis];
    if (!a) return;
    var r = regionsById[a.regionId];
    qs('#deskAxisInfo').innerHTML = '<div class="summary-meta">' + badges(a, r, true) + '</div>' +
      '<p class="sub" style="margin-top:6px;">' + esc(a.district) + ' · ' + esc(a.evidenceLevel) + '</p>' +
      '<div style="margin-top:8px;">' + evTriad(a, false) + '</div>' +
      '<div class="risk-row" style="margin-top:8px;">' + a.risk.map(function (x) { return '<span class="risk-chip">' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="ac-actions" style="margin-top:8px;"><button class="btn btn-sm' + (isSaved(a.id) ? ' on' : '') + '" type="button" data-act="save" data-id="' + a.id + '">' + (isSaved(a.id) ? '관심 저장됨' : '관심 저장') + '</button>' +
      '<button class="btn btn-sm" type="button" data-act="detail" data-id="' + a.id + '">상세 근거</button>' +
      '<button class="btn btn-sm" type="button" data-act="region" data-id="' + a.regionId + '">' + esc(r.short) + ' 3단 보기</button></div>';

    // 체크리스트
    var cs = checkState(a.id);
    var total = 0, done = 0;
    var h = CHECK_GROUPS.map(function (g) {
      var items = g.items.map(function (t, i) {
        var id = g.id + '-' + i;
        var on = !!cs[id];
        total++; if (on) done++;
        return '<label class="chk-item' + (on ? ' done' : '') + '"><input type="checkbox" data-chk="' + id + '"' + (on ? ' checked' : '') + '><span>' + esc(t) + '</span></label>';
      }).join('');
      return '<div class="chk-group"><h4><svg aria-hidden="true"><use href="#' + g.icon + '"></use></svg>' + esc(g.title) + '</h4><div class="cg-sub">' + esc(g.sub) + '</div>' + items + '</div>';
    }).join('');
    qs('#deskCheck').innerHTML = h;
    qs('#deskProgress').textContent = done + ' / ' + total;

    // 추천 검색 조건
    var rows = [
      ['검색 용도', a.auction.use, '토지이음 용도지역·지구단위계획 대조'],
      ['지목', a.auction.jmok, '토지이음 토지이용계획확인원·토지대장'],
      ['면적', a.auction.area, '등기부등본·토지대장'],
      ['유찰 횟수', a.auction.fail, '법원경매 공개 정보(매각기일·최저가)'],
      ['권리 주의사항', a.auction.rights, '등기부등본·현황조사서·매각물건명세서'],
      ['사업 단계', a.stage + ' · ' + a.evidenceLevel, '지자체 고시공고 원문(결정고시·지형도면·실시계획인가)'],
      ['국토종합계획 근거', a.evidence.national, '제5차 국토종합계획(2020~2040) 원문'],
      ['시·도 도시기본계획 근거', a.evidence.metro, r.metro.title + ' (' + r.metro.approved + ')'],
      ['도시관리계획 근거', a.evidence.manage, '토지이음 도시계획도·고시정보'],
      ['확인 기관', r.full + ' 도시계획 부서 · 관할 법원 · 지자체 고시공고', '공식 누리집에서 직접 확인']
    ];
    qs('#deskConds').innerHTML = '<thead><tr><th style="width:150px;">항목</th><th>추천 조건</th><th style="width:230px;">확인 방법</th></tr></thead><tbody>' +
      rows.map(function (x) { return '<tr><th>' + esc(x[0]) + '</th><td>' + esc(x[1]) + '</td><td>' + esc(x[2]) + '</td></tr>'; }).join('') + '</tbody>';

    // 메모 연결 축
    var ma = qs('#memoAxis'); if (ma && !ma.dataset.touched) ma.value = a.title;
  }

  function renderMemos() {
    qs('#memoCount').textContent = state.memos.length + '건';
    var h = state.memos.length ? state.memos.map(function (m) {
      return '<div class="memo-item" data-memo="' + esc(m.id) + '"><div class="mi-body"><div class="mi-t">' + esc(m.title) + ' <span class="badge term">' + esc(m.asset) + '</span></div>' +
        '<div class="mi-m">' + esc(m.region || '지역 미입력') + ' · ' + esc(m.axis || '연결 축 없음') + ' · ' + esc(m.date || m.ts.slice(0, 10)) + (m.price ? ' · ' + esc(m.price) : '') + '</div>' +
        (m.note ? '<div class="mi-n">' + esc(m.note) + '</div>' : '') + '</div>' +
        '<button class="btn btn-sm" type="button" data-act="memo-del" data-id="' + esc(m.id) + '">삭제</button></div>';
    }).join('') : '<p class="sub">아직 저장한 메모가 없습니다. 위 입력칸에서 관심 선점 지역·물건을 기록해 보세요. (이 기기에만 저장)</p>';
    qs('#memoList').innerHTML = h;
  }

  function addMemo() {
    var title = qs('#memoTitle').value.trim();
    if (!title) { toast('물건·지역 이름을 입력해 주세요.'); qs('#memoTitle').focus(); return; }
    var m = {
      id: uid(), title: title, region: qs('#memoRegion').value.trim(), asset: qs('#memoAsset').value,
      price: qs('#memoPrice').value.trim(), axis: qs('#memoAxis').value.trim(),
      date: qs('#memoDate').value || todayStr(), note: qs('#memoNote').value.trim(), ts: new Date().toISOString()
    };
    state.memos.unshift(m);
    saveState();
    qs('#memoTitle').value = ''; qs('#memoPrice').value = ''; qs('#memoNote').value = '';
    renderMemos();
    toast('메모를 저장했습니다. (이 기기에 보관)');
  }

  function memosCSV() {
    var head = ['제목', '지역', '자산유형', '가격메모', '연결축', '확인일', '메모', '저장시각'];
    function q(v) { return '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"'; }
    var lines = [head.map(q).join(',')];
    state.memos.forEach(function (m) {
      lines.push([m.title, m.region, m.asset, m.price, m.axis, m.date, m.note, m.ts].map(q).join(','));
    });
    return '\ufeff' + lines.join('\r\n');
  }
  function download(filename, text, mime) {
    try {
      var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
    } catch (e) { toast('파일 저장을 지원하지 않는 브라우저입니다.'); }
  }

  /* ═════════════ A4 임장 브리프 ═════════════ */
  function buildBrief(axisId) {
    var a = axesById[axisId] || axesById[state.deskAxis];
    if (!a) return '';
    var r = regionsById[a.regionId];
    var cs = checkState(a.id);
    var memoRows = state.memos.filter(function (m) { return m.axis && (m.axis === a.title || m.axis === a.id); });
    if (!memoRows.length) memoRows = state.memos.slice(0, 5);
    var chk = CHECK_GROUPS.map(function (g) {
      return '<div style="margin-bottom:4pt;"><b>' + esc(g.title) + '</b><br>' + g.items.map(function (t, i) {
        var on = !!cs[g.id + '-' + i];
        return (on ? '☑ ' : '☐ ') + esc(t);
      }).join('<br>') + '</div>';
    }).join('');
    var html = '';
    html += '<h1>국토선점 레이더 — A4 임장 브리프</h1>';
    html += '<div class="pb-meta">출력일 ' + esc(todayStr()) + ' · ' + esc(r.full) + ' · ' + esc(a.district) + ' · v2.0 (2026-12-26 기준) · 참고용</div>';
    html += '<div class="pb-grid">' +
      '<div class="pb-box"><div class="pb-k">선점 축</div><div class="pb-v">' + esc(a.title) + '</div></div>' +
      '<div class="pb-box"><div class="pb-k">선점점수 / 가중치</div><div class="pb-v">' + scoreOf(a) + '점 · ' + state.weights.p + '·' + state.weights.t + '·' + state.weights.s + '·' + state.weights.a + '</div></div>' +
      '<div class="pb-box"><div class="pb-k">단계 · 테마 · 시간축</div><div class="pb-v">' + esc(a.stage) + ' · ' + esc(a.theme) + ' · ' + esc(a.term) + '</div></div>' +
      '<div class="pb-box"><div class="pb-k">근거 단계</div><div class="pb-v">' + esc(a.evidenceLevel) + '</div></div>' +
      '<div class="pb-box"><div class="pb-k">정책 확정성 / 교통 파급력</div><div class="pb-v">' + a.scores.p + ' / ' + a.scores.t + '</div></div>' +
      '<div class="pb-box"><div class="pb-k">공급 희소성 / 경매 선점 매력</div><div class="pb-v">' + a.scores.s + ' / ' + a.scores.a + '</div></div>' +
      '</div>';
    html += '<h2>1. 3단 계획 근거</h2><table><thead><tr><th style="width:110pt;">구분</th><th>근거</th><th style="width:95pt;">단계</th></tr></thead><tbody>' +
      '<tr><td>국토종합계획</td><td>' + esc(a.evidence.national) + '</td><td>' + esc('제5차 국토종합계획 · 확정 고시') + '</td></tr>' +
      '<tr><td>시·도 도시기본계획</td><td>' + esc(a.evidence.metro) + '</td><td>' + esc(r.metro.status) + '</td></tr>' +
      '<tr><td>도시관리계획</td><td>' + esc(a.evidence.manage) + '</td><td>' + esc(a.evidenceLevel) + '</td></tr>' +
      '</tbody></table>';
    html += '<h2>2. 주의할 리스크</h2><div>' + a.risk.map(function (x) { return '· ' + esc(x); }).join('<br>') + '</div>';
    html += '<h2>3. 경매·공매 추천 검색 조건</h2><table><tbody>' +
      '<tr><th style="width:95pt;">용도</th><td>' + esc(a.auction.use) + '</td><th style="width:95pt;">지목</th><td>' + esc(a.auction.jmok) + '</td></tr>' +
      '<tr><th>면적</th><td>' + esc(a.auction.area) + '</td><th>유찰 횟수</th><td>' + esc(a.auction.fail) + '</td></tr>' +
      '<tr><th>권리 주의</th><td colspan="3">' + esc(a.auction.rights) + '</td></tr>' +
      '</tbody></table>';
    html += '<h2>4. 조회 체크리스트</h2><div class="pb-check">' + chk + '</div>';
    html += '<h2>5. 관심 물건 메모</h2><table><thead><tr><th>이름</th><th>지역</th><th>유형</th><th>가격 메모</th><th>메모</th></tr></thead><tbody>' +
      (memoRows.length ? memoRows.map(function (m) {
        return '<tr><td>' + esc(m.title) + '</td><td>' + esc(m.region) + '</td><td>' + esc(m.asset) + '</td><td>' + esc(m.price) + '</td><td>' + esc(m.note) + '</td></tr>';
      }).join('') : '<tr><td colspan="5">(메모 없음)</td></tr>') + '</tbody></table>';
    html += '<h2>6. 현장 확인 메모</h2><div class="pb-lines"><div></div><div></div><div></div><div></div><div></div></div>';
    html += '<div class="pb-foot">※ 이 브리프는 참고용 정리물이며 법적 효력·수익 보장이 없습니다. 개인정보 마스킹을 하지 않으므로 보관·폐기에 주의하세요. 모든 점수는 공개 계획 기반 앱 자체 정성 평가입니다. 투자 전 토지이음 토지이용계획확인원·지자체 고시공고·법원경매 공개 정보를 반드시 확인하세요.</div>';
    return html;
  }
  function printBrief(axisId) {
    qs('#printSheet').innerHTML = buildBrief(axisId);
    window.print();
  }

  /* ═════════════ 요금제 · 특별 이용권 ═════════════ */
  function trialDaysLeft() {
    if (!state.trial || !state.trial.start) return 0;
    var end = new Date(state.trial.start).getTime() + 30 * 86400000;
    return Math.max(0, Math.ceil((end - Date.now()) / 86400000));
  }
  function trialActive() { return !!state.trial && trialDaysLeft() > 0; }

  function renderPricing() {
    var h = D.pricing.tiers.map(function (t) {
      return '<div class="tier' + (t.recommend ? ' rec' : '') + '">' +
        (t.recommend ? '<span class="rec-tag">주력 추천</span>' : '') +
        '<h3>' + esc(t.name) + '</h3><div class="t-tag">' + esc(t.tagline) + '</div>' +
        '<div class="t-price"><b>월 ' + won(t.price) + '원</b><span>부가세 별도(예정)</span></div>' +
        '<div class="t-annual">연 결제 시 월 ' + won(t.annualMonthly) + '원 (연 ' + won(t.annualTotal) + '원 · 20% 할인)</div>' +
        '<div style="margin-top:2px;"><span class="badge trial">🎁 첫 달(30일) 무료 특별 이용권</span></div>' +
        '<ul>' + t.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
        '<p class="hint">카드 등록·자동결제 없음 · 만료 후 자동 전환 안 됨</p>' +
        '<button class="btn ' + (t.recommend ? 'btn-primary' : '') + ' btn-block" type="button" data-pick-tier="' + t.id + '">이 요금제로 신청 문안 만들기</button>' +
        '</div>';
    }).join('');
    qs('#tierGrid').innerHTML = h;

    var rows = [
      ['실제 경매 추천 32건(2026-12-26 기준 · 전건 기본 열람)', '포함', '포함', '포함'],
      ['정책·3단 계획 근거(17개 시·도 53개 선점 축)', '포함', '포함', '포함'],
      ['3단 계획 근거 열람', '포함', '포함', '포함'],
      ['공공기관 지방이전 특별찬스', '기본', '심층 리포트 포함', '맞춤 리포트 포함'],
      ['매주 월요일 08:00 추천 리포트(민간 경매정보 플랫폼 연계·준비 단계)', '—', '포함', '포함'],
      ['경매 체크리스트·A4 임장 브리프', '—', '포함', '포함'],
      ['관심지역 알림', '—', '포함', '포함'],
      ['다계정', '1인', '1인', '3~5인'],
      ['맞춤형 지역 심층 리포트 · 공동 브리핑 자료', '—', '—', '포함'],
      ['첫 달(30일) 무료 특별 이용권', '포함', '포함', '포함']
    ];
    qs('#tierTable').innerHTML = '<thead><tr><th>기능</th><th>스탠다드<br>월 29,000원</th><th>프로 (주력)<br>월 59,000원</th><th>법인·중개사무소<br>월 149,000원</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>'; }).join('') + '</tbody>';

    var sel = qs('#subTier'); var cur = sel.value;
    sel.innerHTML = D.pricing.tiers.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + ' (월 ' + won(t.price) + '원)</option>'; }).join('');
    if (cur && qs('#subTier option[value="' + cur + '"]')) sel.value = cur;
    else sel.value = 'pro';
    updateSubReq();
    renderTrialUI();
  }
  function updateSubReq() {
    var tid = qs('#subTier').value;
    var t = D.pricing.tiers.filter(function (x) { return x.id === tid; })[0] || D.pricing.tiers[0];
    var cycle = qs('#subCycle').value;
    var annual = cycle.indexOf('연') === 0;
    var price = annual ? ('연 결제 시 월 ' + won(t.annualMonthly) + '원(연 ' + won(t.annualTotal) + '원, 20% 할인)') : ('월 ' + won(t.price) + '원');
    var region = qs('#subRegion').value.trim() || '(미입력)';
    var txt = '[국토선점 레이더 구독 신청·문의]\n' +
      '- 요금제: ' + t.name + ' / ' + price + ' / 부가세 별도(예정)\n' +
      '- 결제 주기: ' + cycle + '\n' +
      '- 첫 달(30일) 무료 특별 이용권 신청: 예 (카드 등록·자동결제 없음, 만료 후 자동 전환 안 됨)\n' +
      '- 관심 지역: ' + region + '\n' +
      '- 문의: (결제 PG 연동 전 — 안내 요청)\n' +
      '- 결제 연동 전이라 실제 청구는 없음을 확인함';
    qs('#subReqText').value = txt;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return false; });
    }
    return Promise.resolve(false);
  }

  function renderTrialUI() {
    var banner = qs('#trialBanner');
    var active = trialActive();
    if (banner) banner.classList.toggle('on', active);
    if (active) {
      qs('#trialBannerText').textContent = '첫 달(30일) 무료 특별 이용권 사용 중 — 코드 ' + (state.trial.code || 'LPR-30DAY');
      qs('#trialDaysBadge').textContent = 'D-' + trialDaysLeft();
    }
    var st = qs('#trialStatus');
    if (st) {
      st.textContent = active ? ('✓ 체험 중 — 남은 기간 D-' + trialDaysLeft() + ' (카드 등록·자동결제 없음 · 만료 후 자동 전환 안 됨 · 이 기기 로컬 미리보기 상태)')
        : '아직 특별 이용권이 없습니다. 미리보기 코드 LPR-30DAY 를 입력해 30일 무료 체험을 시작해 보세요. (서버 인증 미연동 · 이 기기 로컬 상태)';
    }
  }
  function startTrial() {
    var code = qs('#trialCode').value.trim();
    if (!code) { toast('특별 이용권 코드를 입력해 주세요. (미리보기: LPR-30DAY)'); qs('#trialCode').focus(); return; }
    if (code.toUpperCase() !== 'LPR-30DAY') { toast('미리보기 특별 이용권 코드는 LPR-30DAY 입니다.'); qs('#trialCode').focus(); return; }
    state.trial = { start: new Date().toISOString(), code: code.toUpperCase() };
    saveState();
    renderTrialUI();
    if (state.tab === 'chance') renderChance();
    toast('🎁 첫 달 30일 무료 특별 이용권이 시작되었습니다 (카드 등록·자동결제 없음)');
  }
  function endTrial() {
    state.trial = null; saveState(); renderTrialUI();
    if (state.tab === 'chance') renderChance();
    toast('특별 이용권 체험을 종료했습니다. 미리보기 상태로 돌아갑니다.');
  }

  /* ═════════════ 벤치마크 · 출처 ═════════════ */
  function renderBench() {
    qs('#bmGrid').innerHTML = D.benchmarks.map(function (b) {
      return '<div class="bm-card"><span class="bm-type">유형 ' + esc(b.id.replace('bm-', '')) + '</span>' +
        '<h4>' + esc(b.type) + '</h4><div class="bm-ref">참고: ' + esc(b.ref) + '</div>' +
        '<p><b>강점</b> — ' + esc(b.strength) + '</p><p><b>한계</b> — ' + esc(b.limit) + '</p>' +
        '<div class="bm-ours"><b>우리 방식</b> — ' + esc(b.ours) + '</div></div>';
    }).join('');

    var merged = [
      ['① 필지 조회 → 지역 비교', '토지이음·브이월드의 필지·공간정보 조회를 그대로 두고, 17개 시·도 단위 비교 레이어를 추가했습니다.'],
      ['② 원문 계획 → 3단 요약', 'LURIS·AURUM·지자체 포털의 도시기본계획 원문을 3단 근거(국토종합계획·도시기본계획·도시관리계획)로 요약했습니다.'],
      ['③ 가격 데이터 → 계획 단계', '실거래·시세 중심 구독 서비스와 달리, 확정성·단계·시간축으로 먼저 추리고 실거래 대조를 체크리스트에 배치했습니다.'],
      ['④ 경매 물건 → 지역 선정', '경매·공매 물건 조회 앞단에 “어느 지역을 먼저 볼지” 선점 레이더를 붙였습니다(자동 로그인·실시간 연동은 미지원).'],
      ['⑤ 해외 zoning → 국내 3단 계획', '해외 zoning·foresight 플랫폼의 스코어링 방식을 국내 법정계획 용어로 번역했습니다.'],
      ['⑥ 공공 통계 → 현장 브리프', '공공 실거래·통계를 임장 브리프의 대조 항목으로 연결해 출력용 A4로 만듭니다.'],
      ['⑦ 지방이전 174곳 → 자산 유형별 찬스', '2026-12-23 발표 174곳 배치를 자산 유형(아파트·상가·토지·오피스텔)별 체크포인트로 정리했습니다.'],
      ['⑧ 자동결제 없는 30일 체험', '타사 무료체험이 카드 등록 후 자동결제로 이어지는 것과 달리, 첫 달(30일) 무료 특별 이용권은 카드 등록·자동결제·자동 전환이 없습니다.']
    ];
    qs('#mergedCards').innerHTML = merged.map(function (m) { return '<div class="mini-card"><h4>' + esc(m[0]) + '</h4><p>' + esc(m[1]) + '</p></div>'; }).join('');

    qs('#bmTable').innerHTML = '<thead><tr><th>유형</th><th>참고</th><th>강점</th><th>한계</th></tr></thead><tbody>' +
      D.benchmarks.map(function (b) { return '<tr><th>' + esc(b.type) + '</th><td>' + esc(b.ref) + '</td><td>' + esc(b.strength) + '</td><td>' + esc(b.limit) + '</td></tr>'; }).join('') + '</tbody>';

    qs('#sourceList').innerHTML = D.sources.map(srcItem).join('');
    qs('#sourceCount').textContent = D.sources.length + '건 · 2026-12-26 확인';
  }

  /* ═════════════ 실제 경매 추천 레이더 (v2.0 메인) ═════════════ */
  var AUC = window.LPR_AUCTION || { meta: {}, items: [], region_axes: [], relocation: [] };
  var aucItems = (AUC.items || []).slice();
  var aucById = {};
  aucItems.forEach(function (it) { aucById[it.id] = it; });
  var AUC_GROUPS = ['전체', '대구·경북', '충청·세종·대전', '강원·제주', '부산·울산·경남', '호남'];
  var AUC_TYPES = ['전체', '대지', '상가·주택', '공장·지식산업센터', '임야·전·답', '기타(철도용지 등)'];
  var AUC_BIG_TO_REGION = {
    '서울': 'seoul', '부산': 'busan', '대구': 'daegu', '인천': 'incheon', '광주': 'gwangju', '대전': 'daejeon',
    '울산': 'ulsan', '세종': 'sejong', '경기': 'gyeonggi', '강원': 'gangwon', '충북': 'chungbuk', '충남': 'chungnam',
    '전북': 'jeonbuk', '전남': 'jeonnam', '경북': 'gyeongbuk', '경남': 'gyeongnam', '제주': 'jeju'
  };
  var AUC_BIG_TO_RELOC = {
    '세종': 'rel-sejong', '대전': 'rel-daejeon', '강원': 'rel-gangwon', '충북': 'rel-chungbuk',
    '광주': 'rel-gwangju-jeonnam', '전남': 'rel-gwangju-jeonnam', '전북': 'rel-jeonbuk',
    '부산': 'rel-busan', '경북': 'rel-gyeongbuk', '울산': 'rel-ulsan', '충남': 'rel-chungnam',
    '대구': 'rel-daegu', '경남': 'rel-gyeongnam', '제주': 'rel-jeju'
  };
  function aucRegionId(big) { return AUC_BIG_TO_REGION[big] || null; }
  function aucRelocByRegion(big) { return AUC_BIG_TO_RELOC[big] || null; }
  function aucGroupOfBig(big) {
    if (/대구|경북/.test(big)) return '대구·경북';
    if (/부산|울산|경남/.test(big)) return '부산·울산·경남';
    if (/충남|충북|대전|세종/.test(big)) return '충청·세종·대전';
    if (/광주|전남|전북/.test(big)) return '호남';
    if (/강원|제주/.test(big)) return '강원·제주';
    return '전체';
  }
  function aucTypeGroup(t) {
    t = String(t || '');
    if (/지식산업센터|공장/.test(t)) return '공장·지식산업센터';
    if (/상가주택|근린상가|단독주택/.test(t)) return '상가·주택';
    if (/임야|^전|^답|전·대·답/.test(t)) return '임야·전·답';
    if (/^대지/.test(t)) return '대지';
    return '기타(철도용지 등)';
  }
  function eok(n) {
    n = Number(n) || 0;
    if (n >= 100000000) {
      var v = n / 100000000;
      return (v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, '') + '억원';
    }
    if (n >= 10000) return Math.round(n / 10000).toLocaleString('ko-KR') + '만원';
    return won(n) + '원';
  }
  function aucDday(d) { return 'D-' + d; }
  function aucDdayCls(d) { return d <= 3 ? 'dday-urgent' : (d <= 14 ? 'dday-soon' : 'dday-normal'); }
  function aucDateText(it) { return String(it.bid_date || '').slice(5).replace('-', '.') + ' ' + (it.bid_time || ''); }
  function aucSourceBadge(it) {
    return it.source === 'verified_tankauction'
      ? '<span class="badge auc-verified">✔ PDF 직접 확인</span>'
      : '<span class="badge auc-partner">제휴 보고 · 미검증</span>';
  }
  function aucRightsBadge(lv) {
    var cls = lv === '안전' ? 'auc-safe' : (lv === '주의' ? 'auc-caution' : 'auc-reported');
    return '<span class="badge ' + cls + '">권리 ' + esc(lv) + '</span>';
  }
  function aucBasis(it) {
    var b = it.basis || {};
    if (b.national || b.metro || b.manage) {
      return { national: b.national || '', metro: b.metro || '', manage: b.manage || '' };
    }
    var out = { national: '', metro: '', manage: '' };
    String(it.basis_3tier || '').split(/\s\/\s/).forEach(function (seg) {
      if (/^\[국토\]/.test(seg)) out.national = seg.replace(/^\[국토\]\s*/, '');
      else if (/^\[기본\]/.test(seg)) out.metro = seg.replace(/^\[기본\]\s*/, '');
      else if (/^\[관리\]/.test(seg)) out.manage = seg.replace(/^\[관리\]\s*/, '');
    });
    return out;
  }
  function aucAxisLabel(it) {
    var b = it.basis || {};
    return b.axis_title || ((it.region_big || '') + ' 광역계획 연계');
  }
  function aucList() {
    var list = aucItems.filter(function (it) {
      if (state.aucGroup !== '전체' && it.region_group !== state.aucGroup) return false;
      if (state.aucType !== '전체' && aucTypeGroup(it.type) !== state.aucType) return false;
      if (state.aucSource === 'verified' && it.source !== 'verified_tankauction') return false;
      if (state.aucSource === 'partner' && it.source !== 'partner_reported') return false;
      if (state.aucDate === 'd3' && it.d_day > 3) return false;
      if (state.aucDate === 'd14' && it.d_day > 14) return false;
      if (state.aucDate === 'd15' && it.d_day <= 14) return false;
      if (state.aucRights === 'safe' && it.rights_level !== '안전') return false;
      if (state.aucRights === 'caution' && it.rights_level !== '주의') return false;
      if (state.aucRights === 'reported' && it.rights_level !== '보고기준') return false;
      return true;
    });
    var k = state.aucSort;
    list.sort(function (a, b) {
      if (k === 'date') return String(a.bid_date + a.bid_time).localeCompare(String(b.bid_date + b.bid_time)) || (b.pick_score - a.pick_score);
      if (k === 'lowest') return a.min_bid - b.min_bid || (b.pick_score - a.pick_score);
      if (k === 'discount') return a.ratio_pct - b.ratio_pct || b.fail_count - a.fail_count;
      if (k === 'fail') return b.fail_count - a.fail_count || a.ratio_pct - b.ratio_pct;
      return b.pick_score - a.pick_score || a.d_day - b.d_day;
    });
    return list;
  }
  function renderAuctionStats() {
    var el = qs('#aucStats'); if (!el) return;
    var verified = aucItems.filter(function (x) { return x.source === 'verified_tankauction'; }).length;
    var partner = aucItems.length - verified;
    var d14 = aucItems.filter(function (x) { return x.d_day <= 14; }).length;
    var sum = 0; aucItems.forEach(function (x) { sum += Number(x.ratio_pct) || 0; });
    var avg = aucItems.length ? (Math.round(sum / aucItems.length * 10) / 10) : 0;
    var dates = aucItems.map(function (x) { return x.bid_date; }).sort();
    el.innerHTML =
      '<div class="ast ast-total"><span class="ast-k">실제 경매 추천</span><b>' + aucItems.length + '건</b><small>' + esc(dates[0] || '') + ' ~ ' + esc(dates[dates.length - 1] || '') + '</small></div>' +
      '<div class="ast ast-verified"><span class="ast-k">PDF 직접 확인</span><b>' + verified + '건</b><small>2026-12-26 상세 PDF</small></div>' +
      '<div class="ast ast-partner"><span class="ast-k">제휴 보고</span><b>' + partner + '건</b><small>우리 측 직접 미검증</small></div>' +
      '<div class="ast ast-urgent"><span class="ast-k">D-14 이내 기일</span><b>' + d14 + '건</b><small>기일 임박 순 정렬 가능</small></div>' +
      '<div class="ast ast-ratio"><span class="ast-k">평균 감정가 대비 최저가</span><b>' + avg + '%</b><small>최저입찰가 ÷ 감정가 평균</small></div>';
  }
  function renderAuctionFilters() {
    function chip(attr, val, label, cur, extra) {
      return '<button class="chip' + (cur === val ? ' on' : '') + '" type="button" ' + attr + '="' + esc(val) + '">' + esc(label) + (extra ? '<span class="n">' + extra + '</span>' : '') + '</button>';
    }
    var hp = '';
    AUC_GROUPS.forEach(function (g) {
      var n = g === '전체' ? aucItems.length : aucItems.filter(function (it) { return it.region_group === g; }).length;
      hp += chip('data-auc-group', g, g, state.aucGroup, n);
    });
    qs('#aucGroupChips').innerHTML = hp;

    var ht = '';
    AUC_TYPES.forEach(function (g) {
      var n = g === '전체' ? aucItems.length : aucItems.filter(function (it) { return aucTypeGroup(it.type) === g; }).length;
      ht += chip('data-auc-type', g, g, state.aucType, n);
    });
    qs('#aucTypeChips').innerHTML = ht;

    var hd = '';
    [['all', '전체'], ['d3', 'D-3 이내'], ['d14', 'D-14 이내'], ['d15', 'D-15 이후']].forEach(function (x) {
      var n = x[0] === 'all' ? aucItems.length : aucItems.filter(function (it) {
        if (x[0] === 'd3') return it.d_day <= 3;
        if (x[0] === 'd14') return it.d_day <= 14;
        return it.d_day > 14;
      }).length;
      hd += chip('data-auc-date', x[0], x[1], state.aucDate, n);
    });
    qs('#aucDateChips').innerHTML = hd;

    var verified = aucItems.filter(function (it) { return it.source === 'verified_tankauction'; }).length;
    var hs = '';
    hs += chip('data-auc-source', 'all', '전체', state.aucSource, aucItems.length);
    hs += chip('data-auc-source', 'verified', 'PDF 직접 확인', state.aucSource, verified);
    hs += chip('data-auc-source', 'partner', '제휴 보고', state.aucSource, aucItems.length - verified);
    qs('#aucSourceChips').innerHTML = hs;

    var hr = '';
    [['all', '전체'], ['safe', '안전'], ['caution', '주의'], ['reported', '보고기준']].forEach(function (x) {
      var n = x[0] === 'all' ? aucItems.length : aucItems.filter(function (it) {
        return (x[0] === 'safe' && it.rights_level === '안전') || (x[0] === 'caution' && it.rights_level === '주의') || (x[0] === 'reported' && it.rights_level === '보고기준');
      }).length;
      hr += chip('data-auc-rights', x[0], x[1], state.aucRights, n);
    });
    qs('#aucRightsChips').innerHTML = hr;

    var hsort = '';
    [['date', '기일순'], ['lowest', '최저가순'], ['discount', '할인율순'], ['fail', '유찰수순'], ['score', '추천순']].forEach(function (x) {
      hsort += chip('data-auc-sort', x[0], x[1], state.aucSort, '');
    });
    qs('#aucSortChips').innerHTML = hsort;
  }
  function aucCard(it) {
    var b = aucBasis(it);
    var flags = (it.flags || []).slice(0, 6);
    var rv1 = relocById[aucRelocByRegion(it.region_big) || ''];
    var relocShort = (it.basis && it.basis.relocation && rv1) ? ('지방이전 연결 · ' + rv1.name + ' ' + rv1.count + '곳') : (it.basis && it.basis.relocation ? '지방이전 연결' : '');
    return '<article class="axis-card auc-card" data-auc-card="' + esc(it.id) + '">' +
      '<div class="ac-top">' + aucSourceBadge(it) +
        '<span class="badge ' + aucDdayCls(it.d_day) + ' dday-badge">' + aucDday(it.d_day) + ' · ' + esc(aucDateText(it)) + '</span>' +
        '<span class="ac-rank">#' + esc(it.rank) + ' · 권역 ' + esc(it.region_group) + '</span></div>' +
      '<div class="auc-head"><div class="auc-case">' + esc(it.case_no) + '</div><div class="auc-type">' + esc(it.type) + '</div></div>' +
      '<h3 class="auc-addr">' + esc(it.address) + '</h3>' +
      '<p class="ac-district">' + esc(it.region) + ' · ' + esc(it.court) + (it.bid_time ? ' · ' + esc(it.bid_time) : '') + '</p>' +
      '<div class="auc-figs">' +
        '<div class="af"><span>감정가</span><b>' + esc(eok(it.appraised)) + '</b><small>' + won(it.appraised) + '원</small></div>' +
        '<div class="af af-hl"><span>최저입찰가</span><b>' + esc(eok(it.min_bid)) + '</b><small>' + won(it.min_bid) + '원</small></div>' +
        '<div class="af af-ratio"><span>감정가 대비</span><b>' + esc(it.ratio_pct) + '%</b><small>' + esc(it.fail_count) + '회 유찰' + (it.current_round ? ' · ' + esc(it.current_round) + '회차' : '') + '</small></div>' +
      '</div>' +
      '<div class="au-badges">' + aucRightsBadge(it.rights_level) +
        (it.special_tag ? '<span class="badge auc-special">' + esc(it.special_tag) + '</span>' : '') +
        flags.map(function (f) { return '<span class="risk-chip">' + esc(f) + '</span>'; }).join('') + '</div>' +
      '<div class="au-ev-mini">' +
        '<span class="aem aem-n"><b>국토</b>' + esc(b.national || '원문 확인 필요') + '</span>' +
        '<span class="aem aem-m"><b>기본</b>' + esc(b.metro || '원문 확인 필요') + '</span>' +
        '<span class="aem aem-g"><b>관리</b>' + esc(b.manage || '원문 확인 필요') + '</span>' +
      '</div>' +
      '<div class="au-tags">' +
        '<span class="badge axis">선점축 · ' + esc(aucAxisLabel(it)) + '</span>' +
        (relocShort ? '<span class="badge reloc">' + esc(relocShort) + '</span>' : '') +
      '</div>' +
      '<div class="ac-actions">' +
        '<button class="btn btn-primary btn-sm" type="button" data-auc-open="' + esc(it.id) + '">상세 · 3단 근거</button>' +
        '<button class="btn btn-sm" type="button" data-act="auc-policy" data-id="' + esc(it.id) + '">정책 근거 보기</button>' +
      '</div></article>';
  }
  function renderAuction() {
    if (!qs('#aucCards')) return;
    renderAuctionStats();
    renderAuctionFilters();
    var list = aucList();
    var srcCounts = {};
    list.forEach(function (it) { srcCounts[it.source] = (srcCounts[it.source] || 0) + 1; });
    qs('#aucCount').textContent = '· ' + list.length + ' / ' + aucItems.length + '건 표시 (PDF 직접 확인 ' + (srcCounts.verified_tankauction || 0) + ' · 제휴 보고 ' + (srcCounts.partner_reported || 0) + ') · 2026-12-26 조회 기준';
    qs('#aucCards').innerHTML = list.map(aucCard).join('') ||
      '<div class="card" style="grid-column:1/-1; text-align:center;"><p class="sub">조건에 맞는 경매 물건이 없습니다. 권역·용도·기일·검증 상태·권리 유의 필터를 넓혀 보세요.</p><button class="btn btn-sm" type="button" id="aucResetBtn">필터 초기화</button></div>';
    var rb = qs('#aucResetBtn');
    if (rb) rb.addEventListener('click', function () {
      state.aucGroup = '전체'; state.aucType = '전체'; state.aucDate = 'all'; state.aucSource = 'all'; state.aucRights = 'all';
      renderAuction();
    });
  }
  function openAucDetail(id) {
    var it = aucById[id]; if (!it) return;
    state.aucSelected = id;
    var b = aucBasis(it);
    var big = it.region_big || '';
    var relocV1 = relocById[aucRelocByRegion(big) || ''];
    qs('#aucTitle').textContent = it.case_no + ' · ' + it.region;
    qs('#aucSub').textContent = it.address + ' · ' + (it.source === 'verified_tankauction' ? 'PDF 직접 확인 (2026-12-26)' : '제휴 비서 보고 (우리 측 직접 미검증)');
    var body = '';
    body += '<div class="summary-meta">' + aucSourceBadge(it) +
      '<span class="badge ' + aucDdayCls(it.d_day) + ' dday-badge">' + aucDday(it.d_day) + ' · ' + esc(aucDateText(it)) + '</span>' +
      '<span class="badge region">' + esc(it.region_group) + '</span>' +
      '<span class="badge term">' + esc(it.type) + '</span>' + aucRightsBadge(it.rights_level) + '</div>';
    body += '<div class="auc-kpis">' +
      '<div class="ak"><span>감정가</span><b>' + esc(eok(it.appraised)) + '</b><small>' + won(it.appraised) + '원</small></div>' +
      '<div class="ak hl"><span>최저입찰가</span><b>' + esc(eok(it.min_bid)) + '</b><small>' + won(it.min_bid) + '원</small></div>' +
      '<div class="ak"><span>감정가 대비 최저가</span><b>' + esc(it.ratio_pct) + '%</b><small>최저가 ÷ 감정가</small></div>' +
      '<div class="ak"><span>유찰</span><b>' + esc(it.fail_count) + '회</b><small>' + (it.current_round ? esc(it.current_round) + '회차' : '회차 미상') + '</small></div>' +
      '<div class="ak"><span>매각기일</span><b>' + aucDday(it.d_day) + '</b><small>' + esc(it.bid_date + ' ' + it.bid_time) + '</small></div>' +
      '<div class="ak"><span>법원</span><b>' + esc(it.court) + '</b><small>' + esc(it.court_tel || '—') + '</small></div>' +
      '</div>';
    body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-gavel"></use></svg>물건 정보</h4><div class="tbl-wrap"><table class="tbl"><tbody>' +
      '<tr><th style="width:112px;">사건번호</th><td><b>' + esc(it.case_no) + '</b> · 물건번호 ' + esc(it.tid) + '</td></tr>' +
      '<tr><th>소재지</th><td>' + esc(it.address) + '</td></tr>' +
      '<tr><th>용도</th><td>' + esc(it.type) + (it.sale_note ? ' · ' + esc(it.sale_note) : '') + '</td></tr>' +
      '<tr><th>면적</th><td>' + esc(it.area_text || '—') + '</td></tr>' +
      '<tr><th>용도지역지구</th><td>' + esc(it.land_use || '확인 불가(상세 표 미표시)') + '</td></tr>' +
      (it.special_tag ? '<tr><th>특수조건</th><td>' + esc(it.special_tag) + '</td></tr>' : '') +
      '<tr><th>검증 상태</th><td>' + esc(it.source === 'verified_tankauction' ? '상세 PDF 직접 확인 · ' + it.verified_at : '제휴 비서 보고(2026-12-26 10:16~10:35) · 우리 측 직접 미검증') + '</td></tr>' +
      '</tbody></table></div></div>';
    body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-alert"></use></svg>권리 유의</h4>' +
      '<p class="sub">' + esc(it.rights_note || '확인 불가') + '</p>' +
      ((it.flags && it.flags.length) || it.special_tag ? '<div class="risk-row" style="margin-top:6px;">' +
        (it.special_tag ? '<span class="risk-chip">' + esc(it.special_tag) + '</span>' : '') +
        (it.flags || []).map(function (f) { return '<span class="risk-chip">' + esc(f) + '</span>'; }).join('') + '</div>' : '') +
      ((it.notes && it.notes.length) ? '<ul class="auc-notes">' + it.notes.map(function (n) { return '<li>· ' + esc(n) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-check"></use></svg>3단 계획 근거 — 제5차 국토종합계획 → 도시기본계획 → 도시관리계획</h4>' +
      '<div class="ev-triad ev-full">' +
        '<div class="ev ev-national"><span class="ev-tag">국토종합계획 근거</span><span class="ev-lv ok">제5차 국토종합계획 · 확정 고시</span><p>' + esc(b.national || '공개 계획 기준 · 원문 고시 확인 필요') + '</p></div>' +
        '<div class="ev ev-metro"><span class="ev-tag">시·도 도시기본계획 근거</span><span class="ev-lv warn">공개 계획 기준 · 원문 고시 확인 필요</span><p>' + esc(b.metro || '공개 계획 기준 · 원문 고시 확인 필요') + '</p></div>' +
        '<div class="ev ev-manage"><span class="ev-tag">도시관리계획 근거</span><span class="ev-lv warn">고시 · 용도지역 확인 필요</span><p>' + esc(b.manage || '공개 계획 기준 · 원문 고시 확인 필요') + (it.land_use ? ' / 용도지역지구: ' + esc(it.land_use) : '') + '</p></div>' +
      '</div>' +
      '<div class="mini-card" style="margin-top:8px;"><h4>연결 선점 축</h4><p>' + esc(aucAxisLabel(it)) +
        (it.basis.axis_district ? ' · ' + esc(it.basis.axis_district) : '') +
        (it.basis.axis_stage ? ' · ' + esc(it.basis.axis_stage) : '') +
        (it.basis.axis_term ? ' · ' + esc(it.basis.axis_term) : '') + '</p>' +
      '<div class="ac-actions" style="margin-top:6px;"><button class="btn btn-sm" type="button" data-act="auc-policy" data-id="' + esc(it.id) + '">정책·3단 계획 근거 탭에서 보기</button></div></div></div>';
    body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-gift"></use></svg>지방이전 특별찬스 연결</h4>' +
      (it.basis.relocation ? '<p class="sub">' + esc(it.basis.relocation) + '</p>' : '<p class="sub">이 지역(‘' + esc(it.basis.region || big) + '’)의 2차 공공기관 지방이전 배치 정보와 연결합니다.</p>') +
      (it.basis.relocation_orgs && it.basis.relocation_orgs.length ? '<div class="chips" style="margin-top:6px;">' + it.basis.relocation_orgs.map(function (o) { return '<span class="chip" style="cursor:default;">' + esc(o) + '</span>'; }).join('') + '</div>' : '') +
      (relocV1 ? '<p class="hint" style="margin-top:6px;">' + esc(relocV1.name) + ' · 2차 지방이전 ' + relocV1.count + '곳 · ' + esc(relocV1.timing) + '</p>' +
        '<div class="ac-actions" style="margin-top:6px;"><button class="btn btn-sm" type="button" data-act="auc-chance" data-id="' + esc(it.id) + '">지방이전 특별찬스 탭에서 보기</button></div>' : '') +
      '</div>';
    if (it.source === 'verified_tankauction') {
      body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-bank"></use></svg>검증 상세 (PDF 직접 확인)</h4><div class="tbl-wrap"><table class="tbl"><tbody>' +
        '<tr><th style="width:130px;">소유자 / 채무자</th><td>' + esc(it.owner || '—') + ' / ' + esc(it.debtor || '—') + '</td></tr>' +
        '<tr><th>채권자</th><td>' + esc(it.creditor || '—') + '</td></tr>' +
        '<tr><th>개시결정</th><td>' + esc(it.commence_type || '—') + ' · ' + esc(it.commence_date || '—') + '</td></tr>' +
        '<tr><th>말소기준등기</th><td>' + esc(it.malso_date || '—') + '</td></tr>' +
        '<tr><th>배당요구종기일</th><td>' + esc(it.dividend_deadline || '—') + '</td></tr>' +
        '<tr><th>감정 가격시점 · 감정원</th><td>' + esc(it.price_base_date || '—') + ' · ' + esc(it.appraiser || '—') + '</td></tr>' +
        '</tbody></table></div></div>';
    } else {
      body += '<div class="modal-sec"><h4><svg aria-hidden="true"><use href="#ic-alert"></use></svg>제휴 비서 보고 기준</h4>' +
        '<p class="sub">' + esc(it.partner_note || it.rights_note) + '</p>' +
        '<p class="hint" style="margin-top:4px;">2026-12-26 10:16~10:35 제휴 비서 보고값 — 우리 측 상세 PDF 직접 검증 전입니다. 입찰 전 법원 공부로 재확인하세요.</p></div>';
    }
    body += '<div class="notice warn" style="margin-top:12px; font-size:.76rem;"><b>2026-12-26 조회 기준</b> — 입찰 전 <b>법원 공부(등기부등본·매각물건명세서·현황조사서) · 현장 임장</b> 재확인 필수 · PG/결제 서버 미연동 · 투자 권유 아님</div>';
    body += '<div class="ac-actions" style="margin-top:12px;">' +
      (it.url ? '<a class="btn btn-primary" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">민간 경매정보 플랫폼 원문 보기 ↗</a>' : '') +
      '<button class="btn" type="button" data-act="auc-policy" data-id="' + esc(it.id) + '">정책 근거 보기</button>' +
      ((it.basis && it.basis.axis_id && axesById[it.basis.axis_id]) ? '<button class="btn" type="button" data-act="auc-desk" data-id="' + esc(it.basis.axis_id) + '">경매 워크벤치로</button>' : '') +
      '<button class="btn" type="button" data-auc-close="1">닫기</button></div>';
    qs('#aucBody').innerHTML = body;
    qs('#aucModal').classList.add('on');
    document.body.style.overflow = 'hidden';
  }
  function closeAucDetail() {
    var m = qs('#aucModal'); if (!m) return;
    m.classList.remove('on');
    document.body.style.overflow = '';
  }
  function chanceAucBlock(x) {
    var items = aucItems.filter(function (it) { return aucRelocByRegion(it.region_big) === x.id; });
    var h = '<div class="ch-auc"><h4 class="ch-auc-h"><svg aria-hidden="true"><use href="#ic-gavel"></use></svg>이 지역 실제 경매 추천 <span class="badge auc-verified" style="margin-left:4px;">' + items.length + '건</span></h4>';
    if (!items.length) {
      h += '<p class="hint">2026-12-26 기준 연결된 경매 추천 물건이 없습니다.</p>';
    } else {
      h += '<div class="list-rows">' + items.slice(0, 4).map(function (it) {
        return '<div class="row-item ch-auc-row"><div class="ri-body"><div class="ri-t">' + esc(it.case_no) + ' · ' + esc(it.region) + '</div>' +
          '<div class="ri-d">' + esc(it.type) + ' · 감정가 대비 ' + esc(it.ratio_pct) + '% · ' + esc(it.fail_count) + '회 유찰 · ' + aucDday(it.d_day) + ' · ' + (it.source === 'verified_tankauction' ? 'PDF 직접 확인' : '제휴 보고') + '</div></div>' +
          '<button class="btn btn-sm" type="button" data-auc-open="' + esc(it.id) + '">보기</button></div>';
      }).join('') + '</div>';
      if (items.length > 4) h += '<p class="hint" style="margin-top:4px;">외 ' + (items.length - 4) + '건</p>';
      var grp = aucGroupOfBig(items[0].region_big);
      h += '<div class="ac-actions" style="margin-top:6px;"><button class="btn btn-sm btn-primary" type="button" data-act="chance-to-auction" data-id="' + esc(grp) + '">「실제 경매 추천」에서 ' + esc(grp) + ' 권역 보기</button></div>';
    }
    h += '</div>';
    return h;
  }

  /* ═════════════ 탭 ═════════════ */
  function switchTab(name) {
    if (name === 'radar') { state.policySub = 'radar'; name = 'policy'; }
    else if (name === 'region') { state.policySub = 'region'; name = 'policy'; }
    var ok = qsa('.tab-btn').some(function (b) { return b.getAttribute('data-tab') === name; });
    if (!ok) name = 'auction';
    state.tab = name;
    qsa('.tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) { try { var tb = qs('.tabs'); if (tb) tb.scrollLeft = Math.max(0, b.offsetLeft - tb.clientWidth / 2 + b.offsetWidth / 2); } catch (e) { /* ignore */ } }
    });
    qsa('.panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-' + name); });
    if (name === 'auction') renderAuction();
    if (name === 'policy') { applyPolicySub(); renderRadar(); renderRegion(); }
    if (name === 'chance') renderChance();
    if (name === 'desk') { renderDeskSelect(); renderDeskInfo(); renderMemos(); renderSaved(); }
    if (name === 'pricing') renderPricing();
    if (name === 'bench') renderBench();
    try { history.replaceState(null, '', '#' + (name === 'policy' ? state.policySub : name)); } catch (e) { /* ignore */ }
  }
  function applyPolicySub() {
    var sub = state.policySub === 'region' ? 'region' : 'radar';
    state.policySub = sub;
    qsa('.subtab-btn').forEach(function (b) {
      var on = b.getAttribute('data-policy-sub') === sub;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var rv = qs('#policyViewRadar'), gv = qs('#policyViewRegion');
    if (rv) rv.style.display = sub === 'radar' ? '' : 'none';
    if (gv) gv.style.display = sub === 'region' ? '' : 'none';
  }
  function setPolicySub(sub) {
    state.policySub = sub === 'region' ? 'region' : 'radar';
    applyPolicySub();
    if (state.policySub === 'region') renderRegion(); else renderRadar();
    try { history.replaceState(null, '', '#' + state.policySub); } catch (e) { /* ignore */ }
  }
  function goTrial() {
    switchTab('pricing');
    var el = qs('#trialCard'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var inp = qs('#trialCode'); if (inp) setTimeout(function () { inp.focus(); }, 350);
  }

  /* ═════════════ 이벤트 ═════════════ */
  function bind() {
    // 탭
    qsa('.tab-btn').forEach(function (b) { b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); }); });
    qs('#brandLink').addEventListener('click', function (e) { e.preventDefault(); switchTab('auction'); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    // 가이드 박스
    var gb = qs('#pgGuideBox'), gt = qs('#pgGuideToggle');
    function applyGuide() {
      gb.classList.toggle('pgg-collapsed', state.guideCollapsed);
      gt.textContent = state.guideCollapsed ? '펼치기' : '접기';
      gt.setAttribute('aria-expanded', state.guideCollapsed ? 'false' : 'true');
    }
    applyGuide();
    gt.addEventListener('click', function () { state.guideCollapsed = !state.guideCollapsed; saveState(); applyGuide(); });

    // 글자 크기
    qsa('.fs-toggle button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.fs = +b.getAttribute('data-fs');
        qsa('.fs-toggle button').forEach(function (x) { x.classList.toggle('on', x === b); });
        document.body.classList.remove('fs-1', 'fs-2');
        if (state.fs === 1) document.body.classList.add('fs-1');
        if (state.fs === 2) document.body.classList.add('fs-2');
        saveState();
      });
    });

    // 필터
    qs('#sidoChips').addEventListener('click', function (e) {
      var c = e.target.closest('[data-sido]'); if (!c) return;
      state.sido = c.getAttribute('data-sido'); renderFilters(); renderRadar();
    });
    qs('#poleChips').addEventListener('click', function (e) {
      var c = e.target.closest('[data-pole]'); if (!c) return;
      state.pole = c.getAttribute('data-pole'); renderFilters(); renderRadar();
    });
    qs('#stageChips').addEventListener('click', function (e) {
      var c = e.target.closest('[data-stage]'); if (!c) return;
      state.stage = c.getAttribute('data-stage'); renderFilters(); renderRadar();
    });
    qs('#themeChips').addEventListener('click', function (e) {
      var c = e.target.closest('[data-theme]'); if (!c) return;
      state.theme = c.getAttribute('data-theme'); renderFilters(); renderRadar();
    });
    qs('#termChips').addEventListener('click', function (e) {
      var c = e.target.closest('[data-term]'); if (!c) return;
      state.term = c.getAttribute('data-term'); renderFilters(); renderRadar();
    });

    // 가중치
    ['P', 'T', 'S', 'A'].forEach(function (k) {
      var inp = qs('#w' + k);
      inp.addEventListener('input', function () {
        state.weights[k.toLowerCase()] = +inp.value;
        saveState();
        renderWeights();
        renderRadar();
      });
    });
    qs('#wResetBtn').addEventListener('click', function () {
      state.weights = { p: 30, t: 25, s: 20, a: 25 }; saveState(); renderWeights(); renderRadar(); toast('가중치를 기본값으로 되돌렸습니다.');
    });

    // 정렬
    qs('#sortSel').addEventListener('change', function () { state.sort = qs('#sortSel').value; renderRadar(); });

    // 실제 경매 추천 필터·정렬 (v2.0)
    var aucFilterMap = [
      ['#aucGroupChips', 'data-auc-group', 'aucGroup'],
      ['#aucTypeChips', 'data-auc-type', 'aucType'],
      ['#aucDateChips', 'data-auc-date', 'aucDate'],
      ['#aucSourceChips', 'data-auc-source', 'aucSource'],
      ['#aucRightsChips', 'data-auc-rights', 'aucRights'],
      ['#aucSortChips', 'data-auc-sort', 'aucSort']
    ];
    aucFilterMap.forEach(function (m) {
      var el = qs(m[0]); if (!el) return;
      el.addEventListener('click', function (e) {
        var c = e.target.closest('[' + m[1] + ']'); if (!c) return;
        state[m[2]] = c.getAttribute(m[1]);
        renderAuction();
      });
    });

    // 결과 영역 클릭 (카드/요약/히트 타일/범례)
    document.addEventListener('click', function (e) {
      var t = e.target;
      var sel = t.closest('[data-sel-axis]');
      if (sel) { state.selectedAxis = sel.getAttribute('data-sel-axis'); saveState(); renderRadar(); return; }
      var heat = t.closest('[data-heat]');
      if (heat) { state.sido = heat.getAttribute('data-heat'); renderFilters(); renderRadar(); window.scrollTo({ top: qs('#radarChart') ? qs('#radarChart').getBoundingClientRect().top + window.scrollY - 120 : 0, behavior: 'smooth' }); return; }
      var region = t.closest('[data-region]');
      if (region) { state.regionTab = region.getAttribute('data-region'); saveState(); switchTab('region'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      var asset = t.closest('[data-asset]');
      if (asset) { state.chanceAsset = asset.getAttribute('data-asset'); renderChance(); return; }
      var chreg = t.closest('[data-chreg]');
      if (chreg) { state.chanceRegion = chreg.getAttribute('data-chreg'); renderChance(); return; }
      var pick = t.closest('[data-pick-tier]');
      if (pick) {
        qs('#subTier').value = pick.getAttribute('data-pick-tier');
        updateSubReq();
        var el = qs('#subReqText'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast('신청 문안을 만들었습니다. 복사해서 대화창으로 보내 주세요.');
        return;
      }
      if (t.closest('[data-goto-trial]')) { goTrial(); return; }
      var aucOpenEl = t.closest('[data-auc-open]');
      if (aucOpenEl) { openAucDetail(aucOpenEl.getAttribute('data-auc-open')); return; }
      if (t.closest('[data-auc-close]')) { closeAucDetail(); return; }
      var psubEl = t.closest('[data-policy-sub]');
      if (psubEl) { setPolicySub(psubEl.getAttribute('data-policy-sub')); return; }

      var act = t.closest('[data-act]');
      if (act) {
        var id = act.getAttribute('data-id');
        var a = act.getAttribute('data-act');
        if (a === 'detail') { openDetail(id); }
        else if (a === 'save') { toggleSave(id); if (qs('#detailModal').classList.contains('on')) openDetail(id); }
        else if (a === 'unsave') { toggleSave(id); }
        else if (a === 'desk') { state.deskAxis = id; saveState(); if (qs('#detailModal').classList.contains('on')) closeDetail(); switchTab('desk'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        else if (a === 'desk-region') {
          var rr = regionsById[id]; if (rr) { state.deskAxis = rr.axes[0].id; saveState(); }
          switchTab('desk'); window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        else if (a === 'region') {
          state.regionTab = id; saveState();
          if (act.getAttribute('data-close') === '1') closeDetail();
          switchTab('region'); window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        else if (a === 'print') { printBrief(id); }
        else if (a === 'auc-policy') {
          var itp = aucById[id]; if (!itp) return;
          if (qs('#aucModal').classList.contains('on')) closeAucDetail();
          var aid = itp.basis && itp.basis.axis_id;
          if (aid && axesById[aid]) {
            switchTab('policy'); setPolicySub('radar'); openDetail(aid);
          } else {
            var rrid = aucRegionId(itp.region_big);
            if (rrid && regionsById[rrid]) { state.regionTab = rrid; saveState(); }
            switchTab('policy'); setPolicySub('region');
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        else if (a === 'auc-chance') {
          var itc = aucById[id]; if (!itc) return;
          if (qs('#aucModal').classList.contains('on')) closeAucDetail();
          state.chanceRegion = aucRelocByRegion(itc.region_big) || '전체';
          state.chanceAsset = '전체';
          switchTab('chance');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        else if (a === 'auc-desk') {
          state.deskAxis = id; saveState();
          if (qs('#aucModal').classList.contains('on')) closeAucDetail();
          switchTab('desk'); window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        else if (a === 'chance-to-auction') {
          state.aucGroup = id || '전체'; state.aucType = '전체'; state.aucDate = 'all'; state.aucSource = 'all'; state.aucRights = 'all';
          switchTab('auction'); window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        else if (a === 'memo-del') {
          state.memos = state.memos.filter(function (m) { return m.id !== id; }); saveState(); renderMemos(); toast('메모를 삭제했습니다.');
        }
        return;
      }
    });

    // 상세 모달 닫기
    qs('#detailClose').addEventListener('click', closeDetail);
    qs('#detailModal').addEventListener('click', function (e) { if (e.target === qs('#detailModal')) closeDetail(); });
    qs('#aucClose').addEventListener('click', closeAucDetail);
    qs('#aucModal').addEventListener('click', function (e) { if (e.target === qs('#aucModal')) closeAucDetail(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && qs('#detailModal').classList.contains('on')) closeDetail();
      if (e.key === 'Escape' && qs('#aucModal').classList.contains('on')) closeAucDetail();
    });

    // 시·도 선택
    qs('#sidoSelect').addEventListener('click', function (e) {
      var c = e.target.closest('[data-region]'); if (!c) return;
      state.regionTab = c.getAttribute('data-region'); saveState(); renderRegion();
    });

    // 워크벤치
    qs('#deskAxis').addEventListener('change', function () {
      state.deskAxis = qs('#deskAxis').value; saveState();
      var ma = qs('#memoAxis'); if (ma) { ma.value = axesById[state.deskAxis].title; ma.dataset.touched = ''; }
      renderDeskInfo();
    });
    qs('#deskCheck').addEventListener('change', function (e) {
      var cb = e.target.closest('[data-chk]'); if (!cb) return;
      var cs = checkState(state.deskAxis);
      cs[cb.getAttribute('data-chk')] = cb.checked;
      saveState();
      renderDeskInfo();
    });
    qs('#deskPrintBtn').addEventListener('click', function () { printBrief(state.deskAxis); });
    qs('#deskSaveBtn').addEventListener('click', function () { toggleSave(state.deskAxis); });

    qs('#memoAddBtn').addEventListener('click', addMemo);
    qs('#memoAxis').addEventListener('input', function () { qs('#memoAxis').dataset.touched = '1'; });
    qs('#memoCsvBtn').addEventListener('click', function () { download('land-plan-radar-메모-' + todayStr() + '.csv', memosCSV(), 'text/csv'); toast('CSV 백업 파일을 만들었습니다.'); });
    qs('#memoJsonBtn').addEventListener('click', function () { download('land-plan-radar-백업-' + todayStr() + '.json', JSON.stringify({ exportedAt: new Date().toISOString(), saved: state.saved, memos: state.memos, checks: state.checks }, null, 2), 'application/json'); toast('JSON 백업 파일을 만들었습니다.'); });
    qs('#memoImport').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var p = JSON.parse(String(fr.result));
          if (p.memos && Array.isArray(p.memos)) state.memos = p.memos;
          if (p.saved && Array.isArray(p.saved)) state.saved = p.saved;
          if (p.checks && typeof p.checks === 'object') state.checks = p.checks;
          saveState(); renderMemos(); renderSaved();
          if (state.tab === 'desk') renderDeskInfo();
          toast('JSON 백업을 불러왔습니다.');
        } catch (err) { toast('JSON 파일을 읽지 못했습니다.'); }
        e.target.value = '';
      };
      fr.readAsText(f);
    });

    // 요금제
    qs('#trialStartBtn').addEventListener('click', startTrial);
    qs('#trialCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') startTrial(); });
    qs('#trialEndBtn').addEventListener('click', endTrial);
    qs('#subTier').addEventListener('change', updateSubReq);
    qs('#subCycle').addEventListener('change', updateSubReq);
    qs('#subRegion').addEventListener('input', updateSubReq);
    qs('#subCopyBtn').addEventListener('click', function () {
      var txt = qs('#subReqText').value;
      copyText(txt).then(function (ok) {
        if (ok) toast('신청 문안을 복사했습니다. 이 앱을 연 대화창에 붙여 보내 주세요.');
        else { qs('#subReqText').focus(); qs('#subReqText').select(); toast('신청 문안을 선택했습니다. 복사(Ctrl+C)해 보내 주세요.'); }
      });
    });
  }

  /* ═════════════ 초기화 ═════════════ */
  function init() {
    loadState();
    if (!state.selectedAxis) state.selectedAxis = 'gyeongbuk-pohang';
    var sa = qs('#statAxes'); if (sa) sa.textContent = String(axes.length);
    var ft = qs('#footToday'); if (ft) ft.textContent = '오늘 ' + todayStr();
    // 글자 크기 복원
    document.body.classList.remove('fs-1', 'fs-2');
    if (state.fs === 1) document.body.classList.add('fs-1');
    if (state.fs === 2) document.body.classList.add('fs-2');
    qsa('.fs-toggle button').forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-fs') === state.fs); });

    renderFilters();
    renderWeights();
    bind();
    renderBench();
    renderPricing();
    renderTrialUI();
    qs('#sortSel').value = state.sort;

    var hash = (location.hash || '').replace('#', '');
    var start = ['auction', 'chance', 'policy', 'desk', 'pricing', 'bench', 'info'].indexOf(hash) >= 0 ? hash : 'auction';
    if (hash === 'radar') { start = 'policy'; state.policySub = 'radar'; }
    else if (hash === 'region') { start = 'policy'; state.policySub = 'region'; }
    switchTab(start);
  }

  // 검증·디버그용 공개 API
  window.LPR = {
    state: state,
    data: D,
    axes: axes,
    regionsById: regionsById,
    axesById: axesById,
    scoreOf: scoreOf,
    filteredAxes: filteredAxes,
    sortedFiltered: sortedFiltered,
    switchTab: switchTab,
    openDetail: openDetail,
    closeDetail: closeDetail,
    toggleSave: toggleSave,
    buildBrief: buildBrief,
    memosCSV: memosCSV,
    trialActive: trialActive,
    trialDaysLeft: trialDaysLeft,
    renderRadar: renderRadar,
    saveState: saveState,
    auction: AUC,
    aucItems: aucItems,
    aucById: aucById,
    aucList: aucList,
    renderAuction: renderAuction,
    openAucDetail: openAucDetail,
    closeAucDetail: closeAucDetail,
    setPolicySub: setPolicySub,
    applyPolicySub: applyPolicySub
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
