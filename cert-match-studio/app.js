/* ============================================================
   마이크로아카데미 365 (MicroAcademy 365) v1.0 — 앱 로직
   - 7개 탭: 스튜디오 대시보드 · 무료 미니 코스 빌더 · 퀴즈·실전 평가
            · 디지털 수료증·인증 배지 · 인증 인재 매칭 보드
            · 광고비 0원 수익 시뮬레이터 · 벤치마크 & JSON 백업
   - 100% 브라우저 localStorage 저장 · 서버 전송 0건 · 외부 요청 0건
   ============================================================ */
(function () {
  'use strict';

  var D = window.MA365_DATA || {};
  var LS_KEY = 'microacademy365_state_v1';
  var APP_VER = '1.1.0';
  var TABS = [
    { id: 'dashboard', label: '대시보드', icon: 'home' },
    { id: 'builder', label: '코스 빌더', icon: 'book' },
    { id: 'quiz', label: '퀴즈 평가', icon: 'target' },
    { id: 'cert', label: '수료증', icon: 'medal' },
    { id: 'match', label: '매칭 보드', icon: 'handshake' },
    { id: 'sim', label: '수익 시뮬', icon: 'coins' },
    { id: 'bench', label: '벤치마크', icon: 'chart' },
    { id: 'honest', label: '정직 상담', icon: 'scale' },
    { id: 'exam', label: '약점 모의고사', icon: 'target' },
    { id: 'roleplay', label: '숏폼·롤플레이', icon: 'cap' }
  ];
  var SIM_KEYS = ['visitors', 'startRate', 'finishRate', 'passRate', 'certConv', 'certPrice', 'matchConv', 'matchPrice', 'feeRate', 'cost', 'growth'];
  var SIM_FIELDS = [
    { key: 'visitors', label: '월 무료 유입', hint: '월 방문자·유입 수', unit: '명', step: 50, min: 0 },
    { key: 'startRate', label: '무료 코스 시작률', hint: '유입 중 코스를 시작하는 비율', unit: '%', step: 1, min: 0, max: 100 },
    { key: 'finishRate', label: '수료율', hint: '시작한 사람 중 완주 비율', unit: '%', step: 1, min: 0, max: 100 },
    { key: 'passRate', label: '퀴즈 합격률', hint: '수료자 중 실전 평가 합격 비율', unit: '%', step: 1, min: 0, max: 100 },
    { key: 'certConv', label: '인증 결제 전환율', hint: '합격자 중 유료 인증을 사는 비율', unit: '%', step: 0.5, min: 0, max: 100 },
    { key: 'certPrice', label: '인증·수료증 단가', hint: '유료 인증 시험·수료증 1건 가격', unit: '원', step: 1000, min: 0 },
    { key: 'matchConv', label: '유료 매칭 전환율', hint: '인증자 중 유료 매칭이 성사되는 비율', unit: '%', step: 1, min: 0, max: 100 },
    { key: 'matchPrice', label: '매칭 1건 평균 단가', hint: '의뢰 1건의 거래 금액', unit: '원', step: 10000, min: 0 },
    { key: 'feeRate', label: '중개 수수료율', hint: '매칭 거래액 중 내 스튜디오 몫', unit: '%', step: 1, min: 0, max: 100 },
    { key: 'cost', label: '월 비용', hint: '광고비 + 도구·호스팅 (광고비 0원이면 0)', unit: '원', step: 1000, min: 0 },
    { key: 'growth', label: '월 유입 성장률', hint: '매달 무료 유입이 늘어나는 비율(1~6개월)', unit: '%', step: 1, min: -50, max: 200 }
  ];
  var REQ_STATUSES = ['신규', '연락 중', '매칭 완료', '정산 완료'];
  var USD = num0(D.usdKrw, 1339);

  var S = null;
  var currentTab = 'dashboard';
  var exam = { mode: 'idle', name: '', result: null };
  var toastTimer = 0;
  var saveTimer = 0;
  var modalActions = [];
  var pendingRestore = null;
  var dragging = false;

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
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function num(v, d) {
    var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    return isFinite(n) ? n : (d === undefined ? 0 : d);
  }
  function num0(v, d) { return num(v, d); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function won(n) {
    var v = Math.round(num(n));
    return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('ko-KR') + '원';
  }
  function fmtCnt(n) {
    if (!isFinite(n)) return '0';
    var r = Math.round(n * 10) / 10;
    if (Math.abs(r) >= 100 || Math.abs(r - Math.round(r)) < 0.05) return Math.round(r).toLocaleString('ko-KR');
    return r.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
  }
  function pctTxt(n) {
    var r = Math.round(num(n) * 10) / 10;
    return r.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '%';
  }
  function fmtDateKo(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    if (!m) return String(s || '—');
    return m[1] + '년 ' + parseInt(m[2], 10) + '월 ' + parseInt(m[3], 10) + '일';
  }
  function todayKo() {
    var d = new Date();
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ')';
  }
  function shortTitle(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n) + '…' : s;
  }
  function copyText(text, okMsg) {
    function done() { showToast(okMsg || '복사되었습니다'); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove(); done();
      } catch (e) { showToast('복사가 지원되지 않습니다 — 직접 선택해 복사하세요'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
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
    home: '<path d="M6 23 L24 7 L42 23" stroke="url(#mag-indigo)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="10" y="22" width="28" height="20" rx="6" fill="url(#mag-sky)"/><rect x="19" y="29" width="10" height="13" rx="3" fill="#fff" opacity=".92"/><ellipse cx="19" cy="14" rx="7" ry="2.2" fill="#fff" opacity=".4"/>',
    sparkle: '<path d="M21 5 L25.4 18.4 L39 22.5 L25.4 26.6 L21 40 L16.6 26.6 L3 22.5 L16.6 18.4 Z" fill="url(#mag-gold)"/><path d="M37 6 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="url(#mag-violet)"/><path d="M21 11 l2 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>',
    check: '<rect x="6" y="6" width="36" height="36" rx="12" fill="url(#mag-mint)"/><path d="M14 24.5 l7 7 L34 17" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><ellipse cx="18" cy="14" rx="9" ry="3" fill="#fff" opacity=".35"/>',
    book: '<path d="M6 10 c6 -2 12 -2 18 2 c6 -4 12 -4 18 -2 v28 c-6 -2 -12 -2 -18 2 c-6 -4 -12 -4 -18 -2z" fill="#fff"/><path d="M6 10 c6 -2 12 -2 18 2 v28 c-6 -4 -12 -4 -18 -2z" fill="url(#mag-indigo)"/><path d="M24 12 v28" stroke="#fff" stroke-width="2" opacity=".8"/><rect x="11" y="18" width="8" height="2.6" rx="1.3" fill="#fff" opacity=".85"/><rect x="11" y="24" width="8" height="2.6" rx="1.3" fill="#fff" opacity=".85"/><rect x="11" y="30" width="6" height="2.6" rx="1.3" fill="#fff" opacity=".7"/>',
    target: '<circle cx="24" cy="24" r="18" fill="url(#mag-sky)"/><circle cx="24" cy="24" r="12" fill="#fff" opacity=".92"/><circle cx="24" cy="24" r="7" fill="url(#mag-violet)"/><circle cx="24" cy="24" r="3" fill="url(#mag-gold)"/><path d="M31 17 L42 6" stroke="url(#mag-gold)" stroke-width="4" stroke-linecap="round"/><path d="M36 6 l6 6" stroke="url(#mag-gold)" stroke-width="3.4" stroke-linecap="round"/>',
    medal: '<path d="M14 4 h8 l4 12 -8 5 -8 -5z" fill="url(#mag-indigo)"/><path d="M26 4 h8 l-4 12 8 5 8 -5z" fill="url(#mag-sky)" opacity=".9"/><circle cx="24" cy="30" r="15" fill="url(#mag-gold)"/><circle cx="24" cy="30" r="10" fill="url(#mag-sapphire)"/><path d="M24 23 l2.2 4.6 5 .8 -3.6 3.5 0.8 5 -4.4 -2.3 -4.4 2.3 0.8 -5 -3.6 -3.5 5 -0.8z" fill="#fff"/><ellipse cx="19" cy="21" rx="5" ry="2.6" fill="#fff" opacity=".4"/>',
    handshake: '<rect x="2" y="17" width="22" height="15" rx="7.5" transform="rotate(-18 13 24.5)" fill="url(#mag-mint)"/><rect x="24" y="17" width="22" height="15" rx="7.5" transform="rotate(18 35 24.5)" fill="url(#mag-indigo)"/><circle cx="24" cy="25" r="6.4" fill="url(#mag-gold)"/><circle cx="24" cy="25" r="2.6" fill="#fff" opacity=".9"/><path d="M15 36 l9 5 9 -5" stroke="#4f46e5" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    coins: '<ellipse cx="24" cy="36" rx="16" ry="6" fill="#a8730a"/><ellipse cx="24" cy="33" rx="16" ry="6" fill="url(#mag-gold)"/><ellipse cx="24" cy="25" rx="16" ry="6" fill="#a8730a"/><ellipse cx="24" cy="22" rx="16" ry="6" fill="url(#mag-gold)"/><ellipse cx="24" cy="13" rx="16" ry="6" fill="#a8730a"/><ellipse cx="24" cy="10" rx="16" ry="6" fill="#ffe9a8"/><path d="M24 20 l2.6 5.4 6 .9 -4.3 4.2 1 6 -5.3 -2.8 -5.3 2.8 1 -6 -4.3 -4.2 6 -0.9z" fill="#fff" opacity=".92"/>',
    chart: '<rect x="6" y="8" width="36" height="32" rx="9" fill="#fff" stroke="url(#mag-indigo)" stroke-width="3"/><rect x="12" y="24" width="5.6" height="10" rx="2.4" fill="url(#mag-sky)"/><rect x="21" y="19" width="5.6" height="15" rx="2.4" fill="url(#mag-violet)"/><rect x="30" y="14" width="5.6" height="20" rx="2.4" fill="url(#mag-mint)"/>',
    warn: '<path d="M24 6 L44 40 H4z" fill="url(#mag-gold)" stroke="#f59e0b" stroke-width="2" stroke-linejoin="round"/><rect x="21.5" y="18" width="5" height="13" rx="2.5" fill="#fff"/><circle cx="24" cy="35.5" r="2.6" fill="#fff"/>',
    download: '<circle cx="24" cy="24" r="18" fill="url(#mag-indigo)"/><path d="M24 12 v16 M16.5 21.5 L24 29 l7.5 -7.5 M14 34 h20" stroke="#fff" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    eye: '<path d="M4 24 c6 -10 34 -10 40 0 c-6 10 -34 10 -40 0z" fill="url(#mag-sky)"/><circle cx="24" cy="24" r="8.4" fill="#fff"/><circle cx="24" cy="24" r="5" fill="url(#mag-indigo)"/><circle cx="22" cy="22" r="1.8" fill="#fff"/>',
    student: '<path d="M10 14 l14 -7 14 7 -14 7z" fill="url(#mag-indigo)"/><rect x="36" y="14" width="3.4" height="11" rx="1.7" fill="#c98a12"/><circle cx="37.7" cy="27" r="3.4" fill="url(#mag-gold)"/><path d="M8 42 c1.5 -8 7.5 -12 16 -12 s14.5 4 16 12z" fill="url(#mag-sky)"/><circle cx="24" cy="24" r="7" fill="#fff" opacity=".92"/><circle cx="24" cy="24" r="3" fill="url(#mag-violet)"/>',
    doc: '<path d="M12 5 h17 l10 10 v28 a4 4 0 0 1 -4 4 h-23 a4 4 0 0 1 -4 -4 v-34 a4 4 0 0 1 4 -4z" fill="#fff"/><path d="M29 5 l10 10 h-8 a2 2 0 0 1 -2 -2z" fill="url(#mag-sky)"/><rect x="14" y="21" width="20" height="4" rx="2" fill="url(#mag-indigo)"/><rect x="14" y="29" width="16" height="3.4" rx="1.7" fill="#cbd5e1"/><rect x="14" y="36" width="12" height="3.4" rx="1.7" fill="#cbd5e1"/>',
    board: '<rect x="5" y="8" width="38" height="32" rx="9" fill="#fff" stroke="url(#mag-indigo)" stroke-width="3"/><rect x="11" y="15" width="8" height="18" rx="3" fill="url(#mag-sky)"/><rect x="20.5" y="15" width="8" height="13" rx="3" fill="url(#mag-violet)"/><rect x="30" y="15" width="8" height="9" rx="3" fill="url(#mag-mint)"/>',
    list: '<rect x="9" y="8" width="30" height="32" rx="8" fill="#fff" stroke="url(#mag-indigo)" stroke-width="3"/><circle cx="16" cy="17" r="2.4" fill="url(#mag-gold)"/><rect x="21" y="15" width="12" height="3.6" rx="1.8" fill="#a5b4fc"/><circle cx="16" cy="25" r="2.4" fill="url(#mag-mint)"/><rect x="21" y="23" width="12" height="3.6" rx="1.8" fill="#a5b4fc"/><circle cx="16" cy="33" r="2.4" fill="url(#mag-sky)"/><rect x="21" y="31" width="9" height="3.6" rx="1.8" fill="#a5b4fc"/>',
    search: '<circle cx="21" cy="21" r="12" fill="url(#mag-sky)" opacity=".9"/><circle cx="21" cy="21" r="7" fill="#fff"/><circle cx="21" cy="21" r="3.2" fill="url(#mag-indigo)"/><path d="M30 30 L42 42" stroke="url(#mag-indigo)" stroke-width="5.4" stroke-linecap="round"/>',
    lock: '<rect x="10" y="20" width="28" height="22" rx="8" fill="url(#mag-mint)"/><path d="M16 20 v-5 a8 8 0 0 1 16 0 v5" stroke="url(#mag-slate)" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="24" cy="30" r="3.4" fill="#fff"/><rect x="22.4" y="31" width="3.2" height="6" rx="1.6" fill="#fff"/>',
    cap: '<path d="M5 17 l19 -9 19 9 -19 9z" fill="url(#mag-indigo)"/><path d="M13 23 v10 c6 5 16 5 22 0 v-10 l-11 5.2z" fill="url(#mag-violet)"/><rect x="38.6" y="17" width="3.4" height="14" rx="1.7" fill="#c98a12"/><circle cx="40.3" cy="33" r="3.4" fill="url(#mag-gold)"/><path d="M19 12 l5 -2.4" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>',
    building: '<rect x="10" y="15" width="28" height="29" rx="6" fill="url(#mag-sky)"/><rect x="16" y="21" width="7" height="7" rx="2" fill="#fff"/><rect x="25" y="21" width="7" height="7" rx="2" fill="#fff"/><rect x="16" y="30" width="7" height="7" rx="2" fill="#fff"/><rect x="25" y="30" width="7" height="7" rx="2" fill="#fff"/><rect x="21" y="38" width="6" height="6" rx="2" fill="#fff"/><rect x="13" y="10" width="22" height="6" rx="3" fill="url(#mag-gold)"/>',
    cup: '<path d="M10 16 h24 v14 a10 10 0 0 1 -10 10 h-4 a10 10 0 0 1 -10 -10z" fill="url(#mag-mint)"/><path d="M34 21 a7 7 0 0 1 0 12" stroke="#047857" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="8" y="40" width="28" height="4" rx="2" fill="#94a3b8"/><path d="M17 8 c0 3 3 3 3 6 M24 8 c0 3 3 3 3 6" stroke="#f59e0b" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="17" cy="21" rx="3" ry="5" fill="#fff" opacity=".3"/>',
    funnel: '<path d="M6 8 h36 l-13 15 v13 l-10 5 v-18z" fill="url(#mag-violet)"/><path d="M12 13 h24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/><rect x="17" y="27" width="14" height="4" rx="2" fill="#fff" opacity=".8"/><rect x="20" y="34" width="8" height="4" rx="2" fill="#fff" opacity=".6"/>',
    sliders: '<path d="M8 14 h32 M8 24 h32 M8 34 h32" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/><circle cx="17" cy="14" r="5.5" fill="url(#mag-indigo)"/><circle cx="31" cy="24" r="5.5" fill="url(#mag-gold)"/><circle cx="22" cy="34" r="5.5" fill="url(#mag-mint)"/>',
    scale: '<path d="M24 8 v32 M12 40 h24" stroke="url(#mag-indigo)" stroke-width="4" stroke-linecap="round"/><path d="M8 18 h32" stroke="url(#mag-indigo)" stroke-width="4" stroke-linecap="round"/><path d="M8 18 l-5 10 h12z" fill="url(#mag-mint)"/><path d="M40 18 l-5 10 h12z" fill="url(#mag-gold)"/><circle cx="24" cy="8" r="4" fill="url(#mag-gold)"/>',
    globe: '<circle cx="24" cy="24" r="18" fill="url(#mag-sky)"/><path d="M6 24 h36 M24 6 c-7 6 -7 30 0 36 c7 -6 7 -30 0 -36z" stroke="#fff" stroke-width="2.6" fill="none" opacity=".85"/><ellipse cx="15" cy="14" rx="6" ry="3" fill="#fff" opacity=".35"/>',
    share: '<circle cx="12" cy="24" r="5.5" fill="url(#mag-indigo)"/><circle cx="36" cy="11" r="5.5" fill="url(#mag-sky)"/><circle cx="36" cy="37" r="5.5" fill="url(#mag-mint)"/><path d="M16.5 21.5 L31.5 13.5 M16.5 26.5 L31.5 34.5" stroke="#94a3b8" stroke-width="3.4" stroke-linecap="round"/>',
    plus: '<circle cx="24" cy="24" r="18" fill="url(#mag-mint)"/><path d="M24 14 v20 M14 24 h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'
  };
  function ic(name) {
    var body = ICON_PATHS[name] || ICON_PATHS.sparkle;
    return '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  function injectIcons(root) {
    var els = (root || document).querySelectorAll('[data-ic]');
    for (var i = 0; i < els.length; i++) {
      els[i].innerHTML = ic(els[i].getAttribute('data-ic'));
    }
  }

  /* ============================================================
     상태 · 예시 데이터
     ============================================================ */
  function courseFromTemplate(t) {
    return {
      title: t.title, tagline: t.tagline, field: t.field, level: t.level,
      lessons: (t.lessons || []).map(function (l) {
        return { id: uid('ls'), title: l.title, points: (l.points || []).slice(0, 3), mission: l.mission || '', minutes: num(l.minutes, 5) };
      })
    };
  }
  function quizFromTemplate(t) {
    return {
      passScore: 80,
      questions: (t.questions || []).map(function (q) {
        return { id: uid('q'), type: q.type === 'multi' ? 'multi' : 'single', text: q.text, options: (q.options || []).slice(), answer: (q.answer || []).slice() };
      })
    };
  }
  function simFromPreset(p) {
    var out = {};
    SIM_KEYS.forEach(function (k) { out[k] = num(p[k], 0); });
    return out;
  }
  function defaultState() {
    var tpl = D.templates[0];
    return {
      version: 1,
      fontLevel: 0,
      templateId: tpl.id,
      course: courseFromTemplate(tpl),
      quiz: quizFromTemplate(tpl),
      previewDone: {},
      certs: [],
      certSeq: 1,
      pendingCertNo: '',
      talent: clone(D.talentSample || []),
      requests: [],
      lastAttempt: null,
      sim: simFromPreset(D.simPresets.basic),
      talentFilter: 'all',
      draft: null
    };
  }
  function migrate(s) {
    var d = defaultState();
    var out = {};
    Object.keys(d).forEach(function (k) { out[k] = s[k] !== undefined && s[k] !== null ? s[k] : d[k]; });
    if (!out.course || typeof out.course !== 'object' || !Array.isArray(out.course.lessons)) out.course = d.course;
    if (!out.quiz || typeof out.quiz !== 'object' || !Array.isArray(out.quiz.questions)) out.quiz = d.quiz;
    out.quiz.passScore = clamp(num(out.quiz.passScore, 80), 0, 100);
    out.quiz.questions = out.quiz.questions.map(function (q) {
      q.options = Array.isArray(q.options) ? q.options : ['', ''];
      q.answer = Array.isArray(q.answer) ? q.answer.filter(function (i) { return typeof i === 'number' && i >= 0 && i < q.options.length; }) : [];
      q.type = q.type === 'multi' ? 'multi' : 'single';
      if (q.type === 'single' && q.answer.length > 1) q.answer = [q.answer[0]];
      return q;
    });
    out.course.lessons = out.course.lessons.map(function (l) {
      l.points = Array.isArray(l.points) ? l.points : [];
      while (l.points.length < 3) l.points.push('');
      l.points = l.points.slice(0, 3);
      l.minutes = num(l.minutes, 5);
      return l;
    });
    if (!Array.isArray(out.certs)) out.certs = [];
    if (!Array.isArray(out.talent) || !out.talent.length) out.talent = d.talent;
    if (!Array.isArray(out.requests)) out.requests = [];
    if (!out.sim || typeof out.sim !== 'object') out.sim = d.sim;
    SIM_KEYS.forEach(function (k) { out.sim[k] = num(out.sim[k], d.sim[k]); });
    out.previewDone = (out.previewDone && typeof out.previewDone === 'object') ? out.previewDone : {};
    if (out.fontLevel !== 1 && out.fontLevel !== 2) out.fontLevel = 0;
    if (['all'].indexOf(out.talentFilter) < 0 && (D.fields || []).indexOf(out.talentFilter) < 0) out.talentFilter = 'all';
    return out;
  }
  function loadState() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') return defaultState();
    return migrate(s);
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간 부족 등은 조용히 무시 */ }
  }
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 250);
  }

  /* ============================================================
     탭 · 모달
     ============================================================ */
  function buildTabbar() {
    var nav = document.getElementById('tabbar');
    if (!nav) return;
    nav.innerHTML = TABS.map(function (t) {
      return '<button type="button" class="tab-btn' + (t.id === currentTab ? ' active' : '') + '" role="tab" data-tab="' + t.id + '" aria-selected="' + (t.id === currentTab) + '">' +
        '<span class="tb-ic">' + ic(t.icon) + '</span><span class="tb-tx">' + esc(t.label) + '</span></button>';
    }).join('');
  }
  function showTab(id, noScroll) {
    var ok = false;
    TABS.forEach(function (t) { if (t.id === id) ok = true; });
    if (!ok) id = 'dashboard';
    currentTab = id;
    var btns = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === id;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var panels = document.querySelectorAll('.tab-panel');
    for (var j = 0; j < panels.length; j++) panels[j].classList.toggle('active', panels[j].getAttribute('data-panel') === id);
    if (id === 'dashboard') renderDashboard();
    else if (id === 'builder') renderBuilder();
    else if (id === 'quiz') renderQuiz();
    else if (id === 'cert') { renderCertList(); drawCertPreview(); }
    else if (id === 'match') { renderTalent(); renderRequests(); fillExpertSelect(); }
    else if (id === 'sim') { syncSimInputs(); renderSimOutputs(); }
    else if (id === 'bench') renderBench();
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
    if (!noScroll) { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } }
  }
  function openModal(title, bodyHtml, actions) {
    modalActions = actions || [];
    document.getElementById('modalTitle').textContent = title;
    var body = document.getElementById('modalBody');
    var html = bodyHtml || '';
    if (modalActions.length) {
      html += '<div class="modal-actions">' + modalActions.map(function (a, i) {
        return '<button type="button" class="btn ' + (a.cls || 'ghost') + '" data-modal-btn="' + i + '">' + esc(a.label) + '</button>';
      }).join('') + '</div>';
    }
    body.innerHTML = html;
    document.getElementById('maModal').hidden = false;
  }
  function closeModal() {
    document.getElementById('maModal').hidden = true;
    modalActions = [];
  }

  /* ============================================================
     1) 스튜디오 대시보드
     ============================================================ */
  function courseMinutes() {
    var t = 0;
    S.course.lessons.forEach(function (l) { t += num(l.minutes, 0); });
    return t;
  }
  function simCalc(sim) {
    var visitors = num(sim.visitors), sr = num(sim.startRate) / 100, fr = num(sim.finishRate) / 100,
      pr = num(sim.passRate) / 100, cc = num(sim.certConv) / 100, mc = num(sim.matchConv) / 100,
      fee = num(sim.feeRate) / 100, g = num(sim.growth) / 100, cost = num(sim.cost),
      certPrice = num(sim.certPrice), matchPrice = num(sim.matchPrice);
    var months = [];
    for (var m = 1; m <= 6; m++) {
      var v = visitors * Math.pow(1 + g, m - 1);
      if (v < 0) v = 0;
      var starters = v * sr, completers = starters * fr, passers = completers * pr,
        certified = passers * cc, matches = certified * mc;
      var certRev = certified * certPrice, matchGmv = matches * matchPrice, matchFee = matchGmv * fee;
      var revenue = certRev + matchFee, net = revenue - cost;
      months.push({ m: m, v: v, starters: starters, completers: completers, passers: passers, certified: certified, matches: matches, certRev: certRev, matchGmv: matchGmv, matchFee: matchFee, revenue: revenue, net: net });
    }
    var total6 = 0;
    months.forEach(function (x) { total6 += x.net; });
    return { months: months, m1: months[0], m6: months[5], total6: total6 };
  }
  function renderDashboard() {
    var d = document.getElementById('dashDateLabel');
    if (d) d.textContent = todayKo();
    var qn = S.quiz.questions.length;
    var certN = S.certs.length;
    var reqN = S.requests.length;
    var matchedN = S.requests.filter(function (r) { return r.status === '매칭 완료' || r.status === '정산 완료'; }).length;
    var la = S.lastAttempt;
    var kp = '';
    kp += '<div class="kpi tone-violet"><div class="kpi-ic">' + ic('book') + '</div><div class="kpi-label">무료 미니 코스</div><div class="kpi-num">' + S.course.lessons.length + '강 <small>· ' + courseMinutes() + '분</small></div><div class="kpi-sub">' + esc(S.course.field) + ' · ' + esc(S.course.level) + '</div></div>';
    kp += '<div class="kpi tone-sky"><div class="kpi-ic">' + ic('target') + '</div><div class="kpi-label">퀴즈 · 합격선</div><div class="kpi-num">' + qn + '문항 <small>· ' + num(S.quiz.passScore, 80) + '점</small></div><div class="kpi-sub">' + (la ? '최근 응시 ' + esc(la.name) + ' · ' + la.score + '점 ' + (la.passed ? '합격' : '불합격') : '학습자 응시 기록 없음') + '</div></div>';
    kp += '<div class="kpi tone-gold"><div class="kpi-ic">' + ic('medal') + '</div><div class="kpi-label">발급된 인증 배지</div><div class="kpi-num">' + certN + '장</div><div class="kpi-sub">' + (certN ? '최근: ' + esc(S.certs[0].name) + ' · ' + esc(shortTitle(S.certs[0].course, 16)) : '아직 발급 전 — 수료증 탭에서 발급') + '</div></div>';
    kp += '<div class="kpi tone-mint"><div class="kpi-ic">' + ic('handshake') + '</div><div class="kpi-label">유료 매칭 의뢰</div><div class="kpi-num">' + reqN + '건</div><div class="kpi-sub">매칭·정산 완료 ' + matchedN + '건</div></div>';
    document.getElementById('dashKpis').innerHTML = kp;

    var c = simCalc(S.sim);
    var m1 = c.m1;
    var step1 = m1.starters, step2 = m1.passers, step3 = m1.certified, step4 = m1.matches;
    var r1 = m1.v > 0 ? (step1 / m1.v * 100) : 0;
    var r2 = step1 > 0 ? (step2 / step1 * 100) : 0;
    var r3 = step2 > 0 ? (step3 / step2 * 100) : 0;
    var r4 = step3 > 0 ? (step4 / step3 * 100) : 0;
    var funnelHtml = ''
      + '<div class="funnel-step f1"><div class="fs-label">' + ic('globe') + ' ① 무료 수강 시작</div><div class="fs-num">' + fmtCnt(step1) + '<small>명/월</small></div><span class="fs-rate">시작률 ' + pctTxt(r1) + ' (유입 ' + fmtCnt(m1.v) + '명)</span></div>'
      + '<div class="funnel-step f2"><div class="fs-label">' + ic('target') + ' ② 퀴즈 통과</div><div class="fs-num">' + fmtCnt(step2) + '<small>명/월</small></div><span class="fs-rate">수강→합격 ' + pctTxt(r2) + '</span></div>'
      + '<div class="funnel-step f3"><div class="fs-label">' + ic('medal') + ' ③ 인증 배지 발급</div><div class="fs-num">' + fmtCnt(step3) + '<small>명/월</small></div><span class="fs-rate">합격→인증 전환 ' + pctTxt(r3) + '</span></div>'
      + '<div class="funnel-step f4"><div class="fs-label">' + ic('handshake') + ' ④ 유료 매칭 전환</div><div class="fs-num">' + fmtCnt(step4) + '<small>건/월</small></div><span class="fs-rate">인증→매칭 ' + pctTxt(r4) + '</span></div>';
    document.getElementById('dashFunnel').innerHTML = funnelHtml;
    var totalConv = step1 > 0 ? (step4 / step1 * 100) : 0;
    document.getElementById('dashFunnelNote').innerHTML = '월 무료 유입 <b>' + fmtCnt(m1.v) + '명</b> 기준 1개월차 가정입니다. 무료 수강 → 유료 매칭 전체 전환율 <b>' + pctTxt(totalConv) + '</b> · 1개월차 순수익 <b>' + won(m1.net) + '</b>. <button type="button" class="btn small ghost" data-goto="sim" style="margin-left:4px">수익 시뮬레이터에서 조정 →</button>';

    var checks = [
      { ok: S.course.lessons.length >= 3 && !!String(S.course.title || '').trim(), text: '무료 미니 코스 3강 이상 만들기', go: 'builder' },
      { ok: qn >= 3, text: '퀴즈 문항 3개 이상 + 합격선 설정', go: 'quiz' },
      { ok: !!la, text: '학습자 모드로 실전 응시 1회', go: 'quiz' },
      { ok: certN > 0, text: '수료증 · 인증 배지 1장 발급', go: 'cert' },
      { ok: reqN > 0, text: '매칭 의뢰 1건 등록', go: 'match' }
    ];
    var doneN = 0;
    var chHtml = checks.map(function (ck) {
      if (ck.ok) doneN++;
      return '<button type="button" class="cl-item' + (ck.ok ? ' done' : '') + '" data-goto="' + ck.go + '">' +
        '<span class="cl-ic">' + ic(ck.ok ? 'check' : 'target') + '</span><span>' + esc(ck.text) + '</span><span class="cl-go">' + (ck.ok ? '완료 ✓' : '하러 가기 →') + '</span></button>';
    }).join('');
    document.getElementById('dashChecklist').innerHTML = chHtml;
    document.getElementById('dashCheckCount').textContent = doneN + ' / ' + checks.length + ' 완료';

    var ev = [];
    S.certs.forEach(function (x) { ev.push({ ts: x.ts || 0, title: '🏅 수료증 발급 — ' + x.name, meta: x.no + ' · ' + fmtDateKo(x.date) }); });
    S.requests.forEach(function (x) { ev.push({ ts: x.ts || 0, title: '🤝 매칭 의뢰 — ' + x.client, meta: x.field + ' · ' + x.status + ' · 예산 ' + x.budget }); });
    if (la) ev.push({ ts: la.ts || 0, title: '🎯 실전 평가 — ' + la.name + ' ' + la.score + '점 ' + (la.passed ? '합격' : '불합격'), meta: (la.courseTitle || '') + ' · ' + (la.date || '') });
    ev.sort(function (a, b) { return b.ts - a.ts; });
    var recEl = document.getElementById('dashRecent');
    if (!ev.length) {
      recEl.innerHTML = '<div class="empty"><div class="empty-ic">' + ic('sparkle') + '</div><b>아직 활동이 없어요.</b><p>퀴즈에 응시하고 수료증을 발급하면 여기에 기록됩니다.</p><button type="button" class="btn small primary" data-goto="quiz">퀴즈 응시하러 가기</button></div>';
    } else {
      recEl.innerHTML = ev.slice(0, 5).map(function (e) {
        return '<div class="mini-item"><div class="mini-main"><div class="mini-title">' + esc(e.title) + '</div><div class="mini-meta">' + esc(e.meta) + '</div></div></div>';
      }).join('');
    }

    document.getElementById('tplGrid').innerHTML = (D.templates || []).map(function (t) {
      var mins = 0; (t.lessons || []).forEach(function (l) { mins += num(l.minutes, 0); });
      var active = S.templateId === t.id && S.course.title === t.title;
      return '<article class="tpl-card">' +
        '<div class="tpl-top"><span class="tpl-ic c-' + esc(t.color) + '">' + ic(t.icon) + '</span><div><div class="tpl-name">' + esc(t.name) + '</div><div class="tpl-sub">원클릭 템플릿 · 예시 데이터</div></div></div>' +
        '<div class="tpl-aud">' + esc(t.audience) + '</div>' +
        '<div class="tpl-meta"><span class="badge soft">' + (t.lessons || []).length + '강 · ' + (t.questions || []).length + '문항</span><span class="badge gold">' + mins + '분</span>' + (active ? '<span class="badge mint">적용 중</span>' : '') + '</div>' +
        '<button type="button" class="btn small ' + (active ? 'ghost' : 'primary') + ' tpl-use" data-tpl="' + esc(t.id) + '">' + (active ? '다시 불러오기' : '이 템플릿 불러오기') + '</button>' +
        '</article>';
    }).join('');
  }
  function loadTemplate(id) {
    var t = null;
    (D.templates || []).forEach(function (x) { if (x.id === id) t = x; });
    if (!t) return;
    openModal('템플릿 불러오기 — ' + t.name,
      '<p>현재 코스 <b>' + esc(S.course.title) + '</b>(' + S.course.lessons.length + '강)와 퀴즈 <b>' + S.quiz.questions.length + '문항</b>이 아래 템플릿으로 바뀝니다.</p>' +
      '<p>· 코스명: <b>' + esc(t.title) + '</b><br>· 레슨: ' + (t.lessons || []).length + '강 · 퀴즈: ' + (t.questions || []).length + '문항 · 합격선 80점<br>· 예시 템플릿이며, 불러온 뒤 자유롭게 고칠 수 있습니다.</p>' +
      '<p class="hint">인재 4명·수료증 발급 이력·매칭 의뢰·시뮬레이터 값은 그대로 유지됩니다.</p>',
      [
        { label: '취소', cls: 'ghost' },
        { label: '불러오기', cls: 'primary', onClick: function () {
          S.templateId = t.id;
          S.course = courseFromTemplate(t);
          S.quiz = quizFromTemplate(t);
          S.previewDone = {};
          exam = { mode: 'idle', name: '', result: null };
          save();
          syncBuilderForm();
          renderBuilder();
          renderDashboard();
          renderQuiz();
          showToast('「' + t.name + '」 템플릿을 불러왔습니다');
        } }
      ]);
  }

  /* ============================================================
     2) 무료 미니 코스 빌더
     ============================================================ */
  function fillFieldSelect(sel, value) {
    if (!sel) return;
    sel.innerHTML = (D.fields || []).map(function (f) { return '<option value="' + esc(f) + '">' + esc(f) + '</option>'; }).join('');
    if (value && (D.fields || []).indexOf(value) >= 0) sel.value = value;
  }
  function syncBuilderForm() {
    var t = document.getElementById('courseTitle'); if (t) t.value = S.course.title || '';
    var g = document.getElementById('courseTagline'); if (g) g.value = S.course.tagline || '';
    fillFieldSelect(document.getElementById('courseField'), S.course.field);
    var lv = document.getElementById('courseLevel'); if (lv) lv.value = S.course.level || '입문';
  }
  function lessonItemHtml(l, idx, total) {
    var p = l.points || ['', '', ''];
    return '<article class="lesson-item" data-lid="' + l.id + '">' +
      '<div class="lesson-head">' +
        '<span class="lesson-no">' + (idx + 1) + '강</span>' +
        '<input type="text" class="lesson-title" data-l-field="title" data-lid="' + l.id + '" value="' + esc(l.title) + '" maxlength="70" placeholder="레슨 제목" aria-label="' + (idx + 1) + '강 제목">' +
        '<div class="lesson-tools">' +
          '<button type="button" data-l-action="up" data-lid="' + l.id + '" aria-label="위로 이동"' + (idx === 0 ? ' disabled' : '') + '>▲</button>' +
          '<button type="button" data-l-action="down" data-lid="' + l.id + '" aria-label="아래로 이동"' + (idx === total - 1 ? ' disabled' : '') + '>▼</button>' +
          '<button type="button" data-l-action="del" data-lid="' + l.id + '" aria-label="레슨 삭제">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="lesson-body">' +
        '<div class="field lesson-points"><span>핵심 3줄</span>' +
          '<input type="text" data-l-field="p0" data-lid="' + l.id + '" value="' + esc(p[0] || '') + '" maxlength="60" placeholder="핵심 1">' +
          '<input type="text" data-l-field="p1" data-lid="' + l.id + '" value="' + esc(p[1] || '') + '" maxlength="60" placeholder="핵심 2">' +
          '<input type="text" data-l-field="p2" data-lid="' + l.id + '" value="' + esc(p[2] || '') + '" maxlength="60" placeholder="핵심 3">' +
        '</div>' +
        '<div class="field"><span>실습 미션</span><input type="text" data-l-field="mission" data-lid="' + l.id + '" value="' + esc(l.mission || '') + '" maxlength="100" placeholder="예: 오늘 배운 기능으로 1개 만들어 보기"></div>' +
        '<label class="field minutes"><span>소요(분)</span><input type="number" min="1" max="120" data-l-field="minutes" data-lid="' + l.id + '" value="' + num(l.minutes, 5) + '"></label>' +
      '</div>' +
      '</article>';
  }
  function getLesson(id) {
    for (var i = 0; i < S.course.lessons.length; i++) if (S.course.lessons[i].id === id) return S.course.lessons[i];
    return null;
  }
  function renderBuilder() {
    syncBuilderForm();
    var n = S.course.lessons.length, mins = courseMinutes();
    document.getElementById('builderCount').textContent = n + '강 · ' + mins + '분';
    var hint = document.getElementById('lessonHint');
    if (hint) hint.textContent = n < 3 ? '3강 이상 권장 (현재 ' + n + '강)' : (n > 5 ? '3~5강 권장 (현재 ' + n + '강)' : '3~5강 알맞아요 · 총 ' + mins + '분');
    var list = document.getElementById('lessonList');
    if (!n) {
      list.innerHTML = '<div class="empty"><div class="empty-ic">' + ic('book') + '</div><b>레슨이 없어요.</b><p>[＋ 레슨 추가]로 첫 무료 미니 레슨을 만들어 보세요.</p></div>';
    } else {
      list.innerHTML = S.course.lessons.map(function (l, i) { return lessonItemHtml(l, i, n); }).join('');
    }
    renderPreview();
  }
  function renderPreview() {
    var box = document.getElementById('learnerPreview');
    if (!box) return;
    var n = S.course.lessons.length;
    var done = 0;
    S.course.lessons.forEach(function (l) { if (S.previewDone[l.id]) done++; });
    var pctv = n ? Math.round(done / n * 100) : 0;
    document.getElementById('previewProgBadge').textContent = done + '/' + n + ' 완료';
    var html = '';
    html += '<div class="lp-course-name">' + esc(S.course.title || '코스명을 입력하세요') + '</div>';
    html += '<div class="lp-tagline">' + esc(S.course.tagline || '한줄 소개를 입력하면 여기에 보입니다.') + '</div>';
    html += '<div class="lp-chips"><span class="badge soft">' + esc(S.course.field || '분야') + '</span><span class="badge soft">' + esc(S.course.level || '입문') + '</span><span class="badge gold">무료 · ' + n + '강 · ' + courseMinutes() + '분</span></div>';
    html += '<div class="lp-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pctv + '"><span style="width:' + pctv + '%"></span></div>';
    html += '<div class="lp-progress-label">학습 진행 ' + done + ' / ' + n + '강 (' + pctv + '%)</div>';
    if (!n) {
      html += '<div class="empty"><b>미리보기할 레슨이 없어요.</b><p>왼쪽에서 레슨을 추가해 주세요.</p></div>';
    } else {
      html += '<div class="lp-lessons">' + S.course.lessons.map(function (l, i) {
        var isDone = !!S.previewDone[l.id];
        var pts = (l.points || []).filter(function (x) { return String(x || '').trim(); });
        return '<div class="lp-lesson' + (isDone ? ' done' : '') + '">' +
          '<div class="lp-l-head"><span class="lp-l-no">' + (isDone ? '✓' : (i + 1)) + '</span><span>' + esc(l.title || '제목 없는 레슨') + '</span><span class="lp-l-time">' + num(l.minutes, 0) + '분</span></div>' +
          (pts.length ? '<ul class="lp-bullets">' + pts.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
          (l.mission ? '<div class="lp-mission">🛠 실습 미션: ' + esc(l.mission) + '</div>' : '') +
          '<button type="button" class="btn small ' + (isDone ? 'ghost' : 'primary') + ' lp-toggle" data-pv-toggle="' + l.id + '">' + (isDone ? '완료 취소' : '이 강의 완료 체크') + '</button>' +
          '</div>';
      }).join('') + '</div>';
      if (done === n && n > 0) {
        html += '<div class="lp-cta"><button type="button" class="btn primary big" data-goto="quiz">🎯 미니 코스 완료! 퀴즈 도전하기 →</button></div>';
      } else {
        html += '<p class="hint">모든 강의를 완료 체크하면 퀴즈 도전 버튼이 나타납니다.</p>';
      }
    }
    box.innerHTML = html;
  }
  function addLesson() {
    S.course.lessons.push({ id: uid('ls'), title: '', points: ['', '', ''], mission: '', minutes: 5 });
    save();
    renderBuilder();
    var inputs = document.querySelectorAll('#lessonList .lesson-title');
    if (inputs.length) inputs[inputs.length - 1].focus();
    showToast('레슨을 추가했습니다 — 제목과 핵심 3줄을 채워 주세요');
  }

  /* ============================================================
     3) 퀴즈·실전 평가
     ============================================================ */
  function getQuestion(id) {
    for (var i = 0; i < S.quiz.questions.length; i++) if (S.quiz.questions[i].id === id) return S.quiz.questions[i];
    return null;
  }
  function questionHtml(q, qi) {
    var isMulti = q.type === 'multi';
    var opts = q.options.map(function (o, oi) {
      var checked = (q.answer || []).indexOf(oi) >= 0 ? ' checked' : '';
      var mark = isMulti
        ? '<input type="checkbox" data-q-correct data-qid="' + q.id + '" data-oi="' + oi + '"' + checked + ' aria-label="보기 ' + (oi + 1) + ' 정답">'
        : '<input type="radio" name="ans-' + q.id + '" data-q-correct data-qid="' + q.id + '" data-oi="' + oi + '"' + checked + ' aria-label="보기 ' + (oi + 1) + ' 정답">';
      return '<div class="q-opt"><label class="q-mark" title="정답으로 표시">' + mark + '</label>' +
        '<input type="text" class="q-opt-text" data-q-field="opt" data-qid="' + q.id + '" data-oi="' + oi + '" value="' + esc(o) + '" maxlength="70" placeholder="보기 ' + (oi + 1) + '">' +
        (q.options.length > 2 ? '<button type="button" class="q-opt-del" data-q-action="delOpt" data-qid="' + q.id + '" data-oi="' + oi + '" aria-label="보기 삭제">✕</button>' : '') +
        '</div>';
    }).join('');
    return '<article class="q-item" data-qid="' + q.id + '">' +
      '<div class="q-head"><span class="q-no">Q' + (qi + 1) + '</span><span class="badge ' + (isMulti ? 'soft' : 'gold') + '">' + (isMulti ? '체크형 · 복수' : '객관식 · 1개') + '</span>' +
      '<span class="q-type-note">' + (isMulti ? '정답을 모두 골라야 정답' : '정답 1개') + '</span>' +
      '<button type="button" class="q-del" data-q-action="delQ" data-qid="' + q.id + '">✕ 삭제</button></div>' +
      '<input type="text" class="q-text" data-q-field="text" data-qid="' + q.id + '" value="' + esc(q.text) + '" maxlength="140" placeholder="문항 질문을 입력하세요">' +
      '<p class="q-correct-hint">보기 왼쪽 ' + (isMulti ? '체크박스' : '라디오 버튼') + '으로 정답을 표시하세요.</p>' +
      '<div class="q-options">' + opts + '</div>' +
      '<button type="button" class="btn small ghost q-add-opt" data-q-action="addOpt" data-qid="' + q.id + '">＋ 보기 추가</button>' +
      '</article>';
  }
  function renderQuizBuilder() {
    var qn = S.quiz.questions.length;
    var el = document.getElementById('quizBuilder');
    if (!qn) {
      el.innerHTML = '<div class="empty"><div class="empty-ic">' + ic('target') + '</div><b>문항이 없어요.</b><p>[＋ 객관식 1개] 또는 [＋ 체크형(복수)]로 첫 문항을 만드세요.</p></div>';
    } else {
      el.innerHTML = S.quiz.questions.map(function (q, i) { return questionHtml(q, i); }).join('');
    }
    var per = qn ? (100 / qn) : 0;
    document.getElementById('quizMeta').textContent = qn + '문항 · 100점 만점 · 합격 ' + num(S.quiz.passScore, 80) + '점 · 문항당 ' + (Math.round(per * 10) / 10) + '점';
    var ps = document.getElementById('passScore');
    if (ps && document.activeElement !== ps) ps.value = num(S.quiz.passScore, 80);
  }
  function renderQuiz() {
    renderQuizBuilder();
    if (!(exam.mode === 'taking' && document.getElementById('examForm'))) renderExam();
    else setExamBadge();
  }
  function setExamBadge() {
    var b = document.getElementById('examBadge');
    if (!b) return;
    if (exam.mode === 'taking') { b.textContent = '응시 중'; b.className = 'badge gold'; }
    else if (exam.mode === 'result' && exam.result) { b.textContent = exam.result.passed ? '합격' : '불합격'; b.className = 'badge ' + (exam.result.passed ? 'mint' : 'coral'); }
    else { b.textContent = '대기'; b.className = 'badge mint'; }
  }
  function renderExam() {
    var area = document.getElementById('examArea');
    if (!area) return;
    setExamBadge();
    var qs = S.quiz.questions;
    var passScore = num(S.quiz.passScore, 80);
    if (exam.mode === 'taking' && qs.length) {
      area.innerHTML = '<form id="examForm" autocomplete="off">' +
        '<div class="mini-summary"><b>' + esc(exam.name || '학습자') + '</b> · ' + qs.length + '문항 · 합격선 ' + passScore + '점 · 100점 만점</div>' +
        qs.map(function (q, i) {
          var isMulti = q.type === 'multi';
          return '<div class="exam-q"><div class="exam-q-t"><span class="eq-no">Q' + (i + 1) + '.</span><span>' + esc(q.text) + '</span></div>' +
            '<div class="exam-opts">' + q.options.map(function (o, oi) {
              return '<label class="exam-opt"><input type="' + (isMulti ? 'checkbox' : 'radio') + '" name="eq-' + q.id + '" data-eq-oi="' + oi + '" data-eq-qid="' + q.id + '"><span>' + esc(o) + '</span></label>';
            }).join('') + '</div>' + (isMulti ? '<p class="hint">※ 정답을 모두 골라야 정답입니다.</p>' : '') + '</div>';
        }).join('') +
        '<div class="row-actions"><button type="button" class="btn primary big" id="btnGradeExam">📝 제출하고 채점하기</button><button type="button" class="btn ghost" id="btnExamCancel">응시 취소</button></div>' +
        '</form>';
      return;
    }
    if (exam.mode === 'result' && exam.result) {
      var r = exam.result;
      var rv = r.review.map(function (rvw, i) {
        var gotTxt = rvw.got.length ? rvw.got.map(function (x) { return '“' + esc(rvw.q.options[x] || '') + '”'; }).join(', ') : '(무응답)';
        var ansTxt = rvw.ans.map(function (x) { return '“' + esc(rvw.q.options[x] || '') + '”'; }).join(', ');
        return '<div class="rv-item ' + (rvw.ok ? 'ok' : 'no') + '"><b>Q' + (i + 1) + '. ' + (rvw.ok ? '✓ 정답' : '✕ 오답') + '</b> — ' + esc(rvw.q.text) + '<br>내 답: ' + gotTxt + (rvw.ok ? '' : '<br>정답: ' + ansTxt) + '</div>';
      }).join('');
      area.innerHTML = '<div class="exam-result' + (r.passed ? '' : ' fail') + '">' +
        '<div class="exam-score-row"><span class="exam-score">' + r.score + '점</span><span class="exam-badge">' + (r.passed ? '🏅 합격 — 수료증 발급 가능' : '아쉽지만 불합격') + '</span></div>' +
        '<p class="exam-note" style="margin-top:6px"><b>' + esc(r.name) + '</b> · ' + r.correct + ' / ' + r.total + '문항 정답 · 합격선 ' + passScore + '점 · ' + (r.passed ? '합격선을 ' + (r.score - passScore) + '점 넘었습니다.' : '합격선까지 ' + (passScore - r.score) + '점 부족합니다.') + '</p>' +
        '<div class="row-actions">' + (r.passed ? '<button type="button" class="btn primary big" id="btnExamToCert">🏅 수료증 발급 받으러 가기 →</button>' : '') +
        '<button type="button" class="btn ghost" id="btnExamRetry">다시 응시하기</button></div>' +
        '<div class="exam-review">' + rv + '</div>' +
        '</div>';
      return;
    }
    var la = S.lastAttempt;
    var lastHtml = la ? '<div class="mini-item" style="margin-top:8px"><div class="mini-main"><div class="mini-title">최근 응시: ' + esc(la.name) + ' · ' + la.score + '점 · ' + (la.passed ? '합격' : '불합격') + '</div><div class="mini-meta">' + esc(la.courseTitle || '') + ' · ' + esc(la.date || '') + ' · ' + la.correct + '/' + la.total + '문항</div></div>' + (la.passed ? '<div class="mini-actions"><button type="button" class="btn small primary" id="btnLastToCert">수료증 불러오기</button></div>' : '') + '</div>' : '';
    area.innerHTML = '<div class="exam-name-row">' +
      '<label class="field"><span>학습자 이름</span><input type="text" id="examName" maxlength="20" value="' + esc((la && la.name) || '') + '" placeholder="예: 홍길동"></label>' +
      '<p class="exam-note">현재 코스: <b>' + esc(S.course.title) + '</b> · <b>' + qs.length + '문항</b> · 합격선 <b>' + passScore + '점</b>.<br>이름을 넣고 [시험 시작]을 누르면 학습자 모드로 실제 응시합니다. 제출하면 즉시 채점해 합격 여부를 판정합니다.</p>' +
      '<div class="row-actions"><button type="button" class="btn primary big" id="btnStartExam"><span class="btn-ic">' + ic('target') + '</span> 시험 시작</button></div>' +
      '</div>' + lastHtml;
  }
  function validateQuizForExam() {
    var qs = S.quiz.questions;
    if (!qs.length) return '문항이 없습니다. 문항을 1개 이상 추가하세요.';
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i];
      if (!String(q.text || '').trim()) return 'Q' + (i + 1) + ' 질문이 비어 있습니다.';
      if (q.options.length < 2) return 'Q' + (i + 1) + ' 보기가 2개 이상 필요합니다.';
      for (var j = 0; j < q.options.length; j++) if (!String(q.options[j] || '').trim()) return 'Q' + (i + 1) + ' 보기 ' + (j + 1) + '가 비어 있습니다.';
      if (!q.answer || !q.answer.length) return 'Q' + (i + 1) + ' 정답을 표시해 주세요.';
    }
    return '';
  }
  function startExam() {
    var err = validateQuizForExam();
    if (err) { showToast(err); return; }
    var nameEl = document.getElementById('examName');
    var name = nameEl ? String(nameEl.value || '').trim() : '';
    if (!name) { showToast('학습자 이름을 입력해 주세요'); if (nameEl) nameEl.focus(); return; }
    exam = { mode: 'taking', name: name, result: null };
    renderExam();
    var card = document.getElementById('examCard');
    if (card && card.scrollIntoView) { try { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
  }
  function gradeExam() {
    var qs = S.quiz.questions;
    if (!qs.length) return;
    var correct = 0;
    var review = [];
    qs.forEach(function (q) {
      var got = [];
      var els = document.querySelectorAll('#examForm input[data-eq-qid="' + q.id + '"]');
      for (var i = 0; i < els.length; i++) if (els[i].checked) got.push(parseInt(els[i].getAttribute('data-eq-oi'), 10));
      got.sort(function (a, b) { return a - b; });
      var ans = (q.answer || []).slice().sort(function (a, b) { return a - b; });
      var ok = got.length === ans.length && got.every(function (v, k) { return v === ans[k]; });
      if (ok) correct++;
      review.push({ q: q, got: got, ans: ans, ok: ok });
    });
    var total = qs.length;
    var score = Math.round(correct / total * 100);
    var passScore = num(S.quiz.passScore, 80);
    var passed = score >= passScore;
    var res = { name: exam.name, score: score, passed: passed, correct: correct, total: total, review: review, passScore: passScore };
    exam.mode = 'result';
    exam.result = res;
    S.lastAttempt = { name: exam.name, score: score, passed: passed, correct: correct, total: total, date: todayStr(), ts: Date.now(), courseTitle: S.course.title };
    save();
    renderExam();
    renderDashboard();
    showToast(passed ? '합격! ' + score + '점 — 수료증을 발급할 수 있습니다' : score + '점 — 합격선 ' + passScore + '점, 다시 도전해 보세요');
  }
  function examToCert() {
    var la = S.lastAttempt;
    if (!la) { showToast('최근 합격 기록이 없습니다'); return; }
    fillCertFrom(la.name, S.course.title, la.score + '', la.date || todayStr(), true);
    showTab('cert');
    showToast('합격자 정보를 수료증 탭에 채웠습니다 — [수료증 발급]을 누르세요');
  }
  function addQuestion(type) {
    S.quiz.questions.push({ id: uid('q'), type: type, text: '', options: ['', '', ''], answer: [] });
    save();
    renderQuizBuilder();
    var inputs = document.querySelectorAll('#quizBuilder .q-text');
    if (inputs.length) inputs[inputs.length - 1].focus();
    showToast(type === 'multi' ? '체크형(복수 정답) 문항을 추가했습니다' : '객관식 문항을 추가했습니다');
  }

  /* ============================================================
     4) 디지털 수료증 · 인증 배지 발급기
     ============================================================ */
  function randChars(n, alphabet) {
    var out = '';
    var buf = new Uint32Array(n);
    var okCrypto = false;
    try {
      if (window.crypto && window.crypto.getRandomValues) { window.crypto.getRandomValues(buf); okCrypto = true; }
    } catch (e) { okCrypto = false; }
    for (var i = 0; i < n; i++) {
      var r = okCrypto ? buf[i] : Math.floor(Math.random() * 4294967296);
      out += alphabet.charAt(r % alphabet.length);
    }
    return out;
  }
  function checkChar(str) {
    var sum = 0;
    for (var i = 0; i < str.length; i++) sum = (sum * 31 + str.charCodeAt(i)) % 97;
    var alpha = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    return alpha.charAt(sum % alpha.length);
  }
  function genCertNo(dateStr) {
    var alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var d = String(dateStr || todayStr()).replace(/[^0-9]/g, '') || todayStr().replace(/-/g, '');
    for (var tries = 0; tries < 30; tries++) {
      var a = randChars(4, alpha);
      var b = randChars(3, alpha);
      var no = 'MA365-' + d + '-' + a + '-' + b + checkChar(d + a + b);
      var dup = false;
      for (var i = 0; i < S.certs.length; i++) if (S.certs[i].no === no) dup = true;
      if (!dup) return no;
    }
    return 'MA365-' + d + '-' + randChars(4, alpha) + '-' + randChars(4, alpha);
  }
  function ensurePendingCertNo(dateStr) {
    if (!S.pendingCertNo || (dateStr && S.pendingCertNo.split('-')[1] !== String(dateStr).replace(/-/g, ''))) {
      S.pendingCertNo = genCertNo(dateStr || todayStr());
    }
    return S.pendingCertNo;
  }
  function fillCertFrom(name, course, score, date, newCode) {
    var n = document.getElementById('certName'); if (n) n.value = name || '';
    var c = document.getElementById('certCourse'); if (c) c.value = course || '';
    var sc = document.getElementById('certScore'); if (sc) sc.value = score == null ? '' : score;
    var d = document.getElementById('certDate'); if (d) d.value = date || todayStr();
    if (newCode) S.pendingCertNo = genCertNo(date || todayStr());
    var no = document.getElementById('certNo'); if (no) no.value = ensurePendingCertNo(date || todayStr());
    saveSoon();
    updateCertBadges();
    drawCertPreview();
  }
  function certPreviewData() {
    var name = (document.getElementById('certName') || {}).value || '';
    var course = (document.getElementById('certCourse') || {}).value || '';
    var date = (document.getElementById('certDate') || {}).value || todayStr();
    var scoreRaw = (document.getElementById('certScore') || {}).value;
    var score = String(scoreRaw || '').trim() === '' ? null : clamp(num(scoreRaw), 0, 100);
    var no = (document.getElementById('certNo') || {}).value || ensurePendingCertNo(date);
    return { name: String(name).trim(), course: String(course).trim(), date: date, score: score, no: String(no).trim() };
  }
  function certExists(no) {
    for (var i = 0; i < S.certs.length; i++) if (S.certs[i].no === no) return S.certs[i];
    return null;
  }
  function updateCertBadges() {
    var data = certPreviewData();
    var issued = certExists(data.no);
    var st = document.getElementById('certStatusBadge');
    var pv = document.getElementById('certPreviewBadge');
    if (issued && issued.name === data.name && issued.course === data.course) {
      if (st) { st.textContent = '발급 완료'; st.className = 'badge mint'; }
      if (pv) { pv.textContent = '발급 완료 · ' + data.no; pv.className = 'badge mint'; }
    } else {
      if (st) { st.textContent = '미리보기'; st.className = 'badge soft'; }
      if (pv) { pv.textContent = '미리보기'; pv.className = 'badge gold'; }
    }
  }
  function drawCertPreview() {
    var data = certPreviewData();
    drawCertificate(document.getElementById('certCanvas'), data);
    drawBadge(document.getElementById('badgeCanvas'), data);
    var noEl = document.getElementById('certNo');
    if (noEl && !noEl.value) noEl.value = data.no;
    updateCertBadges();
  }
  function issueCert() {
    var data = certPreviewData();
    if (!data.name) { showToast('합격자 이름을 입력해 주세요'); var n = document.getElementById('certName'); if (n) n.focus(); return; }
    if (!data.course) { showToast('과정명을 입력해 주세요'); var c = document.getElementById('certCourse'); if (c) c.focus(); return; }
    var dup = certExists(data.no);
    if (dup) { showToast('이미 발급된 검증번호입니다 — [↻ 새 번호]를 눌러 새로 발급하세요'); return; }
    var cert = { id: uid('cert'), no: data.no, name: data.name, course: data.course, date: data.date, score: data.score, ts: Date.now() };
    S.certs.unshift(cert);
    S.certSeq = num(S.certSeq, 0) + 1;
    save();
    renderCertList();
    updateCertBadges();
    drawCertPreview();
    renderDashboard();
    showToast('🏅 수료증 발급 완료 · 검증번호 ' + cert.no);
  }
  function renderCertList() {
    var list = document.getElementById('certList');
    if (!list) return;
    var n = S.certs.length;
    document.getElementById('certCountLabel').textContent = '총 ' + n + '장';
    if (!n) {
      list.innerHTML = '<div class="empty"><div class="empty-ic">' + ic('medal') + '</div><b>아직 발급한 수료증이 없어요.</b><p>퀴즈에 합격한 이름과 과정명을 넣고 [수료증 발급]을 눌러 보세요.</p><button type="button" class="btn small primary" data-goto="quiz">퀴즈 응시하러 가기</button></div>';
      return;
    }
    list.innerHTML = S.certs.map(function (x) {
      return '<div class="mini-item"><div class="mini-main">' +
        '<div class="mini-title">🏅 ' + esc(x.name) + ' — ' + esc(x.course) + '</div>' +
        '<div class="mini-meta">' + esc(fmtDateKo(x.date)) + ' · ' + (x.score == null ? '점수 —' : x.score + '점') + ' · <span class="cert-code">' + esc(x.no) + '</span></div></div>' +
        '<div class="mini-actions">' +
        '<button type="button" class="btn small ghost" data-cert-act="load" data-id="' + x.id + '">불러오기</button>' +
        '<button type="button" class="btn small ghost" data-cert-act="png" data-id="' + x.id + '">PNG</button>' +
        '<button type="button" class="btn small ghost" data-cert-act="print" data-id="' + x.id + '">인쇄</button>' +
        '<button type="button" class="btn small danger" data-cert-act="del" data-id="' + x.id + '">삭제</button>' +
        '</div></div>';
    }).join('');
  }
  function loadCertToForm(cert) {
    fillCertFrom(cert.name, cert.course, cert.score == null ? '' : String(cert.score), cert.date, false);
    var no = document.getElementById('certNo'); if (no) no.value = cert.no;
    updateCertBadges();
    drawCertPreview();
  }
  function downloadCanvas(cv, filename) {
    try {
      var url = cv.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      showToast('PNG 저장을 시작했습니다 — ' + filename);
    } catch (e) {
      showToast('PNG 저장에 실패했습니다');
    }
  }
  function safeFile(s) { return String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40); }
  function downloadCertPng() {
    var data = certPreviewData();
    downloadCanvas(document.getElementById('certCanvas'), '수료증_' + safeFile(data.name || '합격자') + '_' + String(data.date).replace(/-/g, '') + '.png');
  }
  function downloadBadgePng() {
    var data = certPreviewData();
    downloadCanvas(document.getElementById('badgeCanvas'), '인증배지_' + safeFile(data.name || '합격자') + '_' + String(data.date).replace(/-/g, '') + '.png');
  }
  function printCert() {
    var cv = document.getElementById('certCanvas');
    var url = '';
    try { url = cv.toDataURL('image/png'); } catch (e) {}
    if (!url) { showToast('인쇄용 이미지를 만들지 못했습니다'); return; }
    var area = document.getElementById('printArea');
    area.innerHTML = '<img alt="수료증" src="' + url + '">';
    try { window.print(); } catch (e) {}
  }
  function verifyCert() {
    var input = document.getElementById('verifyInput');
    var box = document.getElementById('verifyResult');
    var q = String((input && input.value) || '').trim().toUpperCase();
    if (!q) { box.className = 'verify-result no'; box.textContent = '검증번호를 입력해 주세요.'; return; }
    var hit = null;
    S.certs.forEach(function (c) { if (String(c.no).toUpperCase() === q) hit = c; });
    if (hit) {
      box.className = 'verify-result ok';
      box.innerHTML = '✅ 유효한 수료증입니다.<br><b>' + esc(hit.name) + '</b> · ' + esc(hit.course) + ' · ' + esc(fmtDateKo(hit.date)) + (hit.score == null ? '' : ' · ' + hit.score + '점') + '<br><span class="cert-code">' + esc(hit.no) + '</span>';
    } else {
      box.className = 'verify-result no';
      box.innerHTML = '❌ 이 브라우저의 발급 기록에서 찾을 수 없습니다.<br>번호를 다시 확인하거나, 다른 기기에서 발급한 수료증인지 확인하세요(이 앱은 서버 검증이 없습니다).';
    }
  }

  /* ---------- 수료증 Canvas 그리기 ---------- */
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function starPath(ctx, cx, cy, spikes, outerR, innerR) {
    ctx.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var a = -Math.PI / 2 + i * Math.PI / spikes;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  function drawSpaced(ctx, text, x, y, spacing) {
    var chars = String(text).split('');
    var widths = [];
    var total = 0;
    var i;
    for (i = 0; i < chars.length; i++) { widths.push(ctx.measureText(chars[i]).width); total += widths[i]; }
    total += spacing * Math.max(0, chars.length - 1);
    var cx = x - total / 2;
    var prev = ctx.textAlign;
    ctx.textAlign = 'left';
    for (i = 0; i < chars.length; i++) { ctx.fillText(chars[i], cx, y); cx += widths[i] + spacing; }
    ctx.textAlign = prev;
  }
  function diamondShape(ctx, x, y, r, gold, inner) {
    ctx.save();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = inner;
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.45); ctx.lineTo(x + r * 0.45, y); ctx.lineTo(x, y + r * 0.45); ctx.lineTo(x - r * 0.45, y); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawEmblem(ctx, cx, cy, r, gold) {
    ctx.save();
    // 리본 꼬리
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + r * 0.55); ctx.lineTo(cx - 48, cy + r * 1.85); ctx.lineTo(cx - 24, cy + r * 1.64); ctx.lineTo(cx - 6, cy + r * 1.86); ctx.lineTo(cx - 6, cy + r * 0.72); ctx.closePath(); ctx.fill();
    var sg = ctx.createLinearGradient(cx, cy, cx + r, cy + r * 2);
    sg.addColorStop(0, '#60a5fa'); sg.addColorStop(.5, '#2563eb'); sg.addColorStop(1, '#172554');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy + r * 0.55); ctx.lineTo(cx + 48, cy + r * 1.85); ctx.lineTo(cx + 24, cy + r * 1.64); ctx.lineTo(cx + 6, cy + r * 1.86); ctx.lineTo(cx + 6, cy + r * 0.72); ctx.closePath(); ctx.fill();
    // 골드 링
    var rg = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    rg.addColorStop(0, '#fff8d6'); rg.addColorStop(.45, '#e8bb3e'); rg.addColorStop(1, '#a8730a');
    ctx.shadowColor = 'rgba(120,80,0,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    // 사파이어 필드
    var sp = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.32, r * 0.05, cx, cy, r * 0.78);
    sp.addColorStop(0, '#93c5fd'); sp.addColorStop(.45, '#2563eb'); sp.addColorStop(1, '#14265e');
    ctx.fillStyle = sp; ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.stroke();
    // 별
    ctx.fillStyle = '#ffffff'; starPath(ctx, cx, cy + r * 0.02, 5, r * 0.42, r * 0.17); ctx.fill();
    ctx.fillStyle = 'rgba(253,230,138,.95)'; starPath(ctx, cx, cy + r * 0.02, 5, r * 0.24, r * 0.1); ctx.fill();
    // 하이라이트
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.36, cy - r * 0.44, r * 0.24, r * 0.12, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawCertificate(cv, data) {
    if (!cv) return;
    var W = 1200, H = 849;
    var ctx = cv.getContext('2d');
    cv.width = W; cv.height = H;
    var KR = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif';
    var SERIF = '"Noto Serif KR","Noto Serif CJK KR","Batang","Nanum Myeongjo",' + KR;
    ctx.clearRect(0, 0, W, H);

    /* 배경 */
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffdf6'); bg.addColorStop(.42, '#ffffff'); bg.addColorStop(.78, '#f4f6ff'); bg.addColorStop(1, '#e8eefc');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    function blob(x, y, r, color, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = a; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    blob(150, 120, 260, '#c7d2fe', .55); blob(1080, 140, 240, '#bae6fd', .5);
    blob(1050, 760, 260, '#fde68a', .45); blob(160, 760, 220, '#a7f3d0', .42);

    /* 워터마크 엠블럼 */
    ctx.save();
    ctx.globalAlpha = 0.045;
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath(); ctx.arc(600, 452, 168, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; starPath(ctx, 600, 452, 5, 96, 40); ctx.fill();
    ctx.restore();

    /* 골드 프레임 */
    var gold = ctx.createLinearGradient(0, 0, W, H);
    gold.addColorStop(0, '#fbe7a2'); gold.addColorStop(.28, '#e2b23c'); gold.addColorStop(.5, '#fff3c4'); gold.addColorStop(.72, '#c98a0e'); gold.addColorStop(1, '#f2cf6a');
    ctx.save();
    ctx.shadowColor = 'rgba(120,80,0,.28)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.strokeStyle = gold; ctx.lineWidth = 20;
    rrect(ctx, 34, 34, W - 68, H - 68, 22); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(37,99,235,.55)'; ctx.lineWidth = 2.5;
    rrect(ctx, 62, 62, W - 124, H - 124, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(201,138,18,.45)'; ctx.lineWidth = 1.5;
    rrect(ctx, 72, 72, W - 144, H - 144, 8); ctx.stroke();

    /* 코너 장식 */
    diamondShape(ctx, 90, 90, 11, gold, '#1d4ed8');
    diamondShape(ctx, W - 90, 90, 11, gold, '#1d4ed8');
    diamondShape(ctx, 90, H - 90, 11, gold, '#1d4ed8');
    diamondShape(ctx, W - 90, H - 90, 11, gold, '#1d4ed8');

    /* 상단 엠블럼 */
    drawEmblem(ctx, 600, 140, 48, gold);

    /* 제목 */
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#a5760a'; ctx.font = '800 17px ' + KR;
    drawSpaced(ctx, 'CERTIFICATE OF COMPLETION', 600, 258, 5);
    ctx.save();
    ctx.shadowColor = 'rgba(29,78,216,.22)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    var tg = ctx.createLinearGradient(0, 272, 0, 350);
    tg.addColorStop(0, '#1d4ed8'); tg.addColorStop(1, '#172554');
    ctx.fillStyle = tg; ctx.font = '900 78px ' + SERIF;
    drawSpaced(ctx, '수료증', 600, 342, 26);
    ctx.restore();
    /* 구분선 */
    ctx.strokeStyle = 'rgba(201,138,18,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(392, 372); ctx.lineTo(566, 372); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(634, 372); ctx.lineTo(808, 372); ctx.stroke();
    diamondShape(ctx, 600, 372, 9, gold, '#1d4ed8');

    /* 본문 */
    var name = String(data.name || '').trim();
    var course = String(data.course || '').trim() || '무료 미니 코스';
    ctx.fillStyle = '#2f3068'; ctx.font = '700 25px ' + KR;
    ctx.fillText('위 사람은 마이크로아카데미 365의 아래 과정을 성실히 이수하고', 600, 430);

    var cfont = 34;
    ctx.font = '900 ' + cfont + 'px ' + KR;
    while (ctx.measureText(course).width > 760 && cfont > 20) { cfont -= 2; ctx.font = '900 ' + cfont + 'px ' + KR; }
    var cw = Math.min(880, Math.max(380, ctx.measureText(course).width + 90));
    ctx.fillStyle = 'rgba(29,78,216,.08)'; rrect(ctx, 600 - cw / 2, 450, cw, 58, 29); ctx.fill();
    ctx.strokeStyle = 'rgba(29,78,216,.35)'; ctx.lineWidth = 2; rrect(ctx, 600 - cw / 2, 450, cw, 58, 29); ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.textBaseline = 'middle';
    ctx.fillText(course, 600, 480);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#2f3068'; ctx.font = '700 25px ' + KR;
    ctx.fillText('실전 평가에 합격하였기에 이 증서를 수여합니다.', 600, 548);

    /* 합격자 이름 */
    ctx.fillStyle = '#6b6a8f'; ctx.font = '800 15px ' + KR;
    drawSpaced(ctx, '합 격 자   성 명', 600, 592, 2);
    var nfont = 54;
    var ntext = name || '이름을 입력하세요';
    ctx.font = '900 ' + nfont + 'px ' + SERIF;
    while (ctx.measureText(ntext).width > 540 && nfont > 28) { nfont -= 2; ctx.font = '900 ' + nfont + 'px ' + SERIF; }
    ctx.fillStyle = name ? '#172554' : 'rgba(107,106,143,.55)';
    ctx.fillText(ntext, 600, 648);
    var nw = Math.max(240, Math.min(540, ctx.measureText(ntext).width + 70));
    var ug = ctx.createLinearGradient(600 - nw / 2, 0, 600 + nw / 2, 0);
    ug.addColorStop(0, 'rgba(201,138,18,0)'); ug.addColorStop(.2, 'rgba(201,138,18,.85)'); ug.addColorStop(.8, 'rgba(201,138,18,.85)'); ug.addColorStop(1, 'rgba(201,138,18,0)');
    ctx.strokeStyle = ug; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(600 - nw / 2, 662); ctx.lineTo(600 + nw / 2, 662); ctx.stroke();

    /* 3열 정보 */
    var infoY = 696;
    var dateKo = fmtDateKo(data.date || todayStr());
    var scoreTxt = (data.score === null || data.score === undefined || data.score === '') ? '—' : (num(data.score) + '점');
    ctx.fillStyle = '#6b6a8f'; ctx.font = '800 14px ' + KR;
    ctx.fillText('발 급 일', 290, infoY); ctx.fillText('최 종 점 수', 600, infoY); ctx.fillText('검 증 번 호', 900, infoY);
    ctx.fillStyle = '#1e1b4b'; ctx.font = '900 22px ' + KR;
    ctx.fillText(dateKo, 290, infoY + 30);
    ctx.fillText(scoreTxt, 600, infoY + 30);
    var noTxt = String(data.no || '—');
    var nfont2 = 19;
    ctx.font = '800 ' + nfont2 + 'px "SFMono-Regular",Menlo,Consolas,monospace';
    while (ctx.measureText(noTxt).width > 250 && nfont2 > 13) { nfont2 -= 1; ctx.font = '800 ' + nfont2 + 'px "SFMono-Regular",Menlo,Consolas,monospace'; }
    ctx.fillText(noTxt, 900, infoY + 30);

    /* 씰 (우하단) */
    var sx = 1074, sy = 688, sr = 40;
    var srg = ctx.createRadialGradient(sx - 13, sy - 15, 4, sx, sy, sr);
    srg.addColorStop(0, '#fff8d6'); srg.addColorStop(.45, '#e8bb3e'); srg.addColorStop(1, '#a8730a');
    ctx.save();
    ctx.shadowColor = 'rgba(120,80,0,.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    ctx.fillStyle = srg; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, sr - 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#7c2d12'; ctx.font = '900 21px ' + KR; ctx.textBaseline = 'middle';
    ctx.fillText('MA', sx, sy - 7);
    ctx.font = '900 13px ' + KR;
    ctx.fillText('365', sx, sy + 12);
    ctx.textBaseline = 'alphabetic';

    /* 푸터 */
    ctx.fillStyle = '#6b6a8f'; ctx.font = '800 14px ' + KR;
    ctx.textAlign = 'left';
    ctx.fillText('발급: 마이크로아카데미 365 스튜디오', 110, 760);
    ctx.textAlign = 'right';
    ctx.font = '700 13px ' + KR;
    ctx.fillText('자체 발급 수료 증명서 · 국가공인 자격 아님', 1090, 760);
    ctx.textAlign = 'center';
  }
  function drawBadge(cv, data) {
    if (!cv) return;
    var SZ = 512;
    var ctx = cv.getContext('2d');
    cv.width = SZ; cv.height = SZ;
    var KR = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif';
    var cx = 256, cy = 256;
    ctx.clearRect(0, 0, SZ, SZ);
    /* 바깥 톱니 */
    var i, a;
    for (i = 0; i < 36; i++) {
      a = i * Math.PI * 2 / 36;
      ctx.fillStyle = i % 2 ? '#f1c65a' : '#e0ad35';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238, 15, 0, Math.PI * 2); ctx.fill();
    }
    var rg = ctx.createRadialGradient(cx - 70, cy - 90, 20, cx, cy, 240);
    rg.addColorStop(0, '#fff8d6'); rg.addColorStop(.45, '#e8bb3e'); rg.addColorStop(1, '#a8730a');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 214, 0, Math.PI * 2); ctx.stroke();
    var sp = ctx.createRadialGradient(cx - 60, cy - 80, 10, cx, cy, 200);
    sp.addColorStop(0, '#7dd3fc'); sp.addColorStop(.35, '#3b82f6'); sp.addColorStop(.8, '#1e3a8a'); sp.addColorStop(1, '#0f1b4a');
    ctx.fillStyle = sp; ctx.beginPath(); ctx.arc(cx, cy, 200, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.ellipse(cx - 70, cy - 110, 110, 56, -0.5, 0, Math.PI * 2); ctx.fill();

    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = '800 19px ' + KR;
    drawSpaced(ctx, 'MICROACADEMY', cx, 150, 3.5);
    ctx.fillStyle = '#fde68a'; starPath(ctx, cx, 192, 5, 24, 10); ctx.fill();
    ctx.save();
    ctx.shadowColor = 'rgba(8,16,60,.5)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 6;
    var tg = ctx.createLinearGradient(0, 226, 0, 322);
    tg.addColorStop(0, '#ffffff'); tg.addColorStop(1, '#bfdbfe');
    ctx.fillStyle = tg; ctx.font = '900 94px ' + KR; ctx.fillText('365', cx, 282);
    ctx.restore();
    /* 리본 꼬리 + 띠 */
    ctx.fillStyle = '#c98a0e';
    ctx.beginPath(); ctx.moveTo(84, 318); ctx.lineTo(134, 318); ctx.lineTo(134, 398); ctx.lineTo(109, 382); ctx.lineTo(84, 398); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(428, 318); ctx.lineTo(378, 318); ctx.lineTo(378, 398); ctx.lineTo(403, 382); ctx.lineTo(428, 398); ctx.closePath(); ctx.fill();
    var bg2 = ctx.createLinearGradient(0, 316, 0, 368);
    bg2.addColorStop(0, '#ffe9a8'); bg2.addColorStop(.5, '#f1c65a'); bg2.addColorStop(1, '#d29c1e');
    ctx.fillStyle = bg2; rrect(ctx, 100, 316, 312, 52, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; rrect(ctx, 105, 321, 302, 42, 10); ctx.stroke();
    ctx.fillStyle = '#3b2a05'; ctx.font = '900 25px ' + KR; ctx.textBaseline = 'middle';
    drawSpaced(ctx, 'CERTIFIED', cx, 343, 4);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.font = '800 17px ' + KR;
    var yr = String((data && data.date) || todayStr()).slice(0, 4);
    drawSpaced(ctx, yr + ' · VERIFIED', cx, 432, 2.5);
  }

  /* ============================================================
     5) 인증 인재 디렉토리 · 매칭 보드
     ============================================================ */
  function renderTalent() {
    var grid = document.getElementById('talentGrid');
    if (!grid) return;
    var fields = ['all'].concat(D.fields || []);
    var counts = { all: S.talent.length };
    (D.fields || []).forEach(function (f) { counts[f] = 0; });
    S.talent.forEach(function (t) { if (counts[t.field] === undefined) counts[t.field] = 0; counts[t.field]++; });
    document.getElementById('talentFilterChips').innerHTML = fields.map(function (f) {
      var on = S.talentFilter === f;
      var label = f === 'all' ? '전체' : f;
      return '<button type="button" class="chip-btn' + (on ? ' active' : '') + '" data-tf="' + esc(f) + '">' + esc(label) + ' (' + (counts[f] || 0) + ')</button>';
    }).join('');
    var exN = S.talent.filter(function (t) { return t.example; }).length;
    var exBadge = document.getElementById('talentExampleBadge');
    if (exBadge) {
      exBadge.style.display = exN ? '' : 'none';
      exBadge.textContent = '예시 인재 ' + exN + '명 · 예시 데이터';
    }
    var list = S.talent.filter(function (t) { return S.talentFilter === 'all' || t.field === S.talentFilter; });
    if (!list.length) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><div class="empty-ic">' + ic('handshake') + '</div><b>이 분야의 인재 카드가 없어요.</b><p>[＋ 인재 직접 추가]로 인증 전문가 카드를 만들어 보세요.</p></div>';
      return;
    }
    grid.innerHTML = list.map(function (t, i) {
      var initial = String(t.name || '?').trim().charAt(0) || '?';
      return '<article class="talent-card' + (t.certified ? '' : ' unverified') + '">' +
        '<div class="tc-top"><span class="tc-avatar c' + ((i % 4) + 1) + '">' + esc(initial) + '</span>' +
        '<div><div class="tc-name">' + esc(t.name) + '</div><div class="tc-field">' + esc(t.field) + '</div></div></div>' +
        '<div class="tc-badges">' + (t.certified ? '<span class="tc-cert">✓ 인증 배지</span>' : '<span class="tc-cert none">미인증</span>') + (t.example ? '<span class="badge gold">예시 데이터</span>' : '<span class="badge soft">직접 추가</span>') + '</div>' +
        '<p class="tc-strength">' + esc(t.strength) + '</p>' +
        '<div class="tc-meta"><small>희망 단가</small>' + won(t.rate) + ' <small>/ ' + esc(t.unit || '시간당') + '</small></div>' +
        '<div class="tc-meta"><small>가능 지역</small>' + esc(t.region || '—') + '</div>' +
        (t.certNo ? '<div class="tc-code">인증번호 ' + esc(t.certNo) + '</div>' : '') +
        '<div class="tc-actions">' +
        '<button type="button" class="btn small primary" data-t-act="use" data-id="' + esc(t.id) + '">이 전문가에게 의뢰서</button>' +
        (t.example ? '' : '<button type="button" class="btn small danger" data-t-act="del" data-id="' + esc(t.id) + '">삭제</button>') +
        '</div></article>';
    }).join('');
  }
  function fillExpertSelect(keep) {
    var sel = document.getElementById('dqExpert');
    if (!sel) return;
    var cur = keep !== undefined ? keep : sel.value;
    sel.innerHTML = '<option value="">자동 추천 (분야 일치)</option>' + S.talent.map(function (t) {
      return '<option value="' + esc(t.id) + '">' + esc(t.name) + ' · ' + esc(t.field) + (t.certified ? ' · 인증' : '') + '</option>';
    }).join('');
    if (cur) sel.value = cur;
  }
  function parseBudgetWon(text) {
    var s = String(text || '').replace(/,/g, '');
    var m = /(\d+(?:\.\d+)?)\s*(억|만|천)?/.exec(s);
    if (!m) return null;
    var v = parseFloat(m[1]);
    if (m[2] === '억') v *= 100000000;
    else if (m[2] === '만') v *= 10000;
    else if (m[2] === '천') v *= 1000;
    return Math.round(v);
  }
  function renderRequests() {
    var box = document.getElementById('reqList');
    if (!box) return;
    var n = S.requests.length;
    document.getElementById('reqCountLabel').textContent = '총 ' + n + '건';
    if (!n) {
      box.innerHTML = '<div class="empty"><div class="empty-ic">' + ic('doc') + '</div><b>등록된 매칭 의뢰가 없어요.</b><p>왼쪽 [의뢰 요청서 초안 만들기]로 첫 의뢰를 만들어 등록해 보세요.</p></div>';
      return;
    }
    box.innerHTML = S.requests.map(function (r) {
      var si = REQ_STATUSES.indexOf(r.status); if (si < 0) si = 0;
      var est = parseBudgetWon(r.budget);
      var opts = REQ_STATUSES.map(function (st) { return '<option value="' + st + '"' + (st === r.status ? ' selected' : '') + '>' + st + '</option>'; }).join('');
      return '<div class="req-item">' +
        '<div class="req-top"><span class="req-title">' + esc(r.client) + ' · ' + esc(r.field) + '</span>' +
        '<select class="req-status s' + (si + 1) + '" data-req-status data-id="' + esc(r.id) + '" aria-label="진행 상태">' + opts + '</select></div>' +
        '<div class="req-meta"><b>문제</b> ' + esc(r.problem) + ' → <b>결과물</b> ' + esc(r.result) + '</div>' +
        '<div class="req-meta"><b>예산</b> ' + esc(r.budget) + ' · <b>일정</b> ' + esc(r.schedule || '협의') + ' · <b>지역</b> ' + esc(r.region || '협의') + '</div>' +
        '<div class="req-meta"><b>전문가</b> ' + esc(r.expertName || '미정') + (r.contact ? ' · <b>연락</b> ' + esc(r.contact) : '') + ' · ' + esc(r.date || '') + '</div>' +
        '<div class="req-top">' + (est ? '<span class="req-fee">예상 중개 수수료 10%: ' + won(Math.round(est * 0.1)) + '</span>' : '<span class="req-fee">예산 금액을 읽지 못함</span>') +
        '<button type="button" class="btn small danger" data-req-del data-id="' + esc(r.id) + '">삭제</button></div>' +
        '</div>';
    }).join('');
  }
  function buildCertOptionsForTalent() {
    var sel = document.getElementById('tCert');
    if (!sel) return;
    var html = '<option value="">미인증</option><option value="yes">인증 배지 (번호 없음)</option>';
    S.certs.forEach(function (c) {
      html += '<option value="c:' + esc(c.id) + '">인증 · ' + esc(c.name) + ' (' + esc(shortTitle(c.course, 14)) + ')</option>';
    });
    sel.innerHTML = html;
  }
  function openTalentForm() {
    buildCertOptionsForTalent();
    var c = document.getElementById('talentAddCard');
    if (c) c.hidden = false;
    var n = document.getElementById('tName'); if (n) n.focus();
  }
  function saveTalent() {
    var name = String((document.getElementById('tName') || {}).value || '').trim();
    var field = (document.getElementById('tField') || {}).value || (D.fields || ['기타'])[0];
    var strength = String((document.getElementById('tStrength') || {}).value || '').trim();
    var rate = num((document.getElementById('tRate') || {}).value, NaN);
    var unit = (document.getElementById('tUnit') || {}).value || '시간당';
    var region = String((document.getElementById('tRegion') || {}).value || '').trim() || '온라인';
    var certVal = (document.getElementById('tCert') || {}).value || '';
    if (!name) { showToast('이름을 입력해 주세요'); return; }
    if (!strength) { showToast('한줄 강점을 입력해 주세요'); return; }
    if (!isFinite(rate) || rate <= 0) { showToast('희망 단가를 숫자로 입력해 주세요'); return; }
    var certified = !!certVal;
    var certNo = '';
    if (certVal.indexOf('c:') === 0) {
      var cid = certVal.slice(2);
      S.certs.forEach(function (c) { if (c.id === cid) certNo = c.no; });
    }
    S.talent.unshift({ id: uid('t'), name: name, field: field, strength: strength, rate: String(rate), unit: unit, region: region, certified: certified, certNo: certNo, example: false });
    save();
    ['tName', 'tStrength', 'tRate', 'tRegion'].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
    var card = document.getElementById('talentAddCard'); if (card) card.hidden = true;
    renderTalent();
    fillExpertSelect();
    renderDashboard();
    showToast('인증 인재 카드를 추가했습니다');
  }
  function makeDraft() {
    var client = String((document.getElementById('dqClient') || {}).value || '').trim();
    var contact = String((document.getElementById('dqContact') || {}).value || '').trim();
    var field = (document.getElementById('dqField') || {}).value || (D.fields || ['기타'])[0];
    var expertId = (document.getElementById('dqExpert') || {}).value || '';
    var problem = String((document.getElementById('dqProblem') || {}).value || '').trim();
    var result = String((document.getElementById('dqResult') || {}).value || '').trim();
    var budget = String((document.getElementById('dqBudget') || {}).value || '').trim();
    var schedule = String((document.getElementById('dqSchedule') || {}).value || '').trim();
    var region = String((document.getElementById('dqRegion') || {}).value || '').trim();
    if (!client) { showToast('의뢰인 / 회사명을 입력해 주세요'); return; }
    if (!problem) { showToast('해결하려는 문제를 입력해 주세요'); return; }
    if (!result) { showToast('원하는 결과물을 입력해 주세요'); return; }
    if (!budget) { showToast('예산을 입력해 주세요'); return; }

    var expert = null;
    if (expertId) {
      S.talent.forEach(function (t) { if (t.id === expertId) expert = t; });
    }
    if (!expert) {
      var cands = S.talent.filter(function (t) { return t.field === field; });
      cands.sort(function (a, b) { return (b.certified ? 1 : 0) - (a.certified ? 1 : 0); });
      expert = cands[0] || null;
    }
    var lines = [];
    lines.push('[마이크로아카데미 365 · 인증 인재 의뢰 요청서]');
    lines.push('■ 의뢰인: ' + client + (contact ? ' (연락: ' + contact + ')' : ''));
    lines.push('■ 분야: ' + field);
    lines.push('■ 해결하려는 문제: ' + problem);
    lines.push('■ 원하는 결과물: ' + result);
    lines.push('■ 예산: ' + budget);
    lines.push('■ 희망 일정: ' + (schedule || '협의'));
    lines.push('■ 지역·방식: ' + (region || '협의'));
    if (expert) {
      lines.push('■ 매칭 희망 전문가: ' + expert.name + ' · ' + expert.field + (expert.certified ? ' · 인증 배지' + (expert.certNo ? ' (' + expert.certNo + ')' : '') : ' · 미인증') + ' · 희망 단가 ' + won(expert.rate) + ' / ' + (expert.unit || '시간당') + ' · ' + (expert.region || '온라인'));
      lines.push('  - 강점: ' + expert.strength);
    } else {
      lines.push('■ 매칭 희망 전문가: 자동 추천 (해당 분야 인증 인재 없음 — 디렉토리에 인재를 먼저 추가하세요)');
    }
    lines.push('■ 진행 방법');
    lines.push('  1) 무료 미니 코스「' + (S.course.title || '마이크로아카데미 365 과정') + '」로 기본을 익히고 실전 평가를 통과한 인증 전문가입니다.');
    lines.push('  2) 요청서 확인 → 1차 상담 → 일정·견적 확정 순으로 진행합니다.');
    lines.push('■ 요청 사항: 위 내용을 확인하고 가능 여부·일정·견적을 회신해 주세요.');
    var text = lines.join('\n');
    var out = document.getElementById('dqOutput'); if (out) out.value = text;
    S.draft = { client: client, contact: contact, field: field, expertId: expert ? expert.id : '', expertName: expert ? expert.name : '', problem: problem, result: result, budget: budget, schedule: schedule, region: region, text: text, ts: Date.now() };
    saveSoon();
    showToast('의뢰 요청서 초안을 만들었습니다 — 복사하거나 매칭 보드에 등록하세요');
  }
  function saveDraftToBoard() {
    var out = document.getElementById('dqOutput');
    var text = out ? String(out.value || '').trim() : '';
    if (!text || !S.draft) { showToast('먼저 [요청서 초안 만들기]를 눌러 주세요'); return; }
    var d = S.draft;
    var req = { id: uid('req'), client: d.client, contact: d.contact, field: d.field, expertName: d.expertName, problem: d.problem, result: d.result, budget: d.budget, schedule: d.schedule, region: d.region, status: '신규', date: todayStr(), ts: Date.now(), text: text };
    S.requests.unshift(req);
    save();
    renderRequests();
    renderDashboard();
    showToast('매칭 보드에 등록했습니다 — 상태를 바꿔 가며 관리하세요');
  }

  /* ============================================================
     6) 광고비 0원 퍼널 수익 시뮬레이터
     ============================================================ */
  function buildSimInputs() {
    var box = document.getElementById('simInputs');
    if (!box) return;
    box.innerHTML = SIM_FIELDS.map(function (f) {
      var attrs = 'type="number" data-sim="' + f.key + '" step="' + f.step + '" min="' + (f.min !== undefined ? f.min : 0) + '"' + (f.max !== undefined ? ' max="' + f.max + '"' : '') + ' aria-label="' + esc(f.label) + '"';
      return '<div class="sim-row"><label class="sim-label" for="sim_' + f.key + '">' + esc(f.label) + '<small>' + esc(f.hint) + '</small></label>' +
        '<div class="sim-input-wrap"><input id="sim_' + f.key + '" ' + attrs + '><span class="sim-unit">' + esc(f.unit) + '</span></div></div>';
    }).join('');
    var pr = document.getElementById('simPresetRow');
    if (pr) {
      var ps = D.simPresets || {};
      pr.innerHTML = '<div class="sim-presets">' + Object.keys(ps).map(function (k) {
        return '<button type="button" class="btn small ' + (k === 'basic' ? 'primary' : 'ghost') + '" data-preset="' + k + '">' + esc(ps[k].label || k) + '</button>';
      }).join('') + '</div>';
    }
  }
  function syncSimInputs() {
    SIM_FIELDS.forEach(function (f) {
      var el = document.getElementById('sim_' + f.key);
      if (el && document.activeElement !== el) el.value = num(S.sim[f.key], 0);
    });
  }
  function platformCompare(sim, calc) {
    var m = calc.m1;
    var base = m.certRev;
    var txns = Math.max(0, Math.round(m.certified));
    var rows = [];
    (D.platformFees || []).forEach(function (pf) {
      var fixed, fee, cost, pctDesc;
      if (pf.id === 'mine') {
        fixed = num(sim.cost);
        fee = 0;
        cost = fixed;
        pctDesc = '0% — 인증 매출 100% 내 몫';
        rows.push({ id: pf.id, name: pf.name, fixed: fixed, pct: pctDesc, cost: cost, net: base - cost, note: '매칭 중개 수수료 수입 ' + won(m.matchFee) + '은 별도 추가 수익', mine: true });
        return;
      }
      fixed = num(pf.fixedUsd) * USD;
      fee = base * num(pf.pct) / 100 + num(pf.perTxnUsd) * USD * txns;
      cost = fixed + fee;
      rows.push({ id: pf.id, name: pf.name, fixed: fixed, pct: pf.pctLabel, cost: cost, net: base - cost, note: pf.note, mine: false });
    });
    return { base: base, txns: txns, rows: rows };
  }
  function renderSimOutputs() {
    var calc = simCalc(S.sim);
    var m1 = calc.m1, m6 = calc.m6;
    var cards = '';
    cards += '<div class="kpi tone-sky"><div class="kpi-label">① 무료 수강 시작 (1개월)</div><div class="kpi-num">' + fmtCnt(m1.starters) + '<small>명</small></div><div class="kpi-sub">유입 ' + fmtCnt(m1.v) + '명 × 시작률 ' + pctTxt(S.sim.startRate) + '</div></div>';
    cards += '<div class="kpi tone-violet"><div class="kpi-label">② 퀴즈 합격</div><div class="kpi-num">' + fmtCnt(m1.passers) + '<small>명</small></div><div class="kpi-sub">수료 ' + fmtCnt(m1.completers) + '명 × 합격률 ' + pctTxt(S.sim.passRate) + '</div></div>';
    cards += '<div class="kpi tone-gold"><div class="kpi-label">③ 인증 배지 (유료 전환)</div><div class="kpi-num">' + fmtCnt(m1.certified) + '<small>명</small></div><div class="kpi-sub">전환율 ' + pctTxt(S.sim.certConv) + ' × ' + won(S.sim.certPrice) + '</div></div>';
    cards += '<div class="kpi tone-mint"><div class="kpi-label">④ 매칭 성사</div><div class="kpi-num">' + fmtCnt(m1.matches) + '<small>건</small></div><div class="kpi-sub">전환율 ' + pctTxt(S.sim.matchConv) + ' × ' + won(S.sim.matchPrice) + '</div></div>';
    cards += '<div class="kpi tone-indigo"><div class="kpi-label">1개월차 월 순수익</div><div class="kpi-num">' + won(m1.net) + '</div><div class="kpi-sub">인증 ' + won(m1.certRev) + ' + 매칭수수료 ' + won(m1.matchFee) + ' − 비용 ' + won(S.sim.cost) + '</div></div>';
    cards += '<div class="kpi tone-coral"><div class="kpi-label">6개월차 월 순수익 · 6개월 누적</div><div class="kpi-num">' + won(m6.net) + '</div><div class="kpi-sub">6개월 누적 순수익 ' + won(calc.total6) + ' · 월 성장률 ' + pctTxt(S.sim.growth) + '</div></div>';
    document.getElementById('simCards').innerHTML = cards;

    var gb = document.getElementById('simGrowthBadge');
    if (gb) gb.textContent = '1개월차 기준 · 6개월차 ' + won(m6.net) + ' /월';

    /* 현실 경고 */
    var w = '';
    var isLow = m1.net < 300000;
    w += '<div class="wb-title">' + (isLow ? '⚠️ 초기 저수익 현실 경고' : '✅ 1개월차 계산 결과') + '</div>';
    w += '<b>' + won(m1.net) + '</b> — 1개월차 순수익 (인증 ' + won(m1.certRev) + ' + 매칭 수수료 ' + won(m1.matchFee) + ' − 비용 ' + won(S.sim.cost) + ').';
    w += '<ul>';
    w += '<li>무료 유입 ' + fmtCnt(m1.v) + '명 → 시작 ' + fmtCnt(m1.starters) + '명 → 합격 ' + fmtCnt(m1.passers) + '명 → 인증 ' + fmtCnt(m1.certified) + '명 → 매칭 ' + fmtCnt(m1.matches) + '건</li>';
    w += '<li>현실 참고: aitrainer.work도 1~3월 $783, 4~6월 $1,780, 7~9월 $15,475, 10~12/20 $21,000 — 첫 6개월은 거의 수익이 없었습니다(운영자 자체 신고).</li>';
    w += '<li>제휴·매칭 수수료는 보통 2~3개월 늦게 정산됩니다. 첫 달 매출을 같은 달 유입과 비교하지 마세요.</li>';
    if (m1.certified < 1) w += '<li>인증 결제가 1건도 안 되는 가정입니다 — 유입·전환율·단가를 조정해 보세요.</li>';
    if (num(S.sim.cost) > m1.revenue) w += '<li>월 비용이 매출보다 큽니다 — 광고비 0원 원칙이면 비용을 0에 가깝게 시작하세요.</li>';
    w += '</ul>';
    var warnEl = document.getElementById('simWarn');
    warnEl.className = 'warn-box' + (isLow ? '' : ' ok');
    warnEl.innerHTML = w;

    /* 6개월 표 */
    var th = '<thead><tr><th>월</th><th>무료 유입</th><th>수강 시작</th><th>퀴즈 합격</th><th>인증 배지</th><th>매칭</th><th>인증 매출</th><th>매칭 수수료</th><th>월 순수익</th></tr></thead>';
    var tr = calc.months.map(function (x) {
      return '<tr' + (x.m === 1 ? ' class="hl"' : '') + '><td>' + x.m + '개월차</td><td class="num">' + fmtCnt(x.v) + '</td><td class="num">' + fmtCnt(x.starters) + '</td><td class="num">' + fmtCnt(x.passers) + '</td><td class="num">' + fmtCnt(x.certified) + '</td><td class="num">' + fmtCnt(x.matches) + '</td><td class="num">' + won(x.certRev) + '</td><td class="num">' + won(x.matchFee) + '</td><td class="num">' + won(x.net) + '</td></tr>';
    }).join('');
    tr += '<tr class="hl"><td>6개월 누적</td><td class="num" colspan="7">6개월간 순수익 합계</td><td class="num">' + won(calc.total6) + '</td></tr>';
    document.getElementById('simMonths').innerHTML = th + '<tbody>' + tr + '</tbody>';

    /* 수수료 비교 */
    var cmp = platformCompare(S.sim, calc);
    var myNet = cmp.rows[0] ? cmp.rows[0].net : 0;
    var baseEl = document.getElementById('simCompareBase');
    if (baseEl) baseEl.textContent = '기준: 1개월차 인증 매출 ' + won(cmp.base) + ' · 인증 ' + Math.round(m1.certified) + '건';
    var cth = '<thead><tr><th>플랫폼</th><th>월 고정비</th><th>수수료·요율</th><th>이 매출일 때 비용</th><th>내 손에 남는 금액</th><th>내 스튜디오 대비</th><th>비고</th></tr></thead>';
    var ctr = cmp.rows.map(function (r) {
      var diff = r.net - myNet;
      var diffTxt = r.mine ? '—' : (diff < 0 ? '<span class="bad">' + won(diff) + '</span>' : (diff > 0 ? '<span class="good">+' + won(diff) + '</span>' : '0원'));
      return '<tr' + (r.mine ? ' class="hl"' : '') + '><td><b>' + esc(r.name) + '</b></td><td class="num">' + won(r.fixed) + '</td><td>' + esc(r.pct) + '</td><td class="num">' + won(r.cost) + '</td><td class="num"><b>' + won(r.net) + '</b></td><td class="num">' + diffTxt + '</td><td>' + esc(r.note) + '</td></tr>';
    }).join('');
    document.getElementById('simCompare').innerHTML = cth + '<tbody>' + ctr + '</tbody>';
  }
  function applyPreset(key) {
    var ps = (D.simPresets || {})[key];
    if (!ps) return;
    S.sim = simFromPreset(ps);
    save();
    syncSimInputs();
    renderSimOutputs();
    renderDashboard();
    showToast('「' + (ps.label || key) + '」 프리셋을 적용했습니다');
  }

  /* ============================================================
     7) 벤치마크 & 정보
     ============================================================ */
  function benchCardHtml(b) {
    return '<article class="bench-card">' +
      '<div class="bc-head"><span class="bc-name">' + b.flag + ' ' + esc(b.name) + '</span><span class="bc-tag">' + esc(b.tag) + '</span><span class="bc-result">' + esc(b.result) + '</span></div>' +
      '<dl class="bc-dl">' +
        '<dt>유형</dt><dd>' + esc(b.type) + '</dd>' +
        '<dt>요금</dt><dd>' + esc(b.pricing) + '</dd>' +
        '<dt>수수료</dt><dd>' + esc(b.fee) + '</dd>' +
        '<dt>무료→인증 퍼널</dt><dd>' + esc(b.funnel) + '</dd>' +
      '</dl>' +
      '<div class="bc-cols"><div class="bc-col"><h5>✓ 성공 요인</h5><ul>' + (b.strengths || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="bc-col bad"><h5>✕ 단점 · 주의</h5><ul>' + (b.weaknesses || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div></div>' +
      '<a class="bc-src" href="' + esc(b.url) + '" target="_blank" rel="noopener noreferrer">출처: ' + esc(b.urlLabel || b.url) + ' ↗</a>' +
      '</article>';
  }
  function renderBench() {
    var stats = document.getElementById('marketStats');
    if (stats) {
      stats.innerHTML = (D.marketStats || []).map(function (m) {
        return '<div class="stat-card tone-' + esc(m.tone || 'indigo') + '"><div class="stat-big">' + esc(m.big) + '</div><div class="stat-label">' + esc(m.label) + '</div><a class="stat-src" href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer">' + esc(m.source) + ' ↗</a></div>';
      }).join('');
    }
    var ait = D.aitrainer || {};
    var aitTable = document.getElementById('aitTable');
    if (aitTable) {
      aitTable.innerHTML = '<thead><tr><th>기간</th><th>무엇을 출시했나</th><th>수익(자체 신고)</th><th>방문</th></tr></thead><tbody>' +
        (ait.quarters || []).map(function (q) { return '<tr><td><b>' + esc(q.period) + '</b></td><td>' + esc(q.what) + '</td><td class="num"><b>' + esc(q.earn) + '</b></td><td>' + esc(q.visits) + '</td></tr>'; }).join('') + '</tbody>';
    }
    var am = document.getElementById('aitMonths');
    if (am) am.innerHTML = (ait.months || []).map(function (m) { return '<span class="mc"><b>' + esc(m.m) + '</b> ' + esc(m.v) + '</span>'; }).join('');
    var ams = document.getElementById('aitMilestones');
    if (ams) ams.innerHTML = (ait.milestones || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var ac = document.getElementById('aitCaveat');
    if (ac) ac.textContent = ait.caveat || '';

    var og = document.getElementById('overseasGrid');
    if (og) og.innerHTML = (D.benchOverseas || []).map(benchCardHtml).join('');
    var dg = document.getElementById('domesticGrid');
    if (dg) dg.innerHTML = (D.benchDomestic || []).map(benchCardHtml).join('');

    var mt = document.getElementById('matrixTable');
    if (mt) {
      var all = (D.benchOverseas || []).concat(D.benchDomestic || []);
      mt.innerHTML = '<thead><tr><th>서비스</th><th>국가</th><th>유형</th><th>월 고정비</th><th>수수료(거래)</th><th>무료→인증 퍼널</th><th>결과·규모</th></tr></thead><tbody>' +
        all.map(function (b) {
          return '<tr><td><b>' + esc(b.name) + '</b><br><small>' + esc(b.tag) + '</small></td><td>' + b.flag + '</td><td>' + esc(b.type) + '</td><td>' + esc(shortestPricing(b.pricing)) + '</td><td>' + esc(b.fee) + '</td><td>' + esc(b.funnel) + '</td><td>' + esc(b.result) + '</td></tr>';
        }).join('') + '</tbody>';
    }
    var ef = document.getElementById('extraFeesNote');
    if (ef) ef.textContent = D.extraFees || '';

    var edges = [
      '무료 미니 코스(3~5강) → 퀴즈 합격선 → 3D 수료증·인증 배지 → 인증 인재 매칭까지 한 화면 — Skool에 없는 퀴즈·수료증 퍼널을 기본 탑재',
      '고정비 0원 — Skool Pro $99·Circle $89·Podia $49~$179·Kajabi $143~$399의 월 고정비 없이 내 브라우저에서 바로 운영',
      '인프런 독점 30%·클래스101 20~50% 정산·크몽 약 21.7% 대신 인증 매출 100% + 매칭 중개 수수료(설정값)',
      'aitrainer.work형 "무료 아카데미 → 유료 인증 → 인재 매칭" 퍼널을 국내 실무(부동산·카페·AI 자동화·시니어 튜터) 템플릿 4종으로 바로 시작',
      '수익 시뮬레이터로 첫 6개월 성장 구간·초기 저수익 경고·14개 플랫폼 수수료 비교를 한 번에',
      '외부 요청 0건·계정 없음·서버 전송 0건 — 내 기기 localStorage에만 저장, 오프라인 PWA'
    ];
    var ed = document.getElementById('edgeList');
    if (ed) ed.innerHTML = edges.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var ll = document.getElementById('limitList');
    if (ll) ll.innerHTML = (D.limits || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var tl = document.getElementById('tipList');
    if (tl) tl.innerHTML = (D.tips || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');

    var sc = document.getElementById('sourceCount');
    if (sc) sc.textContent = '총 ' + (D.sources || []).length + '개 · 2026-12-22~24 확인';
    var sl = document.getElementById('sourceList');
    if (sl) {
      sl.innerHTML = (D.sources || []).map(function (s) {
        return '<div class="src-item"><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' ↗</a><small>' + esc(s.note || '') + '</small></div>';
      }).join('');
    }
    renderDataStats();
  }
  function shortestPricing(p) { return String(p || '').split('·')[0].trim(); }
  function renderDataStats() {
    var el = document.getElementById('dataStats');
    if (!el) return;
    var exN = S.talent.filter(function (t) { return t.example; }).length;
    el.innerHTML = [
      '코스 ' + S.course.lessons.length + '강',
      '퀴즈 ' + S.quiz.questions.length + '문항',
      '수료증 ' + S.certs.length + '장',
      '인재 ' + S.talent.length + '명 (예시 ' + exN + ')',
      '의뢰 ' + S.requests.length + '건',
      '응시 기록 ' + (S.lastAttempt ? 1 : 0) + '회'
    ].map(function (x) { return '<span class="ds-pill">' + esc(x) + '</span>'; }).join('');
  }

  /* ---------- JSON 백업 · 복원 · 초기화 ---------- */
  function downloadBackup() {
    try {
      var payload = { app: 'microacademy365', version: 1, appVersion: APP_VER, exportedAt: new Date().toISOString(), state: S };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'microacademy365_backup_' + todayStr().replace(/-/g, '') + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
      showToast('JSON 백업을 내려받았습니다');
    } catch (e) { showToast('백업에 실패했습니다'); }
  }
  function handleRestoreFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var obj = null;
      try { obj = JSON.parse(String(reader.result || '')); } catch (e) { obj = null; }
      var st = obj && obj.state ? obj.state : (obj && obj.course && obj.quiz ? obj : null);
      if (!st) { showToast('이 파일은 마이크로아카데미 365 백업 JSON이 아닙니다'); return; }
      pendingRestore = st;
      var box = document.getElementById('restoreConfirm');
      box.hidden = false;
      box.innerHTML = '<span>이 백업으로 복원할까요? 현재 데이터를 덮어씁니다.</span>' +
        '<button type="button" class="btn small primary" data-restore-yes>복원하기</button>' +
        '<button type="button" class="btn small ghost" data-restore-no>취소</button>';
    };
    reader.onerror = function () { showToast('파일을 읽지 못했습니다'); };
    reader.readAsText(file);
  }
  function applyRestored(st) {
    try { S = migrate(st); } catch (e) { showToast('백업 데이터 형식이 올바르지 않습니다'); return; }
    exam = { mode: 'idle', name: '', result: null };
    save();
    hardResetUI();
    showToast('백업을 복원했습니다');
  }
  function resetAllState() {
    S = defaultState();
    exam = { mode: 'idle', name: '', result: null };
    save();
    hardResetUI();
    showToast('전체 초기화했습니다 — 예시 데이터로 시작합니다');
  }
  function hardResetUI() {
    ensurePendingCertNo(todayStr());
    var la = S.lastAttempt;
    fillCertFrom(la && la.passed ? la.name : '', S.course.title, la && la.passed ? String(la.score) : '', todayStr(), true);
    applyFont(S.fontLevel);
    syncBuilderForm();
    buildSimInputs(); syncSimInputs();
    renderBuilder(); renderQuiz(); renderCertList(); renderTalent(); renderRequests(); fillExpertSelect(); renderSimOutputs(); renderBench(); renderDashboard();
    showTab(currentTab, true);
  }

  /* ============================================================
     글씨 크기 · 공유 · 이벤트 바인딩
     ============================================================ */
  function applyFont(lv) {
    lv = (lv === 1 || lv === 2) ? lv : 0;
    S.fontLevel = lv;
    document.documentElement.setAttribute('data-fs', String(lv));
    var btns = document.querySelectorAll('.fs-btn');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-size') === String(lv) ? 'true' : 'false');
  }
  function shareApp() {
    var url = location.href.split('#')[0];
    var text = '마이크로아카데미 365 — 무료 미니 교육 → 퀴즈 → 3D 디지털 수료증 → 인증 인재 매칭 스튜디오';
    if (navigator.share) {
      navigator.share({ title: '마이크로아카데미 365', text: text, url: url }).catch(function () {});
    } else {
      copyText(text + ' ' + url, '링크를 복사했습니다');
    }
  }

  function bindEvents() {
    /* 상단 바 */
    var fsBtns = document.querySelectorAll('.fs-btn');
    for (var i = 0; i < fsBtns.length; i++) {
      fsBtns[i].addEventListener('click', function () { applyFont(num(this.getAttribute('data-size'), 0)); save(); });
    }
    var sh = document.getElementById('btnShare');
    if (sh) sh.addEventListener('click', shareApp);

    /* 탭바 + 공용 이동 */
    document.addEventListener('click', function (e) {
      var tb = e.target.closest ? e.target.closest('[data-tab]') : null;
      if (tb && tb.classList.contains('tab-btn')) { showTab(tb.getAttribute('data-tab')); return; }
      var go = e.target.closest ? e.target.closest('[data-goto]') : null;
      if (go) { showTab(go.getAttribute('data-goto')); return; }
      var tpl = e.target.closest ? e.target.closest('[data-tpl]') : null;
      if (tpl) { loadTemplate(tpl.getAttribute('data-tpl')); return; }
    });

    /* 모달 */
    var mclose = document.querySelector('#maModal [data-modal-close]');
    if (mclose) mclose.addEventListener('click', closeModal);
    var mmodal = document.getElementById('maModal');
    if (mmodal) mmodal.addEventListener('click', function (e) {
      if (e.target === mmodal) { closeModal(); return; }
      var b = e.target.closest ? e.target.closest('[data-modal-btn]') : null;
      if (b) {
        var idx = num(b.getAttribute('data-modal-btn'), -1);
        var act = modalActions[idx];
        if (act && typeof act.onClick === 'function') act.onClick();
        closeModal();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var m = document.getElementById('maModal');
        if (m && !m.hidden) closeModal();
      }
    });

    /* ---------- 코스 빌더 ---------- */
    var ct = document.getElementById('courseTitle');
    if (ct) ct.addEventListener('input', function () { S.course.title = ct.value; saveSoon(); renderPreview(); });
    var cg = document.getElementById('courseTagline');
    if (cg) cg.addEventListener('input', function () { S.course.tagline = cg.value; saveSoon(); renderPreview(); });
    var cf = document.getElementById('courseField');
    if (cf) cf.addEventListener('change', function () { S.course.field = cf.value; save(); renderPreview(); renderDashboard(); });
    var cl = document.getElementById('courseLevel');
    if (cl) cl.addEventListener('change', function () { S.course.level = cl.value; save(); renderPreview(); });
    var bal = document.getElementById('btnAddLesson');
    if (bal) bal.addEventListener('click', addLesson);

    var ll = document.getElementById('lessonList');
    if (ll) {
      ll.addEventListener('input', function (e) {
        var t = e.target;
        var fld = t.getAttribute && t.getAttribute('data-l-field');
        if (!fld) return;
        var lid = t.getAttribute('data-lid');
        var l = getLesson(lid);
        if (!l) return;
        if (fld === 'title') l.title = t.value;
        else if (fld === 'mission') l.mission = t.value;
        else if (fld === 'minutes') l.minutes = clamp(num(t.value, 0), 1, 120);
        else if (fld === 'p0') l.points[0] = t.value;
        else if (fld === 'p1') l.points[1] = t.value;
        else if (fld === 'p2') l.points[2] = t.value;
        saveSoon();
        if (fld === 'minutes') document.getElementById('builderCount').textContent = S.course.lessons.length + '강 · ' + courseMinutes() + '분';
        renderPreview();
      });
      ll.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-l-action]') : null;
        if (!b) return;
        var act = b.getAttribute('data-l-action');
        var lid = b.getAttribute('data-lid');
        var idx = -1;
        for (var k = 0; k < S.course.lessons.length; k++) if (S.course.lessons[k].id === lid) idx = k;
        if (idx < 0) return;
        if (act === 'up' && idx > 0) {
          var tmp = S.course.lessons[idx - 1]; S.course.lessons[idx - 1] = S.course.lessons[idx]; S.course.lessons[idx] = tmp;
        } else if (act === 'down' && idx < S.course.lessons.length - 1) {
          var tmp2 = S.course.lessons[idx + 1]; S.course.lessons[idx + 1] = S.course.lessons[idx]; S.course.lessons[idx] = tmp2;
        } else if (act === 'del') {
          S.course.lessons.splice(idx, 1);
          delete S.previewDone[lid];
        } else return;
        save();
        renderBuilder();
        renderDashboard();
      });
    }
    var lp = document.getElementById('learnerPreview');
    if (lp) lp.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-pv-toggle]') : null;
      if (!b) return;
      var lid = b.getAttribute('data-pv-toggle');
      if (S.previewDone[lid]) delete S.previewDone[lid]; else S.previewDone[lid] = true;
      save();
      renderPreview();
    });

    /* ---------- 퀴즈 ---------- */
    var ps = document.getElementById('passScore');
    if (ps) ps.addEventListener('input', function () {
      S.quiz.passScore = clamp(num(ps.value, 80), 0, 100);
      saveSoon();
      document.getElementById('quizMeta').textContent = S.quiz.questions.length + '문항 · 100점 만점 · 합격 ' + S.quiz.passScore + '점 · 문항당 ' + (S.quiz.questions.length ? (Math.round(1000 / S.quiz.questions.length) / 10) : 0) + '점';
      renderDashboard();
      if (exam.mode !== 'taking') renderExam();
    });
    var bqs = document.getElementById('btnAddQSingle');
    if (bqs) bqs.addEventListener('click', function () { addQuestion('single'); });
    var bqm = document.getElementById('btnAddQMulti');
    if (bqm) bqm.addEventListener('click', function () { addQuestion('multi'); });

    var qb = document.getElementById('quizBuilder');
    if (qb) {
      qb.addEventListener('input', function (e) {
        var t = e.target;
        var fld = t.getAttribute && t.getAttribute('data-q-field');
        if (!fld) return;
        var q = getQuestion(t.getAttribute('data-qid'));
        if (!q) return;
        if (fld === 'text') q.text = t.value;
        else if (fld === 'opt') q.options[num(t.getAttribute('data-oi'), 0)] = t.value;
        saveSoon();
      });
      qb.addEventListener('change', function (e) {
        var t = e.target;
        if (!t.getAttribute || !t.hasAttribute('data-q-correct')) return;
        var q = getQuestion(t.getAttribute('data-qid'));
        if (!q) return;
        var oi = num(t.getAttribute('data-oi'), 0);
        if (q.type === 'multi') {
          if (t.checked) { if (q.answer.indexOf(oi) < 0) q.answer.push(oi); }
          else q.answer = q.answer.filter(function (x) { return x !== oi; });
          q.answer.sort(function (a, b) { return a - b; });
        } else {
          q.answer = [oi];
        }
        save();
      });
      qb.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-q-action]') : null;
        if (!b) return;
        var act = b.getAttribute('data-q-action');
        var qid = b.getAttribute('data-qid');
        var q = getQuestion(qid);
        if (act === 'delQ') {
          S.quiz.questions = S.quiz.questions.filter(function (x) { return x.id !== qid; });
          save(); renderQuizBuilder(); renderDashboard(); renderExam();
          showToast('문항을 삭제했습니다');
          return;
        }
        if (!q) return;
        if (act === 'addOpt') {
          if (q.options.length >= 6) { showToast('보기는 최대 6개까지입니다'); return; }
          q.options.push('');
          save(); renderQuizBuilder();
        } else if (act === 'delOpt') {
          if (q.options.length <= 2) { showToast('보기는 최소 2개 필요합니다'); return; }
          var oi = num(b.getAttribute('data-oi'), 0);
          q.options.splice(oi, 1);
          q.answer = q.answer.filter(function (x) { return x !== oi; }).map(function (x) { return x > oi ? x - 1 : x; });
          save(); renderQuizBuilder();
        }
      });
    }

    var ea = document.getElementById('examArea');
    if (ea) {
      ea.addEventListener('click', function (e) {
        var t = e.target;
        if (t.closest && t.closest('#btnStartExam')) { startExam(); return; }
        if (t.closest && t.closest('#btnGradeExam')) { gradeExam(); return; }
        if (t.closest && t.closest('#btnExamCancel')) { exam = { mode: 'idle', name: exam.name || '', result: null }; renderExam(); showToast('응시를 취소했습니다'); return; }
        if (t.closest && t.closest('#btnExamRetry')) { exam = { mode: 'idle', name: (exam.result && exam.result.name) || '', result: null }; renderExam(); return; }
        if (t.closest && t.closest('#btnExamToCert')) { examToCert(); return; }
        if (t.closest && t.closest('#btnLastToCert')) {
          if (S.lastAttempt) { fillCertFrom(S.lastAttempt.name, S.course.title, String(S.lastAttempt.score), S.lastAttempt.date || todayStr(), true); showTab('cert'); showToast('합격자 정보를 수료증 탭에 채웠습니다'); }
          return;
        }
      });
      ea.addEventListener('change', function (e) {
        var opt = e.target.closest ? e.target.closest('.exam-opt') : null;
        if (opt) opt.classList.toggle('checked', !!e.target.checked);
      });
    }

    /* ---------- 수료증 ---------- */
    ['certName', 'certCourse', 'certDate', 'certScore'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function () { saveSoon(); drawCertPreview(); });
      if (el) el.addEventListener('change', function () { saveSoon(); drawCertPreview(); });
    });
    var bnc = document.getElementById('btnNewCode');
    if (bnc) bnc.addEventListener('click', function () {
      var d = document.getElementById('certDate');
      S.pendingCertNo = genCertNo((d && d.value) || todayStr());
      var no = document.getElementById('certNo'); if (no) no.value = S.pendingCertNo;
      var n = document.getElementById('certName'); if (n) n.value = '';
      var sc = document.getElementById('certScore'); if (sc) sc.value = '';
      save(); updateCertBadges(); drawCertPreview();
      showToast('새 검증번호를 만들었습니다 — 다음 합격자 정보를 입력하세요');
    });
    var bic = document.getElementById('btnIssueCert');
    if (bic) bic.addEventListener('click', issueCert);
    var bff = document.getElementById('btnFillFromAttempt');
    if (bff) bff.addEventListener('click', function () {
      var la = S.lastAttempt;
      if (!la) { showToast('응시 기록이 없습니다 — [퀴즈 평가]에서 먼저 응시해 주세요'); return; }
      if (!la.passed) { showToast('최근 응시는 불합격입니다 — 합격 후 발급할 수 있어요'); return; }
      fillCertFrom(la.name, S.course.title, String(la.score), la.date || todayStr(), true);
      showToast('최근 합격자(' + la.name + ', ' + la.score + '점) 정보를 채웠습니다');
    });
    var bcp = document.getElementById('btnCertPng');
    if (bcp) bcp.addEventListener('click', downloadCertPng);
    var bpr = document.getElementById('btnCertPrint');
    if (bpr) bpr.addEventListener('click', printCert);
    var bbp = document.getElementById('btnBadgePng');
    if (bbp) bbp.addEventListener('click', downloadBadgePng);
    var clist = document.getElementById('certList');
    if (clist) clist.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-cert-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-cert-act');
      var id = b.getAttribute('data-id');
      var cert = null;
      S.certs.forEach(function (c) { if (c.id === id) cert = c; });
      if (!cert) return;
      if (act === 'load') { loadCertToForm(cert); showToast('수료증을 불러왔습니다 — PNG·인쇄를 다시 받을 수 있어요'); }
      else if (act === 'png') { loadCertToForm(cert); downloadCertPng(); }
      else if (act === 'print') { loadCertToForm(cert); printCert(); }
      else if (act === 'del') {
        S.certs = S.certs.filter(function (c) { return c.id !== id; });
        save(); renderCertList(); drawCertPreview(); renderDashboard();
        showToast('발급 기록을 삭제했습니다');
      }
    });
    var bv = document.getElementById('btnVerify');
    if (bv) bv.addEventListener('click', verifyCert);
    var vi = document.getElementById('verifyInput');
    if (vi) vi.addEventListener('keydown', function (e) { if (e.key === 'Enter') verifyCert(); });

    /* ---------- 매칭 ---------- */
    var bto = document.getElementById('btnTalentOpen');
    if (bto) bto.addEventListener('click', openTalentForm);
    var btc = document.getElementById('btnTalentCancel');
    if (btc) btc.addEventListener('click', function () { var c = document.getElementById('talentAddCard'); if (c) c.hidden = true; });
    var bts = document.getElementById('btnTalentSave');
    if (bts) bts.addEventListener('click', saveTalent);
    var tfc = document.getElementById('talentFilterChips');
    if (tfc) tfc.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-tf]') : null;
      if (!b) return;
      S.talentFilter = b.getAttribute('data-tf');
      save(); renderTalent();
    });
    var tg = document.getElementById('talentGrid');
    if (tg) tg.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-t-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-t-act');
      var id = b.getAttribute('data-id');
      if (act === 'del') {
        S.talent = S.talent.filter(function (t) { return t.id !== id; });
        save(); renderTalent(); fillExpertSelect(); renderDashboard();
        showToast('인재 카드를 삭제했습니다');
      } else if (act === 'use') {
        var t = null;
        S.talent.forEach(function (x) { if (x.id === id) t = x; });
        if (!t) return;
        var df = document.getElementById('dqField'); if (df) df.value = t.field;
        fillExpertSelect(t.id);
        var dc = document.getElementById('dqClient');
        if (dc && dc.scrollIntoView) { try { dc.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {} }
        if (dc) dc.focus();
        showToast(t.name + ' 전문가를 의뢰서에 지정했습니다 — 의뢰인·문제를 적어 주세요');
      }
    });
    var bdm = document.getElementById('btnDraftMake');
    if (bdm) bdm.addEventListener('click', makeDraft);
    var bdc = document.getElementById('btnDraftClear');
    if (bdc) bdc.addEventListener('click', function () {
      ['dqClient', 'dqContact', 'dqProblem', 'dqResult', 'dqBudget', 'dqSchedule', 'dqRegion'].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
      var out = document.getElementById('dqOutput'); if (out) out.value = '';
      S.draft = null; save();
      showToast('입력을 비웠습니다');
    });
    var bdcp = document.getElementById('btnDraftCopy');
    if (bdcp) bdcp.addEventListener('click', function () {
      var out = document.getElementById('dqOutput');
      var txt = out ? out.value : '';
      if (!txt) { showToast('먼저 [요청서 초안 만들기]를 눌러 주세요'); return; }
      copyText(txt, '의뢰 요청서 초안을 복사했습니다');
    });
    var bds = document.getElementById('btnDraftSave');
    if (bds) bds.addEventListener('click', saveDraftToBoard);
    var rlist = document.getElementById('reqList');
    if (rlist) {
      rlist.addEventListener('change', function (e) {
        var sel = e.target;
        if (!sel.getAttribute || !sel.hasAttribute('data-req-status')) return;
        var id = sel.getAttribute('data-id');
        S.requests.forEach(function (r) { if (r.id === id) r.status = sel.value; });
        save(); renderRequests(); renderDashboard();
        showToast('의뢰 상태를 「' + sel.value + '」(으)로 바꿨습니다');
      });
      rlist.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-req-del]') : null;
        if (!b) return;
        var id = b.getAttribute('data-id');
        S.requests = S.requests.filter(function (r) { return r.id !== id; });
        save(); renderRequests(); renderDashboard();
        showToast('의뢰를 삭제했습니다');
      });
    }

    /* ---------- 시뮬레이터 ---------- */
    var si = document.getElementById('simInputs');
    if (si) si.addEventListener('input', function (e) {
      var t = e.target;
      var key = t.getAttribute && t.getAttribute('data-sim');
      if (!key) return;
      var f = null;
      SIM_FIELDS.forEach(function (x) { if (x.key === key) f = x; });
      var v = num(t.value, 0);
      if (f) {
        if (f.min !== undefined && v < f.min) v = f.min;
        if (f.max !== undefined && v > f.max) v = f.max;
      }
      S.sim[key] = v;
      saveSoon();
      renderSimOutputs();
      renderDashboard();
    });
    var spr = document.getElementById('simPresetRow');
    if (spr) spr.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-preset]') : null;
      if (!b) return;
      applyPreset(b.getAttribute('data-preset'));
    });

    /* ---------- 벤치마크 · 데이터 ---------- */
    var bb = document.getElementById('btnBackup');
    if (bb) bb.addEventListener('click', downloadBackup);
    var fr = document.getElementById('fileRestore');
    if (fr) fr.addEventListener('change', function () { handleRestoreFile(fr.files && fr.files[0]); fr.value = ''; });
    var br = document.getElementById('btnReset');
    if (br) br.addEventListener('click', function () {
      var box = document.getElementById('resetConfirm');
      box.hidden = false;
      box.innerHTML = '<span>정말 전체 초기화할까요? 코스·퀴즈·수료증·인재·의뢰가 예시 데이터로 돌아갑니다.</span>' +
        '<button type="button" class="btn small danger" data-reset-yes>초기화</button>' +
        '<button type="button" class="btn small ghost" data-reset-no>취소</button>';
    });
    var rc = document.getElementById('restoreConfirm');
    if (rc) rc.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-restore-yes]')) { if (pendingRestore) applyRestored(pendingRestore); pendingRestore = null; rc.hidden = true; rc.innerHTML = ''; }
      else if (e.target.closest && e.target.closest('[data-restore-no]')) { pendingRestore = null; rc.hidden = true; rc.innerHTML = ''; }
    });
    var rs = document.getElementById('resetConfirm');
    if (rs) rs.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-reset-yes]')) { rs.hidden = true; rs.innerHTML = ''; resetAllState(); }
      else if (e.target.closest && e.target.closest('[data-reset-no]')) { rs.hidden = true; rs.innerHTML = ''; }
    });
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    S = loadState();
    if (!S.pendingCertNo) S.pendingCertNo = genCertNo(todayStr());

    injectIcons(document);
    var bl = document.getElementById('brandLogo'); if (bl) bl.innerHTML = ic('cap');
    var fl = document.getElementById('footLogo'); if (fl) fl.innerHTML = ic('cap');
    var he = document.getElementById('heroEyebrowIc'); if (he) he.innerHTML = ic('sparkle');
    var gi = document.getElementById('guideIc'); if (gi) gi.innerHTML = ic('cap');
    var shi = document.getElementById('shareIcon'); if (shi) shi.innerHTML = ic('share');

    var hash = String(location.hash || '').replace('#', '');
    if (hash && TABS.some(function (t) { return t.id === hash; })) currentTab = hash;
    buildTabbar();
    buildSimInputs();
    var df = document.getElementById('dqField');
    fillFieldSelect(df, (D.fields || [])[0]);
    var tf = document.getElementById('tField');
    fillFieldSelect(tf, (D.fields || [])[0]);
    bindEvents();
    applyFont(S.fontLevel);
    syncBuilderForm();
    syncSimInputs();

    var la = S.lastAttempt;
    fillCertFrom(la && la.passed ? la.name : '', S.course.title, la && la.passed ? String(la.score) : '', todayStr(), false);

    renderBuilder();
    renderQuiz();
    renderCertList();
    renderTalent();
    renderRequests();
    fillExpertSelect();
    renderSimOutputs();
    renderBench();
    renderDashboard();
    showTab(currentTab, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
