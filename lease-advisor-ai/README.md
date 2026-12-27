# 임대차 프로 자문 (LeaseMaru AI) — `lease-advisor-ai/`

상가·오피스·물류 **임대차 포트폴리오**를 4인 에이전트 워크플로(전략가 → 포트폴리오 분석가 → 갱신 이벤트 매니저 → 관리비(CAM) 감사관)로 점검하고, 갱신·축소·이전·해지 3년 총비용 시뮬레이션과 관리비 증감률 감사, 의사결정 메모(HTML·TXT·CSV·A4 인쇄)를 무료로 제공하는 브라우저 기반 PWA.

- 라이브: `https://a01047442488-oss.github.io/korea-free-hub/lease-advisor-ai/`
- 외부 자산 0건 · 외부 요청 0건 · 입력 자료는 브라우저 `localStorage`(`leasepro.v1`)에만 저장
- PWA: `manifest.webmanifest` · `sw.js`(`leaseproai-shell-v1`) · `icons/`(192/512/apple-touch-icon, Pillow 자체 생성)

## 브랜드 명칭
- 공개 검색(2026-12-20)에서 영문 **“LeasePro AI”** 는 `leaseproai.io`(미국 리싱 통화 컴플라이언스 학습 서비스)와 `leasepro.net`(LeasePro: Rent Manager)에 이미 사용되어 중복 → 영문 서브브랜드를 **LeaseMaru AI** 로 변경(동일 명칭 검색 결과 없음). 한글 제품명 「임대차 프로 자문」은 동일 서비스가 확인되지 않아 유지.

## 기능
1. **4인 에이전트 워크플로 보드** — 단계별 자동 산출물(우선순위·만기 타임라인·통지 기한 메모·CAM 이상 항목), 검토 완료 체크·진행률
2. **포트폴리오 등록기** — 지역·면적·보증금·월세·관리비·만기일·갱신옵션·통지 기한·인테리어 잔여 장부가, 예시 4건 내장, 만기 D-day·통지 기한 자동 계산
3. **시나리오 시뮬레이터** — 갱신·축소·이전·해지 3년 총비용, 인상률 복리·공실 손실·인테리어 상각/손상, 인라인 SVG 막대 차트·항목별 표
4. **관리비(CAM) 정산 감사** — 항목별 전년 대비 증감률, +15% 확인 필요 / +30% 집중 감사 / -15% 급감 확인 자동 표시, 계약서 대조 체크리스트 6항목·상한(CAP) 조항
5. **의사결정 메모·요약서** — HTML/TXT/CSV(UTF-8 BOM) 다운로드, A4 인쇄, 요약 복사(`execCommand('copy')`+폴백)
6. **글로벌·국내 비교 탭** — Basking Advisor, LeaseAccelerator, Occupier, Visual Lease, CoStar REM, CBRE EMS / 알스퀘어, 밸류맵 / 신흥 AI(Leaseta·LeaseArc·LeaseBoss) 공개 기능·가격(미확인 시 ‘공개 미확인’)
7. **#pgGuideBox 접이식 온보딩 안내** · **정직한 면책 안내**(법률·세무·회계 자문 대체 불가, 공인중개사·변호사 검토 권장)

## 파일
- `index.html` — 단일 파일 앱(인라인 CSS/JS/SVG, 외부 CDN·폰트·이미지 0건)
- `manifest.webmanifest`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png`

## 테스트
- 정적 검사(외부 프로토콜/alert/confirm/prompt/navigator.clipboard/개인정보 0건) + Playwright 데스크톱 1440·모바일 390 기능/오프라인/다운로드 검증 완료.
- 참고: 이 도구는 참고용 계산 도구이며 법률·세무·회계·감정평가 자문이 아닙니다.


## v2.0 업그레이드 (2026-12-26)
- 07 임대 운영 데스크(secOps) 추가: 세입자 통합 카드(11-2), 계약서 정보 추출·공실·수납 대조·점검 누락 감지(18-1), 공실·임대 관리 운영 에이전트 패키지(42-5).
- 저장 키: leasepro.ops.tenants.v1 / leasepro.ops.recon.v1 / leasepro.ops.checks.v1 (기존 leasepro.v1 호환 유지).
- sw.js 캐시: leaseproai-shell-v2.

## v2.1 업그레이드 (2026-12-27 · 48회차 ④ — 08 건물 용역·관리비 계약 누수 점검)
- **08 구역(secLeak) 「건물 용역·관리비 계약 누수 점검」 추가**: 경비·청소·엘리베이터·방역·보험·주차·통신·설비 점검 등 계약 항목별 **월 비용·만기일·중복 여부**를 입력하면
  월/연간 합계, **만기 D-Day 경고**(지남·60일 내), 중복 의심 경고, **절감 가능 항목 추천**(분류별 10~20% 가정)을 계산합니다. 표 안에서 바로 수정, CSV 저장, 요약 복사.
- 외부 회계·관리비 시스템 API 미연동. 저장 키: `leaseproai.leak.v1`. sw.js 캐시: `leaseproai-shell-v2.1` (+ reload self-heal).
