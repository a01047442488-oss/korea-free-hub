/* K-Name Studio — 정적 데이터 (외부 요청 0건, 전부 로컬) */
(function () {
  'use strict';
  var KN = (window.KN = window.KN || {});

  /* ── 성씨 ── */
  KN.SURNAMES = [
    { ko: '김', ro: 'Kim', hanja: '金', mean: { ko: '금빛', en: 'golden' } },
    { ko: '이', ro: 'Lee', hanja: '李', mean: { ko: '오얏꽃', en: 'plum blossom' } },
    { ko: '박', ro: 'Park', hanja: '朴', mean: { ko: '순박함', en: 'sincerity' } },
    { ko: '최', ro: 'Choi', hanja: '崔', mean: { ko: '높음', en: 'loftiness' } },
    { ko: '정', ro: 'Jung', hanja: '鄭', mean: { ko: '곧음', en: 'uprightness' } },
    { ko: '강', ro: 'Kang', hanja: '姜', mean: { ko: '굳셈', en: 'strength' } },
    { ko: '조', ro: 'Cho', hanja: '趙', mean: { ko: '빛남', en: 'brightness' } },
    { ko: '윤', ro: 'Yoon', hanja: '尹', mean: { ko: '다스림', en: 'graceful order' } },
    { ko: '장', ro: 'Jang', hanja: '張', mean: { ko: '펼침', en: 'unfolding' } },
    { ko: '임', ro: 'Lim', hanja: '林', mean: { ko: '숲', en: 'forest' } },
    { ko: '한', ro: 'Han', hanja: '韓', mean: { ko: '큼', en: 'greatness' } },
    { ko: '오', ro: 'Oh', hanja: '吳', mean: { ko: '하늘처럼 넓음', en: 'sky-wide' } },
    { ko: '서', ro: 'Seo', hanja: '徐', mean: { ko: '여유로움', en: 'unhurried grace' } },
    { ko: '신', ro: 'Shin', hanja: '申', mean: { ko: '펼쳐 나아감', en: 'unfolding' } },
    { ko: '권', ro: 'Kwon', hanja: '權', mean: { ko: '든든한 힘', en: 'strength' } },
    { ko: '황', ro: 'Hwang', hanja: '黃', mean: { ko: '황금빛', en: 'golden hue' } },
    { ko: '안', ro: 'Ahn', hanja: '安', mean: { ko: '편안함', en: 'peace' } },
    { ko: '송', ro: 'Song', hanja: '宋', mean: { ko: '빛나는 노래', en: 'bright song' } },
    { ko: '류', ro: 'Ryu', hanja: '柳', mean: { ko: '버드나무', en: 'willow' } },
    { ko: '홍', ro: 'Hong', hanja: '洪', mean: { ko: '넓은 물', en: 'wide water' } }
  ];

  /* ── 이름 음절 풀 ──
     tags: wisdom warmth courage light harmony freedom creativity calm
     styles: classic warm trendy nature
     g: n(중성) f(여성) m(남성)
     nat: true 면 한자 없는 순우리말 음절 */
  KN.SYLLABLES = [
    { ko: '서', ro: 'Seo', hanja: '瑞', mean: { ko: '상서로움', en: 'auspiciousness' }, tags: ['wisdom', 'light'], styles: ['classic', 'nature'], g: 'n' },
    { ko: '연', ro: 'Yeon', hanja: '姸', mean: { ko: '고운 빛', en: 'beautiful glow' }, tags: ['warmth', 'harmony'], styles: ['classic', 'warm'], g: 'f' },
    { ko: '지', ro: 'Ji', hanja: '智', mean: { ko: '지혜', en: 'wisdom' }, tags: ['wisdom'], styles: ['classic', 'trendy'], g: 'n' },
    { ko: '우', ro: 'Woo', hanja: '祐', mean: { ko: '복', en: 'blessing' }, tags: ['warmth', 'courage'], styles: ['classic', 'warm'], g: 'n' },
    { ko: '준', ro: 'Jun', hanja: '俊', mean: { ko: '빼어남', en: 'excellence' }, tags: ['courage', 'light'], styles: ['trendy', 'classic'], g: 'm' },
    { ko: '민', ro: 'Min', hanja: '敏', mean: { ko: '재치', en: 'quick wit' }, tags: ['wisdom', 'creativity'], styles: ['trendy', 'warm'], g: 'n' },
    { ko: '수', ro: 'Su', hanja: '秀', mean: { ko: '빼어난 기품', en: 'refined grace' }, tags: ['light', 'calm'], styles: ['classic', 'nature'], g: 'n' },
    { ko: '아', ro: 'Ah', hanja: '雅', mean: { ko: '우아함', en: 'elegance' }, tags: ['harmony', 'warmth'], styles: ['warm', 'trendy'], g: 'f' },
    { ko: '윤', ro: 'Yun', hanja: '潤', mean: { ko: '윤택함', en: 'richness' }, tags: ['calm', 'harmony'], styles: ['classic', 'nature'], g: 'n' },
    { ko: '하', ro: 'Ha', hanja: '夏', mean: { ko: '여름', en: 'summer' }, tags: ['freedom', 'light'], styles: ['trendy', 'nature'], g: 'n' },
    { ko: '은', ro: 'Eun', hanja: '恩', mean: { ko: '은혜', en: 'grace' }, tags: ['warmth', 'harmony'], styles: ['classic', 'warm'], g: 'f' },
    { ko: '채', ro: 'Chae', hanja: '彩', mean: { ko: '고운 빛깔', en: 'vivid color' }, tags: ['creativity', 'light'], styles: ['trendy', 'warm'], g: 'f' },
    { ko: '율', ro: 'Yul', hanja: '律', mean: { ko: '가락', en: 'rhythm' }, tags: ['creativity', 'harmony'], styles: ['trendy'], g: 'n' },
    { ko: '담', ro: 'Dam', hanja: '淡', mean: { ko: '맑음', en: 'clarity' }, tags: ['calm'], styles: ['nature'], g: 'n' },
    { ko: '솔', ro: 'Sol', hanja: '', nat: true, mean: { ko: '소나무', en: 'pine tree' }, tags: ['calm', 'freedom'], styles: ['nature'], g: 'n' },
    { ko: '봄', ro: 'Bom', hanja: '', nat: true, mean: { ko: '봄', en: 'springtime' }, tags: ['warmth', 'light'], styles: ['nature', 'warm'], g: 'f' },
    { ko: '별', ro: 'Byeol', hanja: '', nat: true, mean: { ko: '별', en: 'star' }, tags: ['light', 'freedom'], styles: ['nature', 'trendy'], g: 'n' },
    { ko: '늘', ro: 'Neul', hanja: '', nat: true, mean: { ko: '늘', en: 'always' }, tags: ['calm', 'harmony'], styles: ['nature'], g: 'n' },
    { ko: '다', ro: 'Da', hanja: '多', mean: { ko: '풍요로움', en: 'abundance' }, tags: ['warmth', 'light'], styles: ['warm', 'trendy'], g: 'f' },
    { ko: '라', ro: 'Ra', hanja: '羅', mean: { ko: '고운 결', en: 'silken texture' }, tags: ['creativity', 'freedom'], styles: ['trendy'], g: 'f' },
    { ko: '시', ro: 'Si', hanja: '詩', mean: { ko: '시', en: 'poem' }, tags: ['creativity', 'light'], styles: ['nature', 'warm'], g: 'f' },
    { ko: '원', ro: 'Won', hanja: '元', mean: { ko: '으뜸', en: 'foremost' }, tags: ['courage', 'wisdom'], styles: ['classic'], g: 'm' },
    { ko: '현', ro: 'Hyeon', hanja: '賢', mean: { ko: '어짊', en: 'good sense' }, tags: ['wisdom', 'calm'], styles: ['classic'], g: 'n' },
    { ko: '진', ro: 'Jin', hanja: '眞', mean: { ko: '참됨', en: 'truth' }, tags: ['courage', 'calm'], styles: ['classic'], g: 'n' },
    { ko: '영', ro: 'Yeong', hanja: '榮', mean: { ko: '영화로움', en: 'glory' }, tags: ['light', 'courage'], styles: ['classic'], g: 'n' },
    { ko: '희', ro: 'Hee', hanja: '熙', mean: { ko: '빛남', en: 'brightness' }, tags: ['light', 'warmth'], styles: ['classic', 'warm'], g: 'f' },
    { ko: '정', ro: 'Jeong', hanja: '貞', mean: { ko: '곧음', en: 'integrity' }, tags: ['calm', 'wisdom'], styles: ['classic'], g: 'f' },
    { ko: '경', ro: 'Gyeong', hanja: '景', mean: { ko: '햇살', en: 'sunlight' }, tags: ['light', 'calm'], styles: ['classic', 'nature'], g: 'n' },
    { ko: '태', ro: 'Tae', hanja: '泰', mean: { ko: '큼', en: 'greatness' }, tags: ['courage', 'harmony'], styles: ['classic'], g: 'm' },
    { ko: '호', ro: 'Ho', hanja: '浩', mean: { ko: '넓음', en: 'vastness' }, tags: ['freedom', 'courage'], styles: ['classic'], g: 'm' },
    { ko: '건', ro: 'Geon', hanja: '健', mean: { ko: '굳셈', en: 'vigor' }, tags: ['courage'], styles: ['trendy'], g: 'm' },
    { ko: '래', ro: 'Rae', hanja: '來', mean: { ko: '다가옴', en: 'what is to come' }, tags: ['freedom'], styles: ['trendy'], g: 'n' },
    { ko: '린', ro: 'Rin', hanja: '潾', mean: { ko: '맑은 물', en: 'clear water' }, tags: ['calm', 'light'], styles: ['nature', 'trendy'], g: 'f' },
    { ko: '슬', ro: 'Seul', hanja: '瑟', mean: { ko: '거문고', en: 'geomungo zither' }, tags: ['creativity', 'calm'], styles: ['nature'], g: 'f' },
    { ko: '가', ro: 'Ga', hanja: '嘉', mean: { ko: '아름다움', en: 'admirableness' }, tags: ['warmth', 'light'], styles: ['warm', 'trendy'], g: 'f' },
    { ko: '나', ro: 'Na', hanja: '娜', mean: { ko: '아리따움', en: 'loveliness' }, tags: ['warmth', 'freedom'], styles: ['warm', 'trendy'], g: 'f' },
    { ko: '도', ro: 'Do', hanja: '道', mean: { ko: '길', en: 'path' }, tags: ['wisdom', 'calm'], styles: ['classic'], g: 'n' },
    { ko: '온', ro: 'On', hanja: '溫', mean: { ko: '따뜻함', en: 'warmth' }, tags: ['warmth', 'harmony'], styles: ['warm', 'trendy'], g: 'n' },
    { ko: '해', ro: 'Hae', hanja: '海', mean: { ko: '바다', en: 'sea' }, tags: ['freedom', 'calm'], styles: ['nature'], g: 'n' },
    { ko: '산', ro: 'San', hanja: '山', mean: { ko: '뫼', en: 'mountain' }, tags: ['calm', 'courage'], styles: ['nature'], g: 'm' },
    { ko: '강', ro: 'Gang', hanja: '江', mean: { ko: '강', en: 'river' }, tags: ['freedom', 'courage'], styles: ['nature'], g: 'm' },
    { ko: '단', ro: 'Dan', hanja: '丹', mean: { ko: '붉은빛', en: 'crimson' }, tags: ['warmth', 'courage'], styles: ['trendy'], g: 'n' },
    { ko: '빈', ro: 'Bin', hanja: '彬', mean: { ko: '빛나고 예의 바름', en: 'courteous brightness' }, tags: ['light', 'harmony'], styles: ['trendy'], g: 'n' },
    { ko: '선', ro: 'Seon', hanja: '善', mean: { ko: '착함', en: 'goodness' }, tags: ['warmth', 'harmony'], styles: ['classic'], g: 'n' },
    { ko: '혜', ro: 'Hye', hanja: '慧', mean: { ko: '슬기', en: 'insight' }, tags: ['wisdom', 'warmth'], styles: ['classic'], g: 'f' },
    { ko: '주', ro: 'Ju', hanja: '珠', mean: { ko: '구슬', en: 'pearl' }, tags: ['light', 'calm'], styles: ['classic', 'trendy'], g: 'f' },
    { ko: '안', ro: 'An', hanja: '安', mean: { ko: '평안', en: 'peace' }, tags: ['calm', 'harmony'], styles: ['warm'], g: 'n' },
    { ko: '유', ro: 'Yu', hanja: '柔', mean: { ko: '부드러움', en: 'softness' }, tags: ['warmth', 'calm'], styles: ['warm'], g: 'f' },
    { ko: '결', ro: 'Gyeol', hanja: '潔', mean: { ko: '맑음', en: 'purity' }, tags: ['calm', 'harmony'], styles: ['trendy', 'nature'], g: 'n' },
    { ko: '설', ro: 'Seol', hanja: '雪', mean: { ko: '눈', en: 'snow' }, tags: ['calm', 'light'], styles: ['nature'], g: 'n' },
    { ko: '청', ro: 'Cheong', hanja: '淸', mean: { ko: '맑음', en: 'clear blue' }, tags: ['calm', 'light'], styles: ['nature'], g: 'm' },
    { ko: '명', ro: 'Myeong', hanja: '明', mean: { ko: '밝음', en: 'brightness' }, tags: ['light', 'wisdom'], styles: ['classic'], g: 'n' },
    { ko: '림', ro: 'Rim', hanja: '林', mean: { ko: '숲', en: 'forest' }, tags: ['calm', 'freedom'], styles: ['nature'], g: 'n' },
    { ko: '송', ro: 'Song', hanja: '松', mean: { ko: '소나무', en: 'pine' }, tags: ['calm', 'courage'], styles: ['nature'], g: 'n' },
    { ko: '백', ro: 'Baek', hanja: '白', mean: { ko: '흰빛', en: 'pure white' }, tags: ['calm', 'light'], styles: ['nature'], g: 'n' },
    { ko: '옥', ro: 'Ok', hanja: '玉', mean: { ko: '구슬', en: 'jade' }, tags: ['light', 'calm'], styles: ['classic'], g: 'f' },
    { ko: '금', ro: 'Geum', hanja: '錦', mean: { ko: '비단', en: 'brocade' }, tags: ['light', 'creativity'], styles: ['classic'], g: 'f' },
    { ko: '보', ro: 'Bo', hanja: '寶', mean: { ko: '보배', en: 'treasure' }, tags: ['warmth', 'light'], styles: ['warm'], g: 'n' },
    { ko: '미', ro: 'Mi', hanja: '美', mean: { ko: '아름다움', en: 'beauty' }, tags: ['harmony', 'creativity'], styles: ['warm', 'trendy'], g: 'f' },
    { ko: '소', ro: 'So', hanja: '素', mean: { ko: '본디', en: 'simplicity' }, tags: ['calm', 'creativity'], styles: ['nature', 'trendy'], g: 'f' },
    { ko: '찬', ro: 'Chan', hanja: '燦', mean: { ko: '빛남', en: 'radiance' }, tags: ['light', 'courage'], styles: ['trendy'], g: 'm' },
    { ko: '혁', ro: 'Hyeok', hanja: '赫', mean: { ko: '빛남', en: 'brilliance' }, tags: ['light', 'courage'], styles: ['trendy'], g: 'm' },
    { ko: '승', ro: 'Seung', hanja: '昇', mean: { ko: '오름', en: 'rising' }, tags: ['courage', 'light'], styles: ['trendy'], g: 'm' },
    { ko: '월', ro: 'Wol', hanja: '月', mean: { ko: '달', en: 'moon' }, tags: ['calm', 'light'], styles: ['nature'], g: 'n' },
    { ko: '예', ro: 'Ye', hanja: '藝', mean: { ko: '재주', en: 'artistry' }, tags: ['creativity', 'harmony'], styles: ['classic', 'warm'], g: 'f' },
    { ko: '재', ro: 'Jae', hanja: '才', mean: { ko: '재주', en: 'talent' }, tags: ['creativity', 'wisdom'], styles: ['trendy', 'classic'], g: 'n' }
  ];

  /* ── 큐레이션된 자연스러운 두 글자 이름 (음절 풀에서 자동 태그 계산) ── */
  KN.CURATED_NAMES = [
    '서연', '서윤', '서아', '서현', '서은', '서진', '서희', '서린', '서영', '서우', '서하', '서율', '서안', '서온', '지우', '지연', '지윤', '지은', '지수', '지아', '지안', '지영', '지현', '지희', '지율', '지온', '지민', '지혁', '지찬', '지승', '지호', '지준', '하은', '하린', '하윤', '하연', '하영', '하준', '하진', '하온', '하율', '하안', '하서', '하나', '하미', '하수', '하월', '하결', '예린', '예은', '예나', '예서', '예원', '예온', '예미', '예주', '예선', '예안', '수아', '수연', '수빈', '수린', '수민', '수현', '수진', '수희', '수온', '수정', '수영', '수하', '수안', '수월', '수결', '아린', '아윤', '아연', '아영', '아현', '아민', '아진', '아서', '아율', '은서', '은채', '은하', '은유', '은아', '은주', '은설', '은혜', '채원', '채린', '채아', '채은', '채희', '채윤', '채연', '채미', '채수', '채가', '소연', '소율', '소미', '소민', '소하', '소현', '소영', '소진', '소주', '소은', '소안', '소결', '소월', '미소', '미나', '미연', '미주', '미선', '미영', '미혜', '미온', '미채', '미설', '나연', '나은', '나린', '나영', '나율', '나현', '나미', '나희', '나윤', '다은', '다연', '다솔', '다영', '다희', '다미', '다나', '다온', '다혜', '다봄', '다원', '다율', '라희', '라연', '라미', '라은', '라원', '라윤', '보미', '보라', '보영', '보현', '보민', '보희', '보아', '보예', '시우', '시연', '시은', '시아', '시윤', '시원', '시현', '시영', '시하', '시온', '시안', '시율', '시진', '시선', '시예', '시미', '시월', '유진', '유나', '유하', '유주', '유림', '유빈', '유선', '유월', '유안', '유미', '유아', '유재', '유영', '유정', '유희', '유솔', '유결', '온유', '온서', '온하', '온수', '온미', '온채', '온아', '연우', '연서', '연희', '연수', '연아', '연민', '연준', '연하', '연율', '연안', '연온', '선우', '선재', '선민', '선호', '선영', '선아', '선율', '선유', '선혜', '선미', '선주', '선예', '가희', '가은', '가연', '가윤', '가빈', '가영', '가현', '가민', '가서', '안나', '준서', '준우', '준영', '준혁', '준호', '준수', '준민', '준현', '준희', '준율', '민준', '민서', '민재', '민수', '민호', '민혁', '민찬', '민우', '민결', '민채', '민율', '민하', '민아', '현우', '현준', '현서', '현민', '현수', '현태', '현진', '현영', '현빈', '현호', '현찬', '현승', '현도', '현담', '우진', '우빈', '우영', '우현', '우찬', '우준', '우민', '우서', '우호', '우담', '재원', '재현', '재민', '재우', '재호', '재혁', '재찬', '재승', '재영', '재빈', '재온', '태호', '태준', '태윤', '태민', '태현', '태우', '태영', '태진', '태원', '태혁', '태승', '태찬', '태산', '태강', '태결', '호준', '호연', '호진', '호영', '호민', '호윤', '호빈', '호산', '영준', '영민', '영현', '영호', '영우', '영진', '영재', '영수', '영찬', '영혁', '영승', '영원', '도윤', '도준', '도현', '도영', '도민', '도우', '도혁', '도호', '도재', '도진', '도원', '도아', '도율', '진우', '진호', '진혁', '진민', '진영', '진준', '진현', '진원', '진서', '진수', '건우', '건호', '건민', '건희', '건준', '건영', '건혁', '건수', '승우', '승준', '승현', '승민', '승호', '승윤', '승재', '승원', '승찬', '승연', '승하', '승아', '찬우', '찬영', '찬민', '찬현', '찬호', '찬결', '찬서', '찬준', '찬수', '찬희', '혁준', '혁민', '혁현', '혁우', '혁진', '혁재', '혁찬', '원준', '원민', '원우', '원호', '원영', '원진', '원재', '원혁', '원찬', '원서', '강민', '강준', '강우', '강호', '강현', '강영', '강혁', '강산', '강원', '강서', '해준', '해민', '해윤', '해온', '해원', '해영', '해강', '해빈', '해찬', '해림', '해수', '청우'
  ];

  /* ── 스타일 ── */
  KN.STYLES = [
    { id: 'classic', ko: '클래식·품격', en: 'Classic & Elegant', noteKo: '한자 뜻이 우아하고 격식 있는 이름', noteEn: 'Refined names with graceful Hanja meaning' },
    { id: 'warm', ko: '부드럽고 따뜻한', en: 'Soft & Warm', noteKo: '부르면 미소가 지어지는 다정한 이름', noteEn: 'Gentle names that feel like a warm smile' },
    { id: 'trendy', ko: '트렌디·모던', en: 'Trendy & Modern', noteKo: '요즘 K-드라마 주인공 같은 세련된 감각', noteEn: 'Fresh, modern names like a K-drama lead' },
    { id: 'nature', ko: '자연·시적', en: 'Nature & Poetic', noteKo: '하늘·바다·나무처럼 시적인 감성', noteEn: 'Poetic names drawn from sky, sea, and trees' }
  ];

  /* ── 성격 키워드 ── */
  KN.KEYWORDS = [
    { id: 'wisdom', ko: '지혜', en: 'Wisdom', icon: '🧠', phrase: { ko: '단단한 지혜', en: 'quiet wisdom' } },
    { id: 'warmth', ko: '따뜻함', en: 'Warmth', icon: '🌷', phrase: { ko: '포근한 다정함', en: 'soft warmth' } },
    { id: 'courage', ko: '용기', en: 'Courage', icon: '🔥', phrase: { ko: '단단한 용기', en: 'steady courage' } },
    { id: 'light', ko: '빛', en: 'Light', icon: '✨', phrase: { ko: '환한 빛', en: 'gentle light' } },
    { id: 'harmony', ko: '조화', en: 'Harmony', icon: '🎐', phrase: { ko: '잔잔한 조화', en: 'easy harmony' } },
    { id: 'freedom', ko: '자유', en: 'Freedom', icon: '🕊️', phrase: { ko: '바람 같은 자유', en: 'free-spirited air' } },
    { id: 'creativity', ko: '창의', en: 'Creativity', icon: '🎨', phrase: { ko: '반짝이는 창의력', en: 'playful creativity' } },
    { id: 'calm', ko: '차분함', en: 'Calm', icon: '🌿', phrase: { ko: '깊은 차분함', en: 'deep calm' } }
  ];

  /* ── 12지신 ── index 0 = 쥐 (연도 - 4) % 12 ── */
  KN.ZODIAC = [
    {
      emoji: '🐭', ko: '쥐', koLabel: '쥐띠', en: 'Rat', enLabel: 'Year of the Rat',
      gift: { ko: '번뜩이는 재치', en: 'quick wit' },
      kw: { ko: ['재치', '눈치', '부지런함', '사교성'], en: ['Quick-witted', 'Observant', 'Diligent', 'Sociable'] },
      desc: {
        ko: '쥐띠는 작은 것도 놓치지 않는 관찰력과 유쾌한 재치로 사랑받는 띠예요. 새로운 기회를 남보다 먼저 알아보고, 사람들 사이에서 분위기를 부드럽게 만드는 재주가 있어요.',
        en: 'Rat signs are loved for their sharp observation and playful charm. You spot opportunities before anyone else and have a gift for making any room feel easy and lively.'
      },
      vibe: {
        ko: 'K-드라마 속 한 수 앞서 움직이는 두뇌파 — 서랍엔 항상 간식이 숨겨져 있는 타입!',
        en: 'The quick-thinking strategist of a K-drama office — always two steps ahead, with a secret snack stash in the drawer.'
      },
      best: [4, 8, 1], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐮', ko: '소', koLabel: '소띠', en: 'Ox', enLabel: 'Year of the Ox',
      gift: { ko: '듬직한 꾸준함', en: 'steady patience' },
      kw: { ko: ['성실', '신뢰', '인내', '든든함'], en: ['Dependable', 'Sincere', 'Patient', 'Grounded'] },
      desc: {
        ko: '소띠는 한 번 맡은 일을 묵묵히 끝까지 해내는 신뢰의 아이콘이에요. 말수는 적어도 곁에 있으면 마음이 놓이는, 시간이 갈수록 더 빛나는 띠예요.',
        en: 'Ox signs are the quiet rock of any team — you finish what you start and keep your word. You do not need the spotlight: people simply feel calmer and safer beside you.'
      },
      vibe: {
        ko: '힐링 K-드라마의 조용한 주인공 — 한옥 카페의 느린 아침, 끝까지 지키는 의리!',
        en: 'The calm lead of a healing K-drama — slow mornings at a hanok café and loyalty that lasts to the final episode.'
      },
      best: [5, 9, 0], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐯', ko: '호랑이', koLabel: '호랑이띠', en: 'Tiger', enLabel: 'Year of the Tiger',
      gift: { ko: '과감한 용기', en: 'bold courage' },
      kw: { ko: ['용기', '열정', '카리스마', '정의감'], en: ['Brave', 'Passionate', 'Charismatic', 'Fair-minded'] },
      desc: {
        ko: '호랑이띠는 두려움보다 설렘을 먼저 느끼는 타고난 모험가예요. 앞장서서 길을 열고 약한 쪽을 지켜 주는 당당함으로 주변의 신뢰를 모아요.',
        en: 'Tiger signs feel excitement before fear — a born trailblazer. You step up first, open the path, and look after the underdog, which is why people naturally rally behind you.'
      },
      vibe: {
        ko: '사극 속 주인공의 등장 — 바람을 가르는 망토와 반드시 통하는 정의감!',
        en: 'The hero entrance of a sageuk (historical drama) — a cloak cutting through the wind and a heart that always chooses right.'
      },
      best: [6, 10, 11], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐰', ko: '토끼', koLabel: '토끼띠', en: 'Rabbit', enLabel: 'Year of the Rabbit',
      gift: { ko: '다정한 세심함', en: 'gentle care' },
      kw: { ko: ['다정함', '섬세함', '평화', '센스'], en: ['Gentle', 'Attentive', 'Peaceful', 'Tasteful'] },
      desc: {
        ko: '토끼띠는 상대의 기분을 한 번에 읽고 부드럽게 감싸 주는 다정한 띠예요. 예쁜 것, 조용한 것, 편안한 것에 대한 감각이 뛰어나고 사람들 사이의 갈등을 슬쩍 풀어 주곤 해요.',
        en: 'Rabbit signs read a room instantly and soften it with grace. You have an eye for lovely, quiet things and a quiet talent for dissolving tension before anyone notices.'
      },
      vibe: {
        ko: '캠퍼스 로맨스의 설레는 주인공 — 파스텔 니트, 조심스러운 말투, 주머니 속 행운 부적!',
        en: 'The sweet lead of a campus romance — pastel sweaters, careful words, and a lucky charm tucked in your pocket.'
      },
      best: [7, 11, 10], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐲', ko: '용', koLabel: '용띠', en: 'Dragon', enLabel: 'Year of the Dragon',
      gift: { ko: '큰 그림의 자신감', en: 'big-picture confidence' },
      kw: { ko: ['야망', '자신감', '상상력', '리더십'], en: ['Ambitious', 'Confident', 'Imaginative', 'Natural leader'] },
      desc: {
        ko: '용띠는 판을 크게 보는 상상력과 밀고 나가는 추진력이 남다른 띠예요. 존재감 자체가 에너지가 되어 주변 사람들에게 “나도 해 볼까?” 하는 용기를 줘요.',
        en: 'Dragon signs dream at scale and move with remarkable drive. Your presence alone lifts the energy of a room and gives others the courage to try bigger things.'
      },
      vibe: {
        ko: '판타지 K-드라마의 대미를 장식하는 주인공 — 웅장한 OST와 당신만을 위해 준비된 무대!',
        en: 'The grand finale of a fantasy K-drama — a soaring soundtrack and a stage that feels made just for you.'
      },
      best: [0, 8, 9], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐍', ko: '뱀', koLabel: '뱀띠', en: 'Snake', enLabel: 'Year of the Snake',
      gift: { ko: '예리한 직감', en: 'sharp intuition' },
      kw: { ko: ['지혜', '직감', '우아함', '신비'], en: ['Wise', 'Intuitive', 'Elegant', 'Mysterious'] },
      desc: {
        ko: '뱀띠는 말보다 눈빛으로 더 많이 읽는, 조용하고 깊은 매력의 소유자예요. 겉은 차분한데 속에는 남다른 통찰과 세련된 취향이 숨어 있어요.',
        en: 'Snake signs read more with a glance than with words. Calm on the surface, you hold a deep, independent mind and a taste for beautifully considered things.'
      },
      vibe: {
        ko: '느와르 스릴러의 쿨한 캐릭터 — 적은 대사, 날카로운 감각, 완벽한 스타일링!',
        en: 'The cool, composed character of a noir thriller — few words, sharp instincts, immaculate styling.'
      },
      best: [1, 9, 8], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐴', ko: '말', koLabel: '말띠', en: 'Horse', enLabel: 'Year of the Horse',
      gift: { ko: '신나는 활력', en: 'sparkling energy' },
      kw: { ko: ['활력', '자유', '쾌활함', '도전'], en: ['Energetic', 'Free-spirited', 'Cheerful', 'Adventurous'] },
      desc: {
        ko: '말띠는 가만히 있는 것보다 바람을 가르는 게 어울리는 자유로운 영혼이에요. 밝은 기세로 사람들의 기분을 끌어올리고, 새로움을 향해 거침없이 달려가요.',
        en: 'Horse signs are free spirits who shine in motion. Your bright momentum lifts everyone around you and you run toward new things with open, fearless energy.'
      },
      vibe: {
        ko: '청춘 드라마의 로드트립 주인공 — 창문 활짝, 플레이리스트 준비 완료, 언제나 길 위에서!',
        en: 'The road-trip protagonist of a youth drama — windows down, a playlist ready, always halfway to somewhere new.'
      },
      best: [2, 10, 7], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐑', ko: '양', koLabel: '양띠', en: 'Goat', enLabel: 'Year of the Goat',
      gift: { ko: '섬세한 예술 감각', en: 'delicate artistry' },
      kw: { ko: ['감성', '온화함', '예술성', '배려'], en: ['Sensitive', 'Gentle', 'Artistic', 'Considerate'] },
      desc: {
        ko: '양띠는 분위기와 색감, 음악의 결을 섬세하게 느끼는 감성 충만한 띠예요. 온화한 태도 뒤에 자기만의 취향이 뚜렷하고, 곁에 있는 사람을 편안하게 만들어요.',
        en: 'Goat signs sense mood, color, and melody with surprising precision. Behind your gentle manner is a clear personal taste — and you make people feel at home.'
      },
      vibe: {
        ko: '인디 영화의 필름 카메라 주인공 — 따뜻한 조명, 카페 투어, 포근한 위로가 되는 플레이리스트!',
        en: 'The indie-film hero with a film camera — warm lighting, café tours, and a playlist that feels like a hug.'
      },
      best: [3, 11, 6], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐵', ko: '원숭이', koLabel: '원숭이띠', en: 'Monkey', enLabel: 'Year of the Monkey',
      gift: { ko: '재치 있는 아이디어', en: 'playful ideas' },
      kw: { ko: ['재능', '순발력', '유머', '적응력'], en: ['Talented', 'Quick', 'Humorous', 'Adaptable'] },
      desc: {
        ko: '원숭이띠는 어떤 상황에서도 해법을 찾아내는 만능 해결사예요. 머리 회전이 빠르고 유머 감각이 뛰어나서 모임의 분위기를 살리는 존재감을 가져요.',
        en: 'Monkey signs are the problem-solvers: quick on your feet with a joke ready. Where others see a dead end, you spot a clever side door.'
      },
      vibe: {
        ko: '예능 프로의 능력자 — 빠른 반응, 웃음 폭탄, 어느 분야든 숨은 재능 발견!',
        en: 'The variety-show ace — lightning reflexes, punchlines on deck, and a hidden talent for just about everything.'
      },
      best: [0, 4, 5], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐔', ko: '닭', koLabel: '닭띠', en: 'Rooster', enLabel: 'Year of the Rooster',
      gift: { ko: '부지런한 센스', en: 'diligent style' },
      kw: { ko: ['부지런함', '자신감', '꼼꼼함', '스타일'], en: ['Diligent', 'Confident', 'Precise', 'Stylish'] },
      desc: {
        ko: '닭띠는 아침을 깨우는 기상천외한 부지런함과 세련된 자기관리의 띠예요. 디테일을 놓치지 않고, 시작한 일은 남들보다 먼저 깔끔하게 마무리해요.',
        en: 'Rooster signs are up first and dressed sharp. You catch every detail, set your own standard, and finish things cleanly before anyone else has started.'
      },
      vibe: {
        ko: '오피스물의 패션 리더 — 가장 먼저 출근, 가장 멋진 스타일, 디테일은 절대 안 놓침!',
        en: 'The fashion-forward lead of a workplace drama — first in, best dressed, never missing a detail.'
      },
      best: [1, 5, 4], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐶', ko: '개', koLabel: '개띠', en: 'Dog', enLabel: 'Year of the Dog',
      gift: { ko: '한결같은 의리', en: 'loyal heart' },
      kw: { ko: ['의리', '친근함', '정직', '보호본능'], en: ['Loyal', 'Friendly', 'Honest', 'Protective'] },
      desc: {
        ko: '개띠는 한 번 정을 주면 끝까지 곁을 지키는 의리의 띠예요. 솔직하고 따뜻해서 사람들이 힘들 때 가장 먼저 찾는 친구가 되어요.',
        en: 'Dog signs stand by their people to the very end. Honest and warm, you are the first person friends call when life gets heavy — and you always show up.'
      },
      vibe: {
        ko: '매 K-드라마의 의리 있는 절친 — 떡볶이를 들고 달려오고, 마지막 회까지 함께하는 친구!',
        en: 'The loyal best friend of every K-drama — the one who arrives with tteokbokki and stays through the final episode.'
      },
      best: [2, 6, 3], quals: ['trine', 'trine', 'friend']
    },
    {
      emoji: '🐷', ko: '돼지', koLabel: '돼지띠', en: 'Pig', enLabel: 'Year of the Pig',
      gift: { ko: '넉넉한 행운', en: 'generous luck' },
      kw: { ko: ['행운', '넉넉함', '솔직함', '유쾌함'], en: ['Lucky', 'Generous', 'Sincere', 'Jolly'] },
      desc: {
        ko: '돼지띠는 복을 불러오는 넉넉한 그릇의 띠예요. 솔직하고 유쾌해서 곁에 있으면 마음이 편해지고, 주변에 좋은 사람과 좋은 일이 자연스럽게 모여요.',
        en: 'Pig signs carry a generous kind of luck. Sincere and good-humored, you make people feel at ease — and good people and good things simply gather around you.'
      },
      vibe: {
        ko: '가족 드라마의 행운 아이콘 — 호탕한 웃음, 넉넉한 밥상, 따라오는 복까지!',
        en: 'The lucky charm of a family K-drama — big laughter, a full table, and good fortune that follows you home.'
      },
      best: [3, 7, 2], quals: ['trine', 'trine', 'friend']
    }
  ];

  /* ── 행운 컬러 풀 ── */
  KN.COLORS = [
    { ko: '코랄', en: 'Coral', hex: '#E86F5A' },
    { ko: '샴페인 골드', en: 'Champagne Gold', hex: '#B89352' },
    { ko: '하늘 블루', en: 'Sky Blue', hex: '#7FA7D9' },
    { ko: '벚꽃 핑크', en: 'Cherry Blossom', hex: '#E9A3B8' },
    { ko: '연둣빛 새싹', en: 'Fresh Sprout', hex: '#7BBF9E' },
    { ko: '햇살 옐로', en: 'Sunlight Yellow', hex: '#F2C14E' },
    { ko: '라벤더', en: 'Lavender', hex: '#9B8AC4' },
    { ko: '딥 네이비', en: 'Deep Navy', hex: '#0F2540' },
    { ko: '한지 아이보리', en: 'Hanji Ivory', hex: '#F1E6D2' },
    { ko: '단청 주황', en: 'Dancheong Orange', hex: '#C96A4B' },
    { ko: '청록 옥빛', en: 'Jade Teal', hex: '#5B8C85' },
    { ko: '라일락 브리즈', en: 'Lilac Breeze', hex: '#C9A7D8' },
    { ko: '한옥 목재', en: 'Hanok Wood', hex: '#8C5E3C' },
    { ko: '버터 크림', en: 'Butter Cream', hex: '#FFF0B8' }
  ];

  /* ── 영문 이름 → 한글 표기 사전 (60+) ── */
  KN.NAME_DICT = {
    emily: '에밀리', daniel: '다니엘', olivia: '올리비아', liam: '리암', noah: '노아',
    emma: '에마', sophia: '소피아', jackson: '잭슨', lucas: '루카스', hannah: '한나',
    ethan: '에단', chloe: '클로이', james: '제임스', mia: '미아', benjamin: '벤자민',
    isabella: '이자벨라', michael: '마이클', ava: '에이바', william: '윌리엄', amelia: '아멜리아',
    henry: '헨리', harper: '하퍼', alexander: '알렉산더', evelyn: '에블린', mason: '메이슨',
    abigail: '애비게일', logan: '로건', ella: '엘라', elijah: '일라이자', scarlett: '스칼렛',
    jacob: '제이콥', grace: '그레이스', david: '데이비드', victoria: '빅토리아', john: '존',
    aria: '아리아', owen: '오언', lily: '릴리', sarah: '사라', kevin: '케빈',
    jessica: '제시카', alex: '알렉스', chris: '크리스', lisa: '리사', sophie: '소피',
    leo: '레오', nora: '노라', ryan: '라이언', zoe: '조이', jack: '잭',
    kate: '케이트', tom: '톰', sam: '샘', anna: '안나', jennifer: '제니퍼',
    matthew: '매튜', justin: '저스틴', taylor: '테일러', ashley: '애슐리', natalie: '나탈리',
    rachel: '레이첼', nicole: '니콜', diana: '다이애나', laura: '로라', eric: '에릭',
    peter: '피터', alice: '앨리스', jane: '제인', luke: '루크', mark: '마크',
    paul: '폴', adam: '애덤', evan: '에번', nathan: '네이선', isaac: '아이작',
    tyler: '타일러', kyle: '카일', brian: '브라이언', claire: '클레어', robert: '로버트',
    albert: '앨버트', scott: '스콧', max: '맥스', dylan: '딜런', amy: '에이미',
    harry: '해리', katie: '케이티', lucy: '루시', yuna: '유나',
    yuki: '유키', hana: '하나', mina: '미나', sora: '소라', kai: '카이', xavier: '자비에', phoebe: '피비', aiden: '에이든', oliver: '올리버', julia: '줄리아',
    clara: '클라라', audrey: '오드리', rose: '로즈', jisoo: '지수', minji: '민지',
    leah: '레아', noelle: '노엘', ellie: '엘리'
  };

  /* ── 카드 테마 ── */
  KN.CARD_THEMES = [
    {
      id: 'hanji', ko: '한지 골드', en: 'Hanji Gold',
      bgTop: '#FBF8F1', bgBot: '#EFE2CC', text: '#0F2540', sub: '#5A6475',
      accent: '#B89352', soft: '#E7D6B8', sealBg: '#0F2540', sealFg: '#FAF7F2', line: 'rgba(184,147,82,.55)'
    },
    {
      id: 'night', ko: '서울 나이트', en: 'Seoul Night',
      bgTop: '#0F2540', bgBot: '#1C3D63', text: '#FAF7F2', sub: '#C7D2E2',
      accent: '#D9B36B', soft: '#2A4A72', sealBg: '#D9B36B', sealFg: '#0F2540', line: 'rgba(217,179,107,.55)'
    },
    {
      id: 'blossom', ko: '벚꽃 크림', en: 'Cherry Blossom Cream',
      bgTop: '#FFF7F5', bgBot: '#FCE1DD', text: '#3D2430', sub: '#7A5A63',
      accent: '#E86F5A', soft: '#F6C9C2', sealBg: '#E86F5A', sealFg: '#FFFFFF', line: 'rgba(232,111,90,.5)'
    }
  ];
})();
