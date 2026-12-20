# 보이스샵 빌더 — VoiceShop Builder

전 세계 대화·음성 기반 소상공인 웹앱 빌더(GoDaddy Airo AI Builder·Durable·Wix AI·Shopify Magic·Framer AI) 조사를 바탕으로 만든 무료 한국형 「말 한 줄 → 내 가게 웹앱」 빌더 PWA. `index.html` 단일 파일 + `manifest.webmanifest` + `sw.js` + `icons/`(3종).

- 라이브: https://a01047442488-oss.github.io/korea-free-hub/voice-shop-builder/
- 구성
  - **① 🎙️ 만들기**: 업종 프리셋 5종(카페·식당·펜션·네일/뷰티·공방) + 자연어 한 줄 입력(브라우저 내장 규칙 파서 + Web Speech API 음성 입력, 미지원 브라우저는 텍스트 폴백) → 실시간 모바일 매장 미리보기(iframe srcdoc)
  - **② ✏️ 편집**: 가게 이름·업종·한 줄 소개·연락처(선택), 배지·편의시설, 메뉴·상품(펜션은 객실·요금), 영업시간, 예약 안내, 지도·오시는 길 카드 편집 + 컬러 테마 4종(코랄 앰버·딥 네이비·세이지 그린·로즈 블라썸)
  - **③ 📤 내보내기**: 외부 요청 0인 독립 `.html` 매장 웹페이지 다운로드, 홍보·QR 안내 문구 복사(`execCommand('copy')` + 폴백), 배포 3단계 안내
  - **④ 🌍 글로벌 비교**: GoDaddy Airo AI Builder(2026-12-16 F&B 출시)·Durable·Wix AI·Shopify Magic·Framer AI 공개 기능·요금 비교(확인 안 된 값은 `공개 미확인`)
- 저장: 브라우저 `localStorage['voiceshop.v1']` (서버 전송 없음)
- 외부 CDN/폰트/API 요청 없음. `alert/confirm/prompt`·`navigator.clipboard`·`window.open` 미사용.
- 정직 표기: 내보낸 HTML은 정적 페이지이며 실제 호스팅·도메인·결제·예약 접수 서버는 포함하지 않는다. 예약은 방문자가 만든 문의 문구를 전화·문자로 보내는 방식이다.
- 서비스워커 캐시: `voiceshop-shell-v1`
