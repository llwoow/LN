import cmath, math, json, subprocess, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class InductionCourseMerge(unittest.TestCase):
    def test_series_parallel(self):
        rm,xm=2,20
        z=complex(rm,xm)
        rc=(rm*rm+xm*xm)/rm
        xp=(rm*rm+xm*xm)/xm
        self.assertAlmostEqual(abs(1/z-1/rc-1/(1j*xp)),0)
        z1=.4+1.1j; zr=.35/.04+1j
        i=220/(z1+z*zr/(z+zr))
        self.assertAlmostEqual(abs(i*z/(z+zr)-220/(z1+(1+z1/z)*zr)),0)
    def test_blocked_correction(self):
        r1,r2,x,xm=.4,.5,1,9
        z=r1+1j*x+1j*xm*(r2+1j*x)/(r2+1j*(x+xm))
        x0=x+xm
        rr=(z.real-r1)*x0/(x0-z.imag)
        xx=x0-math.sqrt((x0-z.imag)/x0*(rr**2+x0**2))
        self.assertAlmostEqual(rr,r2)
        self.assertAlmostEqual(xx,x)
    def test_course_model(self):
        js="global.window={};require("+json.dumps(str(ROOT/'courses/electrical-machines/model/ac-ch5-labs.js'))+");const c=window.LN_ACCh5;console.log(JSON.stringify([c.klossCalc(1,.2,1),c.klossCalc(.2,.2,.8),c.klossCalc(0,.2,1),c.klossCalc(1,1,1),c.weakfieldCalc(75),c.weakfieldCalc(25)]))"
        v=json.loads(subprocess.check_output(['node','-e',js],text=True))
        self.assertAlmostEqual(v[0],.4/1.04)
        self.assertAlmostEqual(v[1],.64)
        self.assertEqual(v[2],0);self.assertEqual(v[3],1)
        self.assertAlmostEqual(v[4]['allowed'],2/3);self.assertAlmostEqual(v[4]['maximum'],4/9);self.assertAlmostEqual(v[4]['power'],1)
        self.assertEqual(v[5],{'allowed':1,'maximum':1,'power':.5})
    def test_cage(self):
        Q,p=24,2; m1,W1=3,60
        self.assertEqual(4*p*m1*W1**2/Q,3600)
        self.assertEqual(4*m1*W1**2/Q,1800)
        alpha=2*math.pi*p/Q
        ir=10/(2*math.sin(alpha/2))
        self.assertAlmostEqual(2*ir**2*.01,10**2*.01/(2*math.sin(alpha/2)**2))
    def test_source_anchors(self):
        lessons=ROOT/'courses/electrical-machines/lessons'
        for n,anchor in [(1,'em-ch5-rated-power'),(2,'em-ch5-course-mmf'),(3,'em-ch5-course-t'),(4,'em-ch5-flux-torque'),(5,'em-ch5-cage-class'),(6,'em-ch5-blocked-correction'),(7,'em-ch5-course-torque'),(9,'em-ch5-autotransformer-start')]:
            p=lessons/f'book-5-{n}.js'
            current=json.loads(p.read_text().split(']=',1)[1].rstrip(';\n'))['html']
            self.assertIn('id="'+anchor+'"',current)
            self.assertNotIn('static-rsc-4',current)
if __name__=='__main__':unittest.main()
