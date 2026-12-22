(function(){
'use strict';
const e0=8.8541878128e-12;
const calc={
 pcb:(eps,area,thick,f)=>{let c=e0*eps*area*1e-4/(thick*1e-3);return {c:c*1e12,x:1/(2*Math.PI*f*1e6*c)}},
 mix:(e1,e2,f1)=>({series:1/(f1/e1+(1-f1)/e2),parallel:f1*e1+(1-f1)*e2,ratio:e2/e1})
};
window.LN_EMAT3_CALC=calc;
const defs={
pcb:{title:'层间电容及高频容抗',description:'理想平行板模型，面积和介质厚度均为题设，不适用于所有PCB传输线。',inputs:[['eps','相对介电常数','',2,8,.5,4],['area','面积','cm²',.5,5,.5,1],['thick','介质厚度','mm',.05,.5,.05,.1],['f','频率','MHz',10,200,10,100]],run:({eps,area,thick,f})=>{let d=calc.pcb(eps,area,thick,f);return [['层间电容',d.c.toFixed(2)+' pF'],['容抗',d.x.toFixed(2)+' Ω']]}},
mix:{title:'两组分串/并联的介电常数及局部场',description:'等效层状模型、线性低损耗、无自由界面电荷；不等同随机纳米填料的单一预测。',inputs:[['e1','相1相对介电常数','',1,10,1,2],['e2','相2相对介电常数','',2,20,1,10],['f','相1体积分数','%',10,90,5,50]],run:({e1,e2,f})=>{let d=calc.mix(e1,e2,f/100);return [['串联等效',d.series.toFixed(3)],['并联等效',d.parallel.toFixed(3)],['垂直层面电场比 E₁/E₂',d.ratio.toFixed(3)]]}}
};
function mount(root){root.querySelectorAll('[data-emat3-lab]').forEach(el=>{
 if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emat3Lab];if(!d)return;
 el.innerHTML='<h4>'+d.title+'</h4><p>'+d.description+'</p>'+d.inputs.map(([k,label,unit,min,max,step,value])=>'<label style="display:block;margin:.75rem 0">'+label+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+label+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';
 const update=()=>{const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,val])=>el.querySelector('[data-param="'+k+'"]').value=val);update()});update()})}
window.LN_MOUNT_EMAT3=mount;
})();
