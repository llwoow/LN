"""DSP history restoration: original-source block, math and preservation checks."""
import json,re,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; BASE=ROOT/'courses/digital-signal-processing'
EXPECTED={5:(11,451,7),6:(11,1232,10),7:(9,964,14)}
def body(id):
 return json.loads((BASE/'lessons'/('dsp-'+id+'.js')).read_text().split(']=',1)[1].rstrip(';\n'))['html']
class DSPHistory567(unittest.TestCase):
 def test_original_blocks_and_routes(self):
  manifest=json.loads((BASE/'manifest.js').read_text().split('=',1)[1].rstrip(';\n'))
  for ch,(parts,formulas,svgs) in EXPECTED.items():
   ids=[s['id'][4:] for s in manifest['sections'] if s['id'].startswith('dsp-'+str(ch)+'-')]
   self.assertIn(str(ch)+'-review',ids)
   contents=[body(i) for i in ids if 'dsp-history-original' in body(i)]
   h=''.join(contents)
   self.assertEqual(len(re.findall(r'class="dsp-history-original" id="dsp-hist-',h)),parts)
   self.assertEqual(len(re.findall(r'class="dsp-source-svg"',h)),svgs)
   for i in range(1,parts+1):self.assertEqual(h.count(f'id="dsp-hist-{ch}-{i}"'),1)
   self.assertGreaterEqual(h.count('class="katex"')+h.count('class="katex-display"'),formulas)
   self.assertNotRegex(h,r'DSPR(?:STOREBLOCK|MATH)\d+END|当前值不可用|当前所选项不可用|chatgpt\.com/c/')
   self.assertIn('本站第'+str(ch)+'章补充专项诊断（非历史原题）',h)
 def test_older_content_and_interactions(self):
  for id in ['5-1','5-2','5-3','5-4','6-1','6-5','6-6','6-8','6-12','7-1','7-2','7-3','7-4','7-5','7-review']:
   self.assertIn('此前 LN 正文及补充讲解（保留）',body(id))
  h=''.join(body(id) for id in ['5-1','5-2','5-3','5-4','5-review','6-1','6-5','6-6','6-8','6-12','6-review','7-1','7-2','7-3','7-4','7-5','7-review'])
  self.assertGreaterEqual(h.count('data-dsp-restore='),30)
  self.assertIn('history567.js',(ROOT/'index.html').read_text())
  self.assertNotIn('你的答案：',h)
 def test_original_handwritten_questions_and_limits(self):
  self.assertIn('额外手写能力验收',body('5-review'))
  self.assertIn('窗函数法综合设计',body('7-review'))
  self.assertIn('频率采样法综合计算',body('7-review'))
  self.assertIn('多数题面未随历史导出',body('6-review'))
if __name__=='__main__':unittest.main()
