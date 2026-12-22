(function(){
'use strict';
const e0=8.8541878128e-12;
const calc={dielectric:(eps,e)=>.5*e0*eps*(e*1e6)**2/1e6,seriescap:(a,b)=>a*b/(a+b)};
window.LN_EMAT7_CALC=calc;
const defs={
 dielectric:{title:'理想介质的工作场强与储能',desc:'线性、均匀、低损耗模型；字段只为教学假设，不是装置耐压、安全或试验操作建议。',inputs:[['eps','相对介电常数','',2,30,1,4],['e','假设工作场强','MV/m',10,150,10,100]],run:({eps,e})=>[['理想体积储能密度',calc.dielectric(eps,e).toFixed(4)+' J/cm³']]},
 seriescap:{title:'两电极界面容量与全电池模型',desc:'将两个理想电极界面电容串联，分别使用正负极的有效界面值。',inputs:[['a','正极界面电容','F',50,400,50,200],['b','负极界面电容','F',50,400,50,200]],run:({a,b})=>[['全器件等效电容',calc.seriescap(a,b).toFixed(2)+' F']]}
};
function mount(root){root.querySelectorAll('[data-emat7-lab]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emat7Lab];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,l,u,min,max,step,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+l+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';function update(){const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'}el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMAT7=mount;
})();
