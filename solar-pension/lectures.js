/*!
 * 태양광 노후든든 — 「🎬 박쌤 강의」 10강 탭 lectures.js
 * · 1강 무료 맛보기 / 2~10강 접근 코드 잠금 (gate.js · psj-gate-change 연동)
 * · 영상은 앱 안에서만 재생(<video controls playsinline preload="metadata">) — 외부 업로드 없음
 * · 잠긴 강의의 MP4는 src를 비워 두어 요청·캐시되지 않도록 합니다.
 */
(function () {
  'use strict';

  var LECTURES = [{"no": 1, "short": "태양광 연금 기본 구조와 노후 현금흐름", "title": "태양광 연금 기본 구조와 노후 현금흐름", "dur": "3:04", "summary": "10강 전체의 지도. 태양광 연금의 3대 수익 대안(직접 설치·지붕·부지 임대·복합 이중 수익)과 실제 경매 32건 레이더, 20년 현금흐름·3가지 시나리오를 한 번에 잡습니다. 무료 맛보기 강의입니다.", "keyPoints": ["① 직접 설치 ② 지붕·부지 임대 ③ 복합 이중 수익 — 3대 구조 비교", "2026-12-24 기준 실제 경매 물건 32건(공장·창고·영농형·노지형)", "20년 현금흐름표 · 손익분기(BEP) · 보수/기준/낙관 3시나리오"], "checkpoints": ["내 형편에 맞는 수익 구조가 임대형인지 직접 설치형인지 적어 둔다", "관심 물건 2~3건을 레이더에서 저장해 둔다", "보수 시나리오에서도 BEP가 20년 안에 오는지 확인한다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 16.79}, {"label": "본론 1 · 태양광 연금의 3대 수익 구조", "start": 16.79, "end": 61.97}, {"label": "본론 2 · 실제 경매 물건 32건 레이더", "start": 61.97, "end": 105.55}, {"label": "본론 3 · 20년 현금흐름과 3가지 시나리오", "start": 105.55, "end": 148.55}, {"label": "마무리 · 정리와 고지", "start": 148.55, "end": 184.31}]}, {"no": 2, "short": "한전 계통연계·용량 확인", "title": "한전 계통연계·용량 확인", "dur": "2:47", "summary": "아무리 좋은 물건도 선로 여유가 없으면 사업이 막힙니다. 예상 설치용량 산출식(지붕형 62%÷6.5㎡/kW, 영농형 40㎡/kW, 노지형 8%)과 한전 문의 절차, 계통연계비·보강비 확인 포인트를 다룹니다.", "keyPoints": ["계통연계는 물건 검토의 첫 관문 — 입찰 전 한전에 직접 문의", "예상 용량 산식: 지붕형 건물면적×62%÷6.5, 영농형 ÷40, 노지형 ×8%", "보강 비용·공사 기간까지 확인하고 계통연계비에 반영"], "checkpoints": ["후보 물건의 예상 kW를 계산해 두었다", "한전 계통연계 담당 부서에 접속 가능 여부를 문의했다", "선로 보강 비용과 공사 기간을 시뮬레이터에 반영했다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 18.21}, {"label": "본론 1 · 계통연계가 첫 관문인 이유", "start": 18.21, "end": 50.17}, {"label": "본론 2 · 예상 설치용량 계산 기준", "start": 50.17, "end": 96.75}, {"label": "본론 3 · 계통연계비와 리스크 10항목", "start": 96.75, "end": 136.16}, {"label": "마무리 · 정리와 고지", "start": 136.16, "end": 167.07}]}, {"no": 3, "short": "개발행위허가·이격거리 체크", "title": "개발행위허가·이격거리 체크", "dur": "2:39", "summary": "지붕은 공작물 설치 신고·대수선, 토지는 개발행위허가, 그리고 지자체 조례의 이격거리. 음영·일사량·민원까지 입찰 전에 걸러야 할 인허가 함정을 정리합니다.", "keyPoints": ["건축법 시행령 제3조의2·제118조(지붕) / 국토계획법 개발행위허가(토지)", "지자체 조례로 주거지역·도로 이격거리와 용량 규제가 다름", "음영 심한 곳은 발전시간을 낮춰 보수 계산 — 민원은 인허가 지연 요인"], "checkpoints": ["지자체 에너지·건축 부서에 사전 문의했다", "이격거리·음영·일사량을 현장에서 확인했다", "인허가 처리 기간을 사업 일정에 반영했다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 17.72}, {"label": "본론 1 · 설치 장소별 인허가 종류", "start": 17.72, "end": 53.6}, {"label": "본론 2 · 음영·일사량과 이격거리", "start": 53.6, "end": 93.01}, {"label": "본론 3 · 실전 인허가 확인 순서", "start": 93.01, "end": 133.85}, {"label": "마무리 · 정리와 고지", "start": 133.85, "end": 159.37}]}, {"no": 4, "short": "임야·농지·잡종지 지목별 주의점", "title": "임야·농지·잡종지 지목별 주의점", "dur": "2:42", "summary": "같은 땅이라도 지목이 전·답·임야·잡종지냐에 따라 난이도와 비용이 완전히 달라집니다. 농지취득자격증명, 영농형 태양광법(2026-12-17 시행), 산지전용허가, 맹지·분묘기지권까지 정리합니다.", "keyPoints": ["농지 — 농지취득자격증명·영농형 80% 영농 의무(최대 23년 허가)", "임야 — 산지전용허가·토목비 급증, 노지형은 면적 8% 보수 계산", "맹지·분묘기지권·법정지상권 태그는 현황조사서·등기부로 대조"], "checkpoints": ["후보 물건의 지목과 용도지역을 확인했다", "농지라면 자격증명·영농형 요건을 확인했다", "위험 태그를 현황조사서와 대조했다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 18.98}, {"label": "본론 1 · 농지 — 자격과 영농 의무", "start": 18.98, "end": 59.57}, {"label": "본론 2 · 임야 — 산지전용과 공사비", "start": 59.57, "end": 94.58}, {"label": "본론 3 · 잡종지·대지·공장부지와 위험 태그", "start": 94.58, "end": 132.09}, {"label": "마무리 · 정리와 고지", "start": 132.09, "end": 161.66}]}, {"no": 5, "short": "경매·공매 낙찰 시 태양광 인허가 승계", "title": "경매·공매 낙찰 시 태양광 인허가 승계", "dur": "2:37", "summary": "경매로 소유권을 넘겨받아도 발전사업 허가는 자동으로 넘어오지 않습니다. 권리는 승계되고 허가는 별도 변경 절차 — 임대차 승계·원상복구·유치권까지 낙찰 전 확인 순서를 정리합니다.", "keyPoints": ["법정지상권·대항력 임차권은 승계 / 발전사업 허가는 변경 허가 별도", "리스크 8번 장기임대 승계 · 9번 원상복구·철거 의무 확인", "등기부등본·매각물건명세서·현황조사서 → 지자체 승계 문의"], "checkpoints": ["등기부등본과 매각물건명세서로 임차인·지상권을 확인했다", "지자체에 발전사업 허가 승계 절차·기간을 문의했다", "승계 불가 시나리오로 수익을 다시 계산했다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 18.1}, {"label": "본론 1 · 승계되는 것과 별도 절차", "start": 18.1, "end": 54.45}, {"label": "본론 2 · 임대차 승계와 원상복구", "start": 54.45, "end": 94.15}, {"label": "본론 3 · 낙찰 전 실전 체크 4단계", "start": 94.15, "end": 128.6}, {"label": "마무리 · 정리와 고지", "start": 128.6, "end": 157.07}]}, {"no": 6, "short": "RPS/REC·SMP 수익 시뮬레이션", "title": "RPS/REC·SMP 수익 시뮬레이션", "dur": "2:58", "summary": "태양광 수익의 두 기둥, SMP(전력 판매)와 REC(인증서×가중치). 2026-12 기준 단가와 가중치(지붕 1.5·영농 1.2·노지 1.0), 시뮬레이터 기본값, 보수/낙관 시나리오, 2027 RPS 폐지 대비까지 다룹니다.", "keyPoints": ["수익 = 발전량×SMP + 발전량×가중치×REC 단가", "가중치: 지붕형 1.5 · 영농형 1.2 · 노지형 1.0", "2027 RPS 폐지·2029 REC 현물 폐지 예정 → 고정가격계약 대안 검토"], "checkpoints": ["SMP·REC 최신 단가를 거래소 공시에서 확인했다", "보수 시나리오로도 수익이 나는지 계산했다", "고정가격계약 등 제도 변경 대안을 검토했다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 19.65}, {"label": "본론 1 · SMP와 REC, 수익의 두 기둥", "start": 19.65, "end": 64.34}, {"label": "본론 2 · 가중치와 시뮬레이터 기본값", "start": 64.34, "end": 103.78}, {"label": "본론 3 · 시나리오와 제도 변경 대비", "start": 103.78, "end": 148.77}, {"label": "마무리 · 정리와 고지", "start": 148.77, "end": 177.86}]}, {"no": 7, "short": "설치비·금융·PF/정책자금 레버리지", "title": "설치비·금융·PF/정책자금 레버리지", "dur": "2:46", "summary": "총 사업비=설치비+계통연계비+예비비. 국비·지방비 보조 → 정책금융(재생에너지 금융지원사업: 중소 80%, 산단·공장 +5%p, 연 2.0% 변동, 500억 한도) → 자기자본 순으로 조달 구조를 짜는 법을 다룹니다.", "keyPoints": ["총 사업비 − 보조금 − 융자 = 내 자부담", "정책금융: 중소 80%·중견 75%·대기업 45%, 산단·공장 +5%p(최대 85%)", "보조금 수령 설비는 REC 발급 제한 가능 → 토글로 비교"], "checkpoints": ["실제 시공 견적으로 설치비를 조정했다", "보조금-REC 제한 가능성을 비교해 보았다", "보수 시나리오에서도 현금흐름이 플러스인지 확인했다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 15.55}, {"label": "본론 1 · 총 사업비의 세 가지 요소", "start": 15.55, "end": 50.29}, {"label": "본론 2 · 정책금융 — 재생에너지 금융지원사업", "start": 50.29, "end": 98.4}, {"label": "본론 3 · 보조금-REC 제한과 레버리지 주의", "start": 98.4, "end": 137.07}, {"label": "마무리 · 정리와 고지", "start": 137.07, "end": 166.43}]}, {"no": 8, "short": "유지보수·인버터·태풍/화재 보험 체크", "title": "유지보수·인버터·태풍/화재 보험 체크", "dur": "2:44", "summary": "태양광 설비는 20년을 버텨야 하는 자산입니다. 구조안전확인서(건축법 제48조)·중도리·적설·풍하중, 인버터 교체 주기와 유지관리비, 태풍·화재·누수 보험까지 설치보다 중요한 관리 포인트를 정리합니다.", "keyPoints": ["구조기술사 구조안전확인서 — 지붕 골조·중도리·적설·풍하중", "인버터 약 10년 전후 교체 · 효율저하 0.5%/년 · O&M 2만 원/kW", "태풍·화재·배상책임·누수 하자 담보와 책임 주체 명시"], "checkpoints": ["구조안전확인서와 지붕 실사 사진을 확보했다", "인버터 교체 비용을 현금흐름에 반영했다", "보험 담보 범위와 보험 주체를 계약서에 적었다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 16.94}, {"label": "본론 1 · 구조안전 확인", "start": 16.94, "end": 61.04}, {"label": "본론 2 · 인버터와 유지관리비", "start": 61.04, "end": 100.86}, {"label": "본론 3 · 태풍·화재·누수 보험", "start": 100.86, "end": 133.06}, {"label": "마무리 · 정리와 고지", "start": 133.06, "end": 164.49}]}, {"no": 9, "short": "20년 장기계약·매각·상속 출구 전략", "title": "20년 장기계약·매각·상속 출구 전략", "dur": "2:32", "summary": "노후 자산은 어떻게 빠져나올지 미리 설계할 때 안전합니다. 고정가격계약(20년)·장기 임대차의 필수 조항, 매각 시 권리관계 정리, 상속·증여·세무와 승계 절차를 다룹니다.", "keyPoints": ["장기계약 필수 조항 — 기간·가격·갱신·해지·승계·원상복구", "매각 — 허가 명의·토지·설비 소유 일치, 남은 대출·현금흐름 평가", "상속·증여 — 세무사 상담, 허가 변경·명의 이전 순서 정리"], "checkpoints": ["계약서에 승계·해지·갱신 조항이 있는지 확인했다", "매각 시점 권리관계와 남은 대출을 정리했다", "세무사와 상속·증여 계획을 상담했다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 14.6}, {"label": "본론 1 · 20년 장기계약 체크", "start": 14.6, "end": 47.73}, {"label": "본론 2 · 매각 출구 전략", "start": 47.73, "end": 86.89}, {"label": "본론 3 · 상속·증여·승계 설계", "start": 86.89, "end": 121.42}, {"label": "마무리 · 정리와 고지", "start": 121.42, "end": 151.74}]}, {"no": 10, "short": "실전 32건 매물 선별·입찰 전 최종 체크리스트", "title": "실전 32건 매물 선별·입찰 전 최종 체크리스트", "dur": "3:09", "summary": "지금까지 배운 것을 한 번에 돌립니다. 레이더 필터로 후보 압축 → 위험 태그·리스크 12항목 판독기 → 입찰 전 최종 체크리스트 6가지. 관심 물건 저장과 리포트 인쇄·JSON 백업까지.", "keyPoints": ["레이더 필터(유형·지역·할인율·수익방식)로 후보 3~5건 압축", "위험 태그 9종 + 리스크 12항목 판독기(확인·해당없음·미확인)", "입찰 전 최종 6체크 — 보수 시나리오·계통·인허가·자격·권리·구조/보험"], "checkpoints": ["관심 물건을 저장하고 보수 시나리오로 계산했다", "리스크 12항목을 확인·해당없음·미확인으로 기록했다", "리포트 인쇄 또는 JSON 백업으로 점검표를 만들었다"], "chapters": [{"label": "오프닝", "start": 0.0, "end": 20.08}, {"label": "본론 1 · 레이더 필터로 후보 압축", "start": 20.08, "end": 67.55}, {"label": "본론 2 · 위험 태그와 리스크 12항목 판독기", "start": 67.55, "end": 108.64}, {"label": "본론 3 · 입찰 전 최종 체크리스트", "start": 108.64, "end": 151.44}, {"label": "마무리 · 정리와 고지", "start": 151.44, "end": 189.11}]}];

  var state = { sel: 1, chapters: [] };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;'; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function unlocked() { return !!(window.PSJGate && window.PSJGate.isUnlocked()); }
  function isLocked(no) { return no !== 1 && !unlocked(); }
  function byNo(no) { for (var i = 0; i < LECTURES.length; i++) if (LECTURES[i].no === no) return LECTURES[i]; return null; }
  function fmtTime(sec) { sec = Math.max(0, Math.floor(sec || 0)); return Math.floor(sec / 60) + ':' + pad2(sec % 60); }

  function renderBanner() {
    var t = $('#lecGateTitle'), d = $('#lecGateDesc'), u = $('#lecUnlockBtn'), l = $('#lecLockBtn');
    if (!t) return;
    if (unlocked()) {
      var role = window.PSJGate.roleLabel ? window.PSJGate.roleLabel() : '';
      t.textContent = '🔓 접근 코드 인증됨 — 10강 전체가 열렸습니다';
      d.textContent = '인증: ' + role + ' · 인증 상태는 이 브라우저에 역할·해시만 저장됩니다. (파일럿 클라이언트 잠금)';
      if (u) u.hidden = true;
      if (l) l.hidden = false;
    } else {
      t.textContent = '🔒 2~10강은 접근 코드 전용입니다';
      d.textContent = '1강은 누구나 무료로 볼 수 있고, 2~10강과 핵심 심화 기능(매물 상세·3대 수익 시뮬레이터)은 접근 코드 인증 후 열립니다.';
      if (u) u.hidden = false;
      if (l) l.hidden = true;
    }
  }

  function renderList() {
    var box = $('#lecList');
    if (!box) return;
    box.innerHTML = LECTURES.map(function (L) {
      var locked = isLocked(L.no);
      var active = state.sel === L.no;
      var badge = L.no === 1
        ? '<span class="lec-tag lec-tag-free">무료</span>'
        : (locked ? '<span class="lec-tag lec-tag-lock">🔒 잠금</span>' : '<span class="lec-tag lec-tag-open">🔓 열림</span>');
      return '' +
        '<button type="button" class="lec-item' + (active ? ' is-active' : '') + (locked ? ' is-locked' : '') + '" data-lec="' + L.no + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          '<span class="lec-item-no">' + L.no + '</span>' +
          '<span class="lec-item-body">' +
            '<span class="lec-item-title">' + esc(L.short) + '</span>' +
            '<span class="lec-item-meta">' + esc(L.dur) + ' · 씬 ' + L.chapters.length + '개 ' + (locked ? '· 접근 코드 필요' : (L.no === 1 ? '· 무료 맛보기' : '· 재생 가능')) + '</span>' +
          '</span>' +
          badge +
        '</button>';
    }).join('');
  }

  function renderChapters(L) {
    var box = $('#lecChapters');
    if (!box) return;
    box.innerHTML = '<span class="lec-ch-label">목차 · 장면 이동</span>' + L.chapters.map(function (c, i) {
      return '<button type="button" class="lec-ch" data-ch="' + c.start + '" data-chi="' + i + '"><b>' + fmtTime(c.start) + '</b> ' + esc(c.label) + '</button>';
    }).join('');
  }

  function highlightChapter(t) {
    var btns = $$('#lecChapters .lec-ch');
    btns.forEach(function (b) {
      var i = Number(b.getAttribute('data-chi'));
      var c = state.chapters[i];
      var on = c && t >= c.start - 0.05 && t < c.end;
      b.classList.toggle('is-now', !!on);
    });
  }

  function selectLecture(no, opts) {
    var L = byNo(no) || LECTURES[0];
    if (!L) return;
    state.sel = L.no;
    state.chapters = L.chapters;
    var locked = isLocked(L.no);
    var video = $('#lecVideo'), source = $('#lecSource'), lockPanel = $('#lecLockPanel');

    if (locked) {
      if (video) {
        try { video.pause(); } catch (e) {}
        video.removeAttribute('src');
        try { video.load(); } catch (e) {}
        video.hidden = true;
      }
      if (source) source.removeAttribute('src');
      if (lockPanel) {
        lockPanel.hidden = false;
        var lt = $('#lecLockTitle'), ld = $('#lecLockDesc');
        if (lt) lt.textContent = L.no + '강 「' + L.short + '」 — 접근 코드 전용';
        if (ld) ld.textContent = '2~10강은 접근 코드를 입력하면 바로 재생됩니다. 1강은 무료 맛보기로 열려 있습니다.';
      }
    } else {
      if (lockPanel) lockPanel.hidden = true;
      if (video) {
        video.hidden = false;
        if (video.getAttribute('data-lec') !== String(L.no)) {
          video.setAttribute('data-lec', String(L.no));
          if (source) source.src = './lectures/lecture-' + pad2(L.no) + '.mp4';
          else video.src = './lectures/lecture-' + pad2(L.no) + '.mp4';
          video.poster = './lectures/poster-' + pad2(L.no) + '.jpg';
          try { video.load(); } catch (e) {}
        }
      }
    }

    /* 헤더·정보 패널 */
    var nNo = $('#lecNowNo'); if (nNo) nNo.textContent = L.no + '강';
    var nTitle = $('#lecNowTitle'); if (nTitle) nTitle.textContent = L.short;
    var nMeta = $('#lecNowMeta'); if (nMeta) nMeta.textContent = (L.no === 1 ? '무료 맛보기' : (locked ? '접근 코드 전용' : '재생 가능')) + ' · ' + L.dur + ' · 5개 씬';
    var nBadge = $('#lecNowBadge');
    if (nBadge) {
      nBadge.textContent = L.no === 1 ? '무료 맛보기' : (locked ? '🔒 접근 코드 전용' : '🔓 열림');
      nBadge.className = 'lec-badge ' + (L.no === 1 ? 'lec-badge-free' : (locked ? 'lec-badge-lock' : 'lec-badge-open'));
    }
    var sSub = $('#lecInfoSub'); if (sSub) sSub.textContent = L.no + '강 · ' + L.short + ' (' + L.dur + ')';
    var sSum = $('#lecSummary'); if (sSum) sSum.textContent = L.summary;
    var pBox = $('#lecPoints'); if (pBox) pBox.innerHTML = L.keyPoints.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    var cBox = $('#lecChecks'); if (cBox) cBox.innerHTML = L.checkpoints.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');

    renderChapters(L);
    renderList();

    if (opts && opts.scroll) {
      try {
        var wrap = $('.lec-player-card');
        if (wrap && window.matchMedia && window.matchMedia('(max-width: 960px)').matches) {
          window.scrollTo({ top: Math.max(0, wrap.offsetTop - 70), behavior: 'smooth' });
        }
      } catch (e) { /* ignore */ }
    }
  }

  function initPlayer() {
    var video = $('#lecVideo');
    if (video) {
      video.addEventListener('timeupdate', function () { highlightChapter(video.currentTime || 0); });
    }
    var list = $('#lecList');
    if (list) list.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-lec]') : null;
      if (!b) return;
      selectLecture(Number(b.getAttribute('data-lec')), { scroll: true });
    });
    var chs = $('#lecChapters');
    if (chs) chs.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ch]') : null;
      if (!b) return;
      var L = byNo(state.sel);
      if (isLocked(state.sel)) { if (window.PSJGate) window.PSJGate.openModal({ reason: 'lecture' }); return; }
      if (!video) return;
      var t = Number(b.getAttribute('data-ch')) || 0;
      try { video.currentTime = t + 0.05; var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (err) {}
    });
    var lockBtn = $('#lecLockBtn');
    if (lockBtn) lockBtn.addEventListener('click', function () {
      if (window.PSJGate) window.PSJGate.lock();
    });
  }

  function init() {
    if (!$('#tab-lectures')) return;
    renderBanner();
    initPlayer();
    selectLecture(1);
    window.addEventListener('psj-gate-change', function () {
      renderBanner();
      selectLecture(state.sel);
    });
    /* 영상 오류 안내 */
    var video = $('#lecVideo');
    if (video) video.addEventListener('error', function () {
      if (video.hidden) return;
      var msg = $('#lecVideoMsg');
      if (msg) { msg.hidden = false; msg.textContent = '영상을 불러오지 못했습니다. 잠시 후 다시 시도하거나 네트워크 연결을 확인해 주세요.'; }
    });
    if (video) video.addEventListener('canplay', function () { var msg = $('#lecVideoMsg'); if (msg) msg.hidden = true; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
