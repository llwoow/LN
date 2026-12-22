"""Independent checks for normalized IIR transformations and prototypes."""
import cmath,math,json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class ChapterSixNumerics(unittest.TestCase):
 def test_allpass_magnitude_and_group_delay(self):
  a=.5
  def A(w):
   q=cmath.exp(-1j*w);return (q-a)/(1-a*q)
  for w in [0,.3,1.2,math.pi]:
   self.assertAlmostEqual(abs(A(w)),1,10)
   eps=1e-6
   numerical=-cmath.phase(A(w+eps)/A(w-eps))/(2*eps)
   exact=(1-a*a)/(1+a*a-2*a*math.cos(w))
   self.assertAlmostEqual(numerical,exact,5)
 def test_band_edges_cascade(self):
  u1,u2=math.tan(math.pi*.1),math.tan(math.pi*.3);B=u2-u1;c=u1*u2
  def target(w,type):
   q=cmath.exp(-1j*w);t=(1-q)/(1+q);s=(t*t+c)/(B*t)
   if type=='bs':s=1/s
   return 1/(1+s)
  for typ in ['bp','bs']:
   for w in [.2*math.pi,.6*math.pi]:self.assertAlmostEqual(abs(target(w,typ)),2**-.5,9)
  center=2*math.atan(math.sqrt(c));self.assertAlmostEqual(abs(target(center,'bp')),1.,9)
 def test_digital_allpass_hp(self):
  th,wp=.2*math.pi,.6*math.pi
  g=math.tan(th/2);kap=g*math.tan(wp/2);a=(1-kap)/(1+kap)
  q=cmath.exp(-1j*wp);q0=-(q-a)/(1-a*q)
  self.assertAlmostEqual(abs(q0),1,10)
  self.assertAlmostEqual(abs(cmath.phase(q0)),th,10)
  self.assertAlmostEqual(abs(g*(1+q0)/((1+g)+(g-1)*q0)),2**-.5,10)
 def test_prototype_orders_and_edges(self):
  Ap,As=1,40;dp,ds=10**(Ap/10)-1,10**(As/10)-1;lam=3
  nb=math.ceil(math.log(ds/dp)/(2*math.log(lam)))
  nc=math.ceil(math.acosh(math.sqrt(ds/dp))/math.acosh(lam))
  self.assertEqual((nb,nc),(5,4))
  p=2/math.sqrt(3);s=2*math.sqrt(3);c=p/dp**(1/(2*nb))
  self.assertAlmostEqual(10*math.log10(1+(p/c)**(2*nb)),1)
  self.assertGreater(10*math.log10(1+(s/c)**(2*nb)),40)
 def test_new_question_bank(self):
  s=(ROOT/'courses/digital-signal-processing/sprint.js').read_text()
  q=json.JSONDecoder().raw_decode(s.split('const dspCh6Depth=',1)[1])[0]
  self.assertEqual(len(q),15)
  self.assertEqual(len({v['id'] for v in q}),15)
