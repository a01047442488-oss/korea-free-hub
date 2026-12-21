# 추천나침반 (Rec Compass) v1.0

AI 검색(GEO, Generative Engine Optimization)에서 **“왜 경쟁사만 추천할까?”**를 진단하고 즉시 고칠 자료를 만들어 주는 **무료 정적 PWA**입니다. 100% 클라이언트 실행 — 서버·계정·가입 없음, 모든 입력은 이 브라우저(`localStorage`)에만 저장됩니다.

- 라이브: https://a01047442488-oss.github.io/korea-free-hub/geo-rec-compass/
- 외부 자산 0건 (외부 CDN·웹폰트·이미지·`<iframe>`·`<script src="http..">`·트래커 없음)
- 자체 제작 3D 글로시/클레이 인라인 SVG 아이콘 40종 + Pillow 제작 3D PNG 아이콘(192·512·apple-touch 180)
- 팔레트: 인디고 `#3730A3` + 틸 `#0D9488` + 코랄 `#F43F5E` + 앰버 `#F59E0B` + 화이트/스카이 클린 그라데이션 · 1440/768/390/360px 반응형(가로 넘침 0) · 큰 글씨 토글(`가 / 가+`)

## 핵심 기능

1. **브랜드 & 경쟁사 대시보드** — 내 브랜드·업종 프리셋(카페·베이커리 / 숙박·펜션 / 공인중개사 / 쇼핑몰 / 병원·의원 / B2B·제조 / 자유 입력)·경쟁사 최대 3곳 등록. AI 추천 점유율(SOV)·언급률·자사 URL 인용률·감성(긍정/중립/부정) KPI 카드, **10대 AI 엔진 매트릭스 히트맵**(ChatGPT·Claude·Gemini·Perplexity·Google AI Overview·Google AI Mode·Copilot·Grok·네이버 AI 브리핑·네이버 AI 탭), 주차별 변화 SVG 라인 차트, 예시 데이터 미리보기.
2. **10대 AI 질문 팩 생성기** — 브랜드명을 넣지 않은 실제 고객 질문 20개 자동 생성(탐색·비교·구매·지역·신뢰 5유형 × 4개), 유형별 필터, 원클릭 복사, AI 서비스 바로 열기(`target="_blank" rel="noopener noreferrer"`).
3. **답변 붙여넣기 정밀 분석기 (킬러 기능)** — AI 답변 원문 붙여넣기 + 실감 나는 샘플 3종(카페·펜션·공인중개사) 원클릭. 자동 계산: ① 내 브랜드 언급 여부·등장 순위 ② 경쟁사 언급 횟수 & 점유율(SOV) 막대 차트 ③ 자사 URL vs 제3자 인용 도메인 자동 추출·분류(공식/언론/블로그/커뮤니티/지식·백과/기타) ④ 긍정/중립/부정 감성 ⑤ “왜 경쟁사만 추천했을까?” 누락 근거 GAP 체크리스트 8항목 ⑥ 측정 이력 저장 & 이전 측정 대비 Before/After Δ.
4. **즉시 수정 실행 팩 (Action Studio) 6종** — ① `llms.txt` ② Schema.org JSON-LD(`LocalBusiness`·`CafeOrCoffeeShop`·`LodgingBusiness`·`RealEstateAgent`·`FAQPage`·`Product` 6종) ③ AI가 인용하기 좋은 FAQ Q&A 블록 ④ 경쟁사 비교·선택 가이드 글 초안 ⑤ AI가 이미 인용한 매체·블로그 편집자 협업 요청 이메일 초안 ⑥ `robots.txt` AI 크롤러 허용 스니펫. **사람 승인 체크 후** 복사·파일 다운로드.
5. **웹페이지·홍보 글 원문 GEO 자가 진단기 (0~100점)** — HTML 또는 일반 텍스트 → 10개 항목(H1/H2 구조, 결론 선행, 수치·날짜, 출처 링크, FAQ, 스키마, 메타설명, 지역/가격 명시, 신뢰/면책, 문장 명확성) 채점 + 개선 액션 체크리스트. 좋은/부족한 HTML 예시 2종.
6. **인용 출처 분포 차트 & 리포트** — 누적 분석 인용 도메인 유형별 SVG 가로 막대 차트 + 상위 도메인 + 요약 복사.
7. **국내외 GEO 플랫폼 11곳 비교표** (2026-12-21 확인) — KIME·Profound·Peec AI·Otterly.AI·Scrunch AI·AthenaHQ·Semrush AI Visibility Toolkit·Ahrefs Brand Radar·GEOpick·브랜딥·도슨티 GEO, 공개 가격/비공개 투명 표기 + 공식 출처 링크 + `#pgGuideBox` 온보딩 4블록.
8. **공유·백업·리포트** — 헤더 전체 공유(`navigator.share` + 클립보드 폴백), 진단 리포트 공유 문구 복사, 큰 글씨(`가/가+`), JSON 백업/복원, CSV/HTML 리포트(UTF-8 BOM), A4 진단 리포트 인쇄(`@media print`).

