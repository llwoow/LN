"""静墨 · 精密仪器：黑体排版、固定公式对照、图谱聚焦、练习操作条与减少动态效果；
普鲁士蓝主点缀 + 暖陶红对比点缀的双色令牌、实感主按钮与对照栏收起到边缘；
公式表面干净（悬停无框、无浮动工具条）；符号弹层保持 c8dc903 原样，只在 × 旁多一个安静的「固定」，
编号与无编号公式都能固定，词条里的 U_1、L_μ、Λ_m 显示为真正的下标，
∮ ∫ Σ 等高符号在正文、对照卡与窄屏中都不被裁切。"""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:4173/'
LESSON = 'electrical-machines/transformer-sec22'
Path('.preview').mkdir(exist_ok=True)


def overlap(a, b):
    return min(a['x'] + a['width'], b['x'] + b['width']) - max(a['x'], b['x']) > .5 and \
        min(a['y'] + a['height'], b['y'] + b['height']) - max(a['y'], b['y']) > .5


def open_page(browser, width, height, motion='reduce', mode='light'):
    context = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion=motion)
    context.add_init_script("localStorage.setItem('ln.preferences', JSON.stringify({mode:'%s',palette:'ink'}))" % mode)
    page = context.new_page(); page.errors = []
    page.on('pageerror', lambda error: page.errors.append(str(error)))
    return page


def open_lesson(page, key=LESSON):
    page.goto(BASE + '#course/' + key)
    page.locator('#lesson-body[data-lesson-key="%s"][aria-busy="false"]' % key).wait_for()
    page.evaluate('document.fonts.ready'); page.wait_for_timeout(300)


def equation(page, number):
    return page.locator('#lesson-body .paper-equation.is-numbered[data-equation="%s"]' % number)


def pins(page):
    return page.evaluate('window.LNFormulaPins.pins()')


def open_symbols(page, eq):
    """Click the formula itself (the clean affordance) and wait for its 符号 popover."""
    eq.scroll_into_view_if_needed()
    eq.locator('.paper-equation-scroll').click(position={'x': 3, 'y': 3})  # the formula, not one of its symbols
    page.wait_for_function('document.querySelector("#definition-popover").matches(":popover-open")')
    return page.locator('#definition-popover')


def pin_from_popover(page, eq):
    """固定 / 已固定 through the quiet toggle beside the popover's ×, exactly as a reader does."""
    popover = open_symbols(page, eq)
    popover.locator('.definition-header .definition-pin').click(); page.wait_for_timeout(200)
    if popover.evaluate('e => e.matches(":popover-open")'):
        page.keyboard.press('Escape')


def assert_clean_popover(page, popover, eq):
    """The c8dc903 popover exactly (header + list, no footer strip, no preview), plus one quiet 固定 right before ×;
    no (undefined); the list opens right next to the formula."""
    text = popover.inner_text()
    assert 'undefined' not in text and 'null' not in text, text
    assert popover.locator('.definition-formula-preview, .formula-clone, .definition-pin-actions, .definition-pin-label, .definition-pin-button, .definition-pin-hint, .has-pin').count() == 0
    assert popover.evaluate('e => [...e.children].map(c => c.className)') == ['definition-header', 'definition-content']
    assert popover.locator('.definition-header').evaluate('h => [...h.children].map(c => c.className.split(" ")[0])') == ['', 'definition-pin', 'definition-close']
    assert_c8_popover(page, popover)
    pop, frame = popover.bounding_box(), eq.locator('.paper-equation-scroll').bounding_box()
    gap = pop['y'] - (frame['y'] + frame['height']) if pop['y'] >= frame['y'] else frame['y'] - (pop['y'] + pop['height'])
    assert 0 <= gap <= 24, (pop, frame)
    ink = eq.locator('.paper-equation-scroll').evaluate("""s => { const k = (s.querySelector('.katex-html') || s.querySelector('mjx-container > svg') || s).getBoundingClientRect();
        return { x: k.x, width: k.width }; }""")
    viewport = page.viewport_size['width']
    centre = min(max(ink['x'] + ink['width'] / 2, 12 + pop['width'] / 2), viewport - 12 - pop['width'] / 2)
    assert abs(pop['x'] + pop['width'] / 2 - centre) < 2, (pop, ink)


C8_LIGHT = {'surface': (255, 255, 255), 'border': (210, 211, 204), 'text': (17, 18, 15), 'muted': (60, 62, 56)}
C8_DARK = {'surface': (37, 37, 37), 'border': (76, 78, 71), 'text': (255, 255, 255), 'muted': (212, 214, 206)}


def assert_c8_popover(page, popover, dark=False):
    """Geometry, type and colours of the pre-静墨 (c8dc903) popover; the 固定 toggle borrows ×'s size and stays quiet."""
    c8 = C8_DARK if dark else C8_LIGHT
    css = popover.evaluate("""e => { const g = (s, p) => getComputedStyle(s ? e.querySelector(s) : e)[p];
        return { radius: g(null, 'borderRadius'), shadow: g(null, 'boxShadow'), border: g(null, 'borderTopWidth') + ' ' + g(null, 'borderTopStyle'),
                 borderColor: g(null, 'borderTopColor'), bg: g(null, 'backgroundColor'), color: g(null, 'color'), font: g(null, 'fontSize') + '/' + g(null, 'lineHeight'),
                 family: g(null, 'fontFamily'), width: e.getBoundingClientRect().width, anim: g(null, 'animationName'),
                 header: g('.definition-header', 'padding'), headerLine: g('.definition-header', 'borderBottomColor'),
                 h2: g('.definition-header h2', 'fontSize') + ' ' + g('.definition-header h2', 'fontWeight'),
                 close: g('.definition-close', 'width') + ' ' + g('.definition-close', 'fontSize'), content: g('.definition-content', 'padding'),
                 pinHeight: g('.definition-pin', 'height'), pinBg: g('.definition-pin', 'backgroundColor'), pinShadow: g('.definition-pin', 'boxShadow'),
                 pinColor: g('.definition-pin', 'color'), pinFont: g('.definition-pin', 'fontSize') }; }""")
    assert css['radius'] == '12px' and css['shadow'] == 'rgba(0, 0, 0, 0.2) 0px 8px 40px 0px' and css['border'] in ('1px solid', '1.5px solid'), css  # var(--line-width) 1.5px; snaps to 1px at 1x
    assert same(css['borderColor'], c8['border']) and same(css['bg'], c8['surface']) and same(css['color'], c8['text']), css
    assert css['font'] == '14px/23.8px' and css['family'].startswith('-apple-system') and css['anim'] == 'none', css
    assert abs(css['width'] - 380) < 1 and css['header'] == '10px 12px 9px 16px' and same(css['headerLine'], c8['border']), css
    assert css['h2'] == '16px 700' and css['close'] == '32px 24px' and css['content'] == '12px 16px', css
    assert css['pinHeight'] == '32px' and rgba(css['pinBg'])[3] == 0 and css['pinShadow'] == 'none' and css['pinFont'] == '13px', css
    pin = popover.locator('.definition-pin')
    if pin.get_attribute('aria-pressed') == 'false': assert same(css['pinColor'], c8['muted']), css
    close, pin_box = popover.locator('.definition-close').bounding_box(), pin.bounding_box()
    assert 0 <= close['x'] - (pin_box['x'] + pin_box['width']) <= 6 and abs(close['y'] - pin_box['y']) < 1, (pin_box, close)


