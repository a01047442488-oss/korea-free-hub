/*!
 * 공공수요 1번지 (Public Demand 1st) v1.5 — 앱 로직 (100% 자체 제작 · 외부 요청 0건)
 * 8개 탭: 홈·수요 허브 / LH 매입약정·농지은행·조달 공고 추천(v1.1 → v1.2 → v1.3) / 공고 의도 분석기 / 공급처 매칭 풀(CRM) / 수익 4트랙 / 제안·중개 문서함 / 법적 안전선 / 안내·설정
 * v1.2: D-0~D-3 마감 임박 배지 · 「마감 임박 (D-3)」·「포항·경북」 빠른 필터 · 전국 17개 시·도 선택 · 2026-12-26 신규 검증 공고 5건
 * v1.3: 업종·지역·자격 맞춤 공고 적합도 점수(0~100점) + 프리셋(저장) · 「제안서 초안으로 보내기」 → 제안아틀리에(v1.2.0) 연동 · 2026-12-27 확인 신규 공고 4건
 * v1.4: ‘모두의 AI’ 2027 실증·공모 준비 트랙(moduai.js) 연동
 * v1.5: 2026-12-28 공개 확인 신규 공고·사전규격 6건 상단 고정 정렬(pin) · D-3 마감 리마인더 · 「공매·매입」 유형 필터 · 「12/28 신규」 빠른 필터 · ‘실제 공고 · 12/28 확인’ 배지
 */
