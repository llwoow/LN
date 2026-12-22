(function(){
'use strict';
const calc={
chain:(r,i)=>({chain:[r[0]*(i[0]+i[1]+i[2])*.001,(r[0]*(i[0]+i[1]+i[2])+r[1]*(i[1]+i[2]))*.001,(r[0]*(i[0]+i[1]+i[2])+r[1]*(i[1]+i[2])+r[2]*i[2])*.001],star:r.map((x,k)=>x*i[k]*.001)}),
iso:(f,c,r,u)=>{const q=2*Math.PI*f*c*1e-12*r;return u*q/Math.hypot(1,q)*1000},
cmrr:(u,db)=>u/10**(db/20)*1000
};
window.LN_EMC3_CALC=calc;
const defs={
chain:{title:'串联和并联单点参考的电位',desc:'低频电阻模型，电流朝共同参考点G回流。各地段/独立回线电阻相同。',inputs:[['r','各地线段电阻','mΩ',1,50,1,10],['a','支路A电流','mA',0,100,10,10],['b','支路B电流','mA',0,100,10,20],['c','支路C电流','mA',0,200,10,100]],run:({r,a,b,c})=>{const d=calc.chain([r,r,r],[a,b,c]);return [['串联A/B/C',d.chain.map(x=>x.toFixed(2)).join(' / ')+' mV'],['并联A/B/C',d.star.map(x=>x.toFixed(2)).join(' / ')+' mV']]}},
iso:{title:'隔离寄生电容引起的剩余耦合',desc:'串联理想电容与接收电阻；指定频率小信号，并非安规试验。',inputs:[['f','频率（对数）','log₁₀ Hz',3,6,1,3],['c','绕组间等效电容','pF',5,100,5,20],['r','输入电阻','Ω',1000,20000,1000,10000],['u','扰动有效值','V',.1,2,.1,1]],run:({f,c,r,u})=>[['频率',(10**f).toFixed(0)+' Hz'],['剩余扰动',calc.iso(10**f,c,r,u).toFixed(2)+' mV']]},
cmrr:{title:'有限CMRR的输入等效误差',desc:'纯共模、线性且未超共模输入范围，所选频率下的CMRR。真实差模需另外计算。',inputs:[['u','共模输入','mV',10,200,10,100],['db','CMRR','dB',40,100,10,80]],run:({u,db})=>[['输入等效误差',calc.cmrr(u,db).toFixed(2)+' μV']]}
};
function mount(root){root.querySelectorAll('[data-emc3-depth]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emc3Depth];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,l,u,min,max,step,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+l+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';function update(){const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMC3_DEPTH=mount;
})();
