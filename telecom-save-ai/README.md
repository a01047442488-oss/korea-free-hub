# 빌튠 (BillTune) — 고정비 정비소 · 통신·인터넷TV·렌탈·구독 절감 AI 비서

2026-12-21 5회차 AI 에이전트 신사업 아이템 #5로 만든 독립 PWA 웹앱입니다.
라이브: https://a01047442488-oss.github.io/korea-free-hub/telecom-save-ai/

## 이름과 브랜드 충돌 확인 (2026-12-21, web_search 기준)
- 최종 브랜드: **빌튠 (BillTune)** — 부제 "고정비 정비소"
- 후보 검색 결과: 국내외 통신·렌탈·구독 절감 서비스 영역에서 **동일·유사 이름의 서비스 없음**.
- 검색에서 나온 유사 이름은 모두 다른 영역·다른 이름이라 채택하지 않고 제외했습니다: `Mr. Bill's Tunes`(Ableton 강좌 사이트), `Billtunes`(기타 포럼·Suno 음악 계정), `billtun`(Polymarket 사용자명), `SlimBill`/`Slim Bill`(미국 음악 프로듀서·Coach 지갑 제품명), `BillRadar`(미국 청구서 알림 앱, 현재 Tavbi로 개명), `빌집사`(토스 미니앱 청구서 정리), `빌탐정`(빌딩 매물관리 앱), `SafeBill`(전자세금계산서), `세이비`(AI 가계부 앱), `SubRadar`(구독 관리 앱), `세이브비`(SaveBee 생태운동), `BillClinic`(영국 에너지 빌 상담), `BillSaver`(미국 빌 협상 앱), `빌리페이`(고정비 카드결제), `머니핏`·`SubTrack`·`LessBuddy`·`MonyMint`(국내 고정비/구독 도구) 등.
- 금지 이름 회피: `픽클`/`Pickkle`/`Pickle`은 브랜드명·타이틀·매니페스트에 사용하지 않았습니다. `픽클AI(Pickkle AI)`는 **경쟁 서비스 비교표의 출처 인용 행에만** 등장합니다. `모요`, `알뜰폰허브`, `아정당`, `Rocket Money`, `Trim`, `Billshark`, `Bobby`도 비교표 인용으로만 표기했습니다.

## 핵심 기능
1. **고정비 통합 등록 보드 (4대 영역)** — 휴대폰·알뜰폰 / 인터넷·TV·결합 / 가전 렌탈 / 디지털 구독. 항목 추가·수정·삭제, 월 요금, 약정 종료일, 위약금·할인반환금, 일회성 비용, 결합 할인 상실액, 사용 인원, 1인·가족·매장 태그, 메모. 원클릭 샘플 프리셋 3종(**1인 가구 / 4인 가족 / 카페·소상공인 매장** — 예시 금액이며 청구서 금액으로 고쳐 쓰는 출발점).
2. **계정 연동 없는 안전 절감 시뮬레이터** — 항목별 시나리오(알뜰폰 전환·선택약정 25% 재약정·요금제 하향·재약정·만료 재협상·해지·하위 요금제·공유 분담·직접 구매 등)와 조정 가능한 가정값(알뜰폰 45%·인터넷 20%·렌탈 25%·구독 40%). 현재 vs 전환 후 월 고정비 스택 SVG 차트, 12개월 누적 순절감액 SVG 차트, 월·연·첫해 순절감액, 위약금 회수 개월 계산.
3. **약정 만료·위약금 D-Day 레이더** — 만료일 D-Day 정렬, D-30/D-60/D-90 골든타임 창 강조, 위약금 회수 개월(⌈(위약금+일회성 비용)÷월 순절감액⌉), RFC 5545 형식 **`.ics` 캘린더 알림 다운로드**(전체/항목별: 만료일·D-90·D-60·D-30·위약금 회수 시점, VALARM 포함, 75옥텟 줄바꿈).
4. **상담·해지·재협상 체크리스트 & 스크립트 빌더** — 7가지 목적(통신사 유지센터 재협상, 알뜰폰 전환 문의, 인터넷·TV 재약정, 가전 렌탈 만료 재협상, 렌탈 중도 해지, 디지털 구독 해지, 카페·소상공인 매장 통신 점검), 3가지 말투(정중·단호·간결), 대상 항목·목표 월 요금 자동 반영, 복사·TXT 저장, 목적별 체크리스트(localStorage 저장), **숨은 조건 경고**(사은품·지원금 환수, 결합 할인 깨짐, 위약금·할인반환금, 소유권 이전 조건, 자동 연장·갱신, 부가서비스·콘텐츠 이용료, 앱스토어 결제).
5. **보안·프라이버시 안심 원칙 배지** — "통신사·카드·금융 계정 비밀번호 · 대리 접속 0건 — 모든 계산은 내 기기 안에서만 저장". 계정 연동 0건, 외부 서버·CDN·폰트·분석 요청 0건, 대리 해지·가입 0건.
6. **경쟁 서비스 비교표 & 출처** — 픽클AI, 모요, 알뜰폰허브(KAIT), 아정당, 스마트초이스, Rocket Money, Billshark, Trim(OneMain MyMoney), Bobby, SubTrack, LessBuddy + 참고 제도·통계(가구당 월평균 정보통신비 18.1만원, 최적요금제 고지 의무화, 선택약정 25% 안내, 렌탈 위약금 기준). 확인일 2026-12-21, 공개 URL 링크 포함.
7. **리포트·내보내기·백업** — A4 인쇄용 요약(`@media print`), HTML 요약 저장, TXT 요약(UTF-8 BOM), CSV(UTF-8 BOM), JSON 백업 내보내기/불러오기. 11개 항목 기준 계산 검증 완료.
8. **온보딩 `#pgGuideBox`** — 이 플랫폼은? · 사용 방법 · 추천 대상 + 정직한 안내 (접이식).
9. **접근성·반응형** — 큰 글씨 토글(`가 / 가+`, html[data-fs]), 1440·1280·768·390·360px 가로 넘침 0, 44px 터치 타깃, 키보드 포커스, aria 속성.

