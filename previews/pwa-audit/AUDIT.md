# 📲 전수 PWA 앱 설치 버튼 점검·일괄 보완 — 전수 조사·검증 증빙

- 저장소: `a01047442488-oss/korea-free-hub` (main)
- 기준일: 2026-12-24 (KST) · 보완 기준 베이스 커밋 `7872c45`(앱부티크 v13.20 통합판 미러링)
- 범위: 웹앱 폴더 전수. `repo/`·`build/`·`shots/`·`__pycache__/`(로컬 미추적 작업물), `shared/`·`previews/`(공용·증빙 폴더)는 제외. `korea-free-hub/`와 루트 `index.html`은 앱부티크로 보내는 리다이렉트 페이지(앱 아님)로 분류. `app-boutique/`(v13.20)는 지시대로 **읽기 전용** 점검.
- 전수 대상 웹앱: **73개** (그중 72개 코드 보완 + `app-boutique/` 읽기 전용 확인). 표에는 리다이렉트 1개(`korea-free-hub`)를 참고로 함께 표시.

## 1. 전수 조사 요약 (보완 전 → 보완 후)

| 항목 | 보완 전 | 보완 후 |
|---|---:|---:|
| 앱 설치 버튼 상시 노출(숨김 아님) 포함 앱 | 66/73 | 73/73 |
| 환경별 안내 모달 full(인앱·Android·iOS·PC) | 38/73 | 72/73 |
| manifest 링크+파일 정상 | 67/73 | 73/73 |
| sw.js 파일 존재 | 67/73 | 73/73 |
| sw.js 등록(register) | 60/73 | 73/73 |
| sw.js 자기 prefix 캐시 격리 | 9/73 | 73/73 |
| shared/mobile-back.js 포함 | 73/73 | 73/73 |
| 전 항목 충족 | 3/73 | 72/73 |

> 보완 후 "전 항목 충족" 72/73 = `app-boutique`(읽기 전용) 제외 전원. `app-boutique`는 자체 모달에 인앱 브라우저 안내가 없지만 지시대로 수정하지 않음(§4 참고).

## 2. 보완 유형별 내역

1. **버튼 누락 → 공용 FAB 추가 (3개)**: `ansimmedi24`, `dongnaenanoom`, `jiwonradar`
   - 공용 `shared/pwa-install.js`(data-adopt·data-sw) 추가 → 반드시 보이는 `#kfhpi-fab`(오른쪽 아래) 생성 + 모달·배너 연결.
2. **hidden/display:none/beforeinstallprompt 대기 숨김 제거 (4개)**: `ai-call-ready`, `cart-bridge`, `hon-pt`, `shop-one-chat`
   - HTML의 `hidden`/`style="display:none"` 삭제 + 해당 JS의 숨김 토글 제거. 상시 노출, `isStandalone()`·`appinstalled`일 때만 숨김.
3. **버튼은 있으나 클릭 안내 부실(인앱 안내 없는 자체 모달 등) → 공용 환경별 모달로 인계 (34개)**: `agent-phone-desk`, `agentic-commerce-kit`, `ai-bizdesk`, `ai-call-ready`, `ai-clerk`, `ai-ops-guard`, `ai-safety-lab`, `ai-team-builder`, `ai-teamroom`, `asset-atelier`, `barosookbak`, `briefing-times`, `career-counselor-ai`, `cart-bridge`, `customer-memory-ai`, `finishpack-studio`, `health-info-guide`, `hon-pt`, `human-verify-desk`, `insurance-check-pro`, `invest-edu-lab`, `kbeauty-med`, `kcafe-recipes`, `kname-studio`, `kstay-travel`, `lease-advisor-ai`, `local-logistics-ai`, `matjido365`, `misik-hanbakwi`, `pickle-200`, `rent-shield-ai`, `shop-one-chat`, `sorihangul`, `voice-shop-builder`
   - `shared/pwa-install.js`에 새 `data-adopt="1"` 모드를 추가해, 페이지에 이미 있던 앱 설치 버튼(`#btnInstall`·`#installBtnTop`·`#installBtnHero`·`#pwaInstallBtn`·`[data-install]`·`.btn-install` 등)을 찾아 자동으로 공용 모달에 연결(캡처 단계 클릭 가로채기). 버튼을 찾으면 중복 FAB는 만들지 않음.
   - 공용 모달은 4단계 안내: ① Android Chrome `⋮ → 앱 설치/홈 화면에 추가` ② iPhone Safari `공유(□↑) → 홈 화면에 추가` ③ PC Chrome/Edge 설치 아이콘 ④ 인앱 브라우저 `⋮ → Chrome으로 열기`(인앱 UA면 상단 강조 배너 + 모달 상단 경고 박스, `beforeinstallprompt` 있으면 [지금 설치하기] 노출).
