import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electrical-materials'
class EMAT7(unittest.TestCase):
 def test_numbers(self):
  js="global.window={};require("+json.dumps(str(D/'emat7-labs.js'))+");let c=window.LN_EMAT7_CALC;console.log(JSON.stringify([c.dielectric(4,100),c.dielectric(20,40),c.seriescap(200,200),c.seriescap(200,100)]))"
  a,b,c,d=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(a,.5*8.8541878128e-12*4*1e16/1e6)
  self.assertLess(b,a);self.assertEqual(c,100);self.assertAlmostEqual(d,200/3)
 def test_scope(self):
  o=json.loads((D/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'));g=[s for s in o['sections'] if '第7章' in s['group']]
  self.assertEqual(len(g),4);self.assertTrue(all(s['kind']=='html' for s in g))
  for s in g:
   h=json.loads((ROOT/s['src']).read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emat7-',h)
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('emat7-depth-')]
  self.assertEqual(len(q),8)
if __name__=='__main__':unittest.main()
