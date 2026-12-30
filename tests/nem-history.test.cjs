'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const repo=(f)=>fs.readFileSync(path.join(root,f),'utf8');
const context=vm.createContext({window:{}});
const js=repo('courses/new-energy-materials/lessons/nem-4-interactions.js');
vm.runInContext(js.replace('window.LN_MOUNT_NEM4=mount;','window.__historical={definitions,fuelcells};window.LN_MOUNT_NEM4=mount;'),context);
const {definitions,fuelcells}=context.window.__historical;
const oracle=[
 ['history-hydrogen-density',{total:100,h:5},['5.00 wt%','6.00 MJ/kg']],
 ['history-water-balance',{v:1},['0.804 L','0.500 m³']],
 ['history-nernst',{h:1,o:1},['1.2290 V','0.00 mV']],
 ['history-pv-eff',{v:.65,j:40,ff:80},['20.80 mW/cm²','20.80%']],
 ['history-trpl',{tau:80},['80 ns','36.79%']],
 ['history-soh',{h:80,r:20},['3200 mAh','800 mAh','1000 mAh','6.40 小时']],
 ['history-battery-eff',{c:4,d:3.5,q:100},['100.00%','87.50%','0.875']],
 ['history-battery-voltage',{p:4,n:0},['4.00 V','4.00 Wh']]
];
let bounds=0;
for(const [model,inputs,expected] of oracle){
 const d=definitions[model];assert.ok(d,model);assert.deepEqual(Array.from(d.run(inputs),x=>x[1]),expected,model);
 for(const [key,label,unit,min,max,step,initial] of d.inputs){
  for(const v of [min,max]){
   const state={...inputs,[key]:v};const out=d.run(state).flat().join(' ');
   assert.ok(!/NaN|Infinity|undefined/.test(out),model+' '+key+'='+v);
   if(d.graph)assert.ok(!/NaN|Infinity|undefined/.test(d.graph(state)),model+' graph');
   bounds++;
  }
 }
}
assert.deepEqual(Object.keys(fuelcells),['PEMFC','AFC','PAFC','MCFC','SOFC','DMFC']);
for(const [name,d] of Object.entries(fuelcells)){
 assert.equal(d.direction,['AFC','MCFC','SOFC'].includes(name)?'left':'right');
 assert.ok(d.ion&&d.a.includes('e⁻')&&d.c.includes('e⁻')&&d.water,name);
}
const compare=definitions['history-battery-eff'].run({c:2.5,d:4.5,q:100});
assert.equal(compare[1][1],'180.00%'); // deliberately open-system teaching example, not a normal complete cycle.
const p=definitions['history-nernst'].run({h:2,o:1});
assert.equal(p[0][1],'1.2379 V');
const files=['nem-1-4','nem-2-6','nem-3-1','nem-3-2','nem-3-3','nem-3-9','nem-4-1','nem-4-2','nem-4-5','nem-4-8','nem-5-1','nem-5-2','nem-5-3','nem-6-1'];
let count=0,math=0;
for(const page of files){
 const raw=repo('courses/new-energy-materials/lessons/'+page+'.js');
 const data=JSON.parse(raw.split(']=')[1].replace(/;\s*$/,''));
 const m=data.html.match(/<div class="ln-source-reading nem-history-reading">/g);
 assert.equal(m?.length,1,page);
 const pieces=data.html.split('<h3 class="nem-prior-ln-marker">此前 LN 正文及补充讲解（保留）</h3>');
 const source=page==='nem-5-1'?data.html.slice(data.html.indexOf('<div class="ln-source-reading nem-history-reading">'),data.html.indexOf('<h3>原有 LN 补充讲解与拓展</h3>')):pieces[0];
 assert.ok(!/|当前值不可用|当前所选项不可用|原公式待核|你的答案[：:]|本次评分|模拟评分|sandbox:/g.test(source),page);
 count+=(source.match(/class="nem-history-original"/g)||[]).length;
 math+=(source.match(/application\/x-tex/g)||[]).length;
}
assert.equal(count,33);assert.equal(math,319);
console.log('New energy history: '+count+' blocks, '+math+' formulas, '+oracle.length+' numerical oracles, '+bounds+' bounds and 6 fuel cell modes PASS');