4. **자체 버튼 + 공용 FAB 동시 유지(죽은 헤더 버튼 수리) (3개)**: `biz-1st`, `public-demand-1st`, `solar-pension`
   - `solar-pension`·`public-demand-1st`·`biz-1st`는 헤더의 `#btnInstall`이 아무 동작도 하지 않던 상태 → `data-adopt="1" data-keep-fab="1"`로 헤더 버튼도 공용 모달에 연결(기존 FAB 유지).
   - `bomunchae-card`·`pilji-studio-3d`는 기존 자체 버튼이 이미 `PWAInstall.open()`에 연결되어 있어 그대로 둠(SW 격리만 보완).
5. **manifest.webmanifest 누락 보강 (6개)**: `ansimmedi24`, `barosookbak`, `dongnaenanoom`, `jiwonradar`, `matjido365`, `misik-hanbakwi`
   - `barosookbak`(data URI → 정식 파일), `matjido365`·`misik-hanbakwi`(`manifest.json` 링크만 있고 파일 없음 → `manifest.webmanifest`), `ansimmedi24`·`dongnaenanoom`·`jiwonradar`(링크 자체 없음 → 추가). 6개 모두 `icons/`(192·512·maskable·apple-touch 등) 신설 + head 연결.
6. **sw.js 누락 신설 (6개)**: `ansimmedi24`, `barosookbak`, `dongnaenanoom`, `jiwonradar`, `matjido365`, `misik-hanbakwi`
   - 위 6개 앱에 오프라인 셸 SW 신설(자기 prefix 캐시만 삭제·scope 밖 요청 비가로채기·network-first).
7. **sw 등록 누락 보강 (13개)**: `ansimmedi24`, `auction-rebirth`, `dongnaenanoom`, `estate-outlook`, `gongsil-regen`, `jiwonradar`, `kname-studio`, `pickle-200`, `pm-alchemist`, `seedmoney-jump`, `smb-office-hub`, `stay-radar`, `trade-decode`
   - 공용 스크립트 태그에 `data-sw="sw.js"` 추가(auction-rebirth·estate-outlook·gongsil-regen·pm-alchemist·seedmoney-jump·smb-office-hub·stay-radar·trade-decode) / 신규·자체 앱은 `data-sw` 또는 기존 인라인 등록 유지.
8. **서비스워커 캐시 격리(자기 prefix만 삭제) (64개, 기존 SW 58개 패치 + 신설 6개)**: `agent-lead-reply`, `agent-phone-desk`, `ai-bizdesk`, `ai-call-ready`, `ai-clerk`, `ai-ops-guard`, `ai-team-builder`, `ansimmedi24`, `asset-atelier`, `auction-rebirth`, `barosookbak`, `biz-1st`, `briefing-times`, `career-counselor-ai`, `cart-bridge`, `customer-memory-ai`, `dailyfun`, `dongnaenanoom`, `estate-outlook`, `freepark`, `geo-rec-compass`, `gongsil-regen`, `hand-wellness-guide`, `health-info-guide`, `hon-pt`, `human-verify-desk`, `insurance-check-pro`, `invest-edu-lab`, `invitecard`, `item-compass`, `jeongrikok`, `jiwonradar`, `kbeauty-med`, `kbrand-export-ai`, `kcafe-recipes`, `keyword-segong`, `kstay-travel`, `lease-advisor-ai`, `lifetools`, `local-logistics-ai`, `localtrial`, `lucky-drawer`, `matjido365`, `misik-hanbakwi`, `pickle-200`, `pilji-studio-3d`, `pm-alchemist`, `pointradar`, `pricewatch`, `proposal-atelier`, `rent-shield-ai`, `safehome`, `sanjidirect`, `seedmoney-jump`, `seniorjob`, `shop-one-chat`, `silsoncheck`, `smb-office-hub`, `solar-pension`, `sorihangul`, `telecom-save-ai`, `text-stay-book`, `trade-decode`, `voice-shop-builder`
   - 기존 `keys.filter(k => k !== CACHE_NAME)`는 **같은 오리진의 다른 앱 캐시까지 삭제**하던 문제 → `CACHE_PREFIX` 선언 + `k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME`로 교체. 이미 격리된 `app-boutique`·`bomunchae-card`·`public-demand-1st`·`stay-radar`·`agentic-commerce-kit`·`ai-safety-lab`·`ai-teamroom`·`finishpack-studio`·`kname-studio`는 원형 유지.
   - 신설 SW 6개도 동일한 prefix 격리 규칙 적용. 앱별 prefix 충돌 0건(스크립트 검증).
