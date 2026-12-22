import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electrical-materials'
class EMAT3(unittest.TestCase):
 def test_numbers(self):
  js="global.window={};require("+json.dumps(str(D/'emat3-labs.js'))+");let c=window.LN_EMAT3_CALC;console.log(JSON.stringify([c.pcb(4,1,.1,100),c.pcb(4,1,.2,100),c.mix(2,10,.5),c.mix(4,4,.25)]))"
  p,half,mix,eq=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(p['c'],35.4167512512);self.assertAlmostEqual(p['x'],1/(2*math.pi*100e6*35.4167512512e-12))
  self.assertAlmostEqual(half['c'],p['c']/2);self.assertAlmostEqual(half['x'],2*p['x'])
  self.assertAlmostEqual(mix['series'],10/3);self.assertEqual(mix['parallel'],6);self.assertEqual(mix['ratio'],5)
  self.assertEqual(eq['series'],4);self.assertEqual(eq['parallel'],4);self.assertEqual(eq['ratio'],1)
 def test_scope(self):
  o=json.loads((D/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'))
  group=[s for s in o['sections'] if '第3章' in s['group']]
  self.assertEqual(len(group),4);self.assertTrue(all(s['kind']=='html' for s in group))
  for s in group:
   h=json.loads((ROOT/s['src']).read_text().split(']=',1)[1].rstrip(';\n'))['html']
   self.assertIn('id="emat3-',h)
   if s['id']=='em-3-1':self.assertIn('0.6283',h)
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('emat3-depth-')]
  self.assertEqual(len(q),10)
if __name__=='__main__':unittest.main()
