(function(){
'use strict';
const NA=6.02214076e23;
const calc={
 crystal:(z,m,a,h,k,l)=>({rho:z*m*1e-3/(NA*(a*1e-9)**3),d:(h||k||l)?a/Math.hypot(h,k,l):null}),
 thermal:(p,r,c,t)=>({final:p*r,tau:r*c,temp:p*r*(1-Math.exp(-t/(r*c)))}),
 stress:(E,a,d,fix)=>-E*1e9*a*1e-6*d*fix/1e6
};
window.LN_EMAT2_CALC=calc;
const defs={
 crystal:{title:'立方晶胞密度与晶面间距',desc:'Z为有效原子数；单元素立方晶胞和题设M、a，不适用于所有复杂或非立方结构。',inputs:[['z','有效原子数 Z','',1,4,1,4],['m','摩尔质量','g/mol',20,100,.001,63.546],['a','晶胞边长','nm',.2,.6,.0005,.3615],['h','h','',0,4,1,2],['k','k','',0,4,1,0],['l','l','',0,4,1,0]],run:({z,m,a,h,k,l})=>{let d=calc.crystal(z,m,a,h,k,l);return [['晶体密度',d.rho.toFixed(1)+' kg/m³'],['晶面间距',d.d===null?'(000)不定义':d.d.toFixed(5)+' nm']]}},
 thermal:{title:'一节点热网络的温升',desc:'单一均温节点、恒定功率、热阻热容；不代表内部热点的实测温度。',inputs:[['p','功耗','W',1,10,1,5],['r','总热阻','K/W',1,10,1,4],['c','热容','J/K',5,30,5,10],['t','时间','s',0,200,5,40]],run:({p,r,c,t})=>{let d=calc.thermal(p,r,c,t);return [['最终温升',d.final.toFixed(2)+' K'],['热时间常数',d.tau.toFixed(1)+' s'],['当前温升',d.temp.toFixed(2)+' K']]}},
 stress:{title:'完全约束与自由膨胀的一维应力',desc:'小变形线弹性，拉为正；约束比例仅为用来对比自由和完全约束的教学参数。',inputs:[['E','弹性模量','GPa',50,200,10,100],['a','线膨胀系数','10⁻⁶/K',5,40,5,20],['d','温升','K',0,100,10,50],['fix','约束程度','%',0,100,25,100]],run:({E,a,d,fix})=>[['模型应力',calc.stress(E,a,d,fix/100).toFixed(2)+' MPa']]}
};
function mount(root){root.querySelectorAll('[data-emat2-lab]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emat2Lab];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,l,u,min,max,step,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+l+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';function update(){const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMAT2=mount;
})();
