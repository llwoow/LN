import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'courses/automatic-control'
class AC6(unittest.TestCase):
 def test_models(self):
  js="global.window={};require("+json.dumps(str(D/'ac6-depth-labs.js'))+");let c=window.LN_AC6_DEPTH_CALC;console.log(JSON.stringify([c.lead(.2,10),c.lag(5,10),c.feedback(.5),c.feedback(0)]))"
  lead,lag,fb,fb0=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(lead['w'],4.676138283492592);self.assertAlmostEqual(lead['t'],.4781868802711451)
  self.assertAlmostEqual(lead['pm'],53.88129298121834);self.assertAlmostEqual(lag['w'],.7904929903783576);self.assertAlmostEqual(lag['pm'],45.91337867313891)
  self.assertEqual(lag['ess'],.2);self.assertEqual(fb['xi'],.75);self.assertEqual(fb0['xi'],.25)
  self.assertLess(fb['overshoot'],fb0['overshoot'])
  # independently evaluate the exact frequency response and cubic stability
  w=lead['w'];t=lead['t'];s=1j*w;L=10/(s*(s+1))*(1+t*s)/(1+.2*t*s)
  self.assertAlmostEqual(abs(L),1,places=7)
  a,b,c,d=.2*t,1+.2*t,1+10*t,10
  self.assertGreater(b*c-a*d,0)
 def test_curriculum(self):
  o=json.loads((D/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'))
  groups=[s for s in o['sections'] if '第6章' in s['group']];self.assertEqual(len(groups),24)
  by={s['id']:s for s in groups}
  for s in groups:
   if s['kind']!='outline':continue
   t=s['outlineTarget'];p=ROOT/by[t['section']]['src']
   h=json.loads(p.read_text().split(']=',1)[1].rstrip(';\n'))['html']
   self.assertIn('id="'+t['anchor']+'"',h,s['id'])
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('ac6-depth-')]
  self.assertEqual(len(q),10)
if __name__=='__main__':unittest.main()
