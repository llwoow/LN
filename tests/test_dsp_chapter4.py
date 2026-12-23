"""Independent reference checks for FFT chapter examples."""
import cmath,math,json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def direct(x):return [sum(v*cmath.exp(-2j*math.pi*n*k/len(x)) for n,v in enumerate(x)) for k in range(len(x))]
def fft(x):
 N=len(x)
 if N==1:return list(x)
 e,o=fft(x[::2]),fft(x[1::2])
 t=[cmath.exp(-2j*math.pi*k/N)*o[k] for k in range(N//2)]
 return [a+b for a,b in zip(e,t)]+[a-b for a,b in zip(e,t)]
class ChapterFourNumerics(unittest.TestCase):
 def test_recursive_and_comparison(self):
  x=[complex(i,i%3) for i in range(8)]
  for a,b in zip(direct(x),fft(x)):self.assertAlmostEqual(abs(a-b),0,9)
  out=[v.conjugate()/len(x) for v in fft([v.conjugate() for v in fft(x)])]
  for a,b in zip(x,out):self.assertAlmostEqual(abs(a-b),0,9)
 def test_mixed_radix_six(self):
  x=list(range(1,7));N=6
  e,o=direct(x[::2]),direct(x[1::2])
  Y=[a+cmath.exp(-2j*math.pi*k/N)*b for k,(a,b) in enumerate(zip(e,o))]+[a-cmath.exp(-2j*math.pi*k/N)*b for k,(a,b) in enumerate(zip(e,o))]
  for a,b in zip(direct(x),Y):self.assertAlmostEqual(abs(a-b),0,9)
 def test_czt_convolution_embedding(self):
  N,M=7,11;A=cmath.exp(.3j);W=cmath.exp(-.11j);L=32
  x=[complex(n,(-1)**n) for n in range(N)]
  chirp=[0j]*L
  for m in range(-(N-1),M):chirp[m%L]=W**(-m*m/2)
  a=[x[n]*A**(-n)*W**(n*n/2) for n in range(N)]+[0j]*(L-N)
  product=[u*v for u,v in zip(fft(a),fft(chirp))]
  conv=[v.conjugate()/L for v in fft([v.conjugate() for v in product])]
  for k in range(M):
   target=sum(x[n]*(A*W**(-k))**(-n) for n in range(N))
   self.assertAlmostEqual(abs(W**(k*k/2)*conv[k]-target),0,8)
 def test_ola_ols_against_direct(self):
  x=list(range(1,8));h=[1,2,1];N=4;L=2
  want=[sum(v*h[n-m] for m,v in enumerate(x) if 0<=n-m<len(h)) for n in range(9)]
  self.assertEqual(want,[1,4,8,12,16,20,24,20,7])
  def circ(a):return [sum(v*(h[(n-i)%N] if (n-i)%N<len(h) else 0) for i,v in enumerate(a)) for n in range(N)]
  y=[0]*10
  for k in range(0,len(x),L):
   a=(x[k:k+L]+[0]*N)[:N]
   for j,v in enumerate(circ(a)):y[k+j]+=v
  self.assertEqual(y[:9],want)
  z=[]
  for k in range(0,9,L):
   a=[x[i] if 0<=i<len(x) else 0 for i in range(k-2,k+2)]
   z.extend(circ(a)[2:])
  self.assertEqual(z[:9],want)
 def test_new_bank(self):
  s=(ROOT/'courses/digital-signal-processing/sprint.js').read_text()
  q=json.JSONDecoder().raw_decode(s.split('const dspCh4Depth=',1)[1])[0]
  self.assertEqual(len(q),12)
  self.assertEqual(len({v['id'] for v in q}),len(q))
  for v in q:
   self.assertIn('dsp-4-1',v['sections'])
   if v['type']=='single':self.assertIn(v['answer'][0],[o['id'] for o in v['options']])

 def test_foundation_examples(self):
  self.assertEqual(64//2*6,192)
  self.assertAlmostEqual(100*(1-5120/1048576),99.51171875)
  for k in range(8):
   self.assertAlmostEqual(abs(cmath.exp(-2j*math.pi*(k+4)/8)+cmath.exp(-2j*math.pi*k/8)),0,12)
  for a,b in [(3,2),(-10,10),(0,0)]:
   for w in (1,-1,1j,-1j):
    u,v=a+w*b,a-w*b
    self.assertEqual(u+v,2*a);self.assertEqual(u-v,2*w*b)
  self.assertEqual(fft([1]+[0]*7),[1]*8)
  self.assertEqual([int(f'{n:03b}'[::-1],2) for n in range(8)],[0,4,2,6,1,5,3,7])
  questions=json.JSONDecoder().raw_decode((ROOT/'courses/digital-signal-processing/sprint.js').read_text().split('const dspFFTFoundation=',1)[1])[0]
  self.assertEqual([q['answer'][0] for q in questions],['b','c','b','c','d'])
