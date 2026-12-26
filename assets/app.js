/* SlidePrompt Studio — 화면 조립과 동작. 외부 라이브러리 없음. */
(function () {
  'use strict';

  var D = window.THEME_DATA, S = window.SPS;
  var $ = function (id) { return document.getElementById(id); };
  var themes = D.themes, byId = {};
  themes.forEach(function (t) { byId[t.id] = t; });

  /* 인터랙션 장면 100 — Krocean/ppt-html-100-decks catalog.json (build_decks.py)
     문구·주소는 원본 값만 쓴다. 한 글자도 지어내지 않는다. */
  var K = window.DECK_DATA || { decks: [], fields: [], kinds: [] };
  var decks = K.decks || [];
  var FIELD_NAME = {}, KIND_NAME = {};
  (K.fields || []).forEach(function (f) { FIELD_NAME[f.id] = f.name; });
  (K.kinds || []).forEach(function (k) { KIND_NAME[k.key] = k.label; });

  var state = {
    theme: byId['kitech'] || themes[0],
    filter: { q: '', group: '', cat: '', style: '', dark: false },
    deckFilter: { q: '', field: '' },
    scene: null, interaction: '', interactionEdited: false, briefUndo: null, deckShown: 9,
    brief: { who_goal: '', first_screen: '', order: '', style: '', drop: '' },
    feelText: '', feel: null, feelDraft: null,
    title: '', memo: '',
    palette: null, palGroup: '', layouts: [],
    target: 'claude', format: 'html_slide',
    opts: {
      slides: 10, purpose: 'report', audience: 'general', tone: 'formal', density: 'normal',
      mood: 'auto', visuals: 'icons', elements: 'normal', notes: 'normal', language: 'ko',
      field: 'auto', closing: 'thanks', toc: true, dividers: false, footnotes: false,
      presenter: '', org: '', date: '', shapes: []
    }
  };

  /* ───────── 필터 UI ───────── */
  function chip(label, pressed, attrs) {
    return '<button type="button" class="chip" aria-pressed="' + (pressed ? 'true' : 'false') + '" ' + (attrs || '') + '>' + label + '</button>';
  }

  function renderGroups() {
    var html = chip('전체 <small>317</small>', state.filter.group === '', 'data-group=""');
    D.groups.forEach(function (g) {
      html += chip(g.name + ' <small>' + g.n + '</small>', state.filter.group === g.name, 'data-group="' + esc(g.name) + '"');
    });
    $('groupChips').innerHTML = html;
  }

  function renderCats() {
    var html = chip('전체 카테고리', state.filter.cat === '', 'data-cat=""');
    D.categories.forEach(function (c) {
      html += chip(c.name + ' <small>' + c.n + '</small>', state.filter.cat === c.name, 'data-cat="' + esc(c.name) + '"');
    });
    $('catChips').innerHTML = html;
  }

  function renderStyles() {
    var sel = $('styleSel');
    var html = '<option value="">전체 스타일 (37)</option>';
    D.styles.forEach(function (s) {
      html += '<option value="' + esc(s.name) + '">' + esc(s.name) + ' · ' + s.n + '</option>';
    });
    sel.innerHTML = html;
    sel.value = state.filter.style;
  }

  function renderFields() {
    var sel = $('field');
    sel.innerHTML = Object.keys(S.FIELD_LABEL).map(function (k) {
      return '<option value="' + k + '">' + S.FIELD_LABEL[k] + '</option>';
    }).join('');
  }

  /* ───────── 테마 그리드 ───────── */
  /* 검색 동의어 — 같은 뜻의 우리말·외래어를 한 묶음으로 본다 (예: 파랑 ↔ 블루 ↔ blue) */
  var SYNONYMS = [
    ['파랑', '파란', '블루', 'blue', '남색', '네이비', 'navy'],
    ['빨강', '빨간', '레드', 'red'],
    ['초록', '녹색', '그린', 'green'],
    ['노랑', '노란', '옐로', '옐로우', 'yellow'],
    ['보라', '퍼플', 'purple', '바이올렛', 'violet'],
    ['어두운', '어둡', '다크', 'dark', '검정', '검은', '블랙', 'black'],
    ['밝은', '밝', '라이트', 'light', '흰', '화이트', 'white'],
    ['미니멀', '심플', 'simple', 'minimal', '깔끔', '단순'],
    ['명조', '세리프', 'serif'],
    ['고딕', '산세리프', 'sans'],
    ['고급', '럭셔리', 'luxury', '프리미엄'],
    ['테크', '기술', 'tech', '테크노'],
    ['카드뉴스', '카드', 'card'],
    ['스위스', '격자', 'grid', 'swiss'],
    ['종이', '페이퍼', 'paper', '인쇄'],
    ['유리', '글래스', 'glass'],
    ['네온', 'neon', 'glow'],
    ['파스텔', 'pastel'],
    ['레트로', 'retro', '복고'],
    ['학술', '논문', 'academic', 'paper']
  ];
  var SYN_INDEX = {};
  SYNONYMS.forEach(function (group) { group.forEach(function (w) { SYN_INDEX[w] = group; }); });

  /* 검색어를 낱말로 나눠, 낱말마다 동의어 중 하나라도 걸리면 맞는 것으로 본다 */
  function matchQuery(hay, q) {
    var tokens = q.split(/\s+/).filter(Boolean);
    if (!tokens.length) return true;
    return tokens.every(function (tk) {
      var group = SYN_INDEX[tk];
      if (!group) return hay.indexOf(tk) >= 0;
      for (var i = 0; i < group.length; i++) { if (hay.indexOf(group[i]) >= 0) return true; }
      return false;
    });
  }

  function matches(t) {
    var f = state.filter, q = f.q.toLowerCase();
    if (f.group && t.group !== f.group) return false;
    if (f.cat && t.category !== f.cat) return false;
    if (f.style && t.styleLabel !== f.style) return false;
    if (f.dark && !t.dark) return false;
    if (q) {
      var hay = (t.name + ' ' + t.styleLabel + ' ' + t.category + ' ' + t.styleDesc + ' ' + t.id + ' ' + t.group).toLowerCase();
      if (!matchQuery(hay, q)) return false;
    }
    return true;
  }

  function cardHtml(t) {
    var sel = t.id === state.theme.id;
    var s = 'background:' + t.bg + ';color:' + t.text + ';font-family:' + t.fontDisplay;
    return '<button type="button" class="tcard" role="option" aria-selected="' + sel + '" data-id="' + esc(t.id) + '" title="' + esc(t.name + ' · ' + t.styleLabel) + '">' +
      '<span class="tsw" style="' + esc(s) + '">' +
        '<span class="t1">' + esc(t.name) + '</span>' +
        '<span class="t2" style="color:' + t.text + '">' + esc(t.styleLabel) + '</span>' +
        '<span class="tc" style="background:' + t.surface + ';border:1px solid ' + (t.border || 'rgba(0,0,0,.12)') + '"></span>' +
        '<span class="tb" style="background:' + t.accent + '"></span>' +
      '</span>' +
      '<span class="tname">' + esc(t.name) + '</span>' +
      '<span class="tmeta"><i class="tdot" style="background:' + t.accent + '"></i>' + esc(t.styleLabel) + '</span>' +
    '</button>';
  }

  var PAGE = 48, shown = PAGE;

  function renderGrid(reset) {
    if (reset) shown = PAGE;
    var list = themes.filter(matches);
    var part = list.slice(0, shown);
    $('grid').innerHTML = part.map(cardHtml).join('');
    $('gridEmpty').hidden = list.length > 0;
    var more = $('moreBtn');
    if (list.length > shown) {
      more.hidden = false;
      more.textContent = '더 보기 — ' + (list.length - shown) + '종 남음 (전체 ' + list.length + '종)';
    } else {
      // 숨길 때는 남은 종수 문구도 지운다(숨은 버튼에 옛 상태가 남지 않게)
      more.hidden = true;
      more.textContent = '더 보기';
    }
    $('themeCount').textContent = list.length === themes.length ? themes.length + '종' : list.length + ' / ' + themes.length + '종';
    $('filterNote').textContent = state.filter.q || state.filter.cat || state.filter.style || state.filter.dark || state.filter.group
      ? list.length + '종 표시 중' : '';
  }

  function selectTheme(id) {
    var t = byId[id];
    if (!t) return;
    state.theme = t;
    var nodes = $('grid').querySelectorAll('.tcard');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].setAttribute('aria-selected', nodes[i].getAttribute('data-id') === id ? 'true' : 'false');
    }
    paintTheme();
    syncPreview(true);
    updateOut();
  }

  /* ───────── 인터랙션 장면 그리드 ───────── */
  var DECK_PAGE = 9;

  function renderFieldChips() {
    var html = chip('전체 <small>' + decks.length + '</small>', state.deckFilter.field === '', 'data-field=""');
    (K.fields || []).forEach(function (f) {
      html += chip(f.id + ' ' + f.name + ' <small>' + f.n + '</small>', state.deckFilter.field === f.id, 'data-field="' + f.id + '"');
    });
    $('fieldChips').innerHTML = html;
  }

  function deckHay(d) {
    return (d.title + ' ' + d.genre + ' ' + d.field + ' ' + (FIELD_NAME[d.field] || '') + ' ' + d.topic + ' ' +
      d.scene + ' ' + d.audience + ' ' + d.goal + ' ' + (d.titles || []).join(' ') + ' ' + (d.feats || []).join(' ') +
      ' ' + (d.kinds || []).map(function (k) { return KIND_NAME[k] || k; }).join(' ')).toLowerCase();
  }

  function deckMatch(d) {
    var f = state.deckFilter, q = f.q.toLowerCase().trim();
    if (f.field && d.field !== f.field) return false;
    if (!q) return true;
    var hay = deckHay(d);
    return q.split(/\s+/).filter(Boolean).every(function (tk) { return hay.indexOf(tk) >= 0; });
  }

  function kindChips(d, max) {
    return (d.kinds || []).slice(0, max).map(function (k) {
      return '<span class="dkind">' + esc(KIND_NAME[k] || k) + '</span>';
    }).join('');
  }

  function deckCardHtml(d) {
    var sel = state.scene && state.scene.id === d.id;
    return '<button type="button" class="dcard" role="option" aria-selected="' + (sel ? 'true' : 'false') + '" data-deck="' + d.id + '" title="' + esc(d.title) + '">' +
      '<span class="dtop"><span class="dfield">' + esc(d.field) + '</span>' +
        '<span class="dgenre">' + esc(d.genre) + '</span>' +
        '<span class="dpages">' + d.pages + '장</span></span>' +
      '<span class="dtitle">' + esc(d.title) + '</span>' +
      '<span class="dkinds">' + kindChips(d, 2) + '</span>' +
    '</button>';
  }

  function renderDeckGrid(reset) {
    if (reset) state.deckShown = DECK_PAGE;
    var list = decks.filter(deckMatch);
    $('deckGrid').innerHTML = list.slice(0, state.deckShown).map(deckCardHtml).join('');
    $('deckEmpty').hidden = list.length > 0;
    var more = $('deckMore');
    if (list.length > state.deckShown) {
      more.hidden = false;
      more.textContent = '더 보기 — ' + (list.length - state.deckShown) + '장면 남음 (전체 ' + list.length + ')';
    } else {
      more.hidden = true;
      more.textContent = '더 보기';
    }
    $('sceneCount').textContent = list.length === decks.length
      ? decks.length + '장면'
      : list.length + ' / ' + decks.length + '장면';
  }

  function markSceneSelected() {
    var nodes = $('deckGrid').querySelectorAll('.dcard');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].setAttribute('aria-selected', state.scene && nodes[i].getAttribute('data-deck') === String(state.scene.id) ? 'true' : 'false');
    }
  }

  function paintScene() {
    var d = state.scene, box = $('scenePick');
    if (!d) { box.hidden = true; return; }
    box.hidden = false;
    $('spBadge').textContent = d.field + ' · ' + (FIELD_NAME[d.field] || '') + ' · ' + d.genre;
    $('spTitle').textContent = d.title;
    $('spMeta').textContent = d.pages + '장' + (d.audience ? ' · ' + d.audience : '') + (d.goal ? ' · 목표: ' + d.goal : '');
    $('spScene').textContent = d.scene;
    $('spLost').textContent = d.lost;
    $('spKinds').innerHTML = (d.kinds || []).map(function (k) {
      return '<span class="dkind">' + esc(KIND_NAME[k] || k) + '</span>';
    }).join('');
    $('spView').href = d.view;
    $('spPptm').href = d.pptm;
    $('spWeb').href = d.web;
    $('spStatus').textContent = '';
    $('spStatus').classList.remove('err');
    $('spUndo').hidden = !state.briefUndo;
  }

  function selectScene(id) {
    var d = decks.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    state.scene = d;
    if (!state.interaction.trim() || !state.interactionEdited) {
      state.interaction = d.scene;
      state.interactionEdited = false;
      $('interaction').value = d.scene;
    }
    paintScene();
    markSceneSelected();
    updateOut();
  }

  function clearScene() {
    state.scene = null;
    if (!state.interactionEdited) { state.interaction = ''; $('interaction').value = ''; }
    paintScene();
    markSceneSelected();
    updateOut();
  }

  function briefClip(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n - 1).replace(/[\s,·]+$/, '') + '…' : s;
  }

  /* 목록은 항목 단위로 자른다 — "…원 견…"처럼 낱말 중간에서 끊기지 않게 */
  function briefList(items, n) {
    var out = '';
    for (var i = 0; i < items.length; i++) {
      var next = out ? out + ', ' + items[i] : String(items[i]);
      if (next.length > n) return out ? out + '…' : briefClip(items[i], n);
      out = next;
    }
    return out;
  }

  function setBrief(inputId, key, val) {
    state.brief[key] = val;
    $(inputId).value = val;
  }

  /* 고른 장면을 5줄 기획에 채운다 — 사용자가 이미 쓴 값은 되돌리기로 복구한다 */
  function applyScene() {
    var d = state.scene;
    if (!d) return;
    state.briefUndo = {
      who_goal: state.brief.who_goal, first_screen: state.brief.first_screen,
      order: state.brief.order, interactionEdited: state.interactionEdited
    };
    setBrief('briefWho', 'who_goal', briefClip([d.audience, d.goal].filter(Boolean).join(' · '), 118));
    setBrief('briefFirst', 'first_screen', briefClip(d.title, 118));
    setBrief('briefOrder', 'order', briefList(d.titles || [], 118));
    if (!state.interaction.trim()) { state.interaction = d.scene; $('interaction').value = d.scene; }
    countBrief();
    $('spUndo').hidden = false;
    $('spStatus').classList.remove('err');
    $('spStatus').textContent = '2) 첫 화면 · 3) 구역 순서 · 1) 보는 사람을 채웠습니다. 프롬프트에도 이 장면과 예제 주소가 들어갑니다.';
    updateOut();
  }

  function undoScene() {
    var u = state.briefUndo;
    if (!u) return;
    setBrief('briefWho', 'who_goal', u.who_goal || '');
    setBrief('briefFirst', 'first_screen', u.first_screen || '');
    setBrief('briefOrder', 'order', u.order || '');
    state.briefUndo = null;
    $('spUndo').hidden = true;
    $('spStatus').textContent = '반영 전 값으로 되돌렸습니다.';
    countBrief();
    updateOut();
  }

  function paintTheme() {
    var t = state.theme;
    var p = currentPalette();
    $('pvName').textContent = p ? p.name : t.name;
    $('pvStyle').textContent = p ? (t.name + ' · 팔레트 ' + p.name + ' 적용') : ((t.styleLabel || t.category) + ' · ' + t.group);
    $('pvFont').textContent = t.fontLabel || '—';
    $('pvDesc').textContent = p ? ('배경 ' + p.roles.bg + ' · 강조 ' + p.roles.accent + ' · 딥 ' + p.roles.deep) : (t.styleDesc || t.styleLabel || '—');
    var tok = p
      ? [['바탕', p.roles.bg], ['서피스', p.roles.surface], ['틴트', p.roles.tint], ['포인트', p.roles.accent], ['잉크', p.roles.ink], ['딥', p.roles.deep]]
      : [['바탕', t.bg], ['카드', t.surface], ['포인트', t.accent], ['글자', t.text]];
    $('pvTokens').innerHTML = tok
      .map(function (x) {
        return '<span class="tok"><i style="background:' + x[1] + '"></i>' + x[0] + ' ' + String(x[1]).toUpperCase() + '</span>';
      }).join('');
    $('fileName').textContent = S.fileName(state);
    $('fileMeta').textContent = t.name + ' · ' + (t.styleLabel || t.category) + (p ? ' · ' + p.name : '') + ' → 파일명';
  }

  /* ───────── 미리보기 iframe ───────── */
  var pvReady = false, pvSlide = 0, pvTotal = 4;
  var pv = $('pv');
  var ORIGIN = location.origin;            // 같은 출처(이 페이지)에서만 주고받는다
  var SAME_ORIGIN = !!ORIGIN && ORIGIN !== 'null';   // file:// 은 교차 출처로 취급

  function post(msg) {
    if (!pv.contentWindow || !SAME_ORIGIN) return;
    try { pv.contentWindow.postMessage(msg, ORIGIN); } catch (e) { /* 미리보기 없음 */ }
  }

  function syncPreview(withSample) {
    var p = currentPalette();
    var msg = { type: 'sps:set', theme: state.theme.id, slide: pvSlide, palette: p ? p.roles : null };
    if (withSample) {
      var t = (state.title || '').trim();
      msg.sample = { title: t ? t.slice(0, 42) : '', lede: '', kicker: '' };
    }
    post(msg);
  }

  pv.addEventListener('load', function () { pvReady = true; syncPreview(true); });
  window.addEventListener('message', function (ev) {
    if (!SAME_ORIGIN || ev.origin !== ORIGIN || ev.source !== pv.contentWindow) return;
    var d = ev.data || {};
    if (d.type === 'sps:ready') {
      pvReady = true; pvTotal = d.total || 4; syncPreview(true);
    } else if (d.type === 'sps:slide' && typeof d.index === 'number') {
      pvSlide = d.index; pvTotal = d.total || pvTotal; paintIdx();
    }
  });

  function paintIdx() { $('pvIdx').textContent = (pvSlide + 1) + ' / ' + pvTotal; }
  $('pvPrev').addEventListener('click', function () {
    pvSlide = (pvSlide - 1 + pvTotal) % pvTotal; post({ type: 'sps:slide', slide: pvSlide }); paintIdx();
  });
  $('pvNext').addEventListener('click', function () {
    pvSlide = (pvSlide + 1) % pvTotal; post({ type: 'sps:slide', slide: pvSlide }); paintIdx();
  });

  /* ───────── 6단 램프 팔레트 22종 (data/palettes.js) ─────────
     state.palette 에 id 를 넣으면 S.buildDoc 이 테마 색 토큰을 그 램프로 바꿔 쓰고,
     .md 프롬프트에 역할별 HEX 표를 넣습니다. 고르지 않으면 null 이라 기존과 똑같습니다. */
  var PL = window.SPS_PALETTES || { palettes: [], groups: [], roleOrder: [], roleLabels: {} };
  var palMap = {};
  (PL.palettes || []).forEach(function (p) { palMap[p.id] = p; });

  function currentPalette() { return state.palette ? palMap[state.palette] || null : null; }

  function renderPalGroups() {
    var html = chip('전체 <small>' + PL.palettes.length + '</small>', state.palGroup === '', 'data-palgroup=""');
    (PL.groups || []).forEach(function (g) {
      html += chip(g.name + ' <small>' + g.n + '</small>', state.palGroup === g.id, 'data-palgroup="' + g.id + '"');
    });
    $('palGroupChips').innerHTML = html;
  }

  function renderPalGrid() {
    var list = PL.palettes.filter(function (p) { return !state.palGroup || p.group === state.palGroup; });
    $('palGrid').innerHTML = list.map(function (p) {
      var sel = state.palette === p.id;
      var ramp = p.ramp.map(function (h) { return '<i style="background:' + h + '"></i>'; }).join('');
      return '<button type="button" class="pal-card" role="option" aria-selected="' + sel + '" aria-pressed="' + sel + '" data-pal="' + p.id + '" title="' + esc(p.name + ' · ' + p.use) + '">' +
        '<span class="pal-ramp">' + ramp + '</span>' +
        '<span class="pal-name">' + esc(p.name) + '</span>' +
        '<span class="pal-meta">' + esc(p.use) + ' · ' + (p.group === 'nature' ? '자연' : 'UI') + '</span>' +
        '<span class="pal-hex">' + esc(p.roles.bg) + ' → ' + esc(p.roles.deep) + '</span>' +
      '</button>';
    }).join('');
  }

  function paintPalDetail() {
    var p = currentPalette();
    var box = $('palDetail');
    $('paletteCount').textContent = p ? p.name : '기본 · 테마 색';
    if (!p) { box.hidden = true; return; }
    box.hidden = false;
    $('palDetailName').textContent = p.name;
    $('palDetailMeta').textContent = ' — ' + (p.group === 'nature' ? '자연 사진' : 'UI·디지털') + ' · ' + p.source + ' · ' + p.use;
    var rl = PL.roleLabels || {};
    $('palRoles').innerHTML = (PL.roleOrder || []).map(function (k) {
      var lab = rl[k] || [k, k, ''];
      return '<span class="pal-role" title="' + esc(lab[2]) + '"><i style="background:' + p.roles[k] + '"></i><b>' + esc(lab[0]) + '</b><em>' + esc(lab[1]) + '</em><code>' + esc(p.roles[k]) + '</code></span>';
    }).join('');
  }

  function selectPalette(id) {
    state.palette = id && palMap[id] ? id : null;
    var nodes = $('palGrid').querySelectorAll('.pal-card');
    for (var i = 0; i < nodes.length; i++) {
      var on = nodes[i].getAttribute('data-pal') === state.palette;
      nodes[i].setAttribute('aria-selected', on ? 'true' : 'false');
      nodes[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    paintPalDetail();
    paintTheme();
    syncPreview(false);
    updateOut();
  }

  /* ───────── 레이아웃 기준 프리셋 4종 (S.LAYOUTS) ───────── */
  var LAYOUT_MOCK = {
    decision: '<span class="lm lm-decision"><b>340</b><i>↑ 20.4%</i><u>Needs you 3</u></span>',
    timing: '<span class="lm lm-timing"><b>28/100</b><i>●●●○</i><u>물타기 금지</u></span>',
    ring: '<span class="lm lm-ring"><i></i><b>6칸</b><u>✓</u></span>',
    steps: '<span class="lm lm-steps"><i></i><i></i><i></i><b>→</b></span>'
  };

  function renderLayouts() {
    var L = (window.SPS && window.SPS.LAYOUTS) || [];
    $('layoutGrid').innerHTML = L.map(function (x) {
      var on = state.layouts.indexOf(x.key) >= 0;
      return '<button type="button" class="lay-card" data-layout="' + x.key + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="lay-mock">' + (LAYOUT_MOCK[x.key] || '') + '</span>' +
        '<span class="lay-name">' + esc(x.label) + '</span>' +
        '<span class="lay-sub">' + esc(x.family) + '</span></button>';
    }).join('');
  }

  function toggleLayout(key) {
    var i = state.layouts.indexOf(key);
    if (i >= 0) state.layouts.splice(i, 1); else state.layouts.push(key);
    renderLayouts();
    updateOut();
  }

  /* ───────── 느낌 말 ───────── */
  function renderFeel(result) {
    var box = $('feelCard');
    if (!result) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    if (!result.matched) {
      box.innerHTML = '<p class="msg">' + esc(result.message) + '</p>';
      return;
    }
    var lines = result.lines.map(function (l) {
      return '<li><span class="w">' + esc(l.where) + '</span><span>' + esc(l.what) +
        (l.how ? ' <code>' + esc(l.how) + '</code>' : '') + '</span></li>';
    }).join('');
    box.innerHTML =
      '<h4>' + esc((result.titles || []).join(' · ')) + ' — 이렇게 반영합니다</h4>' +
      '<ul>' + lines + '</ul>' +
      (result.drop && result.drop.length ? '<p class="drop">빼기: ' + esc(result.drop.join(', ')) + '</p>' : '') +
      '<div class="feel-actions"><button type="button" class="btn small accent" id="feelApply">.md에 반영</button>' +
      '<button type="button" class="btn small ghost" id="feelCancel">지우기</button>' +
      '<span class="msg">' + esc(result.message) + '</span></div>';
    $('feelApply').addEventListener('click', function () {
      state.feel = result;
      applyFeelPatch(result.patch || {}, result.mood);
      $('feelApply').textContent = '반영됨 ✓';
      $('feelApply').disabled = true;
      updateOut();
    });
    $('feelCancel').addEventListener('click', function () {
      state.feel = null; state.feelText = ''; $('feelInput').value = '';
      renderFeel(null); updateOut();
    });
  }

  function applyFeelPatch(patch, mood) {
    if (mood && mood !== 'auto' && S.MOOD_RULES[mood]) { state.opts.mood = mood; $('mood').value = mood; }
    var map = { density: 'density', elements: 'elements', tone: 'tone', visuals: 'visuals' };
    Object.keys(map).forEach(function (k) {
      if (patch[k] && $(map[k])) { state.opts[map[k]] = patch[k]; $(map[k]).value = patch[k]; }
    });
    if (patch.footnotes) { state.opts.footnotes = true; $('footnotes').checked = true; }
    if (patch.track === 'report') { setFormat('html_report'); }
    if (patch.density) syncOpts();
  }

  /* ───────── 프리셋 ───────── */
  var PRESETS = {
    exec: { slides: 8, purpose: 'report', audience: 'executive', density: 'light', elements: 'normal', tone: 'formal',
      brief: { who_goal: '임원 · 예산 승인', first_screen: '결론 한 줄과 승인 요청', order: '요약, 성과, 원인, 계획', style: '남색 하나, 고딕, 은은한 페이드', drop: '배경 설명, 긴 인용' } },
    plan: { slides: 12, purpose: 'proposal', audience: 'executive', density: 'normal', elements: 'rich', tone: 'formal',
      brief: { who_goal: '경영진 · 사업 추진 승인', first_screen: '한 줄 목표와 기대 효과', order: '배경, 목표, 전략, 실행, 예산, 기대효과', style: '파랑 하나, 고딕, 절제된 강조', drop: '과장 표현, 이모지' } },
    proposal: { slides: 10, purpose: 'persuasion', audience: 'customer', density: 'normal', elements: 'normal', tone: 'formal',
      brief: { who_goal: '고객사 담당자 · 도입 검토', first_screen: '고객의 문제를 한 줄로', order: '문제, 해결책, 효과, 차별점, 절차, 가격', style: '한 색 강조, 고딕, 짧은 문장', drop: '내부 용어, 회사 자랑' } },
    edu: { slides: 12, purpose: 'education', audience: 'student', density: 'normal', elements: 'minimal', tone: 'friendly',
      brief: { who_goal: '교육생 · 개념 이해', first_screen: '이 강의에서 배우는 것 한 줄', order: '목표, 개념, 예시, 실습, 정리', style: '밝은 색 하나, 고딕, 쉬운 말', drop: '전문 용어 남발, 긴 표' } },
    company: { slides: 10, purpose: 'promotion', audience: 'customer', density: 'normal', elements: 'normal', tone: 'friendly',
      brief: { who_goal: '신규 고객 · 서비스 이해', first_screen: '우리가 푸는 문제 한 줄', order: '소개, 문제, 서비스, 강점, 연혁, 연락처', style: '대표 색 하나, 고딕, 단정하게', drop: '수치 자랑, 이모지' } },
    event: { slides: 6, purpose: 'report', audience: 'general', density: 'light', elements: 'minimal', tone: 'friendly',
      brief: { who_goal: '참석자 · 일정 확인', first_screen: '행사 한 줄 소개와 일시', order: '개요, 프로그램, 준비, 역할', style: '한 색, 고딕, 밝게', drop: '긴 설명' } }
  };

  function applyPreset(key) {
    var p = PRESETS[key];
    if (!p) return;
    state.opts.slides = p.slides; $('slides').value = String(p.slides);
    state.opts.purpose = p.purpose; $('purpose').value = p.purpose;
    state.opts.audience = p.audience; $('audience').value = p.audience;
    state.opts.density = p.density; $('density').value = p.density;
    state.opts.elements = p.elements; $('elements').value = p.elements;
    state.opts.tone = p.tone; $('tone').value = p.tone;
    var map = [['briefWho', 'who_goal'], ['briefFirst', 'first_screen'], ['briefOrder', 'order'], ['briefStyle', 'style'], ['briefDrop', 'drop']];
    map.forEach(function (m) {
      state.brief[m[1]] = p.brief[m[1]] || '';
      $(m[0]).value = state.brief[m[1]];
    });
    countBrief(); updateOut();
  }

  /* ───────── 옵션 읽기 ───────── */
  function readOpts() {
    ['slides', 'purpose', 'audience', 'tone', 'density', 'mood', 'visuals', 'elements', 'notes', 'language', 'field', 'closing'].forEach(function (k) {
      var el = $(k);
      if (el) state.opts[k] = (k === 'slides') ? parseInt(el.value, 10) || 10 : el.value;
    });
    state.opts.toc = $('toc').checked;
    state.opts.dividers = $('dividers').checked;
    state.opts.footnotes = $('footnotes').checked;
    state.opts.presenter = $('presenter').value.trim();
    state.opts.org = $('org').value.trim();
    state.opts.date = $('date').value.trim();
  }

  function syncOpts() {
    ['slides', 'purpose', 'audience', 'tone', 'density', 'mood', 'visuals', 'elements', 'notes', 'language', 'field', 'closing'].forEach(function (k) {
      if ($(k)) $(k).value = String(state.opts[k]);
    });
    $('toc').checked = !!state.opts.toc;
    $('dividers').checked = !!state.opts.dividers;
    $('footnotes').checked = !!state.opts.footnotes;
  }

  function countBrief() {
    var n = Object.keys(state.brief).filter(function (k) { return (state.brief[k] || '').trim(); }).length;
    $('planCount').textContent = '5줄 기획 ' + n + '/5';
  }

  /* ───────── 설계 규칙(SLIDESIGN v2.0) 패널 ───────── */
  function specRow(a, b, c) {
    return '<div class="spec-row"><b>' + esc(a) + '</b><code>' + esc(b) + '</code><span>' + esc(c) + '</span></div>';
  }

  function renderSpec() {
    var P = S.SPEC, cv = P.canvas;
    $('specFacts').innerHTML = [
      ['캔버스', cv.w + '×' + cv.h], ['안전 여백', cv.padX + ' / ' + cv.padY], ['거터', cv.gap + 'px'],
      ['그리드', cv.cols + '열'], ['카드', '4·6·12열'], ['비우는 여백', cv.free + '%'],
      ['타입', P.types.length + '토큰'], ['구성 요소', P.components.length + '종'],
      ['모션', P.motions.length + '종'], ['장 유형', P.pages.length + '종'], ['금지', P.donts.length + '종']
    ].map(function (x) {
      return '<span class="spec-fact"><i>' + esc(x[0]) + '</i>' + esc(x[1]) + '</span>';
    }).join('');

    $('specTypes').innerHTML = P.types.map(function (x) {
      return specRow(x.token, x.size, x.use + ' · ' + x.weight + ' / ' + x.lh);
    }).join('');
    $('specLimits').innerHTML = P.limits.map(function (x) {
      return specRow(x[0], x[1], x[2]);
    }).join('');
    $('specNames').innerHTML = '모션 엔진 ' + P.motions.length + '종 — ' + esc(P.motions.map(function (m) { return m[0]; }).join(' · ')) +
      '<br>장 유형 ' + P.pages.length + '종 — ' + esc(P.pages.map(function (p) { return p[0]; }).join(' · ')) +
      '<br>말줄임(...) 절대 금지 · 한 장에 강조색 한 곳 · 인쇄에서도 출처와 쪽번호 유지';
  }

  /* ───────── 장 모양 칩 ───────── */
  function renderShapes() {
    $('shapeChips').innerHTML = S.SHAPES.map(function (s) {
      var on = state.opts.shapes.indexOf(s.key) >= 0;
      return chip(esc(s.label), on, 'data-shape="' + esc(s.key) + '"');
    }).join('');
  }

  /* ───────── 대상 AI · 출력 형식 ───────── */
  function renderTargets() {
    $('aiGrid').innerHTML = Object.keys(S.TARGETS).map(function (k) {
      var t = S.TARGETS[k];
      return '<button type="button" class="pick" role="radio" aria-checked="' + (state.target === k) + '" data-target="' + k + '">' +
        '<b>' + esc(t.label) + '</b><span>' + esc(t.tag) + '</span>' +
        (t.notice ? '<span class="pick-warn"><span aria-hidden="true">⚠</span> ' + esc(t.notice) + '</span>' : '') +
        '</button>';
    }).join('');
  }

  function renderFormats() {
    var t = S.TARGETS[state.target] || {};
    $('fmtGrid').innerHTML = Object.keys(S.FORMATS).map(function (k) {
      var f = S.FORMATS[k], dis = !S.isFormatAllowed(state, k);
      return '<button type="button" class="pick' + (dis ? ' disabled' : '') + '" role="radio" aria-checked="' + (S.effectiveFormat(state) === k) + '"' +
        ' data-format="' + k + '"' + (dis ? ' aria-disabled="true" tabindex="-1"' : '') + '>' +
        '<b>' + esc(f.card || f.label) + '</b><span>' + (dis ? '<span class="pick-note">HTML 미지원</span> ' : '') + esc(f.cardSub || f.short) + '</span></button>';
    }).join('');
    // 안내문은 실제로 열려 있는 형식을 그대로 적는다(발표 대본 포함)
    var note = '';
    if (!t.html) {
      var allowed = S.allowedFormats(state).map(function (k) { return S.FORMATS[k].card || S.FORMATS[k].label; });
      note = t.label + '은(는) HTML을 받지 못해 텍스트 형식만 씁니다 — 쓸 수 있는 형식: ' + allowed.join(' · ');
    }
    $('fmtNote').textContent = note;
  }

  var formatAuto = false;

  function setFormat(k) {
    if (!S.FORMATS[k] || !S.isFormatAllowed(state, k)) return;
    formatAuto = false;
    state.format = k;
    renderFormats();
    updateOut();
  }

  /* ───────── 결과 만들기 ───────── */
  var rafId = 0, lastDoc = null;

  function n(x) { return Number(x || 0).toLocaleString('ko-KR'); }

  function updateOut() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function () {
      rafId = 0;
      var doc = S.buildDoc(state);
      lastDoc = doc;
      var nlm = state.target === 'notebooklm';
      $('mdOut').textContent = doc.fileText;
      $('mdCount').textContent = '프롬프트 ' + n(doc.chars.prompt) + '자 / 파일 ' + n(doc.chars.file) + '자';
      $('fileName').textContent = doc.fileName;
      $('fileIcon').textContent = doc.icon;
      // 복사되는 글자와 내려받는 파일 글자를 따로, 정확히 보여 준다
      $('copyMeta').textContent = nlm
        ? '소스 .md ' + n(doc.chars.file) + '자 · Studio 지시문 ' + n(doc.chars.instr) + '자'
        : '복사되는 프롬프트 ' + n(doc.chars.prompt) + '자 · 내려받는 파일 ' + n(doc.chars.file) + '자';
      if (nlm) {
        $('nlmSrcOut').textContent = doc.fileText;
        $('nlmInstrOut').textContent = doc.instr;
        $('nlmSrcMeta').textContent = doc.fileName + ' · ' + n(doc.chars.file) + '자';
        $('nlmInstrMeta').textContent = n(doc.chars.instr) + '자 · ' + doc.instr.trim().split('. ').filter(Boolean).length + '문장';
      }
      var extLabel = doc.ext === 'txt' ? '.txt 다운로드' : '.md 다운로드';
      $('dlBtn').textContent = extLabel;
      $('dlBtn2').textContent = nlm ? '파일 다운로드' : extLabel;
      $('mainActions').hidden = nlm;
      $('nlmBox').hidden = !nlm;
      $('footNote').textContent = nlm ? ' 다만 NotebookLM에 올리면 입력 내용이 Google 계정으로 전송·저장됩니다.' : '';
      var specNote = $('specNote');
      if (specNote) {
        var fk = S.effectiveFormat(state);
        specNote.textContent = fk === 'script_txt'
          ? '발표 대본 TXT에는 디자인 규격을 넣지 않고 대본만 만듭니다.'
          : fk === 'pphtml'
            ? '이 프롬프트에는 PPHTML-BD 지시문(.pptm + 웹 .html)과 SLIDESIGN v2.0 규격이 함께 들어갑니다 — ' + S.SPEC.canvas.w + '×' + S.SPEC.canvas.h + ' · 타입 ' + S.SPEC.types.length + '토큰 · 장 유형 ' + S.SPEC.pages.length + '종.'
            : '이 프롬프트에는 SLIDESIGN v2.0이 들어갑니다 — ' + S.SPEC.canvas.w + '×' + S.SPEC.canvas.h + ' · 타입 ' + S.SPEC.types.length + '토큰 · 글자 수 한도 ' + S.SPEC.limits.length + '항목 · 구성 요소 ' + S.SPEC.components.length + '종 · 모션 ' + S.SPEC.motions.length + '종 · 장 유형 ' + S.SPEC.pages.length + '종.';
      }
      var pb = $('pphtmlBox');
      if (pb) pb.hidden = S.effectiveFormat(state) !== 'pphtml';
      var cb2 = $('copyBtn2');
      cb2.removeAttribute('data-label');
      cb2.textContent = nlm ? '소스 .md 복사' : '프롬프트 복사';
    });
  }

  function setStatus(text, err) {
    var st = $('status');
    st.textContent = text;
    st.classList.toggle('err', !!err);
  }

  /* 누른 버튼만 잠깐 '복사됨 ✓'로 바꾼다 */
  function markCopied(btn) {
    if (!btn) return;
    if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent);
    btn.textContent = '복사됨 ✓';
    btn.classList.add('copied');
    setTimeout(function () {
      btn.textContent = btn.getAttribute('data-label') || '복사';
      btn.classList.remove('copied');
    }, 1800);
  }

  function copyText(text, btn, okMsg) {
    function done(ok) {
      if (ok) { markCopied(btn); setStatus(okMsg, false); }
      else setStatus('복사가 막혔습니다. 아래 「파일 미리보기」를 열어 직접 선택해 복사해 주세요.', true);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
    } else {
      done(fallbackCopy(text));
    }
  }

  /* kind: 'prompt'(프롬프트 전문) · 'source'(NotebookLM 소스 .md) · 'instr'(Studio 지시문) */
  function doCopy(btn, kind) {
    var doc = lastDoc || S.buildDoc(state);
    if (kind === 'instr') {
      copyText(doc.instr, btn,
        'Studio 지시문 ' + n(doc.chars.instr) + '자를 복사했습니다. NotebookLM Studio의 「Describe the slide deck」 입력란에 붙여넣으세요.');
      return;
    }
    if (kind === 'source') {
      copyText(doc.fileText, btn,
        '소스 .md ' + n(doc.chars.file) + '자를 복사했습니다. NotebookLM의 「소스 추가」에 붙여넣으세요. (Google 계정으로 전송·저장됩니다)');
      return;
    }
    copyText(doc.prompt, btn,
      '프롬프트 ' + n(doc.chars.prompt) + '자를 복사했습니다. ' + (S.TARGETS[state.target] || {}).label + '에 붙여넣으세요. (내려받는 파일은 ' + n(doc.chars.file) + '자)');
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function doDownload() {
    var doc = lastDoc || S.buildDoc(state);
    var blob = new Blob([doc.fileText], { type: doc.mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 400);
    setStatus(doc.fileName + ' 내려받는 중 — 저장 폴더를 확인해 주세요.', false);
  }

  /* ───────── 이벤트 연결 ───────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function bind() {
    $('helpBtn').addEventListener('click', function () {
      var h = $('helpBox');
      h.hidden = !h.hidden;
      this.setAttribute('aria-expanded', String(!h.hidden));
    });

    $('q').addEventListener('input', function () { state.filter.q = this.value.trim(); renderGrid(true); });
    $('resetFilter').addEventListener('click', function () {
      state.filter = { q: '', group: '', cat: '', style: '', dark: false };
      $('q').value = ''; $('styleSel').value = ''; $('darkOnly').checked = false;
      renderGroups(); renderCats(); renderGrid(true);
    });
    $('groupChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-group]'); if (!b) return;
      state.filter.group = b.getAttribute('data-group') === '' ? '' : b.getAttribute('data-group');
      renderGroups(); renderGrid(true);
    });
    $('catChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      state.filter.cat = b.getAttribute('data-cat') === '' ? '' : b.getAttribute('data-cat');
      renderCats(); renderGrid(true);
    });
    $('styleSel').addEventListener('change', function () { state.filter.style = this.value; renderGrid(true); });
    $('darkOnly').addEventListener('change', function () { state.filter.dark = this.checked; renderGrid(true); });
    $('moreBtn').addEventListener('click', function () { shown += PAGE; renderGrid(); });
    $('grid').addEventListener('click', function (e) {
      var b = e.target.closest('.tcard'); if (!b) return;
      selectTheme(b.getAttribute('data-id'));
    });

    /* 6단 램프 팔레트 22종 */
    $('palGroupChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-palgroup]'); if (!b) return;
      state.palGroup = b.getAttribute('data-palgroup');
      renderPalGroups(); renderPalGrid(); paintPalDetail();
    });
    $('palGrid').addEventListener('click', function (e) {
      var b = e.target.closest('.pal-card'); if (!b) return;
      var id = b.getAttribute('data-pal');
      selectPalette(state.palette === id ? null : id);
    });
    $('palClear').addEventListener('click', function () { selectPalette(null); });

    /* 레이아웃 기준 프리셋 4종 */
    $('layoutGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-layout]'); if (!b) return;
      toggleLayout(b.getAttribute('data-layout'));
    });

    /* 인터랙션 장면 100 */
    $('deckQ').addEventListener('input', function () { state.deckFilter.q = this.value.trim(); renderDeckGrid(true); });
    $('deckReset').addEventListener('click', function () {
      state.deckFilter = { q: '', field: '' };
      $('deckQ').value = '';
      renderFieldChips(); renderDeckGrid(true);
    });
    $('fieldChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-field]'); if (!b) return;
      state.deckFilter.field = b.getAttribute('data-field');
      renderFieldChips(); renderDeckGrid(true);
    });
    $('deckMore').addEventListener('click', function () { state.deckShown += DECK_PAGE; renderDeckGrid(); });
    $('deckGrid').addEventListener('click', function (e) {
      var b = e.target.closest('.dcard'); if (!b) return;
      selectScene(parseInt(b.getAttribute('data-deck'), 10));
    });
    $('spClear').addEventListener('click', clearScene);
    $('spApply').addEventListener('click', applyScene);
    $('spUndo').addEventListener('click', undoScene);
    $('interaction').addEventListener('input', function () {
      state.interaction = this.value;
      state.interactionEdited = true;
      updateOut();
    });

    $('title').addEventListener('input', function () {
      state.title = this.value; syncPreview(true); updateOut();
    });
    $('memo').addEventListener('input', function () { state.memo = this.value; updateOut(); });

    [['briefWho', 'who_goal'], ['briefFirst', 'first_screen'], ['briefOrder', 'order'], ['briefStyle', 'style'], ['briefDrop', 'drop']].forEach(function (m) {
      $(m[0]).addEventListener('input', function () {
        state.brief[m[1]] = this.value; countBrief(); updateOut();
      });
    });
    $('preset').addEventListener('change', function () { if (this.value) applyPreset(this.value); });

    $('feelBtn').addEventListener('click', function () {
      state.feelText = $('feelInput').value;
      var r = S.interpretFeel(state.feelText, state.opts);
      state.feel = null;
      renderFeel(r);
      if (!r.matched && r.concrete) { state.feel = r; updateOut(); }
    });
    $('feelInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); $('feelBtn').click(); }
    });

    ['slides', 'purpose', 'audience', 'tone', 'density', 'mood', 'visuals', 'elements', 'notes', 'language', 'field', 'closing',
     'toc', 'dividers', 'footnotes', 'presenter', 'org', 'date'].forEach(function (k) {
      $(k).addEventListener('change', function () { readOpts(); updateOut(); });
      $(k).addEventListener('input', function () { readOpts(); updateOut(); });
    });

    $('shapeChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-shape]'); if (!b) return;
      var k = b.getAttribute('data-shape'), i = state.opts.shapes.indexOf(k);
      if (i >= 0) state.opts.shapes.splice(i, 1); else state.opts.shapes.push(k);
      b.setAttribute('aria-pressed', i >= 0 ? 'false' : 'true');
      updateOut();
    });

    $('aiGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-target]'); if (!b) return;
      var before = state.format;
      state.target = b.getAttribute('data-target');
      var nodes = this.querySelectorAll('.pick');
      for (var i = 0; i < nodes.length; i++) nodes[i].setAttribute('aria-checked', String(nodes[i] === b));
      var tgt = S.TARGETS[state.target];
      if (!S.isFormatAllowed(state, state.format)) {
        state.format = S.effectiveFormat(state);          // 이 AI가 받지 못하는 형식이면 텍스트 형식으로 내린다
        formatAuto = !!(S.FORMATS[before] && S.FORMATS[before].html);
      } else if (tgt.html && formatAuto && !S.FORMATS[state.format].html) {
        state.format = 'html_slide'; formatAuto = false;    // HTML AI로 돌아오면 원래대로
      }
      renderFormats();
      updateOut();
    });
    $('fmtGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-format]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
      setFormat(b.getAttribute('data-format'));
    });

    function copyMain(btn) { doCopy(btn, state.target === 'notebooklm' ? 'source' : 'prompt'); }
    $('copyBtn').addEventListener('click', function () { copyMain(this); });
    $('copyBtn2').addEventListener('click', function () { copyMain(this); });   // 누른 버튼 자신만 바뀌게
    $('dlBtn').addEventListener('click', doDownload);
    $('dlBtn2').addEventListener('click', doDownload);
    $('nlmSrcCopy').addEventListener('click', function () { doCopy(this, 'source'); });
    $('nlmSrcDl').addEventListener('click', doDownload);
    $('nlmInstrCopy').addEventListener('click', function () { doCopy(this, 'instr'); });
  }

  /* ───────── 시작 ───────── */
  function init() {
    renderGroups(); renderCats(); renderStyles(); renderFields(); renderShapes(); renderSpec();
    renderPalGroups(); renderPalGrid(); paintPalDetail(); renderLayouts();
    renderTargets(); renderFormats();
    syncOpts(); countBrief();
    renderGrid();
    renderFieldChips(); renderDeckGrid();
    paintTheme(); paintIdx(); updateOut(); bind();
  }
  init();
})();
