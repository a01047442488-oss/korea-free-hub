/* ============================================================
   마이크로아카데미 365 (MicroAcademy 365) v1.0 — 데이터
   - 예시 템플릿 4종 · 예시 인재 4명 · 벤치마크 10종 · 시장 통계
   - 모든 수치는 2026-12-22~24 공개 출처 기준 (출처 URL 탭에 명시)
   - 예시 데이터 배지로 실제 내 데이터와 명확히 구분
   ============================================================ */
window.MA365_DATA = {
  appVersion: '1.0.0',
  updatedAt: '2026-12-24',

  /* ---------- 분야 ---------- */
  fields: [
    'AI 업무 자동화',
    '실전 부동산·경매 분석',
    '소상공인 카페·매장 운영',
    '시니어·자격증 튜터',
    '기타'
  ],

  /* ---------- 분야별 원클릭 템플릿 4종 (예시 템플릿) ---------- */
  templates: [
    {
      id: 'ai-automation',
      field: 'AI 업무 자동화',
      icon: 'sparkle',
      name: 'AI 업무 자동화',
      title: '노코드 AI 업무 자동화 입문',
      tagline: '반복 업무를 AI·노코드 도구로 줄이는 5강 미니 코스',
      level: '입문',
      audience: '사무·행정 담당, 1인 사업자, AI를 업무에 처음 쓰는 분',
      color: 'indigo',
      lessons: [
        { title: 'AI에게 일 잘 시키는 3가지 원칙', points: ['역할·맥락·출력 형식을 먼저 정한다', '예시 1~2개를 주면 결과 품질이 올라간다', '결과는 반드시 사람이 검증한다'], mission: '내 반복 업무 1가지를 골라 AI 프롬프트로 1회 처리해 보기 (결과 캡처)', minutes: 7 },
        { title: '반복 문서·메일 초안 자동화', points: ['자주 쓰는 문서 3종을 템플릿화한다', '변수(고객명·날짜)만 바꿔 재사용한다', '민감 정보는 입력 전 마스킹한다'], mission: '주간 보고 메일 초안을 템플릿으로 3분 안에 만들기', minutes: 8 },
        { title: '스프레드시트 + AI로 데이터 정리', points: ['지저분한 표는 먼저 열 이름을 정리한다', 'AI로 분류·요약한 뒤 원본과 대조한다', '자동화 전에 수작업 정답 10건으로 검증한다'], mission: '거래처 목록 30건을 5개 유형으로 분류하기', minutes: 9 },
        { title: '노코드 자동화 첫 워크플로', points: ['트리거(언제)·액션(무엇을)·알림(누구에게)로 나눈다', '실패 알림을 반드시 붙인다', '첫 자동화는 1단계·소수 대상으로 시작한다'], mission: '폼 제출 → 시트 기록 → 알림 1개를 연결해 보기', minutes: 10 },
        { title: '업무 자동화 체크리스트 & 안전 수칙', points: ['개인정보·고객 데이터는 외부 도구 입력 기준을 먼저 확인한다', '사람이 최종 확인하는 지점을 설계한다', '절감 시간을 기록해 성과로 증명한다'], mission: '절감 시간·오류율을 한 장 표로 정리하기', minutes: 6 }
      ],
      questions: [
        { type: 'single', text: 'AI 프롬프트에 먼저 적으면 결과가 가장 좋아지는 것은?', options: ['역할·맥락·원하는 출력 형식', '최대한 짧은 한 단어', '내 이름과 연락처', '도구 사용 금지 문구'], answer: [0] },
        { type: 'single', text: 'AI가 만든 문서를 업무에 제출하기 전에 꼭 해야 할 일은?', options: ['그대로 제출한다', '사람이 사실·숫자·민감정보를 검증한다', '더 길게 만든다', '출처를 지운다'], answer: [1] },
        { type: 'multi', text: '노코드 자동화 워크플로의 기본 3요소는? (모두 고르세요)', options: ['트리거(언제)', '액션(무엇을)', '알림(누구에게·실패 시)', '광고 집행'], answer: [0, 1, 2] },
        { type: 'single', text: '고객 개인정보가 담긴 파일을 AI 도구에 넣기 전에 할 일은?', options: ['그대로 붙여넣는다', '마스킹·가명 처리 후 사용한다', '모두 공개 채널에 올린다', '암호 없이 메일로 보낸다'], answer: [1] },
        { type: 'single', text: '자동화의 성과를 가장 설득력 있게 보여 주는 지표는?', options: ['사용한 도구 개수', '절감한 시간과 줄어든 오류율 기록', '프롬프트 길이', '회의 횟수'], answer: [1] }
      ]
    },
    {
      id: 'realestate-auction',
      field: '실전 부동산·경매 분석',
      icon: 'building',
      name: '실전 부동산·경매 분석',
      title: '실전 경매 · 임대수익 분석 입문',
      tagline: '물건 1건을 끝까지 분석해 입찰 판단까지 5강',
      level: '초급',
      audience: '경매 입문자, 임대사업자, 공인중개사·상담사',
      color: 'gold',
      lessons: [
        { title: '물건 고르기 전에 시장 기준부터', points: ['동·단지 단위 평균 시세와 거래량을 확인한다', '유찰·급매 이유를 먼저 묻는다', '면적·권리·입지 3표로 후보를 압축한다'], mission: '관심 지역 최근 거래 5건을 표로 정리하기', minutes: 8 },
        { title: '권리분석: 등기부·임대차·유치권', points: ['등기부 갑구(소유권)·을구(권리)를 나눠 읽는다', '대항력 있는 임차인과 배당 순위를 확인한다', '유치권·법정지상권은 실제 사례로 확인한다'], mission: '실제 물건 등기부 1건에서 인수할 권리와 소멸할 권리를 구분하기', minutes: 10 },
        { title: '시세와 취득비용 계산', points: ['취득세·등기·법무 비용을 예수금에 넣는다', '낙찰가 + 비용 + 명도비 = 총 투자금으로 본다', '수리비는 견적서 기준으로 보수적으로 잡는다'], mission: '내 물건 총 투자금 계산표 만들기', minutes: 9 },
        { title: '임대수익·수익률 계산', points: ['수익률 = 연 월세 ÷ 총 투자금', '공실·관리비·세금을 비용에 반영한다', '내 목표 수익률과 비교한다'], mission: '후보 2건의 수익률을 같은 표로 비교하기', minutes: 8 },
        { title: '입찰가 판단 & 실전 체크리스트', points: ['마지노선 입찰가를 미리 정하고 지킨다', '명도 난이도·특수물건·선순위 임차인을 확인한다', '입찰 전 잔금·대출 계획을 확정한다'], mission: '내 마지노선 입찰가와 근거 3줄 쓰기', minutes: 7 }
      ],
      questions: [
        { type: 'single', text: '등기부에서 소유권 변동(소유자·근저당 등)이 기록되는 곳은?', options: ['갑구', '을구', '표제부', '도면'], answer: [0] },
        { type: 'multi', text: '총 투자금에 포함해야 할 비용은? (모두 고르세요)', options: ['취득세·등기·법무비', '명도·수리비(보수적 견적)', '낙찰가', '내 주말 시간'], answer: [0, 1, 2] },
        { type: 'single', text: '월세 수익률을 계산하는 올바른 식은?', options: ['연 월세 ÷ 총 투자금', '월 월세 × 100', '총 투자금 ÷ 연 월세', '보증금 ÷ 월세'], answer: [0] },
        { type: 'single', text: '입찰 전 가장 먼저 정해야 할 것은?', options: ['마지노선 입찰가', '경쟁자 연락처', '입찰 용지 색깔', '중개인 차량'], answer: [0] },
        { type: 'single', text: '권리분석에서 특히 조심해야 하는 권리는?', options: ['유치권·법정지상권', '근저당권', '소유권', '등기 열람'], answer: [0] }
      ]
    },
    {
      id: 'cafe-store',
      field: '소상공인 카페·매장 운영',
      icon: 'cup',
      name: '소상공인 카페·매장 운영',
      title: '동네 카페 · 매장 운영 손익 입문',
      tagline: '원가·손익분기·동선·단골까지 실전 5강',
      level: '입문',
      audience: '카페·매장 예비 창업자, 소상공인, 매장 매니저',
      color: 'mint',
      lessons: [
        { title: '메뉴 원가 계산', points: ['레시피 단위로 재료 단가를 계산한다', '원가율은 품목별로 따로 본다', '판매가 = 원가 ÷ 목표 원가율'], mission: '인기 메뉴 2개의 원가율 계산하기', minutes: 7 },
        { title: '손익분기(BEP) 구하기', points: ['고정비(임대료·인건비·공과)를 월 단위로 합산한다', '객단가 × 마진율 = 손님 1명당 기여이익', 'BEP 손님 수 = 고정비 ÷ 1인 기여이익'], mission: '우리 매장 BEP 일 손님 수 계산하기', minutes: 8 },
        { title: '동선·진열·사진 잘 나오는 매장', points: ['주문→제조→픽업 동선을 한 줄로 만든다', '입구에서 눈에 띄는 자리에 1순위 메뉴를 둔다', '자연광·색 대비로 사진이 잘 나오게 한다'], mission: '매장 동선 사진 3장을 찍고 문제점 1개 찾기', minutes: 8 },
        { title: '단골·리뷰 관리', points: ['단골의 취향을 기록해 이름으로 응대한다', '리뷰에는 사실·사과·보상 3문장으로 답한다', '단골 쿠폰은 재방문 주기에 맞춘다'], mission: '최근 리뷰 1건에 답변 초안 쓰기', minutes: 6 },
        { title: '월 한 장 매출 점검표', points: ['매출·객수·객단가·원가율 4개 숫자를 매주 확인한다', '비수기·성수기 요인을 분리해서 본다', '개선 1건만 정해 다음 달에 검증한다'], mission: '이번 달 한 장 점검표 작성하기', minutes: 7 }
      ],
      questions: [
        { type: 'single', text: '목표 원가율 30%일 때, 원가 3,000원 메뉴의 판매가는?', options: ['10,000원', '3,000원', '9,000원', '30,000원'], answer: [0] },
        { type: 'single', text: '손익분기(BEP) 손님 수 계산식은?', options: ['고정비 ÷ 손님 1명당 기여이익', '매출 × 원가율', '고정비 × 객단가', '객단가 ÷ 원가율'], answer: [0] },
        { type: 'multi', text: '매장 동선에서 줄이면 좋은 것은? (모두 고르세요)', options: ['직원 이동 거리', '주문 대기 병목', '손님이 메뉴를 못 찾는 동선', '포장 손님의 동선'], answer: [0, 1, 2] },
        { type: 'single', text: '리뷰에 답변할 때 좋은 3문장 순서는?', options: ['사실 확인 → 사과·감사 → 보상·개선 약속', '변명 → 반박 → 삭제 요청', '광고 → 이벤트 → 할인', '무응답 → 무응답 → 무응답'], answer: [0] },
        { type: 'single', text: '월 점검표에서 매주 함께 보면 좋은 숫자는?', options: ['매출·객수·객단가·원가율', '직원 생일만', '경쟁사 SNS 팔로워만', '임대료만'], answer: [0] }
      ]
    },
    {
      id: 'senior-tutor',
      field: '시니어·자격증 튜터',
      icon: 'cap',
      name: '시니어/자격증 튜터',
      title: '50+ 디지털 · 자격증 튜터 입문',
      tagline: '시니어 학습자를 위한 설명·실습·피드백 5강',
      level: '입문',
      audience: '50+ 디지털 강사, 자격증 멘토, 주민센터·평생학습 강사',
      color: 'violet',
      lessons: [
        { title: '시니어 학습자의 눈높이', points: ['한 번에 한 가지 기능만 가르친다', '큰 글씨·큰 버튼 화면 설정을 먼저 한다', '천천히·반복·칭찬으로 자신감을 만든다'], mission: '수강생의 휴대폰 글씨 크기를 함께 키워 보기', minutes: 6 },
        { title: '설명은 3단계로', points: ['① 무엇을 ② 왜 ③ 어떻게 순서로 설명한다', '전문용어는 생활 용어로 바꾼다', '설명 뒤 바로 따라 하게 한다'], mission: '한 기능을 3문장으로 설명해 보기', minutes: 7 },
        { title: '실습 미션 설계', points: ['배운 것을 1분 안에 해보는 미션을 준다', '성공을 눈으로 확인할 수 있는 결과를 만든다', '틀렸을 때 되돌리기(실행취소)를 가르친다'], mission: '실습 미션 1개 만들기', minutes: 8 },
        { title: '자격증 응시까지 로드맵', points: ['시험 일정·응시 자격·합격 기준을 확인한다', '모의고사 점수로 약점 과목을 보완한다', '응시 전일 준비물·시간·장소를 체크한다'], mission: '수강생의 4주 응시 로드맵 짜기', minutes: 8 },
        { title: '지도자 윤리·안전', points: ['금융·신상정보는 요구하지 않고 공식 앱만 쓴다', '과장 광고 금지 — 국가공인 자격이 아님을 안내한다', '개인정보는 수업 목적 외에 쓰지 않는다'], mission: '수업 안내문에 윤리 3줄 넣기', minutes: 6 }
      ],
      questions: [
        { type: 'single', text: '시니어 학습자에게 처음 가르칠 때 가장 좋은 방법은?', options: ['한 번에 여러 기능을 몰아서', '한 번에 한 가지 기능만, 큰 글씨로', '전문 용어를 최대한 많이', '빠르게 넘어가기'], answer: [1] },
        { type: 'single', text: '설명의 좋은 순서는?', options: ['무엇을 → 왜 → 어떻게', '어떻게 → 무엇을 → 왜', '왜 → 무엇을 → 안 함', '전문용어 → 정답'], answer: [0] },
        { type: 'multi', text: '실습 미션에 넣을 요소는? (모두 고르세요)', options: ['1분 안에 해볼 수 있는 것', '성공을 눈으로 확인할 결과', '되돌리기(실행취소) 방법', '시험 문제 암기만'], answer: [0, 1, 2] },
        { type: 'single', text: '수업에서 지켜야 할 윤리는?', options: ['수강생 금융·신상정보를 요구한다', '공식 앱만 사용하고 개인정보를 요구하지 않는다', '과장 광고로 모집한다', '수강생 사진을 동의 없이 올린다'], answer: [1] },
        { type: 'single', text: '자격증 응시 전 확인할 것은?', options: ['시험 일정·응시 자격·합격 기준', '친구의 차량 색', '지난주 날씨', '점심 메뉴만'], answer: [0] }
      ]
    }
  ],

  /* ---------- 예시 인재 4명 (예시 데이터) ---------- */
  talentSample: [
    { id: 't-ex1', name: '김하늘', field: 'AI 업무 자동화', strength: '노코드 자동화로 반복 문서·메일 업무를 월 20시간 줄여 드립니다.', rate: '60,000', unit: '시간당', region: '서울 · 온라인', certified: true, certNo: 'MA365-20261201-7K3P-9QX2', example: true },
    { id: 't-ex2', name: '박성호', field: '실전 부동산·경매 분석', strength: '등기부 권리분석·취득비용·마지노선 입찰가까지 1건씩 함께 봅니다.', rate: '250,000', unit: '건당', region: '대구·경북 · 온라인', certified: true, certNo: 'MA365-20261202-4M8R-2VH6', example: true },
    { id: 't-ex3', name: '이지연', field: '소상공인 카페·매장 운영', strength: '메뉴 원가·손익분기(BEP)·동선 점검으로 동네 매장 손익을 잡아 드립니다.', rate: '50,000', unit: '시간당', region: '부산 · 온라인', certified: true, certNo: 'MA365-20261203-9C2W-5JKD', example: true },
    { id: 't-ex4', name: '최영자', field: '시니어·자격증 튜터', strength: '50+ 학습자 눈높이로 스마트폰·자격증 응시 로드맵을 1:1로 코칭합니다.', rate: '40,000', unit: '시간당', region: '포항 · 온라인', certified: true, certNo: 'MA365-20261204-3F7Y-8BPT', example: true }
  ],

  /* ---------- 수익 시뮬레이터 프리셋 ---------- */
  simPresets: {
    basic: { label: '기본 예시', visitors: 1000, startRate: 40, finishRate: 35, passRate: 70, certConv: 8, certPrice: 49000, matchConv: 25, matchPrice: 300000, feeRate: 10, cost: 0, growth: 20 },
    conservative: { label: '보수적 현실', visitors: 300, startRate: 30, finishRate: 25, passRate: 60, certConv: 3, certPrice: 49000, matchConv: 10, matchPrice: 200000, feeRate: 10, cost: 0, growth: 15 },
    growth: { label: '성장 시나리오', visitors: 3000, startRate: 45, finishRate: 40, passRate: 75, certConv: 10, certPrice: 59000, matchConv: 30, matchPrice: 400000, feeRate: 10, cost: 50000, growth: 25 }
  },

  /* ---------- 시장 대비 수수료 비교 (플랫폼별) ---------- */
  /* fixedUsd=월 고정비(달러) · pct=거래액 대비 % · perTxnUsd=건당 수수료(달러) */
  platformFees: [
    { id: 'mine', name: '마이크로아카데미 365 스튜디오 (현재 설정)', fixedUsd: 0, pct: null, perTxnUsd: 0, pctLabel: '내 설정 수수료 적용', note: '고정비 0원 · 광고비 0원 원칙 · 아래 "월 비용"은 시뮬레이터 설정값' },
    { id: 'skoolH', name: 'Skool — Hobby', fixedUsd: 9, pct: 10, perTxnUsd: 0.30, pctLabel: '10% + $0.30/건', note: '카드 처리 포함 · $7.50/월(연 결제)' },
    { id: 'skoolP', name: 'Skool — Pro', fixedUsd: 99, pct: 2.9, perTxnUsd: 0.30, pctLabel: '2.9% + $0.30/건', note: '$900 초과 결제는 3.9% + $0.30 · Growth Boost 30% 별도' },
    { id: 'maven', name: 'Maven', fixedUsd: 0, pct: 12.9, perTxnUsd: 0.30, pctLabel: '플랫폼 10% + Stripe 2.9% + $0.30', note: '고정비 $0 · 강사 승인제' },
    { id: 'circle', name: 'Circle — Professional', fixedUsd: 89, pct: 2, perTxnUsd: 0, pctLabel: '2%', note: '연 결제 기준 · 카드 처리 별도' },
    { id: 'podiaM', name: 'Podia — Mover', fixedUsd: 49, pct: 5, perTxnUsd: 0, pctLabel: '5%', note: '연 결제 $42/월 · Stripe/PayPal 별도' },
    { id: 'podiaS', name: 'Podia — Shaker', fixedUsd: 99, pct: 0, perTxnUsd: 0, pctLabel: '0%', note: '연 결제 $84/월 · Stripe/PayPal 별도' },
    { id: 'kajabi', name: 'Kajabi — Basic', fixedUsd: 179, pct: 2.9, perTxnUsd: 0.30, pctLabel: '0%(자체결제) + 카드 2.9% + $0.30', note: '연 결제 $143/월 · 외부 결제 프로세서 사용 시 +2%' },
    { id: 'infreon', name: '인프런 — 독점', fixedUsd: 0, pct: 30, perTxnUsd: 0, pctLabel: '30% (강사 70%)', note: '공급가액 기준 · 금융수수료·원천세 3.3% 별도' },
    { id: 'infnon', name: '인프런 — 비독점', fixedUsd: 0, pct: 50, perTxnUsd: 0, pctLabel: '50% (강사 50%)', note: '공급가액 기준' },
    { id: 'c101plus', name: '클래스101 — PLUS', fixedUsd: 0, pct: 50, perTxnUsd: 0, pctLabel: '플랫폼 50% (강사 정산 50%)', note: '공급가액 기준 · 최초 60개월 독점' },
    { id: 'c101basic', name: '클래스101 — BASIC/PREMIUM', fixedUsd: 0, pct: 80, perTxnUsd: 0, pctLabel: '플랫폼 80% (강사 정산 20%)', note: '공급가액 기준' },
    { id: 'kmong', name: '크몽 (70만 원 이하 구간)', fixedUsd: 0, pct: 21.7, perTxnUsd: 0, pctLabel: '약 21.7% (16.4% + 3.3% + VAT 10%)', note: '구간별 16.4% / 9.4% / 4.4% + 결제망 3.3%' },
    { id: 'soomgo', name: '숨고', fixedUsd: 0, pct: 0, perTxnUsd: 0, pctLabel: '거래 수수료 0%', note: '견적 발송 시 숨고캐시 별도 차감 (성사 무관)' }
  ],
  usdKrw: 1339,

  /* ---------- 시장 통계 카드 ---------- */
  marketStats: [
    { big: '5조 9,659억원', label: '2024 국내 이러닝 수요시장 규모 (전년 대비 +4.5%)', source: '이러닝산업 실태조사 2024 · KIET/SPRI', url: 'https://spri.kr/download/23688', tone: 'indigo' },
    { big: '3조 1,635억원', label: '개인 이러닝 지출 (전체의 53.0%, +6.5%) · 개인 이용률 63.5%', source: '이러닝산업 실태조사 2024 · KIET/SPRI', url: 'https://spri.kr/download/23688', tone: 'sky' },
    { big: '$54.5B → $88.2B', label: '글로벌 인증(certification) 시장 2026 → 2035 전망 (연 5.5%)', source: 'Navagant Q2 2026 Sector Update (L.E.K. 인용)', url: 'https://navagant.com/wp-content/uploads/2026/05/Professional_Training_Certifications_Sector_Update_Q2_2026.pdf', tone: 'violet' },
    { big: '$300B', label: '대안 자격(alternative credentials) 2030 전망 — 연 20% 성장', source: 'Navagant Q2 2026 Sector Update (L.E.K. 인용)', url: 'https://navagant.com/wp-content/uploads/2026/05/Professional_Training_Certifications_Sector_Update_Q2_2026.pdf', tone: 'gold' },
    { big: '6만 1,811종', label: '등록 민간자격 (1만 7,520개 기관, 2026년 3월) · 2025년 신규 7,369종', source: '한국경제 2026-04-19', url: 'https://www.hankyung.com/article/2026041910631', tone: 'mint' },
    { big: '24 / 800+', label: 'AI 관련 민간자격 800여 종 중 2025년 응시자가 있던 자격 24종 (합격률 100% 아닌 것 5종)', source: '한국경제 2026-04-19', url: 'https://www.hankyung.com/article/2026041910631', tone: 'coral' },
    { big: '3조원대', label: '국내 자격증 교육·취득 시장 규모 (2026 보도)', source: '조선일보 2026-03-14', url: 'https://n.news.naver.com/mnews/article/023/0003964437?type=journalists', tone: 'indigo' },
    { big: '재계약 90%+', label: '디지털배지 플랫폼 칼리지스 — 유료 고객 34곳, 누적 배지 2.5만 건, 배지 공유율 42% 사례', source: '와우테일 2026-10-27', url: 'https://wowtale.net/2026/10/27/266966/', tone: 'mint' }
  ],

  /* ---------- 해외 벤치마크 6종 ---------- */
  benchOverseas: [
    {
      id: 'aitrainer', flag: '🌍', name: 'aitrainer.work', tag: '1인 · AI 학습 직무 플랫폼', tone: 'gold',
      type: 'AI 학습·평가 직무 구인 보드 + 무료 아카데미 + 유료 인증 + 인재풀(수동 매칭)',
      pricing: '수강생·구직자 무료 / 유료 인증 시험 + 제휴 추천 수수료',
      fee: '지원자 무료 · 제휴 플랫폼 추천 수수료(가입·채용·근무 수익 공유) · 유료 인증비',
      funnel: '무료 아카데미(4.7/5) → 유료 인증 시험(4.9/5) → 인재풀 수동 매칭 → 제휴 추천',
      result: '첫해 약 $39,000 · 최근 3개월(10~12/20) 약 $21,000 · 광고비 0원',
      strengths: [
        '무료 아카데미로 신뢰와 유입을 먼저 쌓고, 유료 인증으로 전환 — 첫 10명이 약 1개월 만에, 현재 60명+ (광고 0원)',
        '인재풀 500명(7월) → 약 3,800명(129개국). 지원자 12,000명+ 중 700명+ 취업(약 6%)',
        'AI 에이전트로 제작·1인 운영 — 연간 도구·호스팅 비용 $1,000 미만'
      ],
      weaknesses: [
        '수익 대부분이 제휴 추천 수수료 — 정산까지 2~3개월 지연(10월 매출은 7~8월 지원자분)',
        '초기 6개월은 거의 수익 없음 — 1~3월 $783, 4~6월 $1,780. 7월 이후에야 급증',
        '본인 게시글 기반 자체 신고 수치(제3자 감사 없음) — 9월 수치가 Indie Hackers 페이지($4k)와 게시글($9,620)에서 다름',
        '유료 인증은 월 $100~160 수준 — 단독으론 작고, 매출의 핵심은 채용 추천'
      ],
      url: 'https://www.indiehackers.com/post/39k-in-the-first-year-of-a-site-that-keeps-getting-copied-lQOx80V6sEUFIU1rMQuR',
      urlLabel: 'Indie Hackers (2026-12-20)'
    },
    {
      id: 'skool', flag: '🇺🇸', name: 'Skool', tag: '커뮤니티 + 강의', tone: 'indigo',
      type: '커뮤니티 피드 + 강의실 + 이벤트 + 게이미피케이션',
      pricing: 'Hobby $9/월 ($7.50 연) · Pro $99/월 ($82 연) · 14일 무료 체험',
      fee: 'Hobby 10% + $0.30/건 · Pro 2.9% + $0.30/건 (건당 $900 초과 3.9% + $0.30) · Growth Boost 30%',
      funnel: '강의·커뮤니티 중심 — 네이티브 퀴즈·수료증은 헬프센터에서 확인되지 않아 외부 도구 연동 필요',
      result: '회원·강의·영상 무제한 · 무료 플랜 없음',
      strengths: ['멤버십·커뮤니티·강의·이벤트를 한 화면에 — 운영 부담이 적음', '무제한 멤버·강의·라이브 콜, 게이미피케이션 내장', '월 매출 약 $1,270부터 Pro가 Hobby보다 유리'],
      weaknesses: ['네이티브 퀴즈·수료증 없음 — 외부 도구를 링크로 붙여야 함', 'Growth Boost(디스커버리 유입 회원) 결제의 30%를 구독 유지 기간 내내 가져감(기본 켜짐)', '$0.30 고정 수수료·$900 초과 3.9% 등 세부 조건은 헬프센터에만 있음', '무료 플랜 없음'],
      url: 'https://www.skool.com/pricing',
      urlLabel: 'skool.com/pricing'
    },
    {
      id: 'maven', flag: '🇺🇸', name: 'Maven', tag: '코호트 강의 마켓', tone: 'violet',
      type: '실시간 코호트(기수제) 강의 · 라이트닝 레슨',
      pricing: '월 고정비 $0 · 강사 신청·승인제',
      fee: '플랫폼 10%(강사 90%) + Stripe 2.9% + $0.30',
      funnel: '무료 라이트닝 레슨으로 수요 검증 → 유료 코호트. Student Growth Program(SGP) 기본 가입',
      result: '$1,000 강의 판매 시 실수령 약 $870 (플랫폼 10% + 카드 수수료)',
      strengths: ['고정비 0원 — 팔릴 때만 10%', '무료 라이트닝 레슨으로 리스트를 모으고 코호트로 전환', 'B2B·기업 판매 채널 연결(구독·파트너십 매출은 50:50)'],
      weaknesses: ['강사 승인 절차가 있어 아무나 바로 시작하긴 어려움', 'SGP 자동 가입 — 최대 30% 할인·제휴 수수료 30%로 실수령이 줄 수 있음(옵트아웃 가능)', '퀴즈·수료증 자동 발급은 확인 범위 밖 — 별도 설계 필요'],
      url: 'https://help.maven.com/en/articles/5593804-getting-paid',
      urlLabel: 'Maven Help Center — Getting paid'
    },
    {
      id: 'circle', flag: '🇺🇸', name: 'Circle', tag: '커뮤니티 + 강의', tone: 'sky',
      type: '커뮤니티 + 코스 + 라이브 이벤트 + 결제 + 웹사이트',
      pricing: 'Professional $89/월 · Business $199/월 · Scale $419/월 (연 결제 기준) · 14일 무료',
      fee: 'Professional 2% · Business/Scale 1% · Circle Plus 0.5% + 카드 처리 수수료',
      funnel: '코스·퀴즈·게이미피케이션·멤버 디렉터리 — 수료증 자동 발급은 별도 확인 필요',
      result: '무제한 멤버 · iOS/Android/데스크톱 앱 포함',
      strengths: ['커뮤니티·강의·결제·웹사이트를 한곳에', '퀴즈·리더보드·코호트, AI 크레딧 2,500/월', 'iOS·Android·데스크톱 앱 제공'],
      weaknesses: ['월 $89부터 — 초기 매출 0원 구간엔 고정비 부담', '수료증 자동 발급은 별도 도구가 필요할 수 있음', '이메일(Email Hub)은 $99/월 별도 애드온'],
      url: 'https://circle.so/pricing',
      urlLabel: 'circle.so/pricing'
    },
    {
      id: 'podia', flag: '🇺🇸', name: 'Podia', tag: '강의·디지털 상품', tone: 'mint',
      type: '강의·코칭·디지털 상품·커뮤니티 판매',
      pricing: 'Mover $49/월($42 연) · Shaker $99/월($84 연) · Earthquaker $179/월($150 연) · 14일 무료',
      fee: 'Mover 5% · Shaker/Earthquaker 0% (Stripe/PayPal 수수료 별도 2.9% + $0.30)',
      funnel: '강의·코칭·이벤트 판매 중심 — 인증 시험·인재 매칭은 직접 구축',
      result: '무제한 학생·고객 · Shaker부터 플랫폼 수수료 0%',
      strengths: ['무제한 학생·고객', 'Shaker부터 플랫폼 거래 수수료 0%', '이메일·커뮤니티·제휴 마케팅·업셀 포함'],
      weaknesses: ['Mover는 5% 수수료 + 상품 50개·영상 500개 제한', '월 매출 $1,270 이하면 Shaker 고정비가 더 비쌈', '수료증·인증·매칭 기능은 이번 조사 범위 밖'],
      url: 'https://www.podia.com/pricing',
      urlLabel: 'podia.com/pricing'
    },
    {
      id: 'kajabi', flag: '🇺🇸', name: 'Kajabi', tag: '올인원 강의·퍼널', tone: 'coral',
      type: '강의·코호트·퍼널·이메일·커뮤니티 올인원',
      pricing: 'Basic $179/월($143 연) · Growth $249/월($199 연) · Pro $499/월($399 연) · 14일 무료',
      fee: 'Kajabi Payments 매출 셰어 0% + 카드 2.9% + $0.30 · 외부 결제 사용 시 2%/1%/0.5% 추가',
      funnel: '강의·코호트·퍼널·이메일 — 수료증 기능은 있으나 상세는 이번 조사 범위 밖',
      result: '2010년 이후 전문가 누적 수익 $12B+',
      strengths: ['퍼널·이메일·자동화·코호트 강의 내장', '무제한 이메일 발송', '자체 결제 이용 시 플랫폼 매출 셰어 0%'],
      weaknesses: ['2026년 1월 가격 개편 — $89 Kickstarter 공개 요금표에서 제외, 최저 Basic $143/월(연)', '초기 매출에 비해 고정비가 가장 높음', '외부 결제 프로세서 사용 시 2%/1%/0.5% 추가 수수료'],
      url: 'https://www.kajabi.com/pricing',
      urlLabel: 'kajabi.com/pricing'
    }
  ],

  /* ---------- 국내 벤치마크 4종 ---------- */
  benchDomestic: [
    {
      id: 'inflearn', flag: '🇰🇷', name: '인프런', tag: 'IT·실무 지식 마켓', tone: 'mint',
      type: 'IT·개발·실무 커리어 강의 마켓',
      pricing: '월 이용료 없음 · 정산 익월 10영업일',
      fee: '독점 B2C 강사 70% / 비독점 50% (공급가액 기준 · 금융수수료·원천세 3.3% 별도) · B2B 50%',
      funnel: '강의 판매 마켓. 우수 지식공유자 독점 강의 첫 30일 최대 80%, 내 홍보·쿠폰 링크 24시간 내 B2C 최대 90%',
      result: '10만 원 강의 1건 → 독점 최대 63,636원 · 비독점 45,455원 (원천세 전)',
      strengths: ['개발·데이터·실무 커리어 수강생 풀', '2024년 기준 독점 강의 매출이 비독점보다 8.26배', '무료 강의·블로그로 유입 뒤 유료 강의로 전환 가능'],
      weaknesses: ['독점 30%·비독점 50% 수수료', '비독점은 노출 불리 — 독점 대비 매출 1/8.26 수준', '자체 수료증·매칭 퍼널은 밖에서 구축해야 함'],
      url: 'https://www.pocketsflow.com/blog/ko/online-gangui-panmae-platform',
      urlLabel: 'Pocketsflow — 온라인 강의 플랫폼 비교 2026'
    },
    {
      id: 'class101', flag: '🇰🇷', name: '클래스101', tag: '구독 + 개별 판매', tone: 'violet',
      type: '취미·커리어 구독(CLASS101+) + 개별 판매',
      pricing: '월 이용료 없음 · 정산 확정까지 길게는 90일+',
      fee: '개별판매 강사 정산비율 PLUS/LITE 50% · PRO 30% · PREMIUM/BASIC 20% (공급가액 기준)',
      funnel: '개별 강의 판매 + 구독. 구독은 수강시간 점유율 × 정산비율 20~60%. PLUS·PRO 최초 60개월 독점',
      result: '10만 원 강의 1건 → PLUS 최대 45,455원 · PRO 27,273원 · BASIC/PREMIUM 18,182원',
      strengths: ['6,000개+ 콘텐츠와 구독자 기반', 'PLUS는 편집·자막, PRO는 제작 지원', '구독 수익은 수강시간 점유율로 배분'],
      weaknesses: ['구독 정산은 가격이 아니라 "수강시간 점유율"이라 예측이 어려움', '수강 시작 90일 후 정산 확정 + 출금 10만 원 이상 + 다음 달 15영업일', 'BASIC/PREMIUM은 10만 원 강의에 18,182원'],
      url: 'https://www.pocketsflow.com/blog/ko/class101-susuryo',
      urlLabel: 'Pocketsflow — 클래스101 수수료 2026'
    },
    {
      id: 'kmong', flag: '🇰🇷', name: '크몽', tag: '재능·디지털 상품 마켓', tone: 'gold',
      type: '재능·디지털 상품(코칭·전자책·영상 강의) 마켓',
      pricing: '월 이용료 없음 · 구매확정 후 정산(에스크로)',
      fee: '서비스 이용료 16.4%(70만 이하)·9.4%(~200만)·4.4% + 결제망 이용료 3.3% + 두 수수료 VAT 10%',
      funnel: '정해진 가격의 코칭·전자책·영상 강의 판매 — 350만 원 판매 공식 예시 정산 86.8%',
      result: '30만 원 코칭 1건 → 약 23.5만 원 (약 78%)',
      strengths: ['손님이 상품을 보고 바로 구매하는 마켓', '디지털 상품·코칭 반복 판매에 적합', '발송 후 7일 무응답 시 자동 구매확정'],
      weaknesses: ['소액일수록 수수료 비중이 큼 (30만 원 이하 약 78%)', '카테고리별 요율이 달라 판매 화면 계산기로 확인 필요', '2026년부터 수수료 포함 판매액 전체를 매출로 신고'],
      url: 'https://gangsaro.com/article/kmong-lecture-sales',
      urlLabel: '강사로 — 크몽·숨고에서 강의·코칭 팔기 (2026-10-22)'
    },
    {
      id: 'soomgo', flag: '🇰🇷', name: '숨고', tag: '고수 견적 매칭', tone: 'sky',
      type: '고객 요청서 → 고수 견적 → 거래 매칭',
      pricing: '거래 수수료 0% · 견적 발송 시 숨고캐시 차감',
      fee: '최종 거래금액 수수료 0% / 견적마다 캐시 차감(고객이 48시간 내 안 열면 보너스캐시 환급)',
      funnel: '출강·맞춤 교육처럼 견적이 필요한 일에 적합 — 자체 인증·수료증은 직접 만들어야 함',
      result: '기업교육 출강 평균 시간당 25만 원(10~40만 원) 시세 공개',
      strengths: ['성사 후 수수료 0%', '숨고페이 거래 확정 후 1시간 이내 정산', '시세 데이터 공개로 견적 기준점 확보'],
      weaknesses: ['팔리든 말든 견적을 보낼 때마다 캐시가 나감', '견적 대비 계약 성사율 관리가 수익의 핵심', '자체 인증·수료증·매칭 퍼널은 직접 구축'],
      url: 'https://k-econ.co.kr/freelancer-platform-fee-comparison/',
      urlLabel: 'k-econ — 프리랜서 플랫폼 수수료 비교'
    }
  ],

  /* ---------- aitrainer.work 해부 ---------- */
  aitrainer: {
    quarters: [
      { period: '1~3월 (1분기)', what: '사이트 오픈 — AI 학습 직무 구인 목록', earn: '$783', visits: '12.7k 방문' },
      { period: '4~6월 (2분기)', what: '무료 아카데미 · 인재풀 · 유료 인증 시험 출시', earn: '$1,780', visits: '17.3k 방문' },
      { period: '7~9월 (3분기)', what: '첫 스핀오프 상품 출시 + SEO·자체 데이터', earn: '$15,475', visits: '33k 방문' },
      { period: '10~12월 20일', what: '스핀오프 4개 추가 · ChatGPT·Claude 앱', earn: '약 $21,000', visits: '58.8k 방문(11/30까지)' }
    ],
    months: [
      { m: '1월', v: '$709' }, { m: '2월', v: '$305~350' }, { m: '3월', v: '$24' }, { m: '4월', v: '$270' }, { m: '5월', v: '$150' }, { m: '6월', v: '$1,360' },
      { m: '8월', v: '$4,733' }, { m: '9월', v: '$9,620' }, { m: '10월', v: '$8,397' }
    ],
    milestones: [
      '무료 아카데미: 평점 4.7/5 (520개+ 평가) — 유료 인증: 4.9/5, 첫 10명 약 1개월 → 60명+ (광고 0원)',
      '인재풀: 500명(7월) → 약 3,800명 (129개국) · 지원자 12,000명+ 중 700명+ 취업(약 6%)',
      '10월: 사람 방문 26,354 · Apply 클릭 12,637 · 신규 가입 1,232 — 트래픽 2배에도 매출은 $9,620→$8,397(정산 지연 2~3개월)',
      '운영: 1인(UX 리서처 Pietro, 하노이) · Claude Code $20→$100 플랜 · Astro + Cloudflare Workers + D1 + Stripe · 연 비용 $1k 미만'
    ],
    caveat: '※ 모든 수치는 운영자가 Indie Hackers·dev.to에 스스로 공개한 값(자체 신고)이며 제3자 감사·공개 대시보드가 없습니다. 매출이지 순이익이 아니고, 9월 수치는 Indie Hackers 제품 페이지($4k)와 게시글($9,620)에서 다릅니다. 7월 월별 수치는 확인되지 않았습니다.'
  },

  /* ---------- 정직한 한계 ---------- */
  limits: [
    '이 앱은 v1.0 정적 스튜디오입니다 — 회원가입·DB·PG 결제·실계정 인증·이메일 발송이 연동되지 않았습니다.',
    '검증번호는 이 브라우저(localStorage)에 저장된 발급 기록에서만 대조됩니다. 다른 기기·타인은 조회할 수 없어, 제출용으로 쓰려면 별도 검증 페이지(서버)가 필요합니다.',
    '수료증은 이 스튜디오가 자체 발급하는 수료 증명서이며 국가공인 자격이나 법정 자격이 아닙니다. 민간자격으로 등록·표시하려면 자격기본법 등 관계 법령과 표시광고 규정을 확인하고, "국가 지정·공인"처럼 오인시키는 문구는 쓰지 마세요.',
    '벤치마크 요금·수수료·시장 통계는 2026-12-22~24 공개 자료 기준이며 바뀔 수 있습니다. aitrainer.work 수치는 운영자 본인 게시글 기반(자체 신고)입니다.',
    '수익 시뮬레이터는 입력값 가정에 따른 산술 계산이며 수익을 보장하지 않습니다. 실제 전환율은 보통 더 낮고, 제휴 추천 수수료는 2~3개월 늦게 들어올 수 있습니다.',
    '예시 템플릿 4종·예시 인재 4명·예시 수치는 체험용입니다. 실제 코스·인재·의뢰로 바꾸거나 [벤치마크·정보] 탭에서 초기화하세요.'
  ],

  /* ---------- 사용 팁 ---------- */
  tips: [
    '첫 코스는 3강 이하로 가볍게 → 퀴즈 5문항 → 합격선 80점이 시작하기 좋습니다.',
    '무료 코스에는 "실습 미션"을 꼭 넣으세요. 수료율을 올리는 핵심입니다.',
    '수료증 검증번호를 의뢰서에 자동으로 넣어 "실전 평가를 통과한 인증 전문가"임을 보여 주세요.',
    '광고비 0원 — 카페·블로그·지인 채널에 무료 코스 링크를 먼저 공유하세요.',
    '시뮬레이터는 먼저 [보수적 현실] 프리셋으로 — 첫 달 순수익이 기대보다 훨씬 작다는 걸 확인하세요.'
  ],

  /* ---------- 출처 목록 ---------- */
  sources: [
    { label: 'Indie Hackers — 39k$ in the first year of a site that keeps getting copied (2026-12-20)', url: 'https://www.indiehackers.com/post/39k-in-the-first-year-of-a-site-that-keeps-getting-copied-lQOx80V6sEUFIU1rMQuR', note: 'aitrainer.work 첫해 분기 실적·인재풀·인증' },
    { label: 'Indie Hackers — Case Study: $4.7k in one month from AI Training Job Board (2026-09-10)', url: 'https://www.indiehackers.com/post/case-study-4-7k-in-one-month-from-ai-training-job-board-months-7-8-aae6cd692d', note: '월별 수익·Google 색인·추천 지연' },
    { label: 'dev.to — 39k$ in the first year of a site I didn\'t code myself (2026-12-20)', url: 'https://dev.to/uproot/39k-in-the-first-year-of-a-site-i-didnt-code-myself-4agc', note: '제작 방식·비용·인재풀' },
    { label: 'Starter Story — aitrainer.work (2026-12)', url: 'https://www.starterstory.com/stories/aitrainer-work', note: '런칭·유료 인증 시작' },
    { label: 'Clownfish — aitrainer.work referral lag (2026-12-21)', url: 'https://clownfish101.com/en/chart/articles/aitrainer-work-referral-lag', note: '10월 수치·정산 지연·수치 불일치 지적' },
    { label: 'Skool — Pricing', url: 'https://www.skool.com/pricing', note: 'Hobby $9 / Pro $99' },
    { label: 'Learning Revolution — Skool Pricing (2026-12-21)', url: 'https://www.learningrevolution.net/skool-pricing/', note: '수수료·Growth Boost 30%' },
    { label: 'Wayflo — Skool Review for Course Creators (2026-12-07)', url: 'https://wayflo.com/blog/skool-review', note: '퀴즈·수료증 미지원, $900 한도' },
    { label: 'Maven Help Center — Getting paid', url: 'https://help.maven.com/en/articles/5593804-getting-paid', note: '플랫폼 10% + Stripe' },
    { label: 'Maven Help Center — Student Growth Program', url: 'https://help.maven.com/en/articles/11888621-expert-guide-to-the-student-growth-program', note: 'SGP 할인·제휴 30%·구독 50:50' },
    { label: 'Circle — Pricing', url: 'https://circle.so/pricing', note: '$89 / $199 / $419 · 2% / 1% / 1%' },
    { label: 'Podia — Pricing', url: 'https://www.podia.com/pricing', note: 'Mover $49+5% · Shaker $99 0%' },
    { label: 'Kajabi — Pricing', url: 'https://www.kajabi.com/pricing', note: 'Basic $179 · Growth $249 · Pro $499' },
    { label: 'Pocketsflow — 온라인 강의 판매 플랫폼 비교 2026 (2026-12-08)', url: 'https://www.pocketsflow.com/blog/ko/online-gangui-panmae-platform', note: '인프런 70/50% · 클래스101 정산비율' },
    { label: 'Pocketsflow — 클래스101 수수료 2026 (2026-12-07)', url: 'https://www.pocketsflow.com/blog/ko/class101-susuryo', note: '플랜별 정산비율·구독 RSP·정산 일정' },
    { label: '강사로 — 크몽·숨고에서 강의·코칭 팔기 (2026-10-22)', url: 'https://gangsaro.com/article/kmong-lecture-sales', note: '크몽 수수료·숨고 캐시' },
    { label: '청구랩 — 프리랜서 플랫폼 수수료 보는 법', url: 'https://cheonggulab.com/guide/platform-fees/', note: '크몽·숨고 수수료 기준 확인(2026-11-24)' },
    { label: '한국경제 — 취업난에 난립하는 민간 자격증 (2026-04-19)', url: 'https://www.hankyung.com/article/2026041910631', note: '민간자격 6만 1,811종·AI 자격 800여 종' },
    { label: '한국경제 — AI 자격증 절반은 유령 인증 (2026-03-03)', url: 'https://www.hankyung.com/article/2026030364811', note: 'AI 민간자격 24→326건·검정 시행 57.8%' },
    { label: '조선일보 — AI 자격증만 800개… 자격증 희망고문 (2026-03-14)', url: 'https://n.news.naver.com/mnews/article/023/0003964437?type=journalists', note: '자격증 시장 3조원대' },
    { label: 'KIET/SPRI — 2024 이러닝산업 실태조사', url: 'https://spri.kr/download/23688', note: '국내 이러닝 수요시장 5조 9,659억 원' },
    { label: 'Navagant — Professional Training & Certifications Q2 2026', url: 'https://navagant.com/wp-content/uploads/2026/05/Professional_Training_Certifications_Sector_Update_Q2_2026.pdf', note: '글로벌 인증 시장 $54.5B → $88.2B' },
    { label: '와우테일 — 블록스푼(칼리지스) 디지털배지 (2026-10-27)', url: 'https://wowtale.net/2026/10/27/266966/', note: '배지 공유율 42%·재계약 90%+' },
    { label: '탈잉 튜터 가이드북 — 중개 위탁수수료', url: 'https://talingtutorguide.oopy.io/commission', note: '원데이 15%·다회차 14%·VOD 20%(참고)' },
    { label: 'classory — Udemy 강사 수익 배분 (2026-09-26)', url: 'https://classory.app/blog/how-much-does-udemy-pay-instructors/', note: '내 쿠폰 97% / 유데미 유입 37%(참고)' }
  ],

  /* ---------- 기타 참고 ---------- */
  extraFees: '참고: 탈잉은 원데이 15%·다회차 14%·전자책 20%·멤버십 11%·VOD B2C 20%·B2B 50% (공급가액 기준, 원천세 3.3% 별도). Udemy는 내 쿠폰·추천 링크 97%, 유데미 유입 판매 37% (Net Amount 기준).'
};