## 정직한 한계 (하지 않는 일)
실시간 통신사·렌탈사 API 조회, 요금제 자동 비교, 실시간 프로모션 조회, 대리 해지·재협상 전화·가입·개통·결제 대행은 하지 않습니다. 요금·절감률·위약금 회수 개월은 **입력값과 가정값에 따른 참고 시뮬레이션**이며, 법률·통신 약관·렌탈 위약금의 최종 확인은 각 사업자 공식 고객센터·약관과 스마트초이스·알뜰폰허브에서 해야 합니다. 통신사·카드·금융 계정의 아이디·비밀번호·인증서를 요구하거나 저장하지 않습니다. 모든 데이터는 이 브라우저(localStorage, 키 `billtune_v1_state`)에만 저장됩니다.

## 파일 구성
- `index.html` — 단일 자체 포함 앱(인라인 CSS·JS·3D 글로시 SVG 아이콘, 외부 글꼴·이미지·CDN·스크립트 0)
- `manifest.webmanifest` — 설치형 PWA 매니페스트
- `sw.js` — 캐시 `billtune-shell-v1`, `skipWaiting`, `clients.claim`, 구 캐시 정리, 오프라인 내비게이션 폴백
- `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png` — Pillow로 직접 생성한 3D 글로시 아이콘(튜닝 다이얼 + 금화 ₩)
- `README.md`

## 검증 결과 (로컬, 2026-12-21)
- 정적 검사 44/44 통과: 외부 script/link/font/image/iframe 0, `@import`·`url(http)`·`fetch`/XHR 0, `<img>` 0, 개인정보(이름·전화·매장명 등) 0, 브랜드 누출 0, SW 항목, 매니페스트 항목, 인라인 3D SVG 그래디언트·필터 확인.
- Playwright 로컬 138/138 통과: 프리셋 3종 수치, 추가·수정·삭제, 시뮬레이터·회수 개월 계산, 시나리오/가정값 변경, 리셋, D-Day 레이더·`.ics` 구조/줄바꿈/이벤트, 스크립트·경고·체크리스트·복사·TXT, CSV(BOM)·TXT(BOM)·HTML·JSON 내보내기/불러오기, A4 인쇄 미디어·PDF, 새로고침 지속성, 큰 글씨 토글·지속성, 1440/1280/768/390/360px 가로 넘침 0(큰 글씨 360px 포함), 서비스워커 활성·**오프라인 새로고침**, 콘솔/페이지 오류 0, 외부 네트워크 요청 0.
- 라이브(GitHub Pages) 검증 결과는 배포 후 별도 기록합니다.

## 출처 (비교표에 링크 포함, 확인일 2026-12-21)
- 픽클AI: 메가경제 2026-12-15 https://www.megaeconomy.co.kr/news/newsview.php?ncode=1065577046723921 · 서울경제TV 2026-11-03 https://www.sentv.co.kr/article/view/sentv202611030086 · THE VC https://thevc.kr/pickkle
- 모요 https://www.moyoplan.com/ · 알뜰폰허브 https://www.mvnohub.kr/ (KAIT) · 아정당 https://www.ajd.co.kr/ · 스마트초이스 https://www.smartchoice.or.kr/
- Rocket Money https://www.rocketmoney.com/ · Billshark https://www.billshark.com/ · Trim/OneMain MyMoney https://www.onemainmymoney.com/ · Bobby https://www.bobbyapp.co/
- SubTrack https://subtrack.kr/ · LessBuddy https://lessbuddy.com/
- 한국경제TV 2026-12-01(가구당 월평균 정보통신 지출 18.1만원, 최적요금제 고지 의무화) https://www.wowtv.co.kr/NewsCenter/News/Read?articleId=A202612010185
- Serplark 2026-11-30(미국 구독 해지 앱 비교) https://www.serplark.com/blog/best-subscription-cancellation-apps/
