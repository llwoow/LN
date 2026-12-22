import json,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'courses/new-energy-materials/lessons'
class NEM4(unittest.TestCase):
 def test_numbers(self):
  p=D/'nem-4-interactions.js'
  js="global.window={};require("+json.dumps(str(p))+");let c=window.LN_NEM4_CALC;console.log(JSON.stringify([c.energy(1,.084),c.tafel(4,.1),c.electrolysis(1.9,95,50),c.fuelcell(0,.2),c.fuelcell(.8,.2),c.fuelcell(1.9,.4)]))"
  energy,tafel,electrolysis,oc,load,high=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(energy['volume'],11904.7619,places=3)
  self.assertAlmostEqual(energy['kWh'],120/3.6,places=6)
  self.assertEqual(tafel['eta'],180)
  self.assertAlmostEqual(electrolysis['w'],(2*96485.33212*1.9)/(.95*.002016*3.6e6),places=5)
  self.assertAlmostEqual(electrolysis['grams'],.95*50*3600*.002016/192970.66424*1000,places=5)
  self.assertAlmostEqual(oc['u'],237180/192970.66424,places=6)
  self.assertEqual(oc['p'],0)
  self.assertGreater(load['u'],high['u'])
  self.assertGreater(high['u'],0)
 def test_scope_and_preservation(self):
  for i in range(1,9):
   p=D/f'nem-4-{i}.js'
   s=json.loads(p.read_text().split(']=',1)[1].rstrip(';\n'))['html']
   self.assertIn('id="nem4-',s)
   if i in [1,2,4,6]:self.assertIn('data-nem4-lab=',s);self.assertIn('katex',s) if i!=1 else None
   if i==4:self.assertIn('nem-electrolysis-comparison',s);self.assertEqual(s.count('nem-orr-figure'),3)
   if i==6:self.assertIn('data-nem-orr',s);self.assertIn('nem-orr-course',s)
  b=json.loads((ROOT/'courses/practice/bank.json').read_text())
  q=[x for x in b['questions'] if x['id'].startswith('nem4-depth-')]
  self.assertEqual(len(q),10);self.assertEqual(len(set(x['id'] for x in q)),10)
  self.assertEqual({s for x in q for s in x['sections']},{f'nem-4-{i}' for i in range(1,9)})
 def test_independent_theory(self):
  self.assertAlmostEqual(6.048/111.69*1000,54.15,places=2)
  self.assertAlmostEqual(100*.75/1.481,50.64,places=2)
  self.assertAlmostEqual(120*.084,10.08)
  self.assertAlmostEqual(2*96485.33212*1.9/(.95*.002016*3.6e6),53.18,places=1)
if __name__=='__main__':unittest.main()
