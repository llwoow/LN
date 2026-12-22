import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electrical-materials'
class EMAT6(unittest.TestCase):
 def test_numbers(self):
  js="global.window={};require("+json.dumps(str(D/'emat6-labs.js'))+");let c=window.LN_EMAT6_CALC;console.log(JSON.stringify([c.demag(1000,.01),c.demag(1000,.1),c.eddy(1,.5,1),c.eddy(2,.5,1),c.magnet(1.2,1.05)]))"
  a,b,e,f,m=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(a,1000/11);self.assertAlmostEqual(b,1000/101)
  self.assertEqual(e,.25);self.assertEqual(f,1)
  self.assertAlmostEqual(m['bh'],1.2**2/(4*4*math.pi*1e-7*1.05)/1000)
  self.assertEqual(m['b'],.6)
 def test_scope(self):
  o=json.loads((D/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'));g=[s for s in o['sections'] if '第6章' in s['group']]
  self.assertEqual(len(g),4);self.assertTrue(all(s['kind']=='html' for s in g))
  for s in g:
   h=json.loads((ROOT/s['src']).read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emat6-',h)
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('emat6-depth-')]
  self.assertEqual(len(q),8)
if __name__=='__main__':unittest.main()
