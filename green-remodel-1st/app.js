/* ============================================================
   그린리모델링 1번지 (Green Remodeling 1st) v1.0 — 앱 로직
   자체 제작 · 외부 라이브러리 0 · 입력값은 localStorage에만 저장
   ============================================================ */
(function () {
  'use strict';
  var D = window.GR1;
  if (!D) return;

  var LS_KEY = 'gr1_state_v1';
  var EFFECTIVE = new Date(2027, 2, 9, 0, 0, 0); // 2027-03-09 KST
  var PROMULGATED = new Date(2026, 8, 8, 0, 0, 0);

  var state = {
    tab: 'home',
    fs: 0,
    diag: { owner: 'public', use: 'office', year: 2005, area: 800, publicSub: 'direct', vuln: 'none', excl: [] },
    sim: {
      kind: 'nonres', area: 800, energy: 12000000, energyMult: 100, costMult: 100,
      measures: ['insulation', 'window', 'led', 'hvac'], loan: 80, rate: 5.0, support: 4.5, rent: 0, rentUp: 4
    },
    docs: { track: 'public', checks: {} },
    biz: { a: 15, aN: 4, b: 50, bN: 2, c: 120, cN: 1, fix: 30, varPct: 10 },
    report: { bldg: '', owner: '', contact: '', memo: '' }
  };

  /* ---------- 안전 유틸 ---------- */
  function $(id) { return document.getElementById(id); }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return;
      ['fs', 'tab'].forEach(function (k) { if (s[k] !== undefined) state[k] = s[k]; });
      ['diag', 'sim', 'docs', 'biz', 'report'].forEach(function (k) {
        if (s[k] && typeof s[k] === 'object') {
          Object.keys(s[k]).forEach(function (kk) { state[k][kk] = s[k][kk]; });
        }
      });
      if (!Array.isArray(state.diag.excl)) state.diag.excl = [];
      if (!Array.isArray(state.sim.measures)) state.sim.measures = [];
    } catch (e) { /* ignore */ }
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._tm);
    toast._tm = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- 숫자 포맷 ---------- */
  function fmtWon(n) {
    n = Math.round(n);
    if (Math.abs(n) >= 100000000) return (n / 100000000).toFixed(n >= 1000000000 ? 1 : 2).replace(/\.0+$/, '') + '억원';
    if (Math.abs(n) >= 10000) return Math.round(n / 10000).toLocaleString('ko-KR') + '만원';
    return n.toLocaleString('ko-KR') + '원';
  }
  function fmtMan(n) { return Math.round(n).toLocaleString('ko-KR') + '만원'; }
  function fmtPct(x, d) { return (x * 100).toFixed(d === undefined ? 1 : d) + '%'; }
  function fmtDate(d) {
    var y = d.getFullYear(), m = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
    return y + '-' + m + '-' + dd;
  }
  function fmtDateKo(d) { return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }
  function addDays(base, days) { var d = new Date(base.getTime()); d.setDate(d.getDate() + days); return d; }
  function todayMidnight() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }

  /* ---------- 개인정보 마스킹 ---------- */
  function maskPersonName(s) {
    s = String(s || '').trim(); if (!s) return '';
    var parts = s.split(/\s+/);
    return parts.map(function (p) {
      if (p.length <= 1) return p;
      if (p.length === 2) return p[0] + '*';
      return p[0] + new Array(p.length - 1).join('*') + p[p.length - 1];
    }).join(' ');
  }
  function maskBuilding(s) {
    s = String(s || '').trim(); if (!s) return '';
    if (s.length <= 2) return s[0] + '*'.repeat(Math.max(1, s.length - 1));
    return s.slice(0, 2) + '*'.repeat(Math.max(2, s.length - 2));
  }
  function maskText(s) {
    s = String(s || '');
    s = s.replace(/\b\d{6}\s*-?\s*[1-4]\d{6}\b/g, '******-*******');           // 주민등록번호
    s = s.replace(/\b(0\d{1,2})[-.\s]?(\d{3,4})[-.\s]?(\d{4})\b/g, '$1-****-****'); // 전화번호
    s = s.replace(/\b\d{3}-\d{2}-\d{5}\b/g, '***-**-*****');                   // 사업자등록번호
    s = s.replace(/([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, '***@***'); // 이메일
    s = s.replace(/\b\d{9,16}\b/g, '****-****-****');                           // 계좌·카드 등 긴 숫자
    return s;
  }

  /* ============================================================
     탭 · 글자 크기
     ============================================================ */
  function switchTab(name) {
    var valid = ['home', 'diag', 'sim', 'docs', 'biz', 'bench', 'info'];
    if (valid.indexOf(name) === -1) name = 'home';
    state.tab = name; save();
    qsa('.tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    qsa('.panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-' + name); });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function applyFontSize() {
    var f = clamp(num(state.fs, 0), 0, 2);
    document.documentElement.classList.toggle('fs1', f === 1);
    document.documentElement.classList.toggle('fs2', f === 2);
    qsa('.fs-toggle button').forEach(function (b) { b.classList.toggle('on', num(b.getAttribute('data-fs'), 0) === f); });
  }

  /* ============================================================
     D-Day
     ============================================================ */
  function renderDday() {
    var now = new Date();
    var today = todayMidnight();
    var diff = Math.ceil((EFFECTIVE - today) / 86400000);
    var label = diff > 0 ? ('D-' + diff) : (diff === 0 ? 'D-DAY' : ('시행 D+' + (-diff)));
    var n = $('ddayNum'), t = $('ddayText');
    if (n) n.textContent = label;
    if (t) t.textContent = diff > 0 ? ('시행까지 ' + diff + '일') : (diff === 0 ? '오늘이 시행일입니다' : ('시행 후 ' + (-diff) + '일 경과'));
    var total = (EFFECTIVE - PROMULGATED) / 86400000;
    var elapsed = (today - PROMULGATED) / 86400000;
    var p = clamp(elapsed / total, 0, 1) * 100;
    var bar = $('ddayBar'); if (bar) bar.style.width = p.toFixed(1) + '%';
    var ft = $('footToday'); if (ft) ft.textContent = '오늘 ' + fmtDateKo(now) + ' 기준 ' + label;
  }

  /* ============================================================
     홈 정적 렌더
     ============================================================ */
  function renderHome() {
    var sg = $('statGrid');
    if (sg) {
      sg.innerHTML = D.keyNumbers.map(function (k) {
        return '<div class="stat ' + esc(k.tone) + '">' +
          '<svg class="s-ico" aria-hidden="true"><use href="#' + esc(k.icon) + '"></use></svg>' +
          '<div><div class="s-lab">' + esc(k.label) + '</div>' +
          '<div class="s-val">' + esc(k.value) + '</div>' +
          '<div class="s-sub">' + esc(k.sub) + '</div></div></div>';
      }).join('');
    }
    var lf = $('lawFacts');
    if (lf) {
      lf.innerHTML = D.lawFacts.map(function (f) {
        return '<div class="law-fact">' +
          '<svg class="lf-ic" aria-hidden="true"><use href="#ic-docs"></use></svg>' +
          '<div><div class="lf-top"><span class="badge ' + esc(f.tone) + '">' + esc(f.tag) + '</span>' +
          '<span class="lf-title">' + esc(f.title) + '</span></div>' +
          '<div class="lf-body">' + esc(f.body) + '</div></div></div>';
      }).join('');
    }
    var tl = $('lawTimeline');
    if (tl) {
      tl.innerHTML = D.lawTimeline.map(function (it) {
        return '<div class="tl-item ' + esc(it.state) + '"><span class="tl-dot"></span>' +
          '<div class="tl-date">' + esc(it.date) + '</div>' +
          '<div class="tl-title">' + esc(it.title) + '</div>' +
          '<div class="tl-desc">' + esc(it.desc) + '</div></div>';
      }).join('');
    }
    var pendingHtml = D.pendingChecks.map(function (p) {
      return '<li><span class="dot-ask">!</span><span>' + esc(p) + '</span></li>';
    }).join('');
    if ($('pendingList')) $('pendingList').innerHTML = pendingHtml;
    if ($('pendingList2')) $('pendingList2').innerHTML = pendingHtml;

    var srcHtml = D.sources.map(function (s) {
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + '</a>' +
        '<span class="src-note">' + esc(s.note) + '</span></li>';
    }).join('');
    if ($('sourceList')) $('sourceList').innerHTML = srcHtml;
    if ($('sourceList2')) $('sourceList2').innerHTML = srcHtml;
  }

  /* ============================================================
     자가진단
     ============================================================ */
  function fillDiagOptions() {
    var u = $('diagUse');
    if (u) {
      u.innerHTML = D.uses.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.label) + '</option>'; }).join('');
    }
    var v = $('diagVuln');
    if (v) {
      v.innerHTML = D.vulnerable.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.label) + '</option>'; }).join('');
    }
    var ex = $('exclList');
    if (ex) {
      ex.innerHTML = D.exclusions.map(function (x) {
        return '<label class="check-item" data-excl="' + esc(x.id) + '"><input type="checkbox" value="' + esc(x.id) + '"><span class="ci-body"><span class="ci-title">' + esc(x.label) + '</span></span></label>';
      }).join('');
    }
  }

  function syncDiagForm() {
    var dg = state.diag;
    qsa('#segOwner button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-val') === dg.owner); });
    qsa('#segPublicSub button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-val') === dg.publicSub); });
    if ($('diagUse')) $('diagUse').value = dg.use;
    if ($('diagYear')) $('diagYear').value = dg.year;
    if ($('diagArea')) $('diagArea').value = dg.area;
    if ($('diagVuln')) $('diagVuln').value = dg.vuln;
    var isPublic = dg.owner === 'public';
    if ($('fieldPublicSub')) $('fieldPublicSub').style.display = isPublic ? '' : 'none';
    if ($('fieldVuln')) $('fieldVuln').style.display = isPublic ? 'none' : '';
    if ($('diagExclWrap')) $('diagExclWrap').style.display = isPublic ? '' : 'none';
    if ($('diagAge')) {
      var age = 2026 - num(dg.year, 2005);
      $('diagAge').textContent = '준공 후 약 ' + Math.max(0, age) + '년 (2026년 기준)';
    }
    qsa('#exclList input').forEach(function (c) { c.checked = dg.excl.indexOf(c.value) !== -1; });
    qsa('#exclList .check-item').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
  }

  function evaluateDiag() {
    var dg = state.diag;
    var useObj = D.uses.filter(function (u) { return u.id === dg.use; })[0] || D.uses[0];
    var age = Math.max(0, 2026 - num(dg.year, 2026));
    var area = num(dg.area, 0);
    var isPublic = dg.owner === 'public';
    var excluded = dg.excl.length > 0;
    var vulnObj = D.vulnerable.filter(function (x) { return x.id === dg.vuln; })[0] || D.vulnerable[0];
    var vuln = dg.vuln !== 'none';

    if (isPublic) {
      var mandateUse = !!useObj.mandate;
      var ageOk = age >= 10;
      var areaOk = area >= 3000;
      var directOk = dg.publicSub === 'direct';
      var candidate = mandateUse && ageOk && areaOk && directOk && !excluded;
      var reasons = [];
      reasons.push({ ok: mandateUse, txt: '용도: ' + useObj.label + (mandateUse ? ' — 의무화 후보 6개 용도에 해당' : ' — 의무화 후보 6개 용도(업무·문화 및 집회·교육연구·의료·수련·운수)에 해당하지 않음') });
      reasons.push({ ok: ageOk, txt: '준공 후 ' + age + '년 — 10년 경과 기준 ' + (ageOk ? '충족' : '미달') });
      reasons.push({ ok: areaOk, txt: '연면적 ' + area.toLocaleString('ko-KR') + '㎡ — 3,000㎡ 이상 기준 ' + (areaOk ? '충족' : '미달') });
      reasons.push({ ok: directOk, txt: '소유·관리: ' + (dg.publicSub === 'direct' ? '지자체·공공기관 직접 운영' : (dg.publicSub === 'rented' ? '민간 소유주에게 임차 — 시행령안 제외 사유에 해당할 수 있음' : '민간투자사업(BTL 등) — 운영권 종료 시까지 제외될 수 있음')) });
      reasons.push({ ok: !excluded, txt: excluded ? ('의무 제외 사유 ' + dg.excl.length + '개 선택 — 시행령안(입법예고) 기준, 확정 시행령 확인 필요') : '의무 제외 사유(시행령안 13가지) 선택 없음' });
      reasons.push({ ask: true, txt: '에너지 사용량·온실가스 배출량·기후위기 취약성·노후도·구조 안전성은 진단에 들어가지 않았습니다. 국토교통부는 이 기준으로 매년 5월까지 관보 공고합니다(시행규칙안).' });

      if (candidate) {
        return {
          cls: 'ok', tag: '공공 의무화 트랙 · 의무 대상 후보',
          headline: '의무 대상 후보 가능성이 높습니다',
          desc: '사업계획·보도 기준 후보 범위(6개 용도 · 준공 10년 경과 · 연면적 3,000㎡ 이상 · 공공 직접 운영)에 모두 들어갑니다. 최종 대상은 국토교통부가 선정기준에 따라 선정·관보 공고 후 사용자·관리자에게 통보합니다. 통보를 받으면 추진계획을 수립해 승인받아야 합니다(제27조의2).',
          cells: [['의무 여부', '선정·통보 시 의무'], ['시행일', '2027-03-09'], ['다음 절차', '하위법령 확인 → 자료 정리']],
          reasons: reasons,
          tracks: [
            { name: '공공 의무화 트랙 (제27조의2)', state: '대비 필요', tone: 'green', desc: '통보 시 추진계획 수립 → 국토교통부 승인 → 이행 → 관리·감독. 2026년 의무화 기술지원 150동·253억원(국토안전관리원·한국부동산원).' },
            { name: '희망형 공공 지원사업', state: '검토 가능', tone: 'blue', desc: '아직 선정되지 않았어도 지자체·공공기관 신청형 그린리모델링 사업으로 예산 지원을 받을 수 있습니다. 관할 지자체·창조센터 공고 확인.' },
            { name: '지자체 추가 사업', state: '확인 필요', tone: 'amber', desc: '지자체 조례·공고에 따라 추가 보조·컨설팅이 있을 수 있습니다.' }
          ],
          next: ['건축물대장으로 사용승인일·연면적·주용도 재확인', '최근 3년 에너지 사용량·요금 자료 정리', '노후 설비·외피 현황 사진·도면 확보', '시행령·시행규칙 공포본과 매년 5월 관보 공고 확인']
        };
      }
      return {
        cls: 'calm', tag: '공공 · 현재 기준 의무 대상 후보 범위 밖',
        headline: '지금 기준으로는 의무 대상 후보가 아닙니다',
        desc: '위 판단 항목 중 충족하지 못한 조건이 있습니다. 다만 선정기준은 단순 연식·면적이 아니라 에너지 사용량·온실가스·기후위기 취약성·재실환경·노후도·구조 안전성을 종합하므로, 조건이 하나라도 다르면 최종 공고를 꼭 확인하세요. 희망형 공공 지원사업으로 먼저 준비할 수도 있습니다.',
        cells: [['의무 여부', '현재는 후보 범위 밖'], ['시행일', '2027-03-09'], ['대안', '희망형 공공 지원사업']],
        reasons: reasons,
        tracks: [
          { name: '희망형 공공 지원사업', state: '검토 가능', tone: 'blue', desc: '공공·민간 생활밀착형 시설(보건소·도서관·경로당·복지시설 등)을 대상으로 한 그린리모델링 사업비 지원. 관할 지자체·창조센터 공고 확인.' },
          { name: '지자체 추가 사업', state: '확인 필요', tone: 'amber', desc: '지자체별 에너지 효율화·노후 공공청사 개선 사업이 있을 수 있습니다.' },
          { name: '민간 소유·임차 건물', state: '민간 트랙 검토', tone: 'violet', desc: '민간 소유주에게 임차 중이거나 민간투자사업 건물이라면 민간 이자지원·컨설팅 트랙을 확인하세요.' }
        ],
        next: ['충족하지 못한 조건(용도·연식·면적·운영 형태) 확인', '건축물대장으로 사실관계 재확인', '관할 지자체·창조센터 지원사업 공고 확인', '에너지 사용량이 많다면 선정 가능성 대비 자료 정리']
      };
    }

    /* 민간 */
    var group = useObj.group; // nonres | house | apt
    var before2016 = num(dg.year, 2026) <= 2015;
    var limit = group === 'nonres' ? '최대 200억원' : (group === 'house' ? '최대 1억원' : '세대당 최대 3,000만원');
    var period = group === 'nonres' ? '거치 3년 이내 · 상환 120개월 이내' : '상환 60개월 이내';
    var rate = vuln ? 5.5 : 4.5;
    var consultingOk = age >= 10 && (group === 'house' || group === 'nonres');
    var priority = (dg.vuln === 'basic' || dg.vuln === 'near' || dg.vuln === 'disabled');

    var tracks = [
      {
        name: '민간건축물 그린리모델링 이자지원 (2026 공고)',
        state: before2016 ? '신청 가능성 있음' : '대상 아님(2016년 이후 사용승인)',
        tone: before2016 ? 'green' : 'gray',
        desc: before2016
          ? '2016년 1월 1일 이전 사용승인 건물로 2026년 공고 대상 범위에 들어갑니다. 성능개선 20%↑ 4.5%, 30%↑ 또는 우대 대상 5.5%. 한도 ' + limit + ' · ' + period + '. 신청은 창조센터 등록 그린리모델링 사업자가 대행합니다.'
          : '2026년 공고 기준 대상은 2016년 1월 1일 이전 사용승인 건물입니다. 연도별 공고가 바뀔 수 있으니 창조센터 공고를 확인하세요.'
      },
      {
        name: '민간 무료 컨설팅 지원사업 (2026 신규)',
        state: consultingOk ? '가능성 있음' : (age < 10 ? '대상 아님(준공 10년 미만)' : '대상 아님(공동주택)'),
        tone: consultingOk ? 'blue' : 'gray',
        desc: consultingOk
          ? '준공 10년 경과 ' + (group === 'house' ? '단독주택' : '비주거 건축물') + ' 대상. 전문가 방문으로 에너지 성능 사전 진단·예상 공사비·절감 효과·개선안을 무료로 받습니다. 모집 기간 공고 확인.'
          : '대상은 준공 10년 경과 단독주택·비주거 건축물입니다. 공동주택은 별도 공고를 확인하세요.'
      },
      {
        name: '우선 지원 대상 (법 제27조 제2항)',
        state: priority ? '조문 명시 대상' : (vuln ? '우대 기준 해당' : '해당 없음'),
        tone: priority ? 'violet' : (vuln ? 'amber' : 'gray'),
        desc: priority
          ? '기초생활수급자·차상위계층·등록 장애인이 소유한 건축물은 법률이 직접 정한 우선 지원 대상입니다.'
          : (vuln ? '고령자·다자녀·신혼부부·국가유공자는 2026년 이자지원 공고에서 5.5% 우대 기준에 해당합니다. 법 제27조 제2항 제4호의 대통령령 대상은 시행령 확인이 필요합니다.'
            : '법 제27조 제2항의 우선 지원(수급자·차상위·등록 장애인 등)에 해당하지 않습니다.')
      },
      {
        name: '지자체 추가 지원',
        state: '확인 필요',
        tone: 'amber',
        desc: '지자체 조례·공고에 따라 추가 보조금·컨설팅이 있을 수 있습니다. 관할 구청·시청 건축과에 확인하세요.'
      }
    ];

    var reasons2 = [];
    reasons2.push({ ok: before2016, txt: '사용승인 연도 ' + dg.year + '년 — 2016년 1월 1일 이전 기준 ' + (before2016 ? '충족' : '미달') });
    reasons2.push({ ok: consultingOk, txt: '준공 후 ' + age + '년 · ' + (group === 'house' ? '단독주택' : (group === 'nonres' ? '비주거' : '공동주택')) + ' — 무료 컨설팅 대상 ' + (consultingOk ? '가능성 있음' : '아님') });
    reasons2.push({ ask: true, txt: '의무화 대상이 아닙니다. 민간은 법 제27조의3의 촉진·지원 대상이고, 신청은 자격을 갖춘 등록 사업자를 통해야 합니다.' });
    reasons2.push({ ask: true, txt: '성능개선 비율 20% 이상 산출, 필수 기술요소 1개 이상, 완료 공사 불가, 공시가 12억 초과 고가주택(은행) 제외 등 요건은 창조센터 공고로 확인하세요.' });

    if (before2016) {
      return {
        cls: 'ok', tag: '민간 지원 트랙 · 의무 아님',
        headline: '민간 이자지원 신청 가능성이 있습니다',
        desc: '민간 건물은 그린리모델링이 의무가 아닙니다. 다만 2016년 1월 1일 이전 사용승인 건물로 2026년 민간 이자지원 공고 대상 범위에 들어갑니다. 예상 지원율 ' + rate.toFixed(1) + '% · 한도 ' + limit + '. 예산 소진 시까지 운영되므로 공고·예산 상황을 먼저 확인하세요.',
        cells: [['지원 성격', '의무 아님 · 지원'], ['예상 이자지원율', rate.toFixed(1) + '%' + (vuln ? ' (우대)' : '')], ['대출 한도', limit]],
        reasons: reasons2, tracks: tracks,
        next: ['건축물대장에서 사용승인일·연면적 확인', '창조센터 등록 그린리모델링 사업자 확인', '절감·지원 시뮬레이터로 공사비·회수기간 가늠', '창조센터 공고에서 접수 기간·예산 확인']
      };
    }
    return {
      cls: 'calm', tag: '민간 · 의무 아님 · 2026년 이자지원 대상 범위 밖',
      headline: '의무는 없고, 2026년 이자지원 대상은 아닙니다',
      desc: '2016년 1월 1일 이후 사용승인 건물은 2026년 민간 이자지원 공고 대상이 아닙니다. 다만 준공 10년이 지났다면 무료 컨설팅 대상이 될 수 있고, 지자체·민간 금융 상품도 확인해 볼 수 있습니다. 연도별 공고가 바뀌므로 창조센터 공고를 확인하세요.',
      cells: [['지원 성격', '의무 아님 · 지원'], ['이자지원', '대상 범위 밖'], ['무료 컨설팅', consultingOk ? '가능성 있음' : '대상 아님']],
      reasons: reasons2, tracks: tracks,
      next: ['창조센터 연도별 공고 확인', '무료 컨설팅 모집 기간 확인', '지자체 추가 지원 확인', '절감 시뮬레이터로 사전 검토']
    };
  }

  function renderDiag() {
    var r = evaluateDiag();
    var box = $('diagResult');
    if (!box) return;
    var reasonsHtml = r.reasons.map(function (x) {
      var cls = x.ask ? 'dot-ask' : (x.ok ? 'dot-ok' : 'dot-no');
      var mark = x.ask ? '?' : (x.ok ? '✓' : '–');
      return '<li><span class="' + cls + '">' + mark + '</span><span>' + esc(x.txt) + '</span></li>';
    }).join('');
    var tracksHtml = r.tracks.map(function (t) {
      return '<div class="law-fact" style="padding:12px 14px;">' +
        '<svg class="lf-ic" aria-hidden="true"><use href="#ic-bank"></use></svg>' +
        '<div style="min-width:0;"><div class="lf-top"><span class="lf-title">' + esc(t.name) + '</span><span class="badge ' + esc(t.tone) + '">' + esc(t.state) + '</span></div>' +
        '<div class="lf-body">' + esc(t.desc) + '</div></div></div>';
    }).join('');
    var nextHtml = r.next.map(function (n, i) {
      return '<li><span class="dot-ok">' + (i + 1) + '</span><span>' + esc(n) + '</span></li>';
    }).join('');

    box.innerHTML =
      '<div class="verdict ' + esc(r.cls) + '">' +
        '<span class="v-tag"><svg class="ico ico-sm" aria-hidden="true"><use href="#ic-check"></use></svg>' + esc(r.tag) + '</span>' +
        '<h3>' + esc(r.headline) + '</h3>' +
        '<p>' + esc(r.desc) + '</p>' +
        '<div class="v-grid">' + r.cells.map(function (c) {
          return '<div class="v-cell"><div class="k">' + esc(c[0]) + '</div><div class="v">' + esc(c[1]) + '</div></div>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-list"></use></svg>판단 사유</h3><ul class="reasons">' + reasonsHtml + '</ul></div>' +
      '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-bank"></use></svg>지원 트랙</h3><div class="stack">' + tracksHtml + '</div></div>' +
      '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-arrow"></use></svg>다음 행동</h3><ul class="reasons">' + nextHtml + '</ul>' +
      '<p class="hint" style="margin-top:10px;">결과는 참고용 판단이며, 최종 자격은 국토교통부·그린리모델링 창조센터·관할 지자체 공고로 확인하세요.</p></div>';
  }

  /* ============================================================
     시뮬레이터
     ============================================================ */
  var ENERGY_DEFAULT = { nonres: 15000, house: 8500, apt: 8000 }; // 원/㎡·년 가정
  var ENERGY_PRICE_EQ = 160; // 원/kWh-eq 가정
  var CO2_FACTOR = 0.46; // kgCO2/kWh 가정

  function syncSimForm() {
    var s = state.sim;
    if ($('simKind')) $('simKind').value = s.kind;
    if ($('simArea')) $('simArea').value = s.area;
    if ($('simEnergy')) $('simEnergy').value = s.energy;
    if ($('simEnergyMult')) $('simEnergyMult').value = s.energyMult;
    if ($('simEnergyMultVal')) $('simEnergyMultVal').textContent = s.energyMult + '%';
    if ($('simCostMult')) $('simCostMult').value = s.costMult;
    if ($('simCostMultVal')) $('simCostMultVal').textContent = s.costMult + '%';
    if ($('simLoan')) $('simLoan').value = s.loan;
    if ($('simLoanVal')) $('simLoanVal').textContent = s.loan + '%';
    if ($('simRate')) $('simRate').value = s.rate;
    if ($('simRateVal')) $('simRateVal').textContent = num(s.rate, 5).toFixed(1) + '%';
    if ($('simRent')) $('simRent').value = s.rent;
    if ($('simRentUp')) $('simRentUp').value = s.rentUp;
    if ($('simRentUpVal')) $('simRentUpVal').textContent = num(s.rentUp, 4).toFixed(1) + '%';
    qsa('#segSupport button').forEach(function (b) { b.classList.toggle('on', num(b.getAttribute('data-val'), 0) === num(s.support, 4.5)); });
    qsa('#measureList .check-item').forEach(function (l) {
      var on = s.measures.indexOf(l.getAttribute('data-m')) !== -1;
      l.classList.toggle('on', on);
      l.querySelector('input').checked = on;
    });
    if ($('simMeasureCount')) $('simMeasureCount').textContent = s.measures.length + '개';
    var hint = $('simEnergyHint');
    if (hint) {
      var base = ENERGY_DEFAULT[s.kind] || ENERGY_DEFAULT.nonres;
      hint.textContent = '기본 가정: ' + (s.kind === 'nonres' ? '비주거' : (s.kind === 'house' ? '단독·다가구' : '공동주택')) + ' ' + base.toLocaleString('ko-KR') + '원/㎡·년 × ' + num(s.area, 0).toLocaleString('ko-KR') + '㎡ = ' + Math.round(base * num(s.area, 0)).toLocaleString('ko-KR') + '원';
    }
  }

  function fillMeasureList() {
    var box = $('measureList');
    if (!box) return;
    box.innerHTML = D.measures.map(function (m) {
      return '<label class="check-item" data-m="' + esc(m.id) + '">' +
        '<input type="checkbox" value="' + esc(m.id) + '">' +
        '<span class="ci-body"><span class="ci-title"><svg class="ico ico-sm" aria-hidden="true"><use href="#' + esc(m.icon) + '"></use></svg> ' + esc(m.label) + '</span>' +
        '<span class="ci-sub">' + esc(m.cost.toLocaleString('ko-KR')) + '원/㎡ · 절감 기여 ' + (m.save * 100).toFixed(1) + '% · ' + esc(m.note) + '</span></span></label>';
    }).join('');
  }

  function computeSim() {
    var s = state.sim;
    var area = Math.max(1, num(s.area, 800));
    var energyBase = Math.max(0, num(s.energy, 0));
    var energyCost = energyBase * (num(s.energyMult, 100) / 100);
    var costMult = num(s.costMult, 100) / 100;

    var selected = D.measures.filter(function (m) { return s.measures.indexOf(m.id) !== -1; });
    var cost = 0, remain = 1, rows = [];
    selected.forEach(function (m) {
      var c = m.cost * area * costMult;
      cost += c;
      remain *= (1 - m.save * 0.85); // 중복 보정 0.85
      rows.push({ m: m, cost: c, save: m.save });
    });
    var saveRate = clamp(1 - remain, 0, 0.6);
    var annualSave = energyCost * saveRate;
    var payback = annualSave > 0 ? cost / annualSave : Infinity;
    var loanAmt = cost * (num(s.loan, 0) / 100);
    var supportRate = num(s.support, 4.5);
    var contractRate = num(s.rate, 5);
    var interestSupport = loanAmt * supportRate / 100;
    var ownRate = Math.max(0, contractRate - supportRate);
    var ownInterest = loanAmt * ownRate / 100;
    var cum10 = annualSave * 10 + interestSupport * 10 - cost;
    var cum10NoSupport = annualSave * 10 - cost;
    var kwhSaved = annualSave / ENERGY_PRICE_EQ;
    var co2Ton = kwhSaved * CO2_FACTOR / 1000;
    var rent = Math.max(0, num(s.rent, 0));
    var valueAdd = rent > 0 ? rent * (num(s.rentUp, 4) / 100) / 0.055 : 0;
    return {
      area: area, energyCost: energyCost, selected: selected, rows: rows, cost: cost,
      costLow: cost * 0.8, costHigh: cost * 1.35, saveRate: saveRate, annualSave: annualSave,
      payback: payback, loanAmt: loanAmt, supportRate: supportRate, contractRate: contractRate,
      interestSupport: interestSupport, ownRate: ownRate, ownInterest: ownInterest,
      cum10: cum10, cum10NoSupport: cum10NoSupport, co2Ton: co2Ton, valueAdd: valueAdd, rent: rent
    };
  }

  function renderSim() {
    var r = computeSim();
    var box = $('simResult');
    if (!box) return;
    if (!r.selected.length) {
      box.innerHTML = '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-calc"></use></svg>아직 선택한 공사 항목이 없습니다</h3>' +
        '<p class="hint">왼쪽에서 할 공사 항목을 하나 이상 체크해 주세요. 항목별 단가·절감률은 참고 기본값(가정)입니다.</p></div>';
      return;
    }
    var totalRowCost = r.rows.reduce(function (a, x) { return a + x.cost; }, 0) || 1;
    var barsHtml = r.rows.map(function (x) {
      var share = x.cost / totalRowCost * 100;
      var savingOfTotal = r.saveRate > 0 ? x.save / r.selected.reduce(function (a, y) { return a + y.save; }, 0) * 100 : 0;
      return '<div class="bar-row"><span>' + esc(x.m.label) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + share.toFixed(1) + '%"></span></span><span class="bv">' + fmtWon(x.cost) + '</span></div>';
    }).join('');

    var paybackTxt = isFinite(r.payback) ? (r.payback).toFixed(1) + '년' : '—';
    var headline = '선택한 ' + r.selected.length + '개 항목 기준, 예상 절감률 ' + fmtPct(r.saveRate) + ' · 단순 회수기간 ' + paybackTxt;

    var cells = [
      { k: '예상 공사비 (범위)', v: fmtWon(r.costLow) + ' ~ ' + fmtWon(r.costHigh), s: '중앙값 ' + fmtWon(r.cost) + ' · 참고 추정', cls: '' },
      { k: '예상 절감률', v: fmtPct(r.saveRate), s: '중복 보정 0.85 적용 · 최대 60%', cls: 'blue' },
      { k: '연간 에너지 절감액', v: fmtWon(r.annualSave), s: '연간 에너지 비용 ' + fmtWon(r.energyCost) + ' 기준', cls: '' },
      { k: '단순 회수기간', v: paybackTxt, s: '공사비 중앙값 ÷ 연간 절감액', cls: 'amber' },
      { k: '연 이자지원 (가정)', v: r.supportRate > 0 ? fmtWon(r.interestSupport) : '—', s: r.supportRate > 0 ? ('대출 ' + fmtWon(r.loanAmt) + ' × ' + r.supportRate.toFixed(1) + '% · 자부담 이자 ' + fmtWon(r.ownInterest) + '/년') : '지원 없음 선택', cls: 'violet' },
      { k: '10년 누적 순효과', v: fmtWon(r.cum10), s: '절감 10년 + 이자지원 10년 − 공사비 (할인 없음)', cls: r.cum10 >= 0 ? '' : 'coral' },
      { k: '연간 CO₂ 감축 (가정)', v: r.co2Ton.toFixed(1) + ' tCO₂', s: '에너지 단가 160원/kWh-eq · 0.46 kgCO₂/kWh 가정', cls: 'blue' },
      { k: '지원 없이 10년 순효과', v: fmtWon(r.cum10NoSupport), s: '이자지원 미반영', cls: '' }
    ];
    if (r.rent > 0) {
      cells.push({ k: '자산가치 상승 추정', v: fmtWon(r.valueAdd), s: '연 임대료 ' + fmtWon(r.rent) + ' × ' + num(state.sim.rentUp, 4).toFixed(1) + '% ÷ 5.5% (가정)', cls: 'violet' });
    }

    var kindLabel = state.sim.kind === 'nonres' ? '비주거' : (state.sim.kind === 'house' ? '단독·다가구' : '공동주택');
    var tip = (isFinite(r.payback) && r.payback > 15) ? '<div class="note-box blue"><b>회수기간이 길게 나왔다면</b> — 에너지 절감액만으로 계산한 단순 회수기간입니다. 실제로는 보조금·이자지원, 임대료·자산가치 상승, 설비 수명 연장과 고장 감소, 쾌적한 실내환경(재실환경)까지 함께 보고 판단하세요. 항목을 줄이거나 LED·기밀 보강처럼 투자비가 낮은 항목부터 시작하는 것도 방법입니다.</div>' : '';
    box.innerHTML =
      '<div class="verdict ok">' +
        '<span class="v-tag"><svg class="ico ico-sm" aria-hidden="true"><use href="#ic-calc"></use></svg>' + kindLabel + ' · 연면적 ' + r.area.toLocaleString('ko-KR') + '㎡ · ' + r.selected.length + '개 항목</span>' +
        '<h3>' + esc(headline) + '</h3>' +
        '<p>아래 수치는 입력값과 화면에 표시된 <b>참고 기본값(가정)</b>으로 계산한 추정치입니다. 실제 공사비·절감률은 현장 진단·견적·에너지 시뮬레이션에 따라 달라집니다.</p>' +
        '<div class="v-grid">' + cells.slice(0, 3).map(function (c) { return '<div class="v-cell"><div class="k">' + esc(c.k) + '</div><div class="v">' + esc(c.v) + '</div></div>'; }).join('') + '</div>' +
      '</div>' +
      '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-chart"></use></svg>핵심 지표</h3>' +
        '<div class="res-grid">' + cells.map(function (c) {
          return '<div class="res ' + c.cls + '"><div class="r-k">' + esc(c.k) + '</div><div class="r-v">' + esc(c.v) + '</div><div class="r-s">' + esc(c.s) + '</div></div>';
        }).join('') + '</div></div>' +
      '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-coins"></use></svg>항목별 공사비 구성 (총 ' + fmtWon(r.cost) + ')</h3>' + barsHtml +
        '<p class="hint" style="margin-top:8px;">막대는 항목별 공사비 비중입니다. 절감률은 항목별 기여를 0.85 중복 보정으로 합산합니다(예: 단열+창호를 함께 하면 일부 효과가 겹침).</p></div>' +
      '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-bank"></use></svg>지원·이자 가정</h3>' +
        '<div class="table-wrap"><table style="min-width:420px;"><tbody>' +
          '<tr><th>가정 약정금리</th><td>' + r.contractRate.toFixed(1) + '%</td></tr>' +
          '<tr><th>이자지원율</th><td>' + (r.supportRate > 0 ? r.supportRate.toFixed(1) + '%' : '없음') + '</td></tr>' +
          '<tr><th>대출 가정액 (공사비의 ' + state.sim.loan + '%)</th><td>' + fmtWon(r.loanAmt) + '</td></tr>' +
          '<tr><th>연 이자지원 추정</th><td>' + (r.supportRate > 0 ? fmtWon(r.interestSupport) : '—') + '</td></tr>' +
          '<tr><th>건축주 자부담 이자 (연)</th><td>' + (r.supportRate > 0 ? fmtWon(r.ownInterest) + ' (' + r.ownRate.toFixed(1) + '%)' : fmtWon(r.loanAmt * r.contractRate / 100) + ' (' + r.contractRate.toFixed(1) + '%)') + '</td></tr>' +
        '</tbody></table></div>' +
        '<p class="hint" style="margin-top:8px;">이자지원은 <b>대출 이자의 일부를 지원</b>하는 제도로 현금 수익이 아닙니다. 실제 지원율·한도·대출 가능 여부는 창조센터·금융기관 심사에 따릅니다.</p></div>' +
      tip +
      '<div class="note-box amber"><b>가정 요약</b> — 공사비 단가는 항목별 ㎡당 참고 기본값(외벽·지붕 단열 42,000원/㎡ 등) × 공사비 배수, 범위는 ×0.8~×1.35입니다. 절감률은 항목별 기여(단열 12%·창호 10%·냉난방 11% 등)를 0.85 중복 보정으로 합산(최대 60%)합니다. 연간 에너지 비용은 입력값 × 에너지 단가 배수, 절감액 = 연간 비용 × 절감률입니다. CO₂는 160원/kWh-eq·0.46 kgCO₂/kWh 가정입니다. 10년 누적은 할인을 적용하지 않은 단순 합계입니다.</div>';
  }

  /* ============================================================
     체크리스트 · D-90 · 리포트
     ============================================================ */
  function clKey(track, si, ii) { return track + ':' + si + ':' + ii; }

  function renderChecklist() {
    var track = state.docs.track;
    var cl = D.checklists[track] || D.checklists.public;
    var total = 0, done = 0;
    var bodyHtml = cl.stages.map(function (st, si) {
      var items = st.items.map(function (it, ii) {
        var k = clKey(track, si, ii);
        var on = !!state.docs.checks[k];
        total++; if (on) done++;
        return '<label class="cl-item' + (on ? ' done' : '') + '" data-key="' + esc(k) + '"><input type="checkbox"' + (on ? ' checked' : '') + '><span>' + esc(it) + '</span></label>';
      }).join('');
      var stDone = st.items.filter(function (it, ii) { return state.docs.checks[clKey(track, si, ii)]; }).length;
      return '<div class="cl-stage"><div class="cl-head"><svg class="ico ico-sm" aria-hidden="true"><use href="#ic-list"></use></svg>' + esc(st.name) + '<span class="cl-count">' + stDone + ' / ' + st.items.length + '</span></div><div class="cl-items">' + items + '</div></div>';
    }).join('');
    if ($('clTitle')) $('clTitle').textContent = cl.title;
    if ($('clDesc')) $('clDesc').textContent = cl.desc;
    if ($('clBody')) $('clBody').innerHTML = bodyHtml;
    if ($('clTotal')) $('clTotal').textContent = done + ' / ' + total;
    if ($('clBar')) $('clBar').style.width = (total ? (done / total * 100) : 0).toFixed(0) + '%';
    qsa('#segTrack button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-val') === track); });
    qsa('#clBody .cl-item input').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var key = cb.closest('.cl-item').getAttribute('data-key');
        if (cb.checked) state.docs.checks[key] = true; else delete state.docs.checks[key];
        save(); renderChecklist();
        if (cb.checked) toast('체크 저장됨');
      });
    });
  }

  function renderD90() {
    var tl = $('d90Timeline');
    var today = todayMidnight();
    if ($('todayLabel')) $('todayLabel').textContent = fmtDateKo(new Date());
    if (!tl) return;
    var currentSet = false;
    tl.innerHTML = D.milestones.map(function (m) {
      var d = addDays(EFFECTIVE, m.offset);
      var cls = '';
      if (d < today) cls = 'done';
      else if (!currentSet) { cls = 'current'; currentSet = true; }
      else cls = 'future';
      var rel = m.offset === 0 ? 'D-DAY' : ('D' + (m.offset > 0 ? '+' : '') + m.offset);
      return '<div class="tl-item ' + cls + '"><span class="tl-dot"></span>' +
        '<div class="tl-date">' + fmtDate(d) + ' · ' + rel + (cls === 'current' ? ' · 지금' : '') + '</div>' +
        '<div class="tl-title">' + esc(m.title) + '</div>' +
        '<div class="tl-desc">' + esc(m.desc) + '</div></div>';
    }).join('');
  }

  function buildReportText() {
    var dg = evaluateDiag();
    var sim = computeSim();
    var track = state.docs.track;
    var cl = D.checklists[track] || D.checklists.public;
    var total = 0, done = 0;
    var clLines = [];
    cl.stages.forEach(function (st, si) {
      clLines.push('  [' + st.name + ']');
      st.items.forEach(function (it, ii) {
        var on = !!state.docs.checks[clKey(track, si, ii)];
        total++; if (on) done++;
        clLines.push('   ' + (on ? '☑' : '☐') + ' ' + it);
      });
    });
    var now = new Date();
    var dgState = state.diag;
    var useObj = D.uses.filter(function (u) { return u.id === dgState.use; })[0] || D.uses[0];
    var r = state.report;
    var bldg = maskBuilding(r.bldg) || '(미입력)';
    var owner = maskPersonName(r.owner) || '(미입력)';
    var contact = maskText(r.contact) || '(미입력)';
    var memo = maskText(r.memo);
    var kindLabel = state.sim.kind === 'nonres' ? '비주거' : (state.sim.kind === 'house' ? '단독·다가구' : '공동주택');
    var measureNames = sim.selected.map(function (x) { return x.label; }).join(', ') || '(선택 없음)';
    var paybackTxt = isFinite(sim.payback) ? sim.payback.toFixed(1) + '년' : '—';
    var today = todayMidnight();
    var nextMs = null;
    for (var i = 0; i < D.milestones.length; i++) {
      var md = addDays(EFFECTIVE, D.milestones[i].offset);
      if (md >= today) { nextMs = { d: md, m: D.milestones[i] }; break; }
    }
    var L = [];
    L.push('그린리모델링 1번지 — 건물 에너지 진단 리포트 (초안)');
    L.push('작성일: ' + fmtDate(now) + ' · 시행일 2027-03-09 기준');
    L.push('※ 이 문서는 참고용 초안이며 공식 문서가 아닙니다. 실제 자격·금액·공사비는 국토교통부·그린리모델링 창조센터·관할 지자체 공고와 공인 전문가로 확인하세요.');
    L.push('');
    L.push('[1] 건물 개요');
    L.push('  · 건물명: ' + bldg);
    L.push('  · 소유자·담당자: ' + owner);
    L.push('  · 연락처: ' + contact);
    L.push('  · 건물 구분: ' + (dgState.owner === 'public' ? '공공건축물' : '민간 건물') + ' / 주 용도: ' + useObj.label);
    L.push('  · 준공(사용승인) 연도: ' + dgState.year + '년 (준공 후 약 ' + Math.max(0, 2026 - num(dgState.year, 2026)) + '년)');
    L.push('  · 연면적: ' + num(dgState.area, 0).toLocaleString('ko-KR') + '㎡');
    if (dgState.owner === 'public') {
      L.push('  · 소유·관리 형태: ' + (dgState.publicSub === 'direct' ? '지자체·공공기관 직접 운영' : (dgState.publicSub === 'rented' ? '민간 소유주에게 임차' : '민간투자사업(BTL 등)')));
      L.push('  · 의무 제외 사유 선택: ' + (dgState.excl.length ? dgState.excl.join(', ') : '없음'));
    } else {
      var vObj = D.vulnerable.filter(function (x) { return x.id === dgState.vuln; })[0];
      L.push('  · 우대 대상: ' + (vObj ? vObj.label : '해당 없음'));
    }
    L.push('');
    L.push('[2] 자가진단 결과');
    L.push('  · 판정: ' + dg.tag);
    L.push('  · 요약: ' + dg.headline);
    L.push('  · 안내: ' + dg.desc);
    dg.reasons.forEach(function (x) { L.push('   - ' + (x.ask ? '?' : (x.ok ? '✓' : '–')) + ' ' + x.txt); });
    L.push('');
    L.push('[3] 에너지 절감·지원 시뮬레이션 요약 (참고 기본값 가정)');
    L.push('  · 건물 유형: ' + kindLabel + ' · 연면적 ' + sim.area.toLocaleString('ko-KR') + '㎡');
    L.push('  · 연간 에너지 비용(가정 반영): ' + fmtWon(sim.energyCost));
    L.push('  · 선택 공사 항목: ' + measureNames);
    L.push('  · 예상 공사비 범위: ' + fmtWon(sim.costLow) + ' ~ ' + fmtWon(sim.costHigh) + ' (중앙값 ' + fmtWon(sim.cost) + ')');
    L.push('  · 예상 절감률: ' + fmtPct(sim.saveRate) + ' · 연간 절감액: ' + fmtWon(sim.annualSave));
    L.push('  · 단순 회수기간: ' + paybackTxt);
    L.push('  · 대출 가정 ' + fmtWon(sim.loanAmt) + ' · 이자지원율 ' + (sim.supportRate > 0 ? sim.supportRate.toFixed(1) + '%' : '없음') + ' · 연 이자지원 ' + (sim.supportRate > 0 ? fmtWon(sim.interestSupport) : '—'));
    L.push('  · 10년 누적 순효과(할인 없음): ' + fmtWon(sim.cum10) + ' · 연간 CO₂ 감축(가정): ' + sim.co2Ton.toFixed(1) + ' tCO₂');
    if (sim.rent > 0) L.push('  · 자산가치 상승 추정(가정): ' + fmtWon(sim.valueAdd));
    L.push('  ※ 공사비 단가·절감률·에너지 단가·이자율·임대료 상승률은 모두 참고 가정이며 실제 결과를 보장하지 않습니다.');
    L.push('');
    L.push('[4] 준비 체크리스트 — ' + cl.title + ' (' + done + ' / ' + total + ', ' + (total ? Math.round(done / total * 100) : 0) + '%)');
    L.push.apply(L, clLines);
    L.push('');
    L.push('[5] 시행일(2027-03-09) 기준 다음 일정');
    if (nextMs) L.push('  · ' + fmtDate(nextMs.d) + ' — ' + nextMs.m.title + ' : ' + nextMs.m.desc);
    L.push('  · 시행 후: 매년 5월까지 관보 공고 → 12월 31일까지 추진계획 제출 → 이듬해 3월 31일까지 승인 (시행규칙 입법예고안 기준)');
    L.push('');
    if (memo) { L.push('[6] 메모 (자동 마스킹)'); L.push('  ' + memo); L.push(''); }
    L.push('[확인 필요]');
    D.pendingChecks.forEach(function (p) { L.push('  - ' + p); });
    L.push('');
    L.push('출처: 국가법령정보센터 「녹색건축물 조성 지원법」(법률 제21897호), 법제처·국민참여입법센터 입법예고, 국토교통부 정책브리핑, 이투데이, 기계설비신문, 연합뉴스, 에너지데일리 등 (2026-12-25 확인).');
    L.push('그린리모델링 1번지 (Green Remodeling 1st) v1.0 — 정성껏 만든 무료 안내 도구 · 공식 승인·결정·대행 아님');
    return L.join('\n');
  }

  function buildReport() {
    var text = buildReportText();
    var box = $('reportBox'); if (box) box.value = text;
    var ps = $('printSheet');
    if (ps) {
      ps.innerHTML = '<h1>그린리모델링 1번지 — 건물 에너지 진단 리포트 (초안)</h1><pre>' + esc(text) + '</pre>' +
        '<div class="foot">본 리포트는 참고용 초안이며 공식 문서가 아닙니다. 실제 자격·금액·공사비는 국토교통부·그린리모델링 창조센터·관할 지자체 공고와 공인 전문가로 확인하세요.</div>';
    }
    return text;
  }

  /* ============================================================
     수익 설계
     ============================================================ */
  function syncBizForm() {
    var b = state.biz;
    if ($('bzA')) $('bzA').value = b.a;
    if ($('bzAN')) $('bzAN').value = b.aN;
    if ($('bzANVal')) $('bzANVal').textContent = '월 ' + b.aN + '건';
    if ($('bzB')) $('bzB').value = b.b;
    if ($('bzBN')) $('bzBN').value = b.bN;
    if ($('bzBNVal')) $('bzBNVal').textContent = '월 ' + b.bN + '건';
    if ($('bzC')) $('bzC').value = b.c;
    if ($('bzCN')) $('bzCN').value = b.cN;
    if ($('bzCNVal')) $('bzCNVal').textContent = '월 ' + b.cN + '건';
    if ($('bzFix')) $('bzFix').value = b.fix;
    if ($('bzVar')) $('bzVar').value = b.varPct;
    if ($('bzVarVal')) $('bzVarVal').textContent = b.varPct + '%';
  }

  function computeBiz() {
    var b = state.biz;
    var revA = num(b.a, 0) * num(b.aN, 0);
    var revB = num(b.b, 0) * num(b.bN, 0);
    var revC = num(b.c, 0) * num(b.cN, 0);
    var revenue = revA + revB + revC;
    var varCost = revenue * num(b.varPct, 0) / 100;
    var fixed = num(b.fix, 0);
    var net = revenue - varCost - fixed;
    var margin = 1 - num(b.varPct, 0) / 100;
    var bep = margin > 0 ? fixed / margin : Infinity;
    function netAt(scale) { var r = revenue * scale; return r - r * num(b.varPct, 0) / 100 - fixed; }
    return { revA: revA, revB: revB, revC: revC, revenue: revenue, varCost: varCost, fixed: fixed, net: net, margin: margin, bep: bep, netDown: netAt(0.8), netUp: netAt(1.2) };
  }

  function renderBiz() {
    var r = computeBiz();
    var box = $('bizResult');
    if (!box) return;
    var rows = [['① 기초 진단 리포트', r.revA, '#10b981'], ['② 전문업체 연결 수수료', r.revB, '#0ea5e9'], ['③ 밸류업 컨설팅', r.revC, '#f59e0b']];
    var maxV = Math.max(r.revA, r.revB, r.revC, 1);
    var bars = rows.map(function (x) {
      return '<div class="bar-row"><span>' + esc(x[0]) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + (x[1] / maxV * 100).toFixed(1) + '%; background:linear-gradient(90deg,' + x[2] + ', #7dd3fc)"></span></span><span class="bv">' + fmtMan(x[1]) + '</span></div>';
    }).join('');
    box.innerHTML =
      '<div class="verdict ' + (r.net >= 0 ? 'ok' : 'warn') + '">' +
        '<span class="v-tag"><svg class="ico ico-sm" aria-hidden="true"><use href="#ic-coins"></use></svg>월 수익 시나리오 (가정·추정)</span>' +
        '<h3>월 매출 ' + fmtMan(r.revenue) + ' · 월 순이익 ' + fmtMan(r.net) + '</h3>' +
        '<p>연간 순이익 ' + fmtMan(r.net * 12) + ' (가정). 단가·건수·고정비를 바꾸면 즉시 다시 계산됩니다. 수익을 보장하지 않습니다.</p>' +
        '<div class="v-grid">' +
          '<div class="v-cell"><div class="k">월 매출</div><div class="v">' + fmtMan(r.revenue) + '</div></div>' +
          '<div class="v-cell"><div class="k">월 순이익</div><div class="v">' + fmtMan(r.net) + '</div></div>' +
          '<div class="v-cell"><div class="k">연간 순이익</div><div class="v">' + fmtMan(r.net * 12) + '</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-chart"></use></svg>상품별 월 매출</h3>' + bars + '</div>' +
      '<div class="card"><h3><svg class="ico" aria-hidden="true"><use href="#ic-scale"></use></svg>손익분기·민감도</h3>' +
        '<div class="res-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">' +
          '<div class="res"><div class="r-k">손익분기 월 매출</div><div class="r-v">' + (isFinite(r.bep) ? fmtMan(r.bep) : '—') + '</div><div class="r-s">고정비 ÷ (1 − 변동비율)</div></div>' +
          '<div class="res blue"><div class="r-k">건수 −20% 시 월 순이익</div><div class="r-v">' + fmtMan(r.netDown) + '</div><div class="r-s">전 상품 건수 80%</div></div>' +
          '<div class="res violet"><div class="r-k">건수 +20% 시 월 순이익</div><div class="r-v">' + fmtMan(r.netUp) + '</div><div class="r-s">전 상품 건수 120%</div></div>' +
        '</div>' +
        '<p class="hint" style="margin-top:8px;">월 변동비 ' + fmtMan(r.varCost) + ' · 월 고정비 ' + fmtMan(r.fixed) + ' 반영. 세금·4대보험·사업자 등록 비용 등은 별도입니다.</p></div>';
  }

  /* ============================================================
     벤치마크
     ============================================================ */
  function renderBench() {
    var c = $('bmCards');
    if (c) {
      c.innerHTML = D.benchmarks.map(function (b) {
        return '<div class="bm-card"><div class="bm-top"><svg class="bm-ico" aria-hidden="true"><use href="#' + esc(b.icon) + '"></use></svg>' +
          '<div><div class="bm-region">' + esc(b.region) + '</div><div class="bm-name">' + esc(b.name) + '</div></div></div>' +
          '<ul>' + b.strengths.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
          '<div class="bm-limit"><b>한계</b> · ' + esc(b.limit) + '</div>' +
          '<div class="bm-take"><b>반영</b> · ' + esc(b.takeaway) + '</div></div>';
      }).join('');
    }
    var m = $('mergedCards');
    if (m) {
      m.innerHTML = D.mergedStrengths.map(function (s) {
        return '<div class="card" style="padding:15px;"><svg class="ico" style="width:34px;height:34px;" aria-hidden="true"><use href="#' + esc(s.icon) + '"></use></svg>' +
          '<h3 style="margin-top:8px; font-size:.96rem;">' + esc(s.title) + '</h3><p class="hint">' + esc(s.desc) + '</p></div>';
      }).join('');
    }
    var t = $('bmTable');
    if (t) {
      t.innerHTML = D.benchmarks.map(function (b, i) {
        return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(b.name) + '</b><br><span class="hint">' + esc(b.region) + '</span></td>' +
          '<td>' + esc(b.strengths[0]) + '</td><td>' + esc(b.limit) + '</td><td>' + esc(b.takeaway) + '</td></tr>';
      }).join('');
    }
  }

  /* ============================================================
     이벤트 연결
     ============================================================ */
  function bindEvents() {
    qsa('.tab-btn').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
    });
    qsa('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-go')); });
    });
    qsa('.fs-toggle button').forEach(function (b) {
      b.addEventListener('click', function () { state.fs = num(b.getAttribute('data-fs'), 0); save(); applyFontSize(); });
    });

    /* 자가진단 */
    qsa('#segOwner button').forEach(function (b) {
      b.addEventListener('click', function () { state.diag.owner = b.getAttribute('data-val'); save(); syncDiagForm(); renderDiag(); });
    });
    qsa('#segPublicSub button').forEach(function (b) {
      b.addEventListener('click', function () { state.diag.publicSub = b.getAttribute('data-val'); save(); syncDiagForm(); renderDiag(); });
    });
    if ($('diagUse')) $('diagUse').addEventListener('change', function () { state.diag.use = this.value; save(); renderDiag(); });
    if ($('diagYear')) $('diagYear').addEventListener('input', function () { state.diag.year = clamp(num(this.value, 2005), 1900, 2027); save(); if ($('diagAge')) $('diagAge').textContent = '준공 후 약 ' + Math.max(0, 2026 - state.diag.year) + '년 (2026년 기준)'; renderDiag(); });
    if ($('diagArea')) $('diagArea').addEventListener('input', function () { state.diag.area = clamp(num(this.value, 0), 1, 500000); save(); renderDiag(); });
    if ($('diagVuln')) $('diagVuln').addEventListener('change', function () { state.diag.vuln = this.value; save(); renderDiag(); });
    qsa('#exclList input').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var v = cb.value, arr = state.diag.excl;
        if (cb.checked) { if (arr.indexOf(v) === -1) arr.push(v); }
        else { state.diag.excl = arr.filter(function (x) { return x !== v; }); }
        save(); syncDiagForm(); renderDiag();
      });
    });

    /* 시뮬레이터 */
    if ($('simKind')) $('simKind').addEventListener('change', function () {
      state.sim.kind = this.value; save(); syncSimForm(); renderSim();
    });
    if ($('simArea')) $('simArea').addEventListener('input', function () { state.sim.area = clamp(num(this.value, 0), 20, 200000); save(); syncSimForm(); renderSim(); });
    if ($('simEnergy')) $('simEnergy').addEventListener('input', function () { state.sim.energy = clamp(num(this.value, 0), 0, 1000000000); save(); renderSim(); });
    if ($('simEnergyMult')) $('simEnergyMult').addEventListener('input', function () { state.sim.energyMult = num(this.value, 100); save(); syncSimForm(); renderSim(); });
    if ($('simCostMult')) $('simCostMult').addEventListener('input', function () { state.sim.costMult = num(this.value, 100); save(); syncSimForm(); renderSim(); });
    if ($('simLoan')) $('simLoan').addEventListener('input', function () { state.sim.loan = num(this.value, 80); save(); syncSimForm(); renderSim(); });
    if ($('simRate')) $('simRate').addEventListener('input', function () { state.sim.rate = num(this.value, 5); save(); syncSimForm(); renderSim(); });
    if ($('simRent')) $('simRent').addEventListener('input', function () { state.sim.rent = Math.max(0, num(this.value, 0)); save(); renderSim(); });
    if ($('simRentUp')) $('simRentUp').addEventListener('input', function () { state.sim.rentUp = num(this.value, 4); save(); syncSimForm(); renderSim(); });
    qsa('#segSupport button').forEach(function (b) {
      b.addEventListener('click', function () { state.sim.support = num(b.getAttribute('data-val'), 4.5); save(); syncSimForm(); renderSim(); });
    });
    qsa('#measureList .check-item').forEach(function (l) {
      l.querySelector('input').addEventListener('change', function () {
        var id = l.getAttribute('data-m'), arr = state.sim.measures, i = arr.indexOf(id);
        if (this.checked) { if (i === -1) arr.push(id); }
        else if (i !== -1) { arr.splice(i, 1); }
        save(); syncSimForm(); renderSim();
      });
    });
    if ($('simAllBtn')) $('simAllBtn').addEventListener('click', function () {
      state.sim.measures = D.measures.map(function (m) { return m.id; });
      save(); syncSimForm(); renderSim();
    });
    if ($('simResetBtn')) $('simResetBtn').addEventListener('click', function () {
      state.sim = { kind: 'nonres', area: 800, energy: 12000000, energyMult: 100, costMult: 100, measures: ['insulation', 'window', 'led', 'hvac'], loan: 80, rate: 5.0, support: 4.5, rent: 0, rentUp: 4 };
      save(); syncSimForm(); renderSim(); toast('시뮬레이터를 기본값으로 되돌렸습니다');
    });

    /* 체크리스트 */
    qsa('#segTrack button').forEach(function (b) {
      b.addEventListener('click', function () { state.docs.track = b.getAttribute('data-val'); save(); renderChecklist(); });
    });

    /* 리포트 */
    ['repBldg', 'repOwner', 'repContact', 'repMemo'].forEach(function (id, i) {
      var el = $(id); if (!el) return;
      var key = ['bldg', 'owner', 'contact', 'memo'][i];
      el.value = state.report[key] || '';
      el.addEventListener('input', function () { state.report[key] = el.value; save(); });
    });
    if ($('repBuildBtn')) $('repBuildBtn').addEventListener('click', function () {
      var t = buildReport();
      $('reportBox').value = t;
      toast('리포트 초안을 만들었습니다 (개인정보 마스킹 완료)');
    });
    if ($('repPrintBtn')) $('repPrintBtn').addEventListener('click', function () {
      if (!$('reportBox').value) buildReport(); else $('printSheet').innerHTML = '<h1>그린리모델링 1번지 — 건물 에너지 진단 리포트 (초안)</h1><pre>' + esc($('reportBox').value) + '</pre><div class="foot">본 리포트는 참고용 초안이며 공식 문서가 아닙니다. 실제 자격·금액·공사비는 국토교통부·그린리모델링 창조센터·관할 지자체 공고와 공인 전문가로 확인하세요.</div>';
      window.print();
    });
    if ($('repCopyBtn')) $('repCopyBtn').addEventListener('click', function () {
      var t = $('reportBox').value || buildReport();
      $('reportBox').value = t;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { toast('리포트 초안을 복사했습니다'); }, function () { fallbackCopy($('reportBox')); });
      } else { fallbackCopy($('reportBox')); }
    });
    if ($('repDownBtn')) $('repDownBtn').addEventListener('click', function () {
      var t = $('reportBox').value || buildReport();
      $('reportBox').value = t;
      var blob = new Blob([t], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '그린리모델링_진단리포트_초안_' + fmtDate(new Date()).replace(/-/g, '') + '.txt';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('.txt 파일로 저장했습니다');
    });

    /* 수익 설계 */
    var bizBind = [
      ['bzA', 'a', 'num'], ['bzAN', 'aN', 'range'], ['bzB', 'b', 'num'], ['bzBN', 'bN', 'range'],
      ['bzC', 'c', 'num'], ['bzCN', 'cN', 'range'], ['bzFix', 'fix', 'num'], ['bzVar', 'varPct', 'range']
    ];
    bizBind.forEach(function (x) {
      var el = $(x[0]); if (!el) return;
      el.addEventListener('input', function () {
        state.biz[x[1]] = x[2] === 'range' ? num(this.value, 0) : Math.max(0, num(this.value, 0));
        save(); syncBizForm(); renderBiz();
      });
    });
  }

  function fallbackCopy(ta) {
    ta.focus(); ta.select();
    try { document.execCommand('copy'); toast('리포트 초안을 복사했습니다'); } catch (e) { toast('복사에 실패했습니다 — 직접 선택해 복사해 주세요'); }
  }

  /* ============================================================
     시작
     ============================================================ */
  function init() {
    load();
    applyFontSize();
    renderHome();
    renderDday();
    fillDiagOptions();
    fillMeasureList();
    syncDiagForm();
    syncSimForm();
    syncBizForm();
    renderDiag();
    renderSim();
    renderChecklist();
    renderD90();
    renderBiz();
    renderBench();
    bindEvents();
    if (state.tab && state.tab !== 'home') switchTab(state.tab); else switchTab('home');
    setInterval(renderDday, 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
