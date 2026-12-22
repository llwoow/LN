import json,math,unittest,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class Course4(unittest.TestCase):
 def test_case(self):
  for Q,p,y in [(36,2,7),(36,2,8),(36,2,9),(48,2,10),(48,1,24)]:
   js="global.window={};require("+json.dumps(str(ROOT/'courses/electrical-machines/model/ac-ch4-labs.js'))+");console.log(JSON.stringify(window.LN_ACCh4.factorCalc("+str(Q)+","+str(p)+","+str(y)+")))"
   d=json.loads(subprocess.check_output(['node','-e',js],text=True))
   q=int(Q/(6*p));a=2*math.pi*p/Q
   kd=abs(sum(complex(math.cos(k*a),math.sin(k*a)) for k in range(q)))/q
   self.assertAlmostEqual(d['kd'],kd)
   self.assertAlmostEqual(d['kp'],math.sin(math.pi*y*p/Q))
   self.assertAlmostEqual(d['kw'],d['kp']*kd)
   if (Q,p,y)==(36,2,7):self.assertEqual(round(d['kw'],4),.9019)
   if (Q,p,y)==(36,2,8):
    flux=380/math.sqrt(3)/(4.44*50*60*d['kw'])
    self.assertAlmostEqual(flux,.01743,places=5)
    self.assertAlmostEqual(math.sqrt(3)*4.44*50*60*d['kw']*flux,380)
 def test_pair_and_pulse(self):
  js="global.window={};require("+json.dumps(str(ROOT/'courses/electrical-machines/model/ac-ch4-labs.js'))+");let c=window.LN_ACCh4;console.log(JSON.stringify([[7,8,9].map(y=>Array.from({length:36},(_,i)=>c.pair36(i+1,y))),c.star36Angle(19)-c.star36Angle(1),[0,45,90,180,270,360].map(c.pulseCalc)]))"
  pairs,delta,pulses=json.loads(subprocess.check_output(['node','-e',js],text=True))
  for j,r in enumerate(pairs):
   self.assertEqual(sorted(r),list(range(1,37)));self.assertEqual(r[-1],j+7)
  self.assertEqual(delta,360)
  for t,v in zip([0,45,90,180,270,360],pulses):
   self.assertAlmostEqual(math.hypot(v['x'],v['y']),.5)
   self.assertAlmostEqual(2*v['x'],math.cos(math.radians(t)))
   self.assertAlmostEqual(v['total'],math.cos(math.radians(t)))
 def test_flux_conductor(self):
  f,tau,l,B=50,.1,.3,1.2
  phi=2*B*tau*l/math.pi
  self.assertAlmostEqual(B*l*(2*f*tau)/math.sqrt(2),math.pi/math.sqrt(2)*f*phi)
if __name__=='__main__':unittest.main()
