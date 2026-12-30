from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'dist'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root));Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/#course/'
errors=[];cnt=0;labs=0
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,args=['--no-sandbox']);p=b.new_page(viewport={'width':390,'height':900});p.on('pageerror',lambda e:errors.append(str(e)))
  for course in ['electrical-materials','power-semiconductors']:
   manifest=json.loads((root/'courses'/course/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'))
   routes=[s['id'] for s in manifest['sections'] if s.get('src') and (root/s['src']).exists() and 'data-history-block' in (root/s['src']).read_text()]
   assert len(routes)==(17 if course=='electrical-materials' else 4),(course,routes)
   for w,keys in [(390,routes),(320,routes),(1280,routes[:2])]:
    p.set_viewport_size({'width':w,'height':900})
    for key in keys:
     p.goto(base+course+'/'+key,wait_until='domcontentloaded')
     body=p.locator(f'#lesson-body[data-lesson-key="{course}/{key}"][aria-busy=false]');body.wait_for(timeout=30000)
     hist=body.locator('[data-history-block]');hist.first.wait_for()
     assert not hist.locator('.katex-error').count(),(course,key)
     assert not p.evaluate('document.documentElement.scrollWidth > innerWidth'),(course,key,w)
     for host in hist.locator('[data-mat8-lab]').all():
      host.locator('[data-result]').wait_for()
      p.wait_for_function('(e)=>e.dataset.mounted==="1"',arg=host.element_handle())
      for i in host.locator('input[type=range]').all():
       for attr in ['min','max']:
        v=i.get_attribute(attr)
        i.evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));}',v)
        assert not re.search('NaN|Infinity|undefined',host.locator('[data-result]').inner_text()),(key,v)
      for i in host.locator('input[type=radio]').all():
       i.check();assert i.is_checked()
       assert not re.search('NaN|Infinity|undefined',host.locator('[data-result]').inner_text()),(key,i.input_value())
      labs+=1
     print(course,w,key,hist.count(),flush=True);cnt+=1
  b.close()
 assert not errors,errors
 print('PASS',cnt,'route/viewport checks;',labs,'lab checks')
finally: server.shutdown()
