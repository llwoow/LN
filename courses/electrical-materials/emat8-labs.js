(function(){
'use strict';
const calc={
peak:(m,i,angle)=>m<=i?null:.9*.154/(Math.sqrt(m*m-i*i)*Math.PI/180*Math.cos(angle*Math.PI/360)),
dsc:(p,w,b,m)=>{const t=w/(b/60),q=p*.001*t;return {t,q,h:q/(m*.001)}}
};
window.LN_EMAT8_CALC=calc;
const defs={
peak:{title:'高斯峰宽校正与相干域尺寸',desc:'题设Cu Kα λ=.154 nm，K=.9；同角度标样、忽略应变。仅为高斯模型。',inputs:[['m','测量半高宽','°',.1,1,.05,.4],['i','仪器半高宽','°',.1,.8,.05,.2],['angle','2θ','°',20,100,5,60]],run:({m,i,angle})=>{const d=calc.peak(m,i,angle);return [['校正尺寸',d===null?'当前仪器分辨率不足，无法由此模型分离':'约 '+d.toFixed(2)+' nm']]}},
dsc:{title:'DSC矩形净峰热量与比焓',desc:'固定升温速率；基线已扣除。实际峰需对净热流积分。',inputs:[['p','净热流','mW',1,10,1,4],['w','温度跨度','K',5,50,5,20],['b','升温速率','K/min',5,30,5,10],['m','样品质量','mg',5,50,5,10]],run:({p,w,b,m})=>{const d=calc.dsc(p,w,b,m);return [['持续时间',d.t.toFixed(1)+' s'],['热量',d.q.toFixed(3)+' J'],['质量比焓',d.h.toFixed(2)+' J/g']]}}
};
function mount(root){root.querySelectorAll('[data-emat8-depth]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emat8Depth];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,l,u,min,max,step,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+l+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';function update(){const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMAT8_DEPTH=mount;
})();
