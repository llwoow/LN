from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
import threading, re,json,sys,time
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
if "--dist" in sys.argv:root=root/"dist"
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_address[1])+'/#course/new-energy-materials/'
targets=['nem-1-4','nem-2-6','nem-3-1','nem-3-2','nem-3-3','nem-3-9','nem-4-1','nem-4-2','nem-4-5','nem-4-8','nem-5-1','nem-5-2','nem-5-3','nem-6-1']
report=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1280,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 for width in [1280,390,320]:
  page.set_viewport_size({'width':width,'height':900})
  for k in targets:
   page.goto(base+k,wait_until='domcontentloaded')
   body=page.locator('#lesson-body')
   hist=body.locator('.nem-history-reading')
   hist.wait_for(state='attached',timeout=20000)
   # wait until JS mounted, verify each parameterized lab responds to endpoints and reset
   hmodels=hist.locator('[data-nem4-lab]')
   ranges=0;mode_tests=0
   for i in range(hmodels.count()):
    x=hmodels.nth(i)
    x.locator('output').wait_for(state='attached',timeout=6000)
    assert x.locator('output').inner_text().strip(),(k,width)
    assert not re.search('NaN|Infinity|undefined',x.locator('output').inner_text()),(k,width)
    for inp in x.locator('input[type=range]').all():
     for value in [inp.get_attribute('min'),inp.get_attribute('max')]:
      inp.evaluate('(x,v)=>{x.value=v;x.dispatchEvent(new Event("input",{bubbles:true}));}',value)
      assert not re.search('NaN|Infinity|undefined',x.locator('output').inner_text()),(k,width,value)
      ranges+=1
    x.locator('[data-reset]').click()
   for fc in hist.locator('[data-nem-history-fuelcell]').all():
    fc.locator('[data-fc]').first.wait_for()
    for b in fc.locator('[data-fc]').all():
     b.click();assert b.get_attribute('aria-pressed')=='true'
     assert '阳极氧化反应' in fc.locator('output').inner_text()
     mode_tests+=1
   # Old reused labs also function and can be changed, independently of original old sections.
   for x in hist.locator('[data-nem-discussion], [data-nem-lab]').all():
    for inp in x.locator('input[type=range]').all():
     old=inp.input_value();value=inp.get_attribute('min')
     inp.evaluate('(x,v)=>{x.value=v;x.dispatchEvent(new Event("input",{bubbles:true}));}',value)
     inp.evaluate('(x,v)=>{x.value=v;x.dispatchEvent(new Event("input",{bubbles:true}));}',old)
     ranges+=2
    for b in x.locator('[data-mode], [data-nem-r]').all():
     b.click();mode_tests+=1
   assert not re.search(r'原公式待核|当前值不可用|LNHIST',hist.inner_text()),(k,width)
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(k,width,page.evaluate('document.documentElement.scrollWidth'))
   row=dict(page=k,width=width,blocks=hist.locator('.nem-history-original').count(),math=hist.locator('annotation').count(),range_boundary_checks=ranges,mode_checks=mode_tests)
   report.append(row);print(row,flush=True)
 browser.close()
 assert not errors,errors
server.shutdown()

print('PASS',len(report),'routes',sum(x['range_boundary_checks']for x in report),'range boundaries',sum(x['mode_checks']for x in report),'mode checks')
