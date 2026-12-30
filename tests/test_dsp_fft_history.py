"""Regression coverage for the FFT original-lecture reading and quizzes."""
import html, json, re, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'courses/digital-signal-processing'
IDS=['dsp-4-1','dsp-4-2','dsp-4-6','dsp-4-3','dsp-4-4','dsp-4-5','dsp-4-7','dsp-4-9','dsp-4-review']
def lesson(id):
    raw=(BASE/'lessons'/f'{id}.js').read_text(encoding='utf-8')
    return json.loads(raw[raw.index(']={')+2:].rstrip(';\n'))['html']
class HistoryFFT(unittest.TestCase):
    def test_all_nine_routes_and_nav(self):
        m=json.loads((BASE/'manifest.js').read_text(encoding='utf-8').split('=',1)[1].rstrip(';\n'))
        self.assertTrue(set(IDS).issubset({x['id'] for x in m['sections']}))
        for id in IDS:
            s=lesson(id);self.assertIn('fft-lecture-nav',s);self.assertIn('fft-source-body',s)
            self.assertNotRegex(s,r'LNZZ|fft-math-error|当前所选项不可用|chatgpt.com/c/')
            for other in set(IDS)-{id}:self.assertIn(f'#course/digital-signal-processing/{other}',s)
    def test_all_quiz_choices_and_review_errata(self):
        cards=[]
        for id in IDS:
            s=lesson(id)
            for match in re.finditer(r'data-quiz-id="([^"]+)" data-fft-quiz="([^"]+)"',s):
                key,data=match.groups();qs=json.loads(html.unescape(data));cards.append((key,qs))
                for q in qs:
                    self.assertEqual(len(q['opts']),4)
                    for a in q['a'] if isinstance(q['a'],list) else [q['a']]:self.assertIn(a,range(4))
        self.assertEqual(len(cards),15)
        self.assertEqual(len({id for id,_ in cards}),len(cards))
        review=dict(cards)['fft-original-8'];self.assertEqual(review[2]['a'],[1,2]);self.assertIn('基2 FFT',review[6]['q'])
    def test_original_supplements_and_labs(self):
        for id in IDS[2:-1]:
            s=lesson(id);self.assertIn('原有 LN 补充讲解与拓展',s)
        self.assertEqual(sum(lesson(id).count('data-fft-lab=') for id in IDS),30)
        self.assertIn('fft-history.js',(ROOT/'index.html').read_text(encoding='utf-8'))
if __name__=='__main__':unittest.main()
