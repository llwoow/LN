import json,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];D=ROOT/'courses/electrical-materials'
class EMAT1(unittest.TestCase):
 def test_numbers(self):
  js="global.window={};require("+json.dumps(str(D/'emat1-labs.js'))+");let c=window.LN_EMAT1_CALC;console.log(JSON.stringify([c(10,1000,2),c(10,100,2)]))"
  a,b=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertEqual(a['i'],10);self.assertEqual(a['loss'],200);self.assertEqual(a['source'],10200)
  self.assertEqual(b['loss'],20000);self.assertEqual(b['source'],30000)
 def test_scope(self):
  o=json.loads((D/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'));g=[s for s in o['sections'] if '第1章' in s['group']]
  self.assertEqual(len(g),3);self.assertTrue(all(s['kind']=='html' for s in g))
  for s in g:
   h=json.loads((ROOT/s['src']).read_text().split(']=',1)[1].rstrip(';\n'))['html'];self.assertIn('id="emat1-',h)
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('emat1-depth-')]
  self.assertEqual(len(q),5)
if __name__=='__main__':unittest.main()
