(function(){
'use strict';
const deg=180/Math.PI;
const calc={
 factor:(type,w,p)=>{
 const r=w*p;
 switch(type){
 case 0:return {mag:1,phase:0};
 case 1:return {mag:1/Math.hypot(1,r),phase:-Math.atan(r)*deg};
 case 2:return {mag:1/w,phase:-90};
 case 3:return {mag:w,phase:90};
 case 4:return {mag:1/Math.hypot(1-w*w,2*p*w),phase:-Math.atan2(2*p*w,1-w*w)*deg};
 case 5:return {mag:1,phase:-r*deg};
 case 6:return {mag:Math.hypot(1,r),phase:Math.atan(r)*deg};
 case 7:return {mag:Math.hypot(1,r),phase:-Math.atan(r)*deg}
 }},
 fourier:(t,n,filter)=>{let y=0;for(let k=1;k<=2*n-1;k+=2){let a=4/(Math.PI*k),phi=0;if(filter){a/=Math.hypot(1,k);phi=-Math.atan(k)}y+=a*Math.sin(k*t+phi)}return y},
 nyquist:k=>({center:-k/2,radius:k/2,z:1-k,wrap:k===1?'临界':k>1?'逆时针1圈':'0圈'}),
 closed:(x,y)=>{const den=(1+x)**2+y*y;if(!den)return null;return {mag:Math.hypot(x,y)/Math.sqrt(den),phase:Math.atan2(y,x+x*x+y*y)*deg}},
 second:(zeta,wn)=>({wr:zeta<1/Math.sqrt(2)?wn*Math.sqrt(1-2*zeta*zeta):0,mr:zeta<1/Math.sqrt(2)?1/(2*zeta*Math.sqrt(1-zeta*zeta)):1,overshoot:zeta<1?100*Math.exp(-Math.PI*zeta/Math.sqrt(1-zeta*zeta)):0,ts:4/(zeta*wn),bw:wn*Math.sqrt(1-2*zeta*zeta+Math.hypot(2*zeta*zeta-1,1))}),
 margin:k=>{let lo=0,hi=100;for(let n=0;n<80;n++){let w=(lo+hi)/2;(w*Math.hypot(1,w)*Math.hypot(2,w)<k?lo=w:hi=w)}let wc=(lo+hi)/2;return {wc,gm:6/k,gmdb:20*Math.log10(6/k),pm:90-(Math.atan(wc)+Math.atan(wc/2))*deg,stable:k<6?'渐近稳定':k===6?'临界稳定':'不稳定'}}
};
window.LN_AC5_DEPTH_CALC=calc;
function graph(fn,x0,x1,y0,y1,over=[],labels=['x','y']){
 const X=x=>35+270*(x-x0)/(x1-x0),Y=y=>150-125*(y-y0)/(y1-y0);
 const path=f=>Array.from({length:241},(_,i)=>{let x=x0+(x1-x0)*i/240;return (i?'L':'M')+X(x).toFixed(2)+' '+Y(f(x)).toFixed(2)}).join(' ');
 const paths=[fn,...over].map((f,i)=>'<path d="'+path(f)+'" fill="none" stroke="'+['#287cc5','#c67f2d','#719948'][i]+'" stroke-width="2"/>').join('');
 return '<svg viewBox="0 0 340 180" role="img" aria-label="模型计算曲线" style="width:100%;max-width:650px"><g fill="none" stroke="currentColor"><path d="M35 25V150H305"/><path d="M35 '+Y(Math.max(y0,Math.min(y1,0)))+'H305" stroke-dasharray="3 3" opacity=".4"/></g><g fill="currentColor" font-size="10"><text x="6" y="22">'+y1+'</text><text x="6" y="152">'+y0+'</text><text x="35" y="166">'+x0+'</text><text x="289" y="166">'+x1+'</text><text x="150" y="177">'+labels[0]+'</text><text x="5" y="12">'+labels[1]+'</text></g><defs><clipPath id="ac-depth-clip"><rect x="35" y="25" width="270" height="125"/></clipPath></defs><g clip-path="url(#ac-depth-clip)">'+paths+'</g></svg>'
}
const defs={
 fourier:{title:'方波的谐波叠加与惯性低通响应',desc:'蓝：截断输入；橙：稳定惯性G(s)=1/(1+s)的稳态输出。基本频率1rad/s。',inputs:[['n','奇次谐波项数',1,15,1,3]],run:({n})=>[['最高奇次谐波',String(2*n-1)],['第一谐波输出幅值',(4/Math.PI/Math.SQRT2).toFixed(4)]],graph:({n})=>graph(t=>calc.fourier(t,n,false),0,6.283,-1.5,1.5,[t=>calc.fourier(t,n,true)],['t(s)','幅值'])},
 factor:{title:'八类典型环节的精确幅相',desc:'频率单位rad/s。参数p为时间常数（惯性、零点、时滞）或阻尼比（二阶自然频率固定1rad/s）。类型0比例/1惯性/2积分/3微分/4二阶/5时滞/6左半零点/7右半零点。',inputs:[['type','类型',0,7,1,1],['w','角频率',.1,10,.1,1],['p','参数p',.1,2,.1,1]],run:({type,w,p})=>{const d=calc.factor(type,w,p);return [['幅值',d.mag.toFixed(4)],['分贝',(20*Math.log10(d.mag)).toFixed(2)+' dB'],['相位',d.phase.toFixed(2)+'°']]}},
 nyquist:{title:'开环有不稳定极点的完整奈氏圆',desc:'L(s)=K/(s−1)，原像沿右半平面顺时针路径，逆时针图像绕−1对应 N=−1。',inputs:[['k','K',.2,3,.1,2]],run:({k})=>{const d=calc.nyquist(k);return [['闭环极点',d.z.toFixed(2)],['绕临界点',d.wrap],['开环不稳定极点','1']]},graph:({k})=>{let scale=Math.min(70,140/k),ox=280,oy=90,d=calc.nyquist(k),cx=ox+scale*d.center,rr=scale*d.radius;return '<svg viewBox="0 0 340 180" role="img" aria-label="完整奈氏圆与负一临界点" style="width:100%;max-width:650px"><g fill="none" stroke="currentColor"><path d="M25 90H320M280 6V174"/><circle cx="'+cx+'" cy="'+oy+'" r="'+rr+'" stroke="#2888c8" stroke-width="2.5"/></g><circle cx="'+(ox-scale)+'" cy="90" r="4" fill="#c34e44"/><g fill="currentColor" font-size="10"><text x="'+(ox-scale-3)+'" y="105">−1</text><text x="282" y="105">0</text><text x="19" y="12">正、负频率圆（等比例坐标）</text><text x="'+Math.max(25,cx-rr)+'" y="82">−K</text></g></svg>'}},
 'm-circle':{title:'开环复数到闭环幅相',desc:'单位负反馈；L=x+jy，遇到−1时闭环分母为零。',inputs:[['x','实部 x',-2,1,.1,-.8],['y','虚部 y',-1,1,.1,-.1]],run:({x,y})=>{let d=calc.closed(x,y);return [['闭环幅值',d?d.mag.toFixed(3):'无有限值'],['闭环相位',d?d.phase.toFixed(2)+'°':'未定义']]}},
 second:{title:'标准二阶频域与时域性能',desc:'无额外零点与延迟；ωₙ为自然频率，ξ为阻尼比。2%调节时间仅显示欠阻尼近似。',inputs:[['zeta','ξ',.1,1.2,.05,.5],['wn','ωₙ(rad/s)',1,30,1,10]],run:({zeta,wn})=>{let d=calc.second(zeta,wn);return [['谐振频率',d.wr?d.wr.toFixed(3)+' rad/s':'无非零峰'],['峰值',d.mr.toFixed(3)],['阶跃超调',d.overshoot.toFixed(2)+'%'],['2%近似调节时间',zeta<1?d.ts.toFixed(3)+' s':'不使用该近似'],['带宽',d.bw.toFixed(3)+' rad/s']]},graph:({zeta,wn})=>graph(r=>1/Math.hypot(1-r*r,2*zeta*r),0,3,0,Math.max(1.5,calc.second(zeta,wn).mr*1.1),[],['ω/ωₙ','幅值'])},
 margin:{title:'同一环路的稳定性和裕度交叉验证',desc:'L=K/[s(s+1)(s+2)]。临界K=6；原点开环极点的奈氏路径须绕开。',inputs:[['k','K',1,12,.5,4]],run:({k})=>{let d=calc.margin(k);return [['闭环根定性',d.stable],['相位交越',Math.SQRT2.toFixed(4)+' rad/s'],['增益裕度',d.gmdb.toFixed(3)+' dB'],['增益交越',d.wc.toFixed(4)+' rad/s'],['相位裕度',d.pm.toFixed(2)+'°']]}}
};
function mount(root){root.querySelectorAll('[data-ac5-depth]').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.ac5Depth];if(!d)return;el.innerHTML='<h4>'+d.title+'</h4><p>'+d.desc+'</p>'+d.inputs.map(([k,label,min,max,step,value])=>'<label style="display:block;margin:.75rem 0">'+label+' <strong data-v="'+k+'"></strong>'+(k==='type'?'<select aria-label="环节类型" data-param="type" style="display:block;width:100%">'+['比例','一阶惯性','积分','纯微分','二阶振荡','时滞','左半平面零点','右半平面零点'].map((name,i)=>'<option value="'+i+'"'+(i===value?' selected':'')+'>'+name+'</option>').join('')+'</select>':'<input type="range" aria-label="'+label+'" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" style="display:block;width:100%">')+'</label>').join('')+'<button type="button" class="secondary-button">重置</button><div data-graph></div><output aria-live="polite"></output>';
const update=()=>{const v={};d.inputs.forEach(([k])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-v="'+k+'"]').textContent=v[k]});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,val])=>'<dt>'+k+'</dt><dd><strong>'+val+'</strong></dd>').join('')+'</dl>';if(d.graph)el.querySelector('[data-graph]').innerHTML=d.graph(v)};el.addEventListener('input',update);el.addEventListener('change',update);el.querySelector('button').addEventListener('click',()=>{d.inputs.forEach(([k,l,min,max,step,val])=>el.querySelector('[data-param="'+k+'"]').value=val);update()});update()})}
window.LN_MOUNT_AC5_DEPTH=mount;
})();
