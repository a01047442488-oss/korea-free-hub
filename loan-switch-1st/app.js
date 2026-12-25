/* ============================================================
   대환설계 1번지 (LoanSwitch Lab 1st) v1.0 — 앱 로직
   외부 라이브러리 0 · 모든 계산은 브라우저 안에서만
   localStorage 키: ls1_sim_v1, ls1_diag_v1, ls1_docs_v1, ls1_guard_v1, ls1_report_v1
   ============================================================ */
(function () {
  'use strict';

  var D = window.LS1;
  if (!D) return;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : (d || 0); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function nf(n) { return Math.round(isFinite(n) ? n : 0).toLocaleString('ko-KR'); }
  function won(n) { var neg = n < 0; return (neg ? '-' : '') + nf(Math.abs(n)) + '원'; }
  function fmtShort(v) {
    v = Math.abs(v);
    if (v >= 100000000) { var e = v / 100000000; return (Math.round(e * 10) / 10).toString().replace(/\.0$/, '') + '억'; }
    if (v >= 10000) return nf(Math.round(v / 10000)) + '만';
    return nf(Math.round(v));
  }
  function lsGet(k) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ============================================================
     탭 전환
     ============================================================ */
  var TAB_NAMES = ['home', 'sim', 'diag', 'docs', 'report', 'guard', 'info'];
  function showTab(name) {
    if (TAB_NAMES.indexOf(name) === -1) name = 'home';
    $$('.tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-' + name); });
    try { history.replaceState(null, '', '#' + name); } catch (e) {}
    window.scrollTo(0, 0);
  }
  $$('.tab-btn').forEach(function (b) { b.addEventListener('click', function () { showTab(b.getAttribute('data-tab')); }); });
  document.addEventListener('click', function (e) {
    var go = e.target.closest ? e.target.closest('[data-go]') : null;
    if (go) { e.preventDefault(); showTab(go.getAttribute('data-go')); }
  });
  var brandLink = $('.brand');
  if (brandLink) brandLink.addEventListener('click', function (e) { e.preventDefault(); showTab('home'); });
  var mback = $('#mb-back');

  /* ============================================================
     복사·인쇄 유틸
     ============================================================ */
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      toast(ok ? (okMsg || '복사했습니다.') : '복사가 차단되었습니다. 직접 선택해 복사해 주세요.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다.'); }, fallback);
    } else fallback();
  }
  function htmlToText(html) {
    var d = document.createElement('div'); d.innerHTML = html;
    d.querySelectorAll('br').forEach(function (b) { b.replaceWith('\n'); });
    d.querySelectorAll('tr').forEach(function (tr) {
      var cells = Array.prototype.map.call(tr.children, function (c) { return c.textContent.trim(); });
      tr.replaceWith(document.createTextNode(cells.join(' | ') + '\n'));
    });
    d.querySelectorAll('h4,p,li,div').forEach(function (el) { if (el.children.length === 0) el.appendChild(document.createTextNode('\n')); });
    return (d.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  }
  function printHtml(innerHtml) {
    var ps = $('#printSheet'); if (!ps) return;
    ps.innerHTML = '<div class="report-paper">' + innerHtml + '</div>';
    setTimeout(function () { window.print(); }, 60);
  }

  /* ============================================================
     홈 · 안내 탭 정적 렌더
     ============================================================ */
  function renderHome() {
    var kg = $('#kpiGrid');
    if (kg) kg.innerHTML = D.kpis.map(function (k) {
      return '<article class="kpi tone-' + k.tone + '">' +
        '<div class="kpi-top"><span class="ico-bubble tone-' + k.tone + '"><svg class="ico" aria-hidden="true"><use href="#' + k.icon + '"></use></svg></span>' +
        '<span class="kpi-badge">' + esc(k.badge) + '</span></div>' +
        '<div class="kpi-value">' + esc(k.value) + '<small>' + esc(k.unit) + '</small></div>' +
        '<div class="kpi-label">' + esc(k.label) + '</div>' +
        '<p class="kpi-desc">' + esc(k.desc) + '</p></article>';
    }).join('');

    var mg = $('#moreChanges');
    if (mg) mg.innerHTML = D.moreChanges.map(function (m) {
      return '<div class="more-item"><b>' + esc(m.value) + '</b><span>' + esc(m.label) + '</span><small>' + esc(m.desc) + '</small></div>';
    }).join('');
  }

  function renderInfo() {
    var bt = $('#benchTable tbody');
    if (bt) bt.innerHTML = D.benchmarks.map(function (b) {
      return '<tr><td>' + b.no + '</td><td>' + esc(b.region) + '</td><td>' + esc(b.type) + '</td><td>' + esc(b.ex) + '</td><td>' + esc(b.feature) + '</td><td>' + esc(b.strength) + '</td><td>' + esc(b.limit) + '</td><td>' + esc(b.ours) + '</td></tr>';
    }).join('');

    var fq = $('#faqList');
    if (fq) fq.innerHTML = D.faqs.map(function (f) {
      return '<details class="faq-item"><summary>' + esc(f.q) + '</summary><div class="faq-a">' + esc(f.a) + '</div></details>';
    }).join('');

    var ll = $('#legalList');
    if (ll) ll.innerHTML = D.legal.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    var sl = $('#sourceList');
    if (sl) sl.innerHTML = D.sources.map(function (s) {
      return '<li>' + esc(s.t) + ' <a href="' + esc(s.u) + '" target="_blank" rel="noopener noreferrer">' + esc(s.u) + '</a></li>';
    }).join('');

    var tl = $('#timeline');
    if (tl) tl.innerHTML = D.timeline.map(function (t) {
      return '<div class="tl-item"><div class="tl-day"><span>' + esc(t.day) + '</span></div><div class="tl-rail"><span class="tl-dot"></span></div>' +
        '<div class="tl-body"><b>' + esc(t.title) + '</b><p>' + esc(t.desc) + '</p></div></div>';
    }).join('');

    var gf = $('#guardFacts');
    if (gf) gf.innerHTML = D.guardFacts.map(function (f) {
      return '<div class="fact-card"><span class="ico-bubble tone-teal"><svg class="ico" aria-hidden="true"><use href="#' + f.icon + '"></use></svg></span><b>' + esc(f.t) + '</b><p>' + esc(f.d) + '</p></div>';
    }).join('');
    var gok = $('#guardCompareOk'), gbad = $('#guardCompareBad');
    if (gok) gok.innerHTML = D.guardCompare.ok.map(function (t) { return '<li><svg class="ico" aria-hidden="true"><use href="#ic-check"></use></svg><span>' + esc(t) + '</span></li>'; }).join('');
    if (gbad) gbad.innerHTML = D.guardCompare.bad.map(function (t) { return '<li><svg class="ico" aria-hidden="true"><use href="#ic-warn"></use></svg><span>' + esc(t) + '</span></li>'; }).join('');
  }

  /* ============================================================
     상환 계산 엔진
     ============================================================ */
  function zero($n) { var a = []; for (var i = 0; i <= $n; i++) a.push(0); return a; }

  /* amort(P, annualRate%, months, method, graceMonths, H) → {ints, pays, total} */
  function amort(P, annualRate, months, method, grace, H) {
    var ints = zero(H), pays = zero(H);
    P = Math.max(0, P); months = Math.max(1, Math.round(months)); grace = clamp(Math.round(grace || 0), 0, months - 1);
    var r = Math.max(0, annualRate) / 100 / 12;
    var bal = P, repayN = months - grace;
    var pmt = 0;
    if (method === 'annuity') pmt = r > 0 ? P * r / (1 - Math.pow(1 + r, -months)) : P / months;
    for (var m = 1; m <= H; m++) {
      if (bal <= 0.01) break;
      var it = bal * r, p = 0;
      if (m <= grace) { p = 0; }
      else if (method === 'bullet') { p = (m === months) ? bal : 0; }
      else if (method === 'principal') { p = P / repayN; }
      else { p = pmt - it; }
      if (p < 0) p = 0;
      if (p > bal) p = bal;
      pays[m] = p + it; ints[m] = it; bal -= p;
    }
    var total = 0; for (var i = 1; i <= H; i++) total += ints[i];
    return { ints: ints, pays: pays, total: total };
  }

  function newLoanParams(termMode, loanMonths) {
    if (termMode === '120g') return { months: 120, grace: 24 };
    if (termMode === '120') return { months: 120, grace: 0 };
    var mm = clamp(Math.round(loanMonths), 1, 480);
    return { months: mm, grace: 0 };
  }

  function simulate(sim) {
    var H = 120;
    var newRate = num(sim.newRate, 4.5); if (newRate <= 0) newRate = 4.5;
    var cap = Math.max(0, num(sim.cap, 50000000));
    var extra = Math.max(0, num(sim.extraCost, 0));
    var termMode = sim.termMode || '120g';

    var loans = (sim.loans || []).slice(0, 5).map(function (l) {
      return {
        name: (l.name || '대출').toString().slice(0, 30),
        balance: Math.max(0, num(l.balance, 0)),
        rate: clamp(num(l.rate, 0), 0, 100),
        months: clamp(Math.round(num(l.months, 12)), 1, 480),
        method: (l.method === 'principal' || l.method === 'bullet') ? l.method : 'annuity',
        fee: clamp(num(l.fee, 0), 0, 10),
        kind: l.kind || 'normal'
      };
    });

    /* 전환 한도 배분: 전환 금리보다 높은 대출을 금리 높은 순으로 */
    var order = loans.map(function (l, i) { return i; }).filter(function (i) { return loans[i].balance > 0 && loans[i].rate > newRate + 0.05; })
      .sort(function (a, b) { return loans[b].rate - loans[a].rate; });
    var conv = loans.map(function () { return 0; });
    var remainCap = cap;
    order.forEach(function (i) { var c = Math.min(loans[i].balance, remainCap); conv[i] = c; remainCap -= c; });

    var oldInt = zero(H), newInt = zero(H), oldPay = zero(H), newPay = zero(H);
    var per = [];
    var totalBalance = 0, totalConverted = 0, totalFee = 0;
    var capLimited = false, belowList = [];

    loans.forEach(function (l, i) {
      totalBalance += l.balance;
      var c = conv[i];
      if (c < l.balance && l.balance > 0) {
        if (l.rate > newRate + 0.05) capLimited = true; else belowList.push(l.name);
      }
      var oldS = amort(l.balance, l.rate, l.months, l.method, 0, H);
      var restBal = l.balance - c;
      var restS = restBal > 0 ? amort(restBal, l.rate, l.months, l.method, 0, H) : null;
      var np = newLoanParams(termMode, l.months);
      var newS = c > 0 ? amort(c, newRate, np.months, 'principal', np.grace, H) : null;
      var fee = c * l.fee / 100;
      totalConverted += c; totalFee += fee;

      var li = zero(H), lp = zero(H);
      for (var m = 1; m <= H; m++) {
        li[m] = (oldS.ints[m]) - ((newS ? newS.ints[m] : 0) + (restS ? restS.ints[m] : 0));
        lp[m] = (oldS.pays[m]) - ((newS ? newS.pays[m] : 0) + (restS ? restS.pays[m] : 0));
        oldInt[m] += oldS.ints[m]; newInt[m] += (newS ? newS.ints[m] : 0) + (restS ? restS.ints[m] : 0);
        oldPay[m] += oldS.pays[m]; newPay[m] += (newS ? newS.pays[m] : 0) + (restS ? restS.pays[m] : 0);
      }
      var oldSum = 0, newSum = 0;
      for (var k = 1; k <= H; k++) { oldSum += oldS.ints[k]; newSum += (newS ? newS.ints[k] : 0) + (restS ? restS.ints[k] : 0); }
      per.push({
        name: l.name, balance: l.balance, converted: c, rate: l.rate, months: l.months, method: l.method, kind: l.kind,
        feeRate: l.fee, fee: fee, oldInt: oldSum, newInt: newSum, intSave: oldSum - newSum,
        oldPayArr: oldS.pays, newPayArr: (function () { var a = zero(H); for (var m = 1; m <= H; m++) a[m] = (newS ? newS.pays[m] : 0) + (restS ? restS.pays[m] : 0); return a; })()
      });
    });

    totalFee += extra;
    var oldTotalInt = 0, newTotalInt = 0;
    for (var m = 1; m <= H; m++) { oldTotalInt += oldInt[m]; newTotalInt += newInt[m]; }
    var interestSave = oldTotalInt - newTotalInt;
    var netSave = interestSave - totalFee;

    /* 손익분기: 누적 이자 절감이 전환비용 이상이 되는 첫 달 */
    var payback = null, cum = 0;
    var cumArr = [0];
    for (var mm = 1; mm <= H; mm++) {
      cum += (oldInt[mm] - newInt[mm]);
      cumArr.push(cum);
      if (payback === null && cum >= totalFee) payback = mm;
    }
    if (totalFee <= 0) payback = 0;

    var npGlobal = newLoanParams(termMode, 0);
    var grace = npGlobal.grace;
    var rep = grace > 0 ? grace + 1 : 1;
    if (rep > H) rep = H;
    var oldPayRep = oldPay[rep], newPayRep = newPay[rep];
    var monthlySave = oldPayRep - newPayRep;

    /* 가산금리 인하 효과 (별도 · 전환 손익과 중복 합산하지 않음) */
    var cutWeak = 0, cutEmg = 0;
    loans.forEach(function (l) {
      if (l.kind === 'weak') cutWeak += l.balance * 0.01;
      else if (l.kind === 'emergency') cutEmg += l.balance * 0.005;
    });

    return {
      H: H, newRate: newRate, cap: cap, extra: extra, termMode: termMode, grace: grace, rep: rep,
      loans: loans, per: per, totalBalance: totalBalance, totalConverted: totalConverted, totalFee: totalFee,
      oldTotalInt: oldTotalInt, newTotalInt: newTotalInt, interestSave: interestSave, netSave: netSave,
      payback: payback, cumArr: cumArr, oldPayRep: oldPayRep, newPayRep: newPayRep, monthlySave: monthlySave,
      oldPay1: oldPay[1], newPay1: newPay[1], oldInt1: oldInt[1], newInt1: newInt[1],
      cutWeak: cutWeak, cutEmg: cutEmg, capLimited: capLimited, belowList: belowList,
      oldInt: oldInt, newInt: newInt
    };
  }

  /* ============================================================
     대환 시뮬레이터
     ============================================================ */
  var SIM_KEY = 'ls1_sim_v1';
  var sim = loadSim();
  var lastSimResult = null;

  function defaultSim() { return JSON.parse(JSON.stringify(D.simDefault)); }
  function loadSim() {
    var o = lsGet(SIM_KEY);
    return normalizeSim(o || defaultSim());
  }
  function normalizeSim(o) {
    var sim = {
      newRate: num(o.newRate, 4.5), termMode: (o.termMode === '120' || o.termMode === 'same' || o.termMode === '120g') ? o.termMode : '120g',
      cap: num(o.cap, 50000000), extraCost: num(o.extraCost, 0), loans: []
    };
    (Array.isArray(o.loans) ? o.loans : []).slice(0, 5).forEach(function (l) {
      sim.loans.push({
        name: (l && l.name ? String(l.name) : '대출').slice(0, 30),
        balance: Math.max(0, num(l && l.balance, 0)), rate: clamp(num(l && l.rate, 0), 0, 100),
        months: clamp(Math.round(num(l && l.months, 12)), 1, 480),
        method: (l && (l.method === 'principal' || l.method === 'bullet')) ? l.method : 'annuity',
        fee: clamp(num(l && l.fee, 0), 0, 10), kind: (l && l.kind) || 'normal'
      });
    });
    if (!sim.loans.length) sim.loans = defaultSim().loans;
    if (sim.cap === 0 && o.cap === undefined) sim.cap = 50000000;
    return sim;
  }
  function saveSim() { lsSet(SIM_KEY, sim); }

  function syncSimControls() {
    var nr = $('#simNewRate'), cap = $('#simCap'), ex = $('#simExtra');
    if (nr) nr.value = sim.newRate;
    if (cap) cap.value = Math.round(sim.cap / 10000);
    if (ex) ex.value = Math.round(sim.extraCost / 10000);
    $$('#simTermSeg .seg-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-term') === sim.termMode); });
  }

  function renderLoans() {
    var box = $('#loanList'); if (!box) return;
    box.innerHTML = sim.loans.map(function (l, i) {
      var mk = function (v) { return (D.methods.map(function (m) { return '<option value="' + m.v + '"' + (m.v === v ? ' selected' : '') + '>' + m.t + '</option>'; })).join(''); };
      var kk = function (v) { return (D.loanKinds.map(function (m) { return '<option value="' + m.v + '"' + (m.v === v ? ' selected' : '') + '>' + m.t + '</option>'; })).join(''); };
      return '<div class="loan-row" data-i="' + i + '">' +
        '<div class="loan-head"><span class="loan-no"><i>' + (i + 1) + '</i>대출 ' + (i + 1) + '</span>' +
        (sim.loans.length > 1 ? '<button class="loan-remove" type="button" data-remove="' + i + '">삭제</button>' : '') + '</div>' +
        '<div class="loan-grid">' +
        '<div class="field"><label>대출명</label><input class="input" type="text" maxlength="30" data-k="name" value="' + esc(l.name) + '" autocomplete="off"></div>' +
        '<div class="field"><label>잔액(만원)</label><input class="input" type="number" inputmode="numeric" min="0" step="10" data-k="balance" value="' + Math.round(l.balance / 10000) + '"></div>' +
        '<div class="field"><label>현재 금리(%)</label><input class="input" type="number" inputmode="decimal" min="0" max="100" step="0.1" data-k="rate" value="' + l.rate + '"></div>' +
        '<div class="field"><label>잔여 기간(개월)</label><input class="input" type="number" inputmode="numeric" min="1" max="480" step="1" data-k="months" value="' + l.months + '"></div>' +
        '<div class="field"><label>상환 방식</label><select class="input" data-k="method">' + mk(l.method) + '</select></div>' +
        '<div class="field"><label>중도상환수수료율(%)</label><input class="input" type="number" inputmode="decimal" min="0" max="10" step="0.1" data-k="fee" value="' + l.fee + '"></div>' +
        '<div class="field"><label>자금 유형</label><select class="input" data-k="kind">' + kk(l.kind) + '</select></div>' +
        '</div></div>';
    }).join('');
    var badge = $('#loanCountBadge');
    if (badge) badge.textContent = sim.loans.length + ' / 5건';
    var addBtn = $('#btnAddLoan');
    if (addBtn) addBtn.disabled = sim.loans.length >= 5;
  }

  function renderSim() {
    var r = lastSimResult = simulate(sim);

    var set = function (id, txt) { var el = $(id); if (el) el.textContent = txt; };
    set('#simMonthlyWhen', r.grace > 0 ? '(거치 후 25개월 차)' : '(1개월 차)');
    set('#simMonthlySave', won(r.monthlySave));
    set('#simMonthlySub', '기존 ' + won(r.oldPayRep) + ' → 전환 후 ' + won(r.newPayRep));
    var ms = $('#simMonthlySave'); if (ms) ms.classList.toggle('neg', r.monthlySave < 0);
    set('#simInterestSave', won(r.interestSave));
    var is = $('#simInterestSave'); if (is) is.classList.toggle('neg', r.interestSave < 0);
    set('#simInterestSub', '기존 ' + won(r.oldTotalInt) + ' → 전환 후 ' + won(r.newTotalInt));

    if (r.payback === null) {
      set('#simPayback', '회수 불가');
      set('#simPaybackSub', '중도상환수수료 ' + won(r.totalFee) + ' — 10년 내 이자 절감으로 회수되지 않습니다');
    } else if (r.payback === 0) {
      set('#simPayback', '즉시');
      set('#simPaybackSub', '중도상환수수료 없음 — 첫 달부터 절감');
    } else {
      set('#simPayback', r.payback + '개월');
      set('#simPaybackSub', '중도상환수수료 ' + won(r.totalFee) + '을 이자 절감으로 회수하는 기간');
    }

    set('#simConverted', won(r.totalConverted));
    set('#simConvertedSub', '총 잔액 ' + won(r.totalBalance) + (r.totalConverted > 0 ? ' 중 ' + Math.round(r.totalConverted / r.totalBalance * 100) + '% 전환' : '') + (r.capLimited ? ' · 한도 초과분은 기존 조건 유지 가정' : ''));
    set('#simFee', won(r.totalFee));
    set('#simNetSave', won(r.netSave));
    var ns = $('#simNetSave'); if (ns) ns.classList.toggle('neg', r.netSave < 0);
    set('#simNetSub', '10년 이자 절감 ' + won(r.interestSave) + ' − 전환비용 ' + won(r.totalFee));

    /* 경고 박스 */
    var warnEl = $('#simWarn'); var warns = [];
    if (r.totalConverted <= 0) warns.push('전환 대상 대출이 없습니다. 현재 금리가 전환 금리(' + r.newRate + '%)보다 높은 대출만 전환 이득이 있습니다. 연 7% 이상 고금리 대출을 입력해 보세요.');
    if (r.totalConverted > 0 && r.netSave <= 0) warns.push('전환비용(' + won(r.totalFee) + ')이 10년 이자 절감액(' + won(r.interestSave) + ')보다 커서 순절감이 없습니다. 중도상환수수료율·잔여기간·전환 기간을 다시 확인하세요.');
    if (r.payback === null && r.totalConverted > 0) warns.push('손익분기(수수료 회수)가 10년 안에 오지 않습니다. 대환을 서두르지 말고 대안을 비교하세요.');
    if (r.belowList.length) warns.push('전환 금리보다 낮은 금리라 전환 대상에서 제외한 대출: ' + r.belowList.join(', '));
    if (warnEl) {
      if (warns.length) { warnEl.hidden = false; warnEl.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#ic-warn"></use></svg><div>' + warns.map(esc).join('<br>') + '</div>'; }
      else { warnEl.hidden = true; warnEl.innerHTML = ''; }
    }

    /* 거치 안내 */
    var gi = $('#simGraceInfo');
    if (gi) {
      var html = '';
      if (r.grace > 0) {
        html = '<svg class="ico" aria-hidden="true"><use href="#ic-clock"></use></svg><div><b>' + r.grace + '개월 거치 기간에는 원금 상환 없이 이자만 냅니다.</b> ' +
          '거치 중 1개월 차 월 부담: 기존 ' + won(r.oldPay1) + ' → 전환 후 ' + won(r.newPay1) + '. ' +
          r.grace + '개월 차 이후 원금균등분할로 ' + won(r.newPayRep) + ' 수준(기존 ' + won(r.oldPayRep) + '). ' +
          '120개월 동안 이자 합계는 기존 ' + won(r.oldTotalInt) + ' → 전환 후 ' + won(r.newTotalInt) + '입니다.</div>';
      } else {
        html = '<svg class="ico" aria-hidden="true"><use href="#ic-info"></use></svg><div><b>비거치 ' + (r.termMode === 'same' ? '잔여기간 유지' : '10년 원금균등분할') + ' 기준입니다.</b> ' +
          '1개월 차 월 부담: 기존 ' + won(r.oldPay1) + ' → 전환 후 ' + won(r.newPay1) + '. ' +
          '120개월 동안 이자 합계는 기존 ' + won(r.oldTotalInt) + ' → 전환 후 ' + won(r.newTotalInt) + '입니다.</div>';
      }
      gi.innerHTML = html;
    }

    /* 대출별 표 */
    var tb = $('#simLoanTable tbody');
    if (tb) {
      if (!r.per.length) tb.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--muted);">입력된 대출이 없습니다.</td></tr>';
      else tb.innerHTML = r.per.map(function (p) {
        var monthlyNew = p.newPayArr[r.rep], monthlyOld = p.oldPayArr[r.rep];
        var monthlySave = monthlyOld - monthlyNew;
        var convTxt = p.converted > 0 ? nf(Math.round(p.converted / 10000)) + '만원' : '—';
        return '<tr><td>' + esc(p.name) + (p.converted <= 0 ? ' <span class="badge gray">전환 제외</span>' : '') + '</td>' +
          '<td>' + nf(Math.round(p.balance / 10000)) + '만원</td><td>' + convTxt + '</td>' +
          '<td>' + p.rate + '%</td><td class="big">' + won(monthlyNew) + '</td><td class="big">' + won(monthlySave) + '</td>' +
          '<td class="big">' + won(p.intSave) + '</td><td>' + won(p.fee) + '</td></tr>';
      }).join('');
    }
    var tfootRow = $('#simLoanTable tfoot');
    /* (tfoot 없음 — 표 하단 합계는 아래 배지 영역으로 충분) */

    /* 가산금리 인하 */
    var rc = $('#simRateCut');
    if (rc) {
      var bits = [];
      var weakBal = 0, emgBal = 0;
      r.loans.forEach(function (l) { if (l.kind === 'weak') weakBal += l.balance; else if (l.kind === 'emergency') emgBal += l.balance; });
      if (weakBal > 0) bits.push('<b>신용취약자금</b> ' + won(weakBal) + ' 잔액 → 가산금리 1.6%p → 0.6%p(1.0%p 인하)로 <b>연 약 ' + won(r.cutWeak) + '</b> 경감(기준금리 유지·단순 1년 가정).');
      if (emgBal > 0) bits.push('<b>긴급경영안정자금</b> ' + won(emgBal) + ' 잔액 → 가산금리 0.5%p 폐지로 <b>연 약 ' + won(r.cutEmg) + '</b> 경감(단순 1년 가정).');
      if (!bits.length) bits.push('대출의 자금 유형을 <b>신용취약자금</b> 또는 <b>긴급경영안정자금</b>으로 고르면 가산금리 인하 효과를 따로 계산해 드립니다. 신용취약자금 가산금리는 1.6%p → 0.6%p(약 10만 2,000명), 긴급경영안정자금 0.5%p는 폐지(기존 대출 포함)됩니다.');
      bits.push('<span style="display:block;margin-top:8px;">가산금리 인하분은 위 전환 손익과 중복 합산하지 않았습니다. 2027년 1분기 융자 공고에 맞춰 적용됩니다.</span>');
      rc.innerHTML = bits.join('<br>');
    }

    /* 이차보전 */
    var sub = $('#simSubsidy');
    if (sub) {
      var base = Math.min(r.totalBalance, 100000000);
      sub.innerHTML = '<b>업력·업종 무관, 업체당 최대 1억원 정책자금 대출에 2%p 이자 지원</b>(연 2조원 융자, 약 2만 명 · 2027 신설).' +
        (base > 0 ? '<br>입력하신 총 잔액 ' + won(r.totalBalance) + ' 기준 최대 ' + won(base) + '까지 적용 시 <b>연 약 ' + won(base * 0.02) + '</b> 이자 지원 예시(최대 1억원 한도).' : '') +
        '<br><span style="display:block;margin-top:6px;">새로 받는 정책자금 대출에 대한 지원이라 대환 손익과 별개로 비교하세요. 세부 조건은 2027 공고에서 확인해야 합니다.</span>';
    }

    /* 차트 */
    renderBarChart([
      { label: r.grace > 0 ? '월 상환액\n(거치 후)' : '월 상환액\n(1개월 차)', old: r.oldPayRep, new: r.newPayRep },
      { label: '월 이자\n(1개월 차)', old: r.oldInt1, new: r.newInt1 },
      { label: '120개월\n총 이자', old: r.oldTotalInt, new: r.newTotalInt }
    ]);
    renderLineChart(r.cumArr, r.totalFee, r.payback);

    renderReport();
  }

  function renderBarChart(groups) {
    var box = $('#chartBar'); if (!box) return;
    var W = 520, H = 252, left = 52, right = 12, top = 28, bottom = 58;
    var plotW = W - left - right, plotH = H - top - bottom, baseY = top + plotH;
    var maxV = 0;
    groups.forEach(function (g) { maxV = Math.max(maxV, g.old, g.new); });
    if (maxV <= 0) maxV = 1;
    var gw = plotW / groups.length, barW = Math.min(44, gw * 0.27);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="월 상환액과 120개월 총 이자 비교 막대 차트">';
    s += '<defs><linearGradient id="bcOld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fda4af"/><stop offset="1" stop-color="#e11d48"/></linearGradient>' +
      '<linearGradient id="bcNew" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ee7b7"/><stop offset="1" stop-color="#047857"/></linearGradient></defs>';
    for (var k = 0; k <= 3; k++) {
      var gy = top + plotH - (plotH * k / 3);
      s += '<line x1="' + left + '" y1="' + gy + '" x2="' + (W - right) + '" y2="' + gy + '" stroke="#e2e8f0" stroke-width="1"/>';
      s += '<text x="' + (left - 6) + '" y="' + (gy + 3.5) + '" text-anchor="end" font-size="10" fill="#94a3b8">' + fmtShort(maxV * k / 3) + '</text>';
    }
    groups.forEach(function (g, i) {
      var cx = left + gw * (i + 0.5);
      var oh = Math.max(0, g.old / maxV * plotH), nh = Math.max(0, g.new / maxV * plotH);
      var ox = cx - barW - 3, nx = cx + 3;
      s += '<rect x="' + ox + '" y="' + (baseY - oh) + '" width="' + barW + '" height="' + Math.max(oh, 1) + '" rx="6" fill="url(#bcOld)"/>';
      s += '<rect x="' + nx + '" y="' + (baseY - nh) + '" width="' + barW + '" height="' + Math.max(nh, 1) + '" rx="6" fill="url(#bcNew)"/>';
      s += '<text x="' + (ox + barW / 2) + '" y="' + (baseY - oh - 6) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#be123c">' + fmtShort(g.old) + '</text>';
      s += '<text x="' + (nx + barW / 2) + '" y="' + (baseY - nh - 6) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#047857">' + fmtShort(g.new) + '</text>';
      var lines = g.label.split('\n');
      lines.forEach(function (ln, li) {
        s += '<text x="' + cx + '" y="' + (baseY + 19 + li * 14) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#334155">' + esc(ln) + '</text>';
      });
    });
    s += '</svg>';
    box.innerHTML = s;
  }

  function renderLineChart(cumArr, fee, payback) {
    var box = $('#chartLine'); if (!box) return;
    var W = 520, H = 252, left = 52, right = 14, top = 24, bottom = 44;
    var plotW = W - left - right, plotH = H - top - bottom, baseY = top + plotH;
    var vals = cumArr.map(function (v) { return v - fee; });
    var maxV = 0, minV = 0;
    vals.forEach(function (v) { maxV = Math.max(maxV, v); minV = Math.min(minV, v); });
    if (maxV === 0 && minV === 0) maxV = 1;
    var span = maxV - minV; if (span < 1) span = 1;
    maxV += span * 0.08; if (minV < 0) minV -= span * 0.08;
    function x(m) { return left + (m / 120) * plotW; }
    function y(v) { return top + (maxV - v) / (maxV - minV) * plotH; }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="120개월 누적 순이자 절감 곡선">';
    s += '<defs><linearGradient id="lcLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0d9488"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient>' +
      '<linearGradient id="lcArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6" stop-opacity=".26"/><stop offset="1" stop-color="#3b82f6" stop-opacity=".02"/></linearGradient></defs>';
    /* 그리드 */
    [maxV, 0, minV].forEach(function (v) {
      var gy = y(v);
      if (gy < top - 1 || gy > baseY + 1) return;
      s += '<line x1="' + left + '" y1="' + gy + '" x2="' + (W - right) + '" y2="' + gy + '" stroke="' + (v === 0 ? '#94a3b8' : '#e2e8f0') + '" stroke-width="' + (v === 0 ? 1.4 : 1) + '"' + (v === 0 ? ' stroke-dasharray="4 4"' : '') + '/>';
      s += '<text x="' + (left - 6) + '" y="' + (gy + 3.5) + '" text-anchor="end" font-size="10" fill="#94a3b8">' + fmtShort(v) + '</text>';
    });
    /* 영역 */
    var line = '', area = '';
    vals.forEach(function (v, m) {
      var px = x(m).toFixed(1), py = y(v).toFixed(1);
      line += (m === 0 ? 'M' : 'L') + px + ' ' + py + ' ';
    });
    area = line + 'L' + x(120).toFixed(1) + ' ' + y(0).toFixed(1) + ' L' + x(0).toFixed(1) + ' ' + y(0).toFixed(1) + ' Z';
    s += '<path d="' + area + '" fill="url(#lcArea)"/>';
    s += '<path d="' + line + '" fill="none" stroke="url(#lcLine)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    /* x축 */
    [0, 24, 48, 72, 96, 120].forEach(function (m) {
      var lab = m === 0 ? '0' : (m / 12) + '년';
      s += '<line x1="' + x(m) + '" y1="' + baseY + '" x2="' + x(m) + '" y2="' + (baseY + 4) + '" stroke="#94a3b8" stroke-width="1"/>';
      s += '<text x="' + x(m) + '" y="' + (baseY + 18) + '" text-anchor="middle" font-size="10.5" fill="#64748b">' + lab + '</text>';
    });
    /* 손익분기 */
    if (payback !== null && payback >= 0) {
      var pv = vals[Math.min(payback, 120)];
      var px2 = x(payback), py2 = y(pv);
      s += '<line x1="' + px2 + '" y1="' + py2 + '" x2="' + px2 + '" y2="' + y(0) + '" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="3 3"/>';
      s += '<circle cx="' + px2 + '" cy="' + py2 + '" r="5" fill="#f59e0b" stroke="#fff" stroke-width="2"/>';
      var lx = px2 + 10 > W - 110 ? px2 - 10 : px2 + 10;
      var anchor = px2 + 10 > W - 110 ? 'end' : 'start';
      var ly = Math.max(py2 - 8, top + 12);
      s += '<text x="' + lx + '" y="' + ly + '" text-anchor="' + anchor + '" font-size="11.5" font-weight="800" fill="#b45309">' + (payback === 0 ? '손익분기 즉시' : '손익분기 ' + payback + '개월') + '</text>';
    } else {
      s += '<text x="' + (W - right) + '" y="' + (top + 12) + '" text-anchor="end" font-size="11.5" font-weight="800" fill="#be123c">10년 내 회수 불가</text>';
    }
    s += '</svg>';
    box.innerHTML = s;
  }

  function bindSim() {
    var nr = $('#simNewRate'), cap = $('#simCap'), ex = $('#simExtra');
    if (nr) nr.addEventListener('input', function () { sim.newRate = clamp(num(nr.value, 4.5), 0.1, 20); saveSim(); renderSim(); });
    if (cap) cap.addEventListener('input', function () { sim.cap = Math.max(0, num(cap.value, 0)) * 10000; saveSim(); renderSim(); });
    if (ex) ex.addEventListener('input', function () { sim.extraCost = Math.max(0, num(ex.value, 0)) * 10000; saveSim(); renderSim(); });
    $$('#simTermSeg .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        sim.termMode = b.getAttribute('data-term');
        $$('#simTermSeg .seg-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        saveSim(); renderSim();
      });
    });

    var list = $('#loanList');
    if (list) {
      list.addEventListener('input', function (e) {
        var t = e.target; if (!t.getAttribute || !t.getAttribute('data-k')) return;
        var row = t.closest('.loan-row'); if (!row) return;
        var i = parseInt(row.getAttribute('data-i'), 10), k = t.getAttribute('data-k'); if (!sim.loans[i]) return;
        if (k === 'name') sim.loans[i].name = t.value.slice(0, 30);
        else if (k === 'balance') sim.loans[i].balance = Math.max(0, num(t.value, 0)) * 10000;
        else if (k === 'rate') sim.loans[i].rate = clamp(num(t.value, 0), 0, 100);
        else if (k === 'months') sim.loans[i].months = clamp(Math.round(num(t.value, 12)), 1, 480);
        else if (k === 'fee') sim.loans[i].fee = clamp(num(t.value, 0), 0, 10);
        saveSim(); renderSim();
      });
      list.addEventListener('change', function (e) {
        var t = e.target; if (!t.getAttribute || !t.getAttribute('data-k')) return;
        var k = t.getAttribute('data-k'); if (k !== 'method' && k !== 'kind') return;
        var row = t.closest('.loan-row'); if (!row) return;
        var i = parseInt(row.getAttribute('data-i'), 10); if (!sim.loans[i]) return;
        sim.loans[i][k] = t.value; saveSim(); renderSim();
      });
      list.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-remove]') : null; if (!btn) return;
        var i = parseInt(btn.getAttribute('data-remove'), 10);
        if (sim.loans.length > 1 && sim.loans[i]) { sim.loans.splice(i, 1); saveSim(); renderLoans(); renderSim(); toast('대출을 삭제했습니다.'); }
      });
    }
    var add = $('#btnAddLoan');
    if (add) add.addEventListener('click', function () {
      if (sim.loans.length >= 5) { toast('대출은 최대 5건까지 입력할 수 있습니다.'); return; }
      sim.loans.push({ name: '대출 ' + (sim.loans.length + 1), balance: 10000000, rate: 9.0, months: 36, method: 'annuity', fee: 0.5, kind: 'normal' });
      saveSim(); renderLoans(); renderSim();
    });
    var reset = $('#btnSimReset');
    if (reset) reset.addEventListener('click', function () {
      sim = defaultSim(); saveSim(); syncSimControls(); renderLoans(); renderSim(); toast('예시값으로 초기화했습니다.');
    });
    var copy = $('#btnSimCopy');
    if (copy) copy.addEventListener('click', function () { copyText(simSummaryText(), '시뮬레이션 요약을 복사했습니다.'); });
    var print = $('#btnSimPrint');
    if (print) print.addEventListener('click', function () { printHtml(simSummaryHtml(lastSimResult || simulate(sim))); });
  }

  function simSummaryHtml(r) {
    r = r || simulate(sim);
    var rows = r.per.map(function (p) {
      return '<tr><td>' + esc(p.name) + '</td><td>' + nf(Math.round(p.balance / 10000)) + '만원</td><td>' + (p.converted > 0 ? nf(Math.round(p.converted / 10000)) + '만원' : '—') + '</td><td>' + p.rate + '%</td><td>' + won(p.newPayArr[r.rep]) + '</td><td>' + won(p.intSave) + '</td></tr>';
    }).join('');
    return '<div class="rp-head"><div><div class="rp-title">대환 손익 시뮬레이션 요약</div><div class="rp-sub">대환설계 1번지 (LoanSwitch Lab 1st) · 2026-12-25 기준 공개 자료 · 참고용</div></div>' +
      '<div class="rp-stamp">무료 계산<br>알선·중개 아님</div></div>' +
      '<h4>전환 조건</h4><p>전환 금리 연 ' + r.newRate + '% 고정 · ' + (r.termMode === '120g' ? '10년(2년 거치 + 8년 분할)' : r.termMode === '120' ? '10년 분할' : '잔여기간 유지') + ' · 매월 원금균등분할 · 전환 한도 ' + nf(Math.round(r.cap / 10000)) + '만원 · 기타비용 ' + won(r.extra) + '</p>' +
      '<h4>핵심 결과</h4><div class="rp-grid">' +
      '<div class="rp-cell"><small>총 대출 잔액</small><b>' + won(r.totalBalance) + '</b></div>' +
      '<div class="rp-cell"><small>전환 대상 금액</small><b>' + won(r.totalConverted) + '</b></div>' +
      '<div class="rp-cell"><small>월 상환액 절감</small><b>' + won(r.monthlySave) + '</b></div>' +
      '<div class="rp-cell"><small>120개월 총 이자 절감</small><b>' + won(r.interestSave) + '</b></div>' +
      '<div class="rp-cell"><small>중도상환수수료·기타</small><b>' + won(r.totalFee) + '</b></div>' +
      '<div class="rp-cell"><small>비용 차감 후 순절감</small><b>' + won(r.netSave) + '</b></div>' +
      '<div class="rp-cell"><small>손익분기</small><b>' + (r.payback === null ? '10년 내 회수 불가' : r.payback === 0 ? '즉시' : r.payback + '개월') + '</b></div>' +
      '</div>' +
      '<h4>대출별 비교</h4><table><thead><tr><th>대출</th><th>잔액</th><th>전환금액</th><th>현재 금리</th><th>전환 후 월상환</th><th>120개월 이자 절감</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="rp-foot">계산 결과는 입력한 가정에 따른 참고 수치입니다. 실제 금리·한도·수수료·승인 여부는 소진공·보증기관·취급은행의 공식 공고와 심사로 정해집니다. 이 문서는 대출 알선·중개·승인 보장이 아닙니다.</div>';
  }
  function simSummaryText() {
    var r = lastSimResult || simulate(sim);
    var lines = ['[대환설계 1번지] 대환 손익 시뮬레이션 요약 (2026-12-25 기준 공개 자료 · 참고용)', ''];
    lines.push('· 전환 조건: 연 ' + r.newRate + '% 고정 / ' + (r.termMode === '120g' ? '10년(2년 거치+8년 분할)' : r.termMode === '120' ? '10년 분할' : '잔여기간 유지') + ' / 원금균등분할 / 한도 ' + nf(Math.round(r.cap / 10000)) + '만원');
    lines.push('· 총 대출 잔액: ' + won(r.totalBalance) + ' / 전환 대상: ' + won(r.totalConverted));
    lines.push('· 월 상환액 절감: ' + won(r.monthlySave) + ' (기존 ' + won(r.oldPayRep) + ' → 전환 후 ' + won(r.newPayRep) + ')');
    lines.push('· 120개월 총 이자 절감: ' + won(r.interestSave) + ' (기존 ' + won(r.oldTotalInt) + ' → 전환 후 ' + won(r.newTotalInt) + ')');
    lines.push('· 중도상환수수료·기타비용: ' + won(r.totalFee) + ' / 비용 차감 후 순절감: ' + won(r.netSave));
    lines.push('· 손익분기: ' + (r.payback === null ? '10년 내 회수 불가' : r.payback === 0 ? '즉시' : r.payback + '개월'));
    r.per.forEach(function (p, i) {
      lines.push('  ' + (i + 1) + ') ' + p.name + ' — 잔액 ' + nf(Math.round(p.balance / 10000)) + '만원, ' + p.rate + '%, 전환 ' + (p.converted > 0 ? nf(Math.round(p.converted / 10000)) + '만원' : '제외') + ', 120개월 이자 절감 ' + won(p.intSave) + ', 수수료 ' + won(p.fee));
    });
    if (r.cutWeak > 0 || r.cutEmg > 0) lines.push('· 가산금리 인하 별도 효과(연 단순): 신용취약자금 ' + won(r.cutWeak) + ' / 긴급경영안정자금 ' + won(r.cutEmg));
    lines.push('', '※ 참고용 시뮬레이션입니다. 실제 조건·승인은 공식 공고와 심사로 정해집니다. 대출 알선·중개 아님.');
    return lines.join('\n');
  }

  /* ============================================================
     자격·유형 자동 매칭 진단기
     ============================================================ */
  var DIAG_KEY = 'ls1_diag_v1';
  var DIAG_DEFAULT = { industry: 'ok', employees: 'lt5', revenue: '150to300m', bizYears: '3to7', credit: '839to919', overdue: 'none', loanRate: 'gte7', loanAge: 'before2025', loanType: 'working', crisis: 'none', policy: 'no', need: 'switch' };
  var diagState = (function () { var o = lsGet(DIAG_KEY); return Object.assign({}, DIAG_DEFAULT, o || {}); })();
  var diagResults = null;
  var DIAG_MAP = { dIndustry: 'industry', dEmployees: 'employees', dRevenue: 'revenue', dBizYears: 'bizYears', dCredit: 'credit', dOverdue: 'overdue', dLoanRate: 'loanRate', dLoanAge: 'loanAge', dLoanType: 'loanType', dCrisis: 'crisis', dPolicy: 'policy', dNeed: 'need' };

  function initDiagControls() {
    Object.keys(DIAG_MAP).forEach(function (id) {
      var el = $('#' + id); if (!el) return;
      var key = DIAG_MAP[id];
      el.innerHTML = D.diagOptions[key].map(function (o) { return '<option value="' + o.v + '">' + esc(o.t) + '</option>'; }).join('');
      el.value = diagState[key];
      el.addEventListener('change', function () { diagState[key] = el.value; lsSet(DIAG_KEY, diagState); });
    });
  }
  function syncDiagControls() {
    Object.keys(DIAG_MAP).forEach(function (id) { var el = $('#' + id); if (el) el.value = diagState[DIAG_MAP[id]]; });
  }

  function verdictOf(score) { return score >= 70 ? '추천' : (score >= 45 ? '확인 필요' : '어려움'); }
  function verdictCls(score) { return score >= 70 ? 'ok' : (score >= 45 ? 'gold' : 'coral'); }
  function verdictTone(score) { return score >= 70 ? '' : (score >= 45 ? 'mid' : 'low'); }

  function evaluateDiag(s) {
    var out = [];
    var industryExcluded = s.industry === 'excluded';
    var industryUnknown = s.industry === 'unknown';
    var empBig = s.employees === 'gte10';
    var empMid = s.employees === '5to10';
    var overdueBad = (s.overdue === 'gte30' || s.overdue === 'tax');
    var overdueMild = s.overdue === 'lt30';
    var revBig = s.revenue === 'gte1000m';
    var overdueMsg = s.overdue === 'tax' ? '국세·지방세 체납이 있으면 정책자금 심사가 제한될 수 있습니다. 체납을 먼저 정리하세요.' : '연체가 30일 이상이면 신규 정책자금·대환 심사가 어렵습니다. 채무조정 상담을 먼저 확인하세요.';

    /* 1. 소상공인 고금리 대환대출 */
    (function () {
      var sc = 50, plus = [], caution = [], fail = [];
      if (s.credit === 'lt839') { sc += 18; plus.push('개인신용평점 839점 이하 — 2026 공고 기준 대환대출 신용 요건(919점 이하) 충족'); }
      else if (s.credit === '839to919') { sc += 22; plus.push('개인신용평점 919점 이하 구간 — 2026 공고 기준 대환대출 신용 요건 충족'); }
      else if (s.credit === '919to950') { sc -= 22; fail.push('개인신용평점 919점 초과 — 2026 공고 기준 대환대출 대상 밖입니다(2027 공고 확인 필요)'); }
      else if (s.credit === 'gte950') { sc -= 38; fail.push('개인신용평점 951점 이상 — 2026 공고 기준 대환대출 신용 요건(919점 이하)에 해당하지 않습니다'); }
      else { caution.push('개인신용평점 구간을 모르면 2026 공고 기준 919점 이하 여부를 먼저 확인하세요'); }

      if (s.loanRate === 'gte7') { sc += 22; plus.push('연 7% 이상 고금리 대출 보유 — 대환대출 금리 요건 충족'); }
      else if (s.loanRate === 'lt7') { sc -= 34; fail.push('보유 대출이 모두 연 7% 미만 — 고금리 요건에 해당하지 않습니다(은행권 만기연장 애로 유형은 별도)'); }
      else { sc -= 45; fail.push('보유 대출이 없으면 기존 대출을 갈아타는 대환대출 대상이 아닙니다'); }

      if (s.loanAge === 'before2025') { sc += 15; plus.push('2025년 말 이전 승인 대출 — 2027년 확대 기준(2025년 말 이전 승인) 충족'); }
      else if (s.loanAge === 'since2026') { sc -= 42; fail.push('2026년 이후 승인 대출 — 2027년 확대 기준(2025년 말 이전 승인)에도 해당하지 않습니다'); }
      else { caution.push('대출 승인 시점을 확인하세요 — 2027년 기준 2025년 말 이전 승인 대출이 대상입니다'); }

      if (s.loanType === 'working') { sc += 15; plus.push('운전자금 사업자대출 — 대환대출 대상 채무'); }
      else if (s.loanType === 'facility') { sc -= 35; fail.push('시설자금 대출 — 2026 공고 기준 대환대출 대상 채무(운전자금·사업용도 가계대출)가 아닙니다'); }
      else if (s.loanType === 'revolving') { caution.push('마이너스통장·카드론은 제한 채무에 해당할 수 있어 취급은행 확인이 필요합니다'); }
      else if (s.loanType === 'none') { sc -= 20; caution.push('대상 채무가 없으면 대환대출을 검토하기 어렵습니다'); }
      else { caution.push('기존 대출이 운전자금·사업용도 가계대출인지 확인하세요'); }

      if (s.overdue === 'none') { sc += 8; plus.push('연체·체납 없음'); }
      else if (overdueMild) { sc -= 14; caution.push('30일 미만 연체 이력 — 심사에 불리할 수 있어 취급은행에 확인하세요'); }
      else { sc -= 34; caution.push(overdueMsg); }

      if (industryExcluded) { sc -= 60; fail.push('지원 제외 업종 — 소상공인 정책자금 신청이 제한됩니다'); }
      else if (industryUnknown) { sc -= 5; caution.push('업종이 지원 제외 업종에 해당하는지 공고문에서 확인하세요'); }
      if (empBig) { sc -= 28; caution.push('상시근로자 10명 이상 — 소상공인 요건(제조·건설·운수·광업 10명 미만, 그 밖 5명 미만)에서 벗어날 수 있습니다'); }
      else if (empMid) { sc -= 4; caution.push('상시근로자 5~10명 — 제조·건설·운수·광업은 소상공인, 그 밖 업종은 요건 확인이 필요합니다'); }
      else if (s.employees === 'lt5') { sc += 4; plus.push('상시근로자 5명 미만 — 소상공인 요건 충족 가능'); }
      if (revBig) { sc -= 10; caution.push('연매출 10억원 이상 — 업종별 소상공인 매출 기준을 확인하세요'); }
      if (s.need === 'switch') sc += 8; else if (s.need === 'both') sc += 4;
      else if (s.need === 'new') { sc -= 8; caution.push('새 자금이 목적이라면 대환대출보다 이차보전·신규 정책자금을 먼저 비교하세요'); }
      if (s.bizYears === 'lt1') { sc -= 4; caution.push('업력 1년 미만 — 기존 대출 승인 시점·운전자금 여부를 함께 확인하세요'); }
      out.push({ id: 'switch', score: Math.round(sc), plus: plus, caution: caution, fail: fail });
    })();

    /* 2. 신용취약자금 */
    (function () {
      var sc = 44, plus = [], caution = [], fail = [];
      if (s.credit === 'lt839') { sc += 28; plus.push('개인신용평점 839점 이하 — 2026 신청안내 기준 신용취약자금 대상 구간'); }
      else if (s.credit === '839to919') { sc += 6; caution.push('840~919점 구간 — 2026 신청안내 기준 839점 이하와 차이가 있어 자금별 기준을 확인하세요'); }
      else if (s.credit === '919to950') { sc -= 18; fail.push('920~950점 구간 — 신용취약자금 대상(중·저신용)에 해당하지 않을 수 있습니다'); }
      else if (s.credit === 'gte950') { sc -= 34; fail.push('951점 이상 — 중·저신용 대상 신용취약자금과 거리가 있습니다'); }
      else { caution.push('개인신용평점 구간을 확인하세요 — 2026 신청안내 기준 839점 이하'); }
      if (s.overdue === 'none') { sc += 8; plus.push('연체·체납 없음'); }
      else if (overdueMild) { sc -= 14; caution.push('30일 미만 연체 이력 — 심사에 불리할 수 있습니다'); }
      else { sc -= 32; caution.push(overdueMsg); }
      if (industryExcluded) { sc -= 60; fail.push('지원 제외 업종 — 소상공인 정책자금 신청이 제한됩니다'); }
      else if (industryUnknown) { sc -= 5; caution.push('업종이 지원 제외 업종에 해당하는지 공고문에서 확인하세요'); }
      if (empBig) { sc -= 25; caution.push('상시근로자 10명 이상 — 소상공인 요건 확인이 필요합니다'); }
      else if (empMid) { sc -= 4; caution.push('상시근로자 5~10명 — 업종별 소상공인 요건 확인이 필요합니다'); }
      else if (s.employees === 'lt5') { sc += 4; }
      if (revBig) { sc -= 9; caution.push('연매출 10억원 이상 — 업종별 소상공인 매출 기준을 확인하세요'); }
      if (s.need === 'new' || s.need === 'both') { sc += 8; plus.push(s.need === 'new' ? '새 운전자금이 필요한 상황 — 직접대출 후보' : '새 자금·전환을 함께 검토하는 상황'); }
      else { caution.push('이미 보유한 고금리 대출을 갈아타는 목적이라면 대환대출을 우선 비교하세요'); }
      if (s.crisis === 'sales15' || s.crisis === 'disaster') sc += 4;
      if (s.bizYears === 'lt1') sc -= 4;
      plus.push('2027년 가산금리 1.6%p → 0.6%p 한시 인하 · 공급 7,000억 → 1조원');
      caution.push('2026 공고 기준 한도 3,000만원·5년 이내(2년 거치 포함) — 2027 공고 확인 필요');
      out.push({ id: 'weak', score: Math.round(sc), plus: plus, caution: caution, fail: fail });
    })();

    /* 3. 정책자금 이차보전 (2027 신설) */
    (function () {
      var sc = 60, plus = [], caution = [], fail = [];
      if (s.need === 'new' || s.need === 'both') { sc += 12; plus.push('새 정책자금 대출에 2%p 이자를 지원 — 새 자금이 필요한 경우 우선 검토'); }
      else { sc -= 10; caution.push('이차보전은 새로 받는 정책자금 대출의 이자 지원 — 기존 대출 갈아타기와는 별개입니다'); }
      if (empBig) { sc -= 32; caution.push('상시근로자 10명 이상 — 소상공인 요건 확인 필요'); }
      else if (empMid) { sc -= 3; } else if (s.employees === 'lt5') { sc += 4; plus.push('상시근로자 5명 미만 — 소상공인 요건 충족 가능'); }
      if (revBig) { sc -= 9; caution.push('연매출 10억원 이상 — 업종별 소상공인 매출 기준 확인 필요'); } else { sc += 2; }
      if (industryExcluded) { sc -= 60; fail.push('지원 제외 업종 — 소상공인 정책자금 대상에서 제외됩니다'); }
      else if (industryUnknown) { sc -= 4; caution.push('업종이 지원 가능 업종인지 확인하세요'); }
      if (s.overdue === 'none') { sc += 5; plus.push('연체·체납 없음'); }
      else if (overdueMild) { sc -= 12; caution.push('30일 미만 연체 — 심사에 불리할 수 있습니다'); }
      else { sc -= 24; caution.push(overdueMsg); }
      sc += 4; plus.push('업력·업종 무관 — 업체당 최대 1억원, 1억원이면 연 200만원');
      caution.push('2027년 신설 — 세부 대상·한도·시행 방식은 공고문 확인 필요');
      out.push({ id: 'subsidy', score: Math.round(sc), plus: plus, caution: caution, fail: fail });
    })();

    /* 4. 지역신용보증재단 특례보증 (2027 신설) */
    (function () {
      var sc = 46, plus = [], caution = [], fail = [];
      if (s.credit === 'lt839') { sc += 18; plus.push('개인신용평점 839점 이하 — 중·저신용 우대 보증 대상 가능'); }
      else if (s.credit === '839to919') { sc += 20; plus.push('개인신용평점 919점 이하 — 중·저신용 우대 보증 대상 가능'); }
      else if (s.credit === '919to950') { sc += 10; } else if (s.credit === 'gte950') { sc += 0; }
      else { caution.push('개인신용평점 구간을 확인하세요'); }
      if (s.crisis === 'sales15') { sc += 22; plus.push('매출 15% 이상 감소 — 경영 애로 우대 대상 사유'); }
      else if (s.crisis === 'disaster') { sc += 16; plus.push('재해·재난 피해 — 경영 애로 우대 대상 사유'); }
      if (s.overdue === 'none') { sc += 6; }
      else if (overdueMild) { sc -= 12; caution.push('30일 미만 연체 이력 — 보증 심사에 불리할 수 있습니다'); }
      else { sc -= 24; caution.push(overdueMsg); }
      if (industryExcluded) { sc -= 60; fail.push('지원 제외 업종 — 신용보증재단 보증이 제한될 수 있습니다'); }
      else if (industryUnknown) { sc -= 4; caution.push('업종이 보증 지원 대상인지 관할 재단에 확인하세요'); }
      if (empBig) { sc -= 20; caution.push('상시근로자 10명 이상 — 소상공인 요건 확인 필요'); } else { sc += 2; }
      if (revBig) { sc -= 8; caution.push('연매출 10억원 이상 — 소상공인 매출 기준 확인 필요'); }
      if (s.need === 'switch') { sc -= 4; caution.push('보증부 대출은 기존 대출 갈아타기보다 새 자금·추가 한도에 적합합니다'); }
      else { sc += 6; }
      plus.push('2027년 신설 — 5,000억원 · 약 1만 7,000명, 우대 보증');
      caution.push('보증서는 대출 승인이 아닙니다 — 보증 심사와 은행 심사가 각각 진행됩니다');
      out.push({ id: 'guarantee', score: Math.round(sc), plus: plus, caution: caution, fail: fail });
    })();

    /* 5. 긴급경영안정자금 */
    (function () {
      var sc = 26, plus = [], caution = [], fail = [];
      if (s.crisis === 'sales15') { sc += 46; plus.push('매출 15% 이상 감소 — 긴급경영안정자금 사유에 해당(매출 15% 이상 감소 기준)'); }
      else if (s.crisis === 'disaster') { sc += 42; plus.push('재해·재난 피해 — 긴급경영안정자금 사유에 해당'); }
      else { sc -= 15; fail.push('매출 감소·재해 등 위기 사유가 없으면 긴급경영안정자금 대상이 아닙니다'); }
      if (s.overdue === 'none') sc += 8;
      else if (overdueMild) { sc -= 10; caution.push('30일 미만 연체 이력 — 심사에 불리할 수 있습니다'); }
      else { sc -= 24; caution.push(overdueMsg); }
      if (empBig) { sc -= 28; caution.push('상시근로자 10명 이상 — 중진공 긴급경영안정자금(중소기업 대상) 요건 확인 필요'); } else { sc += 2; }
      if (industryExcluded) { sc -= 60; fail.push('지원 제외 업종 — 정책자금 대상에서 제외됩니다'); }
      else if (industryUnknown) { sc -= 4; caution.push('업종이 지원 대상인지 공고문에서 확인하세요'); }
      if (s.need === 'new' || s.need === 'both') sc += 8; else sc -= 8;
      plus.push('2027년 가산금리 0.5%p 폐지 — 기존 대출 기업 약 1만 개사도 포함(중진공)');
      caution.push('중진공(중소기업)과 소진공 창구가 다릅니다 — 중소기업통합콜센터 1357에서 먼저 확인하세요');
      out.push({ id: 'emergency', score: Math.round(sc), plus: plus, caution: caution, fail: fail });
    })();

    /* 6. 일반경영안정자금 */
    (function () {
      var sc = 48, plus = [], caution = [], fail = [];
      if (s.need === 'new') { sc += 12; plus.push('새 운전자금이 필요한 경우 — 일반경영안정자금 후보'); }
      else if (s.need === 'both') { sc += 8; }
      else { sc -= 8; caution.push('기존 대출 갈아타기 목적이면 대환대출·개인사업자 신용대출 갈아타기를 먼저 비교하세요'); }
      sc += 5; plus.push('업력 무관 — 2026 공고 기준 연간 7,000만원·5년(2년 거치)');
      if (s.overdue === 'none') sc += 8;
      else if (overdueMild) { sc -= 12; caution.push('30일 미만 연체 이력 — 심사에 불리할 수 있습니다'); }
      else { sc -= 24; caution.push(overdueMsg); }
      if (empBig) { sc -= 24; caution.push('상시근로자 10명 이상 — 소상공인 요건 확인 필요'); } else { sc += 3; }
      if (revBig) { sc -= 8; caution.push('연매출 10억원 이상 — 업종별 소상공인 매출 기준 확인 필요'); }
      if (industryExcluded) { sc -= 60; fail.push('지원 제외 업종 — 소상공인 정책자금 대상에서 제외됩니다'); }
      else if (industryUnknown) { sc -= 4; caution.push('업종이 지원 가능 업종인지 확인하세요'); }
      caution.push('2027년 조건은 공고 전 — 일반경영안정자금은 은행 이차보전 방식 전환 방향(정부안)');
      out.push({ id: 'general', score: Math.round(sc), plus: plus, caution: caution, fail: fail });
    })();

    /* 7. 개인사업자 신용대출 갈아타기 */
    (function () {
      var sc = 36, plus = [], caution = [], fail = [];
      if (s.loanRate === 'gte7') { sc += 20; plus.push('연 7% 이상 대출 — 은행권 사업자 신용대출이라면 온라인 갈아타기로 비교 가능'); }
      else if (s.loanRate === 'lt7') { sc -= 12; }
      else { sc -= 20; caution.push('갈아탈 기존 대출이 없으면 온라인 갈아타기 대상이 아닙니다'); }
      if (s.loanType === 'working') { sc += 20; plus.push('운전자금 사업자 신용대출 — 온라인 갈아타기 대상 유형'); }
      else if (s.loanType === 'facility') { sc -= 30; fail.push('시설자금·담보·보증 대출 — 온라인 갈아타기 대상에서 제외(2026 안내)'); }
      else if (s.loanType === 'revolving') { caution.push('마이너스통장 등은 대상 여부를 은행 앱·상담에서 확인하세요'); }
      else if (s.loanType === 'none') { sc -= 15; }
      else { caution.push('은행권 사업자 신용대출(운전자금·10억원 이하)인지 확인하세요'); }
      sc += 8; plus.push('취급 후 경과기간·만기 제한 없음(2026-03 공개 안내)');
      if (s.overdue === 'none') sc += 8;
      else if (overdueMild) { sc -= 20; caution.push('연체 대출은 온라인 갈아타기 이용이 불가합니다'); }
      else { sc -= 33; fail.push('연체·체납 — 온라인 갈아타기 대상에서 제외됩니다'); }
      if (s.credit === 'gte950') { sc += 8; plus.push('개인신용평점 951점 이상 — 은행 심사에서 유리할 수 있습니다'); }
      if (industryExcluded) { sc -= 55; fail.push('부동산임대업 대출 등은 온라인 갈아타기 대상에서 제외(2026 안내)'); }
      if (s.need === 'switch') sc += 8; else if (s.need === 'both') sc += 4; else sc -= 8;
      caution.push('정책자금 대환대출과는 별개 제도 — 시중은행 사업자 신용대출을 비교하는 창구입니다');
      out.push({ id: 'online', score: Math.round(sc), plus: plus, caution: caution, fail: fail });
    })();

    /* 8. 정책자금 가산금리 감면 */
    (function () {
      var sc = 40, plus = [], caution = [], fail = [];
      if (s.policy === 'yes') { sc += 36; plus.push('정책자금 보유 — 2027년 1분기 공고의 가산금리 감면(최대 1.0%p) 대상 여부를 해당 기관에 확인'); }
      else if (s.policy === 'no') { sc -= 16; caution.push('보유한 정책자금이 없으면 가산금리 감면 대상이 아닙니다'); }
      else { caution.push('정책자금 보유 여부를 확인하세요 — 보유 시 가산금리 감면 대상일 수 있습니다'); }
      if (s.overdue === 'none') sc += 6; else sc -= 10;
      if (industryExcluded) { sc -= 50; fail.push('지원 제외 업종 — 정책자금 대상에서 제외됩니다'); }
      plus.push('3조 4,000억원 · 약 11만 2,000명 — 신용취약자금 1.6→0.6%p, 긴급경영안정자금 0.5%p 폐지 등');
      caution.push('감면 대상 자금·기간은 자금별로 다릅니다 — 2027년 1분기 융자 공고 확인');
      out.push({ id: 'ratecut', score: Math.round(sc), plus: plus, caution: caution, fail: fail });
    })();

    out.forEach(function (r) { r.score = clamp(Math.round(r.score), 5, 98); });
    out.sort(function (a, b) { return b.score - a.score; });
    out.forEach(function (r) { r.verdict = verdictOf(r.score); });
    return out;
  }

  function progById(id) { for (var i = 0; i < D.programs.length; i++) if (D.programs[i].id === id) return D.programs[i]; return null; }

  function renderDiag() {
    var box = $('#diagResult'); if (!box) return;
    if (!diagResults) { box.innerHTML = ''; return; }
    var count = { '추천': 0, '확인 필요': 0, '어려움': 0 };
    diagResults.forEach(function (r) { count[r.verdict]++; });
    var cnt = $('#diagCount'); if (cnt) cnt.textContent = '후보 ' + diagResults.length + '개';
    var sum = $('#diagSummary');
    if (sum) sum.innerHTML = '추천 <b>' + count['추천'] + '개</b> · 확인 필요 <b>' + count['확인 필요'] + '개</b> · 어려움 <b>' + count['어려움'] + '개</b> — 1순위는 <b>' + esc(progById(diagResults[0].id).name) + '</b>입니다. 진단은 참고용이며 실제 자격은 공식 공고·심사로 정해집니다.';

    box.innerHTML = diagResults.map(function (r, idx) {
      var p = progById(r.id);
      var facts = p.facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('');
      var reasons = '';
      r.fail.forEach(function (t) { reasons += '<li class="fail">' + esc(t) + '</li>'; });
      r.caution.forEach(function (t) { reasons += '<li class="caution">' + esc(t) + '</li>'; });
      r.plus.forEach(function (t) { reasons += '<li class="plus">' + esc(t) + '</li>'; });
      return '<article class="prog-card' + (idx === 0 ? ' top' : '') + '">' +
        '<div class="prog-top"><span class="prog-rank">' + (idx + 1) + '</span>' +
        '<div class="prog-title"><h4>' + esc(p.name) + ' <span class="badge ' + verdictCls(r.score) + '">' + r.verdict + '</span> <span class="badge gray">' + esc(p.tag) + '</span></h4>' +
        '<p>' + esc(p.org) + ' · ' + esc(p.status) + '</p></div>' +
        '<div class="prog-score"><b class="' + verdictTone(r.score) + '">' + r.score + '</b><span>적합도(참고)</span></div></div>' +
        '<div class="prog-headline">' + esc(p.headline) + '</div>' +
        '<dl class="prog-facts">' + facts + '</dl>' +
        '<ul class="reasons">' + reasons + '</ul>' +
        '<div class="prog-actions">' +
        '<button class="btn btn-primary btn-sm" type="button" data-docs="' + p.id + '"><svg class="ico" aria-hidden="true"><use href="#ic-docs"></use></svg>준비 서류 바로 보기</button>' +
        '<a class="btn btn-ghost btn-sm" href="' + esc(p.link.url) + '" target="_blank" rel="noopener noreferrer"><svg class="ico" aria-hidden="true"><use href="#ic-arrow"></use></svg>' + esc(p.link.label) + '</a>' +
        '</div>' +
        '<p class="prog-note">' + esc(p.note) + '</p>' +
        '</article>';
    }).join('');

    /* 경고 */
    var w = $('#diagWarn'); var msgs = [];
    if (diagState.overdue === 'gte30' || diagState.overdue === 'tax') msgs.push('연체·체납이 있는 경우 신규 정책자금 심사가 어렵습니다. 신용회복위원회(1600-5500)·서민금융진흥원(1397) 등 공식 채무조정 창구를 먼저 확인하세요.');
    if (diagState.industry === 'excluded') msgs.push('지원 제외 업종에 해당하면 소상공인 정책자금 신청이 제한됩니다. 공고문의 지원 제외 업종을 확인하세요.');
    if (diagState.employees === 'gte10') msgs.push('상시근로자 10명 이상은 소상공인 요건을 벗어날 수 있습니다(제조·건설·운수·광업 10명 미만, 그 밖 5명 미만).');
    if (w) {
      if (msgs.length) { w.hidden = false; w.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#ic-warn"></use></svg><div>' + msgs.map(esc).join('<br>') + '</div>'; }
      else { w.hidden = true; w.innerHTML = ''; }
    }
  }

  function bindDiag() {
    var runBtn = $('#btnDiagRun');
    if (runBtn) runBtn.addEventListener('click', function () {
      diagResults = evaluateDiag(diagState);
      lsSet(DIAG_KEY, diagState);
      renderDiag();
      toast('자격 진단을 완료했습니다.');
      var res = $('#diagResult'); if (res && res.scrollIntoView) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var resetBtn = $('#btnDiagReset');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      diagState = Object.assign({}, DIAG_DEFAULT); lsSet(DIAG_KEY, diagState); syncDiagControls(); diagResults = null; renderDiag();
      var w = $('#diagWarn'); if (w) { w.hidden = true; w.innerHTML = ''; }
      var sum = $('#diagSummary'); if (sum) sum.textContent = '아래 「자격 진단하기」를 누르면 후보 자금 랭킹이 나옵니다.';
      var cnt = $('#diagCount'); if (cnt) cnt.textContent = '';
      toast('진단 입력을 초기화했습니다.');
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-docs]') : null;
    if (!b) return;
    var pid = b.getAttribute('data-docs');
    var p = progById(pid);
    showTab('docs');
    var g = 'common';
    if (pid === 'switch' || pid === 'online') g = 'switch';
    else if (pid === 'weak' || pid === 'subsidy' || pid === 'general') g = 'new';
    else if (pid === 'guarantee' || pid === 'emergency') g = 'crisis';
    setDocFilter('all');
    setTimeout(function () {
      var target = $('#doc-group-' + g) || $('#docList');
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    toast((p ? p.name : '') + ' 관련 서류를 확인하세요.');
  });

  /* ============================================================
     서류 체크리스트
     ============================================================ */
  var DOC_KEY = 'ls1_docs_v1';
  var docState = lsGet(DOC_KEY) || {};
  var docFilter = 'all';
  var RING_C = 2 * Math.PI * 40;

  function docCounts() {
    var total = D.checklist.length, done = 0, mustT = 0, mustD = 0;
    D.checklist.forEach(function (c) {
      if (c.must) mustT++;
      if (docState[c.id]) { done++; if (c.must) mustD++; }
    });
    return { total: total, done: done, mustT: mustT, mustD: mustD };
  }
  function updateDocProgress() {
    var c = docCounts();
    var pct = c.total ? Math.round(c.done / c.total * 100) : 0;
    var ring = $('#docRing');
    if (ring) ring.setAttribute('stroke-dashoffset', (RING_C * (1 - (c.total ? c.done / c.total : 0))).toFixed(2));
    var p = $('#docPct'); if (p) p.textContent = pct + '%';
    var n = $('#docCount'); if (n) n.textContent = c.done + ' / ' + c.total;
    var s = $('#docSummary');
    if (s) s.textContent = c.done === 0 ? '아직 체크한 서류가 없습니다. 준비한 서류부터 하나씩 체크해 보세요.'
      : '필수 서류 ' + c.mustD + ' / ' + c.mustT + ' 완료 · 전체 ' + c.done + ' / ' + c.total + ' 완료(' + pct + '%). 체크 상태는 이 기기에 자동 저장됩니다.';
  }
  function setDocFilter(g) {
    docFilter = g;
    $$('#docFilters .chip').forEach(function (c) { c.classList.toggle('active', c.getAttribute('data-group') === g); });
    renderDocs();
  }
  function renderDocs() {
    var box = $('#docList'); if (!box) return;
    var html = '';
    D.docGroups.forEach(function (g) {
      if (docFilter !== 'all' && docFilter !== g.id) return;
      var items = D.checklist.filter(function (c) { return c.g === g.id; });
      html += '<div class="chk-group-title" id="doc-group-' + g.id + '">' + esc(g.t) + ' <small>' + esc(g.hint) + '</small></div>';
      html += '<div class="chk-list">' + items.map(function (c) {
        var done = !!docState[c.id];
        return '<button class="chk-item' + (done ? ' done' : '') + '" type="button" data-doc="' + c.id + '" aria-pressed="' + (done ? 'true' : 'false') + '">' +
          '<span class="chk-box"></span><span class="chk-body"><b>' + esc(c.label) + '<span class="' + (c.must ? 'chk-must' : 'chk-opt') + '">' + (c.must ? '필수' : '선택') + '</span></b>' +
          '<span class="chk-note">' + esc(c.note) + '</span></span></button>';
      }).join('') + '</div>';
    });
    box.innerHTML = html;
    updateDocProgress();
  }
  function docChecklistText() {
    var lines = ['[대환설계 1번지] 서류 준비 체크리스트 (2026-12-25 기준)'];
    var c = docCounts(); lines.push('진행률: ' + c.done + '/' + c.total + ' (' + Math.round(c.done / c.total * 100) + '%) · 필수 ' + c.mustD + '/' + c.mustT, '');
    D.docGroups.forEach(function (g) {
      lines.push('■ ' + g.t);
      D.checklist.filter(function (x) { return x.g === g.id; }).forEach(function (x) {
        lines.push((docState[x.id] ? '[x] ' : '[ ] ') + x.label + (x.must ? ' (필수)' : '') + ' — ' + x.note);
      });
      lines.push('');
    });
    lines.push('■ 접수 타임라인 (D-14 ~ D+14)');
    D.timeline.forEach(function (t) { lines.push(t.day + ' ' + t.title + ' — ' + t.desc); });
    return lines.join('\n');
  }
  function docChecklistHtml() {
    var c = docCounts();
    var rows = '';
    D.docGroups.forEach(function (g) {
      rows += '<h4>' + esc(g.t) + '</h4><ul>';
      D.checklist.filter(function (x) { return x.g === g.id; }).forEach(function (x) {
        rows += '<li>' + (docState[x.id] ? '☑ ' : '☐ ') + esc(x.label) + (x.must ? ' (필수)' : '') + ' — ' + esc(x.note) + '</li>';
      });
      rows += '</ul>';
    });
    var tl = D.timeline.map(function (t) { return '<li><b>' + esc(t.day) + ' ' + esc(t.title) + '</b> — ' + esc(t.desc) + '</li>'; }).join('');
    return '<div class="rp-head"><div><div class="rp-title">서류 준비 체크리스트</div><div class="rp-sub">대환설계 1번지 (LoanSwitch Lab 1st) · 2026-12-25 기준 · 진행률 ' + c.done + '/' + c.total + ' (' + Math.round(c.done / c.total * 100) + '%)</div></div><div class="rp-stamp">무료 서류 도구<br>알선·중개 아님</div></div>' +
      rows + '<h4>접수 타임라인 (D-14 ~ D+14)</h4><ul>' + tl + '</ul>' +
      '<div class="rp-foot">서류는 정부24·홈택스·거래 은행 등 공식 창구에서 무료로 발급받으세요. 실제 제출 서류는 공고문과 기관 안내에 따라 달라질 수 있습니다.</div>';
  }
  function bindDocs() {
    var list = $('#docList');
    if (list) list.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-doc]') : null; if (!b) return;
      var id = b.getAttribute('data-doc');
      if (docState[id]) delete docState[id]; else docState[id] = true;
      lsSet(DOC_KEY, docState);
      renderDocs();
    });
    $$('#docFilters .chip').forEach(function (c) { c.addEventListener('click', function () { setDocFilter(c.getAttribute('data-group')); }); });
    var cp = $('#btnDocCopy'); if (cp) cp.addEventListener('click', function () { copyText(docChecklistText(), '서류 체크리스트를 복사했습니다.'); });
    var pr = $('#btnDocPrint'); if (pr) pr.addEventListener('click', function () { printHtml(docChecklistHtml()); });
    var rs = $('#btnDocReset');
    if (rs) rs.addEventListener('click', function () { docState = {}; lsDel(DOC_KEY); renderDocs(); toast('체크를 초기화했습니다.'); });
  }

  /* ============================================================
     진단서 (리포트)
     ============================================================ */
  var RP_KEY = 'ls1_report_v1';
  var rpState = lsGet(RP_KEY) || { name: '', industry: '', date: '', memo: '' };

  function maskText(s) {
    if (!s) return '';
    s = String(s);
    s = s.replace(/\b\d{6}\s?[-–]\s?\d{7}\b/g, '******-*******');
    s = s.replace(/\b(01[016789])[-.\s]?(\d{3,4})[-.\s]?(\d{4})\b/g, function (m, a) { return a + '-****-****'; });
    s = s.replace(/\b(0[2-6]\d)[-.\s]?\d{3,4}[-.\s]?\d{4}\b/g, '$1-****-****');
    s = s.replace(/\b\d{2,6}-\d{2,6}-\d{4,8}\b/g, '****-****-****');
    s = s.replace(/\b\d{10,16}\b/g, function (m) { return m.slice(0, 2) + '****' + m.slice(-2); });
    s = s.replace(/([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, function (m, u, d) { return u.slice(0, 2) + '***@' + d; });
    return s;
  }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function reportInnerHtml() {
    var r = lastSimResult || simulate(sim);
    var name = maskText((rpState.name || '').trim());
    var industry = maskText((rpState.industry || '').trim());
    var memo = maskText((rpState.memo || '').trim());
    var date = rpState.date || todayStr();
    var rows = r.per.map(function (p) {
      return '<tr><td>' + esc(p.name) + '</td><td>' + nf(Math.round(p.balance / 10000)) + '만원</td><td>' + p.rate + '%</td><td>' + p.months + '개월</td><td>' + (p.converted > 0 ? nf(Math.round(p.converted / 10000)) + '만원' : '—') + '</td><td>' + won(p.oldPayArr[r.rep] - p.newPayArr[r.rep]) + '</td><td>' + won(p.intSave) + '</td></tr>';
    }).join('');

    var recHtml = '';
    if (diagResults && diagResults.length) {
      recHtml = '<ul>' + diagResults.slice(0, 3).map(function (d, i) {
        var p = progById(d.id);
        return '<li><b>' + (i + 1) + '순위 ' + esc(p.name) + '</b> — ' + d.verdict + '(적합도 ' + d.score + ') · ' + esc(p.headline) + '</li>';
      }).join('') + '</ul>';
    } else {
      recHtml = '<p>자격 진단 탭에서 조건을 입력하고 진단을 실행하면 추천 자금 Top 3가 여기에 표시됩니다. (현재 미실행)</p>';
    }

    var notes = [];
    notes.push('손익분기: ' + (r.payback === null ? '10년 내 수수료 회수 불가' : r.payback === 0 ? '즉시(수수료 없음)' : r.payback + '개월') + (r.payback !== null && r.payback > 0 ? ' — 이 기간이 지나야 실제 이득이 쌓입니다.' : ''));
    if (r.netSave <= 0) notes.push('10년 기준 순절감액이 0원 이하입니다 — 전환비용·조건을 다시 확인하세요.');
    if (r.capLimited) notes.push('전환 한도(' + nf(Math.round(r.cap / 10000)) + '만원)를 넘는 부분은 기존 조건이 유지된다고 가정했습니다.');
    if (r.cutWeak > 0) notes.push('신용취약자금 가산금리 인하(1.6%p→0.6%p) 별도 연 약 ' + won(r.cutWeak) + ' (기준금리 유지·단순 1년 가정, 전환 손익과 별도).');
    if (r.cutEmg > 0) notes.push('긴급경영안정자금 가산금리 폐지(0.5%p) 별도 연 약 ' + won(r.cutEmg) + ' (단순 1년 가정).');
    notes.push('2026 공고 기준 대환대출: 개인신용평점 919점 이하, 신청일 현재 연 7.0% 이상(또는 은행권 만기연장 애로), 운전자금·사업용도 가계대출, 최대 5,000만원, 연 4.5% 고정, 10년, 매월 원금균등분할.');
    notes.push('2027년 소상공인 정책자금 융자계획 공고는 2026-12-24 기준 발표 전 — 한도·금리·접수일은 공식 공고문에서 확인하세요.');
    notes.push('신청은 소상공인정책자금 누리집(ols.semas.or.kr)·소진공 지역센터·취급은행에서 대표자 본인이 직접 하세요. 신청·상담은 무료입니다.');
    notes.push('이 진단서는 입력한 가정으로 계산한 참고용 시뮬레이션이며, 대출 알선·중개·승인 보장이 아닙니다.');

    var infoBits = [];
    if (name) infoBits.push('상호: <b>' + esc(name) + '</b>');
    if (industry) infoBits.push('업종: <b>' + esc(industry) + '</b>');
    if (memo) infoBits.push('메모: <b>' + esc(memo) + '</b>');
    infoBits.push('작성일: <b>' + esc(date) + '</b>');

    return '<div class="rp-head"><div><div class="rp-title">소상공인 대환·정책자금 진단서</div>' +
      '<div class="rp-sub">대환설계 1번지 (LoanSwitch Lab 1st) v1.0 · 2026-12-25 기준 공개 자료 · ' + infoBits.join(' · ') + '</div></div>' +
      '<div class="rp-stamp">무료 진단서<br>알선·중개 아님</div></div>' +

      '<h4>1. 핵심 요약</h4><div class="rp-grid">' +
      '<div class="rp-cell"><small>총 대출 잔액</small><b>' + won(r.totalBalance) + '</b></div>' +
      '<div class="rp-cell"><small>전환 대상 금액(' + r.newRate + '%)</small><b>' + won(r.totalConverted) + '</b></div>' +
      '<div class="rp-cell"><small>월 상환액 절감</small><b>' + won(r.monthlySave) + '</b></div>' +
      '<div class="rp-cell"><small>120개월 총 이자 절감</small><b>' + won(r.interestSave) + '</b></div>' +
      '<div class="rp-cell"><small>중도상환수수료·기타비용</small><b>' + won(r.totalFee) + '</b></div>' +
      '<div class="rp-cell"><small>비용 차감 후 순절감</small><b>' + won(r.netSave) + '</b></div>' +
      '<div class="rp-cell"><small>손익분기</small><b>' + (r.payback === null ? '10년 내 회수 불가' : r.payback === 0 ? '즉시' : r.payback + '개월') + '</b></div>' +
      '<div class="rp-cell"><small>적용 조건</small><b>' + r.newRate + '% 고정 · ' + (r.termMode === '120g' ? '10년(2년 거치)' : r.termMode === '120' ? '10년' : '잔여기간') + '</b></div>' +
      '</div>' +

      '<h4>2. 보유 대출 및 전환 비교</h4>' +
      '<table><thead><tr><th>대출</th><th>잔액</th><th>현재 금리</th><th>잔여기간</th><th>전환금액</th><th>월 절감</th><th>120개월 이자 절감</th></tr></thead><tbody>' + rows + '</tbody></table>' +

      '<h4>3. 추천 정책자금 (자격 진단 결과)</h4>' + recHtml +

      '<h4>4. 주의사항</h4><ul>' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +

      '<h4>5. 다음 단계</h4><ul>' +
      '<li>개인신용평점 확인 → 2027 융자계획 공고 확인(소상공인정책자금 누리집·기업마당) → 서류 발급(정부24·홈택스) → 온라인 접수(ols.semas.or.kr) → 지원대상 확인서(유효기간 90일, 2026 기준) → 취급은행 상담·심사</li>' +
      '</ul>' +

      '<div class="rp-foot">본 진단서는 「대환설계 1번지」가 공개 자료(2026-12-22 「2027년 경제정책방향」, 2026년 소상공인 정책자금 공고, 금융위원회 2026-03 안내 등)를 바탕으로 입력값을 계산한 참고용 문서입니다. 실제 자격·한도·금리·승인 여부는 소상공인시장진흥공단·중소벤처기업진흥공단·지역신용보증재단·취급은행의 공식 공고와 심사로 확정됩니다. 이 앱은 대출 알선·중개·대행을 하지 않으며, 개인정보(주민등록번호·전화번호·계좌번호)를 수집·전송하지 않습니다. 입력된 개인정보 형태의 문자열은 자동 마스킹됩니다.</div>';
  }

  function renderReport() {
    var prev = $('#reportPreview'); if (!prev) return;
    prev.innerHTML = reportInnerHtml();
    var d = $('#rpDate'); if (d && !rpState.date) { rpState.date = todayStr(); d.value = rpState.date; }
  }
  function syncReportInputs() {
    var n = $('#rpName'), i = $('#rpIndustry'), d = $('#rpDate'), m = $('#rpMemo');
    if (n) n.value = rpState.name || '';
    if (i) i.value = rpState.industry || '';
    if (d) d.value = rpState.date || todayStr();
    if (m) m.value = rpState.memo || '';
  }
  function bindReport() {
    [['#rpName', 'name'], ['#rpIndustry', 'industry'], ['#rpDate', 'date'], ['#rpMemo', 'memo']].forEach(function (pair) {
      var el = $(pair[0]); if (!el) return;
      el.addEventListener('input', function () { rpState[pair[1]] = el.value; lsSet(RP_KEY, rpState); renderReport(); });
      el.addEventListener('change', function () { rpState[pair[1]] = el.value; lsSet(RP_KEY, rpState); renderReport(); });
    });
    var rf = $('#btnRpRefresh'); if (rf) rf.addEventListener('click', function () { renderReport(); toast('최신 계산으로 진단서를 새로 만들었습니다.'); });
    var cp = $('#btnRpCopy'); if (cp) cp.addEventListener('click', function () { copyText(htmlToText('<h3>소상공인 대환·정책자금 진단서</h3>' + reportInnerHtml()), '진단서를 복사했습니다.'); });
    var pr = $('#btnRpPrint'); if (pr) pr.addEventListener('click', function () { printHtml(reportInnerHtml()); });
  }

  /* ============================================================
     불법 브로커 점검
     ============================================================ */
  var GUARD_KEY = 'ls1_guard_v1';
  var guardState = lsGet(GUARD_KEY) || {};

  function renderGuard() {
    var box = $('#guardList'); if (!box) return;
    box.innerHTML = D.guardItems.map(function (g) {
      var on = !!guardState[g.id];
      return '<button class="guard-item' + (on ? ' checked' : '') + '" type="button" data-guard="' + g.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="gbox"></span><span>' + esc(g.text) + '</span></button>';
    }).join('');
    var count = 0; D.guardItems.forEach(function (g) { if (guardState[g.id]) count++; });
    var gauge = $('#guardGauge'), cEl = $('#guardCount'), lEl = $('#guardLevel'), adv = $('#guardAdvice');
    if (cEl) cEl.textContent = count + '건';
    if (gauge) { gauge.classList.remove('level-ok', 'level-warn', 'level-danger'); gauge.classList.add(count === 0 ? 'level-ok' : count <= 2 ? 'level-warn' : 'level-danger'); }
    if (lEl) lEl.textContent = count === 0 ? '안전 신호' : count <= 2 ? '주의' : '위험';
    if (adv) {
      var msg;
      if (count === 0) msg = '<b>체크된 위험 신호가 없습니다.</b> 그래도 돈을 보내기 전에는 공식 창구(소상공인 통합콜센터 1533-0100, 중소기업통합콜센터 1357)에서 무료 상담인지 확인하세요.';
      else if (count <= 2) msg = '<b>주의 — 위험 신호가 ' + count + '건 있습니다.</b> 수수료·보증금을 먼저 보내지 말고, 신청·본인인증은 직접 하세요. 공식 창구(1533-0100, 1357)에 먼저 확인하세요.';
      else msg = '<b>위험 — 위험 신호가 ' + count + '건입니다.</b> 지금 바로 송금·서류 제출·인증서 전달을 멈추고, 공식 창구(소진공 1533-0100, 중기부 1357) 또는 경찰(112)에 상담하세요. 이미 돈을 보냈다면 거래 내역을 보관하세요.';
      adv.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#' + (count >= 3 ? 'ic-warn' : count > 0 ? 'ic-warn' : 'ic-check') + '"></use></svg><div>' + msg + '</div>';
    }
  }
  function bindGuard() {
    var list = $('#guardList');
    if (list) list.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-guard]') : null; if (!b) return;
      var id = b.getAttribute('data-guard');
      if (guardState[id]) delete guardState[id]; else guardState[id] = true;
      lsSet(GUARD_KEY, guardState); renderGuard();
    });
    var rs = $('#btnGuardReset');
    if (rs) rs.addEventListener('click', function () { guardState = {}; lsDel(GUARD_KEY); renderGuard(); toast('점검 항목을 초기화했습니다.'); });
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    renderHome();
    renderInfo();
    initDiagControls();
    syncSimControls();
    renderLoans();
    bindSim();
    renderSim();
    bindDiag();
    bindDocs();
    renderDocs();
    syncReportInputs();
    bindReport();
    renderReport();
    bindGuard();
    renderGuard();

    var h = (location.hash || '').replace('#', '');
    if (TAB_NAMES.indexOf(h) !== -1 && h !== 'home') showTab(h);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
