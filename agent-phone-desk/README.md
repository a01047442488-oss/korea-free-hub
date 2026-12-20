# 콜아틀리에 설계기 (Call Atelier Studio)

카페·펜션·공인중개사·병원·소규모 매장을 위한 **업종별 AI 전화 응대 시나리오 설계기**입니다. 인사말·영업시간·주차·예약·가격·부재중·민원 규칙을 입력하면 **9단계 응대 플로우와 완성 대본**이 자동으로 만들어지고, **발신자 상황 10종 가상 전화 시뮬레이터**(실제 발신 없음)로 미리 연습할 수 있습니다. 100% 무료, 로그인 없음, 오프라인 설치형 PWA이며 입력 내용은 서버로 보내지 않고 이 브라우저(localStorage)에만 저장됩니다.

- 라이브: https://a01047442488-oss.github.io/korea-free-hub/agent-phone-desk/
- 폴더: `agent-phone-desk/` (index.html · manifest.webmanifest · sw.js · icons/ 3종 · README.md)

## 이름 안내

당초 추천안 **‘콜메이트 설계기(CallMate Studio)’** 는 국내·해외 이름 중복 검색에서 같은 이름의 서비스들이 확인되어(국내 캠프하이브 ‘콜메이트’ callmate.co.kr — 소상공인 전화 응대 서비스, 해외 Callmate — meetcallmate.com / callmate.ca / callmate.au) 혼동을 피하고자 **‘콜아틀리에 설계기(Call Atelier Studio)’** 로 바꿨습니다. ‘콜아틀리에’는 동일한 서비스명이 확인되지 않았습니다(검색일 2026-12-20).

## 핵심 기능 6가지

1. **업종별 표준 전화 응대 시나리오 빌더** — 카페·디저트 / 펜션·숙박 / 공인중개사·부동산 / 병원·요양·상담 / 소규모 매장 일반 5개 업종 표준값. 업체명·첫 인사말·영업시간·휴무·위치·주차·예약·가격·부재중·민원 전환 규칙 입력 → 9단계 응대 플로우·대본 자동 생성.
2. **가상 전화 시뮬레이터** — 발신자 상황 10종(영업시간 / 위치·주차 / 예약 / 가격·메뉴 / 영업시간 외 / 단체·행사 / 취소·환불 민원 / 결제·계약 확정 / 응급·긴급 / 사람 연결 요청)을 단계별로 연습. 사람 연결이 필요한 지점에 빨간 경고 표시. **실제 전화 발신·수신 없음.**
3. **고지·컴플라이언스 체크리스트 10항목** — AI 사실 선고지, 녹음 고지, 개인정보 최소 수집, 보관·파기, 결제·계약 사람 승인, 민원 즉시 전환, 응급·119, 가격 확정 아님 안내, AI 요약 참고용 표시, 업종별 규정 확인. 진행률 바 + localStorage 저장.
4. **부재중 콜백 문자 템플릿 8종** — 예약 확인 / 부재중 콜백 / 주차 안내 / 영업시간·휴무 / 자료(메뉴·가격표) 발송 / 위치·길 안내 / 취소·변경·환불 접수 / 단체·행사 문의 접수. `document.execCommand('copy')` 복사 + 바이트·SMS 건수 표시.
5. **대본·정책 HTML/TXT/JSON 다운로드 & 인쇄 + localStorage 보관함** — HTML 정책서, TXT 대본(UTF-8 BOM), JSON 데이터, A4 인쇄/PDF. 보관함에 최대 20개 스냅샷 저장·열기·삭제.
6. **글로벌·국내 비교 탭 + #pgGuideBox 접이식 온보딩 안내 + 큰 글씨 토글(보통/글씨 크게)** — 글로벌 6(AgentPhone, Bland AI, Vapi, Retell AI, Synthflow, Goodcall) · 국내 6(SKT 에이닷 전화, SKT 에이닷올 전화 대신 걸기, NAVER CLOVA AiCall, KT AI 전화, LG U+ AI전화, 콜메이트). 공식 페이지에서 가격을 확인하지 못한 항목은 `공개 미확인`으로 표시.

## 벤치마크 근거 (2026-12-20 확인)

