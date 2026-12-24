/* 시드머니 점프 (SeedMoney Jump) v1.1 — 데이터 (프로그램 10선·비교표·체크리스트·용어사전·아이콘 글리프)
 * v1.1 (2026-12-24 1회차): 2026-12-23~24 확정 통합공고·공개 사례 기반 신규 추천 5선 추가 (v1.0 기본 5선 보존)
 * 외부 자산 0건: 모든 아이콘은 인라인 SVG 글리프, 모든 수치는 가상 시뮬레이션입니다. */
(function () {
  'use strict';

  /* ============================================================
   * 1) 3D 글로시 인라인 SVG 아이콘 글리프 (48x48 뷰박스)
   *    각 글리프: 배경 플레이트(그라데이션) + 상단 광택 + 흰색 심볼
   * ============================================================ */
  var GLYPHS = {
    rocket: { g: 'sky', s: '<path d="M24 9c5 3 7 8 7 14l3 4-6 1-2 4h-4l-2-4-6-1 3-4c0-6 2-11 7-14z" fill="#fff"/><circle cx="24" cy="20" r="3.2" fill="#0ea5e9"/><path d="M19 30l-3 5 5-2zM29 30l3 5-5-2z" fill="#fff"/><path d="M24 37c1.6 2 1.4 4 0 5-1.4-1-1.6-3 0-5z" fill="#fde68a"/>' },
    target: { g: 'coral', s: '<circle cx="24" cy="24" r="14" fill="#fff"/><circle cx="24" cy="24" r="10" fill="#f43f5e"/><circle cx="24" cy="24" r="6" fill="#fff"/><circle cx="24" cy="24" r="2.6" fill="#f43f5e"/>' },
    chart: { g: 'em', s: '<rect x="11" y="26" width="6" height="12" rx="2" fill="#fff"/><rect x="21" y="19" width="6" height="19" rx="2" fill="#fff"/><rect x="31" y="11" width="6" height="27" rx="2" fill="#fff"/><path d="M11 17l8-5 6 3 10-8 2 3-11 9-6-3-7 4z" fill="#fde047"/>' },
    shield: { g: 'indigo', s: '<path d="M24 8l13 5v10c0 8-5 14-13 17-8-3-13-9-13-17V13z" fill="#fff"/><path d="M17 24l5 5 9-10" fill="none" stroke="#4f46e5" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' },
    calendar: { g: 'violet', s: '<rect x="10" y="14" width="28" height="24" rx="4" fill="#fff"/><rect x="10" y="14" width="28" height="7" rx="3" fill="#7c3aed"/><rect x="16" y="9" width="3.4" height="8" rx="1.6" fill="#fff"/><rect x="28.6" y="9" width="3.4" height="8" rx="1.6" fill="#fff"/><circle cx="18" cy="27" r="2" fill="#8b5cf6"/><circle cx="24" cy="27" r="2" fill="#8b5cf6"/><circle cx="30" cy="27" r="2" fill="#a78bfa"/><circle cx="18" cy="33" r="2" fill="#a78bfa"/><circle cx="24" cy="33" r="2" fill="#8b5cf6"/>' },
    wallet: { g: 'gold', s: '<rect x="9" y="14" width="30" height="22" rx="5" fill="#fff"/><rect x="9" y="14" width="30" height="8" rx="4" fill="#fbbf24"/><rect x="27" y="23" width="14" height="8" rx="3" fill="#f59e0b"/><circle cx="33" cy="27" r="1.8" fill="#fff"/>' },
    folder: { g: 'gold', s: '<path d="M9 15a3 3 0 013-3h8l3 4h13a3 3 0 013 3v15a3 3 0 01-3 3H12a3 3 0 01-3-3z" fill="#fff"/><path d="M9 20h30v3H9z" fill="#fde68a"/>' },
    print: { g: 'slate', s: '<rect x="10" y="20" width="28" height="13" rx="3" fill="#fff"/><rect x="15" y="10" width="18" height="10" rx="2" fill="#e2e8f0"/><rect x="15" y="28" width="18" height="11" rx="2" fill="#fff"/><circle cx="33" cy="24" r="1.8" fill="#22c55e"/><path d="M18 32h12M18 35.5h8" stroke="#64748b" stroke-width="2" stroke-linecap="round"/>' },
    share: { g: 'sky', s: '<circle cx="14" cy="24" r="5" fill="#fff"/><circle cx="33" cy="13" r="5" fill="#fff"/><circle cx="33" cy="35" r="5" fill="#fff"/><path d="M18 21.5l11-6M18 26.5l11 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' },
    coins: { g: 'gold', s: '<ellipse cx="21" cy="32" rx="12" ry="5" fill="#b45309"/><ellipse cx="21" cy="29.5" rx="12" ry="5" fill="#fde047"/><ellipse cx="21" cy="25" rx="12" ry="5" fill="#b45309"/><ellipse cx="21" cy="22.5" rx="12" ry="5" fill="#facc15"/><ellipse cx="31" cy="16" rx="8" ry="3.4" fill="#b45309"/><ellipse cx="31" cy="14" rx="8" ry="3.4" fill="#fde047"/>' },
    lock: { g: 'coral', s: '<rect x="12" y="21" width="24" height="18" rx="4" fill="#fff"/><path d="M17 21v-4a7 7 0 0114 0v4" fill="none" stroke="#fff" stroke-width="3.4"/><circle cx="24" cy="29" r="3" fill="#e11d48"/><rect x="22.5" y="30" width="3" height="6" rx="1.5" fill="#e11d48"/>' },
    unlock: { g: 'em', s: '<rect x="12" y="21" width="24" height="18" rx="4" fill="#fff"/><path d="M17 21v-4a7 7 0 0113.4-2.8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="29" r="3" fill="#059669"/><rect x="22.5" y="30" width="3" height="6" rx="1.5" fill="#059669"/>' },
    check: { g: 'em', s: '<circle cx="24" cy="24" r="14" fill="#fff"/><path d="M16.5 24.5l5.2 5.2 9.8-11" fill="none" stroke="#059669" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' },
    warn: { g: 'coral', s: '<path d="M24 9l15 27H9z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><rect x="22" y="19" width="4" height="11" rx="2" fill="#e11d48"/><circle cx="24" cy="34.5" r="2.4" fill="#e11d48"/>' },
    spark: { g: 'violet', s: '<path d="M24 8l3.6 11.4L39 23l-11.4 3.6L24 38l-3.6-11.4L9 23l11.4-3.6z" fill="#fff"/><circle cx="24" cy="23" r="3" fill="#a78bfa"/>' },
    home: { g: 'em', s: '<path d="M24 9l15 13h-4v16H28V27h-8v11H13V22h-4z" fill="#fff"/><rect x="21" y="28" width="6" height="10" rx="1.5" fill="#34d399"/>' },
    grid: { g: 'sky', s: '<rect x="10" y="10" width="12" height="12" rx="3.5" fill="#fff"/><rect x="26" y="10" width="12" height="12" rx="3.5" fill="#fff" opacity=".85"/><rect x="10" y="26" width="12" height="12" rx="3.5" fill="#fff" opacity=".85"/><rect x="26" y="26" width="12" height="12" rx="3.5" fill="#fff"/>' },
    compass: { g: 'teal', s: '<circle cx="24" cy="24" r="15" fill="#fff"/><path d="M31 17l-4.5 10-10 4.5 4.5-10z" fill="#0d9488"/><circle cx="24" cy="24" r="2.4" fill="#fff"/>' },
    trophy: { g: 'gold', s: '<path d="M16 10h16v10a8 8 0 01-16 0z" fill="#fff"/><path d="M16 13h-5a5 5 0 005 5M32 13h5a5 5 0 01-5 5" fill="none" stroke="#fff" stroke-width="3"/><rect x="22" y="27" width="4" height="6" fill="#fff"/><rect x="16" y="33" width="16" height="5" rx="2" fill="#fff"/>' },
    bank: { g: 'indigo', s: '<path d="M24 9l15 8H9z" fill="#fff"/><rect x="12" y="19" width="4" height="14" fill="#fff"/><rect x="20" y="19" width="4" height="14" fill="#fff"/><rect x="28" y="19" width="4" height="14" fill="#fff"/><rect x="36" y="19" width="4" height="14" fill="#fff"/><rect x="9" y="34" width="30" height="4" rx="2" fill="#fff"/>' },
    clock: { g: 'sky', s: '<circle cx="24" cy="24" r="15" fill="#fff"/><circle cx="24" cy="24" r="12" fill="#e0f2fe"/><path d="M24 15v9l6 4" fill="none" stroke="#0284c7" stroke-width="3.4" stroke-linecap="round"/>' },
    refresh: { g: 'em', s: '<path d="M35 20a12 12 0 00-20-4M13 28a12 12 0 0020 4" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M36 11v9h-9M12 37v-9h9" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' },
    download: { g: 'sky', s: '<path d="M24 10v18M16 21l8 8 8-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 32v4a4 4 0 004 4h18a4 4 0 004-4v-4" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' },
    upload: { g: 'violet', s: '<path d="M24 30V12M16 19l8-8 8 8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 32v4a4 4 0 004 4h18a4 4 0 004-4v-4" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' },
    copy: { g: 'slate', s: '<rect x="10" y="10" width="20" height="24" rx="4" fill="#fff" opacity=".8"/><rect x="17" y="16" width="21" height="24" rx="4" fill="#fff"/><path d="M22 24h11M22 29h11M22 34h7" stroke="#64748b" stroke-width="2.4" stroke-linecap="round"/>' },
    trash: { g: 'coral', s: '<path d="M13 16h22l-2 22a3 3 0 01-3 3H18a3 3 0 01-3-3z" fill="#fff"/><rect x="11" y="11" width="26" height="5" rx="2.5" fill="#fff"/><rect x="19" y="8" width="10" height="4" rx="2" fill="#fff"/><path d="M20 22v12M28 22v12" stroke="#e11d48" stroke-width="2.4" stroke-linecap="round"/>' },
    save: { g: 'em', s: '<path d="M11 13a3 3 0 013-3h16l7 7v18a3 3 0 01-3 3H14a3 3 0 01-3-3z" fill="#fff"/><rect x="16" y="10" width="12" height="10" rx="1.5" fill="#10b981"/><rect x="16" y="26" width="16" height="12" rx="2" fill="#d1fae5"/><rect x="24" y="11" width="2.6" height="8" rx="1" fill="#fff"/>' },
    star: { g: 'gold', s: '<path d="M24 9l4.5 9.6 10.5 1.4-7.7 7.3 1.9 10.4L24 32.7l-9.2 5 1.9-10.4L9 20l10.5-1.4z" fill="#fff"/>' },
    bulb: { g: 'gold', s: '<path d="M24 9a11 11 0 00-6 20c1 1 1.6 2 1.6 3.4h8.8c0-1.4.6-2.4 1.6-3.4a11 11 0 00-6-20z" fill="#fff"/><rect x="19.5" y="34" width="9" height="3.4" rx="1.7" fill="#fff"/><rect x="21" y="39" width="6" height="2.6" rx="1.3" fill="#fff"/><path d="M24 15v9" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/>' },
    tool: { g: 'slate', s: '<path d="M31 10a8 8 0 00-9.6 10.3L11 30.7a3.2 3.2 0 104.6 4.6l10.4-10.4A8 8 0 0036 15.3l-5.2 5.2-4-1-1-4z" fill="#fff"/>' },
    handshake: { g: 'teal', s: '<path d="M9 22l7-7 6 2 4 4-8 8-6-2zM39 22l-7-7-6 2-4 4 8 8 6-2z" fill="#fff"/><rect x="18" y="25" width="12" height="5" rx="2.5" fill="#fff"/><path d="M21 33l3 3 3-3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' },
    store: { g: 'coral', s: '<path d="M10 19l3-8h22l3 8z" fill="#fff"/><path d="M10 19h28v3a5 5 0 01-10 0 5 5 0 01-8 0 5 5 0 01-10 0z" fill="#fda4af"/><rect x="13" y="24" width="22" height="15" rx="2" fill="#fff"/><rect x="21" y="28" width="6" height="11" rx="1.5" fill="#fb7185"/>' },
    brain: { g: 'violet', s: '<rect x="14" y="14" width="20" height="20" rx="4" fill="#fff"/><rect x="20" y="9" width="8" height="5" rx="1.5" fill="#fff"/><rect x="20" y="34" width="8" height="5" rx="1.5" fill="#fff"/><rect x="9" y="20" width="5" height="8" rx="1.5" fill="#fff"/><rect x="34" y="20" width="5" height="8" rx="1.5" fill="#fff"/><rect x="20" y="20" width="8" height="8" rx="2" fill="#8b5cf6"/><circle cx="24" cy="24" r="2" fill="#fde047"/>' },
    scale: { g: 'indigo', s: '<rect x="22.6" y="10" width="2.8" height="28" fill="#fff"/><rect x="12" y="37" width="24" height="3.4" rx="1.7" fill="#fff"/><path d="M10 17h28" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M11 18l-5 9h10zM37 18l-5 9h10z" fill="#fff"/><path d="M16 15l5-6M32 15l-5-6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' },
    list: { g: 'sky', s: '<circle cx="14" cy="15" r="3" fill="#fff"/><circle cx="14" cy="24" r="3" fill="#fff"/><circle cx="14" cy="33" r="3" fill="#fff"/><rect x="20" y="13" width="18" height="4" rx="2" fill="#fff"/><rect x="20" y="22" width="18" height="4" rx="2" fill="#fff"/><rect x="20" y="31" width="12" height="4" rx="2" fill="#fff"/>' },
    medal: { g: 'gold', s: '<path d="M17 9l7 12-6 3-6-12zM31 9l-7 12 6 3 6-12z" fill="#fff" opacity=".9"/><circle cx="24" cy="29" r="10" fill="#fff"/><circle cx="24" cy="29" r="7" fill="#fde047"/><path d="M24 24.5l1.5 3.2 3.5.5-2.6 2.4.6 3.5-3-1.7-3 1.7.6-3.5-2.6-2.4 3.5-.5z" fill="#b45309"/>' },
    fire: { g: 'coral', s: '<path d="M24 8c1 7 9 9 9 18a9 9 0 01-18 0c0-4 2-6 4-8 0 3 2 4 3 4 0-5 1-10 2-14z" fill="#fff"/><path d="M24 25c2 2 4 3 4 6a4 4 0 01-8 0c0-2 2-4 4-6z" fill="#f43f5e"/>' },
    key: { g: 'gold', s: '<circle cx="16" cy="17" r="7" fill="none" stroke="#fff" stroke-width="4"/><path d="M21 22l14 14M28 29l4-4M31 32l4-4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' },
    eye: { g: 'teal', s: '<path d="M8 24c5-8 10-11 16-11s11 3 16 11c-5 8-10 11-16 11S13 32 8 24z" fill="#fff"/><circle cx="24" cy="24" r="6.5" fill="#0d9488"/><circle cx="24" cy="24" r="2.6" fill="#fff"/>' },
    trend: { g: 'em', s: '<path d="M10 32l9-9 6 5 12-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 15h9v9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' },
    gift: { g: 'pink', s: '<rect x="10" y="20" width="28" height="6" rx="2" fill="#fff"/><rect x="13" y="26" width="22" height="14" rx="2" fill="#fff"/><rect x="22" y="14" width="4" height="26" fill="#f472b6"/><path d="M24 18c-6 0-8-3-6-6 3-3 6 1 6 6zM24 18c6 0 8-3 6-6-3-3-6 1-6 6z" fill="#fff"/>' },
    doc: { g: 'indigo', s: '<path d="M13 9h15l8 8v22a2.5 2.5 0 01-2.5 2.5h-20A2.5 2.5 0 0111 39V11.5A2.5 2.5 0 0113.5 9z" fill="#fff"/><path d="M28 9v9h8" fill="#c7d2fe"/><path d="M17 22h14M17 27h14M17 32h9" stroke="#6366f1" stroke-width="2.4" stroke-linecap="round"/>' },
    link: { g: 'sky', s: '<path d="M20 28l8-8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M17 31l-2 2a6 6 0 01-8.5-8.5l5-5A6 6 0 0120 20M31 17l2-2a6 6 0 018.5 8.5l-5 5A6 6 0 0128 28" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>' },
    pie: { g: 'teal', s: '<circle cx="24" cy="24" r="15" fill="#fff"/><path d="M24 24V9a15 15 0 0113 7.5z" fill="#14b8a6"/><path d="M24 24l13 7.5A15 15 0 0124 39z" fill="#5eead4"/>' },
    flag: { g: 'coral', s: '<rect x="12" y="9" width="3.6" height="31" rx="1.8" fill="#fff"/><path d="M16 11h20l-5 7 5 7H16z" fill="#fff"/><path d="M16 11h20l-5 7H16z" fill="#fecdd3"/>' }
  };

  /* 글리프 이름 -> 사용 가능 목록 (검증용) */
  var GLYPH_NAMES = Object.keys(GLYPHS);

  /* ============================================================
   * 2) 추천 시드머니 점프 프로그램 5선
   * ============================================================ */
  var PROGRAMS = [
    {
      id: 'p1', rank: 1, icon: 'folder', g: 'em', accent: '#10b981',
      name: '지식·실무 템플릿 & 웹앱 패키지',
      sub: '원가 0원 고마진형',
      tag: '1,000 → 2,000 최단 안전 경로',
      summary: '이미 가진 실무 지식(중개·상담·세무·계약·카페 운영 등)을 템플릿·체크리스트·실무 웹앱(PWA) 패키지로 만들어 반복 판매합니다. 재고가 없고, 한 번 만들면 다음 판매의 원가가 거의 0원에 가깝습니다.',
      margin: '80~95%', capital: '100~300만 원', firstRevenue: '2~4주', difficulty: '보통', inventory: '없음 (디지털)', risk: '낮음',
      source: ['wix.com (2026-12) — 디지털 상품 판매 구조·원가 구조', 'dappasol.com (2026-08) — 디지털 자산·템플릿 번들 마진 80~95%'],
      how: [
        '내가 이미 매주 반복해서 설명하는 실무 지식 1가지를 고릅니다 (예: 임대차 특약 점검표, 상담 스크립트, 사업계획서 템플릿).',
        '그 지식을 30분 안에 끝내는 템플릿 1종 + 같이 쓰는 실무 웹앱 1종으로 묶어 "패키지"를 만듭니다.',
        '가격은 3만~15만 원대의 단일 패키지로 정하고, 무료 미리보기 1장으로 가치를 먼저 보여 줍니다.',
        '첫 1/3 예산은 제작 도구·결제 연동·전달 페이지에만 쓰고, 판매 1건이 확인되면 두 번째 템플릿으로 확장합니다.'
      ],
      first30: [
        { week: '1주차', label: '주제 확정 · 미리보기', tasks: ['반복 설명하는 지식 1가지 확정', '경쟁 사례 5개 가격·구성 조사', '무료 미리보기 1장 + 판매 페이지 초안'] },
        { week: '2주차', label: '패키지 제작', tasks: ['템플릿 1종 완성 (실제 사용 흐름 그대로)', '같이 쓰는 실무 웹앱 1종 제작', '이용 안내·환불 규정·이용약관 작성'] },
        { week: '3주차', label: '첫 판매', tasks: ['결제·전달 경로 연결 (자동 발송)', '지인·고객 10명에게 무료 체험 3명 모집', '체험 후기 받아 판매 페이지 보완'] },
        { week: '4주차', label: '검증 · Go 판정', tasks: ['유료 판매 1건 이상 확인', '환불·문의 응대 기록', 'Go/Stop 게이트 체크 → 통과 시 둘째 1/3 증액'] }
      ],
      guard: ['남의 템플릿·이미지·글을 그대로 쓰지 않기 (라이선스 확인)', '정부·공공 양식은 출처 표시 + 원문 링크 유지', '"누구나 월 1,000만 원" 같은 확정 수익 문구 금지', '환불 규정·이용약관을 판매 전에 먼저 게시'],
      allocation: [['제작 도구·디자인 자산', 30], ['결제·전달 페이지', 25], ['미리보기·홍보 콘텐츠', 25], ['예비비 (환불 대응)', 20]],
      preset: { gross: 88, ad: 5, fee: 5, tax: 10, cycleValue: 14, cycleUnit: 'day', reinvest: 100, lossGuard: 30 },
      fitNote: '디지털 제작 능력과 실무 지식이 있으면 1순위. 자격증·상담 경험이 그대로 상품이 됩니다.'
    },
    {
      id: 'p2', rank: 2, icon: 'brain', g: 'violet', accent: '#8b5cf6',
      name: '소기업 AI 자동화·운영 대행 패키지',
      sub: '상품화 디지털 서비스',
      tag: '월 고정 구독 5곳 확보 모델',
      summary: '소규모 사업장의 반복 업무(예약 응대, 견적서, 알림 발송, 문의 정리, 사진·글 정리)를 AI 도구와 함께 자동화해 "월 고정 구독"으로 운영 대행합니다. 한 번 구축하고 매달 관리·개선비를 받는 구조입니다.',
      margin: '70% 이상', capital: '70~280만 원 ($500~$2,000)', firstRevenue: '2~4주', difficulty: '중상', inventory: '없음 (서비스)', risk: '낮음~중간',
      source: ['dappasol.com (2026-08) — 상품화 디지털 서비스: 초기비용 $500~$2,000, 마진 70%+, 첫 매출 2~4주'],
      how: [
        '동네 소기업·매장의 반복 업무 중 하나를 고릅니다 (예: 예약·문의 응대 자동화, 견적서 자동 작성).',
        '구축비 + 월 관리비(구독)로 가격을 나눕니다. 예: 구축 50만 원 + 월 15만 원.',
        '첫 1/3 예산으로 시범 도입 1곳을 무료 또는 반값으로 운영해 실제 개선 수치(절약 시간, 응대 건수)를 기록합니다.',
        '그 기록을 사례로 월 구독 5곳을 확보합니다. 5곳 × 월 20만 원 = 월 100만 원 고정 현금흐름.'
      ],
      first30: [
        { week: '1주차', label: '업무 선정 · 도구 점검', tasks: ['반복 업무 1개 선정', 'AI 도구·요금제 견적 비교', '가격표 (구축비 + 월 구독) 확정'] },
        { week: '2주차', label: '시범 구축', tasks: ['시범 고객 1곳과 범위 계약서 작성', '자동화 흐름 구축·테스트', '개선 전/후 시간 측정'] },
        { week: '3주차', label: '사례화', tasks: ['개선 수치 1장 사례 카드 제작', '월 구독 전환 제안서 전달', '2호 고객 영업 5곳 접촉'] },
        { week: '4주차', label: '구독 계약 · Go 판정', tasks: ['월 구독 계약 1곳 이상 확정', '유지보수·장애 대응 규칙 문서화', 'Go/Stop 게이트 체크'] }
      ],
      guard: ['고객 데이터는 동의 범위 안에서만 사용, 계약 종료 시 삭제', '자동화가 잘못 응대한 경우의 책임 한도를 계약서에 명시', '특정 AI 서비스 하나에만 종속되지 않게 대체 흐름 준비', '월 구독은 "관리 범위"를 문서로 정확히 적기'],
      allocation: [['AI 도구·구독 요금 (3개월분)', 35], ['시범 고객 구축 비용', 25], ['사례 카드·제안서 제작', 20], ['예비비', 20]],
      preset: { gross: 78, ad: 5, fee: 3, tax: 10, cycleValue: 1, cycleUnit: 'month', reinvest: 85, lossGuard: 30 },
      fitNote: '영업 네트워크와 AI 활용도가 높으면 1순위. 오프라인 매장·고객이 있으면 시범 고객이 바로 나옵니다.'
    },
    {
      id: 'p3', rank: 3, icon: 'bank', g: 'indigo', accent: '#6366f1',
      name: '정부 지원금 자부담 매칭 트랙',
      sub: '1,000만 → 5,000만 레버리지',
      tag: '자부담 10%로 사업비 10배 확보',
      summary: '예비창업패키지·초기창업패키지·신사업창업사관학교는 내 자부담 위에 정부 지원금을 얹어 사업비를 키우는 "합법적 레버리지"입니다. 단, 성장단계별 각 1회·총 3회 원칙(예비→초기→도약)이 있어 순서를 지키는 것이 핵심입니다.',
      margin: '자부담 대비 사업비 5~10배', capital: '자부담 800만 원 수준 (예비패키지 기준)', firstRevenue: '선정 후 2~4개월', difficulty: '상 (서류·평가)', inventory: '사업 성격에 따름', risk: '중간 (요건·정산)',
      source: ['k-startup.go.kr 공고 제2025-648호 (2026 통합공고 기준)', 'minhopark1271.github.io (2026-05) — 2026 지원금 통합 정리', '창업지원 통합관리지침 (2025-12-23) — 단계별 각 1회 원칙'],
      how: [
        '12월: 사업계획서 초안과 자격 요건(예비창업자 여부, 업력, 대표자)을 먼저 점검합니다.',
        '1월: 통합공고에서 내 조건에 맞는 세부 공고와 자부담 비율을 확인합니다.',
        '2~3월: 접수 전에 멘토·첨삭을 받고, 자부담 현금과 증빙 계획을 준비합니다.',
        '선정 후: 협약 → 사업비 집행 → 정산을 위해 모든 지출 증빙을 같은 방식으로 모읍니다.'
      ],
      first30: [
        { week: '1주차', label: '자격 점검', tasks: ['예비/초기/도약 단계 내 위치 확인', '지난 지원 이력(단계별 1회) 점검', '자부담 현금 규모 확정'] },
        { week: '2주차', label: '사업계획 초안', tasks: ['문제·해결·시장·매출 계획 1장 초안', '지원사업 목적과 내 사업 연결점 정리', '필요 증빙 서류 목록 작성'] },
        { week: '3주차', label: '평가 대비', tasks: ['발표 자료 5장 구성', '예상 질문 10개·답변 준비', '멘토·선배 1명에게 첨삭 요청'] },
        { week: '4주차', label: '접수 준비 완료', tasks: ['12월 초안 완성 · 1월 공고 대조', '자부담 계좌·증빙 폴더 준비', '일정표에 접수·평가 마감 등록'] }
      ],
      guard: ['지원금은 목적 외 사용 불가 — 사업비 사용 용도·증빙 규정 확인', '허위·과장 서류는 선정 취소·환수 사유', '자부담은 "현금"이 원칙인 경우가 많음 (현물·차입 인정 여부 확인)', '협약 일정과 정산 마감을 놓치지 않기'],
      allocation: [['자부담 현금 (요건에 따라 10~30%)', 60], ['사업계획서·자료 제작', 15], ['시제품·서비스 준비', 20], ['예비비', 5]],
      preset: { gross: 100, ad: 0, fee: 0, tax: 0, cycleValue: 180, cycleUnit: 'day', reinvest: 100, lossGuard: 30 },
      presetNote: '자부담 800만 → 사업비 8,000만(10배 매칭) 구조를 회전 모델로 환산한 참고값입니다. 실제 지원금은 평가·협약에 따라 달라집니다.',
      fitNote: '자격증·경력·시간이 많고 서류 대응이 가능하면 강력. 예비창업자/초기창업자 요건을 먼저 확인하세요.'
    },
    {
      id: 'p4', rank: 4, icon: 'handshake', g: 'teal', accent: '#14b8a6',
      name: '서비스 아비트라지 (고정가 수주·분업형)',
      sub: 'Service Arbitrage',
      tag: '재고 0 · 고정가 수주 → 전문가 납품',
      summary: '고객에게는 고정 범위·고정 가격 패키지를 팔고, 실제 작업은 검증된 전문가·도구에 나눠 맡겨 차액을 남깁니다. 재고 리스크는 0이지만 품질·계약·납기 리스크를 계약서로 관리해야 합니다.',
      margin: '50~85%', capital: '70~280만 원 ($500~$2,000)', firstRevenue: '4~8주', difficulty: '중상', inventory: '없음 (서비스)', risk: '중간 (품질·계약)',
      source: ['startupbros.com (2026-01) — 서비스 아비트라지: 초기비용 $500~$2,000, 마진 50~85%, 재고 0, 첫 수익 4~8주'],
      how: [
        '한 가지 서비스를 "고정 범위·고정 가격" 패키지로 정의합니다 (예: 매장 사진 20장 + 소개 문구 + 지도 등록 세팅 49만 원).',
        '검증된 전문가 풀 2~3명을 테스트 작업으로 검증하고, 단가·마감·수정 횟수를 미리 약정합니다.',
        '고객 계약서에는 납기·수정 횟수·환불 기준을 명시하고, 전문가에게는 작업 범위를 서면으로 전달합니다.',
        '첫 1/3 예산은 샘플 제작과 영업·계약서 준비에 쓰고, 첫 납품 후 Go/Stop 게이트로 확대 여부를 결정합니다.'
      ],
      first30: [
        { week: '1주차', label: '패키지 정의', tasks: ['서비스 1개 · 범위 · 가격 확정', '전문가 후보 5명 조사·단가 파악', '마진 계산 (가격 - 전문가비 - 수수료)'] },
        { week: '2주차', label: '전문가 검증', tasks: ['테스트 작업 2건 의뢰', '품질·납기·소통 평가표 작성', '표준 작업 지시서·계약서 초안'] },
        { week: '3주차', label: '샘플·영업', tasks: ['샘플 납품물 1세트 제작', '잠재 고객 20곳 접촉', '가격·범위 안내서 제작'] },
        { week: '4주차', label: '첫 수주 · Go 판정', tasks: ['첫 유료 계약 1건', '납품·검수·후기', '재작업 비율 확인 → Go/Stop'] }
      ],
      guard: ['고객 계약서에 범위·수정 횟수·납기·환불 기준 명시', '전문가와의 하도급 조건(단가·납기·비밀유지)을 서면으로', '재작업 비율이 20%를 넘으면 즉시 가격·범위 재조정', '전문가가 직접 고객에게 연락하지 않게 채널 정리'],
      allocation: [['샘플 제작·테스트 의뢰', 35], ['계약서·안내서 제작', 15], ['영업·홍보', 30], ['예비비 (재작업 대응)', 20]],
      preset: { gross: 70, ad: 5, fee: 5, tax: 10, cycleValue: 45, cycleUnit: 'day', reinvest: 100, lossGuard: 30 },
      fitNote: '영업 네트워크가 넓고 위임·관리가 가능하면 적합. 품질 관리가 어렵다면 2순위 이하로.'
    },
    {
      id: 'p5', rank: 5, icon: 'store', g: 'coral', accent: '#fb7185',
      name: '로컬 정기구독 + 단일 상품 회전형',
      sub: '현금흐름 + 재고 회전',
      tag: '첫 1/3 투입 → 1건 매출 검증 → 재투자',
      summary: '동네 반경의 정기 관리(방문·정기 배송·정기 점검) 30~50가구를 확보해 매달 반복 현금흐름을 만들고, 단일 상품은 "처음 1/3만 써서 첫 매출을 확인한 뒤 재투자"하는 회전형으로 운영합니다. 재고 악성화와 광고비 낭비가 최대 리스크입니다.',
      margin: '25~50% (상품) · 정기구독 40%+', capital: '100~300만 원', firstRevenue: '첫 달 체험 → 2~4주 내 정기 전환', difficulty: '중간', inventory: '있음 (회전 관리 필수)', risk: '중간',
      source: ['dappasol.com (2026-08) — 단일 상품 스토어: 마진 25~50%, 첫 1/3만 투입, $2~3K 비상금 보존', 'salimaster.tistory.com (2026-01) — 지역 정기관리 30~50가구, 첫 달 체험 → 정기 전환'],
      how: [
        '단일 상품 1종 또는 정기 관리 1종을 정합니다. 후보는 3개 이하로 좁힙니다.',
        '첫 1/3 예산의 절반만으로 최소 수량·최소 도구를 준비하고, 첫 달 체험 고객을 모읍니다.',
        '1건 이상 매출과 재구매 의사를 확인한 뒤에만 재고·도구를 증액합니다.',
        '정기 고객 명단과 방문/배송 일지를 만들어 30~50가구 정기 전환을 목표로 합니다.'
      ],
      first30: [
        { week: '1주차', label: '상품·반경 정하기', tasks: ['반경 1km 내 경쟁·가격 조사', '단일 상품·정기관리 1종 확정', '원가·판매가·마진 계산'] },
        { week: '2주차', label: '최소 재고·체험 모집', tasks: ['최소 수량만 매입 (첫 1/3의 절반 이하)', '이웃·단골 10명에게 첫 달 체험 제안', '가격표·소개 카드 제작'] },
        { week: '3주차', label: '첫 판매·체험 운영', tasks: ['첫 매출 1건 이상 확인', '체험 고객 반응·불편 기록', '재고 회전 일수 계산'] },
        { week: '4주차', label: '정기 전환 · Go 판정', tasks: ['체험 고객 정기 전환 제안', '정기 명단·일지 작성', '환불·불량 처리 기준 문서화 후 Go/Stop'] }
      ],
      guard: ['재고는 "잘 팔리는 것"만 재주문 — 악성 재고 30% 넘으면 즉시 중단', '광고는 소액 테스트 후 실제 판매가 확인된 채널만 증액', '환불·교환 규정을 판매 전에 게시', '첫 매출 확인 전 재투자 금지 (첫 1/3 원칙)'],
      allocation: [['최소 재고·도구', 45], ['체험·홍보', 20], ['포장·전달', 15], ['예비비', 20]],
      preset: { gross: 50, ad: 6, fee: 4, tax: 10, cycleValue: 1, cycleUnit: 'month', reinvest: 70, lossGuard: 30 },
      fitNote: '오프라인 공간·단골 고객이 있으면 강점. 재고 리스크를 감당할 수 있어야 합니다.'
    }
  ];

  /* ============================================================
   * 2-2) 2026-12-24 1회차 신규 추천 5선 (v1.1)
   *   - 2026-12-23~24 확정 통합공고·실제 공개 사례 기준
   *   - v1.0 기본 5선(PROGRAMS)은 삭제·덮어쓰기 없이 그대로 보존
   * ============================================================ */
  var ROUND11 = {
    id: 'r1', v: 'v1.1', date: '2026-12-24', label: '2026-12-24 · 1회차 신규 5선',
    note: 'v1.0 기본 5선과 겹치지 않는 2026-12-23~24 확정 통합공고와 실제 공개 원가·매출 사례로 구성했습니다. v1.0 기본 5선은 [기본 5선] 필터에 그대로 남아 있습니다.',
    stats: [
      ['2027 창업지원 통합공고', '4조 6,943억'], ['신규 모집', '3조 7,544억'], ['모두의 창업', '4,411억'],
      ['초기창업패키지', '최대 1억 · 자부담 10%↑'], ['aitrainer.work 첫해', '약 $39,000'], ['플립플라워', '연 10억 → 2026년 20억 예정']
    ]
  };

  var PROGRAMS_R1 = [
    {
      id: 'r1', cohort: 'r1', round: '2026-12-24 1회차', rank: 1, icon: 'bank', g: 'indigo', accent: '#6366f1',
      short: '통합공고 매칭',
      name: '2027 창업지원사업 통합공고 매칭',
      sub: '모두의 창업 · 초기창업패키지',
      tag: '1,000만 자부담 → 비융자 사업화 자금 매칭',
      summary: '2026-12-23~24 확정된 2027 창업지원사업 통합공고(역대 최대 4조 6,943억 원, 신규 모집 3조 7,544억 원)에서 내 조건에 맞는 트랙을 골라 1,000만 원 자부담을 비융자 사업화 자금과 매칭합니다. 모두의 창업은 연 2회·2만 명 규모로 1단계 200만 원에서 단계별 평균 3,000만 원까지, 초기창업패키지는 1월 공고 예정으로 최대 1억 원·현금 자부담 10% 이상 구조입니다.',
      keyFigures: [['통합공고', '4조 6,943억'], ['신규 모집', '3조 7,544억'], ['모두의 창업', '4,411억 · 연 2회 · 2만 명'], ['초기창업패키지', '최대 1억 · 자부담 10%↑']],
      cautionNote: '세금 체납 시 배제될 수 있고, 정해진 비목만 정산되어 현금 수익화로 직접 인출할 수 없습니다.',
      margin: '자부담 대비 최대 10배 매칭', capital: '자부담 현금 1,000만 원 수준', firstRevenue: '선정 후 2~4개월', difficulty: '상 (서류·평가)', inventory: '없음 (비융자 사업화 자금)', risk: '중간 (체납·비목 정산)',
      sources: [
        { label: '연합뉴스', href: 'https://www.yna.co.kr/view/AKR20261223063600030?section=industry%2Findustrial-enterprise' },
        { label: '정책브리핑', href: 'https://www.korea.kr/news/policyFocusView.do?newsId=148977261&pkgId=49500845' },
        { label: '삼성세무법인', href: 'https://www.smtax.co.kr/home/bbs/board.php?bo_table=notice&wr_id=53' }
      ],
      change: 'v1.0의 일반 지원금 트랙을 2026-12-23~24 확정 2027 통합공고 수치(4조 6,943억·모두의 창업 4,411억)로 구체화했습니다.',
      how: [
        '2026-12-23~24 통합공고에서 내 상태(예비·초기)에 맞는 트랙을 고릅니다 — 모두의 창업 4,411억, 초기창업패키지 최대 1억 원.',
        '모두의 창업은 연 2회·2만 명 규모, 1단계 200만 원에서 단계별 평균 3,000만 원까지 단계식으로 지원합니다.',
        '초기창업패키지는 1월 공고 예정 — 최대 1억 원, 현금 자부담 10% 이상(1,000만 원 자부담이면 사업비 1억 원 규모)으로 계획합니다.',
        '세금 체납 여부를 먼저 점검하고, 비목별로 쓸 수 있는 비융자 사업화 자금의 정산 증빙을 같은 방식으로 모읍니다.'
      ],
      first30: [
        { week: '1주차', label: '통합공고 해독', tasks: ['통합공고·정책브리핑 원문 확인', '모두의 창업·초기창업패키지 요건 대조', '세금 납세 증명·체납 여부 점검'] },
        { week: '2주차', label: '트랙 확정', tasks: ['예비/초기 단계와 지원 이력 점검', '1,000만 원 자부담 계획표 작성', '비목별 지출 계획 초안'] },
        { week: '3주차', label: '사업계획 초안', tasks: ['문제·해결·시장·매출 1장 초안', '비융자 자금 사용 비목 정리', '증빙 목록·계좌 준비'] },
        { week: '4주차', label: '1월 공고 대비', tasks: ['초기창업패키지 1월 공고 대조', '멘토 첨삭 1회 요청', '접수 일정 알림 등록'] }
      ],
      guard: [
        '세금 체납은 배제 사유 — 접수 전 완납·증빙 확인',
        '정해진 비목 외 사용 불가, 모든 지출 증빙 보관',
        '비융자 사업화 자금은 현금 수익화로 직접 인출할 수 없음',
        '수치는 보도·해설 기준이므로 접수 전 공식 공고 원문으로 재확인'
      ],
      allocation: [['자부담 현금', 60], ['사업계획서·증빙 준비', 15], ['시제품·서비스 준비', 20], ['예비비', 5]],
      preset: { gross: 100, ad: 0, fee: 0, tax: 0, cycleValue: 180, cycleUnit: 'day', reinvest: 100, lossGuard: 30 },
      presetNote: '자부담 1,000만 원 → 최대 1억 원 사업비(10배 매칭) 구조를 180일 회전 모델로 환산한 참고값입니다. 실제 지원 규모·비율은 평가·협약·공고문에 따라 달라집니다.',
      fitNote: '서류·평가 대응 시간이 있고 자격 요건(예비/초기·체납 여부)을 확인한 분에게 적합. 1월 초기창업패키지 공고 전에 준비를 끝내 두는 것이 핵심입니다.'
    },
    {
      id: 'r2', cohort: 'r1', round: '2026-12-24 1회차', rank: 2, icon: 'rocket', g: 'sky', accent: '#0ea5e9',
      short: '직매입·크로스보더',
      name: '수요 검증 후 직매입·크로스보더 유통',
      sub: 'AI 구매대행 확장형 · 모드픽 사례',
      tag: '재고 0원 검증 → 팔리는 품목만 소액 직매입',
      summary: '재고 0원 구매대행으로 실제 팔리는 품목만 데이터로 검증한 뒤, 직접 매입·라이브커머스·B2B 납품으로 넓힌 모드픽 사례입니다. 한국·일본 각 1인, AI로 월 4~5억 원 규모 물량을 처리하며 검증된 품목에만 소액 집중 매입해 회전합니다.',
      keyFigures: [['모드픽', '한·일 각 1인'], ['AI 처리 물량', '월 4~5억'], ['매입 방식', '검증 품목만 소액 직매입']],
      cautionNote: '통관·환율 변동, 반품 및 재고 체류 리스크가 있습니다.',
      margin: '물량 기준 월 4~5억 (품목별 상이)', capital: '검증 후 소액 집중 매입', firstRevenue: '검증 1~2회전 후', difficulty: '중상 (AI·데이터 운영)', inventory: '있음 (검증 품목만)', risk: '중간 (통관·환율·반품)',
      sources: [
        { label: '벤처스퀘어', href: 'https://www.venturesquare.net/1133727/' }
      ],
      change: 'v1.0의 상품 회전형과 달리, 재고 0원 구매대행으로 먼저 수요를 데이터로 검증한 뒤에만 직매입하는 2단계 구조입니다.',
      how: [
        '재고 없이 판매 데이터만 쌓는 구매대행으로 후보 품목을 테스트합니다 — 팔리는 품목만 남깁니다.',
        'AI로 문의·번역·상품 정리·재고 판단을 자동화해 1인도 많은 물량을 처리합니다(사례: 한·일 각 1인, 월 4~5억 원 물량).',
        '검증된 품목에만 첫 1/3의 일부로 소액 직매입해 라이브커머스·B2B 납품으로 회전합니다.',
        '통관·환율·반품 비율을 매주 기록하고, 재고 체류가 길어지면 해당 품목 매입을 즉시 멈춥니다.'
      ],
      first30: [
        { week: '1주차', label: '품목 후보', tasks: ['팔릴 만한 품목 3개 이하 선정', '판매가·원가·수수료·배송비 계산', '구매대행 채널 1곳 개설'] },
        { week: '2주차', label: '재고 0원 검증', tasks: ['소량 상품 등록·문의 대응', 'AI 번역·응대 흐름 구축', '조회·찜·문의 데이터 기록'] },
        { week: '3주차', label: '첫 판매 검증', tasks: ['실제 판매 1건 이상 확인', '반품·클레임 비율 기록', '검증 품목 1개로 좁히기'] },
        { week: '4주차', label: '소액 직매입 · Go 판정', tasks: ['검증 품목만 소액 매입', '회전 일수·마진 계산', '손실 30% 컷 확인 후 확대/중단'] }
      ],
      guard: [
        '통관 규정·관세·부가세를 품목별로 먼저 확인',
        '환율 변동분을 판매가에 반영하고 외화 결제 한도를 정하기',
        '반품·불량 처리 기준과 재고 체류 한도를 정해 둠',
        '라이브커머스·B2B 납품 계약서에 수량·납기·정산 조건 명시'
      ],
      allocation: [['검증용 샘플·소량 매입', 45], ['채널·광고 테스트', 20], ['포장·배송·반품 대응', 15], ['예비비 (환율·통관)', 20]],
      preset: { gross: 42, ad: 8, fee: 8, tax: 10, cycleValue: 21, cycleUnit: 'day', reinvest: 80, lossGuard: 30 },
      fitNote: 'AI 도구 활용도가 높고 데이터로 품목을 검증할 수 있으면 적합. 재고·환율 리스크를 감당할 수 있어야 합니다.'
    },
    {
      id: 'r3', cohort: 'r1', round: '2026-12-24 1회차', rank: 3, icon: 'doc', g: 'violet', accent: '#8b5cf6',
      short: '디지털 진단',
      name: '고정 범위 디지털 진단·컨설팅 상품화',
      sub: 'Audit → 본계약 퍼널',
      tag: '고정 가격 · 3일 PDF 진단 → 본 시공·대행 연결',
      summary: '범위가 무한히 커지는 맞춤 상담 대신 "고정 가격·3일 PDF 진단"을 입구 상품으로 팔고, 본 시공·대행으로 연결하는 퍼널입니다. 전환율 10%만 나와도 마케팅 비용을 상쇄하는 구조로, 부동산·경매·GEO·자격증 진단에 바로 접목할 수 있습니다.',
      keyFigures: [['입구 상품', '고정 가격 · 3일 PDF 진단'], ['퍼널 전환', '10%로 마케팅비 상쇄 구조'], ['원 사례', '$49 웹사이트 감사']],
      cautionNote: '초기 유입 채널(콘텐츠·영업)이 쌓이기 전까지 매출 0원 구간이 있습니다.',
      margin: '진단 1건 고정 마진 · 전환 시 본계약', capital: '0~50만 원 (템플릿·진단 도구)', firstRevenue: '1~3주 (첫 진단 판매)', difficulty: '낮음~중간', inventory: '없음 (PDF 진단)', risk: '중간 (초기 유입 0원 구간)',
      sources: [
        { label: 'DEV Community', href: 'https://dev.to/muzzamilahmedkhan/i-turned-my-49-website-audit-into-a-product-heres-the-full-funnel-80l' }
      ],
      change: 'v1.0의 서비스 아비트라지를 진단 입구 상품(고정 가격·3일 PDF)으로 좁혀 첫 매출 문턱을 낮춘 모델입니다.',
      how: [
        '내 전문 분야에서 3일 안에 끝내는 "고정 가격 PDF 진단" 1종을 정합니다(예: 임대차 위험 점검, 경매 수익성 진단, 상권·GEO 노출 진단, 자격증 취득 로드맵).',
        '가격은 $49 사례처럼 낮게 정해 진입 장벽을 없애고, 범위는 "진단 항목 N개·3일 납기·PDF 1부"로 못 박습니다.',
        '진단서 마지막 장에 본 시공·대행·컨설팅 패키지를 연결해 둡니다 — 전환 10%만 되어도 마케팅비를 상쇄합니다.',
        '콘텐츠·지인·지역 사업장에 진단 입구 상품을 알리고, 신청→납품→전환율을 기록합니다.'
      ],
      first30: [
        { week: '1주차', label: '진단 상품 설계', tasks: ['진단 항목 5~7개 확정', '3일 납기 PDF 템플릿 제작', '가격·범위·수정 1회 명시'] },
        { week: '2주차', label: '입구 상품 출시', tasks: ['소개 페이지·신청 양식 준비', '무료 미리보기 1장 공개', '첫 진단 1건 반값·무료 테스트'] },
        { week: '3주차', label: '퍼널 연결', tasks: ['진단서 마지막 장에 본계약 메뉴', '후속 제안서·견적 템플릿', '유입 채널 2곳 콘텐츠 발행'] },
        { week: '4주차', label: '전환율 측정 · Go 판정', tasks: ['진단 판매 건수·전환율 기록', '본계약 1건 이상 제안', '가격·범위 조정 후 확대/중단'] }
      ],
      guard: [
        '진단 범위·납기·수정 횟수를 결제 전에 문서로 고지',
        '"3일 PDF" 일정을 못 지키지 않게 진단 항목 수를 제한',
        '진단서에 법률·세무 확정 판단이 아닌 참고 의견임을 표시',
        '본계약 유도 문구는 과장 없이 실제 제공 범위만'
      ],
      allocation: [['PDF 템플릿·진단 도구', 30], ['소개 페이지·신청 양식', 20], ['콘텐츠·홍보', 30], ['예비비', 20]],
      preset: { gross: 88, ad: 8, fee: 5, tax: 10, cycleValue: 7, cycleUnit: 'day', reinvest: 90, lossGuard: 30 },
      fitNote: '자격증·실무 경험이 있어 진단 항목을 바로 정의할 수 있으면 1순위. 부동산·경매·GEO·자격증 분야 모두 적용 가능합니다.'
    },
    {
      id: 'r4', cohort: 'r1', round: '2026-12-24 1회차', rank: 4, icon: 'brain', g: 'gold', accent: '#f59e0b',
      short: '무료교육→인증',
      name: '니치 무료 교육 → 유료 인증·매칭 1인 플랫폼',
      sub: 'aitrainer.work 1인 사례',
      tag: '무료 아카데미로 신뢰 → 유료 인증·채용 매칭',
      summary: '무료 아카데미와 인재풀로 신뢰를 쌓은 뒤 유료 인증·채용 매칭으로 확장한 1인 사례입니다. aitrainer.work는 광고비 0원으로 첫해 약 $39,000, 최근 3개월 약 $21,000을 만들었습니다. 이미 운영 중인 무료 웹앱을 입구로 쓰는 구조와 잘 맞습니다.',
      keyFigures: [['첫해', '약 $39,000'], ['최근 3개월', '약 $21,000'], ['광고비', '0원']],
      cautionNote: '첫 3~6개월은 수익이 작고, 커뮤니티·데이터 축적이 필요합니다.',
      margin: '인증·매칭 수수료 (광고비 0원)', capital: '낮음 (무료 웹앱·아카데미)', firstRevenue: '3~6개월 후 (커뮤니티 축적)', difficulty: '상 (꾸준한 운영)', inventory: '없음', risk: '중간 (초기 수익 작음)',
      sources: [
        { label: 'Starter Story', href: 'https://www.starterstory.com/stories/aitrainer-work' }
      ],
      change: 'v1.0의 지식·템플릿 패키지를 한 단계 확장해 무료 웹앱을 입구로 쓰는 1인 플랫폼 모델입니다.',
      how: [
        '내 무료 웹앱이나 아카데미 하나를 "입구"로 정해, 특정 니치(예: 중개·경매·소상공인 AI)의 무료 교육 3~5강을 엽니다.',
        '수강생의 질문·과제·성과를 모아 인재풀과 데이터로 쌓습니다 — 광고비 없이 신뢰와 유입을 만듭니다.',
        '무료 수강생이 원하는 지점에서 유료 인증 시험·프로필 등재·채용·의뢰 매칭을 붙입니다.',
        '매월 수강·인증·매칭 전환을 기록하고, 전환이 나오는 과정 1개만 남겨 다음 니치로 넓힙니다.'
      ],
      first30: [
        { week: '1주차', label: '니치·입구 정하기', tasks: ['겨냥할 니치 1개 확정', '무료 교육 커리큘럼 3강 구성', '기존 무료 웹앱과 연결점 정리'] },
        { week: '2주차', label: '무료 아카데미 오픈', tasks: ['1강 공개·신청 양식', '수강생 10명 모집', '질문·과제 수집 채널 개설'] },
        { week: '3주차', label: '인재풀·데이터 축적', tasks: ['수강생 프로필·성과 기록', '자주 묻는 질문 정리', '유료 인증 요건 초안'] },
        { week: '4주차', label: '유료 인증·매칭 설계', tasks: ['인증 시험·발급 방식 확정', '채용·의뢰 매칭 메뉴 설계', '전환 지표 기록 후 Go/Stop'] }
      ],
      guard: [
        '첫 3~6개월은 수익이 작다는 점을 전제로 자금을 잡기',
        '교육생 개인정보는 동의 범위에서만 수집·이용',
        '민간 인증임을 명시해 국가공인 자격으로 오인되지 않게 하기',
        '매칭 수수료·환불 기준을 인증 전에 공개'
      ],
      allocation: [['무료 아카데미 제작·운영', 40], ['인증·매칭 시스템', 25], ['커뮤니티·콘텐츠', 25], ['예비비', 10]],
      preset: { gross: 90, ad: 0, fee: 5, tax: 10, cycleValue: 30, cycleUnit: 'month', reinvest: 80, lossGuard: 30 },
      fitNote: '이미 무료 웹앱·콘텐츠가 있고 꾸준히 커뮤니티를 운영할 시간이 있으면 적합. 단기 수익보다 6개월 축적을 견딜 수 있어야 합니다.'
    },
    {
      id: 'r5', cohort: 'r1', round: '2026-12-24 1회차', rank: 5, icon: 'gift', g: 'pink', accent: '#ec4899',
      short: 'B2B 정기구독',
      name: 'B2B 정기구독 + 의무고용 연계고용 모델',
      sub: '지역 기업 납품형 · 플립플라워 사례',
      tag: '50인 이상 기업 의무고용과 연계한 B2B 정기 서비스',
      summary: '50인 이상 기업의 의무고용(민간 3.1%·공공 3.8%)과 연계해 꽃 정기구독을 B2B로 넓힌 플립플라워 사례입니다. 연 매출 10억 원에서 2026년 20억 원 예정으로 성장했습니다. 지역 기업 거래처를 둔 분이 정기 서비스(사무실·복지·기념품·관리)를 B2B로 설계할 때 참고할 모델입니다.',
      keyFigures: [['플립플라워', '연 매출 10억 원'], ['2026년 전망', '20억 원 예정'], ['의무고용', '민간 3.1% · 공공 3.8%']],
      cautionNote: '반면교사 — 무인매장·셀프사진관은 기계 중고가가 75% 넘게 하락하고 폐업이 약 3.5배 늘어 고정비·감가 리스크를 먼저 따져야 합니다.',
      margin: 'B2B 정기 청구 (사례 연 매출 10억)', capital: '중간 (샘플·납품·영업)', firstRevenue: 'B2B 계약 후 정기 청구', difficulty: '중상 (B2B 영업)', inventory: '있음 (회전 관리)', risk: '중간 (납품·계약·고정비)',
      sources: [
        { label: 'KTV 국민방송', href: 'https://www.ktv.go.kr/program/home/PG2260035D/content/765271' },
        { label: '부업 시식코너 (무인매장 리스크)', href: 'https://bueopsisik.com/pan/unmanned-store/' }
      ],
      change: 'v1.0의 로컬 정기구독을 지역 기업 B2B·의무고용 연계로 넓히고, 무인매장 감가 리스크를 반면교사로 함께 담았습니다.',
      how: [
        '지역의 50인 이상 기업·공공기관과 그 거래처를 리스트업하고, 의무고용(민간 3.1%·공공 3.8%)과 연결되는 정기 수요(사무실·복지·기념품·시설관리)를 찾습니다.',
        '플립플라워처럼 월 정기구독 상품을 설계합니다 — 한 번 열어 둔 거래처가 매달 청구되는 구조가 핵심입니다.',
        '첫 1/3로 샘플·제안서를 만들어 거래처 10곳에 방문 제안하고, 시범 납품 1곳에서 실제 품질·납기를 검증합니다.',
        'B2B 계약서에 정기 단가·납기·결제 주기·중단 조건을 명시하고, 거래처 3곳 이상 반복 청구를 확인한 뒤 확장합니다.'
      ],
      first30: [
        { week: '1주차', label: '타깃 리스트', tasks: ['지역 50인 이상 기업·기관 리스트업', '기존 거래처의 정기 수요 1개 확인', '경쟁 상품·단가 조사'] },
        { week: '2주차', label: '정기 상품 설계', tasks: ['샘플·가격표·정기 옵션 구성', '의무고용 연계 포인트 정리', '제안서·계약서 초안'] },
        { week: '3주차', label: '방문 제안', tasks: ['거래처 10곳 제안·면담', '시범 납품 1곳 확보', '품질·납기 기준 문서화'] },
        { week: '4주차', label: '첫 정기 계약 · Go 판정', tasks: ['월 정기계약 1곳 이상', '납품·청구·수금 흐름 점검', '고정비·감가 없는지 확인 후 Go/Stop'] }
      ],
      guard: [
        '무인매장·셀프사진관처럼 고정비·기계 감가가 큰 모델은 먼저 손익분기부터 계산',
        'B2B 계약서에 정기 단가·납기·결제 주기·중단 조건 명시',
        '신선 상품은 재고 회전과 폐기 손실 한도를 정하기',
        '의무고용 연계는 공식 제도를 확인한 범위에서만 제안'
      ],
      allocation: [['샘플·시범 납품', 35], ['제안서·계약서 제작', 15], ['영업·방문 교통비', 25], ['예비비 (미수금·폐기)', 25]],
      preset: { gross: 55, ad: 4, fee: 5, tax: 10, cycleValue: 30, cycleUnit: 'day', reinvest: 75, lossGuard: 30 },
      fitNote: '지역 기업 거래처·영업 네트워크가 있으면 적합. 무인매장처럼 감가·고정비가 큰 모델보다 정기 청구 구조를 먼저 설계하세요.'
    }
  ];

  var ALL_PROGRAMS = PROGRAMS.concat(PROGRAMS_R1);

  /* ============================================================
   * 3) 일반 카테고리 비교표 · 합법성 주의
   * ============================================================ */
  var COMPARE_COLS = ['유형', '초기 자본', '순마진', '첫 수익', '재고 리스크', '난이도', '확장성', '법적 주의'];
  var COMPARE_ROWS = [
    ['지식·템플릿·웹앱 패키지', '100~300만 원', '80~95%', '2~4주', '없음', '보통', '높음 (같은 상품 반복 판매)', '저작권·상표권·표시광고'],
    ['소기업 AI 자동화 대행', '70~280만 원', '70%+', '2~4주', '없음', '중상', '높음 (월 구독 반복)', '계약·개인정보·책임 한도'],
    ['정부 지원금 매칭', '자부담 800만 원 수준', '자부담 대비 5~10배', '2~4개월', '사업에 따름', '상', '중간 (단계별 1회)', '요건·정산·환수·허위 서류'],
    ['서비스 아비트라지', '70~280만 원', '50~85%', '4~8주', '없음', '중상', '중간 (전문가 풀에 의존)', '하도급 계약·품질·납기'],
    ['로컬 정기구독 + 상품 회전', '100~300만 원', '25~50%', '2~4주', '있음 (회전 관리)', '중간', '중간 (지역 반경 한계)', '환불·청약철회·원산지 표시']
  ];

  var LEGAL = [
    { icon: 'doc', g: 'indigo', title: '저작권·상표권', body: '다른 사람의 템플릿·글·이미지·폰트를 허락 없이 쓰지 않습니다. 상품명은 상표 검색 후 정하고, 공공 양식은 출처를 표시합니다.' },
    { icon: 'scale', g: 'coral', title: '유사수신·확정수익 금지', body: '"원금 보장", "월 X% 확정"처럼 수익을 약속하고 돈을 모으는 것은 법으로 금지됩니다. 이 앱의 수치는 가상 시뮬레이션일 뿐 보장이 아닙니다.' },
    { icon: 'bank', g: 'em', title: '세금·사업자 등록', body: '매출이 생기면 사업자등록·부가가치세·종합소득세 신고 대상이 됩니다. 결제·현금영수증·세금계산서 발급 수단을 먼저 준비하세요.' },
    { icon: 'refresh', g: 'sky', title: '환불·청약철회 규정', body: '디지털 상품도 청약철회 예외 조건을 알리고 동의를 받아야 합니다. 환불 규정은 판매 전에 게시합니다.' },
    { icon: 'eye', g: 'violet', title: '표시광고법', body: '매출·후기·수익은 과장하거나 만들어 내지 않습니다. 실제 사용 후기와 실제 수치만 표시합니다.' },
    { icon: 'lock', g: 'teal', title: '개인정보 보호', body: '고객 연락처·계약 정보는 필요한 범위만, 동의 범위 안에서 다루고 계약 종료 시 삭제합니다.' }
  ];

  var SCAM_ITEMS = [
    '원금 보장 또는 "월 확정 수익 X%"를 약속한다',
    '사람을 모으면 수수료·직급이 올라가는 다단계 구조다',
    '리딩방·투자권유(주식·코인·해외선물)로 선입금을 요구한다',
    '출처가 없는 고수익 스크린샷만 반복해서 보여준다',
    '계약서 없이 "해외 본사 방침"이라며 입금을 먼저 요구한다',
    '세금계산서·현금영수증 없이 현금 송금만 고집한다',
    '"오늘 마감"이라며 당일 입금을 재촉한다',
    '수익 구조(원가·수수료·지급처)를 설명하지 못한다',
    '사업자·등록 정보를 검색해도 없거나 상호가 자주 바뀐다'
  ];

  /* ============================================================
   * 4) 정부 지원금 타임라인 (2026-12 ~ 2027-12)
   * ============================================================ */
  var GRANT_MONTHS = ['2026.12', '2027.01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  var GRANT_PHASES = [
    { id: 'prep', label: '12월 준비', icon: 'doc', g: 'violet', from: 0, to: 0, color: '#8b5cf6', desc: '사업계획서 초안 · 자격 요건 점검 · 자부담 현금 확인' },
    { id: 'notice', label: '1월 통합공고', icon: 'flag', g: 'sky', from: 1, to: 1, color: '#0ea5e9', desc: '통합공고 확인 · 세부 요강·자부담 비율 확정' },
    { id: 'apply', label: '2~3월 접수', icon: 'upload', g: 'em', from: 2, to: 3, color: '#10b981', desc: '온라인 접수 · 첨삭 · 발표평가 대비' },
    { id: 'contract', label: '4~5월 선정·협약', icon: 'handshake', g: 'gold', from: 4, to: 5, color: '#f59e0b', desc: '선정 발표 · 협약 체결 · 사업비 계좌 개설' },
    { id: 'run', label: '6~12월 집행·정산', icon: 'trend', g: 'coral', from: 6, to: 12, color: '#fb7185', desc: '사업비 집행 · 증빙 · 단계별 보고·정산' }
  ];

  var GRANTS = [
    {
      id: 'g1', icon: 'rocket', g: 'em', accent: '#10b981', name: '예비창업패키지',
      audience: '예비창업자 (창업 경험 없음)', max: '최대 0.8억 원', avg: '평균 0.5억 원',
      selfPay: '자부담 현금 10% ≈ 800만 원 수준', note: '자부담 800만 원으로 사업비 8,000만 원 규모의 매칭을 노릴 수 있는 가장 현실적인 출발점.',
      points: ['예비창업자 전용 · 1인 또는 팀', '사업화 자금 + 창업 교육·멘토링', '자부담 비율·현금 인정 기준은 공고문 확인']
    },
    {
      id: 'g2', icon: 'trend', g: 'sky', accent: '#0ea5e9', name: '초기창업패키지',
      audience: '초기창업자 (업력 3년 이내)', max: '최대 1억 원', avg: '평균 0.5억 원',
      selfPay: '자부담 10~30%', note: '예비 단계를 마친 뒤 이어가는 성장 사다리. 사업비 규모가 가장 큽니다.',
      points: ['업력 3년 이내 창업기업', '사업화 자금 + 시제품·마케팅·판로', '예비 단계 수료 후 다음 단계로']
    },
    {
      id: 'g3', icon: 'store', g: 'coral', accent: '#fb7185', name: '신사업창업사관학교',
      audience: '예비 소상공인', max: '최대 0.4억 원', avg: '평균 0.18억 원',
      selfPay: '100% 무상 + 월 50만 원 활동비', note: '자부담 없이 매장·교육·활동비를 받는 소상공인 특화 트랙. 오프라인 매장이 있다면 우선 검토.',
      points: ['예비 소상공인 대상', '입주·교육·실습 중심', '월 활동비 지원']
    }
  ];

  var GRANT_RULES = [
    { icon: 'lock', g: 'indigo', title: '성장단계별 각 1회 · 총 3회', body: '예비 → 초기 → 도약 순으로 단계를 넘어갈 때마다 1회씩 신청할 수 있습니다. 같은 단계를 반복 지원받을 수 없으니 순서를 지키는 것이 중요합니다. (통합관리지침 2025-12-23 기준)' },
    { icon: 'clock', g: 'sky', title: '12월 초안 → 1월 공고 → 2~3월 접수', body: '공고가 나온 뒤 준비하면 늦습니다. 12월에 초안과 자격·서류를 만들어 두고, 1월 통합공고에서 수치를 맞춘 뒤 2~3월 접수 창을 노립니다.' },
    { icon: 'wallet', g: 'gold', title: '자부담은 현금이 원칙', body: '자부담은 현금 납입이 원칙인 경우가 많습니다. 현물·차입금 인정 여부, 부가세 포함 여부, 자부담 비율은 반드시 해당 연도 공고문으로 확인하세요.' }
  ];

  var GRANT_CHECKLIST = [
    '12월 안에 사업계획서 1장 초안을 완성했다',
    '내 성장단계(예비/초기/도약)와 이전 지원 이력을 확인했다',
    '자부담 현금 규모와 준비 계좌를 확인했다',
    '1월 통합공고를 확인할 알림을 걸어 두었다',
    '사업자등록·증빙 서류 목록을 정리했다',
    '평가 발표용 5장 자료와 예상 질문 10개를 준비했다',
    '멘토·선배 1명에게 첨삭을 요청했다',
    '접수·평가·협약·정산 마감을 달력에 등록했다'
  ];

  var GRANT_LINKS = [
    { label: 'K-Startup 공고 포털 (k-startup.go.kr)', href: 'https://www.k-startup.go.kr', icon: 'link' },
    { label: '기업마당 지원사업 공고 (bizinfo.go.kr)', href: 'https://www.bizinfo.go.kr', icon: 'link' },
    { label: '소상공인시장진흥공단 (sbiz.or.kr)', href: 'https://www.sbiz.or.kr', icon: 'link' }
  ];

  /* ============================================================
   * 5) 내 무기 진단 (Weapons) & 프로그램 가중치
   * ============================================================ */
  var WEAPONS = [
    { id: 'cert', name: '전문 자격증·경력', desc: '공인중개사·직업상담사·세무·법무·강의 등', icon: 'medal', g: 'gold' },
    { id: 'space', name: '오프라인 공간·매장', desc: '카페·사무실·상가 등 직접 쓸 수 있는 공간', icon: 'store', g: 'coral' },
    { id: 'digital', name: '디지털 제작·콘텐츠', desc: '웹앱·문서·디자인·영상 제작 능력', icon: 'spark', g: 'violet' },
    { id: 'network', name: '영업·고객 네트워크', desc: '소개·소통으로 고객을 만날 수 있는 힘', icon: 'handshake', g: 'teal' },
    { id: 'time', name: '투자 가능 시간', desc: '매주 사업에 쓸 수 있는 시간', icon: 'clock', g: 'sky' },
    { id: 'capital', name: '초기 자본 여력', desc: '1년이 아니라 1년 반을 버틸 수 있는 자본', icon: 'wallet', g: 'gold' },
    { id: 'ai', name: 'AI 도구 활용', desc: 'AI로 초안·자동화·정리를 직접 하는 능력', icon: 'brain', g: 'indigo' }
  ];
  var WEAPON_LEVELS = ['없음', '기초', '보통', '강함'];
  var WEAPON_WEIGHTS = {
    p1: { cert: 0.50, space: 0.10, digital: 1.00, network: 0.50, time: 0.70, capital: 0.35, ai: 0.80 },
    p2: { cert: 0.55, space: 0.10, digital: 0.75, network: 0.85, time: 0.70, capital: 0.30, ai: 1.00 },
    p3: { cert: 0.60, space: 0.50, digital: 0.30, network: 0.40, time: 0.85, capital: 0.50, ai: 0.30 },
    p4: { cert: 0.40, space: 0.05, digital: 0.50, network: 1.00, time: 0.55, capital: 0.55, ai: 0.50 },
    p5: { cert: 0.35, space: 1.00, digital: 0.30, network: 0.80, time: 0.75, capital: 0.65, ai: 0.35 },
    /* v1.1 1회차 신규 5선 가중치 */
    r1: { cert: 0.60, space: 0.40, digital: 0.40, network: 0.30, time: 0.85, capital: 0.70, ai: 0.40 },
    r2: { cert: 0.20, space: 0.10, digital: 0.80, network: 0.60, time: 0.60, capital: 0.75, ai: 0.95 },
    r3: { cert: 0.85, space: 0.10, digital: 0.70, network: 0.50, time: 0.80, capital: 0.20, ai: 0.60 },
    r4: { cert: 0.90, space: 0.20, digital: 0.70, network: 0.70, time: 0.80, capital: 0.20, ai: 0.50 },
    r5: { cert: 0.40, space: 0.50, digital: 0.40, network: 0.95, time: 0.70, capital: 0.70, ai: 0.30 }
  };

  /* ============================================================
   * 6) 1/3 안전 집행 플래너 — 단계별 Go/Stop 게이트
   * ============================================================ */
  var GATES = [
    {
      id: 's1', title: '1단계 · 첫 1/3 (검증비) → Go / Stop', icon: 'compass', g: 'em',
      desc: '첫 1/3 예산은 "팔릴까?"를 확인하는 검증비입니다. 아래 5가지를 모두 확인하면 둘째 1/3 증액을 검토합니다.',
      items: [
        '첫 1/3 예산의 80% 이상만 사용했다 (20% 이상 잔여)',
        '유료 판매 1건 이상을 실제로 받았다',
        '원가·수수료·광고·세금을 모두 차감한 실수령액을 계산했다',
        '환불·불만 건이 10% 미만이었다',
        '누적 손실이 시드의 10%를 넘지 않았다'
      ]
    },
    {
      id: 's2', title: '2단계 · 둘째 1/3 (매출 확인 후 증액) → Go / Stop', icon: 'trend', g: 'sky',
      desc: '둘째 1/3은 "한 번이 아니라 반복해서 팔리는가"를 확인한 뒤에만 꺼냅니다.',
      items: [
        '반복 판매(재구매 또는 신규 고객) 3건 이상',
        '실측 순마진이 가정의 80% 이상 나왔다',
        '광고비를 쓴 채널의 실제 매출을 확인했다',
        '고객 문의 대응에 소요되는 시간을 주당 시간으로 적어 두었다',
        '누적 손실이 시드의 20%를 넘지 않았다'
      ]
    },
    {
      id: 's3', title: '3단계 · 마지막 1/3 (비상금 보존선) → 잠금 해제', icon: 'shield', g: 'gold',
      desc: '마지막 1/3은 비상금 보존선입니다. 시드의 25~30%를 잠긴 비상금으로 두고, 2×를 달성했을 때만 남은 몫을 증액에 씁니다.',
      items: [
        '시드 대비 2× 이상을 달성했다',
        '수익 중 일부를 비상금으로 추가 적립했다',
        '사업 운영에 필요한 최소한의 장비·자금을 정리했다',
        '세금·부가세 납부 예정액을 확보했다',
        '확장 후에도 30% 손실 컷 규칙이 유지된다'
      ]
    }
  ];

  /* ============================================================
   * 7) 손실 방어 시나리오 기본값
   * ============================================================ */
  var LOSS_DEFAULTS = {
    adMonthly: 50,       // 월 광고비 (만 원)
    adFailPct: 40,       // 매출 전환 없는 광고 비율 %
    inventoryPct: 60,    // 첫 1/3 중 재고·도구 비중 %
    badStockPct: 30,     // 재고 중 악성화 비율 %
    disposalLossPct: 60, // 악성 재고 할인 처분 시 손실률 %
    refundPct: 8,        // 환불률 % (매출 대비)
    refundLossPct: 70,   // 환불 시 회수 못 하는 원가 비중 %
    priceDropPct: 10     // 단가 하락률 %
  };

  /* ============================================================
   * 8) 버전 · 업데이트 히스토리
   * ============================================================ */
  var VERSIONS = [
    {
      v: 'v1.1', date: '2026-12-24', label: '1회차 업데이트',
      notes: [
        '2026-12-24 1회차 신규 추천 5선 추가 — ① 2027 창업지원사업 통합공고 매칭 ② 수요 검증 후 직매입·크로스보더 유통 ③ 고정 범위 디지털 진단·컨설팅 상품화 ④ 니치 무료 교육 → 유료 인증·매칭 1인 플랫폼 ⑤ B2B 정기구독 + 의무고용 연계고용 모델',
        '프로그램 탭에 [전체 10 / 2026-12-24 1회차 신규 5 / 기본 5선 v1.0] 필터 · 핵심 수치 · 주의/리스크 · 원본 출처 링크 카드 추가 (v1.0 기본 5선은 그대로 보존)',
        '무기 진단 적합도를 신규 5선 포함 10개 프로그램으로 확장 · 서비스워커 캐시 seedmoneyjump-shell-v1.1.0'
      ]
    },
    { v: 'v1.0', date: '2026-12-21', label: '초판', notes: ['10개 핵심 모듈 · 추천 프로그램 5선 · 복리 회전 시뮬레이터', '1/3 안전 집행 플래너 · 지원금 타임라인 · 손실 방어 계산기', '무기 진단 매칭 · 비교표·합법성 체크 · A4 실행계획서 · 저장소'] }
  ];
  var UPDATE_SCHEDULE = {
    cadence: '매주 월·목 오전 8시',
    days: [1, 4], hour: 8,
    note: '이 버전 배지는 정기 업데이트 슬롯입니다. 새 버전이 배포되면 이 자리에 버전과 날짜가 추가됩니다.'
  };

  /* ============================================================
   * 9) 용어·공식 (투명 산식 공개용)
   * ============================================================ */
  var FORMULAS = [
    { name: '순마진(%)', expr: '매출총마진 − 광고비 − 반품·수수료 − 세금', note: '모두 매출 대비 %로 단순 차감한 보수적 참고 모델입니다.' },
    { name: '회전 후 자본', expr: '자본 C → C + (C × 순마진 × 재투자율)', note: '재투자하지 않은 이익은 "중간 인출"로 계산해 별도 누적합니다.' },
    { name: '도달 회전 수', expr: 'n = ceil( ln(목표배수) / ln(1 + 순마진 × 재투자율) )', note: '목표배수는 2× / 4× / 10×.' },
    { name: '예상 기간', expr: '회전 수 × 회전 주기', note: '1개월 = 30.44일로 환산합니다.' }
  ];

  window.SMJ = {
    GLYPHS: GLYPHS,
    GLYPH_NAMES: GLYPH_NAMES,
    PROGRAMS: PROGRAMS,
    PROGRAMS_R1: PROGRAMS_R1,
    ALL_PROGRAMS: ALL_PROGRAMS,
    ROUND11: ROUND11,
    COMPARE_COLS: COMPARE_COLS,
    COMPARE_ROWS: COMPARE_ROWS,
    LEGAL: LEGAL,
    SCAM_ITEMS: SCAM_ITEMS,
    GRANT_MONTHS: GRANT_MONTHS,
    GRANT_PHASES: GRANT_PHASES,
    GRANTS: GRANTS,
    GRANT_RULES: GRANT_RULES,
    GRANT_CHECKLIST: GRANT_CHECKLIST,
    GRANT_LINKS: GRANT_LINKS,
    WEAPONS: WEAPONS,
    WEAPON_LEVELS: WEAPON_LEVELS,
    WEAPON_WEIGHTS: WEAPON_WEIGHTS,
    GATES: GATES,
    LOSS_DEFAULTS: LOSS_DEFAULTS,
    VERSIONS: VERSIONS,
    UPDATE_SCHEDULE: UPDATE_SCHEDULE,
    FORMULAS: FORMULAS
  };
})();
