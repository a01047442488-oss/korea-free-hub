/* ============================================================
 * 공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 — app.js
 * 순수 클라이언트 계산 · 외부 요청 0건 · localStorage 저장
 * 모든 수치는 참고 예시/사용자 입력 기반 시뮬레이션입니다.
 * ============================================================ */
'use strict';

(function () {
  var D = GR_DATA;
  var state = null;
  var projects = [];
  var toastTimer = null;
  var ringSeq = 0;
  var chartSeq = 0;

  /* ============================================================
   * 1. 유틸
   * ============================================================ */
  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function clamp(v, a, b) { v = n(v); return Math.max(a, Math.min(b, v)); }
  function deepClone(o) { return JSON.parse(JSON.stringify(o)); }
  function deepMerge(target, src) {
    if (!src || typeof src !== 'object') return target;
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        if (!target[k] || typeof target[k] !== 'object') target[k] = {};
        deepMerge(target[k], v);
      } else {
        target[k] = v;
      }
    });
    return target;
  }
  function getPath(obj, path) {
    var parts = path.split('.'); var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }
  function setPath(obj, path, val) {
    var parts = path.split('.'); var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = val;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fmtNum(v) {
    v = n(v);
    return Math.round(v).toLocaleString('ko-KR');
  }
  function fmtMan(v) {
    v = n(v);
    var sign = v < 0 ? '-' : ''; var a = Math.abs(v);
    if (a >= 10000) {
      var eok = a / 10000;
      return sign + (eok >= 100 ? eok.toFixed(0) : eok.toFixed(2)) + '억원';
    }
    return sign + Math.round(a).toLocaleString('ko-KR') + '만원';
  }
  function fmtPct(v, d) {
    if (v == null || !isFinite(v)) return '—';
    d = d == null ? 1 : d;
    return v.toFixed(d) + '%';
  }
  function fmtMonths(v) {
    if (v == null || !isFinite(v) || v <= 0) return '회수 불가';
    if (v > 600) return '600개월+';
    return Math.round(v).toLocaleString('ko-KR') + '개월';
  }
  function fmtSigned(v) {
    v = n(v);
    return (v > 0 ? '+' : '') + Math.round(v).toLocaleString('ko-KR');
  }
  function pad2(x) { return (x < 10 ? '0' : '') + x; }
  function todayStr() { var d = new Date(); return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); }
  function todayFile() { var d = new Date(); return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function ic(name, extra) {
    return '<svg class="ic' + (extra ? ' ' + extra : '') + '" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-' + name + '"></use></svg>';
  }
  function findById(arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function $(id) { return document.getElementById(id); }

  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function downloadBlob(content, mime, filename) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 600);
  }
  function fallbackCopy(txt, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? okMsg : '복사에 실패했습니다. 직접 선택해 복사해 주세요.');
  }
  function copyText(txt, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast(okMsg); }).catch(function () { fallbackCopy(txt, okMsg); });
    } else { fallbackCopy(txt, okMsg); }
  }

  /* ============================================================
   * 2. 상태 · 저장소
   * ============================================================ */
  function findPreset(id) { return findById(D.PRESETS, id) || D.PRESETS[0]; }
  function findStruct(id) { return findById(D.STRUCTURES, id) || D.STRUCTURES[0]; }
  function findPlaybook(id) { return findById(D.PLAYBOOK, id); }

  function defaultState(presetId) {
    var p = findPreset(presetId || 'smartfarm100');
    return {
      v: 1,
      activeTab: 'dashboard',
      presetId: p.id,
      presetNote: p.note,
      projectName: p.name,
      property: deepClone(p.property),
      capex: deepClone(p.capex),
      ops: deepClone(p.ops),
      funding: deepClone(p.funding),
      structureId: p.structureId,
      structure: deepClone(p.structure),
      target: { pct: 20, basis: 'equity' },
      compare: { rentPerPyeong: 3.5, sortBy: 'op', selectedModel: 'smartfarm-sixth' },
      vacancy: Object.assign({ vacantMonths: 12, discountRate: 4.5, trialRentFree: 3, trialRentCutPct: 5, trialTI: 1000 }, deepClone(p.vacancy || {})),
      ir: {
        mode: 'gov',
        region: '대전광역시 ○○구 ○○동 (예시)',
        companyType: '예비창업자(개인)',
        applicant: '○○컴퍼니 대표 (담당자)',
        jobsPlan: '청년 2명 + 중장년 1명 (예시)',
        kpiTarget: '',
        channels: '지역 카페·식당 5곳 납품, 주간 구독 60가구, 체험·교육 프로그램',
        selfPayPlan: '자기자금 + 정책융자 + 지자체 지원금 조달 계획 수립',
        socialPlan: '지역 초등학생 체험 교육, 취약계층 할인 판매'
      },
      scoreChecks: {},
      checklists: {},
      compareIds: [],
      repair: defaultRepair(),
      icmemo: defaultIcMemo(),
      settings: { fontScale: 0 }
    };
  }

  function normalizeState(saved) {
    var base = defaultState(saved && saved.presetId ? saved.presetId : 'smartfarm100');
    var s = deepMerge(deepClone(base), saved || {});
    if (!s.target || typeof s.target !== 'object') s.target = { pct: 20, basis: 'equity' };
    if (!s.compare) s.compare = { rentPerPyeong: 3.5, sortBy: 'op', selectedModel: 'smartfarm-sixth' };
    if (s.compare.selectedModel == null) s.compare.selectedModel = 'smartfarm-sixth';
    if (!s.ir || typeof s.ir !== 'object') s.ir = base.ir;
    if (!s.ir.mode) s.ir.mode = 'gov';
    if (!s.scoreChecks) s.scoreChecks = {};
    if (!s.checklists) s.checklists = {};
    if (!Array.isArray(s.compareIds)) s.compareIds = [];
    if (!s.settings) s.settings = { fontScale: 0 };
    if (!s.presetNote) s.presetNote = '';
    var tabs = ['dashboard', 'roadmap', 'lectures', 'property', 'compare', 'target20', 'funding', 'policy', 'vacancy', 'desk', 'repair', 'icmemo', 'ir', 'playbook', 'comparecat', 'projects', 'imcheck', 'permit'];
    if (tabs.indexOf(s.activeTab) < 0) s.activeTab = 'dashboard';
    if (!s.salesDesk || typeof s.salesDesk !== 'object') s.salesDesk = defaultSalesDesk();
    if (!Array.isArray(s.salesDesk.rooms)) s.salesDesk.rooms = defaultSalesDesk().rooms;
    if (!s.repair || typeof s.repair !== 'object') s.repair = defaultRepair();
    if (!s.repair.items || typeof s.repair.items !== 'object') s.repair.items = {};
    if (!s.repair.checklist || typeof s.repair.checklist !== 'object') s.repair.checklist = {};
    if (!s.repair.urgency) s.repair.urgency = 'normal';
    if (!(Number(s.repair.area) > 0)) s.repair.area = 20;
    if (!s.icmemo || typeof s.icmemo !== 'object') s.icmemo = defaultIcMemo();
    if (!s.icmemo.risks || typeof s.icmemo.risks !== 'object') s.icmemo.risks = {};
    return s;
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(D.STORAGE_KEY);
      if (!raw) { state = defaultState('smartfarm100'); projects = []; return; }
      var data = JSON.parse(raw);
      state = normalizeState(data && data.state ? data.state : data);
      projects = Array.isArray(data && data.projects) ? data.projects : [];
    } catch (e) {
      state = defaultState('smartfarm100'); projects = [];
    }
  }
  function persist() {
    try {
      localStorage.setItem(D.STORAGE_KEY, JSON.stringify({ v: 1, savedAt: new Date().toISOString(), state: state, projects: projects }));
    } catch (e) { /* 저장 실패 무시 (사생활 모드 등) */ }
  }

  /* ============================================================
   * 3. 계산 엔진
   * ============================================================ */
  function amort(principal, annualPct, grace, repay) {
    principal = Math.max(0, n(principal));
    repay = Math.max(1, Math.round(n(repay) || 0));
    var r = Math.max(0, n(annualPct)) / 100 / 12;
    var interestInit = principal * r;
    var payment;
    if (principal <= 0) payment = 0;
    else if (r === 0) payment = principal / repay;
    else payment = principal * r / (1 - Math.pow(1 + r, -repay));
    return {
      principal: principal, monthlyRate: r, interestInit: interestInit,
      payment: payment, grace: Math.max(0, n(grace)), repayMonths: repay,
      totalInterest: payment * repay - principal
    };
  }

  function calc(s) {
    var p = s.property, c = s.capex, o = s.ops, f = s.funding, st = s.structure || {}, sid = s.structureId || 'gov';
    var area = Math.max(0, n(p.areaPyeong));
    var years = Math.max(1, Math.round(n(p.leaseTermYears) || 3));
    var totalMonths = years * 12;

    /* --- 매물 비용 · 월 고정 점유비용 --- */
    var acqTax = 0, dealCost = 0, effRent = 0, rentFreeMonths = 0;
    var monthlyRent = Math.max(0, n(p.monthlyRent)), mgmtFee = Math.max(0, n(p.mgmtFee));
    var propertyTaxMonthly = 0, fixedOccupancy = 0, deposit = Math.max(0, n(p.deposit)), premium = Math.max(0, n(p.premium)), interiorSupport = Math.max(0, n(p.interiorSupport));
    if (p.dealType === 'auction') {
      acqTax = Math.max(0, n(p.winningBid)) * clamp(p.acqTaxRate, 0, 100) / 100;
      dealCost = Math.max(0, n(p.winningBid)) + acqTax + Math.max(0, n(p.legalFee)) + Math.max(0, n(p.evictionCost)) + Math.max(0, n(p.repairCost));
      propertyTaxMonthly = Math.max(0, n(p.propertyTaxAnnual)) / 12;
      fixedOccupancy = propertyTaxMonthly;
    } else {
      rentFreeMonths = clamp(p.rentFreeMonths, 0, Math.max(0, totalMonths - 1));
      effRent = (monthlyRent * (totalMonths - rentFreeMonths) + mgmtFee * totalMonths) / totalMonths;
      dealCost = Math.max(0, deposit + premium - interiorSupport);
      fixedOccupancy = effRent;
    }

    var facility = Math.max(0, n(c.facilityCost));
    var working = Math.max(0, n(c.workingCapital));
    var totalInvest = facility + working + dealCost;
    var guardT = Math.max(1, totalInvest);

    /* --- 조달 --- */
    var govSubsidyRate = clamp(f.govSubsidyRate, 0, 100);
    var govSubsidy = facility * govSubsidyRate / 100;
    var afterSubsidy = Math.max(0, totalInvest - govSubsidy);
    var auctionLoan = p.dealType === 'auction' ? Math.min(Math.max(0, n(p.auctionLoan)), afterSubsidy) : 0;
    var policyLoan = Math.min(Math.max(0, n(f.policyLoan)), Math.max(0, afterSubsidy - auctionLoan));
    var isFund = sid === 'fund';
    var remainEquity = Math.max(0, totalInvest - govSubsidy - auctionLoan - policyLoan);
    var partnerEquity;
    if (isFund) {
      partnerEquity = Math.min(Math.max(0, n(st.fundMembers) * n(st.fundMemberDues)), remainEquity);
    } else {
      partnerEquity = Math.min(totalInvest * clamp(f.partnerSharePct, 0, 100) / 100, remainEquity);
    }
    var myEquity = totalInvest - govSubsidy - auctionLoan - policyLoan - partnerEquity;
    var fundingTotal = govSubsidy + auctionLoan + policyLoan + partnerEquity + myEquity;

    /* --- 매출 · 원가 --- */
    var revCore = Math.max(0, n(o.revenue));
    var revSixth = clamp(o.sixthRevenue, 0, revCore);
    var revBase = revCore - revSixth;
    var cogsBase = revBase * clamp(o.baseCogsPct, 0, 100) / 100;
    var cogsSixth = revSixth * clamp(o.sixthVariablePct, 0, 100) / 100;
    var shareIncome = 0, programRevenue = 0;
    if (sid === 'share') shareIncome = Math.max(0, n(st.shareCount) * n(st.shareBoothRent) * clamp(st.shareOccupancyPct, 0, 100) / 100);
    if (sid === 'fund') programRevenue = Math.max(0, n(st.fundMembers) * n(st.fundProgramFee));
    var shareVar = shareIncome * 0.03;
    var programVar = programRevenue * 0.15;
    var structureRevenue = shareIncome + programRevenue;
    var totalRevenue = revCore + structureRevenue;
    var totalCogs = cogsBase + cogsSixth + shareVar + programVar;

    /* --- 운영비 --- */
    var elec = Math.max(0, n(o.electricity));
    var labor = Math.max(0, n(o.labor));
    var maint = Math.max(0, n(o.maintenance));
    var mkt = Math.max(0, n(o.marketing));
    var other = Math.max(0, n(o.other));
    var opexFixedItems = elec + labor + maint + mkt + other;
    var opexBeforeLandlord = fixedOccupancy + opexFixedItems;
    var opBeforeShare = totalRevenue - totalCogs - opexBeforeLandlord;
    var landlordRevShare = 0, landlordProfitShare = 0;
    if (sid === 'masterlease') landlordRevShare = totalRevenue * clamp(st.landlordRevSharePct, 0, 100) / 100;
    if (sid === 'revshare') landlordProfitShare = Math.max(0, opBeforeShare) * clamp(st.landlordProfitSharePct, 0, 100) / 100;
    var landlordShare = landlordRevShare + landlordProfitShare;
    var op = opBeforeShare - landlordShare; // 월 영업이익 (금융비용·상각 전)
    var totalOpex = totalCogs + opexBeforeLandlord + landlordShare;

    /* --- 부채 --- */
    var policyDebt = amort(policyLoan, f.policyLoanRate, f.policyLoanGrace, f.policyLoanMonths);
    var auctionDebt = amort(auctionLoan, p.auctionLoanRate, 0, p.auctionLoanMonths);
    var debtService = policyDebt.payment + auctionDebt.payment;
    var monthlyInterest = policyDebt.interestInit + auctionDebt.interestInit;

    /* --- 공동투자 워터폴 --- */
    var distributable = op - debtService;
    var hasPartner = partnerEquity > 0.01;
    var fee = 0, pref = 0, prefPaid = 0, prefShortfall = 0, splitPartner = 0, partnerDistribution = 0, operatorCash = distributable;
    if (hasPartner) {
      var avail = Math.max(0, distributable);
      fee = Math.min(avail, Math.max(0, totalRevenue * clamp(f.mgmtFeePct, 0, 100) / 100));
      avail -= fee;
      pref = partnerEquity * clamp(f.preferredReturnPct, 0, 100) / 100 / 12;
      prefPaid = Math.min(avail, pref);
      prefShortfall = pref - prefPaid;
      avail -= prefPaid;
      splitPartner = avail * clamp(f.profitSplitPct, 0, 100) / 100;
      partnerDistribution = prefPaid + splitPartner;
      operatorCash = distributable - partnerDistribution;
    }
    var partnerPayback = (hasPartner && partnerDistribution > 0.01) ? partnerEquity / partnerDistribution : Infinity;
    var partnerMonthlyYield = (hasPartner && partnerEquity > 0) ? partnerDistribution / partnerEquity * 100 : 0;

    /* --- 수익성 지표 --- */
    var roi = totalInvest > 0 ? op / totalInvest * 100 : 0;
    var roe = myEquity > 0 ? operatorCash / myEquity * 100 : null;
    var roiAnnualSimple = roi * 12;
    var roeAnnualSimple = roe == null ? null : roe * 12;
    var paybackEquity = operatorCash > 0 ? myEquity / operatorCash : Infinity;
    var paybackTotal = op > 0 ? totalInvest / op : Infinity;
    var dscr = debtService > 0.01 ? op / debtService : null;

    /* --- 6차 · 구조 수입 비중 --- */
    var sixthSharePct = totalRevenue > 0 ? revSixth / totalRevenue * 100 : 0;
    var structureSharePct = totalRevenue > 0 ? structureRevenue / totalRevenue * 100 : 0;
    var selfSharePct = totalInvest > 0 ? (totalInvest - govSubsidy) / totalInvest * 100 : 0;
    var govSharePct = totalInvest > 0 ? govSubsidy / totalInvest * 100 : 0;
    var equitySharePct = totalInvest > 0 ? myEquity / totalInvest * 100 : 0;

    /* --- 목표 20% --- */
    var basis = s.target && s.target.basis === 'total' ? 'total' : 'equity';
    var targetPct = Math.max(0, n(s.target && s.target.pct));
    var basisBase = basis === 'equity' ? myEquity : totalInvest;
    var basisProfit = basis === 'equity' ? operatorCash : op;
    var basisValue = basis === 'equity' ? (roe == null ? 0 : roe) : roi;
    var targetProfitNeeded = basisBase * targetPct / 100;
    var gapMonthly = Math.max(0, targetProfitNeeded - basisProfit);
    var gapPct = targetPct - basisValue;
    var met = basisBase > 0 && gapPct <= 0.0001 && gapMonthly <= 0.01;

    return {
      area: area, totalMonths: totalMonths,
      acqTax: acqTax, dealCost: dealCost, effRent: effRent, rentFreeMonths: rentFreeMonths,
      monthlyRent: monthlyRent, mgmtFee: mgmtFee, propertyTaxMonthly: propertyTaxMonthly,
      fixedOccupancy: fixedOccupancy, deposit: deposit, premium: premium, interiorSupport: interiorSupport,
      facility: facility, working: working, totalInvest: totalInvest, guardT: guardT,
      govSubsidyRate: govSubsidyRate, govSubsidy: govSubsidy, policyLoan: policyLoan, auctionLoan: auctionLoan,
      partnerEquity: partnerEquity, myEquity: myEquity, fundingTotal: fundingTotal,
      revCore: revCore, revSixth: revSixth, revBase: revBase, cogsBase: cogsBase, cogsSixth: cogsSixth,
      shareIncome: shareIncome, programRevenue: programRevenue, structureRevenue: structureRevenue,
      totalRevenue: totalRevenue, totalCogs: totalCogs,
      elec: elec, labor: labor, maint: maint, mkt: mkt, other: other,
      opexFixedItems: opexFixedItems, opexBeforeLandlord: opexBeforeLandlord,
      landlordRevShare: landlordRevShare, landlordProfitShare: landlordProfitShare, landlordShare: landlordShare,
      opBeforeShare: opBeforeShare, op: op, totalOpex: totalOpex,
      policyDebt: policyDebt, auctionDebt: auctionDebt, debtService: debtService, monthlyInterest: monthlyInterest,
      distributable: distributable, hasPartner: hasPartner, fee: fee, pref: pref, prefPaid: prefPaid,
      prefShortfall: prefShortfall, splitPartner: splitPartner, partnerDistribution: partnerDistribution,
      operatorCash: operatorCash, partnerPayback: partnerPayback, partnerMonthlyYield: partnerMonthlyYield,
      roi: roi, roe: roe, roiAnnualSimple: roiAnnualSimple, roeAnnualSimple: roeAnnualSimple,
      paybackEquity: paybackEquity, paybackTotal: paybackTotal, dscr: dscr,
      sixthSharePct: sixthSharePct, structureSharePct: structureSharePct,
      selfSharePct: selfSharePct, govSharePct: govSharePct, equitySharePct: equitySharePct,
      basis: basis, targetPct: targetPct, basisBase: basisBase, basisProfit: basisProfit,
      basisValue: basisValue, targetProfitNeeded: targetProfitNeeded, gapMonthly: gapMonthly, gapPct: gapPct, met: met,
      structureId: sid
    };
  }

  /* apply 병합 시뮬레이션 */
  function stateWithApply(base, apply) {
    var s = deepClone(base);
    if (apply) {
      if (apply.funding) deepMerge(s.funding, apply.funding);
      if (apply.property) deepMerge(s.property, apply.property);
      if (apply.capex) deepMerge(s.capex, apply.capex);
      if (apply.ops) deepMerge(s.ops, apply.ops);
      if (apply.structure) deepMerge(s.structure, apply.structure);
      if (apply.structureId) s.structureId = apply.structureId;
    }
    return s;
  }

  /* 경매/임대 전환 시뮬레이션용: 지정 방식의 값으로 계산 */
  function calcPreview(apply) {
    var s = stateWithApply(state, apply);
    return { s: s, m: calc(s) };
  }

  /* ============================================================
   * 4. 인라인 SVG 차트
   * ============================================================ */
  function waterfallSVG(items, title) {
    var W = 760, H = 300, padL = 16, padR = 16, padT = 36, padB = 70;
    var nItems = items.length;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var cum = 0; var bars = [];
    items.forEach(function (it) {
      var v = n(it.value);
      if (it.type === 'total') {
        bars.push({ start: 0, end: v, v: Math.abs(v), raw: v, label: it.label, color: it.color || '#0ea5e9', sign: '+' });
        cum = v;
      } else if (it.type === 'minus') {
        var d = Math.abs(v);
        bars.push({ start: cum - d, end: cum, v: d, raw: -d, label: it.label, color: it.color || '#fb7185', sign: '-' });
        cum -= d;
      } else {
        bars.push({ start: 0, end: v, v: Math.abs(v), raw: v, label: it.label, color: it.color || (it.type === 'result' ? '#4f46e5' : '#10b981'), sign: '' });
        cum = v;
      }
    });
    var vals = [0];
    bars.forEach(function (b) { vals.push(b.start); vals.push(b.end); });
    var maxV = Math.max.apply(null, vals); if (maxV <= 0) maxV = 1;
    var minV = Math.min.apply(null, vals); if (minV > 0) minV = 0;
    var range = (maxV - minV) || 1;
    function yOf(v) { return padT + (maxV - v) / range * plotH; }
    var slot = plotW / Math.max(1, nItems);
    var bw = Math.min(46, slot * 0.58);
    var out = [];
    out.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(title || '손익 워터폴 차트') + '">');
    out.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="14" fill="#fbfdff"/>');
    /* grid */
    for (var g = 0; g <= 3; g++) {
      var gv = minV + range * g / 3; var gy = yOf(gv);
      out.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#e8eef5" stroke-width="1"/>');
      out.push('<text x="' + (padL + 4) + '" y="' + (gy - 3).toFixed(1) + '" text-anchor="start" font-size="9" fill="#94a3b8" font-family="sans-serif">' + Math.round(gv).toLocaleString('ko-KR') + '만</text>');
    }
    var zeroY = yOf(0);
    out.push('<line x1="' + padL + '" y1="' + zeroY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + zeroY.toFixed(1) + '" stroke="#94a3b8" stroke-width="1.4"/>');
    bars.forEach(function (b, i) {
      var cx = padL + slot * (i + 0.5);
      var yTop = yOf(Math.max(b.start, b.end));
      var yBot = yOf(Math.min(b.start, b.end));
      var h = Math.max(2, yBot - yTop);
      out.push('<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="6" fill="' + b.color + '" opacity="0.92"/>');
      out.push('<rect x="' + (cx - bw / 2 + 3).toFixed(1) + '" y="' + (yTop + 2).toFixed(1) + '" width="' + Math.max(3, bw - 6).toFixed(1) + '" height="' + Math.min(6, h * 0.3).toFixed(1) + '" rx="3" fill="#fff" opacity="0.32"/>');
      /* connector */
      if (i < bars.length - 1) {
        var next = bars[i + 1];
        var connFrom = (b.type === 'total' || b.type === 'sub' || b.type === 'result') ? b.end : b.end;
        var yy = yOf(connFrom);
        out.push('<line x1="' + (cx + bw / 2).toFixed(1) + '" y1="' + yy.toFixed(1) + '" x2="' + (cx + slot - bw / 2).toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="3 3"/>');
      }
      var valTxt = (b.raw < 0 ? '-' : (b.sign === '+' ? '+' : (b.raw > 0 && (b.type === 'sub' || b.type === 'result') ? '+' : ''))) + Math.round(Math.abs(b.raw)).toLocaleString('ko-KR');
      var ty = Math.min(yTop - 5, yOf(b.end) - 5);
      if (b.raw < 0) ty = yBot + 12;
      out.push('<text x="' + cx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + (b.raw < 0 ? '#be123c' : '#0f172a') + '" font-family="sans-serif">' + valTxt + '</text>');
      /* rotated label */
      out.push('<text x="' + cx.toFixed(1) + '" y="' + (H - padB + 18) + '" text-anchor="end" font-size="10.5" fill="#475569" font-family="sans-serif" transform="rotate(-32 ' + cx.toFixed(1) + ' ' + (H - padB + 18) + ')">' + esc(b.label) + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  }

  function hbarSVG(items, title) {
    var W = 720, rowH = 36, top = 34, bottom = 14;
    var H = top + items.length * rowH + bottom;
    var labelW = 132, x0 = 144, barW = 452, valW = 108;
    var vals = items.map(function (x) { return n(x.value); });
    var maxV = Math.max.apply(null, vals.concat([1]));
    var minV = Math.min.apply(null, vals.concat([0]));
    var range = (maxV - minV) || 1;
    function xOf(v) { return x0 + (v - minV) / range * barW; }
    var zeroX = xOf(0);
    var out = [];
    out.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(title || '월 영업이익 비교') + '">');
    out.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="14" fill="#fbfdff"/>');
    out.push('<text x="10" y="20" font-size="11" font-weight="700" fill="#64748b" font-family="sans-serif">단위: 만원/월 · 기준 면적 · 평당 월세 반영</text>');
    var gridVals = [0, Math.round(maxV / 2), Math.round(maxV)];
    gridVals.forEach(function (gv) {
      var gx = xOf(gv);
      out.push('<line x1="' + gx.toFixed(1) + '" y1="' + (top - 6) + '" x2="' + gx.toFixed(1) + '" y2="' + (H - 8) + '" stroke="#e8eef5" stroke-width="1"/>');
      out.push('<text x="' + gx.toFixed(1) + '" y="' + (top - 10) + '" text-anchor="middle" font-size="9" fill="#94a3b8" font-family="sans-serif">' + gv.toLocaleString('ko-KR') + '</text>');
    });
    out.push('<line x1="' + zeroX.toFixed(1) + '" y1="' + (top - 4) + '" x2="' + zeroX.toFixed(1) + '" y2="' + (H - 8) + '" stroke="#94a3b8" stroke-width="1.4"/>');
    items.forEach(function (it, i) {
      var y = top + i * rowH;
      var v = n(it.value);
      var bx = v >= 0 ? zeroX : xOf(v);
      var bwid = Math.abs(xOf(v) - zeroX);
      var col = it.color || (v < 0 ? '#fb7185' : '#10b981');
      out.push('<text x="10" y="' + (y + 21) + '" font-size="11.5" font-weight="700" fill="#334155" font-family="sans-serif">' + esc(it.label) + '</text>');
      out.push('<rect x="' + bx.toFixed(1) + '" y="' + (y + 8) + '" width="' + Math.max(2, bwid).toFixed(1) + '" height="19" rx="9" fill="' + col + '" opacity="0.92"/>');
      if (bwid > 8) out.push('<rect x="' + (bx + 3).toFixed(1) + '" y="' + (y + 10) + '" width="' + Math.max(2, bwid - 6).toFixed(1) + '" height="4.5" rx="2.2" fill="#fff" opacity="0.34"/>');
      var tx = v >= 0 ? (xOf(v) + 6) : (xOf(v) - 6);
      out.push('<text x="' + tx.toFixed(1) + '" y="' + (y + 22) + '" text-anchor="' + (v >= 0 ? 'start' : 'end') + '" font-size="11.5" font-weight="800" fill="' + (v < 0 ? '#be123c' : '#0f172a') + '" font-family="sans-serif">' + (v > 0 ? '+' : '') + Math.round(v).toLocaleString('ko-KR') + '</text>');
      if (it.sub) out.push('<text x="' + tx.toFixed(1) + '" y="' + (y + 32) + '" text-anchor="' + (v >= 0 ? 'start' : 'end') + '" font-size="8.6" fill="#94a3b8" font-family="sans-serif">' + esc(it.sub) + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  }

  function vacancyChartSVG(monthlyLoss, currentMonths) {
    var W = 680, H = 210, padL = 46, padR = 16, padT = 18, padB = 30;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var maxMonth = 36; var maxVal = Math.max(1, monthlyLoss * maxMonth);
    function xOf(mo) { return padL + (mo / maxMonth) * plotW; }
    function yOf(v) { return padT + (1 - v / maxVal) * plotH; }
    var pts = [];
    for (var mo = 0; mo <= maxMonth; mo++) pts.push(xOf(mo).toFixed(1) + ',' + yOf(monthlyLoss * mo).toFixed(1));
    var out = [];
    out.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="공실 방치 개월별 누적 손실">');
    out.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="14" fill="#fffbf5"/>');
    for (var g = 0; g <= 3; g++) {
      var gv = maxVal * g / 3; var gy = yOf(gv);
      out.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#f1e4d1" stroke-width="1"/>');
      out.push('<text x="' + (padL - 6) + '" y="' + (gy + 3).toFixed(1) + '" text-anchor="end" font-size="9" fill="#94a3b8" font-family="sans-serif">' + Math.round(gv).toLocaleString('ko-KR') + '</text>');
    }
    out.push('<polygon points="' + xOf(0).toFixed(1) + ',' + yOf(0).toFixed(1) + ' ' + pts.join(' ') + ' ' + xOf(maxMonth).toFixed(1) + ',' + yOf(0).toFixed(1) + '" fill="#fb923c" opacity="0.16"/>');
    out.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="#f97316" stroke-width="3" stroke-linecap="round"/>');
    [0, 3, 6, 12, 24, 36].forEach(function (mo) {
      var cx = xOf(mo), cy = yOf(monthlyLoss * mo);
      out.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="4" fill="#fff" stroke="#f97316" stroke-width="2.4"/>');
      out.push('<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="9.5" fill="#64748b" font-family="sans-serif">' + mo + '개월</text>');
      if (mo === 3 || mo === 12 || mo === 36) {
        out.push('<text x="' + cx.toFixed(1) + '" y="' + (cy - 8).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#9a3412" font-family="sans-serif">' + Math.round(monthlyLoss * mo).toLocaleString('ko-KR') + '만</text>');
      }
    });
    if (currentMonths > 0 && currentMonths <= maxMonth) {
      out.push('<line x1="' + xOf(currentMonths).toFixed(1) + '" y1="' + padT + '" x2="' + xOf(currentMonths).toFixed(1) + '" y2="' + (H - padB) + '" stroke="#e11d48" stroke-width="1.6" stroke-dasharray="5 4"/>');
      out.push('<text x="' + (xOf(currentMonths) + 4).toFixed(1) + '" y="' + (padT + 12) + '" font-size="9.5" font-weight="800" fill="#be123c" font-family="sans-serif">현재 ' + currentMonths + '개월</text>');
    }
    out.push('</svg>');
    return out.join('');
  }

  function ringSvg(pct, c1, c2, strokeW) {
    pct = Math.max(0, Math.min(100, n(pct)));
    var id = 'rg' + (++ringSeq);
    var C = 2 * Math.PI * 44;
    var dash = C * pct / 100;
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
      '<circle cx="50" cy="50" r="44" fill="none" stroke="#e8eef5" stroke-width="' + (strokeW || 10) + '"/>' +
      '<circle cx="50" cy="50" r="44" fill="none" stroke="url(#' + id + ')" stroke-width="' + (strokeW || 10) + '" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(2) + ' ' + C.toFixed(2) + '"/></svg>';
  }

  /* ============================================================
   * 5. 공통 HTML 조각
   * ============================================================ */
  function sumRow(label, value, cls) {
    return '<div class="sum-row' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><b>' + value + '</b></div>';
  }
  function gm(label, value, cls) {
    return '<div class="gm' + (cls ? ' ' + cls : '') + '">' + label + '<b>' + value + '</b></div>';
  }
  function stackHtml(m) {
    var total = Math.max(0.0001, m.totalInvest);
    var segs = [
      { k: 'gov', label: '정부 보조금', v: m.govSubsidy },
      { k: 'loan', label: '정책 융자', v: m.policyLoan },
      { k: 'al', label: '매입 대출', v: m.auctionLoan },
      { k: 'partner', label: m.structureId === 'fund' ? '조합원 출자' : '공동투자', v: m.partnerEquity },
      { k: 'me', label: '내 자기자본', v: m.myEquity }
    ].filter(function (x) { return x.v > 0.5; });
    if (!segs.length) return '<div class="empty-box">조달 금액이 없습니다.</div>';
    var html = '<div class="stack-bar" role="img" aria-label="자금 조달 구성 막대">';
    segs.forEach(function (x) {
      html += '<div class="stack-seg ' + x.k + '" style="width:' + (x.v / total * 100).toFixed(1) + '%" title="' + x.label + ' ' + fmtMan(x.v) + '"></div>';
    });
    html += '</div><div class="stack-legend">';
    segs.forEach(function (x) {
      html += '<span class="leg"><i class="' + x.k + '"></i>' + x.label + ' <b>' + fmtMan(x.v) + '</b> (' + (x.v / total * 100).toFixed(1) + '%)</span>';
    });
    html += '</div>';
    return html;
  }
  function structChipsHtml(activeId) {
    return D.STRUCTURES.map(function (st) {
      var pm = calc(stateWithApply(state, st.apply));
      var roe = pm.roe == null ? '—' : fmtPct(pm.roe, 1);
      return '<button type="button" class="schip' + (st.id === activeId ? ' active' : '') + '" data-action="apply-structure" data-id="' + st.id + '" title="' + esc(st.name) + '">' + ic(st.icon) + '<span>' + st.no + ' ' + st.short + '</span><span class="sc-roi">ROE ' + roe + '</span></button>';
    }).join('');
  }
  function dealBadge(p) {
    return p.dealType === 'auction'
      ? '<span class="badge amber">🔨 경매 매입</span>'
      : '<span class="badge em">🏪 일반 중개 임차</span>';
  }

  /* ============================================================
   * 6. 상단 요약 · 대시보드
   * ============================================================ */
  function renderQuickbar() {
    var m = calc(state);
    var st = findStruct(state.structureId);
    var val = state.target.basis === 'equity' ? m.roe : m.roi;
    var valTxt = val == null ? '—' : fmtPct(val, 1);
    var statusHtml = m.met
      ? '<span class="badge em">✓ ' + state.target.pct + '% 달성</span>'
      : '<span class="badge coral">' + state.target.pct + '% 미달 (' + Math.max(0, m.gapPct).toFixed(1) + '%p)</span>';
    var html =
      '<div class="quickbar-inner">' +
        '<div class="qb-name"><strong>' + esc(state.projectName || '이름 없는 프로젝트') + '</strong>' +
          '<small>' + dealBadge(state.property) + ' · 구조: ' + st.no + ' ' + st.short + ' · ' + esc(state.presetNote || '사용자 입력') + '</small></div>' +
        '<div class="qb-kpis">' +
          '<div class="qb-kpi"><span>총투자비</span><b>' + fmtMan(m.totalInvest) + '</b></div>' +
          '<div class="qb-kpi"><span>내 자기자본</span><b>' + fmtMan(m.myEquity) + '</b></div>' +
          '<div class="qb-kpi"><span>월 영업이익</span><b>' + fmtMan(m.op) + '</b></div>' +
          '<div class="qb-kpi"><span>' + (state.target.basis === 'equity' ? '월 ROE' : '월 ROI') + '</span><b>' + valTxt + '</b></div>' +
          '<div class="qb-kpi ' + (m.met ? 'ok' : 'bad') + '"><span>' + state.target.pct + '% 목표</span><b>' + (m.met ? '달성' : '미달') + '</b></div>' +
        '</div>' +
        '<div class="qb-actions">' +
          '<button type="button" class="btn primary sm" data-action="go-tab" data-tab="target20">' + ic('target') + '역산기</button>' +
          '<button type="button" class="btn ghost sm" data-action="go-tab" data-tab="ir">' + ic('doc') + '제안서</button>' +
        '</div>' +
      '</div>';
    $('quickbar').innerHTML = html;
    /* 앱 탭 표시는 별도 표시 */
    var hs = $('heroSummary'); if (hs) {
      hs.innerHTML =
        '<div class="hs-item">총투자비<b>' + fmtMan(m.totalInvest) + '</b></div>' +
        '<div class="hs-item">월 영업이익<b>' + fmtMan(m.op) + '</b></div>' +
        '<div class="hs-item">월 자기자본 수익률(ROE)<b>' + (m.roe == null ? '—' : fmtPct(m.roe, 1)) + '</b></div>' +
        '<div class="hs-item">' + state.target.pct + '% 목표<b class="' + (m.met ? 'pos' : 'neg') + '">' + (m.met ? '달성' : '미달 · ' + fmtMan(m.gapMonthly) + ' 부족') + '</b></div>';
    }
    var top = $('heroShareStat'); if (top) { /* reserved */ }
    void statusHtml;
  }

  function renderDashboard() {
    var m = calc(state);
    var st = findStruct(state.structureId);
    var kpis = [
      { tone: 'em', icon: 'wallet', label: '총투자비', val: fmtMan(m.totalInvest), sub: '시설 ' + fmtMan(m.facility) + ' + 운전 ' + fmtMan(m.working) + ' + 매물 ' + fmtMan(m.dealCost) },
      { tone: 'teal', icon: 'bank', label: '정부 보조금', val: fmtMan(m.govSubsidy), sub: '시설비의 ' + m.govSubsidyRate.toFixed(0) + '% · 총투자비의 ' + m.govSharePct.toFixed(1) + '%' },
      { tone: 'indigo', icon: 'wallet', label: '내 자기자본', val: fmtMan(m.myEquity), sub: '총투자비의 ' + m.equitySharePct.toFixed(1) + '%' + (m.policyLoan > 0 ? ' · 정책융자 ' + fmtMan(m.policyLoan) : '') },
      { tone: 'violet', icon: 'handshake', label: (m.structureId === 'fund' ? '조합원 출자' : '공동투자') + ' · 부채', val: fmtMan(m.partnerEquity + m.policyLoan + m.auctionLoan), sub: (m.structureId === 'fund' ? '조합원 ' : '공동투자 ') + fmtMan(m.partnerEquity) + ' · 융자 ' + fmtMan(m.policyLoan + m.auctionLoan) },
      { tone: 'sky', icon: 'chart', label: '월 매출', val: fmtMan(m.totalRevenue), sub: '6차 매출 ' + m.sixthSharePct.toFixed(1) + '%' + (m.structureRevenue > 0.5 ? ' · 구조수입 ' + fmtMan(m.structureRevenue) : '') },
      { tone: 'amber', icon: 'bolt', label: '월 운영비', val: fmtMan(m.totalOpex), sub: '원가 ' + fmtMan(m.totalCogs) + ' + 고정비·임대 ' + fmtMan(m.opexBeforeLandlord + m.landlordShare) },
      { tone: 'em', icon: 'coins', label: '월 영업이익', val: fmtMan(m.op), sub: '금융비용·감가상각 전' + (m.landlordShare > 0.5 ? ' (임대인 배분 후)' : '') },
      { tone: 'coral', icon: 'shield', label: '월 자기자본 순현금', val: fmtMan(m.operatorCash), sub: '대출 원리금·공동투자 배분 후' }
    ];
    $('kpiGrid').innerHTML = kpis.map(function (k) {
      return '<div class="kpi ' + k.tone + '"><div class="k-top">' + ic(k.icon) + k.label + '</div><div class="k-val">' + k.val + '</div><div class="k-sub">' + k.sub + '</div></div>';
    }).join('');

    /* 목표 게이지 */
    var basisLabel = state.target.basis === 'equity' ? '자기자본 대비 (ROE)' : '총투자비 대비 (ROI)';
    var val = state.target.basis === 'equity' ? m.roe : m.roi;
    var valTxt = val == null ? '—' : fmtPct(val, 1);
    var pctOfGoal = m.targetPct > 0 ? (val == null ? 0 : val / m.targetPct * 100) : 0;
    var gauge = ringSvg(pctOfGoal, m.met ? '#34d399' : '#fb7185', m.met ? '#0ea5e9' : '#f59e0b', 10);
    var html = '<div class="gauge-flex">' +
      '<div class="gauge-wrap">' + gauge + '<div class="gauge-center"><b>' + valTxt + '</b><span>' + basisLabel + '</span></div></div>' +
      '<div class="gauge-info">' +
        '<div class="gauge-status"><span class="gauge-big-status">' + state.target.pct + '% 목표 ' + (m.met ? '달성 ✓' : '미달') + '</span>' +
          (m.met ? '<span class="badge em">달성</span>' : '<span class="badge coral">' + Math.max(0, m.gapPct).toFixed(1) + '%p 부족</span>') +
          '<span class="badge indigo">' + st.no + ' ' + st.short + '</span></div>' +
        '<p class="small muted">' + (m.met
          ? '현재 가정 기준으로 목표를 달성했습니다. 다만 감가상각·세금·시장 변동은 반영되지 않았으니 반드시 재검토하세요.'
          : '목표까지 월 <b>' + fmtMan(m.gapMonthly) + '</b> 부족합니다. ④ 역산기에서 5가지 레버를 확인하세요.') + '</p>' +
        '<div class="gauge-metrics">' +
          gm('현재 월수익률', valTxt, m.met ? 'ok' : 'bad') +
          gm('목표 월수익률', fmtPct(m.targetPct, 1), '') +
          gm('갭', m.met ? '0.0%p' : Math.max(0, m.gapPct).toFixed(1) + '%p', m.met ? 'ok' : 'bad') +
          gm('갭 월 금액', m.met ? '0만원' : fmtMan(m.gapMonthly), m.met ? 'ok' : 'bad') +
          gm('총투자 대비 월 ROI', fmtPct(m.roi, 1), '') +
          gm('자기자본 회수(단순)', fmtMonths(m.paybackEquity), '') +
        '</div>' +
        '<div class="btn-row" style="margin-top:10px"><button type="button" class="btn primary sm" data-action="go-tab" data-tab="target20">' + ic('target') + '④ 역산기에서 해결책 보기</button>' +
        '<button type="button" class="btn ghost sm" data-action="go-tab" data-tab="funding">' + ic('coins') + '8구조 비교</button></div>' +
      '</div></div>';
    $('dashTarget').innerHTML = html;

    /* 자금구성 + 구조 스위처 */
    $('dashFunding').innerHTML = stackHtml(m) +
      '<div class="sum-list" style="margin-top:10px">' +
        sumRow('조달 합계', fmtMan(m.fundingTotal) + ' / 총투자비 ' + fmtMan(m.totalInvest), (Math.abs(m.fundingTotal - m.totalInvest) < 1 ? '' : 'warn')) +
        sumRow('월 대출 원리금 (거치 후)', m.debtService > 0 ? fmtMan(m.debtService) : '없음', m.debtService > 0 ? '' : 'hl') +
        sumRow('월 금융비용(초기 이자)', fmtMan(m.monthlyInterest), '') +
      '</div>';
    $('dashStructures').innerHTML = structChipsHtml(state.structureId);

    /* 워터폴 */
    var wfItems = [
      { label: '총매출', value: m.totalRevenue, type: 'total' },
      { label: '원가·변동비', value: -m.totalCogs, type: 'minus' },
      { label: '전기료', value: -m.elec, type: 'minus' },
      { label: '인건비', value: -m.labor, type: 'minus' },
      { label: '유지관리', value: -m.maint, type: 'minus' },
      { label: '마케팅·기타', value: -(m.mkt + m.other), type: 'minus' },
      { label: (state.property.dealType === 'auction' ? '보유세' : '임대료(렌트프리 반영)'), value: -m.fixedOccupancy, type: 'minus' }
    ];
    if (m.landlordShare > 0.5) wfItems.push({ label: '임대인 배분', value: -m.landlordShare, type: 'minus' });
    wfItems.push({ label: '월 영업이익', value: m.op, type: 'sub', color: '#10b981' });
    if (m.debtService > 0.5) wfItems.push({ label: '대출 원리금', value: -m.debtService, type: 'minus' });
    if (m.partnerDistribution > 0.5) wfItems.push({ label: '공동투자 배당', value: -m.partnerDistribution, type: 'minus' });
    wfItems.push({ label: '자기자본 순현금', value: m.operatorCash, type: 'result', color: '#4f46e5' });
    $('dashWaterfall').innerHTML = waterfallSVG(wfItems, '월 손익 브리지');

    /* 인사이트 */
    var ins = [];
    if (m.dscr != null) {
      ins.push(sumRow('DSCR (영업이익 ÷ 원리금)', m.dscr.toFixed(2) + '배', m.dscr < 1 ? 'warn' : (m.dscr < 1.2 ? 'warn' : 'hl')));
    }
    ins.push(sumRow('임대료·보유세 부담률 (매출 대비)', (m.totalRevenue > 0 ? (m.fixedOccupancy + m.landlordShare) / m.totalRevenue * 100 : 0).toFixed(1) + '%', ''));
    ins.push(sumRow('전기료 부담률 (매출 대비)', (m.totalRevenue > 0 ? m.elec / m.totalRevenue * 100 : 0).toFixed(1) + '%', (m.totalRevenue > 0 && m.elec / m.totalRevenue > 0.12) ? 'warn' : ''));
    ins.push(sumRow('6차 매출 비중', m.sixthSharePct.toFixed(1) + '%', m.sixthSharePct >= 30 ? 'hl' : ''));
    ins.push(sumRow('자기자본 회수기간 (단순)', fmtMonths(m.paybackEquity) + ' · 총투자 회수 ' + fmtMonths(m.paybackTotal), ''));
    if (m.hasPartner) {
      ins.push(sumRow('공동투자자 월 배당 · 단순 회수', fmtMan(m.partnerDistribution) + ' · ' + fmtMonths(m.partnerPayback), m.prefShortfall > 0.5 ? 'warn' : ''));
    }
    ins.push(sumRow('연 단순환산 (참고)', 'ROI ' + fmtPct(m.roiAnnualSimple, 1) + ' · ROE ' + fmtPct(m.roeAnnualSimple, 1) + ' <span class="small muted">(복리 아님)</span>', ''));
    if (!m.met) ins.push(sumRow('20% 목표 갭', '월 ' + fmtMan(m.gapMonthly) + ' 부족 (' + Math.max(0, m.gapPct).toFixed(1) + '%p)', 'warn'));
    $('dashInsights').innerHTML = '<div class="sum-list">' + ins.join('') + '</div>';

    /* 액션 */
    var acts = [];
    if (!m.met) acts.push('<button type="button" class="btn primary block" data-action="go-tab" data-tab="target20">' + ic('target') + '④ 역산기 — 월 ' + fmtMan(m.gapMonthly) + ' 갭의 해결 레버 보기</button>');
    if (state.funding.govSubsidyRate < 70) acts.push('<button type="button" class="btn amber block" data-action="apply-subsidy70">' + ic('bank') + '보조금 70% 적용 비교</button>');
    acts.push('<button type="button" class="btn indigo block" data-action="go-tab" data-tab="funding">' + ic('coins') + '⑤ 8가지 자금구조 비교하기</button>');
    acts.push('<button type="button" class="btn outline block" data-action="go-tab" data-tab="playbook">' + ic('globe') + '🌍 글로벌 해법 (수익연동·협동조합·마스터리스)</button>');
    acts.push('<button type="button" class="btn outline block" data-action="go-tab" data-tab="ir">' + ic('doc') + '⑧ 정부 공모 제안서 100점 자가점검</button>');
    acts.push('<button type="button" class="btn indigo block" data-action="go-tab" data-tab="roadmap">' + ic('bank') + '🏛️ 2027 정부 로드맵 · RE:CORE 자가진단</button>');
    acts.push('<button type="button" class="btn coral block" data-action="go-tab" data-tab="lectures">' + ic('doc') + '🎬 박쌤 강의 10강 + 소개 영상 보기</button>');
    $('dashActions').innerHTML = '<div class="sum-list">' + acts.join('') + '</div>';
  }

  /* ============================================================
   * 7. 매물 스튜디오
   * ============================================================ */
  function renderProperty() {
    /* 프리셋 */
    var presetIcons = { smartfarm100: 'sprout', warehouse50: 'box', golf110: 'golf', kitchen35: 'chef', salad80: 'leaf' };
    $('presetBar').innerHTML = D.PRESETS.map(function (p) {
      return '<button type="button" class="preset-btn' + (state.presetId === p.id ? ' active' : '') + '" data-action="quick-preset" data-preset="' + p.id + '">' +
        '<span class="p-ic">' + ic(presetIcons[p.id] || 'store') + '</span>' +
        '<b>' + esc(p.name) + '</b><small>' + esc(p.note) + '</small></button>';
    }).join('');

    /* 세그먼트 활성 */
    document.querySelectorAll('#dealSeg .seg-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.deal === state.property.dealType);
    });
    var lease = $('leaseFields'), auc = $('auctionFields');
    if (lease) lease.className = 'deal-group ' + (state.property.dealType === 'lease' ? 'show' : 'dim');
    if (auc) auc.className = 'deal-group ' + (state.property.dealType === 'auction' ? 'show' : 'dim');

    var m = calc(state), p = state.property;
    var rows = [];
    rows.push(sumRow('매물 방식', p.dealType === 'auction' ? '경매 매입 (낙찰가 기준)' : '일반 중개 · 임대차', 'total'));
    rows.push(sumRow('공간', p.areaPyeong + '평 (' + (n(p.areaPyeong) * 3.3058).toFixed(1) + '㎡) · ' + esc(p.floor) + ' · 층고 ' + p.ceilingCm + 'cm · 주차 ' + p.parking + '대', ''));
    if (p.dealType === 'lease') {
      rows.push(sumRow('보증금·월세·관리비', fmtMan(p.deposit) + ' / ' + fmtMan(p.monthlyRent) + ' / ' + fmtMan(p.mgmtFee), ''));
      rows.push(sumRow('렌트프리 ' + m.rentFreeMonths + '개월 반영 월평균 임대료', fmtMan(m.effRent) + ' (기간 ' + p.leaseTermYears + '년)', 'hl'));
      rows.push(sumRow('권리금 − 인테리어 지원금', fmtMan(p.premium) + ' − ' + fmtMan(p.interiorSupport), ''));
    } else {
      rows.push(sumRow('감정가 → 낙찰가 (낙찰률)', fmtMan(p.appraisal) + ' → ' + fmtMan(p.winningBid) + ' (' + (n(p.appraisal) > 0 ? n(p.winningBid) / n(p.appraisal) * 100 : 0).toFixed(1) + '%)', ''));
      rows.push(sumRow('취득세 (' + p.acqTaxRate + '%) · 법무 · 명도 · 수리', fmtMan(m.acqTax) + ' · ' + fmtMan(p.legalFee) + ' · ' + fmtMan(p.evictionCost) + ' · ' + fmtMan(p.repairCost), ''));
      rows.push(sumRow('매입 대출 · 월 원리금', fmtMan(p.auctionLoan) + ' (' + p.auctionLoanRate + '%) · ' + fmtMan(m.auctionDebt.payment), ''));
    }
    rows.push(sumRow('매물 관련 비용 합계', fmtMan(m.dealCost), ''));
    rows.push(sumRow('총투자비 (시설 ' + fmtMan(m.facility) + ' + 운전 ' + fmtMan(m.working) + ' + 매물 ' + fmtMan(m.dealCost) + ')', fmtMan(m.totalInvest), 'total'));

    $('dealSummary').innerHTML = '<div class="sum-list">' + rows.join('') + '</div>';

    /* 일반 중개 vs 경매 비교 */
    var sl = deepClone(state); sl.property.dealType = 'lease'; var ml = calc(sl);
    var sa = deepClone(state); sa.property.dealType = 'auction'; var ma = calc(sa);
    var hasAuc = n(p.winningBid) > 0;
    var dc = '<div class="tbl-wrap"><table class="tbl" style="min-width:520px"><thead><tr><th>항목</th><th>일반 중개 (임차)</th><th>경매 매입 (낙찰)</th></tr></thead><tbody>';
    function cmpRow(label, a, b, hl) {
      return '<tr' + (hl ? ' class="hl"' : '') + '><td>' + label + '</td><td>' + a + '</td><td>' + b + '</td></tr>';
    }
    dc += cmpRow('매물 비용 합계', fmtMan(ml.dealCost), hasAuc ? fmtMan(ma.dealCost) : '미입력', false);
    dc += cmpRow('월 임대료 / 보유세', fmtMan(ml.fixedOccupancy), hasAuc ? fmtMan(ma.fixedOccupancy) : '—', false);
    dc += cmpRow('총투자비', fmtMan(ml.totalInvest), hasAuc ? fmtMan(ma.totalInvest) : '—', false);
    dc += cmpRow('내 자기자본', fmtMan(ml.myEquity), hasAuc ? fmtMan(ma.myEquity) : '—', false);
    dc += cmpRow('월 영업이익', fmtMan(ml.op), hasAuc ? fmtMan(ma.op) : '—', true);
    dc += cmpRow('월 자기자본 순현금', fmtMan(ml.operatorCash), hasAuc ? fmtMan(ma.operatorCash) : '—', false);
    dc += cmpRow('월 ROE (자기자본 대비)', ml.roe == null ? '—' : fmtPct(ml.roe, 1), (hasAuc && ma.roe != null) ? fmtPct(ma.roe, 1) : '—', true);
    dc += cmpRow('자기자본 회수', fmtMonths(ml.paybackEquity), hasAuc ? fmtMonths(ma.paybackEquity) : '—', false);
    dc += '</tbody></table></div>';
    dc += '<div class="btn-row" style="margin-top:10px">' +
      '<button type="button" class="btn ' + (p.dealType === 'lease' ? 'primary' : 'outline') + ' sm" data-action="set-deal" data-deal="lease">일반 중개로 전환</button>' +
      '<button type="button" class="btn ' + (p.dealType === 'auction' ? 'amber' : 'outline') + ' sm" data-action="set-deal" data-deal="auction">경매 매입으로 전환</button></div>';
    $('dealCompare').innerHTML = dc;
  }

  /* ============================================================
   * 8. 업종 8종 비교
   * ============================================================ */
  function modelMetrics(model, rentPerPyeong) {
    var sixth = model.sixthSharePct ? model.revenue * model.sixthSharePct / 100 : 0;
    var base = model.revenue - sixth;
    var cogs = base * (model.cogsPct || 0) / 100 + sixth * ((model.sixthCogsPct != null ? model.sixthCogsPct : 35) / 100);
    var rent = model.area * rentPerPyeong;
    var fixedOps = model.electricity + model.labor + model.maintenance + model.marketing + model.other;
    var op = model.revenue - cogs - fixedOps - rent;
    var payback = op > 0 ? model.capex / op : Infinity;
    var fitScore = model.fit.floor + model.fit.ceiling + model.fit.parking;
    var ref = D.MODEL_REFS[model.id] || {};
    return { model: model, cogs: cogs, rent: rent, fixedOps: fixedOps, op: op, payback: payback, fitScore: fitScore, ref: ref };
  }
  function fitBadges(model) {
    function cls(v) { return v >= 3 ? 'ok' : (v === 2 ? 'mid' : 'low'); }
    return '<span class="fit-badge ' + cls(model.fit.floor) + '">층 ' + esc(model.fitLabel.floor) + '</span>' +
      '<span class="fit-badge ' + cls(model.fit.ceiling) + '">층고 ' + esc(model.fitLabel.ceiling) + '</span>' +
      '<span class="fit-badge ' + cls(model.fit.parking) + '">주차 ' + esc(model.fitLabel.parking) + '</span>';
  }
  function renderCompare() {
    var rpp = Math.max(0, n(state.compare.rentPerPyeong));
    var list = D.MODELS.map(function (md) { return modelMetrics(md, rpp); });
    var sortBy = state.compare.sortBy;
    list.sort(function (a, b) {
      if (sortBy === 'payback') { var pa = isFinite(a.payback) ? a.payback : 1e9, pb = isFinite(b.payback) ? b.payback : 1e9; return pa - pb; }
      if (sortBy === 'fit') return b.fitScore - a.fitScore;
      return b.op - a.op;
    });
    if (!findById(D.MODELS, state.compare.selectedModel)) state.compare.selectedModel = D.MODELS[1].id;
    var selModel = findById(D.MODELS, state.compare.selectedModel);
    $('compareSelectedLabel').value = selModel ? selModel.name : '';

    var palette = ['#10b981', '#14b8a6', '#6366f1', '#f59e0b', '#ec4899', '#a855f7', '#0ea5e9', '#fb7185'];
    var tbl = '<table class="tbl" style="min-width:1120px"><thead><tr>' +
      '<th>업종</th><th>기준 면적</th><th>적합도 (층·층고·주차)</th><th>초기 투자</th><th>월 매출</th><th>원가</th><th>전기료</th><th>유지비(유지·인건·기타)</th><th>월 임대료</th><th>월 영업이익</th><th>회수기간(자체)</th><th>업계 참고</th></tr></thead><tbody>';
    list.forEach(function (r, idx) {
      var md = r.model;
      var isSel = md.id === state.compare.selectedModel;
      tbl += '<tr class="clickable' + (isSel ? ' sel' : '') + '" data-action="select-model" data-model="' + md.id + '">' +
        '<td><span class="tname">' + esc(md.name) + '</span><span class="tsub">' + esc(md.floorReq) + ' · ' + esc(md.ceilingReq) + '</span></td>' +
        '<td>' + md.area + '평</td>' +
        '<td class="wrapcell">' + fitBadges(md) + '</td>' +
        '<td>' + fmtNum(md.capex) + '</td>' +
        '<td>' + fmtNum(md.revenue) + '</td>' +
        '<td>' + fmtNum(r.cogs) + '</td>' +
        '<td>' + fmtNum(md.electricity) + '</td>' +
        '<td>' + fmtNum(md.labor + md.maintenance + md.marketing + md.other) + '</td>' +
        '<td>' + fmtNum(r.rent) + '</td>' +
        '<td><b class="' + (r.op >= 0 ? 'pos' : 'neg') + '">' + fmtSigned(r.op) + '</b></td>' +
        '<td>' + (isFinite(r.payback) ? Math.round(r.payback) + '개월' : '회수 불가') + '</td>' +
        '<td class="wrapcell" style="min-width:210px"><span class="small">' + esc(md.refPayback) + '</span></td></tr>';
    });
    tbl += '</tbody></table>';
    tbl += '<p class="small muted" style="margin-top:8px">표 클릭 → 아래 상세·워터폴이 바뀝니다. 금액 단위: 만원. 임대료 = 기준 면적 × 평당 월세(' + rpp + '만원). 모든 수치는 참고 예시입니다.</p>';
    $('compareMatrix').innerHTML = tbl;

    /* 바 차트 */
    var barItems = list.map(function (r, i) {
      var refTxt = r.ref.refRange ? ('참고 ' + r.ref.refRange) : (r.ref.refMonths ? ('참고 ' + r.ref.refMonths + '개월') : '예시');
      return { label: r.model.short, value: r.op, color: r.op < 0 ? '#fb7185' : palette[i % palette.length], sub: refTxt };
    });
    $('compareBars').innerHTML = hbarSVG(barItems, '8개 업종 월 영업이익 비교');

    /* 선택 업종 상세 */
    var sr = null;
    list.forEach(function (r) { if (r.model.id === state.compare.selectedModel) sr = r; });
    if (!sr) sr = list[0];
    var md2 = sr.model;
    var det = '<div class="sum-list">' +
      sumRow('선택 업종', '<b>' + esc(md2.name) + '</b>', 'total') +
      sumRow('면적·층수·층고·주차', md2.area + '평 · ' + esc(md2.floorReq) + ' · ' + esc(md2.ceilingReq) + ' · ' + esc(md2.parkingReq), '') +
      sumRow('업계 참고', esc(md2.refPayback), 'warn') +
      sumRow('월 매출 · 원가 · 전기료', fmtNum(md2.revenue) + ' · ' + fmtNum(sr.cogs) + ' · ' + fmtNum(md2.electricity) + ' (만원)', '') +
      sumRow('유지·인건·마케팅·기타', fmtNum(md2.labor + md2.maintenance + md2.marketing + md2.other) + '만원', '') +
      sumRow('월 임대료 (평당 ' + rpp + '만원)', fmtNum(sr.rent) + '만원', '') +
      sumRow('월 영업이익 · 자체 회수기간', '<b class="' + (sr.op >= 0 ? 'pos' : 'neg') + '">' + fmtSigned(sr.op) + '만원</b> · ' + (isFinite(sr.payback) ? Math.round(sr.payback) + '개월' : '회수 불가'), 'hl') +
      '</div>';
    $('compareDetail').innerHTML = det;
    var wf = [
      { label: '월매출', value: md2.revenue, type: 'total' },
      { label: '원가·변동비', value: -sr.cogs, type: 'minus' },
      { label: '전기료', value: -md2.electricity, type: 'minus' },
      { label: '인건비', value: -md2.labor, type: 'minus' },
      { label: '유지관리', value: -md2.maintenance, type: 'minus' },
      { label: '마케팅·기타', value: -(md2.marketing + md2.other), type: 'minus' },
      { label: '월 임대료', value: -sr.rent, type: 'minus' },
      { label: '월 영업이익', value: sr.op, type: 'result', color: sr.op >= 0 ? '#4f46e5' : '#e11d48' }
    ];
    $('compareWaterfall').innerHTML = waterfallSVG(wf, md2.name + ' 손익 워터폴');
  }

  /* ============================================================
   * 9. 월 20% 역산기
   * ============================================================ */
  function sixthRetention(s, m) {
    var probe = deepClone(s);
    probe.ops.revenue = n(probe.ops.revenue) + 100;
    probe.ops.sixthRevenue = Math.min(probe.ops.revenue, n(probe.ops.sixthRevenue) + 100);
    var pm = calc(probe);
    var p0 = m.basis === 'equity' ? m.operatorCash : m.op;
    var p1 = m.basis === 'equity' ? pm.operatorCash : pm.op;
    return (p1 - p0) / 100;
  }

  function computeLevers(s, m) {
    var t = m.targetPct / 100;
    var isEq = m.basis === 'equity';
    var gap = m.gapMonthly;
    var levers = [];

    /* ① 정부 보조금 상향 */
    (function () {
      var fac = m.facility, cur = m.govSubsidyRate, maxRate = 70;
      var L = { num: '1', key: 'subsidy', title: '정부 보조금 비율 상향', actions: [] };
      if (m.met) { L.cls = 'met'; L.badge = '이미 달성'; L.need = '조치 불필요'; L.desc = '현재 조건으로 목표를 달성했습니다.'; levers.push(L); return; }
      if (fac <= 0) { L.cls = 'impossible'; L.badge = '불가'; L.need = '시설·장비비가 0이라 보조금 레버가 없습니다'; L.desc = '시설·장비 투자비를 입력해야 보조금 계산이 가능합니다.'; levers.push(L); return; }
      var profitEq = m.operatorCash;
      var eqNeeded = profitEq > 0 ? profitEq / t : Infinity;
      var gNeeded = m.totalInvest - m.policyLoan - m.auctionLoan - m.partnerEquity - eqNeeded;
      var rateNeeded = gNeeded / fac * 100;
      var s70 = deepClone(s); s70.funding.govSubsidyRate = maxRate;
      var m70 = calc(s70);
      var after70 = isEq ? m70.roe : m70.roi;
      var eqStr = function (mm) { return mm.roe == null ? '—' : fmtPct(mm.roe, 1); };
      if (isEq) {
        if (rateNeeded <= cur + 0.01) {
          L.cls = 'met'; L.badge = '이미 충족'; L.need = '현재 보조금율 ' + cur + '%로 충분';
          L.desc = '보조금율을 더 올리지 않아도 자기자본 기준 목표를 달성합니다.';
        } else if (rateNeeded <= maxRate) {
          L.cls = 'feasible'; L.badge = '가능';
          L.need = '보조금율 ' + cur.toFixed(0) + '% → <b>' + rateNeeded.toFixed(1) + '%</b> 상향 (보조금 ' + fmtMan(Math.max(0, fac * rateNeeded / 100 - m.govSubsidy)) + ' 추가)';
          L.desc = '대전형 70% 지원 사례(시설 구축비 70% 시비 지원 / 자부담 30%) 범위 이내입니다. 다만 공모 선정·자부담 조달은 별도 조건입니다.';
          L.actions.push({ label: '보조금 70% 적용', action: 'apply-subsidy70', cls: 'primary' });
        } else {
          L.cls = 'limited'; L.badge = '상한 초과';
          L.need = '필요 보조금율 <b>' + rateNeeded.toFixed(1) + '%</b> — 상한 70% 초과 (' + (rateNeeded - 70).toFixed(1) + '%p 부족)';
          L.desc = '보조금 상한 70%를 적용해도 자기자본 ' + fmtMan(m70.myEquity) + ' · ROE ' + eqStr(m70) + '로 목표 ' + fmtPct(m.targetPct, 1) + '에 ' + Math.max(0, m70.gapPct).toFixed(1) + '%p 부족합니다. 다른 레버와 조합이 필요합니다.';
          if (cur < 70) L.actions.push({ label: '보조금 70% 적용', action: 'apply-subsidy70', cls: 'primary' });
        }
        L.after = [{ label: '70% 적용 후 ROE', value: eqStr(m70) + ' (목표 ' + fmtPct(m.targetPct, 1) + ')', below: m70.roe == null || m70.roe < m.targetPct }];
      } else {
        L.cls = 'limited'; L.badge = 'ROI엔 영향 없음';
        L.need = '총투자비 기준 ROI는 보조금으로 변하지 않습니다';
        L.desc = '보조금은 무상지원이라 자기자본만 줄입니다. 참고로 보조금 70% 적용 시 자기자본 기준 ROE는 ' + eqStr(m70) + ' (현재 ' + eqStr(m) + ')로 개선됩니다.';
        if (cur < 70) L.actions.push({ label: '보조금 70% 적용', action: 'apply-subsidy70', cls: 'primary' });
        L.after = [{ label: '70% 적용 후 자기자본 ROE', value: eqStr(m70), below: m70.roe == null || m70.roe < m.targetPct }];
      }
      levers.push(L);
    })();

    /* ② 렌트프리 · 월세 인하 */
    (function () {
      var L = { num: '2', key: 'rent', title: '렌트프리 · 월세 인하', actions: [] };
      if (m.met) { L.cls = 'met'; L.badge = '이미 달성'; L.need = '조치 불필요'; L.desc = '현재 조건으로 목표를 달성했습니다.'; levers.push(L); return; }
      if (s.property.dealType !== 'lease') {
        L.cls = 'limited'; L.badge = '임대 아님'; L.need = '경매 매물은 임대료 레버 대신 수리비·보유세 절감으로 검토';
        L.desc = '경매 매입은 월세가 없습니다. ④의 다른 레버(6차 매출·시설비 절감·저리 융자)와 ③ 수리비 절감을 활용하세요.';
        levers.push(L); return;
      }
      var maxCut = m.monthlyRent + m.mgmtFee;
      if (gap <= maxCut + 0.01 && m.monthlyRent > 0) {
        var newRent = Math.max(0, m.monthlyRent - gap);
        var cutPct = m.monthlyRent > 0 ? gap / m.monthlyRent * 100 : 0;
        var extraFree = gap * m.totalMonths / m.monthlyRent;
        var newFree = m.rentFreeMonths + extraFree;
        if (gap <= m.monthlyRent + 0.01) {
          L.cls = 'feasible'; L.badge = '가능';
          L.need = '월세 <b>' + fmtMan(gap) + '</b> 인하 (' + fmtNum(m.monthlyRent) + '→' + fmtNum(newRent) + '만원, ' + cutPct.toFixed(1) + '%) 또는 렌트프리 <b>' + extraFree.toFixed(1) + '개월</b> 추가 (총 ' + newFree.toFixed(1) + '개월 / ' + state.property.leaseTermYears + '년)';
          L.desc = '렌트프리 1개월은 월세 ' + fmtMan(m.monthlyRent) + ' 절감 효과입니다. 현재 렌트프리 ' + m.rentFreeMonths + '개월이 반영된 월평균 임대료는 ' + fmtMan(m.effRent) + '입니다.';
          var sR = deepClone(s); sR.property.monthlyRent = newRent;
          var mR = calc(sR);
          var afterVal = isEq ? mR.roe : mR.roi;
          L.after = [{ label: '월세 인하 후 ' + (isEq ? 'ROE' : 'ROI'), value: (afterVal == null ? '—' : fmtPct(afterVal, 1)), below: afterVal == null || afterVal < m.targetPct }];
        } else {
          L.cls = 'limited'; L.badge = '비현실적';
          L.need = '월세를 0원으로 낮춰도 부족 — 월세 + 관리비 전액 무상(' + fmtMan(maxCut) + ') 필요';
          L.desc = '임대료만으로는 목표 달성이 어렵습니다. 6차 매출·시설비 절감·보조금 등과 조합하세요.';
          L.need = '월세 0원 + 관리비 0원(' + fmtMan(maxCut) + ' 절감)까지 해야 목표 — 임대인 수용 곤란';
        }
      } else {
        L.cls = 'impossible'; L.badge = '불가';
        L.need = '월세·관리비 전액 0원으로도 <b>' + fmtMan(gap - maxCut) + '</b> 부족';
        L.desc = '임대료 레버만으로는 달성 불가합니다. 다른 레버를 함께 쓰세요.';
      }
      levers.push(L);
    })();

    /* ③ 6차 매출 비중 상향 */
    (function () {
      var L = { num: '3', key: 'sixth', title: '6차 매출(체험·교육·구독) 비중 상향', actions: [] };
      if (m.met) { L.cls = 'met'; L.badge = '이미 달성'; L.need = '조치 불필요'; L.desc = '현재 조건으로 목표를 달성했습니다.'; levers.push(L); return; }
      var cm = 1 - clamp(state.ops.sixthVariablePct, 0, 100) / 100;
      var ret = sixthRetention(s, m);
      if (cm <= 0.01 || ret <= 0.005) {
        L.cls = 'impossible'; L.badge = '불가';
        L.need = '6차 매출 공헌이익률이 없어 매출을 늘려도 이익이 늘지 않습니다';
        L.desc = '② 매물 스튜디오에서 6차 매출 변동비율(현재 ' + state.ops.sixthVariablePct + '%)을 점검하세요.';
        levers.push(L); return;
      }
      var add = gap / ret;
      var newSixth = m.revSixth + add;
      var newRev = m.totalRevenue + add;
      var shareAfter = newRev > 0 ? newSixth / newRev * 100 : 0;
      var probe = deepClone(s);
      probe.ops.revenue = n(probe.ops.revenue) + add;
      probe.ops.sixthRevenue = n(probe.ops.sixthRevenue) + add;
      var pm = calc(probe);
      var afterVal = isEq ? pm.roe : pm.roi;
      L.cls = 'feasible'; L.badge = '가능';
      L.need = '월 6차 매출 <b>+' + fmtMan(add) + '</b> (현재 ' + fmtMan(m.revSixth) + ' → ' + fmtMan(newSixth) + ', 6차 비중 ' + m.sixthSharePct.toFixed(1) + '% → ' + shareAfter.toFixed(1) + '%)';
      L.desc = '6차 매출 공헌이익률 ' + (cm * 100).toFixed(0) + '% 가정(변동비율 ' + state.ops.sixthVariablePct + '%). 서울신문 2026-01-30: 상추 1kg 8,000원 vs 체험 80,000원 vs 교육 230,000원(약 29배). ' + (m.hasPartner ? '공동투자 배분 후 순효과 기준으로 역산했습니다.' : '');
      L.after = [{ label: '6차 반영 후 ' + (isEq ? 'ROE' : 'ROI'), value: (afterVal == null ? '—' : fmtPct(afterVal, 1)), below: afterVal == null || afterVal < m.targetPct }];
      L.actions.push({ label: '6차 결합 적용 (+' + fmtMan(add) + ')', action: 'apply-sixth', cls: 'amber' });
      levers.push(L);
    })();

    /* ④ 초기 시설비 절감 */
    (function () {
      var L = { num: '4', key: 'facility', title: '초기 시설비 절감', actions: [] };
      if (m.met) { L.cls = 'met'; L.badge = '이미 달성'; L.need = '조치 불필요'; L.desc = '현재 조건으로 목표를 달성했습니다.'; levers.push(L); return; }
      var fac = m.facility;
      if (fac <= 0) { L.cls = 'impossible'; L.badge = '불가'; L.need = '시설·장비비가 0이라 절감 여지가 없습니다'; L.desc = ''; levers.push(L); return; }
      if (isEq) {
        var eqNeeded = m.operatorCash > 0 ? m.operatorCash / t : Infinity;
        var sRate = m.govSubsidyRate / 100;
        var dC = (m.myEquity - eqNeeded) / Math.max(0.0001, (1 - sRate));
        if (dC <= 0.01) { L.cls = 'met'; L.badge = '이미 충족'; L.need = '절감 불필요'; L.desc = ''; levers.push(L); return; }
        if (dC <= fac + 0.01) {
          var probe = deepClone(s); probe.capex.facilityCost = Math.max(0, fac - dC);
          var pm = calc(probe);
          L.cls = 'feasible'; L.badge = '가능';
          L.need = '시설·장비비 <b>' + fmtMan(dC) + '</b> 절감 (' + (dC / fac * 100).toFixed(1) + '%, ' + fmtMan(fac) + ' → ' + fmtMan(fac - dC) + ')';
          L.desc = '보조금(' + m.govSubsidyRate.toFixed(0) + '%)이 시설비에 비례해 함께 줄어 자기자본은 ' + fmtMan(dC * (1 - sRate)) + ' 감소합니다. 견적 재협상·중고 설비·단계 투자로 달성하세요.';
          L.after = [{ label: '절감 후 ROE', value: (pm.roe == null ? '—' : fmtPct(pm.roe, 1)), below: pm.roe == null || pm.roe < m.targetPct }];
        } else {
          L.cls = 'impossible'; L.badge = '불가';
          L.need = '시설비 전액(0원)을 절감해도 부족 — 필요 절감액 ' + fmtMan(dC) + ' / 시설비 ' + fmtMan(fac);
          L.desc = '시설비 레버만으로는 목표 달성이 안 됩니다.';
        }
      } else {
        var tNeeded = m.op > 0 ? m.op / t : Infinity;
        var dT = m.totalInvest - tNeeded;
        if (dT <= 0.01) { L.cls = 'met'; L.badge = '이미 충족'; L.need = '절감 불필요'; L.desc = ''; levers.push(L); return; }
        if (dT <= fac + 0.01) {
          var probe2 = deepClone(s); probe2.capex.facilityCost = Math.max(0, fac - dT);
          var pm2 = calc(probe2);
          L.cls = 'feasible'; L.badge = '가능';
          L.need = '총투자비 <b>' + fmtMan(dT) + '</b> 절감 — 시설·장비비 ' + fmtMan(dT) + ' 절감 (' + (dT / fac * 100).toFixed(1) + '%)';
          L.desc = '총투자비 기준 ROI는 분모(총투자비)를 줄여 개선합니다.';
          L.after = [{ label: '절감 후 ROI', value: fmtPct(pm2.roi, 1), below: pm2.roi < m.targetPct }];
        } else {
          L.cls = 'impossible'; L.badge = '불가';
          L.need = '시설비 전액 절감으로도 부족 — 필요 총투자비 절감 ' + fmtMan(dT) + ' (시설비 ' + fmtMan(fac) + ')';
          L.desc = '';
        }
      }
      levers.push(L);
    })();

    /* ⑤ 대출·공동투자 레버리지 */
    (function () {
      var L = { num: '5', key: 'leverage', title: '대출 · 공동투자 레버리지', actions: [] };
      if (m.met) { L.cls = 'met'; L.badge = '이미 달성'; L.need = '추가 레버리지 불필요'; L.desc = '현재 조건으로 목표를 달성했습니다. 차입 확대는 상환 부담만 늘립니다.'; levers.push(L); return; }
      if (!isEq) {
        var sRoe = deepClone(s); sRoe.target.basis = 'equity'; var mRoe = calc(sRoe);
        L.cls = 'limited'; L.badge = 'ROI엔 영향 없음';
        L.need = '총투자비 기준 ROI는 차입·지분 구조로 변하지 않습니다';
        L.desc = '참고: 같은 조건의 자기자본 기준 ROE는 ' + (mRoe.roe == null ? '—' : fmtPct(mRoe.roe, 1)) + '입니다. 저리 융자·공동투자는 자기자본을 대체해 ROE를 움직입니다.';
        levers.push(L); return;
      }
      var rate = Math.max(0, n(s.funding.policyLoanRate));
      var kUnit = amort(1, rate, 0, Math.max(1, n(s.funding.policyLoanMonths) || 48)).payment;
      if (t <= kUnit) {
        L.cls = 'impossible'; L.badge = '역레버리지';
        L.need = '융자 월 상환계수(' + (kUnit * 100).toFixed(2) + '%/월)가 목표 월수익률(' + (t * 100).toFixed(1) + '%)보다 커서 대출 확대는 오히려 ROE를 낮춥니다';
        L.desc = '연 ' + rate + '% · ' + s.funding.policyLoanMonths + '개월 상환 가정. 금리를 낮추거나 다른 레버를 사용하세요.';
      } else {
        var Ladd = gap / (t - kUnit);
        var room = Math.max(0, m.totalInvest - m.govSubsidy - m.partnerEquity - m.policyLoan - m.auctionLoan);
        if (Ladd <= room + 0.01) {
          var probe3 = deepClone(s); probe3.funding.policyLoan = m.policyLoan + Ladd;
          var pm3 = calc(probe3);
          L.cls = 'feasible'; L.badge = '가능';
          L.need = '추가 저리 융자 <b>' + fmtMan(Ladd) + '</b> (연 ' + rate + '% · ' + s.funding.policyLoanMonths + '개월 가정)';
          L.desc = '총투자비는 그대로 두고 차입금이 자기자본(' + fmtMan(m.myEquity) + ' → ' + fmtMan(pm3.myEquity) + ')을 대체하는 구조입니다. 월 원리금 부담 약 ' + fmtMan(pm3.debtService - m.debtService) + ' 증가 · 조달 여력 ' + fmtMan(room) + '. DSCR·상환 능력 심사와 개인보증 부담을 별도 확인하세요.';
          L.after = [{ label: '레버리지 후 ROE', value: (pm3.roe == null ? '—' : fmtPct(pm3.roe, 1)), below: pm3.roe == null || pm3.roe < m.targetPct }];
        } else {
          L.cls = 'limited'; L.badge = '조달 여력 초과';
          L.need = '필요 추가 융자 ' + fmtMan(Ladd) + ' — 조달 여력(' + fmtMan(room) + ') 초과, ' + fmtMan(Ladd - room) + ' 부족';
          L.desc = '금리·상환기간을 조정하거나 보조금·공동투자와 조합해야 합니다.';
        }
      }
      /* 공동투자 참고 */
      var partnerNote;
      if (s.funding.partnerSharePct > 0 || s.structureId === 'fund') {
        partnerNote = '공동투자·조합 출자 구조가 켜져 있습니다. 지분 확대 시 내 자기자본은 줄지만 배분 후 내 몫 ROE는 ⑤ 워터폴에서 확인하세요.';
      } else {
        var pProbe = deepClone(s); pProbe.funding.partnerSharePct = 20; pProbe.structureId = 'partner';
        var pM = calc(pProbe);
        partnerNote = '참고: 공동투자 지분 20%를 넣으면(⑤ 파트너 구조) 내 자기자본 ' + fmtMan(pM.myEquity) + ' · 배분 후 내 ROE ' + (pM.roe == null ? '—' : fmtPct(pM.roe, 1)) + ' — 우선수익·배분 조건에 따라 달라집니다.';
      }
      L.desc = (L.desc ? L.desc + ' ' : '') + partnerNote;
      levers.push(L);
    })();

    return levers;
  }

  function renderTarget20() {
    var m = calc(state);
    var basisLabel = m.basis === 'equity' ? '자기자본 대비 (ROE)' : '총투자비 대비 (ROI)';
    var valTxt = fmtPct(m.basisValue, 1);
    var pct = m.targetPct > 0 ? clamp(m.basisValue / m.targetPct * 100, 0, 100) : 0;
    var st = findStruct(state.structureId);
    document.querySelectorAll('#basisSeg .seg-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.basis === m.basis);
    });
    var ts = '<div class="ts-box">' +
      '<div class="ts-item"><span>현재 월 ' + (m.basis === 'equity' ? 'ROE' : 'ROI') + '</span><b>' + valTxt + '</b><small>' + basisLabel + ' · ' + st.no + ' ' + st.short + '</small></div>' +
      '<div class="ts-item"><span>목표</span><b>' + fmtPct(m.targetPct, 1) + '</b><small>월 기준</small></div>' +
      '<div class="ts-item"><span>기준 금액</span><b>' + fmtMan(m.basisBase) + '</b><small>' + (m.basis === 'equity' ? '내 자기자본' : '총투자비') + '</small></div>' +
      '<div class="ts-item"><span>현재 월 이익(기준)</span><b>' + fmtMan(m.basisProfit) + '</b><small>' + (m.basis === 'equity' ? '대출 원리금·배분 후' : '월 영업이익') + '</small></div>' +
      '<div class="ts-gap' + (m.met ? ' ok' : '') + '"><span>' + (m.met ? '✓ 목표 달성' : '목표까지 부족(갭)') + '</span>' +
        '<b>' + (m.met ? '갭 0만원' : fmtMan(m.gapMonthly) + ' / 월') + '</b>' +
        '<small>' + (m.met ? '현재 가정 기준 달성 — 감가상각·세금 미반영' : '수익률 ' + Math.max(0, m.gapPct).toFixed(1) + '%p 부족 · 필요한 월 이익 ' + fmtMan(m.targetProfitNeeded)) + '</small></div>' +
      '</div>' +
      '<div class="progress-track"><span class="progress-fill' + (m.met ? ' ok' : '') + '" style="width:' + pct.toFixed(1) + '%"></span></div>' +
      '<div class="progress-caption"><span>0%</span><span>현재 ' + valTxt + ' / 목표 ' + fmtPct(m.targetPct, 1) + '</span><span>목표선</span></div>';
    $('targetSummary').innerHTML = ts;

    var levers = computeLevers(state, m);
    var badgeCls = { feasible: 'em', limited: 'amber', impossible: 'coral', met: 'indigo' };
    $('levers').innerHTML = levers.map(function (L) {
      var h = '<div class="lever ' + L.cls + '" data-lever="' + L.key + '">' +
        '<div class="lever-h"><span class="lever-num">' + L.num + '</span><h4>' + L.title + '</h4><span class="badge ' + (badgeCls[L.cls] || 'indigo') + '">' + L.badge + '</span></div>' +
        '<div class="lever-need">' + L.need + '</div>' +
        (L.desc ? '<div class="lever-desc">' + L.desc + '</div>' : '') +
        ((L.after && L.after.length) ? '<div class="lever-result">' + L.after.map(function (a) { return '<span class="lever-after' + (a.below ? ' below' : '') + '">' + a.label + ' <b>' + a.value + '</b></span>'; }).join('') + '</div>' : '');
      if (L.actions && L.actions.length) {
        h += '<div class="lever-actions">' + L.actions.map(function (a) { return '<button type="button" class="btn ' + (a.cls || 'primary') + ' sm" data-action="' + a.action + '">' + a.label + '</button>'; }).join('') + '</div>';
      }
      h += '</div>';
      return h;
    }).join('');

    /* 추천 조합 */
    var comboHtml = '';
    if (!m.met) {
      var s2 = deepClone(state);
      var steps = [];
      if (s2.funding.govSubsidyRate < 70 && m.facility > 0) { s2.funding.govSubsidyRate = 70; steps.push('보조금 70% 적용'); }
      var m2 = calc(s2);
      if (!m2.met) {
        var ret2 = sixthRetention(s2, m2);
        if (ret2 > 0.005) {
          var add2 = Math.ceil((m2.gapMonthly / ret2) / 10) * 10;
          if (add2 > 0) {
            s2.ops.revenue = n(s2.ops.revenue) + add2;
            s2.ops.sixthRevenue = n(s2.ops.sixthRevenue) + add2;
            steps.push('6차 매출 +' + fmtMan(add2) + ' 상향');
            m2 = calc(s2);
          }
        }
      }
      if (!m2.met && s2.property.dealType === 'lease' && n(s2.property.monthlyRent) > 0) {
        var cut2 = Math.min(n(s2.property.monthlyRent), Math.ceil(m2.gapMonthly));
        if (cut2 > 0) {
          s2.property.monthlyRent = n(s2.property.monthlyRent) - cut2;
          steps.push('월세 ' + fmtMan(cut2) + ' 인하');
          m2 = calc(s2);
        }
      }
      if (!m2.met) {
        var eqNeed2 = m2.operatorCash > 0 ? m2.operatorCash / (m2.targetPct / 100) : Infinity;
        var dC2 = (m2.myEquity - eqNeed2) / Math.max(0.0001, 1 - m2.govSubsidyRate / 100);
        if (dC2 > 0 && dC2 <= m2.facility) {
          s2.capex.facilityCost = Math.max(0, m2.facility - Math.ceil(dC2));
          steps.push('시설비 ' + fmtMan(Math.ceil(dC2)) + ' 절감');
          m2 = calc(s2);
        }
      }
      if (steps.length) {
        comboHtml = '<div class="note-inline" style="margin-top:12px;background:' + (m2.met ? '#ecfdf5' : '#fff7ed') + ';border-color:' + (m2.met ? '#a7f3d0' : '#fed7aa') + '">' + ic(m2.met ? 'check' : 'warn') +
          '<div><b>' + (m2.met ? '추천 조합 — 목표 달성 가능' : '추천 조합으로도 아직 부족') + ':</b> ' + steps.join(' + ') + ' → ' +
          (m2.basis === 'equity' ? 'ROE ' : 'ROI ') + '<b>' + (m2.basisValue == null ? '—' : fmtPct(m2.basisValue, 1)) + '</b> (목표 ' + fmtPct(m2.targetPct, 1) + ')' +
          (m2.met ? ' · 단, 각 수치는 별도 협상·시장 검증이 필요합니다.' : ' · 남은 갭 ' + fmtMan(m2.gapMonthly) + ' — ⑤ 8가지 구조 또는 ⑦ 조건 협상도 함께 검토하세요.') + '</div></div>';
      }
    }
    $('targetCombo').innerHTML = comboHtml;
    $('targetStructures').innerHTML = structChipsHtml(state.structureId);
  }

  /* ============================================================
   * 10. 자금조달 8구조 · 워터폴
   * ============================================================ */
  function renderFunding() {
    var m = calc(state);
    /* 8구조 카드 */
    var cards = D.STRUCTURES.map(function (st) {
      var prev = calcPreview(st.apply);
      var pm = prev.m;
      var active = state.structureId === st.id;
      var roeTxt = pm.roe == null ? '—' : fmtPct(pm.roe, 1);
      var h = '<div class="struct-card' + (active ? ' active' : '') + '" data-struct="' + st.id + '">' +
        '<div class="struct-top"><span class="s-ic ' + st.tone + '">' + ic(st.icon) + '</span><div><h4>' + st.no + ' ' + esc(st.name) + '</h4><span class="s-tag">' + esc(st.tag) + '</span></div></div>' +
        '<div class="struct-body">' +
          '<div class="sb-row when"><b>언제</b><span>' + esc(st.when) + '</span></div>' +
          '<div class="sb-row pro"><b>장점</b><div><ul>' + st.pros.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>' +
          '<div class="sb-row risk"><b>리스크</b><div><ul>' + st.risks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>' +
          '<div class="sb-row legal"><b>법령</b><span>' + esc(st.legal) + '</span></div>' +
        '</div>' +
        '<div class="struct-foot">' +
          '<div class="struct-est">적용 시(참고 예시): 자기자본 <b>' + fmtMan(pm.myEquity) + '</b> · 월 순현금 <b>' + fmtMan(pm.operatorCash) + '</b> · ROE <b>' + roeTxt + '</b>' +
            (state.target.pct > 0 ? ' · ' + state.target.pct + '% ' + (pm.met ? '<span class="pos">달성</span>' : '<span class="neg">미달</span>') : '') + '</div>' +
          '<button type="button" class="struct-apply" data-action="apply-structure" data-id="' + st.id + '">' + (active ? '✓ 적용 중 — 다시 적용' : '이 구조로 계산기에 바로 적용') + '</button>' +
        '</div></div>';
      return h;
    }).join('');
    $('fundingStructures').innerHTML = cards;

    /* 8구조 한눈에 비교 */
    var tbl = '<table class="tbl" style="min-width:900px"><thead><tr><th>자금·딜 구조</th><th>내 자기자본</th><th>공동투자·출자</th><th>월 영업이익</th><th>월 자기자본 순현금</th><th>월 ROE</th><th>월 ROI</th><th>자기자본 회수</th><th>20% 목표</th><th>적용</th></tr></thead><tbody>';
    D.STRUCTURES.forEach(function (st) {
      var pm = calcPreview(st.apply).m;
      var active = state.structureId === st.id;
      var roeTxt = pm.roe == null ? '—' : fmtPct(pm.roe, 1);
      tbl += '<tr class="' + (active ? 'hl' : '') + '">' +
        '<td><span class="tname">' + st.no + ' ' + esc(st.short) + '</span><span class="tsub">' + esc(st.tag) + '</span></td>' +
        '<td>' + fmtNum(pm.myEquity) + '</td>' +
        '<td>' + fmtNum(pm.partnerEquity) + '</td>' +
        '<td>' + fmtSigned(pm.op) + '</td>' +
        '<td>' + fmtSigned(pm.operatorCash) + '</td>' +
        '<td><b>' + roeTxt + '</b></td>' +
        '<td>' + fmtPct(pm.roi, 1) + '</td>' +
        '<td>' + fmtMonths(pm.paybackEquity) + '</td>' +
        '<td>' + (pm.met ? '<span class="badge em">달성</span>' : '<span class="badge coral">미달</span>') + '</td>' +
        '<td><button type="button" class="btn ' + (active ? 'indigo' : 'outline') + ' sm" data-action="apply-structure" data-id="' + st.id + '">' + (active ? '적용 중' : '적용') + '</button></td></tr>';
    });
    tbl += '</tbody></table><p class="small muted" style="margin-top:8px">각 구조의 참고 예시 조건(매출·시설비·임대조건 포함)으로 계산한 결과입니다. 금액 단위: 만원. 적용 후 자유롭게 수정하세요.</p>';
    $('structureCompare').innerHTML = tbl;

    /* 조달 스택 + KPI */
    $('fundingStack').innerHTML = stackHtml(m) +
      '<div class="sum-list" style="margin-top:10px">' +
        sumRow('총투자비', fmtMan(m.totalInvest) + ' = 시설 ' + fmtMan(m.facility) + ' + 운전 ' + fmtMan(m.working) + ' + 매물 ' + fmtMan(m.dealCost), 'total') +
        sumRow('조달 합계 (보조금+융자+대출+공동투자+자기자본)', fmtMan(m.fundingTotal) + (Math.abs(m.fundingTotal - m.totalInvest) < 1 ? ' ✓ 일치' : ' ⚠ 불일치'), '') +
        sumRow('정부 보조금 (시설비 기준 ' + m.govSubsidyRate.toFixed(0) + '%)', fmtMan(m.govSubsidy) + ' · 총투자비의 ' + m.govSharePct.toFixed(1) + '%', 'hl') +
      '</div>';

    $('fundingKpis').innerHTML = '<div class="gauge-metrics" style="margin-top:10px">' +
      gm('내 자기자본 비율', m.equitySharePct.toFixed(1) + '%', '') +
      gm('DSCR (영업이익÷원리금)', m.dscr == null ? '부채 없음' : m.dscr.toFixed(2) + '배', m.dscr != null && m.dscr < 1 ? 'bad' : (m.dscr != null && m.dscr < 1.2 ? 'bad' : 'ok')) +
      gm('월 영업이익', fmtMan(m.op), m.op >= 0 ? 'ok' : 'bad') +
      gm('월 자기자본 순현금', fmtMan(m.operatorCash), m.operatorCash >= 0 ? 'ok' : 'bad') +
      '</div>';

    /* 월 배분 워터폴 표 */
    var rows = [];
    rows.push(sumRow('월 매출 (주력 ' + fmtNum(m.revBase) + ' + 6차 ' + fmtNum(m.revSixth) + (m.structureRevenue > 0.5 ? ' + 구조수입 ' + fmtNum(m.structureRevenue) : '') + ')', fmtNum(m.totalRevenue) + '만원', 'total'));
    rows.push(sumRow('− 원가·변동비 (주력 ' + fmtNum(m.cogsBase) + ' + 6차 ' + fmtNum(m.cogsSixth) + (m.structureRevenue > 0.5 ? ' + 구조 ' + fmtNum(m.totalCogs - m.cogsBase - m.cogsSixth) : '') + ')', '−' + fmtNum(m.totalCogs), ''));
    rows.push(sumRow('− 전기료', '−' + fmtNum(m.elec), ''));
    rows.push(sumRow('− 인건비·운영 인력', '−' + fmtNum(m.labor), ''));
    rows.push(sumRow('− 유지관리·공조', '−' + fmtNum(m.maint), ''));
    rows.push(sumRow('− 마케팅·기타', '−' + fmtNum(m.mkt + m.other), ''));
    rows.push(sumRow('− ' + (state.property.dealType === 'auction' ? '보유세 (재산세 등)' : '임대료 (' + m.rentFreeMonths + '개월 렌트프리 반영 월평균)'), '−' + fmtNum(m.fixedOccupancy), ''));
    if (m.landlordShare > 0.5) rows.push(sumRow('− 임대인·건물주 배분 (' + (state.structureId === 'masterlease' ? '매출 ' + state.structure.landlordRevSharePct + '%' : '이익 ' + state.structure.landlordProfitSharePct + '%') + ')', '−' + fmtNum(m.landlordShare), ''));
    rows.push(sumRow('= 월 영업이익 (금융비용 전)', fmtNum(m.op) + '만원', 'total hl'));
    if (m.debtService > 0.5) rows.push(sumRow('− 정책융자 월 원리금 (거치 ' + m.policyDebt.grace + '개월 후)', '−' + fmtNum(m.policyDebt.payment) + ' (초기 이자 ' + fmtNum(m.policyDebt.interestInit) + ')', ''));
    if (m.auctionDebt.payment > 0.5) rows.push(sumRow('− 매입 대출 월 원리금', '−' + fmtNum(m.auctionDebt.payment) + ' (초기 이자 ' + fmtNum(m.auctionDebt.interestInit) + ')', ''));
    rows.push(sumRow('= 배분가능 현금 (대출 원리금 후)', fmtNum(m.distributable) + '만원', ''));
    if (m.hasPartner) {
      rows.push(sumRow('− 운영자 관리보수 (월 매출 ' + state.funding.mgmtFeePct + '% → 운영자 귀속)', fmtNum(m.fee), ''));
      rows.push(sumRow('− 공동투자자 우선수익 (연 ' + state.funding.preferredReturnPct + '% ÷ 12, 배분가능 범위 내)', fmtNum(m.prefPaid), m.prefShortfall > 0.5 ? 'warn' : ''));
      rows.push(sumRow('− 공동투자자 잔여이익 배분 (' + state.funding.profitSplitPct + '%)', fmtNum(m.splitPartner), ''));
      rows.push(sumRow('= 공동투자자 월 배당 합계', fmtNum(m.partnerDistribution) + '만원', 'total'));
      rows.push(sumRow('공동투자자 단순 원금 회수 (배당 불변 가정)', fmtMonths(m.partnerPayback) + ' · 월 수익률 ' + fmtPct(m.partnerMonthlyYield, 2), 'warn'));
    }
    rows.push(sumRow('= 내(운영자) 월 자기자본 순현금', fmtNum(m.operatorCash) + '만원' + (m.hasPartner ? ' (관리보수 포함)' : ''), 'total hl'));
    rows.push(sumRow('내 월 ROE (자기자본 대비)', m.roe == null ? '—' : fmtPct(m.roe, 2), ''));
    $('waterfallTable').innerHTML = '<div class="sum-list">' + rows.join('') + '</div>';

    var ins = [];
    if (m.prefShortfall > 0.5) ins.push(sumRow('⚠ 우선수익 부족', '현재 현금흐름으로 월 ' + fmtMan(m.prefShortfall) + ' 부족 — 확정 지급이 아니라 배분가능 범위 내 지급입니다.', 'warn'));
    if (m.operatorCash < 0) ins.push(sumRow('⚠ 자기자본 순현금 적자', '월 ' + fmtMan(m.operatorCash) + ' — 대출 상환·배분 구조를 조정하세요.', 'warn'));
    if (m.dscr != null && m.dscr < 1) ins.push(sumRow('⚠ DSCR 1.0 미만', '월 영업이익이 대출 원리금보다 작아 원금 상환에 자기자본을 까먹는 구조입니다.', 'warn'));
    if (m.hasPartner) ins.push(sumRow('공동투자 요약', '지분 ' + (m.structureId === 'fund' ? '조합원 출자 ' + fmtMan(m.partnerEquity) : fmtPct(state.funding.partnerSharePct, 0) + ' · ' + fmtMan(m.partnerEquity)) + ' · 월 배당 ' + fmtMan(m.partnerDistribution) + ' · 단순 회수 ' + fmtMonths(m.partnerPayback), ''));
    if (!ins.length) ins.push(sumRow('현금흐름 상태', '월 순현금 흑자 · DSCR ' + (m.dscr == null ? '부채 없음' : m.dscr.toFixed(2) + '배') + ' — 다만 감가상각·세금은 별도입니다.', 'hl'));
    $('fundingInsights').innerHTML = '<div class="sum-list" style="margin-top:10px">' + ins.join('') + '</div>';

    /* 준법 가드레일 */
    var g = [];
    if (state.funding.raiseMode === 'public') {
      g.push('<div class="ts-gap"><span>⚠ 불특정 다수 공개 모집 — 즉시 법률 검토 필요</span><b>자본시장법상 증권신고·투자자문·집합투자 규제 및 유사수신행위 규제 대상이 될 수 있습니다.</b><small>공개 모집을 중단하고 변호사·회계사·금융감독원 사전 확인을 받으세요.</small></div>');
    } else if (state.funding.raiseMode === 'under50') {
      g.push('<div class="lever limited" style="margin-bottom:10px"><div class="lever-h"><span class="lever-num">!</span><h4>비공개 50인 미만 모집 — 경계선 주의</h4><span class="badge amber">주의</span></div><div class="lever-desc">50인 이상 또는 불특정 다수에게 증권·출자증권을 모집하면 자본시장법상 증권신고서 제출 대상이 될 수 있습니다. 모집 인원·방법·대상(친족·전문투자자 등)에 따라 달라지므로 사전에 법률 검토를 받으세요.</div></div>');
    } else {
      g.push('<div class="lever feasible" style="margin-bottom:10px"><div class="lever-h"><span class="lever-num">✓</span><h4>소수 지인 사모 — 기본 가드레일 유지</h4><span class="badge em">통과</span></div><div class="lever-desc">현재 모집 방식은 소수(1~2인) 사모입니다. 그래도 원금·확정수익 보장 금지, 투자설명서·리스크 고지, 50인 이상 또는 불특정 다수 모집 금지는 항상 지켜야 합니다.</div></div>');
    }
    if (m.hasPartner) {
      g.push(sumRow('공동투자 조건', (m.structureId === 'fund' ? '조합원 출자 ' : '공동투자 지분 ') + fmtMan(m.partnerEquity) + ' · 우선수익 연 ' + state.funding.preferredReturnPct + '% (월 ' + fmtMan(m.pref) + ', 지급 ' + fmtMan(m.prefPaid) + ') · 잔여이익 배분 ' + state.funding.profitSplitPct + '%', ''));
      g.push(sumRow('우선수익 약정 점검', state.funding.preferredReturnPct > 12 ? '⚠ 연 ' + state.funding.preferredReturnPct + '%는 높은 우선수익률 — 배분가능 현금 범위 내 조건부 지급임을 반드시 명시하세요.' : '우선수익은 확정 이자가 아니라 배분가능 현금 범위 내 조건부 지급입니다 — 계약서·설명서에 명시.', state.funding.preferredReturnPct > 12 ? 'warn' : ''));
    }
    g.push('<ul class="tick-list" style="margin-top:10px">' +
      '<li><b>원금·확정수익 보장 금지</b> — 유사수신행위의 규제에 관한 법률상 원금 또는 이익의 보장을 약속하는 행위는 금지됩니다(형사처벌 대상).</li>' +
      '<li><b>자본시장법</b> — 50인 이상 투자자 모집 또는 불특정 다수 공모 시 증권신고서 제출, 투자자문·일임업·집합투자기구 규제를 검토해야 합니다.</li>' +
      '<li><b>토큰증권(STO)·공모형</b> — 자본시장법·회계 검토가 필수입니다(ZDNet 2026-11-01 사례 참고).</li>' +
      '<li><b>협동조합기본법</b> — 조합원 출자·배당 한도·의결권·탈퇴 환급 규칙을 정관에 명확히 해야 합니다.</li>' +
      '<li><b>세무</b> — 지분 배당(배당소득)·이자(이자소득)·관리보수(사업소득)를 구분하고 원천징수·계약서를 정리하세요.</li>' +
      '<li><b>손실 가능성 고지</b> — 투자설명서에 손실 가능성·유동성 제약·중도 해지 조건을 기재하고 서명본을 보관하세요.</li>' +
      '</ul>');
    $('legalGuard').innerHTML = g.join('');
  }

  /* ============================================================
   * 11. 정부 지원 · 체크리스트
   * ============================================================ */
  function renderPolicy() {
    $('policyCards').innerHTML = D.POLICY_CARDS.map(function (c) {
      return '<div class="pol-card ' + c.tone + '">' +
        '<div class="pol-head"><span class="pol-flag">' + c.flag + '</span><h4>' + esc(c.title) + '</h4></div>' +
        '<span class="pol-date">' + esc(c.date) + '</span>' +
        '<div class="pol-body">' + esc(c.body) + '</div>' +
        '<div class="pol-point"><b>적용 포인트</b> — ' + esc(c.point) + '</div>' +
        '<div class="pb-links">' + c.links.map(function (l) { return '<a class="ext-link" href="' + l.url + '" target="_blank" rel="noopener noreferrer"><span>' + esc(l.label) + ' ↗</span></a>'; }).join('') + '</div>' +
        '</div>';
    }).join('');

    var cats = ['지원사업', '인허가·안전', '세제', '임대차·계약'];
    var done = 0;
    var html = '';
    cats.forEach(function (cat) {
      html += '<div class="chk-group">' + ic('check') + cat + '</div>';
      D.POLICY_CHECKLIST.filter(function (x) { return x.cat === cat; }).forEach(function (it) {
        var on = !!state.checklists[it.id];
        if (on) done++;
        html += '<label class="chk' + (on ? ' done' : '') + '"><input type="checkbox" data-check-id="' + it.id + '"' + (on ? ' checked' : '') + '><span>' + esc(it.text) + '</span></label>';
      });
    });
    $('policyChecklist').innerHTML = html;
    $('policyProgress').textContent = done + ' / ' + D.POLICY_CHECKLIST.length;
    $('policyProgressBar').style.width = (done / D.POLICY_CHECKLIST.length * 100).toFixed(1) + '%';
  }

  /* ============================================================
   * 12. 공실 방치 손실 · 조건 협상
   * ============================================================ */
  function vacancyInputs() {
    var v = state.vacancy;
    var holding = Math.max(0, n(v.holdingMonthly));
    var interest = Math.max(0, n(v.loanInterestMonthly));
    var lost = Math.max(0, n(v.lostRentMonthly));
    var months = clamp(v.vacantMonths, 0, 60);
    var monthlyLoss = holding + interest + lost;
    return { holding: holding, interest: interest, lost: lost, months: months, monthlyLoss: monthlyLoss, disc: Math.max(0, n(v.discountRate)) };
  }
  function npvForOptions(opts, vac) {
    /* opts: {rentFree, cutPct, ti} */
    var rent = Math.max(0, n(state.property.monthlyRent)) || vac.lost;
    var deposit = Math.max(0, n(state.property.deposit));
    var mgmt = Math.max(0, n(state.property.mgmtFee));
    var disc = vac.disc;
    var i = Math.pow(1 + disc / 100, 1 / 12) - 1;
    var months = 36;
    var fr = clamp(opts.rentFree, 0, months);
    var cut = clamp(opts.cutPct, 0, 100) / 100;
    var ti = Math.max(0, n(opts.ti));
    var sumDisc = 0; for (var k = 1; k <= months; k++) sumDisc += 1 / Math.pow(1 + i, k);
    var landlordProposal = -ti;
    var tenantProposal = -ti;
    for (var mth = fr + 1; mth <= months; mth++) {
      var df = 1 / Math.pow(1 + i, mth);
      landlordProposal += rent * (1 - cut) * df;
      tenantProposal += rent * (1 - cut) * df;
    }
    tenantProposal += mgmt * sumDisc; /* 관리비 */
    tenantProposal += deposit * (disc / 100 / 12) * sumDisc; /* 보증금 기회비용 */
    /* 공실 유지 후 기존 조건 임대 (임대인) */
    function landlordVacancyPV(vm) {
      vm = Math.max(0, Math.min(months, vm));
      var pv = 0;
      for (var x = 1; x <= months; x++) {
        var d = 1 / Math.pow(1 + i, x);
        if (x <= vm) pv -= (vac.holding + vac.interest) * d;
        else pv += rent * d;
      }
      return pv;
    }
    var landlordVacancy = landlordVacancyPV(vac.months);
    var tenantCurrent = 0;
    for (var x2 = 1; x2 <= months; x2++) tenantCurrent += rent / Math.pow(1 + i, x2);
    tenantCurrent += mgmt * sumDisc + deposit * (disc / 100 / 12) * sumDisc;
    /* 공실 손익분기 개월수: landlordVacancyPV(V) >= landlordProposal 되는 최소 V */
    var breakeven = null;
    for (var V = 0; V <= months; V++) {
      if (landlordVacancyPV(V) >= landlordProposal - 0.001) { breakeven = V; break; }
    }
    return {
      landlordProposal: landlordProposal, landlordVacancy: landlordVacancy,
      tenantProposal: tenantProposal, tenantCurrent: tenantCurrent,
      breakeven: breakeven, rent: rent, months: months
    };
  }
  function renderVacancy() {
    var vac = vacancyInputs();
    $('vacMonthsOut').textContent = vac.months;
    var cells = [1, 3, 6, 12, 24, 36];
    var cl = '<div class="cum-loss">' + cells.map(function (mo) {
      var hot = (vac.months > 0 && Math.abs(vac.months - mo) < 3) || mo === 36;
      return '<div class="cl-cell' + (hot ? ' hot' : '') + '">' + mo + '개월 방치<b>' + fmtMan(vac.monthlyLoss * mo) + '</b>월 ' + fmtNum(vac.monthlyLoss) + ' × ' + mo + '</div>';
    }).join('') + '</div>';
    $('vacancyLoss').innerHTML = '<div class="sum-list">' +
      sumRow('월 손실 합계 (임대료 손실 + 보유비용 + 금융비용)', fmtNum(vac.monthlyLoss) + '만원 = ' + fmtNum(vac.lost) + ' + ' + fmtNum(vac.holding) + ' + ' + fmtNum(vac.interest), 'total') +
      sumRow('현재 ' + vac.months + '개월 방치 시 누적 손실', fmtMan(vac.monthlyLoss * vac.months), 'warn') +
      sumRow('36개월(3년) 방치 시 누적 손실', fmtMan(vac.monthlyLoss * 36), 'warn') +
      '</div>' + cl;
    $('vacancyChart').innerHTML = vacancyChartSVG(vac.monthlyLoss, vac.months);

    /* NPV 서술 */
    var trial = npvForOptions({ rentFree: state.vacancy.trialRentFree, cutPct: state.vacancy.trialRentCutPct, ti: state.vacancy.trialTI }, vac);
    var diffL = trial.landlordProposal - trial.landlordVacancy;
    var verdictCls = diffL >= 0 ? 'ok' : 'warn';
    var npvHtml = '<div class="sum-list">' +
      sumRow('제안 조건: 렌트프리 ' + state.vacancy.trialRentFree + '개월 · 월세 ' + state.vacancy.trialRentCutPct + '% 인하 · TI ' + fmtMan(state.vacancy.trialTI), '') +
      sumRow('임대인 3년 NPV — 제안 조건 수용', fmtMan(trial.landlordProposal), diffL >= 0 ? 'hl' : 'warn') +
      sumRow('임대인 3년 NPV — ' + vac.months + '개월 공실 유지 후 기존 조건 임대', fmtMan(trial.landlordVacancy), '') +
      sumRow('임대인 차이 (제안 − 공실 유지)', (diffL >= 0 ? '+' : '') + fmtMan(diffL) + (diffL >= 0 ? ' → 지금 조건 수용이 유리' : ' → 공실 유지가 유리'), diffL >= 0 ? 'hl' : 'warn') +
      sumRow('임차인 3년 PV 비용 — 제안 조건', fmtMan(trial.tenantProposal), '') +
      sumRow('임차인 3년 PV 비용 — 기존 조건(시장가)', fmtMan(trial.tenantCurrent), '') +
      sumRow('임차인 절감 효과', fmtMan(trial.tenantCurrent - trial.tenantProposal) + (trial.tenantCurrent - trial.tenantProposal > 0 ? ' 절감' : ' 증가'), (trial.tenantCurrent - trial.tenantProposal) > 0 ? 'hl' : '') +
      '</div>' +
      '<div class="note-inline" style="margin-top:10px;background:' + (diffL >= 0 ? '#ecfdf5' : '#fff7ed') + ';border-color:' + (diffL >= 0 ? '#a7f3d0' : '#fed7aa') + '">' + ic(diffL >= 0 ? 'check' : 'warn') +
      '<div><b>판정:</b> 3년 NPV 기준으로 제안 조건을 받으면 임대인은 공실 유지보다 <b>' + (diffL >= 0 ? '+' : '') + fmtMan(diffL) + '</b> ' + (diffL >= 0 ? '유리' : '불리') + '합니다. ' +
      '할인율 연 ' + vac.disc + '% 가정, 월세 ' + fmtMan(trial.rent) + ' 기준. 실제 세금·공실 재발 리스크는 별도입니다.</div></div>';
    $('vacancyNpv').innerHTML = npvHtml;

    /* 조합 표 */
    var combos = [
      { name: '기본 (렌트프리 0 · 인하 0 · TI 0)', fr: 0, cut: 0, ti: 0 },
      { name: '렌트프리 1개월', fr: 1, cut: 0, ti: 0 },
      { name: '렌트프리 2개월', fr: 2, cut: 0, ti: 0 },
      { name: '렌트프리 4개월', fr: 4, cut: 0, ti: 0 },
      { name: '렌트프리 6개월', fr: 6, cut: 0, ti: 0 },
      { name: '월세 5% 인하', fr: 0, cut: 5, ti: 0 },
      { name: '월세 10% 인하', fr: 0, cut: 10, ti: 0 },
      { name: '렌트프리 2개월 + 월세 5% 인하', fr: 2, cut: 5, ti: 0 },
      { name: 'TI 1,000만원 + 렌트프리 2개월', fr: 2, cut: 0, ti: 1000 },
      { name: '★ 현재 시험 조건', fr: state.vacancy.trialRentFree, cut: state.vacancy.trialRentCutPct, ti: state.vacancy.trialTI, custom: true }
    ];
    var baseR = npvForOptions(combos[0], vac);
    var cTbl = '<table class="tbl" style="min-width:860px"><thead><tr><th>조건 조합</th><th>임대인 3년 NPV</th><th>기본 대비</th><th>임차인 3년 PV 비용</th><th>임차인 절감</th><th>공실 손익분기</th><th>임대인 유불리</th></tr></thead><tbody>';
    combos.forEach(function (c) {
      var r = npvForOptions(c, vac);
      var d = r.landlordProposal - baseR.landlordProposal;
      var te = r.tenantCurrent - r.tenantProposal;
      cTbl += '<tr' + (c.custom ? ' class="hl"' : '') + '>' +
        '<td><span class="tname">' + esc(c.name) + '</span><span class="tsub">렌트프리 ' + c.fr + '개월 · 인하 ' + c.cut + '% · TI ' + fmtNum(c.ti) + '만원</span></td>' +
        '<td>' + fmtMan(r.landlordProposal) + '</td>' +
        '<td class="' + (d >= 0 ? 'pos' : 'neg') + '">' + (d >= 0 ? '+' : '') + fmtNum(d) + '</td>' +
        '<td>' + fmtMan(r.tenantProposal) + '</td>' +
        '<td>' + fmtNum(te) + '</td>' +
        '<td>' + (r.breakeven == null ? '36개월+' : '약 ' + r.breakeven + '개월') + '</td>' +
        '<td>' + (r.landlordProposal >= r.landlordVacancy ? '<span class="badge em">수용 유리</span>' : '<span class="badge coral">공실 유지 유리</span>') + '</td></tr>';
    });
    cTbl += '</tbody></table>';
    $('vacancyCombos').innerHTML = cTbl;

    var oneMonthVac = vac.monthlyLoss;
    var freeEquiv = vac.lost > 0 ? oneMonthVac / vac.lost : 0;
    $('vacancyInsight').innerHTML = '<div class="note-inline" style="margin-top:12px">' + ic('info') +
      '<div><b>핵심 인사이트:</b> 공실 1개월의 손실은 <b>' + fmtMan(oneMonthVac) + '</b>(임대료 손실 ' + fmtNum(vac.lost) + ' + 보유비용 ' + fmtNum(vac.holding) + ' + 금융비용 ' + fmtNum(vac.interest) + ')이고, 렌트프리 1개월의 임대인 비용은 월세 <b>' + fmtMan(vac.lost) + '</b>뿐입니다. ' +
      '따라서 <b>공실 1개월 ≈ 렌트프리 ' + freeEquiv.toFixed(1) + '개월</b>과 같은 손실입니다. 공실을 비워 두느니 렌트프리·TI로 빨리 채우는 편이 임대인에게 유리할 수 있습니다(단, 장기 수익성·임대 조건은 ①·④·⑤에서 함께 검증).</div></div>';
  }

  /* ============================================================
   * 13. 투자제안서 · 공모 제안서 (2모드 + 100점 자가점검)
   * ============================================================ */
  var IR_BANNED = [
    { re: /원금\s*보장/g, label: '원금 보장' },
    { re: /수익\s*보장/g, label: '수익 보장' },
    { re: /확정\s*수익/g, label: '확정 수익' },
    { re: /확정수익/g, label: '확정수익' },
    { re: /무조건/g, label: '무조건' },
    { re: /100%\s*수익/g, label: '100% 수익' },
    { re: /손실\s*없/g, label: '손실 없음' },
    { re: /고수익\s*보장/g, label: '고수익 보장' }
  ];
  function makeSanitizer() {
    var count = 0, labels = [];
    function clean(txt) {
      var out = String(txt == null ? '' : txt);
      IR_BANNED.forEach(function (b) {
        out = out.replace(b.re, function () { count++; if (labels.indexOf(b.label) < 0) labels.push(b.label); return '[표현 삭제]'; });
      });
      return out;
    }
    return { clean: clean, result: function () { return { count: count, labels: labels }; } };
  }
  function autoCheck(key, m) {
    if (!key) return false;
    if (key === 'sixthShare30') return m.sixthSharePct >= 30;
    if (key === 'selfShare30') return m.selfSharePct >= 30 - 0.001;
    if (key === 'payback') return isFinite(m.paybackEquity) || isFinite(m.paybackTotal);
    return false;
  }
  function buildScore(m) {
    var total = 0; var cats = []; var missing = [];
    D.SCORE_RUBRIC.forEach(function (cat) {
      var got = 0;
      cat.items.forEach(function (it) {
        var auto = autoCheck(it.auto, m);
        var on = auto || !!state.scoreChecks[it.id];
        if (on) got += it.w;
        else missing.push({ id: it.id, w: it.w, text: it.text, cat: cat.cat, auto: !!it.auto });
      });
      cats.push({ cat: cat.cat, weight: cat.weight, got: got });
      total += got;
    });
    missing.sort(function (a, b) { return b.w - a.w; });
    return { total: total, cats: cats, missing: missing, grade: total >= 85 ? '제출 준비 양호' : (total >= 70 ? '보완 필요' : '기초 보강 필요') };
  }

  function irCommon(m, clean, mode) {
    var s = state, p = s.property, f = s.funding, st = findStruct(s.structureId);
    var structure = st;
    var region = clean(s.ir.region) || '지역 미입력';
    var companyType = s.ir.companyType || '예비창업자(개인)';
    var applicant = clean(s.ir.applicant) || '신청 주체 미입력';
    var area = m.area || 0;
    var sqm = (area * 3.3058).toFixed(1);
    var vac = vacancyInputs();
    var annualVacLoss = (vac.monthlyLoss) * 12;
    var modelSel = findById(D.MODELS, state.compare.selectedModel) || D.MODELS[1];
    return { s: s, p: p, f: f, st: structure, region: region, companyType: companyType, applicant: applicant, area: area, sqm: sqm, vac: vac, annualVacLoss: annualVacLoss, modelSel: modelSel };
  }

  function buildIRBlocks(mode, m) {
    var san = makeSanitizer();
    var clean = san.clean;
    var c = irCommon(m, clean, mode);
    var s = state, p = s.property, f = s.funding, st = c.st;
    var blocks = [];
    var head, kvs;

    if (mode === 'investor') {
      head = {
        badge: '💼 공동투자·자본가용 IR 요약서 (참고용)',
        title: clean(s.projectName || '공실 상가 재생 프로젝트'),
        sub: c.region + ' · ' + c.companyType + ' · ' + c.applicant + ' · 자금구조: ' + st.no + ' ' + st.name,
        right: '작성일 ' + todayStr() + '<br>Vacancy Regen Studio v1.0 자동 생성<br>참고용 · 투자 권유 아님'
      };
      kvs = [
        { k: '총투자비', v: fmtMan(m.totalInvest), cls: '' },
        { k: (m.structureId === 'fund' ? '조합원 출자 지분' : '공동투자 지분') + ' (' + (m.structureId === 'fund' ? fmtNum(s.structure.fundMembers) + '명' : f.partnerSharePct + '%') + ')', v: fmtMan(m.partnerEquity), cls: 'indigo' },
        { k: '공동투자자 월 배당', v: fmtMan(m.partnerDistribution), cls: 'em' },
        { k: '원금 단순 회수 (배당 불변 가정)', v: fmtMonths(m.partnerPayback), cls: 'amber' }
      ];
      /* ① 투자 개요 */
      blocks.push({
        n: '①', title: '투자 개요 — 공간 · 사업모델 · 자금구조',
        paras: [
          c.region + ' 소재 ' + c.area + '평(약 ' + c.sqm + '㎡) ' + p.floor + ' 공실 상가에서 「' + clean(s.projectName || '공실 재생 프로젝트') + '」 사업을 ' + st.no + ' ' + st.name + ' 구조로 운영합니다.',
          '사업모델: ' + c.modelSel.name + ' · 면적 ' + c.area + '평 · 층고 ' + p.ceilingCm + 'cm · 주차 ' + p.parking + '대 · ' + (p.dealType === 'auction' ? '경매 낙찰 ' + fmtMan(p.winningBid) + ' 기반 매입' : '일반 임대(보증금 ' + fmtMan(p.deposit) + ' · 월세 ' + fmtMan(p.monthlyRent) + ')') + '.'
        ],
        bullets: [
          '총투자비 ' + fmtMan(m.totalInvest) + ' = 시설·장비 ' + fmtMan(m.facility) + ' + 초기 운전자금 ' + fmtMan(m.working) + ' + 매물 비용 ' + fmtMan(m.dealCost),
          '자금 조달: 정부 보조금 ' + fmtMan(m.govSubsidy) + ' · 정책 융자 ' + fmtMan(m.policyLoan) + ' · 매입 대출 ' + fmtMan(m.auctionLoan) + ' · 공동투자/출자 ' + fmtMan(m.partnerEquity) + ' · 운영자 자기자본 ' + fmtMan(m.myEquity),
          '월 매출 ' + fmtMan(m.totalRevenue) + ' (6차 체험·교육·구독 비중 ' + m.sixthSharePct.toFixed(1) + '%) · 월 영업이익 ' + fmtMan(m.op) + ' · 연 단순환산 ROI ' + fmtPct(m.roiAnnualSimple, 1) + ' (복리 아님)'
        ],
        table: null, tags: []
      });
      /* ② 수익 구조 */
      blocks.push({
        n: '②', title: '수익 구조 — 월 손익 요약 (만원)',
        paras: [],
        bullets: [],
        table: {
          head: ['구분', '금액(만원)', '비고'],
          rows: [
            ['월 매출', fmtNum(m.totalRevenue), '주력 ' + fmtNum(m.revBase) + ' + 6차 ' + fmtNum(m.revSixth) + (m.structureRevenue > 0.5 ? ' + 구조수입 ' + fmtNum(m.structureRevenue) : '')],
            ['− 원가·변동비', fmtNum(m.totalCogs), '주력 ' + state.ops.baseCogsPct + '% · 6차 ' + state.ops.sixthVariablePct + '%'],
            ['− 운영비 (전기·인건·유지·마케팅·기타·임대료)', fmtNum(m.opexBeforeLandlord), '전기 ' + fmtNum(m.elec) + ' · 인건 ' + fmtNum(m.labor) + ' · 임대/보유세 ' + fmtNum(m.fixedOccupancy)],
            ['− 임대인·건물주 배분', fmtNum(m.landlordShare), m.landlordShare > 0.5 ? '수익연동·마스터리스 조건' : '해당 없음'],
            ['= 월 영업이익', fmtNum(m.op), '금융비용·감가상각 전'],
            ['− 대출 원리금', fmtNum(m.debtService), '정책융자 ' + fmtNum(m.policyDebt.payment) + ' · 매입대출 ' + fmtNum(m.auctionDebt.payment)],
            ['= 배분가능 현금', fmtNum(m.distributable), '공동투자 배분 전']
          ],
          sumLast: true
        },
        tags: []
      });
      /* ③ 배당 워터폴·수익성 */
      var wfRows = [];
      if (m.hasPartner) {
        wfRows.push(['운영자 관리보수 (월 매출 ' + f.mgmtFeePct + '% → 운영자 귀속)', fmtNum(m.fee), '운영자 수취']);
        wfRows.push(['공동투자자 우선수익 (연 ' + f.preferredReturnPct + '% ÷ 12, 배분가능 범위 내)', fmtNum(m.prefPaid), m.prefShortfall > 0.5 ? '부족 ' + fmtNum(m.prefShortfall) + ' (확정 아님)' : '조건부 지급']);
        wfRows.push(['공동투자자 잔여이익 배분 (' + f.profitSplitPct + '%)', fmtNum(m.splitPartner), '잔여 현금의 ' + f.profitSplitPct + '%']);
        wfRows.push(['= 공동투자자 월 배당 합계', fmtNum(m.partnerDistribution), '월 수익률 ' + fmtPct(m.partnerMonthlyYield, 2) + ' (가변)']);
        wfRows.push(['공동투자자 원금 단순 회수', fmtMonths(m.partnerPayback), '배당 불변 가정 · 보장 아님']);
      }
      wfRows.push(['운영자(내) 월 자기자본 순현금', fmtNum(m.operatorCash), (m.hasPartner ? '관리보수 포함 · ' : '') + '월 ROE ' + (m.roe == null ? '—' : fmtPct(m.roe, 2))]);
      blocks.push({
        n: '③', title: '배당 워터폴 · 수익성 지표',
        paras: [
          '배분 순서: 월 영업이익 → 대출 원리금 상환 → 운영자 관리보수 → 공동투자자 우선수익 → 잔여이익 지분 배분. 모든 배분은 <b>배분가능 현금 범위 내</b>에서만 이뤄집니다.'
        ],
        bullets: [
          '총투자비 대비 월 ROI ' + fmtPct(m.roi, 2) + ' · 운영자 자기자본 대비 월 ROE ' + (m.roe == null ? '—' : fmtPct(m.roe, 2)) + ' · 목표 ' + fmtPct(m.targetPct, 1) + ' ' + (m.met ? '달성(가정 기준)' : '미달 (' + Math.max(0, m.gapPct).toFixed(1) + '%p 부족)'),
          '회수기간(단순): 운영자 자기자본 ' + fmtMonths(m.paybackEquity) + ' · 총투자 ' + fmtMonths(m.paybackTotal) + (m.hasPartner ? ' · 공동투자자 원금 ' + fmtMonths(m.partnerPayback) : ''),
          'DSCR (영업이익 ÷ 대출 원리금): ' + (m.dscr == null ? '부채 없음' : m.dscr.toFixed(2) + '배' + (m.dscr < 1 ? ' — 원리금 상환 부족 위험' : ''))
        ],
        table: { head: ['배분 항목', '금액(만원)', '비고'], rows: wfRows, sumLast: false },
        tags: [
          { text: '월 영업이익 ' + fmtMan(m.op), cls: 'ok' },
          { text: '월 자기자본 순현금 ' + fmtMan(m.operatorCash), cls: '' },
          { text: '내 ROE ' + (m.roe == null ? '—' : fmtPct(m.roe, 1)), cls: m.met ? 'ok' : 'warn' }
        ]
      });
      /* ④ 가정과 리스크 (민감도) */
      var sDown = stateWithApply(s, {}); var mDown, mUp;
      var sd = deepClone(s); sd.ops.revenue = Math.max(0, n(sd.ops.revenue) * 0.8); sd.ops.sixthRevenue = Math.max(0, n(sd.ops.sixthRevenue) * 0.8); mDown = calc(sd);
      var su = deepClone(s); su.ops.revenue = n(su.ops.revenue) * 1.2; su.ops.sixthRevenue = n(su.ops.sixthRevenue) * 1.2; mUp = calc(su);
      blocks.push({
        n: '④', title: '주요 가정 · 민감도 · 리스크',
        paras: [],
        bullets: [
          '민감도: 월 매출 −20% 시 내 ROE ' + (mDown.roe == null ? '—' : fmtPct(mDown.roe, 1)) + ' · 기준 ' + (m.roe == null ? '—' : fmtPct(m.roe, 1)) + ' · +20% 시 ' + (mUp.roe == null ? '—' : fmtPct(mUp.roe, 1)),
          '주요 가정: 임대료·전기료·인건비·원가율은 입력값 고정, 대출은 연금식 원리금 균등상환, 감가상각·법인세·소득세·부가가치세 미반영',
          '리스크: ① 공실·임대차 변동 ② 전기료·에너지 비용 상승 ③ 판로·구독자 편중 ④ 인허가(용도·소방·전기) 지연 ⑤ 금리 변동·대출 거치 종료 ⑥ 경쟁 심화',
          '대응: 장기 임대차·수익연동 특약, 에너지 효율 설비, 판로 다각화(납품·구독·체험), 인허가 사전협의, DSCR 1.2배 이상 유지'
        ],
        table: null, tags: []
      });
      /* ⑤ 준법 고지 */
      blocks.push({
        n: '⑤', title: '준법 고지 — 반드시 확인하세요',
        paras: [], bullets: [], table: null, tags: [],
        legal: [
          '본 자료는 투자 권유가 아니며, 원금과 수익을 보장하지 않습니다. 모든 투자에는 원금 손실 가능성이 있습니다.',
          '우선수익·배당은 확정 지급이 아니라 배분 가능 현금 범위 내에서만 지급되는 조건부 수익입니다.',
          '50인 이상 또는 불특정 다수에게 투자·출자를 권유하는 경우 자본시장법(증권신고서 제출·투자자문·일임·집합투자) 검토가 필요합니다.',
          '유사수신행위의 규제에 관한 법률상 원금 또는 이익의 보장을 약속하는 행위는 금지됩니다.',
          '토큰증권(STO)·공모형 구조는 자본시장법·회계 검토가 필수입니다. 세무(배당·이자·관리보수 구분, 원천징수)는 세무사 확인이 필요합니다.'
        ]
      });
    } else {
      /* ===== 정부지원 · 공모 심사 통과용 제안서 ===== */
      var score = buildScore(m);
      var jobs = clean(s.ir.jobsPlan) || '고용 계획 미입력';
      var channels = clean(s.ir.channels) || '지역 카페·식당·구독·체험·교육 채널';
      var social = clean(s.ir.socialPlan) || '취약계층 할인·지역사회 프로그램';
      var selfPayPlan = clean(s.ir.selfPayPlan) || '자기자금·정책융자·공동투자 조달 계획 수립';
      var kpi = clean(s.ir.kpiTarget) || ('3년 내 월 매출 ' + fmtMan(m.totalRevenue) + ' · 6차 비중 ' + m.sixthSharePct.toFixed(0) + '% · 자기자본 회수 ' + fmtMonths(m.paybackEquity));
      head = {
        badge: '🏛️ 정부지원·공모 심사 통과용 사업 제안서 (요약)',
        title: clean(s.projectName || '공실 상가 재생 프로젝트'),
        sub: c.region + ' · ' + c.companyType + ' · ' + c.applicant + ' · 자금구조: ' + st.no + ' ' + st.name,
        right: '작성일 ' + todayStr() + '<br>Vacancy Regen Studio v1.0 자동 생성<br>참고용 · 원문 공고 확인 필요'
      };
      kvs = [
        { k: '총사업비', v: fmtMan(m.totalInvest), cls: '' },
        { k: '지원 신청액 (시설비 ' + m.govSubsidyRate.toFixed(0) + '%)', v: fmtMan(m.govSubsidy), cls: 'em' },
        { k: '자부담 (총사업비−지원금)', v: fmtMan(m.totalInvest - m.govSubsidy) + ' (' + m.selfSharePct.toFixed(1) + '%)', cls: 'amber' },
        { k: '월 영업이익 (예상)', v: fmtMan(m.op), cls: 'indigo' }
      ];
      /* ① 사업 배경 */
      blocks.push({
        n: '①', title: '사업 배경 — 지역 공실률 · 도시공동화 해소',
        paras: [
          c.region + ' 소재 ' + c.area + '평(약 ' + c.sqm + '㎡) ' + p.floor + ' 공실 상가(층고 ' + p.ceilingCm + 'cm · 주차 ' + p.parking + '대)를 ' + st.no + ' ' + st.name + ' 구조로 재생하여 「' + clean(s.projectName || '공실 재생 프로젝트') + '」 사업을 추진합니다.',
          '현재 ' + c.vac.months + '개월 방치 시 누적 기회비용은 약 ' + fmtMan(c.annualVacLoss) + '/년(월 ' + fmtMan(c.vac.monthlyLoss) + ')으로 추산됩니다. 2026년 1분기 대학가 공실률 18.8% vs 전국 8.3%(ZDNet 2026-11-01 보도) 등 도심 공실·도시공동화가 커지는 가운데, 유휴 상가를 지역 일자리·체험·교육 거점으로 전환하는 민간 주도 재생 모델입니다.'
        ],
        bullets: [
          '위치·현황: ' + c.region + ' · ' + c.area + '평 · ' + p.floor + ' · ' + (p.dealType === 'auction' ? '경매 낙찰(' + fmtMan(p.winningBid) + ')' : '일반 임대(보증금 ' + fmtMan(p.deposit) + ' · 월세 ' + fmtMan(p.monthlyRent) + ')') + ' · 자금구조 ' + st.no + ' ' + st.short,
          '업종 적합성: ' + c.modelSel.name + ' — ' + c.modelSel.refPayback,
          '지역 파급: 유휴 ' + c.area + '평을 고용·교육·체험·신선채소가 발생하는 공간으로 전환, 건물주 공실 손실 완화와 상권 활력 회복'
        ],
        table: null, tags: []
      });
      /* ② 공공성·일자리 */
      blocks.push({
        n: '②', title: '공공성 · 일자리 창출',
        paras: [],
        bullets: [
          '고용 계획: ' + jobs,
          '체험·교육 프로그램: 월 6차 매출 ' + fmtMan(m.revSixth) + ' 규모 — 지역 주민·청소년 대상 체험·교육·구독 프로그램 운영(연간 참여 인원 목표: ' + (clean(s.ir.kpiTarget) ? 'KPI 참조' : '연 1,200명(예시)') + ')',
          '지역 협력·로컬 판로: ' + channels,
          '사회공헌: ' + social,
          '6차 매출 비중 ' + m.sixthSharePct.toFixed(1) + '% — 단순 생산이 아닌 체험·교육·구독 결합 모델로 지역 소득·일자리 창출'
        ],
        table: null, tags: []
      });
      /* ③ 공간·설비 및 판로 */
      var farmLine = c.area >= 50 ? '농업경영체 등록 요건(바닥면적 165㎡ = 약 50평 이상) 충족 가능' : '농업경영체 등록 요건(165㎡ 이상) — 면적 보완 또는 등록 가능 여부 사전 확인 필요';
      blocks.push({
        n: '③', title: '공간 · 설비 및 판로 확보 (6차 산업 연계)',
        paras: [],
        bullets: [
          '시설·설비: 스마트팜 재배 설비(LED·센서·구동기·복합환경제어기), 공조·환기, 체험·교육 공간 — 시설·인테리어·장비비 ' + fmtMan(m.facility) + (m.working > 0 ? ' + 초기 운전자금 ' + fmtMan(m.working) : ''),
          '6차 판로 구조: 주력 매출 ' + fmtMan(m.revBase) + ' · 6차(체험·교육·구독·카페 연계) 매출 ' + fmtMan(m.revSixth) + ' (비중 ' + m.sixthSharePct.toFixed(1) + '%)',
          '시장 근거: 서울신문 2026-01-30 보도 — 상추 1kg ≈ 8,000원 vs 체험 80,000원 vs 교육 230,000원(약 29배). 단순 생산만으로는 300평 미만 수익성이 어려워 6차 산업 결합이 핵심입니다.',
          '판로 채널: ' + channels,
          '설비·인허가 조건: 층고 ' + p.ceilingCm + 'cm · 주차 ' + p.parking + '대 · 전기 승압·계약전력(월 전기료 ' + fmtMan(m.elec) + ' 수준) · 급배수 · ' + farmLine
        ],
        table: null, tags: []
      });
      /* ④ 사업비 구성 */
      var T = m.totalInvest;
      var costRows = [
        ['총사업비', fmtNum(T), '100.0', '시설·운전 + 매물비용'],
        ['↳ 정부 지원 신청액', fmtNum(m.govSubsidy), T > 0 ? (m.govSubsidy / T * 100).toFixed(1) : '0', '시설·장비비의 ' + m.govSubsidyRate.toFixed(0) + '% (대전형 70% 사례 참고)'],
        ['↳ 자부담 합계', fmtNum(T - m.govSubsidy), T > 0 ? ((T - m.govSubsidy) / T * 100).toFixed(1) : '0', '현금·융자·공동투자·출자'],
        ['   · 내 자기자본', fmtNum(m.myEquity), T > 0 ? (m.myEquity / T * 100).toFixed(1) : '0', '운영자 현금'],
        ['   · 정책 융자', fmtNum(m.policyLoan), T > 0 ? (m.policyLoan / T * 100).toFixed(1) : '0', '연 ' + f.policyLoanRate + '% · 거치 ' + f.policyLoanGrace + '개월 · ' + f.policyLoanMonths + '개월 상환'],
        ['   · 공동투자·조합원 출자', fmtNum(m.partnerEquity), T > 0 ? (m.partnerEquity / T * 100).toFixed(1) : '0', m.structureId === 'fund' ? '조합원 ' + s.structure.fundMembers + '명 출자' : '지분 ' + f.partnerSharePct + '%'],
        ['   · 매입 대출(경매)', fmtNum(m.auctionLoan), T > 0 ? (m.auctionLoan / T * 100).toFixed(1) : '0', '연 ' + p.auctionLoanRate + '% · ' + p.auctionLoanMonths + '개월']
      ];
      blocks.push({
        n: '④', title: '사업비 구성 — 지원금 vs 자부담 · 조달 계획',
        paras: [],
        bullets: [
          '자부담 조달 계획: ' + selfPayPlan,
          '조달 증빙 체크: ① 자기자금 잔고 증명 ② 융자 승인서(또는 신청 접수증) ③ 공동투자 약정서·조합 출자 명부 ④ 임대차계약서·낙찰서류',
          '자부담 비율 ' + m.selfSharePct.toFixed(1) + '% — 대전형 70/30 기준(자부담 30% 이상) ' + (m.selfSharePct >= 30 ? '충족' : '미달 · 자부담 비율 보완 필요')
        ],
        table: { head: ['구분', '금액(만원)', '비중(%)', '비고'], rows: costRows, sumLast: false },
        tags: [
          { text: '지원금 비중 ' + m.govSharePct.toFixed(1) + '%', cls: 'ok' },
          { text: '자부담 비중 ' + m.selfSharePct.toFixed(1) + '%', cls: m.selfSharePct >= 30 ? 'ok' : 'warn' }
        ]
      });
      /* ⑤ 5년 지속 운영 */
      blocks.push({
        n: '⑤', title: '5년 지속 운영 · 사후관리 · 성과지표(KPI)',
        paras: [],
        bullets: [
          '성과지표(KPI): ' + kpi,
          '5년 단순 영업이익 누계(현행 가정 유지 시): ' + fmtMan(m.op * 60) + ' — 감가상각·세금·임대료 변동 미반영',
          '투자 회수: 자기자본 ' + fmtMonths(m.paybackEquity) + ' · 총투자 ' + fmtMonths(m.paybackTotal) + ' · 총투자 대비 월 ROI ' + fmtPct(m.roi, 1) + ' · 자기자본 월 ROE ' + (m.roe == null ? '—' : fmtPct(m.roe, 1)),
          '유지관리·사후관리: 월 유지관리비 ' + fmtMan(m.maint) + ' 반영 · 설비 교체·보수 예산 별도 적립 · 운영 인력 ' + fmtMan(m.labor) + '/월 · 월 1회 점검·분기 성과 보고',
          '리스크·대응: 전기료 변동(고효율 설비·계약전력 관리) / 판로 편중(납품·구독·체험 다각화) / 인허가 지연(사전협의) / 임대차 변동(장기계약·수익연동 특약)'
        ],
        table: null, tags: []
      });
      /* ⑥ 준법·인허가·안전 */
      var chkTotal = 0, chkDone = 0, chkTags = [];
      D.POLICY_CHECKLIST.forEach(function (it) { chkTotal++; if (state.checklists[it.id]) chkDone++; });
      var keyChecks = ['p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p13', 'p15'];
      keyChecks.forEach(function (id) {
        var it = findById(D.POLICY_CHECKLIST, id);
        if (it) chkTags.push({ text: (state.checklists[id] ? '✓ ' : '○ ') + it.text, cls: state.checklists[id] ? 'ok' : '' });
      });
      blocks.push({
        n: '⑥', title: '준법 · 인허가 · 안전 점검',
        paras: ['체크리스트 진행: ' + chkDone + ' / ' + chkTotal + ' 항목 확인 (세부 항목은 앱 ⑥ 정부지원·인허가 탭에서 체크).'],
        bullets: [
          '건축물대장 용도 확인 및 용도변경 사전협의(지자체 건축과) · 다중이용업소 소방 완비증명 대상 확인 · 전기 승압·급배수·층고·주차 확인',
          '스마트팜: 165㎡(약 50평) 이상 비농지 건축물 농업경영체 등록 가능(농식품부 2024-10 고시 이후) · LED등·센서·구동기·복합환경제어기 부가가치세 사후환급 · 스마트팜 종합자금 검토',
          '계약: 렌트프리·원상복구·시설비 분담·인허가 협조 특약 / 전대차·위탁·수익연동은 건물주 서면 동의 / 공동투자·출자는 원금·확정수익 보장 금지'
        ],
        table: null, tags: chkTags
      });
    }

    /* 공통 푸터 */
    var footer = {
      sources: '근거: 기업마당 2026-05-22 대전 도심 공실 스마트팜(시설비 70% 시비 지원 / 자부담 30%) · 농식품부 수직농장 규제개혁(2024-10 고시 이후 현행) · 서울신문 2026-01-30 · ZDNet 2026-11-01 · 공정위 정보공개서 기준(상권분석 노트 2026-10 정리) · 미성인테리어 2026-07 정리',
      note: '본 제안서는 사용자가 입력한 가정과 공개 자료를 바탕으로 자동 생성된 참고용 요약입니다. 투자 권유·법률·세무·회계 자문이 아니며, 원금과 수익을 보장하지 않습니다. 실제 지원 공고·법령·계약 조건은 관할 기관과 원문을 반드시 확인하세요. 월 20% 목표는 연 단순환산 240%에 해당하는 공격적 목표이며 달성 여부는 실제 시장 조건에 따라 달라집니다. 감가상각·법인세·소득세·부가가치세는 반영되지 않았습니다.'
    };
    if (mode === 'gov') {
      footer.sign = '신청 주체: ' + c.applicant + ' (' + c.companyType + ')  /  대표 서명·날인: ________________';
    } else {
      footer.sign = '작성: ' + c.applicant + '  /  본 자료는 투자 권유가 아니며 원금·확정수익을 보장하지 않습니다.';
    }
    var sanResult = san.result();
    return { head: head, kvs: kvs, blocks: blocks, footer: footer, scan: sanResult, mode: mode };
  }

  function blocksToHtml(doc) {
    var h = '<div class="ir-head"><div class="ih-left"><span class="ih-badge">' + esc(doc.head.badge) + '</span>' +
      '<h1>' + esc(doc.head.title) + '</h1><div class="ih-sub">' + esc(doc.head.sub) + '</div></div>' +
      '<div class="ih-right">' + doc.head.right + '</div></div>';
    h += '<div class="ir-kvs">' + doc.kvs.map(function (k) {
      return '<div class="ir-kv ' + (k.cls || '') + '"><span>' + esc(k.k) + '</span><b>' + esc(k.v) + '</b></div>';
    }).join('') + '</div>';
    doc.blocks.forEach(function (b) {
      h += '<div class="ir-sec">';
      if (b.title) h += '<h3><span class="n">' + (b.n || '') + '</span>' + b.title + '</h3>';
      (b.paras || []).forEach(function (p) { h += '<p>' + p + '</p>'; });
      if (b.bullets && b.bullets.length) h += '<ul>' + b.bullets.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
      if (b.table) {
        h += '<table class="ir-table"><thead><tr>' + b.table.head.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>';
        b.table.rows.forEach(function (r, ri) {
          var isSum = b.table.sumLast && ri === b.table.rows.length - 1;
          h += '<tr' + (isSum ? ' class="sum"' : '') + '>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
        });
        h += '</tbody></table>';
      }
      if (b.tags && b.tags.length) h += '<div class="ir-tags">' + b.tags.map(function (t) { return '<span class="ir-tag ' + (t.cls || '') + '">' + esc(t.text) + '</span>'; }).join('') + '</div>';
      if (b.legal && b.legal.length) h += '<div class="ir-legal">' + b.legal.map(function (x) { return '· ' + esc(x); }).join('<br>') + '</div>';
      h += '</div>';
    });
    h += '<div class="ir-note">' + esc(doc.footer.sources) + '<br>' + esc(doc.footer.note) + '</div>';
    h += '<div class="ir-sign"><span>' + esc(doc.footer.sign) + '</span><span>공실 상가 재생 프로젝트 · Vacancy Regen Studio v1.0</span></div>';
    return h;
  }

  function blocksToText(doc) {
    var lines = [];
    lines.push('[' + doc.head.badge.replace(/[🏛️💼]/g, '').trim() + ']');
    lines.push(doc.head.title);
    lines.push(doc.head.sub.replace(/<br>/g, ' / '));
    lines.push('작성일 ' + todayStr());
    lines.push('');
    lines.push('■ 핵심 지표');
    doc.kvs.forEach(function (k) { lines.push(' - ' + k.k + ': ' + k.v); });
    doc.blocks.forEach(function (b) {
      lines.push('');
      lines.push('■ ' + b.n + ' ' + b.title);
      (b.paras || []).forEach(function (p) { lines.push(p.replace(/<[^>]+>/g, '')); });
      (b.bullets || []).forEach(function (x) { lines.push(' - ' + x.replace(/<[^>]+>/g, '')); });
      if (b.table) {
        lines.push(' | ' + b.table.head.join(' | '));
        b.table.rows.forEach(function (r) { lines.push(' | ' + r.join(' | ')); });
      }
      if (b.tags && b.tags.length) lines.push(' [' + b.tags.map(function (t) { return t.text; }).join(' / ') + ']');
      if (b.legal && b.legal.length) b.legal.forEach(function (x) { lines.push(' ※ ' + x); });
    });
    lines.push('');
    lines.push('※ ' + doc.footer.note);
    lines.push('※ ' + doc.footer.sources);
    lines.push(doc.footer.sign);
    return lines.join('\n');
  }

  /* ---------- 캔버스 PNG 렌더러 ---------- */
  function wrapCanvasText(ctx, text, maxWidth) {
    var out = [];
    String(text == null ? '' : text).split(/\n/).forEach(function (para) {
      var cur = '';
      for (var i = 0; i < para.length; i++) {
        var ch = para[i];
        if (ctx.measureText(cur + ch).width > maxWidth && cur.length > 0) {
          out.push(cur); cur = ch;
        } else { cur += ch; }
      }
      out.push(cur);
    });
    return out;
  }
  function exportIRPng() {
    var mode = state.ir.mode || 'gov';
    var m = calc(state);
    var doc = buildIRBlocks(mode, m);
    var W = 1240, padX = 72, contentW = W - padX * 2;
    var measureCanvas = document.createElement('canvas');
    var mctx = measureCanvas.getContext('2d');
    function font(size, weight) { return (weight || 400) + ' ' + size + 'px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif'; }

    /* 1-pass layout */
    var ops = [];
    var y = 0;
    function line(text, fnt, color, lh, x) { ops.push({ t: 'text', text: text, fnt: fnt, color: color, x: x == null ? padX : x, y: y }); y += lh; }
    function gap(px) { y += px; }
    /* header band */
    y = 64;
    var badgeFnt = font(20, 700);
    mctx.font = badgeFnt;
    var bw = mctx.measureText(doc.head.badge).width + 36;
    ops.push({ t: 'rect', x: padX, y: y - 26, w: bw, h: 40, r: 20, fill: '#d1fae5', stroke: '#a7f3d0' });
    line(doc.head.badge, badgeFnt, '#065f46', 0, padX + 18);
    gap(48);
    mctx.font = font(40, 800);
    wrapCanvasText(mctx, doc.head.title, contentW).forEach(function (ln) { line(ln, font(40, 800), '#0f172a', 48); });
    mctx.font = font(19, 500);
    wrapCanvasText(mctx, doc.head.sub, contentW - 240).forEach(function (ln) { line(ln, font(19, 500), '#475569', 27); });
    /* right meta */
    ops.push({ t: 'text', text: '작성일 ' + todayStr(), fnt: font(17, 600), color: '#64748b', x: W - padX, y: 86, align: 'right' });
    ops.push({ t: 'text', text: 'Vacancy Regen Studio v1.0', fnt: font(16, 600), color: '#64748b', x: W - padX, y: 112, align: 'right' });
    ops.push({ t: 'text', text: '참고용 · 투자 권유 아님', fnt: font(15, 600), color: '#94a3b8', x: W - padX, y: 136, align: 'right' });
    gap(8);
    ops.push({ t: 'line', x1: padX, y1: y, x2: W - padX, y2: y, color: '#0d9488', w: 4 });
    gap(22);
    /* KVs */
    var kvW = (contentW - 18 * 3) / 4, kvH = 92, kvY = y;
    doc.kvs.forEach(function (k, i) {
      var x = padX + i * (kvW + 18);
      var bg = k.cls === 'em' ? '#ecfdf5' : (k.cls === 'amber' ? '#fffbeb' : (k.cls === 'indigo' ? '#eef2ff' : '#f8fafc'));
      var bd = k.cls === 'em' ? '#a7f3d0' : (k.cls === 'amber' ? '#fde68a' : (k.cls === 'indigo' ? '#c7d2fe' : '#e2e8f0'));
      ops.push({ t: 'rect', x: x, y: kvY, w: kvW, h: kvH, r: 12, fill: bg, stroke: bd });
      ops.push({ t: 'text', text: k.k, fnt: font(14, 700), color: '#64748b', x: x + 14, y: kvY + 30 });
      mctx.font = font(23, 800);
      var vlines = wrapCanvasText(mctx, k.v, kvW - 28);
      ops.push({ t: 'text', text: vlines[0] || '', fnt: font(23, 800), color: '#0f172a', x: x + 14, y: kvY + 64 });
      if (vlines[1]) ops.push({ t: 'text', text: vlines[1], fnt: font(16, 700), color: '#475569', x: x + 14, y: kvY + 84 });
    });
    y = kvY + kvH + 22;

    /* sections */
    doc.blocks.forEach(function (b) {
      var secStart = y;
      ops.push({ t: 'rect', x: padX, y: y, w: 6, h: 30, r: 3, fill: '#10b981' });
      ops.push({ t: 'text', text: b.n + ' ' + b.title.replace(/<[^>]+>/g, ''), fnt: font(24, 800), color: '#0f172a', x: padX + 16, y: y + 23 });
      y += 42;
      (b.paras || []).forEach(function (p) {
        mctx.font = font(18, 400);
        wrapCanvasText(mctx, p.replace(/<[^>]+>/g, ''), contentW - 4).forEach(function (ln) {
          ops.push({ t: 'text', text: ln, fnt: font(18, 400), color: '#1e293b', x: padX + 4, y: y + 18 }); y += 28;
        });
        y += 4;
      });
      (b.bullets || []).forEach(function (x) {
        mctx.font = font(18, 400);
        var t = String(x).replace(/<[^>]+>/g, '');
        var lines2 = wrapCanvasText(mctx, t, contentW - 30);
        lines2.forEach(function (ln, i) {
          if (i === 0) ops.push({ t: 'text', text: '•', fnt: font(18, 800), color: '#10b981', x: padX + 6, y: y + 18 });
          ops.push({ t: 'text', text: ln, fnt: font(18, 400), color: '#1e293b', x: padX + 26, y: y + 18 }); y += 27;
        });
        y += 3;
      });
      if (b.table) {
        y += 6;
        var cols = b.table.head.length;
        var firstW = cols >= 4 ? contentW * 0.32 : contentW * 0.42;
        var otherW = (contentW - firstW) / (cols - 1);
        /* header */
        ops.push({ t: 'rect', x: padX, y: y, w: contentW, h: 30, r: 4, fill: '#f1f7fb', stroke: '#dbe7f0' });
        b.table.head.forEach(function (hd, ci) {
          var cx = ci === 0 ? padX + 10 : padX + firstW + (ci - 1) * otherW + 8;
          ops.push({ t: 'text', text: hd, fnt: font(15, 800), color: '#334155', x: cx, y: y + 20 });
        });
        y += 30;
        b.table.rows.forEach(function (r, ri) {
          var isSum = b.table.sumLast && ri === b.table.rows.length - 1;
          var rowH = 28;
          if (isSum) ops.push({ t: 'rect', x: padX, y: y, w: contentW, h: rowH, fill: '#ecfdf5' });
          ops.push({ t: 'line', x1: padX, y1: y + rowH, x2: W - padX, y2: y + rowH, color: '#e2e8f0', w: 1 });
          r.forEach(function (cell, ci) {
            var maxW = ci === 0 ? firstW - 14 : otherW - 10;
            mctx.font = font(15, isSum || ci === 0 ? 700 : 400);
            var txt = wrapCanvasText(mctx, String(cell), maxW)[0] || '';
            var cx = ci === 0 ? padX + 10 : padX + firstW + (ci - 1) * otherW + 8;
            ops.push({ t: 'text', text: txt, fnt: font(15, isSum || ci === 0 ? 700 : 400), color: '#1e293b', x: cx, y: y + 19 });
          });
          y += rowH;
        });
        y += 8;
      }
      if (b.tags && b.tags.length) {
        y += 4; var tx = padX; var ty = y;
        b.tags.forEach(function (t) {
          mctx.font = font(14, 700);
          var tw = Math.min(contentW, mctx.measureText(t.text).width + 24);
          if (tx + tw > W - padX) { tx = padX; ty += 30; }
          ops.push({ t: 'rect', x: tx, y: ty, w: tw, h: 24, r: 12, fill: t.cls === 'ok' ? '#d1fae5' : '#f1f5f9', stroke: t.cls === 'ok' ? '#a7f3d0' : '#e2e8f0' });
          ops.push({ t: 'text', text: mctx.measureText(t.text).width + 24 > contentW ? t.text.slice(0, 40) + '…' : t.text, fnt: font(14, 700), color: t.cls === 'ok' ? '#065f46' : '#334155', x: tx + 12, y: ty + 17 });
          tx += tw + 8;
          y = Math.max(y, ty + 26);
        });
        y += 6;
      }
      if (b.legal && b.legal.length) {
        y += 4;
        mctx.font = font(15, 500);
        var legalLines = [];
        b.legal.forEach(function (x) {
          wrapCanvasText(mctx, '· ' + x, contentW - 28).forEach(function (ln) { legalLines.push(ln); });
        });
        var lh = 23; var boxH = legalLines.length * lh + 20;
        ops.push({ t: 'rect', x: padX, y: y, w: contentW, h: boxH, r: 10, fill: '#fff7ed', stroke: '#fed7aa' });
        legalLines.forEach(function (ln, i) {
          ops.push({ t: 'text', text: ln, fnt: font(15, 500), color: '#7c2d12', x: padX + 12, y: y + 24 + i * lh });
        });
        y += boxH + 10;
      }
      if (y - secStart < 30) y += 10;
      gap(12);
      ops.push({ t: 'line', x1: padX, y1: y, x2: W - padX, y2: y, color: '#eef2f7', w: 1 });
      gap(16);
    });

    /* footer note */
    mctx.font = font(13.5, 500);
    var noteLines = wrapCanvasText(mctx, doc.footer.note + ' ' + doc.footer.sources, contentW);
    var noteStart = y;
    ops.push({ t: 'line', x1: padX, y1: y, x2: W - padX, y2: y, color: '#cbd5e1', w: 1 });
    y += 16;
    noteLines.forEach(function (ln) { ops.push({ t: 'text', text: ln, fnt: font(13.5, 500), color: '#64748b', x: padX, y: y + 12 }); y += 20; });
    y += 16;
    ops.push({ t: 'text', text: doc.footer.sign.replace(/<[^>]+>/g, ''), fnt: font(15, 600), color: '#475569', x: padX, y: y + 4 });
    y += 40;
    var H = Math.ceil(y + 24);

    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    /* top accent */
    var grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#10b981'); grad.addColorStop(0.5, '#0ea5e9'); grad.addColorStop(1, '#4f46e5');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 10);
    ops.forEach(function (op) {
      if (op.t === 'text') {
        ctx.font = op.fnt; ctx.fillStyle = op.color; ctx.textAlign = op.align || 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(op.text, op.x, op.y);
      } else if (op.t === 'rect') {
        ctx.fillStyle = op.fill; ctx.strokeStyle = op.stroke || 'transparent'; ctx.lineWidth = 1.4;
        roundRect(ctx, op.x, op.y, op.w, op.h, op.r || 0); ctx.fill();
        if (op.stroke) ctx.stroke();
      } else if (op.t === 'line') {
        ctx.strokeStyle = op.color; ctx.lineWidth = op.w || 1;
        ctx.beginPath(); ctx.moveTo(op.x1, op.y1); ctx.lineTo(op.x2, op.y2); ctx.stroke();
      }
    });
    void noteStart;
    var fname = (mode === 'investor' ? '공동투자IR_' : '정부공모제안서_') + todayFile() + '.png';
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (blob) downloadBlob(blob, 'image/png', fname); else toast('PNG 저장에 실패했습니다.');
      }, 'image/png');
    } else {
      toast('이 브라우저에서는 PNG 저장을 지원하지 않습니다.');
    }
    toast('PNG 이미지를 저장했습니다: ' + fname);
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function renderScorePanel(m) {
    var score = buildScore(m);
    var g = ringSvg(score.total, score.total >= 70 ? '#34d399' : '#fbbf24', score.total >= 70 ? '#0ea5e9' : '#f59e0b', 9);
    $('scoreGauge').innerHTML = g + '<div class="sg-center"><b>' + score.total + '<small style="font-size:.9rem;font-weight:800">점</small></b><span>' + score.grade + '</span></div>';
    $('scoreCats').innerHTML = score.cats.map(function (c) {
      var pct = c.weight > 0 ? c.got / c.weight * 100 : 0;
      return '<div class="score-cat"><span class="sc-name">' + esc(c.cat) + '</span><span class="sc-bar"><span class="' + (pct >= 100 ? 'full' : '') + '" style="width:' + pct.toFixed(0) + '%"></span></span><span class="sc-val">' + c.got + ' / ' + c.weight + '점</span></div>';
    }).join('');
    if (score.missing.length) {
      var top = score.missing.slice(0, 5);
      $('scoreMissing').innerHTML = '<div class="lever limited"><div class="lever-h"><span class="lever-num">!</span><h4>보완 필요 항목 ' + score.missing.length + '개 (가중치 높은 순)</h4><span class="badge amber">' + score.grade + '</span></div>' +
        '<div class="lever-desc">' + top.map(function (x) { return '· [' + x.cat + ' ' + x.w + '점] ' + esc(x.text); }).join('<br>') + (score.missing.length > 5 ? '<br>… 외 ' + (score.missing.length - 5) + '개' : '') + '</div></div>';
    } else {
      $('scoreMissing').innerHTML = '<div class="note-inline" style="background:#ecfdf5;border-color:#a7f3d0">' + ic('check') + '<div><b>100점 만점 — 모든 항목을 충족했습니다.</b> 인쇄·제출 전에 실제 공고문의 배점표와 증빙 서류를 다시 확인하세요.</div></div>';
    }
    var html = '';
    D.SCORE_RUBRIC.forEach(function (cat) {
      var got = 0; cat.items.forEach(function (it) { if (autoCheck(it.auto, m) || state.scoreChecks[it.id]) got += it.w; });
      html += '<div class="score-group"><h5><span>' + esc(cat.cat) + '</span><span>' + got + ' / ' + cat.weight + '점</span></h5>';
      cat.items.forEach(function (it) {
        var auto = autoCheck(it.auto, m);
        var on = auto || !!state.scoreChecks[it.id];
        html += '<label class="score-item' + (on ? ' checked' : '') + (auto ? ' auto' : '') + (on ? '' : ' missing') + '">' +
          '<input type="checkbox" data-score-id="' + it.id + '"' + (on ? ' checked' : '') + (auto ? ' disabled' : '') + '>' +
          '<span>' + esc(it.text) + (auto ? ' <span class="badge em">자동 확인</span>' : '') + '</span><span class="s-w">' + it.w + '점</span></label>';
      });
      html += '</div>';
    });
    $('scoreList').innerHTML = html;
    return score;
  }

  function renderIR() {
    var m = calc(state);
    var mode = state.ir.mode === 'investor' ? 'investor' : 'gov';
    document.querySelectorAll('#irModeToggle .mode-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    $('irModeHint').innerHTML = mode === 'gov'
      ? '<b>🏛️ 정부지원·공모 심사 통과용 (기본 모드)</b> — 지자체·정부 공모 심사위원이 실제로 보는 ① 사업 배경(지역 공실·도시공동화) ② 공공성·일자리 ③ 공간·설비·6차 판로 ④ 사업비 구성(지원금 vs 자부담) ⑤ 5년 지속운영·KPI ⑥ 준법·인허가 순서로 자동 구성됩니다. 아래 <b>100점 자가점검표</b>에서 부족 항목을 보완한 뒤 인쇄·제출하세요.'
      : '<b>💼 공동투자·자본가용 IR 요약서</b> — 투자자에게 보여 줄 1장 요약입니다. ROE/ROI, 배당 워터폴(우선수익·잔여 배분·관리보수), 회수기간, 민감도·리스크, 원금·확정수익 보장 금지 준법 문구가 자동 포함됩니다.';
    $('scorePanel').style.display = mode === 'gov' ? '' : 'none';
    var score = null;
    if (mode === 'gov') score = renderScorePanel(m);
    var doc = buildIRBlocks(mode, m);
    $('irDoc').innerHTML = blocksToHtml(doc);
    var badge = $('irFilterBadge');
    if (doc.scan.count === 0) {
      badge.className = 'pill-note ok';
      badge.textContent = '✓ 준법 문구 자동 점검: 금지 표현 0건';
    } else {
      badge.className = 'pill-note warn';
      badge.textContent = '⚠ 금지 표현 ' + doc.scan.count + '건 자동 치환 (' + doc.scan.labels.join(', ') + ') — 원금·확정수익 보장 금지';
    }
    state._irDoc = doc; /* 마지막 생성 결과 캐시 (복사용) */
    state._score = score;
  }

  /* ============================================================
   * 14. 글로벌 플레이북 · 카테고리 비교
   * ============================================================ */
  function renderPlaybook() {
    var cur = calc(state);
    $('playbookList').innerHTML = D.PLAYBOOK.map(function (pb) {
      var prev = calcPreview(pb.apply);
      var pm = prev.m;
      var isAdaptive = pb.id.indexOf('ar-') === 0;
      var dyn = '현재 시나리오(' + fmtMan(cur.totalInvest) + ' · 자기자본 ' + fmtMan(cur.myEquity) + ' · ROE ' + (cur.roe == null ? '—' : fmtPct(cur.roe, 1)) + ') → 적용 시 자기자본 <b>' + fmtMan(pm.myEquity) + '</b> · 월 순현금 <b>' + fmtMan(pm.operatorCash) + '</b> · ROE <b>' + (pm.roe == null ? '—' : fmtPct(pm.roe, 1)) + '</b> · 20% 목표 ' + (pm.met ? '<span class="pos">달성</span>' : '<span class="neg">미달</span>');
      return '<div class="pb-card" data-pb="' + pb.id + '">' +
        '<div class="pb-head"><span class="pb-flag' + (/^[A-Z]{2}$/.test(pb.flag) ? ' txt' : '') + '">' + pb.flag + '</span><div><span class="pb-region">' + esc(pb.region) + '</span><h4>' + esc(pb.title) + '</h4><div class="pb-sub">' + esc(pb.subtitle) + '</div></div></div>' +
        '<div class="pb-blocks">' +
          '<div class="pb-block when"><b>언제 쓰는지</b>' + esc(pb.when) + '</div>' +
          '<div class="pb-block pro"><b>장점</b><ul>' + pb.pros.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
          '<div class="pb-block risk"><b>주의할 리스크 · 법령</b><ul>' + pb.risks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><div style="margin-top:4px"><b style="display:inline;font-size:.7rem">법령</b> ' + esc(pb.legal) + '</div></div>' +
          '<div class="pb-block ours"><b>우리 상가 적용 포인트</b>' + esc(pb.ours || ('현재 입력한 매물(' + state.property.areaPyeong + '평 · ' + state.property.floor + ')에 이 구조를 적용해 보세요.')) + '<div style="margin-top:4px">' + dyn + '</div></div>' +
        '</div>' +
        '<div class="pb-links">' + pb.links.map(function (l) { return '<a class="ext-link" href="' + l.url + '" target="_blank" rel="noopener noreferrer"><span>' + esc(l.label) + ' ↗</span></a>'; }).join('') + '<span class="pill-note">' + (isAdaptive ? '어댑티브 리유즈' : '해외 사례') + '</span></div>' +
        '<button type="button" class="btn primary block" data-action="apply-playbook" data-id="' + pb.id + '">' + ic('swap') + esc(pb.applyLabel || '이 구조로 계산기에 바로 적용') + '</button>' +
        '</div>';
    }).join('');

    var adaptive = D.PLAYBOOK.filter(function (x) { return x.id.indexOf('ar-') === 0; });
    var tbl = '<table class="tbl" style="min-width:940px"><thead><tr><th>전환 아이디어</th><th>언제 쓰는지</th><th>장점</th><th>주의할 리스크 · 법령</th><th>적용</th></tr></thead><tbody>';
    adaptive.forEach(function (pb) {
      var prev = calcPreview(pb.apply).m;
      tbl += '<tr><td><span class="tname">' + pb.flag + ' ' + esc(pb.title) + '</span><span class="tsub">' + esc(pb.subtitle) + '</span></td>' +
        '<td class="wrapcell" style="min-width:190px">' + esc(pb.when) + '</td>' +
        '<td class="wrapcell" style="min-width:190px">' + esc(pb.pros.slice(0, 3).join(' · ')) + '</td>' +
        '<td class="wrapcell" style="min-width:210px">' + esc(pb.risks.slice(0, 2).join(' · ')) + '<br><span class="small muted">' + esc(pb.legal) + '</span></td>' +
        '<td><button type="button" class="btn primary sm" data-action="apply-playbook" data-id="' + pb.id + '">적용</button><span class="tsub">ROE ' + (prev.roe == null ? '—' : fmtPct(prev.roe, 1)) + '</span></td></tr>';
    });
    tbl += '</tbody></table>';
    $('adaptiveTable').innerHTML = tbl;
  }

  function renderCompareCat() {
    var tbl = '<table class="tbl" style="min-width:980px"><thead><tr><th>일반 카테고리</th><th>주요 기능</th><th>강점</th><th>한계</th><th>본 앱에서 보완하는 것</th></tr></thead><tbody>';
    D.CATEGORY_COMPARE.forEach(function (c) {
      tbl += '<tr><td><span class="tname">' + ic(c.icon) + ' ' + esc(c.name) + '</span></td>' +
        '<td class="wrapcell" style="min-width:180px">' + esc(c.features) + '</td>' +
        '<td class="wrapcell" style="min-width:150px">' + esc(c.strength) + '</td>' +
        '<td class="wrapcell" style="min-width:190px">' + esc(c.limit) + '</td>' +
        '<td class="wrapcell" style="min-width:220px"><b>' + esc(c.ours) + '</b></td></tr>';
    });
    tbl += '</tbody></table>';
    $('catTable').innerHTML = tbl;

    var srcs = [];
    D.POLICY_CARDS.forEach(function (p) {
      srcs.push({ title: p.title, detail: p.date + ' — ' + p.body, links: p.links });
    });
    D.PLAYBOOK.forEach(function (pb) {
      srcs.push({ title: pb.flag + ' ' + pb.title + ' (' + pb.region + ')', detail: pb.source, links: pb.links });
    });
    D.MODELS.forEach(function (md) {
      if (md.refPayback) srcs.push({ title: md.name + ' — 업계 참고', detail: md.refPayback, links: [] });
    });
    $('sourceList').innerHTML = srcs.map(function (s) {
      return '<div class="source-item"><b>' + esc(s.title) + '</b>' + esc(s.detail) +
        (s.links && s.links.length ? '<div class="pb-links" style="margin-top:5px">' + s.links.map(function (l) { return '<a href="' + l.url + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>'; }).join(' · ') + '</div>' : '') + '</div>';
    }).join('');
  }

  /* ============================================================
   * 15. 프로젝트 저장소 · 백업
   * ============================================================ */
  function renderProjects() {
    $('projectCountBadge').textContent = projects.length + ' / 20';
    if (!projects.length) {
      $('projectList').innerHTML = '<div class="empty-box">아직 저장된 프로젝트가 없습니다. 위의 「현재 상태 저장」을 누르면 이 브라우저에 최대 20개까지 저장됩니다.</div>';
    } else {
      $('projectList').innerHTML = projects.map(function (pr) {
        var pm = calc(pr.state);
        var roe = pm.roe == null ? '—' : fmtPct(pm.roe, 1);
        var isCur = pr.state && pr.state.projectName === state.projectName && pr.savedAt && state._loadedAt === pr.savedAt;
        var checked = (state.compareIds || []).indexOf(pr.id) >= 0;
        var dt = pr.savedAt ? new Date(pr.savedAt) : null;
        var dtTxt = dt && !isNaN(dt.getTime()) ? dt.getFullYear() + '.' + pad2(dt.getMonth() + 1) + '.' + pad2(dt.getDate()) + ' ' + pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()) : '';
        return '<div class="proj-item' + (isCur ? ' active' : '') + '">' +
          '<div class="proj-info"><b>' + esc(pr.name) + '</b><small>' + dtTxt + ' · ' + esc(pr.presetNote || '사용자 입력') + '</small>' +
            '<div class="proj-kpis"><span>총투자 ' + fmtMan(pm.totalInvest) + '</span><span>자기자본 ' + fmtMan(pm.myEquity) + '</span><span>ROE ' + roe + '</span><span>' + state.target.pct + '% ' + (pm.met ? '달성' : '미달') + '</span></div></div>' +
          '<div class="proj-actions">' +
            '<label class="proj-compare-chk"><input type="checkbox" data-proj-compare="' + pr.id + '"' + (checked ? ' checked' : '') + '>비교</label>' +
            '<button type="button" class="btn primary sm" data-action="load-project" data-id="' + pr.id + '">불러오기</button>' +
            '<button type="button" class="btn outline sm" data-action="dup-project" data-id="' + pr.id + '">복제</button>' +
            '<button type="button" class="btn outline sm" data-action="del-project" data-id="' + pr.id + '">삭제</button>' +
          '</div></div>';
      }).join('');
    }
    var ids = state.compareIds || [];
    var sel = projects.filter(function (p) { return ids.indexOf(p.id) >= 0; }).slice(0, 3);
    if (sel.length >= 2) {
      var rows = [
        ['프로젝트', sel.map(function (p) { return '<b>' + esc(p.name) + '</b>'; })],
        ['총투자비', sel.map(function (p) { return fmtMan(calc(p.state).totalInvest); })],
        ['내 자기자본', sel.map(function (p) { return fmtMan(calc(p.state).myEquity); })],
        ['월 영업이익', sel.map(function (p) { return fmtMan(calc(p.state).op); })],
        ['월 자기자본 순현금', sel.map(function (p) { return fmtMan(calc(p.state).operatorCash); })],
        ['월 ROE', sel.map(function (p) { var mm = calc(p.state); return mm.roe == null ? '—' : fmtPct(mm.roe, 1); })],
        ['월 ROI', sel.map(function (p) { return fmtPct(calc(p.state).roi, 1); })],
        ['자기자본 회수', sel.map(function (p) { return fmtMonths(calc(p.state).paybackEquity); })],
        [state.target.pct + '% 목표', sel.map(function (p) { return calc(p.state).met ? '<span class="badge em">달성</span>' : '<span class="badge coral">미달</span>'; })]
      ];
      var t = '<div class="tbl-wrap" style="margin-top:12px"><table class="tbl" style="min-width:520px"><thead><tr><th>항목</th>' + sel.map(function (p) { return '<th>' + esc(p.name) + '</th>'; }).join('') + '</tr></thead><tbody>';
      rows.forEach(function (r, i) {
        t += '<tr' + (i === 0 ? '' : '') + '><td>' + r[0] + '</td>' + r.slice(1).map(function (c) { return '<td style="white-space:normal">' + c + '</td>'; }).join('') + '</tr>';
      });
      t += '</tbody></table></div>';
      $('projectCompare').innerHTML = '<h4 class="sub-h" style="margin-top:16px">선택한 프로젝트 비교 (' + sel.length + '/3)</h4>' + t;
    } else {
      $('projectCompare').innerHTML = '<p class="small muted" style="margin-top:10px">프로젝트 2개 이상의 「비교」 체크박스를 선택하면 나란히 비교표가 나타납니다.</p>';
    }
    var rawLen = 0;
    try { rawLen = (localStorage.getItem(D.STORAGE_KEY) || '').length; } catch (e) { rawLen = 0; }
    $('storageInfo').innerHTML = '저장 위치: 이 브라우저 localStorage (' + D.STORAGE_KEY + ') · 사용량 약 ' + (rawLen / 1024).toFixed(1) + 'KB · 현재 프로젝트 1개 + 저장 프로젝트 ' + projects.length + '개 · 외부 전송 0건<br>글씨 크기: ' + (state.settings && state.settings.fontScale ? '1.15× (큰 글씨)' : '1× (기본)') + ' · 서비스워커 캐시: gongsil-regen-shell-v1.0.0';
    $('backupInfo').innerHTML = 'JSON 백업은 현재 상태 + 저장 프로젝트 ' + projects.length + '개를 한 파일로 내려받습니다. CSV에는 현재 시나리오의 월 손익·수익성 지표가 담깁니다. 불러온 JSON은 이 브라우저에만 저장되며 외부로 전송되지 않습니다.';
  }

  /* ============================================================
   * 16. 앱 안내
   * ============================================================ */
  function syncGuide() {
    var g = D.GUIDE;
    if ($('guideWhat')) $('guideWhat').textContent = g.what;
    if ($('guideWho')) $('guideWho').textContent = g.who;
    var ol = $('guideHow'); if (ol) ol.innerHTML = g.how.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
  }
  function openGuide() {
    var body = $('guideModalBody');
    var src = $('pgGuideBox');
    if (body && src) body.innerHTML = '<div class="guide-3col">' + src.querySelector('.guide-3col').innerHTML + '</div>';
    $('guideModal').hidden = false;
  }
  function closeGuide() { $('guideModal').hidden = true; }

  /* ============================================================
   * 17. 동작 (액션)
   * ============================================================ */
  function syncSegs() {
    document.querySelectorAll('#dealSeg .seg-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.deal === state.property.dealType); });
    document.querySelectorAll('#basisSeg .seg-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.basis === state.target.basis); });
    document.querySelectorAll('#irModeToggle .mode-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === (state.ir.mode === 'investor' ? 'investor' : 'gov')); });
    document.querySelectorAll('.fs-btn').forEach(function (b) { b.classList.toggle('active', (state.settings && state.settings.fontScale ? 1 : 0) === Number(b.dataset.fs)); });
  }

  function applyFont(scale) {
    state.settings = state.settings || { fontScale: 0 };
    state.settings.fontScale = scale ? 1 : 0;
    document.documentElement.dataset.fs = scale ? '1' : '0';
    syncSegs();
  }

  function switchTab(tab, scroll) {
    var valid = false;
    document.querySelectorAll('.tab-panel').forEach(function (p) { if (p.dataset.panel === tab) valid = true; });
    if (!valid) tab = 'dashboard';
    state.activeTab = tab;
    document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.dataset.panel === tab); });
    document.querySelectorAll('#tabbar .tab-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === tab); });
    renderActive();
    persist();
    if (scroll) {
      var tb = $('tabbar');
      if (tb) {
        var top = tb.getBoundingClientRect().top + window.pageYOffset - (window.innerWidth <= 640 ? 62 : 70);
        window.scrollTo(0, Math.max(0, top));
      }
    }
  }

  function applyPreset(id) {
    var p = findPreset(id); if (!p) return;
    state.property = deepClone(p.property);
    state.capex = deepClone(p.capex);
    state.ops = deepClone(p.ops);
    state.funding = deepClone(p.funding);
    state.structureId = p.structureId;
    state.structure = deepClone(p.structure);
    var oldVac = state.vacancy || {};
    state.vacancy = Object.assign({ vacantMonths: oldVac.vacantMonths != null ? oldVac.vacantMonths : 12, discountRate: oldVac.discountRate != null ? oldVac.discountRate : 4.5, trialRentFree: oldVac.trialRentFree != null ? oldVac.trialRentFree : 3, trialRentCutPct: oldVac.trialRentCutPct != null ? oldVac.trialRentCutPct : 5, trialTI: oldVac.trialTI != null ? oldVac.trialTI : 1000 }, deepClone(p.vacancy || {}));
    state.presetId = p.id;
    state.presetNote = p.note;
    state.projectName = p.name;
    syncInputs();
    persist();
    renderActive();
  }

  function setDeal(deal) {
    if (deal !== 'lease' && deal !== 'auction') return;
    state.property.dealType = deal;
    state.presetId = '';
    state.presetNote = '사용자 입력 · ' + (deal === 'auction' ? '경매 매입' : '일반 중개 임차');
    syncInputs(); persist(); renderActive();
    toast(deal === 'auction' ? '경매 매물(낙찰가 기준)로 전환했습니다.' : '일반 중개(임차) 매물로 전환했습니다.');
  }

  function applySubsidy70() {
    state.funding.govSubsidyRate = 70;
    state.presetId = '';
    syncInputs(); persist(); renderActive();
    toast('보조금율 70%를 적용했습니다. (시설·장비비 기준)');
  }
  function applySixth() {
    var m = calc(state);
    if (m.met) { toast('이미 목표를 달성한 상태입니다.'); return; }
    var ret = sixthRetention(state, m);
    if (ret <= 0.005) { toast('6차 매출 공헌이익률이 없어 적용할 수 없습니다.'); return; }
    var add = Math.ceil((m.gapMonthly / ret) / 10) * 10;
    if (add < 10) add = 10;
    state.ops.revenue = n(state.ops.revenue) + add;
    state.ops.sixthRevenue = Math.min(state.ops.revenue, n(state.ops.sixthRevenue) + add);
    state.presetId = '';
    syncInputs(); persist(); renderActive();
    toast('6차 매출 +' + fmtMan(add) + '을 반영했습니다.');
  }

  function applyStructure(id) {
    var st = findStruct(id); if (!st) return;
    var ns = stateWithApply(state, st.apply);
    ns.projectName = state.projectName;
    ns.presetNote = '자금구조 적용: ' + st.no + ' ' + st.name + ' · 참고 예시 조건';
    ns.presetId = '';
    ns.vacancy = state.vacancy;
    state = ns;
    syncInputs(); persist(); renderActive();
    toast(st.no + ' ' + st.name + ' 구조를 적용했습니다.');
  }

  function applyPlaybook(id) {
    var pb = findPlaybook(id); if (!pb) return;
    var ns = stateWithApply(state, pb.apply);
    ns.projectName = state.projectName;
    ns.presetNote = '글로벌 해법 적용: ' + pb.title + ' · 참고 예시 조건';
    ns.presetId = '';
    ns.vacancy = state.vacancy;
    state = ns;
    syncInputs(); persist(); renderActive();
    toast('「' + pb.title + '」 구조를 계산기에 적용했습니다.');
  }

  /* --- 제안서 액션 --- */
  function doPrint() {
    var mode = state.ir.mode || 'gov';
    if (!state._irDoc || state._irDoc.mode !== mode) renderIR();
    try { window.print(); toast('인쇄 창을 열었습니다. A4 1장으로 저장/출력하세요.'); }
    catch (e) { toast('이 환경에서는 인쇄 창을 열 수 없습니다.'); }
  }
  function doCopyIR() {
    var mode = state.ir.mode || 'gov';
    var m = calc(state);
    var doc = buildIRBlocks(mode, m);
    copyText(blocksToText(doc), '제안서 텍스트를 복사했습니다.');
  }
  function exportIRPngSafe() {
    try { exportIRPng(); } catch (e) { toast('PNG 저장 중 오류가 발생했습니다.'); }
  }

  /* --- 프로젝트 저장소 --- */
  function saveProject() {
    if (projects.length >= 20) { toast('저장소가 가득 찼습니다 (최대 20개). 오래된 프로젝트를 삭제해 주세요.'); return; }
    var name = (state.projectName || '이름 없는 프로젝트').trim() || '이름 없는 프로젝트';
    var snap = { id: 'p' + Date.now() + Math.floor(Math.random() * 1000), name: name, savedAt: new Date().toISOString(), presetNote: state.presetNote || '', state: deepClone(state) };
    delete snap.state._irDoc; delete snap.state._score;
    snap.state.activeTab = 'dashboard';
    projects.unshift(snap);
    state._loadedAt = snap.savedAt;
    persist(); renderProjects();
    var st = $('saveStatus'); if (st) st.value = '저장됨: ' + name + ' (' + projects.length + '/20)';
    toast('프로젝트를 저장했습니다: ' + name);
  }
  function loadProject(id) {
    var pr = null; projects.forEach(function (x) { if (x.id === id) pr = x; });
    if (!pr) return;
    var tab = state.activeTab;
    state = normalizeState(pr.state);
    state.activeTab = tab; state._loadedAt = pr.savedAt;
    syncInputs(); applyFont(state.settings && state.settings.fontScale ? 1 : 0);
    persist(); renderActive();
    toast('「' + pr.name + '」 프로젝트를 불러왔습니다.');
  }
  function dupProject(id) {
    var pr = null; projects.forEach(function (x) { if (x.id === id) pr = x; });
    if (!pr) return;
    if (projects.length >= 20) { toast('저장소가 가득 찼습니다 (최대 20개).'); return; }
    var copy = deepClone(pr);
    copy.id = 'p' + Date.now() + Math.floor(Math.random() * 1000);
    copy.name = pr.name + ' 복사본';
    copy.savedAt = new Date().toISOString();
    projects.unshift(copy);
    persist(); renderProjects();
    toast('프로젝트를 복제했습니다.');
  }
  function delProject(id) {
    var pr = null; projects.forEach(function (x) { if (x.id === id) pr = x; });
    if (!pr) return;
    if (!window.confirm('「' + pr.name + '」 프로젝트를 삭제할까요? 되돌릴 수 없습니다.')) return;
    projects = projects.filter(function (x) { return x.id !== id; });
    state.compareIds = (state.compareIds || []).filter(function (x) { return x !== id; });
    persist(); renderProjects();
    toast('프로젝트를 삭제했습니다.');
  }
  function resetState() {
    if (!window.confirm('현재 입력을 모두 지우고 대표 프리셋(100평 도심 스마트팜)으로 되돌릴까요? 저장된 프로젝트는 유지됩니다.')) return;
    var keepProjects = projects;
    state = defaultState('smartfarm100');
    projects = keepProjects;
    applyFont(0);
    syncInputs(); persist(); renderActive();
    toast('대표 프리셋으로 초기화했습니다.');
  }

  /* --- 백업 --- */
  function exportJson() {
    var data = { app: 'gongsil-regen', name: '공실 상가 재생 프로젝트', version: '1.0.0', exportedAt: new Date().toISOString(), state: state, projects: projects };
    delete data.state._irDoc; delete data.state._score;
    downloadBlob(JSON.stringify(data, null, 2), 'application/json', '공실상가재생_백업_' + todayFile() + '.json');
    toast('JSON 백업 파일을 내려받았습니다.');
  }
  function exportCsv() {
    var m = calc(state);
    var lines = [['항목', '값', '단위']];
    function add(k, v, u) { lines.push([k, v, u || '']); }
    add('프로젝트명', state.projectName, '');
    add('매물 방식', state.property.dealType === 'auction' ? '경매 매입' : '일반 중개 임차', '');
    add('면적', state.property.areaPyeong, '평');
    add('자금구조', (findStruct(state.structureId).no + ' ' + findStruct(state.structureId).name), '');
    add('총투자비', Math.round(m.totalInvest), '만원');
    add('정부 보조금', Math.round(m.govSubsidy), '만원');
    add('정책 융자', Math.round(m.policyLoan), '만원');
    add('매입 대출', Math.round(m.auctionLoan), '만원');
    add('공동투자·조합원 출자', Math.round(m.partnerEquity), '만원');
    add('내 자기자본', Math.round(m.myEquity), '만원');
    add('월 매출', Math.round(m.totalRevenue), '만원');
    add('월 원가·변동비', Math.round(m.totalCogs), '만원');
    add('월 전기료', Math.round(m.elec), '만원');
    add('월 인건비', Math.round(m.labor), '만원');
    add('월 유지관리', Math.round(m.maint), '만원');
    add('월 마케팅·기타', Math.round(m.mkt + m.other), '만원');
    add('월 임대료·보유세', Math.round(m.fixedOccupancy), '만원');
    add('월 임대인 배분', Math.round(m.landlordShare), '만원');
    add('월 영업이익', Math.round(m.op), '만원');
    add('월 대출 원리금', Math.round(m.debtService), '만원');
    add('공동투자자 월 배당', Math.round(m.partnerDistribution), '만원');
    add('월 자기자본 순현금', Math.round(m.operatorCash), '만원');
    add('월 ROI (총투자 대비)', m.roi.toFixed(2), '%');
    add('월 ROE (자기자본 대비)', m.roe == null ? '' : m.roe.toFixed(2), '%');
    add('자기자본 회수기간(단순)', isFinite(m.paybackEquity) ? Math.round(m.paybackEquity) : '회수불가', '개월');
    add('월 20% 목표 상태', m.met ? '달성' : '미달', '');
    add('월 20% 갭 금액', Math.round(m.gapMonthly), '만원');
    add('6차 매출 비중', m.sixthSharePct.toFixed(1), '%');
    add('참고 고지', '참고 예시/사용자 입력 기반 시뮬레이션 · 투자 권유 아님', '');
    var csv = '\uFEFF' + lines.map(function (r) { return r.map(function (x) { var s = String(x); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(','); }).join('\r\n');
    downloadBlob(csv, 'text/csv;charset=utf-8', '공실상가재생_손익요약_' + todayFile() + '.csv');
    toast('CSV 손익 요약을 내려받았습니다.');
  }
  function importJsonFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result));
        if (!data || (!data.state && !data.property)) throw new Error('형식 오류');
        if (data.state) {
          state = normalizeState(data.state);
          if (Array.isArray(data.projects)) projects = data.projects.slice(0, 20);
        } else {
          state = normalizeState(data);
        }
        applyFont(state.settings && state.settings.fontScale ? 1 : 0);
        syncInputs(); persist(); renderActive();
        toast('JSON 백업을 복원했습니다. (프로젝트 ' + projects.length + '개)');
      } catch (e) {
        toast('JSON 파일을 읽을 수 없습니다. 이 앱에서 내보낸 백업인지 확인하세요.');
      }
    };
    reader.readAsText(file);
  }

  /* ============================================================
   * 18. 입력 바인딩 · 이벤트
   * ============================================================ */
  function syncInputs() {
    document.querySelectorAll('[data-bind]').forEach(function (el) {
      var v = getPath(state, el.dataset.bind);
      if (v === undefined || v === null) return;
      if (el.tagName === 'SELECT') {
        el.value = String(v);
        if (el.value !== String(v) && el.options.length) el.selectedIndex = 0;
      } else {
        el.value = v;
      }
    });
    syncSegs();
  }

  function handleBind(t) {
    var path = t.dataset.bind;
    if (!path) return;
    var raw = t.value;
    var val;
    if (t.type === 'number' || t.type === 'range') {
      val = raw === '' ? 0 : Number(raw);
      if (!isFinite(val)) val = 0;
    } else { val = raw; }
    setPath(state, path, val);
    if (/^(property\.|capex\.|ops\.|funding\.|structure\.|vacancy\.)/.test(path)) {
      state.presetId = '';
    }
    document.querySelectorAll('[data-bind="' + path + '"]').forEach(function (other) {
      if (other !== t && other.tagName !== 'SELECT') other.value = val;
    });
    persist();
    renderActive();
  }

  function handleAction(act, el, e) {
    switch (act) {
      case 'go-tab': switchTab(el.dataset.tab, true); break;
      case 'quick-preset': applyPreset(el.dataset.preset); if (el.dataset.goto) switchTab(el.dataset.goto, true); toast('프리셋을 적용했습니다: ' + state.projectName); break;
      case 'set-deal': setDeal(el.dataset.deal); break;
      case 'set-basis': state.target.basis = el.dataset.basis === 'total' ? 'total' : 'equity'; syncSegs(); persist(); renderActive(); break;
      case 'set-irmode': state.ir.mode = el.dataset.mode === 'investor' ? 'investor' : 'gov'; persist(); renderIR(); break;
      case 'apply-subsidy70': applySubsidy70(); break;
      case 'apply-sixth': applySixth(); break;
      case 'apply-structure': applyStructure(el.dataset.id); break;
      case 'apply-playbook': applyPlaybook(el.dataset.id); break;
      case 'select-model': state.compare.selectedModel = el.dataset.model; persist(); renderCompare(); break;
      case 'save-project': saveProject(); break;
      case 'load-project': loadProject(el.dataset.id); break;
      case 'dup-project': dupProject(el.dataset.id); break;
      case 'del-project': delProject(el.dataset.id); break;
      case 'export-json': exportJson(); break;
      case 'export-csv': exportCsv(); break;
      case 'reset-state': resetState(); break;
      case 'font': applyFont(Number(el.dataset.fs)); persist(); if (state.activeTab === 'projects') renderProjects(); break;
      case 'open-guide': openGuide(); break;
      case 'close-guide': closeGuide(); break;
      case 'ir-print': doPrint(); break;
      case 'ir-copy': doCopyIR(); break;
      case 'ir-png': exportIRPngSafe(); break;
      case 'desk-add-room': case 'desk-hold': case 'desk-release': case 'desk-contract': case 'desk-vacant':
      case 'desk-del-room': case 'desk-refresh': case 'desk-hold-sel': case 'desk-make-reply':
      case 'desk-tpl': case 'desk-tpl-copy': case 'desk-tpl-txt': case 'desk-tpl-print':
        deskAction(act, el); break;
      case 'repair-calc': case 'repair-sample': case 'repair-reset': case 'repair-copy': case 'repair-print': case 'repair-txt':
        repairAction(act, el); break;
      case 'ic-calc': case 'ic-sample': case 'ic-reset': case 'ic-copy': case 'ic-print': case 'ic-txt':
        icMemoAction(act, el); break;
      default: break;
    }
    void e;
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-action],[data-tab]');
      if (!el) {
        if (e.target && e.target.id === 'guideModal') closeGuide();
        return;
      }
      if (el.dataset.action) { handleAction(el.dataset.action, el, e); return; }
      if (el.dataset.tab) switchTab(el.dataset.tab, true);
    });

    document.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (t.matches('[data-bind]')) {
        if (t.tagName === 'SELECT') return; /* change 이벤트에서 처리 */
        handleBind(t);
      }
    });

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (t.matches('select[data-bind]')) { handleBind(t); return; }
      if (t.matches('[data-check-id]')) {
        state.checklists[t.dataset.checkId] = t.checked;
        persist(); renderPolicy();
        return;
      }
      if (t.matches('[data-score-id]')) {
        if (t.disabled) return;
        state.scoreChecks[t.dataset.scoreId] = t.checked;
        persist(); renderIR();
        return;
      }
      if (t.matches('[data-proj-compare]')) {
        var id = t.dataset.projCompare;
        var ids = (state.compareIds || []).filter(function (x) { return x !== id; });
        if (t.checked) {
          if (ids.length >= 3) { toast('비교는 최대 3개까지 선택할 수 있습니다.'); t.checked = false; }
          else ids.push(id);
        }
        state.compareIds = ids;
        persist(); renderProjects();
        return;
      }
      if (t.id === 'importJson' && t.files && t.files[0]) {
        importJsonFile(t.files[0]);
        t.value = '';
        return;
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && $('guideModal') && !$('guideModal').hidden) closeGuide();
    });

    window.addEventListener('beforeunload', function () { persist(); });
  }

  /* ============================================================
   * 19. 공유 · 서비스워커 · 렌더 총괄
   * ============================================================ */
  function shareApp() {
    var shareData = {
      title: '공실 상가 재생 프로젝트 (Vacancy Regen Studio)',
      text: '공실 상가를 알짜배기 프로젝트로 — 8가지 자금·딜 구조, 업종 8종 비교, 월 20% 역산, 정부 공모 제안서 100점 자가점검까지 무료 오프라인 PWA',
      url: location.href
    };
    if (navigator.share) {
      navigator.share(shareData).then(function () { toast('공유했습니다.'); }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyText(location.href, '공유 링크를 복사했습니다.');
      });
    } else {
      copyText(location.href, '공유 링크를 복사했습니다.');
    }
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* 오프라인 미지원 환경 무시 */ });
    });
  }

  /* ============================================================
     v1.1 · 24시간 상담 · 임시 홀드 · 가계약 체크리스트 · 문서 발송 템플릿 (아이템 25-4)
     ============================================================ */
  var DESK_CHECKS = [
    { id: 'd1', t: '임대차 목적물(호실·면적·주소)과 도면 확인' },
    { id: 'd2', t: '보증금·월세·관리비, 부가세 포함 여부 확인' },
    { id: 'd3', t: '계약기간·입주일·인도일 확인' },
    { id: 'd4', t: '가계약금 금액·지급일·입금 계좌 확인' },
    { id: 'd5', t: '중도금·잔금 일정과 계좌 명의 확인' },
    { id: 'd6', t: '시설 상태·원상복구 범위 확인(사진 남기기)' },
    { id: 'd7', t: '인테리어·간판·영업신고 가능 여부(용도·소방) 확인' },
    { id: 'd8', t: '주차 대수·사용료·배정 방식 확인' },
    { id: 'd9', t: '임대인·임차인 신분증·사업자등록증 사본 확인' },
    { id: 'd10', t: '등기부등본·근저당·가압류 등 권리관계 확인' },
    { id: 'd11', t: '특약사항(렌트프리·월세 조정·갱신) 문서화' },
    { id: 'd12', t: '중개보수·공과금·세금 정산 기준 확인' }
  ];

  function defaultSalesDesk() {
    return {
      rooms: [
        { id: 'r101', name: '101호', pyeong: 22, dep: 2000, rent: 180, status: 'vacant', holdUntil: 0 },
        { id: 'r102', name: '102호', pyeong: 18, dep: 1500, rent: 150, status: 'vacant', holdUntil: 0 },
        { id: 'r201', name: '201호', pyeong: 33, dep: 3000, rent: 250, status: 'vacant', holdUntil: 0 },
        { id: 'r202', name: '202호', pyeong: 33, dep: 3000, rent: 260, status: 'contract', holdUntil: 0 }
      ],
      checklist: {},
      tpl: 'inquiry',
      reply: null
    };
  }
  function desk() {
    if (!state.salesDesk || typeof state.salesDesk !== 'object') state.salesDesk = defaultSalesDesk();
    var d = state.salesDesk;
    if (!Array.isArray(d.rooms)) d.rooms = defaultSalesDesk().rooms;
    if (!d.checklist) d.checklist = {};
    if (!d.tpl) d.tpl = 'inquiry';
    return d;
  }
  function deskExpire() {
    var d = desk(), now = Date.now(), changed = false;
    d.rooms.forEach(function (r) { if (r.status === 'hold' && (!r.holdUntil || r.holdUntil <= now)) { r.status = 'vacant'; r.holdUntil = 0; changed = true; } });
    if (changed) persist();
    return changed;
  }
  function deskRemain(ms) {
    var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60), mm = m % 60;
    return h > 0 ? (h + '시간 ' + mm + '분 남음') : (mm + '분 남음');
  }
  function deskRoomName(id) {
    var r = findById(desk().rooms, id);
    return r ? r.name : '(호실 미선택)';
  }
  function deskRoomLine(r) {
    return r.name + ' · ' + n(r.pyeong) + '평 · 보증금 ' + n(r.dep).toLocaleString('ko-KR') + '만원 / 월세 ' + n(r.rent).toLocaleString('ko-KR') + '만원';
  }
  function deskStatusText(r) {
    if (r.status === 'hold') return '홀드 · ' + deskRemain(r.holdUntil - Date.now());
    if (r.status === 'contract') return '계약 완료';
    return '공실';
  }
  function deskInquiry() {
    return {
      name: ($('deskName') && $('deskName').value || '').trim(),
      contact: ($('deskContact') && $('deskContact').value || '').trim(),
      roomId: ($('deskRoomSel') && $('deskRoomSel').value) || '',
      moveIn: ($('deskMoveIn') && $('deskMoveIn').value) || '',
      msg: ($('deskMsg') && $('deskMsg').value || '').trim(),
      hours: Number($('deskHoldHours') && $('deskHoldHours').value) || 24
    };
  }
  function deskBuildReply() {
    var q = deskInquiry(), d = desk();
    var r = findById(d.rooms, q.roomId) || d.rooms[0] || null;
    var lines = [];
    lines.push('[' + (q.name || '문의자') + '님 24시간 상담 접수 요약]');
    lines.push('· 접수 내용: ' + (q.msg || '(문의 내용 미입력)'));
    lines.push('· 희망 호실: ' + (r ? deskRoomLine(r) + ' · 현재 ' + deskStatusText(r) : '(호실 미선택)'));
    lines.push('· 희망 입주일: ' + (q.moveIn || '미정'));
    lines.push('· 연락처: ' + (q.contact || '미입력'));
    lines.push('');
    lines.push('[안내 답장 문구 — 문자/메신저용]');
    lines.push((q.name ? q.name + '님, ' : '') + '안녕하세요. 문의 감사합니다.');
    lines.push('말씀하신 ' + (r ? r.name + '(' + n(r.pyeong) + '평, 보증금 ' + n(r.dep).toLocaleString('ko-KR') + '만원 / 월세 ' + n(r.rent).toLocaleString('ko-KR') + '만원)' : '호실') + '은 현재 ' + (r ? deskStatusText(r).split(' · ')[0] : '확인 중') + ' 상태입니다.');
    lines.push(q.moveIn ? '희망 입주일(' + q.moveIn + ') 기준으로 일정 확인 후 답변드리겠습니다.' : '희망 입주일을 알려주시면 일정을 확인해 드리겠습니다.');
    lines.push('조건 협의(보증금·월세·렌트프리 등)가 필요하시면 말씀해 주세요. 내방·실측 예약도 가능합니다.');
    lines.push('※ 본 안내는 상담 접수 기준이며, 계약 확정이 아닙니다. 계약 조건·권리관계는 계약 전 반드시 직접 확인합니다.');
    d.reply = { at: new Date().toISOString(), text: lines.join('\n'), roomId: r ? r.id : '' };
    persist();
    return d.reply;
  }
  function deskTemplateText(kind) {
    var d = desk(), q = deskInquiry();
    var r = findById(d.rooms, q.roomId) || d.rooms.filter(function (x) { return x.status === 'vacant'; })[0] || d.rooms[0] || null;
    var L = [];
    if (kind === 'hold') {
      L.push('[임시 홀드 확인 안내]');
      L.push((q.name || '고객') + '님, ' + (r ? r.name : '호실') + '을(를) ' + q.hours + '시간 임시 홀드해 두었습니다.');
      L.push('· 호실: ' + (r ? deskRoomLine(r) : '-'));
      L.push('· 홀드 만료: ' + (r && r.status === 'hold' ? new Date(r.holdUntil).toLocaleString('ko-KR') + ' (' + deskRemain(r.holdUntil - Date.now()) + ')' : '홀드 상태 아님'));
      L.push('');
      L.push('홀드 기간 안에 가계약금 입금 또는 계약 일정을 확정해 주시면 홀드를 연장합니다. 기한 내 연락이 없으면 자동으로 공실로 풀립니다.');
      L.push('※ 임시 홀드는 계약 체결이 아니며, 계약금 입금 전에는 다른 문의가 들어올 수 있습니다.');
    } else if (kind === 'precontract') {
      L.push('[가계약(임시 계약) 안내]');
      L.push((q.name || '고객') + '님, ' + (r ? deskRoomLine(r) : '호실') + ' 조건으로 가계약을 진행합니다.');
      L.push('· 가계약금: (금액 기재) / 입금 계좌: (계좌 기재)');
      L.push('· 본계약 예정일: (일자 기재) · 잔금·인도일: (일자 기재)');
      L.push('· 가계약금은 본계약 체결 시 계약금으로 전환됩니다.');
      L.push('· 특약사항: (렌트프리·월세 조정·원상복구·시설 인도 조건 기재)');
      L.push('');
      L.push('계약 전 확인: 등기부등본(권리관계)·임대인 신분증·시설 상태 사진·용도/소방 확인. 본 안내는 참고 문구이며 최종 조건은 계약서로 확정됩니다.');
    } else if (kind === 'room') {
      L.push('[호실 소개서] ' + (r ? r.name : '호실'));
      L.push(r ? deskRoomLine(r) : '-');
      L.push('· 현재 상태: ' + (r ? deskStatusText(r) : '-'));
      L.push('· 위치·층: (주소·층 기재)');
      L.push('· 추천 업종: (예: 카페·베이커리·미용실 등 — 주변 상권에 맞게 기재)');
      L.push('· 주차: (대수·요금 기재) · 관리비: (금액·포함 항목 기재)');
      L.push('· 시설: (수도·전기 용량·냉난방·화장실·간판 가능 여부 기재)');
      L.push('· 인테리어·원상복구 조건: (내용 기재)');
      L.push('');
      L.push('문의·내방 예약 환영합니다. ※ 상기 조건은 참고용이며 실제 계약 조건과 다를 수 있습니다.');
    } else {
      L.push('[24시간 상담 접수 안내]');
      L.push('문의 접수 감사합니다. 남겨주신 내용을 확인하고 영업시간 기준 순차적으로 답변드립니다.');
      L.push('· 문의자: ' + (q.name || '미입력') + ' · 연락처: ' + (q.contact || '미입력'));
      L.push('· 희망 호실: ' + (r ? deskRoomLine(r) : '(미선택)'));
      L.push('· 희망 입주일: ' + (q.moveIn || '미정'));
      L.push('· 문의 내용: ' + (q.msg || '(미입력)'));
      L.push('');
      L.push('24시간 안내: 아래 12개 항목을 미리 확인해 두시면 상담이 빨라집니다 — 희망 업종·필요 면적·예산(보증금/월세)·입주 시기·주차 필요 대수·시설 요청사항.');
      L.push('※ 접수 안내는 자동 응대가 아니며, 계약 확정·조건 보장이 아닙니다.');
    }
    L.push('');
    L.push('공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 · ' + todayStr());
    return L.join('\n');
  }
  function renderDesk() {
    var host = $('deskRooms'); if (!host) return;
    deskExpire();
    var d = desk();
    var now = Date.now();
    var h = '';
    d.rooms.forEach(function (r) {
      var st = r.status || 'vacant';
      var stText = st === 'hold' ? '⏳ ' + deskStatusText(r) : (st === 'contract' ? '✅ 계약 완료' : '🔵 공실');
      h += '<div class="desk-room ' + st + '" data-room="' + esc(r.id) + '">' +
        '<label><span class="dr-label">호실명</span><input type="text" data-desk-field="name" data-id="' + esc(r.id) + '" value="' + esc(r.name) + '" maxlength="20" aria-label="호실명"></label>' +
        '<label><span class="dr-label">평</span><input type="number" data-desk-field="pyeong" data-id="' + esc(r.id) + '" value="' + esc(r.pyeong) + '" min="0" step="1" aria-label="평수"></label>' +
        '<label><span class="dr-label">보증금(만원)</span><input type="number" data-desk-field="dep" data-id="' + esc(r.id) + '" value="' + esc(r.dep) + '" min="0" step="50" aria-label="보증금 만원"></label>' +
        '<label><span class="dr-label">월세(만원)</span><input type="number" data-desk-field="rent" data-id="' + esc(r.id) + '" value="' + esc(r.rent) + '" min="0" step="5" aria-label="월세 만원"></label>' +
        '<div><span class="dr-label">상태</span><span class="desk-badge ' + st + '">' + esc(stText) + '</span></div>' +
        '<div class="desk-room-actions">' +
        (st === 'vacant' ? '<button type="button" class="btn amber" data-action="desk-hold" data-id="' + esc(r.id) + '">' + ic('lock') + '홀드</button>' : '') +
        (st === 'hold' ? '<button type="button" class="btn outline" data-action="desk-release" data-id="' + esc(r.id) + '">해제</button>' : '') +
        (st !== 'contract' ? '<button type="button" class="btn primary" data-action="desk-contract" data-id="' + esc(r.id) + '">계약</button>' : '<button type="button" class="btn outline" data-action="desk-vacant" data-id="' + esc(r.id) + '">공실로</button>') +
        '<button type="button" class="btn outline" data-action="desk-del-room" data-id="' + esc(r.id) + '" aria-label="호실 삭제">' + ic('trash') + '</button>' +
        '</div></div>';
    });
    if (!d.rooms.length) h = '<div class="note-inline">등록된 호실이 없습니다. <b>호실 추가</b>를 눌러 공실을 등록하세요.</div>';
    host.innerHTML = h;

    /* 호실 선택 드롭다운 */
    var sel = $('deskRoomSel');
    if (sel) {
      var prev = sel.value;
      sel.innerHTML = d.rooms.map(function (r) {
        return '<option value="' + esc(r.id) + '">' + esc(r.name + ' (' + deskStatusText(r).split(' · ')[0] + ', ' + n(r.pyeong) + '평)') + '</option>';
      }).join('');
      if (prev && findById(d.rooms, prev)) sel.value = prev;
    }
    var cVac = d.rooms.filter(function (r) { return (r.status || 'vacant') === 'vacant'; }).length;
    var cHold = d.rooms.filter(function (r) { return r.status === 'hold'; }).length;
    var cCon = d.rooms.filter(function (r) { return r.status === 'contract'; }).length;
    if ($('deskSummary')) $('deskSummary').textContent = '총 ' + d.rooms.length + '호실 · 공실 ' + cVac + ' · 홀드 ' + cHold + ' · 계약 ' + cCon;

    /* 체크리스트 */
    var chk = $('deskChecklist');
    if (chk) {
      var done = 0;
      chk.innerHTML = DESK_CHECKS.map(function (c) {
        var on = !!d.checklist[c.id]; if (on) done++;
        return '<label class="desk-chk' + (on ? ' done' : '') + '"><input type="checkbox" data-desk-chk="' + c.id + '"' + (on ? ' checked' : '') + '><span>' + esc(c.t) + '</span></label>';
      }).join('');
      if ($('deskChkScore')) $('deskChkScore').textContent = done + '/12';
    }

    /* 답장 */
    if ($('deskReply')) {
      $('deskReply').innerHTML = d.reply ? '<div class="desk-card">' + esc(d.reply.text) + '</div>' : '';
    }
    /* 템플릿 */
    var tplOut = $('deskTplOut');
    if (tplOut) tplOut.textContent = deskTemplateText(d.tpl || 'inquiry');
    document.querySelectorAll('.desk-tpl-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.tpl === (d.tpl || 'inquiry')); });
  }
  function deskTplHtml(text) {
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>공실 상가 재생 프로젝트 v1.5 — 문서 발송 템플릿</title>' +
      '<style>@page{size:A4;margin:16mm}*{box-sizing:border-box}body{margin:0;background:#f8fafc;color:#0f172a;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;font-size:11pt;line-height:1.7}' +
      '.sheet{max-width:190mm;margin:0 auto;background:#fff;padding:16mm 15mm 13mm}.top{border-bottom:2px solid #0d9488;padding-bottom:8px;margin-bottom:12px}.top h1{margin:0;font-size:15pt;color:#0f766e}.top .sub{font-size:8.5pt;color:#64748b}' +
      'pre{white-space:pre-wrap;word-break:break-word;font-family:inherit;font-size:10.5pt;line-height:1.75;margin:0}.notice{margin-top:16px;padding:10px 12px;border:1px solid #fde68a;background:#fffbeb;border-radius:8px;font-size:8.8pt;color:#78350f;line-height:1.6}' +
      '.foot{margin-top:14px;padding-top:8px;border-top:1px solid #e2e8f0;font-size:8pt;color:#64748b}@media print{body{background:#fff}.sheet{padding:0}}</style></head><body><div class="sheet">' +
      '<div class="top"><h1>공실 상가 재생 프로젝트 v1.2 · 문서 발송 템플릿</h1><div class="sub">' + esc(todayStr()) + ' · Vacancy Regen Studio</div></div><pre>' + esc(text) + '</pre>' +
      '<div class="notice">참고 문구입니다. 실제 계약 조건·권리관계·본인확인·발송은 대표님이 직접 확인하고 진행하세요. 이 앱은 외부 연동·문자 발송·본인확인(KYC)을 하지 않습니다.</div>' +
      '<div class="foot">공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 · 모든 데이터는 이 브라우저(localStorage)에만 저장됩니다.</div></div></body></html>';
  }
  function deskHoldRoom(id) {
    var d = desk(), r = findById(d.rooms, id); if (!r) return;
    if (r.status === 'contract') { toast('계약 완료 호실은 홀드할 수 없습니다.'); return; }
    var q = deskInquiry();
    r.status = 'hold'; r.holdUntil = Date.now() + (q.hours || 24) * 3600 * 1000;
    persist(); renderDesk();
    toast(r.name + '을(를) ' + (q.hours || 24) + '시간 임시 홀드했습니다 — ' + deskRemain(r.holdUntil - Date.now()));
  }
  function deskAction(act, el) {
    var d = desk();
    var id = el && el.dataset ? el.dataset.id : '';
    if (act === 'desk-add-room') {
      var maxNo = 100;
      d.rooms.forEach(function (r) { var m = String(r.name).match(/(\d+)/); if (m) maxNo = Math.max(maxNo, Number(m[1])); });
      d.rooms.push({ id: 'r' + Date.now().toString(36), name: (maxNo + 1) + '호', pyeong: 20, dep: 1000, rent: 100, status: 'vacant', holdUntil: 0 });
      persist(); renderDesk(); toast('호실을 추가했습니다 — 이름·면적·보증금·월세를 고쳐 주세요.');
    } else if (act === 'desk-hold') { deskHoldRoom(id); }
    else if (act === 'desk-release') { var r1 = findById(d.rooms, id); if (r1) { r1.status = 'vacant'; r1.holdUntil = 0; persist(); renderDesk(); toast(r1.name + ' 홀드를 해제했습니다.'); } }
    else if (act === 'desk-contract') { var r2 = findById(d.rooms, id); if (r2) { r2.status = 'contract'; r2.holdUntil = 0; persist(); renderDesk(); toast(r2.name + '을(를) 계약 완료로 표시했습니다.'); } }
    else if (act === 'desk-vacant') { var r3 = findById(d.rooms, id); if (r3) { r3.status = 'vacant'; r3.holdUntil = 0; persist(); renderDesk(); toast(r3.name + '을(를) 공실로 되돌렸습니다.'); } }
    else if (act === 'desk-del-room') { d.rooms = d.rooms.filter(function (x) { return x.id !== id; }); persist(); renderDesk(); toast('호실을 삭제했습니다.'); }
    else if (act === 'desk-refresh') { deskExpire(); renderDesk(); toast('호실 상태를 새로고침했습니다.'); }
    else if (act === 'desk-hold-sel') { var sel = $('deskRoomSel'); if (sel && sel.value) deskHoldRoom(sel.value); else toast('홀드할 호실을 선택하세요.'); }
    else if (act === 'desk-make-reply') { deskBuildReply(); renderDesk(); toast('상담 요약과 답장 문구를 만들었습니다.'); }
    else if (act === 'desk-tpl') { d.tpl = el.dataset.tpl; persist(); renderDesk(); }
    else if (act === 'desk-tpl-copy') { copyText(deskTemplateText(d.tpl || 'inquiry'), '문서 템플릿 문구를 복사했습니다.'); }
    else if (act === 'desk-tpl-txt') { downloadBlob('\ufeff' + deskTemplateText(d.tpl || 'inquiry'), 'text/plain;charset=utf-8', '공실상가_문서템플릿_' + (d.tpl || 'inquiry') + '_' + todayFile() + '.txt'); toast('TXT 파일을 저장했습니다.'); }
    else if (act === 'desk-tpl-print') { downloadBlob(deskTplHtml(deskTemplateText(d.tpl || 'inquiry')), 'text/html;charset=utf-8', '공실상가_문서템플릿_' + (d.tpl || 'inquiry') + '_' + todayFile() + '.html'); toast('A4 문서 HTML을 저장했습니다 — 열어서 인쇄/PDF 저장하세요.'); }
  }
  function bindDeskEvents() {
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.dataset || !t.dataset.deskField) return;
      var r = findById(desk().rooms, t.dataset.id); if (!r) return;
      var f = t.dataset.deskField;
      r[f] = (f === 'name') ? t.value : (Number(t.value) || 0);
      persist();
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.dataset) return;
      if (t.dataset.deskChk) {
        var d = desk(); d.checklist[t.dataset.deskChk] = t.checked; persist();
        if (t.parentNode) t.parentNode.classList.toggle('done', t.checked);
        var done = 0; DESK_CHECKS.forEach(function (c) { if (d.checklist[c.id]) done++; });
        if ($('deskChkScore')) $('deskChkScore').textContent = done + '/12';
      }
    });
    if (typeof setInterval === 'function') {
      setInterval(function () { if (state.activeTab === 'desk' && deskExpire()) renderDesk(); }, 60000);
    }
  }

  /* ============================================================
   * 19-B. v1.2·v1.3 — 수선 견적·시공 매칭 체크(PaiBox형) · IC 메모(Ellie형)
   * 100% 로컬 계산 · 외부 시공업체/등기/시세 API 미연동
   * ============================================================ */
  function defaultRepair() {
    return { items: {}, area: 20, urgency: 'normal', memo: '', checklist: {} };
  }
  function repair() {
    if (!state.repair || typeof state.repair !== 'object') state.repair = defaultRepair();
    var r = state.repair;
    if (!r.items || typeof r.items !== 'object') r.items = {};
    if (!r.checklist || typeof r.checklist !== 'object') r.checklist = {};
    if (!(Number(r.area) > 0)) r.area = 20;
    if (!r.urgency) r.urgency = 'normal';
    return r;
  }
  function defaultIcMemo() {
    return { name: '', addr: '', dep: '', rent: '', price: '', repair: '', risks: {}, basis: '' };
  }
  function icmemo() {
    if (!state.icmemo || typeof state.icmemo !== 'object') state.icmemo = defaultIcMemo();
    var m = state.icmemo;
    if (!m.risks || typeof m.risks !== 'object') m.risks = {};
    return m;
  }
  function repairUrgency(id) {
    var list = D.REPAIR.urgency;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[1];
  }
  function repairNum(v) {
    var r = Math.round(Number(v) * 10) / 10;
    return (isFinite(r) ? r : 0).toLocaleString('ko-KR');
  }
  function repairRange(a, b) { return repairNum(a) + ' ~ ' + repairNum(b) + '만원'; }
  function repairCalc() {
    var r = repair(), area = Math.max(1, Math.round(Number(r.area) || 1)), u = repairUrgency(r.urgency);
    var rows = [], lo = 0, hi = 0;
    D.REPAIR.items.forEach(function (it) {
      if (!r.items[it.id]) return;
      var qty = it.unit === 'pyeong' ? area : 1;
      var a = it.min * qty * u.lo, b = it.max * qty * u.hi;
      lo += a; hi += b;
      rows.push({ id: it.id, name: it.name, emoji: it.emoji, unit: it.unit, unitLabel: it.unit === 'pyeong' ? '평' : '건', qty: qty, min: it.min, max: it.max, lo: a, hi: b, note: it.note });
    });
    return { rows: rows, lo: lo, hi: hi, area: area, urgency: u, count: rows.length, memo: String(r.memo || '').trim() };
  }
  function repairSummaryText(res) {
    var r = repair(), L = [];
    L.push('[수선 요청 · 개략 견적서] ' + todayStr());
    L.push('· 현장 메모: ' + (res.memo || '미입력'));
    L.push('· 면적: ' + res.area + '평 · 긴급도: ' + res.urgency.label);
    L.push('· 선택 부위(' + res.count + '): ' + (res.rows.length ? res.rows.map(function (x) { return x.name; }).join(', ') : '미선택'));
    L.push('');
    L.push('[참고 단가 범위] (VAT 별도 · 공개 시세 기반 규칙 참고값)');
    if (!res.rows.length) L.push('· 선택한 증상·부위가 없습니다.');
    res.rows.forEach(function (x) {
      L.push('· ' + x.name + ' — ' + x.qty + x.unitLabel + ' × ' + repairNum(x.min) + '~' + repairNum(x.max) + '만원 = ' + repairRange(x.lo, x.hi) + ' / ' + x.note);
    });
    if (res.rows.length) L.push('· 합계(참고): ' + repairRange(res.lo, res.hi) + ' (긴급도 보정 포함)');
    L.push('※ 최소 출동·실측비(약 5~15만원)가 별도로 붙을 수 있습니다.');
    L.push('');
    L.push('[견적 비교 질문지 6종]');
    D.REPAIR.questions.forEach(function (q, i) { L.push((i + 1) + '. ' + q); });
    L.push('');
    L.push('[업체 체크리스트 — 확인한 항목]');
    D.REPAIR.checklist.forEach(function (c) { L.push((r.checklist[c.id] ? '✔ ' : '☐ ') + c.t); });
    L.push('');
    L.push('※ 참고용이며 실제 견적이 아닙니다. 외부 시공업체 실시간 API·자동 배정 미연동 — 업체 선정·계약·지급은 직접 확인하세요.');
    L.push('공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 · ' + todayStr());
    return L.join('\n');
  }
  function repairPrintHtml(text) {
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>공실 상가 재생 프로젝트 v1.5 — 수선 요청 · 개략 견적서</title>' +
      '<style>@page{size:A4;margin:15mm}*{box-sizing:border-box}body{margin:0;background:#f8fafc;color:#0f172a;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;font-size:10.5pt;line-height:1.68}' +
      '.sheet{max-width:190mm;margin:0 auto;background:#fff;padding:15mm 14mm 12mm}.top{border-bottom:2px solid #f59e0b;padding-bottom:7px;margin-bottom:11px}.top h1{margin:0;font-size:15pt;color:#b45309}.top .sub{font-size:8.5pt;color:#64748b}' +
      'pre{white-space:pre-wrap;word-break:break-word;font-family:inherit;font-size:9.8pt;line-height:1.72;margin:0}.notice{margin-top:14px;padding:9px 12px;border:1px solid #fde68a;background:#fffbeb;border-radius:8px;font-size:8.6pt;color:#78350f;line-height:1.6}' +
      '.foot{margin-top:12px;padding-top:7px;border-top:1px solid #e2e8f0;font-size:8pt;color:#64748b}@media print{body{background:#fff}.sheet{padding:0}}</style></head><body><div class="sheet">' +
      '<div class="top"><h1>수선 요청 · 개략 견적서</h1><div class="sub">' + esc(todayStr()) + ' · Vacancy Regen Studio v1.5</div></div><pre>' + esc(text) + '</pre>' +
      '<div class="notice">규칙 기반 참고 단가 범위이며 실제 견적이 아닙니다. 외부 시공업체 실시간 API·자동 배정 미연동 — 업체 선정·계약·지급은 직접 확인하세요.</div>' +
      '<div class="foot">공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 · 모든 데이터는 이 브라우저(localStorage)에만 저장됩니다.</div></div></body></html>';
  }
  function renderRepairResult() {
    var res = repairCalc(), r = repair();
    var done = 0; D.REPAIR.checklist.forEach(function (c) { if (r.checklist[c.id]) done++; });
    if ($('repairChkScore')) $('repairChkScore').textContent = done + '/' + D.REPAIR.checklist.length;
    var host = $('repairResult');
    if (host) {
      if (!res.count) {
        host.innerHTML = '<div class="note-inline" style="margin-top:10px;margin-bottom:0"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-info"></use></svg> <span>위에서 증상·부위를 1개 이상 고르면 <b>참고 단가 범위</b>가 여기에 나옵니다. 면적은 평 단위 항목(조명·도장·바닥·방수·철거)에 적용됩니다.</span></div>';
      } else {
        var h = '<div class="repair-total"><div><span class="pill-note">참고 견적 범위 · VAT 별도</span><div><b>' + repairRange(res.lo, res.hi) + '</b></div><div style="font-size:.72rem;color:#64748b;font-weight:700">면적 ' + res.area + '평 · ' + esc(res.urgency.label) + ' · 선택 ' + res.count + '종</div></div>' +
          '<div style="font-size:.72rem;color:#64748b;font-weight:700;max-width:36ch;line-height:1.5">규칙 기반 참고값입니다. 같은 조건으로 최소 3곳 견적을 받아 비교하세요.</div></div>';
        res.rows.forEach(function (x) {
          h += '<div class="repair-row"><div class="rr-n">' + x.emoji + ' ' + esc(x.name) + '<span class="rr-note">' + esc(x.note) + '</span></div>' +
            '<div class="rr-calc">' + x.qty + x.unitLabel + ' × ' + repairNum(x.min) + '~' + repairNum(x.max) + '만원</div>' +
            '<div class="rr-range">' + repairRange(x.lo, x.hi) + '</div></div>';
        });
        h += '<div class="note-inline" style="margin-top:10px;margin-bottom:0"><svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-info"></use></svg> <span>소규모 공사는 <b>최소 출동·실측비(약 5~15만원)</b>가 별도로 붙을 수 있습니다. 외부 시공업체 실시간 API·자동 배정 미연동.</span></div>';
        host.innerHTML = h;
      }
    }
    if ($('repairOut')) $('repairOut').textContent = repairSummaryText(res);
  }
  function renderRepair() {
    var r = repair();
    var host = $('repairItems');
    if (host) {
      host.innerHTML = D.REPAIR.items.map(function (it) {
        var on = !!r.items[it.id];
        var unitTxt = it.unit === 'pyeong' ? '만원/평' : '만원/건';
        return '<label class="repair-chip' + (on ? ' on' : '') + '"><input type="checkbox" data-repair-item="' + esc(it.id) + '"' + (on ? ' checked' : '') + '><span class="rc-emoji" aria-hidden="true">' + it.emoji + '</span><span class="rc-txt">' + esc(it.name) + '<small>' + repairNum(it.min) + '~' + repairNum(it.max) + unitTxt + '</small></span></label>';
      }).join('');
    }
    var sel = $('repairUrgency');
    if (sel) {
      if (!sel.options.length) sel.innerHTML = D.REPAIR.urgency.map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.label) + '</option>'; }).join('');
      sel.value = r.urgency;
    }
    var area = $('repairArea'); if (area && document.activeElement !== area) area.value = r.area;
    var memo = $('repairMemo'); if (memo && document.activeElement !== memo) memo.value = r.memo || '';
    var chk = $('repairChecklist');
    if (chk) {
      chk.innerHTML = D.REPAIR.checklist.map(function (c) {
        var on = !!r.checklist[c.id];
        return '<label class="repair-chk' + (on ? ' done' : '') + '"><input type="checkbox" data-repair-chk="' + esc(c.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(c.t) + '</span></label>';
      }).join('');
    }
    var q = $('repairQuestions');
    if (q) q.innerHTML = D.REPAIR.questions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    renderRepairResult();
  }
  function repairAction(act, el) {
    var r = repair();
    if (act === 'repair-calc') {
      persist(); renderRepair();
      var res = repairCalc();
      toast(res.count ? ('개략 견적 범위: ' + repairRange(res.lo, res.hi)) : '증상·부위를 1개 이상 선택하세요.');
    } else if (act === 'repair-sample') {
      r.items = { leak: true, paint: true, floor: true }; r.area = 20; r.urgency = 'normal'; r.memo = '101호 주방 천장 누수, 내부 도장·장판 들뜸';
      persist(); renderRepair(); toast('예시 조건을 채웠습니다.');
    } else if (act === 'repair-reset') {
      state.repair = defaultRepair(); persist(); renderRepair(); toast('수선 견적 입력을 초기화했습니다.');
    } else if (act === 'repair-copy') {
      copyText(repairSummaryText(repairCalc()), '수선 견적 요약을 복사했습니다.');
    } else if (act === 'repair-txt') {
      downloadBlob('\ufeff' + repairSummaryText(repairCalc()), 'text/plain;charset=utf-8', '공실상가_수선견적요약_' + todayFile() + '.txt');
      toast('TXT 파일을 저장했습니다.');
    } else if (act === 'repair-print') {
      downloadBlob(repairPrintHtml(repairSummaryText(repairCalc())), 'text/html;charset=utf-8', '공실상가_수선견적요약_' + todayFile() + '.html');
      toast('A4 문서 HTML을 저장했습니다 — 열어서 인쇄/PDF 저장하세요.');
    }
    void el;
  }

  /* ---- IC 메모 (48회차 ③ Fifth Dimension(Ellie)형) ---- */
  function icMemoCalc() {
    var m = icmemo();
    var dep = n(m.dep), rent = n(m.rent), price = n(m.price), rep = n(m.repair);
    var total = price + rep;
    var annual = rent * 12;
    var yieldPct = total > 0 ? (annual / total) * 100 : 0;
    var flags = D.ICMEMO.risks.map(function (x) { return { id: x.id, t: x.t, on: !!m.risks[x.id] }; });
    var riskN = flags.filter(function (x) { return x.on; }).length;
    var level = riskN >= 3 ? 'high' : (riskN >= 1 ? 'mid' : 'low');
    var levelLabel = level === 'high' ? '높음' : (level === 'mid' ? '중간' : '낮음');
    var verdict, vcls;
    if (total <= 0 || rent <= 0) { verdict = '금액 입력 필요'; vcls = 'warn'; }
    else if (level === 'high') { verdict = '근거 보완 후 재심의'; vcls = 'coral'; }
    else if (yieldPct >= 6) { verdict = '긍정 검토 (근거 확인 전제)'; vcls = 'blue'; }
    else if (yieldPct >= 4) { verdict = '보완 검토'; vcls = 'warn'; }
    else { verdict = '재검토'; vcls = 'coral'; }
    var basis = String(m.basis || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    return { name: String(m.name || '').trim(), addr: String(m.addr || '').trim(), dep: dep, rent: rent, price: price, repair: rep, total: total, annual: annual, yieldPct: yieldPct, flags: flags, riskN: riskN, level: level, levelLabel: levelLabel, verdict: verdict, vcls: vcls, basis: basis };
  }
  function icMemoSummaryHtml(res) {
    var dots = res.flags.map(function (f) {
      return '<div class="ic-risk ' + (f.on ? 'high' : 'off') + '"><span class="rl-dot" aria-hidden="true"></span><span><b>' + (f.on ? '위험' : '미해당') + '</b> ' + esc(f.t) + '</span></div>';
    }).join('');
    var verdictText = res.verdict + ' — 단순 임대수익률 ' + fmtPct(res.yieldPct, 1) + ' · 공실 위험 ' + res.levelLabel + '(' + res.riskN + '/5)';
    return '<div class="ic-kpis">' +
      '<div class="ic-kpi"><span>총 투입 (매입가+수선비)</span><b>' + fmtMan(res.total) + '</b><em>매입 ' + fmtMan(res.price) + ' · 수선 ' + fmtMan(res.repair) + '</em></div>' +
      '<div class="ic-kpi"><span>연 임대수익</span><b>' + fmtMan(res.annual) + '</b><em>월세 ' + fmtMan(res.rent) + ' × 12</em></div>' +
      '<div class="ic-kpi"><span>단순 임대수익률</span><b>' + fmtPct(res.yieldPct, 1) + '</b><em>연 임대수익 ÷ 총 투입</em></div>' +
      '<div class="ic-kpi"><span>공실 위험</span><b>' + res.levelLabel + ' (' + res.riskN + '/5)</b><em>체크한 위험 항목 수</em></div>' +
      '</div>' +
      '<div class="ic-verdict ' + res.vcls + '"><b>종합 판단(규칙 기반 참고): ' + esc(verdictText) + '</b></div>' +
      '<div class="ic-risk-list">' + dots + '</div>' +
      '<div class="small" style="font-size:.72rem;color:#64748b;margin-top:8px;line-height:1.55">보증금은 임대인 반환 부채이며 운용수익은 반영하지 않았습니다. 공실·관리비·세금·금융비용도 미반영. 외부 등기·시세 API 미연동 — 입력한 금액·근거 메모만으로 정리한 참고 심의서입니다.</div>';
  }
  function icMemoText(res) {
    var L = [];
    L.push('[투자심의서 (IC 메모) — 1장 요약] ' + todayStr());
    L.push('· 매물: ' + (res.name || '미입력'));
    L.push('· 소재지: ' + (res.addr || '미입력'));
    L.push('· 보증금 ' + fmtMan(res.dep) + ' / 월세 ' + fmtMan(res.rent));
    L.push('');
    L.push('[핵심 수치] (입력값 기준 계산)');
    L.push('· 매입가: ' + fmtMan(res.price));
    L.push('· 예상 수선비: ' + fmtMan(res.repair));
    L.push('· 총 투입(매입가+수선비): ' + fmtMan(res.total));
    L.push('· 연 임대수익(월세×12): ' + fmtMan(res.annual));
    L.push('· 단순 임대수익률: ' + fmtPct(res.yieldPct, 1) + ' (연 임대수익 ÷ 총 투입)');
    L.push('※ 보증금은 임대인 반환 부채 — 운용수익 미포함. 공실·관리비·세금·금융비용 미반영.');
    L.push('');
    L.push('[리스크 신호등 — 공실 위험 5항목] · ' + res.levelLabel + ' (' + res.riskN + '/5)');
    res.flags.forEach(function (f) { L.push((f.on ? '🔴 위험 — ' : '🟢 미해당(직접 확인) — ') + f.t); });
    L.push('');
    L.push('[근거 인용]');
    if (!res.basis.length) L.push('· 입력된 근거 메모가 없습니다 — 근거 메모를 1줄 이상 적어 주세요.');
    res.basis.forEach(function (b, i) { L.push((i + 1) + ') “' + b + '”'); });
    L.push('');
    L.push('[종합 판단 — 규칙 기반 참고]');
    L.push('· ' + res.verdict + ' — 단순 임대수익률 ' + fmtPct(res.yieldPct, 1) + ' · 공실 위험 ' + res.levelLabel + ' (' + res.riskN + '/5)');
    L.push('· 참고: 입력값과 체크 항목만으로 정리한 규칙 기반 문서이며 투자 권유·감정평가가 아닙니다. 외부 등기·시세 API 미연동 — 등기부등본·실거래가·현장 실사로 직접 확인하세요.');
    L.push('공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 · ' + todayStr());
    return L.join('\n');
  }
  function icMemoPrintHtml(text) {
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>공실 상가 재생 프로젝트 v1.5 — 투자심의서(IC 메모) 1장</title>' +
      '<style>@page{size:A4;margin:13mm}*{box-sizing:border-box}body{margin:0;background:#f8fafc;color:#0f172a;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;font-size:9.6pt;line-height:1.62}' +
      '.sheet{max-width:190mm;margin:0 auto;background:#fff;padding:13mm 13mm 10mm}.top{border-bottom:2px solid #4f46e5;padding-bottom:6px;margin-bottom:9px}.top h1{margin:0;font-size:15pt;color:#3730a3}.top .sub{font-size:8.2pt;color:#64748b}' +
      'pre{white-space:pre-wrap;word-break:break-word;font-family:inherit;font-size:8.8pt;line-height:1.6;margin:0}.notice{margin-top:10px;padding:8px 11px;border:1px solid #c7d2fe;background:#eef2ff;border-radius:8px;font-size:8pt;color:#3730a3;line-height:1.55}' +
      '.foot{margin-top:9px;padding-top:6px;border-top:1px solid #e2e8f0;font-size:7.6pt;color:#64748b}@media print{body{background:#fff}.sheet{padding:0}}</style></head><body><div class="sheet">' +
      '<div class="top"><h1>투자심의서 (IC 메모) — 1장 요약</h1><div class="sub">' + esc(todayStr()) + ' · Vacancy Regen Studio v1.5</div></div><pre>' + esc(text) + '</pre>' +
      '<div class="notice">입력한 금액·근거 메모만으로 정리한 규칙 기반 참고 심의서이며 투자 권유·감정평가가 아닙니다. 외부 등기·시세 API 미연동 — 등기부등본·실거래가·현장 실사로 직접 확인하세요.</div>' +
      '<div class="foot">공실 상가 재생 프로젝트 (Vacancy Regen Studio) v1.5 · 모든 데이터는 이 브라우저(localStorage)에만 저장됩니다.</div></div></body></html>';
  }
  function renderIcMemoOut() {
    var res = icMemoCalc();
    if ($('icSummary')) $('icSummary').innerHTML = icMemoSummaryHtml(res);
    if ($('icOut')) $('icOut').textContent = icMemoText(res);
  }
  function renderIcMemo() {
    var m = icmemo();
    [['icName', 'name'], ['icAddr', 'addr'], ['icDep', 'dep'], ['icRent', 'rent'], ['icPrice', 'price'], ['icRepair', 'repair']].forEach(function (p) {
      var el = $(p[0]); if (el && document.activeElement !== el) el.value = m[p[1]] == null ? '' : m[p[1]];
    });
    var b = $('icBasis'); if (b && document.activeElement !== b) b.value = m.basis || '';
    var host = $('icRisks');
    if (host) {
      host.innerHTML = D.ICMEMO.risks.map(function (x) {
        var on = !!m.risks[x.id];
        return '<label class="repair-chk risk' + (on ? ' on' : '') + '"><input type="checkbox" data-ic-risk="' + esc(x.id) + '"' + (on ? ' checked' : '') + '><span class="rl-dot" aria-hidden="true"></span><span>' + esc(x.t) + '</span></label>';
      }).join('');
    }
    renderIcMemoOut();
  }
  function icMemoAction(act, el) {
    var m = icmemo();
    if (act === 'ic-calc') {
      persist(); renderIcMemo();
      var res = icMemoCalc();
      toast('IC 메모를 만들었습니다 — ' + res.verdict);
    } else if (act === 'ic-sample') {
      m.name = '흥해읍 ○○상가 101호 (예시)'; m.addr = '경북 포항시 북구 흥해읍 ○○리 (예시)';
      m.dep = 2000; m.rent = 150; m.price = 35000; m.repair = 1800;
      m.risks = { rk2: true, rk3: true };
      m.basis = '주변 빈 점포 2곳 (2026-12 현장 확인)\n인근 유사 매물 시세 3.2억~3.6억 (중개사 시세 메모)\n보증금 2천·월세 150만원 시세 확인';
      persist(); renderIcMemo(); toast('예시 매물을 채웠습니다.');
    } else if (act === 'ic-reset') {
      state.icmemo = defaultIcMemo(); persist(); renderIcMemo(); toast('IC 메모 입력을 초기화했습니다.');
    } else if (act === 'ic-copy') {
      copyText(icMemoText(icMemoCalc()), 'IC 메모를 복사했습니다.');
    } else if (act === 'ic-txt') {
      downloadBlob('\ufeff' + icMemoText(icMemoCalc()), 'text/plain;charset=utf-8', '공실상가_IC메모_' + todayFile() + '.txt');
      toast('TXT 파일을 저장했습니다.');
    } else if (act === 'ic-print') {
      downloadBlob(icMemoPrintHtml(icMemoText(icMemoCalc())), 'text/html;charset=utf-8', '공실상가_IC메모_' + todayFile() + '.html');
      toast('A4 문서 HTML을 저장했습니다 — 열어서 인쇄/PDF 저장하세요.');
    }
    void el;
  }
  function bindRepairEvents() {
    document.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.dataset) return;
      if (t.dataset.repairItem) { repair().items[t.dataset.repairItem] = t.checked; persist(); renderRepair(); return; }
      if (t.dataset.repairChk) { repair().checklist[t.dataset.repairChk] = t.checked; persist(); renderRepair(); return; }
      if (t.id === 'repairUrgency') { repair().urgency = t.value; persist(); renderRepair(); return; }
      if (t.dataset.icRisk) { icmemo().risks[t.dataset.icRisk] = t.checked; persist(); renderIcMemo(); return; }
    });
    document.addEventListener('input', function (e) {
      var t = e.target; if (!t || !t.id) return;
      if (t.id === 'repairArea') { repair().area = Number(t.value) || 0; persist(); renderRepairResult(); return; }
      if (t.id === 'repairMemo') { repair().memo = t.value; persist(); renderRepairResult(); return; }
      var map = { icName: 'name', icAddr: 'addr', icDep: 'dep', icRent: 'rent', icPrice: 'price', icRepair: 'repair', icBasis: 'basis' };
      if (map[t.id]) { icmemo()[map[t.id]] = t.value; persist(); renderIcMemoOut(); }
    });
  }

  function renderActive() {
    renderQuickbar();
    var tab = state.activeTab || 'dashboard';
    if (tab === 'dashboard') renderDashboard();
    else if (tab === 'property') renderProperty();
    else if (tab === 'compare') renderCompare();
    else if (tab === 'target20') renderTarget20();
    else if (tab === 'funding') renderFunding();
    else if (tab === 'policy') renderPolicy();
    else if (tab === 'vacancy') renderVacancy();
    else if (tab === 'desk') renderDesk();
    else if (tab === 'repair') renderRepair();
    else if (tab === 'icmemo') renderIcMemo();
    else if (tab === 'ir') renderIR();
    else if (tab === 'playbook') renderPlaybook();
    else if (tab === 'comparecat') renderCompareCat();
    else if (tab === 'projects') renderProjects();
    else if (tab === 'imcheck') { if (window.GR_IMDESK) window.GR_IMDESK.render(); }
    else if (tab === 'permit') { if (window.GR_PERMIT) window.GR_PERMIT.render(); }
  }

  function init() {
    loadStore();
    syncGuide();
    applyFont(state.settings && state.settings.fontScale ? 1 : 0);
    syncInputs();
    /* 탭 초기화 */
    var tab = state.activeTab || 'dashboard';
    document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.dataset.panel === tab); });
    document.querySelectorAll('#tabbar .tab-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === tab); });
    bindEvents();
    bindDeskEvents();
    bindRepairEvents();
    renderActive();
    var btn = $('btnShare'); if (btn) btn.addEventListener('click', shareApp);
    registerSW();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
