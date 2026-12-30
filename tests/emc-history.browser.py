from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'dist'
def read(p):return json.loads(re.search(r'\]=\s*({.*});\s*$',p.read_text(),re.S)[1])
course='electromagnetic-compatibility'
m=json.loads((root/'courses'/course/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'))
routes=[s['id'] for s in m['sections'] if s.get('src') and (root/s['src']).exists() and 'emc-history-reading' in (root/s['src']).read_text()]
assert len(routes)==37, routes
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/#course/{course}/'
checked=0;labs=0;errors=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':390,'height':900})
  page.on('pageerror',lambda e:errors.append(str(e)))
  representative=['emc-1-history-review','emc-4-4','emc-5-2','emc-5-history-review','emc-6-3','emc-7-3','emc-8-1','emc-9-4','emc-10-review']
  for w,keys in [(390,routes),(320,representative),(1280,representative)]:
   page.set_viewport_size({'width':w,'height':900})
   for key in keys:
    page.goto(base+key,wait_until='domcontentloaded')
    body=page.locator(f'#lesson-body[data-lesson-key="{course}/{key}"][aria-busy=false]');body.wait_for(timeout=45000)
    hist=body.locator('.emc-history-reading');hist.wait_for(timeout=25000)
    assert hist.locator('[data-history-block]').count()>0,key
    assert not hist.locator('.katex-error').count(),key
    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'),(key,w,page.evaluate('document.documentElement.scrollWidth'))
    for host in hist.locator('[data-emc-lab]').all():
     host.locator('.emc-lab-result').wait_for(timeout=15000)
     for inp in host.locator('input[type=range]').all():
      v=inp.get_attribute('min');inp.evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));}',v);assert not re.search(r'NaN|Infinity|未定义',host.locator('.emc-lab-result').inner_text()),(key,v)
      v=inp.get_attribute('max');inp.evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));}',v);assert not re.search(r'NaN|Infinity|未定义',host.locator('.emc-lab-result').inner_text()),(key,v)
     for item in host.locator('button[role=radio]').all():
      item.click();assert item.get_attribute('aria-checked')=='true'
     reset=host.get_by_role('button',name='恢复初始参数')
     if reset.count():reset.click()
     labs+=1
    checked+=1;print(w,key,hist.locator('annotation').count(),flush=True)
  b.close()
 assert not errors,errors
 print('EMC historical reader:',checked,'route/viewport checks;',labs,'live lab checks')
finally:server.shutdown()
