/* ============================================================
 * 공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 — permit.js
 * 「📋 인허가·보완 자동화」 탭 (18번째 탭)
 * · 상가 재생 인허가 4트랙(용도변경 · 대수선·리모델링 · RE:CORE·지자체 공모 · LH 비주택 매입약정)
 * · 트랙별 자동 서류 체크리스트(localStorage) · 제출 단계 진행바(사전검토→서류취합→접수→보완대응→허가/승인)
 * · 상가 재생 보완요청 방어 8선 · 보완 요청 D-Day 트래커 · 1장 인허가·보완 대응 브리프(복사·A4 인쇄)
 * · 매물 스튜디오(gongsilRegen.v1) · 정부 로드맵·RE:CORE(gongsilRegen.roadmap.v1) 자동 연동
 * · 자체 저장 키: localStorage['gongsilRegen.permit.v1'] · 외부 요청 0건 · 규칙 기반 참고용
 * ============================================================ */
(function () {
  'use strict';
  var KEY = 'gongsilRegen.permit.v1';
  var MAIN_KEY = 'gongsilRegen.v1';
  var ROADMAP_KEY = 'gongsilRegen.roadmap.v1';
  var VER = '1.5.0';
  var $ = function (id) { return document.getElementById(id); };
  var tTimer = null;
  function toast(msg) { var el = $('toast'); if (!el) return; el.textContent = msg; el.classList.add('show'); clearTimeout(tTimer); tTimer = setTimeout(function () { el.classList.remove('show'); }, 2600); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function copyText(text, msg) {
    if (!text) { toast('복사할 내용이 없어요.'); return; }
    function fb() { try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); document.body.removeChild(ta); toast(ok ? (msg || '복사했어요.') : '복사에 실패했습니다. 직접 선택해 복사해 주세요.'); } catch (e) { toast('복사가 막혔어요.'); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(msg || '복사했어요.'); }, fb); else fb();
  }
  function fmt(v, d) { var x = Number(v); if (!isFinite(x)) return '—'; return x.toLocaleString('ko-KR', { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d == null ? 0 : d }); }
  function pad2(x) { return x < 10 ? '0' + x : '' + x; }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fileStamp() { var d = new Date(); return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function today() { var d = new Date(); return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function ic(name) { return '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-' + name + '"></use></svg>'; }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 실패 무시 */ } }

  /* ============================================================
   * 데이터
   * ============================================================ */
  var ST_OPTS = [['todo', '미착수'], ['doing', '작성중'], ['done', '완료'], ['reject', '보완요청']];
  var ST_LABEL = { todo: '미착수', doing: '작성중', done: '완료', reject: '보완요청' };
  var STAGES = ['사전검토', '서류취합', '접수', '보완대응', '허가/승인'];
  var STAGE_DESC = [
    '사전검토 — 토지이음·건축물대장·등기부로 규제와 권리관계를 먼저 확인하는 단계입니다.',
    '서류취합 — 트랙별 체크리스트의 서류를 모으고 도면·동의서·검토서를 갖추는 단계입니다.',
    '접수 — 세움터·지자체 민원 창구·공모 접수처에 신청서와 첨부를 제출한 단계입니다.',
    '보완대응 — 보완 요청(리젝)을 받아 D-Day 안에 사유별로 대응하는 단계입니다.',
    '허가/승인 — 허가·승인(또는 공고 선정) 결과를 확인하고 후속 절차로 넘어가는 단계입니다.'
  ];

  var TRACKS = [
    { id: 'use', name: '① 용도변경', sub: '근생 → 주거·숙박·창고·공유오피스', law: '건축법 제19조',
      desc: '근린생활시설을 주거(공동주택)·숙박·창고·공유오피스로 바꾸는 트랙입니다. 시설군이 바뀌면 허가, 같은 시설군 안이면 신고이며 내화·소방·주차·용도지역 허용 여부가 핵심입니다.' },
    { id: 'alter', name: '② 대수선·리모델링', sub: '구조 · 외벽 · 내부', law: '건축법 제2조·제11조·제14조',
      desc: '기둥·보·내력벽·지붕틀 보강, 외벽 마감·단열·창호 교체 등 주요 구조부를 수선하는 트랙입니다. 규모에 따라 허가/신고가 갈리고 구조안전·소방·에너지 검토가 필요합니다.' },
    { id: 'recore', name: '③ RE:CORE·지자체 공모', sub: '장기공실 10호+ · 임대인 동의 · 상생협약', law: '원도심 RE:CORE 공모(2027-01 접수 예정) · 주거전환 특별법안은 심의 중',
      desc: '원도심 RE:CORE 등 지자체 공모 사전 행정 트랙입니다. 1년 이상 장기 공실상가 10호+ · 임대인(건물주) 동의 · 10년 운영계획·상생협약이 관문이며, 신청 주체는 광역지자체입니다.' },
    { id: 'lh', name: '④ LH 비주택 매입약정', sub: '비주택 리모델링 매입약정 사전 서류', law: 'LH 비주택 리모델링 매입임대 공고 기준',
      desc: '상가·오피스·모텔 등 비주택을 리모델링해 LH 매입약정을 추진할 때의 사전 서류 트랙입니다. 공고 조건·주차·소방·지구단위계획 충족이 필수이고 선정을 보장하지 않습니다.' }
  ];

  var DEFEND = [
    { id: 'd1', t: '주차장 추가 확보', d: '용도변경·주거전환 시 부설주차장 법정대수 미달 — 주차 구획 재배치, 인근 주차장 임대, 기계식 주차, 지자체 조례 완화 기준 확인.',
      tip: '부설주차장 법정대수 재산정 · 인근 주차장 임대 계약 · 기계식 주차 도면' },
    { id: 'd2', t: '내화/방화구획', d: '숙박·주거 전환 시 내화구조·방화구획 기준(건축법 시행령 제56조 등) 부적합 — 2층 이상은 구조·방화 전문가 검토.',
      tip: '내화구조·방화구획 검토서 · 단열재 등급 · 피난 동선 도면' },
    { id: 'd3', t: '피난계단·스프링클러', d: '2층 이상 숙박·주거·다중이용업소는 피난계단·스프링클러·완강기 등 소방시설법 기준 — 소방서 사전 협의가 필요.',
      tip: '소방서 사전 협의 메모 · 스프링클러·피난계단 계획 도면' },
    { id: 'd4', t: '정화조 용량', d: '세대·객실 증가로 오수 발생량이 늘면 정화조 용량 재산정(하수도법) — 증설 공간·비용을 사업비에 반영.',
      tip: '오수 발생량 산정 · 정화조 용량 증설 견적 · 하수도법 기준 확인' },
    { id: 'd5', t: '위반건축물 해제', d: '불법 증축·용도 불일치가 있으면 시정·이행강제금 후 허가 — 건축물대장 현황도로 먼저 확인.',
      tip: '건축물대장 현황도 열람 · 위반건축물 시정 계획 · 이행강제금 확인' },
    { id: 'd6', t: '임대인/구분소유자 동의율', d: '임대차·집합건물 구분소유자 동의율 미달은 반려 사유 — 서명·인감·소유자 변동까지 확인.',
      tip: '동의서 양식 배부 · 구분소유자 명부 확인(등기부) · 동의율 계산' },
    { id: 'd7', t: '주거전환 특별법안 미확정 주의', d: '「도심 유휴 상가·업무시설 주거전환 특별법안」은 심의 중 법안으로 확정 법령이 아닙니다 — 현행 건축법·주차장법·소방시설법 기준으로 신청하세요.',
      tip: '현행 법령 기준 체크 · 특별법안 확정 여부 재확인' },
    { id: 'd8', t: 'RE:CORE 10년 운영계획 상한', d: 'RE:CORE는 10년 운영계획·임대료 상한·상생협약이 조건 — 임대료 상한 초과·운영계획 미흡은 반려·선정 탈락 사유.',
      tip: '10년 운영계획서 · 임대료 상한 시뮬레이터 · 상생협약(안)' }
  ];
  var REJ_REASONS = DEFEND.map(function (x) { return x.t; }).concat(['직접 입력 (기타 보완 사유)']);

  /* 트랙별 서류: c(ctx) 가 문자열을 반환하면 포함(사유), 빈값이면 제외. c 가 없으면 w 를 사유로 항상 포함 */
  var DOCS = {
    use: [
      { id: 'u01', n: '용도변경 허가(신고) 신청서', d: '건축법 제19조 — 시설군이 바뀌면 허가, 같은 시설군 안이면 신고', w: '모든 용도변경 공통' },
      { id: 'u02', n: '건축물대장 · 현황도', d: '층별 용도·면적·위반건축물 여부 확인', w: '공부 확인' },
      { id: 'u03', n: '용도지역 · 지구단위계획 허용 용도 확인서', d: '토지이음 — 해당 용도가 허용되는지 확인', w: '허용 용도 확인' },
      { id: 'u04', n: '변경 전·후 용도 비교표', d: '시설군 분류(1~10 시설군)와 변경 내역 정리', w: '용도 분류 확인' },
      { id: 'u05', n: '변경 설계도면 (평면도·입면도·배치도)', d: '변경 부분을 구분 표시한 도면', w: '설계도서 필수' },
      { id: 'u06', n: '임대인 · 구분소유자 동의서', d: '임대차·집합건물이면 소유자·구분소유자 동의', w: '권리자 동의 확인' },
      { id: 'u07', n: '구조안전 확인서 (구조기술사)', d: '용도 변경(주거·숙박)에 따른 내력·내진 검토', c: function (x) { return x.m2 >= 200 ? ('매물 ' + fmt(x.m2) + '㎡ — 구조 검토 필요') : ''; } },
      { id: 'u08', n: '내화구조 · 방화구획 검토서', d: '숙박·주거 전환 시 내화구조·방화구획(건축법 시행령 제56조 등) 기준 확인', w: '주거·숙박 전환 시 확인' },
      { id: 'u09', n: '피난계단 · 스프링클러 등 소방시설 계획서', d: '2층 이상·숙박·다중이용업소 소방시설·피난 동선', w: '소방·피난 확인' },
      { id: 'u10', n: '소방동의서 (소방서 협의)', d: '용도변경 시 소방관서 동의', w: '소방서 협의' },
      { id: 'u11', n: '부설주차장 확보 계획서', d: '변경 용도에 맞는 부설주차장 설치기준(지자체 조례) 재산정', c: function (x) { return '현재 주차 ' + x.parking + '대 — 용도별 법정 주차대수 재산정'; } },
      { id: 'u12', n: '오수 · 정화조 용량 검토서', d: '세대·객실 증가 시 오수 발생량·정화조 용량 재산정(하수도법)', w: '정화조 용량 확인' },
      { id: 'u13', n: '위반건축물 시정 · 이행강제금 확인서', d: '위반건축물이 있으면 시정 후 용도변경 신청', w: '위반건축물 확인' },
      { id: 'u14', n: '에너지절약계획서', d: '에너지절약 설계기준 — 제출 대상 규모 확인', c: function (x) { return x.m2 >= 500 ? ('매물 ' + fmt(x.m2) + '㎡') : ''; } },
      { id: 'u15', n: '「주거전환 특별법안」 적용 여부 확인 메모', d: '심의 중 법안 — 확정 법령이 아니므로 현행 건축법·주차장법·소방시설법 기준으로 검토', w: '현행 법령 기준 검토' }
    ],
    alter: [
      { id: 'a01', n: '대수선 허가(신고) 신청서', d: '건축법 제11조·제14조 — 규모에 따라 허가 또는 신고', w: '모든 대수선·리모델링 공통' },
      { id: 'a02', n: '건축물대장 · 현황도', d: '기존 건축물 구조·현황·위반건축물 여부 확인', w: '공부 확인' },
      { id: 'a03', n: '변경 전·후 설계도면', d: '구조부·외벽·내부 변경 부위를 구분 표시', w: '설계도서 필수' },
      { id: 'a04', n: '구조안전 확인서 (구조기술사 · 내진)', d: '기둥·보·내력벽·지붕틀 보강 안전 검토', w: '대수선 핵심 서류' },
      { id: 'a05', n: '내화 · 방화구획 보강 계획서', d: '리모델링에 따른 내화구조·방화구획 보강 계획', w: '방화구획 확인' },
      { id: 'a06', n: '소방 · 피난 시설 계획서', d: '스프링클러·피난계단·완강기 등 소방시설 계획', w: '소방·피난 확인' },
      { id: 'a07', n: '외벽 마감 · 단열 · 창호 계획서', d: '외부 마감재·단열·창호 변경 범위와 사양', w: '외벽·단열 확인' },
      { id: 'a08', n: '미관 · 경관 협의서', d: '지구단위계획·경관지구의 외관 기준 확인', w: '외관 기준 확인' },
      { id: 'a09', n: '에너지절약계획서', d: '에너지절약 설계기준 — 제출 대상 규모 확인', c: function (x) { return x.m2 >= 500 ? ('매물 ' + fmt(x.m2) + '㎡') : ''; } },
      { id: 'a10', n: '그린리모델링 · 이자지원 신청서 (해당 시)', d: '그린리모델링 이자지원 등 에너지 지원사업 검토', w: '해당 시 신청' },
      { id: 'a11', n: '공사 감리 · 시공 계약서 (공사비 내역 포함)', d: '공사비 내역·일정·감리 계약 확인', w: '공사 계약 확인' },
      { id: 'a12', n: '주차 · 접도 · 대지경계 확인서', d: '주차 구획·접도 요건·대지경계 변동 여부 확인', w: '대지·주차 확인' },
      { id: 'a13', n: '일조 · 이격 검토서 (주거 전환 동반 시)', d: '증축·외벽 변경이 일조·이격 기준에 미치는 영향', w: '일조·이격 확인' }
    ],
    recore: [
      { id: 'r01', n: '장기공실(1년 이상) 실태 확인서 · 증빙', d: '공실 사진·임대차 종료 확인·공실 기간 증빙', w: 'RE:CORE 필수 요건' },
      { id: 'r02', n: '10호 이상 공실 묶음 목록표', d: '1년 이상 장기 공실상가 10호+ 묶음 내역', c: function (x) { if (x.vacant == null) return '로드맵 자가진단 미입력 — 공실 호수 확인 필요'; return '로드맵 자가진단 장기 공실 ' + x.vacant + '호' + (x.vacant >= 10 ? ' — 10호+ 요건 충족' : ' — 10호+ 필요(현재 미충족)'); } },
      { id: 'r03', n: '임대인(건물주) 동의서 · 참여 확약서', d: '건물주 동의·10년 운영 참여 확약', w: 'RE:CORE 필수 요건' },
      { id: 'r04', n: '구분소유자 동의율 확인서 (집합건물)', d: '집합건물 구분소유자 동의율·명부 확인', w: '동의율 확인' },
      { id: 'r05', n: '10년 운영계획서 (임대료 상한 · 상생협약 포함)', d: '10년 운영계획·임대료 상한·운영 주체', w: 'RE:CORE 필수 요건' },
      { id: 'r06', n: '상생협약(안)', d: '임대료 상한·운영 계획을 담은 상생협약 초안', w: '상생협약 확인' },
      { id: 'r07', n: '사업구역 지정 · 지자체 공모 신청서', d: '신청 주체는 광역지자체 — 사업구역·공모 신청 서류', w: '공모 신청 확인' },
      { id: 'r08', n: '소유권 · 권리관계 확인서', d: '등기사항증명서·건축물대장·권리 제한 확인', w: '권리관계 확인' },
      { id: 'r09', n: '도시쇠퇴 · 지역 여건 진단 자료', d: '인구·상권·쇠퇴 지표 등 지역 여건 진단', w: '지역 여건 확인' },
      { id: 'r10', n: '특화거점 · 연계 사업 계획서', d: '특화거점·연계 사업 구상', w: '특화거점 확인' },
      { id: 'r11', n: '사업비 · 재원 조달 계획서', d: '사업비 산정·국비·지방비·민간 재원 계획', w: '재원 계획 확인' },
      { id: 'r12', n: '주거전환 14개 체크리스트', d: '로드맵 탭 주거전환 14개 설계 체크리스트', c: function (x) { return x.chk14 == null ? '로드맵 주거전환 14개 체크 미입력' : ('로드맵 14개 체크 ' + x.chk14 + '/14 완료'); } },
      { id: 'r13', n: '지자체 사전 협의 메모 (담당 부서)', d: '광역·기초지자체 담당 부서 사전 협의 기록', w: '사전 협의 확인' }
    ],
    lh: [
      { id: 'l01', n: 'LH 매입약정 공고 확인 · 사업 신청서', d: 'LH 비주택 리모델링 매입약정 공고 조건 확인 후 신청', w: '공고·신청 확인' },
      { id: 'l02', n: '건물 소유권 확인 (등기사항증명서 · 매매계약서)', d: '소유권·권리 제한·매매 계약 관계 확인', w: '권리 확인' },
      { id: 'l03', n: '비주택 건축물 현황 · 도면', d: '상가·오피스·모텔 등 비주택 현황과 도면', w: '건물 현황 확인' },
      { id: 'l04', n: '리모델링 사업계획서 (공정·공사비·일정)', d: '리모델링 범위·공정·공사비·일정', w: '사업계획 확인' },
      { id: 'l05', n: '공사비 산출 내역서', d: '공종별 공사비 산출 내역', w: '공사비 확인' },
      { id: 'l06', n: '감정평가 · 매입가 산정 참고자료', d: '감정평가·매입가 산정 관련 자료', w: '매입가 확인' },
      { id: 'l07', n: '주차 · 소방 · 지구단위계획 충족 확인서', d: '공고 기준 주차·소방·지구단위계획 충족 여부', w: '공고 기준 확인' },
      { id: 'l08', n: '임대 운영 계획서 (LH 임대 조건)', d: 'LH 임대 조건에 맞는 운영 계획', w: '운영계획 확인' },
      { id: 'l09', n: '자금조달 · 자부담 확약서', d: '자금조달 계획과 자부담 확약', w: '자금 계획 확인' },
      { id: 'l10', n: '현장 실사 · 권리분석 자료', d: '현장 실사 기록·권리분석 결과', w: '실사 확인' },
      { id: 'l11', n: 'LH 사전 협의 메모', d: 'LH 담당 부서 사전 협의 기록', w: '사전 협의 확인' },
      { id: 'l12', n: '매입약정 체결(안) — 조건·일정', d: '매입가·공사비·일정 조건 정리', w: '약정 조건 확인' }
    ]
  };

  var state = { track: 'use', stage: { use: 0, alter: 0, recore: 0, lh: 0 }, doc: {}, defend: {}, rej: [] };
  var booted = false;

  function trackById(id) { for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) return TRACKS[i]; return TRACKS[0]; }

  function load() {
    var s = lsGet(KEY); if (!s || typeof s !== 'object') return false;
    if (typeof s.track === 'string') state.track = trackById(s.track).id;
    if (s.stage && typeof s.stage === 'object') { TRACKS.forEach(function (t) { var v = parseInt(s.stage[t.id], 10); if (isFinite(v)) state.stage[t.id] = Math.max(0, Math.min(STAGES.length - 1, v)); }); }
    if (s.doc && typeof s.doc === 'object') state.doc = s.doc;
    if (s.defend && typeof s.defend === 'object') state.defend = s.defend;
    if (Array.isArray(s.rej)) state.rej = s.rej.filter(function (r) { return r && typeof r === 'object'; });
    return true;
  }
  function save() { lsSet(KEY, { v: 1, track: state.track, stage: state.stage, doc: state.doc, defend: state.defend, rej: state.rej }); }

  /* ============================================================
   * 매물 · 정부 로드맵 연동
   * ============================================================ */
  function readMain() {
    var data = lsGet(MAIN_KEY);
    if (data && data.state) return data.state;
    if (data && data.property) return data;
    try {
      if (window.GR_DATA && window.GR_DATA.PRESETS && window.GR_DATA.PRESETS[0]) {
        var p = window.GR_DATA.PRESETS[0];
        return { projectName: p.name, property: p.property };
      }
    } catch (e) {}
    return null;
  }
  function readRoadmap() {
    var s = lsGet(ROADMAP_KEY); if (!s) return null;
    var diag = s.diag || {}, check = s.check || {}, n = 0;
    ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12', 'c13', 'c14'].forEach(function (k) { if (check[k]) n++; });
    var vacant = Number(diag.vacant);
    return { vacant: isFinite(vacant) ? vacant : 0, chk14: n, hasDiag: !!s.diag };
  }
  function ctxOf() {
    var st = readMain(); if (!st) return null;
    var p = st.property || {}, rd = readRoadmap();
    var pyeong = Number(p.areaPyeong) || 0;
    return {
      name: st.projectName || '공실 상가', pyeong: pyeong, m2: pyeong * 3.305785,
      floorText: p.floor || '—', parking: Number(p.parking) || 0, ceiling: Number(p.ceilingCm) || 0,
      repair: Number(p.repairCost) || 0,
      vacant: rd && rd.hasDiag ? rd.vacant : null, chk14: rd ? rd.chk14 : null, hasRoadmap: !!rd
    };
  }

  function docList() {
    var ctx = ctxOf(), arr = DOCS[state.track] || [], out = [];
    arr.forEach(function (d) {
      var why;
      if (d.c) {
        if (!ctx) why = d.w || '매물 조건 확인 필요 — 직접 확인';
        else { why = d.c(ctx) || ''; if (!why) return; }
      } else why = d.w;
      out.push({ id: d.id, n: d.n, d: d.d, why: why, st: ST_LABEL[state.doc[d.id]] ? state.doc[d.id] : 'todo' });
    });
    return out;
  }
  function docCounts(list) { var c = { todo: 0, doing: 0, done: 0, reject: 0 }; list.forEach(function (d) { c[d.st]++; }); return c; }

  function parseDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return null; return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])); }
  function ddayOf(due, done) {
    if (done) return { cls: 'done', txt: '대응 완료' };
    var d = parseDate(due); if (!d) return { cls: 'done', txt: '기한 미정' };
    var t = new Date(); var t0 = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    var diff = Math.round((d - t0) / 86400000);
    if (diff > 0) return { cls: diff <= 3 ? 'warn' : 'ok', txt: 'D-' + diff };
    if (diff === 0) return { cls: 'warn', txt: 'D-DAY' };
    return { cls: 'over', txt: 'D+' + (-diff) + ' 지연' };
  }

  /* ============================================================
   * 렌더
   * ============================================================ */
  function renderTracks() {
    var box = $('pmtTracks'); if (!box) return;
    box.innerHTML = TRACKS.map(function (t) {
      return '<button type="button" class="pmt-track' + (state.track === t.id ? ' active' : '') + '" data-pmt-track="' + t.id + '" aria-pressed="' + (state.track === t.id) + '"><b>' + esc(t.name) + '</b><small>' + esc(t.sub) + '</small></button>';
    }).join('');
    var n = $('pmtTrackNote'); if (n) n.innerHTML = '<b>' + esc(trackById(state.track).name) + '</b> (' + esc(trackById(state.track).law) + ') — ' + esc(trackById(state.track).desc);
  }
  function renderCtx() {
    var box = $('pmtCtx'); if (!box) return;
    var x = ctxOf();
    if (!x) { box.innerHTML = '<span>매물 조건을 불러오지 못했습니다 — 매물 스튜디오에서 매물을 입력하세요</span>'; return; }
    var chips = [
      { t: '매물 <b>' + esc(x.name) + '</b>', c: '' },
      { t: '면적 <b>' + fmt(x.pyeong) + '평</b> (' + fmt(x.m2, 1) + '㎡)', c: '' },
      { t: '층 <b>' + esc(x.floorText) + '</b>', c: '' },
      { t: '주차 <b>' + x.parking + '대</b>', c: '' },
      { t: '층고 <b>' + x.ceiling + 'cm</b>', c: '' },
      { t: '수선비 <b>' + fmt(x.repair) + '만원</b>', c: '' }
    ];
    if (x.vacant != null) chips.push({ t: '장기 공실 <b>' + x.vacant + '호</b>' + (x.vacant >= 10 ? ' (10호+ 충족)' : ' (10호+ 필요)'), c: x.vacant >= 10 ? 'ok' : 'warn' });
    else chips.push({ t: '장기 공실 <b>로드맵 자가진단 미입력</b>', c: 'warn' });
    if (x.chk14 != null) chips.push({ t: '주거전환 체크 <b>' + x.chk14 + '/14</b>', c: x.chk14 === 14 ? 'ok' : '' });
    box.innerHTML = chips.map(function (c) { return '<span class="' + c.c + '">' + c.t + '</span>'; }).join('');
  }
  function renderStages() {
    var box = $('pmtStages'); if (!box) return;
    var cur = state.stage[state.track] || 0;
    box.innerHTML = STAGES.map(function (s, i) {
      var cls = i < cur ? 'done' : (i === cur ? 'current' : '');
      return '<button type="button" class="pmt-stage ' + cls + '" data-pmt-stage="' + i + '" aria-pressed="' + (i === cur) + '"><span>STEP ' + (i + 1) + '</span><b>' + esc(s) + '</b><div class="pmt-stage-bar"><i></i></div></button>';
    }).join('');
    var n = $('pmtStageNote'); if (n) n.textContent = '현재 단계: ' + (cur + 1) + '/5 ' + STAGES[cur] + ' — ' + STAGE_DESC[cur];
  }
  function renderDocs() {
    var box = $('pmtDocs'); if (!box) return;
    var list = docList(), c = docCounts(list);
    box.innerHTML = list.length ? list.map(function (d) {
      var opts = ST_OPTS.map(function (o) { return '<option value="' + o[0] + '"' + (d.st === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
      return '<div class="pmt-doc' + (d.st === 'reject' ? ' is-reject' : '') + '"><div><b>' + esc(d.n) + '</b><small>' + esc(d.d) + '</small><em>' + esc(d.why) + '</em></div>' +
        '<select class="st-' + d.st + '" data-pmt-doc="' + d.id + '" aria-label="' + esc(d.n) + ' 준비 상태">' + opts + '</select></div>';
    }).join('') : '<p class="pmt-note">표시할 서류가 없습니다.</p>';
    var total = list.length, pct = total ? Math.round(c.done / total * 100) : 0;
    var bar = $('pmtDocBar'); if (bar) bar.style.width = pct + '%';
    var stat = $('pmtDocStat'); if (stat) stat.textContent = '자동 구성 ' + total + '건 · 완료 ' + c.done + '/' + total + ' (' + pct + '%)';
    var kp = $('pmtDocKpis');
    if (kp) kp.innerHTML =
      '<div class="pmt-kpi is-hero"><span>서류 진행률</span><b>' + pct + '%</b></div>' +
      '<div class="pmt-kpi"><span>완료</span><b>' + c.done + '건</b></div>' +
      '<div class="pmt-kpi"><span>작성중 · 보완요청</span><b>' + c.doing + ' · ' + c.reject + '건</b></div>' +
      '<div class="pmt-kpi"><span>미착수</span><b>' + c.todo + '건</b></div>';
  }
  function renderDefend() {
    var box = $('pmtDefs'); if (!box) return;
    box.innerHTML = DEFEND.map(function (x, i) {
      var on = !!state.defend[x.id];
      return '<label class="pmt-def' + (on ? ' on' : '') + '"><input type="checkbox" data-pmt-def="' + x.id + '"' + (on ? ' checked' : '') + '><span><b>' + (i + 1) + '. ' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></span></label>';
    }).join('');
    var n = DEFEND.filter(function (x) { return state.defend[x.id]; }).length;
    var st = $('pmtDefStat'); if (st) st.textContent = '사전 점검 ' + n + '/8';
  }
  function renderRej() {
    var box = $('pmtRejList'); if (!box) return;
    var open = 0; state.rej.forEach(function (r) { if (!r.done) open++; });
    var st = $('pmtRejStat'); if (st) st.textContent = '진행 ' + open + '건 · 전체 ' + state.rej.length + '건';
    if (!state.rej.length) { box.innerHTML = '<p class="pmt-note">아직 기록된 보완 요청이 없습니다. 보완 요청을 받으면 사유·기한·담당자를 적고 [보완 요청 기록 추가]를 누르세요.</p>'; return; }
    box.innerHTML = state.rej.map(function (r) {
      var dd = ddayOf(r.due, r.done);
      return '<div class="pmt-rej' + (r.done ? ' done' : '') + '"><span class="pmt-dday ' + dd.cls + '">' + dd.txt + '</span>' +
        '<div><b>' + esc(r.reason || '보완 사유') + '</b><small>기한 ' + esc(r.due || '미정') + ' · 담당 ' + esc(r.owner || '미지정') + (r.memo ? ' · ' + esc(r.memo) : '') + '</small></div>' +
        '<span class="pmt-rej-acts"><button type="button" data-pmt-rej-done="' + r.id + '">' + (r.done ? '완료 취소' : '대응 완료') + '</button><button type="button" data-pmt-rej-del="' + r.id + '">삭제</button></span></div>';
    }).join('');
  }

  /* ============================================================
   * 1장 인허가·보완 대응 브리프
   * ============================================================ */
  function briefText() {
    var tr = trackById(state.track), x = ctxOf(), docs = docList(), c = docCounts(docs), cur = state.stage[state.track] || 0;
    var defDone = DEFEND.filter(function (d) { return state.defend[d.id]; }).length;
    var L = [];
    L.push('【공실 상가 재생 프로젝트 v1.5 · 1장 인허가·보완 대응 브리프】');
    L.push('작성: ' + today());
    L.push('트랙: ' + tr.name + ' (' + tr.law + ')');
    L.push('제출 단계: ' + (cur + 1) + '/5 ' + STAGES[cur]);
    L.push('');
    L.push('■ 매물 · 로드맵 조건 (자동 연동)');
    if (x) {
      L.push('- 매물: ' + x.name + ' · ' + fmt(x.pyeong) + '평(' + fmt(x.m2, 1) + '㎡) · ' + x.floorText + ' · 주차 ' + x.parking + '대 · 층고 ' + x.ceiling + 'cm');
      L.push('- 장기 공실 호수: ' + (x.vacant == null ? '로드맵 자가진단 미입력' : x.vacant + '호') + ' · 주거전환 14개 체크: ' + (x.chk14 == null ? '미입력' : x.chk14 + '/14'));
    } else L.push('- 매물 조건을 불러오지 못했습니다.');
    L.push('');
    L.push('■ 트랙별 서류 체크리스트 (' + docs.length + '건 · 완료 ' + c.done + ' · 작성중 ' + c.doing + ' · 미착수 ' + c.todo + ' · 보완요청 ' + c.reject + ')');
    docs.forEach(function (d, i) { L.push((i + 1) + '. [' + ST_LABEL[d.st] + '] ' + d.n + ' — ' + d.d + ' (' + d.why + ')'); });
    L.push('');
    L.push('■ 상가 재생 보완요청 방어 8선 (' + defDone + '/8)');
    DEFEND.forEach(function (d, i) { L.push((i + 1) + '. [' + (state.defend[d.id] ? '점검 완료' : '미점검') + '] ' + d.t + ' — ' + d.tip); });
    L.push('');
    L.push('■ 보완 요청 대응 트래커' + (state.rej.length ? '' : ' — 기록 없음'));
    state.rej.forEach(function (r) { var dd = ddayOf(r.due, r.done); L.push('- [' + dd.txt + '] ' + (r.reason || '') + ' | 기한 ' + (r.due || '미정') + ' | 담당 ' + (r.owner || '미지정') + (r.memo ? ' | ' + r.memo : '')); });
    L.push('');
    L.push('■ 공식 조회');
    L.push('- 세움터(건축행정시스템): https://cloud.eais.go.kr/');
    L.push('- 토지이음: https://www.eum.go.kr/');
    L.push('- LH 청약플러스: https://apply.lh.or.kr/');
    L.push('');
    L.push('※ 규칙 기반 참고용 초안입니다. 실시간 지자체 인허가 API·세움터·토지이음·LH 공고 데이터는 연동하지 않습니다. 「도심 유휴 상가·업무시설 주거전환 특별법안」은 심의 중 법안으로 확정 법령이 아닙니다. RE:CORE 신청 주체는 광역지자체이며 선정·지원금·수익을 보장하지 않습니다. 최종 기준은 세움터·토지이음·해당 시청·LH 공고에서 반드시 확인하세요.');
    L.push('공실 상가 재생 프로젝트 v1.5 · ' + (typeof location !== 'undefined' ? location.href.split('#')[0] : ''));
    return L.join('\n');
  }

  function printHtml() {
    var tr = trackById(state.track), x = ctxOf(), docs = docList(), c = docCounts(docs), cur = state.stage[state.track] || 0;
    var h = '<div class="pmt-ps-top"><h1>1장 인허가·보완 대응 브리프</h1><div class="pmt-ps-sub">공실 상가 재생 프로젝트 v1.5 · ' + esc(today()) + '</div></div>';
    h += '<div class="pmt-ps-note">' + esc(tr.name) + ' (' + esc(tr.law) + ') · 제출 단계 ' + (cur + 1) + '/5 ' + esc(STAGES[cur]) + '</div>';
    h += '<h2>매물 · 로드맵 조건</h2><table>';
    if (x) {
      h += '<tr><th>매물</th><td>' + esc(x.name) + '</td></tr>';
      h += '<tr><th>규모</th><td>' + fmt(x.pyeong) + '평 (' + fmt(x.m2, 1) + '㎡) · ' + esc(x.floorText) + ' · 주차 ' + x.parking + '대 · 층고 ' + x.ceiling + 'cm</td></tr>';
      h += '<tr><th>장기 공실 · 주거전환 체크</th><td>' + (x.vacant == null ? '로드맵 자가진단 미입력' : x.vacant + '호') + ' · ' + (x.chk14 == null ? '미입력' : x.chk14 + '/14') + '</td></tr>';
    } else h += '<tr><td>매물 조건을 불러오지 못했습니다.</td></tr>';
    h += '</table>';
    h += '<h2>트랙별 서류 체크리스트 (완료 ' + c.done + ' · 작성중 ' + c.doing + ' · 미착수 ' + c.todo + ' · 보완요청 ' + c.reject + ' / ' + docs.length + '건)</h2><table>';
    docs.forEach(function (d) { h += '<tr><td class="st ' + d.st + '">' + ST_LABEL[d.st] + '</td><td><b>' + esc(d.n) + '</b><br>' + esc(d.d) + '<br><span class="pmt-ps-why">' + esc(d.why) + '</span></td></tr>'; });
    h += '</table>';
    h += '<h2>보완요청 방어 8선 (' + DEFEND.filter(function (d) { return state.defend[d.id]; }).length + '/8 점검)</h2><ul>';
    DEFEND.forEach(function (d) { h += '<li>' + (state.defend[d.id] ? '☑' : '☐') + ' <b>' + esc(d.t) + '</b> — ' + esc(d.tip) + '</li>'; });
    h += '</ul>';
    h += '<h2>보완 요청 대응 트래커</h2>';
    if (state.rej.length) {
      h += '<table><tr><th>D-Day</th><th>보완 사유</th><th>기한</th><th>담당</th><th>메모</th></tr>';
      state.rej.forEach(function (r) { var dd = ddayOf(r.due, r.done); h += '<tr><td>' + esc(dd.txt) + '</td><td>' + esc(r.reason || '') + '</td><td>' + esc(r.due || '—') + '</td><td>' + esc(r.owner || '—') + '</td><td>' + esc(r.memo || '') + '</td></tr>'; });
      h += '</table>';
    } else h += '<p>등록된 보완 요청이 없습니다.</p>';
    h += '<h2>공식 조회</h2><table><tr><th>세움터(건축행정시스템)</th><td>https://cloud.eais.go.kr/</td></tr><tr><th>토지이음</th><td>https://www.eum.go.kr/</td></tr><tr><th>LH 청약플러스</th><td>https://apply.lh.or.kr/</td></tr></table>';
    h += '<div class="pmt-ps-honest"><b>정직 고지 —</b> 이 브리프는 입력값·매물 조건·정부 로드맵 자가진단값으로 만든 규칙 기반 참고용 초안이며 법률·행정 자문이 아닙니다. 실시간 지자체 인허가 API는 연동하지 않습니다. 「주거전환 특별법안」은 심의 중 법안으로 확정 법령이 아니고, RE:CORE 신청 주체는 광역지자체이며 선정·지원금·수익을 보장하지 않습니다. 최종 기준은 세움터·토지이음·해당 시청·LH 공고 원문에서 확인하세요.</div>';
    h += '<div class="pmt-ps-foot">공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 · ' + esc(todayISO()) + '</div>';
    return h;
  }

  function render(announce) {
    if (!booted) return;
    renderTracks(); renderCtx(); renderStages(); renderDocs(); renderDefend(); renderRej();
    var b = $('pmtBrief'); if (b) b.textContent = briefText();
    if (announce) toast('1장 인허가·보완 대응 브리프를 갱신했어요.');
  }
  function renderBriefOnly() { var b = $('pmtBrief'); if (b) b.textContent = briefText(); }

  /* ============================================================
   * 동작
   * ============================================================ */
  function doPrint() {
    var ps = $('pmtPrintSheet'); if (!ps) return;
    ps.innerHTML = printHtml();
    document.body.classList.add('pmt-printing');
    try { window.print(); } catch (e) {}
    toast('A4 인쇄 화면을 열었습니다.');
  }

  function init() {
    var sec = $('panel-permit'); if (!sec) return;
    load();
    booted = true;

    var sel = $('pmtRejReason');
    if (sel) sel.innerHTML = REJ_REASONS.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('');

    sec.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      var id = t.getAttribute('data-pmt-doc');
      if (id) { state.doc[id] = t.value; save(); renderDocs(); renderBriefOnly(); return; }
      var did = t.getAttribute('data-pmt-def');
      if (did) { state.defend[did] = !!t.checked; save(); renderDefend(); renderBriefOnly(); return; }
    });
    sec.addEventListener('click', function (e) {
      var tr = e.target.closest ? e.target.closest('[data-pmt-track]') : null;
      if (tr) { state.track = tr.getAttribute('data-pmt-track'); save(); render(true); return; }
      var stg = e.target.closest ? e.target.closest('[data-pmt-stage]') : null;
      if (stg) { state.stage[state.track] = parseInt(stg.getAttribute('data-pmt-stage'), 10) || 0; save(); renderStages(); renderBriefOnly(); toast('제출 단계: ' + STAGES[state.stage[state.track]]); return; }
      var b = e.target.closest ? e.target.closest('[data-pmt-act]') : null;
      if (b) {
        var act = b.getAttribute('data-pmt-act');
        if (act === 'copy') copyText(briefText(), '1장 인허가·보완 대응 브리프를 복사했습니다.');
        else if (act === 'print') doPrint();
        return;
      }
      if (e.target && e.target.id === 'pmtRejAdd') {
        var reason = $('pmtRejReason') ? $('pmtRejReason').value : '';
        var memo = ($('pmtRejMemo').value || '').trim();
        if (reason.indexOf('직접 입력') >= 0) { if (!memo) { toast('직접 입력을 골랐다면 사유 메모를 적어 주세요.'); $('pmtRejMemo').focus(); return; } reason = memo.slice(0, 60); }
        if (!reason) { toast('보완 사유를 골라 주세요.'); return; }
        state.rej.unshift({ id: 'r' + Date.now(), reason: reason, memo: memo, due: $('pmtRejDue') ? $('pmtRejDue').value || '' : '', owner: ($('pmtRejOwner').value || '').trim(), done: false });
        $('pmtRejMemo').value = ''; save(); renderRej(); renderBriefOnly();
        toast('보완 요청을 기록했습니다 — ' + ddayOf(state.rej[0].due, false).txt);
        return;
      }
      var rd = e.target.closest ? e.target.closest('[data-pmt-rej-done]') : null;
      if (rd) { var id1 = rd.getAttribute('data-pmt-rej-done'); state.rej.forEach(function (r) { if (r.id === id1) r.done = !r.done; }); save(); renderRej(); renderBriefOnly(); return; }
      var rl = e.target.closest ? e.target.closest('[data-pmt-rej-del]') : null;
      if (rl) { var id2 = rl.getAttribute('data-pmt-rej-del'); state.rej = state.rej.filter(function (r) { return r.id !== id2; }); save(); renderRej(); renderBriefOnly(); toast('보완 요청 기록을 삭제했습니다.'); return; }
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('pmt-printing'); });

    render(false);
  }

  window.GR_PERMIT = {
    version: VER,
    render: function () { render(false); },
    state: function () { return state; },
    docs: docList,
    brief: briefText,
    printHtml: printHtml,
    dday: ddayOf,
    tracks: TRACKS,
    stages: STAGES,
    defend: DEFEND
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
