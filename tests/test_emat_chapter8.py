import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electrical-materials'
class EMAT8(unittest.TestCase):
 def test_values(self):
  js="global.window={};require("+json.dumps(str(D/'emat8-labs.js'))+");let c=window.LN_EMAT8_CALC;console.log(JSON.stringify([c.peak(.4,.2,60),c.peak(.2,.2,60),c.dsc(4,20,10,10)]))"
  a,b,c=json.loads(subprocess.check_output(['node','-e',js],text=True));self.assertAlmostEqual(a,.9*.154/(math.sqrt(.12)*math.pi/180*math.cos(math.pi/6)));self.assertIsNone(b)
  self.assertEqual(c['t'],120);self.assertAlmostEqual(c['q'],.48);self.assertAlmostEqual(c['h'],48)
 def test_scope(self):
  for i in range(1,8):
   h=json.loads((D/'lessons'/f'em-8-{i}.js').read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emat8-',h)
  q=[q for q in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if q['id'].startswith('emat8-depth-')]
  self.assertEqual(len(q),8)
