# 단골메모리 AI (Dangol Memory AI · KeepTone CRM)

별명·코드로 단골의 취향·주의사항·이전 문의·다음 약속을 **기억 카드**에 모으고, 거친 상담 메모를 **5칸(요약·핵심 니즈·주의사항·후속 할 일·추천 응대 문구)**으로 정리하며, 상황별 **응대 문구(5상황 × 3톤)**를 만들어 주는 소상공인용 무료 오프라인 PWA입니다.

> **저장·개인정보 안내** — 모든 기록은 이 브라우저의 `localStorage`(키 `keeptone.v1`)에만 저장되며 외부 서버로 전송되지 않습니다. 실제 손님의 실명·주민등록번호·전화번호 전체·계좌번호는 적지 말고, 별명·코드(예: 단골 #C-012)와 필요한 취향만 남기세요. 내장된 예시는 모두 가상의 익명 샘플입니다.

## 주요 기능

- **업종 전환 프리셋 (4종)**: 카페·디저트 / 펜션·숙박 / 공인중개사·부동산 / 병원·요양기관 상담 — 업종마다 익명 예시 샘플 3장, 추천 태그, 메모 예시, 응대 팁 내장
- **단골 기억 카드 & 타임라인**: 별명/코드, 태그, 선호, 주의사항, 이전 문의, 다음 약속일(D-day 배지), 타임라인 기록, 검색·필터(약속 임박 D-7 / 지난 약속 / 주의사항 있음 / 태그)
- **대화·전화 메모 원클릭 구조화 변환기**: 거친 상담 메모 → 요약 · 핵심 니즈 · 주의사항 · 후속 할 일 · 추천 응대 문구 5칸 (외부 AI 없이 기기 내장 키워드·날짜 규칙으로 처리, 결과 초안 확인 안내). 정리 결과를 새 카드 또는 기존 카드에 바로 저장
- **상황별 맞춤 응대 문구 생성기**: 재방문 감사 / 예약 리마인드 / 민원 사과 / 생일·기념일 / 미팅 후 팔로업 × 정중·친근·간결 3톤. 복사(`execCommand('copy')` + 인라인 폴백) 및 선택한 카드 타임라인에 기록
- **백업·복원**: UTF-8 BOM CSV 내보내기·복원, JSON(`dangol-memory-ai`) 내보내기·복원, 인쇄용 카드 시트(`@media print`)
- **#pgGuideBox 접이식 온보딩 안내 카드**: 이 플랫폼은? / 따라 하기 4단계 / 추천 대상 & 꿀팁 (접기 상태 `localStorage['pgg.dangol-memory.v1']`)
- **투명 보안 안내**: 저장 위치, 외부 전송 0건, 오프라인 사용, 지우는 방법, 개인정보 주의
- **글로벌·국내 비교 탭**: Mentiora, Oracle Health AI Agents, Clay, Attio, HubSpot Free CRM, 채널톡, 도도포인트, 스마트로 Bizzle, 로요, 단골메이커의 공개 기능·요금(2026-12-20 확인, 미확인은 `공개 미확인`)
- **PWA 6/6**: `manifest.webmanifest`, `sw.js`(`keeptone-shell-v1`), Pillow 생성 아이콘 3종, 상단 `📲 앱 설치` 버튼 + 기기별 설치 안내 모달, 오프라인 셸 캐시

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 단일 HTML (인라인 CSS·JS, 외부 CDN/API/폰트/이미지 0) |
| `manifest.webmanifest` | PWA 매니페스트 |
| `sw.js` | 오프라인 셸 캐시 서비스워커 (`keeptone-shell-v1`) |
| `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png` | Pillow로 만든 자체 아이콘 |
| `README.md` | 이 문서 |

## 이름 확인 메모 (2026-12-20)

- **단골메모리**: 같은 이름의 국내 서비스는 검색에서 확인되지 않았습니다. 비슷한 이름으로 단골메이커(`dangolmaker.com`), 단골메이트, 단골플러스, 로요가 있습니다.
- **KeepTone**: App Store에 **KeepTone – Gear Organizer**(Otreus Inc., 음악 장비 정리 iOS 앱, 구 Roster)가 이미 존재합니다. CRM 분야가 아니고 "KeepTone CRM" 조합의 동일 서비스는 없지만, 혼동을 피하기 위해 화면의 주 표기는 **단골메모리 AI / DANGOL MEMORY · CRM**을 사용하고 `KeepTone CRM`은 부제(푸터)로만 남겼습니다. 대체 영문명이 필요하면 `Dangol Memory AI`를 그대로 쓰시면 됩니다.

## 개인정보·저작권 원칙

- 실명·주민등록번호·전화번호 전체·계좌번호 등 민감한 개인정보는 입력하지 않도록 안내하며, 샘플은 모두 가상의 별명·코드입니다.
- 모든 입력·카드·타임라인은 기기 브라우저의 `localStorage`에만 저장되고 외부로 전송되지 않습니다.
- 외부 이미지·폰트·라이브러리·복사 문구 0건 — 100% 자체 작성 HTML/CSS/JS와 Pillow 생성 아이콘만 사용합니다.
- `alert/confirm/prompt` 0건(자체 모달 사용), `navigator.clipboard` 0건, `window.open` 0건.
- 비교표의 타사 브랜드·서비스명은 공개 자료(2026-12-20 확인) 기반의 사실적 언급이며, 제휴·후원·복제 관계가 없습니다.

## 라이브 주소

https://a01047442488-oss.github.io/korea-free-hub/customer-memory-ai/


## v2.0 업그레이드 (2026-12-26)
- 성장 도구 탭(STEP 7) 추가: 약속·인수인계 브리프룸(7-5), 전화·메신저 대화 기억·후속 챙김(21-2), 재방문 리텐션 캘린더(22-4), 음성 미저장 SOAP형 상담 요약(35-1), 휴면 고객 5단계 재활성화 시퀀스(41-5).
- 저장 키: keeptone.growth.promises.v1 / keeptone.growth.talks.v1 / keeptone.growth.retention.v1 / keeptone.growth.soap.v1 / keeptone.growth.dormant.v1 (기존 keeptone.v1 호환 유지).
- sw.js 캐시: keeptone-shell-v2.
