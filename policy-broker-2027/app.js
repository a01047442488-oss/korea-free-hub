/* 2027 정책중개 나침반 v1.0 — 앱 로직 (자체 제작 · 외부 의존 0) */
(function () {
  'use strict';

  var D = window.PB_DATA;
  if (!D) return;

  /* ---------- 유틸 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
  function pct(a, b) { return b > 0 ? Math.round(a / b * 100) : 0; }
  function manwon(v) { return Math.round(v).toLocaleString('ko-KR') + '만 원'; }

  var LS = {
    checks: 'pb2027_checks_v1',
    widgets: 'pb2027_widgets_v1',
    quiz: 'pb2027_quiz_v1',
    region: 'pb2027_region_v1'
  };
  function load(key, fb) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  var state = {
    checks: load(LS.checks, {}) || {},
    widgets: load(LS.widgets, {}) || {},
    quiz: load(LS.quiz, null) || { region: -1, deal: -1, edge: -1 },
    region: load(LS.region, '경북') || '경북',
    cat: 'all',
    sectorId: 's1'
  };
  var VIEWS = ['home', 'sectors', 'detail', 'diagnose', 'checklist', 'calendar', 'summary', 'about'];

  function sectorById(id) {
    for (var i = 0; i < D.sectors.length; i++) if (D.sectors[i].id === id) return D.sectors[i];
    return D.sectors[0];
  }

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 1800);
  }

  /* ---------- 라우터 ---------- */
  function setView(v) {
    $$('section.view').forEach(function (sec) {
      sec.classList.toggle('is-active', sec.getAttribute('data-view') === v);
    });
    var tabView = v === 'detail' ? 'sectors' : v;
    var activeTab = null;
    $$('#mainTabs .tab').forEach(function (b) {
      var on = b.getAttribute('data-view') === tabView;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
      if (on) activeTab = b;
    });
    // 좁은 화면에서 활성 탭이 항상 보이도록 탭 바만 가로 스크롤
    var tabBar = $('#mainTabs');
    if (activeTab && tabBar && tabBar.scrollWidth > tabBar.clientWidth) {
      tabBar.scrollLeft = Math.max(0, activeTab.offsetLeft - (tabBar.clientWidth - activeTab.offsetWidth) / 2);
    }
  }
  function applyRoute() {
    var raw = (location.hash || '#home').replace(/^#\/?/, '');
    if (raw.indexOf('sector/') === 0) {
      var id = raw.slice(7);
      if (D.sectors.some(function (s) { return s.id === id; })) state.sectorId = id;
      renderDetail();
      setView('detail');
    } else {
      var v = VIEWS.indexOf(raw) >= 0 && raw !== 'detail' ? raw : 'home';
      setView(v);
    }
    window.scrollTo(0, 0);
  }
  function go(view, id) {
    var hash = view === 'detail' ? ('sector/' + (id || state.sectorId)) : view;
    if (location.hash === '#' + hash) applyRoute();
    else location.hash = hash;
  }
  function openSector(id) {
    state.sectorId = id;
    go('detail', id);
  }
  window.addEventListener('hashchange', applyRoute);

  /* ---------- 홈 ---------- */
  function renderHeroStats() {
    var H = D.headline;
    var items = [
      { label: H.budgetLabel, value: H.budget, note: H.budgetNote },
      { label: '공적주택 공급 예산', value: H.housing, note: H.housingNote },
      { label: '정부 정책이 여는 섹터', value: H.sectors, note: H.sectorsNote },
      { label: '첫 관문', value: H.first, note: H.firstNote }
    ];
    $('#heroStats').innerHTML = items.map(function (it) {
      return '<div class="hero-stat"><div class="hs-label">' + esc(it.label) + '</div><div class="hs-value">' + esc(it.value) + '</div><div class="hs-note">' + esc(it.note) + '</div></div>';
    }).join('');
  }

  function renderBudgetFlow() {
    var max = 0;
    D.budgetFlow.forEach(function (b) { if (b.value > max) max = b.value; });
    $('#budgetFlow').innerHTML = D.budgetFlow.map(function (b) {
      var w = Math.max(1.2, b.value / max * 100);
      return '<div class="flow-row"><div class="flow-top"><span class="flow-label">' + esc(b.label) + '</span><span class="flow-val">' + esc(b.text) + '</span></div><div class="flow-track"><div class="flow-fill" style="width:' + w.toFixed(2) + '%"></div></div></div>';
    }).join('');
  }

  function sectorCardHTML(s) {
    var style = '--c1:' + s.color + ';--c2:' + s.color2 + ';--soft:' + s.soft;
    return '<button type="button" class="sector-card" data-sector="' + s.id + '" style="' + style + '" aria-label="' + esc(s.title) + ' 상세 보기">' +
      '<div class="sc-top"><span class="sc-emoji" aria-hidden="true">' + s.emoji + '</span>' +
      '<div><span class="sc-no">SECTOR ' + String(s.no).padStart(2, '0') + '</span><span class="sc-cat">' + esc(s.catLabel) + '</span></div></div>' +
      '<h3 class="sc-title">' + esc(s.title) + '</h3>' +
      '<p class="sc-tag">' + esc(s.tagline) + '</p>' +
      '<p class="sc-lead">' + esc(s.lead) + '</p>' +
      '<div class="sc-stats">' + s.stats.slice(0, 3).map(function (st) { return '<span class="sc-chip">' + esc(st.v) + '</span>'; }).join('') + '</div>' +
      '<div class="sc-foot"><span class="sc-open">자세히 보기 →</span><span class="sc-prog" data-scprog="' + s.id + '"></span></div>' +
      '</button>';
  }

  function renderHomeSectors() {
    $('#homeSectors').innerHTML = D.sectors.map(sectorCardHTML).join('');
  }

  function catLabelOf(key) {
    for (var i = 0; i < D.categories.length; i++) if (D.categories[i].key === key) return D.categories[i];
    return null;
  }

  function renderCats() {
    $('#catChips').innerHTML = D.categories.map(function (c) {
      var n = c.key === 'all' ? D.sectors.length : D.sectors.filter(function (s) { return s.cat === c.key; }).length;
      return '<button type="button" class="chip' + (state.cat === c.key ? ' is-active' : '') + '" role="tab" aria-selected="' + (state.cat === c.key) + '" data-cat="' + c.key + '">' + c.emoji + ' ' + esc(c.label.replace(/\s*\d+$/, '')) + ' ' + n + '</button>';
    }).join('');
  }

  function renderSectorGrid() {
    var list = D.sectors.filter(function (s) { return state.cat === 'all' || s.cat === state.cat; });
    $('#sectorGrid').innerHTML = list.length
      ? list.map(sectorCardHTML).join('')
      : '<p class="page-sub">해당 분야 섹터가 없습니다.</p>';
    updateProgressDom();
  }

  function renderPaidBanner() {
    var p = D.paid;
    var plans = p.plans.map(function (pl) {
      return '<div class="paid-plan' + (pl.hot ? ' hot' : '') + '"><div><b>' + esc(pl.name) + (pl.hot ? ' ⭐' : '') + '</b><small>' + esc(pl.desc) + '</small></div><span class="pp-price">' + esc(pl.price) + '</span></div>';
    }).join('');
    $('#paidBannerHome').innerHTML =
      '<div class="paid-grid">' +
        '<div>' +
          '<span class="paid-kicker">💼 ' + esc(p.tagline) + '</span>' +
          '<h2 id="paidTitleHome">중개사무소 올인원 팩</h2>' +
          '<p class="paid-desc">8대 방향 탐색·맞춤 진단·실행 체크리스트·정부 자료 정리는 <b>100% 무료</b>입니다. 반복적인 매물 홍보·상담·문서 자동화 실무 패키지가 필요할 때만 선택하세요.</p>' +
          '<ul class="paid-points">' + p.points.map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') + '</ul>' +
          '<div class="paid-cta"><a class="btn btn-light" href="' + p.href + '">' + esc(p.cta) + ' →</a><button class="btn btn-ghost" type="button" data-go="about">무료 범위 확인</button></div>' +
          '<p class="paid-note">무통장입금 전용 · 오픈채팅 없음 · 첫 달(30일) 무료 특별 이용권 문의</p>' +
        '</div>' +
        '<div class="paid-plans">' + plans + '</div>' +
      '</div>';
  }

  /* ---------- 체크리스트 진행률 ---------- */
  function sectorDone(s) {
    var done = 0;
    for (var i = 0; i < s.checklist.length; i++) if (state.checks[s.id + '-' + i]) done++;
    return done;
  }
  function updateProgressDom() {
    var totalAll = 0, doneAll = 0;
    D.sectors.forEach(function (s) {
      var total = s.checklist.length;
      var done = sectorDone(s);
      totalAll += total; doneAll += done;
      var p = pct(done, total);
      $$('[data-prog="' + s.id + '"]').forEach(function (el) { el.textContent = done + '/' + total; });
      $$('[data-bar="' + s.id + '"]').forEach(function (el) { el.style.width = p + '%'; });
      $$('[data-scprog="' + s.id + '"]').forEach(function (el) { el.textContent = '체크 ' + done + '/' + total; });
    });
    var ov = $('#clOverall');
    if (ov) {
      var pa = pct(doneAll, totalAll);
      ov.innerHTML = '<div class="pc-num">' + pa + '<small>%</small></div>' +
        '<div class="pc-mid"><p><b>전체 ' + doneAll + '/' + totalAll + '개</b> 완료 — 체크 내용은 이 브라우저에 자동 저장됩니다.</p>' +
        '<div class="pc-bar"><i style="width:' + pa + '%"></i></div></div>';
    }
  }

  /* ---------- 섹터 상세 ---------- */
  function checkItemHTML(s, i, idPrefix) {
    var id = s.id + '-' + i;
    var on = !!state.checks[id];
    return '<label class="d-check-item" for="' + idPrefix + id + '"><input type="checkbox" id="' + idPrefix + id + '" data-check="' + id + '"' + (on ? ' checked' : '') + '><span>' + esc(s.checklist[i]) + '</span></label>';
  }

  function appLinkHTML(a) {
    return '<a class="app-link" href="' + a.href + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="al-top"><span class="al-name">' + esc(a.name) + '</span><span class="al-tag">' + esc(a.tag) + '</span></span>' +
      '<div class="al-desc">' + esc(a.desc) + '</div>' +
      '<span class="al-go">바로 열기 ↗</span></a>';
  }

  function renderDetail() {
    var s = sectorById(state.sectorId);
    var style = '--c1:' + s.color + ';--c2:' + s.color2 + ';--soft:' + s.soft;
    var idx = D.sectors.indexOf(s);
    var prev = D.sectors[(idx - 1 + D.sectors.length) % D.sectors.length];
    var next = D.sectors[(idx + 1) % D.sectors.length];

    var html = '<article class="detail-card" style="' + style + '">' +
      '<header class="detail-hero">' +
        '<div class="dh-top"><span class="dh-emoji" aria-hidden="true">' + s.emoji + '</span>' +
          '<div class="dh-meta"><span class="dh-no">SECTOR ' + String(s.no).padStart(2, '0') + '</span><span class="dh-cat">' + esc(s.catLabel) + '</span>' +
          '<h2 class="dh-title">' + esc(s.title) + '</h2><p class="dh-tag">' + esc(s.tagline) + '</p></div></div>' +
        '<p class="dh-lead">' + esc(s.lead) + '</p>' +
      '</header>' +
      '<div class="detail-body">' +

        '<section><h3 class="sec-h"><span class="sh-ico">📊</span>숫자로 보는 2027</h3><div class="stat-grid">' +
          s.stats.map(function (st) { return '<div class="stat-box"><b>' + esc(st.v) + '</b><span>' + esc(st.l) + '</span></div>'; }).join('') +
        '</div></section>' +

        '<section><h3 class="sec-h"><span class="sh-ico">📜</span>핵심 정책 한 줄</h3>' +
          '<div class="policy-box"><p>' + esc(s.policy) + '</p>' +
          '<div class="sources">' + s.sources.map(function (src) {
            return '<a class="source-link" href="' + src.url + '" target="_blank" rel="noopener noreferrer">🔗 ' + esc(src.name) + '</a>';
          }).join('') + '</div></div></section>' +

        '<section><h3 class="sec-h"><span class="sh-ico">💡</span>중개 기회 — 누구에게, 어떻게</h3>' +
          '<div class="opp-grid">' +
            '<div class="opp-box opp-who"><h4>누구에게</h4><p>' + esc(s.who) + '</p></div>' +
            '<div class="opp-box"><h4>어떻게 중개·수익을 내는가</h4><ol>' + s.how.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ol></div>' +
          '</div></section>' +

        '<section><h3 class="sec-h"><span class="sh-ico">✅</span>실행 체크리스트 <span class="cl-pct" data-prog="' + s.id + '" style="margin-left:auto"></span></h3>' +
          '<div class="d-check">' + s.checklist.map(function (_, i) { return checkItemHTML(s, i, 'd-'); }).join('') + '</div></section>' +

        '<section><h3 class="sec-h"><span class="sh-ico">🔗</span>지금 바로 여는 연결 앱</h3>' +
          '<div class="app-links">' + s.apps.map(appLinkHTML).join('') + '</div></section>' +

        '<section>' + widgetShellHTML(s) + '</section>' +

        '<div class="quiz-actions no-print" style="justify-content:space-between">' +
          '<button class="back-btn" type="button" data-sector-next="' + prev.id + '" style="margin:0">← ' + prev.emoji + ' ' + esc(prev.title) + '</button>' +
          '<button class="back-btn" type="button" data-sector-next="' + next.id + '" style="margin:0">' + next.emoji + ' ' + esc(next.title) + ' →</button>' +
        '</div>' +

      '</div></article>';

    $('#detailBody').innerHTML = html;
    updateProgressDom();
  }

  /* ---------- 위젯 ---------- */
  function wstate(s) { return state.widgets[s.id] || {}; }
  function saveWidget(s, ws) { state.widgets[s.id] = ws; save(LS.widgets, state.widgets); }

  function widgetShellHTML(s) {
    var w = s.widget;
    if (!w) return '';
    var body = '';
    if (w.type === 'check') body = widgetCheckInputs(s, w);
    else if (w.type === 'screen') body = widgetScreenInputs(s, w);
    else if (w.type === 'recore') body = widgetRecoreInputs(s);
    else if (w.type === 'region') body = widgetRegionInputs(s);
    else if (w.type === 'trust') body = widgetTrustInputs(s);
    return '<div class="widget" id="widget-' + s.id + '" style="--c1:' + s.color + ';--c2:' + s.color2 + ';--soft:' + s.soft + '">' +
      '<div class="widget-head"><h3>🧪 ' + esc(w.title) + '</h3><p>' + esc(w.desc) + '</p></div>' +
      '<div class="w-body">' + body + '</div>' +
      '<div class="w-result" id="wRes-' + s.id + '">' + widgetResultHTML(s) + '</div></div>';
  }

  function widgetCheckInputs(s, w) {
    var ws = wstate(s); var ck = ws.checks || [];
    return '<div class="w-check-list">' + w.items.map(function (it, i) {
      return '<label class="d-check-item"><input type="checkbox" data-wcheck="' + s.id + '" data-idx="' + i + '"' + (ck.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + esc(it) + '</span></label>';
    }).join('') + '</div>';
  }

  function widgetScreenInputs(s, w) {
    var ws = wstate(s);
    return '<div class="w-fields">' + w.fields.map(function (f) {
      var val = ws[f.key] != null ? ws[f.key] : '';
      var control;
      if (f.kind === 'select') {
        control = '<select id="wf-' + s.id + '-' + f.key + '" data-wfield="' + s.id + '" data-key="' + f.key + '">' +
          f.options.map(function (o) { return '<option value="' + o.value + '"' + (val === o.value ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') + '</select>';
      } else {
        control = '<input id="wf-' + s.id + '-' + f.key + '" type="number" min="0" inputmode="numeric" placeholder="' + esc(f.placeholder || '') + '" data-wfield="' + s.id + '" data-key="' + f.key + '" value="' + esc(val) + '">';
      }
      return '<div class="w-field"><label for="wf-' + s.id + '-' + f.key + '">' + esc(f.label) + '</label>' + control + (f.hint ? '<span class="w-hint">' + esc(f.hint) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }

  function widgetRecoreInputs(s) {
    var ws = wstate(s); var ck = ws.checks || [];
    var items = ['비수도권 4극3특 권역 소재', '10년 운영계획 초안을 만들 수 있다', '건물주 상생협약(장기임대·임대료 상한)이 가능하다'];
    return '<div class="w-fields">' +
      '<div class="w-field"><label for="rc-vac">공실 호수 (호)</label><input id="rc-vac" type="number" min="0" inputmode="numeric" data-wfield="' + s.id + '" data-key="vac" value="' + esc(ws.vac != null ? ws.vac : '') + '" placeholder="예: 12"><span class="w-hint">장기 공실 10호 이상 요건</span></div>' +
      '<div class="w-field"><label for="rc-yrs">평균 공실 기간 (년)</label><input id="rc-yrs" type="number" min="0" step="0.5" inputmode="decimal" data-wfield="' + s.id + '" data-key="yrs" value="' + esc(ws.yrs != null ? ws.yrs : '') + '" placeholder="예: 2"><span class="w-hint">장기 공실 1년 이상(참고 기준)</span></div>' +
      '</div><div class="w-check-list" style="margin-top:10px">' + items.map(function (it, i) {
        return '<label class="d-check-item"><input type="checkbox" data-wcheck="' + s.id + '" data-idx="' + i + '"' + (ck.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + esc(it) + '</span></label>';
      }).join('') + '</div>';
  }

  function widgetRegionInputs(s) {
    var chips = D.regions.map(function (r) {
      return '<button type="button" class="region-chip' + (state.region === r.name ? ' is-active' : '') + '" data-region="' + esc(r.name) + '">' + esc(r.name) + '</button>';
    }).join('');
    return '<div class="region-chips" role="group" aria-label="이전 지역 선택">' + chips + '</div><div id="regionOut">' + regionCardHTML() + '</div>';
  }

  function regionCardHTML() {
    var r = D.regions.filter(function (x) { return x.name === state.region; })[0] || D.regions[0];
    return '<div class="region-card"><span class="rc-name">' + esc(r.name) + '</span> · <span class="rc-count">' + r.count + '곳</span>' +
      '<p><b>주요 기관</b> — ' + esc(r.groups) + '</p><p><b>중개 포인트</b> — ' + esc(r.tip) + '</p></div>';
  }

  function widgetTrustInputs(s) {
    var ws = wstate(s);
    var price = ws.price != null ? ws.price : '8.2';
    var dep = ws.dep != null ? ws.dep : '5.2';
    var jeonse = ws.jeonse != null ? ws.jeonse : '1.84';
    return '<div class="w-fields">' +
      '<div class="w-field"><label for="tr-price">수도권 주택가격 (억 원)</label><input id="tr-price" type="number" min="0" step="0.1" inputmode="decimal" data-wfield="' + s.id + '" data-key="price" value="' + esc(price) + '"></div>' +
      '<div class="w-field"><label for="tr-dep">안심신탁 임차인 예치금 (억 원)</label><input id="tr-dep" type="number" min="0" step="0.1" inputmode="decimal" data-wfield="' + s.id + '" data-key="dep" value="' + esc(dep) + '"></div>' +
      '<div class="w-field"><label for="tr-jeonse">비수도권 전세금 (억 원)</label><input id="tr-jeonse" type="number" min="0" step="0.1" inputmode="decimal" data-wfield="' + s.id + '" data-key="jeonse" value="' + esc(jeonse) + '"></div>' +
      '</div>';
  }

  function scoreRowHTML(score) {
    return '<div class="w-score-row"><div class="w-score">' + score + '<small>점</small></div><div class="w-bar" role="img" aria-label="점수 ' + score + '점"><i style="width:' + score + '%"></i></div></div>';
  }
  function flagsHTML(flags) {
    return '<div class="w-flags">' + flags.map(function (f) {
      return '<span class="w-flag ' + (f.ok ? 'ok' : 'no') + '">' + (f.ok ? '✓ ' : '✗ ') + esc(f.text) + '</span>';
    }).join('') + '</div>';
  }

  function widgetResultHTML(s) {
    var w = s.widget, ws = wstate(s);
    if (w.type === 'check') {
      var n = w.items.length, c = (ws.checks || []).length;
      var score = pct(c, n);
      var verdict = score >= 84 ? '준비 완료 — 바로 실행 단계' : (score >= 50 ? '한두 가지 보완 후 실행' : '기초 조사부터 시작');
      var sub = score >= 84 ? '체크한 항목을 근거로 이번 주에 1건 이상 실행해 보세요.'
        : (score >= 50 ? '빠진 항목을 채우면 바로 사무소 실행 계획으로 넘어갈 수 있습니다.'
          : '빈칸 항목을 먼저 확인하고 공고문·관할 기관에 문의하세요.');
      return scoreRowHTML(score) + '<p class="w-verdict">' + verdict + '</p><p class="w-verdict-sub">' + c + '/' + n + '개 준비 · ' + sub + '</p>';
    }
    if (w.type === 'screen') {
      var score2 = 0;
      w.fields.forEach(function (f) {
        var v = ws[f.key];
        if (f.kind === 'select') {
          var opt = f.options.filter(function (o) { return o.value === v; })[0];
          score2 += opt ? opt.score : 0;
        } else if (f.key === 'area') {
          var a = num(v);
          if (a > 0) score2 += a <= 45 ? 20 : (a <= 60 ? 18 : (a <= 85 ? 12 : 4));
        } else if (f.key === 'rooms') {
          var r = num(v);
          if (r > 0) score2 += r >= 5 ? 20 : (r >= 2 ? 12 : 5);
        }
      });
      if (!ws.type && !ws.dist && !ws.price) score2 = 0;
      var vd = score2 >= 80 ? '매입임대 후보 — LH·지자체 접수 검토' : (score2 >= 55 ? '조건 보완 후 검토' : '기준 재확인 필요');
      var small = '참고용 자체 점수입니다. 실제 선정은 LH·지자체 공고 기준에 따릅니다.';
      return scoreRowHTML(score2) + '<p class="w-verdict">' + vd + '</p><p class="w-verdict-sub">' + small + '</p>';
    }
    if (w.type === 'recore') {
      var vac = num(ws.vac), yrs = num(ws.yrs), ck = ws.checks || [];
      var f = [
        { ok: vac >= 10, text: '공실 10호 이상' },
        { ok: yrs >= 1, text: '장기 공실 1년 이상(참고)' },
        { ok: ck.indexOf(0) >= 0, text: '4극3특 권역 소재' },
        { ok: ck.indexOf(1) >= 0, text: '10년 운영계획' },
        { ok: ck.indexOf(2) >= 0, text: '건물주 상생협약' }
      ];
      var sc = (vac >= 10 ? 25 : Math.min(25, Math.round(vac * 2.5))) + (yrs >= 1 ? 15 : 5) + ck.length * 20;
      var qualified = vac >= 10 && ck.indexOf(1) >= 0 && (ck.indexOf(0) >= 0 || ck.indexOf(2) >= 0);
      var vd2 = qualified ? '기본 요건 충족 — 지자체 접수 준비' : '요건 보완 필요';
      return scoreRowHTML(Math.min(100, sc)) + '<p class="w-verdict">' + vd2 + '</p><p class="w-verdict-sub">실제 선정은 해당 지자체 RE:CORE 공고문 기준을 확인하세요.</p>' + flagsHTML(f);
    }
    if (w.type === 'trust') {
      var dep = num(ws.dep != null ? ws.dep : 5.2);
      var jeonse = num(ws.jeonse != null ? ws.jeonse : 1.84);
      var price = num(ws.price != null ? ws.price : 8.2);
      var monthly = dep * 100000000 * 0.0435 / 12 / 10000;
      var opp = jeonse * 100000000 * 0.0362 / 12 / 10000;
      var net = monthly - opp;
      var warn = dep > price && price > 0 ? '<p class="w-verdict-sub" style="color:#b91c1c;font-weight:800">예치금이 주택가격보다 큽니다 — 조건을 다시 확인하세요.</p>' : '';
      return '<div class="trust-out">' +
        '<div class="trust-box"><span>안심신탁 월수익 (연 4.35%)</span><b>' + manwon(monthly) + '</b></div>' +
        '<div class="trust-box"><span>비수도권 전세 기회비용 (연 3.62%)</span><b>' + manwon(opp) + '</b></div>' +
        '<div class="trust-box"><span>월 순증 (주택연금 별도)</span><b>' + (net >= 0 ? '+' : '') + manwon(net) + '</b></div>' +
        '</div>' +
        '<p class="w-verdict">' + (net > 0 ? '이주 시 월 +' + manwon(net) + ' 순증 기대' : '예치금·전세금 조건을 다시 점검하세요') + '</p>' +
        '<p class="w-verdict-sub">주택연금은 가입 시점 주택가격·연령에 따라 달라집니다(공식 예시: 주택연금 274만 + 안심신탁 189만 = 월 463만 원). 실제 수령액은 HUG·HF 심사에 따릅니다.</p>' + warn;
    }
    return '';
  }

  function refreshWidget(sectorId) {
    var s = sectorById(sectorId);
    var box = $('#wRes-' + sectorId);
    if (box) box.innerHTML = widgetResultHTML(s);
    var regionOut = $('#regionOut');
    if (regionOut) regionOut.innerHTML = regionCardHTML();
  }

  /* ---------- 체크리스트 탭 ---------- */
  function renderChecklist() {
    $('#clList').innerHTML = D.sectors.map(function (s) {
      var style = '--c1:' + s.color + ';--c2:' + s.color2 + ';--soft:' + s.soft;
      return '<article class="cl-card" style="' + style + '">' +
        '<div class="cl-head"><span class="cl-emoji" aria-hidden="true">' + s.emoji + '</span>' +
        '<div><b>' + s.no + '. ' + esc(s.title) + '</b><small>' + esc(s.tagline) + '</small></div>' +
        '<span class="cl-pct" data-prog="' + s.id + '"></span></div>' +
        '<div class="cl-bar"><i data-bar="' + s.id + '" style="width:0%"></i></div>' +
        '<div class="d-check">' + s.checklist.map(function (_, i) { return checkItemHTML(s, i, 'c-'); }).join('') + '</div>' +
        '</article>';
    }).join('');
    updateProgressDom();
  }

  function resetChecks() {
    state.checks = {};
    save(LS.checks, state.checks);
    $$('input[data-check]').forEach(function (el) { el.checked = false; });
    updateProgressDom();
    toast('체크리스트를 전체 초기화했어요');
  }

  /* ---------- 캘린더 ---------- */
  function renderTimeline() {
    $('#timelineList').innerHTML = D.timeline.map(function (it) {
      var s = sectorById(it.sector);
      var style = '--c1:' + s.color + ';--soft:' + s.soft;
      return '<div class="tl-item"><button type="button" class="tl-btn" data-sector="' + s.id + '" style="' + style + '">' +
        '<span class="tl-top"><span class="tl-date">' + esc(it.when) + '</span><span class="tl-sec">' + s.emoji + ' ' + esc(s.title) + '</span></span>' +
        '<span class="tl-title">' + esc(it.title) + '</span>' +
        '<span class="tl-desc">' + esc(it.desc) + '</span></button></div>';
    }).join('');
  }

  /* ---------- A4 요약표 ---------- */
  function firstSentence(t) {
    var m = String(t).split(/(?<=다\.)\s/)[0] || String(t);
    return m.length > 118 ? m.slice(0, 116) + '…' : m;
  }
  function howShort(s) {
    var t = s.how[0];
    return t.length > 78 ? t.slice(0, 76) + '…' : t;
  }
  function summaryRowsHTML() {
    return D.sectors.map(function (s) {
      return '<tr>' +
        '<td>' + s.no + '</td>' +
        '<td><span class="st-emoji">' + s.emoji + '</span>' + esc(s.title) + '</td>' +
        '<td><b>' + esc(s.tagline) + '</b><br>' + esc(firstSentence(s.policy)) + '</td>' +
        '<td>' + esc(howShort(s)) + '</td>' +
        '<td>' + s.apps.map(function (a) { return esc(a.name); }).join(' · ') + '</td>' +
        '</tr>';
    }).join('');
  }
  function renderSummary() {
    $('#summaryTable').innerHTML = '<h3 class="sum-title-line">🧭 2027 중개 방향 요약표</h3>' +
      '<p class="sum-meta">2026-12-29 기준 · 정부 보도자료·입법예고 정리 · 수익·선정·지원금은 보장되지 않으며 최종 요건은 공고문 원문을 확인하세요.</p>' +
      '<table class="sum-table"><thead><tr><th>No</th><th>섹터</th><th>핵심 정책·예산</th><th>중개 기회 한 줄</th><th>연결 앱</th></tr></thead><tbody>' + summaryRowsHTML() + '</tbody></table>';

    $('#printSheet').innerHTML = '<div class="print-title">🧭 2027 정책중개 나침반 — 2027 중개 방향 요약표</div>' +
      '<div class="print-sub">2026-12-29 기준 · 정부 보도자료·입법예고 정리 · 8대 정책 섹터 요약 · https://a01047442488-oss.github.io/korea-free-hub/policy-broker-2027/</div>' +
      '<table class="print-table"><thead><tr><th>No</th><th>섹터</th><th>핵심 정책·예산</th><th>중개 기회</th><th>연결 앱</th></tr></thead><tbody>' +
      D.sectors.map(function (s) {
        return '<tr><td>' + s.no + '</td><td>' + s.emoji + ' ' + esc(s.title) + '</td>' +
          '<td><b>' + esc(s.tagline) + '</b> · ' + esc(firstSentence(s.policy)) + '</td>' +
          '<td>' + esc(howShort(s)) + '</td><td>' + esc(s.apps.map(function (a) { return a.name; }).join(', ')) + '</td></tr>';
      }).join('') +
      '</tbody></table>' +
      '<div class="print-foot">※ 정부 정책·예산·법령 수치는 공개 보도·입법예고 기준 참고 자료이며, 수익·선정·지원금은 보장되지 않습니다. 최종 신청·요건은 공고문 원문을 확인하세요. · 누구나 편리하게 사용할 수 있도록 정성껏 만든 무료 도구.</div>';
  }

  /* ---------- 맞춤 진단 ---------- */
  function quizAllAnswered() {
    return D.diagnostic.questions.every(function (q) { return state.quiz[q.id] >= 0 && state.quiz[q.id] != null; });
  }
  function renderQuiz() {
    var box = $('#quizBox');
    box.innerHTML = D.diagnostic.questions.map(function (q, qi) {
      var ans = state.quiz[q.id];
      return '<div class="q-card"><h3>' + q.icon + ' ' + esc(q.title) + '</h3><div class="q-opts" role="group" aria-label="' + esc(q.title) + '">' +
        q.options.map(function (o, oi) {
          var on = ans === oi;
          return '<button type="button" class="q-opt' + (on ? ' is-on' : '') + '" data-quiz-q="' + qi + '" data-quiz-o="' + oi + '" aria-pressed="' + on + '">' + esc(o.label) + '</button>';
        }).join('') + '</div></div>';
    }).join('') + '<div class="quiz-actions"><button class="btn btn-danger-soft" type="button" id="quizReset">↺ 진단 다시 하기</button><span class="quiz-hint">3문항을 모두 고르면 아래에 TOP 3 섹터가 나타납니다.</span></div>';

    var res = $('#quizResult');
    if (quizAllAnswered()) { res.hidden = false; res.innerHTML = quizResultHTML(); }
    else { res.hidden = true; res.innerHTML = ''; }
  }

  function computeQuiz() {
    var secs = D.sectors;
    var raw = {}, max = {};
    secs.forEach(function (s) { raw[s.id] = 0; max[s.id] = 0; });
    D.diagnostic.questions.forEach(function (q) {
      secs.forEach(function (s) {
        var m = 0;
        q.options.forEach(function (o) { var v = o.scores[s.id] || 0; if (v > m) m = v; });
        max[s.id] += m;
      });
      var ans = state.quiz[q.id];
      if (ans >= 0 && ans != null && q.options[ans]) {
        var sc = q.options[ans].scores;
        secs.forEach(function (s) { raw[s.id] += (sc[s.id] || 0); });
      }
    });
    return secs.map(function (s) {
      return { s: s, raw: raw[s.id], pct: pct(raw[s.id], max[s.id]) };
    }).sort(function (a, b) { return b.raw - a.raw || b.pct - a.pct || a.s.no - b.s.no; });
  }

  function quizResultHTML() {
    var ranked = computeQuiz();
    var top = ranked.slice(0, 3);
    var medals = ['🥇', '🥈', '🥉'];
    var rows = top.map(function (r, i) {
      var s = r.s;
      var style = '--c1:' + s.color + ';--c2:' + s.color2 + ';--soft:' + s.soft;
      var reason = r.pct > 0
        ? esc(s.who) + ' — 이번 선택 조합과 ' + r.pct + '% 맞습니다.'
        : '이번 선택 조합에서는 우선순위가 낮습니다. 다른 조합으로 다시 진단해 보세요.';
      return '<div class="qr-card" style="' + style + '">' +
        '<div class="qr-rank" aria-hidden="true">' + medals[i] + '</div>' +
        '<div class="qr-main"><div class="qr-top"><span class="qr-title">' + s.emoji + ' ' + esc(s.title) + '</span><span class="qr-pct">' + r.pct + '%</span></div>' +
        '<div class="qr-bar"><i style="width:' + r.pct + '%"></i></div>' +
        '<p class="qr-reason">' + reason + '</p>' +
        '<button type="button" class="back-btn" style="margin:0" data-sector="' + s.id + '">이 섹터 자세히 보기 →</button></div></div>';
    }).join('');
    return '<div class="qr-head"><h3>🎉 나에게 맞는 2027 주력 섹터 TOP 3</h3><span class="quiz-hint">지역·물건·강점 조합 기준</span></div>' +
      '<div class="qr-list">' + rows + '</div>' +
      '<p class="quiz-hint" style="margin-top:12px">※ 진단은 8대 정책 섹터를 소개하기 위한 참고용입니다. 실제 선택은 사무소 역량과 관할 지역 공고를 함께 보고 결정하세요.</p>';
  }

  function resetQuiz() {
    state.quiz = { region: -1, deal: -1, edge: -1 };
    save(LS.quiz, state.quiz);
    renderQuiz();
    toast('진단을 다시 시작합니다');
  }

  /* ---------- 안내 ---------- */
  function renderAbout() {
    var a = D.about;
    $('#aboutBox').innerHTML =
      '<div class="about-card"><h3>🧭 이 플랫폼은?</h3><p>' + esc(a.what) + '</p></div>' +
      '<div class="about-card"><h3>🪄 사용 방법</h3><ol>' + a.how.map(function (h) { return '<li>' + esc(h.replace(/^[①②③④⑤]\s*/, '')) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="about-card"><h3>👥 추천 대상</h3><p>' + esc(a.who) + '</p></div>' +
      '<div class="about-card about-free"><h3>🎁 무료 범위</h3><p>' + esc(a.free) + '</p></div>' +
      '<div class="about-card about-notice"><h3>⚠️ 꼭 확인하세요</h3><p>' + esc(a.notice) + '</p></div>' +
      '<div class="about-card"><h3>📲 앱 설치 (PWA)</h3><p>상단의 「📲 앱 설치」 버튼을 누르면 홈 화면에 추가할 수 있습니다. 한 번 설치하면 오프라인에서도 열립니다.</p></div>';
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var goEl = t.closest('[data-go]');
    if (goEl) { go(goEl.getAttribute('data-go')); return; }

    var tab = t.closest('#mainTabs .tab');
    if (tab) { go(tab.getAttribute('data-view')); return; }

    var sec = t.closest('[data-sector]');
    if (sec && !t.closest('[data-sector-next]')) { openSector(sec.getAttribute('data-sector')); return; }
    var secNext = t.closest('[data-sector-next]');
    if (secNext) { openSector(secNext.getAttribute('data-sector-next')); return; }

    if (t.closest('#detailBack')) { go('sectors'); return; }

    var cat = t.closest('[data-cat]');
    if (cat) { state.cat = cat.getAttribute('data-cat'); renderCats(); renderSectorGrid(); return; }

    var reg = t.closest('[data-region]');
    if (reg) {
      state.region = reg.getAttribute('data-region'); save(LS.region, state.region);
      $$('.region-chip').forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-region') === state.region); });
      refreshWidget(state.sectorId);
      return;
    }

    var qopt = t.closest('[data-quiz-q]');
    if (qopt) {
      var qi = parseInt(qopt.getAttribute('data-quiz-q'), 10);
      var oi = parseInt(qopt.getAttribute('data-quiz-o'), 10);
      var q = D.diagnostic.questions[qi];
      state.quiz[q.id] = oi;
      save(LS.quiz, state.quiz);
      renderQuiz();
      if (quizAllAnswered()) {
        var r = $('#quizResult');
        if (r && !r.hidden && r.scrollIntoView) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    if (t.closest('#quizReset')) { resetQuiz(); return; }
    if (t.closest('#clReset')) { resetChecks(); return; }
    if (t.closest('#printBtn')) { window.print(); return; }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.matches) return;

    if (t.matches('input[data-check]')) {
      var id = t.getAttribute('data-check');
      if (t.checked) state.checks[id] = true; else delete state.checks[id];
      save(LS.checks, state.checks);
      $$('input[data-check="' + id + '"]').forEach(function (el) { el.checked = t.checked; });
      updateProgressDom();
      toast(t.checked ? '체크 저장 ✓' : '체크 해제');
      return;
    }

    if (t.matches('input[data-wcheck]')) {
      var sid = t.getAttribute('data-wcheck');
      var idx = parseInt(t.getAttribute('data-idx'), 10);
      var ws = wstate(sectorById(sid));
      var ck = (ws.checks || []).slice();
      var pos = ck.indexOf(idx);
      if (t.checked && pos < 0) ck.push(idx);
      if (!t.checked && pos >= 0) ck.splice(pos, 1);
      ws.checks = ck; saveWidget(sectorById(sid), ws);
      refreshWidget(sid);
      return;
    }

    if (t.matches('[data-wfield]')) {
      var sid2 = t.getAttribute('data-wfield');
      var key = t.getAttribute('data-key');
      var ws2 = wstate(sectorById(sid2));
      ws2[key] = t.value; saveWidget(sectorById(sid2), ws2);
      refreshWidget(sid2);
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.matches && t.matches('input[data-wfield]')) {
      var sid = t.getAttribute('data-wfield');
      var key = t.getAttribute('data-key');
      var ws = wstate(sectorById(sid));
      ws[key] = t.value; saveWidget(sectorById(sid), ws);
      refreshWidget(sid);
    }
  });

  /* ---------- 초기화 ---------- */
  function init() {
    renderHeroStats();
    renderBudgetFlow();
    renderHomeSectors();
    renderCats();
    renderSectorGrid();
    renderPaidBanner();
    renderChecklist();
    renderTimeline();
    renderSummary();
    renderQuiz();
    renderAbout();
    applyRoute();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
