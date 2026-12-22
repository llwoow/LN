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
 function mount(root){root.querySelectorAll('[data-em-ch4]').forEach(el=>{if(el.dataset.emCh4==='winding')winding(el);else if(el.dataset.emCh4==='harmonic')harmonic(el);else if(el.dataset.emCh4==='torque')torque(el);});}
 window.LN_ACCh4={mount};
})();
