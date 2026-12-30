/* Three phase winding, harmonic factor and ideal torque teaching models.
   All mounts are scoped to one reading body. */
'use strict';
(() => {
 const {PI,sin,cos,abs,sqrt}=Math;
 const fmt=(x,n=4)=>Number(x).toFixed(n);
 const labels=['A+','C−','B+','A−','C+','B−'],phaseColors={A:'#149d90',B:'#6579d9',C:'#db7939'};
 const wrap=(s,N)=>((s%N)+N)%N;
 const top=i=>labels[Math.floor((i-1)/2)%6];
 const invert=s=>s[0]+(s[1]==='+'?'−':'+');
 const rad=d=>d*PI/180;
 const slider=(id,label,min,max,step,val)=>'<label for="'+id+'">'+label+' <input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><span></span></label>';
 function setup(el,title,controls,defaults,draw){
  if(el.dataset.mounted)return;el.dataset.mounted='1';
  el.innerHTML='<strong>'+title+'</strong>'+controls+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';
  const fields=[...el.querySelectorAll('input')];
  const paint=()=>{fields.forEach(f=>f.nextElementSibling.textContent=f.value);el.querySelector('output').innerHTML=draw(...fields.map(f=>+f.value));};
  el.addEventListener('input',paint);el.querySelector('button').addEventListener('click',()=>{fields.forEach((f,i)=>f.value=defaults[i]);paint()});paint();
 }
 function winding(el){
  setup(el,'24槽、4极三相双层绕组：选择线圈与节距',slider('em-coil-y','节距 y（槽）',4,6,1,5)+slider('em-coil-i','上层线圈边槽号 i',1,24,1,1),[5,1],(y,i)=>{
   const j=wrap(i-1+y,24)+1;
   const layer=(slot)=>invert(top(wrap(slot-1-y,24)+1));
   // Split the 24-slot table into four 6-slot groups for phone readability.
   const rows=Array.from({length:4},(_,g)=>{
    let s='<g transform="translate(0,'+(g*62)+')">';
    for(let k=0;k<6;k++){const n=g*6+k+1,X=72+46*k,a=top(n),b=layer(n);
     s+='<text x="'+(X+20)+'" y="13" fill="currentColor" font-size="12" text-anchor="middle">'+n+'</text>';
     [[a,18,n===i],[b,40,n===j]].forEach(([v,Y,selected])=>{s+='<rect x="'+X+'" y="'+Y+'" width="40" height="20" rx="3" fill="'+phaseColors[v[0]]+'" fill-opacity="'+(selected?'.32':'.10')+'" stroke="'+phaseColors[v[0]]+'" stroke-width="'+(selected?'2.5':'1')+'"/><text x="'+(X+20)+'" y="'+(Y+14)+'" text-anchor="middle" font-size="13" fill="currentColor">'+v+'</text>'});
    }
    return s+'<text x="42" y="32" fill="currentColor" text-anchor="middle" font-size="12">上</text><text x="42" y="54" fill="currentColor" text-anchor="middle" font-size="12">下</text></g>';
   }).join('');
   return '<svg viewBox="0 0 360 249" role="img" aria-label="24槽上下两层槽位表，粗框标出所选线圈两边">'+rows+'</svg><p>上层槽 '+i+'（'+top(i)+'）→ 下层槽 '+j+'（'+layer(j)+'），跨 '+y+' 槽。24 个上层边与24个下层边一一配对，共24线圈。每相8线圈。</p><p>β='+fmt(y/6,3)+'；基波短距系数 '+fmt(sin(PI*y/12))+'。极距6槽，'+(y===6?'整距。':'短距。')+'</p>';
  });
 }
 function harmonic(el){
  setup(el,'节距、分布与5/7次和齿谐波的绕组系数',slider('em-harm-y','节距 y（槽，48槽4极时τ=12）',8,12,1,10),[10],y=>{
   const beta=y/12,q=4,alpha=rad(15);
   const ks=[1,5,7,23,25].map(v=>{
    const kp=sin(v*beta*PI/2),den=q*sin(v*alpha/2);
    const kd=abs(den)<1e-10?1:sin(q*v*alpha/2)/den;
    return [v,kp,kd,kp*kd];
   });
   const rows=ks.map(([v,kp,kd,kw])=>'<tr><th scope="row">'+v+'</th><td>'+fmt(abs(kp))+'</td><td>'+fmt(abs(kd))+'</td><td>'+fmt(abs(kw))+'</td></tr>').join('');
   const bars=ks.map(([v,kp,kd,kw],i)=>'<g><text x="25" y="'+(25+i*26)+'" fill="currentColor" font-size="12">'+v+'次</text><rect x="74" y="'+(11+i*26)+'" width="'+(250*abs(kw))+'" height="19" fill="'+(i===0?'#149d90':'#db7939')+'" opacity=".75"/><text x="329" y="'+(25+i*26)+'" fill="currentColor" text-anchor="end" font-size="12">'+fmt(abs(kw))+'</text></g>').join('');
   return '<svg viewBox="0 0 340 144" role="img" aria-label="基波5、7次与一阶齿谐波的绕组系数幅值">'+bars+'</svg><div class="table-wrap"><table><thead><tr><th>ν</th><th>|kₚ|</th><th>|k_d|</th><th>|k_w|</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>β='+fmt(beta,3)+'。23、25阶一阶齿谐波的幅值与基波一致；图只比较绕组系数，实际谐波电势还取决于磁密、磁通和频率。</p>';
  });
 }
 function torque(el){
  setup(el,'固定磁动势幅值，观察电角差和归一化转矩',slider('em-torque-angle','电角差 δ（度）',-180,180,5,30),[30],deg=>{
   const a=rad(deg),X=155,Y=74,dx=65*cos(a),dy=-65*sin(a),tx=X+65,ty=Y;
   const norm=sin(a);
   return '<svg viewBox="0 0 340 158" role="img" aria-label="定转子磁动势矢量与合成矢量，归一化正弦转矩">'+
    '<circle cx="155" cy="74" r="65" stroke="currentColor" stroke-dasharray="4 3" fill="none" opacity=".35"/>'+
    '<path d="M'+X+' '+Y+'L'+tx+' '+ty+'" stroke="#149d90" stroke-width="3"/>'+
    '<path d="M'+X+' '+Y+'L'+(X+dx)+' '+(Y+dy)+'" stroke="#6579d9" stroke-width="3"/>'+
    '<path d="M'+X+' '+Y+'L'+(tx+dx)+' '+(ty+dy)+'" stroke="#db7939" stroke-width="2.5"/>'+
    '<path d="M'+tx+' '+ty+'L'+(tx+dx)+' '+(ty+dy)+'L'+(X+dx)+' '+(Y+dy)+'" fill="none" stroke="currentColor" opacity=".4" stroke-dasharray="4 3"/>'+
    '<g fill="currentColor" font-size="12"><text x="224" y="86">F₁</text><text x="'+(X+dx)+'" y="'+(Y+dy-5)+'" text-anchor="middle">F₂</text><text x="'+(tx+dx)+'" y="'+(ty+dy+14)+'" text-anchor="middle">F</text></g></svg>'+
    '<p>δ='+deg+'°；T/Tₘₐₓ='+fmt(abs(norm)<1e-10?0:norm,3)+'（以 sinδ 正号为所选转矩参考方向）。'+(abs(norm)<1e-10?'两轴共线，转矩为零。':norm>0?'正参考方向的转矩。':'逆参考方向的转矩。')+' 固定电流幅值、均匀气隙基波模型；真实转矩还取决于电机结构与参数。</p>';
  });
 }
 const top36=i=>labels[Math.floor((i-1)/3)%6];
 const pair36=(i,y)=>wrap(i-1+y,36)+1;
 const star36Angle=i=>(i-2)*20;
 function star36(el){
  setup(el,'36槽四极槽电势星形图（每个方向两槽）',slider('em4-star-i','槽号',1,36,1,1),[1],i=>{
   let g='<circle cx="180" cy="148" r="92" fill="none" stroke="currentColor" opacity=".3"/>';
   for(let k=1;k<=18;k++){const a=rad(star36Angle(k)),x=180+92*cos(a),y=148+92*sin(a),lx=180+115*cos(a),ly=148+115*sin(a);const sel=wrap(i-1,18)+1===k,c=phaseColors[top36(k)[0]];
    g+='<path d="M180 148L'+x+' '+y+'" stroke="'+c+'" stroke-width="'+(sel?3.5:1.4)+'" opacity="'+(sel?1:.75)+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(sel?4:2)+'" fill="'+c+'"/><text x="'+lx+'" y="'+(ly+4)+'" fill="currentColor" font-size="10" text-anchor="middle">'+k+'/'+(k+18)+'</text>';}
   for(let k=0;k<6;k++){const a=rad(k*60);g+='<text x="'+(180+49*cos(a))+'" y="'+(148+49*sin(a)+4)+'" fill="'+phaseColors[labels[k][0]]+'" font-size="12" text-anchor="middle">'+labels[k]+'</text>';}
   const peer=i<=18?i+18:i-18;
   return '<svg viewBox="0 0 360 298" role="img" aria-label="六相带槽星图，选中槽方向加粗">'+g+'</svg><p>槽 '+i+'：电角 '+fmt(star36Angle(i),0)+'°（模360°为 '+fmt(wrap(star36Angle(i),360),0)+'°）；相带 '+top36(i)+'；与槽 '+peer+' 电势同相。每极对18槽，两槽相量重合。图中方向按电角度顺时针增大。</p>';
  });
 }
 function winding36(el){
  setup(el,'36槽上下层配对（第一节距可变）',slider('em4-w36-y','节距 y₁（槽）',7,9,1,8)+slider('em4-w36-i','上层槽号',1,36,1,1),[8,1],(y,i)=>{
   const j=pair36(i,y),layer=slot=>invert(top36(wrap(slot-1-y,36)+1));
   const rows=Array.from({length:6},(_,g)=>{
    let a='<g transform="translate(0,'+(g*61)+')">';
    for(let k=0;k<6;k++){const n=g*6+k+1,x=64+48*k,t=top36(n),b=layer(n);
     a+='<text x="'+(x+21)+'" y="13" fill="currentColor" font-size="12" text-anchor="middle">'+n+'</text>';
     [[t,18,n===i],[b,40,n===j]].forEach(([v,Y,chosen])=>{a+='<rect x="'+x+'" y="'+Y+'" width="43" height="19" rx="3" fill="'+phaseColors[v[0]]+'" fill-opacity="'+(chosen ? .32 : .10)+'" stroke="'+phaseColors[v[0]]+'" stroke-width="'+(chosen?2.5:1)+'"/><text x="'+(x+21)+'" y="'+(Y+14)+'" text-anchor="middle" font-size="12" fill="currentColor">'+v+'</text>';});
    }
    return a+'<text x="42" y="32" fill="currentColor" text-anchor="middle" font-size="12">上</text><text x="42" y="54" fill="currentColor" text-anchor="middle" font-size="12">下</text></g>';
   }).join('');
   return '<svg viewBox="0 0 360 368" role="img" aria-label="36槽上下层展开表，已选线圈两边粗框">'+rows+'</svg><p>上层 '+i+'（'+top36(i)+'）→ 下层 '+j+'（'+layer(j)+'）；跨 '+y+' 槽，γ='+20*y+'°，'+(y===9?'整距':'短距')+'。每相12线圈，Nc=10且a=2时每支路60匝。每个下层槽有且仅有一个对应上层。</p>';
  });
 }
 function factorCalc(Q,p,y){
  const tau=Q/(2*p),q=Q/(6*p),alpha=360*p/Q,gamma=180*y/tau,kp=sin(rad(gamma/2)),kd=sin(rad(q*alpha/2))/(q*sin(rad(alpha/2)));
  return {tau,q,alpha,gamma,kp,kd,kw:kp*kd};
 }
 function factors36(el){
  setup(el,'绕组因数：实际相量和 / 集中同相叠加',slider('em4-factor-q','总槽数 Q',36,48,12,36)+slider('em4-factor-p','磁极对数 p（1为2极，2为4极）',1,2,1,2)+slider('em4-factor-y','节距 y₁（槽）',1,9,1,7),[36,2,7],(Q,p,y)=>{
   const tau=Q/(2*p),field=el.querySelector('#em4-factor-y');field.max=tau;if(y>tau){y=tau;field.value=y;field.nextElementSibling.textContent=y;}
   const c=factorCalc(Q,p,y),X=24,Y=96,k=260/c.q;let g='';
   for(let idx=0,a=X,b=Y;idx<c.q;idx++){const th=rad((idx-(c.q-1)/2)*c.alpha);const xx=a+k*cos(th),yy=b-k*sin(th);g+='<path d="M'+a+' '+b+'L'+xx+' '+yy+'" stroke="#6579d9" stroke-width="2.5" fill="none"/><circle cx="'+xx+'" cy="'+yy+'" r="2" fill="#6579d9"/>';a=xx;b=yy;}
   g+='<path d="M24 96H'+(24+260*c.kd)+'" stroke="#149d90" stroke-width="3" fill="none"/><path d="M24 145H284" stroke="#db7939" stroke-width="3"/><g font-size="11" fill="currentColor"><text x="24" y="17">蓝：分布线圈电势首尾相加</text><text x="24" y="116">绿：分布合成</text><text x="24" y="162">橙：集中同相，相同总电势标尺</text></g>';
   return '<svg viewBox="0 0 320 175" role="img" aria-label="集中与分布绕组电势相量合成">'+g+'</svg><p>τ='+fmt(c.tau,0)+'槽；q='+fmt(c.q,0)+'；α='+fmt(c.alpha,2)+'°；γ='+fmt(c.gamma,2)+'°；kp₁='+fmt(c.kp)+'；kd₁='+fmt(c.kd)+'；kw₁='+fmt(c.kw)+'。</p><p>整数槽三相、均匀分布，图比较分布系数 kd；短距折扣 kp 另乘。整距仅 kp=1，不保证 kd=1。</p>';
  });
 }
 const pulseCalc=deg=>{let a=rad(deg);return {x:Math.cos(a)/2,y:Math.sin(a)/2,total:Math.cos(a)}};
 function pulsation(el){
  setup(el,'单相脉振的两个反向旋转分量',slider('em4-pulse-t','电流时间相位 ωt（度）',0,360,5,45),[45],t=>{
   const v=pulseCalc(t),X=180,Y=105,L=120,x=L*v.x,y=L*v.y;
   let g='<path d="M20 105H340M180 18V192" stroke="currentColor" opacity=".3" stroke-dasharray="4 4"/><circle cx="180" cy="105" r="60" stroke="currentColor" opacity=".18" fill="none"/>';
   function vec(dx,dy,c){const mag=Math.hypot(dx,dy);if(mag<1e-9)return '<circle cx="'+X+'" cy="'+Y+'" r="4" fill="'+c+'"/>';const a=Math.atan2(dy,dx),ex=X+dx,ey=Y+dy;return '<path d="M'+X+' '+Y+'L'+ex+' '+ey+'" stroke="'+c+'" stroke-width="3" fill="none"/><path d="M'+(ex-9*Math.cos(a-.45))+' '+(ey-9*Math.sin(a-.45))+'L'+ex+' '+ey+'L'+(ex-9*Math.cos(a+.45))+' '+(ey-9*Math.sin(a+.45))+'" stroke="'+c+'" stroke-width="3" fill="none"/>';}
   g+=vec(x,-y,'#6579d9')+vec(x,y,'#db7939')+vec(L*v.total,0,'#149d90')+'<text x="24" y="17" font-size="11" fill="currentColor">蓝/橙：正反向分量；绿：沿固定轴的合量</text>';
   return '<svg viewBox="0 0 360 200" role="img" aria-label="两个反向旋转半幅分量与固定轴合成矢量">'+g+'</svg><p>各分量幅值 0.500；垂直分量 '+fmt(v.y,3)+' 与 '+fmt(-v.y,3)+' 抵消；固定轴合量 '+fmt(Math.abs(v.total)<1e-10?0:v.total,3)+'（以单相磁动势峰值为基准）。</p><p>0°同向相加；90°相消；180°同向反向于正轴；各分量始终恒幅。</p>';
  });
 }
 function sourceChecklist(el){
  if(el.dataset.mounted)return;el.dataset.mounted='1';
  const items=["计算极距、每极每相槽数和槽距电角", "划分60°相带，绘制双层绕组展开图", "计算每相串联匝数", "计算节距、分布及绕组因数", "计算相电动势、线电动势和每极磁通", "解释单相脉振磁动势及其分解", "计算单相与三相基波磁动势", "判断旋转磁动势的转速、方向和位置", "判断高次谐波磁动势的转向"], key='ln:em-ch4:source-checklist:v1';
  el.innerHTML='<fieldset><legend>已自查知识点</legend>'+items.map(t=>'<label><input type="checkbox"> '+t+'</label>').join('')+'</fieldset><output aria-live="polite"></output>';
  const boxes=[...el.querySelectorAll('input')];
  try{const saved=JSON.parse(localStorage.getItem(key)||'[]');boxes.forEach((b,i)=>b.checked=!!saved[i]);}catch{}
  function paint(){el.querySelector('output').textContent=boxes.filter(b=>b.checked).length+'/'+items.length+'（仅自查，不等同于正式掌握度）';try{localStorage.setItem(key,JSON.stringify(boxes.map(b=>b.checked)));}catch{}}
  el.addEventListener('change',paint);paint();
 }
 function historyFactors(el){
  if(el.dataset.mounted)return;el.dataset.mounted='1';
  el.innerHTML='<strong>绕组因数交互计算（历史模型重建）</strong><label>总槽数 Q <select aria-label="总槽数"><option>24</option><option selected>36</option><option>48</option><option>72</option></select></label><label>极对数 p <select aria-label="极对数"><option>1</option><option selected>2</option><option>4</option></select></label><label>线圈节距 y₁ <input type="range" min="1" step="1" value="7" aria-label="线圈节距"><span></span></label><button type="button" class="secondary-button">恢复课件例题参数</button><output aria-live="polite"></output>';
  const [q,p]=el.querySelectorAll('select'),y=el.querySelector('input'),out=el.querySelector('output');
  function paint(){const Q=+q.value,P=+p.value,t=Q/(2*P),n=Q/(6*P),a=360*P/Q;
    y.max=Math.floor(t);y.value=Math.min(+y.value,+y.max);y.nextElementSibling.textContent=y.value+' 槽';
    const kp=sin(PI*+y.value/(2*t)),kd=sin(n*rad(a)/2)/(n*sin(rad(a)/2));
    out.textContent='极距 τ='+fmt(t,2)+' 槽；每极每相槽数 q='+fmt(n,2)+'；槽距电角 α='+fmt(a,2)+'°。'+(Number.isInteger(n)?'kp₁='+fmt(kp)+'；kd₁='+fmt(kd)+'；kw₁='+fmt(kp*kd):'分数槽绕组，不能直接使用此整数槽公式。');
  }
  el.addEventListener('input',paint);el.addEventListener('change',paint);el.querySelector('button').addEventListener('click',()=>{q.value='36';p.value='2';y.value='7';paint()});paint();
 }
 function historyRotate(el){
  if(el.dataset.mounted)return;el.dataset.mounted='1';el.innerHTML='<strong>三相磁动势空间矢量叠加（历史模型重建）</strong><label>电源相序 <select aria-label="电源相序"><option value="1">ABC正相序</option><option value="-1">ACB反相序</option></select></label><label>时间电角度 <input type="range" min="0" max="360" step="5" value="0" aria-label="时间电角度"><span></span></label><label><input type="checkbox" checked> 显示三相分量</label><button class="secondary-button" type="button">重置</button><output aria-live="polite"></output>';
  const seq=el.querySelector('select'),[t,show]=el.querySelectorAll('input'),out=el.querySelector('output');
  function paint(){const a=rad(+t.value),d=+seq.value,axis=[0,2*PI/3,4*PI/3],v=axis.map(b=>[cos(a-d*b)*cos(b),cos(a-d*b)*sin(b)]);const [x,y]=v.reduce(([x,y],[u,w])=>[x+u,y+w],[0,0]);t.nextElementSibling.textContent=t.value+'°';
    const vec=(u,w,c)=>{const X=170+75*u,Y=120-75*w,L=Math.hypot(u,w);if(L<1e-9)return '';const b=Math.atan2(-w,u);return '<path d="M170 120L'+X+' '+Y+' M'+(X-8*cos(b-.4))+' '+(Y-8*sin(b-.4))+'L'+X+' '+Y+'L'+(X-8*cos(b+.4))+' '+(Y-8*sin(b+.4))+'" fill="none" stroke="'+c+'" stroke-width="2.5"/>';};
    out.innerHTML='<svg viewBox="0 0 340 240" role="img" aria-label="三相空间矢量与合成磁动势"><circle cx="170" cy="120" r="112.5" fill="none" stroke="currentColor" opacity=".25"/><path d="M15 120H325M170 5V235" opacity=".3" stroke="currentColor"/>'+ (show.checked?v.map(([u,w],i)=>vec(u,w,['#6579d9','#db7939','#9b7cd4'][i])).join(''):'')+vec(x,y,'#149d90')+'</svg><p>合成幅值 '+fmt(Math.hypot(x,y),2)+' Fφ₁；空间电角 '+fmt((Math.atan2(y,x)*180/PI+360)%360,1)+'°；'+(d===1?'逆时针（A→B→C）':'顺时针（A→C→B）')+'。</p>';
  }
  el.addEventListener('input',paint);el.addEventListener('change',paint);el.querySelector('button').addEventListener('click',()=>{seq.value='1';t.value=0;show.checked=true;paint()});paint();
 }
 function historyQuiz(el){
  if(el.dataset.mounted)return;el.dataset.mounted='1';
  const qs=JSON.parse(el.dataset.historyQuestions),box=document.createElement('div'),result=document.createElement('output');
  const selected=new Map(),sets=qs.map((q,i)=>{const fs=document.createElement('fieldset');const legend=document.createElement('legend');legend.textContent=(i+1)+'. '+q.q;fs.append(legend);
    q.opts.forEach(o=>{const lab=document.createElement('label');const input=document.createElement('input');input.type='radio';input.name='emhist-'+el.dataset.historyExam+'-'+i;input.value=o.label;input.addEventListener('change',()=>{selected.set(i,o.label);result.textContent='已答 '+selected.size+'/'+qs.length;btn.disabled=selected.size!==qs.length;});lab.append(input,document.createTextNode(' '+o.label+'. '+o.text));fs.append(lab);});
    const details=document.createElement('div');details.hidden=true;fs.append(details);box.append(fs);return {fs,details};});
  const btn=document.createElement('button'),reset=document.createElement('button');btn.type=reset.type='button';btn.className=reset.className='secondary-button';btn.textContent='提交并批改';btn.disabled=true;reset.textContent='重做';reset.hidden=true;el.append(box,result,btn,reset);
  const init=()=>{result.textContent='已答 0/'+qs.length;};init();
  btn.addEventListener('click',()=>{let n=0;qs.forEach((q,i)=>{const a=selected.get(i),{fs,details}=sets[i];if(a===q.answer)n++;fs.disabled=true;details.hidden=false;
      const h=document.createElement('p');h.textContent=(a===q.answer?'正确':'错误')+'；正确答案：'+q.answer;details.append(h);
      q.opts.forEach(o=>{const p=document.createElement('p');p.textContent=o.label+'. '+o.feedback;details.append(p);});if(q.hint){const p=document.createElement('p');p.textContent='提示：'+q.hint;details.append(p);}});
    result.textContent='答对 '+n+'/'+qs.length+' 题'+(el.dataset.historyExam==='ch4'?'，'+n*10+'/100 分':'');btn.hidden=true;reset.hidden=false;});
  reset.addEventListener('click',()=>{selected.clear();sets.forEach(({fs,details})=>{fs.disabled=false;fs.querySelectorAll('input').forEach(x=>x.checked=false);details.replaceChildren();details.hidden=true;});btn.hidden=false;btn.disabled=true;reset.hidden=true;init();});
 }
 function historyPulse(el){setup(el,'单相绕组脉振磁动势（空间形状随时间改变幅值）',slider('em4-hp-t','时间电角度（°）',0,360,5,0),[0],t=>{const v=cos(rad(t)),X=i=>22+296*i/120,Y=y=>80-55*y;const pts=Array.from({length:121},(_,i)=>X(i)+','+Y(v*cos(2*PI*i/120))).join(' ');return '<svg viewBox="0 0 340 160" role="img" aria-label="单相脉振磁动势空间余弦分布"><path d="M22 12V147M22 80H318" fill="none" stroke="currentColor" opacity=".5"/><polyline points="'+pts+'" stroke="#149d90" stroke-width="2.5" fill="none"/><text x="25" y="152" fill="currentColor" font-size="11">0°</text><text x="159" y="152" fill="currentColor" font-size="11">180°</text><text x="298" y="152" fill="currentColor" font-size="11">360°</text></svg><p>相电流瞬时值/峰值='+fmt(v,3)+'；沿固定正轴的磁动势/最大幅值='+fmt(v,3)+'。</p>';});}
 function historyPulseDecomp(el){setup(el,'脉振磁动势分解为正、反向两个恒幅旋转分量',slider('em4-hpd-t','时间电角度（°）',0,360,5,45),[45],t=>{const x=cos(rad(t))/2,y=sin(rad(t))/2;const vec=(u,w,c)=>'<path d="M170 100L'+(170+120*u)+' '+(100-120*w)+'" stroke="'+c+'" stroke-width="3" fill="none"/><circle cx="'+(170+120*u)+'" cy="'+(100-120*w)+'" r="3" fill="'+c+'"/>';return '<svg viewBox="0 0 340 200" role="img" aria-label="正、反向旋转磁动势及其合成"><path d="M20 100H320M170 15V185" opacity=".3" stroke="currentColor"/><circle cx="170" cy="100" r="60" fill="none" stroke="currentColor" opacity=".3"/>'+vec(x,y,'#6579d9')+vec(x,-y,'#db7939')+vec(2*x,0,'#149d90')+'</svg><p>正/反向分量各0.5；合成磁动势沿固定轴='+fmt(2*x,3)+' Fφ₁，垂直分量相消。</p>';});}
 function mount(root){root.querySelectorAll('[data-em-ch4]').forEach(el=>{if(el.dataset.emCh4==='historyPulse')historyPulse(el);else if(el.dataset.emCh4==='historyPulseDecomp')historyPulseDecomp(el);else if(el.dataset.emCh4==='historyFactors')historyFactors(el);else if(el.dataset.emCh4==='historyRotate')historyRotate(el);else if(el.dataset.emCh4==='historyQuiz')historyQuiz(el);else if(el.dataset.emCh4==='sourceChecklist')sourceChecklist(el);else if(el.dataset.emCh4==='star36')star36(el);else if(el.dataset.emCh4==='winding36')winding36(el);else if(el.dataset.emCh4==='factors36')factors36(el);else if(el.dataset.emCh4==='pulsation')pulsation(el);else if(el.dataset.emCh4==='winding')winding(el);else if(el.dataset.emCh4==='harmonic')harmonic(el);else if(el.dataset.emCh4==='torque')torque(el);});}
 window.LN_ACCh4={mount,factorCalc,pair36,star36Angle,pulseCalc};
})();
