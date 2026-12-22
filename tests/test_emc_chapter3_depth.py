import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electromagnetic-compatibility'
class EMC3Depth(unittest.TestCase):
 def test_models(self):
  js="global.window={};require("+json.dumps(str(D/'model/emc3-depth.js'))+");let c=window.LN_EMC3_CALC;console.log(JSON.stringify([c.chain([10,10,10],[10,20,100]),c.iso(1000,20,10000,1),c.iso(1000000,20,10000,1),c.cmrr(100,80)]))"
  a,b,c,d=json.loads(subprocess.check_output(['node','-e',js],text=True))
  for x,y in zip(a['chain'],[1.3,2.5,3.5]):self.assertAlmostEqual(x,y)
  for x,y in zip(a['star'],[.1,.2,1]):self.assertAlmostEqual(x,y)
  for f,actual in [(1000,b),(1e6,c)]:
   q=2*math.pi*f*20e-12*1e4;self.assertAlmostEqual(actual,1000*q/math.sqrt(1+q*q))
  self.assertEqual(d,10)
 def test_scope(self):
  for i in range(1,5):
   h=json.loads((D/'lessons'/f'emc-3-{i}.js').read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emc3-',h)
  q=[q for q in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if q['id'].startswith('emc3-depth-')]
  self.assertEqual(len(q),8)
