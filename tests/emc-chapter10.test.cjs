'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'../courses/electromagnetic-compatibility');
let src=fs.readFileSync(path.join(root,'model/emc-labs.js'),'utf8');
src=src.replace('window.LN_MOUNT_EMC_LABS=mount;','window.LN_MOUNT_EMC_LABS=mount;window.ch10Test={specs,ch6Quizzes};');
const ctx={window:{},document:{createElement:()=>({className:'',innerHTML:''})}};
vm.runInNewContext(src,ctx);
const {specs,ch6Quizzes}=ctx.window.ch10Test;
const ids=Object.keys(specs).filter(k=>k.startsWith('ch10-'));
assert.equal(ids.length,12);
function run(id,over={}){const s=specs[id],p=Object.fromEntries(s.inputs.map(x=>[x.key,x.value]));return s.run({...p,...over});}
for(const id of ids){const s=specs[id],r=run(id);assert.ok(r.text&&!/NaN|Infinity/.test(r.text),id);assert.ok(r.plot.innerHTML.includes('<svg'),id);for(const i of s.inputs){for(const v of i.options?[0,i.options.length-1]:[i.min,i.max]){const r=run(id,{[i.key]:v});assert.ok(!/NaN|Infinity/.test(r.text),id+' '+i.key);}}}
assert.match(run('ch10-harmonic').text,/THD=30%/);
assert.match(run('ch10-pulse',{p:1}).text,/11次/);
assert.match(run('ch10-tune',{target:2}).text,/250 Hz/);
assert.match(run('ch10-cmdm').text,/UDM=0 mV/);
assert.match(run('ch10-energy',{r:0,t:.5}).text,/最大代数电压 3 p.u./);
assert.match(run('ch10-reflection',{m:1}).text,/终端电压 2 p.u./);
assert.match(run('ch10-reflection',{m:2}).text,/终端电压 0 p.u./);
assert.match(run('ch10-split').text,/250 A/);
assert.match(run('ch10-composite').text,/幅值比 25%/);
const groups=['ch10-q1','ch10-q2','ch10-q3','ch10-q4','ch10-review'];
assert.deepEqual(groups.map(k=>ch6Quizzes[k].length),[5,5,5,5,10]);
for(const key of groups)for(const [question,options,answer,explanation] of ch6Quizzes[key]){assert.ok(question&&explanation);assert.ok(Number.isInteger(answer)&&answer>=0&&answer<options.length);}
const manifest=fs.readFileSync(path.join(root,'manifest.js'),'utf8');assert.ok(manifest.includes('emc-10-review'));
for(const n of ['1','2','3','4','review']){const lesson=fs.readFileSync(path.join(root,'lessons','emc-10-'+n+'.js'),'utf8');assert.ok(lesson.includes('data-ch6-quiz'));assert.ok(lesson.includes('data-emc-lab'));}
console.log('EMC chapter 10: 12 lab default/boundary states, numerical checkpoints, 30 questions and routes passed.');
