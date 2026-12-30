/* 중개데스크 1번지 (Broker Desk 1st) v1.4 — 💬 카톡·당근 AI 영업실 (직방 AI중개사 · 당근부동산 · Ylopo · Structurely · Lofty 벤치마크)
 * 1) 🧠 대화형 매물·대안 매칭기 — 자연어 조건 파싱(지역·거래·유형·예산·면적·옵션) + 내 매물함(localStorage) + 3단계 근접 대안 + 4개 언어 응답
 * 2) 💬 카톡 상담·팔로업 응답기 — 상황별 원클릭 답장 7종(5초 첫 인사·재질문·3건 비교표·근접 대안·임장 확정·방문 후 피드백·D+3/7/30/90 육성)
 * 3) 🥕 당근부동산·비즈프로필 스튜디오 — 매물 글 생성기 · 동네 시세 브리핑 · 제재·표시광고법 자동 검수기
 * 4) 📋 카톡·당근 리드 영업 파이프라인(CRM) — 6단계·D-Day·인계 요약카드·JSON/CSV 내보내기/불러오기
 * 5) 🔌 MCP 구조화 매물카드·공유 팩 — MCP-style JSON + 마크다운 카드
 * 6) 🏆 국내·전 세계 TOP 3 비교 보드
 * · 모든 기록은 이 브라우저 localStorage('brokerdesk1st_sales_v14')에만 저장 — 기존 v1.0~v1.3 데이터·탭은 그대로 보존
 * · 카톡·당근 자동 로그인/자동 게시/실시간 매물 DB·국토부 실시간 API 연동/자동 문자·전화 발송 없음 (검수 후 복사해 직접 붙여넣기) */
