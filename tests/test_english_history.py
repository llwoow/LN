"""Verify the restored historical English micro-course and existing reading/quiz targets."""
from pathlib import Path
import json,re,runpy,unittest
ROOT=Path(__file__).resolve().parents[1]
assignment=runpy.run_path(str(ROOT/'scripts/build-reference-index.py'))['assignment']
class EnglishHistory(unittest.TestCase):
 def test_daily_lessons_and_quizzes(self):
  c=assignment(ROOT/'courses/english/manifest.js')
  days=[s for s in c['sections'] if re.fullmatch(r'day-\d+',s['id'])]
  self.assertEqual([s['id'] for s in days],[f'day-{i}' for i in range(1,42)])
  q={q['id']:q for q in json.loads((ROOT/'courses/practice/bank.json').read_text())['questions'] if q['course']=='english'}
  for i,s in enumerate(days,1):
   h=assignment(ROOT/s['src'])['html']
   identifiers=re.findall(r'\bid="([^"]+)"',h)
   self.assertEqual(len(identifiers),len(set(identifiers)),s['id'])
   self.assertIn('历史教学原文',h)
   for n in (1,2,3):
    key=f'english-day-{i}-q{n}'
    self.assertIn(f'data-practice-question="{key}"',h)
    self.assertIn(key,q)
    self.assertIn(q[key]['readingAnchor'],identifiers)
    if i>7:
     self.assertIn('原题',q[key]['origin'])
     if q[key]['type']=='open':self.assertGreaterEqual(len(q[key]['rubric']),3)
   self.assertNotRegex(h,r'chatgpt\.com/c/|sandbox:/|Current value unavailable|学习进度方面|有效选择题和纠错题均正确|暂无已确认的作答|你的答案是数字|你选择了|当前掌握度')
   if i<=7:self.assertIn('原有 LN 补充讲解与拓展',h)
   if i>=17:self.assertIn('根据本讲原词汇及释义重建的翻卡',h)
  self.assertEqual(len(q),123)
  self.assertTrue(any(s['id']=='week-1-review' for s in c['sections']))
  graph=assignment(ROOT/'courses/english/knowledge-map.js')
  self.assertEqual({n['section'] for n in graph['nodes']},{s['id'] for s in c['sections']})
if __name__=='__main__':unittest.main()
