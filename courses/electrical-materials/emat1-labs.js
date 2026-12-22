(function(){
'use strict';
const calc=(p,u,r)=>{let i=p*1000/u,loss=i*i*r;return {i,loss,source:p*1000+loss,eff:p*1000/(p*1000+loss)*100}};
window.LN_EMAT1_CALC=calc;
function mount(root){root.querySelectorAll('[data-emat1-lab="power"]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const inputs=[['p','负载目标功率','kW',1,20,1,10],['u','负载端电压','V',100,1000,100,1000],['r','整条线路等效电阻','Ω',.5,5,.5,2]];el.innerHTML='<h4>输电电流、热损耗与理想效率</h4><p>单路数学模型，假设负载端目标电压与功率均能达到；源端功率等于负载功率加线路损耗。不代表实际高压操作或设备选型。</p>'+inputs.map(([k,l,u,min,max,s,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input aria-label="'+l+'" type="range" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+s+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';
function update(){let v={};inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});let d=calc(v.p,v.u,v.r);el.querySelector('output').innerHTML='<dl><dt>线路电流</dt><dd>'+d.i.toFixed(1)+' A</dd><dt>线路I²R损耗</dt><dd>'+d.loss.toFixed(1)+' W</dd><dt>源端功率</dt><dd>'+d.source.toFixed(1)+' W</dd><dt>理想线路效率</dt><dd>'+d.eff.toFixed(2)+'%</dd></dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{inputs.forEach(([k,l,u,min,max,s,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMAT1=mount;
})();
