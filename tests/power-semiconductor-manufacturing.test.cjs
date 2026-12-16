const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const t=read('courses/power-semiconductors/technology.html'),d=read('courses/power-semiconductors/devices.html');
for(const x of ['data-lesson="wafer-materials"','data-lesson="wafer-fabrication"','data-lesson="junction-termination"','k₀=Cₛ/Cₗ','中子嬗变掺杂','气相掺杂','CZ','FZ','边缘倒圆','p-body','Ti/Ni/Ag','JTE']) assert.ok(t.includes(x),x);
for(const x of ['data-lesson="power-diodes"','FRED','FRD','Iᵣᵣₘ','三角近似'])assert.ok(d.includes(x),x);
for(const x of ['cz-fz-growth.svg','sic-mosfet-scale.svg','termination-methods.svg']){assert.ok(t.includes(x));let img=read('courses/power-semiconductors/assets/'+x);assert.ok(img.includes('xmlns="http://www.w3.org/2000/svg"'));assert.ok(img.includes('<title'));assert.ok(img.includes('<desc'));}
assert.equal((t.match(/<section data-lesson=/g)||[]).length,4);
assert.equal((d.match(/<section data-lesson=/g)||[]).length,6);
assert.ok(!t.includes('<div class="math-block">\\\\['));assert.ok(!d.includes('<div class="math-block">\\\\['));assert.ok(!t.includes('/mnt/data/'));assert.ok(!d.includes('/mnt/data/'));
console.log('Power semiconductor manufacturing additions: source sections and vector illustrations present.');
