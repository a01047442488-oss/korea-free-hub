/* 공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 — 데이터 레이어
 * 모든 수치는 「참고 예시 시뮬레이션」 또는 2026년 공개 자료 정리이며 실제 투자 권유가 아닙니다.
 * 외부 자산 0건 · 경쟁사 실명 0건 · 개인정보 0건. */
'use strict';

var GR_DATA = (function () {
  var STORAGE_KEY = 'gongsilRegen.v1';

  /* ============================================================
   * 업종 8종 정밀 수지 비교 데이터 (기준 면적의 월 기준 · 금액 단위: 만원)
   * ref: 업계 참고 회수기간/폐점률 근거
   * ============================================================ */
  var MODELS = [
    {
      id: 'smartfarm-simple',
      name: '스마트팜 (단순 생산)',
      short: '스마트팜·단순생산',
      icon: 'sprout',
      tone: 'em',
      area: 100,
      floorReq: '지상 1층 권장 · 지하 가능(환기·층고 확인)',
      ceilingReq: '2.8m 이상',
      parkingReq: '중간(출하·체험객)',
      fit: { floor: 2, ceiling: 2, parking: 2 },
      fitLabel: { floor: '지상·지하', ceiling: '2.8m↑', parking: '보통' },
      capex: 20000, // 시설·LED·HVAC·인테리어 (만원)
      revenue: 1900,
      cogsPct: 26,
      electricity: 420,
      labor: 160,
      maintenance: 110,
      marketing: 35,
      other: 35,
      refPayback: '300평 미만 단순 생산은 수익성 어려움 (서울신문 2026-01-30)',
      refNote: '상추 1kg ≈ 8,000원 · 단순 생산만으로는 수익성 한계',
      tone2: 'em'
    },
    {
      id: 'smartfarm-sixth',
      name: '스마트팜 (6차 체험·교육·카페 결합)',
      short: '스마트팜·6차결합',
      icon: 'leaf',
      tone: 'teal',
      area: 100,
      floorReq: '지상 1층 권장(체험객 접근성)',
      ceilingReq: '3.0m 이상 권장',
      parkingReq: '높음(체험·교육 방문객)',
      fit: { floor: 3, ceiling: 3, parking: 2 },
      fitLabel: { floor: '지상 1층', ceiling: '3.0m↑', parking: '필요' },
      capex: 22000,
      revenue: 5200, // 주력(생산·로컬푸드) 2,000 + 6차(체험·교육·카페) 3,200
      sixthSharePct: 62,
      cogsPct: 26,
      sixthCogsPct: 35,
      electricity: 420,
      labor: 620,
      maintenance: 130,
      marketing: 120,
      other: 80,
      refPayback: '서울신문 2026-01-30 현장 보도 기반 참고 예시',
      refNote: '상추 1kg 8,000원 vs 체험 80,000원 vs 교육 230,000원 (약 29배) — 6차 결합이 핵심',
      tone2: 'teal'
    },
    {
      id: 'warehouse',
      name: '무인창고 (셀프스토리지)',
      short: '무인창고',
      icon: 'box',
      tone: 'indigo',
      area: 50,
      floorReq: '지하 1층 최적(임대료 저렴)',
      ceilingReq: '2.4m 이상',
      parkingReq: '중간(짐 상하차)',
      fit: { floor: 3, ceiling: 2, parking: 2 },
      fitLabel: { floor: '지하 최적', ceiling: '2.4m↑', parking: '보통' },
      capex: 9000,
      revenue: 760,
      cogsPct: 3,
      electricity: 65,
      labor: 45,
      maintenance: 55,
      marketing: 40,
      other: 25,
      refPayback: '공정위 정보공개서 기준(상권분석 노트 2026-10 정리): 평균 회수 33개월 · 폐점률 0.0%',
      refNote: '무인업종 중 회수 안정·폐점률 최저',
      tone2: 'indigo'
    },
    {
      id: 'screengolf',
      name: '스크린파크골프',
      short: '스크린파크골프',
      icon: 'golf',
      tone: 'amber',
      area: 110,
      floorReq: '지하·지상 2층 이상 가능(층고·방음)',
      ceilingReq: '3.2m 이상',
      parkingReq: '높음(중장년 회원 방문)',
      fit: { floor: 3, ceiling: 3, parking: 2 },
      fitLabel: { floor: '지하·2층', ceiling: '3.2m↑', parking: '필요' },
      capex: 22000,
      revenue: 2050,
      cogsPct: 3,
      electricity: 220,
      labor: 150,
      maintenance: 140,
      marketing: 110,
      other: 60,
      refPayback: '80~150평 · 초기 1.6~2.8억 · 회수 24~48개월 (미성인테리어 2026-07 정리)',
      refNote: '최근 급성장 레저 스포츠 · 층고·주차 핵심',
      tone2: 'amber'
    },
    {
      id: 'coinkaraoke',
      name: '코인노래방',
      short: '코인노래방',
      icon: 'mic',
      tone: 'pink',
      area: 35,
      floorReq: '지상·지하 모두 가능(유동인구)',
      ceilingReq: '2.4m 이상',
      parkingReq: '낮음(유동인구 중심)',
      fit: { floor: 3, ceiling: 2, parking: 1 },
      fitLabel: { floor: '유동인구', ceiling: '2.4m↑', parking: '무관' },
      capex: 12000,
      revenue: 950,
      cogsPct: 4,
      electricity: 170,
      labor: 40,
      maintenance: 100,
      marketing: 40,
      other: 40,
      refPayback: '공정위 정보공개서 기준(상권분석 노트 2026-10 정리): 평균 회수 38개월 · 폐점률 1.2%',
      refNote: '소방·다중이용업소 완비증명 대상',
      tone2: 'pink'
    },
    {
      id: 'photobooth',
      name: '셀프 포토부스',
      short: '셀프 포토부스',
      icon: 'camera',
      tone: 'violet',
      area: 20,
      floorReq: '지상 1층 유동인구 최적',
      ceilingReq: '2.4m 이상',
      parkingReq: '낮음',
      fit: { floor: 3, ceiling: 2, parking: 1 },
      fitLabel: { floor: '유동인구', ceiling: '2.4m↑', parking: '무관' },
      capex: 3500,
      revenue: 480,
      cogsPct: 12,
      electricity: 50,
      labor: 20,
      maintenance: 70,
      marketing: 60,
      other: 30,
      refPayback: '공정위 정보공개서 기준(상권분석 노트 2026-10 정리): 평균 회수 30개월 · 폐점률 17.3%',
      refNote: '폐점률 17.3% — 입지 의존도 높음',
      tone2: 'violet'
    },
    {
      id: 'studyca',
      name: '스터디카페',
      short: '스터디카페',
      icon: 'book',
      tone: 'sky',
      area: 60,
      floorReq: '지상 2~4층 선호(조용한 환경)',
      ceilingReq: '2.6m 이상',
      parkingReq: '중간',
      fit: { floor: 2, ceiling: 2, parking: 2 },
      fitLabel: { floor: '2~4층', ceiling: '2.6m↑', parking: '보통' },
      capex: 24000,
      revenue: 1260,
      cogsPct: 2,
      electricity: 200,
      labor: 180,
      maintenance: 120,
      marketing: 150,
      other: 80,
      refPayback: '공정위 정보공개서 기준(상권분석 노트 2026-10 정리): 평균 회수 81개월 · 폐점률 11.4%',
      refNote: '회수 81개월 · 인테리어 비중 높음 — 신중 검토',
      tone2: 'sky'
    },
    {
      id: 'sharedkitchen',
      name: '공유주방',
      short: '공유주방',
      icon: 'chef',
      tone: 'coral',
      area: 35,
      floorReq: '지상 1층 권장(환기·배기·급배수)',
      ceilingReq: '2.8m 이상(덕트)',
      parkingReq: '중간',
      fit: { floor: 2, ceiling: 2, parking: 2 },
      fitLabel: { floor: '지상 1층', ceiling: '2.8m↑', parking: '보통' },
      capex: 18000,
      revenue: 1500,
      cogsPct: 10,
      electricity: 170,
      labor: 160,
      maintenance: 130,
      marketing: 85,
      other: 70,
      refPayback: '시장 자료 기반 참고 예시 (회수 통상 24~36개월)',
      refNote: '식품위생법·배기·급배수·소방 확인 필수',
      tone2: 'coral'
    }
  ];

  /* 비교 매트릭스 계산용 (업계 참고 회수 개월/폐점률 — 공개 자료 수치만) */
  var MODEL_REFS = {
    'warehouse': { refMonths: 33, closurePct: 0.0 },
    'coinkaraoke': { refMonths: 38, closurePct: 1.2 },
    'photobooth': { refMonths: 30, closurePct: 17.3 },
    'studyca': { refMonths: 81, closurePct: 11.4 },
    'screengolf': { refMonths: 36, closurePct: null, refRange: '24~48개월' },
    'smartfarm-simple': { refMonths: null, closurePct: null },
    'smartfarm-sixth': { refMonths: null, closurePct: null },
    'sharedkitchen': { refMonths: null, closurePct: null }
  };

  /* ============================================================
   * 실전 프리셋 5종 (모두 참고 예시 시뮬레이션)
   * ============================================================ */
  var PRESETS = [
    {
      id: 'smartfarm100',
      name: '100평 도심 스마트팜 + 체험·교육',
      badge: '대표 예시',
      note: '참고 예시 시뮬레이션 · 대전형 시설비 70% 지원 가정(자부담 30%) · 일반 임대',
      property: {
        dealType: 'lease', areaPyeong: 100, floor: '지상 1층', ceilingCm: 300, parking: 5, leaseTermYears: 3,
        deposit: 3000, monthlyRent: 350, mgmtFee: 60, rentFreeMonths: 3, premium: 1500, interiorSupport: 1000,
        appraisal: 48000, winningBid: 36000, acqTaxRate: 4.6, legalFee: 350, evictionCost: 700, repairCost: 2800,
        auctionLoan: 0, auctionLoanRate: 4.2, auctionLoanMonths: 120, propertyTaxAnnual: 0
      },
      capex: { facilityCost: 22000, workingCapital: 1500 },
      ops: {
        revenue: 5200, sixthRevenue: 3200, baseCogsPct: 25, sixthVariablePct: 35,
        electricity: 420, labor: 620, maintenance: 130, marketing: 120, other: 80
      },
      funding: {
        govSubsidyRate: 70, policyLoan: 2000, policyLoanRate: 2.5, policyLoanGrace: 12, policyLoanMonths: 48,
        partnerSharePct: 0, preferredReturnPct: 8, profitSplitPct: 30, mgmtFeePct: 3, raiseMode: 'private'
      },
      structureId: 'gov',
      structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 },
      vacancy: { holdingMonthly: 70, loanInterestMonthly: 4, lostRentMonthly: 350 }
    },
    {
      id: 'warehouse50',
      name: '50평 지하 무인창고 (셀프스토리지)',
      note: '참고 예시 시뮬레이션 · 공정위 정보공개서 평균 회수 33개월·폐점률 0.0% 참고',
      property: {
        dealType: 'lease', areaPyeong: 50, floor: '지하 1층', ceilingCm: 280, parking: 3, leaseTermYears: 3,
        deposit: 1500, monthlyRent: 175, mgmtFee: 35, rentFreeMonths: 2, premium: 500, interiorSupport: 500,
        appraisal: 26000, winningBid: 19500, acqTaxRate: 4.6, legalFee: 280, evictionCost: 400, repairCost: 1800,
        auctionLoan: 0, auctionLoanRate: 4.2, auctionLoanMonths: 120, propertyTaxAnnual: 0
      },
      capex: { facilityCost: 9000, workingCapital: 800 },
      ops: {
        revenue: 760, sixthRevenue: 0, baseCogsPct: 3, sixthVariablePct: 35,
        electricity: 65, labor: 45, maintenance: 55, marketing: 40, other: 25
      },
      funding: {
        govSubsidyRate: 0, policyLoan: 0, policyLoanRate: 3.5, policyLoanGrace: 6, policyLoanMonths: 36,
        partnerSharePct: 0, preferredReturnPct: 8, profitSplitPct: 30, mgmtFeePct: 3, raiseMode: 'private'
      },
      structureId: 'self',
      structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 },
      vacancy: { holdingMonthly: 45, loanInterestMonthly: 0, lostRentMonthly: 175 }
    },
    {
      id: 'golf110',
      name: '110평 스크린파크골프',
      note: '참고 예시 시뮬레이션 · 80~150평·초기 1.6~2.8억·회수 24~48개월(미성인테리어 2026-07 정리) 참고',
      property: {
        dealType: 'lease', areaPyeong: 110, floor: '지하 1층', ceilingCm: 330, parking: 8, leaseTermYears: 3,
        deposit: 2500, monthlyRent: 385, mgmtFee: 70, rentFreeMonths: 3, premium: 2000, interiorSupport: 1500,
        appraisal: 52000, winningBid: 39000, acqTaxRate: 4.6, legalFee: 350, evictionCost: 700, repairCost: 3000,
        auctionLoan: 0, auctionLoanRate: 4.2, auctionLoanMonths: 120, propertyTaxAnnual: 0
      },
      capex: { facilityCost: 22000, workingCapital: 1200 },
      ops: {
        revenue: 2050, sixthRevenue: 0, baseCogsPct: 3, sixthVariablePct: 35,
        electricity: 220, labor: 150, maintenance: 140, marketing: 110, other: 60
      },
      funding: {
        govSubsidyRate: 0, policyLoan: 3000, policyLoanRate: 4.5, policyLoanGrace: 6, policyLoanMonths: 60,
        partnerSharePct: 0, preferredReturnPct: 8, profitSplitPct: 30, mgmtFeePct: 3, raiseMode: 'private'
      },
      structureId: 'loan',
      structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 },
      vacancy: { holdingMonthly: 80, loanInterestMonthly: 11, lostRentMonthly: 385 }
    },
    {
      id: 'kitchen35',
      name: '35평 공유주방',
      note: '참고 예시 시뮬레이션 · 시장 자료 기반 참고(회수 통상 24~36개월)',
      property: {
        dealType: 'lease', areaPyeong: 35, floor: '지상 1층', ceilingCm: 290, parking: 2, leaseTermYears: 3,
        deposit: 1000, monthlyRent: 140, mgmtFee: 30, rentFreeMonths: 2, premium: 800, interiorSupport: 800,
        appraisal: 22000, winningBid: 16500, acqTaxRate: 4.6, legalFee: 250, evictionCost: 350, repairCost: 1600,
        auctionLoan: 0, auctionLoanRate: 4.2, auctionLoanMonths: 120, propertyTaxAnnual: 0
      },
      capex: { facilityCost: 18000, workingCapital: 900 },
      ops: {
        revenue: 1500, sixthRevenue: 300, baseCogsPct: 10, sixthVariablePct: 30,
        electricity: 170, labor: 160, maintenance: 130, marketing: 85, other: 70
      },
      funding: {
        govSubsidyRate: 0, policyLoan: 0, policyLoanRate: 3.2, policyLoanGrace: 6, policyLoanMonths: 48,
        partnerSharePct: 0, preferredReturnPct: 8, profitSplitPct: 30, mgmtFeePct: 3, raiseMode: 'private'
      },
      structureId: 'self',
      structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 },
      vacancy: { holdingMonthly: 40, loanInterestMonthly: 0, lostRentMonthly: 140 }
    },
    {
      id: 'salad80',
      name: '80평 대학가 24시 샐러드팜 (경매 매입)',
      badge: '경매 매물',
      note: '참고 예시 시뮬레이션 · ZDNet 2026-11-01 대학가 공실 사례(2026 1Q 대학가 공실률 18.8% vs 전국 8.3%) 참고',
      property: {
        dealType: 'auction', areaPyeong: 80, floor: '지상 1층', ceilingCm: 300, parking: 3, leaseTermYears: 3,
        deposit: 2000, monthlyRent: 280, mgmtFee: 40, rentFreeMonths: 2, premium: 800, interiorSupport: 0,
        appraisal: 58000, winningBid: 43500, acqTaxRate: 4.6, legalFee: 350, evictionCost: 800, repairCost: 3200,
        auctionLoan: 26000, auctionLoanRate: 4.2, auctionLoanMonths: 120, propertyTaxAnnual: 1100
      },
      capex: { facilityCost: 26000, workingCapital: 1500 },
      ops: {
        revenue: 6200, sixthRevenue: 3600, baseCogsPct: 35, sixthVariablePct: 30,
        electricity: 480, labor: 850, maintenance: 180, marketing: 200, other: 120
      },
      funding: {
        govSubsidyRate: 0, policyLoan: 0, policyLoanRate: 2.5, policyLoanGrace: 12, policyLoanMonths: 48,
        partnerSharePct: 0, preferredReturnPct: 8, profitSplitPct: 30, mgmtFeePct: 3, raiseMode: 'private'
      },
      structureId: 'loan',
      structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 },
      vacancy: { holdingMonthly: 100, loanInterestMonthly: 91, lostRentMonthly: 400 }
    }
  ];

  /* ============================================================
   * 8가지 자금·딜 구조 (Module 5 스위처 + 대시보드·20% 역산기 연동)
   * apply: 클릭 시 현재 시나리오에 병합되는 값 (참고 예시)
   * ============================================================ */
  var STRUCTURES = [
    {
      id: 'gov', no: '①', name: '정부 지원·보조금 주도형', short: '정부지원', icon: 'bank', tone: 'em',
      tag: '시설비 보조금 + 자부담',
      when: '지자체·중앙부처 공모사업이 열려 있고, 시설 구축비가 크며, 자부담(30% 등)을 현금·융자로 확보할 수 있을 때.',
      pros: ['시설 구축비의 40~70% 무상 지원으로 자기자본 부담 대폭 감소', '대전형 사례: 시설 구축비 70% 시비 지원 / 자부담 30%', '농식품부 수직농장 규제개혁으로 165㎡(약 50평) 이상 비농지 건축물도 농업경영체 등록·부가세 환급 가능'],
      risks: ['공모 선정 경쟁·사업 기간·용도 제한·사후관리 의무', '자부담 미확보 시 선정 취소 가능', '보조금은 시설비 기준 — 보증금·운전자금은 별도 조달', '지자체 예산·공고 일정은 해마다 변동'],
      legal: '보조금 관리에 관한 법률(용도 외 사용·처분 제한), 지방보조금 조례, 부가가치세 사후환급 요건(농식품부 고시 2024-10 이후 현행)',
      apply: {
        structureId: 'gov',
        funding: { govSubsidyRate: 70, policyLoan: 2000, policyLoanRate: 2.5, policyLoanGrace: 12, policyLoanMonths: 48, partnerSharePct: 0, preferredReturnPct: 8, profitSplitPct: 30, mgmtFeePct: 3, raiseMode: 'private' },
        property: { dealType: 'lease', deposit: 3000, monthlyRent: 350, mgmtFee: 60, rentFreeMonths: 3, premium: 1500, interiorSupport: 1000 },
        capex: { facilityCost: 22000, workingCapital: 1500 },
        ops: { revenue: 5200, sixthRevenue: 3200, baseCogsPct: 25, sixthVariablePct: 35, electricity: 420, labor: 620, maintenance: 130, marketing: 120, other: 80 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 }
      }
    },
    {
      id: 'self', no: '②', name: '자기자금 100% 직접 운영형', short: '자기자금 100%', icon: 'wallet', tone: 'teal',
      tag: '무차입 · 수익 독점',
      when: '소규모·검증된 모델이거나, 보조금 조건(사후관리·용도 제한)이 부담스럽고 의사결정 속도가 중요할 때.',
      pros: ['수익 100% 독점 · 의사결정 단순 · 정부 사후관리 부담 없음', '대출 심사·DSCR·공동투자 배분 리스크 없음', '손실 시에도 채무·배당 압박이 없음'],
      risks: ['원금·손실 전액을 운영자가 부담', '레버리지가 없어 자기자본 대비 월수익률(ROE)이 낮게 나옴', '시설비·보증금·운전자금을 한 번에 현금으로 묶어야 함'],
      legal: '상가건물임대차보호법(보증금·월차임), 소득세·부가가치세 신고, 고용 시 4대보험',
      apply: {
        structureId: 'self',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0, raiseMode: 'private' },
        property: { dealType: 'lease', deposit: 3000, monthlyRent: 350, mgmtFee: 60, rentFreeMonths: 3, premium: 1500, interiorSupport: 1000 },
        capex: { facilityCost: 22000, workingCapital: 1500 },
        ops: { revenue: 5200, sixthRevenue: 3200, baseCogsPct: 25, sixthVariablePct: 35, electricity: 420, labor: 620, maintenance: 130, marketing: 120, other: 80 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 }
      }
    },
    {
      id: 'loan', no: '③', name: '정책 융자·금융 레버리지형', short: '정책융자 레버리지', icon: 'scale', tone: 'indigo',
      tag: '저리 융자 + 자기자본',
      when: '사업계획·소득 증빙으로 정책자금(소상공인 정책자금·스마트팜 종합자금 등) 또는 담보대출을 받을 수 있을 때.',
      pros: ['낮은 금리로 자기자본 부담을 줄여 ROE 제고', '거치기간을 두면 초기 현금흐름 방어 가능', '보조금 0원이어도 자기자본 규모를 조절할 수 있음'],
      risks: ['월 영업이익이 원리금보다 작으면 즉시 적자(DSCR 1.0 미만)', '금리 변동·거치 종료 후 상환 부담', '개인 보증·담보 제공 시 책임 확대', '융자 목적 외 사용 불가'],
      legal: '정책자금 운용 규정(용도·사후관리), 여신·담보 계약, 개인사업자 대출 시 대표자 보증',
      apply: {
        structureId: 'loan',
        funding: { govSubsidyRate: 0, policyLoan: 16000, policyLoanRate: 2.2, policyLoanGrace: 12, policyLoanMonths: 60, partnerSharePct: 0, raiseMode: 'private' },
        property: { dealType: 'lease', deposit: 3000, monthlyRent: 350, mgmtFee: 60, rentFreeMonths: 3, premium: 1500, interiorSupport: 1000 },
        capex: { facilityCost: 22000, workingCapital: 1500 },
        ops: { revenue: 5200, sixthRevenue: 3200, baseCogsPct: 25, sixthVariablePct: 35, electricity: 420, labor: 620, maintenance: 130, marketing: 120, other: 80 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 }
      }
    },
    {
      id: 'partner', no: '④', name: '공동투자·사모 조합형', short: '공동투자 사모', icon: 'handshake', tone: 'violet',
      tag: '투자자 지분·우선수익',
      when: '자기자본이 부족하거나 규모를 키우고 싶고, 소수 지인·전문 투자자와 조건을 문서로 정리할 수 있을 때.',
      pros: ['자기자본 부담 분산 + 지분투자로 ROE 레버리지', '우선수익·지분배분으로 투자자 유인 설계 가능', '다수 공실·복수 점포로 확장하기 유리'],
      risks: ['배분 부담으로 운영자 몫 ROE가 낮아질 수 있음', '우선수익을 확정 지급으로 약속하면 유사수신·법적 위험', '50인 이상 또는 불특정 다수 모집 시 자본시장법상 증권신고·투자자문·집합투자 규제 검토 필요', '손실 발생 시 투자자와의 분쟁'],
      legal: '유사수신행위의 규제에 관한 법률(원금·확정수익 보장 금지), 자본시장법(증권신고·사모 50인 제한·투자자문·일임·집합투자), 상법·민법 파트너십 계약, 세무(배당·이자 구분)',
      apply: {
        structureId: 'partner',
        funding: { govSubsidyRate: 70, policyLoan: 0, policyLoanRate: 2.5, policyLoanGrace: 12, policyLoanMonths: 48, partnerSharePct: 30, preferredReturnPct: 8, profitSplitPct: 30, mgmtFeePct: 3, raiseMode: 'private' },
        property: { dealType: 'lease', deposit: 3000, monthlyRent: 350, mgmtFee: 60, rentFreeMonths: 3, premium: 1500, interiorSupport: 1000 },
        capex: { facilityCost: 22000, workingCapital: 1500 },
        ops: { revenue: 5200, sixthRevenue: 3200, baseCogsPct: 25, sixthVariablePct: 35, electricity: 420, labor: 620, maintenance: 130, marketing: 120, other: 80 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 }
      }
    },
    {
      id: 'masterlease', no: '⑤', name: '건물주 마스터리스·위탁운영형', short: '마스터리스·위탁', icon: 'building', tone: 'sky',
      tag: '임대료 절감·수익쉐어·보증금 최소화',
      when: '건물주가 장기 공실을 겪고 있어 임대료보다 "채워서 돌아가는 것"을 원할 때. 통임차 후 일부는 직영, 일부는 전대·위탁운영.',
      pros: ['보증금·초기 시설비 최소화(건물주 분담 협상)', '통임차로 임대료·수익쉐어(매출 연동) 협상 가능', '건물주가 공실 리스크를 함께 부담 → 초기 현금흐름 안정', '영국 Meanwhile Use·미국 3자 마스터리스와 같은 구조'],
      risks: ['전대차·위탁은 건물주 서면 동의 필수(없으면 계약 해지·배상 위험)', '운영자가 공실·전대 리스크를 지므로 임차인 모집 실패 시 손실', '수익쉐어 정산·회계 투명성 요구', '원상복구·시설물 소유권 분쟁'],
      legal: '민법 임대차·전대차(건물주 동의), 상가건물임대차보호법(권리금·전대차), 건축법 용도, 위탁운영 계약서(정산·책임 범위)',
      apply: {
        structureId: 'masterlease',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0, raiseMode: 'private' },
        property: { dealType: 'lease', deposit: 1000, monthlyRent: 200, mgmtFee: 45, rentFreeMonths: 2, premium: 0, interiorSupport: 4000 },
        capex: { facilityCost: 22000, workingCapital: 1500 },
        ops: { revenue: 5200, sixthRevenue: 3200, baseCogsPct: 25, sixthVariablePct: 35, electricity: 420, labor: 620, maintenance: 130, marketing: 120, other: 80 },
        structure: { landlordRevSharePct: 3, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 }
      }
    },
    {
      id: 'revshare', no: '⑥', name: '수익연동형 임대차 (매출·이익 슬라이드)', short: '수익연동 임대차', icon: 'chart', tone: 'amber',
      tag: '최저 월세 + 이익 연동 · 보조금 0원',
      when: '신규 업종·신규 점포 실험이라 매출 변동성이 크고, 건물주가 장기 임차인을 원할 때. 일본 니가타 応益家賃制(수익연동 임대료) 응용.',
      pros: ['보조금 의존 0원 — 정부 공모 일정·조건에 묶이지 않음', '최저 월세를 낮춰 고정비 리스크를 줄이고, 이익이 날 때만 건물주와 배분', '건물주는 공실보다 상승 이익을 공유 → 장기 임대 유지에 유리', '초기 현금흐름 방어에 강함'],
      risks: ['이익이 커지면 배분 부담도 커짐(성장의 대가)', '매출·이익 산정의 투명성(장부 공개·합의된 회계 기준) 필요', '건물주가 낮은 최저 월세를 받아들일지 사전 협상 필요', '표준계약서에 없는 조항 → 변호사·세무 검토 권장'],
      legal: '민법 계약 자유 원칙(차임 증감·수익 배분 약정), 상가건물임대차보호법(차임·보증금·월차임 전환 시 법정 상한 이율), 부가가치세(임대료·용역 구분), 회계 장부 공유',
      apply: {
        structureId: 'revshare',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0, raiseMode: 'private' },
        property: { dealType: 'lease', deposit: 1000, monthlyRent: 150, mgmtFee: 40, rentFreeMonths: 1, premium: 0, interiorSupport: 1500 },
        capex: { facilityCost: 22000, workingCapital: 1500 },
        ops: { revenue: 5200, sixthRevenue: 3200, baseCogsPct: 25, sixthVariablePct: 35, electricity: 420, labor: 620, maintenance: 130, marketing: 120, other: 80 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 15, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 }
      }
    },
    {
      id: 'share', no: '⑦', name: '공유 상점 분할 입점형 (N인 셰어)', short: '공유상점 N인', icon: 'grid', tone: 'coral',
      tag: '100평 → 5~10개 부스 분할',
      when: '큰 평형(예: 100평)을 단일 임차인으로 채우기 어렵고, 소규모 셀러·1인 창업자·팝업 수요가 있을 때.',
      pros: ['큰 공간을 5~10개 부스로 나눠 임대료를 상쇄', '셀러별 리스크 분산 + 커뮤니티·집객 시너지', '공용 카페·체험·교육과 결합하면 6차 매출 추가', '임대인에게는 통임차라 관리가 단순'],
      risks: ['전대차·분할 임대는 건물주 서면 동의 필수', '공유주방·다중이용업소는 소방·위생·식품위생법 별도 요건', '입점률·셀러 이탈 관리 부담, 부스별 계약·정산 복잡', '소음·주차·동선 갈등'],
      legal: '건물주 전대 동의(민법·판례), 상가건물임대차보호법(전대차·권리금), 소방시설법(다중이용업소 완비증명), 식품위생법(공유주방), 건축법 용도',
      apply: {
        structureId: 'share',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0, raiseMode: 'private' },
        property: { dealType: 'lease', deposit: 1500, monthlyRent: 200, mgmtFee: 45, rentFreeMonths: 2, premium: 500, interiorSupport: 1000 },
        capex: { facilityCost: 9000, workingCapital: 800 },
        ops: { revenue: 2000, sixthRevenue: 800, baseCogsPct: 30, sixthVariablePct: 35, electricity: 240, labor: 320, maintenance: 110, marketing: 90, other: 60 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 10, shareBoothRent: 70, shareOccupancyPct: 88, fundMembers: 0, fundMemberDues: 0, fundProgramFee: 0 }
      }
    },
    {
      id: 'fund', no: '⑧', name: '공동펀드·협동조합·졸업 인큐베이터형', short: '협동조합·인큐베이터', icon: 'users', tone: 'lime',
      tag: '통임차 + 3년 육성 + 졸업',
      when: '지역 인재·예비 창업자를 육성하면서 공실을 줄이려는 목표일 때. 일본 키타노야타이 협동조합 모델(통임차·3년 육성·졸업) 응용.',
      pros: ['통임차로 건물주 리스크 감소, 조합원 출자로 자기자본 완화', '교육·입주 프로그램 수입 + 조합원 매출로 임대료 상쇄', '3년 후 졸업·독립으로 지역에 점포를 늘리는 선순환', '지자체·사회적경제 지원과 접점이 많음'],
      risks: ['초기 수익률은 낮음 — 3년 육성 기간을 버틸 운전자금 필요', '조합원 출자금 반환·손실 분담·탈퇴 규칙을 명확히 해야 함', '3년 후 공실 재발 가능성 → 졸업 후 임차인 파이프라인 필요', '공모·출자 방식에 따라 자본시장법·협동조합기본법 검토 필요'],
      legal: '협동조합기본법(설립·출자·배당 한도), 민법상 조합, 자본시장법(공모·증권 규제 해당 여부), 지자체 사회적경제·창업 지원 조례',
      apply: {
        structureId: 'fund',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0, preferredReturnPct: 0, profitSplitPct: 40, mgmtFeePct: 5, raiseMode: 'private' },
        property: { dealType: 'lease', deposit: 2000, monthlyRent: 300, mgmtFee: 50, rentFreeMonths: 2, premium: 0, interiorSupport: 2000 },
        capex: { facilityCost: 18000, workingCapital: 1200 },
        ops: { revenue: 3200, sixthRevenue: 2400, baseCogsPct: 25, sixthVariablePct: 35, electricity: 360, labor: 520, maintenance: 120, marketing: 100, other: 70 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, shareBoothRent: 0, shareOccupancyPct: 85, fundMembers: 8, fundMemberDues: 500, fundProgramFee: 55 }
      }
    }
  ];

  /* ============================================================
   * 글로벌 공실 해결 플레이북 (해외·국내 실전 백과)
   * ============================================================ */
  var PLAYBOOK = [
    {
      id: 'uk-meanwhile', flag: 'UK', region: '영국 · 런던/웨스트미들랜즈',
      title: 'Meanwhile Use · 팝업 하이스트리트',
      subtitle: '지자체·비영리 중간 위탁 + 세제 유인 + 2주~6개월 팝업 → 정식 계약 전환',
      when: '장기 공실로 상권이 죽어가는 하이스트리트에서, 빈 점포를 단기간 무료·저가로 열어 유동인구를 되살리고 정식 임차인으로 전환하려 할 때.',
      pros: ['단기(2주~6개월) 저비용 계약으로 임대인 부담 최소화', '지자체·비영리(BID 등)가 중간에서 임대차·보험·시설을 조율', '비어 있는 기간에도 상권 활력·임대 문의·홍보 효과', '정식 계약 전환(Step-up) 조건을 미리 설계 가능', '영국 지방정부의 세제 유인(Empty Property Relief 등) 활용 여지'],
      risks: ['단기 팝업은 정식 계약 전환이 안 되면 공실 재발', '소방·보험·안전 책임 소재를 계약서에 명확히 해야 함', '지자체·비영리 파트너가 없으면 국내에서 그대로 적용하기 어려움', '국내 상가건물임대차보호법상 대항력·계약갱신과 단기 계약의 관계 확인 필요'],
      legal: '영국: 지방정부 자산·계획·세제(Empty Property Relief) 제도 / 국내 적용 시: 상가건물임대차보호법(단기 임대차·대항력), 보험·소방 책임, 지자체 도시재생·빈점포 협약',
      source: 'London.gov.uk · WMCA.org.uk · LocalLine(국내 공실·상권 관련 공개 자료)',
      links: [
        { label: 'london.gov.uk', url: 'https://www.london.gov.uk/' },
        { label: 'wmca.org.uk', url: 'https://www.wmca.org.uk/' },
        { label: 'localline.co.kr', url: 'https://www.localline.co.kr/' }
      ],
      apply: {
        structureId: 'masterlease',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0 },
        property: { dealType: 'lease', deposit: 500, monthlyRent: 120, mgmtFee: 40, rentFreeMonths: 3, premium: 0, interiorSupport: 2000 },
        structure: { landlordRevSharePct: 2, landlordProfitSharePct: 0, shareCount: 0, fundMembers: 0 }
      },
      applyLabel: '단기 팝업·마스터리스 조건으로 적용'
    },
    {
      id: 'jp-niigata', flag: 'JP', region: '일본 · 니가타',
      title: '수익연동형 슬라이드 임대료 (応益家賃制)',
      subtitle: '낮은 최저 월세 + 매출·이익 발생 시 연동 배분 — 보조금 0원',
      when: '매출 변동성이 큰 신규 업종을 시험하거나, 건물주가 "고정 월세보다 장기 임차인 유지"를 원할 때.',
      pros: ['보조금 의존 없이 건물주와 리스크를 나누는 구조', '낮은 고정비로 초기 현금흐름 방어', '이익이 나면 건물주와 함께 배분해 장기 관계 유지', '일본 지방 상점가의 빈 점포 대응 사례로 알려진 방식'],
      risks: ['이익 성장 시 배분 부담 증가', '매출·이익 산정 기준(장부·회계)을 계약으로 못 박아야 함', '국내 표준 임대차계약서에 없는 조항 → 법무·세무 검토 필요', '건물주 설득에 시간이 걸림'],
      legal: '일본: 応益家賃制(상점가·지자체 사례) / 국내: 민법 계약 자유, 상가건물임대차보호법(차임·월차임 전환 법정 상한), 부가가치세',
      source: '일본 지방창생추진기구(chisou.go.jp) 공개 자료',
      links: [{ label: 'chisou.go.jp', url: 'https://www.chisou.go.jp/' }],
      apply: {
        structureId: 'revshare',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0 },
        property: { dealType: 'lease', deposit: 1000, monthlyRent: 150, mgmtFee: 40, rentFreeMonths: 1, premium: 0, interiorSupport: 1500 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 15, shareCount: 0, fundMembers: 0 }
      },
      applyLabel: '수익연동 임대차로 적용'
    },
    {
      id: 'jp-fukui', flag: 'JP', region: '일본 · 후쿠이 신에이 상점가',
      title: '저가 실험 임대 (저렴한 월세로 신규 점포 실험)',
      subtitle: '상점가가 낮은 월세의 실험 공간을 제공해 새 업종·새 점포 진입을 유도',
      when: '상점가·건물주가 공실을 "실험의 장"으로 열어 새 점포를 시험하게 하고, 성공 시 정식 임차로 전환하려 할 때.',
      pros: ['낮은 진입 장벽으로 신규 셀러·청년 창업 유입', '실패해도 손실이 작아 도전이 늘어남', '상점가 전체의 업종 다양성·방문객 증가', '수익연동 구조와 함께 쓰면 초기 고정비 최소화'],
      risks: ['단기 실험 후 정착률이 낮으면 공실 순환', '시설·안전 기준은 정식 점포와 동일하게 적용됨', '상점가·지자체의 운영 주체와 예산이 필요'],
      legal: '일본 지방 상점가 실험 사례 / 국내 적용 시: 단기 임대차·전대차 동의, 소방·위생 기준',
      source: '일본 지방창생추진기구(chisou.go.jp) 공개 자료',
      links: [{ label: 'chisou.go.jp', url: 'https://www.chisou.go.jp/' }],
      apply: {
        structureId: 'revshare',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0 },
        property: { dealType: 'lease', deposit: 500, monthlyRent: 90, mgmtFee: 30, rentFreeMonths: 2, premium: 0, interiorSupport: 1000 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 10, shareCount: 0, fundMembers: 0 }
      },
      applyLabel: '저가 실험 임대 조건으로 적용'
    },
    {
      id: 'jp-kitanoyatai', flag: 'JP', region: '일본 · 키타노야타이 협동조합',
      title: '키타노야타이 협동조합 · 3년 졸업형 인큐베이터',
      subtitle: '통임차 → 3년 육성 → 졸업·독립으로 공실 해소 선순환',
      when: '지역에 예비 창업자가 많고, 큰 상가를 통째로 빌려 다수의 점포를 단계적으로 육성하고 싶을 때.',
      pros: ['통임차로 건물주 리스크 감소, 협동조합이 운영 주체', '3년 육성 후 졸업·독립 → 지역 점포 수 증가', '조합원 출자·교육 수입으로 자기자본·현금흐름 보완', '지자체·사회적경제 지원과 결합하기 좋음'],
      risks: ['초기 수익률이 낮아 3년을 버틸 운전자금 필요', '조합 거버넌스·출자금 반환·탈퇴 규칙 설계 필요', '졸업 후 공실 재발 방지 파이프라인 필요', '출자 방식에 따라 자본시장법 검토'],
      legal: '일본: 협동조합·상점가 사례(mlit.go.jp) / 국내: 협동조합기본법, 민법상 조합, 자본시장법(공모·증권 해당 여부), 지자체 조례',
      source: '일본 국토교통성(mlit.go.jp) 공개 자료',
      links: [{ label: 'mlit.go.jp', url: 'https://www.mlit.go.jp/' }],
      apply: {
        structureId: 'fund',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0, preferredReturnPct: 0, profitSplitPct: 40, mgmtFeePct: 5 },
        property: { dealType: 'lease', deposit: 2000, monthlyRent: 300, mgmtFee: 50, rentFreeMonths: 2, premium: 0, interiorSupport: 2000 },
        capex: { facilityCost: 18000, workingCapital: 1200 },
        ops: { revenue: 3200, sixthRevenue: 2400, baseCogsPct: 25, sixthVariablePct: 35, electricity: 360, labor: 520, maintenance: 120, marketing: 100, other: 70 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, fundMembers: 8, fundMemberDues: 500, fundProgramFee: 55 }
      },
      applyLabel: '협동조합 3년 육성 모델로 적용'
    },
    {
      id: 'us-masterlease', flag: 'US', region: '미국 · 매사추세츠 등',
      title: '3자 마스터리스 + 임차인 바우처 패스스루',
      subtitle: '건물주–운영사–최종 임차인 3자 구조 + 공공 바우처 임대료 패스스루',
      when: '건물주가 직접 임대 관리를 원하지 않고, 공공 임대 바우처·지원금으로 임차료 지급이 뒷받침되는 임차인을 유치할 때.',
      pros: ['운영사가 통임차·관리·전대를 맡아 건물주는 수익만 수령', '바우처(공공 임대 지원) 임대료를 패스스루하면 현금흐름 안정', '3자 계약으로 책임·정산 범위를 명확히 분리', '미국 지방정부·경제개발 기구가 상가 공실 대응에 활용'],
      risks: ['바우처 자격·지급 조건·행정 절차 확인 필수(국내는 유사 제도 별도 확인)', '3자 계약·전대차 동의·보험·책임 소재 정리 필요', '운영사가 공실·관리 리스크를 부담'],
      legal: '미국: 지방정부 바우처·마스터리스 프로그램(mass.gov), 경제개발 협의회(iEDC) 자료 / 국내: 전대차 동의, 상가건물임대차보호법, 지자체 임대지원 제도 확인',
      source: 'mass.gov · iedconline.org 공개 자료',
      links: [
        { label: 'mass.gov', url: 'https://www.mass.gov/' },
        { label: 'iedconline.org', url: 'https://www.iedconline.org/' }
      ],
      apply: {
        structureId: 'masterlease',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0 },
        property: { dealType: 'lease', deposit: 800, monthlyRent: 180, mgmtFee: 45, rentFreeMonths: 2, premium: 0, interiorSupport: 3000 },
        structure: { landlordRevSharePct: 2.5, landlordProfitSharePct: 0, shareCount: 0, fundMembers: 0 }
      },
      applyLabel: '3자 마스터리스 조건으로 적용'
    },
    {
      id: 'ar-microfulfillment', flag: '🌍', region: '글로벌 · 어댑티브 리유즈 ①',
      title: '도심 마이크로 풀필먼트 · 픽업·반품 허브',
      subtitle: '빈 상가를 도심 배송·픽업·반품 거점으로 전환',
      when: '주거 밀집·유동인구가 있는 도심 상가에서, 온라인 주문의 당일 픽업·반품·소량 보관 수요를 잡고 싶을 때.',
      pros: ['지상 1층 접근성만 있으면 전환이 비교적 단순', '임대료가 낮은 공실을 물류 거점으로 활용', '소량·다품종·당일 배송 수요와 맞물림', '유휴 시간대 픽업 라커·무인 운영 가능'],
      risks: ['하역·주차·소음·교통 민원', '보관·취급 물품 범위·화재·보험 확인', '근처 풀필먼트·배송 네트워크와의 계약이 선행되어야 함', '층고·화물동선·전기·냉방 조건 확인'],
      legal: '건축물대장 용도(창고·물류 가능 여부), 물류시설법·소방·위험물 해당 여부, 지자체 교통·주차 규정',
      source: 'IRES Chicago(ireschicago.com) · Fourth Economy(fourtheconomy.com) 공개 자료',
      links: [
        { label: 'ireschicago.com', url: 'https://www.ireschicago.com/' },
        { label: 'fourtheconomy.com', url: 'https://www.fourtheconomy.com/' }
      ],
      apply: {
        structureId: 'share',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0 },
        capex: { facilityCost: 9000, workingCapital: 800 },
        ops: { revenue: 2800, sixthRevenue: 600, baseCogsPct: 12, sixthVariablePct: 30, electricity: 180, labor: 380, maintenance: 150, marketing: 80, other: 90 },
        property: { dealType: 'lease', deposit: 2000, monthlyRent: 300, mgmtFee: 55, rentFreeMonths: 2, premium: 500, interiorSupport: 1000 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, fundMembers: 0 }
      },
      applyLabel: '마이크로 풀필먼트 수치로 적용'
    },
    {
      id: 'ar-leisure', flag: '🌍', region: '글로벌 · 어댑티브 리유즈 ②',
      title: '실내 피클볼·파크골프 등 레저스포츠',
      subtitle: '높은 층고·큰 바닥면을 실내 레저스포츠 시설로 전환',
      when: '110평 내외·층고 3.2m 이상·주차 여유가 있는 상가(특히 지하·2층)일 때.',
      pros: ['최근 급성장하는 실내 레저 수요(피클볼·스크린파크골프)', '큰 평형 공실을 한 번에 채울 수 있음', '중장년·가족 단위 회원제로 반복 매출', '층고·주차만 맞으면 인테리어 의존도가 낮음'],
      risks: ['층고·방음·환기·안전(다중이용업소 소방) 필수', '스크린파크골프는 회수 24~48개월로 편차 큼', '체육시설업 신고·회원 모집 리스크', '주차 부족 시 회원 이탈'],
      legal: '체육시설의 설치·이용에 관한 법률(신고 대상), 다중이용업소 소방 완비증명, 건축법 용도, 소음·진동 규제',
      source: '미성인테리어 2026-07 정리(80~150평·초기 1.6~2.8억·회수 24~48개월)',
      links: [{ label: '스크린파크골프 시장 참고', url: 'https://www.mlit.go.jp/' }],
      apply: {
        structureId: 'loan',
        funding: { govSubsidyRate: 0, policyLoan: 3000, policyLoanRate: 4.5, policyLoanGrace: 6, policyLoanMonths: 60, partnerSharePct: 0 },
        property: { dealType: 'lease', deposit: 2500, monthlyRent: 385, mgmtFee: 70, rentFreeMonths: 3, premium: 2000, interiorSupport: 1500 },
        capex: { facilityCost: 22000, workingCapital: 1200 },
        ops: { revenue: 2050, sixthRevenue: 0, baseCogsPct: 3, sixthVariablePct: 35, electricity: 220, labor: 150, maintenance: 140, marketing: 110, other: 60 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, fundMembers: 0 }
      },
      applyLabel: '레저스포츠(파크골프) 수치로 적용'
    },
    {
      id: 'ar-senior', flag: '🌍', region: '글로벌 · 어댑티브 리유즈 ③',
      title: '시니어 데이케어·웰니스 허브',
      subtitle: '주거 밀집 지역 상가를 주간보호·운동·건강 프로그램 공간으로',
      when: '주거 밀집·병원 인근·1층 접근성이 좋고, 지자체 돌봄·복지 수요가 있을 때.',
      pros: ['고령화로 돌봄·웰니스 수요 지속 증가', '평일 낮 시간대 공실 상권에 활력', '운동·식사·교육(6차 프로그램)과 결합 시 매출 다각화', '지자체·복지 바우처와 연계 가능'],
      risks: ['장기요양기관·노인복지법 시설 신고 기준 확인', '소방·무장애(휠체어)·급배수·위생 요건', '인건비 비중 높아 손익분기 매출 관리 필수', '보호자 신뢰·자격·보험'],
      legal: '노인복지법(장기요양기관·노인여가복지시설 신고), 사회서비스 이용권, 건축법·소방, 무장애 편의증진법',
      source: 'Fourth Economy(fourtheconomy.com) · Commons(commons.live) 공개 자료',
      links: [
        { label: 'fourtheconomy.com', url: 'https://www.fourtheconomy.com/' },
        { label: 'commons.live', url: 'https://www.commons.live/' }
      ],
      apply: {
        structureId: 'gov',
        funding: { govSubsidyRate: 30, policyLoan: 3000, policyLoanRate: 3.0, policyLoanGrace: 12, policyLoanMonths: 60, partnerSharePct: 0 },
        property: { dealType: 'lease', deposit: 2500, monthlyRent: 350, mgmtFee: 70, rentFreeMonths: 3, premium: 1000, interiorSupport: 1500 },
        capex: { facilityCost: 16000, workingCapital: 1300 },
        ops: { revenue: 3200, sixthRevenue: 400, baseCogsPct: 18, sixthVariablePct: 30, electricity: 260, labor: 1100, maintenance: 120, marketing: 100, other: 90 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, fundMembers: 0 }
      },
      applyLabel: '시니어 데이케어 수치로 적용'
    },
    {
      id: 'ar-makerspace', flag: '🌍', region: '글로벌 · 어댑티브 리유즈 ④',
      title: '모듈러 공유업무·메이커스페이스',
      subtitle: '큰 평형을 모듈러 부스·공유 오피스·창작 공간으로 분할',
      when: '대학가·업무지구 인근 큰 상가에서 1인 창업자·프리랜서·소규모 팀 수요를 잡을 때.',
      pros: ['모듈러 파티션으로 10~20석 단위 분할 → 임대료 상쇄', '공유 장비·교육·커뮤니티 프로그램으로 추가 매출', '입주율·셀러 이탈을 유연하게 관리', '인테리어를 표준 모듈로 반복·이전 가능'],
      risks: ['전대차·분할 임대는 건물주 동의 필요', '소음·냉난방·전기 용량·방화 구획 확인', '입주율 관리·정산·청소 운영 인력', '장기 임차인 이탈 시 공실 위험'],
      legal: '건물주 전대 동의, 상가건물임대차보호법, 소방·건축법(방화구획·용도), 근린생활시설 해당 여부',
      source: 'Commons(commons.live) · Fourth Economy(fourtheconomy.com) 공개 자료',
      links: [
        { label: 'commons.live', url: 'https://www.commons.live/' },
        { label: 'fourtheconomy.com', url: 'https://www.fourtheconomy.com/' }
      ],
      apply: {
        structureId: 'share',
        funding: { govSubsidyRate: 0, policyLoan: 0, partnerSharePct: 0 },
        capex: { facilityCost: 8000, workingCapital: 700 },
        ops: { revenue: 1600, sixthRevenue: 500, baseCogsPct: 15, sixthVariablePct: 30, electricity: 220, labor: 260, maintenance: 100, marketing: 80, other: 60 },
        property: { dealType: 'lease', deposit: 1500, monthlyRent: 260, mgmtFee: 50, rentFreeMonths: 2, premium: 400, interiorSupport: 1000 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 12, shareBoothRent: 48, shareOccupancyPct: 85, fundMembers: 0 }
      },
      applyLabel: '모듈러 공유업무 수치로 적용'
    },
    {
      id: 'ar-edge', flag: '🌍', region: '글로벌 · 어댑티브 리유즈 ⑤',
      title: '엣지 전산·코로케이션 (소규모 데이터 거점)',
      subtitle: '전력·냉방·통신 조건이 맞는 상가를 엣지 컴퓨팅 거점으로',
      when: '수전 용량·냉방·이중 통신회선·바닥 하중이 확보되고, 도심 지연시간(latency)이 중요한 수요가 있을 때만.',
      pros: ['고정 장기 임차(통신·클라우드·CDN 사업자)로 현금흐름 안정', '도심 상가의 전력·통신 인프라를 고부가가치로 전환', '냉방 폐열을 인근 시설과 연계할 여지', '임대인·운영자 모두 장기 계약 선호'],
      risks: ['전력 증설·이중화·냉방·소방·보안 투자비 큼', '수전 용량·바닥 하중·층고·통신 회선이 안 맞으면 불가', '전자파·소음·24시간 운영 민원', '전문 운영 파트너 없이 개인이 진입하기 어려움'],
      legal: '전기사업법(자가용 전기설비·수전), 건축법 용도(통신·전산실), 소방(가스계 소화설비 등), 통신 관련 인허가·보안 기준',
      source: 'IRES Chicago(ireschicago.com) · Commons(commons.live) 공개 자료',
      links: [
        { label: 'ireschicago.com', url: 'https://www.ireschicago.com/' },
        { label: 'commons.live', url: 'https://www.commons.live/' }
      ],
      apply: {
        structureId: 'loan',
        funding: { govSubsidyRate: 0, policyLoan: 6000, policyLoanRate: 3.4, policyLoanGrace: 12, policyLoanMonths: 84, partnerSharePct: 0 },
        capex: { facilityCost: 16000, workingCapital: 1000 },
        ops: { revenue: 3400, sixthRevenue: 0, baseCogsPct: 8, sixthVariablePct: 30, electricity: 700, labor: 160, maintenance: 260, marketing: 60, other: 80 },
        property: { dealType: 'lease', deposit: 2000, monthlyRent: 300, mgmtFee: 60, rentFreeMonths: 3, premium: 500, interiorSupport: 1500 },
        structure: { landlordRevSharePct: 0, landlordProfitSharePct: 0, shareCount: 0, fundMembers: 0 }
      },
      applyLabel: '엣지 전산 수치로 적용'
    }
  ];

  /* ============================================================
   * 정부 지원·세제·인허가 2026 검증 참고 자료
   * ============================================================ */
  var POLICY_CARDS = [
    {
      id: 'daejeon', flag: '🏛️', tone: 'em', title: '대전 도심 공실 활용 스마트팜 조성사업',
      date: '2026-05-22 공고 · 기업마당(bizinfo.go.kr)',
      body: '도심 빈 상가·공실을 활용한 스마트팜 조성 지원 공고. 시설 구축비 70% 시비 지원 / 자부담 30%(예시 자부담 4.3억 원 조달 조건).',
      point: '시설 구축비 70% 지원으로 자기자본 부담을 크게 낮출 수 있는 대표 사례. 단, 시비 지원은 공모 선정·사업 조건에 따라 달라지므로 공고문 원문과 자부담 조달 계획을 반드시 확인.',
      links: [{ label: '기업마당 bizinfo.go.kr', url: 'https://www.bizinfo.go.kr/' }]
    },
    {
      id: 'mafra', flag: '🌱', tone: 'teal', title: '농식품부 수직농장 규제개혁',
      date: '2024-10 고시 이후 현행',
      body: '바닥면적 165㎡(약 50평) 이상 비농지 건축물 수직농장도 농업경영체 등록 가능. 스마트팜용 LED등·센서·구동기·복합환경제어기 부가가치세 사후환급, 스마트팜 종합자금 포함.',
      point: '50평 이상 상가 건물도 수직농장 농업경영체 등록 검토 가능 → 부가세 사후환급·정책자금 접근성이 열림. 실제 등록 요건·환급 대상 장비 목록은 농식품부 고시·관할 기관 확인.',
      links: [{ label: '농림축산식품부 mafra.go.kr', url: 'https://www.mafra.go.kr/' }]
    },
    {
      id: 'seoulshinmun', flag: '📰', tone: 'amber', title: '단순 생산 vs 6차 산업 수익 차이 (현장 보도)',
      date: '서울신문 2026-01-30 보도',
      body: '단순 생산만 팔면 상추 1kg ≈ 8,000원, 체험 행사 ≈ 80,000원, 교육 프로그램 ≈ 230,000원(약 29배 차이). 단순 생산만으로는 300평 미만에서 수익성이 어려움.',
      point: '6차 산업(체험·교육·카페 연계) + 보조금 + 임대 조건(렌트프리) 설계가 핵심. 본 앱 ④ 역산기의 "6차 매출 비중 상향" 레버가 이 근거를 사용.',
      links: [{ label: '기업마당에서 관련 공고 검색', url: 'https://www.bizinfo.go.kr/' }]
    },
    {
      id: 'zdnet', flag: '🎓', tone: 'indigo', title: '대학가 장기 공실 → 스마트팜 샐러드 매장 전환 사례',
      date: 'ZDNet 2026-11-01 보도',
      body: '대학가 장기 공실을 다수 투자자 자금으로 스마트팜 기반 24시간 신선채소·샐러드 매장으로 전환. 2026 1분기 대학가 공실률 18.8% vs 전국 8.3%.',
      point: '다수 투자자 자금(공동투자) 구조는 참고하되, 토큰증권(STO)·공모형은 자본시장법·회계 검토가 필수. 본 앱 ⑤의 공동투자 워터폴·준법 가드레일과 함께 확인.',
      links: [{ label: '국가법령정보센터 law.go.kr', url: 'https://www.law.go.kr/' }]
    },
    {
      id: 'ftc', flag: '📊', tone: 'violet', title: '공정위 정보공개서 기준 무인업종 지표',
      date: '상권분석 노트 2026-10 정리',
      body: '무인창고(회수 33개월·폐점률 0.0%), 코인노래방(38개월·1.2%), 셀프 포토부스(30개월·17.3%), 스터디카페(81개월·11.4%), 무인카페(71개월·5.8%). 스크린파크골프 80~150평·초기 1.6~2.8억·회수 24~48개월(미성인테리어 2026-07 정리).',
      point: '평균 회수기간이 짧아도 폐점률이 높은 업종(포토부스 등)이 있으므로 회수기간과 폐점률을 함께 볼 것. 본 앱 ③ 비교 매트릭스에 그대로 반영.',
      links: [{ label: '공정거래위원회 가맹정보', url: 'https://www.ftc.go.kr/' }]
    }
  ];

  /* 정책·인허가 체크리스트 (⑦/⑥ 패널에서 공유) */
  var POLICY_CHECKLIST = [
    { id: 'p1', cat: '지원사업', text: '기업마당(bizinfo.go.kr)에서 내 지역 공실·스마트팜·도시재생 공고 검색' },
    { id: 'p2', cat: '지원사업', text: '지자체 도시재생·소상공인·사회적경제 지원 사업 및 조례 확인' },
    { id: 'p3', cat: '지원사업', text: '시설비 보조율·자부담 비율·자부담 조달 계획(현금·융자) 확인' },
    { id: 'p4', cat: '지원사업', text: '보조금 사후관리 의무(용도·기간·처분 제한) 확인' },
    { id: 'p5', cat: '인허가·안전', text: '건축물대장 용도 확인 및 용도변경 가능성(지자체 건축과 사전협의)' },
    { id: 'p6', cat: '인허가·안전', text: '다중이용업소 소방 완비증명 대상 여부(스크린골프·노래방·공유주방 등)' },
    { id: 'p7', cat: '인허가·안전', text: '전기 승압 용량·계약전력(스마트팜 LED·HVAC·스크린 장비)' },
    { id: 'p8', cat: '인허가·안전', text: '급배수·배기·층고(2.8~3.2m)·바닥 하중·주차 확보 확인' },
    { id: 'p9', cat: '인허가·안전', text: '바닥면적 165㎡(약 50평) 이상 시 농업경영체 등록 요건 확인' },
    { id: 'p10', cat: '세제', text: '스마트팜용 LED·센서·구동기·복합환경제어기 부가가치세 사후환급 대상 확인' },
    { id: 'p11', cat: '세제', text: '취득세·재산세·부가세·소득세(법인세) 및 감가상각 처리 세무 검토' },
    { id: 'p12', cat: '세제', text: '스마트팜 종합자금 등 정책자금 자격·금리·거치·상환 조건 확인' },
    { id: 'p13', cat: '임대차·계약', text: '임대차: 렌트프리·원상복구·시설비 분담·인허가 협조 특약 정리' },
    { id: 'p14', cat: '임대차·계약', text: '전대차·위탁운영·수익연동 임대차는 건물주 서면 동의·정산 기준 명시' },
    { id: 'p15', cat: '임대차·계약', text: '공동투자·조합 출자는 원금·확정수익 보장 금지, 투자설명서·리스크 고지' },
    { id: 'p16', cat: '임대차·계약', text: '공모·다수 모집 시 자본시장법(증권신고·사모 50인)·협동조합기본법 검토' }
  ];

  /* 일반 카테고리 비교표 — 경쟁사 실명 0건, 일반 유형명만 사용 */
  var CATEGORY_COMPARE = [
    {
      name: '공실 조건협상형 플랫폼', icon: 'handshake',
      features: '임대인–임차인 조건(렌트프리·월세·TI) 중개·협상 지원',
      strength: '실제 계약 조건 협상에 특화',
      limit: '자금조달 구조·수익성 역산·투자제안서까지는 부족',
      ours: '⑦ 공실 방치 손실·조건 협상 계산기로 3년 NPV 비교 + ④ 역산기 연동'
    },
    {
      name: '공간개발 위탁형', icon: 'building',
      features: '건물주 대신 기획·인테리어·운영을 위탁 운영',
      strength: '전문 운영·시공 역량 제공',
      limit: '위탁 수수료·계약 구조가 복잡, 소규모 공실엔 부담',
      ours: '⑤ 마스터리스·위탁운영형 구조와 ⑧ IR로 조건·수익쉐어를 직접 설계'
    },
    {
      name: '단기 팝업 대여형', icon: 'calendar',
      features: '단기(일·주·월) 팝업 공간 대여 매칭',
      strength: '짧은 기간·낮은 진입장벽',
      limit: '정식 계약 전환·수익성 검증 도구가 없음',
      ours: '🌍 플레이북(영국 Meanwhile Use) + 수익연동 임대차로 정식 전환까지 설계'
    },
    {
      name: '일반 수익률 계산기', icon: 'calculator',
      features: '보증금·월세·매출 입력 수익률 계산',
      strength: '단순 계산은 빠름',
      limit: '정부지원·경매·공동투자 워터폴·8업종 비교는 지원하지 않음',
      ours: '일반 중개·경매 동시 비교 + 8가지 자금구조 + 워터폴 + 20% 역산까지 통합'
    },
    {
      name: '단순 임대 매물 플랫폼', icon: 'store',
      features: '상가 매물 목록·검색·문의',
      strength: '매물 수·지역 커버리지',
      limit: '매물 정보 중심 — 사업모델·재생 전략·공모 제안서는 없음',
      ours: '매물 입력 → 8업종 비교 → 자금구조 → IR·공모 제안서까지 한 화면에서 완결'
    }
  ];

  /* 심사위원 평가 배점 자가점검표 (100점 만점 · 참고 기준) */
  var SCORE_RUBRIC = [
    { cat: '공실 해소·지역성', weight: 20, items: [
      { id: 's1', w: 5, text: '대상 상가의 공실 기간·면적·입지(역세권/대학가/주거밀집도) 자료 정리' },
      { id: 's2', w: 5, text: '지역 공실률·도시공동화 통계(공공 통계·언론 보도) 인용' },
      { id: 's3', w: 5, text: '지역 상권·주민 수요 조사(설문·방문·상권 데이터) 근거' },
      { id: 's4', w: 5, text: '지자체 도시재생·공실 대응 정책·조례와의 정합성' }
    ]},
    { cat: '공공성·일자리 창출', weight: 25, items: [
      { id: 's5', w: 7, text: '고용 계획(청년·중장년·취약계층 인원·직무) 구체화' },
      { id: 's6', w: 6, text: '체험·교육 프로그램 운영 계획(대상·횟수·참여 인원)' },
      { id: 's7', w: 6, text: '지역 협력·로컬 판로(지역 식당·카페·복지시설 등 연계)' },
      { id: 's8', w: 6, text: '취약계층·지역사회 기여(할인·무료 교육·사회공헌)' }
    ]},
    { cat: '사업모델·판로', weight: 25, items: [
      { id: 's9', w: 7, text: '단순 생산이 아닌 6차(체험·교육·구독) 매출 비중 30% 이상', auto: 'sixthShare30' },
      { id: 's10', w: 6, text: '매출·원가·손익 근거(시장 가격·견적·계약서)' },
      { id: 's11', w: 6, text: '판로 확보 계획(사전 MOU·납품처·구독자 목표)' },
      { id: 's12', w: 6, text: '3년 이상 운영 지속성·재투자 계획' }
    ]},
    { cat: '자부담·지속가능성', weight: 20, items: [
      { id: 's13', w: 6, text: '자부담 비율 30% 이상 조달 계획·증빙', auto: 'selfShare30' },
      { id: 's14', w: 5, text: '자금 출처 명확(현금·융자 승인·공동투자 약정)' },
      { id: 's15', w: 5, text: '5년 운영·사후관리 계획(유지보수·인력·교체 주기)' },
      { id: 's16', w: 4, text: '손익분기점·회수기간 계산 제시', auto: 'payback' }
    ]},
    { cat: '인허가·안전', weight: 10, items: [
      { id: 's17', w: 3, text: '건축물대장 용도 확인·용도변경 사전협의' },
      { id: 's18', w: 3, text: '다중이용업소 소방 완비증명 대상 여부 확인' },
      { id: 's19', w: 2, text: '전기 승압·급배수·층고·하역 조건 확인' },
      { id: 's20', w: 2, text: '농업경영체 등록(165㎡ 이상)·부가세 사후환급 대상 확인' }
    ]}
  ];

  /* ============================================================
   * v1.2 · ② PaiBox형 — 수선 요청 → 개략 견적·시공 매칭 체크 (규칙 기반 참고 단가)
   * 외부 시공업체 실시간 API·자동 배정 미연동. 공개 시세를 참고한 「범위」이며 실제 견적이 아닙니다.
   * 금액 단위: 만원 (VAT 별도 기준)
   * ============================================================ */
  var REPAIR = {
    items: [
      { id: 'leak', name: '누수', emoji: '💧', unit: 'case', min: 40, max: 150, note: '누수 탐지·배관 교체 범위에 따라 차이가 큼' },
      { id: 'electric', name: '전기', emoji: '⚡', unit: 'case', min: 20, max: 80, note: '분전반·콘센트·배선 보수 기준' },
      { id: 'light', name: '조명', emoji: '💡', unit: 'pyeong', min: 1.5, max: 4, note: 'LED 교체·추가 설치, 평당 기준' },
      { id: 'paint', name: '도장', emoji: '🎨', unit: 'pyeong', min: 2.5, max: 6, note: '내부 벽·천장 도장, 평당 기준' },
      { id: 'floor', name: '바닥', emoji: '🪵', unit: 'pyeong', min: 3, max: 9, note: '장판·타일·데크 보수, 평당 기준' },
      { id: 'sign', name: '간판', emoji: '🪧', unit: 'case', min: 60, max: 250, note: '돌출·채널 간판 제작·교체 기준' },
      { id: 'glass', name: '유리', emoji: '🪟', unit: 'case', min: 15, max: 90, note: '유리 교체·방충·출입문 수리 기준' },
      { id: 'waterproof', name: '방수', emoji: '🧰', unit: 'pyeong', min: 4, max: 12, note: '옥상·화장실 방수, 평당 기준' },
      { id: 'facility', name: '설비', emoji: '🚰', unit: 'case', min: 20, max: 120, note: '수도·배수·보일러·에어컨 보수 기준' },
      { id: 'demo', name: '철거', emoji: '🧱', unit: 'pyeong', min: 3, max: 8, note: '내부 철거·폐기물 반출, 평당 기준' }
    ],
    urgency: [
      { id: 'urgent', label: '긴급 (24~48시간 내)', lo: 1.2, hi: 1.4 },
      { id: 'normal', label: '보통 (1주 내)', lo: 1.0, hi: 1.0 },
      { id: 'relaxed', label: '여유 (2주 이상)', lo: 0.85, hi: 0.9 }
    ],
    questions: [
      '견적에 자재비·인건비·폐기물 처리비·청소비가 모두 포함되어 있나요? 빠진 항목이 있으면 따로 알려주세요.',
      '표시 금액은 부가세(VAT) 포함인가요, 별도인가요?',
      '착공 가능일과 실제 작업 기간(일수)은 며칠인가요?',
      '작업 후 하자 보증 기간과 보증 범위(재시공 포함 여부)는 어떻게 되나요?',
      '현장 실측 후 견적이 바뀔 수 있는 항목은 무엇이고, 추가 비용 발생 시 사전에 서면으로 동의받는 절차가 있나요?',
      '계약금·중도금·잔금 비율과 입금 계좌 명의(사업자 명의 일치 여부)를 알려주세요.'
    ],
    checklist: [
      { id: 'rc1', t: '사업자등록증·업태·면허(전기·소방·설비 등 해당 시) 확인' },
      { id: 'rc2', t: '배상책임보험·근로자 보험(산재) 가입 여부 확인' },
      { id: 'rc3', t: '비슷한 현장 실적·후기 2건 이상 확인' },
      { id: 'rc4', t: '현장 실측 후 항목별 단가·수량이 적힌 서면 견적서 받기' },
      { id: 'rc5', t: '같은 조건으로 최소 3곳 견적 비교' },
      { id: 'rc6', t: '계약서·공정표(착공일·완료일·하자 보증) 서면 작성' },
      { id: 'rc7', t: '입금 계좌가 사업자 명의와 일치하는지 확인' },
      { id: 'rc8', t: '선금 비율은 30% 이하, 잔금은 완료 확인 후 지급' }
    ]
  };

  /* ============================================================
   * v1.2 · 48회차 ③ Fifth Dimension(Ellie)형 — 투자심의서(IC 메모) 1장 빌더 (입력 근거 기준 정리)
   * 외부 등기·시세 API 미연동. 규칙 기반 참고 정리이며 투자 권유가 아닙니다.
   * ============================================================ */
  var ICMEMO = {
    risks: [
      { id: 'rk1', t: '인근 공실·빈 점포 3곳 이상 (수요 약함)' },
      { id: 'rk2', t: '월세 대비 예상 매출·임차 수요 부족' },
      { id: 'rk3', t: '건물 노후로 추가 수선·법령 보완 필요' },
      { id: 'rk4', t: '권리관계(근저당·가압류·임대차 승계) 확인 필요' },
      { id: 'rk5', t: '업종·인허가 제한(용도지역·소방·주차)' }
    ]
  };

  /* 앱 안내 3요소 */
  var GUIDE = {
    what: '공실 상가 재생 프로젝트(Vacancy Regen Studio) v1.5은 비어 있는 상가를 수익 프로젝트로 바꾸기 위한 올인원 시뮬레이터입니다. 일반 중개 매물(임차·매매)과 경매 매물(낙찰가·취득비·명도비)을 모두 다루고, v1.3에서 🏛️ 정부 로드맵·RE:CORE(2027년 1월 접수 — 자가진단·10년 상생협약 시뮬레이터·주거전환 14 체크리스트·LH 매입약정 비교·전략 A/B 비교·1장 브리프 인쇄)와 🎬 박쌤 강의 10강+소개를 더했습니다. 정부 지원·자기자금·정책 융자·공동투자·마스터리스·수익연동 임대차·공유상점·협동조합까지 8가지 자금·딜 구조, 업종 8종 수지 비교, 월 20% 수익률 역산, 공실 방치 손실·조건 협상, 정부 공모용 제안서와 투자 IR까지 한 화면에서 계산합니다. v1.4에서는 🧾 공실 IM·담보검토 탭(공실 상가 재생 매각 IM · 매수·경매 저가 선점 투자분석 BUY·HOLD·PASS · 리모델링·담보 사전검토 · 7축 고정 산식 100점 · 전략 A vs B 숫자 교차검증 비교표 · 정부 로드맵·RE:CORE 자가진단 자동 연동 · 커버레터·NDA · A4 인쇄/Markdown/HTML/JSON) v1.5에서는 📋 인허가·보완 자동화 탭(상가 재생 인허가 4트랙 — 용도변경 · 대수선·리모델링 · RE:CORE·지자체 공모 사전 행정 · LH 비주택 리모델링 매입약정 · 자동 서류 체크리스트 · 제출 단계 진행바 · 보완요청 방어 8선 · D-Day 트래커 · 1장 브리프)을 더했습니다.',
    how: [
      '② 매물 스튜디오에서 프리셋(100평 도심 스마트팜·50평 무인창고·110평 스크린파크골프·35평 공유주방·80평 대학가 샐러드팜)을 고르거나 내 매물 조건을 직접 입력합니다.',
      '③ 업종 8종 비교 매트릭스에서 면적·층고·주차 적합도와 회수기간을 나란히 봅니다.',
      '⑤ 자금조달에서 8가지 구조 중 하나를 골라 "적용"하면 대시보드·20% 역산기가 즉시 다시 계산됩니다.',
      '④ 월 20% 역산기에서 현재 부족액(갭)과 5가지 레버(보조금 70%·렌트프리/월세 인하·6차 매출·시설비 절감·저리 융자)를 확인하고 원클릭으로 비교합니다.',
      '⑧ 투자제안서·공모에서 「정부지원·공모 심사 통과용 제안서」 100점 자가점검 후 인쇄(A4)·PNG·텍스트 복사로 제출합니다.',
      '⑩ 저장소에서 후보를 최대 20개 저장·비교하고 JSON/CSV로 백업합니다. 모든 데이터는 내 브라우저에만 저장됩니다.',
      '⑬ 수선 견적·매칭 탭에서 증상·부위 10종·면적·긴급도를 고르면 참고 단가 범위와 견적 비교 질문지 6종·업체 체크리스트를 복사·A4로 정리합니다.',
      '⑭ IC 메모 탭에서 매물 금액·예상 수선비·공실 위험 5항목·근거 메모를 넣으면 투자심의서 1장(리스크 신호등·근거 인용)이 만들어집니다.',
      '🏛️ 정부 로드맵 탭에서 RE:CORE 10호 요건·가점 자가진단 → 10년 운영계획·상생협약 시뮬레이터 → 주거전환 14 체크리스트 → 「1장 브리프 인쇄」로 건물주·지자체 제출용 1장을 만들고, 「1장 사업 제안서 보기」로 proposal.html을 열어 인쇄합니다.',
      '🎬 박쌤 강의 탭에서 소개 영상과 1~10강(전 강의 무료)을 앱 안에서 바로 봅니다. 영상은 서비스워커 캐시에서 제외되어 용량을 차지하지 않습니다.',
      '🧾 공실 IM·담보검토 탭에서 공실 상가 재생 매각 IM · 매수·경매 저가 선점 투자분석(BUY·HOLD·PASS) · 리모델링·담보 사전검토 3종 문서를 만듭니다. 7축 고정 산식(합계 100점) · 보수/기준/상방 3시나리오 · 전략 A vs B 숫자 교차검증 비교표 · 정부 로드맵·RE:CORE 자가진단 연동 정책수혜 적합도 · 출처 4유형 배지 · 미확인·추가 실사 목록 · 커버레터·NDA · A4 인쇄/Markdown 복사/HTML 다운로드/JSON 저장·불러오기.'
,
      '📋 인허가·보완 자동화 탭에서 상가 재생 인허가 4트랙(용도변경 · 대수선·리모델링 · RE:CORE·지자체 공모 사전 행정 · LH 비주택 매입약정)을 골라 자동 서류 체크리스트 · 제출 단계 진행바 · 보완요청 방어 8선 · 보완 요청 D-Day 트래커 · 1장 브리프(복사·A4 인쇄)를 확인합니다.'
    ],
    who: '포항·지역 공인중개사와 상가 임대인, 공실 상가를 임차해 재생 사업을 하려는 예비 창업자·소상공인, 지자체 공모·도시재생 사업 담당자, 소규모 공동투자·협동조합을 준비하는 분께 추천합니다.'
  };

  var DIAGNOSTIC = {
    monthlyTargetNote: '월 20%는 연 단순환산 240%에 해당하는 매우 공격적인 목표입니다. 이 앱은 목표 달성 여부를 있는 그대로(달성/미달) 표시하며, 감가상각·법인세·소득세·부가가치세는 별도 검토가 필요합니다.'
  };

  return {
    STORAGE_KEY: STORAGE_KEY,
    MODELS: MODELS,
    MODEL_REFS: MODEL_REFS,
    PRESETS: PRESETS,
    STRUCTURES: STRUCTURES,
    PLAYBOOK: PLAYBOOK,
    POLICY_CARDS: POLICY_CARDS,
    POLICY_CHECKLIST: POLICY_CHECKLIST,
    CATEGORY_COMPARE: CATEGORY_COMPARE,
    SCORE_RUBRIC: SCORE_RUBRIC,
    REPAIR: REPAIR,
    ICMEMO: ICMEMO,
    GUIDE: GUIDE,
    DIAGNOSTIC: DIAGNOSTIC
  };
})();
