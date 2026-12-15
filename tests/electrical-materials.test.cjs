'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const ctx = vm.createContext({window:{}});
for(const f of ['courses/electrical-materials/manifest.js','courses/electrical-materials/knowledge-map.js']){
  vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
}
const course = ctx.window.LN_ELECTRICAL_MATERIALS;
const map = ctx.window.LN_ELECTRICAL_MATERIALS_MAP;
const bookIds=new Set(course.sections.filter(s=>s.textbookSection).map(s=>s.id));
assert.equal(bookIds.size,29);
assert.equal(course.sections.filter(s=>s.kind==='outline').length,16);
for(const id of ['em-test-summary','em-test-fill','em-test-short','em-test-review','em-thermoelectric','em-exam-20261204'])assert(course.sections.some(s=>s.id===id&&s.kind==='html'));
// The original 36 routes (including SEM depth) must survive; chapter 8 adds seven supplemental readings.
const originalIds=["em-1-1","em-1-2","em-1-3","em-2-1","em-2-2","em-2-3","em-2-4","em-2-5","em-3-1","em-3-2","em-3-3","em-3-4","em-4-1","em-4-2","em-4-3","em-4-4","em-4-5","em-5-1","em-5-2","em-5-3","em-5-4","em-6-1","em-6-2","em-6-3","em-6-4","em-7-1","em-7-2","em-7-3","em-7-4","em-test-summary","em-test-fill","em-test-short","em-test-review","em-thermoelectric","em-exam-20261204","em-sem-depth"];
assert.equal(originalIds.length,36);
assert.deepEqual(new Set(course.sections.map(s=>s.id)), new Set([...originalIds,...Array.from({length:7},(_,i)=>'em-8-'+(i+1))]));
for(let i=1;i<=7;i++)assert(course.sections.some(s=>s.id==='em-8-'+i&&s.kind==='html'&&!s.textbookSection));
const found = new Set();
for(const s of course.sections) {
  if(s.kind==='outline'){assert(!s.src);found.add(s.id);continue;}
  assert.equal(s.kind, 'html');
  assert(!found.has(s.id));
  found.add(s.id);
  const lesson = fs.readFileSync(path.join(root,s.src), 'utf8');
  const child = vm.createContext({window:{}});
  vm.runInContext(lesson,child,{filename:s.src});
  const html = child.window.LN_LESSONS[course.id+'/'+s.id].html;
  assert(/<h2[ >]/.test(html), s.id+' lacks a real reading title');
  if(s.textbookSection)assert(!html.includes('reading-reference'), s.id+' repeats a course-level reference');
}
const visibleIds = course.sections.filter(s => s.kind !== 'outline').map(s => s.id);
assert.deepEqual(new Set(Array.from(map.nodes, node => node.section)), new Set(visibleIds));
for(const n of map.nodes) assert(found.has(n.section));
for(const e of map.links){assert(found.has(e.from)&&found.has(e.to)&&e.description);}
const toc = JSON.parse(fs.readFileSync(path.join(root,'courses/electrical-materials/curriculum.json'),'utf8'));
assert.equal(toc.chapters.length,7);
assert.equal(toc.chapters.reduce((n,c)=>n+c.sections.length,0),29);
const bank = JSON.parse(fs.readFileSync(path.join(root,'courses/practice/bank.json'),'utf8'));
const materialQs = bank.questions.filter(q=>q.course===course.id);
assert(materialQs.length>=7);
for(const q of materialQs) assert(q.sections.every(id=>found.has(id)),q.id);
const x = 0.004/(0.2*0.01);
assert.equal(x,2);assert.equal(x*8,16);assert.equal(x*2,4);
assert.equal((400/(2e-6))/(0.1/100)/1e9,200);
const resource=JSON.parse(fs.readFileSync(path.join(root,'courses/resources/catalog.json'),'utf8'));
assert(resource.resources.some(r=>r.targets.some(t=>t.course===course.id)));
console.log('Material textbook outlines, authored readings, supplied-test routes, native practice and model values verified.');

const labCtx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(root,'courses/electrical-materials/mobility-lab.js'),'utf8'),labCtx);
const {calculate,defaults}=labCtx.window.LN_MobilityLab;
const a=calculate(defaults),z=calculate({...defaults,E:0}),r=calculate({...defaults,E:-1000}),b=calculate({...defaults,logN:17});
assert(Math.abs(a.vn+135)<1e-10);assert(Math.abs(a.vp-48)<1e-10);assert(Math.abs(a.sigma-0.000293198324022)<1e-12);
assert.equal(z.j,0);assert.equal(z.sigma,a.sigma);assert.equal(r.j,-a.j);assert.equal(r.vn,-a.vn);assert.equal(r.sigma,a.sigma);assert.equal(b.vn,a.vn);assert(b.sigma>a.sigma);assert(Math.abs(a.rho*a.sigma-1)<1e-12);
console.log('Mobility direction, SI conversion, zero field and density invariants verified.');

// Verify the new computational models independently of their DOM controls.
const decCtx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(root,'courses/electrical-materials/materials-dec04-labs.js'),'utf8'),decCtx);
const {carrier,contact}=decCtx.window.LNMaterialsDec04;
const N=carrier('n',16),P=carrier('p',16);
assert(Math.abs(N.n*N.p/2.25e20-1)<1e-12);
assert(Math.abs(N.n-N.p-1e16)<10);
assert(Math.abs(P.p-P.n-1e16)<10);
assert.equal(N.n,P.p);assert.equal(N.p,P.n);
assert.equal(N.shift,-P.shift);assert(Math.abs(N.shift-0.34866)<1e-5);
assert(Math.abs(carrier('n',10).shift)<0.02);
assert(carrier('n',17).shift>N.shift);
assert(contact(30).d.includes(' A64 64 0 0 1 '));
assert(contact(165).d.includes(' A64 64 0 1 1 '));
assert.equal(materialQs.filter(q=>q.id.startsWith('materials-dec04-')).length,5);
console.log('December thermoelectric and semiconductor review routes, mass-action/electroneutrality, Fermi shift, wetting geometry and native practice verified.');
