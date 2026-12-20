# AI 팀룸 — AI TeamRoom

소상공인·1인 창업자를 위한 무료 워크스페이스 웹앱(PWA). `index.html` 단일 파일 + `manifest.webmanifest` + `sw.js` + `icons/`(3종).

- 라이브: https://a01047442488-oss.github.io/korea-free-hub/ai-teamroom/
- 구성: ① 업종별 AI 직원 11명 자동 편성(7개 업종) ② 반복 업무 50개 템플릿 보드(매일 17·매주 20·매월 13) ③ 주간 루틴표 & 월 절감 시간·가치 시뮬레이터 ④ JSON/텍스트 설계도 내려받기
- 저장: 브라우저 localStorage `aiteamroom.v1` (서버 전송 없음)
- 외부 CDN/폰트/API 요청 없음. 복사는 `execCommand('copy')` + 인라인 폴백 모달.
- 정직 표기: 실제 외부 메일·슬랙 자동 발송 대신, ChatGPT·Claude·Gemini 등 AI에 바로 붙여 넣어 쓰는 팀 역할·반복 업무 설계 및 프롬프트 패키지 도구입니다.
- 서비스워커 캐시: `aiteamroom-shell-v1`
