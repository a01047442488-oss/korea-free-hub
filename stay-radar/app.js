/* 스테이레이더 (StayRadar) v1.0 — 앱 로직
   규칙 기반 의도 분석 · 수익 라우터 · 콘텐츠 빌더 · 수익 시뮬레이터 · 직거래 보드 · 30일 로드맵
   외부 요청 0건 · 모든 계산과 저장은 브라우저 안에서만. */
(function () {
  'use strict';

  var D = window.SR_DATA;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }
  function fmtNum(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function fmtWon(n) { return fmtNum(n) + '원'; }
  function fmtShortWon(v) {
    var a = Math.abs(v);
    if (a >= 100000000) return (Math.round(v / 1000000) / 100).toLocaleString('ko-KR') + '억원';
    if (a >= 10000) return (Math.round(v / 1000) / 10).toLocaleString('ko-KR') + '만원';
    return fmtWon(v);
  }
  function round1(n) { return Math.round(n * 10) / 10; }

  /* ============================================================
     1. 자체 제작 3D 글로시 인라인 SVG 아이콘 (35종)
     ============================================================ */
  function wrap(body) {
    return '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  var ICONS = {
    radar: wrap('<circle cx="24" cy="26" r="17" fill="url(#srg-ind)" opacity=".16"/><circle cx="24" cy="26" r="17" fill="none" stroke="url(#srg-ind)" stroke-width="3"/><circle cx="24" cy="26" r="11" fill="none" stroke="url(#srg-sky)" stroke-width="3"/><path d="M24 26 L39 12 A19 19 0 0 0 24 7 Z" fill="url(#srg-vio)" opacity=".55"/><circle cx="24" cy="26" r="4.5" fill="url(#srg-sky)"/><circle cx="33.5" cy="15.5" r="3.4" fill="url(#srg-amb)"/><circle cx="32.6" cy="14.5" r="1.2" fill="#fff" opacity=".8"/>'),
    twinkle: wrap('<path d="M24 5 L28.2 17.8 L41 22 L28.2 26.2 L24 39 L19.8 26.2 L7 22 L19.8 17.8 Z" fill="url(#srg-vio)"/><path d="M24 9 L26.6 18.4 L36 22 L26.6 25.6 L24 35 L21.4 25.6 L12 22 L21.4 18.4 Z" fill="url(#srg-sky)" opacity=".55"/><path d="M24 5 L28.2 17.8 L41 22 L24 22 Z" fill="#fff" opacity=".28"/><circle cx="39" cy="9" r="3" fill="url(#srg-amb)"/><circle cx="9" cy="37" r="2.4" fill="url(#srg-pink)"/>'),
    route: wrap('<path d="M10 38 C16 28 20 34 24 26 C28 18 32 22 38 10" fill="none" stroke="url(#srg-ind)" stroke-width="4" stroke-linecap="round"/><circle cx="10" cy="38" r="5.5" fill="url(#srg-sky)"/><circle cx="38" cy="10" r="6" fill="url(#srg-coral)"/><circle cx="38" cy="10" r="2.4" fill="#fff"/><circle cx="24" cy="26" r="3" fill="url(#srg-amb)"/>'),
    doc: wrap('<rect x="10" y="6" width="28" height="36" rx="5" fill="url(#srg-sky)"/><rect x="10" y="6" width="28" height="36" rx="5" fill="url(#srg-ind)" opacity=".18"/><rect x="15" y="13" width="18" height="3" rx="1.5" fill="#fff" opacity=".9"/><rect x="15" y="20" width="18" height="3" rx="1.5" fill="#fff" opacity=".65"/><rect x="15" y="27" width="12" height="3" rx="1.5" fill="#fff" opacity=".65"/><circle cx="34" cy="34" r="5" fill="url(#srg-amb)"/><path d="M31.8 34 l1.6 1.6 3-3.2" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>'),
    chart: wrap('<rect x="8" y="26" width="8" height="14" rx="2.5" fill="url(#srg-sky)"/><rect x="20" y="18" width="8" height="22" rx="2.5" fill="url(#srg-ind)"/><rect x="32" y="10" width="8" height="30" rx="2.5" fill="url(#srg-em)"/><path d="M8 17 L19 10 L28 13 L40 5" stroke="url(#srg-amb)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M35 5 L40 5 L40 10" stroke="url(#srg-amb)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    pin: wrap('<path d="M24 44 C24 44 38 29 38 18 A14 14 0 1 0 10 18 C10 29 24 44 24 44 Z" fill="url(#srg-coral)"/><circle cx="24" cy="18" r="5.5" fill="#fff"/><path d="M24 4 C15 4 9 10 9 18 C9 11 15 7 24 7 C33 7 39 11 39 18 C39 10 33 4 24 4 Z" fill="#fff" opacity=".35"/>'),
    calendar: wrap('<rect x="6" y="10" width="36" height="32" rx="6" fill="url(#srg-vio)"/><rect x="6" y="10" width="36" height="10" rx="6" fill="#fff" opacity=".22"/><rect x="14" y="5" width="4" height="9" rx="2" fill="url(#srg-ind)"/><rect x="30" y="5" width="4" height="9" rx="2" fill="url(#srg-ind)"/><rect x="13" y="24" width="7" height="6" rx="1.6" fill="#fff" opacity=".9"/><rect x="23" y="24" width="7" height="6" rx="1.6" fill="#fff" opacity=".65"/><rect x="33" y="24" width="4" height="6" rx="1.6" fill="#fff" opacity=".65"/><circle cx="35" cy="34" r="4.5" fill="url(#srg-amb)"/>'),
    flag: wrap('<path d="M11 6 V42" stroke="url(#srg-slate)" stroke-width="4" stroke-linecap="round"/><path d="M13 9 C20 5 26 13 38 8 V24 C26 29 20 21 13 25 Z" fill="url(#srg-amb)"/><path d="M13 9 C20 5 26 13 38 8 V14 C26 19 20 11 13 15 Z" fill="#fff" opacity=".28"/>'),
    target: wrap('<circle cx="24" cy="24" r="19" fill="url(#srg-coral)" opacity=".18"/><circle cx="24" cy="24" r="19" fill="none" stroke="url(#srg-coral)" stroke-width="4"/><circle cx="24" cy="24" r="11" fill="none" stroke="url(#srg-amb)" stroke-width="4"/><circle cx="24" cy="24" r="4.5" fill="url(#srg-ind)"/><path d="M24 24 L40 8" stroke="url(#srg-slate)" stroke-width="3" stroke-linecap="round"/><path d="M35 8 L40 8 L40 13" stroke="url(#srg-slate)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    wallet: wrap('<rect x="6" y="12" width="36" height="28" rx="6" fill="url(#srg-em)"/><rect x="6" y="12" width="36" height="9" rx="6" fill="#fff" opacity=".22"/><rect x="26" y="21" width="18" height="11" rx="4" fill="url(#srg-amb)"/><circle cx="33" cy="26.5" r="2.3" fill="#fff"/><path d="M10 8 C16 4 30 4 38 8" stroke="url(#srg-lime)" stroke-width="3" fill="none" stroke-linecap="round"/>'),
    bed: wrap('<rect x="6" y="20" width="36" height="14" rx="4" fill="url(#srg-ind)"/><rect x="8" y="13" width="14" height="9" rx="3" fill="url(#srg-sky)"/><rect x="24" y="15" width="16" height="7" rx="3" fill="url(#srg-vio)"/><rect x="6" y="32" width="5" height="8" rx="2" fill="url(#srg-slate)"/><rect x="37" y="32" width="5" height="8" rx="2" fill="url(#srg-slate)"/><rect x="10" y="24" width="28" height="5" rx="2.5" fill="#fff" opacity=".28"/>'),
    house: wrap('<path d="M24 6 L43 22 H38 V40 H10 V22 H5 Z" fill="url(#srg-sky)"/><path d="M24 6 L43 22 H24 Z" fill="url(#srg-ind)" opacity=".45"/><rect x="20" y="27" width="8" height="13" rx="2.4" fill="#fff" opacity=".9"/><rect x="12" y="27" width="5" height="5" rx="1.5" fill="url(#srg-amb)"/><rect x="31" y="27" width="5" height="5" rx="1.5" fill="url(#srg-amb)"/>'),
    tag: wrap('<path d="M6 24 L24 6 H40 A2 2 0 0 1 42 8 V24 L24 42 Z" fill="url(#srg-pink)"/><circle cx="33" cy="15" r="4.2" fill="#fff"/><path d="M6 24 L24 6 H34 L16 24 Z" fill="#fff" opacity=".25"/>'),
    link: wrap('<rect x="5" y="19" width="22" height="10" rx="5" fill="none" stroke="url(#srg-vio)" stroke-width="4.5"/><rect x="21" y="19" width="22" height="10" rx="5" fill="none" stroke="url(#srg-sky)" stroke-width="4.5"/><rect x="18" y="21" width="12" height="6" rx="3" fill="url(#srg-amb)"/>'),
    shield: wrap('<path d="M24 5 L41 11 V23 C41 33 33 40 24 44 C15 40 7 33 7 23 V11 Z" fill="url(#srg-teal)"/><path d="M24 5 L41 11 V23 C41 33 33 40 24 44 Z" fill="url(#srg-ind)" opacity=".25"/><path d="M15 24 l6 6 12 -13" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    alert: wrap('<path d="M24 6 L44 41 H4 Z" fill="url(#srg-amb)"/><path d="M24 6 L44 41 H24 Z" fill="url(#srg-coral)" opacity=".35"/><rect x="21.5" y="19" width="5" height="12" rx="2.5" fill="#fff"/><circle cx="24" cy="35.5" r="3" fill="#fff"/>'),
    bulb: wrap('<path d="M24 5 A13 13 0 0 0 15 27 C17 29 18 31 18 34 H30 C30 31 31 29 33 27 A13 13 0 0 0 24 5 Z" fill="url(#srg-amb)"/><path d="M24 5 A13 13 0 0 0 17 26 C19 24 20 22 20 20 A8 8 0 0 1 28 12 Z" fill="#fff" opacity=".32"/><rect x="17" y="35" width="14" height="4" rx="2" fill="url(#srg-slate)"/><rect x="19" y="40" width="10" height="3.5" rx="1.75" fill="url(#srg-slate)"/>'),
    compass: wrap('<circle cx="24" cy="24" r="19" fill="url(#srg-vio)"/><circle cx="24" cy="24" r="15" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2"/><path d="M31 17 L27 27 L17 31 L21 21 Z" fill="#fff"/><path d="M27 27 L17 31 L21 21 Z" fill="url(#srg-sky)"/><path d="M14 10 C21 5 32 5 38 12 C31 8 21 8 14 12 Z" fill="#fff" opacity=".35"/>'),
    rocket: wrap('<path d="M24 4 C32 8 36 17 35 27 L29 33 H19 L13 27 C12 17 16 8 24 4 Z" fill="url(#srg-coral)"/><path d="M24 4 C30 7 34 13 35 20 C30 15 28 12 24 10 Z" fill="#fff" opacity=".3"/><circle cx="24" cy="19" r="4.5" fill="#fff"/><path d="M13 27 L7 34 L15 33 Z" fill="url(#srg-ind)"/><path d="M35 27 L41 34 L33 33 Z" fill="url(#srg-ind)"/><path d="M20 33 C20 39 24 44 24 44 C24 44 28 39 28 33 Z" fill="url(#srg-amb)"/>'),
    check: wrap('<circle cx="24" cy="24" r="19" fill="url(#srg-em)"/><circle cx="24" cy="24" r="19" fill="url(#srg-ind)" opacity=".14"/><path d="M14 24.5 l7 7 13 -14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="17" cy="13" rx="7" ry="3" fill="#fff" opacity=".3" transform="rotate(-24 17 13)"/>'),
    cookie: wrap('<circle cx="24" cy="24" r="18" fill="url(#srg-amb)"/><path d="M36 10 A18 18 0 0 1 38 28 C33 23 37 16 30 14 Z" fill="url(#srg-coral)" opacity=".55"/><circle cx="18" cy="19" r="3" fill="#7c4a03" opacity=".7"/><circle cx="28" cy="27" r="3.4" fill="#7c4a03" opacity=".7"/><circle cx="18" cy="31" r="2.4" fill="#7c4a03" opacity=".7"/><circle cx="30" cy="15" r="2" fill="#7c4a03" opacity=".55"/><ellipse cx="16" cy="12" rx="6" ry="2.5" fill="#fff" opacity=".35" transform="rotate(-25 16 12)"/>'),
    clock: wrap('<circle cx="24" cy="24" r="19" fill="url(#srg-sky)"/><circle cx="24" cy="24" r="14.5" fill="#fff" opacity=".92"/><path d="M24 15 V24 L31 28" stroke="url(#srg-ind)" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="24" r="2.6" fill="url(#srg-coral)"/><ellipse cx="16" cy="12" rx="7" ry="3" fill="#fff" opacity=".3" transform="rotate(-25 16 12)"/>'),
    coins: wrap('<rect x="9" y="19" width="30" height="11" rx="5.5" fill="url(#srg-amb)"/><ellipse cx="24" cy="19" rx="15" ry="5" fill="url(#srg-lime)"/><rect x="9" y="29" width="30" height="11" rx="5.5" fill="url(#srg-amb)"/><ellipse cx="24" cy="29" rx="15" ry="5" fill="url(#srg-lime)"/><rect x="9" y="9" width="30" height="11" rx="5.5" fill="url(#srg-amb)"/><ellipse cx="24" cy="9" rx="15" ry="5" fill="#fde68a"/><path d="M21 9 h6 M24 6 v6" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>'),
    gift: wrap('<rect x="6" y="18" width="36" height="24" rx="4" fill="url(#srg-pink)"/><rect x="6" y="18" width="36" height="7" rx="3" fill="#fff" opacity=".25"/><rect x="21" y="18" width="6" height="24" fill="#fff" opacity=".85"/><rect x="5" y="12" width="38" height="8" rx="4" fill="url(#srg-vio)"/><path d="M24 12 C18 2 6 6 12 12 Z" fill="url(#srg-amb)"/><path d="M24 12 C30 2 42 6 36 12 Z" fill="url(#srg-amb)"/><circle cx="24" cy="11" r="3.5" fill="url(#srg-coral)"/>'),
    star: wrap('<path d="M24 4 L30 17 L44 19 L34 29 L36.5 43 L24 36.5 L11.5 43 L14 29 L4 19 L18 17 Z" fill="url(#srg-amb)"/><path d="M24 4 L30 17 L44 19 L24 23 Z" fill="#fff" opacity=".32"/>'),
    users: wrap('<circle cx="18" cy="15" r="7" fill="url(#srg-ind)"/><path d="M5 39 C5 30 11 26 18 26 C25 26 31 30 31 39 Z" fill="url(#srg-ind)"/><circle cx="33" cy="17" r="5.5" fill="url(#srg-sky)"/><path d="M27 39 C27 32 31 28 36 28 C40 28 43 31 43 39 Z" fill="url(#srg-sky)"/>'),
    megaphone: wrap('<path d="M8 20 L30 10 V38 L8 28 Z" fill="url(#srg-coral)"/><rect x="4" y="20" width="8" height="8" rx="3" fill="url(#srg-ind)"/><path d="M30 15 C36 17 39 20 39 24 C39 28 36 31 30 33 Z" fill="url(#srg-amb)"/><path d="M13 30 L16 40 H22 L19 31 Z" fill="url(#srg-slate)"/><path d="M30 10 L8 20 V22 L30 14 Z" fill="#fff" opacity=".3"/>'),
    globe: wrap('<circle cx="24" cy="24" r="19" fill="url(#srg-sky)"/><ellipse cx="24" cy="24" rx="8.5" ry="19" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.4"/><path d="M6 17 H42 M6 31 H42 M24 5 V43" stroke="#fff" stroke-opacity=".75" stroke-width="2.4" fill="none"/><path d="M24 5 A19 19 0 0 0 7 19 C15 14 20 10 24 5 Z" fill="#fff" opacity=".3"/>'),
    search: wrap('<circle cx="21" cy="21" r="13" fill="url(#srg-vio)"/><circle cx="21" cy="21" r="8.5" fill="#fff" opacity=".85"/><circle cx="21" cy="21" r="4.5" fill="url(#srg-sky)"/><rect x="30" y="31" width="14" height="6" rx="3" fill="url(#srg-ind)" transform="rotate(45 37 34)"/><ellipse cx="15" cy="14" rx="6" ry="2.6" fill="#fff" opacity=".35" transform="rotate(-25 15 14)"/>'),
    copy: wrap('<rect x="15" y="13" width="26" height="31" rx="5" fill="url(#srg-sky)"/><rect x="15" y="13" width="26" height="31" rx="5" fill="url(#srg-ind)" opacity=".18"/><rect x="21" y="21" width="14" height="3" rx="1.5" fill="#fff"/><rect x="21" y="28" width="14" height="3" rx="1.5" fill="#fff" opacity=".7"/><rect x="7" y="7" width="24" height="29" rx="5" fill="url(#srg-vio)"/><rect x="12" y="14" width="13" height="3" rx="1.5" fill="#fff" opacity=".8"/><rect x="12" y="21" width="9" height="3" rx="1.5" fill="#fff" opacity=".6"/>'),
    printer: wrap('<rect x="12" y="6" width="24" height="14" rx="3" fill="url(#srg-slate)"/><rect x="7" y="18" width="34" height="18" rx="5" fill="url(#srg-ind)"/><rect x="13" y="30" width="22" height="12" rx="2.5" fill="#fff"/><rect x="16" y="34" width="16" height="2.4" rx="1.2" fill="url(#srg-sky)"/><rect x="16" y="38" width="11" height="2.4" rx="1.2" fill="url(#srg-sky)" opacity=".6"/><circle cx="36" cy="24" r="2.2" fill="url(#srg-lime)"/>'),
    plus: wrap('<circle cx="24" cy="24" r="19" fill="url(#srg-em)"/><path d="M24 14 V34 M14 24 H34" stroke="#fff" stroke-width="5" stroke-linecap="round"/><ellipse cx="17" cy="13" rx="7" ry="3" fill="#fff" opacity=".3" transform="rotate(-24 17 13)"/>'),
    trash: wrap('<rect x="13" y="14" width="22" height="28" rx="4" fill="url(#srg-coral)"/><rect x="9" y="9" width="30" height="6" rx="3" fill="url(#srg-slate)"/><rect x="19" y="5" width="10" height="5" rx="2.5" fill="url(#srg-slate)"/><path d="M20 21 V35 M28 21 V35" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>'),
    heart: wrap('<path d="M24 41 C8 30 5 20 9 13 C13 6 22 8 24 15 C26 8 35 6 39 13 C43 20 40 30 24 41 Z" fill="url(#srg-pink)"/><path d="M24 41 C8 30 5 20 9 13 C11 10 15 9 19 10 C13 13 12 22 24 32 Z" fill="#fff" opacity=".28"/>'),
    lock: wrap('<path d="M14 22 V16 A10 10 0 0 1 34 16 V22" fill="none" stroke="url(#srg-slate)" stroke-width="4.5" stroke-linecap="round"/><rect x="8" y="20" width="32" height="23" rx="6" fill="url(#srg-vio)"/><circle cx="24" cy="30" r="4" fill="#fff"/><rect x="22" y="32" width="4" height="7" rx="2" fill="#fff"/><path d="M8 26 C16 22 32 22 40 26 V20 H8 Z" fill="#fff" opacity=".2"/>'),
    layers: wrap('<path d="M24 5 L43 15 L24 25 L5 15 Z" fill="url(#srg-vio)"/><path d="M5 24 L24 34 L43 24" fill="none" stroke="url(#srg-sky)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 33 L24 43 L43 33" fill="none" stroke="url(#srg-ind)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/><path d="M24 5 L43 15 L24 25 Z" fill="#fff" opacity=".2"/>'),
    trend: wrap('<path d="M6 34 L18 22 L26 28 L42 10" stroke="url(#srg-em)" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M33 10 H42 V19" stroke="url(#srg-em)" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="22" r="4" fill="url(#srg-amb)"/><circle cx="42" cy="10" r="4" fill="url(#srg-coral)"/>'),
    bubble: wrap('<path d="M8 8 H40 A4 4 0 0 1 44 12 V30 A4 4 0 0 1 40 34 H25 L15 42 V34 H8 A4 4 0 0 1 4 30 V12 A4 4 0 0 1 8 8 Z" fill="url(#srg-sky)"/><circle cx="16" cy="21" r="3" fill="#fff" opacity=".9"/><circle cx="24" cy="21" r="3" fill="#fff" opacity=".9"/><circle cx="32" cy="21" r="3" fill="#fff" opacity=".9"/>')
  };
  function icon(name) { return ICONS[name] || ICONS.twinkle; }
  function hydrateIcons(root) {
    $$('[data-ic]', root || document).forEach(function (el) {
      if (el.getAttribute('data-hydrated') === '1') return;
      el.innerHTML = icon(el.getAttribute('data-ic'));
      el.setAttribute('data-hydrated', '1');
    });
  }

  /* ============================================================
     2. 상태 · 저장소
     ============================================================ */
  var LS = {
    partners: 'stayradar.partners.v1',
    roadmap: 'stayradar.roadmap.v1'
  };
  var state = {
    tab: 'intent',
    analysis: null,
    routerRows: [],
    builderFormat: 'blog',
    builderPlatform: 'otaA',
    ctaLink: '',
    partners: [],
    roadmap: {}
  };
  var FORMAT_LABELS = { blog: '포털 블로그', openblog: '오픈형 블로그', insta: '숏폼 캡션', shorts: '숏폼 영상 대본' };

  function platById(id) {
    for (var i = 0; i < D.PLATFORMS.length; i++) if (D.PLATFORMS[i].id === id) return D.PLATFORMS[i];
    return D.PLATFORMS[0];
  }

  /* ============================================================
     3. 규칙 기반 의도 분석기 (의도 감지 모듈 한국형)
     ============================================================ */
  function detectRegion(text) {
    var best = null, bestLen = 0;
    var lower = text.toLowerCase();
    D.REGIONS.forEach(function (r) {
      r.aliases.forEach(function (al) {
        if (lower.indexOf(al.toLowerCase()) !== -1 && al.length > bestLen) {
          best = r.name; bestLen = al.length;
        }
      });
    });
    return best || '';
  }
  function detectFromList(text, list) {
    var lower = text.toLowerCase();
    for (var i = 0; i < list.length; i++) {
      for (var j = 0; j < list[i].aliases.length; j++) {
        if (lower.indexOf(String(list[i].aliases[j]).toLowerCase()) !== -1) return list[i].label;
      }
    }
    return '';
  }
  function detectBudget(raw) {
    var t = raw.replace(/\s+/g, ' ');
    var m, re = /(\d+(?:\.\d+)?)\s*만\s*원?/g;
    while ((m = re.exec(t))) {
      var val = parseFloat(m[1]);
      if (!isFinite(val)) continue;
      var after = t.slice(m.index + m[0].length, m.index + m[0].length + 8);
      var mm = /^\s*(이하|미만|내외|정도|까지|대|선|안쪽)/.exec(after);
      var suffix = mm ? mm[1] : '';
      return { found: true, value: val, label: val + '만 원' + (suffix ? ' ' + suffix : '') };
    }
    var re2 = /(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/g;
    while ((m = re2.exec(t))) {
      var won = parseFloat(m[1].replace(/,/g, ''));
      if (won >= 10000) return { found: true, value: Math.round(won / 10000 * 10) / 10, label: fmtNum(won) + '원' };
    }
    if (/가성비|저렴|합리적/.test(t)) return { found: true, value: null, label: '가성비(저예산)' };
    if (/고급|럭셔리|프리미엄/.test(t)) return { found: true, value: null, label: '프리미엄' };
    return { found: false, value: null, label: '미추출' };
  }
  function detectTags(text) {
    var lower = text.toLowerCase();
    var out = [];
    D.TAGS.forEach(function (tg) {
      for (var i = 0; i < tg.aliases.length; i++) {
        if (lower.indexOf(String(tg.aliases[i]).toLowerCase()) !== -1) { out.push(tg.label); break; }
      }
    });
    return out;
  }
  function detectPeriod(raw) {
    var t = raw;
    var tm = t.match(/이번\s*주말|다음\s*주\s*주말|다음\s*주|이번\s*주|주말|연휴|평일|\d{1,2}\s*월(?:\s*(?:첫째|둘째|셋째|넷째|다섯째|마지막)\s*주)?/);
    var time = tm ? tm[0].replace(/\s+/g, ' ').trim() : '';
    var nm = t.match(/(\d+)\s*박(?:\s*(\d+)\s*일)?/);
    var nights = nm ? nm[1] + '박' + (nm[2] ? ' ' + nm[2] + '일' : '') : '';
    var label = [time, nights].filter(Boolean).join(' · ');
    return { time: time, nights: nights, label: label || '미추출' };
  }

  function scoreLevel(score) {
    if (score >= 80) return { key: 'hot', label: '🔥 예약 임박 — 전환 의도 높음', desc: '예약 시점·가격·조건이 구체적으로 드러나요. 지금 바로 숙박 추천 콘텐츠와 제휴 링크로 연결하기 좋은 문장입니다.' };
    if (score >= 60) return { key: 'warm', label: '🟡 비교·검토 단계', desc: '조건은 어느 정도 갖춰졌어요. 예산·날짜·인원을 한 항목 더 확인하면 전환이 빨라집니다.' };
    if (score >= 30) return { key: 'cool', label: '🔎 탐색·정보 수집', desc: '아직 정보 탐색 단계예요. 지역·숙소 유형·예산 중 빠진 조건을 보완해 보세요.' };
    return { key: 'cold', label: '💤 정보 부족', desc: '여행 조건이 거의 없어요. 지역·숙소 유형·예산이 들어간 문장을 붙여넣어 보세요.' };
  }

  function analyzeIntent(rawText) {
    var text = String(rawText || '').trim();
    var region = detectRegion(text);
    var companion = detectFromList(text, D.COMPANIONS);
    var stayType = detectFromList(text, D.STAY_TYPES);
    var budget = detectBudget(text);
    var tags = detectTags(text);
    var period = detectPeriod(text);

    var score = 0, parts = [];
    if (text) {
      /* 1) 조건 구체성 (35) */
      var c1 = 0;
      if (region) c1 += 10;
      if (stayType) c1 += 8;
      if (companion) c1 += 5;
      if (budget.found) c1 += 7;
      c1 += Math.min(tags.length, 3) * (5 / 3);
      c1 = round1(Math.min(35, c1));
      parts.push({
        key: 'condition', label: '조건 구체성', pts: c1, max: 35,
        detail: '지역 ' + (region ? '✓' : '–') + ' · 숙소 유형 ' + (stayType ? '✓' : '–') + ' · 동행 ' + (companion ? '✓' : '–') + ' · 예산 ' + (budget.found ? '✓' : '–') + ' · 태그 ' + tags.length + '개'
      });

      /* 2) 예약 시점·기간 신호 (20) */
      var c2 = (period.time ? 10 : 0) + (period.nights ? 10 : 0);
      parts.push({ key: 'timing', label: '예약 시점·기간 신호', pts: c2, max: 20, detail: '시기 ' + (period.time ? '✓ ' + period.time : '–') + ' · 기간 ' + (period.nights ? '✓ ' + period.nights : '–') });

      /* 3) 가격·예약·비교 질의 (25) */
      var patterns = [/예약/g, /요금/g, /가격/g, /견적/g, /얼마/g, /비교/g, /가능/g, /있나요|있어요|있을까/g, /찾고|찾아/g, /추천/g, /알려|알아보/g, /잡아|잡을/g, /부탁/g, /예정/g, /고민/g];
      var hits = 0;
      patterns.forEach(function (re) { var m = text.match(re); if (m) hits += m.length; });
      var c3 = Math.min(25, hits * 5);
      parts.push({ key: 'reserve', label: '가격·예약·비교 질의', pts: c3, max: 25, detail: '전환 질의 표현 ' + hits + '개 감지 (' + (c3 === 0 ? '없음' : c3 === 25 ? '충분' : '보통') + ')' });

      /* 4) 정보 요청·질문 신호 (20) */
      var c4 = 0;
      if (text.length >= 60) c4 += 12; else if (text.length >= 35) c4 += 10; else if (text.length >= 20) c4 += 6; else c4 += 2;
      var hasQ = /[?？]/.test(text);
      if (hasQ) c4 += 4;
      var hasReq = /추천|알려|부탁|소개/.test(text);
      if (hasReq) c4 += 4;
      c4 = Math.min(20, c4);
      parts.push({ key: 'question', label: '정보 요청·질문 신호', pts: c4, max: 20, detail: '문장 ' + text.length + '자 · 물음표 ' + (hasQ ? '✓' : '–') + ' · 요청 표현 ' + (hasReq ? '✓' : '–') });

      score = Math.min(100, Math.round(c1 + c2 + c3 + c4));
    }

    var lv = scoreLevel(score);
    var summaryBits = [region, companion, stayType, budget.found ? budget.label : '', tags.join('·'), period.label !== '미추출' ? period.label : ''].filter(Boolean);
    return {
      text: text, region: region, companion: companion, stayType: stayType, budget: budget, tags: tags, period: period,
      score: score, levelKey: lv.key, levelLabel: lv.label, levelDesc: lv.desc, parts: parts,
      summary: summaryBits.length ? summaryBits.join(' · ') : '추출된 조건 없음',
      isMotel: stayType === '모텔'
    };
  }
  function emptyAnalysis() {
    var lv = scoreLevel(0);
    return { text: '', region: '', companion: '', stayType: '', budget: { found: false, value: null, label: '미추출' }, tags: [], period: { time: '', nights: '', label: '미추출' }, score: 0, levelKey: lv.key, levelLabel: lv.label, levelDesc: lv.desc, parts: [], summary: '추출된 조건 없음', isMotel: false };
  }

  /* ============================================================
     4. 의도 포착 UI
     ============================================================ */
  function renderPresets() {
    var host = $('#presetChips');
    host.innerHTML = D.PRESETS.map(function (p, i) {
      return '<button type="button" class="preset-chip" data-preset="' + p.id + '"><span class="preset-num">' + (i + 1) + '</span>' + esc(p.label) + '</button>';
    }).join('');
    var dl = $('#regionList');
    if (dl) dl.innerHTML = D.REGIONS.map(function (r) { return '<option value="' + esc(r.name) + '"></option>'; }).join('');
  }

  function renderIntent() {
    var a = state.analysis || emptyAnalysis();
    var arc = $('#scoreArc');
    var C = 2 * Math.PI * 56;
    arc.style.strokeDasharray = C;
    arc.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(100, a.score)) / 100);
    $('#scoreVal').textContent = a.score;
    $('#scoreCard').setAttribute('data-level', a.levelKey);
    $('#scoreLevel').textContent = a.levelLabel;
    $('#scoreDesc').textContent = a.text ? a.levelDesc : '문장을 입력하고 [의도 분석하기]를 눌러 주세요.';
    $('#anaSummary').textContent = a.text ? a.summary : '—';

    var items = [
      { ic: 'pin', label: '지역', val: a.region || '미추출', ok: !!a.region },
      { ic: 'users', label: '동행', val: a.companion || '미추출', ok: !!a.companion },
      { ic: 'bed', label: '숙소 유형', val: a.stayType || '미추출', ok: !!a.stayType },
      { ic: 'wallet', label: '예산', val: a.budget.found ? a.budget.label : '미추출', ok: !!a.budget.found },
      { ic: 'calendar', label: '시기·기간', val: a.period.label !== '미추출' ? a.period.label : '미추출', ok: a.period.label !== '미추출' }
    ];
    var gridHtml = items.map(function (it) {
      return '<div class="ana-item' + (it.ok ? '' : ' is-empty') + '"><span class="ana-ic">' + icon(it.ic) + '</span><div><small>' + it.label + '</small><b>' + esc(it.val) + '</b></div></div>';
    }).join('');
    gridHtml += '<div class="ana-item ana-tags' + (a.tags.length ? '' : ' is-empty') + '"><span class="ana-ic">' + icon('tag') + '</span><div><small>핵심 태그 (' + a.tags.length + ')</small>' +
      (a.tags.length ? '<div class="tag-chips">' + a.tags.map(function (t) { return '<span class="tag-chip">' + esc(t) + '</span>'; }).join('') + '</div>' : '<b>미추출</b>') +
      '</div></div>';
    $('#anaGrid').innerHTML = gridHtml;

    var warn = $('#motelWarnAna');
    if (a.isMotel) {
      warn.hidden = false;
      warn.innerHTML = '<b>⚠️ 모텔 조건 감지 — 모텔 제외 자동 경보</b><span>모텔 · 항공 · 항공+숙소 · 공간대여 · 렌터카는 국내 주요 OTA A 마케팅 파트너 커미션 대상에서 제외됩니다. [최고 수익 경로 보기]에서 대체 경로(통합 제휴 중개 플랫폼 경유 등)를 확인하세요.</span>';
    } else { warn.hidden = true; }

    var partsHost = $('#anaParts');
    if (!a.text) {
      partsHost.innerHTML = '<div class="empty-box">문장을 입력하면 4가지 항목(조건 구체성 · 예약 시점·기간 · 가격·예약 질의 · 정보 요청)의 점수 근거가 여기에 표시됩니다.</div>';
    } else {
      partsHost.innerHTML = a.parts.map(function (p) {
        var pct = Math.round(p.pts / p.max * 100);
        return '<div class="part"><div class="part-head"><span>' + esc(p.label) + '</span><b>' + p.pts + ' / ' + p.max + '</b></div><div class="part-bar"><span style="width:' + pct + '%"></span></div><small>' + esc(p.detail) + '</small></div>';
      }).join('');
    }
  }

  function runAnalysis(showToast) {
    var text = $('#srInput').value;
    if (!text.trim()) {
      state.analysis = emptyAnalysis();
      renderIntent(); renderRouter();
      if (showToast) toast('분석할 문장을 입력해 주세요.');
      return;
    }
    state.analysis = analyzeIntent(text);
    renderIntent(); renderRouter();
    if (showToast) toast('의도를 분석했어요 — 전환 의도 ' + state.analysis.score + '점');
  }

  /* ============================================================
     5. 수익 라우터 (최적 라우팅 엔진 한국형)
     ============================================================ */
  function rankPlatforms(a, partners) {
    var isMotel = a.stayType === '모텔';
    var isHotel = a.stayType === '호텔' || a.stayType === '리조트';
    var tags = a.tags || [];
    var has = function (t) { return tags.indexOf(t) !== -1; };
    var region = a.region || '';
    var localCount = 0;
    (partners || []).forEach(function (p) { if (p.region === region && p.status !== '보류') localCount++; });
    var isLocalRegion = region === '경주' || region === '포항';
    var price = (a.budget && a.budget.value) ? a.budget.value * 10000 : 200000;
    var rows = [];

    /* --- 국내 주요 OTA A --- */
    (function () {
      var excluded = isMotel;
      var rate = excluded ? 0 : 6;
      var fit = excluded ? 0 : (18 + ((has('조식') || has('주차') || has('오션뷰')) ? 2 : 0) + (isHotel ? 2 : 0));
      var score = excluded ? 0 : Math.min(100, round1((rate / 7) * 55 + fit));
      var reasons = [];
      if (excluded) {
        reasons.push('⛔ 모텔은 국내 주요 OTA A 커미션 제외 상품 — 이 조건에서는 수익 0원');
        reasons.push('대신 통합 제휴 중개 플랫폼(국내 OTA 경유) 또는 로컬 직거래 경로를 확인하세요');
      } else {
        reasons.push('국내 숙소 6% — 추출된 숙소 유형(' + (a.stayType || '국내 숙소') + ')과 일치');
        reasons.push('월 정산 50만 원 이상 시 5~15% 인센티브(월 최대 300만 원)');
        if (has('조식') || has('주차') || has('오션뷰')) reasons.push('호텔·펜션 재고와 추출 태그(조식·주차·오션뷰)가 잘 맞음');
        if (isHotel) reasons.push('호텔·리조트 재고가 풍부한 국내 대표 숙박 플랫폼');
      }
      rows.push({ id: 'otaA', rate: rate, fit: fit, score: score, excluded: excluded, eligible: !excluded, perBooking: Math.round(price * rate / 100), price: price, reasons: reasons, caveat: excluded ? '모텔·항공·항공+숙소·공간대여·렌터카 제외' : null });
    })();

    /* --- 국내 주요 OTA B --- */
    (function () {
      var rate = 7;
      var fit = isMotel ? 4 : (isHotel ? 12 : 8) + ((has('오션뷰') || has('감성')) ? 2 : 0);
      var score = Math.min(100, round1((rate / 7) * 55 + fit));
      var reasons = ['최대 7% — 숙박·투어·티켓·항공 통합(클릭 후 7일·여행 완료 기준)'];
      if (isHotel) reasons.push('호텔·리조트 조건과 잘 맞음 — 상품별 실제 요율은 계정에서 확인');
      else reasons.push('펜션·체험 등 투어·티켓을 함께 묶는 콘텐츠에 유리');
      if (isMotel) reasons.push('모텔 재고는 드물어 보조 경로로만 권장');
      reasons.push('최소 지급 10만 원 초과 · 사업자는 일반과세자만 가입');
      rows.push({ id: 'otaB', rate: rate, fit: fit, score: score, excluded: false, eligible: true, perBooking: Math.round(price * rate / 100), price: price, reasons: reasons, caveat: isMotel ? '모텔 재고 드묾 (투어·티켓·호텔 중심)' : '최대 7% 기준 · 상품별 차등' });
    })();

    /* --- 해외·글로벌 예약 플랫폼 --- */
    (function () {
      var rate = 6;
      var fit = isHotel ? 18 : (isMotel ? 6 : 8);
      var score = Math.min(100, round1((rate / 7) * 55 + fit));
      var reasons = ['공식 FAQ 예시 호텔 6% — 기본 최대 7%(상품·월 실적별 차등)', '웹 쿠키 30일·앱 쿠키 7일로 추적 기간이 길어 비교 후 예약에 유리', '최소 지급 US$200 · 입금까지 보통 영업일 40~60일'];
      if (isHotel) reasons.push('호텔 비중이 높은 조건과 잘 맞음');
      rows.push({ id: 'globalbook', rate: rate, fit: fit, score: score, excluded: false, eligible: true, perBooking: Math.round(price * rate / 100), price: price, reasons: reasons, caveat: isMotel ? '모텔 재고는 계정별 확인 필요' : null });
    })();

    /* --- 통합 제휴 중개 플랫폼 --- */
    (function () {
      var grade = 80;
      var rate = round1(6 * grade / 100);
      var fit = isMotel ? 28 : 16 + (has('가성비') ? 2 : 0);
      var score = Math.min(100, round1((rate / 7) * 55 + fit));
      var reasons = ['36개 여행사 통합 — 국내외 주요 OTA·예약 플랫폼 한 계정 발급', '등급 배분 스타터 60% → 루키 70% → 프로 80% → 스타 90% → 엘리트 100% · 최소 출금 5만 원'];
      if (isMotel) reasons.push('모텔 재고가 있는 국내 OTA 경유 — 국내 주요 OTA A 제외 시 유효한 경로');
      else reasons.push('실효 4.8% 가정(제휴사 평균 6% × 프로 80%) — 등급이 오르면 최대 6%까지');
      rows.push({ id: 'affiliatehub', rate: rate, fit: fit, score: score, excluded: false, eligible: true, perBooking: Math.round(price * rate / 100), price: price, reasons: reasons, caveat: '실효 수수료는 가정값 · 제휴사별 상세정보 확인' });
    })();

    /* --- 로컬 직거래 --- */
    (function () {
      var rate = 0;
      var fit = (isLocalRegion ? 20 : 8) + Math.min(6, localCount * 3) + ((has('감성') || has('독채·프라이빗')) ? 2 : 0);
      var score = Math.min(100, round1(rate + fit));
      var reasons = ['수수료 0% — 플랫폼 중개 수수료 없이 직접 계약', '입점비·월 정액·건당 소개료 모델을 협의해 수익 구조를 직접 설계'];
      if (isLocalRegion) reasons.push(region + ' 지역 직거래 파트너 후보 — 직거래 보드에서 관리');
      else reasons.push('지역 직거래는 직접 영업·응대·정산이 필요');
      if (localCount) reasons.push('직거래 보드에 ' + region + ' 파트너 ' + localCount + '곳 등록됨');
      rows.push({ id: 'local', rate: rate, fit: fit, score: score, excluded: false, eligible: true, perBooking: 0, price: price, reasons: reasons, caveat: '수수료 대신 입점비·소개료 협의' });
    })();

    rows.sort(function (x, y) {
      if (x.excluded !== y.excluded) return x.excluded ? 1 : -1;
      return y.score - x.score;
    });
    var rank = 0;
    rows.forEach(function (r) { r.rank = r.excluded ? 0 : ++rank; });
    return rows;
  }

  function renderRouter() {
    var a = state.analysis || emptyAnalysis();
    var rows = rankPlatforms(a, state.partners);
    state.routerRows = rows;

    /* 조건 칩 */
    var chips = [];
    if (a.region) chips.push('📍 ' + a.region);
    if (a.companion) chips.push('👥 ' + a.companion);
    if (a.stayType) chips.push('🏨 ' + a.stayType);
    if (a.budget.found) chips.push('💰 ' + a.budget.label);
    if (a.tags.length) chips.push('🏷️ ' + a.tags.join(' · '));
    if (a.period.label !== '미추출') chips.push('📅 ' + a.period.label);
    $('#routerCond').innerHTML = chips.length
      ? chips.map(function (c) { return '<span class="cond-chip">' + esc(c) + '</span>'; }).join('') + '<span class="cond-score">전환 의도 ' + a.score + '점</span>'
      : '<span class="cond-chip is-empty">조건 미추출 — 의도 포착 탭에서 예시 프리셋을 선택해 보세요</span>';

    /* 모텔 경보 */
    var warn = $('#routerWarn');
    if (a.isMotel) {
      warn.hidden = false;
      warn.innerHTML = '<b>⚠️ 모텔 제외 자동 경보</b><span>모텔 · 항공 · 항공+숙소 · 공간대여 · 렌터카는 <b>국내 주요 OTA A 마케팅 파트너 커미션 대상에서 제외</b>됩니다. 이 조건에서는 <b>통합 제휴 중개 플랫폼(국내 OTA 경유)</b> 또는 로컬 직거래 경로를 안내합니다.</span>';
    } else { warn.hidden = true; }

    /* 랭킹 카드 */
    var html = rows.map(function (row) {
      var p = platById(row.id);
      var top = row.rank === 1 && !row.excluded;
      var rateLabel = row.id === 'affiliatehub' ? row.rate + '% (가정)' : row.rate + '%';
      var perTxt = row.id === 'local' ? '0원 (수수료 없음 · 협의)' : fmtWon(row.perBooking);
      return '<article class="plat-card' + (top ? ' is-top' : '') + (row.excluded ? ' is-excluded' : '') + '" data-plat="' + p.id + '" style="--pa:' + p.accent + '">' +
        '<div class="plat-rank">' + (row.excluded ? '제외' : '#' + row.rank) + '</div>' +
        '<div class="plat-logo">' + icon(p.icon) + '</div>' +
        '<div class="plat-body">' +
          '<div class="plat-head"><h3>' + esc(p.name) + '</h3>' +
            (top ? '<span class="badge badge-top">🏆 이 조건 최고 수익 경로</span>' : '') +
            (row.excluded ? '<span class="badge badge-excl">⛔ 커미션 제외</span>' : '') +
            (p.id === 'affiliatehub' ? '<span class="badge badge-soft">등급 프로 80% 가정</span>' : '') +
            (p.id === 'local' ? '<span class="badge badge-em">수수료 0% 파트너</span>' : '') +
          '</div>' +
          '<div class="plat-metrics">' +
            '<span class="metric">실효 수수료 <b>' + rateLabel + '</b></span>' +
            '<span class="metric">1건당 약 <b>' + perTxt + '</b></span>' +
            '<span class="metric">추천 점수 <b>' + row.score + '</b>/100</span>' +
            '<span class="metric muted">객단가 ' + fmtShortWon(row.price) + ' 기준</span>' +
          '</div>' +
          '<div class="scorebar"><span style="width:' + Math.max(2, row.score) + '%"></span></div>' +
          '<ul class="plat-reasons">' + row.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
          (row.caveat ? '<p class="plat-caveat">' + icon('alert') + '<span>' + esc(row.caveat) + '</span></p>' : '') +
          '<div class="plat-meta">' +
            '<span class="pm">' + icon('cookie') + ' 쿠키·인정: ' + esc(p.cookie) + '</span>' +
            '<span class="pm">' + icon('coins') + ' 최소 정산: ' + esc(p.minPayout) + '</span>' +
            '<span class="pm">' + icon('alert') + ' 제외: ' + esc(p.exclusions.join(' · ')) + '</span>' +
            '<span class="pm">' + icon('gift') + ' 인센티브: ' + esc(p.incentive) + '</span>' +
          '</div>' +
          '<div class="plat-actions">' +
            '<button type="button" class="btn small btn-grad" data-make-content="' + p.id + '">이 경로로 콘텐츠 만들기</button>' +
            (p.id === 'local'
              ? '<button type="button" class="btn small btn-ghost" data-goto-local="1">직거래 보드에서 파트너 관리 →</button>'
              : (p.url
                  ? '<a class="btn small btn-ghost" href="' + p.url + '" target="_blank" rel="noopener noreferrer">공식 파트너 페이지 ↗</a>'
                  : '<span class="btn small btn-ghost is-note">파트너센터에서 직접 확인</span>')) +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    $('#routerList').innerHTML = html;

    /* 정직 비교표 */
    $('#routerTableBody').innerHTML = D.PLATFORMS.map(function (p) {
      return '<tr>' +
        '<td><b>' + esc(p.name) + '</b></td>' +
        '<td>' + p.rates.map(function (r) { return '<span class="t-rate"><b>' + esc(r.value) + '</b> ' + esc(r.label) + '</span>'; }).join('') + '</td>' +
        '<td>' + esc(p.cookie) + '</td>' +
        '<td>' + esc(p.minPayout) + '</td>' +
        '<td>' + esc(p.exclusions.join(' · ')) + '<br><small>' + esc(p.incentive) + '<br>' + p.notes.map(esc).join('<br>') + '</small></td>' +
        '<td>' + (p.url ? '<a class="ext-link" href="' + p.url + '" target="_blank" rel="noopener noreferrer">' + esc(p.urlLabel) + ' ↗</a>' : '<small>' + esc(p.urlLabel) + '</small>') + '</td>' +
      '</tr>';
    }).join('');
  }

  /* ============================================================
     6. 원클릭 콘텐츠 & 제휴 링크 빌더 (자동 링크 삽입 모듈 한국형)
     ============================================================ */
  function scanBanned(text) {
    var hits = [];
    D.BANNED.forEach(function (b) { if (text.indexOf(b.w) !== -1) hits.push(b); });
    var uniq = [];
    hits.forEach(function (h) { if (!uniq.some(function (u) { return u.w === h.w; })) uniq.push(h); });
    return uniq.filter(function (h) {
      return !uniq.some(function (o) { return o.w !== h.w && o.w.indexOf(h.w) !== -1; });
    });
  }

  function buildContent(fmt, a, p, ctaRaw) {
    var region = a.region || '국내 여행지';
    var type = a.stayType || '숙소';
    var comp = a.companion || '여행객';
    var budget = (a.budget && a.budget.found) ? a.budget.label : '예산 미정';
    var tags = (a.tags && a.tags.length) ? a.tags : ['주차', '조용한'];
    var tagLine = tags.join(' · ');
    var tag1 = tags[0], tag2 = tags[1] || tags[0];
    var period = (a.period && a.period.label && a.period.label !== '미추출') ? a.period.label : '원하는 날짜';
    var rateTxt = p.id === 'otaA' ? '국내 숙소 6%' : p.id === 'otaB' ? '최대 7%' : p.id === 'globalbook' ? '호텔 6% 예시' : p.id === 'affiliatehub' ? '등급별 60~100% 배분' : '수수료 0% (직접 계약)';
    var cta = ctaRaw && ctaRaw.trim() ? ctaRaw.trim() : '[여기에 내 제휴 링크를 붙여넣으세요]';
    var DISC = D.DISCLOSURE;
    function hashy(s) { return '#' + String(s).replace(/[^\w가-힣]/g, ''); }
    var hashes = [hashy(region + '여행'), hashy(region + type), hashy(comp), hashy(tag1), '#숙소추천', '#국내여행'].join(' ');
    var shortDisc = '※ 광고·제휴 안내: 이 콘텐츠에는 제휴 링크가 포함되어 있으며, 예약 시 일정 수수료를 지급받습니다.';

    if (fmt === 'blog') {
      return DISC + '\n\n' +
        '📌 제목: ' + region + ' ' + type + ' 추천 — ' + comp + ' 여행에 맞는 ' + tag1 + '·' + tag2 + ' 조건 정리\n\n' +
        region + '로 ' + comp + ' 여행을 준비 중이라면, ' + type + '을 고를 때 ' + tagLine + ' 조건을 먼저 확인해 보세요.\n' +
        period + ' 일정이라면 아래 기준으로 비교하면 실패를 줄일 수 있습니다.\n\n' +
        '■ 이 글에서 정리한 조건\n' +
        '· 지역: ' + region + '\n' +
        '· 동행: ' + comp + '\n' +
        '· 숙소 유형: ' + type + '\n' +
        '· 예산: ' + budget + '\n' +
        '· 핵심 조건: ' + tagLine + '\n' +
        '· 일정: ' + period + '\n\n' +
        '■ 한눈에 비교표\n' +
        '| 구분 | 추천 기준 | 확인 포인트 |\n' +
        '| --- | --- | --- |\n' +
        '| 예약 경로 | ' + p.short + ' (' + rateTxt + ') | ' + p.name + ' |\n' +
        '| 예산 | ' + budget + ' | 주말·성수기 요금 변동 확인 |\n' +
        '| 핵심 조건 | ' + tagLine + ' | 최신 후기·사진 확인 |\n\n' +
        '■ 고르는 순서\n' +
        '1) ' + tag1 + ' 조건이 실제로 제공되는지 숙소 상세·후기로 확인하세요.\n' +
        '2) ' + budget + ' 기준으로 주말 요금이 얼마나 올라가는지 확인하세요.\n' +
        '3) 예약 전 취소·환불 규정을 한 번 더 읽어 보세요.\n\n' +
        '■ 예약 바로가기\n' +
        '[' + p.short + '에서 ' + region + ' ' + type + ' 찾아보기]\n' +
        cta + '\n\n' +
        hashes + '\n\n' +
        shortDisc;
    }
    if (fmt === 'openblog') {
      return DISC + '\n\n' +
        '## ' + region + ' ' + type + ' 추천 | ' + comp + ' 여행 ' + tag1 + '·' + tag2 + ' 조건별 정리\n\n' +
        '**핵심 요약** — ' + region + ' · ' + comp + ' · ' + type + ' · ' + budget + ' · ' + tagLine + '\n\n' +
        '### 1. 어떤 숙소를 찾아야 할까\n' +
        region + '에서 ' + comp + ' 여행에 맞는 ' + type + '을 찾는다면 ' + tagLine + '을 우선 확인하세요. ' + period + ' 일정 기준으로 비교했습니다.\n\n' +
        '### 2. 조건별 비교표\n\n' +
        '| 구분 | 내용 | 확인 포인트 |\n' +
        '| --- | --- | --- |\n' +
        '| 예약 경로 | ' + p.name + ' (' + rateTxt + ') | 파트너센터에서 링크 발급 |\n' +
        '| 예산 | ' + budget + ' | 주말·성수기 요금 확인 |\n' +
        '| 핵심 조건 | ' + tagLine + ' | 후기 최신순 확인 |\n' +
        '| 일정 | ' + period + ' | 예약 가능 일정 확인 |\n\n' +
        '### 3. 예약 링크\n' +
        '- [' + p.short + '에서 ' + region + ' ' + type + ' 보기](' + cta + ')\n\n' +
        '### 4. 참고\n' +
        '가격·예약 가능 여부는 예약 시점에 달라질 수 있습니다.\n\n' +
        hashes;
    }
    if (fmt === 'insta') {
      return shortDisc + '\n\n' +
        '📸 ' + region + ' ' + type + ' 찾는 ' + comp + ' 여행객 주목 👀\n' +
        tagLine + ' 다 챙긴 곳으로 골라 봤어요.\n\n' +
        '· 지역: ' + region + '\n' +
        '· 유형: ' + type + '\n' +
        '· 예산: ' + budget + '\n' +
        '· 일정: ' + period + '\n' +
        '· 추천 경로: ' + p.short + ' (' + rateTxt + ')\n\n' +
        '저장해 두고 ' + period + ' 숙소 고를 때 꺼내 보세요!\n' +
        '👉 프로필 링크 / 스토리 링크에서 확인\n' +
        cta + '\n\n' +
        hashes + ' #광고 #제휴';
    }
    /* shorts */
    return DISC + '\n\n' +
      '🎬 숏폼 영상 30~40초 대본 — ' + region + ' ' + type + ' (' + comp + ')\n\n' +
      '[0~3초 후킹] "' + region + ' ' + type + ', 이 조건만 보면 실패 안 해요."\n' +
      '[3~10초 문제] "' + comp + ' 여행인데 ' + tagLine + ' 다 되는 곳, 어디 있어요?"\n' +
      '[10~22초 해결] "지역은 ' + region + ', 예산은 ' + budget + ', 일정은 ' + period + '. 비교표로 정리했어요."\n' +
      '[22~32초 근거] "' + tag1 + '·' + tag2 + ' 조건을 후기와 사진으로 먼저 확인하세요. 추천 경로는 ' + p.short + '입니다."\n' +
      '[32~40초 CTA] "자세한 곳은 아래 설명란 링크에서 확인하세요. 저장해 두세요!"\n\n' +
      '[자막] ' + region + ' ' + type + ' · ' + budget + ' · ' + tagLine + '\n' +
      '[설명란 CTA] ' + cta + '\n' +
      '[고정 댓글] ' + shortDisc + '\n\n' +
      hashes;
  }

  function renderGuard() {
    var el = $('#guardResult');
    var txt = $('#guardInput').value;
    if (!txt.trim()) {
      el.className = 'guard-result';
      el.textContent = '금지 표현이 없습니다.';
      return;
    }
    var hits = scanBanned(txt);
    if (hits.length) {
      el.className = 'guard-result is-warn';
      el.innerHTML = '⚠️ 금지·과장 표현 ' + hits.length + '개 감지 — ' + hits.map(function (h) { return '<b>' + esc(h.w) + '</b> → ' + esc(h.alt); }).join(' · ') + ' 로 바꿔 보세요.';
    } else {
      el.className = 'guard-result is-ok';
      el.textContent = '✅ 금지 표현이 없습니다. 공정위 문구(경제적 이해관계)를 상단에 꼭 넣어 주세요.';
    }
  }

  function renderBuilder() {
    var a = state.analysis || emptyAnalysis();
    var p = platById(state.builderPlatform);
    var text = buildContent(state.builderFormat, a, p, state.ctaLink);
    $('#contentOut').value = text;
    $('#bContentMeta').textContent = '· ' + FORMAT_LABELS[state.builderFormat] + ' · ' + p.short;
    var hits = scanBanned(text);
    var w = $('#bannedWarn');
    if (hits.length) {
      w.hidden = false;
      w.innerHTML = '<b>⚠️ 금지·과장 표현 감지</b><span>' + hits.map(function (h) { return esc(h.w) + ' → ' + esc(h.alt); }).join(' · ') + '</span>';
    } else {
      w.hidden = true;
    }
    renderGuard();
  }

  /* ============================================================
     7. 월 수익·인센티브 시뮬레이터
     ============================================================ */
  var SIM_SCEN = [
    { id: 'conservative', label: '보수', desc: '방문자 60% · CTR 80% · 전환율 80%', mult: { v: 0.6, c: 0.8, k: 0.8 } },
    { id: 'base', label: '기본', desc: '입력값 그대로', mult: { v: 1, c: 1, k: 1 } },
    { id: 'growth', label: '성장', desc: '방문자 150% · CTR 115% · 전환율 125%', mult: { v: 1.5, c: 1.15, k: 1.25 } }
  ];

  function readSim() {
    return {
      visitors: +$('#simVisitors').value,
      ctr: +$('#simCtr').value,
      conv: +$('#simConv').value,
      price: +$('#simPrice').value,
      type: $('#simType').value,
      platform: $('#simPlatform').value,
      grade: +$('#simGrade').value,
      cost: +$('#simCost').value,
      upsells: { sim: $('#upSim').checked, car: $('#upCar').checked, leisure: $('#upLeisure').checked }
    };
  }

  function effectiveRate(platform, type, grade) {
    var baseMap = { domestic: 6, overseas: 5, leisure: 4, tour: 7, motel: 6 };
    var base = baseMap[type] || 6;
    if (platform === 'otaA') {
      if (type === 'motel') return { rate: 0, note: '모텔은 국내 주요 OTA A 커미션 제외 → 0%', warn: '⚠️ 모텔은 국내 주요 OTA A 마케팅 파트너 커미션 대상에서 제외됩니다(모텔·항공·항공+숙소·공간대여·렌터카). 주력 플랫폼을 통합 제휴 중개 플랫폼(국내 OTA 경유) 또는 로컬 직거래로 바꿔 보세요.' };
      if (type === 'tour') return { rate: 7, note: '국내 주요 OTA A 해외투어 7% — 오픈 특전(~2027-02-28, 2026-09-08 08:00 이후 결제분)', warn: '' };
      if (type === 'overseas') return { rate: 5, note: '국내 주요 OTA A 해외 숙소 5% 기준', warn: '' };
      if (type === 'leisure') return { rate: 4, note: '국내 주요 OTA A 레저·티켓·패키지 4% 기준', warn: '' };
      return { rate: 6, note: '국내 주요 OTA A 국내 숙소 6% 기준 · 월 정산 50만 원 이상 시 5~15% 인센티브 자동 적용', warn: '' };
    }
    if (platform === 'affiliatehub') {
      var r = round1(base * grade / 100);
      return { rate: r, note: '통합 제휴 중개 플랫폼 등급 ' + grade + '% 배분 × 제휴사 평균 ' + base + '% 가정 = ' + r + '%', warn: '' };
    }
    if (platform === 'otaB') {
      if (type === 'motel') return { rate: 5, note: '국내 주요 OTA B 최대 7% 가정(모텔은 5% 보수 가정 · 재고 드묾)', warn: '' };
      return { rate: 7, note: '국내 주요 OTA B 최대 7% 가정(상품별 차등 · 클릭 후 7일 · 여행 완료 기준)', warn: '' };
    }
    if (platform === 'globalbook') {
      var r2 = (type === 'leisure' || type === 'tour') ? 4 : 6;
      return { rate: r2, note: '해외·글로벌 예약 플랫폼 공식 FAQ 예시 호텔 6% 기준(최대 7% · 상품별 차등)', warn: '' };
    }
    return { rate: 0, note: '로컬 직거래 — 플랫폼 수수료 0% · 입점비/소개료 별도 협의', warn: '' };
  }

  function otaAIncentiveRate(c) {
    if (c >= 5000000) return 15;
    if (c >= 3000000) return 10;
    if (c >= 1000000) return 7;
    if (c >= 500000) return 5;
    return 0;
  }

  function calcScenario(sim, effRate, mult) {
    var visitors = sim.visitors * mult.v;
    var ctr = Math.min(30, sim.ctr * mult.c);
    var conv = Math.min(30, sim.conv * mult.k);
    var bookings = visitors * (ctr / 100) * (conv / 100);
    var gross = bookings * sim.price;
    var commission = gross * effRate / 100;
    var incRate = (sim.platform === 'otaA' && sim.type !== 'motel') ? otaAIncentiveRate(commission) : 0;
    var incentive = Math.min(commission * incRate / 100, 3000000);
    var upsell = 0;
    D.UPSELLS.forEach(function (u) {
      if (sim.upsells[u.id]) upsell += bookings * u.attach * u.unit * (u.rate / 100);
    });
    var total = commission + incentive + upsell;
    return { visitors: visitors, ctr: ctr, conv: conv, bookings: bookings, gross: gross, commission: commission, incRate: incRate, incentive: incentive, upsell: upsell, total: total, net: total - sim.cost };
  }

  function renderSim() {
    var sim = readSim();
    var eff = effectiveRate(sim.platform, sim.type, sim.grade);
    $('#vVisitors').textContent = fmtNum(sim.visitors) + '명';
    $('#vCtr').textContent = sim.ctr.toFixed(1) + '%';
    $('#vConv').textContent = sim.conv.toFixed(1) + '%';
    $('#vPrice').textContent = fmtWon(sim.price);
    $('#vCost').textContent = fmtWon(sim.cost);

    var w = $('#simWarn');
    if (eff.warn) { w.hidden = false; w.innerHTML = '<b>⚠️ 모텔 제외 경보</b><span>' + esc(eff.warn) + '</span>'; } else { w.hidden = true; }
    $('#simRateNote').textContent = eff.note;

    var results = SIM_SCEN.map(function (s) {
      var r = calcScenario(sim, eff.rate, s.mult);
      r.id = s.id; r.label = s.label; r.desc = s.desc;
      return r;
    });
    var base = results[1];

    /* 인센티브 배지 */
    var incBadge = $('#simIncentiveBadge');
    if (sim.platform === 'otaA' && sim.type !== 'motel') {
      if (base.incRate > 0) incBadge.textContent = '국내 주요 OTA A 인센티브 ' + base.incRate + '% 적용 — ' + fmtWon(Math.round(base.incentive)) + ' (월 최대 300만 원)';
      else incBadge.textContent = '국내 주요 OTA A 인센티브 0% — 월 커미션 50만 원 미만';
    } else if (sim.platform === 'otaA' && sim.type === 'motel') {
      incBadge.textContent = '국내 주요 OTA A 모텔 제외 — 인센티브 없음';
    } else {
      incBadge.textContent = '국내 주요 OTA A 인센티브는 국내 주요 OTA A 선택 시 자동 계산';
    }

    /* KPI */
    $('#kpiBookings').textContent = fmtNum(Math.round(base.bookings)) + '건';
    $('#kpiCommission').textContent = fmtWon(Math.round(base.commission));
    $('#kpiIncentive').textContent = fmtWon(Math.round(base.incentive));
    $('#kpiUpsell').textContent = fmtWon(Math.round(base.upsell));
    var netEl = $('#kpiNet');
    netEl.textContent = fmtWon(Math.round(base.net));
    netEl.classList.toggle('neg', base.net < 0);

    /* 표 */
    $('#simTableBody').innerHTML = results.map(function (r) {
      return '<tr class="' + (r.id === 'base' ? 'is-base' : '') + '">' +
        '<td><b>' + r.label + '</b><br><small>' + esc(r.desc) + '</small></td>' +
        '<td>' + fmtNum(Math.round(r.bookings)) + '건</td>' +
        '<td>' + fmtWon(Math.round(r.commission)) + '</td>' +
        '<td>' + fmtWon(Math.round(r.incentive)) + (r.incRate ? '<br><small>' + r.incRate + '%</small>' : '') + '</td>' +
        '<td>' + fmtWon(Math.round(r.upsell)) + '</td>' +
        '<td><b>' + fmtWon(Math.round(r.total)) + '</b></td>' +
        '<td class="' + (r.net >= 0 ? 'pos' : 'neg') + '"><b>' + fmtWon(Math.round(r.net)) + '</b></td>' +
      '</tr>';
    }).join('');

    /* 차트 */
    var W = 640, H = 320, L = 62, R = 16, T = 30, B = 54;
    var pw = W - L - R, ph = H - T - B;
    var maxV = Math.max.apply(null, results.map(function (r) { return r.total; }).concat([sim.cost, 1])) * 1.18;
    function y(v) { return T + ph - (v / maxV) * ph; }
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="sim-svg" role="img" aria-label="보수·기본·성장 3단계 월 수익 및 손익 그래프">';
    for (var g = 0; g <= 4; g++) {
      var gv = maxV * g / 4, gy = y(gv);
      svg += '<line x1="' + L + '" y1="' + gy + '" x2="' + (W - R) + '" y2="' + gy + '" stroke="#e2e8f5" stroke-width="1"/>';
      svg += '<text x="' + (L - 8) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="11" fill="#8b96ad">' + esc(fmtShortWon(gv)) + '</text>';
    }
    svg += '<line x1="' + L + '" y1="' + (T + ph) + '" x2="' + (W - R) + '" y2="' + (T + ph) + '" stroke="#cbd5e1" stroke-width="1.5"/>';
    var cy = y(sim.cost);
    svg += '<line x1="' + L + '" y1="' + cy + '" x2="' + (W - R) + '" y2="' + cy + '" stroke="#fb7185" stroke-width="1.6" stroke-dasharray="6 5"/>';
    var colors = { commission: '#6366f1', incentive: '#f59e0b', upsell: '#14b8a6' };
    results.forEach(function (r, i) {
      var cx = L + pw * (i + 0.5) / results.length;
      var bw = 86, x0 = cx - bw / 2;
      var acc = 0;
      [['commission', r.commission], ['incentive', r.incentive], ['upsell', r.upsell]].forEach(function (pair) {
        var v = pair[1];
        if (v <= 0) return;
        var y1 = y(acc + v), y2 = y(acc);
        var h = Math.max(1, y2 - y1);
        svg += '<rect x="' + x0 + '" y="' + y1 + '" width="' + bw + '" height="' + h + '" rx="4" fill="' + colors[pair[0]] + '"/>';
        acc += v;
      });
      if (r.total <= 0) svg += '<rect x="' + x0 + '" y="' + (T + ph - 2) + '" width="' + bw + '" height="2" rx="1" fill="#cbd5e1"/>';
      var ty = y(r.total);
      svg += '<text x="' + cx + '" y="' + Math.max(14, ty - 8) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#1e1b4b">' + esc(fmtShortWon(r.total)) + '</text>';
      svg += '<text x="' + cx + '" y="' + (T + ph + 22) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">' + r.label + '</text>';
      svg += '<text x="' + cx + '" y="' + (T + ph + 38) + '" text-anchor="middle" font-size="10.5" fill="' + (r.net >= 0 ? '#059669' : '#e11d48') + '">순수익 ' + esc(fmtShortWon(r.net)) + '</text>';
    });
    svg += '<text x="' + (L + 6) + '" y="' + Math.max(14, cy - 6) + '" text-anchor="start" font-size="11" font-weight="800" fill="#e11d48" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">운영비 기준선 ' + esc(fmtShortWon(sim.cost)) + '</text>';
    svg += '</svg>';
    $('#simChart').innerHTML = '<div class="chart-legend">' +
      '<span><i style="background:#6366f1"></i>커미션</span>' +
      '<span><i style="background:#f59e0b"></i>국내 주요 OTA A 인센티브</span>' +
      '<span><i style="background:#14b8a6"></i>업셀</span>' +
      '<span><i class="dash"></i>운영비 기준선</span>' +
      '</div>' + svg;

    $('#simBreakNote').textContent = '기본 시나리오 — 월 예약 ' + fmtNum(Math.round(base.bookings)) + '건 · 커미션 ' + fmtWon(Math.round(base.commission)) +
      ' · 인센티브 ' + fmtWon(Math.round(base.incentive)) + (base.incRate ? ' (' + base.incRate + '%)' : '') +
      ' · 업셀 ' + fmtWon(Math.round(base.upsell)) + ' · 월 합계 ' + fmtWon(Math.round(base.total)) +
      ' · 운영비 ' + fmtWon(sim.cost) + ' 차감 후 순수익 ' + fmtWon(Math.round(base.net)) + ' (세전)';

    var beEl = $('#simBreakEven');
    if (eff.rate <= 0) {
      beEl.textContent = '손익분기 — 수수료 0% 경로라 예약 건으로는 운영비를 회수할 수 없습니다. 입점비·소개료 모델을 따로 설계하세요.';
    } else {
      var perBooking = sim.price * eff.rate / 100;
      D.UPSELLS.forEach(function (u) { if (sim.upsells[u.id]) perBooking += u.attach * u.unit * (u.rate / 100); });
      var be = perBooking > 0 ? Math.ceil(sim.cost / perBooking) : 0;
      beEl.textContent = '손익분기 — 월 운영비 ' + fmtWon(sim.cost) + ' 회수에 예약 약 ' + fmtNum(be) + '건 필요 (예약 1건당 기대 수익 ' + fmtWon(Math.round(perBooking)) + ')';
    }
  }

  /* ============================================================
     8. 로컬 직거래 보드 · 30일 로드맵 · A4 입점 제안서
     ============================================================ */
  function loadPartners() {
    try {
      var raw = localStorage.getItem(LS.partners);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) { /* ignore */ }
    var seed = D.PARTNER_SEED.map(function (p) { return Object.assign({}, p); });
    savePartners(seed);
    return seed;
  }
  function savePartners(list) {
    try { localStorage.setItem(LS.partners, JSON.stringify(list)); } catch (e) { /* ignore */ }
  }
  function loadRoadmap() {
    try {
      var raw = localStorage.getItem(LS.roadmap);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') return o;
      }
    } catch (e) { /* ignore */ }
    return {};
  }
  function saveRoadmap() {
    try { localStorage.setItem(LS.roadmap, JSON.stringify(state.roadmap)); } catch (e) { /* ignore */ }
  }

  function renderPartners() {
    var list = state.partners;
    var counts = {};
    list.forEach(function (p) { counts[p.status] = (counts[p.status] || 0) + 1; });
    $('#partnerStats').innerHTML = '<span class="pstat total">전체 <b>' + list.length + '</b></span>' +
      D.PARTNER_STATUSES.map(function (s) { return '<span class="pstat">' + esc(s) + ' <b>' + (counts[s] || 0) + '</b></span>'; }).join('');

    if (!list.length) {
      $('#partnerList').innerHTML = '<div class="empty-box">아직 등록한 파트너가 없어요. 위에서 업체명·지역을 입력해 첫 파트너를 추가해 보세요.</div>';
      return;
    }
    $('#partnerList').innerHTML = list.map(function (p) {
      return '<article class="partner-card" data-id="' + esc(p.id) + '">' +
        '<div class="p-main">' +
          '<div class="p-title"><b>' + esc(p.name) + '</b>' + (p.sample ? '<span class="badge badge-soft">샘플</span>' : '') + '<span class="p-status ps-' + esc(p.status) + '">' + esc(p.status) + '</span></div>' +
          '<div class="p-tags"><span class="ptag">' + icon('pin') + esc(p.region || '지역 미정') + '</span><span class="ptag">' + icon('house') + esc(p.type || '기타') + '</span></div>' +
          '<p class="p-memo">' + esc(p.memo || '메모 없음') + '</p>' +
        '</div>' +
        '<div class="p-actions">' +
          '<select data-status-for="' + esc(p.id) + '" aria-label="상태 변경">' + D.PARTNER_STATUSES.map(function (s) { return '<option' + (s === p.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
          '<button type="button" class="btn small btn-soft" data-proposal="' + esc(p.id) + '">' + icon('printer') + ' 제안서</button>' +
          '<button type="button" class="btn small btn-danger" data-del="' + esc(p.id) + '" aria-label="파트너 삭제">' + icon('trash') + '</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function addPartner() {
    var name = $('#pName').value.trim();
    if (!name) { toast('업체명을 입력해 주세요.'); try { $('#pName').focus(); } catch (e) {} return; }
    var p = {
      id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
      name: name,
      region: $('#pRegion').value.trim() || '지역 미정',
      type: $('#pType').value,
      status: $('#pStatus').value,
      memo: $('#pMemo').value.trim()
    };
    state.partners.unshift(p);
    savePartners(state.partners);
    $('#pName').value = ''; $('#pRegion').value = ''; $('#pMemo').value = '';
    renderPartners();
    renderRouter();
    toast('파트너를 추가했어요 — ' + p.name);
  }

  function renderRoadmap() {
    var total = 0, done = 0;
    var html = D.ROADMAP.map(function (w) {
      var wDone = w.items.filter(function (it) { return !!state.roadmap[it.id]; }).length;
      total += w.items.length; done += wDone;
      return '<div class="ro-week">' +
        '<div class="ro-week-head"><span class="ro-week-num">W' + w.week + '</span><div><b>' + esc(w.title) + '</b><small>' + esc(w.goal) + '</small></div><span class="ro-week-count">' + wDone + '/' + w.items.length + '</span></div>' +
        '<ul class="ro-items">' + w.items.map(function (it) {
          var on = !!state.roadmap[it.id];
          return '<li><label class="ro-item' + (on ? ' done' : '') + '"><input type="checkbox" data-rm="' + it.id + '"' + (on ? ' checked' : '') + '><span>' + esc(it.text) + '</span></label></li>';
        }).join('') + '</ul>' +
      '</div>';
    }).join('');
    $('#roadmapList').innerHTML = html;
    var pct = total ? Math.round(done / total * 100) : 0;
    $('#roadmapProgressBar').style.width = pct + '%';
    $('#roadmapProgressText').textContent = done + ' / ' + total + ' 완료 (' + pct + '%)';
  }

  function openProposal(partner) {
    var p = partner || { name: '지역 파트너 숙소', region: '경주', type: '펜션', memo: '' };
    var now = new Date();
    var dateStr = now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate() + '.';
    $('#proposalBody').innerHTML =
      '<div class="prop-head">' +
        '<div class="prop-brand"><span class="prop-logo">' + icon('radar') + '</span><div><b>스테이레이더 (StayRadar)</b><small>로컬 직거래 입점 제안서 · LOCAL PARTNER PROPOSAL</small></div></div>' +
        '<div class="prop-date">' + dateStr + '</div>' +
      '</div>' +
      '<h1 id="proposalTitle" class="prop-title">지역 숙소 · 체험 파트너 입점 제안</h1>' +
      '<p class="prop-lead"><b>' + esc(p.name) + '</b> 대표님께 — 플랫폼 중개 수수료 0%, 지역 여행 콘텐츠로 직접 연결하는 「스테이레이더」 로컬 파트너 제안입니다.</p>' +
      '<table class="prop-table"><tr><th>파트너</th><td>' + esc(p.name) + '</td><th>지역·유형</th><td>' + esc(p.region || '-') + ' · ' + esc(p.type || '-') + '</td></tr>' +
      '<tr><th>메모</th><td colspan="3">' + esc(p.memo || '협의 시 기재') + '</td></tr></table>' +
      '<h2>1. 제안 요약</h2>' +
      '<ul class="prop-list">' +
        '<li><b>수수료 0%</b> — 국내 주요 OTA·글로벌 예약 플랫폼 등 제휴 플랫폼의 예약 수수료(6~7%) 대신, 입점비·월 정액·건당 소개료 모델을 직접 협의합니다.</li>' +
        '<li><b>지역 여행 콘텐츠 노출</b> — 블로그·쇼츠·숏폼 콘텐츠와 「스테이레이더」 직거래 보드에 소개하고, 예약 문의를 숙소로 직접 연결합니다.</li>' +
        '<li><b>공정위 문구 준수</b> — 제휴·소개 사실을 콘텐츠 상단에 표시하고, 과장 표현 없이 사실만 안내합니다.</li>' +
      '</ul>' +
      '<h2>2. 수익 모델 비교</h2>' +
      '<table class="prop-table prop-compare"><thead><tr><th>구분</th><th>제휴 플랫폼</th><th>스테이레이더 직거래</th></tr></thead><tbody>' +
        '<tr><td>예약 수수료</td><td>국내 숙소 6% · 최대 7%</td><td><b>0%</b></td></tr>' +
        '<tr><td>정산</td><td>플랫폼 정산 주기</td><td>파트너와 직접 정산</td></tr>' +
        '<tr><td>노출 방식</td><td>플랫폼 검색 · 제휴 링크</td><td>지역 콘텐츠 · 직거래 보드 직접 소개</td></tr>' +
        '<tr><td>비용 모델</td><td>예약 성사 시 수수료</td><td>입점비 · 월 정액 · 건당 소개료 협의</td></tr>' +
      '</tbody></table>' +
      '<h2>3. 협의가 필요한 사항</h2>' +
      '<ul class="prop-list">' +
        '<li>객실 요금표(주말·성수기) · 예약 가능 일정 · 취소 규정</li>' +
        '<li>사진 · 소개 문구 · 대표 연락 방법(예약 문의 연결)</li>' +
        '<li>입점비 / 월 정액 / 건당 소개료 중 선호 모델과 금액</li>' +
      '</ul>' +
      '<p class="prop-foot">※ 본 제안서는 A4 1페이지 템플릿이며, 실제 계약 조건·요금·일정은 협의로 확정됩니다. 수수료율은 2026년 12월 공식 안내 확인값입니다.<br>문의: 스테이레이더 운영 파트너 · 스테이레이더 (StayRadar) v1.0</p>';
    $('#proposalOverlay').hidden = false;
    document.body.classList.add('modal-open');
  }
  function closeProposal() {
    $('#proposalOverlay').hidden = true;
    document.body.classList.remove('modal-open');
  }

  /* ============================================================
     9. 탭 · 토스트 · 비교표 · 초기화
     ============================================================ */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); el.hidden = true; }, 2200);
  }

  function copyText(text, okMsg) {
    function done() { toast(okMsg || '복사했어요!'); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px';
        document.body.appendChild(ta); ta.focus(); ta.select();
        try { document.execCommand('copy'); } catch (e) { /* ignore */ }
        document.body.removeChild(ta);
      } catch (e) { /* ignore */ }
      done();
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
  }

  function activateTab(id) {
    state.tab = id;
    $$('#tabbar .tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-panel') === id);
    });
  }

  function renderAbout() {
    function rows(list) {
      return list.map(function (c) {
        return '<tr><td><b>' + esc(c.name) + '</b></td><td>' + esc(c.base) + '</td><td>' + esc(c.how) + '</td><td>' + esc(c.rel) + '</td></tr>';
      }).join('');
    }
    $('#compareOverseas tbody').innerHTML = rows(D.COMPARE_OVERSEAS);
    $('#compareDomestic tbody').innerHTML = rows(D.COMPARE_DOMESTIC);
    $('#sourceTable tbody').innerHTML = D.SOURCES.map(function (s) {
      return '<tr><td><b>' + esc(s.name) + '</b></td><td>' + esc(s.key) + '</td><td>' + esc(s.when) + '</td><td>' + (s.url ? '<a class="ext-link" href="' + s.url + '" target="_blank" rel="noopener noreferrer">공식 페이지 ↗</a>' : '<small>파트너센터에서 직접 확인</small>') + '</td></tr>';
    }).join('');
  }

  function fillBuilderPlatforms() {
    var sel = $('#bPlatform');
    sel.innerHTML = D.PLATFORMS.map(function (p) {
      return '<option value="' + p.id + '">' + esc(p.name) + ' — ' + esc(p.headline) + '</option>';
    }).join('');
    sel.value = state.builderPlatform;
  }

  function bindEvents() {
    /* 탭 */
    $('#tabbar').addEventListener('click', function (e) {
      var btn = e.target.closest('.tab-btn');
      if (!btn) return;
      activateTab(btn.getAttribute('data-tab'));
    });

    /* 의도 포착 */
    $('#presetChips').addEventListener('click', function (e) {
      var btn = e.target.closest('.preset-chip');
      if (!btn) return;
      var pr = null;
      D.PRESETS.forEach(function (p) { if (p.id === btn.getAttribute('data-preset')) pr = p; });
      if (!pr) return;
      $('#srInput').value = pr.text;
      runAnalysis(true);
    });
    $('#btnAnalyze').addEventListener('click', function () { runAnalysis(true); });
    $('#btnClearInput').addEventListener('click', function () { $('#srInput').value = ''; state.analysis = emptyAnalysis(); renderIntent(); renderRouter(); });
    $('#btnGoRouter').addEventListener('click', function () { runAnalysis(false); activateTab('router'); });
    $('#btnToIntent').addEventListener('click', function () { activateTab('intent'); });

    /* 라우터 → 콘텐츠/직거래 */
    $('#routerList').addEventListener('click', function (e) {
      var mk = e.target.closest('[data-make-content]');
      if (mk) {
        var id = mk.getAttribute('data-make-content');
        state.builderPlatform = id;
        $('#bPlatform').value = id;
        renderBuilder();
        activateTab('builder');
        toast('「' + platById(id).short + '」 경로로 콘텐츠를 만들었어요.');
        return;
      }
      var gl = e.target.closest('[data-goto-local]');
      if (gl) { activateTab('local'); }
    });

    /* 콘텐츠 빌더 */
    $('#fmtBtns').addEventListener('click', function (e) {
      var btn = e.target.closest('.fmt-btn');
      if (!btn) return;
      state.builderFormat = btn.getAttribute('data-fmt');
      $$('#fmtBtns .fmt-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderBuilder();
    });
    $('#bPlatform').addEventListener('change', function () { state.builderPlatform = $('#bPlatform').value; renderBuilder(); });
    $('#ctaLink').addEventListener('input', function () { state.ctaLink = $('#ctaLink').value; renderBuilder(); });
    $('#btnGen').addEventListener('click', function () { renderBuilder(); toast('콘텐츠를 생성했어요 — ' + FORMAT_LABELS[state.builderFormat]); });
    $('#btnCopy').addEventListener('click', function () { copyText($('#contentOut').value, '콘텐츠를 복사했어요!'); });
    $('#guardInput').addEventListener('input', renderGuard);

    /* 시뮬레이터 */
    var simPanel = $('.tab-panel[data-panel="sim"]');
    simPanel.addEventListener('input', renderSim);
    simPanel.addEventListener('change', renderSim);

    /* 직거래 보드 */
    $('#btnAddPartner').addEventListener('click', addPartner);
    $('#pName').addEventListener('keydown', function (e) { if (e.key === 'Enter') addPartner(); });
    $('#partnerList').addEventListener('change', function (e) {
      var sel = e.target.closest('[data-status-for]');
      if (!sel) return;
      var id = sel.getAttribute('data-status-for');
      var p = null;
      state.partners.forEach(function (x) { if (x.id === id) p = x; });
      if (!p) return;
      p.status = sel.value;
      savePartners(state.partners);
      renderPartners(); renderRouter();
      toast('상태를 「' + p.status + '」로 바꿨어요.');
    });
    $('#partnerList').addEventListener('click', function (e) {
      var del = e.target.closest('[data-del]');
      if (del) {
        var id = del.getAttribute('data-del');
        var removed = null;
        state.partners = state.partners.filter(function (p) { if (p.id === id) { removed = p; return false; } return true; });
        savePartners(state.partners);
        renderPartners(); renderRouter();
        if (removed) toast('파트너를 삭제했어요 — ' + removed.name);
        return;
      }
      var prop = e.target.closest('[data-proposal]');
      if (prop) {
        var pid = prop.getAttribute('data-proposal');
        var p = null;
        state.partners.forEach(function (x) { if (x.id === pid) p = x; });
        openProposal(p);
      }
    });

    /* 30일 로드맵 */
    $('#roadmapList').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-rm]');
      if (!cb) return;
      var id = cb.getAttribute('data-rm');
      if (cb.checked) state.roadmap[id] = true; else delete state.roadmap[id];
      saveRoadmap();
      renderRoadmap();
    });
    $('#btnRoadmapReset').addEventListener('click', function () {
      state.roadmap = {};
      saveRoadmap();
      renderRoadmap();
      toast('로드맵 체크를 초기화했어요.');
    });

    /* 제안서 모달 */
    $('#btnCloseProposal').addEventListener('click', closeProposal);
    $('#btnDoPrint').addEventListener('click', function () { try { window.print(); } catch (e) { /* ignore */ } });
    $('#proposalOverlay').addEventListener('click', function (e) { if (e.target === $('#proposalOverlay')) closeProposal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#proposalOverlay').hidden) closeProposal(); });
  }

  function init() {
    hydrateIcons();
    var bl = $('#brandLogo');
    if (bl) bl.innerHTML = icon('radar');
    $$('[data-logo]').forEach(function (el) { el.innerHTML = icon('radar'); });

    state.partners = loadPartners();
    state.roadmap = loadRoadmap();

    renderPresets();
    fillBuilderPlatforms();
    renderAbout();

    /* 첫 화면: 예시 1번을 기본으로 분석해 둔다 */
    var first = D.PRESETS[0];
    $('#srInput').value = first.text;
    state.analysis = analyzeIntent(first.text);

    renderIntent();
    renderRouter();
    renderBuilder();
    renderSim();
    renderPartners();
    renderRoadmap();
    bindEvents();

    /* 서비스워커 등록 (오프라인 셸 캐시) */
    if ('serviceWorker' in navigator) {
      try { navigator.serviceWorker.register('sw.js').catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트·확장용 공개 API */
  window.STAYRADAR = {
    analyzeIntent: analyzeIntent,
    rankPlatforms: rankPlatforms,
    buildContent: buildContent,
    scanBanned: scanBanned,
    effectiveRate: effectiveRate,
    calcScenario: calcScenario,
    getState: function () { return state; },
    ICONS: ICONS,
    activateTab: activateTab
  };
})();
