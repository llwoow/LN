import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electrical-materials'
class EMAT4(unittest.TestCase):
 def test_numbers(self):
  js="global.window={};require("+json.dumps(str(D/'emat4-labs.js'))+");let c=window.LN_EMAT4_CALC;console.log(JSON.stringify([c.density(1e16,1e10),c.density(-1e16,1e10),c.density(0,1e10),c.hall(1e22,1,.1,.1),c.hall(1e22,1,.1,.2)]))"
  n,p,i,h,half=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(n['n']/1e16,1,places=9);self.assertAlmostEqual(n['p']/1e4,1,places=9)
  self.assertAlmostEqual(p['p']/1e16,1,places=9);self.assertAlmostEqual(p['n']/1e4,1,places=9)
  self.assertEqual(i['n'],1e10);self.assertEqual(i['p'],1e10)
  self.assertAlmostEqual(h,1e-3*.1/(1e22*1.602176634e-19*1e-4)*1000)
  self.assertAlmostEqual(half,h/2)
 def test_scope(self):
  o=json.loads((D/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'))
  group=[s for s in o['sections'] if '第4章' in s['group']]
  self.assertEqual(len(group),6);self.assertTrue(all(s['kind']=='html' for s in group))
  for s in group:
   h=json.loads((ROOT/s['src']).read_text().split(']=',1)[1].rstrip(';\n'))['html']
   if s['id']!='em-thermoelectric':self.assertIn('id="emat4-',h)
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('emat4-depth-')]
  self.assertEqual(len(q),10)
if __name__=='__main__':unittest.main()
