/* SlidePrompt Studio — 미리보기 iframe(preview.html) 전용 스크립트.
   부모(index.html)와 같은 출처에서만 대화한다: 보낼 때도 location.origin, 받을 때도 origin·source 검증. */
(function () {
  'use strict';

  var ORIGIN = location.origin;
  var SAME_ORIGIN = !!ORIGIN && ORIGIN !== 'null';   // file:// 은 출처가 'null' 이라 교차 출처로 취급한다

  var deck = document.getElementById('deck');
  var themeLink = document.getElementById('themeCss');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var current = 0;

  /* ── 화면 맞춤 ── */
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var s = Math.min(w / 1600, h / 900);
    deck.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  fit();

  /* ── 부모에게 보내기 ── */
  function toParent(msg) {
    if (!SAME_ORIGIN) return;
    try { parent.postMessage(msg, ORIGIN); } catch (e) { /* 부모 없음 */ }
  }

  function show(i) {
    current = Math.max(0, Math.min(slides.length - 1, i | 0));
    slides.forEach(function (s, k) { s.classList.toggle('is-active', k === current); });
    toParent({ type: 'sps:slide', index: current, total: slides.length });
  }

  /* ── 테마 바꾸기 ──
     새 테마 CSS가 onload 될 때까지 이전 테마 link를 그대로 둔다.
     그래야 1600×900 무대의 바탕색·글자색이 흰 화면으로 깜빡이지 않는다(잔상 완화). */
  function setTheme(id) {
    if (!id) return;
    var href = 'themes/' + encodeURIComponent(id) + '.css';
    if (themeLink && themeLink.getAttribute('href') === href) return;

    var next = document.createElement('link');
    next.rel = 'stylesheet';
    next.href = href;
    next.setAttribute('data-theme', 'pending');

    var swapped = false;
    function swap() {
      if (swapped) return;
      swapped = true;
      var prev = themeLink;
      themeLink = next;
      next.id = 'themeCss';
      next.removeAttribute('data-theme');
      if (prev && prev !== next && prev.parentNode) prev.parentNode.removeChild(prev);
      fit();
    }
    next.addEventListener('load', swap);
    next.addEventListener('error', function () {
      // 새 테마 파일을 못 받으면 이전 테마를 유지한다(빈 화면 방지)
      if (next.parentNode) next.parentNode.removeChild(next);
    });
    // load 이벤트가 오지 않는 환경을 위한 안전장치
    setTimeout(swap, 2500);
    document.head.appendChild(next);
  }

  /* ── 6단 램프 팔레트 — 부모가 보낸 역할 HEX를 :root 변수 위에 덮어씁니다 ──
     null 이면 덮어쓴 변수를 지워 원래 테마 CSS로 돌아갑니다. */
  var PAL_VARS = ['--bg', '--surface', '--surface-2', '--border', '--text-1', '--text-2', '--accent', '--accent-2'];
  function applyPalette(roles) {
    var st = document.documentElement.style;
    if (!roles) { PAL_VARS.forEach(function (k) { st.removeProperty(k); }); return; }
    var map = {
      '--bg': roles.bg, '--surface': roles.surface, '--surface-2': roles.tint, '--border': roles.tint,
      '--text-1': roles.ink, '--text-2': roles.ink, '--accent': roles.accent, '--accent-2': roles.deep
    };
    PAL_VARS.forEach(function (k) { if (map[k]) st.setProperty(k, map[k]); });
  }

  /* ── 표지 샘플 ── */
  function setSample(data) {
    if (!data) return;
    if (data.title !== undefined) {
      var t = String(data.title || '').trim();
      var h1 = document.getElementById('pvTitle');
      if (t) {
        // 사용자가 적은 주제를 표지에 그대로 — 없는 문구를 지어 넣지 않는다
        h1.innerHTML = '<span class="gradient-text">' + escapeHtml(t.slice(0, 46)) + '</span>';
      } else {
        h1.innerHTML = '이번 분기,<br><span class="gradient-text">불량률을 절반으로</span>';
      }
    }
    if (data.lede) document.getElementById('pvLede').textContent = String(data.lede).slice(0, 80);
    if (data.kicker) document.getElementById('pvKicker').textContent = String(data.kicker).slice(0, 30);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── 부모에게서 받기 (같은 출처·같은 창일 때만) ── */
  window.addEventListener('message', function (ev) {
    if (!SAME_ORIGIN || ev.origin !== ORIGIN || ev.source !== window.parent) return;
    var d = ev.data || {};
    if (d.type === 'sps:set') {
      if (d.theme) setTheme(d.theme);
      if ('palette' in d) applyPalette(d.palette);
      if (typeof d.slide === 'number') show(d.slide);
      if (d.sample) setSample(d.sample);
    } else if (d.type === 'sps:slide' && typeof d.slide === 'number') {
      show(d.slide);
    }
  });

  // 첫 로드 시 부모에게 준비 완료를 알린다
  toParent({ type: 'sps:ready', total: slides.length });
  show(0);
})();