9. **모바일 `← 이전` 버튼**: `shared/mobile-back.js`는 73개 앱 모두 이미 포함(누락 0). 390px에서 우하단 설치 버튼(자체 헤더 버튼 또는 FAB)·좌하단 `← 앱 목록` 겹침 0건(Playwright 실측).

### 공용 스크립트 변경 (`shared/pwa-install.js`)
- 신규 옵션 `data-adopt="1"`: 기존 설치 버튼 자동 인계(캡처 클릭 → `openModal()`, hidden/display:none 해제, 상시 노출 보장, mutation observer로 재숨김 방지, standalone/appinstalled 시에만 숨김). 버튼이 없으면 공용 FAB 자동 생성.
- 신규 옵션 `data-keep-fab="1"`: 자체 버튼과 공용 FAB 동시 유지.
- 인앱 UA 정규식 확장: `/KAKAOTALK|NAVER|Instagram|FBAN|FBAV|FB_IAB|Line\/\d|DaumApps|;\s*wv\)|Pickle|EveryTimeApp|BAND\//i` (카카오톡·네이버 인앱·인스타그램·페이스북·라인·다음·안드로이드 WebView·피클·에브리타임·밴드). `buildBanner()`에서 스타일 주입 누락 버그 수정(버튼을 인계받아 FAB가 없을 때 배너 CSS가 빠지던 문제).

## 3. 전수 점검 표 (보완 전 → 보완 후)

