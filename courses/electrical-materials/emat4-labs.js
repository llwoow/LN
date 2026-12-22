(function(){
'use strict';
const q=1.602176634e-19;
const calc={
 density:(net,ni)=>{if(net>=0){let n=(net+Math.hypot(net,2*ni))/2;return {n,p:ni*ni/n}}let p=(-net+Math.hypot(net,2*ni))/2;return {n:ni*ni/p,p}},
 hall:(n,i,b,t)=>i*1e-3*b/(n*q*t*1e-3)*1000
};
window.LN_EMAT4_CALC=calc;
const defs={
 density:{title:'完全电离、非简并热平衡：净掺杂与多数载流子',desc:'题设nᵢ=10¹⁰ cm⁻³，净掺杂浓度可以为正施主或负受主。解电中性与np=nᵢ²，不用重掺杂模型外推。',inputs:[['net','净掺杂（单位10¹⁵ cm⁻³）','',-10,10,1,10]],run:({net})=>{let d=calc.density(net*1e15,1e10);return [['电子浓度',d.n.toExponential(4)+' cm⁻³'],['空穴浓度',d.p.toExponential(4)+' cm⁻³'],['材料状态',net>0?'N型':net<0?'P型':'补偿平衡（净掺杂为0）']]}},
 hall:{title:'霍尔电压幅值与单载流子密度',desc:'单一载流子、均匀磁场的低场理想模型；只计算幅值，不用接线无关的幅值推断载流子符号。',inputs:[['n','载流子密度指数 p（n=10ᵖ）','',20,24,1,22],['i','电流','mA',.5,5,.5,1],['b','磁场','T',.1,1,.1,.1],['t','厚度','mm',.1,1,.1,.1]],run:({n,i,b,t})=>[['霍尔电压幅',(calc.hall(10**n,i,b,t)).toFixed(4)+' mV']]}
};
function mount(root){root.querySelectorAll('[data-emat4-lab]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emat4Lab];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,label,u,min,max,step,value])=>'<label style="display:block;margin:.75rem 0">'+label+' <strong data-v="'+k+'"></strong><input aria-label="'+label+'" type="range" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';let update=()=>{let v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,val])=>el.querySelector('[data-param="'+k+'"]').value=val);update()});update()})}
window.LN_MOUNT_EMAT4=mount;
})();
