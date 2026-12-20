# 커리어자람 AI (CareerJaram Pro) — 전 생애 직업상담·커리어 설계

- 라이브: https://a01047442488-oss.github.io/korea-free-hub/career-counselor-ai/
- 저장소 폴더: `career-counselor-ai/` (단일 `index.html` + `manifest.webmanifest` + `sw.js` + `icons/` 3종)
- PWA 캐시: `careerjaram-shell-v1` · 완전 오프라인 동작 · 외부 자산·추적 0건

## 이름 메모
brief의 제안명 「커리어나침반 AI (CareerCompass Pro)」는 국내외에 같은 이름의 서비스가 다수 확인되어(careercompassai.io, True Colors 'Career Compass Pro', careercompass.fyi 등) 중복을 피해 **「커리어자람 AI (CareerJaram Pro)」**로 제작했습니다. '자람'은 '자라다'의 명사형으로 전 생애 성장·재도약의 뜻을 담았습니다.

## 핵심 기능
1. **전 생애 상담 모드 4종** — 청년 첫 취업 / 직장인 이직·커리어 전환 / 40~60대 재취업·인생 2막 / 창업·프리랜서 탐색
2. **맞춤 직무·역량 진단 마법사** — 경험·강점·일하는 방식(장소·응대·팀·시간)·자격증 선택 → 19개 직무군 TOP 5 점수화, 이유 칩, 인라인 SVG 레이더·막대 차트, 부족 역량 로드맵
3. **자격증·국비지원 가이드** — 고용24 내일배움카드 등 7단계 절차 체크리스트(진행률 저장), 공식 링크 9종. 지원 금액은 단정하지 않고 공식 안내 확인 표기
4. **이력서·자기소개서 구조 빌더** — STAR(상황·과제·행동·결과) 최대 3개, 강점 3줄, 지원 동기 초안 자동 조립, 복사·TXT·인쇄, 예시 채우기
5. **모의 면접 질문 시뮬레이터** — 50문항(11개 분류), 답변 작성, 구체성·수치·직무연관성·태도 4기준 자가 채점(100점)·보완 포인트, 기록 저장
6. **상담 기록·액션플랜** — localStorage 최대 20건, 7일·30일·90일 액션플랜 체크, HTML/TXT/CSV(UTF-8 BOM) 내보내기, 인쇄
7. **접이식 온보딩 카드(`#pgGuideBox`)** — 이 플랫폼은? / 따라 하기 4단계 / 추천 대상 & 꿀팁
8. **정직 면책** — 공인 직업상담사 대면 상담 대체 아님, 취업·자격·창업 결과 보장 아님, 입력은 브라우저에만 저장
9. **접근성** — 글씨 크기 토글(보통/크게, 저장됨), 키보드 탭 이동, 스킵 링크, `prefers-reduced-motion`
10. **글로벌·국내 비교** — Teal, Careerflow, Kickresume, Enhancv, BetterUp, Eightfold AI / 고용24 잡케어, 워크넷·고용24, 사람인, 잡코리아, 원티드, 리카(Reeca)

## 비교 정보 출처 (2026-12-20 조회)
- Teal: https://www.tealhq.com/pricing · https://help.tealhq.com/en/articles/9530153-teal-vs-teal
- Careerflow: https://www.careerflow.ai/premium
- Kickresume: https://www.kickresume.com/en/pricing/
- Enhancv: https://enhancv.com/pricing/ · https://help.enhancv.com/en/articles/1195346-free-and-paid-plans-compared
- BetterUp: https://www.betterup.com/ (개인 플랜 종료 보도: 2026-01-31 신규 판매 종료, 2027-01-31 종료 예정)
- Eightfold AI: https://www.eightfold.ai/ (가격 비공개, 3자 추정치 편차 큼)
- 고용24 잡케어: https://www.work24.go.kr/wk/jc/a/c/1000/jobCareIntroExp.do
- 사람인 스토어: https://www.saramin.co.kr/zf_user/store/official-product (AI 서류합격 코칭 50회권 정가 17,000원, AI 모의면접 5회권 정가 25,000원)
- 리카: https://www.reeca.ai/ (서류 준비 패스 7,900원/14일, 그 외 가격 페이지 표기 확인 안 됨)
- 잡코리아·원티드: 공식 사이트 공개 안내 기준(유료 가격 공개 미확인)

## 품질 점검
- 정적 검사: 외부 자산 0, `alert/confirm/prompt` 0, `navigator.clipboard` 0, `window.open` 0, 개인정보 하드코딩 0, PWA 6/6
- Playwright: 데스크톱(1280) + 모바일(390) 콘솔 오류 0, 가로 스크롤 0, 서비스워커 활성, 오프라인 새로고침, 주요 기능 E2E

## 업데이트
- v1.0 (2026-12-20): 최초 제작·배포
