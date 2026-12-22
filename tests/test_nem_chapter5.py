import json,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'courses/new-energy-materials/lessons'
class NEM5(unittest.TestCase):
 def test_numbers(self):
  js="global.window={};require("+json.dumps(str(D/'nem-5-interactions.js'))+");let c=window.LN_NEM5_CALC;console.log(JSON.stringify([c.balance(1,160,.5,330),c.solid(100,.001,1,5),c.solid(50,.001,1,5),c.supercap(100,2.7,1.35,2,.02),c.flow(100,20),c.flow(200,20)]))"
  balance,solid,half,cap,flow,twice=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertEqual(balance['limit'],160)
  self.assertAlmostEqual(balance['np'],165/160)
  self.assertEqual(solid['total'],20)
  self.assertEqual(half['total'],15)
  self.assertAlmostEqual(cap['use'],273.375)
  self.assertAlmostEqual(cap['use']/cap['initial'],.75)
  self.assertAlmostEqual(cap['time'],67.5)
  self.assertAlmostEqual(cap['drop'],.04)
  self.assertEqual(flow['duration'],5);self.assertEqual(twice['duration'],10)
 def test_scope(self):
  for i in range(1,8):
   p=D/f'nem-5-{i}.js'
   s=json.loads(p.read_text().split(']=',1)[1].rstrip(';\n'))['html']
   self.assertIn('id="nem5-',s)
   if i in [2,3,4,6]:self.assertIn('data-nem5-lab',s)
   if i in [2,3,4]:self.assertIn('katex',s)
   if i==1:self.assertIn('化学电源的性能',s);self.assertIn('data-nem-discussion',s)
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('nem5-depth-')]
  self.assertEqual(len(q),11);self.assertEqual({s for x in q for s in x['sections']},{f'nem-5-{i}' for i in range(1,8)})
if __name__=='__main__':unittest.main()