(function () {
  'use strict';

  var D = window.PD1_DATA;
  var LS_KEY = 'public-demand-1st-v1.0-state'; /* 이전 버전에서 쓰던 키 이름 — 사용자 데이터 보존을 위해 그대로 유지 */
  var STAGES = ['발굴', '검토', '제안준비', '접수', '완료'];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }
  function uid(prefix) { return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function timeStr() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmtNum(n) { if (!isFinite(n)) n = 0; return Math.round(n).toLocaleString('ko-KR'); }
  function fmtWon(n) { return fmtNum(n) + '원'; }
  function fmtWonShort(n) {
    if (n == null || !isFinite(n)) return '미기재';
    if (n >= 1e8) {
      var eok = Math.floor(n / 1e8);
      var man = Math.round((n % 1e8) / 1e4);
      var s = '';
      if (eok) s += fmtNum(eok) + '억';
      if (man) s += (s ? ' ' : '') + fmtNum(man) + '만';
      return s + '원';
    }
    if (n >= 1e4) return fmtNum(Math.round(n / 1e4)) + '만원';
    return fmtNum(n) + '원';
  }
  function fmtCompact(n) {
    if (!n) return '0원';
    if (n >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, '') + '억원';
    if (n >= 1e4) return fmtNum(Math.round(n / 1e4)) + '만원';
    return fmtNum(n) + '원';
  }
  function findCat(id) { for (var i = 0; i < D.categories.length; i++) if (D.categories[i].id === id) return D.categories[i]; return null; }
  function findAgencyName(id) { for (var i = 0; i < D.agencyTypes.length; i++) if (D.agencyTypes[i].id === id) return D.agencyTypes[i].name; return '기타 공공'; }

  /* ============================================================
     v1.3 · 업종·지역·자격 맞춤 적합도 점수 (0~100점, localStorage 프리셋)
     ============================================================ */
  var FIT_QUAL_ALIAS = {
    '경비업 허가': ['경비업', '시설경비', '특수경비', '경호'],
    '직접생산증명': ['직접생산'],
    '중소기업·소상공인': ['중소기업', '소기업', '소상공인'],
    '공인중개사': ['공인중개사', '중개'],
    '정보통신공사업': ['정보통신공사업'],
    '건설업 면허': ['건설업', '종합건설', '전문건설', '시공능력'],
    '소프트웨어사업자': ['소프트웨어사업자', 'sw사업자'],
    '공동수급 가능': ['공동수급']
  };
  function fitQualList() { return (D.fitPresets && D.fitPresets.qualOptions) || Object.keys(FIT_QUAL_ALIAS); }
  function fitPresetList() { return (D.fitPresets && D.fitPresets.presets) || []; }
  function fitPresetById(id) { var l = fitPresetList(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function fitPresetLabel(id) { var p = fitPresetById(id); return p ? p.label : '직접 설정'; }
  function defaultFit() {
    var p = fitPresetById('security') || { industry: '', regions: [], quals: [] };
    return { preset: 'security', industry: p.industry || '', regions: (p.regions || []).slice(), quals: (p.quals || []).slice() };
  }
  function normalizeFit(o) {
    var df = defaultFit();
    if (!o || typeof o !== 'object') return df;
    return {
      preset: typeof o.preset === 'string' && fitPresetById(o.preset) ? o.preset : df.preset,
      industry: typeof o.industry === 'string' ? o.industry : df.industry,
      regions: Array.isArray(o.regions) ? o.regions.filter(function (r) { return D.regions.indexOf(r) >= 0; }) : df.regions,
      quals: Array.isArray(o.quals) ? o.quals.filter(function (q) { return fitQualList().indexOf(q) >= 0; }) : df.quals
    };
  }
  function fitFor(item) {
    var fit = state.fit || defaultFit();
    var hay = [item && item.title || '', item && item.text || '', (item && item.tags || []).join(' '), item && item.region || '', item && item.org || ''].join(' ').toLowerCase();
    var words = String(fit.industry || '').split(/[,，/·]+/).map(function (s) { return s.trim().toLowerCase(); }).filter(function (s) { return s.length >= 2; });
    var seen = {}; var hits = 0; var matchedWords = [];
    words.forEach(function (w) { if (hay.indexOf(w) >= 0 && !seen[w]) { seen[w] = 1; hits++; matchedWords.push(w); } });
    var ind = hits === 0 ? 0 : Math.min(40, hits === 1 ? 16 : hits === 2 ? 28 : 40);

    var regs = fit.regions || [];
    var regionRestricted = /지역\s*제한|지역제한|본점\s*소재|소재한\s*업체|소재 업체|시·도\s*제한|도내\s*소재/.test(hay) || item && item.restricted === true;
    var regName = (item && item.region) || '';
    var regMatch = regs.indexOf('전국') >= 0 || !!(regName && regs.indexOf(regName) >= 0) || regName === '전국';
    var reg = regMatch ? 20 : (regionRestricted ? 0 : 10);

    var myQuals = fit.quals || [];
    var qHits = 0;
    myQuals.forEach(function (q) {
      var al = FIT_QUAL_ALIAS[q] || [q];
      if (al.some(function (a) { return hay.indexOf(String(a).toLowerCase()) >= 0; })) qHits++;
    });
    var qual = myQuals.length ? Math.round(qHits / myQuals.length * 20) : 0;

    var smallMentioned = /중소기업|소기업|소상공인|여성기업|사회적기업/.test(hay);
    var small = smallMentioned ? 10 : 4;

    var cond = 10;
    if (/실적/.test(hay)) cond -= 4;
    if (/직접생산/.test(hay) && myQuals.indexOf('직접생산증명') < 0) cond -= 4;
    if (/지역\s*제한|지역제한/.test(hay) && !regMatch) cond = 0;
    cond = Math.max(0, Math.min(10, cond));

    var score = Math.max(0, Math.min(100, ind + reg + qual + small + cond));
    var grade = score >= 80 ? 'high' : score >= 60 ? 'mid' : 'low';
    var gradeLabel = grade === 'high' ? '높음' : grade === 'mid' ? '보통' : '낮음';
    return {
      score: score, grade: grade, gradeLabel: gradeLabel,
      parts: { ind: ind, reg: reg, qual: qual, small: small, cond: cond },
      hits: hits, matchedWords: matchedWords, qHits: qHits, qTotal: myQuals.length,
      regionRestricted: regionRestricted, regMatch: regMatch, smallMentioned: smallMentioned
    };
  }
  function fitTargetFromNotice(n) {
    return { title: n.title || '', text: n.text || '', tags: n.tags || [], region: n.region || '', org: n.org || n.agency || '' };
  }
  function lhFitTarget(it) {
    return {
      title: it.title || '',
      text: [it.highlight || '', (it.bullets || []).join(' '), (it.matchPoints || []).join(' '), it.period || ''].join(' '),
      tags: [], region: it.region || '', org: it.org || ''
    };
  }
  function fitBadge(item) {
    var f = fitFor(item);
    return '<span class="fit-badge fit-' + f.grade + '" title="업종 ' + f.parts.ind + ' · 지역 ' + f.parts.reg + ' · 자격 ' + f.parts.qual + ' · 소기업 우대 ' + f.parts.small + ' · 조건 ' + f.parts.cond + '">적합 ' + f.score + '점 · ' + f.gradeLabel + '</span>';
  }
  function fitPartsText(f) {
    return '업종 ' + f.parts.ind + ' · 지역 ' + f.parts.reg + ' · 자격 ' + f.parts.qual + ' · 소기업 우대 ' + f.parts.small + ' · 조건 ' + f.parts.cond;
  }
  function fitDetailHtml(item) {
    var f = fitFor(item);
    return '<div class="fit-detail"><span class="fit-badge fit-' + f.grade + '">적합 ' + f.score + '점 · ' + f.gradeLabel + '</span>'
      + '<span class="fit-parts">' + fitPartsText(f) + '</span></div>';
  }
  function proposalUrl(info) {
    var map = {
      from: 'public-demand', title: (info && info.title) || '', org: (info && info.org) || '',
      no: (info && info.no) || '', budget: (info && info.budget) || '', deadline: (info && info.deadline) || '', region: (info && info.region) || ''
    };
    var q = Object.keys(map).filter(function (k) { return map[k] !== ''; }).map(function (k) { return k + '=' + encodeURIComponent(map[k]); }).join('&');
    return '../proposal-atelier/index.html?' + q + '#secBidPipe';
  }
  function lhBudgetText(it) {
    var hay = ((it.bullets || []).join(' ') + ' ' + (it.highlight || '') + ' ' + (it.title || '')).replace(/,/g, '');
    var m = hay.match(/(?:추정가격|사업금액|기초금액|배정예산|예산)\s*([0-9]{6,})\s*원/);
    if (m) { var v = parseInt(m[1], 10); if (isFinite(v) && v > 0) return fmtWonShort(v); }
    return it.highlight || '';
  }
  function lhProposalUrl(it) {
    return proposalUrl({ title: it.title, org: it.org, no: it.bidNo || '', budget: lhBudgetText(it), deadline: it.deadline || '', region: it.region || '' });
  }

  /* ============================================================
     상태 (localStorage 자동 저장)
     ============================================================ */
  function defaultState() {
    return {
      version: 1,
      analyses: [],
      lastAnalysisId: '',
      favourites: [],
      ownCaps: D.ownCapPresets.map(function (p) {
        return { id: p.id, name: p.name, icon: p.icon, active: p.active !== false, categories: p.categories.slice(), regions: p.regions.slice(), keywords: p.keywords.slice(), desc: p.desc };
      }),
      suppliers: [],
      pipeline: [],
      revenue: {
        realtor: { type: '매매', property: '주택', price: 600000000, deposit: 200000000, monthly: 2000000, customCap: 0.9, neg: 90, count: 1 },
        direct: { estimate: 240000000, bid: 88, cost: 72, admin: 5, count: 1 },
        saas: { subs: 30, fee: 99000, churn: 3, newSubs: 5 },
        consortium: { budget: 500000000, share: 20, fee: 3, count: 1 }
      },
      docs: { noticeKey: '', supplierId: '', dtype: 'supplier', text: '' },
      checklist: {},
      apiGuide: {},
      lhFilter: 'all',
      lhChecklist: {},
      lhUrgent: false,
      lhNew: false,
      lhRegion: '전체',
      fit: defaultFit()
    };
  }

  function mergeState(obj) {
    var base = defaultState();
    if (!obj || typeof obj !== 'object') return base;
    if (Array.isArray(obj.analyses)) base.analyses = obj.analyses;
    if (typeof obj.lastAnalysisId === 'string') base.lastAnalysisId = obj.lastAnalysisId;
    if (Array.isArray(obj.favourites)) base.favourites = obj.favourites;
    if (Array.isArray(obj.ownCaps)) {
      base.ownCaps = base.ownCaps.map(function (c) {
        var f = obj.ownCaps.filter(function (x) { return x && x.id === c.id; })[0];
        return f ? Object.assign({}, c, { active: f.active !== false }) : c;
      });
    }
    if (Array.isArray(obj.suppliers)) base.suppliers = obj.suppliers;
    if (Array.isArray(obj.pipeline)) base.pipeline = obj.pipeline;
    if (obj.revenue && typeof obj.revenue === 'object') {
      ['realtor', 'direct', 'saas', 'consortium'].forEach(function (k) {
        if (obj.revenue[k] && typeof obj.revenue[k] === 'object') base.revenue[k] = Object.assign({}, base.revenue[k], obj.revenue[k]);
      });
    }
    if (obj.docs && typeof obj.docs === 'object') base.docs = Object.assign({}, base.docs, obj.docs);
    if (obj.checklist && typeof obj.checklist === 'object') base.checklist = obj.checklist;
    if (obj.apiGuide && typeof obj.apiGuide === 'object') base.apiGuide = obj.apiGuide;
    if (typeof obj.lhFilter === 'string') base.lhFilter = obj.lhFilter;
    if (obj.lhChecklist && typeof obj.lhChecklist === 'object') base.lhChecklist = obj.lhChecklist;
    if (typeof obj.lhUrgent === 'boolean') base.lhUrgent = obj.lhUrgent;
    if (typeof obj.lhNew === 'boolean') base.lhNew = obj.lhNew;
    if (typeof obj.lhRegion === 'string') base.lhRegion = obj.lhRegion;
    if (obj.fit && typeof obj.fit === 'object') base.fit = normalizeFit(obj.fit);
    return base;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return defaultState();
      return mergeState(JSON.parse(raw));
    } catch (e) { return defaultState(); }
  }
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

  var state = loadState();

  /* ============================================================
     토스트
     ============================================================ */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /* ============================================================
     탭 전환
     ============================================================ */
  function switchTab(tab, scroll) {
    var panel = document.querySelector('.tab-panel[data-panel="' + tab + '"]');
    if (!panel) return;
    $$('.tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-panel') === tab); });
    if (scroll) {
      var tb = $('#tabbar');
      var y = tb ? Math.max(0, tb.getBoundingClientRect().top + window.pageYOffset - 78) : 0;
      window.scrollTo(0, y);
    }
  }

  /* ============================================================
     1) 공고 의도 분석기 — 규칙 기반 한국어 분석 엔진
     ============================================================ */
  var CATEGORY_RULES = {
    trip: [['숙박', 4], ['숙식', 4], ['연수', 4], ['워크숍', 4], ['수련회', 4], ['행사', 3], ['축제', 3], ['행사대행', 5], ['케이터링', 4], ['다과', 3], ['간식', 2], ['커피', 2], ['음료', 2], ['식사', 2], ['식음료', 3], ['리조트', 3], ['호텔', 3], ['콘도', 3], ['펜션', 3], ['힐링', 2], ['투어', 2], ['답사', 2], ['체육대회', 3], ['포럼', 2], ['세미나', 2], ['컨퍼런스', 2], ['리셉션', 2], ['버스 임차', 3], ['숙소', 3]],
    goods: [['물품', 4], ['물품구매', 4], ['구매 입찰', 3], ['납품', 3], ['제작 구매', 3], ['가구', 3], ['의자', 2], ['책상', 2], ['컴퓨터', 2], ['노트북', 2], ['기자재', 3], ['소모품', 3], ['교복', 3], ['유니폼', 3], ['방한용품', 3], ['방한복', 3], ['차량 구매', 3], ['직접생산', 2], ['구매', 1]],
    service: [['시설경비', 5], ['경비업', 5], ['경비 용역', 5], ['경비', 4], ['시설관리', 4], ['시설물 유지관리', 4], ['유지관리', 3], ['청소', 3], ['미화', 3], ['방역', 3], ['소독', 3], ['경호', 3], ['주차관리', 3], ['조경', 2], ['관리용역', 3], ['위탁운영', 3], ['안전점검', 2], ['용역', 1]],
    land: [['토지 매입', 5], ['토지매입', 5], ['토지', 4], ['용지', 3], ['부지', 3], ['대지', 3], ['임야', 3], ['공유재산', 4], ['잡종재산', 4], ['매입의뢰', 4], ['수용', 2], ['편입', 2], ['매각', 3], ['처분', 2], ['택지', 3], ['개발예정지구', 3], ['보상', 2], ['필지', 3]],
    building: [['청사 임차', 5], ['사옥', 4], ['임차', 4], ['임대', 3], ['사무실', 3], ['창고', 3], ['상업시설', 3], ['점포', 3], ['공간 임대', 4], ['보증금', 2], ['월세', 2], ['전세', 2], ['건물 매입', 4], ['건물매입', 4], ['청사', 2], ['사무용', 2], ['면적', 1]],
    construction: [['공사', 3], ['신축', 4], ['증축', 4], ['개축', 4], ['리모델링', 4], ['보수공사', 4], ['정비공사', 4], ['노반', 4], ['하수관로', 4], ['상수도', 3], ['하수도', 3], ['배관', 3], ['배수', 3], ['전기공사', 4], ['조명', 2], ['도장', 2], ['방수', 3], ['철거', 3], ['설치공사', 3], ['교량', 3], ['터널', 3], ['건축', 3], ['도로', 2], ['안전시설', 2]],
    it: [['정보시스템', 4], ['통합정보시스템', 4], ['정보화', 4], ['소프트웨어', 3], ['sw사업', 4], ['시스템 구축', 4], ['구축 용역', 3], ['인공지능', 4], ['ai', 3], ['빅데이터', 4], ['데이터', 2], ['홈페이지', 3], ['웹사이트', 3], ['클라우드', 3], ['서버', 2], ['네트워크', 3], ['정보보호', 4], ['통합관제', 4], ['cctv', 3], ['정보통신', 3], ['디지털', 2], ['플랫폼', 2], ['전산', 3], ['단말기', 3], ['시스템', 2], ['구축', 2], ['유지보수', 1], ['앱', 2]]
  };

  var AGENCY_RULES = [
    { id: 'procurement', name: '조달청', kws: ['조달청', '나라장터', '다수공급자', '종합쇼핑몰', 'mas'] },
    { id: 'defense', name: '국방', kws: ['국방부', '방위사업청', '국방전자조달', 'd2b', '육군', '해군', '공군', '해병대', '군수사령부', '사단', '여단', '부대'] },
    { id: 'edu', name: '교육청', kws: ['교육청', '교육지원청', '초등학교', '중학교', '고등학교', '대학교', '대학'] },
    { id: 'hospital', name: '병원', kws: ['보건소', '국립대학교병원', '적십자병원', '의료원', '병원'] },
    { id: 'public', name: '공기업', kws: ['lh', '한국토지주택공사', '한국철도공사', '코레일', '국가철도공단', '한국수자원공사', 'k-water', '한국전력공사', '한전', 'kepco', '한국수력원자력', '한수원', 'khnp', '도로공사', '가스공사', '공항공사', '항만공사', '국민건강보험공단', '한국농어촌공사', '한국관광공사'] },
    { id: 'local', name: '지자체', kws: ['시청', '도청', '군청', '구청', '광역시', '특별자치도', '특별자치시', '읍사무소', '면사무소', '주민센터', '지방자치단체'] }
  ];

  var QUAL_RULES = [
    { key: '경비업 허가', kws: ['경비업', '시설경비업', '특수경비업'] },
    { key: '공인중개사', kws: ['공인중개사'] },
    { key: '정보통신공사업', kws: ['정보통신공사업'] },
    { key: '소프트웨어사업자', kws: ['소프트웨어사업자', 'sw사업자'] },
    { key: '건설업 면허', kws: ['종합건설', '전문건설', '건설업', '시공능력'] },
    { key: '직접생산증명', kws: ['직접생산증명', '직접생산'] },
    { key: '중소기업·소상공인', kws: ['중소기업', '소기업', '소상공인'] },
    { key: '여성·사회적기업 우대', kws: ['여성기업', '장애인기업', '사회적기업', '사회적협동조합'] },
    { key: '기술자격', kws: ['기술사', '기술인', '자격증'] },
    { key: '보안·비밀유지', kws: ['보안서약', '비밀유지', 'nda', '정보보호·보안'] },
    { key: '실적 요구', kws: ['실적'] },
    { key: '공동수급 허용', special: 'joint' },
    { key: '지역제한', special: 'region' }
  ];

  var REGION_ALIAS = [
    ['서울', ['서울']], ['부산', ['부산']], ['대구', ['대구']], ['인천', ['인천']], ['광주', ['광주']], ['대전', ['대전']], ['울산', ['울산']], ['세종', ['세종']],
    ['경기', ['경기도', '경기']], ['강원', ['강원']], ['충북', ['충청북도', '충북']], ['충남', ['충청남도', '충남']], ['전북', ['전라북도', '전북']], ['전남', ['전라남도', '전남']],
    ['경북', ['경상북도', '경북']], ['경남', ['경상남도', '경남']], ['제주', ['제주']]
  ];

  function detectCategory(hay) {
    var scores = {};
    var best = null;
    var bestScore = 0;
    var total = 0;
    Object.keys(CATEGORY_RULES).forEach(function (cat) {
      var s = 0;
      CATEGORY_RULES[cat].forEach(function (pair) {
        var kw = pair[0].toLowerCase();
        var w = pair[1];
        var idx = hay.indexOf(kw);
        if (idx < 0) return;
        var cnt = 0;
        var pos = 0;
        while ((pos = hay.indexOf(kw, pos)) >= 0) { cnt++; pos += kw.length; if (cnt >= 3) break; }
        s += w * (1 + 0.25 * Math.min(cnt - 1, 2));
      });
      scores[cat] = Math.round(s * 10) / 10;
      total += s;
      if (s > bestScore) { bestScore = s; best = cat; }
    });
    return {
      category: bestScore >= 3 ? best : null,
      score: bestScore,
      scores: scores,
      confidence: bestScore > 0 ? Math.min(98, Math.round(50 + (bestScore / (total || 1)) * 48 + Math.min(6, bestScore * 0.4))) : 0
    };
  }

  function detectAgency(hay, raw) {
    var best = null;
    var bestHits = 0;
    AGENCY_RULES.forEach(function (r) {
      var hits = 0;
      r.kws.forEach(function (k) { if (hay.indexOf(k.toLowerCase()) >= 0) hits += (k.length >= 4 ? 2 : 1); });
      if (hits > bestHits) { bestHits = hits; best = r; }
    });
    var agency = '';
    var m = raw.match(/(?:발주기관|공고기관|수요기관|주관기관|계약기관)\s*[:：\]]?\s*([^\n\r|]{2,48})/);
    if (m) agency = m[1].trim().replace(/^\[|\]$/g, '').trim();
    if (!agency) {
      var names = ['국방전자조달\\(D2B\\)', '국방부', '방위사업청', '조달청', '[가-힣]+광역시교육청', '[가-힣]+도교육청', '[가-힣]+교육청', '[가-힣]+특별자치도청', '[가-힣]+특별자치시청', '[가-힣]+광역시청', '[가-힣]+도청', '[가-힣]+시청', '[가-힣]+군청', '[가-힣]+구청', 'LH 한국토지주택공사', '한국토지주택공사', '한국철도공사[^\\n]{0,10}', '국가철도공단', '한국수자원공사', '한국전력공사[^\\n]{0,10}', '한국수력원자력[^\\n]{0,10}', '국민건강보험공단'];
      for (var i = 0; i < names.length; i++) {
        var mm = raw.match(new RegExp(names[i]));
        if (mm) { agency = mm[0].trim(); break; }
      }
    }
    return { id: best ? best.id : 'other', name: best ? best.name : '기타 공공', agency: agency || '미기재' };
  }

  function parseBudget(raw) {
    var t = raw.replace(/\n/g, ' ');
    var cands = [];
    var m;
    var reComb = /(\d[\d,]*)\s*억\s*(\d[\d,]*)\s*(천만원|백만원|만원|원)?/g;
    while ((m = reComb.exec(t))) {
      var a = parseFloat(m[1].replace(/,/g, '')) * 1e8;
      var bu = m[3] || '만원';
      var b = parseFloat(m[2].replace(/,/g, ''));
      var mult = bu.indexOf('천만') >= 0 ? 1e7 : bu.indexOf('백만') >= 0 ? 1e6 : bu.indexOf('만') >= 0 ? 1e4 : 1;
      cands.push(a + b * mult);
    }
    var reWon = /([\d,]+(?:\.\d+)?)\s*(억원|억|천만원|백만원|만원|원)/g;
    while ((m = reWon.exec(t))) {
      var v = parseFloat(m[1].replace(/,/g, ''));
      var u = m[2];
      var mult2 = u.indexOf('억') >= 0 ? 1e8 : u.indexOf('천만') >= 0 ? 1e7 : u.indexOf('백만') >= 0 ? 1e6 : u.indexOf('만') >= 0 ? 1e4 : 1;
      cands.push(v * mult2);
    }
    var valid = cands.filter(function (x) { return isFinite(x) && x >= 100000; });
    if (!valid.length) return null;
    return Math.max.apply(null, valid);
  }

  function budgetBand(n) {
    if (!n) return '';
    if (n < 50000000) return '소규모(5천만 원 미만)';
    if (n < 300000000) return '중규모(5천만~3억)';
    if (n < 1000000000) return '대형(3억~10억)';
    return '초대형(10억 이상)';
  }

  function parseDeadline(raw) {
    var t = raw.replace(/\s+/g, ' ');
    var y = null, mo = null, d = null;
    var m = t.match(/(?:마감일시?|입찰마감|접수마감|제출기한|공고마감일|마감)[^0-9]{0,12}(20\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/);
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    if (!y) {
      m = t.match(/(20\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/);
      if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    }
    if (!y) {
      m = t.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
      if (m) { y = new Date().getFullYear(); mo = +m[1]; d = +m[2]; }
    }
    if (!mo) return null;
    var dt = new Date(y, mo - 1, d);
    if (isNaN(dt.getTime()) || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return y + '-' + pad2(mo) + '-' + pad2(d);
  }

  function detectRegions(hay) {
    var found = [];
    REGION_ALIAS.forEach(function (a) {
      for (var i = 0; i < a[1].length; i++) {
        if (hay.indexOf(a[1][i].toLowerCase()) >= 0) { found.push(a[0]); break; }
      }
    });
    return found;
  }

  function hasJoint(raw, hay) {
    if (/(공동수급|공동도급|컨소시엄)[^\n]{0,14}?(허용|가능)/.test(raw)) return true;
    if (/공동수급\s*협정|공동수급협정서/.test(raw)) return true;
    return false;
  }

  function hasRegionRestriction(raw) {
    var strong = /지역제한|관내\s*업체|관내에|본점|지사를 둔|해당 지역|시·도 내|도내|시내/.test(raw);
    if (strong) return true;
    if (/소재 업체|지역 업체|지역업체/.test(raw) && !/우대/.test(raw)) return true;
    return false;
  }

  function detectQuals(raw, hay) {
    var out = [];
    QUAL_RULES.forEach(function (r) {
      if (r.special === 'joint') {
        if (hasJoint(raw, hay)) out.push({ key: r.key, detail: '공동수급·컨소시엄 허용 공고' });
        return;
      }
      if (r.special === 'region') {
        if (hasRegionRestriction(raw)) out.push({ key: r.key, detail: '관내·지역 업체 제한 또는 우대 조건' });
        return;
      }
      for (var i = 0; i < r.kws.length; i++) {
        if (hay.indexOf(r.kws[i].toLowerCase()) >= 0) { out.push({ key: r.key, detail: r.kws[i] }); break; }
      }
    });
    return out;
  }

  function extractTitle(raw) {
    var lines = raw.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) return '제목 없는 공고';
    var first = lines[0].replace(/^\s*\[?\s*(공고명|사업명|제목|용역명)\s*\]?\s*[:：]?\s*/, '').trim();
    if (first.length >= 4 && first.length <= 90) return first;
    return raw.replace(/\s+/g, ' ').trim().slice(0, 60);
  }

  /* 한국 표준시(KST = UTC+9) 오늘 날짜(UTC 자정 기준 날짜 번호) — 브라우저 시간대와 무관하게 동일 */
  function kstToday() {
    var now = new Date();
    var kst = new Date(now.getTime() + 9 * 3600000);
    return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
  }
  function ddayOf(ds) {
    if (!ds) return null;
    var p = String(ds).split('-').map(Number);
    if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
    var today = kstToday();
    var target = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return Math.round((target - today) / 86400000);
  }
  function ddayLabel(ds) {
    var d = ddayOf(ds);
    if (d === null) return '일정 확인';
    if (d === 0) return 'D-DAY';
    if (d > 0) return 'D-' + d;
    return 'D+' + Math.abs(d) + ' 마감';
  }
  /* v1.2: D-0~D-3은 눈에 띄는 「마감 임박 (D-N)」, 지난 마감은 「마감」, D-4~D-7은 「D-N」 */
  function ddayBadge(ds) {
    var d = ddayOf(ds);
    var cls = 'dday-badge';
    var text;
    if (d === null) { cls += ' over'; text = '일정 확인'; }
    else if (d < 0) { cls += ' over'; text = '마감'; }
    else if (d === 0) { cls += ' urgent'; text = '마감 임박 (D-DAY)'; }
    else if (d <= 3) { cls += ' urgent'; text = '마감 임박 (D-' + d + ')'; }
    else if (d <= 7) { cls += ' soon'; text = 'D-' + d; }
    else { text = 'D-' + d; }
    return '<span class="' + cls + '" data-dday="' + (d === null ? '' : d) + '">' + esc(text) + '</span>';
  }

  function decideRoute(cat, budget, qualKeys, region) {
    var joint = qualKeys.indexOf('공동수급 허용') >= 0;
    var b = budget || 0;
    var matchedOwn = state.ownCaps.filter(function (c) {
      return c.active && c.categories.indexOf(cat) >= 0 && (c.regions.indexOf('전국') >= 0 || (region && c.regions.indexOf(region) >= 0));
    });
    var ownNames = matchedOwn.map(function (c) { return c.name; }).join(', ');
    var p, alts = [], reason;
    if (cat === 'land' || cat === 'building') {
      p = 'realtor';
      reason = '토지·건물의 매입·임차·매각은 공인중개사 등록 사무소의 정식 중개(법정 보수)로 연결하는 것이 가장 안전하고 수익성이 높습니다.';
      if (joint || b >= 500000000) alts.push('consortium');
      alts.push('external');
    } else if (cat === 'trip') {
      if (matchedOwn.length) {
        if (b >= 300000000) { p = 'consortium'; alts = ['direct', 'external']; reason = '보유 역량(' + ownNames + ')과 일치하지만 규모가 커 공동수급 또는 공급처와의 컨소시엄을 권장합니다.'; }
        else { p = 'direct'; alts = ['external', 'consortium']; reason = '보유 역량(' + ownNames + ')과 카테고리·지역이 일치해 직접 공급이 가능합니다.'; }
      } else { p = 'external'; alts = ['direct', 'consortium']; reason = '지역·상품이 맞는 여행·숙박·행사 공급처를 매칭하는 것이 빠릅니다.'; }
    } else if (cat === 'service') {
      if (matchedOwn.length) {
        if (b >= 300000000) { p = 'consortium'; alts = ['direct', 'external']; reason = '보유 역량(' + ownNames + ')이 맞지만 3억 원 이상 규모라 공동수급 참여를 권장합니다.'; }
        else { p = 'direct'; alts = ['consortium', 'external']; reason = '보유 역량(' + ownNames + ')과 지역·카테고리가 일치해 직접 입찰·공급이 가능합니다.'; }
      } else if (joint || b >= 300000000) {
        p = 'consortium'; alts = ['external'];
        reason = '3억 원 이상 또는 공동수급 허용 공고라 실적·면허를 갖춘 파트너와 정식 공동수급으로 참여하는 것이 현실적입니다.';
      } else {
        p = 'external'; alts = ['consortium'];
        reason = '내 직접 보유 역량(지역·분야)과 일치하지 않아 협력 공급처 매칭으로 연결합니다.';
      }
    } else if (cat === 'construction' || cat === 'it') {
      if (joint || b >= 500000000) {
        p = 'consortium'; alts = ['external'];
        reason = '면허·실적·규모 요건이 높아 정식 공동수급(컨소시엄) 파트너와 함께 참여하는 경로를 추천합니다.';
      } else {
        p = 'external'; alts = ['consortium'];
        reason = '전문 면허·실적을 보유한 외부 공급처를 매칭하는 것이 빠르고 안전합니다.';
      }
    } else if (cat === 'goods') {
      p = 'external'; alts = ['direct'];
      if (joint || b >= 300000000) alts.push('consortium');
      reason = '물품 구매·납품은 품목별 제조·납품 공급처 매칭이 핵심입니다.';
    } else {
      p = 'external'; alts = ['direct', 'consortium'];
      reason = '수요 카테고리를 확정하지 못해 외부 공급처 매칭을 기본 경로로 제안합니다. 공고문에 사업 내용을 조금 더 적어 주세요.';
    }
    var seen = {};
    var altRoutes = [];
    alts.forEach(function (a) { if (a !== p && !seen[a]) { seen[a] = true; altRoutes.push(D.routes[a]); } });
    return { primary: D.routes[p], alternatives: altRoutes, reason: reason, matchedOwn: matchedOwn.map(function (c) { return c.id; }) };
  }

  var CAT_POINTS = {
    trip: '참가 인원·일정에 맞춘 숙박·식사·케이터링·프로그램 패키지를 한 장으로 제안하세요.',
    goods: '동일 스펙·납기 준수와 직접생산증명·인증 보유를 첫 줄에 강조하세요.',
    service: '인력 배치표·교대 계획·비상 대응 매뉴얼·기존 수행 실적을 함께 제시하세요.',
    land: '소유자 협의 가능 여부·권리관계 확인·토지이용계획 확인서를 첨부하세요.',
    building: '면적·층고·주차·임대 조건 비교표와 즉시 입주 가능 여부를 제시하세요.',
    construction: '유사 실적·시공능력·안전관리 계획과 장비·인력 투입 계획을 강조하세요.',
    it: '요구사항 대응 매트릭스·유사 구축 실적·보안 대책을 항목별로 매핑하세요.'
  };

  function buildProposalPoints(cat, route, budget, regions, qualKeys, ag) {
    var pts = [];
    if (CAT_POINTS[cat]) pts.push(CAT_POINTS[cat]);
    if (budget) pts.push('추정가격 ' + fmtWonShort(budget) + ' 대비 90~95% 수준의 가격 제안과 원가 산출 근거를 준비하세요.');
    else pts.push('예산이 기재되지 않아 원문에서 추정가격·예산액을 먼저 확인한 뒤 가격 전략을 세우세요.');
    if (route.primary.id === 'realtor') pts.push('공인중개사 등록 사무소 자격과 법정 보수 범위 내 중개 조건을 명시하세요.');
    if (route.primary.id === 'external') pts.push('공급처 매칭 풀에서 적합도 상위 공급처 2~3곳에 제안 안내문을 먼저 발송하세요.');
    if (route.primary.id === 'direct') pts.push('보유 역량(면허·실적·지역)을 첫 장에 요약해 직접 입찰의 자격 충족을 보여주세요.');
    if (route.primary.id === 'consortium') pts.push('공동수급 파트너의 역할·지분·실적 배분을 협정서 초안으로 정리하세요.');
    if (regions && regions.length) pts.push(regions.join('·') + ' 지역 기반 공급처·지사 요건을 먼저 확인해 지역 조건에 맞추세요.');
    if (ag && ag.id === 'edu') pts.push('교육기관 조달 절차(교육청 자체 계약·다수공급자 등)를 사전에 확인하세요.');
    if (ag && ag.id === 'public') pts.push('공기업 자체 조달규정과 사전규격 의견 제출 창구를 확인하세요.');
    if (ag && ag.id === 'defense') pts.push('보안서약·비밀유지 조건과 군 조달 절차를 사전에 확인하세요.');
    return pts.slice(0, 6);
  }

  function buildCautions(cat, route, budget, deadline, qualKeys) {
    var cs = [];
    if (qualKeys.indexOf('지역제한') >= 0) cs.push('지역제한: 관내 업체만 참여 가능하거나 우대받습니다. 지역 공급처·지사·본점 요건을 확인하세요.');
    if (qualKeys.indexOf('공동수급 허용') >= 0) cs.push('공동수급 허용: 공동수급협정서·지분율·실적 배분을 사전에 합의하고 대표사 요건을 확인하세요.');
    if (qualKeys.indexOf('경비업 허가') >= 0) cs.push('경비업 허가: 시설경비업 등록증과 인력 배치 가능 여부를 확인하세요.');
    if (qualKeys.indexOf('공인중개사') >= 0) cs.push('공인중개사: 등록 사무소 자격과 중개보수 상한을 확인하세요.');
    if (qualKeys.indexOf('건설업 면허') >= 0) cs.push('건설업 면허: 종합·전문건설업 등록과 시공능력평가 기준을 확인하세요.');
    if (qualKeys.indexOf('정보통신공사업') >= 0 || qualKeys.indexOf('소프트웨어사업자') >= 0) cs.push('IT 자격: 정보통신공사업 면허·소프트웨어사업자 신고 여부를 확인하세요.');
    if (qualKeys.indexOf('직접생산증명') >= 0) cs.push('직접생산증명: 해당 품목의 직접생산증명 보유 여부를 확인하세요.');
    if (qualKeys.indexOf('실적 요구') >= 0) cs.push('실적 요구: 최근 실적 증명서·계약서·납품확인서를 미리 준비하세요.');
    if (!budget) cs.push('예산 미기재: 공고문 원문과 공식 조달 사이트에서 추정가격·예산액을 확인하세요.');
    if (deadline) {
      var d = ddayOf(deadline);
      if (d !== null && d >= 0 && d <= 3) cs.push('마감 임박(D-' + d + '): 제출 서류·보증·질의 마감을 오늘 바로 확인하세요.');
      else if (d !== null && d < 0) cs.push('마감일이 이미 지났을 수 있습니다. 공고 원문의 최신 일정을 확인하세요.');
    } else cs.push('마감일 미확인: 공고문 원문에서 제출마감 일시를 확인하세요.');
    cs.push('최종 확인: 실제 입찰 전 발주기관 공식 공고문·첨부파일을 반드시 확인하세요. 본 분석은 규칙 기반 참고 결과입니다.');
    return cs.slice(0, 7);
  }

  function analyzeText(raw) {
    raw = String(raw || '').trim();
    if (!raw) return null;
    var hay = raw.toLowerCase();
    var cat = detectCategory(hay);
    var catObj = cat.category ? findCat(cat.category) : null;
    var ag = detectAgency(hay, raw);
    var budget = parseBudget(raw);
    var deadline = parseDeadline(raw);
    var regions = detectRegions(hay);
    var quals = detectQuals(raw, hay);
    var qualKeys = quals.map(function (q) { return q.key; });
    var route = decideRoute(cat.category, budget, qualKeys, regions[0] || null);
    return {
      id: uid('an'),
      source: 'user',
      exampleId: '',
      title: extractTitle(raw),
      agency: ag.agency,
      agencyType: ag.id,
      agencyTypeName: ag.name,
      category: cat.category,
      categoryName: catObj ? catObj.name : '분류 보류',
      confidence: cat.confidence,
      budget: budget,
      budgetText: budget ? fmtWonShort(budget) : '미기재',
      budgetBand: budgetBand(budget),
      deadline: deadline,
      region: regions[0] || null,
      regions: regions,
      quals: quals,
      restricted: qualKeys.indexOf('지역제한') >= 0,
      joint: qualKeys.indexOf('공동수급 허용') >= 0,
      route: route,
      proposalPoints: buildProposalPoints(cat.category, route, budget, regions, qualKeys, ag),
      cautions: buildCautions(cat.category, route, budget, deadline, qualKeys),
      lhHits: detectLhTags(raw),
      createdAt: new Date().toISOString(),
      text: raw
    };
  }

  function fact(label, valueHtml) {
    return '<div class="fact"><span>' + esc(label) + '</span><b>' + valueHtml + '</b></div>';
  }

  function renderResult(r) {
    if (!r) return;
    var cat = r.category ? findCat(r.category) : null;
    var html = '';
    html += '<div class="res-top">';
    if (r.exampleId) html += '<span class="res-badge ex">예시 데이터</span>';
    if (cat) html += '<span class="cat-badge" style="background:' + cat.color + '">' + esc(cat.name) + '</span>';
    else html += '<span class="res-badge">분류 보류</span>';
    html += '<span class="res-badge">분류 신뢰도 ' + r.confidence + '%</span>';
    html += '</div>';
    html += '<h4 class="res-title">' + esc(r.title) + '</h4>';
    html += fitDetailHtml({ title: r.title, text: r.text, tags: (r.quals || []).map(function (q) { return q.key; }), region: r.region || ((r.regions || [])[0] || ''), org: r.agency });
    html += '<div class="fact-grid">';
    html += fact('발주 기관', esc(r.agency) + ' · ' + esc(r.agencyTypeName));
    html += fact('수요 카테고리', esc(r.categoryName));
    html += fact('추정 예산', esc(r.budgetText));
    html += fact('지역', r.regions && r.regions.length ? esc(r.regions.join('· ')) : '미기재');
    html += fact('마감일', r.deadline ? esc(r.deadline) + ' ' + ddayBadge(r.deadline) : '미기재');
    html += fact('규모 구간', esc(r.budgetBand || '—'));
    html += '</div>';
    html += '<div class="chips">';
    if (r.quals && r.quals.length) {
      r.quals.forEach(function (q) {
        var warn = q.key === '지역제한' || q.key === '공동수급 허용';
        html += '<span class="chip' + (warn ? ' warn' : '') + '">' + esc(q.key) + '</span>';
      });
    } else {
      html += '<span class="chip">뚜렷한 자격 키워드 없음 — 원문 확인</span>';
    }
    html += '</div>';
    var pr = r.route.primary;
    html += '<div class="route-card ' + pr.id + '"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#' + pr.icon + '"/></svg><div class="route-body">';
    html += '<strong>추천 경로 — ' + esc(pr.name) + '</strong><p>' + esc(r.route.reason) + '</p>';
    if (r.route.alternatives && r.route.alternatives.length) {
      html += '<div class="alt">대안 경로: ' + r.route.alternatives.map(function (a) { return esc(a.name); }).join(' · ') + '</div>';
    }
    html += '</div></div>';
    html += '<div class="res-sec"><h4><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#pdi-spark"/></svg> 제안 포인트</h4><ul class="point-list">';
    r.proposalPoints.forEach(function (p) { html += '<li>' + esc(p) + '</li>'; });
    html += '</ul></div>';
    html += '<div class="res-sec"><h4><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#pdi-shield"/></svg> 체크할 주의사항</h4><ul class="caution-list">';
    r.cautions.forEach(function (c) { html += '<li>' + esc(c) + '</li>'; });
    html += '</ul></div>';
    if (r.lhHits && r.lhHits.length) {
      html += '<div class="lh-reco-box"><h4><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#pdi-building"/></svg> LH 매입약정 · 농지은행 추천</h4><p>이 공고문은 <b>' + r.lhHits.map(lhTypeName).join(' · ') + '</b> 공고·정책과 관련될 수 있어요. 2026-12-27 공개 확인 보드에서 지금 볼 만한 공고와 준비 체크리스트를 확인하세요.</p><div class="btn-row">';
      r.lhHits.forEach(function (t) {
        html += '<button type="button" class="btn btn-gold btn-sm" data-ract="lh" data-lhtype="' + esc(t) + '"><svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true"><use href="#pdi-building"/></svg> ' + esc(lhTypeName(t)) + ' 추천 보기</button>';
      });
      html += '</div></div>';
    }
    html += '<div class="res-actions">';
    html += '<button type="button" class="btn btn-primary btn-sm" data-ract="match"><svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true"><use href="#pdi-handshake"/></svg> 공급처 매칭으로 보내기</button>';
    html += '<button type="button" class="btn btn-soft btn-sm" data-ract="doc"><svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true"><use href="#pdi-docpen"/></svg> 문서 초안 만들기</button>';
    html += '<a class="btn btn-gold btn-sm" data-ract="proposal" href="' + esc(proposalUrl({ title: r.title, org: r.agency, no: '', budget: r.budgetText, deadline: r.deadline || '', region: r.region || ((r.regions || [])[0] || '') })) + '" target="_blank" rel="noopener"><svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true"><use href="#pdi-docpen"/></svg> 제안서 초안으로 보내기 →</a>';
    html += '</div>';
    $('#anResult').innerHTML = html;
  }

  function runAnalysis(text, opts) {
    opts = opts || {};
    var res = analyzeText(text);
    if (!res) { toast('분석할 공고문을 붙여넣어 주세요.'); return null; }
    if (opts.exampleId) res.exampleId = opts.exampleId;
    state.analyses.unshift(res);
    if (state.analyses.length > 30) state.analyses = state.analyses.slice(0, 30);
    state.lastAnalysisId = res.id;
    save();
    renderResult(res);
    renderHistory();
    renderHomeStats();
    renderMatchNoticeSelect('a:' + res.id);
    renderDocNoticeSelect('a:' + res.id);
    return res;
  }

  function renderHistory() {
    var host = $('#anHistory');
    $('#anHistCount').textContent = state.analyses.length + '건';
    if (!state.analyses.length) {
      host.innerHTML = '<div class="empty-line">아직 분석 이력이 없어요. 공고문을 붙여넣거나 예시 공고를 원클릭 분석해 보세요.</div>';
      return;
    }
    host.innerHTML = state.analyses.map(function (a) {
      var cat = a.category ? findCat(a.category) : null;
      var when = '';
      try { var dt = new Date(a.createdAt); when = pad2(dt.getMonth() + 1) + '/' + pad2(dt.getDate()) + ' ' + pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()); } catch (e) {}
      return '<div class="hist-item" data-aid="' + a.id + '">'
        + '<div class="hist-main"><div class="hist-title">' + (a.exampleId ? '[예시] ' : '') + esc(a.title) + '</div>'
        + '<div class="hist-sub">' + esc(cat ? cat.name : '분류 보류') + ' · ' + esc(a.route && a.route.primary ? a.route.primary.name : '') + ' · ' + esc(a.budgetText || '예산 미기재') + ' · ' + when + '</div></div>'
        + '<div class="hist-actions">'
        + '<button type="button" class="btn btn-soft btn-sm" data-hact="view" data-aid="' + a.id + '">다시 보기</button>'
        + '<button type="button" class="btn btn-soft btn-sm" data-hact="match" data-aid="' + a.id + '">매칭</button>'
        + '<button type="button" class="btn btn-soft btn-sm" data-hact="doc" data-aid="' + a.id + '">문서</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-hact="delete" data-aid="' + a.id + '">삭제</button>'
        + '</div></div>';
    }).join('');
  }

  /* ── 예시 공고 목록 ── */
  function noticeRegion(n) { return n.region; }

  function filteredNotices() {
    var reg = $('#fRegion').value;
    var cat = $('#fCategory').value;
    var ag = $('#fAgency').value;
    var tr = $('#fTrack').value;
    var q = ($('#fSearch').value || '').trim().toLowerCase();
    var sort = $('#fSort').value;
    var favOnly = $('#fFavOnly').checked;
    var list = D.notices.filter(function (n) {
      if (reg && reg !== '전체' && n.region !== reg) return false;
      if (cat && cat !== '전체' && n.category !== cat) return false;
      if (ag && ag !== '전체' && n.agencyType !== ag) return false;
      if (tr && tr !== '전체' && n.track !== tr) return false;
      if (favOnly && state.favourites.indexOf(n.id) < 0) return false;
      if (q && (n.title + ' ' + n.agency + ' ' + n.text + ' ' + n.tags.join(' ')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    if (sort === 'dday') list.sort(function (a, b) { return (ddayOf(a.deadline) == null ? 9999 : ddayOf(a.deadline)) - (ddayOf(b.deadline) == null ? 9999 : ddayOf(b.deadline)); });
    else if (sort === 'budget') list.sort(function (a, b) { return (b.budget || 0) - (a.budget || 0); });
    else if (sort === 'fit') {
      var fitCache = {};
      list.forEach(function (n) { fitCache[n.id] = fitFor(fitTargetFromNotice(n)).score; });
      list.sort(function (a, b) { return fitCache[b.id] - fitCache[a.id]; });
    }
    return list;
  }

  function noticeCardHtml(n) {
    var cat = findCat(n.category);
    var fav = state.favourites.indexOf(n.id) >= 0;
    var f = fitFor(fitTargetFromNotice(n));
    var purl = proposalUrl({ title: n.title, org: n.agency, no: '', budget: fmtWonShort(n.budget), deadline: n.deadline, region: n.region });
    return '<article class="notice-card" data-nid="' + n.id + '">'
      + '<div class="notice-top"><span class="badge-example">예시 데이터</span>'
      + '<span class="cat-badge" style="background:' + cat.color + '">' + esc(cat.short) + '</span>'
      + '<span class="chip">' + esc(n.track) + '</span>' + fitBadge(fitTargetFromNotice(n)) + '</div>'
      + '<h4>' + esc(n.title) + '</h4>'
      + '<div class="notice-meta"><span>발주 ' + esc(n.agency) + '</span><span>지역 ' + esc(n.region) + '</span><span>예산 ' + esc(fmtWonShort(n.budget)) + '</span></div>'
      + '<div class="notice-tags">' + n.tags.map(function (t) { return '<span class="chip">#' + esc(t) + '</span>'; }).join('') + '</div>'
      + '<div class="fit-parts fit-parts-card">' + fitPartsText(f) + '</div>'
      + '<div class="notice-foot">' + ddayBadge(n.deadline)
      + '<div class="notice-actions"><button type="button" class="btn btn-primary btn-sm" data-action="analyze" data-nid="' + n.id + '">원클릭 분석</button>'
      + '<button type="button" class="btn btn-soft btn-sm" data-action="fav" data-nid="' + n.id + '">' + (fav ? '★ 보관됨' : '☆ 보관') + '</button>'
      + '<a class="btn btn-gold btn-sm" data-action="proposal" data-nid="' + n.id + '" href="' + esc(purl) + '" target="_blank" rel="noopener">제안서 초안으로 보내기 →</a></div></div>'
      + '</article>';
  }

  function renderNotices() {
    var list = filteredNotices();
    $('#noticeCount').textContent = list.length + '건';
    var host = $('#noticeList');
    if (!list.length) {
      host.innerHTML = '<div class="empty-line">조건에 맞는 예시 공고가 없어요. 필터를 바꿔 보세요.</div>';
      return;
    }
    host.innerHTML = list.map(noticeCardHtml).join('');
  }

  /* ============================================================
     2) 공급처 매칭 풀 (CRM) + 자동 매칭 + 파이프라인
     ============================================================ */
  var CAT_ADJ = {
    trip: ['service', 'goods'], goods: ['it', 'service'], service: ['construction', 'goods'],
    land: ['building'], building: ['land', 'construction'], construction: ['service', 'building'], it: ['goods', 'service']
  };

  function normalizeFromData(n) {
    return {
      key: 'e:' + n.id, exampleId: n.id, isExample: true, title: n.title, agency: n.agency,
      agencyType: n.agencyType, agencyTypeName: findAgencyName(n.agencyType),
      category: n.category, categoryName: (findCat(n.category) || {}).name || '',
      region: n.region, regions: [n.region], budget: n.budget, budgetText: fmtWonShort(n.budget),
      budgetBand: budgetBand(n.budget), deadline: n.deadline, text: n.text, quals: [], route: null, proposalPoints: []
    };
  }
  function normalizeFromAnalysis(a) {
    return {
      key: 'a:' + a.id, exampleId: a.exampleId || '', isExample: !!a.exampleId, title: a.title, agency: a.agency,
      agencyType: a.agencyType, agencyTypeName: a.agencyTypeName,
      category: a.category, categoryName: a.categoryName, region: a.region, regions: a.regions || [],
      budget: a.budget, budgetText: a.budgetText, budgetBand: a.budgetBand, deadline: a.deadline,
      text: a.text, quals: a.quals || [], route: a.route, proposalPoints: a.proposalPoints || []
    };
  }
  function allMatchableNotices() {
    var out = [];
    state.analyses.forEach(function (a) { out.push(normalizeFromAnalysis(a)); });
    D.notices.forEach(function (n) { out.push(normalizeFromData(n)); });
    return out;
  }
  function noticeByKey(key) {
    var list = allMatchableNotices();
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return null;
  }

  function getSupplierPool(includeInactiveOwn) {
    var pool = [];
    state.ownCaps.forEach(function (c) {
      if (!c.active && !includeInactiveOwn) return;
      pool.push({
        id: c.id, name: c.name, own: true, categories: c.categories, regions: c.regions,
        keywords: c.keywords, license: c.keywords.join(', '), status: c.active ? '활성' : '휴면', desc: c.desc, icon: c.icon
      });
    });
    state.suppliers.forEach(function (s) {
      var kw = String(s.license || '').split(/[,，/·]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 2; });
      pool.push({ id: s.id, name: s.name, own: false, categories: [s.category], regions: s.regions, keywords: kw, license: s.license || '', memo: s.memo || '', status: s.status });
    });
    return pool;
  }

  function matchScore(notice, sup) {
    var cat = 0;
    if (sup.categories.indexOf(notice.category) >= 0) cat = 40;
    else if ((CAT_ADJ[notice.category] || []).some(function (c) { return sup.categories.indexOf(c) >= 0; })) cat = 15;
    var reg = 0;
    if ((sup.regions || []).indexOf('전국') >= 0) reg = 25;
    else if (notice.region && (sup.regions || []).indexOf(notice.region) >= 0) reg = 25;
    else if ((notice.regions || []).some(function (r) { return (sup.regions || []).indexOf(r) >= 0; })) reg = 25;
    var hay = ((notice.text || '') + ' ' + (notice.title || '') + ' ' + (notice.quals || []).map(function (q) { return q.key; }).join(' ')).toLowerCase();
    var hits = 0;
    (sup.keywords || []).forEach(function (k) {
      k = String(k || '').trim();
      if (k.length < 2) return;
      if (hay.indexOf(k.toLowerCase()) >= 0) hits++;
    });
    var kw = Math.min(25, hits * 6);
    var st = sup.own ? (sup.status === '활성' ? 10 : -100) : (sup.status === '활성' ? 10 : sup.status === '검토중' ? 4 : -10);
    var score = Math.max(0, Math.min(100, cat + reg + kw + st));
    return { score: score, cat: cat, reg: reg, kw: kw, st: Math.max(0, st), hits: hits };
  }

  function matchNoticeSelectOptions() {
    var all = allMatchableNotices();
    var html = '';
    var analyses = all.filter(function (n) { return n.key.indexOf('a:') === 0; });
    var examples = all.filter(function (n) { return n.key.indexOf('e:') === 0; });
    if (analyses.length) {
      html += '<optgroup label="내가 분석한 공고">';
      analyses.forEach(function (n) { html += '<option value="' + n.key + '">' + (n.isExample ? '[예시] ' : '') + esc(n.title) + '</option>'; });
      html += '</optgroup>';
    }
    html += '<optgroup label="예시 공고 21건 (예시 데이터)">';
    examples.forEach(function (n) { html += '<option value="' + n.key + '">' + esc(n.title) + '</option>'; });
    html += '</optgroup>';
    return html;
  }

  function renderMatchNoticeSelect(preferKey) {
    var sel = $('#matchNotice');
    if (!sel) return;
    var prev = preferKey || sel.value;
    sel.innerHTML = matchNoticeSelectOptions();
    var options = $$('option', sel).map(function (o) { return o.value; });
    if (prev && options.indexOf(prev) >= 0) sel.value = prev;
    else if (options.indexOf('e:ex-service-1') >= 0) sel.value = 'e:ex-service-1';
    else if (options.length) sel.value = options[0];
  }

  function renderMatchNoticeSelect_safe() { renderMatchNoticeSelect(); }

  function refreshMatch() {
    var sel = $('#matchNotice');
    if (!sel) return;
    var notice = noticeByKey(sel.value);
    var info = $('#matchInfo');
    var host = $('#matchList');
    if (!notice) {
      info.innerHTML = '매칭할 공고를 선택해 주세요.';
      host.innerHTML = '';
      return;
    }
    var cat = notice.category ? findCat(notice.category) : null;
    info.innerHTML = '<b>' + (notice.isExample ? '[예시 데이터] ' : '') + esc(notice.title) + '</b><br>'
      + esc(notice.agency) + ' · ' + esc(cat ? cat.name : '분류 보류') + ' · ' + esc(notice.budgetText || '예산 미기재') + ' · 마감 ' + esc(notice.deadline || '일정 확인') + ' (' + esc(ddayLabel(notice.deadline)) + ')';
    var pool = getSupplierPool(false);
    if (!pool.length) {
      host.innerHTML = '<div class="empty-line">등록된 공급처가 없어요. 내 보유 역량을 켜거나 외부 협력 공급처를 등록해 주세요.</div>';
      return;
    }
    var matched = pool.map(function (s) { return { sup: s, m: matchScore(notice, s) }; });
    matched.sort(function (a, b) { return b.m.score - a.m.score; });
    host.innerHTML = matched.map(function (x) {
      var s = x.sup, m = x.m;
      var meta = s.own ? '내 직접 보유 공급역량 · ' + s.status : '외부 협력 공급처 · ' + s.status;
      return '<div class="match-card" data-sid="' + esc(s.id) + '">'
        + '<div class="match-top"><div class="match-score" style="--p:' + m.score + '%"><b>' + m.score + '%</b></div>'
        + '<div class="match-name"><strong>' + esc(s.name) + '</strong><span>' + esc(meta) + '</span></div></div>'
        + '<div class="match-bk">'
        + '<div class="bk"><span>카테고리</span><i><span style="width:' + Math.round(m.cat / 40 * 100) + '%"></span></i><b>' + m.cat + '/40</b></div>'
        + '<div class="bk"><span>지역</span><i><span style="width:' + Math.round(m.reg / 25 * 100) + '%"></span></i><b>' + m.reg + '/25</b></div>'
        + '<div class="bk"><span>면허·키워드</span><i><span style="width:' + Math.round(m.kw / 25 * 100) + '%"></span></i><b>' + m.kw + '/25</b></div>'
        + '<div class="bk"><span>상태</span><i><span style="width:' + Math.round(m.st / 10 * 100) + '%"></span></i><b>' + m.st + '/10</b></div>'
        + '</div>'
        + '<div class="match-actions"><button type="button" class="btn btn-primary btn-sm" data-mact="add" data-sid="' + esc(s.id) + '">매칭 파이프라인에 추가</button></div>'
        + '</div>';
    }).join('');
  }

  function renderOwnCaps() {
    var host = $('#ownCaps');
    host.innerHTML = state.ownCaps.map(function (c) {
      var catNames = c.categories.map(function (id) { var cc = findCat(id); return cc ? cc.short : id; }).join(', ');
      return '<div class="own-cap' + (c.active ? '' : ' off') + '" data-oid="' + c.id + '">'
        + '<div class="own-top"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#' + c.icon + '"/></svg><strong>' + esc(c.name) + '</strong>'
        + '<label class="switch"><input type="checkbox" data-ocap="' + c.id + '"' + (c.active ? ' checked' : '') + '><span>사용</span></label></div>'
        + '<p class="own-desc">' + esc(c.desc) + '</p>'
        + '<div class="own-meta">카테고리: ' + esc(catNames) + ' · 가능 지역: ' + esc(c.regions.join(', ')) + '</div>'
        + '</div>';
    }).join('');
  }

  function parseRegionsInput(str) {
    var map = { '경기도': '경기', '경상북도': '경북', '경상남도': '경남', '충청북도': '충북', '충청남도': '충남', '전라북도': '전북', '전라남도': '전남', '강원특별자치도': '강원', '전북특별자치도': '전북', '제주특별자치도': '제주' };
    var valid = D.regions.concat(['전국']);
    var parts = String(str || '').split(/[,，/·\s]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var out = [];
    parts.forEach(function (p) {
      var v = map[p] || p;
      if (valid.indexOf(v) >= 0 && out.indexOf(v) < 0) out.push(v);
    });
    if (!out.length) out.push('전국');
    return out;
  }

  function renderSupList() {
    var host = $('#supList');
    $('#supCount').textContent = state.suppliers.length + '곳';
    if (!state.suppliers.length) {
      host.innerHTML = '<div class="empty-line">아직 등록한 외부 협력 공급처가 없어요. 위 폼에서 첫 공급처를 등록해 보세요.</div>';
      return;
    }
    host.innerHTML = state.suppliers.map(function (s) {
      var cat = findCat(s.category);
      var stCls = s.status === '활성' ? '' : s.status === '검토중' ? ' wait' : ' sleep';
      return '<div class="sup-card" data-sid="' + esc(s.id) + '">'
        + '<div class="sup-top"><strong>' + esc(s.name) + '</strong><span class="status-badge' + stCls + '">' + esc(s.status) + '</span></div>'
        + '<div class="sup-line"><b>카테고리</b> ' + esc(cat ? cat.name : s.category) + ' · <b>지역</b> ' + esc((s.regions || []).join(', ') || '미기재') + '</div>'
        + '<div class="sup-line"><b>면허·실적</b> ' + esc(s.license || '미기재') + '</div>'
        + (s.memo ? '<div class="sup-line"><b>메모</b> ' + esc(s.memo) + '</div>' : '')
        + '<div class="sup-actions"><button type="button" class="btn btn-soft btn-sm" data-sact="edit" data-sid="' + esc(s.id) + '">수정</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-sact="delete" data-sid="' + esc(s.id) + '">삭제</button></div></div>';
    }).join('');
  }

  function resetSupForm() {
    $('#supEditId').value = '';
    $('#supForm').reset();
    $('#supRegions').value = '경북';
    $('#supStatus').value = '활성';
    $('#btnSupAdd').textContent = '공급처 등록';
    $('#btnSupCancel').hidden = true;
  }

  function renderPipeline() {
    var host = $('#pipelineBoard');
    if (!host) return;
    $('#pipeCount').textContent = state.pipeline.length + '건';
    host.innerHTML = STAGES.map(function (stage, idx) {
      var items = state.pipeline.filter(function (p) { return p.stage === stage; });
      var inner = items.length ? items.map(function (p) {
        return '<div class="pipe-item" data-pid="' + p.id + '"><strong>' + esc(p.noticeTitle) + '</strong><small>' + esc(p.supplierName) + ' · 적합도 ' + p.score + '%</small>'
          + '<div class="pipe-btns">'
          + (idx > 0 ? '<button type="button" data-pact="prev" data-pid="' + p.id + '">← 이전</button>' : '')
          + (idx < STAGES.length - 1 ? '<button type="button" data-pact="next" data-pid="' + p.id + '">다음 →</button>' : '')
          + '<button type="button" data-pact="delete" data-pid="' + p.id + '">삭제</button></div></div>';
      }).join('') : '<div class="pipe-empty">비어 있음</div>';
      return '<div class="pipe-col" data-stage="' + stage + '"><h4>' + stage + ' <span>' + items.length + '</span></h4>' + inner + '</div>';
    }).join('');
  }

  function addPipeline(supplierId) {
    var notice = noticeByKey($('#matchNotice').value);
    if (!notice) { toast('먼저 매칭할 공고를 선택해 주세요.'); return; }
    var pool = getSupplierPool(false);
    var sup = pool.filter(function (s) { return s.id === supplierId; })[0];
    if (!sup) return;
    var dup = state.pipeline.some(function (p) { return p.supplierId === supplierId && p.noticeKey === notice.key && p.stage !== '완료'; });
    if (dup) { toast('이미 파이프라인에 있는 매칭이에요.'); return; }
    var m = matchScore(notice, sup);
    state.pipeline.push({
      id: uid('mp'), noticeKey: notice.key, noticeTitle: notice.title, noticeCategory: notice.category || '',
      supplierId: supplierId, supplierName: sup.name, score: m.score, stage: '발굴', createdAt: new Date().toISOString()
    });
    save();
    renderPipeline();
    renderHomeStats();
    toast('매칭 파이프라인에 추가했어요 (발굴 단계).');
  }

  /* ============================================================
     3) 수익 4트랙 시뮬레이터
     ============================================================ */
  function realtorCapRate(type, property, deal, customCap) {
    if (property !== '주택') return clamp(customCap, 0, 5);
    var table = type === '임대차'
      ? [[0, 50000000, 0.5], [50000000, 200000000, 0.4], [200000000, 900000000, 0.3], [900000000, Infinity, 0.2]]
      : [[0, 50000000, 0.6], [50000000, 200000000, 0.5], [200000000, 900000000, 0.4], [900000000, 1200000000, 0.5], [1200000000, 1500000000, 0.6], [1500000000, Infinity, 0.7]];
    for (var i = 0; i < table.length; i++) if (deal >= table[i][0] && deal < table[i][1]) return table[i][2];
    return 0.4;
  }

  function computeRevenue(rev) {
    var r = rev.realtor;
    var deal = r.type === '임대차' ? (num(r.deposit) + num(r.monthly) * 100) : num(r.price);
    var capRate = realtorCapRate(r.type, r.property, deal, num(r.customCap));
    var capAmount = deal * capRate / 100;
    var neg = clamp(num(r.neg), 0, 100);
    var fee = Math.round(capAmount * neg / 100);
    var rCount = Math.max(0, num(r.count));
    var realtor = { deal: deal, capRate: capRate, capAmount: Math.round(capAmount), neg: neg, fee: fee, half: Math.round(fee / 2), vat: Math.round(fee * 0.1), monthly: fee * rCount, count: rCount };

    var d = rev.direct;
    var estimate = num(d.estimate);
    var bid = clamp(num(d.bid), 0, 100);
    var costRate = clamp(num(d.cost), 0, 100);
    var adminRate = clamp(num(d.admin), 0, 100);
    var dCount = Math.max(0, num(d.count));
    var win = Math.round(estimate * bid / 100);
    var cost = Math.round(win * costRate / 100);
    var admin = Math.round(win * adminRate / 100);
    var profit = win - cost - admin;
    var direct = { estimate: estimate, bid: bid, win: win, cost: cost, admin: admin, profit: profit, margin: win ? profit / win * 100 : 0, monthly: profit * dCount, count: dCount };

    var s = rev.saas;
    var subs0 = Math.max(0, num(s.subs));
    var sFee = Math.max(0, num(s.fee));
    var churn = clamp(num(s.churn), 0, 100) / 100;
    var add = Math.max(0, num(s.newSubs));
    var cur = subs0;
    var total12 = 0;
    var m12rev = 0;
    var m12subs = subs0;
    for (var m = 1; m <= 12; m++) {
      var revM = cur * sFee;
      total12 += revM;
      if (m === 12) { m12rev = revM; m12subs = cur; }
      cur = cur * (1 - churn) + add;
    }
    var saas = { subs0: subs0, fee: sFee, churn: churn * 100, newSubs: add, first: subs0 * sFee, subs12: Math.round(m12subs), month12: Math.round(m12rev), total12: Math.round(total12), monthly: Math.round(m12rev) };

    var c = rev.consortium;
    var budget = num(c.budget);
    var share = clamp(num(c.share), 0, 100);
    var cFeeRate = clamp(num(c.fee), 0, 100);
    var cCount = Math.max(0, num(c.count));
    var shareRev = Math.round(budget * share / 100);
    var consult = Math.round(budget * cFeeRate / 100);
    var perDeal = shareRev + consult;
    var annual = perDeal * cCount;
    var consortium = { budget: budget, share: share, feeRate: cFeeRate, shareRev: shareRev, consult: consult, perDeal: perDeal, count: cCount, annual: annual, monthly: Math.round(annual / 12) };

    var tracks = [
      { id: 'realtor', short: '① 부동산 중개', color: '#fb7185', monthly: realtor.monthly },
      { id: 'direct', short: '② 직접 공급', color: '#10b981', monthly: direct.monthly },
      { id: 'saas', short: '③ SaaS 구독', color: '#0ea5e9', monthly: saas.monthly },
      { id: 'consortium', short: '④ 공동수급', color: '#f59e0b', monthly: consortium.monthly }
    ];
    var totalMonthly = tracks.reduce(function (a, t) { return a + t.monthly; }, 0);
    return { realtor: realtor, direct: direct, saas: saas, consortium: consortium, tracks: tracks, totalMonthly: totalMonthly, totalAnnual: totalMonthly * 12 };
  }

  function outRow(label, valueHtml, cls) {
    return '<div class="out-row' + (cls ? ' ' + cls : '') + '"><span>' + esc(label) + '</span><b>' + valueHtml + '</b></div>';
  }

  function buildBars(tracks) {
    var max = Math.max.apply(null, tracks.map(function (t) { return t.monthly; }).concat([1]));
    var rows = tracks.map(function (t, i) {
      var y = 14 + i * 43;
      var w = Math.max(2, Math.round(t.monthly / max * 270));
      return '<text x="0" y="' + (y + 15) + '" font-size="11.5" font-weight="800" fill="#35536c">' + esc(t.short) + '</text>'
        + '<rect x="106" y="' + y + '" width="270" height="20" rx="10" fill="#e3f0f9"/>'
        + '<rect x="106" y="' + y + '" width="' + w + '" height="20" rx="10" fill="' + t.color + '"/>'
        + '<text x="384" y="' + (y + 15) + '" font-size="10.5" font-weight="800" fill="#0f2a43">' + esc(fmtCompact(t.monthly)) + '</text>';
    }).join('');
    return '<svg viewBox="0 0 480 188" role="img" aria-label="4트랙 월 환산 막대 차트">' + rows + '</svg>';
  }

  function buildDonut(tracks, total) {
    var R = 52;
    var C = 2 * Math.PI * R;
    var segs = '';
    var offset = 0;
    if (total > 0) {
      tracks.forEach(function (t) {
        var len = (t.monthly / total) * C;
        if (len <= 0) return;
        segs += '<circle cx="80" cy="80" r="' + R + '" fill="none" stroke="' + t.color + '" stroke-width="20" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 80 80)"/>';
        offset += len;
      });
    } else {
      segs = '<circle cx="80" cy="80" r="' + R + '" fill="none" stroke="#e3f0f9" stroke-width="20"/>';
    }
    return '<svg viewBox="0 0 160 160" role="img" aria-label="4트랙 수익 비중 도넛 차트">' + segs
      + '<text x="80" y="76" text-anchor="middle" font-size="10" font-weight="800" fill="#5b7186">월 합계</text>'
      + '<text x="80" y="93" text-anchor="middle" font-size="13" font-weight="900" fill="#0f2a43">' + esc(fmtCompact(total)) + '</text></svg>';
  }

  function renderRevenue() {
    var res = computeRevenue(state.revenue);
    var r = res.realtor;
    $('#outRealtor').innerHTML =
      outRow('거래금액', fmtWon(r.deal)) +
      outRow('적용 상한요율', r.capRate + '%') +
      outRow('상한요율 내 협의율', r.neg + '%') +
      outRow('중개보수 (총액)', fmtWon(r.fee), 'big') +
      outRow('당사자별 참고(각 1/2)', fmtWon(r.half)) +
      outRow('부가세(별도)', fmtWon(r.vat)) +
      outRow('월 환산 (×' + r.count + '건)', fmtWon(r.monthly), 'net') +
      '<div class="out-note">주택(매매·임대차)은 공인중개사법 시행규칙 법정 상한요율 기준의 참고치입니다. 비주택(토지·건물)은 지자체 조례 요율을 입력하세요. 임대차 거래금액 = 보증금 + 월세×100. 최신 요율은 공인중개사협회·지자체에서 확인하세요.</div>';

    var d = res.direct;
    $('#outDirect').innerHTML =
      outRow('예상 낙찰금액', fmtWon(d.win), 'big') +
      outRow('원가 (' + d.bid + '% 투찰 기준)', fmtWon(d.cost)) +
      outRow('일반관리비', fmtWon(d.admin)) +
      outRow('예상 순이익', fmtWon(d.profit), d.profit >= 0 ? 'net' : 'warn') +
      outRow('순익률', d.margin.toFixed(1) + '%') +
      outRow('월 환산 (×' + d.count + '건)', fmtWon(d.monthly), 'net') +
      '<div class="out-note">추정가 × 투찰률 = 예상 낙찰금액. 원가율·일반관리비율은 사용자 가정치입니다(부가세·보증금·수수료 별도).</div>';

    var s = res.saas;
    $('#outSaas').innerHTML =
      outRow('첫 달 매출', fmtWon(s.first)) +
      outRow('12개월차 구독자', fmtNum(s.subs12) + '명') +
      outRow('12개월차 월 매출', fmtWon(s.month12), 'big') +
      outRow('12개월 누적 매출', fmtWon(s.total12)) +
      outRow('월 해지율', s.churn.toFixed(1) + '%') +
      '<div class="out-note">매월 (구독자 × (1 − 해지율) + 신규 구독자)로 계산합니다. B2B 조달 의도 분석·리드 정보 구독(SaaS) 모델 가정입니다.</div>';

    var c = res.consortium;
    $('#outConsortium').innerHTML =
      outRow('내 지분 예상 매출 (' + c.share + '%)', fmtWon(c.shareRev)) +
      outRow('컨설팅 수수료 (' + c.feeRate + '%)', fmtWon(c.consult)) +
      outRow('건당 합계', fmtWon(c.perDeal), 'big') +
      outRow('연 합계 (×' + c.count + '건)', fmtWon(c.annual)) +
      outRow('월 환산 (연 ÷ 12)', fmtWon(c.monthly), 'net') +
      '<div class="out-note">지분 매출은 매출(수익) 기준이며 원가·세금은 별도입니다. 정식 공동수급협정서를 제출한 실제 역할·지분만 인정됩니다.</div>';

    $('#sumMonthly').textContent = fmtWon(res.totalMonthly);
    $('#sumAnnual').textContent = fmtWon(res.totalAnnual);
    $('#revBars').innerHTML = buildBars(res.tracks);
    $('#revDonut').innerHTML = buildDonut(res.tracks, res.totalMonthly);
    $('#revLegend').innerHTML = res.tracks.map(function (t) {
      return '<div><i style="background:' + t.color + '"></i>' + esc(t.short) + '<span class="lg-val">' + esc(fmtWonShort(t.monthly)) + '</span></div>';
    }).join('');
  }

  function revenueInputIds() {
    return ['rvType', 'rvProperty', 'rvPrice', 'rvDeposit', 'rvMonthly', 'rvCustomCap', 'rvNeg', 'rvCount',
      'dcEstimate', 'dcBid', 'dcCost', 'dcAdmin', 'dcCount',
      'ssSubs', 'ssFee', 'ssChurn', 'ssNew',
      'csBudget', 'csShare', 'csFee', 'csCount'];
  }
  function fillRevenueInputs() {
    var r = state.revenue;
    $('#rvType').value = r.realtor.type;
    $('#rvProperty').value = r.realtor.property;
    $('#rvPrice').value = r.realtor.price;
    $('#rvDeposit').value = r.realtor.deposit;
    $('#rvMonthly').value = r.realtor.monthly;
    $('#rvCustomCap').value = r.realtor.customCap;
    $('#rvNeg').value = r.realtor.neg;
    $('#rvCount').value = r.realtor.count;
    $('#dcEstimate').value = r.direct.estimate;
    $('#dcBid').value = r.direct.bid;
    $('#dcCost').value = r.direct.cost;
    $('#dcAdmin').value = r.direct.admin;
    $('#dcCount').value = r.direct.count;
    $('#ssSubs').value = r.saas.subs;
    $('#ssFee').value = r.saas.fee;
    $('#ssChurn').value = r.saas.churn;
    $('#ssNew').value = r.saas.newSubs;
    $('#csBudget').value = r.consortium.budget;
    $('#csShare').value = r.consortium.share;
    $('#csFee').value = r.consortium.fee;
    $('#csCount').value = r.consortium.count;
    updateRealtorVisibility();
  }
  function updateRealtorVisibility() {
    var type = $('#rvType').value;
    var prop = $('#rvProperty').value;
    var isLease = type === '임대차';
    $('#rvPriceField').hidden = isLease;
    $('#rvDepositField').hidden = !isLease;
    $('#rvMonthlyField').hidden = !isLease;
    $('#rvCustomCapField').hidden = prop !== '비주택';
    $('#rvNegVal').textContent = $('#rvNeg').value + '%';
  }
  function readRevenueInputs() {
    var r = state.revenue;
    r.realtor = { type: $('#rvType').value, property: $('#rvProperty').value, price: num($('#rvPrice').value), deposit: num($('#rvDeposit').value), monthly: num($('#rvMonthly').value), customCap: num($('#rvCustomCap').value), neg: num($('#rvNeg').value), count: num($('#rvCount').value) };
    r.direct = { estimate: num($('#dcEstimate').value), bid: num($('#dcBid').value), cost: num($('#dcCost').value), admin: num($('#dcAdmin').value), count: num($('#dcCount').value) };
    r.saas = { subs: num($('#ssSubs').value), fee: num($('#ssFee').value), churn: num($('#ssChurn').value), newSubs: num($('#ssNew').value) };
    r.consortium = { budget: num($('#csBudget').value), share: num($('#csShare').value), fee: num($('#csFee').value), count: num($('#csCount').value) };
  }

  /* ============================================================
     4) 제안·중개 문서함
     ============================================================ */
  var DOC_TYPES = {
    supplier: '공급처 제안 안내문',
    opinion: '기관 사전규격 의견서 초안',
    listing: '부동산 매물 제안 요약서',
    consortium: '공동수급(컨소시엄) 역할 분담 메모'
  };

  function docSupplierById(id) {
    var pool = getSupplierPool(true);
    for (var i = 0; i < pool.length; i++) if (pool[i].id === id) return pool[i];
    return null;
  }

  function renderDocNoticeSelect(preferKey) {
    var sel = $('#docNotice');
    if (!sel) return;
    var prev = preferKey || sel.value || state.docs.noticeKey;
    sel.innerHTML = matchNoticeSelectOptions();
    var options = $$('option', sel).map(function (o) { return o.value; });
    if (prev && options.indexOf(prev) >= 0) sel.value = prev;
    else if (state.docs.noticeKey && options.indexOf(state.docs.noticeKey) >= 0) sel.value = state.docs.noticeKey;
    else if (options.indexOf('e:ex-service-1') >= 0) sel.value = 'e:ex-service-1';
    else if (options.length) sel.value = options[0];
  }

  function renderDocSupplierSelect() {
    var sel = $('#docSupplier');
    if (!sel) return;
    var prev = sel.value || state.docs.supplierId;
    var html = '<optgroup label="내 직접 보유 공급역량">';
    state.ownCaps.forEach(function (c) {
      html += '<option value="' + c.id + '">' + esc(c.name) + (c.active ? '' : ' (휴면)') + '</option>';
    });
    html += '</optgroup>';
    if (state.suppliers.length) {
      html += '<optgroup label="외부 협력 공급처">';
      state.suppliers.forEach(function (s) { html += '<option value="' + esc(s.id) + '">' + esc(s.name) + ' · ' + esc(findCat(s.category) ? findCat(s.category).short : s.category) + '</option>'; });
      html += '</optgroup>';
    }
    sel.innerHTML = html;
    var options = $$('option', sel).map(function (o) { return o.value; });
    if (prev && options.indexOf(prev) >= 0) sel.value = prev;
    else if (options.indexOf('own-security') >= 0) sel.value = 'own-security';
    else if (options.length) sel.value = options[0];
  }

  function buildDocText(dtype, n, s, sc) {
    var dateStr = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
    var dday = n.deadline ? ddayLabel(n.deadline) : '일정 확인';
    var footer = '\n\n────────────────────────────────\n※ 본 문서는 「공공수요 1번지」 규칙 기반 분석으로 만든 초안입니다. 실제 공고 내용·자격·마감은 발주기관 공식 공고문에서 최종 확인하세요.';
    var regionsText = (n.regions && n.regions.length) ? n.regions.join('· ') : '미기재';
    var supRegions = (s.regions && s.regions.length) ? s.regions.join(', ') : '미기재';
    var points = (n.proposalPoints && n.proposalPoints.length) ? n.proposalPoints.slice(0, 3).map(function (p, i) { return (i + 1) + '. ' + p; }).join('\n') : '1. 공고 요구사항에 맞춘 견적과 일정을 회신해 주세요.';
    var qualsText = (n.quals && n.quals.length) ? n.quals.map(function (q) { return q.key; }).join(', ') : '별도 자격 키워드 미확인 — 공고문 기준으로 검토 부탁드립니다.';

    if (dtype === 'supplier') {
      return [
        '[공급처 제안 안내문]',
        '제목: [' + n.title + '] 관련 공급 제안 안내',
        '',
        '안녕하세요, ' + s.name + ' 담당자님.',
        '「공공수요 1번지」 공공조달 매칭 담당입니다. 아래 공고에 ' + s.name + '님의 역량이 적합해 연락드립니다.',
        '',
        '■ 공고 개요',
        '- 공고명: ' + n.title,
        '- 발주기관: ' + n.agency + ' (' + n.agencyTypeName + ')',
        '- 지역: ' + regionsText,
        '- 수요 카테고리: ' + (n.categoryName || '분류 보류'),
        '- 추정 예산: ' + (n.budgetText || '미기재'),
        '- 마감: ' + (n.deadline || '미기재') + ' (' + dday + ')',
        '- 추천 경로: ' + (n.route && n.route.primary ? n.route.primary.name : '외부 공급처 매칭'),
        '',
        '■ 왜 ' + s.name + '인가요',
        '- 적합도: ' + sc + '%',
        '- 보유 역량/면허: ' + (s.license || '미기재'),
        '- 가능 지역: ' + supRegions,
        '',
        '■ 제안 포인트',
        points,
        '',
        '■ 확인 부탁드립니다',
        '- 참여 의사 회신 (공고 마감 ' + (n.deadline || '일정') + ' 이전)',
        '- 면허·실적 증빙 보유 여부',
        '- 예상 견적·투입 인력·일정',
        '',
        '감사합니다.',
        dateStr + ' · 공공수요 1번지 매칭 데스크' + footer
      ].join('\n');
    }
    if (dtype === 'opinion') {
      return [
        '[기관 사전규격 의견서 초안]',
        '수신: ' + n.agency + ' (' + n.agencyTypeName + ')',
        '제목: 「' + n.title + '」 사전규격 공개 의견 제출',
        '',
        '1. 공고 개요',
        '- 사업명: ' + n.title,
        '- 발주기관: ' + n.agency,
        '- 분야(수요 카테고리): ' + (n.categoryName || '분류 보류'),
        '- 추정 예산: ' + (n.budgetText || '미기재') + (n.budgetBand ? ' (' + n.budgetBand + ')' : ''),
        '- 마감: ' + (n.deadline || '미기재') + ' (' + dday + ')',
        '',
        '2. 검토 의견 요약',
        '- 규격·과업 내용: ' + ((n.proposalPoints && n.proposalPoints[0]) ? n.proposalPoints[0] : '과업지시서의 요구사항을 공급 가능 범위에서 검토했습니다.'),
        '- 자격 요건: ' + qualsText + ' 요건을 확인했습니다.',
        '- ' + s.name + ' 검토 의견: 관련 면허·실적(' + (s.license || '보유 역량') + ')을 기준으로 참여 가능성을 검토했습니다.',
        '',
        '3. 제안 사항',
        '1) 과업 범위와 산출물을 명확히 해 주시기 바랍니다.',
        '2) 지역 제한·공동수급 허용 여부를 사전규격 단계에서 명시해 주시기 바랍니다.',
        '3) 제출 서류와 평가 기준(정량·정성 배점)을 공개해 주시기 바랍니다.',
        '',
        '4. 문의처',
        '- 제출자: ' + s.name + ' / 회신: ' + (s.memo || '담당자 연락처 기입'),
        '',
        '※ 사전규격 의견은 공식 채널(나라장터 사전규격 공개 의견 등)을 통해서만 제출합니다.',
        dateStr + footer
      ].join('\n');
    }
    if (dtype === 'listing') {
      return [
        '[부동산 매물 제안 요약서]',
        '제목: 「' + n.title + '」 ' + s.name + ' 매물 제안 요약',
        '',
        '1. 공고 요약',
        '- 공고명: ' + n.title,
        '- 발주기관: ' + n.agency + ' (' + n.agencyTypeName + ')',
        '- 수요 카테고리: ' + (n.categoryName || '분류 보류'),
        '- 지역: ' + regionsText,
        '- 예산: ' + (n.budgetText || '미기재'),
        '- 마감: ' + (n.deadline || '미기재') + ' (' + dday + ')',
        '',
        '2. 중개 방식',
        '- 공인중개사 등록 사무소 정식 중개 — 법정 보수 범위 내에서 중개합니다.',
        '- 중개사무소: ' + s.name + ' (보유 역량: ' + (s.license || '공인중개사 정식 중개') + ')',
        '- 가능 지역: ' + supRegions,
        '',
        '3. 매물 제안 항목 (해당 항목을 기입)',
        '- 소재지: ',
        '- 면적: 대지 ___㎡ / 건물 ___㎡',
        '- 용도·지목: ',
        '- 권리관계: 등기부상 소유자 확인 · 근저당 ___ · 가압류 등 유무',
        '- 가격: ___원 / 보증금 ___원 · 월세 ___원',
        '- 입주·인도 가능일: ',
        '- 특이사항(층고·주차·진입로·토지이용계획): ',
        '',
        '4. 확인 사항',
        '- 토지이용계획확인서, 등기사항전부증명서, 건축물대장 등 공부 확인 후 제안합니다.',
        '- 중개보수는 거래금액과 상한요율 범위 내 협의율로 정하며, 계산 결과는 수익 4트랙 시뮬레이터를 참고하세요.',
        '- 적합도: ' + sc + '% (지역·카테고리·키워드 기준)',
        dateStr + footer
      ].join('\n');
    }
    return [
      '[공동수급(컨소시엄) 역할 분담 메모]',
      '제목: 「' + n.title + '」 공동수급 역할 분담 메모(초안)',
      '',
      '1. 공고 개요',
      '- 공고명: ' + n.title,
      '- 발주기관: ' + n.agency + ' (' + n.agencyTypeName + ')',
      '- 수요 카테고리: ' + (n.categoryName || '분류 보류'),
      '- 추정 예산: ' + (n.budgetText || '미기재'),
      '- 마감: ' + (n.deadline || '미기재') + ' (' + dday + ')',
      '',
      '2. 참여 구성 (안)',
      '- 대표사: [대표사명] — 자격·실적 총괄, 발주기관 창구',
      '- 참여사: ' + s.name + ' — 담당 분야: ' + (n.categoryName || '분류 보류') + ' / 보유 역량: ' + (s.license || '보유 실적 기입') + ' / 가능 지역: ' + supRegions,
      '- 지분율(안): 대표사 ___% / 참여사 ___% (합계 100%)',
      '',
      '3. 역할 분담',
      '- 설계·기획: ',
      '- 시공·납품·운영: ',
      '- 인허가·품질·안전: ',
      '- 정산·하도급: 적법한 하도급 계약과 대금 지급 계좌로 정산',
      '',
      '4. 실적 배분·협정서 체크',
      '- [ ] 공동수급협정서(공동수급표준협정서) 작성·제출',
      '- [ ] 공동수급 구성원 각각의 자격요건 충족 여부 확인',
      '- [ ] 실적 배분 비율 합의(공고 기준 준수)',
      '- [ ] 대표사 자격·지분 한도(공고문 기준) 확인',
      '- [ ] 위임 사항·의사결정 절차·분쟁 해결 조항 명시',
      '- [ ] 보안서약·비밀유지 조항 확인',
      '',
      '5. 예상 수익 (시뮬레이터 연동)',
      '- 내 지분율 ___% 기준 지분 매출: 계약금액 × 지분율',
      '- 컨설팅 수수료: ___%',
      '- 수익 4트랙 시뮬레이터에서 지분율·수수료율을 조정해 확인하세요.',
      '',
      '※ 공동수급은 서류상 위장 구성이 아닌 실제 역할·지분이 있는 정식 공동수급만 진행합니다.',
      dateStr + footer
    ].join('\n');
  }

  function updateDocMeta(notice, sup, sc) {
    if (!notice || !sup) { $('#docMeta').textContent = '공고와 공급처를 선택해 주세요.'; return; }
    $('#docMeta').innerHTML = '<b>유형</b> ' + esc(DOC_TYPES[state.docs.dtype] || '') + ' · <b>공고</b> ' + (notice.isExample ? '[예시 데이터] ' : '') + esc(notice.title) + ' · <b>공급처</b> ' + esc(sup.name) + ' · <b>적합도</b> ' + sc + '%';
  }

  function regenerateDoc(showToast) {
    var key = $('#docNotice').value;
    var sid = $('#docSupplier').value;
    var notice = noticeByKey(key);
    var sup = docSupplierById(sid);
    if (!notice || !sup) return;
    var sc = matchScore(notice, sup).score;
    var text = buildDocText(state.docs.dtype, notice, sup, sc);
    $('#docText').value = text;
    state.docs = { noticeKey: key, supplierId: sid, dtype: state.docs.dtype, text: text };
    save();
    $('#docStatus').textContent = '자동 저장됨 · ' + timeStr();
    updateDocMeta(notice, sup, sc);
    if (showToast) toast('문서 초안을 만들었어요.');
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { fallbackCopy(text, okMsg); });
    } else fallbackCopy(text, okMsg);
  }
  function fallbackCopy(text, okMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast(okMsg);
    } catch (e) { toast('복사에 실패했어요.'); }
  }

  function openPrint() {
    var text = $('#docText').value.trim();
    if (!text) { toast('먼저 문서 초안을 만드세요.'); return; }
    var title = DOC_TYPES[state.docs.dtype] || '문서 초안';
    var safe = esc(text);
    var sheet = '<div class="a4-sheet"><h3>' + esc(title) + '</h3>' + safe + '</div>';
    $('#printSheet').innerHTML = sheet;
    $('#printArea').innerHTML = sheet;
    $('#printOverlay').hidden = false;
  }

  /* ============================================================
     5) 법적 안전선 · 비교표 · OpenAPI 가이드
     ============================================================ */
  function renderLegalChecklist() {
    var host = $('#legalChecklist');
    var done = 0;
    host.innerHTML = D.legalChecklist.map(function (item) {
      var on = !!state.checklist[item.id];
      if (on) done++;
      return '<div class="legal-item' + (on ? ' checked' : '') + '" data-lid="' + item.id + '">'
        + '<div class="legal-head"><strong>' + esc(item.topic) + '</strong>'
        + '<label><input type="checkbox" data-lid="' + item.id + '"' + (on ? ' checked' : '') + '> 확인했어요</label></div>'
        + '<div class="legal-line bad"><em>✕ 불법</em><span>' + esc(item.illegal) + '</span></div>'
        + '<div class="legal-line good"><em>✓ 합법</em><span>' + esc(item.legal) + '</span></div>'
        + '</div>';
    }).join('');
    $('#legalDone').textContent = done + '/' + D.legalChecklist.length;
  }

  function renderCompare() {
    var groupLabel = { kr: '국내', os: '해외', self: '이 앱' };
    $('#compareBody').innerHTML = D.comparison.map(function (row) {
      return '<tr class="' + (row.group === 'self' ? 'self-row' : '') + '">'
        + '<td class="c-group ' + row.group + '">' + esc(groupLabel[row.group]) + '</td>'
        + '<td class="c-label">' + esc(row.label) + '</td>'
        + '<td>' + esc(row.direction) + '</td>'
        + '<td>' + esc(row.strength) + '</td>'
        + '<td>' + esc(row.weakness) + '</td>'
        + '<td>' + esc(row.diff) + '</td>'
        + '</tr>';
    }).join('');
  }

  function renderApiGuide() {
    var done = 0;
    $('#apiGuide').innerHTML = D.apiGuide.map(function (s) {
      var on = !!state.apiGuide[s.id];
      if (on) done++;
      return '<label class="api-step' + (on ? ' checked' : '') + '" data-aid="' + s.id + '">'
        + '<input type="checkbox" data-aid="' + s.id + '"' + (on ? ' checked' : '') + '>'
        + '<div><strong>' + esc(s.title) + '</strong><p>' + esc(s.desc) + '</p></div></label>';
    }).join('');
    $('#apiDone').textContent = done + '/' + D.apiGuide.length;
  }

  function renderLimits() {
    $('#limitsList').innerHTML = D.limits.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('');
  }

  function renderOfficialLinks() {
    $('#officialLinks').innerHTML = D.officialLinks.map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.name) + ' ↗</a>';
    }).join('');
  }

  /* ============================================================
     홈 · 수요 허브 렌더
     ============================================================ */
  function renderHomeStats() {
    var an = state.analyses || [];
    var direct = an.filter(function (a) { return a.route && a.route.primary && a.route.primary.id === 'direct'; }).length;
    var pending = state.pipeline.filter(function (p) { return p.stage !== '완료'; }).length;
    $('#statAnalyzed').textContent = an.length;
    $('#statDirect').textContent = direct;
    $('#statMatching').textContent = pending;
  }

  function renderHomeCats() {
    $('#homeCats').innerHTML = D.categories.map(function (c) {
      return '<button type="button" class="cat-chip" data-cat="' + c.id + '" style="border-color:' + c.color + '55;background:linear-gradient(150deg,#ffffff,' + c.color + '14)">'
        + '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#' + c.icon + '"/></svg>'
        + '<span>' + esc(c.name) + '<small>' + esc(c.desc) + '</small></span></button>';
    }).join('');
  }

  function renderSources() {
    $('#sourceGrid').innerHTML = D.sources.map(function (s) {
      return '<article class="source-card" data-source="' + s.id + '">'
        + '<div class="source-top"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#' + s.icon + '"/></svg><h4>' + esc(s.name) + '</h4></div>'
        + '<span class="source-kind">' + esc(s.kind) + '</span>'
        + '<p class="source-desc">' + esc(s.desc) + '</p>'
        + '<div class="source-foot"><span class="source-focus">' + esc(s.focus) + '</span>'
        + '<a class="source-link" href="' + esc(s.url) + '" target="_blank" rel="noopener">공식 사이트 ↗</a></div>'
        + '</article>';
    }).join('');
  }

  /* ============================================================
     LH 매입약정 · 농지은행 · 조달 공고 추천 보드 (v1.1 신규 → v1.2 · 2026-12-26 공개 확인 스냅샷)
     ============================================================ */
  function detectLhTags(raw) {
    var hits = [];
    if (/신축\s*매입\s*약정|민간\s*신축\s*매입|신축매입임대/.test(raw)) hits.push('new');
    if (/기존주택\s*매입|기존\s*주택\s*매입|구축\s*매입|매입임대\s*공고/.test(raw)) hits.push('existing');
    if (/농지은행|농지\s*매입|농지연금|공공임대용\s*농지|농지거래\s*e?음|농지\s*직거래/.test(raw)) hits.push('farmland');
    return hits;
  }

  function lhTypeName(id) {
    if (id === 'new') return '신축 매입약정';
    if (id === 'existing') return '구축·기존주택';
    if (id === 'farmland') return '농지은행';
    if (id === 'bid') return '조달 공고';
    if (id === 'sale') return '공매·매입';
    return '전체';
  }

  function lhBadgeText(key) {
    var list = (D.lhBoard && D.lhBoard.badges) || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].text;
    return key;
  }

  function lhBadgeClass(key) {
    if (key === 'notice26' || key === 'notice27') return key;
    return key;
  }

  function lhRelatedById(id) {
    var list = (D.lhBoard && D.lhBoard.related) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function lhQuickCfg() {
    return (D.lhBoard && D.lhBoard.quick) || { urgentDays: 3, urgentLabel: '마감 임박 (D-3)', regionLabel: '포항·경북', region: '경북', newLabel: '12/28 신규' };
  }

  function lhUrgentDays() {
    var q = lhQuickCfg();
    return (typeof q.urgentDays === 'number' && q.urgentDays >= 0) ? q.urgentDays : 3;
  }

  /* D-0 ~ D-3: 마감 임박, 마감 지남: 마감, D-4~D-7: D-N, 그 밖: D-N */
  function lhIsUrgent(it) {
    if (!it || !it.deadline) return false;
    var d = ddayOf(it.deadline);
    return d !== null && d >= 0 && d <= lhUrgentDays();
  }

  function lhIsPast(it) {
    if (!it || !it.deadline) return false;
    var d = ddayOf(it.deadline);
    return d !== null && d < 0;
  }

  function lhRegionMatch(it, reg) {
    if (!reg || reg === '전체' || reg === 'all') return true;
    if (!it) return false;
    if (it.region === reg) return true;
    /* '포항·경북' 빠른 필터: 경북 지역 + 제목·기관에 포항이 들어간 공고 */
    if (reg === '경북' && /포항/.test(String(it.org || '') + ' ' + String(it.title || ''))) return true;
    return false;
  }

  function lhCurrentRegion() {
    var reg = state.lhRegion || '전체';
    if (reg !== '전체' && D.regions.indexOf(reg) < 0) reg = '전체';
    return reg;
  }

  function lhMatchFilters(it, typeId, region, urgentOnly, newOnly) {
    if (typeId && typeId !== 'all' && it.types.indexOf(typeId) < 0) return false;
    if (!lhRegionMatch(it, region)) return false;
    if (urgentOnly && !lhIsUrgent(it)) return false;
    if (newOnly && !it.isNew) return false;
    return true;
  }

  function lhRank(it) {
    if (it.deadline) {
      var d = ddayOf(it.deadline);
      if (d !== null && d >= 0) return d;
      return 10000 + Math.abs(d || 0);
    }
    return 5000;
  }

  function lhSortedItems() {
    var list = (D.lhBoard && D.lhBoard.items ? D.lhBoard.items.slice() : []);
    list.sort(function (a, b) {
      /* v1.5: 2026-12-28 신규 항목(pin)을 맨 위로 고정 정렬한 뒤, 기존은 마감 임박순 */
      var pa = a.pin || 0, pb = b.pin || 0;
      if (pa !== pb) return pb - pa;
      var ra = lhRank(a), rb = lhRank(b);
      if (ra !== rb) return ra - rb;
      return String(b.posted || '').localeCompare(String(a.posted || ''));
    });
    return list;
  }

  function lhItemsByFilter(f) {
    var reg = lhCurrentRegion();
    var urgentOnly = !!state.lhUrgent;
    var newOnly = !!state.lhNew;
    return lhSortedItems().filter(function (it) { return lhMatchFilters(it, f, reg, urgentOnly, newOnly); });
  }

  function lhCardHtml(it) {
    var past = lhIsPast(it);
    var badgeCls = lhBadgeClass(it.badge);
    var html = '<article class="lh-card lh-card-' + esc(badgeCls) + (past ? ' lh-card-past' : '') + '" data-lhid="' + esc(it.id) + '">';
    html += '<div class="lh-card-top">';
    html += '<span class="lh-badge ' + esc(badgeCls) + '">' + esc(lhBadgeText(it.badge)) + '</span>';
    html += '<span class="lh-type-chip">' + esc(it.types.map(lhTypeName).join(' · ')) + '</span>';
    html += '<span class="lh-status">' + esc(past ? '마감' : it.status) + '</span>';
    html += fitBadge(lhFitTarget(it));
    html += '</div>';
    html += '<h3 class="lh-card-title">' + esc(it.title) + '</h3>';
    html += '<div class="lh-meta">';
    if (it.bidNo) html += '<span>공고번호 ' + esc(it.bidNo) + '</span>';
    html += '<span>' + esc(it.org) + '</span><span>' + esc(it.region) + '</span><span>공고·게시 ' + esc(it.posted) + '</span></div>';
    html += '<div class="lh-dead-row">';
    if (it.deadline) {
      html += '<span class="lh-dead-txt">' + esc(it.deadlineLabel || '마감') + ' ' + esc(it.deadline) + (it.deadlineTime ? ' ' + esc(it.deadlineTime) : '') + '</span>' + ddayBadge(it.deadline);
    } else {
      html += '<span class="lh-dead-txt">' + esc(it.period) + '</span><span class="lh-nodl">별도 마감 없음</span>';
    }
    html += '</div>';
    if (it.deadline) html += '<div class="lh-period">접수기간 ' + esc(it.period) + '</div>';
    html += '<div class="lh-highlight"><svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true"><use href="#pdi-spark"/></svg><span>' + esc(it.highlight) + '</span></div>';
    html += '<ul class="lh-bullets">' + it.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
    if (it.matchPoints && it.matchPoints.length) {
      html += '<div class="lh-match"><strong>누구에게 추천</strong><div class="chips">' + it.matchPoints.map(function (m) { return '<span class="chip">' + esc(m) + '</span>'; }).join('') + '</div></div>';
    }
    html += '<div class="lh-info-line"><span>접수·방법</span><b>' + esc(it.method) + '</b></div>';
    html += '<div class="lh-info-line"><span>문의</span><b>' + esc(it.phone) + '</b></div>';
    html += '<div class="lh-links">';
    html += '<a class="btn btn-gold btn-sm" data-lhproposal="' + esc(it.id) + '" href="' + esc(lhProposalUrl(it)) + '" target="_blank" rel="noopener"><svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true"><use href="#pdi-docpen"/></svg> 제안서 초안으로 보내기 →</a>';
    it.links.forEach(function (l) {
      html += '<a class="btn btn-primary btn-sm lh-ext" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>';
    });
    (it.related || []).forEach(function (rid) {
      var rl = lhRelatedById(rid);
      if (rl) html += '<a class="btn btn-soft btn-sm lh-ext" href="' + esc(rl.url) + '" target="_blank" rel="noopener">' + esc(rl.name) + ' ↗</a>';
    });
    html += '</div></article>';
    return html;
  }

  /* ── v1.2 빠른 필터: 「마감 임박 (D-3)」·「포항·경북」 칩 + 전국 17개 시·도 지역 선택 ── */
  function renderLhQuick() {
    var host = $('#lhQuick');
    if (!host) return;
    var q = lhQuickCfg();
    var all = lhSortedItems();
    var urgentN = all.filter(lhIsUrgent).length;
    var newN = all.filter(function (it) { return it.isNew; }).length;
    var pohangN = all.filter(function (it) { return lhRegionMatch(it, q.region); }).length;
    var curReg = lhCurrentRegion();
    var regOpts = '<option value="전체"' + (curReg === '전체' ? ' selected' : '') + '>전국 (전체 지역)</option>'
      + D.regions.map(function (r) { return '<option value="' + esc(r) + '"' + (curReg === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('');
    host.innerHTML =
      '<span class="lh-quick-title"><svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true"><use href="#pdi-spark"/></svg> 빠른 필터</span>'
      + '<button type="button" class="lh-quick-chip lh-quick-urgent' + (state.lhUrgent ? ' active' : '') + '" id="chipUrgent" data-lhquick="urgent" aria-pressed="' + (state.lhUrgent ? 'true' : 'false') + '">'
      + '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#pdi-clock"/></svg><span>' + esc(q.urgentLabel) + '</span><b>' + urgentN + '</b></button>'
      + '<button type="button" class="lh-quick-chip lh-quick-new' + (state.lhNew ? ' active' : '') + '" id="chipNew" data-lhquick="new" aria-pressed="' + (state.lhNew ? 'true' : 'false') + '">'
      + '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#pdi-spark"/></svg><span>' + esc(q.newLabel || '12/28 신규') + '</span><b>' + newN + '</b></button>'
      + '<button type="button" class="lh-quick-chip lh-quick-region' + (curReg === q.region ? ' active' : '') + '" id="chipPohang" data-lhquick="region" aria-pressed="' + (curReg === q.region ? 'true' : 'false') + '">'
      + '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#pdi-pin"/></svg><span>' + esc(q.regionLabel) + '</span><b>' + pohangN + '</b></button>'
      + '<label class="lh-region-field"><span>지역 선택</span><select id="lhRegion" aria-label="전국 17개 시·도 지역 선택">' + regOpts + '</select></label>';
  }

  function renderLhFilter() {
    var host = $('#lhFilter');
    if (!host) return;
    var cur = state.lhFilter || 'all';
    var reg = lhCurrentRegion();
    var urgentOnly = !!state.lhUrgent;
    var newOnly = !!state.lhNew;
    host.innerHTML = D.lhBoard.filters.map(function (f) {
      var n = D.lhBoard.items.filter(function (it) { return lhMatchFilters(it, f.id, reg, urgentOnly, newOnly); }).length;
      var on = cur === f.id;
      return '<button type="button" class="lh-filter-btn' + (on ? ' active' : '') + '" data-lhfilter="' + esc(f.id) + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">'
        + '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#' + esc(f.icon) + '"/></svg>'
        + '<span>' + esc(f.name) + '</span><b>' + n + '</b></button>';
    }).join('');
  }

  function renderLhCards() {
    var host = $('#lhCards');
    if (!host) return;
    var cur = state.lhFilter || 'all';
    var list = lhItemsByFilter(cur);
    host.innerHTML = list.length ? list.map(lhCardHtml).join('') : '<div class="empty-line">조건에 맞는 공고가 없어요. 필터를 바꿔 보세요.</div>';
    var st = $('#lhStatusRow');
    if (st) {
      var urgent = list.filter(lhIsUrgent);
      var reg = lhCurrentRegion();
      var quickDesc = [];
      if (state.lhUrgent) quickDesc.push(lhQuickCfg().urgentLabel);
      if (state.lhNew) quickDesc.push(lhQuickCfg().newLabel || '12/28 신규');
      if (reg !== '전체') quickDesc.push(reg === lhQuickCfg().region ? lhQuickCfg().regionLabel + ' (' + reg + ')' : reg);
      st.innerHTML = '<span class="lh-count">표시 <b>' + list.length + '</b>건 / 전체 ' + D.lhBoard.items.length + '건 · 기준일 ' + esc(D.lhBoard.asOf || '2026-12-28') + ' 스냅샷'
        + (quickDesc.length ? ' · 빠른 필터: ' + esc(quickDesc.join(' + ')) : '') + ' · 실시간 API 미연동</span>'
        + (urgent.length
          ? '<span class="lh-urgent">마감 임박 (D-' + lhUrgentDays() + ') — ' + urgent.map(function (it) { return '<b>' + esc(it.short || it.title) + ' ' + ddayBadge(it.deadline) + '</b>'; }).join(' · ') + '</span>'
          : '<span class="lh-urgent calm">표시 항목 중 마감 임박(D-' + lhUrgentDays() + ' 이내) 없음</span>');
    }
  }

  function renderLhChecklist() {
    var host = $('#lhChecklist');
    if (!host) return;
    var list = D.lhBoard.checklist || [];
    if (!state.lhChecklist || typeof state.lhChecklist !== 'object') state.lhChecklist = {};
    host.innerHTML = list.map(function (c) {
      var on = state.lhChecklist[c.id] === true;
      return '<label class="lh-check-item' + (on ? ' on' : '') + '"><input type="checkbox" data-lhcid="' + esc(c.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(c.text) + '</span></label>';
    }).join('');
    var done = list.filter(function (c) { return state.lhChecklist[c.id] === true; }).length;
    var cc = $('#lhCheckCount');
    if (cc) cc.textContent = done + '/' + list.length;
  }

  function renderLhPortals() {
    var host = $('#lhPortals');
    if (!host) return;
    host.innerHTML = (D.lhBoard.portals || []).map(function (p) {
      return '<a class="lh-portal-card" href="' + esc(p.url) + '" target="_blank" rel="noopener" data-portal="' + esc(p.id) + '">'
        + '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#' + esc(p.icon) + '"/></svg>'
        + '<div><strong>' + esc(p.name) + ' ↗</strong><span>' + esc(p.desc) + '</span></div></a>';
    }).join('');
  }

  function renderLhRelated() {
    var host = $('#lhRelated');
    if (!host) return;
    host.innerHTML = (D.lhBoard.related || []).map(function (r) {
      return '<a class="lh-rel-card" href="' + esc(r.url) + '" target="_blank" rel="noopener" data-related="' + esc(r.id) + '">'
        + '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#' + esc(r.icon) + '"/></svg>'
        + '<div><span class="lh-rel-tag">' + esc(r.tag) + '</span><strong>' + esc(r.name) + ' ↗</strong><p>' + esc(r.desc) + '</p></div></a>';
    }).join('');
  }

  function renderLhLegend() {
    var host = $('#lhLegend');
    if (!host) return;
    host.innerHTML = (D.lhBoard.badges || []).map(function (b) {
      var cls = lhBadgeClass(b.key);
      var badge = b.key === 'example' ? '<span class="badge-example">' + esc(b.text) + '</span>' : '<span class="lh-badge ' + esc(cls) + '">' + esc(b.text) + '</span>';
      return '<div class="lh-legend-item">' + badge + '<span>' + esc(b.desc) + '</span></div>';
    }).join('');
  }

  function renderLhHomeSpot() {
    var host = $('#homeLhSpot');
    if (!host) return;
    var q = lhQuickCfg();
    var all = lhSortedItems();
    var upcoming = all.filter(function (it) { return it.deadline && ddayOf(it.deadline) !== null && ddayOf(it.deadline) >= 0; }).slice(0, 5);
    var urgentN = all.filter(lhIsUrgent).length;
    var newN = all.filter(function (it) { return it.isNew; }).length;
    var pohangN = all.filter(function (it) { return lhRegionMatch(it, q.region); }).length;
    var chips = upcoming.map(function (it) {
      var pastCls = lhIsPast(it) ? ' lh-spot-past' : '';
      return '<button type="button" class="lh-spot-item' + pastCls + '" data-lhgoto="' + esc(it.types[0]) + '">'
        + '<span class="lh-spot-type">' + esc(lhTypeName(it.types[0])) + '</span>'
        + '<strong>' + esc(it.short || it.title) + '</strong>' + ddayBadge(it.deadline) + '</button>';
    }).join('');
    host.innerHTML = '<div class="lh-spot-head"><span class="lh-spot-ic"><svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true"><use href="#pdi-building"/></svg></span>'
      + '<div><strong>LH 매입약정 · 농지은행 · 조달 공고 추천 — 2026-12-28 공개 확인</strong>'
      + '<p><span class="lh-badge notice">실제 공고 · 12/23 확인</span> · <span class="lh-badge notice26">실제 공고 · 12/26 확인</span> · <span class="lh-badge notice27">실제 공고 · 12/27 확인</span> · <span class="lh-badge notice28">실제 공고 · 12/28 확인</span> · <span class="lh-badge policy">공식 정책 · 12/23 확인</span> 기준 — <b>공개 공고·보도자료 기준 · 원문 확인 필수</b>. 다가오는 공고의 마감 D-day와 준비 체크리스트를 한 화면에 모았습니다.</p></div></div>'
      + (chips ? '<div class="lh-spot-items">' + chips + '</div>' : '')
      + '<div class="btn-row"><button type="button" class="btn btn-gold" data-lhgoto="all"><svg viewBox="0 0 64 64" width="18" height="18" aria-hidden="true"><use href="#pdi-building"/></svg> LH 매입약정·농지은행·조달 공고 보기</button>'
      + '<button type="button" class="btn btn-soft" data-lhquickgoto="new"><svg viewBox="0 0 64 64" width="18" height="18" aria-hidden="true"><use href="#pdi-spark"/></svg> ' + esc(q.newLabel || '12/28 신규') + ' ' + newN + '건 보기</button>'
      + '<button type="button" class="btn btn-soft" data-lhquickgoto="urgent"><svg viewBox="0 0 64 64" width="18" height="18" aria-hidden="true"><use href="#pdi-clock"/></svg> 마감 임박 (D-' + lhUrgentDays() + ') ' + urgentN + '건 보기</button>'
      + '<button type="button" class="btn btn-soft" data-lhquickgoto="pohang"><svg viewBox="0 0 64 64" width="18" height="18" aria-hidden="true"><use href="#pdi-pin"/></svg> 포항·경북 ' + pohangN + '건 보기</button></div>';
  }

  /* ── v1.5 · D-3 마감 리마인더 (2026-12-28 기준 · 정적 스냅샷) ── */
  function renderLhReminders() {
    var host = $('#lhReminders');
    if (!host) return;
    var rm = D.lhBoard && D.lhBoard.reminders;
    if (!rm || !rm.items || !rm.items.length) { host.innerHTML = ''; return; }
    host.innerHTML = '<div class="lh-remind-head">'
      + '<span class="lh-remind-ic"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true"><use href="#pdi-clock"/></svg></span>'
      + '<strong>' + esc(rm.title || 'D-3 마감 리마인더') + ' <span class="pill-count">' + esc(rm.asOf || '') + '</span></strong>'
      + '<span class="lh-remind-note">' + esc(rm.note || '') + '</span>'
      + '</div>'
      + '<ul class="lh-remind-list">' + rm.items.map(function (it) {
        return '<li class="lh-remind-item ' + esc(it.tone || 'soon') + '" data-rmid="' + esc(it.id || '') + '">'
          + '<div class="lh-remind-top"><span class="lh-remind-day">' + esc(it.day || '') + '</span>'
          + '<span class="lh-remind-tag">' + esc(it.tag || '마감') + '</span>'
          + (it.status ? '<span class="lh-remind-status">' + esc(it.status) + '</span>' : '')
          + '</div>'
          + '<span class="lh-remind-name">' + esc(it.name || '') + '</span>'
          + '<span class="lh-remind-meta">' + esc([it.time, it.value].filter(Boolean).join(' · ')) + '</span>'
          + '</li>';
      }).join('') + '</ul>';
  }

  function renderLhBoard() {
    renderLhQuick();
    renderLhFilter();
    renderLhReminders();
    renderLhCards();
    renderLhChecklist();
    renderLhPortals();
    renderLhRelated();
    renderLhLegend();
    renderLhHomeSpot();
  }

  /* ============================================================
     v1.3 · 내 업종·지역·자격 프리셋 카드
     ============================================================ */
  function fitSummaryHtml() {
    var fit = normalizeFit(state.fit);
    var wc = String(fit.industry || '').split(/[,，/·]+/).filter(function (x) { return x.trim().length >= 2; }).length;
    return '현재 프리셋: <b>' + esc(fitPresetLabel(fit.preset)) + '</b> · 업종 키워드 ' + wc + '개 · 지역 ' + (fit.regions.length ? esc(fit.regions.join('·')) : '없음') + ' · 자격 ' + fit.quals.length + '개';
  }
  function renderFitCard() {
    var host = $('#fitCard');
    if (!host) return;
    var fit = normalizeFit(state.fit);
    state.fit = fit;
    var pb = $('#fitPresetBtns');
    if (pb) {
      pb.innerHTML = fitPresetList().map(function (p) {
        var on = fit.preset === p.id;
        return '<button type="button" class="fit-preset-btn' + (on ? ' active' : '') + '" data-fitpreset="' + esc(p.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">'
          + '<svg viewBox="0 0 64 64" width="18" height="18" aria-hidden="true"><use href="#' + esc(p.icon) + '"/></svg>'
          + '<span><b>' + esc(p.label) + '</b><small>' + esc(p.desc) + '</small></span></button>';
      }).join('');
    }
    var ind = $('#fitIndustry');
    if (ind && document.activeElement !== ind) ind.value = fit.industry || '';
    var rg = $('#fitRegions');
    if (rg) {
      rg.innerHTML = D.regions.map(function (r) {
        var on = fit.regions.indexOf(r) >= 0;
        return '<label class="fit-chip' + (on ? ' on' : '') + '"><input type="checkbox" data-fitreg="' + esc(r) + '"' + (on ? ' checked' : '') + '><span>' + esc(r) + '</span></label>';
      }).join('');
    }
    var ql = $('#fitQuals');
    if (ql) {
      ql.innerHTML = fitQualList().map(function (q) {
        var on = fit.quals.indexOf(q) >= 0;
        return '<label class="fit-chip' + (on ? ' on' : '') + '"><input type="checkbox" data-fitqual="' + esc(q) + '"' + (on ? ' checked' : '') + '><span>' + esc(q) + '</span></label>';
      }).join('');
    }
    var sm = $('#fitSummary');
    if (sm) sm.innerHTML = fitSummaryHtml();
  }
  function refreshFitViews() {
    save();
    renderNotices();
    renderLhCards();
    if (state.lastAnalysisId) {
      var last = findAnalysis(state.lastAnalysisId);
      if (last) renderResult(last);
    }
  }
  function applyFitPreset(id) {
    var p = fitPresetById(id);
    if (!p) return;
    state.fit = { preset: p.id, industry: p.industry || '', regions: (p.regions || []).slice(), quals: (p.quals || []).slice() };
    renderFitCard();
    refreshFitViews();
    toast('적합도 프리셋을 ‘' + p.label + '’(으)로 바꿨어요 — 공고 카드 점수가 바로 다시 계산됩니다.');
  }

  /* ============================================================
     백업 / 복원 / 초기화
     ============================================================ */
  function exportJson() {
    var data = JSON.stringify(state, null, 2);
    var blob = new Blob([data], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var d = new Date();
    var fn = 'public-demand-1st-backup-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
    var a = document.createElement('a');
    a.href = url; a.download = fn;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    toast('JSON 백업을 내보냈어요 (' + fn + ').');
  }

  function importJson(str) {
    try {
      var obj = JSON.parse(str);
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('bad');
      if (!('analyses' in obj) && !('suppliers' in obj) && !('ownCaps' in obj) && !('docs' in obj) && !('revenue' in obj)) throw new Error('bad');
      state = mergeState(obj);
      save();
      initAllFromState();
      toast('백업을 가져왔어요.');
    } catch (e) {
      toast('JSON을 읽지 못했어요. 백업 파일 형식을 확인해 주세요.');
    }
  }

  /* ============================================================
     초기 렌더 · 이벤트
     ============================================================ */
  function buildStaticSelects() {
    var reg = $('#fRegion');
    reg.innerHTML = '<option value="전체">전체 지역</option>' + D.regions.map(function (r) { return '<option value="' + r + '">' + r + '</option>'; }).join('');
    var cat = $('#fCategory');
    cat.innerHTML = '<option value="전체">전체 카테고리</option>' + D.categories.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    var ag = $('#fAgency');
    ag.innerHTML = '<option value="전체">전체 기관 유형</option>' + D.agencyTypes.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + '</option>'; }).join('');
    var tr = $('#fTrack');
    tr.innerHTML = '<option value="전체">전체 수익 트랙</option>' + ['직접 공급', '공인중개사 중개', '외부 공급처 매칭', '공동수급'].map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join('');
    var sc = $('#supCategory');
    sc.innerHTML = D.categories.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    sc.value = 'service';
  }

  function renderAll() {
    renderHomeCats();
    renderSources();
    renderHomeStats();
    renderFitCard();
    renderNotices();
    renderHistory();
    if (state.lastAnalysisId) {
      var last = state.analyses.filter(function (a) { return a.id === state.lastAnalysisId; })[0];
      if (last) renderResult(last);
    }
    renderOwnCaps();
    renderSupList();
    renderMatchNoticeSelect();
    refreshMatch();
    renderPipeline();
    renderRevenue();
    renderLegalChecklist();
    renderCompare();
    renderApiGuide();
    renderLimits();
    renderOfficialLinks();
    renderLhBoard();
  }

  function initDocUI() {
    renderDocNoticeSelect();
    renderDocSupplierSelect();
    $$('.doc-type-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-dtype') === state.docs.dtype); });
    if (state.docs.text) {
      $('#docText').value = state.docs.text;
      var notice = noticeByKey($('#docNotice').value);
      var sup = docSupplierById($('#docSupplier').value);
      if (notice && sup) updateDocMeta(notice, sup, matchScore(notice, sup).score);
      $('#docStatus').textContent = '이전에 저장한 초안 불러옴';
    } else {
      regenerateDoc(false);
    }
  }

  function initAllFromState() {
    fillRevenueInputs();
    renderAll();
    initDocUI();
    if (!$('#anResult').innerHTML.trim()) {
      $('#anResult').innerHTML = '<div class="empty-state"><svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true"><use href="#pdi-search"/></svg><strong>아직 분석한 공고가 없어요</strong><p>왼쪽에 공고문을 붙여넣고 [공고문 분석하기]를 누르거나, 아래 <b>예시 공고 21건</b>에서 [원클릭 분석]을 눌러 보세요.</p></div>';
    }
  }

  function findAnalysis(id) { return state.analyses.filter(function (a) { return a.id === id; })[0] || null; }

  function bindEvents() {
    /* 탭 */
    $$('.tab-btn').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab'), false); });
    });
    $$('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tab = b.getAttribute('data-goto');
        switchTab(tab, true);
        if (b.getAttribute('data-focus-examples') === '1') {
          $('#fCategory').value = '전체'; renderNotices();
          var el = $('#exampleCard');
          setTimeout(function () { window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - 78)); }, 60);
        }
      });
    });

    /* 분석기 */
    $('#btnAnalyze').addEventListener('click', function () {
      var txt = $('#anText').value || '';
      if (!txt.trim()) { toast('공고문을 먼저 붙여넣어 주세요.'); $('#anText').focus(); return; }
      var res = runAnalysis(txt);
      if (res) { toast('공고문을 분석했습니다 — 결과를 아래에 정리했어요.'); var el = $('#anResultCard'); window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - 78)); }
    });
    $('#btnAnSample').addEventListener('click', function () {
      var n = D.notices[6];
      $('#anText').value = n.text;
      toast('예시 공고문을 불러왔어요(예시 데이터). [공고문 분석하기]를 눌러 주세요.');
    });
    $('#btnAnClear').addEventListener('click', function () { $('#anText').value = ''; $('#anText').focus(); });
    $('#anResult').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-ract]');
      if (!btn) return;
      var act = btn.getAttribute('data-ract');
      if (act === 'match') {
        var cur = findAnalysis(state.lastAnalysisId);
        switchTab('matcher', true);
        if (cur) { renderMatchNoticeSelect('a:' + cur.id); refreshMatch(); }
      } else if (act === 'doc') {
        var cur2 = findAnalysis(state.lastAnalysisId);
        switchTab('docs', true);
        if (cur2) { renderDocNoticeSelect('a:' + cur2.id); regenerateDoc(false); }
      } else if (act === 'lh') {
        var lhType = btn.getAttribute('data-lhtype') || 'all';
        state.lhFilter = lhType; save();
        switchTab('lh', true);
        renderLhFilter(); renderLhCards();
      }
    });
    $('#anHistory').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-hact]');
      if (!btn) return;
      var act = btn.getAttribute('data-hact');
      var id = btn.getAttribute('data-aid');
      var a = findAnalysis(id);
      if (!a) return;
      if (act === 'view') {
        state.lastAnalysisId = a.id; save();
        renderResult(a);
        window.scrollTo(0, Math.max(0, $('#anResultCard').getBoundingClientRect().top + window.pageYOffset - 78));
      } else if (act === 'match') {
        state.lastAnalysisId = a.id; save();
        renderMatchNoticeSelect('a:' + a.id);
        switchTab('matcher', true); refreshMatch();
      } else if (act === 'doc') {
        renderDocNoticeSelect('a:' + a.id);
        state.docs.noticeKey = 'a:' + a.id;
        switchTab('docs', true); regenerateDoc(false);
      } else if (act === 'delete') {
        state.analyses = state.analyses.filter(function (x) { return x.id !== id; });
        if (state.lastAnalysisId === id) state.lastAnalysisId = state.analyses[0] ? state.analyses[0].id : '';
        save();
        renderHistory(); renderHomeStats(); renderMatchNoticeSelect(); renderDocNoticeSelect();
        var next = findAnalysis(state.lastAnalysisId);
        if (next) renderResult(next);
        else $('#anResult').innerHTML = '<div class="empty-state"><svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true"><use href="#pdi-search"/></svg><strong>아직 분석한 공고가 없어요</strong><p>왼쪽에 공고문을 붙여넣고 [공고문 분석하기]를 누르거나, 아래 <b>예시 공고 21건</b>에서 [원클릭 분석]을 눌러 보세요.</p></div>';
        toast('분석 이력을 삭제했어요.');
      }
    });
    $('#btnClearHistory').addEventListener('click', function () {
      if (!state.analyses.length) { toast('삭제할 이력이 없어요.'); return; }
      state.analyses = []; state.lastAnalysisId = ''; save();
      renderHistory(); renderHomeStats(); renderMatchNoticeSelect(); renderDocNoticeSelect();
      $('#anResult').innerHTML = '<div class="empty-state"><svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true"><use href="#pdi-search"/></svg><strong>아직 분석한 공고가 없어요</strong><p>왼쪽에 공고문을 붙여넣고 [공고문 분석하기]를 누르거나, 아래 <b>예시 공고 21건</b>에서 [원클릭 분석]을 눌러 보세요.</p></div>';
      toast('분석 이력 전체를 삭제했어요.');
    });

    /* 예시 공고 필터 */
    ['fRegion', 'fCategory', 'fAgency', 'fTrack', 'fSort', 'fFavOnly'].forEach(function (id) {
      $('#' + id).addEventListener('change', renderNotices);
    });
    $('#fSearch').addEventListener('input', renderNotices);

    /* v1.3 · 적합도 프리셋 카드 */
    $('#fitPresetBtns').addEventListener('click', function (e) {
      var b = e.target.closest('[data-fitpreset]');
      if (!b) return;
      applyFitPreset(b.getAttribute('data-fitpreset'));
    });
    $('#fitIndustry').addEventListener('input', function () {
      state.fit = normalizeFit(state.fit);
      state.fit.industry = this.value;
      state.fit.preset = 'custom';
      var pb = $('#fitPresetBtns');
      if (pb) $$('[data-fitpreset]', pb).forEach(function (b) { var on = b.getAttribute('data-fitpreset') === 'custom'; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var sm = $('#fitSummary'); if (sm) sm.innerHTML = fitSummaryHtml();
      refreshFitViews();
    });
    $('#fitRegions').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-fitreg]');
      if (!cb) return;
      state.fit = normalizeFit(state.fit);
      var r = cb.getAttribute('data-fitreg');
      var i = state.fit.regions.indexOf(r);
      if (cb.checked && i < 0) state.fit.regions.push(r);
      else if (!cb.checked && i >= 0) state.fit.regions.splice(i, 1);
      state.fit.preset = 'custom';
      renderFitCard(); refreshFitViews();
    });
    $('#fitQuals').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-fitqual]');
      if (!cb) return;
      state.fit = normalizeFit(state.fit);
      var q = cb.getAttribute('data-fitqual');
      var i = state.fit.quals.indexOf(q);
      if (cb.checked && i < 0) state.fit.quals.push(q);
      else if (!cb.checked && i >= 0) state.fit.quals.splice(i, 1);
      state.fit.preset = 'custom';
      renderFitCard(); refreshFitViews();
    });
    $('#noticeList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var act = btn.getAttribute('data-action');
      var nid = btn.getAttribute('data-nid');
      var n = D.notices.filter(function (x) { return x.id === nid; })[0];
      if (!n) return;
      if (act === 'analyze') {
        $('#anText').value = n.text;
        var res = runAnalysis(n.text, { exampleId: n.id });
        if (res) {
          toast('예시 데이터를 분석했어요 — 추천 경로: ' + res.route.primary.name);
          window.scrollTo(0, Math.max(0, $('#anResultCard').getBoundingClientRect().top + window.pageYOffset - 78));
        }
      } else if (act === 'fav') {
        var idx = state.favourites.indexOf(nid);
        if (idx >= 0) { state.favourites.splice(idx, 1); toast('보관을 해제했어요.'); }
        else { state.favourites.push(nid); toast('예시 공고를 보관했어요.'); }
        save(); renderNotices();
      }
    });

    /* 홈 카테고리 칩 */
    $('#homeCats').addEventListener('click', function (e) {
      var chip = e.target.closest('.cat-chip');
      if (!chip) return;
      var cid = chip.getAttribute('data-cat');
      $('#fRegion').value = '전체'; $('#fCategory').value = cid; $('#fAgency').value = '전체'; $('#fTrack').value = '전체';
      $('#fSearch').value = ''; $('#fFavOnly').checked = false; $('#fSort').value = 'dday';
      renderNotices();
      switchTab('analyzer', true);
      setTimeout(function () { var el = $('#exampleCard'); window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - 78)); }, 60);
    });

    /* 내 보유 역량 토글 */
    $('#ownCaps').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-ocap]');
      if (!cb) return;
      var id = cb.getAttribute('data-ocap');
      state.ownCaps.forEach(function (c) { if (c.id === id) c.active = cb.checked; });
      save();
      renderOwnCaps(); refreshMatch(); renderDocSupplierSelect();
      toast(cb.checked ? '내 공급역량을 켰어요 — 매칭과 추천 경로에 반영됩니다.' : '내 공급역량을 껐어요.');
    });

    /* 외부 공급처 폼 */
    $('#supForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#supName').value.trim();
      if (!name) { toast('상호를 입력해 주세요.'); $('#supName').focus(); return; }
      var item = {
        name: name,
        category: $('#supCategory').value,
        regions: parseRegionsInput($('#supRegions').value),
        license: $('#supLicense').value.trim(),
        memo: $('#supMemo').value.trim(),
        status: $('#supStatus').value
      };
      var editId = $('#supEditId').value;
      if (editId) {
        var s = state.suppliers.filter(function (x) { return x.id === editId; })[0];
        if (s) { Object.assign(s, item); toast('공급처를 수정했어요.'); }
      } else {
        item.id = uid('sup');
        item.createdAt = new Date().toISOString();
        state.suppliers.push(item);
        toast('공급처를 등록했어요.');
      }
      resetSupForm();
      save();
      renderSupList(); refreshMatch(); renderDocSupplierSelect();
    });
    $('#btnSupCancel').addEventListener('click', resetSupForm);
    $('#supList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-sact]');
      if (!btn) return;
      var act = btn.getAttribute('data-sact');
      var sid = btn.getAttribute('data-sid');
      var s = state.suppliers.filter(function (x) { return x.id === sid; })[0];
      if (!s) return;
      if (act === 'edit') {
        $('#supEditId').value = s.id;
        $('#supName').value = s.name;
        $('#supCategory').value = s.category;
        $('#supRegions').value = (s.regions || []).join(', ');
        $('#supLicense').value = s.license || '';
        $('#supMemo').value = s.memo || '';
        $('#supStatus').value = s.status;
        $('#btnSupAdd').textContent = '수정 저장';
        $('#btnSupCancel').hidden = false;
        $('#supForm').scrollIntoView({ block: 'center' });
      } else if (act === 'delete') {
        state.suppliers = state.suppliers.filter(function (x) { return x.id !== sid; });
        save();
        renderSupList(); refreshMatch(); renderDocSupplierSelect();
        if ($('#supEditId').value === sid) resetSupForm();
        toast('공급처를 삭제했어요.');
      }
    });

    /* 매칭 */
    $('#matchNotice').addEventListener('change', refreshMatch);
    $('#matchList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-mact="add"]');
      if (!btn) return;
      addPipeline(btn.getAttribute('data-sid'));
    });

    /* 파이프라인 */
    $('#pipelineBoard').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pact]');
      if (!btn) return;
      var act = btn.getAttribute('data-pact');
      var pid = btn.getAttribute('data-pid');
      var p = state.pipeline.filter(function (x) { return x.id === pid; })[0];
      if (!p) return;
      var idx = STAGES.indexOf(p.stage);
      if (act === 'prev' && idx > 0) p.stage = STAGES[idx - 1];
      else if (act === 'next' && idx < STAGES.length - 1) p.stage = STAGES[idx + 1];
      else if (act === 'delete') state.pipeline = state.pipeline.filter(function (x) { return x.id !== pid; });
      save();
      renderPipeline(); renderHomeStats();
      if (act === 'delete') toast('파이프라인에서 삭제했어요.');
    });

    /* 수익 4트랙 */
    revenueInputIds().forEach(function (id) {
      var el = $('#' + id);
      if (!el) return;
      var ev = (el.tagName === 'SELECT' || el.type === 'range') ? 'input' : 'input';
      el.addEventListener(ev, function () {
        if (id === 'rvType' || id === 'rvProperty') updateRealtorVisibility();
        if (id === 'rvNeg') $('#rvNegVal').textContent = el.value + '%';
        readRevenueInputs(); save(); renderRevenue();
      });
      el.addEventListener('change', function () {
        if (id === 'rvType' || id === 'rvProperty') updateRealtorVisibility();
        readRevenueInputs(); save(); renderRevenue();
      });
    });

    /* 문서함 */
    $('#docNotice').addEventListener('change', function () { regenerateDoc(false); });
    $('#docSupplier').addEventListener('change', function () { regenerateDoc(false); });
    $$('.doc-type-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.docs.dtype = b.getAttribute('data-dtype');
        $$('.doc-type-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        regenerateDoc(false);
      });
    });
    $('#btnBuildDoc').addEventListener('click', function () { regenerateDoc(true); });
    $('#docText').addEventListener('input', function () {
      state.docs.text = $('#docText').value;
      save();
      $('#docStatus').textContent = '자동 저장됨 · ' + timeStr();
    });
    $('#btnCopyDoc').addEventListener('click', function () {
      var t = $('#docText').value;
      if (!t.trim()) { toast('복사할 문서가 없어요.'); return; }
      copyText(t, '문서를 클립보드에 복사했어요.');
    });
    $('#btnPrintDoc').addEventListener('click', openPrint);
    $('#btnDoPrint').addEventListener('click', function () { window.print(); });
    $('#btnClosePrint').addEventListener('click', function () { $('#printOverlay').hidden = true; });
    $('#printOverlay').addEventListener('click', function (e) { if (e.target === $('#printOverlay')) $('#printOverlay').hidden = true; });
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && !$('#printOverlay').hidden) $('#printOverlay').hidden = true;
    });

    /* 법적 체크리스트 */
    $('#legalChecklist').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-lid]');
      if (!cb) return;
      var id = cb.getAttribute('data-lid');
      state.checklist[id] = cb.checked;
      if (!cb.checked) delete state.checklist[id];
      save();
      renderLegalChecklist();
    });
    $('#apiGuide').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-aid]');
      if (!cb) return;
      var id = cb.getAttribute('data-aid');
      state.apiGuide[id] = cb.checked;
      if (!cb.checked) delete state.apiGuide[id];
      save();
      renderApiGuide();
    });

    /* LH 매입약정 · 농지은행 · 조달 공고 추천 */
    $('#lhQuick').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-lhquick]');
      if (!btn) return;
      var q = btn.getAttribute('data-lhquick');
      if (q === 'urgent') {
        /* 빠른 필터 칩은 원클릭 바로가기 — 켜면 다른 빠른/유형 필터를 풀고 그 결과만 보여줌, 다시 누르면 해제 */
        if (state.lhUrgent) { state.lhUrgent = false; }
        else { state.lhUrgent = true; state.lhNew = false; state.lhRegion = '전체'; state.lhFilter = 'all'; }
      } else if (q === 'new') {
        if (state.lhNew) { state.lhNew = false; }
        else { state.lhNew = true; state.lhUrgent = false; state.lhRegion = '전체'; state.lhFilter = 'all'; }
      } else if (q === 'region') {
        var target = lhQuickCfg().region || '경북';
        if (lhCurrentRegion() === target) { state.lhRegion = '전체'; }
        else { state.lhRegion = target; state.lhUrgent = false; state.lhNew = false; state.lhFilter = 'all'; }
      }
      save();
      renderLhQuick(); renderLhFilter(); renderLhCards();
    });
    $('#lhQuick').addEventListener('change', function (e) {
      if (e.target && e.target.id === 'lhRegion') {
        var v = e.target.value || '전체';
        state.lhRegion = (v === '전체') ? '전체' : v;
        state.lhUrgent = false;
        state.lhNew = false;
        if (v !== '전체') state.lhFilter = 'all';
        save();
        renderLhQuick(); renderLhFilter(); renderLhCards();
      }
    });
    $('#lhFilter').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-lhfilter]');
      if (!btn) return;
      state.lhFilter = btn.getAttribute('data-lhfilter') || 'all';
      save();
      renderLhFilter(); renderLhCards();
    });
    $('#lhChecklist').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-lhcid]');
      if (!cb) return;
      if (!state.lhChecklist || typeof state.lhChecklist !== 'object') state.lhChecklist = {};
      var id = cb.getAttribute('data-lhcid');
      if (cb.checked) state.lhChecklist[id] = true; else delete state.lhChecklist[id];
      save();
      renderLhChecklist();
    });
    $('#homeLhSpot').addEventListener('click', function (e) {
      var qbtn = e.target.closest('[data-lhquickgoto]');
      if (qbtn) {
        var q = qbtn.getAttribute('data-lhquickgoto');
        state.lhFilter = 'all';
        state.lhUrgent = (q === 'urgent');
        state.lhNew = (q === 'new');
        state.lhRegion = (q === 'pohang') ? (lhQuickCfg().region || '경북') : '전체';
        save();
        switchTab('lh', true);
        renderLhBoard();
        return;
      }
      var btn = e.target.closest('[data-lhgoto]');
      if (!btn) return;
      state.lhFilter = btn.getAttribute('data-lhgoto') || 'all';
      state.lhUrgent = false;
      state.lhNew = false;
      state.lhRegion = '전체';
      save();
      switchTab('lh', true);
      renderLhBoard();
    });

    /* 설정 */
    $('#btnExportJson').addEventListener('click', exportJson);
    $('#fileImport').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { importJson(String(reader.result || '')); };
      reader.readAsText(f, 'utf-8');
      this.value = '';
    });
    $('#btnImportJson').addEventListener('click', function () {
      var t = $('#importText').value.trim();
      if (!t) { toast('가져올 JSON을 붙여넣어 주세요.'); return; }
      importJson(t);
    });

    var resetArmed = false;
    var resetTimer = null;
    $('#btnReset').addEventListener('click', function () {
      if (!resetArmed) {
        resetArmed = true;
        this.textContent = '한 번 더 누르면 초기화합니다';
        resetTimer = setTimeout(function () {
          resetArmed = false;
          $('#btnReset').textContent = '예시 데이터 상태로 초기화';
        }, 4000);
        return;
      }
      clearTimeout(resetTimer);
      resetArmed = false;
      this.textContent = '예시 데이터 상태로 초기화';
      state = defaultState();
      save();
      $('#anResult').innerHTML = '<div class="empty-state"><svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true"><use href="#pdi-search"/></svg><strong>아직 분석한 공고가 없어요</strong><p>왼쪽에 공고문을 붙여넣고 [공고문 분석하기]를 누르거나, 아래 <b>예시 공고 21건</b>에서 [원클릭 분석]을 눌러 보세요.</p></div>';
      $('#anText').value = '';
      $('#importText').value = '';
      resetSupForm();
      initAllFromState();
      toast('예시 데이터 상태로 초기화했어요.');
    });

    /* 상단 공유·설치 */
    $('#btnShare').addEventListener('click', function () {
      var url = location.href;
      if (navigator.share) {
        navigator.share({ title: '공공수요 1번지 — 전국의 공공수요, 한 번에 읽고 바로 연결!', url: url }).catch(function () {});
      } else {
        copyText(url, '주소를 복사했어요.');
      }
    });
    $('#btnInstall').addEventListener('click', function () {
      if (window.PWAInstall && typeof window.PWAInstall.open === 'function') window.PWAInstall.open();
      else toast('설치 안내를 불러오는 중이에요.');
    });
  }

  function boot() {
    buildStaticSelects();
    bindEvents();
    initAllFromState();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* 공개 API (검증·확장용) */
  window.PublicDemand1st = {
    version: '1.5',
    getState: function () { return state; },
    analyzeText: analyzeText,
    runAnalysis: runAnalysis,
    decideRoute: decideRoute,
    matchScore: matchScore,
    fitFor: fitFor,
    proposalUrl: proposalUrl,
    lhProposalUrl: lhProposalUrl,
    applyFitPreset: applyFitPreset,
    getSupplierPool: getSupplierPool,
    computeRevenue: computeRevenue,
    buildDocText: buildDocText,
    importJson: importJson,
    exportJson: exportJson,
    switchTab: switchTab,
    lhBoard: D.lhBoard,
    lhItems: lhSortedItems,
    lhItemsByFilter: lhItemsByFilter,
    lhIsUrgent: lhIsUrgent,
    lhUrgentDays: lhUrgentDays,
    ddayOf: ddayOf,
    setLhFilter: function (t) { state.lhFilter = t || 'all'; save(); renderLhBoard(); },
    detectLhTags: detectLhTags
  };
})();
