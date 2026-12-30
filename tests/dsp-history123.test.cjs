// Numeric and endpoint smoke for the restored source experiments (no network or user data).
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.resolve(__dirname,'..'),script=fs.readFileSync(path.join(root,'courses/digital-signal-processing/history123.js'),'utf8');
const ctx={document:{body:null,addEventListener(){}},MutationObserver:class{observe(){}},console};
vm.createContext(ctx);vm.runInContext(script.replace('scan(document.body);new MutationObserver','globalThis.__historyLabs=lab;globalThis.__historySpec=spec;globalThis.__historyDft=dft;globalThis.__historyConv=conv;scan(document.body);new MutationObserver'),ctx);
const labs=ctx.__historyLabs;let count=0;
for(const [name,[controls,draw]] of Object.entries(labs)){
 let defaults=Object.fromEntries(controls.map(c=>[c.k,c.val]));let cases=[defaults];for(const c of controls){const vals=c.type==='checkbox'?[true,false]:c.type==='select'?c.opts:[c.min,c.max];for(const v of vals)cases.push({...defaults,[c.k]:v});}
 for(const v of cases){let h=draw(v);assert(typeof h==='string'&&h.length>8,name);assert(!/\bNaN\b|undefined/.test(h),`${name}: ${JSON.stringify(v)}`);assert(!/Infinity/.test(h),`${name}: invalid infinity`);count++;}
}
assert.deepEqual(Array.from(ctx.__historyConv([1,2,3],[1,2])),[1,4,7,6]);
assert(ctx.__historySpec(180,100).includes('重叠 20 Hz'));
assert(ctx.__historySpec(200,100).includes('临界条件'));
let z=ctx.__historyDft([2,1,3,4],Math.PI/2);assert(Math.abs(z[0]+1)<1e-10&&Math.abs(z[1]-3)<1e-10);
console.log(JSON.stringify({labs:Object.keys(labs).length,endpointTests:count,ok:true}));
