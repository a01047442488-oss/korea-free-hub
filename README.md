# 다모아0원 무료 플랫폼 · 대한민국 생활 무료 앱 통합 포털 (무료 독립 웹 앱 모음)

수수료 0원·광고비 0원을 목표로 만든 **단독 실행형(standalone) 한국어 웹 앱** 모음입니다. 현재 **1~17위 라이브 플랫폼 17개 + 패밀리 도구 3종(아이템나침반·키워드세공·앱부티크) + 글로벌 K-컬처 5종(소리한글·K-Glow Med & Shop·K-Name Studio·K-Bite Guide·K-Stay Travel) + 브리핑타임즈 1종 + AI 신사업 5종(AI 점원 스튜디오·AI 행정데스크·AI 팀룸·완성본 스튜디오·AI 안전검수 랩) + 신규 웹앱 6종(필지가설계3D·AI 운영관제 스튜디오·보이스샵 빌더·AI 커머스 입점 킷·휴먼사인 안심확인·로컬배송 AI 데스크) + 신규 라이브 웹앱 10종(임대차 프로 자문·임대안심 시뮬레이터·단골메모리 AI·콜아틀리에 설계기·커리어자람 AI·자산아틀리에·보장돋보기·투자결 랩·손끝웰니스·진료첫단추) = 총 47개**가 연결되어 있습니다.
모든 앱은 외부 CDN·외부 스크립트·외부 이미지 요청 없이 **하나의 HTML 파일**로 동작하며, 설치 없이 브라우저에서 바로 열 수 있습니다. 통합 포털은 **설치형 PWA(Progressive Web App)** 로도 동작해 핸드폰 홈 화면에 앱처럼 설치할 수 있습니다.

