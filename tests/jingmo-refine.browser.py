"""静墨 · 精修：只修六处不足，不换设计。
1 阅读页开头紧凑（正文第一段在首屏靠上）；2 侧栏 240px、可收成 56px 图标栏，顶栏控件去重；
3 暖陶红只表示「你的标记」，重点（框）与固定（暖色脊线）互不相同；4 令牌：字号、圆角、颜色不再散落；
5 动效只用 transform / opacity，统一时长令牌，翻页有轻微进入动画，减少动态效果时关掉全部动画；
6 夜间插图跟随主题、图注不重复、手机顶栏精简、「符号」入口不占一行。"""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:4173/'
LESSON = 'electrical-machines/transformer-sec22'
ROOT = Path(__file__).resolve().parent.parent


def open_page(browser, width, height, motion='reduce', mode='light', sidebar=None):
    context = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion=motion)
    script = "localStorage.setItem('ln.preferences', JSON.stringify({mode:'%s',palette:'ink'}));" % mode
    if sidebar: script += "localStorage.setItem('ln.sidebar','%s');" % sidebar
    context.add_init_script(script)
    page = context.new_page(); page.errors = []
    page.on('pageerror', lambda error: page.errors.append(str(error)))
    return page


def open_lesson(page, key=LESSON):
    page.goto(BASE + '#course/' + key)
    page.locator('#lesson-body[data-lesson-key="%s"][aria-busy="false"]' % key).wait_for()
    page.evaluate('document.fonts.ready'); page.wait_for_timeout(300)


FIRST_P = '''() => { const p = [...document.querySelectorAll('#lesson-body .article-section p')].find(p => p.offsetHeight && !p.closest('details, figure, .margin-note'));
  return p.getBoundingClientRect().top + scrollY; }'''
