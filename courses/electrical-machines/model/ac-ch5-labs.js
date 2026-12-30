'use strict';
(() => {
 const {PI,sqrt,hypot,abs,min,max}=Math, f=(n,d=2)=>Number(n).toFixed(d);
 const control=(id,label,min,max,step,val)=>'<label for="'+id+'">'+label+' <input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><span></span></label>';
 function setup(el,title,controls,defaults,draw){
  if(el.dataset.mounted)return;el.dataset.mounted='1';
  el.innerHTML='<strong>'+title+'</strong>'+controls+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';
  const fields=[...el.querySelectorAll('input')]; const paint=()=>{fields.forEach((x)=>x.nextElementSibling.textContent=x.value);el.querySelector('output').innerHTML=draw(...fields.map(x=>+x.value));}; el.addEventListener('input',paint);el.querySelector('button').addEventListener('click',()=>{fields.forEach((x,i)=>x.value=defaults[i]);paint()});paint();
 }
 const fmtSVG=(name,body,h=160)=>'<svg viewBox="0 0 360 '+h+'" role="img" aria-label="'+name+'">'+body+'</svg>';
 const label=(x,y,t,col='currentColor',size=12,anchor='start')=>'<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+size+'" text-anchor="'+anchor+'">'+t+'</text>';
 const line=(x1,y1,x2,y2,c='currentColor',w=1)=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
 function slip(el){
  setup(el,'滑差、相对速度与运行状态',control('em5-f','频率 f₁（Hz）',25,60,5,50)+control('em5-n','转子转速 n（r/min）',-600,2100,5,1440),[50,1440],(fr,n)=>{
   const ns=60*fr/2,s=(ns-n)/ns,rel=ns-n;const status=s<0?'发电区':s===0?'同步点（转子电流趋零）':s===1?'静止（起动）':s>1?'反接制动区':'电动区';
   let g=''; const map=x=>180+130*x/2400;
   [[ns,'定子场',' #149d90'],[n,'转子机械','#6579d9'],[rel,'转子场相对转子','#db7939']].forEach(([v,t,c],i)=>{const y=38+i*38,x=map(v);g+=label(10,y-10,t)+line(180,y,x,y,c.trim(),4)+'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c.trim()+'"/>'+label(x,y+15,f(v,0), 'currentColor',11,'middle');});g+=line(180,8,180,148);
   return fmtSVG('三种有符号机械转速',g)+'<p>n₁='+f(ns,0)+' r/min；s='+f(s,3)+'；转子频率 f₂='+f(abs(s)*fr,2)+' Hz；'+status+'。</p><p>转子机械 '+f(n,0)+' + 转子场相对转子 '+f(rel,0)+' = '+f(ns,0)+' r/min（对静止定子）。固定四极、恒定频率；数值是运动学关系，不代表所有点可实际稳定运行。</p>';
  });
 }
 function power(el){
  setup(el,'功率逐级损失：10kW输入的假定工况',control('em5-power-s','转差率 s',.01,.12,.01,.04),[.04],s=>{
   const p1=10,pd=9.2,cu=pd*s,pm=pd-cu,out=pm-.2,eta=100*out/p1,ns=1500,w=2*PI*ns/60;
   const bars=[[p1,'输入','#6579d9'],[pd,'气隙','#149d90'],[pm,'转换','#149d90'],[out,'轴输出','#db7939']].map(([v,t,c],i)=>label(8,26+34*i,t)+ '<rect x="72" y="'+(12+34*i)+'" width="'+(24*v)+'" height="20" fill="'+c+'" opacity=".8"/>'+label(335,26+34*i,f(v,3),'currentColor',12,'end')).join('');
   return fmtSVG('电机功率传递的条形图，千瓦',bars)+'<p>定子铜耗 0.500 kW；铁耗 0.300 kW；转子铜耗 '+f(cu,3)+' kW；机械及附加损耗 0.200 kW。</p><p>气隙 '+f(pd,3)+' kW = 转子铜耗 '+f(cu,3)+' + 转换 '+f(pm,3)+' kW；轴输出 '+f(out,3)+' kW；效率 '+f(eta,2)+'%；电磁转矩 '+f(pd*1000/w,2)+' N·m；轴转矩 '+f(out*1000/(w*(1-s)),2)+' N·m。</p><p>固定输入及定子损耗，仅演示功率分配关系，不模拟真实负载变化。</p>';
  });
 }
 const ns=1500,w=2*PI*ns/60,A=.3,B=2;
 function torqueCalc(s,r,v){return abs(s)<1e-10?0:3*v*v/w*(r/s)/((A+r/s)**2+B**2);}
 function torque(el){
  setup(el,'转矩—滑差曲线：改变转子电阻和电压',control('em5-r','R′₂（Ω）',.1,.8,.05,.25)+control('em5-v','戴维南相电压（V）',120,240,10,200)+control('em5-ts','观察转差 s',-.30,1.2,.01,.12),[.25,200,.12],(r,v,s)=>{
   const peakS=r/hypot(A,B),peak=3*v*v/w/(2*(A+hypot(A,B)));const T=torqueCalc(s,r,v),start=torqueCalc(1,r,v);
   const xp=(s)=>43+(s+.3)/1.5*298, yp=t=>95-t/330*74;
   let g=line(43,5,43,178)+line(43,95,342,95);
   for(const ss of [-.3,0,.5,1,1.2])g+=line(xp(ss),92,xp(ss),98)+label(xp(ss),193,ss,'currentColor',11,'middle');
   for(const t of [-300,0,300])g+=line(39,yp(t),43,yp(t))+label(36,yp(t)+4,t,'currentColor',10,'end');
   const points=Array.from({length:301},(_,i)=>{const ss=-.3+i*.005;return xp(ss).toFixed(2)+','+yp(torqueCalc(ss,r,v)).toFixed(2);}).join(' ');
   g+='<polyline points="'+points+'" stroke="#149d90" stroke-width="2.5" fill="none"/><circle cx="'+xp(s)+'" cy="'+yp(T)+'" r="4" fill="#db7939"/><circle cx="'+xp(peakS)+'" cy="'+yp(peak)+'" r="3.5" fill="#6579d9"/>'+label(48,12,'N·m')+label(326,207,'s');
   return fmtSVG('电动、发电与反接制动的带符号电磁转矩',g,210)+'<p>sₘ='+f(peakS,4)+'；峰值 '+f(peak,2)+' N·m；起动转矩 '+f(start,2)+' N·m；当前 s='+f(s,2)+'，Tₑ='+f(T,2)+' N·m。</p><p>定子等效 R_th=0.3Ω、总漏抗2Ω、50Hz、四极恒定；只改变 R′₂、V_th。负滑差负转矩，s=0时按极限为0。峰值位置取电动区数学极值。</p>';
  });
 }
 function vf(el){
  setup(el,'基频以下恒 V/f，以上恒电压',control('em5-vf-f','供电频率（Hz）',5,100,5,25),[25],fr=>{
   const volt=min(400,8*fr),flux=(volt/fr)/8,n=60*fr/2;
   const xp=x=>40+x/100*300, yp=y=>144-120*y;
   let g=line(40,144,340,144)+line(40,14,40,144)+line(xp(50),14,xp(50),144,'#8797aa');
   g+='<polyline points="40,144 190,24 340,24" fill="none" stroke="#6579d9" stroke-width="2.5"/><polyline points="'+Array.from({length:100},(_,k)=>{let x=k+1;return xp(x)+','+yp(min(1,50/x));}).join(' ')+'" fill="none" stroke="#149d90" stroke-width="2.5"/><circle cx="'+xp(fr)+'" cy="'+yp(volt/400)+'" fill="#6579d9" r="4"/><circle cx="'+xp(fr)+'" cy="'+yp(flux)+'" fill="#149d90" r="4"/>'+label(52,15,'标幺电压/磁通')+label(45,160,'0')+label(190,160,'50 Hz','currentColor',12,'middle')+label(340,160,'100','currentColor',12,'end')+label(212,20,'电压','#6579d9')+label(280,92,'磁通','#149d90');
   return fmtSVG('电压和磁通标幺值随频率',g,172)+'<p>U_L='+f(volt,0)+' V，V/f='+f(volt/fr,2)+' V/Hz，相对基频磁通 '+f(flux,3)+'，同步转速 '+f(n,0)+' r/min；'+(fr<=50?'近似恒磁通区。':'电压受限弱磁区。')+'</p><p>仅忽略定子压降的空载磁通近似，不代表实时变频器控制或满载转矩上限。</p>';
  });
 }
 function efficiency(el){
  setup(el,'简化工作特性：固定损耗与变化损耗',control('em5-eff-p','轴输出（kW）',0,7.5,.25,5),[5],p=>{
   const loss=x=>.4+.4*(x/5)**2,eta=x=>x===0?0:x/(x+loss(x))*100;
   const x=v=>40+v/7.5*300,y=v=>146-v/100*126;
   let g=line(40,18,40,146)+line(40,146,340,146);
   for(const a of [0,25,50,75,100])g+=line(36,y(a),40,y(a))+label(33,y(a)+4,a,'currentColor',10,'end');
   for(const a of [0,2.5,5,7.5])g+=line(x(a),146,x(a),150)+label(x(a),165,a,'currentColor',11,'middle');
   g+='<polyline points="'+Array.from({length:151},(_,i)=>{const a=i*.05;return x(a)+','+y(eta(a))}).join(' ')+'" fill="none" stroke="#149d90" stroke-width="2.5"/><circle cx="'+x(p)+'" cy="'+y(eta(p))+'" r="4" fill="#db7939"/>'+label(45,14,'效率 (%)')+label(282,183,'输出 (kW)');
   return fmtSVG('简化效率与输出功率关系',g,194)+'<p>输出 '+f(p,2)+' kW；固定损耗 0.400 kW；变化损耗 '+f(loss(p)-.4,3)+' kW；效率 '+f(eta(p),2)+'%。模型最优点5kW：固定损耗与变化损耗相同。</p><p>只演示假定的损耗模型。没有具体电机试验数据，不能将此图视为铭牌效率或实际工作曲线。</p>';
  });
 }
 const klossCalc=(s,sm,u)=>2*sm*s*u*u/(s*s+sm*sm);
 function kloss(el){
  setup(el,'简化克洛斯曲线：电阻移动峰值，电压改变高度',control('em5-kloss-sm','临界转差率 sₘ',.05,1.2,.05,.2)+control('em5-kloss-u','电压标幺 U/Uₙ',.5,1,.05,1),[.2,1],(sm,u)=>{
   const xp=s=>42+s/1.2*300,yp=t=>154-128*t;
   let g='<rect x="'+xp(0)+'" y="20" width="'+(xp(min(sm,1))-xp(0))+'" height="134" fill="#149d90" opacity=".12"/>'+line(42,20,42,154)+line(42,154,342,154);
   for(const v of [0,.5,1])g+=line(38,yp(v),42,yp(v))+label(35,yp(v)+3,v,'currentColor',10,'end');
   for(const q of [0,.2,.4,.6,.8,1,1.2])g+=line(xp(q),154,xp(q),158)+label(xp(q),170,q,'currentColor',10,'middle');
   g+='<polyline points="'+Array.from({length:241},(_,i)=>{let q=i/200;return xp(q)+','+yp(klossCalc(q,sm,u));}).join(' ')+'" stroke="#149d90" stroke-width="2.5" fill="none"/><circle cx="'+xp(sm)+'" cy="'+yp(u*u)+'" r="4" fill="#6579d9"/><circle cx="'+xp(1)+'" cy="'+yp(klossCalc(1,sm,u))+'" r="4" fill="#db7939"/>'+label(49,14,'T / Tₘₐₓ,ₙ')+label(325,184,'s');
   return fmtSVG('简化转矩曲线：阴影为恒转矩负载下的正常稳定电动区',g,190)+'<p>最大转矩标幺 '+f(u*u,3)+'；起动转矩标幺 '+f(klossCalc(1,sm,u),3)+'；'+(sm>1?'数学峰值在反接制动区，实际电动区达不到该峰值。':'峰值 sₘ='+f(sm,2)+'。')+' 阴影为 0&lt;s&lt;min(sₘ,1)（不含端点）。</p><p>忽略定子电阻、固定漏抗及频率。标幺基准为额定电压下的最大转矩，不是额定轴转矩。</p>';
  });
 }
 const weakfieldCalc=fr=>{const q=fr/50;return {allowed:min(1,1/q),power:min(q,1),maximum:min(1,1/(q*q))}};
 function weakfield(el){
  setup(el,'弱磁区：允许工作转矩与失稳最大转矩',control('em5-weak-f','频率（Hz）',10,100,5,75),[75],fr=>{
   const xp=x=>40+x*3,yp=y=>144-y*120;let g=line(40,144,340,144)+line(40,14,40,144)+line(xp(50),14,xp(50),144,'#8797aa');
   for(const [key,color] of [['allowed','#6579d9'],['power','#149d90'],['maximum','#db7939']]){
    g+='<polyline points="'+Array.from({length:91},(_,i)=>{const x=10+i;return xp(x)+','+yp(weakfieldCalc(x)[key]);}).join(' ')+'" stroke="'+color+'" stroke-width="2.5" fill="none"/><circle cx="'+xp(fr)+'" cy="'+yp(weakfieldCalc(fr)[key])+'" r="4" fill="'+color+'"/>';
   }
   g+=label(45,15,'各自基频值 = 1')+label(70,160,'10')+label(190,160,'50 Hz','currentColor',12,'middle')+label(340,160,'100','currentColor',12,'end');
   const v=weakfieldCalc(fr);return fmtSVG('弱磁趋势曲线，蓝线允许转矩、绿线允许功率、橙线最大转矩',g,175)+'<p>蓝 · 电流约束允许转矩 '+f(v.allowed,3)+'；绿 · 允许功率 '+f(v.power,3)+'；橙 · 最大电磁转矩 '+f(v.maximum,3)+'。</p><p>各自除以基频值；三条曲线不是同一转矩基准。真实允许转矩还不能超过失稳转矩并需安全裕量，低频压降与热限制未建模。</p>';
  });
 }
 function historySlip(el){
  if(el.dataset.mounted)return;el.dataset.mounted='1';el.innerHTML='<strong>转差率与转子频率（历史模型重建）</strong><label>电源频率 <select aria-label="电源频率"><option>50</option><option>60</option></select> Hz</label><label>磁极对数 p <select aria-label="磁极对数"><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label><label>转差率 s（%） <input type="range" min="-50" max="150" step="1" value="4" aria-label="转差率"><span></span></label><button class="secondary-button" type="button">重置</button><output aria-live="polite"></output>';
  const [fr,p]=el.querySelectorAll('select'),x=el.querySelector('input'),out=el.querySelector('output');
  function paint(){const ns=60*+fr.value/+p.value,s=+x.value/100,n=(1-s)*ns,rel=s*ns;x.nextElementSibling.textContent=x.value+'%';const status=s<0?'发电运行':s===0?'同步点（感应转子电流为零）':s===1?'静止/起动':s>1?'反接制动':'电动运行';out.textContent='同步转速 '+f(ns,1)+' r/min；转子转速 '+f(n,1)+' r/min；相对转速 '+f(rel,1)+' r/min；转子电流频率 '+f(abs(s)*+fr.value,2)+' Hz；'+status+'。';}
  el.addEventListener('input',paint);el.addEventListener('change',paint);el.querySelector('button').addEventListener('click',()=>{fr.value='50';p.value='2';x.value='4';paint()});paint();
 }
 function historyBalance(el){
  setup(el,'磁动势平衡（归一化）',control('em5-hm','转子磁动势幅值',0,100,5,40),[40],a=>{const u=100+a;return fmtSVG('定子正向、转子去磁分量与合成磁动势',label(5,20,'F₁')+line(47,18,47+u*1.3,18,'#6579d9',5)+label(5,70,'F₂')+line(47+a*1.3,68,47,68,'#db7939',5)+label(5,120,'Fₘ')+line(47,118,177,118,'#149d90',5))+'<p>定子 F₁='+u+'，转子 F₂=−'+a+'，合成 Fₘ=100；固定方向为纯去磁的教学特例。</p>';});
 }
 function hAngle(phi){const a=phi*PI/180,fx=-Math.sin(a),fy=-Math.cos(a),ux=1-fx,uy=-fy;return {fx,fy,ux,uy,ang:Math.acos(Math.max(-1,Math.min(1,(fx*ux+fy*uy)/Math.hypot(ux,uy))))*180/PI};}
 function angleDraw(phi){const {fx,fy,ux,uy,ang}=hAngle(phi),X=105,Y=80,k=87;
   const arrow=(x,y,c)=>{const a=Math.atan2(-y,x),ex=X+k*x,ey=Y-k*y;return line(X,Y,ex,ey,c,3)+'<path d="M'+(ex-9*Math.cos(a-.42))+' '+(ey-9*Math.sin(a-.42))+'L'+ex+' '+ey+'L'+(ex-9*Math.cos(a+.42))+' '+(ey-9*Math.sin(a+.42))+'" stroke="'+c+'" fill="none" stroke-width="2"/>';};
   return fmtSVG('逆时针为正、F₂滞后Fₘ、F₁补偿转子磁动势',arrow(fx,fy,'#db7939')+arrow(ux,uy,'#6579d9')+arrow(1,0,'#149d90')+label(X-22+fx*k,Y-fy*k+14,'F₂','#db7939')+label(X+ux*k,Y-uy*k-5,'F₁','#6579d9')+label(X+k+9,Y-4,'Fₘ','#149d90'),190)+'<p>转子与合成磁动势夹角 '+f(90+phi,1)+'°；固定 |F₂|=|Fₘ|=1 的示例中，定、转子磁动势夹角 '+f(ang,2)+'°；去磁分量 '+f(-100*fx,1)+'%；正交/转矩有效分量 '+f(-100*fy,1)+'%。</p>';}
 function historyAngle(el){setup(el,'磁动势空间夹角（固定模长示例）',control('em5-ha','转子阻抗角 φ₂（°）',0,89,1,30),[30],angleDraw);}
 function historyTorqueAngle(el){setup(el,'转矩有效分量与去磁分量',control('em5-hta','转子阻抗角 φ₂（°）',0,90,1,30),[30],angleDraw);}
 function historyFrequency(el){setup(el,'频率归算与功率转换实验（E₂₀=100 V、R₂=.15 Ω、X₂₀=4 Ω）',control('em5-hfreq','转差率 s',.005,1,.005,.04),[.04],s=>{const I=100/Math.hypot(.15/s,4),pa=3*I*I*.15/s,pc=pa*s,pm=pa-pc;return '<p>转子每相电流 '+f(I,3)+' A；电磁功率 '+f(pa,2)+' W；转子铜耗 '+f(pc,2)+' W（'+f(s*100,1)+'%）；总机械功率 '+f(pm,2)+' W（'+f(100*(1-s),1)+'%）。</p>'+fmtSVG('气隙功率分配',label(5,25,'铜耗')+label(5,70,'总机械')+'<rect x="82" y="9" width="'+240*s+'" height="25" fill="#db7939"/><rect x="82" y="54" width="'+240*(1-s)+'" height="25" fill="#149d90"/>',85);});}
 function historyPower(el){
  if(el.dataset.mounted)return;el.dataset.mounted='1';el.innerHTML='<strong>气隙电磁功率分配（固定电磁功率的教学模型）</strong><label>电磁功率 <select aria-label="电磁功率"><option>5</option><option selected>10</option><option>20</option></select> kW</label><label>转差率 s（%） <input aria-label="转差率" type="range" min="1" max="100" step="1" value="4"><span></span></label><button class="secondary-button" type="button">重置</button><output aria-live="polite"></output>';
  const a=el.querySelector('select'),x=el.querySelector('input'),out=el.querySelector('output');
  function paint(){const P=+a.value,s=+x.value/100;x.nextElementSibling.textContent=x.value+'%';out.innerHTML='<p>电磁功率 '+P+' kW；转子铜耗 '+f(P*s,2)+' kW；总机械功率 '+f(P*(1-s),2)+' kW。</p>'+fmtSVG('气隙功率分配',label(5,25,'铜耗')+label(5,70,'机械')+'<rect x="82" y="9" width="'+240*s+'" height="25" fill="#db7939"/><rect x="82" y="54" width="'+240*(1-s)+'" height="25" fill="#149d90"/>',85);}
  el.addEventListener('input',paint);el.addEventListener('change',paint);el.querySelector('button').addEventListener('click',()=>{a.value='10';x.value='4';paint()});paint();
 }
 function historyReduction(el){setup(el,'两种归算交互计算器（相数相同）',control('em5-hr-r','实际转子电阻 R₂（Ω）',.1,1,.1,.2)+control('em5-hr-k','电动势变比 kₑ',1,5,.5,3)+control('em5-hr-s','转差率（%）',1,100,1,10),[.2,3,10],(r,k,x)=>{const R=k*k*r,s=x/100;return '<p>R₂′='+f(R,3)+' Ω；R₂′/s='+f(R/s,3)+' Ω；虚拟机械电阻='+f((1-s)*R/s,3)+' Ω。</p><p>铜耗比例 '+x+'%；总机械比例 '+(100-x)+'%。</p>';});}
 function historyResistor(el){setup(el,'转差率与等效电阻（R₂′=2 Ω）',control('em5-hrr','转差率（%）',5,100,5,20),[20],x=>'<p>总电阻 '+f(200/x,2)+' Ω = 铜耗电阻 2 Ω + 机械电阻 '+f(200/x-2,2)+' Ω；铜耗占 '+x+'%；机械占 '+(100-x)+'%。</p>');}
 function historySeries(el){setup(el,'恒转矩、忽略定子压降的串阻调速教学模型',control('em5-hser','转子总电阻倍数',1,5,.1,2),[2],a=>{const s=.04*a;return '<p>以 n₁=1500 r/min、原转差率4%为教学起点：n='+f(1500*(1-s),1)+' r/min，s='+f(s*100,1)+'%；转子电流与电磁转矩保持100%。</p><p>假设总电阻与转差率同比例变化，稳定工作区；不代表任意电机参数。</p>';});}
 function mount(root){root.querySelectorAll('[data-em-ch5]').forEach(el=>({slip,power,torque,vf,efficiency,kloss,weakfield,historySlip,historyBalance,historyAngle,historyTorqueAngle,historyFrequency,historyPower,historyReduction,historyResistor,historySeries}[el.dataset.emCh5]||(()=>{}))(el));}
 window.LN_ACCh5={mount,torqueCalc,klossCalc,weakfieldCalc};
})();