(function () {
  'use strict';

  var KEY = 'brokerdesk1st_sales_v14';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmt(n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR'); }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYMD(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]); d.setHours(12, 0, 0, 0); return d;
  }
  function addDaysStr(base, n) {
    var d = parseYMD(base) || parseYMD(todayStr()); d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function diffDays(s) { var d = parseYMD(s); if (!d) return null; var t = new Date(); t.setHours(12, 0, 0, 0); return Math.round((d - t) / 86400000); }
  function uid(p) { return (p || 'sa') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function nowStamp() { var d = new Date(); return todayStr() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dateKo(s) {
    var d = parseYMD(s); if (!d) return '(날짜 미정)';
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ')';
  }
  function moneyKo(man) {
    man = Math.round(Number(man) || 0);
    if (man <= 0) return '0원';
    if (man >= 10000) {
      var eok = Math.floor(man / 10000), rest = man % 10000;
      return eok + '억' + (rest ? ' ' + fmt(rest) + '만원' : '');
    }
    return fmt(man) + '만원';
  }
  function pyeong(area) { return Math.round((Number(area) || 0) / 3.3058 * 10) / 10; }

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
      } catch (e) { toast('복사가 막혀 있습니다 — 내용을 길게 눌러 직접 복사해 주세요'); }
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
  function debounce(fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms || 120); }; }

  /* ============================================================
   * 상수 · 예시 데이터 (모두 [예시 데이터] 표기)
   * ============================================================ */
  var TYPES = ['아파트', '오피스텔', '빌라', '원룸', '투룸', '주택', '상가·사무실'];
  var DEALS = ['매매', '전세', '월세'];
  var CHANNELS = ['카톡 오픈채팅', '카톡 1:1', '당근부동산', '당근 비즈프로필', '전화·방문'];
  var STAGES = ['신규문의', '조건정리', '매물제안', '임장예약', '계약검토', '장기육성'];
  var STAGE_ADVICE = {
    '신규문의': '첫 응답은 5초 인사 → 조건 재확인 질문 순서로 보내세요.',
    '조건정리': '예산·지역·면적·입주 시기를 확정하고 매칭기를 돌려 보세요.',
    '매물제안': '매물 3건 비교표를 보내고 반응을 확인한 뒤 임장 일정을 제안하세요.',
    '임장예약': '임장 확정 문자를 보내고 전날·1시간 전 리마인드를 잡아 두세요.',
    '계약검토': '등기부등본·건축물대장·확인설명서와 특약을 다시 확인하세요.',
    '장기육성': 'D+30·D+90 육성 메시지로 안부를 남기고, 조건이 바뀌면 다시 매칭하세요.'
  };
  var OPTIONS = ['주차', '엘리베이터', '관리비 포함', '학군', '조용함', '신축'];

  var SA_EXAMPLES = [
    '영등포 아파트 전세 3억 이하, 84㎡ 정도, 주차 되는 곳 찾아요',
    '포항 흥해읍 원룸 월세 보증금 500에 월 45, 엘리베이터 있는 곳',
    '포항 시내 상가·사무실 임대 있어요? 50평 이상, 주차 되면 좋아요'
  ];

  function sampleListings() {
    return [
      { id: 'ls-sample-1', title: '영등포역 인근 아파트(예시)', region: '서울 영등포구 영등포동', addr: '서울 영등포구 영등포동 (예시 주소)', deal: '전세', type: '아파트', deposit: 32000, rent: 0, price: 0, area: 84.9, rooms: 3, baths: 2, floor: '12층 / 25층', dir: '남향', mgmt: 12, approved: '2018-05-20', moveIn: '즉시 입주 가능', options: ['주차', '엘리베이터', '학군'], office: '', regno: '', note: '영등포역 도보 6분. 예시 데이터입니다.', sample: true },
      { id: 'ls-sample-2', title: '문래동 신축급 투룸(예시)', region: '서울 영등포구 문래동', addr: '서울 영등포구 문래동 (예시 주소)', deal: '전세', type: '투룸', deposit: 27000, rent: 0, price: 0, area: 52.4, rooms: 2, baths: 1, floor: '7층 / 15층', dir: '남동향', mgmt: 8, approved: '2023-11-10', moveIn: '즉시 입주 가능', options: ['엘리베이터', '신축', '조용함'], office: '', regno: '', note: '예시 데이터입니다.', sample: true },
      { id: 'ls-sample-3', title: '흥해읍 원룸(예시)', region: '포항시 북구 흥해읍', addr: '포항시 북구 흥해읍 (예시 주소)', deal: '월세', type: '원룸', deposit: 500, rent: 45, price: 0, area: 24.3, rooms: 1, baths: 1, floor: '3층 / 5층', dir: '남향', mgmt: 5, approved: '2019-03-15', moveIn: '즉시 입주 가능', options: ['엘리베이터', '관리비 포함'], office: '', regno: '', note: '예시 데이터입니다.', sample: true },
      { id: 'ls-sample-4', title: '흥해읍 초곡 투룸(예시)', region: '포항시 북구 흥해읍', addr: '포항시 북구 흥해읍 초곡리 (예시 주소)', deal: '월세', type: '투룸', deposit: 1000, rent: 55, price: 0, area: 39.6, rooms: 2, baths: 1, floor: '5층 / 12층', dir: '동향', mgmt: 6, approved: '2020-08-01', moveIn: '2027-02-01', options: ['주차', '엘리베이터', '조용함'], office: '', regno: '', note: '예시 데이터입니다.', sample: true },
      { id: 'ls-sample-5', title: '포항 이동 오피스텔(예시)', region: '포항시 남구 이동', addr: '포항시 남구 이동 (예시 주소)', deal: '월세', type: '오피스텔', deposit: 1000, rent: 50, price: 0, area: 29.8, rooms: 1, baths: 1, floor: '9층 / 18층', dir: '남서향', mgmt: 7, approved: '2022-06-30', moveIn: '즉시 입주 가능', options: ['주차', '엘리베이터', '신축'], office: '', regno: '', note: '예시 데이터입니다.', sample: true },
      { id: 'ls-sample-6', title: '포항 장성동 아파트(예시)', region: '포항시 북구 장성동', addr: '포항시 북구 장성동 (예시 주소)', deal: '매매', type: '아파트', deposit: 0, rent: 0, price: 23500, area: 74.5, rooms: 3, baths: 2, floor: '10층 / 20층', dir: '남향', mgmt: 11, approved: '2012-09-12', moveIn: '즉시 입주 가능', options: ['주차', '엘리베이터', '학군'], office: '', regno: '', note: '예시 데이터입니다.', sample: true },
      { id: 'ls-sample-7', title: '영등포 상가·사무실(예시)', region: '서울 영등포구 영등포동', addr: '서울 영등포구 영등포동 (예시 주소)', deal: '월세', type: '상가·사무실', deposit: 2000, rent: 150, price: 0, area: 165.3, rooms: 0, baths: 1, floor: '3층 / 8층', dir: '남향', mgmt: 20, approved: '2005-04-18', moveIn: '즉시 입주 가능', options: ['주차', '엘리베이터'], office: '', regno: '', note: '약 50평. 예시 데이터입니다.', sample: true },
      { id: 'ls-sample-8', title: '경주 보문동 빌라(예시)', region: '경주시 보문동', addr: '경주시 보문동 (예시 주소)', deal: '전세', type: '빌라', deposit: 20000, rent: 0, price: 0, area: 66.1, rooms: 3, baths: 1, floor: '2층 / 4층', dir: '남향', mgmt: 5, approved: '2016-10-05', moveIn: '즉시 입주 가능', options: ['주차', '조용함'], office: '', regno: '', note: '예시 데이터입니다.', sample: true }
    ];
  }
  function sampleLeads() {
    return [
      { id: 'ld-sample-1', channel: '카톡 오픈채팅', name: '흥해 원룸 문의(예시)', cond: '포항 흥해읍 원룸 월세, 보증금 500·월 45, 엘리베이터', budget: '보증금 500만원 / 월세 45만원', stage: '신규문의', nextDate: addDaysStr(todayStr(), 1), memo: '첫 문의 — 입주 시기·주차 여부 확인 필요', sample: true },
      { id: 'ld-sample-2', channel: '당근부동산', name: '영등포 전세 신혼(예시)', cond: '영등포 아파트 전세 3억 이하, 84㎡, 주차', budget: '전세 3억 이하', stage: '매물제안', nextDate: addDaysStr(todayStr(), 2), memo: '근접 대안(3억 2천) 안내 후 반응 대기', sample: true },
      { id: 'ld-sample-3', channel: '카톡 1:1', name: '상가 임차 문의(예시)', cond: '포항 시내 상가·사무실 50평 이상, 주차', budget: '보증금 2,000 / 월 150', stage: '장기육성', nextDate: addDaysStr(todayStr(), 7), memo: 'D+30 육성 메시지 예정', sample: true }
    ];
  }

  /* ============================================================
   * 자연어 조건 파서 (오프라인 · 규칙 기반)
   * ============================================================ */
  var REGION_WORDS = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
    '포항', '경주', '영천', '경산', '구미', '안동', '김천', '문경', '상주', '칠곡', '울진', '영덕', '청송', '의성', '봉화', '영양', '성주', '고령', '군위',
    '흥해', '흥해읍', '초곡', '초곡리', '장성동', '장성', '우현', '양덕', '두호', '죽도', '이동', '오천', '오천읍', '구룡포', '신광', '신광면', '청하', '청하면', '송라', '송라면', '죽장', '죽장면', '기북', '기북면', '기계', '기계면', '죽변', '대이동', '효곡', '지곡', '학산', '송도동', '해도동', '상대동', '청림동', '송정동', '용흥동', '남빈동', '여천동', '죽도동', '유강', '문덕', '학잠동', '우현동', '양덕동',
    '강남', '강동', '강북', '강서', '관악', '광진', '구로', '금천', '노원', '도봉', '동대문', '동작', '마포', '서대문', '서초', '성동', '성북', '송파', '양천', '영등포', '용산', '은평', '종로', '중랑', '문래', '당산', '여의도', '신림', '잠실', '목동', '상계', '신천', '대림', '자양', '화곡', '개봉', '고척', '신정',
    '북구', '남구', '동구', '서구', '중구', '수성구', '달서구', '달성군', '울주군', '기장군', '유성구', '서초구', '강남구', '송파구', '마포구', '용산구', '노원구', '강서구', '양천구', '구로구', '금천구', '동작구', '관악구', '강동구', '광진구', '성동구', '용인', '수원', '분당', '판교', '일산', '부천', '안양', '안산', '김포', '파주', '하남', '남양주', '의정부', '천안', '청주', '전주', '순천', '여수', '창원', '진주'];
  var REGION_STOP = { '상가': 1, '가게': 1, '가구': 1, '가전': 1, '가격': 1, '평가': 1, '공동': 1, '운동': 1, '아동': 1, '노동': 1, '행동': 1, '도구': 1, '친구': 1, '기구': 1, '빨리': 1, '정리': 1, '거리': 1, '머리': 1, '자리': 1, '요리': 1, '처리': 1, '관리': 1, '유리': 1, '권리': 1, '혹시': 1, '잠시': 1, '다시': 1, '수시': 1, '내가': 1, '니가': 1, '네가': 1, '제가': 1, '뭐가': 1, '누가': 1, '저가': 1, '그가': 1, '이가': 1, '뭔가': 1, '얼마가': 1, '동네': 1, '지역': 1, '학군': 1, '조용': 1, '신축': 1, '보증금': 1, '관리비': 1, '주차': 1, '입주': 1, '방향': 1, '면적': 1, '평수': 1, '전세': 1, '월세': 1, '매매': 1, '임대': 1 };
  var TYPE_RULES = [
    ['상가·사무실', /상가|사무실|점포|매장|상업용|office|store|店舗|商铺/i],
    ['아파트', /아파트|apt|apartment|マンション|公寓/i],
    ['오피스텔', /오피스텔|officetel|オフィステル|写字楼/i],
    ['빌라', /빌라|연립|다세대|villa|ヴィラ|别墅/i],
    ['원룸', /원룸|1룸|one\s*room|ワンルーム|单间/i],
    ['투룸', /투룸|2룸|two\s*room|ツールーム|两室/i],
    ['주택', /주택|단독|다가구|単独|住宅/i]
  ];
  var SIMILAR_TYPES = {
    '아파트': ['빌라', '오피스텔'], '오피스텔': ['아파트', '원룸', '투룸'], '빌라': ['아파트', '주택', '투룸'],
    '원룸': ['투룸', '오피스텔'], '투룸': ['원룸', '오피스텔', '빌라'], '주택': ['빌라'], '상가·사무실': ['오피스텔']
  };

  function placeCore(t) { return String(t || '').replace(/(특별시|광역시|시|군|구|읍|면|동|가|리)$/, ''); }

  function parseRegions(text) {
    var out = [];
    function push(t) {
      t = String(t == null ? '' : t).trim();
      if (!t || t.length < 2 || REGION_STOP[t]) return;
      if (out.indexOf(t) === -1) out.push(t);
    }
    REGION_WORDS.forEach(function (w) { if (text.indexOf(w) !== -1) push(w); });
    var re = /([가-힣A-Za-z]{1,6}(?:특별시|광역시|시|군|구|읍|동|가|리))/g, m;
    while ((m = re.exec(text))) {
      var tok = m[1];
      if (tok.length > 4) {
        var sub = tok.slice(-4);
        if (/^[가-힣]{1,3}(?:시|군|구|읍|동|가|리)$/.test(sub)) tok = sub;
      }
      if (/가$/.test(tok) && (tok.length >= 4 || /상가|가구|가격|평가|국가|물가|대가|효과|결과|가가$/.test(tok))) continue;
      if (/동$/.test(tok) && tok.length > 4) continue;
      push(tok);
    }
    return out.filter(function (t) {
      return !out.some(function (o) { return o !== t && o.indexOf(t) !== -1; });
    });
  }

  function moneyVal(numStr, unit) {
    var n = parseFloat(numStr); if (!isFinite(n)) return null;
    if (!unit) return n;
    if (unit === '억') return n * 10000;
    if (unit === '천만' || unit === '천만원' || unit === '천') return n * 1000;
    return n;
  }

  function extractMoneyTokens(text) {
    var arr = [], m;
    var re = /(\d+(?:\.\d+)?)\s*(억|천만원|천만|만원|만|천)/g;
    while ((m = re.exec(text))) {
      var n = parseFloat(m[1]); var u = m[2];
      var f = u === '억' ? 10000 : (u === '만원' || u === '만') ? 1 : 1000;
      arr.push({ val: n * f, unit: u, num: n, start: m.index, end: m.index + m[0].length });
    }
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var cur = arr[i], nxt = arr[i + 1];
      if (cur.unit === '억' && nxt && /^\s*$/.test(text.slice(cur.end, nxt.start)) && nxt.unit !== '억' && nxt.num < 10000) {
        out.push({ val: cur.val + nxt.val, start: cur.start, end: nxt.end }); i++;
      } else out.push({ val: cur.val, start: cur.start, end: cur.end });
    }
    return out;
  }

  function parseQuery(raw) {
    var text = String(raw || '').trim();
    var t = text.replace(/,/g, '');
    var p = { raw: text, regions: [], deal: null, dealAnyLease: false, types: [], budgetMax: null, depositMax: null, rentMax: null,
      areaMin: null, areaMax: null, areaTarget: null, opts: [] };
    if (!text) return p;

    // 유형
    function addType(c) { if (p.types.indexOf(c) === -1) p.types.push(c); }
    var wonTwo = /원투룸|원\s*투룸/.test(t);
    if (wonTwo) { addType('원룸'); addType('투룸'); }
    TYPE_RULES.forEach(function (r) {
      if (wonTwo && (r[0] === '원룸' || r[0] === '투룸')) return;
      if (r[1].test(t)) addType(r[0]);
    });

    // 거래 유형
    if (/반전세/.test(t)) p.deal = '월세';
    else if (/전세/.test(t)) p.deal = '전세';
    else if (/월세/.test(t)) p.deal = '월세';
    else if (/매매|매수|매입|사고\s*싶|구입|사려|sale|buy|売買|購買|买卖|买/.test(t)) p.deal = '매매';
    else if (/임대|rent|lease|賃貸|租赁/i.test(t)) p.dealAnyLease = true;

    // 지역
    p.regions = parseRegions(t);

    // 면적
    var areaRe = /(\d+(?:\.\d+)?)\s*(㎡|m²|m2|제곱미터|평형|평)/gi, am;
    var areas = [];
    while ((am = areaRe.exec(t))) areas.push({ value: parseFloat(am[1]), unit: am[2], idx: am.index, end: am.index + am[0].length });
    if (areas.length) {
      var a = areas[0];
      var m2 = /평/.test(a.unit) ? a.value * 3.3058 : a.value;
      var after = t.slice(a.end, a.end + 6);
      if (/^\s*대/.test(after) && /평/.test(a.unit)) { p.areaMin = m2; p.areaMax = (a.value + 10) * 3.3058; }
      else if (/^\s*(이상|넘|초과|above|\+)/i.test(after)) p.areaMin = m2;
      else if (/^\s*(이하|미만|까지|under)/i.test(after)) p.areaMax = m2;
      else p.areaTarget = m2;
    }

    // 옵션
    [[/주차|parking|駐車|停车/i, '주차'], [/엘리베이터|엘리|승강기|elevator|エレベーター|电梯/i, '엘리베이터'], [/관리비\s*포함|관리비\s*저렴/, '관리비 포함'],
      [/학군|학교|초등학교|학구|school|学区|学校/i, '학군'], [/조용|한적|quiet|安静|靜か/i, '조용함'], [/신축|새\s*집|신축급|new\s*build|新築|新房/i, '신축']].forEach(function (o) {
      if (o[0].test(t)) p.opts.push(o[1]);
    });

    // 금액 — "1억 5000" 처럼 만원 단위가 생략된 표기 보정
    t = t.replace(/(\d+(?:\.\d+)?)\s*억\s+(\d{3,5})(?!\s*[억만천])/g, '$1억 $2만');
    var tokens = extractMoneyTokens(t);
    var depM = /보증금\s*(?:은|는|이|:)?\s*(\d+(?:\.\d+)?)\s*(억|천만원|천만|만원|만)?/.exec(t);
    var rentM = /월세\s*(?:는|은|:)?\s*(\d+(?:\.\d+)?)\s*(억|천만원|천만|만원|만)?/.exec(t);
    if (!rentM) rentM = /(?:매달|每月|(?:\b|^)월)\s*(\d+(?:\.\d+)?)\s*(만원|만)/.exec(t);
    if (!rentM) rentM = /(?:^|\s)월\s*(\d+(?:\.\d+)?)(?=\s|$|정도|이하|까지|에|\/)/.exec(t);
    var slash = /(\d+(?:\.\d+)?)\s*[\/／]\s*(\d+(?:\.\d+)?)/.exec(t);

    if (slash) {
      p.depositMax = parseFloat(slash[1]); p.rentMax = parseFloat(slash[2]);
      if (!p.deal) p.deal = '월세';
    }
    if (depM) p.depositMax = moneyVal(depM[1], depM[2]);
    if (rentM) { p.rentMax = moneyVal(rentM[1], rentM[2] || '만'); if (!p.deal) p.deal = '월세'; }

    var vals = tokens.map(function (x) { return x.val; });
    if (p.deal === '월세' || p.rentMax != null) {
      if (p.depositMax == null && p.rentMax == null && vals.length >= 2) { p.depositMax = vals[0]; p.rentMax = vals[1]; }
      else if (p.rentMax == null && vals.length >= 1) p.rentMax = vals[0];
      else if (p.depositMax == null && vals.length >= 1) p.depositMax = vals[0];
    } else if (p.deal === '전세') {
      p.budgetMax = p.depositMax != null ? p.depositMax : (vals.length ? Math.max.apply(null, vals) : null);
      p.depositMax = null;
    } else if (p.deal === '매매') {
      if (vals.length) p.budgetMax = Math.max.apply(null, vals);
      else if (p.depositMax != null) { p.budgetMax = p.depositMax; p.depositMax = null; }
    } else {
      if (p.rentMax != null) { if (p.depositMax == null && vals.length) p.depositMax = vals[0]; }
      else if (vals.length) p.budgetMax = Math.max.apply(null, vals);
      else if (p.depositMax != null) { p.budgetMax = p.depositMax; p.depositMax = null; }
    }
    return p;
  }

  function parsedChips(p) {
    var chips = [];
    function add(cls, label, val) { chips.push({ cls: cls, label: label, val: val }); }
    if (p.regions.length) add('chip', '지역', p.regions.slice(0, 3).join(', '));
    if (p.deal) add('chip-teal', '거래유형', p.deal);
    else if (p.dealAnyLease) add('chip-teal', '거래유형', '임대(전세·월세)');
    if (p.types.length) add('chip-sky', '주거유형', p.types.join('·'));
    if (p.budgetMax != null) add('chip-amber', '예산', '≤ ' + moneyKo(p.budgetMax));
    if (p.depositMax != null) add('chip-amber', '보증금', '≤ ' + moneyKo(p.depositMax));
    if (p.rentMax != null) add('chip-amber', '월세', '≤ ' + moneyKo(p.rentMax));
    if (p.areaMin != null) add('chip-violet', '면적', '≥ ' + Math.round(p.areaMin * 10) / 10 + '㎡ (' + Math.round(p.areaMin / 3.3058) + '평)');
    if (p.areaMax != null) add('chip-violet', '면적', '≤ ' + Math.round(p.areaMax * 10) / 10 + '㎡ (' + Math.round(p.areaMax / 3.3058) + '평)');
    if (p.areaTarget != null) add('chip-violet', '면적', Math.round(p.areaTarget * 10) / 10 + '㎡ (' + pyeong(p.areaTarget) + '평) ±10%');
    p.opts.forEach(function (o) { add('chip-coral', '옵션', o); });
    return chips;
  }

  function parsedShort(p) {
    var parts = [];
    if (p.regions.length) parts.push(p.regions.slice(0, 2).join(' '));
    if (p.deal) parts.push(p.deal); else if (p.dealAnyLease) parts.push('임대');
    if (p.types.length) parts.push(p.types.join('·'));
    if (p.budgetMax != null) parts.push('예산 ' + moneyKo(p.budgetMax));
    if (p.depositMax != null) parts.push('보증금 ' + moneyKo(p.depositMax));
    if (p.rentMax != null) parts.push('월세 ' + moneyKo(p.rentMax));
    if (p.areaTarget != null) parts.push(pyeong(p.areaTarget) + '평');
    if (p.areaMin != null) parts.push(Math.round(p.areaMin / 3.3058) + '평 이상');
    if (p.areaMax != null) parts.push(Math.round(p.areaMax / 3.3058) + '평 이하');
    if (p.opts.length) parts.push(p.opts.join('·'));
    return parts.length ? ' (' + parts.join(' · ') + ')' : '';
  }

  /* ============================================================
   * 매칭 엔진 — 정확 일치 + 3단계 근접 대안
   * ============================================================ */
  function regionHit(tokens, l) {
    if (!tokens.length) return true;
    var hay = (l.region || '') + ' ' + (l.addr || '') + ' ' + (l.title || '');
    return tokens.some(function (t) {
      if (hay.indexOf(t) !== -1) return true;
      var c = placeCore(t);
      return c.length >= 2 && hay.indexOf(c) !== -1;
    });
  }
  function dealOk(l, p) {
    if (p.deal) return l.deal === p.deal;
    if (p.dealAnyLease) return l.deal === '전세' || l.deal === '월세';
    return true;
  }
  function typeOk(l, p) { return !p.types.length || p.types.indexOf(l.type) !== -1; }
  function similarType(ltype, ptypes) {
    if (!ptypes.length) return true;
    if (ptypes.indexOf(ltype) !== -1) return true;
    return ptypes.some(function (t) { return (SIMILAR_TYPES[t] || []).indexOf(ltype) !== -1; });
  }
  function budgetCheck(l, p) {
    var hasCap = p.budgetMax != null || p.depositMax != null || p.rentMax != null;
    if (!hasCap) return { ok: true, ratio: 1 };
    if (l.deal === '전세') {
      if (p.budgetMax == null) return { ok: false, ratio: null };
      var r = (l.deposit || 0) / p.budgetMax; return { ok: r <= 1.0001, ratio: r };
    }
    if (l.deal === '매매') {
      if (p.budgetMax == null) return { ok: false, ratio: null };
      var r2 = (l.price || 0) / p.budgetMax; return { ok: r2 <= 1.0001, ratio: r2 };
    }
    // 월세
    if (p.depositMax == null && p.rentMax == null) {
      if (p.budgetMax != null && p.deal === '월세') { var rw = ((l.deposit || 0) + (l.rent || 0) * 100) / p.budgetMax; return { ok: rw <= 1.0001, ratio: rw }; }
      return { ok: false, ratio: null };
    }
    var rd = p.depositMax != null ? (l.deposit || 0) / p.depositMax : 0;
    var rr = p.rentMax != null ? (l.rent || 0) / p.rentMax : 0;
    var r3 = Math.max(rd, rr);
    return { ok: r3 <= 1.0001, ratio: r3 };
  }
  function areaCheck(l, p) {
    var a = Number(l.area) || 0;
    if (p.areaMin == null && p.areaMax == null && p.areaTarget == null) return { ok: true, ratio: 1 };
    if (p.areaMin != null && a < p.areaMin - 0.01) return { ok: false, ratio: p.areaMin ? a / p.areaMin : null };
    if (p.areaMax != null && a > p.areaMax + 0.01) return { ok: false, ratio: p.areaMax ? a / p.areaMax : null };
    if (p.areaTarget != null) { var r = a / p.areaTarget; return { ok: r >= 0.9 && r <= 1.1, ratio: r }; }
    return { ok: true, ratio: 1 };
  }
  function evalListing(l, p) {
    var optMatch = 0;
    p.opts.forEach(function (o) { if ((l.options || []).indexOf(o) !== -1) optMatch++; });
    return { l: l, rOk: regionHit(p.regions, l), dOk: dealOk(l, p), tOk: typeOk(l, p), b: budgetCheck(l, p), a: areaCheck(l, p), optMatch: optMatch };
  }
  function matchListings(query, listings) {
    var p = parseQuery(query);
    var exact = [], t1 = [], t2 = [], t3 = [];
    var list = listings || [];
    list.forEach(function (l) {
      var e = evalListing(l, p);
      if (e.rOk && e.dOk && e.tOk && e.b.ok && e.a.ok) {
        var score = 70 + (p.regions.length ? 10 : 0) + (p.types.length ? 8 : 0) + (p.deal || p.dealAnyLease ? 5 : 0) + (p.opts.length ? Math.round(7 * e.optMatch / p.opts.length) : 2);
        if (score > 100) score = 100;
        e.score = score; e.kind = 'exact'; exact.push(e);
      }
    });
    exact.sort(function (x, y) { return y.score - x.score || (x.l.deposit || 0) - (y.l.deposit || 0); });
    var exactIds = {}; exact.forEach(function (e) { exactIds[e.l.id] = 1; });
    list.forEach(function (l) {
      if (exactIds[l.id]) return;
      var e = evalListing(l, p);
      if (!e.dOk) return;
      if (e.rOk && e.tOk && e.a.ok && e.b.ratio != null && e.b.ratio > 1.0001 && e.b.ratio <= 1.15) {
        e.pct = Math.round((e.b.ratio - 1) * 100); e.tier = 1; e.kind = 'alt'; t1.push(e); return;
      }
      if (e.rOk && e.tOk && e.b.ok && !e.a.ok && e.a.ratio != null && e.a.ratio >= 0.8 && e.a.ratio <= 1.2) {
        e.pct = Math.round(Math.abs(1 - e.a.ratio) * 100); e.tier = 2; e.kind = 'alt'; t2.push(e); return;
      }
      if (e.b.ok) {
        if (!e.rOk && e.tOk && p.regions.length) { e.tier = 3; e.t3case = 'b'; e.kind = 'alt'; e._p = 1; t3.push(e); return; }
        if (e.rOk && e.tOk && !e.a.ok) { e.tier = 3; e.t3case = 'c'; e.kind = 'alt'; e._p = 2; t3.push(e); return; }
        if (e.rOk && !e.tOk) { e.tier = 3; e.t3case = 'a'; e.kind = 'alt'; e._p = 3; t3.push(e); return; }
        if (!e.rOk && !e.tOk && p.regions.length && p.types.length && similarType(l.type, p.types)) { e.tier = 3; e.t3case = 'b'; e.kind = 'alt'; e._p = 4; t3.push(e); return; }
      }
    });
    t1.sort(function (a, b) { return (a.b.ratio || 1) - (b.b.ratio || 1); });
    t2.sort(function (a, b) { return Math.abs(1 - (a.a.ratio || 1)) - Math.abs(1 - (b.a.ratio || 1)); });
    t3.sort(function (a, b) { return (a._p || 9) - (b._p || 9); });
    return { parsed: p, exact: exact, t1: t1.slice(0, 3), t2: t2.slice(0, 3), t3: t3.slice(0, 3) };
  }
  function allAlts(res) { return [].concat(res.t1, res.t2, res.t3); }

  /* ============================================================
   * 다국어 응답 (한국어 · English · 日本語 · 中文)
   * ============================================================ */
  var LANGS = [{ id: 'ko', label: '한국어' }, { id: 'en', label: 'English' }, { id: 'ja', label: '日本語' }, { id: 'zh', label: '中文' }];
  var L10N = {
    ko: {
      hello: '안녕하세요! 보내주신 조건으로 매물을 찾아봤어요 😊',
      condHead: '요청하신 조건',
      region: '지역', deal: '거래유형', type: '주거유형', budget: '예산', deposit: '보증금', rent: '월세', area: '면적', opt: '옵션',
      exactHead: '✅ 딱 맞는 매물', unit: '건',
      none: '조건에 100% 맞는 매물은 아직 없어요. 대신 가까운 대안을 아래에 정리해 드렸어요.',
      altHead: '🔎 근접 대안 (조건에 가장 가까운 순서)',
      ask: '예산이나 지역·면적을 조금 조정해도 괜찮으실까요? 편하게 말씀해 주시면 다시 찾아드릴게요.',
      tier: { 1: '1단계 · 예산 ±15%', 2: '2단계 · 면적 ±20%', 3: '3단계 · 인근 지역/유사 유형' },
      dealName: { '매매': '매매', '전세': '전세', '월세': '월세' },
      optName: { '주차': '주차', '엘리베이터': '엘리베이터', '관리비 포함': '관리비 포함', '학군': '학군', '조용함': '조용함', '신축': '신축' },
      reason1: function (p) { return '예산보다 약 ' + p + '% 높지만 조건에 가장 가까워요.'; },
      reason2: function (p) { return '희망 면적과 약 ' + p + '% 차이 납니다.'; },
      reason3a: '같은 지역의 다른 유형 매물이에요.',
      reason3b: '같은 유형·예산이지만 지역이 다릅니다.',
      reason3c: '면적은 다르지만 지역·유형·예산은 맞아요.',
      end: '문의는 편하게 카톡·당근 채팅으로 남겨 주세요.'
    },
    en: {
      hello: 'Hello! I looked for listings based on the criteria you sent 😊',
      condHead: 'Your criteria',
      region: 'Area', deal: 'Deal', type: 'Property type', budget: 'Budget', deposit: 'Deposit', rent: 'Monthly rent', area: 'Area', opt: 'Options',
      exactHead: '✅ Exact matches', unit: '',
      none: 'No listing matches 100% yet. Here are the closest alternatives instead.',
      altHead: '🔎 Near alternatives (closest first)',
      ask: 'Would you be open to adjusting the budget, area or district a little? Let me know and I will search again.',
      tier: { 1: 'Step 1 · Budget ±15%', 2: 'Step 2 · Area ±20%', 3: 'Step 3 · Nearby area / similar type' },
      dealName: { '매매': 'Sale', '전세': 'Jeonse lease', '월세': 'Monthly rent' },
      optName: { '주차': 'parking', '엘리베이터': 'elevator', '관리비 포함': 'maintenance included', '학군': 'school district', '조용함': 'quiet', '신축': 'new build' },
      reason1: function (p) { return 'About ' + p + '% over budget, but the closest to your criteria.'; },
      reason2: function (p) { return 'About ' + p + '% different from your target area.'; },
      reason3a: 'A different property type in the same area.',
      reason3b: 'Same type and budget, but a different area.',
      reason3c: 'Different area size, but the district, type and budget fit.',
      end: 'Feel free to reply here anytime.'
    },
    ja: {
      hello: 'こんにちは！お送りいただいた条件で物件を探しました 😊',
      condHead: 'ご希望の条件',
      region: '地域', deal: '取引形態', type: '住居タイプ', budget: '予算', deposit: '保証金', rent: '月額', area: '面積', opt: 'オプション',
      exactHead: '✅ ぴったりの物件', unit: '件',
      none: '条件に100%合う物件はまだありません。代わりに近い代替案をまとめました。',
      altHead: '🔎 近い代替案（条件に近い順）',
      ask: '予算や地域・面積を少し調整してもよろしいですか？お気軽にご返信ください。',
      tier: { 1: 'ステップ1 · 予算 ±15%', 2: 'ステップ2 · 面積 ±20%', 3: 'ステップ3 · 近隣地域/類似タイプ' },
      dealName: { '매매': '売買', '전세': 'チョンセ', '월세': '月借' },
      optName: { '주차': '駐車場', '엘리베이터': 'エレベーター', '관리비 포함': '管理費込み', '학군': '学区', '조용함': '静か', '신축': '新築' },
      reason1: function (p) { return '予算より約' + p + '%高いですが、条件に最も近い物件です。'; },
      reason2: function (p) { return 'ご希望の面積と約' + p + '%の差があります。'; },
      reason3a: '同じ地域の別タイプの物件です。',
      reason3b: '同じタイプ・予算ですが地域が異なります。',
      reason3c: '面積は異なりますが、地域・タイプ・予算は合います。',
      end: 'お気軽にご連絡ください。'
    },
    zh: {
      hello: '您好！根据您发来的条件为您找了房源 😊',
      condHead: '您的条件',
      region: '地区', deal: '交易类型', type: '房屋类型', budget: '预算', deposit: '押金', rent: '月租', area: '面积', opt: '选项',
      exactHead: '✅ 完全匹配房源', unit: '套',
      none: '目前还没有100%符合的房源，下面为您整理了最接近的备选。',
      altHead: '🔎 接近的备选（按接近程度）',
      ask: '预算、地区或面积可以稍微调整吗？随时告诉我，我再为您寻找。',
      tier: { 1: '第1步 · 预算 ±15%', 2: '第2步 · 面积 ±20%', 3: '第3步 · 邻近地区/相似类型' },
      dealName: { '매매': '买卖', '전세': '全租', '월세': '月租' },
      optName: { '주차': '停车位', '엘리베이터': '电梯', '관리비 포함': '含管理费', '학군': '学区', '조용함': '安静', '신축': '新房' },
      reason1: function (p) { return '比预算高约' + p + '%，是条件最接近的选择。'; },
      reason2: function (p) { return '与期望面积相差约' + p + '%。'; },
      reason3a: '同一地区的不同房型。',
      reason3b: '类型和预算相同，但地区不同。',
      reason3c: '面积不同，但地区、类型和预算符合。',
      end: '欢迎随时联系咨询。'
    }
  };

  function priceText(l) {
    if (l.deal === '월세') return '보증금 ' + moneyKo(l.deposit) + ' / 월세 ' + moneyKo(l.rent);
    if (l.deal === '전세') return '전세 ' + moneyKo(l.deposit);
    return '매매 ' + moneyKo(l.price);
  }
  function priceStr(l, lang) {
    if (lang === 'ko') return priceText(l);
    var L = L10N[lang]; var d = L.dealName[l.deal] || l.deal;
    if (l.deal === '월세') return d + ' · ' + L.deposit + ' ₩' + fmt((l.deposit || 0) * 10000) + ' / ' + L.rent + ' ₩' + fmt((l.rent || 0) * 10000);
    if (l.deal === '전세') return d + ' ₩' + fmt((l.deposit || 0) * 10000);
    return d + ' ₩' + fmt((l.price || 0) * 10000);
  }
  function optsStr(l, lang) {
    var L = L10N[lang];
    return (l.options || []).map(function (o) { return (L.optName && L.optName[o]) || o; }).join(', ');
  }
  function listingLine(l, lang) {
    var L = L10N[lang];
    var s = l.title + ' — ' + l.region + ' · ' + priceStr(l, lang) + ' · ' + l.area + '㎡';
    var o = optsStr(l, lang); if (o) s += ' (' + o + ')';
    return s;
  }
  function altReason(e, lang) {
    var L = L10N[lang];
    if (e.tier === 1) return L.reason1(e.pct || 0);
    if (e.tier === 2) return L.reason2(e.pct || 0);
    if (e.t3case === 'a') return L.reason3a;
    if (e.t3case === 'b') return L.reason3b;
    return L.reason3c;
  }
  function condLine(p, lang) {
    var L = L10N[lang]; var parts = [];
    if (p.regions.length) parts.push(L.region + ': ' + p.regions.slice(0, 3).join(', '));
    if (p.deal) parts.push(L.deal + ': ' + (L.dealName[p.deal] || p.deal));
    else if (p.dealAnyLease) parts.push(L.deal + ': (lease)');
    if (p.types.length) parts.push(L.type + ': ' + p.types.join(' / '));
    if (p.budgetMax != null) parts.push(L.budget + ': ' + (lang === 'ko' ? moneyKo(p.budgetMax) : '₩' + fmt(p.budgetMax * 10000)));
    if (p.depositMax != null) parts.push(L.deposit + ': ' + (lang === 'ko' ? moneyKo(p.depositMax) : '₩' + fmt(p.depositMax * 10000)));
    if (p.rentMax != null) parts.push(L.rent + ': ' + (lang === 'ko' ? moneyKo(p.rentMax) : '₩' + fmt(p.rentMax * 10000)));
    if (p.areaTarget != null) parts.push(L.area + ': ' + Math.round(p.areaTarget * 10) / 10 + '㎡');
    if (p.areaMin != null) parts.push(L.area + ': ≥ ' + Math.round(p.areaMin * 10) / 10 + '㎡');
    if (p.areaMax != null) parts.push(L.area + ': ≤ ' + Math.round(p.areaMax * 10) / 10 + '㎡');
    if (p.opts.length) parts.push(L.opt + ': ' + p.opts.map(function (o) { return (L.optName && L.optName[o]) || o; }).join(', '));
    return parts.join(' · ');
  }
  function buildMatchReply(res, lang) {
    var L = L10N[lang] || L10N.ko;
    var p = res.parsed;
    var lines = [L.hello];
    var cl = condLine(p, lang);
    if (cl) lines.push(L.condHead + ' → ' + cl);
    lines.push('');
    if (res.exact.length) {
      lines.push(L.exactHead + ' (' + res.exact.length + (lang !== 'ko' && lang !== 'ja' ? '' : L.unit) + ')');
      res.exact.forEach(function (e, i) { lines.push((i + 1) + '. ' + listingLine(e.l, lang)); });
    } else {
      lines.push(L.none);
    }
    var alts = allAlts(res);
    if (alts.length) {
      lines.push('');
      lines.push(L.altHead);
      alts.forEach(function (e) {
        lines.push('· [' + L.tier[e.tier] + '] ' + listingLine(e.l, lang));
        lines.push('   ↳ ' + altReason(e, lang));
      });
    }
    lines.push('');
    lines.push(L.ask);
    lines.push(L.end);
    return lines.join('\n');
  }

  /* ============================================================
   * 상태 (localStorage — 전용 네임스페이스)
   * ============================================================ */
  function blankListing() {
    return { id: '', title: '', region: '', addr: '', deal: '월세', type: '원룸', deposit: '', rent: '', price: '', area: '', rooms: '', baths: '', floor: '', dir: '', mgmt: '', approved: '', moveIn: '', options: [], office: '', regno: '', note: '' };
  }
  function blankLead() {
    return { id: '', channel: CHANNELS[0], name: '', cond: '', budget: '', stage: STAGES[0], nextDate: addDaysStr(todayStr(), 2), memo: '' };
  }
  function blankDaangnFields() {
    return { listingId: '', fromSample: false, addr: '', type: '', deal: '월세', deposit: '', rent: '', price: '', area: '', rooms: '', baths: '', floor: '', dir: '', approved: '', moveIn: '', mgmt: '', office: '', regno: '', tip: '', desc: '' };
  }
  function blankDaangnBrief() {
    return { type: 'weekly', town: '', period: '이번 주', memo: '', profile: '' };
  }
  function defaultState() {
    return {
      v: 1, sub: 'match', lang: 'ko', query: '',
      listings: sampleListings(), leads: sampleLeads(),
      pickId: 'ls-sample-1', mcpId: 'ls-sample-1',
      reply: { sit: 'first', nurture: 'd3', name: '', listingId: 'ls-sample-1', date: addDaysStr(todayStr(), 1), time: '14:00', place: '' },
      daangn: { mode: 'listing', f: blankDaangnFields(), b: blankDaangnBrief(), checks: { bizProfile: false, bizCert: false, brokerReg: false, noDup: false } },
      crm: { q: '', stage: '' },
      opt: { consent: false, privacy: false },
      handoffId: ''
    };
  }
  function normalize() {
    var d = defaultState();
    if (!state || typeof state !== 'object') state = d;
    if (!Array.isArray(state.listings)) state.listings = d.listings;
    if (!Array.isArray(state.leads)) state.leads = d.leads;
    if (['match', 'reply', 'daangn', 'crm', 'mcp', 'bench'].indexOf(state.sub) === -1) state.sub = 'match';
    if (!L10N[state.lang]) state.lang = 'ko';
    if (typeof state.query !== 'string') state.query = '';
    if (!state.reply || typeof state.reply !== 'object') state.reply = d.reply;
    else { Object.keys(d.reply).forEach(function (k) { if (state.reply[k] == null) state.reply[k] = d.reply[k]; }); }
    if (!state.daangn || typeof state.daangn !== 'object') state.daangn = d.daangn;
    else {
      if (!state.daangn.f) state.daangn.f = blankDaangnFields(); else { var bf = blankDaangnFields(); Object.keys(bf).forEach(function (k) { if (state.daangn.f[k] == null) state.daangn.f[k] = bf[k]; }); }
      if (!state.daangn.b) state.daangn.b = blankDaangnBrief(); else { var bb = blankDaangnBrief(); Object.keys(bb).forEach(function (k) { if (state.daangn.b[k] == null) state.daangn.b[k] = bb[k]; }); }
      if (!state.daangn.checks) state.daangn.checks = d.daangn.checks;
      if (state.daangn.mode !== 'briefing') state.daangn.mode = 'listing';
    }
    if (!state.crm) state.crm = d.crm;
    if (!state.opt) state.opt = d.opt;
    if (!state.pickId) state.pickId = (state.listings[0] && state.listings[0].id) || '';
    if (!state.mcpId) state.mcpId = (state.listings[0] && state.listings[0].id) || '';
    if (!state.reply.listingId) state.reply.listingId = state.pickId;
  }
  var state = null;
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var p = JSON.parse(raw); if (p && typeof p === 'object') { state = p; return; } }
    } catch (e) {}
    state = defaultState();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('저장 공간이 부족해 저장하지 못했습니다.'); } }
  var saveLazy = debounce(save, 400);

  /* transient drafts */
  var listForm = blankListing();
  var leadForm = blankLead();
  var editingListing = false;

  function listingById(id) { for (var i = 0; i < state.listings.length; i++) if (state.listings[i].id === id) return state.listings[i]; return null; }
  function leadById(id) { for (var i = 0; i < state.leads.length; i++) if (state.leads[i].id === id) return state.leads[i]; return null; }
  function sampleCount(arr) { return (arr || []).filter(function (x) { return x.sample; }).length; }
  function numOrNull(v) { var s = String(v == null ? '' : v).replace(/,/g, '').trim(); if (s === '') return null; var n = Number(s); return isFinite(n) ? n : null; }

  /* ============================================================
   * 렌더 — 서브탭
   * ============================================================ */
  var SUBS = [
    { id: 'match', label: '🧠 매물·대안 매칭' },
    { id: 'reply', label: '💬 카톡 상담·팔로업' },
    { id: 'daangn', label: '🥕 당근 스튜디오' },
    { id: 'crm', label: '📋 리드 파이프라인' },
    { id: 'mcp', label: '🔌 MCP 매물카드' },
    { id: 'bench', label: '🏆 TOP 3 비교' }
  ];
  function renderSubtabs() {
    var host = $('#saSubtabs'); if (!host) return;
    host.innerHTML = SUBS.map(function (s) {
      var on = state.sub === s.id;
      return '<button type="button" class="ad-subtab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-sasub="' + s.id + '">' + s.label + '</button>';
    }).join('');
    SUBS.forEach(function (s) {
      var p = $('#saPanel-' + s.id);
      if (p) p.classList.toggle('is-on', state.sub === s.id);
    });
  }
  function setSub(id) {
    if (['match', 'reply', 'daangn', 'crm', 'mcp', 'bench'].indexOf(id) === -1) return;
    state.sub = id; save(); renderAll();
  }

  /* ============================================================
   * 렌더 — 1) 매칭기 + 내 매물함
   * ============================================================ */
  function sampleBadge(arr, label) {
    var n = sampleCount(arr);
    if (!n) return '';
    return '<span class="chip chip-amber sa-sample-badge">[예시 데이터] ' + esc(label || '') + ' ' + n + '건 포함</span>';
  }

  function listingCard(l, meta) {
    meta = meta || {};
    var h = [];
    h.push('<div class="sa-listing' + (l.sample ? ' is-sample' : '') + (meta.kind === 'alt' ? ' is-alt' : '') + '" data-sa-listing="' + esc(l.id) + '">');
    h.push('<div class="sa-listing-top"><b>' + esc(l.title) + '</b>' +
      (l.sample ? '<span class="chip chip-amber sa-mini">[예시]</span>' : '') +
      (meta.kind === 'exact' ? '<span class="chip chip-teal sa-mini">일치도 ' + (meta.score || 90) + '%</span>' : '') +
      (meta.kind === 'alt' ? '<span class="chip chip-violet sa-mini">' + esc(meta.tierLabel || '') + '</span>' : '') +
      '</div>');
    if (meta.reason) h.push('<div class="sa-reason">↳ ' + esc(meta.reason) + '</div>');
    h.push('<div class="sa-listing-meta">📍 ' + esc(l.region || '-') + ' · ' + esc(l.deal) + ' · ' + esc(l.type) + '</div>');
    h.push('<div class="sa-listing-price">' + esc(priceText(l)) + '</div>');
    h.push('<div class="sa-listing-meta">📐 ' + esc(l.area) + '㎡ (' + pyeong(l.area) + '평) · 방 ' + (Number(l.rooms) ? l.rooms + '개' : '—') + ' / 욕실 ' + (Number(l.baths) ? l.baths + '개' : '—') + ' · ' + esc(l.floor || '-') + ' · ' + esc(l.dir || '-') + '</div>');
    if ((l.options || []).length) h.push('<div class="sa-chips">' + l.options.map(function (o) { return '<span class="sa-tag">' + esc(o) + '</span>'; }).join('') + '</div>');
    if (l.note) h.push('<div class="sa-note-line">' + esc(l.note) + '</div>');
    if (meta.actions) {
      h.push('<div class="sa-listing-actions">' +
        '<button type="button" class="btn btn-sm btn-primary" data-sa-pick="' + esc(l.id) + '">💬 이 매물로 답장</button>' +
        '<button type="button" class="btn btn-sm" data-sa-tolead="' + esc(l.id) + '">📋 리드로 추가</button>' +
        '<button type="button" class="btn btn-sm" data-sa-tomcp="' + esc(l.id) + '">🔌 MCP 카드</button>' +
        '</div>');
    }
    if (meta.manage) {
      h.push('<div class="sa-listing-actions">' +
        '<button type="button" class="btn btn-sm" data-sa-edit="' + esc(l.id) + '">✏️ 수정</button>' +
        '<button type="button" class="btn btn-sm btn-danger" data-sa-del="' + esc(l.id) + '">🗑 삭제</button>' +
        '</div>');
    }
    h.push('</div>');
    return h.join('');
  }

  function renderParsedInto() {
    var host = $('#saParsedChips'); if (!host) return;
    var q = state.query.trim();
    if (!q) { host.innerHTML = '<span class="tiny dim">자연어 메시지를 붙여넣으면 지역·거래유형·주거유형·예산·면적·옵션을 실시간으로 읽어 표시합니다.</span>'; return; }
    var p = parseQuery(q);
    var chips = parsedChips(p);
    if (!chips.length) { host.innerHTML = '<span class="chip chip-gray">조건을 읽지 못했어요 — 지역·거래유형·금액을 넣어 보세요</span>'; return; }
    host.innerHTML = '<span class="sa-parsed-lbl">실시간 파싱</span>' + chips.map(function (c) {
      return '<span class="chip ' + c.cls + '"><b>' + esc(c.label) + '</b> ' + esc(c.val) + '</span>';
    }).join('');
  }

  function renderMatchResult() {
    var host = $('#saMatchResult'); if (!host) return;
    var q = state.query.trim();
    if (!q) { host.innerHTML = ''; return; }
    var res = matchListings(q, state.listings);
    var alts = allAlts(res);
    var lang = state.lang;
    var h = [];
    h.push('<div class="card sa-mod" style="margin-top:14px"><h3><span class="ad-h3n">2</span> 매칭 결과 <span class="chip chip-teal">정확 일치 ' + res.exact.length + '건</span> <span class="chip chip-violet">근접 대안 ' + alts.length + '건</span></h3>');
    if (!res.exact.length && !alts.length) {
      h.push('<div class="sa-warn">조건에 맞는 매물과 근접 대안이 모두 없습니다. 매물함에 매물을 추가하거나, 예산·지역을 넓혀 다시 검색해 보세요.</div>');
    } else if (!res.exact.length) {
      h.push('<div class="sa-info">조건에 100% 맞는 매물은 없지만, <b>‘결과 없음’ 대신 3단계 근접 대안</b>을 찾았습니다 — ① 예산 ±15% ② 면적 ±20% ③ 인근 지역·유사 유형.</div>');
    }
    if (res.exact.length) {
      h.push('<h4 class="sa-h4">✅ 정확 일치 매물</h4><div class="sa-grid">');
      res.exact.forEach(function (e) { h.push(listingCard(e.l, { kind: 'exact', score: e.score, actions: true })); });
      h.push('</div>');
    }
    if (alts.length) {
      h.push('<h4 class="sa-h4">🔎 근접 대안 — 결과 없음 대신 조건에 가까운 순서</h4><div class="sa-grid">');
      alts.forEach(function (e) {
        h.push(listingCard(e.l, { kind: 'alt', tierLabel: L10N[lang].tier[e.tier], reason: altReason(e, lang) + ' (' + (lang === 'ko' ? L10N[lang].tier[e.tier] : L10N[lang].tier[e.tier]) + ')', actions: true }));
      });
      h.push('</div>');
    }
    // 응답 문구
    var text = buildMatchReply(res, lang);
    h.push('<div class="sa-replybox"><div class="sa-replyhead"><b>💬 고객에게 보낼 응답</b> <span class="chip chip-sky">' + esc((LANGS.filter(function (x) { return x.id === lang; })[0] || LANGS[0]).label) + '</span>' +
      '<button type="button" class="btn btn-sm btn-primary" id="saMatchCopy" style="margin-left:auto">📋 응답 복사</button></div>' +
      '<textarea id="saMatchReply" class="sa-outarea" rows="12" readonly aria-label="매칭 응답 문구"></textarea>' +
      '<p class="tiny dim" style="margin:6px 0 0">응답은 규칙 기반으로 생성됩니다 — 복사해 카톡·당근 채팅에 붙여넣기 전에 매물 정보가 실제와 맞는지 확인하세요.</p></div>');
    h.push('</div>');
    host.innerHTML = h.join('');
    var ta = $('#saMatchReply'); if (ta) ta.value = text;
  }

  function listingFormHtml() {
    var f = listForm;
    var h = [];
    h.push('<div class="sa-form-title"><b>' + (f.id ? '✏️ 매물 수정' : '➕ 새 매물 추가') + '</b>' + (f.id ? ' <span class="chip chip-violet">수정 중</span>' : '') + '</div>');
    h.push('<div class="form-grid col-3">');
    h.push('<div class="field span-2"><label for="saLfTitle">매물 제목 <span class="req">*</span></label><input type="text" id="saLfTitle" data-sa-lf="title" maxlength="60" placeholder="예: 흥해읍 원룸 월세" value="' + esc(f.title) + '"></div>');
    h.push('<div class="field"><label for="saLfRegion">지역 <span class="req">*</span></label><input type="text" id="saLfRegion" data-sa-lf="region" maxlength="50" placeholder="예: 포항시 북구 흥해읍" value="' + esc(f.region) + '"></div>');
    h.push('<div class="field span-2"><label for="saLfAddr">소재지(주소)</label><input type="text" id="saLfAddr" data-sa-lf="addr" maxlength="80" placeholder="예: 포항시 북구 흥해읍 ○○로 (동·호수는 채팅에서 안내)" value="' + esc(f.addr) + '"></div>');
    h.push('<div class="field"><label for="saLfDeal">거래유형</label><select id="saLfDeal" data-sa-lf="deal">' + DEALS.map(function (d) { return '<option value="' + d + '"' + (f.deal === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></div>');
    h.push('<div class="field"><label for="saLfType">주거유형</label><select id="saLfType" data-sa-lf="type">' + TYPES.map(function (d) { return '<option value="' + d + '"' + (f.type === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></div>');
    h.push('<div class="field"><label for="saLfDeposit">보증금(만원)</label><input type="number" id="saLfDeposit" data-sa-lf="deposit" inputmode="numeric" placeholder="예: 500" value="' + esc(f.deposit) + '"></div>');
    h.push('<div class="field"><label for="saLfRent">월세(만원)</label><input type="number" id="saLfRent" data-sa-lf="rent" inputmode="numeric" placeholder="예: 45" value="' + esc(f.rent) + '"></div>');
    h.push('<div class="field"><label for="saLfPrice">매매가(만원)</label><input type="number" id="saLfPrice" data-sa-lf="price" inputmode="numeric" placeholder="예: 23500" value="' + esc(f.price) + '"></div>');
    h.push('<div class="field"><label for="saLfArea">면적(㎡)</label><input type="number" id="saLfArea" data-sa-lf="area" step="0.1" placeholder="예: 24.3" value="' + esc(f.area) + '"></div>');
    h.push('<div class="field"><label for="saLfRooms">방 수</label><input type="number" id="saLfRooms" data-sa-lf="rooms" inputmode="numeric" placeholder="1" value="' + esc(f.rooms) + '"></div>');
    h.push('<div class="field"><label for="saLfBaths">욕실 수</label><input type="number" id="saLfBaths" data-sa-lf="baths" inputmode="numeric" placeholder="1" value="' + esc(f.baths) + '"></div>');
    h.push('<div class="field"><label for="saLfFloor">층수</label><input type="text" id="saLfFloor" data-sa-lf="floor" maxlength="30" placeholder="예: 3층 / 5층" value="' + esc(f.floor) + '"></div>');
    h.push('<div class="field"><label for="saLfDir">방향</label><input type="text" id="saLfDir" data-sa-lf="dir" maxlength="20" placeholder="예: 남향" value="' + esc(f.dir) + '"></div>');
    h.push('<div class="field"><label for="saLfMgmt">관리비(만원)</label><input type="number" id="saLfMgmt" data-sa-lf="mgmt" inputmode="numeric" placeholder="예: 5" value="' + esc(f.mgmt) + '"></div>');
    h.push('<div class="field"><label for="saLfApproved">사용승인일</label><input type="text" id="saLfApproved" data-sa-lf="approved" maxlength="20" placeholder="YYYY-MM-DD" value="' + esc(f.approved) + '"></div>');
    h.push('<div class="field"><label for="saLfMoveIn">입주가능일</label><input type="text" id="saLfMoveIn" data-sa-lf="moveIn" maxlength="30" placeholder="예: 즉시 입주 가능" value="' + esc(f.moveIn) + '"></div>');
    h.push('<div class="field"><label for="saLfOffice">개업공인중개사 상호</label><input type="text" id="saLfOffice" data-sa-lf="office" maxlength="40" placeholder="예: ○○공인중개사사무소" value="' + esc(f.office) + '"></div>');
    h.push('<div class="field"><label for="saLfRegno">등록번호</label><input type="text" id="saLfRegno" data-sa-lf="regno" maxlength="30" placeholder="예: 12345-2026-00001" value="' + esc(f.regno) + '"></div>');
    h.push('<div class="field span-full"><label>옵션</label><div class="sa-optchecks">' + OPTIONS.map(function (o) {
      return '<label class="bx-chk"><input type="checkbox" data-sa-lf-opt="' + esc(o) + '"' + ((f.options || []).indexOf(o) !== -1 ? ' checked' : '') + '> ' + esc(o) + '</label>';
    }).join('') + '</div></div>');
    h.push('<div class="field span-full"><label for="saLfNote">메모</label><textarea id="saLfNote" data-sa-lf="note" rows="2" maxlength="200" placeholder="예: 역 도보 6분, 즉시 입주">' + esc(f.note) + '</textarea></div>');
    h.push('</div>');
    h.push('<div class="toolbar" style="margin:10px 0 0">' +
      '<button type="button" class="btn btn-primary btn-sm" id="saLfSave">💾 매물 저장</button>' +
      '<button type="button" class="btn btn-sm" id="saLfCancel">초기화</button>' +
      '<span class="tiny dim">실제 매물 정보만 입력하세요. 가짜 전화번호·등록번호·허위 실적 문구는 넣지 마세요.</span></div>');
    return h.join('');
  }

  function renderListingsCard() {
    var host = $('#saListingsCard'); if (!host) return;
    var h = [];
    h.push('<h3><span class="ad-h3n">3</span> 내 매물함 <span class="chip">' + state.listings.length + '건</span> ' + sampleBadge(state.listings) + '</h3>');
    h.push('<p class="ad-sub">매칭기와 답장·MCP 카드가 모두 이 매물함을 사용합니다. <code>localStorage</code>에만 저장되며 CSV로 백업·복원할 수 있습니다.</p>');
    h.push('<div class="toolbar">' +
      '<button type="button" class="btn btn-sm btn-soft" id="saListingNew">➕ 새 매물</button>' +
      '<button type="button" class="btn btn-sm" id="saSampleRestore">예시 매물 복원</button>' +
      '<button type="button" class="btn btn-sm btn-danger" id="saSampleClear">예시 데이터 삭제</button>' +
      '<button type="button" class="btn btn-sm" id="saCsvExport">⬇ CSV 백업</button>' +
      '<button type="button" class="btn btn-sm" id="saCsvImportBtn">⬆ CSV 불러오기</button>' +
      '<input type="file" id="saCsvImport" accept=".csv,text/csv" class="sr" tabindex="-1" aria-hidden="true">' +
      '</div>');
    h.push('<div class="sa-formbox">' + listingFormHtml() + '</div>');
    h.push('<h4 class="sa-h4">매물 목록</h4>');
    if (!state.listings.length) h.push('<div class="empty">매물이 없습니다. 위 [새 매물]로 추가하거나 [예시 매물 복원]을 눌러 보세요.</div>');
    else h.push('<div class="sa-grid" id="saListingList">' + state.listings.map(function (l) { return listingCard(l, { manage: true }); }).join('') + '</div>');
    host.innerHTML = h.join('');
  }

  function renderMatch() {
    var host = $('#saPanel-match'); if (!host) return;
    var h = [];
    h.push('<div class="card sa-mod sa-hero">');
    h.push('<h3><span class="ad-h3n">1</span> 고객 메시지 → 조건 파싱 → 매칭 <span class="chip chip-violet">직방 AI중개사형</span></h3>');
    h.push('<p class="ad-sub">카톡·당근에 고객이 보낸 문장을 그대로 붙여넣고 <b>[🧠 매칭하기]</b>를 누르세요. 지역·거래유형·주거유형·예산·면적(㎡/평)·옵션을 실시간으로 읽어 내 매물함과 맞춰 봅니다. 조건에 맞는 매물이 없어도 <b>‘결과 없음’ 대신 3단계 근접 대안</b>을 찾아드립니다.</p>');
    h.push('<div class="sa-examples"><span class="tiny dim sa-ex-lbl">예시 메시지 원클릭:</span>' + SA_EXAMPLES.map(function (x, i) {
      return '<button type="button" class="btn btn-sm btn-soft" data-sa-example="' + i + '">' + ['영등포 전세', '포항 흥해읍 원룸', '상가·사무실'][i] + '</button>';
    }).join('') + '</div>');
    h.push('<div class="field" style="margin-top:10px"><label for="saQuery">고객 자연어 메시지</label>' +
      '<textarea id="saQuery" rows="3" maxlength="300" placeholder="예: 영등포 아파트 전세 3억 이하, 84㎡ 정도, 주차 되는 곳 찾아요">' + esc(state.query) + '</textarea></div>');
    h.push('<div class="toolbar" style="margin:10px 0 0">' +
      '<button type="button" class="btn btn-primary" id="saMatchBtn">🧠 매칭하기</button>' +
      '<span class="seg" id="saLangSeg" role="group" aria-label="응답 언어">' + LANGS.map(function (l) {
        return '<button type="button" data-sa-lang="' + l.id + '" aria-pressed="' + (state.lang === l.id ? 'true' : 'false') + '">' + l.label + '</button>';
      }).join('') + '</span>' +
      '<span class="tiny dim">응답은 한국어·English·日本語·中文 4개 언어로 자동 생성됩니다.</span>' +
      '</div>');
    h.push('<div class="sa-parsed" id="saParsedChips"></div>');
    h.push('</div>');
    h.push('<div id="saMatchResult"></div>');
    h.push('<div class="card sa-mod" id="saListingsCard" style="margin-top:14px"></div>');
    host.innerHTML = h.join('');
    renderParsedInto();
    renderMatchResult();
    renderListingsCard();
  }

  function doMatch() {
    var ta = $('#saQuery'); if (ta) state.query = ta.value;
    if (!state.query.trim()) { toast('고객 메시지를 먼저 입력해 주세요'); return; }
    // 파싱이 어렵더라도 일단 매칭 시도 (모든 매물을 보여 주지 않도록 필터 필요 — 결과 카드에서 안내)
    save();
    renderParsedInto();
    renderMatchResult();
    var res = matchListings(state.query, state.listings);
    toast('매칭 완료 — 정확 일치 ' + res.exact.length + '건 · 근접 대안 ' + allAlts(res).length + '건');
  }

  /* ============================================================
   * 2) 카톡 상담·팔로업 응답기
   * ============================================================ */
  var SITS = [
    { id: 'first', label: '① 5초 첫 인사' },
    { id: 'clarify', label: '② 조건 재확인 질문' },
    { id: 'compare', label: '③ 매물 3건 비교표' },
    { id: 'alt', label: '④ 근접 대안 제안' },
    { id: 'visit', label: '⑤ 임장 예약 확정' },
    { id: 'feedback', label: '⑥ 방문 후 피드백' },
    { id: 'nurture', label: '⑦ 미응답 리드 깨우기' }
  ];
  var NURTURES = [{ id: 'd3', label: 'D+3' }, { id: 'd7', label: 'D+7' }, { id: 'd30', label: 'D+30' }, { id: 'd90', label: 'D+90' }];

  function replyName() { var n = String(state.reply.name || '').trim(); if (!n) return '고객님'; return /님$/.test(n) ? n : n + '님'; }
  function replyListing() { return listingById(state.reply.listingId) || state.listings[0] || null; }
  function condInline() {
    if (!state.query.trim()) return '';
    var p = parseQuery(state.query);
    return parsedShort(p);
  }
  function top3FromMatch() {
    var out = [], seen = {};
    if (state.query.trim()) {
      var res = matchListings(state.query, state.listings);
      res.exact.concat(allAlts(res)).forEach(function (e) { if (!seen[e.l.id] && out.length < 3) { seen[e.l.id] = 1; out.push(e.l); } });
    }
    state.listings.forEach(function (l) { if (!seen[l.id] && out.length < 3) { seen[l.id] = 1; out.push(l); } });
    return out;
  }

  function buildReplyText() {
    var r = state.reply, nm = replyName(), l = replyListing();
    var cond = condInline();
    var T = [];
    if (r.sit === 'first') {
      T.push(nm + ', 안녕하세요! 문의 주셔서 감사합니다 😊');
      T.push('말씀해 주신 조건' + cond + ' 확인했어요. 지금 바로 매물을 찾아서 정리해 드릴게요.');
      T.push('');
      T.push('혹시 ① 입주 희망 시기 ② 꼭 지켜야 할 조건 한 가지(주차·학군·층수 등)만 알려 주시면 더 정확하게 찾아드릴 수 있어요.');
      T.push('잠시만 기다려 주세요!');
    } else if (r.sit === 'clarify') {
      var p = parseQuery(state.query);
      var qs = [];
      if (!p.regions.length) qs.push('어느 동네(지역·출퇴근지)를 생각하고 계세요?');
      if (!p.deal && !p.dealAnyLease) qs.push('매매·전세·월세 중 어떤 거래를 원하세요?');
      if (!p.types.length) qs.push('아파트·빌라·오피스텔·원룸 등 어떤 주거 유형을 원하세요?');
      if (p.budgetMax == null && p.depositMax == null && p.rentMax == null) qs.push('예산은 어느 정도까지 괜찮으세요? (전세·매매는 총 금액, 월세는 보증금/월세)');
      if (p.areaTarget == null && p.areaMin == null && p.areaMax == null) qs.push('면적은 몇 평(㎡) 정도 필요하세요?');
      if (!p.opts.length) qs.push('주차·엘리베이터·학군 등 꼭 필요한 옵션이 있으세요?');
      qs.push('입주 희망 시기는 언제쯤이세요?');
      var pick = qs.slice(0, 4);
      T.push(nm + ', 정확한 매물을 찾아드리기 위해 몇 가지만 확인할게요!');
      if (cond) T.push('지금까지 확인한 조건:' + cond);
      T.push('');
      pick.forEach(function (q, i) { T.push((i + 1) + '. ' + q); });
      T.push('');
      T.push('편하게 답장 주시면 바로 조건에 맞는 매물만 골라 정리해 드릴게요 :)');
    } else if (r.sit === 'compare') {
      var three = top3FromMatch();
      T.push('📋 ' + nm + '이 보내주신 조건으로 ' + three.length + '곳을 비교해 드려요.');
      if (cond) T.push('요청 조건:' + cond);
      T.push('');
      three.forEach(function (x, i) {
        T.push(['①', '②', '③', '④'][i] + ' ' + x.title);
        T.push('   · ' + x.region + ' · ' + x.deal + ' · ' + priceText(x));
        T.push('   · ' + x.area + '㎡(' + pyeong(x.area) + '평) · 방 ' + (Number(x.rooms) ? x.rooms + '개' : '—') + ' / 욕실 ' + (Number(x.baths) ? x.baths + '개' : '—') + ' · ' + (x.floor || '-') + ' · ' + (x.dir || '-'));
        T.push('   · 옵션: ' + ((x.options || []).join(', ') || '—'));
      });
      T.push('');
      T.push('어느 곳이 마음에 드시는지 알려 주시면 임장 일정을 바로 잡아 드릴게요!');
    } else if (r.sit === 'alt') {
      var res2 = state.query.trim() ? matchListings(state.query, state.listings) : null;
      var alts = res2 ? allAlts(res2) : [];
      if (alts.length) {
        T.push(nm + ', 딱 맞는 매물이 아직 없어서 조건에 가까운 대안을 골라봤어요.');
        if (cond) T.push('요청 조건:' + cond);
        T.push('');
        alts.forEach(function (e) {
          T.push('· [' + L10N.ko.tier[e.tier] + '] ' + e.l.title + ' — ' + e.l.region + ' · ' + priceText(e.l) + ' · ' + e.l.area + '㎡');
          T.push('   ↳ ' + altReason(e, 'ko'));
        });
        T.push('');
        T.push('이 중에서 조금 조정 가능한 조건이 있으실까요? 말씀해 주시면 다시 찾아드릴게요.');
      } else {
        T.push(nm + ', 지금 조건에 딱 맞는 매물과 근접 대안이 아직 없어요.');
        T.push('예산이나 지역·면적을 조금 넓혀서 다시 찾아볼까요? 조정 가능한 범위를 알려 주시면 바로 다시 검색해 드릴게요 :)');
      }
    } else if (r.sit === 'visit') {
      var place = String(r.place || '').trim() || (l ? (l.region + ' ' + l.title) : '(장소 미정)');
      T.push(nm + ', 임장 일정 확정 안내드립니다.');
      T.push('');
      T.push('📅 일시: ' + dateKo(r.date) + ' ' + (r.time || '(시간 미정)'));
      T.push('📍 장소: ' + place);
      if (l) T.push('🏠 매물: ' + l.title + ' (' + priceText(l) + ')');
      T.push('');
      T.push('· 방문 전 등기부등본·건축물대장 확인은 사무소에서 준비해 둘게요.');
      T.push('· 신분증을 챙겨 주시면 현장에서 확인·설명서 설명을 도와드릴게요.');
      T.push('· 일정 변경이 필요하시면 편하게 말씀해 주세요. 방문 1시간 전에 한 번 더 연락드릴게요.');
    } else if (r.sit === 'feedback') {
      T.push(nm + ', 오늘 임장 다녀오시느라 수고 많으셨어요!');
      T.push((l ? '보신 ' + l.title + ' 중 ' : '보신 매물 중 ') + '마음에 드셨던 곳이 있으셨는지 궁금합니다.');
      T.push('');
      T.push('혹시 아쉬웠던 점(채광·소음·주차·층수 등)을 한두 가지만 알려 주시면, 그 기준으로 더 나은 매물을 다시 찾아 정리해 드릴게요.');
      T.push('조건에 맞는 매물이 나오면 가장 먼저 연락드리겠습니다 😊');
    } else if (r.sit === 'nurture') {
      var n = r.nurture || 'd3';
      var lt = l ? (l.title + ' (' + priceText(l) + ')') : '(매물명)';
      if (n === 'd3') {
        T.push(nm + ', 지난번 문의' + cond + ' 이후 조건에 맞는 매물이 새로 나와서 연락드려요.');
        T.push('');
        T.push('· 새로 나온 매물: ' + lt);
        T.push('');
        T.push('아직 찾고 계시면 편하게 말씀해 주세요. 원하시지 않으시면 언제든 "그만"이라고 답해 주셔도 됩니다.');
      } else if (n === 'd7') {
        T.push(nm + ', 지난주에 말씀 나눴던 조건 기억하고 있어요.');
        T.push('혹시 그 사이 마음이 바뀌신 부분이 있으실까요?');
        T.push('');
        T.push('· 참고 매물: ' + lt);
        T.push('· 예산·지역·면적 중 조정 가능한 부분이 있으시면 다시 찾아드릴게요.');
        T.push('');
        T.push('편하실 때 답장 주세요 :)');
      } else if (n === 'd30') {
        T.push(nm + ', 한 달 전 문의하신 조건' + cond + '이(가) 지금도 유효하실까요?');
        T.push('');
        T.push('요즘 시세 변동이 있어 그때와 조건이 달라졌을 수 있어요. 지금 찾고 계신다면 최신 매물로 다시 정리해 드리고, 아니시면 연락드리지 않겠습니다.');
      } else {
        T.push(nm + ', 3개월 전 문의하신 조건' + cond + '으로 잘 지내고 계신지 궁금해서 연락드려요.');
        T.push('');
        T.push('그동안 상황이 바뀌셨을 수 있어요. 혹시 지금도 이사·매매·임대를 알아보고 계시면 언제든 편하게 말씀해 주세요. 오랜만에 인사드렸습니다 😊');
      }
    }
    return T.join('\n');
  }

  function updateReplyOutput() {
    var ta = $('#saRpOut'); if (ta) ta.value = buildReplyText();
    var chip = $('#saRpSitChip');
    if (chip) {
      var s = SITS.filter(function (x) { return x.id === state.reply.sit; })[0];
      chip.textContent = s ? s.label : '';
    }
  }
  function updateReplyGateHint() {
    var h = $('#saRpGateHint'); if (!h) return;
    var ok = state.opt.consent && state.opt.privacy;
    h.textContent = ok ? '✅ 체크 완료 — [답장 복사]가 열렸습니다.' : '발송 전 두 항목을 체크해야 복사가 열립니다.';
  }

  function renderReply() {
    var host = $('#saPanel-reply'); if (!host) return;
    var r = state.reply;
    var h = [];
    h.push('<div class="card sa-mod">');
    h.push('<h3><span class="ad-h3n">1</span> 상황별 원클릭 답장 <span class="chip chip-teal">직방 재질문 · Ylopo·Structurely형 육성</span></h3>');
    h.push('<p class="ad-sub">매칭기에서 고른 매물·고객 조건이 본문에 자동으로 채워집니다. 복사해 카카오톡·문자에 <b>직접 붙여넣어</b> 보내세요 (자동 발송 아님).</p>');
    h.push('<div class="form-grid col-3">');
    h.push('<div class="field"><label for="saRpName">고객명(별명)</label><input type="text" id="saRpName" data-sa-rpf="name" maxlength="24" placeholder="예: 흥해 원룸 고객" value="' + esc(r.name) + '"></div>');
    h.push('<div class="field"><label for="saRpListing">매물 선택</label><select id="saRpListing" data-sa-rpf="listingId">' + state.listings.map(function (l) {
      return '<option value="' + esc(l.id) + '"' + (r.listingId === l.id ? ' selected' : '') + '>' + esc(l.title) + (l.sample ? ' [예시]' : '') + '</option>';
    }).join('') + '</select></div>');
    h.push('<div class="field"><label for="saRpPlace">임장 장소(선택)</label><input type="text" id="saRpPlace" data-sa-rpf="place" maxlength="60" placeholder="예: 매물 앞 (○○아파트 정문)" value="' + esc(r.place) + '"></div>');
    h.push('<div class="field"><label for="saRpDate">임장 날짜</label><input type="date" id="saRpDate" data-sa-rpf="date" value="' + esc(r.date) + '"></div>');
    h.push('<div class="field"><label for="saRpTime">임장 시간</label><input type="text" id="saRpTime" data-sa-rpf="time" maxlength="10" placeholder="예: 14:00" value="' + esc(r.time) + '"></div>');
    h.push('</div>');
    h.push('<h4 class="sa-h4">상황 선택</h4>');
    h.push('<div class="sa-sits" role="group" aria-label="상황 선택">' + SITS.map(function (s) {
      return '<button type="button" class="sa-sit' + (r.sit === s.id ? ' is-on' : '') + '" data-sa-sit="' + s.id + '" aria-pressed="' + (r.sit === s.id ? 'true' : 'false') + '">' + s.label + '</button>';
    }).join('') + '</div>');
    if (r.sit === 'nurture') {
      h.push('<div class="sa-nurrow"><span class="tiny dim">미응답 리드 육성 시퀀스:</span>' + NURTURES.map(function (n) {
        return '<button type="button" class="bx-repmode' + (r.nurture === n.id ? ' is-on' : '') + '" data-sa-nur="' + n.id + '" aria-pressed="' + (r.nurture === n.id ? 'true' : 'false') + '">' + n.label + '</button>';
      }).join('') + '</div>');
    }
    h.push('</div>');

    h.push('<div class="card sa-mod" style="margin-top:14px"><h3><span class="ad-h3n">2</span> 생성된 답장 <span class="chip chip-sky" id="saRpSitChip"></span></h3>');
    h.push('<div class="sa-checkrow">' +
      '<label class="sa-chk"><input type="checkbox" id="saRpConsent"' + (state.opt.consent ? ' checked' : '') + '> <b>수신 동의 확인</b> — 고객이 이 카톡·문자 대화에 응답 중이며, 받은 대로 답장하는 상황입니다</label>' +
      '<label class="sa-chk"><input type="checkbox" id="saRpPrivacy"' + (state.opt.privacy ? ' checked' : '') + '> <b>개인정보 최소화</b> — 주민번호·계좌번호·상세 주소(동·호수)는 넣지 않았습니다</label>' +
      '</div>');
    h.push('<textarea id="saRpOut" class="sa-outarea" rows="11" readonly aria-label="카톡 상담 답장 문구"></textarea>');
    h.push('<div class="toolbar" style="margin:8px 0 0">' +
      '<button type="button" class="btn btn-primary btn-sm" id="saRpCopy">📋 답장 복사</button>' +
      '<button type="button" class="btn btn-sm" id="saRpReset">↺ 다시 생성</button>' +
      '<span class="tiny dim" id="saRpGateHint"></span>' +
      '</div>');
    h.push('<p class="tiny dim" style="margin:6px 0 0"><b>정직 안내</b> — 외부 자동 발송·카카오톡 로그인 연동은 없습니다. 생성된 문구를 복사해 직접 보내는 방식입니다. 미응답 리드 깨우기는 <b>D+3 → D+7 → D+30 → D+90</b> 순서로 보내는 Ylopo·Structurely형 육성 시퀀스 예시입니다.</p>');
    h.push('</div>');
    host.innerHTML = h.join('');
    updateReplyOutput();
    updateReplyGateHint();
  }
  function copyReply() {
    if (!state.opt.consent || !state.opt.privacy) { toast('발송 전 체크: [수신 동의 확인]과 [개인정보 최소화]를 먼저 체크해 주세요'); return; }
    var ta = $('#saRpOut'); var text = ta ? ta.value : buildReplyText();
    copyText(text, '답장을 복사했습니다 — 카톡·문자에 붙여넣어 보내세요');
  }

  /* ============================================================
   * 3) 당근부동산·비즈프로필 스튜디오
   * ============================================================ */
  var BRIEF_TYPES = [
    { id: 'weekly', label: '이번 주 동네 전세·매매 체크' },
    { id: 'newlywed', label: '신혼부부·1인가구 체크리스트' },
    { id: 'moving', label: '이사·계약 주의사항' }
  ];
  function autoTip(l) {
    var tips = [], o = (l && l.options) || [];
    if (o.indexOf('주차') !== -1) tips.push('주차 가능 여부와 주차 대수는 현장에서 꼭 확인해 보세요.');
    if (o.indexOf('엘리베이터') !== -1) tips.push('엘리베이터 유무와 대기 시간을 확인해 보세요.');
    if (o.indexOf('학군') !== -1) tips.push('도보 통학 거리와 학교 배정은 교육청·학교에 확인하는 것이 정확합니다.');
    if (o.indexOf('조용함') !== -1) tips.push('낮과 밤의 소음 차이를 시간대를 바꿔 두 번 확인해 보세요.');
    if (o.indexOf('신축') !== -1) tips.push('신축은 입주 후 하자 보수 일정을 미리 확인해 두면 좋습니다.');
    if (o.indexOf('관리비 포함') !== -1) tips.push('관리비 포함 항목과 별도 부과 항목을 나눠 확인하세요.');
    if (!tips.length) tips.push('채광과 환기는 오전·오후 두 번 확인해 보시길 권합니다.');
    tips.push('이사 전 관리비·공과금 정산일과 전입신고 일정을 미리 챙겨 두세요.');
    return tips.join(' ');
  }
  function prefillDaangnFromListing(id) {
    var l = listingById(id);
    var f = blankDaangnFields();
    if (l) {
      f.listingId = l.id; f.fromSample = !!l.sample;
      f.addr = l.addr || l.region || ''; f.type = l.type || ''; f.deal = l.deal || '월세';
      f.deposit = numOrNull(l.deposit) != null ? String(l.deposit) : '';
      f.rent = numOrNull(l.rent) != null ? String(l.rent) : '';
      f.price = numOrNull(l.price) != null ? String(l.price) : '';
      f.area = numOrNull(l.area) != null ? String(l.area) : '';
      f.rooms = numOrNull(l.rooms) != null ? String(l.rooms) : '';
      f.baths = numOrNull(l.baths) != null ? String(l.baths) : '';
      f.floor = l.floor || ''; f.dir = l.dir || ''; f.approved = l.approved || ''; f.moveIn = l.moveIn || '';
      f.mgmt = numOrNull(l.mgmt) != null ? String(l.mgmt) : '';
      f.office = l.office || ''; f.regno = l.regno || '';
      f.tip = autoTip(l); f.desc = l.note || '';
    }
    state.daangn.f = f;
  }

  function daangnPriceLabel(f) {
    var d = f.deal;
    if (d === '월세') return '보증금 ' + (f.deposit !== '' ? moneyKo(f.deposit) : '(미입력)') + ' / 월세 ' + (f.rent !== '' ? moneyKo(f.rent) : '(미입력)');
    if (d === '전세') return '전세 ' + (f.deposit !== '' ? moneyKo(f.deposit) : '(미입력)');
    return '매매 ' + (f.price !== '' ? moneyKo(f.price) : '(미입력)');
  }

  function buildDaangnText() {
    var d = state.daangn;
    if (d.mode === 'listing') {
      var f = d.f;
      var L = [];
      if (f.fromSample) L.push('[예시 데이터] 아래 내용은 이해를 돕기 위한 가상 매물입니다. 실제 매물로 바꿔 게시하세요.');
      L.push('🏠 ' + (f.type || '매물') + ' ' + (f.deal || '') + ' — ' + (f.addr || '(소재지 미입력)'));
      L.push('');
      L.push('📍 소재지: ' + (f.addr || '(미입력)'));
      L.push('📐 면적: ' + (f.area !== '' ? f.area + '㎡ (약 ' + pyeong(f.area) + '평)' : '(미입력)'));
      L.push('💰 가격: ' + daangnPriceLabel(f));
      L.push('📝 거래형태: ' + (f.deal || '(미입력)'));
      L.push('🛏 방/욕실: ' + (f.rooms !== '' ? f.rooms + '개' : '(미입력)') + ' / ' + (f.baths !== '' ? f.baths + '개' : '(미입력)'));
      L.push('🏢 층수: ' + (f.floor || '(미입력)'));
      L.push('🧭 방향: ' + (f.dir || '(미입력)'));
      L.push('📅 사용승인일: ' + (f.approved || '(미입력)') + ' · 입주가능일: ' + (f.moveIn || '(미입력)'));
      L.push('💡 관리비: ' + (f.mgmt !== '' ? '월 ' + fmt(f.mgmt) + '만원' : '(미입력)'));
      L.push('🏢 개업공인중개사: ' + (f.office || '(미입력)') + ' (등록번호 ' + (f.regno || '(미입력)') + ')');
      L.push('');
      L.push('✨ 동네 실거주 팁');
      L.push(f.tip || autoTip(null));
      L.push('');
      L.push('📝 상세 설명');
      L.push(f.desc || '(상세 설명을 입력하세요)');
      L.push('');
      L.push('※ 문의는 당근 채팅으로 남겨 주세요. 매물 정보는 실제 확인 후 게시해 주세요.');
      return L.join('\n');
    }
    // briefing
    var b = d.b;
    var who = b.profile || '동네 공인중개사';
    var town = b.town || '(동네명 미입력)';
    var memo = b.memo || '(직접 확인한 시세 메모를 적어 주세요 — 확인되지 않은 수치는 적지 않습니다)';
    var M = [];
    if (b.type === 'weekly') {
      M.push('🏘 ' + town + ' 위클리 시세 브리핑 (' + b.period + ')');
      M.push('');
      M.push('안녕하세요, ' + who + '입니다.');
      M.push('이번 주 ' + town + ' 전세·매매 흐름을 짧게 정리해 드려요.');
      M.push('');
      M.push('① 이번 주 확인된 거래·호가 메모');
      M.push(memo);
      M.push('');
      M.push('② 전세·매매 구할 때 체크 포인트');
      M.push('· 등기부등본·건축물대장 확인은 계약 전 필수');
      M.push('· 잔금일·입주일·관리비 정산일을 한 번에 정리');
      M.push('· 전입신고와 확정일자는 잔금 당일에');
      M.push('');
      M.push('③ 궁금한 점은 댓글이나 당근 채팅으로 편하게 남겨 주세요. 다음 주에도 정확한 정보로 찾아뵙겠습니다.');
    } else if (b.type === 'newlywed') {
      M.push('💍 ' + town + ' 신혼부부·1인가구 체크리스트 (' + b.period + ')');
      M.push('');
      M.push(who + '입니다. 첫 집 구하실 때 꼭 챙겨야 할 것만 모았어요.');
      M.push('');
      M.push(memo);
      M.push('');
      M.push('□ 예산은 환산보증금(보증금 + 월세×100)으로 비교해 보세요');
      M.push('□ 전세는 전세보증금 반환보증 가입 가능 여부 확인');
      M.push('□ 관리비 포함 항목(수도·전기·인터넷) 확인');
      M.push('□ 주차 1대 가능 여부, 엘리베이터 유무');
      M.push('□ 출퇴근 시간과 마트·병원 거리');
      M.push('□ 계약 전 등기부등본·건축물대장 열람');
      M.push('');
      M.push('궁금한 점은 당근 채팅으로 편하게 남겨 주세요.');
    } else {
      M.push('📦 ' + town + ' 이사·계약 주의사항 (' + b.period + ')');
      M.push('');
      M.push(who + '입니다. 이사·계약 전에 확인하면 좋은 것들을 정리해 드려요.');
      M.push('');
      M.push(memo);
      M.push('');
      M.push('□ 계약서 특약(수리·원상복구·갱신)을 꼼꼼히 확인');
      M.push('□ 잔금일 입주일·관리비 정산일 정리');
      M.push('□ 전입신고·확정일자는 잔금 당일에');
      M.push('□ 이사 예약은 이사 2~4주 전에 미리 잡기');
      M.push('□ 공과금·인터넷 이전 설치 일정 확인');
      M.push('');
      M.push('궁금한 점은 당근 채팅으로 편하게 남겨 주세요.');
    }
    return M.join('\n');
  }

  function runDaangnLint(text) {
    var out = [];
    function add(level, code, msg) { out.push({ level: level, code: code, msg: msg }); }
    var t = String(text || '');
    if (/(?:\+?82[-\s]?)?0?1[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/.test(t) || /0\d{1,2}[-\s.]\d{3,4}[-\s.]\d{4}/.test(t)) {
      add('danger', 'phone', '전화번호로 보이는 숫자열이 있습니다 — 당근은 매물 글에 전화번호 표기를 제재합니다. 당근 채팅으로 문의를 받으세요.');
    }
    if (/(https?:\/\/|www\.)/i.test(t) || /\b[a-z0-9-]+\.(com|net|kr|co\.kr|ly|me|be)\b/i.test(t)) {
      add('danger', 'url', '외부 URL·타 플랫폼 링크가 있습니다 — 타 플랫폼 유도는 제재 대상입니다. 링크를 빼 주세요.');
    }
    if (/(오픈채팅|인스타그램|인스타|네이버\s*블로그|블로그\s*주소|카카오채널|카톡\s*아이디|텔레그램|아이디\s*검색)/.test(t)) {
      add('warn', 'channel', '외부 채널 유도로 보일 수 있는 문구가 있습니다 — 당근 채팅 안에서 해결하는 문구로 바꿔 주세요.');
    }
    var em = t.match(/급매|초급매|최저가|무조건|100%|확실|보장|유일|최고|대박|파격|떨이|한정/g);
    if (em) {
      var uniq = em.filter(function (v, i, a) { return a.indexOf(v) === i; });
      add('warn', 'exaggeration', '과장·허위 주의 문구: ' + uniq.join(', ') + ' — 실제와 다른 표현은 표시광고법·허위매물 제재 위험이 있습니다.');
    }
    if (/\d{1,4}\s*동\s*\d{1,4}\s*호/.test(t) || /(?:^|[^\d])\d{2,4}\s*호(?=\s|$|[,.])/.test(t)) {
      add('warn', 'privacy', '동·호수 등 상세 위치가 드러납니다 — 동·호수는 채팅에서 안내하고 글에는 빼는 것이 안전합니다.');
    }
    if (/(주민등록번호|주민번호|계좌번호)/.test(t)) {
      add('danger', 'sensitive', '주민번호·계좌번호 등 민감 개인정보 문구 — 절대 게시하지 마세요.');
    }
    if (state.daangn.mode === 'listing') {
      var f = state.daangn.f;
      var req = [['addr', '소재지'], ['area', '면적'], ['deal', '거래형태'], ['rooms', '방 수'], ['baths', '욕실 수'], ['floor', '층수'], ['dir', '방향'], ['mgmt', '관리비'], ['office', '개업공인중개사 상호'], ['regno', '등록번호']];
      var missing = [];
      req.forEach(function (r) { if (!String(f[r[0]] == null ? '' : f[r[0]]).trim()) missing.push(r[1]); });
      if (!String(f.approved || '').trim() && !String(f.moveIn || '').trim()) missing.push('사용승인일/입주가능일');
      var priceOk = f.deal === '월세' ? (String(f.deposit).trim() !== '' && String(f.rent).trim() !== '') : f.deal === '매매' ? String(f.price).trim() !== '' : String(f.deposit).trim() !== '';
      if (!priceOk) missing.push('가격');
      if (missing.length) add('warn', 'required', '중개대상물 표시·광고 필수 명시사항 누락: ' + missing.join(', '));
    }
    return out;
  }

  function daangnLintHtml(lint) {
    if (!lint.length) return '<div class="sa-okbox">✅ 제재·과장 신호가 발견되지 않았습니다 — 그래도 게시 전 비즈프로필·사업자 인증을 확인하세요.</div>';
    return lint.map(function (x) {
      return '<div class="sa-lint ' + x.level + '"><b>' + (x.level === 'danger' ? '⛔ 제재 위험' : '⚠️ 주의') + '</b> ' + esc(x.msg) + '</div>';
    }).join('');
  }
  function daangnLintChips(lint) {
    var d = lint.filter(function (x) { return x.level === 'danger'; }).length;
    var w = lint.filter(function (x) { return x.level === 'warn'; }).length;
    if (!d && !w) return '<span class="chip chip-teal">✅ 검수 통과</span>';
    return (d ? '<span class="chip chip-coral">⛔ 위험 ' + d + '</span> ' : '') + (w ? '<span class="chip chip-amber">⚠️ 주의 ' + w + '</span>' : '');
  }

  function updateDaangnOutputs() {
    var text = buildDaangnText();
    var ta = $('#saDgOut'); if (ta) ta.value = text;
    var lint = runDaangnLint(text);
    var ll = $('#saDgLint'); if (ll) ll.innerHTML = daangnLintHtml(lint);
    var lc = $('#saDgLintChips'); if (lc) lc.innerHTML = daangnLintChips(lint);
    var modeChip = $('#saDgModeChip'); if (modeChip) modeChip.textContent = state.daangn.mode === 'listing' ? '모드 A · 매물 글' : '모드 B · 동네 시세 브리핑';
  }

  function renderDaangn() {
    var host = $('#saPanel-daangn'); if (!host) return;
    var d = state.daangn;
    var h = [];
    h.push('<div class="card sa-mod">');
    h.push('<h3><span class="ad-h3n">1</span> 당근 글 생성 모드 <span class="chip chip-amber">당근부동산 · 비즈프로필</span></h3>');
    h.push('<p class="ad-sub">당근부동산 중개업소 등록은 <b>무료·무제한</b>이지만 비즈프로필·사업자 인증이 필수이고, 전화번호·타 플랫폼 링크·과장 문구·중복 사진은 제재 대상입니다. 아래에서 글을 만들면 <b>검수기가 실시간으로 경고</b>합니다.</p>');
    h.push('<div class="seg" role="group" aria-label="당근 글 모드">' +
      '<button type="button" class="sa-modebtn' + (d.mode === 'listing' ? ' is-on' : '') + '" data-sa-dgmode="listing" aria-pressed="' + (d.mode === 'listing' ? 'true' : 'false') + '">모드 A · 매물 글 생성기</button>' +
      '<button type="button" class="sa-modebtn' + (d.mode === 'briefing' ? ' is-on' : '') + '" data-sa-dgmode="briefing" aria-pressed="' + (d.mode === 'briefing' ? 'true' : 'false') + '">모드 B · 동네 시세 브리핑</button>' +
      '</div>');
    h.push('</div>');

    h.push('<div class="card sa-mod" style="margin-top:14px">');
    if (d.mode === 'listing') {
      var f = d.f;
      h.push('<h3><span class="ad-h3n">2</span> 중개대상물 표시·광고 필수 명시사항 <span class="chip chip-sky">슬롯 자동 반영</span></h3>');
      h.push('<div class="field" style="margin-bottom:10px"><label for="saDgListing">내 매물함에서 불러오기</label><select id="saDgListing"><option value="">직접 입력</option>' + state.listings.map(function (l) {
        return '<option value="' + esc(l.id) + '"' + (f.listingId === l.id ? ' selected' : '') + '>' + esc(l.title) + (l.sample ? ' [예시]' : '') + '</option>';
      }).join('') + '</select></div>');
      h.push('<div class="form-grid col-3">');
      h.push('<div class="field span-2"><label for="saDgAddr">소재지 <span class="req">*</span></label><input type="text" id="saDgAddr" data-sa-dgf="addr" maxlength="80" placeholder="동 단위까지 (동·호수는 채팅에서 안내)" value="' + esc(f.addr) + '"></div>');
      h.push('<div class="field"><label for="saDgType">주거유형</label><select id="saDgType" data-sa-dgf="type">' + ['', '아파트', '오피스텔', '빌라', '원룸', '투룸', '주택', '상가·사무실'].map(function (t) { return '<option value="' + t + '"' + (f.type === t ? ' selected' : '') + '>' + (t || '선택') + '</option>'; }).join('') + '</select></div>');
      h.push('<div class="field"><label for="saDgDeal">거래형태 <span class="req">*</span></label><select id="saDgDeal" data-sa-dgf="deal">' + DEALS.map(function (x) { return '<option value="' + x + '"' + (f.deal === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>');
      h.push('<div class="field"><label for="saDgDeposit">보증금(만원)</label><input type="number" id="saDgDeposit" data-sa-dgf="deposit" inputmode="numeric" placeholder="예: 500" value="' + esc(f.deposit) + '"></div>');
      h.push('<div class="field"><label for="saDgRent">월세(만원)</label><input type="number" id="saDgRent" data-sa-dgf="rent" inputmode="numeric" placeholder="예: 45" value="' + esc(f.rent) + '"></div>');
      h.push('<div class="field"><label for="saDgPrice">매매가(만원)</label><input type="number" id="saDgPrice" data-sa-dgf="price" inputmode="numeric" placeholder="예: 23500" value="' + esc(f.price) + '"></div>');
      h.push('<div class="field"><label for="saDgArea">면적(㎡) <span class="req">*</span></label><input type="number" id="saDgArea" data-sa-dgf="area" step="0.1" placeholder="예: 24.3" value="' + esc(f.area) + '"></div>');
      h.push('<div class="field"><label for="saDgRooms">방 수</label><input type="number" id="saDgRooms" data-sa-dgf="rooms" inputmode="numeric" placeholder="1" value="' + esc(f.rooms) + '"></div>');
      h.push('<div class="field"><label for="saDgBaths">욕실 수</label><input type="number" id="saDgBaths" data-sa-dgf="baths" inputmode="numeric" placeholder="1" value="' + esc(f.baths) + '"></div>');
      h.push('<div class="field"><label for="saDgFloor">층수</label><input type="text" id="saDgFloor" data-sa-dgf="floor" maxlength="30" placeholder="예: 3층 / 5층" value="' + esc(f.floor) + '"></div>');
      h.push('<div class="field"><label for="saDgDir">방향</label><input type="text" id="saDgDir" data-sa-dgf="dir" maxlength="20" placeholder="예: 남향" value="' + esc(f.dir) + '"></div>');
      h.push('<div class="field"><label for="saDgApproved">사용승인일</label><input type="text" id="saDgApproved" data-sa-dgf="approved" maxlength="20" placeholder="YYYY-MM-DD" value="' + esc(f.approved) + '"></div>');
      h.push('<div class="field"><label for="saDgMoveIn">입주가능일</label><input type="text" id="saDgMoveIn" data-sa-dgf="moveIn" maxlength="30" placeholder="예: 즉시 입주 가능" value="' + esc(f.moveIn) + '"></div>');
      h.push('<div class="field"><label for="saDgMgmt">관리비(만원)</label><input type="number" id="saDgMgmt" data-sa-dgf="mgmt" inputmode="numeric" placeholder="예: 5" value="' + esc(f.mgmt) + '"></div>');
      h.push('<div class="field"><label for="saDgOffice">개업공인중개사 상호 <span class="req">*</span></label><input type="text" id="saDgOffice" data-sa-dgf="office" maxlength="40" placeholder="예: ○○공인중개사사무소" value="' + esc(f.office) + '"></div>');
      h.push('<div class="field"><label for="saDgRegno">등록번호 <span class="req">*</span></label><input type="text" id="saDgRegno" data-sa-dgf="regno" maxlength="30" placeholder="예: 12345-2026-00001" value="' + esc(f.regno) + '"></div>');
      h.push('<div class="field span-full"><label for="saDgTip">✨ 동네 실거주 팁 (비우면 옵션 기준 자동 작성)</label><textarea id="saDgTip" data-sa-dgf="tip" rows="2" maxlength="300" placeholder="예: 주차 가능 여부와 주차 대수는 현장에서 꼭 확인해 보세요.">' + esc(f.tip) + '</textarea></div>');
      h.push('<div class="field span-full"><label for="saDgDesc">상세 설명 (여기에 쓴 문구도 검수기가 실시간 검사합니다)</label><textarea id="saDgDesc" data-sa-dgf="desc" rows="3" maxlength="600" placeholder="예: 채광 좋은 남향 원룸, 즉시 입주 가능합니다.">' + esc(f.desc) + '</textarea></div>');
      h.push('</div>');
    } else {
      var b = d.b;
      h.push('<h3><span class="ad-h3n">2</span> 비즈프로필 동네 시세 브리핑 <span class="chip chip-sky">매물 홍수 없이 신뢰 쌓기</span></h3>');
      h.push('<p class="ad-sub">시세·거래 수치는 <b>직접 확인한 내용만</b> 메모에 적어 주세요(허구 수치·허위 실적 금지). 템플릿은 정보성 콘텐츠 구조만 제공합니다.</p>');
      h.push('<div class="form-grid col-2">');
      h.push('<div class="field"><label for="saBgType">브리핑 템플릿</label><select id="saBgType" data-sa-dgb="type">' + BRIEF_TYPES.map(function (t) { return '<option value="' + t.id + '"' + (b.type === t.id ? ' selected' : '') + '>' + t.label + '</option>'; }).join('') + '</select></div>');
      h.push('<div class="field"><label for="saBgTown">동네명</label><input type="text" id="saBgTown" data-sa-dgb="town" maxlength="40" placeholder="예: 포항 북구 흥해읍" value="' + esc(b.town) + '"></div>');
      h.push('<div class="field"><label for="saBgPeriod">기간 표기</label><input type="text" id="saBgPeriod" data-sa-dgb="period" maxlength="20" placeholder="예: 이번 주" value="' + esc(b.period) + '"></div>');
      h.push('<div class="field"><label for="saBgProfile">비즈프로필 소개</label><input type="text" id="saBgProfile" data-sa-dgb="profile" maxlength="40" placeholder="예: 흥해 ○○공인중개사" value="' + esc(b.profile) + '"></div>');
      h.push('<div class="field span-full"><label for="saBgMemo">시세·상황 메모 (직접 확인한 것만)</label><textarea id="saBgMemo" data-sa-dgb="memo" rows="3" maxlength="500" placeholder="예: 이번 주 흥해읍 원룸 전세 문의가 늘었고, 신축 원룸 호가가 지난달보다 조금 올랐습니다.">' + esc(b.memo) + '</textarea></div>');
      h.push('</div>');
    }
    h.push('</div>');

    h.push('<div class="card sa-mod" style="margin-top:14px"><h3><span class="ad-h3n">3</span> 생성된 글 <span class="chip chip-sky" id="saDgModeChip"></span></h3>');
    h.push('<textarea id="saDgOut" class="sa-outarea" rows="16" readonly aria-label="당근 글"></textarea>');
    h.push('<div class="toolbar" style="margin:8px 0 0">' +
      '<button type="button" class="btn btn-primary btn-sm" id="saDgCopy">📋 글 복사</button>' +
      '<button type="button" class="btn btn-sm" id="saDgDl">⬇ TXT 저장</button>' +
      '<span class="tiny dim">당근 자동 로그인·자동 게시는 없습니다 — 검수 후 복사해 직접 붙여넣습니다.</span>' +
      '</div></div>');

    h.push('<div class="card sa-mod" style="margin-top:14px"><h3><span class="ad-h3n">4</span> 당근 거절·제재·표시광고법 자동 검수기 <span id="saDgLintChips"></span></h3>');
    h.push('<p class="ad-sub">작성한 글에서 전화번호·외부 링크·과장 문구·개인정보 노출·필수 명시사항 누락을 실시간으로 탐지합니다.</p>');
    h.push('<div id="saDgLint" class="sa-lintbox"></div></div>');

    h.push('<div class="card sa-mod" style="margin-top:14px"><h3><span class="ad-h3n">5</span> 이미지 팁 · 비즈프로필 사전 체크리스트</h3>');
    h.push('<ul class="sa-tips">' +
      '<li><b>텍스트 30%+ 이미지 구성</b> — 본문 글과 직접 촬영한 사진을 함께 올리세요. 텍스트만 또는 이미지 위주 단독은 감점됩니다.</li>' +
      '<li><b>동일·중복 사진 금지</b> — 같은 사진을 여러 번 쓰거나 다른 매물과 똑같은 사진을 올리면 중복 매물로 제재될 수 있습니다.</li>' +
      '<li><b>중복 매물 금지</b> — 이미 올린 매물을 다시 올리지 말고, 가격·조건이 바뀌면 기존 글을 수정하세요.</li>' +
      '<li><b>연락처·외부 링크 금지</b> — 전화번호·타 플랫폼 링크·개인정보는 글에 쓰지 말고 당근 채팅으로 안내하세요.</li>' +
      '</ul>');
    var ck = d.checks || {};
    h.push('<div class="bx-checks">' +
      '<label class="bx-chk"><input type="checkbox" data-sa-dgcheck="bizProfile"' + (ck.bizProfile ? ' checked' : '') + '> 비즈프로필 등록 완료</label>' +
      '<label class="bx-chk"><input type="checkbox" data-sa-dgcheck="bizCert"' + (ck.bizCert ? ' checked' : '') + '> 사업자 인증 완료</label>' +
      '<label class="bx-chk"><input type="checkbox" data-sa-dgcheck="brokerReg"' + (ck.brokerReg ? ' checked' : '') + '> 당근부동산 중개업소 등록(무료·무제한) 완료</label>' +
      '<label class="bx-chk"><input type="checkbox" data-sa-dgcheck="noDup"' + (ck.noDup ? ' checked' : '') + '> 동일·중복 사진/매물 아님 확인</label>' +
      '</div>');
    h.push('<p class="tiny dim" style="margin:8px 0 0">참고: 2026년 1~11월 당근부동산에 중개업소 2만 2,000곳+가 등록(5곳 중 1곳 이상)되고 매물이 +160% 늘었으며, 11월 문의 기준 중개매물이 개인 직거래를 처음 추월했습니다(매일경제 2026-12-07). 동네 시세 브리핑을 함께 올리면 신뢰를 쌓기 좋습니다.</p>');
    h.push('</div>');

    host.innerHTML = h.join('');
    updateDaangnOutputs();
  }

  /* ============================================================
   * 4) 리드 영업 파이프라인 CRM
   * ============================================================ */
  function ddayBadge(nextDate) {
    var n = diffDays(nextDate);
    if (n === null) return '<span class="dday"><span>—</span><small>미정</small></span>';
    var cls = n < 0 ? 'd-over' : n === 0 ? 'd-today' : n <= 3 ? 'd-soon' : '';
    var main = n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + (-n);
    var sub = n < 0 ? '지남' : n === 0 ? '오늘' : n <= 3 ? '임박' : '예정';
    return '<span class="dday ' + cls + '"><span>' + main + '</span><small>' + sub + '</small></span>';
  }
  function leadHandoffText(lead) {
    var n = diffDays(lead.nextDate);
    var dtxt = lead.nextDate ? (lead.nextDate + (n === null ? '' : ' (' + (n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + (-n)) + ')')) : '-';
    var L = [];
    L.push('📄 [인계 요약카드] ' + lead.name);
    L.push('· 유입 채널: ' + lead.channel);
    L.push('· 현재 단계: ' + lead.stage);
    L.push('· 희망 조건: ' + (lead.cond || '-'));
    L.push('· 예산: ' + (lead.budget || '-'));
    L.push('· 다음 연락: ' + dtxt);
    L.push('· 상담 메모: ' + (lead.memo || '-'));
    L.push('· 다음 액션: ' + (STAGE_ADVICE[lead.stage] || '상황을 확인하고 다음 연락을 잡으세요.'));
    L.push('· 주의: 주민번호·계좌번호 등 민감정보는 적지 않았습니다. 이 기록은 이 기기 localStorage에만 저장됩니다.');
    return L.join('\n');
  }
  function filteredLeads() {
    var q = String(state.crm.q || '').trim().toLowerCase();
    var st = state.crm.stage || '';
    return state.leads.filter(function (l) {
      if (st && l.stage !== st) return false;
      if (!q) return true;
      return [l.name, l.cond, l.budget, l.memo, l.channel, l.stage].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }
  function leadCardHtml(l) {
    var h = [];
    h.push('<div class="sa-lead' + (l.sample ? ' is-sample' : '') + '" data-sa-lead="' + esc(l.id) + '">');
    h.push('<div class="sa-lead-top"><span class="chip chip-sky">' + esc(l.channel) + '</span><b class="sa-lead-name">' + esc(l.name) + '</b>' +
      (l.sample ? '<span class="chip chip-amber sa-mini">[예시]</span>' : '') +
      '<span class="sa-stage chip">' + esc(l.stage) + '</span>' +
      '<span class="sa-lead-dday">' + ddayBadge(l.nextDate) + '</span></div>');
    h.push('<div class="sa-lead-body"><div><b>희망조건</b> ' + esc(l.cond || '-') + '</div><div><b>예산</b> ' + esc(l.budget || '-') + '</div>' + (l.memo ? '<div><b>메모</b> ' + esc(l.memo) + '</div>' : '') + '</div>');
    h.push('<div class="sa-listing-actions">' +
      '<button type="button" class="btn btn-sm btn-teal" data-sa-leadhand="' + esc(l.id) + '">📄 인계 요약카드 복사</button>' +
      (STAGES.indexOf(l.stage) < STAGES.length - 1 ? '<button type="button" class="btn btn-sm" data-sa-leadadv="' + esc(l.id) + '">▶ 다음 단계 (' + esc(STAGES[STAGES.indexOf(l.stage) + 1]) + ')</button>' : '') +
      '<button type="button" class="btn btn-sm" data-sa-leadedit="' + esc(l.id) + '">✏️ 수정</button>' +
      '<button type="button" class="btn btn-sm btn-danger" data-sa-leaddel="' + esc(l.id) + '">🗑 삭제</button>' +
      '</div>');
    h.push('</div>');
    return h.join('');
  }
  function renderCrmList() {
    var host = $('#saLeadList'); if (!host) return;
    var arr = filteredLeads();
    host.innerHTML = arr.length ? arr.map(leadCardHtml).join('') : '<div class="empty">조건에 맞는 리드가 없습니다. 검색어·단계 필터를 바꾸거나 새 리드를 추가하세요.</div>';
    var cnt = $('#saCrmCount'); if (cnt) cnt.textContent = arr.length + ' / ' + state.leads.length + '건';
  }
  function renderCrm() {
    var host = $('#saPanel-crm'); if (!host) return;
    var f = leadForm;
    var h = [];
    h.push('<div class="card sa-mod">');
    h.push('<h3><span class="ad-h3n">1</span> 리드 등록 · 수정 <span class="chip chip-teal">카톡·당근 유입 CRM</span></h3>');
    h.push('<p class="ad-sub">유입 채널부터 다음 연락일(D-Day)까지 한 곳에 정리합니다. 매칭 결과의 <b>[📋 리드로 추가]</b>로도 1클릭 등록됩니다.</p>');
    h.push('<div class="form-grid col-3">');
    h.push('<div class="field"><label for="saLdChannel">유입 채널</label><select id="saLdChannel" data-sa-ldf="channel">' + CHANNELS.map(function (c) { return '<option value="' + c + '"' + (f.channel === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>');
    h.push('<div class="field"><label for="saLdName">고객명(별명) <span class="req">*</span></label><input type="text" id="saLdName" data-sa-ldf="name" maxlength="40" placeholder="예: 흥해 원룸 신혼" value="' + esc(f.name) + '"></div>');
    h.push('<div class="field"><label for="saLdStage">단계</label><select id="saLdStage" data-sa-ldf="stage">' + STAGES.map(function (s) { return '<option value="' + s + '"' + (f.stage === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>');
    h.push('<div class="field span-2"><label for="saLdCond">희망조건 요약</label><input type="text" id="saLdCond" data-sa-ldf="cond" maxlength="120" placeholder="예: 포항 흥해읍 원룸 월세, 보증금 500·월 45" value="' + esc(f.cond) + '"></div>');
    h.push('<div class="field"><label for="saLdBudget">예산</label><input type="text" id="saLdBudget" data-sa-ldf="budget" maxlength="60" placeholder="예: 보증금 500 / 월 45" value="' + esc(f.budget) + '"></div>');
    h.push('<div class="field"><label for="saLdNext">다음 연락 예정일</label><input type="date" id="saLdNext" data-sa-ldf="nextDate" value="' + esc(f.nextDate) + '"></div>');
    h.push('<div class="field span-full"><label for="saLdMemo">메모</label><textarea id="saLdMemo" data-sa-ldf="memo" rows="2" maxlength="300" placeholder="예: 첫 문의 — 입주 시기·주차 여부 확인 필요">' + esc(f.memo) + '</textarea></div>');
    h.push('</div>');
    h.push('<div class="toolbar" style="margin:10px 0 0">' +
      '<button type="button" class="btn btn-primary btn-sm" id="saLdSave">💾 리드 저장</button>' +
      '<button type="button" class="btn btn-sm" id="saLdReset">초기화</button>' +
      (f.id ? '<span class="chip chip-violet">수정 중</span>' : '') +
      '<span class="tiny dim">주민번호·계좌번호 등 민감정보는 적지 마세요. 고객명은 별칭 권장.</span></div>');
    h.push('</div>');

    h.push('<div class="card sa-mod" style="margin-top:14px"><h3><span class="ad-h3n">2</span> 리드 파이프라인 <span class="chip" id="saCrmCount"></span> ' + sampleBadge(state.leads) + '</h3>');
    h.push('<div class="toolbar">' +
      '<input type="text" id="saCrmSearch" placeholder="🔍 이름·조건·메모 검색" value="' + esc(state.crm.q) + '" aria-label="리드 검색">' +
      '<select id="saCrmStageFilter" aria-label="단계 필터"><option value="">단계 전체</option>' + STAGES.map(function (s) { return '<option value="' + s + '"' + (state.crm.stage === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn btn-sm" id="saCrmExportJson">⬇ JSON 내보내기</button>' +
      '<button type="button" class="btn btn-sm" id="saCrmExportCsv">⬇ CSV 내보내기</button>' +
      '<button type="button" class="btn btn-sm" id="saCrmImportBtn">⬆ 불러오기(JSON)</button>' +
      '<input type="file" id="saCrmImport" accept=".json,application/json" class="sr" tabindex="-1" aria-hidden="true">' +
      '</div>');
    h.push('<div class="sa-handoff" id="saHandoffBox"><div class="tiny dim">리드 카드의 [📄 인계 요약카드 복사]를 누르면 소장님·소속중개사에게 넘길 요약이 여기에 표시되고 1초 만에 복사됩니다.</div>' +
      (state.handoffId && leadById(state.handoffId) ? '<pre class="sa-out sa-pre" id="saHandoffPreview">' + esc(leadHandoffText(leadById(state.handoffId))) + '</pre>' : '') + '</div>');
    h.push('<div class="sa-grid" id="saLeadList" style="margin-top:10px"></div>');
    h.push('</div>');
    host.innerHTML = h.join('');
    renderCrmList();
  }

  function saveLeadForm() {
    var name = String(leadForm.name || '').trim();
    if (!name) { toast('고객명(별명)을 입력해 주세요'); return; }
    var l = leadForm.id ? leadById(leadForm.id) : null;
    if (l) {
      l.channel = leadForm.channel; l.name = name; l.cond = leadForm.cond; l.budget = leadForm.budget;
      l.stage = leadForm.stage; l.nextDate = leadForm.nextDate; l.memo = leadForm.memo;
      toast('리드를 수정했습니다');
    } else {
      state.leads.unshift({ id: uid('ld'), channel: leadForm.channel, name: name, cond: leadForm.cond, budget: leadForm.budget, stage: leadForm.stage, nextDate: leadForm.nextDate, memo: leadForm.memo, sample: false, createdAt: nowStamp() });
      toast('리드를 추가했습니다');
    }
    leadForm = blankLead();
    save(); renderCrm();
  }
  function addLeadFromListing(id) {
    var l = listingById(id); if (!l) return;
    var p = parseQuery(state.query);
    var nm = (p.regions[0] || '지역미정') + ' ' + (p.deal || (p.dealAnyLease ? '임대' : '문의')) + ' 리드';
    var lead = {
      id: uid('ld'), channel: '카톡 오픈채팅', name: nm,
      cond: state.query.trim() || (l.region + ' ' + l.deal + ' ' + l.type),
      budget: p.budgetMax != null ? moneyKo(p.budgetMax) : p.depositMax != null || p.rentMax != null ? ('보증금 ' + (p.depositMax != null ? moneyKo(p.depositMax) : '-') + ' / 월 ' + (p.rentMax != null ? moneyKo(p.rentMax) : '-')) : priceText(l),
      stage: '신규문의', nextDate: addDaysStr(todayStr(), 1), memo: '매칭기에서 1클릭 추가 · 추천 매물: ' + l.title, sample: false, createdAt: nowStamp()
    };
    state.leads.unshift(lead);
    state.handoffId = lead.id;
    save();
    toast('리드로 추가했습니다 — [📋 리드 파이프라인]에서 확인하세요');
  }

  /* ============================================================
   * 5) MCP 구조화 매물카드·공유 팩
   * ============================================================ */
  function listingToMcp(l) {
    return {
      schema: 'broker-desk-1st.listing.v1',
      mcp: { server: 'broker-desk-1st', tool: 'real_estate_listing_card', version: '1.4' },
      generatedAt: new Date().toISOString(),
      source: '중개데스크 1번지 v1.4 — 로컬 생성 (서버 전송 없음)',
      disclaimer: l.sample ? '[예시 데이터] 가상 매물입니다. 실제 매물 정보로 교체해 사용하세요.' : '게시 전 실제 매물 정보와 일치하는지 확인하세요.',
      listing: {
        id: l.id,
        title: l.title,
        isSampleData: !!l.sample,
        transactionType: l.deal,
        propertyType: l.type,
        location: { region: l.region || '', address: l.addr || '' },
        price: { currency: 'KRW', depositManwon: Number(l.deposit) || 0, monthlyRentManwon: Number(l.rent) || 0, salePriceManwon: Number(l.price) || 0, display: priceText(l) },
        area: { squareMeters: Number(l.area) || 0, pyeong: pyeong(l.area) },
        building: { floor: l.floor || '', direction: l.dir || '', rooms: Number(l.rooms) || 0, bathrooms: Number(l.baths) || 0, approvedDate: l.approved || '', moveIn: l.moveIn || '' },
        maintenance: { monthlyManwon: Number(l.mgmt) || 0, includes: (l.options || []).filter(function (o) { return o === '관리비 포함'; }) },
        amenities: (l.options || []).slice(),
        broker: { officeName: l.office || '(사무소 상호 입력)', registrationNo: l.regno || '(등록번호 입력)' },
        note: l.note || ''
      }
    };
  }
  function buildMcpJson(mcpId) {
    if (mcpId === '__all__') {
      return {
        schema: 'broker-desk-1st.listing_collection.v1',
        mcp: { server: 'broker-desk-1st', tool: 'real_estate_listing_collection', version: '1.4' },
        generatedAt: new Date().toISOString(),
        source: '중개데스크 1번지 v1.4 — 로컬 생성 (서버 전송 없음)',
        count: state.listings.length,
        disclaimer: '예시 데이터가 포함될 수 있습니다(isSampleData 확인). 실제 매물 정보로 교체해 사용하세요.',
        listings: state.listings.map(function (l) { return listingToMcp(l).listing; })
      };
    }
    var l = listingById(mcpId) || state.listings[0];
    return l ? listingToMcp(l) : null;
  }
  function listingMd(l) {
    var M = [];
    M.push('# 🏠 ' + l.title);
    if (l.sample) M.push('> **[예시 데이터]** 가상 매물입니다. 실제 매물 정보로 교체해 사용하세요.');
    M.push('');
    M.push('| 항목 | 내용 |');
    M.push('|---|---|');
    M.push('| 거래유형 | ' + l.deal + ' |');
    M.push('| 주거유형 | ' + l.type + ' |');
    M.push('| 소재지 | ' + (l.region || '-') + (l.addr ? ' · ' + l.addr : '') + ' |');
    M.push('| 가격 | ' + priceText(l) + ' |');
    M.push('| 면적 | ' + l.area + '㎡ (약 ' + pyeong(l.area) + '평) |');
    M.push('| 방/욕실 | ' + (Number(l.rooms) ? l.rooms + '개' : '—') + ' / ' + (Number(l.baths) ? l.baths + '개' : '—') + ' |');
    M.push('| 층수·방향 | ' + (l.floor || '-') + ' · ' + (l.dir || '-') + ' |');
    M.push('| 사용승인일 / 입주가능일 | ' + (l.approved || '-') + ' / ' + (l.moveIn || '-') + ' |');
    M.push('| 관리비 | ' + (Number(l.mgmt) ? '월 ' + fmt(l.mgmt) + '만원' : '-') + ' |');
    M.push('| 옵션 | ' + ((l.options || []).join(', ') || '-') + ' |');
    M.push('| 개업공인중개사 | ' + (l.office || '(사무소 상호 입력)') + ' (등록번호 ' + (l.regno || '(등록번호 입력)') + ') |');
    M.push('| 비고 | ' + (l.note || '-') + ' |');
    M.push('');
    M.push('> 이 카드는 중개데스크 1번지 v1.4가 로컬에서 만든 MCP-style 매물 카드입니다. AI 비서(ChatGPT·Claude·카카오툴즈 등)에게 붙여넣어 요약·비교·상담에 활용하세요.');
    return M.join('\n');
  }
  function buildMcpMd(mcpId) {
    if (mcpId === '__all__') {
      return state.listings.map(listingMd).join('\n\n---\n\n');
    }
    var l = listingById(mcpId) || state.listings[0];
    return l ? listingMd(l) : '';
  }
  function renderMcp() {
    var host = $('#saPanel-mcp'); if (!host) return;
    var sel = state.mcpId;
    if (sel !== '__all__' && !listingById(sel)) sel = state.mcpId = (state.listings[0] && state.listings[0].id) || '__all__';
    var json = JSON.stringify(buildMcpJson(sel), null, 2);
    var md = buildMcpMd(sel);
    var h = [];
    h.push('<div class="card sa-mod">');
    h.push('<h3><span class="ad-h3n">1</span> MCP 구조화 매물카드·공유 팩 <span class="chip chip-violet">ChatGPT · Claude · 카카오툴즈용</span></h3>');
    h.push('<p class="ad-sub">내 매물함의 매물을 AI 비서 대화창에 그대로 붙여넣어 <b>요약·비교·상담 문구 생성</b>에 쓸 수 있는 표준 JSON(MCP-style 스키마)과 마크다운 카드로 즉시 만듭니다.</p>');
    h.push('<div class="toolbar"><label for="saMcpSel" class="tiny dim"><b>매물 선택</b></label><select id="saMcpSel">' +
      state.listings.map(function (l) { return '<option value="' + esc(l.id) + '"' + (sel === l.id ? ' selected' : '') + '>' + esc(l.title) + (l.sample ? ' [예시]' : '') + '</option>'; }).join('') +
      '<option value="__all__"' + (sel === '__all__' ? ' selected' : '') + '>전체 매물함 (' + state.listings.length + '건) — JSON 배열</option></select>' +
      '<button type="button" class="btn btn-sm btn-primary" id="saMcpCopyJson">📋 JSON 복사</button>' +
      '<button type="button" class="btn btn-sm btn-teal" id="saMcpCopyMd">📋 마크다운 복사</button>' +
      '<button type="button" class="btn btn-sm" id="saMcpDlJson">⬇ JSON 다운로드</button>' +
      '<button type="button" class="btn btn-sm" id="saMcpDlMd">⬇ MD 다운로드</button>' +
      '</div>');
    h.push('<h4 class="sa-h4">표준 JSON (MCP-style)</h4><pre id="saMcpJson" class="sa-out sa-pre">' + esc(json) + '</pre>');
    h.push('<h4 class="sa-h4" style="margin-top:14px">마크다운 매물카드</h4><pre id="saMcpMd" class="sa-out sa-pre">' + esc(md) + '</pre>');
    h.push('<p class="tiny dim" style="margin:8px 0 0">※ 실제 MCP 서버·툴 호출이나 외부 API 전송은 하지 않습니다 — 복사해 AI 대화창에 붙여넣는 텍스트입니다. 예시 매물은 <code>isSampleData: true</code>로 표시됩니다.</p>');
    h.push('</div>');
    host.innerHTML = h.join('');
  }

  /* ============================================================
   * 6) 국내·전 세계 TOP 3 비교 보드
   * ============================================================ */
  var BENCH_DOMESTIC = [
    { rank: 'K1', name: '직방·호갱노노 ‘AI중개사’', region: '국내 TOP 1', focus: '자연어 5대 조건 검색(지역·가격·면적·건물유형·거래유형), 전 주거유형(아파트·원투룸·오피스텔·빌라), 관리비·주차·엘리베이터·생활형 표현, ‘결과 없음’ 대신 근접 대안 제시, 영·일·중 다국어, ChatGPT for 카카오(MCP·카카오툴즈) 연동', took: '자연어 조건 파싱 · ‘결과 없음’ 대신 3단계 근접 대안 · 한국어/English/日本語/中文 응답 · MCP-style 매물카드', limit: '직방 실시간 매물 DB·국토부 실시간 API 연동 없음 — 내 매물함(localStorage) 기준으로만 매칭합니다.' },
    { rank: 'K2', name: '당근부동산 (비즈프로필 연동)', region: '국내 TOP 2', focus: '2026년 1~11월 중개업소 2만 2,000곳+ 등록(5곳 중 1곳 이상), 매물 +160% 급증, 11월 문의 기준 중개매물이 개인 직거래 첫 추월. 등록 무료·무제한. 비즈프로필·사업자인증 필수, 전화번호·타 플랫폼 링크·개인정보·텍스트 30%+ 이미지·동일/중복 사진·허위매물 제재.', took: '당근 매물 글 생성기(필수 명시사항 슬롯) · 비즈프로필 동네 시세 브리핑 · 제재·표시광고법 자동 검수기 · 이미지 팁·사전 체크리스트', limit: '당근 자동 로그인·자동 게시 없음 — 검수 후 복사해 직접 붙여넣습니다.' },
    { rank: 'K3', name: '카카오톡 (ChatGPT for 카카오 · 오픈채팅 상담)', region: '국내 TOP 3', focus: '국내 MAU 약 5,000만 접점. 대화형 조건 정리 → 상담 → 방문 예약 → 재알림에 강점', took: '카톡 상담·팔로업 응답기 7종(5초 첫 인사·조건 재질문·3건 비교표·근접 대안·임장 확정·방문 후 피드백·D+3/7/30/90 육성)', limit: '카톡 자동 전송·로그인 연동 없음 — 복사 후 직접 붙여넣습니다.' }
  ];
  var BENCH_GLOBAL = [
    { rank: 'G1', name: 'Ylopo', region: '글로벌 TOP 1', focus: 'AI Text/Voice rAIya + AI Squared — 광고·CRM 오버레이, 90일 자동 팔로업, 따뜻한 리드 즉시 인계', price: '가격 비공개 · 광고비 별도 · 사전 동의 필수', took: 'D+3 / D+7 / D+30 / D+90 미응답 리드 육성 시퀀스 + 리드 파이프라인 CRM', limit: '광고·문자 자동 발송 없음 — 사람이 복사해 보냅니다.' },
    { rank: 'G2', name: 'Structurely', region: '글로벌 TOP 2', focus: '문자·음성·이메일 24시간 응대, 12개월 멀티턴 리드 육성(Nurture), 예산·일정·자금 검증 후 전체 대화 이력 인계. (CapStone Holdings 2026-01 인수)', price: '월 $299~499 + 초기 세팅비 $2,000~2,500', took: '소장님/소속중개사 인계 요약카드 1초 복사 + 6단계 리드 파이프라인', limit: '24시간 자동 응대·통화 없음 — 사람이 복사해 보냅니다.' },
    { rank: 'G3', name: 'Lofty AI Sales Agent', region: '글로벌 TOP 3', focus: '5초 이내 초고속 문자·채팅·전화 응대 + CRM 파이프라인 통합', price: '별도 문의', took: '5초 첫 인사 원클릭 답장 + 단계별 리드 파이프라인', limit: '실시간 자동 응대 없음.' }
  ];
  var OUR_STRENGTHS = [
    '100% 무료 0원 — 회원가입·결제 없음',
    '당근 거절·제재·표시광고법 자동 검수기',
    '근접 대안 3단계 (예산 ±15% → 면적 ±20% → 인근 지역/유사 유형)',
    '한국어 · English · 日本語 · 中文 4개 언어 응답',
    '카톡(상담·팔로업) + 당근(매물 글·브리핑) 동시 지원',
    '로컬 보안 — 내 기기 localStorage에만 저장'
  ];
  function renderBench() {
    var host = $('#saPanel-bench'); if (!host) return;
    var h = [];
    h.push('<div class="card sa-mod sa-hero"><h3>🏆 국내·전 세계 TOP 3 비교 보드 <span class="chip chip-teal">2026-12 기준 · 앱 안에 탑재</span></h3>');
    h.push('<p class="ad-sub">카톡·당근 영업 도구를 만들기 전에 조사한 국내외 최상위 서비스입니다. 무엇을 가져왔고, 무엇이 안 되는지(정직 고지)를 함께 적었습니다.</p>');
    h.push('<div class="ad-tablewrap"><table class="ad-tbl"><thead><tr><th>#</th><th>서비스</th><th>핵심 기능 · 근거</th><th>이 도구가 가져온 것</th><th>한계 · 정직 고지</th></tr></thead><tbody>');
    BENCH_DOMESTIC.forEach(function (b) {
      h.push('<tr><td><span class="ad-rank">' + esc(b.rank) + '</span></td><td><b>' + esc(b.name) + '</b><br><span class="tiny dim">' + esc(b.region) + '</span></td><td>' + esc(b.focus) + '</td><td>' + esc(b.took) + '</td><td>' + esc(b.limit) + '</td></tr>');
    });
    h.push('</tbody></table></div></div>');

    h.push('<div class="card sa-mod" style="margin-top:14px"><h3>🌍 글로벌 TOP 3 <span class="chip chip-violet">Ylopo · Structurely · Lofty</span></h3>');
    h.push('<div class="ad-tablewrap"><table class="ad-tbl"><thead><tr><th>#</th><th>서비스</th><th>핵심 기능</th><th>가격 모델</th><th>이 도구가 가져온 것</th><th>한계 · 정직 고지</th></tr></thead><tbody>');
    BENCH_GLOBAL.forEach(function (b) {
      h.push('<tr><td><span class="ad-rank">' + esc(b.rank) + '</span></td><td><b>' + esc(b.name) + '</b><br><span class="tiny dim">' + esc(b.region) + '</span></td><td>' + esc(b.focus) + '</td><td>' + esc(b.price) + '</td><td>' + esc(b.took) + '</td><td>' + esc(b.limit) + '</td></tr>');
    });
    h.push('</tbody></table></div></div>');

    h.push('<div class="card sa-mod" style="margin-top:14px"><h3>🆚 우리 도구의 강점 <span class="chip chip-teal">중개데스크 1번지 v1.4</span></h3>');
    h.push('<div class="sa-strengths">' + OUR_STRENGTHS.map(function (s, i) { return '<div class="sa-strength"><span class="sa-strength-n">' + (i + 1) + '</span><b>' + esc(s) + '</b></div>'; }).join('') + '</div>');
    h.push('<p class="tiny dim" style="margin:10px 0 0">출처: 직방 공식 뉴스룸 idx=352·369 · 전자신문(2026-12-30) · 매일경제(2026-12-07) · 당근 비즈니스 공식 안내 · Structurely/CapStone Holdings(2026-01 인수) · Ylopo·Lofty 공개 자료. 가격·기능은 변동될 수 있습니다.</p>');
    h.push('<div class="note small" style="margin-top:10px"><b>정직 고지</b> — 이 앱은 정적 웹앱(PWA)이라 <b>카카오톡·당근 자동 로그인, 자동 게시글 업로드, 직방 실시간 매물 DB·국토부 실시간 API 자동 연동, 문자·전화 자동 발송은 불가</b>합니다. 검수 후 복사해 직접 붙여넣는 방식이며, 입력 데이터는 이 브라우저 <code>localStorage</code>(<code>brokerdesk1st_sales_v14</code>)에만 저장됩니다.</div>');
    h.push('</div>');
    host.innerHTML = h.join('');
  }

  function renderAll() {
    normalize();
    renderSubtabs();
    renderMatch();
    renderReply();
    renderDaangn();
    renderCrm();
    renderMcp();
    renderBench();
  }

  /* ============================================================
   * 내 매물함 동작
   * ============================================================ */
  function saveListingForm() {
    var f = listForm;
    if (!String(f.title || '').trim()) { toast('매물 제목을 입력해 주세요'); return; }
    if (!String(f.region || '').trim()) { toast('지역을 입력해 주세요'); return; }
    var obj = {
      id: f.id || uid('ls'),
      title: String(f.title).trim(), region: String(f.region).trim(), addr: String(f.addr || '').trim(),
      deal: f.deal || '월세', type: f.type || '원룸',
      deposit: numOrNull(f.deposit) || 0, rent: numOrNull(f.rent) || 0, price: numOrNull(f.price) || 0,
      area: numOrNull(f.area) || 0, rooms: numOrNull(f.rooms) || 0, baths: numOrNull(f.baths) || 0,
      floor: String(f.floor || '').trim(), dir: String(f.dir || '').trim(), mgmt: numOrNull(f.mgmt) || 0,
      approved: String(f.approved || '').trim(), moveIn: String(f.moveIn || '').trim(),
      options: (f.options || []).slice(), office: String(f.office || '').trim(), regno: String(f.regno || '').trim(),
      note: String(f.note || '').trim(), sample: false
    };
    var idx = -1; for (var i = 0; i < state.listings.length; i++) if (state.listings[i].id === obj.id) { idx = i; break; }
    if (idx >= 0) { state.listings[idx] = obj; toast('매물을 수정했습니다'); }
    else { state.listings.unshift(obj); state.pickId = obj.id; state.mcpId = obj.id; toast('매물을 추가했습니다'); }
    listForm = blankListing();
    save(); renderMatch();
  }
  function deleteListing(id) {
    state.listings = state.listings.filter(function (l) { return l.id !== id; });
    if (state.pickId === id) state.pickId = (state.listings[0] && state.listings[0].id) || '';
    if (state.mcpId === id) state.mcpId = state.pickId;
    if (state.reply.listingId === id) state.reply.listingId = state.pickId;
    if (listForm.id === id) listForm = blankListing();
    save(); renderMatch(); toast('매물을 삭제했습니다');
  }
  function restoreSamples() {
    var have = {}; state.listings.forEach(function (l) { if (l.sample) have[l.id] = 1; });
    var added = 0;
    sampleListings().forEach(function (s) { if (!have[s.id]) { state.listings.push(s); added++; } });
    save(); renderMatch(); toast(added ? '예시 매물 ' + added + '건을 복원했습니다' : '예시 매물이 이미 모두 있습니다');
  }
  function clearSamples() {
    var n = sampleCount(state.listings);
    if (!n) { toast('삭제할 예시 데이터가 없습니다'); return; }
    state.listings = state.listings.filter(function (l) { return !l.sample; });
    save(); renderMatch(); toast('예시 매물 ' + n + '건을 삭제했습니다');
  }
  function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"'; }
  function exportListingsCsv() {
    var cols = ['id', 'title', 'region', 'addr', 'deal', 'type', 'deposit', 'rent', 'price', 'area', 'rooms', 'baths', 'floor', 'dir', 'mgmt', 'approved', 'moveIn', 'options', 'office', 'regno', 'note', 'sample'];
    var rows = [cols.join(',')];
    state.listings.forEach(function (l) {
      rows.push(cols.map(function (c) { return csvCell(c === 'options' ? (l.options || []).join('|') : (c === 'sample' ? (l.sample ? '1' : '') : l[c])); }).join(','));
    });
    download('broker-desk-listings-' + todayStr() + '.csv', '\ufeff' + rows.join('\n'), 'text/csv;charset=utf-8');
    toast('매물 CSV를 내려받았습니다');
  }
  function parseCsv(text) {
    var rows = [], row = [], cur = '', q = false;
    text = String(text || '').replace(/^\ufeff/, '');
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        if (row.join('').trim() !== '' || row.length > 1) rows.push(row);
        row = [];
      } else cur += c;
    }
    row.push(cur);
    if (row.join('').trim() !== '' || row.length > 1) rows.push(row);
    return rows;
  }
  function importListingsCsv(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var rows = parseCsv(reader.result);
        if (rows.length < 2) throw new Error('empty');
        var head = rows[0].map(function (h) { return String(h).trim(); });
        var added = 0;
        for (var r = 1; r < rows.length; r++) {
          var o = {}; head.forEach(function (h, i) { o[h] = rows[r][i] == null ? '' : rows[r][i]; });
          if (!o.title && !o.region) continue;
          state.listings.unshift({
            id: o.id || uid('ls'), title: o.title || '이름 없는 매물', region: o.region || '', addr: o.addr || '',
            deal: DEALS.indexOf(o.deal) !== -1 ? o.deal : '월세', type: TYPES.indexOf(o.type) !== -1 ? o.type : '원룸',
            deposit: numOrNull(o.deposit) || 0, rent: numOrNull(o.rent) || 0, price: numOrNull(o.price) || 0,
            area: numOrNull(o.area) || 0, rooms: numOrNull(o.rooms) || 0, baths: numOrNull(o.baths) || 0,
            floor: o.floor || '', dir: o.dir || '', mgmt: numOrNull(o.mgmt) || 0, approved: o.approved || '', moveIn: o.moveIn || '',
            options: o.options ? String(o.options).split('|').filter(Boolean) : [], office: o.office || '', regno: o.regno || '',
            note: o.note || '', sample: o.sample === '1'
          });
          added++;
        }
        save(); renderMatch(); toast('🎁 매물 ' + added + '건을 불러왔습니다');
      } catch (err) { toast('CSV 파일을 읽지 못했습니다. 이 앱에서 내려받은 CSV인지 확인해 주세요.'); }
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ============================================================
   * CRM 내보내기 / 불러오기
   * ============================================================ */
  function exportLeadsJson() {
    var payload = { app: 'broker-desk-1st-sales', version: '1.4', exportedAt: new Date().toISOString(), leads: state.leads };
    download('broker-desk-leads-' + todayStr() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast('리드 JSON을 내려받았습니다');
  }
  function exportLeadsCsv() {
    var cols = ['channel', 'name', 'cond', 'budget', 'stage', 'nextDate', 'memo', 'sample'];
    var rows = [cols.join(',')];
    state.leads.forEach(function (l) { rows.push(cols.map(function (c) { return csvCell(c === 'sample' ? (l.sample ? '1' : '') : l[c]); }).join(',')); });
    download('broker-desk-leads-' + todayStr() + '.csv', '\ufeff' + rows.join('\n'), 'text/csv;charset=utf-8');
    toast('리드 CSV를 내려받았습니다');
  }
  function importLeadsJson(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var arr = Array.isArray(data) ? data : (data && Array.isArray(data.leads) ? data.leads : null);
        if (!arr) throw new Error('bad');
        state.leads = arr.map(function (l) {
          return {
            id: l.id || uid('ld'), channel: l.channel || CHANNELS[0], name: l.name || '(이름 없음)', cond: l.cond || '', budget: l.budget || '',
            stage: STAGES.indexOf(l.stage) !== -1 ? l.stage : '신규문의', nextDate: l.nextDate || '', memo: l.memo || '', sample: !!l.sample
          };
        });
        state.handoffId = '';
        save(); renderCrm(); toast('리드 ' + state.leads.length + '건을 불러왔습니다');
      } catch (err) { toast('JSON 파일을 읽지 못했습니다. 이 앱에서 내려받은 리드 파일인지 확인해 주세요.'); }
    };
    reader.readAsText(file, 'utf-8');
  }
  function copyHandoff(id) {
    var l = leadById(id); if (!l) return;
    state.handoffId = id; save();
    var text = leadHandoffText(l);
    var box = $('#saHandoffBox');
    if (box) box.innerHTML = '<div class="sa-replyhead" style="margin-bottom:6px"><b>📄 인계 요약카드</b> <span class="chip chip-teal">' + esc(l.name) + '</span><button type="button" class="btn btn-sm btn-teal" id="saHandoffCopy" style="margin-left:auto">📋 다시 복사</button></div><pre class="sa-out sa-pre" id="saHandoffPreview">' + esc(text) + '</pre>';
    copyText(text, '인계 요약카드를 복사했습니다 — 소장님·소속중개사에게 붙여넣어 전달하세요');
  }

  /* ============================================================
   * 이벤트
   * ============================================================ */
  function bind() {
    var root = $('#tab-sales'); if (!root) return;

    root.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var el;
      if ((el = t.closest('[data-sasub]'))) { setSub(el.getAttribute('data-sasub')); return; }
      // match
      if ((el = t.closest('[data-sa-example]'))) { state.query = SA_EXAMPLES[Number(el.getAttribute('data-sa-example'))] || ''; save(); renderMatch(); return; }
      if (t.closest('#saMatchBtn')) { doMatch(); return; }
      if ((el = t.closest('[data-sa-lang]'))) { state.lang = el.getAttribute('data-sa-lang'); save(); renderMatch(); return; }
      if (t.closest('#saMatchCopy')) { var mta = $('#saMatchReply'); if (mta) copyText(mta.value, '응답 문구를 복사했습니다 — 카톡·당근 채팅에 붙여넣으세요'); return; }
      if ((el = t.closest('[data-sa-pick]'))) {
        var pid = el.getAttribute('data-sa-pick');
        state.pickId = pid; state.reply.listingId = pid; save(); setSub('reply');
        toast('매물을 골랐습니다 — 아래에서 상황을 고르면 답장에 자동으로 채워집니다'); return;
      }
      if ((el = t.closest('[data-sa-tomcp]'))) { state.mcpId = el.getAttribute('data-sa-tomcp'); save(); setSub('mcp'); return; }
      if ((el = t.closest('[data-sa-tolead]'))) { addLeadFromListing(el.getAttribute('data-sa-tolead')); return; }
      // listings
      if (t.closest('#saLfSave')) { saveListingForm(); return; }
      if (t.closest('#saLfCancel') || t.closest('#saListingNew')) { listForm = blankListing(); renderMatch(); return; }
      if ((el = t.closest('[data-sa-edit]'))) {
        var le = listingById(el.getAttribute('data-sa-edit'));
        if (le) { listForm = { id: le.id, title: le.title, region: le.region, addr: le.addr || '', deal: le.deal, type: le.type, deposit: String(le.deposit || ''), rent: String(le.rent || ''), price: String(le.price || ''), area: String(le.area || ''), rooms: String(le.rooms || ''), baths: String(le.baths || ''), floor: le.floor || '', dir: le.dir || '', mgmt: String(le.mgmt || ''), approved: le.approved || '', moveIn: le.moveIn || '', options: (le.options || []).slice(), office: le.office || '', regno: le.regno || '', note: le.note || '' }; renderMatch(); }
        return;
      }
      if ((el = t.closest('[data-sa-del]'))) { deleteListing(el.getAttribute('data-sa-del')); return; }
      if (t.closest('#saSampleRestore')) { restoreSamples(); return; }
      if (t.closest('#saSampleClear')) { clearSamples(); return; }
      if (t.closest('#saCsvExport')) { exportListingsCsv(); return; }
      if (t.closest('#saCsvImportBtn')) { var cf = $('#saCsvImport'); if (cf) cf.click(); return; }
      // reply
      if ((el = t.closest('[data-sa-sit]'))) { state.reply.sit = el.getAttribute('data-sa-sit'); save(); renderReply(); return; }
      if ((el = t.closest('[data-sa-nur]'))) { state.reply.nurture = el.getAttribute('data-sa-nur'); save(); renderReply(); return; }
      if (t.closest('#saRpCopy')) { copyReply(); return; }
      if (t.closest('#saRpReset')) { updateReplyOutput(); toast('답장을 다시 만들었습니다'); return; }
      // daangn
      if ((el = t.closest('[data-sa-dgmode]'))) { state.daangn.mode = el.getAttribute('data-sa-dgmode'); save(); renderDaangn(); return; }
      if (t.closest('#saDgCopy')) { var dta = $('#saDgOut'); if (dta) copyText(dta.value, '당근 글을 복사했습니다 — 검수 결과를 확인한 뒤 직접 붙여넣으세요'); return; }
      if (t.closest('#saDgDl')) { var dta2 = $('#saDgOut'); download('daangn-post-' + todayStr() + '.txt', dta2 ? dta2.value : '', 'text/plain;charset=utf-8'); toast('TXT로 저장했습니다'); return; }
      // crm
      if (t.closest('#saLdSave')) { saveLeadForm(); return; }
      if (t.closest('#saLdReset')) { leadForm = blankLead(); renderCrm(); return; }
      if ((el = t.closest('[data-sa-leadedit]'))) {
        var led = leadById(el.getAttribute('data-sa-leadedit'));
        if (led) { leadForm = { id: led.id, channel: led.channel, name: led.name, cond: led.cond, budget: led.budget, stage: led.stage, nextDate: led.nextDate, memo: led.memo }; renderCrm(); }
        return;
      }
      if ((el = t.closest('[data-sa-leaddel]'))) {
        var did = el.getAttribute('data-sa-leaddel');
        state.leads = state.leads.filter(function (x) { return x.id !== did; });
        if (state.handoffId === did) state.handoffId = '';
        if (leadForm.id === did) leadForm = blankLead();
        save(); renderCrm(); toast('리드를 삭제했습니다'); return;
      }
      if ((el = t.closest('[data-sa-leadadv]'))) {
        var la = leadById(el.getAttribute('data-sa-leadadv')); if (!la) return;
        var si = STAGES.indexOf(la.stage);
        if (si < STAGES.length - 1) { la.stage = STAGES[si + 1]; save(); renderCrm(); toast('단계를 「' + la.stage + '」로 옮겼습니다'); }
        return;
      }
      if ((el = t.closest('[data-sa-leadhand]'))) { copyHandoff(el.getAttribute('data-sa-leadhand')); return; }
      if (t.closest('#saHandoffCopy')) { copyHandoff(state.handoffId); return; }
      if (t.closest('#saCrmExportJson')) { exportLeadsJson(); return; }
      if (t.closest('#saCrmExportCsv')) { exportLeadsCsv(); return; }
      if (t.closest('#saCrmImportBtn')) { var ji = $('#saCrmImport'); if (ji) ji.click(); return; }
      // mcp
      if (t.closest('#saMcpCopyJson')) { var jp = $('#saMcpJson'); if (jp) copyText(jp.textContent, 'MCP JSON을 복사했습니다 — AI 비서 대화창에 붙여넣으세요'); return; }
      if (t.closest('#saMcpCopyMd')) { var mp = $('#saMcpMd'); if (mp) copyText(mp.textContent, '마크다운 매물카드를 복사했습니다'); return; }
      if (t.closest('#saMcpDlJson')) { var jp2 = $('#saMcpJson'); download('broker-desk-mcp-' + todayStr() + '.json', jp2 ? jp2.textContent : '', 'application/json;charset=utf-8'); toast('MCP JSON을 내려받았습니다'); return; }
      if (t.closest('#saMcpDlMd')) { var mp2 = $('#saMcpMd'); download('broker-desk-mcp-' + todayStr() + '.md', mp2 ? mp2.textContent : '', 'text/markdown;charset=utf-8'); toast('마크다운 카드를 내려받았습니다'); return; }
    });

    function handleField(e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      var k;
      if (t.id === 'saQuery') { state.query = t.value; saveLazy(); renderParsedInto(); return; }
      if ((k = t.getAttribute('data-sa-lf'))) { listForm[k] = t.value; return; }
      var opt = t.getAttribute('data-sa-lf-opt');
      if (opt) {
        if (!Array.isArray(listForm.options)) listForm.options = [];
        var i = listForm.options.indexOf(opt);
        if (t.checked && i === -1) listForm.options.push(opt);
        if (!t.checked && i !== -1) listForm.options.splice(i, 1);
        return;
      }
      if ((k = t.getAttribute('data-sa-rpf'))) { state.reply[k] = t.value; saveLazy(); updateReplyOutput(); return; }
      if (t.id === 'saRpConsent') { state.opt.consent = !!t.checked; save(); updateReplyGateHint(); return; }
      if (t.id === 'saRpPrivacy') { state.opt.privacy = !!t.checked; save(); updateReplyGateHint(); return; }
      if ((k = t.getAttribute('data-sa-dgf'))) { state.daangn.f[k] = t.value; if (k === 'deal') { /* 가격 문구 갱신 */ } saveLazy(); updateDaangnOutputs(); return; }
      if ((k = t.getAttribute('data-sa-dgb'))) { state.daangn.b[k] = t.value; saveLazy(); updateDaangnOutputs(); return; }
      var dgc = t.getAttribute('data-sa-dgcheck');
      if (dgc) { state.daangn.checks[dgc] = !!t.checked; save(); return; }
      if ((k = t.getAttribute('data-sa-ldf'))) { leadForm[k] = t.value; return; }
      if (t.id === 'saCrmSearch') { state.crm.q = t.value; saveLazy(); renderCrmList(); return; }
    }
    root.addEventListener('input', handleField);
    root.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      handleField(e);
      if (t.id === 'saDgListing') { prefillDaangnFromListing(t.value); save(); renderDaangn(); return; }
      if (t.id === 'saMcpSel') { state.mcpId = t.value; save(); renderMcp(); return; }
      if (t.id === 'saCrmStageFilter') { state.crm.stage = t.value; save(); renderCrmList(); return; }
      if (t.id === 'saCsvImport') { importListingsCsv(t.files && t.files[0]); t.value = ''; return; }
      if (t.id === 'saCrmImport') { importLeadsJson(t.files && t.files[0]); t.value = ''; return; }
    });
  }

  function boot() {
    var host = $('#tab-sales'); if (!host) return;
    load(); normalize(); save();
    renderAll();
    bind();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.BDSalesDesk = {
    version: '1.4.0',
    render: function () { renderAll(); },
    state: function () { return state; },
    parseQuery: parseQuery,
    matchListings: matchListings,
    buildMatchReply: buildMatchReply,
    buildReplyText: buildReplyText,
    buildDaangnText: buildDaangnText,
    runDaangnLint: runDaangnLint,
    buildMcpJson: buildMcpJson,
    buildMcpMd: buildMcpMd,
    leadHandoffText: leadHandoffText,
    sampleListings: sampleListings,
    sampleLeads: sampleLeads
  };
})();
