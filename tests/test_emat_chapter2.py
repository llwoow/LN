import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electrical-materials'
class EMAT2(unittest.TestCase):
 def test_numbers(self):
  js="global.window={};require("+json.dumps(str(D/'emat2-labs.js'))+");let c=window.LN_EMAT2_CALC;console.log(JSON.stringify([c.crystal(4,63.546,.3615,2,0,0),c.thermal(5,4,10,40),c.thermal(5,4,20,40),c.stress(100,20,50,1),c.stress(100,20,50,0)]))"
  a,b,c,d,e=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(a['rho'],4*.063546/(6.02214076e23*(.3615e-9)**3))
  self.assertAlmostEqual(a['d'],.3615/2);self.assertEqual(b['tau'],40)
  self.assertAlmostEqual(b['temp'],20*(1-math.exp(-1)));self.assertEqual(b['final'],c['final']);self.assertLess(c['temp'],b['temp'])
  self.assertEqual(d,-100);self.assertEqual(e,0)
 def test_scope(self):
  for i in range(1,6):
   h=json.loads((D/'lessons'/f'em-2-{i}.js').read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emat2-',h)
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('emat2-depth-')]
  self.assertEqual(len(q),8)
if __name__=='__main__':unittest.main()