def assert_unclipped(page):
    """Every display formula stays overflow: visible unless it really scrolls; a scroller still contains its tallest glyphs."""
    report = page.evaluate("""() => [...document.querySelectorAll('#lesson-body .paper-equation-scroll')].map(s => {
        const cs = getComputedStyle(s), r = s.getBoundingClientRect();
        const glyphs = [...s.querySelectorAll('.katex-html .op-symbol, .katex-html .mfrac, mjx-container > svg')].map(g => g.getBoundingClientRect());
        const top = r.top + s.clientTop, bottom = top + s.clientHeight;
        return { id: s.parentElement.id, scrollable: s.classList.contains('is-scrollable'), overflowY: cs.overflowY, contain: cs.contain,
                 inside: glyphs.every(g => g.top >= top - .5 && g.bottom <= bottom + .5), wide: s.scrollWidth > s.clientWidth + 1 };
    })""")
    assert report
    for item in report:
        assert item['contain'] in ('none', ''), item
        if item['scrollable']: assert item['inside'], item
        else: assert item['overflowY'] == 'visible' and not item['wide'], item
    return report


PRUSSIAN, PRUSSIAN_DARK = (30, 77, 123), (106, 163, 220)
TERRACOTTA, TERRACOTTA_DARK = (181, 73, 55), (224, 122, 104)


def rgba(value):
    """Parse a computed CSS colour (rgb()/rgba() or color(srgb …) from color-mix) into 0–255 floats + alpha."""
    srgb = re.search(r'color\(srgb ([^)]*)\)', value)
    if srgb:
        parts = [float(x) for x in re.split(r'[ /]+', srgb.group(1).strip()) if x]
        return tuple(x * 255 for x in parts[:3]) + ((parts[3],) if len(parts) > 3 else (1.0,))
    match = re.search(r'rgba?\(([^)]*)\)', value)
    assert match, value
    parts = [float(x) for x in re.split(r'[ ,/]+', match.group(1).strip()) if x]
    return tuple(parts[:3]) + ((parts[3],) if len(parts) > 3 else (1.0,))


def same(value, rgb, alpha=None):
    color = rgba(value)
    return all(abs(a - b) <= 1 for a, b in zip(color[:3], rgb)) and (alpha is None or abs(color[3] - alpha) < .01)


def contrast(a, b):
    def lum(c):
        c = [x / 255 for x in c[:3]]
        c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
        return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
    la, lb = lum(rgba(a) if isinstance(a, str) else a), lum(rgba(b) if isinstance(b, str) else b)
    return (max(la, lb) + .05) / (min(la, lb) + .05)


def token(page, name, prop='color'):
    """Resolve a colour token by painting it on a probe element (custom properties are not resolved by getPropertyValue)."""
    return page.evaluate("""([name, prop]) => { const e = document.createElement('i'); e.style[prop] = 'var(' + name + ')';
        document.body.append(e); const v = getComputedStyle(e)[prop]; e.remove(); return v; }""", [name, prop])


