'use strict';

/* 固定公式对照 and the reading instrument rail.
   - Any display equation (numbered or not) is pinned from its 符号 popover (a quiet 「固定」 beside ×).
     The reading surface stays clean: no hover box or tool bar over formulas. An equation without
     glossary symbols keeps only the small corner cue 「固定」 (same quiet style as the old 「符号」 cue).
   - Pins are keyed by the equation's anchor id; the visible label is its printed number, or 「式 n」.
   - Up to two equations can be pinned beside the text; the third pin evicts the oldest.
   - ≥1440px: a permanent right rail holds 对照公式 / 本节速跳 / 参考资料.
   - Medium widths: a 248px floating card column; the reading column yields left only while pins exist.
   - Narrow widths: a frosted strip under the top bar.
   - Rail and floating card can collapse into a slim right-edge tab (pin icon + count) without unpinning.
   Pins are remembered per lesson for this page session; the collapsed state for the whole session. See DESIGN.md「固定公式对照」. */
(() => {
  const MAX_PINS = 2;
  const RAIL_GAP = 36, SIDE_WIDTH = 248, SIDE_GAP = 28, EDGE = 16;
  const ICON = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 15v5"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    edge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 5 5-5 5"/><path d="M17 5v14"/></svg>'
  };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Shared motion tokens (styles.css :root) so cards, ghosts and the TOC move on the same rhythm as the CSS.
  const ms = (name, fallback) => { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)); return Number.isFinite(v) ? v : fallback; };
  const pinStorage = 'ln.formula-pins.v1';
  const memory = new Map(), positions = new Map();
  try {
    const saved = JSON.parse(sessionStorage.getItem(pinStorage) || '{}');
    Object.entries(saved).forEach(([key, pins]) => { if (Array.isArray(pins)) memory.set(key, pins.slice(-MAX_PINS)); });
  } catch {}
  const make = (tag, className, html) => { const e = document.createElement(tag); if (className) e.className = className; if (html != null) e.innerHTML = html; return e; };
  const button = (className, html, label) => { const b = make('button', className, html); b.type = 'button'; if (label) b.setAttribute('aria-label', label); return b; };
  const root = document.documentElement;
  let state = null;
  let railCollapsed = false;

  // Every display equation prepared by publication.js. Not every lesson writes data-equation:
  // most courses only get the printed number from the reference index, so never rely on it.
  const equations = () => state ? [...state.body.querySelectorAll('.paper-equation')] : [];
  let serial = 0;
  function keyOf(equation) {
    if (!equation.id) equation.id = 'formula-pin-source-' + (++serial);
    return equation.id;
  }
  function numberOf(equation) {
    if (!equation) return '';
    if (equation.dataset.equation) return equation.dataset.equation;
    const printed = equation.querySelector(':scope > .equation-number')?.textContent || '';
    return printed.replace(/^\s*[（(]\s*|\s*[)）]\s*$/g, '').trim();
  }
  // (2.2.4) for a numbered equation; 「式 n」 (n-th unnumbered display formula of the lesson) otherwise.
  function nameOf(equation) {
    const number = numberOf(equation);
    if (number) return number;
    const plain = equations().filter(e => !numberOf(e));
    return '式 ' + (plain.indexOf(equation) + 1);
  }
  function labelOf(equation) {
    const number = numberOf(equation);
    return number ? '(' + number + ')' : nameOf(equation);
  }
  // Accepts the anchor id, the printed number or the visible name (「式 1」).
  function equationOf(key) {
    if (!state || key == null) return null;
    key = String(key);
    const all = equations();
    return all.find(e => e.id === key) || all.find(e => numberOf(e) === key) || all.find(e => nameOf(e) === key) || null;
  }
  function sourceHeading(equation) {
    for (let node = equation; node && node !== state.body; node = node.previousElementSibling || node.parentElement) {
      if (/^H[23]$/.test(node.tagName) && !node.classList.contains('is-duplicate-title')) {
        const label = node.querySelector('.heading-number');
        return (label ? node.textContent.slice(label.textContent.length) : node.textContent).replace(/\s+/g, ' ').trim();
      }
    }
    return '';
  }
  // A visual copy of the rendered formula. Interactive and identifying attributes are removed
  // so the copy never duplicates ids or opens the glossary a second time.
  function mathClone(equation) {
    const source = equation?.querySelector('mjx-container, .katex-display, .katex, .math') || equation?.querySelector('.paper-equation-scroll');
    if (!source) return make('span');
    const copy = source.cloneNode(true);
    copy.style.removeProperty('zoom');
    copy.classList.remove('is-scrollable');
    [copy, ...copy.querySelectorAll('*')].forEach(node => {
      node.removeAttribute('id'); node.removeAttribute('tabindex'); node.removeAttribute('title');
      node.removeAttribute('aria-label'); node.removeAttribute('aria-haspopup');
      if (node.getAttribute('role') === 'link') node.removeAttribute('role');
      [...node.attributes].forEach(attr => { if (attr.name.startsWith('data-definition')) node.removeAttribute(attr.name); });
      node.classList?.remove('definition-symbol', 'definition-expression');
    });
    const frame = make('div', 'formula-clone'); frame.append(copy);
    return frame;
  }
  function showFormula(scroller, equation) {
    scroller.setAttribute('role', 'region');
    scroller.dataset.pinScroll = keyOf(equation);
    scroller.dataset.formulaLabel = labelOf(equation);
    scroller.replaceChildren(mathClone(equation));
  }
  function rememberScroll() {
    for (const scroller of activeScrollers()) {
      if (scroller.clientWidth && scroller.scrollWidth > scroller.clientWidth) positions.set(state.key + '/' + scroller.dataset.pinScroll, scroller.scrollLeft);
    }
  }
  function activeScrollers() {
    return (state?.mode === 'strip' ? state.strip : state?.rail)?.querySelectorAll('[data-pin-scroll]') || [];
  }
  function restoreScroll() {
    for (const scroller of activeScrollers()) scroller.scrollLeft = positions.get(state.key + '/' + scroller.dataset.pinScroll) || 0;
  }
  function labelScrollers() {
    for (const scroller of activeScrollers()) {
      const horizontal = scroller.scrollWidth > scroller.clientWidth;
      const vertical = scroller.scrollHeight > scroller.clientHeight;
      scroller.tabIndex = horizontal || vertical ? 0 : -1;
      scroller.setAttribute('aria-label', '对照 ' + scroller.dataset.formulaLabel + (horizontal && vertical ? '，可左右、上下滚动' : horizontal ? '，可左右滚动' : vertical ? '，可上下滚动' : ''));
      scroller.toggleAttribute('data-vertical-overflow', vertical);
    }
  }
  function legendFor(equation) {
    const ids = (equation.querySelector('[data-definition-list]')?.dataset.definitionList || '').split(' ').filter(Boolean);
    const entries = window.LN_GLOSSARY?.[state.course.id]?.entries || [];
    return ids.map(id => entries.find(entry => entry.id === id)).filter(Boolean);
  }

  /* ---------- layout ---------- */
  function measure() {
    const column = state.body.closest('.lesson-column');
    if (!column) return 'none';
    column.style.marginLeft = ''; column.style.marginRight = '';
    const width = innerWidth;
    if (width <= 720) return 'strip';
    root.classList.remove('has-reader-rail');
    const box = column.getBoundingClientRect();
    const main = column.closest('main'), styles = main && getComputedStyle(main);
    const minLeft = main ? main.getBoundingClientRect().left + parseFloat(styles.paddingLeft) : box.left;
    const room = main ? main.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight) : 0;
    if (width >= 1440 && room >= box.width + RAIL_GAP + 200) return 'rail';
    return minLeft + box.width + SIDE_GAP + SIDE_WIDTH + EDGE <= width ? 'side' : 'strip';
  }
  function layout() {
    if (!state?.body.isConnected) return;
    const mode = measure();
    if (mode !== state.mode) { rememberScroll(); state.mode = mode; build(); }
    else if (mode === 'rail') root.classList.add('has-reader-rail');
    place();
  }
  function place() {
    const { rail, body, mode, pins } = state;
    const column = body.closest('.lesson-column');
    root.classList.toggle('has-formula-pins', pins.length > 0);
    if (!column) return;
    column.style.marginLeft = ''; column.style.marginRight = '';
    if (mode === 'side' && pins.length && !railCollapsed) {
      const parent = column.parentElement.getBoundingClientRect(), width = column.getBoundingClientRect().width;
      const centred = parent.left + (parent.width - width) / 2, maxLeft = innerWidth - SIDE_WIDTH - EDGE - SIDE_GAP - width;
      const left = Math.max(parent.left, Math.min(centred, maxLeft));
      column.style.marginLeft = Math.round(left - parent.left) + 'px'; column.style.marginRight = '0';
    }
    if (mode === 'strip') {
      const strip = state.strip;
      labelScrollers();
      const hint = strip?.querySelector('.formula-strip-scroll-hint');
      if (hint) hint.hidden = !state.stripOpen || !strip.querySelector('.formula-strip-math').hasAttribute('data-vertical-overflow');
      const extra = strip && !strip.hidden ? strip.offsetHeight + 12 : 0;
      root.style.scrollPaddingTop = extra ? 'calc(var(--topbar-height) + ' + (extra + 4) + 'px)' : '';
      root.style.setProperty('--formula-strip-reserve', extra && state.stripOpen ? strip.offsetHeight + 'px' : '0px');
    } else {
      root.style.scrollPaddingTop = '';
      root.style.removeProperty('--formula-strip-reserve');
      labelScrollers();
    }
    spy();
  }

  /* ---------- rail ---------- */
  function build() {
    teardownChrome();
    const { mode, body } = state;
    if (mode === 'none') return;
    if (mode === 'strip') { renderPins(); return; }
    const column = body.closest('.lesson-column');
    const rail = make('aside', 'reader-rail' + (mode === 'side' ? ' is-floating' : ''));
    rail.setAttribute('aria-label', mode === 'rail' ? '对照与导航' : '对照公式');
    const inner = make('div', 'reader-rail-inner');
    const pins = make('section', 'formula-pins', '<div class="reader-rail-heading formula-pins-heading"><span class="formula-pins-title">对照公式</span><em class="formula-pin-count"></em></div><div class="formula-pin-stack"></div>');
    pins.setAttribute('aria-label', '对照公式'); pins.hidden = true;
    pins.id = 'formula-pins-panel';
    const fold = button('formula-pin-action formula-pins-collapse', ICON.edge, '收起对照公式到右侧边缘');
    fold.title = '收起到边缘（不取消固定）'; fold.setAttribute('aria-expanded', 'true'); fold.setAttribute('aria-controls', pins.id);
    fold.addEventListener('click', () => setCollapsed(true, { focus: true }));
    pins.querySelector('.formula-pins-heading').append(fold);
    inner.append(pins);
    if (mode === 'rail') {
      const links = [...body.querySelectorAll('.section-jump-grid a')];
      if (links.length) {
        const nav = make('nav', 'reader-rail-toc', '<div class="reader-rail-heading"><span>本节速跳</span><em>' + links.length + '</em></div>');
        nav.setAttribute('aria-label', '本节速跳');
        const list = make('div', 'rail-toc-list'); list.append(make('span', 'rail-toc-thumb'));
        links.forEach(link => {
          const match = link.textContent.trim().match(/^(\d+)[.、]\s*(.*)$/);
          const item = make('a');
          item.href = link.getAttribute('href');
          item.dataset.target = decodeURIComponent(link.getAttribute('href').split('/').pop() || '');
          if (match) { const n = make('span', 'n'); n.textContent = match[1].padStart(2, '0'); item.append(n, document.createTextNode(match[2])); }
          else item.textContent = link.textContent.trim();
          list.append(item);
        });
        nav.append(list); inner.append(nav);
      }
      const tools = document.getElementById('lesson-tools');
      if (tools && !tools.hidden) { tools.classList.add('reader-rail-links'); inner.append(tools); }
      root.classList.add('has-reader-rail');
    }
    rail.append(inner);
    (mode === 'rail' ? column : document.body).append(rail);
    state.rail = rail;
    const tab = button('formula-pin-tab', '', '展开对照公式');
    tab.hidden = true; tab.setAttribute('aria-expanded', 'false'); tab.setAttribute('aria-controls', pins.id); tab.title = '展开对照公式';
    tab.addEventListener('click', () => setCollapsed(false, { focus: true }));
    document.body.append(tab); state.tab = tab;
    renderPins();
  }
  // Collapse the docked card column into a slim right-edge tab (or expand it back). Pins are kept.
  function setCollapsed(on, options = {}) {
    railCollapsed = !!on;
    if (!state || (state.mode !== 'rail' && state.mode !== 'side')) return railCollapsed;
    renderPins();
    if (options.focus) (railCollapsed ? state.tab : state.rail?.querySelector('.formula-pins-collapse'))?.focus({ preventScroll: true });
    announce(railCollapsed ? '对照公式已收起到右侧边缘' : '对照公式已展开');
    return railCollapsed;
  }
  function paintTab() {
    const tab = state?.tab; if (!tab) return;
    const { pins } = state, show = railCollapsed && pins.length > 0;
    tab.hidden = !show;
    root.classList.toggle('has-collapsed-pins', show);
    if (!show) return;
    const labels = pins.map(n => labelOf(equationOf(n)));
    tab.innerHTML = '<span class="formula-pin-tab-icon">' + ICON.pin + '</span><b class="formula-pin-tab-count">' + pins.length + '</b>';
    labels.forEach(label => { const tag = make('span', 'formula-pin-tab-tag'); tag.textContent = label; tab.append(tag); });
    tab.setAttribute('aria-label', '展开对照公式（' + pins.length + ' 条：' + labels.join('、') + '）');
  }
  function teardownChrome() {
    if (!state) return;
    const tools = document.getElementById('lesson-tools');
    if (tools && state.rail?.contains(tools)) {
      tools.classList.remove('reader-rail-links');
      const header = state.body.querySelector(':scope > .reader-section-header'), meta = header?.querySelector(':scope > .reader-meta');
      if (meta && tools.classList.contains('reader-meta-links')) meta.append(tools);
      else if (header) header.after(tools); else state.body.prepend(tools);
    }
    state.rail?.remove(); state.rail = null;
    state.strip?.remove(); state.strip = null;
    state.tab?.remove(); state.tab = null;
    root.classList.remove('has-reader-rail', 'has-collapsed-pins');
    root.style.scrollPaddingTop = '';
    root.style.removeProperty('--formula-strip-reserve');
  }
  let spyFrame = 0;
  function spy() {
    if (spyFrame) return;
    spyFrame = requestAnimationFrame(() => {
      spyFrame = 0;
      const list = state?.rail?.querySelector('.rail-toc-list');
      if (!list) return;
      const items = [...list.querySelectorAll('a')], limit = (parseFloat(getComputedStyle(root).getPropertyValue('--topbar-height')) || 60) + 140;
      let current = items[0];
      items.forEach(item => { const target = document.getElementById(item.dataset.target); if (target && target.getBoundingClientRect().top < limit) current = item; });
      items.forEach(item => { item.classList.toggle('is-current', item === current); if (item === current) item.setAttribute('aria-current', 'location'); else item.removeAttribute('aria-current'); });
      const thumb = list.querySelector('.rail-toc-thumb');
      // The thumb is a fixed 16px bar; position and length are both transforms (no height animation).
      if (current && thumb) thumb.style.transform = 'translateY(' + (current.offsetTop + 4) + 'px) scaleY(' + (Math.max(8, current.offsetHeight - 8) / 16).toFixed(3) + ')';
    });
  }

  /* ---------- pins ---------- */
  function card(key) {
    const equation = equationOf(key), label = labelOf(equation), number = numberOf(equation);
    const item = make('article', 'formula-pin');
    item.dataset.pin = key;
    if (number) item.dataset.equation = number;
    item.setAttribute('aria-label', '对照公式 ' + label);
    const head = make('div', 'formula-pin-head');
    const jump = button('formula-pin-number' + (number ? '' : ' is-unnumbered'), '', '回到' + (number ? '式 ' : '') + label + ' 原位置');
    jump.textContent = label;
    jump.title = '回到原式';
    const from = make('span', 'formula-pin-source'); from.textContent = sourceHeading(equation);
    const collapse = button('formula-pin-action', ICON.chevron, '折叠 ' + label);
    collapse.setAttribute('aria-expanded', 'true'); collapse.dataset.pinAction = 'collapse';
    const remove = button('formula-pin-action', ICON.close, '取消固定 ' + label); remove.dataset.pinAction = 'unpin';
    head.append(jump, from, collapse, remove);
    const math = make('div', 'formula-pin-math');
    showFormula(math, equation);
    math.addEventListener('scroll', rememberScroll, { passive: true });
    item.append(head, math);
    const legend = legendFor(equation);
    if (legend.length) {
      const details = make('details', 'formula-pin-legend');
      const summary = make('summary'); summary.textContent = '符号 · ' + legend.length + ' 条'; details.append(summary);
      legend.forEach(entry => { const p = make('p'), b = make('b'); b.append(richText(entry.title)); p.append(b, richText(entry.description || '')); details.append(p); });
      item.append(details);
    }
    jump.addEventListener('click', () => arrive(key));
    collapse.addEventListener('click', () => {
      rememberScroll();
      const closed = item.classList.toggle('is-collapsed');
      collapse.setAttribute('aria-expanded', String(!closed));
      if (!closed) { restoreScroll(); labelScrollers(); }
    });
    remove.addEventListener('click', () => toggle(key, { animate: true, focusAfter: true }));
    return item;
  }
  function renderPins(options = {}) {
    const { body, pins, mode } = state;
    rememberScroll();
    body.querySelectorAll('.paper-equation').forEach(equation => {
      const on = pins.includes(keyOf(equation));
      equation.classList.toggle('is-pinned', on);
      const cue = equation.querySelector(':scope > .equation-pin-cue');
      if (cue) {
        cue.setAttribute('aria-pressed', String(on));
        cue.textContent = on ? '已固定' : '固定';
        cue.setAttribute('aria-label', (on ? '取消固定 ' : '把 ') + labelOf(equation) + (on ? '' : ' 固定到侧边'));
      }
    });
    if (mode === 'none') return;
    if (mode === 'strip') { renderStrip(); restoreScroll(); place(); return; }
    const box = state.rail?.querySelector('.formula-pins'), stack = box?.querySelector('.formula-pin-stack');
    if (!stack) return;
    const before = new Map([...stack.children].map(c => [c.dataset.pin, c.getBoundingClientRect().top]));
    const keep = new Map([...stack.children].map(c => [c.dataset.pin, c]));
    stack.replaceChildren(...pins.map(n => keep.get(n) || card(n)));
    box.hidden = !pins.length || railCollapsed;
    box.querySelector('.formula-pin-count').textContent = pins.length + ' / ' + MAX_PINS;
    state.rail.hidden = mode === 'side' && (!pins.length || railCollapsed);
    paintTab();
    restoreScroll();
    place();
    if (options.animate && !reducedMotion.matches) {
      // FLIP: cards that stay slide to their new place instead of jumping.
      [...stack.children].forEach(c => {
        const top = before.get(c.dataset.pin); if (top == null) return;
        const delta = top - c.getBoundingClientRect().top;
        if (Math.abs(delta) >= 1) c.animate([{ transform: 'translateY(' + delta + 'px)' }, { transform: 'none' }], { duration: ms('--t-reflow', 220), easing: 'cubic-bezier(.22,1,.36,1)' });
      });
      const toc = state.rail.querySelector('.reader-rail-toc');
      if (toc && options.tocTop != null) {
        const delta = options.tocTop - toc.getBoundingClientRect().top;
        if (Math.abs(delta) >= 1) toc.animate([{ transform: 'translateY(' + delta + 'px)' }, { transform: 'none' }], { duration: ms('--t-reflow', 220), easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    }
  }
  function renderStrip() {
    const { pins } = state;
    if (!state.strip) {
      const strip = make('div', 'formula-strip');
      strip.setAttribute('role', 'region'); strip.setAttribute('aria-label', '对照公式');
      strip.innerHTML = '<div class="formula-strip-bar"><span class="formula-strip-label">对照</span><span class="formula-strip-chips" role="group" aria-label="切换对照公式"></span><span class="formula-strip-space"></span></div><div class="formula-strip-math"></div><p class="formula-strip-scroll-hint" hidden>上下滚动查看完整公式</p>';
      strip.querySelector('.formula-strip-math').addEventListener('scroll', rememberScroll, { passive: true });
      const collapse = button('formula-pin-action', ICON.chevron);
      const jump = button('formula-pin-action formula-strip-jump', '↩', '回到当前对照公式原位置');
      const remove = button('formula-pin-action', ICON.close, '取消固定当前公式');
      strip.querySelector('.formula-strip-bar').append(jump, collapse, remove);
      const paintFold = () => {
        strip.classList.toggle('is-collapsed', !state.stripOpen);
        collapse.setAttribute('aria-expanded', String(state.stripOpen));
        collapse.setAttribute('aria-label', state.stripOpen ? '收起对照' : '展开对照');
      };
      const expand = () => { state.stripOpen = true; paintFold(); restoreScroll(); place(); };
      collapse.addEventListener('click', () => {
        rememberScroll();
        if (!state.stripOpen) { expand(); return; }
        state.stripOpen = false; paintFold(); place();
      });
      jump.addEventListener('click', () => state.active && arrive(state.active));
      remove.addEventListener('click', () => state.active && toggle(state.active, { animate: true, focusAfter: pins.length === 1 }));
      document.body.append(strip); state.strip = strip;
      paintFold();
      state.expandStrip = expand;
    }
    const strip = state.strip;
    strip.hidden = !pins.length;
    if (!pins.length) return;
    if (!pins.includes(state.active)) state.active = pins[pins.length - 1];
    const chips = strip.querySelector('.formula-strip-chips');
    chips.replaceChildren(...pins.map(n => {
      const label = labelOf(equationOf(n));
      const chip = button('formula-strip-chip' + (n === state.active ? ' is-on' : ''), '', '对照 ' + label);
      chip.textContent = label;
      chip.setAttribute('aria-pressed', String(n === state.active));
      chip.addEventListener('click', () => {
        state.active = n; renderPins(); state.expandStrip();
        strip.querySelector('.formula-strip-chip.is-on')?.focus({ preventScroll: true });
      });
      return chip;
    }));
    showFormula(strip.querySelector('.formula-strip-math'), equationOf(state.active));
  }
  function toggle(target, options = {}) {
    if (!state || target == null) return false;
    const equation = target instanceof Element ? target.closest('.paper-equation') : equationOf(target);
    const number = equation && state.body.contains(equation) ? keyOf(equation) : state.pins.includes(String(target)) ? String(target) : null;
    if (!number) return false;
    const label = equation ? labelOf(equation) : number;
    const pins = state.pins, index = pins.indexOf(number);
    const tocTop = state.rail?.querySelector('.reader-rail-toc')?.getBoundingClientRect().top;
    let pinned;
    if (index >= 0) { pins.splice(index, 1); pinned = false; }
    let replaced = '';
    if (index < 0) {
      if (pins.length >= MAX_PINS) replaced = labelOf(equationOf(pins.shift()));
      pins.push(number); state.active = number; pinned = true; railCollapsed = false;
    }
    try { sessionStorage.setItem(pinStorage, JSON.stringify(Object.fromEntries(memory))); } catch {}
    renderPins({ ...options, tocTop });
    if (pinned && options.animate) fly(number);
    if (!pinned && options.focusAfter) equation?.querySelector('.definition-expression, .definition-formula-tool, .equation-pin-cue')?.focus({ preventScroll: true });
    announce(pinned ? '已固定 ' + label + (replaced ? '，替换 ' + replaced : '') : '已取消固定 ' + label);
    return pinned;
  }
  function announce(text) {
    const live = state?.live; if (live) live.textContent = text;
  }
  // Shared-element flight from the source equation into its card (320ms).
  function fly(number) {
    if (reducedMotion.matches) return;
    const source = equationOf(number);
    const target = state.mode === 'strip' ? state.strip?.querySelector('.formula-strip-math') : state.rail?.querySelector('.formula-pin[data-pin="' + CSS.escape(number) + '"]');
    if (!source || !target) return;
    const a = (source.querySelector('mjx-container, .katex-display') || source).getBoundingClientRect(), b = target.getBoundingClientRect();
    if (!b.width || !b.height || a.bottom < 0 || a.top > innerHeight) { target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms('--t-enter', 220), easing: 'ease-out' }); return; }
    const ghost = make('div', 'formula-pin-ghost'); ghost.setAttribute('aria-hidden', 'true'); ghost.append(mathClone(source));
    Object.assign(ghost.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
    document.body.append(ghost);
    const pad = 14, from = { left: a.left - pad, top: a.top - pad, width: a.width + pad * 2, height: a.height + pad * 2 };
    const dx = from.left - b.left, dy = from.top - b.top, sx = from.width / b.width, sy = from.height / b.height;
    const spring = 'cubic-bezier(.22,1,.36,1)';
    const flight = ghost.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: 0, easing: 'cubic-bezier(.2,.8,.2,1)' },
      { transform: 'translate(' + dx + 'px,' + (dy - 6) + 'px) scale(' + sx * 1.015 + ',' + sy * 1.015 + ')', opacity: 1, offset: .14, easing: spring },
      { transform: 'none', opacity: 1, offset: .86, easing: 'linear' },
      { transform: 'none', opacity: 0 }
    ], { duration: ms('--t-fly', 320), fill: 'both' });
    target.animate([{ opacity: 0 }, { opacity: 0, offset: .78 }, { opacity: 1 }], { duration: ms('--t-fly', 320) });
    const label = source.querySelector('.equation-number');
    label?.animate([{ color: 'var(--faint)' }, { color: 'var(--accent)' }], { duration: ms('--t-fly', 320), easing: spring });
    flight.finished.finally(() => ghost.remove());
    state.flight = flight;
  }
  // Return to the source equation and play the arrival spotlight.
  function arrive(number) {
    const equation = equationOf(number); if (!equation) return;
    equation.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    state.body.querySelectorAll('.reference-target').forEach(node => node.classList.remove('reference-target'));
    void equation.offsetWidth;
    equation.classList.add('reference-target');
    if (!equation.hasAttribute('tabindex')) equation.tabIndex = -1;
    equation.focus({ preventScroll: true });
  }

  /* ---------- wide display equations on narrow screens ---------- */
  // Shrink a too-wide formula (down to 72%) so its box is never cut before the equation number;
  // anything still wider scrolls inside its own strip.
  function fitEquations(body) {
    body.querySelectorAll('.paper-equation-scroll').forEach(scroll => {
      const math = scroll.querySelector(':scope > mjx-container, :scope > .katex-display, :scope > .katex, :scope > .math') || scroll.firstElementChild;
      if (!math) return;
      math.style.zoom = '';
      scroll.classList.remove('is-scrollable');
      // Measure the formula itself, not the block box (a display block is always as wide as its column,
      // which used to shrink every equation to 99%).
      const ink = math.matches('mjx-container') ? math.querySelector(':scope > svg') || math : math.querySelector('.katex') || math;
      const styles = getComputedStyle(scroll);
      const room = scroll.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
      const natural = Math.max(ink.getBoundingClientRect().width, ink.scrollWidth || 0);
      if (room > 0 && natural > room + 1) math.style.zoom = String(Math.max(.72, Math.floor(room / natural * 1000) / 1000));
      // Only a formula that still overflows becomes a horizontal scroller; everything else stays overflow: visible
      // so tall glyphs (∮, ∫, Σ, stacked fractions) are never cut at the top or bottom.
      const scrollable = room > 0 && natural * (parseFloat(math.style.zoom) || 1) > room + 1;
      scroll.classList.toggle('is-scrollable', scrollable);
      if (scroll.hasAttribute('data-definition-list')) return;
      if (scrollable) {
        scroll.tabIndex = 0;
        scroll.setAttribute('role', 'region');
        scroll.setAttribute('aria-label', labelOf(scroll.parentElement) + '，长式可左右滚动');
      } else {
        scroll.removeAttribute('tabindex');
        scroll.removeAttribute('role');
        scroll.removeAttribute('aria-label');
      }
    });
  }

  /* ---------- equation cue & popover ---------- */
  function decorateEquations(body) {
    body.querySelectorAll('.paper-equation').forEach(equation => {
      if (equation.querySelector('.boxed, [data-mml-node="menclose"]')) equation.classList.add('is-key');
      // Equations with glossary symbols are pinned from their 符号 popover. One without symbols has
      // no popover, so it keeps a single quiet corner cue in the same style as 「符号」.
      if (equation.querySelector(':scope > .definition-formula-tool, :scope > .equation-pin-cue')) return;
      const cue = button('equation-pin-cue', '固定');
      cue.setAttribute('aria-pressed', 'false');
      cue.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); toggle(equation, { animate: true }); });
      equation.append(cue);
    });
  }
  // Called by glossary.js whenever a popover opens from a display equation: its 符号 list gets one footer with
  // one button; a single symbol's definition (footer already holds 查看原定义) gets the button beside that link.
  // The symbol popover keeps its original layout; the only addition is one quiet 固定 / 已固定 toggle
  // beside its × (same size and hover as ×), for whole-formula lists and single symbols inside a display equation.
  function decoratePopover(popup, origin) {
    const equation = origin?.closest('.paper-equation');
    const header = popup.querySelector('.definition-header'), dismiss = header?.querySelector('.definition-close');
    if (!state || !equation || !state.body.contains(equation) || !dismiss) return;
    const key = keyOf(equation), label = labelOf(equation);
    const action = button('definition-pin', '');
    const paint = () => {
      const on = state.pins.includes(key);
      action.innerHTML = ICON.pin + '<span>' + (on ? '已固定' : '固定') + '</span>';
      action.classList.toggle('is-on', on);
      action.setAttribute('aria-pressed', String(on));
      action.setAttribute('aria-label', on ? '取消固定 ' + label : '把 ' + label + ' 固定到侧边对照');
      action.title = on ? '从侧边对照中移除 ' + label : '把 ' + label + ' 固定到侧边对照（最多 ' + MAX_PINS + ' 条）';
    };
    action.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      const pinned = toggle(key, { animate: true });
      if (pinned && popup.matches(':popover-open')) popup.hidePopover(); else paint();
    });
    paint(); header.insertBefore(action, dismiss);
  }
  // Glossary prose → real sub/superscripts (glossary.js defines the formatter; it loads after this file).
  const richText = text => window.LNGlossaryText ? window.LNGlossaryText(text) : document.createTextNode(text || '');

  function mount(body, course, selected) {
    onRoute();
    if (!body?.isConnected || !document.body.classList.contains('is-reading')) return;
    const key = body.dataset.lessonKey;
    const plain = !body.classList.contains('model-lesson') && !body.classList.contains('pdf-lesson');
    state = { body, course, selected, key, pins: [], active: null, mode: null, rail: null, strip: null, live: null, plain, stripOpen: false };
    decorateEquations(body);
    fitEquations(body);
    let live = document.getElementById('formula-pin-status');
    if (!live) { live = make('p', 'formula-pin-status'); live.id = 'formula-pin-status'; live.setAttribute('aria-live', 'polite'); document.body.append(live); }
    if (!memory.has(key)) memory.set(key, []);
    const ids = new Set(equations().map(keyOf));
    const pins = memory.get(key).filter(n => ids.has(n)); memory.set(key, pins);
    Object.assign(state, { pins, active: pins.at(-1) || null, live });
    if (!plain) { state.mode = 'none'; renderPins(); return; }
    state.abort = new AbortController();
    const signal = state.abort.signal;
    let fitFrame = 0;
    addEventListener('resize', () => { layout(); cancelAnimationFrame(fitFrame); fitFrame = requestAnimationFrame(() => fitEquations(body)); }, { signal });
    addEventListener('scroll', spy, { passive: true, signal });
    const watcher = new MutationObserver(() => requestAnimationFrame(layout));
    watcher.observe(root, { attributes: true, attributeFilter: ['data-sidebar'] });
    signal.addEventListener('abort', () => watcher.disconnect());
    document.querySelector('.workspace')?.addEventListener('transitionend', layout, { signal });
    layout();
    document.fonts?.ready.then(() => { if (state?.body === body) { fitEquations(body); layout(); } });
  }
  function onRoute() {
    if (!state) return;
    rememberScroll();
    state.abort?.abort();
    teardownChrome();
    const column = state.body.closest('.lesson-column');
    if (column) { column.style.marginLeft = ''; column.style.marginRight = ''; }
    root.classList.remove('has-formula-pins', 'has-collapsed-pins');
    state = null;
  }
  // pins(): the visible names (printed number without brackets, or 「式 n」); keys(): the anchor ids.
  window.LNFormulaPins = { mount, onRoute, decoratePopover, toggle: (n, o) => toggle(n, o),
    pins: () => state ? state.pins.map(k => nameOf(equationOf(k))) : [], keys: () => state ? [...state.pins] : [],
    mode: () => state?.mode || 'none', collapsed: () => railCollapsed, setCollapsed: on => setCollapsed(on) };
})();
