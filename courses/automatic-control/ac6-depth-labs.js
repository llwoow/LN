(function(){
'use strict';
const deg=180/Math.PI;
const calc={
 lead:(a,k)=>{const w=Math.sqrt((-1+Math.sqrt(1+4*k*k/a))/2);const t=1/(w*Math.sqrt(a));const phase=Math.asin((1-a)/(1+a))*deg;return {w,t,phase,pm:90-Math.atan(w)*deg+phase,high:1/a}},
 lag:(beta,t)=>{const f=w=>beta*Math.hypot(1,t*w)/(Math.hypot(1,beta*t*w)*w*Math.hypot(1,w));let lo=1e-8,hi=100;for(let n=0;n<80;n++){const w=(lo+hi)/2;if(f(w)>1)lo=w;else hi=w}const w=(lo+hi)/2;return {w,pm:90-Math.atan(w)*deg+(Math.atan(t*w)-Math.atan(beta*t*w))*deg,ess:1/beta}},
 feedback:(kv)=>{const xi=(1+4*kv)/4,wn=2;return {xi,wn,overshoot:xi<1?100*Math.exp(-Math.PI*xi/Math.sqrt(1-xi*xi)):0}}
};
window.LN_AC6_DEPTH_CALC=calc;
const defs={
lead:{title:'超前校正：给定α，计算精确新交越',description:'对象K/[s(s+1)]，把超前峰值放到新交越；精确计算环路频响。不代表所有时域/执行器要求均通过。',inputs:[['a','α',.05,.9,.05,.2],['k','K',1,20,1,10]],run:({a,k})=>{let d=calc.lead(a,k);return [['新交越',d.w.toFixed(5)+' rad/s'],['时间常数 T',d.t.toFixed(5)+' s'],['最大超前',d.phase.toFixed(3)+'°'],['相位裕度',d.pm.toFixed(3)+'°'],['高频增益',d.high.toFixed(3)]]}},
lag:{title:'滞后校正：低频误差与交越裕度',description:'对象1/[s(s+1)]，C=β(1+Ts)/(1+βTs)；单位斜坡误差按稳定闭环求。',inputs:[['beta','β',1,10,1,5],['t','T (s)',1,30,1,10]],run:({beta,t})=>{let d=calc.lag(beta,t);return [['精确交越',d.w.toFixed(5)+' rad/s'],['相位裕度',d.pm.toFixed(3)+'°'],['单位斜坡误差',d.ess.toFixed(3)]]}},
feedback:{title:'速度反馈改变二阶阻尼比',description:'对象4/[s(s+1)]，局部负反馈kᵥs、外部单位反馈。',inputs:[['kv','kᵥ',0,1,.05,.5]],run:({kv})=>{let d=calc.feedback(kv);return [['自然频率',d.wn.toFixed(2)+' rad/s'],['阻尼比',d.xi.toFixed(3)],['标准阶跃超调',d.overshoot.toFixed(2)+'%']]}}
};
function mount(root){root.querySelectorAll('[data-ac6-depth]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.ac6Depth];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.description+'</p>'+d.inputs.map(([k,label,min,max,step,value])=>'<label style="display:block;margin:.75rem 0">'+label+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+label+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';
const update=()=>{const v={};d.inputs.forEach(([k])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,min,max,step,val])=>el.querySelector('[data-param="'+k+'"]').value=val);update()});update()})}
window.LN_MOUNT_AC6_DEPTH=mount;
})();
