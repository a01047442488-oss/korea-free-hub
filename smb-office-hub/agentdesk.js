/* 소기업총무실 (SMB Office Hub) v2.3 — ⚡ 승인형 총무 에이전트 (66회차 ④ · 클릭AI(구 메멘토AI)형)
 * 1) 클릭AI형 무저장·승인형 총무 액션 허브 (HITL) — 프리셋 5종·사전 허용 범위·이중 승인 게이트·로그인 정보 미저장 원칙·Kill-Switch 감사 로그·공식 포털 직링크
 * 2) Notion 3.0형 문서/공지 → 총무 체크리스트·D-Day 자동 구조화 (규칙 기반 · 민감정보 마스킹 · 만료일 대장 연동 옵션)
 * 3) Motion·Reclaim형 월말 마감 타임라인 보호기 (원천세·급여일·4대보험·부가세·법인세·만료일 대장)
 * 4) 글로벌·국내 TOP 3 + 클릭AI 벤치마크 비교 보드 + 신뢰 원칙 체크
 * · 모든 기록은 기존 state(localStorage)의 state.v2.agentdesk 아래에만 저장 — v1.0·v2.0·v2.1·v2.2 데이터 100% 보존
 * · OS 레벨 타 앱 조작·자동 로그인·자동 신고/제출·이체·결제·자동 발송 없음 */
