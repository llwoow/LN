from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time
root=Path(__file__).resolve().parents[1]/'dist'
assert (root/'index.html').exists(), 'build dist first'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root));Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}/#course/electrical-machines/'
routes=['book-4-1','book-4-2','book-4-4','book-4-5','book-4-6','mmf-sec47','exam-ch4','book-5-1','book-5-2','book-5-3','book-5-4','book-5-6','book-5-8','book-5-9','book-5-10','exam-ch5','book-6-1','book-6-2']
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':1280,'height':900})
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 for w in [1280,390,320]:
  pg.set_viewport_size({'width':w,'height':900})
  for route in (routes if w in [1280,390] else ['book-4-4','mmf-sec47','exam-ch4','book-5-3','book-5-4','exam-ch5','book-6-1','book-6-2']):
   pg.goto(base+route,wait_until='domcontentloaded')
   body=pg.locator(f'#lesson-body[data-lesson-key="electrical-machines/{route}"][aria-busy=false]')
   body.wait_for(timeout=30000); pg.evaluate('document.fonts.ready')
   target=body.locator('.machines-history-reading')
   if target.count():
    target.wait_for(); assert target.locator('.katex-error').count()==0,(route,'math error')
    assert '当前值不可用' not in target.inner_text(),route
    # Allow lazy scripts to finish initializing each reconstructed control.
    hosts=target.locator('[data-em-ch4],[data-em-ch5],[data-em-ch6]')
    for i in range(hosts.count()):
     loc=hosts.nth(i);loc.locator('output').wait_for(timeout=20000)
     if w==1280:
      quiz=loc.get_attribute('data-history-exam')
      if quiz:
       rows=json.loads(loc.get_attribute('data-history-questions'))
       assert len(rows) in [10,12]
       for j,row in enumerate(rows):
        loc.locator('fieldset').nth(j).locator(f'input[value="{row["answer"]}"]').check()
       loc.get_by_role('button',name='提交并批改').click();assert f'答对 {len(rows)}/{len(rows)} 题' in loc.locator('output').inner_text()
       loc.get_by_role('button',name='重做').click(); assert loc.locator('output').inner_text().startswith('已答 0/')
      else:
       controls=loc.locator('input[type=range]')
       for j in range(controls.count()):
        el=controls.nth(j);v=float(el.input_value());lo=float(el.get_attribute('min'));hi=float(el.get_attribute('max'));x=lo if v!=lo else hi
        el.evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));}',x)
        assert float(el.input_value())==x,route
        out=loc.locator('output').inner_text();assert not any(q in out for q in ['NaN','Infinity']),[route,out]
       reset=loc.locator('button').first
       if reset.count():reset.click()
    print(w,route,'math',target.locator('math').count(),'labs',hosts.count(),flush=True)
   else:print(w,route,'old+recovered diagrams',flush=True)
   assert not pg.evaluate('document.documentElement.scrollWidth > innerWidth'),[w,route,pg.evaluate('document.documentElement.scrollWidth')]
 assert not errors,errors
 b.close()
srv.shutdown()
print('BROWSER PASS')