| 앱 | 보완 전 버튼 | 보완 전 안내 | 보완 전 manifest | 보완 전 SW(파일/등록/격리) | 보완 후 버튼 | 보완 후 안내 | 보완 후 SW 격리 | 변경 파일 |
|---|---|---|---|---|---|---|---|---|
| `agent-lead-reply` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `agent-phone-desk` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `agentic-commerce-kit` | 자체 버튼(상시) | full | manifest.webmanifest | O/O/O | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html |
| `ai-bizdesk` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `ai-call-ready` | 숨김 버튼(beforeinstallprompt 게이트) | 부분(누락: 인앱, PC) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `ai-clerk` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `ai-ops-guard` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `ai-safety-lab` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/O | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html |
| `ai-team-builder` | 자체 버튼(상시) | 없음 | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `ai-teamroom` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/O | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html |
| `ansimmedi24` | 없음 | 없음 | 없음 | X/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | apple-touch-icon.png, favicon-32.png, favicon.ico, icon-192.png, icon-512.png, icon-maskable-512.png, index.html, manifest.webmanifest, sw.js |
| `app-boutique` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/O | 자체 버튼(상시) | 부분(누락: 인앱) | O | (읽기 전용 — 변경 없음) |
| `asset-atelier` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `auction-rebirth` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `barosookbak` | 자체 버튼(상시) | 부분(누락: 인앱) | data URI | X/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | apple-touch-icon.png, favicon-32.png, favicon.ico, icon-192.png, icon-512.png, icon-maskable-512.png, index.html, manifest.webmanifest, sw.js |
| `biz-1st` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 FAB | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `bomunchae-card` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/O | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | (변경 없음·읽기 전용) |
| `briefing-times` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `career-counselor-ai` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `cart-bridge` | 자체 버튼(상시) | 없음 | ./manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `customer-memory-ai` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `dailyfun` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `dongnaenanoom` | 없음 | 없음 | 없음 | X/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | apple-touch-icon.png, favicon-32.png, favicon.ico, icon-192.png, icon-512.png, icon-maskable-512.png, index.html, manifest.webmanifest, sw.js |
| `estate-outlook` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `finishpack-studio` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/O | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html |
| `freepark` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `geo-rec-compass` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `gongsil-regen` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `hand-wellness-guide` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `health-info-guide` | 자체 버튼(상시) | 부분(누락: 인앱, iOS, PC) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `hon-pt` | 숨김 버튼(beforeinstallprompt 게이트) | 없음 | ./manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `human-verify-desk` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `insurance-check-pro` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `invest-edu-lab` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `invitecard` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `item-compass` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `jeongrikok` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `jiwonradar` | 없음 | 없음 | 없음 | X/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | apple-touch-icon.png, favicon-32.png, favicon.ico, icon-192.png, icon-512.png, icon-maskable-512.png, index.html, manifest.webmanifest, sw.js |
| `kbeauty-med` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `kbrand-export-ai` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `kcafe-recipes` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `keyword-segong` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `kname-studio` | 자체 버튼(상시) | 부분(누락: 인앱) | ./manifest.webmanifest | O/X/O | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html |
| `korea-free-hub` | 없음 | 없음 | 없음 | O/O/O | 없음 | 없음 | O | (리다이렉트 페이지 — 변경 없음) |
| `kstay-travel` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `lease-advisor-ai` | 자체 버튼(상시) | 부분(누락: 인앱) | ./manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `lifetools` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `local-logistics-ai` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `localtrial` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `lucky-drawer` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `matjido365` | 자체 버튼(상시) | 부분(누락: 인앱) | 링크만(파일 없음: manifest.json) | X/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | apple-touch-icon.png, favicon-32.png, favicon.ico, apple-touch-icon.png, favicon-32.png, favicon.ico, icon-192.png, icon-512.png, icon-maskable-512.png, index.html, manifest.webmanifest, sw.js |
| `misik-hanbakwi` | 자체 버튼(상시) | 부분(누락: 인앱) | 링크만(파일 없음: manifest.json) | X/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | apple-touch-icon.png, favicon-32.png, favicon.ico, apple-touch-icon.png, favicon-32.png, favicon.ico, icon-192.png, icon-512.png, icon-maskable-512.png, index.html, manifest.webmanifest, sw.js |
| `pickle-200` | 자체 버튼(상시) | full | manifest.webmanifest | O/X/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `pilji-studio-3d` | 자체 버튼(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 자체 버튼(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `pm-alchemist` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `pointradar` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `pricewatch` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `proposal-atelier` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `public-demand-1st` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/O | 자체 버튼(상시)+공용 FAB | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html |
| `rent-shield-ai` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `safehome` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `sanjidirect` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `seedmoney-jump` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `seniorjob` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `shop-one-chat` | 숨김 버튼(beforeinstallprompt 게이트) | 없음 | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `silsoncheck` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `smb-office-hub` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `solar-pension` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 FAB | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `sorihangul` | 자체 버튼(상시) | full | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `stay-radar` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/X/O | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html |
| `telecom-save-ai` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `text-stay-book` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | manifest.webmanifest | O/O/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | sw.js |
| `trade-decode` | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | ./manifest.webmanifest | O/X/X | 공용 FAB(상시) | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |
| `voice-shop-builder` | 자체 버튼(상시) | 부분(누락: 인앱) | manifest.webmanifest | O/O/X | 자체 버튼(상시)+공용 모달 | full(공용 모달: 인앱/Android/iOS/PC) | O | index.html, sw.js |

## 4. 예외·미변경 항목
- `app-boutique/` — **읽기 전용 점검 결과**: `#installBtnTop`(헤더)·`#installBtnHero`(히어로) 모두 `hidden` 없음·상시 노출(모바일 390 / 데스크톱 1440 실측 visible). 클릭 시 자체 `#installModal` 열림(Android/iPhone/PC 탭 안내). 다만 자체 모달에는 **인앱 브라우저 안내가 없음**(v13.20 그대로, 지시대로 미수정). `#installStatus`·`#installPromptBtn`(지금 설치하기)·`#panelIphone`·`#panelPc`는 모달 내부의 조건부 표시 요소로 정상.
- `korea-free-hub/index.html` — 앱부티크로 즉시 리다이렉트하는 페이지(앱 아님, 버튼 대상 아님). 루트 `index.html`도 동일 리다이렉트.
- `matjido365`·`misik-hanbakwi` — 보완 전부터 `<script src="/shared/db-tracker.js">`(타 도메인 `sangjun-park-psj.github.io`용 절대경로)가 404 콘솔 오류 1건 발생. 이번 작업과 무관한 기존 사항이며 변경하지 않음(검증에서도 동일 1건만 존재, 그 외 오류 0).
- `barosookbak`·`matjido365`·`misik-hanbakwi`의 인라인 SW 등록은 `https:`에서만 동작(로컬 http 검증은 수동 등록으로 대체 확인).
- 참고: 같은 시각 원격 main에 올라온 `7872c45`(앱부티크 v13.20·스테이쇼츠 편입) 위로 리베이스해 반영. 스테이쇼츠는 이 저장소에 별도 폴더가 없어(앱부티크 카탈로그 링크 항목) 폴더 스캔 대상 아님.

## 5. 검증 결과 (Playwright Chromium — 로컬 정적 서버 `/korea-free-hub/` 경로)

- 원자료: `previews/pwa-audit/verification.json`, `audit.json`
- 모바일 390×844: 71개 앱 OK(버튼 visible→클릭→공용 모달 open→닫힘, 가로 넘침 0, `#mb-back` 겹침 0, JS 오류 0). `matjido365`·`misik-hanbakwi`는 기존 db-tracker 404 1건 외 OK. `pilji-studio-3d`는 자체 버튼 별도 검증 OK. `app-boutique`·`korea-free-hub`는 예외(읽기 전용/리다이렉트).
- 데스크톱 1440×900: 동일 결과(모달 open/close OK, 넘침 0).
- 인앱 UA(KAKAOTALK): 71개 앱에서 상단 인앱 배너 노출 + 모달 내 인앱 안내 표시·닫힘 OK(인앱 배너가 상단 헤더 버튼을 덮는 경우 배너 ✕로 닫은 뒤 버튼 클릭 가능).
- iOS Safari UA: 71개 앱에서 버튼 visible·모달 열기/닫기 OK(iPhone·Safari 안내 문구 있음).
- 서비스워커 격리 런타임 검증(표본 7개: ai-clerk·solar-pension·agent-phone-desk·kbeauty-med·ansimmedi24·barosookbak·matjido365): 자기 prefix의 옛 캐시(`<prefix>old-v0`)만 삭제, 타 앱 캐시(`ZZZ-other-app-shell-v9`, `app-boutique-v13.18-unified`) 보존, 새 `CACHE_NAME` 생성 확인.
- 75개 스크립트(sw.js 74 + `shared/pwa-install.js`) JS 문법 검사 OK.
- 대표 스크린샷: `previews/pwa-audit/01`~`09` PNG 참고.

## 6. 라이브(배포 후) 검증 — GitHub Pages
- 배포 커밋: `3f10b0e236f363117ea9c1b7278d8a7a9faf3a9c` (main) · Pages run `51481780545` — **completed / success**
- 라이브 원자료: `previews/pwa-audit/live-verification.json`
- 라이브 모바일 390 전수(Playwright Chromium): 71개 앱 중 69개 완전 OK + `matjido365`·`misik-hanbakwi`는 버튼·모달 정상이고 기존 db-tracker 404 콘솔 1건만 존재. 모든 앱에서 `manifest` 200·`sw.js` 200(prefix 격리 `indexOf(...)===0` 확인)·`shared/pwa-install.js` 200·SW 등록 `regs>=1` 확인. 가로 넘침 0, `#mb-back` 겹침 0.
- 라이브 대표 모드 검증(8개 앱 × 데스크톱 1440 / 인앱 UA / iOS Safari UA): 전부 OK — 인앱 UA에서 상단 배너 노출·모달 인앱 안내 표시, iOS 안내 문구 존재, 모달 열기/닫기 정상, 넘침 0, 오류 0.
- 라이브 `pilji-studio-3d` 자체 버튼: 모바일 390에서 `#btnInstall` visible → 공용 모달 열림/닫힘 OK.
- 라이브 `app-boutique`(읽기 전용): `#installBtnTop`·`#installBtnHero` visible(숨김 없음) → 자체 `#installModal` 열림 OK.
- 라이브 SW 캐시 격리(표본 `ai-clerk`·`ansimmedi24`): 자기 prefix 옛 캐시만 삭제, 타 앱 캐시(`ZZZ-other-shell-v9`, `app-boutique-v13.20-unified`) 보존, 새 캐시 생성, SW active 확인.

## 7. 상대 측(박상준 님 비서) 리포트와 교차 확인 — 지적 6종 + 인앱 UA

출처: `memory/clones/a605f9ff-parksangjun51/pickle/2026-12-24-1028/received/0-앱부티크_전웹앱_PWA설치버튼_전수조사_2026-12-24.md` (라이브 v13.20 기준 113종 전수, 우리 측 66종 중 6종 보완 요청)

### 7-1. 숨김 3종 (`beforeinstallprompt` 의존) — 전부 해결
| 앱 | 수정 전 | 수정 후 | 라이브 검증(2026-12-24, 390px) |
|---|---|---|---|
| `ai-call-ready` (콜패스포트) | `#btnInstall` `hidden`, JS가 `beforeinstallprompt` 때만 `hidden=false`, 없으면 클릭 시 다시 숨김 | `hidden` 삭제, 숨김 토글 제거, `data-adopt="1"` 공용 모달 연결, SW prefix 격리 | 버튼 visible ✓ → 공용 모달(인앱·Android·iOS·PC) 열림/닫힘 ✓, 오류 0, 넘침 0 |
| `hon-pt` (혼피티) | `#btnInstall style="display:none"`, `beforeinstallprompt` 때만 표시, 대체 토스트 | `display:none` 삭제, 공용 모달 연결, SW prefix 격리 | 버튼 visible ✓ → 공용 모달 열림/닫힘 ✓, 오류 0, 넘침 0 |
| `cart-bridge` (카트브릿지) | `#btnInstall display:none`(이벤트 때만), `#btnInstall2` 숨겨진 패널 안 | `display:none` 삭제, `#btnInstall`·`#btnInstall2` 공용 모달 인계(패널 안 `#btnInstall2`는 패널 열림 시 동작), SW prefix 격리 | `#btnInstall` visible ✓ → 공용 모달 열림/닫힘 ✓, 오류 0, 넘침 0 |

### 7-2. 안내 모달 미구현·토스트만 3종 — 전부 해결
| 앱 | 수정 전 | 수정 후 | 라이브 검증(2026-12-24, 390px) |
|---|---|---|---|
| `health-info-guide` (진료첫단추) | `#installBtn` 보임, 클릭 시 토스트 한 줄만(모달 없음) | `data-adopt="1"` 공용 모달 연결(4단계 안내), SW prefix 격리 | 버튼 visible ✓ → 공용 모달 열림/닫힘 ✓, 오류 0, 넘침 0 |
| `shop-one-chat` (한줄점장) | `#installBtn` 초기 `hidden` 후 1.2초 JS 표시, 클릭 시 토스트만 | `hidden` 삭제·1.2초 표시 타이머 제거(즉시 상시 노출), 공용 모달 연결, SW prefix 격리 | 버튼 visible ✓ → 공용 모달 열림/닫힘 ✓, 오류 0, 넘침 0 |
| `ai-team-builder` (팀지도) | `#installBtn` 보임, 클릭 시 토스트만 | `data-adopt="1"` 공용 모달 연결, SW prefix 격리 | 버튼 visible ✓ → 공용 모달 열림/닫힘 ✓, 오류 0, 넘침 0 |

### 7-3. 인앱 브라우저 감지 정규식 — 지적 범위 전부 포함
- 최종 정규식(`shared/pwa-install.js` → `isInApp()`): `/KAKAOTALK|NAVER|Instagram|FBAN|FBAV|FB_IAB|Line\/\d|DaumApps|;\s*wv\)|Pickle|EveryTimeApp|BAND\//i`
- UA별 실측(로컬, `previews/pwa-audit/inapp-ua-matrix.json`): 카카오톡·Pickle·EveryTimeApp·`BAND/`·`NAVER(in-app)`·`NAVER`·Android `; wv)`·Line·Instagram → `isInApp=true` + 상단 인앱 배너 표시 ✓ / 일반 Android Chrome·iOS Safari → `false`(배너 없음) ✓.
