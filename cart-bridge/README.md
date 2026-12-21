# 카트브릿지 (CartBridge) v1.0

전 세계 3대 오픈 에이전틱 커머스 규격(**UCP · ACP · PAP**)을 한 곳에서 **설계·검증·시뮬레이션**하는 **대화형 추천→주문→승인 결제 워크벤치 PWA**입니다. 100% 클라이언트 실행 — 서버·계정·가입 없음, 실제 결제·카드 저장·메신저 API 연동 없음. 모든 입력은 이 브라우저(`localStorage`)에만 저장됩니다.

- 라이브: GitHub Pages `korea-free-hub` 저장소의 `cart-bridge/` (정적 배포)
- 외부 자산 0건 (외부 CDN·웹폰트·이미지·`<iframe>`·`<script src="http..">`·트래커·`fetch` 없음)
- 자체 제작 3D 글로시 인라인 SVG 아이콘 45종+ + Pillow 자체 제작 3D PNG 아이콘(192·512·apple-touch 180)
- 팔레트: 일렉트릭 블루 `#2563EB` + 틸 민트 `#0D9488` + 앰버 골드 `#F59E0B` + 딥 슬레이트 `#0F172A` · 밝은 아이스 화이트/실버 테마 · 1440/768/390/360px 반응형(가로 넘침 0) · 큰 글씨 토글(기본/가+/가++)
- `#pgGuideBox` 접이식 온보딩(이 플랫폼은? · 사용 방법 5단계 · 추천 대상 & 꿀팁 · 정직한 한계·법적 원칙) + 상단 공유 알약(공유 버튼)

## 10대 모듈 (모두 실제 동작)

1. **통합 커머스 대시보드 & 준비도 점수** — 매장 프로필, 3대 규격(`UCP`·`ACP`·`PAP`) 준비도 게이지(SVG 0~100점 + 부족 항목), 등록 상품·쿠폰·시뮬레이션 주문·예상 월 절감액 KPI, 업종 프리셋 5종(카페/브런치 · 숙박/펜션 · 로컬 특산품/쇼핑몰 · 공예/굿즈 · 부동산/컨설팅 예약)
2. **상품·옵션·쿠폰·픽업 카탈로그 빌더** — 상품 등록/수정/삭제(가격·옵션·재고·픽업/배달·환불정책·이미지 URL), 할인쿠폰(정액/정률·최소주문·사용 토글), 적립금/멤버십 규칙, JSON/CSV(UTF-8 BOM) 내보내기
3. **3대 글로벌 오픈 규격 원클릭 생성기** — ① `/.well-known/ucp` 비즈니스 프로파일 ② `/.well-known/acp.json` 디스커버리 ③ ACP 상품 피드 JSON ④ `/.well-known/poppy.json`(PAP) ⑤ PAP 권한 정책 매니페스트(읽기/쓰기 스코프·한도·금지·승인) ⑥ `llms.txt` ⑦ Schema.org Offer/Product JSON-LD — 자동 생성·미리보기·복사·개별 파일 다운로드
4. **‘AI는 추천만 · 결제는 사람 승인’ 대화형 주문 시뮬레이터** — 고객 메시지 → 추천 카드(품절 대체 추천·카테고리 허용 체크) → 장바구니 → 쿠폰/적립금 계산 → **2단계 본인 승인 게이트(① 주문 내역 확인 체크 → ② 본인 승인 체크 → 승인하고 결제 시뮬레이션)** → 영수증 발급·보관함
5. **안전 가드레일·결제 위임 한도 설계기** — 1회·일일 결제 한도, 허용 카테고리, 자동 주문 금지 항목 6종, 본인 승인 필수 조건 5종, 게스트 세션 정책, OAuth 스코프, **약관/환불정책 누락 감별기 0~100점**
6. **매장 수수료·마진 절감 비교 시뮬레이터(SVG 차트 3종)** — 객단가·월 주문·배달 비중·수수료율·배달비 입력 → 일반 배달/입점 중개 vs 자체 대화형 픽업/직거래의 월·연 순수익 차이를 막대·누적 영역 라인·비용 구조 가로 막대로 표시
7. **한국형 확장 옵션 설계 보드** — 픽업 시간 슬롯, 주차/도착 안내 메시지, 리뷰·스탬프 적립 규칙, 현금영수증/세금계산서 안내, 반품/취소 정책 문구 빌더, 매장 안내문 미리보기·복사
8. **응답 스크립트 & 거절·예외 처리 시나리오 12종** — 품절 대체 추천, 영업시간 외 예약, 지연·부분 환불, 알레르기/옵션 확인, 개인정보 비요구 원칙, 한도 초과 승인 요청, 정기결제 거절 등 매장명·상품명 자동 치환·검색·복사
9. **글로벌 규격·유형 비교표(특정 기업 실명 배제)** — 카트브릿지 vs 단일 메신저 커머스 플랫폼 vs 글로벌 스토어 내장형 체크아웃 vs 피드 기반 체크아웃 규격 vs 개인 에이전트 권한 규격 vs 기존 수기 DM/채팅 주문 + UCP·ACP·PAP 공개 규격 사실 카드(공식 문서 링크·2026-12-21 확인)
10. **설정·프로젝트 전환·백업/복원·A4 요약 인쇄** — 큰 글씨(기본/가+/가++), 프로젝트 생성·이름 변경·복제·삭제(2회 클릭), JSON 백업/복원(파일·붙여넣기), 예시 데이터, 전체 초기화(2회 클릭), A4 세팅 명세서 인쇄(`@media print`)

