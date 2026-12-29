/* ============================================================
 * 공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.4 — imdesk.js
 * 「🧾 공실 IM·담보검토」 탭 (17번째 탭)
 * · ① 공실 상가 재생 매각 IM ② 매수·경매 저가 선점 투자분석(BUY·HOLD·PASS)
 *   ③ 리모델링·담보 사전검토 참고자료
 * · 7축 고정 산식(합계 100) · 보수/기준/상방 3시나리오 · 숫자 교차검증
 * · 전략 A(기존 건물주 설득·상생협약) vs 전략 B(경매 저가 선점·리모델링) 비교표
 * · 정책수혜 적합도 축 ⇄ 🏛️ 정부 로드맵·RE:CORE 탭(localStorage gongsilRegen.roadmap.v1) 자동 연동
 * · 자체 저장 키: localStorage['gongsilRegen.imdesk.v1'] · 외부 요청 0건
 * · 입력값 기반 참고용 초안 · 외부 부동산 API 미연동 · 감정평가·투자권유·법률·세무 자문 대체 아님
 * ============================================================ */
(function () {
  'use strict';
  var KEY = 'gongsilRegen.imdesk.v1';
  var ROADMAP_KEY = 'gongsilRegen.roadmap.v1';
  var VER = '1.4.0';
  var $ = function (id) { return document.getElementById(id); };
  var tTimer = null;
  function toast(msg) { var el = $('toast'); if (!el) return; el.textContent = msg; el.classList.add('show'); clearTimeout(tTimer); tTimer = setTimeout(function () { el.classList.remove('show'); }, 2600); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function copyText(text, msg) {
    if (!text) { toast('복사할 내용이 없어요.'); return; }
    function fb() { try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); document.body.removeChild(ta); toast(ok ? (msg || '복사했어요.') : '복사에 실패했습니다. 직접 선택해 복사해 주세요.'); } catch (e) { toast('복사가 막혔어요.'); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(msg || '복사했어요.'); }, fb); else fb();
  }
  function downloadBlob(content, mime, filename) {
    try {
      var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 600);
    } catch (e) { toast('다운로드를 만들 수 없어요.'); }
  }
  function num(v) { var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; }
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function pad2(x) { return x < 10 ? '0' + x : '' + x; }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fileStamp() { var d = new Date(); return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function pct(v, d) { if (v === null || v === undefined || !isFinite(v)) return '—'; var m = Math.pow(10, d == null ? 1 : d); return (Math.round(v * m) / m).toLocaleString('ko-KR') + '%'; }
  function man(v) { v = Number(v) || 0; var s = v < 0 ? '-' : ''; var a = Math.abs(v); if (a >= 10000) { var e = a / 10000; return s + (Math.round(e * 100) / 100).toLocaleString('ko-KR') + '억원'; } return s + Math.round(a).toLocaleString('ko-KR') + '만원'; }
  function ic(name) { return '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-' + name + '"></use></svg>'; }

  /* ============================================================
   * 데이터
   * ============================================================ */
  var TRACKS = [
    { id: 'im', name: '① 공실 상가 재생 매각 IM', sub: '물건정보 요약서 (Information Memorandum)', desc: '건물주·중개사가 투자자·지자체에 제시하는 비공개 물건정보 요약서입니다. 공실 현황·재생 컨셉·재생 후 수익·가치·정책 수혜·전략 A/B를 한 장으로 정리합니다.', doc: '공실 상가 재생 매각 물건정보 요약서(IM)' },
    { id: 'buy', name: '② 매수·경매 저가 선점 투자분석', sub: 'BUY · HOLD · PASS 보고서', desc: '경매·공매 저가 낙찰이나 매수 검토용 투자분석입니다. 7축 100점과 DSCR·실질 Cap Rate 기준으로 BUY / HOLD / PASS를 판정하고 전략 B(경매 저가 선점)를 수치로 검증합니다.', doc: '공실 상가·비주택 저가 선점 투자분석 보고서' },
    { id: 'debt', name: '③ 리모델링·담보 사전검토', sub: '금융기관 담보 사전검토 참고자료', desc: '리모델링 자금·담보대출 사전검토용 참고자료입니다. 감정평가를 대체하지 않으며 담보가치·LTV·DSCR·리모델링 후 가치·실사 항목을 정리합니다.', doc: '공실 상가 리모델링·담보 사전검토 참고자료' }
  ];

  var LEGAL_ITEMS = [
    { id: 'L1', t: '등기 권리관계 (근저당·가압류·유치권)', d: '인터넷등기소 등기사항증명서 기준' },
    { id: 'L2', t: '공부 일치 · 위반건축물 여부', d: '건축물대장·토지대장·토지이음 확인' },
    { id: 'L3', t: '용도 · 용도변경 · 리모델링 인허가 가능성', d: '용도변경·건축허가·지구단위계획' },
    { id: 'L4', t: '임대차 현황 · 실제 점유(명도)', d: '임대차계약·전입세대·점유자·명도 비용' },
    { id: 'L5', t: '장기 공실 기간 증빙 (1년 이상·10호+)', d: '원도심 RE:CORE 요건 — 공실 실태 확인 자료' },
    { id: 'L6', t: '주거전환 14개 체크 적합성', d: '구조·소방·주차·거주성능 등 주거전환 요건' }
  ];
  var LEGAL_OPTS = [['ok', '확인·문제없음'], ['unknown', '미확인'], ['bad', '문제 있음']];

  var POLICY_MANUAL = [
    { id: 'LH', t: 'LH 비주택 리모델링 매입약정', d: '상가·오피스·모텔 등 LH 매입약정 공고 조건 충족 여부 (1.0점)' },
    { id: 'ENERGY', t: '그린리모델링 · 태양광 등 에너지 지원', d: '그린리모델링 이자지원·신재생에너지 지원 해당 여부 (0.75점)' },
    { id: 'VACANT', t: '빈집은행 · 2차 공공기관 지방이전 수요 지역', d: '빈집 정비·공공기관 이전 지역 수요 연계 가능성 (0.75점)' }
  ];
  var POLICY_OPTS = [[0, '해당 없음'], [1, '검토 가능'], [2, '해당·확인']];

  var PORTALS = [
    { id: 'reg', name: '등기·권리', links: [['인터넷등기소', 'https://www.iros.go.kr/']], items: [['p_reg_1', '등기사항증명서(권리관계) 열람'], ['p_reg_2', '근저당·가압류·유치권 확인']] },
    { id: 'bld', name: '건축물대장', links: [['정부24·세움터', 'https://www.eais.go.kr/']], items: [['p_bld_1', '건축물대장·위반건축물 확인'], ['p_bld_2', '용도·층별 현황·공부 확인']] },
    { id: 'land', name: '토지이용·규제', links: [['토지이음', 'https://www.eum.go.kr/']], items: [['p_land_1', '용도지역·지구단위계획 확인'], ['p_land_2', '토지이용규제·개발행위 확인']] },
    { id: 'vworld', name: '공간정보', links: [['브이월드', 'https://www.vworld.kr/']], items: [['p_vw_1', '지적도·도로 접면·항공사진 확인']] },
    { id: 'rt', name: '실거래가', links: [['국토부 실거래가', 'https://rt.molit.go.kr/']], items: [['p_rt_1', '최근 6개월 실거래 사례 확인'], ['p_rt_2', '호가·시세 비교']] },
    { id: 'price', name: '공시가격', links: [['부동산공시가격알리미', 'https://www.realtyprice.kr/']], items: [['p_pr_1', '공시가격(주택·토지) 확인']] },
    { id: 'rone', name: '부동산 통계', links: [['한국부동산원 R-ONE', 'https://www.reb.or.kr/r-one/']], items: [['p_rone_1', '임대료·공실률·수익률 통계 확인']] },
    { id: 'auc', name: '경매', links: [['대법원 경매정보', 'https://www.courtauction.go.kr/']], items: [['p_auc_1', '경매 사건·감정가·최저입찰가 확인'], ['p_auc_2', '권리분석·유치권·점유자 확인']] },
    { id: 'onbid', name: '공매·기관매각', links: [['온비드', 'https://www.onbid.co.kr/']], items: [['p_onbid_1', '공매·기관매각 물건 확인']] },
    { id: 'lh', name: 'LH 매입·임대', links: [['LH청약플러스', 'https://apply.lh.or.kr/']], items: [['p_lh_1', 'LH 매입약정·매입임대 공고 확인'], ['p_lh_2', '비주택 리모델링 매입 조건 확인']] },
    { id: 'gov', name: '정부 지원·공모', links: [['기업마당', 'https://www.bizinfo.go.kr/']], items: [['p_gov_1', '정부·지자체 지원사업 공고 확인']] },
    { id: 'law', name: '법령·조례', links: [['국가법령정보센터', 'https://www.law.go.kr/']], items: [['p_law_1', '관련 법령·시행령 조문 확인']] },
    { id: 'tax', name: '세금·체납', links: [['국세청 홈택스', 'https://www.hometax.go.kr/']], items: [['p_tax_1', '세금 체납·양도세 기준 확인']] },
    { id: 'farm', name: '농지·임업', links: [['농지은행', 'https://www.fbo.or.kr/']], items: [['p_farm_1', '농지 전용·농지은행 확인']] },
    { id: 'energy', name: '에너지·태양광', links: [['한국에너지공단', 'https://www.energy.or.kr/']], items: [['p_energy_1', '그린리모델링·태양광 지원사업 확인']] },
    { id: 'sg', name: '상권·업종', links: [['소상공인 상권정보', 'https://sg.sbiz.or.kr/']], items: [['p_sg_1', '배후 상권·공실·업종 분포 확인']] }
  ];

  var F = ['Name', 'Loc', 'Area', 'Year', 'VacMonths', 'Rehab', 'Price', 'Rent', 'Deposit', 'Vac', 'Opex', 'Loan', 'Rate', 'Hold', 'ExitCap', 'Market', 'Cases', 'ValA', 'ValB', 'ValC', 'AFee', 'AProb', 'AMonths', 'BEvict', 'BMonths', 'AcqPct', 'TaxRate', 'IncomeTaxRate', 'Years', 'CoverTo', 'CoverFrom', 'CoverContact'];
  var ASSUMPTION_DEFAULTS = { AcqPct: '4.6', TaxRate: '22', IncomeTaxRate: '20', Years: '5' };
  var CORE = ['Price', 'Area', 'Rent', 'Vac', 'Opex', 'Market'];

  var SAMPLE = {
    track: 'buy',
    f: {
      Name: '흥해읍 원도심 상가 1동 2층', Loc: '경북 포항시 북구 흥해읍 ○○리', Area: '320', Year: '1998', VacMonths: '18', Rehab: '3500',
      Price: '36000', Rent: '360', Deposit: '3000', Vac: '10', Opex: '1200', Loan: '25000', Rate: '4.5', Hold: '5', ExitCap: '6.0', Market: '52000', Cases: '3',
      ValA: '51000', ValB: '49500', ValC: '52000',
      AFee: '2500', AProb: '40', AMonths: '8', BEvict: '700', BMonths: '10', AcqPct: '4.6', TaxRate: '22', IncomeTaxRate: '20', Years: '5',
      CoverTo: '○○은행 여신팀', CoverFrom: '○○공인중개사사무소 · 홍길동', CoverContact: '054-000-0000'
    },
    legal: { L1: 'ok', L2: 'ok', L3: 'ok', L4: 'unknown', L5: 'ok', L6: 'ok' },
    policy: { LH: 2, ENERGY: 2, VACANT: 1 },
    checks: ['p_reg_1', 'p_reg_2', 'p_bld_1', 'p_auc_1', 'p_rt_1', 'p_rt_2'],
    nda: true
  };

  var state = { track: 'im', legal: {}, policy: {}, checks: {}, nda: true };
  var booted = false;

  function trackById(id) { for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) return TRACKS[i]; return TRACKS[0]; }
  function allCheckIds() { var out = []; PORTALS.forEach(function (p) { p.items.forEach(function (it) { out.push(it[0]); }); }); return out; }
  function countChecked() { var n = 0; allCheckIds().forEach(function (id) { if (state.checks[id]) n++; }); return n; }
  function readFields() { var f = {}; F.forEach(function (k) { f[k] = val('imd' + k); }); return f; }

  /* ============================================================
   * 정부 로드맵·RE:CORE 자가진단 읽기 (연동)
   * ============================================================ */
  function readRoadmap() {
    var out = { exists: false, reqOk: 0, pts: 0, maxPts: 7, chkDone: 0, chkTotal: 14, vacant: 0, region: '', decay: false, plan10: false };
    try {
      var raw = localStorage.getItem(ROADMAP_KEY);
      if (!raw) return out;
      var s = JSON.parse(raw); if (!s || typeof s !== 'object') return out;
      out.exists = true;
      var d = s.diag || {};
      out.vacant = Math.max(0, Math.floor(Number(d.vacant) || 0));
      out.region = d.region || ''; out.decay = !!d.decay; out.plan10 = !!d.plan10;
      var reqs = [d.region === 'ok', out.vacant >= 10, !!d.decay, !!d.plan10];
      out.reqOk = reqs.filter(Boolean).length;
      var excessPts = Math.min(3, Math.floor(Math.max(0, out.vacant - 10) / 2));
      var linkPts = (d.culture ? 1 : 0) + (d.startup ? 1 : 0) + (d.publicRental ? 1 : 0);
      var matchPts = d.match ? 1 : 0;
      out.pts = excessPts + linkPts + matchPts;
      var chk = s.check || {}; var done = 0;
      for (var i = 1; i <= 14; i++) if (chk['c' + i]) done++;
      out.chkDone = done;
    } catch (e) { }
    return out;
  }

  /* ============================================================
   * 저장 · 불러오기
   * ============================================================ */
  function saveState() { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, track: state.track, f: readFields(), legal: state.legal, policy: state.policy, checks: state.checks, nda: !!($('imdNda') && $('imdNda').checked) })); } catch (e) { } }
  function loadState() {
    var r = null; try { r = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { r = null; }
    if (!r || typeof r !== 'object') return false;
    if (TRACKS.some(function (t) { return t.id === r.track; })) state.track = r.track;
    if (r.legal && typeof r.legal === 'object') state.legal = r.legal;
    if (r.policy && typeof r.policy === 'object') state.policy = r.policy;
    if (r.checks && typeof r.checks === 'object') state.checks = r.checks;
    if (r.f) F.forEach(function (k) { if (r.f[k] != null) { var e = $('imd' + k); if (e) e.value = r.f[k]; } });
    if ($('imdNda')) $('imdNda').checked = r.nda !== false;
    return true;
  }
  function applyAssumptionDefaults() {
    Object.keys(ASSUMPTION_DEFAULTS).forEach(function (k) { var e = $('imd' + k); if (e && !String(e.value || '').trim()) e.value = ASSUMPTION_DEFAULTS[k]; });
    if ($('imdNda')) $('imdNda').checked = true;
  }

  /* ============================================================
   * 계산 엔진
   * ============================================================ */
  function median(arr) { var a = arr.slice().sort(function (x, y) { return x - y; }); var n = a.length; if (!n) return 0; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
  function irrCalc(cfs) {
    function npv(r) { var s = 0; for (var i = 0; i < cfs.length; i++) s += cfs[i] / Math.pow(1 + r, i); return s; }
    var lo = -0.95, hi = 5, flo = npv(lo), fhi = npv(hi);
    if (!isFinite(flo) || !isFinite(fhi) || flo * fhi > 0) return null;
    for (var k = 0; k < 90; k++) { var mid = (lo + hi) / 2, v = npv(mid); if (flo * v <= 0) { hi = mid; fhi = v; } else { lo = mid; flo = v; } }
    return (lo + hi) / 2 * 100;
  }
  function scenarioAt(v, m) {
    if (!(v > 0)) return null;
    var N = m.N;
    var entryCap = m.eff / v * 100, noiY = m.noi / v * 100;
    var eq = Math.max(0, v - m.loan);
    var cfAfter = (m.noi - m.interest) * (1 - m.incomeTaxRate / 100);
    var fv = v; /* 연 가치 성장률 0% 가정 */
    var cost = fv * m.saleCostPct / 100;
    var gain = Math.max(0, fv - cost - m.price * (1 + m.acqPct / 100));
    var tax = gain * m.taxRate / 100;
    var netExit = fv - cost - tax - m.loan;
    var total = cfAfter * N + netExit;
    var cfs = [-eq]; for (var i = 1; i <= N; i++) cfs.push(cfAfter); cfs[N] += netExit;
    var irr = eq > 0 ? irrCalc(cfs) : null;
    return { v: v, entryCap: entryCap, noiY: noiY, equity: eq, cfAfter: cfAfter, fv: fv, tax: tax, netExit: netExit, total: total, irr: irr, multiple: eq > 0 ? total / eq : null };
  }

  function compute() {
    var track = trackById(state.track);
    var f = readFields();
    var area = num(f.Area), year = num(f.Year), vacMonths = num(f.VacMonths), rehab = num(f.Rehab);
    var price = num(f.Price), rent = num(f.Rent), deposit = num(f.Deposit), vac = clamp(num(f.Vac), 0, 100);
    var opex = num(f.Opex), loan = num(f.Loan), rate = num(f.Rate), hold = num(f.Hold);
    var exitCap = String(f.ExitCap).trim() === '' ? null : num(f.ExitCap);
    var market = num(f.Market), cases = Math.max(0, Math.floor(num(f.Cases)));
    var valA = num(f.ValA), valB = num(f.ValB), valC = num(f.ValC);
    var acqPct = num(f.AcqPct), taxRate = num(f.TaxRate), incomeTaxRate = num(f.IncomeTaxRate);
    var years = Math.max(1, Math.floor(num(f.Years) || 5));
    var N = hold > 0 ? Math.max(1, Math.round(hold)) : years;
    var saleCostPct = 1.5; /* 매각비용률 참고 가정 */

    var annual = rent * 12, eff = annual * (1 - vac / 100), noi = eff - opex;
    var interest = loan * rate / 100, equity = Math.max(0, price - loan), cf = noi - interest;
    var cap = price > 0 ? annual / price * 100 : null;
    var capEff = price > 0 ? eff / price * 100 : null;
    var noiYield = price > 0 ? noi / price * 100 : null;
    var coc = equity > 0 ? cf / equity * 100 : null;
    var dscr = interest > 0 ? noi / interest : null;
    var ltv = price > 0 ? loan / price * 100 : null;
    var beVac = annual > 0 ? (1 - (opex + interest) / annual) * 100 : null;
    var margin = beVac !== null ? beVac - vac : null;
    var opexRatio = annual > 0 ? opex / annual * 100 : null;
    var ppm = area > 0 && price > 0 ? price / area : null;
    var age = year > 0 ? (new Date().getFullYear() - year) : null;

    var vals = [valA, valB, valC].filter(function (x) { return x > 0; });
    var vcount = vals.length, vsorted = vals.slice().sort(function (a, b) { return a - b; });
    var vmin = vcount ? vsorted[0] : null, vmax = vcount ? vsorted[vcount - 1] : null, vmid = vcount ? median(vals) : null;
    var vSpread = vcount >= 2 && vmid > 0 ? (vmax - vmin) / vmid : null;
    var baseVal = vcount ? vmid : (market > 0 ? market : price);
    var scenAssumed = vcount <= 1;
    var lowV = vcount >= 2 ? vmin : baseVal * 0.9;
    var highV = vcount >= 2 ? vmax : baseVal * 1.1;

    /* 전략 B (경매 저가 선점 · 리모델링) — ② 입력값 사용 */
    var acqCost = price * acqPct / 100, bEvict = num(f.BEvict);
    var totalCost = price + acqCost + bEvict + rehab;
    var bEquity = totalCost - loan;
    var bGain = market - totalCost;
    var bInterest = interest;
    var bDscr = bInterest > 0 ? noi / bInterest : null;
    var bLtv = market > 0 ? loan / market * 100 : null;
    var bCap = totalCost > 0 ? noi / totalCost * 100 : null;
    var bTaxOnGain = Math.max(0, bGain) * taxRate / 100;
    var bAfterTax = (bGain - bTaxOnGain) + noi * (1 - incomeTaxRate / 100) * N;
    var bRoe = bEquity > 0 ? bAfterTax / bEquity * 100 : null;
    var bMonthly = bAfterTax / (N * 12);

    /* 전략 A (기존 건물주 설득 · 상생협약) — 무자본 중개·PM 보수 */
    var aFee = num(f.AFee), aProb = clamp(num(f.AProb), 0, 100), aMonths = Math.max(1, num(f.AMonths) || 1);
    var aExp = aFee * aProb / 100;
    var aAfterTax = aExp * (1 - incomeTaxRate / 100);
    var aMonthly = aAfterTax / aMonths;

    var m = {
      track: track, f: f, area: area, year: year, age: age, vacMonths: vacMonths, rehab: rehab,
      price: price, rent: rent, deposit: deposit, vac: vac, opex: opex, loan: loan, rate: rate, hold: hold,
      exitCap: exitCap, market: market, cases: cases, valA: valA, valB: valB, valC: valC, vcount: vcount,
      vmin: vmin, vmax: vmax, vmid: vmid, vSpread: vSpread, baseVal: baseVal, scenAssumed: scenAssumed, lowV: lowV, highV: highV,
      annual: annual, eff: eff, noi: noi, interest: interest, equity: equity, cf: cf, cap: cap, capEff: capEff,
      noiYield: noiYield, coc: coc, dscr: dscr, ltv: ltv, beVac: beVac, margin: margin, opexRatio: opexRatio, ppm: ppm,
      acqPct: acqPct, taxRate: taxRate, incomeTaxRate: incomeTaxRate, years: years, N: N, saleCostPct: saleCostPct, hasPrice: price > 0,
      ab: { aFee: aFee, aProb: aProb, aMonths: aMonths, aExp: aExp, aAfterTax: aAfterTax, aMonthly: aMonthly,
        acqCost: acqCost, bEvict: bEvict, totalCost: totalCost, bEquity: bEquity, bGain: bGain, bDscr: bDscr, bLtv: bLtv, bCap: bCap,
        bTaxOnGain: bTaxOnGain, bAfterTax: bAfterTax, bRoe: bRoe, bMonthly: bMonthly, bMonths: Math.max(1, num(f.BMonths) || 1) }
    };
    m.scen = { low: scenarioAt(lowV, m), base: scenarioAt(baseVal, m), high: scenarioAt(highV, m) };
    m.checks = crossChecks(m);
    return m;
  }

  /* ============================================================
   * 7축 고정 산식 (합계 100)
   * ============================================================ */
  function score(m) {
    var axes = [];
    /* ① 자료 무결성 15 */
    var filled = CORE.filter(function (k) { return String(m.f[k] == null ? '' : m.f[k]).trim() !== ''; }).length;
    var a1 = r1(filled / 6 * 6), chk = countChecked(), a2 = r1(Math.min(9, chk * 1.5));
    axes.push({ id: 'data', name: '① 자료 무결성', max: 15, score: r1(a1 + a2),
      detail: '핵심 입력 6항목 중 ' + filled + '개 완성 → ' + a1 + '/6 · 공적 원자료 확인 체크 ' + chk + '건 → ' + a2 + '/9 (체크 1건당 1.5점, 상한 9점)' });

    /* ② 시장 근거성 15 */
    var c = r1(Math.min(8, m.cases * 2));
    var ratio = (m.market > 0 && m.price > 0) ? m.price / m.market : null;
    var d = ratio === null ? 0 : (ratio <= 0.90 ? 7 : ratio <= 1.00 ? 5 : ratio <= 1.10 ? 3 : ratio <= 1.25 ? 1 : 0);
    axes.push({ id: 'market', name: '② 시장 근거성', max: 15, score: r1(c + d),
      detail: '확인한 시세·거래 근거 ' + m.cases + '건 → ' + c + '/8 (건당 2점) · 낙찰가/재생 후 시세 = ' + (ratio === null ? '미입력' : pct(ratio * 100)) + ' → ' + d + '/7 (90% 이하 7 · 100% 이하 5 · 110% 이하 3 · 125% 이하 1)' });

    /* ③ 가치 삼각검증 15 */
    var e = m.vcount >= 3 ? 8 : m.vcount === 2 ? 5 : m.vcount === 1 ? 2 : 0;
    var fs = m.vcount < 2 ? 0 : (m.vSpread <= 0.15 ? 7 : m.vSpread <= 0.25 ? 5 : m.vSpread <= 0.40 ? 3 : 1);
    axes.push({ id: 'tri', name: '③ 가치 삼각검증', max: 15, score: r1(e + fs),
      detail: '제시한 방법 ' + m.vcount + '개(거래사례·수익환원·원가) → ' + e + '/8 · 값 괴리율 ' + (m.vSpread === null ? '—' : pct(m.vSpread * 100)) + ' → ' + fs + '/7 (15% 이하 7 · 25% 이하 5 · 40% 이하 3)' });

    /* ④ 현금흐름 품질 15 */
    var g1 = (m.price <= 0 || m.capEff === null) ? 0 : (m.capEff >= 8 ? 5 : m.capEff >= 6 ? 4 : m.capEff >= 4.5 ? 3 : m.capEff >= 3 ? 1.5 : 0);
    var g2 = m.price <= 0 ? 0 : (m.loan <= 0 ? 4 : (m.interest <= 0 ? 1 : (m.dscr >= 1.5 ? 5 : m.dscr >= 1.25 ? 4 : m.dscr >= 1.0 ? 2 : 0)));
    var g3 = (m.price <= 0 || m.margin === null) ? 0 : (m.margin >= 15 ? 5 : m.margin >= 8 ? 4 : m.margin >= 3 ? 2.5 : m.margin >= 0 ? 1 : 0);
    axes.push({ id: 'cf', name: '④ 현금흐름 품질', max: 15, score: r1(g1 + g2 + g3),
      detail: '실질 Cap Rate ' + pct(m.capEff) + ' → ' + g1 + '/5 (8%↑5 · 6%↑4 · 4.5%↑3 · 3%↑1.5) · DSCR ' + (m.loan <= 0 ? '무차입' : (m.dscr === null ? '—' : m.dscr.toFixed(2))) + ' → ' + g2 + '/5 (무차입 4 · 1.5↑5 · 1.25↑4 · 1.0↑2) · 손익분기 공실률 여유 ' + (m.margin === null ? '—' : pct(m.margin, 1) + 'p') + ' → ' + g3 + '/5 (15p↑5 · 8p↑4 · 3p↑2.5 · 0p↑1)' });

    /* ⑤ 출구 유동성 15 (공실 상가·비주택 재생 유동성 기준 3/6) */
    var h1 = 3;
    var h2 = m.hold > 0 ? (m.hold <= 3 ? 5 : m.hold <= 5 ? 4 : m.hold <= 7 ? 2.5 : m.hold <= 10 ? 1.5 : m.hold <= 15 ? 0.5 : 0) : 2;
    var h3 = (m.exitCap === null || m.capEff === null) ? 0 : ((m.exitCap - m.capEff) <= 0 ? 4 : (m.exitCap - m.capEff) <= 0.5 ? 3 : (m.exitCap - m.capEff) <= 1 ? 2 : (m.exitCap - m.capEff) <= 2 ? 1 : 0);
    var spreadTxt = m.exitCap === null ? '미입력' : (m.capEff === null ? '—' : pct(m.exitCap - m.capEff, 2) + 'p');
    axes.push({ id: 'exit', name: '⑤ 출구 유동성', max: 15, score: r1(h1 + h2 + h3),
      detail: '공실 상가·비주택 재생 유동성 ' + h1 + '/6 · 목표 보유기간 ' + (m.hold > 0 ? m.hold + '년' : '미입력') + ' → ' + h2 + '/5 (3년 이하 5 · 5년 이하 4 · 7년 이하 2.5 · 10년 이하 1.5) · 출구 Cap − 실질 Cap ' + spreadTxt + ' → ' + h3 + '/4 (0 이하 4 · 0.5p 이하 3 · 1p 이하 2 · 2p 이하 1)' });

    /* ⑥ 법률·실행 위험 15 */
    var lsc = 0, lbad = [], lunk = [];
    LEGAL_ITEMS.forEach(function (it) {
      var v = state.legal[it.id] || 'unknown';
      if (v === 'ok') lsc += 2.5; else if (v === 'unknown') { lsc += 0.5; lunk.push(it.t); } else lbad.push(it.t);
    });
    axes.push({ id: 'legal', name: '⑥ 법률·실행 위험', max: 15, score: r1(lsc),
      detail: '확인·문제없음 ' + (LEGAL_ITEMS.length - lunk.length - lbad.length) + ' · 미확인 ' + lunk.length + ' · 문제 있음 ' + lbad.length + ' → 항목당 2.5 / 미확인 0.5 / 문제 0' });

    /* ⑦ 정책수혜 적합도 10 = RE:CORE 자동 7.5 + 수동 2.5 */
    var rd = readRoadmap();
    var p1 = r1(rd.reqOk * 1.0); /* RE:CORE 기본 요건 4개 × 1점 */
    var p2 = r1(rd.pts / rd.maxPts * 1.0); /* 참고 가점 7점 → 1점 */
    var p3 = r1(rd.chkDone / rd.chkTotal * 2.5); /* 주거전환 14 체크 → 2.5점 */
    var pLH = r1((parseInt(state.policy.LH || '0', 10) || 0) / 2 * 1.0);
    var pEN = r1((parseInt(state.policy.ENERGY || '0', 10) || 0) / 2 * 0.75);
    var pVA = r1((parseInt(state.policy.VACANT || '0', 10) || 0) / 2 * 0.75);
    axes.push({ id: 'policy', name: '⑦ 정책수혜 적합도', max: 10, score: r1(p1 + p2 + p3 + pLH + pEN + pVA),
      detail: (rd.exists ? '🏛️ 로드맵 자가진단 연동 — RE:CORE 요건 ' + rd.reqOk + '/4 → ' + p1 + '/4 · 참고 가점 ' + rd.pts + '/' + rd.maxPts + ' → ' + p2 + '/1 · 주거전환 14 체크 ' + rd.chkDone + '/14 → ' + p3 + '/2.5'
        : '🏛️ 로드맵 자가진단 미입력(0) — 정부 로드맵·RE:CORE 탭에서 자가진단·체크리스트를 채우면 자동 반영') + ' · 수동: LH 매입약정 ' + pLH + '/1 · 에너지 지원 ' + pEN + '/0.75 · 빈집·이전 수요 ' + pVA + '/0.75' });

    var total = r1(axes.reduce(function (a, x) { return a + x.score; }, 0));
    var grade = total >= 80 ? 'A' : total >= 65 ? 'B' : total >= 50 ? 'C' : 'D';
    var gdesc = { A: '우선 검토', B: '검토 가능', C: '보완 필요', D: '보류' }[grade];
    return { axes: axes, total: total, grade: grade, gdesc: gdesc, lunk: lunk, lbad: lbad, rd: rd, rdExists: rd.exists };
  }

  function verdictOf(m, sc) {
    var total = sc.total, t = state.track;
    if (!m.hasPrice) return { key: 'wait', label: '입력 대기', line: '낙찰가·매입가를 입력하면 7축 점수와 문서 판단이 나옵니다. (지금은 입력 중간값으로 점수만 미리 계산)' };
    var dscrOk = (m.dscr === null || m.dscr >= 1.25), capOk = (m.capEff !== null && m.capEff >= 4.5), ltvOk = (m.ltv !== null && m.ltv <= 60);
    if (t === 'buy') {
      if (m.dscr !== null && m.dscr < 1.0) return { key: 'pass', label: 'PASS', line: 'PASS — DSCR ' + m.dscr.toFixed(2) + '(1.0 미만): 연 이자도 NOI로 못 내는 구조입니다.' };
      if (total >= 75 && dscrOk && capOk) return { key: 'buy', label: 'BUY', line: 'BUY — 종합 ' + total + '점(75 이상) · DSCR ' + (m.dscr === null ? '무차입' : m.dscr.toFixed(2)) + '(1.25 이상) · 실질 Cap Rate ' + pct(m.capEff) + '(4.5% 이상) 모두 충족.' };
      var unmet = [];
      if (total < 75) unmet.push('종합 점수 ' + total + '점(75 미만)');
      if (!dscrOk) unmet.push('DSCR ' + m.dscr.toFixed(2) + '(1.25 미만)');
      if (!capOk) unmet.push('실질 Cap Rate ' + pct(m.capEff) + '(4.5% 미만)');
      if (total >= 55) return { key: 'hold', label: 'HOLD', line: 'HOLD — ' + unmet.join(' · ') + ' 보완 후 재검토.' };
      return { key: 'pass', label: 'PASS', line: 'PASS — 종합 ' + total + '점(55 미만) · ' + unmet.join(' · ') };
    }
    if (t === 'im') {
      if (total >= 80) return { key: 'ok', label: '매각 IM 배포 가능', line: '매각 IM 완성 — 종합 ' + total + '점(A). 투자자·지자체에 제시할 수 있는 수준입니다.' };
      if (total >= 65) return { key: 'hold', label: '보완 후 배포', line: '배포 가능 — 종합 ' + total + '점(B). 아래 보완 항목을 확인한 뒤 제시하세요.' };
      if (total >= 50) return { key: 'hold', label: '보완 필요', line: '보완 후 배포 — 종합 ' + total + '점(C). 미확인·추가 실사 항목을 먼저 채우세요.' };
      return { key: 'pass', label: '배포 보류', line: '자료 보완 필요 — 종합 ' + total + '점(D). 핵심 입력과 공적 원자료 확인이 부족합니다.' };
    }
    if (total >= 75 && ltvOk && dscrOk && capOk) return { key: 'ok', label: '사전검토 적합', line: '사전검토 적합 가능성 — 종합 ' + total + '점 · LTV ' + pct(m.ltv) + '(60% 이하) · DSCR ' + (m.dscr === null ? '무차입' : m.dscr.toFixed(2)) + ' · 실질 Cap Rate ' + pct(m.capEff) + '. 최종 판단은 감정평가·본심사에서 이루어집니다.' };
    var miss = [];
    if (total < 75) miss.push('종합 ' + total + '점(75 미만)');
    if (!ltvOk) miss.push('LTV ' + pct(m.ltv) + '(60% 초과)');
    if (!dscrOk) miss.push('DSCR ' + (m.dscr === null ? '—' : m.dscr.toFixed(2)) + '(1.25 미만)');
    if (!capOk) miss.push('실질 Cap Rate ' + pct(m.capEff) + '(4.5% 미만)');
    if (total >= 55) return { key: 'hold', label: '보완 필요', line: '추가 실사·보완 필요 — ' + miss.join(' · ') };
    return { key: 'pass', label: '부적합 신호', line: '부적합 신호 — 종합 ' + total + '점(55 미만) · ' + miss.join(' · ') };
  }

  /* ============================================================
   * 숫자 교차검증기 (+ 전략 A/B 교차검증)
   * ============================================================ */
  function crossChecks(m) {
    var out = [];
    function add(sev, t) { out.push({ sev: sev, t: t }); }
    if (m.hasPrice && m.cap !== null && m.capEff !== null && (m.cap - m.capEff) >= 1.5) {
      add('warn', '명목 Cap Rate ' + pct(m.cap) + ' → 실질 Cap Rate ' + pct(m.capEff) + ' (공실률 ' + pct(m.vac, 0) + ' 반영 시 ' + pct(m.cap - m.capEff, 1) + 'p 하락). 명목 수익률만 보고하지 말고 실질 기준으로 판단하세요.');
    }
    if (m.dscr !== null && m.dscr < 1.0) add('bad', 'DSCR ' + m.dscr.toFixed(2) + ' — 연 이자(' + man(m.interest) + ')가 NOI(' + man(m.noi) + ')보다 큽니다. 대출 규모·금리·임대료를 다시 보세요.');
    else if (m.dscr !== null && m.dscr < 1.25) add('warn', 'DSCR ' + m.dscr.toFixed(2) + ' — 연 이자 대비 NOI가 1.25배 미만입니다. 대출 규모·금리를 조정하거나 임대료를 점검하세요.');
    if (m.loan > 0 && m.rate <= 0) add('info', '대출금 ' + man(m.loan) + '이 있지만 대출 금리가 비어 있어 DSCR을 계산할 수 없습니다.');
    if (m.beVac !== null && m.beVac < m.vac) add('bad', '손익분기 공실률 ' + pct(m.beVac) + ' < 재생 후 공실률 ' + pct(m.vac, 0) + ' — 이 공실률에서는 운영비·이자를 낼 수 없습니다.');
    else if (m.beVac !== null && m.margin !== null && m.margin < 3) add('warn', '손익분기 공실률 ' + pct(m.beVac) + ' − 재생 후 공실률 ' + pct(m.vac, 0) + ' = 여유 ' + pct(m.margin) + 'p — 공실이 조금만 늘어도 적자로 전환됩니다.');
    if (m.ltv !== null && m.ltv > 100) add('bad', 'LTV ' + pct(m.ltv) + ' — 대출금이 매입가를 넘습니다.');
    else if (m.ltv !== null && m.ltv > 70) add('warn', 'LTV ' + pct(m.ltv) + ' — 70%를 넘으면 금리 상승 시 이자 부담이 커집니다.');
    if (m.market > 0 && m.price > 0) {
      var r = m.price / m.market;
      if (r > 1.10) add('warn', '낙찰가·매입가가 재생 후 추정 시세 대비 +' + pct((r - 1) * 100) + ' 높습니다 (' + man(m.price) + ' vs ' + man(m.market) + ').');
      else if (r < 0.85) add('info', '낙찰가·매입가가 재생 후 시세 대비 −' + pct((1 - r) * 100) + ' 낮습니다 (' + man(m.price) + ' vs ' + man(m.market) + ') — 저가 근거(경매·급매·하자·권리)를 확인하세요.');
    }
    if (m.price > 0 && m.deposit >= m.price * 0.8) add('warn', '보증금 합계 ' + man(m.deposit) + '이 매입가의 ' + pct(m.deposit / m.price * 100) + ' — 임차인 보증금 반환 부담이 큽니다.');
    if (m.opexRatio !== null && m.opexRatio > 30) add('warn', '연 운영비가 잠재 연임대의 ' + pct(m.opexRatio) + ' — 운영비 구조를 점검하세요.');
    if (m.noi < 0 && m.hasPrice) add('bad', 'NOI가 ' + man(m.noi) + ' 적자입니다 — 공실률·운영비·임대료를 다시 보세요.');
    if (m.cf < 0 && m.noi >= 0 && m.hasPrice) add('warn', '연 현금흐름(세전) ' + man(m.cf) + ' 적자 — 이자 부담이 NOI보다 큽니다.');
    if (m.vcount === 0) add('info', '가치 삼각검증 값 3개(거래사례·수익환원·원가)가 모두 비어 — 기준 가치는 ' + (m.market > 0 ? '재생 후 추정 시세' : '낙찰가·매입가') + '로 대체했습니다.');
    else if (m.vcount === 1) add('info', '가치 삼각검증 값이 1개뿐입니다 — ±10% 가정으로 시나리오를 만들었습니다. 다른 방법의 값을 대보세요.');
    if (m.vcount >= 2 && m.vSpread > 0.25) add('warn', '가치 삼각검증 괴리율 ' + pct(m.vSpread * 100) + ' (' + man(m.vmin) + ' ~ ' + man(m.vmax) + ') — 방법별 차이가 큽니다. 산출 근거를 다시 확인하세요.');
    if (m.age !== null && m.age >= 25) add('warn', '준공 ' + m.age + '년 — 내진·석면·설비 교체·리모델링 비용을 예산에 넣고 실사하세요.');
    if (m.exitCap !== null && m.capEff !== null && (m.exitCap - m.capEff) > 1.0) add('warn', '출구 Cap Rate ' + pct(m.exitCap) + '가 실질 Cap Rate ' + pct(m.capEff) + '보다 ' + pct(m.exitCap - m.capEff, 2) + 'p 높습니다 — 매각 시 가치가 낮아질 수 있습니다.');
    if (m.scen.base && m.scen.base.irr !== null && m.scen.base.irr < 3) add('info', '기준 시나리오 세후 IRR ' + pct(m.scen.base.irr) + ' — 예금·채권 대비 낮은 편입니다.');
    if (m.vacMonths > 0 && m.vacMonths < 12) add('info', '장기 공실 기간 ' + m.vacMonths + '개월 — 원도심 RE:CORE 요건(1년 이상 장기 공실)에 미달할 수 있습니다.');

    /* ── 전략 A vs B 교차검증 ── */
    if (m.hasPrice) {
      var ab = m.ab;
      if (ab.aFee > 0 && ab.aProb <= 0) add('info', '전략 A 성공 확률이 0%로 입력돼 기대 보수가 0입니다 — 성공 확률을 적어 주세요.');
      else if (ab.aProb > 0 && ab.aProb < 30) add('warn', '전략 A 성공 확률 ' + pct(ab.aProb, 0) + ' — 낮은 편입니다(건물주 설득·10호 확보 관문).');
      if (ab.totalCost > 0 && m.market > 0 && ab.bGain <= 0) add('bad', '전략 B 역마진 — 총투자비 ' + man(ab.totalCost) + '(낙찰가+취득부대비+명도비+리모델링) ≥ 재생 후 시세 ' + man(m.market) + '. 차익 ' + man(ab.bGain) + '.');
      if (m.rehab > 0 && m.market > 0 && m.rehab > m.market * 0.3) add('warn', '리모델링·수선 비용 ' + man(m.rehab) + '이 재생 후 시세의 ' + pct(m.rehab / m.market * 100) + ' — 공사비 과다·공사 기간 리스크를 점검하세요.');
      if (ab.bEquity <= 0 && ab.totalCost > 0) add('bad', '전략 B 자기자본 ' + man(ab.bEquity) + ' — 대출이 총투자비를 넘습니다(총투자비 ' + man(ab.totalCost) + ' vs 대출 ' + man(m.loan) + ').');
      else if (ab.bLtv !== null && ab.bLtv > 70) add('warn', '전략 B LTV ' + pct(ab.bLtv) + '(시세 기준) — 70%를 넘으면 금리 상승 시 이자 부담이 커집니다.');
      if (ab.bDscr !== null && ab.bDscr < 1.25) add('warn', '전략 B DSCR ' + ab.bDscr.toFixed(2) + ' — 재생 후 NOI가 연 이자의 1.25배 미만입니다.');
      if (ab.bMonths > 0 && ab.aMonths > 0 && ab.bMonths > ab.aMonths * 2) add('info', '전략 B 소요 기간 ' + ab.bMonths + '개월이 전략 A(' + ab.aMonths + '개월)의 2배를 넘습니다 — 자금 묶임 기간을 비교하세요.');
      if (ab.aMonthly > 0 || ab.bMonthly !== 0) {
        if (ab.aAfterTax > 0 && ab.bAfterTax > 0) {
          add('info', '월 환산 세후수익 — 전략 A ' + man(ab.aMonthly) + '/월 vs 전략 B ' + man(ab.bMonthly) + '/월 → 숫자 기준 ' + (ab.aMonthly >= ab.bMonthly ? '전략 A' : '전략 B') + '가 유리.');
        }
      }
    }
    if (!out.length && m.hasPrice) add('ok', '수치상 두드러진 불일치가 없습니다 — 등기부등본·임대차 계약·현장 확인을 다시 해 주세요.');
    return out;
  }

  /* ============================================================
   * 미확인 · 추가 실사 항목
   * ============================================================ */
  function todoList(m) {
    var miss = [];
    [['Price', '낙찰가·매입가'], ['Area', '면적'], ['Rent', '재생 후 월 임대료'], ['Vac', '재생 후 공실률'], ['Opex', '연 운영비'], ['Market', '재생 후 추정 시세'], ['Cases', '시세·거래 근거 건수'], ['ExitCap', '출구 Cap Rate'], ['Hold', '목표 보유기간'], ['Rehab', '리모델링·수선 비용'], ['VacMonths', '장기 공실 기간']]
      .forEach(function (x) { if (String(m.f[x[0]] == null ? '' : m.f[x[0]]).trim() === '') miss.push(x[1]); });
    if (m.loan > 0 && m.rate <= 0) miss.push('대출 금리');
    if (m.vcount < 3) miss.push('가치 삼각검증 값 ' + (3 - m.vcount) + '개(거래사례·수익환원·원가)');

    var portals = [];
    PORTALS.forEach(function (p) {
      var un = p.items.filter(function (it) { return !state.checks[it[0]]; }).map(function (it) { return it[1]; });
      if (un.length) portals.push({ name: p.name + ' (' + p.links[0][0] + ')', items: un });
    });
    var lunk = [], lbad = [];
    LEGAL_ITEMS.forEach(function (it) { var v = state.legal[it.id] || 'unknown'; if (v === 'unknown') lunk.push(it.t); else if (v === 'bad') lbad.push(it.t); });
    var extra = [];
    if (m.age !== null && m.age >= 20) extra.push('노후 실사: 준공 ' + m.age + '년 — 내진·석면·설비·누수');
    if (m.vac >= 20) extra.push('공실률 ' + pct(m.vac, 0) + ' — 임대차 재구성·용도변경 검토');
    if (m.dscr !== null && m.dscr < 1.25) extra.push('현금흐름 실사: DSCR ' + m.dscr.toFixed(2) + ' — 임대차 계약서·연체·관리비 원장');
    if (m.vcount < 2) extra.push('가치 근거 실사: 실거래가·감정가·호가 원문 확인');
    if (!m.ab || m.ab.aFee <= 0) extra.push('전략 A 보수·성공확률 미입력 — 비교표를 채워 주세요');
    if (m.rehab <= 0) extra.push('리모델링·수선 비용 미입력 — 수선 견적 탭·업체 견적으로 확인');
    var rd = readRoadmap();
    if (!rd.exists) extra.push('🏛️ 정부 로드맵·RE:CORE 탭 자가진단 미입력 — 7축 정책수혜 적합도가 0으로 계산됩니다');
    else if (rd.chkDone < 14) extra.push('주거전환 14개 체크리스트 ' + rd.chkDone + '/14 — 남은 ' + (14 - rd.chkDone) + '항목 확인');
    return { miss: miss, portals: portals, lunk: lunk, lbad: lbad, extra: extra };
  }

  /* ============================================================
   * 커버레터 · NDA
   * ============================================================ */
  function coverLetter(m) {
    var to = val('imdCoverTo') || '[수신처]';
    var from = val('imdCoverFrom') || '[발신 사무소·성명]';
    var contact = val('imdCoverContact');
    var L = [];
    L.push('수신: ' + to);
    L.push('발신: ' + from + (contact ? ' (' + contact + ')' : ''));
    L.push('일자: ' + todayISO());
    L.push('제목: [' + (m.f.Name || '매물명') + '] ' + m.track.doc + (m.track.id === 'im' ? ' — 비공개 검토 자료' : ' — 참고 자료'));
    L.push('');
    L.push('안녕하세요. ' + from + '입니다.');
    if (m.track.id === 'im') {
      L.push('보내드리는 자료는 ' + (m.f.Name || '해당 물건') + '의 공실 상가 재생 매각을 위한 물건정보 요약서(IM)입니다. 장기 공실 현황·재생 컨셉·재생 후 임대수익·가치·정책 수혜·전략 A/B를 한 장으로 정리했습니다.');
      L.push('수치 중 일부는 입력값과 참고 가정에 따른 추정이며, 실사·감정평가·법률·세무 검토를 대체하지 않습니다. RE:CORE·LH 매입약정 등 정책 사업의 선정·지원을 보장하지 않습니다.');
    } else if (m.track.id === 'buy') {
      L.push('보내드리는 자료는 ' + (m.f.Name || '해당 물건') + '의 경매·매수 검토를 위한 투자분석 보고서입니다. 7축 100점 점수와 DSCR·실질 Cap Rate 기준으로 BUY / HOLD / PASS를 정리했습니다.');
      L.push('본 보고서는 참고용이며 투자 권유가 아닙니다. 수치 중 일부는 참고 가정에 따른 추정이므로 실제 투자 판단 전 실사·감정평가·전문가 검토가 필요합니다.');
    } else {
      L.push('보내드리는 자료는 ' + (m.f.Name || '해당 물건') + '의 리모델링 자금·담보 사전검토 참고자료입니다. 담보가치·LTV·DSCR·리모델링 후 가치·실사 항목을 정리했습니다.');
      L.push('본 자료는 감정평가를 대체하지 않는 참고용 사전 정리 자료이며, 최종 담보가치·여신 여부는 감정평가와 금융기관 본심사에서 결정됩니다.');
    }
    L.push('궁금하신 점이나 추가로 필요한 자료가 있으면 편하게 연락 주세요. 감사합니다.');
    L.push('');
    L.push(from + (contact ? ' · ' + contact : ''));
    if ($('imdNda') && $('imdNda').checked) {
      L.push('');
      L.push('[비밀유지(NDA) 확인 문구]');
      L.push('본 자료는 비공개 검토 목적의 정보로, 수신자는 자료의 내용을 제3자에게 공개·복제·배포하거나 본 검토 목적 외로 사용하지 않는 것에 동의합니다. 자료의 내용은 사전 안내 없이 변경될 수 있으며, 투자·대출·계약·정책 선정을 보장하지 않습니다.');
    }
    return L.join('\n');
  }

  /* ============================================================
   * 문서 (Markdown) · 인쇄용 HTML
   * ============================================================ */
  function pill(t) { return '[' + t + ']'; }
  function mdTable(rows) { var out = []; rows.forEach(function (r, i) { out.push('| ' + r[0] + ' | ' + String(r[1]).replace(/\|/g, '/').replace(/\n/g, ' ') + ' |'); if (i === 0) out.push('| --- | --- |'); }); return out.join('\n'); }
  function scenRow(label, s) { if (!s) return [label, '—']; return [label, s.v]; }

  function buildMarkdown(m, sc, vd) {
    var td = todoList(m), rd = sc.rd;
    var L = [];
    L.push('# ' + m.track.doc + ' — ' + (m.f.Name || '매물명 미입력'));
    L.push('');
    L.push('작성일 ' + todayISO() + ' · 공실 상가 재생 프로젝트 v1.4 · 규칙 기반 참고용 초안 · 외부 부동산 API 미연동');
    L.push('');
    L.push('## 0. 커버레터');
    L.push(coverLetter(m));
    L.push('');
    L.push('## 1. 한 줄 판단');
    L.push('- 문서 트랙: ' + m.track.doc + ' (' + m.track.sub + ')');
    L.push('- 물건: ' + (m.f.Name || '—') + (m.f.Loc ? ' · ' + m.f.Loc : '') + (m.area > 0 ? ' · ' + m.area.toLocaleString('ko-KR') + '㎡' : '') + (m.age !== null ? ' · 준공 ' + m.year + '년(' + m.age + '년차)' : '') + (m.vacMonths > 0 ? ' · 장기 공실 ' + m.vacMonths + '개월' : ''));
    L.push('- 종합 점수: ' + sc.total + ' / 100 → 등급 ' + sc.grade + ' (' + sc.gdesc + ')');
    L.push('- 문서 판단: ' + vd.label + ' — ' + vd.line);
    L.push('');
    L.push('## 2. 핵심 지표 — 출처 4유형 배지');
    L.push('- 낙찰가·매입가: ' + (m.hasPrice ? man(m.price) : '—') + ' ' + pill('사용자 입력') + (m.ppm ? ' · ㎡당 ' + man(m.ppm) + ' ' + pill('산식 계산') : ''));
    L.push('- 재생 후 월 임대료: ' + man(m.rent) + ' ' + pill('사용자 입력') + ' → 연 ' + man(m.annual) + ' ' + pill('산식 계산'));
    L.push('- 보증금 합계: ' + man(m.deposit) + ' ' + pill('사용자 입력') + ' · 리모델링·수선 비용: ' + man(m.rehab) + ' ' + pill('사용자 입력'));
    L.push('- 재생 후 공실률: ' + pct(m.vac, 0) + ' ' + pill('사용자 입력') + ' → 실효 연임대 ' + man(m.eff) + ' ' + pill('산식 계산'));
    L.push('- 연 운영비: ' + man(m.opex) + ' ' + pill('사용자 입력') + ' → NOI ' + man(m.noi) + ' ' + pill('산식 계산'));
    L.push('- 명목 Cap Rate: ' + pct(m.cap) + ' ' + pill('산식 계산') + ' · 실질 Cap Rate: ' + pct(m.capEff) + ' ' + pill('산식 계산') + ' · NOI 수익률: ' + pct(m.noiYield) + ' ' + pill('산식 계산'));
    L.push('- 대출금: ' + man(m.loan) + ' ' + pill('사용자 입력') + ' · 금리 ' + (m.rate || 0) + '% ' + pill('사용자 입력') + (m.ltv !== null ? ' · LTV ' + pct(m.ltv) + ' ' + pill('산식 계산') : ''));
    L.push('- 연 이자: ' + man(m.interest) + ' ' + pill('산식 계산') + ' · 연 이자보상배율(DSCR): ' + (m.loan <= 0 ? '무차입' : (m.dscr === null ? '—' : m.dscr.toFixed(2))) + ' ' + pill('산식 계산'));
    L.push('- 자기자본: ' + man(m.equity) + ' ' + pill('산식 계산') + ' · 연 현금흐름(세전): ' + man(m.cf) + ' ' + pill('산식 계산') + ' · 자기자본수익률: ' + pct(m.coc) + ' ' + pill('산식 계산'));
    L.push('- 손익분기 공실률: ' + pct(m.beVac) + ' ' + pill('산식 계산') + (m.margin !== null ? ' · 재생 후 공실률 대비 여유 ' + pct(m.margin, 1) + 'p ' + pill('산식 계산') : ''));
    L.push('- 재생 후 추정 시세: ' + (m.market > 0 ? man(m.market) + ' ' + pill('사용자 입력') : '—') + ' · 시세·거래 근거 ' + m.cases + '건 ' + pill('사용자 입력'));
    L.push('- 출구 Cap Rate: ' + (m.exitCap === null ? '—' : pct(m.exitCap) + ' ' + pill('사용자 입력')) + ' · 목표 보유기간: ' + (m.hold > 0 ? m.hold + '년 ' + pill('사용자 입력') : '미입력'));
    L.push('- 공적 원자료 확인: ' + countChecked() + ' / ' + allCheckIds().length + '건 체크 ' + pill('공적 원자료 확인'));
    L.push('');
    L.push('## 3. 7축 고정 산식 — 합계 100점');
    sc.axes.forEach(function (a) { L.push('- ' + a.name + ': ' + a.score + ' / ' + a.max + ' — ' + a.detail); });
    L.push('- **종합: ' + sc.total + ' / 100 · 등급 ' + sc.grade + ' (' + sc.gdesc + ')**');
    L.push('');
    L.push('## 4. 보수 · 기준 · 상방 3시나리오 가치 범위');
    L.push(m.scenAssumed ? '*가치 삼각검증 값이 1개 이하라 보수·상방은 ±10% 참고 가정을 적용했습니다.*' : '*거래사례비교·수익환원·원가(감정가) 값의 최소·중앙·최대값을 사용했습니다.*');
    L.push(mdTable([
      ['시나리오', '가치', '실질 Cap Rate', 'NOI 수익률', '자기자본', m.N + '년 세후 누적', '세후 IRR'],
      ['보수', man(m.scen.low && m.scen.low.v), pct(m.scen.low && m.scen.low.entryCap), pct(m.scen.low && m.scen.low.noiY), man(m.scen.low && m.scen.low.equity), man(m.scen.low && m.scen.low.total), m.scen.low && m.scen.low.irr !== null ? pct(m.scen.low.irr) : '—'],
      ['기준', man(m.scen.base && m.scen.base.v), pct(m.scen.base && m.scen.base.entryCap), pct(m.scen.base && m.scen.base.noiY), man(m.scen.base && m.scen.base.equity), man(m.scen.base && m.scen.base.total), m.scen.base && m.scen.base.irr !== null ? pct(m.scen.base.irr) : '—'],
      ['상방', man(m.scen.high && m.scen.high.v), pct(m.scen.high && m.scen.high.entryCap), pct(m.scen.high && m.scen.high.noiY), man(m.scen.high && m.scen.high.equity), man(m.scen.high && m.scen.high.total), m.scen.high && m.scen.high.irr !== null ? pct(m.scen.high.irr) : '—']
    ]));
    L.push('*세후 누적·IRR은 보유 ' + m.N + '년 · 양도세율 ' + m.taxRate + '% · 임대소득세율 ' + m.incomeTaxRate + '% · 취득부대비율 ' + m.acqPct + '% · 매각비용률 ' + m.saleCostPct + '% · 연 가치 성장률 0% ' + pill('참고 가정') + ' 기준입니다.*');
    L.push('');
    L.push('## 5. 전략 A vs 전략 B — 숫자 교차검증 비교표');
    var ab = m.ab;
    L.push(mdTable([
      ['구분', '전략 A (기존 건물주 설득 · 상생협약)', '전략 B (경매 저가 선점 · 리모델링)'],
      ['초기 자기자본', '0원 (무자본)', man(ab.bEquity) + ' (' + pill('산식 계산') + ')'],
      ['총투자비', '—', man(ab.totalCost) + ' = 낙찰가 ' + man(m.price) + ' + 취득부대비 ' + man(ab.acqCost) + ' + 명도비 ' + man(ab.bEvict) + ' + 리모델링 ' + man(m.rehab)],
      ['세전 기대수익', man(ab.aExp) + ' = 보수 ' + man(ab.aFee) + ' × 성공확률 ' + pct(ab.aProb, 0) + ' ' + pill('참고 가정'), man(ab.bGain) + ' (재생 후 시세 − 총투자비) + 연 NOI ' + man(m.noi) + ' × ' + m.N + '년'],
      ['세후 기대수익', man(ab.aAfterTax), man(ab.bAfterTax) + ' = 차익세후 ' + man(ab.bGain - ab.bTaxOnGain) + ' + NOI세후 ' + man(m.noi * (1 - m.incomeTaxRate / 100) * m.N)],
      ['월 환산 세후수익', man(ab.aMonthly) + ' /월', man(ab.bMonthly) + ' /월'],
      ['예상 기간', ab.aMonths + '개월', ab.bMonths + '개월 + 보유 ' + m.N + '년'],
      ['리스크', '성공 확률 ' + pct(ab.aProb, 0) + ' · 건물주 설득·상생협약 관문 · 무자본', '자기자본 ' + man(ab.bEquity) + ' · LTV ' + pct(ab.bLtv) + ' · DSCR ' + (ab.bDscr === null ? '무차입' : ab.bDscr.toFixed(2)) + ' · Cap Rate(원가 기준) ' + pct(ab.bCap)]
    ]));
    if (ab.aAfterTax > 0 && ab.bAfterTax > 0) L.push('- 숫자 기준 월 환산 세후수익: ' + (ab.aMonthly >= ab.bMonthly ? '전략 A' : '전략 B') + '가 유리 (' + man(ab.aMonthly) + '/월 vs ' + man(ab.bMonthly) + '/월)');
    L.push('');
    L.push('## 6. 숫자 교차검증기 결과');
    if (m.checks.length) m.checks.forEach(function (c, i) { L.push((i + 1) + '. [' + c.sev.toUpperCase() + '] ' + c.t); });
    else L.push('(낙찰가·매입가를 입력하면 교차검증 결과가 나옵니다)');
    L.push('');
    L.push('## 7. 미확인 · 추가 실사 항목');
    if (td.miss.length) L.push('- 미입력 입력값: ' + td.miss.join(', '));
    if (td.lbad.length) L.push('- 문제 있음(법률·실행): ' + td.lbad.join(' / '));
    if (td.lunk.length) L.push('- 미확인(법률·실행): ' + td.lunk.join(' / '));
    td.portals.forEach(function (p) { L.push('- 공공데이터 미확인 — ' + p.name + ': ' + p.items.join(' / ')); });
    td.extra.forEach(function (x) { L.push('- ' + x); });
    if (!td.miss.length && !td.lbad.length && !td.lunk.length && !td.portals.length && !td.extra.length) L.push('- 자동 목록에 남은 항목이 없습니다 — 현장 실사는 직접 해 주세요.');
    L.push('');
    L.push('## 8. 정책수혜 적합도 (🏛️ 정부 로드맵·RE:CORE 연동)');
    if (rd.exists) {
      L.push('- RE:CORE 기본 요건 ' + rd.reqOk + '/4 충족 · 참고 가점 ' + rd.pts + '/' + rd.maxPts + ' · 주거전환 14 체크리스트 ' + rd.chkDone + '/14' + (rd.vacant ? ' · 장기 공실 ' + rd.vacant + '호' : ''));
    } else {
      L.push('- 로드맵 자가진단이 아직 입력되지 않았습니다 — 정부 로드맵·RE:CORE 탭에서 채우면 자동 반영됩니다.');
    }
    POLICY_MANUAL.forEach(function (p) { var v = parseInt(state.policy[p.id] || '0', 10) || 0; L.push('- ' + p.t + ': ' + (POLICY_OPTS[v] ? POLICY_OPTS[v][1] : '해당 없음') + ' (' + v + '/2점) — ' + p.d); });
    L.push('');
    L.push('## 9. 정직 고지');
    L.push('- 이 문서는 입력한 숫자·확인 체크·정부 로드맵 자가진단값만으로 만든 규칙 기반 참고용 초안입니다. 감정평가·투자권유·법률·세무 자문이 아닙니다.');
    L.push('- 외부 부동산 시스템·실거래가·시세·공시 API를 실시간으로 연동하지 않았습니다. 공식 포털에서 직접 조회한 뒤 확인 체크해 주세요.');
    L.push('- RE:CORE 신청 주체는 광역지자체이며 선정·지원금·수익을 보장하지 않습니다. 「도심 유휴 상가·업무시설 주거전환 특별법안」은 심의 중 법안으로 확정 법령이 아닙니다.');
    L.push('- 출처 4유형: ' + pill('사용자 입력') + ' ' + pill('공적 원자료 확인') + ' ' + pill('산식 계산') + ' ' + pill('참고 가정'));
    L.push('- 공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.4 · ' + todayISO());
    return L.join('\n');
  }

  function printHtml(m, sc, vd) {
    var td = todoList(m), rd = sc.rd, ab = m.ab;
    var h = '<div class="ps-top"><h1>' + esc(m.track.doc) + '</h1><div class="ps-sub">' + esc(m.f.Name || '매물명 미입력') + ' · ' + (m.area > 0 ? m.area + '㎡' : '') + '<br>작성일 ' + todayISO() + ' · 공실 상가 재생 프로젝트 v1.4 · 참고용 초안(외부 API 미연동)</div></div>';
    h += '<div class="ps-note">' + esc(vd.label + ' — ' + vd.line) + '</div>';
    h += '<h2>커버레터</h2><p>' + esc(coverLetter(m)) + '</p>';
    h += '<h2>1. 종합 점수 (7축 합계 100) — ' + sc.total + ' / 100 · 등급 ' + sc.grade + ' (' + esc(sc.gdesc) + ')</h2><table>';
    sc.axes.forEach(function (a) { h += '<tr><th>' + esc(a.name) + ' (' + a.score + '/' + a.max + ')</th><td>' + esc(a.detail) + '</td></tr>'; });
    h += '</table>';
    h += '<h2>2. 핵심 지표</h2><table>';
    [['낙찰가·매입가 / ㎡당', (m.hasPrice ? man(m.price) : '—') + (m.ppm ? ' / ' + man(m.ppm) : '')],
     ['재생 후 월 임대료 / 보증금', man(m.rent) + ' / ' + man(m.deposit)],
     ['재생 후 공실률 / 실효 연임대 / NOI', pct(m.vac, 0) + ' / ' + man(m.eff) + ' / ' + man(m.noi)],
     ['명목 · 실질 Cap Rate', pct(m.cap) + ' / ' + pct(m.capEff)],
     ['대출 · 금리 · LTV', man(m.loan) + ' · ' + (m.rate || 0) + '% · ' + pct(m.ltv)],
     ['DSCR / 손익분기 공실률', (m.loan <= 0 ? '무차입' : (m.dscr === null ? '—' : m.dscr.toFixed(2))) + ' / ' + pct(m.beVac)],
     ['자기자본 / 연 현금흐름 / 자기자본수익률', man(m.equity) + ' / ' + man(m.cf) + ' / ' + pct(m.coc)],
     ['리모델링·수선 비용 / 장기 공실 기간', man(m.rehab) + ' / ' + (m.vacMonths > 0 ? m.vacMonths + '개월' : '—')],
     ['재생 후 추정 시세 / 근거 건수', (m.market > 0 ? man(m.market) : '—') + ' / ' + m.cases + '건']
    ].forEach(function (r) { h += '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; });
    h += '</table>';
    h += '<h2>3. 보수 · 기준 · 상방 3시나리오</h2><table><tr><th>시나리오</th><th>가치</th><th>실질 Cap</th><th>' + m.N + '년 세후 누적</th><th>세후 IRR</th></tr>';
    [['보수', m.scen.low], ['기준', m.scen.base], ['상방', m.scen.high]].forEach(function (x) { var s = x[1] || {}; h += '<tr><th>' + x[0] + '</th><td>' + man(s.v) + '</td><td>' + pct(s.entryCap) + '</td><td>' + man(s.total) + '</td><td>' + (s.irr !== null && s.irr !== undefined ? pct(s.irr) : '—') + '</td></tr>'; });
    h += '</table>';
    h += '<h2>4. 전략 A vs 전략 B 비교</h2><table><tr><th>구분</th><th>전략 A (기존 건물주 설득·상생협약)</th><th>전략 B (경매 저가 선점·리모델링)</th></tr>';
    h += '<tr><th>초기 자기자본</th><td>0원 (무자본)</td><td>' + man(ab.bEquity) + '</td></tr>';
    h += '<tr><th>총투자비</th><td>—</td><td>' + man(ab.totalCost) + '</td></tr>';
    h += '<tr><th>세전 기대수익</th><td>' + man(ab.aExp) + ' (보수 ' + man(ab.aFee) + ' × ' + pct(ab.aProb, 0) + ')</td><td>' + man(ab.bGain) + ' 차익 + 연 NOI ' + man(m.noi) + ' × ' + m.N + '년</td></tr>';
    h += '<tr><th>세후 기대수익</th><td>' + man(ab.aAfterTax) + '</td><td>' + man(ab.bAfterTax) + '</td></tr>';
    h += '<tr><th>월 환산 세후수익</th><td>' + man(ab.aMonthly) + '</td><td>' + man(ab.bMonthly) + '</td></tr>';
    h += '<tr><th>예상 기간 / 리스크</th><td>' + ab.aMonths + '개월 · 성공확률 ' + pct(ab.aProb, 0) + '</td><td>' + ab.bMonths + '개월 + 보유 ' + m.N + '년 · LTV ' + pct(ab.bLtv) + ' · DSCR ' + (ab.bDscr === null ? '무차입' : ab.bDscr.toFixed(2)) + '</td></tr></table>';
    h += '<h2>5. 숫자 교차검증</h2>';
    if (m.checks.length) { h += '<table>'; m.checks.forEach(function (c) { h += '<tr><th>' + esc(c.sev.toUpperCase()) + '</th><td>' + esc(c.t) + '</td></tr>'; }); h += '</table>'; } else h += '<p>(교차검증 결과 없음)</p>';
    h += '<h2>6. 미확인 · 추가 실사 항목</h2><table>';
    if (td.miss.length) h += '<tr><th>미입력</th><td>' + esc(td.miss.join(', ')) + '</td></tr>';
    if (td.lbad.length) h += '<tr><th>문제 있음(법률)</th><td>' + esc(td.lbad.join(' / ')) + '</td></tr>';
    if (td.lunk.length) h += '<tr><th>미확인(법률)</th><td>' + esc(td.lunk.join(' / ')) + '</td></tr>';
    td.portals.forEach(function (p) { h += '<tr><th>공공데이터 미확인</th><td>' + esc(p.name + ': ' + p.items.join(' / ')) + '</td></tr>'; });
    td.extra.forEach(function (x) { h += '<tr><th>추가 실사</th><td>' + esc(x) + '</td></tr>'; });
    h += '</table>';
    h += '<h2>7. 정책수혜 적합도 (정부 로드맵·RE:CORE 연동)</h2><p>' + (rd.exists ? 'RE:CORE 요건 ' + rd.reqOk + '/4 · 참고 가점 ' + rd.pts + '/' + rd.maxPts + ' · 주거전환 14 체크 ' + rd.chkDone + '/14' : '로드맵 자가진단 미입력 — 정부 로드맵·RE:CORE 탭에서 채우면 자동 반영') + '</p>';
    h += '<p class="ps-foot">※ 이 문서는 입력한 숫자·확인 체크·정부 로드맵 자가진단값만으로 만든 규칙 기반 참고용 초안이며, 감정평가·투자권유·법률·세무 자문이 아닙니다. 외부 부동산 API 미연동(공식 포털 원클릭 조회). RE:CORE 신청 주체는 광역지자체이고 선정·지원금·수익을 보장하지 않습니다. 계약 전 등기부등본·건축물대장·실거래가·현장 확인과 전문가 검토를 직접 해 주세요. · 공실 상가 재생 프로젝트 v1.4 · ' + todayISO() + '</p>';
    return h;
  }

  function standaloneHtml(m, sc, vd) {
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(m.track.doc + ' — ' + (m.f.Name || '매물')) + '</title><style>' +
      'body{font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;margin:24px auto;max-width:900px;padding:0 16px;color:#0f172a;line-height:1.6}' +
      '.ps-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;border-bottom:2.5px solid #0d9488;padding-bottom:6px;margin-bottom:10px}.ps-top h1{font-size:20px;margin:0}.ps-top .ps-sub{font-size:12px;color:#475569;text-align:right}' +
      '.ps-note{border:1.5px solid #0d9488;padding:8px 10px;font-weight:700;margin:8px 0 12px}' +
      'h2{font-size:14px;margin:20px 0 6px;padding-left:6px;border-left:4px solid #0d9488;color:#0f766e}' +
      'table{width:100%;border-collapse:collapse;margin:6px 0 12px;font-size:12.5px}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left;vertical-align:top}th{background:#f1f5f9}' +
      'p{white-space:pre-wrap}.ps-foot{margin-top:18px;padding-top:8px;border-top:1px solid #8a96ad;font-size:11px;color:#475569}' +
      '@media print{body{margin:0;max-width:none}}</style></head><body>' + printHtml(m, sc, vd) + '</body></html>';
  }

  /* ============================================================
   * 정적 UI 렌더
   * ============================================================ */
  function renderTracks() {
    var box = $('imdTracks'); if (!box) return;
    box.innerHTML = TRACKS.map(function (t) { return '<button type="button" class="imd-track' + (state.track === t.id ? ' active' : '') + '" data-imd-track="' + t.id + '" aria-pressed="' + (state.track === t.id) + '"><b>' + esc(t.name) + '</b><small>' + esc(t.sub) + '</small></button>'; }).join('');
    var n = $('imdTrackNote'); if (n) n.textContent = trackById(state.track).desc;
  }
  function renderLegals() {
    var box = $('imdLegals'); if (!box) return;
    box.innerHTML = LEGAL_ITEMS.map(function (it) {
      var cur = state.legal[it.id] || 'unknown';
      var opts = LEGAL_OPTS.map(function (o) { return '<option value="' + o[0] + '"' + (cur === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
      return '<div class="imd-legal"><span class="imd-lk">' + esc(it.t) + '<small>' + esc(it.d) + '</small></span><select data-imd-legal="' + it.id + '" aria-label="' + esc(it.t) + '">' + opts + '</select></div>';
    }).join('');
  }
  function renderPolicies() {
    var box = $('imdPolicies'); if (!box) return;
    box.innerHTML = POLICY_MANUAL.map(function (p) {
      var cur = String(state.policy[p.id] == null ? 0 : state.policy[p.id]);
      var opts = POLICY_OPTS.map(function (o) { return '<option value="' + o[0] + '"' + (cur === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
      return '<div class="imd-policy"><span class="imd-lk">' + esc(p.t) + '<small>' + esc(p.d) + '</small></span><select data-imd-policy="' + p.id + '" aria-label="' + esc(p.t) + '">' + opts + '</select></div>';
    }).join('');
  }
  function renderRoadmapBox() {
    var box = $('imdRoadmapBox'); if (!box) return;
    var rd = readRoadmap();
    if (!rd.exists) {
      box.innerHTML = '<div class="imd-rdrow"><span class="imd-rdpill no">미입력</span><span class="imd-rdpill">RE:CORE 요건 0/4</span><span class="imd-rdpill">주거전환 체크 0/14</span></div>' +
        '🏛️ <b>정부 로드맵·RE:CORE 탭</b>에서 자가진단(지역·장기 공실 호수·도시쇠퇴·10년 운영계획)과 <b>주거전환 14개 체크리스트</b>를 입력하면 여기에 자동으로 반영되고 <b>⑦ 정책수혜 적합도(10점)</b>가 계산됩니다.';
      return;
    }
    var pctDone = Math.round(rd.chkDone / rd.chkTotal * 100);
    box.innerHTML = '<div class="imd-rdrow"><span class="imd-rdpill ' + (rd.reqOk === 4 ? 'ok' : 'no') + '">RE:CORE 요건 ' + rd.reqOk + '/4</span>' +
      '<span class="imd-rdpill">참고 가점 ' + rd.pts + '/' + rd.maxPts + '</span>' +
      '<span class="imd-rdpill ' + (rd.chkDone === 14 ? 'ok' : '') + '">주거전환 체크 ' + rd.chkDone + '/14</span>' +
      '<span class="imd-rdpill">장기 공실 ' + rd.vacant + '호</span></div>' +
      '<div class="imd-rdbar"><i style="width:' + pctDone + '%"></i></div>' +
      '🏛️ 정부 로드맵·RE:CORE 탭 자가진단과 자동 연동 중 — 요건 충족 ' + rd.reqOk + '/4 · 참고 가점 ' + rd.pts + '/' + rd.maxPts + ' · 주거전환 14 체크 ' + rd.chkDone + '/14. (신청 주체는 광역지자체 · 선정·지원금 보장 아님)';
  }
  function renderPortals() {
    var box = $('imdPortals'); if (!box) return;
    box.innerHTML = PORTALS.map(function (p) {
      var done = p.items.filter(function (it) { return state.checks[it[0]]; }).length;
      var fl = done === p.items.length ? '<span class="imd-flag ok">확인 완료</span>' : (done > 0 ? '<span class="imd-flag warn">' + done + '/' + p.items.length + '</span>' : '<span class="imd-flag info">미확인</span>');
      var links = p.links.map(function (l) { return '<a class="imd-plink" href="' + esc(l[1]) + '" target="_blank" rel="noopener noreferrer">🔗 ' + esc(l[0]) + ' ↗</a>'; }).join('');
      var chks = p.items.map(function (it) { var on = !!state.checks[it[0]]; return '<label class="imd-pchk' + (on ? ' is-on' : '') + '"><input type="checkbox" data-imd-chk="' + it[0] + '"' + (on ? ' checked' : '') + '><span>' + esc(it[1]) + '</span></label>'; }).join('');
      return '<div class="imd-portal" data-portal="' + p.id + '"><div class="imd-portal-h"><b>' + esc(p.name) + '</b>' + fl + '</div>' + links + chks + '</div>';
    }).join('');
    updateChkCount();
  }
  function updateChkCount() { var c = $('imdChkCount'); if (c) c.textContent = countChecked() + ' / ' + allCheckIds().length + ' 확인 — 공식 포털은 새 창에서 열립니다(원클릭). 확인한 항목을 체크하면 ① 자료 무결성 점수에 반영되고, 체크하지 않은 항목은 미확인·추가 실사 목록에 자동으로 남습니다.'; }

  /* ============================================================
   * 결과 렌더
   * ============================================================ */
  function flagCls(sev) { return sev === 'bad' ? 'bad' : sev === 'warn' ? 'warn' : sev === 'info' ? 'info' : 'ok'; }
  function flagWord(sev) { return sev === 'bad' ? '위험' : sev === 'warn' ? '경고' : sev === 'info' ? '확인' : '양호'; }

  function renderResults(m, sc, vd) {
    var tag = $('imdVerdictTag'); if (tag) tag.textContent = '종합 ' + sc.total + '/100 · 등급 ' + sc.grade + ' (' + sc.gdesc + ') · ' + vd.label;
    var kp = $('imdKpis');
    if (kp) kp.innerHTML =
      '<div class="imd-kpi is-hero"><span>종합 점수 (100점)</span><b>' + sc.total + '점</b></div>' +
      '<div class="imd-kpi"><span>등급</span><b>' + sc.grade + ' · ' + esc(sc.gdesc) + '</b></div>' +
      '<div class="imd-kpi"><span>문서 판단</span><b>' + esc(vd.label) + '</b></div>' +
      '<div class="imd-kpi"><span>실질 Cap Rate</span><b>' + pct(m.capEff) + '</b></div>' +
      '<div class="imd-kpi"><span>DSCR</span><b>' + (m.loan <= 0 ? '무차입' : (m.dscr === null ? '—' : m.dscr.toFixed(2))) + '</b></div>' +
      '<div class="imd-kpi"><span>손익분기 공실률</span><b>' + pct(m.beVac) + '</b></div>';

    var ax = $('imdAxes');
    if (ax) ax.innerHTML = sc.axes.map(function (a) {
      var r = a.max > 0 ? a.score / a.max : 0;
      var cls = r >= 0.75 ? '' : (r >= 0.5 ? ' warn' : ' bad');
      return '<div class="imd-axis"><div class="imd-ax-l"><b>' + esc(a.name) + '</b><small>' + a.score + ' / ' + a.max + '점</small></div>' +
        '<div class="imd-ax-r"><div class="imd-bar' + cls + '"><i style="width:' + Math.round(Math.min(100, r * 100)) + '%"></i></div><span class="imd-ax-sc">' + a.score + '/' + a.max + '</span></div>' +
        '<div class="imd-ax-detail">' + esc(a.detail) + '</div></div>';
    }).join('') + '<p class="imd-note">종합 ' + sc.total + ' / 100 — 등급 기준: 80 이상 A(우선 검토) · 65 이상 B(검토 가능) · 50 이상 C(보완 필요) · 50 미만 D(보류)</p>';

    var scn = $('imdScen');
    if (scn) {
      var h = '<div class="imd-tbl-wrap"><table class="imd-tbl"><thead><tr><th>시나리오</th><th class="num">가치</th><th class="num">실질 Cap Rate</th><th class="num">NOI 수익률</th><th class="num">자기자본</th><th class="num">' + m.N + '년 세후 누적</th><th class="num">세후 IRR</th></tr></thead><tbody>';
      [['보수', m.scen.low], ['기준', m.scen.base], ['상방', m.scen.high]].forEach(function (x) {
        var s = x[1]; if (!s) { h += '<tr><td>' + x[0] + '</td><td colspan="6">가치를 입력하면 계산됩니다</td></tr>'; return; }
        h += '<tr><td><b>' + x[0] + '</b></td><td class="num">' + man(s.v) + '</td><td class="num">' + pct(s.entryCap) + '</td><td class="num">' + pct(s.noiY) + '</td><td class="num">' + man(s.equity) + '</td><td class="num">' + man(s.total) + '</td><td class="num">' + (s.irr === null ? '—' : pct(s.irr)) + '</td></tr>';
      });
      h += '</tbody></table></div><p class="imd-note">' + (m.scenAssumed ? '가치 삼각검증 값이 1개 이하라 보수·상방은 ±10% 참고 가정을 적용했습니다.' : '거래사례비교·수익환원·원가(감정가) 값의 최소·중앙·최대값을 사용했습니다.') + ' 세후 누적·IRR은 보유 ' + m.N + '년 · 양도세율 ' + m.taxRate + '% · 임대소득세율 ' + m.incomeTaxRate + '% · 취득부대비율 ' + m.acqPct + '% · 매각비용률 ' + m.saleCostPct + '% · 연 가치 성장률 0% 기준의 간이 추정입니다. <span class="imd-src assume">참고 가정</span></p>';
      scn.innerHTML = h;
    }

    /* 전략 A vs B */
    var abBox = $('imdAB');
    if (abBox) {
      var ab = m.ab;
      var h2 = '<div class="imd-tbl-wrap"><table class="imd-tbl"><thead><tr><th>구분</th><th>전략 A (기존 건물주 설득 · 상생협약)</th><th>전략 B (경매 저가 선점 · 리모델링)</th></tr></thead><tbody>';
      h2 += '<tr><td>초기 자기자본</td><td>0원 (무자본)</td><td>' + man(ab.bEquity) + ' <span class="imd-src calc">산식 계산</span></td></tr>';
      h2 += '<tr><td>총투자비</td><td>—</td><td>' + man(ab.totalCost) + ' <span class="imd-hint">(낙찰가 ' + man(m.price) + ' + 취득부대비 ' + man(ab.acqCost) + ' + 명도비 ' + man(ab.bEvict) + ' + 리모델링 ' + man(m.rehab) + ')</span></td></tr>';
      h2 += '<tr><td>세전 기대수익</td><td>' + man(ab.aExp) + ' <span class="imd-hint">= 보수 ' + man(ab.aFee) + ' × 성공확률 ' + pct(ab.aProb, 0) + '</span> <span class="imd-src assume">참고 가정</span></td><td>' + man(ab.bGain) + ' <span class="imd-hint">(재생 후 시세 − 총투자비)</span> + 연 NOI ' + man(m.noi) + ' × ' + m.N + '년</td></tr>';
      h2 += '<tr><td>세후 기대수익</td><td>' + man(ab.aAfterTax) + '</td><td>' + man(ab.bAfterTax) + ' <span class="imd-hint">= 차익 세후 ' + man(ab.bGain - ab.bTaxOnGain) + ' + NOI 세후 ' + man(m.noi * (1 - m.incomeTaxRate / 100) * m.N) + '</span></td></tr>';
      h2 += '<tr class="is-best"><td>월 환산 세후수익</td><td>' + man(ab.aMonthly) + ' /월</td><td>' + man(ab.bMonthly) + ' /월</td></tr>';
      h2 += '<tr><td>예상 기간 · 리스크</td><td>' + ab.aMonths + '개월 · 성공확률 ' + pct(ab.aProb, 0) + ' · 건물주 설득·상생협약 관문 · 무자본</td><td>' + ab.bMonths + '개월 + 보유 ' + m.N + '년 · 자기자본 ' + man(ab.bEquity) + ' · LTV ' + pct(ab.bLtv) + ' · DSCR ' + (ab.bDscr === null ? '무차입' : ab.bDscr.toFixed(2)) + ' · Cap Rate(원가 기준) ' + pct(ab.bCap) + '</td></tr>';
      h2 += '</tbody></table></div>';
      if (ab.aAfterTax > 0 && ab.bAfterTax > 0) h2 += '<p class="imd-note">숫자 기준 월 환산 세후수익은 <b>' + (ab.aMonthly >= ab.bMonthly ? '전략 A' : '전략 B') + '</b>가 유리합니다 (' + man(ab.aMonthly) + '/월 vs ' + man(ab.bMonthly) + '/월). 전략 A는 무자본·저위험(성공 시), 전략 B는 자기자본 투입·마진 구조이며, 두 전략을 섞는 하이브리드도 가능합니다.</p>';
      else h2 += '<p class="imd-note">전략 A의 보수·성공확률과 전략 B의 낙찰가·리모델링 비용·재생 후 시세를 입력하면 월 환산 세후수익까지 비교합니다.</p>';
      abBox.innerHTML = h2;
    }

    var cr = $('imdCross');
    if (cr) cr.innerHTML = '<div class="imd-list">' + m.checks.map(function (c) { return '<div class="imd-row is-' + flagCls(c.sev) + '"><span class="imd-flag ' + flagCls(c.sev) + '">' + flagWord(c.sev) + '</span><span>' + esc(c.t) + '</span></div>'; }).join('') + '</div>';

    var td = todoList(m);
    var todo = $('imdTodo');
    if (todo) {
      var th = [];
      if (td.miss.length) th.push('<div class="imd-todo-grp"><b>미입력 입력값 (' + td.miss.length + ')</b><span>' + esc(td.miss.join(' · ')) + '</span></div>');
      if (td.lbad.length) th.push('<div class="imd-todo-grp"><b>문제 있음 · 법률·실행 (' + td.lbad.length + ')</b><span>' + esc(td.lbad.join(' / ')) + '</span></div>');
      if (td.lunk.length) th.push('<div class="imd-todo-grp"><b>미확인 · 법률·실행 (' + td.lunk.length + ')</b><span>' + esc(td.lunk.join(' / ')) + '</span></div>');
      td.portals.forEach(function (p) { th.push('<div class="imd-todo-grp"><b>공공데이터 미확인 — ' + esc(p.name) + '</b><span>' + esc(p.items.join(' / ')) + '</span></div>'); });
      td.extra.forEach(function (x) { th.push('<div class="imd-todo-grp"><b>추가 실사</b><span>' + esc(x) + '</span></div>'); });
      if (!th.length) th.push('<div class="imd-todo-grp"><b>남은 자동 항목 없음</b><span>현장 실사·공부 열람은 직접 해 주세요.</span></div>');
      todo.innerHTML = '<div class="imd-list">' + th.join('') + '</div>';
    }

    var out = $('imdOut'); if (out) out.textContent = buildMarkdown(m, sc, vd);
  }

  function render(announce) {
    if (!booted) return;
    var m = compute(), sc = score(m), vd = verdictOf(m, sc);
    window.__gongsilImdeskLast = { m: m, sc: sc, vd: vd };
    renderRoadmapBox();
    renderResults(m, sc, vd);
    if (announce) toast('7축 점수와 문서를 만들었어요. (' + sc.total + '점 · ' + sc.grade + ' · ' + vd.label + ')');
  }

  /* ============================================================
   * 내보내기 · 가져오기 · 동작
   * ============================================================ */
  function doPrint() {
    var m = compute(), sc = score(m), vd = verdictOf(m, sc);
    var ps = $('imPrintSheet'); if (!ps) return;
    ps.innerHTML = printHtml(m, sc, vd);
    document.body.classList.add('imd-printing');
    try { window.print(); } catch (e) { }
    toast('A4 인쇄 화면을 열었습니다.');
  }
  function doHtmlDownload() {
    var m = compute(), sc = score(m), vd = verdictOf(m, sc);
    downloadBlob(standaloneHtml(m, sc, vd), 'text/html;charset=utf-8', '공실IM_문서_' + fileStamp() + '.html');
    toast('HTML 문서를 내려받았어요.');
  }
  function doJsonSave() {
    var data = { app: 'gongsil-imdesk', v: 1, savedAt: new Date().toISOString(), track: state.track, f: readFields(), legal: state.legal, policy: state.policy, checks: state.checks, nda: !!($('imdNda') && $('imdNda').checked) };
    downloadBlob(JSON.stringify(data, null, 2), 'application/json', '공실IM_입력_' + fileStamp() + '.json');
    toast('JSON 입력을 저장했어요.');
  }
  function applyLoaded(obj) {
    if (!obj || typeof obj !== 'object') { toast('JSON 형식이 올바르지 않아요.'); return; }
    if (TRACKS.some(function (t) { return t.id === obj.track; })) state.track = obj.track;
    if (obj.legal && typeof obj.legal === 'object') state.legal = obj.legal;
    if (obj.policy && typeof obj.policy === 'object') state.policy = obj.policy;
    if (obj.checks && typeof obj.checks === 'object') state.checks = obj.checks;
    if (obj.f) F.forEach(function (k) { if (obj.f[k] != null) { var e = $('imd' + k); if (e) e.value = obj.f[k]; } });
    if ($('imdNda')) $('imdNda').checked = obj.nda !== false;
    saveState(); renderTracks(); renderLegals(); renderPolicies(); renderPortals(); render(true);
  }
  function fillSample() {
    state.track = SAMPLE.track;
    F.forEach(function (k) { var e = $('imd' + k); if (e) e.value = SAMPLE.f[k] != null ? SAMPLE.f[k] : ''; });
    state.legal = {}; Object.keys(SAMPLE.legal).forEach(function (k) { state.legal[k] = SAMPLE.legal[k]; });
    state.policy = {}; Object.keys(SAMPLE.policy).forEach(function (k) { state.policy[k] = SAMPLE.policy[k]; });
    state.checks = {}; SAMPLE.checks.forEach(function (id) { state.checks[id] = true; });
    if ($('imdNda')) $('imdNda').checked = true;
    saveState(); renderTracks(); renderLegals(); renderPolicies(); renderPortals(); render(false);
    toast('예시 공실 상가를 채웠어요.');
  }
  function doReset() {
    F.forEach(function (k) { var e = $('imd' + k); if (e) e.value = ''; });
    state.legal = {}; state.policy = {}; state.checks = {};
    try { localStorage.removeItem(KEY); } catch (e) { }
    applyAssumptionDefaults();
    renderTracks(); renderLegals(); renderPolicies(); renderPortals(); render(false);
    toast('공실 IM·담보검토 입력을 초기화했어요.');
  }

  function init() {
    var sec = $('panel-imcheck'); if (!sec) return;
    var had = loadState();
    if (!had) applyAssumptionDefaults();
    renderTracks(); renderLegals(); renderPolicies(); renderRoadmapBox(); renderPortals();
    booted = true;

    function saveAndRender() { saveState(); render(false); }
    sec.addEventListener('input', function (e) { var t = e.target; if (t && t.id && t.id.indexOf('imd') === 0 && t.type !== 'checkbox' && t.type !== 'file') saveAndRender(); });
    sec.addEventListener('change', function (e) {
      var t = e.target; if (!t) return;
      if (t.getAttribute && t.getAttribute('data-imd-legal')) { state.legal[t.getAttribute('data-imd-legal')] = t.value; saveAndRender(); return; }
      if (t.getAttribute && t.getAttribute('data-imd-policy')) { state.policy[t.getAttribute('data-imd-policy')] = t.value; saveAndRender(); return; }
      if (t.getAttribute && t.getAttribute('data-imd-chk')) { var id = t.getAttribute('data-imd-chk'); if (t.checked) state.checks[id] = true; else delete state.checks[id]; var lab = t.closest('label'); if (lab) lab.classList.toggle('is-on', t.checked); updateChkCount(); saveAndRender(); return; }
      if (t.id === 'imdNda') { saveAndRender(); return; }
      if (t.id === 'imdLoadJson') {
        var f = t.files && t.files[0]; if (!f) return;
        var rd = new FileReader(); rd.onload = function () { try { applyLoaded(JSON.parse(String(rd.result || ''))); } catch (err) { toast('JSON을 읽을 수 없어요.'); } }; rd.readAsText(f); t.value = '';
        return;
      }
    });
    sec.addEventListener('click', function (e) {
      var tr = e.target.closest ? e.target.closest('[data-imd-track]') : null;
      if (tr) { state.track = tr.getAttribute('data-imd-track'); renderTracks(); saveAndRender(); toast('문서 트랙: ' + trackById(state.track).name); return; }
      var b = e.target.closest ? e.target.closest('[data-imd-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-imd-act');
      if (act === 'build') { saveState(); render(true); }
      else if (act === 'sample') fillSample();
      else if (act === 'copy-md') { var m = compute(), sc = score(m); copyText(buildMarkdown(m, sc, verdictOf(m, sc)), 'Markdown 문서를 복사했습니다.'); }
      else if (act === 'download-html') doHtmlDownload();
      else if (act === 'save-json') doJsonSave();
      else if (act === 'print') doPrint();
      else if (act === 'reset') doReset();
      else if (act === 'reload-roadmap') { renderRoadmapBox(); saveAndRender(); toast('정부 로드맵·RE:CORE 자가진단을 다시 읽었습니다.'); }
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('imd-printing'); });

    render(false);
  }

  window.GR_IMDESK = {
    version: VER,
    render: function () { render(false); },
    compute: function () { return compute(); },
    score: function () { var m = compute(); return score(m); },
    state: function () { return state; },
    md: function () { var m = compute(), sc = score(m); return buildMarkdown(m, sc, verdictOf(m, sc)); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
