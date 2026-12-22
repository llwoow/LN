"""Check diagnostic scope and independently calculated answer keys."""
import json
import math
from fractions import Fraction
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[1]

class PracticeContent(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.questions=json.loads((ROOT/'courses/practice/bank.json').read_text())['questions']
        cls.byid={q['id']:q for q in cls.questions}

    def test_calculations_have_independently_checked_values(self):
        expected={'em-power':24*4-Fraction(1,2)*4**2,
            'em-transformer-calc':Fraction(100,5**2*2),
            'tr-calc-test':math.sqrt(2100),'tr-calc-line':10000/math.sqrt(3)/10,
            'tr-calc-base':Fraction(1,10),'tr-calc-eff':Fraction(800,830)*100,
            'tr-calc-parallel':math.sqrt(Fraction(105,10)**2+1),
            'tr-calc-auto':198*Fraction(1000,22),'tr-calc-burden':25*Fraction(18,100),
            'psd-depletion-scale':10*math.sqrt(400/100),
            'psd-recovery-area':Fraction(60*5,2),
            'psd-miller-time':25/Fraction(13-5,16),
            'psd-pulse-temperature':55+60*Fraction(1,5),
            'psd-loss-crossover':Fraction((19-16)*1000,330-180),
            'ac-ch3-313':(-10+math.sqrt(100+80))/2,'ac-ch3-316':Fraction(10,10),
            'ac-root-break':self.breakaway_gain(),
            'ac-root-angle':180-135-math.degrees(math.atan2(1,2))-90,
            'ac-root-8p16':8*Fraction(6,5)-Fraction(6,5)**2,
            'emc-mode-decompose':(12+8)/2,
            'emc-shield-absorption':8.686*Fraction(10,2),
            'emc-esd':Fraction(1,2)*100e-12*2000**2*1000,
            'emc-harmonics':math.sqrt(3**2+4**2)/10*100,
            'emc-magnetic-cylinder':20*math.log10((201**2-199**2*(20/22)**2)/(4*200)),
            'emc-probe-emf':2*math.pi*100000*.5e-6*.1*1000,
            'emc-capacitor-resonance':1/(2*math.pi*math.sqrt(1e-9*1e-6))/1e6,
            'emc-lc-natural-frequency-gain':20*math.log10(20*math.sqrt(1e-6/100e-6)),
            'emc-ground-step':100*100*.8/(2*math.pi*2*(2+.8)),
            'emc-lightning-lead-voltage':.6e-6*(1000/1e-6),
            'emc-impulse-shield-current':1/(1+3)*100,
            'emc-nov24-oxide':4/(8e-9)/1e6,
            'emc-nov24-faraday':round(math.pi*50*.2*200e-6*1000,2),
            'emc-nov24-common':.04*2+20e-9*2/(100e-9),
            # New electrical materials keys independently recomputed from SI units and Hooke/Fourier relations.
            'emat-2-thermal':Fraction(4,1000)/(Fraction(1,5)*Fraction(1,100)),
            'emat-2-modulus':(400/(2e-6))/(0.1/100)/1e9,
            'hs-core-conditional-denominator':100*Fraction(8,8+12),
            'hs-core-capacitor-boundary':Fraction((3*6)**2,2*9),
            'ac-core-gain-margin':1/abs(2/(1+math.sqrt(3)*1j)**3),
            'emat-core-dielectric-loss':100*(2*math.pi*1e4*1e-6)*.02,
            'em-core-induction-loss':8000*Fraction(1500-1425,1500),
            'nem4-depth-01':120*0.084,
            'nem4-depth-05':52*0.40,
            'nem4-depth-06':2*96485.33*1.9/(.95*.002016*3.6e6),
            'nem4-depth-09':.75/1.481*100,
            'nem4-depth-10':6.048/111.69*1000,
            'nem5-depth-02':96485.33/(3.6*157.76),
            'nem5-depth-05':50e-4/.001+2*5,
            'nem5-depth-07':0.5*100*(2.7**2-1.35**2),
            'nem5-depth-10':200/25,
            'ac5-depth-01':4/(3*math.pi*math.sqrt(10)),
            'ac5-depth-03':20*math.log10(10/math.sqrt(2)),
            'ac5-depth-05':-180/math.pi,
            'ac5-depth-08':math.sqrt(13),
            'ac5-depth-11':10*math.sqrt(.5+math.sqrt(1.25)),
            'ac5-depth-12':20*math.log10(1.5),
            'ac6-depth-03':1/(.5*math.sqrt(.2)),
            'ac6-depth-04':math.degrees(math.asin(.8/1.2)),
            'ac6-depth-05':1/5,
            'ac6-depth-07':(1+4*.5)/(2*math.sqrt(4)),
            'emat3-depth-02':2*math.pi*50*1e-7*1000**2*.02,
            'emat3-depth-05':8.8541878128e-12*4*1e-4/1e-4*1e12,
            'emat3-depth-07':1/(.5/2+.5/10),
            'emat3-depth-08':10/2,
            'emat4-depth-02':1e20/1e16,
            'emat4-depth-05':1e-3*.1/(1e22*1.602176634e-19*1e-4)*1000,
            'emat4-depth-06':math.sqrt(25*1e-6)*1e4,
            'emat4-depth-09':4.8-4.1,
            'emat5-depth-02':10*2.828/1.724,
            'emat5-depth-03':2.828e-8*20/1e-5,
            'emat5-depth-04':30**2*.01,
            'emat6-depth-02':1000/(1+.01*1000),
            'emat6-depth-05':2**2*.5**2,
            'emat6-depth-07':1.2**2/(4*4*math.pi*1e-7*1.05)/1000,
            'emat7-depth-01':.5*8.8541878128e-12*4*1e16/1e6,
            'emat7-depth-03':200*200/(200+200),
            'emat7-depth-06':.70*5,
            'emat1-depth-01':(10000/1000)**2*2,
            'emat2-depth-03':.3615/2,
            'emat2-depth-05':4*10,
            'emat2-depth-06':20*(1-math.exp(-1)),
            'emat2-depth-07':-100e9*20e-6*50/1e6,
            'emat8-depth-01':.9*.154/(math.sqrt(.4**2-.2**2)*math.pi/180*math.cos(math.pi/6)),
            'emat8-depth-03':100*(1000/2)/(1000/2+500/1),
            'emat8-depth-04':4e-3*20/(10/60)/.01,
            'emat8-depth-05':2*math.pi*50*100e-9*1000**2*.02,
            'emat8-depth-07':100*200e-6*50,
            'emc1-depth-02':.001*(2000-1000),
            'emc1-depth-04':10*math.log10((2**2/200)/(1**2/50)),
            'emc1-depth-05':math.sqrt(4*1.380649e-23*300*50*1e6)*1e6,
            'emc2-depth-01':math.sqrt(20),
            'emc2-depth-03':12*2.4/2.9,
            'emc2-depth-04':abs(3-2),
            'emc2-depth-05':math.sqrt(13),
            'emc2-depth-06':10e-3*2*10e-3*1000,
            'emc2-depth-07':2*math.pi*1e4*1e-5*1e-3*.5*1000,
            'emc3-depth-02':10e-3*(10e-3+20e-3+100e-3)*1000,
            'emc3-depth-03':10e-3*(.13+.12+.1)*1000,
            'emc3-depth-05':1000*(2*math.pi*1e3*20e-12*1e4)/math.hypot(1,2*math.pi*1e3*20e-12*1e4),
            'emc3-depth-06':100/10**(80/20)*1000,
            'emc4-depth-04':.131*.6*math.sqrt(1e5*.15),
            'emc4-depth-05':321.7+10*math.log10(.15/(1e5**3*.015**2)),
            'emc4-depth-06':1/(2*math.pi*1e5*8.8541878128e-12*.015)/1e6,
            'emc4-depth-07':20*math.log10(math.hypot(1-10**(-.1*9.6265)*math.cos(.23*9.6265),10**(-.1*9.6265)*math.sin(.23*9.6265)))}
        # Robot-drive keys have an independent calculation registry in test_robot_drive.py.
        numeric={q['id'] for q in self.questions if q['type']=='numeric' and q['course']!='robot-drive-engineering'}
        self.assertEqual(numeric,set(expected))
        for identifier,value in expected.items():
            self.assertAlmostEqual(self.byid[identifier]['answer'],float(value),places=8)

    @staticmethod
    def breakaway_gain():
        # Independently bisect D'(s) on the valid real-axis interval.
        lo,hi=-3.0,-2.0
        for _ in range(60):
            x=(lo+hi)/2
            if 4*x**3+15*x*x+16*x+6>0:hi=x
            else:lo=x
        x=(lo+hi)/2
        return -x*(x+3)*(x*x+2*x+2)

    def test_restricted_or_incomplete_sources_are_not_sold_as_ready(self):
        data=json.loads((ROOT/'courses/practice/sources.json').read_text())
        sources={s['id']:s for s in data['sources']}
        self.assertNotIn('physport-fci-reference',sources)
        for id in ['mit-machines-ps1','nptel-transformer-week6']:
            self.assertTrue(sources[id]['ready'])
        for s in sources.values():
            self.assertTrue(s['answers']);self.assertTrue(s['targets']);self.assertTrue(s['evidenceLinks'])

    def test_misconceptions_have_reasoned_feedback_and_transfer(self):
        for q in self.questions:
            self.assertTrue(q['steps'],q['id'])
            if q.get('collection')!='english-2027':self.assertGreaterEqual(len(q['steps']),3,q['id'])
            self.assertTrue(q['transfer']);self.assertTrue(q['origin'])
            if q['type'] in ('single','multi'):
                self.assertTrue(all(o['feedback'].strip() and o['feedback']!=o['text'] for o in q['options']),q['id'])
                self.assertNotIn('以上都',q['prompt'])
            elif q['type']=='fill':self.assertTrue(all(isinstance(a,str) and a.strip() for a in q['answer']))
            else:self.assertGreaterEqual(len(q['rubric']),3)
        self.assertIn('尚未覆盖274个阅读单元全部目标',(ROOT/'docs/history/practice.md').read_text())

if __name__=='__main__':unittest.main()