| 구분 | 서비스 | 공개 가격 요약 | 공식 링크 |
| --- | --- | --- | --- |
| 글로벌 | AgentPhone | 번호 $3/월, 음성 $0.13/분(webhook)·$0.22/분(hosted), SMS $0.02/세그먼트, 녹음 $5/월, 가입 크레딧 $5 | https://agentphone.ai/pricing |
| 글로벌 | Bland AI | Start $0.14/분(월정액 0), Build $299/월+$0.12/분, Agent Phone $19.99/월, 번호 $15/월 | https://www.bland.ai/pricing |
| 글로벌 | Vapi | 호스팅 $0.05/분 + STT·LLM·TTS 원가 별도, Core $29/월, Pro $999/월 최소, 시작 크레딧 $5 | https://vapi.ai/pricing |
| 글로벌 | Retell AI | $0.07~$0.44/분(Tell-1 약 $0.105/분), 음성 인프라 $0.055/분, 무료 크레딧 $10, 월 구독 없음 | https://www.retellai.com/pricing |
| 글로벌 | Synthflow | 공개 미확인 — 연간 엔터프라이즈 계약, 셀프서비스 요금제 없음 | https://synthflow.ai/pricing |
| 글로벌 | Goodcall | Starter $79/월(100명), Growth $129/월(500명), Scale $299/월(2,000명), 분당 과금 없음 | https://www.goodcall.com/pricing |
| 국내 | SKT 에이닷 전화 | 앱 기본 무료 — 통화 요약 월 30건(공개 자료 기준), 유료 확장 공개 미확인 | https://www.skt-phone.co.kr/ |
| 국내 | SKT 에이닷올 — 전화 대신 걸기 | 앱 무료 — 통화료·한도 공개 미확인 | https://apps.apple.com/kr/app/id1615345993 |
| 국내 | NAVER CLOVA AiCall | 공개 미확인 — 사용량 기반 유료·별도 견적 | https://www.ncloud.com/product/aiService/ |
| 국내 | KT AI 전화 (AI통화비서) | 인사말 7,900원/월, 통화편의 9,900원/월, 통화녹음 12,100원/월 (3년 약정·VAT 포함) | https://product.kt.com/wDic/productDetail.do?ItemCode=1553 |
| 국내 | LG U+ AI전화 | 7,700원/월(3년 약정·VAT 포함), 무약정 13,200원, 설치비 22,000원(3년 약정 면제) | https://www.lguplus.com/internet-iptv/soho/internet-phone-plan/1000003061 |
| 국내 | 콜메이트 (캠프하이브) | Lite 9,900원/월, Pro 29,000원/월, Plus 49,000원/월 (VAT 포함) | https://callmate.co.kr/pricing/ |

※ 위 수치는 각 서비스 공식 페이지 및 공개 자료에서 확인한 내용이며 프로모션·환율·요금 개편으로 달라질 수 있습니다. 경쟁사 비방 문구는 0건입니다.

## PWA 6/6

- manifest: name / short_name / start_url `./index.html` / scope `./` / display `standalone` / theme `#0B1B36` / background `#FFFFFF` / lang `ko` / icons 192·512
- service worker: `agentphone-shell-v1`, 셸 6개 파일 프리캐시, 오프라인 내비게이션 폴백, 외부 URL 0건
- 아이콘: Pillow로 생성한 `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png`

## 디자인·품질 원칙

- 밝고 환한 럭셔리 에디토리얼 톤: 화이트/라이트 스카이 + 딥 네이비 + 블루 바이올렛(#453FE0) + 샴페인 골드(#B8924E). 다크 모드 없음.
- 저작권·외부 자산 0건(인라인 SVG·자체 작성 문구만), `alert/confirm/prompt` 0건, `navigator.clipboard` 0건, 개인정보·전화번호 하드코딩 0건, 외부 네트워크 요청 0건.
- `#pgGuideBox` 접이식 온보딩(3블록: 이 플랫폼은? / 따라 하기 4단계 / 추천 대상 & 꿀팁), 큰 글씨 토글(`html[data-fs="large"]` 18.5px), 설치 안내 모달.

## 안내 및 면책

이 도구는 전화 응대 시나리오를 설계·연습·문서화하는 무료 도구이며 **실제 전화 발신·수신·녹음·결제 기능이 없습니다.** 법률·세무·의료 자문이 아닙니다. 실제 AI 전화 응대 도입 시에는 개인정보 보호법·정보통신망법과 업종별 규정(의료광고·중개·숙박 등)을 최신 내용으로 확인하세요.

기준일: 2026-12-20 · 제작: 다모아0원 무료 플랫폼
