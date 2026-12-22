"""Independent structure equivalence checks for DSP chapter 5."""
import cmath,math,json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class ChapterFiveNumerics(unittest.TestCase):
 def test_lattice_step_up_step_down(self):
  k=[.3,.2];A=[1.]
  for K in k:A=[a+b for a,b in zip(A+[0.], [0.]+[K*a for a in reversed(A)])]
  self.assertAlmostEqual(A[1],.36)
  self.assertAlmostEqual(A[2],.2)
  loss=(A[1]-A[2]*A[1])/(1-A[2]**2)
  self.assertAlmostEqual(loss,.3)
 def test_ladder_coefficients(self):
  k1,k2=.3,.2;a1=k1*(1+k2)
  v2=.25;v1=.5-a1*v2;v0=1-k1*v1-k2*v2
  self.assertAlmostEqual(v0,.827)
  b=[v0+v1*k1+v2*k2,v1+v2*a1,v2]
  self.assertEqual([round(x,8) for x in b],[1,.5,.25])
  # verify inverse-lattice output with direct polynomial recursion
  past=[0,0,0];direct=[]
  for n in range(12):
   f2=float(n==0);f1=f2-k2*past[1];f0=f1-k1*past[0]
   b0=f0;b1=past[0]+k1*f0;b2=past[1]+k2*f1
   y=v0*b0+v1*b1+v2*b2;past=[b0,b1,b2]
   rhs=(b[n] if n<3 else 0)-a1*(direct[n-1] if n else 0)-k2*(direct[n-2] if n>=2 else 0)
   direct.append(rhs);self.assertAlmostEqual(y,rhs,9)
 def test_iir_transposed(self):
  s1=s2=0; direct=[]
  x=[1]+[0]*12
  for n,a in enumerate(x):
   y=a+s1
   s1,s2=.5*a+.75*y+s2,-.125*y
   v=a+.5*(x[n-1] if n else 0)+.75*(direct[n-1] if n else 0)-.125*(direct[n-2] if n>=2 else 0)
   direct.append(v);self.assertAlmostEqual(y,v)
 def test_frequency_sampling_cancel(self):
  h=[1,2,1,0];N=4
  H=[sum(v*cmath.exp(-2j*math.pi*k*n/N) for n,v in enumerate(h)) for k in range(N)]
  def res(n):return sum(v*cmath.exp(2j*math.pi*k*n/N) for k,v in enumerate(H))/N if n>=0 else 0
  for n in range(16):self.assertAlmostEqual(abs(res(n)-res(n-N)-(h[n] if n<N else 0)),0,10)
 def test_new_question_bank(self):
  s=(ROOT/'courses/digital-signal-processing/sprint.js').read_text()
  q=json.JSONDecoder().raw_decode(s.split('const dspCh5Depth=',1)[1])[0]
  self.assertEqual(len(q),10)
  self.assertEqual(len({v['id'] for v in q}),10)
