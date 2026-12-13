"""Regression checks for shared reading, navigation and practice interactions."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from serve import Handler

ROOT = Path(__file__).resolve().parents[1]
MAGNETIC = 'electrical-machines/magnetic-sec11'
TRANSFORMER = 'electrical-machines/transformer-sec22'


def read_lesson(page, base, lesson):
    page.goto(base + '#course/' + lesson)
    expect(page.locator(f'#lesson-body[data-lesson-key="{lesson}"]')).to_have_attribute('aria-busy', 'false')


def tabs(browser, base):
    with browser.new_context() as context:
        first, second = context.new_page(), context.new_page()
        for page in (first, second):
            page.goto(base + '#practice/electrical-machines')
            page.locator('[data-p-question]').select_option('em-start')
        first.locator('[name=p-answer][value="0"]').check()
        second.locator('[name=p-answer][value="1"]').check()
        expect(first.locator('[name=p-answer][value="0"]')).to_be_checked()
        first.locator('[data-p-submit]').click()
        expect(first.locator('.practice-verdict h3')).to_contain_text('尚不吻合')
        second.locator('[data-p-submit]').click()
        expect(second.locator('.practice-verdict h3')).to_contain_text('选择吻合')
        first.reload()
        expect(first.locator('[name=p-answer][value="0"]')).to_be_checked()
        assert first.evaluate("""JSON.parse(localStorage.getItem('ln.practice.v1'))[
            'em-start'].attempts.map(a => a.correct)""") == [False, True]

        for page in (first, second):
            page.goto(base + '#overview')
        machines = '[data-favorite=electrical-machines]'
        control = '[data-favorite=automatic-control]'
        first.locator(machines).click()
        second.locator(control).click()
        expect(second.locator(machines)).to_have_attribute('aria-pressed', 'true')
        expect(first.locator(control)).to_have_attribute('aria-pressed', 'true')
        read_lesson(first, base, MAGNETIC)
        read_lesson(second, base, 'automatic-control/ac-3-4')
        for page in (first, second):
            expect(page.locator('#ln-recent-list a').first).to_have_attribute('href', '#course/automatic-control/ac-3-4')
            expect(page.locator('#ln-recent-list a').nth(1)).to_have_attribute('href', '#course/' + MAGNETIC)


def navigation(browser, base, width):
    with browser.new_context(viewport={'width': width, 'height': 640}, reduced_motion='reduce') as context:
        page = context.new_page()
        page.goto(base + '#overview')
        page.locator('[data-filter="高中"]').click()
        expect(page.locator('#course-list > li')).to_have_count(9)
        page.reload()
        expect(page.locator('[data-filter="高中"]')).to_have_attribute('aria-pressed', 'true')
        page.go_back()
        expect(page.locator('[data-filter="全部"]')).to_have_attribute('aria-pressed', 'true')
        page.go_forward()
        expect(page.locator('#course-list > li')).to_have_count(9)

        read_lesson(page, base, 'electromagnetic-compatibility/emc-1-1')
        expression = page.locator('[data-equation="D.1.1.1"] .paper-equation-scroll')
        expression.press('Enter')
        expect(page.locator('#definition-popover:popover-open .definition-choice')).to_have_count(7)
        page.keyboard.press('Escape')
        page.goto(base + '#course/electrical-machines/map')
        page.locator('[data-map-group="-1"]').click()
        card = page.locator('[data-overview-group="4"]')
        expect(card).to_have_attribute('tabindex', '0')
        card.press('Enter')
        expect(page.locator('[data-map-group="4"]')).to_be_focused()
        expect(page.locator('[data-map-group="4"]')).to_have_attribute('aria-pressed', 'true')

        read_lesson(page, base, 'electrical-machines/induction-frequency-reduction')
        start = page.evaluate('scrollTo(0, 460); scrollY')
        page.locator('#sidebar-toggle').click()
        assert page.locator('.ln-sidebar-directory [aria-current=page]').evaluate('''link => {
            const view = link.closest('.sidebar-content').getBoundingClientRect();
            const row = link.getBoundingClientRect();
            return row.top >= view.top && row.bottom <= view.bottom;
        }''')
        page.keyboard.press('Escape')
        assert page.evaluate('scrollY') == start

        page.goto(base + '#practice/electrical-machines')
        page.locator('[data-p-question]').select_option('em-start')
        assert page.locator('[data-p-submit]').bounding_box()['height'] >= 44
        assert page.locator('.practice-choice').last.bounding_box()['y'] < 640
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')


def mobile_pins(browser, base, width):
    with browser.new_context(viewport={'width': width, 'height': 710}, reduced_motion='reduce') as context:
        page = context.new_page()
        read_lesson(page, base, TRANSFORMER)
        page.evaluate("window.LNFormulaPins.toggle('2.2.2')")
        expand = page.get_by_role('button', name='展开对照', exact=True)
        expect(expand).to_have_attribute('aria-expanded', 'false')
        page.locator('.reader-more summary').click()
        expect(page.locator('.reader-more').get_by_role('button', name='打印与 PDF')).to_be_visible()
        page.keyboard.press('Escape')
        expand.click()
        expect(page.get_by_role('button', name='收起对照', exact=True)).to_have_attribute('aria-expanded', 'true')
        expect(page.locator('.formula-strip-scroll-hint')).to_be_visible()
        assert page.locator('#lesson-body h1').first.bounding_box()['y'] >= (
            page.locator('.formula-strip').bounding_box()['y'] + page.locator('.formula-strip').bounding_box()['height'] - 1
        )

        read_lesson(page, base, MAGNETIC)
        assert page.evaluate("LNFormulaPins.toggle('1.1') && LNFormulaPins.toggle('1.4')")
        expand.click()
        math = page.locator('.formula-strip-math')
        math.evaluate('e => e.scrollLeft = e.scrollWidth')
        assert math.evaluate('e => e.scrollLeft') > 0
        other = page.get_by_role('button', name='对照 (1.1)', exact=True)
        first = page.get_by_role('button', name='对照 (1.4)', exact=True)
        other.press('Enter')
        expect(other).to_be_focused()
        first.press('Enter')
        expect(first).to_be_focused()
        assert math.evaluate('e => e.scrollLeft > 0 && e.scrollLeft + e.clientWidth >= e.scrollWidth - 1')
        page.evaluate("LNFormulaPins.toggle('1.3')")
        expect(page.locator('#formula-pin-status')).to_contain_text('替换 (1.1)')
        page.reload()
        expect(page.get_by_role('button', name='对照 (1.4)', exact=True)).to_be_visible()
        expect(page.get_by_role('button', name='对照 (1.3)', exact=True)).to_be_visible()
        page.evaluate("LNFormulaPins.toggle('1.3')")
        page.get_by_role('button', name='取消固定当前公式').click()
        assert page.evaluate("document.activeElement.closest('#equation-1-4') !== null")


def wide_pins(browser, base):
    with browser.new_context(viewport={'width': 2560, 'height': 1000}, reduced_motion='reduce') as context:
        page = context.new_page()
        read_lesson(page, base, MAGNETIC)
        page.evaluate("LNFormulaPins.toggle('1.4')")
        rail = page.locator('.reader-rail')
        frame = rail.bounding_box()
        # Balanced columns (静墨 精修): text + rail are one centred group; the rail stays next to the text and capped.
        body = page.locator('#lesson-body').bounding_box()
        column = page.locator('.is-reading .lesson-column').bounding_box()
        assert 260 <= frame['width'] <= 341 and 40 <= frame['x'] - (body['x'] + body['width']) <= 56, (frame, body)
        assert abs((body['x'] - column['x']) - (column['x'] + column['width'] - frame['x'] - frame['width'])) < 2, (body, frame, column)
        assert body['width'] <= 780
        math = rail.locator('.formula-pin-math')
        math.evaluate('e => e.scrollLeft = e.scrollWidth')
        if math.evaluate('e => e.scrollWidth > e.clientWidth'):
            right = math.evaluate('e => e.scrollLeft')
            page.evaluate('LNFormulaPins.setCollapsed(true); LNFormulaPins.setCollapsed(false)')
            assert math.evaluate('e => e.scrollLeft') == right


if __name__ == '__main__':
    with TemporaryDirectory(prefix='ln-usage-browser-') as folder:
        (Path(folder) / 'LN').symlink_to(ROOT / 'dist', target_is_directory=True)
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=folder)) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch()
                    base = f'http://127.0.0.1:{server.server_port}/LN/'
                    tabs(browser, base)
                    wide_pins(browser, base)
                    for width in (320, 390):
                        navigation(browser, base, width)
                        mobile_pins(browser, base, width)
                    browser.close()
            finally:
                server.shutdown()
    print('Usage audit regression passed')