## PWA · 저장
- `manifest.webmanifest` — `name`: 카트브릿지 (CartBridge) — UCP·ACP·PAP 대화형 커머스 설계기 (무료), `short_name`: 카트브릿지, `theme_color`: `#2563EB`
- `sw.js` — `CACHE_NAME = 'cartbridge-shell-v1.0.0'`, `install` `cache:'reload'` + `skipWaiting()`, `activate` 구 캐시 삭제 + `clients.claim()`, `fetch` network-first(`cache:'no-store'`) + 오프라인 `./index.html` 폴백
- 저장 키: `cartbridge.v1.data` (프로젝트별 매장·상품·쿠폰·주문·가드레일·수수료·한국형 옵션·정책·설정)
- `offline.html` · `icons/icon-192.png` · `icons/icon-512.png` · `icons/apple-touch-icon.png`

## 정직한 한계 (과장 0건)
- **실제 결제·카드 저장·계좌 연동·메신저 API 자동 연결 없음.** GitHub Pages 정적 웹앱이므로 모든 주문·결제·영수증은 브라우저 안의 시뮬레이션이며, 카드번호·비밀번호·신분증 같은 민감정보를 입력받지 않습니다.
- 생성되는 UCP·ACP·PAP 파일은 공개 문서를 참고한 **예시 초안**입니다. 실제 인증·상호운용 테스트와 최신 스펙 확인, 법률·약관 검토는 사람이 직접 해야 합니다. ACP `/.well-known/acp.json`은 RFC 제안 단계(2026-12-21 기준 IANA 미등록)이며, PAP의 공식 디스커버리 파일은 `/.well-known/poppy.json`(Poppy)입니다. `authorization-policy.json`은 공식 PAP 스키마가 아닌 자체 설계 문서입니다.
- 수수료·절감액은 입력한 예시 요율 기반 참고치이며 실제 정산과 다를 수 있습니다(광고비·반품·부가세 등 미반영).
- 「카트브릿지 (CartBridge)」는 웹 검색 중복 0건을 확인한 명칭이며, 정식 상표 출원 전에는 특허청 KIPRIS에서 유사 상표를 직접 조회해야 합니다.
- 모든 데이터는 이 브라우저(localStorage)에만 저장됩니다. 기기 변경 전 JSON 백업을 받으세요.

## 공개 규격 출처 (2026-12-21 확인)
- UCP — Universal Commerce Protocol · Apache 2.0 · https://ucp.dev/latest/specification/overview/ · https://github.com/Universal-Commerce-Protocol/ucp
- ACP — Agentic Commerce Protocol · Apache 2.0 · https://www.agenticcommerce.dev/ · https://github.com/agentic-commerce-protocol/agentic-commerce-protocol
- PAP — Personal Agent Protocol (Poppy) v1.0 · Apache 2.0 · https://personalagentprotocol.org/docs/1.0/spec
