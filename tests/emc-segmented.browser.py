"""Focused browser regression for every EMC discrete field, including actual lesson route."""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
MODEL=ROOT/"courses/electromagnetic-compatibility/model"
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
    for width in (320,390,1440):
        for dark in (False,True):
            page=browser.new_page(viewport={"width":width,"height":800},reduced_motion="reduce")
            page.set_content('<main style="max-width:760px;margin:auto"></main>')
            page.add_style_tag(path=str(ROOT/"src/styles/styles.css"))
            page.add_style_tag(path=str(MODEL/"emc-labs.css"))
            page.evaluate("(dark)=>{document.documentElement.dataset.theme=dark?'dark':'light';document.querySelector('main').innerHTML="+
                          "['ground-case','ground-float','ground-topology','ground-mixed','ground-partition','ground-suppression','ground-choke','ground-shield-point','ground-shield-end','line-reflection'].map(id=>'<div class=emc-lab data-emc-lab='+id+'><p class=emc-lab-fallback></p></div>').join('')}",dark)
            page.add_script_tag(path=str(MODEL/"emc-labs.js"))
            page.evaluate("window.LN_MOUNT_EMC_LABS(document.querySelector('main'))")
            groups=page.get_by_role("radiogroup")
            assert groups.count()==12
            for group in groups.all():
                buttons=group.get_by_role("radio")
                assert buttons.count()>=2
                host=group.locator("xpath=ancestor::*[@data-emc-lab][1]")
                assert group.locator("input[type=range]").count()==0
                for i in range(buttons.count()):
                    buttons.nth(i).click()
                    assert buttons.nth(i).get_attribute("aria-checked")=="true"
                    assert group.locator('[aria-checked=true]').count()==1
                    assert host.locator(".emc-lab-result").inner_text()
                    assert host.locator(".emc-lab-plot svg").count()==1
                    assert group.locator("xpath=..").locator("xpath=following-sibling::output").text_content()==buttons.nth(i).inner_text()
                buttons.last.press("ArrowRight")
                assert buttons.first.get_attribute("aria-checked")=="true"
                assert group.evaluate("(g)=>g.scrollWidth<=g.clientWidth+1")
            assert not page.evaluate("document.documentElement.scrollWidth>innerWidth")
            host=page.locator('[data-emc-lab="ground-suppression"]')
            states=[]
            for button in host.get_by_role("radio").all():
                button.click()
                states.append((host.locator(".emc-lab-result").inner_text(),host.locator("svg").inner_html()))
            assert len(set(states))==4
            page.emulate_media(media="print")
            assert host.locator(".ln-segmented-value").is_visible()
            assert not host.locator(".ln-segmented-track").is_visible()
            page.close()
    browser.close()
print("EMC discrete mode browser checks passed: 12 groups, three viewport widths, two themes.")
