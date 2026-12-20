/* K-Name Studio — 앱 로직 (전부 브라우저 로컬 동작, 외부 요청 0건) */
(function () {
  'use strict';

  var KN = window.KN;
  var STORE_KEY = 'knamestudio.v1';
  var SERIF = "'Noto Serif KR', 'Noto Serif CJK KR', 'Nanum Myeongjo', 'AppleMyungjo', Georgia, 'Times New Roman', serif";
  var SANS = "'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', 'Noto Sans CJK KR', 'Malgun Gothic', 'Segoe UI', Roboto, Arial, sans-serif";

  /* ══════════════ i18n ══════════════ */
  var I18N = {
    ko: {
      brandSub: '한국어 이름 & 띠 테스트',
      install: '앱 설치',
      langAria: '언어 바꾸기 (EN / 한국어)',
      heroEyebrow: 'K-Culture Playground · 100% Free',
      heroTitle1: '한국어 이름 짓기',
      heroTitle2: '12지신 띠 테스트',
      heroSub: '영문 이름과 취향을 넣으면 어울리는 한국어 이름 3개와 예쁜 네임카드, 12지신 띠까지. 가입 없이, 휴대폰 안에서만 안전하게 즐겨요!',
      badge1: '개인정보 수집 0',
      badge2: '오프라인 PWA 설치',
      badge3: '회원가입 없음',
      badge4: '10초 만에 완성',
      tabsAria: 'K-Name Studio 메뉴',
      tabName: '이름 짓기',
      tabZodiac: '띠 테스트',
      tabSound: '발음 변환',
      tabSaved: '내 이름함',
      t1Title: '내 한국어 이름 만들기',
      t1Sub: '영문 이름·스타일·성격 키워드를 고르면 어울리는 성씨와 이름을 골라 드려요.',
      fNameLabel: '영문 이름 또는 닉네임',
      fNamePh: '예: Emily',
      fNameHint: '비워 두어도 괜찮아요 — 마음에 드는 이름만 골라도 됩니다.',
      fStyleLabel: '선호 스타일',
      fGenderLabel: '성별 느낌',
      fKeywordsLabel: '성격 키워드',
      fKeywordsHint: '(여러 개 선택 가능)',
      fYearOptLabel: '출생 연도 (선택 · 카드에 띠 아이콘 표시)',
      fYearOptPh: '예: 1996',
      genBtn: '내 한국어 이름 만들기',
      funNote: '재미로 즐기는 문화 체험이에요. 공식 개명·호적·여권용 이름이 아닙니다.',
      gN: '중성', gF: '여성', gM: '남성',
      emptyTitle: '아직 이름을 만들지 않았어요',
      emptyText: '왼쪽에서 영문 이름과 스타일을 고르고 버튼을 누르면, 3개의 추천 이름과 네임카드가 여기에 나타나요.',
      resTitle: '추천 이름 3선',
      resSub: '마음에 드는 이름은 ♥로 저장해 두세요',
      shuffleBtn: '다른 조합 보기',
      themeLabel: '네임카드 테마',
      saveBtn: '이름함에 저장',
      savedBtn: '저장됨 (누르면 해제)',
      listenBtn: '발음 듣기',
      pngBtn: '카드 PNG 저장',
      copyBtn: '텍스트 복사',
      forWho: 'for {name}',
      t2Title: '12지신 띠 재미 테스트',
      t2Sub: '출생 연도를 넣으면 12지신 띠와 성격, 잘 맞는 띠, 오늘의 행운까지 알려 드려요.',
      fYearLabel: '출생 연도',
      fYearPh: '예: 1996',
      fMonthLabel: '출생 월 (선택)',
      monthNone: '선택 안 함',
      zBtn: '내 띠 알아보기',
      zEmptyTitle: '출생 연도를 입력해 보세요',
      zEmptyText: '예를 들어 1996년생이면 쥐띠! 연도를 넣고 버튼을 누르면 띠 카드가 여기에 나타나요.',
      zKwLabel: '성격 키워드',
      zMatchLabel: '잘 맞는 띠',
      zVibeLabel: '어울리는 K-컬처 분위기',
      zLuckyLabel: '오늘의 행운',
      luckyColor: '행운 컬러',
      luckyNum: '행운 숫자',
      zBorn: '{year}년생 → {sign}',
      zSame: '같은 띠 해: {years}',
      trine: '삼합 — {a} + {b} = 환상의 시너지',
      friend: '육합 — 서로의 빈자리를 채워 주는 다정한 단짝',
      seollalTitle: '음력 설날 경계 안내',
      seollalBody: '한국의 띠는 음력 설날(보통 1월 하순~2월 중순)을 기준으로 바뀌어요. 1~2월 초에 태어났다면 출생 연도보다 <b>전년도 띠</b>일 수 있으니 그해 설날 날짜를 확인해 보세요. 이 테스트는 양력 연도로 계산해요.',
      monthWarn: '1~2월 출생이시네요! 그해 설날 전에 태어났다면 띠가 <b>{prev}</b>일 수 있어요.',
      zFootNote: '띠 풀이는 전통 문화에서 영감을 받은 재미용 콘텐츠예요. 운세나 성격을 단정하지 않습니다.',
      t3Title: '한글 이름 발음 표기 변환기',
      t3Sub: '영문 이름을 넣으면 한국어로 어떻게 소리 나는지 한글로 바로 보여 드려요.',
      sInputLabel: '영문 이름',
      sInputPh: '예: Emily',
      sClear: '지우기',
      sTry: '인기 이름',
      sSrcDict: '자주 쓰는 이름 사전에서 찾았어요',
      sSrcRule: '발음 규칙으로 변환한 근사치예요',
      sSrcKo: '이미 한글이에요',
      sSrcNone: '영문 이름을 입력하면 여기에 한글 표기가 나타나요',
      sListen: '발음 듣기',
      sCopy: '복사',
      sSylLabel: '음절',
      n1b: '표기 규칙',
      n1p: '외래어 표기 관례를 바탕으로 한 재미용 근사치예요. 여권·공식 문서의 로마자 표기와는 다를 수 있어요.',
      n2b: '받침 소리',
      n2p: '영어의 끝 자음은 한국어 받침(ㄴ·ㅁ·ㄹ·ㄱ·ㅂ·ㅅ)으로 살려 자연스럽게 소리 내요.',
      n3b: '발음 듣기',
      n3p: '결과의 🔊 버튼을 누르면 기기 음성으로 한국어 발음을 들을 수 있어요 (기기·브라우저가 지원할 때).',
      t4Title: '내 저장 이름함',
      t4Sub: '♥로 저장한 이름은 이 기기 브라우저에만 보관돼요. 새로고침해도 그대로 남아 있어요.',
      savedCount: '{n}개의 이름을 저장 중',
      savedEmptyTitle: '저장한 이름이 없어요',
      savedEmptyText: '이름 짓기 탭에서 마음에 드는 이름의 ♥를 누르면 여기에 차곡차곡 모여요.',
      goMake: '이름 짓기 하러 가기',
      removeBtn: '삭제',
      removeArmed: '한 번 더 누르면 삭제돼요',
      savedOn: '{date} 저장',
      savedPng: '카드 PNG',
      footLine1: 'K-Name Studio · 무료 한국어 이름 & 12지신 띠 테스트 — 개인정보 수집 0, 외부 요청 0, 전부 기기 안에서 동작해요.',
      footLink: '← 다모아0원 무료 플랫폼 홈으로',
      modalTitle: '앱처럼 설치해서 쓰기',
      modalLead: '홈 화면에 추가하면 주소창 없이 전체 화면으로 열리고, 오프라인에서도 켜져요.',
      curBadge: '지금 이 기기',
      closeAria: '설치 안내 닫기',
      installFoot: '이미 설치하셨다면 홈 화면의 K-Name Studio 아이콘으로 열면 돼요.',
      stepsAndroid: ['주소창 오른쪽의 <b>⋮</b> 메뉴를 누르세요.', '<b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 고르세요.', '<b>설치</b>를 누르면 끝!'],
      stepsIphone: ['하단의 <b>공유</b> 버튼을 누르세요.', '아래로 스크롤해 <b>홈 화면에 추가</b>를 고르세요.', '오른쪽 위 <b>추가</b>를 누르면 끝!'],
      stepsPc: ['주소창 오른쪽의 <b>설치</b> 아이콘을 누르세요.', '또는 브라우저 메뉴에서 <b>앱 설치</b>를 고르세요.', '<b>설치</b>를 누르면 독립 앱 창으로 열려요.'],
      toastCopied: '텍스트를 복사했어요 📋',
      toastCopyFail: '복사가 안 되면 선택된 글을 길게 눌러 복사해 주세요.',
      toastSaved: '이름함에 저장했어요 ♥',
      toastRemoved: '이름함에서 지웠어요.',
      toastPng: '네임카드 PNG를 저장했어요 🖼️',
      toastNoSpeech: '이 기기에서는 음성 듣기를 지원하지 않아요.',
      toastSpeaking: '한국어 발음 재생 중… 🔊',
      toastEnterYear: '출생 연도를 1900~2100 사이 숫자로 입력해 주세요.',
      toastInstallPrompt: '앱 설치 창을 열었어요.',
      toastInstallNo: '설치를 취소했어요. 나중에 다시 시도할 수 있어요.',
      toastInstallOk: '앱이 설치됐어요! 홈 화면에서 만나요 🎉',
      cardTagline: 'For fun & cultural discovery',
      cardNoZodiac: 'K-Name Studio',
      cardFor: 'for {name}',
      cardMeaning: '{a} · {b}의 기운을 담은 이름',
      cardNative: '순우리말',
      cardListenTip: '세 박자로 부드럽게: {ro}',
      cardFunNote: '재미로 보는 한국어 이름 · 공식 개명·여권용 아님',
      meaningTpl: '‘{full}’{eun} {p1}{gwa} {p2}의 기운을 담았어요. 첫 음절 ‘{s1}’{e1} ‘{m1}’{n1} 뜻, 둘째 음절 ‘{s2}’{e2} ‘{m2}’{n2} 뜻에서 빌려왔어요.',
      meaningHz: '한자 참고: {hz} — 공식 한자 이름이 아닌 참고용이에요.',
      tipTpl: '‘{full}’{eun} 세 박자로 부드럽게 이어 말해요: {ro}. 로마자 표기는 참고용이에요.',
      copyTpl: '{full} ({ro}) — K-Name Studio{forPart}\n{desc}\n{tip}',
      srcDict: '자주 쓰는 이름 사전',
      srcRule: '발음 규칙 변환',
      srcKo: '한글 그대로'
    },
    en: {
      brandSub: 'Korean Name & Zodiac Fun',
      install: 'Install App',
      langAria: 'Switch language (EN / 한국어)',
      heroEyebrow: 'K-Culture Playground · 100% Free',
      heroTitle1: 'Your Korean Name',
      heroTitle2: '12 Zodiac Fun Test',
      heroSub: 'Enter your English name and taste — get 3 Korean name ideas, a pretty name card, and your 12-zodiac sign. No sign-up, everything stays on your device!',
      badge1: 'Zero data collected',
      badge2: 'Installable offline PWA',
      badge3: 'No sign-up',
      badge4: 'Done in 10 seconds',
      tabsAria: 'K-Name Studio menu',
      tabName: 'Name Maker',
      tabZodiac: 'Zodiac Test',
      tabSound: 'Hangul Sound',
      tabSaved: 'My Names',
      t1Title: 'Create your Korean name',
      t1Sub: 'Pick your name, style, and personality keywords — we will match a surname and given name that fit.',
      fNameLabel: 'English name or nickname',
      fNamePh: 'e.g. Emily',
      fNameHint: 'Optional — you can still generate names without it.',
      fStyleLabel: 'Preferred style',
      fGenderLabel: 'Gender feel',
      fKeywordsLabel: 'Personality keywords',
      fKeywordsHint: '(pick any)',
      fYearOptLabel: 'Birth year (optional · adds your zodiac icon to the card)',
      fYearOptPh: 'e.g. 1996',
      genBtn: 'Generate my Korean name',
      funNote: 'Just for fun and cultural discovery — not an official name for legal documents or passports.',
      gN: 'Neutral', gF: 'Feminine', gM: 'Masculine',
      emptyTitle: 'No names yet',
      emptyText: 'Choose a name and style, then tap the button. Three name ideas and a card studio will appear here.',
      resTitle: 'Your top 3 names',
      resSub: 'Tap ♥ to keep the ones you love',
      shuffleBtn: 'See other combos',
      themeLabel: 'Name card theme',
      saveBtn: 'Save to my names',
      savedBtn: 'Saved (tap to undo)',
      listenBtn: 'Hear it',
      pngBtn: 'Save PNG card',
      copyBtn: 'Copy text',
      forWho: 'for {name}',
      t2Title: '12 Zodiac Sign Fun Test',
      t2Sub: 'Enter your birth year to discover your zodiac sign, traits, best matches, and today’s lucky picks.',
      fYearLabel: 'Birth year',
      fYearPh: 'e.g. 1996',
      fMonthLabel: 'Birth month (optional)',
      monthNone: 'Not sure / skip',
      zBtn: 'Find my sign',
      zEmptyTitle: 'Try entering a birth year',
      zEmptyText: 'For example, 1996 is the Year of the Rat. Type a year and tap the button to see the zodiac card here.',
      zKwLabel: 'Personality keywords',
      zMatchLabel: 'Best matches',
      zVibeLabel: 'Your K-culture vibe',
      zLuckyLabel: 'Today’s lucky picks',
      luckyColor: 'Lucky color',
      luckyNum: 'Lucky number',
      zBorn: 'Born {year} → {sign}',
      zSame: 'Same sign years: {years}',
      trine: 'Trine — {a} + {b} = natural synergy',
      friend: 'Secret friend — a cozy pair that quietly completes each other',
      seollalTitle: 'Lunar New Year boundary note',
      seollalBody: 'In Korea the zodiac changes on Seollal (Lunar New Year), which falls between late January and mid-February. If you were born in January or early February, you may belong to the <b>previous year’s sign</b> — check that year’s Seollal date. This test calculates by the solar year.',
      monthWarn: 'Born in January or February? If it was before Seollal, your sign may be the previous year’s: <b>{prev}</b>.',
      zFootNote: 'Zodiac readings are entertainment inspired by tradition — not a prediction or a verdict on your personality.',
      t3Title: 'English name → Hangul sound converter',
      t3Sub: 'Type an English name and see how it sounds written in Korean Hangul.',
      sInputLabel: 'English name',
      sInputPh: 'e.g. Emily',
      sClear: 'Clear',
      sTry: 'Try these',
      sSrcDict: 'Found in our common-names dictionary',
      sSrcRule: 'Converted by sound rules (approximation)',
      sSrcKo: 'Already in Korean',
      sSrcNone: 'Type an English name and its Hangul spelling appears here',
      sListen: 'Hear it',
      sCopy: 'Copy',
      sSylLabel: 'Syllable',
      n1b: 'Spelling note',
      n1p: 'A fun approximation based on Korean loanword conventions. Official romanization or passport spellings may differ.',
      n2b: 'Final consonants',
      n2p: 'English ending consonants are kept as Korean final consonants (n, m, l, k, b, s) so it sounds natural.',
      n3b: 'Listen',
      n3p: 'Tap 🔊 to hear the Korean pronunciation with your device voice (where the device and browser support it).',
      t4Title: 'My saved names',
      t4Sub: 'Names you ♥ are kept only in this browser on this device — they stay after a refresh.',
      savedCount: '{n} names saved',
      savedEmptyTitle: 'Nothing saved yet',
      savedEmptyText: 'Tap ♥ on any name you like in the Name Maker tab and it will appear here.',
      goMake: 'Go make a name',
      removeBtn: 'Remove',
      removeArmed: 'Tap again to remove',
      savedOn: 'Saved {date}',
      savedPng: 'PNG card',
      footLine1: 'K-Name Studio · Free Korean name & 12 zodiac fun test — zero data collected, zero external requests, everything runs on your device.',
      footLink: '← Back to Damoa0won Free Platform',
      modalTitle: 'Install it like an app',
      modalLead: 'Add it to your home screen for a full-screen, app-like launch — it even opens offline.',
      curBadge: 'This device',
      closeAria: 'Close install guide',
      installFoot: 'Already installed? Open K-Name Studio from the icon on your home screen.',
      stepsAndroid: ['Tap the <b>⋮</b> menu next to the address bar.', 'Choose <b>Install app</b> or <b>Add to Home screen</b>.', 'Tap <b>Install</b> — done!'],
      stepsIphone: ['Tap the <b>Share</b> button in the toolbar.', 'Scroll down and choose <b>Add to Home Screen</b>.', 'Tap <b>Add</b> — done!'],
      stepsPc: ['Click the <b>install</b> icon at the right of the address bar.', 'Or choose <b>Install app</b> from the browser menu.', 'Click <b>Install</b> — it opens in its own window.'],
      toastCopied: 'Text copied 📋',
      toastCopyFail: 'If copying did not work, long-press the selected text to copy.',
      toastSaved: 'Saved to your names ♥',
      toastRemoved: 'Removed from your saved names.',
      toastPng: 'Name card PNG saved 🖼️',
      toastNoSpeech: 'Voice playback is not supported on this device.',
      toastSpeaking: 'Playing Korean pronunciation… 🔊',
      toastEnterYear: 'Enter a birth year between 1900 and 2100.',
      toastInstallPrompt: 'Opening the install prompt.',
      toastInstallNo: 'Install cancelled. You can try again later.',
      toastInstallOk: 'App installed! See you on your home screen 🎉',
      cardTagline: 'For fun & cultural discovery',
      cardNoZodiac: 'K-Name Studio',
      cardFor: 'for {name}',
      cardMeaning: 'A name of {a} & {b}',
      cardNative: 'native Korean',
      cardListenTip: 'Three smooth beats: {ro}',
      cardFunNote: 'Korean name fun card · not for legal or passport use',
      meaningTpl: '“{full}” blends {p1} with {p2}: {s1ro} ({s1}) means “{m1}”{h1}, and {s2ro} ({s2}) means “{m2}”{h2}.',
      meaningHz: 'Hanja reference: {hz} — for reference only, not an official Hanja name.',
      tipTpl: 'Say “{full}” in three smooth beats: {ro} — keep the stress gentle and even. Romanization is a fun guide only.',
      copyTpl: '{full} ({ro}) — K-Name Studio{forPart}\n{desc}\n{tip}',
      srcDict: 'common-names dictionary',
      srcRule: 'sound-rule conversion',
      srcKo: 'as written'
    }
  };

  /* ══════════════ 상태 ══════════════ */
  var state = {
    lang: 'ko',
    tab: 'name',
    style: 'classic',
    gender: 'n',
    keywords: [],
    round: 0,
    currentNames: [],
    theme: 'hanji',
    zodiac: null,
    saved: [],
    armedRemove: null,
    deferredInstall: null
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key) { var d = I18N[state.lang] || I18N.ko; return d[key] != null ? d[key] : key; }
  function L(ko, en) { return state.lang === 'ko' ? ko : en; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function fill(tpl, map) { return String(tpl).replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; }); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  /* 한글 받침 판별: (은/는), (과/와), (을/를) */
  function hasBatchim(word) {
    if (!word) return false;
    var ch = word.charAt(word.length - 1);
    var code = ch.charCodeAt(0);
    if (code < 0xAC00 || code > 0xD7A3) return false;
    return (code - 0xAC00) % 28 !== 0;
  }
  function eun(word) { return hasBatchim(word) ? '은' : '는'; }
  function gwa(word) { return hasBatchim(word) ? '과' : '와'; }
  function iraneun(word) { return hasBatchim(word) ? '이라는' : '라는'; }

  /* ══════════════ 토스트 / 음성 / 복사 ══════════════ */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function speak(text) {
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
      toast(t('toastNoSpeech'));
      return;
    }
    try {
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 0.92;
      u.pitch = 1.02;
      var voices = window.speechSynthesis.getVoices ? (window.speechSynthesis.getVoices() || []) : [];
      for (var i = 0; i < voices.length; i++) {
        if (/^ko([-_]KR)?$/i.test(voices[i].lang) || /korean/i.test(voices[i].name)) { u.voice = voices[i]; break; }
      }
      window.speechSynthesis.speak(u);
      toast(t('toastSpeaking'));
    } catch (e) {
      toast(t('toastNoSpeech'));
    }
  }

  function copyText(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? t('toastCopied') : t('toastCopyFail'));
  }

  /* ══════════════ 저장함 (localStorage) ══════════════ */
  function loadSaved() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeSaved(arr) {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(arr)); } catch (e) { /* 저장 공간이 없으면 조용히 무시 */ }
    state.saved = arr;
    updateSavedBadge();
  }
  function updateSavedBadge() {
    var n = state.saved.length;
    var badge = $('#savedCountBadge');
    badge.textContent = String(n);
    badge.hidden = n === 0;
  }
  function isSavedId(id) {
    for (var i = 0; i < state.saved.length; i++) if (state.saved[i].id === id) return true;
    return false;
  }
  function toggleSave(r) {
    var arr = state.saved.slice();
    var idx = -1;
    for (var i = 0; i < arr.length; i++) { if (arr[i].id === r.id) { idx = i; break; } }
    if (idx >= 0) {
      arr.splice(idx, 1);
      writeSaved(arr);
      toast(t('toastRemoved'));
    } else {
      arr.unshift({
        id: r.id, full: r.full, ro: r.ro, enSource: r.enSource,
        surname: r.surname, s1: r.s1, s2: r.s2,
        keywords: r.keywords.slice(), style: r.style, gender: r.gender,
        theme: state.theme, zod: r.zod || null, ts: Date.now()
      });
      writeSaved(arr);
      toast(t('toastSaved'));
    }
    renderNameResults();
    if (state.tab === 'saved') renderSaved();
  }

  /* ══════════════ 이름 생성기 ══════════════ */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fullNameOf(r) { return r.surname.ko + r.s1.ko + r.s2.ko; }
  function roOf(r) { return r.surname.ro + ' ' + r.s1.ro + '-' + r.s2.ro.toLowerCase(); }

  function batchimKind(s) {
    var code = s.ko.charCodeAt(0);
    if (code < 0xAC00 || code > 0xD7A3) return 0;
    return (code - 0xAC00) % 28;
  }
  function endingBonus(s) {
    // 이름의 둘째 음절은 받침이 없거나 ㄴ(4)·ㅇ(21) 받침이 가장 자연스럽다
    var b = batchimKind(s);
    if (b === 0) return 1.4;
    if (b === 4 || b === 21) return 0.7;
    return -1.6;
  }
  function leadingBonus(s) {
    // 이름의 첫 음절은 받침이 있어도 자연스럽지만, 모음만 있는 글자도 흔하다
    var b = batchimKind(s);
    return (b === 0 || b === 4 || b === 21) ? 0.4 : 0.6;
  }
  function scoreSyllable(s, style, gender, kws, rng) {
    var sc = rng() * 1.4;
    if (s.styles.indexOf(style) >= 0) sc += 3.2;
    if (gender === 'n') sc += s.g === 'n' ? 1.6 : (s.g === 'f' ? 0.3 : 0.6);
    else if (gender === 'f') sc += s.g === 'f' ? 2.8 : (s.g === 'n' ? 1.2 : -3.5);
    else sc += s.g === 'm' ? 2.8 : (s.g === 'n' ? 1.2 : -3.5);
    for (var i = 0; i < kws.length; i++) if (s.tags.indexOf(kws[i]) >= 0) sc += 2.6;
    return sc;
  }

  function pickWeightedTop(list, rng) {
    // list: 점수 내림차순. 상위 12개 중 가중치(선형 감쇠) 랜덤 선택
    var pool = list.slice(0, 12);
    var total = 0, weights = [];
    for (var i = 0; i < pool.length; i++) { var w = pool.length - i; weights.push(w); total += w; }
    var r = rng() * total;
    for (var j = 0; j < pool.length; j++) { r -= weights[j]; if (r <= 0) return pool[j]; }
    return pool[pool.length - 1];
  }

  function pairOK(s1, s2) {
    if (s1.ko === s2.ko) return false;
    if (s1.ro === s2.ro) return false;
    var c1 = s1.ko.charCodeAt(0) - 0xAC00;
    var c2 = s2.ko.charCodeAt(0) - 0xAC00;
    if (c1 < 0 || c2 < 0) return true;
    var cho2 = Math.floor(c2 / 588);
    var jung1 = Math.floor((c1 % 588) / 28);
    var jong1 = c1 % 28;
    // 앞 음절이 ㅗ·ㅜ·ㅡ로 끝나고(받침 없음), 뒤 음절이 모음(ㅇ)으로 시작하면 소리가 부딪힌다 (우+은, 도+은 등)
    if (cho2 === 11 && jong1 === 0 && (jung1 === 8 || jung1 === 13 || jung1 === 18)) return false;
    // 둘째 음절이 첫 음절과 같은 모음으로 시작하는 것도 어색하다 (지+이, 서+으...)
    if (cho2 === 11 && jong1 === 0 && jung1 === Math.floor((c2 % 588) / 28)) return false;
    return true;
  }

  function defaultKeywords(style) {
    if (style === 'warm') return ['warmth', 'harmony'];
    if (style === 'trendy') return ['creativity', 'freedom'];
    if (style === 'nature') return ['calm', 'freedom'];
    return ['wisdom', 'light'];
  }

  var SYL_BY_KO = null;
  function sylByKo() {
    if (SYL_BY_KO) return SYL_BY_KO;
    SYL_BY_KO = {};
    KN.SYLLABLES.forEach(function (s) { SYL_BY_KO[s.ko] = s; });
    return SYL_BY_KO;
  }

  /* 큐레이션 이름 후보: 스타일·성별·키워드 점수순 */
  function curatedCandidates(style, gender, kws, rng) {
    var map = sylByKo(), out = [];
    (KN.CURATED_NAMES || []).forEach(function (nm) {
      if (nm.length !== 2) return;
      var a = map[nm.charAt(0)], b = map[nm.charAt(1)];
      if (!a || !b || a === b) return;
      var ng = (a.g === 'm' && b.g === 'm') ? 'm' : ((a.g === 'f' && b.g === 'f') ? 'f' : 'n');
      if (gender === 'f' && ng === 'm') return;
      if (gender === 'm' && ng === 'f') return;
      var sc = 0.8 + rng() * 1.5;
      if (a.styles.indexOf(style) >= 0) sc += 2.2;
      if (b.styles.indexOf(style) >= 0) sc += 2.2;
      if (gender === 'n') sc += ng === 'n' ? 0.9 : 0.15;
      else sc += ng === gender ? 1.2 : 0.55;
      for (var i = 0; i < kws.length; i++) {
        if (a.tags.indexOf(kws[i]) >= 0 || b.tags.indexOf(kws[i]) >= 0) sc += 1.8;
      }
      out.push({ name: nm, a: a, b: b, sc: sc });
    });
    out.sort(function (x, y) { return y.sc - x.sc; });
    return out;
  }

  function generateNames(enName, style, gender, kws, round) {
    var seedStr = [String(enName || '').trim().toLowerCase(), style, gender, kws.slice().sort().join(','), round].join('|');
    var rng = mulberry32(hashStr(seedStr));
    var scored = KN.SYLLABLES.map(function (s) { return { s: s, sc: scoreSyllable(s, style, gender, kws, rng) }; });
    scored.sort(function (a, b) { return b.sc - a.sc; });
    var ranked = scored.map(function (x) { return x.s; });

    var pool1 = scored.map(function (x) { return { s: x.s, sc: x.sc + leadingBonus(x.s) }; }).sort(function (a, b) { return b.sc - a.sc; }).map(function (x) { return x.s; });
    var pool2 = scored.map(function (x) { return { s: x.s, sc: x.sc + endingBonus(x.s) }; }).sort(function (a, b) { return b.sc - a.sc; }).map(function (x) { return x.s; });

    var results = [], usedPairs = {}, usedFirst = {}, usedSecond = {};
    var curated = curatedCandidates(style, gender, kws, rng);
    var guard = 0;
    while (results.length < 3 && guard < 90) {
      guard++;
      var s1 = null, s2 = null;
      // 1) 큐레이션된 자연스러운 이름에서 먼저 고른다
      if (curated.length >= 6) {
        for (var cTry = 0; cTry < 14 && !s2; cTry++) {
          var cc = pickWeightedTop(curated, rng);
          if (usedPairs[cc.name]) continue;
          if (usedSecond[cc.b.ko] && cTry < 10) continue;
          s1 = cc.a; s2 = cc.b;
        }
      }
      // 2) 부족하면 음절 점수 기반 알고리즘 조합으로 채운다
      if (!s2) {
        s1 = pickWeightedTop(pool1, rng);
        if (usedFirst[s1.ko] && guard < 60) continue;
        // 둘째 음절: 첫 음절과 다르고, 받침이 무거운 글자는 뒤로 밀리며, 모음이 부딪히는 조합(우+은 등)은 피한다
        for (var tryN = 0; tryN < 16; tryN++) {
          var cand = pickWeightedTop(pool2, rng);
          if (usedSecond[cand.ko] && tryN < 12) continue;
          if (!pairOK(s1, cand)) continue;
          s2 = cand; break;
        }
        if (!s2) continue;
      }
      var pairKey = s1.ko + s2.ko;
      if (usedPairs[pairKey]) continue;
      usedPairs[pairKey] = true;
      usedFirst[s1.ko] = true;
      usedSecond[s2.ko] = true;
      var surname = KN.SURNAMES[Math.floor(rng() * KN.SURNAMES.length)];
      var r = {
        surname: surname, s1: s1, s2: s2,
        enSource: String(enName || '').trim(),
        style: style, gender: gender, keywords: kws.slice()
      };
      r.full = fullNameOf(r);
      r.ro = roOf(r);
      r.id = r.full + '|' + r.enSource.toLowerCase();
      results.push(r);
    }
    return results;
  }

  function matchedKeywords(r) {
    var found = [];
    (r.keywords || []).forEach(function (k) { if (r.s1.tags.indexOf(k) >= 0 || r.s2.tags.indexOf(k) >= 0) found.push(k); });
    if (found.length === 0) found = defaultKeywords(r.style);
    if (found.length === 1) {
      var alt = defaultKeywords(r.style).filter(function (k) { return k !== found[0]; })[0];
      found.push(alt || 'calm');
    }
    return found.slice(0, 2);
  }
  function kwPhrase(id) {
    for (var i = 0; i < KN.KEYWORDS.length; i++) if (KN.KEYWORDS[i].id === id) return KN.KEYWORDS[i].phrase[state.lang];
    return '';
  }
  function sylDescKo(s) {
    if (s.nat) return '순우리말 ‘' + s.mean.ko + '’';
    return s.hanja + ' ‘' + s.mean.ko + '’';
  }
  function meaningFor(r) {
    var kws = matchedKeywords(r);
    var p1 = kwPhrase(kws[0]), p2 = kwPhrase(kws[1]);
    if (state.lang === 'ko') {
      var desc = fill(t('meaningTpl'), {
        full: r.full, eun: eun(r.full), p1: p1, gwa: gwa(p1), p2: p2,
        s1: r.s1.ko, e1: eun(r.s1.ko), m1: r.s1.mean.ko, n1: iraneun(r.s1.mean.ko),
        s2: r.s2.ko, e2: eun(r.s2.ko), m2: r.s2.mean.ko, n2: iraneun(r.s2.mean.ko)
      });
      return { desc: desc, p1: p1, p2: p2, kws: kws };
    }
    var h1 = r.s1.hanja ? ' (Hanja ' + r.s1.hanja + ')' : ' (native Korean)';
    var h2 = r.s2.hanja ? ' (Hanja ' + r.s2.hanja + ')' : ' (native Korean)';
    var ed = fill(t('meaningTpl'), {
      full: r.full, p1: p1, p2: p2,
      s1ro: r.s1.ro, s1: r.s1.ko, m1: r.s1.mean.en, h1: h1,
      s2ro: r.s2.ro, s2: r.s2.ko, m2: r.s2.mean.en, h2: h2
    });
    return { desc: ed, p1: p1, p2: p2, kws: kws };
  }
  function hanjaLineFor(r) {
    var parts = [];
    [r.s1, r.s2].forEach(function (s) {
      parts.push(s.hanja ? s.hanja + '(' + s.ko + ') ' + s.mean.ko : s.ko + ' 순우리말');
    });
    return parts.join(' · ');
  }
  function tipFor(r) {
    return fill(t('tipTpl'), { full: r.full, ro: r.ro, eun: eun(r.full) });
  }
  function copyBlobFor(r) {
    var forPart = r.enSource ? ' · for ' + r.enSource : '';
    return fill(t('copyTpl'), { full: r.full, ro: r.ro, forPart: forPart, desc: meaningFor(r).desc, tip: tipFor(r) }) + '\n' + hanjaLineFor(r);
  }

  /* ══════════════ 이름 결과 렌더 ══════════════ */
  function emptyBlock(icon, title, text) {
    return '<div class="empty"><div class="big" aria-hidden="true">' + icon + '</div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div>';
  }

  function themePickerHTML() {
    return KN.CARD_THEMES.map(function (th) {
      var sw = 'background:linear-gradient(135deg,' + th.bgTop + ' 46%,' + th.accent + ' 54%,' + th.bgBot + ' 100%)';
      return '<label class="theme-opt"><input type="radio" name="cardTheme" value="' + th.id + '"' + (state.theme === th.id ? ' checked' : '') + '><span><i style="' + sw + '" aria-hidden="true"></i>' + esc(L(th.ko, th.en)) + '</span></label>';
    }).join('');
  }

  function sylTile(ko, top, bottom) {
    return '<div class="syl"><span class="s-ko">' + esc(ko) + '</span><span class="s-hz">' + esc(top) + '</span><span class="s-m">' + esc(bottom) + '</span></div>';
  }

  function nameCardHTML(r, idx) {
    var saved = isSavedId(r.id);
    var m = meaningFor(r);
    var forWho = r.enSource ? '<span class="for-who">' + esc(fill(t('forWho'), { name: r.enSource })) + '</span>' : '';
    var h = '';
    h += '<article class="ncard" data-ridx="' + idx + '">';
    h += '<div class="ncard-top"><div>';
    h += '<div class="rank">NO. 0' + (idx + 1) + '</div>';
    h += '<h3>' + esc(r.full) + '</h3>';
    h += '<p class="ro">' + esc(r.ro) + forWho + '</p>';
    h += '</div>';
    h += '<button type="button" class="icon-btn heart-btn' + (saved ? ' saved' : '') + '" data-act="save" data-ridx="' + idx + '" aria-label="' + esc(saved ? t('savedBtn') : t('saveBtn')) + '" title="' + esc(saved ? t('savedBtn') : t('saveBtn')) + '" aria-pressed="' + (saved ? 'true' : 'false') + '">' + (saved ? '♥' : '♡') + '</button>';
    h += '</div>';
    h += '<p class="meaning">' + esc(m.desc) + '</p>';
    h += '<div class="syl-row">';
    h += sylTile(r.surname.ko, r.surname.hanja, r.surname.mean[state.lang]);
    h += sylTile(r.s1.ko, r.s1.hanja || t('cardNative'), r.s1.mean[state.lang]);
    h += sylTile(r.s2.ko, r.s2.hanja || t('cardNative'), r.s2.mean[state.lang]);
    h += '</div>';
    h += '<div class="tip-row"><span class="tip-ic" aria-hidden="true">🗣️</span><span>' + esc(tipFor(r)) + '</span></div>';
    h += '<p class="hint" style="margin-top:8px">' + esc(fill(t('meaningHz'), { hz: hanjaLineFor(r) })) + '</p>';
    h += '<div class="save-row">';
    h += '<button type="button" class="btn small" data-act="speak" data-ridx="' + idx + '">🔊 ' + esc(t('listenBtn')) + '</button>';
    h += '<button type="button" class="btn small gold" data-act="png" data-ridx="' + idx + '">🖼️ ' + esc(t('pngBtn')) + '</button>';
    h += '<button type="button" class="btn small" data-act="copy" data-ridx="' + idx + '">📋 ' + esc(t('copyBtn')) + '</button>';
    h += '</div></article>';
    return h;
  }

  function renderNameResults() {
    var box = $('#nameResults');
    if (!state.currentNames.length) {
      box.innerHTML = emptyBlock('✨', t('emptyTitle'), t('emptyText'));
      return;
    }
    var h = '';
    h += '<div class="results-bar"><h3 class="results-title">' + esc(t('resTitle')) + '<small>' + esc(t('resSub')) + '</small></h3>';
    h += '<div class="results-actions"><button type="button" class="btn gold small" data-act="shuffle">🔄 ' + esc(t('shuffleBtn')) + '</button></div></div>';
    h += '<div class="theme-picker"><span>' + esc(t('themeLabel')) + '</span>' + themePickerHTML() + '</div>';
    h += '<div class="name-list">' + state.currentNames.map(function (r, i) { return nameCardHTML(r, i); }).join('') + '</div>';
    h += '<p class="mini-note">' + esc(t('funNote')) + '</p>';
    box.innerHTML = h;
  }

  function runGenerate(resetRound) {
    var enName = ($('#enName').value || '').trim();
    if (resetRound) state.round = 0;
    state.currentNames = generateNames(enName, state.style, state.gender, state.keywords, state.round);
    renderNameResults();
  }

  /* ══════════════ 12지신 띠 ══════════════ */
  function zodiacIndexForYear(y) { return (((y - 4) % 12) + 12) % 12; }
  function localDateStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function sameSignYears(zIdx, baseYear) {
    var cur = baseYear;
    var start = cur - ((((cur - 4) % 12) + 12) % 12 - zIdx + 12) % 12;
    while (zodiacIndexForYear(start) !== zIdx) start--;
    var list = [];
    for (var k = 0; k < 7; k++) list.push(start - 12 * k);
    return list;
  }
  function luckyFor(zIdx) {
    var h = hashStr(localDateStr() + '|' + zIdx + '|kname-lucky');
    var color = KN.COLORS[h % KN.COLORS.length];
    var num = ((h >>> 8) % 99) + 1;
    return { color: color, num: num };
  }

  function renderZodiacEmpty() {
    $('#zResult').innerHTML = emptyBlock('🐲', t('zEmptyTitle'), t('zEmptyText'));
  }

  function renderZodiacResult() {
    var box = $('#zResult');
    var z = state.zodiac;
    if (!z) { renderZodiacEmpty(); return; }
    var idx = z.idx;
    var sign = KN.ZODIAC[idx];
    var prev = KN.ZODIAC[(idx + 11) % 12];
    var years = sameSignYears(idx, 2026);
    var lucky = luckyFor(idx);
    var label = L(sign.koLabel, sign.enLabel);
    var h = '';
    h += '<div class="zodiac-hero">';
    h += '<div class="z-emoji" aria-hidden="true">' + sign.emoji + '</div>';
    h += '<div class="z-main">';
    h += '<h3><small>' + esc(L(sign.ko, sign.en)) + ' · ' + esc(sign.gift[state.lang]) + '</small>' + esc(label) + '</h3>';
    h += '<p class="z-years">' + esc(fill(t('zBorn'), { year: z.year, sign: label })) + ' · ' + esc(fill(t('zSame'), { years: years.join(', ') })) + '</p>';
    h += '<p class="z-desc">' + esc(sign.desc[state.lang]) + '</p>';
    h += '</div></div>';

    h += '<div class="z-grid">';
    h += '<div class="z-card"><h4><i aria-hidden="true">💫</i>' + esc(t('zKwLabel')) + '</h4><div class="tag-row">' + sign.kw[state.lang].map(function (k) { return '<span class="tag">' + esc(k) + '</span>'; }).join('') + '</div></div>';

    h += '<div class="z-card"><h4><i aria-hidden="true">🤝</i>' + esc(t('zMatchLabel')) + '</h4><ul class="match-list">';
    sign.best.forEach(function (bi, k) {
      var b = KN.ZODIAC[bi];
      var qual = sign.quals[k] === 'trine' ? 'trine' : 'friend';
      var reason = qual === 'trine'
        ? fill(t('trine'), { a: sign.gift[state.lang], b: b.gift[state.lang] })
        : t('friend');
      h += '<li><span class="m-emoji" aria-hidden="true">' + b.emoji + '</span><span><b>' + esc(L(b.koLabel, b.enLabel)) + '</b><small>' + esc(reason) + '</small></span></li>';
    });
    h += '</ul></div>';

    h += '<div class="z-card"><h4><i aria-hidden="true">🎬</i>' + esc(t('zVibeLabel')) + '</h4><p class="vibe-text">' + esc(sign.vibe[state.lang]) + '</p></div>';

    h += '<div class="z-card"><h4><i aria-hidden="true">🍀</i>' + esc(t('zLuckyLabel')) + '</h4><div class="lucky-wrap">';
    h += '<div class="lucky-box"><span class="lucky-swatch" style="background:' + lucky.color.hex + '" aria-hidden="true"></span><span><small>' + esc(t('luckyColor')) + '</small><b>' + esc(L(lucky.color.ko, lucky.color.en)) + '</b><em>' + esc(lucky.color.hex) + '</em></span></div>';
    h += '<div class="lucky-box"><span class="lucky-num" aria-hidden="true">' + lucky.num + '</span><span><small>' + esc(t('luckyNum')) + '</small><b>' + esc(L('오늘은 ' + lucky.num + '이 행운!', 'Feeling lucky with ' + lucky.num + '!')) + '</b><em>' + esc(localDateStr()) + '</em></span></div>';
    h += '</div></div>';
    h += '</div>';

    h += '<div class="seollal-note"><span class="n-ic" aria-hidden="true">🌙</span><span><b>' + esc(t('seollalTitle')) + '</b><br>' + t('seollalBody') + '</span></div>';
    if (z.month === 1 || z.month === 2) {
      h += '<div class="seollal-note"><span class="n-ic" aria-hidden="true">📅</span><span>' + fill(t('monthWarn'), { prev: esc(L(prev.koLabel, prev.enLabel)) + ' ' + prev.emoji }) + '</span></div>';
    }
    h += '<p class="zodiac-foot-note">' + esc(t('zFootNote')) + '</p>';
    box.innerHTML = h;
  }

  function runZodiac() {
    var raw = ($('#zYear').value || '').replace(/[^0-9]/g, '');
    var y = parseInt(raw, 10);
    if (!raw || isNaN(y) || y < 1900 || y > 2100) {
      toast(t('toastEnterYear'));
      return;
    }
    var mSel = $('#zMonth').value;
    var m = mSel ? parseInt(mSel, 10) : 0;
    state.zodiac = { year: y, month: m, idx: zodiacIndexForYear(y) };
    renderZodiacResult();
    // 이름 짓기 폼의 선택 출생 연도가 비어 있으면 함께 채워 준다
    var ny = $('#zYearOpt');
    if (ny && !ny.value) ny.value = String(y);
    renderNameResults();
  }

  function buildMonthOptions() {
    var sel = $('#zMonth');
    var cur = sel.value;
    var names = state.lang === 'ko'
      ? ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월']
      : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var h = '<option value="">' + esc(t('monthNone')) + '</option>';
    for (var i = 1; i <= 12; i++) h += '<option value="' + i + '">' + esc(names[i - 1]) + '</option>';
    sel.innerHTML = h;
    sel.value = cur || '';
  }

  /* ══════════════ 한글 발음 변환기 ══════════════ */
  var CHO_LIST = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var CONS_MAP = { b: 7, c: 15, d: 3, f: 17, g: 0, h: 18, j: 12, k: 15, l: 5, m: 6, n: 2, p: 17, q: 15, r: 5, s: 9, t: 16, v: 7, w: 11, x: 12, z: 12 };
  var DIGRAPH_ONSET = { ch: 14, sh: 9, th: 9, ph: 17, wh: 18, ck: 15, ng: 11 };
  var CODA_MAP = { b: 17, p: 17, f: 17, m: 16, l: 8, r: 8, n: 4, g: 1, k: 1, c: 1, x: 1, s: 19, t: 19, d: 7, z: 19, j: 22, h: 0, v: 17, q: 1 };

  var VOWEL_PATTERNS = [
    ['eigh', [5, 20]], ['igh', [0, 20]],
    ['ai', [5, 20]], ['ay', [5, 20]], ['ei', [5, 20]], ['ey', [5, 20]],
    ['ee', [20]], ['ea', [20]], ['ie', [20]],
    ['oo', [13]], ['ou', [0, 13]], ['ow', [0, 13]],
    ['oa', [8]], ['oi', [8, 20]], ['oy', [8, 20]], ['oe', [8, 20]],
    ['au', [8]], ['aw', [8]], ['ew', [17]], ['eu', [18]], ['ue', [17]], ['ui', [16]],
    ['ya', [2]], ['ye', [7]], ['yo', [12]], ['yu', [17]], ['yae', [3]],
    ['wa', [9]], ['wae', [10]], ['we', [15]], ['wi', [16]], ['wo', [14]], ['wu', [13]],
    ['y', [20]],
    ['a', [0]], ['e', [5]], ['i', [20]], ['o', [8]], ['u', [13]]
  ].sort(function (a, b) { return b[0].length - a[0].length; });

  var GLIDE_W = { a: 9, e: 15, i: 16, o: 14, u: 13 };

  function isVowelChar(c) { return c === 'y' || 'aeiou'.indexOf(c) >= 0; }
  function choFor(letter, nextChar) {
    if (letter === 'c') {
      if (nextChar && 'eiy'.indexOf(nextChar) >= 0) return 9; // c + e/i/y → ㅅ
      return 15;
    }
    if (letter === 'g') {
      if (nextChar && 'eiy'.indexOf(nextChar) >= 0) return 12; // g + e/i/y → ㅈ
      return 0;
    }
    var m = CONS_MAP[letter];
    return m == null ? 11 : m;
  }

  function parseClusterUnits(str, nextVowelChar) {
    var units = [], i = 0;
    while (i < str.length) {
      var two = str.substr(i, 2);
      if (two.length === 2 && DIGRAPH_ONSET[two] != null) {
        var l = two.charAt(0);
        var cho = DIGRAPH_ONSET[two];
        if (two === 'ng') cho = 11;
        units.push({ letters: two, cho: cho, codaLetter: l });
        i += 2;
      } else {
        var ch = str.charAt(i);
        var nx = i === str.length - 1 ? nextVowelChar : str.charAt(i + 1);
        units.push({ letters: ch, cho: choFor(ch, nx), codaLetter: ch });
        i++;
      }
    }
    return units;
  }

  /* 자음 묶음을 첫 음절 받침(있으면) + 다음 음절 초성으로 분해 */
  function clusterToOnset(cons, nextVowelChar) {
    var out = { pre: [], cho: 11, w: false };
    if (!cons) return out;
    var units = parseClusterUnits(cons, nextVowelChar);
    if (units.length === 1) { out.cho = units[0].cho; return out; }
    // s + 자음 → '스' 받침 없는 음절 추가 후 나머지 처리
    if (units[0].letters === 's' && units.length >= 2) {
      out.pre.push(9); // 스
      var rest = units.slice(1);
      if (rest.length === 1) { out.cho = rest[0].cho; return out; }
      // stop + liquid (예: str)
      var r0 = rest[0], r1 = rest[1];
      if ('bcdfgkp t'.indexOf(r0.letters) >= 0 && (r1.letters === 'l' || r1.letters === 'r') && rest.length === 2) {
        out.pre.push(r0.cho); // ㅌ + ㅡ = 트
        out.cho = r1.cho;
        return out;
      }
      out.pre.push(r0.cho);
      out.cho = r1.cho;
      return out;
    }
    // stop + liquid (예: gr, cl, br)
    if (units.length === 2) {
      var liq = units[1].letters;
      if (liq === 'l' || liq === 'r') {
        out.pre.push(units[0].cho); // 으 epenthesis
        out.cho = units[1].cho;
        return out;
      }
    }
    // 그 외: 첫 자음은 '으'로 떼고 나머지로 초성
    out.pre.push(units[0].cho);
    out.cho = units[units.length - 1].cho;
    return out;
  }

  function readVowelAt(w, pos, pendingW) {
    if (pendingW) {
      var c0 = w.charAt(pos);
      if (GLIDE_W[c0] != null) {
        // qu 다음: qua→콰, qui→퀴 ...
        if (w.substr(pos, 2) === 'ua') return { jungs: [9], next: pos + 2 };
        return { jungs: [GLIDE_W[c0]], next: pos + 1 };
      }
    }
    for (var i = 0; i < VOWEL_PATTERNS.length; i++) {
      var p = VOWEL_PATTERNS[i][0];
      if (w.substr(pos, p.length) === p) return { jungs: VOWEL_PATTERNS[i][1], next: pos + p.length };
    }
    return { jungs: [18], next: pos + 1 };
  }

  function boostLastVowel(w) {
    var last = -1;
    for (var i = w.length - 1; i >= 0; i--) { if ('aeiouy'.indexOf(w.charAt(i)) >= 0) { last = i; break; } }
    if (last < 0) return w;
    var c = w.charAt(last);
    var rep = c === 'a' ? 'ai' : (c === 'i' || c === 'y') ? 'ai' : c;
    return w.slice(0, last) + rep + w.slice(last + 1);
  }

  function attachCoda(syls, cons, epFlag) {
    var c = cons.replace(/h$/, '');
    if (!c) return;
    if (epFlag) {
      var lastCh = c.charAt(c.length - 1);
      var ch = choFor(lastCh, '');
      if (lastCh === 'c') ch = 9; // grace → 스
      syls.push({ cho: ch, jung: 18, jong: 0 });
      return;
    }
    if (c === 'ng') { syls[syls.length - 1].jong = 21; return; }
    if (c === 'x') { syls[syls.length - 1].jong = 1; syls.push({ cho: 9, jung: 18, jong: 0 }); return; } // 맥스
    if (c === 's') { syls.push({ cho: 9, jung: 18, jong: 0 }); return; } // 스
    if (c === 'z') { syls.push({ cho: 12, jung: 18, jong: 0 }); return; } // 즈
    if (c === 'c') { syls.push({ cho: 15, jung: 18, jong: 0 }); return; } // 크
    if (c === 'j') { syls.push({ cho: 12, jung: 20, jong: 0 }); return; }
    if (c.length === 1) {
      var cd = CODA_MAP[c];
      if (cd) syls[syls.length - 1].jong = cd;
      return;
    }
    // 묵음 r/l + 자음 (Mark → 마크, Bert → 버트)
    if ((c.charAt(0) === 'r' || c.charAt(0) === 'l') && c.length >= 2) {
      var rest = c.slice(1);
      if (rest === 's') { syls.push({ cho: 9, jung: 18, jong: 0 }); return; }
      if (rest === 'z') { syls.push({ cho: 12, jung: 18, jong: 0 }); return; }
      if (rest === 'x') { syls[syls.length - 1].jong = 1; syls.push({ cho: 9, jung: 18, jong: 0 }); return; }
      if (rest === 'ng') { syls[syls.length - 1].jong = 21; return; }
      if (rest.length === 1) { syls.push({ cho: choFor(rest, ''), jung: 18, jong: 0 }); return; }
      c = rest;
    }
    // 자음 + t/d (Hunt → 헌트, Bond → 본드)
    var tail = c.charAt(c.length - 1);
    if (c.length >= 2 && (tail === 't' || tail === 'd') && c.charAt(0) !== tail) {
      var cd1 = CODA_MAP[c.charAt(0)];
      if (cd1) syls[syls.length - 1].jong = cd1;
      syls.push({ cho: tail === 't' ? 16 : 3, jung: 18, jong: 0 });
      return;
    }
    var cd2 = CODA_MAP[c.charAt(0)];
    if (cd2) syls[syls.length - 1].jong = cd2;
  }

  function normalizeEnglish(raw) {
    var w = String(raw || '').toLowerCase();
    try { w = w.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* 구형 브라우저 */ }
    w = w.replace(/[^a-z]/g, '');
    if (!w) return '';
    w = w.replace(/^(kn|gn|wr|ps|pn)/, function (m) { return m.slice(1); });
    w = w.replace(/gh/g, '');
    return w;
  }

  function transliterate(raw) {
    var w = normalizeEnglish(raw);
    if (!w) return [];
    var syls = [];
    var epFlag = false;
    if (w.length > 2 && /[bcdfgklmnprstvz]e$/.test(w)) {
      if (/ce$/.test(w)) w = w.slice(0, -2) + 's';
      else w = w.slice(0, -1);
      epFlag = true;
      w = boostLastVowel(w);
    }
    w = w.replace(/([aeiou])h$/, '$1');

    var i = 0, pendingOnset = null; // pendingOnset: 다음 음절 초성 (숫자 인덱스)
    var guard = 0;
    while (i < w.length && guard < 120) {
      guard++;
      var onsetInfo;
      if (pendingOnset != null) {
        onsetInfo = { pre: [], cho: pendingOnset, w: false };
        pendingOnset = null;
      } else {
        var start = i;
        while (i < w.length && !isVowelChar(w.charAt(i))) i++;
        var cons = w.slice(start, i);
        if (i >= w.length) {
          if (syls.length) attachCoda(syls, cons, epFlag);
          break;
        }
        onsetInfo = clusterToOnset(cons, w.charAt(i));
      }
      var vres = readVowelAt(w, i, onsetInfo.w);
      i = vres.next;
      onsetInfo.pre.forEach(function (cho) { syls.push({ cho: cho, jung: 18, jong: 0 }); });
      for (var k = 0; k < vres.jungs.length; k++) {
        syls.push({ cho: k === 0 ? onsetInfo.cho : 11, jung: vres.jungs[k], jong: 0 });
      }
      // 모음 뒤 자음 묶음 처리
      var j = i;
      while (j < w.length && !isVowelChar(w.charAt(j))) j++;
      var after = w.slice(i, j);
      if (!after) continue;
      if (j < w.length) {
        var units = parseClusterUnits(after, w.charAt(j));
        if (units.length === 1) {
          pendingOnset = units[0].cho;
        } else {
          var cd = CODA_MAP[units[0].codaLetter];
          if (units[0].letters.length === 2) cd = CODA_MAP[units[0].letters.charAt(0)];
          if (cd) syls[syls.length - 1].jong = cd;
          var restUnits = units.slice(1);
          pendingOnset = restUnits[restUnits.length - 1].cho;
        }
        i = j;
      } else {
        attachCoda(syls, after, epFlag);
        i = j;
      }
    }
    var out = [], buf = '';
    for (var n = 0; n < syls.length; n++) {
      var s = syls[n];
      var code = 0xAC00 + (s.cho * 21 + s.jung) * 28 + s.jong;
      out.push(String.fromCharCode(code));
      buf += String.fromCharCode(code);
    }
    return out;
  }

  function soundResultFor(raw) {
    var cleaned = String(raw || '').replace(/[^A-Za-z\uAC00-\uD7A3\s'-]/g, '').trim();
    if (!cleaned) return null;
    if (/[\uAC00-\uD7A3]/.test(cleaned)) {
      return { ko: cleaned.replace(/\s+/g, ''), syls: cleaned.replace(/\s+/g, '').split(''), src: 'ko' };
    }
    var key = cleaned.toLowerCase().replace(/[^a-z]/g, '');
    if (!key) return null;
    if (Object.prototype.hasOwnProperty.call(KN.NAME_DICT, key)) {
      var k = KN.NAME_DICT[key];
      return { ko: k, syls: k.split(''), src: 'dict', input: cleaned };
    }
    // 사전에 없는 이름은 규칙 기반 변환으로
    var syls = transliterate(cleaned);
    return { ko: syls.join(''), syls: syls, src: 'rule', input: cleaned };
  }

  function renderSound() {
    var box = $('#sOut');
    var res = soundResultFor($('#sInput').value);
    if (!res) {
      box.innerHTML = '<div class="s-src">' + esc(t('sSrcNone')) + '</div><div class="s-big small" aria-hidden="true">—</div>';
      return;
    }
    var srcLabel = res.src === 'dict' ? t('sSrcDict') : res.src === 'ko' ? t('sSrcKo') : t('sSrcRule');
    var inputShow = res.input ? '“' + esc(res.input) + '” → ' : '';
    var h = '';
    h += '<div class="s-src">' + inputShow + '<b>' + esc(srcLabel) + '</b></div>';
    h += '<div class="s-big">' + esc(res.ko) + '</div>';
    h += '<div class="sound-syls">' + res.syls.map(function (ch, idx) {
      return '<div class="sound-syl"><b>' + esc(ch) + '</b><small>' + esc(t('sSylLabel') + ' ' + (idx + 1)) + '</small></div>';
    }).join('') + '</div>';
    h += '<div class="sound-actions">';
    h += '<button type="button" class="btn small" data-act="s-speak">🔊 ' + esc(t('sListen')) + '</button>';
    h += '<button type="button" class="btn small gold" data-act="s-copy">📋 ' + esc(t('sCopy')) + '</button>';
    h += '</div>';
    box.innerHTML = h;
  }

  function buildQuickChips() {
    var names = ['Emily', 'Daniel', 'Olivia', 'Liam', 'Sophia', 'Chloe', 'Ethan', 'Hannah', 'Yuki', 'Yuna', 'Kai', 'Sora'];
    $('#quickRow').innerHTML = '<span>' + esc(t('sTry')) + '</span>' + names.map(function (n) {
      return '<button type="button" class="quick-chip" data-quick="' + n + '">' + n + '</button>';
    }).join('');
  }

  /* ══════════════ 저장함 렌더 ══════════════ */
  function fmtDate(ts) {
    try {
      return new Date(ts).toLocaleDateString(state.lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) { return ''; }
  }

  function renderSaved() {
    var wrap = $('#savedWrap');
    var arr = state.saved;
    if (!arr.length) {
      wrap.innerHTML = '<div class="empty"><div class="big" aria-hidden="true">🤍</div><h3>' + esc(t('savedEmptyTitle')) + '</h3><p>' + esc(t('savedEmptyText')) + '</p><div style="margin-top:16px"><button type="button" class="btn coral" data-act="go-make">✨ ' + esc(t('goMake')) + '</button></div></div>';
      return;
    }
    var h = '<div class="saved-head"><span class="saved-count">' + esc(fill(t('savedCount'), { n: String(arr.length) })).replace(String(arr.length), '<b>' + arr.length + '</b>') + '</span></div>';
    h += '<div class="saved-list">';
    arr.forEach(function (item) {
      var r = { full: item.full, ro: item.ro, enSource: item.enSource, surname: item.surname, s1: item.s1, s2: item.s2, keywords: item.keywords || [], style: item.style, gender: item.gender };
      var m = meaningFor(r);
      var armed = state.armedRemove === item.id;
      h += '<article class="scard" data-sid="' + esc(item.id) + '">';
      h += '<div class="scard-top"><div><h3>' + esc(item.full) + '</h3><p class="ro">' + esc(item.ro) + '</p><p class="s-meta">' + esc(fill(t('savedOn'), { date: fmtDate(item.ts) })) + (item.enSource ? ' · for ' + esc(item.enSource) : '') + '</p></div><span class="heart-btn saved icon-btn" aria-hidden="true" style="pointer-events:none">♥</span></div>';
      h += '<p class="s-mean">' + esc(m.desc) + '</p>';
      h += '<div class="save-row">';
      h += '<button type="button" class="btn small" data-act="saved-speak" data-sid="' + esc(item.id) + '">🔊 ' + esc(t('listenBtn')) + '</button>';
      h += '<button type="button" class="btn small gold" data-act="saved-png" data-sid="' + esc(item.id) + '">🖼️ ' + esc(t('savedPng')) + '</button>';
      h += '<button type="button" class="btn small' + (armed ? ' danger-armed' : '') + '" data-act="saved-remove" data-sid="' + esc(item.id) + '">' + esc(armed ? t('removeArmed') : '🗑 ' + t('removeBtn')) + '</button>';
      h += '</div></article>';
    });
    h += '</div>';
    wrap.innerHTML = h;
  }

  /* ══════════════ 네임카드 Canvas (1080×1350 PNG) ══════════════ */
  function themeById(id) {
    for (var i = 0; i < KN.CARD_THEMES.length; i++) if (KN.CARD_THEMES[i].id === id) return KN.CARD_THEMES[i];
    return KN.CARD_THEMES[0];
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, maxWidth, maxLines) {
    // 공백 기준 줄바꿈 (한 단어가 너무 길면 글자 단위로 강제 분할)
    var words = String(text).split(/\s+/).filter(Boolean);
    var lines = [], cur = '';
    for (var w = 0; w < words.length; w++) {
      var word = words[w];
      var test = cur ? cur + ' ' + word : word;
      if (ctx.measureText(test).width <= maxWidth) { cur = test; continue; }
      if (cur) { lines.push(cur); cur = ''; }
      if (ctx.measureText(word).width > maxWidth) {
        var part = '';
        for (var i = 0; i < word.length; i++) {
          var t2 = part + word.charAt(i);
          if (ctx.measureText(t2).width > maxWidth && part) { lines.push(part); part = word.charAt(i); }
          else part = t2;
        }
        cur = part;
      } else cur = word;
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines || lines.length);
  }

  function drawNameCard(nameObj, themeId) {
    var W = 1080, H = 1350;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var th = themeById(themeId);
    var isNight = th.id === 'night';

    // 배경 그라디언트
    var g = ctx.createLinearGradient(0, 0, W * .35, H);
    g.addColorStop(0, th.bgTop);
    g.addColorStop(1, th.bgBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 테마 장식
    ctx.save();
    if (th.id === 'hanji') {
      // 은은한 한지 원형 문양
      ctx.strokeStyle = 'rgba(184,147,82,.16)';
      ctx.lineWidth = 2;
      for (var r = 0; r < 4; r++) { ctx.beginPath(); ctx.arc(W - 80, 90, 150 + r * 78, 0, Math.PI * 2); ctx.stroke(); }
      for (var r2 = 0; r2 < 3; r2++) { ctx.beginPath(); ctx.arc(60, H - 60, 130 + r2 * 70, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = 'rgba(184,147,82,.10)';
      ctx.beginPath(); ctx.arc(W - 150, 150, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(130, H - 130, 7, 0, Math.PI * 2); ctx.fill();
    } else if (isNight) {
      // 별 점 + 골드 라인
      for (var s = 0; s < 46; s++) {
        var sx = (s * 197 + 83) % W, sy = (s * 331 + 61) % H, sr = (s % 4 === 0) ? 3.2 : 1.6;
        ctx.fillStyle = 'rgba(250,247,242,' + (0.18 + (s % 5) * 0.09) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(217,179,107,.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(W - 60, 80, 190, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(W - 60, 80, 250, 0, Math.PI * 2); ctx.stroke();
      var mg = ctx.createRadialGradient(W - 190, 210, 10, W - 190, 210, 160);
      mg.addColorStop(0, 'rgba(217,179,107,.28)'); mg.addColorStop(1, 'rgba(217,179,107,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(W - 190, 210, 160, 0, Math.PI * 2); ctx.fill();
    } else {
      // 벚꽃 크림: 꽃잎 타원들
      for (var p = 0; p < 26; p++) {
        var px = (p * 263 + 60) % W, py = (p * 179 + 40) % H;
        var ang = (p * 47) % 360 * Math.PI / 180;
        var sc = 0.6 + (p % 5) * 0.16;
        ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
        ctx.fillStyle = 'rgba(232,111,90,' + (0.10 + (p % 4) * 0.05) + ')';
        ctx.beginPath(); ctx.ellipse(0, 0, 26 * sc, 12 * sc, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (var c = 0; c < 3; c++) { ctx.strokeStyle = 'rgba(232,111,90,.14)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(70, 70, 120 + c * 70, 0, Math.PI * 2); ctx.stroke(); }
    }
    ctx.restore();

    // 프레임
    ctx.strokeStyle = th.line; ctx.lineWidth = 2.5; ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.strokeStyle = th.line; ctx.lineWidth = 1; ctx.strokeRect(60, 60, W - 120, H - 120);

    // 상단 라벨
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = th.accent;
    ctx.font = '700 27px ' + SANS;
    ctx.fillText('K - N A M E   S T U D I O', 100, 128);
    ctx.textAlign = 'right';
    ctx.fillStyle = th.sub;
    ctx.font = '600 25px ' + SANS;
    ctx.fillText('한국어 이름 · 띠 테스트', W - 100, 128);

    // 띠 아이콘 배지 (없으면 브랜드 '가' 인장)
    var cx = W / 2, cy = 300, rad = 86;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = isNight ? 'rgba(250,247,242,.07)' : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = th.accent; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, rad - 12, 0, Math.PI * 2);
    ctx.lineWidth = 1.5; ctx.strokeStyle = th.line; ctx.stroke();
    var zod = nameObj.zod;
    if (zod && KN.ZODIAC[zod.idx]) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '86px ' + SANS;
      ctx.fillText(KN.ZODIAC[zod.idx].emoji, cx, cy + 4);
    } else {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = th.accent;
      ctx.font = '700 84px ' + SERIF;
      ctx.fillText('가', cx, cy + 6);
    }

    // 큰 한글 이름
    var full = nameObj.full;
    var fs = 172;
    ctx.font = '700 ' + fs + 'px ' + SERIF;
    while (ctx.measureText(full).width > 860 && fs > 96) { fs -= 8; ctx.font = '700 ' + fs + 'px ' + SERIF; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = th.text;
    ctx.fillText(full, W / 2, 545);

    // 로마자
    ctx.fillStyle = th.accent;
    ctx.font = '600 56px ' + SERIF;
    var roFs = 56;
    ctx.font = '600 ' + roFs + 'px ' + SERIF;
    while (ctx.measureText(nameObj.ro).width > 860 && roFs > 34) { roFs -= 4; ctx.font = '600 ' + roFs + 'px ' + SERIF; }
    ctx.fillText(nameObj.ro, W / 2, 628);

    // 구분선
    ctx.strokeStyle = th.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2 - 70, 676); ctx.lineTo(W / 2 + 70, 676); ctx.stroke();

    // for 이름
    if (nameObj.enSource) {
      ctx.fillStyle = th.sub;
      ctx.font = 'italic 600 40px ' + SANS;
      ctx.fillText(fill(t('cardFor'), { name: nameObj.enSource }), W / 2, 746);
    }

    // 뜻 문장 (키워드 기반, 언어별)
    var m = meaningFor(nameObj);
    var meaning = state.lang === 'ko'
      ? fill(t('cardMeaning'), { a: m.p1, b: m.p2 })
      : fill(t('cardMeaning'), { a: cap(m.p1), b: cap(m.p2) });
    ctx.fillStyle = th.text;
    ctx.font = '600 42px ' + SANS;
    var mlines = wrapText(ctx, meaning, 850, 2);
    var my = nameObj.enSource ? 826 : 800;
    mlines.forEach(function (line, idx) { ctx.fillText(line, W / 2, my + idx * 58); });
    my += mlines.length * 58;

    // 음절 + 한자 한 줄
    var syn = [];
    [nameObj.s1, nameObj.s2].forEach(function (s) {
      syn.push(s.hanja ? (s.hanja + ' ' + s.ko) : s.ko);
    });
    ctx.fillStyle = th.accent;
    ctx.font = '600 36px ' + SANS;
    ctx.fillText(syn.join('   ·   '), W / 2, my + 22);

    // 음절별 뜻 한 줄
    ctx.fillStyle = th.sub;
    ctx.font = '500 30px ' + SANS;
    var gloss = [nameObj.s1, nameObj.s2].map(function (s) { return s.ko + ' · ' + s.mean[state.lang]; }).join('   /   ');
    var glines = wrapText(ctx, gloss, 850, 2);
    glines.forEach(function (line, idx) { ctx.fillText(line, W / 2, my + 82 + idx * 42); });

    // 하단 문구
    ctx.fillStyle = th.sub;
    ctx.font = '500 25px ' + SANS;
    ctx.fillText(t('cardFunNote'), W / 2, H - 140);
    ctx.fillStyle = th.accent;
    ctx.font = '700 24px ' + SANS;
    ctx.fillText('K - N A M E   S T U D I O', W / 2, H - 100);

    // 우하단 인장
    ctx.beginPath(); ctx.arc(W - 118, H - 118, 38, 0, Math.PI * 2);
    ctx.fillStyle = th.sealBg; ctx.fill();
    ctx.fillStyle = th.sealFg;
    ctx.font = '700 34px ' + SERIF;
    ctx.textBaseline = 'middle';
    ctx.fillText('가', W - 118, H - 114);
    ctx.textBaseline = 'alphabetic';

    return canvas;
  }

  function downloadCanvas(canvas, filename) {
    function trigger(url, revoke) {
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    }
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (blob) trigger(URL.createObjectURL(blob), true);
        else trigger(canvas.toDataURL('image/png'), false);
      }, 'image/png');
    } else {
      trigger(canvas.toDataURL('image/png'), false);
    }
    toast(t('toastPng'));
  }

  function safeFile(s) { return String(s || '').replace(/[^A-Za-z0-9\uAC00-\uD7A3-]/g, '').slice(0, 24) || 'kname'; }

  function saveCardPNG(r, themeId) {
    var obj = {
      full: r.full, ro: r.ro, enSource: r.enSource,
      s1: r.s1, s2: r.s2, surname: r.surname,
      keywords: r.keywords || [], style: r.style || 'classic', gender: r.gender || 'n',
      zod: r.zod || null
    };
    var canvas = drawNameCard(obj, themeId || state.theme);
    downloadCanvas(canvas, 'kname-' + safeFile(r.full) + '-' + (themeId || state.theme) + '.png');
  }

  /* ══════════════ 출생 연도 옵션 → 띠 아이콘 ══════════════ */
  function zodForNameForm() {
    var el = $('#zYearOpt');
    if (!el) return null;
    var raw = (el.value || '').replace(/[^0-9]/g, '');
    if (!raw) return null;
    var y = parseInt(raw, 10);
    if (isNaN(y) || y < 1900 || y > 2100) return null;
    return { year: y, idx: zodiacIndexForYear(y) };
  }
  function attachZodToCurrent() {
    var z = zodForNameForm();
    state.currentNames.forEach(function (r) { r.zod = z; });
  }

  /* ══════════════ i18n 적용 ══════════════ */
  function applyI18n() {
    document.documentElement.lang = state.lang;
    $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); var v = t(k); if (typeof v === 'string') el.textContent = v; });
    $$('[data-i18n-ph]').forEach(function (el) { var k = el.getAttribute('data-i18n-ph'); el.setAttribute('placeholder', t(k)); });
    $$('[data-i18n-aria]').forEach(function (el) { var k = el.getAttribute('data-i18n-aria'); el.setAttribute('aria-label', t(k)); });
    // 언어 토글 표시
    $$('#langToggle [data-lang]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-lang') === state.lang);
    });
    // 설치 안내 단계
    fillSteps();
  }
  function fillSteps() {
    var map = { android: 'stepsAndroid', iphone: 'stepsIphone', pc: 'stepsPc' };
    Object.keys(map).forEach(function (os) {
      var ol = $('#steps' + os.charAt(0).toUpperCase() + os.slice(1));
      if (!ol) return;
      ol.innerHTML = (t(map[os]) || []).map(function (s) { return '<li>' + s + '</li>'; }).join('');
    });
  }

  function buildFormOptions() {
    $('#styleGroup').innerHTML = KN.STYLES.map(function (s) {
      return '<label class="choice" title="' + esc(L(s.noteKo, s.noteEn)) + '"><input type="radio" name="style" value="' + s.id + '"' + (s.id === state.style ? ' checked' : '') + '><span><b>' + esc(L(s.ko, s.en)) + '</b><small>' + esc(L(s.en, s.ko)) + '</small></span></label>';
    }).join('');
  }
  function buildGenderOptions() {
    var opts = [['n', 'gN'], ['f', 'gF'], ['m', 'gM']];
    $('#genderGroup').innerHTML = opts.map(function (o) {
      return '<label><input type="radio" name="gender" value="' + o[0] + '"' + (state.gender === o[0] ? ' checked' : '') + '><span>' + esc(t(o[1])) + '</span></label>';
    }).join('');
  }
  function buildKeywordOptions() {
    $('#kwGroup').innerHTML = KN.KEYWORDS.map(function (k) {
      return '<label class="kw-chip"><input type="checkbox" name="kw" value="' + k.id + '"' + (state.keywords.indexOf(k.id) >= 0 ? ' checked' : '') + '><span><i aria-hidden="true">' + k.icon + '</i>' + esc(L(k.ko, k.en)) + '</span></label>';
    }).join('');
  }
  function rebuildForm() {
    buildFormOptions();
    buildGenderOptions();
    buildKeywordOptions();
  }

  function rerenderAll() {
    applyI18n();
    rebuildForm();
    buildMonthOptions();
    buildQuickChips();
    renderNameResults();
    renderZodiacResult();
    renderSound();
    renderSaved();
  }

  /* ══════════════ 탭 ══════════════ */
  function switchTab(name) {
    state.tab = name;
    $$('.tab').forEach(function (btn) {
      var on = btn.getAttribute('data-tab') === name;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
    ['name', 'zodiac', 'sound', 'saved'].forEach(function (n) {
      var p = $('#panel-' + n);
      if (p) p.hidden = n !== name;
    });
    if (name === 'saved') renderSaved();
    if (name === 'sound') renderSound();
  }

  /* ══════════════ 설치 모달 / PWA ══════════════ */
  var lastFocusBeforeModal = null;
  function detectOS() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iphone';
    if (/Android/i.test(ua)) return 'android';
    return 'pc';
  }
  function openInstallModal() {
    var modal = $('#installModal');
    var os = detectOS();
    $$('.install-block', modal).forEach(function (blk) {
      var on = blk.getAttribute('data-os') === os;
      blk.classList.toggle('current', on);
      var badge = $('.cur-badge', blk);
      if (badge) badge.hidden = !on;
    });
    lastFocusBeforeModal = document.activeElement;
    modal.hidden = false;
    try { $('#installClose').focus(); } catch (e) { /* noop */ }
  }
  function closeInstallModal() {
    var modal = $('#installModal');
    modal.hidden = true;
    if (lastFocusBeforeModal && lastFocusBeforeModal.focus) { try { lastFocusBeforeModal.focus(); } catch (e) { /* noop */ } }
  }
  function handleInstallClick() {
    var d = state.deferredInstall;
    if (d) {
      try {
        // PWA 표준 설치 프롬프트 호출
        var p = d.prompt();
        state.deferredInstall = null;
        toast(t('toastInstallPrompt'));
        if (p && p.then) {
          p.then(function (choice) {
            if (choice && choice.outcome === 'accepted') toast(t('toastInstallOk'));
            else toast(t('toastInstallNo'));
          })['catch'](function () { /* noop */ });
        }
      } catch (e) { state.deferredInstall = null; openInstallModal(); }
    } else {
      openInstallModal();
    }
  }
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    try {
      navigator.serviceWorker.register('./sw.js').then(function () { /* 등록됨 */ })['catch'](function () { /* 오프라인 아님 */ });
    } catch (e) { /* noop */ }
  }

  /* ══════════════ 이벤트 연결 ══════════════ */
  function bind() {
    // 언어 토글
    $('#langToggle').addEventListener('click', function () {
      state.lang = state.lang === 'ko' ? 'en' : 'ko';
      rerenderAll();
    });

    // 설치
    $('#installBtn').addEventListener('click', handleInstallClick);
    $('#installClose').addEventListener('click', closeInstallModal);
    $('#installBackdrop').addEventListener('click', closeInstallModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#installModal').hidden) closeInstallModal();
    });
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      state.deferredInstall = e;
    });
    window.addEventListener('appinstalled', function () { state.deferredInstall = null; toast(t('toastInstallOk')); });

    // 탭
    $$('.tab').forEach(function (btn, idx, arr) {
      btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var next = (idx + (e.key === 'ArrowRight' ? 1 : -1) + arr.length) % arr.length;
        arr[next].focus();
        switchTab(arr[next].getAttribute('data-tab'));
      });
    });

    // 이름 만들기 폼
    var form = $('#nameForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      runGenerate(true);
      applyZodToForm();
      if (window.innerWidth <= 960) {
        var res = $('#nameResults');
        if (res && res.scrollIntoView) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    form.addEventListener('change', function (e) {
      var el = e.target;
      if (el.name === 'style') state.style = el.value;
      else if (el.name === 'gender') state.gender = el.value;
      else if (el.name === 'kw') {
        state.keywords = $$('input[name="kw"]:checked', form).map(function (c) { return c.value; });
      }
      if (state.currentNames.length) { runGenerate(true); applyZodToForm(); }
    });
    var zodOpt = $('#zYearOpt');
    if (zodOpt) zodOpt.addEventListener('input', function () {
      if (state.currentNames.length) { attachZodToCurrent(); renderNameResults(); }
    });

    // 결과 영역 클릭 위임
    $('#nameResults').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'shuffle') {
        state.round++;
        runGenerate(false);
        applyZodToForm();
        return;
      }
      var idx = parseInt(btn.getAttribute('data-ridx'), 10);
      var r = state.currentNames[idx];
      if (!r) return;
      if (act === 'save') toggleSave(r);
      else if (act === 'speak') speak(r.full);
      else if (act === 'png') saveCardPNG(r, state.theme);
      else if (act === 'copy') copyText(copyBlobFor(r));
    });
    $('#nameResults').addEventListener('change', function (e) {
      if (e.target && e.target.name === 'cardTheme') {
        state.theme = e.target.value;
      }
    });

    // 띠 테스트
    $('#zForm').addEventListener('submit', function (e) {
      e.preventDefault();
      runZodiac();
    });
    $('#zYear').addEventListener('input', function (e) {
      e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
    });

    // 발음 변환
    var sInput = $('#sInput');
    var sTimer = null;
    sInput.addEventListener('input', function () {
      if (sTimer) clearTimeout(sTimer);
      sTimer = setTimeout(renderSound, 70);
    });
    $('#sClear').addEventListener('click', function () {
      sInput.value = '';
      renderSound();
      sInput.focus();
    });
    $('#quickRow').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-quick]') : null;
      if (!b) return;
      sInput.value = b.getAttribute('data-quick');
      renderSound();
    });
    $('#sOut').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      var res = soundResultFor(sInput.value);
      if (!res) return;
      if (b.getAttribute('data-act') === 's-speak') speak(res.ko);
      else if (b.getAttribute('data-act') === 's-copy') copyText(res.ko);
    });

    // 저장함
    $('#savedWrap').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'go-make') { switchTab('name'); return; }
      var sid = b.getAttribute('data-sid');
      var item = null;
      for (var i = 0; i < state.saved.length; i++) if (state.saved[i].id === sid) { item = state.saved[i]; break; }
      if (!item) return;
      if (act === 'saved-speak') speak(item.full);
      else if (act === 'saved-png') saveCardPNG(item, item.theme || 'hanji');
      else if (act === 'saved-remove') {
        if (state.armedRemove === sid) {
          state.armedRemove = null;
          var arr = state.saved.filter(function (x) { return x.id !== sid; });
          writeSaved(arr);
          renderSaved();
          toast(t('toastRemoved'));
          if (state.tab === 'name' || state.currentNames.length) renderNameResults();
        } else {
          state.armedRemove = sid;
          renderSaved();
          setTimeout(function () {
            if (state.armedRemove === sid) { state.armedRemove = null; renderSaved(); }
          }, 3200);
        }
      }
    });
  }

  function applyZodToForm() {
    attachZodToCurrent();
    renderNameResults();
  }

  /* ══════════════ 초기화 ══════════════ */
  function init() {
    var navLang = (navigator.language || 'ko').toLowerCase();
    state.lang = navLang.indexOf('ko') === 0 ? 'ko' : 'en';
    state.saved = loadSaved();
    state.theme = 'hanji';

    // 생년 옵션 필드가 HTML에 없으면 만들어 넣는다 (이름 폼 마지막 필드)
    var form = $('#nameForm');
    if (form && !$('#zYearOpt')) {
      var wrap = document.createElement('div');
      wrap.className = 'field';
      wrap.innerHTML = '<label for="zYearOpt" data-i18n="fYearOptLabel"></label><input class="text-input" id="zYearOpt" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="" data-i18n-ph="fYearOptPh">';
      var kwField = $('#kwGroup').closest('.field');
      form.insertBefore(wrap, kwField ? kwField.nextSibling : $('#genBtn'));
    }

    applyI18n();
    rebuildForm();
    buildMonthOptions();
    buildQuickChips();
    renderNameResults();
    renderZodiacEmpty();
    renderSound();
    updateSavedBadge();
    renderSaved();
    bind();
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
