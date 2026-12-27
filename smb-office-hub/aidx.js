/* 소기업총무실 (SMB Office Hub) v2.1 — AI 도입 우선순위 점수 진단 + 월간 점검표 (47회차 · 포스코DX 에이전티형)
   · 5영역(재무·인사·구매·영업·CS·시설·경비) 자동화 적합도 자가진단 → 점수·도입 추천 순서
   · 권한/승인선 체크리스트 · 월간 점검표 · A4 인쇄 · CSV 내보내기
   · 모든 데이터는 기존 state(localStorage)의 state.v2.aidx 아래에만 저장 — v1.0·v2.0 데이터 100% 보존
   · 외부 AI·API 연동 없음 — 규칙 기반 참고 자료 */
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
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function profile() { return st().profile || {}; }

  function defState() { return { ans: {}, checks: {}, month: '', monthChecks: {}, updatedAt: '' }; }
  function A() {
    var s = st();
    if (!s.v2 || typeof s.v2 !== 'object') s.v2 = {};
    if (!s.v2.aidx || typeof s.v2.aidx !== 'object') s.v2.aidx = defState();
    var a = s.v2.aidx;
    a.ans = a.ans || {}; a.checks = a.checks || {}; a.monthChecks = a.monthChecks || {};
    if (!a.month) { var d = new Date(); a.month = d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
    return a;
  }

  /* ---------- 5영역 자가진단 ---------- */
  var AREAS = [
    { id: 'finance', name: '재무', icon: 'coins', cls: 'gold', level: '쉬움',
      first: '전표 초안 점검·영수증 분류부터 자동화하고, 이체·납부는 대표 승인 후 실행',
      qs: [
        ['f1', '매월 세금계산서·영수증 정리와 전표 분류를 사람 손으로만 한다'],
        ['f2', '미수금·고정비 납부 일정을 엑셀·수첩으로 따로 챙긴다'],
        ['f3', '급여·4대보험·원천세 계산을 매번 손으로 다시 확인한다']
      ] },
    { id: 'hr', name: '인사', icon: 'users', cls: 'blue', level: '쉬움',
      first: '직원·4대보험 만료 D-Day 알림과 근태·연차 정리부터',
      qs: [
        ['h1', '근태·연차·휴가 계산을 수기 대장으로 관리한다'],
        ['h2', '채용 공고·지원서 정리·면접 일정 조율을 매번 처음부터 한다'],
        ['h3', '경비원 배치신고·범죄경력조회·교육 만료일을 기억이나 쪽지에 의존한다']
      ] },
    { id: 'purchase', name: '구매', icon: 'send', cls: 'violet', level: '보통',
      first: '발주·검수·청구 3자 대조와 거래처 단가 변동 점검표부터',
      qs: [
        ['p1', '거래처 견적 비교와 발주 확인을 전화·메신저로 반복한다'],
        ['p2', '납품·청구·입금 세 가지를 대조해 보는 일이 매달 생긴다'],
        ['p3', '반복 구매 물품(소모품·피복 등)의 단가 변동을 따로 기록하지 않는다']
      ] },
    { id: 'sales', name: '영업·CS', icon: 'chart', cls: 'emerald', level: '보통',
      first: '응대 문구 템플릿과 고객·거래처 상담 이력 정리부터',
      qs: [
        ['s1', '문의 응대·견적 회신에 거의 같은 답변을 매번 다시 쓴다'],
        ['s2', '고객·거래처별 상담 이력이 기억이나 메신저에 흩어져 있다'],
        ['s3', '영업 제안서·회사 소개 자료를 매번 새로 만든다']
      ] },
    { id: 'field', name: '시설·경비', icon: 'shield', cls: 'coral', level: '어려움',
      first: '현장 점검일지와 배치신고 D-Day 알림부터 — 실제 출입·CCTV 제어는 사람 승인 후에만',
      qs: [
        ['g1', '순찰·점검 일지를 종이에 쓰고 나중에 옮겨 적는다'],
        ['g2', '현장 문제(고장·민원) 접수와 전달이 전화로만 이뤄진다'],
        ['g3', '교대 근무표·결원 대체를 매달 손으로 짠다']
      ] }
  ];
  var SCALE = [{ v: 0, l: '아니오' }, { v: 1, l: '조금' }, { v: 2, l: '대부분' }, { v: 3, l: '예' }];

  var GATE_RULES = [
    { k: 'auto', t: '자동 실행 허용', ico: 'checkCircle', cls: 'emerald', d: '조회·요약·초안 작성 — 돈·계약·신고와 무관한 일',
      items: ['거래처·직원 명부 조회와 요약', '점검 일지·회의록 초안 만들기', '세금계산서·영수증 분류 초안'] },
    { k: 'confirm', t: '확인 후 실행', ico: 'eye', cls: 'gold', d: '사람이 승인 버튼을 누른 뒤에만 실행',
      items: ['발주·견적서 발송', '이체·납부 예약', '직원 안내문·문자 발송'] },
    { k: 'lock', t: '수동 잠금', ico: 'lock', cls: 'coral', d: 'AI가 실행하면 절대 안 되는 일',
      items: ['계좌 이체 실제 실행', '정부 신고 제출(4대보험·원천세·배치신고)', '비밀번호·권한 변경, 계약 체결'] }
  ];
  var GATE_CHECK = [
    ['c1', 'AI가 하는 일(조회·요약·초안)과 사람이 승인할 일(실행)을 구분해 적어 두었다'],
    ['c2', '돈이 나가는 일(이체·발주·환불)은 반드시 대표 확인 후에만 실행한다'],
    ['c3', '정부 신고(4대보험·원천세·배치신고) 제출은 담당자가 최종 확인한다'],
    ['c4', 'AI 계정은 사장님 계정과 분리하고 최소 권한만 준다'],
    ['c5', 'AI가 만든 초안은 보내기 전에 사람이 한 번 더 읽는다'],
    ['c6', '실행 기록(누가·언제·무엇을 승인)을 남긴다'],
    ['c7', '예외 기준(금액 상한·권한 밖 요청·오류 반복)을 정해 두었다'],
    ['c8', '분기 1회 권한과 승인선을 다시 점검한다']
  ];
  var MONTHLY = [
    ['m1', '전표 분류·증빙 누락 점검'],
    ['m2', '미수금·미지급금 잔액 확인'],
    ['m3', '4대보험·원천세 납부 확인'],
    ['m4', '경비원 배치신고·경력조회·교육 만료 확인'],
    ['m5', '거래처 단가·청구 3자 대조'],
    ['m6', '고정비·구독료 점검'],
    ['m7', 'AI 자동화로 줄인 시간 기록'],
    ['m8', 'AI 초안 오류·수정 사례 기록'],
    ['m9', '권한·승인선 재점검'],
    ['m10', '다음 달 도입할 자동화 1개 정하기']
  ];

  function areaScore(a, ans) { var s = 0; a.qs.forEach(function (q) { s += Number(ans[q[0]] || 0); }); return s; }
  function pctOf(s) { return Math.round(s / 9 * 100); }
  function grade(pct) {
    if (pct >= 75) return { l: '매우 높음', cls: 'emerald' };
    if (pct >= 50) return { l: '높음', cls: 'blue' };
    if (pct >= 25) return { l: '보통', cls: 'gold' };
    return { l: '낮음', cls: 'slate' };
  }
  function gate(pct) {
    if (pct >= 70) return { l: '확인 후 실행', cls: 'gold', note: '초안·요약은 자동, 돈·신고·발송은 대표 확인 후 실행' };
    if (pct >= 40) return { l: '초안만 자동', cls: 'blue', note: 'AI는 초안·정리만, 실행은 담당자가 수동' };
    return { l: '수동 잠금 유지', cls: 'coral', note: '아직 데이터 정리부터 — 자동화는 보류' };
  }
  function ranking(ans) {
    return AREAS.map(function (a, i) { var s = areaScore(a, ans); return { a: a, s: s, pct: pctOf(s), i: i }; })
      .sort(function (x, y) { return y.s - x.s || x.i - y.i; });
  }
  function monthKey(ym, id) { return ym + '|' + id; }
  function monthDone(a) { var n = 0; MONTHLY.forEach(function (m) { if (a.monthChecks[monthKey(a.month, m[0])]) n++; }); return n; }
  function gateDone(a) { var n = 0; GATE_CHECK.forEach(function (c) { if (a.checks[c[0]]) n++; }); return n; }

  function badge(txt, cls) { return '<span class="badge ' + (cls || 'slate') + '">' + esc(txt) + '</span>'; }
  function bar(pct) { return '<div class="u-meter"><div class="u-bar"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div><b style="font-variant-numeric:tabular-nums;font-size:.86rem;min-width:44px;text-align:right">' + pct + '점</b></div>'; }

  /* ---------- 렌더 ---------- */
  function render() {
    var host = document.getElementById('uax-root');
    if (!host) return;
    var a = A(); var ans = a.ans;
    var rk = ranking(ans);
    var total = rk.reduce(function (x, r) { return x + r.s; }, 0);
    var totalPct = Math.round(total / 45 * 100);
    var top = rk[0];
    var md = monthDone(a), gd = gateDone(a);

    var h = [];
    h.push('<div class="u-zone-intro">' + ic('sparkle', 'sm') + '<span><b>AI 도입 우선순위 진단</b> — 재무·인사·구매·영업·CS·시설·경비 5영역의 반복 업무 15문항에 답하면 자동화 적합도 점수(100점 환산)와 도입 추천 순서, 승인선, 월간 점검표를 만들어 드립니다.</span></div>');

    /* KPI */
    h.push('<div class="kpi-grid small u-kpi4" style="margin-bottom:14px">' +
      '<div class="kpi blue"><div class="kpi-label">' + ic('target', 'sm') + '자동화 적합도</div><div class="kpi-value">' + totalPct + '<small>점</small></div><div class="kpi-sub">15문항 합계 ' + total + ' / 45</div></div>' +
      '<div class="kpi emerald"><div class="kpi-label">' + ic('sparkle', 'sm') + '1순위 도입 영역</div><div class="kpi-value" style="font-size:1.15rem">' + esc(top ? top.a.name : '—') + '</div><div class="kpi-sub">' + (top ? top.pct + '점 · ' + gate(top.pct).l : '문항에 답해 주세요') + '</div></div>' +
      '<div class="kpi gold"><div class="kpi-label">' + ic('shieldCheck', 'sm') + '권한·승인선 체크</div><div class="kpi-value">' + gd + '<small>/ ' + GATE_CHECK.length + '</small></div><div class="kpi-sub">' + (gd === GATE_CHECK.length ? '모두 확인했어요' : '남은 항목 ' + (GATE_CHECK.length - gd) + '개') + '</div></div>' +
      '<div class="kpi coral"><div class="kpi-label">' + ic('calendar', 'sm') + '이번 달 점검률</div><div class="kpi-value">' + Math.round(md / MONTHLY.length * 100) + '<small>%</small></div><div class="kpi-sub">' + esc(a.month) + ' · ' + md + ' / ' + MONTHLY.length + '</div></div>' +
      '</div>');

    /* 1. 자가진단 */
    h.push('<section class="card u-mod" data-uitem="v21-1" style="margin-bottom:14px">');
    h.push('<div class="card-head"><div><h3>' + ic('clipboard', 'sm') + '1) 5영역 자동화 적합도 자가진단 <span class="u-tag">15문항</span></h3><p class="card-sub">"우리 회사는 이 일을 사람 손으로 반복한다"에 가까울수록 점수가 높습니다(아니오 0 · 조금 1 · 대부분 2 · 예 3).</p></div></div>');
    AREAS.forEach(function (ar) {
      var s = areaScore(ar, ans), pct = pctOf(s), g = grade(pct), gt = gate(pct);
      h.push('<div class="uax-area">');
      h.push('<div class="uax-area-h"><b class="uax-area-n">' + ic(ar.icon, 'sm') + ' ' + esc(ar.name) + '</b>' + badge(ar.level + ' 난이도', ar.cls) + badge(pct + '점 · ' + g.l, g.cls) + badge(gt.l, gt.cls) + '<span class="uax-area-s">' + s + ' / 9</span></div>');
      h.push(bar(pct));
      ar.qs.forEach(function (q) {
        var cur = ans[q[0]];
        h.push('<div class="uax-q"><span class="uax-qt">' + esc(q[1]) + '</span><span class="uax-scale" role="group" aria-label="' + esc(q[1]) + '">');
        SCALE.forEach(function (sc) {
          h.push('<button type="button" class="uax-sc' + (cur === sc.v ? ' on' : '') + '" data-axq="' + q[0] + '" data-axv="' + sc.v + '" aria-pressed="' + (cur === sc.v ? 'true' : 'false') + '">' + sc.l + '</button>');
        });
        h.push('</span></div>');
      });
      h.push('</div>');
    });
    h.push('</section>');

    /* 2. 도입 추천 순서 */
    h.push('<section class="card u-mod" data-uitem="v21-2" style="margin-bottom:14px">');
    h.push('<div class="card-head"><div><h3>' + ic('list', 'sm') + '2) 도입 추천 순서 <span class="u-tag">점수 높은 영역부터</span></h3><p class="card-sub">점수가 높은 영역 = 반복 업무가 많고 자동화 효과가 큰 영역입니다. 점수가 높아도 <b>승인선(자동/확인 후/수동 잠금)</b>은 지켜야 합니다.</p></div></div>');
    h.push('<div class="uax-rank">');
    rk.forEach(function (r, i) {
      var gt = gate(r.pct);
      h.push('<div class="uax-rk' + (i === 0 ? ' top' : '') + '">' +
        '<span class="uax-rno">' + (i + 1) + '</span>' +
        '<div class="uax-rbody"><b>' + esc(r.a.name) + ' <span class="uax-rp">' + r.pct + '점</span></b>' +
        '<small>도입 난이도 ' + esc(r.a.level) + ' · 승인선: ' + esc(gt.l) + ' — ' + esc(gt.note) + '</small>' +
        '<em>첫 30일 과제: ' + esc(r.a.first) + '</em></div></div>');
    });
    h.push('</div>');
    h.push('<div class="hint" style="margin-top:8px">※ 점수는 입력한 답변을 9점 만점으로 환산한 참고 지표예요. 실제 도입 효과·비용은 업무량과 도구에 따라 달라집니다.</div>');
    h.push('</section>');

    /* 3. 권한/승인선 체크리스트 */
    h.push('<section class="card u-mod" data-uitem="v21-3" style="margin-bottom:14px">');
    h.push('<div class="card-head"><div><h3>' + ic('shieldCheck', 'sm') + '3) 권한·승인선 체크리스트 <span class="u-tag">' + gd + ' / ' + GATE_CHECK.length + '</span></h3><p class="card-sub">AI에게 무엇을 어디까지 맡길지 3단계 승인선으로 나눠 두고, 아래 8개를 확인하세요.</p></div></div>');
    h.push('<div class="uax-gates">');
    GATE_RULES.forEach(function (g) {
      h.push('<div class="uax-gate ' + g.cls + '"><b>' + ic(g.ico, 'sm') + ' ' + esc(g.t) + '</b><small>' + esc(g.d) + '</small><ul>');
      g.items.forEach(function (it) { h.push('<li>' + esc(it) + '</li>'); });
      h.push('</ul></div>');
    });
    h.push('</div>');
    h.push('<div class="u-checkgrid" style="margin-top:10px">');
    GATE_CHECK.forEach(function (c) {
      var on = !!a.checks[c[0]];
      h.push('<label class="u-chk"><input type="checkbox" data-axchk="' + c[0] + '"' + (on ? ' checked' : '') + '><span>' + esc(c[1]) + '</span></label>');
    });
    h.push('</div></section>');

    /* 4. 월간 점검표 */
    h.push('<section class="card u-mod" data-uitem="v21-4" style="margin-bottom:14px">');
    h.push('<div class="card-head"><div><h3>' + ic('calendar', 'sm') + '4) 월간 점검표 <span class="u-tag">' + md + ' / ' + MONTHLY.length + '</span></h3><p class="card-sub">매달 한 번, 아래 10개 항목을 점검하고 체크하세요. 월별로 따로 저장됩니다.</p></div></div>');
    h.push('<div class="form-row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><label class="u-mini" for="uaxMonth"><b>점검 월</b></label><input type="month" id="uaxMonth" class="u-inline-in" style="max-width:170px" value="' + esc(a.month) + '">' + badge(esc(a.month), 'blue') + '</div>');
    h.push('<div class="u-checkgrid">');
    MONTHLY.forEach(function (m) {
      var on = !!a.monthChecks[monthKey(a.month, m[0])];
      h.push('<label class="u-chk"><input type="checkbox" data-axm="' + m[0] + '"' + (on ? ' checked' : '') + '><span>' + esc(m[1]) + '</span></label>');
    });
    h.push('</div>');
    h.push('<div class="hint" style="margin-top:8px">※ 점검 결과와 체크 상태는 이 브라우저(localStorage)에만 저장돼요. 외부로 전송되지 않습니다.</div>');
    h.push('</section>');

    /* 5. 내보내기 */
    h.push('<section class="card u-mod" data-uitem="v21-5" style="margin-bottom:14px">');
    h.push('<h3>' + ic('save', 'sm') + '5) 저장 · A4 인쇄 · CSV 내보내기</h3>');
    h.push('<div class="form-row" style="gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="btn primary" data-axact="print">' + ic('print', 'sm') + ' A4 인쇄 / PDF</button>' +
      '<button type="button" class="btn ghost" data-axact="csv">' + ic('download', 'sm') + ' CSV 내보내기</button>' +
      '<button type="button" class="btn ghost" data-axact="copy">' + ic('copy', 'sm') + ' 텍스트 복사</button>' +
      '<button type="button" class="btn ghost" data-axact="sample">' + ic('sparkle', 'sm') + ' 예시 답변 채우기</button>' +
      '<button type="button" class="btn ghost" data-axact="reset">' + ic('refresh', 'sm') + ' 진단 초기화</button>' +
      '</div>');
    h.push('<div class="hint" style="margin-top:8px">※ 이 진단은 <b>자가진단 참고 도구</b>예요. 외부 AI(LLM)·정부 시스템·계좌와 연동하지 않으며 실제 자동화를 실행하지 않습니다. 도입 전 비용·보안·개인정보 검토는 대표가 직접 확인하세요.</div>');
    h.push('</section>');

    host.innerHTML = h.join('');
  }

  /* ---------- A4 · CSV · 텍스트 ---------- */
  function a4Doc() {
    var a = A(); var p = profile(); var rk = ranking(a.ans);
    var total = rk.reduce(function (x, r) { return x + r.s; }, 0);
    var head = '<div class="a4-head"><div class="co">' + esc(p.company || '회사명 미입력') +
      '<br><span style="font-weight:600;font-size:11px">대표자 ' + esc(p.owner || '—') + ' · 사업자등록번호 ' + esc(p.bizNo || '—') + '</span></div>' +
      '<div class="meta">발행일 ' + todayYMD() + '<br>' + esc(p.address || '') + '<br>' + esc(p.phone || '') + '</div></div>';
    var rows = rk.map(function (r, i) {
      var g = grade(r.pct), gt = gate(r.pct);
      return '<tr><td class="num">' + (i + 1) + '</td><td><b>' + esc(r.a.name) + '</b></td><td class="num">' + r.s + ' / 9</td><td class="num">' + r.pct + '점</td><td>' + esc(g.l) + '</td><td>' + esc(gt.l) + '</td><td>' + esc(r.a.first) + '</td></tr>';
    }).join('');
    var gates = GATE_RULES.map(function (g) { return '<b>' + esc(g.t) + '</b> — ' + esc(g.d) + ' (' + g.items.map(esc).join(', ') + ')'; }).join('<br>');
    var chk = GATE_CHECK.map(function (c) { return '<li>' + esc(c[1]) + (a.checks[c[0]] ? ' (확인함)' : '') + '</li>'; }).join('');
    var mon = MONTHLY.map(function (m) { return '<li>' + esc(m[1]) + (a.monthChecks[monthKey(a.month, m[0])] ? ' (완료)' : '') + '</li>'; }).join('');
    return '<h1>AI 도입 우선순위 진단 · 월간 점검표</h1>' +
      '<div class="a4-sub">5영역 자동화 적합도 자가진단 결과 · 참고용 (로컬 데이터 기준)</div>' + head +
      '<h2>1. 영역별 점수와 도입 추천 순서</h2>' +
      '<table><thead><tr><th>순위</th><th>영역</th><th>점수</th><th>환산</th><th>적합도</th><th>승인선</th><th>첫 30일 과제</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="a4-box">총 자동화 적합도: <b>' + Math.round(total / 45 * 100) + '점</b> (15문항 합계 ' + total + ' / 45) · 1순위: <b>' + esc(rk[0] ? rk[0].a.name : '—') + '</b></div>' +
      '<h2>2. 권한·승인선 3단계</h2><div class="a4-box">' + gates + '</div>' +
      '<h2>3. 권한·승인선 체크리스트 (' + gateDone(a) + ' / ' + GATE_CHECK.length + ')</h2><ul class="a4-check">' + chk + '</ul>' +
      '<h2>4. 월간 점검표 — ' + esc(a.month) + ' (' + monthDone(a) + ' / ' + MONTHLY.length + ')</h2><ul class="a4-check">' + mon + '</ul>' +
      '<div class="a4-sign">' + esc(todayYMD()) + '<br>' + esc(p.company || '') + ' 대표 ' + esc(p.owner || '') + ' (서명)</div>' +
      '<div class="a4-note">※ 자가진단 참고 자료입니다. 외부 AI·정부 시스템·계좌와 연동하지 않습니다.</div>';
  }
  function csvText() {
    var a = A(); var rk = ranking(a.ans);
    var rows = [['구분', '순위', '영역', '점수(0-9)', '환산(100)', '적합도', '승인선', '도입 난이도', '첫 30일 과제']];
    rk.forEach(function (r, i) {
      rows.push(['진단', i + 1, r.a.name, r.s, r.pct, grade(r.pct).l, gate(r.pct).l, r.a.level, r.a.first]);
    });
    rows.push([]);
    rows.push(['권한·승인선 체크리스트', '확인', '', '', '', '', '', '', '']);
    GATE_CHECK.forEach(function (c) { rows.push(['승인선', c[0], c[1], '', '', '', '', '', a.checks[c[0]] ? '확인함' : '']); });
    rows.push([]);
    rows.push(['월간 점검표', a.month, '완료', '', '', '', '', '', '']);
    MONTHLY.forEach(function (m) { rows.push(['월간점검', m[0], m[1], '', '', '', '', '', a.monthChecks[monthKey(a.month, m[0])] ? '완료' : '']); });
    return H.toCSVBOM(rows);
  }
  function plainText() {
    var a = A(); var rk = ranking(a.ans); var L = [];
    L.push('[AI 도입 우선순위 진단 · 월간 점검표 — ' + todayYMD() + ']');
    L.push('※ 자가진단 참고 자료 · 외부 AI 연동 없음');
    L.push('');
    L.push('■ 영역별 점수와 도입 추천 순서');
    rk.forEach(function (r, i) { L.push('  ' + (i + 1) + '순위 ' + r.a.name + ' — ' + r.s + '/9 (' + r.pct + '점, ' + grade(r.pct).l + ', 승인선 ' + gate(r.pct).l + ') → ' + r.a.first); });
    L.push('');
    L.push('■ 권한·승인선 체크리스트 (' + gateDone(a) + '/' + GATE_CHECK.length + ')');
    GATE_CHECK.forEach(function (c) { L.push('  ' + (a.checks[c[0]] ? '[x]' : '[ ]') + ' ' + c[1]); });
    L.push('');
    L.push('■ 월간 점검표 — ' + a.month + ' (' + monthDone(a) + '/' + MONTHLY.length + ')');
    MONTHLY.forEach(function (m) { L.push('  ' + (a.monthChecks[monthKey(a.month, m[0])] ? '[x]' : '[ ]') + ' ' + m[1]); });
    return L.join('\n');
  }

  var SAMPLE_ANS = { f1: 3, f2: 2, f3: 3, h1: 2, h2: 2, h3: 3, p1: 2, p2: 2, p3: 1, s1: 2, s2: 2, s3: 1, g1: 3, g2: 2, g3: 2 };

  /* ---------- 이벤트 ---------- */
  function onClick(ev) {
    var q = ev.target.closest ? ev.target.closest('[data-axq]') : null;
    if (q) {
      var a = A(); a.ans[q.getAttribute('data-axq')] = Number(q.getAttribute('data-axv')); a.updatedAt = todayYMD(); save(); render(); return;
    }
    var b = ev.target.closest ? ev.target.closest('[data-axact]') : null;
    if (!b) return;
    var act = b.getAttribute('data-axact');
    if (act === 'print') { H.printDoc('AI 도입 우선순위 진단 · 월간 점검표', a4Doc()); }
    else if (act === 'csv') { H.downloadFile('smb-office-hub-ai-priority-' + todayYMD() + '.csv', csvText(), 'text/csv;charset=utf-8'); toast('AI 도입 진단 CSV를 내려받았습니다'); }
    else if (act === 'copy') { H.copyText(plainText(), 'AI 도입 진단 결과를 복사했습니다'); }
    else if (act === 'sample') { var s1 = A(); s1.ans = JSON.parse(JSON.stringify(SAMPLE_ANS)); save(); render(); toast('예시 답변을 채웠습니다 — 실제 우리 회사 기준으로 다시 답해 보세요'); }
    else if (act === 'reset') {
      if (!window.confirm('진단 답변·체크·월간 점검을 모두 초기화할까요?')) return;
      var s2 = st(); s2.v2.aidx = defState(); save(); render(); toast('AI 도입 진단을 초기화했습니다');
    }
  }
  function onChange(ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    if (t.id === 'uaxMonth') {
      var v = t.value; if (!/^\d{4}-\d{2}$/.test(v)) return;
      var a = A(); a.month = v; save(); render(); return;
    }
    var k = t.getAttribute('data-axchk');
    if (k !== null) { var a2 = A(); a2.checks[k] = t.checked; save(); render(); return; }
    var m = t.getAttribute('data-axm');
    if (m !== null) { var a3 = A(); a3.monthChecks[monthKey(a3.month, m)] = t.checked; save(); render(); return; }
  }

  function boot() {
    var host = document.getElementById('uax-root');
    if (!host) return;
    A(); render();
    host.addEventListener('click', onClick);
    host.addEventListener('change', onChange);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.SMBAIDX = { version: '2.1.0', render: render, a4: a4Doc, csv: csvText, text: plainText, state: A };
})();
