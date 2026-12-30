from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading, json, sys, os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
SITE=ROOT/'dist' if '--dist' in sys.argv else ROOT
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(SITE)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_address[1])+'/'
errors=[];done=[]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,channel=os.environ.get("LN_BROWSER_CHANNEL") or None,args=['--no-sandbox'])
  for width,days in [(320,range(1,42)),(390,[1,8,17,24,31,40,41]),(1280,[1,8,17,24,31,40,41])]:
   ctx=browser.new_context(viewport={'width':width,'height':850},reduced_motion='reduce')
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(base+'#course/english/day-1',wait_until='domcontentloaded')
   for day in days:
    page.evaluate('(id)=>{location.hash="#course/english/day-"+id}',day)
    lesson=page.locator('#lesson-body[data-lesson-key="english/day-'+str(day)+'"][aria-busy=false]')
    lesson.wait_for(timeout=25000);page.evaluate('document.fonts.ready')
    assert len(set(lesson.locator('a[data-open-practice][data-practice-question]').evaluate_all('(els)=>els.map(e=>e.dataset.practiceQuestion)')))>=3,(width,day)
    assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),(width,day,page.evaluate('document.documentElement.scrollWidth'))
    if day in (17,24,40,41):
     summary=lesson.locator('.ln-source-reading details').first
     summary.wait_for();summary.locator('summary').click()
     assert summary.evaluate('(e)=>e.open'),(day,'card')
     assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),(width,day,'open-card')
    done.append((width,day)); print('READ',width,day,flush=True)
   # Verify real LN practice routes and scoring, correct option B in Day8 and C in Day41.
   for day,answer in [(8,'B'),(41,'C')]:
    page.evaluate('(id)=>{location.hash="#course/english/day-"+id}',day)
    lesson=page.locator('#lesson-body[data-lesson-key="english/day-'+str(day)+'"][aria-busy=false]')
    lesson.wait_for();lesson.locator('a[data-practice-question="english-day-'+str(day)+'-q1"]').click()
    panel=page.locator('main [data-practice-panel]')
    panel.locator('[data-question-id="english-day-'+str(day)+'-q1"]').wait_for()
    options=panel.locator('input[name="p-answer"]')
    print('CHOICE LABELS',day,options.count(),flush=True)
    # The shared practice UI shuffles option order; choose the stable source ID.
    panel.locator('input[name="p-answer"][value="'+answer+'"]').check()
    panel.locator('[data-p-submit]').click()
    assert '选择吻合' in panel.locator('.practice-verdict h3').inner_text()
    # open answer with self-assessment, no false automatic grammar verdict
    panel.locator('[data-p-question]').select_option('english-day-'+str(day)+'-q3')
    panel.locator('[data-question-id="english-day-'+str(day)+'-q3"]').wait_for()
    panel.locator('[data-p-reason]').fill('I would like to try again tomorrow.')
    panel.locator('[data-p-submit]').click()
    assert '逐项自评' in panel.locator('.practice-verdict h3').inner_text()
    print('PRACTICE',width,day,'single & open passed',flush=True)
   ctx.close()
  browser.close()
 assert not errors,errors
 print('PASS',len(done),'lesson route/layout checks; 12 real question interactions')
finally:server.shutdown()
