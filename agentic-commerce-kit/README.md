# AI 커머스 입점 킷 (Agentic Commerce Kit)

쇼핑몰·스마트스토어·카페·펜션을 운영하는 소규모 사업자를 위한 **에이전틱 커머스(AI 쇼핑 채널) 입점 준비 도구**입니다. 100% 무료, 정적 단일 HTML PWA(오프라인 동작, 외부 요청 없음). 기준일 2026-12-20.

> 공개된 보도·도움말 문서를 바탕으로 정리한 참고용 입점 준비 도구이며, Shopify·Google·카카오·OpenAI·Stripe·MoneyHash·네이버의 공식 서비스가 아닙니다. 자격 요건·수수료·정책은 시점에 따라 달라질 수 있으므로 입점 전 각 사의 최신 공식 안내를 확인하세요. 생성되는 정책 초안은 법률 자문이 아닙니다.

## 핵심 기능

1. **글로벌 에이전틱 커머스 지도** — Google AI Mode·Gemini(UCP), Shopify Agentic Storefronts, OpenAI ChatGPT(ACP), 카카오 Kanana Business Connect, Stripe Agentic Commerce Suite, MoneyHash a-stream, 네이버 AI 쇼핑 에이전트, Meta AI·Muse를 공개 확인 내용과 “공개 미확인” 표기로 정리. 용어(UCP·ACP·MCP/A2A/AP2)와 한국 소상공인 시사점 4가지 포함.
2. **AI 쇼핑 입점 준비도 20항목 진단** — 5개 영역(상품 피드·카탈로그 / 가격·재고·배송 데이터 / 정책·법적 고지 / 구조화 데이터·크롤 접근 / AI 응대·GEO 콘텐츠) × 4항목. 완료(5점)·부분(2점)·미흡(0점) 선택 → 100점 환산 점수, S~D 등급, 영역별 막대, **부족 항목 TOP 5 우선 보완 가이드**가 실시간 갱신됩니다.
3. **AI 친화 파일 3종 원클릭 생성·다운로드** — ① Schema.org Product JSON-LD(`.json`) ② `llms.txt`(상품·매장 소개) ③ 표준 교환·환불·배송 정책 초안(`.txt` / `.json` / `.html`). 값이 바뀌면 자동 재생성. 모든 생성은 브라우저 안에서만 이뤄집니다.
4. **상품 피드 빌더** — 최대 20개 상품 입력(ID·카테고리·상품명·가격·재고 상태·설명) → **CSV(UTF-8 BOM)** · JSON 내보내기, CSV 복사.
5. **PWA** — `manifest.webmanifest`, `sw.js`(`agenticcomm-shell-v1`), Pillow 제작 PNG 아이콘 3종, 상단 `📲 앱 설치` 안내 모달. 상태는 `localStorage['agenticcomm.v1']`에만 저장됩니다.

## 파일 구성

- `index.html` — 앱 전체(단일 HTML, 인라인 CSS·JS)
- `manifest.webmanifest` — PWA 매니페스트
- `sw.js` — 오프라인 셸 캐시 서비스워커
- `README.md` — 이 문서
- `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png`