## PWA · 저장
- `manifest.webmanifest` — `name`: 추천나침반 (Rec Compass) — AI 검색(GEO) 추천 진단·수정 비서 (무료), `short_name`: 추천나침반, `theme_color`: `#3730A3`
- `sw.js` — `CACHE_NAME = 'reccompass-shell-v1.0.0'`, `install` `cache:'reload'` + `skipWaiting()`, `activate` 구 캐시 삭제 + `clients.claim()`, `fetch` network-first(`cache:'no-store'`) + 오프라인 `./index.html` 폴백
- 저장 키: `reccompass.v1.data` (브랜드·경쟁사·측정 이력·자가 진단·설정)
- `offline.html` · `icons/icon-192.png` · `icons/icon-512.png` · `icons/apple-touch-icon.png`

## 정직한 한계 (과장 0건)
- **AI API 자동 호출·스크래핑 없음.** GitHub Pages 정적 웹앱이므로 ChatGPT·Claude·Gemini·네이버 AI를 대신 호출하지 않습니다. “질문 복사 → AI에서 직접 실행 → 답변 붙여넣기” 방식입니다.
- **노출·추천을 확정·보장하는 문구 없음.** AI 답변은 같은 질문에도 매번 달라지고 추천 기준은 공개되지 않습니다. 이 앱은 진단과 수정 자료를 돕는 도구이며 특정 순위·매출·노출을 보장하지 않습니다.
- 감성·GAP·인용 분류는 한국어 어휘 사전·규칙 기반 참고 진단이며 반어·문맥을 완벽히 잡지 못합니다.
- llms.txt·스키마·robots.txt·글의 홈페이지 업로드와 사실 확인·최종 발행, 이메일 발송은 사람이 직접 합니다.
- 모든 데이터는 이 브라우저(localStorage)에만 저장됩니다. 기기 변경 전 JSON 백업을 받으세요.

## 출처·참고 확인 (2026-12-21)
- KIME (kime.ai/pricing · kime.ai/llms.txt)
- Profound (tryprofound.com/pricing · AWS Marketplace)
- Peec AI (peec.ai/pricing)
- Otterly.AI (otterly.ai/pricing)
- Scrunch AI (scrunch.com/pricing)
- AthenaHQ (athenahq.ai/plans)
- Semrush AI Visibility Toolkit (semrush.com/pricing/ai)
- Ahrefs Brand Radar (ahrefs.com/brand-radar)
- GEOpick (geopick.kr)
- 브랜딥 BRANDEEP (brandeepai.com)
- 도슨티 GEO (geo.docenty.ai)
- Schema.org 구조화 데이터 어휘 · llms.txt 제안 규격 · 각 AI 서비스 공식 크롤러 문서
