import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electromagnetic-compatibility'
class EMC4Depth(unittest.TestCase):
 def test_models(self):
  js="global.window={};require("+json.dumps(str(D/'model/emc4-depth.js'))+");let c=window.LN_EMC4_CALC;console.log(JSON.stringify([c.case(100000,.6,.015,1,.15),c.case(100000,.3,.015,1,.15)]))"
  a,b=json.loads(subprocess.check_output(['node','-e',js],text=True));self.assertAlmostEqual(a['a'],.131*.6*math.sqrt(15000));self.assertAlmostEqual(a['re'],321.7+10*math.log10(.15/(1e15*.015**2)));self.assertAlmostEqual(a['zw'],1/(2*math.pi*1e5*8.8541878128e-12*.015));self.assertAlmostEqual(a['b'],.579012333,places=6);self.assertAlmostEqual(a['se'],210.14459443,places=6);self.assertAlmostEqual(b['a'],a['a']/2)
 def test_scope(self):
  for i in range(1,6):
   h=json.loads((D/'lessons'/f'emc-4-{i}.js').read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emc4-',h)
  q=[q for q in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if q['id'].startswith('emc4-depth-')]
  self.assertEqual(len(q),8)
