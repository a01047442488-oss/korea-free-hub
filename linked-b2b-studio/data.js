/* =========================================================================
   연계고용 B2B 매칭허브 (LinkedB2B Hub) v1.0 — data.js
   시장·제도 조사 데이터(2026-12-24 확인) · 자체 작성 · 외부 요청 0건
   ※ 모든 수치는 공개 자료(정부 고시·공단 안내·언론 보도)를 정리한 참고값이며,
     최종 법령·금액·감면 여부는 반드시 공식 원문과 한국장애인고용공단 심사로 확인하세요.
   ========================================================================= */
(function () {
  'use strict';

  var LB = {};

  LB.meta = {
    name: '연계고용 B2B 매칭허브',
    nameEn: 'LinkedB2B Hub',
    version: '1.0',
    updated: '2026-12-24',
    year: 2026
  };

  /* ---------------- 법정 기준 (2026년 고시 기준) ---------------- */
  LB.legal = {
    rate: {
      private2026: 3.1,
      private2027: 3.3,
      private2029: 3.5,
      public2026: 3.8,
      note: '민간 3.1%(2026) → 3.3%(2027~2028) → 3.5%(2029~), 공공 3.8% (시행령 제25조, 2027.1.1 시행 개정)'
    },
    dutyMinWorkers: 50,      /* 의무고용 대상: 월 평균 상시근로자 50명 이상 */
    levyMinWorkers: 100,     /* 부담금 신고·납부 대상: 월 평균 상시근로자 100명 이상 */
    base: 1295000,           /* 2026년 부담기초액 (3/4 이상 고용 시) */
    baseTiers: [
      { key: 'over34',    label: '의무고용인원의 3/4 이상 고용',       amount: 1295000 },
      { key: 'half34',    label: '1/2 이상 ~ 3/4 미만 고용',          amount: 1372700 },
      { key: 'quarter12', label: '1/4 이상 ~ 1/2 미만 고용',          amount: 1554000 },
      { key: 'under14',   label: '1/4 미만 고용 (1명 이상)',          amount: 1813000 },
      { key: 'none',      label: '장애인을 한 명도 고용하지 않은 경우', amount: 2156880 }
    ],
    exemption: {
      levyCapRatio: 0.9,       /* 부담금 납부 총액의 90% 이내 */
      contractCapRatio: 0.5,   /* 연간 도급액의 50% 이내 */
      base: 1295000,           /* 감면 산식에는 가산 없는 부담기초액 적용 */
      deadlinePrivate: '다음 연도 1월 10일까지',
      deadlinePublic: '다음 연도 4월 30일까지',
      processDays: 15,
      contractMinYears: 1,
      contractMinMonthsPublic: 3
    },
    levyFormula: '연간 부담금 = Σ(월 미달고용인원 × 고용 수준별 부담기초액) − 장려금 − 연계고용 부담금 감면 승인액',
    exemptionFormula: '월 감면액 = 수급액 비율(수급액 ÷ 대상 사업장 연 매출) × 인정 장애인근로자 수 × 부담기초액(1,295,000원)',
    exemptionCap: '최종 감면액 = min(산정 감면액, 연간 부담금 × 90%, 연간 도급액 × 50%)'
  };

  /* ---------------- 5대 유망 정기구독 품목 ---------------- */
  LB.products = [
    {
      id: 'flower',
      name: '꽃 · 플랜테리어',
      short: '꽃 구독',
      icon: 'flower',
      theme: 'gold',
      tagline: '사무실·로비·환영 선물을 정기 배송. 1인 청각장애 플로리스트 사례가 만든 대표 B2B 모델.',
      initMin: 300, initMax: 800,          /* 만원 */
      turnoverDays: [2, 7],                /* 재고 회전(신선도) */
      depreciation: 2,                     /* 1~5 (높을수록 감가 위험 큼) */
      fit: 5,                              /* 연계고용 도급 적합도(평가) */
      marginMin: 25, marginMax: 40,        /* 영업이익률 % */
      monthlyTicket: 30,                   /* 거래처당 권장 월 계약 단가(만원) */
      domainCount: 24,                     /* 공단 등록 연계고용 사업장 중 식품·음료 (2024) */
      domainNote: '식품·음료 24개소 등록',
      refs: '구독자 3,000여 명·재구매율 84% 사례, 2025 연매출 10.2억 원(사회적기업)',
      risk: '신선도·파손 관리, 시즌 단가 변동, 꽃 유통 단계 축소가 마진의 핵심',
      contract: '월 1~4회 정기 배송(2주·4주 주기), 웰컴플라워·로비 플랜테리어는 월 1회 교체'
    },
    {
      id: 'coffee',
      name: '커피 · 원두 · 다과',
      short: '커피·다과',
      icon: 'coffee',
      theme: 'teal',
      tagline: '머신 렌탈 + 원두·간식 정기 배송. 재계약률이 높아 반복매출(ARR)이 가장 안정적.',
      initMin: 200, initMax: 1000,
      turnoverDays: [14, 30],
      depreciation: 3,
      fit: 4,
      marginMin: 15, marginMax: 30,
      monthlyTicket: 40,
      domainCount: 24,
      domainNote: '식품·음료 24개소 등록',
      refs: '원두데일리 재계약률 99%·3년 연속 흑자, 오피스 커피 구독 고객사 97%가 24개월 이상 이용',
      risk: '원두 가격·머신 감가, 경쟁 심화로 단가 인하 압력',
      contract: '월 1~2회 원두 납품 + 머신 관리, 다과는 주 1회 진열형'
    },
    {
      id: 'hygiene',
      name: '방역 · 위생소독',
      short: '방역·소독',
      icon: 'spray',
      theme: 'royal',
      tagline: '월·분기 정기 방역(소독) 용역. 재고가 없고 초기 투자가 작아 무점포 구독에 가장 적합.',
      initMin: 100, initMax: 300,
      turnoverDays: [0, 1],
      depreciation: 1,
      fit: 4,
      marginMin: 35, marginMax: 55,
      monthlyTicket: 25,
      domainCount: 17,
      domainNote: '청소·위생관리 17개소 등록',
      refs: '등록 사업장 업종 4위(청소·위생관리), 용역형 도급으로 정산이 단순',
      risk: '자격·약제 안전, 현장 인력 의존, 계절별 수요 편차',
      contract: '월 1회 또는 분기 1회 정기 소독, 연간 도급계약·월 정산'
    },
    {
      id: 'office',
      name: '사무 · 인쇄물',
      short: '사무·인쇄',
      icon: 'printer',
      theme: 'indigo',
      tagline: '복사용지·소모품·인쇄물 정기 납품. 등록 사업장 업종 2위로 공급자 풀이 두텁다.',
      initMin: 300, initMax: 1000,
      turnoverDays: [7, 14],
      depreciation: 4,
      fit: 5,
      marginMin: 20, marginMax: 35,
      monthlyTicket: 30,
      domainCount: 27,
      domainNote: '인쇄 관련 27개소 등록(2위)',
      refs: '인쇄·사무용품 구독 라인업 확장 사례(복사용지·오피스용품 케어), 등록 사업장 27개소',
      risk: '인쇄 설비 감가, 단가 경쟁, 원청 발주 변동',
      contract: '월 1~2회 자동 정기 배송, 인쇄물은 월별 발주·납품'
    },
    {
      id: 'facility',
      name: '조경 · 시설 · 미화',
      short: '조경·미화',
      icon: 'leaf',
      theme: 'emerald',
      tagline: '화단·실내정원 관리, 청소·세탁(미화)까지 묶는 용역형 구독. 도급 항목이 폭넓다.',
      initMin: 150, initMax: 500,
      turnoverDays: [0, 3],
      depreciation: 2,
      fit: 4,
      marginMin: 20, marginMax: 35,
      monthlyTicket: 35,
      domainCount: 60,
      domainNote: '세탁(미화) 60개소가 등록 1위 · 청소·위생 17개소',
      refs: '등록 사업장 중 세탁 60개소(1위), 청소·위생관리 17개소',
      risk: '현장 인력 관리, 장마·동절기 작업 편차, 용역 단가',
      contract: '월 1~4회 정기 방문, 연간 도급계약으로 월별 정산'
    }
  ];

  /* ---------------- 반면교사: 무인매장·셀프사진관 통계 ---------------- */
  LB.riskFacts = [
    { label: '즉석사진 촬영기 운영업 폐업', value: '176건 → 611건', sub: '2020년 → 2024년, 4년 만에 약 3.5배', src: '국세청 자료(국회 제출)·연합뉴스TV 2026-02-17' },
    { label: '같은 업종 과세표준(매출)', value: '1,344억 → 3,196억', sub: '2020년 → 2024년, 4년 만에 2.4배 — 시장은 커졌는데 폐업이 더 빨리 늘었다', src: '국세청 자료·서울경제 2026-02-17' },
    { label: '포토 키오스크 중고가', value: '신품 1,000만+ → 200~300만', sub: '급매는 100만 원대까지 하락(2025년 6월 보도)', src: '비즈한국 2025-06-02' },
    { label: '대표 브랜드 매장 수', value: '401 → 383 → 330여', sub: '2022년 → 2023년 → 2025년. 2022년 45억 → 2024년 영업손실 47억', src: '비즈한국 2025-06-02' },
    { label: '2년 생존율', value: '셀프사진관 74.1%', sub: '전체 새 가게 81.5%보다 낮음(2023.9~2024.9 개업, 표본 81곳)', src: '입지맵 상권분석 연구소 2026-11-14' },
    { label: '창업 비용(10평)', value: '약 1억 원', sub: '키오스크 대당 약 1,500만 원 + 인테리어 약 2,500만 원(2023년 보도)', src: '매경이코노미(2023.3) 인용·플랜차이즈 2026-11-13' },
    { label: 'B2B 구독 재계약률', value: '99% · 97%', sub: '원두데일리 재계약률 99%, 오피스 커피 구독 고객사 97%가 24개월 이상 이용', src: '머니투데이 2025-04-09 · 서울경제 2022-11-18' }
  ];

  /* ---------------- 시장·제도 통계 ---------------- */
  LB.stats = {
    exemptionAmount: [
      { year: '2022', eok: 205.34 },
      { year: '2023', eok: 233.32 },
      { year: '2024', eok: 254.99 }
    ],
    exemption2024Split: { privateEok: 237.03, publicEok: 17.96, big1000Eok: 161.16 },
    registeredWorkshops: { total: 184, laundry: 60, print: 27, food: 24, hygiene: 17, regYear: 2024 },
    standard2025: [
      { year: '2021', count: 566 },
      { year: '2022', count: 622 },
      { year: '2023', count: 694 },
      { year: '2024', count: 797 },
      { year: '2025', count: 873 }
    ],
    standard2026Jun: 889,
    standard2026Sep: { total: 921, subsidiary: 195 },
    standardWorkers2025: { disabled: 34887, severe: 15645 },
    revocation: { y2024: 40, y2025: 65, voluntary2024: 24, voluntary2025: 50 },
    approvals: { y2024: 1213, y2025: 1525 }
  };

  /* ---------------- 해외 벤치마크 ---------------- */
  LB.global = [
    {
      id: 'uk',
      country: '영국',
      title: 'Buy Social Corporate Challenge',
      org: 'Social Enterprise UK (2016~)',
      icon: 'building',
      theme: 'royal',
      headline: '36개 대기업이 사회적기업 구매에 누적 £864m 집행 (2016~2025)',
      points: [
        '2025년 한 해 £209.4m(약 3,700억 원대)을 사회적기업에 지출',
        '2016년 7개 기업 → 2025년 36개 대기업 참여',
        '2,583개 사회적기업이 납품, 7,863개 일자리 창출, £78m 재투자',
        '2025년 계약 분야: 컨설팅 16.3% · 교육 14.1% · HR·웰빙 12.8% · 시설관리 6.9% · 식음료 5.1%',
        '영국 사회적기업의 60% 이상이 B2B 시장에서 거래',
        '2026년 말 £1bn 목표, 2027년부터 2단계(BSCC v2.0) 시작'
      ],
      lesson: '대기업 구매 담당자가 사회적기업 공급망을 “정기 구매 채널”로 쓰는 구조 — 국내 연계고용 도급과 같은 논리.'
    },
    {
      id: 'us',
      country: '미국',
      title: 'Disability:IN Supplier Inclusion Program(DOBE)',
      org: 'Disability:IN (2010~)',
      icon: 'shield',
      theme: 'emerald',
      headline: '장애인 소유 기업(DOBE) 인증 1,000곳 돌파, 매출 $5B+ · 고용 21,000명+',
      points: [
        'DOBE = 장애인 지분 51% 이상 기업. 1,000곳 인증(2025), 82%가 장애인 고용 중위수 이상',
        '인증 DOBE에 지출하는 기업 비율 27%(2015) → 56%(2024)',
        'Billion Dollar Roundtable(43개 대기업)이 DOBE 지출을 공급망 다양성 실적에 산입',
        'B Corp·Disability Index 등 ESG 평가와 연동된 공급망 지표',
        '다만 연방 조달 프로그램에는 장애인 소유 기업이 아직 포함되지 않음(연구 2025)'
      ],
      lesson: '“장애인 고용”을 기업 공급망 지표(Supplier Diversity)로 측정·공개하는 방식 — 제안서의 ESG 논거로 쓰기 좋다.'
    },
    {
      id: 'jp',
      country: '일본',
      title: '농복연계(農福連携) · 특례자회사',
      org: '농림수산성 · 후생노동성',
      icon: 'leaf',
      theme: 'gold',
      headline: '농복연계 참여 주체 8,949곳(2025년 말), 2030년 12,000곳 목표',
      points: [
        '2019년 약 4,000곳 → 2023년 7,179곳 → 2025년 말 8,949곳',
        '특례자회사 614곳 중 60곳이 농업 활동(2024년)',
        '쿄마루엔(시즈오카): 직원 106명 중 장애인 25명, 28년간 매출 9배(2023년 6억 엔)',
        '농복연계 참여 농업경영체의 약 8할이 “수익성 향상에 효과”, 약 6할 “귀중한 전력”',
        'JA 온라인몰에 농복연계 상품 전용 코너 운영'
      ],
      lesson: '복지(고용)와 사업(매출)을 한 계약으로 묶고, 판로를 기업 구매·농협 채널로 넓힌 모델.'
    }
  ];

  LB.flip = {
    name: '플립플라워 (Flip Flower)',
    founded: '2019년 설립 · 서울 마포',
    ceo: '박경돈 대표',
    badge: '고용노동부 인증 사회적기업',
    summary: '여성 청각장애 플로리스트가 꽃을 만들고, 소비자·기업에 정기구독으로 배송하는 화훼 구독 모델. 2020년부터 청각장애 플로리스트 양성과정을 운영해 22명을 배출했고, 최근에는 연계고용을 통한 B2B·B2G 확장을 추진한다.',
    numbers: [
      { label: '2023년 매출', value: '5.0억 원' },
      { label: '2024년 매출', value: '6.2억 원' },
      { label: '2025년 매출', value: '10.2억 원' },
      { label: '2025년 영업이익', value: '9,598만 원 (흑자 전환)' },
      { label: '2026년 매출 전망', value: '20억 원 예정 (KTV 방송)' },
      { label: '구독자', value: '3,000여 명 · 월 3,000여 건' },
      { label: '재구매율 · 만족도', value: '84% · 4.9점' },
      { label: '직원', value: '12명 모두 여성 청각장애인(2026.2 보도)' }
    ],
    price: '정기구독 1만 8,900원~3만 원 (2주·4주 주기, M·L, 매 배송 5~6종)',
    timeline: [
      { date: '2019', text: '주식회사 플립 설립 (10월)' },
      { date: '2020', text: '고용노동부 (예비)사회적기업 지정 · 청각장애 일자리개발 협약' },
      { date: '2021', text: '코로나로 기업 고객 이탈 → 가정 구독으로 전환, 양성·고용 확대' },
      { date: '2025', text: '매출 10.2억 원, 영업이익 흑자 전환 · 임팩트스퀘어 초기 투자 · 사회적기업 투자유치 대회 2관왕' },
      { date: '2026', text: 'KTV 국민방송 보도(12.8) · “연계고용을 통한 B2B 확장” · 2026 매출 20억 원 예정' },
      { date: '2026.10', text: '글로벌 뷰티 기업 뉴셀렉트와 B2B MOU — 신규 입사자 웰컴플라워 정기 공급' }
    ],
    takeaway: '포인트는 “꽃을 판다”가 아니라 ① 사회적기업·장애인 고용 실적을 계약 근거로 만들고 ② 기업 정기구독(웰컴플라워·로비 꽃)으로 반복매출을 확보하며 ③ 연계고용 부담금 감면이라는 고객의 재무 인센티브를 붙인 구조입니다.'
  };

  /* ---------------- 체크리스트 (계약 전 필수 확인 8단계) ---------------- */
  LB.checklist = [
    {
      id: 'c1', title: '부담금 납부 의무 사업주인가?',
      desc: '월 평균 상시근로자 100명 이상(민간) 또는 기관이면 부담금 신고·납부 대상입니다. 50~99명은 의무고용은 있으나 부담금 신고 대상은 아닙니다. 부담금이 있어야 감면 효과도 생깁니다.',
      tip: '50명 미만은 의무 없음 · 50~99명은 “부담금 0” → 감면보다 ESG·사회가치 논거로 접근'
    },
    {
      id: 'c2', title: '연계고용 대상 사업장인지 확인',
      desc: '「장애인복지법」 제58조의 장애인 직업재활시설(보호작업장·근로사업장 등) 또는 「장애인고용촉진 및 직업재활법」 제22조의4에 따른 인증 장애인표준사업장이어야 합니다. 자회사형 표준사업장은 연계고용 대상에서 제외됩니다.',
      tip: '표준사업장 인증 현황은 공단 표준사업장 정보(gachiilteo.or.kr)에서 확인'
    },
    {
      id: 'c3', title: '직접 생산(하도급 금지) 확인',
      desc: '대상 사업장이 다른 사업장에 하도급을 주어 계약을 이행한 경우에는 부담금 감면 대상에서 제외됩니다. 생산·용역이 대상 사업장의 장애인 근로자 손으로 이뤄지는지 확인하세요.',
      tip: '납품 품목이 실제 생산 품목·용역 범위 안에 있는지 계약서에 명시'
    },
    {
      id: 'c4', title: '도급계약 필수사항 · 기간 1년 이상',
      desc: '도급내용(규격·수량·공정 등)과 일의 완성 시기, 보수금액과 재료비·노무비 산출내역(월별 확정 금액), 1년 이상 계약기간을 반드시 넣습니다. 국가·지자체·교육청은 3개월 이상도 인정됩니다.',
      tip: '공단이 배포하는 연계고용 표준도급계약서 양식을 활용'
    },
    {
      id: 'c5', title: '장애인 근로자 요건 충족(최저임금 이상·중증 2배)',
      desc: '대상 사업장의 상시근로자인 장애인 근로자 중 최저임금 이상을 받는 사람만 감면 산정에 포함됩니다. 중증장애인은 1명을 2명으로 인정합니다.',
      tip: '월별 임금대장과 장애인등록증 사본으로 입증'
    },
    {
      id: 'c6', title: '월별 발주·납품·세금계산서 정산',
      desc: '계약서에 정한 정산 일정에 따라 납품 내역을 정산하고 세금계산서·거래명세서를 발행합니다. 도급 약정이 없거나 이행이 완성되지 않은 달은 그 달 감면액을 산정하지 않습니다.',
      tip: '월별 거래금액이 곧 수급액 비율의 분자 → 거래 내역을 월 단위로 남기세요'
    },
    {
      id: 'c7', title: '감면 신청 기한·구비서류 5종 준비',
      desc: '민간·공공기관은 다음 연도 1월 10일까지, 국가·지자체·교육청은 4월 30일까지 관할 공단 지역본부·지사에 전자·우편·방문 신청합니다. 서류: ① 감면신청서 ② 도급계약서 사본 ③ 보수 지급 영수증 사본 ④ 대상 사업장 매출 확인서류 ⑤ 장애인 근로자 입증서류. 접수 후 15일 이내 결정 통지.',
      tip: '대상 사업장의 결산서·부가가치세 과세표준증명·매출처별 세금계산서 합계표를 미리 받아 두세요'
    },
    {
      id: 'c8', title: '감면 한도와 잔여 부담금 확인',
      desc: '감면 총액은 해당 연도 부담금 납부 총액의 90% 이내, 연간 도급액의 50% 이내 중 작은 금액입니다. 남은 부담금은 부담금 신고 시 반영됩니다.',
      tip: '계산기 탭에서 예상 감면액과 실질 구독 단가를 먼저 확인하세요'
    }
  ];

  LB.docs = [
    '부담금 감면신청서 (공단 양식)',
    '연계고용 도급계약서 사본',
    '보수 지급 영수증 사본 (이체내역·세금계산서)',
    '대상 사업장 매출 확인서류 (결산서·손익계산서·부가세 과세표준증명 등)',
    '장애인 근로자 입증서류 (월별 임금대장·장애인등록증 사본)'
  ];

  LB.timeline = [
    { step: '계약', text: '연계고용 도급계약(1년 이상) 체결', icon: 'doc' },
    { step: '납품', text: '월별 발주·납품·세금계산서·보수 지급', icon: 'box' },
    { step: '신청', text: '다음 연도 1월 10일까지 공단 신청 (공공 4월 30일)', icon: 'check' },
    { step: '심사', text: '접수 후 15일 이내 감면 여부·금액 결정·통지', icon: 'shield' },
    { step: '반영', text: '부담금 신고 시 감면 승인액 차감', icon: 'coin' }
  ];

  /* ---------------- 제안서 기본 문구 ---------------- */
  LB.proposalDefaults = {
    company: '예시기업 주식회사',
    industry: '제조업',
    workers: 300,
    contact: '담당자님',
    productId: 'flower',
    sender: '지역 연계고용 공급기업 담당자'
  };

  /* ---------------- 출처 목록 ---------------- */
  LB.sources = [
    { id: 1, org: '국가법령정보센터', title: '장애인고용촉진 및 직업재활법 시행령 (제25조 의무고용률, 2027.1.1 시행 개정)', url: 'https://www.law.go.kr/%EB%B2%95%EB%A0%B9/%EC%9E%A5%EC%95%A0%EC%9D%B8%EA%B3%A0%EC%9A%A9%EC%B4%89%EC%A7%84+%EB%B0%8F+%EC%A7%81%EC%97%85%EC%9E%AC%ED%99%9C%EB%B2%95+%EC%8B%9C%ED%96%89%EB%A0%B9', note: '2027~2028년 민간 3.3%, 2029년 이후 3.5%' },
    { id: 2, org: '한국장애인고용공단', title: '장애인 고용의무제도 · 연도별 의무고용률', url: 'https://www.kead.or.kr/emplyobsys/cntntsPage.do', note: '2026년 민간 3.1% · 공공 3.8%' },
    { id: 3, org: '고용노동부 고시 제2025-133호', title: '장애인 고용부담금의 부담기초액 (2026.1.1~12.31)', url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=160994133', note: '1,295,000 / 1,372,700 / 1,554,000 / 1,813,000 / 2,156,880원' },
    { id: 4, org: '한국장애인고용공단', title: '장애인고용부담금 부담금 산정방법', url: 'https://www.kead.or.kr/howclclt/cntntsPage.do?menuId=MENU0674', note: '월별 의무인원 = 상시근로자 × 31/1000(버림), 미달인원 × 기초액' },
    { id: 5, org: '한국장애인고용공단', title: '연계고용 부담금 감면제도 — 제도설명', url: 'https://www.kead.or.kr/rdtsysdesc/cntntsPage.do?menuId=MENU0682', note: '대상 사업장·계약 요건·신청 절차·구비서류·기한' },
    { id: 6, org: '한국장애인고용공단', title: '연계고용 부담금 감면 — 계산방법 및 예시', url: 'https://www.kead.or.kr/rdtclcmth/cntntsPage.do?menuId=MENU0683', note: '수급액 비율 × 인정 장애인근로자 수 × 1,295,000원, 90%·50% 한도' },
    { id: 7, org: '고용노동부 고시 제2024-100호', title: '연계고용에 따른 부담금 감면기준 (제4조·별표)', url: 'https://www.law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%EC%97%B0%EA%B3%84%EA%B3%A0%EC%9A%A9%EC%97%90%EB%94%B0%EB%A5%B8%EB%B6%80%EB%8B%B4%EA%B8%88%EA%B0%90%EB%A9%B4%EA%B8%B0%EC%A4%80', note: '감면 총액 90% 이내, 도급액의 50% 초과 불가' },
    { id: 8, org: '한국장애인고용공단 e신고서비스', title: '연계고용 부담금 감면신청 안내', url: 'https://www.esingo.or.kr/content/02_business/03_3exemption_content.do', note: '계약 내용·감면 예시·신청 기한' },
    { id: 9, org: '정부24', title: '부담금 감면 신청(사업주)', url: 'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=14900000491&HighCtgCD=A05004&tp_seq=', note: '처리기간 15일 · 신청 시기 1월 10일 · 제출 서류' },
    { id: 10, org: '브릿지경제 (2024-10-22)', title: '이용우 “장애인 연계고용 감면 부담금 3년간 매년 200억 원 이상”', url: 'https://www.viva100.com/article/20241022501415', note: '2022~2024 감면액, 등록 연계고용 사업장 184개 업종 분포, 90% 상향' },
    { id: 11, org: '미디어펜 (2024-10-23)', title: '장애인 연계고용으로 연 200억 이상 고용부담금 감면', url: 'https://www.mediapen.com/news/view/963129', note: '세탁 60·인쇄 27·식품·음료 24·청소·위생 17' },
    { id: 12, org: '한국장애인고용공단', title: '2026년 장애인 표준사업장 사업안내서', url: 'https://www.kead.or.kr/cmm/fms/downloadDirect.do?key=EF3BC92BD986D2392BA8', note: '표준사업장 566(2021)→873(2025), 장애인 근로자 34,887명' },
    { id: 13, org: '연합뉴스 (2026-09-11)', title: '장애인 표준사업장 인증 반납 2배 급증…“일자리 흔들”', url: 'https://www.yna.co.kr/view/AKR20260911043200054', note: '2026.6 889곳 · 인증 반납 24건(2024)→50건(2025)' },
    { id: 14, org: '세어봤습니다 (2026-12-18)', title: '장애인 고용의무 불이행 267곳 명단 공개', url: 'https://countedlab.com/disability-hiring-levy-list/', note: '공단 자료 인용 보도: 연계고용 감면 승인 1,213건(2024)→1,525건(2025)' },
    { id: 15, org: '공공데이터포털', title: '한국장애인고용공단_부담금 감면 연계고용사업장 정보', url: 'https://www.data.go.kr/data/15067959/fileData.do', note: '연계고용 대상 사업장 명단·도급품목·장애인근로자 수 (271행)' },
    { id: 16, org: 'KTV 국민방송 (2026-12-08)', title: '꽃으로 피운 일자리 — 플립플라워', url: 'https://www.ktv.go.kr/program/home/PG2260035D/content/765271', note: '2025 매출 10억·2026 20억 예정, 연계고용 B2B 확장' },
    { id: 17, org: '농촌여성신문 (2026-01-12)', title: '청각장애 플로리스트가 건네는 ‘꽃향기’ 구독', url: 'https://www.rwn.co.kr/news/articleView.html?idxno=77599', note: '월 3,000건 구독, 1만 8,900~3만 원, 청각장애 플로리스트' },
    { id: 18, org: '데일리굿뉴스 (2026-02-16)', title: '청각장애인 일자리 돕는 ‘플립’의 도전', url: 'https://www.goodnews1.com/news/articleView.html?idxno=456720', note: '구독자 3,000여 명, 만족도 4.9, 재구매율 84%, 직원 12명' },
    { id: 19, org: '인크루트 · 혁신의숲', title: '주식회사 플립 기업정보·재무', url: 'https://www.incruit.com/company/1681087469/', note: '2023 5.0억 → 2024 6.2억 → 2025 10.2억, 영업이익 9,598만 원' },
    { id: 20, org: '플립플라워 (2026-10-28)', title: '플립플라워 × 뉴셀렉트 MOU 체결', url: 'https://flipflower.co.kr/story/card-news/1027', note: '신규 입사자 웰컴플라워 B2B 공급' },
    { id: 21, org: 'Social Enterprise UK (2026)', title: 'Buy Social Corporate Challenge — Year 10 Report', url: 'https://www.socialenterprise.org.uk/app/uploads/2026/06/Buy-Social-Corporate-Challenge-Year-10-Report.pdf', note: '£209.4m(2025), £864.4m(2016~2025), 2,583개 공급기업, 7,863개 일자리' },
    { id: 22, org: 'Disability:IN (2025~2026)', title: 'Celebrating 1,000 Certified DOBEs', url: 'https://www.disabilityin.org/articles-and-updates/celebrating-1-000-certified-dobes-and-the-economic-impact-of-disabled-entrepreneurs', note: 'DOBE 1,000곳, 매출 $5B+, 고용 21,000명+, 82% 중위수 이상 고용' },
    { id: 23, org: 'SupplierDiversity.com (2026-01-12)', title: 'Corporate Spending With Disability-Owned Businesses Doubles Since 2015', url: 'https://www.supplierdiversity.com/blog/corporate-spending-with-disability-owned-businesses-doubles-since-2015/', note: 'DOBE 지출 기업 27%(2015)→56%(2024), BDR 산입' },
    { id: 24, org: '일본 농림수산성 (2025-09)', title: 'Situation Surrounding Agriculture-welfare Collaborations', url: 'https://www.maff.go.jp/e/policies/agri/Agriculture-welfare_Collaborations/SituationSurroundingAgriculture-welfareCollaborations_202509.pdf', note: '농복연계 8,277곳(2024년 말), 2030년 12,000곳 목표' },
    { id: 25, org: '농민신문 (2026-10-02)', title: '“농복연계 참여주체 2030년 1만 2,000곳 목표”', url: 'https://www.nongmin.com/article/20260930500508', note: '2025년 말 8,949곳' },
    { id: 26, org: '경향신문 (2024-03-09) · agriweb', title: '농업-복지 연계 쿄마루엔 농장 / 農福連携', url: 'https://www.khan.co.kr/article/202403090900021', note: '2023년 매출 6억 엔, 28년간 9배, 직원 106명 중 장애인 25명' },
    { id: 27, org: '연합뉴스TV (2026-02-17)', title: '즉석 사진관 4년 만에 매출 2.4배됐지만…폐업은 3.5배', url: 'https://www.yonhapnewstv.co.kr/news/AKR20260217091749K7h', note: '과세표준 1,344억→3,196억, 폐업 176건→611건' },
    { id: 28, org: '서울경제 (2026-02-17)', title: '너도나도 뛰어들었다가 “문 닫아요”…줄 폐업 중인 이 업종', url: 'https://www.sedaily.com/article/20009681', note: '같은 국세청 자료 보도' },
    { id: 29, org: '비즈한국 (2025-06-02)', title: '셀프 사진관 우후죽순 생기더니…포토 키오스크 중고 매물 급증', url: 'https://bizhankook.com/articles/29706.html', note: '신품 1,000만+ → 중고 200~300만·급매 100만대, 인생네컷 401→330여, 영업손익' },
    { id: 30, org: '입지맵 상권분석 연구소 (2026-11-14)', title: '무인매장 창업 붐 13분기', url: 'https://ipjimap.com/lab/unmanned-stores', note: '셀프사진관 2년 생존율 74.1% vs 전체 81.5%' },
    { id: 31, org: '플랜차이즈 (2026-11-13)', title: '셀프사진관 창업 가이드: 비용·수익 구조와 과밀 위험', url: 'https://www.planchise.com/service/photo-studio-franchise/', note: '10평 창업비 약 1억, 키오스크 1,500만, 인테리어 2,500만' },
    { id: 32, org: '머니투데이 (2025-04-09)', title: '직원들 입맛 사로잡은 ‘사무실 커피’…원두데일리, 3년 연속 흑자', url: 'https://www.mt.co.kr/future/2025/04/09/2025040916452180982', note: '재계약률 99%, 누적 계약 3,000건, 누적 매출 140억' },
    { id: 33, org: '서울경제 (2022-11-18)', title: '오피스 커피 구독 서비스 ‘커피24’, 고객사 수 860% 증가', url: 'https://www.sedaily.com/NewsView/26DO9U6DNB', note: '고객사 550개, 97%가 24개월 이상 이용' },
    { id: 34, org: '시민일보 (2026-04-13)', title: '리레코코리아, 구독형 서비스 라인업 확대', url: 'https://siminilbo.co.kr/news/newsview.php?ncode=1160286740325870', note: '간식·커피 원두(100대+)·복사용지·오피스용품 케어 구독' }
  ];

  LB.limits = [
    '부담기초액·의무고용률은 연도별 고용노동부 고시·시행령에 따라 바뀝니다. 이 앱은 2026년 고시(제2025-133호) 기준이며, 2027년 고용 실적에 대한 부담기초액은 별도 고시를 확인해야 합니다.',
    '부담금 계산은 월별 상시근로자 수·월별 장애인 근로자 수 변동을 연간 합산하는 방식입니다. 이 앱은 입력값이 12개월 동일하다고 가정한 연간 환산치입니다.',
    '최종 감면액은 한국장애인고용공단의 심사·결정 결과에 따릅니다. 도급계약 문구, 하도급 여부, 장애인 근로자 임금·근로시간 요건에 따라 달라질 수 있습니다.',
    '수급액 비율의 분모는 해당 연도 도급계약기간 동안의 대상 사업장 매출액입니다. 매출이 작을수록 같은 도급액의 비율이 커집니다.',
    '정기구독 품목의 초기 투자·마진·적합도는 공개 사례와 등록 사업장 업종 분포를 참고한 자체 추정이며 개별 사업의 수익을 보장하지 않습니다.',
    '무인매장 통계는 국세청 “즉석사진 촬영기 운영업” 과세표준·폐업 자료와 언론 보도, 상가정보 기반 연구입니다. 업종·지역·시점에 따라 차이가 있습니다.',
    '이 앱은 투자·법률·세무 자문이 아닙니다. 계약·신고 전에 공단 관할 지사와 세무·노무 전문가에게 확인하세요.',
    '개인·업체 실명은 원칙적으로 넣지 않았고, 공개된 사회적기업 사례(플립플라워)와 제도·시장 통계만 인용했습니다.'
  ];

  window.LB_DATA = LB;
})();
