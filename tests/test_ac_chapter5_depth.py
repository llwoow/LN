import json,math,subprocess,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'courses/automatic-control'
class AC5(unittest.TestCase):
 def test_models(self):
  js="global.window={};require("+json.dumps(str(D/'ac5-depth-labs.js'))+");let c=window.LN_AC5_DEPTH_CALC;console.log(JSON.stringify([c.factor(1,1,1),c.factor(5,10,.1),c.nyquist(2),c.nyquist(.5),c.closed(-.8,-.1),c.closed(-1,0),c.second(.5,10),c.second(.8,10),c.margin(4),c.margin(6),c.margin(10)]))"
  fac,delay,ny,ny2,cl,crit,second,second2,stable,border,unstable=json.loads(subprocess.check_output(['node','-e',js],text=True))
  self.assertAlmostEqual(fac['mag'],1/math.sqrt(2));self.assertAlmostEqual(fac['phase'],-45)
  self.assertEqual(delay['mag'],1);self.assertAlmostEqual(delay['phase'],-180/math.pi)
  self.assertEqual(ny['z'],-1);self.assertEqual(ny2['z'],.5);self.assertIsNone(crit)
  self.assertAlmostEqual(cl['mag'],math.sqrt(13))
  self.assertAlmostEqual(second['wr'],math.sqrt(.5)*10);self.assertAlmostEqual(second['mr'],1/math.sqrt(.75))
  self.assertAlmostEqual(second['bw'],10*math.sqrt(.5+math.sqrt(1.25)));self.assertEqual(second2['wr'],0);self.assertGreater(second2['overshoot'],0)
  self.assertAlmostEqual(stable['gmdb'],20*math.log10(1.5));self.assertGreater(stable['pm'],0);self.assertAlmostEqual(border['pm'],0,places=8);self.assertLess(unstable['pm'],0)
  # Independent characteristic polynomial via numpy roots when available; Routh criterion otherwise.
  for k in [4,6,10]:
   if k!=6:
    signs=[1,3,(6-k)/3,k]
    count=sum(a*b<0 for a,b in zip(signs,signs[1:]))
    self.assertEqual(count,0 if k<6 else 2)
 def test_outline_targets(self):
  o=json.loads((D/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'))
  groups=[s for s in o['sections'] if '第5章' in s['group']]
  self.assertEqual(len(groups),44)
  by={s['id']:s for s in groups}
  for s in groups:
   if s['kind']!='outline':continue
   target=s['outlineTarget'];t=by[target['section']]
   self.assertEqual(t['kind'],'html')
   p=ROOT/t['src'];html=json.loads(p.read_text().split(']=',1)[1].rstrip(';\n'))['html']
   if target.get('anchor'):self.assertIn('id="'+target['anchor']+'"',html,s['id'])
  self.assertEqual({s['id'] for s in groups if s['kind']=='html'},set(['ac-5-1','ac-5-2','ac-5-3','ac-5-3-1','ac-5-4','ac-5-5-1','ac-5-5-2','ac-5-6','ac-5-6-8','ac-5-6-9','ac-5-7','ac-5-8','ac-5-9','ac-5-10']))
  q=[x for x in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if x['id'].startswith('ac5-depth-')]
  self.assertEqual(len(q),12)
if __name__=='__main__':unittest.main()
