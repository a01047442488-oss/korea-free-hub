/* 상권해독 (TradeDecode) v1.0 — 구조화 예시·참고 시뮬레이션 데이터
 * 모든 권역 수치는 공개 통계의 구조를 참고해 자체 구성한 "예시 모델"이며 실제 공식 통계가 아닙니다.
 * 실제 계약·출점 전에는 반드시 소상공인365·서울시 상권분석·KOSIS·SGIS·학교알리미·공공데이터포털에서 실측하세요.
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
    bowl: { label: '항아리형 (골목·동네 상권)', icon: 'ico-bowl', color: 'amber' },
    station: { label: '역세권형 (환승·유동 상권)', icon: 'ico-train', color: 'sky' },
    tour: { label: '관광형 (체험·방문 상권)', icon: 'ico-camera', color: 'coral' },
    residential: { label: '주거형 (배후 가구 상권)', icon: 'ico-home', color: 'emerald' },
    office: { label: '오피스형 (직장·업무 상권)', icon: 'ico-office', color: 'violet' }
  };

  /* 12개 대표 권역 — 구조화 예시·참고 시뮬레이션 모델 */
  var DISTRICTS = [
    {
      id: 'heunghae', short: '포항 흥해읍', name: '포항 흥해읍 (이인리·KTX권)', region: '경북 포항시 북구 흥해읍', typeKey: 'bowl',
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

  DISTRICTS.forEach(function (d) {
    d.demand = buildDemand(d.demandParams);
    delete d.demandParams;
  });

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
    { id: 'data', name: '공공데이터포털', url: 'https://www.data.go.kr/', icon: 'ico-upload', desc: '공공기관 CSV·JSON 원천 데이터 다운로드', use: 'CSV·JSON 내려받아 08 로컬 분석기에 불러오기' }
  ];

  var COMPARE_TABLE = {
    cols: ['비교 항목', '상권해독 (TradeDecode)', '공공 포털 개별 조회', '일반 민간 지도형 앱', '일반 유료 구독형 분석 툴'],
    rows: [
      ['이용료', '무료 (0원)', '대부분 무료 · 일부 회원가입', '무료 ~ 부분 유료', '월 구독료 별도 (플랜별 상이)'],
      ['데이터 출처', '내장 구조화 예시 모델 + 내려받은 공공 CSV/JSON', '기관 공식 통계 (포털별 상이)', '자체 추정 · 지도 · 리뷰 데이터', '자체 수집 · 제휴 데이터'],
      ['실시간 공공 API', '미연동 (정적 웹앱)', '포털에서 직접 조회', '서비스 정책에 따라 상이', '서비스 정책에 따라 상이'],
      ['핵심 강점', '입지 지수 산식 공개 · 10항목 가중치 조정 · 손익분기 · 3곳 비교 · A4 리포트 · CSV 로컬 분석', '공식 원천 통계 확인', '지도 탐색 · 주변 검색 편의', '심층 리포트 · 상권 데이터'],
      ['한계', '예시 모델 수치는 참고용, 계약 전 공식 포털 실측 필요', '지표가 포털마다 분산, 손익·비교 기능 없음', '산식·원천 비공개인 경우 많음', '비용 발생, 가입·계약 필요'],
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

  window.TD_DATA = {
    version: '1.0.0',
    updated: '2026-12-21',
    brand: { ko: '상권해독', en: 'TradeDecode', full: '상권해독 (TradeDecode)', cacheName: 'tradedecode-shell-v1.0.0' },
    notice: '내장 권역 수치는 공개 통계 구조를 참고해 자체 구성한 "구조화 예시·참고 시뮬레이션 모델"이며 실제 공식 통계가 아닙니다. 계약·출점 전 공식 공공 포털에서 최종 실측하세요.',
    HOURS: HOURS,
    PREFERENCES: PREFERENCES,
    CUSTOMER_TYPES: CUSTOMER_TYPES,
    BUSINESS_TYPES: BUSINESS_TYPES,
    TYPE_META: TYPE_META,
    DISTRICTS: DISTRICTS,
    CHECKLIST: CHECKLIST,
    PORTALS: PORTALS,
    COMPARE_TABLE: COMPARE_TABLE,
    SAMPLE_CSV: SAMPLE_CSV
  };
})();
