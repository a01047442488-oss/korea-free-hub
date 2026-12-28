/*!
 * 공실 상가 재생 프로젝트 v1.3 — 「🎬 박쌤 강의 (10강 + 소개)」 탭 lectures.js
 * · 전 강의 무료 공개 (잠금·접근 코드 없음)
 * · 영상은 앱 안에서만 재생(<video controls playsinline preload="metadata">) — 외부 업로드 없음
 */
(function () {
  'use strict';

  var LECTURES = (window.GR_LECTURES || []).slice();
  var state = { sel: 0, chapters: [] };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;'; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function byNo(no) { for (var i = 0; i < LECTURES.length; i++) if (LECTURES[i].no === no) return LECTURES[i]; return null; }
  function fmtTime(sec) { sec = Math.max(0, Math.floor(sec || 0)); return Math.floor(sec / 60) + ':' + pad2(sec % 60); }
  function videoSrc(L) { return L.isIntro ? './lectures/intro-roadmap.mp4' : './lectures/lecture-' + pad2(L.no) + '.mp4'; }
  function posterSrc(L) { return './lectures/poster-' + pad2(L.no) + '.jpg'; }

  function renderList() {
    var box = $('#lecList');
    if (!box) return;
    box.innerHTML = LECTURES.map(function (L) {
      var active = state.sel === L.no;
      return '' +
        '<button type="button" class="lec-item' + (active ? ' is-active' : '') + '" data-lec="' + L.no + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          '<span class="lec-item-no' + (L.isIntro ? ' intro' : '') + '">' + (L.isIntro ? '소개' : L.no) + '</span>' +
          '<span class="lec-item-body">' +
            '<span class="lec-item-title">' + esc(L.isIntro ? '소개 영상 · 2027 정부 로드맵' : L.short) + '</span>' +
            '<span class="lec-item-meta">' + esc(L.dur) + ' · 5개 씬' + (L.isIntro ? ' · 메인 소개·설득 영상' : ' · 무료 강의') + '</span>' +
          '</span>' +
          '<span class="lec-tag' + (L.isIntro ? ' intro' : '') + '">' + (L.isIntro ? '소개' : '무료') + '</span>' +
        '</button>';
    }).join('');
  }

  function renderChapters(L) {
    var box = $('#lecChapters');
    if (!box) return;
    box.innerHTML = '<span class="lec-ch-label">목차 · 장면 이동</span>' + L.chapters.map(function (c, i) {
      return '<button type="button" class="lec-ch" data-ch="' + c.start + '" data-chi="' + i + '"><b>' + fmtTime(c.start) + '</b> ' + esc(c.label) + '</button>';
    }).join('');
  }

  function highlightChapter(t) {
    var btns = $$('#lecChapters .lec-ch');
    btns.forEach(function (b) {
      var i = Number(b.getAttribute('data-chi'));
      var c = state.chapters[i];
      var on = c && t >= c.start - 0.05 && t < c.end;
      b.classList.toggle('is-now', !!on);
    });
  }

  function selectLecture(no) {
    var L = byNo(no) || LECTURES[0];
    if (!L) return;
    state.sel = L.no;
    state.chapters = L.chapters;
    var video = $('#lecVideo'), source = $('#lecSource');
    if (video) {
      if (video.getAttribute('data-lec') !== String(L.no)) {
        video.setAttribute('data-lec', String(L.no));
        if (source) source.src = videoSrc(L); else video.src = videoSrc(L);
        video.poster = posterSrc(L);
        try { video.load(); } catch (e) {}
      }
      video.hidden = false;
    }
    var nNo = $('#lecNowNo'); if (nNo) { nNo.textContent = L.isIntro ? '소개' : ('0' + L.no).slice(-2); nNo.className = 'lec-no' + (L.isIntro ? ' intro' : ''); }
    var nTitle = $('#lecNowTitle'); if (nTitle) nTitle.textContent = L.title;
    var nMeta = $('#lecNowMeta'); if (nMeta) nMeta.textContent = (L.isIntro ? '메인 소개·설득 영상' : '무료 강의') + ' · ' + L.dur + ' · 5개 씬';
    var nBadge = $('#lecNowBadge'); if (nBadge) { nBadge.textContent = L.isIntro ? '메인 소개 영상' : '무료 강의'; nBadge.className = 'lec-badge' + (L.isIntro ? ' intro' : ''); }
    var sSub = $('#lecInfoSub'); if (sSub) sSub.textContent = (L.isIntro ? '소개 영상' : L.no + '강') + ' · ' + L.title + ' (' + L.dur + ')';
    var sSum = $('#lecSummary'); if (sSum) sSum.textContent = L.summary;
    var pBox = $('#lecPoints'); if (pBox) pBox.innerHTML = L.keyPoints.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    var cBox = $('#lecChecks'); if (cBox) cBox.innerHTML = L.checkpoints.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    renderChapters(L);
    renderList();
  }

  /* 탭 버튼(다른 탭에서 강의 탭으로) 클릭 시 — 항상 최신 목록 표시 */
  function initPlayer() {
    var video = $('#lecVideo');
    if (video) video.addEventListener('timeupdate', function () { highlightChapter(video.currentTime || 0); });
    var list = $('#lecList');
    if (list) list.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-lec]') : null;
      if (!b) return;
      selectLecture(Number(b.getAttribute('data-lec')));
      try {
        var wrap = $('.lec-player-card');
        if (wrap && window.matchMedia && window.matchMedia('(max-width: 960px)').matches) {
          window.scrollTo({ top: Math.max(0, wrap.getBoundingClientRect().top + window.pageYOffset - 70), behavior: 'smooth' });
        }
      } catch (err) {}
    });
    var chs = $('#lecChapters');
    if (chs) chs.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ch]') : null;
      if (!b || !video) return;
      var t = Number(b.getAttribute('data-ch')) || 0;
      try { video.currentTime = t + 0.05; var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (err) {}
    });
  }

  function init() {
    if (!$('#panel-lectures')) return;
    if (!LECTURES.length) return;
    initPlayer();
    selectLecture(0);
    var video = $('#lecVideo');
    if (video) {
      video.addEventListener('error', function () {
        var msg = $('#lecVideoMsg');
        if (msg) { msg.hidden = false; msg.textContent = '영상을 불러오지 못했습니다. 잠시 후 다시 시도하거나 네트워크 연결을 확인해 주세요.'; }
      });
      video.addEventListener('canplay', function () { var msg = $('#lecVideoMsg'); if (msg) msg.hidden = true; });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
