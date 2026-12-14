'use strict';
function frequencyModels(){
 const deg=180/Math.PI,db=x=>20*Math.log10(x), lg=Math.log10;
 const inv=(a,b,k=1)=>[k*a/(a*a+b*b),-k*b/(a*a+b*b)];
 const polar=(a,p)=>[a*Math.cos(p/deg),a*Math.sin(p/deg)];
 const type=(n,w)=>{let a=1/(w**n*Math.hypot(1,w)*Math.hypot(2,w)),p=-90*n-deg*(Math.atan(w)+Math.atan(w/2));return {a,p,z:polar(a,p)}};
 const fourth=w=>{let z=inv(2*w**4-2.5*w*w,w-2*w**3,10);return {z,a:Math.hypot(...z),p:-90-deg*(Math.atan(2*w)+Math.atan2(.5*w,1-w*w))}};
 const step=w=>({a:36/(Math.hypot(4,w)*Math.hypot(9,w)),p:-deg*(Math.atan(w/4)+Math.atan(w/9))});
 const stability=(k,t,w)=>inv(-(t+1)*w*w,w*(1-t*w*w),k);
 const margin=(a)=>{let w=Math.sqrt((a*a+Math.sqrt(a**4+4))/2);return {w,p:Math.atan(a*w)*deg}};
 const asym=(k,n,breaks,w)=>db(k)-20*n*lg(w)+breaks.reduce((s,[c,d])=>s+d*Math.max(0,lg(w/c)),0);
 const configs={
  bode1:{k:2,n:0,b:[[.125,-20],[.5,-20]],range:[.01,10],y:[-65,15],actual:w=>db(2/(Math.hypot(1,2*w)*Math.hypot(1,8*w)))},
  bode2:{k:8,n:1,b:[[.1,20],[1,-40],[2,-20]],range:[.01,100],y:[-85,65],low:true,actual:w=>db(8*Math.hypot(1,10*w)/(w*Math.hypot(1-w*w,w)*Math.hypot(1,.5*w)))},
  inversea:{k:100,n:0,b:[[.01,-20],[10,20],[100,-20]],range:[.001,1000],y:[-45,50],actual:w=>db(100*Math.hypot(1,.1*w)/(Math.hypot(1,100*w)*Math.hypot(1,.01*w)))},
  inverseb:{k:100,n:2,b:[[Math.sqrt(10),20],[100*Math.sqrt(10),-20]],range:[.1,10000],y:[-90,90],low:true,actual:w=>db(100*Math.hypot(1,w/Math.sqrt(10))/(w*w*Math.hypot(1,w/(100*Math.sqrt(10)))))},
  inversec:{k:10,n:-2,b:[[1,-40],[10,-20]],range:[.1,100],y:[-25,55],actual:(w,z=.05)=>db(10*w*w/(Math.hypot(1-w*w,2*z*w)*Math.hypot(1,.1*w)))}
 };
 return {deg,db,lg,inv,polar,type,fourth,step,stability,margin,asym,configs};
}
function frequencyMount(root){
 const M=frequencyModels(),{deg,db,lg,type,fourth,step,stability,margin,asym,configs}=M;
 let seq=0;
 const colors=['#347fca','#ca832b','#158479','#885dcc'];
 const fmt=(x,n=3)=>Math.abs(x)>9999||(Math.abs(x)>0&&Math.abs(x)<.0001)?x.toExponential(2):Number(x.toFixed(n)).toString();
 const svgText=(x,y,s,anchor='middle',cls='acf-tick')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${s}</text>`;
 const sample=(lo,hi,n=800,log=true)=>Array.from({length:n+1},(_,i)=>log?10**(lg(lo)+(lg(hi)-lg(lo))*i/n):lo+(hi-lo)*i/n);
 const line=(x1,y1,x2,y2,cls='acf-grid',color='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"${color?` stroke="${color}"`:""}/>`;
 const circle=(x,y,color,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="var(--acf-bg,white)" stroke-width="1.5"/>`;
 const legend=(items)=>`<div class="acf-legend">${items.map(([s,c,d])=>`<span><i style="border-color:${c};border-top-style:${d?'dashed':'solid'}"></i>${s}</span>`).join('')}</div>`;
 function graph({title,xr,yr,xt,yt,xlabel='ω (rad/s)',ylabel='L (dB)',log=true,series=[],points=[],guides=[],arrows=[],fills=[],equal=false,height=265}){
  const W=480,H=height,L=57,R=18,U=24,B=48,dx=W-L-R,dy=H-U-B;
  const xl=log?lg(xr[0]):xr[0],xh=log?lg(xr[1]):xr[1];
  let scaleX=dx/(xh-xl),scaleY=dy/(yr[1]-yr[0]),left=L,top=U;
  if(equal){const sc=Math.min(scaleX,scaleY);left=L+(dx-sc*(xh-xl))/2;top=U+(dy-sc*(yr[1]-yr[0]))/2;scaleX=scaleY=sc}
  const X=x=>left+((log?lg(x):x)-xl)*scaleX,Y=y=>top+(yr[1]-y)*scaleY,right=X(xr[1]),bottom=Y(yr[0]),id='acf-clip-'+(++seq);
  const valid=(x,y)=>x>=xr[0]&&x<=xr[1]&&y>=yr[0]&&y<=yr[1];
  const path=(pts,c,d=false,width=2.5)=>`<path d="${pts.filter(p=>p.every(Number.isFinite)).map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(2)+' '+Y(p[1]).toFixed(2)).join(' ')}" fill="none" stroke="${c}" stroke-width="${width}" ${d?'stroke-dasharray="6 4"':''} stroke-linejoin="round" stroke-linecap="round"/>`;
  let grid='',labels='';
  for(const x of xt||[]){if(x<xr[0]-1e-10||x>xr[1]+1e-10)continue;grid+=line(X(x),top,X(x),bottom,(!log&&x===0)?'acf-axis':'acf-grid');labels+=svgText(X(x),bottom+17,fmt(x))}
  for(const y of yt||[]){if(y<yr[0]||y>yr[1])continue;grid+=line(left,Y(y),right,Y(y),y===0?'acf-axis':'acf-grid');labels+=svgText(left-8,Y(y)+4,fmt(y),'end')}
  let data=fills.map(f=>`<polygon points="${f.p.map(([x,y])=>X(x)+' '+Y(y)).join(' ')}" fill="${f.c}" fill-opacity="0.13"/>`).join('')+series.map(s=>path(s.p,s.c,s.d,s.w)).join('');
  let annotations='';
  for(const g of guides){if(g.x!==undefined&&g.x>=xr[0]&&g.x<=xr[1]){data+=line(X(g.x),top,X(g.x),bottom,'acf-guide',g.c||colors[1]);if(g.label)annotations+=svgText(X(g.x)+(g.dx||0),top+12+(g.dy||0),g.label,'middle','acf-note')}
  if(g.y!==undefined&&g.y>=yr[0]&&g.y<=yr[1]){data+=line(left,Y(g.y),right,Y(g.y),'acf-guide',g.c||colors[1]);if(g.label)annotations+=svgText(left+5,Y(g.y)-5,g.label,'start','acf-note')}}
  for(const p of points){if(!valid(p.x,p.y))continue;data+=circle(X(p.x),Y(p.y),p.c||colors[1],p.r||4);if(p.label)annotations+=svgText(X(p.x)+(p.dx??8),Y(p.y)+(p.dy??-8),p.label,p.anchor||'start','acf-note')}
  for(const a of arrows){const [p,q]=a.p;if(!valid(...p)||!valid(...q))continue;const x=X(p[0]),y=Y(p[1]),theta=Math.atan2(Y(q[1])-y,X(q[0])-x)*deg;data+=`<path d="M-6 -4 L5 0 L-6 4 Z" fill="${a.c||colors[0]}" transform="translate(${x} ${y}) rotate(${theta})"/>`}
  return `<div class="acf-graph"><div class="acf-graph-title">${title}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}"><defs><clipPath id="${id}"><rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}"/></clipPath></defs>${grid}<rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}" class="acf-frame"/><g clip-path="url(#${id})">${data}</g>${labels}${annotations}${svgText(left,14,ylabel,'start')}${svgText(right,H-8,xlabel,'end')}</svg></div>`;
 }
 const panel=(el,title,controls,desc)=>{el.innerHTML=`<h4>${title}</h4><div class="acf-controls">${controls}</div><div class="acf-values" aria-live="polite"></div><div class="acf-plots"></div><p class="acf-caption">${desc}</p>`;return {el,controls:el.querySelector('.acf-controls'),values:el.querySelector('.acf-values'),plots:el.querySelector('.acf-plots')}};
 const range=(id,label,min,max,step,val)=>`<label class="acf-control"><span>${label} <output data-read="${id}"></output></span><input type="range" data-v="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
 const num=(id,label,min,max,step,val)=>`<label class="acf-num">${label}<input type="number" data-num="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
 const buttons=(items)=>`<div class="acf-buttons">${items.map(([v,t])=>`<button type="button" data-set="${v}">${t}</button>`).join('')}</div>`;
 const select=(id,label,opts)=>`<label class="acf-num">${label}<select data-v="${id}">${opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`;
 const val=(p,id)=>Number(p.controls.querySelector(`[data-v="${id}"]`).value);
 const set=(p,id,v)=>{const e=p.controls.querySelector(`[data-v="${id}"]`);if(id==='w')e.step='any';e.value=v};
 const read=(p,id,v)=>{const e=p.controls.querySelector(`[data-read="${id}"]`);if(e)e.textContent=v};
 const metrics=(p,items)=>{p.values.innerHTML=items.map(([s,v])=>`<div><span>${s}</span><strong>${v}</strong></div>`).join('')};
 const bind=(p,draw,click)=>{p.controls.addEventListener('input',draw);p.controls.addEventListener('change',draw);p.controls.addEventListener('click',e=>{const b=e.target.closest('button[data-set]');if(b){click?.(b.dataset.set);draw()}});draw()};
 const logTicks=(lo,hi)=>Array.from({length:Math.round(lg(hi)-lg(lo))+1},(_,i)=>10**(lg(lo)+i));
 const bode=(title,f,range,y,ticks,markers=[],guides=[],extras=[])=>graph({title,xr:range,yr:y,xt:logTicks(...range),yt:ticks,series:[{p:sample(...range).map(w=>[w,f(w)]),c:colors[0]},...extras],points:markers,guides});
 const xy=(title,f,xr,yr,xt,yt,points=[],guides=[],arrowFreq=[],negative=false,vector=null)=>{let p=sample(.0001,1000,1600).map(f);const series=[{p,c:colors[0]}];if(negative)series.push({p:p.map(([x,y])=>[x,-y]),c:colors[0],d:true,w:1.5});if(vector)series.push({p:[[0,0],vector],c:colors[1],w:1.5});return graph({title,xr,yr,xt,yt,xlabel:'Re',ylabel:'Im',log:false,equal:true,height:340,series,points,guides,arrows:arrowFreq.map(w=>({p:[f(w),f(w*1.006)]}))})};
 const timeGraph=(title,funcs,yr=[-2,2])=>graph({title,xr:[0,12],yr,xt:[0,2,4,6,8,10,12],yt:[-2,-1,0,1,2].filter(y=>y>=yr[0]&&y<=yr[1]),xlabel:'t (s)',ylabel:'幅值',log:false,series:funcs.map((fn,i)=>({p:sample(0,12,450,false).map(t=>[t,fn(t)]),c:colors[i]}))});
 const phaseGraph=(title,fn,range,y,ticks,markers=[],guides=[],extras=[])=>graph({title,xr:range,yr:y,xt:logTicks(...range),yt:ticks,xlabel:'ω (rad/s)',ylabel:'φ (°)',series:[{p:sample(...range).map(w=>[w,fn(w)]),c:colors[0]},...extras],points:markers,guides});
 root.querySelectorAll('[data-acfreq]').forEach(el=>{
  if(el.dataset.mounted)return;el.dataset.mounted='true';const id=el.dataset.acfreq;
  if(id==='step'){
   const p=panel(el,'阶跃反求频响：扫频',range('w','角频率 ω（对数滑块）',-1,2,.01,1),'两张图采用同一频率；虚线标出转折点4、9 rad/s。');
   bind(p,()=>{const w=10**val(p,'w'),s=step(w);read(p,'w',fmt(w)+' rad/s');metrics(p,[['幅值',fmt(s.a,5)],['分贝',fmt(db(s.a),2)+' dB'],['相位',fmt(s.p,2)+'°']]);p.plots.innerHTML=bode('对数幅频特性',w=>db(step(w).a),[.1,100],[-65,5],[-60,-40,-20,0],[{x:w,y:db(s.a)}],[{x:4,label:'4'},{x:9,label:'9',dy:13},{x:w,c:colors[2]}])+phaseGraph('相频特性',w=>step(w).p,[.1,100],[-180,0],[-180,-135,-90,-45,0],[{x:w,y:s.p}],[{x:w,c:colors[2]}])});
  }else if(id==='error'){
   const p=panel(el,'原输入与稳态误差（双频叠加）',buttons([['all','双频叠加'],['one','ω=1'],['two','ω=2']]),'蓝色为输入，橙色为稳态误差。仅绘稳态，不包含初始暂态。');let mode='all';
   bind(p,()=>{let r1=t=>Math.sin(t+Math.PI/6),r2=t=>-Math.cos(2*t-Math.PI/4),e1=t=>Math.sqrt(2/5)*Math.sin(t+(30+Math.atan(1/3)*deg)/deg),e2=t=>-Math.sqrt(5/8)*Math.cos(2*t+(-45+Math.atan(1/3)*deg)/deg);metrics(p,[['当前分量',mode==='all'?'双频':mode==='one'?'ω=1':'ω=2']]);p.plots.innerHTML=timeGraph('输入 r(t) 与误差 eₛₛ(t)',mode==='all'?[t=>r1(t)+r2(t),t=>e1(t)+e2(t)]:mode==='one'?[r1,e1]:[r2,e2])+legend([['输入',colors[0]],['误差',colors[1]]])},v=>mode=v);
  }else if(id==='sine'){
   const p=panel(el,'同频正弦的幅值与相位实验',range('a','幅值比',0,1.4,.001,.6325)+range('p','相位变化（°）',-180,180,.1,18.435)+buttons([['reset','恢复 ω=1 的情况']]),'输入与输出频率保持相同。此实验独立调节幅相以帮助理解复数乘法。');
   bind(p,()=>{let a=val(p,'a'),phi=val(p,'p');read(p,'a',fmt(a,4));read(p,'p',fmt(phi,2)+'°');metrics(p,[['幅值比',fmt(a,4)],['相位',fmt(phi,2)+'°']]);p.plots.innerHTML=timeGraph('正弦输入与稳态输出',[t=>Math.sin(t),t=>a*Math.sin(t+phi/deg)],[-1.5,1.5])+legend([['输入',colors[0]],['输出',colors[1]]])},()=>{set(p,'a',.6325);set(p,'p',18.435)});
  }else if(id==='types'){
   const p=panel(el,'四型系统比较与频率向量',select('n','系统型别',[[0,'0 型'],[1,'Ⅰ 型'],[2,'Ⅱ 型'],[3,'Ⅲ 型']])+range('w','角频率 ω（对数滑块）',-2,2,.01,0)+buttons([['cross','定位坐标轴交点'],['reset','恢复初始值']]),'四幅线性复平面图均保留，截断无穷远；下方径向压缩图保持角度，径向比例非线性。');
   bind(p,()=>{const n=val(p,'n'),w=10**val(p,'w'),s=type(n,w);read(p,'w',fmt(w)+' rad/s');metrics(p,[['幅值',fmt(s.a,5)],['连续相角',fmt(s.p,2)+'°'],['实部',fmt(s.z[0],5)],['虚部',fmt(s.z[1],5)]]);
    const all=[0,1,2,3].map(i=>{let r=i===0?.65:1.2, ticks=i===0?[-.5,0,.5]:[-1,0,1];let z=type(i,Math.SQRT2).z;return xy(['0 型','Ⅰ 型','Ⅱ 型','Ⅲ 型'][i]+'：正频率曲线',v=>type(i,v).z,[-r,r],[-r,r],ticks,ticks,[{x:z[0],y:z[1]},...(i===0?[{x:.5,y:0,label:'0.5'}]:[]),...(i===n?[{x:s.z[0],y:s.z[1],c:colors[2]}]:[])],i===1?[{x:-.75,label:'Re=−0.75'}]:[],[.65,1.4,2.2])}).join('');
    const comp=z=>{let a=Math.hypot(...z);return z.map(v=>v/(.5+a))},c=comp(s.z);p.plots.innerHTML=`<div class="acf-quad">${all}</div>`+graph({title:'选中系统的频率向量（径向压缩）',xr:[-1.1,1.1],yr:[-1.1,1.1],xt:[-1,0,1],yt:[-1,0,1],xlabel:'压缩 Re',ylabel:'压缩 Im',log:false,equal:true,height:310,series:[{p:sample(.0001,1000).map(v=>comp(type(n,v).z)),c:colors[n]},{p:[[0,0],c],c:colors[1]}],points:[{x:c[0],y:c[1]}]})},v=>{if(v==='cross')set(p,'w',lg(Math.SQRT2));else{set(p,'n',0);set(p,'w',0)}});
  }else if(id==='fourth'){
   const p=panel(el,'四阶开环曲线：频率定位',range('w','角频率 ω（对数滑块）',-2,2,'any',lg(1/Math.SQRT2))+buttons([['real','定位实轴交点'],['imag','定位虚轴交点']]),'橙点为当前频率；线性复平面等比例，低频部分超出视野时截断。');
   bind(p,()=>{let w=10**val(p,'w'),s=fourth(w);read(p,'w',fmt(w,4)+' rad/s');metrics(p,[['实部',fmt(s.z[0],5)],['虚部',fmt(s.z[1],5)],['幅值',fmt(s.a,5)],['连续相角',fmt(s.p,2)+'°']]);p.plots.innerHTML=xy('四阶系统 Nyquist 正频率部分',v=>fourth(v).z,[-33,12],[-30,20],[-30,-20,-10,0,10],[-30,-20,-10,0,10,20],[{x:-40/3,y:0,label:'−13.333',dx:-8,dy:-11,anchor:'end'},{x:0,y:40/(3*Math.sqrt(5)),label:'j5.963',dy:-9},{x:s.z[0],y:s.z[1],c:colors[1],r:5}],[{x:-25,label:'Re=−25'}],[.35,.8,.99,1.25],false,s.z)+legend([['频率曲线',colors[0]],['当前频率 / 渐近线',colors[1]]])},v=>set(p,'w',lg(v==='real'?1/Math.SQRT2:Math.sqrt(5)/2)));
  }else if(id==='factors'){
   const p=panel(el,'典型环节：渐近线与精确幅频对比',select('kind','选择环节',[[0,'一阶惯性'],[1,'一阶微分'],[2,'二阶振荡']]),'统一转折频率1 rad/s，二阶阻尼比0.5。');
   bind(p,()=>{const k=val(p,'kind'),s=k===1?1:-1,n=k===2?2:1;const real=w=>k===2?-10*lg((1-w*w)**2+w*w):s*10*lg(1+w*w);metrics(p,[['转折频率','1 rad/s'],['高频斜率',`${s*n*20} dB/dec`]]);p.plots.innerHTML=bode('典型环节',w=>s*n*20*Math.max(0,lg(w)),[.01,100],[-85,85],[-80,-40,0,40,80],[{x:1,y:0}],[{x:1,label:'转折频率'}],[{p:sample(.01,100).map(w=>[w,real(w)]),c:colors[1],d:true}])+legend([['渐近折线',colors[0]],['实际曲线',colors[1],true]])});
  }else if(configs[id]){
   const c=configs[id],isC=id==='inversec',p=panel(el,({bode1:'例（1）',bode2:'例（2）',inversea:'5-12(a)',inverseb:'5-12(b)',inversec:'5-12(c)'})[id]+'：渐近线与精确幅频',range('w','角频率 ω（对数滑块）',lg(c.range[0]),lg(c.range[1]),.001,Math.max(lg(c.range[0]),Math.min(lg(c.range[1]),0)))+(isC?range('z','阻尼比 ζ',.02,1,.01,.05):'')+buttons(c.b.map(([w],i)=>[String(i),'定位 '+fmt(w,4)]).concat(isC?[['reset','恢复 ζ=0.05']]:[])),'蓝色折线为渐近特性，橙色虚线为精确计算；辅助线为低频延长线（适用时）。');
   bind(p,()=>{let w=10**val(p,'w'),z=isC?val(p,'z'):.05;read(p,'w',fmt(w,4)+' rad/s');if(isC)read(p,'z',fmt(z,2));let app=asym(c.k,c.n,c.b,w),real=c.actual(w,z);metrics(p,[['渐近幅值',fmt(app,3)+' dB'],['实际幅值',fmt(real,3)+' dB'],['实际−渐近',fmt(real-app,3)+' dB'],...(isC?[['ω=1 处修正',fmt(c.actual(1,z)-20,3)+' dB']]:[])]);
    let pts=[c.range[0],...c.b.map(x=>x[0]),c.range[1]].map(v=>[v,asym(c.k,c.n,c.b,v)]),extras=[{p:sample(...c.range,1200).map(v=>[v,c.actual(v,z)]),c:colors[1],d:true}];if(c.low)extras.push({p:[c.b[0][0],id==='inverseb'?10:2].map(v=>[v,asym(c.k,c.n,[],v)]),c:colors[2],d:true,w:1.5});
    let ticks=[];for(let y=Math.ceil(c.y[0]/20)*20;y<=c.y[1];y+=20)ticks.push(y);
    p.plots.innerHTML=graph({title:'对数幅频特性',xr:c.range,yr:c.y,xt:logTicks(...c.range),yt:ticks,series:[{p:pts,c:colors[0]},...extras],points:[...pts.slice(1,-1).map(([x,y],i)=>({x,y,label:fmt(y,2)+' dB',dx:5,dy:-9-(i%2)*13,c:colors[0]})),{x:w,y:app,c:colors[2]},{x:w,y:real,c:colors[1]},...(isC?[{x:1,y:c.actual(1,z),label:fmt(c.actual(1,z),2)+' dB',dy:-10}]:[])],guides:c.b.map(([x],i)=>({x,label:fmt(x,4),dy:13*(i%2)})).concat([{x:w,c:colors[2]}])})+legend([['渐近折线',colors[0]],['实际特性',colors[1],true],...(c.low?[['低频延长线',colors[2],true]]:[])])+`<div class="acf-slopes">${[-20*c.n,...c.b.map((_,i)=>-20*c.n+c.b.slice(0,i+1).reduce((s,b)=>s+b[1],0))].map((s,i)=>`<span>第${i+1}段：${s} dB/dec</span>`).join('')}</div>`},v=>{if(v==='reset')set(p,'z',.05);else set(p,'w',lg(c.b[Number(v)][0]))});
  }else if(id==='stability'){
   const p=panel(el,'5-16：奈氏曲线、参数域与稳定性',range('k','增益 K',.1,12,.01,1)+range('t','时间常数 T（s）',.01,4,.001,2)+num('k','K 精确输入',.0001,100,'any',1)+num('t','T 精确输入（s）',.0001,100,'any',2)+buttons([['s','稳定'],['m','临界稳定'],['u','不稳定'],['ten','K=10 的临界值']]),'主图为线性等比例复平面，正负频率对称；补偿弧另以径向压缩示意，箭头表示完整奈氏路径方向。');
   let K=1,T=2;const sync=()=>{set(p,'k',K);set(p,'t',T);p.controls.querySelector('[data-num=k]').value=K;p.controls.querySelector('[data-num=t]').value=T};
   p.controls.addEventListener('input',e=>{let i=e.target;if(i.dataset.v==='k'){K=Number(i.value);p.controls.querySelector('[data-num=k]').value=K}else if(i.dataset.v==='t'){T=Number(i.value);p.controls.querySelector('[data-num=t]').value=T}else if(i.dataset.num&&Number(i.value)>0&&Number(i.value)<=100){if(i.dataset.num==='k'){K=Number(i.value);set(p,'k',K)}else{T=Number(i.value);set(p,'t',T)}}draw()});p.controls.addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(!b)return;[K,T]=({s:[1,2],m:[1.5,2],u:[2,2],ten:[10,1/9]})[b.dataset.set];sync();draw()});
   function draw(){let v=K*T/(T+1),cross=1/Math.sqrt(T),near=Math.abs(v-1)<1e-8;read(p,'k',fmt(K,5));read(p,'t',fmt(T,6));metrics(p,[['负实轴交点',fmt(-v,5)],['相位穿越频率',fmt(cross,5)+' rad/s'],['闭环稳定性',near?'临界稳定':v<1?'稳定':'不稳定（2个右半平面根）'],['增益裕度',fmt(1/v,4)+' 倍']]);
    let f=w=>stability(K,T,w),r=Math.max(1.6,v*1.5),xrange=[-2*r,.5*r],yr=[-1.3*r,1.3*r],xt=[-v,-1,0].filter((x,i,a)=>a.findIndex(y=>Math.abs(x-y)<1e-6)===i).sort((a,b)=>a-b);
    const main=xy('线性复平面（截断无穷远）',f,xrange,yr,xt,[-r,0,r],[{x:-1,y:0,c:'#d14545',r:5,label:'−1',dy:-14,dx:0,anchor:'middle'},{x:-v,y:0,label:fmt(-v,3),dy:20,dx:0,anchor:'middle',c:colors[0]}],[],[.85*cross,1.25*cross],true);
    let compress=z=>{let a=Math.hypot(...z);return z.map(x=>x/(1+a))},pos=sample(.000001,10000,1200).map(w=>compress(f(w))),neg=pos.map(([x,y])=>[x,-y]),arc=Array.from({length:101},(_,i)=>{let t=Math.PI/2-Math.PI*i/100;return [Math.cos(t),Math.sin(t)]});let q=compress([-v,0]);
    const full=graph({title:'完整路径拓扑（径向压缩，非线性比例）',xr:[-1.1,1.1],yr:[-1.1,1.1],xt:[-1,0,1],yt:[-1,0,1],xlabel:'压缩 Re',ylabel:'压缩 Im',log:false,equal:true,height:300,series:[{p:pos,c:colors[0]},{p:neg,c:colors[0],d:true},{p:arc,c:colors[1],d:true}],points:[{x:-.5,y:0,c:'#d14545',label:'−1'},{x:q[0],y:q[1],c:colors[0]}],arrows:[{p:[compress(f(cross)),compress(f(cross*1.01))]},{p:[compress([f(cross)[0],-f(cross)[1]]),compress([f(cross*.99)[0],-f(cross*.99)[1]])]},{p:[[1,0],[.999,-.02]],c:colors[1]}]});
    // Traversal for the RHP clockwise contour: negative frequencies toward zero, right-hand detour, positive frequencies away from zero.
    let tr=Math.max(4,T*1.1),kr=Math.max(5,K*1.1),bd=sample(Math.max(.0001,1/(kr-1)),tr,400,false).map(t=>[t,1+1/t]);const domain=graph({title:'K、T 稳定域（边界不包含）',xr:[0,tr],yr:[0,kr],xt:[0,tr/4,tr/2,tr*3/4,tr],yt:[0,kr/5,kr*2/5,kr*3/5,kr*4/5,kr],xlabel:'T (s)',ylabel:'K',log:false,series:[{p:bd,c:colors[2]}],fills:[{p:[[0,0],[0,kr],...bd,[tr,0]],c:colors[2]}],points:[{x:T,y:K,c:near?colors[1]:v<1?colors[2]:'#d14545',label:`(${fmt(T,3)}, ${fmt(K,3)})`,dy:-10,anchor:'end',dx:-7}],guides:[{y:1,c:colors[2]}]});
    p.plots.innerHTML=main+full+domain+legend([['正频率',colors[0]],['负频率',colors[0],true],['无穷远补偿弧',colors[1],true],['稳定域边界 K=1+1/T，下方稳定',colors[2]]]);}
   sync();draw();
  }else if(id==='margin'){
   const p=panel(el,'5-21：参数 a、幅值穿越与相角裕度',range('a','参数 a',.05,2,.001,2**(-.25))+buttons([['reset','恢复 45° 相角裕度']]),'上图先定位0 dB，下图在同频率读相角距离。绿色线段是相角裕度。');
   let exact=2**(-.25);p.controls.querySelector('[data-v=a]').addEventListener('input',()=>{exact=null});
   bind(p,()=>{let a=exact??val(p,'a'),m=margin(a),w=m.w,ph=w=>-180+deg*Math.atan(a*w),f=w=>10*lg(1+a*a*w*w)-40*lg(w);read(p,'a',fmt(a,5));metrics(p,[['幅值穿越频率',fmt(w,5)+' rad/s'],['相角裕度',fmt(m.p,4)+'°']]);p.plots.innerHTML=bode('对数幅频特性',f,[.01,100],[-90,85],[-80,-60,-40,-20,0,20,40,60,80],[{x:w,y:0,label:'0 dB'}],[{x:w}])+phaseGraph('相频特性',ph,[.01,100],[-185,-85],[-180,-135,-90],[{x:w,y:ph(w),label:'γ='+fmt(m.p,2)+'°'}],[{x:w}],[{p:[[w,-180],[w,ph(w)]],c:colors[2],w:3}])},()=>{exact=2**(-.25);set(p,'a',exact)});
  }
 });
}
if(typeof window!=='undefined')window.LN_MOUNT_AC_FREQUENCY=frequencyMount;
if(typeof module!=='undefined')module.exports={frequencyModels};
