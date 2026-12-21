/* ⚗️ PM 연금술사 (PM Alchemist) v1.0 — 정적 데이터
 * 외부 자산 0건 · 경쟁사 실명 0건 · 모든 예시는 "참고 예시 시뮬레이션"입니다.
 */
(function () {
  'use strict';

  /* ---------- 용도지역 참고 건폐율/용적률 (지자체 조례 확인 필요) ---------- */
  var ZONES = [
    { id: '상업지역', label: '상업지역 (참고 60% / 300%)', bcr: 60, far: 300 },
    { id: '준주거지역', label: '준주거지역 (참고 60% / 300%)', bcr: 60, far: 300 },
    { id: '제2종일반주거지역', label: '제2종일반주거지역 (참고 60% / 200%)', bcr: 60, far: 200 },
    { id: '제3종일반주거지역', label: '제3종일반주거지역 (참고 50% / 300%)', bcr: 50, far: 300 },
    { id: '일반공업지역', label: '일반공업지역 (참고 70% / 350%)', bcr: 70, far: 350 },
    { id: '계획관리지역', label: '계획관리지역 (참고 40% / 100%)', bcr: 40, far: 100 },
    { id: '기타', label: '기타 (직접 입력)', bcr: 60, far: 200 }
  ];

  /* ---------- 2026-10-13 금융위·국토부 PF 자기자본비율 규제 실행방안 ----------
   * 출처: 금융위원회 보도자료(2026-10-13, fsc.go.kr/no010101/87919)
   *       「PF 자기자본 규제 세부안」(더데일리이코노미 2026-10-21) 등 보도 기준
   * - 건전성·충당금(전 금융권) / 대출취급 요건(저축·여전·상호·새마을): 양호(A) 최소 충족기준
   *   비주거: 2027 5% → 2028 10% → 2029 15% → 2030~ 20%
   *   주거  : 2027~2028 미적용 → 2029 5% → 2030 10% → 2031 15% → 2032~ 20%
   * - 위험가중치 완화 기준 자기자본비율(전 금융권):
   *   비주거: 2027~ 20% / 주거(은행·증권): 2027~2029 5% → 2030 10% → 2031 15% → 2032 20%
   *   주거(저축·여전·상호·새마을): 2027~2028 미적용 → 2029 5% → 2030 10% → 2031 15% → 2032 20%
   * - 은행(·저축·여전) 위험가중치: 기본 150% → 자기자본·분양률 충족 시 100/120/130/150% 차등
   *   분양률 기준: 서울·수도권 80% / 비수도권 70%
   */
  var REG = {
    YEARS: [2026, 2027, 2028, 2029, 2030, 2031, 2032],
    // 건전성·충당금 / 대출취급 요건: 양호(A) 최소 자기자본비율 (%)
    EQUITY_A: {
      nonres: { 2026: null, 2027: 5, 2028: 10, 2029: 15, 2030: 20, 2031: 20, 2032: 20 },
      res:    { 2026: null, 2027: null, 2028: null, 2029: 5, 2030: 10, 2031: 15, 2032: 20 }
    },
    // 위험가중치 완화 기준 자기자본비율 (%)
    RW_THRESHOLD: {
      nonres: { 2026: null, 2027: 20, 2028: 20, 2029: 20, 2030: 20, 2031: 20, 2032: 20 },
      res_bank: { 2026: null, 2027: 5, 2028: 5, 2029: 5, 2030: 10, 2031: 15, 2032: 20 },
      res_nonbank: { 2026: null, 2027: null, 2028: null, 2029: 5, 2030: 10, 2031: 15, 2032: 20 }
    },
    LENDERS: [
      { id: 'bank', label: '은행', group: 'bank' },
      { id: 'sec', label: '증권사', group: 'sec' },
      { id: 'savings', label: '저축은행', group: 'nonbank' },
      { id: 'card', label: '여신전문금융사', group: 'nonbank' },
      { id: 'mf', label: '상호금융', group: 'nonbank' },
      { id: 'mg', label: '새마을금고', group: 'nonbank' }
    ],
    SALE_RATE_MIN: { capital: 80, noncap: 70 },
    // 연도별 위험가중치 완화 기준 표시용 (주거: 은행/증권 vs 그 외)
    FACT_BULLETS: [
      '2026-10-13 금융위원회·국토교통부 「부동산 PF 상황 점검회의」에서 PF 자기자본비율 규제 실행방안 확정·발표.',
      '비주거(상가·근생 등): 건전성·충당금 및 대출취급 자기자본비율 2027년 5% → 2028년 10% → 2029년 15% → 2030년 이후 20%. 위험가중치 완화 기준은 2027년부터 바로 20%.',
      '주거(주택+노인복지주택+오피스텔 연면적 70%↑): 2년 유예 → 2029년 5% → 2030년 10% → 2031년 15% → 2032년 20%. 단, 은행·증권 위험가중치 완화는 2027년부터 5% 기준 적용(2029년까지 5%, 이후 단계 상향).',
      '은행(및 저축·여전) 위험가중치: 기본 150% → 자기자본 기준 + 분양률 기준 충족 시 100%까지 완화(100/120/130/150%). 분양률 기준은 서울·수도권 80%, 비수도권 70%.',
      '예외: HUG·HF 공적보증, LH 시행·매입약정 사업장 등은 완화·예외 검토 가능(자동 면제 아님). 상업용부동산 등 분양률 산정이 어려운 사업은 대체지표(임대율 등) 검토.',
      '2026년 6월 말 기준 PF 연체율: 브릿지론 9.91%, 본PF 3.92% — 레버리지·브릿지론 만기 리스크를 보수적으로 봐야 합니다.'
    ],
    DISCLAIMER: '본 판정기는 2026-10-13 발표 실행방안 보도자료를 바탕으로 한 단순화 참고 모델입니다. 업권별 세부 산식(증권사 투자형태별 위험가중치, 상호금융 순자본비율 분모 110% 가중 등)과 개별 금융회사 심사기준은 다를 수 있습니다. 실제 대출·심사 전에는 금융위원회·금융감독원·국토교통부 최신 자료와 대주(금융회사) 심사역의 확인을 받으세요.'
  };

  /* ---------- 10대 체크리스트 (대주 심사·PM 전 과정) ---------- */
  var CHECKLIST = [
    { id: 'c1', title: '토지 소유권·근저당·가압류 정리 및 대금 조달계획', hint: '등기부등본·매매/낙찰대금 납부 일정·명도 계획' },
    { id: 'c2', title: '용도지역·건폐율·용적률 적합성 및 건축 인허가(착공계) 확보', hint: '토지이음·건축HUB 직접 확인, 인허가 조건·기부채납' },
    { id: 'c3', title: '2026 PF 자기자본비율 규제 최소치 충족', hint: '용도·취급연도·업권별 최소비율 및 위험가중치 기준' },
    { id: 'c4', title: '시공사 신용도·시공능력 및 책임준공 확약', hint: '책임준공확약서, 공사이행보증, 시공사 재무상태' },
    { id: 'c5', title: '자금관리 신탁(자금관리사무소) 도입·계좌 통제', hint: '자금관리계약, 공사대금 직접지급, 사용승인 정산' },
    { id: 'c6', title: '분양가·분양률 요건(수도권 80% / 비수도권 70%) 검증', hint: '분양가 적정성, 사전분양률, 미분양 리스크' },
    { id: 'c7', title: 'HUG·HF 공적보증 또는 LH 시행·매입약정 검토', hint: '보증 한도·요건, LH 매입단가·물량 약정' },
    { id: 'c8', title: '브릿지·본PF 금리·수수료·연장 조건 및 만기구조 점검', hint: '연장 수수료, 대환 트리거, 금리 상승 부담' },
    { id: 'c9', title: '스트레스 테스트(공사비·금리·지연·미분양) 한계 확인', hint: '손익분기 지연 개월, 자기자본 잠식 구간' },
    { id: 'c10', title: 'Exit·상환계획(분양대금·임대수익·매각) 및 대주 보고체계', hint: '상환 순서, DSCR, 매각·리파이낸싱 시나리오' }
  ];

  /* ---------- 일반 카테고리 비교표 (경쟁사 실명 0건) ---------- */
  var COMPARE_HEAD = ['비교 항목', '대형 디벨로퍼 SaaS', '엑셀형 분양 수지 툴', '단순 임대수익 계산기', '금융권 내부 심사표', '⚗️ PM 연금술사'];
  var COMPARE_ROWS = [
    ['사용 조건·비용', '기업 계약·고가 구독', '템플릿 별도 구매·수작업', '무료·광고 또는 단순 앱', '내부 전용·대외 비공개', '무료 · 가입·로그인 없음 · 오프라인 PWA'],
    ['커버 범위', '대형 사업·법인 중심', '분양 수지만 일부 수식', '임대 수익률 한 가지만', '심사 항목 중심·계산 단순', '토지확보→인허가→브릿지→본PF→시공→준공→분양·임대·매각 전 과정'],
    ['2026 PF 자기자본 규제 판정', '일부 반영(계약 필요)', '없음', '없음', '내부 기준 별도', '용도·연도·업권·공적보증·분양률별 자동 판정 + 위험가중치 100/120/130/150%'],
    ['월별 브릿지→본PF 현금흐름', '대형 사업만 제공', '연간 단위 수작업', '없음', '요약표 중심', '월별 S-커브(20/60/20)·균등 선택 · 이자·수수료·피크 자금 · SVG 차트'],
    ['연 30% 수익 역산', '없음', '없음', '없음', '없음', '토지할인·공사비절감·분양가·기간/금리·자기자본 레버 5종 자동 역산'],
    ['스트레스·워터폴', '별도 모듈·고가', '수동 시나리오', '없음', '일부 민감도', '4×5 컬러 히트맵 · 손익분기 지연 · 지주/투자자/PM 워터폴'],
    ['데이터·프라이버시', '클라우드 저장·계정', '내 PC 파일', '앱 서버 저장', '내부망', '브라우저 localStorage만 · 외부 전송 0건 · JSON/CSV 백업']
  ];

  /* ---------- 정직한 한계 고지 ---------- */
  var LIMITS = [
    '정적 GitHub Pages 웹앱(PWA)입니다. 실시간 등기부등본·건축HUB·토지이음·금리·분양시장 API에 연결되지 않습니다. 모든 수치는 사용자가 입력한 가정치와 예시 프리셋으로 계산합니다.',
    '금리·수수료·공사비·분양가·임대료·매각가(Cap Rate)는 시장·현장에 따라 크게 달라지는 가정치입니다. 프리셋 5종은 모두 "참고 예시 시뮬레이션"이며 실제 사업장의 확정 수치가 아닙니다.',
    '세금(취득세·법인세·소득세·부가세), 감정평가·보험·신탁 수수료, 공실·연체·법적 분쟁 비용은 단순화하거나 일부만 반영했습니다. 회계·세무·법률 자문이 아닙니다.',
    '2026 PF 자기자본 규제 판정은 2026-10-13 발표 실행방안 보도자료 기반의 단순화 모델로, 업권별 세부 산식·개별 금융회사 심사기준과 다를 수 있습니다.',
    '수익률은 세전·월 단위 IRR 연환산 기준입니다. IRR은 현금흐름 시점 가정에 민감하므로 반드시 자기자본 IRR·단순 연환산 수익률·자기자본 배수를 함께 확인하세요.',
    '이 앱은 투자 권유·분양 광고·대출 신청 도구가 아닙니다. 유사수신·원금보장·확정수익 문구를 금지하며, 모든 투자 판단과 책임은 사업주체에 있습니다.'
  ];

  /* ---------- 5종 실전 프리셋 (참고 예시 시뮬레이션) ---------- */
  var PRESETS = [
    {
      id: 'pohang-nonsang',
      name: '포항 근생 신축 5층',
      tag: '비주거 · 일반 매매',
      desc: '흥해읍권 상업용 대지 250평에 지하 1층~지상 5층 근린생활시설 신축 후 전량 분양. 브릿지론 → 착공 시 본PF 전환.',
      scenario: {
        name: '포항 근생 신축 5층 (예시)',
        land: { mode: 'sale', area: 826, price: 125000, brokerFeePct: 0.5, taxPct: 4.6, appraisal: 0, bidRate: 70, bidPrice: 0, eviction: 0, arrears: 0 },
        zone: '상업지역', bcr: 60, far: 200, gfaOverride: 0,
        useType: 'nonres', region: 'noncap',
        schedule: { prep: 2, permit: 4, build: 18, saleMonths: 8, post: 4 },
        cost: { constrPerPyeong: 480, designPct: 5, contingencyPct: 3, sellingPct: 4, other: 0 },
        finance: { equity: 130000, bridgeRate: 9.5, bridgeFeePct: 1.5, bridgeExtRate: 3, bridgeExtMonths: 0, bridgeLtv: 100, pfRate: 7.5, pfFeePct: 1.5, pfLtc: 85 },
        revenue: { strategy: 'sale', collection: 'standard', salePerPyeong: 1060, saleRate: 100, rentMonthly: 2100, vacancyPct: 5, opexPct: 20, capRate: 5.5, exitValue: 0, holdMonths: 60, refiMonth: 12, refiLtv: 70, refiRate: 4.8, refiFeePct: 1.0, exitFeePct: 2.0, valueGrowthPct: 0 },
        reg: { year: 2027, lender: 'bank', exception: 'none' },
        pm: { planning: 3000, permit: 2000, constrMgmtPct: 1.5, marketingPct: 1.0, successPct: 8, landlordOn: false, landlordLandValue: 125000, landlordPrefRate: 6, landlordSharePct: 20, investorAmount: 50000, investorPrefRate: 8, investorSharePct: 30 },
        im: { location: '포항시 북구 흥해읍 일원 (예시)', lenderName: '대주 금융기관 (예시)', checklist: {} }
      }
    },
    {
      id: 'lh-maeip',
      name: 'LH 신축매입약정형 다세대',
      tag: '주거 70%↑ · LH 매입약정',
      desc: '대지 200평 · 다세대 16세대(연면적 400평). LH 신축매입약정으로 준공 시 일괄 매입 — 공적 예외 검토 대상.',
      scenario: {
        name: 'LH 신축매입약정형 다세대 (예시)',
        land: { mode: 'sale', area: 661, price: 90000, brokerFeePct: 0.4, taxPct: 4.6, appraisal: 0, bidRate: 70, bidPrice: 0, eviction: 0, arrears: 0 },
        zone: '제2종일반주거지역', bcr: 60, far: 200, gfaOverride: 0,
        useType: 'res', region: 'noncap',
        schedule: { prep: 2, permit: 4, build: 20, saleMonths: 4, post: 4 },
        cost: { constrPerPyeong: 550, designPct: 5, contingencyPct: 3, sellingPct: 1.5, other: 0 },
        finance: { equity: 40000, bridgeRate: 8.5, bridgeFeePct: 1.2, bridgeExtRate: 2.5, bridgeExtMonths: 0, bridgeLtv: 100, pfRate: 6.8, pfFeePct: 1.2, pfLtc: 90 },
        revenue: { strategy: 'sale', collection: 'completion', salePerPyeong: 960, saleRate: 100, rentMonthly: 1600, vacancyPct: 5, opexPct: 18, capRate: 5.0, exitValue: 0, holdMonths: 60, refiMonth: 12, refiLtv: 70, refiRate: 4.6, refiFeePct: 1.0, exitFeePct: 2.0, valueGrowthPct: 0 },
        reg: { year: 2029, lender: 'savings', exception: 'lh' },
        pm: { planning: 2000, permit: 1500, constrMgmtPct: 1.2, marketingPct: 0.5, successPct: 8, landlordOn: false, landlordLandValue: 90000, landlordPrefRate: 6, landlordSharePct: 20, investorAmount: 10000, investorPrefRate: 8, investorSharePct: 30 },
        im: { location: '포항시 남구 오천읍 일원 (예시)', lenderName: '대주 금융기관 (예시)', checklist: {} }
      }
    },
    {
      id: 'auction-kkoma',
      name: '경매 나대지 꼬마빌딩',
      tag: '비주거 · 경매 낙찰',
      desc: '감정가 9억 대지 180평을 70%(6.3억)에 낙찰 — 명도·체납 승계·브릿지 연장 비용을 모두 반영한 꼬마빌딩 신축.',
      scenario: {
        name: '경매 나대지 꼬마빌딩 (예시)',
        land: { mode: 'auction', area: 595, price: 0, brokerFeePct: 0, taxPct: 4.6, appraisal: 90000, bidRate: 70, bidPrice: 63000, eviction: 3000, arrears: 0 },
        zone: '상업지역', bcr: 60, far: 200, gfaOverride: 0,
        useType: 'nonres', region: 'noncap',
        schedule: { prep: 3, permit: 4, build: 16, saleMonths: 6, post: 4 },
        cost: { constrPerPyeong: 450, designPct: 5, contingencyPct: 3, sellingPct: 4, other: 0 },
        finance: { equity: 80000, bridgeRate: 10.5, bridgeFeePct: 2, bridgeExtRate: 3.5, bridgeExtMonths: 3, bridgeLtv: 100, pfRate: 7.8, pfFeePct: 1.5, pfLtc: 85 },
        revenue: { strategy: 'sale', collection: 'standard', salePerPyeong: 960, saleRate: 100, rentMonthly: 1300, vacancyPct: 5, opexPct: 20, capRate: 5.5, exitValue: 0, holdMonths: 60, refiMonth: 12, refiLtv: 70, refiRate: 4.9, refiFeePct: 1.0, exitFeePct: 2.0, valueGrowthPct: 0 },
        reg: { year: 2027, lender: 'card', exception: 'none' },
        pm: { planning: 2500, permit: 2000, constrMgmtPct: 1.5, marketingPct: 1.0, successPct: 10, landlordOn: false, landlordLandValue: 63000, landlordPrefRate: 6, landlordSharePct: 20, investorAmount: 30000, investorPrefRate: 9, investorSharePct: 30 },
        im: { location: '포항시 북구 용흥동 일원 (예시)', lenderName: '대주 금융기관 (예시)', checklist: {} }
      }
    },
    {
      id: 'junju-sangga',
      name: '준주거 상가주택',
      tag: '주거 70%↑ · 상가주택',
      desc: '준주거지역 200평 · 연면적 600평(1층 상가 + 2~5층 주택). 주거 연면적 70%↑ 유형으로 분양률 95% 가정.',
      scenario: {
        name: '준주거 상가주택 (예시)',
        land: { mode: 'sale', area: 661, price: 180000, brokerFeePct: 0.4, taxPct: 4.6, appraisal: 0, bidRate: 70, bidPrice: 0, eviction: 0, arrears: 0 },
        zone: '준주거지역', bcr: 60, far: 300, gfaOverride: 0,
        useType: 'res', region: 'noncap',
        schedule: { prep: 2, permit: 5, build: 20, saleMonths: 10, post: 4 },
        cost: { constrPerPyeong: 560, designPct: 5.5, contingencyPct: 3, sellingPct: 4.5, other: 0 },
        finance: { equity: 210000, bridgeRate: 9.0, bridgeFeePct: 1.5, bridgeExtRate: 3, bridgeExtMonths: 0, bridgeLtv: 100, pfRate: 7.2, pfFeePct: 1.5, pfLtc: 85 },
        revenue: { strategy: 'sale', collection: 'standard', salePerPyeong: 1360, saleRate: 95, rentMonthly: 2900, vacancyPct: 5, opexPct: 22, capRate: 5.0, exitValue: 0, holdMonths: 60, refiMonth: 12, refiLtv: 70, refiRate: 4.7, refiFeePct: 1.0, exitFeePct: 2.0, valueGrowthPct: 0 },
        reg: { year: 2030, lender: 'bank', exception: 'none' },
        pm: { planning: 4000, permit: 3000, constrMgmtPct: 1.5, marketingPct: 1.0, successPct: 8, landlordOn: true, landlordLandValue: 180000, landlordPrefRate: 6, landlordSharePct: 25, investorAmount: 80000, investorPrefRate: 8, investorSharePct: 30 },
        im: { location: '포항시 북구 장성동 일원 (예시)', lenderName: '대주 금융기관 (예시)', checklist: {} }
      }
    },
    {
      id: 'logistics-rent',
      name: '무인창고·도심물류 복합개발',
      tag: '비주거 · 임대 후 매각',
      desc: '일반상업지역 400평 · 연면적 800평 무인창고·도심물류. 준공 후 5년 임대수익 + Cap Rate 기반 매각(Exit) 시나리오.',
      scenario: {
        name: '무인창고·도심물류 복합개발 (예시)',
        land: { mode: 'sale', area: 1322, price: 140000, brokerFeePct: 0.4, taxPct: 4.6, appraisal: 0, bidRate: 70, bidPrice: 0, eviction: 0, arrears: 0 },
        zone: '일반공업지역', bcr: 60, far: 200, gfaOverride: 0,
        useType: 'nonres', region: 'noncap',
        schedule: { prep: 2, permit: 4, build: 14, saleMonths: 0, post: 4 },
        cost: { constrPerPyeong: 400, designPct: 4.5, contingencyPct: 3, sellingPct: 2, other: 0 },
        finance: { equity: 150000, bridgeRate: 9.2, bridgeFeePct: 1.5, bridgeExtRate: 3, bridgeExtMonths: 0, bridgeLtv: 100, pfRate: 7.0, pfFeePct: 1.5, pfLtc: 85 },
        revenue: { strategy: 'rent_sell', collection: 'standard', salePerPyeong: 950, saleRate: 100, rentMonthly: 3000, vacancyPct: 5, opexPct: 12, capRate: 5.0, exitValue: 0, holdMonths: 60, refiMonth: 12, refiLtv: 70, refiRate: 4.8, refiFeePct: 1.0, exitFeePct: 2.0, valueGrowthPct: 0 },
        reg: { year: 2027, lender: 'bank', exception: 'none' },
        pm: { planning: 3000, permit: 2000, constrMgmtPct: 1.5, marketingPct: 1.0, successPct: 8, landlordOn: false, landlordLandValue: 140000, landlordPrefRate: 6, landlordSharePct: 20, investorAmount: 60000, investorPrefRate: 8, investorSharePct: 30 },
        im: { location: '포항시 남구 대송면 일원 (예시)', lenderName: '대주 금융기관 (예시)', checklist: {} }
      }
    }
  ];

  var STORAGE_KEY = 'pmAlchemistV1.state';
  var SAVED_KEY = 'pmAlchemistV1.saved';
  var MAX_SAVED = 20;

  window.PA_DATA = {
    ZONES: ZONES, REG: REG, CHECKLIST: CHECKLIST, COMPARE_HEAD: COMPARE_HEAD, COMPARE_ROWS: COMPARE_ROWS,
    LIMITS: LIMITS, PRESETS: PRESETS, STORAGE_KEY: STORAGE_KEY, SAVED_KEY: SAVED_KEY, MAX_SAVED: MAX_SAVED,
    VERSION: '1.0.0', PYEONG: 3.305785
  };
})();
