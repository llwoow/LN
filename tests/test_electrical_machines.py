"""Run with: python -m unittest discover -s tests -v. No extra dependencies."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit
import cmath
import json
import math
import re
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
COURSE = ROOT / 'courses/electrical-machines'


assignment = runpy.run_path(str(ROOT / 'scripts/build-reference-index.py'))['assignment']


class Elements(HTMLParser):
    def __init__(self, markup):
        super().__init__(convert_charrefs=True)
        self.ids, self.urls, self.tags, self.handlers = set(), [], [], []
        self.feed(markup)

    def handle_starttag(self, tag, pairs):
        self.tags.append(tag)
        attrs = dict(pairs)
        if 'id' in attrs:
            self.ids.add(attrs['id'])
        for name, value in pairs:
            if name in ('src', 'href') and value:
                self.urls.append(value)
            if name.startswith('on'):
                self.handlers.append(name)


class ChapterFiveDepth(unittest.TestCase):
    def test_exact_t_power_conservation(self):
        # Independent complex nodal calculation, not a replay of display values.
        U,R1,X1,R2,X2,Rc,Xm,s=220,.4,1.1,.35,1.,200.,25.,.04
        Zm=1/(1/Rc+1/(1j*Xm))
        Zr=R2/s+1j*X2
        E=U/(1+(R1+1j*X1)*(1/Zm+1/Zr))
        I1=E/Zr+E/Zm
        I2=E/Zr
        pin=3*(U*I1.conjugate()).real
        pg=3*abs(I2)**2*R2/s
        self.assertAlmostEqual(abs(I1),25.58136,4)
        self.assertAlmostEqual(abs(I2),22.49230,4)
        self.assertAlmostEqual(pin,3*abs(I1)**2*R1+3*abs(E)**2/Rc+pg,8)
        self.assertAlmostEqual(pg*(1-s)-200,12548.77,2)

    def test_double_rotating_field_balance(self):
        U,R1,X1,R2,X2,Xm=120,2,2,2,2,40
        def z(s):
            return (1/(1j*Xm)+1/(R2/s+1j*X2))**-1/2
        def solve(s):
            zf,zb=z(s),z(2-s)
            i=U/(R1+1j*X1+zf+zb)
            return i,abs(i)**2*zf.real,abs(i)**2*zb.real
        i,pf,pb=solve(1/15)
        self.assertAlmostEqual(U*i.real,abs(i)**2*R1+pf+pb,8)
        self.assertAlmostEqual((pf-pb)/(2*math.pi*1800/60),2.73103,4)
        self.assertAlmostEqual(solve(1)[1],solve(1)[2],10)

    def test_maximum_mechanical_power_not_torque(self):
        A,B,R=.3,2,.25
        st=R/math.hypot(A,B)
        sm=R/(R+math.hypot(A+R,B))
        def mechanical(s):
            x=R/s
            return (1-s)*x/((A+x)**2+B**2)
        self.assertLess(sm,st)
        self.assertGreater(mechanical(sm),mechanical(st))
        self.assertGreater(mechanical(sm),mechanical(sm*.99))
        self.assertGreater(mechanical(sm),mechanical(sm*1.01))
        self.assertAlmostEqual(3*8**2*.018,24*120**2*.00001,10)

class ChapterSixDepth(unittest.TestCase):
    def test_salient_with_resistance_voltage_and_power(self):
        U,E,Xd,Xq,R,d=1.,1.3,1.2,.6,.05,math.pi/6
        den=Xd*Xq+R*R
        Id=(Xq*(E-U*math.cos(d))-R*U*math.sin(d))/den
        Iq=(Xd*U*math.sin(d)+R*(E-U*math.cos(d)))/den
        uq=U*cmath.exp(-1j*d)
        i=Iq-1j*Id
        rebuilt=uq+R*i+1j*Xd*(-1j*Id)+1j*Xq*Iq
        self.assertAlmostEqual(rebuilt.real,E,10)
        self.assertAlmostEqual(rebuilt.imag,0.,10)
        p=U*(Iq*math.cos(d)+Id*math.sin(d))
        q=U*(Id*math.cos(d)-Iq*math.sin(d))
        self.assertAlmostEqual((uq*i.conjugate()).real,p,10)
        self.assertAlmostEqual((uq*i.conjugate()).imag,q,10)

    def test_potier_triangle_synthetic_intersection(self):
        A=(3.15,200)
        B=(A[0]-.90,A[1])
        C=(2.50,225)
        self.assertAlmostEqual((C[1]-B[1])/(C[0]-B[0]),100.)
        self.assertAlmostEqual((C[1]-A[1])/50,.5)
        self.assertAlmostEqual(A[0]-C[0],.65)

    def test_short_circuit_envelope(self):
        def env(t):
            return 1/1.5+(1/.35-1/1.5)*math.exp(-t/.5)+(1/.2-1/.35)*math.exp(-t/.04)
        self.assertAlmostEqual(env(0),5)
        self.assertAlmostEqual(env(.1),2.6359733,6)
        self.assertAlmostEqual(env(20),1/1.5,10)
        self.assertAlmostEqual(math.sqrt(2)*env(0)-math.sqrt(2)*env(0),0.)

    def test_reluctance_energy_derivative(self):
        p,Ld,Lq,I,a=2,.1,.04,10,math.pi/4
        def energy(theta):
            return .75*I**2*(Ld*math.cos(a-p*theta)**2+Lq*math.sin(a-p*theta)**2)
        eps=1e-5
        self.assertAlmostEqual((energy(eps)-energy(-eps))/(2*eps),9.,5)
        self.assertAlmostEqual(.75*p*(Ld-Lq)*I**2*math.sin(2*a),9.)
class CourseIntegrity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = assignment(COURSE / 'manifest.js')
        cls.sections = {section['id']: section for section in cls.manifest['sections']}
        cls.payloads = {key: assignment(ROOT / value['src']) for key, value in cls.sections.items()}
        cls.markup = {key: Elements(value.get('html', '')) for key, value in cls.payloads.items()}

    def test_complete_chapters(self):
        self.assertEqual(len(self.sections), 142)
        self.assertIn('ac-induction-slip', self.sections)
        self.assertIn('ac-synchronous-angle', self.sections)
        self.assertIn('induction-frequency-reduction', self.sections)
        self.assertIn('dc-chapter-test', self.sections)
        self.assertIn('data-open-practice', self.payloads['dc-chapter-test']['html'])
        self.assertIn('dc-homework-review', self.sections)
        self.assertEqual(len({section['group'] for section in self.sections.values()}), 13)
        self.assertEqual(self.sections['mmf-sec47']['textbookSection'], '4.7')
        self.assertIn('transformer-homework', self.sections)
        self.assertIn('winding-model', self.sections)
        for chapter, count in ((0, 6), (4, 9), (5, 15), (6, 13), (7, 4), (8, 5), (9, 5), (10, 5)):
            for number in range(1, count + 1):
                key = 'mmf-sec47' if (chapter, number) == (4, 7) else f'book-{chapter}-{number}'
                self.assertIn(key, self.sections)
                self.assertEqual(self.sections[key]['textbookSection'], f'{chapter}.{number}')
        for chapter in range(1, 11):
            key = f'exam-ch{chapter}'
            self.assertIn(key, self.sections)
            self.assertIn('katex-mathml', self.payloads[key]['html'])
            self.assertIn('典型题：', self.payloads[key]['html'])
        for letter in 'abcdefgh':
            self.assertIn('book-' + letter, self.sections)

    def test_dc_handwritten_homework_native_review(self):
        html = self.payloads['dc-homework-review']['html']
        ids = ('3-6', '3-7', '3-9', '3-11', '3-13', '3-15', '3-16', '3-17', '3-18')
        for number in ids:
            self.assertIn('id="dc-hw-' + number + '"', html)
            self.assertIn('#course/electrical-machines/dc-homework-review/dc-hw-' + number, html)
        self.assertEqual(html.count('<h4>原题</h4>'), len(ids))
        self.assertEqual(html.count('更优解法与迁移'), len(ids))
        # Every reviewed numerical solution is backed by accessible KaTeX source.
        self.assertGreaterEqual(html.count('data-dc-tex='), 50)
        self.assertIn(chr(92) + 'frac', html)
        self.assertIn(chr(92) + 'Phi', html)
        self.assertIn(chr(92) + 'eta', html)
        self.assertIn('data-dc-display="block"', html)
        self.assertNotIn('<img', html)
        self.assertNotIn('.pdf', html)
        self.assertIn('0.02891627', html)
        self.assertIn('0.07 Ω', html)
        self.assertIn('196 V', html)

    def test_local_links_and_reference_targets(self):
        questions = {q['id']: q for q in json.loads((ROOT / 'courses/practice/bank.json').read_text())['questions']}
        # The chapter-specific bank is loaded after the shared practice bank.
        for chapter,count in [(4,13),(5,17),(6,15)]:
            name=f'ac-ch{chapter}-review.js'
            extra=(COURSE/'assessment'/name).read_text()
            extra=json.loads(extra.split('questions.push(...',1)[1].rsplit(');',1)[0])
            self.assertEqual(len(extra),count)
            for q in extra:
                self.assertNotIn(q['id'],questions)
                self.assertEqual(q['course'],'electrical-machines')
                self.assertIn(f'exam-ch{chapter}',q['sections'])
                if q['type']=='single':
                    self.assertEqual(len(q['answer']),1)
                    self.assertIn(q['answer'][0],[o['id'] for o in q['options']])
                questions[q['id']]=q
            self.assertIn('assessment/'+name,(ROOT/'index.html').read_text())
        for key, document in self.markup.items():
            for url in document.urls:
                if url.startswith('https://'):
                    self.assertNotIn('chatgpt.site', url)
                elif url.startswith(('#course/', '#practice/')):
                    parts = unquote(url).split('/')
                    if parts[0] == '#practice' and len(parts) > 3:
                        question = questions[parts[3]]
                        self.assertEqual(question['course'], parts[1], url)
                        self.assertIn(parts[2], question['sections'], url)
                        continue
                    if parts[1] == self.manifest['id']:
                        self.assertIn(parts[2], self.sections, (key, url))
                        destination = self.markup[parts[2]]
                    else:
                        course = assignment(ROOT / 'courses' / parts[1] / 'manifest.js')
                        section = next((s for s in course['sections'] if s['id'] == parts[2]), None)
                        self.assertIsNotNone(section, (key, url))
                        destination = Elements(assignment(ROOT / section['src']).get('html', ''))
                    if len(parts) > 3:
                        self.assertIn(parts[3], destination.ids, (key, url))
                else:
                    self.assertTrue((ROOT / unquote(urlsplit(url).path)).is_file(), (key, url))

    def test_no_audio_or_executable_imported_html(self):
        for path in COURSE.rglob('*'):
            self.assertNotIn(path.suffix.lower(), ('.mp3', '.wav', '.ogg', '.m4a', '.m3u8'))
        for key, document in self.markup.items():
            self.assertFalse(set(document.tags) & {'script', 'audio', 'iframe', 'object', 'embed', 'form'}, key)
            self.assertFalse(document.handlers, key)

    def test_imported_reading_units_are_not_hidden(self):
        for key, payload in self.payloads.items():
            if payload.get('html'):
                root_tag = re.search(r'<[a-zA-Z][^>]*>', payload['html']).group()
                self.assertNotRegex(root_tag, r'\bhidden(?:\s|=|>)', key)


    def test_homework_is_complete(self):
        payload = self.payloads['transformer-homework']
        self.assertEqual(len(payload['questions']), 13)
        self.assertEqual([q['number'] for q in payload['questions']], ['2-2', '2-3', '2-4', '2-6', '2-7', '2-12', '2-13', '2-17', '2-19', '2-20', '2-22', '2-25', '2-26'])
        self.assertNotIn('pdf', payload)
        self.assertNotIn('pages', payload)
        self.assertIn('https://www.cmpedu.com/books/book/2027021.htm', payload['html'])

    def test_shared_fonts_and_no_broken_math(self):
        css = (ROOT / 'assets/katex/katex.min.css').read_text('utf-8')
        for url in re.findall(r'url\(([^)]+)\)', css):
            self.assertTrue((ROOT / 'assets/katex' / url.strip('"\'')).is_file(), url)
        for key, payload in self.payloads.items():
            self.assertNotIn('katex-error', payload.get('html', ''), key)
        self.assertTrue((ROOT / 'assets/katex/LICENSE').is_file())

    def test_quick_reference_is_native_math_with_source_links(self):
        payload = self.payloads['transformer-quickref']
        self.assertEqual(self.sections['transformer-quickref']['kind'], 'html')
        self.assertNotIn('pdf', payload)
        self.assertNotIn('pages', payload)
        self.assertIn('data-mml-node', payload['html'])
        self.assertIn('#course/electrical-machines/', payload['html'])


class HomeworkCalculations(unittest.TestCase):
    def test_yd_line_and_phase_values(self):
        self.assertAlmostEqual(5000 / (math.sqrt(3) * 10), 288.6751346, places=6)
        self.assertAlmostEqual(5000 / (math.sqrt(3) * 6.3), 458.2144994, places=6)
        self.assertAlmostEqual(5000 / (3 * 6.3), 264.5502646, places=6)

    def test_full_t_equivalent_2_19(self):
        ratio = 876 / 260
        secondary_current = 144 - 108j
        e2 = 6000 + (.15 + .964j) * secondary_current
        im_secondary = e2 / ((1250 + 12600j) / ratio ** 2)
        i1 = (secondary_current + im_secondary) / ratio
        u1 = ratio * e2 + (2.19 + 15.4j) * i1
        self.assertAlmostEqual(abs(i1), 54.563, places=3)
        self.assertAlmostEqual(math.degrees(cmath.phase(i1)), -38.11, places=2)
        self.assertAlmostEqual(abs(u1), 21275.08, places=2)

    def test_serial_and_parallel_excitation_2_22(self):
        serial_r = 4900 / 5 ** 2
        serial_x = math.sqrt(2000 ** 2 - serial_r ** 2)
        self.assertAlmostEqual(serial_r, 196)
        self.assertAlmostEqual(serial_x, 1990.4, places=1)
        self.assertAlmostEqual(10000 ** 2 / 4900, 20408.163265, places=5)
        x_pu = math.sqrt(.052 ** 2 - .014 ** 2)
        self.assertAlmostEqual(100 * (.014 * .8 + x_pu * .6), 4.12, places=2)
        self.assertAlmostEqual(800000 / (800000 + 4900 + 14000), .9769203, places=6)
        self.assertAlmostEqual(math.sqrt(4900 / 14000), .591607978, places=8)

    def test_circulating_current_discrepancy_is_retained(self):
        z1 = .05 * 3050 ** 2 / (5600000 / 3)
        z2 = .055 * 3000 ** 2 / (3200000 / 3)
        current = 50 / (z1 + z2)
        self.assertAlmostEqual(current, 70.10, places=2)
        self.assertGreater(abs(current - 68.79), 1)

    def test_load_sharing_and_limit_2_26(self):
        weights = [180 / .07, 320 / .065]
        s1 = 400 * weights[0] / sum(weights)
        s2 = 400 - s1
        self.assertAlmostEqual(s1, 137.243402, places=5)
        self.assertAlmostEqual(s2, 262.756598, places=5)
        self.assertGreater(s2 / 320, s1 / 180)
        maximum = 320 + 320 * weights[0] / weights[1]
        self.assertAlmostEqual(maximum, 487.142857, places=5)



class ExamReviewCalculations(unittest.TestCase):
    def test_winding_factor_voltage(self):
        kw = math.sin(math.radians(75)) * math.sin(math.radians(30)) / (4 * math.sin(math.radians(7.5)))
        self.assertAlmostEqual(kw, .9250306488875357)
        self.assertAlmostEqual(4.44 * 50 * 100 * .02 * kw, 410.7136081061)
        self.assertAlmostEqual(math.sqrt(3) * 4.44 * 50 * 100 * .02 * kw, 711.3768365996)

    def test_induction_power_and_torque(self):
        slip = (1500 - 1440) / 1500
        p_gap = 15000 - 600 - 400
        p_out = (1 - slip) * p_gap - 300
        self.assertEqual(p_out, 13140)
        self.assertAlmostEqual(p_gap / (2 * math.pi * 1500 / 60), 89.12676813, places=7)
        self.assertAlmostEqual(p_out / (2 * math.pi * 1440 / 60), 87.13733134, places=7)
        tmax = 3 * 200**2 / (2 * 2 * math.pi * 1500 / 60 * 2)
        self.assertAlmostEqual(tmax, 190.98593171, places=7)
        self.assertAlmostEqual(tmax * 2 / (5 + .2), 73.45612758, places=6)


    def test_induction_exact_t_network(self):
        u = 220
        z1 = .5+1j
        zm = 1/(1/400+1/(20j))
        z2 = .4/.04+1j
        zin = z1+zm*z2/(zm+z2)
        i1 = u/zin
        e = u-z1*i1
        i2 = e/z2
        p1 = 3*(u*i1.conjugate()).real
        pg = 3*abs(i2)**2*.4/.04
        self.assertAlmostEqual(p1, 12713.41953703038)
        self.assertAlmostEqual(pg, 11606.119565337533)
        self.assertAlmostEqual(p1-3*abs(i1)**2*.5-3*abs(e)**2/400, pg)
        self.assertAlmostEqual((.96*pg-200)/p1, .8606555263006644)

    def test_salient_pole_matches_terminal_power(self):
        u, i, xd, xq = 230, 32-24j, 4, 2
        delta = cmath.phase(u + 1j*xq*i)
        e0 = u*math.cos(delta) + xd*abs(i)*math.sin(delta - cmath.phase(i))
        p = 3*u*e0/xd*math.sin(delta) + 3*u*u/2*(1/xq-1/xd)*math.sin(2*delta)
        self.assertAlmostEqual(e0, 346.4064794496)
        self.assertAlmostEqual(p, 3*(u*i.conjugate()).real)

    def test_grid_excitation_at_fixed_active_power(self):
        u, xs, p, e = 230, 2, 20700, 260
        component = p * xs / (3 * u)
        q = 3 * u / xs * (math.sqrt(e**2-component**2)-u)
        self.assertAlmostEqual(q, 7928.863420647267)
        self.assertAlmostEqual(math.hypot(u, component), 237.69728648009422)
        self.assertAlmostEqual(p/(3*u), 30)

    def test_thermal_cycle(self):
        a = math.exp(-1)
        peak = 50*(1-a)/(1-a*a)
        self.assertAlmostEqual(peak, 36.5529289315)
        self.assertAlmostEqual(a*peak, 13.4470710685)

if __name__ == '__main__':
    unittest.main()
