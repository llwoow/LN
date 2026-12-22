import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electromagnetic-compatibility'
class EMC2Depth(unittest.TestCase):
 def test_models(self):
  js="global.window={};require("+json.dumps(str(D/'model/emc2-depth.js'))+");let c=window.LN_EMC2_CALC;console.log(JSON.stringify([c.source(12,.5,3,12),c.source(12,0,3,12),c.phase(3,2,0),c.phase(3,2,90),c.transfer(10,2,10)]))"
  a,b,c,d,e=json.loads(subprocess.check_output(['node','-e',js],text=True));self.assertAlmostEqual(a,12*2.4/2.9);self.assertEqual(b,12);self.assertEqual(c['near'],1);self.assertEqual(c['far'],5);self.assertAlmostEqual(d['near'],math.sqrt(13));self.assertAlmostEqual(d['far'],math.sqrt(13));self.assertAlmostEqual(e,.2)
 def test_scope(self):
  for i in range(1,4):
   h=json.loads((D/'lessons'/f'emc-2-{i}.js').read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emc2-',h)
  q=[q for q in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if q['id'].startswith('emc2-depth-')]
  self.assertEqual(len(q),8)
