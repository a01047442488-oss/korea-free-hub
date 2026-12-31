/* 닻을 내린 카페 (Cafe Anchored) — 세계관 · 인물 도감 앱 로직 (자체 제작) */
(function () {
  'use strict';
  var D = window.CAFE_DATA;
  if (!D) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  var TABS = ['home', 'characters', 'world', 'episodes', 'vault'];
  var STORE_KEY = 'cafeAnchored.vault.v1';

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  /* ---------------- vault state ---------------- */
  var vault = [];
  function loadVault() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) vault = arr.filter(function (id) { return /^c(0[1-9]|1[0-2])$/.test(id); });
    } catch (e) { vault = []; }
  }
  function saveVault() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(vault)); } catch (e) {}
  }
  function hasClue(id) { return vault.indexOf(id) !== -1; }
  function clueById(id) {
    for (var i = 0; i < D.episodes.length; i++) { if (D.episodes[i].clueId === id) return D.episodes[i]; }
    return null;
  }
  function toggleClue(id, silent) {
    var ep = clueById(id); if (!ep) return;
    var i = vault.indexOf(id);
    if (i === -1) {
      vault.push(id);
      if (!silent) toast('🔎 단서를 보관함에 담았어요 — ' + ep.clueTitle);
    } else {
      vault.splice(i, 1);
      if (!silent) toast('단서 수집을 취소했어요 — ' + ep.clueTitle);
    }
    saveVault();
    renderVault();
    syncClueButtons();
  }

  /* ---------------- render: characters ---------------- */
  function renderCharacters() {
    var grid = $('#charGrid'); if (!grid) return;
    grid.innerHTML = D.characters.map(function (c, i) {
      return '<button class="char-card" type="button" data-char="' + esc(c.id) + '" aria-label="' + esc(c.name) + ' 프로필 보기">' +
        '<div class="cc-img"><span class="cc-num">0' + (i + 1) + '</span>' +
        '<img src="' + esc(c.img) + '" alt="' + esc(c.name) + ' 초상" loading="lazy" width="756" height="1344">' +
        '<span class="cc-name-onimg"><b>' + esc(c.name) + '</b><span>' + esc(c.en.toUpperCase()) + '</span></span></div>' +
        '<div class="cc-body"><div class="cc-role">' + esc(c.age) + ' · ' + esc(c.gender) + ' · ' + esc(c.role) + '</div>' +
        '<p class="cc-short">' + esc(c.short) + '</p>' +
        '<div class="cc-tags">' + c.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<span class="cc-more">프로필 · 비밀 보기 →</span></div></button>';
    }).join('');
  }

  /* ---------------- render: world ---------------- */
  function renderWorld() {
    var lg = $('#locGrid');
    if (lg) {
      lg.innerHTML = D.locations.map(function (l) {
        return '<button class="loc-card" type="button" data-loc="' + esc(l.id) + '" aria-label="' + esc(l.name) + ' 상세 보기">' +
          '<img src="' + esc(l.img) + '" alt="' + esc(l.name) + '" loading="lazy">' +
          '<div class="loc-info"><span class="loc-place">' + esc(l.place) + '</span>' +
          '<b class="loc-name">' + esc(l.name) + '</b><span class="loc-en">' + esc(l.en.toUpperCase()) + '</span>' +
          '<p class="loc-tag">' + esc(l.tagline) + '</p><span class="loc-more">무대 자세히 보기 →</span></div></button>';
      }).join('');
    }
    var rg = $('#ruleGrid');
    if (rg) {
      rg.innerHTML = D.rules.map(function (r) {
        return '<div class="rule-card"><div class="rule-n">' + esc(r.n) + '</div><b>' + esc(r.title) + '</b><p>' + esc(r.text) + '</p></div>';
      }).join('');
    }
    var dh = $('#disclaimerHome'), dw = $('#disclaimerWorld'), df = $('#disclaimerFoot');
    if (dh) dh.textContent = D.disclaimer;
    if (dw) dw.textContent = D.disclaimer;
    if (df) df.textContent = D.disclaimer;
    var cr = $('#creditsText'), cf = $('#creditsFoot');
    if (cr) cr.textContent = D.credits;
    if (cf) cf.textContent = D.credits;
  }

  /* ---------------- render: episodes ---------------- */
  function renderEpisodes() {
    var list = $('#epList'); if (!list) return;
    var arcs = [
      { key: 'a1', n: 'ACT 1 · 1–3화', t: '미스터리 단서' },
      { key: 'a2', n: 'ACT 2 · 4–6화', t: '인물별 과거' },
      { key: 'a3', n: 'ACT 3 · 7–9화', t: '따뜻한 반전' },
      { key: 'a4', n: 'ACT 4 · 10–12화', t: '화해 · 그리고 출항' }
    ];
    var ab = $('#arcBar');
    if (ab) ab.innerHTML = arcs.map(function (a) {
      return '<div class="arc-item ' + a.key + '">' + esc(a.t) + '<small>' + esc(a.n) + '</small></div>';
    }).join('');

    list.innerHTML = D.episodes.map(function (e) {
      var open = e.status === 'released';
      var badge = open ? '<span class="badge open">● EP.01 공개</span>' : '<span class="badge soon">' + esc(e.num) + '화 · 예정</span>';
      var num = (e.num < 10 ? '0' : '') + e.num;
      return '<details class="ep-card' + (open ? ' released' : '') + '" id="ep' + num + '">' +
        '<summary class="ep-sum">' +
        '<div class="ep-num">' + num + '<small>EPISODE</small></div>' +
        '<div class="ep-main"><b>' + esc(e.title) + '</b><small>' + esc(e.en) + '</small><p>' + esc(e.logline) + '</p></div>' +
        '<div class="ep-side">' + badge + '<span class="ep-chev" aria-hidden="true">▾</span></div>' +
        '</summary>' +
        '<div class="ep-body">' +
        '<div class="ep-tags"><span class="ek">감정 키워드</span>' + e.keywords.map(function (k) { return '<span>#' + esc(k) + '</span>'; }).join('') +
        '<span>ACT · ' + esc(e.act) + '</span></div>' +
        '<blockquote class="ep-quote">' + esc(e.quote) + '</blockquote>' +
        '<div class="ep-clue-box"><div class="ep-clue-txt"><b>🔎 ' + esc(e.num) + '화의 단서 · ' + esc(e.clueId.toUpperCase()) + ' — ' + esc(e.clueTitle) + '</b><p>' + esc(e.clue) + '</p></div>' +
        '<button class="btn-chip" type="button" data-clue="' + esc(e.clueId) + '">단서 수집</button></div>' +
        '</div></details>';
    }).join('');

    var s2 = $('#season2');
    if (s2) {
      s2.innerHTML = '<p class="kicker">SEASON 2 · NEXT</p><h3>' + esc(D.season2.title) + '</h3><p>' + esc(D.season2.text) + '</p>' +
        '<p style="font-family:var(--serif);letter-spacing:.08em;color:#FCD34D;font-size:13px">' + esc(D.season2.en.toUpperCase()) + '</p>';
    }
  }

  /* ---------------- render: vault ---------------- */
  function renderVault() {
    var grid = $('#clueGrid'); if (!grid) return;
    grid.innerHTML = D.episodes.map(function (e) {
      var found = hasClue(e.clueId);
      var num = (e.num < 10 ? '0' : '') + e.num;
      return '<article class="clue-card' + (found ? ' found' : '') + '" data-card="' + esc(e.clueId) + '">' +
        '<div class="clue-top"><span class="clue-id">CLUE ' + esc(e.clueId.toUpperCase()) + '</span><span class="clue-ep">' + num + '화 · ' + esc(e.clueTitle) + '</span><span class="clue-check">✓ 수집됨</span></div>' +
        '<h3 class="clue-title">' + esc(e.clueTitle) + '</h3>' +
        '<p class="clue-text">' + esc(e.clue) + '</p>' +
        '<button class="clue-btn" type="button" data-clue="' + esc(e.clueId) + '">' + (found ? '✓ 수집됨 · 취소' : '찾았어요! 단서 수집') + '</button>' +
        '</article>';
    }).join('');
    updateVaultSummary();
  }
  function updateVaultSummary() {
    var n = vault.length;
    var c = $('#vaultCount'); if (c) c.textContent = n;
    var nb = $('#navVaultCount'); if (nb) nb.textContent = n;
    var bar = $('#vaultBarFill'); if (bar) bar.style.width = Math.round(n / 12 * 100) + '%';
    var st = $('#vaultState');
    if (st) {
      if (n === 0) st.textContent = '아직 모은 단서가 없어요. 1화 단서부터 시작해 보세요.';
      else if (n < 12) st.textContent = 12 - n + '개의 단서가 더 기다리고 있어요.';
      else st.textContent = '열두 개의 단서를 모두 모았습니다!';
    }
    var comp = $('#vaultComplete'); if (comp) comp.hidden = (n < 12);
  }
  function syncClueButtons() {
    $$('[data-clue]').forEach(function (b) {
      var id = b.getAttribute('data-clue');
      var found = hasClue(id);
      var inVault = !!b.closest('.clue-card');
      if (inVault) {
        b.textContent = found ? '✓ 수집됨 · 취소' : '찾았어요! 단서 수집';
      } else if (b.classList.contains('btn-chip')) {
        b.classList.toggle('found', found);
        b.textContent = found ? '✓ 보관함에 담음' : (b.id === 'pilotClueBtn' ? '이 단서 보관함에 담기' : '단서 수집');
      }
      b.setAttribute('aria-pressed', found ? 'true' : 'false');
    });
    $$('.clue-card').forEach(function (card) {
      var id = card.getAttribute('data-card');
      card.classList.toggle('found', hasClue(id));
    });
  }

  /* ---------------- tabs ---------------- */
  var currentTab = 'home';
  function setTab(name, opts) {
    if (TABS.indexOf(name) === -1) name = 'home';
    currentTab = name;
    $$('.panel').forEach(function (p) {
      var on = p.getAttribute('data-panel') === name;
      p.classList.toggle('on', on);
      if (on) p.removeAttribute('hidden'); else p.setAttribute('hidden', '');
    });
    $$('.nav-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (!opts || opts.hash !== false) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { location.hash = name; }
    }
    if (!opts || opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
    if (name === 'vault') updateVaultSummary();
  }
  function goto(name, opts) { setTab(name, opts); }

  function bindNav() {
    $$('[data-tab]').forEach(function (el) {
      el.addEventListener('click', function (ev) {
        ev.preventDefault();
        goto(el.getAttribute('data-tab'));
      });
    });
    document.addEventListener('click', function (ev) {
      var g = ev.target.closest ? ev.target.closest('[data-goto]') : null;
      if (g) { goto(g.getAttribute('data-goto')); }
    });
    window.addEventListener('hashchange', function () {
      var h = (location.hash || '').replace('#', '');
      if (TABS.indexOf(h) !== -1 && h !== currentTab) setTab(h, { hash: false });
    });
  }

  /* ---------------- modal ---------------- */
  var modal = null, modalBody = null, lastFocus = null;
  function openModal(html) {
    lastFocus = document.activeElement;
    modalBody.innerHTML = html;
    modal.hidden = false;
    modal.classList.add('open');
    document.body.classList.add('modal-open');
    modalBody.scrollTop = 0;
    modal.querySelector('.modal-card').scrollTop = 0;
    var closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('open');
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function charModalHTML(c) {
    var rels = c.relations.map(function (r) {
      var other = D.characters.filter(function (x) { return x.id === r.to; })[0];
      if (!other) return '';
      return '<button class="rel-chip" type="button" data-char="' + esc(other.id) + '"><b>' + esc(other.name) + '</b><span>' + esc(r.label) + '</span></button>';
    }).join('');
    return '<div class="cm">' +
      '<div class="cm-head"><div class="cm-photo"><img src="' + esc(c.img) + '" alt="' + esc(c.name) + ' 초상"></div>' +
      '<div class="cm-id"><p class="kicker">CHARACTER PROFILE</p>' +
      '<h3 id="modalTitle">' + esc(c.name) + '<span>' + esc(c.en) + '</span></h3>' +
      '<p class="cm-meta">' + esc(c.age) + ' · ' + esc(c.gender) + ' · ' + esc(c.role) + '</p>' +
      '<div class="cm-tags">' + c.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<blockquote class="cm-quote">“' + esc(c.quote) + '”</blockquote></div></div>' +
      '<div class="cm-body">' +
      '<section class="cm-sec"><h4>어떤 사람인가</h4><p>' + nl2br(c.intro) + '</p></section>' +
      '<section class="cm-sec secret-box"><h4>🔒 비밀 · ' + esc(c.secretTitle) + '</h4>' +
      '<p class="secret-text locked" id="secretText">' + nl2br(c.secret) + '</p>' +
      '<button class="btn btn-chip secret-btn" type="button" id="secretBtn" aria-expanded="false">비밀 보기</button></section>' +
      '<section class="cm-sec"><h4>시그니처 대사</h4><ul class="quotes">' + c.quotes.map(function (q) { return '<li>“' + esc(q) + '”</li>'; }).join('') + '</ul></section>' +
      '<section class="cm-sec"><h4>관계 — 누르면 그 사람의 프로필로 이동</h4><div class="rel-chips">' + rels + '</div></section>' +
      '<section class="cm-sec"><h4>등장 에피소드</h4><p class="cm-appear">' + esc(c.appear) + '</p></section>' +
      '</div></div>';
  }
  function openChar(id) {
    var c = D.characters.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    openModal(charModalHTML(c));
    var btn = $('#secretBtn'), txt = $('#secretText');
    if (btn && txt) {
      btn.addEventListener('click', function () {
        var open = txt.classList.toggle('locked') === false;
        btn.textContent = open ? '비밀 숨기기' : '비밀 보기';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    $$('.rel-chip', modalBody).forEach(function (b) {
      b.addEventListener('click', function () { openChar(b.getAttribute('data-char')); });
    });
  }
  function openLoc(id) {
    var l = D.locations.filter(function (x) { return x.id === id; })[0];
    if (!l) return;
    var facts = l.facts.map(function (f) {
      return '<div class="lm-fact"><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>';
    }).join('');
    var html = '<div class="lm">' +
      '<div class="lm-head"><img src="' + esc(l.img) + '" alt="' + esc(l.name) + '">' +
      '<div class="lm-title"><span class="loc-place">' + esc(l.place) + '</span><h3 id="modalTitle">' + esc(l.name) + '</h3><p>' + esc(l.en.toUpperCase()) + '</p></div></div>' +
      '<div class="lm-body"><p class="loc-tag">“' + esc(l.tagline) + '”</p><p class="lm-desc">' + nl2br(l.desc) + '</p>' +
      '<div class="lm-facts">' + facts + '</div>' +
      '<div class="lm-story"><b>이곳에서 일어난 일 · </b>' + esc(l.story) + '</div></div></div>';
    openModal(html);
  }
  function bindModal() {
    modal = $('#modal'); modalBody = $('#modalBody');
    if (!modal) return;
    modal.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-close]') : null;
      if (t) closeModal();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && modal && !modal.hidden) closeModal();
    });
  }

  /* ---------------- global click handling ---------------- */
  function bindDynamic() {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var cc = t.closest('[data-char]');
      if (cc) { openChar(cc.getAttribute('data-char')); return; }
      var lc = t.closest('[data-loc]');
      if (lc) { openLoc(lc.getAttribute('data-loc')); return; }
      var cb = t.closest('[data-clue]');
      if (cb) { toggleClue(cb.getAttribute('data-clue')); return; }
    });
    var heroPilot = $('#heroPilotBtn');
    if (heroPilot) heroPilot.addEventListener('click', function () {
      if (currentTab !== 'home') setTab('home');
      var p = $('#pilot');
      if (p) {
        var y = p.getBoundingClientRect().top + window.pageYOffset - 84;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    });
    var reset = $('#vaultReset');
    if (reset) reset.addEventListener('click', function () {
      if (!vault.length) { toast('초기화할 단서가 없어요.'); return; }
      vault = []; saveVault(); renderVault(); syncClueButtons();
      toast('단서 보관함을 비웠어요.');
    });
  }

  /* ---------------- init ---------------- */
  function init() {
    loadVault();
    renderCharacters();
    renderWorld();
    renderEpisodes();
    renderVault();
    syncClueButtons();
    bindNav();
    bindModal();
    bindDynamic();
    var h = (location.hash || '').replace('#', '');
    setTab(TABS.indexOf(h) !== -1 ? h : 'home', { hash: false, scroll: false });
    window.__CAFE_READY = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