def style(locator, prop, pseudo=None):
    return locator.evaluate('(e, [p, s]) => getComputedStyle(e, s)[p]', [prop, pseudo])


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])

    # ---- 1440: typography, editorial header, rail, popover pin, FIFO, jump back, unpin ----
    page = open_page(browser, 1440, 900)
    open_lesson(page)
    body = page.locator('#lesson-body > .article-section')
    width = body.evaluate('e => e.getBoundingClientRect().width')
    assert 670 <= width <= 694, width  # 38em at 18px ≈ 684px
    for selector in ['#lesson-body .article-section p', '#lesson-body h1', '#lesson-body .article-section :is(h2,h3):not(.is-duplicate-title)']:
        family = page.locator(selector).first.evaluate('e => getComputedStyle(e).fontFamily')
        assert 'Song' not in family and 'Serif' not in family and 'serif' not in family.replace('sans-serif', ''), (selector, family)
    assert page.locator('#lesson-body .article-section p').first.evaluate('e => getComputedStyle(e).fontWeight') == '400'
    header = page.locator('#lesson-body .reader-section-header')
    assert header.locator('h1').inner_text().replace('\u200b', '').strip().startswith('2.2')
    assert header.locator('.reader-eyebrow').inner_text().startswith('第')
    assert page.locator('.topbar').bounding_box()['height'] == 60
    assert page.evaluate('window.LNFormulaPins.mode()') == 'rail'
    rail = page.locator('.reader-rail')
    assert rail.is_visible() and rail.locator('.reader-rail-toc a').count() >= 3
    assert not overlap(rail.bounding_box(), body.bounding_box())

    # Dual-accent tokens (ink, light): Prussian Blue primary, Warm Terracotta contrast.
    assert same(token(page, '--accent'), PRUSSIAN) and same(token(page, '--accent-fill', 'backgroundColor'), PRUSSIAN)
    assert same(token(page, '--accent-ink'), (22, 59, 95)) and same(token(page, '--accent-fill-hover', 'backgroundColor'), (22, 59, 95))
    assert same(token(page, '--accent-soft', 'backgroundColor'), PRUSSIAN, .08)
    assert same(token(page, '--accent-border', 'backgroundColor'), PRUSSIAN, .24)
    assert same(token(page, '--accent-warm'), TERRACOTTA)
    assert same(token(page, '--accent-warm-soft', 'backgroundColor'), TERRACOTTA, .09)
    assert same(token(page, '--accent-warm-border', 'backgroundColor'), TERRACOTTA, .28)
    assert same(token(page, '--on-accent'), (255, 255, 255))
    # Reading surface micro-anchors: eyebrow rule, sidebar indicator, TOC thumb, progress, glossary underline, equation numbers.
    assert same(style(header.locator('.reader-eyebrow i'), 'backgroundColor'), PRUSSIAN)
    current = page.locator('.sidebar a[aria-current="page"]').first
    assert current.is_visible() and same(style(current, 'color'), PRUSSIAN)
    assert '2.5px 0px 0px 0px inset' in style(current, 'boxShadow') and same(style(current, 'boxShadow'), PRUSSIAN)
    assert same(style(rail.locator('.rail-toc-thumb'), 'backgroundColor'), PRUSSIAN)
    assert 'rgb(30, 77, 123)' in style(page.locator('.reader-progress'), 'backgroundImage')
    term = page.locator('#lesson-body .definition-term').first
    assert style(term, 'textDecorationStyle') == 'dotted' and same(style(term, 'textDecorationColor'), PRUSSIAN, .38)
    number = equation(page, '2.2.1').locator('.equation-number')
    assert 'mono' in style(number, 'fontFamily').lower()
    r, g, b, _ = rgba(style(number, 'color')); assert b > r + 25, (r, g, b)  # Prussian-tinted, not grey
    key = page.locator('#lesson-body .paper-equation.is-key[data-equation="2.2.4"]')
    # Key = its hairline Prussian box only (no margin spine), so it can never be confused with a pinned formula.
    assert key.count() == 1 and rgba(style(key, 'backgroundColor', '::after'))[3] == 0
    frame_rect = key.locator('[data-mml-node="menclose"] > rect, .katex .boxed').first
    assert frame_rect.count() == 1
    frame_color = style(frame_rect, 'stroke' if frame_rect.evaluate('e => e.tagName.toLowerCase()') == 'rect' else 'borderTopColor')
    assert same(frame_color, PRUSSIAN), frame_color
    assert_unclipped(page)

    # Hover is clean: no box and no tool bar over the formula; the number turns Prussian and the quiet 符号 cue fades in below.
    eq2 = equation(page, '2.2.2'); eq2.scroll_into_view_if_needed(); eq2.locator('.paper-equation-scroll').hover(); page.wait_for_timeout(250)
    assert page.locator('#lesson-body .equation-tools, #lesson-body .equation-pin-toggle').count() == 0
    assert rgba(style(eq2.locator('.paper-equation-scroll'), 'backgroundColor'))[3] == 0
    assert rgba(style(eq2, 'backgroundColor', '::after'))[3] == 0 and style(eq2, 'boxShadow', '::after') == 'none'
    assert same(style(eq2.locator('.equation-number'), 'color'), PRUSSIAN)
    cue = eq2.locator(':scope > .definition-formula-tool')
    assert float(cue.evaluate('e => getComputedStyle(e).opacity')) > .9 and style(cue, 'boxShadow') == 'none'
    frame = eq2.locator('.paper-equation-scroll').bounding_box()
    assert cue.bounding_box()['y'] >= frame['y'] + frame['height'] - 10  # below the glyphs, never over them
    number_box, eq_box = eq2.locator('.equation-number').bounding_box(), eq2.bounding_box()
    assert abs(number_box['x'] + number_box['width'] - (eq_box['x'] + eq_box['width'])) < 1.5
    popover = open_symbols(page, eq2)
    assert_clean_popover(page, popover, eq2)
    pin_button = popover.locator('.definition-pin')
    assert pin_button.inner_text().strip() == '固定' and pin_button.get_attribute('aria-pressed') == 'false'
    assert '(2.2.2)' in pin_button.get_attribute('aria-label')
    # Glossary prose shows real subscripts: U_1 → U<sub>1</sub>, L_μ → L<sub>μ</sub>, Λ_m → Λ<sub>m</sub>; units stay literal.
    units = popover.locator('.definition-choice', has_text='本页其他符号与量纲').first
    copy = units.locator('span'); html = copy.inner_html(); plain = copy.inner_text()
    for sub in ['U<sub>1</sub>', 'E<sub>1</sub>', 'I<sub>2</sub>', 'N<sub>1</sub>', 'L<sub>μ</sub>', 'Λ<sub>m</sub>', 'R<sub>2</sub>']:
        assert sub in html, (sub, html)
    assert '_' not in plain and 'A/m' in plain and 'Wb·匝' in plain and 'm²' in plain, plain
    sub = copy.locator('sub').first
    assert float(style(sub, 'fontSize')[:-2]) < float(style(copy, 'fontSize')[:-2])
    page.screenshot(path='.preview/jingmo-pin-popover-1440.png')
    pin_button.click(); page.wait_for_timeout(200)
    assert pins(page) == ['2.2.2'] and page.evaluate('window.LNFormulaPins.keys()') == ['equation-2-2-2']
    assert not popover.evaluate('e => e.matches(":popover-open")')  # pinning closes the list
    card = rail.locator('.formula-pin[data-equation="2.2.2"]')
    assert card.is_visible() and card.locator('.formula-clone').count() == 1
    assert not card.locator('[id], [data-definition-list]').count()
    assert eq2.evaluate('e => e.classList.contains("is-pinned")')
    assert card.locator('.formula-pin-number').inner_text().strip() == '(2.2.2)' and 'undefined' not in card.inner_text()
    assert '已固定' in page.locator('#formula-pin-status').inner_text()
    # Pinned = Terracotta (the one meaning of Terracotta: your marks): margin spine + number, and the card spine.
    # Everything else in the rail is neutral; no dots, no dual micro-bar.
    assert same(style(eq2, 'backgroundColor', '::after'), TERRACOTTA) and same(style(eq2.locator('.equation-number'), 'color'), TERRACOTTA)
    assert style(eq2.locator('.equation-number'), 'content', '::before') in ('none', 'normal')
    # The spine lives in the margin, left of the formula: it never overlaps a glyph.
    spine_right = eq2.evaluate("e => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e, '::after').left) + 2.5")
    assert spine_right < eq2.locator('.paper-equation-scroll').bounding_box()['x'], spine_right
    assert same(style(card, 'backgroundColor', '::before'), TERRACOTTA)
    assert same(style(card.locator('.formula-pin-number'), 'color'), (41, 41, 41)) or same(style(card.locator('.formula-pin-number'), 'color'), rgba(token(page, '--text')))
    assert style(card.locator('.formula-pin-number'), 'content', '::before') in ('none', 'normal')
    count_bg = rgba(style(rail.locator('.formula-pin-count'), 'backgroundColor')); assert not same(style(rail.locator('.formula-pin-count'), 'backgroundColor'), TERRACOTTA), count_bg
    assert style(rail.locator('.formula-pins-heading'), 'content', '::before') in ('none', 'normal')
    # Reopening the list shows the marked state: 已固定 in the popover's own (c8dc903) accent.
    popover = open_symbols(page, eq2); pin_button = popover.locator('.definition-pin')
    assert pin_button.inner_text().strip() == '已固定' and pin_button.get_attribute('aria-pressed') == 'true'
    assert same(style(pin_button, 'color'), (41, 41, 41)) and rgba(style(pin_button, 'backgroundColor'))[3] == 0
    page.keyboard.press('Escape')

    # A second and third pin: at most two, first in first out.
    for number in ['2.2.1', '2.2.3']:
        pin_from_popover(page, equation(page, number))
    assert pins(page) == ['2.2.1', '2.2.3'], pins(page)
    assert rail.locator('.formula-pin').count() == 2
    assert not eq2.evaluate('e => e.classList.contains("is-pinned")')
    for item in rail.locator('.formula-pin').all():
        assert not overlap(item.bounding_box(), body.bounding_box())
        assert item.bounding_box()['y'] >= 60
    page.screenshot(path='.preview/jingmo-pin-docked-1440.png')

    # Collapse the docked cards into a slim right-edge tab without unpinning; one click brings them back.
    fold = rail.locator('.formula-pins-collapse')
    assert fold.get_attribute('aria-expanded') == 'true'
    fold.click(); page.wait_for_timeout(200)
    tab = page.locator('.formula-pin-tab')
    assert page.evaluate('window.LNFormulaPins.collapsed()') is True
    assert pins(page) == ['2.2.1', '2.2.3'] and not rail.locator('.formula-pins').is_visible()
    assert rail.locator('.reader-rail-toc').is_visible()  # 本节速跳 stays
    assert tab.is_visible() and tab.get_attribute('aria-expanded') == 'false'
    tab_box = tab.bounding_box()
    assert abs(tab_box['x'] + tab_box['width'] - 1440) < 1 and tab_box['width'] <= 44 and tab_box['y'] >= 60, tab_box
    assert not overlap(tab_box, body.bounding_box())
    assert tab.locator('.formula-pin-tab-count').inner_text().strip() == '2'
    assert [t.inner_text().strip() for t in tab.locator('.formula-pin-tab-tag').all()] == ['(2.2.1)', '(2.2.3)']
    assert '2 条' in tab.get_attribute('aria-label')
    # The edge tab keeps one Terracotta edge (your marks); its count is neutral, not a second warm badge.
    assert 'inset' in style(tab, 'boxShadow') and not same(style(tab.locator('.formula-pin-tab-count'), 'backgroundColor'), TERRACOTTA)
    assert page.evaluate('document.activeElement === document.querySelector(".formula-pin-tab")')
    assert equation(page, '2.2.1').evaluate('e => e.classList.contains("is-pinned")')
    page.screenshot(path='.preview/jingmo-pin-collapsed-1440.png')
    tab.click(); page.wait_for_timeout(200)
    assert page.evaluate('window.LNFormulaPins.collapsed()') is False
    assert not tab.is_visible() and rail.locator('.formula-pin').count() == 2 and pins(page) == ['2.2.1', '2.2.3']
    assert rail.locator('.formula-pins-collapse').get_attribute('aria-expanded') == 'true'
    for item in rail.locator('.formula-pin').all():
        assert item.is_visible() and not overlap(item.bounding_box(), body.bounding_box())
    # A new pin while collapsed reopens the cards so the new formula is visible at once.
    fold.click(); page.wait_for_timeout(150)
    page.evaluate("window.LNFormulaPins.toggle('2.2.2')"); page.wait_for_timeout(200)
    assert page.evaluate('window.LNFormulaPins.collapsed()') is False and not tab.is_visible()
    assert pins(page) == ['2.2.3', '2.2.2']
    page.evaluate("window.LNFormulaPins.toggle('2.2.2')"); page.evaluate("window.LNFormulaPins.toggle('2.2.1')"); page.wait_for_timeout(200)
    assert pins(page) == ['2.2.3', '2.2.1']

    # Jump back from the pinned card: original formula is centered and spotlit.
    page.evaluate('scrollTo(0, document.body.scrollHeight)'); page.wait_for_timeout(200)
    rail.locator('.formula-pin[data-equation="2.2.1"] .formula-pin-number').click(); page.wait_for_timeout(400)
    eq1 = equation(page, '2.2.1')
    assert eq1.evaluate('e => e.classList.contains("reference-target")')
    box = eq1.bounding_box(); assert 60 <= box['y'] and box['y'] + box['height'] <= 900
    # Collapse and unpin.
    first = rail.locator('.formula-pin[data-equation="2.2.1"]')
    first.locator('[data-pin-action="collapse"]').click()
    assert first.evaluate('e => e.classList.contains("is-collapsed")')
    assert first.locator('[data-pin-action="collapse"]').get_attribute('aria-expanded') == 'false'
    first.locator('[data-pin-action="unpin"]').click(); page.wait_for_timeout(150)
    assert pins(page) == ['2.2.3']
    assert not eq1.evaluate('e => e.classList.contains("is-pinned")')
    assert not page.errors, page.errors
    page.context.close()

    # ---- 1280: the column yields left and a 248px card floats on the right without covering text ----
    page = open_page(browser, 1280, 800)
    open_lesson(page)
    page.evaluate("window.LNFormulaPins.toggle('2.2.2')"); page.wait_for_timeout(200)
    assert page.evaluate('window.LNFormulaPins.mode()') == 'side'
    card = page.locator('.reader-rail .formula-pin[data-equation="2.2.2"]')
    card_box, body_box = card.bounding_box(), page.locator('#lesson-body > .article-section').bounding_box()
    rail_box = page.locator('.reader-rail').bounding_box()
    assert abs(rail_box['width'] - 248) < 2 and card_box['x'] + card_box['width'] <= 1280, (rail_box, card_box)
    assert not overlap(card_box, body_box), (card_box, body_box)
    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
    # Collapsing the floating card hands the space back: the column re-centres and only the edge tab remains.
    column = page.locator('.lesson-column')
    shifted = column.evaluate('e => e.style.marginLeft')
    page.locator('.reader-rail .formula-pins-collapse').click(); page.wait_for_timeout(200)
    assert page.locator('.reader-rail').is_hidden() and page.locator('.formula-pin-tab').is_visible()
    assert column.evaluate('e => e.style.marginLeft') == '' and shifted != ''
    tab_box = page.locator('.formula-pin-tab').bounding_box()
    assert abs(tab_box['x'] + tab_box['width'] - 1280) < 1 and not overlap(tab_box, page.locator('#lesson-body > .article-section').bounding_box())
    page.locator('.formula-pin-tab').click(); page.wait_for_timeout(200)
    assert card.is_visible() and not overlap(card.bounding_box(), page.locator('#lesson-body > .article-section').bounding_box())
    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
    assert not page.errors, page.errors
    page.context.close()

    # ---- 390: frosted strip, wide equations unclipped, quick theme visible, PDF/map in directory ----
    page = open_page(browser, 390, 844)
    open_lesson(page)
    assert page.locator('#quick-theme').is_visible()
    assert not page.locator('#ln-print-open').is_visible()
    assert page.locator('.topbar').bounding_box()['height'] == 56
    assert page.locator('.crumb-section').inner_text().replace('\n', ' ').strip().startswith('2.2')
    eq4 = equation(page, '2.2.4'); eq4.scroll_into_view_if_needed()
    scroll = eq4.locator('.paper-equation-scroll')
    assert scroll.evaluate('e => e.scrollWidth <= e.clientWidth + 1'), scroll.evaluate('e => [e.scrollWidth, e.clientWidth]')
    number_box = eq4.locator('.equation-number').bounding_box()
    assert number_box['x'] + number_box['width'] <= 390
    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
    assert_unclipped(page)
    popover = open_symbols(page, eq4)
    text = popover.inner_text(); assert 'undefined' not in text and popover.locator('.formula-clone').count() == 0, text
    pop = popover.bounding_box(); assert pop['x'] >= 0 and pop['x'] + pop['width'] <= 390.5, pop
    popover.locator('.definition-pin').click(); page.wait_for_timeout(200)
    assert page.evaluate('window.LNFormulaPins.mode()') == 'strip'
    strip = page.locator('.formula-strip'); strip_box = strip.bounding_box()
    assert strip.is_visible() and strip_box['y'] >= 55 and strip_box['x'] >= 0 and strip_box['x'] + strip_box['width'] <= 390.5
    page.screenshot(path='.preview/jingmo-pin-390.png')
    # The edge tab is a desktop affordance only: collapsing never hides or replaces the narrow strip.
    page.evaluate('window.LNFormulaPins.setCollapsed(true)'); page.wait_for_timeout(150)
    assert strip.is_visible() and page.locator('.formula-pin-tab').count() == 0
    assert same(style(strip.locator('.formula-strip-chip.is-on'), 'backgroundColor'), PRUSSIAN)
    page.evaluate('window.LNFormulaPins.setCollapsed(false)')
    page.locator('#reader-dock [data-reader-directory]').click()
    directory = page.locator('#reader-directory')
    assert directory.locator('[data-print-open]').is_visible()
    assert directory.locator('a[href$="/map"]').first.is_visible()
    assert not page.errors, page.errors
    page.context.close()

    # ---- Chapter 1 (1.2 磁通连续来自哪里): numbered without data-equation, and truly unnumbered formulas ----
    page = open_page(browser, 1440, 900)
    open_lesson(page, 'electrical-machines/magnetic-sec11')
    eq13 = page.locator('#lesson-body #equation-1-3')
    assert eq13.get_attribute('data-equation') is None  # the printed number comes only from the reference index
    eq13.scroll_into_view_if_needed(); eq13.locator('.paper-equation-scroll').hover(); page.wait_for_timeout(250)
    assert_unclipped(page)
    scroll = eq13.locator('.paper-equation-scroll')
    assert scroll.evaluate('e => !e.classList.contains("is-scrollable") && getComputedStyle(e).overflowY === "visible" && !e.querySelector(".katex-display").style.zoom')
    assert rgba(style(scroll, 'backgroundColor'))[3] == 0 and rgba(style(eq13, 'backgroundColor', '::after'))[3] == 0
    integral = eq13.locator('.op-symbol').first.bounding_box(); cue = eq13.locator(':scope > .definition-formula-tool').bounding_box()
    assert not overlap(integral, cue), (integral, cue)
    popover = open_symbols(page, eq13)
    assert_clean_popover(page, popover, eq13)
    assert '(1.3)' in popover.locator('.definition-pin').get_attribute('aria-label')
    assert popover.locator('.definition-choice').count() >= 1
    popover.locator('.definition-pin').click(); page.wait_for_timeout(250)
    assert pins(page) == ['1.3'] and page.evaluate('window.LNFormulaPins.keys()') == ['equation-1-3'], pins(page)
    assert eq13.evaluate('e => e.classList.contains("is-pinned")')
    card = page.locator('.reader-rail .formula-pin[data-pin="equation-1-3"]')
    assert card.is_visible() and card.locator('.formula-pin-number').inner_text().strip() == '(1.3)'
    assert 'undefined' not in card.inner_text() and card.locator('.formula-pin-source').inner_text().strip() == '磁通连续来自哪里'
    glyph, frame = card.locator('.formula-clone .op-symbol').first.bounding_box(), card.locator('.formula-pin-math').bounding_box()
    assert frame['y'] <= glyph['y'] and glyph['y'] + glyph['height'] <= frame['y'] + frame['height'], (glyph, frame)
    assert not card.locator('.definition-symbol, [data-definition], [id]').count()
    # A truly unnumbered formula with symbols: named 「式 2」 (second unnumbered display formula of the lesson).
    plain = page.locator('#lesson-body #equation-unnumbered-5')
    assert not plain.evaluate('e => e.classList.contains("is-numbered")')
    popover = open_symbols(page, plain)
    assert_clean_popover(page, popover, plain)
    assert '式 2' in popover.locator('.definition-pin').get_attribute('aria-label')
    popover.locator('.definition-pin').click(); page.wait_for_timeout(250)
    assert pins(page) == ['1.3', '式 2'], pins(page)
    card = page.locator('.reader-rail .formula-pin[data-pin="equation-unnumbered-5"]')
    assert card.locator('.formula-pin-number').inner_text().strip() == '式 2' and 'undefined' not in card.inner_text()
    assert card.get_attribute('data-equation') is None and card.locator('.formula-pin-source').inner_text().strip()
    # An unnumbered formula without glossary symbols has no popover; its quiet corner cue 「固定」 pins it (FIFO evicts (1.3)).
    bare = page.locator('#lesson-body #equation-unnumbered-3')
    assert bare.locator('.definition-formula-tool, [data-definition-list]').count() == 0
    bare.scroll_into_view_if_needed(); bare.hover(); page.wait_for_timeout(250)
    bare_cue = bare.locator(':scope > .equation-pin-cue')
    assert float(bare_cue.evaluate('e => getComputedStyle(e).opacity')) > .9 and bare_cue.inner_text().strip() == '固定'
    bare_cue.click(); page.wait_for_timeout(250)
    assert pins(page) == ['式 2', '式 1'], pins(page)
    assert bare_cue.get_attribute('aria-pressed') == 'true' and bare_cue.inner_text().strip() == '已固定'
    assert not eq13.evaluate('e => e.classList.contains("is-pinned")')
    assert [t.inner_text().strip() for t in page.locator('.reader-rail .formula-pin-number').all()] == ['式 2', '式 1']
    page.evaluate('scrollTo(0, 0)'); page.wait_for_timeout(200)
    page.locator('.reader-rail .formula-pin[data-pin="equation-unnumbered-3"] .formula-pin-number').click(); page.wait_for_timeout(400)
    assert bare.evaluate('e => e.classList.contains("reference-target")')
    box = bare.bounding_box(); assert 60 <= box['y'] and box['y'] + box['height'] <= 900
    # The public API accepts the printed number, the visible name or the anchor id.
    assert page.evaluate("window.LNFormulaPins.toggle('1.3')") is True and pins(page) == ['式 1', '1.3']
    assert page.evaluate("window.LNFormulaPins.toggle('equation-1-3')") is False and pins(page) == ['式 1']
    assert page.evaluate("window.LNFormulaPins.toggle('undefined')") is False
    # Clicking one symbol inside a formula: the c8dc903 definition card (footer = 查看原定义 only) with the same 固定 beside ×.
    eq11 = page.locator('#lesson-body #equation-1-1'); eq11.scroll_into_view_if_needed()
    eq11.locator('[data-definition]').first.click()
    page.wait_for_function('document.querySelector("#definition-popover").matches(":popover-open")')
    popover = page.locator('#definition-popover')
    assert popover.locator('.definition-source-link').is_visible()
    assert popover.evaluate('e => [...e.children].map(c => c.className)') == ['definition-header', 'definition-content', 'definition-footer']
    assert popover.locator('.definition-footer').evaluate('f => [...f.children].map(c => c.className)') == ['definition-source-link']
    assert popover.locator('.definition-header h2').inner_text().strip() == '符号定义'
    compact = popover.locator('.definition-header .definition-pin')
    assert compact.count() == 1 and compact.inner_text().strip() == '固定' and 'undefined' not in popover.inner_text()
    assert_c8_popover(page, popover)
    compact.click(); page.wait_for_timeout(250)
    assert pins(page) == ['式 1', '1.1'], pins(page)
    assert not page.errors, page.errors
    page.context.close()

    # ---- The magnetic-circuit equation (1.4) stays readable from first to last term in every pin layout. ----
    for width, mode in [(1440, 'rail'), (1280, 'side'), (390, 'strip'), (320, 'strip')]:
        page = open_page(browser, width, 900 if width >= 720 else 844, mode='dark')
        open_lesson(page, 'electrical-machines/magnetic-sec11')
        pin_from_popover(page, page.locator('#lesson-body #equation-1-4'))
        assert page.evaluate('window.LNFormulaPins.mode()') == mode
        if mode == 'strip': page.get_by_role('button', name='展开对照', exact=True).click()
        selector = '.formula-strip-math' if mode == 'strip' else '[data-pin="equation-1-4"] .formula-pin-math'
        formula = page.locator(selector)
        start, end = formula.evaluate('e => [e.scrollLeft, e.scrollWidth - e.clientWidth]')
        assert start == 0 and end > 0, (width, start, end)
        assert formula.evaluate('e => e.firstElementChild.getBoundingClientRect().left >= e.getBoundingClientRect().left')
        formula.press('ArrowRight')
        page.wait_for_function('(selector) => document.querySelector(selector).scrollLeft > 0', arg=selector)
        formula.evaluate('e => e.scrollLeft = e.scrollWidth')
        assert formula.evaluate('e => e.firstElementChild.getBoundingClientRect().right <= e.getBoundingClientRect().right + 1')
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
        if mode == 'rail':
            rail = page.locator('.reader-rail').bounding_box()
            body = page.locator('#lesson-body').bounding_box()
            assert rail['width'] > 300 and body['x'] + body['width'] <= rail['x']
        assert not page.errors, page.errors
        page.context.close()

    # ---- Reduced motion: no flying ghost, map camera moves at once. Normal motion animates. ----
    for motion in ['reduce', 'no-preference']:
        page = open_page(browser, 1440, 900, motion)
        open_lesson(page)
        target = equation(page, '2.2.2'); popover = open_symbols(page, target)
        page.evaluate('document.getAnimations().forEach(a => a.finish())')
        popover.locator('.definition-pin').click()
        ghosts = page.evaluate('document.querySelectorAll(".formula-pin-ghost").length')
        running = page.evaluate('document.getAnimations().filter(a => a.playState === "running").length')
        if motion == 'reduce': assert ghosts == 0 and running == 0, (ghosts, running)
        else: assert ghosts + running > 0
        page.goto(BASE + '#course/electrical-machines/map')
        page.locator('ln-knowledge-map .map-node >> visible=true').first.wait_for(); page.wait_for_timeout(400)
        before = page.evaluate('document.querySelector("ln-knowledge-map").layer.getAttribute("transform")')
        after = page.evaluate('''() => { const map = document.querySelector("ln-knowledge-map");
            map.querySelector('[data-map-action="in"]').click(); return map.layer.getAttribute("transform"); }''')
        if motion == 'reduce': assert after != before
        else: assert after == before
        page.wait_for_timeout(700)
        assert page.evaluate('document.querySelector("ln-knowledge-map").layer.getAttribute("transform")') != before
        assert not page.errors, page.errors
        page.context.close()

    # ---- Knowledge map: glass toolbar inside the canvas, focus dimming to 34%, inspector ----
    page = open_page(browser, 1440, 900)
    page.goto(BASE + '#course/electrical-machines/map')
    page.locator('ln-knowledge-map .map-node >> visible=true').first.wait_for(); page.wait_for_timeout(400)
    wrap = page.locator('ln-knowledge-map .map-canvas-wrap')
    assert wrap.locator('.map-toolbar .map-groups.map-glass').count() == 1
    page.locator('[data-map-group="2"]').click(); page.wait_for_timeout(300)
    badges = page.evaluate("[...document.querySelectorAll('ln-knowledge-map .map-group-number')].filter(e => e.getBoundingClientRect().width).map(e => e.textContent)")
    assert 'CH 02' in badges, badges
    node = page.locator('.map-node[href$="/transformer-sec22"]'); node.focus(); page.wait_for_timeout(400)
    opacities = page.evaluate('''() => [...document.querySelectorAll('ln-knowledge-map .map-node')]
        .filter(n => !n.classList.contains('is-selected') && !n.classList.contains('is-neighbor'))
        .map(n => +getComputedStyle(n).opacity)''')
    assert opacities and all(abs(value - .34) < .02 for value in opacities), opacities[:5]
    context = page.locator('ln-knowledge-map .map-node-context')
    assert context.locator('strong').count() == 1 and context.is_visible()
    status, zoom = page.locator('ln-knowledge-map .map-status').bounding_box(), page.locator('ln-knowledge-map .map-zoom').bounding_box()
    assert not overlap(status, zoom) and not overlap(context.bounding_box(), zoom)
    # Three layers: structure in quiet grey, focus in Prussian Blue, cross-chapter links in slate
    # (Terracotta is reserved for the reader's own marks, so the map never uses it).
    SLATE = (91, 107, 122)
    assert same(style(page.locator('[data-map-group="2"]'), 'backgroundColor'), PRUSSIAN)
    assert same(style(node.locator('rect').first, 'stroke'), PRUSSIAN)
    assert same(style(context, 'backgroundColor', '::before'), PRUSSIAN)
    assert context.locator('li').count() >= 1 and same(style(context.locator('li').first, 'backgroundColor', '::before'), SLATE)
    related = page.locator('ln-knowledge-map .map-edge-relation.is-related path')
    assert related.count() >= 1 and same(style(related.first, 'stroke'), SLATE)
    order = page.locator('ln-knowledge-map .map-hierarchy-edge').first
    r, g, b, _ = rgba(style(order, 'stroke')); assert max(r, g, b) - min(r, g, b) < 24, (r, g, b)  # neutral grey
    assert same(style(page.locator('ln-knowledge-map .map-legend .map-relation-key'), 'borderTopColor', '::before'), SLATE)
    toggle = page.locator('ln-knowledge-map .map-relation-toggle')
    toggle.locator('input').check(); page.wait_for_timeout(150)
    assert same(style(toggle, 'color'), rgba(token(page, '--text'))[:3])
    dots = [style(page.locator('[data-map-group="%d"]' % i), 'backgroundColor', '::before') for i in (0, 1, 5)]
    assert same(dots[0], PRUSSIAN) and same(dots[1], SLATE) and same(dots[2], rgba(token(page, '--faint'))[:3]), dots  # Prussian / slate / grey
    assert not any(same(d, TERRACOTTA) for d in dots)
    assert page.locator('ln-knowledge-map .map-group-heading[data-hue] .map-group-hue').count() >= 3
    assert not page.errors, page.errors
    page.context.close()

    # Map chrome (legend, status, zoom, toolbar) never collides, whatever width the sidebar leaves the canvas.
    for width in [1280, 1100, 960, 721]:
        page = open_page(browser, width, 800)
        page.goto(BASE + '#course/electrical-machines/map')
        page.locator('ln-knowledge-map .map-node >> visible=true').first.wait_for(); page.wait_for_timeout(300)
        boxes = [page.locator('ln-knowledge-map ' + selector).bounding_box() for selector in ['.map-footer', '.map-status', '.map-zoom', '.map-groups', '.map-toolbar-end']]
        assert not any(overlap(a, b) for i, a in enumerate(boxes) for b in boxes[i + 1:]), (width, boxes)
        assert page.locator('ln-knowledge-map .map-search input').bounding_box()['width'] >= 120
        page.context.close()

    # ---- Practice: options never sit under the action bar; A/B/C above the fold on desktop ----
    for width, height in [(1440, 900), (1280, 800), (390, 844), (320, 640)]:
        page = open_page(browser, width, height)
        page.goto(BASE + '#practice/electrical-machines')
        page.locator('.practice-question .practice-choice').first.wait_for(); page.evaluate('document.fonts.ready'); page.wait_for_timeout(300)
        bar = page.locator('.practice-question .practice-actionbar').bounding_box()
        choices = page.locator('.practice-question .practice-choice').all()
        assert len(choices) >= 3
        for choice in choices:
            box = choice.bounding_box()
            assert not overlap(box, bar), (width, box, bar)
            if width >= 1280: assert box['y'] + box['height'] <= bar['y']
        if width >= 1280:
            assert abs(bar['x'] + bar['width'] / 2 - page.locator('.practice-question').evaluate('e => { const r = e.getBoundingClientRect(); return r.x + r.width / 2 }')) < 40
        radios = page.locator('input[type="radio"][name="p-confidence"]')
        assert radios.count() == 2
        radios.nth(1).check(force=True)
        assert radios.nth(1).is_checked()
        # Selected option: Prussian ring and filled A/B/C badge; submit is the tactile Prussian primary.
        choice = page.locator('.practice-question .practice-choice').nth(1)
        choice.click(); page.wait_for_timeout(150)
        assert choice.locator('input').is_checked()
        assert same(style(choice.locator('.practice-choice-letter'), 'backgroundColor'), PRUSSIAN)
        assert same(style(choice, 'boxShadow'), PRUSSIAN)
        submit = page.locator('.practice-question [data-p-submit]')
        assert same(style(submit, 'backgroundColor'), PRUSSIAN) and contrast(style(submit, 'backgroundColor'), style(submit, 'color')) >= 4.5
        assert 'inset' in style(submit, 'boxShadow')
        assert same(style(page.locator('.practice-question-meta span').first, 'backgroundColor'), PRUSSIAN, .08)
        thumb = page.locator('.practice-segmented-thumb')
        if page.locator('.practice-segmented').get_attribute('data-confidence') == 'sure':
            r, g, b, _ = rgba(style(thumb, 'backgroundColor')); assert g > r and g > b, (r, g, b)  # soft emerald
        box = choice.bounding_box(); assert box['x'] >= 0 and box['x'] + box['width'] <= width
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
        # 收藏 is a marked state: Terracotta.
        favorite = page.locator('.practice-question [data-p-favorite]')
        favorite.click(); page.wait_for_timeout(150)
        favorite = page.locator('.practice-question [data-p-favorite]')
        assert favorite.get_attribute('aria-pressed') == 'true' and same(style(favorite, 'color'), (150, 56, 38))
        favorite.click()
        assert not page.errors, page.errors
        page.context.close()

    # ---- Every palette, day and night: legible primary fills, accents and contrast accents (WCAG AA) ----
    for mode in ['light', 'dark']:
        for palette in ['ink', 'sage', 'indigo', 'sand', 'rose']:
            context = browser.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
            context.add_init_script("localStorage.setItem('ln.preferences', JSON.stringify({mode:'%s',palette:'%s'}))" % (mode, palette))
            page = context.new_page(); page.errors = []; page.on('pageerror', lambda error: page.errors.append(str(error)))
            page.goto(BASE + '#practice/electrical-machines')
            page.locator('.practice-question .practice-choice').first.wait_for()
            surface, fill = token(page, '--surface', 'backgroundColor'), token(page, '--accent-fill', 'backgroundColor')
            for name in ['--accent', '--accent-warm']:
                assert contrast(token(page, name), surface) >= 4.5, (mode, palette, name)
            assert contrast(fill, token(page, '--on-accent')) >= 4.5, (mode, palette)
            assert rgba(token(page, '--accent'))[:3] != rgba(token(page, '--accent-warm'))[:3]
            if palette == 'ink':
                assert same(token(page, '--accent'), PRUSSIAN if mode == 'light' else PRUSSIAN_DARK)
                assert same(token(page, '--accent-warm'), TERRACOTTA if mode == 'light' else TERRACOTTA_DARK)
                if mode == 'dark':
                    assert same(fill, (43, 100, 155)) and same(token(page, '--accent-soft', 'backgroundColor'), PRUSSIAN_DARK, .14)
                    assert same(token(page, '--accent-border', 'backgroundColor'), PRUSSIAN_DARK, .30)
                    assert same(token(page, '--accent-warm-soft', 'backgroundColor'), TERRACOTTA_DARK, .14)
                    assert same(token(page, '--accent-warm-border', 'backgroundColor'), TERRACOTTA_DARK, .32)
            submit = page.locator('.practice-question [data-p-submit]')
            assert contrast(style(submit, 'backgroundColor'), style(submit, 'color')) >= 4.5, (mode, palette)
            assert not page.errors, page.errors
            context.close()

    # ---- 3D panel: the active view / part button carries the Prussian ring, not a white-only outline ----
    page = open_page(browser, 1440, 900, mode='dark')
    open_lesson(page, 'electrical-machines/transformer-sec21')
    active = page.locator('#lesson-body .p3d-controls button.active').first
    active.wait_for(state='attached')
    assert same(style(active, 'boxShadow'), PRUSSIAN_DARK) and same(style(active, 'color'), PRUSSIAN_DARK)
    assert not page.errors, page.errors
    page.context.close()

    # ---- Dark mode: the symbol popover is the c8dc903 dark card, subscripts included ----
    page = open_page(browser, 1440, 900, mode='dark')
    open_lesson(page)
    popover = open_symbols(page, equation(page, '2.2.2'))
    assert_c8_popover(page, popover, dark=True)
    assert 'L<sub>μ</sub>' in popover.locator('.definition-choice', has_text='本页其他符号与量纲').first.inner_html()
    assert not page.errors, page.errors
    page.context.close()
    browser.close()
print('jingmo ui ok')
