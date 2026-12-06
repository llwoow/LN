"""Chromium verification for every EMC lesson and its lesson-local models.

Starts a real HTTP server from the checked-out LN branch. No deployment required.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "emc-browser-artifacts"
OUT.mkdir(exist_ok=True)
META = json.loads((ROOT / "courses/electromagnetic-compatibility/curriculum.json").read_text())
SELECTED = ("emc-1-4", "emc-2-2", "emc-4-3", "emc-4-4", "emc-5-4", "emc-5-5", "emc-6-2", "emc-8-1", "emc-8-2", "emc-9-2", "emc-10-2", "emc-10-3", "emc-10-4")
VISUAL_REVIEW = ("emc-1-4", "emc-7-3", "emc-1-2", "emc-1-3", "emc-5-1", "emc-5-5", "emc-7-4", "emc-9-1", "emc-9-4", "emc-2-2", "emc-2-3", "emc-3-3", "emc-4-2", "emc-4-4",
                 "emc-5-2", "emc-5-4", "emc-6-3", "emc-6-4", "emc-7-2",
                 "emc-9-3", "emc-10-1", "emc-10-3",
                 "emc-4-3", "emc-6-2", "emc-8-1", "emc-8-2", "emc-9-2", "emc-10-2", "emc-10-4")


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
    worker = threading.Thread(target=server.serve_forever, daemon=True)
    worker.start()
    base = "http://127.0.0.1:" + str(server.server_address[1]) + "/"
    audit = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, args=["--no-sandbox"])
            for name, width, height in (("desktop", 1440, 900), ("mobile", 390, 844), ("mobile-small", 320, 690)):
                page = browser.new_page(viewport={"width":width,"height":height}, reduced_motion="reduce")
                errors, http_errors = [], []
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("response", lambda r: http_errors.append([r.status,r.url]) if r.status >= 400 else None)
                for record in META["sections"]:
                    id = record["id"]
                    page.goto(base + "#course/electromagnetic-compatibility/" + id, wait_until="domcontentloaded")
                    lesson = page.locator('#lesson-body[data-lesson-key="electromagnetic-compatibility/'+id+'"][aria-busy="false"]')
                    lesson.wait_for(timeout=30000)
                    page.evaluate("document.fonts.ready")
                    expected = page.evaluate("(id) => LN_COURSES.find(c => c.id === 'electromagnetic-compatibility').sections.find(s => s.id === id).title", id)
                    assert lesson.locator("h1.reader-section-title").inner_text().strip() == expected, (id,"section title")
                    assert lesson.locator(".reading-reference").count() == 0, (id,"repeated source notice")
                    assert lesson.locator('.katex-error').count() == 0, (id,"math parse")
                    assert lesson.locator('p[role="alert"]').count() == 0, (id,"load failed")
                    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), (id,width,"horizontal overflow")
                    # Audit actual subsection destinations and figure semantics.
                    for link in lesson.locator('nav[aria-label="本节小节"] a').all():
                        target_id = link.get_attribute("href").split("/")[-1]
                        assert lesson.locator('[id="' + target_id + '"]').count() == 1, (id,target_id)
                    for fig in lesson.locator("figure").all():
                        assert fig.locator("figcaption").count() > 0, (id,"missing caption")
                        for svg in fig.locator("svg").all():
                            assert svg.locator("title").count() > 0, (id,"SVG lacks text alternative")
                    if id in VISUAL_REVIEW:
                        if width <= 390:
                            for pan in lesson.locator(".emc-figure-scroll:has(svg)").all():
                                sizes = pan.evaluate("(n)=>({content:n.scrollWidth,viewport:n.clientWidth})")
                                assert sizes["content"] > sizes["viewport"], (id,width,"diagram not pannable",sizes)
                        page.screenshot(path=str(OUT / (id+"-"+name+".png")), full_page=True)
                    if id in SELECTED:
                        assert lesson.locator(".paper-equation.is-numbered").count() >= 2, (id,"unindexed formula")
                        assert lesson.locator("figure").count() > 0, (id,"missing figures")
                        assert lesson.locator(".emc-lab-ui input[type=range], .emc-lab-ui [role=radiogroup]").count() >= 2, (id,"lab missing")
                        for host in lesson.locator("[data-emc-lab]").all():
                            status = host.locator(".emc-lab-result")
                            original = status.inner_text()
                            slider = host.locator(".emc-lab-field input[type=range]").first
                            if slider.count():
                                slider.evaluate("(el)=>{el.value = el.max; el.dispatchEvent(new Event('input',{bubbles:true}));}")
                                assert status.inner_text() != original, (id,"interactive model does not respond")
                    # Discrete mode groups use actual click and keyboard selection.
                    for group in lesson.locator(".emc-lab-ui [role=radiogroup]").all():
                        buttons = group.get_by_role("radio")
                        assert buttons.count() >= 2
                        for i in range(buttons.count()):
                            buttons.nth(i).click()
                            assert buttons.nth(i).get_attribute("aria-checked") == "true"
                            assert group.locator('[aria-checked=true]').count() == 1
                        buttons.last.press("ArrowRight")
                        assert buttons.first.get_attribute("aria-checked") == "true"
                        assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), (id,width,"mode overflow")
                    audit.append({"section":id, "viewport":name, "ok":True})
                page.goto(base + "#course/electromagnetic-compatibility/map", wait_until="domcontentloaded")
                course_reference = page.locator(".course-reference")
                course_reference.wait_for()
                assert course_reference.count() == 1, ("course reference should occur once", name)
                assert course_reference.inner_text() == "参考：《电磁兼容原理及应用》及课程资料"
                assert not errors, errors
                assert not http_errors, http_errors
                # Native symbol definitions must open, locate the actual source, and return.
                page.goto(base + "#course/electromagnetic-compatibility/emc-2-2")
                symbol = page.locator('math [data-definition="emc-symbol-c12"]').first
                symbol.wait_for(); symbol.scroll_into_view_if_needed()
                y = symbol.bounding_box()['y']; symbol.click(force=True)
                popup = page.locator('#definition-popover:popover-open'); popup.wait_for()
                assert '耦合电容' in popup.inner_text()
                page.locator('.definition-source-link').click()
                page.locator('.reference-target[data-definition-source]').wait_for()
                page.locator('.reference-return').click()
                page.wait_for_function('document.querySelector(".reference-return").hidden')
                page.wait_for_timeout(100)
                assert abs(symbol.bounding_box()['y'] - y) < 4
                # Chapter 7: preserve the dialog's real continuous controls and quiz feedback.
                for sid in ("emc-7-1", "emc-7-4", "emc-7-review", "emc-7-training"):
                    page.goto(base + "#course/electromagnetic-compatibility/" + sid)
                    chapter = page.locator('#lesson-body[data-lesson-key="electromagnetic-compatibility/'+sid+'"][aria-busy="false"]')
                    chapter.wait_for(timeout=30000)
                    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), (sid,width)
                    if sid == "emc-7-4":
                        lab=chapter.locator("#emc74-rc-lab")
                        assert lab.locator("[data-tau]").inner_text()=="100 μs"
                        lab.locator("[data-r]").press("ArrowRight")
                        assert lab.locator("[data-tau]").inner_text()=="1000 μs"
                        assert lab.locator("[data-five]").inner_text()=="5 ms"
                    if sid == "emc-7-review":
                        lab=chapter.locator("#emc7-qc-lab")
                        assert lab.locator("[data-u]").inner_text()=="1.00 kV"
                        lab.locator("[data-q]").press("ArrowRight")
                        assert lab.locator("[data-u]").inner_text()=="1.20 kV"
                        assert lab.locator("[data-w]").inner_text()=="0.072 mJ"
                    if sid != "emc-7-training":
                        quiz=chapter.locator(".emc-interactive-card").filter(has=page.locator("[data-emc7-submit]"))
                        assert quiz.count()==1
                        submit=quiz.locator("[data-emc7-submit]")
                        assert submit.is_disabled()
                        for field in quiz.locator("fieldset").all():
                            answer=field.locator("[data-answer]").get_attribute("data-answer")
                            field.locator('input[value="'+answer+'"]').check()
                        assert submit.is_enabled()
                        submit.click()
                        count=quiz.locator("fieldset").count()
                        assert f"正确 {count}/{count}" in quiz.locator("output").inner_text()
                        assert quiz.locator("input[type=radio]").first.is_disabled()
                        quiz.locator("[data-emc7-reset]").click()
                        assert submit.is_disabled()
                        assert quiz.locator("input:checked").count()==0
                    else:
                        assert chapter.locator("h3[id^=emc7-q]").count()==5
                        answers=chapter.locator("details")
                        assert answers.count()==1 and answers.get_attribute("open") is None
                        answers.locator("summary").click()
                        assert "0.04605 s" in answers.inner_text()
                    page.screenshot(path=str(OUT / (sid+"-"+name+".png")), full_page=True)
                # Exercise every new EMC diagnostic through actual radio/checkbox/numeric controls.
                emc_questions = [q for q in json.loads((ROOT / "courses/practice/bank.json").read_text())["questions"]
                                 if q["course"] == "electromagnetic-compatibility"]
                page.goto(base + "#practice/electromagnetic-compatibility", wait_until="domcontentloaded")
                page.locator('[data-practice-mode="local"]').click()
                panel = page.locator("main [data-practice-panel]")
                for q in emc_questions:
                    panel.locator("[data-p-question]").select_option(q["id"])
                    if q["type"] in ("single", "multi"):
                        for option in q["answer"]:
                            panel.locator('[name="p-answer"][value="' + option + '"]').check()
                    elif q["type"] == "numeric":
                        panel.locator("[data-p-value]").fill(str(q["answer"]))
                        panel.locator("[data-p-reason]").fill("按题给模型独立复算，并核对参考单位。")
                    else:
                        panel.locator("[data-p-reason]").fill("写出模型、条件与可检验的工程结论。")
                    panel.locator("[data-p-submit]").click()
                    panel.locator(".practice-feedback").wait_for()
                    assert panel.locator(".practice-feedback").count() == 1, (q["id"],name)
                    assert panel.locator(".practice-feedback ol li").count() >= 3, (q["id"],"missing steps")
                    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), (q["id"],width)
                page.screenshot(path=str(OUT / ("emc-practice-" + name + ".png")),full_page=True)
                page.goto(base + "#course/automatic-control/ac-3-6")
                page.locator("#lesson-body[data-lesson-key='automatic-control/ac-3-6'][aria-busy=false]").wait_for()
                assert "动态误差系数" in page.locator("#lesson-body").inner_text()
                page.goto(base + "#course/electrical-machines/transformer-4")
                page.locator("#lesson-body[data-lesson-key='electrical-machines/transformer-4'][aria-busy=false]").wait_for()
                page.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    (OUT / "audit.json").write_text(json.dumps({"checks":len(audit),"viewports":["desktop","mobile","mobile-small"],"lessons":len(META["sections"]),"practiceQuestions":len(emc_questions),"visualReviewPages":len(VISUAL_REVIEW)},ensure_ascii=False,indent=2))
    print(f"Verified {len(audit)} rendered reading states in real Chromium.")


if __name__ == "__main__":
    main()
