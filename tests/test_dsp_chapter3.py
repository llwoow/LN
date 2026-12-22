"""Independent numerical constraints for Chapter 3 (no dependence on visual model)."""
import cmath,math,json,re,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def dtft(x,w):return sum(v*cmath.exp(-1j*w*n) for n,v in enumerate(x))
def dft(x,N):return [dtft(x,2*math.pi*k/N) for k in range(N)]
def idft(X):
 N=len(X);return [sum(v*cmath.exp(2j*math.pi*k*n/N) for k,v in enumerate(X))/N for n in range(N)]
class ChapterThreeNumerics(unittest.TestCase):
 def test_dfs_normalization_and_periodic_power(self):
  x=[2+3*math.cos(math.pi*n/2+math.pi/3) for n in range(4)]
  c=[v/4 for v in dft(x,4)]
  self.assertAlmostEqual(c[0].real,2.)
  self.assertAlmostEqual(c[1].real,.75)
  self.assertAlmostEqual(c[1].imag,1.5*math.sin(math.pi/3))
  self.assertAlmostEqual(sum(abs(v)**2 for v in c),sum(v*v for v in x)/4)
 def test_dft_duality_and_conjugation(self):
  x=[1+2j,2,3-1j,4]; N=len(x)
  X=dft(x,N); Y=dft(X,N);C=dft([v.conjugate() for v in x],N)
  for k in range(N):
   self.assertAlmostEqual(abs(Y[k]-N*x[-k%N]),0,10)
   self.assertAlmostEqual(abs(C[k]-X[-k%N].conjugate()),0,10)
 def test_circular_fold_and_correlation_order(self):
  x,h=[1,2,3],[1,1,1]
  lin=[sum(a*h[n-i] for i,a in enumerate(x) if 0<=n-i<len(h)) for n in range(5)]
  self.assertEqual(lin,[1,3,6,5,3])
  for N in (3,4,5,8):
   y=idft([a*b for a,b in zip(dft(x,N),dft(h,N))])
   fold=[sum(v for i,v in enumerate(lin) if i%N==k) for k in range(N)]
   self.assertEqual([round(v.real) for v in y],fold)
  h=[2,1];N=4
  r=idft([a*b.conjugate() for a,b in zip(dft(x,N),dft(h,N))])
  self.assertEqual([round(v.real) for v in [r[-1],*r[:-1]]],[1,4,7,6])
 def test_interpolation_phase_and_alias(self):
  x=[1,2,3,4,5];w=math.pi/4
  for N in (4,5,8):
   X=dft(x,N)
   y=sum(v*sum(cmath.exp(-1j*n*(w-2*math.pi*k/N)) for n in range(N))/N for k,v in enumerate(X))
   want=10 if N==4 else 0
   self.assertAlmostEqual(abs(dtft(x,w)-y),want,10)
 def test_padding_amplitude_calibration(self):
  x=[3*math.cos(2*math.pi*50*n/1000) for n in range(100)]
  for N in (100,1000):
   X=dft(x,N);peak=abs(X[N//20])
   self.assertAlmostEqual(peak,150,9)
   self.assertAlmostEqual(2*peak/len(x),3,9)
 def test_original_ids_and_new_bank(self):
  s=(ROOT/'courses/digital-signal-processing/sprint.js').read_text()
  old=json.JSONDecoder().raw_decode(s.split('const questions=',1)[1])[0]
  new=json.JSONDecoder().raw_decode(s.split('const dspCh3Depth=',1)[1])[0]
  ids={q['id'] for q in old}
  self.assertEqual(len(new),11)
  for q in new:
   self.assertNotIn(q['id'],ids);self.assertIn('dsp-3-1',q['sections'])
   if q['type']=='single':self.assertIn(q['answer'][0],[o['id'] for o in q['options']])
  self.assertIn('dsp-180-037',ids)

 def test_integrated_summary_examples(self):
  x=[2,1,3,4]
  self.assertAlmostEqual(abs(dft(x,4)[1]-(-1+3j)),0,10)
  self.assertEqual([round(v.real) for v in idft([4,0,4,0])],[2,0,2,0])
  self.assertAlmostEqual(abs(cmath.exp(-2j*math.pi*(-9)/12)+1j),0,10)
  x,h=[1,2,3],[1,2]
  for N,expected in ((3,[7,4,7]),(4,[1,4,7,6]),(6,[1,4,7,6,0,0])):
   self.assertEqual([round(v.real) for v in idft([a*b for a,b in zip(dft(x,N),dft(h,N))])],expected)
  self.assertEqual([round(v.real) for v in idft(dft([1,2,3,4,5,6],4))],[6,8,3,4])
  for M in (16,32,64):
   f0=2.8/16
   for win in (False,True):
    w=[.5-.5*math.cos(2*math.pi*n/M) if win else 1 for n in range(M)]
    x=[v*cmath.exp(2j*math.pi*f0*n) for n,v in enumerate(w)]
    self.assertAlmostEqual(abs(dtft(x,2*math.pi*f0))/sum(w),1,10)
    self.assertAlmostEqual(abs(dtft(x,2*math.pi*(f0+(2 if win else 1)/M)))/sum(w),0,10)
