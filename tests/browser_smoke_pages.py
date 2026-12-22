"""CI-only check of LN under a repository Pages path, including lazy assets.

The static server exposes dist at /LN/ rather than the origin root. This catches
absolute root paths that work on the existing host but fail on GitHub Pages.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json, os, runpy, shutil, tempfile, threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
assignment = runpy.run_path(str(ROOT / 'scripts/build-reference-index.py'))['assignment']


def main():
    with tempfile.TemporaryDirectory(prefix='ln-pages-smoke-') as folder:
        mount = Path(folder)
        try:
            (mount / 'LN').symlink_to(ROOT / 'dist', target_is_directory=True)
        except OSError:
            shutil.copytree(ROOT / 'dist', mount / 'LN')
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(mount)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = 'http://127.0.0.1:' + str(server.server_address[1])
        base = origin + '/LN/'
        errors, failures, outside_prefix = [], [], []
        checked = []
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(headless=True, channel=os.environ.get('LN_BROWSER_CHANNEL') or None, args=['--no-sandbox'])
                page = browser.new_page(viewport={'width': 1280, 'height': 900}, reduced_motion='reduce')
                page.on('pageerror', lambda error: errors.append(str(error)))
                def response(res):
                    if res.status >= 400:
                        failures.append([res.status, res.url])
                    if res.url.startswith(origin + '/') and not res.url.startswith(base):
                        outside_prefix.append(res.url)
                page.on('response', response)
                page.goto(base + '#overview', wait_until='networkidle')
                assert page.locator('#course-list').count() == 1
                for width in (1280, 390, 320):
                    page.set_viewport_size({'width': width, 'height': 900})
                    page.goto(base + '#course/electromagnetic-compatibility/exam-review/emc-2-3')
                    page.locator('#exam-emc-2-3 .katex').first.wait_for()
                    assert page.locator('#emc-review-chapter').input_value() == '2'
                    assert not page.locator('#emc-exam-review [data-math-fallback]').count()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), width
                    page.locator('#exam-emc-2-3').get_by_role('link', name='回查本节正文').click()
                    page.locator('#lesson-body .emc-review-inline').wait_for()
                    page.locator('#lesson-body .emc-review-inline').get_by_role('link', name='本节公式、考试重点与章末自测', exact=False).click()
                    page.locator('#exam-emc-2-3').wait_for()
                    shield = '#course/electromagnetic-compatibility/'
                    page.goto(base + shield + 'emc-4-5')
                    lesson = page.locator('#lesson-body[aria-busy=false]')
                    lesson.locator('#emc-evanescent-mode').wait_for()
                    page.locator('#reader-dock').get_by_role('link', name='下一节').click()
                    lesson.locator('#emc-4-q5').wait_for()
                    assert lesson.locator('h3[id^="emc-4-q"]').count() == 5
                    review = lesson.locator('details').filter(has_text='验算与常见错因')
                    assert review.get_attribute('open') is None
                    review.locator('summary').click()
                    assert '0.1996 V' in review.inner_text()
                    assert '阶段得分' not in review.inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), width
                    lesson.get_by_role('link', name='固定总磁通的简化磁路').click()
                    lesson.locator('#emc-fixed-flux-model.reference-target').wait_for()
                    page.locator('.reference-return').click()
                    lesson.locator('#emc-4-q2').wait_for()
                page.set_viewport_size({'width': 320, 'height': 850})
                page.goto(base + '#course/electrical-materials/em-exam-20261204')
                materials = page.locator('#lesson-body[data-lesson-key="electrical-materials/em-exam-20261204"][aria-busy=false]')
                material_math = materials.locator('[data-dec-tex] > .paper-equation-scroll .katex-display')
                material_math.first.wait_for(state='attached')
                materials.locator('details').evaluate_all('(items) => items.forEach(item => { item.open = true; })')
                page.evaluate('document.fonts.ready')
                assert material_math.count() == materials.locator('[data-dec-display=block]').count()
                assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                # Battery lesson: compare outcomes, not just whether the sliders move.
                for width in (1280, 390, 320):
                    page.set_viewport_size({'width': width, 'height': 900})
                    page.goto(base + '#course/new-energy-materials/nem-5-1/chemical-source-performance')
                    battery = page.locator('[data-nem-discussion="battery"][data-mounted="1"]')
                    battery.wait_for()
                    def values():
                        return [battery.locator(f'[data-out="{key}"]').text_content()
                                for key in ('voltage', 'power', 'heat')]
                    assert values() == ['3.35 V', '16.75 W', '1.75 W']
                    assert page.locator('#chemical-source-performance').count() == 1
                    assert page.locator('#nem-5-1 math').count() >= 10
                    current = battery.locator('#battery-i')
                    resistance = battery.locator('#battery-r')
                    # Set a concrete range value so pending route-anchor focus
                    # or the runner's key handling cannot steal a Home/End event.
                    def set_range(slider, value):
                        slider.evaluate("""(el, value) => {
                            el.value = value;
                            el.dispatchEvent(new Event('input', {bubbles: true}));
                        }""", value)
                        assert float(slider.input_value()) == float(value)
                    set_range(current, '10')
                    assert values() == ['3.00 V', '30.00 W', '7.00 W'], (width, values())
                    set_range(resistance, '0.20')
                    assert values() == ['1.70 V', '17.00 W', '20.00 W'], (width, values())
                    set_range(current, '0')
                    assert values() == ['3.70 V', '0.00 W', '0.00 W'], (width, values())
                    set_range(resistance, '0')
                    set_range(current, '10')
                    assert values() == ['3.70 V', '37.00 W', '0.00 W'], (width, values())
                    battery.get_by_role('button', name='恢复示例').click()
                    assert values() == ['3.35 V', '16.75 W', '1.75 W']
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), width
                # Historical EMC chapter 1 tests: no answers in DOM until submission.
                page.on('dialog', lambda dialog: dialog.accept())
                page.goto(base + '#course/electromagnetic-compatibility/exam-review/test-a')
                page.locator('#emc-test-Q30').wait_for()
                assert page.locator('.emc-test-question').count() == 30
                assert page.locator('.emc-test-feedback').count() == 0
                page.locator('#emc-test-Q01 input[data-choice="1"]').check()
                assert '已答 1 / 30' in page.locator('[data-test-status]').inner_text()
                page.locator('[data-action="submit"]').click()
                assert page.locator('.emc-test-feedback').count() == 30
                assert '自动核对 2/78' in page.locator('[data-test-status]').inner_text()
                page.reload()
                page.locator('.emc-test-feedback').first.wait_for()
                page.locator('[data-action="reset"]').click()
                assert page.locator('.emc-test-feedback').count() == 0
                page.goto(base + '#course/electromagnetic-compatibility/exam-review/test-b2')
                page.locator('#emc-test-Q12').wait_for()
                assert page.locator('.emc-test-question').count() == 12
                assert page.locator('.emc-test-figure svg').count() == 3
                assert page.locator('.emc-test-feedback').count() == 0
                page.locator('[data-action="submit"]').click()
                page.locator('[data-mark="Q01-0"]').fill('3')
                assert '主观自评 3/100' in page.locator('[data-test-status]').inner_text()
                page.locator('[data-action="reset"]').click()
                assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                page.set_viewport_size({'width': 1280, 'height': 900})
                page.goto(base + '#overview', wait_until='networkidle')
                dsp_base = base + '#course/digital-signal-processing/'
                for width in (1280, 390, 320):
                    page.set_viewport_size({'width': width, 'height': 850})
                    page.goto(dsp_base + 'dsp-1-1/dsp-convolution-zero')
                    conv = page.locator('[data-dslab="19"]')
                    conv.locator('output svg').first.wait_for()
                    assert '1×1 + 2×2 + 3×1 = 8' in conv.locator('output').inner_text()
                    assert 'y[0]=1，是表中第 1 项' in conv.locator('output').inner_text()
                    conv.locator('#dsp-conv-x').evaluate(
                        "(el) => { el.value = '-1'; el.dispatchEvent(new Event('input', {bubbles:true})); }")
                    assert 'y[0]=4，是表中第 2 项' in conv.locator('output').inner_text()
                    conv.locator('#dsp-conv-n').evaluate(
                        "(el) => { el.value = '-6'; el.dispatchEvent(new Event('input', {bubbles:true})); }")
                    assert '无重叠' in conv.locator('output').inner_text()
                    conv.get_by_role('button', name='重置').click()
                    assert '2×2' in conv.locator('output').inner_text()
                    shift = page.locator('[data-dslab="9"]')
                    shift.locator('input[type=checkbox]').uncheck()
                    assert '2 → 7' in shift.locator('output').inner_text()
                    shift.get_by_role('button', name='重置').click()
                    assert '2 → −2 → 3' in shift.locator('output').inner_text()
                    assert page.locator('#dsp-convolution-zero + p .katex').count() > 0
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base + 'dsp-1-4/dsp-sampling-spectrum')
                    freq = page.locator('[data-dslab="20"]')
                    freq.locator('output svg').wait_for()
                    assert '100 Hz，可理想恢复' in freq.locator('output').inner_text()
                    for fs, expected in [(200, '恰好接触'), (150, '重叠 50 Hz')]:
                        freq.locator('#dsp-sampling-fs').evaluate(
                            "(el, value) => { el.value = value; el.dispatchEvent(new Event('input', {bubbles:true})); }",
                            str(fs))
                        assert expected in freq.locator('output').inner_text()
                    freq.get_by_role('button', name='重置').click()
                    assert '可理想恢复' in freq.locator('output').inner_text()
                    check = page.locator('[data-dslab="21"]')
                    check.locator('input').first.check()
                    assert '1 / 8' in check.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.reload(wait_until='domcontentloaded')
                    assert check.locator('input').first.is_checked(timeout=10000)
                    check.locator('input').first.uncheck()
                    assert '0 / 8' in check.locator('output').inner_text()
                    page.get_by_role('link', name='开始第一章专项复测（已有分节题库）').click()
                    page.locator('[data-question-id="dsp-180-001"]').wait_for()
                checked.append('DSP Chapter 1: convolution index, transform, spectrum and checklist')
                for width in (1280, 390, 320):
                    page.set_viewport_size({'width': width, 'height': 850})
                    page.goto(dsp_base + 'dsp-2-1/dsp-z-roc-labs')
                    one = page.locator('[data-dslab="22"]')
                    two = page.locator('[data-dslab="23"]')
                    one.locator('output svg').first.wait_for()
                    assert '非因果，不稳定' in one.locator('output').inner_text()
                    one.get_by_role('radio', name='右边序列').check()
                    assert '因果，稳定' in one.locator('output').inner_text()
                    one.locator('input[type=range]').evaluate("(el)=>{el.value='1';el.dispatchEvent(new Event('input',{bubbles:true}))}")
                    assert '不稳定' in one.locator('output').inner_text()
                    one.locator('input[type=range]').evaluate("(el)=>{el.value='2';el.dispatchEvent(new Event('input',{bubbles:true}))}")
                    one.get_by_role('radio', name='左边序列').check()
                    assert '非因果，稳定' in one.locator('output').inner_text()
                    one.get_by_role('button', name='重置').click()
                    assert '0.5' in one.locator('output').inner_text()
                    for label, expected in [('外部','因果，不稳定'),('中间','非因果，稳定'),('内部','非因果，不稳定')]:
                        two.get_by_role('radio', name=label).check()
                        assert expected in two.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base + 'dsp-2-2/dsp-sz-plane')
                    mapping = page.locator('[data-dslab="28"]')
                    mapping.locator('output svg').wait_for()
                    assert 'r=0.905' in mapping.locator('output').inner_text()
                    assert 'θ=90°' in mapping.locator('output').inner_text()
                    mapping.locator('#dsp-map-f').evaluate("(el)=>{el.value=125;el.dispatchEvent(new Event('input',{bubbles:true}))}")
                    assert 'θ=90°' in mapping.locator('output').inner_text()
                    mapping.locator('#dsp-map-sigma').evaluate("(el)=>{el.value=0;el.dispatchEvent(new Event('input',{bubbles:true}))}")
                    assert 'r=1.000' in mapping.locator('output').inner_text()
                    assert '单位圆上' in mapping.locator('output').inner_text()
                    mapping.locator('#dsp-map-sigma').evaluate("(el)=>{el.value=50;el.dispatchEvent(new Event('input',{bubbles:true}))}")
                    assert '单位圆外' in mapping.locator('output').inner_text()
                    mapping.get_by_role('button', name='重置').click()
                    assert 'r=0.905' in mapping.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base + 'dsp-2-3/dsp-dtft-pairs')
                    spec = page.locator('[data-dslab="24"]')
                    spec.locator('output svg').first.wait_for()
                    assert '直流幅度 10' in spec.locator('output').inner_text()
                    spec.locator('input').evaluate("(el)=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}))}")
                    assert '直流幅度 1；π 处幅度 1' in spec.locator('output').inner_text()
                    spec.locator('input').evaluate("(el)=>{el.value='0.99';el.dispatchEvent(new Event('input',{bubbles:true}))}")
                    assert '直流幅度 100' in spec.locator('output').inner_text()
                    spec.get_by_role('button', name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base + 'dsp-2-4/dsp-two-tap-filter')
                    pole = page.locator('[data-dslab="25"]')
                    avg = page.locator('[data-dslab="26"]')
                    avg.locator('output svg').wait_for()
                    assert '0.924' in avg.locator('output').inner_text()
                    assert '−22.5' in avg.locator('output').inner_text().replace('-', '−')
                    for value, expected in [(-1.5,'幅度增长'),(-0.8,'正负交替'),(0,'单位样值'),(1,'不衰减'),(1.5,'幅度增长')]:
                        pole.locator('input').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}", str(value))
                        assert expected in pole.locator('output').inner_text()
                    for value, expected in [(0,'1.000'),(1,'未定义')]:
                        avg.locator('input').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}", str(value))
                        assert expected in avg.locator('output').inner_text()
                    avg.get_by_role('button',name='重置').click()
                    check2=page.locator('[data-dslab="27"]')
                    check2.locator('input').first.check()
                    assert '1 / 9' in check2.locator('output').inner_text()
                    page.reload(wait_until='domcontentloaded')
                    check2.locator('input').first.wait_for()
                    assert check2.locator('input').first.is_checked()
                    check2.locator('input').first.uncheck()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.get_by_role('link',name='开始第二章分节诊断（已有题库）').click()
                    page.locator('[data-question-id="dsp-180-014"]').wait_for()
                    page.goto(base+'#course/new-energy-materials/nem-4-4/nem-electrolysis-comparison')
                    page.locator('#nem-electrolysis-comparison').wait_for()
                    assert page.locator('.nem-orr-figure svg').count()==3
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(base+'#course/new-energy-materials/nem-4-6/nem-orr-course')
                    orr=page.locator('[data-nem-orr]')
                    orr.locator('#nem-orr-stage-count').wait_for()
                    orr.locator('#nem-orr-orr-stage > *').first.wait_for(state='attached')
                    for stage,water in enumerate([0,0,1,1,2]):
                        if stage: orr.get_by_role('button',name='下一步').click()
                        assert orr.locator('#nem-orr-electrons').inner_text()==str(stage)
                        assert orr.locator('#nem-orr-protons').inner_text()==str(stage)
                        assert orr.locator('#nem-orr-water').inner_text()==str(water)
                        assert orr.locator('[data-product-water]').count()==water
                        assert orr.locator('#nem-orr-stage-formula .katex').count()==1
                    assert orr.get_by_role('button',name='下一步').is_disabled()
                    orr.get_by_role('button',name='上一步').click()
                    assert orr.locator('#nem-orr-electrons').inner_text()=='3'
                    orr.locator('input').evaluate("(el)=>{el.value=0;el.dispatchEvent(new Event('input',{bubbles:true}))}")
                    assert orr.get_by_role('button',name='上一步').is_disabled()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                checked.append('DSP chapter 2 and hydrogen homework: interactive models and native routes')
                for width in (1280,390,320):
                    page.set_viewport_size({'width':width,'height':850})
                    def move_dsp3(lab, selector, value):
                        lab.locator(selector).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
                    page.goto(dsp_base+'dsp-3-2/dsp-ch3-dfs-proof')
                    dfs=page.locator('[data-dslab="29"]')
                    dfs.locator('output svg').first.wait_for()
                    assert '时域平均功率 8.5' in dfs.locator('output').inner_text()
                    assert '频域系数平方和 8.5' in dfs.locator('output').inner_text()
                    move_dsp3(dfs,'#dsp-dfs-a',0)
                    assert '时域平均功率 4' in dfs.locator('output').inner_text()
                    dfs.get_by_role('button',name='重置').click()
                    assert '时域平均功率 8.5' in dfs.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-3-3/dsp-ch3-dft-grid')
                    grid=page.locator('[data-dslab="30"]')
                    grid.locator('output svg').wait_for()
                    assert '有符号频率 -100 Hz' in grid.locator('output').inner_text()
                    move_dsp3(grid,'#dsp-grid-k',4)
                    assert 'Nyquist格' in grid.locator('output').inner_text()
                    move_dsp3(grid,'#dsp-grid-N',7)
                    assert 'Nyquist格' not in grid.locator('output').inner_text()
                    grid.get_by_role('button',name='重置').click()
                    assert '有符号频率 -100 Hz' in grid.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-3-4/dsp-ch3-properties-complete')
                    fold=page.locator('[data-dslab="31"]')
                    fold.locator('output svg').wait_for()
                    assert '折回 [6, 6, 6]' in fold.locator('output').inner_text()
                    for n,v in [(4,'[4, 3, 6, 5]'),(5,'[1, 3, 6, 5, 3]'),(8,'[1, 3, 6, 5, 3, 0, 0, 0]')]:
                        move_dsp3(fold,'#dsp-fold-N',n)
                        assert '折回 '+v in fold.locator('output').inner_text()
                        assert '两种圆周算法相符：是' in fold.locator('output').inner_text()
                    fold.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-3-5/dsp-ch3-interpolation-kernel')
                    interp=page.locator('[data-dslab="32"]')
                    interp.locator('output svg').wait_for()
                    assert '主值序列 [6, 2, 3, 4]' in interp.locator('output').inner_text()
                    assert '复数误差幅值 10' in interp.locator('output').inner_text()
                    move_dsp3(interp,'#dsp-interp-w',.5)
                    assert '复数误差幅值 0' in interp.locator('output').inner_text()
                    move_dsp3(interp,'#dsp-interp-N',5)
                    move_dsp3(interp,'#dsp-interp-w',.25)
                    assert '复数误差幅值 0' in interp.locator('output').inner_text()
                    interp.get_by_role('button',name='重置').click()
                    assert '复数误差幅值 10' in interp.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-3-6/dsp-ch3-spectrum-method')
                    spec3=page.locator('[data-dslab="33"]')
                    spec3.locator('output svg').wait_for()
                    assert '真实记录时长 0.0625 s' in spec3.locator('output').inner_text()
                    assert '频点间距 16 Hz' in spec3.locator('output').inner_text()
                    # Green curve must be byte-identical when only zero-padding changes.
                    green=spec3.locator('output svg polyline').get_attribute('points')
                    move_dsp3(spec3,'#dsp-spec-pad',8)
                    assert '频点间距 2 Hz' in spec3.locator('output').inner_text()
                    assert spec3.locator('output svg polyline').get_attribute('points')==green
                    assert '理论主瓣首零点间距约 32 Hz' in spec3.locator('output').inner_text()
                    move_dsp3(spec3,'#dsp-spec-L',256)
                    assert '理论主瓣首零点间距约 8 Hz' in spec3.locator('output').inner_text()
                    move_dsp3(spec3,'#dsp-spec-window',1)
                    assert '理论主瓣首零点间距约 16 Hz' in spec3.locator('output').inner_text()
                    spec3.get_by_role('button',name='重置').click()
                    assert spec3.locator('output svg polyline').get_attribute('points')==green
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-3-1/dsp-ch3-diagnostic')
                    page.locator('#dsp-ch3-diagnostic').wait_for()
                    page.get_by_role('link',name='开始专项诊断',exact=True).click()
                    quiz3=page.locator('[data-question-id="dsp-ch3-depth-01"]')
                    quiz3.wait_for()
                    quiz3.locator('input[name=p-answer][value=b]').check()
                    quiz3.locator('[data-p-submit]').click()
                    quiz3.locator('[data-p-verdict=correct]').wait_for()
                checked.append('DSP Ch3: DFS, signed frequency, circular fold, interpolation and zero padding')
                for width in (1280,390,320):
                    page.set_viewport_size({'width':width,'height':850})
                    def move_dsp4(lab, selector, value):
                        lab.locator(selector).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
                    page.goto(dsp_base+'dsp-4-1/dsp-ch4-factorization')
                    counts=page.locator('[data-dslab="34"]')
                    counts.locator('output').wait_for()
                    assert '直接DFT：复乘 1,048,576' in counts.locator('output').inner_text()
                    assert '复乘 5,120' in counts.locator('output').inner_text()
                    move_dsp4(counts,'#dsp-fft-m',3)
                    assert '直接DFT：复乘 64' in counts.locator('output').inner_text()
                    assert '复乘 12' in counts.locator('output').inner_text()
                    counts.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-4-2/dsp-ch4-dit-algorithm')
                    stages=page.locator('[data-dslab="35"]')
                    stages.locator('output svg').wait_for()
                    assert '位倒序输入' in stages.locator('output').inner_text()
                    move_dsp4(stages,'#dsp-fft-stage',3)
                    assert '最终 X[0]=36，X[1]=-4 + j9.6569，X[4]=-4' in stages.locator('output').inner_text()
                    assert '最大复数误差 0' in stages.locator('output').inner_text()
                    move_dsp4(stages,'#dsp-fft-mode',1)
                    assert '输出频率位倒序' in stages.locator('output').inner_text()
                    assert '最大复数误差 0' in stages.locator('output').inner_text()
                    assert '最终 X[0]=36，X[1]=-4 + j9.6569，X[4]=-4' in stages.locator('output').inner_text()
                    stages.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-4-6/dsp-ch4-bit-reversal')
                    bit=page.locator('[data-dslab="36"]')
                    bit.locator('output svg').wait_for()
                    assert '011 → 110 = 倒序索引 6' in bit.locator('output').inner_text()
                    move_dsp4(bit,'#dsp-bit-m',4)
                    assert '0011 → 1100 = 倒序索引 12' in bit.locator('output').inner_text()
                    bit.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-4-8/dsp-ch4-czt-support')
                    czt=page.locator('[data-dslab="37"]')
                    czt.locator('output svg').wait_for()
                    assert '格距 1 Hz' in czt.locator('output').inner_text()
                    assert '循环卷积长度≥164' in czt.locator('output').inner_text()
                    assert '复数误差 0' in czt.locator('output').inner_text()
                    move_dsp4(czt,'#dsp-czt-M',11)
                    assert '格距 10 Hz' in czt.locator('output').inner_text()
                    assert '循环卷积长度≥74' in czt.locator('output').inner_text()
                    assert '复数误差 0' in czt.locator('output').inner_text()
                    czt.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-4-9/dsp-ch4-blocks-worked')
                    block4=page.locator('[data-dslab="38"]')
                    block4.locator('output table').wait_for()
                    assert '输入 [3, 4, 0, 0]' in block4.locator('output').inner_text()
                    move_dsp4(block4,'#dsp-block-step',3)
                    assert '完整核对 一致' in block4.locator('output').inner_text()
                    move_dsp4(block4,'#dsp-block-mode',1)
                    assert '尚未处理后续块' in block4.locator('output').inner_text()
                    move_dsp4(block4,'#dsp-block-step',4)
                    assert '完整核对 一致' in block4.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-4-1/dsp-ch4-diagnostic')
                    page.locator('#dsp-ch4-diagnostic').wait_for()
                    page.get_by_role('link',name='开始第四章诊断').click()
                    quiz4=page.locator('[data-question-id="dsp-ch4-depth-01"]')
                    quiz4.wait_for()
                    quiz4.locator('[data-p-value]').fill('2304')
                    quiz4.locator('[data-p-submit]').click()
                    quiz4.locator('[data-p-verdict=correct]').wait_for()
                    for lesson,anchor in [('dsp-4-3','dif-algorithm'),('dsp-4-4','comparison-proof'),('dsp-4-5','ifft-normalization'),('dsp-4-7','mixed-radix'),('dsp-4-10','complex-correlation')]:
                        page.goto(dsp_base+lesson+'/dsp-ch4-'+anchor)
                        page.locator('#dsp-ch4-'+anchor).wait_for()
                        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                checked.append('DSP Ch4: FFT comparison, bit reversal, CZT and block convolution')
                for width in (1280,390,320):
                    page.set_viewport_size({'width':width,'height':850})
                    def move_dsp5(lab, selector, value):
                        lab.locator(selector).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
                    page.goto(dsp_base+'dsp-5-2/dsp-ch5-structures-and-transpose')
                    iir=page.locator('[data-dslab="39"]')
                    iir.locator('output table').wait_for()
                    assert '三个结构最大输出差 0' in iir.locator('output').inner_text()
                    assert iir.locator('tbody tr').nth(1).locator('td').all_inner_texts()==['1','1.25','1.25','1.25']
                    move_dsp5(iir,'#dsp-iir-in',1)
                    assert '三个结构最大输出差 0' in iir.locator('output').inner_text()
                    move_dsp5(iir,'#dsp-iir-bits',2)
                    assert '步长 0.25' in iir.locator('output').inner_text()
                    iir.get_by_role('button',name='重置').click()
                    assert '三个结构最大输出差 0' in iir.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-5-3/dsp-ch5-fir-structures')
                    fir=page.locator('[data-dslab="40"]')
                    fir.locator('output svg').wait_for()
                    assert 'h[4]的递归值 0，最大差 0' in fir.locator('output').inner_text()
                    move_dsp5(fir,'#dsp-firs-r',1.02)
                    assert '精确抵消被破坏' in fir.locator('output').inner_text()
                    assert '最大差 0。' not in fir.locator('output').inner_text()
                    fir.get_by_role('button',name='重置').click()
                    assert '最大差 0' in fir.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-5-4/dsp-ch5-lattice-and-ladder')
                    lattice=page.locator('[data-dslab="41"]')
                    lattice.locator('output table').wait_for()
                    assert '1 + 0.36q + 0.2q²' in lattice.locator('output').inner_text()
                    assert 'v₀=0.827，v₁=0.41，v₂=0.25' in lattice.locator('output').inner_text()
                    assert '最大差 0' in lattice.locator('output').inner_text()
                    move_dsp5(lattice,'#dsp-lattice-k2',1.1)
                    assert '不满足全部反射系数' in lattice.locator('output').inner_text()
                    assert '最大差 0' in lattice.locator('output').inner_text()
                    lattice.get_by_role('button',name='重置').click()
                    assert '满足 |k₁|、|k₂|<1 稳定条件' in lattice.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-5-1/dsp-ch5-signal-flow-map')
                    page.locator('.dsp-structure-figure svg').wait_for()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-5-1/dsp-ch5-diagnostic')
                    page.locator('#dsp-ch5-diagnostic').wait_for()
                    page.get_by_role('link',name='开始第五章诊断').click()
                    quiz5d=page.locator('[data-question-id="dsp-ch5-depth-01"]')
                    quiz5d.wait_for()
                    quiz5d.locator('input[name=p-answer][value=b]').check()
                    quiz5d.locator('[data-p-submit]').click()
                    quiz5d.locator('[data-p-verdict=correct]').wait_for()
                checked.append('DSP Ch5: IIR structure equivalence, frequency sampling cancellation and ARMA lattice')
                for width in (1280,390,320):
                    page.set_viewport_size({'width':width,'height':850})
                    def move_dsp6(lab, selector, value):
                        lab.locator(selector).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
                    page.goto(dsp_base+'dsp-6-3/dsp-ch6-allpass-group-delay')
                    ap=page.locator('[data-dslab="42"]')
                    ap.locator('output svg').wait_for()
                    assert '|H|=1' in ap.locator('output').inner_text()
                    assert 'DC延迟 3，Nyquist延迟 0.3333' in ap.locator('output').inner_text()
                    move_dsp6(ap,'#dsp-ap-a',0)
                    assert '纯一拍延时' in ap.locator('output').inner_text()
                    assert 'DC延迟 1，Nyquist延迟 1' in ap.locator('output').inner_text()
                    ap.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-6-10/dsp-ch6-direct-substitution-table')
                    mapping6=page.locator('[data-dslab="43"]')
                    mapping6.locator('output svg').wait_for()
                    assert '带通；DC=0，Nyquist=0' in mapping6.locator('output').inner_text()
                    assert 'f(ω₁)=0.7071，f(ω₂)=0.7071' in mapping6.locator('output').inner_text()
                    move_dsp6(mapping6,'#dsp-map-type',3)
                    assert '带阻；DC=1，Nyquist=1' in mapping6.locator('output').inner_text()
                    assert '幅度=0。原型一阶，映射目标 2 阶' in mapping6.locator('output').inner_text()
                    move_dsp6(mapping6,'#dsp-map-type',0)
                    assert '低通；DC=1，Nyquist=0' in mapping6.locator('output').inner_text()
                    move_dsp6(mapping6,'#dsp-map-type',1)
                    assert '高通；DC=0，Nyquist=1' in mapping6.locator('output').inner_text()
                    mapping6.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-6-12/dsp-ch6-allpass-frequency-transform')
                    digital6=page.locator('[data-dslab="44"]')
                    digital6.locator('output svg').wait_for()
                    assert '代换 |q₀|=1' in digital6.locator('output').inner_text()
                    assert 'a=0.382' in digital6.locator('output').inner_text()
                    assert '目标边缘幅度 0.7071' in digital6.locator('output').inner_text()
                    move_dsp6(digital6,'#dsp-digid-type',0)
                    assert 'a=0' in digital6.locator('output').inner_text()
                    move_dsp6(digital6,'#dsp-digid-type',2)
                    assert '二阶全通' in digital6.locator('output').inner_text()
                    assert '目标边缘幅度 0.7071、0.7071' in digital6.locator('output').inner_text()
                    digital6.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    for lesson,anchor in [('dsp-6-1','types-and-realizability'),('dsp-6-2','specification-normalization'),('dsp-6-4','minimum-phase-decompose'),('dsp-6-5','prototype-detail'),('dsp-6-6','edge-selection'),('dsp-6-7','three-design-map'),('dsp-6-8','impulse-alias-detail'),('dsp-6-9','sos-verified'),('dsp-6-11','equivalence-example'),('dsp-6-13','third-route-example')]:
                        page.goto(dsp_base+lesson+'/dsp-ch6-'+anchor)
                        page.locator('#dsp-ch6-'+anchor).wait_for()
                        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-6-1/dsp-ch6-diagnostic')
                    page.locator('#dsp-ch6-diagnostic').wait_for()
                    page.get_by_role('link',name='开始第六章诊断').click()
                    quiz6d=page.locator('[data-question-id="dsp-ch6-depth-01"]')
                    quiz6d.wait_for()
                    quiz6d.locator('input[name=p-answer][value=c]').check()
                    quiz6d.locator('[data-p-submit]').click()
                    quiz6d.locator('[data-p-verdict=correct]').wait_for()
                checked.append('DSP Ch6: all-pass delay, four band mappings and digital all-pass edge checks')
                for width in (1280,390,320):
                    page.set_viewport_size({'width':width,'height':850})
                    def move_dsp7(lab, selector, value):
                        lab.locator(selector).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
                    page.goto(dsp_base+'dsp-7-2/dsp-ch7-type-boundary-proof')
                    parity=page.locator('[data-dslab="45"]')
                    parity.locator('output svg').wait_for()
                    assert 'Nyquist幅度 0' in parity.locator('output').inner_text()
                    move_dsp7(parity,'#dsp-fir-type',3)
                    assert 'DC幅度 0；Nyquist幅度 0' in parity.locator('output').inner_text()
                    move_dsp7(parity,'#dsp-fir-type',4)
                    assert 'DC幅度 0' in parity.locator('output').inner_text()
                    assert 'Nyquist幅度 0' not in parity.locator('output').inner_text()
                    parity.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-7-4/dsp-ch7-even-frequency-grid')
                    sampling7=page.locator('[data-dslab="46"]')
                    sampling7.locator('output svg').wait_for()
                    assert '最大对称误差 0' in sampling7.locator('output').inner_text()
                    assert 'Nyquist 0' in sampling7.locator('output').inner_text()
                    move_dsp7(sampling7,'#dsp-7-fs-transition',.5)
                    assert '指定格点幅度 [1, 1, 0.5, 0, 0.5, 1]' in sampling7.locator('output').inner_text()
                    assert '最大对称误差 0' in sampling7.locator('output').inner_text()
                    sampling7.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-7-5/dsp-ch7-optimization-numeric')
                    opt7=page.locator('[data-dslab="47"]')
                    opt7.locator('output table').wait_for()
                    assert 'N=41' in opt7.locator('output').inner_text()
                    assert '0.76232' in opt7.locator('output').inner_text()
                    move_dsp7(opt7,'#dsp-7-opt-N',0)
                    assert 'N=31' in opt7.locator('output').inner_text()
                    move_dsp7(opt7,'#dsp-7-opt-N',3)
                    assert 'N=81' in opt7.locator('output').inner_text()
                    opt7.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(dsp_base+'dsp-7-1/dsp-ch7-diagnostic')
                    page.locator('#dsp-ch7-diagnostic').wait_for()
                    page.get_by_role('link',name='开始第七章诊断').click()
                    quiz7d=page.locator('[data-question-id="dsp-ch7-depth-01"]')
                    quiz7d.wait_for()
                    quiz7d.locator('input[name=p-answer][value=a]').check()
                    quiz7d.locator('[data-p-submit]').click()
                    quiz7d.locator('[data-p-verdict=correct]').wait_for()
                    for lesson,anchor in [('dsp-7-3','window-verified-design'),('dsp-7-3-special','antisym-numeric'),('dsp-7-6','implementation-acceptance'),('dsp-7-review','completion-map')]:
                        page.goto(dsp_base+lesson+'/dsp-ch7-'+anchor)
                        page.locator('#dsp-ch7-'+anchor).wait_for()
                        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                checked.append('DSP Ch7: parity endpoints, even frequency sampling, verified FIR comparison')





                em_base = base+'#course/electrical-machines/'
                for width in (1280,390,320):
                    page.set_viewport_size({'width':width,'height':850})
                    page.goto(em_base+'book-4-2/em-ch4-double-layer')
                    winding=page.locator('[data-em-ch4="winding"]')
                    winding.locator('output svg').wait_for()
                    assert '上层槽 1（A+）→ 下层槽 6（A−）' in winding.locator('output').inner_text()
                    def move_ch4(lab, selector, value):
                        lab.locator(selector).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
                    move_ch4(winding,'#em-coil-i',24)
                    assert '上层槽 24（B−）→ 下层槽 5（B+）' in winding.locator('output').inner_text()
                    move_ch4(winding,'#em-coil-y',6)
                    assert '下层槽 6（B+）' in winding.locator('output').inner_text()
                    winding.get_by_role('button',name='重置').click()
                    assert '上层槽 1（A+）→ 下层槽 6（A−）' in winding.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-4-5/em-ch4-slot-harmonics')
                    harmonic=page.locator('[data-em-ch4="harmonic"]')
                    harmonic.locator('output svg').wait_for()
                    rows=harmonic.locator('tbody tr')
                    assert harmonic.locator('.table-wrap').evaluate('(el)=>el.scrollWidth <= el.clientWidth+1')
                    assert rows.nth(0).locator('td').all_inner_texts()==['0.9659','0.9577','0.9250']
                    assert rows.nth(3).locator('td').last.inner_text()==rows.nth(0).locator('td').last.inner_text()
                    assert rows.nth(4).locator('td').last.inner_text()==rows.nth(0).locator('td').last.inner_text()
                    move_ch4(harmonic,'#em-harm-y',12)
                    assert rows.nth(0).locator('td').first.inner_text()=='1.0000'
                    harmonic.get_by_role('button',name='重置').click()
                    assert rows.nth(0).locator('td').last.inner_text()=='0.9250'
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-4-9/em-ch4-average-torque')
                    torque=page.locator('[data-em-ch4="torque"]')
                    torque.locator('output svg').wait_for()
                    assert 'T/Tₘₐₓ=0.500' in torque.locator('output').inner_text()
                    for angle,expected in [(0,'0.000'),(-90,'-1.000'),(90,'1.000'),(180,'0.000')]:
                        move_ch4(torque,'#em-torque-angle',angle)
                        assert 'T/Tₘₐₓ='+expected in torque.locator('output').inner_text()
                    torque.get_by_role('button',name='重置').click()
                    assert 'T/Tₘₐₓ=0.500' in torque.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    for route,anchor in [('book-4-1','em-ch4-slot-star'),('book-4-3','em-ch4-single-layer'),('book-4-4','em-ch4-emf-derivation'),('book-4-6','em-ch4-single-mmf'),('mmf-sec47','em-ch4-sequence-mmf'),('book-4-8','em-ch4-main-leakage')]:
                        page.goto(em_base+route+'/'+anchor)
                        page.locator('#'+anchor).wait_for()
                        if route!='mmf-sec47': assert page.locator('.em-ch4-figure svg').count()>0
                        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'exam-ch4/em-ch4-diagnostic')
                    page.locator('#em-ch4-diagnostic').wait_for()
                    page.locator('#em-ch4-diagnostic ~ p a[href="#practice/electrical-machines/exam-ch4/em-ch4-depth-01"]').first.click()
                    quiz=page.locator('[data-question-id="em-ch4-depth-01"]')
                    quiz.wait_for()
                    quiz.locator('input[name=p-answer][value=c]').check()
                    quiz.locator('[data-p-submit]').click()
                    quiz.locator('[data-p-verdict=correct]').wait_for()
                checked.append('Electrical machines Ch4: winding pair, harmonic factors, torque reversal, native diagrams and question bank')
                for width in (1280,390,320):
                    page.set_viewport_size({'width':width,'height':850})
                    page.goto(em_base+'book-5-1/em-ch5-roadmap')
                    slip=page.locator('[data-em-ch5="slip"]')
                    slip.locator('output svg').wait_for()
                    assert 's=0.040' in slip.locator('output').inner_text()
                    assert 'f₂=2.00 Hz' in slip.locator('output').inner_text()
                    def change_ch5(lab,selector,v):
                        lab.locator(selector).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(v))
                    for speed,status in [(1500,'同步点'),(1560,'发电区'),(0,'静止（起动）'),(-300,'反接制动区')]:
                        change_ch5(slip,'#em5-n',speed)
                        assert status in slip.locator('output').inner_text()
                    slip.get_by_role('button',name='重置').click()
                    assert 's=0.040' in slip.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-5-4/em-ch5-power-chain')
                    power=page.locator('[data-em-ch5="power"]')
                    power.locator('output svg').wait_for()
                    assert '轴输出 8.632 kW' in power.locator('output').inner_text()
                    assert '转子铜耗 0.368 kW' in power.locator('output').inner_text()
                    change_ch5(power,'#em5-power-s',0.10)
                    assert '轴输出 8.080 kW' in power.locator('output').inner_text()
                    power.get_by_role('button',name='重置').click()
                    assert '效率 86.32%' in power.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-5-7/em-ch5-torque-slip')
                    torque5=page.locator('[data-em-ch5="torque"]')
                    torque5.locator('output svg').wait_for()
                    assert '峰值 164.47 N·m' in torque5.locator('output').inner_text()
                    assert 'sₘ=0.1236' in torque5.locator('output').inner_text()
                    change_ch5(torque5,'#em5-r',0.5)
                    assert 'sₘ=0.2472' in torque5.locator('output').inner_text()
                    assert '峰值 164.47 N·m' in torque5.locator('output').inner_text()
                    change_ch5(torque5,'#em5-v',160)
                    assert '峰值 105.26 N·m' in torque5.locator('output').inner_text()
                    change_ch5(torque5,'#em5-ts',0)
                    assert 'Tₑ=0.00 N·m' in torque5.locator('output').inner_text()
                    change_ch5(torque5,'#em5-ts',-.05)
                    assert 'Tₑ=-' in torque5.locator('output').inner_text()
                    torque5.get_by_role('button',name='重置').click()
                    assert '峰值 164.47 N·m' in torque5.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-5-8/em-ch5-work-characteristics')
                    eff=page.locator('[data-em-ch5="efficiency"]')
                    eff.locator('output svg').wait_for()
                    assert '效率 86.21%' in eff.locator('output').inner_text()
                    for p,eta in [(0,'0.00%'),(2.5,'83.33%'),(7.5,'85.23%')]:
                        change_ch5(eff,'#em5-eff-p',p)
                        assert '效率 '+eta in eff.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-5-10/em-ch5-speed-control')
                    vf=page.locator('[data-em-ch5="vf"]')
                    vf.locator('output svg').wait_for()
                    assert 'U_L=200 V' in vf.locator('output').inner_text()
                    change_ch5(vf,'#em5-vf-f',75)
                    assert '相对基频磁通 0.667' in vf.locator('output').inner_text()
                    assert '弱磁区' in vf.locator('output').inner_text()
                    vf.get_by_role('button',name='重置').click()
                    assert '同步转速 750 r/min' in vf.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    for lesson,anchor in [('book-5-2','field-reference'),('book-5-3','equivalent-derivation'),('book-5-5','cage-reduction'),('book-5-6','measure-parameters'),('book-5-9','starting'),('book-5-11','unbalance'),('book-5-12','single-phase'),('book-5-13','rotor-unbalance'),('book-5-14','open-rotor-phase'),('book-5-15','generating-braking'),('book-5-2','reverse-fed'),('book-5-3','exact-t-example'),('book-5-7','max-converted'),('book-5-8','undervoltage'),('book-5-10','pole-and-rheostat'),('book-5-12','dual-field-circuit')]:
                        page.goto(em_base+lesson+'/em-ch5-'+anchor)
                        page.locator('#em-ch5-'+anchor).wait_for()
                        if lesson in ['book-5-3','book-5-9','book-5-12']: assert page.locator('.em-ch5-figure svg').count()>0
                        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'exam-ch5/em-ch5-diagnostic')
                    page.locator('#em-ch5-diagnostic').wait_for()
                    page.get_by_role('link',name='开始第五章专项复测').click()
                    quiz5=page.locator('[data-question-id="em-ch5-depth-01"]')
                    quiz5.wait_for()
                    quiz5.locator('[data-p-value]').fill('-0.05')
                    quiz5.locator('[data-p-submit]').click()
                    quiz5.locator('[data-p-verdict=correct]').wait_for()
                checked.append('Electrical machines Ch5: signed slip, conserved power, torque peak, efficiency, V/f and numeric practice')
                for width in (1280,390,320):
                    page.set_viewport_size({'width':width,'height':850})
                    def change_ch6(lab,selector,v):
                        lab.locator(selector).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(v))
                    page.goto(em_base+'book-6-3/em-ch6-phasor-numeric')
                    ph=page.locator('[data-em-ch6="phasor"]')
                    ph.locator('output svg').wait_for()
                    assert '发电机' in ph.locator('output').inner_text()
                    assert 'E₀=' in ph.locator('output').inner_text()
                    change_ch6(ph,'#em6-I',0)
                    assert '|E₀|=1.000' in ph.locator('output').inner_text()
                    change_ch6(ph,'#em6-mode',1)
                    assert '电动机' in ph.locator('output').inner_text()
                    ph.get_by_role('button',name='重置').click()
                    assert '发电机' in ph.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-6-5/em-ch6-pq-derivation')
                    pq=page.locator('[data-em-ch6="pq"]')
                    pq.locator('output svg').wait_for()
                    assert 'P=0.903 p.u.' in pq.locator('output').inner_text()
                    assert 'Q=-0.103 p.u.' in pq.locator('output').inner_text()
                    change_ch6(pq,'#em6-xd',.8)
                    change_ch6(pq,'#em6-xq',.8)
                    assert 'P=0.812 p.u.' in pq.locator('output').inner_text() or 'P=0.813 p.u.' in pq.locator('output').inner_text()
                    assert 'Q=0.157 p.u.' in pq.locator('output').inner_text()
                    change_ch6(pq,'#em6-d',90)
                    assert '静态边界' in pq.locator('output').inner_text()
                    pq.get_by_role('button',name='重置').click()
                    assert 'P=0.903 p.u.' in pq.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-6-6/em-ch6-occ-scc')
                    occ=page.locator('[data-em-ch6="occ"]')
                    occ.locator('output svg').first.wait_for()
                    assert '饱和 X_s=1.990 Ω' in occ.locator('output').inner_text()
                    assert '不饱和 X_s=2.392 Ω' in occ.locator('output').inner_text()
                    change_ch6(occ,'#em6-if',1)
                    assert '饱和 X_s=2.392 Ω，不饱和 X_s=2.392 Ω' in occ.locator('output').inner_text()
                    occ.get_by_role('button',name='重置').click()
                    assert 'I_sc=100.0 A' in occ.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-6-8/em-ch6-external-regulation')
                    reg=page.locator('[data-em-ch6="regulation"]')
                    reg.locator('output svg').wait_for()
                    change_ch6(reg,'#em6-regi',0)
                    assert 'U=1.200 p.u.' in reg.locator('output').inner_text()
                    assert '所需 E₀=1.000' in reg.locator('output').inner_text()
                    reg.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-6-10/em-ch6-v-curve-calculation')
                    vcr=page.locator('[data-em-ch6="vcurve"]')
                    vcr.locator('output svg').wait_for()
                    assert '输入 Q=0.450 p.u.' in vcr.locator('output').inner_text()
                    assert 'I=0.750 p.u.' in vcr.locator('output').inner_text()
                    change_ch6(vcr,'#em6-v-e',1.5)
                    assert '向电网送无功' in vcr.locator('output').inner_text()
                    change_ch6(vcr,'#em6-v-p',.8)
                    change_ch6(vcr,'#em6-v-e',.5)
                    assert '无稳定小角同步解' in vcr.locator('output').inner_text()
                    vcr.get_by_role('button',name='重置').click()
                    assert 'I=0.750 p.u.' in vcr.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-6-12/em-ch6-short-circuit-envelope')
                    sc=page.locator('[data-em-ch6="short"]')
                    sc.locator('output svg').first.wait_for()
                    assert 'I_ac(0.10s)=2.636 p.u.' in sc.locator('output').inner_text()
                    change_ch6(sc,'#em6-short-t',0)
                    assert 'I_ac(0.00s)=5.000 p.u.' in sc.locator('output').inner_text()
                    change_ch6(sc,'#em6-short-angle',90)
                    assert 'I_dc(0)=-7.071 p.u.' in sc.locator('output').inner_text()
                    assert '瞬时初值=0.000' in sc.locator('output').inner_text()
                    sc.get_by_role('button',name='重置').click()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'book-6-13/em-ch6-reluctance-from-energy')
                    rel=page.locator('[data-em-ch6="reluctance"]')
                    rel.locator('output svg').wait_for()
                    assert 'T_e=9.00 N·m' in rel.locator('output').inner_text()
                    change_ch6(rel,'#em6-rel-a',-45)
                    assert 'T_e=-9.00 N·m' in rel.locator('output').inner_text()
                    change_ch6(rel,'#em6-rel-Lq',.1)
                    assert 'T_e=0.00 N·m' in rel.locator('output').inner_text()
                    rel.get_by_role('button',name='重置').click()
                    assert 'T_e=9.00 N·m' in rel.locator('output').inner_text()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    for lesson,anchor in [('book-6-1','construction-excitation'),('book-6-2','armature-axis'),('book-6-4','two-reaction-solve'),('book-6-5','resistive-pq'),('book-6-7','potier-construction'),('book-6-9','grid-sharing'),('book-6-11','sequence-faults')]:
                        page.goto(em_base+lesson+'/em-ch6-'+anchor)
                        page.locator('#em-ch6-'+anchor).wait_for()
                        if lesson in ['book-6-7','book-6-11']: assert page.locator('.em-ch6-figure svg').count()>0
                        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(em_base+'exam-ch6/em-ch6-diagnostic')
                    page.locator('#em-ch6-diagnostic').wait_for()
                    page.get_by_role('link',name='开始补充专项诊断').click()
                    quiz6=page.locator('[data-question-id="em-ch6-depth-01"]')
                    quiz6.wait_for()
                    quiz6.locator('input[name=p-answer][value=b]').check()
                    quiz6.locator('[data-p-submit]').click()
                    quiz6.locator('[data-p-verdict=correct]').wait_for()
                checked.append('Electrical machines Ch6: phasors, P/Q, OCC/SCC, regulation, V curve, short circuit and reluctance')



                page.set_viewport_size({'width': 1280, 'height': 900})
                page.goto(base + '#overview', wait_until='networkidle')
                # New universal search: works from any route without leaving it.
                # Search has one entry per layout: the sidebar (desktop), the slim rail (collapsed) or the ⋯ menu / topbar (phones).
                page.locator('#search-shortcut, [data-rail-search], #ln-top-search').locator('visible=true').first.click()
                universal = page.get_by_role('searchbox', name='全站搜索关键词')
                universal.fill('FFT')
                page.locator('#ln-search-results a').first.wait_for()
                assert page.url.endswith('#overview')
                page.get_by_label('搜索范围', exact=True).select_option('higher')
                page.get_by_label('搜索类型', exact=True).select_option('课程')
                page.locator('#ln-search-results a[href="#course/digital-signal-processing"]').wait_for()
                page.get_by_role('button', name='关闭搜索').click()
                assert page.locator('[data-library-group="控制与信号"]').count() == 1
                for width in (1280, 390, 320):
                    page.set_viewport_size({'width': width, 'height': 800})
                    page.goto(base + '#overview')
                    all_courses = page.locator('#course-list .course-link')
                    high_school_courses = page.locator('#course-list .course-link[href^="#course/hs-"]')
                    assert high_school_courses.count() == 9 and all_courses.count() > 9
                    page.get_by_role('button', name='高中', exact=True).click()
                    assert all_courses.count() == 9 and high_school_courses.count() == 9
                    assert page.get_by_role('link', name='教材与来源').is_visible()
                    if width <= 390:
                        page.locator('#sidebar-toggle').click()
                    group = page.locator('#sidebar-course-list > [data-library-group="高中"]')
                    assert page.locator('#sidebar-course-list > [data-library-group="电气工程"]').count() == 1
                    assert page.locator('[data-nav="highschool"]').count() == 0
                    if group.get_attribute('open') is None:
                        group.locator('summary').click()
                    group.get_by_role('link', name='英语', exact=True).click()
                    page.locator('ln-knowledge-map').wait_for()
                    page.locator('.back-link[href="#category/highschool"]').click()
                    assert page.get_by_role('button', name='高中', exact=True).get_attribute('aria-pressed') == 'true'
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.goto(base + '#highschool')
                    page.wait_for_url('**/#category/highschool')
                    page.goto(base + '#course/electrical-machines')
                    if width <= 390:
                        page.locator('#sidebar-toggle').click()
                    directory = page.locator('.ln-sidebar-directory')
                    assert directory.locator('details[open]').count() == 1
                    page.locator('[data-sidebar-mode="courses"]').click()
                    page.evaluate("location.hash = '#course/electrical-machines/dc-sec34'")
                    page.locator('#lesson-body[aria-busy=false][data-lesson-key$="/dc-sec34"]').wait_for()
                    if width <= 390:
                        page.locator('#sidebar-toggle').click()
                    assert page.locator('[data-sidebar-mode="courses"]').get_attribute('aria-pressed') == 'true'
                    page.locator('[data-sidebar-mode="directory"]').click()
                    current = directory.locator('[aria-current="page"]')
                    assert current.is_visible()
                    assert current.get_attribute('href').endswith('/dc-sec34')
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                page.set_viewport_size({'width': 1280, 'height': 900})
                page.goto(base + '#overview', wait_until='networkidle')
                search = page.get_by_role('searchbox', name='搜索课程或知识点')
                for width in (1280, 390, 320):
                    page.set_viewport_size({'width': width, 'height': 900})
                    search.fill('极零相消')
                    page.get_by_label('知识类型').select_option('公式')
                    result = page.get_by_role('link', name='公式 U.3.4.1', exact=False)
                    assert result.get_attribute('href') == '#course/automatic-control/ac-3-4/dominant-pole-response'
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), width
                    result.click()
                    page.locator('#dominant-pole-response.reference-target .equation-number').wait_for()
                    image = page.get_by_role('link', name='放大三项暂态贡献图').locator('img')
                    assert image.evaluate('img => img.getBoundingClientRect().width <= img.closest("figure").clientWidth')
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), width
                    page.locator('#dominant-pole-response [data-definition]').first.click()
                    page.locator('#definition-popover:popover-open').wait_for()
                    page.go_back()
                    assert search.input_value() == '极零相消'
                    page.get_by_label('知识类型').select_option('研究')
                    search.fill('GaN 动态导通电阻')
                    page.get_by_role('link', name='GaN 器件研究', exact=False).click()
                    page.locator('#gan-dynamic-ron.reference-target').wait_for()
                    page.go_back()
                    page.get_by_label('知识类型').select_option('习题')
                    search.fill('LC 低通 谐振电压增益')
                    page.get_by_role('link', name='计算 LC 低通的谐振电压增益', exact=False).click()
                    assert page.locator('[data-p-question]').input_value() == 'emc-lc-natural-frequency-gain'
                    page.locator('[data-p-value]').fill('6.02')
                    page.locator('[data-p-submit]').click()
                    assert '吻合' in page.locator('.practice-verdict').inner_text()
                    page.get_by_role('link', name='回查 · 5.2 反射式滤波器').click()
                    page.locator('#emc-lc-peaking.reference-target').wait_for()
                    page.goto(base + '#course/automatic-control/ac-5-1')
                    page.locator('#control-bode-reading').wait_for()
                    # Chapter 5 frequency lessons now sit between ac-5-1 and ac-5-6-9; walk the reading order.
                    for expected, marker in [('ac-5-3-1', '#acf-step'), ('ac-5-5-1', '#acf-types'),
                                             ('ac-5-5-2', '#acf-bode'), ('ac-5-6-8', '#acf-516'),
                                             ('ac-5-6-9', '#control-delay-budget')]:
                        next_section = page.locator('#reader-dock').get_by_role('link', name='下一节', exact=False)
                        assert next_section.get_attribute('href') == '#course/automatic-control/' + expected, (expected, next_section.get_attribute('href'))
                        next_section.click()
                        page.locator(marker).first.wait_for()
                    page.goto(base + '#course/automatic-control/ac-5-2')
                    page.locator('#lesson-body').get_by_role('link', name='从正弦测量到伯德图').wait_for()
                    page.goto(base + '#overview', wait_until='networkidle')
                page.set_viewport_size({'width': 1280, 'height': 900})
                page.goto(base + '#practice/automatic-control/ac-3-4')
                page.locator('[data-practice-mode="sources"]').click()
                source = page.locator('[data-source-id="mit-dynamics-2-004-ps6"]')
                assert source.get_by_role('link', name='原题').get_attribute('href').endswith('/ps6/')
                assert source.get_by_role('link', name='课程解答').get_attribute('href').endswith('/ps6soln/')
                # Cross-course network: real links, filter, reader anchor and return.
                for width in (1280, 390, 320):
                    page.set_viewport_size({'width': width, 'height': 900})
                    page.goto(base + '#knowledge', wait_until='networkidle')
                    page.locator('ln-knowledge-map .map-node').first.wait_for()
                    expected_nodes = page.evaluate('LN_CROSS_KNOWLEDGE_DATA.nodes.length')
                    assert page.locator('ln-knowledge-map .map-node').count() == expected_nodes
                    assert page.locator('ln-knowledge-map .map-edge-order').count() == 0
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                    page.locator('#cross-course-filter').select_option('power-semiconductors')
                    page.wait_for_url('**/#knowledge/power-semiconductors')
                    page.locator('ln-knowledge-map .map-node').first.wait_for()
                    expected_filtered = page.evaluate("LNCrossKnowledge.graphCourse('power-semiconductors').sections.length")
                    assert 0 < expected_filtered < expected_nodes
                    assert page.locator('ln-knowledge-map .map-node').count() == expected_filtered
                    page.locator('ln-knowledge-map .map-node[href*="cross-oxide-device"]').evaluate("el => { location.hash = el.getAttribute('href'); }")
                    body=page.locator('#lesson-body[data-lesson-key="power-semiconductors/vdmos-structure"][aria-busy=false]')
                    body.wait_for(timeout=30000)
                    body.locator('#cross-oxide-device').wait_for()
                    body.locator('#cross-link-oxide-device-oxide-emc').click()
                    target=page.locator('#lesson-body[data-lesson-key="electromagnetic-compatibility/emc-1-4"][aria-busy=false]')
                    target.wait_for(timeout=30000)
                    target.locator('#cross-oxide-emc').wait_for()
                    page.go_back()
                    body.wait_for(timeout=30000)
                    body.locator('#cross-oxide-device').wait_for()
                    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
                page.set_viewport_size({'width': 1280, 'height': 900})
                # All actual HTML courses are selected from source, including future merges.
                for path in sorted((ROOT / 'courses').glob('*/manifest.js')):
                    course = assignment(path)
                    readings = [s for s in course['sections'] if s.get('kind') == 'html']
                    if not readings:
                        continue
                    cid = course['id']
                    page.goto(base + '#course/' + cid + '/map', wait_until='networkidle')
                    assert page.locator('ln-knowledge-map').count() == 1, cid
                    # First and last readings exercise course bundles and lazy definition indexes.
                    for lesson in {s['id']: s for s in (readings[0], readings[-1])}.values():
                        page.goto(base + '#course/' + cid + '/' + lesson['id'], wait_until='networkidle')
                        body = page.locator('#lesson-body[data-lesson-key="' + cid + '/' + lesson['id'] + '"][aria-busy=false]')
                        body.wait_for(timeout=30000)
                        assert body.locator('h1.reader-section-title').inner_text().strip() == lesson['title'], (cid, lesson['id'])
                        assert not body.locator('p[role=alert]').count(), (cid, lesson['id'])
                        assert not body.locator('.katex-error').count(), (cid, lesson['id'])
                        checked.append(cid + '/' + lesson['id'])
                for route, title in [('resources', '实作与资料'), ('practice', '练习')]:
                    page.goto(base + '#' + route, wait_until='networkidle')
                    # Both catalogs are loaded relative to the repository path.
                    assert title in page.locator('main').inner_text(), route
                # References replace source files across affected readers and small viewports.
                affected = ['#course/electrical-machines/transformer-homework',
                            '#course/electrical-machines/transformer-quickref',
                            '#highschool/resources', '#course/hs-physics/physics-001',
                            '#course/hs-physics/physics-001-q15']
                evidence = ROOT / 'nov13-browser-artifacts'
                evidence.mkdir(exist_ok=True)
                for width in [1280, 390, 320]:
                    page.set_viewport_size({'width': width, 'height': 900})
                    for route in affected:
                        page.goto(base + route, wait_until='networkidle')
                        if route.startswith('#course/'):
                            page.locator('#lesson-body[aria-busy="false"]').wait_for()
                        assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'), (width, route)
                        assert not page.locator('img[src*="/originals/"]').count(), route
                        if route.endswith('physics-001-q15'):
                            assert page.locator('#figure-q15-caliper img').count() == 1
                            if width <= 390:
                                assert page.locator('.instrument-scroll').evaluate('e=>e.scrollWidth>e.clientWidth')
                            if width == 390:
                                page.locator('#figure-q15-caliper').screenshot(path=str(evidence / 'references-caliper-390.png'))
                        local_documents = page.locator('a[href]').evaluate_all(r"""nodes => nodes.map(a => new URL(a.href, location.href)).filter(u => u.origin === location.origin && /\.(pdf|xlsx?|docx?|pptx?|zip|7z|rar)$/i.test(u.pathname)).map(u => u.href)""")
                        assert not local_documents, (route, local_documents)
                        if width == 390 and route in ['#course/electrical-machines/transformer-quickref', '#highschool/resources', '#course/hs-physics/physics-001']:
                            page.screenshot(path=str(evidence / ('references-' + route.split('/')[-1] + '-390.png')), full_page=True)
                page.set_viewport_size({'width': 1280, 'height': 900})
                # Frequency-analysis migration: real lesson routes, controls and chart updates.
                for width in [1280, 390, 320]:
                    page.set_viewport_size({'width': width, 'height': 900})
                    for sid, lab_count in [('ac-5-3-1', 3), ('ac-5-5-1', 2), ('ac-5-5-2', 6), ('ac-5-6-8', 2)]:
                        page.goto(base + '#course/automatic-control/' + sid, wait_until='networkidle')
                        page.locator('[data-acfreq][data-mounted="true"]').first.wait_for(timeout=20000)
                        assert page.locator('[data-acfreq][data-mounted="true"]').count() == lab_count
                        assert page.locator('[data-acfreq] svg').count() >= lab_count
                        if sid != 'ac-5-5-2' or page.locator('[data-ac-tex]').count():
                            assert page.locator('[data-ac-tex] .katex').count() == page.locator('[data-ac-tex]').count()
                        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), (width, sid)
                        if sid == 'ac-5-3-1':
                            page.locator('[data-acfreq="step"] [data-v="w"]').evaluate('(e)=>{e.value=0;e.dispatchEvent(new Event("input",{bubbles:true}))}')
                            assert '1 rad/s' in page.locator('[data-acfreq="step"] [data-read="w"]').inner_text()
                            page.locator('[data-acfreq="error"] [data-set="one"]').click()
                            assert 'ω=1' in page.locator('[data-acfreq="error"] .acf-values').inner_text()
                        if sid == 'ac-5-5-1':
                            page.locator('[data-acfreq="types"] [data-v="n"]').select_option('3')
                            assert '−' in page.locator('[data-acfreq="types"] .acf-caption').inner_text() or page.locator('[data-acfreq="types"] svg').count() == 5
                            page.locator('[data-acfreq="fourth"] [data-set="real"]').click()
                            assert '-13.333' in page.locator('[data-acfreq="fourth"] .acf-values').inner_text()
                            page.locator('[data-acfreq="fourth"] [data-set="imag"]').click()
                            assert '5.962' in page.locator('[data-acfreq="fourth"] .acf-values').inner_text()
                        if sid == 'ac-5-5-2':
                            slider = page.locator('[data-acfreq="inversec"] [data-v="z"]')
                            slider.evaluate('(e)=>{e.value=0.5;e.dispatchEvent(new Event("input",{bubbles:true}))}')
                            assert '0.5' in page.locator('[data-acfreq="inversec"] [data-read="z"]').inner_text()
                            page.locator('[data-acfreq="inversec"] [data-set="reset"]').click()
                        if sid == 'ac-5-6-8':
                            page.locator('[data-acfreq="stability"] [data-set="m"]').click()
                            assert '临界稳定' in page.locator('[data-acfreq="stability"] .acf-values').inner_text()
                            page.locator('[data-acfreq="stability"] [data-set="u"]').click()
                            assert '不稳定' in page.locator('[data-acfreq="stability"] .acf-values').inner_text()
                            page.locator('[data-acfreq="margin"] [data-set="reset"]').click()
                            assert '45°' in page.locator('[data-acfreq="margin"] .acf-values').inner_text()
                        if width == 390:
                            page.locator('[data-acfreq]').last.screenshot(path=str(evidence / ('frequency-' + sid + '-390.png')))
                page.set_viewport_size({'width': 1280, 'height': 900})
                # Authored program downloads work at the /LN/ prefix. Source documents are external citations.
                for artifact in ['courses/robot-drive-engineering/files/c_foundations.c',
                                 'assets/practice/homework/reproduce.py']:
                    res = page.request.get(base + artifact)
                    assert res.ok, (artifact, res.status)
                    assert len(res.body()) > 100, artifact
                # Source-backed audit remains under the same Pages subdirectory.
                page.goto(base + 'audit/', wait_until='networkidle')
                page.locator('.audit-stat').first.wait_for(timeout=15000)
                assert page.locator('.audit-stat').count() == 4
                assert '接入与验收' in page.locator('main').inner_text()
                assert page.locator('option[value="hs-chinese"]').count()
                # A claim imported from README/PR-style documentation never counts as verification.
                page.evaluate("""() => localStorage.setItem('ln.audit.records.v1',
                    JSON.stringify([{id:'ac-3-5',courseId:'automatic-control',status:'已验证',
                      sourceKind:'文档声明',evidenceType:'文档描述',evidenceUrl:'https://example.org/plan',
                      revision:'89fde344661ea22751b1ff87880f9433087224eb'}]))""")
                page.reload(wait_until='networkidle')
                assert page.locator('.audit-stat').first.locator('strong').inner_text() == '0'
                page.evaluate("() => localStorage.removeItem('ln.audit.records.v1')")
                page.reload(wait_until='networkidle')
                page.screenshot(path=str(evidence / 'audit-1280.png'), full_page=True)
                page.locator('#audit-nav [data-view="catalog"]').click()
                assert page.locator('a[href*="/map"]').count(), 'knowledge map links must exist'
                page.locator('#audit-nav [data-view="skeleton"]').click()
                assert '骨架内容清单' in page.locator('h1').inner_text()
                page.locator('#audit-nav [data-view="edit"]').click()
                assert page.locator('#record-form select[name="id"] option').count() > 100
                page.locator('#record-form select[name="id"]').select_option('electrical-machines/transformer-sec27')
                assert page.locator('#record-form select[name="anchor"] option').count() > 1
                assert page.locator('#record-form select[name="impact"]').input_value() == '一般'
                assert page.locator('#record-form select[name="evidenceType"]').input_value() == '未提供'
                page.locator('#record-form select[name="anchor"]').select_option(index=1)
                page.locator('#record-form select[name="status"]').select_option('明确存在的问题')
                page.locator('#record-form textarea[name="actualContent"]').fill('Browser test fixture, not a course finding.')
                page.locator('#record-form textarea[name="reproduction"]').fill('Browser fixture: save then delete this local record.')
                page.locator('#record-form button[type="submit"]').click()
                assert page.evaluate("JSON.parse(localStorage.getItem('ln.audit.records.v1')).length") == 1
                page.locator('#audit-delete').click()
                assert page.evaluate("JSON.parse(localStorage.getItem('ln.audit.records.v1')).length") == 0
                assert page.locator('#record-form select[name="status"]').input_value() == '部分接入'
                page.set_viewport_size({'width': 390, 'height': 900})
                assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), 'audit viewport overflow'
                page.screenshot(path=str(evidence / 'audit-390.png'), full_page=True)
                page.set_viewport_size({'width': 1280, 'height': 900})
                assert not errors, errors
                assert not failures, failures
                assert not outside_prefix, outside_prefix
                browser.close()
        finally:
            server.shutdown()
            server.server_close()
    print(json.dumps({'base_path': '/LN/', 'readings': checked, 'ok': True}, ensure_ascii=False))


if __name__ == '__main__':
    main()
