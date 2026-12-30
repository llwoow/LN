import json,re,unittest,html
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];BASE=ROOT/'courses/digital-signal-processing'
def lesson(id):return json.loads((BASE/'lessons'/f'{id}.js').read_text().split(']=',1)[1].rstrip(';\n'))['html']
class History123(unittest.TestCase):
 def test_routes_and_source_blocks(self):
  man=json.loads((BASE/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'));ids=[x['id'] for x in man['sections']]
  for ch,n in [(1,4),(2,4),(3,6)]:
   self.assertEqual(ids.index(f'dsp-{ch}-review'),ids.index(f'dsp-{ch}-{n}')+1)
   for id in [f'dsp-{ch}-{i}' for i in range(1,n+1)]+[f'dsp-{ch}-review']:
    body=lesson(id);self.assertIn(f'#course/digital-signal-processing/dsp-{ch}-review',body)
    if 'dsp-history-original' in body:
     self.assertNotRegex(body,r'当前值不可用|当前所选项不可用|LNHIST(?:MATH)?TOKEN|chatgpt\.com/c/')
     self.assertNotIn('katex-error',body)
  for id in ['dsp-1-1','dsp-1-2','dsp-1-3','dsp-1-4','dsp-2-1','dsp-2-4','dsp-3-1','dsp-3-3']:
   self.assertIn('此前 LN 正文及补充讲解（保留）',lesson(id))
 def test_original_quiz_questions_and_keys(self):
  expected={'112efd8c':(10,100),'c7972bdf':(6,60),'82d092fa':(3,30),'c149ae43':(10,100),'f6e3e2da':(10,20)};seen={}
  for id in ['dsp-1-review','dsp-3-review']:
   for data,key in re.findall(r'data-dsp-history-quiz="([^"]+)" data-dsp-quiz-id="([^"]+)"',lesson(id)):
    qs=json.loads(html.unescape(data));seen[key]=(len(qs),sum(x['points'] for x in qs));self.assertTrue(all(q['answers'] and q['hint'] and all(o['feedback'] for o in q['opts']) for q in qs));self.assertTrue(all(set(q['answers'])<={x['label'] for x in q['opts']} for q in qs))
    if key=='c7972bdf':self.assertEqual(qs[4]['answers'],['A','B']);self.assertTrue(qs[4]['acceptAny'])
  self.assertEqual(seen,expected)
 def test_exam_restored_and_manual_scoring_explicit(self):
  body=lesson('dsp-1-review');self.assertIn('原100分结章试卷（19题）',body);self.assertIn('x(−2)=1，x(−1)=3，x(0)=−1，x(1)=2',body);self.assertEqual(len(re.findall(r'第(?:1[1-9])题作答区<textarea',body)),9);self.assertIn('80分主观题记录完整推导过程后人工评阅',body);self.assertNotIn('第11题暂不可独立作答',body)
if __name__=='__main__':unittest.main()
