(function(){
'use strict';
const calc={
source:(vs,r0,r1,r2)=>{const p=r1*r2/(r1+r2);return vs*p/(r0+p)},
phase:(c,l,ph)=>{const a=ph*Math.PI/180;return {near:Math.hypot(c-l*Math.cos(a),l*Math.sin(a)),far:Math.hypot(c+l*Math.cos(a),l*Math.sin(a))}},
transfer:(z,l,i)=>z*.001*l*i*.001*1000
};
window.LN_EMC2_CALC=calc;
const defs={
source:{title:'共用电源内阻和两个并联负载',desc:'低压直流稳态、纯电阻模型；真实频率相关阻抗需另建模型。',inputs:[['vs','理想电源','V',6,24,1,12],['r0','公共内阻','Ω',0,2,.1,.5],['r1','变化负载','Ω',3,24,3,3],['r2','受扰负载','Ω',3,24,3,12]],run:({vs,r0,r1,r2})=>[['公共节点电压',calc.source(vs,r0,r1,r2).toFixed(3)+' V'],['两负载均为R₂时',calc.source(vs,r0,r2,r2).toFixed(3)+' V']]},
phase:{title:'容性和感性串扰的近远端相量合成',desc:'短线弱耦合的近远端极性模型。输入为两种单独贡献的幅值及相位差。',inputs:[['c','容性贡献','mV',0,10,1,3],['l','感性贡献','mV',0,10,1,2],['ph','相位差','°',0,180,15,0]],run:({c,l,ph})=>{const a=calc.phase(c,l,ph);return [['近端幅值',a.near.toFixed(3)+' mV'],['远端幅值',a.far.toFixed(3)+' mV']]}},
transfer:{title:'屏蔽层电流与转移阻抗',desc:'假设短线、同频、均匀电流和转移阻抗；不代表完整负载响应。',inputs:[['z','转移阻抗','mΩ/m',1,50,1,10],['l','有效长度','m',.5,5,.5,2],['i','屏蔽电流','mA',1,50,1,10]],run:({z,l,i})=>[['感应差模电压',calc.transfer(z,l,i).toFixed(3)+' mV']]}
};
function mount(root){root.querySelectorAll('[data-emc2-depth]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emc2Depth];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,l,u,min,max,step,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+l+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';function update(){const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMC2_DEPTH=mount;
})();
