"""FIR chapter: independent checks of parity, phase sampling and optimized coefficients."""
import cmath,math,json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def response(h,w):return sum(v*cmath.exp(-1j*w*n) for n,v in enumerate(h))
class ChapterSevenNumerics(unittest.TestCase):
 def test_four_types(self):
  vectors=[[1,2,3,2,1],[1,2,2,1],[1,2,0,-2,-1],[1,2,-2,-1]]
  self.assertAlmostEqual(abs(response(vectors[1],math.pi)),0,10)
  self.assertAlmostEqual(sum(vectors[2]),0,10)
  self.assertAlmostEqual(abs(response(vectors[2],math.pi)),0,10)
  self.assertAlmostEqual(sum(vectors[3]),0,10)
  self.assertGreater(abs(response(vectors[3],math.pi)),0)
 def test_even_frequency_sampling_phase(self):
  N=6;alpha=2.5
  H=[1,cmath.exp(-1j*5*math.pi/6),0,0,0,cmath.exp(1j*5*math.pi/6)]
  h=[sum(v*cmath.exp(2j*math.pi*k*n/N) for k,v in enumerate(H))/N for n in range(N)]
  for n in range(N):
   self.assertAlmostEqual(h[n].imag,0,10)
   self.assertAlmostEqual(h[n].real,h[N-1-n].real,10)
   self.assertAlmostEqual(h[n].real,(1+2*math.cos(2*math.pi*(n-alpha)/N))/N,10)
  self.assertAlmostEqual(abs(response(h,math.pi)),0,10)
 def test_optimization_coefficients_against_reference(self):
  s=(ROOT/'courses/digital-signal-processing/sprint.js').read_text()
  rows=json.JSONDecoder().raw_decode(s.split('const DSP7VerifiedModels=',1)[1])[0]
  case=next(r for r in rows if r['N']==41)
  for model in case['models']:
   h=model['h'];self.assertEqual(len(h),41)
   self.assertLess(max(abs(a-b) for a,b in zip(h,h[::-1])),1e-12)
   p=max(abs(abs(response(h,2*math.pi*(150*i/1000)/1000))-1) for i in range(1001))
   q=max(abs(response(h,2*math.pi*(220+(500-220)*i/1000)/1000)) for i in range(1001))
   self.assertLessEqual(p,model['ep']+1e-10)
   self.assertLessEqual(q,model['es']+1e-10)
   # Independent dense-but-coarser numerical test reproduces the compliance distinction.
   if model['kind']=='Remez':
    self.assertLess(p,.01); self.assertLess(q,.001)
   else:
    self.assertGreater(p,.01); self.assertGreater(q,.001)
 def test_question_bank(self):
  s=(ROOT/'courses/digital-signal-processing/sprint.js').read_text()
  q=json.JSONDecoder().raw_decode(s.split('const dspCh7Depth=',1)[1])[0]
  self.assertEqual(len(q),10)
  self.assertEqual(len({v['id'] for v in q}),10)
