(function(){
'use strict';
const calc={
case:(f,t,r,mu,sigma)=>{
 const a=.131*t*Math.sqrt(f*mu*sigma),re=321.7+10*Math.log10(sigma/(f**3*r**2*mu)),zw=1/(2*Math.PI*f*8.8541878128e-12*r),zm=3.69e-7*Math.sqrt(f*mu/sigma);
 // Approximation: large Zw/Zm; real reflection magnitude approx unity, retaining complex round-trip phase.
 const q=10**(-.1*a),b=20*Math.log10(Math.hypot(1-q*Math.cos(.23*a),q*Math.sin(.23*a)));
 const lambda=3e8/f;
 return {a,re,zw,zm,b,se:a+re+b,ratio:zw/zm,near:r<lambda/(2*Math.PI)*.1};
}
};
window.LN_EMC4_CALC=calc;
const defs={
case:{title:'近区电场综合例题复算',desc:'工程近似：r用米、t用毫米、σᵣ相对铜；适用小源电场主导、良导体且|Zw|远大于|Zm|。多次反射仅取ρ²≈1的相干相位近似。不是实际机箱实测。',inputs:[['f','频率','Hz',10000,1000000,10000,100000],['t','厚度','mm',.1,1,.1,.6],['r','距离','m',.005,.05,.005,.015],['mu','相对磁导率','',1,10,1,1],['sigma','相对电导率','',.05,1,.05,.15]],run:({f,t,r,mu,sigma})=>{const a=calc.case(f,t,r,mu,sigma);if(!a.near||a.ratio<100)return [['模型适用性','不满足近区高阻抗近似']];return [['吸收A',a.a.toFixed(2)+' dB'],['反射Rₑ',a.re.toFixed(2)+' dB'],['近区阻抗幅值',(a.zw/1e6).toFixed(2)+' MΩ'],['多次反射B',a.b.toFixed(2)+' dB'],['解析合计（非实测）',a.se.toFixed(2)+' dB']]}}
};
function mount(root){root.querySelectorAll('[data-emc4-depth]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.emc4Depth];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,l,u,min,max,step,v])=>'<label style="display:block;margin:.75rem 0">'+l+' <strong data-v="'+k+'"></strong><input type="range" aria-label="'+l+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="display:block;width:100%"></label>').join('')+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';function update(){const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>'};el.addEventListener('input',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,v])=>el.querySelector('[data-param="'+k+'"]').value=v);update()});update()})}
window.LN_MOUNT_EMC4_DEPTH=mount;
})();
