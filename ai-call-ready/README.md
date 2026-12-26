# 콜패스포트 (Call Passport) — AI 수신 준비 100점 진단·세팅

- 라이브: https://a01047442488-oss.github.io/korea-free-hub/ai-call-ready/
- 폴더: `ai-call-ready/` (단일 `index.html` + PWA `manifest.webmanifest` · `sw.js` · 아이콘 3종)
- 버전: v1.1.0 · 2026-12-26 (v1.0.0 · 2026-12-21 → v1.1.0에서 매장정비·URL 구조화 탭 추가)

## 무엇인가

개인 AI 에이전트(Google Ask for Me, Meta Muse 등)가 가게에 전화를 걸어올 때 가격·영업시간·가능 여부가 정확히 전달되도록 **AI 수신 준비 상태를 점검하고 표준표를 만들어 주는 무료 오프라인 PWA**입니다.

1. **AI 수신 준비 100점 정밀 진단** — 6개 영역 × 30개 항목 가중치(합 100점), 6각 SVG 레이더, 등급(S/A/B/C/D), 탈락 위험 TOP 3, 즉시 보완 체크리스트
2. **AI 수신 응대 표준표 빌더** — 업종 프리셋 5종(카페·식당 / 펜션·숙소 / 공인중개사 / 미용·병원(비의료 안내) / 공방·소매점), Q&A 응대표 15개, Schema.org JSON-LD(`LocalBusiness`계열 + `FAQPage`), `llms.txt` 미리보기, 30초 통화 스크립트 자동 생성
3. **가상 AI 봇 통화 시뮬레이터** — 8가지 봇 질문 시나리오를 표준표 텍스트로 규칙 채점(PASS / 보완 필요 / FAIL) + 바로 쓸 응대 문장 (로컬 시뮬레이터, 실제 전화 발신 없음)
4. **AI 통화 보안·에티켓 가드레일** 9종
5. **글로벌·국내 비교표** 27행 (수요 측 개인 AI 5 · 글로벌 AI 수신 플랫폼 9 · 국내 AI 전화 10 · 정보 표준 3) + Invoca 2026-12-16 보고서 수치
6. **내보내기** — HTML · TXT(BOM) · JSON · CSV(BOM) · A4 카운터 카드 인쇄 · 카운터 카드 HTML · JSON 불러오기
7. **온보딩 가이드 `#pgGuideBox`** — 이 플랫폼은? · 사용 방법 · 추천 대상

## 원칙

- 외부 자산 0건: CDN·외부 폰트·외부 이미지·외부 스크립트 없음. 3D 글로시 아이콘은 모두 인라인 SVG(자체 제작), PWA 아이콘은 Pillow로 자체 생성.
- 개인정보 0: 모든 계산·저장은 브라우저(localStorage) 안에서만. 서버 전송 없음.
- 정직 표기: 비교표 가격·수치는 2026-12-21 공개 페이지 기준임을 명시. 진단·시뮬레이터는 참고용이며 실제 PSTN 전화 연결이 없음.
- `alert/confirm/prompt`·`navigator.clipboard` 미사용(복사는 `execCommand` 폴백), 비교표 서비스 이름은 사실 언급만.

## 파일

- `index.html` — 앱 본체(단일 파일, ~230KB)
- `manifest.webmanifest` · `sw.js` — PWA(오프라인 셸 캐시 `callpassport-shell-v1`)
- `icons/icon-192.png` · `icons/icon-512.png` · `icons/apple-touch-icon.png`

## 출처 (2026-12-21 확인)

- Invoca 보도자료(2026-12-16) · Invoca 블로그(2026-12-15) · PPC Land(2026-12-17) — 개인 AI 에이전트 통화 158%↑, 2,900만 건 중 약 3,800건, Google Ask for Me 80% · Meta Muse 19%, 중위 1분 18초 vs 3분 46초
- 연합뉴스(2026-12-14) — SKT 에이닷올·KT·카카오 '모두의 AI'
- Callva AI 비교(2026-12-04 업데이트) · KTbizONE AI 통화비서·AI 전화 요금 · Retell AI 비교(2026-12-07 검토) · vox.ai · 콜브릿지 · 에이전트원 · SkipCalls · Vicem · Omago
- Google Search Central — LocalBusiness 구조화 데이터 · llms.txt 공개 제안

## v1.1.0 신규 모듈 (2026-12-26 · 신사업 아이디어 2건)

- **7 매장정비 (12-5)**: 지도·플레이스(9) · 예약(6) · 쿠폰·재방문(7) · 새벽 상담·AI 연결(8) = 30항목 체크리스트 + 진행률, 표준표 값에서 만드는 **매장 정보 한 장 요약**, **쿠폰 문구 빌더**(공지용·손님 안내 문자·단골 재방문 문자), **새벽 자동 답장 문구 빌더**.
- **8 URL 구조화 (27-3)**: 홈페이지 URL·상호·전화·영업시간·휴무·가격·예약·주차·주소·취소 규정 입력(표준표 값 불러오기) → **영업시간 구조화(openingHours 초안) · FAQ · 예약 블록 · JSON-LD(LocalBusiness + FAQPage) · llms.txt** 생성, 5분 세팅 순서 5단계, 홈페이지 URL 자가 점검 8항목, 전체 복사·txt 내려받기.
- 저장: `localStorage['cpk.v11.kit']` (기존 `callpassport.v1` 데이터 보존). 오프라인 도구라 홈페이지 URL에 실제로 접속하지 않으며 입력값 기준으로 구조화합니다.
