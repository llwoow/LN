'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../courses/digital-signal-processing/history567.js'),'utf8');
let callback,visited=0;
class Element {
  hasAttribute(name){assert.equal(name,'data-dsp-restore');visited++;return false}
  querySelectorAll(){return []}
}
const document={querySelectorAll(){return []},documentElement:new Element()};
class MutationObserver {constructor(fn){callback=fn}observe(){}}
vm.runInNewContext(source,{document,Element,MutationObserver});
const form=new Element();form.matches={name:'matches'};form.querySelectorAll={name:'querySelectorAll'};
assert.doesNotThrow(()=>callback([{addedNodes:[form,{}]}]));
assert.equal(visited,1);
console.log('DSP history567 observer tolerates form controls shadowing DOM method names.');
