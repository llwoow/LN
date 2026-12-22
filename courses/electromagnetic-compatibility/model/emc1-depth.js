(function(){
'use strict';
const calc={
mode:(i,z1,z2)=>({d:i*.001*(z1-z2),c:i*.001*(z1+z2)/2}),
db:(u1,u2,r1,r2)=>({v:20*Math.log10(u2/u1),p:10*Math.log10((u2*u2/r2)/(u1*u1/r1))}),
noise:(r,t,b)=>Math.sqrt(4*1.380649e-23*t*r*b)*1e6
};
window.LN_EMC1_CALC=calc;
const defs={
mode:{title:'等共模电流下的阻抗不平衡',desc:'两条支路共模电流相同，纯电阻、对同一参考点；不是通用分布参数模型。',inputs:[['i','每线共模电流','mA',.5,5,.5,1],['z1','支路1阻抗','Ω',500,3000,500,2000],['z2','支路2阻抗','Ω',500,3000,500,1000]],run:({i,z1,z2})=>{const a=calc.mode(i,z1,z2);return [['差模电压',a.d.toFixed(2)+' V'],['共模电压',a.c.toFixed(2)+' V'],['差模电流','0 mA']]}},
db:{title:'电压增益与功率增益比较',desc:'纯电阻，电压采用有效值。不同阻抗的功率不能仅按20log电压比。',inputs:[['u1','输入电压','V',.5,5,.5,1],['u2','输出电压','V',.5,5,.5,2],['r1','输入参考电阻','Ω',25,250,25,50],['r2','输出参考电阻','Ω',25,250,25,200]],run:({u1,u2,r1,r2})=>{const a=calc.db(u1,u2,r1,r2);return [['电压增益',a.v.toFixed(2)+' dB'],['功率增益',a.p.toFixed(2)+' dB']]}},
noise:{title:'电阻开路热噪声和测量带宽',desc:'经典热平衡白噪声模型，不含接收机其他本底。',inputs:[['r','电阻','Ω',10,200,10,50],['t','温度','K',200,400,25,300],['b','带宽','Hz',100000,2000000,100000,1000000]],run:({r,t,b})=>[['开路噪声有效值',calc.noise(r,t,b).toFixed(3)+' μV']]}
};
function mount(root){root.querySelectorAll('[data-emc1-depth]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emc1Depth];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,l,u,min,max,step,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+l+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';function update(){const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMC1_DEPTH=mount;
})();
