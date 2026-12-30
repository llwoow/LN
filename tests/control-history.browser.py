from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import threading
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_address[1]}/#course/automatic-control/'
pages=['ac-3-1','ac-3-3','ac-3-5','ac-3-6','ac-4-2-1','ac-4-2-2','ac-4-2-3','ac-4-2-4','ac-4-3-1','ac-5-1','ac-5-3-1','ac-5-5-2','ac-5-6','ac-5-7','ac-5-8','ac-6-1']
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for w in [1280,390,320]:
  page=b.new_page(viewport={'width':w,'height':840})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for name in pages:
   page.goto(base+name,wait_until='domcontentloaded');main=page.locator('#lesson-body[data-lesson-key="automatic-control/'+name+'"][aria-busy=false] .ac-history-reading');main.wait_for(timeout=30000)
   page.wait_for_function("document.querySelectorAll('[data-ac-history]:not([data-ac-history-mounted])').length === 0 && document.querySelectorAll('[data-ac-history-quiz]:not([data-ac-quiz-ready])').length===0",timeout=30000)
   page.evaluate('document.fonts.ready')
   controls=main.locator('[data-ac-history]')
   for c in controls.all():
    out=c.locator('output').inner_text();assert out and not any(x in out for x in ('NaN','Infinity')), (name,out)
    inputs=c.locator('input[type=range], select')
    for inp in inputs.all():
     inp.evaluate("""el=>{if(el.tagName==='SELECT'){el.selectedIndex=el.options.length-1;el.dispatchEvent(new Event('change',{bubbles:true}));}else{el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}));}}""")
     v=c.locator('output').inner_text();assert 'NaN' not in v and 'Infinity' not in v,(name,v)
     inp.evaluate("""el=>{if(el.tagName==='SELECT'){el.selectedIndex=0;el.dispatchEvent(new Event('change',{bubbles:true}));}else{el.value=el.min;el.dispatchEvent(new Event('input',{bubbles:true}));}}""")
     assert 'NaN' not in c.locator('output').inner_text() and 'NaN' not in c.inner_html(),name
    c.locator('[data-reset]').click();assert c.locator('output').inner_text(),name
   for q in main.locator('[data-ac-history-quiz]').all():
    q.locator('input[value=A]').check();q.locator('[data-quiz-submit]').click();assert '正确。' in q.locator('output').inner_text()
    q.locator('[data-quiz-reset]').click();q.locator('input[value=B]').check();q.locator('[data-quiz-submit]').click();assert '错误' in q.locator('output').inner_text()
    q.locator('[data-quiz-reset]').click()
   overflow=page.evaluate('document.documentElement.scrollWidth>innerWidth')
   print(w,name,'controls',controls.count(),'overflow',overflow,'errors',errors[-1:] if errors else [],flush=True)
   if overflow:
    print(page.evaluate("""()=>Array.from(document.querySelectorAll('body *')).filter(x=>x.getBoundingClientRect().right>innerWidth+3&&x.clientWidth>0).slice(0,8).map(x=>[x.tagName,x.className?.baseVal||x.className,x.getBoundingClientRect().right])"""),flush=True)
   assert not overflow,(w,name)
  assert not errors,errors
  page.close()
 b.close()
server.shutdown()
