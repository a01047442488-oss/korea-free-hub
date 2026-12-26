/* ============================================================
   패밀리스쿨 365 (FamilySchool 365) v1.0 — 앱 로직
   - 8개 탭: 오늘의 브리핑 · AI 공지 판독기 · 할 일 보드 · 주간 시간표
            · 서류 작성기 · 성장 포트폴리오 · 급식·알레르기 · 벤치마크
   - 100% 브라우저 localStorage 저장 · 서버 전송 0건 · 외부 요청 0건
   ============================================================ */
(function () {
  'use strict';

  var D = window.FS365_DATA || {};
  var LS_KEY = 'familyschool365_state_v1';
  var APP_VER = '1.1.0';
  var ASSIGNEES = ['엄마', '아빠', '조부모', '학생'];
  var CATS = ['준비물', '제출·회신', '일정', '학습'];
  var DAY_NAMES = ['월', '화', '수', '목', '금', '토', '일'];
  var DAY_FULL = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
  var SOURCE_LABEL = { school: '학교', academy: '학원', care: '돌봄·방과후' };
  var CHILD_COLORS = ['lavender', 'sky', 'mint', 'gold', 'pink', 'teal', 'indigo', 'lime'];
  var HABITS = [
    { id: 'bag', label: '가방 미리 챙기기', pts: 5, icon: 'cal' },
    { id: 'homework', label: '스스로 숙제·준비', pts: 5, icon: 'book' },
    { id: 'tidy', label: '책상·가방 정리정돈', pts: 3, icon: 'sparkle' }
  ];
  var TABS = [
    { id: 'dashboard', label: '브리핑', icon: 'home' },
    { id: 'parser', label: 'AI 판독기', icon: 'sparkle' },
    { id: 'board', label: '할 일 보드', icon: 'check' },
    { id: 'timetable', label: '시간표', icon: 'calendar' },
    { id: 'docs', label: '서류 작성', icon: 'doc' },
    { id: 'portfolio', label: '포트폴리오', icon: 'star' },
    { id: 'lunch', label: '급식·알레르기', icon: 'lunch' },
    { id: 'bench', label: '벤치마크', icon: 'chart' },
    { id: 'habit', label: '오답·습관', icon: 'star' }
  ];

  var S = null;
  var currentTab = 'dashboard';
  var parsedDraft = null;
  var parseRegisteredId = null;
  var lastGuideCards = null;
  var toastTimer = 0;
  var popTimer = 0;
  var ntAssignees = ['엄마'];
  var cmState = { editId: null, color: 'lavender', delId: null };
  var pendingRestore = null;
  var lastLunchChecked = false;

  /* ============================================================
     기본 유틸
     ============================================================ */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6);
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr() { return ymd(new Date()); }
  function parseYmd(s) {
    var p = String(s || '').split('-');
    return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1);
  }
  function addDays(s, n) {
    var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d);
  }
  function diffDays(s) {
    if (!s) return null;
    var a = parseYmd(s), b = parseYmd(todayStr());
    return Math.round((a - b) / 86400000);
  }
  function fmtKr(s, withDay) {
    if (!s) return '';
    var d = parseYmd(s);
    var wd = '일월화수목금토'.charAt(d.getDay());
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일' + (withDay === false ? '' : ' (' + wd + ')');
  }
  function fmtKrFull(s) {
    if (!s) return '';
    var d = parseYmd(s);
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + '일월화수목금토'.charAt(d.getDay()) + ')';
  }
  function fmtKrPlain(s) {
    if (!s) return '';
    var d = parseYmd(s);
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function fmtStamp(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function ddayInfo(s) {
    if (!s) return { n: null, label: '날짜 없음', cls: 'none' };
    var n = diffDays(s);
    if (n === 0) return { n: 0, label: 'D-DAY', cls: 'd0' };
    if (n > 0) return { n: n, label: 'D-' + n, cls: n <= 1 ? 'd1' : (n <= 3 ? 'd3' : (n <= 7 ? 'd7' : 'd8')) };
    return { n: n, label: 'D+' + (-n), cls: 'over' };
  }
  function catClass(cat) {
    return cat === '준비물' ? 'supply' : cat === '제출·회신' ? 'reply' : cat === '학습' ? 'study' : 'event';
  }
  function toMin(hhmm) {
    var p = String(hhmm || '0:0').split(':');
    return (+p[0] || 0) * 60 + (+p[1] || 0);
  }
  function copyText(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  /* ============================================================
     3D SVG 아이콘 (인라인 · 외부 자산 0)
     ============================================================ */
  var ICON_PATHS = {
    home: '<path d="M6 23 L24 7 L42 23" stroke="url(#fsg-lav)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="10" y="22" width="28" height="20" rx="6" fill="url(#fsg-sky)"/><rect x="19" y="29" width="10" height="13" rx="3" fill="#fff" opacity=".92"/><ellipse cx="19" cy="14" rx="7" ry="2.2" fill="#fff" opacity=".4"/>',
    sparkle: '<path d="M21 5 L25.4 18.4 L39 22.5 L25.4 26.6 L21 40 L16.6 26.6 L3 22.5 L16.6 18.4 Z" fill="url(#fsg-gold)"/><path d="M37 6 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="url(#fsg-violet)"/><path d="M21 11 l2 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>',
    check: '<rect x="6" y="6" width="36" height="36" rx="12" fill="url(#fsg-mint)"/><path d="M14 24.5 l7 7 L34 17" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><ellipse cx="18" cy="14" rx="9" ry="3" fill="#fff" opacity=".35"/>',
    calendar: '<rect x="5" y="9" width="38" height="34" rx="9" fill="#fff"/><path d="M5 18 a9 9 0 0 1 9 -9 h20 a9 9 0 0 1 9 9 v4 h-38z" fill="url(#fsg-indigo)"/><rect x="14" y="4" width="5" height="10" rx="2.5" fill="url(#fsg-lav)"/><rect x="29" y="4" width="5" height="10" rx="2.5" fill="url(#fsg-lav)"/><rect x="12" y="27" width="6" height="6" rx="2" fill="#a5b4fc"/><rect x="21" y="27" width="6" height="6" rx="2" fill="#7dd3fc"/><rect x="30" y="27" width="6" height="6" rx="2" fill="#6ee7b7"/><rect x="12" y="35" width="6" height="4" rx="1.5" fill="#e0e7ff"/><ellipse cx="20" cy="15" rx="8" ry="2" fill="#fff" opacity=".25"/>',
    doc: '<path d="M12 5 h17 l10 10 v28 a4 4 0 0 1 -4 4 h-23 a4 4 0 0 1 -4 -4 v-34 a4 4 0 0 1 4 -4z" fill="#fff"/><path d="M29 5 l10 10 h-8 a2 2 0 0 1 -2 -2z" fill="url(#fsg-sky)"/><rect x="14" y="21" width="20" height="4" rx="2" fill="url(#fsg-lav)"/><rect x="14" y="29" width="16" height="3.4" rx="1.7" fill="#cbd5e1"/><rect x="14" y="36" width="12" height="3.4" rx="1.7" fill="#cbd5e1"/>',
    star: '<path d="M24 4 l6 12.4 13.6 2 -9.8 9.6 2.3 13.6 L24 35.2 11.9 41.6 14.2 28 4.4 18.4 18 16.4z" fill="url(#fsg-gold)"/><path d="M24 9.5 l3.6 7.6" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>',
    lunch: '<path d="M24 14 c-4 -6 -14 -5 -15 3 c-1 9 7 21 15 23 c8 -2 16 -14 15 -23 c-1 -8 -11 -9 -15 -3z" fill="url(#fsg-coral)"/><path d="M24 14 c0 -5 3 -8 8 -9 c0 5 -3 8 -8 9z" fill="url(#fsg-mint)"/><ellipse cx="16" cy="21" rx="4" ry="7" fill="#fff" opacity=".3" transform="rotate(-18 16 21)"/>',
    chart: '<rect x="6" y="8" width="36" height="32" rx="9" fill="#fff"/><rect x="13" y="24" width="6" height="10" rx="2.5" fill="url(#fsg-sky)"/><rect x="21" y="18" width="6" height="16" rx="2.5" fill="url(#fsg-lav)"/><rect x="29" y="13" width="6" height="21" rx="2.5" fill="url(#fsg-mint)"/>',
    parent: '<circle cx="24" cy="18" r="9" fill="url(#fsg-lav)"/><path d="M8 42 c1.5 -9 8 -13 16 -13 s14.5 4 16 13z" fill="url(#fsg-indigo)"/><path d="M15 16 a9 9 0 0 1 18 -2 c-4 -3 -12 -4 -18 2z" fill="#4c1d95" opacity=".5"/><ellipse cx="20" cy="14" rx="3.4" ry="2" fill="#fff" opacity=".45"/>',
    student: '<path d="M12 16 l12 -6 12 6 -12 6z" fill="url(#fsg-lav)"/><rect x="34" y="16" width="3" height="10" rx="1.5" fill="#5b21b6"/><circle cx="24" cy="24" r="7.5" fill="url(#fsg-gold)"/><path d="M10 42 c1.5 -8 7 -12 14 -12 s12.5 4 14 12z" fill="url(#fsg-sky)"/><ellipse cx="21" cy="22" rx="2.5" ry="1.5" fill="#fff" opacity=".5"/>',
    share: '<circle cx="12" cy="24" r="5.5" fill="url(#fsg-lav)"/><circle cx="36" cy="11" r="5.5" fill="url(#fsg-sky)"/><circle cx="36" cy="37" r="5.5" fill="url(#fsg-mint)"/><path d="M16.5 21.5 L31.5 13.5 M16.5 26.5 L31.5 34.5" stroke="#94a3b8" stroke-width="3.4" stroke-linecap="round"/>',
    plus: '<circle cx="24" cy="24" r="18" fill="url(#fsg-mint)"/><path d="M24 14 v20 M14 24 h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    warn: '<path d="M24 6 L44 40 H4z" fill="url(#fsg-gold)" stroke="#f59e0b" stroke-width="2" stroke-linejoin="round"/><rect x="21.5" y="18" width="5" height="13" rx="2.5" fill="#fff"/><circle cx="24" cy="35.5" r="2.6" fill="#fff"/>',
    book: '<path d="M6 10 c6 -2 12 -2 18 2 c6 -4 12 -4 18 -2 v28 c-6 -2 -12 -2 -18 2 c-6 -4 -12 -4 -18 -2z" fill="#fff"/><path d="M6 10 c6 -2 12 -2 18 2 v28 c-6 -4 -12 -4 -18 -2z" fill="url(#fsg-sky)"/><path d="M24 12 v28" stroke="#fff" stroke-width="2" opacity=".8"/><rect x="11" y="18" width="8" height="2.6" rx="1.3" fill="#fff" opacity=".8"/><rect x="11" y="24" width="8" height="2.6" rx="1.3" fill="#fff" opacity=".8"/>',
    heart: '<path d="M24 42 C8 30 5 20 10 13 c4 -5 11 -4 14 1 c3 -5 10 -6 14 -1 c5 7 2 17 -14 29z" fill="url(#fsg-pink)"/><ellipse cx="16" cy="16" rx="3" ry="2" fill="#fff" opacity=".5"/>',
    lock: '<rect x="10" y="20" width="28" height="22" rx="8" fill="url(#fsg-mint)"/><path d="M16 20 v-5 a8 8 0 0 1 16 0 v5" stroke="url(#fsg-slate)" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="24" cy="30" r="3.4" fill="#fff"/><rect x="22.4" y="31" width="3.2" height="6" rx="1.6" fill="#fff"/>',
    globe: '<circle cx="24" cy="24" r="18" fill="url(#fsg-sky)"/><path d="M6 24 h36 M24 6 c-7 6 -7 30 0 36 c7 -6 7 -30 0 -36z" stroke="#fff" stroke-width="2.6" fill="none" opacity=".85"/><ellipse cx="15" cy="14" rx="6" ry="3" fill="#fff" opacity=".35"/>',
    download: '<circle cx="24" cy="24" r="18" fill="url(#fsg-indigo)"/><path d="M24 12 v16 M16.5 21.5 L24 29 l7.5 -7.5 M14 34 h20" stroke="#fff" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    family: '<circle cx="24" cy="19" r="9" fill="url(#fsg-lav)"/><circle cx="11" cy="27" r="6" fill="url(#fsg-sky)"/><circle cx="37" cy="27" r="6" fill="url(#fsg-mint)"/><path d="M10 42 c2 -8 8 -11 14 -11 s12 3 14 11z" fill="url(#fsg-indigo)"/><ellipse cx="20" cy="15" rx="3" ry="1.8" fill="#fff" opacity=".45"/>',
    cal: '<rect x="7" y="9" width="34" height="32" rx="8" fill="#fff" stroke="url(#fsg-lav)" stroke-width="3.5"/><path d="M15 6 v8 M33 6 v8" stroke="url(#fsg-lav)" stroke-width="4.5" stroke-linecap="round"/><path d="M16 28 l5 5 L32 24" stroke="url(#fsg-mint)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
  };
  function ic(name) {
    var body = ICON_PATHS[name] || ICON_PATHS.sparkle;
    return '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  /* ============================================================
     상태 · 예시 데이터
     ============================================================ */
  function defaultState() {
    var t = todayStr();
    var children = [
      { id: 'haeun', name: '하은', grade: '초등 2학년', level: 'elem', gradeNo: 2, school: '별빛초등학교', color: 'lavender', allergies: ['난류', '우유'], example: true },
      { id: 'minjun', name: '민준', grade: '중등 1학년', level: 'mid', gradeNo: 1, school: '바다중학교', color: 'sky', allergies: ['땅콩'], example: true }
    ];
    var tasks = [
      { id: 't-ex1', childId: 'haeun', title: '현장체험학습 참가 동의서 제출', category: '제출·회신', due: addDays(t, 4), dueTime: '', assignees: ['엄마'], supplies: ['도시락', '물통', '우비', '간편한 복장', '멀미약'], docs: ['참가 동의서'], amount: '참가비 12,000원 (체험 당일 현장 납부)', note: '경주 국립경주박물관 · 체험일 12월 29일(화) · 하교 오후 4:30 정문', source: '예시 데이터', sourceType: 'school', example: true, done: false, subDone: {}, subRewarded: {}, createdAt: t },
      { id: 't-ex2', childId: 'haeun', title: '방과후·돌봄 신청서 제출', category: '제출·회신', due: addDays(t, 15), dueTime: '18:00', assignees: ['엄마', '아빠'], supplies: ['실내화', '개인 물병', '간식'], docs: ['신청서'], amount: '돌봄교실 이용료 월 10,000원 (급식비 별도)', note: '신청 기간 12/29 09:00 ~ 1/8 18:00 · 온라인 제출', source: '예시 데이터', sourceType: 'care', example: true, done: false, subDone: {}, subRewarded: {}, createdAt: t },
      { id: 't-ex3', childId: 'haeun', title: '받아쓰기 8급 낱말 연습', category: '학습', due: addDays(t, 1), dueTime: '', assignees: ['학생'], supplies: [], docs: [], amount: '', note: '받아쓰기 10문제 · 틀린 낱말 세 번 쓰기', source: '예시 데이터', sourceType: 'school', example: true, done: false, subDone: {}, subRewarded: {}, createdAt: t },
      { id: 't-ex4', childId: 'minjun', title: '수학 수행평가 · 함수 그래프 탐구 보고서', category: '학습', due: addDays(t, 6), dueTime: '23:59', assignees: ['학생'], supplies: ['자', '색연필', '그래프 용지', '계산기'], docs: ['탐구 보고서'], amount: '', note: 'A4 2장 · 표지에 학번·이름 · 구글 클래스룸 제출', source: '예시 데이터', sourceType: 'school', example: true, done: false, subDone: {}, subRewarded: {}, createdAt: t },
      { id: 't-ex5', childId: 'minjun', title: '겨울방학 영어 특강 신청서 제출', category: '제출·회신', due: addDays(t, 3), dueTime: '', assignees: ['엄마'], supplies: ['필기도구', '단어장', '이어폰'], docs: ['특강 신청서'], amount: '수강료 240,000원 / 교재비 30,000원 (별도)', note: '잉글리시업 영어학원 · 1/5~1/23 3주 · 학원 데스크 제출', source: '예시 데이터', sourceType: 'academy', example: true, done: false, subDone: {}, subRewarded: {}, createdAt: t },
      { id: 't-ex6', childId: 'minjun', title: '과학 융합탐구 발표 자료 준비', category: '준비물', due: addDays(t, 1), dueTime: '', assignees: ['학생', '아빠'], supplies: ['발표 자료 USB', '삼각대'], docs: [], amount: '', note: '모둠 발표 · PPT 5장 이내', source: '예시 데이터', sourceType: 'school', example: true, done: false, subDone: {}, subRewarded: {}, createdAt: t },
      { id: 't-ex7', childId: 'minjun', title: '체육복·실내화 가방에 넣기', category: '준비물', due: t, dueTime: '', assignees: ['학생'], supplies: ['체육복', '실내화'], docs: [], amount: '', note: '내일 체육 시간 준비', source: '예시 데이터', sourceType: 'school', example: true, done: true, subDone: { 0: true, 1: true }, subRewarded: { 0: true, 1: true }, createdAt: t }
    ];
    var ev = [
      { id: 'e-1', childId: 'haeun', day: 0, start: '09:00', end: '13:00', title: '학교 수업', type: '학교', pickup: '엄마' },
      { id: 'e-2', childId: 'haeun', day: 0, start: '15:00', end: '16:10', title: '방과후 미술', type: '방과후', pickup: '조부모' },
      { id: 'e-3', childId: 'haeun', day: 1, start: '09:00', end: '13:00', title: '학교 수업', type: '학교', pickup: '엄마' },
      { id: 'e-4', childId: 'haeun', day: 1, start: '14:00', end: '15:00', title: '돌봄교실', type: '돌봄', pickup: '조부모' },
      { id: 'e-5', childId: 'haeun', day: 2, start: '09:00', end: '13:00', title: '학교 수업', type: '학교', pickup: '아빠' },
      { id: 'e-6', childId: 'haeun', day: 2, start: '15:00', end: '16:00', title: '방과후 음악', type: '방과후', pickup: '아빠' },
      { id: 'e-7', childId: 'haeun', day: 3, start: '09:00', end: '13:00', title: '학교 수업', type: '학교', pickup: '엄마' },
      { id: 'e-8', childId: 'haeun', day: 4, start: '09:00', end: '13:00', title: '학교 수업', type: '학교', pickup: '엄마' },
      { id: 'e-9', childId: 'haeun', day: 4, start: '15:30', end: '16:30', title: '수학 보충학습', type: '방과후', pickup: '조부모' },
      { id: 'e-10', childId: 'minjun', day: 0, start: '09:00', end: '15:00', title: '중학교 정규수업', type: '학교', pickup: '학생' },
      { id: 'e-11', childId: 'minjun', day: 1, start: '09:00', end: '15:00', title: '중학교 정규수업', type: '학교', pickup: '학생' },
      { id: 'e-12', childId: 'minjun', day: 1, start: '15:00', end: '16:00', title: '수학학원', type: '학원', pickup: '아빠' },
      { id: 'e-13', childId: 'minjun', day: 1, start: '15:50', end: '16:50', title: '태권도', type: '학원', pickup: '엄마' },
      { id: 'e-14', childId: 'minjun', day: 2, start: '09:00', end: '15:00', title: '중학교 정규수업', type: '학교', pickup: '학생' },
      { id: 'e-15', childId: 'minjun', day: 2, start: '17:00', end: '18:30', title: '영어학원', type: '학원', pickup: '아빠' },
      { id: 'e-16', childId: 'minjun', day: 3, start: '09:00', end: '15:00', title: '중학교 정규수업', type: '학교', pickup: '학생' },
      { id: 'e-17', childId: 'minjun', day: 3, start: '16:00', end: '17:00', title: '진로탐색 동아리', type: '방과후', pickup: '' },
      { id: 'e-18', childId: 'minjun', day: 4, start: '09:00', end: '15:00', title: '중학교 정규수업', type: '학교', pickup: '학생' },
      { id: 'e-19', childId: 'minjun', day: 5, start: '10:00', end: '12:00', title: '축구 클럽', type: '방과후', pickup: '아빠' }
    ];
    var assessments = [
      { id: 'a-ex1', childId: 'minjun', type: '수행평가', subject: '수학', title: '함수 그래프 탐구 보고서', date: addDays(t, 6), note: 'A4 2장 · 구글 클래스룸', done: false, example: true },
      { id: 'a-ex2', childId: 'haeun', type: '시험', subject: '국어', title: '받아쓰기 8급', date: addDays(t, 1), note: '', done: false, example: true },
      { id: 'a-ex3', childId: 'minjun', type: '시험', subject: '영어', title: '단어 100개 암기 시험', date: addDays(t, 8), note: '', done: false, example: true },
      { id: 'a-ex4', childId: 'haeun', type: '수행평가', subject: '통합교과', title: '겨울 프로젝트 발표', date: addDays(t, 10), note: '모둠 발표', done: false, example: true },
      { id: 'a-ex5', childId: 'haeun', type: '과제', subject: '미술', title: '내가 만든 겨울 소품', date: addDays(t, -3), note: '', done: true, example: true }
    ];
    var readings = [
      { id: 'r-ex1', childId: 'haeun', title: '강아지똥', author: '권정생', stars: 5, oneLine: '작고 못난 것도 소중하다는 걸 배웠어요.', date: addDays(t, -2), example: true },
      { id: 'r-ex2', childId: 'minjun', title: '어린 왕자', author: '생텍쥐페리', stars: 4, oneLine: '길들인다는 건 서로에게 특별해지는 거라는 게 기억에 남아요.', date: addDays(t, -5), example: true }
    ];
    var y = addDays(t, -1);
    var points = [
      { id: 'p-ex1', childId: 'haeun', points: 5, reason: '가방 스스로 챙기기', at: parseYmd(y).getTime() + 9 * 3600000 },
      { id: 'p-ex2', childId: 'minjun', points: 10, reason: '수행평가 계획 세우기', at: parseYmd(addDays(t, -2)).getTime() + 18 * 3600000 },
      { id: 'p-ex3', childId: 'haeun', points: 3, reason: '책상 정리정돈', at: parseYmd(addDays(t, -2)).getTime() + 19 * 3600000 }
    ].map(function (p, i) { p.at = new Date(p.at).toISOString(); p.id = p.id || ('p-ex' + i); return p; });
    var praises = [
      { id: 'pr-ex1', childId: 'haeun', from: '엄마', text: '오늘 가방 스스로 챙겼다니 정말 멋져! 내일 체험학습도 즐겁게 다녀와 ♡', at: new Date().toISOString(), example: true },
      { id: 'pr-ex2', childId: 'minjun', from: '아빠', text: '수행평가 계획을 직접 세운 거 멋지다. 보고서도 차근차근 해 보자!', at: new Date().toISOString(), example: true }
    ];
    return {
      version: 1,
      mode: 'parent',
      fontLevel: 0,
      activeChild: 'all',
      studentChildId: 'haeun',
      pfChild: 'all',
      pfPointsChild: 'haeun',
      allergyChild: 'haeun',
      boardStatus: 'all',
      boardChild: 'all',
      boardAssignee: 'all',
      docType: 'absence',
      children: children,
      tasks: tasks,
      events: ev,
      assessments: assessments,
      readings: readings,
      points: points,
      praises: praises,
      habitLog: {}
    };
  }

  function loadState() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { s = null; }
    if (!s || !Array.isArray(s.children)) return defaultState();
    return migrate(s);
  }
  function migrate(s) {
    var d = defaultState();
    var out = {};
    Object.keys(d).forEach(function (k) { out[k] = s[k] !== undefined ? s[k] : d[k]; });
    ['children', 'tasks', 'events', 'assessments', 'readings', 'points', 'praises'].forEach(function (k) { if (!Array.isArray(out[k])) out[k] = d[k]; });
    out.habitLog = (out.habitLog && typeof out.habitLog === 'object') ? out.habitLog : {};
    out.children = out.children.map(function (c) {
      c.allergies = Array.isArray(c.allergies) ? c.allergies : [];
      c.color = c.color || 'lavender';
      c.example = !!c.example;
      return c;
    });
    out.tasks = out.tasks.map(function (t) {
      t.assignees = Array.isArray(t.assignees) ? t.assignees : [];
      t.supplies = Array.isArray(t.supplies) ? t.supplies : [];
      t.docs = Array.isArray(t.docs) ? t.docs : [];
      t.subDone = t.subDone || {};
      t.subRewarded = t.subRewarded || {};
      return t;
    });
    if (out.mode !== 'student') out.mode = 'parent';
    if (out.fontLevel !== 1 && out.fontLevel !== 2) out.fontLevel = 0;
    if (out.activeChild !== 'all' && !out.children.some(function (c) { return c.id === out.activeChild; })) out.activeChild = 'all';
    if (!out.children.some(function (c) { return c.id === out.studentChildId; })) out.studentChildId = out.children[0] ? out.children[0].id : null;
    if (!out.children.some(function (c) { return c.id === out.pfPointsChild; })) out.pfPointsChild = out.children[0] ? out.children[0].id : null;
    if (!out.children.some(function (c) { return c.id === out.allergyChild; })) out.allergyChild = out.children[0] ? out.children[0].id : null;
    if (['absence', 'trip', 'med', 'msg'].indexOf(out.docType) < 0) out.docType = 'absence';
    return out;
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간 부족 등은 조용히 무시 */ }
  }
  function getChild(id) {
    for (var i = 0; i < S.children.length; i++) if (S.children[i].id === id) return S.children[i];
    return null;
  }
  function childName(id) { var c = getChild(id); return c ? c.name : '자녀'; }
  function childOptions(sel) {
    return S.children.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + ' · ' + esc(c.grade) + (c.school ? ' · ' + esc(c.school) : '') + '</option>';
    }).join('');
  }
  function childChip(c) {
    if (!c) return '';
    return '<span class="child-chip c-' + c.color + '">' + esc(c.name) + ' · ' + esc(c.grade) + '</span>';
  }

  /* ============================================================
     글씨 크기 · 모드
     ============================================================ */
  function applyFont(level) {
    document.documentElement.setAttribute('data-fs', String(level));
    var btns = document.querySelectorAll('.fs-btn');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', String(+btns[i].dataset.size === level));
  }
  function applyMode(mode) {
    S.mode = mode === 'student' ? 'student' : 'parent';
    document.body.setAttribute('data-mode', S.mode);
    var bp = document.getElementById('modeBtnParent'), bs = document.getElementById('modeBtnStudent');
    if (bp) bp.setAttribute('aria-pressed', String(S.mode === 'parent'));
    if (bs) bs.setAttribute('aria-pressed', String(S.mode === 'student'));
  }
  function setMode(mode) {
    if (S.mode === mode) return;
    applyMode(mode);
    save();
    renderDashboard();
    updateTabBadges();
    showToast(mode === 'student' ? '학생 모드로 바꿨어요. 큰 체크박스로 직접 챙겨 봐요! 🌟' : '학부모 모드로 바꿨어요.');
  }

  /* ============================================================
     탭 전환
     ============================================================ */
  function renderTabs() {
    var el = document.getElementById('tabbar');
    el.innerHTML = TABS.map(function (t) {
      var on = t.id === currentTab;
      return '<button type="button" role="tab" class="tab-btn' + (on ? ' active' : '') + '" data-tab="' + t.id + '" aria-selected="' + on + '">' +
        '<span class="tb-ic">' + ic(t.icon) + '</span><span class="tb-tx">' + esc(t.label) + '</span>' +
        '<span class="tb-badge" data-badge="' + t.id + '" hidden></span></button>';
    }).join('');
  }
  function switchTab(id) {
    if (!TABS.some(function (t) { return t.id === id; })) return;
    currentTab = id;
    var btns = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].dataset.tab === id;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-selected', String(on));
    }
    var panels = document.querySelectorAll('.tab-panel');
    for (var j = 0; j < panels.length; j++) panels[j].classList.toggle('active', panels[j].dataset.panel === id);
    try {
      var bar = document.getElementById('tabbar');
      var y = bar.getBoundingClientRect().top + window.scrollY - 70;
      if (window.scrollY > y) window.scrollTo(0, Math.max(0, y));
    } catch (e) {}
  }
  function updateTabBadges() {
    var badges = document.querySelectorAll('.tb-badge');
    var pending = S.tasks.filter(function (t) { return !t.done; }).length;
    var warn = getConflicts().length + getMissingPickups().length + getPickupClashes().length;
    for (var i = 0; i < badges.length; i++) {
      var k = badges[i].dataset.badge, v = 0;
      if (k === 'board') v = pending;
      if (k === 'timetable') v = warn;
      badges[i].hidden = v <= 0;
      badges[i].textContent = v > 99 ? '99+' : String(v);
      badges[i].classList.toggle('gold', k === 'timetable');
    }
  }

  /* ============================================================
     히어로 자녀 전환 · 예시 배너
     ============================================================ */
  function renderChildSwitch() {
    var el = document.getElementById('childSwitch');
    if (!el) return;
    var html = '<button type="button" class="child-pill' + (S.activeChild === 'all' ? ' active' : '') + '" data-act="child-pill" data-v="all">👨‍👩‍👧‍👦 전체</button>';
    html += S.children.map(function (c) {
      return '<button type="button" class="child-pill' + (S.activeChild === c.id ? ' active' : '') + '" data-act="child-pill" data-v="' + c.id + '">' +
        '<span class="dot c-' + c.color + '"></span>' + esc(c.name) + (c.example ? ' <span class="ex">예시</span>' : '') + '</button>';
    }).join('');
    el.innerHTML = html;
  }
  function renderExampleBanner() {
    var hasExample = S.children.some(function (c) { return c.example; }) || S.tasks.some(function (t) { return t.example; });
    var el = document.getElementById('exampleBanner');
    if (el) el.hidden = !hasExample;
  }

  /* ============================================================
     대시보드
     ============================================================ */
  function tasksOfChild(cid, includeDone) {
    return S.tasks.filter(function (t) { return t.childId === cid && (includeDone || !t.done); });
  }
  function sortTasksByDue(list) {
    return list.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      var ad = a.due || '9999-12-31', bd = b.due || '9999-12-31';
      if (ad !== bd) return ad < bd ? -1 : 1;
      return String(a.title).localeCompare(String(b.title), 'ko');
    });
  }
  function childPoints(cid) {
    return S.points.filter(function (p) { return p.childId === cid; }).reduce(function (a, p) { return a + (+p.points || 0); }, 0);
  }
  function pointsToday(cid) {
    var t = todayStr();
    return S.points.filter(function (p) { return p.childId === cid && String(p.at || '').slice(0, 10) === t; }).reduce(function (a, p) { return a + (+p.points || 0); }, 0);
  }
  function habitDone(childId, hid) { return !!S.habitLog[todayStr() + '|' + childId + '|' + hid]; }

  function renderDashboard() {
    var lbl = document.getElementById('dashDateLabel');
    if (lbl) lbl.textContent = fmtKr(todayStr()) + ' · ' + (S.mode === 'parent' ? '학부모 모드' : '학생 모드');
    var pe = document.getElementById('dashParent'), se = document.getElementById('dashStudent');
    if (!pe || !se) return;
    if (S.mode === 'parent') {
      pe.hidden = false; se.hidden = true;
      pe.innerHTML = parentDashHTML();
    } else {
      pe.hidden = true; se.hidden = false;
      se.innerHTML = studentDashHTML();
    }
  }

  function parentDashHTML() {
    if (!S.children.length) {
      return '<div class="empty"><div class="empty-ic">' + ic('parent') + '</div><b>자녀를 먼저 등록해 주세요.</b><p>[자녀 관리]에서 아이 이름과 학년을 추가하면 브리핑이 시작됩니다.</p><button type="button" class="btn primary" data-act="open-children">👧 자녀 추가하기</button></div>';
    }
    var today = todayStr();
    var pending = S.tasks.filter(function (t) { return !t.done; });
    var overdue = pending.filter(function (t) { return t.due && diffDays(t.due) < 0; });
    var dueToday = pending.filter(function (t) { return t.due === today; });
    var soon = pending.filter(function (t) { var n = t.due ? diffDays(t.due) : null; return n !== null && n >= 0 && n <= 3; });
    var replyPending = pending.filter(function (t) { return t.category === '제출·회신' || (t.docs && t.docs.length && t.category !== '학습'); });
    var conflicts = getConflicts();
    var missing = getMissingPickups();
    var clashes = getPickupClashes();
    var activeChild = S.activeChild;

    var kpis = '<div class="kpi-grid">' +
      '<div class="kpi k-lav"><div class="kpi-num">' + (dueToday.length + overdue.length) + '</div><div class="kpi-label">오늘 마감</div><div class="kpi-sub">지난 마감 ' + overdue.length + '건 포함</div></div>' +
      '<div class="kpi k-gold"><div class="kpi-num">' + soon.length + '</div><div class="kpi-label">3일 내 마감</div><div class="kpi-sub">D-3 이내 미완료</div></div>' +
      '<div class="kpi k-sky"><div class="kpi-num">' + replyPending.length + '</div><div class="kpi-label">미완료 회신·제출</div><div class="kpi-sub">서류·신청·결제</div></div>' +
      '<div class="kpi k-mint"><div class="kpi-num">' + (conflicts.length + missing.length + clashes.length) + '</div><div class="kpi-label">충돌·픽업 경고</div><div class="kpi-sub">겹침 ' + conflicts.length + ' · 빈칸 ' + missing.length + ' · 픽업겹침 ' + clashes.length + '</div></div>' +
      '</div>';

    var list = pending.filter(function (t) { return activeChild === 'all' || t.childId === activeChild; });
    var upcoming = list.slice().sort(function (a, b) {
      var ad = a.due || '9999-12-31', bd = b.due || '9999-12-31';
      if (ad !== bd) return ad < bd ? -1 : 1;
      return 0;
    }).slice(0, 6);

    var briefRows = upcoming.map(function (t) {
      var c = getChild(t.childId);
      var dd = ddayInfo(t.due);
      var asg = t.assignees && t.assignees.length ? '담당 ' + t.assignees.join('·') : '담당 미정';
      return '<div class="brief-row">' +
        '<div class="brief-date"><span class="dday ' + dd.cls + '">' + dd.label + '</span><small>' + (t.due ? fmtKr(t.due) : '날짜 없음') + (t.dueTime ? ' ' + esc(t.dueTime) : '') + '</small></div>' +
        '<div class="brief-main"><div class="brief-title">' + esc(t.title) + '</div>' +
        '<div class="brief-meta"><span class="mini-chip">' + esc(c ? c.name : '') + ' · ' + esc(c ? c.grade : '') + '</span><span class="mini-chip">' + esc(t.category) + '</span><span class="mini-chip">' + esc(asg) + '</span>' + ((t.supplies && t.supplies.length) ? '<span class="mini-chip">준비물 ' + t.supplies.length + '</span>' : '') + '</div></div>' +
        '<button type="button" class="btn small ghost" data-act="task-toggle" data-id="' + t.id + '">완료</button>' +
        '</div>';
    }).join('');

    var briefHero = '<div class="brief-hero">' +
      '<div class="bh-head"><h3>⏰ 마감 레이더 · 오늘의 가족 브리핑</h3><span>' + esc(fmtKr(today)) + ' · ' + (activeChild === 'all' ? '전체 자녀' : esc(childName(activeChild))) + ' 기준</span></div>' +
      '<div class="brief-list">' + (briefRows || '<div class="brief-empty">🎉 오늘 마감할 일이 없어요. 여유로운 하루를 보내세요!</div>') + '</div>' +
      '<div class="row-actions"><button type="button" class="btn small ghost" data-tab="board">할 일 보드 전체 보기 →</button><button type="button" class="btn small ghost" data-tab="parser">✨ 새 공지 정리하기</button></div>' +
      '</div>';

    /* 다자녀별 현황 */
    var childRows = S.children.map(function (c) {
      var all = tasksOfChild(c.id, true);
      var done = all.filter(function (t) { return t.done; }).length;
      var pct = all.length ? Math.round(done / all.length * 100) : 0;
      var cats = CATS.map(function (k) { var n = all.filter(function (t) { return t.category === k && !t.done; }).length; return n ? k + ' ' + n : ''; }).filter(Boolean).join(' · ');
      var sub = all.length ? '진행률 ' + done + '/' + all.length + (cats ? ' · 남음: ' + cats : ' · 모두 완료!') : '등록된 할 일이 없어요';
      return '<div class="cp-row"><div class="cp-head"><span>' + childChip(c) + (c.example ? ' <span class="badge example">예시 데이터</span>' : '') + '</span><span>' + pct + '%</span></div>' +
        '<div class="cp-bar"><div class="cp-fill c-' + c.color + '" style="width:' + pct + '%"></div></div><div class="cp-meta">' + esc(sub) + '</div></div>';
    }).join('');

    /* 담당자 요약 */
    var asgCounts = ASSIGNEES.map(function (a) {
      var n = pending.filter(function (t) { return (t.assignees || []).indexOf(a) >= 0; }).length;
      return { a: a, n: n };
    });
    var maxAsg = Math.max.apply(null, asgCounts.map(function (x) { return x.n; }).concat([1]));
    var asgRows = asgCounts.map(function (x) {
      return '<div class="as-row"><span class="as-avatar">' + x.a.slice(0, 2) + '</span><div class="as-bar"><div class="as-fill" style="width:' + Math.round(x.n / maxAsg * 100) + '%"></div></div><span class="as-num">' + x.n + '건</span></div>';
    }).join('');

    /* 미완료 회신·제출 */
    var replyRows = replyPending.map(function (t) {
      var dd = ddayInfo(t.due);
      var bits = [];
      if (t.docs && t.docs.length) bits.push('📄 ' + esc(t.docs.join(', ')));
      if (t.amount) bits.push('💳 ' + esc(t.amount));
      if (t.note) bits.push(esc(t.note));
      return '<div class="dd-row"><span class="dday ' + dd.cls + '">' + dd.label + '</span><div class="mine"><div class="brief-title">' + esc(t.title) + '</div><div class="brief-meta">' + childChip(getChild(t.childId)) + '<span>' + (bits.join(' · ') || '제출·회신 확인') + '</span></div></div>' +
        '<button type="button" class="btn small ghost" data-act="task-toggle" data-id="' + t.id + '">완료</button></div>';
    }).join('');

    /* 알레르기 요약 */
    var allergyRows = S.children.map(function (c) {
      var chips = c.allergies.length ? c.allergies.map(function (a) { return '<span class="al-chip">' + esc(a) + '</span>'; }).join('') : '<span class="al-chip safe">등록 없음</span>';
      return '<div class="dd-row"><div class="mine"><div class="brief-title">' + childChip(c) + '</div><div class="chip-wrap" style="margin-top:4px">' + chips + '</div></div></div>';
    }).join('');

    /* 충돌 요약 */
    var conflictSummary = '';
    if (conflicts.length || missing.length || clashes.length) {
      var cfBits = conflicts.slice(0, 2).map(function (x) { return DAY_FULL[x.day] + ' · ' + childName(x.a.childId) + ' ' + esc(x.a.title) + '↔' + esc(x.b.title) + ' ' + x.overlap + '분 겹침'; });
      var msBits = missing.slice(0, 2).map(function (e) { return DAY_FULL[e.day] + ' · ' + esc(e.title) + ' 픽업 미정'; });
      var clBits = clashes.slice(0, 2).map(function (x) { return DAY_FULL[x.day] + ' · ' + esc(x.a.pickup) + ' 픽업 겹침'; });
      conflictSummary = '<div class="card"><div class="card-head"><h3>' + ic('warn') + ' 이번 주 시간표 경고</h3><button type="button" class="btn small ghost" data-tab="timetable">시간표 보기 →</button></div>' +
        '<ul class="limit-list">' + cfBits.concat(msBits, clBits).map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul></div>';
    }

    return kpis + briefHero +
      '<div class="grid-2">' +
      '<div class="card"><div class="card-head"><h3>' + ic('family') + ' 다자녀별 할 일 현황</h3><button type="button" class="btn small ghost" data-act="open-children">자녀 관리</button></div>' + (childRows || '<div class="empty">등록된 자녀가 없어요.</div>') + '</div>' +
      '<div class="card"><div class="card-head"><h3>' + ic('parent') + ' 가족 담당자 배정 요약</h3><span class="badge soft">미완료 ' + pending.length + '건 기준</span></div>' + asgRows +
      '<p class="hint">담당자가 한쪽에 몰리지 않게 나눠 보세요. 담당자는 할 일 카드에서 바꿀 수 있습니다.</p></div>' +
      '</div>' +
      '<div class="grid-2">' +
      '<div class="card"><div class="card-head"><h3>' + ic('doc') + ' 미완료 회신·제출 서류</h3><span class="badge ' + (replyPending.length ? 'red' : 'mint') + '">' + replyPending.length + '건</span></div>' + (replyRows || '<div class="empty"><b>미완료 회신·제출이 없어요.</b><p>모두 제출 완료! 멋져요 👏</p></div>') + '</div>' +
      '<div class="card"><div class="card-head"><h3>' + ic('lunch') + ' 급식 알레르기 주의</h3><button type="button" class="btn small ghost" data-tab="lunch">급식 검사 →</button></div>' + allergyRows + '<p class="hint">오늘 급식표를 [급식·알레르기] 탭에 붙여넣으면 위험 항목을 자동으로 표시해요.</p></div>' +
      '</div>' + conflictSummary;
  }

  function studentDashHTML() {
    if (!S.children.length) {
      return '<div class="empty"><div class="empty-ic">' + ic('student') + '</div><b>먼저 내 이름을 등록해 주세요.</b><p>학부모 모드의 [자녀 관리]에서 추가할 수 있어요.</p></div>';
    }
    var c = getChild(S.studentChildId) || S.children[0];
    var total = childPoints(c.id);
    var level = Math.floor(total / 50) + 1;
    var pct = Math.round((total % 50) / 50 * 100);
    var childChips = S.children.map(function (ch) {
      return '<button type="button" class="child-pill' + (ch.id === c.id ? ' active' : '') + '" data-act="student-child" data-v="' + ch.id + '"><span class="dot c-' + ch.color + '"></span>' + esc(ch.name) + ' · ' + esc(ch.grade) + '</button>';
    }).join('');

    var pending = sortTasksByDue(S.tasks.filter(function (t) { return t.childId === c.id && !t.done; }));

    /* 가방 준비물 */
    var supplyChips = '';
    pending.forEach(function (t) {
      (t.supplies || []).forEach(function (s, i) {
        var on = !!(t.subDone && t.subDone[i]);
        if (on) return;
        supplyChips += '<button type="button" class="stu-subchip" data-act="sub-toggle" data-id="' + t.id + '" data-i="' + i + '">🎒 ' + esc(s) + '</button>';
      });
    });
    var supplySection = '<div class="stu-sec"><h3>' + ic('family') + ' 오늘의 가방 챙기기 <small class="badge soft">' + esc(c.name) + '</small></h3>' +
      (supplyChips ? '<div class="stu-subchips">' + supplyChips + '</div>' : '<div class="brief-empty" style="background:rgba(209,250,229,.6);color:#065f46;font-weight:800;font-size:.88rem">🎒 오늘 챙길 준비물이 없어요. 멋져요!</div>') +
      '<p class="hint">준비물을 눌러 챙기면 +2 성장 포인트! (준비물마다 한 번)</p></div>';

    /* 숙제·수행평가 */
    var taskRows = pending.map(function (t) {
      var dd = ddayInfo(t.due);
      var pts = t.category === '학습' ? 10 : 5;
      return '<div class="stu-task">' +
        '<button type="button" class="stu-check" data-act="task-toggle" data-id="' + t.id + '" aria-label="' + esc(t.title) + ' 완료">✓</button>' +
        '<div class="stu-main"><div class="stu-task-title">' + esc(t.title) + '</div>' +
        '<div class="stu-task-meta"><span class="dday ' + dd.cls + '">' + dd.label + '</span><span class="cat-badge cat-' + catClass(t.category) + '">' + esc(t.category) + '</span>' + (t.due ? '<span style="font-size:.72rem;font-weight:800;color:var(--ink3)">' + (t.due ? fmtKr(t.due) : '') + (t.dueTime ? ' ' + esc(t.dueTime) : '') + '</span>' : '') +
        '<span class="badge gold">완료하면 +' + pts + '점</span></div>' +
        (t.supplies && t.supplies.length ? '<div class="stu-subchips">' + t.supplies.map(function (s, i) { var on = !!(t.subDone && t.subDone[i]); return '<button type="button" class="stu-subchip' + (on ? ' on' : '') + '" data-act="sub-toggle" data-id="' + t.id + '" data-i="' + i + '">' + (on ? '✓ ' : '🎒 ') + esc(s) + '</button>'; }).join('') + '</div>' : '') +
        '</div></div>';
    }).join('');
    var taskSection = '<div class="stu-sec"><h3>' + ic('check') + ' 오늘 할 일 <small class="badge soft">' + pending.length + '개 남음</small></h3>' +
      (taskRows ? taskRows : '<div class="brief-empty" style="background:rgba(209,250,229,.6);color:#065f46;font-weight:800;font-size:.9rem">🌟 오늘 할 일을 모두 끝냈어요! 정말 대단해요!</div>') +
      '<p class="hint">이제 [학부모 모드]로 바꾸면 학부모님도 완료된 것을 볼 수 있어요.</p></div>';

    /* 습관 */
    var habitBtns = HABITS.map(function (h) {
      var on = habitDone(c.id, h.id);
      return '<button type="button" class="habit-btn' + (on ? ' done' : '') + '" data-act="habit" data-child="' + c.id + '" data-h="' + h.id + '">' + ic(h.icon) + '<span>' + esc(h.label) + '</span><small>' + (on ? '오늘 완료 ✓' : '+' + h.pts + '점') + '</small></button>';
    }).join('');
    var habitSection = '<div class="stu-sec"><h3>' + ic('sparkle') + ' 오늘의 습관 스티커 <small class="badge soft">하루 1번</small></h3><div class="habit-row">' + habitBtns + '</div></div>';

    /* 응원 */
    var praises = S.praises.filter(function (p) { return p.childId === c.id; }).slice(0, 3);
    var praiseSection = '<div class="stu-sec"><h3>' + ic('heart') + ' 엄마·아빠의 응원 한마디</h3>' +
      (praises.length ? '<div class="praise-list">' + praises.map(function (p) { return '<div class="praise-card"><div class="praise-txt">' + esc(p.text) + '</div><div class="praise-from">— ' + esc(p.from || '가족') + ' · ' + esc(fmtStamp(p.at)) + '</div></div>'; }).join('') + '</div>' : '<div class="brief-empty" style="background:rgba(253,242,248,.7);color:#9d174d;font-weight:800;font-size:.86rem">아직 응원 한마디가 없어요. 학부모 모드에서 보내 보세요!</div>') + '</div>';

    /* 스티커 */
    var myPts = S.points.filter(function (p) { return p.childId === c.id; }).slice(0, 12);
    var wall = myPts.length ? myPts.map(function (p) { return '<div class="sticker-item">' + ic('star') + '<b>+' + p.points + '</b><span>' + esc(String(p.reason || '').slice(0, 8)) + '</span></div>'; }).join('') : '<div class="sticker-empty">아직 받은 스티커가 없어요. 할 일을 완료하면 스티커가 쌓여요!</div>';
    var stickerSection = '<div class="stu-sec"><h3>' + ic('star') + ' 내 스티커 보물함 <small class="badge gold">오늘 +' + pointsToday(c.id) + '점</small></h3><div class="sticker-wall">' + wall + '</div></div>';

    return '<div class="student-hero">' +
      '<div class="sh-top"><div><p class="sh-greet">' + esc(c.name) + '아, 오늘 가방 챙길 것부터 볼까? 🌟</p>' +
      '<p class="sh-sub">' + esc(fmtKr(todayStr())) + ' · ' + esc(c.grade) + (c.school ? ' · ' + esc(c.school) : '') + '</p></div>' +
      '<div class="sh-points"><b>' + total + '</b><span>성장 포인트</span></div></div>' +
      '<div class="level-bar"><div class="level-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="level-txt">Lv.' + level + ' · 다음 레벨까지 ' + (50 - (total % 50)) + '점</div>' +
      '<div class="child-switch" style="margin-top:10px">' + childChips + '</div>' +
      '</div>' +
      supplySection + taskSection +
      '<div class="grid-2">' + habitSection + praiseSection + '</div>' + stickerSection;
  }

  /* ============================================================
     AI 공지 스마트 판독기 (규칙 기반 · 오프라인)
     ============================================================ */
  function extractDates(text) {
    var now = new Date();
    var base = todayStr();
    var out = [];
    var m;
    var re1 = /(?:(\d{4})\s*년\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    while ((m = re1.exec(text))) {
      var y = m[1] ? +m[1] : now.getFullYear();
      var mo = +m[2], da = +m[3];
      if (!m[1]) {
        var cand = new Date(y, mo - 1, da);
        if ((parseYmd(base) - cand) > 45 * 86400000) y += 1;
      }
      out.push({ idx: m.index, len: m[0].length, date: y + '-' + pad2(mo) + '-' + pad2(da) });
    }
    var re2 = /(20\d{2})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/g;
    while ((m = re2.exec(text))) {
      var idx2 = m.index;
      if (out.some(function (o) { return idx2 >= o.idx && idx2 < o.idx + o.len; })) continue;
      out.push({ idx: idx2, len: m[0].length, date: m[1] + '-' + pad2(+m[2]) + '-' + pad2(+m[3]) });
    }
    var re3 = /(^|[^\d])(\d{1,2})\/(\d{1,2})(?!\d)/g;
    while ((m = re3.exec(text))) {
      var idx3 = m.index + m[1].length;
      if (out.some(function (o) { return idx3 >= o.idx - 1 && idx3 <= o.idx + o.len; })) continue;
      var y3 = now.getFullYear(), mo3 = +m[2], da3 = +m[3];
      if (mo3 < 1 || mo3 > 12 || da3 < 1 || da3 > 31) continue;
      var cand3 = new Date(y3, mo3 - 1, da3);
      if ((parseYmd(base) - cand3) > 45 * 86400000) y3 += 1;
      out.push({ idx: idx3, len: m[2].length + 1 + m[3].length, date: y3 + '-' + pad2(mo3) + '-' + pad2(da3) });
    }
    var rel = { '오늘': 0, '내일': 1, '모레': 2, '글피': 3 };
    Object.keys(rel).forEach(function (w) {
      var re = new RegExp(w, 'g'), mm;
      while ((mm = re.exec(text))) out.push({ idx: mm.index, len: w.length, date: addDays(base, rel[w]) });
    });
    return out;
  }

  function pickDeadline(text) {
    var base = todayStr();
    var cands = extractDates(text);
    if (!cands.length) {
      var wd = { '월': 0, '화': 1, '수': 2, '목': 3, '금': 4, '토': 5, '일': 6 };
      var re = /(이번\s*주\s*|다음\s*주\s*)?(월|화|수|목|금|토|일)요일/g, m;
      var todayDow = (new Date().getDay() + 6) % 7;
      while ((m = re.exec(text))) {
        var target = wd[m[2]];
        var delta = (target - todayDow + 7) % 7;
        if (m[1] && m[1].indexOf('다음') >= 0) delta += 7;
        cands.push({ idx: m.index, len: m[0].length, date: addDays(base, delta) });
      }
    }
    if (!cands.length) return { due: '', dueTime: '' };
    cands.forEach(function (c) {
      var before = text.slice(Math.max(0, c.idx - 22), c.idx);
      var after = text.slice(c.idx + c.len, c.idx + c.len + 18);
      var sc = 0;
      if (/까지|마감|마쳐|마치|마감일|제출|신청|회신|접수|제출처|납부|동의/.test(after)) sc += 8;
      if (/까지\s*$|마감/.test(before)) sc += 4;
      if (/부터/.test(after)) sc -= 4;
      if (/주간|동안|진행|개최|수업|운영|체험\s*당일|당일|다녀/.test(after)) sc -= 4;
      if (/시작|행사일|출발/.test(after)) sc -= 2;
      if (/기간/.test(before)) sc += 1;
      c.score = sc;
    });
    var future = cands.filter(function (c) { return diffDays(c.date) >= 0; });
    var pool = future.length ? future : cands;
    pool.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
    });
    var best = pool[0];
    var dueTime = '';
    var occ = extractDates(text).filter(function (c) { return c.date === best.date; });
    for (var i = 0; i < occ.length; i++) {
      var seg = text.slice(occ[i].idx, occ[i].idx + occ[i].len + 34);
      var tm = seg.match(/(\d{1,2})\s*:\s*(\d{2})/);
      if (tm) { dueTime = pad2(+tm[1]) + ':' + tm[2]; break; }
      var tm2 = seg.match(/오후\s*(\d{1,2})\s*시/);
      if (tm2) { dueTime = pad2(((+tm2[1]) % 12) + 12) + ':00'; break; }
    }
    if (!dueTime) {
      var tm3 = text.match(/(\d{1,2}):(\d{2})\s*(?:마감|까지)/);
      if (tm3) dueTime = pad2(+tm3[1]) + ':' + tm3[2];
    }
    return { due: best.date, dueTime: dueTime };
  }

  function extractSupplies(text) {
    var items = [];
    function add(s) {
      s = String(s || '').replace(/^[\s\-•*·▶✔]+/, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/[\s.。]+$/, '').replace(/^(및|그리고|또는)\s*/, '').trim();
      if (!s || s.length > 22) return;
      if (/^(매일|별도|없음|준비|준비물)$/.test(s)) return;
      if (items.indexOf(s) < 0) items.push(s);
    }
    var lines = text.split(/\n+/);
    lines.forEach(function (line) {
      var m = line.match(/준비물\s*[:：]\s*(.+)$/);
      if (m) m[1].split(/[,、·\/]|및\s*/).forEach(add);
    });
    if (!items.length) {
      var m2 = text.match(/([가-힣A-Za-z0-9·,\s]{2,40}?)\s*(?:을|를)?\s*(?:꼭\s*)?(?:준비|지참|챙겨|가져)/);
      if (m2) m2[1].split(/[,·]/).forEach(add);
    }
    var dict = ['도시락', '물통', '물병', '우비', '우의', '체육복', '실내화', '실내복', '간편한 복장', '간편복', '멀미약', '색연필', '사인펜', '계산기', '그래프 용지', '필기도구', '단어장', '이어폰', 'USB', '노트북', '태블릿', '가방', '신분증', '현금', '간식', '손수건', '마스크', '모자', '우산', '줄넘기', '악기', '리코더', '단소', '물감', '붓', '도화지', '앞치마', '수건', '침낭', '돗자리', '텀블러', '교재'];
    dict.forEach(function (k) {
      if (text.indexOf(k) >= 0 && !items.some(function (i) { return i.indexOf(k) >= 0; })) add(k);
    });
    return items.slice(0, 10);
  }

  function extractDocs(text) {
    var out = [];
    var re = /([가-힣A-Za-z]{0,8}\s?)(신청서|동의서|보고서|의뢰서|결석계|결석신고서|회신서|확인서|조사표|설문지|설문|서약서|신고서)/g, m;
    while ((m = re.exec(text))) {
      var pre = String(m[1] || '').trim();
      if (/^(및|또는|위한|관련|대한|아래|다음|각|해당|이|그|본|제출|작성|첨부)$/.test(pre)) pre = '';
      var doc = (pre ? pre + ' ' : '') + m[2];
      doc = doc.replace(/\s+/g, ' ').trim();
      if (doc.length > 26) doc = m[2];
      if (out.indexOf(doc) < 0) out.push(doc);
    }
    return out.slice(0, 6);
  }

  function extractAmounts(text) {
    var out = [];
    var re = /(\d{1,3}(?:,\d{3})+|\d{3,})\s*원/g, m;
    while ((m = re.exec(text))) {
      var before = text.slice(Math.max(0, m.index - 30), m.index);
      var label = '금액';
      var lm = before.match(/(참가비|체험비|수강료|교재비|이용료|입장료|급식비|회비|구입비|비용)/g);
      if (lm) label = lm[lm.length - 1];
      else if (/월\s*$/.test(before)) label = '월 이용료';
      var after = text.slice(m.index + m[0].length, m.index + m[0].length + 18);
      var am = after.match(/^\s*\(([^)]+)\)/);
      out.push({ label: label, amount: m[1] + '원', note: am ? am[1] : '' });
    }
    return out.slice(0, 5);
  }

  function classifyCategory(text, supplies, docs, amounts) {
    var hasStudy = /수행평가|시험|과제|숙제|보고서|받아쓰기|암기|단어|탐구|발표\s*자료|오답|연습/.test(text);
    if (hasStudy && !docs.some(function (d) { return /신청서|동의서|설문/.test(d); }) && !amounts.length) return '학습';
    if (docs.length || amounts.length || /제출|회신|신청|동의|설문|접수/.test(text)) return '제출·회신';
    if (supplies.length) return '준비물';
    return '일정';
  }

  function recommendAssignees(text, category, child) {
    var set = {};
    if (category === '학습') set['학생'] = true;
    else if (category === '제출·회신') { set['엄마'] = true; set['아빠'] = true; }
    else if (category === '준비물') { set['학생'] = true; if (!child || child.level === 'elem') set['엄마'] = true; }
    else { set['엄마'] = true; set['아빠'] = true; }
    if (/할머니|할아버지|조부모/.test(text)) set['조부모'] = true;
    if (/등하원|하원|픽업|데리|하교|등교/.test(text) && child && child.level === 'elem') set['조부모'] = true;
    if (/아빠|아버지/.test(text)) set['아빠'] = true;
    if (/엄마|어머니/.test(text)) set['엄마'] = true;
    if (/학생\s*본인|스스로|혼자\s*해/.test(text)) set['학생'] = true;
    var arr = ASSIGNEES.filter(function (a) { return set[a]; });
    if (!arr.length) arr = category === '학습' ? ['학생'] : ['엄마', '아빠'];
    return arr;
  }

  function parseNoticeText(raw) {
    var text = String(raw || '').replace(/\r/g, '').trim();
    if (!text) return null;
    var flat = text.replace(/\n+/g, ' ');
    /* 1) 자녀 판별 */
    var levelHint = /중학교|중등부|중학생|중등/.test(flat) ? 'mid' : (/초등학교|초등부|초등|유치원|어린이집/.test(flat) ? 'elem' : null);
    var gm = flat.match(/([1-6])\s*학년/) || flat.match(/중\s*([1-3])\s*학년/);
    var gradeHint = gm ? +gm[1] : null;
    var childId = null, bestScore = 0;
    S.children.forEach(function (c) {
      var sc = 0;
      if (flat.indexOf(c.name) >= 0) sc += 10;
      if (levelHint && c.level === levelHint) sc += 4;
      if (gradeHint && c.gradeNo === gradeHint) sc += 3;
      if (c.school && flat.indexOf(c.school) >= 0) sc += 6;
      if (sc > bestScore) { bestScore = sc; childId = c.id; }
    });
    if (!childId) childId = (S.activeChild && S.activeChild !== 'all') ? S.activeChild : (S.children[0] ? S.children[0].id : null);
    var child = getChild(childId);

    /* 2) 출처 */
    var sourceType = 'school';
    if (/학원|특강|수강료|교재비|데스크|원비/.test(flat)) sourceType = 'academy';
    if (/돌봄|방과후|늘봄/.test(flat) && sourceType !== 'academy') sourceType = 'care';

    /* 3) 제목 */
    var lines = text.split(/\n+/).map(function (l) { return l.replace(/^[\s\-•*\[\]]+|[\s\-•*\[\]]+$/g, '').trim(); }).filter(Boolean);
    var title = '';
    for (var i = 0; i < lines.length; i++) {
      if (/^\[.*\]$/.test(lines[i])) continue;
      if (/(안내|공지|신청|수행평가|특강|알림장|체험학습|접수)/.test(lines[i]) && lines[i].length <= 50) { title = lines[i]; break; }
    }
    if (!title) {
      for (var j = 0; j < lines.length; j++) { if (!/^\[.*\]$/.test(lines[j])) { title = lines[j]; break; } }
    }
    if (!title) title = flat.slice(0, 30);
    title = title.replace(/^\[[^\]]+\]\s*/, '').slice(0, 60);

    /* 4) 마감일 */
    var dl = pickDeadline(text);

    /* 5) 준비물·서류·금액 */
    var supplies = extractSupplies(text);
    var docs = extractDocs(text);
    var amounts = extractAmounts(text);
    var category = classifyCategory(text, supplies, docs, amounts);
    var assignees = recommendAssignees(text, category, child);

    return {
      childId: childId, sourceType: sourceType, title: title, category: category,
      due: dl.due, dueTime: dl.dueTime, supplies: supplies, docs: docs, amounts: amounts,
      assignees: assignees, rawLen: text.length, rawPreview: text.slice(0, 240) + (text.length > 240 ? ' …' : '')
    };
  }

  function renderParserIdle() {
    var el = document.getElementById('parseResult');
    el.innerHTML = '<div class="empty"><div class="empty-ic">' + ic('sparkle') + '</div><b>아직 정리한 공지가 없어요.</b><p>왼쪽에 공지를 붙여넣거나 샘플 버튼을 눌러 [1초 정리하기]를 눌러 보세요.</p></div>';
    var badge = document.getElementById('parseBadge');
    badge.textContent = '대기'; badge.className = 'badge soft';
  }

  function renderParseResult() {
    var el = document.getElementById('parseResult');
    var badge = document.getElementById('parseBadge');
    if (!parsedDraft) { renderParserIdle(); return; }
    var p = parsedDraft;

    if (parseRegisteredId) {
      var t = null;
      for (var i = 0; i < S.tasks.length; i++) if (S.tasks[i].id === parseRegisteredId) t = S.tasks[i];
      if (!t) { parseRegisteredId = null; renderParseResult(); return; }
      var c0 = getChild(t.childId);
      var dd0 = ddayInfo(t.due);
      badge.textContent = '보드 등록 완료'; badge.className = 'badge mint';
      el.innerHTML = '<div class="pd-done"><span>✅ 등록 완료! <b>' + esc(t.title) + '</b> — ' + esc(c0 ? c0.name : '') + ' · <span class="dday ' + dd0.cls + '">' + dd0.label + '</span></span>' +
        '<span class="mini-actions"><button type="button" class="btn small primary" data-act="pd-view-board">할 일 보드 보기</button><button type="button" class="btn small ghost" data-act="pd-view-brief">오늘의 브리핑 보기</button></span></div>' +
        '<div class="pd-block"><h4>📋 보드에 등록된 내용 <small>오늘의 브리핑·할 일 보드·학생 모드에 즉시 반영</small></h4>' +
        '<div class="chip-wrap"><span class="child-chip c-' + (c0 ? c0.color : 'lavender') + '">' + esc(c0 ? c0.name + ' · ' + c0.grade : '') + '</span><span class="cat-badge cat-' + catClass(t.category) + '">' + esc(t.category) + '</span>' +
        '<span class="dday ' + dd0.cls + '">' + dd0.label + '</span>' + (t.due ? '<span style="font-size:.76rem;font-weight:800;color:var(--ink3)">' + esc(fmtKr(t.due)) + (t.dueTime ? ' ' + esc(t.dueTime) : '') + '</span>' : '') +
        (t.assignees.length ? '<span class="badge soft">담당 ' + esc(t.assignees.join('·')) + '</span>' : '') + '</div>' +
        (t.supplies.length ? '<div class="chip-wrap" style="margin-top:6px">' + t.supplies.map(function (s) { return '<span class="item-chip sky">' + esc(s) + '</span>'; }).join('') + '</div>' : '') +
        (t.docs.length || t.amount ? '<div class="chip-wrap" style="margin-top:6px">' + t.docs.map(function (d) { return '<span class="item-chip">📄 ' + esc(d) + '</span>'; }).join('') + (t.amount ? '<span class="item-chip gold">💳 ' + esc(t.amount) + '</span>' : '') + '</div>' : '') +
        (t.note ? '<p class="hint" style="margin-top:6px">' + esc(t.note) + '</p>' : '') +
        '</div>';
      return;
    }

    badge.textContent = '정리 완료'; badge.className = 'badge mint';
    var c = getChild(p.childId) || S.children[0];
    var dd = ddayInfo(p.due);
    el.innerHTML =
      '<div class="pd-head">' +
      '<div class="pd-field"><label for="pdChild">자녀</label><select id="pdChild">' + childOptions(p.childId) + '</select></div>' +
      '<div class="pd-field"><label for="pdCategory">분류</label><select id="pdCategory">' + CATS.map(function (cat) { return '<option' + (cat === p.category ? ' selected' : '') + '>' + cat + '</option>'; }).join('') + '</select></div>' +
      '<div class="pd-field"><label for="pdDue">마감일</label><input type="date" id="pdDue" value="' + (p.due || '') + '"><span class="dday ' + dd.cls + '" id="pdDday">' + dd.label + (p.due ? ' · ' + fmtKr(p.due, false) : '') + '</span></div>' +
      '</div>' +
      '<label class="field"><span>제목</span><input type="text" id="pdTitle" value="' + esc(p.title) + '" maxlength="70"></label>' +
      '<div class="pd-block"><h4>🛍 준비물 <small>' + p.supplies.length + '개 · 가방 체크리스트로 등록</small></h4><div class="chip-wrap">' +
      (p.supplies.length ? p.supplies.map(function (s, i) { return '<span class="item-chip sky">' + esc(s) + '<button type="button" data-act="rm-supply" data-i="' + i + '" aria-label="' + esc(s) + ' 삭제">✕</button></span>'; }).join('') : '<span class="hint" style="margin:0">추출된 준비물이 없어요. 아래에 직접 추가할 수 있어요.</span>') +
      '<input type="text" class="mini-add" id="pdAddSupply" placeholder="+ 추가 후 Enter" maxlength="20"></div></div>' +
      '<div class="pd-block"><h4>📎 제출·회신 서류 · 결제 금액 <small>' + (p.docs.length + p.amounts.length) + '건</small></h4><div class="chip-wrap">' +
      (p.docs.length ? p.docs.map(function (d, i) { return '<span class="item-chip">📄 ' + esc(d) + '<button type="button" data-act="rm-doc" data-i="' + i + '" aria-label="' + esc(d) + ' 삭제">✕</button></span>'; }).join('') : '') +
      (p.amounts.length ? p.amounts.map(function (a, i) { return '<span class="item-chip gold">💳 ' + esc(a.label) + ' ' + esc(a.amount) + (a.note ? ' <small>(' + esc(a.note) + ')</small>' : '') + '<button type="button" data-act="rm-amount" data-i="' + i + '" aria-label="금액 삭제">✕</button></span>'; }).join('') : '') +
      (!p.docs.length && !p.amounts.length ? '<span class="hint" style="margin:0">추출된 서류·금액이 없어요.</span>' : '') +
      '</div></div>' +
      '<div class="pd-block"><h4>👨‍👩‍👧‍👦 권장 담당자 <small>눌러서 바꿀 수 있어요</small></h4><div class="chip-wrap">' +
      ASSIGNEES.map(function (a) { var on = p.assignees.indexOf(a) >= 0; return '<button type="button" class="assignee-chip' + (on ? ' on' : '') + '" data-act="pd-assignee" data-a="' + a + '" aria-pressed="' + on + '">' + a + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="pd-block"><h4>📝 판독 메모 <small>출처 ' + SOURCE_LABEL[p.sourceType] + ' · 원문 ' + p.rawLen + '자</small></h4><div class="parse-raw">' + esc(p.rawPreview) + '</div></div>' +
      '<div class="pd-actions"><button type="button" class="btn primary big" data-act="pd-register">✅ 가족 보드에 등록</button><span class="hint" style="margin:0">자녀·마감일·담당자를 확인한 뒤 등록하세요.</span></div>';

    var sel = document.getElementById('pdChild');
    if (sel) sel.addEventListener('change', function () { parsedDraft.childId = sel.value; var ch = getChild(sel.value); var t = document.getElementById('pdTitle'); if (ch && t && /자녀|아이/.test(t.value)) t.value = ''; });
    var cat = document.getElementById('pdCategory');
    if (cat) cat.addEventListener('change', function () { parsedDraft.category = cat.value; });
    var due = document.getElementById('pdDue');
    if (due) due.addEventListener('change', function () {
      parsedDraft.due = due.value;
      var d = ddayInfo(due.value), b = document.getElementById('pdDday');
      if (b) { b.className = 'dday ' + d.cls; b.textContent = d.label + (due.value ? ' · ' + fmtKr(due.value, false) : ''); }
    });
    var ti = document.getElementById('pdTitle');
    if (ti) ti.addEventListener('input', function () { parsedDraft.title = ti.value; });
    var sup = document.getElementById('pdAddSupply');
    if (sup) sup.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var v = sup.value.trim();
      if (!v) return;
      if (parsedDraft.supplies.indexOf(v) < 0) parsedDraft.supplies.push(v);
      renderParseResult();
      var ns = document.getElementById('pdAddSupply'); if (ns) ns.focus();
    });
  }

  function runParse() {
    var el = document.getElementById('noticeInput');
    var text = el.value.trim();
    if (!text) { showToast('정리할 공지를 먼저 붙여넣어 주세요.'); return; }
    if (!S.children.length) { showToast('먼저 [자녀 관리]에서 자녀를 등록해 주세요.'); return; }
    parsedDraft = parseNoticeText(text);
    parseRegisteredId = null;
    renderParseResult();
    var card = document.getElementById('parseCard');
    if (card && card.scrollIntoView && window.innerWidth < 900) {
      try { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    }
  }

  function registerParsed() {
    var p = parsedDraft;
    if (!p) return;
    if (!p.title || !p.title.trim()) { showToast('제목을 입력해 주세요.'); p.title = '제목 없는 공지'; }
    var amountText = p.amounts.map(function (a) { return a.label + ' ' + a.amount + (a.note ? ' (' + a.note + ')' : ''); }).join(' / ');
    var noteBits = ['AI 판독기 · ' + (SOURCE_LABEL[p.sourceType] || '학교')];
    if (p.docs.length) noteBits.push('제출: ' + p.docs.join(', '));
    var task = {
      id: uid('t'), childId: p.childId, title: p.title.trim(), category: p.category,
      due: p.due || '', dueTime: p.dueTime || '', assignees: p.assignees.slice(), supplies: p.supplies.slice(),
      docs: p.docs.slice(), amount: amountText, note: noteBits.join(' · '), source: 'AI 판독기', sourceType: p.sourceType,
      example: false, done: false, subDone: {}, subRewarded: {}, createdAt: new Date().toISOString()
    };
    S.tasks.unshift(task);
    parseRegisteredId = task.id;
    save();
    renderParseResult();
    renderAllDynamic();
    showToast('가족 보드에 등록했어요! 오늘의 브리핑·할 일 보드에 반영됐습니다.');
  }

  /* ============================================================
     할 일 보드
     ============================================================ */
  var BOARD_STATUS = [
    { k: 'all', label: '전체' },
    { k: 'urgent', label: '마감 임박' },
    { k: 'supply', label: '준비물' },
    { k: 'reply', label: '제출·회신' },
    { k: 'done', label: '완료' }
  ];
  function boardFiltered() {
    var q = S.tasks.filter(function (t) {
      if (S.boardChild !== 'all' && t.childId !== S.boardChild) return false;
      if (S.boardAssignee !== 'all' && (t.assignees || []).indexOf(S.boardAssignee) < 0) return false;
      var st = S.boardStatus;
      if (st === 'all') return true;
      if (st === 'done') return !!t.done;
      if (st === 'urgent') { if (t.done) return false; var n = t.due ? diffDays(t.due) : null; return n !== null && n <= 3; }
      if (st === 'supply') return (t.supplies && t.supplies.length > 0) || t.category === '준비물';
      if (st === 'reply') return t.category === '제출·회신';
      return true;
    });
    return sortTasksByDue(q);
  }
  function countByStatus(k) {
    return S.tasks.filter(function (t) {
      if (S.boardChild !== 'all' && t.childId !== S.boardChild) return false;
      if (S.boardAssignee !== 'all' && (t.assignees || []).indexOf(S.boardAssignee) < 0) return false;
      if (k === 'all') return true;
      if (k === 'done') return !!t.done;
      if (k === 'urgent') { if (t.done) return false; var n = t.due ? diffDays(t.due) : null; return n !== null && n <= 3; }
      if (k === 'supply') return (t.supplies && t.supplies.length > 0) || t.category === '준비물';
      if (k === 'reply') return t.category === '제출·회신';
      return true;
    }).length;
  }

  function renderBoard() {
    var chips = document.getElementById('statusChips');
    if (chips) {
      chips.innerHTML = BOARD_STATUS.map(function (s) {
        return '<button type="button" class="chip-btn' + (S.boardStatus === s.k ? ' active' : '') + '" data-act="status-filter" data-v="' + s.k + '">' + s.label + '<span class="cnt">' + countByStatus(s.k) + '</span></button>';
      }).join('');
    }
    var cf = document.getElementById('boardChildFilter');
    if (cf) {
      var cur = S.boardChild;
      cf.innerHTML = '<option value="all">자녀 전체</option>' + S.children.map(function (c) { return '<option value="' + c.id + '"' + (c.id === cur ? ' selected' : '') + '>' + esc(c.name) + ' · ' + esc(c.grade) + '</option>'; }).join('');
      cf.value = S.children.some(function (c) { return c.id === cur; }) ? cur : 'all';
      S.boardChild = cf.value;
    }
    var af = document.getElementById('boardAssigneeFilter');
    if (af) af.value = S.boardAssignee;

    var summary = document.getElementById('boardSummary');
    if (summary) {
      var list = boardFiltered();
      var undone = list.filter(function (t) { return !t.done; }).length;
      var urgent = list.filter(function (t) { return !t.done && t.due && diffDays(t.due) <= 3; }).length;
      summary.innerHTML = '<span class="ms-pill">📋 보기 ' + list.length + '건</span><span class="ms-pill">⏳ 미완료 ' + undone + '</span><span class="ms-pill">🔥 마감 임박 ' + urgent + '</span>' +
        (S.mode === 'student' ? '<span class="ms-pill" style="color:#065f46">🌟 학생 모드 — 완료하면 칭찬 포인트 적립</span>' : '<span class="ms-pill">💡 담당자 필터로 가족 몫을 나눠 보세요</span>');
    }

    var el = document.getElementById('taskList');
    if (!el) return;
    var items = boardFiltered();
    if (!items.length) {
      el.innerHTML = '<div class="empty"><div class="empty-ic">' + ic('check') + '</div><b>조건에 맞는 할 일이 없어요.</b><p>필터를 바꾸거나 [＋ 할 일 직접 추가]로 새 할 일을 넣어 보세요.</p></div>';
      return;
    }
    el.innerHTML = items.map(function (t) {
      var c = getChild(t.childId);
      var dd = ddayInfo(t.due);
      var asg = (t.assignees || []).map(function (a) { return '<span class="assignee-chip sm ' + (t.done ? '' : 'on') + '">' + esc(a) + '</span>'; }).join('');
      var subs = (t.supplies || []).map(function (s, i) {
        var on = !!(t.subDone && t.subDone[i]);
        return '<button type="button" class="sub-item' + (on ? ' on' : '') + '" data-act="sub-toggle" data-id="' + t.id + '" data-i="' + i + '">' + (on ? '✓ ' : '') + esc(s) + '</button>';
      }).join('');
      var docBits = [];
      if (t.docs && t.docs.length) docBits.push('📄 ' + esc(t.docs.join(', ')));
      if (t.amount) docBits.push('💳 ' + esc(t.amount));
      return '<article class="task-card' + (t.done ? ' done' : '') + '" data-task="' + t.id + '">' +
        '<button type="button" class="task-check' + (t.done ? ' on' : '') + '" data-act="task-toggle" data-id="' + t.id + '" aria-label="' + esc(t.title) + ' 완료 토글" aria-pressed="' + !!t.done + '">✓</button>' +
        '<div class="task-body">' +
        '<div class="task-top">' + childChip(c) + '<span class="cat-badge cat-' + catClass(t.category) + '">' + esc(t.category) + '</span><span class="dday ' + dd.cls + '">' + dd.label + '</span>' +
        (t.example ? '<span class="badge example">예시</span>' : '') + (t.source === 'AI 판독기' ? '<span class="badge lav">AI 판독</span>' : '') +
        '</div>' +
        '<h4 class="task-title">' + esc(t.title) + '</h4>' +
        '<div class="task-meta">' + (t.due ? '<span>📅 ' + esc(fmtKr(t.due)) + (t.dueTime ? ' ' + esc(t.dueTime) : '') + '</span>' : '<span>📅 날짜 미정</span>') + '<span>담당</span>' + (asg || '<span class="badge red">미정</span>') + '</div>' +
        (subs ? '<div class="sub-list">' + subs + '</div>' : '') +
        (docBits.length ? '<div class="doc-line">' + docBits.join(' <span>·</span> ') + '</div>' : '') +
        (t.note ? '<p class="task-note">' + esc(t.note) + '</p>' : '') +
        '</div>' +
        '<button type="button" class="icon-btn" data-act="task-del" data-id="' + t.id + '" aria-label="' + esc(t.title) + ' 삭제">✕</button>' +
        '</article>';
    }).join('');
  }

  function toggleTask(id, allowReward) {
    var t = null;
    for (var i = 0; i < S.tasks.length; i++) if (S.tasks[i].id === id) t = S.tasks[i];
    if (!t) return;
    t.done = !t.done;
    if (t.done) t.doneAt = new Date().toISOString(); else delete t.doneAt;
    save();
    if (t.done && allowReward !== false && S.mode === 'student') {
      var pts = t.category === '학습' ? 10 : 5;
      awardPoints(t.childId, pts, t.title + ' 완료');
      return;
    }
    if (t.done && S.mode === 'parent') showToast('완료로 표시했어요. 학생 모드에서 완료하면 칭찬 포인트가 쌓여요.');
    renderAllDynamic();
  }

  function toggleSub(taskId, i) {
    var t = null;
    for (var k = 0; k < S.tasks.length; k++) if (S.tasks[k].id === taskId) t = S.tasks[k];
    if (!t) return;
    t.subDone = t.subDone || {}; t.subRewarded = t.subRewarded || {};
    var key = String(i);
    t.subDone[key] = !t.subDone[key];
    save();
    if (t.subDone[key] && S.mode === 'student' && !t.subRewarded[key]) {
      t.subRewarded[key] = true;
      save();
      awardPoints(t.childId, 2, '준비물 ' + ((t.supplies && t.supplies[i]) || '') + ' 챙기기');
      return;
    }
    renderAllDynamic();
  }

  function awardPoints(childId, pts, reason) {
    S.points.unshift({ id: uid('p'), childId: childId, points: pts, reason: reason, at: new Date().toISOString() });
    save();
    renderAllDynamic();
    popSticker(pts, reason);
  }
  function popSticker(pts, reason) {
    var el = document.getElementById('stickerPop');
    if (!el) return;
    el.innerHTML = '<div class="sp-star">' + ic('star') + '</div><div class="sp-txt"><b>+' + pts + ' 성장 포인트!</b><span>' + esc(reason) + '</span></div>';
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(popTimer);
    popTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }
  function doHabit(childId, hid) {
    var key = todayStr() + '|' + childId + '|' + hid;
    if (S.habitLog[key]) { showToast('오늘은 이미 스티커를 받았어요! 내일 또 도전해요 ✨'); return; }
    var h = null;
    for (var i = 0; i < HABITS.length; i++) if (HABITS[i].id === hid) h = HABITS[i];
    if (!h) return;
    S.habitLog[key] = true;
    awardPoints(childId, h.pts, h.label + ' 스티커');
  }

  /* ============================================================
     주간 시간표 · 충돌 감지
     ============================================================ */
  function getConflicts() {
    var res = [];
    for (var d = 0; d < 7; d++) {
      var evs = S.events.filter(function (e) { return e.day === d; }).slice().sort(function (a, b) { return toMin(a.start) - toMin(b.start); });
      for (var i = 0; i < evs.length; i++) {
        for (var j = i + 1; j < evs.length; j++) {
          var a = evs[i], b = evs[j];
          if (a.childId !== b.childId) continue;
          if (toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end)) {
            res.push({ day: d, a: a, b: b, overlap: Math.min(toMin(a.end), toMin(b.end)) - Math.max(toMin(a.start), toMin(b.start)) });
          }
        }
      }
    }
    return res;
  }
  function getMissingPickups() {
    return S.events.filter(function (e) { return !e.pickup; });
  }
  function getPickupClashes() {
    var out = [];
    for (var d = 0; d < 7; d++) {
      var evs = S.events.filter(function (e) { return e.day === d && e.pickup && e.pickup !== '학생'; }).slice().sort(function (a, b) { return toMin(a.start) - toMin(b.start); });
      for (var i = 0; i < evs.length; i++) {
        for (var j = i + 1; j < evs.length; j++) {
          var a = evs[i], b = evs[j];
          if (a.childId === b.childId || a.pickup !== b.pickup) continue;
          if (toMin(a.start) < toMin(b.end) + 20 && toMin(b.start) < toMin(a.end) + 20) out.push({ day: d, a: a, b: b });
        }
      }
    }
    return out;
  }
  function evClass(type) {
    return { '학교': 't-school', '방과후': 't-after', '돌봄': 't-care', '학원': 't-acad', '기타': 't-etc' }[type] || 't-etc';
  }
  function weekDates() {
    var now = new Date();
    var dow = (now.getDay() + 6) % 7;
    var mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow);
    var arr = [];
    for (var i = 0; i < 7; i++) { var d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i); arr.push(d); }
    return arr;
  }
  function renderTimetable() {
    var cbox = document.getElementById('conflictBox');
    var conflicts = getConflicts();
    var missing = getMissingPickups();
    var clashes = getPickupClashes();
    var html = '';
    conflicts.forEach(function (x) {
      html += '<div class="cf-item warn">' + ic('warn') + '<div><b>' + DAY_FULL[x.day] + ' · ' + esc(childName(x.a.childId)) + ':</b> ' + esc(x.a.title) + '(' + x.a.start + '~' + x.a.end + ')와 ' + esc(x.b.title) + '(' + x.b.start + '~' + x.b.end + ')가 <b>' + x.overlap + '분</b> 겹쳐요. 픽업 시간을 조정하거나 한쪽 일정을 옮겨 주세요.</div></div>';
    });
    clashes.forEach(function (x) {
      html += '<div class="cf-item miss">' + ic('warn') + '<div><b>' + DAY_FULL[x.day] + ' · ' + esc(x.a.pickup) + ' 픽업 겹침:</b> ' + esc(childName(x.a.childId)) + ' ' + esc(x.a.title) + '(' + x.a.start + '~' + x.a.end + ')와 ' + esc(childName(x.b.childId)) + ' ' + esc(x.b.title) + '(' + x.b.start + '~' + x.b.end + ')이 비슷한 시간에 끝나요. 다른 담당자와 나눠 보세요.</div></div>';
    });
    missing.forEach(function (e) {
      html += '<div class="cf-item miss">' + ic('warn') + '<div><b>' + DAY_FULL[e.day] + ' · ' + esc(childName(e.childId)) + ':</b> \'' + esc(e.title) + '\'(' + e.start + '~' + e.end + ') 픽업 담당자가 비어 있어요. 카드에서 담당자를 골라 주세요.</div></div>';
    });
    if (!html) html = '<div class="cf-item ok">' + ic('check') + '<div><b>이번 주는 시간 충돌·빈 픽업·픽업 겹침이 없어요.</b> 가족 일정이 깔끔하게 정리됐습니다.</div></div>';
    if (cbox) cbox.innerHTML = html;

    var conflictIds = {};
    conflicts.forEach(function (x) { conflictIds[x.a.id] = true; conflictIds[x.b.id] = true; });
    var dates = weekDates();
    var today = todayStr();
    var grid = document.getElementById('weekGrid');
    if (!grid) return;
    grid.innerHTML = dates.map(function (dt, d) {
      var ds = ymd(dt);
      var evs = S.events.filter(function (e) { return e.day === d; }).slice().sort(function (a, b) { return toMin(a.start) - toMin(b.start); });
      var evHtml = evs.map(function (e) {
        var c = getChild(e.childId);
        var conf = !!conflictIds[e.id];
        var opts = ['엄마', '아빠', '조부모', '학생', ''].map(function (p) {
          var lab = p === '' ? '미정' : (p === '학생' ? '학생(직접)' : p);
          return '<option value="' + p + '"' + ((e.pickup || '') === p ? ' selected' : '') + '>' + lab + '</option>';
        }).join('');
        return '<div class="ev ' + evClass(e.type) + (conf ? ' conflict' : '') + '">' +
          '<button type="button" class="ev-del" data-act="ev-del" data-id="' + e.id + '" aria-label="' + esc(e.title) + ' 일정 삭제">✕</button>' +
          '<div class="ev-time">' + e.start + '–' + e.end + '</div>' +
          '<div class="ev-title">' + esc(e.title) + '</div>' +
          '<div class="ev-meta"><span class="child-chip c-' + (c ? c.color : 'lavender') + '">' + esc(c ? c.name : '') + '</span>' + (conf ? '<span class="ev-warn">⚠ 겹침</span>' : '') + (!e.pickup ? '<span class="ev-warn miss">픽업 미정</span>' : '') + '</div>' +
          '<label class="ev-pickup' + (e.pickup ? '' : ' none') + '">픽업 <select class="ev-pickup-sel" data-ev-pickup="' + e.id + '" aria-label="' + esc(e.title) + ' 픽업 담당자">' + opts + '</select></label>' +
          '</div>';
      }).join('');
      return '<div class="day-col' + (ds === today ? ' today' : '') + '">' +
        '<div class="day-head"><b>' + DAY_FULL[d] + '</b><span class="day-date">' + (dt.getMonth() + 1) + '/' + dt.getDate() + '</span></div>' +
        '<div class="day-evs">' + (evHtml || '<div class="day-empty">일정 없음</div>') + '</div></div>';
    }).join('');
  }

  /* ============================================================
     서류 10초 작성기
     ============================================================ */
  function renderDocTemplates() {
    var el = document.getElementById('docTemplateRow');
    if (!el) return;
    el.innerHTML = (D.docTemplates || []).map(function (t) {
      var on = t.id === S.docType;
      return '<button type="button" role="tab" class="template-card' + (on ? ' active' : '') + '" data-act="doctype" data-v="' + t.id + '" aria-selected="' + on + '">' +
        '<span class="tc-top"><b>' + esc(t.label) + '</b><span class="tc-badge">' + esc(t.badge) + '</span></span><small>' + esc(t.desc) + '</small></button>';
    }).join('');
  }
  function renderDocForm() {
    var el = document.getElementById('docForm');
    if (!el) return;
    var meta = (D.docTemplates || []).filter(function (t) { return t.id === S.docType; })[0] || { label: '서류', badge: '양식' };
    var titleEl = document.getElementById('docFormTitle');
    var badgeEl = document.getElementById('docFormBadge');
    if (titleEl) titleEl.textContent = '입력 — ' + meta.label;
    if (badgeEl) badgeEl.textContent = meta.badge;
    var sel = S.children[0] ? S.children[0].id : '';
    var t = todayStr();
    var html = '';
    if (S.docType === 'absence') {
      html = '<label class="field"><span>자녀</span><select id="dfChild">' + childOptions(sel) + '</select></label>' +
        '<div class="form-grid">' +
        '<label class="field"><span>결석 시작일</span><input type="date" id="dfStart" value="' + t + '"></label>' +
        '<label class="field"><span>결석 일수</span><input type="number" id="dfDays" min="1" max="30" value="1"></label>' +
        '<label class="field span-2"><span>결석 구분</span><select id="dfReasonType"><option>질병</option><option>경조사</option><option>학교 밖 체험(별도 신청서)</option><option>기타</option></select></label>' +
        '<label class="field span-2"><span>상세 사유</span><input type="text" id="dfDetail" placeholder="예: 감기몸살로 인한 발열 (어제부터 38도)" maxlength="90"></label>' +
        '<label class="field"><span>담임 선생님 성함 (선택)</span><input type="text" id="dfTeacher" placeholder="예: 김하늘" maxlength="20"></label>' +
        '<label class="field"><span>보호자 성명 (선택)</span><input type="text" id="dfGuardian" placeholder="예: 홍길동" maxlength="20"></label>' +
        '</div>';
    } else if (S.docType === 'trip') {
      html = '<label class="field"><span>자녀</span><select id="dfChild">' + childOptions(sel) + '</select></label>' +
        '<div class="form-grid">' +
        '<label class="field"><span>체험 시작일</span><input type="date" id="dfStart" value="' + addDays(t, 5) + '"></label>' +
        '<label class="field"><span>체험 종료일</span><input type="date" id="dfEnd" value="' + addDays(t, 5) + '"></label>' +
        '<label class="field span-2"><span>체험 장소</span><input type="text" id="dfPlace" placeholder="예: 경주 국립경주박물관" maxlength="50"></label>' +
        '<label class="field span-2"><span>학습 내용 및 목적</span><input type="text" id="dfPurpose" placeholder="예: 신라 역사 유물 관람 및 보고서 작성" maxlength="90"></label>' +
        '<label class="field"><span>동행자</span><input type="text" id="dfWith" placeholder="예: 보호자(어머니) 동행" maxlength="40"></label>' +
        '<label class="field"><span>교통수단</span><select id="dfTrans"><option>도보</option><option>자가용</option><option>대중교통</option><option>학교 버스</option><option>기타</option></select></label>' +
        '<label class="field"><span>보호자 성명 (선택)</span><input type="text" id="dfGuardian" placeholder="예: 홍길동" maxlength="20"></label>' +
        '</div>';
    } else if (S.docType === 'med') {
      html = '<label class="field"><span>자녀</span><select id="dfChild">' + childOptions(sel) + '</select></label>' +
        '<div class="form-grid">' +
        '<label class="field"><span>투약일</span><input type="date" id="dfDate" value="' + t + '"></label>' +
        '<label class="field"><span>약품명</span><input type="text" id="dfMed" placeholder="예: 해열제 (타이레놀정 160mg)" maxlength="40"></label>' +
        '<label class="field span-2"><span>증상 및 사유</span><input type="text" id="dfSymptom" placeholder="예: 오후부터 발열 38도, 해열제 복용 필요" maxlength="80"></label>' +
        '<label class="field"><span>1회 투약량</span><input type="text" id="dfDose" placeholder="예: 1정" maxlength="20"></label>' +
        '<label class="field"><span>투약 시간·횟수</span><input type="text" id="dfTimes" placeholder="예: 급식 직후 1회" maxlength="30"></label>' +
        '<label class="field span-2"><span>주의사항 (선택)</span><input type="text" id="dfNote" placeholder="예: 알레르기 없음 · 처방약 아님 · 유효기간 내" maxlength="80"></label>' +
        '<label class="field"><span>보호자 성명 (선택)</span><input type="text" id="dfGuardian" placeholder="예: 홍길동" maxlength="20"></label>' +
        '</div>';
    } else {
      html = '<label class="field"><span>자녀</span><select id="dfChild">' + childOptions(sel) + '</select></label>' +
        '<div class="form-grid">' +
        '<label class="field"><span>담임 선생님 성함 (선택)</span><input type="text" id="dfTeacher" placeholder="예: 김하늘" maxlength="20"></label>' +
        '<label class="field"><span>상황</span><select id="dfSituation"><option>상담 요청</option><option>감사 인사</option><option>건의·질문</option><option>기타</option></select></label>' +
        '<label class="field span-2"><span>전하고 싶은 핵심 내용</span><input type="text" id="dfPoint" placeholder="예: 요즘 친구 관계로 기운이 없어 보여 잠깐 이야기 나누고 싶습니다" maxlength="100"></label>' +
        '<label class="field"><span>보호자 성명 (선택)</span><input type="text" id="dfGuardian" placeholder="예: 홍길동" maxlength="20"></label>' +
        '</div>';
    }
    el.innerHTML = html;
  }
  function v(id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; }
  function makeDoc() {
    if (!S.children.length) { showToast('먼저 자녀를 등록해 주세요.'); return; }
    var c = getChild(v('dfChild')) || S.children[0];
    var guardian = v('dfGuardian') || '(보호자 성명)';
    var todayK = fmtKrPlain(todayStr());
    var school = c.school || '(학교명)';
    var out = '';
    if (S.docType === 'absence') {
      var start = v('dfStart') || todayStr();
      var days = Math.max(1, Math.min(30, parseInt(v('dfDays') || '1', 10) || 1));
      var end = addDays(start, days - 1);
      var period = days === 1 ? fmtKrFull(start) + ' (1일간)' : fmtKrFull(start) + ' ~ ' + fmtKrFull(end) + ' (' + days + '일간)';
      var rt = v('dfReasonType') || '질병';
      var detail = v('dfDetail') || '(상세 사유를 입력해 주세요)';
      var teacher = v('dfTeacher');
      out = '결석 신고서\n\n' +
        '학교: ' + school + '\n' +
        '학년·반: ' + c.grade + ' (     반)\n' +
        '학생 성명: ' + c.name + '\n\n' +
        '1. 결석 기간\n   ' + period + '\n\n' +
        '2. 결석 구분\n   ' + rt + '\n\n' +
        '3. 상세 사유\n   ' + detail + '\n\n' +
        '위와 같이 결석하였으므로 결석 신고서를 제출합니다.\n\n' +
        todayK + '\n' +
        '보호자 성명: ' + guardian + '   (서명)\n\n' +
        school + '장 귀하' + (teacher ? '\n\n담임: ' + teacher + ' 선생님' : '');
    } else if (S.docType === 'trip') {
      var s2 = v('dfStart') || todayStr();
      var e2 = v('dfEnd') || s2;
      if (e2 < s2) { var tmp = s2; s2 = e2; e2 = tmp; }
      var n2 = diffDays(e2) - diffDays(s2) + 1;
      out = '교외체험학습 신청서\n\n' +
        '학교: ' + school + '\n' +
        '학년·반: ' + c.grade + ' (     반)\n' +
        '학생 성명: ' + c.name + '\n\n' +
        '1. 체험 기간\n   ' + fmtKrFull(s2) + ' ~ ' + fmtKrFull(e2) + ' (' + n2 + '일간)\n\n' +
        '2. 체험 장소\n   ' + (v('dfPlace') || '(장소를 입력해 주세요)') + '\n\n' +
        '3. 학습 내용 및 목적\n   ' + (v('dfPurpose') || '(학습 내용을 입력해 주세요)') + '\n\n' +
        '4. 동행자\n   ' + (v('dfWith') || '보호자') + '\n\n' +
        '5. 교통수단\n   ' + (v('dfTrans') || '자가용') + '\n\n' +
        '6. 안전 및 생활 지도 계획\n   - 보호자가 동행하여 현장 안전 수칙과 교통 안전을 지도하겠습니다.\n   - 체험 후 학습 내용을 정리하여 학교에 제출하겠습니다.\n\n' +
        '위와 같이 교외체험학습을 신청합니다.\n\n' +
        todayK + '\n' +
        '보호자 성명: ' + guardian + '   (서명)\n\n' +
        school + '장 귀하';
    } else if (S.docType === 'med') {
      var d3 = v('dfDate') || todayStr();
      out = '투약 의뢰서\n\n' +
        '학교: ' + school + '\n' +
        '학년·반: ' + c.grade + ' (     반)\n' +
        '학생 성명: ' + c.name + '\n\n' +
        '1. 투약 일시\n   ' + fmtKrFull(d3) + '\n\n' +
        '2. 증상 및 사유\n   ' + (v('dfSymptom') || '(증상·사유를 입력해 주세요)') + '\n\n' +
        '3. 약품명\n   ' + (v('dfMed') || '(약품명을 입력해 주세요)') + '\n\n' +
        '4. 1회 투약량\n   ' + (v('dfDose') || '(예: 1정)') + '\n\n' +
        '5. 투약 시간·횟수\n   ' + (v('dfTimes') || '(예: 급식 직후 1회)') + '\n\n' +
        '6. 주의사항\n   ' + (v('dfNote') || '특이사항 없음') + '\n\n' +
        '위와 같이 학교 내에서의 투약을 의뢰합니다. 약품은 보호자가 직접 전달하며, 학교의 투약 규정에 따라 보관·투약해 주시기 바랍니다.\n\n' +
        todayK + '\n' +
        '보호자 성명: ' + guardian + '   (서명)\n\n' +
        '보건교사 선생님 · 담임 선생님 귀하';
    } else {
      var teacherName = v('dfTeacher') ? v('dfTeacher') + ' 선생님' : '선생님';
      var sit = v('dfSituation') || '상담 요청';
      var point = v('dfPoint');
      var open = '안녕하세요, ' + teacherName + '. ' + school + ' ' + c.grade + ' ' + c.name + '의 학부모입니다.';
      var body = '';
      var close = '바쁘신 시간에 번거롭게 해 드려 죄송합니다. 늘 아이를 잘 살펴 주셔서 감사드립니다. 좋은 하루 보내세요.\n\n' + guardian + ' 드림';
      if (sit === '상담 요청') {
        body = '요즘 ' + c.name + '의 ' + (point || '학교 생활') + '에 대해 조금 궁금한 점이 있어 연락드렸습니다.\n\n' +
          '혹시 이번 주 중 선생님께서 편하신 시간에 전화나 짧은 면담이 가능하실지 여쭙고 싶습니다. 대면이 어려우시면 통화로도 감사드리겠습니다.';
      } else if (sit === '감사 인사') {
        body = (point || '아이의 학교 생활') + '을 잘 살펴 주셔서 진심으로 감사드립니다.\n\n' +
          '선생님 덕분에 ' + c.name + '가 하루를 즐겁게 보내고 있습니다. 늘 애써 주셔서 감사해요.';
      } else if (sit === '건의·질문') {
        body = '다름이 아니라 ' + (point || '학교 생활') + '에 대해 확인하고 싶은 점이 있어 정중하게 여쭙습니다.\n\n' +
          '혹시 가능하실 때 간단히 안내해 주시면 큰 도움이 되겠습니다. 제가 미처 몰랐던 부분이라면 너른 양해 부탁드립니다.';
      } else {
        body = (point || '전하고 싶은 말씀') + '\n\n' + '항상 아이를 위해 애써 주셔서 감사드립니다.';
      }
      out = open + '\n\n' + body + '\n\n' + close;
    }
    document.getElementById('docOutput').value = out;
    showToast('제출용 문안을 만들었어요. 내용을 확인하고 다듬어 주세요.');
  }

  /* ============================================================
     성장 포트폴리오
     ============================================================ */
  function renderPortfolio() {
    /* 자녀 필터 chips */
    var pf = document.getElementById('pfChildChips');
    if (pf) {
      pf.innerHTML = '<button type="button" class="chip-btn' + (S.pfChild === 'all' ? ' active' : '') + '" data-act="pf-child" data-v="all">전체 자녀</button>' +
        S.children.map(function (c) { return '<button type="button" class="chip-btn' + (S.pfChild === c.id ? ' active' : '') + '" data-act="pf-child" data-v="' + c.id + '">' + esc(c.name) + '</button>'; }).join('');
    }
    var pfc = S.pfChild;

    /* 수행평가 */
    var asSel = document.getElementById('asChild');
    if (asSel) {
      var prev = asSel.value;
      asSel.innerHTML = childOptions(prev);
      if (!S.children.some(function (c) { return c.id === prev; })) asSel.value = S.children[0] ? S.children[0].id : '';
    }
    var asDate = document.getElementById('asDate');
    if (asDate && !asDate.value) asDate.value = addDays(todayStr(), 3);
    var ass = S.assessments.filter(function (a) { return pfc === 'all' || a.childId === pfc; }).slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    });
    var asCount = document.getElementById('assessCount');
    if (asCount) asCount.textContent = ass.length + '건';
    var asList = document.getElementById('assessList');
    if (asList) {
      asList.innerHTML = ass.length ? ass.map(function (a) {
        var c = getChild(a.childId);
        var dd = ddayInfo(a.date);
        return '<div class="ml-row' + (a.done ? ' done' : '') + '">' +
          '<button type="button" class="ml-check' + (a.done ? ' on' : '') + '" data-act="as-toggle" data-id="' + a.id + '" aria-label="' + esc(a.title) + ' 완료">✓</button>' +
          '<div class="ml-main"><div class="ml-title">' + esc(a.subject) + ' · ' + esc(a.title) + '</div>' +
          '<div class="ml-meta"><span class="dday ' + dd.cls + '">' + dd.label + '</span>' + childChip(c) + '<span class="cat-badge cat-' + (a.type === '시험' ? 'reply' : 'study') + '">' + esc(a.type) + '</span><span>' + esc(fmtKr(a.date)) + '</span></div>' +
          (a.note ? '<div class="ml-note">' + esc(a.note) + '</div>' : '') + '</div>' +
          '<div class="ml-actions"><button type="button" class="icon-btn" data-act="as-del" data-id="' + a.id + '" aria-label="' + esc(a.title) + ' 삭제">✕</button></div></div>';
      }).join('') : '<div class="empty"><b>등록된 수행평가·시험이 없어요.</b><p>위에서 과목과 날짜를 넣고 [추가]를 눌러 보세요.</p></div>';
    }

    /* 독서 */
    var rdSel = document.getElementById('rdChild');
    if (rdSel) {
      var prev2 = rdSel.value;
      rdSel.innerHTML = childOptions(prev2);
      if (!S.children.some(function (c) { return c.id === prev2; })) rdSel.value = S.children[0] ? S.children[0].id : '';
    }
    var rdDate = document.getElementById('rdDate');
    if (rdDate && !rdDate.value) rdDate.value = todayStr();
    var rds = S.readings.filter(function (r) { return pfc === 'all' || r.childId === pfc; }).slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    var rdCount = document.getElementById('readingCount');
    if (rdCount) rdCount.textContent = rds.length + '권';
    var rdList = document.getElementById('readingList');
    if (rdList) {
      rdList.innerHTML = rds.length ? rds.map(function (r) {
        var c = getChild(r.childId);
        var stars = '★★★★★'.slice(0, r.stars || 0) + '☆☆☆☆☆'.slice(0, 5 - (r.stars || 0));
        return '<div class="reading-card"><div class="ml-row" style="border:0;background:transparent;padding:0">' +
          '<div class="ml-main"><div class="rc-title">' + esc(r.title) + (r.author ? ' <span style="font-weight:700;font-size:.74rem;color:var(--ink3)">· ' + esc(r.author) + '</span>' : '') + '</div>' +
          '<div class="ml-meta">' + childChip(c) + '<span class="star-str" aria-label="별점 ' + (r.stars || 0) + '점">' + stars + '</span><span>' + esc(fmtKr(r.date, false)) + '</span></div>' +
          (r.oneLine ? '<div class="rc-one">“' + esc(r.oneLine) + '”</div>' : '') + '</div>' +
          '<div class="ml-actions"><button type="button" class="icon-btn" data-act="rd-del" data-id="' + r.id + '" aria-label="' + esc(r.title) + ' 삭제">✕</button></div></div></div>';
      }).join('') : '<div class="empty"><b>아직 독서 기록이 없어요.</b><p>책 제목과 한줄 소감을 남겨 보세요.</p></div>';
    }

    /* 포인트 */
    var pc = getChild(S.pfPointsChild) || S.children[0];
    var pchips = document.getElementById('pointsChildChips');
    if (pchips) {
      pchips.innerHTML = S.children.map(function (c) { return '<button type="button" class="chip-btn' + (pc && pc.id === c.id ? ' active' : '') + '" data-act="pt-child" data-v="' + c.id + '">' + esc(c.name) + '</button>'; }).join('');
    }
    var ps = document.getElementById('pointsSummary');
    var hr = document.getElementById('habitRow');
    var sw = document.getElementById('stickerWall');
    var ph = document.getElementById('pointHistory');
    if (pc && ps) {
      var total = childPoints(pc.id);
      var level = Math.floor(total / 50) + 1;
      var pct = Math.round((total % 50) / 50 * 100);
      ps.innerHTML = '<div class="points-big"><b>' + total + '</b><span>성장 포인트 · Lv.' + level + ' · ' + esc(pc.name) + '</span></div>' +
        '<div class="pbar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="pbar-txt">다음 레벨까지 ' + (50 - (total % 50)) + '점 · 오늘 +' + pointsToday(pc.id) + '점</div>';
      if (hr) hr.innerHTML = HABITS.map(function (h) {
        var on = habitDone(pc.id, h.id);
        return '<button type="button" class="habit-btn' + (on ? ' done' : '') + '" data-act="habit" data-child="' + pc.id + '" data-h="' + h.id + '">' + ic(h.icon) + '<span>' + esc(h.label) + '</span><small>' + (on ? '오늘 완료 ✓' : '+' + h.pts + '점') + '</small></button>';
      }).join('');
      var mine = S.points.filter(function (p) { return p.childId === pc.id; });
      if (sw) sw.innerHTML = mine.length ? mine.slice(0, 16).map(function (p) {
        return '<div class="sticker-item">' + ic('star') + '<b>+' + p.points + '</b><span title="' + esc(p.reason) + '">' + esc(String(p.reason || '').slice(0, 8)) + '</span></div>';
      }).join('') : '<div class="sticker-empty">아직 받은 스티커가 없어요. [학생 모드]에서 할 일을 완료하면 스티커가 쌓여요!</div>';
      if (ph) ph.innerHTML = mine.length ? mine.slice(0, 6).map(function (p) {
        return '<div class="ml-row"><div class="ml-main"><div class="ml-title" style="font-size:.8rem">+' + p.points + '점 · ' + esc(p.reason) + '</div><div class="ml-meta">' + esc(fmtStamp(p.at)) + '</div></div></div>';
      }).join('') : '<div class="hint" style="margin:0">최근 기록이 없어요.</div>';
    } else if (ps) {
      ps.innerHTML = '<div class="empty">자녀를 등록하면 포인트가 표시됩니다.</div>';
      if (hr) hr.innerHTML = '';
      if (sw) sw.innerHTML = '';
      if (ph) ph.innerHTML = '';
    }

    /* 응원 한마디 */
    var prSel = document.getElementById('prChild');
    if (prSel) {
      var prev3 = prSel.value;
      prSel.innerHTML = childOptions(prev3);
      if (!S.children.some(function (c) { return c.id === prev3; })) prSel.value = S.children[0] ? S.children[0].id : '';
    }
    var prs = S.praises.filter(function (p) { return pfc === 'all' || p.childId === pfc; });
    var prList = document.getElementById('praiseList');
    if (prList) {
      prList.innerHTML = prs.length ? prs.map(function (p) {
        var c = getChild(p.childId);
        return '<div class="praise-card"><div class="praise-txt">' + esc(p.text) + '</div>' +
          '<div class="praise-from">— ' + esc(p.from || '가족') + ' · ' + esc(fmtStamp(p.at)) + ' ' + childChip(c) + (p.example ? '<span class="badge example">예시</span>' : '') +
          '<button type="button" class="icon-btn" style="margin-left:auto" data-act="pr-del" data-id="' + p.id + '" aria-label="응원 삭제">✕</button></div></div>';
      }).join('') : '<div class="empty"><b>아직 응원 한마디가 없어요.</b><p>아이에게 짧은 칭찬 한마디를 남겨 보세요. 학생 모드에 나타납니다.</p></div>';
    }
  }

  /* ============================================================
     급식 · 알레르기 · 다국어 안내 카드
     ============================================================ */
  function renderLunch() {
    if (!S.children.length) {
      var g = document.getElementById('allergyGrid'); if (g) g.innerHTML = '<div class="empty">자녀를 먼저 등록해 주세요.</div>';
      var s = document.getElementById('allergySummary'); if (s) s.innerHTML = '';
      var gc = document.getElementById('guideChild'); if (gc) gc.innerHTML = '';
      return;
    }
    if (!getChild(S.allergyChild)) S.allergyChild = S.children[0].id;
    var c = getChild(S.allergyChild);
    var chips = document.getElementById('allergyChildChips');
    if (chips) {
      chips.innerHTML = S.children.map(function (ch) { return '<button type="button" class="chip-btn' + (ch.id === c.id ? ' active' : '') + '" data-act="al-child" data-v="' + ch.id + '">' + esc(ch.name) + '</button>'; }).join('');
    }
    var grid = document.getElementById('allergyGrid');
    if (grid) {
      grid.innerHTML = (D.allergens || []).map(function (a) {
        var on = c.allergies.indexOf(a.name) >= 0;
        return '<button type="button" class="al-chip' + (on ? ' on' : '') + '" data-act="al-toggle" data-name="' + esc(a.name) + '" aria-pressed="' + on + '"><span class="no">' + a.no + '</span>' + esc(a.short) + '</button>';
      }).join('');
    }
    var sum = document.getElementById('allergySummary');
    if (sum) {
      var rows = S.children.map(function (ch) {
        var al = ch.allergies.length ? ch.allergies.map(function (n) { return '<span class="al-chip">' + esc(n) + '</span>'; }).join('') : '<span class="al-chip safe">등록 없음</span>';
        return '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;width:100%">' + childChip(ch) + al + '</div>';
      }).join('');
      sum.innerHTML = rows;
    }
    var tb = document.getElementById('lunchTargetBadge');
    if (tb) tb.textContent = c.name + ' 기준 검사';
    var gcSel = document.getElementById('guideChild');
    if (gcSel) {
      var prev = gcSel.value;
      gcSel.innerHTML = childOptions(prev);
      if (!S.children.some(function (ch) { return ch.id === prev; })) gcSel.value = S.children[0].id;
    }
    if (lastLunchChecked) {
      var lr = document.getElementById('lunchResult');
      if (lr) lr.innerHTML = '<div class="lr-banner info">' + ic('warn') + '<div>알레르기 등록이 바뀌었어요. [위험 항목 검사]를 다시 눌러 주세요.</div></div>';
      lastLunchChecked = false;
    }
  }

  function checkLunch() {
    var lr = document.getElementById('lunchResult');
    if (!lr) return;
    var raw = v('lunchInput');
    if (!raw) { showToast('급식 식단을 먼저 붙여넣어 주세요.'); return; }
    var c = getChild(S.allergyChild) || S.children[0];
    if (!c) return;
    if (!c.allergies.length) {
      lr.innerHTML = '<div class="lr-banner info">' + ic('warn') + '<div>' + esc(c.name) + '의 알레르기가 아직 등록되지 않았어요. 위쪽 19종에서 등록해 주세요.</div></div>';
      return;
    }
    var items = raw.split(/\n|,|·|\/|;/).map(function (s) { return s.replace(/^[\s\-•*]+|[\s.]+$/g, '').trim(); }).filter(Boolean);
    var defs = c.allergies.map(function (n) { return (D.allergens || []).filter(function (a) { return a.name === n; })[0]; }).filter(Boolean);
    var rows = items.map(function (it) {
      var hits = [];
      defs.forEach(function (d) { if (d.keys.some(function (k) { return it.indexOf(k) >= 0; })) hits.push(d.name); });
      return { it: it, hits: hits };
    });
    var risky = rows.filter(function (r) { return r.hits.length; });
    var banner = risky.length
      ? '<div class="lr-banner risk">' + ic('warn') + '<div>' + esc(c.name) + ' — 위험 항목 ' + risky.length + '개 발견! ' + risky.map(function (r) { return esc(r.it) + '(' + esc(r.hits.join('·')) + ')'; }).join(', ') + '</div></div>'
      : '<div class="lr-banner safe">' + ic('check') + '<div>' + esc(c.name) + ' — 등록된 알레르기 항목이 식단에서 발견되지 않았어요.</div></div>';
    var board = '<div class="menu-board">' + rows.map(function (r) {
      return '<span class="menu-item' + (r.hits.length ? ' risk' : '') + '">' + esc(r.it) + (r.hits.length ? '<span class="risk-tag">⚠ ' + esc(r.hits.join('·')) + '</span>' : '') + '</span>';
    }).join('') + '</div>';
    lr.innerHTML = banner + board +
      '<div class="lr-summary">검사 기준: ' + esc(c.name) + ' · ' + defs.map(function (d) { return d.no + '. ' + esc(d.name); }).join(' · ') + '</div>' +
      '<p class="hint">글자 비교 방식의 참고 도구입니다. 실제 급식표의 알레르기 번호 표기와 조리 시설 혼입 가능성은 학교 급식표·영양교사·급식실에 꼭 확인하세요.</p>';
  }

  function translateToken(list, item) {
    for (var i = 0; i < list.length; i++) if (list[i].ko === item || item.indexOf(list[i].ko) >= 0) return list[i];
    return null;
  }
  function buildGuideCards() {
    if (!S.children.length) { showToast('먼저 자녀를 등록해 주세요.'); return; }
    var c = getChild(v('guideChild')) || S.children[0];
    var when = v('guideWhen') || '(일시 미입력)';
    var what = v('guideWhat') || '(내용 미입력)';
    var memo = v('guideMemo') || '-';
    var bringRaw = v('guideBring');
    var brings = bringRaw.split(/[,，、]/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (b) { return { ko: b, tr: translateToken(D.guideBring || [], b) }; });
    var whatTr = translateToken(D.guideWhat || [], what);
    function bringOf(lang) {
      if (!brings.length) return lang === 'ko' ? '-' : '-';
      return brings.map(function (b) { return b.tr ? b.tr[lang] : b.ko; }).join(', ');
    }
    var cards = {
      ko: '📌 ' + c.name + ' 학교 안내 요약\n• 일시: ' + when + '\n• 내용: ' + what + '\n• 준비물: ' + (bringRaw || '-') + '\n• 꼭 확인: ' + memo,
      en: '📌 School notice summary for ' + c.name + '\n• When: ' + when + '\n• What: ' + (whatTr ? whatTr.en : what) + '\n• Bring: ' + bringOf('en') + '\n• Please check: ' + memo + '\n\n(Original: ' + what + ' / ' + (bringRaw || '-') + ')',
      zh: '📌 ' + c.name + ' 学校通知摘要\n• 时间: ' + when + '\n• 内容: ' + (whatTr ? whatTr.zh : what) + '\n• 准备物品: ' + bringOf('zh') + '\n• 请确认: ' + memo + '\n\n(原文: ' + what + ' / ' + (bringRaw || '-') + ')',
      vi: '📌 Tóm tắt thông báo trường của ' + c.name + '\n• Thời gian: ' + when + '\n• Nội dung: ' + (whatTr ? whatTr.vi : what) + '\n• Cần mang: ' + bringOf('vi') + '\n• Lưu ý: ' + memo + '\n\n(Bản gốc: ' + what + ' / ' + (bringRaw || '-') + ')'
    };
    lastGuideCards = cards;
    var langs = [
      { k: 'ko', flag: '🇰🇷', name: '한국어 · 조부모님 큰 글씨' },
      { k: 'en', flag: '🇺🇸', name: 'English' },
      { k: 'zh', flag: '🇨🇳', name: '中文' },
      { k: 'vi', flag: '🇻🇳', name: 'Tiếng Việt' }
    ];
    var el = document.getElementById('guideCards');
    el.innerHTML = langs.map(function (l) {
      return '<div class="guide-lang-card ' + l.k + '"><div class="gl-head"><span><span class="gl-flag">' + l.flag + '</span> ' + esc(l.name) + '</span></div>' +
        '<pre class="gl-text">' + esc(cards[l.k]) + '</pre><button type="button" class="gl-copy" data-act="gl-copy" data-lang="' + l.k + '">복사</button></div>';
    }).join('');
    showToast('4개국어 안내 카드를 만들었어요!');
  }

  /* ============================================================
     벤치마크 · 데이터 관리
     ============================================================ */
  function renderBenchmark() {
    function benchCard(b, kind) {
      var dl = '<dl class="bench-dl">' +
        '<dt>규모</dt><dd>' + esc(b.scale || '-') + '</dd>' +
        '<dt>가격</dt><dd><span class="bench-price">' + esc(b.price || '공개 미확인') + '</span></dd>' +
        '<dt>핵심 기능</dt><dd>' + esc(b.features) + '</dd>' +
        '<dt>강점</dt><dd>' + esc(b.strong) + '</dd>' +
        '<dt>한계</dt><dd>' + esc(b.limit) + '</dd></dl>';
      var src = '<div class="bench-src"><a href="' + esc(b.url) + '" target="_blank" rel="noopener noreferrer">출처 · ' + esc(b.urlLabel || '원문') + ' ↗</a>' +
        (b.url2 ? '<a href="' + esc(b.url2) + '" target="_blank" rel="noopener noreferrer">참고 · 플래텀 ↗</a>' : '') + '</div>';
      return '<article class="bench-card"><div class="bench-head"><h4>' + esc(b.name) + '</h4><span class="bench-tag">' + esc(b.tag) + '</span></div>' +
        '<p class="bench-by">' + esc(b.by) + '</p>' + dl + src + '</article>';
    }
    var dg = document.getElementById('domesticGrid');
    if (dg) dg.innerHTML = (D.domestic || []).map(function (b) { return benchCard(b); }).join('');
    var og = document.getElementById('overseasGrid');
    if (og) og.innerHTML = (D.overseas || []).map(function (b) { return benchCard(b); }).join('');

    var mt = document.getElementById('matrixTable');
    if (mt && D.matrix) {
      var cols = D.matrix.cols || [];
      var thead = '<thead><tr><th>기능 · 항목</th>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead>';
      var tbody = '<tbody>' + (D.matrix.rows || []).map(function (r) {
        return '<tr><th>' + esc(r.k) + '</th>' + (r.v || []).map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody>';
      mt.innerHTML = thead + tbody;
    }
    var el = document.getElementById('edgeList');
    if (el) el.innerHTML = (D.edges || []).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('');
    var ll = document.getElementById('limitList');
    if (ll) ll.innerHTML = (D.limits || []).map(function (e) { return '<li><span>' + esc(e) + '</span></li>'; }).join('');
    var tl = document.getElementById('tipList');
    if (tl) tl.innerHTML = (D.tips || []).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('');
  }

  function renderDataStats() {
    var el = document.getElementById('dataStats');
    if (!el) return;
    var bytes = 0;
    try { bytes = new Blob([JSON.stringify(S)]).size; } catch (e) { bytes = JSON.stringify(S).length; }
    var kb = Math.max(1, Math.round(bytes / 1024));
    el.innerHTML = '<span class="ds-pill">👧 자녀 ' + S.children.length + '명</span>' +
      '<span class="ds-pill">✅ 할 일 ' + S.tasks.length + '건</span>' +
      '<span class="ds-pill">🗓️ 주간 일정 ' + S.events.length + '건</span>' +
      '<span class="ds-pill">⭐ 포인트 기록 ' + S.points.length + '건</span>' +
      '<span class="ds-pill">💾 저장 크기 약 ' + kb + 'KB (이 기기 전용)</span>';
  }

  function downloadBackup() {
    var payload = { app: 'familyschool365', version: APP_VER, exportedAt: new Date().toISOString(), state: S };
    var text = JSON.stringify(payload, null, 2);
    try {
      var blob = new Blob([text], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'familyschool365-backup-' + todayStr() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      showToast('JSON 백업 파일을 내려받았어요: familyschool365-backup-' + todayStr() + '.json');
    } catch (e) {
      showToast('다운로드가 막혔어요. 브라우저 설정을 확인해 주세요.');
    }
  }

  function handleRestoreFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var obj = JSON.parse(String(reader.result || ''));
        var st = obj && obj.state ? obj.state : obj;
        if (!st || !Array.isArray(st.children)) throw new Error('invalid');
        pendingRestore = st;
        var box = document.getElementById('restoreConfirm');
        box.hidden = false;
        box.innerHTML = '<div>📥 백업 파일 확인 — 자녀 ' + st.children.length + '명 · 할 일 ' + ((st.tasks || []).length) + '건 · 일정 ' + ((st.events || []).length) + '건. 현재 데이터를 이 백업으로 바꿀까요?</div>' +
          '<button type="button" class="btn small primary" data-act="restore-apply">복원 적용</button><button type="button" class="btn small ghost" data-act="restore-cancel">취소</button>';
      } catch (e) {
        pendingRestore = null;
        showToast('백업 파일을 읽을 수 없어요. 패밀리스쿨 365에서 내려받은 JSON인지 확인해 주세요.');
      }
      var fi = document.getElementById('fileRestore');
      if (fi) fi.value = '';
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ============================================================
     모달 (자녀 관리 · 공유)
     ============================================================ */
  function openModal(title, bodyHtml) {
    var ov = document.getElementById('fsModal');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    ov.hidden = false;
    ov.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    var ov = document.getElementById('fsModal');
    if (!ov || ov.hidden) return;
    ov.hidden = true;
    ov.classList.remove('open');
    document.body.style.overflow = '';
  }
  function modalOpen() { var ov = document.getElementById('fsModal'); return ov && !ov.hidden; }

  function openChildModal() {
    cmState = { editId: null, color: 'lavender', delId: null };
    renderChildModal();
    openModal('자녀 관리', childModalHTML());
  }
  function childModalHTML() {
    var rows = S.children.map(function (c) {
      return '<div class="cm-row"><span class="dot c-' + c.color + '" style="width:14px;height:14px;border-radius:50%;display:inline-block"></span>' +
        '<div class="cm-main"><div class="cm-name">' + esc(c.name) + ' <span class="badge soft">' + esc(c.grade) + '</span>' + (c.example ? ' <span class="badge example">예시 데이터</span>' : '') + '</div>' +
        '<div class="cm-meta">' + esc(c.school || '학교 미입력') + ' · 알레르기 ' + (c.allergies.length ? esc(c.allergies.join(', ')) : '없음') + '</div></div>' +
        '<div class="cm-actions"><button type="button" class="btn small ghost" data-act="cm-edit" data-id="' + c.id + '">수정</button>' +
        '<button type="button" class="btn small danger" data-act="cm-del" data-id="' + c.id + '"' + (cmState.delId === c.id ? ' data-confirm="1"' : '') + '>' + (cmState.delId === c.id ? '한 번 더 누르면 삭제' : '삭제') + '</button></div></div>';
    }).join('');
    var e = cmState.editId ? getChild(cmState.editId) : null;
    var colors = CHILD_COLORS.map(function (col) {
      return '<button type="button" class="color-dot c-' + col + ' ' + (cmState.color === col ? 'on' : '') + '" data-act="cm-color" data-v="' + col + '" aria-label="' + col + ' 색상" style="background:' + ({ lavender: '#a78bfa', sky: '#38bdf8', mint: '#34d399', gold: '#fbbf24', pink: '#f472b6', teal: '#2dd4bf', indigo: '#818cf8', lime: '#a3e635' }[col]) + '"></button>';
    }).join('');
    var grades = '';
    for (var g = 1; g <= 6; g++) grades += '<option value="초등 ' + g + '학년">';
    for (var m = 1; m <= 3; m++) grades += '<option value="중등 ' + m + '학년">';
    return '<div class="modal-body">' +
      '<div>' + (rows || '<div class="empty">등록된 자녀가 없어요. 아래에서 추가해 주세요.</div>') + '</div>' +
      '<h4 style="margin:4px 0 0;font-size:.86rem">' + (e ? '✏️ 자녀 수정' : '➕ 자녀 추가') + '</h4>' +
      '<div class="form-grid">' +
      '<label class="field"><span>이름 *</span><input type="text" id="cmName" value="' + esc(e ? e.name : '') + '" placeholder="예: 지우" maxlength="12"></label>' +
      '<label class="field"><span>학년 *</span><input type="text" id="cmGrade" list="gradeList" value="' + esc(e ? e.grade : '') + '" placeholder="예: 초등 3학년" maxlength="16"><datalist id="gradeList">' + grades + '</datalist></label>' +
      '<label class="field span-2"><span>학교 (선택)</span><input type="text" id="cmSchool" value="' + esc(e ? (e.school || '') : '') + '" placeholder="예: 꿈나무초등학교" maxlength="24"></label>' +
      '<div class="field span-2"><span>색상</span><div class="color-pick">' + colors + '</div></div>' +
      '</div>' +
      '<div class="row-actions"><button type="button" class="btn primary" data-act="cm-save">' + (e ? '수정 저장' : '자녀 추가') + '</button>' +
      (e ? '<button type="button" class="btn ghost" data-act="cm-cancel">수정 취소</button>' : '') + '</div>' +
      '<p class="hint">알레르기는 [급식·알레르기] 탭에서 자녀별로 등록해요. 자녀를 삭제하면 그 자녀의 할 일·일정·기록도 함께 지워집니다.</p>' +
      '</div>';
  }
  function renderChildModal() {
    if (!modalOpen()) return;
    document.getElementById('modalBody').innerHTML = childModalHTML();
  }
  function gradeLevel(grade) {
    var s = String(grade || '');
    var n = (s.match(/([1-6])\s*학년/) || [0, 0])[1] * 1;
    if (/중등|중학/.test(s)) return { level: 'mid', gradeNo: n || 1 };
    if (/고등|고교/.test(s)) return { level: 'high', gradeNo: n || 1 };
    if (/초등|유치/.test(s) || (n >= 1 && n <= 6)) return { level: 'elem', gradeNo: n || 1 };
    return { level: 'elem', gradeNo: n || 1 };
  }
  function saveChildFromModal() {
    var name = v('cmName'), grade = v('cmGrade'), school = v('cmSchool');
    if (!name) { showToast('이름을 입력해 주세요.'); return; }
    if (!grade) { showToast('학년을 입력해 주세요. 예: 초등 3학년'); return; }
    var gl = gradeLevel(grade);
    if (cmState.editId) {
      var c = getChild(cmState.editId);
      if (c) { c.name = name; c.grade = grade; c.level = gl.level; c.gradeNo = gl.gradeNo; c.school = school; c.color = cmState.color; }
      cmState.editId = null;
      showToast('자녀 정보를 수정했어요.');
    } else {
      var nc = { id: uid('c'), name: name, grade: grade, level: gl.level, gradeNo: gl.gradeNo, school: school, color: cmState.color, allergies: [], example: false };
      S.children.push(nc);
      if (!S.studentChildId) S.studentChildId = nc.id;
      if (!S.allergyChild) S.allergyChild = nc.id;
      if (!S.pfPointsChild) S.pfPointsChild = nc.id;
      showToast(name + ' 자녀를 추가했어요! 예시 데이터는 [급식·알레르기] 탭에서 학교명·알레르기를 실제 값으로 바꿔 보세요.');
    }
    cmState.color = CHILD_COLORS[S.children.length % CHILD_COLORS.length];
    save();
    renderAll();
    renderChildModal();
  }
  function deleteChild(id) {
    var c = getChild(id);
    if (!c) return;
    S.children = S.children.filter(function (x) { return x.id !== id; });
    S.tasks = S.tasks.filter(function (t) { return t.childId !== id; });
    S.events = S.events.filter(function (e) { return e.childId !== id; });
    S.assessments = S.assessments.filter(function (a) { return a.childId !== id; });
    S.readings = S.readings.filter(function (r) { return r.childId !== id; });
    S.points = S.points.filter(function (p) { return p.childId !== id; });
    S.praises = S.praises.filter(function (p) { return p.childId !== id; });
    S = migrate(S);
    cmState.delId = null;
    if (cmState.editId === id) cmState.editId = null;
    save();
    renderAll();
    renderChildModal();
    showToast(c.name + ' 자녀와 관련 기록을 삭제했어요.');
  }

  function shareApp() {
    var url = location.origin + location.pathname;
    var title = '패밀리스쿨 365 — 학부모·학생을 위한 올인원 AI 가정통신·일정·학습 비서';
    var text = '흩어진 학교·학원 공지를 1분 만에 정리하는 무료 가족 비서!';
    if (navigator.share) {
      try {
        var pr = navigator.share({ title: title, text: text, url: url });
        if (pr && pr.then) pr.then(function () { showToast('공유 창을 열었어요.'); }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          openShareModal(url);
        });
        return;
      } catch (e) { /* fallback */ }
    }
    openShareModal(url);
  }
  function openShareModal(url) {
    openModal('패밀리스쿨 365 공유하기',
      '<p style="margin:0;font-size:.84rem;font-weight:700;color:var(--ink2)">아래 주소를 복사해 가족·학부모 단체방에 보내 보세요. 설치 없이도 바로 열립니다.</p>' +
      '<div class="share-box" id="shareUrl">' + esc(url) + '</div>' +
      '<div class="row-actions"><button type="button" class="btn primary" data-act="copy-link">🔗 링크 복사</button></div>' +
      '<p class="hint">수신자가 📲 앱 설치를 누르면 홈 화면에 앱으로 설치할 수 있어요.</p>');
  }

  /* ============================================================
     전체 렌더
     ============================================================ */
  function populateSelects() {
    var map = { ntChild: null, neChild: null, asChild: null, rdChild: null, prChild: null, guideChild: null };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var prev = el.value || (S.activeChild !== 'all' ? S.activeChild : null);
      el.innerHTML = childOptions(prev);
      if (S.children.some(function (c) { return c.id === prev; })) el.value = prev;
      else if (S.children[0]) el.value = S.children[0].id;
    });
    var cf = document.getElementById('boardChildFilter');
    if (cf) {
      var cur = S.boardChild;
      cf.innerHTML = '<option value="all">자녀 전체</option>' + S.children.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + ' · ' + esc(c.grade) + '</option>'; }).join('');
      cf.value = S.children.some(function (c) { return c.id === cur; }) ? cur : 'all';
      S.boardChild = cf.value;
    }
    var ntDue = document.getElementById('ntDue'); if (ntDue && !ntDue.value) ntDue.value = todayStr();
    var ntAsg = document.getElementById('ntAssignees');
    if (ntAsg) ntAsg.innerHTML = ASSIGNEES.map(function (a) { return '<button type="button" class="assignee-chip' + (ntAssignees.indexOf(a) >= 0 ? ' on' : '') + '" data-act="nt-assignee" data-a="' + a + '" aria-pressed="' + (ntAssignees.indexOf(a) >= 0) + '">' + a + '</button>'; }).join('');
  }

  function renderAllDynamic() {
    renderChildSwitch();
    renderExampleBanner();
    renderDashboard();
    renderBoard();
    renderTimetable();
    renderPortfolio();
    renderLunch();
    updateTabBadges();
    renderDataStats();
  }
  function renderAll() {
    populateSelects();
    renderAllDynamic();
    renderDocTemplates();
    renderDocForm();
  }

  function fillStaticIcons() {
    var els = document.querySelectorAll('[data-ic]');
    for (var i = 0; i < els.length; i++) els[i].innerHTML = ic(els[i].dataset.ic);
    var bl = document.getElementById('brandLogo'); if (bl) bl.innerHTML = ic('family');
    var fl = document.getElementById('footLogo'); if (fl) fl.innerHTML = ic('family');
    var ei = document.getElementById('heroEyebrowIc'); if (ei) ei.innerHTML = ic('sparkle');
    var gi = document.getElementById('guideIc'); if (gi) gi.innerHTML = ic('sparkle');
    var si = document.getElementById('shareIcon'); if (si) si.innerHTML = ic('share');
  }

  /* ============================================================
     이벤트 처리
     ============================================================ */
  function findTask(id) {
    for (var i = 0; i < S.tasks.length; i++) if (S.tasks[i].id === id) return S.tasks[i];
    return null;
  }
  function handleAct(el, ev) {
    var act = el.dataset.act;
    var id = el.dataset.id;

    /* --- 자녀·모드 --- */
    if (act === 'child-pill') { S.activeChild = el.dataset.v; save(); renderChildSwitch(); renderDashboard(); return; }
    if (act === 'student-child') { S.studentChildId = el.dataset.v; save(); renderDashboard(); return; }
    if (act === 'open-children') { openChildModal(); return; }

    /* --- AI 판독기 --- */
    if (act === 'sample') {
      var s = null;
      for (var i = 0; i < (D.samples || []).length; i++) if (D.samples[i].id === el.dataset.v) s = D.samples[i];
      if (!s) return;
      document.getElementById('noticeInput').value = s.text;
      var sb = document.querySelectorAll('.sample-btn');
      for (var j = 0; j < sb.length; j++) sb[j].classList.toggle('active', sb[j] === el);
      runParse();
      return;
    }
    if (act === 'rm-supply') { if (parsedDraft) { parsedDraft.supplies.splice(+el.dataset.i, 1); renderParseResult(); } return; }
    if (act === 'rm-doc') { if (parsedDraft) { parsedDraft.docs.splice(+el.dataset.i, 1); renderParseResult(); } return; }
    if (act === 'rm-amount') { if (parsedDraft) { parsedDraft.amounts.splice(+el.dataset.i, 1); renderParseResult(); } return; }
    if (act === 'pd-assignee') {
      if (!parsedDraft) return;
      var a = el.dataset.a, k = parsedDraft.assignees.indexOf(a);
      if (k >= 0) parsedDraft.assignees.splice(k, 1); else parsedDraft.assignees.push(a);
      renderParseResult(); return;
    }
    if (act === 'pd-register') { registerParsed(); return; }
    if (act === 'pd-view-board') { switchTab('board'); return; }
    if (act === 'pd-view-brief') { switchTab('dashboard'); return; }

    /* --- 보드 --- */
    if (act === 'status-filter') { S.boardStatus = el.dataset.v; save(); renderBoard(); return; }
    if (act === 'task-toggle') { toggleTask(id, true); return; }
    if (act === 'sub-toggle') { toggleSub(id, +el.dataset.i); return; }
    if (act === 'task-del') {
      if (el.dataset.confirm !== '1') {
        el.dataset.confirm = '1'; el.textContent = '한 번 더'; el.style.width = 'auto'; el.style.padding = '0 8px'; el.style.fontSize = '.66rem'; el.style.fontWeight = '900'; el.style.color = '#be123c';
        showToast('한 번 더 누르면 삭제됩니다.');
        return;
      }
      S.tasks = S.tasks.filter(function (t) { return t.id !== id; });
      save(); renderAllDynamic(); showToast('할 일을 삭제했어요.');
      return;
    }
    if (act === 'nt-assignee') {
      var an = el.dataset.a, ix = ntAssignees.indexOf(an);
      if (ix >= 0) ntAssignees.splice(ix, 1); else ntAssignees.push(an);
      el.classList.toggle('on', ntAssignees.indexOf(an) >= 0);
      el.setAttribute('aria-pressed', String(ntAssignees.indexOf(an) >= 0));
      return;
    }

    /* --- 시간표 --- */
    if (act === 'ev-del') {
      if (el.dataset.confirm !== '1') {
        el.dataset.confirm = '1'; el.textContent = '?'; el.style.width = 'auto'; el.style.padding = '0 5px'; el.style.fontSize = '.6rem'; el.style.background = '#fee2e2'; el.style.color = '#b91c1c';
        showToast('한 번 더 누르면 일정이 삭제됩니다.');
        return;
      }
      S.events = S.events.filter(function (e) { return e.id !== id; });
      save(); renderAllDynamic(); showToast('일정을 삭제했어요.');
      return;
    }

    /* --- 서류 --- */
    if (act === 'doctype') { S.docType = el.dataset.v; save(); renderDocTemplates(); renderDocForm(); return; }

    /* --- 포트폴리오 --- */
    if (act === 'pf-child') { S.pfChild = el.dataset.v; save(); renderPortfolio(); return; }
    if (act === 'pt-child') { S.pfPointsChild = el.dataset.v; save(); renderPortfolio(); return; }
    if (act === 'as-toggle') {
      var a2 = null; for (var q = 0; q < S.assessments.length; q++) if (S.assessments[q].id === id) a2 = S.assessments[q];
      if (!a2) return;
      a2.done = !a2.done; save();
      if (a2.done && S.mode === 'student') { awardPoints(a2.childId, 5, (a2.subject ? a2.subject + ' ' : '') + a2.title + ' 완료'); return; }
      renderAllDynamic(); return;
    }
    if (act === 'as-del') {
      if (el.dataset.confirm !== '1') { el.dataset.confirm = '1'; el.textContent = '한 번 더'; el.style.width = 'auto'; el.style.padding = '0 6px'; el.style.fontSize = '.62rem'; showToast('한 번 더 누르면 삭제됩니다.'); return; }
      S.assessments = S.assessments.filter(function (x) { return x.id !== id; });
      save(); renderAllDynamic(); return;
    }
    if (act === 'rd-del') {
      if (el.dataset.confirm !== '1') { el.dataset.confirm = '1'; el.textContent = '한 번 더'; el.style.width = 'auto'; el.style.padding = '0 6px'; el.style.fontSize = '.62rem'; showToast('한 번 더 누르면 삭제됩니다.'); return; }
      S.readings = S.readings.filter(function (x) { return x.id !== id; });
      save(); renderAllDynamic(); return;
    }
    if (act === 'habit') { doHabit(el.dataset.child, el.dataset.h); return; }
    if (act === 'pr-del') {
      S.praises = S.praises.filter(function (x) { return x.id !== id; });
      save(); renderAllDynamic(); return;
    }

    /* --- 급식 --- */
    if (act === 'al-child') { S.allergyChild = el.dataset.v; save(); renderLunch(); return; }
    if (act === 'al-toggle') {
      var c = getChild(S.allergyChild); if (!c) return;
      var nm = el.dataset.name, k2 = c.allergies.indexOf(nm);
      if (k2 >= 0) c.allergies.splice(k2, 1); else c.allergies.push(nm);
      lastLunchChecked = true;
      save(); renderAllDynamic(); return;
    }
    if (act === 'gl-copy') {
      var lang = el.dataset.lang;
      if (lastGuideCards && lastGuideCards[lang]) { showToast(copyText(lastGuideCards[lang]) ? '안내 카드를 복사했어요.' : '복사가 막혔어요. 카드 글을 길게 눌러 직접 복사해 주세요.'); }
      return;
    }
    if (act === 'copy-link') {
      var u = document.getElementById('shareUrl');
      if (u) showToast(copyText(u.textContent) ? '링크를 복사했어요.' : '복사가 막혔어요. 주소를 길게 눌러 직접 복사해 주세요.');
      return;
    }

    /* --- 자녀 관리 모달 --- */
    if (act === 'cm-edit') {
      var ce = getChild(id); if (!ce) return;
      cmState.editId = id; cmState.color = ce.color || 'lavender'; cmState.delId = null;
      renderChildModal();
      var nmEl = document.getElementById('cmName'); if (nmEl) nmEl.focus();
      return;
    }
    if (act === 'cm-cancel') { cmState.editId = null; renderChildModal(); return; }
    if (act === 'cm-color') { cmState.color = el.dataset.v; renderChildModal(); return; }
    if (act === 'cm-save') { saveChildFromModal(); return; }
    if (act === 'cm-del') {
      if (cmState.delId !== id) { cmState.delId = id; renderChildModal(); showToast('한 번 더 누르면 자녀와 관련 기록이 삭제됩니다.'); return; }
      deleteChild(id); return;
    }

    /* --- 데이터 관리 --- */
    if (act === 'restore-apply') {
      if (!pendingRestore) return;
      S = migrate(pendingRestore);
      pendingRestore = null;
      document.getElementById('restoreConfirm').hidden = true;
      save(); applyFont(S.fontLevel); applyMode(S.mode); renderAll();
      showToast('백업 데이터를 복원했어요.');
      return;
    }
    if (act === 'restore-cancel') { pendingRestore = null; document.getElementById('restoreConfirm').hidden = true; return; }
    if (act === 'reset-apply') {
      S = defaultState(); save(); applyFont(0); applyMode('parent'); applyFont(S.fontLevel);
      document.getElementById('resetConfirm').hidden = true;
      parsedDraft = null; parseRegisteredId = null; lastGuideCards = null; lastLunchChecked = false;
      renderParserIdle();
      document.getElementById('docOutput').value = '';
      renderAll();
      showToast('예시 데이터 상태로 초기화했어요.');
      return;
    }
    if (act === 'reset-cancel') { document.getElementById('resetConfirm').hidden = true; return; }
  }

  function bindStatic() {
    /* 글씨 크기 */
    var fsb = document.querySelectorAll('.fs-btn');
    for (var i = 0; i < fsb.length; i++) {
      fsb[i].addEventListener('click', function () {
        S.fontLevel = +this.dataset.size || 0;
        applyFont(S.fontLevel); save();
        showToast(S.fontLevel === 0 ? '기본 글씨예요.' : (S.fontLevel === 1 ? '글씨를 크게 키웠어요 (가+).' : '글씨를 아주 크게 키웠어요 (가++) — 조부모님께도 보여 주세요!'));
      });
    }
    /* 모드 */
    var bp = document.getElementById('modeBtnParent'), bs = document.getElementById('modeBtnStudent');
    if (bp) bp.addEventListener('click', function () { setMode('parent'); });
    if (bs) bs.addEventListener('click', function () { setMode('student'); });
    /* 공유 */
    var sh = document.getElementById('btnShare');
    if (sh) sh.addEventListener('click', shareApp);
    /* 판독기 */
    var bp2 = document.getElementById('btnParse'); if (bp2) bp2.addEventListener('click', runParse);
    var bc = document.getElementById('btnClearNotice');
    if (bc) bc.addEventListener('click', function () {
      document.getElementById('noticeInput').value = '';
      var sb = document.querySelectorAll('.sample-btn');
      for (var k = 0; k < sb.length; k++) sb[k].classList.remove('active');
      parsedDraft = null; parseRegisteredId = null; renderParserIdle();
      document.getElementById('noticeInput').focus();
    });
    /* 할 일 직접 추가 */
    var ato = document.getElementById('btnAddTaskOpen');
    if (ato) ato.addEventListener('click', function () {
      var card = document.getElementById('taskAddCard');
      card.hidden = !card.hidden;
      if (!card.hidden) { var f = document.getElementById('ntTitle'); if (f) f.focus(); }
      ato.textContent = card.hidden ? '＋ 할 일 직접 추가' : '✕ 추가 닫기';
    });
    var atc = document.getElementById('btnAddTaskCancel');
    if (atc) atc.addEventListener('click', function () { document.getElementById('taskAddCard').hidden = true; document.getElementById('btnAddTaskOpen').textContent = '＋ 할 일 직접 추가'; });
    var ats = document.getElementById('btnAddTaskSave');
    if (ats) ats.addEventListener('click', function () {
      var title = v('ntTitle');
      if (!title) { showToast('할 일 제목을 입력해 주세요.'); return; }
      var childId = v('ntChild') || (S.children[0] && S.children[0].id);
      if (!childId) { showToast('먼저 자녀를 등록해 주세요.'); return; }
      var supplies = v('ntSupplies').split(/[,、]/).map(function (s) { return s.trim(); }).filter(Boolean);
      var task = {
        id: uid('t'), childId: childId, title: title, category: v('ntCategory') || '준비물',
        due: v('ntDue') || '', dueTime: v('ntDueTime') || '', assignees: ntAssignees.slice(), supplies: supplies, docs: [], amount: '',
        note: v('ntNote'), source: '직접 추가', example: false, done: false, subDone: {}, subRewarded: {}, createdAt: new Date().toISOString()
      };
      S.tasks.unshift(task); save();
      document.getElementById('ntTitle').value = ''; document.getElementById('ntSupplies').value = ''; document.getElementById('ntNote').value = '';
      document.getElementById('taskAddCard').hidden = true; document.getElementById('btnAddTaskOpen').textContent = '＋ 할 일 직접 추가';
      renderAllDynamic();
      showToast('할 일을 보드에 추가했어요.');
    });
    /* 시간표 추가 */
    var eo = document.getElementById('btnAddEventOpen');
    if (eo) eo.addEventListener('click', function () {
      var card = document.getElementById('eventAddCard');
      card.hidden = !card.hidden;
      eo.textContent = card.hidden ? '＋ 일정 추가' : '✕ 추가 닫기';
      if (!card.hidden) { var f = document.getElementById('neTitle'); if (f) f.focus(); }
    });
    var ec = document.getElementById('btnAddEventCancel');
    if (ec) ec.addEventListener('click', function () { document.getElementById('eventAddCard').hidden = true; document.getElementById('btnAddEventOpen').textContent = '＋ 일정 추가'; });
    var es = document.getElementById('btnAddEventSave');
    if (es) es.addEventListener('click', function () {
      var title = v('neTitle');
      if (!title) { showToast('일정 이름을 입력해 주세요.'); return; }
      var st = v('neStart'), en = v('neEnd');
      if (!st || !en || toMin(en) <= toMin(st)) { showToast('종료 시간이 시작 시간보다 늦어야 해요.'); return; }
      var childId = v('neChild') || (S.children[0] && S.children[0].id);
      if (!childId) { showToast('먼저 자녀를 등록해 주세요.'); return; }
      S.events.push({ id: uid('e'), childId: childId, day: +v('neDay') || 0, start: st, end: en, title: title, type: v('neType') || '기타', pickup: v('nePickup') });
      save();
      document.getElementById('neTitle').value = '';
      document.getElementById('eventAddCard').hidden = true; document.getElementById('btnAddEventOpen').textContent = '＋ 일정 추가';
      renderAllDynamic();
      var cf = getConflicts().length, ms = getMissingPickups().length;
      showToast('일정을 추가했어요.' + (cf ? ' 겹치는 일정이 있어요 — 경고를 확인하세요!' : ''));
    });
    /* 서류 */
    var dm = document.getElementById('btnDocMake'); if (dm) dm.addEventListener('click', makeDoc);
    var dc = document.getElementById('btnDocClear'); if (dc) dc.addEventListener('click', function () { renderDocForm(); document.getElementById('docOutput').value = ''; });
    var dcopy = document.getElementById('btnDocCopy');
    if (dcopy) dcopy.addEventListener('click', function () {
      var out = document.getElementById('docOutput');
      if (!out.value.trim()) { showToast('먼저 [문안 만들기]를 눌러 주세요.'); return; }
      showToast(copyText(out.value) ? '완성 문안을 복사했어요.' : '복사가 막혔어요. 문안을 길게 눌러 직접 복사해 주세요.');
    });
    var dpr = document.getElementById('btnDocPrint');
    if (dpr) dpr.addEventListener('click', function () {
      var out = document.getElementById('docOutput');
      if (!out.value.trim()) { showToast('먼저 [문안 만들기]를 눌러 주세요.'); return; }
      var pa = document.getElementById('printArea');
      pa.textContent = out.value;
      window.print();
    });
    /* 포트폴리오 추가 */
    var ba = document.getElementById('btnAddAssess');
    if (ba) ba.addEventListener('click', function () {
      var title = v('asTitle');
      if (!title) { showToast('평가·과제 이름을 입력해 주세요.'); return; }
      var dt = v('asDate') || todayStr();
      S.assessments.unshift({ id: uid('a'), childId: v('asChild') || (S.children[0] && S.children[0].id), type: v('asType') || '수행평가', subject: v('asSubject') || '과목', title: title, date: dt, note: '', done: false, example: false });
      save(); document.getElementById('asTitle').value = ''; document.getElementById('asSubject').value = '';
      renderAllDynamic(); showToast('수행평가·시험을 추가했어요.');
    });
    var br = document.getElementById('btnAddReading');
    if (br) br.addEventListener('click', function () {
      var title = v('rdTitle');
      if (!title) { showToast('책 제목을 입력해 주세요.'); return; }
      S.readings.unshift({ id: uid('r'), childId: v('rdChild') || (S.children[0] && S.children[0].id), title: title, author: v('rdAuthor'), stars: +v('rdStars') || 5, oneLine: v('rdOneLine'), date: v('rdDate') || todayStr(), example: false });
      save(); document.getElementById('rdTitle').value = ''; document.getElementById('rdAuthor').value = ''; document.getElementById('rdOneLine').value = '';
      renderAllDynamic(); showToast('독서 기록을 남겼어요.');
    });
    var bpr = document.getElementById('btnAddPraise');
    if (bpr) bpr.addEventListener('click', function () {
      var txt = v('prText');
      if (!txt) { showToast('응원 한마디를 입력해 주세요.'); return; }
      S.praises.unshift({ id: uid('pr'), childId: v('prChild') || (S.children[0] && S.children[0].id), from: v('prFrom') || '엄마', text: txt, at: new Date().toISOString(), example: false });
      save(); document.getElementById('prText').value = '';
      renderAllDynamic(); showToast('응원 한마디를 보냈어요! 학생 모드에 표시됩니다. 💌');
    });
    /* 급식 */
    var bcl = document.getElementById('btnCheckLunch'); if (bcl) bcl.addEventListener('click', checkLunch);
    var bls = document.getElementById('btnLunchSample');
    if (bls) bls.addEventListener('click', function () { document.getElementById('lunchInput').value = D.lunchSample || ''; checkLunch(); });
    /* 다국어 카드 */
    var bgm = document.getElementById('btnGuideMake'); if (bgm) bgm.addEventListener('click', buildGuideCards);
    /* 데이터 관리 */
    var bb = document.getElementById('btnBackup'); if (bb) bb.addEventListener('click', downloadBackup);
    var fr = document.getElementById('fileRestore'); if (fr) fr.addEventListener('change', function () { handleRestoreFile(fr.files && fr.files[0]); });
    var brs = document.getElementById('btnReset');
    if (brs) brs.addEventListener('click', function () {
      var box = document.getElementById('resetConfirm');
      box.hidden = false;
      box.innerHTML = '<div>⚠️ 모든 자녀·할 일·일정·기록을 지우고 예시 데이터 상태로 되돌립니다. 되돌릴 수 없어요. 먼저 [JSON 백업 다운로드]를 권해요.</div>' +
        '<button type="button" class="btn small danger" data-act="reset-apply">정말 초기화</button><button type="button" class="btn small ghost" data-act="reset-cancel">취소</button>';
    });
    /* 자녀 관리 */
    var c1 = document.getElementById('btnChildManageTop'); if (c1) c1.addEventListener('click', openChildModal);
    var c2 = document.getElementById('btnChildManage2'); if (c2) c2.addEventListener('click', openChildModal);

    /* 필터 select */
    var cf = document.getElementById('boardChildFilter');
    if (cf) cf.addEventListener('change', function () { S.boardChild = cf.value; save(); renderBoard(); });
    var af = document.getElementById('boardAssigneeFilter');
    if (af) af.addEventListener('change', function () { S.boardAssignee = af.value; save(); renderBoard(); });

    /* 시간표 픽업 변경 */
    document.addEventListener('change', function (e) {
      var sel = e.target.closest ? e.target.closest('[data-ev-pickup]') : null;
      if (!sel) return;
      var id = sel.getAttribute('data-ev-pickup');
      for (var i = 0; i < S.events.length; i++) if (S.events[i].id === id) S.events[i].pickup = sel.value;
      save(); renderAllDynamic();
    });

    /* 모달 닫기 */
    var ov = document.getElementById('fsModal');
    if (ov) ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modalOpen()) { closeModal(); return; }
      if (e.key === 'Enter' && document.activeElement && document.activeElement.id === 'noticeInput' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runParse(); }
    });
  }

  function bindDelegation() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var closeBtn = t.closest('[data-action="close"]');
      if (closeBtn) { e.preventDefault(); closeModal(); return; }
      var actEl = t.closest('[data-act]');
      if (actEl) { handleAct(actEl, e); return; }
      var tabEl = t.closest('[data-tab]');
      if (tabEl) { switchTab(tabEl.dataset.tab); return; }
    });
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    S = loadState();
    fillStaticIcons();
    applyFont(S.fontLevel);
    applyMode(S.mode);
    bindStatic();
    bindDelegation();
    renderTabs();
    renderBenchmark();
    renderDocTemplates();
    renderDocForm();
    /* 샘플 버튼 */
    var sr = document.getElementById('sampleRow');
    if (sr) {
      sr.innerHTML = (D.samples || []).map(function (s) {
        return '<button type="button" class="sample-btn" data-act="sample" data-v="' + s.id + '"><span class="sb-badge">' + esc(s.badge) + '</span>' + esc(s.label) + '</button>';
      }).join('');
    }
    /* 안내 카드·가이드 선택지 */
    var wl = document.getElementById('whatList');
    if (wl) wl.innerHTML = (D.guideWhat || []).map(function (w) { return '<option value="' + esc(w.ko) + '"></option>'; }).join('');
    renderAll();
    switchTab('dashboard');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
