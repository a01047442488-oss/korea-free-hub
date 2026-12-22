/*! 사업자 지원 1번지 (Biz Support 1st) v1.0 — data.js
 *  자체 제작 데이터셋 (외부 의존 0). 2026-12-22 기준 대표 제도·공고 구조 정리.
 *  ※ 실제 공고·금액·마감은 변동될 수 있으므로 최종 확인은 공식 접수처에서 합니다.
 */
(function () {
  'use strict';

  var DATA = {};

  DATA.meta = {
    name: '사업자 지원 1번지',
    nameEn: 'Biz Support 1st',
    slogan: '사업자 지원, 손쉽게!',
    version: 'v1.0',
    asOf: '2026-12-22',
    url: 'https://a01047442488-oss.github.io/korea-free-hub/biz-1st/'
  };

  /* 공식 접수처·원문 확인 포털 (사용자가 누를 때만 새 창으로 열림) */
  DATA.portals = [
    { name: '기업마당', url: 'https://www.bizinfo.go.kr' },
    { name: 'K-Startup', url: 'https://www.k-startup.go.kr' },
    { name: '소상공인24', url: 'https://www.sbiz24.kr' },
    { name: '보조금24', url: 'https://www.gov.kr' },
    { name: 'e나라도움', url: 'https://www.gosims.go.kr' },
    { name: '소상공인시장진흥공단', url: 'https://www.semas.or.kr' }
  ];

  DATA.regions = [
    '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
    '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'
  ];

  DATA.industries = [
    { id: 'cafe', label: '카페·음식점' },
    { id: 'retail', label: '소매·판매' },
    { id: 'manufacture', label: '제조·소공인' },
    { id: 'realestate', label: '부동산 중개' },
    { id: 'security', label: '경비·시설관리' },
    { id: 'tech', label: 'IT·기술창업' },
    { id: 'online', label: '온라인·디지털' },
    { id: 'beauty', label: '미용·기타 서비스' },
    { id: 'other', label: '기타 업종' }
  ];

  DATA.yearsOptions = [
    { value: 0, label: '예비창업자 (사업자등록 전)' },
    { value: 1, label: '1년 미만' },
    { value: 2, label: '1년 ~ 3년 미만' },
    { value: 5, label: '3년 ~ 7년 미만' },
    { value: 8, label: '7년 ~ 10년 미만' },
    { value: 15, label: '10년 이상' }
  ];

  DATA.revenueOptions = [
    { value: 0, label: '매출 없음 (예비·휴업)' },
    { value: 1000, label: '연매출 1,400만원 이하' },
    { value: 3000, label: '연매출 1,400만 ~ 5,000만원' },
    { value: 7500, label: '연매출 5,000만 ~ 1억원' },
    { value: 20000, label: '연매출 1억 ~ 3억원' },
    { value: 50000, label: '연매출 3억원 이상' }
  ];

  DATA.employeeOptions = [
    { value: 0, label: '0명 (나 혼자 / 무급가족)' },
    { value: 1, label: '1 ~ 4명' },
    { value: 6, label: '5 ~ 9명' },
    { value: 12, label: '10명 이상' }
  ];

  DATA.bizTypes = [
    { id: 'corp', label: '법인사업자' },
    { id: 'youth', label: '청년 (만 39세 이하)' },
    { id: 'female', label: '여성기업' },
    { id: 'disabled', label: '장애인기업' },
    { id: 'social', label: '사회적기업(예비 포함)' },
    { id: 'sogongin', label: '소공인 (제조업 10인 미만)' },
    { id: 'onePerson', label: '1인 창조기업' },
    { id: 'export', label: '수출기업' }
  ];

  /* 업태 프리셋 4종 — 사업자등록번호는 체크섬이 맞는 데모 번호입니다. */
  DATA.presets = [
    {
      id: 'pohang-cafe',
      title: '포항 흥해 카페',
      desc: '카페·음식점 · 업력 3~7년 · 연매출 5,000만~1억 · 직원 1명',
      icon: 'cafe',
      profile: {
        bizNo: '506-81-12342', region: '경북', industry: 'cafe', years: 5,
        revenue: 7500, employees: 1, debtRatio: 60, bizTypes: {}
      }
    },
    {
      id: 'pohang-security',
      title: '포항 경비업 소기업',
      desc: '경비·시설관리 · 업력 10년 이상 · 연매출 3억 이상 · 직원 5~9명 · 법인',
      icon: 'shield',
      profile: {
        bizNo: '506-81-23456', region: '경북', industry: 'security', years: 15,
        revenue: 50000, employees: 6, debtRatio: 120, bizTypes: { corp: true }
      }
    },
    {
      id: 'realtor',
      title: '공인중개사 사무소',
      desc: '부동산 중개 · 업력 1~3년 · 연매출 1,400만~5,000만 · 1인 사무소',
      icon: 'building',
      profile: {
        bizNo: '506-81-34569', region: '경북', industry: 'realestate', years: 2,
        revenue: 3000, employees: 0, debtRatio: 30, bizTypes: {}
      }
    },
    {
      id: 'pre-founder',
      title: '예비창업자',
      desc: 'IT·기술창업 · 사업자등록 전 · 경북 거주',
      icon: 'rocket',
      profile: {
        bizNo: '', region: '경북', industry: 'tech', years: 0,
        revenue: 0, employees: 0, debtRatio: 0, bizTypes: {}
      }
    }
  ];

  /* ---------- 지원사업 데이터셋 (41건 · 전국 22 + 지역 19) ---------- */
  var P = [];

  function add(o) { P.push(o); }

  /* ===== 전국 · 융자 (소상공인시장진흥공단 정책자금) ===== */
  add({
    id: 'nat-pf-general', name: '소상공인 일반경영안정자금', short: '일반경영안정자금',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false },
    benefit: '연 4.72% · 최대 7,000만원', amount: 70000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '연 4.72% (2026년 4분기)', limit: '7,000만원', period: '5년 이내 (거치 2년 포함)',
    cycle: '2026. 1. ~ 예산 소진 시 (분기별 금리 변동)', deadline: '2026-12-23', deadlineNote: '4분기 대리대출 접수 12.23 마감 안내',
    summary: '업력과 무관하게 소상공인이 운전자금으로 쓰는 대표 정책자금. 지역신용보증재단 보증서로 대출받고, 분기마다 기준금리가 바뀝니다.',
    highlights: ['업력 무관 · 운전자금', '보증서부 대리대출', '예산 소진 시 조기 마감'],
    notes: '부동산업·유흥향락업·전문업종 등은 융자제외 업종입니다. 상시근로자 5인 미만(제조·건설·운수·광업은 10인 미만) 소상공인이 대상입니다.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['운전자금', '보증서']
  });
  add({
    id: 'nat-pf-emergency', name: '긴급경영안정자금 (일시적 경영애로)', short: '긴급경영안정자금',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false },
    benefit: '연 4.12% · 최대 7,000만원', amount: 70000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '연 4.12% (2026년 4분기)', limit: '7,000만원', period: '5년 이내 (거치 2년 포함)',
    cycle: '2026. 10. ~ 예산 소진 시', deadline: '2026-12-23', deadlineNote: '4분기 대리대출 접수 12.23 마감 안내',
    summary: '매출 감소 등 일시적 경영애로를 겪는 소상공인을 위한 저금리 운전자금. 매출 15% 이상 감소 같은 사유 요건을 확인합니다.',
    highlights: ['일시적 경영애로 사유 필요', '기준금리 그대로 적용', '대리대출'],
    notes: '직접대출 유형은 연매출 1억 400만원 미만·업력 7년 미만 조건이 붙습니다. 사유 증빙은 공고문을 확인하세요.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['경영애로']
  });
  add({
    id: 'nat-pf-innov', name: '소상공인 혁신성장촉진자금', short: '혁신성장촉진자금',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false },
    benefit: '연 4.52% · 일반형 1억 / 혁신형 2억', amount: 100000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '연 4.52% (2026년 4분기)', limit: '일반형 운전 1억 · 혁신형 운전 2억 (시설 시 최대 10억)',
    period: '운전 5년 / 시설 8년', cycle: '유형별 순차 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '유형별 접수 일정 확인',
    summary: '성장 의지가 있는 소상공인의 사업 확장·시설 투자용 직접대출. 수출, 매출 신장, 스마트공장, 강한 소상공인·로컬크리에이터 등이 혁신형 요건입니다.',
    highlights: ['직접대출', '혁신형은 한도 2배', '시설자금 최대 10억'],
    notes: '일반형은 스마트기술·백년가게·사회연대경제조직·신사업창업사관학교 수료생 등 요건이 있습니다.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['성장', '시설자금']
  });
  add({
    id: 'nat-pf-winwin', name: '소상공인 상생성장지원자금', short: '상생성장지원자금',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false },
    benefit: '연 4.52% · 7,000만 ~ 2억원', amount: 70000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '연 4.52% (2026년 4분기)', limit: '일반형 7,000만 · 성장형 1억 · 도약형 2억',
    period: '운전 5년 / 시설 8년', cycle: '2026. 1. ~ 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: 'TOPS·브랜드 소상공인 점프업·온라인 플랫폼 상생협약 등에 참여한 소상공인에게 성장 단계별로 운전·시설자금을 지원합니다.',
    highlights: ['TOPS·상생협약 참여자', '성장형·도약형 한도 확대', '직접대출'],
    notes: '유형별 추천·선정 요건이 다릅니다.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['성장']
  });
  add({
    id: 'nat-pf-credit', name: '신용취약 소상공인자금', short: '신용취약자금',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false },
    benefit: '연 5.72% · 최대 3,000만원', amount: 30000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '연 5.72% (2026년 4분기)', limit: '3,000만원', period: '5년 이내 (거치 2년 포함)',
    cycle: '2026. 1. ~ 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '중·저신용(NCB 839점 이하) 소상공인이 신용관리 교육을 이수하면 이용할 수 있는 직접대출 자금입니다.',
    highlights: ['중·저신용 소상공인', '신용관리 교육 선이수', '소액 직접대출'],
    notes: '개인별 신용평가에 따라 한도·승인이 달라집니다.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['저신용']
  });
  add({
    id: 'nat-pf-refi', name: '소상공인 대환대출', short: '대환대출',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false },
    benefit: '연 4.50% · 최대 5,000만원', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '연 4.50% 고정', limit: '5,000만원', period: '10년 (2년 거치·8년 분할 또는 10년 분할)',
    cycle: '2026. 1. ~ 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '은행권 고금리 대출을 낮은 고정금리 정책자금으로 바꿔 상환 부담을 줄이는 대환 전용 자금입니다.',
    highlights: ['고정금리 4.50%', '최장 10년 상환', '기존 차입금 대환'],
    notes: '대환 대상 대출과 신청 요건(연체 여부 등)은 공고문에서 확인하세요.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['대환']
  });
  add({
    id: 'nat-pf-retry', name: '재도전특별자금', short: '재도전특별자금',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false },
    benefit: '연 4.52~5.72% · 7,000만 ~ 2억원', amount: 70000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '일반형 5.72% · 희망형 4.72% · 도약형 4.52%', limit: '일반형 7,000만 · 희망형 1억 · 도약형 2억',
    period: '5년 이내 (거치 2년 포함)', cycle: '2026. 1. ~ 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '재창업·재기 단계의 소상공인을 위한 특별자금. 재창업 교육 수료, 채무조정 성실상환 등 유형별 요건이 있습니다.',
    highlights: ['재창업·재기 지원', '희망형·도약형 한도 우대', '직접대출'],
    notes: '폐업·재창업 이력 확인이 필요합니다.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['재도전', '재창업']
  });
  add({
    id: 'nat-pf-youth', name: '청년고용연계자금', short: '청년고용연계자금',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false, cert: 'youth' },
    benefit: '연 4.12% · 최대 7,000만원', amount: 70000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '연 4.12% (2026년 4분기)', limit: '7,000만원', period: '5년 이내 (거치 2년 포함)',
    cycle: '2026. 1. ~ 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '만 39세 이하 청년 소상공인, 또는 청년 근로자를 고용·유지 중인 소상공인을 위한 우대 금리 운전자금입니다.',
    highlights: ['청년 대표 또는 청년 고용', '가산금리 0%p', '대리대출'],
    notes: '청년 근로자 고용 유지 요건을 확인합니다.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['청년', '고용연계']
  });
  add({
    id: 'nat-pf-disabled', name: '장애인기업지원자금', short: '장애인기업지원자금',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '융자', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, excludeIndustries: ['realestate'], allowPre: false, cert: 'disabled' },
    benefit: '연 2.00% 고정 · 최대 1억원', amount: 100000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '연 2.00% 고정', limit: '1억원', period: '7년 이내 (거치 2년 포함)',
    cycle: '2026. 1. ~ 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '장애인복지카드(국가유공자 카드·증서) 또는 장애인기업확인서를 소지한 장애 소상공인을 위한 저금리 고정금리 자금입니다.',
    highlights: ['고정금리 2.00%', '한도 1억원', '장애인기업 확인 필요'],
    notes: '장애인기업확인서(또는 복지카드) 발급 상태를 확인하세요.',
    sim: false, overlapGroup: 'policy-fund', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['장애인']
  });

  /* ===== 전국 · 보조금 ===== */
  add({
    id: 'nat-ins-emp', name: '소상공인 고용보험료 지원사업', short: '고용보험료 지원',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '보조금', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 4, allowPre: false },
    benefit: '보험료의 50~80% · 최대 5년', amount: 3000000, selfPay: '자부담 20~50%', selfPayRate: 30,
    rate: '-', limit: '월 보험료의 50~80% (최대 60개월)', period: '최대 5년 (60개월)',
    cycle: '2026. 1. ~ 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '자영업자 고용보험에 가입한 소상공인 사업주가 납부한 보험료의 50~80%를 최대 5년간 환급 지원합니다.',
    highlights: ['매달 납부 보험료 환급', '최대 60개월', '소상공인24 또는 토탈서비스 신청'],
    notes: '고용보험 신규 가입자는 근로복지공단 고용·산재보험 토탈서비스, 기존 가입자는 소상공인24에서 신청합니다.',
    sim: false, overlapGroup: 'insurance', source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['보험료', '사회안전망']
  });
  add({
    id: 'nat-ins-durunuri', name: '두루누리 사회보험료 지원', short: '두루누리',
    org: '보건복지부 · 근로복지공단 · 국세청', kind: '보조금', agency: 'gov24',
    regionLabel: '전국', scope: ['전국'],
    target: { employeesMax: 9, allowPre: false },
    benefit: '국민연금·고용보험료의 80%', amount: 2000000, selfPay: '자부담 20%', selfPayRate: 20,
    rate: '-', limit: '근로자 월 보수 기준 요건 충족 시 보험료 80%', period: '지원 요건 유지 기간',
    cycle: '연중 상시 (요건 변동 공지 확인)', deadline: 'rolling', deadlineNote: '연중 수시 신청',
    summary: '10명 미만 사업장의 저소득 근로자(및 신규 가입 사업주)를 두고 국민연금·고용보험료 부담을 덜어 주는 사회보험료 지원입니다.',
    highlights: ['10인 미만 사업장', '보험료 80% 지원', '근로자 월보수 요건 확인'],
    notes: '근로자 월평균 보수 기준(예: 270만원 미만)은 해마다 바뀝니다. 공단 안내를 확인하세요.',
    sim: false, overlapGroup: 'insurance', source: { name: '보조금24', url: 'https://www.gov.kr' }, tags: ['4대보험', '근로자']
  });
  add({
    id: 'nat-kstart-pre', name: '예비창업패키지', short: '예비창업패키지',
    org: '중소벤처기업부 · 창업진흥원', kind: '보조금', agency: 'kstartup',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: true, preOnly: true, employeesMax: 0 },
    benefit: '사업화자금 최대 0.8억 (평균 0.4억)', amount: 80000000, selfPay: '자부담 0~30% (등급·지역별)',
    selfPayRate: 20, rate: '-', limit: '사업화자금 평균 0.4억 · 최대 0.8억원',
    period: '협약 기간 (1년 내외, 중간평가 단계 지원)', cycle: '연 1~2회 (1~3월 접수)',
    deadline: '2027-01-29', deadlineNote: '2027년 공고 예정 (2026년은 3월 마감)',
    summary: '혁신적인 기술·사업모델을 가진 예비창업자의 사업화 준비를 지원. 서류평가→인큐베이팅→발표평가를 거치고, 1단계 2,000만원 이후 중간평가로 추가 지원합니다.',
    highlights: ['사업자등록 없는 예비창업자', '평균 0.4억 · 최대 0.8억', '단계별 차등 지원'],
    notes: '신청자 명의 사업자등록증이 없고 법인 대표권이 없어야 합니다. 2026년 공고 제2026-143호·제2026-207호 기준 구조입니다.',
    sim: false, overlapGroup: 'startup-package', source: { name: 'K-Startup', url: 'https://www.k-startup.go.kr' }, tags: ['예비창업', '기술창업']
  });
  add({
    id: 'nat-kstart-early', name: '초기창업패키지 (일반형)', short: '초기창업패키지',
    org: '중소벤처기업부 · 창업진흥원', kind: '보조금', agency: 'kstartup',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, yearsMin: 0, yearsMax: 3 },
    benefit: '사업화자금 최대 1억원', amount: 100000000, selfPay: '자부담 10~30% (지역·유형별)',
    selfPayRate: 25, rate: '-', limit: '일반형·투자연계형 최대 1억 · 딥테크 최대 1.5억',
    period: '협약 기간 (1년 내외)', cycle: '연 1회 (1~2월 접수)', deadline: '2027-02-12', deadlineNote: '2027년 공고 예정 (2026년은 2.13 마감)',
    summary: '업력 3년 이내 초기창업기업의 시장 진입을 돕는 사업화자금+창업프로그램. 주관기관별 시장진입·투자유치·실증 프로그램이 붙습니다.',
    highlights: ['업력 3년 이내', '사업화자금 최대 1억', '서류→심층인터뷰→발표평가'],
    notes: '딥테크 특화형(최대 1.5억)과 투자연계형은 별도 공고입니다. 비수도권 자부담 우대(10~25%)가 적용됩니다.',
    sim: false, overlapGroup: 'startup-package', source: { name: 'K-Startup', url: 'https://www.k-startup.go.kr' }, tags: ['초기창업']
  });
  add({
    id: 'nat-kstart-jump', name: '창업도약패키지 (일반형)', short: '창업도약패키지',
    org: '중소벤처기업부 · 창업진흥원', kind: '보조금', agency: 'kstartup',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, yearsMin: 4, yearsMax: 7 },
    benefit: '사업화자금 최대 2억원', amount: 200000000, selfPay: '자부담 10~30% (지역·유형별)',
    selfPayRate: 25, rate: '-', limit: '일반형 최대 2억 · 딥테크 최대 3억원',
    period: '협약 기간 (1년 내외)', cycle: '연 1회 (1~2월 접수)', deadline: '2027-02-12', deadlineNote: '2027년 공고 예정 (2026년은 2.13 마감)',
    summary: '창업 3년 초과 7년 이내 도약기 기업의 제품·서비스 고도화와 스케일업을 지원. 후속투자 연계·글로벌 확대 프로그램이 함께 제공됩니다.',
    highlights: ['업력 3~7년', '사업화자금 최대 2억', '서류·발표 2단계 평가'],
    notes: '신산업 분야는 창업 10년 이내까지 신청 가능합니다.',
    sim: false, overlapGroup: 'startup-package', source: { name: 'K-Startup', url: 'https://www.k-startup.go.kr' }, tags: ['도약', '스케일업']
  });
  add({
    id: 'nat-youth-academy', name: '청년창업사관학교', short: '청년창업사관학교',
    org: '중소벤처기업부 · 창업진흥원', kind: '보조금', agency: 'kstartup',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, yearsMin: 0, yearsMax: 3, cert: 'youth' },
    benefit: '사업화자금 평균 0.7억 · 최대 1억', amount: 100000000, selfPay: '자부담 10~30% (유형별)',
    selfPayRate: 20, rate: '-', limit: '사업화자금 최대 1억원', period: '입교 후 1년 내외 (사관학교별)',
    cycle: '연 1회 (1~2월 접수)', deadline: '2027-02-12', deadlineNote: '2027년 공고 예정 (2026년은 2.13 마감)',
    summary: '만 39세 이하 청년 창업가를 위한 입교형 창업 지원. 공간·장비·멘토링·사업화자금을 패키지로 제공합니다.',
    highlights: ['39세 이하 대표자', '공간·장비·멘토링', '사업화자금 최대 1억'],
    notes: '경험창업자는 업력 7년 이내까지 지원합니다.',
    sim: false, overlapGroup: 'startup-package', source: { name: 'K-Startup', url: 'https://www.k-startup.go.kr' }, tags: ['청년', '보육']
  });
  add({
    id: 'nat-social-job', name: '(예비)사회적기업 일자리창출사업', short: '사회적기업 일자리',
    org: '고용노동부 · 지자체 · 한국사회적기업진흥원', kind: '보조금', agency: 'gov24',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, cert: 'social', employeesMax: null },
    benefit: '신규 채용 1인당 월 50~90만원', amount: 10800000, selfPay: '자부담 0% (인건비 정액 보조)',
    selfPayRate: 0, rate: '-', limit: '1인당 월 50~90만원 (SVI 등급별 차등)', period: '최대 3년 (2+1년)',
    cycle: '연 1~2회 (상반기·추가모집)', deadline: 'rolling', deadlineNote: '지자체별 모집 공고 확인',
    summary: '취약계층·국민취업지원제도 참여자를 새로 채용한 인증·예비사회적기업에게 임금을 정액 지원합니다.',
    highlights: ['인증·예비사회적기업', '월 50~90만원', '최대 3년'],
    notes: '사회서비스 제공 실적과 고용 유지(6개월 이상) 요건이 있습니다.',
    sim: false, overlapGroup: 'social-job', source: { name: '사회적기업 포털', url: 'https://www.seis.or.kr' }, tags: ['사회적기업', '일자리']
  });

  /* ===== 전국 · 바우처 ===== */
  add({
    id: 'nat-smartstore', name: '스마트상점 기술보급사업', short: '스마트상점',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '바우처', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 1,000만원 (자부담 30%)', amount: 10000000, selfPay: '자부담 30%', selfPayRate: 30,
    rate: '-', limit: '최대 1,000만원 (지원 70% + 자부담 30%)', period: '사업 연도 내',
    cycle: '연 1회 (상반기 공고)', deadline: '2026-12-31', deadlineNote: '2026년 접수 마감 · 2027년 공고 확인',
    summary: '키오스크·테이블오더·서빙로봇·디지털 사이니지 등 스마트기술 도입 비용을 바우처 형태로 지원합니다.',
    highlights: ['스마트기술 도입', '지원 70% · 자부담 30%', '최대 1,000만원'],
    notes: '기술별 지원 한도와 공급기업 목록은 공고문을 확인하세요.',
    sim: false, overlapGroup: 'smart-voucher', source: { name: '소상공인24', url: 'https://www.sbiz24.kr' }, tags: ['스마트', '키오스크']
  });
  add({
    id: 'nat-consult', name: '소상공인 경영컨설팅 지원', short: '경영컨설팅',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '바우처', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 400만원 (자부담 10~20%)', amount: 4000000, selfPay: '자부담 10~20%', selfPayRate: 20,
    rate: '-', limit: '컨설팅 비용 최대 400만원', period: '컨설팅 완료 시까지',
    cycle: '연중 상시 (예산 소진 시)', deadline: 'rolling', deadlineNote: '연중 수시',
    summary: '경영·마케팅·재무·온라인 진출 등 분야별 전문가 컨설팅을 바우처로 이용하는 사업입니다.',
    highlights: ['분야별 전문가 매칭', '최대 400만원', '자부담 10~20%'],
    notes: '컨설팅 분야·한도는 연도별 공고에 따라 달라집니다.',
    sim: false, overlapGroup: 'consult-voucher', source: { name: '소상공인24', url: 'https://www.sbiz24.kr' }, tags: ['컨설팅']
  });
  add({
    id: 'nat-online', name: '소상공인 온라인판로 지원 (소담스퀘어·온라인몰)', short: '온라인판로',
    org: '중소벤처기업부 · 한국중소벤처기업유통원', kind: '바우처', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '무료 이용 · 최대 500만원 상당', amount: 5000000, selfPay: '자부담 0~10%', selfPayRate: 10,
    rate: '-', limit: '상품 개선·콘텐츠 제작·판매대행 등 최대 500만원 상당', period: '연중 (과정별 상이)',
    cycle: '연중 개별 공고', deadline: 'rolling', deadlineNote: '연중 수시',
    summary: '온라인 초보 소상공인의 상품 패키지·브랜드 디자인·영상 제작, 전담 셀러 매칭, 소담스퀘어 장비 이용을 지원합니다.',
    highlights: ['온라인 진출 패키지', '상품·콘텐츠 제작', '소담스퀘어 무료 이용'],
    notes: '세부 사업별 모집 시기가 다릅니다.',
    sim: false, overlapGroup: 'online-voucher', source: { name: '소상공인24', url: 'https://www.sbiz24.kr' }, tags: ['온라인', '판로']
  });
  add({
    id: 'nat-ip', name: '소상공인 지식재산(IP) 출원 지원', short: '소상공인 IP출원',
    org: '특허청 · 한국발명진흥회 · 지역지식재산센터', kind: '바우처', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '상표·디자인 출원 비용 최대 300만원', amount: 3000000, selfPay: '자부담 10~20%', selfPayRate: 15,
    rate: '-', limit: '상표·디자인 출원·등록 대행 비용 최대 300만원 (대표 구조)', period: '사업 연도 내',
    cycle: '연중 수시 (지역지식재산센터 공고)', deadline: 'rolling', deadlineNote: '연중 수시',
    summary: '소상공인의 브랜드 보호를 위해 상표·디자인 출원과 등록 비용을 바우처로 지원하는 지식재산 사업입니다.',
    highlights: ['상표·디자인 출원', '브랜드 보호', '지역지식재산센터 접수'],
    notes: '지원 금액·자부담 비율은 대표 구조 기반 안내이며 연도·지역별 공고를 확인하세요.',
    sim: true, overlapGroup: 'ip-voucher', source: { name: '소상공인24', url: 'https://www.sbiz24.kr' }, tags: ['상표', '지식재산']
  });
  add({
    id: 'nat-oneperson', name: '1인 창조기업 지원센터', short: '1인 창조기업',
    org: '중소벤처기업부 · 창업진흥원 · 지역센터', kind: '바우처', agency: 'kstartup',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: true, yearsMin: 0, yearsMax: 7, cert: 'onePerson' },
    benefit: '사무공간·장비 무료 + 사업화 최대 1,000만원', amount: 10000000, selfPay: '자부담 0~20%', selfPayRate: 10,
    rate: '-', limit: '센터별 사무공간·장비 무상, 사업화 비용 최대 1,000만원', period: '입주 기간 (센터별)',
    cycle: '센터별 수시·분기 모집', deadline: '2026-12-31', deadlineNote: '센터별 모집 공고 확인 (다수 12.31 마감)',
    summary: '1인 창조기업의 사무공간·사무기기 무상 이용과 특허·홈페이지 제작·전시회 참가 등 사업화 비용을 지원합니다.',
    highlights: ['1인 창조기업 확인', '사무공간·장비 무료', '사업화 비용 지원'],
    notes: '거주·사업장 지역의 1인 창조기업 지원센터 공고를 확인하세요.',
    sim: false, overlapGroup: 'oneperson', source: { name: 'K-Startup', url: 'https://www.k-startup.go.kr' }, tags: ['1인기업']
  });
  add({
    id: 'nat-localcreator', name: '로컬크리에이터 육성사업', short: '로컬크리에이터',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '보조금', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: true, yearsMin: 0, yearsMax: 7 },
    benefit: '사업화지원 최대 5,000만원', amount: 50000000, selfPay: '자부담 20~30%', selfPayRate: 25,
    rate: '-', limit: '스토어·브랜딩·마케팅 등 사업화 최대 5,000만원 (예시 구조)', period: '1년 내외',
    cycle: '연 1회 (상반기 공모)', deadline: '2027-01-15', deadlineNote: '2027년 공모 예정 (2026년 마감 기준)',
    summary: '지역 자원과 로컬 정체성을 살린 소상공인·로컬크리에이터의 브랜딩·공간·마케팅을 지원하는 성장 사업입니다.',
    highlights: ['지역 자원 기반 사업', '브랜딩·마케팅', '최대 5,000만원'],
    notes: '금액·추진 일정은 대표 구조 기반 안내이며 연도별 공고를 확인해야 합니다.',
    sim: true, overlapGroup: 'localcreator', source: { name: '소상공인24', url: 'https://www.sbiz24.kr' }, tags: ['로컬', '브랜딩']
  });
  add({
    id: 'nat-strong', name: '강한 소상공인 성장지원사업', short: '강한 소상공인',
    org: '중소벤처기업부 · 소상공인시장진흥공단', kind: '보조금', agency: 'sbiz24',
    regionLabel: '전국', scope: ['전국'],
    target: { allowPre: false, yearsMin: 0, yearsMax: 7, employeesMax: 4 },
    benefit: '사업화지원 최대 1억원', amount: 100000000, selfPay: '자부담 20~30%', selfPayRate: 25,
    rate: '-', limit: '브랜드·제품 고도화 등 최대 1억원 (예시 구조)', period: '1년 내외',
    cycle: '연 1회 (상반기 공모)', deadline: '2027-01-15', deadlineNote: '2027년 공모 예정 (2026년 마감 기준)',
    summary: '성장 잠재력 있는 소상공인의 제품·서비스 고도화와 판로 확대를 지원하는 사업입니다.',
    highlights: ['성장 잠재력 소상공인', '제품·서비스 고도화', '최대 1억원'],
    notes: '금액·추진 일정은 대표 구조 기반 안내이며 연도별 공고를 확인해야 합니다.',
    sim: true, overlapGroup: 'strong', source: { name: '소상공인24', url: 'https://www.sbiz24.kr' }, tags: ['성장', '브랜드']
  });

  /* ===== 17개 시·도 지역 대표 사업 (지역별 1건 이상) ===== */
  add({
    id: 'reg-seoul-digital', name: '[서울] 중장년 소상공인 디지털 전환 지원', short: '서울 디지털 전환',
    org: '서울특별시 · 서울신용보증재단', kind: '바우처', agency: 'gov24',
    regionLabel: '서울', scope: ['서울'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '디지털 전환 비용 최대 200만원', amount: 2000000, selfPay: '자부담 10~20%', selfPayRate: 15,
    rate: '-', limit: '최대 200만원 (대표 구조)', period: '사업 연도 내',
    cycle: '상·하반기 모집', deadline: '2026-12-31', deadlineNote: '하반기 모집 · 예산 소진 시',
    summary: '중장년 소상공인의 온라인 스토어·홍보 콘텐츠·디지털 장비 도입을 돕는 서울시 바우처 사업입니다.',
    highlights: ['서울 소재', '중장년 소상공인', '디지털 전환 바우처'],
    notes: '세부 금액은 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-voucher',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['서울', '디지털']
  });
  add({
    id: 'reg-busan-fund', name: '[부산] 소상공인 경영안정자금', short: '부산 경영안정자금',
    org: '부산광역시 · 부산신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '부산', scope: ['부산'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원', period: '5년 (2년 거치)',
    cycle: '분기별 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '부산 소재 소상공인의 운전·시설자금 대출에 시 이차보전을 얹어 이자를 낮춰 주는 지역 자금입니다.',
    highlights: ['부산 소재', '이차보전', '보증재단 협약 대출'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['부산', '이차보전']
  });
  add({
    id: 'reg-daegu-fund', name: '[대구] 소상공인 경영안정자금', short: '대구 경영안정자금',
    org: '대구광역시 · 대구신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '대구', scope: ['대구'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원', period: '5년 (2년 거치)',
    cycle: '상·하반기 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '하반기 예산 소진 시까지',
    summary: '대구 소상공인의 경영안정을 위한 저리 융자와 이차보전을 지원하는 지역 대표 자금입니다.',
    highlights: ['대구 소재', '경영안정자금', '보증재단 심사'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['대구', '이차보전']
  });
  add({
    id: 'reg-incheon-fund', name: '[인천] 소상공인시장진흥자금', short: '인천 진흥자금',
    org: '인천광역시 · 인천신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '인천', scope: ['인천'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 7,000만원 · 이차보전', amount: 70000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '7,000만원', period: '5년 (2년 거치)',
    cycle: '상·하반기 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '하반기 예산 소진 시까지',
    summary: '인천 소상공인의 자금 조달을 돕는 시·보증재단 협약 융자로 이차보전이 붙습니다.',
    highlights: ['인천 소재', '진흥자금', '이차보전'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['인천', '이차보전']
  });
  add({
    id: 'reg-gwangju-sns', name: '[광주] 소상공인 SNS·블로그 홍보지원', short: '광주 SNS 홍보',
    org: '광주광역시 · 광주경제진흥상생일자리재단', kind: '바우처', agency: 'gov24',
    regionLabel: '광주', scope: ['광주'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '홍보 콘텐츠 제작 최대 100만원', amount: 1000000, selfPay: '자부담 10%', selfPayRate: 10,
    rate: '-', limit: '최대 100만원 (대표 구조)', period: '사업 연도 내',
    cycle: '모집규모 충족 시까지', deadline: '2026-12-31', deadlineNote: '모집 완료 시까지',
    summary: '광주 소상공인의 SNS·블로그 홍보 콘텐츠 제작을 지원하는 디지털콘텐츠 홍보지원 사업입니다.',
    highlights: ['광주 소재', 'SNS·블로그 콘텐츠', '홍보비 지원'],
    notes: '세부 금액은 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-voucher',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['광주', '홍보']
  });
  add({
    id: 'reg-daejeon-fund', name: '[대전] 소상공인 경영안정자금 이차보전', short: '대전 이차보전',
    org: '대전광역시 · 대전신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '대전', scope: ['대전'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원', period: '5년 (2년 거치)',
    cycle: '분기별 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '대전 소상공인의 시중은행 대출 이자를 시가 일부 보전해 주는 경영안정자금입니다.',
    highlights: ['대전 소재', '이차보전', '보증재단 협약'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['대전', '이차보전']
  });
  add({
    id: 'reg-ulsan-online', name: '[울산] 소상공인 온라인 플랫폼 지원', short: '울산 온라인 지원',
    org: '울산광역시 · 기초자치단체', kind: '바우처', agency: 'gov24',
    regionLabel: '울산', scope: ['울산'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '온라인 입점·홍보 최대 100만원', amount: 1000000, selfPay: '자부담 10%', selfPayRate: 10,
    rate: '-', limit: '최대 100만원 (대표 구조)', period: '사업 연도 내',
    cycle: '상·하반기 모집', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '울산 소상공인의 온라인 플랫폼 입점과 홍보를 돕는 판로 지원 사업입니다.',
    highlights: ['울산 소재', '온라인 입점', '홍보 지원'],
    notes: '세부 금액은 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-voucher',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['울산', '온라인']
  });
  add({
    id: 'reg-sejong-fund', name: '[세종] 소상공인 경영안정자금', short: '세종 경영안정자금',
    org: '세종특별자치시 · 세종신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '세종', scope: ['세종'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원', period: '5년 (2년 거치)',
    cycle: '상·하반기 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '세종 소상공인의 경영안정을 위한 지역 특례보증·이차보전 자금입니다.',
    highlights: ['세종 소재', '특례보증', '이차보전'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['세종', '이차보전']
  });
  add({
    id: 'reg-gyeonggi-fund', name: '[경기] 소상공인 경영안정자금', short: '경기 경영안정자금',
    org: '경기도 · 경기신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '경기', scope: ['경기'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원 (시·군별 특례 확대)', period: '5년 (2년 거치)',
    cycle: '분기별 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '경기도 소상공인의 경영안정과 시·군 특례보증 확대를 지원하는 대표 자금입니다.',
    highlights: ['경기 소재', '특례보증', '시·군별 확대'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['경기', '이차보전']
  });
  add({
    id: 'reg-gangwon-fund', name: '[강원] 소상공인 경영안정자금', short: '강원 경영안정자금',
    org: '강원특별자치도 · 강원신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '강원', scope: ['강원'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원', period: '5년 (2년 거치)',
    cycle: '차수별 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '2차 접수 예산 소진 시까지',
    summary: '강원 소상공인의 경영안정을 위해 도와 보증재단이 함께 운용하는 융자 자금입니다.',
    highlights: ['강원 소재', '경영안정자금', '이차보전'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['강원', '이차보전']
  });
  add({
    id: 'reg-chungbuk-store', name: '[충북] 소상공인 점포환경개선 지원', short: '충북 점포개선',
    org: '충청북도 · 충주시 등 시·군', kind: '보조금', agency: 'gov24',
    regionLabel: '충북', scope: ['충북'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '점포환경개선 최대 500만원', amount: 5000000, selfPay: '자부담 20~30%', selfPayRate: 30,
    rate: '-', limit: '도 사업 최대 500만원 · 시·군별 추가 (예: 충주 최대 200만원)', period: '사업 연도 내',
    cycle: '상반기 집중 모집', deadline: '2026-12-31', deadlineNote: '시·군별 일정 확인',
    summary: '노후한 점포의 시설·인테리어·간판 개선 비용을 지원해 상권 활력을 높이는 충북 사업입니다.',
    highlights: ['충북 소재', '점포 시설개선', '도·시군 합산 지원'],
    notes: '세부 금액은 2026년 충북 지원정책 안내 기반 대표 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-grant',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['충북', '점포환경']
  });
  add({
    id: 'reg-chungnam-ip', name: '[충남] 소상공인 IP출원(상표) 지원', short: '충남 상표출원',
    org: '충청남도 · 충남북부상공회의소', kind: '바우처', agency: 'gov24',
    regionLabel: '충남', scope: ['충남'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '상표 출원 비용 최대 300만원', amount: 3000000, selfPay: '자부담 10%', selfPayRate: 10,
    rate: '-', limit: '상표 출원·등록 대행 비용 최대 300만원 (대표 구조)', period: '예산 소진 시까지',
    cycle: '2026. 5. ~ 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '충남 소상공인의 브랜드 보호를 위해 상표 출원·등록 비용을 지원하는 지식재산 지원 사업입니다.',
    highlights: ['충남 소재', '상표 출원 비용', '지식재산 보호'],
    notes: '세부 금액은 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-voucher',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['충남', '상표']
  });
  add({
    id: 'reg-jeonbuk-fund', name: '[전북] 소상공인 융자지원', short: '전북 융자지원',
    org: '전북특별자치도 · 전북신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '전북', scope: ['전북'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원', period: '5년 (2년 거치)',
    cycle: '분기별 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '전북 소상공인의 경영안정을 위한 저리 융자·이차보전 사업입니다.',
    highlights: ['전북 소재', '경영안정자금', '이차보전'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['전북', '이차보전']
  });
  add({
    id: 'reg-jeonnam-fund', name: '[전남] 소상공인 육성자금', short: '전남 육성자금',
    org: '전라남도 · 전남신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '전남', scope: ['전남'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원', period: '5년 (2년 거치)',
    cycle: '연간 계획 변경 공고 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '전남 소상공인의 성장과 경영안정을 위한 육성자금 대출·이차보전 사업입니다.',
    highlights: ['전남 소재', '육성자금', '이차보전'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['전남', '이차보전']
  });
  add({
    id: 'reg-pohang-hope', name: '포항시 소상공인 희망동행 특례보증', short: '포항 희망동행 특례보증',
    org: '포항시 · 경북신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '경북 포항', scope: ['경북'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '일반 5,000만원 · 우대 1억원 (2년간 이자 3% 지원)', amount: 100000000,
    selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '포항시 2년간 연 3% 이차지원 · 보증료율 0.8%', limit: '일반 5,000만원 · 우대(청년창업·다자녀) 1억원',
    period: '2년 만기일시 또는 2년 거치 3년 원금균등', cycle: '2026. 2. 9. ~ 자금 소진 시 (추가공고 10. 6.)',
    deadline: '2026-12-31', deadlineNote: '자금 소진 시까지 (포항시 공고 확인)',
    summary: '포항시 소재 소상공인의 경영안정을 위해 시가 이차를 지원하는 특례보증. 융자규모 1,500억원, 보증료율 0.8%로 부담을 낮췄습니다.',
    highlights: ['포항시 사업장 한정', '2년간 이자 3% 지원', '보증료율 0.8%'],
    notes: '청년창업자(19~39세·창업 3년 미만)와 다자녀 소상공인은 우대 1억원. 국세·지방세 체납자는 제외됩니다.',
    sim: false, overlapGroup: 'local-fund',
    source: { name: '포항시 고시공고', url: 'https://www.pohang.go.kr' }, tags: ['포항', '경북', '특례보증', '이차지원']
  });
  add({
    id: 'reg-gyeongbuk-ins', name: '경북 소상공인 사회보험료 지원', short: '경북 사회보험료',
    org: '경상북도 · 경북경제진흥원', kind: '보조금', agency: 'gov24',
    regionLabel: '경북', scope: ['경북'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '사업주 부담 사회보험료 일부 지원', amount: 1200000, selfPay: '자부담 0%', selfPayRate: 0,
    rate: '-', limit: '사업주 부담 보험료의 일정 비율 (대표 구조)', period: '지원 기간 내 (대표 1년)',
    cycle: '2026. 5. ~ 예산 소진 시', deadline: '2026-12-26', deadlineNote: '예산 소진 시까지',
    summary: '경북 소상공인의 사회보험료 부담을 덜어 주기 위해 도가 사업주 부담 보험료 일부를 지원하는 사업입니다.',
    highlights: ['경북 소재', '사회보험료 지원', '경북경제진흥원 접수'],
    notes: '세부 비율·기간은 시뮬레이션 구조이며 경북도 공고를 확인하세요.', sim: true, overlapGroup: 'insurance',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['경북', '사회보험료']
  });
  add({
    id: 'reg-gyeongnam-fund', name: '[경남] 소상공인 경영안정자금', short: '경남 경영안정자금',
    org: '경상남도 · 경남신용보증재단', kind: '융자', agency: 'gov24',
    regionLabel: '경남', scope: ['경남'],
    target: { allowPre: false, employeesMax: 4 },
    benefit: '최대 5,000만원 · 이차보전', amount: 50000000, selfPay: '융자 (자부담 없음)', selfPayRate: 0,
    rate: '이차보전 (대표 구조)', limit: '5,000만원', period: '5년 (2년 거치)',
    cycle: '분기별 접수 · 예산 소진 시', deadline: '2026-12-31', deadlineNote: '예산 소진 시까지',
    summary: '경남 소상공인의 경영안정을 위한 융자·이차보전 사업입니다.',
    highlights: ['경남 소재', '경영안정자금', '이차보전'],
    notes: '세부 금리·한도는 시뮬레이션 구조이며 실제 공고를 확인하세요.', sim: true, overlapGroup: 'local-fund',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['경남', '이차보전']
  });
  add({
    id: 'reg-jeju-birth', name: '[제주] 1인 여성 소상공인 출산급여 지원', short: '제주 출산급여',
    org: '제주특별자치도 · 제주시·서귀포시', kind: '보조금', agency: 'gov24',
    regionLabel: '제주', scope: ['제주'],
    target: { allowPre: false, employeesMax: 0, cert: 'female' },
    benefit: '월 30만원 × 3개월 = 90만원', amount: 900000, selfPay: '자부담 0%', selfPayRate: 0,
    rate: '-', limit: '월 30만원 · 3개월 · 총 90만원', period: '출산 후 3개월',
    cycle: '당해연도 출산자 · 상시 접수', deadline: '2026-12-31', deadlineNote: '당해연도 출산자 신청',
    summary: '제주에서 1인 여성 소상공인으로 사업을 운영하다 출산한 경우 소득 단절을 보완해 주는 출산급여입니다.',
    highlights: ['제주 소재 1인 여성 소상공인', '총 90만원', '고용보험 미적용'],
    notes: '전년도 매출 1,200만원 이상 또는 최근 3개월 매출 발생 등 요건이 있습니다.',
    sim: false, overlapGroup: 'local-grant',
    source: { name: '기업마당', url: 'https://www.bizinfo.go.kr' }, tags: ['제주', '여성', '출산']
  });

  DATA.programs = P;

  /* ---------- AI 인터뷰형 신청서 6개 평가 항목 ---------- */
  DATA.interviewSections = [
    {
      id: 'problem', title: '문제의식', sub: '왜 이 사업이 필요한가', icon: 'search', weight: 15,
      questions: [
        '우리 가게(사업)가 해결하려는 고객의 불편은 무엇인가요? 실제로 겪은 사례나 주변 관찰을 한 가지 이상 적어 주세요.',
        '그 문제가 얼마나 큰지 보여 줄 숫자(설문 수, 상담 건수, 유동인구, 매출 변화 등)가 있나요? 없다면 어떤 자료를 확인하면 좋을지 적어 주세요.',
        '지금까지 이 문제를 해결하려고 해 본 시도와, 그것이 부족했던 이유는 무엇인가요?'
      ],
      keywords: ['문제', '고객', '불편', '니즈', '현황', '조사', '설문', '경험', '필요'],
      placeholder: '예) 흥해 시장을 찾는 40~60대 고객은 주차 후 어디서 쉴지 몰라 10분 만에 나가는 경우가 많습니다. 상담 고객 20명 중 14명이 같은 불만을 말했습니다.',
      tip: '경험·관찰·숫자를 함께 적으면 신뢰도 점수가 올라갑니다.'
    },
    {
      id: 'market', title: '시장성', sub: '고객과 경쟁 속에서 이길 이유', icon: 'chart', weight: 15,
      questions: [
        '주요 고객은 누구이고(연령·지역·이용 상황), 그들이 현재 어디서 무엇을 이용하고 있나요?',
        '경쟁 상대(인근 점포·온라인 서비스)와 비교해 우리가 더 나은 점은 무엇인가요?',
        '앞으로 1~3년 시장이 어떻게 변한다고 보나요? 근거가 되는 변화(트렌드·정책·인구)는 무엇인가요?'
      ],
      keywords: ['시장', '경쟁', '차별', '고객', '매출', '타깃', '규모', '성장', '트렌드', '지역'],
      placeholder: '예) 반경 3km 내 카페 12곳 중 로컬 굿즈와 워크숍을 함께 운영하는 곳은 없습니다. 월 유동인구 4만 명, 20~30대 비중이 3년간 18% 늘었습니다.',
      tip: '경쟁사 대비 차별점을 한 문장으로 먼저 쓰고, 숫자로 뒤받침하세요.'
    },
    {
      id: 'feasibility', title: '실현가능성', sub: '누가, 언제, 어떻게 실행하는가', icon: 'rocket', weight: 15,
      questions: [
        '이 사업을 실행할 대표자와 인력의 경험·역량은 무엇인가요?',
        '준비 단계와 일정(월별)을 간단히 정리해 주세요.',
        '장소·설비·협력처 등 이미 확보했거나 협의 중인 자원은 무엇인가요?'
      ],
      keywords: ['일정', '계획', '인력', '준비', '단계', '추진', '협력', '역량', '경험', '장비', '공간'],
      placeholder: '예) 대표는 4년간 카페를 운영했고, 1월 메뉴 개발 → 2월 인테리어·장비 입고 → 3월 시범 운영 → 4월 정식 오픈 순으로 추진합니다.',
      tip: '월별 일정과 이미 확보한 자원을 적으면 실현성 점수가 올라갑니다.'
    },
    {
      id: 'budget', title: '자금계획', sub: '어디에 얼마를, 어떻게 쓸 것인가', icon: 'coin', weight: 20,
      questions: [
        '지원금을 어떤 항목에 얼마씩 쓸 계획인가요? 항목명과 금액(원/만원)을 함께 적어 주세요.',
        '자부담(내 돈)은 얼마이며 어떻게 마련하나요?',
        '집행 일정과 증빙(세금계산서·이체내역 등) 관리 방법은 어떻게 되나요?'
      ],
      keywords: ['자금', '사업비', '예산', '집행', '항목', '원', '만원', '자부담', '매칭', '증빙'],
      placeholder: '예) 총 사업비 4,000만원(지원 3,000 + 자부담 1,000). 항목: 시설·장비 2,200만원, 마케팅 600만원, 재료비 1,000만원, 인건비 200만원.',
      tip: '항목별 금액 합계가 총 사업비와 맞는지 꼭 확인하세요. 자금계획 배점이 가장 큽니다(20점).'
    },
    {
      id: 'effect', title: '기대효과', sub: '숫자로 보여 주는 성과', icon: 'medal', weight: 15,
      questions: [
        '지원 후 1년 안에 얻게 될 성과를 숫자로 적어 주세요(매출, 고객 수, 고용 인원 등).',
        '그 성과를 어떻게 측정하고 보고할 계획인가요?',
        '실패할 경우를 대비한 대안은 무엇인가요?'
      ],
      keywords: ['매출', '고용', '창출', '성과', '목표', '증가', '개선', '고객', '확대', '수치'],
      placeholder: '예) 지원 후 1년 매출 8,000만원 → 1억 1,000만원(+37.5%), 신규 고용 1명, 재방문 고객 400명 확보를 목표로 합니다.',
      tip: '현재 수치 → 목표 수치 → 증가율 순서로 적으면 정량 근거가 분명해집니다.'
    },
    {
      id: 'local', title: '지역기여', sub: '우리 동네에 남기는 것', icon: 'pin', weight: 20,
      questions: [
        '이 사업이 우리 지역(시·군·구)에 어떤 긍정적 변화를 만드나요?',
        '지역의 다른 가게·주민·단체와 어떤 협력을 계획하고 있나요?',
        '지역 일자리·상권 활성화에 어떤 기여를 하게 되나요?'
      ],
      keywords: ['지역', '포항', '경북', '상권', '일자리', '협력', '사회', '환원', '문화', '관광'],
      placeholder: '예) 흥해 지역 농산물을 재료로 쓰고, 인근 5개 점포와 공동 쿠폰을 운영해 골목 상권 유입을 늘리겠습니다. 지역 청년 1명을 고용합니다.',
      tip: '지역명·협력처 이름·인원 수를 구체적으로 적으세요. 지역기여 배점은 20점입니다.'
    }
  ];

  var _YEAR_BAND = function (y) { y = Number(y) || 0; return y === 0 ? '예비창업자' : y <= 1 ? '1년 미만' : y <= 2 ? '1~3년' : y <= 5 ? '3~7년' : y <= 8 ? '7~10년' : '10년 이상'; };
  var _EMP_BAND = function (n) { n = Number(n) || 0; return n === 0 ? '0명(혼자)' : n <= 4 ? '1~4명' : n <= 9 ? '5~9명' : '10명 이상'; };

  /* ---------- 기관별 한글(HWP) 제출 섹션 양식 ---------- */
  DATA.hwpTemplates = {
    kstartup: {
      label: 'K-Startup 사업계획서 양식',
      header: function (prog, profile) {
        return [
          '2026년도 창업지원사업 사업계획서',
          '사업명: ' + prog.name,
          '신청인(대표자): ____________________',
          '사업자등록번호: ' + (profile.bizNo || '예비창업자 (미등록)'),
          '지역: ' + (profile.region || '') + '   업력: ' + _YEAR_BAND(profile.years) + '   상시근로자: ' + _EMP_BAND(profile.employees),
          ''
        ].join('\n');
      },
      sectionTitle: function (title, idx) { return idx + '. ' + title + ' (평가항목)'; }
    },
    sbiz24: {
      label: '소상공인24·소진공 신청서 양식',
      header: function (prog, profile) {
        return [
          '소상공인 지원사업 신청서 및 사업계획서',
          '지원사업명: ' + prog.name,
          '상호(사업장): ____________________',
          '사업자등록번호: ' + (profile.bizNo || '-') + '   대표자: ____________________',
          '소재지: ' + (profile.region || '') + '   업태·종목: ' + (profile.industry || ''),
          ''
        ].join('\n');
      },
      sectionTitle: function (title, idx) { return '【' + title + '】'; }
    },
    gov24: {
      label: '지자체·보조금24 공모 신청서 양식',
      header: function (prog, profile) {
        return [
          '지방자치단체 보조금 지원사업 신청서',
          '사업명: ' + prog.name + ' / 주관: ' + prog.org,
          '신청인: ____________________  (사업자등록번호: ' + (profile.bizNo || '-') + ')',
          '사업장 소재지: ' + (profile.region || '') + '   종사자 수: ' + _EMP_BAND(profile.employees),
          ''
        ].join('\n');
      },
      sectionTitle: function (title, idx) { return '제' + idx + '항. ' + title; }
    },
    gosims: {
      label: 'e나라도움 보조사업 계획서 양식',
      header: function (prog, profile) {
        return [
          'e나라도움 보조사업 신청·계획서',
          '보조사업명: ' + prog.name,
          '보조사업자: ____________________  (사업자등록번호: ' + (profile.bizNo || '-') + ')',
          '총사업비: ____________________  자부담: ____________________',
          ''
        ].join('\n');
      },
      sectionTitle: function (title, idx) { return '□ ' + title + ' [평가항목]'; }
    }
  };

  /* ---------- 3인 모의 심사위원 페르소나 ---------- */
  DATA.judges = [
    {
      id: 'policy', title: '정책성 심사위원', name: '김정책 위원', role: '지자체·정책 평가 12년',
      icon: 'gov', color: '#4f46e5',
      intro: '지역 기여, 정책 부합, 사회적 가치를 봅니다. "왜 이 지역에서, 왜 지금인가?"를 묻습니다.',
      weights: ['problem', 'effect', 'local']
    },
    {
      id: 'market', title: '사업성 심사위원', name: '이시장 위원', role: '소상공인·창업 투자 10년',
      icon: 'chart', color: '#0ea5e9',
      intro: '고객, 경쟁, 차별성, 수익 구조를 봅니다. "고객이 돈을 낼 이유가 있는가?"를 묻습니다.',
      weights: ['market', 'problem', 'feasibility']
    },
    {
      id: 'finance', title: '재무·실현성 심사위원', name: '박재무 위원', role: '회계사·정산 평가 14년',
      icon: 'calc', color: '#14b8a6',
      intro: '자금계획, 일정, 집행·증빙 관리, 위기 대응을 봅니다. "그 돈으로, 그 날짜에 정말 되겠는가?"를 묻습니다.',
      weights: ['budget', 'feasibility']
    }
  ];

  DATA.selfCheck = [
    { id: 'problem', label: '문제 정의와 실제 근거(경험·조사)', points: 15, section: 'problem' },
    { id: 'market', label: '시장·경쟁 분석과 차별성', points: 15, section: 'market' },
    { id: 'feasibility', label: '실행 일정·역량·확보 자원', points: 15, section: 'feasibility' },
    { id: 'budget', label: '항목별 자금계획·자부담·집행 계획', points: 20, section: 'budget' },
    { id: 'effect', label: '숫자로 본 기대효과와 측정 방법', points: 15, section: 'effect' },
    { id: 'local', label: '지역 기여·협력·고용 계획', points: 20, section: 'local' }
  ];

  DATA.suggestions = {
    problem: '고객의 불편을 1문장으로 쓰고, 직접 겪은 사례 1가지와 숫자 1개(예: 상담 20명 중 14명)를 붙여 보세요.',
    market: '주요 고객(연령·지역) → 경쟁 2곳 → 우리만의 차별점 1문장 → 시장 변화 근거(수치) 순서로 정리해 보세요.',
    feasibility: '월별 일정(1월~4월)과 이미 확보한 자원(공간·장비·협력처)을 표처럼 나열하면 점수가 오릅니다.',
    budget: '항목명 + 금액(원) + 자부담액을 함께 적고, 항목 합계가 총사업비와 일치하는지 확인하세요.',
    effect: '"현재 매출 → 목표 매출 → 증가율"처럼 숫자를 두 개 이상 넣고, 측정 방법(월별 매출표 등)을 한 줄 덧붙이세요.',
    local: '지역명(예: 포항 흥해), 협력할 지역 점포·단체 수, 지역 고용 인원을 구체 숫자로 적어 주세요.'
  };

  /* ---------- 국내 8곳 + 해외 4곳 전수조사 비교 데이터 ---------- */
  DATA.comparison = {
    asOf: '2026-12 공개 정보·요금·기능 요약 (변동 가능)',
    platforms: [
      { group: '국내', name: '국내 AI 인터뷰형 지원서 서비스', country: '한국', focus: '사업자등록번호 기반 지원금 탐색·AI 사업계획서 초안·정부지원금 매칭', price: '무료~유료 (공개 범위 확인 필요)', gap: '한글 제출 양식·3인 모의 심사·정산·매장 도구는 통합 범위 밖', edge: '무료·오프라인 PWA에서 진단→탐색→인터뷰 작성→모의 심사→정산까지 한 화면' },
      { group: '국내', name: '국내 기업 지원 매칭 플랫폼', country: '한국', focus: '기업·소상공인 정책자금·지원사업 매칭·뉴스레터', price: '무료~기업 요금제', gap: '신청서 작성·심사·사후관리 도구 분리', edge: '17개 시·도 전수 + 갚는 돈/안 갚는 돈 분리 탐색 + 작성 도구 내장' },
      { group: '국내', name: '국내 공고·정책자금 조건 매칭 서비스', country: '한국', focus: '정부 지원금·정책자금 조건 매칭', price: '무료/유료', gap: '사업계획서·HWP 양식·모의 심사 기능 약함', edge: '조건 미충족을 숨기지 않고 "확인 필요"로 분리 + AI 인터뷰 작성' },
      { group: '국내', name: '국내 AI 심사평가 도구', country: '한국', focus: '사업계획서 AI 평가·점수화·첨삭', price: '유료 중심', gap: '지원사업 탐색·신청 양식·정산 미연계', edge: '작성 중인 초안을 3인 심사위원 페르소나로 즉시 채점 + 보완 문구' },
      { group: '국내', name: '국내 정부지원 AI 정보 서비스', country: '한국', focus: '정부지원·소상공인 AI 지원 정보', price: '공개 정보 확인 필요', gap: '서비스 범위·요금 변동, 작성·정산 통합 여부 불명확', edge: '가격 0원·계정 0개·설치형 PWA로 누구나 부담 없이' },
      { group: '국내', name: '국내 정부지원금 컨설팅 매칭 서비스', country: '한국', focus: '정부지원금 컨설팅·대행 매칭', price: '컨설팅 유료', gap: '유료 컨설팅 중심 — 자가 작성·검증 도구와 다름', edge: '브로커가 아닌 자가 작성 지원, 본인 명의로 공식 접수' },
      { group: '국내', name: '국내 사업계획서·IR 작성 도구', country: '한국', focus: '사업계획서·IR 작성 도구', price: '무료~유료', gap: '지원금 매칭·심사·정산 미통합', edge: '공고 선택 즉시 평가항목별 질문→문서 반영→모의 심사까지 이어짐' },
      { group: '국내', name: '국내 공고·융자 구분 포털', country: '한국', focus: '정부 지원사업 공고 수집·검색', price: '무료~유료', gap: '무상/바우처/융자 구분·작성·심사·정산 통합 약함', edge: '공고 검색을 넘어 진단·작성·심사·정산·매장 운영까지 한 앱' },
      { group: '해외', name: '글로벌 대형 펀더 DB 플랫폼', country: '미국', focus: '45만+ 펀더 프로필·3.7만+ RFP 데이터베이스, 파이프라인·과제 관리, 상위 요금제 AI 초안', price: '$299~$999/월 (연결제)', gap: '한국어·HWP·한국 정부 소상공인 제도 미지원, 고가', edge: '한국 제도·한글 양식·HWP/인쇄·100% 무료' },
      { group: '해외', name: '글로벌 AI 심사위원회형 도구', country: '미국', focus: 'RFP 섹션 매핑·섹션별 초안, Professional에 AI 심사위원회', price: '무료(월 1회)·$29~$89/월', gap: '미국 연방·재단 중심, 한국 공공 접수처 미연동', edge: '한글 6개 평가항목 + 3인 모의심사위원 + HWP 양식 내보내기 무료' },
      { group: '해외', name: '글로벌 사후관리형 작성 도구', country: '미국', focus: '펀더 검색·RFP 체크리스트·콘텐츠 라이브러리·사후 보고서', price: '무료(하루 5회)·$50~$150/월', gap: '한국어·국내 공공 접수처·정산 시뮬레이터 미지원', edge: '선정 후 파이프라인·e나라도움 정산 시뮬레이터·매장 운영 도구까지 포함' },
      { group: '해외', name: '글로벌 저가 검색·API 플랫폼', country: '미국', focus: '지원금 검색·AI 매칭 스코어·알림·파이프라인·API($299)', price: '무료·$9/월', gap: 'AI 작성·정산·한국 제도 미지원', edge: '무료로 탐색+인터뷰 작성+모의심사+정산까지, 설치형 오프라인 PWA' }
    ],
    matrixRows: [
      { label: '사업자등록번호·6항목 원스톱 진단', self: '●', kr: '△ 일부', os: '—' },
      { label: '전국 17개 시·도 전수 + 지역 사업', self: '●', kr: '△ 일부', os: '— (국가별 상이)' },
      { label: '무상·바우처·융자(갚는 돈) 분리', self: '●', kr: '△ 일부', os: '△ 재단·기관 구분' },
      { label: 'AI 인터뷰형 신청서 + 되돌리기', self: '●', kr: '△ 일부', os: '● 섹션별 초안' },
      { label: '한글(HWP) 제출 섹션 양식·A4 인쇄', self: '●', kr: '△ 일부', os: '—' },
      { label: '3인 모의 심사위원회 100점 채점', self: '●', kr: '△ 일부', os: '● (글로벌 AI 심사위원회형 도구 상위)' },
      { label: '선정 후 파이프라인·정산 시뮬레이터', self: '●', kr: '△ 일부', os: '△ 일부 (사후 보고)' },
      { label: '매장 상시 운영 AI 도구함', self: '●', kr: '—', os: '—' },
      { label: '100% 무료 · 계정 0 · 오프라인 PWA', self: '●', kr: '△ 무료 범위 제한', os: '△ 무료 범위 제한' }
    ]
  };

  /* ---------- 정직한 한계·준법 안내 ---------- */
  DATA.limits = [
    '실시간 국세청 사업자등록 진위확인, 공공 API(기업마당·K-Startup·보조금24) 자동 연동은 하지 않습니다. 데이터는 2026-12-22 기준 대표 제도를 정리한 오프라인 데이터셋입니다.',
    '지역 사업 중 일부는 대표 구조를 바탕으로 만든 시뮬레이션 공고이며, 카드에 "시뮬레이션" 표시가 붙습니다. 실제 금액·마감·자격은 반드시 공식 공고문을 확인하세요.',
    '이 앱은 정부·공공기관과 무관한 독립 정보 정리·작성 지원 도구이며, 유료 컨설팅 대행이나 브로커가 아닙니다.',
    '최종 확인·서류 제출·사업비 집행·정산은 각 공식 접수처(기업마당, K-Startup, 소상공인24, 보조금24, e나라도움, 지자체)에서 본인 명의로 진행해야 합니다.',
    '진단 결과의 "요건 충족"은 입력한 조건과 공개된 대표 요건을 비교한 참고 결과이며 선정·대출 승인을 보장하지 않습니다. 부채비율·신용점수·세금 체납 등 미입력 조건은 심사에서 별도 확인됩니다.',
    '모든 입력·저장은 이 브라우저의 localStorage에만 남고 외부 서버로 전송하지 않습니다. 외부 CDN·폰트·이미지·API 요청은 0건입니다.'
  ];

  /* ---------- 고객 응대·문자 템플릿 ---------- */
  DATA.messageTemplates = [
    { id: 'reserve', title: '예약 확인 문자', icon: 'chat', body: '{가게명}입니다 😊\n{날짜} {시간} {인원}명 예약 확인되었습니다.\n방문 시 성함 말씀해 주세요. 주차는 {주차안내}.\n필요하신 점 있으면 이 번호로 편하게 연락 주세요. 감사합니다!' },
    { id: 'group', title: '단체 문의 응대', icon: 'chat', body: '안녕하세요, {가게명}입니다.\n{인원}명 단체 이용 가능 여부 안내드립니다.\n· 날짜/시간: {날짜} {시간}\n· 인원: {인원}명\n· 코스/메뉴: {메뉴}\n· 예약금: {예약금}\n가능 여부는 확인 후 30분 내로 다시 연락드리겠습니다. 감사합니다.' },
    { id: 'wait', title: '대기·재고 안내', icon: 'chat', body: '{고객명}님, 기다려 주셔서 감사합니다.\n현재 {품목} 준비에 약 {분}분 정도 걸릴 예정입니다.\n준비되는 대로 바로 말씀드릴게요. 불편을 드려 죄송합니다 🙏' },
    { id: 'review', title: '리뷰 답글', icon: 'star', body: '소중한 리뷰 감사합니다, {고객명}님.\n{칭찬내용} 말씀해 주신 부분은 더욱 잘 챙기겠습니다.\n{개선내용} 부분은 바로 점검해 개선하겠습니다.\n다음에 방문하실 때 더 좋은 모습으로 보답하겠습니다. {가게명} 드림' },
    { id: 'refund', title: '환불·변경 안내', icon: 'shield', body: '{고객명}님, 문의 주셔서 감사합니다.\n{변경내용} 건은 아래 기준으로 처리해 드립니다.\n· 신청 내용: {변경내용}\n· 처리 예정: {처리일}\n추가로 궁금한 점이 있으면 언제든 연락 주세요.' },
    { id: 'thanks', title: '재방문 감사 문자', icon: 'gift', body: '{고객명}님, 지난번 {가게명} 방문 감사합니다.\n다음 방문 시 {혜택} 혜택을 준비해 두었어요.\n유효기간: {기한}\n편한 시간에 들러 주세요. 늘 감사합니다!' },
    { id: 'delay', title: '배달 지연 사과', icon: 'chat', body: '{고객명}님, 주문해 주셔서 감사합니다.\n주문량이 몰려 {주문내용} 준비가 약 {분}분 지연될 예정입니다.\n최대한 빠르게 준비해 전달드리겠습니다. 기다려 주셔서 감사합니다 🙏' }
  ];

  /* ---------- 정산·증빙 D-Day 기본 체크리스트 (마감일 기준 오프셋 일) ---------- */
  DATA.settlementChecks = [
    { id: 'plan', label: '사업비 집행계획·항목 확정', offset: -21 },
    { id: 'contract', label: '공급계약·견적 3건 비교 정리', offset: -17 },
    { id: 'invoice', label: '세금계산서·이체내역 증빙 모으기', offset: -10 },
    { id: 'report-draft', label: '결과보고서 초안 작성', offset: -7 },
    { id: 'report', label: '결과보고서·증빙 제출 (e나라도움)', offset: 0 },
    { id: 'tax', label: '부가세·원천세 신고 확인', offset: 3 }
  ];

  window.BIZ1ST_DATA = DATA;
})();
