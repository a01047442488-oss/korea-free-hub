/* ============================================================
 * 경매 환골탈태 (Auction Rebirth) v1.0 — app.js
 * 순수 클라이언트 계산 · 외부 요청 0건 · localStorage 저장
 * 모든 수치는 참고 예시/사용자 입력 기반 시뮬레이션입니다.
 * ============================================================ */
'use strict';

(function () {
  var STORAGE_KEY = 'auctionRebirth.v1';
  var SW_CACHE = 'auction-rebirth-shell-v1.0.0';
  var state = null;
  var toastTimer = null;

  /* ============================================================
   * 1. 유틸
   * ============================================================ */
  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function clamp(v, a, b) { v = n(v); return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(n(v) * 10) / 10; }
  function deepClone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function fmtNum(v) { return Math.round(n(v)).toLocaleString('ko-KR'); }
  function fmtMoney(v) {
    v = n(v); var s = v < 0 ? '-' : '', a = Math.abs(v);
    if (a >= 10000) return s + (a / 10000).toFixed(2) + '억원';
    return s + fmtNum(Math.round(a)) + '만원';
  }
  function fmtMoneySigned(v) { v = n(v); return (v > 0 ? '+' : '') + fmtMoney(v); }
  function fmtExact(v) {
    v = n(v); var s = v < 0 ? '-' : '', a = Math.round(Math.abs(v));
    if (a >= 10000) { var eok = Math.floor(a / 10000), man = a % 10000; return s + fmtNum(eok) + '억' + (man ? ' ' + fmtNum(man) + '만원' : '원'); }
    return s + fmtNum(a) + '만원';
  }
  function fmtPct(v, d) {
    v = n(v); if (!isFinite(v)) return '—';
    if (d === undefined) d = 1;
    return v.toFixed(d) + '%';
  }
  function fmtSigned(v) { v = n(v); return (v > 0 ? '+' : '') + fmtNum(Math.round(v)); }
  function fmtSignedPct(v, d) { v = n(v); return (v > 0 ? '+' : '') + fmtPct(v, d); }
  function fmtDscr(v) { v = n(v); if (v >= 50) return '∞'; return v.toFixed(2); }
  function icon(id, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 48 48" aria-hidden="true"><use href="#' + id + '"></use></svg>'; }
  function todayStr() {
    var d = new Date();
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function annuity(P, annualRatePct, months) {
    P = n(P); months = Math.max(1, Math.round(n(months)));
    var r = n(annualRatePct) / 100 / 12;
    if (P <= 0) return 0;
    if (r <= 0) return P / months;
    return P * r / (1 - Math.pow(1 + r, -months));
  }

  /* ============================================================
   * 2. 데이터 — 환골탈태 분석 예시 5선 (공개 기준 · 시뮬레이션)
   * ============================================================ */
  function deal(over) {
    var base = {
      name: '노후 근생 꼬마빌딩', appraisal: 240000, bidRate: 42, failCount: 3, rightsCost: 2200,
      acqTaxRate: 4.6, legalCost: 800, brokerRate: 0.9, area: 280, capexPerPyeong: 130,
      permitCost: 3200, contingencyRate: 8, constructionMonths: 7, acqLtv: 75, acqRate: 4.8,
      acqTerm: 240, facLtv: 60, facRate: 5.2, facTerm: 120, monthlyRent: 1320, vacancyRate: 8,
      opexRate: 15, capRate: 6.3, refiLtv: 70, refiRate: 4.5
    };
    for (var k in over) if (Object.prototype.hasOwnProperty.call(over, k)) base[k] = over[k];
    return base;
  }

  var CASES = [
    {
      id: 'c1', no: 1, tint: 'em', icon: 'ic-building', badge: '근생 꼬마빌딩',
      title: '노후 근생 꼬마빌딩 → 1층 카페·무인매장 + 상층 공유오피스·스튜디오',
      tagline: '3회 유찰 2종근생 4층 · 감정가 24.0억 → 낙찰 10.08억(42%) → 월 1,320만·예상 매각가 19.7억',
      meta: [
        { k: '지역', v: '지방 중소도시 상업지역 인접 (예시)' },
        { k: '규모', v: '연면적 280평 · 대지 165평 · 지하1·지상4층' },
        { k: '현황', v: '2종근생 노후 근린생활시설' },
        { k: '전략', v: '용도 정비 + 전면 리모델링 + 층별 임대 믹스' }
      ],
      reasons: [
        '3회 유찰로 최저가가 감정가의 42%까지 내려와, 낙찰가(10.08억)가 주변 토지·건물 원가의 60% 수준으로 추정되는 구간입니다.',
        '1층은 유동인구를 흡수하는 카페·무인매장, 상층은 공유오피스·스튜디오로 층별 수요를 분산해 공실 충격을 완화합니다.',
        '2종근생 내 근린생활시설 세부 용도 정비와 소방·주차·전기 증설을 공사 전에 선제 검토해 인허가 리스크를 줄입니다.',
        '경락잔금대출 75% + 시설자금 60% 조합으로 자기자본 5.56억만 투입하고, 준공 후 재감정 재대출(70%)로 투하자본의 약 69%를 회수하는 BRRRR 구조입니다.',
        '목표 Cap Rate 6.3% 기준 예상 매각가 19.66억 − 총사업비 15.49억 = 세전 시세차익 약 3.79억.',
        '공개 기준 분석 예시이며 실제 물건·주소·임대차와 무관합니다. 수익을 보장하지 않습니다.'
      ],
      timeline: [
        { when: 'D-30 ~ D-1', phase: '입찰 준비', what: '권리분석(인수 권리·유치권·법정지상권)·임차인 현황·토지이음·건축물대장 확인, 3회 유찰 최저가 42% 기준 입찰가 산정' },
        { when: 'D+0 ~ D+60', phase: '낙찰·잔금', what: '매각허가결정·대금납부, 경락잔금대출 75%(7.56억) 실행, 취득세 신고' },
        { when: 'D+60 ~ D+120', phase: '명도·인도', what: '점유자 협의 명도(권리·명도비 2,200만 포함), 소유권 이전 등기' },
        { when: 'D+90 ~ D+180', phase: '설계·인허가', what: '근린생활시설 세부 용도 정비, 소방·주차·전기 증설 설계·허가, 시설자금대출 60%(2.38억) 실행' },
        { when: 'D+150 ~ D+360', phase: '리모델링 7개월', what: '1층 카페·무인매장 80평, 상층 공유오피스·스튜디오 160평, 공용부 마감(공사비 3.64억 + 예비비 3,168만)' },
        { when: 'D+360 ~ D+450', phase: '준공·임대·재조달', what: '준공·사용승인, 5개 호실 임대차(월세 1,320만), 재감정 후 재대출 70% 검토' }
      ],
      capex: {
        reno: [
          { item: '1층 카페·무인매장 인테리어', spec: '80평 × 240만원/평', amount: 19200 },
          { item: '상층 공유오피스·스튜디오 칸막이·마감', spec: '160평 × 90만원/평', amount: 14400 },
          { item: '공용부·화장실·냉난방·조명·간판', spec: '40평 × 70만원/평', amount: 2800 }
        ],
        permit: [
          { item: '용도 정비·건축 인허가·설계', spec: '근린생활시설 세부 용도, 주차·소방 검토', amount: 2100 },
          { item: '전기·소방 증설 설계·감리', spec: '수전 증설·방화구획·감지기', amount: 1100 }
        ]
      },
      rentRoll: [
        { unit: '1층 A', use: '카페', area: 45, deposit: 3000, rent: 280 },
        { unit: '1층 B', use: '무인매장', area: 35, deposit: 2000, rent: 220 },
        { unit: '2층', use: '공유오피스', area: 55, deposit: 1800, rent: 250 },
        { unit: '3층', use: '스튜디오 A·B', area: 70, deposit: 1800, rent: 285 },
        { unit: '4층', use: '스튜디오·소형사무실', area: 75, deposit: 1800, rent: 285 }
      ],
      rentNote: '보증금 합계 1억 400만원 · 월세 합계 1,320만원 (임대면적 280평, 평균 약 4.7만원/평·월). 공실률 8%·운영비율 15% 가정.',
      benchmark: ['BRRRR', 'Adaptive Reuse', '70% ARV 룰', '층별 MD 믹스', '한국형 ② 공실 상가·근생 리포지셔닝'],
      risk: [
        '근린생활시설 세부 업종·부설주차 기준은 지자체 조례에 따라 달라짐 — 관할 지자체 사전 상담 필수',
        '1층 상업 임대는 경기·유동인구에 민감 — 스트레스 테스트에서 공실 +15%p 확인',
        '공사비 15% 오버런 시 매각차익이 크게 줄어듦 — 예비비 8% 이상 유지 권장',
        '노후 건물 내진·급배수 상태에 따라 추가 공사비가 발생할 수 있음'
      ],
      state: deal({
        name: '노후 근생 꼬마빌딩 → 카페·무인매장 + 공유오피스·스튜디오',
        appraisal: 240000, bidRate: 42, failCount: 3, rightsCost: 2200, acqTaxRate: 4.6, legalCost: 800, brokerRate: 0.9,
        area: 280, capexPerPyeong: 130, permitCost: 3200, contingencyRate: 8, constructionMonths: 7,
        acqLtv: 75, acqRate: 4.8, acqTerm: 240, facLtv: 60, facRate: 5.2, facTerm: 120,
        monthlyRent: 1320, vacancyRate: 8, opexRate: 15, capRate: 6.3, refiLtv: 70, refiRate: 4.5
      })
    },
    {
      id: 'c2', no: 2, tint: 'coral', icon: 'ic-house', badge: '다가구·단독주택',
      title: '유찰 다가구·단독주택 → 소형 리빙·스테이(감성 숙박) 용도변경 검토',
      tagline: '2회 유찰 다가구 180평 · 감정가 9.6억 → 낙찰 4.90억(51%) → 스테이 7실 + 로컬 카페 위탁, 월 환산 1,180만',
      meta: [
        { k: '지역', v: '지방 중소도시 주거지·관광지 인접 (예시)' },
        { k: '규모', v: '연면적 180평 · 대지 95평 · 지상3층 다가구' },
        { k: '현황', v: '노후 다가구주택 6가구 + 주인세대' },
        { k: '전략', v: '숙박 전환 검토 + 객실 리모델링 + 외관 리브랜딩' }
      ],
      reasons: [
        '2회 유찰로 감정가의 51%(4.90억) 낙찰 — 대지 95평 기준 토지 가치만으로도 원가 방어가 가능한 구간으로 가정합니다.',
        '단독·다가구를 소형 스테이 7실로 재편해 객단가·가동률을 관리하고, 1층은 로컬 카페·소품숍 위탁 임대로 고정 수입을 확보합니다.',
        '숙박시설·생활숙박시설 전환과 숙박업 신고는 소방·정화조·주차 요건 검토가 핵심 — 인허가 상담을 타임라인에 먼저 배치합니다.',
        '월 환산 수익 1,180만, 운영비율 38%로 보수적으로 잡아도 DSCR 1.56·연환산 ROE 8.8%로 방어력이 있는 구조입니다.',
        '목표 Cap Rate 6.5% 기준 예상 매각가 12.16억 − 총사업비 8.62억 = 세전 시세차익 약 3.31억, 재대출 시 투하자본 대부분을 회수하는 예시입니다.',
        '공개 기준 분석 예시이며 실제 숙박 수요·지자체 규제·플랫폼 수수료에 따라 수익성이 크게 달라질 수 있습니다.'
      ],
      timeline: [
        { when: 'D-30 ~ D-1', phase: '입찰 준비', what: '등기·임차인 6가구 대항력·보증금 현황·현황조사서, 토지이음 용도지역과 건축물대장 확인' },
        { when: 'D+0 ~ D+60', phase: '낙찰·잔금', what: '2회 유찰 51% 낙찰(4.90억), 경락잔금대출 75%(3.67억) 실행, 취득세 신고' },
        { when: 'D+60 ~ D+130', phase: '명도·인도', what: '임차인 보증금 승계·협의 퇴거 명도(권리·명도비 1,500만), 소유권 이전' },
        { when: 'D+90 ~ D+190', phase: '설계·인허가', what: '숙박시설/생활숙박시설 전환 검토, 숙박업 신고·소방·정화조·주차 협의, 시설자금 60% 실행' },
        { when: 'D+150 ~ D+330', phase: '리모델링 6개월', what: '객실 7실(욕실·방음·냉난방) + 공용 라운지·외관·조경, 소방·정화조 증설' },
        { when: 'D+330 ~ D+420', phase: '준공·운영', what: '사용승인·영업신고, 스테이 운영 개시 및 1층 카페 위탁 임대차, 재감정 재대출 검토' }
      ],
      capex: {
        reno: [
          { item: '객실 7실 리모델링', spec: '7실 × 2,400만원 (욕실·방음·냉난방·가구)', amount: 16800 },
          { item: '공용 주방·라운지·리셉션·외관·조경', spec: '외부 리브랜딩·간판 포함', amount: 5600 },
          { item: '소방·정화조·급배수·전기 증설', spec: '숙박 전환 필수 설비', amount: 2800 }
        ],
        permit: [
          { item: '용도변경·숙박업 신고·건축·소방 설계', spec: '숙박시설 전환 검토·소방 완공검사 대비', amount: 2300 },
          { item: '지자체 인허가·법무·감정 검토', spec: '사전 상담·입지 규제 확인', amount: 1200 }
        ]
      },
      rentRoll: [
        { unit: '스테이 객실 7실', use: '감성 숙박(월 환산 매출)', area: 70, deposit: 0, rent: 1050 },
        { unit: '1층 카페·소품숍', use: '로컬 카페 위탁 임대', area: 40, deposit: 1000, rent: 130 }
      ],
      rentNote: '객실은 임대가 아닌 운영 매출의 월 환산치(7실 × 가동률 60% × 1박 9~12만원 가정). 운영비율 38%로 숙박 운영 인건비·플랫폼 수수료·청소·공과금을 반영. 보증금 합계 1,000만원.',
      benchmark: ['収益改善リノベーション', '空き家再生', 'Adaptive Reuse', '한국형 ① 낙후 숙박 → 스테이·레지던스', '한국형 ③ 다가구·단독 리브랜딩'],
      risk: [
        '숙박업·생활숙박시설 인허가는 지자체·소방·위생 기준에 따라 허용 여부가 갈림 — 사전 상담 없이 계약 금지',
        '객실 가동률·객단가 변동이 큼 — 매출·공실 스트레스 별도 검토 필요',
        '소음·주차 민원으로 인한 분쟁 리스크',
        '소방 기준 미충족 시 영업·운영이 불가능할 수 있음'
      ],
      state: deal({
        name: '유찰 다가구·단독주택 → 소형 리빙·스테이',
        appraisal: 96000, bidRate: 51, failCount: 2, rightsCost: 1500, acqTaxRate: 4.6, legalCost: 700, brokerRate: 0.9,
        area: 180, capexPerPyeong: 140, permitCost: 3500, contingencyRate: 8, constructionMonths: 6,
        acqLtv: 75, acqRate: 4.8, acqTerm: 240, facLtv: 60, facRate: 5.2, facTerm: 120,
        monthlyRent: 1180, vacancyRate: 10, opexRate: 38, capRate: 6.5, refiLtv: 70, refiRate: 4.5
      })
    },
    {
      id: 'c3', no: 3, tint: 'sky', icon: 'ic-factory', badge: '공장·창고',
      title: '외곽 소형 공장·창고 → 도심형 미니창고 + 지붕 태양광 결합',
      tagline: '3회 유찰 공장·창고 280평 · 감정가 13.2억 → 낙찰 5.41억(41%) → 미니창고 58칸 + 태양광 60kW, 월 880만',
      meta: [
        { k: '지역', v: '지방 중소도시 외곽 산업·물류 인접 (예시)' },
        { k: '규모', v: '연면적 280평 · 대지 350평 · 지상1층 고천장' },
        { k: '현황', v: '노후 소형 공장·창고' },
        { k: '전략', v: '창고시설 용도 정비 + 미니창고 분할 + 지붕 태양광' }
      ],
      reasons: [
        '3회 유찰로 감정가의 41%(5.41억) 낙찰 — 대지 350평 포함 원가가 주변 산업용지 시세 대비 낮게 형성되는 구간으로 가정합니다.',
        '고천장·차량 접근성을 살려 220평을 미니창고 58칸으로 분할, 소액 다수 임차인으로 공실 충격을 분산합니다.',
        '유휴 지붕에 태양광 60kW를 결합해 임대 외 부수입(월 환산 90만)을 더하고, 에너지·리모델링 지원 연계 여지를 남깁니다.',
        '시설자금 60%·경락잔금대출 75% 조합으로 자기자본 3.26억 투입, DSCR 1.55·연환산 ROE 8.9%.',
        '목표 Cap Rate 6.5% 기준 예상 매각가 12.56억 − 총사업비 8.95억 = 세전 시세차익 약 3.36억.',
        '공장→창고시설 용도·전기 계통연계·소방을 사전 점검해야 하며, 태양광 발전수익은 일조·계통 상황에 따라 달라집니다.'
      ],
      timeline: [
        { when: 'D-30 ~ D-1', phase: '입찰 준비', what: '토지이음 용도지역·공장·창고 현황·위반건축물·전기 인입 용량·도로 접면 확인' },
        { when: 'D+0 ~ D+60', phase: '낙찰·잔금', what: '3회 유찰 41% 낙찰(5.41억), 경락잔금대출 75%(4.06억) 실행, 취득세 신고' },
        { when: 'D+60 ~ D+100', phase: '명도·인도', what: '점유·장비 반출 확인, 명도 협의(권리·명도비 1,200만), 소유권 이전' },
        { when: 'D+80 ~ D+160', phase: '설계·인허가', what: '창고시설 용도 정비·개발행위 확인, 전기 계통연계·소방 설계, 시설자금 60% 실행' },
        { when: 'D+130 ~ D+290', phase: '리모델링 5개월', what: '미니창고 220평 칸막이·보안·제습·IoT, 지붕 태양광 60kW·인버터·구조 보강, 하역장 포장' },
        { when: 'D+290 ~ D+380', phase: '임대·재조달', what: '미니창고 58칸 임대·태양광 발전 개시, 재감정 재대출 또는 매각 검토' }
      ],
      capex: {
        reno: [
          { item: '미니창고 칸막이·보안·제습·IoT 출입', spec: '220평 × 70만원/평 (58칸)', amount: 15400 },
          { item: '지붕 태양광 60kW·인버터·구조 보강', spec: '모듈·구조물·계통연계 포함', amount: 6300 },
          { item: '화물 리프트·하역장 포장·배수', spec: '하역 동선·경사로 보강', amount: 3500 }
        ],
        permit: [
          { item: '창고시설 용도 정비·전기 계통연계·개발행위 설계', spec: '공장→창고시설, 계통연계 신청 포함', amount: 1200 },
          { item: '소방·감리·등기 부대', spec: '소방시설·정기점검 대응', amount: 800 }
        ]
      },
      rentRoll: [
        { unit: '미니창고 A~C동', use: '미니창고 58칸', area: 220, deposit: 1200, rent: 640 },
        { unit: '지붕 태양광 60kW', use: '발전수익(월 환산)', area: 0, deposit: 0, rent: 90 },
        { unit: '하역장·부대부지', use: '부지 임대', area: 130, deposit: 500, rent: 150 }
      ],
      rentNote: '보증금 합계 1,700만원 · 월 880만원. 태양광 발전수익은 일조·SMP·계통연계 조건에 따른 가정치(월 90만원)이며 실제와 달라질 수 있음. 공실률 8%·운영비율 16% 가정.',
      benchmark: ['Green Retrofit', 'Adaptive Reuse', '한국형 ④ 공장·창고 → 미니창고·물류·태양광', 'BRRRR'],
      risk: [
        '공장→창고시설 용도·개발행위 허가 가능 여부는 지자체 확인 필요',
        '태양광 계통연계 용량·인허가 지연 가능',
        '화재·보안 사고 시 운영 리스크 — 보험·CCTV 필수',
        '외곽 입지 특성상 임차 수요 변동 가능'
      ],
      state: deal({
        name: '외곽 공장·창고 → 도심형 미니창고 + 태양광',
        appraisal: 132000, bidRate: 41, failCount: 3, rightsCost: 1200, acqTaxRate: 4.6, legalCost: 700, brokerRate: 0.9,
        area: 280, capexPerPyeong: 90, permitCost: 2000, contingencyRate: 8, constructionMonths: 5,
        acqLtv: 75, acqRate: 4.8, acqTerm: 240, facLtv: 60, facRate: 5.2, facTerm: 120,
        monthlyRent: 880, vacancyRate: 8, opexRate: 16, capRate: 6.5, refiLtv: 70, refiRate: 4.5
      })
    },
    {
      id: 'c4', no: 4, tint: 'amber', icon: 'ic-store', badge: '공실 구분상가',
      title: '공실 집합상가 구분호실 → 소형 클리닉·스터디카페·무인세탁·펫케어 전환',
      tagline: '3회 유찰 구분상가 120평 · 감정가 11.5억 → 낙찰 4.72억(41%) → 3개 호실 전환, 월 680만',
      meta: [
        { k: '지역', v: '지방 중소도시 주거밀집 배후 상가 (예시)' },
        { k: '규모', v: '연면적 120평 · 구분호실 3개 · 2층' },
        { k: '현황', v: '장기 공실 집합상가 구분호실' },
        { k: '전략', v: '호실별 목적형 업종 전환 + 공유 인프라 + 저인건비 업종' }
      ],
      reasons: [
        '3회 유찰로 감정가의 41%(4.72억)까지 내려온 장기 공실 상가 — 통임대보다 목적형 전환이 유리한 원가 구간입니다.',
        '소형 클리닉·스터디카페·무인세탁·펫케어로 호실을 나눠 직영 부담 없이 고정 월세 구조로 전환합니다.',
        '급배수·환기·전기 용량 증설을 공사 전에 설계해 클리닉·스터디·무인 업종의 입점 장벽을 낮춥니다.',
        '자기자본 2.53억 투입, DSCR 1.59·연환산 ROE 9.5%, 재대출(재감정가 70%) 시 투하자본의 100% 이상 회수 가능성이 보이는 예시입니다.',
        '목표 Cap Rate 6.3% 기준 예상 매각가 10.25억 − 총사업비 7.08억 = 세전 시세차익 약 2.97억.',
        '구분상가의 건축물대장·방화구획·전기 용량은 실제 현장 확인이 필수이며, 업종별 인허가 요건이 각각 다릅니다.'
      ],
      timeline: [
        { when: 'D-30 ~ D-1', phase: '입찰 준비', what: '구분호실 등기·공유 지분·관리단 현황, 건축물대장 용도·위반 여부, 유동인구·배후 세대수 확인' },
        { when: 'D+0 ~ D+50', phase: '낙찰·잔금', what: '3회 유찰 41% 낙찰(4.72억), 경락잔금대출 75%(3.54억) 실행' },
        { when: 'D+50 ~ D+100', phase: '명도·인도', what: '기존 점유·보증금 정리, 명도 협의(권리·명도비 1,200만), 소유권 이전' },
        { when: 'D+80 ~ D+140', phase: '설계·인허가', what: '구분호실 건축물대장 정리·방화구획·전기 용량 증설 설계, 시설자금 60% 실행' },
        { when: 'D+120 ~ D+270', phase: '리모델링 5개월', what: '클리닉 45평 급배수·환기, 스터디 40평 방음·좌석, 무인세탁·펫케어 35평 방수·환기' },
        { when: 'D+270 ~ D+350', phase: '임대·재조달', what: '3개 호실 임대차(월 680만), 재감정 재대출 또는 매각 검토' }
      ],
      capex: {
        reno: [
          { item: '소형 클리닉 45평', spec: '45평 × 약 151만원/평 (급배수·환기·전기·마감)', amount: 6800 },
          { item: '스터디카페 40평', spec: '40평 × 100만원/평 (방음·좌석·조명·출입)', amount: 4000 },
          { item: '무인세탁·펫케어 35평', spec: '35평 × 120만원/평 (방수·배수·환기·CCTV)', amount: 4200 }
        ],
        permit: [
          { item: '용도·건축물대장 정리·소방(방화구획)·인허가 설계', spec: '호실별 용도 정비·피난 동선', amount: 1300 },
          { item: '전기 용량 증설·감리', spec: '수전 증설·분전반', amount: 700 }
        ]
      },
      rentRoll: [
        { unit: '201호', use: '소형 클리닉', area: 45, deposit: 2000, rent: 270 },
        { unit: '202호', use: '스터디카페', area: 40, deposit: 1500, rent: 180 },
        { unit: '203호', use: '무인세탁·펫케어', area: 35, deposit: 1500, rent: 230 }
      ],
      rentNote: '보증금 합계 5,000만원 · 월 680만원. 공실률 8%·운영비율 14% 가정. 클리닉·스터디·무인업종의 실제 임대료는 배후 수요에 따라 크게 달라집니다.',
      benchmark: ['Adaptive Reuse', 'HMO(다호실 분할 사고)', '한국형 ② 공실 상가 → 공간대여·스터디·무인·F&B', '층별 MD 믹스'],
      risk: [
        '구분상가 공유 지분·관리단 규약 확인 필요',
        '클리닉·학원·세탁·펫케어 인허가 기준이 각각 상이',
        '무인업종 보안·장비 파손·민원 리스크',
        '배후 인구·유동인구에 따른 공실률 변동'
      ],
      state: deal({
        name: '공실 집합상가 구분호실 → 클리닉·스터디·무인세탁·펫케어',
        appraisal: 115000, bidRate: 41, failCount: 3, rightsCost: 1200, acqTaxRate: 4.6, legalCost: 600, brokerRate: 0.9,
        area: 120, capexPerPyeong: 125, permitCost: 2000, contingencyRate: 8, constructionMonths: 5,
        acqLtv: 75, acqRate: 4.8, acqTerm: 240, facLtv: 60, facRate: 5.2, facTerm: 120,
        monthlyRent: 680, vacancyRate: 8, opexRate: 14, capRate: 6.3, refiLtv: 70, refiRate: 4.5
      })
    },
    {
      id: 'c5', no: 5, tint: 'violet', icon: 'ic-target', badge: '토지 밸류업',
      title: '준주거·계획관리 나대지(맹지) → 도로확보·인허가 밸류업·임대야적장 복합',
      tagline: '3회 유찰 토지 380평 · 감정가 9.5억 → 낙찰 3.90억(41%) → 진입도로·허가 후 임대야적장+간이창고, 월 480만',
      meta: [
        { k: '지역', v: '지방 중소도시 외곽 준주거·계획관리지역 (예시)' },
        { k: '규모', v: '대지 380평 · 도로 미접면(맹지) 가정' },
        { k: '현황', v: '나대지 · 진입도로 미확보' },
        { k: '전략', v: '도로 확보·개발행위허가 + 임대야적장·간이창고 복합 운영' }
      ],
      reasons: [
        '3회 유찰로 감정가의 41%(3.90억) 낙찰 — 도로 미접면 디스카운트를 감안해도 지목·용도 잠재력이 남는 구간으로 가정합니다.',
        '진입도로 확보·배수·경계 정비로 즉시 임대야적장·간이창고 수익을 내고, 이후 개발행위허가·분할로 가치를 2단계로 올립니다.',
        '토지이음으로 용도지역·개발행위 제한·농지/산지 여부를 확인하고, 허가 리스크를 인허가비에 선반영합니다.',
        '대출 비중이 낮아(53.5%) 금리 충격에 비교적 방어적 — DSCR 1.79·연환산 ROE 7.8%, 재대출 회수 여력 1,777만원.',
        '목표 Cap Rate 6.8% 기준 예상 매각가 6.86억 − 총사업비 5.66억 = 세전 시세차익 약 1.07억.',
        '맹지 해소 방법(도로 매입·점용허가·지상권)과 개발행위 가능 여부는 지자체 확인이 필수이며, 허가 기간은 지연될 수 있습니다.'
      ],
      timeline: [
        { when: 'D-30 ~ D-1', phase: '입찰 준비', what: '토지이음 용도지역·개발행위 제한, 도로 접면·맹지 여부, 지목·농지/산지 여부, 측량·경계 확인' },
        { when: 'D+0 ~ D+50', phase: '낙찰·잔금', what: '3회 유찰 41% 낙찰(3.90억), 경락잔금대출 65%(2.53억) 실행, 농지취득자격증명 필요 여부 확인' },
        { when: 'D+50 ~ D+110', phase: '명도·인도', what: '점유·지상물 정리, 소유권 이전 등기' },
        { when: 'D+80 ~ D+200', phase: '설계·인허가', what: '진입도로 확보(매입·점용·지상권 협의), 개발행위허가·농지전용/산지전용 검토, 측량·설계' },
        { when: 'D+150 ~ D+300', phase: '기반 조성 5개월', what: '진입도로 포장·배수로·경계석, 임대야적장 정지·포장, 간이창고 2동·전기·상하수' },
        { when: 'D+300 ~ D+400', phase: '임대·밸류업', what: '야적장·간이창고 임대(월 480만), 분할·신축 등 추가 개발 검토, 재감정 재대출' }
      ],
      capex: {
        reno: [
          { item: '진입도로 확보·포장(60평 상당)·배수로·경계석', spec: '도로 매입·점용·지상권 협의비 포함 가정', amount: 4800 },
          { item: '임대야적장 정지·포장(180평)·울타리·CCTV·야간조명', spec: '차량 진출입·경사 정비', amount: 2560 },
          { item: '간이창고 2동·전기 인입·상하수 기초공사', spec: '80평 창고 2동', amount: 1000 }
        ],
        permit: [
          { item: '개발행위허가·용도지역 확인·농지전용/산지전용 검토·측량·설계', spec: '토지이음·지자체 사전 상담 포함', amount: 2600 },
          { item: '도로점용·진입허가·환경 검토·감정', spec: '소규모 환경영향·경계 측량', amount: 1400 }
        ]
      },
      rentRoll: [
        { unit: '임대야적장', use: '야적장 180평', area: 180, deposit: 500, rent: 240 },
        { unit: '간이창고 2동', use: '창고 80평', area: 80, deposit: 600, rent: 180 },
        { unit: '주차·부대', use: '주차·부대 임대', area: 40, deposit: 300, rent: 60 }
      ],
      rentNote: '보증금 합계 1,400만원 · 월 480만원. 공실률 10%·운영비율 10% 가정. 토지 개발 인허가·도로 확보 비용은 현장 조건에 따라 크게 달라집니다.',
      benchmark: ['한국형 ⑤ 저평가 토지 밸류업', 'Permitted Development 사고', 'Adaptive Reuse'],
      risk: [
        '맹지·도로 부지는 지자체 도로점용·매입 협의가 되지 않으면 개발이 어려움',
        '농지·산지·개발행위허가 지연·불가 리스크',
        '토지 임대 수요·공실 변동',
        '도로 확보 비용·소송 리스크'
      ],
      state: deal({
        name: '준주거·계획관리 나대지 → 도로확보·임대야적장 복합',
        appraisal: 95000, bidRate: 41, failCount: 3, rightsCost: 800, acqTaxRate: 4.6, legalCost: 500, brokerRate: 0.9,
        area: 380, capexPerPyeong: 22, permitCost: 4000, contingencyRate: 10, constructionMonths: 5,
        acqLtv: 65, acqRate: 4.8, acqTerm: 240, facLtv: 40, facRate: 5.2, facTerm: 120,
        monthlyRent: 480, vacancyRate: 10, opexRate: 10, capRate: 6.8, refiLtv: 70, refiRate: 4.5
      })
    }
  ];

  var DEFAULT_DEAL = deepClone(CASES[0].state);
  var FAIL_RATES = [80, 64, 51.2, 41, 32.8];

  /* ============================================================
   * 3. 한국형 5대 전환 패턴 (벤치마크 · 자체 재정리)
   * ============================================================ */
  var KR_PATTERNS = [
    { icon: 'ic-house', title: '① 낙후 숙박·모텔 → 감성 스테이·장기 레지던스', desc: '객실 단위 개조·외관 리브랜딩·온라인 채널 재구축으로 객단가와 가동률을 올리고, 지역 수요에 따라 장기 체류형(1~3개월) 레지던스 전환을 검토합니다.', meta: ['객단가 ↑', '가동률 ↑', '장기 체류 전환'] },
    { icon: 'ic-store', title: '② 장기 공실 상가·근생 → 공간대여·스터디·무인업종·F&B·셰어 리모델링', desc: '호실별 수요에 맞춰 시간제 공간대여·스터디·무인업종·소형 F&B·직영 앵커를 섞고, 공유 인프라로 초기 투자와 위험을 분담합니다.', meta: ['층별 MD 믹스', '무인·저인건비', '공유 설비'] },
    { icon: 'ic-refresh', title: '③ 노후 다가구·단독주택 → 올수리·외관 리브랜딩·전월세 고수익화', desc: '누수·단열·욕실·외관·공용부의 수선 우선순위를 정해 올수리하고, 전세→반전세·월세 전환과 관리비·공과금 정리로 순임대수익을 끌어올립니다.', meta: ['올수리', '반전세 전환', '외관 리브랜딩'] },
    { icon: 'ic-factory', title: '④ 외곽 공장·창고 → 미니창고·도심물류·태양광 결합', desc: '칸막이·보안·제습·IoT 출입으로 미니창고로 전환하고, 지붕 태양광·계통연계로 부수입을 더하며 하역장·접근성을 개선합니다.', meta: ['미니창고', '도심 물류', '지붕 태양광'] },
    { icon: 'ic-target', title: '⑤ 저평가 토지 → 도로접면·지목/용도변경·개발 인허가 밸류업', desc: '맹지 해소(도로 확보·점용·지상권), 토지이음으로 용도지역·개발행위 확인, 농지/산지전용·개발행위허가 후 임대야적장·신축·분할 매각으로 가치를 올립니다.', meta: ['도로 접면', '지목·용도변경', '개발행위허가'] }
  ];

  /* ============================================================
   * 4. 자금조달 5구조
   * ============================================================ */
  var STRUCTURES = [
    {
      id: 'acq', num: '①', name: '일반 경락잔금대출', icon: 'ic-bank', tint: 'sky',
      desc: '낙찰가의 70% 단일 대출로 취득하고 리모델링은 자기자금으로 진행하는 가장 단순한 구조.',
      note: '공사비 전액 자기자본 · LTV 70% · 금리 4.8% · 20년 가정',
      over: { acqLtv: 70, facLtv: 0, acqRate: 4.8, acqTerm: 240, facRate: 5.2, facTerm: 120 }
    },
    {
      id: 'combo', num: '②', name: '경락 + 리모델링 시설자금', icon: 'ic-wrench', tint: 'em',
      desc: '경락잔금대출 75%에 공사·인허가비의 60%를 시설자금으로 더해 자기자본 부담을 줄이는 구조.',
      note: 'LTV 75% + 시설 60% · 금리 4.8% / 5.2% · 자기자본 최소화',
      over: { acqLtv: 75, facLtv: 60, acqRate: 4.8, acqTerm: 240, facRate: 5.2, facTerm: 120 }
    },
    {
      id: 'jv', num: '③', name: '공동투자·지분형 JV', icon: 'ic-users', tint: 'violet',
      desc: '파트너가 자기자본의 40%를 출자하고 수익·매각차익의 30% 지분을 가져가는 공동투자 구조.',
      note: '경락대출 60% · 시설 45% · 파트너 자기자본 40% 출자 / 수익지분 30% 가정',
      over: { acqLtv: 60, facLtv: 45, acqRate: 4.8, acqTerm: 240, facRate: 5.2, facTerm: 120 },
      jv: { partnerEquity: 0.4, partnerShare: 0.3 }
    },
    {
      id: 'bridge', num: '④', name: '2금융 브릿지 → 1금융 대환 (BRRRR)', icon: 'ic-refresh', tint: 'amber',
      desc: '공사기간 동안 2금융 브릿지(8.5%)로 낙찰·공사를 진행하고, 준공·임대 후 재감정가의 70%를 1금융 4.5%로 대환해 투하자본을 회수.',
      note: '브릿지 LTV 80% / 시설 70% · 금리 8.5% 이자만 · 대환 70% · 4.5% · 20년 가정',
      bridge: { acqLtv: 0.80, facLtv: 0.70, bridgeRate: 8.5, refiLtv: 0.70, refiRate: 4.5, refiTerm: 240 }
    },
    {
      id: 'gov', num: '⑤', name: '정부 리모델링·스마트·에너지 지원 연계', icon: 'ic-shield', tint: 'teal',
      desc: '경락잔금대출 70%와 에너지·리모델링 정책자금(금리 2.8% 가정, 공사·인허가비의 70%)을 조합한 구조.',
      note: '정책자금은 공고·심사·요건 충족 시 한도·금리 변동 · 저리 2.8% 가정',
      over: { acqLtv: 70, facLtv: 70, acqRate: 4.6, acqTerm: 240, facRate: 2.8, facTerm: 120 }
    }
  ];

  /* ============================================================
   * 5. 계산 엔진
   * ============================================================ */
  function computeMetrics(d) {
    var m = {};
    m.appraisal = n(d.appraisal);
    m.bidRate = n(d.bidRate);
    m.failCount = n(d.failCount);
    m.bid = m.appraisal * m.bidRate / 100;
    m.acqTax = m.bid * n(d.acqTaxRate) / 100;
    m.legal = n(d.legalCost);
    m.broker = m.bid * n(d.brokerRate) / 100;
    m.rights = n(d.rightsCost);
    m.acqCosts = m.acqTax + m.legal + m.broker + m.rights;
    m.area = n(d.area);
    m.capexPerPyeong = n(d.capexPerPyeong);
    m.reno = m.area * m.capexPerPyeong;
    m.permit = n(d.permitCost);
    m.contingency = (m.reno + m.permit) * n(d.contingencyRate) / 100;
    m.acqLoan = m.bid * clamp(n(d.acqLtv), 0, 100) / 100;
    m.facBase = m.reno + m.permit;
    m.facLoan = m.facBase * clamp(n(d.facLtv), 0, 100) / 100;
    m.loanTotal = m.acqLoan + m.facLoan;
    m.constructionMonths = Math.max(0, n(d.constructionMonths));
    m.carryAcq = m.acqLoan * n(d.acqRate) / 100 / 12 * m.constructionMonths;
    m.carryFac = m.facLoan * n(d.facRate) / 100 / 12 * m.constructionMonths;
    m.carry = m.carryAcq + m.carryFac;
    m.total = m.bid + m.acqCosts + m.reno + m.permit + m.contingency + m.carry;
    m.equity = Math.max(0, m.total - m.loanTotal);
    m.lev = m.total > 0 ? m.loanTotal / m.total * 100 : 0;
    m.payAcq = annuity(m.acqLoan, d.acqRate, d.acqTerm);
    m.payFac = annuity(m.facLoan, d.facRate, d.facTerm);
    m.debtService = m.payAcq + m.payFac;
    m.monthlyRent = n(d.monthlyRent);
    m.vacancyRate = clamp(n(d.vacancyRate), 0, 100);
    m.opexRate = clamp(n(d.opexRate), 0, 100);
    m.egi = m.monthlyRent * (1 - m.vacancyRate / 100);
    m.opex = m.egi * m.opexRate / 100;
    m.noi = m.egi - m.opex;
    m.cfads = m.noi - m.debtService;
    m.dscr = m.debtService > 0 ? m.noi / m.debtService : 99;
    m.roe = m.equity > 0 ? m.cfads * 12 / m.equity * 100 : 0;
    m.capRate = n(d.capRate);
    m.value = m.capRate > 0 ? m.noi * 12 / (m.capRate / 100) : 0;
    m.saleCost = m.value * (n(d.brokerRate) + 1.0) / 100;
    m.saleProfit = m.value - m.saleCost - m.total;
    m.profitRate = m.total > 0 ? m.saleProfit / m.total * 100 : 0;
    m.refiLoan = m.value * clamp(n(d.refiLtv), 0, 100) / 100;
    m.refiRecover = m.refiLoan - m.loanTotal;
    m.refiRecoverRate = m.equity > 0 ? m.refiRecover / m.equity * 100 : 0;
    m.valueCreation = m.value - m.total;
    m.yoc = m.total > 0 ? m.noi * 12 / m.total * 100 : 0;
    m.firstYearInterest = m.acqLoan * n(d.acqRate) / 100 + m.facLoan * n(d.facRate) / 100;
    m.totalInterest = Math.max(0, m.payAcq * Math.round(n(d.acqTerm)) - m.acqLoan) + Math.max(0, m.payFac * Math.round(n(d.facTerm)) - m.facLoan);
    m.rentPerPyeong = m.area > 0 ? m.monthlyRent / m.area : 0;
    // 입력값 통과(출력 표시용)
    m.acqTaxRate = n(d.acqTaxRate);
    m.brokerRate = n(d.brokerRate);
    m.contingencyRate = n(d.contingencyRate);
    m.acqLtv = clamp(n(d.acqLtv), 0, 100);
    m.acqRate = n(d.acqRate);
    m.acqTerm = n(d.acqTerm);
    m.facLtv = clamp(n(d.facLtv), 0, 100);
    m.facRate = n(d.facRate);
    m.facTerm = n(d.facTerm);
    m.refiLtv = clamp(n(d.refiLtv), 0, 100);
    m.refiRate = n(d.refiRate);
    return m;
  }

  function withOver(d, over) {
    var c = deepClone(d);
    for (var k in over) if (Object.prototype.hasOwnProperty.call(over, k)) c[k] = over[k];
    return c;
  }

  function computeStructure(d, s) {
    var out = { id: s.id, num: s.num, name: s.name, icon: s.icon, tint: s.tint, desc: s.desc, note: s.note };
    if (s.bridge) {
      var b = s.bridge;
      var bid = n(d.appraisal) * n(d.bidRate) / 100;
      var acqTax = bid * n(d.acqTaxRate) / 100;
      var broker = bid * n(d.brokerRate) / 100;
      var reno = n(d.area) * n(d.capexPerPyeong);
      var permit = n(d.permitCost);
      var cont = (reno + permit) * n(d.contingencyRate) / 100;
      var acqL = bid * b.acqLtv, facL = (reno + permit) * b.facLtv;
      var loan = acqL + facL;
      var mo = Math.max(0, n(d.constructionMonths));
      var carry = loan * b.bridgeRate / 100 / 12 * mo;
      var total = bid + acqTax + n(d.legalCost) + broker + n(d.rightsCost) + reno + permit + cont + carry;
      var equity = Math.max(0, total - loan);
      var egi = n(d.monthlyRent) * (1 - clamp(n(d.vacancyRate), 0, 100) / 100);
      var noi = egi * (1 - clamp(n(d.opexRate), 0, 100) / 100);
      var capRate = n(d.capRate);
      var value = capRate > 0 ? noi * 12 / (capRate / 100) : 0;
      var postLoan = value * b.refiLtv;
      var postDS = annuity(postLoan, b.refiRate, b.refiTerm);
      var cf = noi - postDS;
      var recover = postLoan - loan;
      var netEq = Math.max(0, equity - recover);
      out.equity = equity;
      out.loanTotal = loan;
      out.debtService = postDS;
      out.cfads = cf;
      out.dscr = postDS > 0 ? noi / postDS : 99;
      out.roe = netEq > 0 ? cf * 12 / netEq * 100 : 0;
      out.firstYearInterest = b.bridgeRate > 0 ? loan * b.bridgeRate / 100 : 0;
      out.recover = recover;
      out.netEquity = netEq;
      out.total = total;
      out.carry = carry;
      out.postLoan = postLoan;
      out.loanText = '브릿지 ' + fmtMoney(loan) + ' (공사기간 이자만)';
      out.extraNote = '대환 ' + fmtMoney(postLoan) + ' · 회수 ' + fmtMoney(recover) + ' · 순투하자본 ' + fmtMoney(netEq);
      return out;
    }
    var dd = withOver(d, s.over);
    var m = computeMetrics(dd);
    out.equity = m.equity;
    out.loanTotal = m.loanTotal;
    out.debtService = m.debtService;
    out.cfads = m.cfads;
    out.dscr = m.dscr;
    out.roe = m.roe;
    out.firstYearInterest = m.firstYearInterest;
    out.total = m.total;
    out.exitProfit = m.saleProfit;
    out.loanText = (s.over.facLtv > 0 ? '경락 ' + fmtMoney(m.acqLoan) + ' + 시설 ' + fmtMoney(m.facLoan) : '경락 ' + fmtMoney(m.acqLoan) + ' 단일');
    if (s.jv) {
      var jv = s.jv;
      out.equity = m.equity * (1 - jv.partnerEquity);
      out.cfads = m.cfads * (1 - jv.partnerShare);
      out.roe = out.equity > 0 ? out.cfads * 12 / out.equity * 100 : 0;
      out.partnerEquity = m.equity * jv.partnerEquity;
      out.extraNote = '파트너 출자 ' + fmtMoney(out.partnerEquity) + ' · 내 지분 70% / 파트너 30% 수익 배분';
      out.loanText = '경락 ' + fmtMoney(m.acqLoan) + ' + 시설 ' + fmtMoney(m.facLoan) + ' + JV 자기자본';
    }
    return out;
  }

  /* ============================================================
   * 6. 용도변경·공사비 데이터
   * ============================================================ */
  var CONVERSIONS = [
    {
      id: 'res-shop', icon: 'ic-house', from: '주택(다가구·단독)', to: '근생(카페·무인매장·스터디)',
      useClass: '단독·다가구주택 → 제1·2종 근린생활시설', cost: [140, 220], weeks: '3~5개월',
      desc: '주거용 건물을 1층 상업·공용 공간으로 바꾸고 상층을 임대·사무로 재편하는 가장 보편적인 전환입니다. 도로 접면·주차·소방·정화조가 관건입니다.',
      checks: ['용도지역·지구단위계획 확인 (토지이음 eum.go.kr)', '건폐율·용적률 현황 확인', '부설주차장 확보 기준 (주차장법)', '정화조·오수 정화시설 용량', '소방 방화·피난·감지기 (소방시설법)', '위반건축물·불법 증축 여부', '내진 보강 여부', '층간소음·방음·바닥 충격음'],
      steps: ['건축물대장·토지이음 확인', '관할 지자체 건축과 사전 상담', '용도변경 설계·구조안전 확인', '건축신고/허가·소방 완공검사', '사용승인·건축물대장 정리']
    },
    {
      id: 'res-stay', icon: 'ic-house', from: '주택(다가구·단독)', to: '숙박(감성 스테이·소형 숙박)',
      useClass: '단독·다가구주택 → 숙박시설(생활숙박시설 포함 검토)', cost: [130, 200], weeks: '4~8개월',
      desc: '객실 단위 리모델링·외관 리브랜딩으로 숙박·체류 수요를 흡수하는 전환. 숙박업 신고·소방·위생·주차 요건이 엄격해 사전 상담이 필수입니다.',
      checks: ['용도지역·숙박시설 허용 여부 (토지이음)', '숙박업·생활숙박시설 신고 요건', '소방시설·완공검사·피난 동선', '정화조·급배수·오수 용량', '부설주차장 확보 기준', '위생·채광·환기 기준', '숙박업 등록·보험·안전관리', '지자체 관광 진흥·조례 확인'],
      steps: ['토지이음·건축물대장 확인', '지자체 숙박·건축·관광 부서 사전 상담', '소방·위생 설계와 구조안전 검토', '용도변경·숙박업 신고·완공검사', '영업신고·사용승인·건축물대장 정리']
    },
    {
      id: 'shop-mix', icon: 'ic-store', from: '근생·상가 구분호실', to: '업무·숙박·문화집회·스터디·클리닉',
      useClass: '근린생활시설 → 업무시설·문화및집회시설·숙박시설 등', cost: [100, 180], weeks: '2~5개월',
      desc: '장기 공실 상가의 호실별 용도를 목적형 업종으로 바꿔 임대 수요를 넓히는 전환. 호실별 인허가·방화구획·전기 용량이 핵심입니다.',
      checks: ['구분호실 등기·공유 지분·관리단 규약', '용도지역·지구단위계획 (토지이음)', '소방 방화구획·피난 동선', '전기 용량 증설 가능 여부', '급배수·환기·방수 상태', '업종별 인허가 (학원·의료·세탁·미용 등)', '부설주차장 확보 기준', '간판·옥외광고물 규정'],
      steps: ['구분호실 등기·건축물대장 확인', '관리단·지자체 사전 상담', '호실별 용도·전기·소방 설계', '용도변경 신고·소방 완공검사', '임대차 계약·건축물대장 정리']
    },
    {
      id: 'factory-logi', icon: 'ic-factory', from: '공장·창고', to: '미니창고·물류·근생 결합',
      useClass: '공장·창고시설 → 창고시설(물류)·근린생활시설', cost: [70, 130], weeks: '3~6개월',
      desc: '고천장·차량 접근성을 살려 미니창고·물류로 전환하고, 유휴 지붕에 태양광을 결합하는 전환. 용도·전기·소방·계통연계가 관건입니다.',
      checks: ['용도지역·개발행위 제한 (토지이음)', '공장→창고시설 용도 변경 가능 여부', '전기 인입 용량·계통연계 가능 용량', '소방시설·방화구획·위험물 여부', '하역장·차량 진출입·도로 접면', '배수·오수·우수 처리', '태양광 구조 보강·하중 검토', '위반건축물·불법 증축 여부'],
      steps: ['토지이음·건축물대장·전기 용량 확인', '지자체·전력·소방 사전 상담', '용도 정비·구조·계통연계 설계', '용도변경·개발행위·전기 설비 검사', '사용승인·임대차·발전 개시']
    },
    {
      id: 'land-dev', icon: 'ic-target', from: '나대지(준주거·계획관리)', to: '신축·임대야적장·복합개발',
      useClass: '준주거지역·계획관리지역 → 개발행위허가·농지전용·건축', cost: [25, 60], weeks: '6~12개월',
      desc: '도로 미접면(맹지) 해소와 지목·용도 확인, 개발행위허가·농지/산지전용을 거쳐 임대야적장·신축·분할 매각까지 단계적으로 가치를 올리는 전환입니다.',
      checks: ['용도지역·개발행위 제한 (토지이음)', '도로 접면·맹지 여부·진입로 확보 방안', '지목·농지·산지 여부 (농지전용/산지전용)', '건축선·경계선·측량 성과', '상하수·전기·가스 인입 가능 여부', '배수·우수·경사·토질 상태', '소규모 환경영향평가·재해 영향', '토지거래허가구역·농지취득자격 여부'],
      steps: ['토지이음·등기·지적·측량 확인', '도로 확보(매입·점용·지상권) 협의', '지자체 개발행위 사전 상담', '개발행위허가·농지/산지전용 신청', '기반 조성·분할·임대 또는 신축']
    }
  ];

  /* ============================================================
   * 7. 밸류애드 플레이북 (글로벌 + 한국형 · 자체 정리)
   * ============================================================ */
  var PLAYBOOK = [
    {
      id: 'brrrr', group: 'global', icon: 'ic-refresh', tint: 'em', origin: '글로벌 · 미국 BRRRR',
      title: 'BRRRR 5단계 — Buy · Rehab · Rent · Refinance · Repeat',
      body: '저가 매입 → 리모델링 → 임대 안정화 → 재감정 재대출로 투하자본을 회수 → 회수한 자본으로 다음 딜을 반복하는 대표적인 가치창출 사이클입니다. 핵심은 "공사 후 가치(ARV)로 재대출을 받을 만큼 임대수익(NOI)이 나오는가"입니다.',
      formula: '재대출 가능액 = 재감정가(ARV) × 재대출 LTV − 기존 대출 잔액',
      steps: ['Buy: 낙찰·급매로 시세 대비 할인 매입', 'Rehab: 임대 가치를 올리는 품목에 집중 투자', 'Rent: 안정적 임대차로 NOI 입증', 'Refinance: 재감정·재대출로 투하자본 회수', 'Repeat: 회수 자본으로 다음 물건 반복'],
      liveFn: function (m) { return '현재 입력 기준: 재대출 가능액 ' + fmtMoney(m.refiLoan) + ' − 기존 대출 ' + fmtMoney(m.loanTotal) + ' = 회수 가능액 ' + fmtMoneySigned(m.refiRecover) + ' (투하자본의 ' + fmtPct(m.refiRecoverRate) + ')'; },
      foot: ['70% ARV 룰', 'Bridge→대환', '재감정 필수'],
      apply: { action: 'apply-structure', struct: 'bridge', label: 'BRRRR(브릿지→대환) 구조 적용' }
    },
    {
      id: 'arv70', group: 'global', icon: 'ic-target', tint: 'amber', origin: '글로벌 · 미국 BRRRR 70% ARV 룰',
      title: '70% ARV 룰 — 가치 역산(After Repair Value)',
      body: '리모델링 후 가치(ARV)를 먼저 정하고, 그 70%에서 공사비를 뺀 금액을 최대 매입가로 삼는 안전 마진 원칙입니다. 나머지 30%는 공사비 오버런·시장 하락·보유기간 이자·매각 지연에 대한 완충입니다.',
      formula: '최대 매입가 = ARV × 70% − 리모델링·인허가비',
      steps: ['주변 유사 물건의 전환 후 가치(ARV)를 보수적으로 추정', 'ARV의 70%에서 공사비·인허가비를 뺀 최대 매입가 설정', '낙찰가 + 취득부대비가 최대 매입가 이하인지 비교', '초과하면 입찰 포기 또는 더 낮은 유찰 회차를 기다림'],
      liveFn: function (m) { var cap = m.value * 0.7 - (m.reno + m.permit); var diff = cap - m.bid; return '현재 입력 기준: ARV ' + fmtMoney(m.value) + ' × 70% − 공사·인허가 ' + fmtMoney(m.reno + m.permit) + ' = 최대 매입가 ' + fmtMoney(cap) + ' → 낙찰가 ' + fmtMoney(m.bid) + (diff >= 0 ? ' (여유 ' + fmtMoney(diff) + ')' : ' (초과 ' + fmtMoney(-diff) + ' 주의)'); },
      foot: ['안전 마진 30%', 'ARV 먼저', '오버런 버퍼'],
      apply: null
    },
    {
      id: 'hmo', group: 'global', icon: 'ic-users', tint: 'violet', origin: '글로벌 · 영국 HMO (House in Multiple Occupation)',
      title: 'HMO — 다수 임차인 호실 분할 전략',
      body: '단일 주택을 독립 욕실·공용 주방을 갖춘 다수 임차인 호실(HMO)로 재편해 호실별 임대료 합계를 끌어올리는 영국형 전략입니다. 인허가(라이선스)·소방·가구 기준·지역계획 확인이 선행 조건이며, 무면허 운영은 과태료 대상입니다.',
      formula: 'HMO 수익 = Σ 호실별 임대료 − 공용 운영비 − 라이선스·소방 유지비',
      steps: ['지역계획·라이선스 요건 확인', '호실별 독립 욕실·공용 주방·화재 안전 설계', '가구·면적 기준(최소 방 크기) 충족', '호실별 계약·관리 규정 수립'],
      liveFn: null,
      foot: ['국내 적용: 소형 원룸 분할·셰어하우스 검토', '소방·위반건축물 확인 필수'],
      apply: { action: 'go-tab', tab: 'zoning', label: '용도변경·공사비 매트릭스 보기' }
    },
    {
      id: 'permdev', group: 'global', icon: 'ic-refresh', tint: 'sky', origin: '글로벌 · 영국 Permitted Development',
      title: 'Permitted Development — 제도권 용도 전환(허가 간소화)',
      body: '일정 요건을 충족하면 별도 계획허가 없이 사무→주거 등 용도 전환을 허용하는 제도권 전환 전략입니다. 국내에서는 「건축법」 용도변경 절차와 관할 지자체 사전 상담, 용도지역·주차·소방 기준 확인이 이에 대응합니다. 제도 요건은 수시로 바뀌므로 시행 시점의 고시를 확인해야 합니다.',
      formula: '전환 가능성 = 용도지역 허용 × 주차·소방·구조 요건 충족 × 인허가 기간',
      steps: ['현재 용도·건축물대장 확인', '허용 용도와 전환 요건(면적·주차·소방) 확인', '지자체 사전 상담으로 허가 필요 여부 확정', '설계·허가·사용승인 일정에 맞춰 공사 진행'],
      liveFn: null,
      foot: ['지자체 사전 상담 필수', '요건은 고시·조례 변동'],
      apply: { action: 'go-tab', tab: 'zoning', label: '용도변경 체크리스트 열기' }
    },
    {
      id: 'akiya', group: 'global', icon: 'ic-house', tint: 'coral', origin: '글로벌 · 일본 空き家再生(아키야 재생)',
      title: '空き家再生 — 방치 공가(空き家) 재생·체류 전환',
      body: '장기 방치된 공가를 지역 수요에 맞춰 저비용 리노베이션·단기/중기 체류·공유 업무·지역 커뮤니티 공간으로 재활용하는 전략입니다. 소유자 매칭, 방치 손실(세금·유지비) 최소화, 지역 자원과의 연결이 핵심입니다.',
      formula: '재생 수익 = 임대·체류 소득 + 지원·보조금 − 최소 개보수비',
      steps: ['방치 비용·유지비·세금 확인', '지역 수요(체류·관광·공유업무) 조사', '최소 개보수로 물건 특성 살리기', '단기·중기 체류 등 유연한 운영 모델 적용'],
      liveFn: null,
      foot: ['국내 적용: 노후 주택 → 감성 스테이', '사례 2와 연결'],
      apply: { action: 'load-case', case: 'c2', label: '케이스 2(다가구→스테이) 불러오기' }
    },
    {
      id: 'shueki', group: 'global', icon: 'ic-chart', tint: 'em', origin: '글로벌 · 일본 収益改善リノベーション(수익개선 리노베이션)',
      title: '収益改善リノベーション — 표면 매출이 아닌 NOI를 올린다',
      body: '기존 건물의 관리비·공과금·임대 구성을 정리하고, 목적형 리모델링(스튜디오·오피스·체류형)으로 순영업소득(NOI)을 끌어올리는 전략입니다. 임대료만 올리는 것이 아니라 운영비를 통제해 가치(NOI ÷ Cap Rate)를 키우는 것이 목표입니다.',
      formula: 'NOI = 유효임대수입 − 운영비 · 가치 = NOI ÷ Cap Rate',
      steps: ['임대차 구성·임대료 현실화 여지 점검', '운영비·공과금·관리비 구조 정리', '목적형 리모델링으로 임대 수요 확대', 'NOI 개선 후 재감정·재대출 또는 매각'],
      liveFn: function (m) { return '현재 입력 기준: 연 NOI ' + fmtMoney(m.noi * 12) + ' · 총사업비 대비 NOI 수익률 ' + fmtPct(m.yoc) + ' · Cap Rate ' + fmtPct(m.capRate) + ' 기준 가치 ' + fmtMoney(m.value); },
      foot: ['NOI 중심', '운영비 통제', '목적형 리모델링'],
      apply: null
    },
    {
      id: 'adaptive', group: 'global', icon: 'ic-wrench', tint: 'indigo', origin: '글로벌 · 유럽 EU Adaptive Reuse',
      title: 'Adaptive Reuse — 적응형 재사용',
      body: '용도가 끝난 근생·공장·업무 건물을 구조를 최대한 살려 새로운 기능(숙박·주거·스튜디오·커뮤니티·물류)으로 바꾸는 전략입니다. 철거·신축보다 비용·탄소를 줄이고, 기존 골조·층고·접근성을 자산으로 재해석합니다.',
      formula: '재사용 가치 = 새 용도의 NOI ÷ Cap Rate − (매입가 + 전환공사비 + 인허가비)',
      steps: ['기존 골조·층고·기둥 간격·설비 용량 진단', '새 용도 적합성(주차·소방·하중·소음) 평가', '구조 보강·설비 증설 최소화 설계', '인허가 리스크를 공사비에 선반영'],
      liveFn: null,
      foot: ['근생·상가 → 숙박·업무', '공장 → 물류·스튜디오'],
      apply: { action: 'go-tab', tab: 'zoning', label: '전환 유형별 체크리스트 보기' }
    },
    {
      id: 'green', group: 'global', icon: 'ic-shield', tint: 'teal', origin: '글로벌 · 유럽 EU Green Retrofit · 에너지 보조금 스태킹',
      title: 'Green Retrofit & Subsidy Stacking — 친환경 리트로핏·지원 결합',
      body: '단열·창호·냉난방·태양광·조명을 성능 중심으로 개선하고, 에너지·리모델링 지원사업·세제·저리자금을 조합(스태킹)해 순투자비를 낮추는 전략입니다. 보조금은 사업명·요건·한도가 매년 달라지므로 공고 시점의 공식 공고문을 확인해야 합니다.',
      formula: '순투자비 = 설비비 − 보조금 − 세제·저리 이자 절감 − 에너지 절감액',
      steps: ['노후 설비·에너지 사용량 진단', '성능 개선 항목별 비용·절감액 산정', '지원사업·세제·저리자금 요건 대조', '보조금 확정 전후로 자금조달 구조 확정'],
      liveFn: null,
      foot: ['정책자금 2.8% 가정 구조 연계', '공고·요건 변동 주의'],
      apply: { action: 'apply-structure', struct: 'gov', label: '정책 연계 구조 계산기 적용' }
    },
    {
      id: 'mdmix', group: 'kr', icon: 'ic-store', tint: 'amber', origin: '한국형 · 층별 MD 믹스',
      title: '층별 MD 믹스 — 1층 앵커 · 2층 목적형 · 상층 조용한 업종',
      body: '1층은 유동인구·가시성을 살린 앵커(카페·무인매장·편의), 2층은 목적형(스터디·클리닉·학원), 상층은 조용한 업종(스튜디오·사무실·숙박)으로 섞어 공실 충격을 분산합니다. 업종 간 시너지와 동선·소음을 함께 봅니다.',
      formula: '층별 월세 합계 = Σ (층별 면적 × 층별 평당 임대료)',
      steps: ['층별 가시성·접근성·채광 진단', '층별 후보 업종 2~3개씩 비교', '설비(급배수·환기·전기) 공유 범위 결정', '공실 시나리오별 임대료 민감도 확인'],
      liveFn: function (m) { return '현재 입력 기준: 월 임대료 ' + fmtMoney(m.monthlyRent) + ' ÷ 면적 ' + fmtNum(m.area) + '평 = 평균 ' + r1(m.rentPerPyeong) + '만원/평·월 (임대면적 기준)'; },
      foot: ['결합 사례: 케이스 1·4', '층별 수요 분산'],
      apply: { action: 'load-case', case: 'c1', label: '케이스 1 불러오기' }
    },
    {
      id: 'rights', group: 'kr', icon: 'ic-shield', tint: 'coral', origin: '한국형 · 경매 명도·권리 리스크 버퍼',
      title: '명도·권리 리스크 버퍼 — 인수 권리를 돈으로 먼저 계상',
      body: '경매는 말소기준등기 이후 인수 권리(대항력 있는 임차인·유치권·법정지상권·지상물)와 점유자 명도비가 숨은 비용입니다. 낙찰가의 2~5% 또는 최소 1,000만원 이상을 권리·명도비 버퍼로 별도 계상하는 것이 안전합니다.',
      formula: '권고 버퍼 = max(낙찰가 × 2~5%, 1,000만원) + 인수 보증금·유치권 별도',
      steps: ['지적·등기부등본 갑·을구 대조', '현황조사서·배당요구·임차인 대항력 확인', '현장 점유 상태·유치권·지상물 확인', '명도 시나리오별 기간·비용 버퍼 계상'],
      liveFn: function (m) { var ratio = m.bid > 0 ? m.rights / m.bid * 100 : 0; var rec = Math.max(m.bid * 0.03, 1000); return '현재 입력 기준: 권리·명도비 ' + fmtMoney(m.rights) + ' (낙찰가의 ' + fmtPct(ratio) + ') · 권고 버퍼 약 ' + fmtMoney(rec) + ' (낙찰가의 3% 기준)'; },
      foot: ['인수 권리 확인', '유치권·법정지상권', '명도 기간 버퍼'],
      apply: { action: 'pb-rights', label: '권리·명도비를 낙찰가의 3%로 맞추기' }
    },
    {
      id: 'failpath', group: 'kr', icon: 'ic-clock', tint: 'sky', origin: '한국형 · 유찰·최저가 경로와 입찰 타이밍',
      title: '유찰·최저가 경로 — 80%에서 시작해 유찰마다 20%씩',
      body: '민사집행 실무에서 최저매각가격은 감정가의 80% 수준에서 시작해 유찰마다 직전 최저가의 20%씩 내려가는 구조로 운용됩니다(0회 80% · 1회 64% · 2회 51.2% · 3회 41% · 4회 32.8% 가정). 회차가 깊어질수록 경쟁은 줄지만 권리·명도·하자 리스크는 커지므로 함께 봅니다.',
      formula: '예상 최저가 = 감정가 × 0.8 × 0.8^(유찰 횟수)',
      steps: ['물건의 유찰 이력과 대법원 경매정보에서 다음 기일 확인', '회차별 최저가·경쟁률·유찰 사유 점검', '권리·명도·하자 리스크가 낮은 물건만 깊은 회차 도전', '내 최대 입찰가(70% ARV 룰)와 최저가를 비교'],
      liveFn: function (m) { return '현재 감정가 ' + fmtMoney(m.appraisal) + ' 기준: 0회 ' + fmtMoney(m.appraisal * 0.8) + ' · 1회 ' + fmtMoney(m.appraisal * 0.64) + ' · 2회 ' + fmtMoney(m.appraisal * 0.512) + ' · 3회 ' + fmtMoney(m.appraisal * 0.41) + ' · 4회 ' + fmtMoney(m.appraisal * 0.328); },
      foot: ['최저가 경로', '회차별 리스크', '공식 조회: courtauction.go.kr'],
      apply: { action: 'pb-fail3', label: '3회 유찰(41%) 가정으로 맞추기' }
    },
    {
      id: 'land', group: 'kr', icon: 'ic-target', tint: 'teal', origin: '한국형 · 토지 밸류업(도로접면·지목·용도변경·개발 인허가)',
      title: '토지 밸류업 — 맹지 해소에서 개발행위허가까지',
      body: '저평가 토지의 가치는 "도로 접면 → 지목·용도 → 개발 인허가 → 사업화" 단계마다 올라갑니다. 도로 확보(매입·점용·지상권), 토지이음으로 용도지역·개발행위 제한 확인, 농지/산지전용·개발행위허가, 분할·합필을 순서대로 검토합니다.',
      formula: '밸류업 후 가치 = 순사업화 수익 ÷ Cap Rate − (낙찰가 + 도로확보비 + 인허가비 + 기반공사비)',
      steps: ['토지이음·지적·등기로 용도지역·맹지·지목 확인', '도로 확보 방법(매입·점용허가·지상권) 협의', '농지전용·산지전용·개발행위허가 사전 상담', '임대야적장·간이창고로 현금흐름 확보 후 신축·분할'],
      liveFn: null,
      foot: ['맹지 해소', '개발행위허가', '분할·합필'],
      apply: { action: 'load-case', case: 'c5', label: '케이스 5(토지 밸류업) 불러오기' }
    },
    {
      id: 'exit', group: 'kr', icon: 'ic-coin', tint: 'violet', origin: '한국형+글로벌 · 출구전략 3갈래',
      title: '출구전략 3갈래 — 재조달(BRRRR) · 매각(Cap Rate) · 운영 유지',
      body: '전환 후 가치를 실현하는 방법은 ① 재감정 재대출로 투하자본을 회수하고 임대를 유지(BRRRR) ② 목표 Cap Rate로 매각해 시세차익 실현 ③ 운영 수익을 유지하며 장기 보유하는 세 가지입니다. 세 가지를 동시에 계산해 자본 회수 속도와 세금·거래비용을 비교합니다.',
      formula: '재조달 회수액 = 재감정가 × LTV − 대출 · 매각 순차익 = 매각가 − 매각제비용 − 총사업비',
      steps: ['현재 입력으로 재조달 회수액·매각 순차익·보유 수익률 비교', '금리·공실·공사비 스트레스 테스트', '세금·거래비용·보유기간 반영', '목표 기간에 맞춰 출구 조합 결정'],
      liveFn: function (m) { return '현재 입력 기준: ① 재조달 회수 ' + fmtMoneySigned(m.refiRecover) + ' · ② 매각 순차익 ' + fmtMoneySigned(m.saleProfit) + ' (차익률 ' + fmtPct(m.profitRate) + ') · ③ 운영 연환산 ROE ' + fmtPct(m.roe); },
      foot: ['재조달', '매각', '운영 유지'],
      apply: { action: 'go-tab', tab: 'stress', label: '스트레스 테스트로 이동' }
    }
  ];

  /* ============================================================
   * 8. 변경 로그 · 타임라인
   * ============================================================ */
  var CHANGELOG = [
    {
      version: 'v1.0.0', date: '2026-12-22 (화)', type: '최초 공개', pending: false,
      items: [
        '10+ 핵심 모듈 공개: 대시보드 · 환골탈태 5선 · 원스톱 계산기 · 자금조달 5구조 · 용도변경·공사비 · 밸류애드 플레이북 · 내 관심 물건 분석기 · 스트레스 테스트 · A4 1페이지 브리프 · 업데이트 로그 · 준법·한계.',
        '환골탈태 분석 예시 5선(근생 꼬마빌딩 · 다가구·스테이 · 공장·미니창고·태양광 · 공실 구분상가 · 토지 밸류업)에 ① 추천 사유 ② 타임라인 ③ 자금조달 구조 ④ 비용 명세 ⑤ 수익 구조 + 계산기 원클릭 불러오기.',
        '국내외 밸류애드 플레이북 13카드: 글로벌(BRRRR·70% ARV·HMO·Permitted Development·空き家再生·収益改善リノベーション·Adaptive Reuse·Green Retrofit) + 한국형(층별 MD 믹스·명도·권리 버퍼·유찰 경로·토지 밸류업·출구전략 3갈래).',
        '한국형 밸류애드 경매 리포지셔닝 5대 전환 패턴 벤치마크: 낙후 숙박·모텔 → 스테이·레지던스 / 공실 상가·근생 → 공간대여·스터디·무인·F&B / 다가구·단독 → 올수리·리브랜딩 / 공장·창고 → 미니창고·물류·태양광 / 저평가 토지 → 도로접면·용도변경·인허가 밸류업.',
        '자금조달 5구조 비교(일반 경락잔금대출 · 경락+시설자금 · 지분형 JV · 2금융 브릿지→1금융 대환(BRRRR) · 정책자금 연계)와 구조별 자기자본·월 원리금·DSCR·ROE·첫해 이자부담.',
        'CSV·붙여넣기 기반 관심 물건 분석기(localStorage 전용, 최대 30건), 금리×공실 / 공사비×Cap Rate 스트레스 히트맵, A4 인쇄용 1페이지 브리프.',
        '외부 CDN·폰트·이미지·스크립트 0건, 3D 글로시 인라인 SVG 아이콘 자체 제작, 서비스워커 auction-rebirth-shell-v1.0.0 오프라인 지원.'
      ]
    },
    {
      version: 'v1.1 (예정)', date: '다음 월·목 정기 점검 (예정 · 미확정)', type: '예정', pending: true,
      items: [
        '사용자 피드백 반영 및 오류·표현 점검 (매주 월요일 08:00 점검 예정).',
        '공개 기준 변경 반영: 취득세율·대출 금리·정책자금 공고 등 공개 기준 재확인 (매주 목요일 08:00 점검 예정).',
        '케이스 예시·용도변경 평당 단가 재검토 및 선택 케이스 추가 후보 검토.',
        'A4 브리프 인쇄 레이아웃 미세 조정. (위 항목은 예정 사항이며 확정 전까지 변경될 수 있습니다.)'
      ]
    }
  ];

  var GENERIC_TIMELINE = [
    { when: 'D-30 ~ D-1', phase: '입찰 준비', what: '권리분석·현장 실사·토지이음·건축물대장 확인, 입찰가 산정' },
    { when: 'D+0 ~ D+60', phase: '낙찰·잔금', what: '매각허가결정·대금납부, 경락잔금대출 실행, 취득세 신고' },
    { when: 'D+60 ~ D+120', phase: '명도·인도', what: '점유자 협의 명도, 소유권 이전·등기 정리' },
    { when: 'D+90 ~ D+180', phase: '설계·인허가', what: '용도변경·소방·주차·전기 사전 상담과 허가, 시설자금 실행' },
    { when: 'D+150 ~ D+360', phase: '리모델링', what: '전환 공사·준공검사·사용승인' },
    { when: 'D+360 ~ D+450', phase: '임대·재조달', what: '임대차 계약, 재감정·재대출 또는 매각 검토' }
  ];

  /* ============================================================
   * 9. 상태 저장·불러오기
   * ============================================================ */
  function defaultState() {
    var s = {
      v: 1,
      deal: deepClone(DEFAULT_DEAL),
      memo: { location: '', author: '', strategy: '', date: todayStr() },
      items: [],
      zoningChecks: {},
      currentCaseId: 'c1',
      zoneConv: 'res-shop',
      zoneArea: DEFAULT_DEAL.area,
      fs: 0,
      tab: 'dashboard'
    };
    return s;
  }

  function loadState() {
    var s = defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return s;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return s;
      if (obj.deal && typeof obj.deal === 'object') {
        for (var k in s.deal) if (typeof obj.deal[k] === 'number' && isFinite(obj.deal[k])) s.deal[k] = obj.deal[k];
        if (typeof obj.deal.name === 'string') s.deal.name = obj.deal.name;
      }
      if (obj.memo && typeof obj.memo === 'object') {
        ['location', 'author', 'strategy', 'date'].forEach(function (k) { if (typeof obj.memo[k] === 'string') s.memo[k] = obj.memo[k]; });
      }
      if (Array.isArray(obj.items)) s.items = obj.items.slice(0, 30);
      if (obj.zoningChecks && typeof obj.zoningChecks === 'object') s.zoningChecks = obj.zoningChecks;
      if (typeof obj.currentCaseId === 'string' || obj.currentCaseId === null) s.currentCaseId = obj.currentCaseId;
      if (typeof obj.zoneConv === 'string') s.zoneConv = obj.zoneConv;
      if (typeof obj.zoneArea === 'number' && isFinite(obj.zoneArea)) s.zoneArea = obj.zoneArea;
      if (obj.fs === 0 || obj.fs === 1) s.fs = obj.fs;
      if (typeof obj.tab === 'string') s.tab = obj.tab;
    } catch (e) { /* 손상된 저장값은 기본값으로 대체 */ }
    return s;
  }

  var saveTimer = null;
  function saveState(now) {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    function doSave() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 환경 무시 */ }
    }
    if (now) doSave(); else saveTimer = setTimeout(doSave, 120);
  }

  /* ============================================================
   * 10. 렌더 — 요약바 · 히어로 · 대시보드
   * ============================================================ */
  function renderQuickbar(m) {
    var el = $('quickbar');
    if (!el) return;
    var cfClass = m.cfads >= 0 ? 'ok' : 'bad';
    el.innerHTML = '<div class="quickbar-inner">' +
      '<div class="qb-name"><strong>' + esc(state.deal.name || '내 시나리오') + '</strong>' +
      '<small>' + fmtNum(m.area) + '평 · 감정가 ' + fmtMoney(m.appraisal) + ' · 유찰 ' + fmtNum(m.failCount) + '회 가정 · 낙찰가율 ' + fmtPct(m.bidRate) + ' · Cap Rate ' + fmtPct(m.capRate) + '</small></div>' +
      '<div class="qb-kpis">' +
      '<div class="qb-kpi"><span>낙찰가</span><b>' + fmtMoney(m.bid) + '</b></div>' +
      '<div class="qb-kpi"><span>총사업비</span><b>' + fmtMoney(m.total) + '</b></div>' +
      '<div class="qb-kpi"><span>자기자본</span><b>' + fmtMoney(m.equity) + '</b></div>' +
      '<div class="qb-kpi ' + cfClass + '"><span>월 순현금흐름</span><b>' + fmtMoneySigned(m.cfads) + '</b></div>' +
      '<div class="qb-kpi ' + (m.roe >= 0 ? 'ok' : 'bad') + '"><span>연환산 ROE</span><b>' + fmtPct(m.roe) + '</b></div>' +
      '</div>' +
      '<div class="qb-actions">' +
      '<button type="button" class="btn primary sm" data-action="go-tab" data-tab="calc">' + icon('ic-calc') + '계산기</button>' +
      '<button type="button" class="btn ghost sm" data-action="go-tab" data-tab="cases">' + icon('ic-trophy') + '5선 고르기</button>' +
      '</div></div>';
  }

  function renderHeroSummary(m) {
    var el = $('heroSummary');
    if (!el) return;
    var items = [
      { k: '낙찰가율', v: fmtPct(m.bidRate), s: '낙찰가 ' + fmtMoney(m.bid) },
      { k: '총사업비', v: fmtMoney(m.total), s: '자기자본 ' + fmtMoney(m.equity) },
      { k: '연환산 ROE', v: fmtPct(m.roe), s: '월 순현금흐름 ' + fmtMoneySigned(m.cfads) },
      { k: '예상 시세차익', v: fmtMoneySigned(m.valueCreation), s: '매각 순차익 ' + fmtMoneySigned(m.saleProfit) }
    ];
    el.innerHTML = items.map(function (it) {
      return '<div class="hs-item">' + it.k + '<b>' + it.v + '</b><span>' + it.s + '</span></div>';
    }).join('');
  }

  function renderDashboard(m) {
    var tag = $('dashCaseTag');
    if (tag) {
      var cur = findCase(state.currentCaseId);
      tag.textContent = cur ? ('케이스 ' + cur.no + ' · ' + cur.badge) : '내 입력 시나리오';
    }
    var kpis = [
      { cls: 'indigo', ic: 'ic-percent', k: '낙찰가율', v: fmtPct(m.bidRate), s: '낙찰가 ' + fmtMoney(m.bid) + ' · 감정가 ' + fmtMoney(m.appraisal) },
      { cls: 'sky', ic: 'ic-coin', k: '총투입비 (총사업비)', v: fmtMoney(m.total), s: '자기자본 ' + fmtMoney(m.equity) + ' · 대출 ' + fmtMoney(m.loanTotal) },
      { cls: 'violet', ic: 'ic-bank', k: '대출 레버리지', v: fmtPct(m.lev), s: '경락 LTV ' + fmtPct(n(state.deal.acqLtv), 0) + ' · 시설 LTV ' + fmtPct(n(state.deal.facLtv), 0) },
      { cls: m.cfads >= 0 ? 'em' : 'coral', ic: 'ic-chart', k: '월 순현금흐름', v: fmtMoneySigned(m.cfads), s: 'NOI ' + fmtMoney(m.noi) + ' − 원리금 ' + fmtMoney(m.debtService) },
      { cls: m.roe >= 0 ? 'amber' : 'coral', ic: 'ic-target', k: '연환산 ROE', v: fmtPct(m.roe), s: 'Cash-on-Cash · 자기자본 ' + fmtMoney(m.equity) },
      { cls: m.valueCreation >= 0 ? 'teal' : 'coral', ic: 'ic-sparkle', k: '예상 시세차익', v: fmtMoneySigned(m.valueCreation), s: '예상 매각가 − 총사업비 (세전)' },
      { cls: m.dscr >= 1.25 ? 'em' : (m.dscr >= 1 ? 'amber' : 'coral'), ic: 'ic-shield', k: 'DSCR', v: fmtDscr(m.dscr), s: 'NOI ÷ 월 원리금 · 1.25 이상 권장' },
      { cls: 'sky', ic: 'ic-doc', k: '예상 매각가', v: fmtMoney(m.value), s: '목표 Cap Rate ' + fmtPct(m.capRate) + ' · 연 NOI ' + fmtMoney(m.noi * 12) }
    ];
    $('kpiGrid').innerHTML = kpis.map(function (k) {
      return '<div class="kpi ' + k.cls + '"><div class="k-top">' + icon(k.ic) + k.k + '</div><div class="k-val">' + k.v + '</div><div class="k-sub">' + k.s + '</div></div>';
    }).join('');

    // capital stack
    var total = Math.max(1, m.total);
    var eqW = m.equity / total * 100, acqW = m.acqLoan / total * 100, facW = m.facLoan / total * 100;
    function seg(cls, w, txt) { return w > 0.5 ? '<span class="' + cls + '" style="width:' + w.toFixed(2) + '%">' + txt + '</span>' : ''; }
    var stack = '<div class="stack-bar" role="img" aria-label="자기자본, 경락잔금대출, 시설자금대출 비중">' +
      seg('s-eq', eqW, eqW >= 9 ? '자기자본 ' + fmtPct(eqW, 0) : '') +
      seg('s-acq', acqW, acqW >= 9 ? '경락대출 ' + fmtPct(acqW, 0) : '') +
      seg('s-fac', facW, facW >= 9 ? '시설자금 ' + fmtPct(facW, 0) : '') +
      '</div><div class="stack-legend"><span><i style="background:#4f46e5"></i>자기자본 ' + fmtMoney(m.equity) + '</span><span><i style="background:#0284c7"></i>경락잔금대출 ' + fmtMoney(m.acqLoan) + '</span><span><i style="background:#059669"></i>시설자금대출 ' + fmtMoney(m.facLoan) + '</span></div>';
    $('capitalStack').innerHTML = stack;
    var rows = [
      ['낙찰가 (감정가의 ' + fmtPct(m.bidRate) + ')', fmtExact(m.bid)],
      ['취득세 (' + fmtPct(n(state.deal.acqTaxRate)) + ')', fmtExact(m.acqTax)],
      ['법무·등기비', fmtExact(m.legal)],
      ['중개보수 (' + fmtPct(n(state.deal.brokerRate)) + ')', fmtExact(m.broker)],
      ['권리·명도비', fmtExact(m.rights)],
      ['리모델링 공사비 (' + fmtNum(m.area) + '평 × ' + fmtNum(m.capexPerPyeong) + '만원)', fmtExact(m.reno)],
      ['용도변경·인허가·설계비', fmtExact(m.permit)],
      ['예비비 (' + fmtPct(n(state.deal.contingencyRate)) + ')', fmtExact(m.contingency)],
      ['공사기간 이자·캐리 (' + fmtNum(m.constructionMonths) + '개월)', fmtExact(m.carry)],
      ['총사업비', fmtExact(m.total)],
      ['자기자본 총투입', fmtExact(m.equity)],
      ['대출 총액 (비중 ' + fmtPct(m.lev) + ')', fmtExact(m.loanTotal)]
    ];
    $('costBreakdown').innerHTML = rows.map(function (r) {
      return '<tr><td>' + r[0] + '</td><td><b>' + r[1] + '</b></td></tr>';
    }).join('');

    $('cashflowChart').innerHTML = renderCashflowSvg(m);
    var verdictCls = (m.dscr >= 1.25 && m.cfads > 0) ? 'ok' : ((m.dscr >= 1 && m.cfads >= 0) ? 'warn' : 'bad');
    var verdictTxt = verdictCls === 'ok' ? '✅ DSCR ' + fmtDscr(m.dscr) + ' · 월 순현금흐름 흑자 — 원리금 상환 여력 양호'
      : (verdictCls === 'warn' ? '⚠️ DSCR ' + fmtDscr(m.dscr) + ' — 상환 여력이 빠듯합니다. 금리·공실 스트레스를 확인하세요.'
        : '⛔ DSCR ' + fmtDscr(m.dscr) + ' · 월 순현금흐름 적자 — 대출 구조·임대료·공사비 가정을 다시 점검하세요.');
    $('dashSummary').innerHTML =
      '<div class="sl"><span>월 유효임대수입 (EGI)</span><b>' + fmtExact(m.egi) + '</b></div>' +
      '<div class="sl"><span>운영비 (' + fmtPct(m.opexRate) + ')</span><b>−' + fmtExact(m.opex) + '</b></div>' +
      '<div class="sl"><span>순영업소득 (NOI)</span><b>' + fmtExact(m.noi) + '</b></div>' +
      '<div class="sl"><span>월 원리금 상환 (경락 ' + fmtExact(m.payAcq) + ' + 시설 ' + fmtExact(m.payFac) + ')</span><b>−' + fmtExact(m.debtService) + '</b></div>' +
      '<div class="sl"><span>월 순현금흐름</span><b class="' + (m.cfads >= 0 ? 'pos' : 'neg') + '">' + fmtMoneySigned(m.cfads) + '</b></div>' +
      '<div class="cr-verdict ' + verdictCls + '">' + verdictTxt + '</div>';

    var dc = $('dashCases');
    if (dc) {
      dc.innerHTML = CASES.map(function (c) {
        var cm = computeMetrics(c.state);
        return '<button type="button" class="dc-item" data-action="load-case" data-case="' + c.id + '" aria-label="' + esc(c.title) + ' 계산기에 불러오기">' +
          '<span class="dc-top">' + icon(c.icon) + '케이스 ' + c.no + '</span>' +
          '<span class="dc-title">' + esc(c.badge) + '</span>' +
          '<span class="dc-metrics"><span>낙찰가율 <b>' + fmtPct(cm.bidRate, 0) + '</b> · 낙찰 <b>' + fmtMoney(cm.bid) + '</b></span>' +
          '<span>월 CF <b>' + fmtMoneySigned(cm.cfads) + '</b></span>' +
          '<span>ROE <b>' + fmtPct(cm.roe) + '</b> · 차익 <b>' + fmtMoneySigned(cm.saleProfit) + '</b></span></span></button>';
      }).join('');
    }
    var dt = $('dashTimeline');
    if (dt) {
      dt.innerHTML = GENERIC_TIMELINE.map(function (t, i) {
        return '<div class="tl-step"><span class="tl-no">' + (i + 1) + '</span><b>' + esc(t.phase) + '</b><small>' + esc(t.when) + '</small><small>' + esc(t.what) + '</small></div>';
      }).join('');
    }
  }

  function renderCashflowSvg(m) {
    var W = 560, H = 240, top = 30, base = 196, plotH = base - top;
    var maxV = Math.max(1, m.egi, m.noi, m.debtService, Math.abs(m.cfads));
    function y(v) { return base - (Math.max(0, v) / maxV) * plotH; }
    function h(v) { return Math.max(1, (Math.max(0, v) / maxV) * plotH); }
    var cols = [
      { x: 24, w: 78, name: '유효임대', val: m.egi, topV: m.egi, botV: 0, color: 'url(#cf-em)' },
      { x: 122, w: 56, name: '운영비', val: m.opex, topV: m.egi, botV: m.noi, color: 'url(#cf-coral)' },
      { x: 200, w: 78, name: 'NOI', val: m.noi, topV: m.noi, botV: 0, color: 'url(#cf-sky)' },
      { x: 298, w: 56, name: '월 원리금', val: m.debtService, topV: Math.max(m.noi, m.debtService), botV: Math.max(0, m.noi - m.debtService), color: 'url(#cf-amber)' },
      { x: 376, w: 78, name: '월 순현금', val: m.cfads, topV: Math.max(0, m.cfads), botV: 0, color: m.cfads >= 0 ? 'url(#cf-violet)' : 'url(#cf-coral)' }
    ];
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="월 현금흐름 워터폴 차트">' +
      '<defs>' +
      '<linearGradient id="cf-em" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ee7b7"/><stop offset="1" stop-color="#059669"/></linearGradient>' +
      '<linearGradient id="cf-coral" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fda4af"/><stop offset="1" stop-color="#e11d48"/></linearGradient>' +
      '<linearGradient id="cf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dd3fc"/><stop offset="1" stop-color="#0284c7"/></linearGradient>' +
      '<linearGradient id="cf-amber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>' +
      '<linearGradient id="cf-violet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset="1" stop-color="#6d28d9"/></linearGradient>' +
      '</defs>';
    for (var g = 0; g <= 4; g++) {
      var gv = maxV * g / 4, gy = y(gv);
      out += '<line x1="20" y1="' + gy.toFixed(1) + '" x2="' + (W - 16) + '" y2="' + gy.toFixed(1) + '" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 4"/>' +
        '<text x="18" y="' + (gy - 3).toFixed(1) + '" text-anchor="end" font-size="8.5" fill="#94a3b8" font-family="sans-serif">' + fmtNum(gv) + '</text>';
    }
    out += '<line x1="20" y1="' + base + '" x2="' + (W - 16) + '" y2="' + base + '" stroke="#94a3b8" stroke-width="1.5"/>';
    cols.forEach(function (c) {
      var yTop, hh;
      var isFloat = (c.name === '운영비' || c.name === '월 원리금');
      if (isFloat) { yTop = y(c.topV); hh = Math.max(2, y(c.botV) - y(c.topV)); }
      else { yTop = y(Math.max(0, c.val)); hh = Math.max(2, y(0) - y(Math.max(0, c.val))); }
      out += '<rect x="' + c.x + '" y="' + yTop.toFixed(1) + '" width="' + c.w + '" height="' + hh.toFixed(1) + '" rx="7" fill="' + c.color + '" opacity="' + (isFloat ? '.85' : '1') + '"/>';
      if (!isFloat) out += '<rect x="' + (c.x + 6) + '" y="' + (yTop + 4).toFixed(1) + '" width="' + (c.w - 12) + '" height="6" rx="3" fill="#fff" opacity=".28"/>';
      var labelY = Math.max(14, yTop - 6);
      var labelTxt;
      if (c.name === '월 순현금') labelTxt = (c.val >= 0 ? '+' : '−') + fmtNum(Math.abs(c.val)) + '만';
      else if (isFloat) labelTxt = '−' + fmtNum(c.val) + '만';
      else labelTxt = fmtNum(c.val) + '만';
      out += '<text x="' + (c.x + c.w / 2) + '" y="' + labelY.toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="800" fill="' + (c.name === '월 순현금' && c.val < 0 ? '#be123c' : '#0f172a') + '" font-family="sans-serif">' + labelTxt + '</text>' +
        '<text x="' + (c.x + c.w / 2) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#64748b" font-family="sans-serif">' + c.name + '</text>';
    });
    out += '</svg>';
    return out;
  }

  /* ============================================================
   * 11. 렌더 — 환골탈태 5선 · 한국형 패턴
   * ============================================================ */
  function findCase(id) {
    for (var i = 0; i < CASES.length; i++) if (CASES[i].id === id) return CASES[i];
    return null;
  }

  function renderCases() {
    var wrap = $('caseList');
    if (!wrap) return;
    wrap.innerHTML = CASES.map(function (c) {
      var s = c.state, m = computeMetrics(s);
      var sumReno = c.capex.reno.reduce(function (a, b) { return a + b.amount; }, 0);
      var sumPermit = c.capex.permit.reduce(function (a, b) { return a + b.amount; }, 0);
      var totalDeposit = c.rentRoll.reduce(function (a, b) { return a + b.deposit; }, 0);
      var totalRent = c.rentRoll.reduce(function (a, b) { return a + b.rent; }, 0);
      var renoPct = sumReno > 0 ? Math.round(sumReno / s.area) : 0;
      var kpis = [
        { k: '낙찰가 (낙찰가율)', v: fmtMoney(m.bid), s: fmtPct(m.bidRate) + ' · 유찰 ' + fmtNum(m.failCount) + '회 가정' },
        { k: '총사업비', v: fmtMoney(m.total), s: '자기자본 ' + fmtMoney(m.equity) },
        { k: '자기자본 총투입', v: fmtMoney(m.equity), s: '대출 ' + fmtMoney(m.loanTotal) + ' (' + fmtPct(m.lev) + ')' },
        { k: '월 순현금흐름', v: fmtMoneySigned(m.cfads), s: 'NOI ' + fmtMoney(m.noi) + ' − 원리금 ' + fmtMoney(m.debtService) },
        { k: 'DSCR', v: fmtDscr(m.dscr), s: 'NOI ÷ 월 원리금' },
        { k: '연환산 ROE', v: fmtPct(m.roe), s: 'Cash-on-Cash' }
      ];
      var html = '<article class="case-card c-' + c.tint + '" id="case-' + c.id + '" data-case-card="' + c.id + '">' +
        '<div class="case-head">' +
        '<span class="case-ic">' + icon(c.icon) + '</span>' +
        '<div class="case-title">' +
        '<span class="case-rank">🏆 케이스 ' + c.no + ' · ' + esc(c.badge) + '</span><span class="badge amber">공개 기준 분석 예시 · 시뮬레이션 케이스</span>' +
        '<h4>' + esc(c.title) + '</h4>' +
        '<div class="case-tag">' + esc(c.tagline) + '</div>' +
        '</div>' +
        '<div class="case-actions">' +
        '<span class="pill-note warn">참고용 예시 · 수익 보장 아님</span>' +
        '<button type="button" class="btn primary" data-action="load-case" data-case="' + c.id + '">' + icon('ic-calc') + '이 케이스 계산기에 불러오기</button>' +
        '</div></div>' +
        '<div class="case-meta-row">' + c.meta.map(function (x) { return '<span class="case-meta-chip"><b>' + esc(x.k) + '</b> ' + esc(x.v) + '</span>'; }).join('') + '</div>' +
        '<div class="case-body">' +
        '<div class="case-kpis">' + kpis.map(function (k) {
          return '<div class="case-kpi"><small>' + k.k + '</small><b>' + k.v + '</b><small class="sub">' + k.s + '</small></div>';
        }).join('') + '</div>' +

        '<div class="case-sec"><h5><span class="num">1</span> 추천 사유 · 근거</h5><ul class="tick-list">' + c.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>' +

        '<div class="case-sec"><h5><span class="num">2</span> 입찰 ~ 준공 타임라인</h5><div class="case-timeline">' +
        c.timeline.map(function (t) {
          return '<div class="ct"><div class="ct-when"><b>' + esc(t.phase) + '</b><small>' + esc(t.when) + '</small></div><div class="ct-what">' + esc(t.what) + '</div></div>';
        }).join('') + '</div></div>' +

        '<div class="case-sec"><h5><span class="num">3</span> 전체 자금조달 구조 (자기자본 vs 경락잔금·시설자금)</h5>' +
        '<div class="fin-chip">' +
        '<span>감정가 <b>' + fmtMoney(m.appraisal) + '</b></span>' +
        '<span>낙찰가 <b>' + fmtMoney(m.bid) + '</b> (낙찰가율 ' + fmtPct(m.bidRate) + ')</span>' +
        '<span>경락잔금대출 <b>' + fmtMoney(m.acqLoan) + '</b> (LTV ' + fmtPct(n(s.acqLtv), 0) + ' · 금리 ' + fmtPct(n(s.acqRate)) + ' · ' + fmtNum(s.acqTerm) + '개월)</span>' +
        '<span>시설자금대출 <b>' + fmtMoney(m.facLoan) + '</b> (LTV ' + fmtPct(n(s.facLtv), 0) + ' · 금리 ' + fmtPct(n(s.facRate)) + ' · ' + fmtNum(s.facTerm) + '개월)</span>' +
        '<span>자기자본 총투입 <b>' + fmtMoney(m.equity) + '</b> (비중 ' + fmtPct(m.loanTotal > 0 ? (100 - m.lev) : 100) + ')</span>' +
        '<span>월 원리금 <b>' + fmtMoney(m.debtService) + '</b> (경락 ' + fmtMoney(m.payAcq) + ' + 시설 ' + fmtMoney(m.payFac) + ')</span>' +
        '</div>' +
        '<table class="case-table"><thead><tr><th>자금원</th><th>금액</th><th>비중</th><th>조건</th></tr></thead><tbody>' +
        '<tr><td>자기자본 총투입</td><td>' + fmtExact(m.equity) + '</td><td>' + fmtPct(m.total > 0 ? m.equity / m.total * 100 : 0) + '</td><td>공사·취득 부족분 + 캐리</td></tr>' +
        '<tr><td>경락잔금대출</td><td>' + fmtExact(m.acqLoan) + '</td><td>' + fmtPct(m.total > 0 ? m.acqLoan / m.total * 100 : 0) + '</td><td>낙찰가의 ' + fmtPct(n(s.acqLtv), 0) + ' · 연 ' + fmtPct(n(s.acqRate)) + ' · ' + fmtNum(s.acqTerm) + '개월 원리금균등</td></tr>' +
        '<tr><td>시설자금대출</td><td>' + fmtExact(m.facLoan) + '</td><td>' + fmtPct(m.total > 0 ? m.facLoan / m.total * 100 : 0) + '</td><td>공사·인허가비의 ' + fmtPct(n(s.facLtv), 0) + ' · 연 ' + fmtPct(n(s.facRate)) + ' · ' + fmtNum(s.facTerm) + '개월</td></tr>' +
        '<tr class="tot"><td>합계 (총사업비)</td><td>' + fmtExact(m.total) + '</td><td>100%</td><td>공사기간 이자(캐리) ' + fmtExact(m.carry) + ' 포함</td></tr>' +
        '</tbody></table></div>' +

        '<div class="case-sec case-grid-2">' +
        '<div><h5><span class="num">4</span> 공사비 · 용도변경 · 부대비용 명세</h5>' +
        '<table class="case-table"><thead><tr><th>항목</th><th>규모·단가</th><th>금액</th></tr></thead><tbody>' +
        c.capex.reno.map(function (it) { return '<tr><td>' + esc(it.item) + '</td><td><small>' + esc(it.spec) + '</small></td><td>' + fmtExact(it.amount) + '</td></tr>'; }).join('') +
        '<tr><td><b>리모델링 공사비 소계</b></td><td><small>' + fmtNum(s.area) + '평 × ' + fmtNum(s.capexPerPyeong) + '만원/평</small></td><td><b>' + fmtExact(sumReno) + '</b></td></tr>' +
        c.capex.permit.map(function (it) { return '<tr><td>' + esc(it.item) + '</td><td><small>' + esc(it.spec) + '</small></td><td>' + fmtExact(it.amount) + '</td></tr>'; }).join('') +
        '<tr><td><b>용도변경·인허가 소계</b></td><td><small>설계·허가·감리 포함</small></td><td><b>' + fmtExact(sumPermit) + '</b></td></tr>' +
        '<tr><td>취득세 (' + fmtPct(n(s.acqTaxRate)) + ')</td><td><small>낙찰가 기준</small></td><td>' + fmtExact(m.acqTax) + '</td></tr>' +
        '<tr><td>법무·등기비</td><td><small>등기·법무사 보수</small></td><td>' + fmtExact(m.legal) + '</td></tr>' +
        '<tr><td>중개보수 (' + fmtPct(n(s.brokerRate)) + ')</td><td><small>매입·매각 중개</small></td><td>' + fmtExact(m.broker) + '</td></tr>' +
        '<tr><td>권리·명도비</td><td><small>인수 권리·점유자 협의 버퍼</small></td><td>' + fmtExact(m.rights) + '</td></tr>' +
        '<tr><td>예비비 (' + fmtPct(n(s.contingencyRate)) + ')</td><td><small>(공사+인허가) × ' + fmtPct(n(s.contingencyRate)) + '</small></td><td>' + fmtExact(m.contingency) + '</td></tr>' +
        '<tr><td>공사기간 이자 (캐리)</td><td><small>대출 ' + fmtMoney(m.loanTotal) + ' × ' + fmtNum(m.constructionMonths) + '개월</small></td><td>' + fmtExact(m.carry) + '</td></tr>' +
        '<tr class="tot"><td>총사업비 합계</td><td><small>낙찰가 포함</small></td><td>' + fmtExact(m.total) + '</td></tr>' +
        '</tbody></table></div>' +

        '<div><h5><span class="num">5</span> 전환 후 수익 구조 &amp; 출구전략</h5>' +
        '<table class="case-table case-rent-table"><thead><tr><th>호실·수익원</th><th>전환 용도</th><th>보증금</th><th>월세·월 환산</th></tr></thead><tbody>' +
        c.rentRoll.map(function (r) {
          return '<tr><td>' + esc(r.unit) + (r.area ? ' <small>' + fmtNum(r.area) + '평</small>' : '') + '</td><td><small>' + esc(r.use) + '</small></td><td>' + (r.deposit ? fmtNum(r.deposit) + '만' : '—') + '</td><td>' + fmtNum(r.rent) + '만</td></tr>';
        }).join('') +
        '<tr class="tot"><td>합계</td><td><small>' + esc(c.rentNote.split('·')[0].trim()) + '</small></td><td>' + fmtNum(totalDeposit) + '만</td><td>' + fmtNum(totalRent) + '만</td></tr>' +
        '</tbody></table>' +
        '<div class="mini-note">' + esc(c.rentNote) + '</div>' +
        '<table class="case-table" style="margin-top:8px"><tbody>' +
        '<tr><td>월 순영업소득 (NOI)</td><td>' + fmtExact(m.noi) + ' <small>(연 ' + fmtExact(m.noi * 12) + ')</small></td></tr>' +
        '<tr><td>DSCR (NOI ÷ 월 원리금)</td><td>' + fmtDscr(m.dscr) + '</td></tr>' +
        '<tr><td>연환산 ROE (Cash-on-Cash)</td><td>' + fmtPct(m.roe) + '</td></tr>' +
        '<tr><td>예상 매각가 (Cap Rate ' + fmtPct(m.capRate) + ')</td><td>' + fmtExact(m.value) + '</td></tr>' +
        '<tr><td>매각 순차익 (세전·제비용 후)</td><td>' + fmtExact(m.saleProfit) + ' <small>(' + fmtSignedPct(m.profitRate) + ')</small></td></tr>' +
        '<tr><td>BRRRR 재대출 회수 가능액</td><td>' + fmtExact(m.refiRecover) + ' <small>(투하자본의 ' + fmtPct(m.refiRecoverRate) + ')</small></td></tr>' +
        '</tbody></table></div></div>' +

        '<div class="case-sec"><h5>🔎 벤치마크 프레임 &amp; 리스크 체크</h5>' +
        '<div class="fin-chip">' + c.benchmark.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</div>' +
        '<ul class="tick-list">' + c.risk.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="case-note">※ 위 수치는 모두 공개 기준 가정과 입력값으로 계산한 참고 예시(세전·정액 가정)이며 실제 물건·시세·대출·인허가 결과와 다를 수 있습니다. 원금·수익을 보장하지 않으며 투자 권유가 아닙니다. 실제 입찰 전 대법원 경매정보(courtauction.go.kr)·토지이음(eum.go.kr)·등기부등본·건축물대장·은행에서 직접 확인하세요.</div>' +
        '</div></article>';
      return html;
    }).join('');
  }

  function renderKrPatterns() {
    var el = $('krPatterns');
    if (!el) return;
    el.innerHTML = KR_PATTERNS.map(function (p) {
      return '<div class="kp-card"><span class="kp-ic">' + icon(p.icon) + '</span><b>' + esc(p.title) + '</b><p>' + esc(p.desc) + '</p>' +
        '<div class="kp-meta">' + p.meta.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div></div>';
    }).join('');
  }

  /* ============================================================
   * 12. 렌더 — 계산기
   * ============================================================ */
  function syncCalcInputs() {
    var els = document.querySelectorAll('[data-bind]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], key = el.getAttribute('data-bind');
      var v = state.deal[key];
      if (typeof v !== 'number' || !isFinite(v)) v = 0;
      el.value = (el.getAttribute('data-kind') === 'range') ? clamp(v, n(el.min), n(el.max)) : v;
    }
    // 유찰 chips active
    var chips = document.querySelectorAll('#failChips .mini-chip');
    for (var j = 0; j < chips.length; j++) {
      chips[j].classList.toggle('active', n(chips[j].getAttribute('data-fail')) === n(state.deal.failCount) && Math.abs(n(state.deal.bidRate) - FAIL_RATES[n(chips[j].getAttribute('data-fail'))]) < 0.05);
    }
  }

  function updateOutputs(m) {
    var outs = document.querySelectorAll('[data-out]');
    for (var i = 0; i < outs.length; i++) {
      var k = outs[i].getAttribute('data-out');
      outs[i].textContent = outText(k, m);
    }
  }

  function outText(k, m) {
    switch (k) {
      case 'appraisal': return fmtMoney(m.appraisal);
      case 'bidRate': return fmtPct(m.bidRate, 1);
      case 'rightsCost': return fmtMoney(m.rights);
      case 'acqTaxRate': return fmtPct(m.acqTaxRate, 1);
      case 'legalCost': return fmtMoney(m.legal);
      case 'brokerRate': return fmtPct(m.brokerRate, 1);
      case 'area': return fmtNum(m.area) + '평';
      case 'capexPerPyeong': return fmtNum(m.capexPerPyeong) + '만원/평';
      case 'permitCost': return fmtMoney(m.permit);
      case 'contingencyRate': return fmtPct(m.contingencyRate, 1);
      case 'constructionMonths': return fmtNum(m.constructionMonths) + '개월';
      case 'acqLtv': return fmtPct(m.acqLtv, 0);
      case 'acqRate': return fmtPct(m.acqRate, 1);
      case 'acqTerm': return fmtNum(m.acqTerm) + '개월';
      case 'facLtv': return fmtPct(m.facLtv, 0);
      case 'facRate': return fmtPct(m.facRate, 1);
      case 'facTerm': return fmtNum(m.facTerm) + '개월';
      case 'monthlyRent': return fmtMoney(m.monthlyRent);
      case 'vacancyRate': return fmtPct(m.vacancyRate, 1);
      case 'opexRate': return fmtPct(m.opexRate, 1);
      case 'capRate': return fmtPct(m.capRate, 1);
      case 'refiLtv': return fmtPct(m.refiLtv, 0);
      case 'refiRate': return fmtPct(m.refiRate, 1);
      default: return '';
    }
  }

  function renderCalcResults(m) {
    var box = $('calcResults');
    if (!box) return;
    var cfCls = m.cfads >= 0 ? 'ok' : 'bad';
    var vCls = (m.dscr >= 1.25 && m.cfads > 0) ? 'ok' : ((m.dscr >= 1 && m.cfads >= 0) ? 'warn' : 'bad');
    var vTxt = vCls === 'ok' ? '✅ 상환 여력 양호 — DSCR ' + fmtDscr(m.dscr) + ', 월 흑자 ' + fmtMoneySigned(m.cfads)
      : (vCls === 'warn' ? '⚠️ 상환 여력 보통 — DSCR ' + fmtDscr(m.dscr) + '. 스트레스 테스트를 확인하세요.'
        : '⛔ 상환 여력 부족 — DSCR ' + fmtDscr(m.dscr) + '. 대출·임대·공사비 가정을 재점검하세요.');
    box.innerHTML =
      '<h3>' + icon('ic-target') + '실시간 결과</h3>' +
      '<div class="cr-sub">현재 시나리오 · ' + fmtNum(m.area) + '평 · 낙찰가율 ' + fmtPct(m.bidRate) + ' · Cap Rate ' + fmtPct(m.capRate) + '</div>' +
      '<div class="cr-hero"><small>총사업비 (총투입비)</small><b id="crTotal">' + fmtMoney(m.total) + '</b>' +
      '<span>자기자본 ' + fmtMoney(m.equity) + ' · 대출 ' + fmtMoney(m.loanTotal) + ' (' + fmtPct(m.lev) + ')</span></div>' +
      '<div class="cr-rows">' +
      '<div class="cr-row"><span>낙찰가 (감정가의 ' + fmtPct(m.bidRate) + ')</span><b>' + fmtMoney(m.bid) + '</b></div>' +
      '<div class="cr-row"><span>취득세·법무·중개·명도</span><b>' + fmtMoney(m.acqCosts) + '</b></div>' +
      '<div class="cr-row"><span>리모델링 공사비</span><b>' + fmtMoney(m.reno) + '</b></div>' +
      '<div class="cr-row"><span>용도변경·인허가·설계비</span><b>' + fmtMoney(m.permit) + '</b></div>' +
      '<div class="cr-row"><span>예비비 · 공사기간 이자</span><b>' + fmtMoney(m.contingency + m.carry) + '</b></div>' +
      '<div class="cr-row big"><span>자기자본 총투입</span><b id="crEquity">' + fmtMoney(m.equity) + '</b></div>' +
      '<div class="cr-row"><span>월 원리금 상환액</span><b>' + fmtMoney(m.debtService) + '</b></div>' +
      '<div class="cr-row big ' + cfCls + '"><span>월 순현금흐름</span><b id="crCF">' + fmtMoneySigned(m.cfads) + '</b></div>' +
      '<div class="cr-row"><span>DSCR <span class="tag ' + (m.dscr >= 1 ? 'ok' : 'bad') + '">' + (m.dscr >= 1 ? '1.0 이상' : '1.0 미만') + '</span></span><b id="crDscr">' + fmtDscr(m.dscr) + '</b></div>' +
      '<div class="cr-row big"><span>연환산 ROE (Cash-on-Cash)</span><b id="crRoe">' + fmtPct(m.roe) + '</b></div>' +
      '<div class="cr-row"><span>예상 매각가 (Cap Rate ' + fmtPct(m.capRate) + ')</span><b id="crValue">' + fmtMoney(m.value) + '</b></div>' +
      '<div class="cr-row big ' + (m.saleProfit >= 0 ? 'ok' : 'bad') + '"><span>매각 순차익 (세전)</span><b id="crProfit">' + fmtMoneySigned(m.saleProfit) + '</b></div>' +
      '<div class="cr-row"><span>BRRRR 재대출 회수 가능액</span><b id="crRefi">' + fmtMoneySigned(m.refiRecover) + '</b></div>' +
      '</div>' +
      '<div class="cr-verdict ' + vCls + '">' + vTxt + '</div>' +
      '<div class="mini-note">※ 참고 시뮬레이션(세전·정액 가정). 실제 대출 한도·금리·세금·인허가와 다를 수 있습니다.</div>';

    var bidOut = $('calcBidOut');
    if (bidOut) bidOut.innerHTML = '예상 낙찰가 <b>' + fmtMoney(m.bid) + '</b> · 감정가 ' + fmtMoney(m.appraisal) + ' × ' + fmtPct(m.bidRate) + ' (유찰 ' + fmtNum(m.failCount) + '회 가정)';
    var note = $('capexNote');
    if (note) note.innerHTML = '리모델링 ' + fmtNum(m.area) + '평 × ' + fmtNum(m.capexPerPyeong) + '만원 = <b>' + fmtMoney(m.reno) + '</b> · 인허가 ' + fmtMoney(m.permit) + ' · 예비비 ' + fmtMoney(m.contingency) + ' · 총 공사·전환 ' + fmtMoney(m.reno + m.permit + m.contingency);
  }

  /* ============================================================
   * 13. 렌더 — 자금조달 비교
   * ============================================================ */
  function renderFinancing(m) {
    if (!$('finMatrix')) return;
    var results = STRUCTURES.map(function (s) { return computeStructure(state.deal, s); });
    var bestId = null, bestRoe = -1e9;
    results.forEach(function (r) {
      if (r.dscr >= 1 && r.roe > bestRoe) { bestRoe = r.roe; bestId = r.id; }
    });
    if (bestId === null) { results.forEach(function (r) { if (r.roe > bestRoe) { bestRoe = r.roe; bestId = r.id; } }); }
    results.forEach(function (r) { r.best = (r.id === bestId); });

    $('finMatrix').innerHTML = results.map(function (r) {
      return '<div class="fin-card' + (r.best ? ' best' : '') + '" data-struct-card="' + r.id + '">' +
        '<div class="fc-top">' + icon(r.icon) + '<b>' + r.num + ' ' + esc(r.name) + '</b></div>' +
        (r.best ? '<span class="fc-best-badge">현재 조건 ROE 최고</span>' : '') +
        '<div class="fc-desc">' + esc(r.desc) + '</div>' +
        '<div class="fc-rows">' +
        '<div class="fr"><span>내 자기자본</span><b data-f="equity">' + fmtMoney(r.equity) + '</b></div>' +
        '<div class="fr"><span>총 대출</span><b data-f="loan">' + fmtMoney(r.loanTotal) + '</b></div>' +
        '<div class="fr"><span>월 원리금</span><b data-f="ds">' + fmtMoney(r.debtService) + '</b></div>' +
        '<div class="fr"><span>월 순현금흐름</span><b data-f="cf" class="' + (r.cfads >= 0 ? 'pos' : 'neg') + '">' + fmtMoneySigned(r.cfads) + '</b></div>' +
        '<div class="fr"><span>DSCR</span><b data-f="dscr">' + fmtDscr(r.dscr) + '</b></div>' +
        '<div class="fr"><span>연환산 ROE</span><b data-f="roe">' + fmtPct(r.roe) + '</b></div>' +
        '<div class="fr"><span>첫해 이자부담</span><b data-f="int">' + fmtMoney(r.firstYearInterest) + '</b></div>' +
        '</div>' +
        '<div class="fc-note">' + esc(r.note) + (r.extraNote ? '<br>' + esc(r.extraNote) : '') + '</div>' +
        '<button type="button" class="btn ' + (r.best ? 'primary' : 'outline') + ' sm" data-action="apply-structure" data-struct="' + r.id + '">이 구조 계산기에 적용</button>' +
        '</div>';
    }).join('');

    var tbl = '<thead><tr><th>구조</th><th>대출 구성</th><th>총 대출</th><th>내 자기자본</th><th>월 원리금</th><th>월 순현금흐름</th><th>DSCR</th><th>연환산 ROE</th><th>첫해 이자부담</th></tr></thead><tbody>' +
      results.map(function (r) {
        return '<tr' + (r.best ? ' class="hl"' : '') + '><td>' + r.num + ' ' + esc(r.name) + (r.best ? ' <span class="badge em">최고</span>' : '') + '<br><small>' + esc(r.loanText) + '</small></td>' +
          '<td style="text-align:left"><small>' + esc(r.loanText) + '</small></td>' +
          '<td>' + fmtMoney(r.loanTotal) + '</td><td><b>' + fmtMoney(r.equity) + '</b></td><td>' + fmtMoney(r.debtService) + '</td>' +
          '<td class="' + (r.cfads >= 0 ? 'pos' : 'neg') + '"><b>' + fmtMoneySigned(r.cfads) + '</b></td><td>' + fmtDscr(r.dscr) + '</td>' +
          '<td><b>' + fmtPct(r.roe) + '</b></td><td>' + fmtMoney(r.firstYearInterest) + '</td></tr>';
      }).join('') + '</tbody>';
    $('finTable').innerHTML = tbl;
  }

  /* ============================================================
   * 14. 렌더 — 용도변경 & 공사비
   * ============================================================ */
  function currentConversion() {
    for (var i = 0; i < CONVERSIONS.length; i++) if (CONVERSIONS[i].id === state.zoneConv) return CONVERSIONS[i];
    return CONVERSIONS[0];
  }

  function renderZoning() {
    if (!$('zoneChips')) return;
    var area = Math.max(1, n(state.zoneArea) || n(state.deal.area) || 1);
    var chips = $('zoneChips');
    chips.innerHTML = CONVERSIONS.map(function (c) {
      return '<button type="button" class="mini-chip' + (c.id === state.zoneConv ? ' active' : '') + '" data-action="zone-conv" data-conv="' + c.id + '">' + esc(c.from) + ' → ' + esc(c.to.split('(')[0]) + '</button>';
    }).join('');
    var za = $('zoneArea');
    if (za && document.activeElement !== za) za.value = area;

    var c = currentConversion();
    var low = c.cost[0] * area, high = c.cost[1] * area, mid = Math.round((c.cost[0] + c.cost[1]) / 2);
    $('zoneResult').innerHTML =
      '<h4>' + icon(c.icon) + ' ' + esc(c.from) + ' → ' + esc(c.to) + '</h4>' +
      '<div class="zr-desc"><b>' + esc(c.useClass) + '</b> — ' + esc(c.desc) + '</div>' +
      '<div class="zone-kpis">' +
      '<div class="zone-kpi"><small>평당 공사비 범위</small><b>' + fmtNum(c.cost[0]) + '~' + fmtNum(c.cost[1]) + '만원/평</b></div>' +
      '<div class="zone-kpi"><small>예상 총 공사비 (' + fmtNum(area) + '평)</small><b>' + fmtMoney(low) + ' ~ ' + fmtMoney(high) + '</b></div>' +
      '<div class="zone-kpi"><small>평균 단가 (반영용)</small><b>약 ' + fmtNum(mid) + '만원/평</b></div>' +
      '<div class="zone-kpi"><small>예상 기간</small><b>' + esc(c.weeks) + '</b></div>' +
      '</div>' +
      '<ol class="zone-steps">' + c.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';

    var checks = state.zoningChecks[c.id] || {};
    var done = 0;
    $('zoneChecks').innerHTML = c.checks.map(function (txt, i) {
      var on = !!checks[i]; if (on) done++;
      return '<label class="check-item' + (on ? ' done' : '') + '"><input type="checkbox" data-zone-check="1" data-conv="' + c.id + '" data-idx="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(txt) + '</span></label>';
    }).join('');
    $('zoneProgressText').textContent = '체크리스트 ' + done + '/' + c.checks.length + ' 완료';
    $('zoneProgressBar').style.width = (c.checks.length ? (done / c.checks.length * 100) : 0) + '%';

    $('zoneTable').innerHTML = '<thead><tr><th>전환 유형</th><th>용도 구분</th><th>평당 공사비</th><th>예상 기간</th><th>핵심 확인</th></tr></thead><tbody>' +
      CONVERSIONS.map(function (x) {
        return '<tr' + (x.id === state.zoneConv ? ' class="hl"' : '') + '><td>' + esc(x.from) + ' → ' + esc(x.to) + '</td><td style="text-align:left"><small>' + esc(x.useClass) + '</small></td>' +
          '<td>' + fmtNum(x.cost[0]) + '~' + fmtNum(x.cost[1]) + '만원/평</td><td>' + esc(x.weeks) + '</td><td style="text-align:left"><small>' + esc(x.checks[0]) + '</small></td></tr>';
      }).join('') + '</tbody>';
  }

  /* ============================================================
   * 15. 렌더 — 플레이북
   * ============================================================ */
  function renderPlaybook(m) {
    var wrap = $('playbookList');
    if (!wrap) return;
    var groups = [
      { key: 'global', title: '🌍 글로벌 밸류애드 프레임워크 — BRRRR · 70% ARV · HMO · Permitted Development · 空き家再生 · 収益改善リノベーション · Adaptive Reuse · Green Retrofit' },
      { key: 'kr', title: '🇰🇷 한국형 경매 리포지셔닝 프레임워크 — 층별 MD 믹스 · 명도·권리 버퍼 · 유찰 경로 · 토지 밸류업 · 출구전략' }
    ];
    var html = '';
    groups.forEach(function (g) {
      html += '<h4 class="pb-section-title" style="grid-column:1/-1">' + esc(g.title) + '</h4>';
      PLAYBOOK.filter(function (p) { return p.group === g.key; }).forEach(function (p) {
        var live = p.liveFn ? '<div class="pb-live">📈 ' + esc(p.liveFn(m)) + '</div>' : '';
        var applyBtn = p.apply ? '<button type="button" class="btn ' + (p.apply.action === 'apply-structure' ? 'primary' : 'outline') + ' sm" data-action="' + p.apply.action + '"' +
          (p.apply.struct ? ' data-struct="' + p.apply.struct + '"' : '') +
          (p.apply.case ? ' data-case="' + p.apply.case + '"' : '') +
          (p.apply.tab ? ' data-tab="' + p.apply.tab + '"' : '') +
          '>' + esc(p.apply.label) + '</button>' : '';
        html += '<article class="pb-card" data-pb-card="' + p.id + '">' +
          '<div class="pb-head"><span class="pb-ic">' + icon(p.icon) + '</span><div><h4>' + esc(p.title) + '</h4><span class="pb-origin">' + esc(p.origin) + '</span></div></div>' +
          '<p>' + esc(p.body) + '</p>' +
          '<div class="pb-formula">🧮 ' + esc(p.formula) + '</div>' +
          '<ol class="pb-steps">' + p.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
          live +
          '<div class="pb-foot">' + p.foot.map(function (f) { return '<span class="pill-note">' + esc(f) + '</span>'; }).join('') + applyBtn + '</div>' +
          '</article>';
      });
    });
    wrap.innerHTML = html;
  }

  /* ============================================================
   * 16. 렌더 — 관심 물건 분석기
   * ============================================================ */
  function scoreMetrics(m) {
    var sDiscount = clamp((1 - m.bidRate / 100) * 50, 0, 30);
    var sYield = clamp(m.yoc / 8 * 25, 0, 25);
    var sDscr = clamp((m.dscr - 0.8) / 0.8 * 20, 0, 20);
    var sSpread = clamp(m.profitRate / 40 * 25, 0, 25);
    var total = Math.round(clamp(sDiscount + sYield + sDscr + sSpread, 0, 100));
    var grade = total >= 75 ? 'A+' : (total >= 60 ? 'A' : (total >= 45 ? 'B' : (total >= 30 ? 'C' : 'D')));
    return { total: total, grade: grade, parts: { discount: sDiscount, yield: sYield, dscr: sDscr, spread: sSpread } };
  }
  function gradeClass(g) { return g === 'A+' ? 'ap' : (g === 'A' ? 'a' : (g === 'B' ? 'b' : (g === 'C' ? 'c' : 'd'))); }

  function buildDealFromItem(it) {
    var raw = it.raw || {};
    var appraisal = Math.max(1, n(raw.appraisal));
    var bid = Math.max(0, n(raw.bid));
    var area = Math.max(1, n(raw.area));
    var capex = Math.max(0, n(raw.capexPerPyeong));
    var permit = raw.permitCost != null && raw.permitCost !== '' ? Math.max(0, n(raw.permitCost)) : Math.round(area * capex * 0.08);
    return deal({
      name: it.name || '관심 물건',
      appraisal: appraisal,
      bidRate: clamp(bid / appraisal * 100, 0, 200),
      failCount: 0,
      rightsCost: Math.round(bid * 0.02 / 100) * 100,
      acqTaxRate: 4.6, legalCost: 700, brokerRate: 0.9,
      area: area, capexPerPyeong: capex, permitCost: permit, contingencyRate: 8, constructionMonths: 5,
      acqLtv: 75, acqRate: 4.8, acqTerm: 240, facLtv: 60, facRate: 5.2, facTerm: 120,
      monthlyRent: Math.max(0, n(raw.monthlyRent)), vacancyRate: 8, opexRate: 15, capRate: 6.5, refiLtv: 70, refiRate: 4.5
    });
  }

  function renderAnalyzer() {
    if (!$('itemList')) return;
    $('itemCount').textContent = state.items.length + '건';
    if (!state.items.length) {
      $('itemList').innerHTML = '<tbody><tr><td style="text-align:center;color:#94a3b8;padding:18px">아직 저장된 관심 물건이 없습니다. 위 입력창에 붙여넣거나 CSV를 올려 분석해 보세요.</td></tr></tbody>';
      return;
    }
    var sorted = state.items.slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
    $('itemList').innerHTML = '<thead><tr><th>물건명</th><th>감정가</th><th>낙찰가 (율)</th><th>면적</th><th>월 임대</th><th>총사업비</th><th>월 CF</th><th>ROE</th><th>잠재력 점수</th><th>불러오기</th></tr></thead><tbody>' +
      sorted.map(function (it) {
        var d = buildDealFromItem(it), m = computeMetrics(d), sc = scoreMetrics(m);
        return '<tr data-item-row="' + esc(it.id) + '"><td><b>' + esc(it.name) + '</b><br><small>' + (it.createdAt ? esc(String(it.createdAt).slice(0, 10)) : '') + '</small></td>' +
          '<td>' + fmtMoney(m.appraisal) + '</td><td>' + fmtMoney(m.bid) + ' <small>(' + fmtPct(m.bidRate, 0) + ')</small></td>' +
          '<td>' + fmtNum(m.area) + '평</td><td>' + fmtMoney(m.monthlyRent) + '</td><td>' + fmtMoney(m.total) + '</td>' +
          '<td class="' + (m.cfads >= 0 ? 'pos' : 'neg') + '">' + fmtMoneySigned(m.cfads) + '</td><td>' + fmtPct(m.roe) + '</td>' +
          '<td><span class="score-badge ' + gradeClass(sc.grade) + '">' + sc.grade + ' · ' + sc.total + '점</span></td>' +
          '<td><button type="button" class="btn primary sm" data-action="load-item" data-item="' + esc(it.id) + '">불러오기</button> ' +
          '<button type="button" class="btn ghost sm" data-action="delete-item" data-item="' + esc(it.id) + '" aria-label="삭제">✕</button></td></tr>';
      }).join('') + '</tbody>';
  }

  function parseLines(text) {
    var out = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var s = line.trim();
      if (!s || s.charAt(0) === '#') return;
      var parts;
      if (s.indexOf('|') >= 0) parts = s.split('|');
      else parts = s.split(',');
      parts = parts.map(function (p) { return String(p).trim().replace(/^["']|["']$/g, '').trim(); });
      if (!parts.length) return;
      if (/감정가|appraisal/i.test(parts[0]) || /감정가/.test(s) && !/\d/.test(parts[1] || '')) return; // 헤더
      if (parts.length < 5) return;
      var name = parts[0] || '이름 없음';
      var appraisal = Number(String(parts[1]).replace(/[^0-9.\-]/g, ''));
      var bid = Number(String(parts[2]).replace(/[^0-9.\-]/g, ''));
      var area = Number(String(parts[3]).replace(/[^0-9.\-]/g, ''));
      var capex = Number(String(parts[4]).replace(/[^0-9.\-]/g, ''));
      var rent = parts.length > 5 ? Number(String(parts[5] || '0').replace(/[^0-9.\-]/g, '')) : 0;
      var permitRaw = parts.length > 6 ? String(parts[6] || '').replace(/[^0-9.\-]/g, '') : '';
      var permitCost = permitRaw === '' ? null : Number(permitRaw);
      if (!isFinite(appraisal) || !isFinite(bid) || !isFinite(area) || !isFinite(capex) || appraisal <= 0 || area <= 0) return;
      if (!isFinite(rent)) rent = 0;
      if (permitCost !== null && !isFinite(permitCost)) permitCost = null;
      out.push({ name: name, raw: { appraisal: appraisal, bid: bid, area: area, capexPerPyeong: capex, monthlyRent: rent, permitCost: permitCost } });
    });
    return out;
  }

  function analyzePaste() {
    var msg = $('analyzeMsg');
    var txt = $('pasteBox').value;
    var parsed = parseLines(txt);
    if (!parsed.length) {
      msg.innerHTML = '⚠️ 분석할 물건이 없습니다. 한 줄에 <b>이름|감정가(만원)|낙찰가(만원)|면적(평)|평당공사비(만원)|월임대료(만원)|인허가비(선택)</b> 순서로 입력하거나 쉼표로 구분해 주세요.';
      return;
    }
    var added = 0;
    parsed.forEach(function (p, i) {
      var tmp = { name: p.name, raw: p.raw };
      var m = computeMetrics(buildDealFromItem(tmp));
      var sc = scoreMetrics(m);
      state.items.unshift({
        id: 'it' + Date.now() + '_' + i, name: p.name, raw: p.raw,
        score: sc.total, grade: sc.grade, createdAt: todayStr()
      });
      added++;
    });
    if (state.items.length > 30) state.items = state.items.slice(0, 30);
    saveState(true);
    renderAnalyzer();
    msg.innerHTML = '✅ ' + added + '건을 분석해 저장했습니다. 점수 높은 순으로 정렬됩니다. 모든 데이터는 이 브라우저에만 저장됩니다.';
    toast(added + '건 분석·저장 완료');
  }

  /* ============================================================
   * 17. 렌더 — 스트레스 테스트
   * ============================================================ */
  function renderStress(m) {
    if (!$('stressA')) return;
    var rateShocks = [0, 0.5, 1.0, 1.5, 2.0];
    var vacShocks = [0, 5, 10, 15];

    function cellA(rs, vs) {
      var d = deepClone(state.deal);
      d.acqRate = n(state.deal.acqRate) + rs;
      d.facRate = n(state.deal.facRate) + rs;
      d.vacancyRate = clamp(n(state.deal.vacancyRate) + vs, 0, 100);
      return computeMetrics(d);
    }
    function cellAClass(roe) { return roe >= 8 ? 'h-em' : (roe >= 4 ? 'h-lime' : (roe >= 0 ? 'h-amber' : 'h-coral')); }

    var htmlA = '<thead><tr><th class="rowh">금리 충격 ↓ / 공실률 충격 →</th>';
    vacShocks.forEach(function (vs) { htmlA += '<th>공실 +' + vs + '%p<br><small>(' + fmtPct(clamp(n(state.deal.vacancyRate) + vs, 0, 100), 0) + ')</small></th>'; });
    htmlA += '</tr></thead><tbody>';
    rateShocks.forEach(function (rs) {
      htmlA += '<tr><th class="rowh">금리 +' + rs.toFixed(1) + '%p</th>';
      vacShocks.forEach(function (vs) {
        var x = cellA(rs, vs);
        htmlA += '<td class="' + cellAClass(x.roe) + (rs === 0 && vs === 0 ? ' base' : '') + '"><b>' + fmtPct(x.roe) + '</b><small>월 ' + fmtMoneySigned(x.cfads) + ' · DSCR ' + fmtDscr(x.dscr) + '</small></td>';
      });
      htmlA += '</tr>';
    });
    htmlA += '</tbody>';
    $('stressA').innerHTML = htmlA;

    // Matrix B: capex overrun x cap rate shock
    var overRuns = [0, 15, 30, 50];
    var capShocks = [-1.0, -0.5, 0, 0.5, 1.0];
    function cellB(ov, cs) {
      var d = deepClone(state.deal);
      d.capexPerPyeong = n(state.deal.capexPerPyeong) * (1 + ov / 100);
      d.capRate = Math.max(2, n(state.deal.capRate) + cs);
      return computeMetrics(d);
    }
    function cellBClass(pr) { return pr >= 25 ? 'h-em' : (pr >= 10 ? 'h-lime' : (pr >= 0 ? 'h-amber' : 'h-coral')); }
    var htmlB = '<thead><tr><th class="rowh">공사비 오버런 ↓ / Cap Rate 변동 →</th>';
    capShocks.forEach(function (cs) {
      var cap = Math.max(2, n(state.deal.capRate) + cs);
      htmlB += '<th>' + (cs === 0 ? '기본 ' : (cs > 0 ? '+' : '') + cs.toFixed(1) + '%p ') + '<br><small>(' + fmtPct(cap) + ')</small></th>';
    });
    htmlB += '</tr></thead><tbody>';
    overRuns.forEach(function (ov) {
      htmlB += '<tr><th class="rowh">공사비 +' + ov + '%</th>';
      capShocks.forEach(function (cs) {
        var x = cellB(ov, cs);
        htmlB += '<td class="' + cellBClass(x.profitRate) + (ov === 0 && cs === 0 ? ' base' : '') + '"><b>' + fmtMoneySigned(x.saleProfit) + '</b><small>차익률 ' + fmtSignedPct(x.profitRate) + ' · ROE ' + fmtPct(x.roe) + '</small></td>';
      });
      htmlB += '</tr>';
    });
    htmlB += '</tbody>';
    $('stressB').innerHTML = htmlB;

    // summary
    var base = m;
    var r1m = cellA(1.0, 0), r2m = cellA(2.0, 0), worst = cellA(2.0, 15), capex15 = cellB(15, 0);
    function ss(cls, label, val, sub) { return '<div class="ss-item ' + cls + '"><small>' + label + '</small><b>' + val + '</b><small>' + sub + '</small></div>'; }
    $('stressSummary').innerHTML =
      ss(base.dscr >= 1.25 ? 'ok' : (base.dscr >= 1 ? 'warn' : 'bad'), '① 기본 시나리오', fmtPct(base.roe), '월 ' + fmtMoneySigned(base.cfads) + ' · DSCR ' + fmtDscr(base.dscr)) +
      ss(r1m.dscr >= 1.25 ? 'ok' : (r1m.dscr >= 1 ? 'warn' : 'bad'), '② 금리 +1.0%p', fmtPct(r1m.roe), '월 ' + fmtMoneySigned(r1m.cfads) + ' · DSCR ' + fmtDscr(r1m.dscr)) +
      ss(r2m.dscr >= 1.25 ? 'ok' : (r2m.dscr >= 1 ? 'warn' : 'bad'), '③ 금리 +2.0%p', fmtPct(r2m.roe), '월 ' + fmtMoneySigned(r2m.cfads) + ' · DSCR ' + fmtDscr(r2m.dscr)) +
      ss(worst.dscr >= 1.25 ? 'ok' : (worst.dscr >= 1 ? 'warn' : 'bad'), '④ 최악: 금리 +2%p & 공실 +15%p', fmtPct(worst.roe), '월 ' + fmtMoneySigned(worst.cfads) + ' · DSCR ' + fmtDscr(worst.dscr)) +
      ss(capex15.profitRate >= 10 ? 'ok' : (capex15.saleProfit >= 0 ? 'warn' : 'bad'), '⑤ 공사비 +15% 오버런 시 매각 순차익', fmtMoneySigned(capex15.saleProfit), '차익률 ' + fmtSignedPct(capex15.profitRate) + ' · ROE ' + fmtPct(capex15.roe));
  }

  /* ============================================================
   * 18. 렌더 — A4 브리프
   * ============================================================ */
  function renderBrief(m) {
    if (!$('printSheet')) return;
    var d = state.deal, memo = state.memo;
    if (!$('memo-location').value) $('memo-location').value = memo.location || '';
    if (!$('memo-author').value) $('memo-author').value = memo.author || '';
    if (!$('memo-strategy').value) $('memo-strategy').value = memo.strategy || '';
    if (!$('memo-date').value) $('memo-date').value = memo.date || todayStr();
    var cur = findCase(state.currentCaseId);
    var timeline = cur ? cur.timeline : GENERIC_TIMELINE;
    var strategy = memo.strategy || (cur ? cur.tagline : '전환 전략 메모를 입력하세요');
    var dateStr = memo.date || todayStr();
    var author = memo.author || '—';
    var loc = memo.location || '지역 메모 없음 (예시 브리프)';

    function row(a, b) { return '<tr><td class="lbl">' + a + '</td><td>' + b + '</td></tr>'; }
    function kv(a, b) { return '<tr><td style="text-align:left">' + a + '</td><td><b>' + b + '</b></td></tr>'; }

    var html = '<div class="ps-head">' +
      '<div class="ps-brand"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-logo"></use></svg><div><b>경매 환골탈태</b><small>투자·리모델링 1페이지 브리프 · Auction Rebirth v1.0</small></div></div>' +
      '<div class="ps-meta">작성일 ' + esc(dateStr) + ' · 작성자 ' + esc(author) + '<br>' + esc(loc) + '</div>' +
      '</div>' +
      '<h2>' + esc(d.name || '경매 물건 전환 브리프') + '</h2>' +
      '<div class="ps-sub">' + esc(strategy) + ' · 참고용 시뮬레이션(세전·정액 가정) · 투자 권유 아님</div>' +

      '<div class="ps-sec"><h3>1. 딜 개요 <span>물건 · 낙찰 · 전환 조건</span></h3><div class="ps-2col">' +
      '<table class="ps-tbl"><tbody>' +
      row('감정가', fmtExact(m.appraisal)) +
      row('유찰 횟수(가정)', fmtNum(m.failCount) + '회 · 최저가율 ' + fmtPct(m.bidRate)) +
      row('낙찰가', '<b>' + fmtExact(m.bid) + '</b>') +
      row('연면적 · 평당 단가', fmtNum(m.area) + '평 · ' + fmtNum(m.capexPerPyeong) + '만원/평') +
      '</tbody></table>' +
      '<table class="ps-tbl"><tbody>' +
      row('리모델링 · 인허가', fmtExact(m.reno) + ' · ' + fmtExact(m.permit)) +
      row('목표 Cap Rate', fmtPct(m.capRate)) +
      row('월 임대료 · 공실 · 운영비', fmtMoney(m.monthlyRent) + ' · ' + fmtPct(m.vacancyRate) + ' · ' + fmtPct(m.opexRate)) +
      row('대출 금리 · 기간', '경락 ' + fmtPct(n(d.acqRate)) + '/' + fmtNum(d.acqTerm) + '개월 · 시설 ' + fmtPct(n(d.facRate)) + '/' + fmtNum(d.facTerm) + '개월') +
      '</tbody></table></div></div>' +

      '<div class="ps-sec"><h3>2. 투자 구조 <span>총사업비 = 낙찰가 + 취득부대 + 공사 + 인허가 + 예비비 + 캐리</span></h3><div class="ps-2col">' +
      '<table class="ps-tbl"><thead><tr><th>취득·부대비용</th><th>금액</th></tr></thead><tbody>' +
      kv('취득세 (' + fmtPct(n(d.acqTaxRate)) + ')', fmtExact(m.acqTax)) +
      kv('법무·등기비', fmtExact(m.legal)) +
      kv('중개보수 (' + fmtPct(n(d.brokerRate)) + ')', fmtExact(m.broker)) +
      kv('권리·명도비', fmtExact(m.rights)) +
      kv('예비비 (' + fmtPct(n(d.contingencyRate)) + ')', fmtExact(m.contingency)) +
      kv('공사기간 이자(캐리 ' + fmtNum(m.constructionMonths) + '개월)', fmtExact(m.carry)) +
      '<tr class="tot"><td style="text-align:left">취득·부대 합계</td><td>' + fmtExact(m.acqCosts + m.contingency + m.carry) + '</td></tr>' +
      '</tbody></table>' +
      '<table class="ps-tbl"><thead><tr><th>자금원</th><th>금액</th></tr></thead><tbody>' +
      kv('자기자본 총투입', '<b>' + fmtExact(m.equity) + '</b> (' + fmtPct(m.total > 0 ? m.equity / m.total * 100 : 0) + ')') +
      kv('경락잔금대출 (LTV ' + fmtPct(n(d.acqLtv), 0) + ')', fmtExact(m.acqLoan)) +
      kv('시설자금대출 (LTV ' + fmtPct(n(d.facLtv), 0) + ')', fmtExact(m.facLoan)) +
      kv('대출 합계 · 비중', fmtExact(m.loanTotal) + ' (' + fmtPct(m.lev) + ')') +
      '<tr class="tot"><td style="text-align:left">총사업비</td><td>' + fmtExact(m.total) + '</td></tr>' +
      '<tr><td style="text-align:left">리모델링 공사비</td><td>' + fmtExact(m.reno) + ' (' + fmtNum(m.area) + '평)</td></tr>' +
      '</tbody></table></div></div>' +

      '<div class="ps-sec"><h3>3. 전환 후 수익 &amp; 출구전략</h3>' +
      '<div class="ps-kpi-row">' +
      '<div class="ps-kpi ' + (m.cfads >= 0 ? 'pos' : 'neg') + '"><small>월 순현금흐름</small><b>' + fmtMoneySigned(m.cfads) + '</b></div>' +
      '<div class="ps-kpi"><small>DSCR</small><b>' + fmtDscr(m.dscr) + '</b></div>' +
      '<div class="ps-kpi ' + (m.roe >= 0 ? 'pos' : 'neg') + '"><small>연환산 ROE</small><b>' + fmtPct(m.roe) + '</b></div>' +
      '<div class="ps-kpi"><small>예상 매각가</small><b>' + fmtMoney(m.value) + '</b></div>' +
      '<div class="ps-kpi ' + (m.saleProfit >= 0 ? 'pos' : 'neg') + '"><small>매각 순차익(세전)</small><b>' + fmtMoneySigned(m.saleProfit) + '</b></div>' +
      '</div>' +
      '<table class="ps-tbl" style="margin-top:4px"><thead><tr><th>월 수익 구조</th><th>금액</th><th>연환산·출구</th><th>금액</th></tr></thead><tbody>' +
      '<tr><td style="text-align:left">월 임대료</td><td>' + fmtExact(m.monthlyRent) + '</td><td style="text-align:left">연 NOI</td><td>' + fmtExact(m.noi * 12) + '</td></tr>' +
      '<tr><td style="text-align:left">유효임대수입 (공실 ' + fmtPct(m.vacancyRate) + ' 반영)</td><td>' + fmtExact(m.egi) + '</td><td style="text-align:left">예상 매각가 (Cap ' + fmtPct(m.capRate) + ')</td><td>' + fmtExact(m.value) + '</td></tr>' +
      '<tr><td style="text-align:left">운영비 (' + fmtPct(m.opexRate) + ')</td><td>−' + fmtExact(m.opex) + '</td><td style="text-align:left">매각 제비용</td><td>' + fmtExact(m.saleCost) + '</td></tr>' +
      '<tr><td style="text-align:left">순영업소득 (NOI)</td><td><b>' + fmtExact(m.noi) + '</b></td><td style="text-align:left">BRRRR 재대출 회수 가능액</td><td><b>' + fmtExact(m.refiRecover) + '</b> (' + fmtPct(m.refiRecoverRate) + ')</td></tr>' +
      '<tr><td style="text-align:left">월 원리금 상환</td><td>−' + fmtExact(m.debtService) + '</td><td style="text-align:left">총사업비 대비 NOI 수익률</td><td>' + fmtPct(m.yoc) + '</td></tr>' +
      '</tbody></table></div>' +

      '<div class="ps-sec"><h3>4. 전환 전략 · 타임라인 <span>' + (cur ? '케이스 ' + cur.no + ' 기반' : '표준 타임라인') + '</span></h3>' +
      '<div class="ps-timeline">' + timeline.map(function (t) {
        return '<div class="pt"><b>' + esc(t.phase) + '</b><small>' + esc(t.when) + '</small><small>' + esc(t.what.length > 46 ? t.what.slice(0, 46) + '…' : t.what) + '</small></div>';
      }).join('') + '</div></div>' +

      '<div class="ps-sec"><h3>5. 실사 체크리스트 <span>입찰 전 직접 확인</span></h3>' +
      '<ol class="ps-checklist">' +
      '<li>등기부등본 갑·을구 — 소유권·근저당·가압류·경매기입</li>' +
      '<li>인수 권리 — 대항력 임차인·유치권·법정지상권·지상물</li>' +
      '<li>현황조사서·임차인 보증금·배당요구 내역</li>' +
      '<li>현장 실사 2회 — 점유·누수·위반 증축·주변 공실</li>' +
      '<li>건축물대장 — 용도·구조·면적·위반건축물 여부</li>' +
      '<li>토지이음(eum.go.kr) — 용도지역·건폐율·용적률·개발행위</li>' +
      '<li>지자체 건축과·소방서 인허가 사전 상담</li>' +
      '<li>대법원 경매정보(courtauction.go.kr) — 기일·최저가·권리</li>' +
      '<li>대출 은행 — 경락잔금·시설자금 한도·금리 확인</li>' +
      '<li>취득세·보유세·양도소득세·부가세 세무 검토</li>' +
      '<li>주차장법 부설주차·도로 접면·맹지 여부</li>' +
      '<li>출구전략 — 주변 시세·임대료·공실률·매각 기간</li>' +
      '</ol></div>' +

      '<div class="ps-disclaimer">⚠️ 본 브리프는 입력값과 공개 기준 가정으로 계산한 참고용 시뮬레이션이며 실제 시세·대출 한도·금리·세금·인허가 결과와 다를 수 있습니다. 원금과 수익을 보장하지 않으며 투자 권유·법률·세무·감정평가 자문이 아닙니다. 실제 입찰 전 대법원 경매정보(courtauction.go.kr)·토지이음(eum.go.kr)·등기부등본·건축물대장·은행·관할 지자체에서 직접 확인하세요. · 경매 환골탈태(Auction Rebirth) v1.0 · 외부 전송 0건 · ' + esc(dateStr) + '</div>';
    $('printSheet').innerHTML = html;
  }

  /* ============================================================
   * 19. 렌더 — 변경 로그
   * ============================================================ */
  function renderChangelog() {
    var el = $('changelogList');
    if (!el) return;
    el.innerHTML = CHANGELOG.map(function (c) {
      return '<div class="cl-item' + (c.pending ? ' pending' : '') + '">' +
        '<div class="cl-head"><span class="cl-ver">' + esc(c.version) + '</span><span class="cl-date">' + esc(c.date) + '</span>' +
        '<span class="badge ' + (c.pending ? 'amber' : 'violet') + '">' + esc(c.type) + '</span></div>' +
        '<ul class="cl-items">' + c.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
  }

  /* ============================================================
   * 20. 전체 렌더 · 탭 · 토스트
   * ============================================================ */
  var currentTab = 'dashboard';
  function renderLive() {
    var m = computeMetrics(state.deal);
    renderQuickbar(m);
    renderHeroSummary(m);
    renderDashboard(m);
    updateOutputs(m);
    renderCalcResults(m);
    renderFinancing(m);
    renderStress(m);
    renderBrief(m);
    renderPlaybook(m);
  }

  function renderAll() {
    var m = computeMetrics(state.deal);
    syncCalcInputs();
    renderQuickbar(m);
    renderHeroSummary(m);
    renderDashboard(m);
    updateOutputs(m);
    renderCalcResults(m);
    renderFinancing(m);
    renderZoning();
    renderPlaybook(m);
    renderAnalyzer();
    renderStress(m);
    renderBrief(m);
  }

  function switchTab(tab) {
    var found = false;
    var btns = document.querySelectorAll('#tabbar .tab-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === tab;
      btns[i].classList.toggle('active', on);
      if (on) found = true;
    }
    if (!found) return;
    currentTab = tab;
    var panels = document.querySelectorAll('.tab-panel');
    for (var j = 0; j < panels.length; j++) panels[j].classList.toggle('active', panels[j].getAttribute('data-panel') === tab);
    state.tab = tab;
    saveState();
    if (tab === 'cases') renderCases();
    var panel = document.getElementById('panel-' + tab);
    if (panel) {
      var top = panel.getBoundingClientRect().top + window.pageYOffset - (64 + 58);
      window.scrollTo({ top: Math.max(0, top) });
    }
  }

  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function applyCaseLoad(id) {
    var c = findCase(id);
    if (!c) return;
    state.deal = deepClone(c.state);
    state.currentCaseId = id;
    state.zoneArea = c.state.area;
    saveState(true);
    renderAll();
    switchTab('calc');
    toast('케이스 ' + c.no + '「' + c.badge + '」를 계산기에 불러왔습니다');
  }

  function applyStructure(id) {
    var s = null;
    for (var i = 0; i < STRUCTURES.length; i++) if (STRUCTURES[i].id === id) s = STRUCTURES[i];
    if (!s) return;
    var keys;
    if (s.bridge) {
      var b = s.bridge;
      state.deal.acqLtv = Math.round(b.acqLtv * 100);
      state.deal.facLtv = Math.round(b.facLtv * 100);
      state.deal.acqRate = b.bridgeRate;
      state.deal.facRate = b.bridgeRate;
      state.deal.acqTerm = 12;
      state.deal.facTerm = 12;
      state.deal.refiLtv = Math.round(b.refiLtv * 100);
      state.deal.refiRate = b.refiRate;
      toast('브릿지 구조 적용 — 공사 후 재대출(재감정가 70%, ' + b.refiRate + '%) 가정을 확인하세요');
    } else {
      keys = s.over;
      for (var k in keys) state.deal[k] = keys[k];
      toast(s.num + ' ' + s.name + ' 구조를 계산기에 적용했습니다');
    }
    state.currentCaseId = null;
    syncCalcInputs();
    saveState(true);
    renderAll();
    switchTab('calc');
  }

  function loadItem(id) {
    var it = null;
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) it = state.items[i];
    if (!it) return;
    state.deal = buildDealFromItem(it);
    state.currentCaseId = null;
    syncCalcInputs();
    saveState(true);
    renderAll();
    switchTab('calc');
    toast('「' + it.name + '」을 계산기에 불러왔습니다');
  }

  /* ============================================================
   * 21. 이벤트
   * ============================================================ */
  function onBindInput(e) {
    var el = e.target;
    var key = el.getAttribute && el.getAttribute('data-bind');
    if (!key) return;
    var v = Number(el.value); if (!isFinite(v)) v = 0;
    if (v < 0) v = 0;
    state.deal[key] = v;
    state.currentCaseId = null;
    var sibs = document.querySelectorAll('[data-bind="' + key + '"]');
    for (var i = 0; i < sibs.length; i++) {
      if (sibs[i] !== el) sibs[i].value = (sibs[i].getAttribute('data-kind') === 'range') ? clamp(v, n(sibs[i].min), n(sibs[i].max)) : v;
    }
    // 유찰 chip 하이라이트
    var chips = document.querySelectorAll('#failChips .mini-chip');
    for (var j = 0; j < chips.length; j++) {
      var fi = chips[j].getAttribute('data-fail');
      chips[j].classList.toggle('active', key === 'bidRate' && Number(fi) === n(state.deal.failCount) && Math.abs(n(state.deal.bidRate) - FAIL_RATES[Number(fi)]) < 0.05);
    }
    saveState();
    renderLive();
  }

  function onClick(e) {
    var tabBtn = e.target.closest ? e.target.closest('.tab-btn') : null;
    if (tabBtn) { switchTab(tabBtn.getAttribute('data-tab')); return; }
    if (e.target.closest && e.target.closest('#btnShare')) { shareApp(); return; }
    if (e.target.id === 'guideModal') { $('guideModal').hidden = true; return; }
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'go-tab') {
      switchTab(el.getAttribute('data-tab'));
    } else if (action === 'load-case') {
      applyCaseLoad(el.getAttribute('data-case'));
    } else if (action === 'apply-structure') {
      applyStructure(el.getAttribute('data-struct'));
    } else if (action === 'reset-calc') {
      state.deal = deepClone(DEFAULT_DEAL);
      state.currentCaseId = 'c1';
      state.zoneArea = DEFAULT_DEAL.area;
      saveState(true);
      renderAll();
      toast('계산기를 기본 예시(케이스 1)로 초기화했습니다');
    } else if (action === 'fail-chip') {
      var f = Number(el.getAttribute('data-fail'));
      state.deal.failCount = f;
      state.deal.bidRate = FAIL_RATES[f];
      state.currentCaseId = null;
      syncCalcInputs();
      saveState(true);
      renderAll();
      toast(f + '회 유찰 가정 — 최저가율 ' + FAIL_RATES[f] + '% 적용');
    } else if (action === 'font') {
      var fs = el.getAttribute('data-fs') === '1' ? 1 : 0;
      state.fs = fs; saveState();
      applyFont();
    } else if (action === 'open-guide') {
      openGuideModal();
    } else if (action === 'close-guide') {
      $('guideModal').hidden = true;
    } else if (action === 'zone-conv') {
      state.zoneConv = el.getAttribute('data-conv');
      saveState(true);
      renderZoning();
    } else if (action === 'zone-apply') {
      var c = currentConversion();
      var avg = Math.round((c.cost[0] + c.cost[1]) / 2);
      state.deal.capexPerPyeong = avg;
      state.deal.area = Math.max(1, n(state.zoneArea) || state.deal.area);
      state.currentCaseId = null;
      syncCalcInputs();
      saveState(true);
      renderAll();
      toast('「' + c.from + ' → ' + c.to + '」 평균 단가 ' + avg + '만원/평을 계산기에 반영했습니다');
    } else if (action === 'analyze') {
      analyzePaste();
    } else if (action === 'sample-csv') {
      downloadSampleCsv();
    } else if (action === 'clear-items') {
      if (state.items.length && window.confirm('저장된 관심 물건 ' + state.items.length + '건을 모두 지울까요? (이 브라우저에서만)')) {
        state.items = []; saveState(true); renderAnalyzer(); toast('저장 목록을 비웠습니다');
      }
    } else if (action === 'load-item') {
      loadItem(el.getAttribute('data-item'));
    } else if (action === 'delete-item') {
      var id = el.getAttribute('data-item');
      state.items = state.items.filter(function (x) { return x.id !== id; });
      saveState(true); renderAnalyzer(); toast('삭제했습니다');
    } else if (action === 'print-brief') {
      renderBrief(computeMetrics(state.deal));
      window.print();
    } else if (action === 'refresh-brief') {
      renderBrief(computeMetrics(state.deal));
      toast('브리프를 새로 만들었습니다');
    } else if (action === 'pb-rights') {
      var bid = computeMetrics(state.deal).bid;
      state.deal.rightsCost = Math.max(1000, Math.round(bid * 0.03 / 100) * 100);
      state.currentCaseId = null;
      syncCalcInputs(); saveState(true); renderAll();
      toast('권리·명도비를 낙찰가의 3%(' + fmtMoney(state.deal.rightsCost) + ')로 맞췄습니다');
    } else if (action === 'pb-fail3') {
      state.deal.failCount = 3;
      state.deal.bidRate = 41;
      state.currentCaseId = null;
      syncCalcInputs(); saveState(true); renderAll();
      toast('3회 유찰(41%) 가정으로 맞췄습니다');
    }
  }

  function onZoneCheck(e) {
    var el = e.target;
    if (!el || !el.getAttribute || !el.getAttribute('data-zone-check')) return;
    var conv = el.getAttribute('data-conv');
    var idx = el.getAttribute('data-idx');
    if (!state.zoningChecks[conv]) state.zoningChecks[conv] = {};
    if (el.checked) state.zoningChecks[conv][idx] = true; else delete state.zoningChecks[conv][idx];
    saveState();
    renderZoning();
  }

  function onZoneAreaInput(e) {
    if (e.target.id !== 'zoneArea') return;
    state.zoneArea = Math.max(1, n(e.target.value) || 1);
    saveState();
    renderZoning();
  }

  function onMemoInput(e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-memo');
    if (!k) return;
    state.memo[k] = e.target.value;
    saveState();
    renderBrief(computeMetrics(state.deal));
  }

  function downloadSampleCsv() {
    var lines = [
      '이름,감정가(만원),낙찰가(만원),면적(평),평당공사비(만원),월임대료(만원),인허가비(만원)',
      '예시 A 노후 근생빌딩,240000,100800,280,130,1320,3200',
      '예시 B 유찰 다가구주택,96000,48960,180,140,1180,3500',
      '예시 C 공실 구분상가,115000,47150,120,125,680,2000'
    ].join('\r\n');
    try {
      var blob = new Blob(['\ufeff' + lines], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'auction-rebirth-samples.csv';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('샘플 CSV를 내려받았습니다');
    } catch (err) { toast('CSV를 만들 수 없는 환경입니다'); }
  }

  function onCsvFile(e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      $('pasteBox').value = String(reader.result || '');
      analyzePaste();
      e.target.value = '';
    };
    reader.readAsText(f, 'utf-8');
  }

  function shareApp() {
    var base = location.href.split('#')[0].split('?')[0];
    var url = base + '?tab=' + encodeURIComponent(currentTab);
    function done(ok) { toast(ok ? '링크를 복사했습니다' : '주소창의 링크를 복사해 공유하세요'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { done(true); }).catch(function () { fallbackCopy(url, done); });
    } else { fallbackCopy(url, done); }
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.remove(); done(ok);
    } catch (e) { done(false); }
  }

  function applyFont() {
    document.documentElement.setAttribute('data-fs', state.fs ? '1' : '0');
    var btns = document.querySelectorAll('.fs-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('active', Number(btns[i].getAttribute('data-fs')) === state.fs);
  }

  function openGuideModal() {
    var src = $('pgGuideBox');
    if (!src) return;
    $('guideModalBody').innerHTML = src.innerHTML.replace(' id="pgGuideBox"', '');
    $('guideModal').hidden = false;
  }

  function onKey(e) {
    if (e.key === 'Escape' && $('guideModal') && !$('guideModal').hidden) $('guideModal').hidden = true;
  }

  /* ============================================================
   * 22. 초기화
   * ============================================================ */
  function init() {
    state = loadState();
    applyFont();
    renderKrPatterns();
    renderCases();
    renderChangelog();
    renderAll();
    syncCalcInputs();

    document.addEventListener('click', onClick);
    document.addEventListener('input', function (e) {
      if (e.target && e.target.getAttribute && e.target.getAttribute('data-bind')) { onBindInput(e); return; }
      if (e.target && e.target.getAttribute && e.target.getAttribute('data-memo')) { onMemoInput(e); return; }
      if (e.target && e.target.id === 'zoneArea') { onZoneAreaInput(e); return; }
    });
    document.addEventListener('change', function (e) {
      if (e.target && e.target.getAttribute && e.target.getAttribute('data-zone-check')) { onZoneCheck(e); return; }
      if (e.target && e.target.id === 'csvFile') { onCsvFile(e); return; }
    });
    document.addEventListener('keydown', onKey);

    // ?tab= 초기 탭
    try {
      var q = new URLSearchParams(location.search);
      var t = q.get('tab');
      if (t && document.querySelector('#tabbar .tab-btn[data-tab="' + t + '"]')) switchTab(t);
    } catch (e2) { /* ignore */ }

    if ('serviceWorker' in navigator) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () { /* 오프라인 미지원 환경 무시 */ }); } catch (e3) { /* ignore */ }
    }

    window.AR = {
      getState: function () { return state; },
      metrics: function () { return computeMetrics(state.deal); },
      loadCase: applyCaseLoad,
      computeMetrics: computeMetrics,
      computeStructure: computeStructure,
      parseLines: parseLines,
      scoreMetrics: scoreMetrics,
      buildDealFromItem: buildDealFromItem,
      CASES: CASES, STRUCTURES: STRUCTURES, CONVERSIONS: CONVERSIONS, PLAYBOOK: PLAYBOOK, KR_PATTERNS: KR_PATTERNS,
      switchTab: switchTab
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
