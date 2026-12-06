const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const file = path.join(__dirname,'../courses/electromagnetic-compatibility/model/emc-labs.js');
const src = fs.readFileSync(file,'utf8').replace('window.LN_MOUNT_EMC_LABS=mount;', 'window.LN_MOUNT_EMC_LABS=mount; window.__chapter6={specs,ch6Quizzes,c6z};');
const window = {};
const document = {createElement(){ return {className:'', innerHTML:''}; }};
vm.runInNewContext(src,{window,document,Math,Number,Map});
const {specs,ch6Quizzes,c6z}=window.__chapter6;
const ids=['ch6-site','ch6-grid','ch6-lisn-path','ch6-lisn-z','ch6-filter','ch6-wave','ch6-cdn-path','ch6-cdn-divider','ch6-helmholtz'];
for (const id of ids) {
  const spec=specs[id]; assert.ok(spec,id);
  const values=Object.fromEntries(spec.inputs.map(i=>[i.key,i.value]));
  const states=[values];
  for (const input of spec.inputs) {
    for (const value of input.options?input.options.map((_,j)=>j):[input.min,input.max]) states.push({...values,[input.key]:value});
  }
  for (const values of states) {
    const state=spec.run(values);
    assert.ok(state.text && !/NaN|Infinity/.test(state.text),id+': invalid output');
    assert.ok(state.plot.innerHTML.includes('<svg'),id+': missing diagram');
  }
}
assert.match(specs['ch6-cdn-divider'].run({m:0}).text,/1\.94 V/);
assert.match(specs['ch6-cdn-divider'].run({m:1}).text,/64\.52 V/);
assert.match(specs['ch6-helmholtz'].run({n:100,i:2,r:.5}).text,/286\.22 A\/m/);
assert.ok(c6z(5000,50,100).z>49 && c6z(5000,50,100).z<51);
assert.equal(ch6Quizzes['ch6-q-all'].length,5);
for(const qs of Object.values(ch6Quizzes)) for(const q of qs) assert.ok(q[2]>=0 && q[2]<q[1].length);
console.log('Chapter 6: numerical models, all discrete states, range endpoints and question keys checked.');