- **메인 진입점: 「앱부티크 (App Boutique)」** — https://a01047442488-oss.github.io/korea-free-hub/app-boutique/ (개별 실제 라이브 웹앱 46종 + 예시 입점작 5종 = **총 51종** · 전 앱 상세 모달에 플랫폼 설명·활용 방법 3단계·추천 대상 안내 · 12개 언어 i18n(ar RTL 포함) · **51종 전부 + 모달 76px + 히어로 쇼케이스 + 헤더 브랜드 로고 3D 글로시 클레이 아이콘** · 자체 PWA 캐시 `app-boutique-shell-v10`). 2026-12-20부터 **다모아0원과 앱부티크를 앱부티크 하나로 통합**했습니다. 개별 46개 라이브 앱의 URL은 전부 그대로 유지됩니다.
- GitHub Pages 루트 `index.html`(https://a01047442488-oss.github.io/korea-free-hub/)과 `korea-free-hub/index.html`은 **앱부티크로 자동 연결(리디렉트)**됩니다(쿼리스트링 `?lang=en`·해시도 그대로 전달, 수동 「앱부티크 바로 열기 →」 버튼 포함). 이전 다모아0원 허브 HTML은 `archive-damoa0won.html`(루트·`korea-free-hub/` 양쪽)로 백업 보관하며 외부 메뉴에는 노출하지 않습니다.
- 루트 서비스 워커 `sw.js` 캐시 버전을 `damoa0won-redirect-v3`로 올려 구 허브 캐시(`damoa0won-v2`)를 정리하고 리디렉트가 즉시 반영되게 했습니다(앱부티크 자체 PWA `app-boutique-shell-v10`로 갱신).
- PWA: `manifest.webmanifest` · `sw.js` · `icons/`(icon-192, icon-512, icon-maskable-512, apple-touch-icon, favicon)가 루트와 `korea-free-hub/` 폴더에 동기화되어 있습니다.

---

## 1. 폴더 구조

```
web-apps/
├── index.html              # GitHub Pages 루트 → 앱부티크(app-boutique/) 자동 리디렉트 (쿼리스트링·해시 전달)
├── archive-damoa0won.html  # 이전 다모아0원 통합 포털 HTML 백업 (외부 메뉴 비노출 · 안전 보존)
├── manifest.webmanifest    # PWA 매니페스트 (name 다모아0원 무료 플랫폼 · short_name 다모아0원 · display standalone · orientation portrait)
├── sw.js                   # PWA 서비스 워커 (캐시 버전 damoa0won-redirect-v3 · HTML network-first 4초 타임아웃 → 셸 캐시 폴백 · 자산 cache-first)
├── icons/
│   ├── icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png · favicon.ico
├── korea-free-hub/
│   ├── index.html          # 앱부티크(../app-boutique/) 자동 리디렉트 (이전 허브 HTML은 archive-damoa0won.html로 보관 · 비노출)
│   ├── archive-damoa0won.html  # 이전 다모아0원 허브 HTML 백업 (외부 메뉴 비노출 · 안전 보존)
│   ├── manifest.webmanifest · sw.js · icons/   # 허브 폴더에서도 PWA 동작하도록 동기화된 사본
├── dongnaenanoom/
│   └── index.html          # 1위 · 이웃마루 — 포항·경주 특화 무료 직거래·동네생활
├── misik-hanbakwi/
│   └── index.html          # 2위 · 미식한바퀴 v3.0 — 전국 맛집·핫플·명소 & 여행 코스 (박상준님 쪽 최종 리브랜딩·라이브 배포본 통합)
├── matjido365/
│   └── index.html          # (미식한바퀴 v3.0과 동일한 파일 — 이전 폴더명, 허브 2위는 misik-hanbakwi로 연결)
├── barosookbak/
│   └── index.html          # 3위 · 바로숙박 0% v2.1 — 수수료 0% 직거래 숙박 (박상준님 쪽 업그레이드·배포본 통합)
├── jiwonradar/
│   └── index.html          # 4위 · 지원금레이더 — 정부·소상공인 지원사업 매칭
├── ansimmedi24/
│   └── index.html          # 5위 · 안심메디 24 — 야간·휴일 병원·약국 안내
├── pricewatch/
│   └── index.html          # 6위 · 알뜰체크 — 최저가 비교 & 가격 변동 알림
├── freepark/
│   └── index.html          # 7위 · 주차콕 — 전국 무료·공영주차장 & 개방 화장실
├── seniorjob/
│   └── index.html          # 8위 · 다시일터 — 시니어·중장년 맞춤 일자리·부업
├── invitecard/
│   └── index.html          # 9위 · 초대톡 — 무료 모바일 초대장·청첩장·안내장
├── sanjidirect/
│   └── index.html          # 10위 · 산지직통 0% — 로컬 농수산물·반찬 직거래
├── jeongrikok/
│   └── index.html          # 11위 · 정리콕 — 1분 탈퇴/구독 해지 대시보드
├── pointradar/
│   └── index.html          # 12위 · 출석·포인트 레이더 — 출석 루틴·소멸 포인트·구매확정 체크
├── localtrial/
│   └── index.html          # 13위 · 로컬 체험단 0% — 포항·경주 무료 체험단
├── dailyfun/
│   └── index.html          # 14위 · 오늘의 운세·타로 — 3장 타로·운세·커피·여행 성향 테스트 (카페 테이블 QR)
├── silsoncheck/
│   └── index.html          # 15위 · 실손 청구 체크 — 보험·실손 청구 서류·숨은 보험금 조회
├── safehome/
│   └── index.html          # 16위 · 청약·전세안심 레이더 — 전세 안전 체크·전세가율 계산
├── lifetools/
│   └── index.html          # 17위 · 인스타→지도·음력 변환 — 인스타→카카오맵·음력 생신 양력 변환 & .ics
├── item-compass/
│   ├── index.html          # 패밀리 도구 · 아이템나침반 — 검색·트렌드 기반 사업 아이템·키워드 발굴 (첫 1개월·유입 100명 무료 오픈)
│   ├── css/style.css · js/app.js · data/keywords.json · data/keywords.js
├── keyword-segong/
│   └── index.html          # 패밀리 도구 · 키워드세공 — 네이버·구글 가성비 키워드·해시태그 발굴 (초기 무료 오픈 · 참고 추정치)
├── app-boutique/
│   ├── index.html          # 패밀리 도구 · 앱부티크 (App Boutique) — 웹으로 열고, 손안에 설치하는 프리미엄 웹앱 부티크 (1단계 오픈 · PWA 설치 지원 · 결제 기능은 2단계 예정)
│   ├── manifest.webmanifest · sw.js · icons/   # 앱부티크 자체 PWA (캐시 app-boutique-shell-v10 · scope ./)
├── sorihangul/
│   ├── index.html          # 글로벌 K-컬처 · 소리한글 (SoriHangul) — 노래로 배우는 한국어 (오리지널 학습 노래 10곡 · EN/한국어 PWA)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 sorihangul-shell-v1 · scope ./)
├── kbeauty-med/
│   ├── index.html          # 글로벌 K-컬처 · K-Glow Med & Shop — K-뷰티·K-의료관광·K-쇼핑 가이드 (EN/한국어 PWA)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 kglowmed-shell-v1 · scope ./)
├── kname-studio/
│   ├── index.html · app.js · data.js · styles.css   # 글로벌 K-컬처 · K-Name Studio — 한국어 이름 추천·네임카드 PNG·12지신 띠 테스트 (EN/한국어 PWA)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 knamestudio-shell-v1 · scope ./)
├── kcafe-recipes/
│   ├── index.html          # 글로벌 K-컬처 · K-Bite Guide — K-카페 주문 빌더(마초마린 최상단 고정)·편의점 꿀조합 8선·K-간식 레시피 (EN/한국어 PWA)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 kbiteguide-shell-v1 · scope ./)
├── kstay-travel/
│   ├── index.html          # 글로벌 K-컬처 · K-Stay Travel — 전국 7개 권역 명소 65곳·추천 코스 14개·교통 가이드(경주 보문채펜션 최상단 고정 · EN/한국어 PWA)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 kstaytravel-shell-v1 · scope ./)
├── briefing-times/
│   ├── index.html          # 패밀리 도구 · 브리핑타임즈 (Briefing Times) — 1인 디지털 신문사 · 듣는 3분 뉴스 브리핑 방송국 (창간호 10편 · 자체 요약·해설 + 원문 출처 · PWA)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 briefing-times-shell-v1 · scope ./)
├── paldo-misik/
│   └── index.html          # (기존 파일 · 건드리지 않음)
├── ai-clerk/
│   ├── index.html          # AI 신사업 · AI 점원 스튜디오 (AI Clerk Studio) — 6개 업종 × 대화 시나리오 20종 · 라이브 시뮬레이터 · ROI·구독 견적 · 연동 체크리스트 12항목
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 aiclerk-shell-v1 · scope ./)
├── ai-bizdesk/
│   ├── index.html          # AI 신사업 · AI 행정데스크 (AI BizDesk) — 카톡식 행정 비서 10주제 · 문서 생성기 4종 · 세무·행정 D-Day 캘린더 15건
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 aibizdesk-shell-v1 · scope ./)
├── ai-teamroom/
│   ├── index.html          # AI 신사업 · AI 팀룸 (AI TeamRoom) — 7개 업종 × AI 직원 11명(77역할) · 50개 반복 업무 템플릿 · 주간 루틴표·절감 시뮬레이터
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 aiteamroom-shell-v1 · scope ./)
├── finishpack-studio/
│   ├── index.html          # AI 신사업 · 완성본 스튜디오 (FinishPack Studio) — 1회 입력으로 브랜드 소개서·랜딩 .html·홍보 글 3종·포스터 PNG 3테마·GEO FAQ/llms.txt
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 finishpack-shell-v1 · scope ./)
├── ai-safety-lab/
│   ├── index.html          # AI 신사업 · AI 안전검수 랩 (AI Safety Lab) — 출시 전 안전·신뢰 30항목 자가진단 · 고위험 시나리오 8종 · HTML/TXT/JSON 진단 리포트
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 aisafetylab-shell-v1 · scope ./)
├── pilji-studio-3d/
│   ├── index.html          # 신규 · 필지가설계3D (Pilji Sketch 3D) — 용도지역 21종 건폐율·용적률·일조권 계산 · 360° 3D 가설계 · 시나리오 A/B/C · PNG·A4 리포트
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 piljistudio3d-shell-v1 · scope ./)
├── ai-ops-guard/
│   ├── index.html          # 신규 · AI 운영관제 스튜디오 (AI Ops Guard) — 6개 업종 × 36칸 권한 매트릭스 · 예산 차단 시뮬레이터 · 정책서 · 글로벌 5곳 비교
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 aiopsguard-shell-v1 · scope ./)
├── voice-shop-builder/
│   ├── index.html          # 신규 · 보이스샵 빌더 (VoiceShop Builder) — 말·글 한 줄 → 모바일 매장 웹앱 · 업종 5종·테마 4종 · 독립 HTML
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 voiceshop-shell-v1 · scope ./)
├── agentic-commerce-kit/
│   ├── index.html          # 신규 · AI 커머스 입점 킷 (Agentic Commerce Kit) — 글로벌 8곳 지도 · 준비도 20항목 · JSON-LD/llms.txt/정책 · 상품 피드 CSV
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 agenticcomm-shell-v1 · scope ./)
├── human-verify-desk/
│   ├── index.html          # 신규 · 휴먼사인 안심확인 (HumanSign Desk) — 위험도 점수 · 적응형 질문 9문항 · 서명 캔버스 · 확인 기록서
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 humansign-shell-v1 · scope ./)
├── local-logistics-ai/
│   ├── index.html          # 신규 · 로컬배송 AI 데스크 (LocalFlow Desk) — 배송 예외 보드 4업종·6유형 · 응대 대본 · 기록부 CSV · 절감 시뮬레이터
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 localflow-shell-v1 · scope ./)
├── lease-advisor-ai/
│   ├── index.html          # 신규 라이브 · 임대차 프로 자문 (LeaseMaru AI) — 상가·오피스 임대차 포트폴리오 4인 에이전트 워크플로 · 3년 총비용 시뮬레이터 · 관리비 감사 · 의사결정 메모
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 leaseproai-shell-v1 · scope ./)
├── rent-shield-ai/
│   ├── index.html          # 신규 라이브 · 임대안심 시뮬레이터 (AnsimRent Sim) — 월세 보증·임대인 보호 조건 비교 · 위험 점수·보증료·필요 서류 시뮬레이터
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 rentshield-shell-v1 · scope ./)
├── customer-memory-ai/
│   ├── index.html          # 신규 라이브 · 단골메모리 AI — 단골 고객 기억 카드·상담 메모 5칸 정리·상황별 응대 문구 (로컬 저장)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 keeptone-shell-v1 · scope ./)
├── agent-phone-desk/
│   ├── index.html          # 신규 라이브 · 콜아틀리에 설계기 (Call Atelier Studio) — 5업종 9단계 AI 전화 응대 플로우·대본 · 가상 전화 시뮬레이터
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 agentphone-shell-v1 · scope ./)
├── career-counselor-ai/
│   ├── index.html          # 신규 라이브 · 커리어자람 AI (CareerJaram Pro) — 전 생애 직업상담 4모드 · 직무·역량 진단 · 이력서·모의 면접 워크북
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 careerjaram-shell-v1 · scope ./)
├── asset-atelier/
│   ├── index.html          # 신규 라이브 · 자산아틀리에 (Asset Atelier) — 6대 재무영역 100점 자가진단 · 3층 연금 · 인생 목표 · 7대 자격증 로드맵
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 assetatelier-shell-v1 · scope ./)
├── insurance-check-pro/
│   ├── index.html          # 신규 라이브 · 보장돋보기 (CoverLoupe) — 보험 보장 중복·누락 셀프 점검 · 해지 전 체크리스트 · 상담 질문 (특정 상품 권유 없음)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 covercheck-shell-v1 · scope ./)
├── invest-edu-lab/
│   ├── index.html          # 신규 라이브 · 투자결 랩 (InvestGyeol Lab) — 복리·분산투자·변동성 학습 시뮬레이터 · 투자 원칙 노트 (종목 추천·수익 보장 없음)
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 investgyeol-shell-v1 · scope ./)
├── hand-wellness-guide/
│   ├── index.html          # 신규 라이브 · 손끝웰니스 (HandWell Care) — 16포인트 SVG 손 지도 · 5분 셀프케어 루틴 6종 · 비의료 웰니스 기록장
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 handwell-shell-v1 · scope ./)
├── health-info-guide/
│   ├── index.html          # 신규 라이브 · 진료첫단추 (GwaGuide KR) — 10부위·60증상 진료과 길잡이 · 16개 응급 레드플래그 · 1분 문진 준비표
│   ├── manifest.webmanifest · sw.js · icons/   # 자체 PWA (캐시 careroute-shell-v2 · scope ./)
├── db-schema.json          # 47개 플랫폼(앱 17종 + 패밀리 도구 3종 + 글로벌 K-컬처 5종 + 브리핑타임즈 1종 + AI 신사업 5종 + 신규 웹앱 6종 + 신규 라이브 웹앱 10종) localStorage 키 · Google Sheets/Drive 매핑 스키마 문서 (schemaVersion 3.4.0 · appCount 47 · pwa 정보)
└── README.md               # 이 문서
```

> 참고: 허브의 DB 표·내보내기 기능은 `korea-free-hub-db/`라는 Google Drive 폴더 이름을 설계 예시로 사용합니다. 실제 Drive 동기화(3~4단계)는 **설계 예정**이며 아직 구현되지 않았습니다.

---

## 2. 앱별 소개

| 순위 | 앱 이름 | 폴더 | 상태 | 핵심 기능 |
|---|---|---|---|---|
| 1위 | **이웃마루** · 포항·경주 특화 무료 직거래·동네생활 | `dongnaenanoom/` | 라이브 · 풀 기능 (예시 데이터 시연) | 포항·경주 51개 전 읍·면·동 선택, 홈(중고·나눔, 0원 나눔, 매너온도, 찜, 채팅 문구 생성), 동네생활(질문·맛집정보·취미·모임·분실·실종·동네소식 + 글쓰기), 동네가게(마초마린 카페 인증 + 예시 가게), 내 활동(나눔 글쓰기 실시간 미리보기, 찜, 내 글 인라인 삭제 확인) |
| 2위 | **미식한바퀴 v3.0** · 전국 맛집·핫플·명소 & 여행 코스 | `misik-hanbakwi/` | v3.0 최종 리브랜딩·라이브 배포본 통합 · 미리보기 연결 | 전국 32곳 맛집·핫플·명소, 추천 여행 코스 7선, 마초마린 카페 대문, 나만의 코스(찜·방문·무료 등록). 라이브 배포본: https://sangjun-park-psj.github.io/misik-hanbakwi/ |
| 3위 | **바로숙박 0% v2.1** · 수수료 0% 직거래 숙박 | `barosookbak/` | v2.1 업그레이드·배포본 통합 완료 (라이브 배포 주소와 동일 버전) | 통합 검색·3개월 예약 달력·필터·객실 선택·15% 수수료 비교·무료 숙소 등록·수수료 절약 계산기·찜/문의 저장. 라이브 배포본: https://sangjun-park-psj.github.io/barosukbak/ |
| 4위 | **지원금레이더** · 정부·소상공인 지원사업 매칭 | `jiwonradar/` | 라이브 · 풀 기능 (안내 예시 데이터) · **고수요 환급금·장려금 바로가기 추가** | 대상 유형·지역·관심 분야 매칭, 안내 예시 사업 12개, 공식 포털 5곳(기업마당·소상공인24·정부24·복지로·K-Startup) 링크, **「고수요 환급금·장려금 바로가기」 5곳**(정부24 혜택알리미 `plus.gov.kr/portal/benefitV2/` · 근로·자녀장려금 `hometax.go.kr` · 정부24 미환급금 `gov.kr` · 건강보험료·병원비 환급 `nhis.or.kr` · 소상공인24 `sbiz24.kr`), 관심 공고, 신청 전 체크리스트·마감 메모 |
| 5위 | **안심메디 24** · 야간·휴일 병원·약국 안내 | `ansimmedi24/` | 라이브 · 풀 기능 (예시 안내 데이터) | 지역·상황 필터(야간진료·휴일진료·응급실·소아과·당번약국·치과), 119·129·E-Gen·휴일지킴이약국 바로 연결, 즐겨찾기, 상비약 체크리스트·가족 응급 메모, 응급 대처 가이드 |
| 6위 | **알뜰체크 v2.0** · 최저가 비교 & 가격 변동 알림 | `pricewatch/` | 라이브 · **v2.0 월드클래스** (예시 가격 데이터) | 카테고리 6종 필터, 예시 최저가 상품 10선(최저가 vs 평균가 막대·절약률), **상세 모달의 인라인 SVG 가격 추이 차트(3개월/6개월/1년 토글 · 역대 최저가·평균가·현재가 도트)**, **구매 타이밍 판정 배지(지금 살 타이밍/조금 대기/관망)**, **단위가격 자동 비교 계산기(100g/100mL/1개당 진짜 싼 쪽 판정 · 예시 3종)**, 목표 가격 알림 등록·절약 계산·인라인 삭제, 찜, 다나와·에누리·오피넷 바로가기 |
| 7위 | **주차콕 v2.0** · 전국 무료·공영주차장 & 개방 화장실 | `freepark/` | 라이브 · **v2.0 월드클래스** (예시·참고 안내) | 유형 4종·지역 7곳 필터, 참고 카드 12곳, 상세 시트·카카오맵 검색 링크, **실시간 혼잡도 참고 배지(여유/보통/혼잡 — 탭해서 내 메모로 저장)**, **주차 시간·예상 요금 시뮬레이터(입차~출차·평일/주말 토글)**, **내 주차 위치·기둥 번호 메모(`fp_parkmemo`, 경과 타이머·인라인 비우기 확인)**, **빠른 조건 4종(야간무료·주말무료·개방화장실·전기차급속)**, 이웃 제보 등록·인라인 삭제, 찜 |
| 8위 | **다시일터 v2.0** · 시니어·중장년 맞춤 일자리·부업 | `seniorjob/` | 라이브 · **v2.0 월드클래스** (예시 구인 데이터) | 큰 글씨(본문 18px) 기본 + 상단 **글씨 크기 조절(가/가+/가++)**, 카테고리 6종·지역 9곳 필터, 예시 구인 10선, **1분 맞춤 일자리 추천 마법사(요일·시간대·업종·지역 → 매칭 점수 순 정렬)**, **안심 일자리 체크리스트(6항목)**, **내 간편 이력·자기소개 메모 카드(`sj_profile`) + 지원 문구 자동 완성 & 전체 선택**, 문의 문구 전체 선택, 무료 구인 등록·미리보기·인라인 삭제, 찜, 워크넷·고용24·노인일자리여기·서울시50플러스 |
| 9위 | **초대톡 v2.0** · 무료 모바일 초대장·청첩장·안내장 | `invitecard/` | 라이브 · **v2.0 월드클래스** (카페 오픈 예시 초대장 기본 제공) | 행사 템플릿 5종·테마 5종, 실시간 모바일 카드 미리보기, **고급 봉투 열기(Envelope Reveal) 미리보기 애니메이션 토글**, **D-Day 자동 카운트다운**, **식순·타임라인 편집(최대 5개) + 오시는 길 카카오맵 검색 링크**, **RSVP 참석 여부 & 축하 방명록 보드(`ic_rsvp_<id>` 데모)**, **`.ics` 캘린더 파일 원탭 내려받기** + HTML 파일 내려받기(Blob) 유지, 초대장 저장·불러오기·인라인 삭제, 문구 전체 선택 |
| 10위 | **산지직통 0% v2.0** · 로컬 농수산물·반찬 직거래 | `sanjidirect/` | 라이브 · **v2.0 월드클래스** (예시 상품 데이터) | 카테고리 7종·지역 7곳 필터, 예시 상품 10선, **1~12월 제철 수확 캘린더 바(월 선택 시 제철 상품만)**, **생산자 스토리 & 직송 투명 가격 3단 비교표(직거래 vs 직거래몰 수수료 vs 도소매 마진 45% 가정 + 절약 막대)**, **공동구매·묶음 할인 게이지**, **제철 꾸러미 담기 시뮬레이터(합계·무료배송 3만 원 기준·수수료 0% 절약 합계·주문 문구)**, 수수료 0% vs 12~15% 가정 절약 비교, 주문·문의 문구 전체 선택, 찜, 무료 판매자 등록, 수수료 절약 계산기 |
| 11위 | **정리콕** · 1분 탈퇴·구독 해지 대시보드 | `jeongrikok/` | 라이브 · 신규 (참고 예시 이용료) · 검색 수요 49만명+ | 카테고리 5종(포털·SNS·쇼핑·배달·OTT·콘텐츠·통신·멤버십·금융·기타) **서비스 26곳** 공식 관리 페이지 링크·난이도 배지·단계별 해지 가이드 모달, 검색, 내 정리 체크리스트(미정/해지 예정/해지 완료, `jk_state_`), 월·연 절약 계산기 + 추가 절약 시뮬레이션, 내 서비스 직접 추가·삭제(`jk_custom_`), 공식 조회 링크(어카운트인포·페이인포·카드포인트 통합조회·스마트초이스) |
| 12위 | **출석·포인트 레이더** · 매일 출석 루틴·소멸 포인트·구매확정 체크 | `pointradar/` | 라이브 · 신규 (예시·가정치) · 검색 수요 37만명+ | 날짜(`YYYY-MM-DD`) 기준 자동 초기화 **출석 루틴 6개** + 연속 출석일(`pr_att_`, `pr_streak_`)·커스텀 루틴 추가, 소멸 예정 포인트·통신사 혜택 D-Day 목록(`pr_point_`, 예시 항목 버튼), 통신사 장기혜택 점검표(`pr_carrier_`, `pr_carrier_est`), 쇼핑 플랫폼 8곳 구매확정 체크(`pr_buy_`), 공식 통합조회 링크(카드포인트 통합조회·어카운트인포·페이인포·스마트초이스·통신사 3사), **연간 예상 회수 포인트 위젯** |
| 13위 | **로컬 체험단 0%** · 포항·경주 무료 체험단 | `localtrial/` | 라이브 · 신규 (대표 파트너 공개 정보 + 예시 카드) · 검색 수요 11만명+ | **마초마린 카페·경주 보문채펜션 대표 카드**(공개 정보, 체험단 모집은 "모집 준비 중 · 예시 안내"로 명확히 표기), 예시 카드 6개, 카테고리 4종·지역 3곳 필터, 사장님 모집 공고 미리보기 등록·삭제(`lt_recruit_`), 내 체험 신청·리뷰 마감 D-Day 트래커·리뷰 완료 체크(`lt_apply_`), 체험단 플랫폼 가이드(레뷰 `revu.net`·체험뷰 `chvu.co.kr`·서울오빠 `seoulouba.co.kr`) |
| 14위 | **오늘의 운세·타로** · 카페 테이블 QR용 재미 앱 | `dailyfun/` | 라이브 · 신규 (재미로 보는 참고용) · 검색 수요 4.8만명+ | CSS 3D 애니메이션 **오늘의 3장 타로 뽑기**(카드 6장 중 3장 선택, 12종 타로 아키타입·역할별 리딩), **생년월일+오늘 날짜 결정적 시드 오늘의 운세**(같은 날 같은 결과, 행운 색·숫자·추천 카페 메뉴 7종·여행 무드 7종·4가지 점수 막대), **5문항 커피·여행 성향 테스트**(진행률 바, 4아키타입 결과 카드, 공유 문구 전체 선택 도우미), 비강매성 마초마린·이웃마루·미식한바퀴 소개 배너 (localStorage 저장 없음) |
| 15위 | **실손 청구 체크** · 보험·실손 청구 서류·숨은 보험금 조회 | `silsoncheck/` | 라이브 · 신규 (일반 참고 정보) · 검색 수요 3.7만명+ | **진료 유형 4종**(통원 진료·약국 처방·입원·수술·특약) 서류 체크리스트 27항목 + 진행률(`sc_doc_`), 숨은 보험금 공식 조회 링크(내보험찾아줌 `cont.insure.or.kr`·생명보험협회 `klia.or.kr`·손해보험협회 `knia.or.kr`·국민건강보험공단 `nhis.or.kr`·정부24), **주요 보험사 고객센터 8곳**(공개 자료 기준 번호·홈페이지·검색·기록에 쓰기), **내 청구 기록장**(`sc_claim_`, 상태 변경·총 청구/지급 완료/진행 중 합계), **안심메디 24 교차 링크** |
| 16위 | **청약·전세안심 레이더** · 청약·전세 계약 전 안전 체크·전세가율 계산 | `safehome/` | 라이브 · 신규 (일반 참고 정보) · 검색 수요 2.8만명+ | **전세·월세 3단계 안전 체크리스트 23항목**(계약 전·계약 당일·잔금/입주 후, 등기부등본·건축물대장·선순위 근저당·임대인 체납·전세보증보험·확정일자, `sh_check_`), **전세가율 & 안전 한도 간이 계산기**(전세가율·총부담 비율·80% 기준 안전 한도·여유, 양호/주의/위험 배지), **집 후보 비교 노트**(`sh_house_`, 계산기로 불러오기·안전순 정렬), 공식 링크(청약홈 `applyhome.co.kr`·LH청약플러스 `apply.lh.go.kr`·인터넷등기소 `iros.go.kr`·정부24 `gov.kr`·실거래가 `rt.molit.go.kr`·HUG `khug.or.kr`) |
| 17위 | **인스타→지도·음력 변환** · 인스타→카카오맵·음력 생신 양력 변환 | `lifetools/` | 라이브 · 신규 · 검색 수요 4.3만명+ | **Tab A**: 인스타·메모 목록 붙여넣기 → 번호·기호·해시태그 정리·중복 제거 → **카카오맵·네이버지도 검색 링크** 자동 생성, 포항·경주 샘플 10곳, 저장(`lt_place_`)·방문 완료 체크(`lt_visit_`)·삭제. **Tab B**: **음력→양력 변환**(1900~2049년 한국천문연구원 음양력 기반 내장 표, 윤달 지원, 2026~2030년 변환표, 범위 밖은 추측 없이 안내), 태어난 해 양력 생일, 다음 생신 D-Day, 가족 생신 저장(`lt_lunar_`), **`.ics` 캘린더 파일 내려받기**, 미식한바퀴·초대톡 교차 링크 |
| 패밀리 도구 | **아이템나침반** · 검색·트렌드 기반 사업 아이템·키워드 발굴 | `item-compass/` | 라이브 · NEW · 첫 1개월·유입 100명 무료 오픈 (프로 월 3,900원 / 연 월 2,900원 예정 · 결제 기능 없음) | 키워드 검색 → **기회점수**(√(수요×(100−경쟁)) 참고 점수)와 판정(60점 이상 지금 들어가도 되는 키워드 / 45~59 틈새 공략 / 45 미만 피해야 할 키워드), 내장 키워드 166개·10개 카테고리 필터·정렬(`data/keywords.json`·`data/keywords.js`), 북마크(`itemcompass.v1.bookmarks`·무료 10개 제한), 4단계 실행 로드맵(`itemcompass.v1.roadmaps`), 키워드 알림 미리보기(`itemcompass.v1.alerts`), 단어 구조 기반 수요·경쟁 지표는 참고용 예시 데이터 |
| 패밀리 도구 | **키워드세공** · 네이버·구글 가성비 키워드·해시태그 발굴 | `keyword-segong/` | 라이브 · NEW · 초기 무료 오픈 (참고 추정치) | 대표 키워드 하나로 지역·상황·의도·계절을 쪼갠 **변형 키워드 30~50개 이상**, 네이버 블로그·스마트스토어·인스타그램 **해시태그**, 구글·유튜브 **롱테일 제목 아이디어** 조합, 보관함 저장(`keywordSegong.v1`의 `saved`·`sets`)과 UTF-8 BOM CSV 내려받기. 구체성·틈새도 점수와 예상 광고 경쟁 완화 수준은 단어 구조 기반 참고 추정치 |
| 패밀리 도구 | **앱부티크 (App Boutique)** · 웹으로 열고, 손안에 설치하는 프리미엄 웹앱 부티크 | `app-boutique/` | 1단계 오픈 · PWA 설치 지원 (결제 기능은 2단계 예정 · 예시 데이터) | 개별 실제 라이브 웹앱 46종 + 예시 입점작 5종 = **큐레이션 51종**(카테고리·구분(실제 라이브만/예시 입점작만)·PWA 준비도·정렬·**12개 언어 i18n(en·ja·zh-CN·zh-TW·es·fr·de·vi·th·id·ar, RTL ar)**), **전 앱 상세 모달에 ① 플랫폼 설명(이 플랫폼은?) ② 활용 방법 3단계(이렇게 활용해 보세요) ③ 추천 대상(이런 분께 추천해요)** 안내, 상세 모달(라이브 앱 열기 링크·업그레이드 참고 링크), 입점 등록 센터(`appboutique.v1.submissions`, 로컬 저장·CSV/JSON 내보내기), PWA 준비도 6항목 체크, 수수료 계산기, 찜(`appboutique.v1.wishlist`), 자체 PWA(manifest·`sw.js` 캐시 `app-boutique-shell-v10`·icons), **51종 전부+상세 모달 76px+히어로 쇼케이스+헤더·푸터 브랜드 로고 3D 글로시 클레이 아이콘**과 📲 앱 설치 안내 |
| 글로벌 K-컬처 | **소리한글 (SoriHangul)** · 노래로 배우는 한국어 | `sorihangul/` | 라이브 · NEW · EN/한국어 · PWA 6/6 | 입문·초급·중급·심화 4단계 **오리지널 학습 노래 10곡**(저작권 0% 자체 제작 멜로디·가사), 가라오케 싱어롱(한 줄 반복·악기 선택), 핵심 단어·문법, 미니 퀴즈, 한글 자모 소리판. 외부 음원 0건(Web Audio API 합성), 오프라인 지원 |
| 글로벌 K-컬처 | **K-Glow Med & Shop** · K-뷰티·K-의료관광·K-쇼핑 가이드 | `kbeauty-med/` | 라이브 · NEW · EN/한국어 · PWA 6/6 | 피부 타입별 스킨케어 루틴 빌더, 화장품 성분 한↔영 사전 30종과 궁합 가이드, K-의료관광 안전 체크리스트, 면세·텍스리펀드·예산 계산기, 병원·약국 큰 글씨 회화 카드, 한국 의류·신발 사이즈 변환기, K-쇼핑 체크리스트 |
| 글로벌 K-컬처 | **K-Name Studio** · 한국어 이름 추천·네임카드 PNG·12지신 띠 테스트 | `kname-studio/` | 라이브 · NEW · EN/한국어 · PWA 6/6 | 발음·성격 기반 한국어 이름 3개 추천, 1080×1350 네임카드 PNG 3테마 저장, 12지신 띠 재미 테스트, 한글 발음 표기 변환기, 내 이름함. 회원가입 없이 기기 안에서만 동작 |
| 글로벌 K-컬처 | **K-Bite Guide** · K-카페 주문 빌더·편의점 꿀조합 8선·K-간식 레시피 | `kcafe-recipes/` | 라이브 · NEW · EN/한국어 · PWA 6/6 | K-카페 주문 빌더와 큰 글씨 주문 카드(**마초마린 카페 최상단 고정**), 편의점 꿀조합 8선, 집에서 만드는 K-간식 레시피 6선, 실시간 단위 변환기, 저장 레시피·장보기 체크리스트 |
| 글로벌 K-컬처 | **K-Stay Travel** · K-관광·숙소·여행 가이드 | `kstay-travel/` | 라이브 · NEW · EN/한국어 · PWA 6/6 | 서울·부산·경주·포항·제주·강원·전주 7개 권역 대표 명소 65곳과 추천 코스 14개, 숙박 유형 6가지 비교·예약 체크리스트, 교통 Survival Guide, 큰 글씨 회화 카드 10개, 내 여행 플래너. **경주 보문채펜션 최상단 고정 추천** |
| 패밀리 도구 | **브리핑타임즈 (Briefing Times)** · 1인 디지털 신문사 · 듣는 3분 뉴스 브리핑 방송국 | `briefing-times/` | 라이브 · NEW(창간호 제1호) · PWA 6/6 | 모던 정론지 브로드시트, **창간호 검증 기사 10편**(AI·신사업 2·커머스·정책 4·글로벌 4 — 자체 요약·해설 + 원문 출처 링크), **ON AIR 듣는 3분 뉴스 브리핑**(Web Speech API 한국어 낭독·재생/일시정지/이전/다음/배속 0.9·1.0·1.2·1.5x·진행률·대본 전문·한국어 음성 없으면 대본 읽기 모드로 전환), 기사 리더 모달·핵심 3줄 요약·이 기사 듣기·링크 복사(자동 복사 차단 시 길게 눌러 복사 안내), 스크랩 보관함(`briefingtimes.v1.saved`), 키워드 검색, 다크/라이트 대비(밝은 기본값), 📲 앱 설치 안내. **독립 1인 디지털 미디어 · 창간 시범판(정식 인터넷신문사업자 등록 전) · 기사 원문은 출처 링크 참조** 명시 |
| AI 신사업 | **AI 점원 스튜디오 (AI Clerk Studio)** · 소상공인·카페·펜션·스마트스토어 AI 응대 설계 | `ai-clerk/` | 라이브 · NEW · 무료 · PWA 6/6 S등급 | 6개 업종 × 대화 시나리오 20종과 카톡 채널·웹 채팅 스크립트, 라이브 대화 시뮬레이터, 도입 ROI·구독 견적 계산기, 실전 연동 체크리스트 12항목. |
| AI 신사업 | **AI 행정데스크 (AI BizDesk)** · 1인 창업·소상공인·공인중개사 행정 비서 | `ai-bizdesk/` | 라이브 · NEW · 무료 · PWA 6/6 S등급 | 카톡식 행정 비서 10주제(사업자등록·부가세·종합소득세·지원금 등), 문서 생성기 4종(특약·보증금 승계·지원사업·문자), 세무·행정 D-Day 캘린더 15건. |
| AI 신사업 | **AI 팀룸 (AI TeamRoom)** · 소상공인·1인 창업자 AI 직원 팀 빌더 | `ai-teamroom/` | 라이브 · NEW · 무료 · PWA 6/6 S등급 | 7개 업종 × AI 직원 11명(77역할) 자동 편성, 50개 반복 업무 템플릿, 바로 붙여 넣는 실전 프롬프트, 주간 루틴표·월 절감 시간·가치 시뮬레이터. |
| AI 신사업 | **완성본 스튜디오 (FinishPack Studio)** · 사장님 가게 완성본 5종 무료 제작팩 | `finishpack-studio/` | 라이브 · NEW · 무료 · PWA 6/6 S등급 | 1회 입력으로 브랜드 소개서·슬로건 3안, 미니 랜딩 `.html`, 홍보 글 3종, 1080×1350 포스터 PNG 3테마, GEO FAQ·llms.txt 완성. 외주 견적 비교 계산기·보관함. |
| AI 신사업 | **AI 안전검수 랩 (AI Safety Lab)** · AI 에이전트 출시 전 안전·신뢰 자가진단 | `ai-safety-lab/` | 라이브 · NEW · 무료 · PWA 6/6 S등급 | 출시 전 안전·신뢰 30항목 자가진단(100점·등급·TOP 5), 고위험 시나리오 모의 테스트 8종과 가드레일 문구, HTML/TXT/JSON 진단 리포트. |
| 신규 웹앱 | **필지가설계3D (Pilji Sketch 3D)** · 토지·건축 3D 가설계 스튜디오 | `pilji-studio-3d/` | 라이브 · NEW · 무료 · 부동산·중개 · PWA 6/6 S등급 | 토지 용도지역 21종 법정 건폐율·용적률·일조권 사선 제한 자동 계산, 360° 3D 입체 가설계(카페·주택·펜션·근린·다가구·상가주택), 시나리오 A/B/C 비교, 평당 공사비 시뮬레이터, 조감도 PNG & A4 HTML 리포트. 자체 PWA 캐시 `piljistudio3d-shell-v1`. |
| 신규 웹앱 | **AI 운영관제 스튜디오 (AI Ops Guard)** · AI 에이전트 권한·예산·승인 정책 설계 | `ai-ops-guard/` | 라이브 · NEW · 무료 · 마케팅·도구 · PWA 6/6 S등급 | 6개 업종 × 36칸 권한 매트릭스(자율 실행·사람 승인·절대 금지), 일·월·건당 예산 차단 시뮬레이터, 정책서(MD·JSON·TXT), 글로벌 5곳 비교. 자체 PWA 캐시 `aiopsguard-shell-v1`. |
| 신규 웹앱 | **보이스샵 빌더 (VoiceShop Builder)** · 말 한 줄로 만드는 내 가게 웹앱 | `voice-shop-builder/` | 라이브 · NEW · 무료 · 매장·카페 · PWA 6/6 S등급 | 말·글 한 줄 → 모바일 매장 웹앱 즉시 완성, 업종 프리셋 5종·컬러 테마 4종, 외부 요청 0 독립 `.html` 매장 페이지 다운로드, 글로벌 5곳 비교. 자체 PWA 캐시 `voiceshop-shell-v1`. |
| 신규 웹앱 | **AI 커머스 입점 킷 (Agentic Commerce Kit)** · AI 쇼핑 입점 준비 도구 | `agentic-commerce-kit/` | 라이브 · NEW · 무료 · 마케팅·도구 · PWA 6/6 S등급 | 글로벌 8곳 에이전틱 커머스 지도, 입점 준비도 20항목 진단(100점·TOP 5), JSON-LD·`llms.txt`·정책 초안 3종 자동 생성, 상품 피드 CSV(UTF-8 BOM) 빌더. 자체 PWA 캐시 `agenticcomm-shell-v1`. |
| 신규 웹앱 | **휴먼사인 안심확인 (HumanSign Desk)** · 큰 거래 전 본인 의사 확인·기록 | `human-verify-desk/` | 라이브 · NEW · 무료 · 부동산·중개 · PWA 6/6 S등급 | 6개 업종 고위험 거래 프리셋, 위험도 점수·적응형 확인 질문 9문항, 서명 캔버스, 1회용 확인 기록서(HTML·TXT·JSON), 글로벌 7곳 비교. 자체 PWA 캐시 `humansign-shell-v1`. |
| 신규 웹앱 | **로컬배송 AI 데스크 (LocalFlow Desk)** · 배송 예외 정리·응대 문구·기록부 | `local-logistics-ai/` | 라이브 · NEW · 무료 · 매장·카페 · PWA 6/6 S등급 | 4개 업종 6종 배송 예외 보드, 문자/이메일/전화 대본 자동 생성, CSV(BOM)/JSON 기록부, 절감 시뮬레이터, 글로벌 6곳 비교. 자체 PWA 캐시 `localflow-shell-v1`. |
| 신규 라이브 | **임대차 프로 자문 (LeaseMaru AI)** · 상가·오피스 임대차 포트폴리오·만기·리스크 자문(정보 정리) 시뮬레이터 | `lease-advisor-ai/` | 라이브 · NEW · 무료 · 부동산·중개 · PWA 6/6 S등급 | 4인 에이전트 워크플로, 만기 D-day·통지 기한, 갱신·축소·이전·해지 3년 총비용, 관리비 감사, 의사결정 메모(HTML·TXT·CSV·A4) |
| 신규 라이브 | **임대안심 시뮬레이터 (AnsimRent Sim)** · 월세 보증·임대인 보호 조건 비교·리스크 조율 시뮬레이터 | `rent-shield-ai/` | 라이브 · NEW · 무료 · 부동산·중개 · PWA 6/6 S등급 | 세입자·임대인 역할별 위험 점수, 보증 가입 가능성·예상 보증료·필요 서류, 조건 비교·저장 (참고용) |
| 신규 라이브 | **단골메모리 AI** · 단골 고객 기억 카드·상담 메모 통합·개인화 안내 생성(로컬 저장) | `customer-memory-ai/` | 라이브 · NEW · 무료 · 마케팅·도구 · PWA 6/6 S등급 | 업종 프리셋 4종, 기억 카드·타임라인·D-day, 상담 메모 5칸 구조화, 5상황×3톤 응대 문구, 브라우저에만 저장 |
| 신규 라이브 | **콜아틀리에 설계기 (Call Atelier Studio)** · 5업종 9단계 AI 전화 응대·예약 플로우 설계기·가상 통화 시뮬레이터 | `agent-phone-desk/` | 라이브 · NEW · 무료 · 마케팅·도구 · PWA 6/6 S등급 | 5업종 표준 시나리오 빌더, 9단계 응대 플로우·대본 자동 생성, 발신자 상황 10종 가상 전화 시뮬레이터(실제 발신 없음) |
| 신규 라이브 | **커리어자람 AI (CareerJaram Pro)** · 직업상담사 실무·경력 전환·이력·면접 상담 워크북 | `career-counselor-ai/` | 라이브 · NEW · 무료 · 교육·콘텐츠 · PWA 6/6 S등급 | 전 생애 상담 모드 4종, 19개 직무군 TOP 5 진단, 자격증·국비지원 7단계 가이드, STAR 이력서·모의 면접 50문항 |
| 신규 라이브 | **자산아틀리에 (Asset Atelier)** · 6대 재무영역 100점 자가진단·3층 연금·인생 목표·7대 자격증 통합 생태계 관문 | `asset-atelier/` | 라이브 · NEW · 무료 · 알뜰·절약 · PWA 6/6 S등급 | 6대 영역 100점 자가진단(레이더 차트·취약 TOP 3), 인생 목표·현금흐름 시뮬레이터, 3층 연금, 비상금·부채 계산, 7대 자격증 로드맵 (상품·종목 추천 없음) |
| 신규 라이브 | **보장돋보기 (CoverLoupe)** · 보험 보장 영역 중복·누락 셀프 점검 & 상담 질문 체크리스트 | `insurance-check-pro/` | 라이브 · NEW · 무료 · 알뜰·절약 · PWA 6/6 S등급 | 가구 유형 5종×보장 영역 10대 빈틈·중복 체크, 해지 전 손해 방지 체크리스트 12항목, 보험사명 없는 비교표·상담 질문 (특정 상품 권유 없음) |
| 신규 라이브 | **투자결 랩 (InvestGyeol Lab)** · 복리·분산투자·변동성 학습 시뮬레이터 & 투자 원칙 노트 | `invest-edu-lab/` | 라이브 · NEW · 무료 · 알뜰·절약 · PWA 6/6 S등급 | 투자성향 자가점검 8문항, 총보수·수수료 복리 비교기, 리밸런싱 시뮬레이터, 재무지표 계산기, 투자 원칙 저널 (종목 추천·수익 보장 없음) |
| 신규 라이브 | **손끝웰니스 (HandWell Care)** · 16포인트 SVG 손 지도·일반 손 케어·비의료 웰니스 루틴 가이드 | `hand-wellness-guide/` | 라이브 · NEW · 무료 · 생활·건강 · PWA 6/6 S등급 | 16포인트 SVG 손 지도, 컨디션별 5분 셀프케어 루틴 6종, 1~5분 지압·호흡 타이머, 손 컨디션·수면·스트레스 기록장·7일 그래프 (비의료) |
| 신규 라이브 | **진료첫단추 (GwaGuide KR)** · 의료법 안전 준수 10부위·60증상 진료과 길잡이·16개 응급 레드플래그·1분 문진 준비표 | `health-info-guide/` | 라이브 · NEW · 무료 · 생활·건강 · PWA 6/6 S등급 | 10부위·60증상 추천 진료과 1·2순위, 응급신호 16개(119·응급실 배너), 진료 전 1분 문진 준비표 (진단·치료·처방 대체 없음) |

### 2위·3위 파일에 대한 기록 (중요)

- `misik-hanbakwi/index.html`(미식한바퀴 v3.0)와 `barosookbak/index.html`(바로숙박 0% v2.1)은 **박상준님의 Pickle이 전달한 HTML을 수정 없이 그대로(verbatim) 복사**한 것입니다. 이번 작업에서 기능을 추가·제거하거나 문구를 바꾸지 않았습니다. (`matjido365/index.html`은 미식한바퀴 v3.0과 동일한 이전 폴더 사본입니다.)
- 따라서 두 파일에는 다모아0원 포털로 돌아가는 링크(`../korea-free-hub/index.html`)나 허브 공통 팔레트가 적용되지 않았습니다(허브에서 이 두 앱으로 들어가는 링크는 연결되어 있음).
- 두 파일은 원본 그대로이므로 내부에 자체 PWA 설치 안내(`deferredInstallPrompt.prompt()` 계열)와 복사 보조 코드(`navigator.clipboard` 사용 — 바로숙박 v2.1)가 남아 있습니다. 이는 전달받은 원본의 구현이며, 이번에 새로 만든 4개 파일(허브·이웃마루·지원금레이더·안심메디 24)에는 `alert/confirm/prompt`, `navigator.clipboard`, 외부 요청이 모두 없습니다.
- 미식한바퀴 v3.0은 박상준님 쪽 **최종 리브랜딩·라이브 배포본**(https://sangjun-park-psj.github.io/misik-hanbakwi/)이며 마초마린 공식 블로그를 단일화했습니다. 다모아0원 허브의 2위 카드는 `../misik-hanbakwi/index.html`로 바로 연결하며, `matjido365` 폴더는 허브에서 더 이상 연결하지 않습니다.

### 6~10위 파일에 대한 기록 (제작 → v2.0 월드클래스 업그레이드)

- `pricewatch/`(알뜰체크)·`freepark/`(주차콕)·`seniorjob/`(다시일터)·`invitecard/`(초대톡)·`sanjidirect/`(산지직통 0%)는 모두 이번 작업에서 새로 만든 **단일 HTML 독립 웹 앱**입니다.
- 5개 앱 모두 허브 공통 sunny coastal 팔레트를 따르며, 앱마다 주제에 맞게 코랄·골드·그린·퍼플 포인트를 살짝 더했습니다(예: 다시일터는 큰 글씨 본문 18px, 초대톡은 초대장 카드 자체 테마 5종).
- 허브 `korea-free-hub/index.html`의 6~10위 카드가 각 앱(`../pricewatch/index.html` 등)으로 바로 연결되고, 로드맵 섹션은 11~20위만 남겼습니다.
- 5개 앱의 상품·가격·주차장·구인·초대장·산지 상품 정보는 모두 화면에 표시된 **예시 데이터 / 참고 안내**이며, 각 공식 포털에서 실제 정보를 확인하도록 안내 문구를 넣었습니다.

### 6~10위 v2.0 월드클래스 업그레이드 기록 (글로벌 벤치마크)

- 6~10위 5개 앱을 **v2.0 World-Class Edition**으로 업그레이드했습니다. 외부 네트워크 요청·CDN·저작물 복사 없이, 글로벌·국내 카테고리 리더의 **기능 UX 패턴만 참고**해 독립형 HTML 안에 새로 구현했습니다.
  - **6위 알뜰체크 v2.0** ← CamelCamelCamel·Keepa·Honey·Google Shopping 참고: 가격 추이 차트(기간 토글), 구매 타이밍 판정, 단위가격 비교 계산기
  - **7위 주차콕 v2.0** ← Parkopedia·SpotHero·모두의주차장 참고: 혼잡도 참고 배지, 요금 시뮬레이터, 내 주차 위치·기둥 번호 메모(타이머), 빠른 조건 필터
  - **8위 다시일터 v2.0** ← Indeed·FlexJobs·노인일자리여기·서울시50플러스 참고: 큰 글씨 조절(가/가+/가++), 1분 맞춤 일자리 추천 마법사, 안심 일자리 체크리스트, 내 간편 이력 카드 + 지원 문구 자동 완성
  - **9위 초대톡 v2.0** ← Paperless Post·Partiful·Evite·Canva 참고: 봉투 열기 애니메이션, D-Day 카운트다운, 식순·타임라인 편집 + 카카오맵 오시는 길, RSVP·축하 방명록 보드, `.ics` 캘린더 내려받기
  - **10위 산지직통 0% v2.0** ← CrowdFarming·Farmstand·LocalHarvest 참고: 1~12월 제철 수확 캘린더, 생산자 스토리 & 3단 투명 가격 비교표, 공동구매·묶음 할인 게이지, 제철 꾸러미 담기 시뮬레이터
- 기존의 모든 기능과 `localStorage` 키(`pw_fav_`·`pw_alert_`·`fp_fav_`·`fp_tip_`·`sj_fav_`·`sj_post_`·`ic_draft_`·`sd_fav_`·`sd_item_`)는 그대로 유지하고, 새 키(`fp_parkmemo`·`fp_cong_<id>`·`sj_profile`·`sj_safety_<n>`·`sj_fontscale`·`ic_rsvp_<id>`·`sd_box`·`sd_group_<id>`)만 추가했습니다.
- v2.0의 가격 추이·혼잡도·요금·매칭 점수·D-Day·제철·공동구매 참여 인원·절약액은 모두 **예시 데이터/가정치**이며 화면에 그대로 표시합니다.
- 허브 `korea-free-hub/index.html`의 6~10위 카드에는 **`v2.0 월드클래스`** 배지와 새 기능 설명을 반영했습니다.

### 11~17위 신규 앱 기록 (2026-12-19 추가)

- 11~17위 7개 앱(`jeongrikok`·`pointradar`·`localtrial`·`dailyfun`·`silsoncheck`·`safehome`·`lifetools`)은 검증된 고수요 생활 카테고리(탈퇴/구독해지, 출석/포인트, 로컬 체험단, 운세/타로, 실손/숨은보험금, 청약/전세, 인스타→지도/음력)를 바탕으로 새로 만든 **단일 HTML 독립 웹 앱**입니다.
- 7개 앱 모두 허브의 sunny coastal 팔레트와 공통 CSS·SVG 글리프를 공유하며, 상단 `← 다모아0원 무료 플랫폼`(`../index.html`) 버튼·공유하기·하단 모바일 탭 내비게이션·푸터 교차 링크를 갖췄습니다.
- 공통 규칙 준수: 외부 `<script src>`/`<link href="http…">`/`<img src>`/`fetch` 없음, `alert/confirm/prompt` 0건, `navigator.clipboard` 0건(전체 선택 + 길게 눌러 복사 안내), `localStorage` 키별 저장(실패 시 조용히 무시), 모든 예시·가정치는 화면에 `예시` 표기.
- **정리콕**: 서비스 26곳의 공식 페이지 링크와 예상 월 이용료는 참고 예시이며, 실제 해지 메뉴는 각 서비스 공식 안내를 확인하도록 고지.
- **출석·포인트 레이더**: 출석 체크는 날짜(`YYYY-MM-DD`)가 바뀌면 자동 초기화되고, 연속 출석일은 어제까지 이어진 경우에만 이어집니다. 예시 항목 2개는 버튼으로만 추가됩니다.
- **로컬 체험단 0%**: 마초마린 카페·경주 보문채펜션은 공개 자료 기준 정보만 사용했고 **체험단 모집·무료 숙박 조건을 임의로 만들지 않았습니다**(`체험단 모집 준비 중 / 예시 안내` 배지). 모집 공고 미리보기는 localStorage에만 저장되며 실제 게시·전송되지 않습니다.
- **오늘의 운세·타로**: 운세·타로·성향 테스트는 모두 재미로 보는 참고용이며 localStorage에 아무것도 저장하지 않습니다.
- **실손 청구 체크**: 서류 체크리스트와 보험사 고객센터 번호는 2026-12-19 공개 자료 기준 일반 참고 정보입니다.
- **청약·전세안심 레이더**: 전세가율·총부담 비율 판정(70% 이하 양호 / 80% 이하 주의 / 80% 초과 위험)과 80% 기준 안전 한도는 입력값으로만 계산하는 간이 참고 기준입니다.
- **인스타→지도·음력 변환**: 음력→양력 변환표는 한국천문연구원 음양력 데이터 기반 `korean_lunar_calendar`로 1900~2049년 전 연도를 생성해 내장했고, 12개 알려진 날짜 + 67개 무작위·경계 날짜를 라이브러리와 대조해 일치를 확인했습니다. 지원 범위(음력 1900~2049년, 양력 변환 2026~2030년) 밖은 추측하지 않고 안내만 합니다.
- **지원금레이더(4위)**: 고수요 환급금·장려금 바로가기 섹션(`#jrBenefits`)을 추가했습니다(정부24 혜택알리미·근로·자녀장려금·정부24 미환급금·건강보험료/병원비 환급·소상공인24). 기존 매칭·관심 공고·마감 체크·공식 포털 기능과 저장 키는 그대로 유지합니다.

### 패밀리 도구 2종 기록 (2026-12-20 추가 · 1~17위 순위와 별도)

- **아이템나침반**(`item-compass/`)과 **키워드세공**(`keyword-segong/`)은 박미영님이 승인한 독립 웹 앱 2종입니다. 기존 1~17위 순위는 그대로 두고 "패밀리 도구 2종"으로 허브 `#appsGrid`에 추가했으며, 허브 카테고리 탭에 `패밀리 도구 2`가 새로 생겼습니다.
- 두 앱 모두 외부 요청·CDN·`fetch` 없음, 로그인·결제 기능 없음, 저장은 브라우저 `localStorage`에만 합니다. `item-compass/`는 `index.html`·`css/style.css`·`js/app.js`·`data/keywords.json`·`data/keywords.js` 5개 파일이고, `keyword-segong/`은 단일 `index.html`입니다.
- 수요·경쟁·가성비 지표와 기회점수·예상 광고 경쟁 완화 수준은 모두 **참고용 예시·추정치**이며 실제 네이버·구글 검색량·CPC·상품수를 실시간 조회한 값이 아닙니다. 요금제(첫 1개월·유입 100명 무료 오픈, 프로 월 3,900원 / 연 월 2,900원 예정)는 안내용이며 결제 기능이 없습니다.
- 허브 `DB_PREFIX`/`DB_LABEL`에 `item-compass`(`itemcompass.v1.`)·`keyword-segong`(`keywordSegong.v1`)를 추가해 JSON 백업에 함께 포함되고, `sitemap.xml`·`llms.txt`·`db-schema.json`도 총 19개 기준으로 갱신했습니다.

### 앱부티크 (App Boutique) 3번째 패밀리 도구 기록 (2026-12-20 GitHub Pages 배포)

- **앱부티크**(`app-boutique/`)를 세 번째 패밀리 도구로 허브 `#appsGrid`에 추가했습니다. 기존 1~17위 순위와 패밀리 도구 2종(아이템나침반·키워드세공)은 그대로 두고, 카테고리 탭은 `패밀리 도구 3`으로 표시됩니다.
- 구성 파일은 `app-boutique/index.html`·`manifest.webmanifest`·`sw.js`·`icons/icon-192.png`·`icons/icon-512.png`·`icons/apple-touch-icon.png` 6개이며, 미리보기의 `shots/`·`preview.pdf`·`DEPLOY_CHANGES.md`는 배포에서 제외했습니다.
- 단일 HTML(인라인 CSS·JS·SVG), 외부 요청 없음, `alert/confirm/prompt`·`navigator.clipboard` 0건. 저장은 브라우저 `localStorage`의 `appboutique.v1.submissions`(입점 등록 시안)·`appboutique.v1.wishlist`(찜한 웹앱 id)에만 합니다.
- 1단계 오픈: 실제 라이브 웹앱 25종 + 예시 입점작 5종 = 총 30종 큐레이션(2026-12-20 글로벌 K-컬처 5종 추가 후), 입점 등록, PWA 준비도 체크, 수수료 계산기를 제공하며 **결제 기능은 2단계 예정**입니다. 수수료·요금과 예시 입점작은 참고 예시입니다.
- 자체 PWA: `manifest.webmanifest`(`id`·`start_url`·`scope` `./`, display standalone, theme_color `#0F2540`)와 `sw.js`(캐시 `app-boutique-shell-v4`, 동일 출처 GET만 처리)로 홈 화면 설치와 오프라인 셸 캐시를 지원합니다.

### 앱부티크 실제 라이브 20종 입점 등록·재배포 기록 (2026-12-20)

- 앱부티크 카탈로그에 실제 라이브 웹앱을 입점 등록했습니다(최초 20종 → 2026-12-20 글로벌 K-컬처 5종 추가로 **25종**): 1~17위 무료 생활 플랫폼 17종(이웃마루·미식한바퀴·바로숙박 0%·지원금레이더·안심메디 24·알뜰체크·주차콕·다시일터·초대톡·산지직통 0%·정리콕·출석·포인트 레이더·포항·경주 로컬 무료 체험단·오늘의 운세·타로·심리테스트·보험·실손 청구 체크·청약·전세안심 레이더·생활편의 도구) + 패밀리 도구 2종(아이템나침반·키워드세공) + 다모아0원 무료 플랫폼 허브 1종. 기존 예시 입점작 5종은 그대로 두고 `예시 입점작` 배지로 구분해 총 25종으로 정리했습니다(추천순/기본값은 실제 라이브 20종 먼저, 예시 입점작 5종 맨 뒤).
- 필터에 `구분` 칩(현재 전체 30 · 실제 라이브만 25 · 예시 입점작만 5)을 추가하고, 상단 문구를 `1단계 오픈`·`실제 라이브 25종 + 예시 입점작 5종 (총 30종)`으로 통일했습니다.
- 각 앱의 PWA 6항목은 실제 URL의 `manifest`·`sw.js`·아이콘·viewport를 curl로 확인해 정직하게 기입했습니다(미식한바퀴·바로숙박 0%·다모아0원 허브는 6/6, 나머지 로컬 앱은 HTTPS·모바일 반응형만 충족). 이웃마루 v2.2(`sangjun-park-psj.github.io/iutmaru/`)와 키워드세공 PRO(`sangjun-park-psj.github.io/keywordsegong/`)는 카드 상세의 참고 링크로 안내합니다.
- `app-boutique/sw.js` 캐시 이름을 `app-boutique-shell-v4`로 올려 기존 사용자 브라우저가 새 카탈로그를 받도록 했습니다. 허브 `index.html`·`korea-free-hub/index.html`·`llms.txt`·`db-schema.json`의 앱부티크 카드 문구도 `실제 라이브 25종 입점 · 예시 5종 · 12개 언어`로 동기화했습니다.
- 허브 `DB_PREFIX`/`DB_LABEL`에 `app-boutique`(`appboutique.v1.`, `패밀리 도구·앱부티크`)를 추가해 JSON 백업에 포함되며, `sitemap.xml`·`llms.txt`·`db-schema.json`을 총 25개 기준으로 갱신했습니다.

### 글로벌 K-컬처 5종 통합 · 앱부티크 30종 · 12개 언어 배포 기록 (2026-12-20)

- 오늘 완성·라이브 배포한 **글로벌 K-컬처 웹앱 5종**을 다모아0원 허브와 앱부티크에 일괄 등록했습니다: **소리한글(SoriHangul)**(`sorihangul/`), **K-Glow Med & Shop**(`kbeauty-med/`), **K-Name Studio**(`kname-studio/`), **K-Bite Guide**(`kcafe-recipes/`), **K-Stay Travel**(`kstay-travel/`). 다섯 앱 모두 자체 `manifest.webmanifest`·`sw.js`·`icons/`를 갖춘 PWA 6/6이며 EN/한국어를 지원합니다.
- 허브 `index.html`·`korea-free-hub/index.html`에 새 카테고리 탭 `글로벌 K-컬처 5`와 카드 5종(`GLOBAL 🌏` 배지·PWA 설치 지원·EN/한국어)을 추가해 총 **25개 카드**(1~17위 17 + 패밀리 도구 3 + 글로벌 K-컬처 5)가 되었습니다. 검색·필터·통계·내비·공유·푸터·DB 표·`DB_PREFIX`/`DB_LABEL`(`sorihangul.v1`·`kglowmed.v1`·`knamestudio.v1`·`kbiteguide.v1`·`kstaytravel.v1`)도 모두 25개 기준으로 동기화했습니다.
- 앱부티크 카탈로그는 실제 라이브 25종 + 예시 입점작 5종 = **총 30종**이며, 12개 언어 인라인 i18n(ko·en·ja·zh-CN·zh-TW·es·fr·de·vi·th·id·ar, RTL ar 포함)에 신규 5종의 이름·한 줄 설명·기능을 빠짐없이 번역·추가했습니다(비한국어 언어 한글 잔존 0건, 고유명사 병기). 캐시 이름을 `app-boutique-shell-v4`로 올렸습니다.
- 허브 `sw.js` 캐시 버전을 `damoa0won-v2`로 올리고, 루트·`korea-free-hub/`의 `manifest.webmanifest` 설명을 25개 기준으로 갱신했습니다. `sitemap.xml`은 5종 URL을 더해 총 28개 URL(`lastmod 2026-12-20`), `llms.txt`·`db-schema.json`도 25개 플랫폼·앱부티크 30종·12개 언어 기준으로 갱신했습니다.
- 글로벌 K-컬처 5종의 성분·환급·의료·이름·띠·메뉴·명소·교통·숙소 정보는 모두 참고 정보이며, 소리한글의 10곡은 자체 제작 오리지널(저작권 0%)입니다.

### 앱부티크 다모아0원 허브 제외 · 개별 24종 + 예시 5종 = 29종 재배포 기록 (2026-12-20)

- 앱부티크에서 다모아0원 허브와 겹치는 **「다모아0원 무료 플랫폼 허브」 카드 1종을 제외**하고, 다모아0원 안의 개별 실제 라이브 웹앱 24종(1~17위 17종 + 패밀리 도구 2종(아이템나침반·키워드세공) + 글로벌 K-컬처 5종)과 예시 입점작 5종, **총 29종**으로 재정리했습니다.
- 앱부티크 12개 언어 인라인 i18n에서 다모아0원 허브 항목을 삭제하고, 모든 개수 문구를 `실제 라이브 24종 + 예시 입점작 5종 = 총 29종`으로 일괄 통일했습니다(ko·en·ja·zh-CN·zh-TW·es·fr·de·vi·th·id·ar, RTL ar 포함).
- `app-boutique/sw.js` 캐시 이름을 `app-boutique-shell-v5`로 올리고 `app-boutique/manifest.webmanifest` 설명을 29종 기준으로 갱신했습니다. 허브 `index.html`·`korea-free-hub/index.html`의 앱부티크 카드 문구도 `실제 라이브 24종 개별 입점 · 예시 5종 · 12개 언어`로, `llms.txt`·`README.md`·`db-schema.json`도 29종·v5 기준으로 동기화했습니다(다모아0원 허브 자체와 25개 플랫폼 구성은 그대로).

### 브리핑타임즈 창간·라이브 배포 · 앱부티크 30종 입점 기록 (2026-12-20)

- 박미영님이 확정한 **「브리핑타임즈 (Briefing Times)」** — 1인 디지털 신문사 + 듣는 오디오 브리핑 방송국 하이브리드 웹앱(PWA)을 `briefing-times/`에 제작해 GitHub Pages에 라이브 배포하고, 앱부티크에 **25번째 실제 라이브 웹앱(교육·콘텐츠·무료·PWA 6/6 S등급)**으로 입점 등록했습니다.
- 구성 파일: `briefing-times/index.html`(인라인 CSS·JS·SVG 단일 HTML), `manifest.webmanifest`, `sw.js`(캐시 `briefing-times-shell-v1`), `icons/icon-192.png`·`icon-512.png`·`apple-touch-icon.png`(Pillow 생성: 딥블루 정론지 + 골드 프레임 + 「B」 마스트헤드·ON AIR 뱃지).
- 마스트헤드 `BRIEFING TIMES · 브리핑타임즈`, 발행일 `2026년 12월 20일 (일) · 창간호 제1호`, 상단 섹션 탭(전체·AI·신사업·커머스·정책·글로벌·방송국), 📲 앱 설치 버튼. 밝은 웜 페이퍼(`#FCFBF8`)·딥 네이비 잉크(`#141A24`)·딥블루(`#1B3B6F`)·절제된 골드(`#B38A3E`)의 모던 정론지 브로드시트, 데스크톱 3단 신문 그리드·모바일 390px 가로 스크롤 0.
- **창간호 검증 기사 10편**(①과기정통부·NIA 55억 원 에이전틱 커머스·결제 실증·TTA 오픈랩, ②카카오 Kanana Business Connect, ③한컴 Nomadian 미국 베타, ④OtoCo Hagen, ⑤Kaldune Laura, ⑥Giga Envoy, ⑦12월 AI 에이전트 신사업 아이템 5가지 자체 해설 리포트, ⑧KAIST 김대식 교수 강연, ⑨소상공인 경영안정 바우처 25만 원·국가건강검진 연말 마감, ⑩앱부티크 12개 언어 통합 오픈) — 모두 공개 보도·보도자료를 확인해 **자체 요약·해설 + 원문 출처 링크**로 작성(원문 그대로 복사 없음).
- **ON AIR · 듣는 3분 뉴스 브리핑**: 상단 스티키 미니 플레이어 + 방송국 탭 큰 플레이어. Web Speech API(`speechSynthesis`, `ko-KR` 우선)로 5개 세그먼트를 낭독하며 재생/일시정지/이전/다음/배속(0.9x·1.0x·1.2x·1.5x)/진행률/대본 전문 보기/기사 낭독(10편)을 지원. 브라우저에 한국어 음성이 없거나 TTS 미지원이면 깨지지 않고 정직한 안내와 함께 **대본 읽기 모드**(시간 기반 진행)로 자연 전환합니다.
- 독자 편의: 기사 리더 모달(본문·핵심 3줄 요약·이 기사 듣기·스크랩·링크 복사·원문 출처), 스크랩 보관함(`localStorage['briefingtimes.v1.saved']`), 키워드 검색, 다크/라이트 대비(밝은 기본값·`briefingtimes.v1.theme`), `#article-a01` 딥링크. 푸터·소개에 `독립 1인 디지털 미디어 · 창간 시범판(정식 인터넷신문사업자 등록 전) · 기사 원문은 출처 링크 참조` 명시.
- 정적 검사: `alert/confirm/prompt`·`navigator.clipboard`·개인정보(성명·전화번호·이메일)·`tistory`·외부 CDN/외부 스크립트/외부 이미지 요청 0건. 링크 복사는 `execCommand('copy')` + 차단 시 길게 눌러 복사 안내 상자.
- 앱부티크 동시 갱신: 카탈로그에 `briefingtimes` 추가(실제 라이브 **25종** + 예시 입점작 5종 = **총 30종**), 12개 언어 인라인 i18n에 번역 추가(비한국어 11개 언어 한글 잔존 0건·아랍어 RTL 유지), 전체 개수 문구 12개 언어 일괄 갱신, `app-boutique/sw.js` 캐시 **`app-boutique-shell-v6`**, `manifest.webmanifest` 설명 30종 기준, `sitemap.xml`에 `/briefing-times/` 추가.
- 참고: 이번 작업은 헤드리스 Chromium 검증이며, 실기기 TTS 음성 품질과 홈 화면 설치는 실기기에서 최종 확인이 필요합니다.

### AI 신사업 5종 라이브 배포 · 앱부티크 35종 일괄 입점 기록 (2026-12-20)

- 개별 라이브 배포까지 마친 **AI 에이전트 신사업 웹앱 5종**을 「앱부티크 (App Boutique)」에 실제 라이브 앱으로 일괄 입점 등록했습니다: **AI 점원 스튜디오(AI Clerk Studio)**(`ai-clerk/`, 매장·카페), **AI 행정데스크(AI BizDesk)**(`ai-bizdesk/`, 부동산·중개), **AI 팀룸(AI TeamRoom)**(`ai-teamroom/`, 마케팅·도구), **완성본 스튜디오(FinishPack Studio)**(`finishpack-studio/`, 마케팅·도구), **AI 안전검수 랩(AI Safety Lab)**(`ai-safety-lab/`, 생활·건강). 다섯 앱 모두 무료 · PWA 6/6 S등급이며 자체 `manifest.webmanifest`·`sw.js`(`aiclerk-shell-v1`·`aibizdesk-shell-v1`·`aiteamroom-shell-v1`·`finishpack-shell-v1`·`aisafetylab-shell-v1`)·`icons/`를 갖춥니다.
- 앱부티크 카탈로그는 **실제 라이브 30종 + 예시 입점작 5종 = 총 35종**이 되었고, 12개 언어 인라인 i18n(ko·en·ja·zh-CN·zh-TW·es·fr·de·vi·th·id·ar, RTL ar 유지)에 5종의 이름·한 줄 설명·설명·기능 4항목을 빠짐없이 번역·추가했습니다(비한국어 11개 언어 한글 잔존 0건). 개수 문구는 12개 언어 전부 `실제 라이브 30종 · 예시 입점작 5종 · 총 35종`으로 일괄 갱신했습니다.
- `app-boutique/sw.js` 캐시 이름을 **`app-boutique-shell-v7`**로 올리고, `app-boutique/manifest.webmanifest` 설명을 `실제 라이브 30종 + 예시 5종 = 총 35종` 기준으로 갱신했습니다.
- `sitemap.xml`에 5종 URL(`/ai-clerk/`·`/ai-bizdesk/`·`/ai-teamroom/`·`/finishpack-studio/`·`/ai-safety-lab/`)을 더해 **총 34개 URL**(`lastmod 2026-12-20`)이 되었으며, `llms.txt`·`db-schema.json`(appCount 31, schemaVersion 3.2.0)도 AI 신사업 5종·앱부티크 35종·12개 언어·v7 기준으로 동기화했습니다.
- 정직 표기: AI 신사업 5종의 ROI·견적·절감 수치·진단 점수·법률/세무 문구는 모두 참고 예시이며, AI 팀룸은 외부 발송이 아닌 프롬프트 패키지, AI 안전검수 랩은 공식 인증이 아닌 출시 전 자체 점검 도구입니다.

### 신규 웹앱 6종 라이브 배포 · 앱부티크 v8 (41종 · 전 앱 설명·활용법 안내) 기록 (2026-12-20)

- 개별 라이브 배포를 마친 **신규 웹앱 6종**을 「앱부티크 (App Boutique)」에 일괄 입점 등록했습니다: **필지가설계3D (Pilji Sketch 3D)**(`pilji-studio-3d/`, 부동산·중개), **AI 운영관제 스튜디오 (AI Ops Guard)**(`ai-ops-guard/`, 마케팅·도구), **보이스샵 빌더 (VoiceShop Builder)**(`voice-shop-builder/`, 매장·카페), **AI 커머스 입점 킷 (Agentic Commerce Kit)**(`agentic-commerce-kit/`, 마케팅·도구), **휴먼사인 안심확인 (HumanSign Desk)**(`human-verify-desk/`, 부동산·중개), **로컬배송 AI 데스크 (LocalFlow Desk)**(`local-logistics-ai/`, 매장·카페). 여섯 앱 모두 무료 · PWA 6/6 S등급입니다.
- 앱부티크 카탈로그는 **실제 라이브 36종 + 예시 입점작 5종 = 총 41종**이 되었고, 박미영님 지시(**"실제 열기 전에 플랫폼에 대한 설명과 활용 방법 등에 대한 것을 알려줘"**)에 따라 **전체 41종의 상세 모달**에 ① **이 플랫폼은?**(플랫폼 상세 설명) ② **이렇게 활용해 보세요**(번호 1·2·3 실전 활용법) ③ **이런 분께 추천해요**(추천 대상) 세 섹션을 `실제 웹앱 열기 ↗` 버튼 바로 위에 추가했습니다. 카드를 누르면 바로 이동하지 않고 상세 모달이 먼저 열려 설명·활용법을 본 뒤 열 수 있습니다.
- 12개 언어 인라인 i18n(ko·en·ja·zh-CN·zh-TW·es·fr·de·vi·th·id·ar, RTL ar 유지)에 신규 6종의 전체 필드와 41종의 안내 3종(about·howto·who)·새 섹션 헤더 3개를 번역·추가했습니다(비한국어 11개 언어 한글 잔존 0건). 개수 문구는 12개 언어 전부 `실제 라이브 36종 · 예시 입점작 5종 · 총 41종`으로 일괄 갱신했습니다.
- `app-boutique/sw.js` 캐시 이름을 **`app-boutique-shell-v8`**로 올리고, `app-boutique/manifest.webmanifest` 설명을 41종·전 앱 안내 기준으로 갱신했습니다.
- `sitemap.xml`에 6종 URL(`/pilji-studio-3d/`·`/ai-ops-guard/`·`/voice-shop-builder/`·`/agentic-commerce-kit/`·`/human-verify-desk/`·`/local-logistics-ai/`)을 더해 **총 40개 URL**(`lastmod 2026-12-20`)이 되었으며, `llms.txt`·`db-schema.json`(appCount 37, schemaVersion 3.3.0)도 신규 6종·앱부티크 41종·12개 언어·v8 기준으로 동기화했습니다.
- 정직 표기: 신규 6종의 건폐율·용적률·공사비, 위험도 점수, 절감 수치·벤치마크는 모두 참고 예시이며, 각 앱은 실제 AI 에이전트·결제·법적 본인확인·문자 발송을 대체하지 않는 정책·제작·확인 보조 도구입니다.

### 신규 라이브 웹앱 10종 라이브 배포 · 앱부티크 v10 (51종 · 3D 글로시 아이콘 · 진료첫단추 개명) 기록 (2026-12-21)

- 개별 라이브 배포를 마친 **신규 라이브 웹앱 10종**을 「앱부티크 (App Boutique)」에 일괄 입점 등록했습니다: **임대차 프로 자문 (LeaseMaru AI)**(`lease-advisor-ai/`, 부동산·중개), **임대안심 시뮬레이터 (AnsimRent Sim)**(`rent-shield-ai/`, 부동산·중개), **단골메모리 AI**(`customer-memory-ai/`, 마케팅·도구), **콜아틀리에 설계기 (Call Atelier Studio)**(`agent-phone-desk/`, 마케팅·도구), **커리어자람 AI (CareerJaram Pro)**(`career-counselor-ai/`, 교육·콘텐츠), **자산아틀리에 (Asset Atelier)**(`asset-atelier/`, 알뜰·절약), **보장돋보기 (CoverLoupe)**(`insurance-check-pro/`, 알뜰·절약), **투자결 랩 (InvestGyeol Lab)**(`invest-edu-lab/`, 알뜰·절약), **손끝웰니스 (HandWell Care)**(`hand-wellness-guide/`, 생활·건강), **진료첫단추 (GwaGuide KR)**(`health-info-guide/`, 생활·건강) — 전부 무료·PWA 6/6 S등급·라이브 HTTP 200 확인.
- 박미영님 결정으로 입점 대상 1종을 최종 제외해 **신규 라이브 10종**만 등록했고, `health-info-guide/` 서비스 이름을 **「진료첫단추 (GwaGuide KR)」**로 전면 개명했습니다(대학 전공과 혼동 방지).
- 앱부티크 카탈로그는 **실제 라이브 46종 + 예시 입점작 5종 = 총 51종**이 되었고, v9의 컬러풀·럭셔리 보석톤 디자인(보석톤 그라데이션 배너·오로라 히어로·컬러풀 모달)을 100% 유지했습니다. 12개 언어 인라인 i18n(ko·en·ja·zh-CN·zh-TW·es·fr·de·vi·th·id·ar, RTL ar 유지)에 신규 10종의 이름·한 줄 설명·설명·기능 4항목·가격·라이선스·안내 3종(about·howto·who)을 빠짐없이 번역·추가했습니다(비한국어 11개 언어 한글 잔존 0건). 개수 문구는 12개 언어 전부 `실제 라이브 46종 · 예시 입점작 5종 · 총 51종`으로 일괄 갱신했습니다.
- 박미영님 지시(#3831 · 모바일 스크린샷)에 따라 **모든 앱 아이콘(51종 전부 + 상세 모달 76px + 히어로 쇼케이스 3종 + 헤더·푸터 브랜드 로고 + 설치 안내 모달 + 히어로 플로팅 칩·기능 타일)**을 3D 입체 글로시·클레이 스타일 인라인 SVG로 전면 교체했습니다. 납작한 흰색 선(stroke wireframe) 아이콘은 0건이며, 아이콘마다 고유 `i3-<id>-` 그라데이션 id 접두어로 SVG id 충돌을 막았습니다(쇼케이스 `i3s-`, 상세 모달 `i3m-`). 100% 자체 제작 인라인 SVG `<defs>` 그라데이션으로 외부 자산·CDN·외부 이미지 요청은 0건입니다.
- 모바일(390px 이하) 상단 언어 선택 버튼에서 `한국어`가 `한국 ㅓ`로 잘리던 문제를 수정했습니다(`.lang-select` 최대 폭 확대·`text-overflow: clip`, 380px 이하에서 지구본 아이콘 숨김·브랜드 폭 조정). Playwright 실측으로 390·360px에서 12개 언어(한국어·English·日本語·中文·Español·Français·Deutsch·Tiếng Việt·ไทย·Bahasa Indonesia·العربية) 모두 텍스트가 한 글자도 잘리지 않음을 확인했습니다.
- `app-boutique/sw.js` 캐시 이름을 **`app-boutique-shell-v10`**로 올리고, `app-boutique/manifest.webmanifest` 설명을 46종·51종 기준으로 갱신했습니다.
- `sitemap.xml`에 10종 URL(`/lease-advisor-ai/`·`/rent-shield-ai/`·`/customer-memory-ai/`·`/agent-phone-desk/`·`/career-counselor-ai/`·`/asset-atelier/`·`/insurance-check-pro/`·`/invest-edu-lab/`·`/hand-wellness-guide/`·`/health-info-guide/`)을 더해 **총 50개 URL**(`lastmod 2026-12-21`)이 되었으며, `llms.txt`·`db-schema.json`(appCount 47, schemaVersion 3.4.0)도 신규 10종·앱부티크 51종·12개 언어·v10 기준으로 동기화했습니다.
- 정직 표기: 임대차·보증·보험·투자·건강·웰니스 10종의 점수·보증료·보장·수익·웰니스 내용은 모두 참고 정보이며 법률·세무·보험·투자 자문이나 의료 행위가 아닙니다. 특정 상품·종목 추천, 수익 보장, 진단·치료·처방을 하지 않습니다.

### 다모아0원 → 앱부티크 통합 리디렉트 기록 (2026-12-20 · 박미영님 확정 "①번 앱부티크로 통합")

- **대표 메인 진입점을 「앱부티크 (App Boutique)」(`app-boutique/`) 하나로 통합**했습니다. 기존에 배포해 둔 블로그·QR·공유 링크가 깨지지 않도록 루트 `index.html`과 `korea-free-hub/index.html`을 가벼운 자동 리디렉트 페이지로 교체했습니다(`<meta http-equiv="refresh">` + `location.replace('./app-boutique/' + location.search + location.hash)` + 수동 「앱부티크 바로 열기 →」 버튼, 하위 폴더 버전은 `../app-boutique/`). `?lang=en` 같은 쿼리스트링과 해시도 그대로 전달됩니다.
- 이전 다모아0원 통합 포털 HTML(1~17위 + 패밀리 도구 3종 + 글로벌 K-컬처 5종, 총 25개)은 삭제하지 않고 루트 `archive-damoa0won.html`과 `korea-free-hub/archive-damoa0won.html`로 백업 보관했습니다(외부 메뉴 미노출).
- 루트 `sw.js`와 `korea-free-hub/sw.js`의 캐시 버전을 `damoa0won-redirect-v3`로 올려 기존 허브 캐시(`damoa0won-v2-shell`·`-assets`)를 정리하고 리디렉트가 바로 적용되게 했습니다. 앱부티크 자체 서비스 워커의 `app-boutique-shell-v5`는 그대로 유지됩니다. 개별 라이브 웹앱 24종의 배포 주소는 변경하지 않았습니다.

### PWA(홈 화면에 앱 설치) 적용 기록

- `web-apps/manifest.webmanifest`: `name` 다모아0원 무료 플랫폼, `short_name` 다모아0원, `start_url`·`scope` `./`, `display` standalone + `display_override` `["standalone","minimal-ui","browser"]`, `orientation` portrait, `theme_color` `#0B86BA`, `background_color` `#F4FAFD`, `lang` ko, 아이콘 192/512 + maskable 512.
- `web-apps/sw.js`: 캐시 버전 `damoa0won-v2`. HTML 문서는 **network-first(4초 타임아웃) → 캐시된 셸 폴백**, 아이콘·매니페스트 등 정적 자산은 **캐시 우선 + 백그라운드 갱신**. 같은 출처의 등록 범위(scope) 밖 요청과 외부 도메인 요청은 가로채지 않습니다. 등록 범위는 `self.registration.scope`에서 읽어 루트·`korea-free-hub/` 사본 어디에서나 동작합니다.
- `web-apps/icons/`: Pillow로 생성한 `icon-192.png`(192×192), `icon-512.png`(512×512), `icon-maskable-512.png`(512×512 maskable, 안전 영역 준수), `apple-touch-icon.png`(180×180), `favicon-32.png`, `favicon.ico`. 밝은 코스탈 블루 그라데이션 + 태양 + 흰색 「다모아」 워드마크와 큰 「0」 + 코랄 포인트 마크(한글 폰트 Noto Sans CJK KR 임베드 렌더링, 두부 박스 없음).
- 허브 `index.html`(루트·`korea-free-hub/` 양쪽)에 PWA 메타 태그(`theme-color`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-title`, `manifest`, `apple-touch-icon`)와 **「📲 앱 설치」 버튼**(상단 + 히어로)을 추가했습니다. Android Chrome에서 `beforeinstallprompt`가 발생하면 네이티브 설치 창을 바로 띄우고, iPhone Safari·이미 설치됨·프롬프트 미지원 환경에서는 **Android(⋮ → 홈 화면에 추가/앱 설치)·iPhone(공유 ↑ → 홈 화면에 추가) 안내 모달**을 엽니다(alert 미사용). 이미 앱처럼 실행 중이면 버튼이 `✓ 앱처럼 실행 중`으로 바뀌고 토스트로 안내합니다.
- `korea-free-hub/` 폴더에도 `manifest.webmanifest`·`sw.js`·`icons/` 사본을 두어 허브 하위 경로에서도 설치·오프라인 셸이 동작하게 했습니다.

### 공통 디자인·기술 원칙 (새로 만든 9개 파일: 허브 + 이웃마루·지원금레이더·안심메디 24·알뜰체크·주차콕·다시일터·초대톡·산지직통 0%)

- **밝은 sunny coastal 팔레트**: 하늘빛 블루(`#0B86BA`·`#37C7C9`) + 코랄(`#FF6B4A`) + 선샤인 옐로(`#FFE066`·`#FFC93C`) — `미식한바퀴` 계열 테마. 1위 이웃마루은 지시에 따라 **당근 스타일 오렌지(`#FF6F0F`) + 따뜻한 흰색(`#FFFBF7`) + 신뢰 틸(`#00A896`)** 팔레트를 사용합니다.
- **단일 HTML · 자립 실행**: 인라인 CSS/JS/SVG만 사용. `<script src>`, 외부 `<link>`, 외부 `<img>`, `@import`, `fetch`, `XMLHttpRequest` 없음.
- **모바일 + 데스크톱 반응형**: 모바일 하단 탭 내비게이션, 960px 이상에서 상단 데스크톱 내비게이션으로 전환.
- **SEO·공유**: `title`, `meta description`, `keywords`, `theme-color`, Open Graph(`og:type`, `og:site_name`, `og:locale`, `og:title`, `og:description`), `twitter:card` 탑재. `공유하기` 버튼은 Web Share API를 쓰고, 지원하지 않으면 토스트로 주소창 링크 복사를 안내합니다(클립보드 API 미사용).
- **허브 왕복 링크**: 새로 만든 앱 상단에 `← 다모아0원 무료 플랫폼`(`../korea-free-hub/index.html`) 버튼, 푸터에 다른 앱 교차 링크를 넣었습니다.
- **예시 데이터 고지**: 각 앱 카드·푸터에 "예시 데이터" 표시와 안내 문구를 넣었습니다. 마초마린 카페 정보만 공개 기준의 실제 안내입니다.
- **저장**: 브라우저 `localStorage` 키별 저장(아래 표). 로그인·서버·외부 전송 없음.

---

## 3. 로컬에서 바로 열기

1. 파일 탐색기에서 `web-apps/korea-free-hub/index.html`을 더블클릭해 엽니다.
2. 허브의 카드에서 1~10위 앱으로 이동합니다. (`../dongnaenanoom/index.html` 같은 상대 경로라 폴더 구조를 유지하면 `file://`에서도 동작합니다.)
3. 로컬 서버로 확인하고 싶다면 `web-apps` 폴더에서:

```bash
cd web-apps
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080/korea-free-hub/ 열기
```

> `localStorage`는 출처(origin) 단위로 공유됩니다. `file://`로 열면 브라우저에 따라 파일별로 저장이 분리될 수 있고, 같은 사이트로 배포하면 허브의 "저장된 데이터 현황"과 "JSON 내보내기"가 37개 앱 데이터를 함께 집계합니다.

---

## 4. 배포 방법

프로젝트에는 빌드 단계가 없습니다. **`web-apps` 폴더 전체를 그대로 올리면** 허브와 10개 앱, `db-schema.json`이 모두 동작합니다. 상대 경로(`../dongnaenanoom/index.html` 등)를 유지하도록 폴더 구조를 바꾸지 마세요.

### 4-1. Netlify (가장 간단)

1. https://app.netlify.com 에 로그인 → **Add new site → Deploy manually**.
2. `web-apps` 폴더를 드래그&드롭합니다. (또는 Git 저장소 연결 시 **Base directory**를 `web-apps`, **Publish directory**를 `.`로 지정)
3. 배포가 끝나면 `https://<사이트명>.netlify.app/korea-free-hub/` 가 허브 주소가 됩니다.
4. 더 간단히는 `korea-free-hub/index.html` 하나를 드롭해도 되지만, 그러면 1~10위 앱 상대 링크가 깨지므로 **폴더 전체**를 올려야 합니다.

### 4-2. GitHub Pages

1. GitHub 저장소에 `web-apps` 폴더를 푸시합니다.
2. 저장소 **Settings → Pages → Build and deployment → Deploy from a branch**에서 브랜치와 `/web-apps` 폴더를 선택하거나, `web-apps`를 `gh-pages` 브랜치 루트로 푸시합니다.
3. `https://<아이디>.github.io/<저장소>/` 로 접속합니다. — 저장소 루트 `index.html`이 **다모아0원 통합 포털 전체 화면**을 바로 보여 주고(리디렉트 없음), 각 앱은 `./<app>/index.html`로 연결됩니다. `korea-free-hub/index.html`도 같은 화면으로 동기화되어 있습니다.
   - 참고: 박상준님의 바로숙박 라이브 배포본은 별도 저장소(`https://sangjun-park-psj.github.io/barosukbak/`), 미식한바퀴 v3.0은 `https://sangjun-park-psj.github.io/misik-hanbakwi/`로 이미 배포되어 있습니다.

### 4-3. Vercel

```bash
cd web-apps
npx vercel --prod      # 또는 vercel.com에서 저장소 Import 후 Root Directory = web-apps
```

Framework Preset은 **Other**, Build Command·Output Directory는 비워 두고(`.` 또는 자동) 배포하면 됩니다. 배포 후 `https://<프로젝트>.vercel.app/korea-free-hub/` 로 접속합니다.

### 4-4. Google Drive 업로드 (보관·공유·DB 백업용)

Google Drive는 정적 웹사이트 호스팅 서비스가 아니므로, Drive에 올린 HTML을 열면 **미리보기/다운로드**로 동작하거나 스크립트가 제한될 수 있습니다. 아래처럼 용도를 나눠 쓰는 것을 권장합니다.

- **보관·백업**: `web-apps` 폴더 전체를 Google Drive에 업로드해 두면 파일 원본 보관과 공유 링크 제공에 좋습니다.
- **DB JSON 보관(설계)**: 허브의 **내 데이터 JSON 내보내기** 버튼으로 받은 `korea-free-hub-backup-YYYYMMDD.json`을 Drive의 `korea-free-hub-db/` 폴더에 올려 두면 백업·시트 변환용 데이터가 됩니다. (Google Sheets에서 **파일 → 가져오기 → 업로드**로 JSON을 열 수 있습니다.)
- **실제 웹 공개가 필요할 때**: Drive에 올린 파일을 내려받아 Netlify/GitHub Pages/Vercel에 올리는 방법, 또는 Google Sites에 Drive 파일을 포함해 안내 페이지로 게시하는 방법을 사용하세요.
- Drive 폴더 구조는 허브 `DB 설계` 섹션과 `db-schema.json`의 `driveLayout`을 따르면 됩니다.

### 배포 후 선택 점검

- `og:url`·`og:image`는 도메인이 정해지면 각 HTML `<head>`에 추가하면 공유 미리보기가 더 좋아집니다(현재는 외부 이미지 요청을 피하려고 `og:image`를 넣지 않았습니다).
- 2위·3위 파일은 원본 그대로이므로, 공개 배포 전 박상준님 쪽에서 공개 설정을 확인해 주세요.

---

## 5. 데이터 저장 키 요약

전체 필드 스키마는 `db-schema.json`을 참고하세요.

| 순위 · 앱 | localStorage 키 | 값 형태 |
|---|---|---|
| 1위 이웃마루 | `dn_item_<id>` · `dn_post_<id>` · `dn_fav_<id>` · `dn_plike_<id>` | JSON(나눔·동네생활 글) / `"1"`(찜·공감) |
| 2위 미식한바퀴 v3.0 | `mj365_fav_<id>` · `mj365_done_<id>` · `mj365_custom_<id>` | `"1"` / JSON(무료 등록 장소) |
| 3위 바로숙박 0% v2.1 | `stay_fav_<id>` · `stay_custom_<id>` · `stay_inq_<id>` | `"1"` / JSON(등록 숙소·문의) |
| 4위 지원금레이더 | `jr_fav_<id>` · `jr_check_<id>_<n>` · `jr_memo_<id>` | `"1"` / 체크 인덱스 / 메모 문자열 |
| 5위 안심메디 24 | `am_fav_<id>` · `am_memo_<id>` | `"1"` / JSON(상비약 항목, `family-card`는 가족 응급 메모) |
| 6위 알뜰체크 v2.0 | `pw_fav_<id>` · `pw_alert_<id>` | `"1"` / JSON(목표 가격 알림: name·current·target·createdAt) — 단위가격 계산기는 저장 없음 |
| 7위 주차콕 v2.0 | `fp_fav_<id>` · `fp_tip_<id>` · `fp_parkmemo` · `fp_cong_<id>` | `"1"` / JSON(이웃 제보) / JSON(내 주차 위치: place·floor·zone·pillar·memo·parkedAt·createdAt·updatedAt) / JSON(혼잡도 내 메모: level·at) |
| 8위 다시일터 v2.0 | `sj_fav_<id>` · `sj_post_<id>` · `sj_profile` · `sj_safety_<n>` · `sj_fontscale` | `"1"` / JSON(무료 구인 등록) / JSON(내 간편 이력: name·region·hours·intro·updatedAt) / `"1"`(안심 체크리스트 n=0~5) / `"sm"`·`"md"`·`"lg"`(글씨 크기) |
| 9위 초대톡 v2.0 | `ic_draft_<id>` · `ic_rsvp_<id>` | JSON(초대장: template·theme·badge·title·message·when·place·contact·**date·time·mapQuery·schedule**·createdAt·updatedAt) / JSON 배열(RSVP: id·name·attend·msg·createdAt, `id`는 `preview` 또는 초대장 id) |
| 10위 산지직통 0% v2.0 | `sd_fav_<id>` · `sd_item_<id>` · `sd_box` · `sd_group_<id>` | `"1"` / JSON(판매자 등록 상품) / JSON(제철 꾸러미: {상품id: 수량}) / `"1"`(공동구매 참여 예정 표시) |
| 11위 정리콕 | `jk_state_<id>` · `jk_custom_<id>` | `"planned"`·`"done"`(상태) / JSON(내가 추가한 서비스: name·cat·fee·memo·createdAt) |
| 12위 출석·포인트 레이더 | `pr_att_<id>` · `pr_streak_<id>` · `pr_point_<id>` · `pr_buy_<id>` · `pr_routine_<id>` · `pr_carrier_<n>` · `pr_carrier_est` | 날짜 문자열(`YYYY-MM-DD`) / JSON(count·lastDate) / JSON(포인트: name·amount·expiry·note·example) / `"1"` / JSON(내 출석 루틴) / `"1"`(n=0~4) / 숫자 문자열(연 예상액) |
| 13위 로컬 체험단 0% | `lt_apply_<id>` · `lt_recruit_<id>` | JSON(체험 신청: name·visitAt·deadline·memo·done) / JSON(모집 공고 미리보기: name·cat·region·count·offer·deadline·contact) |
| 14위 오늘의 운세·타로 | (저장 없음) | 결과는 날짜+생년월일 계산용이며 저장·전송하지 않음 |
| 15위 실손 청구 체크 | `sc_doc_<type>_<item>` · `sc_claim_<id>` | `"1"`(서류 체크) / JSON(청구 기록: date·hospital·type·amount·insurer·status) |
| 16위 청약·전세안심 레이더 | `sh_check_<stage>_<item>` · `sh_house_<id>` | `"1"`(안전 체크) / JSON(후보 집: name·price·deposit·mortgage·memo) |
| 17위 인스타→지도·음력 변환 | `lt_place_<id>` · `lt_visit_<id>` · `lt_lunar_<id>` | JSON(장소: name·createdAt) / `"1"`(방문 완료) / JSON(가족 생신: name·month·day·leap·birthYear) |
| 패밀리 도구 · 아이템나침반 | `itemcompass.v1.bookmarks` · `itemcompass.v1.roadmaps` · `itemcompass.v1.alerts` · `itemcompass.v1.usage` · `itemcompass.v1.adminVisits` · `itemcompass.v1.alertSignup` | JSON 배열(북마크 스냅샷) / JSON 객체(키워드별 로드맵 체크 배열) / JSON 배열(알림 예약 키) / JSON(날짜·조회수) / 숫자(로컬 테스트 카운터) / JSON(알림 신청 데모) |
| 패밀리 도구 · 키워드세공 | `keywordSegong.v1` | JSON(`{saved: [...], sets: [...]}` — 별표 저장 키워드·태그 세트) |
| 패밀리 도구 · 앱부티크 | `appboutique.v1.submissions` · `appboutique.v1.wishlist` | JSON 배열(입점 등록 시안: id·createdAt·name·tagline·category·url·priceType·price·pwa 6항목 / 찜한 웹앱 id 문자열 배열) |
| 글로벌 K-컬처 · 소리한글 | `sorihangul.v1` | JSON(학습 언어·XP·마스터한 노래·퀴즈 점수·연속 학습일·마지막 학습 날짜·설정) |
| 글로벌 K-컬처 · K-Glow Med & Shop | `kglowmed.v1` | JSON(routine·medical·tax·shop·lang) |
| 글로벌 K-컬처 · K-Name Studio | `knamestudio.v1` | JSON 배열(저장한 내 한국어 이름: full·ro·enSource·surname·s1·s2) |
| 글로벌 K-컬처 · K-Bite Guide | `kbiteguide.v1` | JSON(lang·favs·checklist·servings·custom·filter·tab·order) |
| 글로벌 K-컬처 · K-Stay Travel | `kstaytravel.v1` | JSON(v·lang·tab·region·plan[{id,note}]·checks) |
| 패밀리 도구 · 브리핑타임즈 | `briefingtimes.v1.saved` · `briefingtimes.v1.theme` | JSON 배열(스크랩한 기사 id: a01~a10) / `"light"`·`"dark"`(대비 테마) |
| 허브 | (내보내기 파일) `korea-free-hub-backup-YYYYMMDD.json` | 47개 앱 키-값 묶음 JSON |

### Google Drive / Google Sheets 동기화 설계 (미구현 · 설계만)

1. 각 앱이 `localStorage`에 즉시 저장 (현재 동작)
2. 허브의 **내 데이터 JSON 내보내기**로 단일 JSON 백업 (현재 동작)
3. Drive `korea-free-hub-db/<앱>/…` 폴더에 JSON 업로드 (예정 — 추후 Apps Script 자동화)
4. Google Sheets의 앱별 탭(나눔목록·동네생활·맛집_찜·숙소_찜·관심공고·즐겨찾기 등)으로 가져와 집계 (예정)

---

## 6. 예시 데이터·출처 안내 (정직 고지)

- **이웃마루**: 기본 물건·가격·닉네임·매너온도·동네생활 글·댓글·동네가게(마초마린 카페 제외)는 모두 **예시 데이터**입니다. 마초마린 카페 정보(경북 포항시 북구 흥해읍 이인로20번길 6-7, 수~월 09:00~22:00, 화 휴무, 수험표·보문채펜션 혜택)는 `미식한바퀴`의 공개 기준 안내를 그대로 옮긴 것이며 변동될 수 있습니다.
- **미식한바퀴 v3.0**: 원문 안내(한국관광공사 한국관광 100선, 블루리본 서베이 등) 기준의 지역 맛집·명소 정보와 예시 데이터가 섞여 있습니다. 방문 전 확인이 필요합니다.
- **바로숙박 0% v2.1**: 숙소·후기·가격·15% 수수료 비교는 예시 데이터/가정치이며, 경주 보문채펜션은 대표 추천으로 표시되어 있습니다. 실제 예약·문의는 사장님과 직접 확인해야 합니다.
- **지원금레이더**: 지원사업·금액·마감일은 모두 **안내 예시**입니다. 실제 공고는 기업마당(bizinfo.go.kr), 소상공인24(sbiz24.kr), 정부24(gov.kr), 복지로(bokjiro.go.kr), K-Startup(k-startup.go.kr)에서 확인해야 합니다.
- **안심메디 24**: 병원·약국 카드·운영시간은 **예시 안내 데이터**입니다. 방문 전 응급의료포털 E-Gen(e-gen.or.kr), 휴일지킴이약국(pharm114.or.kr), 119·129로 확인해야 하며, 가이드 내용은 의학적 진단이 아닙니다.
- **알뜰체크 v2.0**: 상품명·최저가·평균가·판매처·절약률·**가격 추이 차트·역대 최저가·구매 타이밍 판정**은 모두 **예시 가격 데이터**입니다. 실제 가격은 다나와(danawa.com)·에누리(enuri.com)·오피넷 유가정보(opinet.co.kr)와 판매처에서 확인해야 합니다. 목표 가격 알림은 실제 가격을 자동 감시하지 않는 브라우저 메모이며, 단위가격 계산기는 입력한 숫자로만 계산하는 참고치입니다.
- **주차콕 v2.0**: 주차장·화장실 정보, **혼잡도 참고 배지(여유/보통/혼잡)·예시 점유율·주차 요금 가정(무료 시간·30분당 요금·일 최대 요금)은 모두 예시·참고 안내**입니다. 실제 요금과 운영 정책은 현장 표지판과 카카오맵(map.kakao.com), 지자체·공공데이터포털(data.go.kr)에서 확인해야 합니다. 내 주차 위치 메모·혼잡도 내 메모는 이 브라우저에만 저장됩니다.
- **다시일터 v2.0**: 구인·급여·근무시간·우대사항과 **맞춤 매칭 점수**는 모두 **예시 데이터·예시 점수**이며 실제 채용 공고가 아닙니다. **안심 일자리 체크리스트는 일반 참고 정보이며 법률·노무 자문이 아닙니다.** 최신 최저임금·4대보험 기준은 고용노동부(1350) 등 공식 안내에서 확인해야 합니다. 내 간편 이력 카드(`sj_profile`)는 이 브라우저에만 저장됩니다.
- **초대톡 v2.0**: 기본으로 채워진 초대장을 포함한 템플릿 문구·일시·장소·연락처와 **D-Day·식순 타임라인·캘린더(.ics) 내용**은 **예시 데이터**입니다. **RSVP·축하 방명록 보드는 손님 응답을 미리 체험하는 데모**이며 실제 손님에게 전송되지 않습니다. 내려받은 HTML·.ics 파일은 기기에서 직접 공유해야 하며, 개인정보 포함 여부를 확인해야 합니다.
- **산지직통 0% v2.0**: 상품·가격·규격·판매자, **제철 수확 월·생산자 스토리·3단 가격 비교(수수료 12~15% 가정, 도소매 마진 약 45% 가정)·공동구매 참여 인원(목표 30명 가정)·묶음 할인 10% 가정·무료배송 3만 원 기준·배송비 3,000원 가정**은 모두 **예시 데이터/가정치**입니다. 실제 거래 전 판매자와 상품 상태·배송·환불 조건을 직접 확인해야 하며, 이 앱은 통신판매중개자가 아닙니다.
- **지원금레이더(추가분)**: 「고수요 환급금·장려금 바로가기」의 수요 표시(22만명+·11만명+·6.9만명+·4.5만명+)는 검색 관심도를 참고한 홍보용 표현이며, 실제 자격·금액·마감은 각 공식 포털(정부24 혜택알리미, 홈택스, 정부24, 국민건강보험공단, 소상공인24)에서 확인해야 합니다.
- **정리콕**: 예상 월 이용료·절약액은 참고 예시 금액입니다. 실제 해지 메뉴·조건은 각 서비스 공식 안내를 확인해야 합니다.
- **출석·포인트 레이더**: 출석 루틴·하루 예상 적립·플랫폼별 연간 예상 포인트·연간 예상 회수 금액은 예시·가정치이며, 실제 포인트는 각 서비스와 공식 조회 사이트(카드포인트 통합조회, 어카운트인포, 스마트초이스, 통신사)에서 확인해야 합니다.
- **로컬 체험단 0%**: 마초마린 카페·경주 보문채펜션은 공개 자료 기준 안내이며 **체험단 모집·무료 제공 조건은 아직 확정되지 않았습니다.** 예시 카드 6개는 실제 업체가 아닙니다. 체험단 플랫폼 링크는 참고용이며 제휴를 의미하지 않습니다.
- **오늘의 운세·타로**: 타로·운세·성향 테스트는 모두 재미로 보는 참고용 콘텐츠이며, 의료·투자·계약 등 중요한 결정의 근거가 아닙니다.
- **실손 청구 체크**: 서류 체크리스트·보험사 고객센터 정보는 일반 참고 정보이며 보험사·상품·약관에 따라 다를 수 있습니다. 의학·법률·보험 자문이 아닙니다.
- **청약·전세안심 레이더**: 체크리스트·전세가율/총부담 비율·안전 한도는 입력값으로만 계산한 간이 참고 정보이며 법률·부동산 자문이나 공식 기준이 아닙니다.
- **인스타→지도·음력 변환**: 지도 검색 링크는 장소 이름을 카카오맵·네이버지도 검색 주소로 바꾼 것이며, 실제 위치·영업 정보는 각 지도 서비스에서 확인해야 합니다. 음력→양력 변환은 1900~2049년 음양력 표 기반 참고 결과이며 기념일·공식 일정은 한국천문연구원 등 공식 음양력 정보로 확인해야 합니다.
- **아이템나침반**: 내장 키워드 166개와 수요·경쟁 지표·기회점수·추세는 모두 참고용 예시 데이터·계산 점수이며 실제 네이버 검색량·상품수·광고비를 실시간 조회한 값이 아닙니다. 요금제(무료 플랜 하루 조회 5회·북마크 10개 / 프로 월 3,900원·연 결제 시 월 2,900원 예정)는 출시 전 안내이고 현재 결제 기능이 없습니다.
- **키워드세공**: 생성된 변형 키워드·해시태그·롱테일 제목과 구체성·틈새도 점수·예상 광고 경쟁 완화 수준은 단어 길이·지역·의도 구체성 기반 참고 추정치이며 실제 네이버·구글 CPC(클릭당 광고비)나 월간 검색량이 아닙니다. 초기 무료 오픈 기간이며 결제 기능이 없습니다.
- **앱부티크 (App Boutique)**: 큐레이션 51종(개별 실제 라이브 46종 + 예시 입점작 5종) 중 예시 입점작 5종과 수수료율·PG 실비·요금은 참고 예시이며 실제 계약·결제가 아닙니다. 입점 등록 내용은 이 브라우저의 `localStorage`에만 저장되고 외부로 전송되지 않습니다. 1단계 오픈으로 **결제 기능은 2단계 예정**이며, 실제 라이브 웹앱 46종 링크는 각 앱의 실제 배포 주소로 연결됩니다.
- **글로벌 K-컬처 5종**: 소리한글의 10곡은 자체 제작 오리지널 음원(저작권 0%)입니다. K-Glow Med & Shop의 성분·환급·의료 정보, K-Name Studio의 이름·띠 결과, K-Bite Guide의 메뉴·가격·영업시간, K-Stay Travel의 명소·교통·숙소 정보는 모두 참고 정보이므로 실제 진료·구매·방문·예약 전 공식 안내를 확인해야 합니다.
- **AI 신사업 5종**: AI 점원 스튜디오·AI 행정데스크·AI 팀룸·완성본 스튜디오·AI 안전검수 랩의 시나리오·견적·ROI·절감 수치·진단 점수·세무·법률 문구는 모두 참고 예시이며 실제 도입·신고·계약 전 공식 안내와 전문가 확인이 필요합니다. AI 팀룸은 외부 메일·슬랙 자동 발송이 없는 프롬프트 패키지 도구이고, AI 안전검수 랩은 정부·기관 공식 인증이 아닌 출시 전 자체 점검 도구입니다.
- **신규 라이브 웹앱 10종(임대차 프로 자문·임대안심 시뮬레이터·단골메모리 AI·콜아틀리에 설계기·커리어자람 AI·자산아틀리에·보장돋보기·투자결 랩·손끝웰니스·진료첫단추)**: 임대차·보증·보험·투자·웰니스 정보와 점수·보증료·체크리스트는 모두 참고 정보이며 법률·세무·보험·투자 자문이나 의료 행위가 아닙니다. 특정 상품·종목 추천, 수익 보장, 질병의 진단·치료·처방을 하지 않으며, 모든 입력은 각 브라우저의 `localStorage`에만 저장되고 외부로 전송되지 않습니다.
- 어떤 앱도 정부·공공기관의 공식 서비스가 아니며, 수수료·광고비를 받지 않는 무료 정보 앱입니다.
