'use strict';

(() => {
  const courses = window.LN_COURSES;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const isHighSchool = (course) => course.level === 'highschool';
  const groupFor = course => isHighSchool(course) ? '高中' : course.libraryGroup;
  const categories = Object.fromEntries(Object.entries({ science: '理学', engineering: '工学', computing: '计算机' }).filter(([, name]) => courses.some((course) => course.category === name)));
  const libraryGroups = Object.fromEntries(Object.entries({
    electrical: '电气工程', control: '控制与信号', electronics: '电子与嵌入式',
    materials: '材料与能源', general: '通用能力', mathematics: '数学与建模', highschool: '高中'
  }).filter(([, name]) => courses.some(course => groupFor(course) === name)));
  for (const course of courses) {
    if (!Object.values(libraryGroups).includes(groupFor(course)))
      libraryGroups['group-' + course.id] = groupFor(course);
  }
  const matchesCategory = (course, value) => value === '全部' || groupFor(course) === value || course.category === value;
  const palettes = [
    { id: 'ink', name: '黑白', color: '#414141' },
    { id: 'sage', name: '鼠尾草', color: '#65876b' },
    { id: 'indigo', name: '雾靛', color: '#727aa8' },
    { id: 'sand', name: '暖沙', color: '#a1875c' },
    { id: 'rose', name: '灰玫瑰', color: '#a47b88' }
  ];
  function readStored(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function writeStored(key, value) {
    try { localStorage.setItem(key, value); }
    catch { $('#settings-storage-note').hidden = false; }
  }
  const stored = readStored('ln.preferences', {});
  const preferences = {
    mode: ['light', 'dark', 'system'].includes(stored?.mode) ? stored.mode : 'system',
    palette: palettes.some((palette) => palette.id === stored?.palette) ? stored.palette : 'ink'
  };
  const storedFavorites = readStored('ln.favorites', []);
  const favorites = new Set(Array.isArray(storedFavorites) ? storedFavorites.filter((id) => courses.some((course) => course.id === id)) : []);
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const mobile = matchMedia('(max-width: 720px)');
  const main = $('#main');
  const sidebar = $('#sidebar');
  const dialog = $('#settings-dialog');
  const readerDock = $('#reader-dock');
  const readerDirectory = $('#reader-directory');
  const practiceReturn = $('[data-practice-return]');
  const wideReader = matchMedia('(min-width: 1100px)');
  let questionNavigation = null;
  let collapsed = document.documentElement.dataset.sidebar === 'collapsed';
  let mobileOpen = false;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Durations come from the CSS motion tokens so JS and CSS share one rhythm.
  const motionMs = (name, fallback) => { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)); return Number.isFinite(v) ? v : fallback; };
  let currentView = 'overview';
  let category = '全部';
  let query = '';
  let lastLibrary = 'overview';
  const knowledgeKinds = ['概念', '公式', '方法', '习题', '难点', '跨学科', '研究'];
  const knowledgePageSize = 12;
  let knowledgeEntries;
  let knowledgeKind = '';
  let knowledgeLimit = knowledgePageSize;
  const courseHome = (course) => isHighSchool(course) ? '#category/highschool' : '#overview';
  const navState = readStored('ln.navigation.v1', {});
  const openGroups = new Set(Array.isArray(navState?.groups) ? navState.groups : []);
  let sidebarMode = 'courses';
  let lastSidebarRoute = '';
  let crumbHTML = '';
  const wideMargin = matchMedia('(min-width: 1440px)');
  let recent = readStored('ln.recent.v1', []);
  if (!Array.isArray(recent)) recent = [];
  const saveGroups = () => writeStored('ln.navigation.v1', JSON.stringify({groups:[...openGroups]}));
  let toastTimer;
  const scriptLoads = new Map();
  const styleLoads = new Map();

  function loadScript(src) {
    if (!scriptLoads.has(src)) {
      const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => { script.remove(); scriptLoads.delete(src); reject(new Error('无法加载课程')); };
        document.head.append(script);
      });
      scriptLoads.set(src, promise);
    }
    return scriptLoads.get(src);
  }

  function loadStyle(href) {
    if (!styleLoads.has(href)) {
      const promise = new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet'; link.href = href;
        link.onload = resolve;
        link.onerror = () => { link.remove(); styleLoads.delete(href); reject(new Error('无法加载公式样式')); };
        document.head.append(link);
      });
      styleLoads.set(href, promise);
    }
    return styleLoads.get(href);
  }

  // One compositor cross-fade of two snapshots instead of transitioning colours on every element.
  function withThemeTransition(change) {
    if (!document.startViewTransition || reducedMotion.matches || document.hidden) { change(); return; }
    document.documentElement.classList.add('is-theme-switching');
    const transition = document.startViewTransition(change);
    transition.finished.finally(() => document.documentElement.classList.remove('is-theme-switching'));
  }

  function applyTheme() {
    const theme = preferences.mode === 'system' ? (systemTheme.matches ? 'dark' : 'light') : preferences.mode;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.palette = preferences.palette;
    $('meta[name="theme-color"]').content = theme === 'dark' ? '#202020' : '#ffffff';
    $('#quick-theme').innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    $('#quick-theme').setAttribute('aria-label', '切换到' + (theme === 'dark' ? '日间' : '夜间') + '模式');
    $$('[data-mode]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mode === preferences.mode)));
    $$('[data-palette-choice]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.paletteChoice === preferences.palette)));
    $('motor-winding-viewer')?.viewer?.invalidate();
  }

  function updateSidebar() {
    const open = mobile.matches ? mobileOpen : !collapsed;
    document.documentElement.dataset.sidebar = collapsed ? 'collapsed' : 'expanded';
    document.body.classList.toggle('sidebar-open', mobile.matches && mobileOpen);
    $('#sidebar-backdrop').hidden = !(mobile.matches && mobileOpen);
    sidebar.inert = !open;
    // Collapsed desktop keeps a 56px icon rail (search, main routes, appearance) instead of hiding everything.
    const rail = $('#sidebar-rail');
    if (rail) { rail.inert = mobile.matches || !collapsed; rail.toggleAttribute('aria-hidden', rail.inert); }
    $('.workspace').inert = mobile.matches && mobileOpen;
    $('#sidebar-toggle').setAttribute('aria-expanded', String(open));
    $('#collapse-sidebar').setAttribute('aria-expanded', String(open));
    $('#sidebar-toggle').setAttribute('aria-label', open ? '收起侧栏' : '展开侧栏');
  }

  function setSidebar(open) {
    const moving = [main, $('.topbar')], before = moving.map(el => el.getBoundingClientRect().left);
    if (mobile.matches) mobileOpen = open;
    else {
      collapsed = !open;
      writeStored('ln.sidebar', collapsed ? 'collapsed' : 'expanded');
    }
    updateSidebar();
    // The column jumps to its new margin at once and is played back from the old position: transform only.
    if (!mobile.matches && !reducedMotion.matches) moving.forEach((el, i) => {
      const delta = before[i] - el.getBoundingClientRect().left;
      if (Math.abs(delta) > 1 && el.animate) el.animate([{ transform: 'translateX(' + delta + 'px)' }, { transform: 'none' }], { duration: motionMs('--t-reflow', 220), easing: 'cubic-bezier(.22,1,.36,1)' });
    });
    if (open && mobile.matches) {
      const content = $('.sidebar-content', sidebar);
      const current = $('.ln-sidebar-directory [aria-current="page"]', content);
      if (current) content.scrollTop += current.getBoundingClientRect().top - content.getBoundingClientRect().top - content.clientHeight / 2;
      $('#collapse-sidebar').focus({ preventScroll: true });
    }
    else if (!open) $('#sidebar-toggle').focus();
  }

  function notify(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 1800);
  }

  function updateFavoritesCount() {
    $('#favorite-count').textContent = favorites.size || '';
    renderSidebarCourses();
  }

  function renderSidebarCourses() {
    const selectedId = location.hash.split('/')[1];
    const row = (course) => '<a class="sidebar-course-link" href="#course/' + course.id + '"' + (currentView === 'course' && selectedId === course.id ? ' aria-current="page"' : '') + '>' + icon('book') + '<span class="sidebar-course-name">' + escapeHTML(course.title) + '</span>' + '</a>';
    const models = (course) => course.sections.filter((section) => section.kind === 'model').map((section) => '<a class="sidebar-model-link" href="#course/' + course.id + '/' + section.id + '"' + (selectedId === course.id && location.hash.split('/')[2] === section.id ? ' aria-current="page"' : '') + '>' + icon('cube') + '<span>' + escapeHTML(section.title) + '</span></a>').join('');
    const selected = courses.find(c => c.id === selectedId);
    const groupNames = Object.values(libraryGroups);
    const sidebarRoute = currentView === 'course' ? 'course/' + selectedId : currentView;
    if (lastSidebarRoute !== sidebarRoute) {
      lastSidebarRoute = sidebarRoute;
      if (currentView === 'course' && selected) {
        openGroups.add(groupFor(selected));
        sidebarMode = 'directory';
        saveGroups();
      } else sidebarMode = 'courses';
    }
    if (!Array.isArray(navState?.groups) && !openGroups.size && groupNames.length) openGroups.add(groupNames[0]);
    const sectionId = location.hash.split('/')[2];
    const directory = selected && currentView === 'course' ? listedSections(selected) : [];
    const activeGroup = directory.find(section => section.id === sectionId)?.group ?? directory[0]?.group;
    const useDirectory = sidebarMode === 'directory' && directory.length;
    $('#sidebar-nav-mode').hidden = !directory.length;
    for (const btn of $$('[data-sidebar-mode]')) btn.setAttribute('aria-pressed', String(btn.dataset.sidebarMode === sidebarMode));
    $('#sidebar-course-list').innerHTML = useDirectory
      ? '<div class="ln-sidebar-directory">' +
        [...new Set(directory.map(s => s.group))].map(group => '<details class="ln-course-group"' + (activeGroup === group ? ' open' : '') + '><summary>' + escapeHTML(group) + '</summary><nav>' + directory.filter(s => s.group === group).map(s => '<a class="ln-section-link" href="#course/' + selected.id + '/' + s.id + '"' + (sectionId === s.id ? ' aria-current="page"' : '') + '>' + escapeHTML(s.title) + '</a>').join('') + '</nav></details>').join('') + '</div>'
      : groupNames.map(group => {
        const groupCourses = courses.filter(course => groupFor(course) === group);
        return '<details class="ln-course-group" data-library-group="' + escapeHTML(group) + '"' + (openGroups.has(group) ? ' open' : '') + '><summary>' + escapeHTML(group) + '<small>' + groupCourses.length + '</small></summary><nav>' + groupCourses.map(c => row(c) + models(c)).join('') + '</nav></details>';
      }).join('');
    $('#subject-nav').closest('.subject-group').hidden = true;
    renderRecent();
    const saved = courses.filter((course) => favorites.has(course.id));
    $('#sidebar-favorites').hidden = !saved.length;
    $('#sidebar-favorite-list').innerHTML = saved.map(row).join('');
  }

  function renderRecent() {
    const historyList = $('#ln-recent-list');
    historyList.innerHTML = recent.filter(r => courses.some(c => c.id === r.course && c.sections.some(s => s.id === r.section))).slice(0,3).map(r => {
      const c = courses.find(c => c.id === r.course), s = c.sections.find(s => s.id === r.section);
      return '<a class="ln-section-link" href="#course/' + c.id + '/' + s.id + '"><strong>' + escapeHTML(c.title) + '</strong><small>' + escapeHTML(s.title) + '</small></a>';
    }).join('');
    $('#ln-recent').hidden = !historyList.children.length;
  }

  function favoriteButton(course, detail = false) {
    const saved = favorites.has(course.id);
    return '<button class="' + (detail ? 'secondary-button' : 'icon-button bookmark-button') + '" data-favorite="' + course.id + '" aria-label="' + (saved ? '取消收藏' : '收藏') + escapeHTML(course.title) + '" aria-pressed="' + saved + '">' + icon('star') + (detail ? (saved ? '已收藏' : '收藏') : '') + '</button>';
  }

  function courseMark(course) {
    const known = {
      'electrical-machines': '电机', 'electrical-materials': '电材', 'new-energy-materials': '新能',
      'electromagnetic-compatibility': 'EMC', 'digital-signal-processing': 'DSP', 'automatic-control': '自控',
      'robot-drive-engineering': '驱控', 'power-semiconductors': '功率', 'english': '英语'
    };
    return known[course.id] || Array.from(String(course.title).replace(/\s/g, '')).slice(0, 2).join('');
  }

  function courseRow(course) {
    const seen = recent.find(item => item.course === course.id && course.sections.some(section => section.id === item.section));
    const seenTitle = seen ? course.sections.find(section => section.id === seen.section)?.title : '';
    const sub = seenTitle ? '上次 ' + seenTitle : course.topics.slice(0, 4).join(' · ');
    return '<li class="course-row"><a class="course-link" href="#course/' + course.id + '"><span class="course-symbol" aria-hidden="true">' + escapeHTML(courseMark(course)) + '</span><div class="course-text"><h2>' + escapeHTML(course.title) + '</h2><p>' + escapeHTML(sub) + '</p></div></a><a class="course-map-shortcut" href="#course/' + course.id + '/map" aria-label="打开' + escapeHTML(course.title) + '知识图谱">' + icon('network') + '<span>图谱</span></a>' + favoriteButton(course) + '</li>';
  }

  function buildKnowledgeEntries() {
    const index = window.LN_PUBLICATION_INDEX || {};
    const questions = window.LN_PRACTICE_BANK.questions;
    const questionKinds = { single: '单选 选择题', multi: '多选 选择题', numeric: '计算 数值', open: '问答 分析' };
    return courses.flatMap(course => {
      const rows = [];
      const sections = new Map(course.sections.map(section => [section.id, section]));
      const add = (section, kind, title, route, terms = '') => {
        const label = section.kind === 'outline' ? '目录' : kind;
        rows.push({ course, section, kind, label, title, route,
          titleKey: title.normalize('NFKC').toLowerCase(),
          search: [title, kind, terms, section.title, section.group, course.title].join(' ').normalize('NFKC').toLowerCase() });
      };
      for (const section of listedSections(course)) {
        const route = '#course/' + course.id + '/' + section.id;
        add(section, '概念', section.title, route, (section.keywords || []).join(' '));
        const reading = index[course.id]?.sections[section.id];
        for (const item of reading?.headings || []) {
          if (item.title !== section.title || item.kind !== '概念') add(section, item.kind, item.title, route + '/' + encodeURIComponent(item.anchor), item.terms);
        }
        for (const formula of reading?.equations || []) {
          if (formula.number) add(section, '公式', formula.number, route + '/' + encodeURIComponent(formula.anchor), [formula.terms || '', formula.number.replaceAll('.', '-')].join(' '));
        }
      }
      for (const question of questions.filter(item => item.course === course.id)) {
        const section = sections.get(question.readingSection || question.sections[0]);
        if (!section) continue;
        add(section, '习题', question.title, '#practice/' + course.id + '/' + section.id + '/' + encodeURIComponent(question.id),
          [questionKinds[question.type], ...question.skills, question.prompt].join(' '));
      }
      return rows;
    });
  }

  function renderKnowledgeResults() {
    const results = $('#knowledge-search-results');
    const text = query.trim().normalize('NFKC').toLowerCase();
    results.hidden = !text;
    if (!text) return 0;
    knowledgeEntries ||= buildKnowledgeEntries();
    const tokens = text.split(/\s+/);
    const matches = knowledgeEntries.filter(row =>
      (currentView !== 'favorites' || favorites.has(row.course.id)) &&
      matchesCategory(row.course, category) &&
      (!knowledgeKind || row.kind === knowledgeKind) && tokens.every(token => row.search.includes(token)));
    const rank = row => row.titleKey === text ? 0 : row.titleKey.includes(text) ? 1 : row.route.endsWith('/' + row.section.id) ? 3 : 2;
    matches.sort((a, b) => rank(a) - rank(b));
    $('#knowledge-result-count').textContent = matches.length ? '找到 ' + matches.length + ' 项' : '没有匹配的知识项';
    $('#knowledge-result-list').innerHTML = matches.slice(0, knowledgeLimit).map(row => '<li><a href="' + escapeHTML(row.route) + '"><span class="knowledge-result-kind">' + escapeHTML(row.label) + '</span><span><strong>' + escapeHTML(row.title) + '</strong><small>' + escapeHTML(row.course.title + ' · ' + row.section.title) + '</small></span></a></li>').join('');
    $('[data-more-knowledge]', results).hidden = matches.length <= knowledgeLimit;
    return matches.length;
  }

  function renderRows() {
    const matching = courses.filter((course) => (currentView !== 'favorites' || favorites.has(course.id)) && matchesCategory(course, category) && [course.title, course.category, groupFor(course), course.track, ...course.topics, ...(course.sections || []).flatMap((section) => [section.title, ...(section.keywords || [])])].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
    const highSchoolFilter = currentView === 'overview' && category === libraryGroups.highschool;
    $('#result-count').textContent = matching.length + ' 门' + (highSchoolFilter ? ' · 海南2027届' : '');
    $('#highschool-sources').hidden = !highSchoolFilter;
    const emptyFavorites = currentView === 'favorites' && !favorites.size;
    const knowledgeMatches = renderKnowledgeResults();
    $('#result-count').hidden = !matching.length && !!knowledgeMatches;
    $('#course-list').innerHTML = matching.length ? matching.map(courseRow).join('') : knowledgeMatches ? '' : '<li class="empty-state">' + icon(emptyFavorites ? 'star' : 'search') + '<h2>' + (emptyFavorites ? '暂无收藏' : '没有匹配的课程') + '</h2>' + (emptyFavorites ? '<a class="secondary-button" href="#overview">浏览课程</a>' : '<button class="secondary-button" data-clear-search>清除筛选</button>') + '</li>';
    $$('.filter-button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    $$('[data-category]').forEach((link) => {
      const active = currentView === 'overview' && link.dataset.category === category;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function setLibraryCategory(value) {
    category = value;
    if (currentView !== 'overview') return;
    const slug = Object.entries({...categories, ...libraryGroups}).find(([, label]) => label === value)?.[0];
    const hash = slug ? '#category/' + slug : '#overview';
    if (location.hash !== hash) history.pushState(null, '', hash);
  }

  function renderOverview() {
    const title = currentView === 'favorites' ? '收藏' : '课程';
    const filters = [...new Set(['全部', ...Object.values(libraryGroups), category])];
    const libraryLink = '<a id="highschool-sources" class="library-link" href="#highschool/resources" hidden>教材与来源</a>';
    main.innerHTML = '<section aria-labelledby="page-title"><div class="page-heading"><div><h1 id="page-title">' + title + '</h1><p class="page-meta" id="result-count"></p></div>' + libraryLink + '<label class="course-search">' + icon('search') + '<input id="course-search" type="search" aria-label="搜索课程或知识点" placeholder="搜索课程、知识点…" value="' + escapeHTML(query) + '" autocomplete="off"></label></div><div class="filter-row"' + (filters.length < 3 ? ' hidden' : '') + ' aria-label="筛选学科">' + filters.map((name) => '<button class="filter-button" data-filter="' + name + '" aria-pressed="' + (name === category) + '">' + name + '</button>').join('') + '</div><section id="knowledge-search-results" aria-labelledby="knowledge-results-title" hidden><div class="knowledge-results-head"><h2 id="knowledge-results-title">相关知识</h2><select id="knowledge-kind" aria-label="知识类型"><option value="">所有类型</option>' + knowledgeKinds.map(kind => '<option>' + kind + '</option>').join('') + '</select></div><p id="knowledge-result-count" class="page-meta" role="status"></p><ul id="knowledge-result-list"></ul><button class="secondary-button" data-more-knowledge hidden>显示更多</button></section><ul class="course-list" id="course-list" aria-live="polite" aria-label="课程列表"></ul></section>';
    $('#knowledge-kind').value = knowledgeKind;
    renderRows();
    $('#course-search').addEventListener('input', (event) => { query = event.target.value; knowledgeLimit = knowledgePageSize; renderRows(); });
    $('#knowledge-kind').addEventListener('change', (event) => { knowledgeKind = event.target.value; knowledgeLimit = knowledgePageSize; renderRows(); });
    $('[data-more-knowledge]').addEventListener('click', () => {
      const firstNewRow = knowledgeLimit;
      knowledgeLimit += knowledgePageSize;
      renderKnowledgeResults();
      $$('#knowledge-result-list a')[firstNewRow]?.focus();
    });
  }

  function renderCourse(id, sectionId, anchor) {
    const course = courses.find((course) => course.id === id);
    if (!course) {
      main.innerHTML = '<div class="empty-state"><h2>课程不存在</h2><a class="secondary-button" href="#overview">返回课程</a></div>';
      return '课程';
    }
    if (!sectionId || sectionId === 'map') renderKnowledgeMap(course);
    else if (sectionId === 'exam-review' && course.id === 'electromagnetic-compatibility') renderEmcExam(course, anchor);
    else if (sectionId === 'worked-exercises') renderWorkedExercises(course);
    else return renderReader(course, sectionId, anchor);
    return course.title;
  }

  function courseViewNav(course, active) {
    const first = course.sections.find(section => section.id === course.defaultSection) || (course.id === 'automatic-control'
      ? (course.sections.find(section => section.kind !== 'outline') || course.sections[0])
      : course.sections[0]);
    const model = course.sections.find((section) => section.kind === 'model');
    const selectedId = location.hash.split('/')[2];
    const modelActive = model && selectedId === model.id;
    const material = course.sections.find(section=>section.supplement === 'physics-001');
    const study = course.sections.find(section=>section.supplement === 'study');
    const english = course.sections.find(section=>section.supplement === 'english-2027');
    const supplement = course.sections.find(section=>section.id === selectedId)?.supplement;
    const supplementalLink = (section, label) => section ? '<a href="#course/' + course.id + '/' + section.id + '"' + (supplement === section.supplement ? ' aria-current="page"' : '') + '>' + label + '</a>' : '';
    const materialLink = supplementalLink(material, '试卷讲解');
    const studyLink = supplementalLink(study, '专题学习');
    const englishLink = supplementalLink(english, '英语讲义');
    const examLink = course.id === 'electromagnetic-compatibility' ? '<a href="#course/' + course.id + '/exam-review"' + (active === 'exam' ? ' aria-current="page"' : '') + '>考试复习</a>' : '';
    const workedLink = course.workedExercises?.length ? '<a href="#course/' + course.id + '/worked-exercises"' + (active === 'worked' ? ' aria-current="page"' : '') + '>已做题详解</a>' : '';
    const modelLink = model ? '<a href="#course/' + course.id + '/' + model.id + '"' + (modelActive ? ' aria-current="page"' : '') + '>' + icon('cube') + '3D 模型</a>' : '';
    return '<nav class="course-view-nav" aria-label="课程视图"><a href="#course/' + course.id + '/map"' + (active === 'map' ? ' aria-current="page"' : '') + '>' + icon('network') + '知识图谱</a><a href="#course/' + course.id + '/' + first.id + '"' + (active === 'reader' && !modelActive && !supplement ? ' aria-current="page"' : '') + '>' + icon('book') + (first.kind === 'outline' ? '章节目录' : '章节阅读') + '</a>' + examLink + workedLink + modelLink + studyLink + materialLink + englishLink + window.LNResources.button(course) + window.LNPractice.button(course) + '</nav>';
  }

  function loadEmcReviewMath() {
    return Promise.all([loadStyle('assets/katex/katex.min.css'), loadScript('assets/katex/katex.runtime.js')]);
  }

  function renderEmcExam(course, anchor) {
    main.classList.add('course-main');
    main.innerHTML = '<a class="back-link" href="#course/' + course.id + '">' + icon('back') + '课程图谱</a><section class="course-heading"><h1>电磁兼容 · 考试复习</h1></section>' + courseViewNav(course, 'exam') + '<div class="lesson emc-exam-review" id="emc-exam-review"></div>';
    void loadStyle('courses/electromagnetic-compatibility/model/emc-labs.css').catch(()=>{});
    const paperRoute=/^test-(a|b2)(?:-(Q\d{2}))?$/.exec(anchor||'');
    if(paperRoute){
      const root=$('#emc-exam-review');root.textContent='加载试卷…';
      void Promise.all([loadStyle('courses/electromagnetic-compatibility/chapter1-tests.css')]).then(()=>{if(root.isConnected)window.LNEmcChapterTest.mount(root,paperRoute[1]==='a'?'A':'B2',paperRoute[2]);}).catch(()=>{if(root.isConnected)root.textContent='试卷加载失败，请刷新重试。';});return;
    }
    window.LNEmcExam.render($('#emc-exam-review'), anchor, loadEmcReviewMath, () => Promise.all([loadScript('courses/electromagnetic-compatibility/model/emc-labs.js'),loadStyle('courses/electromagnetic-compatibility/model/emc-labs.css')]));
  }

  function renderWorkedExercises(course) {
    main.classList.add('course-main');
    const sections = (course.workedExercises || []).map(id => course.sections.find(section => section.id === id)).filter(Boolean);
    main.innerHTML = '<a class="back-link" href="' + courseHome(course) + '">' + icon('back') + '课程</a><section class="course-heading"><h1>' + escapeHTML(course.title) + ' · 已做题详解</h1></section>' + courseViewNav(course, 'worked') + '<ul class="course-list" aria-label="已做题详解">' + sections.map(section => '<li class="course-row"><a class="course-link" href="#course/' + course.id + '/' + section.id + '"><span class="course-symbol">' + icon('book') + '</span><div class="course-text"><h2>' + escapeHTML(section.title) + '</h2><p>' + escapeHTML(section.group) + '</p></div></a></li>').join('') + '</ul>';
  }

  function renderKnowledgeMap(course) {
    main.classList.add('course-main', 'map-main');
    const reference = escapeHTML(course.reference || '');
    const referenceLabel = course.referenceUrl
      ? '<a href="' + escapeHTML(course.referenceUrl) + '" target="_blank" rel="noopener">' + reference + '</a>'
      : reference;
    main.innerHTML = '<a class="back-link" href="' + courseHome(course) + '">' + icon('back') + (isHighSchool(course) ? '高中' : '课程') + '</a><section class="course-heading"><div><h1>' + escapeHTML(course.title) + '</h1><p class="page-meta">' + escapeHTML(course.category) + ' · ' + new Set(course.sections.filter(s=>!s.supplement).map((section) => section.group)).size + (isHighSchool(course) ? '册' : '章') + '</p></div>' + favoriteButton(course, true) + '</section>' + courseViewNav(course, 'map') + (referenceLabel ? '<p class="page-meta course-reference">参考：' + referenceLabel + '</p>' : '') + '<ln-knowledge-map></ln-knowledge-map>';
    $('ln-knowledge-map', main).course = course;
    if (window.LNCrossKnowledge.hasCourse(course.id)) main.insertAdjacentHTML('beforeend', window.LNCrossKnowledge.coursePanel(course));
  }

  function renderReader(course, sectionId, anchor) {
    const selected = course.sections.find((section) => section.id === sectionId) || (!sectionId ? course.sections[0] : null);
    const sections = listedSections(course);
    const groups = [...new Set(sections.map((section) => section.group))];
    main.classList.add('course-main');
    const sectionLink = section => '<a href="#course/' + course.id + '/' + section.id + '"' + (selected?.id === section.id ? ' aria-current="page"' : '') + '>' + escapeHTML(section.title) + '</a>';
    const outline = groups.map(group => {
      const items=sections.filter(s=>s.group===group),references=items.filter(s=>s.referenceOnly);
      return '<details class="outline-group"'+(selected?.group===group?' open':'')+'><summary>'+escapeHTML(group)+'</summary><nav aria-label="'+escapeHTML(group)+'">'+items.filter(s=>!s.referenceOnly).map(sectionLink).join('')+'</nav>'+(references.length?'<details class="outline-references"'+(selected?.group===group&&selected.referenceOnly?' open':'')+'><summary>专题、原题与资料</summary><nav aria-label="专题与资料">'+references.map(sectionLink).join('')+'</nav></details>':'')+'</details>';
    }).join('');
    crumbHTML = '<a href="#course/' + course.id + '/map">' + escapeHTML(course.title) + '</a>' + (selected ? '<span class="crumb-sep" aria-hidden="true">›</span><span class="crumb-here" title="' + escapeHTML(selected.group + ' · ' + selected.title) + '"><span class="crumb-group">' + escapeHTML(selected.group) + '</span>' + crumbSection(selected.title) + '</span>' : '');
    main.innerHTML = '<div class="reader-layout"><details class="reader-outline" id="reader-outline"' + (matchMedia('(min-width: 961px)').matches ? ' open' : '') + '><summary>目录</summary>' + outline + '</details><section class="lesson-column"><div class="lesson-tools" id="lesson-tools"></div><article class="lesson" id="lesson-body" data-lesson-key="' + (selected ? course.id + '/' + selected.id : '') + '" aria-busy="true">' + (selected ? '<p class="loading-state" role="status">加载中…</p>' : '<h2>章节不存在</h2>') + '</article><nav class="lesson-pagination" id="lesson-pagination" aria-label="章节翻页"></nav></section></div>';
    if (selected) {
      renderReaderDock(course, selected, outline);
      void loadLesson(course, selected, anchor);
    }
    else $('#lesson-body').setAttribute('aria-busy', 'false');
    return selected ? selected.title : course.title;
  }

  // Narrow top bars show the section (number never truncated) instead of the chapter.
  function crumbSection(title) {
    const [number, rest] = splitSectionNumber(title);
    return '<span class="crumb-section">' + (number ? '<b>' + escapeHTML(number) + '</b>' : '') + '<span>' + escapeHTML(rest.trim()) + '</span></span>';
  }
  function splitSectionNumber(title) {
    const text = String(title || ''), number = (text.match(/^\d+(?:\.\d+)*(?=\s|[\u3000]|$)/) || [''])[0];
    return [number, text.slice(number.length)];
  }

  function listedSections(course) {
    return course.hideOutlineEntries ? course.sections.filter(section => section.kind !== 'outline') : course.sections;
  }

  function readingSections(course, selected) {
    const sections = listedSections(course);
    if (selected.supplement) return sections.filter(section => section.supplement === selected.supplement);
    return selected.referenceOnly ? sections : sections.filter(section => !section.referenceOnly && !section.supplement);
  }

  function renderReaderDock(course, selected, outline) {
    const sequence=readingSections(course,selected),index = sequence.indexOf(selected);
    const step = (section, label, symbol) => section ? '<a class="reader-dock-item reader-dock-step" href="#course/' + course.id + '/' + section.id + '" aria-label="' + label + '：' + escapeHTML(section.title) + '" title="' + escapeHTML(section.title) + '">' + icon(symbol) + '<span>' + label + '</span></a>' : '<button class="reader-dock-item reader-dock-step" disabled aria-label="' + label + '，已到课程边界">' + icon(symbol) + '<span>' + label + '</span></button>';
    readerDock.innerHTML = '<button class="reader-dock-item" data-reader-directory aria-label="目录与选题" title="目录与选题" aria-haspopup="dialog" aria-controls="reader-directory">' + icon('list') + '<span>目录</span></button><a class="reader-dock-item" href="#course/' + course.id + '/map" aria-label="知识图谱" title="知识图谱">' + icon('network') + '<span>图谱</span></a>' + step(sequence[index - 1], '上一节', 'back') + step(index >= 0 && sequence[index + 1], '下一节', 'chevron') + '<button class="reader-dock-item" data-reader-top aria-label="回到顶部" title="回到顶部">' + icon('up') + '<span>顶部</span></button>';
    readerDock.insertAdjacentHTML('beforeend', '<details class="reader-more"><summary aria-label="更多阅读操作" title="更多">' + icon('more') + '</summary><div><a class="more-tight" href="#course/' + course.id + '/map">知识图谱</a><button type="button" class="more-tight" data-reader-more-top>回到顶部</button><button type="button" data-more-search>全站搜索</button><button type="button" data-print-open>打印与 PDF</button><button type="button" data-more-settings>外观</button></div></details>');
    readerDock.hidden = false;
    document.body.classList.add('is-reading');
    $('#reader-directory-title').textContent = course.title + ' · 目录';
    $('#reader-directory-content').innerHTML = outline;
    // Narrow top bars hide 图谱 and PDF (≤420px); the directory keeps both reachable.
    $('#reader-directory-resource').innerHTML = window.LNResources.button(course, selected, '本节实作与资料') + window.LNPractice.button(course, selected, '本节练习') +
      '<a class="resource-nav-button directory-narrow-only" href="#course/' + course.id + '/map">' + icon('network') + '知识图谱</a>' +
      '<button type="button" class="resource-nav-button directory-narrow-only" data-print-open aria-haspopup="dialog">打印与 PDF</button>';
  }

  function placeQuestionNavigation() {
    if (!questionNavigation) return;
    const header = $('#reader-question-slot'), directory = $('#reader-directory-question');
    (wideReader.matches ? header : directory).append(questionNavigation);
    header.hidden = !wideReader.matches;
    directory.hidden = wideReader.matches;
  }
  wideReader.addEventListener('change', placeQuestionNavigation);
  wideMargin.addEventListener('change', () => {
    $$('#lesson-body details.section-jumplinks:not(.reader-jump)').forEach(box => { box.open = wideMargin.matches; });
  });

  function openReaderDirectory() {
    if (!readerDirectory.open) readerDirectory.showModal();
    document.body.classList.add('directory-open');
    const content = $('#reader-directory-content');
    const current = $('[aria-current="page"]', content);
    if (current) {
      content.scrollTop += current.getBoundingClientRect().top - content.getBoundingClientRect().top - content.clientHeight / 2;
      current.focus({ preventScroll: true });
    }
  }

  function renderPdf(payload, body, anchor) {
    const initial = /^page-\d+$/.test(anchor || '') ? Number(anchor.slice(5)) - 1 : 0;
    let page = Math.max(0, Math.min(payload.pages.length - 1, initial));
    body.innerHTML = (payload.html || '') + '<h2>第二章作业</h2><div class="pdf-toolbar"><button class="secondary-button" data-pdf-prev aria-label="上一页">' + icon('back') + '</button><label>页码 <select id="pdf-page">' + payload.pages.map((_, i) => '<option value="' + i + '">' + (i + 1) + ' / ' + payload.pages.length + '</option>').join('') + '</select></label><button class="secondary-button" data-pdf-next aria-label="下一页">' + icon('chevron') + '</button><a class="secondary-button" href="' + payload.pdf + '" target="_blank" rel="noopener">原 PDF</a><a class="secondary-button" href="' + payload.pdf + '" download>下载</a></div><label class="question-jump">按题定位 <select id="homework-question">' + payload.questions.map((question) => '<option value="' + question.number + '">' + question.number + ' ' + escapeHTML(question.title) + '</option>').join('') + '</select></label><figure class="pdf-page"><a id="pdf-zoom" target="_blank" rel="noopener" aria-label="打开原尺寸作业页面" title="打开原尺寸"><img id="pdf-image" alt="第二章变压器作业" decoding="async"></a></figure><details class="review-notes"><summary>核查说明</summary><p>保留原题、原图和解答。第2-22题采用串联励磁支路参数，不能与并联铁耗、磁化参数混用；4.12% 是舍入结果。</p><p>第2-25题按题面和同阻抗角假设复算约70.10 A，原件也列出了教材68.79 A的差异。未取得教材详细解法，保留该差异。</p><p>第2-4题的励磁电流指净安匝对应的等效电流，不专指并联电抗支路的无功分量。负载时不能无条件用空载电流代替。</p></details>';
    const update = (requested, questionNumber) => {
      page = Math.max(0, Math.min(payload.pages.length - 1, requested));
      const image = $('#pdf-image', body), resource = payload.pages[page];
      $('#pdf-zoom', body).href = resource.src;
      image.src = resource.src; image.width = resource.width; image.height = resource.height;
      image.alt = '第二章变压器作业，第' + (page + 1) + '页，共' + payload.pages.length + '页';
      $('#pdf-page', body).value = String(page);
      $('[data-pdf-prev]', body).disabled = page === 0;
      $('[data-pdf-next]', body).disabled = page === payload.pages.length - 1;
      const question = payload.questions.find((question) => question.number === questionNumber) || payload.questions.find((question) => question.page === page + 1) || payload.questions.findLast((question) => question.page <= page + 1);
      if (question) $('#homework-question', body).value = question.number;
    };
    $('#pdf-page', body).addEventListener('change', (event) => update(Number(event.target.value)));
    $('#homework-question', body).addEventListener('change', (event) => {
      const question = payload.questions.find((question) => question.number === event.target.value);
      update(question.page - 1, question.number);
    });
    $('[data-pdf-prev]', body).addEventListener('click', () => update(page - 1));
    $('[data-pdf-next]', body).addEventListener('click', () => update(page + 1));
    update(page);
  }

  async function loadWindingAssets() {
    await loadScript('courses/electrical-machines/model/motor-winding-model.js');
    await loadScript('courses/electrical-machines/model/motor-winding-viewer.js');
  }

  function bindInlineModels(body) {
    $$('[data-inline-model]', body).forEach((details) => {
      const slot = $('.inline-model-slot', details);
      let revision = 0;
      const update = async () => {
        const current = ++revision;
        slot.replaceChildren();
        if (!details.open) return;
        const loading = document.createElement('p'); loading.setAttribute('role', 'status'); loading.textContent = '加载模型…';
        slot.append(loading);
        try {
          await loadWindingAssets();
          if (current !== revision || !details.open || !details.isConnected) return;
          const viewer = document.createElement('motor-winding-viewer');
          viewer.setAttribute('compact', '');
          slot.replaceChildren(viewer);
        } catch {
          if (current !== revision || !details.isConnected) return;
          slot.textContent = '模型加载失败。';
          const retry = document.createElement('button'); retry.className = 'secondary-button'; retry.textContent = '重试';
          retry.addEventListener('click', update); slot.append(retry);
        }
      };
      details.addEventListener('toggle', update);
    });
  }

  async function loadLesson(course, selected, anchor) {
    const key = course.id + '/' + selected.id;
    try {
      const outline = selected.kind === 'outline';
      if (!outline) await Promise.all([loadScript(selected.src), loadStyle('assets/katex/katex.min.css'), course.glossary ? loadScript(course.glossary) : Promise.resolve()]);
      if (selected.kind === 'model') await loadWindingAssets();
      if (selected.id.startsWith('transformer-')) await loadStyle('courses/electrical-machines/model/transformer-lesson.css');
      if (selected.supplement === 'physics-001') await Promise.all([loadScript('courses/hs-physics/physics-001/models.js'), loadScript('courses/hs-physics/physics-001/reader.js'), loadStyle('courses/hs-physics/physics-001/reader.css')]);
      if (selected.supplement === 'english-2027') await Promise.all([loadScript('courses/hs-english/review-2027/reader.js'), loadStyle('courses/hs-english/review-2027/reader.css')]);
      if (selected.supplement === 'emc-4-review') await loadScript('courses/electromagnetic-compatibility/lessons/emc-4-review-interactions.js');
      if (course.id === 'electromagnetic-compatibility' && selected.id.startsWith('emc-4-')) await loadScript('courses/electromagnetic-compatibility/lessons/emc-4-source-interactions.js');
      if (course.id === 'electromagnetic-compatibility' && selected.id === 'emc-4-4') await loadScript('courses/electromagnetic-compatibility/model/emc4-depth.js');
      if (course.id === 'electromagnetic-compatibility' && ['emc-3-2','emc-3-3'].includes(selected.id)) await loadScript('courses/electromagnetic-compatibility/model/emc3-depth.js');
      if (course.id === 'electromagnetic-compatibility' && ['emc-2-2','emc-2-3'].includes(selected.id)) await loadScript('courses/electromagnetic-compatibility/model/emc2-depth.js');
      if (course.id === 'electromagnetic-compatibility' && ['emc-1-2','emc-1-3'].includes(selected.id)) await loadScript('courses/electromagnetic-compatibility/model/emc1-depth.js');
      if (selected.id === 'emc-5-5') await loadScript('courses/electromagnetic-compatibility/lessons/emc-5-5-interactions.js');
      if (['emc-7-1','emc-7-4','emc-7-review'].includes(selected.id)) await loadScript('courses/electromagnetic-compatibility/lessons/emc-7-interactions.js');
      if (course.id === 'new-energy-materials') await loadScript('courses/new-energy-materials/lessons/nem-4-interactions.js');
      if (course.id === 'electrical-materials' && ['em-8-1','em-8-4'].includes(selected.id)) await loadScript('courses/electrical-materials/emat8-labs.js');
      if (course.id === 'electrical-materials' && ['em-2-2','em-2-4','em-2-5'].includes(selected.id)) await loadScript('courses/electrical-materials/emat2-labs.js');
      if (course.id === 'electrical-materials' && selected.id === 'em-1-1') await loadScript('courses/electrical-materials/emat1-labs.js');
      if (course.id === 'electrical-materials' && ['em-7-1','em-7-2'].includes(selected.id)) await loadScript('courses/electrical-materials/emat7-labs.js');
      if (course.id === 'electrical-materials' && ['em-6-1','em-6-3','em-6-4'].includes(selected.id)) await loadScript('courses/electrical-materials/emat6-labs.js');
      if (course.id === 'electrical-materials' && selected.id === 'em-5-2') await loadScript('courses/electrical-materials/emat5-labs.js');
      if (course.id === 'electrical-materials' && ['em-4-2','em-4-3'].includes(selected.id)) await loadScript('courses/electrical-materials/emat4-labs.js');
      if (course.id === 'electrical-materials' && ['em-3-3','em-3-4'].includes(selected.id)) await loadScript('courses/electrical-materials/emat3-labs.js');
      if (['nem-5-2','nem-5-3','nem-5-4','nem-5-6'].includes(selected.id)) await loadScript('courses/new-energy-materials/lessons/nem-5-interactions.js');
      if (selected.id === 'nem-4-6') await Promise.all([loadScript('assets/katex/katex.runtime.js'), loadScript('courses/new-energy-materials/lessons/nem-4-6-orr.js')]);
      if (selected.id === 'nem-2-6') await loadScript('courses/new-energy-materials/lessons/nem-2-6-interactions.js');
      if (['nem-1-4','nem-3-1','nem-3-7','nem-5-1','nem-6-1'].includes(selected.id)) await loadScript('courses/new-energy-materials/lessons/nem-discussion-interactions.js');
      const body = $('#lesson-body');
      if (!body || body.dataset.lessonKey !== key) return;
      const payload = outline ? {} : window.LN_LESSONS[key];
      if (outline) {
        body.innerHTML = '<h2>' + escapeHTML(selected.title) + '</h2>';
        if (course.hideOutlineEntries) {
          const target = selected.outlineTarget;
          const first = target ? listedSections(course).find(section => section.id === target.section) : listedSections(course).find(section => section.group === selected.group);
          const jump = target?.anchor ? '/' + encodeURIComponent(target.anchor) : '';
          body.insertAdjacentHTML('beforeend', '<p>这是旧目录条目。' + (first
            ? '当前主题从<a href="#course/' + course.id + '/' + first.id + jump + '">' + escapeHTML(first.title) + '</a>开始。'
            : '<a href="#course/' + course.id + '/map">查看课程图谱</a>。') + '</p>');
        }
      }
      else if (selected.kind === 'pdf') renderPdf(payload, body, anchor);
      else if (selected.kind === 'document') {
        body.innerHTML = (payload.html || '') + '<h2>' + escapeHTML(selected.title) + '</h2><p><a class="secondary-button" href="' + payload.pdf + '" target="_blank" rel="noopener">原 PDF</a> <a class="secondary-button" href="' + payload.pdf + '" download>下载</a></p>' + payload.pages.map((page, index) => '<figure class="pdf-page pdf-reference-page"><a href="' + page.src + '" target="_blank" rel="noopener" aria-label="打开原尺寸速查页"><img src="' + page.src + '" width="' + page.width + '" height="' + page.height + '" loading="lazy" decoding="async" alt="变压器公式速查，第' + (index + 1) + '页"></a></figure>').join('');
      } else body.innerHTML = payload.html;
      window.LNCrossKnowledge.mountLesson(body, course, selected);
      if (course.id === 'new-energy-materials') window.LN_MOUNT_NEM_DISCUSSION?.(body);
      if (selected.id === 'nem-4-6') window.LN_MOUNT_NEM_ORR?.(body);
      if (course.id === 'new-energy-materials') window.LN_MOUNT_NEM4?.(body);
      if (course.id === 'new-energy-materials') window.LN_MOUNT_NEM5?.(body);
      if (course.id === 'electrical-materials') window.LN_MOUNT_EMAT3?.(body);
      if (course.id === 'electrical-materials') window.LN_MOUNT_EMAT4?.(body);
      if (course.id === 'electrical-materials') window.LN_MOUNT_EMAT5?.(body);
      if (course.id === 'electrical-materials') window.LN_MOUNT_EMAT6?.(body);
      if (course.id === 'electrical-materials') window.LN_MOUNT_EMAT7?.(body);
      if (course.id === 'electrical-materials') window.LN_MOUNT_EMAT1?.(body);
      if (course.id === 'electrical-materials') window.LN_MOUNT_EMAT2?.(body);
      if (course.id === 'electrical-materials') window.LN_MOUNT_EMAT8_DEPTH?.(body);
      if (selected.supplement === 'emc-4-review') window.LN_MOUNT_EMC4_REVIEW?.(body);
      if (course.id === 'electromagnetic-compatibility' && selected.id.startsWith('emc-4-')) window.LN_MOUNT_EMC4_SOURCE?.(body);
      if (course.id === 'electromagnetic-compatibility') window.LN_MOUNT_EMC1_DEPTH?.(body);
      if (course.id === 'electromagnetic-compatibility') window.LN_MOUNT_EMC2_DEPTH?.(body);
      if (course.id === 'electromagnetic-compatibility') window.LN_MOUNT_EMC3_DEPTH?.(body);
      if (course.id === 'electromagnetic-compatibility') window.LN_MOUNT_EMC4_DEPTH?.(body);
      if (selected.id === 'emc-5-5') window.LN_MOUNT_EMC55_LABS?.(body);
      if (['emc-7-1','emc-7-4','emc-7-review'].includes(selected.id)) window.LN_MOUNT_EMC7?.(body);
      window.LNPractice.prepareLesson(body);
      body.querySelectorAll(':scope > [role="tabpanel"][hidden]').forEach(panel => { panel.hidden = false; });
      if (selected.id === 'transformer-sec21' || selected.id === 'transformer-sec28') {
        await loadScript('courses/electrical-machines/model/transformer-structure.js');
        if (selected.id === 'transformer-sec21') window.LN_MOUNT_TRANSFORMER_MODELS?.();
        if (selected.id === 'transformer-sec28') window.LN_MOUNT_TRANSFORMER_QUIZ?.();
      }
      const questionJump=body.querySelector('[data-homework-jump]');
      if (questionJump && anchor?.startsWith('question-')) questionJump.value=anchor.slice(9);
      questionJump?.addEventListener('change', event => {
        const question=payload.questions?.find(q=>q.number===event.target.value);
        if (question) {
          if (readerDirectory.open) readerDirectory.close();
          window.LNPublication.followReference('#course/'+course.id+'/'+selected.id+'/'+question.anchor,body);
        }
      });
      questionNavigation = questionJump?.closest('.homework-navigation') || null;
      placeQuestionNavigation();
      if (payload.html) {
        window.LNPublication.prepare(body, course, selected);
        // This lesson renders TeX after loading; attach definitions only to real KaTeX atoms.
        if (!(course.id === 'automatic-control' && selected.id === 'ac-4-3-1')) {
          window.LNGlossary.prepare(body, course, selected);
        }
        window.LNResources.mountLesson(body);
        if (course.id === 'digital-signal-processing' && selected.id === 'dsp-7-3') {
          try {
            await loadScript('courses/digital-signal-processing/window-lab.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LNDspWindowLab?.mount(body);
          } catch (error) { console.error('DSP window lab:', error); }
          try {
            await loadScript('assets/katex/katex.runtime.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            body.querySelectorAll('[data-dsp-tex]').forEach(element => {
              try {
                window.katex?.render(element.dataset.dspTex, element, {
                  displayMode: element.dataset.display === 'true', throwOnError: true,
                  strict: 'error', trust: false, output: 'htmlAndMathml'
                });
              } catch (error) { console.error('DSP formula:', error); }
            });
          } catch (error) { /* Readable mathematical fallback remains. */ }
        }
        if (course.id === 'automatic-control') {
          await loadStyle('courses/automatic-control/control-lab.css');
          if (!body.isConnected || body.dataset.lessonKey !== key) return;
          if (body.querySelector('[data-ac-history], [data-ac-history-quiz]')) {
            await loadScript('courses/automatic-control/history-labs.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_MOUNT_AC_HISTORY?.(body);
          }
          if (['ac-3-3', 'ac-3-5', 'ac-3-6'].includes(selected.id)) {
            await loadScript('courses/automatic-control/control-lab.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_MOUNT_CONTROL_LABS?.(body);
          }

          if (['ac-6-2','ac-6-3'].includes(selected.id)) {
            await loadScript('courses/automatic-control/ac6-depth-labs.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_MOUNT_AC6_DEPTH?.(body);
          }
          if (['ac-5-2','ac-5-4','ac-5-6','ac-5-8','ac-5-9','ac-5-10'].includes(selected.id)) {
            await loadScript('courses/automatic-control/ac5-depth-labs.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_MOUNT_AC5_DEPTH?.(body);
          }
          if (['ac-5-3-1', 'ac-5-5-1', 'ac-5-5-2', 'ac-5-6-8'].includes(selected.id)) {
            await Promise.all([
              loadStyle('courses/automatic-control/frequency-lab.css'),
              loadScript('courses/automatic-control/frequency-lab.js'),
              loadScript('assets/katex/katex.runtime.js')
            ]);
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            body.querySelectorAll('[data-ac-tex]').forEach(element => {
              try {
                window.katex?.render(element.dataset.acTex, element, {
                  displayMode: true, throwOnError: true, strict: 'error',
                  trust: false, output: 'htmlAndMathml'
                });
              } catch (error) { console.error('Frequency analysis formula:', error); }
            });
            window.LNGlossary.prepare(body, course, selected);
            window.LN_MOUNT_AC_FREQUENCY?.(body);
          }
          if (selected.id === 'ac-4-3-1') {
            await Promise.all([
              loadStyle('courses/automatic-control/root-locus-synthesis.css'),
              loadScript('courses/automatic-control/root-locus-synthesis.js'),
              loadScript('assets/katex/katex.runtime.js')
            ]);
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            // Render this supplement's original TeX on demand; preserve readable fallback
            // when KaTeX is unavailable or a formula cannot be rendered.
            if (window.katex?.render) {
              body.querySelectorAll('[data-ac-tex]').forEach(element => {
                try {
                  window.katex.render(element.dataset.acTex, element, {
                    displayMode: element.dataset.acDisplay === 'true',
                    throwOnError: true, strict: 'error',
                    trust: false, output: 'htmlAndMathml'
                  });
                } catch (error) {
                  console.error('Automatic-control synthesis formula:', error);
                }
              });
            }
            window.LNGlossary.prepare(body, course, selected);
            window.LN_MOUNT_AC_SYNTHESIS?.(body);
          }
          if (selected.id === 'ac-4-2-2') {
            await Promise.all([
              loadStyle('courses/automatic-control/root-locus-lab.css'),
              loadScript('courses/automatic-control/root-locus-lab.js')
            ]);
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_MOUNT_ROOT_LOCUS?.(body);
          }
        }
        if (course.id === 'robot-drive-engineering') {
          await loadStyle('courses/robot-drive-engineering/model/drive-labs.css');
          if (!body.isConnected || body.dataset.lessonKey !== key) return;
          if (body.querySelector('[data-rd-lab]')) {
            try {
              await loadScript('courses/robot-drive-engineering/model/drive-labs.js');
              if (!body.isConnected || body.dataset.lessonKey !== key) return;
              window.LN_MOUNT_DRIVE_LABS?.(body);
            } catch (error) { /* Keep the static calculation readable. */ }
          }
        }
        if (course.id === 'electrical-machines' && selected.id === 'dc-homework-review') {
          // Only this reviewed homework lesson needs the KaTeX runtime; other lessons remain static.
          try {
            await loadScript('assets/katex/katex.runtime.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            if (!window.katex?.render) throw new Error('KaTeX unavailable');
            body.querySelectorAll('[data-dc-tex]').forEach(element => {
              window.katex.render(element.dataset.dcTex, element, {
                displayMode: element.dataset.dcDisplay === 'block',
                throwOnError: true, strict: 'error',
                trust: false, output: 'htmlAndMathml'
              });
            });
          } catch (error) {
            // Original explanatory steps stay readable if the math library is unavailable.
            body.querySelectorAll('.dc-hw-math-fallback').forEach(el => {
              el.textContent = '公式暂未完成排版，请参考相邻的文字计算过程';
            });
            console.error('LN DC homework KaTeX rendering failed', error);
          }
        }
        if (course.id === 'electrical-materials' && (['em-thermoelectric','em-exam-20261204','em-3-1','em-sem-depth'].includes(selected.id) || /^em-8-[1-7]$/.test(selected.id))) {
          try {
            await loadScript('courses/electrical-materials/materials-dec04-labs.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LNMaterialsDec04?.mount(body);
          } catch (error) { console.error('Electrical materials December lab:', error); }
          try {
            await loadScript('assets/katex/katex.runtime.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            body.querySelectorAll('[data-dec-tex]').forEach(element => {
              const surface = element.querySelector(':scope > .paper-equation-scroll') || element;
              try { window.katex?.render(element.dataset.decTex, surface, {
                displayMode: element.dataset.decDisplay === 'block', throwOnError: true,
                strict: 'error', trust: false, output: 'htmlAndMathml'
              }); } catch (error) { console.error('Electrical materials formula:', error); }
            });
            window.LNGlossary.prepare(body, course, selected);
          } catch (error) { /* Retain the text fallback if typesetting cannot load. */ }
        }
        if (course.id === 'electrical-materials' && selected.id === 'em-4-3') {
          try {
            await loadScript('courses/electrical-materials/mobility-lab.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_MobilityLab?.mount(body);
          } catch { /* The static diagram and derivation stay available. */ }
        }
        if (course.id === 'electrical-materials' && /^em-8-[1-7]$/.test(selected.id)) {
          try {
            await loadScript('courses/electrical-materials/chapter8-labs.js');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LNMaterialsChapter8?.mount(body);
          } catch (error) { console.error('Chapter 8 labs:', error); }
        }
        bindInlineModels(body);
        // Keep the original winding 3D model intact; the comparison lab is a separate idealized model.
        if (course.id === 'electrical-machines' && body.querySelector('.dc-reasoning')) {
          try {
            await loadStyle('courses/electrical-machines/model/dc-learning-lab.css');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            if (body.querySelector('[data-dc-winding-lab], [data-dc-question]')) {
              await loadScript('courses/electrical-machines/model/dc-learning-lab.js');
              if (!body.isConnected || body.dataset.lessonKey !== key) return;
              window.LN_DCMachinesLabs?.mount(body);
            }
          } catch (error) {
            // Keep the noninteractive reasoning and equations readable when an asset fails.
          }
        }
        if (course.id === 'electrical-machines' && ['dc-sec31', 'dc-sec32', 'dc-sec33'].includes(selected.id)) {
          try {
            await loadStyle('courses/electrical-machines/model/dc-reaction-lab.css');
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            if (body.querySelector('[data-dc-supp-tex]')) {
              await loadScript('assets/katex/katex.runtime.js');
              if (!body.isConnected || body.dataset.lessonKey !== key) return;
              if (window.katex?.render) {
                body.querySelectorAll('[data-dc-supp-tex]').forEach((element) => {
                  try { window.katex.render(element.dataset.dcSuppTex, element, {
                    displayMode: false, throwOnError: true, strict: 'error',
                    trust: false, output: 'htmlAndMathml'
                  }); } catch (error) { console.error('DC supplement math:', error); }
                });
                window.LNGlossary.prepare(body, course, selected);
              }
            }
            if (selected.id === 'dc-sec33' && body.querySelector('[data-dc-reaction-lab]')) {
              await loadScript('courses/electrical-machines/model/dc-reaction-lab.js');
              if (!body.isConnected || body.dataset.lessonKey !== key) return;
              window.LN_DCReactionLab?.mount(body);
            }
          } catch (error) {
            // Without JavaScript the declared model and reading guidance remain visible.
          }
        }
        if (course.id === 'electrical-machines' && body.querySelector('[data-induction-lab]')) {
          try { await loadScript('courses/electrical-machines/model/induction-frequency-lab.js'); if (!body.isConnected || body.dataset.lessonKey !== key) return; window.LN_InductionLab?.mount(body); } catch { /* Static derivation remains available. */ }
        }
        if (course.id === 'electrical-machines' && body.querySelector('[data-em-ch4], .em-ch4-figure')) {
          try {
            await Promise.all([loadScript('courses/electrical-machines/model/ac-ch4-labs.js'), loadStyle('courses/electrical-machines/model/ac-ch4-labs.css')]);
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_ACCh4?.mount(body);
          } catch { /* Static derivation remains available. */ }
        }
        if (course.id === 'electrical-machines' && body.querySelector('[data-em-ch5], .em-ch5-figure')) {
          try {
            await Promise.all([loadScript('courses/electrical-machines/model/ac-ch5-labs.js'), loadStyle('courses/electrical-machines/model/ac-ch5-labs.css')]);
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_ACCh5?.mount(body);
          } catch { /* Static derivation remains available. */ }
        }
        if (course.id === 'electrical-machines' && body.querySelector('[data-em-ch6], .em-ch6-figure')) {
          try {
            await Promise.all([loadScript('courses/electrical-machines/model/ac-ch6-labs.js'), loadStyle('courses/electrical-machines/model/ac-ch6-labs.css')]);
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_ACCh6?.mount(body);
          } catch { /* Static derivation remains available. */ }
        }
        if (course.id === 'electrical-machines' && body.querySelector('[data-mmf-lab]')) {
          try {
            await Promise.all([
              loadScript('courses/electrical-machines/model/rotating-mmf-lab.js'),
              loadStyle('courses/electrical-machines/model/rotating-mmf-lab.css')
            ]);
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_RotatingMMFLab?.mount(body);
          } catch {
            // The static derivation stays usable if the optional model fails to load.
          }
        }
        if (course.id === 'electromagnetic-compatibility' && body.querySelector('[data-emc-lab], [data-ch6-quiz]')) {
          // Educational models are optional; keep the static lesson readable if loading fails.
          try {
            await Promise.all([
              loadScript('courses/electromagnetic-compatibility/model/emc-labs.js'),
              loadStyle('courses/electromagnetic-compatibility/model/emc-labs.css')
            ]);
            if (!body.isConnected || body.dataset.lessonKey !== key) return;
            window.LN_MOUNT_EMC_LABS?.(body);
            if (body.querySelector('[data-emc-tex]')) window.LNGlossary.prepare(body, course, selected);
          } catch (error) {
            // Leave the source-backed explanation and static calculation visible.
          }
        }
        if (selected.supplement === 'physics-001') window.LNPhysics001.mount(body, payload);
        if (selected.supplement === 'english-2027') window.LNEnglish2027.mount(body, payload);
      }
      body.setAttribute('aria-busy', 'false');
      body.classList.toggle('model-lesson', selected.kind === 'model');
      body.classList.toggle('pdf-lesson', selected.kind === 'pdf' || selected.kind === 'document');
      const resource = course.resources?.[selected.group];
      $('#lesson-tools').innerHTML = !resource ? '' : resource.links ? resource.links.map(link => '<a href="' + escapeHTML(link.href) + '"' + (link.href.startsWith('https:') ? ' target="_blank" rel="noopener"' : '') + '>' + escapeHTML(link.label) + '</a>').join('') : '<a href="courses/electrical-machines/files/' + resource.guide + '" target="_blank" rel="noopener">' + escapeHTML(resource.guideLabel || '讲义 PDF') + '</a><a href="courses/electrical-machines/files/' + resource.quickref + '" target="_blank" rel="noopener">速查 PDF</a>';
      // Keep exact per-lesson technical URLs accessible without repeating a references footer in the teaching article.
      // The original elements are MOVED, not hidden or duplicated, so links and provenance remain intact.
      const specificSources = [...body.querySelectorAll(':scope > details.reading-references, :scope > details.rd-sources')];
      if (specificSources.length) {
        const toolShelf = $('#lesson-tools');
        specificSources.forEach(source => {
          source.classList.add('lesson-source-tool');
          const summary = source.querySelector(':scope > summary');
          if (summary) summary.textContent = '本节资料';
          toolShelf.append(source);
        });
      }
      const sequence=readingSections(course,selected),index = sequence.indexOf(selected);
      $('#lesson-pagination').innerHTML = index < 0 ? '' : (index > 0 ? '<a href="#course/' + course.id + '/' + sequence[index - 1].id + '">' + icon('back') + '上一节</a>' : '<span></span>') + (index < sequence.length - 1 ? '<a href="#course/' + course.id + '/' + sequence[index + 1].id + '">下一节' + icon('chevron') + '</a>' : '');
      window.LNEmcExam.mountLesson(body, course, selected, loadEmcReviewMath);
      settleReaderChrome(body, selected);
      settleReaderHeader(body, selected, course);
      window.LNPublication.settle(body, anchor);
      window.LNFormulaPins?.mount(body, course, selected);
      body.dataset.printReady='yes';
      // Returning to a remembered reading position is instant: no enter rise to shift the restored offset.
      if (!restorePracticePosition(body)) playEnter(body);
    } catch (error) {
      const body = $('#lesson-body');
      if (body?.dataset.lessonKey === key) {
        body.setAttribute('aria-busy', 'false');
        body.innerHTML = '<p role="alert">课程加载失败。</p><button class="secondary-button" data-retry-lesson>重试</button>';
        $('[data-retry-lesson]', body).addEventListener('click', () => { void loadLesson(course, selected, anchor); });
      }
    }
  }

  function plainHeading(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function settleReaderTitle(body, selected) {
    const titleText = String(selected?.title || '').trim();
    if (!titleText) return null;
    const key = plainHeading(titleText);
    const same = [...body.querySelectorAll('h1, h2')].find(el => plainHeading(el.textContent) === key && !el.closest('svg, dialog'));
    let title;
    if (same?.tagName === 'H1') title = same;
    else if (same) {
      title = document.createElement('h1');
      if (same.id) title.id = same.id;
      same.replaceWith(title);
    } else {
      title = document.createElement('h1');
    }
    // The catalog title stays the exact text content; the section number is only wrapped for tone.
    const [number, rest] = splitSectionNumber(titleText);
    title.replaceChildren();
    if (number) {
      const label = document.createElement('span');
      label.className = 'reader-section-number'; label.textContent = number;
      title.append(label, document.createTextNode(rest));
    } else title.textContent = titleText;
    title.classList.add('reader-section-title');
    let header = body.querySelector(':scope > .reader-section-header');
    if (!header) { header = document.createElement('header'); header.className = 'reader-section-header'; }
    if (title.parentElement !== header) header.prepend(title);
    if (header.parentElement !== body || body.firstElementChild !== header) body.prepend(header);
    return title;
  }

  // Compact opening: one eyebrow line, the title, an optional lede and one metadata line that also carries
  // the 本节速跳 toggle and the short reference links, so the first paragraph starts high on every screen.
  function settleReaderHeader(body, selected, course) {
    const header = body.querySelector(':scope > .reader-section-header'), title = header?.querySelector('h1.reader-section-title');
    if (!header || !title) return;
    header.querySelectorAll('.reader-eyebrow, .reader-section-lede, .reader-meta').forEach(node => node.remove());
    const eyebrow = document.createElement('p'); eyebrow.className = 'reader-eyebrow';
    const chapter = String(selected.group || '').replace(/^第\s*(\d+)\s*章\s*/, '第 $1 章　');
    eyebrow.innerHTML = '<i aria-hidden="true"></i><span>' + escapeHTML(chapter) + '</span><b>' + escapeHTML(course.title) + '</b>';
    header.prepend(eyebrow);
    const [number, rest] = splitSectionNumber(selected.title), name = rest.trim();
    let lede = '';
    const first = [...body.querySelectorAll('h2')].find(h => !h.closest('.reader-section-header, svg, dialog, details, .margin-note'));
    if (first && number) {
      const text = first.textContent.replace(/\s+/g, ' ').trim().replace(/^[一二三四五六七八九十]+、\s*/, '');
      if (text.startsWith(number) && !/\d/.test(text.charAt(number.length))) {
        const after = text.slice(number.length).trim(), colon = after.match(/^(.*?)[：:]\s*(.+)$/);
        if (colon) { lede = colon[2].trim(); first.classList.add('is-duplicate-title'); }
        else {
          const extra = after.replace(name, '').trim();
          if (!extra || String(selected.group || '').includes(extra)) first.classList.add('is-duplicate-title');
          else lede = after;
        }
      }
    }
    if (lede) { const p = document.createElement('p'); p.className = 'reader-section-lede'; p.textContent = lede; title.after(p); }
    const plainLesson = !body.classList.contains('model-lesson') && !body.classList.contains('pdf-lesson');
    const textLength = (body.textContent || '').replace(/\s/g, '').length;
    if (plainLesson && textLength > 400) {
      const jump = body.querySelector('details.section-jumplinks');
      const points = body.querySelectorAll('.section-jump-grid a').length, equations = body.querySelectorAll('.paper-equation.is-numbered').length;
      const minutes = Math.max(3, Math.round(textLength / 520)), model = body.querySelector('.p3d-card, .t3d-shell');
      const meta = document.createElement('div'); meta.className = 'reader-meta';
      meta.innerHTML = (points && !jump ? '<span><b>' + points + '</b>知识点</span>' : '') + (equations ? '<span><b>' + equations + '</b>公式</span>' : '') + '<span>约 <b>' + minutes + '</b> 分钟</span>' + (model ? '<span>含三维模型</span>' : '');
      if (jump && points) {
        // The jump list opens as a small floating panel from the count; it no longer costs its own row.
        jump.classList.add('reader-jump'); jump.classList.remove('margin-note'); jump.open = false;
        const summary = jump.querySelector(':scope > summary') || jump.insertBefore(document.createElement('summary'), jump.firstChild);
        summary.innerHTML = '<b>' + points + '</b>知识点';
        summary.setAttribute('aria-label', '本节速跳：' + points + ' 个知识点');
        meta.prepend(jump);
      }
      const tools = $('#lesson-tools');
      // Short reference links ride on the same line; a long 本节资料 list keeps its own shelf.
      if (tools && !tools.hidden && tools.parentElement === body && !tools.querySelector('details') && tools.children.length <= 3) {
        tools.classList.add('reader-meta-links'); meta.append(tools);
      }
      header.append(meta);
    }
  }

  // Subsection numbers sit inline in the accent tone; nothing hangs into the sidebar gutter.
  function settleHeadingNumbers(body) {
    body.querySelectorAll('h3').forEach(heading => {
      if (heading.querySelector('.heading-number') || heading.closest('svg, dialog, figure, table, .margin-note, details, .practice-question')) return;
      const first = heading.firstChild;
      if (!first || first.nodeType !== 3) return;
      const match = first.textContent.match(/^\s*(\d{1,2})(?:\.|、)(?!\d)\s*/);
      if (!match) return;
      first.textContent = first.textContent.slice(match[0].length);
      const label = document.createElement('span'); label.className = 'heading-number'; label.textContent = match[1].padStart(2, '0');
      heading.prepend(label);
    });
  }

  function settleReaderChrome(body, selected) {
    if (!body.isConnected) return;
    settleReaderTitle(body, selected);
    settleHeadingNumbers(body);
    body.querySelectorAll('.section-jumplinks').forEach(box => {
      if (box.tagName === 'DETAILS') {
        box.classList.add('margin-note');
        box.open = wideMargin.matches;
        return;
      }
      const details = document.createElement('details');
      details.className = 'section-jumplinks margin-note';
      details.open = wideMargin.matches;
      const summary = document.createElement('summary');
      const title = box.querySelector('.section-jump-title');
      summary.textContent = (title?.textContent || '本节要点').replace(/\s+/g, ' ').trim();
      details.append(summary);
      const grid = box.querySelector('.section-jump-grid');
      if (grid) details.append(grid);
      box.replaceWith(details);
    });
    body.querySelectorAll('figure > figcaption').forEach(caption => {
      if (caption.closest('.p3d-card, .t3d-shell, .diagram, .inline-model, .pdf-page, .supplement-figure, .emc-figure-scroll')) return;
      const text = caption.textContent.replace(/\s+/g, '');
      if (text && text.length <= 42) caption.classList.add('margin-note');
    });
    body.querySelectorAll('.cross-knowledge-inline').forEach(note => note.classList.add('margin-note'));
    markFixedArt(body);
    const tools = $('#lesson-tools');
    if (tools) {
      tools.classList.add('margin-note');
      const hasContent = [...tools.childNodes].some(node => node.nodeType === 1 || (node.textContent || '').trim());
      tools.hidden = !hasContent;
      if (tools.parentElement !== body) {
        const title = body.querySelector(':scope > .reader-section-header') || body.querySelector('h1.reader-section-title, h1, h2');
        if (title) title.after(tools);
        else body.prepend(tools);
      }
    }
  }

  // Figures drawn with hard-coded light paper (e.g. fill="#f4f7fb" panels, #334155 labels) would stay white
  // boards in dark mode. Mark them so dark mode re-maps them as a whole (invert + hue-rotate keeps hues);
  // theme-aware SVGs (currentColor / CSS variables) are left alone.
  function markFixedArt(body) {
    const lum = value => {
      const v = String(value || '').trim().toLowerCase();
      if (v === 'white') return 1; if (v === 'black') return 0;
      let m = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/), rgb;
      if (m) { const h = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1]; rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
      else if ((m = v.match(/^rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/))) rgb = [m[1], m[2], m[3]].map(Number);
      else return null;
      return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    };
    body.querySelectorAll('figure svg, .diagram svg, svg.scientific-svg').forEach(svg => {
      if (svg.closest('.p3d-card, .t3d-shell, .is-fixed-art, motor-winding-viewer') || svg.classList.contains('icon')) return;
      const box = svg.viewBox?.baseVal, area = box && box.width * box.height;
      let paper = false, ink = 0;
      svg.querySelectorAll('rect, path, polygon, circle, ellipse').forEach(shape => {
        if (paper) return;
        const l = lum(shape.getAttribute('fill') || shape.style.fill);
        if (l === null || l < .86 || !area || shape.tagName.toLowerCase() !== 'rect') return;
        const w = parseFloat(shape.getAttribute('width')) || 0, h = parseFloat(shape.getAttribute('height')) || 0;
        if (w * h > area * .12) paper = true;
      });
      svg.querySelectorAll('text, tspan').forEach(text => { const l = lum(text.getAttribute('fill') || text.style.fill); if (l !== null && l < .32) ink++; });
      if (paper || ink >= 2) svg.classList.add('is-fixed-art');
    });
  }

  function restorePracticePosition(root) {
    const frame = history.state?.practiceReadingPosition;
    if (frame?.hash !== location.hash) return false;
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!root.isConnected || history.state?.practiceReadingPosition?.hash !== frame.hash || location.hash !== frame.hash) return;
      const trigger = frame.directory ? $('[data-reader-directory]', readerDock) : $$('[data-open-practice]', main)[frame.triggerIndex];
      if (trigger && !frame.directory) {
        for (let parent = trigger.parentElement; parent && parent !== main; parent = parent.parentElement) {
          if (parent instanceof HTMLDetailsElement) parent.open = true;
        }
      }
      if (trigger?.getClientRects().length && !frame.directory) {
        window.scrollBy({ top: trigger.getBoundingClientRect().top - frame.offset, behavior: 'instant' });
      } else {
        window.scrollTo({ left: frame.x, top: frame.y, behavior: 'instant' });
      }
      if (trigger?.getClientRects().length) trigger.focus({ preventScroll: true });
    })));
    return true;
  }

  function renderPractice(id, sectionId, questionId) {
    const course = courses.find(course => course.id === id);
    const section = course?.sections.find(section => section.id === sectionId);
    const origin = history.state?.practiceReadingOrigin;
    const destination = origin || (course ? '#course/' + id + '/' + (section?.id || 'map') : '');
    practiceReturn.hidden = !destination;
    if (destination) {
      practiceReturn.href = destination;
      const originSection = destination.split('/')[2];
      $('span', practiceReturn).textContent = originSection && originSection !== 'map' ? '返回正文' : '返回课程';
    }
    main.classList.add('course-main', 'practice-main');
    main.innerHTML = window.LNPractice.pageHtml();
    window.LNPractice.mount(main, id, section?.id, questionId);
  }

  function renderRoute() {
    window.LNPhysics001?.onRoute();
    window.LNEnglish2027?.onRoute();
    window.LNPractice.onRoute?.();
    window.LNResources.onRoute();
    window.LNPublication.onRoute();
    window.LNGlossary.onRoute();
    window.LNFormulaPins?.onRoute();
    crumbHTML = '';
    let [view, id, sectionId, rawAnchor] = location.hash.slice(1).split('/');
    if (view === 'highschool' && !id) {
      view = 'category';
      id = 'highschool';
      history.replaceState(history.state, '', '#category/highschool');
    }
    let anchor = rawAnchor;
    try { anchor = rawAnchor ? decodeURIComponent(rawAnchor) : ''; } catch { anchor = ''; }
    if (readerDirectory.open) readerDirectory.close();
    practiceReturn.hidden = true;
    readerDock.hidden = true;
    readerDock.innerHTML = '';
    questionNavigation = null;
    for (const slot of [$('#reader-question-slot'), $('#reader-directory-question')]) {
      slot.replaceChildren(); slot.hidden = true;
    }
    document.body.classList.remove('is-reading', 'directory-open');
    main.classList.remove('course-main', 'map-main', 'practice-main');
    currentView = ['favorites', 'course', 'highschool', 'resources', 'practice', 'knowledge'].includes(view) ? view : 'overview';
    if (['overview', 'favorites'].includes(currentView)) {
      if (lastLibrary !== currentView) { query = ''; knowledgeKind = ''; knowledgeLimit = knowledgePageSize; }
      lastLibrary = currentView;
    }
    category = view === 'category' ? (libraryGroups[id] || categories[id] || '全部') : '全部';
    let title = currentView === 'favorites' ? '收藏' : (category === '全部' ? '课程' : category);
    const outlineCourse = courses.find(course => course.id === id && course.outlineOnly);
    if (currentView === 'course') {
      title = renderCourse(id, sectionId, anchor);
      if (window.name!=='LN_PRINT_SOURCE' && courses.find(c => c.id === id)?.sections.some(s => s.id === sectionId)) {
        const savedRecent = readStored('ln.recent.v1', recent);
        recent = [{course:id, section:sectionId}, ...(Array.isArray(savedRecent) ? savedRecent : []).filter(r => r && (r.course !== id || r.section !== sectionId))].slice(0,12);
        writeStored('ln.recent.v1', JSON.stringify(recent));
      }
    }
    else if (outlineCourse && ['practice', 'resources'].includes(currentView)) {
      title = outlineCourse.title;
      main.innerHTML = '<h1>' + escapeHTML(title) + '</h1><p>当前仅保留目录。</p><a class="secondary-button" href="#course/' + id + '">打开目录</a>';
    }
    else if (currentView === 'knowledge') { window.LNCrossKnowledge.render(main,id); title = '跨课程知识网络'; }
    else if (currentView === 'practice') { renderPractice(id, sectionId, anchor); title = '练习'; }
    else if (currentView === 'resources') { main.innerHTML = window.LNResources.pageHtml(id); window.LNResources.bindPage(main, id, sectionId); title = '实作与资料'; }
    else if (currentView === 'highschool' && id === 'resources') { main.innerHTML = window.LNHighSchool.resourcesHtml(); title = '教材与来源'; }
    else renderOverview();
    const crumb = $('#breadcrumb-current');
    if (crumbHTML) { crumb.innerHTML = crumbHTML; crumb.setAttribute('aria-label', '当前位置'); }
    else { crumb.textContent = title; crumb.removeAttribute('aria-label'); }
    document.title = title === '课程' ? 'LN' : title + ' · LN';
    $$('[data-nav]').forEach((link) => {
      if (link.dataset.nav === currentView && category === '全部') link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (currentView === 'course') {
      $$('[data-category]').forEach((link) => { link.classList.remove('active'); link.removeAttribute('aria-current'); });
    }
    renderSidebarCourses();
    mobileOpen = false;
    updateSidebar();
    if (currentView === 'course' && !$('#lesson-body', main)) restorePracticePosition(main.firstElementChild);
  }

  // Page and course switches: a short opacity + 6px rise (transform/opacity only). Lessons play it when
  // their body has settled, so the loading line never animates; reduced motion skips it entirely.
  // Page enter: a short opacity-only fade. Nothing moves, so restored scroll offsets, anchors and hit targets
  // are exact from the first frame.
  function playEnter(element) {
    if (!element?.animate || reducedMotion.matches) return;
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: motionMs('--t-enter', 220), easing: 'cubic-bezier(.4,0,.2,1)' });
  }

  function markRail() {
    const head = (location.hash.slice(1).split('/')[0] || 'overview');
    $$('[data-rail-nav]').forEach((link) => {
      if (link.dataset.railNav === head) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function navigateRoute() {
    renderRoute();
    markRail();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    main.focus({ preventScroll: true });
    if (!$('#lesson-body', main)) playEnter(main);
  }

  function openSettings() {
    if (mobile.matches && mobileOpen) setSidebar(false);
    if (!dialog.open) dialog.showModal();
  }

  const globalSearch = $('#ln-global-search');
  const globalInput = $('#ln-search-input');
  const normalizeSearch = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/\\(?:left|right|mathrm|mathbf|mathit|operatorname)\b/g, '').replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2').replace(/[{}]/g, '').trim();
  const aliases = [['bode','伯德图','波特图','bode图'],['fft','快速傅里叶变换'],['dft','离散傅里叶变换'],['emc','电磁兼容'],['routh','劳斯'],['fir','有限冲激响应'],['iir','无限冲激响应'],['esd','静电放电'],['旋转磁场','旋转磁动势'],['3d','三维']];
  let fullSearchEntries = [];
  let fullSearchLoaded = false;
  let searchLoading = null;
  let searchLimit = 40;
  let searchHistory = readStored('ln.search-history.v1', []);
  if (!Array.isArray(searchHistory)) searchHistory = [];
  const rememberSearch = () => {
    const q = globalInput.value.trim();
    if (q) { searchHistory = [q, ...searchHistory.filter(v => v !== q)].slice(0,8); writeStored('ln.search-history.v1', JSON.stringify(searchHistory)); }
  };
  function highlightSearch(value, q) {
    const s = String(value), at = s.toLowerCase().indexOf(q.toLowerCase());
    return at < 0 || !q ? escapeHTML(s) : escapeHTML(s.slice(0,at)) + '<mark>' + escapeHTML(s.slice(at,at+q.length)) + '</mark>' + escapeHTML(s.slice(at+q.length));
  }
  function renderGlobalSearch() {
    const q = globalInput.value.trim(), normalized = normalizeSearch(q);
    const type = $('#ln-search-kind').value, scope = $('#ln-search-scope').value;
    const list = $('#ln-search-results'), status = $('#ln-search-status');
    if (!normalized) {
      status.textContent = searchHistory.length ? '最近搜索' : '输入课程、知识点、公式或习题';
      list.innerHTML = searchHistory.map(v => '<li><button class="ln-history-query" data-recent-query="' + escapeHTML(v) + '">' + escapeHTML(v) + '</button></li>').join('');
      $('#ln-search-more').hidden = true; return;
    }
    knowledgeEntries ||= buildKnowledgeEntries();
    const base = courses.map(course => ({course, kind:'课程', label:'课程', title:course.title, route:'#course/'+course.id, search:[course.title,groupFor(course),...course.topics].join(' ')}));
    const terms = normalized.split(/\s+/).map(t => [t, ...aliases.filter(a => a.includes(t)).flat()]);
    const rows = [...base, ...knowledgeEntries, ...fullSearchEntries].filter(row => {
      if (type && row.kind !== type && row.label !== type) return false;
      if (scope === 'higher' && isHighSchool(row.course) || scope === 'highschool' && !isHighSchool(row.course)) return false;
      const hay = normalizeSearch(row.search);
      const compact = hay.replace(/\s+/g,'');
      return terms.every(group => group.some(t => hay.includes(t) || compact.includes(t.replace(/\s+/g,''))));
    });
    const score = row => {
      const title = normalizeSearch(row.title);
      return title === normalized ? 0 : title.includes(normalized) ? 1 : row.kind === '正文' ? 5 : row.kind === '课程' ? 3 : 2;
    };
    rows.sort((a,b) => score(a)-score(b));
    const unique = [...new Map(rows.map(r => [r.kind+'|'+r.route+(r.kind==='公式'?'|'+r.title:''),r])).values()];
    status.textContent = '找到 ' + unique.length + ' 项' + (!fullSearchLoaded ? ' · 正文索引尚未加载' : '');
    list.innerHTML = unique.slice(0,searchLimit).map(row => '<li><a href="' + escapeHTML(row.route) + '"><span class="knowledge-result-kind">' + escapeHTML(row.label || row.kind) + '</span><span><strong>' + highlightSearch(row.title,q) + '</strong><small>' + escapeHTML(row.course.title + (row.section ? ' · '+row.section.title : '')) + '</small></span></a></li>').join('');
    $('#ln-search-more').hidden = unique.length <= searchLimit;
  }
  function focusSearch() {
    if (mobile.matches && mobileOpen) setSidebar(false);
    if (!globalSearch.open) globalSearch.showModal();
    globalInput.focus(); globalInput.select();
    renderGlobalSearch();
    if (!searchLoading && !fullSearchLoaded) searchLoading = fetch('courses/search-content.json').then(r => {if(!r.ok) throw Error('索引不可用'); return r.json();}).then(rows => {
      fullSearchEntries = rows.flatMap(row => {
        const course = courses.find(c => c.id === row.course);
        const section = course?.sections.find(s => s.id === row.section);
        if (!section) return [];
        return [{course,section,kind:row.kind,label:row.kind,title:row.title || section.title,route:'#course/'+course.id+'/'+section.id+(row.anchor?'/'+encodeURIComponent(row.anchor):''),search:[row.text,row.title,section.title,course.title].join(' ')}];
      });
      fullSearchLoaded = true;
      if (globalSearch.open) renderGlobalSearch();
    }).catch(() => {searchLoading = null;});
  }
  globalInput.addEventListener('input', () => {searchLimit=40; renderGlobalSearch();});
  for (const id of ['ln-search-kind','ln-search-scope']) $('#'+id).addEventListener('change', () => {searchLimit=40; renderGlobalSearch();});
  $('#ln-search-more').addEventListener('click', () => {searchLimit+=40; renderGlobalSearch();});
  $('#ln-search-close').addEventListener('click', () => globalSearch.close());
  $('#ln-search-results').addEventListener('click', event => {
    const recent = event.target.closest('[data-recent-query]');
    if (recent) {globalInput.value=recent.dataset.recentQuery; searchLimit=40; renderGlobalSearch(); globalInput.focus(); return;}
    if (event.target.closest('a')) { rememberSearch(); globalSearch.close(); }
  });
  globalInput.addEventListener('keydown', event => {
    if(event.key==='Enter' || event.key==='ArrowDown') {
      const first=$('#ln-search-results a');
      if(first){event.preventDefault(); if(event.key==='Enter')first.click(); else first.focus();}
    }
  });
  globalSearch.addEventListener('close', () => rememberSearch());
  $('#ln-top-search').addEventListener('click', focusSearch);
  $('#sidebar-nav-mode').addEventListener('click', event => {
    const button=event.target.closest('[data-sidebar-mode]');
    if (button) {sidebarMode=button.dataset.sidebarMode; renderSidebarCourses();}
  });
  $('#sidebar-course-list').addEventListener('toggle', event => {
    const group=event.target.dataset.libraryGroup;
    if (!group || !event.target.isConnected) return;
    if (event.target.open) openGroups.add(group); else openGroups.delete(group);
    saveGroups();
  }, true);

  readerDock.addEventListener('click', (event) => {
    if (event.target.closest('[data-reader-directory]')) openReaderDirectory();
    const more = event.target.closest('.reader-more');
    if (more && event.target.closest('button, a')) more.open = false;
    if (event.target.closest('[data-print-open]')) {
      $('summary', more)?.focus();
      window.LNPrint?.open();
    }
    if (event.target.closest('[data-more-search]')) focusSearch();
    if (event.target.closest('[data-more-settings]')) openSettings();
    if (event.target.closest('[data-reader-top], [data-reader-more-top]')) {
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      main.focus({ preventScroll: true });
    }
  });
  document.addEventListener('click', event => {
    const jump = $('#lesson-body .reader-jump[open]');
    if (jump && (!jump.contains(event.target) || event.target.closest('.section-jump-grid a'))) jump.open = false;
    if (!event.target.closest('.reader-more')) {
      const more = $('.reader-more[open]', readerDock);
      if (more) more.open = false;
    }
  });
  main.addEventListener('keydown', event => {
    const jump = event.target.closest('.reader-jump[open]');
    if (event.key !== 'Escape' || !jump) return;
    event.preventDefault(); jump.open = false; $('summary', jump).focus();
  });
  readerDock.addEventListener('keydown', event => {
    const more = event.target.closest('.reader-more[open]');
    if (event.key !== 'Escape' || !more) return;
    event.preventDefault(); more.open = false; $('summary', more).focus();
  });
  $('#close-reader-directory').addEventListener('click', () => readerDirectory.close());
  readerDirectory.addEventListener('click', event => {
    if (!event.target.closest('[data-print-open]')) return;
    readerDirectory.close();
    window.LNPrint?.open();
  });
  // Reading progress: a 2px hairline under the top bar follows scroll position frame by frame.
  const readerProgress = $('.reader-progress');
  let progressFrame = 0;
  const paintProgress = () => {
    progressFrame = 0;
    if (!readerProgress) return;
    const reading = document.body.classList.contains('is-reading');
    readerProgress.hidden = !reading;
    if (!reading) return;
    const room = document.documentElement.scrollHeight - innerHeight;
    readerProgress.style.transform = 'scaleX(' + (room > 0 ? Math.min(1, Math.max(.004, scrollY / room)) : 0) + ')';
  };
  const queueProgress = () => { if (!progressFrame) progressFrame = requestAnimationFrame(paintProgress); };
  addEventListener('scroll', queueProgress, { passive: true });
  addEventListener('resize', queueProgress);
  new MutationObserver(queueProgress).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new ResizeObserver(queueProgress).observe(document.documentElement);
  readerDirectory.addEventListener('close', () => document.body.classList.remove('directory-open'));
  readerDirectory.addEventListener('click', (event) => {
    if (event.target.closest('a')) { readerDirectory.close(); return; }
    if (event.target !== readerDirectory) return;
    const box = readerDirectory.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) readerDirectory.close();
  });
  $('#subject-nav').innerHTML = Object.entries(categories).map(([id, name]) => '<a class="nav-link subject-nav-link" href="#category/' + id + '" data-category="' + name + '"><span class="subject-dot" aria-hidden="true"></span>' + name + '</a>').join('');
  $('#palette-options').innerHTML = palettes.map((palette) => '<button class="palette-choice" data-palette-choice="' + palette.id + '" aria-pressed="false"><span class="palette-swatch" style="--swatch:' + palette.color + '">' + icon('check') + '</span>' + palette.name + '</button>').join('');
  $('#collapse-sidebar').addEventListener('click', () => setSidebar(false));
  $('#sidebar-toggle').addEventListener('click', () => setSidebar(mobile.matches ? !mobileOpen : collapsed));
  $('#sidebar-backdrop').addEventListener('click', () => setSidebar(false));
  sidebar.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobile.matches && mobileOpen) {
      mobileOpen = false;
      updateSidebar();
      main.focus({ preventScroll: true });
    }
  });
  $('#search-shortcut').addEventListener('click', focusSearch);
  $('#sidebar-rail').addEventListener('click', (event) => {
    if (event.target.closest('[data-rail-expand]')) setSidebar(true);
    else if (event.target.closest('[data-rail-search]')) focusSearch();
    else if (event.target.closest('[data-rail-settings]')) openSettings();
  });
  $('#open-settings').addEventListener('click', openSettings);
  $('#top-settings').addEventListener('click', openSettings);
  $('#close-settings').addEventListener('click', () => dialog.close());
  addEventListener('storage', event => {
    if (event.key === 'ln.recent.v1') {
      const saved = readStored(event.key, []);
      recent = Array.isArray(saved) ? saved.filter(Boolean) : [];
      renderRecent();
    }
    if (event.key === 'ln.favorites') {
      refreshFavorites();
      updateFavoritesCount();
      if (currentView === 'favorites') renderRows();
      $$('[data-favorite]', main).forEach(button => paintFavorite(button, courses.find(course => course.id === button.dataset.favorite)));
    }
  });
  function refreshFavorites() {
    const saved = readStored('ln.favorites', [...favorites]);
    if (!Array.isArray(saved)) return;
    favorites.clear();
    saved.forEach(id => { if (courses.some(course => course.id === id)) favorites.add(id); });
  }
  function paintFavorite(button, course) {
    const saved = favorites.has(course.id);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('aria-label', (saved ? '取消收藏' : '收藏') + course.title);
    if (currentView === 'course') button.innerHTML = icon('star') + (saved ? '已收藏' : '收藏');
  }
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  $('#quick-theme').addEventListener('click', () => {
    preferences.mode = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    withThemeTransition(applyTheme);
    writeStored('ln.preferences', JSON.stringify(preferences));
  });
  $('#mode-options').addEventListener('click', (event) => {
    const button = event.target.closest('[data-mode]');
    if (!button) return;
    preferences.mode = button.dataset.mode;
    withThemeTransition(applyTheme);
    writeStored('ln.preferences', JSON.stringify(preferences));
  });
  $('#palette-options').addEventListener('click', (event) => {
    const button = event.target.closest('[data-palette-choice]');
    if (!button) return;
    preferences.palette = button.dataset.paletteChoice;
    withThemeTransition(applyTheme);
    writeStored('ln.preferences', JSON.stringify(preferences));
  });
  main.addEventListener('click', (event) => {
    const filter = event.target.closest('[data-filter]');
    if (filter) { setLibraryCategory(filter.dataset.filter); knowledgeLimit = knowledgePageSize; renderRows(); }
    const button = event.target.closest('[data-favorite]');
    if (button) {
      const course = courses.find((course) => course.id === button.dataset.favorite);
      refreshFavorites();
      const saved = !favorites.has(course.id);
      saved ? favorites.add(course.id) : favorites.delete(course.id);
      writeStored('ln.favorites', JSON.stringify([...favorites]));
      updateFavoritesCount();
      if (currentView === 'favorites') {
        renderRows();
        ($('[data-favorite]', main) || $('.empty-state a', main) || $('#course-search')).focus();
      } else paintFavorite(button, course);
      notify(saved ? '已收藏' : '已取消收藏');
    }
    if (event.target.closest('[data-clear-search]')) {
      setLibraryCategory('全部');
      query = '';
      knowledgeKind = '';
      knowledgeLimit = knowledgePageSize;
      $('#course-search').value = '';
      $('#knowledge-kind').value = '';
      renderRows();
      $('#course-search').focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest('[data-practice-return]') && history.state?.practiceReadingOrigin === practiceReturn.hash) {
      event.preventDefault();
      history.back();
      return;
    }
    const trigger = event.target.closest('a[data-open-practice]');
    if (!trigger || currentView !== 'course') return;
    event.preventDefault();
    const position = {
      hash: location.hash,
      x: window.scrollX,
      y: window.scrollY,
      offset: trigger.getBoundingClientRect().top,
      directory: readerDirectory.contains(trigger),
      triggerIndex: $$('[data-open-practice]', main).indexOf(trigger)
    };
    history.replaceState({ ...history.state, practiceReadingPosition: position }, '');
    history.pushState({ practiceReadingOrigin: location.hash }, '', trigger.hash);
    navigateRoute();
  });
  document.addEventListener('keydown', (event) => {
    if (globalSearch.open || dialog.open || readerDirectory.open || $('#resource-dialog').open || $('dialog.practice-exam-confirm:modal')) return;
    if (event.key === 'Escape' && mobileOpen) { setSidebar(false); return; }
    const shortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
    if (!shortcut && event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (event.key === '/' || shortcut) {
      event.preventDefault();
      focusSearch();
    }
    if (event.key === 'Tab' && mobileOpen) {
      const targets = $$('a, button, summary', sidebar).filter((element) => element.getClientRects().length);
      const first = targets[0], last = targets[targets.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  addEventListener('hashchange', navigateRoute);
  systemTheme.addEventListener('change', () => { if (preferences.mode === 'system') applyTheme(); });
  mobile.addEventListener('change', () => {
    mobileOpen = false;
    const wasInsideSidebar = sidebar.contains(document.activeElement);
    updateSidebar();
    if (wasInsideSidebar && sidebar.inert) $('#sidebar-toggle').focus();
  });
  updateFavoritesCount();
  applyTheme();
  renderRoute();
  markRail();
})();
