/* =====================================================================
   창업자금 나침반 2027 (Startup Grant Compass) v1.0 — 데이터
   · 2026-12-24 공개 자료(중기부 2027 창업지원사업 통합공고 제2026-693호 등) 스냅샷
   · 모든 수치는 자체 제작 텍스트 데이터(외부 요청 0건). 최종 요건은 공식 공고문 확인.
   ===================================================================== */
window.SG = {
  meta: {
    name: '창업자금 나침반 2027',
    en: 'Startup Grant Compass',
    version: 'v1.0',
    asOf: '2026-12-24',
    headlineBudget: '4조 6,943억 원',
    tagline: '2027 창업지원사업 통합공고를 내 조건에 맞춰 매칭·진단·계산·사업계획서 초안까지'
  },

  /* ---------- KPI ---------- */
  kpis: [
    { id: 'total', label: '2027 전체 창업지원 예산', value: '4조 6,943억', sub: '2026년 3조 4,645억 대비 +1조 2,298억(+35.5%) · 역대 최대', tone: 'emerald', icon: 'coin' },
    { id: 'new', label: '신규 모집 예산', value: '3조 7,544억', sub: '전체의 80% · 503개 사업 511건 세부 모집공고 (계속과제·인프라 제외)', tone: 'blue', icon: 'target' },
    { id: 'modoo', label: '모두의 창업', value: '4,411억', sub: '신규 모집 4,221억 · 연 2회 2만 명 · 활동자금 500만·사업화 평균 3,000만', tone: 'gold', icon: 'spark' },
    { id: 'orgs', label: '참여 기관 · 사업', value: '112개 기관 · 521개', sub: '16개 중앙부처 + 96개 지방정부(광역 16·기초 80) · 8대 분류 도입', tone: 'violet', icon: 'building' },
    { id: 'type', label: '지원 유형별 (전체)', value: '융자·보증 1조 8,255억', sub: '사업화 1조 5,292억(+87.6%) · 기술개발 8,929억 · 3개 유형이 90.5%', tone: 'teal', icon: 'chart' }
  ],

  /* ---------- 필터 ---------- */
  filterOptions: {
    stage: ['전체', '예비', '초기', '도약', '재도전', '소상공인', '융자·R&D'],
    industry: ['전체', '딥테크·ICT', '제조·제품', '관광·콘텐츠', '사회적경제', '농식품·환경', '지식재산', '소상공인·지역'],
    region: ['전체', '전국', '수도권', '비수도권', '지역 한정'],
    cash: ['전체', '0원', '1,000만 이하', '3,000만 이하', '5,000만 이상'],
    tax: ['없음', '있음']
  },

  /* ---------- 2027 창업지원사업 (통합공고 기반) ---------- */
  programs: [
    {
      id: 'modoo', name: '모두의 창업 프로젝트', short: '모두의 창업', agency: '중소벤처기업부',
      filters: ['예비', '초기'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '4,411억 원 (신규 모집 4,221억 원)', budgetEok: 4411,
      support: '라운드별 창업활동자금 500만 원 · 사업화자금 평균 3,000만 원 수준', supportMaxMan: 3000,
      selfBurden: '공고 확인 필요 (활동자금·사업화자금 구조 — 자부담 비율 공고 전)', selfMin: 0,
      regionScope: '전국', regionNote: '전국 (온라인 신청 · 지역 예선)',
      ageMax: null, bizAgeMax: 7, bizAgeMin: null,
      month: [2, 3], estDate: '2027-02-15', dateLabel: '2027.02~03 예정', dateStatus: '예정',
      officialName: '모두의 창업 플랫폼', officialUrl: 'https://www.modoo.or.kr',
      summary: '아이디어만 있으면 누구나 도전하는 오디션형 창업지원. 2027년 연 2회·2만 명 규모로 확대되고, 라운드를 올라가며 활동자금과 사업화자금을 단계적으로 지원합니다.',
      eligibility: [
        '예비창업자 또는 다른 업종으로 창업하려는 기창업자 (2026년 2차 공고 기준 업력 7년 이내)',
        '2027년 세부 자격·제외 기준은 2~3월 참여자 모집공고에서 확정',
        '예비창업패키지가 2027년 목록에서 사라져 그 몫이 모두의 창업으로 통합'
      ],
      supportDetail: [
        '1라운드: 창업활동자금 500만 원 + 책임멘토링 (2026년 200만 원 → 상향)',
        '2라운드: 사업화자금(평균 3,000만 원 수준) + GPU·기술 멘토링',
        '3라운드: 상금·후속 사업화 연계 (회차별 규모 1만 → 1,000 → 200명 계획)',
        '2026년 실제 경쟁: 1차 62,944명·2차 92,838명 지원 → 1라운드 5,000명·10,000명 선정'
      ],
      cautions: [
        '뽑히면 바로 3,000만 원이 나오는 구조가 아닙니다 — 라운드별 지급 조건 확인',
        '2026년 2기에서는 공고일 기준 사업자가 이미 있으면 예비창업자로 인정하지 않는 사례가 있었습니다',
        '활동자금 500만·사업화 3,000만은 2026-12-09 정부 발표 계획 기준 — 모집공고에서 확정'
      ],
      sourceIds: ['s1', 's2', 's3', 's5', 's6', 's8', 's9']
    },
    {
      id: 'early-pkg', name: '초기창업패키지', short: '초기창업패키지', agency: '중소벤처기업부 · 창업진흥원',
      filters: ['초기'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '사회적경제'],
      budget: '469.2억 원', budgetEok: 469.2,
      support: '일반형 최대 1억 원(2026년 평균 5,000만 원) · 마일스톤형 최대 1.5억 원', supportMaxMan: 10000,
      selfBurden: '총사업비의 10~30% (2026년 기준: 특별지원 10%·우대 20%·일반 25%·지방우대 비해당 30%, 현금 10% 이상)', selfMin: 10,
      regionScope: '전국', regionNote: '전국 — 본점 소재지에 따라 자부담 비율 차등',
      ageMax: null, bizAgeMax: 3, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '창업 3년 이내 초기창업기업의 시장 안착을 위한 사업화 자금과 창업프로그램. 2027년 21개 주관기관·520개사 내외 계획(안).',
      eligibility: [
        '창업 3년 이내 창업기업 (업력은 모집공고일 기준 · 개인은 사업자등록증 개업일, 법인은 설립일)',
        '일반형(일반·여성·사회연대경제 중 택1)과 마일스톤형 중 1개 유형만 수행',
        '2027 계획(안): 일반 320개사 + 여성 40 + 사회연대경제 40 + 마일스톤 120 = 520개사'
      ],
      supportDetail: [
        '일반형: 최대 1억 원 (2026년 평균 5,000만 원 — 선정평가 결과에 따라 차등)',
        '마일스톤형: 최대 1.5억 원 (성장·투자 가능성이 높은 유망 초기기업 후속지원)',
        '협약기간: 기본 2년 + 연장 최대 2년 (2027 주관기관 모집공고 기준)',
        '시제품 제작, 마케팅, 지식재산권 출원·등록 등 사업화 비용 + 주관기관 창업프로그램'
      ],
      cautions: [
        '2027년 예산 469억 원 — 2026년 559억 원에서 약 16% 감소',
        '2026년은 1월 23일 공고 ~ 2월 13일 마감(약 21일) — 공고 후 쓰기엔 빠듯, 미리 사업계획서 준비',
        '초기창업패키지와 창업도약패키지는 모두 신청 가능하나 각 사업 1개 유형만 수행'
      ],
      sourceIds: ['s1', 's2', 's3', 's5', 's6', 's10', 's11', 's12', 's14']
    },
    {
      id: 'leap-pkg', name: '창업도약패키지', short: '창업도약패키지', agency: '중소벤처기업부 · 창업진흥원',
      filters: ['도약'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '사회적경제'],
      budget: '585억 원', budgetEok: 585,
      support: '일반형 최대 2억 원 · 스케일업형 최대 3.5억 원', supportMaxMan: 20000,
      selfBurden: '총사업비의 10~30% (2026년 기준 · 2027 비율은 공고 확인)', selfMin: 10,
      regionScope: '전국', regionNote: '일반형 5개 권역 · 전문형·스케일업형 전국',
      ageMax: null, bizAgeMax: 7, bizAgeMin: 3,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '창업 3년 초과 7년 이내 도약기 창업기업의 성장을 위한 사업화 자금·글로벌 진출·투자유치 지원. 2027년 스케일업형 신설.',
      eligibility: [
        '창업 3년 초과 7년 이내 창업기업 (2026년 공고는 신산업 분야 10년 이내까지 인정)',
        '일반형(기본형·전문형)과 스케일업형 중 1개 유형만 수행',
        '2027 계획(안): 일반형 305개사 + 스케일업형 35개사 = 340개사'
      ],
      supportDetail: [
        '일반형: 최대 2억 원 — 5개 권역 주관기관 12곳 내외',
        '스케일업형: 최대 3.5억 원 — 매출·투자유치·기업가치 성장성 높은 기업 집중 지원 (신설)',
        '협약기간: 기본 2년 + 연장 최대 2년',
        '2026년 패스트트랙: 초기창업패키지·재도전성공패키지·창업중심대학 참여기업은 업력 3년 이내라도 신청 가능했음 (2027 여부 공고 확인)'
      ],
      cautions: [
        '2027년 예산 585억 원 — 2026년 728억 원에서 약 19% 감소',
        '딥테크 특화형·투자연계형의 2027년 운영 여부는 부처 발표 전',
        '2026년도 1월 23일 공고 ~ 2월 13일 마감 — 일정 짧음'
      ],
      sourceIds: ['s1', 's2', 's3', 's5', 's6', 's10', 's11', 's15']
    },
    {
      id: 'retry-pkg', name: '재도전성공패키지', short: '재도전성공패키지', agency: '중소벤처기업부 · 창업진흥원',
      filters: ['재도전'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '469억 원', budgetEok: 469,
      support: '사업화 자금 최대 1억 원 수준 (2027 한도는 모집공고에서 확정)', supportMaxMan: 10000,
      selfBurden: '공고 확인 필요 (창업패키지 유형과 유사한 지역별 차등 가능)', selfMin: 10,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: 7, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '폐업 후 다시 창업한 대표자를 위한 사업화 지원. 2027년 재도전 예산이 1,398억 원으로 대폭 확대됐습니다.',
      eligibility: [
        '폐업 후 재창업한 대표자 (재창업 7년 이내 — 2026년 공고 기준, 2027 자격은 공고 확인)',
        '재창업 기업의 사업화·성장 지원',
        '2026년 공고 기준 사업계획서·증빙 제출 필수'
      ],
      supportDetail: [
        '사업화 자금(최대 1억 원 수준) + 재창업 특화 프로그램',
        '2027년 재도전 3개 사업 합산 예산 1,398억 원: 재도전성공패키지 469억 + 재도전성공학교 595억 + 재도전응원프로젝트 334억',
        '재창업 융자 1,200억 원도 별도 (갚아야 하는 돈)'
      ],
      cautions: [
        '폐업 이력·재창업 일자가 공고 기준일로 계산되므로 먼저 확인',
        '2026년 예산 150억 원 → 2027년 대폭 확대 — 경쟁률·자격 변화 가능성',
        '지원 한도는 2026년 수준 참고치 — 2027 모집공고에서 반드시 확인'
      ],
      sourceIds: ['s1', 's2', 's3', 's5', 's6', 's10']
    },
    {
      id: 'dips', name: '초격차 스타트업 프로젝트 (DIPS)', short: '초격차 스타트업', agency: '중소벤처기업부',
      filters: ['도약', '융자·R&D'], ind: ['딥테크·ICT', '제조·제품'],
      budget: '1,563.2억 원', budgetEok: 1563.2,
      support: 'R&D·사업화 패키지 (2027 세부 유형·한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: 10, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '딥테크·초격차 분야 창업기업의 성장을 위한 R&D·사업화 패키지. 업력 10년 이내 기업이 대상입니다.',
      eligibility: [
        '창업기업 (업력 10년 이내 — 통합공고 기준)',
        '딥테크 등 초격차 분야 기술창업기업',
        '2027 세부 분야·유형은 모집공고 확인'
      ],
      supportDetail: [
        '초격차 스타트업 프로젝트 1,563.2억 원(신규 모집 기준)',
        'TIPS R&D 6,699억 원, 글로벌 기업 협업 600억 원 등 딥테크 성장 지원과 연계'
      ],
      cautions: ['2027년 공고 시기는 1월 예정 — 유형별 한도·자격은 공고문 확인', '별도 R&D 과제(TIPS 등)와 중복 신청 제한 확인'],
      sourceIds: ['s1', 's2', 's3', 's5', 's6']
    },
    {
      id: 'startup-city', name: '창업도시 조성 프로젝트', short: '창업도시 조성', agency: '중소벤처기업부',
      filters: ['도약'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '1,700억 원', budgetEok: 1700,
      support: '지역 소재 기업 최대 3.5억 원 · 지역 이전 기업 최대 5억 원 (2026-12-10 발표)', supportMaxMan: 35000,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '지역 한정', regionNote: '창업도시 4곳 → 10곳 확대 (2027)',
      ageMax: null, bizAgeMax: 7, bizAgeMin: null,
      month: [2], estDate: '2027-02-15', dateLabel: '2027.02 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '창업도시에 있거나 이전하려는 창업기업의 지역 사업화를 지원. 2026년 「지역창업패키지」에서 이름이 바뀌었습니다.',
      eligibility: [
        '창업 7년 이내 창업기업 (통합공고 기준)',
        '창업도시 소재 기업 또는 창업도시로 이전하려는 기업',
        '2027년 창업도시 10곳 — 지역별 요건은 모집공고 확인'
      ],
      supportDetail: [
        '지역 소재 기업 최대 3.5억 원 / 지역 이전 기업 최대 5억 원 (2026-12-10 국가창업시대 플러스 추진전략)',
        '2026년 사업명은 지역창업패키지 — 2027년 창업도시 조성 프로젝트로 개편'
      ],
      cautions: ['이전 기업은 이전 시점·주소 요건이 까다로울 수 있음', '지역별 창업도시 선정 현황은 공고 확인'],
      sourceIds: ['s1', 's2', 's3', 's5', 's6']
    },
    {
      id: 'center-uni', name: '창업중심대학', short: '창업중심대학', agency: '중소벤처기업부',
      filters: ['예비', '초기'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠'],
      budget: '1,082억 원', budgetEok: 1082,
      support: '평균 5,000만~최대 1억 원 수준 (2026년 공고 기준) · 대학별 프로그램', supportMaxMan: 10000,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국 대학 주관 (지역기반·대학발 유형)',
      ageMax: null, bizAgeMax: 3, bizAgeMin: null,
      month: [2], estDate: '2027-02-15', dateLabel: '2027.02 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '대학을 중심으로 지역 창업 거점을 육성하는 사업. 예비·초기 창업자를 대학별 보육 프로그램과 사업화 자금으로 지원합니다.',
      eligibility: ['예비창업자 또는 창업 3년 이내 초기창업기업', '주관 대학별 모집 분야·자격 확인'],
      supportDetail: ['2027년 예산 1,082억 원', '2026년 유형: 지역기반형·대학발형 — 2027 유형은 공고 확인'],
      cautions: ['대학별 모집 공고가 따로 나므로 관심 대학 공고를 함께 확인', '2027년 2월 예정'],
      sourceIds: ['s1', 's2', 's5', 's6']
    },
    {
      id: 'open-innov', name: '민관협력 오픈이노베이션', short: '민관협력 오픈이노베이션', agency: '중소벤처기업부',
      filters: ['도약'], ind: ['딥테크·ICT', '제조·제품'],
      budget: '543억 원', budgetEok: 543,
      support: '대기업·중견기업 협업 실증·사업화 (세부 한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: 7, bizAgeMin: null,
      month: [2], estDate: '2027-02-15', dateLabel: '2027.02 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '창업기업과 대기업·중견기업을 잇는 개방형 혁신(오픈이노베이션) 사업. 2027년 예산이 두 배 넘게 늘었습니다.',
      eligibility: ['창업 7년 이내 창업기업 (통합공고 기준)', '협업 과제별 분야·자격 확인'],
      supportDetail: ['2027년 543억 원 — 전년 대비 2배 이상 증가', '대기업·중견기업 협업 실증, 판로 연계 프로그램'],
      cautions: ['2027년 2월 예정 — 과제별 공고 확인', '창업도약패키지·글로벌 기업 협업과 중복 제한 확인'],
      sourceIds: ['s1', 's5', 's6']
    },
    {
      id: 'retry-school', name: '재도전성공학교 (신설)', short: '재도전성공학교', agency: '중소벤처기업부',
      filters: ['재도전'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '595억 원', budgetEok: 595,
      support: '실패 원인 분석·사업모델 재설계·시장 검증 프로그램 중심 (지원금 한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [4], estDate: '2027-04-15', dateLabel: '2027.04 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '2027년 신설. 창업 실패 원인을 분석하고 사업모델 재설계·시장 검증까지 지원하는 재도전 특화 프로그램입니다.',
      eligibility: ['창업 실패 후 재도전을 준비하는 사람', '2027년 신설 사업 — 세부 자격은 4월 공고 확인'],
      supportDetail: ['2027년 예산 595억 원 (신설)', '실패 원인 분석 → 사업모델 재설계 → 시장 검증'],
      cautions: ['신설 사업이라 2026년 선례가 없습니다 — 4월 공고문을 기준으로 준비', '재도전성공패키지(1월)와 중복 지원 여부 확인'],
      sourceIds: ['s1', 's2', 's3', 's5', 's6']
    },
    {
      id: 'retry-cheer', name: '재도전응원프로젝트 (신설)', short: '재도전응원프로젝트', agency: '중소벤처기업부',
      filters: ['재도전'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '334억 원', budgetEok: 334,
      support: '성장 가능성 높은 재창업기업 집중 지원 (한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [4], estDate: '2027-04-15', dateLabel: '2027.04 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '2027년 신설. 성장 가능성이 높은 재창업기업을 집중 지원하는 재도전 성장 트랙입니다.',
      eligibility: ['재창업기업 중 성장 가능성이 높은 기업', '세부 자격은 4월 공고 확인'],
      supportDetail: ['2027년 예산 334억 원 (신설)', '재도전성공학교·재도전성공패키지와 함께 재도전 3종 트랙'],
      cautions: ['신설 사업 — 4월 공고문 확인', '성장성 평가 기준(매출·투자·기술) 사전 점검 권장'],
      sourceIds: ['s1', 's2', 's3', 's5', 's6']
    },
    {
      id: 'restart-loan', name: '재창업 융자', short: '재창업 융자', agency: '중소벤처기업부',
      filters: ['재도전', '융자·R&D'], ind: ['제조·제품', '딥테크·ICT', '소상공인·지역'],
      budget: '1,200억 원', budgetEok: 1200,
      support: '융자 — 갚아야 하는 돈 (2026년보다 200억 원 확대)', supportMaxMan: 0,
      selfBurden: '해당 없음 (융자)', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '재창업기업을 위한 정책 융자. 지원금(무상)이 아니라 갚아야 하는 대출입니다.',
      eligibility: ['재창업기업 — 세부 자격·금리·한도는 공고 확인'],
      supportDetail: ['2027년 1,200억 원 (2026년 대비 +200억 원)', '융자이므로 상환 부담을 반드시 계산'],
      cautions: ['무상 지원금과 혼동 주의 — 원금·이자 상환', '재도전성공패키지 등 무상 사업과 함께 검토'],
      sourceIds: ['s1', 's2', 's3', 's5', 's6']
    },
    {
      id: 'startup-fund', name: '창업기업지원자금', short: '창업기업지원자금', agency: '중소벤처기업부',
      filters: ['융자·R&D'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '1조 6,898억 원', budgetEok: 16898,
      support: '융자 — 갚아야 하는 돈 (2026년보다 3,840억 원 증가)', supportMaxMan: 0,
      selfBurden: '해당 없음 (융자)', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: '2027-01-04', dateLabel: '2027.01.04 접수 시작', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '중기부 창업기업 대상 정책자금 융자. 2027년 1월 4일부터 접수를 시작합니다.',
      eligibility: ['창업기업 — 자금별 자격·한도·금리는 공고 확인'],
      supportDetail: ['2027년 1조 6,898억 원 (전년 대비 +3,840억 원)', '융자·보증 예산 1조 8,255억 원의 대부분'],
      cautions: ['무상 지원금이 아닌 대출 — 상환 계획 먼저 점검', '1월 4일 접수 시작 (브런치 2026-12-23 정리 기준) — 공식 공고 확인'],
      sourceIds: ['s1', 's2', 's5', 's6']
    },
    {
      id: 'youth-academy', name: '청년창업사관학교', short: '청년창업사관학교', agency: '중소벤처기업진흥공단',
      filters: ['초기'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠'],
      budget: '300억 원', budgetEok: 300,
      support: '사업화 자금·보육 프로그램 (2026년 기준 최대 1억 원 수준 — 2027 한도 공고 확인)', supportMaxMan: 10000,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국 (지역별 사관학교)',
      ageMax: 39, bizAgeMax: 3, bizAgeMin: null,
      month: [3], estDate: '2027-03-15', dateLabel: '2027.03 예정', dateStatus: '예정',
      officialName: '중소벤처기업진흥공단', officialUrl: 'https://www.kosmes.or.kr',
      summary: '만 39세 이하 창업 3년 이내 대표를 위한 보육·사업화 지원. 2027년 예산이 크게 줄어 지원 규모 확인이 필요합니다.',
      eligibility: ['만 39세 이하 대표', '창업 3년 이내 창업기업', '2027년 세부 자격·지원 규모는 3월 공고 확인'],
      supportDetail: ['2027년 예산 300억 원 (2026년 1,025억 원 → 대폭 감소)', '사업화 자금 + 사관학교 보육·멘토링'],
      cautions: ['예산이 1,025억 원에서 300억 원으로 줄어 경쟁이 치열할 수 있음', '청년 기준(39세 이하)과 업력 기준일은 공고 확인'],
      sourceIds: ['s1', 's5', 's6']
    },
    {
      id: 'pre-tips', name: '비수도권 프리팁스 (Pre-TIPS)', short: '비수도권 프리팁스', agency: '중소벤처기업부',
      filters: ['초기'], ind: ['딥테크·ICT', '제조·제품'],
      budget: '65억 원', budgetEok: 65,
      support: 'R&D·사업화 사전 지원 (세부 한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '비수도권', regionNote: '비수도권 창업기업만 대상',
      ageMax: null, bizAgeMax: 7, bizAgeMin: null,
      month: [3], estDate: '2027-03-15', dateLabel: '2027.03 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '비수도권 창업기업을 위한 TIPS 진입 전 단계(Pre-TIPS) R&D·사업화 지원 사업입니다.',
      eligibility: ['비수도권 소재 창업기업', '2027년 세부 업력·분야 자격은 공고 확인'],
      supportDetail: ['2027년 65억 원', 'TIPS(팁스) 본 과정 진입을 준비하는 사전 지원'],
      cautions: ['비수도권 요건 — 본점·사업장 소재지 기준 확인', '2027년 3월 예정'],
      sourceIds: ['s1', 's5', 's6']
    },
    {
      id: 'social-enterprise', name: '사회적기업 창업지원', short: '사회적기업 창업지원', agency: '고용노동부 (2027 신규 참여)',
      filters: ['예비', '초기'], ind: ['사회적경제'],
      budget: '240억 원', budgetEok: 240,
      support: '사회적기업 창업·성장 지원 (세부 한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1, 2], estDate: '2027-01-15', dateLabel: '2027.01~02 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '고용노동부가 2027년 통합공고에 새로 참여한 사회적기업 창업지원 사업(240억 원).',
      eligibility: ['사회적기업 또는 사회적기업 창업을 준비하는 팀·기업', '세부 자격은 1~2월 공고 확인'],
      supportDetail: ['2027년 240억 원', '고용노동부 사회적기업 지원 트랙 (2027 신규 참여)'],
      cautions: ['사회적기업 인증 요건(사회적 목적·민주적 의사결정 등) 사전 확인', '2027년 신규 참여 부처 사업 — 공고 일정 확인'],
      sourceIds: ['s1', 's2', 's3', 's5', 's6']
    },
    {
      id: 'tourism-venture', name: '관광벤처사업 공모전', short: '관광벤처 공모전', agency: '문화체육관광부',
      filters: ['예비', '초기'], ind: ['관광·콘텐츠', '소상공인·지역'],
      budget: '82억 원 (출처별 57억~82억 표기 차이)', budgetEok: 82,
      support: '관광 벤처·예비창업 사업화·멘토링 (한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [2], estDate: '2027-02-15', dateLabel: '2027.02 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '관광 분야 예비·초기 창업기업을 발굴하는 공모전형 지원사업입니다.',
      eligibility: ['관광 분야 예비창업자·창업기업', '세부 자격은 2월 공고 확인'],
      supportDetail: ['2027년 예산 82억 원(브런치) / 57억 원(기업지원 콕) — 출처별 표기가 달라 공고 확인 필요', '관광벤처 발굴·사업화·멘토링'],
      cautions: ['출처별 금액 차이(57억~82억) — 공식 공고로 확인', '관광 분야 아이템·지역 연계성 평가 가능'],
      sourceIds: ['s5', 's6']
    },
    {
      id: 'sports-startup', name: '스포츠산업 창업지원', short: '스포츠산업 창업지원', agency: '문화체육관광부',
      filters: ['예비', '초기'], ind: ['관광·콘텐츠', '제조·제품'],
      budget: '67.57억 원', budgetEok: 67.57,
      support: '스포츠산업 창업·사업화 지원 (한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [2], estDate: '2027-02-15', dateLabel: '2027.02 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '스포츠산업 분야 창업기업·예비창업자의 사업화를 지원하는 문체부 사업입니다.',
      eligibility: ['스포츠산업 분야 창업기업·예비창업자', '세부 자격은 2월 공고 확인'],
      supportDetail: ['2027년 67.57억 원', '스포츠산업 창업·사업화·판로 지원'],
      cautions: ['스포츠산업 분류(업종 코드) 확인', '2027년 2월 예정'],
      sourceIds: ['s5']
    },
    {
      id: 'ip-package', name: 'IP전략패키지', short: 'IP전략패키지', agency: '지식재산처',
      filters: ['초기', '도약'], ind: ['지식재산', '딥테크·ICT', '제조·제품'],
      budget: '140.8억 원', budgetEok: 140.8,
      support: '지식재산 전략 수립·출원·보호 패키지 (한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1, 2], estDate: '2027-01-15', dateLabel: '2027.01~02 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '지식재산처의 IP 전략 수립·출원·보호를 패키지로 지원하는 사업입니다.',
      eligibility: ['IP 전략이 필요한 창업기업·중소기업', '세부 자격은 1~2월 공고 확인'],
      supportDetail: ['2027년 140.8억 원', 'IP 전략 컨설팅·출원·등록·보호 연계'],
      cautions: ['초기창업패키지의 지식재산권 비용과 중복 지원 여부 확인', '특허 대행 성공보수는 창업패키지 사업비로 집행 불가'],
      sourceIds: ['s5', 's13']
    },
    {
      id: 'youth-ip', name: '청년 IP바우처', short: '청년 IP바우처', agency: '지식재산처',
      filters: ['예비', '초기'], ind: ['지식재산', '딥테크·ICT'],
      budget: '32억 원', budgetEok: 32,
      support: '청년 IP 출원·컨설팅 바우처 (한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: 39, bizAgeMax: null, bizAgeMin: null,
      month: [1, 2], estDate: '2027-01-15', dateLabel: '2027.01~02 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '청년 창업자·예비창업자의 지식재산 출원·컨설팅 비용을 바우처로 지원합니다.',
      eligibility: ['청년(만 39세 이하 추정 — 공고 확인)', 'IP 출원·컨설팅이 필요한 예비·초기 창업자'],
      supportDetail: ['2027년 32억 원', 'IP 바우처(출원·컨설팅 비용)'],
      cautions: ['연령 기준은 공고 확인', '2027년 1~2월 예정'],
      sourceIds: ['s5']
    },
    {
      id: 'future-env', name: '미래환경기업 육성지원', short: '미래환경기업 육성', agency: '환경부',
      filters: ['예비', '초기'], ind: ['농식품·환경', '딥테크·ICT'],
      budget: '165억 원', budgetEok: 165,
      support: '환경 분야 창업·사업화 지원 (씨앗 유형은 예비창업자도 대상)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '환경·녹색 분야 창업기업 육성 사업. 씨앗 유형은 예비창업자도 신청할 수 있습니다.',
      eligibility: ['환경 분야 창업기업·예비창업자(씨앗 유형)', '세부 유형·자격은 1월 공고 확인'],
      supportDetail: ['2027년 165억 원', '예비창업자도 씨앗 유형으로 신청 가능'],
      cautions: ['환경 분야 해당 여부(기술·업종) 확인', '2027년 1월 예정'],
      sourceIds: ['s5']
    },
    {
      id: 'agri-venture', name: '농식품 벤처육성지원', short: '농식품 벤처육성', agency: '농림축산식품부',
      filters: ['예비', '초기'], ind: ['농식품·환경', '제조·제품'],
      budget: '114억 원', budgetEok: 114,
      support: '농식품 분야 창업·사업화 지원', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '농식품 분야 벤처·창업기업을 발굴·육성하는 지원사업입니다.',
      eligibility: ['농식품 분야 예비창업자·창업기업', '세부 자격은 1월 공고 확인'],
      supportDetail: ['2027년 114억 원', '농식품 벤처 육성·사업화'],
      cautions: ['농식품 분야 요건 확인', '2027년 1월 예정'],
      sourceIds: ['s5']
    },
    {
      id: 'art-startup', name: '예술기업 지원', short: '예술기업 지원', agency: '문화체육관광부',
      filters: ['예비', '초기'], ind: ['관광·콘텐츠'],
      budget: '65.19억 원', budgetEok: 65.19,
      support: '예술 분야 창업·사업화 지원', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '예술 분야 창업기업·예술기업의 사업화를 지원하는 문체부 사업입니다.',
      eligibility: ['예술 분야 창업기업·예술기업', '세부 자격은 1월 공고 확인'],
      supportDetail: ['2027년 65.19억 원', '예술기업 사업화·판로 지원'],
      cautions: ['분야·업종 요건 확인', '2027년 1월 예정'],
      sourceIds: ['s5']
    },
    {
      id: 'one-stop', name: '스타트업 원스톱 지원 서비스 (법률·노무·세무 상담)', short: '스타트업 원스톱', agency: '중소벤처기업부',
      filters: ['예비', '초기', '도약'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '70억 원', budgetEok: 70,
      support: '법률·노무·세무 상담 중심 (현금 지원 아닌 서비스)', supportMaxMan: 0,
      selfBurden: '해당 없음 (상담·컨설팅)', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '스타트업이 겪는 법률·노무·세무 문제를 상담으로 지원하는 원스톱 서비스입니다.',
      eligibility: ['예비창업자·창업기업', '세부 자격은 1월 공고 확인'],
      supportDetail: ['2027년 70억 원', '법률·노무·세무 상담 — 사업비 현금이 아닌 서비스'],
      cautions: ['현금성 지원금이 아니라 상담 서비스', '2027년 1월 예정'],
      sourceIds: ['s5']
    },
    {
      id: 'global-accel', name: '글로벌 액셀러레이팅', short: '글로벌 액셀러레이팅', agency: '중소벤처기업부',
      filters: ['도약'], ind: ['딥테크·ICT', '제조·제품', '관광·콘텐츠'],
      budget: '144억 원', budgetEok: 144,
      support: '해외 진출 가속화 프로그램 (한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: 7, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '창업 7년 이내 기업의 해외 진출을 돕는 글로벌 액셀러레이팅 사업입니다.',
      eligibility: ['창업 7년 이내 창업기업', '세부 자격은 1월 공고 확인'],
      supportDetail: ['2027년 144억 원', '해외 진출·현지 네트워킹·IR 프로그램'],
      cautions: ['글로벌 팁스·글로벌 기업 협업과 중복 제한 확인', '2027년 1월 예정'],
      sourceIds: ['s5']
    },
    {
      id: 'global-tips', name: '글로벌 팁스 (Global TIPS)', short: '글로벌 팁스', agency: '중소벤처기업부',
      filters: ['도약', '융자·R&D'], ind: ['딥테크·ICT', '제조·제품'],
      budget: '178억 원', budgetEok: 178,
      support: '해외투자 유치 기업 대상 R&D·사업화 (한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: '2027-01-18', dateLabel: '2027.01 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '해외 투자 유치 경험이 있는 기업 등 글로벌 성장 기업을 위한 TIPS 트랙입니다.',
      eligibility: ['해외투자 유치 기업 등 (세부 자격 공고 확인)', '2027년 세부 기준 공고 확인'],
      supportDetail: ['2027년 178억 원', '글로벌 성장·해외 투자 연계 R&D'],
      cautions: ['해외 투자 유치 실적 등 자격 요건 확인', '2027년 1월 예정'],
      sourceIds: ['s5']
    },
    {
      id: 'tips-rnd', name: '팁스 (TIPS) R&D', short: 'TIPS R&D', agency: '중소벤처기업부',
      filters: ['초기', '도약', '융자·R&D'], ind: ['딥테크·ICT', '제조·제품'],
      budget: '6,699억 원', budgetEok: 6699,
      support: 'R&D 최대 5억 원 수준 + 사업화·투자 연계 (2027 한도 공고 확인)', supportMaxMan: 0,
      selfBurden: '공고 확인 필요 (R&D 사업비 매칭)', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: null, dateLabel: '연중 수시 (운영사 연계 상시)', dateStatus: '확인 필요',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '민간 운영사가 발굴한 딥테크 창업기업에 R&D와 사업화·투자를 연계하는 대표 기술창업 트랙입니다.',
      eligibility: ['민간 운영사 추천·연계 기업', '세부 자격·일정은 TIPS 운영사·공고 확인'],
      supportDetail: ['2027년 6,699억 원', 'R&D + 사업화 + 투자 연계'],
      cautions: ['운영사 추천이 핵심 — 상시 연계 구조', 'R&D·사업화 자금 매칭 비율 확인'],
      sourceIds: ['s1', 's2', 's3']
    },
    {
      id: 'global-collab', name: '글로벌 기업 협업', short: '글로벌 기업 협업', agency: '중소벤처기업부',
      filters: ['도약'], ind: ['딥테크·ICT', '제조·제품'],
      budget: '600억 원', budgetEok: 600,
      support: '글로벌 기업과의 협업·해외 진출 지원', supportMaxMan: 0,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [2], estDate: '2027-02-15', dateLabel: '2027.02 예정', dateStatus: '예정',
      officialName: 'K-Startup', officialUrl: 'https://www.k-startup.go.kr',
      summary: '글로벌 기업과 국내 창업기업의 협업을 통해 해외 진출을 지원하는 사업입니다.',
      eligibility: ['글로벌 협업 과제에 맞는 창업기업', '세부 자격은 2월 공고 확인'],
      supportDetail: ['2027년 600억 원', '글로벌 기업 협업·실증·해외 진출'],
      cautions: ['과제별 분야·요건 확인', '2027년 2월 예정'],
      sourceIds: ['s1', 's2', 's3', 's5']
    },
    {
      id: 'women-bi', name: '여성창업보육센터', short: '여성창업보육센터', agency: '중소벤처기업부 · 여성경제인협회 등',
      filters: ['예비', '초기'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '수시·상시 모집(예산 공고 확인)', budgetEok: 0,
      support: '보육 공간·멘토링·교육 중심 (현금 지원은 공고 확인)', supportMaxMan: 0,
      selfBurden: '해당 없음', selfMin: 0,
      regionScope: '전국', regionNote: '전국 (센터별 모집)',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [], estDate: null, dateLabel: '수시·상시 모집', dateStatus: '상시',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '여성 예비·초기 창업자를 위한 보육 공간·멘토링·교육 프로그램입니다. 수시·상시 모집합니다.',
      eligibility: ['여성 예비창업자·초기 창업기업', '센터별 모집 일정·자격 확인'],
      supportDetail: ['보육 공간, 멘토링, 교육, 네트워킹 중심', '센터별 수시 모집'],
      cautions: ['현금 사업비가 아닌 보육 중심일 수 있음', '센터별 공고 확인'],
      sourceIds: ['s5']
    },
    {
      id: 'guarantee', name: '기술보증기금 창업보증 · 신용보증기금 창업기업 보증', short: '창업보증', agency: '기술보증기금 · 신용보증기금',
      filters: ['융자·R&D'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠', '소상공인·지역'],
      budget: '수시·상시 (보증 — 대출 보증)', budgetEok: 0,
      support: '보증서 발급 — 은행 대출을 받을 수 있게 하는 보증 (갚아야 함)', supportMaxMan: 0,
      selfBurden: '해당 없음 (보증)', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [], estDate: null, dateLabel: '수시·상시', dateStatus: '상시',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '기술보증기금·신용보증기금의 창업기업 보증 상품. 수시·상시 이용할 수 있으며 대출 상환 의무가 있습니다.',
      eligibility: ['창업기업 — 기보·신보 보증 심사 기준', '상시 신청'],
      supportDetail: ['창업보증·창업기업 보증 — 대출에 대한 보증', '보증료·금리·한도는 상품별 확인'],
      cautions: ['무상 지원금이 아닌 보증(대출) — 상환 부담 확인', '기보·신보 심사 기준 사전 상담 권장'],
      sourceIds: ['s5']
    },
    {
      id: 'local-gov', name: '지방정부 창업지원사업 (96개 지자체)', short: '지자체 창업지원', agency: '96개 지방정부 (광역 16 · 기초 80)',
      filters: ['예비', '초기', '도약', '소상공인'], ind: ['소상공인·지역', '관광·콘텐츠', '제조·제품'],
      budget: '1,820억 원 · 411개 사업', budgetEok: 1820,
      support: '지역별 상이 — 임차료·활동비·보육 공간·설비 등 (예: 무안군 청년 임대료 월 30만 원×10개월, 군산시 월 100만 원×24개월)', supportMaxMan: 0,
      selfBurden: '사업별 상이', selfMin: 0,
      regionScope: '지역 한정', regionNote: '지역·시군구별 상이 (411개 사업 중 186개가 2~3월 첫 공고)',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1, 2, 3], estDate: '2027-02-15', dateLabel: '2027.02~03 집중 (사업별 상이)', dateStatus: '예정',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '96개 지방정부가 411개 사업·1,820억 원 규모로 추진. 뉴스에 잘 안 나오지만 첫해 버팀목이 되는 임차료·활동비·공간 지원이 많습니다.',
      eligibility: ['지역별·사업별 상이 — 해당 시·군·구 주소·연령·업력 요건 확인', '청년 나이 기준이 지자체별로 39·45·49세까지 다름'],
      supportDetail: [
        '2027년 지방정부 411개 사업 · 1,820억 원 (광역 16 + 기초 80)',
        '186개 사업이 2~3월 첫 공고',
        '예: 무안군 청년 임대료 월 30만 원×10개월, 군산시 39세 이하 월 100만 원×24개월, 춘천 청년 음식창업 공간',
        '서울창업허브 M+ 60억·창동 28억, 부산 창업기업 성장단계별 지원 36억'
      ],
      cautions: [
        '지역 이전·주소 요건이 사업마다 다름 — 신청 전 주소 요건부터 확인',
        '청년 기준이 39세를 넘는 지자체가 있음(45세 12개, 49세 9개 사업)',
        '기업마당에서 우리 동네 이름으로 꼭 한 번 더 검색'
      ],
      sourceIds: ['s1', 's2', 's3', 's5', 's6']
    },
    {
      id: 'smallbiz-fund', name: '소상공인 정책자금', short: '소상공인 정책자금', agency: '소상공인시장진흥공단',
      filters: ['소상공인', '융자·R&D'], ind: ['소상공인·지역'],
      budget: '4조 5,500억 원 규모 (융자 + 이차보전 대상, 국회 확정)', budgetEok: 45500,
      support: '융자 — 갚아야 하는 대출 (2027 정부안 융자 2조 2,500억 + 이차보전 대상 대출)', supportMaxMan: 0,
      selfBurden: '해당 없음 (융자)', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1], estDate: '2027-01-15', dateLabel: '2027.01 접수 예정 (자금별 순차)', dateStatus: '예정',
      officialName: '소상공인정책자금', officialUrl: 'https://ols.semas.or.kr',
      summary: '소상공인·자영업자를 위한 정책자금. 2027년 융자 규모가 확대됐고 일반경영안정자금은 이차보전 방식으로 전환 추진입니다.',
      eligibility: ['소상공인 — 자금별 업종·매출·신용 요건 확인', '소상공인24·소상공인정책자금 누리집에서 자금별 접수'],
      supportDetail: [
        '2027 정부안 융자: 성장촉진 7,000억·경영안정 1조 3,000억·위기대응 2,500억 = 2조 2,500억 원',
        '국회 심의에서 소상공인 융자 3,000억 원 늘어 융자+이차보전 대상 4조 5,500억 원 확정',
        '2026년 기준: 대리대출 1월 5일·직접대출 1월 12일 접수 시작 — 2027 일정은 공고 확인'
      ],
      cautions: ['융자(대출) — 상환 부담 반드시 계산', '자금별 금액은 정부안 기준 — 부처 확정액 공고 확인'],
      sourceIds: ['s5', 's6', 's16']
    },
    {
      id: 'smallbiz-support', name: '소상공인 지원사업 (2027 통합공고)', short: '소상공인 지원사업', agency: '소상공인시장진흥공단',
      filters: ['소상공인'], ind: ['소상공인·지역'],
      budget: '2027 통합공고 확인 전 (2026년 7개 분야 26개 사업 1조 3,410억 원)', budgetEok: 0,
      support: '사업별 상이 — 경영안정바우처·스마트상점·고용보험료 지원·재기지원 등', supportMaxMan: 0,
      selfBurden: '사업별 상이', selfMin: 0,
      regionScope: '전국', regionNote: '전국',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [1, 2], estDate: null, dateLabel: '2027 통합공고 확인 전', dateStatus: '확인 필요',
      officialName: '소상공인24', officialUrl: 'https://www.sbiz24.kr',
      summary: '소상공인 지원사업은 연말 통합공고 뒤 사업별로 연초부터 접수가 열립니다. 2027년 통합공고는 아직 확인 전입니다.',
      eligibility: ['소상공인 — 사업별 자격 확인', '소상공인24·희망리턴패키지 등 접수처 분리'],
      supportDetail: ['2026년: 지원사업 7개 분야 26개 사업 1조 3,410억 원 + 정책자금 3개 분야 11개 사업', '2027년 소상공인·융자 통합공고는 연말 발표 흐름 — 공고 확인 필요'],
      cautions: ['2027년 통합공고 미확인 — 2026년 기준 금액·일정 참고용', '사업마다 접수처(소상공인24·희망리턴패키지·정책자금 누리집)가 다름'],
      sourceIds: ['s16', 's19']
    },
    {
      id: 'modoo-local', name: '모두의 창업 로컬 트랙 (소진공)', short: '모두의 창업 로컬트랙', agency: '소상공인시장진흥공단',
      filters: ['예비', '소상공인'], ind: ['소상공인·지역', '관광·콘텐츠', '농식품·환경'],
      budget: '600명 내외 (2026년 기준)', budgetEok: 0,
      support: '활동자금 200만 원(2026) → 권역 오디션 사업화자금 최대 3,000만 원 → 전국 오디션 상금 최대 1억 원', supportMaxMan: 3000,
      selfBurden: '공고 확인 필요', selfMin: 0,
      regionScope: '지역 한정', regionNote: '지역 기반 예비창업자',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [2, 3], estDate: '2027-02-15', dateLabel: '2027.02~03 예정', dateStatus: '예정',
      officialName: '모두의 창업 플랫폼', officialUrl: 'https://www.modoo.or.kr',
      summary: '지역 자원과 아이디어를 결합한 예비창업자를 발굴·육성하는 모두의 창업 로컬 트랙. 2026년 신사업창업사관학교가 이 트랙으로 개편됐습니다.',
      eligibility: ['지역을 기반으로 하는 예비창업자', '2027년 세부 자격은 공고 확인'],
      supportDetail: [
        '2026년 기준: 기초교육·그룹 멘토링·창업활동자금 200만 원 → 권역 오디션 사업화자금 최대 3,000만 원 → 전국 오디션 상금 최대 1억 원',
        '총 600명 내외 (2026년 기준)',
        '2027년 활동자금 500만 원 상향이 로컬 트랙에도 적용되는지는 공고 확인'
      ],
      cautions: ['2027년 세부 계획·금액은 공고 확인', '예비창업자 사업자등록 시점 요건 확인'],
      sourceIds: ['s5', 's19', 's28']
    },
    {
      id: 'edu-startup', name: '대학창업교육 고도화 · 창업기숙사 · 창업우수장학금', short: '교육부 대학창업', agency: '교육부',
      filters: ['예비'], ind: ['제조·제품', '딥테크·ICT', '관광·콘텐츠'],
      budget: '365억 원 (고도화 195억 + 기숙사 160억 + 장학금 10억)', budgetEok: 365,
      support: '대학생·대학 중심 창업교육·공간·장학금 (2027 신규 사업)', supportMaxMan: 0,
      selfBurden: '해당 없음 (대학·학생 대상)', selfMin: 0,
      regionScope: '전국', regionNote: '전국 대학',
      ageMax: null, bizAgeMax: null, bizAgeMin: null,
      month: [], estDate: null, dateLabel: '대학별 공고 확인 (2027 신규)', dateStatus: '확인 필요',
      officialName: '기업마당', officialUrl: 'https://www.bizinfo.go.kr',
      summary: '교육부가 2027년 신규로 추진하는 대학 창업교육 고도화(195억)·창업기숙사(160억)·창업 우수장학금(10억) 사업입니다.',
      eligibility: ['대학생·대학(원)생 또는 대학(주관기관)', '대학별 모집 공고 확인'],
      supportDetail: ['대학창업교육 고도화 195억 원', '창업기숙사 160억 원', '창업 우수장학금 10억 원'],
      cautions: ['대학이 주관하는 사업이 섞여 있음 — 지원대상 칸 먼저 확인', '대학별 공고 확인 필요'],
      sourceIds: ['s1', 's2', 's3']
    }
  ],

  /* ---------- 1분 진단기 ---------- */
  diagnosis: {
    ageOptions: [
      { id: 'young', label: '청년 (만 39세 이하)' },
      { id: 'mid', label: '중장년 (40~64세)' },
      { id: 'senior', label: '65세 이상' }
    ],
    bizOptions: [
      { id: 'pre', label: '예비창업자 (사업자등록 전)' },
      { id: 'early', label: '창업 3년 이내' },
      { id: 'leap', label: '창업 3년 초과 ~ 7년 이내' },
      { id: 'old', label: '창업 7년 초과' },
      { id: 'retry', label: '폐업 후 재창업 · 재도전 준비' }
    ],
    regionOptions: [
      { id: 'cap', label: '수도권 (서울·경기·인천)' },
      { id: 'noncap', label: '비수도권 일반지역' },
      { id: 'special', label: '비수도권 특별·우대지원 지역' },
      { id: 'local', label: '지자체 단독 사업을 찾는 중' }
    ],
    taxOptions: [
      { id: 'none', label: '체납 없음' },
      { id: 'yes', label: '국세·지방세 체납 있음' }
    ],
    pastOptions: [
      { id: 'none', label: '기수혜 없음' },
      { id: 'same', label: '동일 사업 기수혜 (예: 초기창업패키지)' },
      { id: 'other', label: '다른 사업 수혜 이력 있음' }
    ]
  },

  /* ---------- 자부담 · 비목 계산기 ---------- */
  calc: {
    regions: [
      { id: 'special', name: '특별지원 지역', selfPct: 10, cashPct: 10, kindPct: 10, note: '비수도권 40개 시·군 (농어촌 인구감소·낙후도 하위)' },
      { id: 'prefer', name: '우대지원 지역', selfPct: 20, cashPct: 10, kindPct: 10, note: '비수도권 44개 시·군 (농어촌 인구감소지역)' },
      { id: 'general', name: '일반지역', selfPct: 25, cashPct: 10, kindPct: 15, note: '비수도권 83개 시·군 (특별·우대 제외)' },
      { id: 'none', name: '지방우대 비해당 지역', selfPct: 30, cashPct: 10, kindPct: 20, note: '서울·경기·인천 등 수도권' }
    ],
    presets: [1000, 3000, 5000, 10000, 20000],
    possible: [
      { name: '재료비', desc: '사업화에 드는 재료·원료·데이터 구매', cond: '협약기간 내 납품·사용 완료분만. 귀금속·보석은 원칙 불가(사전승인 시 예외). 수량 부풀리기·허위 정산은 제재.', ev: '세금계산서, 견적서, 검수조서(사진), 거래처 사업자등록증·통장사본' },
      { name: '외주용역비', desc: '일부 공정을 외부 업체에 맡겨 제작 (앱·웹 개발 등)', cond: '2,000만 원(VAT 포함) 초과 시 사전심의 + 2개 이상 견적. 선급금 50% 이하·500만 원 이상 보증보험. 재하청·양산용 금형·위약금 불가. 같은 해 같은 사업 참여 창업기업·대표자 재직 이력 업체 불가.', ev: '세금계산서, 계약서(과업내용), 결과보고서, 검수조서, 거래처 사업자등록증·통장사본' },
      { name: '기계장치 (공구·기구·비품·SW)', desc: '여러 번·오래 쓰는 장비·설비·비품 구매', cond: '사무공간 집기·가구 불가. PC·복합기는 직접 관련 시만. 범용 소프트웨어(MS-Office·한글·백신)는 원칙 불가(사전검토 예외). 취득자산 500만 원 초과 시 자산관리대장.', ev: '세금계산서, 견적서, 검수조서, 거래처 사업자등록증·통장사본' },
      { name: '특허권 등 무형자산 취득비', desc: '창업아이템과 직접 관련된 지식재산권 출원·등록', cond: '대행 수수료는 가능, 성공보수 불가. 협약 시작 전 출원 건은 갱신·등록비만. 출원인은 대표자(법인은 대표이사인 법인).', ev: '세금계산서, 계약서, 출원·등록청구서와 등록증, 관납료 영수증' },
      { name: '인건비', desc: '사업화에 직접 참여하는 임직원 인건비', cond: '대표자 인건비는 사업비 지급 불가(현물만). 배우자·직계존비속 불가. 4대보험 가입 직원만. 다른 정부사업 자기부담으로 등재된 직원 불가.', ev: '급여대장, 이체 증빙, 4대보험 납부 증빙 등 (세부관리기준 확인)' },
      { name: '지급수수료', desc: '임차료·시험분석·인증·학회·전시회 등', cond: '사무실은 월 임차료만(보증금·관리비·거주용 불가). 차량 임차 불가. 시험분석·인증서는 협약기간 내 발급분.', ev: '세금계산서, 계약서, 결과보고서, 거래처 사업자등록증·통장사본' },
      { name: '여비', desc: '사업장 소재지를 벗어난 국내외 출장', cond: '4대보험 가입 임직원만. 대중교통만(일반석), 해외 출장 항공은 이코노미. 출국일 이전 주관기관 보고.', ev: '실집행 영수증, (해외) 출장계획서·출장결과보고서' },
      { name: '교육훈련비', desc: '임직원의 기술·경영 교육', cond: '고용노동부 등에서 환급받는 금액·본인부담금 불가. 소속 임직원만.', ev: '교육참가신청서(집행 전), 교육자료, 영수증, 이수증' },
      { name: '광고선전비', desc: '홈페이지·홍보영상·홍보물·포장 디자인·광고 게재', cond: '협약기간 내 홍보 완료분만. 기념품·유니폼·기프티콘 불가. 온라인 쇼핑몰 입점비·앱 스토어 등록비 가능. 충전식 광고비는 소진분만.', ev: '세금계산서, 계약서, 결과보고서, 검수확인서, 홍보제작물, 거래처 서류' }
    ],
    impossible: [
      { id: 'ceo-pay', label: '대표자 본인 인건비를 사업비로 지급', why: '대표자 인건비는 사업비 지급 불가 — 현물로만 계상 (지침 41조)' },
      { id: 'family-pay', label: '배우자·직계존비속에게 인건비 지급', why: '배우자·직계존비속 인건비 지급 불가 (지침 41조)' },
      { id: 'tax', label: '국세·지방세 납부', why: '세금 납부는 목적 외 집행 (지침 47조)' },
      { id: 'debt', label: '회사 부채 상환·이자 지급', why: '부채 상환·이자 지급은 목적 외 집행' },
      { id: 'deposit', label: '사무실 보증금·관리비', why: '사무실 임차료는 월 임차료만 가능 — 보증금·관리비 불가' },
      { id: 'residence', label: '거주용 공간 임차료', why: '거주용 공간 임차료 불가' },
      { id: 'furniture', label: '사무공간 집기·가구 구매', why: '기계장치로 집기·가구 구매 불가 (지침 39조)' },
      { id: 'sw', label: 'MS-Office·한글·백신 등 범용 소프트웨어', why: '원칙 불가 — 제품 제작에 꼭 필요하고 사전검토를 받은 경우만 예외' },
      { id: 'gift', label: '기념품·유니폼·기프티콘 제작', why: '광고선전비 집행 불가 (세부관리기준)' },
      { id: 'success-fee', label: '특허 대행 성공보수', why: '대행 수수료는 가능하지만 성공보수는 불가' },
      { id: 'recontract', label: '재하청·양산용 금형·위약금', why: '재하청·양산용 금형(시금형은 가능)·위약금·손해배상금·지체상금 불가' },
      { id: 'car', label: '차량 임차', why: '기자재임차비로 차량 임차 불가' },
      { id: 'after', label: '협약기간 이후 이용분 (월간지·서버·검색광고 등)', why: '협약기간을 넘는 이용분은 불가 — 협약기간 내 이용분만' },
      { id: 'prepaid', label: '충전식 전자화폐 잔액 이월(온라인 광고·문자 충전)', why: '협약기간 내 홍보가 완료된 실소요 비용만 집행' },
      { id: 'cashout', label: '현금 직접 인출·개인 생활비', why: '정부지원사업비를 다른 용도로 쓰는 것은 목적 외 집행' },
      { id: 'sameyear', label: '같은 해 같은 사업 참여 창업기업에 외주 발주', why: '외주용역 계약 불가 업체 (지침 38조)' }
    ]
  },

  /* ---------- 준비 서류 체크리스트 ---------- */
  docGroups: [
    {
      id: 'common', title: '공통 · 신청 준비', icon: 'doc',
      items: [
        { id: 'd1', label: '사업자등록증 사본 (예비창업자는 해당 없음 · 사실증명 등으로 대체 확인)' },
        { id: 'd2', label: '대표자 신분증 · 주민등록등본' },
        { id: 'd3', label: '국세 완납증명서' },
        { id: 'd4', label: '지방세 세목별 과세증명서 (완납증명)' },
        { id: 'd5', label: '건강보험 자격득실확인서' },
        { id: 'd6', label: '개인정보 수집·이용 동의서' },
        { id: 'd7', label: 'K-Startup 회원가입 + SCI 실명인증 (미리 가입)' },
        { id: 'd8', label: '사업계획서 (공고 양식 · A4)' },
        { id: 'd9', label: '사업비 통장 · 자기부담 현금 준비 확인' },
        { id: 'd10', label: '공고문 원문·수정공고 최신본 확인' }
      ]
    },
    {
      id: 'company', title: '창업기업 · 실적 증빙', icon: 'building',
      items: [
        { id: 'd11', label: '법인등기부등본 (법인) / 사업자등록증 (개인)' },
        { id: 'd12', label: '최근 1~2년 재무제표' },
        { id: 'd13', label: '창업기업확인서' },
        { id: 'd14', label: '4대보험 가입자 명부' },
        { id: 'd15', label: '매출 · 투자유치 실적 증빙' },
        { id: 'd16', label: '벤처확인서 · 특허 · 인증서 (가점 서류)' }
      ]
    },
    {
      id: 'pre', title: '예비창업 · 재도전', icon: 'spark',
      items: [
        { id: 'd17', label: '폐업사실증명 (재도전)' },
        { id: 'd18', label: '재창업 증빙 (법인등기·사업자등록)' },
        { id: 'd19', label: '아이디어 1장 요약 (문제-해결-고객-수익)' },
        { id: 'd20', label: 'PSST 사업계획서 초안 (4번 탭에서 생성)' }
      ]
    }
  ],

  /* ---------- 월별 일정 메모 ---------- */
  monthNotes: {
    1: '초기·도약·재도전 패키지가 한꺼번에 열립니다. 창업기업지원자금은 1월 4일 접수 시작. 공고 전 사업계획서를 미리 써 두세요.',
    2: '창업도시·창업중심대학·오픈이노베이션 등 성장 트랙과 문체부·교육부 사업. 지자체 사업 첫 공고가 몰립니다.',
    3: '모두의 창업(2월 또는 3월)·청년창업사관학교·비수도권 프리팁스. 지자체 186개 사업이 2~3월 첫 공고.',
    4: '재도전성공학교(신설)·재도전응원프로젝트(신설) 공고 예정.',
    5: '상반기 공고 마무리 — 탈락 시 멘토기관·주관기관 사전 컨설팅과 하반기 사업을 확인하세요.',
    6: '수시·상시 모집(여성창업보육센터·보증)과 지자체 하반기 사업 공고를 확인하세요.',
    7: '하반기 지자체·부처 사업 공고와 추경 사업 여부를 확인하세요.',
    8: '2026년 모두의 창업 2차 공고는 8월 20일에 나왔습니다 — 2027년 2회차 공고 시기 확인.',
    9: '2026년 모두의 창업 2차 접수는 9월 17일 마감 — 하반기 일정 체크.',
    10: '하반기 마감과 2028년 통합공고 전 사전 준비 시기입니다.',
    11: '2028년 예산·사업 개편 발표와 사업별 주관기관 모집 공고를 확인하세요.',
    12: '12월 24일 2027 통합공고 발표 — 2028 통합공고(12월 하순)와 새해 1월 사업을 준비하세요.'
  },
  monthExtra: {
    1: ['창업기업지원자금 (1/4 접수 시작)', '소상공인 정책자금 (자금별 순차)', '재창업 융자'],
    2: ['지자체 186개 사업 첫 공고 (2~3월)'],
    4: ['재도전성공학교 595억', '재도전응원프로젝트 334억'],
    5: ['(수시) 여성창업보육센터', '(상시) 기보·신보 창업보증'],
    6: ['(상시) 소상공인 지원사업 사업별 공고'],
    7: ['(수시) 지자체 하반기 사업'],
    8: ['(참고) 2026년 모두의 창업 2차 공고일 8/20'],
    9: ['(참고) 2026년 모두의 창업 2차 마감 9/17'],
    10: ['(준비) 2028년 통합공고 대비'],
    11: ['(준비) 2028년 예산·주관기관 공고'],
    12: ['2027 통합공고 발표 (2026-12-24)', '2028 통합공고 시기 (통상 12월)']
  },

  /* ---------- 국내·해외 벤치마크 ---------- */
  benchmarks: {
    domestic: [
      { name: 'K-Startup', url: 'https://www.k-startup.go.kr', operator: '중소벤처기업부 · 창업진흥원', role: '창업지원사업 공고 + 온라인 접수', strength: '예비·초기·도약·재도전 패키지 접수 창구. 공고별 업력·연령 정리. 회원가입·SCI 실명인증·기업인증 후 신청.', limit: '창업 사업 중심 — 부처·지자체 공고는 분산. 검색·필터가 포털마다 다름. 2026년 초기창업패키지는 K-Startup 온라인으로만 신청.' },
      { name: '기업마당 (BizInfo)', url: 'https://www.bizinfo.go.kr', operator: '중소벤처기업부', role: '부처·지자체·공공기관 중소기업 지원사업 공고 통합 게시', strength: '지역 공고가 가장 많이 모임. 2026-11-20 수집 기준 1,347건. 공고문·첨부파일 그대로 제공.', limit: '신청은 공고마다 기관 사이트에서 따로. 게시글이 원 공고 최신 수정본과 다를 때 있음.' },
      { name: '중소벤처24', url: 'https://www.smes.go.kr', operator: '중소벤처기업부', role: '확인서 발급·사업 신청·민원 (기업마당과 이원화)', strength: '기업마당과 통합해 「중소기업 통합지원 플랫폼」으로 추진(2026-05 시범 → 7월 현재 공개 서비스는 분리 운영).', limit: '로그인·신청 창구가 기관별로 나뉘어 다시 입력·재로그인 불편. 2026-07 기준 공개 통합 미완.' },
      { name: '소상공인24', url: 'https://www.sbiz24.kr', operator: '소상공인시장진흥공단', role: '소상공인 지원사업 공고·온라인 신청', strength: '소진공·지자체·유관기관 공고 조회·신청. 대출상품 조회·증명서 발급. 2026-11-20 수집 기준 556건(지자체 27건).', limit: '정책자금은 별도 소상공인정책자금 누리집(ols.semas.or.kr)에서 접수. 사업을 맡을 기관·컨설턴트 모집 공고도 섞여 있음.' },
      { name: '모두의 창업 플랫폼', url: 'https://www.modoo.or.kr', operator: '중소벤처기업부', role: '모두의 창업 프로젝트 전용 오디션 신청', strength: '2027년 연 2회 2만 명. 2026년 1차 62,944명·2차 92,838명 지원, 1라운드 5,000명·10,000명 선정.', limit: '모두의 창업 전용 — 다른 사업과 비교·통합 검색 불가. 라운드별 자금·자격은 모집공고 확인.' },
      { name: '민간 통합 검색·매칭 (지원레이더 등)', url: 'https://www.bizthethe.kr/guide/three-portals/', operator: '민간 서비스', role: '여러 포털 공고를 모아 지역·분야로 재분류', strength: '탐색 비용 절감 — 포털 3곳을 매일 돌지 않아도 됨. 신규 공고 알림.', limit: '크롤링 지연·누락 가능. 공식 접수 창구가 아님. 서비스 지속성 위험. 최종 확인은 원 출처에서.' }
    ],
    global: [
      { name: 'OpenGrants', url: 'https://opengrants.io/how-opengrants-pricing-works/', price: 'Pro $9/월 (연 $8/월) · Developer $299/월 (연 $239/월) · 7일 무료체험(카드 필요) · 비영리 50% 할인', feature: 'AI 매치 스코어링, 무제한 저장·검색·알림, 파이프라인·마감 추적, 지원서 빌더, 콘텐츠 라이브러리, Claude·ChatGPT 커넥터, API 25회/일', limit: 'AI 작성 기능은 가벼움. 체험 7일. 표시 가격은 2026-11~12 확인.' },
      { name: 'Grantify', url: 'https://www.grantify.io', price: 'Matching Free £0 · Matching Pro £29/월(90일 무료체험 후) · Matching Unlimited £59/월 · 자문 패키지는 비공개(고객 보고 £4,000~£5,000 선불 + 성공보수 3~3.5%)', feature: 'AI 지원서 가이드 + Funding Advisor 시간(Foundation 4h·Growth 11h·Flagship 17h). UK Innovate UK·EU EIC·US SBIR/STTR 특화', limit: '자문 패키지 가격 비공개. 환불 불가·성공보수 조건 주의. 매칭 플랜은 매칭·자격 확인만.' },
      { name: 'Skip (HelloSkip)', url: 'https://helloskip.com', price: '무료 플랜 있음 · Skip Plus $9.99/월 (연 결제 기준, 7일 무료체험 — 2024 US Chamber 자료)', feature: '펀딩 마켓플레이스, 매일 신규 공고 알림, AI 신청서 사전 입력, 사람 지원 상담, 대리 신청(apply on behalf), 예상 소요 시간', limit: '최신 가격은 2026년 기준 재확인 필요. 대리 신청은 일부 기회 한정.' },
      { name: 'Instrumentl', url: 'https://www.instrumentl.com/pricing', price: 'Discover $299/월(연 결제, 월 $349 · 3명) · Pre-Award $499/월($579 · 5명) · Full Lifecycle $999/월($1,159 · 15명) · Enterprise 별도 · 14일 무료체험', feature: '36,000+ 진행 RFP · 460,000+ 펀더 프로필, AI 매칭, 파이프라인, Pre-Award부터 AI 드래프팅(Apply), 사후 정산 추적', limit: '고가 — 연 $3,588부터. 미국 재단·비영리 중심. 소규모 창업자에겐 과한 도구.' },
      { name: 'Grantable', url: 'https://grantable.co/pricing', price: 'Free $0(채팅 5회/일·10MB) · Starter $50/월 · Pro $150/월 (연 결제 17% 할인 시 $42·$125) · 좌석당 요금 없음', feature: 'AI Prospecting(펀더 기록에서 후보 발굴), Writing(과거 제안서·자료 기반 초안), 대시보드, 스캔, 스킬. RFP 체크리스트 자동화', limit: '미국 비영리 중심. AI 사용량(캡처)이 플랜별 차이. 가장 싼 유료 $50/월.' }
    ],
    insights: [
      { stat: '3곳 포털 합쳐도 중복 단 2건', text: '2026-11-20 기준 기업마당 1,347건 · K-Startup 207건 · 소상공인24 556건 — 제목·마감일이 같아 합친 공고는 2건뿐. 세 곳을 모두 봐야 빠지지 않습니다. (비즈더더)', src: 's17' },
      { stat: '신청 창구 67개 · 상담번호 35개', text: '지원사업 신청창구 67개, 유선 상담번호 35개. 신청 1건당 제출서류 평균 9개(최대 41개), 사업계획서 평균 14장(최대 30장). (2026-07 뉴스1/파이낸셜뉴스)', src: 's18' },
      { stat: '초기창업패키지 접수 21일', text: '2026년 초기창업패키지는 1월 23일 공고 ~ 2월 13일 마감(21일). 1월에 초기·도약·재도전이 동시에 열려 공고 후 준비는 빠듯합니다. (정윤섭, 2026-12-23)', src: 's6' },
      { stat: '131쪽 공고 · 지자체 411개 사업', text: '2027 통합공고는 131쪽·521개 사업. 411개가 지자체 사업이고 186개가 2~3월 첫 공고. 찾는 일 자체가 병목입니다. (정윤섭, 2026-12-23)', src: 's6' },
      { stat: '준비 어려움 1위 = "어디에 낼지 찾기"', text: '2020년 창업기업 284곳 설문에서 10곳 중 8곳이 계획서를 쓰기 전 어디에 낼지 찾는 일이 가장 어렵다고 답했습니다. (정윤섭 인용)', src: 's6' },
      { stat: '예비창업패키지 → 모두의 창업으로 일원화', text: '2026년 491억 원이던 예비창업패키지가 2027년 목록에서 사라지고, 모두의 창업이 1,550억 → 4,411억 원으로 커졌습니다. (정윤섭·머니투데이)', src: 's6' },
      { stat: '통합 플랫폼은 아직 공개 전', text: '중기부가 기업마당·중소벤처24 통합을 추진했지만 2026년 7월 현재 공개 서비스는 각각 운영 중. AI 맞춤 추천·대화형 상담은 12월 도입 계획으로 발표됐습니다. (뉴스1/파이낸셜뉴스)', src: 's18' }
    ],
    sources: [
      { id: 's1', title: '대한민국 정책브리핑 — 내년 창업지원 예산 4조 6,943억 원 역대 최대 (2026-12-23)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148978635' },
      { id: 's2', title: '정책브리핑 보도자료 — 2027년 창업지원 4조 6,943억 원 (2026-12-23)', url: 'https://www.korea.kr/briefing/pressReleaseView.do?newsId=156795274' },
      { id: 's3', title: '연합뉴스 — 내년 창업지원 4조6천943억 역대 최대 (2026-12-23)', url: 'https://www.yna.co.kr/view/AKR20261223063600030' },
      { id: 's4', title: '머니투데이 — 4조6943억원, 내년 역대 최대 창업지원 (2026-12-23)', url: 'https://www.mt.co.kr/future/2026/12/23/2026122310254576993' },
      { id: 's5', title: '기업지원 콕 — 2027 창업지원사업 통합공고 1월 공고 일정 (확인 2026-12-24)', url: 'https://giupkok.com/notice/1203/' },
      { id: 's6', title: '브런치 정윤섭 — 2027 정부지원사업 총정리, 통합공고 지원금 리스트 (2026-12-23)', url: 'https://brunch.co.kr/@younsubjung/412' },
      { id: 's7', title: '정책브리핑 — 2027년 예산 모두의 창업 2만 명 (2026-09-01)', url: 'https://www.korea.kr/news/policyFocusView.do?newsId=148970979' },
      { id: 's8', title: '모두의 창업 정보 포털 — 3차(3기) 모집 계획 (2026-12-21 기준)', url: 'https://modoo.business/round3' },
      { id: 's9', title: 'younsubjung.com — 모두의 창업 3기 일정·모집 공고 (2026-12-23 수정)', url: 'https://younsubjung.com/blog/modoo-startup-3rd-2027' },
      { id: 's10', title: '삼성세무법인 — 2027 창업 지원사업 미리 보기 (2026-12-22)', url: 'https://www.smtax.co.kr/home/bbs/board.php?bo_table=notice&wr_id=53' },
      { id: 's11', title: 'K-Startup — 2027년도 초기창업·창업도약 패키지 신규 주관기관 모집 수정공고 (공고 제2026-622호)', url: 'https://www.k-startup.go.kr' },
      { id: 's12', title: '2026년도 초기창업패키지(일반형) 창업기업 모집공고 (공고 제2026-38호)', url: 'https://www.cku.ac.kr/bbs/startup/1136/149077/download.do' },
      { id: 's13', title: '알지 블로그 — 중소기업창업 지원사업 통합관리지침 비목별 정리 (2026-12-02)', url: 'https://al-ji.com/blog/kstartup-expense-evidence-and-ineligible' },
      { id: 's14', title: '마켓파일럿 — 초기창업패키지 사업화자금 (2026-08-29)', url: 'https://www.marketpilot.it/guide/gov-fund/programs/early-startup' },
      { id: 's15', title: '마켓파일럿 — 창업도약패키지 2027 자격과 지원 규모 (2026-12-24)', url: 'https://www.marketpilot.it/guide/startup-2027/leap-package-2027' },
      { id: 's16', title: '소상공인24 (소상공인시장진흥공단)', url: 'https://www.sbiz24.kr' },
      { id: 's17', title: '비즈더더 — 기업마당·K-Startup·소상공인24는 무엇이 다른가 (2026-11-20 기준)', url: 'https://www.bizthethe.kr/guide/three-portals/' },
      { id: 's18', title: '파이낸셜뉴스(뉴스1) — 지원금도 원클릭 시대, 신청창구 67개 (2026-07-17)', url: 'https://www.fnnews.com/news/202607170640307478' },
      { id: 's19', title: '지원금플래닛 — 신사업창업사관학교(모두의 창업 로컬트랙) (2026-12-10)', url: 'https://jiwonplanet.com/column/new-business-academy' },
      { id: 's20', title: '연합뉴스 — 중기부 중소기업 통합지원 플랫폼 구축 (2025-11-04)', url: 'https://www.yna.co.kr/view/AKR20251103147200030' },
      { id: 's21', title: 'OpenGrants — Pricing', url: 'https://opengrants.io/how-opengrants-pricing-works/' },
      { id: 's22', title: 'Instrumentl — Pricing', url: 'https://www.instrumentl.com/pricing' },
      { id: 's23', title: 'Grantable — Pricing', url: 'https://grantable.co/pricing' },
      { id: 's24', title: 'EchoGrant — Grantify Review 2026 (2026-11-17 업데이트)', url: 'https://echogrant.com/resources/grantify-review' },
      { id: 's25', title: 'US Chamber of Commerce — AI tools for grants (Skip 가격)', url: 'https://www.uschamber.com/co/run/technology/ai-tools-for-grants' },
      { id: 's26', title: 'EasyGrant — Grant management software for small nonprofits (2026-11-26)', url: 'https://easygrant.io/resources/grant-management-software-small-nonprofits' },
      { id: 's27', title: '브레인디톡스 — 창업지원 통합 검색 서비스의 가치와 한계 (2026-06-17)', url: 'https://braindetox.kr/posts/startup_support_search_service_2026.html' },
      { id: 's28', title: '소상공인시장진흥공단 — 모두의 창업 : 로컬 트랙', url: 'https://semas.or.kr/web/SUP01/SUP0122/SUP012201.kmdc' },
      { id: 's29', title: '모두의 창업 정보 포털 — 내년 모두의 창업 2만 명·활동자금 500만 원 (2026-12-10)', url: 'https://modoo.business/news/press-startup-era-plus-2026-12' },
      { id: 's30', title: '파이낸셜뉴스 — 내년 창업지원 4.7조 역대 최대 (2026-12-23)', url: 'https://www.fnnews.com/news/202612231345592654' }
    ]
  },

  portals: [
    { name: 'K-Startup', desc: '창업지원사업 공고·온라인 접수', url: 'https://www.k-startup.go.kr', icon: 'rocket' },
    { name: '기업마당', desc: '부처·지자체 중소기업 지원사업 공고', url: 'https://www.bizinfo.go.kr', icon: 'doc' },
    { name: '중소벤처24', desc: '확인서 발급·사업 신청', url: 'https://www.smes.go.kr', icon: 'building' },
    { name: '소상공인24', desc: '소상공인 지원사업 공고·신청', url: 'https://www.sbiz24.kr', icon: 'wallet' },
    { name: '모두의 창업', desc: '모두의 창업 프로젝트 참여 신청', url: 'https://www.modoo.or.kr', icon: 'spark' },
    { name: '소상공인정책자금', desc: '소상공인 융자 신청', url: 'https://ols.semas.or.kr', icon: 'coin' }
  ],

  limitations: [
    '이 앱은 2026-12-24에 공개된 2027 창업지원사업 통합공고(공고 제2026-693호) 보도자료·언론·민간 정리 자료를 사람이 읽고 정리한 스냅샷입니다. 실시간 API·자동 크롤링은 연동하지 않았습니다.',
    '통합공고에는 사업별 "공고 예정 월"만 있고 정확한 공고일·마감일·지원 한도·자부담 비율은 사업별 모집공고에서 정해집니다. D-day는 예정 월을 기준으로 계산한 예상치입니다.',
    '2026년 공고 기준 수치(자부담 비율·지원 한도·접수 일정)는 "2026년 기준"으로 표시했습니다. 2027년 모집공고에서 달라질 수 있습니다.',
    '지원 가능 여부는 업력 기준일, 본점 소재지, 세금 체납, 기수혜 이력, 업종 코드 등에 따라 달라집니다. 진단기 결과는 참고용이며 최종 판단은 공식 공고문과 주관기관 문의로 확인하세요.',
    '해외 플랫폼 가격은 각사 공개 페이지·비교 기사의 2026년 11~12월 확인값이고, Grantify 자문 패키지 등 비공개 가격은 고객 보고 기준입니다.',
    '이 앱은 정부·공공기관과 무관한 민간 참고 도구이며, 지원금 신청 대행이나 합격을 보장하지 않습니다. 계정·이용료 없이 100% 무료로 동작하며 입력한 내용은 내 브라우저(localStorage)에만 저장됩니다.'
  ]
};
