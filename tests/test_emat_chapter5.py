import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electrical-materials'
class EMAT5(unittest.TestCase):
 def test_numbers(self):
  js="global.window={};require("+json.dumps(str(D/'emat5-labs.js'))+");let c=window.LN_EMAT5_CALC;console.log(JSON.stringify([c.wire(20,10,30),c.wire(20,10,15)]))"
  d,h=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(d['cu'],.03448);self.assertAlmostEqual(d['al'],.05656)
  self.assertAlmostEqual(d['equalArea'],10*2.828/1.724)
  self.assertAlmostEqual(d['massRatio'],2.828/1.724*2.7/8.89)
  self.assertAlmostEqual(d['cuP'],.03448*30**2)
  self.assertAlmostEqual(h['cuP'],d['cuP']/4)
 def test_scope(self):
  o=json.loads((D/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'))
  group=[s for s in o['sections'] if '第5章' in s['group']]
  self.assertEqual(len(group),4);self.assertTrue(all(s['kind']=='html' for s in group))
  for s in group:
   h=json.loads((ROOT/s['src']).read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emat5-',h)
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('emat5-depth-')]
  self.assertEqual(len(q),8)
if __name__=='__main__':unittest.main()
