/* 상권해독 (TradeDecode) v2.0 — 전국 17개 시·도 전 지역(2026-07-01 행정구역 기준 16개 시·도 · 256개 시·군·구) 구조화 참고 시뮬레이션 데이터
 *  · 특화 프리셋 12곳: 구조화 예시·참고 시뮬레이션 모델
 *  · 전국 시·군·구 256곳: 유형별(수도권 핵심/광역시 도심/신도시/지방 거점/관광/산업/농어촌·군) 구조화 참고 시뮬레이션 프로파일 — 실측 공공데이터 아님
 *  · 실제 계약·출점 전에는 반드시 소상공인365·서울시 상권분석·KOSIS·SGIS·학교알리미·공공데이터포털에서 실측하고, 이 앱의 [실측치 덮어쓰기]로 값을 반영하세요.
 *  · 행정구역 기준: 2026-07-01 시행(전남광주통합특별시 출범, 인천 제물포·영종·서해·검단구 개편, 화성시 만세·효행·병점·동탄구 신설), 대구 군위군 편입(2023-07-01), 강원·전북특별자치도 명칭 반영
 */
(function () {
  'use strict';

  var HOURS = [];
  for (var h = 6; h <= 23; h++) HOURS.push(h);

  /* 시간대별 수요 곡선(상주·직장·유동) 생성 — 시간대별 계수에서 결정적으로 계산 */
  function buildDemand(p) {
    function g(mu, sg) { return Math.exp(-Math.pow(h - mu, 2) / (2 * sg * sg)); }
    var res = [], wrk = [], flo = [];
    for (var i = 0; i < HOURS.length; i++) {
      h = HOURS[i];
      var r = (0.30 + 0.85 * g(8.5, 2.2) + 0.95 * g(19, 2.4) + 0.18 * g(13, 3)) * p.r;
      var w = (0.04 + 1.00 * g(12.3, 1.6) + 0.80 * g(15, 2.0) + 0.50 * g(18.3, 1.6)) * p.w * (h > 21 ? 0.25 : 1);
      var f = (0.08 + 0.80 * g(15.5, 2.6) + 0.95 * g(19.5, 2.2) + 0.35 * g(11.5, 1.5)) * p.f;
      res.push(r); wrk.push(w); flo.push(f);
    }
    var peak = 0.0001;
    for (i = 0; i < HOURS.length; i++) {
      peak = Math.max(peak, res[i], wrk[i], flo[i]);
    }
    function norm(a) { return a.map(function (v) { return Math.round(v / peak * 100); }); }
    function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
    var sr = sum(res), sw = sum(wrk), sf = sum(flo), st = sr + sw + sf || 1;
    return {
      hours: HOURS.slice(),
      resident: norm(res), worker: norm(wrk), floating: norm(flo),
      shares: { resident: sr / st, worker: sw / st, floating: sf / st }
    };
  }

  var PREFERENCES = [
    { key: 'transit', label: '교통(역/버스)', short: '교통', icon: 'ico-transit', desc: '지하철역·버스 정류장 접근성' },
    { key: 'parking', label: '주차 편의', short: '주차', icon: 'ico-parking', desc: '손님 차량 주차 여유와 진입로' },
    { key: 'medical', label: '의료(병원/약국)', short: '의료', icon: 'ico-medical', desc: '병원·약국 접근성' },
    { key: 'mart', label: '마트/편의', short: '마트', icon: 'ico-mart', desc: '대형마트·편의점 밀도' },
    { key: 'park', label: '공원/녹지', short: '공원', icon: 'ico-park', desc: '공원·산책로·녹지' },
    { key: 'culture', label: '문화/여가', short: '문화', icon: 'ico-culture', desc: '영화관·카페·문화시설' },
    { key: 'safety', label: '치안/조도', short: '치안', icon: 'ico-safety', desc: '야간 조도·치안 체감' },
    { key: 'edu', label: '학원/교육', short: '학원', icon: 'ico-school', desc: '학원가·도서관·교육 인프라' },
    { key: 'work', label: '직장 배후', short: '직장', icon: 'ico-office', desc: '오피스·공공기관·산업체 종사자' },
    { key: 'view', label: '경관/포토존', short: '경관', icon: 'ico-view', desc: '바다·공원·포토 스팟' }
  ];

  var CUSTOMER_TYPES = [
    { id: 'newlywed', name: '신혼·예비부부', emoji: '💍', weights: { transit: 5, parking: 4, medical: 3, mart: 4, park: 5, culture: 4, safety: 4, edu: 4, work: 4, view: 3 } },
    { id: 'family', name: '자녀 있는 가구', emoji: '👨‍👩‍👧', weights: { transit: 3, parking: 4, medical: 4, mart: 5, park: 5, culture: 3, safety: 5, edu: 5, work: 2, view: 2 } },
    { id: 'single', name: '1인 가구·청년', emoji: '🎧', weights: { transit: 5, parking: 1, medical: 2, mart: 3, park: 3, culture: 5, safety: 3, edu: 2, work: 5, view: 3 } },
    { id: 'senior', name: '시니어·은퇴', emoji: '🍵', weights: { transit: 4, parking: 4, medical: 5, mart: 5, park: 5, culture: 2, safety: 5, edu: 1, work: 1, view: 3 } },
    { id: 'cafe-food', name: '카페·외식 창업', emoji: '☕', weights: { transit: 4, parking: 4, medical: 1, mart: 2, park: 3, culture: 5, safety: 2, edu: 2, work: 3, view: 5 } },
    { id: 'academy-edu', name: '학원·교육', emoji: '📚', weights: { transit: 4, parking: 3, medical: 2, mart: 3, park: 3, culture: 2, safety: 5, edu: 5, work: 3, view: 2 } }
  ];

  var BUSINESS_TYPES = [
    {
      id: 'cafe', name: '카페·베이커리', icon: 'ico-cafe', baseCustomers: 95, avgPrice: 7500, costRate: 38, staff: 220,
      target: { age: [0.2, 1.0, 1.0, 0.8, 0.5, 0.3], house: [0.8, 1.0, 0.8, 0.4], demand: { resident: 0.4, worker: 0.8, floating: 1.0 }, life: ['transit', 'culture', 'view', 'parking'], schoolWeight: 0.04 },
      tip: '유동 인구와 체류 시간이 핵심입니다. 테이크아웃 비중이 높다면 1층·전면 가시성·보행 동선을 먼저 확인하세요.'
    },
    {
      id: 'korean', name: '한식·백반', icon: 'ico-store', baseCustomers: 70, avgPrice: 11000, costRate: 42, staff: 280,
      target: { age: [0.3, 0.7, 0.9, 1.0, 0.9, 0.7], house: [0.9, 0.9, 0.7, 0.3], demand: { resident: 0.8, worker: 1.0, floating: 0.4 }, life: ['work', 'transit', 'mart', 'parking'], schoolWeight: 0.08 },
      tip: '점심 직장 수요와 저녁 상주 수요를 동시에 보세요. 배달·포장 비중과 주차·하차 공간도 손익에 크게 작용합니다.'
    },
    {
      id: 'chicken', name: '치킨·분식', icon: 'ico-chicken', baseCustomers: 80, avgPrice: 16000, costRate: 40, staff: 180,
      target: { age: [0.8, 0.9, 1.0, 0.9, 0.6, 0.4], house: [1.0, 0.9, 0.8, 0.4], demand: { resident: 1.0, worker: 0.5, floating: 0.6 }, life: ['transit', 'safety', 'mart'], schoolWeight: 0.10 },
      tip: '배달 반경과 야간 동선이 중요합니다. 외부 간판 노출과 주차·하차 공간을 꼭 확인하세요.'
    },
    {
      id: 'beauty', name: '미용실', icon: 'ico-beauty', baseCustomers: 26, avgPrice: 32000, costRate: 32, staff: 250,
      target: { age: [0.6, 0.9, 1.0, 0.9, 0.7, 0.5], house: [0.8, 0.9, 0.8, 0.4], demand: { resident: 0.9, worker: 0.8, floating: 0.7 }, life: ['transit', 'culture', 'mart'], schoolWeight: 0.06 },
      tip: '예약제 재방문 비중이 높아 배후 가구와 접근성이 중요합니다. 1층 노출과 주차 편의를 점검하세요.'
    },
    {
      id: 'cvs', name: '편의점', icon: 'ico-mart', baseCustomers: 210, avgPrice: 5200, costRate: 72, staff: 140,
      target: { age: [0.8, 1.0, 1.0, 0.9, 0.8, 0.7], house: [0.9, 0.9, 0.8, 0.6], demand: { resident: 0.8, worker: 0.7, floating: 1.0 }, life: ['transit', 'safety', 'work'], schoolWeight: 0.03 },
      tip: '24시간 유동과 야간 안전이 핵심입니다. 모서리 자리·가시성·화물 하차 동선을 확인하세요.'
    },
    {
      id: 'pharmacy', name: '약국', icon: 'ico-medical', baseCustomers: 90, avgPrice: 12000, costRate: 68, staff: 200,
      target: { age: [0.4, 0.5, 0.7, 0.9, 1.0, 1.0], house: [0.7, 0.8, 0.9, 0.6], demand: { resident: 0.7, worker: 0.7, floating: 0.5 }, life: ['medical', 'transit', 'work'], schoolWeight: 0.05 },
      tip: '병원·의원 밀집도와 1층 접근성이 결정적입니다. 처방전 유출 동선과 주차 편의를 확인하세요.'
    },
    {
      id: 'academy', name: '학원·교육', icon: 'ico-school', baseCustomers: 60, avgPrice: 180000, costRate: 35, staff: 350,
      target: { age: [0.9, 0.6, 0.8, 1.0, 1.0, 0.7], house: [0.4, 0.5, 1.0, 0.8], demand: { resident: 0.9, worker: 0.3, floating: 0.4 }, life: ['edu', 'transit', 'safety', 'park'], schoolWeight: 0.25 },
      tip: '학령인구·학교 배정·학원가 밀도가 핵심입니다. 건물 용도와 소방·안전 기준을 먼저 확인하세요.'
    },
    {
      id: 'realty', name: '부동산 중개', icon: 'ico-realty', baseCustomers: 6, avgPrice: 1800000, costRate: 12, staff: 120,
      target: { age: [0.3, 0.5, 0.8, 1.0, 1.0, 0.8], house: [0.7, 0.8, 1.0, 0.9], demand: { resident: 0.8, worker: 0.5, floating: 0.5 }, life: ['transit', 'work', 'edu', 'mart'], schoolWeight: 0.18 },
      tip: '거래 회전이 느린 업종이라 고정비를 낮게, 1층 가시성과 단지 접근성을 우선하세요. 건당 수수료 기준으로 계산됩니다.'
    },
    {
      id: 'lodging', name: '숙박(펜션·스테이)', icon: 'ico-lodging', baseCustomers: 12, avgPrice: 130000, costRate: 30, staff: 150,
      target: { age: [0.2, 0.8, 0.9, 0.9, 0.8, 0.6], house: [0.6, 1.0, 0.7, 0.4], demand: { resident: 0.1, worker: 0.2, floating: 1.0 }, life: ['view', 'transit', 'parking', 'culture'], schoolWeight: 0.02 },
      tip: '관광·유동 수요와 경관, 주차가 핵심입니다. 성수기·비수기 편차를 손익 시나리오로 꼭 확인하세요.'
    }
  ];

  var TYPE_META = {
    /* v1.0 상권 유형 5종 (특화 프리셋 12곳) */
    bowl: { label: '항아리형 (골목·동네 상권)', icon: 'ico-bowl', color: 'amber' },
    station: { label: '역세권형 (환승·유동 상권)', icon: 'ico-train', color: 'sky' },
    tour: { label: '관광형 (체험·방문 상권)', icon: 'ico-camera', color: 'coral' },
    residential: { label: '주거형 (배후 가구 상권)', icon: 'ico-home', color: 'emerald' },
    office: { label: '오피스형 (직장·업무 상권)', icon: 'ico-office', color: 'violet' },
    /* v2.0 전국 시·군·구 참고 프로파일 7유형 */
    'metro-core': { label: '수도권 핵심', icon: 'ico-office', color: 'violet', profile: true },
    'metro-city': { label: '광역시 도심', icon: 'ico-train', color: 'sky', profile: true },
    'newtown': { label: '신도시', icon: 'ico-home', color: 'emerald', profile: true },
    'regional-hub': { label: '지방 거점', icon: 'ico-bowl', color: 'amber', profile: true },
    'tourism': { label: '관광', icon: 'ico-camera', color: 'coral', profile: true },
    'industrial': { label: '산업', icon: 'ico-store', color: 'teal', profile: true },
    'rural': { label: '농어촌·군', icon: 'ico-park', color: 'emerald', profile: true }
  };

  /* ===== 유형별 참고 시뮬레이션 프로파일 7종 (실측 공공데이터 아님) ===== */
  var PROFILE_KEYS = ['metro-core', 'metro-city', 'newtown', 'regional-hub', 'tourism', 'industrial', 'rural'];
  var PROFILE_DEFS = {
    'metro-core': {
      label: '수도권 핵심', short: '수도권 핵심', icon: 'ico-office',
      tagline: '{n} — 수도권 핵심형 참고 프로파일(유동·직장·인프라 밀집, 경쟁·임대료 높음)',
      ages: { teen: 10, twenties: 15, thirties: 18, forties: 18, fifties: 16, sixties: 23 },
      households: { single: 34, two: 29, family: 31, large: 6 },
      axes: { demand: 84, competition: 50, school: 72, stability: 76 },
      life: { transit: 88, parking: 50, medical: 84, mart: 84, park: 72, culture: 84, safety: 78, edu: 80, work: 84, view: 66 },
      schools: { elem: 4, mid: 2, high: 3, academies: 170, libraries: 3, kids: 18 },
      rent: { deposit: 6000, monthly: 320, maint: 50 },
      density: { cafe: 100, korean: 130, chicken: 22, beauty: 48, cvs: 14, pharmacy: 8, academy: 70, realty: 20, lodging: 12 },
      demandParams: { r: 0.95, w: 1.15, f: 0.95 },
      strengths: ['지하철·버스 등 대중교통 접근성이 우수한 유형(참고 프로파일)', '병원·대형마트·문화시설 인프라가 밀집한 유형(참고 프로파일)', '직장·유동 배후가 풍부해 점심·저녁 수요를 기대하는 유형(참고 프로파일)'],
      cautions: ['임대료·권리금 부담이 큰 유형(참고 프로파일)', '동일 업종 경쟁이 치열한 유형(참고 프로파일)', '주차·진입로가 좁은 골목이 많은 유형(참고 프로파일)']
    },
    'metro-city': {
      label: '광역시 도심', short: '광역시 도심', icon: 'ico-train',
      tagline: '{n} — 광역시 도심형 참고 프로파일(자치구 중심, 의료·상업 인프라와 배후 주거 혼합)',
      ages: { teen: 11, twenties: 13, thirties: 14, forties: 17, fifties: 17, sixties: 28 },
      households: { single: 33, two: 30, family: 30, large: 7 },
      axes: { demand: 76, competition: 58, school: 68, stability: 72 },
      life: { transit: 82, parking: 54, medical: 82, mart: 78, park: 74, culture: 76, safety: 76, edu: 72, work: 76, view: 70 },
      schools: { elem: 4, mid: 2, high: 2, academies: 120, libraries: 2, kids: 14 },
      rent: { deposit: 3500, monthly: 200, maint: 35 },
      density: { cafe: 72, korean: 104, chicken: 22, beauty: 38, cvs: 11, pharmacy: 7, academy: 52, realty: 15, lodging: 8 },
      demandParams: { r: 1.1, w: 0.95, f: 0.8 },
      strengths: ['도시철도·버스 노선이 모이는 광역시 중심 생활권 유형(참고 프로파일)', '종합병원·대형마트·공공기관 인프라를 기대하는 유형(참고 프로파일)', '주거 배후와 상업 유동이 함께 있는 유형(참고 프로파일)'],
      cautions: ['구도심 노후 상가가 많아 시설 점검이 필요한 유형(참고 프로파일)', '같은 업종 점포 밀도가 높은 유형(참고 프로파일)', '저녁·주말 주차 혼잡을 주의할 유형(참고 프로파일)']
    },
    'newtown': {
      label: '신도시', short: '신도시', icon: 'ico-home',
      tagline: '{n} — 신도시형 참고 프로파일(계획된 아파트 배후·학군·공원, 가족 가구 비중 높음)',
      ages: { teen: 17, twenties: 11, thirties: 17, forties: 21, fifties: 17, sixties: 17 },
      households: { single: 26, two: 28, family: 39, large: 7 },
      axes: { demand: 80, competition: 64, school: 84, stability: 80 },
      life: { transit: 74, parking: 74, medical: 76, mart: 82, park: 86, culture: 74, safety: 84, edu: 86, work: 76, view: 78 },
      schools: { elem: 6, mid: 3, high: 2, academies: 170, libraries: 3, kids: 24 },
      rent: { deposit: 4000, monthly: 230, maint: 40 },
      density: { cafe: 80, korean: 104, chicken: 28, beauty: 44, cvs: 12, pharmacy: 8, academy: 72, realty: 17, lodging: 8 },
      demandParams: { r: 1.3, w: 0.9, f: 0.7 },
      strengths: ['계획된 아파트 배후와 가족 가구 비중을 기대하는 유형(참고 프로파일)', '초·중·고와 학원가, 공원·대형마트가 함께 있는 유형(참고 프로파일)', '신축 상가가 많아 주차·접근성이 양호한 유형(참고 프로파일)'],
      cautions: ['단지 상가 간 경쟁과 공실 변동이 있는 유형(참고 프로파일)', '평일 낮 유동이 적고 주말·저녁에 몰리는 유형(참고 프로파일)', '신규 상가 권리금·임대료가 높은 유형(참고 프로파일)']
    },
    'regional-hub': {
      label: '지방 거점', short: '지방 거점', icon: 'ico-bowl',
      tagline: '{n} — 지방 거점형 참고 프로파일(시청·대학·의료 거점, 배후 읍·면 수요 유입)',
      ages: { teen: 13, twenties: 14, thirties: 12, forties: 15, fifties: 17, sixties: 29 },
      households: { single: 32, two: 31, family: 30, large: 7 },
      axes: { demand: 70, competition: 66, school: 64, stability: 72 },
      life: { transit: 68, parking: 74, medical: 76, mart: 74, park: 74, culture: 70, safety: 80, edu: 68, work: 68, view: 66 },
      schools: { elem: 4, mid: 2, high: 2, academies: 90, libraries: 2, kids: 12 },
      rent: { deposit: 2500, monthly: 150, maint: 25 },
      density: { cafe: 52, korean: 90, chicken: 24, beauty: 32, cvs: 9, pharmacy: 7, academy: 40, realty: 13, lodging: 7 },
      demandParams: { r: 1.2, w: 0.8, f: 0.6 },
      strengths: ['시청·대학·종합병원 등 거점 기능과 배후 읍·면 유입을 기대하는 유형(참고 프로파일)', '임대료 부담이 수도권보다 낮은 유형(참고 프로파일)', '주차 여유와 차량 접근성이 양호한 유형(참고 프로파일)'],
      cautions: ['인구 감소·고령화로 업종 선정에 주의할 유형(참고 프로파일)', '저녁 9시 이후 유동이 줄어드는 유형(참고 프로파일)', '대형 프랜차이즈와의 경쟁을 확인할 유형(참고 프로파일)']
    },
    'tourism': {
      label: '관광', short: '관광', icon: 'ico-camera',
      tagline: '{n} — 관광형 참고 프로파일(바다·호수·유적·휴양지 성수기 유동, 비수기 편차 큼)',
      ages: { teen: 10, twenties: 14, thirties: 13, forties: 15, fifties: 18, sixties: 30 },
      households: { single: 33, two: 33, family: 27, large: 6 },
      axes: { demand: 66, competition: 64, school: 52, stability: 64 },
      life: { transit: 64, parking: 68, medical: 56, mart: 60, park: 86, culture: 86, safety: 76, edu: 46, work: 48, view: 94 },
      schools: { elem: 2, mid: 1, high: 1, academies: 30, libraries: 1, kids: 6 },
      rent: { deposit: 3000, monthly: 180, maint: 35 },
      density: { cafe: 56, korean: 76, chicken: 14, beauty: 18, cvs: 7, pharmacy: 4, academy: 12, realty: 10, lodging: 28 },
      demandParams: { r: 0.6, w: 0.35, f: 1.3 },
      strengths: ['관광·문화·경관 수요를 기대하는 유형(참고 프로파일)', '숙박·카페·외식·기념품 업종과 맞는 유형(참고 프로파일)', '주차 여유와 차량 접근성을 기대하는 유형(참고 프로파일)'],
      cautions: ['비수기·평일 유동 급감을 주의할 유형(참고 프로파일)', '상주 인구와 학군 배후가 약한 유형(참고 프로파일)', '성수기 인건비·임대료 변동이 큰 유형(참고 프로파일)']
    },
    'industrial': {
      label: '산업', short: '산업', icon: 'ico-store',
      tagline: '{n} — 산업형 참고 프로파일(산단·항만·공장 직장 배후, 점심 수요 중심)',
      ages: { teen: 12, twenties: 14, thirties: 17, forties: 19, fifties: 18, sixties: 20 },
      households: { single: 34, two: 29, family: 30, large: 7 },
      axes: { demand: 72, competition: 62, school: 60, stability: 66 },
      life: { transit: 66, parking: 72, medical: 68, mart: 72, park: 66, culture: 58, safety: 76, edu: 58, work: 88, view: 58 },
      schools: { elem: 4, mid: 2, high: 2, academies: 60, libraries: 2, kids: 12 },
      rent: { deposit: 2200, monthly: 130, maint: 25 },
      density: { cafe: 46, korean: 84, chicken: 26, beauty: 28, cvs: 9, pharmacy: 6, academy: 26, realty: 11, lodging: 8 },
      demandParams: { r: 1.15, w: 1.25, f: 0.5 },
      strengths: ['산업단지·항만·공장 직장 배후의 점심 수요를 기대하는 유형(참고 프로파일)', '임대료 부담이 낮고 주차·하차 공간이 넓은 유형(참고 프로파일)', '한식·분식·편의점 등 직장 대상 업종과 맞는 유형(참고 프로파일)'],
      cautions: ['저녁·주말 유동이 급감하는 유형(참고 프로파일)', '업황·교대 근무에 따라 수요 변동이 큰 유형(참고 프로파일)', '주거 배후·학군이 상대적으로 약한 유형(참고 프로파일)']
    },
    'rural': {
      label: '농어촌·군', short: '농어촌·군', icon: 'ico-park',
      tagline: '{n} — 농어촌·군형 참고 프로파일(읍·면 소재지 행정 수요, 고령화·낮은 경쟁)',
      ages: { teen: 9, twenties: 8, thirties: 9, forties: 13, fifties: 19, sixties: 42 },
      households: { single: 38, two: 35, family: 23, large: 4 },
      axes: { demand: 56, competition: 76, school: 40, stability: 72 },
      life: { transit: 48, parking: 86, medical: 54, mart: 56, park: 82, culture: 42, safety: 84, edu: 36, work: 46, view: 80 },
      schools: { elem: 2, mid: 1, high: 1, academies: 10, libraries: 1, kids: 4 },
      rent: { deposit: 1500, monthly: 85, maint: 15 },
      density: { cafe: 18, korean: 44, chicken: 10, beauty: 14, cvs: 5, pharmacy: 4, academy: 4, realty: 6, lodging: 6 },
      demandParams: { r: 1.0, w: 0.4, f: 0.35 },
      strengths: ['읍·면 소재지 행정·학교 수요를 기대하는 유형(참고 프로파일)', '임대료 부담이 낮고 경쟁이 적은 유형(참고 프로파일)', '주차 여유와 차량 접근성이 좋은 유형(참고 프로파일)'],
      cautions: ['고령화·인구 감소로 수요가 한정된 유형(참고 프로파일)', '저녁·야간 유동이 거의 없는 유형(참고 프로파일)', '계절·농번기·관광 시즌 편차를 주의할 유형(참고 프로파일)']
    }
  };

  /* ===== 특화 읍·면·동/권역 상세 프리셋 12곳 (v1.0 그대로 유지) ===== */
  var PRESETS = [
    {
      id: 'heunghae', short: '포항 흥해읍', name: '포항 흥해읍 (이인리·KTX권)', region: '경북 포항시 북구 흥해읍', typeKey: 'bowl',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '포항 흥해읍',
      aliases: '흥해 이인리 KTX 포항역 경북 포항 북구',
      tagline: 'KTX 포항역과 읍 소재지 행정 수요가 만나는 동네 상권',
      pop: 34500, ages: { teen: 14, twenties: 12, thirties: 12, forties: 15, fifties: 18, sixties: 29 },
      households: { total: 15200, single: 31, two: 32, family: 31, large: 6 },
      axes: { demand: 72, competition: 74, school: 66, stability: 78 },
      life: { transit: 74, parking: 82, medical: 66, mart: 70, park: 72, culture: 58, safety: 80, edu: 68, work: 62, view: 70 },
      schools: { elem: 4, mid: 2, high: 2, academies: 85, libraries: 2, kids: 12, access: '초등 도보 5~12분 · 중·고 차량 5~10분', assignment: '흥해초·흥해서부초·흥해중·흥해고 일대 학구(예시)', score: 66 },
      rent: { deposit: 2000, monthly: 130, maint: 20, note: '읍 소재지 1층 상가 기준 예시' },
      density: { cafe: 38, korean: 96, chicken: 24, beauty: 31, cvs: 6, pharmacy: 7, academy: 34, realty: 12, lodging: 4 },
      demandParams: { r: 1.2, w: 0.6, f: 0.35 },
      strengths: ['KTX 포항역·흥해읍 소재지 행정 수요', '주차 여유와 낮은 임대료 부담', '초·중·고 도보권 학군과 1인·2인 가구 비중'],
      cautions: ['저녁 9시 이후 유동 인구 급감', '겨울·비수기 관광 수요 변동', '대형 프랜차이즈 카페와의 경쟁']
    },
    {
      id: 'jangnyang', short: '포항 장량동', name: '포항 장량동 (신도시 주거권)', region: '경북 포항시 북구 장량동', typeKey: 'residential',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '포항 장량동',
      aliases: '장량 신도시 포항 북구',
      tagline: '아파트 배후 가구와 학원가가 탄탄한 신도시 주거 상권',
      pop: 62000, ages: { teen: 16, twenties: 11, thirties: 14, forties: 18, fifties: 18, sixties: 23 },
      households: { total: 25600, single: 26, two: 30, family: 37, large: 7 },
      axes: { demand: 84, competition: 58, school: 86, stability: 82 },
      life: { transit: 72, parking: 66, medical: 82, mart: 86, park: 84, culture: 74, safety: 82, edu: 88, work: 68, view: 70 },
      schools: { elem: 7, mid: 3, high: 2, academies: 180, libraries: 3, kids: 22, access: '초등 도보 5~10분 · 단지 내 통학 동선', assignment: '장량동 일대 초·중·고 학군(예시)', score: 84 },
      rent: { deposit: 3500, monthly: 210, maint: 35, note: '아파트 상가 1층 기준 예시' },
      density: { cafe: 74, korean: 110, chicken: 42, beauty: 48, cvs: 12, pharmacy: 9, academy: 72, realty: 18, lodging: 2 },
      demandParams: { r: 1.35, w: 0.65, f: 0.45 },
      strengths: ['6만 명대 배후 인구와 가족 가구 비중', '초·중·고 12개교와 학원가 밀도', '대형마트·병원·공원 인프라'],
      cautions: ['카페·한식 점포 밀도가 높아 경쟁 치열', '아파트 상가 임대료·권리금 상승', '주차 혼잡 시간대(저녁·주말)']
    },
    {
      id: 'duho', short: '포항 두호동', name: '포항 두호동 (죽도·바다 항아리권)', region: '경북 포항시 북구 두호동', typeKey: 'bowl',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '포항 두호동',
      aliases: '두호 죽도시장 영일대 포항 북구',
      tagline: '시장·바다·주거가 섞인 포항 구도심 항아리 상권',
      pop: 28500, ages: { teen: 12, twenties: 14, thirties: 11, forties: 14, fifties: 17, sixties: 32 },
      households: { total: 13100, single: 36, two: 31, family: 27, large: 6 },
      axes: { demand: 70, competition: 60, school: 64, stability: 70 },
      life: { transit: 76, parking: 52, medical: 72, mart: 68, park: 66, culture: 68, safety: 74, edu: 64, work: 60, view: 86 },
      schools: { elem: 3, mid: 2, high: 1, academies: 65, libraries: 2, kids: 10, access: '초등 도보 6~14분 · 버스 통학 편리', assignment: '두호동·죽도동 일대 학군(예시)', score: 62 },
      rent: { deposit: 2500, monthly: 150, maint: 25, note: '구도심 1층 상가 기준 예시' },
      density: { cafe: 58, korean: 88, chicken: 24, beauty: 28, cvs: 8, pharmacy: 6, academy: 26, realty: 10, lodging: 3 },
      demandParams: { r: 1.15, w: 0.6, f: 0.5 },
      strengths: ['바다·죽도시장 관광과 주거 수요가 겹침', '버스 노선이 많고 구도심 접근성 양호', '임대료 부담이 상대적으로 낮음'],
      cautions: ['주차 공간이 좁아 저녁·주말 혼잡', '노후 상가가 많아 시설 점검 필요', '고령 가구 비중이 높아 업종 선정 주의']
    },
    {
      id: 'bomun', short: '경주 보문관광단지', name: '경주 보문관광단지 (관광·숙박권)', region: '경북 경주시 보문로 일대', typeKey: 'tour',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '경주 보문관광단지',
      aliases: '보문 관광단지 경주',
      tagline: '호텔·리조트·관광객 유동이 집중되는 관광 특화 상권',
      pop: 5800, ages: { teen: 9, twenties: 16, thirties: 15, forties: 15, fifties: 17, sixties: 28 },
      households: { total: 2700, single: 38, two: 34, family: 23, large: 5 },
      axes: { demand: 68, competition: 72, school: 38, stability: 60 },
      life: { transit: 62, parking: 86, medical: 44, mart: 48, park: 92, culture: 86, safety: 76, edu: 34, work: 52, view: 96 },
      schools: { elem: 1, mid: 1, high: 1, academies: 12, libraries: 1, kids: 4, access: '초·중·고 차량 10~15분', assignment: '보문·천군동 일대 학구(예시)', score: 34 },
      rent: { deposit: 4000, monthly: 260, maint: 60, note: '관광단지 상가 기준 예시' },
      density: { cafe: 34, korean: 62, chicken: 8, beauty: 12, cvs: 5, pharmacy: 2, academy: 4, realty: 8, lodging: 46 },
      demandParams: { r: 0.25, w: 0.3, f: 1.5 },
      strengths: ['주말·성수기 관광 유동과 숙박 배후', '경관·공원·문화시설 점수 최상위', '넓은 주차 공간과 차량 접근성'],
      cautions: ['비수기·평일 유동 급감', '상주 인구와 학군 매우 약함', '관광 시즌 임대료·인건비 변동']
    },
    {
      id: 'hwangnam', short: '경주 황남동', name: '경주 황남동 (황리단길 관광권)', region: '경북 경주시 황남동', typeKey: 'tour',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '경주 황남동',
      aliases: '황남 황리단길 경주',
      tagline: '고분·한옥·카페 거리로 유명한 관광 항아리 상권',
      pop: 9800, ages: { teen: 10, twenties: 15, thirties: 14, forties: 15, fifties: 17, sixties: 29 },
      households: { total: 4500, single: 40, two: 31, family: 24, large: 5 },
      axes: { demand: 66, competition: 48, school: 52, stability: 64 },
      life: { transit: 66, parking: 40, medical: 62, mart: 58, park: 84, culture: 90, safety: 78, edu: 54, work: 50, view: 94 },
      schools: { elem: 2, mid: 1, high: 1, academies: 22, libraries: 2, kids: 5, access: '초등 도보 8~15분 · 관광지 내 통학', assignment: '황남·사정동 일대 학구(예시)', score: 50 },
      rent: { deposit: 4500, monthly: 280, maint: 50, note: '관광 상권 1층 기준 예시' },
      density: { cafe: 66, korean: 78, chicken: 10, beauty: 14, cvs: 4, pharmacy: 2, academy: 6, realty: 9, lodging: 38 },
      demandParams: { r: 0.35, w: 0.3, f: 1.4 },
      strengths: ['관광·문화·경관 점수 최고 수준', '카페·숙박·기념품 업종 수요 집중', '걷는 관광객 체류 시간이 길다'],
      cautions: ['주차 공간 부족과 교통 규제', '임대료·권리금 상승과 좁은 점포', '평일·비수기 수요 변동']
    },
    {
      id: 'yeonnam', short: '서울 연남동', name: '서울 마포구 연남동 (홍대 배후 트렌디권)', region: '서울 마포구 연남동', typeKey: 'bowl',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '서울 연남동',
      aliases: '연남 홍대 마포',
      tagline: '20~30대 유동과 골목 카페·외식이 밀집한 트렌디 항아리 상권',
      pop: 24000, ages: { teen: 9, twenties: 24, thirties: 23, forties: 16, fifties: 14, sixties: 14 },
      households: { total: 11400, single: 46, two: 28, family: 22, large: 4 },
      axes: { demand: 86, competition: 44, school: 62, stability: 66 },
      life: { transit: 86, parking: 42, medical: 76, mart: 72, park: 70, culture: 88, safety: 76, edu: 68, work: 80, view: 80 },
      schools: { elem: 2, mid: 2, high: 2, academies: 140, libraries: 2, kids: 16, access: '초등 도보 5~10분 · 지하철 2호선 인접', assignment: '연남·연희동 일대 학군(예시)', score: 68 },
      rent: { deposit: 6000, monthly: 320, maint: 45, note: '홍대 배후 1층 상가 기준 예시' },
      density: { cafe: 118, korean: 130, chicken: 18, beauty: 42, cvs: 9, pharmacy: 5, academy: 40, realty: 16, lodging: 12 },
      demandParams: { r: 0.95, w: 1.0, f: 1.3 },
      strengths: ['20~30대 유동과 1인 가구 비중 높음', '경의선숲길·홍대 접근성', '카페·외식·문화 콘텐츠 수요 풍부'],
      cautions: ['점포 경쟁이 매우 치열(경쟁 점수 낮음)', '주차 불가에 가까운 골목', '높은 임대료·권리금']
    },
    {
      id: 'seongsu', short: '서울 성수1가', name: '서울 성동구 성수1가 (성수동 카페·오피스권)', region: '서울 성동구 성수1가', typeKey: 'office',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '서울 성수1가',
      aliases: '성수 성동 카페거리',
      tagline: '성수 카페 거리와 지식산업센터 직장 수요가 겹치는 상권',
      pop: 18500, ages: { teen: 8, twenties: 22, thirties: 27, forties: 18, fifties: 14, sixties: 11 },
      households: { total: 8900, single: 48, two: 29, family: 20, large: 3 },
      axes: { demand: 88, competition: 46, school: 64, stability: 68 },
      life: { transit: 88, parking: 48, medical: 72, mart: 74, park: 76, culture: 90, safety: 78, edu: 70, work: 90, view: 84 },
      schools: { elem: 2, mid: 1, high: 2, academies: 120, libraries: 2, kids: 14, access: '초등 도보 6~12분 · 2호선 성수역 인접', assignment: '성수1가·뚝섬 일대 학구(예시)', score: 66 },
      rent: { deposit: 6500, monthly: 360, maint: 50, note: '성수 카페 거리 1층 기준 예시' },
      density: { cafe: 126, korean: 112, chicken: 14, beauty: 44, cvs: 10, pharmacy: 5, academy: 36, realty: 14, lodging: 10 },
      demandParams: { r: 0.8, w: 1.35, f: 1.25 },
      strengths: ['지식산업센터·오피스 직장 배후 최상위', '성수역·뚝섬역 더블 역세권', '브런치·팝업·문화 콘텐츠 수요'],
      cautions: ['유명 카페 밀집으로 차별화 필수', '주말 주차·진입로 혼잡', '임대료와 권리금 부담']
    },
    {
      id: 'yeoksam', short: '서울 역삼동', name: '서울 강남구 역삼동 (테헤란로 오피스권)', region: '서울 강남구 역삼동', typeKey: 'office',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '서울 역삼동',
      aliases: '역삼 강남 테헤란로',
      tagline: '대기업·스타트업·학원이 밀집한 강남 오피스 상권',
      pop: 36000, ages: { teen: 7, twenties: 18, thirties: 25, forties: 22, fifties: 17, sixties: 11 },
      households: { total: 17600, single: 52, two: 26, family: 19, large: 3 },
      axes: { demand: 92, competition: 42, school: 76, stability: 74 },
      life: { transit: 94, parking: 44, medical: 88, mart: 84, park: 66, culture: 84, safety: 82, edu: 82, work: 96, view: 62 },
      schools: { elem: 2, mid: 2, high: 3, academies: 260, libraries: 3, kids: 18, access: '초등 도보 5~12분 · 2호선·신분당선 인접', assignment: '역삼·도곡동 일대 학군(예시)', score: 78 },
      rent: { deposit: 9000, monthly: 480, maint: 70, note: '테헤란로 이면 1층 상가 기준 예시' },
      density: { cafe: 142, korean: 168, chicken: 22, beauty: 58, cvs: 16, pharmacy: 9, academy: 84, realty: 22, lodging: 16 },
      demandParams: { r: 0.75, w: 1.6, f: 1.05 },
      strengths: ['평일 직장 배후·점심 수요 최상위', '강남역·역삼역·선릉역 접근성', '의료·학원·편의 인프라 풍부'],
      cautions: ['주말·저녁 유동 감소', '높은 임대료와 인건비', '점심 시간대 극심한 경쟁']
    },
    {
      id: 'haeundae-u', short: '부산 해운대 우동', name: '부산 해운대구 우동 (센텀·해변권)', region: '부산 해운대구 우동', typeKey: 'tour',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '부산 해운대 우동',
      aliases: '해운대 우동 센텀',
      tagline: '해운대 해변 관광과 센텀 오피스 수요가 겹치는 복합 상권',
      pop: 46000, ages: { teen: 11, twenties: 16, thirties: 18, forties: 19, fifties: 17, sixties: 19 },
      households: { total: 21200, single: 40, two: 30, family: 26, large: 4 },
      axes: { demand: 86, competition: 52, school: 74, stability: 72 },
      life: { transit: 88, parking: 58, medical: 82, mart: 84, park: 80, culture: 86, safety: 80, edu: 78, work: 84, view: 92 },
      schools: { elem: 4, mid: 2, high: 2, academies: 150, libraries: 3, kids: 20, access: '초등 도보 5~12분 · 2호선 센텀역 인접', assignment: '우동·중동 일대 학군(예시)', score: 76 },
      rent: { deposit: 5500, monthly: 300, maint: 45, note: '센텀·해변 상가 기준 예시' },
      density: { cafe: 104, korean: 138, chicken: 20, beauty: 48, cvs: 12, pharmacy: 7, academy: 56, realty: 18, lodging: 34 },
      demandParams: { r: 0.9, w: 1.1, f: 1.3 },
      strengths: ['해변 관광과 센텀 오피스 수요 동시 확보', '경관·문화·의료 인프라 우수', '주말·야간 유동 풍부'],
      cautions: ['관광 비수기·날씨 영향', '임대료와 주차비 부담', '호텔·프랜차이즈 경쟁']
    },
    {
      id: 'beomeo', short: '대구 범어동', name: '대구 수성구 범어동 (학군·오피스권)', region: '대구 수성구 범어동', typeKey: 'residential',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '대구 범어동',
      aliases: '범어 수성구 학군',
      tagline: '학원가와 고소득 주거·오피스가 만나는 대구 대표 학군 상권',
      pop: 42000, ages: { teen: 15, twenties: 11, thirties: 15, forties: 20, fifties: 19, sixties: 20 },
      households: { total: 18900, single: 30, two: 30, family: 34, large: 6 },
      axes: { demand: 84, competition: 54, school: 90, stability: 80 },
      life: { transit: 86, parking: 62, medical: 86, mart: 86, park: 80, culture: 80, safety: 84, edu: 92, work: 82, view: 72 },
      schools: { elem: 4, mid: 2, high: 3, academies: 240, libraries: 4, kids: 24, access: '초등 도보 5~10분 · 2호선 범어역 인접', assignment: '범어·수성동 일대 학군(예시)', score: 88 },
      rent: { deposit: 5000, monthly: 280, maint: 45, note: '학원가·대로변 1층 기준 예시' },
      density: { cafe: 92, korean: 124, chicken: 24, beauty: 52, cvs: 14, pharmacy: 8, academy: 96, realty: 20, lodging: 8 },
      demandParams: { r: 1.15, w: 1.0, f: 0.9 },
      strengths: ['학원가·학교·학령인구 점수 최상위', '2호선 범어역과 대로변 접근성', '의료·대형마트·공원 인프라'],
      cautions: ['학원·카페 경쟁 높음', '학원 상가 임대료·권리금 상승', '방학·주말 시간대 유동 편차']
    },
    {
      id: 'songdo', short: '인천 송도', name: '인천 송도국제도시 (신도시 주거·오피스권)', region: '인천 연수구 송도동', typeKey: 'residential',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '인천 송도',
      aliases: '송도 연수구 국제도시',
      tagline: '국제업무지구와 공원·학교를 갖춘 계획도시 상권',
      pop: 58000, ages: { teen: 17, twenties: 13, thirties: 18, forties: 21, fifties: 17, sixties: 14 },
      households: { total: 25800, single: 28, two: 28, family: 38, large: 6 },
      axes: { demand: 82, competition: 62, school: 82, stability: 78 },
      life: { transit: 80, parking: 78, medical: 78, mart: 84, park: 90, culture: 78, safety: 84, edu: 86, work: 80, view: 84 },
      schools: { elem: 6, mid: 3, high: 2, academies: 190, libraries: 4, kids: 26, access: '초등 도보 5~12분 · 인천2호선·송도달빛축제공원역 인접', assignment: '송도동 일대 학군(예시)', score: 82 },
      rent: { deposit: 4000, monthly: 230, maint: 40, note: '신도시 상가 1층 기준 예시' },
      density: { cafe: 80, korean: 102, chicken: 28, beauty: 42, cvs: 12, pharmacy: 7, academy: 70, realty: 16, lodging: 10 },
      demandParams: { r: 1.25, w: 0.95, f: 0.85 },
      strengths: ['공원·학군·대형마트·병원 인프라 균형', '가족·자녀 가구 비중 높음', '주차 편의 우수한 신축 상가'],
      cautions: ['상가 블록별 유동 편차', '주말 유동이 평일 대비 낮음', '신규 상가 공실·임대료 변동']
    },
    {
      id: 'dodam', short: '세종 도담동', name: '세종 도담동 (행정신도시 주거권)', region: '세종특별자치시 도담동', typeKey: 'residential',
      kind: 'preset', sidoCode: 'preset', sidoName: '특화 프리셋', sggName: '세종 도담동',
      aliases: '도담 세종 행정신도시',
      tagline: '행정부처·신도시 아파트 배후의 가족·학군 상권',
      pop: 44000, ages: { teen: 22, twenties: 9, thirties: 18, forties: 22, fifties: 16, sixties: 13 },
      households: { total: 20100, single: 22, two: 25, family: 45, large: 8 },
      axes: { demand: 80, competition: 66, school: 88, stability: 86 },
      life: { transit: 68, parking: 74, medical: 72, mart: 78, park: 88, culture: 70, safety: 88, edu: 90, work: 72, view: 78 },
      schools: { elem: 6, mid: 3, high: 3, academies: 160, libraries: 4, kids: 30, access: '초등 도보 5~10분 · 단지 내 통학로', assignment: '도담동 일대 학군(예시)', score: 86 },
      rent: { deposit: 3000, monthly: 180, maint: 30, note: '신도시 상가 1층 기준 예시' },
      density: { cafe: 74, korean: 92, chicken: 26, beauty: 40, cvs: 10, pharmacy: 6, academy: 64, realty: 14, lodging: 4 },
      demandParams: { r: 1.35, w: 0.75, f: 0.5 },
      strengths: ['학령 인구·자녀 가구 비중 최상위', '치안·안전·학군 점수 우수', '상대적으로 낮은 임대료'],
      cautions: ['외부 유동·관광 수요 적음', '대중교통 접근성 보통', '단지 상가 간 경쟁']
    }
  ];

  /* ===== 전국 17개 시·도 → 시·군·구 전수 테이블 (2026-07-01 기준 16개 시·도) =====
   * 튜플: [id접미사, 시·군·구 명칭, 인구규모등급(1~5), 프로파일(없으면 시·도 기본), 검색보조어(선택), 지역명 접두(선택)]
   * 등급 5: 42~68만 / 4: 24~41만 / 3: 12~23.5만 / 2: 5~11.5만 / 1: 0.8~4.8만 (참고 시뮬레이션 범위, 공식 통계 아님) */
  var SIDO_TABLE = [
    {
      code: 'seoul', name: '서울특별시', short: '서울', kind: '특별시', profile: 'metro-core', profileNote: '2026 기준 25개 자치구',
      sgg: [
        ['jongno', '종로구', 2, null, '광화문 종로3가'], ['jung', '중구', 2, null, '명동 을지로'], ['yongsan', '용산구', 3, null, '용산역 이태원'],
        ['seongdong', '성동구', 3, null, '성수 왕십리'], ['gwangjin', '광진구', 4, null, '건대'], ['dongdaemun', '동대문구', 4, null, '청량리'],
        ['jungnang', '중랑구', 4, null, '상봉'], ['seongbuk', '성북구', 4, null, '길음'], ['gangbuk', '강북구', 3, null, '수유'],
        ['dobong', '도봉구', 3, null, '창동'], ['nowon', '노원구', 5, null, '노원역'], ['eunpyeong', '은평구', 4, null, '불광 연신내'],
        ['seodaemun', '서대문구', 3, null, '신촌'], ['mapo', '마포구', 4, null, '홍대 합정 연남'], ['yangcheon', '양천구', 4, null, '목동'],
        ['gangseo', '강서구', 5, null, '마곡 김포공항'], ['guro', '구로구', 4, null, '구로디지털'], ['geumcheon', '금천구', 3, null, '가산디지털'],
        ['yeongdeungpo', '영등포구', 4, null, '여의도 영등포'], ['dongjak', '동작구', 4, null, '노량진 사당'], ['gwanak', '관악구', 5, null, '신림 서울대'],
        ['seocho', '서초구', 4, null, '교대 반포'], ['gangnam', '강남구', 5, null, '역삼 논현 신사 압구정'], ['songpa', '송파구', 5, null, '잠실 문정'],
        ['gangdong', '강동구', 5, null, '천호 고덕']
      ]
    },
    {
      code: 'busan', name: '부산광역시', short: '부산', kind: '광역시', profile: 'metro-city', profileNote: '15개 자치구 + 기장군',
      sgg: [
        ['jung', '중구', 1, null, '자갈치 남포'], ['seo', '서구', 2, null, '송도'], ['dong', '동구', 1, null, '부산역'], ['yeongdo', '영도구', 2, null, '태종대'],
        ['busanjin', '부산진구', 4, null, '서면'], ['dongnae', '동래구', 4, null, '온천'], ['nam', '남구', 4, null, '대연'], ['buk', '북구', 4, null, '화명'],
        ['haeundae', '해운대구', 4, 'tourism', '해운대 해변 센텀'], ['saha', '사하구', 4, null, '하단'], ['geumjeong', '금정구', 3, null, '부산대'],
        ['gangseo', '강서구', 3, 'industrial', '명지'], ['yeonje', '연제구', 3, null, '연산'], ['suyeong', '수영구', 3, 'tourism', '광안리'],
        ['sasang', '사상구', 3, null, '사상'], ['gijang', '기장군', 3, 'tourism', '기장 해동']
      ]
    },
    {
      code: 'daegu', name: '대구광역시', short: '대구', kind: '광역시', profile: 'metro-city', profileNote: '7개 자치구 + 달성군·군위군(2023 편입)',
      sgg: [
        ['jung', '중구', 2, null, '동성로'], ['dong', '동구', 4, null, '동대구역'], ['seo', '서구', 3, null, '서대구역'], ['nam', '남구', 3, null, '앞산'],
        ['buk', '북구', 4, null, '칠곡'], ['suseong', '수성구', 4, null, '범어 수성'], ['dalseo', '달서구', 5, null, '상인 월배'],
        ['dalseong', '달성군', 3, 'industrial', '테크노폴리스'], ['gunwi', '군위군', 1, 'rural', '경북']
      ]
    },
    {
      code: 'incheon', name: '인천광역시', short: '인천', kind: '광역시', profile: 'metro-city', profileNote: '2026-07-01 2군 9구 개편(제물포·영종·서해·검단구)',
      sgg: [
        ['jemulpo', '제물포구', 2, null, '인천역 개항장 동인천'], ['yeongjong', '영종구', 3, 'newtown', '공항 영종하늘도시 운서'], ['michuhol', '미추홀구', 4, null, '주안'],
        ['yeonsu', '연수구', 4, null, '송도'], ['namdong', '남동구', 4, 'industrial', '구월 남동산단'], ['bupyeong', '부평구', 4, null, '부평역'],
        ['gyeyang', '계양구', 4, null, '계양역'], ['seohae', '서해구', 4, 'newtown', '청라'], ['geomdan', '검단구', 4, 'newtown', '검단신도시'],
        ['ganghwa', '강화군', 2, 'rural', '강화도'], ['ongjin', '옹진군', 1, 'rural', '백령도 연평도']
      ]
    },
    {
      code: 'daejeon', name: '대전광역시', short: '대전', kind: '광역시', profile: 'metro-city', profileNote: '5개 자치구',
      sgg: [
        ['dong', '동구', 3, null, '대전역'], ['jung', '중구', 3, null, '은행동 으능정이'], ['seo', '서구', 5, 'newtown', '둔산'],
        ['yuseong', '유성구', 4, null, '대덕연구단지 유성온천'], ['daedeok', '대덕구', 3, 'industrial', '대덕산단']
      ]
    },
    {
      code: 'ulsan', name: '울산광역시', short: '울산', kind: '광역시', profile: 'metro-city', profileNote: '4개 자치구 + 울주군',
      sgg: [
        ['jung', '중구', 3, null, '시청 태화'], ['nam', '남구', 4, 'industrial', '울산산단 삼산'], ['dong', '동구', 3, 'industrial', '현대중공업'],
        ['buk', '북구', 4, null, '농소'], ['ulju', '울주군', 3, 'industrial', '온산산단 반구대 간절곶']
      ]
    },
    {
      code: 'sejong', name: '세종특별자치시', short: '세종', kind: '특별자치시', profile: 'newtown', profileNote: '단일 시(아래 시·군·구 없음)',
      sgg: [
        ['sejong', '세종특별자치시', 4, null, '도담 한솔 조치원 행정중심복합도시']
      ]
    },
    {
      code: 'gyeonggi', name: '경기도', short: '경기', kind: '도', profile: 'metro-core', profileNote: '일반구 24개(8개 시) 포함 — 화성시 4개 일반구 2026-02-01 신설',
      sgg: [
        /* 수원시 4 */
        ['suwon-jangan', '수원시 장안구', 4, null, '수원역'], ['suwon-gwonseon', '수원시 권선구', 4, null, '권선'], ['suwon-paldal', '수원시 팔달구', 3, null, '수원역 화서'], ['suwon-yeongtong', '수원시 영통구', 4, null, '광교'],
        /* 성남시 3 */
        ['seongnam-sujeong', '성남시 수정구', 3, null, '위례'], ['seongnam-jungwon', '성남시 중원구', 3, null, '모란'], ['seongnam-bundang', '성남시 분당구', 4, 'newtown', '판교 정자'],
        /* 부천시 3 */
        ['bucheon-wonmi', '부천시 원미구', 4, null, '부천역'], ['bucheon-sosa', '부천시 소사구', 3, null, '소사'], ['bucheon-ojeong', '부천시 오정구', 3, null, '오정'],
        /* 안양시 2 */
        ['anyang-manan', '안양시 만안구', 4, null, '안양역'], ['anyang-dongan', '안양시 동안구', 4, 'newtown', '평촌 범계'],
        /* 안산시 2 */
        ['ansan-sangrok', '안산시 상록구', 4, null, '중앙역'], ['ansan-danwon', '안산시 단원구', 4, 'industrial', '반월산단 원곡'],
        /* 고양시 3 */
        ['goyang-deogyang', '고양시 덕양구', 4, null, '화정'], ['goyang-ilsandong', '고양시 일산동구', 4, 'newtown', '일산'], ['goyang-ilsanseo', '고양시 일산서구', 4, 'newtown', '탄현'],
        /* 용인시 3 */
        ['yongin-cheoin', '용인시 처인구', 4, 'industrial', '에버랜드'], ['yongin-giheung', '용인시 기흥구', 4, 'newtown', '동백 보정'], ['yongin-suji', '용인시 수지구', 4, 'newtown', '죽전'],
        /* 화성시 4 (2026-02-01) */
        ['hwaseong-manse', '화성시 만세구', 4, 'rural', '향남 남양 우정'], ['hwaseong-hyohaeng', '화성시 효행구', 3, 'newtown', '봉담'], ['hwaseong-byeongjeom', '화성시 병점구', 3, 'newtown', '병점'], ['hwaseong-dongtan', '화성시 동탄구', 5, 'newtown', '동탄신도시'],
        /* 시 20 */
        ['uijeongbu', '의정부시', 4, null, ''], ['gwangmyeong', '광명시', 3, null, '광명역'], ['pyeongtaek', '평택시', 5, 'industrial', '고덕 삼성'], ['dongducheon', '동두천시', 2, 'regional-hub', ''],
        ['gwacheon', '과천시', 1, 'newtown', '정부과천청사'], ['guri', '구리시', 3, null, ''], ['namyangju', '남양주시', 5, 'newtown', '다산 별내'], ['osan', '오산시', 3, null, ''],
        ['siheung', '시흥시', 5, 'industrial', '배곧 시화산단'], ['gunpo', '군포시', 3, null, '산본'], ['uiwang', '의왕시', 2, 'industrial', ''], ['hanam', '하남시', 4, 'newtown', '미사'],
        ['paju', '파주시', 4, 'newtown', '운정 교하'], ['icheon', '이천시', 3, 'industrial', '하이닉스'], ['anseong', '안성시', 3, 'rural', '공도'], ['gimpo', '김포시', 4, 'newtown', '한강신도시'],
        ['gwangju-gyeonggi', '광주시', 4, 'newtown', '태전'], ['yangju', '양주시', 3, 'newtown', '옥정'], ['pocheon', '포천시', 2, 'rural', ''], ['yeoju', '여주시', 2, 'rural', ''],
        /* 군 3 */
        ['yeoncheon', '연천군', 1, 'rural', ''], ['gapyeong', '가평군', 1, 'tourism', '청평'], ['yangpyeong', '양평군', 2, 'tourism', '']
      ]
    },
    {
      code: 'gangwon', name: '강원특별자치도', short: '강원', kind: '특별자치도', profile: 'regional-hub', profileNote: '7개 시 + 11개 군',
      sgg: [
        ['chuncheon', '춘천시', 3, null, '남춘천'], ['wonju', '원주시', 4, null, '혁신도시'], ['gangneung', '강릉시', 3, 'tourism', '강릉역 안목'], ['donghae', '동해시', 2, 'tourism', '묵호'],
        ['taebaek', '태백시', 1, 'tourism', ''], ['sokcho', '속초시', 2, 'tourism', ''], ['samcheok', '삼척시', 2, 'tourism', ''], ['hongcheon', '홍천군', 1, 'rural', ''],
        ['hoengseong', '횡성군', 1, 'rural', ''], ['yeongwol', '영월군', 1, 'rural', ''], ['pyeongchang', '평창군', 1, 'tourism', ''], ['jeongseon', '정선군', 1, 'tourism', ''],
        ['cheorwon', '철원군', 1, 'rural', ''], ['hwacheon', '화천군', 1, 'rural', ''], ['yanggu', '양구군', 1, 'rural', ''], ['inje', '인제군', 1, 'rural', ''],
        ['goseong-gangwon', '고성군', 1, 'tourism', ''], ['yangyang', '양양군', 1, 'tourism', '양양공항']
      ]
    },
    {
      code: 'chungbuk', name: '충청북도', short: '충북', kind: '도', profile: 'regional-hub', profileNote: '일반구 4개(청주시) 포함',
      sgg: [
        ['cheongju-sangdang', '청주시 상당구', 3, null, '청주'], ['cheongju-seowon', '청주시 서원구', 3, null, '청주'], ['cheongju-heungdeok', '청주시 흥덕구', 4, 'newtown', '청주'], ['cheongju-cheongwon', '청주시 청원구', 3, 'industrial', '오창'],
        ['chungju', '충주시', 3, null, ''], ['jecheon', '제천시', 2, 'tourism', ''], ['boeun', '보은군', 1, 'rural', ''], ['okcheon', '옥천군', 1, 'rural', ''],
        ['yeongdong', '영동군', 1, 'rural', ''], ['jeungpyeong', '증평군', 1, 'rural', ''], ['jincheon', '진천군', 2, 'industrial', ''], ['goesan', '괴산군', 1, 'rural', ''],
        ['eumseong', '음성군', 2, 'industrial', ''], ['danyang', '단양군', 1, 'tourism', '']
      ]
    },
    {
      code: 'chungnam', name: '충청남도', short: '충남', kind: '도', profile: 'regional-hub', profileNote: '일반구 2개(천안시) 포함',
      sgg: [
        ['cheonan-dongnam', '천안시 동남구', 4, null, '천안'], ['cheonan-seobuk', '천안시 서북구', 5, 'newtown', '불당'], ['gongju', '공주시', 2, null, ''], ['boryeong', '보령시', 2, 'tourism', '대천'],
        ['asan', '아산시', 5, 'industrial', '탕정'], ['seosan', '서산시', 3, 'industrial', ''], ['nonsan', '논산시', 2, 'rural', ''], ['gyeryong', '계룡시', 1, 'newtown', ''],
        ['dangjin', '당진시', 3, 'industrial', ''], ['geumsan', '금산군', 1, 'rural', ''], ['buyeo', '부여군', 1, 'tourism', ''], ['seocheon', '서천군', 1, 'rural', ''],
        ['cheongyang', '청양군', 1, 'rural', ''], ['hongseong', '홍성군', 2, 'rural', '내포'], ['yesan', '예산군', 1, 'rural', ''], ['taean', '태안군', 1, 'tourism', '안면도']
      ]
    },
    {
      code: 'jeonbuk', name: '전북특별자치도', short: '전북', kind: '특별자치도', profile: 'regional-hub', profileNote: '일반구 2개(전주시) 포함',
      sgg: [
        ['jeonju-wansan', '전주시 완산구', 4, null, '전주'], ['jeonju-deokjin', '전주시 덕진구', 4, null, '전주'], ['gunsan', '군산시', 4, 'industrial', ''], ['iksan', '익산시', 4, 'industrial', ''],
        ['jeongeup', '정읍시', 2, 'rural', ''], ['namwon', '남원시', 1, 'tourism', ''], ['gimje', '김제시', 2, 'rural', ''], ['wanju', '완주군', 2, 'industrial', '혁신도시'],
        ['jinan', '진안군', 1, 'rural', ''], ['muju', '무주군', 1, 'tourism', ''], ['jangsu', '장수군', 1, 'rural', ''], ['imsil', '임실군', 1, 'rural', ''],
        ['sunchang', '순창군', 1, 'rural', ''], ['gochang', '고창군', 1, 'rural', ''], ['buan', '부안군', 1, 'tourism', '']
      ]
    },
    {
      code: 'jeonnamgwangju', name: '전남광주통합특별시', short: '전남광주', kind: '통합특별시', profile: 'metro-city', profileNote: '2026-07-01 출범 — 광주 5개 자치구 + 전남 5개 시·17개 군 = 27개 시·군·구',
      sgg: [
        /* 광주 5개 자치구 */
        ['gwangju-dong', '동구', 2, null, '충장로 국립아시아문화전당', '광주'], ['gwangju-seo', '서구', 4, null, '상무지구 치평', '광주'], ['gwangju-nam', '남구', 4, null, '광주', '광주'],
        ['gwangju-buk', '북구', 5, null, '첨단', '광주'], ['gwangju-gwangsan', '광산구', 4, 'newtown', '수완', '광주'],
        /* 전남 5개 시 */
        ['mokpo', '목포시', 4, 'regional-hub', ''], ['yeosu', '여수시', 4, 'industrial', '여수산단'], ['suncheon', '순천시', 4, 'regional-hub', ''], ['naju', '나주시', 2, 'newtown', '빛가람 혁신도시'], ['gwangyang', '광양시', 3, 'industrial', ''],
        /* 전남 17개 군 */
        ['damyang', '담양군', 1, 'rural', ''], ['gokseong', '곡성군', 1, 'rural', ''], ['gurye', '구례군', 1, 'tourism', ''], ['goheung', '고흥군', 1, 'rural', ''],
        ['boseong', '보성군', 1, 'rural', ''], ['hwasun', '화순군', 1, 'rural', ''], ['jangheung', '장흥군', 1, 'rural', ''], ['gangjin', '강진군', 1, 'rural', ''],
        ['haenam', '해남군', 1, 'rural', ''], ['yeongam', '영암군', 1, 'industrial', ''], ['muan', '무안군', 2, null, '통합특별시청'], ['hampyeong', '함평군', 1, 'rural', ''],
        ['yeonggwang', '영광군', 1, 'rural', ''], ['jangseong', '장성군', 1, 'rural', ''], ['wando', '완도군', 1, 'tourism', ''], ['jindo', '진도군', 1, 'rural', ''],
        ['sinan', '신안군', 1, 'tourism', '']
      ]
    },
    {
      code: 'gyeongbuk', name: '경상북도', short: '경북', kind: '도', profile: 'regional-hub', profileNote: '일반구 2개(포항시) 포함 — 포항 남구·북구',
      sgg: [
        ['pohang-nam', '포항시 남구', 4, 'industrial', '제철 영일만 구룡포 호미곶'], ['pohang-buk', '포항시 북구', 4, null, '흥해 장량 두호 죽도 영일대 KTX'], ['gyeongju', '경주시', 4, 'tourism', '보문 황리단길 불국사'], ['gimcheon', '김천시', 2, 'newtown', '혁신도시'],
        ['andong', '안동시', 3, null, '하회'], ['gumi', '구미시', 4, 'industrial', '구미산단'], ['yeongju', '영주시', 2, null, ''], ['yeongcheon', '영천시', 2, 'rural', ''],
        ['sangju', '상주시', 1, 'rural', ''], ['mungyeong', '문경시', 1, 'tourism', ''], ['gyeongsan', '경산시', 4, 'newtown', ''], ['uiseong', '의성군', 1, 'rural', ''],
        ['cheongsong', '청송군', 1, 'tourism', ''], ['yeongyang', '영양군', 1, 'rural', ''], ['yeongdeok', '영덕군', 1, 'tourism', ''], ['cheongdo', '청도군', 1, 'rural', ''],
        ['goryeong', '고령군', 1, 'rural', ''], ['seongju', '성주군', 1, 'rural', ''], ['chilgok', '칠곡군', 2, 'industrial', ''], ['yecheon', '예천군', 1, 'rural', ''],
        ['bonghwa', '봉화군', 1, 'rural', ''], ['uljin', '울진군', 1, 'tourism', ''], ['ulleung', '울릉군', 1, 'tourism', '독도']
      ]
    },
    {
      code: 'gyeongnam', name: '경상남도', short: '경남', kind: '도', profile: 'regional-hub', profileNote: '일반구 5개(창원시) 포함',
      sgg: [
        ['changwon-uichang', '창원시 의창구', 4, 'newtown', ''], ['changwon-seongsan', '창원시 성산구', 4, 'industrial', ''], ['changwon-masanhappo', '창원시 마산합포구', 3, null, ''],
        ['changwon-masanhoewon', '창원시 마산회원구', 3, null, ''], ['changwon-jinhae', '창원시 진해구', 3, null, ''], ['jinju', '진주시', 4, null, '혁신도시'],
        ['tongyeong', '통영시', 2, 'tourism', ''], ['sacheon', '사천시', 2, 'industrial', '항공'], ['gimhae', '김해시', 5, 'newtown', ''], ['miryang', '밀양시', 2, 'rural', ''],
        ['geoje', '거제시', 3, 'industrial', ''], ['yangsan', '양산시', 4, 'newtown', '물금'], ['uiryeong', '의령군', 1, 'rural', ''], ['haman', '함안군', 1, 'industrial', ''],
        ['changnyeong', '창녕군', 1, 'rural', ''], ['goseong-gyeongnam', '고성군', 1, 'rural', ''], ['namhae', '남해군', 1, 'tourism', ''], ['hadong', '하동군', 1, 'rural', ''],
        ['sancheong', '산청군', 1, 'rural', ''], ['hamyang', '함양군', 1, 'rural', ''], ['geochang', '거창군', 1, 'rural', ''], ['hapcheon', '합천군', 1, 'rural', '']
      ]
    },
    {
      code: 'jeju', name: '제주특별자치도', short: '제주', kind: '특별자치도', profile: 'tourism', profileNote: '2개 행정시(제주시·서귀포시)',
      sgg: [
        ['jeju-si', '제주시', 5, null, '공항 애월'], ['seogwipo', '서귀포시', 3, null, '중문']
      ]
    }
  ];

  /* ---------- 결정적 유사난수 ---------- */
  function hashStr(s) {
    var hv = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { hv ^= s.charCodeAt(i); hv = Math.imul(hv, 16777619); }
    return hv >>> 0;
  }
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var POP_BANDS = { 5: [420000, 680000], 4: [240000, 410000], 3: [120000, 235000], 2: [50000, 115000], 1: [8000, 48000] };

  function jit(rnd, base, amp, lo, hi) {
    var v = base + (rnd() * 2 - 1) * amp;
    return Math.max(lo == null ? 0 : lo, Math.min(hi == null ? 100 : hi, Math.round(v)));
  }
  function norm100(obj, keys) {
    var sum = 0;
    keys.forEach(function (k) { sum += obj[k]; });
    if (sum <= 0) return;
    var acc = 0;
    keys.forEach(function (k, i) {
      if (i < keys.length - 1) { obj[k] = Math.round(obj[k] / sum * 100); acc += obj[k]; }
      else obj[k] = Math.max(0, 100 - acc);
    });
  }

  function buildSggObject(sido, t) {
    var suffix = t[0], sggName = t[1], tier = t[2], pKey = t[3] || sido.profile, aliases = t[4] || '', shortPrefix = t[5] || null;
    var id = sido.code + '-' + suffix;
    var def = PROFILE_DEFS[pKey];
    var rnd = mulberry32(hashStr(id + '|' + sggName));
    var isSingle = sggName === sido.name;
    var prefix = shortPrefix || (sido.code === 'jeonnamgwangju' ? '전남' : sido.short);
    var shortName;
    if (isSingle && sido.code === 'sejong') shortName = sido.short;
    else if (isSingle) shortName = sido.short + ' ' + sggName;
    else if (/^.+시 [가-힣]+구$/.test(sggName)) shortName = prefix + ' ' + sggName.replace(/^(.+?)시\s+/, '$1 ');
    else shortName = prefix + ' ' + sggName;
    var region = isSingle ? sido.name : (sido.name + ' ' + sggName);
    var name = isSingle ? sido.name : (shortName + ' (' + sido.name + ')');

    var band = POP_BANDS[tier] || POP_BANDS[1];
    var pop = Math.round((band[0] + (band[1] - band[0]) * rnd()) / 100) * 100;

    var ages = {
      teen: jit(rnd, def.ages.teen, 2, 4, 40), twenties: jit(rnd, def.ages.twenties, 2, 5, 40), thirties: jit(rnd, def.ages.thirties, 2, 5, 40),
      forties: jit(rnd, def.ages.forties, 2, 8, 40), fifties: jit(rnd, def.ages.fifties, 2, 8, 40), sixties: jit(rnd, def.ages.sixties, 2, 6, 55)
    };
    norm100(ages, ['teen', 'twenties', 'thirties', 'forties', 'fifties', 'sixties']);

    var hh = {
      single: jit(rnd, def.households.single, 3, 15, 55), two: jit(rnd, def.households.two, 2, 18, 45),
      family: jit(rnd, def.households.family, 3, 15, 52), large: jit(rnd, def.households.large, 1, 2, 14)
    };
    norm100(hh, ['single', 'two', 'family', 'large']);
    var households = { total: Math.max(500, Math.round(pop * (0.42 + 0.16 * rnd()) / 10) * 10), single: hh.single, two: hh.two, family: hh.family, large: hh.large };

    var tierLift = tier >= 5 ? 3 : (tier === 4 ? 1 : (tier <= 1 ? -3 : 0));
    var axes = {
      demand: jit(rnd, def.axes.demand + tierLift, 5, 30, 96),
      competition: jit(rnd, def.axes.competition, 6, 30, 92),
      school: jit(rnd, def.axes.school, 6, 20, 94),
      stability: jit(rnd, def.axes.stability, 4, 44, 94)
    };

    var life = {};
    PREFERENCES.forEach(function (p) { life[p.key] = jit(rnd, def.life[p.key], 5, 26, 96); });

    var scale = 0.55 + tier * 0.17 + rnd() * 0.25;
    var schools = {
      elem: Math.max(1, Math.round(def.schools.elem * scale)),
      mid: Math.max(1, Math.round(def.schools.mid * scale)),
      high: Math.max(0, Math.round(def.schools.high * scale)),
      academies: Math.max(2, Math.round(def.schools.academies * scale * (0.9 + rnd() * 0.2))),
      libraries: Math.max(1, Math.round(def.schools.libraries * (0.6 + tier * 0.18))),
      kids: Math.max(1, Math.round(def.schools.kids * scale)),
      access: '초등 도보 5~12분 · 통학 여건은 지도·학교알리미로 실측(참고 프로파일)',
      assignment: shortName + ' 일대 학구 — 학교알리미에서 실측(참고 프로파일)',
      score: jit(rnd, def.axes.school, 6, 18, 94)
    };

    var rs = 0.7 + tier * 0.085 + rnd() * 0.14;
    var rent = {
      deposit: Math.max(500, Math.round(def.rent.deposit * rs / 100) * 100),
      monthly: Math.max(40, Math.round(def.rent.monthly * rs / 5) * 5),
      maint: Math.max(8, Math.round(def.rent.maint * rs / 5) * 5),
      note: '유형(' + def.label + ') 참고 프로파일 기준 임대료 — 실거래·공공 실측으로 덮어쓰기 권장'
    };

    var density = {};
    Object.keys(def.density).forEach(function (k) { density[k] = Math.max(1, Math.round(def.density[k] * (0.45 + tier * 0.16) * (0.85 + rnd() * 0.3))); });

    function pick3(arr, shift) {
      return [arr[shift % arr.length], arr[(shift + 1) % arr.length], arr[(shift + 2) % arr.length]];
    }
    var shift = Math.floor(rnd() * 3);
    var strengths = pick3(def.strengths, shift);
    var cautions = pick3(def.cautions, shift);

    return {
      id: id, short: shortName, name: name, region: region, typeKey: pKey, profileKey: pKey, profileLabel: def.label,
      kind: 'sgg', sidoCode: sido.code, sidoName: sido.name, sidoShort: sido.short, sggName: sggName, tier: tier,
      aliases: aliases ? (aliases + ' ' + sido.short + ' ' + sggName) : (sido.short + ' ' + sggName),
      tagline: def.tagline.replace('{n}', shortName),
      pop: pop, ages: ages, households: households, axes: axes, life: life, schools: schools, rent: rent, density: density,
      demandParams: {
        r: Math.round((def.demandParams.r * (0.92 + rnd() * 0.16)) * 100) / 100,
        w: Math.round((def.demandParams.w * (0.92 + rnd() * 0.16)) * 100) / 100,
        f: Math.round((def.demandParams.f * (0.92 + rnd() * 0.16)) * 100) / 100
      },
      strengths: strengths, cautions: cautions
    };
  }

  var SIDO = [];
  var SGG_DISTRICTS = [];
  SIDO_TABLE.forEach(function (s) {
    SIDO.push({
      code: s.code, name: s.name, short: s.short, kind: s.kind, profile: s.profile, profileNote: s.profileNote,
      count: s.sgg.length, sggNames: s.sgg.map(function (t) { return t[1]; })
    });
    s.sgg.forEach(function (t) { SGG_DISTRICTS.push(buildSggObject(s, t)); });
  });

  var DISTRICTS = PRESETS.concat(SGG_DISTRICTS);
  DISTRICTS.forEach(function (d) { d.demand = buildDemand(d.demandParams); delete d.demandParams; });

  var CHECKLIST = [
    { id: 'c01', label: '주차 공간·차량 진입로 확인', hint: '손님·직원 차량 주차 가능 대수, 골목 진입 폭' },
    { id: 'c02', label: '전면 가시성(1층 노출·간판 가능)', hint: '대로변·모서리 여부, 간판 규제와 노출 각도' },
    { id: 'c03', label: '보행 동선·유동 방향 실측', hint: '출근·점심·저녁 시간대 사람이 걷는 쪽' },
    { id: 'c04', label: '경쟁 점포 거리와 업종 구성', hint: '반경 300m 같은 업종 수와 가격대' },
    { id: 'c05', label: '임대 조건(보증금·월세·관리비)', hint: '부가세·공용요금 별도 여부' },
    { id: 'c06', label: '권리금·승계 조건 확인', hint: '시설·바닥·영업권 범위와 회수 가능성' },
    { id: 'c07', label: '용도·영업 허가 가능 여부', hint: '건축물 용도, 위생·식품·학원 인허가' },
    { id: 'c08', label: '급배수·전기·환기 용량', hint: '업종별 필요 용량과 증설 가능성' },
    { id: 'c09', label: '층·계단·엘리베이터 동선', hint: '2층 이상 시 고객 접근성과 화물 동선' },
    { id: 'c10', label: '소음·냄새·민원 소지', hint: '주변 주거·학원·병원 민원 가능성' },
    { id: 'c11', label: '계약서 특약(원상복구·갱신·해지)', hint: '권리금 회수·갱신 거절 사유 조항' },
    { id: 'c12', label: '소방·위생·안전 시설 점검', hint: '스프링클러·비상구·가스 차단기' },
    { id: 'c13', label: '배달·하차 구역 확인', hint: '배달 앱 픽업 동선과 오토바이 주차' },
    { id: 'c14', label: '주변 공사·개발·철거 계획', hint: '지자체 고시·재개발·도로 공사 일정' },
    { id: 'c15', label: '현장 시간대별 방문 메모', hint: '오전·점심·저녁 유동 체감 기록' }
  ];

  var PORTALS = [
    { id: 'sbiz', name: '소상공인365', url: 'https://bigdata.sbiz.or.kr/', icon: 'ico-store', desc: '상권 정보·업소 현황·매출 추정 등 소상공인 지원 통합 데이터 포털', use: '업종·권역 점포 수와 매출 추정 확인' },
    { id: 'golmok', name: '서울시 우리마을가게 상권분석', url: 'https://golmok.seoul.go.kr/', icon: 'ico-pin', desc: '서울 골목상권·발달상권 분석 서비스', use: '서울 권역 상권 지표·매출·유동인구 확인' },
    { id: 'kosis', name: 'KOSIS 국가통계포털', url: 'https://kosis.kr/', icon: 'ico-chart', desc: '인구·가구·사업체 등 국가 공식 통계 포털', use: '권역 인구·가구·사업체 공식 통계 확인' },
    { id: 'sgis', name: '통계지리정보서비스(SGIS)', url: 'https://sgis.kostat.go.kr/', icon: 'ico-globe', desc: '인구·주택·사업체 통계를 지도로 보는 국가 통계 지도 서비스', use: '권역 경계·인구·사업체 분포 지도 확인' },
    { id: 'school', name: '학교알리미', url: 'https://www.schoolinfo.go.kr/', icon: 'ico-school', desc: '학교 학급·학생·학구 정보 공시 포털', use: '초·중·고 학구·학급·학생 수 확인' },
    { id: 'data', name: '공공데이터포털', url: 'https://www.data.go.kr/', icon: 'ico-upload', desc: '공공기관 CSV·JSON 원천 데이터 다운로드', use: 'CSV·JSON 내려받아 08 로컬 분석·실측치 덮어쓰기에 불러오기' }
  ];

  var COMPARE_TABLE = {
    cols: ['비교 항목', '상권해독 (TradeDecode)', '공공 포털 개별 조회', '일반 민간 지도형 앱', '일반 유료 구독형 분석 툴'],
    rows: [
      ['이용료', '무료 (0원)', '대부분 무료 · 일부 회원가입', '무료 ~ 부분 유료', '월 구독료 별도 (플랜별 상이)'],
      ['데이터 출처', '특화 프리셋 12곳(구조화 예시) + 전국 256개 시·군·구(유형별 참고 시뮬레이션 프로파일) + 사용자 실측치 덮어쓰기·공공 CSV/JSON', '기관 공식 통계 (포털별 상이)', '자체 추정 · 지도 · 리뷰 데이터', '자체 수집 · 제휴 데이터'],
      ['지역 범위', '전국 17개 시·도 전 지역 — 2026-07-01 기준 16개 시·도·256개 시·군·구(일반구 39개 포함) + 특화 프리셋 12곳 + 자유 읍·면·동 추가', '포털별 범위 상이', '전국 지도 기반', '서비스별 상이'],
      ['실시간 공공 API', '미연동 (정적 웹앱) — 실측 CSV/JSON 업로드로 덮어쓰기', '포털에서 직접 조회', '서비스 정책에 따라 상이', '서비스 정책에 따라 상이'],
      ['핵심 강점', '산식 공개 입지 지수 · 전국 2단 선택기·초성 검색 · 10항목 가중치 · 손익분기 · 3곳 비교 · A4 리포트 · CSV 로컬 분석', '공식 원천 통계 확인', '지도 탐색 · 주변 검색 편의', '심층 리포트 · 상권 데이터'],
      ['한계', '참고 프로파일 수치는 시뮬레이션, 계약 전 공식 포털 실측·덮어쓰기 필요', '지표가 포털마다 분산, 손익·비교 기능 없음', '산식·원천 비공개인 경우 많음', '비용 발생, 가입·계약 필요'],
      ['개인정보', '서버 전송 없음 (브라우저에만 저장)', '각 포털 약관 적용', '서비스 약관 적용', '서비스 약관 적용']
    ]
  };

  /* 원클릭 체험용 샘플 CSV — 예시 데이터 */
  var SAMPLE_CSV = [
    '권역,업종,월매출(만원),유동인구(명),임대료(만원),점포수',
    '포항 흥해읍,카페,1820,42100,130,14',
    '포항 흥해읍,한식,2140,42100,130,16',
    '포항 흥해읍,치킨,960,42100,130,7',
    '포항 장량동,카페,2760,68400,210,22',
    '포항 장량동,한식,3120,68400,210,24',
    '포항 장량동,학원,2450,68400,210,18',
    '포항 두호동,카페,1680,39800,150,16',
    '포항 두호동,한식,1980,39800,150,15',
    '포항 두호동,미용실,1140,39800,150,9',
    '경주 보문관광단지,카페,1520,51200,260,11',
    '경주 보문관광단지,숙박,3480,51200,260,9',
    '경주 황남동,카페,1960,47600,280,17',
    '경주 황남동,한식,2240,47600,280,14',
    '서울 연남동,카페,3240,118000,320,26',
    '서울 연남동,한식,2860,118000,320,22',
    '서울 성수1가,카페,3380,124000,360,24',
    '서울 성수1가,미용실,1820,124000,360,11',
    '서울 역삼동,한식,3640,142000,480,28',
    '서울 역삼동,카페,3120,142000,480,25',
    '부산 해운대 우동,카페,2940,108000,300,21',
    '부산 해운대 우동,한식,3320,108000,300,23',
    '대구 범어동,학원,3160,84200,280,19',
    '대구 범어동,카페,2480,84200,280,18',
    '인천 송도,카페,2320,72400,230,17',
    '인천 송도,한식,2640,72400,230,16',
    '세종 도담동,학원,2380,61200,180,14',
    '세종 도담동,한식,2060,61200,180,15'
  ].join('\n');

  /* 실측치 덮어쓰기 템플릿 — 열 이름을 그대로 두고 값만 채워 업로드하면 됩니다 (빈 칸은 유지) */
  var OVERRIDE_HEADERS = [
    '권역ID', '권역명', '배후인구', '총가구', '1인가구비율', '2인가구비율', '3~4인가구비율', '5인이상가구비율',
    '10대비율', '20대비율', '30대비율', '40대비율', '50대비율', '60대이상비율',
    '배후수요', '경쟁여유', '학군점수', '안정성',
    '초등학교수', '중학교수', '고등학교수', '학원수', '도서관수', '키즈돌봄수',
    '교통점수', '주차점수', '의료점수', '마트점수', '공원점수', '문화점수', '치안점수', '학원점수', '직장점수', '경관점수',
    '보증금만원', '월세만원', '관리비만원', '출처'
  ];
  var OVERRIDE_TEMPLATE_CSV = [
    OVERRIDE_HEADERS.join(','),
    'gyeongbuk-pohang-buk,포항시 북구,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,여기에 공공데이터 실측값 입력'
  ].join('\n');
  var OVERRIDE_TEMPLATE_JSON = JSON.stringify([
    {
      '권역ID': 'gyeongbuk-pohang-buk', '권역명': '포항시 북구',
      '배후인구': null, '총가구': null, '학군점수': null, '보증금만원': null, '월세만원': null, '관리비만원': null,
      '교통점수': null, '주차점수': null, '출처': '공공데이터 실측값 입력'
    }
  ], null, 2);

  function profileDefaults(profileKey) {
    var def = PROFILE_DEFS[profileKey] || PROFILE_DEFS['regional-hub'];
    return JSON.parse(JSON.stringify({
      ages: def.ages, households: def.households, axes: def.axes, life: def.life, schools: def.schools, rent: def.rent, density: def.density, demandParams: def.demandParams
    }));
  }

  var ADMIN_NOTES = [
    '2026-07-01 전남광주통합특별시 출범: 전남 22개 시·군 + 광주 5개 자치구 = 27개 시·군·구(명칭·구역 유지), 시·도는 16개 체계가 됨',
    '2026-07-01 인천 2군 9구 개편: 중구 내륙+동구→제물포구, 중구 영종도→영종구, 서구→서해구·검단구로 분구',
    '2026-02-01 화성시 일반구 4개 신설: 만세구·효행구·병점구·동탄구 (경기 일반구 24개)',
    '2023-07-01 대구광역시 군위군 편입 · 강원특별자치도(2023-06-11)·전북특별자치도(2024-01-18) 명칭',
    '기초자치단체 227곳(시 75·군 82·자치구 70) + 세종 1 + 제주 행정시 2 = 230개 기초 단위를 모두 포괄하고, 일반구가 있는 13개 시는 일반구 39개로 나누어 총 256개 시·군·구로 수록'
  ];

  window.TD_DATA = {
    version: '2.0.0',
    updated: '2026-12-21',
    adminBaseline: '2026-07-01',
    brand: {
      ko: '상권해독', en: 'TradeDecode', full: '상권해독 (TradeDecode)',
      badge: 'v2.0 · 전국 17개 시·도',
      badgeNote: '2026-07-01 행정구역 기준 · 현재 16개 시·도 · 시·군·구 256곳 · 특화 프리셋 12곳',
      cacheName: 'tradedecode-shell-v2.0.0'
    },
    notice: '전국 시·군·구 내장 수치는 유형별(수도권 핵심/광역시 도심/신도시/지방 거점/관광/산업/농어촌·군)로 자체 구성한 "구조화 참고 시뮬레이션 프로파일"이며 실제 공식 통계가 아닙니다. 특화 프리셋 12곳도 구조화 예시·참고 모델입니다. 직접 입력·CSV/JSON 업로드로 덮어쓴 값만 사용자 실측치로 표시됩니다. 계약·출점 전 공식 공공 포털에서 최종 실측하세요.',
    ADMIN_NOTES: ADMIN_NOTES,
    PROFILE_KEYS: PROFILE_KEYS,
    PROFILE_DEFS: PROFILE_DEFS,
    POP_BANDS: POP_BANDS,
    SIDO: SIDO,
    SGG_COUNT: SGG_DISTRICTS.length,
    PRESET_COUNT: PRESETS.length,
    PRESET_IDS: PRESETS.map(function (d) { return d.id; }),
    HOURS: HOURS,
    buildDemand: buildDemand,
    profileDefaults: profileDefaults,
    PREFERENCES: PREFERENCES,
    CUSTOMER_TYPES: CUSTOMER_TYPES,
    BUSINESS_TYPES: BUSINESS_TYPES,
    TYPE_META: TYPE_META,
    DISTRICTS: DISTRICTS,
    CHECKLIST: CHECKLIST,
    PORTALS: PORTALS,
    COMPARE_TABLE: COMPARE_TABLE,
    SAMPLE_CSV: SAMPLE_CSV,
    OVERRIDE_HEADERS: OVERRIDE_HEADERS,
    OVERRIDE_TEMPLATE_CSV: OVERRIDE_TEMPLATE_CSV,
    OVERRIDE_TEMPLATE_JSON: OVERRIDE_TEMPLATE_JSON
  };
})();
