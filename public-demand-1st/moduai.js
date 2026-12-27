/* =====================================================================
   공공수요 1번지 (Public Demand 1st) v1.4 — 48회차 ⑤ 추가 모듈 (TAB 8)
   ‘모두의 AI’ 2027 실증·공모 준비 트랙 — 분야 체크리스트 · 제출 전 체크리스트 · 제안아틀리에 딥링크
   · 자체 저장 키: localStorage['pd.moduai.v1'] · 외부 요청 0건 · 공식 공고·접수 대행 없음
   · 2026-12-27 보도 기준 — 공고 전 변동 가능
   ===================================================================== */
(function () {
  'use strict';
  var KEY = 'pd.moduai.v1';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  var tTimer = null;
  function toast(msg) { var el = $('toast'); if (!el) return; el.textContent = msg; el.classList.add('show'); if (tTimer) clearTimeout(tTimer); tTimer = setTimeout(function () { el.classList.remove('show'); }, 2400); }

  var FIELDS = [
    { id: 'price', name: '알뜰 소비 · 농축산물 가격 비교', desc: 'AI 알뜰 소비정보 플랫폼 — 농축산물 가격을 비교해 합리적 소비를 돕는 AI 에이전트' },
    { id: 'tax', name: '세금 · 국세 상담', desc: '개인별 세금 질의에 답하는 AI 국세상담' },
    { id: 'heritage', name: '국가유산 해설 · 관광 안내', desc: '맞춤형 국가유산 해설 서비스' },
    { id: 'benefit', name: '정부 혜택 · 지원금 안내', desc: '혜택알리미형 — 정부 지원 혜택 조회' },
    { id: 'cert', name: '증명서 발급 · 민원 대행', desc: '주민등록등본 등 각종 증명서 발급 안내' },
    { id: 'ticket', name: '교통 · 예매 대행', desc: 'KTX 승차권 예매 등 예약·결제 대행형 에이전트' },
    { id: 'care', name: '돌봄 · 복지 서비스 안내', desc: '복지·돌봄 서비스 찾기와 신청 안내' },
    { id: 'smb', name: '소상공인 · 지역 상권 지원', desc: '소상공인 지원사업·지역 상권 매칭 에이전트' }
  ];
  var STATUS = ['미착수', '기획 중', '제안서 초안', '제출 준비'];
  var CHECKS = [
    { id: 'brief', t: '1월 말 사업설명회 일정·신청 방법 확인 (과기정통부·NIPA)' },
    { id: 'notice', t: '공고문 원문·제출 서식·마감·자격 요건 확인' },
    { id: 'role', t: '참여 형태 결정: 단독 / 컨소시엄 / 특화 서비스 공급' },
    { id: 'budget', t: '민간 특화 서비스 예산(500억 원) 대상 여부·사업비 구조 확인' },
    { id: 'kpi', t: '실증 지표·성과 목표(이용자 수·처리 건수 등) 설계' },
    { id: 'privacy', t: '개인정보 처리·동의·보관·파기 계획 점검' },
    { id: 'safety', t: 'AI 안전성·환각 검증·오답 신고 절차 설계' },
    { id: 'link', t: '공공서비스 연계(정부24·공공 마이데이터 등) 협의 경로 확인' },
    { id: 'plan', t: '실증 일정·예산·인력·자부담 계획 정리' },
    { id: 'draft', t: '제안서 초안 작성 — 제안아틀리에 「모두의 AI 실증 제안서 초안 키트」 활용' }
  ];

  function defS() { return { on: {}, st: {}, ck: {} }; }
  var S = defS();
  function load() { try { var r = JSON.parse(localStorage.getItem(KEY) || 'null'); if (r && typeof r === 'object') { S.on = r.on || {}; S.st = r.st || {}; S.ck = r.ck || {}; } } catch (e) { } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }

  function progress() {
    var on = 0, done = 0, ck = 0;
    FIELDS.forEach(function (f) { if (S.on[f.id]) { on++; if ((S.st[f.id] || 0) >= 2) done++; } });
    CHECKS.forEach(function (c) { if (S.ck[c.id]) ck++; });
    var total = FIELDS.length + CHECKS.length;
    var pct = Math.round((done + ck) / total * 100);
    return { on: on, done: done, ck: ck, pct: pct };
  }

  function renderFields() {
    var host = $('muFields'); if (!host) return;
    host.innerHTML = FIELDS.map(function (f) {
      var on = !!S.on[f.id]; var st = S.st[f.id] || 0;
      var cls = 'mu-row' + (on ? ' is-on' : '') + (on && st >= 2 ? ' is-done' : '');
      return '<div class="' + cls + '" data-muf="' + f.id + '">' +
        '<label class="mu-chk"><input type="checkbox" data-mu-on' + (on ? ' checked' : '') + '> <span>' + esc(f.name) + '<small>' + esc(f.desc) + '</small></span></label>' +
        '<select class="mu-sel" data-mu-st aria-label="' + esc(f.name) + ' 준비 상태">' + STATUS.map(function (s, i) { return '<option value="' + i + '"' + (i === st ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' +
        '<span class="mu-tag t' + st + '">' + esc(STATUS[st]) + '</span>' +
        '</div>';
    }).join('');
  }
  function renderChecks() {
    var host = $('muChecks'); if (!host) return;
    host.innerHTML = CHECKS.map(function (c) {
      var on = !!S.ck[c.id];
      return '<div class="mu-row mu-row-ck' + (on ? ' is-done' : '') + '" data-muc="' + c.id + '">' +
        '<label class="mu-chk"><input type="checkbox" data-mu-ck' + (on ? ' checked' : '') + '> <span>' + esc(c.t) + '</span></label>' +
        '<span class="mu-tag ' + (on ? 't3' : 't0') + '">' + (on ? '확인' : '미확인') + '</span>' +
        '</div>';
    }).join('');
  }
  function renderProgress() {
    var p = progress();
    if ($('muBar')) $('muBar').style.width = p.pct + '%';
    if ($('muProgTxt')) $('muProgTxt').textContent = p.pct + '%';
    if ($('muFieldCount')) $('muFieldCount').textContent = p.on + ' / ' + FIELDS.length;
    if ($('muCheckCount')) $('muCheckCount').textContent = p.ck + ' / ' + CHECKS.length;
  }
  function renderAll() { renderFields(); renderChecks(); renderProgress(); updateDeepLink(); }

  function updateDeepLink() {
    var a = $('muDeepLink'); if (!a) return;
    var sel = FIELDS.filter(function (f) { return S.on[f.id]; }).map(function (f) { return f.id; });
    a.setAttribute('href', '../proposal-atelier/index.html' + (sel.length ? ('?moduai=' + encodeURIComponent(sel.join(','))) : '') + '#secModuaiKit');
  }

  function memoText() {
    var p = progress(); var d = new Date(); var pad = function (n) { return n < 10 ? '0' + n : '' + n; }; var today = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    var L = [];
    L.push('[‘모두의 AI’ 2027 실증·공모 준비 메모] ' + today);
    L.push('※ 2026-12-27 보도 기준 · 공고 전 변동 가능 — 과기정통부·NIPA 공고문 확인 필요');
    L.push('');
    L.push('■ 2027 예산 (보도 기준 2,500억 원)');
    L.push('  - GPU 사용료 지원 1,700억 원 · 운영 300억 원 · 대국민 특화 AI 서비스 개발 지원 500억 원');
    L.push('  - 1월 말 사업설명회 예정 (내년 초 사업 공고에 앞서)');
    L.push('');
    L.push('■ 우리가 준비할 분야 (' + p.on + '/' + FIELDS.length + ')');
    FIELDS.forEach(function (f) {
      var st = STATUS[S.st[f.id] || 0];
      L.push('  [' + (S.on[f.id] ? 'x' : ' ') + '] ' + f.name + (S.on[f.id] ? ' — ' + st : ''));
    });
    L.push('');
    L.push('■ 공고 전 제출 준비 체크리스트 (' + p.ck + '/' + CHECKS.length + ')');
    CHECKS.forEach(function (c) { L.push('  [' + (S.ck[c.id] ? 'x' : ' ') + '] ' + c.t); });
    L.push('');
    L.push('※ 이 메모는 공개 보도 내용을 정리한 준비 참고이며 공식 공고·접수 대행이 아닙니다.');
    return L.join('\n');
  }
  function copyMemo() {
    var text = memoText();
    function fb() { try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); toast('준비 메모를 복사했습니다.'); } catch (e) { toast('복사가 제한되었습니다.'); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast('준비 메모를 복사했습니다.'); }, fb); else fb();
  }

  function init() {
    if (!$('panel-moduai')) return;
    load(); renderAll();
    var host = $('panel-moduai');
    host.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.hasAttribute && t.hasAttribute('data-mu-on')) {
        var row = t.closest('[data-muf]'); var id = row.getAttribute('data-muf');
        S.on[id] = !!t.checked; if (t.checked && S.st[id] == null) S.st[id] = 1; save(); renderAll(); return;
      }
      if (t.hasAttribute && t.hasAttribute('data-mu-st')) {
        var row2 = t.closest('[data-muf]'); var id2 = row2.getAttribute('data-muf');
        S.st[id2] = Number(t.value) || 0; if (S.st[id2] > 0) S.on[id2] = true; save(); renderAll(); return;
      }
      if (t.hasAttribute && t.hasAttribute('data-mu-ck')) {
        var row3 = t.closest('[data-muc]'); var id3 = row3.getAttribute('data-muc');
        S.ck[id3] = !!t.checked; save(); renderAll();
      }
    });
    var cb = $('muCopyBtn'); if (cb) cb.addEventListener('click', copyMemo);
    var rb = $('muResetBtn'); if (rb) rb.addEventListener('click', function () { S = defS(); save(); renderAll(); toast('‘모두의 AI’ 준비 체크를 초기화했습니다.'); });
    window.__pdModuai = { version: '1.4.0', state: function () { return JSON.parse(JSON.stringify(S)); }, progress: progress, memo: memoText, fields: FIELDS.map(function (f) { return f.id; }), checks: CHECKS.length };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
