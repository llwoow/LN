"""静墨 · 精密仪器：黑体排版、固定公式对照、图谱聚焦、练习操作条与减少动态效果。"""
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

    # Hover reveals the tools; the symbol popover offers a preview and 固定到侧边.
    eq2 = equation(page, '2.2.2'); eq2.scroll_into_view_if_needed(); eq2.hover(); page.wait_for_timeout(250)
    tools = eq2.locator('.equation-tools')
    assert float(tools.evaluate('e => getComputedStyle(e).opacity')) > .9
    number_box, eq_box = eq2.locator('.equation-number').bounding_box(), eq2.bounding_box()
    assert abs(number_box['x'] + number_box['width'] - (eq_box['x'] + eq_box['width'])) < 1.5
    eq2.locator('.definition-formula-tool').click()
    popover = page.locator('#definition-popover')
    page.wait_for_function('document.querySelector("#definition-popover").matches(":popover-open")')
    assert popover.locator('.definition-formula-preview .formula-clone').count() == 1
    pin_button = popover.locator('.definition-pin-button')
    assert pin_button.inner_text().strip() == '固定到侧边'
    page.screenshot(path='.preview/jingmo-pin-popover-1440.png')
    pin_button.click(); page.wait_for_timeout(200)
    assert pins(page) == ['2.2.2']
    card = rail.locator('.formula-pin[data-equation="2.2.2"]')
    assert card.is_visible() and card.locator('.formula-clone').count() == 1
    assert not card.locator('[id], [data-definition-list]').count()
    assert eq2.evaluate('e => e.classList.contains("is-pinned")')
    assert eq2.locator('.equation-pin-toggle').get_attribute('aria-pressed') == 'true'
    assert '已固定' in page.locator('#formula-pin-status').inner_text()
    if popover.evaluate('e => e.matches(":popover-open")'):
        assert pin_button.inner_text().strip() == '取消固定'
        page.keyboard.press('Escape')

    # A second and third pin: at most two, first in first out.
    for number in ['2.2.1', '2.2.3']:
        target = equation(page, number); target.scroll_into_view_if_needed(); target.hover()
        target.locator('.equation-pin-toggle').click(); page.wait_for_timeout(150)
    assert pins(page) == ['2.2.1', '2.2.3'], pins(page)
    assert rail.locator('.formula-pin').count() == 2
    assert eq2.locator('.equation-pin-toggle').get_attribute('aria-pressed') == 'false'
    for item in rail.locator('.formula-pin').all():
        assert not overlap(item.bounding_box(), body.bounding_box())
        assert item.bounding_box()['y'] >= 60
    page.screenshot(path='.preview/jingmo-pin-docked-1440.png')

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
    eq4.locator('.equation-pin-toggle').click(); page.wait_for_timeout(200)
    assert page.evaluate('window.LNFormulaPins.mode()') == 'strip'
    strip = page.locator('.formula-strip'); strip_box = strip.bounding_box()
    assert strip.is_visible() and strip_box['y'] >= 55 and strip_box['x'] >= 0 and strip_box['x'] + strip_box['width'] <= 390.5
    page.screenshot(path='.preview/jingmo-pin-390.png')
    page.locator('#reader-dock [data-reader-directory]').click()
    directory = page.locator('#reader-directory')
    assert directory.locator('[data-print-open]').is_visible()
    assert directory.locator('a[href$="/map"]').first.is_visible()
    assert not page.errors, page.errors
    page.context.close()

    # ---- Reduced motion: no flying ghost, map camera moves at once. Normal motion animates. ----
    for motion in ['reduce', 'no-preference']:
        page = open_page(browser, 1440, 900, motion)
        open_lesson(page)
        target = equation(page, '2.2.2'); target.scroll_into_view_if_needed(); target.hover()
        target.locator('.equation-pin-toggle').click()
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
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
        assert not page.errors, page.errors
        page.context.close()
    browser.close()
print('jingmo ui ok')