TOPBAR = '''() => [...document.querySelectorAll('.topbar :is(button, a, summary)')].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
  return r.width && r.height && s.visibility !== 'hidden' && !e.closest('.reader-more > div'); }).length'''

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])

    # ---- 1 + 2: compact opening and a lighter frame (1440) ----
    page = open_page(browser, 1440, 900)
    open_lesson(page)
    assert page.evaluate(FIRST_P) < 330, page.evaluate(FIRST_P)
    header = page.locator('#lesson-body .reader-section-header')
    assert header.bounding_box()['height'] < 170, header.bounding_box()
    meta = header.locator('.reader-meta')
    assert meta.locator('.reader-jump').count() == 1 and not header.locator('.reader-jump[open]').count()
    assert page.locator('.is-reading .reader-outline').evaluate('e => getComputedStyle(e).display') == 'none'
    assert page.locator('#lesson-body .heading-number').first.evaluate('e => getComputedStyle(e).position') == 'static'
    assert round(page.locator('.sidebar').bounding_box()['width']) == 240
    assert page.evaluate(TOPBAR) <= 8, page.evaluate(TOPBAR)
    for hidden in ['#ln-top-search', '#top-settings']:
        assert not page.locator(hidden).is_visible(), hidden
    assert not page.locator('#sidebar-rail').is_visible()
    # Collapse: a 56px icon rail keeps search / navigation / 外观 one click away.
    page.locator('#collapse-sidebar').click(); page.wait_for_timeout(150)
    rail = page.locator('#sidebar-rail')
    assert rail.is_visible() and round(rail.bounding_box()['width']) == 56
    assert round(page.locator('.topbar').bounding_box()['x']) == 56
    for selector in ['[data-rail-expand]', '[data-rail-search]', '[data-rail-settings]', '[data-rail-nav="overview"]']:
        assert rail.locator(selector).is_visible(), selector
    rail.locator('[data-rail-expand]').click(); page.wait_for_timeout(150)
    assert page.evaluate('document.documentElement.dataset.sidebar') == 'expanded' and not rail.is_visible()

    # ---- 3: one meaning for Terracotta; key and pinned differ ----
    css = (ROOT / 'src/styles/styles.css').read_text()
    plain = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    warm_selectors = [sel.strip() for sel, body in re.findall(r'([^{}]+)\{([^{}]*)\}', plain) if 'var(--accent-warm' in body and ':root' not in sel]
    allowed = ('bookmark-button', 'data-favorite', 'is-pinned', 'equation-pin-cue', 'formula-pin', 'formula-strip-label')
    assert warm_selectors and all(any(a in sel for a in allowed) for sel in warm_selectors), [s for s in warm_selectors if not any(a in s for a in allowed)]
    key = page.locator('#lesson-body .paper-equation.is-key').first
    assert page.evaluate("e => getComputedStyle(e, '::after').backgroundColor", key.element_handle()) in ('rgba(0, 0, 0, 0)', 'transparent')

    # ---- 4: tokens ----
    sizes = set(re.findall(r'font(?:-size)?:[^;{}]*?(\d+(?:\.\d+)?)px', re.sub(r'/\*.*?\*/', '', css, flags=re.S)))
    assert len(sizes) <= 14, sorted(sizes, key=float)
    assert css.count('!important') <= 6, css.count('!important')
    for token in ['--fs-base', '--fs-5xl', '--r-sm', '--r-pill', '--t-enter', '--t-reflow', '--state-ok']:
        assert token + ':' in css, token

    # ---- 5: motion ----
    assert 'blur(' not in re.search(r'@keyframes ln-pop-in[^}]*}[^}]*}', css).group(0)
    assert not re.search(r'transition:[^;]*\b(height|width|margin-left|left)\b', re.sub(r'/\*.*?\*/', '', css, flags=re.S))
    assert not re.search(r'transition:[^;]*\d+m?s', css.replace('0s', '')), re.search(r'transition:[^;]*\d+m?s', css.replace('0s', ''))
    thumb = page.locator('.rail-toc-thumb')
    assert thumb.evaluate('e => getComputedStyle(e).height') == '16px' and 'height' not in thumb.evaluate('e => getComputedStyle(e).transitionProperty')
    page.context.close()
    # Reduced motion turns off keyframe animations too, not only transitions.
    page = open_page(browser, 1440, 900)
    open_lesson(page)
    assert page.evaluate("getComputedStyle(document.body).animationName") == 'none'
    page.locator('#quick-theme').click(); page.wait_for_timeout(50)
    assert page.evaluate('document.documentElement.dataset.theme') == 'dark'
    page.context.close()
    # With motion allowed, a lesson enters with a short fade/rise and the theme cross-fades once.
    page = open_page(browser, 1440, 900, motion='no-preference')
    page.add_init_script('''window.__enter = []; const animate = Element.prototype.animate;
      Element.prototype.animate = function (frames, timing) { window.__enter.push([this.id, JSON.stringify(frames)]); return animate.call(this, frames, timing); };''')
    open_lesson(page, 'electrical-machines/transformer-sec21')
    page.evaluate('window.__enter = []')
    page.locator('.reader-dock a[aria-label^="下一节"]').click()
    page.locator('#lesson-body[data-lesson-key="%s"][aria-busy="false"]' % LESSON).wait_for()
    page.wait_for_timeout(500)
    enter = [frames for target, frames in page.evaluate('window.__enter') if target == 'lesson-body']
    assert enter and 'opacity' in enter[0] and not re.search(r'"(height|width|margin|left|top|filter)"', enter[0]), enter
    assert page.evaluate("getComputedStyle(document.getElementById('lesson-body')).opacity") == '1'
    assert not page.errors, page.errors
    page.context.close()

    # ---- 6: figures in the dark, captions, phones ----
    page = open_page(browser, 1440, 900, mode='dark')
    open_lesson(page)
    art = page.locator('#lesson-body svg.is-fixed-art')
    assert art.count() >= 1 and 'invert' in art.first.evaluate('e => getComputedStyle(e).filter')
    for caption in page.locator('#lesson-body figcaption').all():
        text = caption.inner_text()
        assert len(re.findall(r'图\s*\d', text)) <= 1, text
    page.context.close()

    page = open_page(browser, 390, 844)
    open_lesson(page)
    assert page.evaluate(FIRST_P) < 300, page.evaluate(FIRST_P)
    assert page.evaluate(TOPBAR) <= 6, page.evaluate(TOPBAR)
    bar = page.locator('.topbar').bounding_box(); assert abs(bar['height'] - 56) < 1
    for control in page.locator('.topbar :is(button, a, summary):visible').all():
        box = control.bounding_box()
        if box and box['width']: assert box['y'] >= 0 and box['y'] + box['height'] <= 56.5, box
    more = page.locator('.reader-more')
    more.locator('summary').click()
    for label in ['知识图谱', '回到顶部', '全站搜索', '打印与 PDF', '外观']:
        assert more.get_by_text(label, exact=True).is_visible(), label
    page.keyboard.press('Escape'); more.evaluate('e => e.open = false')
    # The 符号 cue costs no row: it sits over the (dotted) equation number, inside the formula's own box.
    eq = page.locator('#lesson-body .paper-equation.is-numbered[data-equation="2.2.1"]')
    eq.scroll_into_view_if_needed()
    cue, box = eq.locator(':scope > .definition-formula-tool'), eq.bounding_box()
    cb = cue.bounding_box()
    assert cb['y'] >= box['y'] - .5 and cb['y'] + cb['height'] <= box['y'] + box['height'] + .5, (cb, box)
    assert 'dotted' in eq.locator('.equation-number').evaluate('e => getComputedStyle(e).textDecorationStyle')
    cue.click(); page.wait_for_function('document.querySelector("#definition-popover").matches(":popover-open")')
    assert not page.errors, page.errors
    page.context.close()
    browser.close()
print('jingmo refine ok')
