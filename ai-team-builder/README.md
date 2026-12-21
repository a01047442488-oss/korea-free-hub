# 팀지도 (TeamJido) — 1인 사업자 AI 직원 조직도·승인 규칙 빌더

2026-12-21 5회차 AI 신사업 아이템 #4로 만든 독립 PWA 웹앱입니다.
https://a01047442488-oss.github.io/korea-free-hub/ai-team-builder/

## 이름 충돌 확인 (2026-12-21)
- 채택 이름: **팀지도 (TeamJido)** — 검색 결과 동일·유사한 AI 직원/조직도 서비스 없음.
- 검색에서 나온 유사 후보(모두 다른 이름·다른 영역이라 제외): TeamChart(teamchart.io, 조직도 SaaS), OrgStudio(orgstudio.io, 조직 설계), OrgFlow(orgflow.dev, 비영리 지식관리), OrgAI(vercel.app, AI 소프트웨어 조직 데모), TeamGate/Teamgate(팀게이트 CRM), TeamORGA(독일 스포츠팀 앱), OrgCraft(ShipItAndroid, AI 팀 조직 빌더 — 개념이 가깝지만 다른 이름), OrgMates(orgmates.com, AI 조직 데스크톱 앱), Teamly(teamly.to), Orgly(orgly.org), TeamDex(teamdex.app, 스포츠 클럽 관리), Org Loom(orgloom.com, Salesforce 캔버스), OrgAgent(arXiv 논문).
- 비교표에 적은 타사 이름(Hyperagent, Nomadian, CrewAI, Relevance AI, Lindy, Gumloop, Zapier 등)은 사실 비교·설명 목적의 언급이며 로고·문구를 복제하지 않았습니다.

## 기능
1. **업종 프리셋 6종** — 카페·베이커리 / 숙박·펜션 / 공인중개사·부동산 / 1인 쇼핑몰·스마트스토어 / 프리랜서·컨설팅·콘텐츠 / 음식점·배달. 한 번에 AI 직원 6명 조직도가 편성됩니다.
2. **AI 직원 조직도 빌더** — 사장님 → AI 팀장 → 직무별 AI 직원 트리. 추가·편집·삭제·순서 이동(▲▼), 이름·직무·담당 업무·자동 실행 범위·승인 항목·주간 체크인(요일/시각)·보고 채널·성과 지표·주당 반복 업무 시간·아이콘 설정. localStorage 저장.
3. **권한·승인 안전 등급 게이트** — 4단계(1 관찰·초안만 / 2 소액·저위험 자동 / 3 사람 승인 필수 / 4 절대 금지), 문구 기준 위험 점검(결제·환불·송금·이체·계약·서명·개인정보·발송·게시·확정·삭제 등이 자동 범위에 있으면 빨간 위험 경고 + 원클릭 '승인 필수로 바꾸기'), 직원별 권한 매트릭스.
4. **단체 채팅방 체크인 시뮬레이터** — 아침/주간 체크인에서 AI 직원들이 보고하고 승인 요청 카드(승인/보류)를 보내는 미리보기. 결정은 localStorage에 저장. **클라이언트 시뮬레이션이며 실제 LLM·메신저 호출 없음.**
5. **프롬프트·운영 규정 팩 생성기** — 시스템 프롬프트 / 승인 규정 문서 / 주간 점검 체크리스트. 복사, TXT(BOM), HTML(BOM), A4 인쇄 시트, JSON 백업·불러오기·초기화.
6. **비용·시간 절감 시뮬레이터** — AI 처리율·검토 비율·시급·도구 비용 가정값과 직원별 주당 반복 업무 시간으로 월 순 절감 시간·가치·순이익 계산(참고용 추정치).
7. **글로벌·국내 비교표 & 출처** — Hyperagent 2.0, Nomadian, CrewAI, Relevance AI, Lindy, Gumloop, Zapier Agents, BeOne Genffice, HIVIA, Superwork, ProtoTycoon, Otar + 이 앱. 2026-12-21 공개 자료 기준 확인, 출처 20건, 가격은 변동·미공개 구분 표시.
8. **온보딩 `#pgGuideBox`** — 이 플랫폼은? · 사용 방법 4단계 · 추천 대상 & 꿀팁(정직 안내). 접힘 상태 저장.
9. **접근성·반응형** — 큰 글씨 토글(가+), 44px 터치 타깃, 키보드 포커스, 1440/1280/768/390/360px 가로 넘침 0.

## 정직 안내 (하지 않는 일)
- 외부 AI(LLM) API·메신저·이메일·결제·예약 시스템에 연결하지 않습니다. 체크인 대화·승인 요청은 설정값으로 만든 클라이언트 시뮬레이션입니다.
- 실제 자동화 실행, 메시지 발송, 계약·결제·세금 신고 대행, 법률·세무·노동 자문을 하지 않습니다.
- 위험 경고는 민감 단어 기반 문구 점검(휴리스틱)이라 표현에 따라 놓치거나 과하게 잡을 수 있습니다.
- 모든 데이터는 이 브라우저(localStorage)에만 저장되며 어디에도 전송되지 않습니다. JSON 백업을 받아 두세요.

## 파일
- `index.html` — 단일 자체 포함 앱(외부 글꼴·이미지·CDN·스크립트 0)
- `manifest.webmanifest`, `sw.js` (캐시 `teamjido-shell-v1`, skipWaiting·clients.claim·오래된 캐시 정리·오프라인 셸)
- `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-512-maskable.png`, `icons/apple-touch-icon.png` — Pillow로 직접 생성한 3D 글로시 아이콘
- `README.md`

## 저작권
비교표의 타사 서비스 사실 언급 외 모든 코드·문구·아이콘·SVG는 자체 제작입니다. 외부 자산 0건.