(function () {
  'use strict';
  var H = window.__SMBHUB__;
  if (!H || !H.getState) return;

  function st() { return H.getState(); }
  function ic(n, c) { return H.ic(n, c); }
  function esc(s) { return H.esc(s); }
  function toast(m) { H.toast(m); }
  function save() { H.save(); }
  function todayYMD() { return H.todayYMD(); }
  function addDays(ymd, n) { return H.addDays(ymd, n); }
  function diffDays(from, to) { return H.diffDays(from, to); }
  function fmtW(n) { return H.fmtW(n); }
  function num(v) { return H.num(v); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function uid(p) { return H.uid(p); }
  function parseYMD(s) { return H.parseYMD(s); }
  function ymd(y, m, d) { return String(y) + '-' + pad(m) + '-' + pad(d); }
  function lastDay(y, m) { return new Date(y, m, 0).getDate(); }
  function dow(ymdStr) { var d = parseYMD(ymdStr); return d ? d.getDay() : 1; }
  function isWeekend(ymdStr) { var w = dow(ymdStr); return w === 0 || w === 6; }
  function nowStamp() {
    var d = new Date();
    return todayYMD() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  function ddayTxt(n) {
    if (n === null || n === undefined) return '';
    if (n === 0) return 'D-DAY';
    return n > 0 ? 'D-' + n : 'D+' + (-n);
  }
  function ddayCls(n) { return n === null ? '' : n < 0 ? 'coral' : n <= 3 ? 'coral' : n <= 7 ? 'gold' : 'blue'; }
  function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"'; }

  /* ============================================================
   * 상태 (state.v2.agentdesk)
   * ============================================================ */
  function defRoutines(profile) {
    return [
      { id: 'r-vat', name: '원천세 신고·납부', day: 10, months: [], advance: 3, on: true, custom: false, note: '매월 10일' },
      { id: 'r-ins', name: '4대보험 취득·상실 신고 확인', day: 15, months: [], advance: 3, on: true, custom: false, note: '익월 15일까지' },
      { id: 'r-pay', name: '급여 지급일', day: 25, months: [], advance: 2, on: true, custom: false, usePayrollDay: true, note: '회사 프로필 급여일 기준' },
      { id: 'r-vat2', name: '부가세 신고·납부', day: 25, months: [1, 7], advance: 5, on: true, custom: false, note: '1·7월 25일' },
      { id: 'r-corp', name: '법인세 신고', day: 31, months: [3], advance: 7, on: true, custom: false, note: '3월 말' }
    ];
  }
  function defA() {
    return {
      sub: 'hub',
      sel: { preset: 'ins', taskId: '' },
      prefs: { mode: 'phone', nologin: true, scopes: { doc: true, plan: true } },
      tasks: [], logs: [], memos: [],
      extract: null,
      routines: defRoutines(),
      drafts: null
    };
  }
  function A() {
    var s = st();
    if (!s.v2 || typeof s.v2 !== 'object') s.v2 = {};
    if (!s.v2.agentdesk || typeof s.v2.agentdesk !== 'object') s.v2.agentdesk = defA();
    var a = s.v2.agentdesk;
    var d = defA();
    if (!Array.isArray(a.tasks)) a.tasks = [];
    if (!Array.isArray(a.logs)) a.logs = [];
    if (!Array.isArray(a.memos)) a.memos = [];
    if (!a.prefs || typeof a.prefs !== 'object') a.prefs = d.prefs;
    if (a.prefs.mode !== 'cloud') a.prefs.mode = 'phone';
    if (typeof a.prefs.nologin !== 'boolean') a.prefs.nologin = true;
    if (!a.prefs.scopes || typeof a.prefs.scopes !== 'object') a.prefs.scopes = d.prefs.scopes;
    if (typeof a.prefs.scopes.doc !== 'boolean') a.prefs.scopes.doc = true;
    if (typeof a.prefs.scopes.plan !== 'boolean') a.prefs.scopes.plan = true;
    if (!a.sel || typeof a.sel !== 'object') a.sel = d.sel;
    if (!presetOf(a.sel.preset)) a.sel.preset = 'ins';
    if (['hub', 'extract', 'timeline', 'bench'].indexOf(a.sub) === -1) a.sub = 'hub';
    if (!Array.isArray(a.routines) || !a.routines.length) a.routines = defRoutines(st().profile);
    return a;
  }
  function log(kind, taskTitle, text) {
    var a = A();
    a.logs.unshift({ ts: nowStamp(), kind: kind, task: taskTitle || '', text: text || '' });
    if (a.logs.length > 300) a.logs.length = 300;
  }

  /* 메모리 드래프트 (원문 저장하지 않음 — 추출 후에는 가려진 텍스트만 남김) */
  var drafts = { who: '', place: '', when: '', memo: '' };
  var extractDraft = '';
  var newRoutine = { name: '', day: '20', advance: '3', months: '' };

  /* ============================================================
   * 공식 포털 (원탭 직링크)
   * ============================================================ */
  var PORTALS = [
    { id: 'hometax', name: '국세청 홈택스', url: 'https://www.hometax.go.kr', desc: '원천세·부가세·법인세 신고·납부' },
    { id: 'insure', name: '4대보험 정보연계센터', url: 'https://www.4insure.or.kr', desc: '취득·상실 신고 · 4대보험 통합 민원' },
    { id: 'police', name: '경찰민원24', url: 'https://minwon24.police.go.kr', desc: '경비원 배치신고·범죄경력조회 민원' },
    { id: 'g2b', name: '나라장터', url: 'https://www.g2b.go.kr', desc: '입찰공고·계약 조회' }
  ];
  function portalOf(id) { for (var i = 0; i < PORTALS.length; i++) if (PORTALS[i].id === id) return PORTALS[i]; return PORTALS[0]; }

  /* ============================================================
   * 프리셋 5종 — 소기업·경비업 총무
   * ============================================================ */
  var PRESETS = [
    {
      id: 'ins', icon: 'shield', name: '4대보험 취득/상실 신고 준비', risk: '민감-필수승인', riskCls: 'coral',
      desc: '대상자·취득(상실)일·보수월액을 정리해 4대보험 정보연계센터 제출용 준비 브리프를 만듭니다.',
      steps: ['대상자·취득(상실)일 확인', '보수월액·자격 변동 정리', '제출서류·포털 경로 브리프', '이중 승인 후 직접 제출'],
      portals: ['insure'],
      brief: function (f) {
        return [
          '■ 4대보험 취득/상실 신고 준비 브리프  [' + nowStamp() + ']',
          '· 대상자: ' + (f.who || '—') + ' / 사업장·건: ' + (f.place || '—') + ' / 취득(상실)일·기한: ' + (f.when || '—'),
          '· 메모: ' + (f.memo || '—'),
          '',
          '[1] 준비 체크리스트',
          '□ 대상자 성명·주민번호 앞자리·입사(퇴사)일 확인 — 주민번호는 포털에만 직접 입력',
          '□ 보수월액(신고 기준) 결정 — 급여대장·근로계약서 대조',
          '□ 취득신고: 입사일이 속한 달의 다음 달 15일까지 / 상실신고: 퇴사일이 속한 달의 다음 달 15일까지',
          '□ 국민연금·건강보험·고용보험·산재보험 자격 변동 일괄 신고 확인',
          '□ 추가 제출서류(근로계약서 사본 등) 보완 요청 여부 확인',
          '',
          '[2] 공식 포털 — 직접 로그인해 제출 (이 앱은 대신 제출하지 않습니다)',
          '· ' + PORTALS[1].name + ': ' + PORTALS[1].url,
          '',
          '[3] 민감-필수승인 — ① 1차 담당 확인 + ② 2차 대표 승인(이중 승인)을 모두 거쳐야 복사가 열립니다.',
          '※ 이 브리프는 준비 보조용이며 법률·세무 자문이 아닙니다. 최종 신고는 공식 포털의 최신 안내를 확인하세요.'
        ].join('\n');
      }
    },
    {
      id: 'pay', icon: 'wallet', name: '급여대장 최종 확인 요청', risk: '민감-필수승인', riskCls: 'coral',
      desc: '지급 대상·지급액·공제액을 대조해 대표·세무 담당에게 보낼 최종 확인 요청 브리프를 만듭니다.',
      steps: ['지급 대상·재직 상태 확인', '지급액·공제액 대조', '확인 요청 브리프 작성', '이중 승인 후 전달'],
      portals: ['hometax'],
      brief: function (f) {
        return [
          '■ 급여대장 최종 확인 요청 브리프  [' + nowStamp() + ']',
          '· 확인 대상: ' + (f.who || '대표·세무 담당') + ' / 귀속 월·건: ' + (f.place || '—') + ' / 지급일·기한: ' + (f.when || '—'),
          '· 메모: ' + (f.memo || '—'),
          '',
          '[1] 확인 요청 문구 초안 — 복사해 직접 전달하세요',
          '안녕하세요. ' + (f.place || '이번 달') + ' 급여대장 최종 확인을 부탁드립니다.',
          '- 지급일·기한: ' + (f.when || '—'),
          '- 확인 사항: ' + (f.memo || '지급 대상·지급액·공제액 대조'),
          '확인 후 승인해 주시면 급여 이체·명세서 교부는 공식 절차로 직접 진행하겠습니다.',
          '',
          '[2] 최종 확인 체크리스트',
          '□ 입사·퇴사·휴직자 반영(일할 계산 포함) 확인',
          '□ 연장·야간·휴일수당, 감시·단속적 근로자 가산 방식 확인',
          '□ 4대보험 공제액 = 보수월액 × 요율 대조',
          '□ 소득세·지방소득세 원천세 간이세액표 대조',
          '□ 급여명세서 교부 대상·방법 확인',
          '',
          '[3] 공식 포털 — 원천세 신고·납부는 직접 (이 앱은 이체·신고·결제를 하지 않습니다)',
          '· ' + PORTALS[0].name + ': ' + PORTALS[0].url,
          '',
          '[4] 민감-필수승인 — 급여·이체 자료이므로 ① 1차 담당 확인 + ② 2차 대표 승인(이중 승인)이 필요합니다.'
        ].join('\n');
      }
    },
    {
      id: 'guard', icon: 'police', name: '경비원 배치·성범죄 예방 조회 준비', risk: '민감-필수승인', riskCls: 'coral',
      desc: '배치신고·범죄경력 조회(성범죄 예방)에 필요한 준비표와 동의 안내 브리프를 만듭니다.',
      steps: ['경비원·현장·배치 기간 정리', '배치신고 준비표 확인', '동의서·조회 절차 브리프', '이중 승인 후 직접 신청'],
      portals: ['police'],
      brief: function (f) {
        return [
          '■ 경비원 배치·성범죄 예방 조회 준비 브리프  [' + nowStamp() + ']',
          '· 경비원: ' + (f.who || '—') + ' / 배치 현장: ' + (f.place || '—') + ' / 배치(예정)일·기한: ' + (f.when || '—'),
          '· 메모: ' + (f.memo || '—'),
          '',
          '[1] 준비 체크리스트',
          '□ 경비원 성명·생년월일·주소·배치 현장·배치 기간(시작~종료) 정리',
          '□ 배치신고서 작성 — 관할 경찰서(지구대) 제출 경로 확인',
          '□ 경비원 결격사유(범죄경력) 확인 — 본인 동의서 필수(동의 없이 조회 불가)',
          '□ 경비원 신임교육·직무교육 이수 일정 확인',
          '□ 배치폐지 시 지체 없이 신고 — 배치 변경 시에도 신고 대상 여부 확인',
          '',
          '[2] 공식 포털 — 로그인·본인 인증 후 직접 신청 (이 앱은 대신 신청하지 않습니다)',
          '· ' + PORTALS[2].name + ': ' + PORTALS[2].url,
          '',
          '[3] 민감-필수승인 — 경찰 민원·개인 정보이므로 ① 1차 담당 확인 + ② 2차 대표 승인(이중 승인)이 필요합니다.',
          '※ 세부 요건은 경비업법 시행령·관할 경찰서 최신 안내를 확인하세요.'
        ].join('\n');
      }
    },
    {
      id: 'card', icon: 'card', name: '법인카드 영수증 대조', risk: '중간', riskCls: 'gold',
      desc: '카드 내역과 영수증·세금계산서를 대조해 누락·적격증빙 여부를 정리합니다.',
      steps: ['카드 내역·영수증 매칭', '적격증빙 누락 확인', '대조 결과 브리프', '승인 후 담당 전달'],
      portals: ['hometax'],
      brief: function (f) {
        return [
          '■ 법인카드 영수증 대조 브리프  [' + nowStamp() + ']',
          '· 담당·거래처: ' + (f.who || '—') + ' / 귀속 월·건: ' + (f.place || '—') + ' / 제출 기한: ' + (f.when || '—') + ' / 금액 메모: ' + (f.memo || '—'),
          '',
          '[1] 대조 체크리스트',
          '□ 카드사용내역(건별)과 영수증·세금계산서 1:1 매칭',
          '□ 미제출·금액 불일치 건 표시 → 담당자에게 재요청',
          '□ 적격증빙 여부 확인(세금계산서·현금영수증·지출증빙 / 면세 항목)',
          '□ 접대비·차량·주유 등 용도별 계정 분류 확인',
          '□ 부가세 공제 가능 항목 표시',
          '',
          '[2] 공식 포털 — 부가세 신고·전자세금계산서 조회는 직접',
          '· ' + PORTALS[0].name + ': ' + PORTALS[0].url,
          '',
          '[3] 승인 게이트 — 사람 최종 승인 후 복사하세요.'
        ].join('\n');
      }
    },
    {
      id: 'bid', icon: 'contract', name: '입찰·계약 만료 알림', risk: '중간', riskCls: 'gold',
      desc: '입찰 공고·용역 계약 만료를 정리해 담당자에게 알리고 재계약·입찰 일정을 챙깁니다.',
      steps: ['계약·입찰 건 확인', '만료일·자격 조건 정리', '안내문 초안', '승인 후 복사'],
      portals: ['g2b'],
      brief: function (f) {
        return [
          '■ 입찰·계약 만료 알림 브리프  [' + nowStamp() + ']',
          '· 담당·업체: ' + (f.who || '—') + ' / 계약·공고 건: ' + (f.place || '—') + ' / 만료일·마감: ' + (f.when || '—'),
          '· 메모: ' + (f.memo || '—'),
          '',
          '[1] 안내문 초안 — 복사해 직접 발달하세요',
          '안녕하세요. ' + (f.place || '계약 건') + ' 만료(' + (f.when || '—') + ')가 다가와 안내드립니다.',
          '재계약(갱신) 의사와 조건을 회신해 주시면 일정에 맞춰 진행하겠습니다.',
          '입찰 참여 건은 공고 마감 전 제출서류·자격 조건을 다시 확인하겠습니다.',
          '',
          '[2] 만료·입찰 체크리스트',
          '□ 계약서 갱신·해지 통지 기한(보통 만기 1~3개월 전) 확인',
          '□ 자동갱신 조항 여부 확인',
          '□ 입찰 공고: 자격 요건·제출서류·마감 일시·보증금 확인',
          '□ 견적 2곳 이상 비교 후 재협상',
          '',
          '[3] 공식 포털 — 나라장터에서 공고·계약 직접 확인',
          '· ' + PORTALS[3].name + ': ' + PORTALS[3].url,
          '',
          '[4] 승인 게이트 — 사람 최종 승인 후 복사하세요.'
        ].join('\n');
      }
    }
  ];
  function presetOf(id) { for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i]; return null; }

  var ALLOW_SCOPES = [
    { id: 'doc', label: '문서·브리프 초안 생성' },
    { id: 'plan', label: '체크리스트·일정 정리' }
  ];
  var LOCKED_SCOPES = [
    { id: 'file', label: '홈택스·4대보험·경찰민원 자동 신고·제출' },
    { id: 'pay', label: '급여 이체·결제' },
    { id: 'send', label: '문자·메일 자동 발송' },
    { id: 'login', label: '아이디·비밀번호 저장' }
  ];

  /* ============================================================
   * 규칙 기반 추출 (민감정보 마스킹 · 날짜 · 금액 · 서류 · 할 일)
   * ============================================================ */
  function detectSensitive(text) {
    var items = [];
    var masked = String(text || '');
    function add(label, shown) { if (items.indexOf(label + ' ' + shown) === -1) items.push(label + ' ' + shown); }
    masked = masked.replace(/(\d{6})[-–\s]?([1-4])\d{6}/g, function (m, a, b) { var s = a + '-' + b + '******'; add('주민등록번호', s); return s; });
    masked = masked.replace(/(01[016789])[-–.\s]?(\d{3,4})[-–.\s]?(\d{4})/g, function (m, a, b, c) { var s = a + '-****-' + c; add('휴대폰 번호', s); return s; });
    masked = masked.replace(/(0[2-6][0-9]?)[-–.\s]?(\d{3,4})[-–.\s]?(\d{4})(?!\d)/g, function (m, a, b, c) { var s = a + '-****-' + c; add('전화번호', s); return s; });
    masked = masked.replace(/(?<!\d)\d{4}[-–]\d{4}[-–]\d{4}[-–]\d{4}(?!\d)/g, function () { add('카드번호', '****-****-****-****'); return '****-****-****-****'; });
    masked = masked.replace(/(?<!\d)\d{2,6}[-–]\d{2,6}[-–]\d{2,7}(?!\d)/g, function (m) {
      if (/^\d{4}[-–]\d{1,2}[-–]\d{1,2}$/.test(m) || /^\d{2}[-–]\d{2}[-–]\d{2}$/.test(m)) return m;
      var s = m.slice(0, 3) + '-****-****'; add('계좌번호', s); return s;
    });
    return { count: items.length, items: items, masked: masked };
  }
  function splitSentences(text) {
    return String(text || '').replace(/\r/g, '').split(/\n+|(?<=[.。!?])\s+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 1; });
  }
  function extractDates(text) {
    var out = [], seen = {};
    var nowY = new Date().getFullYear();
    function push(label, norm) { var k = label + '|' + norm; if (seen[k]) return; seen[k] = 1; out.push({ label: label, norm: norm }); }
    var m, rest = String(text || '');
    var re1 = /(\d{4})\s*[.\-년]\s*(\d{1,2})\s*[.\-월]\s*(\d{1,2})\s*일?/g;
    while ((m = re1.exec(rest))) { push(m[0].trim(), ymd(+m[1], +m[2], +m[3])); }
    var rest2 = rest.replace(re1, ' ');
    var re2 = /(?<!\d)(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    while ((m = re2.exec(rest2))) {
      var d = ymd(nowY, +m[1], +m[2]);
      if (diffDays(todayYMD(), d) < -45) d = ymd(nowY + 1, +m[1], +m[2]);
      push(m[0].trim(), d);
    }
    var rest3 = rest2.replace(re2, ' ');
    var re3 = /(?<!\d)(\d{1,2})[-](\d{1,2})(?!\d)/g;
    while ((m = re3.exec(rest3))) {
      var mm = +m[1], dd = +m[2];
      if (mm < 1 || mm > 12 || dd < 1 || dd > 31) continue;
      var d3 = ymd(nowY, mm, dd);
      if (diffDays(todayYMD(), d3) < -45) d3 = ymd(nowY + 1, mm, dd);
      push(m[0].trim(), d3);
    }
    if (/내일/.test(rest2)) push('내일', addDays(todayYMD(), 1));
    if (/모레/.test(rest2)) push('모레', addDays(todayYMD(), 2));
    if (/이번\s*주/.test(rest2)) push('이번 주', addDays(todayYMD(), (7 - new Date().getDay()) % 7));
    if (/다음\s*주/.test(rest2)) push('다음 주', addDays(todayYMD(), 7 + ((7 - new Date().getDay()) % 7)));
    var reD = /D\s*[-+]\s*(\d+)/g;
    while ((m = reD.exec(rest2))) { push(m[0].replace(/\s/g, ''), addDays(todayYMD(), +m[1])); }
    return out.slice(0, 8);
  }
  function extractMoney(text) {
    var out = [], seen = {};
    var m;
    var re = /(원천세|부가세|법인세|급여|보수월액|월급|급여액|예상|합계|총액|금액|총|월)?\s*(\d[\d,]*(?:\.\d+)?)\s*(억(?:\s*\d[\d,]*\s*천?만?)?|만\s*원|만|원)/g;
    while ((m = re.exec(text))) {
      var key = ((m[1] ? m[1] + ' ' : '') + m[2] + m[3]).replace(/\s+/g, ' ').trim();
      if (seen[key]) continue; seen[key] = 1; out.push(key);
      if (out.length >= 8) break;
    }
    return out;
  }
  var DOC_SUFFIX = /([가-힣A-Za-z0-9()·\s]{2,24}?(?:서류|확인서|신청서|사본|명부|전표|계산서|증명서|통장|계약서|신고서|확인증|이수증|영수증|발급서|통지서))/g;
  function extractDocFromText(text) {
    var sens = detectSensitive(text);
    var masked = sens.masked;
    var sents = splitSentences(masked);
    var todos = [];
    sents.forEach(function (s) { if (/(마감|까지|해야|요청|제출|회신|확인|준비|신고|납부|완료|발급|첨부|보완|제출서류)/.test(s)) todos.push(s); });
    // 제출서류: "제출서류" 뒤 목록 우선 추출
    var docs = [];
    var dm = /제출\s*서류\s*[:：]?\s*([^\n.。]+)/.exec(masked);
    if (dm) {
      dm[1].split(/[,·\/]|\s및\s/).forEach(function (x) { x = x.trim().replace(/^[-·]\s*/, ''); if (x.length >= 2 && x.length <= 30 && docs.indexOf(x) === -1) docs.push(x); });
    }
    var gm;
    while ((gm = DOC_SUFFIX.exec(masked))) {
      var tok = gm[1].trim().replace(/^(그리고|또는|및|추가|필요한|관련)\s+/, '');
      if (/제출\s*서류|추가\s*서류/.test(tok)) continue;
      if (tok.length >= 2 && docs.indexOf(tok) === -1 && docs.length < 12) docs.push(tok);
    }
    var om = /담당(?:자)?\s*[:：]?\s*([가-힣A-Za-z0-9()·]{1,14})/.exec(masked);
    var owner = om ? om[1].trim() : '';
    var title = sents.length ? sents[0].replace(/^\[|\]$/g, '').slice(0, 46) : '';
    if (title.length > 44) title = title.slice(0, 44) + '…';
    return {
      at: nowStamp(), rawLen: String(text || '').length, maskedText: masked,
      title: title,
      owner: owner,
      deadlines: extractDates(masked),
      amounts: extractMoney(masked),
      docs: docs.slice(0, 10),
      todos: todos.slice(0, 6),
      sensitive: { count: sens.count, items: sens.items.slice(0, 6) }
    };
  }
  var SAMPLES = [
    '공고: 2027년 1분기 경비원 직무교육 안내. 대상: 재직 경비원 전원. 제출서류: 교육 이수 확인서, 신청서. 마감 2027-01-08. 금액: 1인당 30,000원. 담당: 총무. 문의 02-000-0000.',
    '회신: 4대보험 취득신고 보완 요청. 김민수 입사일 2026-12-15, 보수월액 3,200,000원. 추가 제출서류: 근로계약서 사본. 1월 15일까지 회신 요청. 담당자: 국민건강보험공단 가상지사.',
    '법인카드 정산 안내: 12월분 영수증 제출 마감 01-05. 제출서류: 카드전표, 세금계산서, 참석자 명부. 금액 1,250,000원. 참석자 명부에 주민등록번호 850101-1234567 기재 필요. 미제출 시 다음 달 한도 축소. 담당 대리 확인 요청. 연락처 010-0000-0000.'
  ];
  function guessExpiryCat(text) {
    var t = String(text || '');
    if (/보험|배상책임/.test(t)) return '보험';
    if (/허가|인허가|신고|경찰|교육|등록/.test(t)) return '인허가';
    if (/차량|자동차|검사/.test(t)) return '차량';
    if (/계약|임대|용역|입찰/.test(t)) return '계약';
    if (/자산|비품|설비|장비/.test(t)) return '자산';
    return '기타';
  }

  /* ============================================================
   * 월말 마감 타임라인 계산 (Motion · Reclaim형)
   * ============================================================ */
  function computeTimeline() {
    var a = A();
    var s = st();
    var today = todayYMD();
    var base = parseYMD(today);
    var y0 = base.getFullYear(), m0 = base.getMonth() + 1;
    var items = [];
    a.routines.forEach(function (r) {
      if (!r.on) return;
      for (var k = 0; k < 3; k++) {
        var mm = ((m0 - 1 + k) % 12) + 1;
        var yy = y0 + Math.floor((m0 - 1 + k) / 12);
        if (r.months && r.months.length && r.months.indexOf(mm) === -1) continue;
        var dayNum = r.usePayrollDay ? Math.min(31, Math.max(1, num((s.profile || {}).payrollDay) || 10)) : Math.min(31, Math.max(1, num(r.day) || 1));
        var dday = Math.min(dayNum, lastDay(yy, mm));
        var due = ymd(yy, mm, dday);
        var dd = diffDays(today, due);
        if (dd < -7 || dd > 35) continue;
        // 준비 시작일: advance 영업일 전(주말 건너뜀)
        var prep = due, steps = 0, adv = Math.max(0, num(r.advance));
        while (steps < adv) { prep = addDays(prep, -1); if (!isWeekend(prep)) steps++; }
        items.push({ type: 'routine', id: r.id + '-' + due, name: r.name, due: due, prep: prep, dday: dd, major: true });
      }
    });
    // 만료일 대장 연동 (읽기)
    (s.expiries || []).forEach(function (x) {
      if (!x.dueDate) return;
      var dd = diffDays(today, x.dueDate);
      if (dd < -7 || dd > 35) return;
      var prep = x.dueDate, steps = 0;
      while (steps < 3) { prep = addDays(prep, -1); if (!isWeekend(prep)) steps++; }
      items.push({ type: 'expiry', id: x.id, name: x.title + ' · 만료일 대장', due: x.dueDate, prep: prep, dday: dd, owner: x.owner || '', cat: x.category || '' });
    });
    // 같은 날 마감 충돌 → 준비일을 하루씩 앞당겨 분산
    var byDue = {};
    items.forEach(function (it) { (byDue[it.due] = byDue[it.due] || []).push(it); });
    var collisions = [];
    Object.keys(byDue).forEach(function (d) { if (byDue[d].length > 1) collisions.push({ date: d, count: byDue[d].length, names: byDue[d].map(function (x) { return x.name; }) }); });
    // 준비일 겹침 분산
    items.sort(function (p, q) { return String(p.due).localeCompare(String(q.due)) || String(p.prep).localeCompare(String(q.prep)); });
    var usedPrep = {}, shifted = 0;
    items.forEach(function (it) {
      var guard = 0;
      while (usedPrep[it.prep] && guard < 12) { it.prep = addDays(it.prep, -1); if (isWeekend(it.prep)) it.prep = addDays(it.prep, -1); guard++; }
      usedPrep[it.prep] = 1;
      if (guard > 0) { it.shifted = true; shifted++; }
    });
    items.forEach(function (it) { it.prepDday = diffDays(today, it.prep); });
    var soon = items.filter(function (x) { return x.dday >= 0 && x.dday <= 3; });
    var overdue = items.filter(function (x) { return x.dday < 0; });
    return { items: items, collisions: collisions, shifted: shifted, soon: soon, overdue: overdue, routineCount: items.filter(function (x) { return x.type === 'routine'; }).length, expiryCount: items.filter(function (x) { return x.type === 'expiry'; }).length };
  }

  /* ============================================================
   * 벤치마크 데이터
   * ============================================================ */
  var CLICKAI_FACTS = [
    '모바일 유즈(Mobile Use) 기반 AI 에이전트 — 2026-12-14 Google Play 출시 첫날 다운로드 1만 건 돌파',
    '2026-12-21 재정비 후 2027-01-04 고도화 버전·iOS/macOS 출시 예정, 별도 사명 「클릭AI」로 변경',
    '출처: 머니투데이(2026-12-28) · 연합뉴스(2026-12-28)'
  ];
  var CLICKAI_PRINCIPLES = [
    { k: '① 별도 로그인 정보 수집·저장 없음', app: '로그인·계정이 없고, 아이디·비밀번호는 어디에도 입력·저장하지 않습니다. 공식 포털 로그인은 사용자가 직접 합니다.', limit: '브리프에 비밀번호·공동인증서 정보를 적지 마세요. 공용 PC에서는 백업 후 데이터를 비우세요.' },
    { k: '② 사전 설정 업무 범위 안에서만 실행', app: '작업마다 「사전 허용 범위」로 초안·정리만 허용. 신고·제출·이체·결제·자동 발송·로그인 정보 저장은 항상 잠금입니다.', limit: '잠금은 이 앱 UI의 약속이며, 사용자가 다른 앱·포털을 직접 쓰는 것까지 막지는 못합니다.' },
    { k: '③ 금융·민감 작업 필수 사용자 승인', app: '4대보험·급여·경찰민원(세무·급여이체·경찰민원)은 「이중 승인 게이트」(1차 담당 확인 + 2차 대표 승인)를 모두 통과해야 복사가 열립니다.', limit: '승인은 로컬 체크 기록이라 법적·세무 권한을 대신하지 않습니다.' },
    { k: '④ 실시간 작업 확인 + 언제든 개입·중단', app: '단계 진행 표시와 ⏸ 일시정지 · 🛑 즉시 중단(Kill-Switch), 모든 행동의 감사 로그(JSON/CSV 내보내기)를 제공합니다.', limit: '외부 포털의 실제 신고·이체를 멈추는 것이 아니라 이 데스크의 진행을 멈추는 것입니다.' },
    { k: '⑤ 모바일 직접 vs 클라우드 분리 실행', app: '작업마다 실행 모드(내 폰 직접 실행 안내 / PC·웹 브리프 분리)를 고를 수 있습니다.', limit: '실제 기기 제어·클라우드 자동 실행 기능은 없습니다.' }
  ];
  var BENCH_GLOBAL = [
    { rank: 'G1', name: 'Notion AI (Notion 3.0)', region: '글로벌 TOP 3', focus: '문서·DB·슬랙/드라이브 통합 지식 Q&A, 회의록 → 액션아이템·마감·예산 자동 구조화', took: '공고·회신·회의 메모 → 마감일·금액·제출서류·담당 체크리스트 구조화', limit: '자연어 AI 모델을 호출하지 않고 규칙(정규식·키워드)으로만 추출합니다. 외부 워크스페이스 연동 없음.' },
    { rank: 'G2', name: 'Motion', region: '글로벌 TOP 3', focus: '일정·마감·우선순위 기반 자동 태스크 재배치(Calendar Tetris), 충돌 시 자동 재계산', took: '월말 마감 타임라인 보호기 — 원천세·급여일·4대보험·부가세·법인세·만료일을 준비일까지 앞당겨 분산 자동 배치', limit: '외부 캘린더(구글·아웃룩) 연동·자동 초대 없음 — 이 화면 안의 일정만 계산합니다.' },
    { rank: 'G3', name: 'Reclaim.ai', region: '글로벌 TOP 3', focus: '집중 블록·반복 루틴 자동 보호, 회의 전 맥락 브리프 자동 생성', took: '반복 루틴(매월 원천세·급여일 등)을 자동 보호하고 마감 임박 경고·준비일 분산', limit: '실시간 일정 동기화·습관 학습 없음. 보호 계산은 이 화면 안에서만 적용됩니다.' }
  ];
  var BENCH_DOMESTIC = [
    { rank: 'K1', name: '네이버 AI탭 / AI 브리핑', region: '국내 TOP 3', focus: '2026-04 클로바X 종료 후 06-26 검색창 통합 정식 출시 — 대화형 검색·쇼핑·장소·예약 연결', took: '공고·회신을 붙여넣으면 「무엇을 해야 하나」를 체크리스트·D-Day로 정리', limit: '검색·예약·쇼핑 연결 없음(외부 서비스 미연동).' },
    { rank: 'K2', name: '카카오 ChatGPT for Kakao (· 하츠 예정)', region: '국내 TOP 3', focus: '1,100만+ 가입자 기반 채팅방 @ 호출, 선물·지도 등 생활 접점 연동', took: '담당자·대표에게 보낼 확인 요청 문구 초안을 원탭 복사 — 앱 밖에서 직접 전송', limit: '카카오톡 자동 전송·로그인 연동 없음. 복사 후 직접 붙여넣어야 합니다.' },
    { rank: 'K3', name: 'SKT 에이닷 (A.)', region: '국내 TOP 3', focus: '통화 녹음·요약·에이닷 노트(폴더·선택 공유)·AI 보이스피싱 탐지', took: '통화·공지 메모를 붙여 넣으면 마감일·금액·제출서류·할 일로 자동 정리', limit: '통화 녹음·자동 요약 없음 — 메모를 직접 붙여넣는 방식입니다.' }
  ];
  var BENCH_NOTE = '보조 참고: Limitless/Rewind는 2026 Meta 인수 후 신규 판매 종료·전환기라 레거시 참고로만 표기 · 국내 보조: 뤼튼(멀티 모델 도구), 채널톡 모모(A2A).';
  var BENCH_SOURCES = '출처 요약: 머니투데이(2026-12-28·12-30), 연합뉴스(2026-12-17·12-28), ONES Blog(2026-08-27), TopTenAIAgents(2026), EverMind(2026-06-12), AI Tool Manual(2026-09-19). 가격·기능·출시 일정은 변동될 수 있습니다.';

  /* ============================================================
   * 렌더
   * ============================================================ */
  var SUBS = [
    { id: 'hub', label: '⚡ 승인형 총무 액션 허브' },
    { id: 'extract', label: '📝 공지 → 체크리스트·D-Day' },
    { id: 'timeline', label: '🗓 월말 마감 타임라인 보호' },
    { id: 'bench', label: '📊 TOP 3 비교 보드' }
  ];
  function renderSubtabs() {
    var host = document.getElementById('uagSubtabs'); if (!host) return;
    var a = A();
    host.innerHTML = SUBS.map(function (s) {
      var on = a.sub === s.id;
      return '<button type="button" class="ag-subtab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-agsub="' + s.id + '">' + s.label + '</button>';
    }).join('');
    SUBS.forEach(function (s) {
      var p = document.getElementById('agPanel-' + s.id);
      if (p) p.classList.toggle('is-on', a.sub === s.id);
    });
  }
  function statusCls(stt) {
    if (stt === '승인완료') return 'ok';
    if (stt === '중단됨') return 'bad';
    if (stt === '일시정지') return 'warn';
    if (stt === '승인대기') return 'info';
    return '';
  }
  function gateOk(t) {
    if (!t || !t.gate) return false;
    if (t.risk === '민감-필수승인') return !!(t.gate.a && t.gate.b);
    return !!t.gate.a;
  }
  function logCls(k) {
    if (k === '즉시 중단') return 'bad';
    if (k === '승인' || k === '승인 후 복사') return 'ok';
    if (k === '일시정지' || k === '재개') return 'warn';
    return '';
  }
  function taskById(id) { var a = A(); for (var i = 0; i < a.tasks.length; i++) if (a.tasks[i].id === id) return a.tasks[i]; return null; }

  function taskCard(t, a) {
    var p = presetOf(t.presetId) || PRESETS[0];
    var stt = t.status;
    var h = [];
    h.push('<div class="ag-task" data-agtask="' + esc(t.id) + '">');
    h.push('<div class="ag-task-head"><b>' + esc(p.name) + '</b> <span class="ag-risk ' + p.riskCls + '">위험도 ' + esc(t.risk) + '</span> <span class="ag-risk ' + statusCls(stt) + '">' + esc(stt) + '</span>' +
      '<span class="ag-when">' + esc(t.createdAt) + (t.mode === 'cloud' ? ' · PC·웹 브리프 분리' : ' · 내 폰 직접 실행 안내') + '</span></div>');
    h.push('<div class="ag-task-meta">대상: ' + esc(t.fields.who || '—') + ' · 건명/현장: ' + esc(t.fields.place || '—') + ' · 일자·기한: ' + esc(t.fields.when || '—') + '</div>');
    h.push('<ol class="ag-steps">');
    t.steps.forEach(function (sname, i) {
      var done = (stt === '승인완료' || stt === '승인대기') ? true : i < t.stepIdx;
      var now = (stt === '진행중') && i === t.stepIdx;
      h.push('<li class="' + (done ? 'is-done' : now ? 'is-now' : '') + '"><span class="ag-stepn">' + (done ? '✓' : (i + 1)) + '</span>' + esc(sname) + '</li>');
    });
    h.push('</ol>');
    var locked = (stt === '중단됨' || stt === '승인완료');
    h.push('<div class="ag-task-btns">' +
      '<button type="button" class="btn primary small" data-agaction="next" data-agtask="' + esc(t.id) + '"' + ((stt !== '진행중') ? ' disabled' : '') + '>▶ 다음 단계</button>' +
      '<button type="button" class="btn ghost small" data-agaction="pause" data-agtask="' + esc(t.id) + '"' + (locked ? ' disabled' : '') + '>' + (stt === '일시정지' ? '▶ 재개' : '⏸ 일시정지') + '</button>' +
      '<button type="button" class="btn danger small" data-agaction="stop" data-agtask="' + esc(t.id) + '"' + (locked ? ' disabled' : '') + '>🛑 즉시 중단</button>' +
      '<button type="button" class="btn gold small" data-agaction="approve" data-agtask="' + esc(t.id) + '"' + ((stt === '중단됨' || stt === '승인완료') ? ' disabled' : '') + '>✅ 승인 후 복사</button>' +
      '</div>');
    var gdis = (stt === '중단됨' || stt === '승인완료') ? ' disabled' : '';
    if (t.risk === '민감-필수승인') {
      h.push('<div class="ag-gate ag-gate-hot"><b>🔐 이중 승인 게이트 (세무·4대보험·급여이체·경찰민원)</b>' +
        '<label><input type="checkbox" data-aggate="a" data-agtask="' + esc(t.id) + '"' + (t.gate && t.gate.a ? ' checked' : '') + gdis + '> ① 1차 담당 확인 — 대상자·금액·기한이 실제 자료와 맞는지 직접 확인했습니다</label>' +
        '<label><input type="checkbox" data-aggate="b" data-agtask="' + esc(t.id) + '"' + (t.gate && t.gate.b ? ' checked' : '') + gdis + '> ② 2차 대표 승인 — 전달·제출할 내용을 대표(최종 승인자)가 승인합니다</label>' +
        '<span class="ag-gate-state">게이트 ' + (gateOk(t) ? '통과 — [승인 후 복사]가 열렸습니다' : '미통과 — 두 항목을 모두 확인해야 복사가 열립니다') + '</span></div>');
    } else {
      h.push('<div class="ag-gate"><b>🔐 사람 승인 게이트</b>' +
        '<label><input type="checkbox" data-aggate="a" data-agtask="' + esc(t.id) + '"' + (t.gate && t.gate.a ? ' checked' : '') + gdis + '> 사람 최종 승인 — 내용을 확인했고, 이 문구를 그대로 전달해도 됩니다</label>' +
        '<span class="ag-gate-state">게이트 ' + (gateOk(t) ? '통과 — [승인 후 복사]가 열렸습니다' : '미통과 — 확인 후 체크하세요') + '</span></div>');
    }
    h.push('<details class="ag-brieffold"' + (a.sel.taskId === t.id ? ' open' : '') + '><summary>브리프 미리보기 · 텍스트 복사 전 확인</summary><pre class="ag-pre">' + esc(t.brief) + '</pre></details>');
    h.push('</div>');
    return h.join('');
  }

  function portalLinks(ids) {
    var list = ids && ids.length ? ids.map(portalOf) : PORTALS;
    return '<div class="ag-portals">' + list.map(function (p) {
      return '<a class="ag-portal" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + ic('link', 'sm') + '<span><b>' + esc(p.name) + '</b><small>' + esc(p.desc) + '</small></span><em>열기 ↗</em></a>';
    }).join('') + '</div>';
  }

  function renderHub() {
    var host = document.getElementById('agPanel-hub'); if (!host) return;
    var a = A();
    var p = presetOf(a.sel.preset) || PRESETS[0];
    var h = [];

    h.push('<div class="card ag-mod"><div class="card-head"><div><h3>' + ic('sparkle', 'sm') + '1. 총무 업무 유형 선택 <span class="u-tag">프리셋 5종</span></h3><p class="card-sub">유형을 고르면 위험도·예상 단계·공식 포털 직링크·브리프 양식이 바뀝니다. 모든 브리프는 복사해 직접 전달·제출하는 참고 문구입니다.</p></div></div>');
    h.push('<div class="ag-grid ag-grid-5">');
    PRESETS.forEach(function (x) {
      var on = x.id === p.id;
      h.push('<button type="button" class="ag-preset' + (on ? ' is-on' : '') + '" data-agpreset="' + x.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="ag-preset-top">' + ic(x.icon) + '<span class="ag-risk ' + x.riskCls + '">' + x.risk + '</span></span>' +
        '<b>' + esc(x.name) + '</b><span class="ag-preset-desc">' + esc(x.desc) + '</span>' +
        '<span class="ag-preset-meta">단계 ' + x.steps.length + '개</span></button>');
    });
    h.push('</div></div>');

    h.push('<section class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('edit', 'sm') + '2. 브리프 조건 · 실행 모드 · 사전 허용 범위</h3><p class="card-sub">입력한 내용은 이 브라우저(localStorage)에만 저장됩니다. 아이디·비밀번호·공동인증서는 절대 적지 마세요.</p></div></div>');
    h.push('<div class="ag-fields">' +
      '<label class="ag-f"><span>대상 (직원·거래처·담당)</span><input type="text" id="agWho" maxlength="40" placeholder="예: 김민수 (가상)" value="' + esc(drafts.who) + '"></label>' +
      '<label class="ag-f"><span>건명·현장·계약</span><input type="text" id="agPlace" maxlength="60" placeholder="예: 2026-12 취득신고 / 가상타워 배치" value="' + esc(drafts.place) + '"></label>' +
      '<label class="ag-f"><span>일자·기한</span><input type="text" id="agWhen" maxlength="40" placeholder="예: 2027-01-15 / 매월 10일" value="' + esc(drafts.when) + '"></label>' +
      '<label class="ag-f ag-f-wide"><span>메모 (금액·변동 사항 — 주민번호·계좌번호는 적지 마세요)</span><textarea id="agMemo" rows="2" maxlength="300" placeholder="예: 보수월액 3,200,000원, 입사일 2026-12-15">' + esc(drafts.memo) + '</textarea></label>' +
      '</div>');
    h.push('<div class="ag-mode-row"><span class="ag-lbl">실행 모드</span><div class="ag-seg" role="group" aria-label="실행 모드">' +
      '<button type="button" class="ag-segbtn' + (a.prefs.mode === 'phone' ? ' is-on' : '') + '" data-agmode="phone" aria-pressed="' + (a.prefs.mode === 'phone') + '">📱 내 폰 직접 실행 안내</button>' +
      '<button type="button" class="ag-segbtn' + (a.prefs.mode === 'cloud' ? ' is-on' : '') + '" data-agmode="cloud" aria-pressed="' + (a.prefs.mode === 'cloud') + '">💻 PC·웹 브리프 분리</button>' +
      '</div></div>');
    h.push('<p class="u-mini" style="margin:6px 0 0">' + (a.prefs.mode === 'phone'
      ? '브리프를 복사해 두고 휴대폰의 공식 포털·앱(홈택스·4대보험·경찰민원24 등)을 직접 열어 진행합니다.'
      : '브리프를 PC·웹에서 열어 확인하고 담당자·세무사에게 직접 전달합니다.') + '</p>');
    h.push('<div class="ag-lbl" style="margin-top:12px">사전 허용 범위 (Scope) <span class="u-mini">— 토글할 수 있는 것과 항상 잠금인 것</span></div>');
    h.push('<div class="ag-scope-grid">');
    ALLOW_SCOPES.forEach(function (s) {
      var on = !!a.prefs.scopes[s.id];
      h.push('<label class="ag-scope' + (on ? ' is-on' : '') + '"><input type="checkbox" data-agscope="' + s.id + '"' + (on ? ' checked' : '') + '> <span>' + esc(s.label) + '</span><em>' + (on ? '허용' : '꺼짐') + '</em></label>');
    });
    LOCKED_SCOPES.forEach(function (s) {
      h.push('<label class="ag-scope is-locked" title="이 앱은 자동 신고·제출·이체·결제·발송·로그인 저장을 하지 않습니다"><input type="checkbox" disabled> <span>🔒 ' + esc(s.label) + '</span><em>항상 잠금</em></label>');
    });
    h.push('</div>');
    h.push('<label class="ag-nologin"><input type="checkbox" id="agNoLogin"' + (a.prefs.nologin ? ' checked' : '') + '> <span><b>로그인 정보 미저장 원칙</b> — 이 작업에 아이디·비밀번호·공동인증서를 입력하지 않았고, 이 앱에 저장하지 않겠습니다.</span></label>');
    h.push('<div class="ag-build-row"><button type="button" class="btn primary" id="agCreate">' + ic('sparkle', 'sm') + ' 승인형 브리프 만들기 · 작업 등록</button>' +
      '<span class="u-mini">등록하면 [3]에서 단계 진행·일시정지·즉시 중단·승인 후 복사를 할 수 있습니다.</span></div>');
    h.push('</section>');

    h.push('<section class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('robot', 'sm') + '3. 작업 실행 · 실시간 개입/중단 (Kill-Switch) <span class="u-tag">' + a.tasks.length + '건</span></h3><p class="card-sub">진행 단계를 확인하고, 언제든 일시정지·즉시 중단할 수 있습니다.</p></div></div>');
    if (!a.tasks.length) h.push('<div class="u-info">' + ic('info', 'sm') + ' 아직 등록한 작업이 없습니다. 위 [2]에서 조건을 넣고 <b>[승인형 브리프 만들기 · 작업 등록]</b>을 누르면 여기에 단계 진행 카드가 나타납니다.</div>');
    else h.push('<div class="ag-tasks">' + a.tasks.map(function (t) { return taskCard(t, a); }).join('') + '</div>');
    h.push('</section>');

    h.push('<section class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('link', 'sm') + '4. 공식 포털 원탭 직링크 <span class="u-tag">로그인·제출은 직접</span></h3><p class="card-sub">이 앱은 신고·제출·이체를 대신하지 않습니다. 아래 공식 포털을 새 창으로 열어 직접 로그인해 진행하세요.</p></div></div>');
    h.push(portalLinks(p.portals));
    h.push('</section>');

    h.push('<section class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('list', 'sm') + '5. 승인·진행·중단 감사 로그 <span class="u-tag">' + a.logs.length + '줄</span></h3><p class="card-sub">모든 행동이 시간순으로 기록됩니다. 기록은 이 브라우저(localStorage)에만 저장됩니다.</p></div><div class="u-pill-row">' +
      '<button type="button" class="btn ghost small" id="agLogJson">' + ic('download', 'sm') + ' JSON 내보내기</button>' +
      '<button type="button" class="btn ghost small" id="agLogCsv">' + ic('download', 'sm') + ' CSV 내보내기</button>' +
      '<button type="button" class="btn ghost small" id="agLogClear">' + ic('trash', 'sm') + ' 로그 비우기</button>' +
      '</div></div>');
    if (!a.logs.length) h.push('<div class="u-info">' + ic('info', 'sm') + ' 아직 기록이 없습니다. 작업을 만들고 단계를 진행하면 여기에 시간순으로 쌓입니다.</div>');
    else h.push('<div class="ag-log">' + a.logs.slice(0, 30).map(function (l) {
      return '<div class="ag-logrow"><span class="ag-logts">' + esc(l.ts) + '</span><span class="ag-risk ' + logCls(l.kind) + '">' + esc(l.kind) + '</span><span class="ag-logtx">' + (l.task ? '<b>' + esc(l.task) + '</b> — ' : '') + esc(l.text) + '</span></div>';
    }).join('') + '</div>');
    h.push('</section>');

    host.innerHTML = h.join('');
  }

  /* ---------- 2) 공지 → 체크리스트·D-Day ---------- */
  function listOrEmpty(arr, emptyTxt) {
    if (!arr || !arr.length) return '<li class="ag-empty-li">' + esc(emptyTxt) + '</li>';
    return arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
  }
  function renderExtract() {
    var host = document.getElementById('agPanel-extract'); if (!host) return;
    var a = A();
    var r = a.extract;
    var today = todayYMD();
    var h = [];
    h.push('<div class="card ag-mod"><div class="card-head"><div><h3>' + ic('doc', 'sm') + '📝 문서·공지 → 총무 체크리스트·D-Day 자동 구조화 <span class="u-tag">Notion 3.0형</span></h3><p class="card-sub">공고·회신·회의 메모를 붙여 넣고 [구조화 실행]을 누르면 <b>마감일·금액·제출서류·담당 체크리스트·민감정보 경고</b>로 나눠 정리합니다. 규칙(정규식·키워드) 기반 오프라인 추출이라 AI 서버 호출이 없고, 원문은 저장하지 않으며 민감정보는 가려서 보여 줍니다.</p></div></div>');
    h.push('<label class="ag-f ag-f-wide"><span>공지·회신·회의 메모 (또는 아래 가상 예시 불러오기)</span><textarea id="agExtractText" rows="5" maxlength="2000" placeholder="예: 공고: 2027년 1분기 경비원 직무교육 안내. 제출서류: 교육 이수 확인서, 신청서. 마감 2027-01-08. 금액: 1인당 30,000원. 담당: 총무.">' + esc(extractDraft) + '</textarea></label>');
    h.push('<div class="u-pill-row" style="margin-top:10px">' +
      '<button type="button" class="btn primary small" id="agExtractRun">' + ic('sparkle', 'sm') + ' 구조화 실행</button>' +
      SAMPLES.map(function (s, i) { return '<button type="button" class="btn ghost small" data-agsample="' + i + '">가상 예시 ' + (i + 1) + '</button>'; }).join('') +
      '<button type="button" class="btn ghost small" id="agExtractClear">지우기</button>' +
      '</div>');
    h.push('<p class="u-mini" style="margin:8px 0 0">※ 민감정보(주민등록번호·휴대폰·계좌·카드번호)가 보이면 결과에서 자동으로 가려지고 경고가 뜹니다. 가려진 결과만 저장됩니다.</p>');
    h.push('</div>');

    h.push('<div class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('calendar', 'sm') + '구조화 결과 <span class="u-tag">' + (r ? esc(r.at) + ' · ' + r.rawLen + '자' : '아직 실행 전') + '</span></h3></div></div>');
    if (!r) {
      h.push('<div class="u-info">' + ic('info', 'sm') + ' 공지·회신을 붙여 넣고 [구조화 실행]을 누르면 마감일·금액·제출서류·할 일이 여기에 정리됩니다.</div>');
    } else {
      if (r.sensitive && r.sensitive.count) {
        h.push('<div class="u-warn">⚠ 민감정보 <b>' + r.sensitive.count + '건</b> 탐지 — 결과에서 가렸습니다. 원문은 저장하지 않았습니다.<br>' + r.sensitive.items.map(function (x) { return '· ' + esc(x); }).join('<br>') + '</div>');
      } else {
        h.push('<div class="u-ok">✓ 민감정보 패턴(주민등록번호·휴대폰·계좌·카드번호)이 탐지되지 않았습니다.</div>');
      }
      if (r.owner) h.push('<div class="u-info" style="margin-bottom:8px">' + ic('users', 'sm') + ' <b>담당</b>: ' + esc(r.owner) + '</div>');
      h.push('<div class="ag-grid ag-grid-2">');
      // D-Day
      h.push('<div class="ag-box"><h4>📅 마감일 · D-Day <span class="u-tag">' + r.deadlines.length + '</span></h4>' + (r.deadlines.length
        ? r.deadlines.map(function (d, i) {
          var n = diffDays(today, d.norm);
          return '<div class="ag-deadrow"><div class="ag-deadmain">' + (d.label === d.norm ? '<b>' + esc(d.norm) + '</b>' : '<b>' + esc(d.label) + '</b> → ' + esc(d.norm)) + ' <span class="badge ' + ddayCls(n) + '">' + ddayTxt(n) + '</span></div>' +
            '<button type="button" class="btn ghost tiny" data-agaddx="' + i + '">' + ic('plus', 'sm') + ' 만료일 대장에 추가</button></div>';
        }).join('')
        : '<div class="ag-empty-li">날짜 표현이 없습니다.</div>') + '</div>');
      // 금액
      h.push('<div class="ag-box"><h4>💰 금액 <span class="u-tag">' + r.amounts.length + '</span></h4>' + (r.amounts.length
        ? '<div class="ag-chips">' + r.amounts.map(function (m) { return '<span class="ag-chip">' + esc(m) + '</span>'; }).join('') + '</div>'
        : '<div class="ag-empty-li">금액 표현이 없습니다.</div>') + '</div>');
      // 제출서류
      h.push('<div class="ag-box"><h4>📎 제출서류 <span class="u-tag">' + r.docs.length + '</span></h4><ul>' + listOrEmpty(r.docs, '제출서류 후보가 없습니다.') + '</ul></div>');
      // 체크리스트
      h.push('<div class="ag-box"><h4>✅ 담당 체크리스트 <span class="u-tag">' + r.todos.length + '</span></h4><ul>' + listOrEmpty(r.todos, '할 일로 볼 문장이 없습니다.') + '</ul></div>');
      h.push('</div>');
      h.push('<details class="ag-brieffold" style="margin-top:10px"><summary>가려진 원문 보기 (민감정보 마스킹)</summary><pre class="ag-pre">' + esc(r.maskedText) + '</pre></details>');
      h.push('<div class="u-pill-row" style="margin-top:10px"><button type="button" class="btn primary small" id="agExtractCopy">' + ic('copy', 'sm') + ' 구조화 결과 복사</button>' +
        '<button type="button" class="btn ghost small" id="agExtractToHub">' + ic('send', 'sm') + ' 대표 할 일을 브리프 메모로 넘기기</button>' +
        '<span class="u-mini">추출 기록은 아래에 가려진 상태로 최근 20건까지 저장됩니다.</span></div>');
    }
    h.push('</div>');

    h.push('<div class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('list', 'sm') + '최근 구조화 기록 <span class="u-tag">' + a.memos.length + '건</span></h3></div><div class="u-pill-row"><button type="button" class="btn ghost small" id="agMemoClear">' + ic('trash', 'sm') + ' 기록 비우기</button></div></div>');
    if (!a.memos.length) h.push('<div class="u-info">' + ic('info', 'sm') + ' 저장된 구조화 기록이 없습니다.</div>');
    else h.push('<div class="ag-log">' + a.memos.slice(0, 8).map(function (m) {
      return '<div class="ag-logrow"><span class="ag-logts">' + esc(m.at) + '</span><span class="ag-risk">구조화</span><span class="ag-logtx"><b>' + esc((m.title || '').slice(0, 30)) + '</b> · 마감 ' + m.deadlines.length + ' · 금액 ' + m.amounts.length + ' · 서류 ' + m.docs.length + ' · 할 일 ' + m.todos.length + (m.sensitive.count ? ' · <b class="ag-coral">민감 ' + m.sensitive.count + '건 마스킹</b>' : '') + '</span></div>';
    }).join('') + '</div>');
    h.push('</div>');
    host.innerHTML = h.join('');
  }
  function extractPlain(r) {
    var L = [];
    L.push('[공지·문서 → 총무 체크리스트·D-Day] ' + r.at + ' · ' + r.rawLen + '자');
    if (r.title) L.push('제목(추정): ' + r.title);
    if (r.owner) L.push('담당: ' + r.owner);
    if (r.sensitive.count) L.push('⚠ 민감정보 ' + r.sensitive.count + '건 탐지 — 가림: ' + r.sensitive.items.join(' / '));
    L.push('');
    L.push('■ 마감일·D-Day'); (r.deadlines.length ? r.deadlines.map(function (d) { return d.label + ' → ' + d.norm + ' (' + ddayTxt(diffDays(todayYMD(), d.norm)) + ')'; }) : ['(없음)']).forEach(function (x) { L.push('  - ' + x); });
    L.push('■ 금액'); if (r.amounts.length) L.push('  - ' + r.amounts.join(' / ')); else L.push('  - (없음)');
    L.push('■ 제출서류'); (r.docs.length ? r.docs : ['(없음)']).forEach(function (x) { L.push('  - ' + x); });
    L.push('■ 담당 체크리스트'); (r.todos.length ? r.todos : ['(없음)']).forEach(function (x) { L.push('  - ' + x); });
    return L.join('\n');
  }

  /* ---------- 3) 월말 마감 타임라인 보호기 ---------- */
  function renderTimeline() {
    var host = document.getElementById('agPanel-timeline'); if (!host) return;
    var a = A();
    var tl = computeTimeline();
    var h = [];
    h.push('<div class="card ag-mod"><div class="card-head"><div><h3>' + ic('clock', 'sm') + '🗓 월말 마감 타임라인 보호기 <span class="u-tag">Motion · Reclaim형</span></h3><p class="card-sub">원천세·급여일·4대보험·부가세·법인세 같은 반복 루틴과 만료일 대장을 합쳐 <b>앞으로 35일</b>의 마감을 한눈에 보여 주고, 준비 시작일을 <b>영업일 기준으로 앞당겨 분산 자동 배치</b>합니다. 같은 날 마감이 겹치면 충돌로 표시합니다.</p></div></div>');
    h.push('<div class="kpi-grid small ag-kpi4" style="margin-bottom:12px">' +
      '<div class="kpi blue"><div class="kpi-label">' + ic('calendar', 'sm') + '35일 내 마감</div><div class="kpi-value">' + tl.items.length + '<small>건</small></div><div class="kpi-sub">루틴 ' + tl.routineCount + ' · 만료일 대장 ' + tl.expiryCount + '</div></div>' +
      '<div class="kpi coral"><div class="kpi-label">' + ic('alert', 'sm') + 'D-3 임박·지남</div><div class="kpi-value">' + (tl.soon.length + tl.overdue.length) + '<small>건</small></div><div class="kpi-sub">임박 ' + tl.soon.length + ' · 지남 ' + tl.overdue.length + '</div></div>' +
      '<div class="kpi gold"><div class="kpi-label">' + ic('refresh', 'sm') + '준비일 분산 조정</div><div class="kpi-value">' + tl.shifted + '<small>건</small></div><div class="kpi-sub">준비일 겹침 → 앞당겨 분산</div></div>' +
      '<div class="kpi emerald"><div class="kpi-label">' + ic('search', 'sm') + '같은 날 마감 충돌</div><div class="kpi-value">' + tl.collisions.length + '<small>건</small></div><div class="kpi-sub">' + (tl.collisions.length ? tl.collisions.map(function (c) { return c.date.slice(5) + ' ' + c.count + '건'; }).join(' · ') : '충돌 없음') + '</div></div>' +
      '</div>');
    if (tl.overdue.length) h.push('<div class="u-warn">⛔ 기한이 지난 항목 ' + tl.overdue.length + '건 — ' + tl.overdue.map(function (x) { return esc(x.name) + '(' + ddayTxt(x.dday) + ')'; }).join(', ') + '. 지금 바로 처리 여부를 확인하세요.</div>');
    if (tl.collisions.length) h.push('<div class="u-warn">△ 같은 날 마감 ' + tl.collisions.length + '건 — ' + tl.collisions.map(function (c) { return c.date + ' ' + c.names.map(esc).join(' ↔ '); }).join(' / ') + '. 준비일을 앞당겨 분산했습니다.</div>');
    if (tl.soon.length) h.push('<div class="u-info" style="margin-bottom:8px">' + ic('clock', 'sm') + ' <b>3일 내 마감</b>: ' + tl.soon.map(function (x) { return esc(x.name) + ' (' + ddayTxt(x.dday) + ')'; }).join(', ') + '</div>');

    if (!tl.items.length) {
      h.push('<div class="u-info">' + ic('info', 'sm') + ' 앞으로 35일 안에 예정된 마감이 없습니다. 아래 루틴을 켜거나 만료일 대장에 항목을 추가하면 여기에 표시됩니다.</div>');
    } else {
      h.push('<div class="u-table-wrap"><table class="u-tbl ag-tl-tbl"><thead><tr><th>D-Day</th><th>마감</th><th>항목</th><th>준비 시작일</th><th>구분</th></tr></thead><tbody>');
      tl.items.forEach(function (it) {
        var dcls = ddayCls(it.dday);
        h.push('<tr class="' + (it.dday < 0 ? 'row-urgent' : it.dday <= 3 ? 'row-warn' : '') + '">' +
          '<td><span class="badge ' + dcls + '">' + ddayTxt(it.dday) + '</span>' + (it.type === 'expiry' ? '' : '') + '</td>' +
          '<td><b>' + esc(it.due) + '</b> (' + H.weekdayKR(it.due) + ')</td>' +
          '<td><b>' + esc(it.name) + '</b>' + (it.shifted ? ' <span class="badge gold">준비일 앞당김</span>' : '') + (it.owner ? ' <span class="u-mini">담당 ' + esc(it.owner) + '</span>' : '') + '</td>' +
          '<td>' + esc(it.prep) + ' <span class="u-mini">(' + ddayTxt(it.prepDday) + ')</span></td>' +
          '<td>' + (it.type === 'expiry' ? '<span class="badge violet">만료일 대장 연동</span>' : '<span class="badge blue">반복 루틴</span>') + '</td></tr>');
      });
      h.push('</tbody></table></div>');
      h.push('<p class="u-mini" style="margin:8px 0 0">※ 이 타임라인은 이 화면 안의 계획표입니다. 구글·아웃룩 캘린더로 자동 등록·초대하지 않습니다. 만료일 대장 항목은 [오늘의 총무]의 만료일 대장에서 추가·수정하세요.</p>');
    }
    h.push('</div>');

    // 루틴 편집
    h.push('<section class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('refresh', 'sm') + '반복 루틴 설정 <span class="u-tag">' + a.routines.length + '개</span></h3><p class="card-sub">매월 반복되는 총무 마감을 고칠 수 있습니다. 켜기/끄기, 마감일(1~31), 준비 시작(영업일 전)을 바꾸면 타임라인이 바로 다시 계산됩니다.</p></div></div>');
    h.push('<div class="ag-routine-list">');
    a.routines.forEach(function (r) {
      h.push('<div class="ag-routine" data-agroutine="' + esc(r.id) + '">' +
        '<label class="ag-rchk"><input type="checkbox" data-agrf="on"' + (r.on ? ' checked' : '') + '> <b>' + esc(r.name) + '</b></label>' +
        '<span class="u-mini">' + esc(r.months && r.months.length ? r.months.join('·') + '월만' : '매월') + (r.note ? ' · ' + esc(r.note) : '') + '</span>' +
        (r.usePayrollDay
          ? '<span class="u-mini">마감일 = 프로필 급여일 (' + (num((st().profile || {}).payrollDay) || 10) + '일)</span>'
          : '<label class="u-mini">마감일 <input type="number" class="u-inline-in ag-numin" data-agrf="day" min="1" max="31" value="' + (num(r.day) || 1) + '"> 일</label>') +
        '<label class="u-mini">준비 <input type="number" class="u-inline-in ag-numin" data-agrf="advance" min="0" max="15" value="' + (num(r.advance) || 0) + '"> 영업일 전</label>' +
        (r.custom ? '<button type="button" class="btn ghost tiny" data-agdelroutine="' + esc(r.id) + '">' + ic('trash', 'sm') + ' 삭제</button>' : '') +
        '</div>');
    });
    h.push('</div>');
    h.push('<div class="ag-fields" style="margin-top:10px">' +
      '<label class="ag-f ag-f-wide"><span>새 루틴 이름</span><input type="text" id="agRtName" maxlength="40" placeholder="예: 경비원 직무교육 일정 확인" value="' + esc(newRoutine.name) + '"></label>' +
      '<label class="ag-f"><span>마감일 (1~31)</span><input type="number" id="agRtDay" min="1" max="31" value="' + esc(newRoutine.day) + '"></label>' +
      '<label class="ag-f"><span>준비 시작 (영업일 전)</span><input type="number" id="agRtAdv" min="0" max="15" value="' + esc(newRoutine.advance) + '"></label>' +
      '<label class="ag-f"><span>특정 월만 (선택, 예: 1,7)</span><input type="text" id="agRtMonths" maxlength="20" placeholder="비우면 매월" value="' + esc(newRoutine.months) + '"></label>' +
      '</div>');
    h.push('<div class="u-pill-row" style="margin-top:10px"><button type="button" class="btn primary small" id="agRtAdd">' + ic('plus', 'sm') + ' 루틴 추가</button><button type="button" class="btn ghost small" id="agRtReset">' + ic('refresh', 'sm') + ' 기본 루틴으로 되돌리기</button></div>');
    h.push('</section>');

    host.innerHTML = h.join('');
  }

  /* ---------- 4) TOP 3 비교 보드 ---------- */
  function renderBench() {
    var host = document.getElementById('agPanel-bench'); if (!host) return;
    var h = [];
    h.push('<div class="card ag-mod ag-hero"><div class="card-head"><div><h3>' + ic('sparkle', 'sm') + '⚡ 모티프: 클릭AI (구 메멘토AI) — 모바일 유즈 기반 AI 에이전트</h3></div></div>');
    h.push('<ul class="ag-factlist">' + CLICKAI_FACTS.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>');
    h.push('<div class="ag-principles">' + CLICKAI_PRINCIPLES.map(function (p) {
      return '<div class="ag-princ"><b>' + esc(p.k) + '</b><p><span class="ag-arrow">→</span> ' + esc(p.app) + '</p><p class="ag-limit">한계: ' + esc(p.limit) + '</p></div>';
    }).join('') + '</div>');
    h.push('<p class="u-mini" style="margin:10px 0 0"><b>정직 고지</b> — 클릭AI는 OS 레벨 접근성 권한으로 다른 앱 화면을 대신 조작하지만, 이 앱은 정적 웹앱(PWA)이라 그렇게 하지 못합니다. 위 5가지 신뢰 원칙을 <b>승인형 브리프 · 원탭 복사 · 공식 포털 직링크 · 개입/중단 로그 · 이중 승인 게이트</b>로 대체해 구현했습니다.</p>');
    h.push('</div>');

    h.push('<div class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('scales', 'sm') + '🌍 글로벌 최상위 TOP 3 <span class="u-tag">2026 기준</span></h3></div></div>');
    h.push('<div class="ag-tablewrap"><table class="ag-tbl"><thead><tr><th>#</th><th>서비스</th><th>핵심 기능</th><th>이 도구가 가져온 것</th><th>한계 · 정직 고지</th></tr></thead><tbody>');
    BENCH_GLOBAL.forEach(function (b) {
      h.push('<tr><td><span class="ag-rank">' + esc(b.rank) + '</span></td><td><b>' + esc(b.name) + '</b><br><span class="u-mini">' + esc(b.region) + '</span></td><td>' + esc(b.focus) + '</td><td>' + esc(b.took) + '</td><td>' + esc(b.limit) + '</td></tr>');
    });
    h.push('</tbody></table></div></div>');

    h.push('<div class="card ag-mod" style="margin-top:14px"><div class="card-head"><div><h3>' + ic('flag', 'sm') + '🏆 국내 최상위 TOP 3 <span class="u-tag">2026 기준</span></h3></div></div>');
    h.push('<div class="ag-tablewrap"><table class="ag-tbl"><thead><tr><th>#</th><th>서비스</th><th>핵심 기능</th><th>이 도구가 가져온 것</th><th>한계 · 정직 고지</th></tr></thead><tbody>');
    BENCH_DOMESTIC.forEach(function (b) {
      h.push('<tr><td><span class="ag-rank">' + esc(b.rank) + '</span></td><td><b>' + esc(b.name) + '</b><br><span class="u-mini">' + esc(b.region) + '</span></td><td>' + esc(b.focus) + '</td><td>' + esc(b.took) + '</td><td>' + esc(b.limit) + '</td></tr>');
    });
    h.push('</tbody></table></div>');
    h.push('<p class="u-mini" style="margin:10px 0 0">' + esc(BENCH_NOTE) + '</p>');
    h.push('<p class="u-mini" style="margin:4px 0 0">' + esc(BENCH_SOURCES) + '</p>');
    h.push('</div>');
    host.innerHTML = h.join('');
  }

  var lastRendered = '';
  function renderAll() {
    var a = A();
    renderSubtabs();
    renderHub();
    renderExtract();
    renderTimeline();
    renderBench();
    if (H.injectIcons) H.injectIcons(document);
  }
  function renderAllGuarded() {
    try { renderAll(); } catch (e) { if (window.console) console.error('[SMBAGENT]', e); }
  }

  /* ============================================================
   * 동작
   * ============================================================ */
  function createTask() {
    var a = A();
    var p = presetOf(a.sel.preset) || PRESETS[0];
    if (!drafts.who && !drafts.place && !drafts.memo) { toast('대상·건명·메모 중 하나 이상 입력해 주세요'); return; }
    if (!a.prefs.scopes.doc && !a.prefs.scopes.plan) { toast('사전 허용 범위를 최소 1개 켜야 브리프를 만들 수 있습니다'); return; }
    if (!a.prefs.nologin) { toast('로그인 정보 미저장 원칙 확인에 체크해 주세요'); return; }
    var f = { who: drafts.who.trim(), place: drafts.place.trim(), when: drafts.when.trim(), memo: drafts.memo.trim() };
    var t = {
      id: uid('agtask'), presetId: p.id, risk: p.risk, riskCls: p.riskCls,
      title: p.name + (f.who ? ' · ' + f.who : ''),
      fields: f, steps: p.steps.slice(), stepIdx: 0, status: '진행중',
      mode: a.prefs.mode, gate: { a: false, b: false },
      brief: p.brief(f), createdAt: nowStamp()
    };
    a.tasks.unshift(t);
    if (a.tasks.length > 30) a.tasks.length = 30;
    a.sel.taskId = t.id;
    log('생성', t.title, '브리프 생성 · 위험도 ' + p.risk + ' · 실행 모드 ' + (t.mode === 'cloud' ? 'PC·웹 브리프 분리' : '내 폰 직접 실행 안내') + ' · 로그인 정보 미저장 원칙 확인');
    save(); renderAllGuarded();
    toast('승인형 브리프를 만들었습니다 — [3]에서 단계를 진행하세요');
    try { var c = document.querySelector('#agPanel-hub .ag-task'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'center' }); } catch (e) {}
  }

  function taskAction(act, id) {
    var a = A();
    var t = taskById(id); if (!t) return;
    if (act === 'next') {
      if (t.status === '일시정지') { toast('일시정지 상태입니다 — [▶ 재개]를 먼저 누르세요'); return; }
      if (t.status !== '진행중') return;
      if (t.stepIdx < t.steps.length - 1) {
        t.stepIdx++;
        log('진행', t.title, '단계 ' + (t.stepIdx + 1) + '/' + t.steps.length + ' · ' + t.steps[t.stepIdx]);
      } else {
        t.status = '승인대기';
        log('진행', t.title, '모든 단계 완료 — 사람 승인 대기');
      }
      save(); renderAllGuarded(); return;
    }
    if (act === 'pause') {
      if (t.status === '진행중') { t.status = '일시정지'; log('일시정지', t.title, '진행을 잠시 멈췄습니다 — 언제든 재개할 수 있습니다'); toast('일시정지했습니다'); }
      else if (t.status === '일시정지') { t.status = '진행중'; log('재개', t.title, '진행을 다시 시작했습니다'); toast('재개했습니다'); }
      save(); renderAllGuarded(); return;
    }
    if (act === 'stop') {
      if (t.status === '중단됨' || t.status === '승인완료') return;
      t.status = '중단됨';
      log('즉시 중단', t.title, 'Kill-Switch — 이후 단계 실행과 승인 복사를 중지했습니다');
      save(); renderAllGuarded(); toast('즉시 중단했습니다 — 이 작업은 더 이상 진행·승인되지 않습니다');
      return;
    }
    if (act === 'approve') {
      if (t.status === '중단됨') { toast('즉시 중단된 작업은 승인할 수 없습니다 — 새 브리프를 만들어 주세요'); return; }
      if (t.status === '승인완료') { toast('이미 승인된 작업입니다'); return; }
      if (t.status === '일시정지') { toast('일시정지 상태입니다 — [▶ 재개] 후 승인하세요'); return; }
      if (!gateOk(t)) { toast('승인 게이트를 먼저 확인해 주세요 (아래 체크박스)'); return; }
      t.status = '승인완료'; t.approvedAt = nowStamp();
      log('승인 후 복사', t.title, '사람 승인 게이트 통과 → 브리프를 클립보드로 복사');
      save(); renderAllGuarded();
      H.copyText(t.brief, '승인 완료 — 브리프를 복사했습니다. 공식 포털·앱에서 직접 진행하세요');
      return;
    }
  }

  function onClick(ev) {
    var t = ev.target;
    if (!t.closest) return;
    var a = A();

    var sub = t.closest('[data-agsub]');
    if (sub) { a.sub = sub.getAttribute('data-agsub'); save(); renderSubtabs(); return; }

    var pre = t.closest('[data-agpreset]');
    if (pre) { a.sel.preset = pre.getAttribute('data-agpreset'); save(); renderAllGuarded(); return; }

    var mode = t.closest('[data-agmode]');
    if (mode) { a.prefs.mode = mode.getAttribute('data-agmode') === 'cloud' ? 'cloud' : 'phone'; log('설정', '', '실행 모드 변경 — ' + (a.prefs.mode === 'cloud' ? 'PC·웹 브리프 분리' : '내 폰 직접 실행 안내')); save(); renderAllGuarded(); return; }

    var act = t.closest('[data-agaction]');
    if (act) { taskAction(act.getAttribute('data-agaction'), act.getAttribute('data-agtask')); return; }

    if (t.closest('#agCreate')) { createTask(); return; }
    if (t.closest('#agLogJson')) {
      H.downloadFile('smb-office-hub-agent-log-' + todayYMD() + '.json', JSON.stringify({ app: 'smb-office-hub', version: '2.3', exportedAt: new Date().toISOString(), logs: a.logs }, null, 2), 'application/json;charset=utf-8');
      toast('감사 로그 JSON을 내려받았습니다'); return;
    }
    if (t.closest('#agLogCsv')) {
      var rows = [['시각', '구분', '작업', '내용']];
      a.logs.forEach(function (l) { rows.push([l.ts, l.kind, l.task, l.text]); });
      H.downloadFile('smb-office-hub-agent-log-' + todayYMD() + '.csv', H.toCSVBOM(rows), 'text/csv;charset=utf-8');
      toast('감사 로그 CSV를 내려받았습니다'); return;
    }
    if (t.closest('#agLogClear')) {
      if (!a.logs.length) { toast('비울 로그가 없습니다'); return; }
      if (!window.confirm('감사 로그를 모두 비울까요? 되돌릴 수 없습니다.')) return;
      a.logs = []; save(); renderAllGuarded(); toast('감사 로그를 비웠습니다'); return;
    }

    /* 2) 구조화 */
    var smp = t.closest('[data-agsample]');
    if (smp) { extractDraft = SAMPLES[Number(smp.getAttribute('data-agsample')) || 0]; renderExtract(); toast('가상 예시를 불러왔습니다 — 자유롭게 고쳐 보세요'); return; }
    if (t.closest('#agExtractClear')) { extractDraft = ''; a.extract = null; save(); renderExtract(); return; }
    if (t.closest('#agExtractRun')) {
      var tx = (document.getElementById('agExtractText') || {}).value || '';
      if (!tx.trim()) { toast('공지·회신을 붙여 넣거나 [가상 예시]를 불러와 주세요'); return; }
      var r = extractDocFromText(tx);
      a.extract = r;
      a.memos.unshift({ at: r.at, title: r.title, deadlines: r.deadlines, amounts: r.amounts, docs: r.docs, todos: r.todos, sensitive: r.sensitive, owner: r.owner });
      if (a.memos.length > 20) a.memos.length = 20;
      extractDraft = r.maskedText;
      log('구조화', r.title || '', '공지 → 체크리스트 ' + r.todos.length + ' · 마감 ' + r.deadlines.length + ' · 서류 ' + r.docs.length + ' · 민감정보 ' + r.sensitive.count + '건 마스킹');
      save(); renderExtract();
      toast('구조화했습니다' + (r.sensitive.count ? ' — 민감정보 ' + r.sensitive.count + '건을 가렸습니다' : ''));
      return;
    }
    if (t.closest('#agExtractCopy')) { if (a.extract) H.copyText(extractPlain(a.extract), '구조화 결과를 복사했습니다'); return; }
    if (t.closest('#agExtractToHub')) {
      if (!a.extract) return;
      drafts.memo = (a.extract.todos[0] || a.extract.title || '').slice(0, 120);
      drafts.when = a.extract.deadlines.length ? a.extract.deadlines[0].norm : drafts.when;
      drafts.who = a.extract.owner || drafts.who;
      drafts.place = (a.extract.title || '').slice(0, 50);
      a.sub = 'hub'; save(); renderAllGuarded(); toast('구조화 결과를 [승인형 총무 액션 허브] 입력칸으로 넘겼습니다'); return;
    }
    if (t.closest('#agMemoClear')) {
      if (!a.memos.length) return;
      if (!window.confirm('최근 구조화 기록을 비울까요?')) return;
      a.memos = []; save(); renderExtract(); toast('구조화 기록을 비웠습니다'); return;
    }
    var addx = t.closest('[data-agaddx]');
    if (addx) {
      if (!a.extract) return;
      var dl = a.extract.deadlines[Number(addx.getAttribute('data-agaddx'))];
      if (!dl) return;
      var title = (a.extract.title || '공지 마감').slice(0, 46);
      if (!window.confirm('만료일 대장에 추가할까요?\n\n항목: ' + title + '\n만료일: ' + dl.norm + '\n구분: ' + guessExpiryCat(a.extract.maskedText)) ) return;
      var s = st();
      if (!Array.isArray(s.expiries)) s.expiries = [];
      s.expiries.push({ id: uid('x'), title: title, category: guessExpiryCat(a.extract.maskedText), dueDate: dl.norm, owner: a.extract.owner || '총무', memo: 'v2.3 공지 구조화에서 추가 (마감 표현: ' + dl.label + ')' });
      log('만료일 대장 연동', title, '공지 구조화 → 만료일 대장에 추가 (' + dl.norm + ')');
      save();
      if (H.renderAll) H.renderAll();
      renderAllGuarded();
      toast('만료일 대장에 추가했습니다 — [오늘의 총무] 만료일 대장에서 확인하세요');
      return;
    }

    /* 3) 타임라인 루틴 */
    if (t.closest('#agRtAdd')) {
      var nm = ((document.getElementById('agRtName') || {}).value || '').trim();
      var day = num((document.getElementById('agRtDay') || {}).value);
      var adv = num((document.getElementById('agRtAdv') || {}).value);
      var ms = ((document.getElementById('agRtMonths') || {}).value || '').replace(/\s/g, '');
      if (!nm) { toast('루틴 이름을 입력해 주세요'); return; }
      if (!day || day < 1 || day > 31) { toast('마감일은 1~31 사이로 입력해 주세요'); return; }
      var months = ms ? ms.split(',').map(function (x) { return num(x); }).filter(function (x) { return x >= 1 && x <= 12; }) : [];
      a.routines.push({ id: uid('rt'), name: nm.slice(0, 40), day: day, months: months, advance: Math.max(0, Math.min(15, adv)), on: true, custom: true, note: months.length ? months.join('·') + '월만' : '매월' });
      newRoutine = { name: '', day: '20', advance: '3', months: '' };
      log('루틴 추가', nm, '마감일 ' + day + '일 · 준비 ' + adv + '영업일 전');
      save(); renderAllGuarded(); toast('반복 루틴을 추가했습니다'); return;
    }
    if (t.closest('#agRtReset')) {
      if (!window.confirm('기본 루틴 5개로 되돌릴까요? 추가한 사용자 루틴은 사라집니다.')) return;
      a.routines = defRoutines(st().profile); save(); renderAllGuarded(); toast('기본 루틴으로 되돌렸습니다'); return;
    }
    var delr = t.closest('[data-agdelroutine]');
    if (delr) {
      var rid = delr.getAttribute('data-agdelroutine');
      a.routines = a.routines.filter(function (r) { return r.id !== rid; });
      log('루틴 삭제', '', '사용자 루틴 삭제'); save(); renderAllGuarded(); return;
    }

    /* 나머지(a 태그 등)는 기본 동작 */
  }

  function onChange(ev) {
    var t = ev.target; if (!t || !t.getAttribute) return;
    var a = A();
    var sc = t.getAttribute('data-agscope');
    if (sc) { a.prefs.scopes[sc] = !!t.checked; log('설정', '', '사전 허용 범위 — ' + sc + ' ' + (t.checked ? '허용' : '꺼짐')); save(); renderAllGuarded(); return; }
    if (t.id === 'agNoLogin') { a.prefs.nologin = !!t.checked; log('설정', '', '로그인 정보 미저장 원칙 확인 ' + (t.checked ? '체크' : '해제')); save(); renderAllGuarded(); return; }
    var gate = t.getAttribute('data-aggate');
    if (gate) {
      var id = t.getAttribute('data-agtask'); var task = taskById(id); if (!task) return;
      if (!task.gate) task.gate = { a: false, b: false };
      task.gate[gate] = !!t.checked; save(); renderAllGuarded(); return;
    }
    var rf = t.getAttribute('data-agrf');
    if (rf) {
      var row = t.closest ? t.closest('[data-agroutine]') : null; if (!row) return;
      var rid = row.getAttribute('data-agroutine');
      var r = null; for (var i = 0; i < a.routines.length; i++) if (a.routines[i].id === rid) r = a.routines[i];
      if (!r) return;
      if (rf === 'on') r.on = !!t.checked;
      else if (rf === 'day') r.day = Math.max(1, Math.min(31, num(t.value) || 1));
      else if (rf === 'advance') r.advance = Math.max(0, Math.min(15, num(t.value) || 0));
      log('루틴 수정', r.name, rf + ' → ' + t.value);
      save(); renderAllGuarded(); return;
    }
  }

  function onInput(ev) {
    var t = ev.target; if (!t || !t.id) return;
    if (t.id === 'agWho') drafts.who = t.value;
    else if (t.id === 'agPlace') drafts.place = t.value;
    else if (t.id === 'agWhen') drafts.when = t.value;
    else if (t.id === 'agMemo') drafts.memo = t.value;
    else if (t.id === 'agExtractText') extractDraft = t.value;
    else if (t.id === 'agRtName') newRoutine.name = t.value;
    else if (t.id === 'agRtDay') newRoutine.day = t.value;
    else if (t.id === 'agRtAdv') newRoutine.advance = t.value;
    else if (t.id === 'agRtMonths') newRoutine.months = t.value;
  }

  function boot() {
    var host = document.querySelector('.tab-panel[data-panel="agentdesk"]');
    if (!host) return;
    A();
    renderAllGuarded();
    host.addEventListener('click', onClick);
    host.addEventListener('change', onChange);
    host.addEventListener('input', onInput);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.SMBAGENT = { version: '2.3.0', render: renderAllGuarded, computeTimeline: computeTimeline, extractDocFromText: extractDocFromText, detectSensitive: detectSensitive, state: A };
})();
