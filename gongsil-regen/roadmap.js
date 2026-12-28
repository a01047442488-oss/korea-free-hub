/* ============================================================
 * 공실 상가 재생 프로젝트 v1.3 — 「🏛️ 정부 로드맵 · RE:CORE」 탭 roadmap.js
 * · RE:CORE 2027 요건·가점 자가진단
 * · 10년 운영계획 · 상생협약(임대료 상한) 시뮬레이터
 * · 주거전환 14개 설계 체크리스트 + LH 매입약정 비교표
 * · 전략 A(기존 건물주 설득형) vs 전략 B(경매 저가 선점형) 비교 + 하이브리드 3단계
 * · 1장 브리프 인쇄(window.print()) · 대동기업 보안 연계 안내
 * ※ 모든 수치는 공개 보도자료·입력값 기반 참고 시뮬레이션입니다. 외부 전송 0건.
 * ============================================================ */
(function () {
  'use strict';

  var STORE_KEY = 'gongsilRegen.roadmap.v1';
  var DDAY = new Date(2027, 0, 1, 0, 0, 0); /* 2027년 1월 접수 시작(참고) */

  var AREAS = [
    { id: 'a1', name: '① 입지 · 외부조건', items: [
      { id: 'c1', t: '대중교통·생활편의 접근성', d: '버스·역, 마트·병원·학교 등 생활 인프라 거리 확인' },
      { id: 'c2', t: '소음·기피시설 이격', d: '유흥·주유소·변전소 등 기피시설과의 이격, 주변 민원 가능성' },
      { id: 'c3', t: '일조·채광·전망', d: '세대 배치가 가능한 창 방향과 일조 시간' },
      { id: 'c4', t: '상권·주민 영향·공사 민원', d: '상가 리모델링에 따른 상권·주민 영향과 공사 기간 민원' }
    ]},
    { id: 'a2', name: '② 구조 · 안전 · 소방', items: [
      { id: 'c5', t: '내진·구조안전', d: '용도변경·증축 시 구조 검토(구조기술사 확인)' },
      { id: 'c6', t: '용도변경 가능성', d: '지구단위계획·지자체 심의 기준 — 근린생활시설 → 공동주택' },
      { id: 'c7', t: '피난·소방', d: '비상구·스프링클러·완강기·소방시설과 피난 동선' },
      { id: 'c8', t: '가스·전기·급배수 용량', d: '세대별 취사·난방·온수에 필요한 설비 용량 증설 가능 여부' }
    ]},
    { id: 'a3', name: '③ 거주성능', items: [
      { id: 'c9', t: '단열·창호·결로·환기', d: '외벽 단열, 이중창, 결로·곰팡이, 환기 설비' },
      { id: 'c10', t: '층고·소음·수압·배수', d: '층고, 층간·외부 소음, 수압과 배수 경사' },
      { id: 'c11', t: '욕실·주방·취사·건조', d: '세대별 욕실·주방·취사·세탁·건조 공간 확보' }
    ]},
    { id: 'a4', name: '④ 부대 · 주차', items: [
      { id: 'c12', t: '주차 대수 확보', d: '점포 1호→1세대 전환 시 82.5%가 추가 주차 10% 이내 (참고치)' },
      { id: 'c13', t: '자전거·생활폐기물', d: '자전거 보관과 생활폐기물 분리배출 공간' },
      { id: 'c14', t: '현관·우편함·방범', d: '공용 현관, 우편함·택배함, CCTV·방범·출입 통제' }
    ]}
  ];

  var AB_ROWS = [
    ['초기 자본 투입', '무자본 / 저자본 — 내 돈 거의 없이 중개·PM 보수로 시작', '낙찰대금 + 명도비 + 취득세 + 리모델링 자기자본 투입'],
    ['공적 자금 · RE:CORE', '1년 이상 장기 공실상가 10호+ · 10년 운영계획(임대료 상한)을 건물주 동의로 묶어 지자체 사업구역·상생협약·특화거점 연계 시 <b>검토 가능</b> (신청 주체는 광역지자체)', '단독 경매 1호 낙찰만으로는 <span class="mx-warn">직접 수령 불가</span> — 구역 내 10호+ 묶음·상생협약·특화거점 연계 시 검토 가능'],
    ['공적 자금 · LH 매입약정 / 그린리모델링 이자지원', '기존 건물주가 조건 충족 시 <b>검토 가능</b> — 중개·PM·컨설팅으로 연결', '저가 낙찰 후 리모델링 매입약정은 마진 방어에 유리 — 단 지구단위계획·주차·소방·공고 기준 충족 필수'],
    ['수익 구조', '중개·PM·컨설팅·임대관리 보수 + 대동기업(경비·순찰·시설관리) 보안 연계', '저가 낙찰 시세차익·임대수익·LH 매입 마진 + 대동기업 보안 연계'],
    ['리스크 · 유의점', '건물주 설득 · 10년 임대료 상한 동의가 관문 / 공실 10호 확보 실패', '권리분석·명도·유치권·공사비 초과·공실 기간 요건 미충족·선정 탈락 시 이자 부담'],
    ['법적 안전선 (공통)', '지원금 중복수령·허위 공실 기간 조작·거짓 승인 → <span class="mx-warn">승인 취소·지원금 환수·제재부가금</span>(주거전환 특별법안 제36~37조 등)', '매수신청대리 미등록 유상 대리입찰 금지 · <span class="mx-warn">지원금·선정·수익 보장 불가</span>']
  ];

  var LH_ROWS = [
    ['사업 주체 · 공사 주도', 'LH가 건물을 매입한 뒤 리모델링 주도 → 임대', '민간(건물주·사업자)이 약정 체결 → 리모델링 → LH가 매입 → 임대'],
    ['건물주에게 남는 것', '매도로 현금화 — 공사·관리 부담 없음', '리모델링 후 매입 마진 — 단 공사비·일정·매입가 협의 리스크'],
    ['자금·매입가', 'LH 매입 예산·감정가 기준', 'LH 매입가 산정 기준과 공사비를 견줘 마진 계산 필수'],
    ['유의점', '매입가·감정 협의, 공고 조건 확인', '공사비 초과·일정 지연·매입약정 조건 불일치'],
    ['공통 조건', '비주택(상가·오피스·모텔) · 공고 기준 · 지구단위계획 · 주차·소방 충족 필수 · 선정 보장 아님', '동일']
  ];

  var escCache = {};
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function num(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function fmt(v) { var x = Math.round(num(v)); return x.toLocaleString('ko-KR'); }
  function fmt1(v) { var x = Math.round(num(v) * 10) / 10; return x.toLocaleString('ko-KR'); }

  function defaultState() {
    return {
      diag: { region: 'ok', vacant: 10, decay: false, plan10: false, match: false, culture: false, startup: false, publicRental: false },
      sim: { dep: 1000, rent: 120, years: 10, cap: 2.0, vac: 15, opex: 30, market: 150, capRatio: 85, units: 10 },
      check: {}
    };
  }

  var state = defaultState();

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (s && s.diag) state.diag = Object.assign(state.diag, s.diag);
      if (s && s.sim) state.sim = Object.assign(state.sim, s.sim);
      if (s && s.check && typeof s.check === 'object') state.check = s.check;
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function daysToDday() {
    var now = new Date();
    var a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var b = new Date(DDAY.getFullYear(), DDAY.getMonth(), DDAY.getDate());
    return Math.round((b - a) / 86400000);
  }

  /* ---------- 자가진단 계산 ---------- */
  function diagResult() {
    var d = state.diag;
    var vacant = Math.max(0, Math.floor(num(d.vacant)));
    var req = [
      { t: '① 신청 주체 (비수도권 4극3특)', ok: d.region === 'ok', v: d.region === 'ok' ? '해당' : (d.region === 'no' ? '수도권 — 해당 없음' : '확인 필요') },
      { t: '② 1년+ 장기 공실상가 10호+', ok: vacant >= 10, v: fmt(vacant) + '호 / 10호' },
      { t: '③ 도시쇠퇴 요건', ok: !!d.decay, v: d.decay ? '충족' : '미확인' },
      { t: '④ 10년 운영계획 (임대료 상한)', ok: !!d.plan10, v: d.plan10 ? '수립 가능' : '미수립' }
    ];
    var reqOk = req.filter(function (r) { return r.ok; }).length;
    var excess = Math.max(0, vacant - 10);
    var excessPts = Math.min(3, Math.floor(excess / 2)); /* 참고 환산: 2호당 1점, 최대 3점 */
    var linkPts = (d.culture ? 1 : 0) + (d.startup ? 1 : 0) + (d.publicRental ? 1 : 0);
    var matchPts = d.match ? 1 : 0;
    var pts = excessPts + linkPts + matchPts;
    var maxPts = 7;
    return { vacant: vacant, req: req, reqOk: reqOk, allOk: reqOk === 4, excess: excess, excessPts: excessPts, linkPts: linkPts, matchPts: matchPts, pts: pts, maxPts: maxPts };
  }

  function renderDiag() {
    var r = diagResult();
    var host = document.getElementById('rdDiagOut');
    if (!host) return;
    var h = '<div class="rd-req">' + r.req.map(function (x) {
      return '<div class="rd-req-item ' + (x.ok ? 'ok' : 'no') + '"><span class="rq-t">' + esc(x.t) + '</span><span class="rq-v">' + (x.ok ? '✔ ' : '✘ ') + esc(x.v) + '</span></div>';
    }).join('') + '</div>';
    h += '<div class="rd-pts"><span>참고 가점 <b>' + r.pts + '점</b> / ' + r.maxPts + '점</span>' +
      '<div class="rd-bar"><i style="width:' + Math.round(r.pts / r.maxPts * 100) + '%"></i></div>' +
      '<span>초과 가점 ' + r.excessPts + '/3 (10호 초과 ' + r.excess + '호) · 연계 가점 ' + r.linkPts + '/3 · 지방비 매칭 ' + r.matchPts + '/1</span></div>';
    if (r.allOk) {
      h += '<div class="rd-verdict ok">✔ RE:CORE 기본 요건 충족 (참고) — 광역지자체 사업계획에 담을 수 있는 단계입니다.' +
        '<small>신청 주체는 광역지자체입니다. 개인·법인 직접 공모는 불가하며, 구체적 배점·가점 기준은 공고문 원문을 확인하세요.</small></div>';
    } else {
      var miss = r.req.filter(function (x) { return !x.ok; }).map(function (x) { return x.t.replace(/^[①②③④]\s*/, ''); });
      h += '<div class="rd-verdict no">⚠ 미충족 항목 ' + (4 - r.reqOk) + '개 — 보완이 필요합니다: ' + esc(miss.join(' · ')) +
        '<small>1년 이상 장기 공실 10호+ · 도시쇠퇴 요건 · 10년 운영계획(임대료 상한)이 필수입니다. 2027년 1월 접수 예정.</small></div>';
    }
    host.innerHTML = h;
  }

  /* ---------- 10년 시뮬레이터 계산 ---------- */
  function simResult() {
    var s = state.sim;
    var years = Math.max(1, Math.min(20, Math.floor(num(s.years) || 10)));
    var rent = Math.max(0, num(s.rent));
    var cap = Math.max(0, num(s.cap));
    var vac = Math.max(0, Math.min(90, num(s.vac)));
    var opex = Math.max(0, num(s.opex));
    var dep = Math.max(0, num(s.dep));
    var units = Math.max(1, Math.floor(num(s.units) || 10));
    var market = Math.max(0, num(s.market));
    var capRatio = Math.max(0, num(s.capRatio));
    var maxRent = market * capRatio / 100;
    var rows = [];
    var cum = 0;
    for (var y = 1; y <= years; y++) {
      var m = rent * Math.pow(1 + cap / 100, y - 1);
      var annual = m * 12 * (1 - vac / 100) - opex * 12;
      cum += annual;
      rows.push({ y: y, m: m, annual: annual, cum: cum });
    }
    return { years: years, rows: rows, lastMonthly: rows[rows.length - 1].m, cum: cum, total: cum * units, units: units, dep: dep, maxRent: maxRent, market: market, capRatio: capRatio, withinCap: rent <= maxRent + 0.01 };
  }

  function renderSim() {
    var host = document.getElementById('rdSimOut');
    if (!host) return;
    var r = simResult();
    var s = state.sim;
    var h = '<div class="rd-kpis">' +
      '<div class="rd-kpi"><span>첫해 월세 (1호)</span><b>' + fmt(s.rent) + '만 원</b></div>' +
      '<div class="rd-kpi gold"><span>' + r.years + '년 뒤 월세 (증액 ' + fmt1(s.cap) + '%/년)</span><b>' + fmt(r.lastMonthly) + '만 원</b></div>' +
      '<div class="rd-kpi em"><span>' + r.years + '년 누적 임대수익 (1호)</span><b>' + fmt(r.cum) + '만 원</b></div>' +
      '<div class="rd-kpi em"><span>' + r.units + '호 묶음 누적</span><b>' + (r.total >= 10000 ? fmt1(r.total / 10000) + '억 원' : fmt(r.total) + '만 원') + '</b></div>' +
      '</div>';
    h += '<div class="rd-capwarn ' + (r.withinCap ? 'ok' : 'no') + '">' +
      (r.withinCap
        ? '✔ 상생협약 상한 이내 — 주변 시세 ' + fmt(r.market) + '만 원의 ' + fmt1(r.capRatio) + '% = 최대 ' + fmt(r.maxRent) + '만 원 ≥ 내 월세 ' + fmt(s.rent) + '만 원'
        : '⚠ 상생협약 상한 초과 — 주변 시세 ' + fmt(r.market) + '만 원의 ' + fmt1(r.capRatio) + '% = ' + fmt(r.maxRent) + '만 원 < 내 월세 ' + fmt(s.rent) + '만 원. 월세를 낮추거나 시세·상한 비율을 다시 확인하세요.') +
      '</div>';
    h += '<div class="rd-table-wrap"><table class="rd-tbl"><thead><tr><th>연차</th><th>월세(만 원)</th><th>연간 실수령(만 원)</th><th>누적(만 원)</th></tr></thead><tbody>' +
      r.rows.map(function (x) {
        return '<tr><td>' + x.y + '년차</td><td>' + fmt(x.m) + '</td><td class="' + (x.annual >= 0 ? 'pos' : '') + '">' + fmt(x.annual) + '</td><td>' + fmt(x.cum) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>';
    h += '<p class="mini-note">연차별 월세 = 첫 월세 × (1 + 연 증액 상한)^(연차−1) · 연간 실수령 = 연차 월세 × 12 × (1 − 공실률) − 월 운영비 × 12. 보증금 ' + fmt(r.dep) + '만 원은 운전자금으로 별도 반영되지 않았습니다. <b>참고 시뮬레이션</b>이며 실제 상생협약 조건은 지자체 협약서·공고문 기준입니다.</p>';
    host.innerHTML = h;
  }

  /* ---------- 14 체크리스트 ---------- */
  function checkCounts() {
    var total = 0, done = 0, byArea = [];
    AREAS.forEach(function (a) {
      var d = 0;
      a.items.forEach(function (it) { if (state.check[it.id]) d++; });
      byArea.push({ id: a.id, name: a.name, done: d, total: a.items.length });
      total += a.items.length; done += d;
    });
    return { done: done, total: total, byArea: byArea };
  }

  function renderCheck() {
    var c = checkCounts();
    var sum = document.getElementById('rdChkSum');
    if (sum) sum.textContent = c.done + ' / ' + c.total + ' 확인';
    var bar = document.getElementById('rdChkBar');
    if (bar) bar.style.width = Math.round(c.done / c.total * 100) + '%';
    c.byArea.forEach(function (a) {
      var el = document.getElementById('rdAreaCnt_' + a.id);
      if (el) el.textContent = a.done + ' / ' + a.total;
      var bar2 = document.getElementById('rdAreaBar_' + a.id);
      if (bar2) bar2.style.width = Math.round(a.done / a.total * 100) + '%';
    });
    document.querySelectorAll('#panel-roadmap [data-rd-chk]').forEach(function (cb) {
      var lab = cb.closest('label');
      if (lab) lab.classList.toggle('on', cb.checked);
    });
  }

  /* ---------- 1장 브리프 ---------- */
  function renderBrief() {
    var d = diagResult();
    var s = simResult();
    var c = checkCounts();
    var host = document.getElementById('rdBriefOut');
    if (host) {
      host.innerHTML = '<div class="rd-brief-grid">' +
        '<div class="rd-brief-cell"><span>RE:CORE 기본 요건</span><b>' + d.reqOk + ' / 4 ' + (d.allOk ? '충족(참고)' : '보완 필요') + '</b></div>' +
        '<div class="rd-brief-cell"><span>참고 가점</span><b>' + d.pts + ' / ' + d.maxPts + '점</b></div>' +
        '<div class="rd-brief-cell"><span>' + s.years + '년 누적 (' + s.units + '호)</span><b>' + (s.total >= 10000 ? fmt1(s.total / 10000) + '억 원' : fmt(s.total) + '만 원') + '</b></div>' +
        '<div class="rd-brief-cell"><span>주거전환 14 체크</span><b>' + c.done + ' / ' + c.total + ' 확인</b></div>' +
        '</div>';
    }
    var sheet = document.getElementById('rdPrintSheet');
    if (sheet) {
      var today = new Date();
      var ds = today.getFullYear() + '.' + (today.getMonth() + 1 < 10 ? '0' : '') + (today.getMonth() + 1) + '.' + (today.getDate() < 10 ? '0' : '') + today.getDate();
      var reqLines = d.req.map(function (x) { return (x.ok ? '✔ ' : '✘ ') + x.t + ' : ' + x.v; }).join(' &nbsp;·&nbsp; ');
      var areaLines = c.byArea.map(function (a) { return a.name + ' ' + a.done + '/' + a.total; }).join(' &nbsp;·&nbsp; ');
      sheet.innerHTML =
        '<div class="ps-top"><h1>공실 상가 재생 × 2027 정부 로드맵 — 1장 제출 브리프</h1>' +
          '<div class="ps-sub">' + ds + ' · Vacancy Regen Studio v1.3<br>작성: 박미영 공인중개사 (경북 포항)</div></div>' +
        '<div class="ps-grid">' +
          '<div class="ps-kpi"><span>RE:CORE 기본 요건</span><b>' + d.reqOk + ' / 4</b></div>' +
          '<div class="ps-kpi"><span>참고 가점</span><b>' + d.pts + '점</b></div>' +
          '<div class="ps-kpi"><span>' + s.years + '년 누적 임대수익 (' + s.units + '호)</span><b>' + (s.total >= 10000 ? fmt1(s.total / 10000) + '억 원' : fmt(s.total) + '만 원') + '</b></div>' +
          '<div class="ps-kpi"><span>주거전환 14 체크</span><b>' + c.done + ' / ' + c.total + '</b></div>' +
        '</div>' +
        '<h3>① RE:CORE 2027 요건 자가진단</h3>' +
        '<p>' + reqLines + '</p>' +
        '<p>장기 공실상가(1년 이상) 확보 ' + fmt(d.vacant) + '호 · 초과 가점 ' + d.excessPts + '/3 · 연계 가점 ' + d.linkPts + '/3 · 지방비 매칭 ' + d.matchPts + '/1</p>' +
        '<h3>② 10년 운영계획 · 상생협약(임대료 상한)</h3>' +
        '<table><tr><th>보증금</th><th>첫 월세</th><th>연 증액 상한</th><th>공실률</th><th>월 운영비</th><th>' + s.years + '년 누적(1호)</th><th>' + s.units + '호 묶음</th></tr>' +
        '<tr><td>' + fmt(state.sim.dep) + '만 원</td><td>' + fmt(state.sim.rent) + '만 원</td><td>' + fmt1(state.sim.cap) + '%</td><td>' + fmt1(state.sim.vac) + '%</td><td>' + fmt(state.sim.opex) + '만 원</td><td>' + fmt(s.cum) + '만 원</td><td>' + fmt(s.total) + '만 원</td></tr></table>' +
        '<p>주변 시세 ' + fmt(s.market) + '만 원 × 상한 ' + fmt1(s.capRatio) + '% = ' + fmt(s.maxRent) + '만 원 → ' + (s.withinCap ? '상한 이내 ✔' : '상한 초과 ⚠') + '</p>' +
        '<h3>③ 주거전환 14개 설계 체크리스트</h3>' +
        '<p>' + areaLines + '</p>' +
        '<h3>④ 전략 A vs 전략 B · 하이브리드 3단계</h3>' +
        '<p><b>A 기존 건물주 설득형</b> — 무자본 중개·PM·컨설팅·임대관리 보수 (10호+ 묶음·상생협약 동의가 관문)<br>' +
        '<b>B 경매 저가 선점형</b> — 낙찰금+명도+취득세+리모델링 자기자본, 시세차익·임대수익·LH 매입 마진 (단독 1호로 RE:CORE 직접 수령 불가)<br>' +
        '<b>하이브리드 3단계</b> — ① 무자본 실무·지자체 네트워크 → ② RE:CORE 후보 구역·LH 적합 입지 저가 선점 검토 → ③ 리모델링 전후 보안·시설관리(대동기업) 연계</p>' +
        '<div class="ps-note">정직 고지 — 이 브리프는 입력값 기반 참고 정리이며 수익·선정·지원금을 보장하지 않습니다. RE:CORE 신청 주체는 광역지자체이고(개인·법인 직접 공모 불가), 「도심 유휴 상가·업무시설 주거전환 특별법안(의안 2222028)」은 2026-10-22 발의·심의 중인 법안(확정 법령 아님)입니다. 실제 인허가는 지구단위계획·지자체 심의 기준을 따릅니다. 지원금 중복수령·허위 공실 기간 조작·거짓 승인은 승인 취소·환수·제재부가금 대상이며, 매수신청대리 미등록 유상 대리입찰은 금지입니다. 2027년 1월 접수 일정·요건은 공고문 원문 확인 필요.</div>' +
        '<div class="ps-sign"><span>공실 상가 재생 프로젝트 v1.3 · Vacancy Regen Studio</span><span>담당: 박미영 공인중개사 · 연락처: ____________________</span></div>';
    }
  }

  function updateAll() {
    renderDiag(); renderSim(); renderCheck(); renderBrief();
  }

  /* ---------- HTML ---------- */
  function buildHtml() {
    var dd = daysToDday();
    var ddayTxt = dd > 0 ? ('D-' + dd + ' · 2027년 1월 접수 예정') : (dd === 0 ? 'D-DAY · 2027년 1월 접수' : '2027년 1월 접수 시작');

    var s = state.sim, d = state.diag;
    var h = '';

    /* 헤더 */
    h += '<div class="rd-head">' +
      '<div class="rd-kicker"><span class="chip em">v1.3 신규 모듈</span><span class="chip sky">국토부·문체부·중기부 합동</span><span class="chip amber">비수도권 4극3특 7곳</span>' +
        '<span class="rd-dday">⏳ ' + ddayTxt + '</span></div>' +
      '<h2>🏛️ 정부 로드맵 · RE:CORE <span class="badge em">2027-01 접수</span></h2>' +
      '<p class="rd-lead">빈 상가를 <b>정부 사업(원도심 RE:CORE)</b>·<b>LH 비주택 리모델링 매입임대</b>·<b>도심 주거전환</b> 세 갈래 출구로 연결합니다. ' +
        '요건 자가진단 → 10년 운영계획·상생협약 시뮬레이션 → 주거전환 14개 체크리스트 → 전략 A/B 비교 → <b>1장 브리프 인쇄</b>까지 한 화면에서 정리합니다.</p>' +
      '<div class="rd-head-actions">' +
        '<a class="btn primary" href="proposal.html" target="_blank" rel="noopener">📄 1장 사업 제안서 보기 / 인쇄</a>' +
        '<button type="button" class="btn outline" data-rd-act="print-brief">🖨 1장 브리프 인쇄</button>' +
        '<button type="button" class="btn amber" data-rd-act="sample">예시 값 채우기</button>' +
        '<button type="button" class="btn ghost" data-rd-act="reset">초기화</button>' +
      '</div>' +
      '<div class="honest-banner" style="margin-top:14px"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-info"></use></svg><div>' +
        '<b>정직 고지</b> — RE:CORE <b>신청 주체는 광역지자체</b>(개인·법인 직접 공모 불가)이며, 「도심 유휴 상가·업무시설 주거전환 특별법안(의안 2222028)」은 <b>2026-10-22 발의·심의 진행 중</b>으로 확정 법령이 아닙니다. ' +
        '실제 인허가는 지구단위계획·지자체 심의 기준을 적용하며, <b>수익·선정·지원금은 보장되지 않습니다</b>.</div></div>' +
      '</div>';

    /* 3갈래 정책 카드 */
    h += '<section class="card" id="rdPolicyCard">' +
      '<div class="card-h"><span class="card-ic teal"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-bank"></use></svg></span><div><h3>지금 실제로 열리는 정부 사업 3갈래</h3><p>2026년 하반기~2027년 1월 기준 공개 보도자료 정리 · 최종 조건은 공고문 원문 확인</p></div></div>' +
      '<div class="rd-grid3">' +
        '<div class="rd-pcard sky"><div class="rd-pcard-top"><span class="rd-pemoji">🏛️</span><span class="rd-pname">① 원도심 RE:CORE</span></div>' +
          '<div class="rd-pbig">개소당 최대 364.8억 원 (4년)</div>' +
          '<ul class="rd-ul"><li>국토부·문체부·중기부 합동 거점특화 · 2026-09 발표 → 2026-12 공고 → <b>2027-01 접수</b></li>' +
          '<li>2027년 비수도권 4극3특 <b>7곳</b> → 2029년까지 총 20곳 · 국비 242.4억 + 지방비 122.4억</li>' +
          '<li><b>필수</b>: 1년 이상 장기 공실상가 <b>10호+</b>(초과 가점 최대 3점) · 도시쇠퇴 요건 · 최소 <b>10년 운영계획</b>(임대기간·임대료 상한)</li>' +
          '<li>가점: 문화도시 · 창업도시 · 공공임대 연계 · 지방비 매칭</li></ul>' +
          '<div class="rd-pfoot">신청 주체 = 광역지자체 (개인·법인 직접 공모 불가)</div></div>' +
        '<div class="rd-pcard gold"><div class="rd-pcard-top"><span class="rd-pemoji">🏢</span><span class="rd-pname">② LH 비주택 리모델링 매입임대</span></div>' +
          '<div class="rd-pbig">직접매입 + 민간 리모델링 매입약정</div>' +
          '<ul class="rd-ul"><li>국토부·LH 2026-04-02 착수 — 빈 상가·오피스·모텔을 청년·신혼부부 주거로 전환</li>' +
          '<li>LH가 직접 매입하거나, 민간이 리모델링한 뒤 매입약정으로 LH가 매입</li>' +
          '<li>공고 기준 · 지구단위계획 · 주차 · 소방 기준 충족 필수</li></ul>' +
          '<div class="rd-pfoot">기존 건물주·경매 낙찰자 모두 조건 충족 시 검토 가능</div></div>' +
        '<div class="rd-pcard violet"><div class="rd-pcard-top"><span class="rd-pemoji">🏘️</span><span class="rd-pname">③ 도심 주거전환 특별법안</span></div>' +
          '<div class="rd-pbig">발의·심의 진행 중 (확정 법령 아님)</div>' +
          '<ul class="rd-ul"><li>국회입법예고 <b>2222028</b> (2026-10-22 제안) — 도심 유휴 상가·업무시설 주거전환</li>' +
          '<li>건축공간연구원(2026-12-14): 입지·외부조건 / 구조·안전·소방 / 거주성능 / 부대·주차 <b>4영역 14개</b> 설계 기준</li>' +
          '<li>점포 1호 → 1세대 전환 시 <b>82.5%가 추가 주차 10% 이내</b> (참고치)</li></ul>' +
          '<div class="rd-pfoot">실제 인허가는 지구단위계획·지자체 심의 기준 적용</div></div>' +
      '</div>' +
      '<p class="rd-src">출처(클릭 시 외부 이동): <a href="https://ksgc.co.kr/press/156780664" target="_blank" rel="noopener">원도심 RE:CORE 보도자료</a> · ' +
        '<a href="https://www.joongang.co.kr/article/25417054" target="_blank" rel="noopener">LH 비주택 리모델링 매입임대</a> · ' +
        '<a href="https://www.auri.re.kr/board.es?act=view&bid=0013&list_no=7779&mid=a10401030000" target="_blank" rel="noopener">건축공간연구원 주거전환 기준(2026-12-14)</a> · ' +
        '<a href="https://pal.assembly.go.kr/napal/lgsltpa/lgsltpaOngoing/view.do?lgsltPaId=PRC_T2T6B0C8A2B4Z1Y1Y2G1G3F5G8E7C2" target="_blank" rel="noopener">국회입법예고 2222028</a></p>' +
      '</section>';

    /* 자가진단 */
    h += '<section class="card" id="rdDiagCard">' +
      '<div class="card-h"><span class="card-ic em"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-check"></use></svg></span><div><h3>RE:CORE 2027 요건·가점 자가진단표</h3><p>1년 이상 장기 공실상가 10호+ · 도시쇠퇴 요건 · 10년 운영계획 — 필수 4가지를 먼저 점검합니다.</p></div></div>' +
      '<div class="rd-form">' +
        '<div class="rd-f"><label for="rdRegion">① 신청 권역 (비수도권 4극3특 해당?)</label>' +
          '<select id="rdRegion" data-rd="diag.region">' +
            '<option value="ok"' + (d.region === 'ok' ? ' selected' : '') + '>해당 — 비수도권 4극3특 지역</option>' +
            '<option value="no"' + (d.region === 'no' ? ' selected' : '') + '>수도권 — 해당 없음</option>' +
            '<option value="?"' + (d.region !== 'ok' && d.region !== 'no' ? ' selected' : '') + '>확인 필요</option>' +
          '</select></div>' +
        '<div class="rd-f"><label for="rdVacant">② 1년 이상 장기 공실상가 확보 수 (호)</label>' +
          '<input id="rdVacant" type="number" inputmode="numeric" min="0" max="99" step="1" value="' + esc(d.vacant) + '" data-rd="diag.vacant"></div>' +
      '</div>' +
      '<div class="rd-checks">' +
        '<label class="rd-chk' + (d.decay ? ' on' : '') + '"><input type="checkbox" data-rd="diag.decay"' + (d.decay ? ' checked' : '') + '><span>③ 도시쇠퇴 요건 충족<span class="rd-chk-sub">인구감소·고령화·상권 쇠퇴 등 해당 지역 요건</span></span></label>' +
        '<label class="rd-chk' + (d.plan10 ? ' on' : '') + '"><input type="checkbox" data-rd="diag.plan10"' + (d.plan10 ? ' checked' : '') + '><span>④ 10년 운영계획 수립 가능<span class="rd-chk-sub">임대기간·임대료 상한(상생협약) 포함 최소 10년</span></span></label>' +
        '<label class="rd-chk' + (d.match ? ' on' : '') + '"><input type="checkbox" data-rd="diag.match"' + (d.match ? ' checked' : '') + '><span>지방비 매칭 가능 (지자체 재원)<span class="rd-chk-sub">국비 242.4억 + 지방비 122.4억 구조</span></span></label>' +
        '<label class="rd-chk' + (d.culture ? ' on' : '') + '"><input type="checkbox" data-rd="diag.culture"' + (d.culture ? ' checked' : '') + '><span>문화도시 지정·조성계획 연계 (가점)<span class="rd-chk-sub">문화도시·문화특화지역 연계</span></span></label>' +
        '<label class="rd-chk' + (d.startup ? ' on' : '') + '"><input type="checkbox" data-rd="diag.startup"' + (d.startup ? ' checked' : '') + '><span>창업도시·창업지원 연계 (가점)<span class="rd-chk-sub">창업도시 조성·창업지원 사업 연계</span></span></label>' +
        '<label class="rd-chk' + (d.publicRental ? ' on' : '') + '"><input type="checkbox" data-rd="diag.publicRental"' + (d.publicRental ? ' checked' : '') + '><span>공공임대 연계 (가점)<span class="rd-chk-sub">LH 매입임대·공공임대 연계</span></span></label>' +
      '</div>' +
      '<div class="rd-out" id="rdDiagOut"></div>' +
      '<p class="mini-note">참고 가점 환산: 10호 초과 2호당 1점(최대 3점) + 문화도시·창업도시·공공임대 연계 각 1점 + 지방비 매칭 1점 — <b>예시 환산이며 실제 배점은 공고문 기준</b>입니다. 2027년 1월 접수 예정.</p>' +
      '</section>';

    /* 시뮬레이터 */
    h += '<section class="card" id="rdSimCard">' +
      '<div class="card-h"><span class="card-ic amber"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-calc"></use></svg></span><div><h3>10년 운영계획 · 상생협약(임대료 상한) 시뮬레이터</h3><p>임대기간 10년 · 보증금/월세 · 연간 임대료 증액 상한 · 공실을 반영해 누적 수익을 계산합니다.</p></div></div>' +
      '<div class="rd-form">' +
        '<div class="rd-f"><label for="rdDep">보증금 (만 원)</label><input id="rdDep" type="number" min="0" step="10" value="' + esc(s.dep) + '" data-rd="sim.dep"></div>' +
        '<div class="rd-f"><label for="rdRent">월세 (만 원)</label><input id="rdRent" type="number" min="0" step="5" value="' + esc(s.rent) + '" data-rd="sim.rent"></div>' +
        '<div class="rd-f"><label for="rdYears">임대기간 (년 · 최소 10년)</label><input id="rdYears" type="number" min="1" max="20" step="1" value="' + esc(s.years) + '" data-rd="sim.years"></div>' +
        '<div class="rd-f"><label for="rdCap">연간 임대료 증액 상한 (%)</label><input id="rdCap" type="number" min="0" max="10" step="0.5" value="' + esc(s.cap) + '" data-rd="sim.cap"></div>' +
        '<div class="rd-f"><label for="rdVac">예상 공실률 (%)</label><input id="rdVac" type="number" min="0" max="90" step="1" value="' + esc(s.vac) + '" data-rd="sim.vac"></div>' +
        '<div class="rd-f"><label for="rdOpex">월 운영비 (만 원)</label><input id="rdOpex" type="number" min="0" step="5" value="' + esc(s.opex) + '" data-rd="sim.opex"></div>' +
        '<div class="rd-f"><label for="rdMarket">주변 시세 월세 (만 원)</label><input id="rdMarket" type="number" min="0" step="5" value="' + esc(s.market) + '" data-rd="sim.market"></div>' +
        '<div class="rd-f"><label for="rdCapRatio">상생협약 상한 (시세 대비 %)</label><input id="rdCapRatio" type="number" min="0" max="150" step="1" value="' + esc(s.capRatio) + '" data-rd="sim.capRatio"></div>' +
        '<div class="rd-f"><label for="rdUnits">묶음 호수 (RE:CORE 최소 10호)</label><input id="rdUnits" type="number" min="1" max="100" step="1" value="' + esc(s.units) + '" data-rd="sim.units"></div>' +
      '</div>' +
      '<div id="rdSimOut"></div>' +
      '</section>';

    /* 14 체크리스트 + LH 비교표 */
    h += '<section class="card" id="rdCheckCard">' +
      '<div class="card-h"><span class="card-ic indigo"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-building"></use></svg></span><div><h3>주거전환 14개 설계 체크리스트 · LH 비주택 리모델링 매입임대 비교표</h3><p>건축공간연구원(2026-12-14) 보고서의 4영역 14개 설계 분야 기준을 참고해 재구성한 자가점검표 · 원문 확인 필요</p></div></div>' +
      '<div class="rd-cprog"><span>전체 진행</span><div class="rd-bar"><i id="rdChkBar" style="width:0%"></i></div><b id="rdChkSum">0 / 14 확인</b></div>';
    AREAS.forEach(function (a) {
      h += '<div class="rd-area"><div class="rd-area-h"><b>' + esc(a.name) + '</b><span><span id="rdAreaCnt_' + a.id + '">0 / ' + a.items.length + '</span> <span class="rd-bar" style="display:inline-block;width:70px;vertical-align:middle;margin-left:6px"><i id="rdAreaBar_' + a.id + '" style="width:0%"></i></span></span></div>';
      a.items.forEach(function (it) {
        var on = !!state.check[it.id];
        h += '<label class="rd-chk' + (on ? ' on' : '') + '" style="margin-bottom:6px"><input type="checkbox" data-rd-chk="' + it.id + '"' + (on ? ' checked' : '') + '><span>' + esc(it.t) + '<span class="rd-chk-sub">' + esc(it.d) + '</span></span></label>';
      });
      h += '</div>';
    });
    h += '<p class="mini-note">건축공간연구원(2026-12-14) 보고서의 4영역 14개 설계 분야 기준을 참고해 재구성한 자가점검표입니다. 점포 1호→1세대 전환 시 <b>82.5%가 추가 주차 10% 이내</b>라는 참고치가 있습니다. 실제 설계·인허가 기준은 원문과 지자체 심의에서 확인하세요.</p>' +
      '<div class="rd-table-wrap" style="margin-top:14px"><table class="rd-tbl" style="text-align:left"><thead><tr><th style="text-align:left">LH 비주택 리모델링 매입임대</th><th style="text-align:left">구분</th><th style="text-align:left">직접매입</th><th style="text-align:left">민간 리모델링 매입약정</th></tr></thead><tbody>' +
      LH_ROWS.map(function (r) {
        return '<tr><td style="text-align:left;font-weight:900;color:#0f172a">' + esc(r[0]) + '</td><td style="text-align:left;color:#075985;font-weight:800">' + esc(r[1]) + '</td><td style="text-align:left;color:#92400e;font-weight:800">' + esc(r[2]) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>' +
      '<p class="mini-note">공개 보도 기준 요약입니다. 실제 공고·약정 조건(매입가 산정, 공사비, 일정)은 LH 공고문과 약정서로 확인하세요. 선정·매입이 보장되지 않습니다.</p>' +
      '</section>';

    /* A vs B 비교 매트릭스 + 하이브리드 */
    h += '<section class="card" id="rdABCard">' +
      '<div class="card-h"><span class="card-ic coral"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-scale"></use></svg></span><div><h3>「기존 건물주 설득형」 vs 「경매 저가 선점형」 비교 매트릭스</h3><p>전략 A · 전략 B · 미영님 추천 실전 조합(하이브리드 3단계) — 솔직하게 비교합니다.</p></div></div>' +
      '<div class="rd-table-wrap" style="margin-top:0;overflow-x:auto"><table class="rd-mx"><thead><tr><th>비교 항목</th><th class="mx-a">🤝 전략 A · 기존 건물주 설득형</th><th class="mx-b">🎯 전략 B · 경매 저가 선점형</th></tr></thead><tbody>' +
      AB_ROWS.map(function (r) {
        return '<tr><th scope="row">' + esc(r[0]) + '</th><td class="mx-a">' + r[1] + '</td><td class="mx-b">' + r[2] + '</td></tr>';
      }).join('') +
      '</tbody></table></div>' +
      '<div class="rd-hyb">' +
        '<div class="rd-hcard"><span class="hstep">STEP 1 · 무자본</span><h4>기존 건물주 실무 · 지자체 네트워크 먼저</h4><p>공실 진단 · 1년+ 공실 10호+ DB · 상생협약 초안을 만들어 건물주와 지자체 도시재생 담당에게 먼저 제안 — 중개·PM·컨설팅 보수.</p></div>' +
        '<div class="rd-hcard"><span class="hstep">STEP 2 · 저가 선점</span><h4>탱크옥션·경매·공매로 후보 구역 검토</h4><p>RE:CORE 후보 구역 · LH 적합 입지의 저가 물건을 탱크옥션·경매·공매로 선점 검토 — 낙찰 전 권리분석·지구단위·주차·소방 확인.</p></div>' +
        '<div class="rd-hcard"><span class="hstep">STEP 3 · 보안 결합</span><h4>리모델링 전후 보안·시설관리를 대동기업과</h4><p>공실 순찰·경비·시설관리를 대동기업과 묶어 추가 매출 — 중개에서 운영·관리까지 오래 이어지는 수익.</p></div>' +
      '</div>' +
      '<p class="mini-note"><b>법적 안전선</b> — 지원금 중복수령·허위 공실 기간 조작·거짓 승인은 승인 취소·지원금 환수·제재부가금(주거전환 특별법안 제36~37조 등) 대상입니다. 매수신청대리로 등록하지 않은 유상 대리입찰은 금지입니다. 공적 자금은 조건 충족·선정 시에만 검토되며, <b>개별 1호 낙찰로 RE:CORE를 직접 신청할 수 없습니다</b>.</p>' +
      '</section>';

    /* 1장 브리프 + 대동기업 보안 */
    h += '<section class="card" id="rdBriefCard">' +
      '<div class="card-h"><span class="card-ic sky"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-print"></use></svg></span><div><h3>건물주 · 지자체 제출용 1장 브리프</h3><p>입력한 자가진단·10년 시뮬레이션·14 체크리스트를 A4 1장으로 인쇄합니다.</p></div></div>' +
      '<div class="rd-brief" id="rdBriefOut"></div>' +
      '<div class="btn-row" style="margin-top:10px">' +
        '<button type="button" class="btn primary" data-rd-act="print-brief">🖨 1장 브리프 인쇄 (window.print)</button>' +
        '<a class="btn outline" href="proposal.html" target="_blank" rel="noopener">📄 1장 사업 제안서 보기 / 인쇄</a>' +
      '</div>' +
      '<div style="margin-top:16px;border:1.5px solid #c7d2fe;border-radius:18px;background:linear-gradient(150deg,#eef2ff,#ffffff);padding:14px 16px">' +
        '<div class="card-h" style="margin-bottom:8px"><span class="card-ic indigo"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-shield"></use></svg></span><div><h3>🛡️ 대동기업(경비·순찰·시설관리) 리모델링 전후 공실 보안 연계</h3><p>빈 상가 리모델링은 전 · 중 · 후로 나눠 안전과 관리를 함께 설계합니다.</p></div></div>' +
        '<div class="rd-sec">' +
          '<div class="rd-sec-item"><b>전 — 공실 보안</b><span>정기 순찰 · 무단 점유·투기 폐기물 예방 · CCTV · 출입 통제</span></div>' +
          '<div class="rd-sec-item"><b>중 — 현장 보호</b><span>자재 도난·화재 예방 · 현장 출입 관리 · 순찰 강화</span></div>' +
          '<div class="rd-sec-item"><b>후 — 시설관리</b><span>입주민 안전 · 경비 · 시설관리 · 주차 · 청소</span></div>' +
        '</div>' +
        '<p class="mini-note">포항 경비·시설관리 소기업 <b>대동기업</b> 연계 가능 — 문의: 박미영 공인중개사(마초마린 · 대동기업 운영)</p>' +
      '</div>' +
      '</section>';

    /* 정직 고지 */
    h += '<section class="card" id="rdLegalCard">' +
      '<div class="card-h"><span class="card-ic amber"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-warn"></use></svg></span><div><h3>정직 고지 · 근거와 한계</h3><p>공개 보도자료·보고서 기준 정리이며 법률·세무·투자 자문이 아닙니다.</p></div></div>' +
      '<ul class="rd-ul">' +
        '<li><b>RE:CORE</b> 신청 주체는 광역지자체입니다 — 개인·법인이 직접 공모할 수 없으며, 지자체 사업구역 내 10호 이상 묶음·상생협약·특화거점 연계 시에만 검토됩니다.</li>' +
        '<li><b>「도심 유휴 상가·업무시설 주거전환 특별법안」(의안 2222028)</b>은 2026-10-22 발의·심의 진행 중인 법안으로 확정 법령이 아닙니다. 실제 인허가는 지구단위계획·지자체 심의 기준을 따릅니다.</li>' +
        '<li>지원금·매입·선정은 <b>조건 충족과 심사·선정 시에만</b> 검토되며 금액과 시점을 보장하지 않습니다. 공적 자금은 중복 수령이 제한될 수 있습니다.</li>' +
        '<li>지원금 중복수령 · 허위 공실 기간 조작 · 거짓 승인은 승인 취소·지원금 환수·제재부가금(주거전환 특별법안 제36~37조 등) 대상이며, 매수신청대리 미등록 유상 대리입찰은 금지입니다.</li>' +
        '<li>이 탭의 모든 수치·가점 환산·시뮬레이션은 입력값 기반 <b>참고 예시</b>이며 수익·선정을 보장하지 않습니다. 2027년 1월 접수 일정·요건은 반드시 공고문 원문과 담당 기관에서 확인하세요.</li>' +
      '</ul>' +
      '</section>';

    /* 인쇄용 시트 */
    h += '<div id="rdPrintSheet" aria-hidden="true"></div>';

    return h;
  }

  /* ---------- 이벤트 ---------- */
  function bind() {
    var panel = document.getElementById('panel-roadmap');
    if (!panel) return;

    panel.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.dataset || !t.dataset.rd) return;
      var path = t.dataset.rd.split('.');
      var val;
      if (t.type === 'checkbox') val = t.checked;
      else if (t.type === 'number') val = t.value === '' ? 0 : Number(t.value);
      else val = t.value;
      if (path[0] === 'diag' || path[0] === 'sim') state[path[0]][path[1]] = val;
      if (t.type === 'checkbox') {
        var lab = t.closest('label');
        if (lab) lab.classList.toggle('on', t.checked);
      }
      save(); updateAll();
    });
    panel.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.dataset && t.dataset.rd && t.tagName === 'SELECT') {
        state.diag.region = t.value; save(); updateAll();
      }
      if (t && t.dataset && t.dataset.rdChk) {
        state.check[t.dataset.rdChk] = t.checked; save(); renderCheck(); renderBrief();
      }
    });
    panel.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-rd-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-rd-act');
      if (act === 'print-brief') {
        renderBrief();
        document.body.classList.add('rd-printing');
        try { window.print(); } catch (err) {}
        setTimeout(function () { document.body.classList.remove('rd-printing'); }, 800);
      } else if (act === 'sample') {
        state.diag = { region: 'ok', vacant: 14, decay: true, plan10: true, match: true, culture: false, startup: true, publicRental: true };
        state.sim = { dep: 1000, rent: 120, years: 10, cap: 2.0, vac: 15, opex: 30, market: 150, capRatio: 85, units: 10 };
        state.check = {}; AREAS.forEach(function (a, i) { a.items.forEach(function (it, j) { if ((i + j) % 3 !== 0) state.check[it.id] = true; }); });
        save(); syncInputs(); updateAll();
      } else if (act === 'reset') {
        state = defaultState(); save(); syncInputs(); updateAll();
      }
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('rd-printing'); });
  }

  function syncInputs() {
    var panel = document.getElementById('panel-roadmap');
    if (!panel) return;
    panel.querySelectorAll('[data-rd]').forEach(function (el) {
      var path = el.dataset.rd.split('.');
      var v = state[path[0]] ? state[path[0]][path[1]] : '';
      if (el.type === 'checkbox') { el.checked = !!v; var lab = el.closest('label'); if (lab) lab.classList.toggle('on', !!v); }
      else { el.value = v == null ? '' : v; }
    });
    panel.querySelectorAll('[data-rd-chk]').forEach(function (el) {
      el.checked = !!state.check[el.dataset.rdChk];
      var lab = el.closest('label'); if (lab) lab.classList.toggle('on', el.checked);
    });
  }

  function init() {
    var panel = document.getElementById('panel-roadmap');
    if (!panel) return;
    load();
    panel.innerHTML = buildHtml();
    bind();
    updateAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
