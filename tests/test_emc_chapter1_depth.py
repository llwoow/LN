import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electromagnetic-compatibility'
class EMC1Depth(unittest.TestCase):
 def test_models(self):
  js="global.window={};require("+json.dumps(str(D/'model/emc1-depth.js'))+");let c=window.LN_EMC1_CALC;console.log(JSON.stringify([c.mode(1,2000,1000),c.mode(1,1000,1000),c.db(1,2,50,200),c.noise(50,300,1e6),c.noise(50,300,1e5)]))"
  a,b,c,d,e=json.loads(subprocess.check_output(['node','-e',js],text=True));self.assertEqual(a['d'],1);self.assertEqual(a['c'],1.5);self.assertEqual(b['d'],0)
  self.assertAlmostEqual(c['v'],20*math.log10(2));self.assertEqual(c['p'],0);self.assertAlmostEqual(d,math.sqrt(4*1.380649e-23*300*50*1e6)*1e6);self.assertAlmostEqual(d/e,math.sqrt(10))
 def test_scope(self):
  for i in range(1,5):
   h=json.loads((D/'lessons'/f'emc-1-{i}.js').read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emc1-',h)
  q=[q for q in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if q['id'].startswith('emc1-depth-')]
  self.assertEqual(len(q),7)
