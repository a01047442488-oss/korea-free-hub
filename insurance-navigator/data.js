/* ═════════════════════════════════════════════════════════════════════
   보험 내비게이터 v1.0 — 데이터 (Insurance Navigator)
   자체 제작 · 외부 자산 0 · 모든 금액은 참고 시뮬레이션입니다.
   ═════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ARCH = {
    standard: { name: '공식 표준형', sub: '공시 기준 표준 보장 구조', tone: 'blue', order: 1 },
    direct:   { name: '다이렉트 실속형', sub: '온라인 직접 가입 · 핵심 보장', tone: 'mint', order: 2 },
    plus:     { name: '보장 강화형', sub: '핵심 보장 + 특약 보강', tone: 'violet', order: 3 },
    noclaim:  { name: '무해지 환급절약형', sub: '사고·청구 없으면 환급·할인', tone: 'amber', order: 4 },
    custom:   { name: '특약 맞춤형', sub: '내 조건에 맞는 특약 조합', tone: 'sky', order: 5 },
    premium:  { name: '프리미엄 종합형', sub: '폭넓은 보장 + 부가 서비스', tone: 'coral', order: 6 }
  };
  var ARCH_ORDER = ['standard', 'direct', 'plus', 'noclaim', 'custom', 'premium'];

  var CHANNEL_LABEL = { direct: '다이렉트(온라인)', agent: '설계사(대면)', both: '다이렉트·설계사 모두' };

  /* ── 나이 계수 곡선 [나이, 계수] ─────────────────────────────── */
  var AGE_CURVES = {
    auto:   [[20,1.55],[24,1.30],[28,1.08],[32,1.00],[38,0.95],[45,0.92],[52,0.90],[58,0.91],[63,0.96],[68,1.06],[73,1.20],[78,1.34],[85,1.50]],
    silson: [[20,0.90],[30,0.95],[35,1.00],[40,1.08],[45,1.18],[50,1.32],[55,1.50],[60,1.75],[65,2.05],[70,2.45],[75,2.90],[80,3.40]],
    cancer: [[20,0.62],[25,0.72],[30,0.84],[35,1.00],[40,1.20],[45,1.47],[50,1.82],[55,2.25],[60,2.80],[65,3.45],[70,4.20],[75,5.00],[80,5.80]],
    driver: [[20,1.35],[25,1.15],[30,1.02],[35,1.00],[40,0.98],[45,0.98],[50,1.00],[55,1.05],[60,1.12],[65,1.20],[70,1.30],[75,1.40],[80,1.50]],
    fire:   [[20,0.95],[30,1.00],[40,1.02],[50,1.05],[60,1.10],[70,1.15],[80,1.20]],
    travel: [[20,1.00],[60,1.00],[65,1.15],[70,1.40],[75,1.80],[80,2.20]],
    pet:    [[20,1.00],[80,1.00]]
  };

  var GENDER_FACTORS = {
    auto:   { M: 1.08, F: 0.92 },
    silson: { M: 1.00, F: 1.04 },
    cancer: { M: 1.05, F: 0.95 },
    driver: { M: 1.12, F: 0.88 },
    fire:   { M: 1.00, F: 1.00 },
    travel: { M: 1.00, F: 1.00 },
    pet:    { M: 1.00, F: 1.00 }
  };

  var RENEWAL_FACTORS = {
    renew: 1.00,   /* 갱신형 */
    level: 1.26    /* 비갱신형 — 초기 보험료가 더 높음 */
  };
  var TERM_FACTORS = { '10': 1.16, '20': 1.00, '30': 0.94, 'whole': 1.05 };

  /* ── 7개 카테고리 ───────────────────────────────────────────── */
  var CATEGORIES = [
    {
      id: 'auto', name: '자동차보험', short: '자동차', icon: 'i-car', tone: 'coral',
      unit: '월', unitWord: '월', mult: 12,
      tagline: '다이렉트·설계사 채널 차이와 할인 특약을 같은 조건으로 비교',
      renewalApplicable: false, termApplicable: false,
      dims: ['사망·후유장해', '대물·자차', '자동차상해', '형사·법률', '긴급출동·부가'],
      options: [
        { key: 'career', label: '운전 경력', type: 'seg', def: 'long', choices: [
          { v: 'new', l: '1년 미만', f: 1.18 }, { v: 'mid', l: '1~3년', f: 1.07 }, { v: 'long', l: '3년 이상', f: 1.00 } ] },
        { key: 'accident', label: '최근 사고 이력', type: 'seg', def: 'a0', choices: [
          { v: 'a0', l: '0회', f: 1.00 }, { v: 'a1', l: '1회', f: 1.18 }, { v: 'a2', l: '2회 이상', f: 1.38 } ] },
        { key: 'mileage', label: '연간 주행거리', type: 'seg', def: 'm15', choices: [
          { v: 'm5', l: '5천km 미만', f: 0.86 }, { v: 'm10', l: '1만km', f: 0.94 }, { v: 'm15', l: '1.5만km', f: 1.00 }, { v: 'm20', l: '2만km 이상', f: 1.08 } ] },
        { key: 'usage', label: '차량 용도', type: 'seg', def: 'personal', choices: [
          { v: 'personal', l: '개인용', f: 1.00 }, { v: 'work', l: '출퇴근·영업용', f: 1.12 } ] }
      ],
      riders: [
        { key: 'blackbox', l: '블랙박스 할인', f: -0.04 },
        { key: 'child', l: '자녀 할인(만 7세 이하)', f: -0.06 },
        { key: 'adas', l: '첨단안전장치(ADAS)', f: -0.05 },
        { key: 'connected', l: '커넥티드카 할인', f: -0.03 },
        { key: 'transit', l: '대중교통 이용 할인', f: -0.05 }
      ],
      cautions: {
        wait: '가입 즉시 보장 — 단, 음주·무면허·뺑소니·고의사고는 면책',
        deductible: '자차 자기부담금 20%(20만~50만 원), 대물은 1사고당 한도형',
        reduce: '만 26세 이하·운전경력 1년 미만 특약에 가입하지 않으면 해당 사고는 보장되지 않을 수 있음'
      },
      note: '할인율은 보험사·연령·차량·지역별로 다르며, 마일리지·블랙박스 할인은 사후 정산됩니다.',
      check: ['다이렉트 채널과 설계사 채널의 같은 조건 견적 차이를 비교하세요.', '블랙박스·마일리지·ADAS 할인 반영 여부를 확인하세요.', '자차 자기부담금(20만~50만 원)과 대물 한도를 확인하세요.'],
      hooks: {
        firstcar: '첫 차라면 운전경력 1년 미만 특약과 자차 자기부담금을 먼저 확인하세요. 다이렉트 채널이 설계사 채널보다 참고가 기준 약 18~22% 낮게 계산됩니다.',
        family40: '가족 차량이라면 자녀 할인(만 7세 이하)과 마일리지 조건을 함께 보세요. 같은 조건에서 다이렉트와 설계사 채널 차이가 월 1만 원 이상 날 수 있습니다.',
        self50: '영업용·출퇴근용 운전이 잦다면 차량 용도와 주행거리를 정확히 넣어야 보험료가 과하게 나오지 않습니다.',
        retire: '은퇴 후 주행거리가 줄었다면 마일리지 할인(연 5천km 미만)을 반드시 확인하세요. 연령 계수는 60대 중반부터 다시 오릅니다.'
      },
      archetypes: {
        standard: { price: 76000, channel: 'agent', scores: [82, 74, 66, 60, 70], desc: '공시 기준의 표준 담보 구조, 대면 설계사 채널 중심', forWhom: '대면 설명을 들으며 무난하게 가입하고 싶은 분', caution: '설계사 채널 기준 — 다이렉트 대비 추정 차이가 가장 크게 나옵니다.' },
        direct:   { price: 52000, channel: 'direct', scores: [76, 68, 60, 52, 58], desc: '온라인 직접 가입, 핵심 담보 중심의 실속 설계', forWhom: '운전 경력 3년 이상, 스스로 비교·가입하는 분', caution: '온라인 가입은 특약 설명이 간략해 누락이 생기기 쉽습니다.' },
        plus:     { price: 91000, channel: 'both', scores: [92, 86, 78, 72, 84], desc: '대물·자손·자동차상해 보강, 특약 강화', forWhom: '장거리 운전·가족 동승이 많아 보장을 넓히고 싶은 분', caution: '특약이 많아질수록 보험료 대비 실제 필요성을 점검해야 합니다.' },
        noclaim:  { price: 69000, channel: 'direct', scores: [78, 68, 58, 48, 62], desc: '무사고·마일리지 할인 극대화 + 환급 설계', forWhom: '주행거리가 짧고 사고가 없는 안전운전자', caution: '환급은 사고·청구가 없을 때만 적용됩니다 — 사고 시 할인·환급이 사라집니다.' },
        custom:   { price: 82000, channel: 'agent', scores: [86, 80, 72, 64, 80], desc: '운전 습관·연령·용도에 맞춘 특약 조합', forWhom: '운전 패턴이 뚜렷해 꼭 필요한 담보만 고르고 싶은 분', caution: '맞춤 설계는 설계사 역량에 따라 결과 차이가 큽니다.' },
        premium:  { price: 104000, channel: 'agent', scores: [98, 94, 88, 82, 96], desc: '폭넓은 담보 + 긴급출동·법률 서비스까지', forWhom: '법률·긴급출동 서비스까지 한 번에 챙기고 싶은 분', caution: '보장은 넓지만 중복 담보(예: 자손·상해)가 섞여 있을 수 있습니다.' }
      }
    },

    {
      id: 'silson', name: '실손의료보험', short: '실손', icon: 'i-med', tone: 'mint',
      unit: '월', unitWord: '월', mult: 12,
      tagline: '세대별 자기부담·한도·갱신 구조와 중복 가입 여부를 점검',
      renewalApplicable: true, renewalNote: '실손은 대부분 자동갱신형이며 비갱신 구조는 제한적입니다.',
      termApplicable: false,
      dims: ['기본 보장', '입원·수술', '통원·약제', '비급여·특약', '갱신·환급 구조'],
      options: [
        { key: 'gen', label: '가입 세대', type: 'seg', def: 'g3', choices: [
          { v: 'g1', l: '1세대', f: 1.35 }, { v: 'g2', l: '2세대', f: 1.15 }, { v: 'g3', l: '3세대', f: 1.00 }, { v: 'g4', l: '4세대', f: 0.86 } ] },
        { key: 'renewKind', label: '갱신 방식', type: 'seg', def: 'auto', choices: [
          { v: 'auto', l: '자동갱신', f: 1.00 }, { v: 'rejoin', l: '재가입형', f: 0.95 } ] }
      ],
      riders: [
        { key: 'family', l: '가족 동시가입 할인', f: -0.03 },
        { key: 'healthy', l: '건강체 할인', f: -0.05 },
        { key: 'noclaim', l: '무청구 할인', f: -0.04 },
        { key: 'chuna', l: '도수·주사 특약', f: 0.14 },
        { key: 'dental', l: '치아·안과 특약', f: 0.11 }
      ],
      cautions: {
        wait: '질병 가입 후 90일 면책(상해는 즉시), 임신·출산 관련은 1년 미만 제외',
        deductible: '급여 10~20% · 비급여 20~30% 자기부담금, 비급여 연간 한도(세대별 5,000만 원 등)',
        reduce: '비급여 도수·주사치료는 횟수·연간 한도가 있어 초과분은 본인 부담'
      },
      note: '실손의료보험은 같은 피보험자 기준 1인 1건만 보장하는 것이 원칙(비례보상). 세대별 보장·자기부담·갱신주기가 다릅니다.',
      check: ['실손은 1인 1건 원칙 — 두 건 이상이면 비례보상으로 나뉩니다.', '세대별 자기부담금(급여 10~20%·비급여 20~30%)을 확인하세요.', '비급여 도수·주사 한도와 5년 재가입 주기를 확인하세요.'],
      hooks: {
        firstcar: '사회초년생은 4세대 실손 1건이면 충분한 경우가 많습니다. 회사 단체보험과 겹치는지도 확인하세요.',
        family40: '40대라면 3·4세대 실손의 자기부담금과 비급여 한도를 보고, 1세대 저렴한 계약이 있다면 유지 가치가 큽니다.',
        self50: '50대 자영업자는 1·2세대 실손이 남아 있는지 확인하세요. 두 건이 중복이면 보험료만 2배 내고 보장은 나뉩니다.',
        retire: '은퇴 준비 세대는 실손 갱신 보험료 인상 폭을 미리 계산해 두는 것이 좋습니다. 60대 이후 갱신 시 크게 오릅니다.'
      },
      archetypes: {
        standard: { price: 44000, channel: 'agent', scores: [40, 86, 78, 58, 66], desc: '3세대 표준형 — 급여·비급여 자기부담 일반형', forWhom: '무난하게 3세대 기준으로 점검하고 싶은 분', caution: '세대가 바뀌면 자기부담금·비급여 한도가 달라집니다.' },
        direct:   { price: 34000, channel: 'direct', scores: [34, 74, 64, 46, 56], desc: '4세대 전환형 · 온라인 직접 가입 실속형', forWhom: '보험료 부담을 낮추고 4세대 기준으로 정리하려는 분', caution: '4세대는 비급여 자기부담금·한도가 커 반복 치료가 잦으면 불리할 수 있습니다.' },
        plus:     { price: 56000, channel: 'both', scores: [44, 94, 90, 64, 80], desc: '비급여 비중 확대 · 도수·주사 보강형', forWhom: '도수치료·주사치료 이용이 잦은 분', caution: '비급여 특약은 횟수·연간 한도가 정해져 있습니다.' },
        noclaim:  { price: 37000, channel: 'direct', scores: [34, 78, 66, 48, 60], desc: '무청구 환급 할인 · 건강체 할인 결합형', forWhom: '병원 이용이 적고 보험료를 아끼고 싶은 분', caution: '청구가 발생하면 다음 갱신 때 할인이 사라질 수 있습니다.' },
        custom:   { price: 48000, channel: 'agent', scores: [42, 88, 82, 60, 74], desc: '가족력·진료 이력에 맞춘 세대·특약 조정형', forWhom: '가족력·지병이 있어 보장 구조를 세밀하게 조정하려는 분', caution: '병력 고지 누락 시 나중에 보장이 거절될 수 있습니다.' },
        premium:  { price: 64000, channel: 'agent', scores: [48, 98, 95, 70, 90], desc: '비급여까지 폭넓게 + 치아·안과 등 특약', forWhom: '비급여 치료를 자주 받고 폭넓은 보장을 원하는 분', caution: '특약이 많아지면 보험료 대비 실사용을 따져봐야 합니다.' }
      }
    },

    {
      id: 'cancer', name: '암·3대질병보험', short: '암·3대', icon: 'i-ribbon', tone: 'pink',
      unit: '월', unitWord: '월', mult: 12,
      tagline: '암·뇌·심장 진단비 적정성과 갱신형·비갱신형 총비용을 비교',
      renewalApplicable: true, termApplicable: true,
      dims: ['사망·후유장해', '입원·수술', '통원', '진단비(암·뇌·심장)', '특약·부가'],
      options: [
        { key: 'family', label: '암 가족력', type: 'seg', def: 'none', choices: [
          { v: 'none', l: '없음', f: 1.00 }, { v: 'one', l: '부모·형제 1명', f: 1.08 }, { v: 'two', l: '2명 이상', f: 1.16 } ] },
        { key: 'smoke', label: '흡연 여부', type: 'seg', def: 'no', choices: [
          { v: 'no', l: '비흡연', f: 1.00 }, { v: 'yes', l: '흡연', f: 1.22 } ] },
        { key: 'health', label: '건강 상태', type: 'seg', def: 'normal', choices: [
          { v: 'good', l: '건강체(양호)', f: 0.88 }, { v: 'normal', l: '보통', f: 1.00 }, { v: 'caution', l: '주의(병력·복용약)', f: 1.25 } ] }
      ],
      riders: [
        { key: 'similar', l: '유사암·소액암 보강', f: 0.06 },
        { key: 'recur', l: '재진단암 추가', f: 0.07 },
        { key: 'brain', l: '뇌혈관 진단비 추가', f: 0.10 },
        { key: 'heart', l: '심장 진단비 추가', f: 0.09 },
        { key: 'daily', l: '입원·수술 일당 추가', f: 0.06 },
        { key: 'checkup', l: '암 검진 완료 할인', f: -0.03 }
      ],
      cautions: {
        wait: '암 진단비 가입 후 90일 면책, 유사암은 90일~1년 면책인 경우가 있음',
        deductible: '진단비는 정액 지급 — 실제 치료비와 무관하게 약관 한도 지급',
        reduce: '중대질병(암·뇌·심장)은 계약 후 1년 이내 진단 시 보험가입금액의 50%만 지급(감액기간)'
      },
      note: '가입 전 병력·가족력 고지 의무가 있습니다. 숨기면 나중에 해지·부지급 사유가 됩니다.',
      check: ['암 진단비 적정선(40대 기준 4,000만~6,000만 원)과 내 보장을 비교하세요.', '갱신형은 나이가 들수록 보험료가 크게 오릅니다 — 총비용을 계산해 보세요.', '유사암 한도는 일반암의 10~20% 수준인지 확인하세요.'],
      hooks: {
        firstcar: '2030 세대는 암보험 보험료가 가장 낮을 때입니다. 갱신형이든 비갱신이든 지금 시작하는 것이 유리합니다.',
        family40: '40대 가장은 암 진단비 4,000만~6,000만 원, 뇌·심장 각 1,000만 원 이상을 권장합니다. 갱신형 비중이 높다면 60대 보험료를 미리 계산하세요.',
        self50: '50대는 비갱신 초기 보험료가 부담되지만 갱신형 급등을 생각하면 총비용을 꼭 비교해야 합니다.',
        retire: '은퇴 준비 세대는 납입 완료 계약을 확인하고, 갱신형 보험료가 소득을 넘지 않도록 조정하세요.'
      },
      archetypes: {
        standard: { price: 58000, channel: 'agent', scores: [70, 88, 50, 96, 60], desc: '암 진단비 3,000만 + 유사암 600만 기본형', forWhom: '기본 구조로 무난하게 시작하려는 분', caution: '진단비 외 입원·수술 담보는 얇을 수 있습니다.' },
        direct:   { price: 41000, channel: 'direct', scores: [60, 78, 42, 84, 50], desc: '다이렉트 온라인 · 암 진단비 2,000만 중심', forWhom: '보험료를 낮추고 핵심 진단비만 챙기려는 분', caution: '진단비 2,000만 원은 40대 권장 하한(4,000만)보다 낮을 수 있습니다.' },
        plus:     { price: 74000, channel: 'both', scores: [84, 94, 60, 100, 76], desc: '암 5,000만 + 뇌·심장 1,000만 보강', forWhom: '3대 질병을 균형 있게 보강하려는 분', caution: '진단비가 이미 충분하다면 과하게 겹치지 않는지 확인하세요.' },
        noclaim:  { price: 47000, channel: 'direct', scores: [64, 82, 44, 88, 56], desc: '무해지(청구 없으면 환급) 구조로 환급금 절약', forWhom: '만기 환급금보다 낮은 보험료를 원하는 분', caution: '중도 해지 시 환급금이 거의 없습니다.' },
        custom:   { price: 66000, channel: 'agent', scores: [76, 90, 54, 98, 84], desc: '가족력·성별 맞춤 — 유방·전립선·갑상선 등 특약', forWhom: '가족력이 있거나 성별 특화 담보를 원하는 분', caution: '특정 암만 보장하는 특약은 일반암과 중복 여부를 확인하세요.' },
        premium:  { price: 92000, channel: 'agent', scores: [96, 100, 72, 100, 94], desc: '3대 질병 폭넓게 + 수술·입원일당·재진단까지', forWhom: '진단비·수술·재진단까지 폭넓게 대비하려는 분', caution: '보장이 겹치면 보험료만 커집니다 — 중복 담보를 점검하세요.' }
      }
    },

    {
      id: 'driver', name: '운전자보험', short: '운전자', icon: 'i-steer', tone: 'violet',
      unit: '월', unitWord: '월', mult: 12,
      tagline: '형사합의금·벌금·변호사선임비 — 꼭 필요한 특약만 골라 비교',
      renewalApplicable: true, termApplicable: true,
      dims: ['사망·후유장해', '입원·수술(부상)', '통원', '형사·행정(벌금·합의)', '변호사·부가'],
      options: [
        { key: 'freq', label: '운전 빈도', type: 'seg', def: 'daily', choices: [
          { v: 'low', l: '주 1~2회', f: 0.85 }, { v: 'daily', l: '거의 매일', f: 1.00 }, { v: 'long', l: '장거리 잦음', f: 1.18 } ] },
        { key: 'purpose', label: '운전 목적', type: 'seg', def: 'personal', choices: [
          { v: 'personal', l: '개인용', f: 1.00 }, { v: 'work', l: '출퇴근·영업', f: 1.10 } ] }
      ],
      riders: [
        { key: 'lawyer', l: '변호사선임비 강화', f: 0.08 },
        { key: 'fine', l: '벌금·합의금 확대', f: 0.10 },
        { key: 'support', l: '교통사고 처리지원금', f: 0.05 },
        { key: 'prop', l: '대물 확장', f: 0.04 },
        { key: 'childdriver', l: '자녀 운전자 특약', f: 0.06 },
        { key: 'blackbox', l: '블랙박스 할인', f: -0.03 }
      ],
      cautions: {
        wait: '가입 즉시 보장(교통사고 한정)',
        deductible: '형사합의금·벌금은 한도 내 실제 발생 비용 지급 — 초과분은 본인 부담',
        reduce: '음주·무면허·뺑소니 사고는 면책 — 운전자보험의 핵심 제외 사유'
      },
      note: '운전자보험은 필요 이상 특약이 붙기 쉬운 상품입니다. 형사합의금·벌금·변호사선임비 3가지 중심으로 점검하세요.',
      check: ['형사합의금·벌금·변호사선임비 3대 핵심 특약이 있는지 확인하세요.', '음주·무면허·뺑소니는 면책입니다.', '운전 빈도와 용도에 맞는지(출퇴근·영업) 확인하세요.'],
      hooks: {
        firstcar: '첫 차라면 운전자보험은 월 1~2만 원대로 형사·행정 리스크를 막는 기본 안전판입니다.',
        family40: '가족을 태우고 다닌다면 교통사고 처리지원금과 변호사선임비를 확인하세요.',
        self50: '영업·출퇴근 운전이 많으면 운전 빈도·용도를 정확히 반영해야 보험료가 왜곡되지 않습니다.',
        retire: '운전 빈도가 줄었다면 주 1~2회 조건으로 보험료를 낮출 수 있습니다.'
      },
      archetypes: {
        standard: { price: 22000, channel: 'agent', scores: [70, 40, 30, 60, 60], desc: '교통사고 처리지원금 · 형사합의금 기본', forWhom: '기본만 필요하다고 생각한 분', caution: '벌금·변호사선임비가 빠져 있으면 정작 필요할 때 부족합니다.' },
        direct:   { price: 15000, channel: 'direct', scores: [60, 32, 24, 48, 46], desc: '다이렉트 온라인 기본형', forWhom: '보험료를 최소로 낮추고 싶은 분', caution: '형사합의금 한도가 낮게 설정되기 쉽습니다.' },
        plus:     { price: 31000, channel: 'both', scores: [86, 48, 34, 72, 82], desc: '변호사선임비 · 벌금 · 합의금 강화', forWhom: '핵심 3대 특약을 제대로 챙기려는 분', caution: '특약 한도가 실제 필요액과 맞는지 확인하세요.' },
        noclaim:  { price: 18000, channel: 'direct', scores: [68, 36, 26, 56, 52], desc: '무해지 구조 · 만기 환급 없는 순수 보장', forWhom: '환급금보다 낮은 보험료를 원하는 분', caution: '해지 시 환급금이 거의 없습니다.' },
        custom:   { price: 27000, channel: 'agent', scores: [80, 44, 30, 66, 76], desc: '운전 빈도·용도 맞춤 특약 조합', forWhom: '운전 패턴이 뚜렷한 분', caution: '맞춤 설계라도 불필요한 특약은 없는지 확인하세요.' },
        premium:  { price: 38000, channel: 'agent', scores: [95, 58, 40, 80, 94], desc: '부상치료비 · 자동차사고 차량손해까지 종합', forWhom: '운전자보험 하나로 폭넓게 막고 싶은 분', caution: '자동차보험·실손과 중복되는 담보가 있는지 점검하세요.' }
      }
    },

    {
      id: 'fire', name: '화재·상가보험', short: '화재·상가', icon: 'i-fire', tone: 'orange',
      unit: '월', unitWord: '월', mult: 12,
      tagline: '주택·상가·매장 화재와 배상책임 — 보험가액과 업종 조건을 반영',
      renewalApplicable: false, termApplicable: false,
      dims: ['화재·건물', '가재도구', '배상책임', '누수·배상확장', '부가'],
      options: [
        { key: 'target', label: '대상 시설', type: 'seg', def: 'house', choices: [
          { v: 'house', l: '아파트·주택', f: 1.00 }, { v: 'store', l: '상가·매장', f: 1.35 }, { v: 'office', l: '사무실', f: 1.15 }, { v: 'factory', l: '공장·창고', f: 1.75 } ] },
        { key: 'amount', label: '보험가액', type: 'seg', def: 'a1', choices: [
          { v: 'a05', l: '0.5억', f: 0.62 }, { v: 'a1', l: '1억', f: 1.00 }, { v: 'a2', l: '2억', f: 1.75 }, { v: 'a3', l: '3억', f: 2.40 }, { v: 'a5', l: '5억', f: 3.60 }, { v: 'a10', l: '10억', f: 6.40 } ] },
        { key: 'coverage', label: '보장 범위', type: 'seg', def: 'basic', choices: [
          { v: 'basic', l: '화재 단독', f: 1.00 }, { v: 'liab', l: '화재+배상', f: 1.25 }, { v: 'pkg', l: '패키지(화재+배상+확장)', f: 1.42 } ] }
      ],
      riders: [
        { key: 'sprinkler', l: '스프링클러·자동소화 할인', f: -0.08 },
        { key: 'cctv', l: 'CCTV·방범 할인', f: -0.04 },
        { key: 'fireproof', l: '내화구조 할인', f: -0.05 },
        { key: 'storm', l: '풍수해 확장', f: 0.07 },
        { key: 'bizstop', l: '영업중단 손실', f: 0.09 }
      ],
      cautions: {
        wait: '가입 즉시 보장(방화·고의 손해는 제외)',
        deductible: '건물·시설 자기부담금 통상 10만~100만 원 또는 손해액의 10%(상품별)',
        reduce: '배상책임은 시설·일상생활 배상만 포함 — 업종·영업 형태에 따라 면책(예: 음식점 화재)'
      },
      note: '상가·매장은 업종과 시설(주방·가스·전기)에 따라 인수 여부가 갈립니다. 가입 전 현장 확인이 필요합니다.',
      check: ['보험가액(건물·시설·집기)을 실제 재조달가로 산정했는지 확인하세요.', '배상책임은 시설·일상생활 배상만 포함 — 업종별 면책을 확인하세요.', '스프링클러·CCTV·내화구조 할인을 반영하세요.'],
      hooks: {
        firstcar: '전월세라도 소중한 가재도구와 배상책임은 화재보험으로 챙길 수 있습니다.',
        family40: '주택 화재·누수 배상은 이웃에게까지 번질 수 있습니다. 배상책임 담보를 꼭 확인하세요.',
        self50: '상가·매장주라면 화재 단독이 아니라 배상책임·시설 확장까지 가입해야 실제 사고에 대비됩니다. 업종별 면책도 확인하세요.',
        retire: '주택 화재보험은 보험가액과 배상책임 한도를 기준으로 점검하세요.'
      },
      archetypes: {
        standard: { price: 12000, channel: 'agent', scores: [78, 40, 20, 30, 56], desc: '주택화재 표준(화재·폭발·붕괴)', forWhom: '주택 기본만 챙기려는 분', caution: '배상책임·누수 담보가 빠져 있을 수 있습니다.' },
        direct:   { price: 8500, channel: 'direct', scores: [70, 34, 18, 26, 48], desc: '온라인 직접 가입 실속형', forWhom: '보험료를 낮추고 싶은 분', caution: '보험가액 산정이 낮으면 실제 손해의 일부만 보상됩니다.' },
        plus:     { price: 17000, channel: 'both', scores: [88, 52, 28, 38, 74], desc: '화재 + 배상책임 + 누수 보강', forWhom: '상가·매장·이웃 배상까지 대비하려는 분', caution: '배상책임 한도가 업종 특성에 맞는지 확인하세요.' },
        noclaim:  { price: 10000, channel: 'direct', scores: [74, 36, 18, 28, 52], desc: '무사고·무청구 할인형', forWhom: '사고 없이 오래 유지할 분', caution: '청구가 발생하면 다음 갱신 때 할인이 사라질 수 있습니다.' },
        custom:   { price: 14500, channel: 'agent', scores: [82, 46, 24, 34, 70], desc: '상가·매장 면적·업종 맞춤 특약', forWhom: '매장 업종과 시설에 맞춰 조정하려는 분', caution: '업종별 인수 거절·면책 조건을 먼저 확인하세요.' },
        premium:  { price: 22000, channel: 'agent', scores: [96, 62, 34, 44, 90], desc: '패키지(화재+배상+배상확장+가재도구)', forWhom: '상가·사무실을 폭넓게 보장하려는 분', caution: '패키지는 보장이 겹칠 수 있어 중복 담보를 확인하세요.' }
      }
    },

    {
      id: 'travel', name: '여행자보험', short: '여행', icon: 'i-plane', tone: 'sky',
      unit: '회', unitWord: '회(여행 1건)', mult: 2,
      tagline: '해외 의료비·휴대품 도난·항공 지연 — 여행 1회 기준으로 비교',
      renewalApplicable: false, termApplicable: false,
      dims: ['사망·후유장해', '해외 의료비', '휴대품·배상', '지연·취소', '부가'],
      options: [
        { key: 'region', label: '여행 지역', type: 'seg', def: 'asia', choices: [
          { v: 'domestic', l: '국내', f: 0.45 }, { v: 'asia', l: '해외(아시아)', f: 1.00 }, { v: 'west', l: '해외(유럽·미주)', f: 1.25 }, { v: 'world', l: '세계', f: 1.35 } ] },
        { key: 'period', label: '여행 기간', type: 'seg', def: 'd7', choices: [
          { v: 'd3', l: '3일 이하', f: 0.50 }, { v: 'd7', l: '7일', f: 1.00 }, { v: 'd15', l: '15일', f: 1.70 }, { v: 'd30', l: '30일', f: 2.80 }, { v: 'd365', l: '장기(1년)', f: 5.00 } ] }
      ],
      riders: [
        { key: 'baggage', l: '휴대품 도난 보장', f: 0.12 },
        { key: 'delay', l: '항공기 지연 보장', f: 0.06 },
        { key: 'rental', l: '렌터카 자기부담금', f: 0.08 },
        { key: 'sports', l: '스포츠·레저 보장', f: 0.07 }
      ],
      cautions: {
        wait: '출국(여행 시작) 전 가입해야 보장 — 출국 후 가입은 보장 제한',
        deductible: '휴대품은 물품당·총 한도와 자기부담금(예: 20%)이 있음',
        reduce: '음주·무면허 운전, 고가 귀금속·현금·전자기기 도난은 면책 또는 한도 제한'
      },
      note: '여행자보험은 1회 여행 단위 상품입니다. 연간 이용 빈도에 따라 연간 플랜이 더 저렴할 수 있습니다. 연간 합계는 연 2회 여행 가정입니다.',
      check: ['출국 전에 가입해야 보장됩니다.', '휴대품 도난은 물품당 한도와 자기부담금을 확인하세요.', '해외 의료비 한도(권장 5,000만 원 이상)를 확인하세요.'],
      hooks: {
        firstcar: '20대 배낭여행이라면 휴대품 도난·항공 지연 보장이 가장 체감됩니다.',
        family40: '가족 해외여행은 가족 전체를 한 번에 가입하는 것이 단순합니다. 해외 의료비 한도를 넉넉히 잡으세요.',
        self50: '해외 출장·골프 여행이라면 렌터카·스포츠·레저 보장을 확인하세요.',
        retire: '장기 체류나 은퇴 후 해외 여행은 기간형 대신 연간 플랜을 비교해 보세요.'
      },
      archetypes: {
        standard: { price: 12000, channel: 'agent', scores: [80, 50, 30, 20, 64], desc: '해외여행 표준(해외 의료비·휴대품·배상)', forWhom: '해외여행 표준 보장을 원하는 분', caution: '항공 지연·취소 보장은 빠져 있을 수 있습니다.' },
        direct:   { price: 8800, channel: 'direct', scores: [72, 44, 24, 16, 54], desc: '온라인 직접 가입 다이렉트', forWhom: '짧은 여행을 저렴하게 챙기려는 분', caution: '해외 의료비 한도가 낮게 설정되기 쉽습니다.' },
        plus:     { price: 16500, channel: 'both', scores: [88, 62, 40, 24, 82], desc: '휴대품 도난·항공 지연 보강', forWhom: '짐이 많거나 환승이 있는 여행을 하는 분', caution: '휴대품 자기부담금·물품당 한도를 확인하세요.' },
        noclaim:  { price: 10000, channel: 'direct', scores: [76, 46, 26, 18, 58], desc: '무청구 할인형', forWhom: '사고 없이 다녀올 가능성이 높은 분', caution: '할인 적용 조건은 상품마다 다릅니다.' },
        custom:   { price: 13800, channel: 'agent', scores: [84, 56, 34, 22, 78], desc: '여행 스타일 맞춤(스포츠·렌터카)', forWhom: '액티비티·렌터카 이용이 있는 분', caution: '스포츠 활동은 면책 범위가 있을 수 있습니다.' },
        premium:  { price: 21000, channel: 'agent', scores: [96, 74, 50, 28, 94], desc: '최대 보장 + 긴급 의료 지원 서비스', forWhom: '장거리·장기 여행을 폭넓게 대비하려는 분', caution: '지원 서비스는 이용 조건·연락처를 미리 확인하세요.' }
      }
    },

    {
      id: 'pet', name: '펫보험', short: '펫', icon: 'i-paw', tone: 'amber',
      unit: '월', unitWord: '월', mult: 12,
      tagline: '반려동물 나이·종·크기별 통원·수술·습관성 질병 보장 비교',
      renewalApplicable: false, termApplicable: false,
      dims: ['사망·장례', '입원·수술', '통원', '배상·부가', '자기부담 구조'],
      options: [
        { key: 'species', label: '반려동물', type: 'seg', def: 'dog', choices: [
          { v: 'dog', l: '강아지', f: 1.00 }, { v: 'cat', l: '고양이', f: 0.72 } ] },
        { key: 'petAge', label: '반려동물 나이', type: 'seg', def: 'a2', choices: [
          { v: 'a01', l: '0~1세', f: 0.62 }, { v: 'a2', l: '2~4세', f: 1.00 }, { v: 'a57', l: '5~7세', f: 1.55 }, { v: 'a8', l: '8세 이상', f: 2.40 } ] },
        { key: 'size', label: '견종 크기(강아지)', type: 'seg', def: 'small', choices: [
          { v: 'small', l: '소형', f: 1.00 }, { v: 'medium', l: '중형', f: 1.25 }, { v: 'large', l: '대형', f: 1.70 } ] }
      ],
      riders: [
        { key: 'chronic', l: '습관성 질병 보장', f: 0.15 },
        { key: 'liab', l: '제3자 배상', f: 0.08 },
        { key: 'funeral', l: '장례 보장', f: 0.04 },
        { key: 'checkup', l: '예방접종·건강검진', f: 0.10 },
        { key: 'multi', l: '다견·다묘 할인', f: -0.05 },
        { key: 'noclaim', l: '무청구 할인', f: -0.04 }
      ],
      cautions: {
        wait: '가입 후 30일(질병) 면책, 습관성 질병은 90~180일 대기',
        deductible: '통원·입원 자기부담금 20~30%, 연간 보장 한도(예: 300만~500만 원)',
        reduce: '기존 질병·선천성 질환, 미용·예방 목적 진료는 면책'
      },
      note: '노령 반려동물은 가입이 어렵거나 보험료가 크게 오릅니다. 8세 이상은 재심사·거절 가능.',
      check: ['반려동물 나이·종·크기가 보험료를 크게 바꿉니다.', '습관성 질병은 대기 기간(90~180일)이 있습니다.', '자기부담금 20~30%와 연간 한도를 확인하세요.'],
      hooks: {
        firstcar: '어린 반려동물일수록 보험료가 낮고 대기 기간을 일찍 끝낼 수 있습니다.',
        family40: '가족 반려동물이 5세를 넘었다면 통원·수술 보장과 습관성 질병을 우선 확인하세요.',
        self50: '노령 반려동물은 가입 가능 여부부터 확인해야 합니다. 8세 이상은 재심사 대상입니다.',
        retire: '고양이는 강아지보다 참고가가 낮습니다. 종·나이를 정확히 입력하세요.'
      },
      archetypes: {
        standard: { price: 32000, channel: 'agent', scores: [60, 80, 70, 30, 56], desc: '통원·입원·수술 기본(자기부담 30%)', forWhom: '기본 보장으로 시작하려는 분', caution: '습관성 질병 담보가 빠져 있을 수 있습니다.' },
        direct:   { price: 22000, channel: 'direct', scores: [52, 70, 60, 24, 46], desc: '온라인 다이렉트 실속형', forWhom: '보험료를 낮추고 싶은 분', caution: '연간 한도가 낮게 설정되기 쉽습니다.' },
        plus:     { price: 41000, channel: 'both', scores: [70, 92, 84, 36, 76], desc: '습관성 질병·수술 보강', forWhom: '병원 이용이 잦은 반려동물', caution: '대기 기간(90~180일)을 확인하세요.' },
        noclaim:  { price: 25000, channel: 'direct', scores: [54, 72, 60, 26, 50], desc: '무청구 할인형', forWhom: '병원 이용이 적은 어린 반려동물', caution: '청구가 발생하면 할인이 사라질 수 있습니다.' },
        custom:   { price: 36000, channel: 'agent', scores: [66, 86, 76, 32, 72], desc: '견종·나이·병력 맞춤 특약', forWhom: '견종별 취약 질병을 대비하려는 분', caution: '선천성 질환은 면책인 경우가 많습니다.' },
        premium:  { price: 52000, channel: 'agent', scores: [80, 98, 92, 42, 92], desc: '폭넓은 보장 + 배상·장례 서비스', forWhom: '반려동물을 폭넓게 보장하려는 분', caution: '보장이 넓어도 연간 한도와 자기부담금은 확인하세요.' }
      }
    }
  ];

  /* ── 샘플 프로필 (진단) ─────────────────────────────────────── */
  var SAMPLE_PROFILES = [
    {
      id: 'p30', name: '30대 1인 직장인', desc: '실손 3세대 + 갱신형 암 + 운전자보험 · 소득 대비 보험료 낮음', income: 3200000,
      policies: [
        { id: 's1a', name: '실손의료보험(3세대)', type: 'silson', premium: 42000, renewal: '갱신형', since: 2019, gen: 3, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '재가입 주기 5년' },
        { id: 's1b', name: '암보험(갱신형)', type: 'cancer', premium: 26000, renewal: '갱신형', since: 2020, gen: 0, cancerLimit: 3000, similarLimit: 600, brainLimit: 0, heartLimit: 0, memo: '갱신 시 보험료 인상' },
        { id: 's1c', name: '운전자보험', type: 'driver', premium: 15000, renewal: '갱신형', since: 2021, gen: 0, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '형사합의금·벌금' }
      ]
    },
    {
      id: 'p40', name: '40대 자녀 가구(가장)', desc: '4세대 실손 + 비갱신 암 + 어린이보험 + 종신 + 운전자', income: 4800000,
      policies: [
        { id: 's2a', name: '실손의료보험(4세대)', type: 'silson', premium: 38000, renewal: '갱신형', since: 2022, gen: 4, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '비급여 자기부담 30%' },
        { id: 's2b', name: '암보험(비갱신)', type: 'cancer', premium: 62000, renewal: '비갱신형', since: 2018, gen: 0, cancerLimit: 5000, similarLimit: 1000, brainLimit: 1000, heartLimit: 1000, memo: '20년납 완납' },
        { id: 's2c', name: '어린이보험(자녀)', type: 'child', premium: 55000, renewal: '갱신형', since: 2020, gen: 0, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '자녀 1명' },
        { id: 's2d', name: '종신보험(정기형)', type: 'life', premium: 48000, renewal: '비갱신형', since: 2015, gen: 0, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '20년납' },
        { id: 's2e', name: '운전자보험', type: 'driver', premium: 22000, renewal: '갱신형', since: 2021, gen: 0, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '' }
      ]
    },
    {
      id: 'p50', name: '50대 자영업·매장주', desc: '1·2세대 실손 중복 + 갱신형 암 + 뇌·심장 + 상가 화재 + 운전자', income: 5000000,
      policies: [
        { id: 's3a', name: '실손의료보험(1세대)', type: 'silson', premium: 65000, renewal: '갱신형', since: 2008, gen: 1, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '보장 넓음 · 유지 가치 큼' },
        { id: 's3b', name: '실손의료보험(2세대)', type: 'silson', premium: 48000, renewal: '갱신형', since: 2014, gen: 2, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '' },
        { id: 's3c', name: '암보험(갱신형)', type: 'cancer', premium: 78000, renewal: '갱신형', since: 2016, gen: 0, cancerLimit: 3000, similarLimit: 300, brainLimit: 0, heartLimit: 0, memo: '' },
        { id: 's3d', name: '뇌·심장보험', type: 'brain', premium: 39000, renewal: '갱신형', since: 2019, gen: 0, cancerLimit: 0, similarLimit: 0, brainLimit: 1000, heartLimit: 1000, memo: '' },
        { id: 's3e', name: '상가 화재보험', type: 'fire', premium: 42000, renewal: '갱신형', since: 2022, gen: 0, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '매장 1층 · 배상책임 포함' },
        { id: 's3f', name: '운전자보험', type: 'driver', premium: 28000, renewal: '갱신형', since: 2020, gen: 0, cancerLimit: 0, similarLimit: 0, brainLimit: 0, heartLimit: 0, memo: '' }
      ]
    }
  ];

  var POLICY_TYPES = [
    { v: 'silson', l: '실손의료비' },
    { v: 'cancer', l: '암·진단비' },
    { v: 'brain', l: '뇌·심장' },
    { v: 'life', l: '종신·정기' },
    { v: 'driver', l: '운전자' },
    { v: 'fire', l: '화재·상가' },
    { v: 'child', l: '어린이' },
    { v: 'annuity', l: '연금·저축' },
    { v: 'other', l: '기타' }
  ];

  var POLICY_TYPE_LABEL = {};
  POLICY_TYPES.forEach(function (t) { POLICY_TYPE_LABEL[t.v] = t.l; });

  /* ── 청구 서류 체크리스트 ───────────────────────────────────── */
  var CLAIM_TYPES = [
    {
      id: 'silson', name: '실손의료비', icon: 'i-med', tone: 'mint',
      note: '통원·처방·입원·수술 모두 청구 가능. 병원·약국 방문마다 영수증을 모아 두세요.',
      items: [
        '진료비 계산서·영수증(원본 또는 사본)',
        '진료비 세부내역서(비급여 항목 확인용)',
        '처방전·약제비 영수증(약국)',
        '입·퇴원 확인서(입원한 경우)',
        '진료 확인서·진단서(보험사 요청 시)',
        '신분증 사본 · 통장 사본',
        '보험금 청구서(보험사 양식)',
        '병원 진료기록 사본(요청 시)'
      ]
    },
    {
      id: 'cancer', name: '암·입원·수술', icon: 'i-ribbon', tone: 'pink',
      note: '암 진단비는 진단서·병리 보고서가 핵심입니다. 수술·입원은 퇴원 후 서류를 한 번에 받으세요.',
      items: [
        '진단서(암 진단 시 병리 보고서 포함)',
        '입·퇴원 확인서',
        '수술 확인서(수술한 경우)',
        '진료비 계산서·영수증',
        '보험금 청구서(보험사 양식)',
        '신분증 사본 · 통장 사본',
        '가족관계증명서(대리 청구 시)',
        '진료기록 사본(보험사 요청 시)'
      ]
    },
    {
      id: 'auto', name: '자동차사고', icon: 'i-car', tone: 'coral',
      note: '사고 직후 경찰 신고·보험사 접수를 먼저 하고, 견적서·진단서를 모아 두세요.',
      items: [
        '교통사고 사실확인원',
        '진단서(부상 시)',
        '진료비 계산서·영수증',
        '수리 견적서 · 수리비 영수증',
        '경찰 사고 기록(사실확인원)',
        '보험금 청구서(보험사 양식)',
        '신분증 사본 · 통장 사본',
        '현장 사진 · 블랙박스 영상'
      ]
    },
    {
      id: 'fire', name: '상가·주택화재', icon: 'i-fire', tone: 'orange',
      note: '화재 직후 소방서 신고와 사진 촬영이 가장 중요합니다. 손해 목록을 꼼꼼히 적으세요.',
      items: [
        '화재·사고 사실확인원(소방서)',
        '화재 증명원',
        '피해 사진 · 영상',
        '손해 목록 · 견적서(집기·시설·재고)',
        '건물·재산 관련 서류(등기사항 등)',
        '보험금 청구서(보험사 양식)',
        '신분증 사본 · 통장 사본',
        '영업·매출 증빙(영업중단 손실 청구 시)'
      ]
    },
    {
      id: 'travel', name: '여행자휴대품', icon: 'i-plane', tone: 'sky',
      note: '도난·분실은 현지 경찰 신고서가 필수입니다. 구매 영수증·사진을 미리 찍어 두세요.',
      items: [
        '항공사 · 현지 경찰 신고서(도난 시)',
        '물품 구매 영수증 · 사진',
        '여행 일정표 · 항공권',
        '지연 · 결항 증명서(항공사)',
        '보험금 청구서(보험사 양식)',
        '신분증 사본 · 통장 사본',
        '진료비 영수증(해외 의료비 청구 시)',
        '임대차 계약서(렌터카 사고 시)'
      ]
    }
  ];

  /* ── 벤치마크 매트릭스 ─────────────────────────────────────── */
  var BENCH_COLS = [
    { id: 'ours', name: '보험 내비게이터', sub: '이 앱', tone: 'ours' },
    { id: 'public', name: '공적 기준표', sub: '보험다모아', tone: 'blue' },
    { id: 'finA', name: '국내 핀테크 비교 A', sub: '간편 비교형', tone: 'mint' },
    { id: 'finB', name: '국내 핀테크 비교 B', sub: '간편 비교형', tone: 'mint' },
    { id: 'finC', name: '국내 핀테크 비교 C', sub: '간편 비교형', tone: 'mint' },
    { id: 'gaai', name: '국내 GA·AI 진단형', sub: '대리점·진단', tone: 'violet' },
    { id: 'us', name: '미국 독립 마켓플레이스형', sub: '면허 전문가 매칭', tone: 'sky' },
    { id: 'de', name: '독일 종합 비교 포털형', sub: '구매확정 후기', tone: 'sky' },
    { id: 'ukau', name: '영국·호주 리워드형', sub: '리워드 비교', tone: 'amber' },
    { id: 'auai', name: '호주 AI+내비게이터형', sub: 'AI + 사람 상담', tone: 'pink' }
  ];

  var BENCH_ROWS = [
    { dim: '실시간 보험사 견적', vals: { ours: ['△','참고 시뮬레이션(API 미연결)'], public: ['△','공시 기준 가격'], finA: ['△','제휴 보험사'], finB: ['△','제휴 보험사'], finC: ['△','제휴 보험사'], gaai: ['✕','상담 후 견적'], us: ['✓','다수 보험사'], de: ['✓','다수 보험사'], ukau: ['△','주요 상품'], auai: ['✓','다수 보험사'] } },
    { dim: '사람 전문가 상담', vals: { ours: ['✓','브리프로 연결 · 전화는 동의 시만'], public: ['✕','—'], finA: ['△','신청 후 상담'], finB: ['△','신청 후 상담'], finC: ['△','신청 후 상담'], gaai: ['✓','GA 설계사'], us: ['✓','면허 전문가'], de: ['△','일부'], ukau: ['△','일부'], auai: ['✓','내비게이터'] } },
    { dim: '스팸 전화 차단 설계', vals: { ours: ['✓','연락 동의 게이트'], public: ['✓','연락 없음'], finA: ['✕','제휴 상담 전화'], finB: ['✕','제휴 상담 전화'], finC: ['✕','제휴 상담 전화'], gaai: ['✕','설계사 전화'], us: ['△','동의 후 연락'], de: ['✕','콜백 권유'], ukau: ['✕','콜백 권유'], auai: ['✓','동의 기반'] } },
    { dim: '수수료·편향 공개', vals: { ours: ['✓','수수료 체크리스트 내장'], public: ['✕','—'], finA: ['✕','비공개'], finB: ['✕','비공개'], finC: ['✕','비공개'], gaai: ['✕','GA 수수료'], us: ['△','브랜드별 차이'], de: ['✓','제휴 수수료 공시'], ukau: ['✓','리워드 공개'], auai: ['✓','수수료 공개'] } },
    { dim: '중복·누락·갱신·총비용 분석', vals: { ours: ['✓','진단 + TCO 계산기'], public: ['△','가격 비교만'], finA: ['✕','—'], finB: ['△','일부 진단'], finC: ['△','일부 진단'], gaai: ['△','보장 분석'], us: ['✕','—'], de: ['✕','—'], ukau: ['✕','—'], auai: ['△','일부'] } },
    { dim: '청구·숨은보험금 지원', vals: { ours: ['✓','서류 체크리스트 + 공식 링크'], public: ['✕','—'], finA: ['✕','—'], finB: ['✕','—'], finC: ['✕','—'], gaai: ['✕','—'], us: ['✕','—'], de: ['✕','—'], ukau: ['✕','—'], auai: ['✕','—'] } },
    { dim: '무료 · 오프라인 · 기기 내 보관', vals: { ours: ['✓','무료 PWA · localStorage'], public: ['✓','무료'], finA: ['△','회원가입'], finB: ['△','회원가입'], finC: ['△','회원가입'], gaai: ['✕','상담 유도'], us: ['✓','무료'], de: ['✓','무료'], ukau: ['✓','무료'], auai: ['✓','무료'] } },
    { dim: '한국어 · 모바일 PWA 최적화', vals: { ours: ['✓','설치형 PWA'], public: ['△','PC 중심'], finA: ['✓','앱'], finB: ['✓','앱'], finC: ['✓','앱'], gaai: ['△','앱'], us: ['△','영어'], de: ['△','독일어'], ukau: ['△','영어'], auai: ['✓','영어'] } },
    { dim: '제휴·정산·동의 장부(자발적 리드)', vals: { ours: ['✓','동의 템플릿 + 정산 계산기'], public: ['✕','—'], finA: ['△','내부'], finB: ['△','내부'], finC: ['△','내부'], gaai: ['△','내부'], us: ['✓','내부'], de: ['✓','내부'], ukau: ['✓','내부'], auai: ['✓','내부'] } }
  ];

  var BENCH_CARDS = [
    { name: '공적 기준표 (보험다모아)', tone: 'blue', strength: '보험사 공시 기준의 공신력 있는 가격 비교', blind: '내 조건으로 계산되지 않고, 중복·갱신 총비용·청구 안내가 없습니다.' },
    { name: '국내 핀테크 비교 A·B·C', tone: 'mint', strength: '간편 설계와 다이렉트 비교, 앱 사용성', blind: '제휴 보험사만 노출될 수 있고, 상담 신청 후 전화 권유와 제휴 수수료 구조는 보이지 않습니다.' },
    { name: '국내 GA·AI 진단형', tone: 'violet', strength: '보장 분석과 설계사 연결', blind: 'GA 소속 설계사의 수수료 편향, 상담 신청 후 전화·문자 스팸 우려가 있습니다.' },
    { name: '미국 독립 마켓플레이스형', tone: 'sky', strength: '여러 보험사 견적 + 면허 전문가 매칭', blind: '미국 상품·규제 전용이며, 수수료 공개 수준은 브랜드별로 차이가 있습니다.' },
    { name: '독일 종합 비교 포털형', tone: 'sky', strength: '구매 확정 후에만 후기, 넓은 상품 풀과 통합 고정비', blind: '광고·제휴 노출과 실제 최저가 사이에 괴리가 생길 수 있습니다.' },
    { name: '영국·호주 리워드형', tone: 'amber', strength: '비교만 해도 리워드, 낮은 가입 장벽', blind: '리워드가 특정 상품 가입을 부추길 수 있고 보장 적정성 분석은 얕습니다.' },
    { name: '호주 AI+내비게이터형', tone: 'pink', strength: 'AI가 비교하고 사람 내비게이터가 상담', blind: '호주 시장 전용이라 한국 보험 상품·청구 관행이 반영되지 않습니다.' }
  ];

  var BENCH_COMBINE = [
    '① 같은 조건 6가지 유형을 나란히 — 보험가격지수(기준 100)와 채널 간 추정 차이까지 공개',
    '② 실손 중복(비례보상)·암·뇌·심장 적정성·갱신형 비중·유사암 한도를 자동 점검',
    '③ 갱신형 vs 비갱신형 10·20·30년 누적 비용을 직접 계산 (총비용의 착시 제거)',
    '④ 스팸 전화 0 — 연락 방식은 내가 정하고, 1장 상담 브리프로만 전문가에게 전달',
    '⑤ 첫 해 수수료 충돌·편향 방지 체크리스트를 앱 안에 내장',
    '⑥ 청구 서류 체크리스트 + 3년 소멸시효·숨은보험금 공식 경로 안내까지 한 곳에',
    '⑦ 가망 고객 발굴(키워드·GEO 콘텐츠) + 동의 기반 제휴·정산 장부로 운영까지 연결(수익 모델)'
  ];

  /* ── 내비게이터 브리프 ─────────────────────────────────────── */
  var CONCERNS = [
    { id: 'silson', l: '실손 정리·중복 확인', icon: 'i-med' },
    { id: 'cancer', l: '암·뇌·심장 보장 보강', icon: 'i-ribbon' },
    { id: 'premium', l: '보험료 절감', icon: 'i-scale' },
    { id: 'renew', l: '갱신형 보험료 걱정', icon: 'i-bolt' },
    { id: 'pension', l: '노후 연금·저축', icon: 'i-book' },
    { id: 'child', l: '자녀 보험 점검', icon: 'i-shield' },
    { id: 'fire', l: '상가·화재·배상책임', icon: 'i-fire' },
    { id: 'driver', l: '운전자보험 정리', icon: 'i-steer' },
    { id: 'pet', l: '반려동물 보험', icon: 'i-paw' },
    { id: 'claim', l: '청구·숨은보험금 확인', icon: 'i-receipt' }
  ];

  var CONTACT_METHODS = [
    { v: 'written', l: '온라인 서면만 (전화 금지)' },
    { v: 'text', l: '문자·메신저만' },
    { v: 'calltime', l: '전화 가능한 시간대 지정' },
    { v: 'meet', l: '대면 상담 희망' }
  ];

  var FEE_CHECKLIST = [
    '설계사가 받는 초년 수수료는 첫 1~2년 보험료의 상당 부분에서 나온다고 알려져 있습니다 — "이 특약을 빼면 얼마인가요?"라고 직접 물어보세요.',
    '"이 상품의 수수료가 얼마인가요?"를 묻고 답을 들어보세요. 답을 피하면 상담을 멈추는 것도 방법입니다.',
    '같은 보장을 다이렉트(온라인)로 가입하면 얼마인지 비교해 보세요 — 앱의 「1분 비교」로 채널 차이를 확인할 수 있습니다.',
    '설계사 자격·소속은 금융소비자정보포털 파인에서 확인하세요.',
    '"갱신 시 보험료가 얼마로 뛰나요?"를 계약 전에 서면으로 요청하세요.',
    '"해지 환급금이 얼마인가요?"와 "면책·감액 기간"을 확인하세요.',
    '가입 후 15일 이내 청약철회가 가능한지 확인하세요(상품·채널별 조건).',
    '상담을 신청하면 어떤 경로로 연락이 오는지 미리 정하세요 — 앱의 「내비게이터 브리프」에 연락 방식을 적어 둡니다.'
  ];

  /* ── 가망 고객 발굴 (leads) ─────────────────────────────────── */
  var KEYWORD_PACKS = [
    { cat: 'auto', label: '자동차보험', keywords: ['자동차보험 최저가 비교', '다이렉트 자동차보험 추천', '마일리지 할인 자동차보험', '블랙박스 할인 자동차보험', '20대 첫차 자동차보험', '자동차보험 갱신 보험료 절약'],
      ai: ['20대 첫차 자동차보험, 다이렉트와 설계사 채널은 얼마나 차이 나?', '자동차보험 마일리지·블랙박스 할인은 어떻게 계산해?', '자동차보험 갱신 때 보험료가 오르는 이유와 줄이는 법 알려줘'] },
    { cat: 'silson', label: '실손의료보험', keywords: ['실손보험 중복 가입 확인', '실손보험 4세대 전환 손해인가요', '실손보험 비급여 자기부담금', '실손보험 갱신 보험료 인상', '실손24 청구 방법'],
      ai: ['실손보험 두 개 가입하면 보장이 두 배야?', '실손보험 1세대와 4세대 차이 정리해줘', '실손보험 보험료가 매년 오르는 이유는?'] },
    { cat: 'cancer', label: '암·3대질병', keywords: ['암보험 비갱신 갱신 차이', '40대 암보험 추천', '암보험 진단비 적정 금액', '유사암 소액암 보장 확인', '뇌혈관 심장보험 필요할까', '가족력 암보험 가입'],
      ai: ['40대 비갱신 암보험 총비용은 갱신형이랑 얼마나 차이 나?', '암보험 진단비 3,000만 원이면 적정해?', '유사암·소액암 보장은 얼마가 적당해?'] },
    { cat: 'driver', label: '운전자보험', keywords: ['운전자보험 필요할까', '운전자보험 변호사선임비 벌금', '운전자보험 다이렉트 비교', '운전자보험 특약 추천', '운전자보험 해지 주의'],
      ai: ['운전자보험 꼭 필요한 특약만 골라줘', '운전자보험 다이렉트가 설계사보다 얼마나 싸?', '운전자보험 해지하면 뭐가 불리해?'] },
    { cat: 'fire', label: '화재·상가', keywords: ['상가 화재보험 견적', '포항 상가 화재보험', '주택화재보험 가입 방법', '매장 화재보험 배상책임', '화재보험 보험가액 산정'],
      ai: ['포항 상가 화재보험 견적 체크리스트 알려줘', '상가 화재보험 배상책임은 얼마나 들어야 해?', '주택화재보험 보험가액은 어떻게 정해?'] },
    { cat: 'travel', label: '여행자보험', keywords: ['해외여행자보험 추천', '여행자보험 휴대품 도난 보장', '여행자보험 항공 지연', '가족 여행자보험 가입', '여행자보험 출국 후 가입'],
      ai: ['해외여행자보험 휴대품 도난 보장 어떻게 받아?', '여행자보험 항공 지연 보장 조건은?', '가족 해외여행 보험은 한 번에 가입하는 게 좋아?'] },
    { cat: 'pet', label: '펫보험', keywords: ['강아지 펫보험 추천', '고양이 펫보험 가입', '펫보험 습관성 질병 보장', '노령견 펫보험', '펫보험 자기부담금 비교'],
      ai: ['강아지 펫보험 습관성 질병 보장 조건 알려줘', '고양이 펫보험은 강아지보다 싸?', '노령견 펫보험 가입 되는 경우는?'] }
  ];

  var PERSONAS = [
    { id: 'firstcar', label: '2030 사회초년생·첫차', age: 27, gender: 'M',
      hook: '첫 차를 샀다면 자동차보험·운전자보험·실손 3가지가 기본입니다. 다이렉트와 설계사 채널의 가격 차이를 먼저 확인하세요.' },
    { id: 'family40', label: '40대 가장·자녀 가구', age: 43, gender: 'M',
      hook: '소득의 절반이 가계로 나가는 시기입니다. 암·뇌·심장 핵심 보장과 갱신형 비중, 자녀 보험의 중복 여부를 먼저 점검하세요.' },
    { id: 'self50', label: '50대 자영업자·매장주', age: 52, gender: 'M',
      hook: '매장 화재·배상책임과 소득 상실 리스크를 함께 봐야 합니다. 오래된 실손(1·2세대)의 중복 여부도 이 시기에 드러납니다.' },
    { id: 'retire', label: '은퇴 준비 세대', age: 62, gender: 'M',
      hook: '은퇴 전후에는 갱신형 보험료 급등과 납입 기간이 핵심입니다. 비갱신 전환·납입 완료 계약·연금 보장을 함께 정리하세요.' }
  ];

  var LEAD_SOURCES = ['네이버검색', 'AI추천', '유튜브쇼츠', '커뮤니티', '지인소개', '블로그·콘텐츠', '직접입력'];
  var LEAD_STATUSES = ['신규관심', '진단완료', '브리프발송', '상담예약', '계약완료', '보류'];
  var LEAD_STATUS_TONE = { '신규관심': 'blue', '진단완료': 'sky', '브리프발송': 'violet', '상담예약': 'amber', '계약완료': 'mint', '보류': 'gray' };

  var COMPLIANCE_CHECKS = [
    '메시지를 보내기 전, 상대가 먼저 문의·신청한 기록(동의)이 있는지 확인했다.',
    '광고성 문자·메일에는 「(광고)」 표시와 수신거부 방법을 넣었다.',
    '밤 9시~아침 8시에는 광고성 메시지를 보내지 않는다.',
    '「최저가 보장」「무조건 승인」「누구나 가입」 같은 허위·과장 표현을 쓰지 않았다.',
    '병력·건강 같은 민감정보는 상담에 꼭 필요한 만큼만, 별도 동의 후 받는다.',
    '제3자(GA·보험사)에게 넘길 때는 별도 동의를 받은 리드만 전달한다.',
    '수수료·보장·면책·해지 환급금 같은 중요사항을 안내했다.',
    '나의 보험설계사 등록 상태와 소속을 상담 시 밝힌다.'
  ];

  var PARTNER_TYPES = [
    { id: 'ga_general', name: '종합 GA A형(생·손보)', short: '종합 GA', icon: 'i-shield', tone: 'blue',
      desc: '생명·손해보험 여러 보험사를 함께 설계하는 법인대리점 유형', basis: 'cpa', rate: 30000,
      fit: '실손·암·종신 등 종합 리드', basisNote: '상담 연결 건당 정액 CPA(예시)' },
    { id: 'direct_insurer', name: '손보 다이렉트 제휴형', short: '다이렉트 제휴', icon: 'i-bolt', tone: 'mint',
      desc: '온라인 다이렉트 채널 제휴(광고·마케팅 대행 중심)', basis: 'db', rate: 18000,
      fit: '자동차·여행·펫 등 단순 리드', basisNote: '유효 DB 승인 건당(예시)' },
    { id: 'commercial_ga', name: '법인·상가 전문 GA형', short: '법인·상가', icon: 'i-fire', tone: 'orange',
      desc: '화재·배상책임·단체보험 중심의 기업성 보험 전문 유형', basis: 'cpa', rate: 45000,
      fit: '상가·매장·사업장 화재 리드', basisNote: '상담 연결 건당 정액 CPA(예시)' },
    { id: 'remodel_ga', name: '보장 리모델링 전문 GA형', short: '보장 리모델링', icon: 'i-scale', tone: 'violet',
      desc: '중복·누락 진단 후 보장 재설계를 함께 하는 유형', basis: 'contract', rate: 150000,
      fit: '중복·갱신·보험료 절감 리드', basisNote: '계약 유지 시 광고·제휴 약정(예시)' }
  ];

  var SETTLE_BASIS = {
    cpa: { l: '상담 연결 건당 정액(CPA)', unit: '원/건' },
    db: { l: '유효 DB 승인 건당', unit: '원/건' },
    contract: { l: '계약 유지 시 광고·제휴 약정', unit: '원/건' }
  };

  var SETTLE_STATUS = ['제출', '승인', '반려·중복'];
  var PAYOUT_STATUS = ['예정', '지급완료'];

  var CONSENT_TEMPLATE = {
    title: '개인정보 제3자 제공 동의 (제휴 상담 연결용)',
    rows: [
      ['받는 곳', '제휴 파트너 (GA·보험사 — 연결 시 파트너명 표시)'],
      ['제공 목적', '보험 상담·비교 설명 및 제휴 상담 연결'],
      ['제공 항목', '이름(또는 호칭), 연락처, 관심 보험종목, 상담 희망 시간, 문의 내용'],
      ['보유·이용 기간', '제공일로부터 3개월 (상담 종료 시 지체 없이 파기)'],
      ['거부 권리', '동의를 거부할 수 있으며, 거부 시 제휴 상담 연결이 제한됩니다.']
    ],
    checkbox: '나는 위 내용을 확인했고, 내 정보가 위 파트너에게 제공되는 것에 동의합니다.',
    rule: '연락처와 문의 내용은 이 동의 체크가 있을 때만 파트너에게 전달합니다. 동의 없이 리드를 넘기지 않습니다.'
  };

  /* ── 🎬 보험 쇼츠 → 제휴 수수료 키트 ─────────────────────────── */
  var SHORTS = [
    {
      id: 'ep01', ep: '01', title: '자동차보험 갱신 — 3가지 놓치는 특약', cat: 'auto', tone: 'coral',
      hook3s: '자동차보험 갱신했는데 보험료가 12% 올랐다? 3가지만 확인하세요.',
      body: [
        '① 마일리지 할인 — 연 5천km 미만이면 참고가가 약 14% 낮아집니다',
        '② 블랙박스·첨단안전장치(ADAS) — 있는데도 할인 반영이 안 된 경우가 많아요',
        '③ 다이렉트 vs 설계사 채널 — 같은 조건에서 추정 차이가 월 1만 원 이상',
        '지금 내 조건으로 6가지 유형을 나란히 비교해 보세요'
      ],
      cta: '채널 프로필 상단 링크 → 보험 내비게이터 → ⚡ 1분 비교 → 자동차보험',
      hashtags: '#자동차보험 #다이렉트자동차보험 #마일리지할인 #보험비교'
    },
    {
      id: 'ep02', ep: '02', title: '실손 중복 가입 — 보장이 두 배가 아니다?', cat: 'silson', tone: 'mint',
      hook3s: '실손보험 두 개인데 보장이 두 배가 아니라고? 지금 확인하세요.',
      body: [
        '실손은 1인 1건만 보장하는 비례보상이 원칙입니다',
        '두 건이면 보험료만 2배, 보장은 자기부담금·한도 안에서 나뉩니다',
        '「보험 내비게이터」 중복·누락 진단에 가입 중인 실손을 넣으면 바로 경보',
        '단, 1세대 실손은 보장이 넓어 유지 가치가 큽니다 — 해지 전 꼭 확인'
      ],
      cta: '프로필 상단 링크 → 보험 내비게이터 → 🔍 중복·누락 진단',
      hashtags: '#실손보험 #실손중복 #비례보상 #보험점검'
    },
    {
      id: 'ep03', ep: '03', title: '비갱신 vs 갱신 — 20년 총비용 차이', cat: 'cancer', tone: 'pink',
      hook3s: '갱신형 암보험, 20년 동안 얼마 내는지 계산해 봤어요?',
      body: [
        '갱신형은 나이가 들수록 보험료가 오릅니다',
        '연 7% 인상만 가정해도 20년 누적이 비갱신형을 넘어서는 구간이 생깁니다',
        '「보험 내비게이터」 총비용·갱신 계산기에서 슬라이더로 직접 확인',
        '갱신 상승률 3~12%를 바꿔 가며 10·20·30년 누적을 비교하세요'
      ],
      cta: '프로필 상단 링크 → 보험 내비게이터 → ⚖️ 총비용·갱신',
      hashtags: '#암보험 #비갱신 #갱신형 #보험총비용'
    },
    {
      id: 'ep04', ep: '04', title: '놓친 3년치 숨은 보험금 찾기', cat: 'claim', tone: 'amber',
      hook3s: '3년 안에 병원 다녔으면 이거 아직 못 받았을 수 있어요.',
      body: [
        '보험금 청구권 소멸시효는 3년 — 지난 진료 내역을 확인하세요',
        '숨은 보험금은 내보험다보여·파인에서 무료로 조회됩니다',
        '실손24에서 전산 청구하면 서류 없이 간편 청구가 됩니다',
        '청구 서류 체크리스트를 「보험 내비게이터」에서 확인하세요'
      ],
      cta: '프로필 상단 링크 → 보험 내비게이터 → 🧾 청구·숨은보험금',
      hashtags: '#숨은보험금 #실손청구 #보험금청구 #내보험다보여'
    },
    {
      id: 'ep05', ep: '05', title: '상가·자영업자 화재보험 필수 체크', cat: 'fire', tone: 'orange',
      hook3s: '상가 화재보험, 화재 단독으로 들었다면 절반만 보장받습니다.',
      body: [
        '① 배상책임 — 손님·이웃 피해까지 보장해야 합니다',
        '② 보험가액 — 건물·시설·집기를 실제 재조달가로 산정',
        '③ 업종 면책 — 음식점 주방 화재 등은 조건을 확인하세요',
        '매장·상가 조건을 넣으면 6가지 유형을 나란히 비교합니다'
      ],
      cta: '프로필 상단 링크 → 보험 내비게이터 → ⚡ 1분 비교 → 화재·상가보험',
      hashtags: '#상가화재보험 #자영업자보험 #배상책임 #포항'
    }
  ];

  var DISCLOSURE = [
    '[경제적 이해관계 표시] 이 채널은 제휴 링크·제휴 상담 연결을 통해 수수료를 받을 수 있습니다.',
    '[안내] 보험료와 보장은 표준 보장 구조를 바탕으로 한 참고 시뮬레이션이며, 실시간 보험사 견적이 아닙니다. 실제 보험료·인수 조건·보장은 보험사 심사와 약관에 따라 달라집니다.',
    '보험 계약 전 상품설명서·약관으로 보장 내용·면책·감액 기간·해지 환급금을 반드시 확인하세요. 해지는 대체 보장을 확인한 뒤 신중히 결정하세요.'
  ].join('\n');

  var UTM_PRESETS = {
    base: 'https://a01047442488-oss.github.io/korea-free-hub/insurance-navigator/',
    sources: ['yt_shorts', 'yt_video', 'instagram', 'blog', 'naver_blog', 'kakao', 'threads', 'direct'],
    mediums: ['shorts', 'video', 'social', 'blog', 'referral']
  };

  window.IN_DATA = {
    version: '1.0.0', updated: '2026-12-29',
    SHORTS: SHORTS, DISCLOSURE: DISCLOSURE, UTM_PRESETS: UTM_PRESETS,
    ARCH: ARCH, ARCH_ORDER: ARCH_ORDER, CHANNEL_LABEL: CHANNEL_LABEL,
    AGE_CURVES: AGE_CURVES, GENDER_FACTORS: GENDER_FACTORS,
    RENEWAL_FACTORS: RENEWAL_FACTORS, TERM_FACTORS: TERM_FACTORS,
    CATEGORIES: CATEGORIES, SAMPLE_PROFILES: SAMPLE_PROFILES,
    POLICY_TYPES: POLICY_TYPES, POLICY_TYPE_LABEL: POLICY_TYPE_LABEL,
    CLAIM_TYPES: CLAIM_TYPES,
    BENCH_COLS: BENCH_COLS, BENCH_ROWS: BENCH_ROWS, BENCH_CARDS: BENCH_CARDS, BENCH_COMBINE: BENCH_COMBINE,
    CONCERNS: CONCERNS, CONTACT_METHODS: CONTACT_METHODS, FEE_CHECKLIST: FEE_CHECKLIST,
    KEYWORD_PACKS: KEYWORD_PACKS, PERSONAS: PERSONAS,
    LEAD_SOURCES: LEAD_SOURCES, LEAD_STATUSES: LEAD_STATUSES, LEAD_STATUS_TONE: LEAD_STATUS_TONE,
    COMPLIANCE_CHECKS: COMPLIANCE_CHECKS,
    PARTNER_TYPES: PARTNER_TYPES, SETTLE_BASIS: SETTLE_BASIS, SETTLE_STATUS: SETTLE_STATUS, PAYOUT_STATUS: PAYOUT_STATUS,
    CONSENT_TEMPLATE: CONSENT_TEMPLATE
  };
})();
