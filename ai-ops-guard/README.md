# AI 운영관제 스튜디오 (AI Ops Guard)

소상공인·자영업자가 **AI 에이전트에게 무엇을 어디까지 맡길지** 권한·예산·사람 승인 규칙으로 정리해 주는 무료 운영관제 정책 설계 도구입니다. 100% 무료, 정적 단일 HTML PWA(오프라인 셸 동작, 외부 요청 0).

> **정직 안내** — AI 운영관제 스튜디오는 실제 AI 에이전트·결제·계약 시스템과 자동으로 연동되지 않는 **정책 설계·시뮬레이션 도구**입니다. 시뮬레이터의 차단·승인 결과는 화면 안에서만 적용되는 모의 결과이며 실제 결제를 실행하거나 막지 않습니다. 설정·지출 기록·관제 로그는 이 기기의 브라우저 `localStorage['aiopsguard.v1']`에만 저장되고 외부로 전송되지 않습니다.

## 핵심 기능

1. **업종별 AI 에이전트 권한 매트릭스 빌더** — 카페·디저트 / 펜션·숙소 / 부동산 / 쇼핑몰 / 1인 창업 / 병원·의원 6개 업종 프리셋. 6개 에이전트(마케팅·응대·데이터·정산·결제·문서 봇) × 6개 작업(홍보 게시·고객 응대·재고 조회·환불 처리·결제 실행·계약서 발송) = 36칸을 `⚡ 자율 실행 / ✋ 사람 승인 / ✕ 절대 금지` 3단계로 원클릭 설정. 작업별 가중치(홍보 1·응대 2·재고 1·환불 4·결제 5·계약서 4)로 위험 점수(0~100)와 등급(안전/주의/경계/위험), 고위험 경고를 자동 계산합니다.
2. **일·월 예산 한도 & 승인 시뮬레이터** — 월 예산 한도, 일 AI 비용 한도, 건당 결제 상한을 입력하고 모의 요청 8종 또는 직접 입력(에이전트·작업·금액)으로 판정을 확인합니다. 검사 순서: ① 절대 금지 즉시 차단 ② 건당 결제 상한 ③ 일 AI 비용 한도 ④ 월 예산 한도 ⑤ 사람 승인 대기(승인/거절 선택, 승인 시점 재검사) ⑥ 자율 실행. 사용률 게이지와 관제 로그 타임라인(최신순)이 함께 갱신됩니다.
3. **정책서·운영 가이드 자동 생성** — 현재 설정으로 Markdown / JSON / TXT 정책서를 즉시 생성. 미리보기·복사(`execCommand('copy')` + 인라인 폴백 패널)·파일 다운로드 지원. 위험 점수, 권한 매트릭스 표, 예산 한도, 승인·차단 규칙 5개, 고위험 점검 목록, 운영 가이드 체크리스트 8개가 포함됩니다.
4. **글로벌 벤치마크 비교표** — Solid(2026-12-17 $6M 시드), Beam AI, CrewAI Enterprise(AMP), LangGraph Platform → LangSmith Deployment, OpenAI Operator·AgentKit의 공개 기능·요금을 공식 발표문·공식 요금 페이지 중심으로 정리(확인일 2026-12-20). 공개 자료에서 확인되지 않은 항목은 `공개 미확인` / `요금 문의`로 표기.
5. **PWA** — `manifest.webmanifest`, `sw.js`(`aiopsguard-shell-v1`), Pillow 제작 PNG 아이콘 3종, 상단 `📲 앱 설치` 버튼 + 기기별 수동 설치 안내 모달.

## 파일 구성

- `index.html` — 앱 전체(단일 HTML, 인라인 CSS·JS)
- `manifest.webmanifest` — PWA 매니페스트
- `sw.js` — 오프라인 셸 캐시 서비스워커
- `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png`
- `README.md` — 이 문서

## 라이브

`https://a01047442488-oss.github.io/korea-free-hub/ai-ops-guard/`

## 벤치마크 출처 (2026-12-20 확인)

- Solid — solid.tech/pricing · solid.tech/news/seed-round (2026-12-17 $6M 시드 보도)
- Beam AI — beam.ai/pricing · beam.ai/platform/agent-os
- CrewAI — crewai.com/pricing · docs-platform.crewai.com (Agent Control Plane, 2026-10 GA)
- LangChain — langchain.com/pricing · docs.langchain.com (LangSmith Deployment)
- OpenAI — openai.com/index/introducing-agentkit · developers.openai.com (Guardrails and human review)

요금과 기능은 수시로 바뀔 수 있으며, 특정 기업과의 제휴·비방을 목적으로 하지 않습니다.
