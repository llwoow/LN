"""Exercise EMC chapter 4 review and chapter 5.5 active-filter interactions."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def set_range(page, selector, value):
    page.locator(selector).evaluate(
        "(el, value) => { el.value = String(value); el.dispatchEvent(new Event('input', {bubbles:true})); }",
        value,
    )


def set_select(page, selector, value):
    page.locator(selector).select_option(value)


def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT / "dist"))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/"
        errors = []
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, args=["--no-sandbox"])
            page = browser.new_page(viewport={"width": 1440, "height": 950}, reduced_motion="reduce")
            page.on("pageerror", lambda error: errors.append(str(error)))

            # Existing 4.1-4.5 lesson routes must remain loadable.
            for section in ("emc-4-1", "emc-4-2", "emc-4-3", "emc-4-4", "emc-4-5"):
                page.goto(base + "#course/electromagnetic-compatibility/" + section)
                body = page.locator("#lesson-body[aria-busy=false]")
                body.wait_for()
                assert body.inner_text().strip(), section

            page.goto(base + "#course/electromagnetic-compatibility/emc-4-review")
            body = page.locator("#lesson-body[aria-busy=false]")
            body.locator("#sec-emc-4-review").wait_for()
            assert page.evaluate("typeof window.LN_EMC4_REVIEW_CALC") == "function"

            # 1. Shielding-effectiveness slider.
            set_range(page, "#emc4-se", 40)
            assert body.locator("#emc4-se-v").inner_text() == "40"
            assert body.locator("#emc4-se-e").inner_text().startswith("1")
            assert body.locator("#emc4-se-r").inner_text() == "100 倍"

            # 2. Floating shield plate capacitance.
            before = body.locator("#emc4-uj").inner_text()
            set_range(page, "#emc4-csj", 120)
            assert body.locator("#emc4-csj-v").inner_text() == "120"
            assert body.locator("#emc4-uj").inner_text() != before

            # 3. Eddy-current shorted-turn model.
            before = body.locator("#emc4-ieddy").inner_text()
            set_range(page, "#emc4-feddy", 100)
            assert body.locator("#emc4-feddy-v").inner_text() == "100"
            assert body.locator("#emc4-ieddy").inner_text() != before

            # 4. Skin depth and absorption loss.
            before = body.locator("#emc4-a").inner_text()
            set_range(page, "#emc4-thick", 0.5)
            assert body.locator("#emc4-thick-v").inner_text() == "0.50"
            assert body.locator("#emc4-a").inner_text() != before

            # 5. Rectangular below-cutoff waveguide: frequency, width and length.
            set_range(page, "#emc4-fw", 4)
            set_range(page, "#emc4-wa", 30)
            set_range(page, "#emc4-wl", 60)
            assert "GHz" in body.locator("#emc4-wfc").inner_text()
            assert "dB" in body.locator("#emc4-watt").inner_text()
            set_range(page, "#emc4-fw", 6)
            assert "传播区" in body.locator("#emc4-watt").inner_text()

            # 6. Combined shielding calculator: field region and material presets.
            set_select(page, "#emc4-field", "h")
            set_select(page, "#emc4-material", "al")
            assert body.locator("#emc4-shield-d").inner_text().endswith("mm")
            assert body.locator("#emc4-shield-a").inner_text().endswith("dB")
            assert body.locator("#emc4-shield-r").inner_text().endswith("dB")
            set_range(page, "#emc4-shield-f", 10000000)
            set_range(page, "#emc4-shield-t", 1.25)
            set_range(page, "#emc4-shield-mu", 250)
            set_range(page, "#emc4-shield-sigma", 0.4)
            assert body.locator("#emc4-shield-b").inner_text()

            # 7. Ground lead R-L frequency response.
            before = body.locator("#emc4-ground-z").inner_text()
            set_range(page, "#emc4-ground-f", 10)
            set_range(page, "#emc4-ground-l", 500)
            assert body.locator("#emc4-ground-z").inner_text() != before

            # 8. Low-frequency magnetic shielding trend model.
            before = body.locator("#emc4-mse").inner_text()
            set_range(page, "#emc4-mu", 5000)
            set_range(page, "#emc4-mt", 5)
            assert body.locator("#emc4-mse").inner_text() != before

            # 9. Air-gap reluctance share.
            set_range(page, "#emc4-gap", 0.5)
            assert body.locator("#emc4-gap-v").inner_text() == "0.50"
            assert body.locator("#emc4-gap-s").inner_text().endswith("%")

            # 10. Fixed total open area: hole count and single-hole diameter.
            set_range(page, "#emc4-holes", 100)
            assert body.locator("#emc4-holes-v").inner_text() == "100"
            assert body.locator("#emc4-hole-d").inner_text() == "1.000 mm"

            for width in (320, 390, 1440):
                page.set_viewport_size({"width": width, "height": 900})
                for theme in ("light", "dark"):
                    page.evaluate("(theme) => document.documentElement.dataset.theme = theme", theme)
                    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), (width, theme)

            # 5.5 active cancellation and active/passive combination labs.
            page.goto(base + "#course/electromagnetic-compatibility/emc-5-5")
            body = page.locator('#lesson-body[data-lesson-key="electromagnetic-compatibility/emc-5-5"][aria-busy="false"]')
            body.locator("#sec-5-5").wait_for()
            assert page.evaluate("typeof window.LN_MOUNT_EMC55_LABS") == "function"
            before = body.locator("#emc55-residual").inner_text()
            set_range(page, "#emc55-phase", 30)
            assert body.locator("#emc55-residual").inner_text() != before
            before = body.locator("#emc55-residual").inner_text()
            set_range(page, "#emc55-ratio", 1.25)
            assert body.locator("#emc55-residual").inner_text() != before
            mode_buttons = body.locator("[data-emc55-mode]")
            assert mode_buttons.count() == 3
            for i in range(mode_buttons.count()):
                mode_buttons.nth(i).click()
                assert mode_buttons.nth(i).get_attribute("aria-checked") == "true"
            mode_buttons.last.press("ArrowRight")
            assert mode_buttons.first.get_attribute("aria-checked") == "true"
            before = body.locator("#emc55-combination-lab .emc-lab-result").inner_text()
            set_range(page, "#emc55-frequency", 1000)
            assert body.locator("#emc55-combination-lab .emc-lab-result").inner_text() != before
            assert body.locator("#emc55-curve-active").get_attribute("points")
            # 5.5 desktop/mobile layout and theme regression.
            for width in (320, 390, 1440):
                page.set_viewport_size({"width": width, "height": 900})
                for theme in ("light", "dark"):
                    page.evaluate("(theme) => document.documentElement.dataset.theme = theme", theme)
                    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), (width, theme, "5.5 overflow")
            # Check chapter-specific model mounting, reset and grading at the Pages mobile width.
            for width in (390, 1280):
                page.set_viewport_size({"width": width, "height": 900})
                cases = [
                    ("emc-6-3", "ch6-lisn-z", "ch6-q3"),
                    ("emc-8-2", "ch8-longline", "ch8-q6"),
                    ("emc-9-1", "ch9-prob", "ch9-q1"),
                    ("emc-10-1", "ch10-tune", "ch10-q1"),
                ]
                for section, model, quiz_id in cases:
                    page.goto(base + "#course/electromagnetic-compatibility/" + section)
                    lesson = page.locator(f'#lesson-body[data-lesson-key="electromagnetic-compatibility/{section}"]')
                    labs = lesson.locator(f'[data-emc-lab="{model}"]')
                    labs.first.locator('input[type=range]').first.wait_for()
                    assert labs.count() >= 1
                    # Original lecture and retained LN supplement can each have a lab.
                    # Exercise all instances, not only the first.
                    for lab in labs.all():
                        slider = lab.locator('input[type=range]').first
                        slider.wait_for()
                        old = lab.locator('.emc-lab-result').inner_text()
                        slider.press('End')
                        assert lab.locator('.emc-lab-result').inner_text() != old, model
                        if model.startswith(('ch8-', 'ch9-', 'ch10-')):
                            lab.get_by_role('button', name='恢复初始参数').click()
                            assert lab.locator('.emc-lab-result').inner_text() == old, model
                    quiz = lesson.locator(f'[data-ch6-quiz="{quiz_id}"]')
                    submit = quiz.get_by_role('button', name='提交并批改')
                    submit.wait_for()
                    assert submit.is_disabled()
                    for group in quiz.locator('fieldset').all():
                        group.locator('input[type=radio]').first.check()
                    submit.click()
                    assert quiz.locator('fieldset:disabled').count() == quiz.locator('fieldset').count()
                    quiz.get_by_role('button', name='重新作答').click()
                    assert quiz.locator('input:checked').count() == 0
                    if section == 'emc-9-1':
                        expression = lesson.locator('[data-equation="U.9.1.3"] .paper-equation-scroll')
                        expression.press('Enter')
                        popup = page.locator('#definition-popover:popover-open')
                        popup.wait_for()
                        assert '绕组间总电容' in popup.inner_text()
                        page.keyboard.press('Escape')
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), section
            page.set_viewport_size({"width": 320, "height": 850})
            page.context.grant_permissions(['clipboard-read', 'clipboard-write'])
            page.goto(base + '#course/electromagnetic-compatibility/emc-9-review')
            exam = page.locator('#lesson-body[data-lesson-key="electromagnetic-compatibility/emc-9-review"][aria-busy=false]')
            written = exam.locator('[data-ch9-written]')
            written.first.wait_for()
            assert written.count() == 7
            written.first.fill('先列电荷守恒式。')
            page.reload()
            written.first.wait_for()
            assert written.first.input_value() == '先列电荷守恒式。'
            exam.locator('[data-ch6-quiz=ch9-all] input[type=radio]').first.check()
            exam.locator('[data-ch9-copy]').click()
            page.wait_for_function("document.querySelector('[data-ch9-status]').textContent.includes('已复制')")
            copied = page.evaluate("navigator.clipboard.readText()")
            assert '1题：A' in copied and '先列电荷守恒式。' in copied
            assert '12题：未作答' in copied
            assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
            assert not errors, errors
            browser.close()
    print("EMC browser review verified: chapter 4 review plus 5.5 active-cancellation and active/passive labs, 3 viewport widths, 2 themes.")


if __name__ == "__main__":
    main()
