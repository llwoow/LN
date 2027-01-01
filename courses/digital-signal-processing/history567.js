'use strict';
(()=>{
const {PI,sin,cos,tan,atan,atan2,exp,log,log10,acosh,cosh,sinh,sqrt,hypot,abs,ceil,floor}=Math;
const F=n=>Number.isFinite(n)?String(+n.toFixed(6)):'∞', seq=n=>Array.from({length:n},(_,i)=>i), sum=a=>a.reduce((x,y)=>x+y,0);
const R=(label,min,max,step,v)=>({label,min,max,step,v}), C=(label,options,v=0)=>({label,options,v});
const p=s=>'<p>'+s+'</p>', db=x=>20*log10(Math.max(1e-6,abs(x)));
function curve(lines,lo=0,hi=1,label='频率/π',min=0,max=1.1){
 const X=i=>36+430*i/240,Y=v=>15+145*(max-Math.max(min,Math.min(max,v)))/(max-min);
 const cols=['#178c83','#d17e36','#6879ce','#a368c0','#8a8b88'];
 return '<svg viewBox="0 0 480 192" role="img" aria-label="'+label+'"><path d="M36 15V160H466" fill="none" stroke="currentColor"/>'+[min,(min+max)/2,max].map(v=>'<text x="31" y="'+(Y(v)+4)+'" text-anchor="end" font-size="10" fill="currentColor">'+F(v)+'</text><path d="M36 '+Y(v)+'H466" stroke="currentColor" opacity=".15"/>').join('')+[0,.25,.5,.75,1].map(i=>'<text x="'+X(240*i)+'" y="179" text-anchor="middle" font-size="10" fill="currentColor">'+F(lo+(hi-lo)*i)+'</text>').join('')+lines.map(([name,fn],j)=>'<polyline fill="none" stroke="'+cols[j%cols.length]+'" stroke-width="2" points="'+seq(241).map(i=>X(i)+','+Y(fn(lo+(hi-lo)*i/240))).join(' ')+'"/><text x="'+(45+j*105)+'" y="12" font-size="10" fill="'+cols[j%cols.length]+'">'+name+'</text>').join('')+'<text x="465" y="190" text-anchor="end" font-size="10" fill="currentColor">'+label+'</text></svg>';
}
function poles(points,unit=true){
 let lim=Math.max(1.2,...points.map(([x,y])=>hypot(x,y)*1.12));const X=x=>240+75*x/lim,Y=y=>95-75*y/lim;
 return '<svg viewBox="0 0 480 190" role="img" aria-label="复平面零极点"><path d="M160 95H320M240 15V175" stroke="currentColor"/>'+(unit?'<circle cx="240" cy="95" r="'+75/lim+'" fill="none" stroke="currentColor" stroke-dasharray="3 2"/>':'')+points.map(([x,y])=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4" fill="none" stroke="#178c83" stroke-width="2"/>').join('')+'<text x="315" y="110" fill="currentColor" font-size="11">Re</text><text x="244" y="14" fill="currentColor" font-size="11">Im</text></svg>'+p(points.map(([x,y])=>F(x)+(y<0?'−j':'+j')+F(abs(y))).join('；'));
}
function i0(x){let a=1,b=1;for(let k=1;k<=35;k++){b*=x*x/(4*k*k);a+=b;}return a}
function win(N,k,beta=5){return seq(N).map(n=>{let x=2*n/(N-1)-1,w=2*PI*n/(N-1);return [1,1-abs(x),.5-.5*cos(w),.54-.46*cos(w),.42-.5*cos(w)+.08*cos(2*w),i0(beta*sqrt(Math.max(0,1-x*x)))/i0(beta)][k]})}
function amp(h,w){return hypot(sum(h.map((v,n)=>v*cos(w*n))),sum(h.map((v,n)=>v*sin(w*n))))}
function lp(w,m){return abs(m)<1e-9?w/PI:sin(w*m)/(PI*m)}
function fir(N,k,fc,type=0,beta=5){const a=(N-1)/2;return win(N,k,beta).map((v,n)=>{const m=n-a,cut=lp(fc*PI,m),bp=lp(Math.min(.95,fc+.12)*PI,m)-lp(Math.max(.05,fc-.12)*PI,m),imp=+(m===0);return v*[cut,imp-cut,bp,imp-bp][type]})}
const types=['低通','高通','带通','带阻'], winds=['矩形窗','三角窗','汉宁窗','汉明窗','布莱克曼窗','凯泽窗'];
const eps=Ap=>sqrt(10**(Ap/10)-1), butter=(N,x)=>1/sqrt(1+abs(x)**(2*N));
const chebyshev=(N,e,x)=>{const q=abs(x)<=1?cos(N*Math.acos(x)):cosh(N*acosh(abs(x)));return 1/sqrt(1+e*e*q*q)};
const orders=(Ap,As,r)=>{let D=eps(As)/eps(Ap);return [ceil(log(D)/log(r)),ceil(acosh(D)/acosh(r))]};
function trans(b0,b1,p,n){let s=0,out=[];for(let i=0;i<=n;i++){let x=+(i===0),y=b0*x+s;out.push(y);s=b1*x+p*y;}return ptxt(out,s)}
const ptxt=(y,s)=>p('冲激响应 h(n)：['+y.map(F).join(', ')+']；更新后的状态：'+F(s));
const defs={
'trans1':[[R('b₀',0,3,.1,2),R('b₁',0,3,.1,1),R('反馈系数 −a₁',-.9,.9,.1,.5),R('当前采样时刻 n',0,20,1,0)],([b0,b1,a,n])=>trans(b0,b1,a,n)],
'trans2':[[R('反馈系数 p',0,1.5,.01,.6),R('分母系数 q',0,.9,.01,.08),R('当前采样时刻 n',0,20,1,3)],([a,b,n])=>{let s1=0,s2=0,out=[],w1=0,w2=0,other=[];for(let i=0;i<=n;i++){let x=+(i===0),y=x+s1,w=x+a*w1-b*w2;out.push(y);other.push(w+.5*w1+.25*w2);[s1,s2]=[.5*x+a*y+s2,.25*x-b*y];[w1,w2]=[w,w1]}return ptxt(out,s1)+p('第二状态：'+F(s2)+'；固定分子 1+0.5z⁻¹+0.25z⁻²；直接型Ⅱ输出 '+other.map(F).join(', ')+'；最大绝对差 '+F(Math.max(...other.map((v,i)=>abs(v-out[i])))))}],
'resource':[[R('冲激响应长度 N',2,64,1,8),C('对称性',['偶对称','奇对称'])],([N,t])=>{const m=t?floor(N/2):ceil(N/2);return p('类型：'+['Ⅰ','Ⅱ','Ⅲ','Ⅳ'][t*2+(N%2?0:1)]+'；阶数 '+(N-1)+'；群延迟 '+F((N-1)/2)+'；乘法器 '+m+'，节省 '+(N-m)+'；强制零点 '+['无','π','0 与 π','0'][t*2+(N%2?0:1)])}],
'round':[[R('序列长度 N',2,32,1,5)],([N])=>p('偶对称：⌈'+N+'/2⌉='+ceil(N/2)+'；奇对称：⌊'+N+'/2⌋='+floor(N/2))],
'lattice':[[R('第一级反射系数 K₁',-1.5,1.5,.05,.4),R('第二级反射系数 K₂',-1.5,1.5,.05,.5)],([a,b])=>p('H(z)=1+'+F(a*(1+b))+'z⁻¹+'+F(b)+'z⁻²；反向转换 K₁ '+(abs(1+b)>1e-9?F(a*(1+b)/(1+b)):'分母为0，不可唯一反向转换')+'；全极点 IIR 判据 '+(abs(a)<1&&abs(b)<1?'满足':'不满足')+'（FIR 不使用此判据）')],
'atten':[[R('通带最大衰减 αp (dB)',.1,6,.1,1),R('阻带最小衰减 αs (dB)',10,100,5,40)],([a,b])=>p('通带最小幅度 '+F(10**(-a/20))+'；阻带最大幅度 '+F(10**(-b/20)))],
'freq':[[R('采样频率 fs (Hz)',2000,20000,1000,10000),R('信号频率 f (Hz)',0,10000,100,2000)],([fs,f])=>p('ω/π='+F(2*f/fs)+'；ω='+F(2*PI*f/fs)+' rad/sample；'+(f>fs/2?'超过奈奎斯特频率':'位于第一奈奎斯特带'))],
'butter':[[C('幅度表示',['线性幅度','分贝幅度']),R('阶数 N',1,12,1,4),R('截止频率 Ωc (rad/s)',.3,2.5,.1,1)],([mode,N,c])=>curve([['Butterworth',x=>mode?db(butter(N,x/c)):butter(N,x/c)]],0,4,'Ω (rad/s)',mode?-100:0,mode?0:1.05)+p('截止频率处幅度 √0.5，−3.01 dB；N='+N)],
'order':[[R('通带边缘 Ωp (rad/s)',50,500,10,100),R('频率比 Ωs/Ωp',1.1,5,.1,2),R('αp (dB)',.1,3,.1,1),R('αs (dB)',10,80,5,40)],([w,r,a,b])=>{let [N,CN]=orders(a,b,r),c=w/eps(a)**(1/N);return p('Butterworth 最小阶数 '+N+'；Ωc='+F(c)+' rad/s；Chebyshev I 最小阶数 '+CN+'；阻带边缘衰减 '+F(-db(butter(N,w*r/c)))+' dB')}],
'butterpoles':[[R('滤波器阶数 N',1,8,1,4),R('截止频率 Ωc',.5,2.5,.1,1),C('极点显示',['仅稳定极点','显示右半平面极点'])],([N,c,m])=>poles(seq(m?2*N:N).map(k=>[c*cos((2*k+N+1)*PI/(2*N)),c*sin((2*k+N+1)*PI/(2*N))]),false)],
'cutoff':[[R('阶数 N',1,10,1,3)],([N])=>p('Ωc=100/(0.258925)^(1/'+(2*N)+')='+F(100/eps(1)**(1/N))+' rad/s')],
'cheb':[[R('阶数 N',1,10,1,4),R('通带波纹 αp (dB)',.1,3,.1,1)],([N,a])=>curve([['Butterworth',x=>db(butter(N,x))],['Chebyshev I',x=>db(chebyshev(N,eps(a),x))]],0,3,'Ω/Ωp',-80,0)+p('ε='+F(eps(a))+'；切比雪夫直流增益 '+F(chebyshev(N,eps(a),0)))],
'chebpoles':[[R('阶数 N',1,8,1,4),R('通带波纹 αp (dB)',.1,3,.1,1)],([N,a])=>{let u=Math.asinh(1/eps(a))/N;return poles(seq(N).map(k=>[-sinh(u)*sin((2*k+1)*PI/(2*N)),cosh(u)*cos((2*k+1)*PI/(2*N))]),false)}],
'impulse':[[R('采样周期 T (s)',.1,1,.05,.2),R('模拟衰减系数 a',.2,3,.1,1),C('采样定义',['h(n)=Thₐ(nT)','h(n)=hₐ(nT)'])],([T,a,m])=>{const h=seq(17).map(n=>(m?1:T)*exp(-a*n*T));return p('h(n)='+F(m?1:T)+'×('+F(exp(-a*T))+')ⁿu(n)')+p('前17样值：'+h.map(F).join('，'))}],
'mapimp':[[R('模拟极点实部 σ',-3,3,.1,-1),R('虚部 Ω (rad/s)',0,10,.1,2),R('T (s)',.1,1,.05,.2)],([s,w,T])=>poles([[exp(s*T)*cos(w*T),exp(s*T)*sin(w*T)]])+p('z=e^(sT)，|z|='+F(exp(s*T)))],
'mapbil':[[R('模拟极点实部 σ',-3,1.5,.1,-1),R('虚部 Ω (rad/s)',0,10,.1,2),R('T (s)',.1,1,.05,.2)],([s,w,T])=>{let a=s*T/2,b=w*T/2,d=(1-a)**2+b*b;if(d<1e-15)return p('此点映射到无穷远；分母为零。');let x=(1-a*a-b*b)/d,y=2*b/d;return poles([[x,y]])+p('|z|='+F(hypot(x,y))) }],
'prewarp':[[R('数字频率 ω/π',.05,.95,.05,.4),R('采样周期 T (s)',.1,2,.1,1)],([w,T])=>p('线性映射 Ω='+F(w*PI/T)+' rad/s；双线性预畸变 Ω='+F(2/T*tan(w*PI/2))+' rad/s')],
'mapfreq':[[R('模拟频率 ΩT',-9,9,.1,2)],([a])=>p('脉冲响应不变法：主值 '+F(((a+PI)%(2*PI)+2*PI)%(2*PI)-PI)+' rad；双线性映射 '+F(2*atan(a/2))+' rad')],
'conj':[[R('极点实部 a',-1.2,-.1,.1,-.5),R('虚部绝对值 b',.1,1.2,.1,.8)],([a,b])=>poles([[a,b],[a,-b]],false)+p('实系数因式：s²+'+F(-2*a)+'s+'+F(a*a+b*b))],
'zero':[[R('零点模长 r',.3,2,.05,.7),R('零点相角（度）',0,180,5,50)],([r,d])=>{let a=d*PI/180,z=[r,1/r].flatMap(q=>[d,-d].map(e=>[q*cos(e*PI/180),q*sin(e*PI/180)]));return poles(z)+p('共轭和倒数闭包；不同位置数 '+new Set(z.map(([a,b])=>F(a)+','+F(b))).size)}],
'delay':[[C('线性相位类别',['第一类','第二类']),R('相位斜率参数 α',.5,4,.5,2)],([t,a])=>curve([['相位',x=>(t?PI/2:0)-a*PI*x]],0,1,'ω/π',-4*PI,PI/2)+p('群延迟 '+a+' 样点；第二类相位截距为 π/2（忽略幅度符号变化处的相位跳跃）')],
'ideal':[[R('截止频率 ωc/π',.1,.9,.05,.4)],([w])=>curve([['理想幅度',x=>+(x<=w)]])+p('h_d(0)='+F(w)+'；n≠0 时 sin('+F(w)+'πn)/(πn)')],
'window':[[C('窗类型',winds),R('长度 N',11,101,2,31),R('凯泽参数 β',0,12,.1,5)],([k,N,b])=>{const h=win(N,k,b),d=sum(h);return curve([['窗频谱 dB',x=>db(amp(h,PI*x)/d)]],0,1,'ω/π',-120,0)+p('首、中心、尾样值 '+[h[0],h[(N-1)/2],h[N-1]].map(F).join('，'))}],
'fir':[[C('目标类型',types),C('窗函数',winds),R('长度 N',5,101,2,41),R('截止频率 ωc/π',.15,.85,.05,.4),C('幅度表示',['dB','线性'])],([t,k,N,w,m])=>{let h=fir(N,k,w,t);return curve([['实际响应',x=>m?amp(h,PI*x):db(amp(h,PI*x))]],0,1,'ω/π',m?0:-100,m?1.2:5)+p('阶数 '+(N-1)+'；群延迟 '+(N-1)/2+'；双边带通/带阻演示上下边缘 '+F(Math.max(.05,w-.12))+'π、'+F(Math.min(.95,w+.12))+'π。')}],
'kaiser':[[R('衰减 A (dB)',21,100,1,53),R('过渡带 Δω/π',.02,.5,.01,.1),C('长度限制',['任意长度','要求Ⅰ型奇数长度'])],([A,d,t])=>{let b=A>50?.1102*(A-8.7):.5842*(A-21)**.4+.07886*(A-21),M=ceil((A-8)/(2.285*d*PI)),N=M+1;if(t&&N%2===0)N++;return p('β='+F(b)+'；阶数估算 '+M+'；调整后长度 '+N+'；实际指标仍需验算。')}],
'weights':[[R('阻带与通带权重比 Ws/Wp',1,30,1,10),R('最大加权误差',.005,.05,.001,.02)],([r,d])=>p('Wp=1，Ws='+r+'；通带线性误差上限 '+F(d)+'；阻带线性误差上限 '+F(d/r)+'；相应阻带衰减 '+F(-db(d/r))+' dB')],
'alternate':[[R('滤波器长度 N',3,61,2,21)],([N])=>p('最高次数 L='+(N-1)/2+'；交错定理要求至少 '+(N+3)/2+' 个交替等幅误差极值点。')]
};
function mount(e){if(e.dataset.restored)return;const d=defs[e.dataset.dspRestore];if(!d)return;e.dataset.restored='yes';const [controls,draw]=d;e.innerHTML='<strong>原理实验（按可恢复公式重建）</strong>'+controls.map((x,i)=>'<label>'+x.label+' '+(x.options?'<select>'+x.options.map((s,j)=>'<option value="'+j+'" '+(j===x.v?'selected':'')+'>'+s+'</option>').join('')+'</select>':'<input type="range" min="'+x.min+'" max="'+x.max+'" step="'+x.step+'" value="'+x.v+'"> <span>'+x.v+'</span>')+'</label>').join('')+'<button type="button">重置</button><output aria-live="polite"></output>';const ins=[...e.querySelectorAll('input,select')],out=e.querySelector('output');const show=()=>{ins.forEach(x=>{if(x.type==='range')x.nextElementSibling.textContent=x.value});out.innerHTML=draw(ins.map(x=>Number(x.value)))};ins.forEach(x=>{x.addEventListener('input',show);x.addEventListener('change',show)});e.querySelector('button').addEventListener('click',()=>{ins.forEach((x,i)=>x.value=controls[i].v);show()});show()}
const scan=e=>{if(e instanceof Element){if(Element.prototype.hasAttribute.call(e,'data-dsp-restore'))mount(e);Element.prototype.querySelectorAll.call(e,'[data-dsp-restore]').forEach(mount)}};
document.querySelectorAll('[data-dsp-restore]').forEach(mount);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(scan))).observe(document.documentElement,{childList:true,subtree:true});
})();
