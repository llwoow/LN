(function(){
'use strict';
const mu0=4*Math.PI*1e-7;
const calc={
 demag:(chi,n)=>chi/(1+n*chi),
 eddy:(f,d,b)=>f*f*d*d*b*b,
 magnet:(br,mu)=>({h:br/(2*mu0*mu)/1000,b:br/2,bh:br*br/(4*mu0*mu)/1000})
};
window.LN_EMAT6_CALC=calc;
const defs={
 demag:{title:'线性椭球退磁模型',desc:'H_int=H_applied−N_dM，线性均匀磁化近似。无饱和和磁滞。',params:[['chi','内禀磁化率','',100,2000,100,1000],['n','退磁因子','',0,.3,.01,.01]],run:({chi,n})=>[['表观磁化率',calc.demag(chi,n).toFixed(2)]]},
 eddy:{title:'经典涡流相对损耗（其他条件相同）',desc:'参考频率50Hz、厚度0.35mm、峰值1T，仅比较比例f²d²B²，不包含磁滞、附加损耗和强趋肤。',params:[['f','频率倍数','',.5,4,.5,1],['d','片厚倍数','',.25,2,.25,.5],['b','峰值B倍数','',.5,1.5,.25,1]],run:({f,d,b})=>[['相对涡流损耗',calc.eddy(f,d,b).toFixed(3)],['参考','1.000']]},
 magnet:{title:'线性退磁曲线的理想最大磁能积',desc:'B=B_r+μ₀μ_rec H，直线足够延伸且无膝点；只作理论值，不替代实际磁体退磁曲线。',params:[['br','剩磁','T',.4,1.4,.1,1.2],['mu','回复相对磁导率','',1,1.5,.05,1.05]],run:({br,mu})=>{let d=calc.magnet(br,mu);return [['理想最佳点 |H|',d.h.toFixed(1)+' kA/m'],['理想最佳点 B',d.b.toFixed(3)+' T'],['理想最大磁能积',d.bh.toFixed(1)+' kJ/m³']]}}
};
function mount(root){root.querySelectorAll('[data-emat6-lab]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';let d=defs[el.dataset.emat6Lab];if(!d)return;
el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.params.map(([k,l,u,min,max,step,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+l+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';function update(){let v={};d.params.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([l,val])=>'<dt>'+l+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'}el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.params.forEach(([k,l,u,min,max,step,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMAT6=mount;
})();
