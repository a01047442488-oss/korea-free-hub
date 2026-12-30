/* 중개데스크 1번지 (Broker Desk 1st) v1.3 — ⚡ 승인형 액션 데스크 (66회차 ④ · 클릭AI(구 메멘토AI)형)
 * 1) 클릭AI형 승인형 워크플로우 허브(HITL) — 프리셋·위험도·실행 모드·사전 허용 범위·Kill-Switch 감사 로그
 * 2) Notion 3.0·에이닷형 상담 메모 → 액션아이템 추출기 (규칙 기반 오프라인 · 민감정보 마스킹)
 * 3) Motion·Reclaim형 하루 자동 배치 + 집중 블록 보호
 * 4) 글로벌·국내 TOP 3 + 클릭AI 벤치마크 비교 보드
 * · 모든 기록은 이 브라우저 localStorage('brokerdesk1st_actiondesk_v13')에만 저장 — 기존 v1.0~v1.2 데이터·탭은 그대로 보존
 * · OS 레벨 타 앱 화면 조작·자동 로그인·자동 제출·자동 발송 없음 (승인형 브리프 + 원탭 복사 + 공식 직링크로 대체) */
(function () {
  'use strict';

  var KEY = 'brokerdesk1st_actiondesk_v13';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function nowStamp() { var d = new Date(); return todayStr() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function parseYMD(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]); d.setHours(12, 0, 0, 0); return d;
  }
  function ymd(y, m, d) { var t = new Date(y, m - 1, d); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function addDaysStr(base, n) {
    var d = parseYMD(base) || parseYMD(todayStr()); d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function diffDays(s) { var d = parseYMD(s); if (!d) return null; var t = new Date(); t.setHours(12, 0, 0, 0); return Math.round((d - t) / 86400000); }
  function fmtN(n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR'); }
  function uid(p) { return (p || 'ad') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }
  function copyText(text, okMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta);
        ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
        toast(okMsg || '복사했습니다');
      } catch (e) { toast('복사가 막혀 있습니다 — 브리프를 길게 눌러 직접 복사해 주세요'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다'); }, fallback);
    } else fallback();
  }
  function download(filename, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
    } catch (e) { toast('내려받기를 만들지 못했습니다'); }
  }
  function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"'; }

  /* ============================================================
   * 프리셋 5종 (업무 유형별 승인형 워크플로우)
   * ============================================================ */
  var PRESETS = [
    {
      id: 'visit', icon: 'ic-clock', name: '매물 답사 일정 조율', risk: '낮음', riskCls: 'ok',
      desc: '고객·물건·희망 일시를 정리해 답사 후보 일정과 확인 문자 초안을 만듭니다.',
      steps: ['요청·물건 정리', '답사 후보 일정 2개 제안', '확인 문자 초안 작성', '일정 확정·기록'],
      brief: function (f) {
        var who = f.who || '고객', place = f.place || '문의 매물', when = f.when || '희망 일시 미입력';
        return [
          '■ 매물 답사 일정 조율 브리프  [' + nowStamp() + ']',
          '· 대상: ' + who + ' / 물건: ' + place + ' / 희망 일시: ' + when,
          '· 메모: ' + (f.memo || '—'),
          '',
          '[1] 고객에게 보낼 확인 문자 초안 — 복사해 직접 발송하세요',
          who + '님, 안녕하세요. 문의하신 ' + place + ' 답사 일정 안내드립니다.',
          '가능한 시간 두 가지를 말씀드리니 편하신 쪽으로 회신 부탁드립니다.',
          '  ① ' + when,
          '  ② ' + when + ' 이후 1시간(또는 다음 날 같은 시간)',
          '확정되면 주소·주차 안내를 다시 보내드리겠습니다. 감사합니다.',
          '',
          '[2] 사무실 준비 체크리스트',
          '□ 등기부등본·건축물대장 최신본 확인',
          '□ 매물 현장 사진·평면·주차 안내 준비',
          '□ 같은 시간대 현장 임장·집중 블록과 겹치지 않는지 확인',
          '□ 중개대상물 확인·설명서 안내 준비',
          '',
          '[3] 승인 게이트 — 전달 전에 사람이 내용을 확인하고 최종 승인해야 합니다.'
        ].join('\n');
      }
    },
    {
      id: 'renewal', icon: 'ic-bell', name: '임대차 만기 갱신 알림', risk: '중간', riskCls: 'warn',
      desc: '만기 D-90/D-60/D-30 안내 문자와 갱신 협의 체크리스트를 만듭니다.',
      steps: ['계약·만기일 확인', '갱신 안내 문구 초안', '조건 조율 항목 정리', '회신 기한·기록 정리'],
      brief: function (f) {
        var who = f.who || '임차인', place = f.place || '해당 물건', when = f.when || '만기일 미입력';
        return [
          '■ 임대차 만기 갱신 알림 브리프  [' + nowStamp() + ']',
          '· 대상: ' + who + ' / 물건: ' + place + ' / 만기·기한: ' + when,
          '· 메모: ' + (f.memo || '—'),
          '',
          '[1] 갱신 안내 문자 초안 — 복사해 직접 발송하세요',
          who + '님, 안녕하세요. ' + place + ' 임대차 계약 만기(' + when + ')가 다가와 안내드립니다.',
          '갱신 의사와 희망 조건(보증금·월세·기간)을 편하게 회신해 주시면 조율하겠습니다.',
          '회신이 어려우시면 통화 가능한 시간을 알려주세요.',
          '',
          '[2] 갱신 협의 체크리스트',
          '□ 계약갱신요구권 행사 기한(만기 6개월~2개월 전) 확인',
          '□ 주변 시세·법정 인상률 상한(5% 등) 확인',
          '□ 보증금 반환·증액 자금 계획 확인(임대인)',
          '□ 확정일자·전입신고·보증보험 갱신 안내',
          '',
          '[3] 승인 게이트 — 금액·조건이 들어가는 문구이므로 사람 최종 승인 후 복사하세요.'
        ].join('\n');
      }
    },
    {
      id: 'special', icon: 'ic-doc', name: '계약서 특약 검토 요청', risk: '민감-필수승인', riskCls: 'bad',
      desc: '특약 후보·확인 필요 서류를 정리해 검토 요청 브리프를 만듭니다. 금액·계약 조건이 들어가 민감 작업입니다.',
      steps: ['특약 쟁점 정리', '근거 법령·서류 확인 목록', '검토 요청 문구 초안', '2단계 승인 후 전달'],
      brief: function (f) {
        var who = f.who || '검토 담당자', place = f.place || '계약 건', when = f.when || '검토 희망일 미입력';
        return [
          '■ 계약서 특약 검토 요청 브리프  [' + nowStamp() + ']',
          '· 대상: ' + who + ' / 계약 건: ' + place + ' / 검토 희망일: ' + when,
          '· 쟁점 메모: ' + (f.memo || '—'),
          '',
          '[1] 검토 요청 문구 초안 — 복사해 직접 전달하세요',
          '안녕하세요. ' + place + ' 관련하여 아래 특약 사항 검토를 부탁드립니다.',
          '- 쟁점: ' + (f.memo || '특약 문구의 효력·범위 확인'),
          '- 검토 희망일: ' + when,
          '검토 의견과 수정 제안을 회신해 주시면 반영하겠습니다.',
          '',
          '[2] 확인이 필요한 서류·근거',
          '□ 등기부등본·건축물대장·토지이용계획 확인',
          '□ 임대차 계약서 초안·중개대상물 확인·설명서',
          '□ 특약별 근거 법령(주택임대차보호법·상가건물임대차보호법 등) 최신본',
          '□ 공인중개사법 시행규칙 별표·중개보수 상한 확인',
          '',
          '[3] 민감-필수승인 — ① 담당 확인 + ② 최종 승인(2단계)을 모두 거쳐야 복사가 열립니다.',
          '※ 이 브리프는 작성 보조용이며 법률 자문이 아닙니다.'
        ].join('\n');
      }
    },
    {
      id: 'repair', icon: 'ic-tools', name: '수선 접수 전달', risk: '낮음', riskCls: 'ok',
      desc: '수선 접수 내용을 시공업체에 전달할 견적 요청 브리프로 정리합니다.',
      steps: ['증상·부위 정리', '현장 정보·긴급도 정리', '견적 요청 문구 초안', '전달·기록'],
      brief: function (f) {
        var who = f.who || '시공업체', place = f.place || '현장 미입력', when = f.when || '방문 희망일 미입력';
        return [
          '■ 수선 접수 전달 브리프  [' + nowStamp() + ']',
          '· 전달 대상: ' + who + ' / 현장: ' + place + ' / 방문 희망일: ' + when,
          '· 증상·메모: ' + (f.memo || '—'),
          '',
          '[1] 시공업체 견적 요청 문자 초안 — 복사해 직접 발송하세요',
          '안녕하세요. ' + place + ' 수선 건으로 견적 요청드립니다.',
          '- 증상: ' + (f.memo || '현장 확인 후 안내'),
          '- 방문 희망일: ' + when,
          '방문 가능 일시와 예상 견적(자재·인건비 구분)을 회신해 주시면 감사하겠습니다.',
          '',
          '[2] 전달 전 체크리스트',
          '□ 누수·전기 등 안전 위험 여부 확인 → 위험 시 즉시 조치 요청',
          '□ 임대인·임차인 중 비용 부담 주체 확인',
          '□ 접수 기록(수선 접수 탭)과 같은 내용인지 확인',
          '□ 완료 후 사진·영수증 받기',
          '',
          '[3] 승인 게이트 — 전달 전에 사람이 내용을 확인하고 최종 승인해야 합니다.'
        ].join('\n');
      }
    },
    {
      id: 'brief', icon: 'ic-user-plus', name: '고객 방문 전 브리프', risk: '중간', riskCls: 'warn',
      desc: '방문 전 고객 요약·확인 서류·질문 포인트를 한 장 브리프로 만듭니다.',
      steps: ['고객·물건 요약', '확인 서류·질문 포인트', '방문 동선·시간 배치', '방문 후 팔로업 예약'],
      brief: function (f) {
        var who = f.who || '고객', place = f.place || '상담 장소 미입력', when = f.when || '방문 일시 미입력';
        return [
          '■ 고객 방문 전 브리프  [' + nowStamp() + ']',
          '· 고객: ' + who + ' / 장소: ' + place + ' / 일시: ' + when,
          '· 요약 메모: ' + (f.memo || '—'),
          '',
          '[1] 방문 전 30초 요약',
          '- 고객: ' + who + ' · 핵심 요청: ' + (f.memo || '메모 참고'),
          '- 일시·장소: ' + when + ' / ' + place,
          '',
          '[2] 확인 서류·질문 포인트',
          '□ 등기부등본·건축물대장·토지이용계획 열람본',
          '□ 매물 시세·최근 실거래가 메모',
          '□ 고객 요구 조건(예산·입주 시기·면적) 재확인 질문',
          '□ 다음 단계(임장·계약) 일정 제안 2개',
          '',
          '[3] 승인 게이트 — 고객에게 전달할 요약이므로 사람 최종 승인 후 복사하세요.'
        ].join('\n');
      }
    }
  ];
  function presetOf(id) { for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i]; return PRESETS[0]; }

  var LOCKED_SCOPES = [
    { id: 'send', label: '문자·카카오톡 자동 발송' },
    { id: 'call', label: '전화 걸기·통화' },
    { id: 'portal', label: '외부 포털 자동 입력·제출' },
    { id: 'pay', label: '결제·계약 체결' }
  ];
  var ALLOW_SCOPES = [
    { id: 'doc', label: '브리프·문자 초안 생성' },
    { id: 'plan', label: '일정·체크리스트 정리' }
  ];

  /* ============================================================
   * 하루 배치 기본 보호 블록
   * ============================================================ */
  function defBlocks() {
    return [
      { id: 'bl-field', name: '현장 임장·이동', start: '10:00', end: '11:30', kind: 'field' },
      { id: 'bl-lunch', name: '점심·휴식', start: '12:00', end: '13:00', kind: 'rest' },
      { id: 'bl-focus', name: '집중 블록 (계약서·특약 검토)', start: '15:00', end: '16:30', kind: 'focus' }
    ];
  }
  function defState() {
    return {
      sub: 'hub',
      sel: { preset: 'visit', taskId: '' },
      prefs: { mode: 'phone', scopes: { doc: true, plan: true } },
      tasks: [], logs: [], memos: [],
      extract: null,
      day: { blocks: defBlocks(), items: [] }
    };
  }
  var state = defState();
  var drafts = { who: '', place: '', when: '', memo: '' };
  var extractDraft = '';
  var newBlock = { name: '', start: '', end: '', kind: 'field' };
  var newItem = { name: '', pri: '중간', min: '30', due: '' };

  function normalize() {
    if (!state || typeof state !== 'object') state = defState();
    var d = defState();
    if (!Array.isArray(state.tasks)) state.tasks = [];
    if (!Array.isArray(state.logs)) state.logs = [];
    if (!Array.isArray(state.memos)) state.memos = [];
    if (!state.prefs || typeof state.prefs !== 'object') state.prefs = d.prefs;
    if (state.prefs.mode !== 'cloud') state.prefs.mode = 'phone';
    if (!state.prefs.scopes || typeof state.prefs.scopes !== 'object') state.prefs.scopes = d.prefs.scopes;
    if (typeof state.prefs.scopes.doc !== 'boolean') state.prefs.scopes.doc = true;
    if (typeof state.prefs.scopes.plan !== 'boolean') state.prefs.scopes.plan = true;
    if (!state.day || typeof state.day !== 'object') state.day = d.day;
    if (!Array.isArray(state.day.blocks)) state.day.blocks = defBlocks();
    if (!Array.isArray(state.day.items)) state.day.items = [];
    if (!state.sel || typeof state.sel !== 'object') state.sel = d.sel;
    if (!presetOf(state.sel.preset).id) state.sel.preset = 'visit';
    if (['hub', 'extract', 'day', 'bench'].indexOf(state.sub) === -1) state.sub = 'hub';
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) state = JSON.parse(raw);
    } catch (e) { state = defState(); }
    normalize();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function log(kind, taskTitle, text) {
    state.logs.unshift({ ts: nowStamp(), kind: kind, task: taskTitle || '', text: text || '' });
    if (state.logs.length > 300) state.logs.length = 300;
  }

  /* ============================================================
   * 민감정보 탐지 · 마스킹 (규칙 기반)
   * ============================================================ */
  function detectSensitive(text) {
    var items = [];
    var masked = String(text || '');
    function add(label, shown) { if (items.indexOf(label + ' ' + shown) === -1) items.push(label + ' ' + shown); }
    // 주민등록번호
    masked = masked.replace(/(\d{6})[-–\s]?([1-4])\d{6}/g, function (m, a, b) { var s = a + '-' + b + '******'; add('주민등록번호', s); return s; });
    // 휴대폰
    masked = masked.replace(/(01[016789])[-–.\s]?(\d{3,4})[-–.\s]?(\d{4})/g, function (m, a, b, c) { var s = a + '-****-' + c; add('휴대폰 번호', s); return s; });
    masked = masked.replace(/(0[2-6][0-9]?)[-–.\s]?(\d{3,4})[-–.\s]?(\d{4})(?!\d)/g, function (m, a, b, c) { var s = a + '-****-' + c; add('전화번호', s); return s; });
    // 카드번호
    masked = masked.replace(/(?<!\d)\d{4}[-–]\d{4}[-–]\d{4}[-–]\d{4}(?!\d)/g, function () { add('카드번호', '****-****-****-****'); return '****-****-****-****'; });
    // 계좌번호 (날짜 모양 제외)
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
    var year = new Date().getFullYear();
    function push(label, norm) { var k = label + '|' + norm; if (seen[k]) return; seen[k] = 1; out.push({ label: label, norm: norm }); }
    var m;
    var re1 = /(\d{4})\s*[.\-년]\s*(\d{1,2})\s*[.\-월]\s*(\d{1,2})\s*일?/g;
    while ((m = re1.exec(text))) { push(m[0].trim(), ymd(+m[1], +m[2], +m[3])); }
    var re2 = /(?<!\d)(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    while ((m = re2.exec(text))) {
      var d = ymd(year, +m[1], +m[2]);
      if (diffDays(d) < -45) d = ymd(year + 1, +m[1], +m[2]);
      push(m[0].trim(), d);
    }
    var re3 = /(?<!\d)(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})(?!\d)/g;
    while ((m = re3.exec(text))) { push(m[0].trim(), ymd(+m[1], +m[2], +m[3])); }
    if (/내일/.test(text)) push('내일', addDaysStr(todayStr(), 1));
    if (/모레/.test(text)) push('모레', addDaysStr(todayStr(), 2));
    if (/이번\s*주/.test(text)) { var dw = new Date().getDay(); push('이번 주', addDaysStr(todayStr(), (7 - dw) % 7)); }
    if (/다음\s*주/.test(text)) { var dw2 = new Date().getDay(); push('다음 주', addDaysStr(todayStr(), 7 + ((7 - dw2) % 7))); }
    var reD = /D\s*[-+]\s*(\d+)/g;
    while ((m = reD.exec(text))) { push(m[0].replace(/\s/g, ''), addDaysStr(todayStr(), +m[1])); }
    return out.slice(0, 8);
  }
  function extractMoney(text) {
    var out = [], seen = {};
    var m;
    var re = /(보증금|월세|매매가|매매|호가|가격|권리금|계약금|잔금|대출|예산|시세|관리비|수수료|중개보수)?\s*(\d[\d,]*(?:\.\d+)?)\s*(억(?:\s*\d[\d,]*\s*천?만?)?|만\s*원|만|원)/g;
    while ((m = re.exec(text))) {
      var key = ((m[1] ? m[1] + ' ' : '') + m[2] + m[3]).replace(/\s+/g, ' ').trim();
      if (seen[key]) continue; seen[key] = 1; out.push(key);
      if (out.length >= 8) break;
    }
    return out;
  }

  function extractFromMemo(text) {
    var sens = detectSensitive(text);
    var masked = sens.masked;
    var sents = splitSentences(masked);
    var requests = [], conditions = [], todos = [];
    sents.forEach(function (s) {
      if (/(요청|원함|원해|원하|희망|부탁|필요|문의|연락|회신|가능한지|가능\s*여부|알려|확인\s*중|찾는|찾고|관심)/.test(s)) requests.push(s);
      if (/(조건|보증금|월세|매매|가격|호가|권리금|계약금|잔금|대출|입주|만기|갱신|반려|주차|즉시|선호|예산|관리비)/.test(s)) conditions.push(s);
      if (/(보내|회신|연락|확인|요청|준비|작성|예약|발송|전달|챙기|알려|정리|등록|신고|납부|제출|회신\s*부탁|받아야|잡아)/.test(s)) todos.push(s);
    });
    return {
      at: nowStamp(),
      rawLen: String(text || '').length,
      maskedText: masked,
      requests: requests.slice(0, 6),
      conditions: conditions.slice(0, 6),
      todos: todos.slice(0, 6),
      dates: extractDates(masked),
      money: extractMoney(masked),
      sensitive: { count: sens.count, items: sens.items.slice(0, 6) }
    };
  }

  var SAMPLES = [
    '김고객(별칭) 초원아파트 임장 희망. 1월 3일 오후 3시 가능하다고 하심. 보증금 2억 5천, 월세 70 조건 확인 필요. 계약금 10% 준비 완료. 연락처 010-1234-5678로 회신 요청. 등기부등본은 다음 주 월요일까지 보내달라고 함.',
    '상가 임차인 장성동: 권리금 3,000만원, 월세 120만원, 2월 말 만기. 갱신 의사 아직 없음. 12월 31일까지 회신 부탁. 보증금 반환 계좌 123-456-789012로 문의 있었다고 함. 주민등록번호 900101-1234567 확인 요청.',
    '박서연(임차) 전세 2억, 3월 초 입주 희망. 전세자금대출 가능 여부 확인 중. 1월 5일까지 대출 가능 회신 받아야 함. 임대인에게 등기부등본·건축물대장 요청. D-3 안에 조건 정리 필요.'
  ];

  /* ============================================================
   * 하루 자동 배치 (Motion · Reclaim형)
   * ============================================================ */
  var DAY_START = 9 * 60, DAY_END = 18 * 60;
  function t2m(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); if (!m) return null; return +m[1] * 60 + +m[2]; }
  function m2t(n) { n = Math.max(0, Math.round(n)); return pad(Math.floor(n / 60)) + ':' + pad(n % 60); }
  var PRI_RANK = { '높음': 0, '중간': 1, '낮음': 2 };
  var KIND_LABEL = { field: '현장·이동', focus: '집중 블록', rest: '점심·휴식', etc: '기타 보호' };

  function computeSchedule() {
    var blocks = state.day.blocks.map(function (b) {
      return { raw: b, s: t2m(b.start), e: t2m(b.end) };
    }).filter(function (b) { return b.s !== null && b.e !== null && b.e > b.s; });
    blocks.sort(function (a, b) { return a.s - b.s; });
    var overlaps = [];
    for (var i = 1; i < blocks.length; i++) {
      if (blocks[i].s < blocks[i - 1].e) overlaps.push([blocks[i - 1].raw, blocks[i].raw]);
    }
    // 자유 구간 = 하루 창 − 보호 블록
    var free = [[DAY_START, DAY_END]];
    blocks.forEach(function (b) {
      var next = [];
      free.forEach(function (iv) {
        var s = Math.max(iv[0], b.s), e = Math.min(iv[1], b.e);
        if (e <= s) { next.push(iv); return; }
        if (iv[0] < b.s) next.push([iv[0], b.s]);
        if (b.e < iv[1]) next.push([b.e, iv[1]]);
      });
      free = next;
    });
    var items = state.day.items.slice().sort(function (a, b) {
      var pa = PRI_RANK[a.pri] != null ? PRI_RANK[a.pri] : 1, pb = PRI_RANK[b.pri] != null ? PRI_RANK[b.pri] : 1;
      if (pa !== pb) return pa - pb;
      var da = t2m(a.due), db = t2m(b.due);
      return (da === null ? 99999 : da) - (db === null ? 99999 : db);
    });
    var placed = [], unplaced = [];
    items.forEach(function (it) {
      var dur = Math.max(10, Math.round((Number(it.min) || 30) / 5) * 5);
      var due = t2m(it.due);
      var ok = false, tight = false;
      for (var k = 0; k < free.length; k++) {
        var iv = free[k];
        if (iv[1] - iv[0] < dur) continue;
        if (due !== null && iv[0] + dur > due) continue; // 이 구간 이후는 더 늦으므로 불가
        var start = iv[0], end = iv[0] + dur;
        if (due !== null && end === due) tight = true;
        placed.push({ it: it, s: start, e: end, tight: tight });
        if (iv[0] === start && iv[1] === end) free.splice(k, 1);
        else free[k] = [end, iv[1]];
        ok = true; break;
      }
      if (!ok) {
        var reason = due !== null
          ? '마감 ' + m2t(due) + ' 전에 ' + dur + '분을 넣을 공간이 없습니다 — 소요 시간을 줄이거나 마감을 늦춰 보세요.'
          : '오늘 남은 자유 시간이 부족합니다 — 소요 시간을 줄이거나 보호 블록을 조정해 보세요.';
        unplaced.push({ it: it, reason: reason });
      }
    });
    placed.sort(function (a, b) { return a.s - b.s; });
    // 전체 시간표 세그먼트
    var segs = [];
    blocks.forEach(function (b) { segs.push({ type: 'block', s: Math.max(DAY_START, b.s), e: Math.min(DAY_END, b.e), b: b.raw }); });
    placed.forEach(function (p) { segs.push({ type: 'task', s: p.s, e: p.e, it: p.it, tight: p.tight }); });
    segs.sort(function (a, b) { return a.s - b.s; });
    var out = [], cur = DAY_START;
    segs.forEach(function (sg) {
      if (sg.s > cur) out.push({ type: 'gap', s: cur, e: sg.s });
      out.push(sg);
      cur = Math.max(cur, sg.e);
    });
    if (cur < DAY_END) out.push({ type: 'gap', s: cur, e: DAY_END });
    var focusMin = blocks.filter(function (b) { return b.raw.kind === 'focus' || b.raw.kind === 'field'; }).reduce(function (a, b) { return a + (Math.min(DAY_END, b.e) - Math.max(DAY_START, b.s)); }, 0);
    return { blocks: blocks, placed: placed, unplaced: unplaced, overlaps: overlaps, segs: out, focusMin: Math.max(0, focusMin), freeMin: Math.max(0, DAY_END - DAY_START - focusMin) };
  }

  /* ============================================================
   * 벤치마크 데이터 (2026-12 기준 · 앱 안에 탑재)
   * ============================================================ */
  var CLICKAI_FACTS = [
    '모바일 유즈(Mobile Use) 기반 AI 에이전트 — 2026-12-14 Google Play 출시 첫날 다운로드 1만 건 돌파',
    '2026-12-21 재정비 후 2027-01-04 고도화 버전·iOS/macOS 출시 예정, 별도 사명 「클릭AI」로 변경',
    '출처: 머니투데이(2026-12-28) · 연합뉴스(2026-12-28)'
  ];
  var CLICKAI_PRINCIPLES = [
    { k: '① 별도 로그인 정보 수집·저장 없음', app: '로그인·계정이 없고 입력한 내용은 이 브라우저(localStorage)에만 저장됩니다.', limit: '공용 PC에서는 [사무실 도구]의 JSON 백업 후 데이터를 비우세요.' },
    { k: '② 사전 설정 업무 범위 안에서만 실행', app: '작업마다 「사전 허용 범위」 스위치로 초안·정리만 허용하고, 문자·전화·외부 포털·결제·계약은 항상 잠금으로 둡니다.', limit: '잠금은 이 앱 UI의 약속이며, 사용자가 직접 다른 앱을 쓰는 것까지 막지는 못합니다.' },
    { k: '③ 금융·민감 작업 필수 사용자 승인', app: '「민감-필수승인」 작업은 2단계 승인 게이트(담당 확인 + 최종 승인)를 통과해야 [승인 후 복사]가 열립니다.', limit: '승인은 로컬 체크 기록이라 법적·금융 권한을 대신하지 않습니다.' },
    { k: '④ 실시간 작업 확인 + 언제든 개입·중단', app: '단계 진행 표시와 ⏸ 일시정지 · 🛑 즉시 중단(Kill-Switch), 모든 행동의 감사 로그(JSON/CSV 내보내기)를 제공합니다.', limit: '다른 앱의 실제 실행을 멈추는 것이 아니라 이 데스크의 진행을 멈추는 것입니다.' },
    { k: '⑤ 모바일 직접 vs 클라우드 분리 실행', app: '작업마다 실행 모드(내 폰 직접 실행 안내 / PC·웹 브리프 분리)를 고를 수 있습니다.', limit: '실제 기기 제어·클라우드 자동 실행 기능은 없습니다.' }
  ];
  var BENCH_GLOBAL = [
    { rank: 'G1', name: 'Notion AI (Notion 3.0)', region: '글로벌 TOP 3', focus: '문서·DB·슬랙/드라이브 통합 지식 Q&A, 회의록 → 액션아이템·마감·예산 자동 구조화', took: '상담·통화 메모 → 고객 요청·기한·금액·다음 할 일 구조화', limit: '자연어 AI 모델을 호출하지 않고 규칙(정규식·키워드)으로만 추출합니다. 외부 워크스페이스 연동 없음.' },
    { rank: 'G2', name: 'Motion', region: '글로벌 TOP 3', focus: '일정·마감·우선순위 기반 자동 태스크 재배치(Calendar Tetris), 충돌 시 자동 재계산', took: '하루 자동 배치 + 집중 블록 보호 (우선순위·소요분·마감 기준, 충돌 감지)', limit: '외부 캘린더(구글·아웃룩) 연동·자동 초대 없음 — 이 화면 안의 시간표만 배치합니다.' },
    { rank: 'G3', name: 'Reclaim.ai', region: '글로벌 TOP 3', focus: '집중 블록·반복 루틴 자동 보호, 회의 전 맥락 브리프 자동 생성', took: '현장·집중 블록을 보호 시간으로 고정 + 고객 방문 전 브리프 프리셋', limit: '실시간 일정 동기화·습관 학습 없음. 블록 보호는 이 화면 안에서만 적용됩니다.' }
  ];
  var BENCH_DOMESTIC = [
    { rank: 'K1', name: '네이버 AI탭 / AI 브리핑', region: '국내 TOP 3', focus: '2026-04 클로바X 종료 후 06-26 검색창 통합 정식 출시 — 대화형 검색·쇼핑·장소·예약 연결', took: '질문 하나로 「무엇을 해야 하나」를 정리하는 승인형 브리프(요청·기한·할 일)', limit: '검색·예약·쇼핑 연결 없음(외부 서비스 미연동).' },
    { rank: 'K2', name: '카카오 ChatGPT for Kakao (· 하츠 예정)', region: '국내 TOP 3', focus: '1,100만+ 가입자 기반 채팅방 @ 호출, 선물·지도 등 생활 접점 연동', took: '카톡에 붙여넣을 문구 초안을 원탭 복사 — 앱 밖에서 직접 전송', limit: '카카오톡 자동 전송·로그인 연동 없음. 복사 후 직접 붙여넣어야 합니다.' },
    { rank: 'K3', name: 'SKT 에이닷 (A.)', region: '국내 TOP 3', focus: '통화 녹음·요약·에이닷 노트(폴더·선택 공유)·AI 보이스피싱 탐지', took: '통화·상담 메모를 붙여 넣으면 고객 요청·기한·할 일로 자동 정리', limit: '통화 녹음·자동 요약 없음 — 메모를 직접 붙여넣는 방식입니다.' }
  ];
  var BENCH_NOTE = '보조 참고: Limitless/Rewind는 2026 Meta 인수 후 신규 판매 종료·전환기라 레거시 참고로만 표기 · 국내 보조: 뤼튼(멀티 모델 도구), 채널톡 모모(A2A).';
  var BENCH_SOURCES = '출처 요약: 머니투데이(2026-12-28·12-30), 연합뉴스(2026-12-17·12-28), ONES Blog(2026-08-27), TopTenAIAgents(2026), EverMind(2026-06-12), AI Tool Manual(2026-09-19). 가격·기능·출시 일정은 변동될 수 있습니다.';

  /* ============================================================
   * 렌더 — 서브탭
   * ============================================================ */
  var SUBS = [
    { id: 'hub', label: '⚡ 승인형 액션 허브' },
    { id: 'extract', label: '📝 메모 → 액션아이템' },
    { id: 'day', label: '🗓 하루 자동 배치' },
    { id: 'bench', label: '📊 TOP 3 비교 보드' }
  ];
  function renderSubtabs() {
    var host = $('#adSubtabs'); if (!host) return;
    host.innerHTML = SUBS.map(function (s) {
      var on = state.sub === s.id;
      return '<button type="button" class="ad-subtab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-adsub="' + s.id + '">' + s.label + '</button>';
    }).join('');
    SUBS.forEach(function (s) {
      var p = $('#adPanel-' + s.id);
      if (p) p.classList.toggle('is-on', state.sub === s.id);
    });
  }

  /* ============================================================
   * 렌더 — 1) 승인형 액션 허브
   * ============================================================ */
  function statusCls(st) {
    if (st === '승인완료') return 'ok';
    if (st === '중단됨') return 'bad';
    if (st === '일시정지') return 'warn';
    if (st === '승인대기') return 'info';
    return '';
  }
  function gateOk(t) {
    if (!t || !t.gate) return false;
    if (t.risk === '민감-필수승인') return !!(t.gate.a && t.gate.b);
    return !!t.gate.a;
  }
  function taskCard(t) {
    var p = presetOf(t.presetId);
    var h = [];
    var st = t.status;
    h.push('<div class="ad-task" data-adtask="' + esc(t.id) + '">');
    h.push('<div class="ad-task-head"><b>' + esc(p.name) + '</b> <span class="ad-risk ' + p.riskCls + '">위험도 ' + esc(t.risk) + '</span> <span class="ad-risk ' + statusCls(st) + '">' + esc(st) + '</span>' +
      '<span class="ad-when">' + esc(t.createdAt) + (t.mode === 'cloud' ? ' · PC·웹 브리프 분리' : ' · 내 폰 직접 실행 안내') + '</span></div>');
    h.push('<div class="ad-task-meta">대상: ' + esc(t.fields.who || '—') + ' · 물건/건: ' + esc(t.fields.place || '—') + ' · 일시·기한: ' + esc(t.fields.when || '—') + '</div>');
    // 단계
    h.push('<ol class="ad-steps">');
    t.steps.forEach(function (sname, i) {
      var done = (st === '승인완료' || st === '승인대기') ? true : i < t.stepIdx;
      var now = (st === '진행중') && i === t.stepIdx;
      h.push('<li class="' + (done ? 'is-done' : now ? 'is-now' : '') + '"><span class="ad-stepn">' + (done ? '✓' : (i + 1)) + '</span>' + esc(sname) + '</li>');
    });
    h.push('</ol>');
    // 버튼
    var locked = (st === '중단됨' || st === '승인완료');
    h.push('<div class="ad-task-btns">' +
      '<button type="button" class="btn btn-sm btn-primary" data-adaction="next" data-adtask="' + esc(t.id) + '"' + ((st !== '진행중') ? ' disabled' : '') + '>▶ 다음 단계</button>' +
      '<button type="button" class="btn btn-sm" data-adaction="pause" data-adtask="' + esc(t.id) + '"' + (locked ? ' disabled' : '') + '>' + (st === '일시정지' ? '▶ 재개' : '⏸ 일시정지') + '</button>' +
      '<button type="button" class="btn btn-sm btn-coral" data-adaction="stop" data-adtask="' + esc(t.id) + '"' + (locked ? ' disabled' : '') + '>🛑 즉시 중단</button>' +
      '<button type="button" class="btn btn-sm btn-teal" data-adaction="approve" data-adtask="' + esc(t.id) + '"' + ((st === '중단됨' || st === '승인완료') ? ' disabled' : '') + '>✅ 승인 후 복사</button>' +
      '</div>');
    // 승인 게이트
    var gdis = (st === '중단됨' || st === '승인완료') ? ' disabled' : '';
    if (t.risk === '민감-필수승인') {
      h.push('<div class="ad-gate ad-gate-hot"><b>🔐 2단계 승인 게이트 (민감-필수승인)</b>' +
        '<label><input type="checkbox" data-adgate="a" data-adtask="' + esc(t.id) + '"' + (t.gate && t.gate.a ? ' checked' : '') + gdis + '> ① 담당 확인 — 브리프 내용이 계약·조건과 맞는지 직접 확인했습니다</label>' +
        '<label><input type="checkbox" data-adgate="b" data-adtask="' + esc(t.id) + '"' + (t.gate && t.gate.b ? ' checked' : '') + gdis + '> ② 최종 승인 — 고객·검토자에게 전달할 문구를 승인합니다</label>' +
        '<span class="ad-gate-state">게이트 ' + (gateOk(t) ? '통과 — [승인 후 복사]가 열렸습니다' : '미통과 — 두 항목을 모두 확인해야 복사가 열립니다') + '</span></div>');
    } else {
      h.push('<div class="ad-gate"><b>🔐 사람 승인 게이트</b>' +
        '<label><input type="checkbox" data-adgate="a" data-adtask="' + esc(t.id) + '"' + (t.gate && t.gate.a ? ' checked' : '') + gdis + '> 사람 최종 승인 — 내용을 확인했고, 이 문구를 그대로 전달해도 됩니다</label>' +
        '<span class="ad-gate-state">게이트 ' + (gateOk(t) ? '통과 — [승인 후 복사]가 열렸습니다' : '미통과 — 확인 후 체크하세요') + '</span></div>');
    }
    h.push('<details class="ad-brieffold"' + (state.sel.taskId === t.id ? ' open' : '') + '><summary>브리프 미리보기 · 텍스트 복사 전 확인</summary><pre class="ad-pre">' + esc(t.brief) + '</pre></details>');
    h.push('</div>');
    return h.join('');
  }

  function renderHub() {
    var host = $('#adPanel-hub'); if (!host) return;
    var p = presetOf(state.sel.preset);
    var h = [];

    /* 1. 프리셋 선택 */
    h.push('<div class="card ad-mod"><h3><span class="ad-h3n">1</span> 업무 유형 선택 <span class="chip chip-violet">프리셋 5종</span></h3>');
    h.push('<p class="ad-sub">유형을 고르면 위험도·예상 단계·브리프 양식이 바뀝니다. 모든 브리프는 복사해 직접 전달하는 참고 문구입니다.</p>');
    h.push('<div class="ad-grid ad-grid-5">');
    PRESETS.forEach(function (x) {
      var on = x.id === p.id;
      h.push('<button type="button" class="ad-preset' + (on ? ' is-on' : '') + '" data-adpreset="' + x.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="ad-preset-top"><svg class="ico" aria-hidden="true"><use href="#' + x.icon + '"></use></svg><span class="ad-risk ' + x.riskCls + '">' + x.risk + '</span></span>' +
        '<b>' + esc(x.name) + '</b><span class="ad-preset-desc">' + esc(x.desc) + '</span>' +
        '<span class="ad-preset-meta">단계 ' + x.steps.length + '개</span></button>');
    });
    h.push('</div></div>');

    /* 2. 조건 · 실행 모드 · 허용 범위 */
    h.push('<div class="card ad-mod" style="margin-top:14px"><h3><span class="ad-h3n">2</span> 브리프 조건 · 실행 모드 · 사전 허용 범위</h3>');
    h.push('<div class="ad-fields">' +
      '<label class="ad-f"><span>대상 고객·담당 (별칭)</span><input type="text" id="adWho" maxlength="40" placeholder="예: 초원아파트 임차인(별칭)" value="' + esc(drafts.who) + '"></label>' +
      '<label class="ad-f"><span>물건·계약 건·현장</span><input type="text" id="adPlace" maxlength="60" placeholder="예: 초원아파트 101동 1203호" value="' + esc(drafts.place) + '"></label>' +
      '<label class="ad-f"><span>일시·기한</span><input type="text" id="adWhen" maxlength="40" placeholder="예: 1월 3일 오후 3시 / 2027-01-31" value="' + esc(drafts.when) + '"></label>' +
      '<label class="ad-f ad-f-wide"><span>요청·쟁점 메모 (주민번호·계좌번호는 적지 마세요)</span><textarea id="adMemo" rows="2" maxlength="300" placeholder="예: 보증금 2억 5천·월세 70 협의 여지 확인 필요">' + esc(drafts.memo) + '</textarea></label>' +
      '</div>');
    // 실행 모드
    h.push('<div class="ad-mode-row"><span class="ad-lbl">실행 모드</span><div class="ad-seg" role="group" aria-label="실행 모드">' +
      '<button type="button" class="ad-segbtn' + (state.prefs.mode === 'phone' ? ' is-on' : '') + '" data-admode="phone" aria-pressed="' + (state.prefs.mode === 'phone') + '">📱 내 폰 직접 실행 안내</button>' +
      '<button type="button" class="ad-segbtn' + (state.prefs.mode === 'cloud' ? ' is-on' : '') + '" data-admode="cloud" aria-pressed="' + (state.prefs.mode === 'cloud') + '">💻 PC·웹 브리프 분리</button>' +
      '</div></div>');
    h.push('<p class="ad-sub" style="margin:6px 0 0">' + (state.prefs.mode === 'phone'
      ? '브리프를 복사해 두고 휴대폰의 공식 앱(문자·전화·카카오톡 등)을 직접 열어 실행합니다.'
      : '브리프를 PC·웹에서 열어 확인하고 담당자에게 직접 전달합니다. 민감한 개인정보는 넣지 마세요.') + '</p>');
    // 사전 허용 범위
    h.push('<div class="ad-lbl" style="margin-top:12px">사전 허용 범위 (Scope) <span class="tiny dim">— 토글할 수 있는 것과 항상 잠금인 것</span></div>');
    h.push('<div class="ad-scope-grid">');
    ALLOW_SCOPES.forEach(function (s) {
      var on = !!state.prefs.scopes[s.id];
      h.push('<label class="ad-scope' + (on ? ' is-on' : '') + '"><input type="checkbox" data-adscope="' + s.id + '"' + (on ? ' checked' : '') + '> <span>' + esc(s.label) + '</span><em>' + (on ? '허용' : '꺼짐') + '</em></label>');
    });
    LOCKED_SCOPES.forEach(function (s) {
      h.push('<label class="ad-scope is-locked" title="이 앱은 자동 발송·전화·포털 제출·결제를 하지 않습니다"><input type="checkbox" disabled> <span>🔒 ' + esc(s.label) + '</span><em>항상 잠금</em></label>');
    });
    h.push('</div>');
    h.push('<div class="ad-build-row"><button type="button" class="btn btn-primary" id="adCreate"><svg class="ico" aria-hidden="true"><use href="#ic-spark"></use></svg>승인형 브리프 만들기 · 작업 등록</button>' +
      '<span class="tiny dim">등록하면 [3]에서 단계 진행·일시정지·즉시 중단·승인 후 복사를 할 수 있습니다.</span></div>');
    h.push('</div>');

    /* 3. 작업 실행 · Kill-Switch */
    h.push('<div class="card ad-mod" style="margin-top:14px"><h3><span class="ad-h3n">3</span> 작업 실행 · 실시간 개입/중단 (Kill-Switch) <span class="chip chip-sky">' + state.tasks.length + '건</span></h3>');
    if (!state.tasks.length) {
      h.push('<div class="empty">아직 등록한 작업이 없습니다. 위 [2]에서 조건을 넣고 <b>[승인형 브리프 만들기 · 작업 등록]</b>을 누르면 여기에 단계 진행 카드가 나타납니다.</div>');
    } else {
      h.push('<div class="ad-tasks">' + state.tasks.map(taskCard).join('') + '</div>');
    }
    h.push('</div>');

    /* 4. 감사 로그 */
    h.push('<div class="card ad-mod" style="margin-top:14px"><h3><span class="ad-h3n">4</span> 승인·진행·중단 감사 로그 <span class="chip">' + state.logs.length + '줄</span></h3>');
    h.push('<div class="toolbar" style="margin:0 0 10px">' +
      '<button type="button" class="btn btn-sm" id="adLogJson"><svg class="ico" aria-hidden="true"><use href="#ic-download"></use></svg>로그 JSON 내보내기</button>' +
      '<button type="button" class="btn btn-sm" id="adLogCsv"><svg class="ico" aria-hidden="true"><use href="#ic-download"></use></svg>로그 CSV 내보내기</button>' +
      '<button type="button" class="btn btn-sm" id="adLogClear"><svg class="ico" aria-hidden="true"><use href="#ic-trash"></use></svg>로그 비우기</button>' +
      '<span class="tiny dim">기록은 이 브라우저(localStorage)에만 저장됩니다.</span></div>');
    if (!state.logs.length) h.push('<div class="empty">아직 기록이 없습니다. 작업을 만들고 단계를 진행하면 여기에 시간순으로 쌓입니다.</div>');
    else {
      h.push('<div class="ad-log">' + state.logs.slice(0, 30).map(function (l) {
        return '<div class="ad-logrow"><span class="ad-logts">' + esc(l.ts) + '</span><span class="ad-risk ' + logCls(l.kind) + '">' + esc(l.kind) + '</span><span class="ad-logtx">' + (l.task ? '<b>' + esc(l.task) + '</b> — ' : '') + esc(l.text) + '</span></div>';
      }).join('') + '</div>');
    }
    h.push('</div>');

    host.innerHTML = h.join('');
  }
  function logCls(k) {
    if (k === '즉시 중단') return 'bad';
    if (k === '승인' || k === '승인 후 복사') return 'ok';
    if (k === '일시정지' || k === '재개') return 'warn';
    return '';
  }

  /* ============================================================
   * 렌더 — 2) 상담 메모 → 액션아이템 추출기
   * ============================================================ */
  function listOrEmpty(arr, emptyTxt) {
    if (!arr || !arr.length) return '<li class="ad-empty-li">' + esc(emptyTxt) + '</li>';
    return arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
  }
  function renderExtract() {
    var host = $('#adPanel-extract'); if (!host) return;
    var r = state.extract;
    var h = [];
    h.push('<div class="card ad-mod"><h3>📝 상담·통화 메모 → 액션아이템 자동 구조화 <span class="chip chip-teal">Notion 3.0 · 에이닷형</span></h3>');
    h.push('<p class="ad-sub">메모를 붙여 넣고 <b>[액션아이템 추출]</b>을 누르면 <b>고객 요청 · 기한 · 금액/조건 · 다음 할 일 · 민감정보 경고</b>로 나눠 정리합니다. 규칙(정규식·키워드) 기반 오프라인 추출이라 AI 서버 호출이 없고, 원문은 저장하지 않으며 민감정보는 가려서 보여 줍니다.</p>');
    h.push('<label class="ad-f ad-f-wide"><span>상담 메모 (또는 아래 가상 예시 불러오기)</span><textarea id="adExtractText" rows="5" maxlength="2000" placeholder="예: 김고객(별칭) 초원아파트 임장 희망. 1월 3일 오후 3시 가능. 보증금 2억 5천, 월세 70 조건 확인 필요...">' + esc(extractDraft) + '</textarea></label>');
    h.push('<div class="toolbar" style="margin:10px 0 0">' +
      '<button type="button" class="btn btn-primary" id="adExtractRun"><svg class="ico" aria-hidden="true"><use href="#ic-spark"></use></svg>액션아이템 추출</button>' +
      SAMPLES.map(function (s, i) { return '<button type="button" class="btn btn-sm" data-adsample="' + i + '">가상 예시 ' + (i + 1) + '</button>'; }).join('') +
      '<button type="button" class="btn btn-sm" id="adExtractClear">지우기</button>' +
      '</div>');
    h.push('<p class="tiny dim" style="margin:8px 0 0">※ 민감정보(주민등록번호·휴대폰·계좌·카드번호)가 보이면 결과에서 자동으로 가려지고 경고가 뜹니다. 가려진 결과만 저장됩니다.</p>');
    h.push('</div>');

    h.push('<div class="card ad-mod" style="margin-top:14px"><h3>구조화 결과 <span class="chip chip-violet">' + (r ? esc(r.at) + ' · ' + r.rawLen + '자' : '아직 추출 전') + '</span></h3>');
    if (!r) {
      h.push('<div class="empty">메모를 붙여 넣고 [액션아이템 추출]을 누르면 고객 요청·기한·금액/조건·다음 할 일이 여기에 정리됩니다.</div>');
    } else {
      if (r.sensitive && r.sensitive.count) {
        h.push('<div class="ad-warn">⚠ 민감정보 <b>' + r.sensitive.count + '건</b> 탐지 — 결과에서 가렸습니다. 원문은 저장하지 않았습니다.<br>' + r.sensitive.items.map(function (x) { return '· ' + esc(x); }).join('<br>') + '</div>');
      } else {
        h.push('<div class="ad-ok">✓ 민감정보 패턴(주민등록번호·휴대폰·계좌·카드번호)이 탐지되지 않았습니다.</div>');
      }
      h.push('<div class="ad-grid ad-grid-2">');
      h.push('<div class="ad-box"><h4>🙋 고객 요청 <span class="chip">' + r.requests.length + '</span></h4><ul>' + listOrEmpty(r.requests, '요청으로 볼 문장이 없습니다.') + '</ul></div>');
      h.push('<div class="ad-box"><h4>📅 기한·일정 <span class="chip">' + r.dates.length + '</span></h4>' + (r.dates.length
        ? '<ul>' + r.dates.map(function (d) { var dd = diffDays(d.norm); var t = dd === null ? '' : (dd === 0 ? 'D-DAY' : dd > 0 ? 'D-' + dd : 'D+' + (-dd)); return '<li>' + (d.label === d.norm ? '<b>' + esc(d.norm) + '</b>' : '<b>' + esc(d.label) + '</b> → ' + esc(d.norm)) + (t ? ' <span class="ad-risk ' + (dd < 0 ? 'bad' : dd <= 3 ? 'warn' : 'ok') + '">' + t + '</span>' : '') + '</li>'; }).join('') + '</ul>'
        : '<div class="ad-empty-li">날짜 표현이 없습니다.</div>') + '</div>');
      h.push('<div class="ad-box"><h4>💰 금액·조건 <span class="chip">' + (r.money.length + r.conditions.length) + '</span></h4>' +
        (r.money.length ? '<div class="ad-chips">' + r.money.map(function (m) { return '<span class="ad-chip">' + esc(m) + '</span>'; }).join('') + '</div>' : '') +
        '<ul>' + listOrEmpty(r.conditions, '금액·조건 문장이 없습니다.') + '</ul></div>');
      h.push('<div class="ad-box"><h4>✅ 다음 할 일 <span class="chip">' + r.todos.length + '</span></h4><ul>' + listOrEmpty(r.todos, '할 일로 볼 문장이 없습니다.') + '</ul></div>');
      h.push('</div>');
      h.push('<details class="ad-brieffold" style="margin-top:10px"><summary>가려진 원문 보기 (민감정보 마스킹)</summary><pre class="ad-pre">' + esc(r.maskedText) + '</pre></details>');
      h.push('<div class="toolbar" style="margin-top:10px"><button type="button" class="btn btn-sm btn-primary" id="adExtractCopy">복사</button>' +
        '<button type="button" class="btn btn-sm" id="adExtractToHub">상담 메모로 브리프에 넘기기</button>' +
        '<span class="tiny dim">추출 기록은 아래에 가려진 상태로 최근 20건까지 저장됩니다.</span></div>');
    }
    h.push('</div>');

    h.push('<div class="card ad-mod" style="margin-top:14px"><h3>최근 추출 기록 <span class="chip">' + state.memos.length + '건</span></h3>');
    if (!state.memos.length) h.push('<div class="empty">저장된 추출 기록이 없습니다.</div>');
    else {
      h.push('<div class="ad-log">' + state.memos.slice(0, 8).map(function (m) {
        return '<div class="ad-logrow"><span class="ad-logts">' + esc(m.at) + '</span><span class="ad-risk">추출</span><span class="ad-logtx">요청 ' + m.requests.length + ' · 기한 ' + m.dates.length + ' · 금액/조건 ' + (m.money.length + m.conditions.length) + ' · 할 일 ' + m.todos.length + (m.sensitive.count ? ' · <b class="ad-coral">민감 ' + m.sensitive.count + '건 마스킹</b>' : '') + '</span></div>';
      }).join('') + '</div>' +
        '<div class="toolbar" style="margin-top:8px"><button type="button" class="btn btn-sm" id="adMemoClear">기록 비우기</button></div>');
    }
    h.push('</div>');
    host.innerHTML = h.join('');
  }
  function extractPlain(r) {
    var L = [];
    L.push('[상담 메모 → 액션아이템] ' + r.at + ' · ' + r.rawLen + '자');
    if (r.sensitive.count) L.push('⚠ 민감정보 ' + r.sensitive.count + '건 탐지 — 가림: ' + r.sensitive.items.join(' / '));
    L.push('');
    L.push('■ 고객 요청'); (r.requests.length ? r.requests : ['(없음)']).forEach(function (x) { L.push('  - ' + x); });
    L.push('■ 기한·일정'); (r.dates.length ? r.dates.map(function (d) { return d.label + ' → ' + d.norm; }) : ['(없음)']).forEach(function (x) { L.push('  - ' + x); });
    L.push('■ 금액·조건');
    if (r.money.length) L.push('  · 금액: ' + r.money.join(' / '));
    (r.conditions.length ? r.conditions : ['(없음)']).forEach(function (x) { L.push('  - ' + x); });
    L.push('■ 다음 할 일'); (r.todos.length ? r.todos : ['(없음)']).forEach(function (x) { L.push('  - ' + x); });
    return L.join('\n');
  }

  /* ============================================================
   * 렌더 — 3) 하루 자동 배치 + 집중 블록 보호
   * ============================================================ */
  function segLabel(sg) {
    if (sg.type === 'gap') return { cls: 'gap', badge: '여유', name: '여유 시간' };
    if (sg.type === 'block') return { cls: 'blk-' + (sg.b.kind || 'etc'), badge: '보호 · ' + (KIND_LABEL[sg.b.kind] || '기타'), name: sg.b.name };
    return { cls: 'pri-' + (sg.it.pri === '높음' ? 'high' : sg.it.pri === '낮음' ? 'low' : 'mid'), badge: '할 일 · ' + sg.it.pri + (sg.tight ? ' · 촉박' : ''), name: sg.it.name };
  }
  function renderDay() {
    var host = $('#adPanel-day'); if (!host) return;
    var sc = computeSchedule();
    var h = [];
    h.push('<div class="card ad-mod"><h3>🗓 하루 자동 배치 · 집중 블록 보호 <span class="chip chip-sky">Motion · Reclaim형</span></h3>');
    h.push('<p class="ad-sub">오늘 할 일(우선순위·소요분·마감)을 넣으면 <b>현장·집중 블록을 피해</b> 09:00~18:00 타임라인에 자동으로 배치합니다. 마감 전에 못 넣는 할 일은 충돌로 표시합니다.</p>');
    h.push('<div class="ad-kpis">' +
      '<div class="ad-kpi"><span>할 일</span><b>' + state.day.items.length + '</b><em>건</em></div>' +
      '<div class="ad-kpi"><span>배치 완료</span><b>' + sc.placed.length + '</b><em>건</em></div>' +
      '<div class="ad-kpi' + (sc.unplaced.length ? ' is-bad' : '') + '"><span>배치 불가(충돌)</span><b>' + sc.unplaced.length + '</b><em>건</em></div>' +
      '<div class="ad-kpi"><span>보호 블록(집중·현장)</span><b>' + sc.focusMin + '</b><em>분</em></div>' +
      '</div>');
    if (sc.overlaps.length) {
      h.push('<div class="ad-warn">⛔ 보호 블록이 서로 겹칩니다 — ' + sc.overlaps.map(function (o) { return esc(o[0].name) + '(' + esc(o[0].start) + '~' + esc(o[0].end) + ') ↔ ' + esc(o[1].name) + '(' + esc(o[1].start) + '~' + esc(o[1].end) + ')'; }).join(', ') + '. 겹치지 않게 시간을 고쳐 주세요.</div>');
    }
    if (sc.unplaced.length) {
      h.push('<div class="ad-warn">△ 배치 불가 ' + sc.unplaced.length + '건 — ' + sc.unplaced.map(function (u) { return '「' + esc(u.it.name) + '」 ' + esc(u.reason); }).join(' / ') + '</div>');
    }
    // 타임라인 bar
    if (sc.segs.length) {
      h.push('<div class="ad-daybar" aria-label="하루 타임라인 비율 막대">' + sc.segs.map(function (sg) {
        var lb = segLabel(sg);
        var mins = sg.e - sg.s;
        return '<span class="ad-dseg ' + lb.cls + '" style="flex:' + mins + ' 1 0" title="' + esc(m2t(sg.s) + '~' + m2t(sg.e) + ' ' + lb.name) + '">' + (mins >= 45 ? esc(lb.name) : '') + '</span>';
      }).join('') + '</div>');
      h.push('<div class="ad-tl">' + sc.segs.map(function (sg) {
        var lb = segLabel(sg);
        var mins = sg.e - sg.s;
        return '<div class="ad-tlrow ' + lb.cls + '"><span class="ad-tltime">' + m2t(sg.s) + '–' + m2t(sg.e) + ' <i>' + mins + '분</i></span><span class="ad-tlname">' + esc(lb.name) + '</span><span class="ad-risk ' + (sg.type === 'task' ? 'info' : sg.type === 'block' ? 'ok' : '') + '">' + esc(lb.badge) + '</span></div>';
      }).join('') + '</div>');
    } else {
      h.push('<div class="empty">보호 블록이 없고 할 일도 비어 있습니다. 아래에서 할 일을 추가하거나 [예시로 채우기]를 눌러 보세요.</div>');
    }
    h.push('<p class="tiny dim" style="margin:10px 0 0">※ 이 타임라인은 이 화면 안의 계획표입니다. 구글·아웃룩 캘린더로 자동 등록·초대하지 않습니다.</p>');
    h.push('</div>');

    /* 할 일 추가 */
    h.push('<div class="card ad-mod" style="margin-top:14px"><h3>할 일 추가 <span class="chip">' + state.day.items.length + '건</span></h3>');
    h.push('<div class="ad-fields">' +
      '<label class="ad-f ad-f-wide"><span>할 일 이름</span><input type="text" id="adItemName" maxlength="50" placeholder="예: 초원아파트 임장 준비 (사진·등기 확인)" value="' + esc(newItem.name) + '"></label>' +
      '<label class="ad-f"><span>우선순위</span><select id="adItemPri">' + ['높음', '중간', '낮음'].map(function (x) { return '<option value="' + x + '"' + (newItem.pri === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
      '<label class="ad-f"><span>소요(분)</span><input type="number" id="adItemMin" min="10" step="5" value="' + esc(newItem.min) + '"></label>' +
      '<label class="ad-f"><span>마감 시간 (선택)</span><input type="time" id="adItemDue" value="' + esc(newItem.due) + '"></label>' +
      '</div>');
    h.push('<div class="toolbar" style="margin:10px 0 0"><button type="button" class="btn btn-sm btn-primary" id="adItemAdd">＋ 할 일 추가</button>' +
      '<button type="button" class="btn btn-sm" id="adDaySample">예시로 채우기</button>' +
      '<button type="button" class="btn btn-sm" id="adDayClear">전체 비우기</button></div>');
    if (state.day.items.length) {
      h.push('<div class="ad-log" style="margin-top:10px">' + state.day.items.map(function (it) {
        return '<div class="ad-logrow"><span class="ad-risk ' + (it.pri === '높음' ? 'bad' : it.pri === '낮음' ? '' : 'warn') + '">' + esc(it.pri) + '</span><span class="ad-logtx"><b>' + esc(it.name) + '</b> · ' + (Number(it.min) || 30) + '분' + (it.due ? ' · 마감 ' + esc(it.due) : '') + '</span><button type="button" class="btn btn-sm" data-addelitem="' + esc(it.id) + '">삭제</button></div>';
      }).join('') + '</div>');
    }
    h.push('</div>');

    /* 보호 블록 */
    h.push('<div class="card ad-mod" style="margin-top:14px"><h3>보호 블록 (집중·현장·휴식) <span class="chip">' + state.day.blocks.length + '개</span></h3>');
    h.push('<p class="ad-sub">보호 블록 시간에는 할 일이 절대 배치되지 않습니다. 기본 3개가 들어 있고 자유롭게 고치거나 지울 수 있습니다.</p>');
    h.push('<div class="ad-log">' + (state.day.blocks.length ? state.day.blocks.map(function (b) {
      return '<div class="ad-logrow"><span class="ad-risk ok">' + esc(KIND_LABEL[b.kind] || '기타') + '</span><span class="ad-logtx"><b>' + esc(b.name) + '</b> · ' + esc(b.start) + '–' + esc(b.end) + '</span><button type="button" class="btn btn-sm" data-addelblock="' + esc(b.id) + '">삭제</button></div>';
    }).join('') : '<div class="ad-empty-li">보호 블록이 없습니다.</div>') + '</div>');
    h.push('<div class="ad-fields" style="margin-top:10px">' +
      '<label class="ad-f ad-f-wide"><span>블록 이름</span><input type="text" id="adBlkName" maxlength="40" placeholder="예: 오후 집중 블록 (계약서 검토)" value="' + esc(newBlock.name) + '"></label>' +
      '<label class="ad-f"><span>시작</span><input type="time" id="adBlkStart" value="' + esc(newBlock.start) + '"></label>' +
      '<label class="ad-f"><span>종료</span><input type="time" id="adBlkEnd" value="' + esc(newBlock.end) + '"></label>' +
      '<label class="ad-f"><span>종류</span><select id="adBlkKind">' + Object.keys(KIND_LABEL).map(function (k) { return '<option value="' + k + '"' + (newBlock.kind === k ? ' selected' : '') + '>' + KIND_LABEL[k] + '</option>'; }).join('') + '</select></label>' +
      '</div>');
    h.push('<div class="toolbar" style="margin:10px 0 0"><button type="button" class="btn btn-sm" id="adBlkAdd">＋ 보호 블록 추가</button></div>');
    h.push('</div>');

    host.innerHTML = h.join('');
  }

  /* ============================================================
   * 렌더 — 4) TOP 3 + 클릭AI 벤치마크 비교 보드
   * ============================================================ */
  function renderBench() {
    var host = $('#adPanel-bench'); if (!host) return;
    var h = [];
    h.push('<div class="card ad-mod ad-hero"><h3>⚡ 모티프: 클릭AI (구 메멘토AI) — 모바일 유즈 기반 AI 에이전트</h3>');
    h.push('<ul class="ad-factlist">' + CLICKAI_FACTS.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>');
    h.push('<div class="ad-principles">' + CLICKAI_PRINCIPLES.map(function (p) {
      return '<div class="ad-princ"><b>' + esc(p.k) + '</b><p><span class="ad-arrow">→</span> ' + esc(p.app) + '</p><p class="ad-limit">한계: ' + esc(p.limit) + '</p></div>';
    }).join('') + '</div>');
    h.push('<p class="tiny dim" style="margin:10px 0 0"><b>정직 고지</b> — 클릭AI는 OS 레벨 접근성 권한으로 다른 앱 화면을 대신 조작하지만, 이 앱은 정적 웹앱(PWA)이라 그렇게 하지 못합니다. 위 5가지 신뢰 원칙을 <b>승인형 브리프 · 원탭 복사 · 공식 직링크 · 개입/중단 로그 · 사람 승인 게이트</b>로 대체해 구현했습니다.</p>');
    h.push('</div>');

    h.push('<div class="card ad-mod" style="margin-top:14px"><h3>🌍 글로벌 최상위 TOP 3 <span class="chip chip-teal">2026 기준</span></h3>');
    h.push('<div class="ad-tablewrap"><table class="ad-tbl"><thead><tr><th>#</th><th>서비스</th><th>핵심 기능</th><th>이 도구가 가져온 것</th><th>한계 · 정직 고지</th></tr></thead><tbody>');
    BENCH_GLOBAL.forEach(function (b) {
      h.push('<tr><td><span class="ad-rank">' + esc(b.rank) + '</span></td><td><b>' + esc(b.name) + '</b><br><span class="tiny dim">' + esc(b.region) + '</span></td><td>' + esc(b.focus) + '</td><td>' + esc(b.took) + '</td><td>' + esc(b.limit) + '</td></tr>');
    });
    h.push('</tbody></table></div></div>');

    h.push('<div class="card ad-mod" style="margin-top:14px"><h3>🏆 국내 최상위 TOP 3 <span class="chip chip-teal">2026 기준</span></h3>');
    h.push('<div class="ad-tablewrap"><table class="ad-tbl"><thead><tr><th>#</th><th>서비스</th><th>핵심 기능</th><th>이 도구가 가져온 것</th><th>한계 · 정직 고지</th></tr></thead><tbody>');
    BENCH_DOMESTIC.forEach(function (b) {
      h.push('<tr><td><span class="ad-rank">' + esc(b.rank) + '</span></td><td><b>' + esc(b.name) + '</b><br><span class="tiny dim">' + esc(b.region) + '</span></td><td>' + esc(b.focus) + '</td><td>' + esc(b.took) + '</td><td>' + esc(b.limit) + '</td></tr>');
    });
    h.push('</tbody></table></div>');
    h.push('<p class="tiny dim" style="margin:10px 0 0">' + esc(BENCH_NOTE) + '</p>');
    h.push('<p class="tiny dim" style="margin:4px 0 0">' + esc(BENCH_SOURCES) + '</p>');
    h.push('</div>');

    host.innerHTML = h.join('');
  }

  function renderAll() {
    normalize();
    renderSubtabs();
    renderHub();
    renderExtract();
    renderDay();
    renderBench();
    if (window.BrokerDesk && BrokerDesk.injectIcons) { try { BrokerDesk.injectIcons(document); } catch (e) {} }
  }

  /* ============================================================
   * 이벤트
   * ============================================================ */
  function taskById(id) { for (var i = 0; i < state.tasks.length; i++) if (state.tasks[i].id === id) return state.tasks[i]; return null; }

  function createTask() {
    var p = presetOf(state.sel.preset);
    if (!drafts.who && !drafts.place && !drafts.memo) { toast('대상·물건·메모 중 하나 이상 입력해 주세요'); return; }
    if (!state.prefs.scopes.doc && !state.prefs.scopes.plan) { toast('사전 허용 범위를 최소 1개 켜야 브리프를 만들 수 있습니다'); return; }
    var f = { who: drafts.who.trim(), place: drafts.place.trim(), when: drafts.when.trim(), memo: drafts.memo.trim() };
    var t = {
      id: uid('task'), presetId: p.id, risk: p.risk, riskCls: p.riskCls,
      title: p.name + (f.who ? ' · ' + f.who : ''),
      fields: f, steps: p.steps.slice(), stepIdx: 0, status: '진행중',
      mode: state.prefs.mode, gate: { a: false, b: false },
      brief: p.brief(f), createdAt: nowStamp()
    };
    state.tasks.unshift(t);
    if (state.tasks.length > 30) state.tasks.length = 30;
    state.sel.taskId = t.id;
    log('생성', t.title, '브리프 생성 · 위험도 ' + p.risk + ' · 실행 모드 ' + (t.mode === 'cloud' ? 'PC·웹 브리프 분리' : '내 폰 직접 실행 안내') + ' · 허용 범위 ' + (state.prefs.scopes.doc ? '초안 ' : '') + (state.prefs.scopes.plan ? '정리' : ''));
    save(); renderHub();
    toast('승인형 브리프를 만들었습니다 — [3]에서 단계를 진행하세요');
    try { var c = $('#adPanel-hub .ad-task'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'center' }); } catch (e) {}
  }

  function taskAction(act, id) {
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
      save(); renderHub();
      return;
    }
    if (act === 'pause') {
      if (t.status === '진행중') { t.status = '일시정지'; log('일시정지', t.title, '진행을 잠시 멈췄습니다 — 언제든 재개할 수 있습니다'); toast('일시정지했습니다'); }
      else if (t.status === '일시정지') { t.status = '진행중'; log('재개', t.title, '진행을 다시 시작했습니다'); toast('재개했습니다'); }
      save(); renderHub();
      return;
    }
    if (act === 'stop') {
      if (t.status === '중단됨' || t.status === '승인완료') return;
      t.status = '중단됨';
      log('즉시 중단', t.title, 'Kill-Switch — 이후 단계 실행과 승인 복사를 중지했습니다');
      save(); renderHub(); toast('즉시 중단했습니다 — 이 작업은 더 이상 진행·승인되지 않습니다');
      return;
    }
    if (act === 'approve') {
      if (t.status === '중단됨') { toast('즉시 중단된 작업은 승인할 수 없습니다 — 새 브리프를 만들어 주세요'); return; }
      if (t.status === '승인완료') { toast('이미 승인된 작업입니다'); return; }
      if (t.status === '일시정지') { toast('일시정지 상태입니다 — [▶ 재개] 후 승인하세요'); return; }
      if (!gateOk(t)) { toast('승인 게이트를 먼저 확인해 주세요 (아래 체크박스)'); return; }
      t.status = '승인완료'; t.approvedAt = nowStamp();
      log('승인 후 복사', t.title, '사람 승인 게이트 통과 → 브리프를 클립보드로 복사');
      save(); renderHub();
      copyText(t.brief, '승인 완료 — 브리프를 복사했습니다. 공식 앱·문자에 직접 붙여넣어 실행하세요');
      return;
    }
  }

  function bind() {
    var root = $('#tab-actiondesk'); if (!root) return;

    root.addEventListener('click', function (e) {
      var t = e.target;
      var sub = t.closest('[data-adsub]');
      if (sub) { state.sub = sub.getAttribute('data-adsub'); save(); renderSubtabs(); return; }

      var pre = t.closest('[data-adpreset]');
      if (pre) { state.sel.preset = pre.getAttribute('data-adpreset'); save(); renderHub(); return; }

      var mode = t.closest('[data-admode]');
      if (mode) { state.prefs.mode = mode.getAttribute('data-admode') === 'cloud' ? 'cloud' : 'phone'; log('설정', '', '실행 모드 변경 — ' + (state.prefs.mode === 'cloud' ? 'PC·웹 브리프 분리' : '내 폰 직접 실행 안내')); save(); renderHub(); return; }

      var act = t.closest('[data-adaction]');
      if (act) { taskAction(act.getAttribute('data-adaction'), act.getAttribute('data-adtask')); return; }

      if (t.closest('#adCreate')) { createTask(); return; }
      if (t.closest('#adLogJson')) {
        download('broker-desk-action-log-' + todayStr() + '.json', JSON.stringify({ app: 'broker-desk-1st', version: '1.3', exportedAt: new Date().toISOString(), logs: state.logs }, null, 2), 'application/json;charset=utf-8');
        toast('감사 로그 JSON을 내려받았습니다'); return;
      }
      if (t.closest('#adLogCsv')) {
        var rows = ['\ufeff' + ['시각', '구분', '작업', '내용'].map(csvCell).join(',')];
        state.logs.forEach(function (l) { rows.push([l.ts, l.kind, l.task, l.text].map(csvCell).join(',')); });
        download('broker-desk-action-log-' + todayStr() + '.csv', rows.join('\r\n'), 'text/csv;charset=utf-8');
        toast('감사 로그 CSV를 내려받았습니다'); return;
      }
      if (t.closest('#adLogClear')) {
        if (!state.logs.length) { toast('비울 로그가 없습니다'); return; }
        if (!confirm('감사 로그를 모두 비울까요? 되돌릴 수 없습니다.')) return;
        state.logs = []; save(); renderHub(); toast('감사 로그를 비웠습니다'); return;
      }

      /* 추출기 */
      var smp = t.closest('[data-adsample]');
      if (smp) { extractDraft = SAMPLES[Number(smp.getAttribute('data-adsample')) || 0]; renderExtract(); toast('가상 예시를 불러왔습니다 — 자유롭게 고쳐 보세요'); return; }
      if (t.closest('#adExtractClear')) { extractDraft = ''; state.extract = null; save(); renderExtract(); return; }
      if (t.closest('#adExtractRun')) {
        var tx = ($('#adExtractText') || {}).value || '';
        if (!tx.trim()) { toast('상담 메모를 붙여 넣거나 [가상 예시]를 불러와 주세요'); return; }
        var r = extractFromMemo(tx);
        state.extract = r;
        state.memos.unshift({ at: r.at, requests: r.requests, conditions: r.conditions, todos: r.todos, dates: r.dates, money: r.money, sensitive: r.sensitive });
        if (state.memos.length > 20) state.memos.length = 20;
        extractDraft = r.maskedText; // 원문 대신 가려진 텍스트만 남김
        log('추출', '', '상담 메모 → 액션아이템 ' + (r.requests.length + r.todos.length) + '개 · 민감정보 ' + r.sensitive.count + '건 마스킹');
        save(); renderExtract();
        toast('액션아이템을 추출했습니다' + (r.sensitive.count ? ' — 민감정보 ' + r.sensitive.count + '건을 가렸습니다' : ''));
        return;
      }
      if (t.closest('#adExtractCopy')) { if (state.extract) copyText(extractPlain(state.extract), '구조화 결과를 복사했습니다'); return; }
      if (t.closest('#adExtractToHub')) {
        if (!state.extract) return;
        drafts.memo = (state.extract.todos[0] || state.extract.requests[0] || '').slice(0, 120);
        drafts.when = state.extract.dates.length ? state.extract.dates[0].norm : drafts.when;
        state.sub = 'hub'; save(); renderAll(); toast('첫 번째 할 일을 [승인형 액션 허브] 메모로 넘겼습니다'); return;
      }
      if (t.closest('#adMemoClear')) {
        if (!state.memos.length) return;
        if (!confirm('최근 추출 기록을 비울까요?')) return;
        state.memos = []; save(); renderExtract(); toast('추출 기록을 비웠습니다'); return;
      }

      /* 하루 배치 */
      if (t.closest('#adItemAdd')) {
        var nm = (($('#adItemName') || {}).value || '').trim();
        if (!nm) { toast('할 일 이름을 입력해 주세요'); return; }
        state.day.items.push({ id: uid('it'), name: nm.slice(0, 50), pri: (($('#adItemPri') || {}).value) || '중간', min: Math.max(10, Number(($('#adItemMin') || {}).value) || 30), due: (($('#adItemDue') || {}).value) || '' });
        newItem = { name: '', pri: '중간', min: '30', due: '' };
        save(); renderDay(); toast('할 일을 추가하고 자동 배치했습니다'); return;
      }
      if (t.closest('#adDaySample')) {
        state.day.blocks = defBlocks();
        state.day.items = [
          { id: uid('it'), name: '초원아파트 임장 준비 (사진·등기 확인)', pri: '높음', min: 40, due: '10:00' },
          { id: uid('it'), name: '장성동 상가 갱신 문자 초안', pri: '중간', min: 30, due: '14:00' },
          { id: uid('it'), name: '계약서 특약 검토 정리', pri: '중간', min: 45, due: '17:00' },
          { id: uid('it'), name: '주간 팔로업 정리', pri: '낮음', min: 30, due: '' },
          { id: uid('it'), name: '임대차 신고 서류 스캔', pri: '낮음', min: 120, due: '16:00' }
        ];
        save(); renderDay(); toast('가상 예시 5건으로 채웠습니다 — 120분짜리 1건은 충돌로 표시됩니다'); return;
      }
      if (t.closest('#adDayClear')) {
        if (!state.day.items.length) { toast('비울 할 일이 없습니다'); return; }
        if (!confirm('오늘 할 일을 모두 비울까요? (보호 블록은 그대로 둡니다)')) return;
        state.day.items = []; save(); renderDay(); toast('할 일을 비웠습니다'); return;
      }
      var del = t.closest('[data-addelitem]');
      if (del) { var id = del.getAttribute('data-addelitem'); state.day.items = state.day.items.filter(function (x) { return x.id !== id; }); save(); renderDay(); return; }
      var delb = t.closest('[data-addelblock]');
      if (delb) { var bid = delb.getAttribute('data-addelblock'); state.day.blocks = state.day.blocks.filter(function (x) { return x.id !== bid; }); save(); renderDay(); toast('보호 블록을 삭제했습니다'); return; }
      if (t.closest('#adBlkAdd')) {
        var bn = (($('#adBlkName') || {}).value || '').trim();
        var bs = ($('#adBlkStart') || {}).value, be = ($('#adBlkEnd') || {}).value, bk = ($('#adBlkKind') || {}).value || 'focus';
        if (!bn || !bs || !be) { toast('블록 이름·시작·종료를 모두 입력해 주세요'); return; }
        if (t2m(be) <= t2m(bs)) { toast('종료 시간은 시작 시간보다 늦어야 합니다'); return; }
        state.day.blocks.push({ id: uid('bl'), name: bn.slice(0, 40), start: bs, end: be, kind: bk });
        newBlock = { name: '', start: '', end: '', kind: 'focus' };
        save(); renderDay(); toast('보호 블록을 추가했습니다'); return;
      }
    });

    root.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.getAttribute) return;
      var sc = t.getAttribute('data-adscope');
      if (sc) { state.prefs.scopes[sc] = !!t.checked; log('설정', '', '사전 허용 범위 — ' + sc + ' ' + (t.checked ? '허용' : '꺼짐')); save(); renderHub(); return; }
      var gate = t.getAttribute('data-adgate');
      if (gate) {
        var id = t.getAttribute('data-adtask'); var task = taskById(id); if (!task) return;
        if (!task.gate) task.gate = { a: false, b: false };
        task.gate[gate] = !!t.checked;
        save(); renderHub(); return;
      }
    });

    root.addEventListener('input', function (e) {
      var t = e.target; if (!t || !t.id) return;
      if (t.id === 'adWho') drafts.who = t.value;
      else if (t.id === 'adPlace') drafts.place = t.value;
      else if (t.id === 'adWhen') drafts.when = t.value;
      else if (t.id === 'adMemo') drafts.memo = t.value;
      else if (t.id === 'adExtractText') extractDraft = t.value;
      else if (t.id === 'adItemName') newItem.name = t.value;
      else if (t.id === 'adItemMin') newItem.min = t.value;
      else if (t.id === 'adItemDue') newItem.due = t.value;
      else if (t.id === 'adBlkName') newBlock.name = t.value;
      else if (t.id === 'adBlkStart') newBlock.start = t.value;
      else if (t.id === 'adBlkEnd') newBlock.end = t.value;
    });
    root.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.id) return;
      if (t.id === 'adItemPri') newItem.pri = t.value;
      else if (t.id === 'adBlkKind') newBlock.kind = t.value;
    });

    // Alt+9 단축키 (새 탭)
    document.addEventListener('keydown', function (e) {
      if (!e.altKey) return;
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (/^Digit9$/.test(e.code || '')) {
        var btn = $('#tabbtn-actiondesk');
        if (btn) { e.preventDefault(); btn.click(); }
      }
    });
  }

  function boot() {
    var host = $('#tab-actiondesk'); if (!host) return;
    load();
    if (!state.tasks.length && !state.logs.length) { /* 첫 방문: 기본 상태만 저장 */ }
    save();
    renderAll();
    bind();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.BDActionDesk = {
    version: '1.3.0',
    render: function () { renderAll(); },
    state: function () { return state; },
    computeSchedule: computeSchedule,
    extractFromMemo: extractFromMemo,
    detectSensitive: detectSensitive,
    presets: PRESETS
  };
})();
