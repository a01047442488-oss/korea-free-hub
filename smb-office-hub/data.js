/* 소기업총무실 (SMB Office Hub) v2.0 — 정적 데이터·가상 샘플·3D 인라인 SVG 아이콘 정의
   모든 샘플은 가상의 회사·가상 인물이며, 실제 회사·개인 정보는 포함하지 않습니다. 외부 자산 0건. */
(function () {
  'use strict';

  var META = {
    name: '소기업총무실',
    nameEn: 'SMB Office Hub',
    version: '2.0.0',
    cache: 'smbofficehub-shell-v2.0.0',
    url: 'https://a01047442488-oss.github.io/korea-free-hub/smb-office-hub/',
    storageKey: 'smbOfficeHub.v1'
  };

  var ROLES = [
    { id: 'office', label: '일반 사무', short: '사무', icon: 'clipboard', guard: false, special: false },
    { id: 'guard', label: '일반경비', short: '일반경비', icon: 'shield', guard: true, special: false },
    { id: 'special', label: '특수경비', short: '특수경비', icon: 'police', guard: true, special: true },
    { id: 'parttime', label: '단시간(파트)', short: '단시간', icon: 'clock', guard: false, special: false },
    { id: 'manager', label: '관리·임원', short: '관리', icon: 'briefcase', guard: false, special: false }
  ];

  var SAMPLE_PROFILE = {
    company: '예시 주식회사 (가상 샘플)',
    owner: '홍길동 (가상)',
    bizNo: '000-00-00000',
    taxOffice: '가상세무서',
    policeStation: '가상경찰서',
    address: '가상특별시 가상구 가상로 00 (가상 주소)',
    phone: '000-0000-0000',
    payrollDay: 25,
    memo: '이 회사 정보는 가상 샘플입니다. [설정 · 우리 회사 프로필]에서 실제 정보로 바꾸면 이 브라우저(localStorage)에만 저장됩니다.'
  };

  /* 4대보험 참고 요율(%). 모두 [설정]에서 직접 수정할 수 있습니다.
     장기요양(ltc)은 건강보험료(전체) 대비 %입니다. 산재(industrial)는 사업주 전액 부담입니다. */
  var DEFAULT_RATES = {
    pension: 4.5,       // 국민연금 근로자 = 사업주 = 4.5% (총 9%)
    health: 3.545,      // 건강보험 근로자 = 사업주 = 3.545% (총 7.09%)
    ltc: 12.95,         // 장기요양 = 건강보험료 × 12.95% (근로자·사업주 각각)
    empWorker: 0.9,     // 고용보험 근로자 0.9%
    empEmployer: 0.9,   // 고용보험 사업주 0.9%
    empStab: 0.25,      // 고용안정·직업능력개발 사업주 0.25% (150인 미만 등 참고값)
    industrial: 0.85    // 산재보험 사업주 참고값(업종·경비업 실제 요율은 공단 고지서로 확인)
  };

  var SAMPLE_EMPLOYEES = [
    {
      id: 'e1', name: '김민수', role: 'office', duty: '총무·회계 담당', status: '재직',
      hireDate: '2018-03-05', retireDate: '', insBase: 3200000, hourlyWage: 0,
      watchman: false, shift: '주간(09~18)', site: '본사 사무실', phone: '000-0000-0001',
      birthDate: '1982-05-14', address: '가상특별시 가상구 사무로 12 (가상)',
      edu: null, eduText: '', bg: null,
      memo: '가상 샘플 직원 — 급여·4대보험·연차 계산 테스트용'
    },
    {
      id: 'e2', name: '이영호', role: 'guard', duty: '일반경비(주간 교대)', status: '재직',
      hireDate: '2021-07-01', retireDate: '', insBase: 2560000, hourlyWage: 0,
      watchman: true, shift: '주간조(06~18)', site: '가상타워 지하주차장', phone: '000-0000-0002',
      birthDate: '1968-09-22', address: '가상특별시 가상구 경비로 3 (가상)',
      edu: { type: '신임교육', institution: '가상경비교육원', doneDate: '2021-06-18', certNo: '2021-경비-0412', nextDate: '2027-01-12' },
      bg: { consent: true, status: '결격사유 없음', requestedAt: '2021-06-14', checkedAt: '2021-06-22', memo: '최초 채용 시 조회 완료(가상)' },
      memo: '감시·단속적 근로 승인 가정'
    },
    {
      id: 'e3', name: '박성훈', role: 'guard', duty: '일반경비(야간 전담)', status: '재직',
      hireDate: '2023-04-10', retireDate: '', insBase: 2720000, hourlyWage: 0,
      watchman: true, shift: '야간조(18~06)', site: '가상타워 지하주차장', phone: '000-0000-0003',
      birthDate: '1971-02-08', address: '가상특별시 가상구 순찰로 8 (가상)',
      edu: { type: '신임교육', institution: '가상경비교육원', doneDate: '2023-03-28', certNo: '2023-경비-0188', nextDate: '2026-12-27' },
      bg: { consent: true, status: '결격사유 없음', requestedAt: '2023-04-03', checkedAt: '2023-04-11', memo: '' },
      memo: '직무교육 예정일 임박 샘플'
    },
    {
      id: 'e4', name: '최지훈', role: 'special', duty: '특수경비원(주간)', status: '재직',
      hireDate: '2024-09-02', retireDate: '', insBase: 3400000, hourlyWage: 0,
      watchman: true, shift: '주간(08~18)', site: '가상물류센터 정문', phone: '000-0000-0004',
      birthDate: '1979-12-01', address: '가상특별시 가상구 물류로 25 (가상)',
      edu: { type: '신임교육', institution: '가상특수경비교육원', doneDate: '2024-08-20', certNo: '2024-특수-0097', nextDate: '2027-05-20' },
      bg: { consent: false, status: '조회 요청', requestedAt: '2026-12-15', checkedAt: '', memo: '별지 제13호의6 동의서 제출 대기(가상)' },
      memo: '특수경비원 — 배치 전 배치신고 + 별지 제15호의2 병력신고 첨부'
    },
    {
      id: 'e5', name: '정수빈', role: 'parttime', duty: '단시간 사무(오전)', status: '재직',
      hireDate: '2025-02-03', retireDate: '', insBase: 1395000, hourlyWage: 12000,
      watchman: false, shift: '오전 4시간(09~13)', site: '본사 사무실', phone: '000-0000-0005',
      birthDate: '1996-11-02', address: '가상특별시 가상구 시민로 5 (가상)',
      edu: null, eduText: '', bg: null,
      memo: '가상 샘플 직원 — 단시간 근로'
    }
  ];

  var SAMPLE_PLACEMENTS = [
    {
      id: 'p1', empId: 'e3', site: '가상타워 지하주차장', kind: '일반경비', type: '배치',
      startDate: '2026-12-10', endDate: '2027-12-09', crowd: false, submitted: true,
      submittedDate: '2026-12-12', memo: '20일 이상 배치 — 배치 후 7일 이내 신고 완료(가상)'
    },
    {
      id: 'p2', empId: 'e4', site: '가상물류센터 정문', kind: '특수경비', type: '배치',
      startDate: '2026-12-24', endDate: '2027-06-30', crowd: false, submitted: false,
      submittedDate: '', memo: '특수경비원 — 배치 전까지 별지 제15호 + 별지 제15호의2(병력신고·개인정보 동의서) 제출'
    },
    {
      id: 'p3', empId: 'e2', site: '가상빌딩 주차장', kind: '일반경비', type: '배치폐지',
      startDate: '2025-01-02', endDate: '2026-12-28', crowd: false, submitted: false,
      submittedDate: '', memo: '계약 종료로 배치폐지 예정 — 폐지한 날부터 7일 이내 신고'
    }
  ];

  /* 법인카드·법인계좌 가상 샘플 거래내역 (16건: 2026년 12월 14건 + 11월 2건) */
  var SAMPLE_TRANSACTIONS = [
    { id: 't1', date: '2026-12-01', time: '09:10', merchant: '(주)가상오피스 문구', amount: 48000, kind: '카드', category: '', memo: '' },
    { id: 't2', date: '2026-12-02', time: '10:00', merchant: '가상타워 관리단', amount: 1250000, kind: '계좌', category: '', memo: '' },
    { id: 't3', date: '2026-12-03', time: '12:40', merchant: '가상김밥천국', amount: 36000, kind: '카드', category: '', memo: '' },
    { id: 't4', date: '2026-12-04', time: '17:30', merchant: '가상주유소', amount: 82000, kind: '카드', category: '', memo: '' },
    { id: 't5', date: '2026-12-05', time: '22:40', merchant: '가상포차', amount: 210000, kind: '카드', category: '', memo: '' },
    { id: 't6', date: '2026-12-07', time: '09:00', merchant: '가상텔레콤', amount: 66000, kind: '계좌', category: '', memo: '' },
    { id: 't7', date: '2026-12-08', time: '14:20', merchant: '가상안전피복', amount: 640000, kind: '카드', category: '', memo: '' },
    { id: 't8', date: '2026-12-09', time: '11:05', merchant: '4대보험 통합납부(가상)', amount: 1164000, kind: '계좌', category: '', memo: '' },
    { id: 't9', date: '2026-12-10', time: '09:30', merchant: '가상상사 카드결제', amount: 33000, kind: '카드', category: '', memo: '' },
    { id: 't10', date: '2026-12-11', time: '19:15', merchant: '가상할인마트', amount: 54300, kind: '카드', category: '', memo: '' },
    { id: 't11', date: '2026-12-12', time: '10:00', merchant: '가상세무사무소', amount: 300000, kind: '계좌', category: '', memo: '' },
    { id: 't12', date: '2026-12-15', time: '08:30', merchant: '가상하이패스 통행료', amount: 12400, kind: '카드', category: '', memo: '' },
    { id: 't13', date: '2026-12-18', time: '15:00', merchant: '가상프린터 토너', amount: 95000, kind: '카드', category: '', memo: '' },
    { id: 't14', date: '2026-12-20', time: '20:05', merchant: '가상회식 고깃집', amount: 165000, kind: '카드', category: '', memo: '' },
    { id: 't15', date: '2026-11-25', time: '10:10', merchant: '가상수도공사', amount: 72000, kind: '계좌', category: '', memo: '' },
    { id: 't16', date: '2026-11-10', time: '09:00', merchant: '4대보험 통합납부(가상)', amount: 1120000, kind: '계좌', category: '', memo: '' }
  ];

  /* 키워드 기반 자동 계정과목 분류 규칙 (위에서부터 먼저 일치하는 규칙 적용) */
  var CATEGORY_RULES = [
    { name: '급여', account: '급여', kw: ['급여', '월급', '인건비', '상여'] },
    { name: '4대보험', account: '복리후생비(4대보험)', kw: ['국민연금', '건강보험', '장기요양', '고용보험', '산재보험', '4대보험'] },
    { name: '식대·복리후생', account: '복리후생비', kw: ['식당', '김밥', '커피', '카페', '편의점', '마트', '식대', '복리후생', '약국', '분식', '빵집'] },
    { name: '차량·유류', account: '차량유지비', kw: ['주유', '오일', '세차', '정비', '주차', '하이패스', '통행료', '타이어', 'SK에너지', 'S-OIL'] },
    { name: '통신·인터넷', account: '통신비', kw: ['통신', '텔레콤', '인터넷', '핸드폰', '휴대폰', 'SKT', 'KT', 'LGU'] },
    { name: '임차료·관리비', account: '임차료·관리비', kw: ['관리비', '관리단', '월세', '임대', '전기', '가스', '수도', '한전', '도시가스'] },
    { name: '소모품·비품', account: '소모품비', kw: ['문구', '다이소', '사무용', '복사', '프린트', '토너', '잉크'] },
    { name: '경비피복·장비', account: '피복비·장비', kw: ['피복', '제복', '유니폼', '무전기', '손전등', '경비장비', 'CCTV', '호루라기', '안전화'] },
    { name: '세금·공과금', account: '세금과공과', kw: ['국세', '지방세', '세금', '홈택스', '위택스', '등기', '법원', '세무', '공과금'] },
    { name: '접대비', account: '접대비', kw: ['접대', '회식', '포차', '호프', '고깃집', '술집', '상차림'] },
    { name: '보험료', account: '보험료', kw: ['보험'] },
    { name: '광고·홍보', account: '광고선전비', kw: ['광고', '홍보', '현수막', '전단', '인쇄'] }
  ];

  var CATEGORIES = ['급여', '4대보험', '식대·복리후생', '차량·유류', '통신·인터넷', '임차료·관리비', '소모품·비품', '경비피복·장비', '세금·공과금', '접대비', '보험료', '광고·홍보', '미분류'];

  /* 회사 계약·인허가·보험·차량 만료일 D-Day 대장(가상 샘플 4건) */
  var SAMPLE_EXPIRIES = [
    { id: 'x1', title: '경비업 배상책임보험 갱신', category: '보험', dueDate: '2026-12-26', owner: '총무', memo: '경비업 허가 관련 가입 보험 — 보장 한도·담보·특약 갱신 견적 확인(가상 샘플)' },
    { id: 'x2', title: '업무용 차량 책임보험·정기검사', category: '차량', dueDate: '2027-01-04', owner: '총무', memo: '자동차보험 갱신 견적 2곳 비교, 정기검사 예약(가상 샘플)' },
    { id: 'x3', title: '사무실 임차계약 만료', category: '계약', dueDate: '2027-02-28', owner: '대표', memo: '재계약·이전 협의, 관리비 인상률 확인(가상 샘플)' },
    { id: 'x4', title: '경비업 허가 갱신', category: '인허가', dueDate: '2027-06-30', owner: '대표', memo: '관할 시·도경찰청 갱신 일정 — 허가증 유효기간·구비서류 확인(가상 샘플)' }
  ];
  var EXPIRY_CATEGORIES = ['보험', '인허가', '계약', '차량', '자산', '기타'];

  var PAYROLL_CHECKLIST_MONTHLY = [
    '급여대장(직원별 지급·공제 내역)',
    '급여명세서 사본 또는 교부 확인',
    '원천세 이행상황신고서(홈택스 제출본)',
    '4대보험 납부 내역(공단 고지·납부 영수증)',
    '법인카드 매출전표·세금계산서',
    '세금계산서 매출·매입 합계표',
    '법인 통장 거래내역(이체 확인용)',
    '신규 계약서 사본(입사·도급·임대차)',
    '경비원 배치신고서 사본(배치·배치폐지)',
    '유류비·주유 상세 내역',
    '접대비·복리후생 증빙(영수증)',
    '기타 영수증·비용 증빙(3만 원 초과 위주)'
  ];

  var HIRE_CHECKLIST = [
    { t: '근로계약서 2부 작성·교부 (근로기준법 제17조)', d: '임금·소정근로시간·휴일·연차 등 서면 명시 후 각 1부 보관' },
    { t: '4대보험 취득 신고 — 건강보험은 취득일부터 14일 이내', d: '국민연금·고용·산재는 사유 발생 달의 다음 달 15일까지 (4대사회보험 정보연계센터 통합 신고)' },
    { t: '보수월액(보험료 기준 소득) 신고', d: '입사 시 보수월액 확정 — [직원 명부]의 보수월액을 급여대장이 자동 연동' },
    { t: '경비원인 경우 신임교육 이수증 확인', d: '이수증 번호는 경비원 배치신고서(별지 제15호)에 기재' },
    { t: '경비원인 경우 범죄·성범죄 경력 조회', d: '별지 제13호의5 신청서 + 별지 제13호의6 동의서 + 경비업 허가증 사본 — 경찰민원24 접수' },
    { t: '경비원 배치신고', d: '20일 이상 배치·연장은 배치 후 7일 이내 / 특수경비원·집단민원 우려는 배치 전까지' },
    { t: '감시·단속적 근로 승인 검토(해당 시)', d: '주로 감시·단속 업무인 경비원은 고용노동부 승인 시 근로시간·휴일 규정 일부 적용 제외 — 가산수당 계산방식 확인' },
    { t: '임금명세서 교부 방식·급여계좌·비상연락처 등록', d: '매월 급여 지급 시 임금명세서 교부(근로기준법 제48조)' }
  ];

  var RETIRE_CHECKLIST = [
    { t: '퇴사일 확정 및 상실일 확인(상실일 = 퇴사일 다음 날)', d: '상실일을 퇴사일로 적지 않도록 주의' },
    { t: '4대보험 상실신고', d: '건강보험은 상실일부터 14일 이내 / 국민연금·고용·산재는 상실일이 속한 달의 다음 달 15일까지' },
    { t: '최종 급여·연차수당·퇴직금 정산', d: '연차수당은 미사용 연차 기준, 퇴직금은 1년 이상 근속 시 지급(확정급여형 기준)' },
    { t: '퇴직정산서·원천징수 영수증 발급', d: '퇴직소득 원천징수는 다음 달 10일까지 신고' },
    { t: '사직원(사직서) 접수 및 업무 인수인계서 확인', d: '서면 또는 전자 접수 — 사본 보관' },
    { t: '경비원인 경우 배치폐지 신고', d: '배치를 폐지한 날부터 7일 이내(예정일 폐지 시 제외) — 별지 제15호' },
    { t: '장비·피복·출입증 반납', d: '무전기·손전등·열쇠·출입카드 반납 확인' },
    { t: '개인정보 문서 파기·반환', d: '동의서·경력조회 문서 등 보관·파기 기준 확인' }
  ];

  var DOCS = [
    { id: 'contract', name: '표준 근로계약서 참고 초안', short: '근로계약서', icon: 'contract', desc: '근로기준법 제17조 필수 기재사항을 담은 현대적 A4 참고 초안' },
    { id: 'payslip', name: '급여명세서', short: '급여명세서', icon: 'receipt', desc: '근로기준법 제48조 필수 항목 · 급여대장 계산값과 자동 연동' },
    { id: 'employ', name: '재직증명서', short: '재직증명서', icon: 'idCard', desc: '재직 사실·기간·직무를 증명하는 A4 양식' },
    { id: 'career', name: '경력증명서', short: '경력증명서', icon: 'badge', desc: '입사일·퇴사일·담당업무를 담은 경력 증명 양식' },
    { id: 'placement', name: '경비원 배치·배치폐지 사전 준비표', short: '배치신고 준비표', icon: 'shield', desc: '별지 제15호 기재사항 정리 + 신고기한·첨부서류 점검' },
    { id: 'consent', name: '범죄·성범죄 경력 조회 본인 동의 요청 안내문', short: '경력조회 동의 안내', icon: 'police', desc: '별지 제13호의6 동의서 수령 전 대상자에게 보내는 안내문' },
    { id: 'expense', name: '지출결의서', short: '지출결의서', icon: 'wallet', desc: '지급처·금액·계정과목·증빙을 정리하는 A4 결의서' },
    { id: 'memo', name: '업무 기안서·품의서', short: '기안서·품의서', icon: 'pen', desc: '배경·내용·예상 비용·승인 요청을 담은 사내 기안 양식' },
    { id: 'retire', name: '퇴직 정산·사직 체크표', short: '퇴직 정산 체크표', icon: 'clipboard', desc: '상실신고 기한·퇴직금·배치폐지·장비 반납까지 한 장 점검' },
    { id: 'taxcover', name: '세무사 월말 자료 전달 커버시트', short: '세무사 커버시트', icon: 'folder', desc: '월말 전달 자료 12항목 체크 + 전달 메모 커버시트' }
  ];

  var COMPARE_COLS = ['항목', '기존 수기·엑셀', '단일 급여 SaaS', '경비정산 전용 앱', '엔터프라이즈 ERP', '소기업총무실'];
  var COMPARE_ROWS = [
    ['사용 방식', '시트·서류가 폴더마다 분산', '급여만 클라우드에서 처리', '현장 경비정산 중심', '인사·회계·생산 모듈 통합', '인사·급여·세무·경비업·문서를 한 화면에서'],
    ['비용 구조', '파일 관리·재입력 시간 비용', '월 구독(직원 수 비례)', '월 구독(현장·인원 비례)', '고액 구축·운영비', '무료 (설치 가능한 오프라인 PWA)'],
    ['직원·4대보험', '요율 검색 후 수기 계산', '급여 연동 자동 계산', '제한적', '모듈별 별도 설정', '보수월액 연동 부담금 계산 + 취득·상실 사전표'],
    ['급여·원천세', '수기 급여대장', '급여대장·명세서 중심', '미지원 다수', '급여 모듈 별도 계약', '감시·단속 토글 · 원천세 요약 · A4 급여명세서'],
    ['경비업(경찰서) 행정', '수첩·기억에 의존', '미지원', '현장 기록 중심', '별도 구축 필요', '배치신고 D-7/배치 전 · 경력조회 동의 · 교육 관리'],
    ['법인카드·통장 분류', '엑셀 수작업 분류', '미지원', '일부 카드 내역', '회계 모듈에서 처리', '키워드 자동분류 · 적격증빙 점검 · 분류 CSV'],
    ['세무 캘린더', '수첩·달력 알림', '일부 일정 안내', '미지원', '회계 모듈 일정', '연간 일정표 · 완료 체크 · 캘린더(.ics) 내려받기'],
    ['문서 양식', '구식 서식 파일 재사용', '일부 양식', '미지원', '별도 전자결재', '10종 자동 채움 A4 양식 · 인쇄·HTML·복사'],
    ['데이터 위치·설치', '내 PC 파일', '클라우드 서버', '클라우드 서버', '클라우드·온프레미스', '브라우저 localStorage · 외부 전송 0건 · 오프라인 PWA'],
    ['자동 신고·자동 연동', '불가(직접 제출)', '일부 자동 신고', '일부 연동', '유료 연동', '불가 — 공식 포털 직링크로 직접 제출(정직 고지)']
  ];

  var PORTALS = [
    { name: '국세청 홈택스', url: 'https://www.hometax.go.kr', desc: '원천세·부가세·법인세 신고·납부', icon: 'doc', group: '세무' },
    { name: '4대사회보험 정보연계센터', url: 'https://www.4insure.or.kr', desc: '취득·상실 신고, 4대보험 통합 민원', icon: 'shield', group: '4대보험' },
    { name: '국민연금공단', url: 'https://www.nps.or.kr', desc: '국민연금 가입·납부 확인', icon: 'coins', group: '4대보험' },
    { name: '국민건강보험공단', url: 'https://www.nhis.or.kr', desc: '보수월액·보수총액 신고, 자격 확인', icon: 'idCard', group: '4대보험' },
    { name: '근로복지공단', url: 'https://www.comwel.or.kr', desc: '고용·산재보험 신고·납부', icon: 'briefcase', group: '4대보험' },
    { name: '고용24(고용보험)', url: 'https://www.ei.go.kr', desc: '고용보험 피보험자격 신고', icon: 'users', group: '4대보험' },
    { name: '경찰민원24 — 경비원 배치신고', url: 'https://minwon24.police.go.kr/cvlcpt/cvlcptGdInfo.do?cvlcptId=MW-028', desc: '배치·배치폐지 신고 (별지 제15호)', icon: 'shieldCheck', group: '경비업' },
    { name: '경찰민원24 — 범죄경력조회', url: 'https://minwon24.police.go.kr/cvlcpt/cvlcptGdInfo.do?cvlcptId=MW-145', desc: '결격사유 확인 조회 민원 안내', icon: 'police', group: '경비업' },
    { name: '범죄경력회보서 발급시스템', url: 'https://crims.police.go.kr', desc: '본인 동의서 첨부 온라인 조회 신청', icon: 'search', group: '경비업' },
    { name: '정부24 — 경비원 배치신고 안내', url: 'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=13200000061&HighCtgCD=A08003', desc: '정부24 민원 안내', icon: 'building2', group: '경비업' },
    { name: '고용노동부', url: 'https://www.moel.go.kr', desc: '근로기준·노무 안내', icon: 'law', group: '노무' },
    { name: '국가법령정보센터', url: 'https://www.law.go.kr', desc: '경비업법·시행규칙 원문 확인', icon: 'book', group: '법령' },
    { name: '정부24', url: 'https://www.gov.kr', desc: '민원·증명서 발급 안내', icon: 'home', group: '기타' }
  ];

  /* AI 총무 체크 비서 — 원클릭 빠른 질문 칩 */
  var AI_CHIPS = [
    { label: '경비원 새로 뽑았어', q: '경비원 새로 뽑았어', icon: 'userPlus' },
    { label: '급여날 뭐 챙겨?', q: '급여날 뭐 챙겨?', icon: 'wallet' },
    { label: '부가세 신고 준비', q: '부가세 신고 준비', icon: 'receipt' },
    { label: '법인카드 미분류', q: '법인카드 미분류', icon: 'card' },
    { label: '경찰서 배치신고 기한', q: '경찰서 배치신고 기한', icon: 'shield' },
    { label: '4대보험 신고 기한', q: '4대보험 신고 기한', icon: 'users' }
  ];

  /* ---------------------------------------------------------------------
     자체 제작 3D 입체 인라인 SVG 아이콘 60종 (viewBox 0 0 48 48)
     그라데이션은 index.html 의 <defs> (id: sg-*) 를 참조합니다. 외부 자산 0건.
     --------------------------------------------------------------------- */
  var GLYPHS = {
    office: '<rect x="9" y="14" width="14" height="26" rx="3" fill="url(#sg-sky)"/><rect x="20" y="8" width="19" height="32" rx="3.5" fill="url(#sg-blue)"/><rect x="23" y="12" width="13" height="5" rx="2" fill="#fff" opacity=".35"/><rect x="12" y="19" width="4" height="5" rx="1.2" fill="#fff" opacity=".85"/><rect x="18" y="19" width="2.5" height="5" rx="1" fill="#fff" opacity=".7"/><rect x="12" y="27" width="4" height="5" rx="1.2" fill="#fff" opacity=".85"/><rect x="24" y="21" width="5" height="5" rx="1.4" fill="#fff" opacity=".9"/><rect x="31" y="21" width="5" height="5" rx="1.4" fill="#fff" opacity=".9"/><rect x="24" y="29" width="5" height="5" rx="1.4" fill="#fff" opacity=".9"/><rect x="31" y="29" width="5" height="5" rx="1.4" fill="#fff" opacity=".9"/><rect x="26.5" y="37" width="6" height="3" rx="1.2" fill="#fff" opacity=".8"/>',
    dashboard: '<rect x="7" y="8" width="15" height="13" rx="4" fill="url(#sg-blue)"/><rect x="26" y="8" width="15" height="13" rx="4" fill="url(#sg-gold)"/><rect x="7" y="25" width="15" height="15" rx="4" fill="url(#sg-emerald)"/><rect x="26" y="25" width="15" height="15" rx="4" fill="url(#sg-coral)"/><rect x="10" y="11" width="7" height="3" rx="1.5" fill="#fff" opacity=".45"/><rect x="29" y="11" width="7" height="3" rx="1.5" fill="#fff" opacity=".45"/><rect x="10" y="28" width="7" height="3" rx="1.5" fill="#fff" opacity=".45"/><rect x="29" y="28" width="7" height="3" rx="1.5" fill="#fff" opacity=".45"/>',
    users: '<circle cx="17" cy="18" r="6.5" fill="url(#sg-blue)"/><circle cx="33" cy="20" r="5.2" fill="url(#sg-sky)"/><path d="M5 39c0-7 5.4-11 12-11s12 4 12 11z" fill="url(#sg-blue)"/><path d="M27 39c0-5 3.2-8.2 7-8.2 4 0 7.6 2.6 8.4 8.2z" fill="url(#sg-sky)"/><ellipse cx="15" cy="15.5" rx="3" ry="1.8" fill="#fff" opacity=".4"/><ellipse cx="31.5" cy="18" rx="2.2" ry="1.3" fill="#fff" opacity=".45"/>',
    userPlus: '<circle cx="20" cy="18" r="7" fill="url(#sg-blue)"/><path d="M6 40c0-7.6 6-12 14-12s14 4.4 14 12z" fill="url(#sg-blue)"/><ellipse cx="18" cy="15" rx="3.2" ry="2" fill="#fff" opacity=".4"/><circle cx="37" cy="15" r="8" fill="url(#sg-emerald)"/><path d="M37 10.5v9M32.5 15h9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
    userMinus: '<circle cx="20" cy="18" r="7" fill="url(#sg-slate)"/><path d="M6 40c0-7.6 6-12 14-12s14 4.4 14 12z" fill="url(#sg-slate)"/><ellipse cx="18" cy="15" rx="3.2" ry="2" fill="#fff" opacity=".4"/><circle cx="37" cy="15" r="8" fill="url(#sg-coral)"/><path d="M32.5 15h9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
    wallet: '<rect x="6" y="14" width="36" height="26" rx="6" fill="url(#sg-blue)"/><rect x="9" y="16" width="26" height="8" rx="4" fill="#fff" opacity=".25"/><path d="M6 20c0-5 3-8 8-8h20c1.5 0 2.5 1.5 1 3l-4 5z" fill="url(#sg-sky)"/><rect x="29" y="23" width="13" height="9" rx="4" fill="url(#sg-gold)"/><circle cx="35" cy="27.5" r="2.2" fill="#fff" opacity=".9"/>',
    card: '<rect x="5" y="11" width="38" height="26" rx="6" fill="url(#sg-violet)"/><rect x="8" y="13" width="26" height="7" rx="3.5" fill="#fff" opacity=".25"/><rect x="5" y="19" width="38" height="5.5" fill="#0b1b3f" opacity=".55"/><rect x="10" y="29" width="10" height="3.4" rx="1.7" fill="#fff" opacity=".8"/><circle cx="35" cy="30.5" r="3.4" fill="url(#sg-gold)"/><circle cx="30" cy="30.5" r="3.4" fill="#fff" opacity=".55"/>',
    receipt: '<path d="M11 6h26a3 3 0 0 1 3 3v31l-4-3-4 3-4-3-4 3-4-3-4 3V9a3 3 0 0 1 3-3z" fill="url(#sg-gold)"/><path d="M14 8h18l2 3H12z" fill="#fff" opacity=".35"/><rect x="16" y="15" width="16" height="3" rx="1.5" fill="#fff" opacity=".9"/><rect x="16" y="21" width="12" height="2.6" rx="1.3" fill="#fff" opacity=".75"/><rect x="16" y="26.5" width="14" height="2.6" rx="1.3" fill="#fff" opacity=".75"/><rect x="16" y="32" width="9" height="2.6" rx="1.3" fill="#fff" opacity=".75"/>',
    calendar: '<rect x="6" y="9" width="36" height="33" rx="6" fill="#fff"/><rect x="6" y="9" width="36" height="33" rx="6" fill="url(#sg-sky)" opacity=".25"/><path d="M6 16a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v4H6z" fill="url(#sg-coral)"/><rect x="14" y="5" width="4" height="8" rx="2" fill="url(#sg-navy)"/><rect x="30" y="5" width="4" height="8" rx="2" fill="url(#sg-navy)"/><rect x="11" y="14" width="10" height="2.6" rx="1.3" fill="#fff" opacity=".7"/><rect x="12" y="25" width="6" height="6" rx="2" fill="url(#sg-blue)"/><rect x="21" y="25" width="6" height="6" rx="2" fill="url(#sg-blue)" opacity=".55"/><rect x="30" y="25" width="6" height="6" rx="2" fill="url(#sg-blue)" opacity=".55"/><rect x="12" y="33" width="6" height="5" rx="2" fill="url(#sg-blue)" opacity=".55"/><rect x="21" y="33" width="6" height="5" rx="2" fill="url(#sg-gold)"/>',
    clock: '<circle cx="24" cy="24" r="18" fill="url(#sg-sky)"/><circle cx="24" cy="24" r="14" fill="#fff" opacity=".92"/><circle cx="24" cy="24" r="13" fill="none" stroke="url(#sg-blue)" stroke-width="2.4"/><path d="M24 15v9l6 4" stroke="url(#sg-navy)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="24" cy="24" r="2.4" fill="url(#sg-coral)"/><ellipse cx="17" cy="14" rx="5" ry="2.5" fill="#fff" opacity=".55" transform="rotate(-30 17 14)"/>',
    alert: '<path d="M24 6l19 33a3 3 0 0 1-2.6 4.5H7.6A3 3 0 0 1 5 39z" fill="url(#sg-gold)"/><path d="M24 8l6 10H18z" fill="#fff" opacity=".3"/><rect x="21.6" y="19" width="4.8" height="12" rx="2.4" fill="#fff"/><circle cx="24" cy="36" r="2.8" fill="#fff"/>',
    checkCircle: '<circle cx="24" cy="24" r="18" fill="url(#sg-emerald)"/><circle cx="24" cy="24" r="13.5" fill="#fff" opacity=".18"/><path d="M15 24.5l6 6.5 12-13" stroke="#fff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><ellipse cx="18" cy="13" rx="6" ry="3" fill="#fff" opacity=".35" transform="rotate(-25 18 13)"/>',
    link: '<circle cx="24" cy="24" r="18" fill="url(#sg-blue)" opacity=".2"/><path d="M20 28l8-8" stroke="url(#sg-blue)" stroke-width="4" stroke-linecap="round"/><path d="M17 31a7 7 0 0 1 0-10l4-4a7 7 0 0 1 10 10" stroke="url(#sg-blue)" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M31 17a7 7 0 0 1 0 10l-4 4a7 7 0 0 1-10-10" stroke="url(#sg-emerald)" stroke-width="4" stroke-linecap="round" fill="none"/>',
    download: '<circle cx="24" cy="24" r="19" fill="url(#sg-blue)"/><circle cx="24" cy="20" r="14" fill="#fff" opacity=".15"/><path d="M24 12v16M17 22l7 7 7-7" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="14" y="32" width="20" height="4" rx="2" fill="#fff" opacity=".9"/>',
    upload: '<circle cx="24" cy="24" r="19" fill="url(#sg-emerald)"/><path d="M24 32V16M17 23l7-7 7 7" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="14" y="11" width="20" height="4" rx="2" fill="#fff" opacity=".0"/>',
    print: '<rect x="8" y="18" width="32" height="18" rx="5" fill="url(#sg-navy)"/><rect x="13" y="8" width="22" height="12" rx="3" fill="url(#sg-sky)"/><rect x="13" y="28" width="22" height="14" rx="3" fill="#fff"/><rect x="16" y="31" width="16" height="2.4" rx="1.2" fill="url(#sg-blue)" opacity=".65"/><rect x="16" y="35" width="11" height="2.4" rx="1.2" fill="url(#sg-blue)" opacity=".45"/><circle cx="35" cy="23" r="2" fill="url(#sg-emerald)"/>',
    copy: '<rect x="15" y="13" width="25" height="28" rx="5" fill="url(#sg-sky)"/><rect x="8" y="7" width="25" height="28" rx="5" fill="url(#sg-blue)"/><rect x="11" y="9" width="16" height="6" rx="3" fill="#fff" opacity=".25"/><rect x="13" y="19" width="15" height="2.8" rx="1.4" fill="#fff" opacity=".85"/><rect x="13" y="25" width="11" height="2.8" rx="1.4" fill="#fff" opacity=".65"/>',
    share: '<circle cx="35" cy="11" r="6" fill="url(#sg-blue)"/><circle cx="12" cy="24" r="6" fill="url(#sg-emerald)"/><circle cx="35" cy="37" r="6" fill="url(#sg-gold)"/><path d="M17 21l13-7M17 27l13 7" stroke="url(#sg-blue)" stroke-width="3.4" stroke-linecap="round"/>',
    sparkle: '<path d="M22 5l4.6 11.8L38 21l-11.4 4.2L22 37l-4.6-11.8L6 21l11.4-4.2z" fill="url(#sg-gold)"/><path d="M37 28l2.2 5.6L45 36l-5.8 2.4L37 44l-2.2-5.6L29 36l5.8-2.4z" fill="url(#sg-coral)"/><path d="M22 8l2.4 6H19z" fill="#fff" opacity=".4"/>',
    chart: '<rect x="8" y="26" width="8" height="16" rx="3" fill="url(#sg-sky)"/><rect x="20" y="18" width="8" height="24" rx="3" fill="url(#sg-blue)"/><rect x="32" y="9" width="8" height="33" rx="3" fill="url(#sg-emerald)"/><rect x="10" y="28" width="2.5" height="6" rx="1" fill="#fff" opacity=".5"/><rect x="22" y="20" width="2.5" height="6" rx="1" fill="#fff" opacity=".5"/><rect x="34" y="11" width="2.5" height="6" rx="1" fill="#fff" opacity=".5"/>',
    donut: '<circle cx="24" cy="24" r="15" fill="none" stroke="url(#sg-sky)" stroke-width="8"/><path d="M24 9a15 15 0 0 1 13 7.5l-13 7.5z" fill="url(#sg-blue)"/><path d="M37 16.5A15 15 0 0 1 25 39l-1-15z" fill="url(#sg-emerald)"/><path d="M25 39A15 15 0 0 1 9 24l15 0z" fill="url(#sg-gold)"/><circle cx="24" cy="24" r="6" fill="#fff"/>',
    building2: '<rect x="12" y="6" width="24" height="36" rx="4" fill="url(#sg-navy)"/><rect x="15" y="8" width="10" height="6" rx="2" fill="#fff" opacity=".25"/><rect x="17" y="18" width="5" height="5" rx="1.4" fill="url(#sg-sky)"/><rect x="26" y="18" width="5" height="5" rx="1.4" fill="url(#sg-sky)"/><rect x="17" y="27" width="5" height="5" rx="1.4" fill="url(#sg-sky)"/><rect x="26" y="27" width="5" height="5" rx="1.4" fill="url(#sg-sky)"/><rect x="21" y="36" width="6" height="6" rx="1.4" fill="url(#sg-gold)"/>',
    shield: '<path d="M24 5l16 6v11c0 10-6.4 17-16 21-9.6-4-16-11-16-21V11z" fill="url(#sg-emerald)"/><path d="M24 5l-16 6v11c0 3 .6 5.8 1.7 8.3C13 22 20 15 24 5z" fill="#fff" opacity=".22"/><path d="M16 24.5l5.5 5.5L32 18" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    shieldCheck: '<path d="M24 5l16 6v11c0 10-6.4 17-16 21-9.6-4-16-11-16-21V11z" fill="url(#sg-blue)"/><path d="M24 5l-16 6v11c0 3 .6 5.8 1.7 8.3C13 22 20 15 24 5z" fill="#fff" opacity=".22"/><circle cx="24" cy="23" r="9" fill="#fff" opacity=".95"/><path d="M19.5 23.5l3.2 3.4 6-6.6" stroke="url(#sg-emerald)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    police: '<path d="M24 4l18 7v12c0 10-7 17-18 21C13 40 6 33 6 23V11z" fill="url(#sg-navy)"/><path d="M24 4l-18 7v12c0 3.5.7 6.6 2 9.3C12.5 23 19.5 14 24 4z" fill="#fff" opacity=".18"/><path d="M24 13l3.2 6.6 7.3 1-5.3 5.1 1.3 7.2L24 29.5l-6.5 3.4 1.3-7.2-5.3-5.1 7.3-1z" fill="url(#sg-gold)"/><circle cx="24" cy="23" r="3" fill="#fff" opacity=".85"/>',
    siren: '<path d="M11 24c0-8 5.5-13 13-13s13 5 13 13z" fill="url(#sg-coral)"/><path d="M16 24c0-5 3-9 8-9v9z" fill="#fff" opacity=".3"/><rect x="7" y="24" width="34" height="8" rx="4" fill="url(#sg-blue)"/><rect x="12" y="34" width="24" height="6" rx="3" fill="url(#sg-navy)"/><path d="M24 5v4M8 14l3 2M40 14l-3 2" stroke="url(#sg-gold)" stroke-width="3" stroke-linecap="round"/>',
    idCard: '<rect x="5" y="10" width="38" height="28" rx="6" fill="url(#sg-blue)"/><rect x="8" y="12" width="24" height="8" rx="4" fill="#fff" opacity=".22"/><circle cx="16" cy="24" r="5.5" fill="#fff"/><path d="M8 35c0-4 3.6-6 8-6s8 2 8 6z" fill="#fff" opacity=".92"/><rect x="28" y="20" width="11" height="3" rx="1.5" fill="#fff" opacity=".9"/><rect x="28" y="26" width="8" height="3" rx="1.5" fill="#fff" opacity=".65"/><rect x="28" y="32" width="10" height="3" rx="1.5" fill="url(#sg-gold)"/>',
    contract: '<path d="M11 6h20l8 8v28a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="url(#sg-sky)"/><path d="M31 6l8 8h-8z" fill="url(#sg-blue)"/><rect x="14" y="21" width="18" height="3" rx="1.5" fill="url(#sg-navy)" opacity=".7"/><rect x="14" y="27" width="14" height="2.6" rx="1.3" fill="url(#sg-navy)" opacity=".45"/><rect x="14" y="32.5" width="16" height="2.6" rx="1.3" fill="url(#sg-navy)" opacity=".45"/><path d="M15 40c3-4 6 2 9-2 2-2 4 0 6-2" stroke="url(#sg-blue)" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
    pen: '<path d="M9 37l3-9L32 8a4.2 4.2 0 0 1 6 6L18 34z" fill="url(#sg-gold)"/><path d="M32 8a4.2 4.2 0 0 1 6 6l-3 3-6-6z" fill="url(#sg-blue)"/><path d="M9 37l3-9 6 6z" fill="url(#sg-navy)"/><path d="M12 28l8 8" stroke="#fff" stroke-width="2" opacity=".6"/>',
    coins: '<ellipse cx="24" cy="15" rx="14" ry="6" fill="url(#sg-gold)"/><path d="M10 15v8c0 3.3 6.3 6 14 6s14-2.7 14-6v-8" fill="url(#sg-orange)"/><ellipse cx="24" cy="23" rx="14" ry="6" fill="url(#sg-gold)"/><path d="M10 23v8c0 3.3 6.3 6 14 6s14-2.7 14-6v-8" fill="url(#sg-orange)"/><ellipse cx="24" cy="31" rx="14" ry="6" fill="url(#sg-gold)"/><ellipse cx="20" cy="12.5" rx="6" ry="2" fill="#fff" opacity=".45"/>',
    calculator: '<rect x="9" y="5" width="30" height="38" rx="6" fill="url(#sg-navy)"/><rect x="13" y="9" width="22" height="8" rx="2.5" fill="url(#sg-sky)"/><rect x="13" y="21" width="5" height="5" rx="1.6" fill="#fff" opacity=".85"/><rect x="21.5" y="21" width="5" height="5" rx="1.6" fill="#fff" opacity=".85"/><rect x="30" y="21" width="5" height="5" rx="1.6" fill="url(#sg-gold)"/><rect x="13" y="29" width="5" height="5" rx="1.6" fill="#fff" opacity=".85"/><rect x="21.5" y="29" width="5" height="5" rx="1.6" fill="#fff" opacity=".85"/><rect x="30" y="29" width="5" height="10" rx="1.6" fill="url(#sg-gold)"/><rect x="13" y="37" width="13.5" height="3" rx="1.5" fill="#fff" opacity=".85"/>',
    arrowRight: '<circle cx="24" cy="24" r="18" fill="url(#sg-blue)"/><path d="M15 24h18M26 16l8 8-8 8" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    plus: '<circle cx="24" cy="24" r="18" fill="url(#sg-emerald)"/><path d="M24 14v20M14 24h20" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/>',
    trash: '<path d="M13 15h22l-2 24a4 4 0 0 1-4 3.6H19a4 4 0 0 1-4-3.6z" fill="url(#sg-coral)"/><rect x="10" y="9" width="28" height="6" rx="3" fill="url(#sg-navy)"/><rect x="19" y="5" width="10" height="5" rx="2" fill="url(#sg-navy)"/><rect x="20" y="20" width="3" height="15" rx="1.5" fill="#fff" opacity=".6"/><rect x="26" y="20" width="3" height="15" rx="1.5" fill="#fff" opacity=".6"/>',
    refresh: '<path d="M38 24a14 14 0 1 1-4.1-9.9" stroke="url(#sg-blue)" stroke-width="4.4" stroke-linecap="round" fill="none"/><path d="M38 8v9h-9" stroke="url(#sg-blue)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="24" cy="24" r="4.5" fill="url(#sg-gold)"/>',
    lock: '<rect x="10" y="21" width="28" height="21" rx="6" fill="url(#sg-navy)"/><path d="M16 21v-5a8 8 0 0 1 16 0v5" stroke="url(#sg-sky)" stroke-width="4.4" fill="none" stroke-linecap="round"/><circle cx="24" cy="30" r="3.4" fill="url(#sg-gold)"/><rect x="22.4" y="31" width="3.2" height="6" rx="1.6" fill="url(#sg-gold)"/>',
    bell: '<path d="M10 34c3-2.6 4-6 4-11a10 10 0 0 1 20 0c0 5 1 8.4 4 11z" fill="url(#sg-gold)"/><rect x="8" y="34" width="32" height="5" rx="2.5" fill="url(#sg-navy)"/><circle cx="24" cy="42" r="3.6" fill="url(#sg-orange)"/><path d="M24 8v5" stroke="url(#sg-navy)" stroke-width="3.4" stroke-linecap="round"/><path d="M16 24c0-4 2-7 5-8" stroke="#fff" stroke-width="2.4" opacity=".55" fill="none" stroke-linecap="round"/>',
    book: '<path d="M6 9a4 4 0 0 1 4-4h13v36H10a4 4 0 0 1-4-4z" fill="url(#sg-blue)"/><path d="M42 9a4 4 0 0 0-4-4H25v36h13a4 4 0 0 0 4-4z" fill="url(#sg-sky)"/><rect x="10" y="12" width="9" height="2.6" rx="1.3" fill="#fff" opacity=".6"/><rect x="29" y="12" width="9" height="2.6" rx="1.3" fill="url(#sg-navy)" opacity=".4"/><rect x="29" y="19" width="7" height="2.6" rx="1.3" fill="url(#sg-navy)" opacity=".3"/>',
    law: '<path d="M8 38h32v5H8z" fill="url(#sg-navy)"/><path d="M10 34h28v4H10z" fill="url(#sg-blue)"/><rect x="22" y="14" width="4" height="22" fill="url(#sg-gold)"/><path d="M10 18l16-8 16 8z" fill="url(#sg-gold)"/><circle cx="24" cy="14" r="3" fill="url(#sg-coral)"/>',
    briefcase: '<rect x="7" y="16" width="34" height="24" rx="6" fill="url(#sg-blue)"/><rect x="10" y="18" width="26" height="8" rx="4" fill="#fff" opacity=".22"/><path d="M18 16v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4" stroke="url(#sg-navy)" stroke-width="3.4" fill="none"/><rect x="20" y="25" width="8" height="6" rx="2" fill="url(#sg-gold)"/><rect x="7" y="27" width="34" height="2.4" fill="#fff" opacity=".25"/>',
    clipboard: '<rect x="10" y="8" width="28" height="35" rx="5" fill="url(#sg-gold)"/><rect x="12" y="10" width="16" height="6" rx="3" fill="#fff" opacity=".3"/><rect x="17" y="4" width="14" height="8" rx="3.5" fill="url(#sg-navy)"/><rect x="15" y="20" width="18" height="2.8" rx="1.4" fill="#fff" opacity=".9"/><rect x="15" y="26" width="13" height="2.8" rx="1.4" fill="#fff" opacity=".75"/><rect x="15" y="32" width="16" height="2.8" rx="1.4" fill="#fff" opacity=".75"/>',
    folder: '<path d="M5 12a4 4 0 0 1 4-4h9l4 5h13a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="url(#sg-gold)"/><path d="M5 18h38v22a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="url(#sg-orange)" opacity=".75"/><rect x="10" y="21" width="20" height="3.4" rx="1.7" fill="#fff" opacity=".45"/>',
    search: '<circle cx="21" cy="21" r="12" fill="url(#sg-sky)"/><circle cx="21" cy="21" r="8" fill="#fff" opacity=".65"/><path d="M30 30l11 11" stroke="url(#sg-blue)" stroke-width="5.4" stroke-linecap="round"/><path d="M15 17a7 7 0 0 1 5-5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>',
    bulb: '<path d="M24 5a13 13 0 0 0-8 23.2c1.4 1.1 2 2.6 2 4.3v1.5h12v-1.5c0-1.7.6-3.2 2-4.3A13 13 0 0 0 24 5z" fill="url(#sg-gold)"/><rect x="18" y="35" width="12" height="4" rx="2" fill="url(#sg-navy)"/><rect x="20" y="40" width="8" height="3.4" rx="1.7" fill="url(#sg-navy)"/><path d="M16 20c0-4 3-7 6-8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>',
    megaphone: '<path d="M7 20v8a3 3 0 0 0 3 3h5l14 9V8L15 17h-5a3 3 0 0 0-3 3z" fill="url(#sg-coral)"/><path d="M11 22h6l10-7v18l-10-7h-6z" fill="#fff" opacity=".25"/><path d="M36 16c3 3 3 13 0 16" stroke="url(#sg-blue)" stroke-width="3.6" fill="none" stroke-linecap="round"/><rect x="12" y="31" width="6" height="10" rx="3" fill="url(#sg-navy)" transform="rotate(-12 15 36)"/>',
    send: '<path d="M6 22L42 7 28 42l-7-15z" fill="url(#sg-blue)"/><path d="M21 27L42 7 12 18z" fill="#fff" opacity=".3"/><path d="M21 27L28 42" stroke="url(#sg-navy)" stroke-width="2.4" opacity=".4"/>',
    save: '<path d="M7 9a3 3 0 0 1 3-3h22l9 9v24a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" fill="url(#sg-emerald)"/><rect x="14" y="7" width="18" height="11" rx="2.5" fill="url(#sg-sky)"/><rect x="14" y="27" width="20" height="14" rx="3" fill="#fff"/><rect x="18" y="31" width="12" height="2.6" rx="1.3" fill="url(#sg-navy)" opacity=".45"/><rect x="18" y="35.5" width="8" height="2.6" rx="1.3" fill="url(#sg-navy)" opacity=".3"/>',
    cloudOff: '<path d="M13 33a8 8 0 0 1-1-15.9A12 12 0 0 1 34 15a8 8 0 0 1 3 15.4" fill="url(#sg-slate)"/><path d="M8 8l32 32" stroke="url(#sg-coral)" stroke-width="4.4" stroke-linecap="round"/><rect x="12" y="34" width="24" height="5" rx="2.5" fill="url(#sg-slate)"/>',
    wifiOff: '<path d="M8 18a23 23 0 0 1 32 0M14 25a14 14 0 0 1 20 0M19 32a7 7 0 0 1 10 0" stroke="url(#sg-slate)" stroke-width="4.2" fill="none" stroke-linecap="round"/><circle cx="24" cy="39" r="3.2" fill="url(#sg-slate)"/><path d="M8 8l32 32" stroke="url(#sg-coral)" stroke-width="4.4" stroke-linecap="round"/>',
    hourglass: '<rect x="12" y="5" width="24" height="5" rx="2.5" fill="url(#sg-navy)"/><rect x="12" y="38" width="24" height="5" rx="2.5" fill="url(#sg-navy)"/><path d="M14 10h20c0 8-6 10-10 14 4 4 10 6 10 14H14c0-8 6-10 10-14-4-4-10-6-10-14z" fill="url(#sg-sky)"/><path d="M17 36c1-5 4-7 7-9 3 2 6 4 7 9z" fill="url(#sg-gold)"/><path d="M18 14c1 4 3 6 6 8" stroke="#fff" stroke-width="2.4" opacity=".6" fill="none"/>',
    target: '<circle cx="24" cy="24" r="18" fill="url(#sg-coral)"/><circle cx="24" cy="24" r="12.5" fill="#fff"/><circle cx="24" cy="24" r="8" fill="url(#sg-blue)"/><circle cx="24" cy="24" r="3.6" fill="#fff"/><ellipse cx="17" cy="11" rx="6" ry="2.6" fill="#fff" opacity=".35" transform="rotate(-28 17 11)"/>',
    mobile: '<rect x="13" y="4" width="22" height="40" rx="6" fill="url(#sg-navy)"/><rect x="16" y="8" width="16" height="28" rx="3" fill="url(#sg-sky)"/><rect x="20" y="5" width="8" height="2" rx="1" fill="url(#sg-slate)"/><circle cx="24" cy="39.5" r="2" fill="url(#sg-gold)"/><rect x="19" y="13" width="8" height="2.4" rx="1.2" fill="url(#sg-blue)" opacity=".65"/><rect x="19" y="18" width="10" height="2.4" rx="1.2" fill="url(#sg-blue)" opacity=".4"/>',
    mail: '<rect x="6" y="12" width="36" height="26" rx="6" fill="url(#sg-sky)"/><path d="M8 15l16 12 16-12" stroke="url(#sg-blue)" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="37" cy="14" r="5" fill="url(#sg-coral)"/>',
    info: '<circle cx="24" cy="24" r="18" fill="url(#sg-blue)"/><circle cx="24" cy="24" r="13" fill="#fff" opacity=".16"/><circle cx="24" cy="15.5" r="2.8" fill="#fff"/><rect x="21.4" y="21" width="5.2" height="14" rx="2.6" fill="#fff"/>',
    edit: '<rect x="8" y="8" width="28" height="28" rx="6" fill="url(#sg-sky)"/><path d="M14 30l2.5-7L31 8.5a3.6 3.6 0 0 1 5 5L21.5 28z" fill="url(#sg-blue)"/><path d="M14 30l2.5-7 4.5 4.5z" fill="url(#sg-navy)"/>',
    star: '<path d="M24 5l5.8 11.8 13 1.9-9.4 9.2 2.2 13L24 34.8 12.4 41l2.2-13-9.4-9.2 13-1.9z" fill="url(#sg-gold)"/><path d="M24 9l3.6 7.4 8 1.2-5.4 5.6" stroke="#fff" stroke-width="2.4" fill="none" opacity=".6" stroke-linecap="round"/>',
    home: '<path d="M6 22L24 7l18 15v17a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="url(#sg-blue)"/><path d="M6 22L24 7l7 5.8L24 18z" fill="#fff" opacity=".22"/><rect x="19" y="27" width="10" height="16" rx="3" fill="url(#sg-gold)"/><rect x="30" y="27" width="7" height="7" rx="2" fill="#fff" opacity=".85"/>',
    truck: '<rect x="5" y="15" width="22" height="17" rx="4" fill="url(#sg-blue)"/><path d="M27 20h8l5 6v6H27z" fill="url(#sg-sky)"/><rect x="31" y="22" width="6" height="5" rx="1.5" fill="#fff" opacity=".7"/><circle cx="14" cy="34" r="5" fill="url(#sg-navy)"/><circle cx="14" cy="34" r="2.2" fill="#fff"/><circle cx="33" cy="34" r="5" fill="url(#sg-navy)"/><circle cx="33" cy="34" r="2.2" fill="#fff"/>',
    flag: '<rect x="10" y="5" width="4.4" height="38" rx="2.2" fill="url(#sg-navy)"/><path d="M15 8h24l-6 9 6 9H15z" fill="url(#sg-coral)"/><path d="M15 8h12l-3 4.5 3 4.5H15z" fill="#fff" opacity=".25"/>',
    badge: '<circle cx="24" cy="19" r="12" fill="url(#sg-gold)"/><circle cx="24" cy="19" r="8" fill="#fff" opacity=".35"/><path d="M16 29l-4 15 12-6 12 6-4-15-8 4z" fill="url(#sg-blue)"/><path d="M24 12l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" fill="#fff"/>',
    list: '<rect x="8" y="10" width="32" height="28" rx="6" fill="url(#sg-sky)"/><circle cx="15" cy="18" r="2.4" fill="url(#sg-blue)"/><circle cx="15" cy="24" r="2.4" fill="url(#sg-emerald)"/><circle cx="15" cy="30" r="2.4" fill="url(#sg-gold)"/><rect x="21" y="16.5" width="14" height="3" rx="1.5" fill="url(#sg-navy)" opacity=".6"/><rect x="21" y="22.5" width="14" height="3" rx="1.5" fill="url(#sg-navy)" opacity=".45"/><rect x="21" y="28.5" width="10" height="3" rx="1.5" fill="url(#sg-navy)" opacity=".45"/>',
    eye: '<path d="M4 24s7-12 20-12 20 12 20 12-7 12-20 12S4 24 4 24z" fill="url(#sg-sky)"/><circle cx="24" cy="24" r="8" fill="url(#sg-blue)"/><circle cx="24" cy="24" r="3.6" fill="#fff"/><circle cx="27" cy="21" r="1.6" fill="#fff" opacity=".85"/>',
    key: '<circle cx="16" cy="23" r="10" fill="url(#sg-gold)"/><circle cx="16" cy="23" r="4.5" fill="url(#sg-navy)"/><path d="M23 26l16 16M33 36l4-4M28 31l3.5-3.5" stroke="url(#sg-gold)" stroke-width="4.4" stroke-linecap="round"/>',
    menu: '<rect x="8" y="11" width="32" height="5" rx="2.5" fill="url(#sg-blue)"/><rect x="8" y="21.5" width="24" height="5" rx="2.5" fill="url(#sg-sky)"/><rect x="8" y="32" width="28" height="5" rx="2.5" fill="url(#sg-blue)"/>',
    mic: '<rect x="19" y="4" width="10" height="23" rx="5" fill="url(#sg-blue)"/><ellipse cx="22" cy="11" rx="2.2" ry="3.4" fill="#fff" opacity=".4"/><path d="M13.5 23a10.5 10.5 0 0 0 21 0" stroke="url(#sg-navy)" stroke-width="3.6" fill="none" stroke-linecap="round"/><rect x="22.2" y="31.5" width="3.6" height="8" rx="1.8" fill="url(#sg-navy)"/><rect x="15.5" y="39" width="17" height="4.4" rx="2.2" fill="url(#sg-gold)"/><path d="M20 8.5v6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>',
    doc: '<path d="M11 5h18l9 9v27a3.5 3.5 0 0 1-3.5 3.5h-23A3.5 3.5 0 0 1 8 41V8.5A3.5 3.5 0 0 1 11.5 5z" fill="url(#sg-blue)"/><path d="M29 5l9 9h-9z" fill="url(#sg-sky)"/><rect x="14" y="20" width="20" height="3.2" rx="1.6" fill="#fff" opacity=".9"/><rect x="14" y="27" width="15" height="3" rx="1.5" fill="#fff" opacity=".7"/><rect x="14" y="33.5" width="18" height="3" rx="1.5" fill="#fff" opacity=".7"/>',
    docs: '<path d="M8 10h16l6 6v20a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z" fill="url(#sg-gold)"/><path d="M21 10l9 9h-9z" fill="#fff" opacity=".5"/><path d="M18 22h17l6 6v20a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3z" fill="url(#sg-blue)"/><rect x="20" y="31" width="14" height="2.8" rx="1.4" fill="#fff" opacity=".9"/><rect x="20" y="37" width="10" height="2.8" rx="1.4" fill="#fff" opacity=".7"/>',
    robot: '<rect x="9" y="12" width="30" height="24" rx="8" fill="url(#sg-sky)"/><rect x="12" y="14" width="22" height="8" rx="4" fill="#fff" opacity=".35"/><circle cx="18" cy="24" r="3.4" fill="url(#sg-navy)"/><circle cx="30" cy="24" r="3.4" fill="url(#sg-navy)"/><circle cx="19" cy="23" r="1.2" fill="#fff"/><circle cx="31" cy="23" r="1.2" fill="#fff"/><rect x="19" y="30" width="10" height="2.8" rx="1.4" fill="url(#sg-navy)" opacity=".7"/><path d="M24 12V7" stroke="url(#sg-navy)" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="6" r="3" fill="url(#sg-coral)"/><rect x="3" y="20" width="5" height="9" rx="2.5" fill="url(#sg-blue)"/><rect x="40" y="20" width="5" height="9" rx="2.5" fill="url(#sg-blue)"/>',
    scales: '<rect x="22.5" y="10" width="3.4" height="30" rx="1.7" fill="url(#sg-gold)"/><rect x="12" y="39" width="24" height="4" rx="2" fill="url(#sg-navy)"/><path d="M10 14h28" stroke="url(#sg-navy)" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="11" r="3.6" fill="url(#sg-blue)"/><path d="M10 16l-6 12h12z" fill="url(#sg-sky)"/><path d="M38 16l-6 12h12z" fill="url(#sg-coral)"/>',
    gear: '<path d="M24 7l3.4 1 3-2 4 4-2 3 1 3.4 3.4 1.4v5.4l-3.4 1.4-1 3.4 2 3-4 4-3-2-3.4 1-1.4 3.4h-5.4L16.6 41l-3.4-1-3 2-4-4 2-3-1-3.4L3.8 30v-5.4l3.4-1.4 1-3.4-2-3 4-4 3 2 3.4-1L18.6 7z" fill="url(#sg-slate)" transform="translate(1 1) scale(.95)"/><circle cx="24" cy="24" r="7" fill="#fff"/><circle cx="24" cy="24" r="3.6" fill="url(#sg-blue)"/>'
  };

  window.SMB = {
    META: META,
    ROLES: ROLES,
    SAMPLE_PROFILE: SAMPLE_PROFILE,
    DEFAULT_RATES: DEFAULT_RATES,
    SAMPLE_EMPLOYEES: SAMPLE_EMPLOYEES,
    SAMPLE_PLACEMENTS: SAMPLE_PLACEMENTS,
    SAMPLE_TRANSACTIONS: SAMPLE_TRANSACTIONS,
    SAMPLE_EXPIRIES: SAMPLE_EXPIRIES,
    EXPIRY_CATEGORIES: EXPIRY_CATEGORIES,
    CATEGORY_RULES: CATEGORY_RULES,
    CATEGORIES: CATEGORIES,
    PAYROLL_CHECKLIST_MONTHLY: PAYROLL_CHECKLIST_MONTHLY,
    HIRE_CHECKLIST: HIRE_CHECKLIST,
    RETIRE_CHECKLIST: RETIRE_CHECKLIST,
    DOCS: DOCS,
    COMPARE_COLS: COMPARE_COLS,
    COMPARE_ROWS: COMPARE_ROWS,
    PORTALS: PORTALS,
    AI_CHIPS: AI_CHIPS,
    GLYPHS: GLYPHS
  };
})();
