'use strict';
(() => {
 const {PI,sin,cos,atan2,sqrt,hypot,abs,max,min}=Math,rd=x=>x*PI/180,fmt=(x,n=3)=>Number(abs(x)<1e-10?0:x).toFixed(n);
 const control=(id,label,min,max,step,val)=>'<label for="'+id+'">'+label+' <input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><span></span></label>';
 function setup(el,title,controls,defaults,draw){
  if(el.dataset.mounted)return;el.dataset.mounted='1';el.innerHTML='<strong>'+title+'</strong>'+controls+'<button type="button" class="secondary-button">重置</button><output aria-live="polite"></output>';
  const fields=[...el.querySelectorAll('input')];const paint=()=>{fields.forEach(f=>f.nextElementSibling.textContent=f.value);el.querySelector('output').innerHTML=draw(...fields.map(f=>+f.value));};el.addEventListener('input',paint);el.querySelector('button').addEventListener('click',()=>{fields.forEach((f,i)=>f.value=defaults[i]);paint()});paint();
 }
 const svg=(name,body,h=174)=>'<svg viewBox="0 0 360 '+h+'" role="img" aria-label="'+name+'">'+body+'</svg>';
 const label=(x,y,t,col='currentColor',size=11,anc='start')=>'<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+size+'" text-anchor="'+anc+'">'+t+'</text>';
 const line=(x,y,X,Y,c='currentColor',w=1)=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'"/>';
 const dot=(x,y,c='#db7939')=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c+'"/>';
 function graph({x0,x1,y0,y1,curves,points=[],xticks,yticks,caption}){
  const X=x=>38+306*(x-x0)/(x1-x0),Y=y=>143-125*(y-y0)/(y1-y0);
  let g=line(38,18,38,143)+line(38,Y(y0<=0&&y1>=0?0:y0),344,Y(y0<=0&&y1>=0?0:y0));
  for(const x of xticks)g+=line(X(x),143,X(x),147)+label(X(x),160,x,'currentColor',10,'middle');
  for(const y of yticks)g+=line(34,Y(y),38,Y(y))+label(31,Y(y)+4,y,'currentColor',10,'end');
  for(const [fun,col] of curves){
   const segments=[];let seq=[];
   for(let i=0;i<=160;i++){const x=x0+(x1-x0)*i/160,y=fun(x);if(Number.isFinite(y)){seq.push(X(x).toFixed(2)+','+Y(y).toFixed(2));}else if(seq.length){segments.push(seq);seq=[];}}
   if(seq.length)segments.push(seq);g+=segments.filter(a=>a.length>1).map(a=>'<polyline points="'+a.join(' ')+'" fill="none" stroke="'+col+'" stroke-width="2.5"/>').join('');
  }
  for(const [x,y,c] of points)if(Number.isFinite(y))g+=dot(X(x),Y(y),c);
  return svg(caption,g+label(42,10,caption),172);
 }
 function phasor(el){
  setup(el,'发电机/电动机电流方向、相量和与调整率',control('em6-mode','模式（0发电，1电动）',0,1,1,0)+control('em6-phi','电流滞后端电压角 φ（度）',-60,60,5,35)+control('em6-I','电流幅值 I（p.u.）',0,1.2,.1,.8),[0,35,.8],(mode,phi,I)=>{
   const r=.02,x=.6,ir=I*cos(rd(phi)),ii=-I*sin(rd(phi)),dr=r*ir-x*ii,di=r*ii+x*ir,sign=mode?-1:1,er=1+sign*dr,ei=sign*di;
   const ox=100,oy=87,k=83;const X=x=>ox+k*x,Y=y=>oy-k*y;
   function arrow(x,y,a,b,col){const dx=X(a)-X(x),dy=Y(b)-Y(y),l=hypot(dx,dy);if(l<1e-8)return '';const ux=dx/l,uy=dy/l,ex=X(a),ey=Y(b);return line(X(x),Y(y),ex,ey,col,2.5)+'<path d="M'+(ex-7*ux-3*uy)+' '+(ey-7*uy+3*ux)+'L'+ex+' '+ey+'L'+(ex-7*ux+3*uy)+' '+(ey-7*uy-3*ux)+'" stroke="'+col+'" fill="none" stroke-width="2"/>';}
   const g=line(16,oy,344,oy,'#8494a1')+line(ox,16,ox,160,'#8494a1')+arrow(0,0,1,0,'#149d90')+arrow(1,0,er,ei,'#db7939')+arrow(0,0,er,ei,'#6579d9')+arrow(0,0,.55*ir,.55*ii,'#8a8293')+label(X(1),Y(0)+15,'U')+label(X(er)+6,Y(ei)-6,'E₀')+label(7,12,mode?'U=E₀+ZI，I流入':'E₀=U+ZI，I流出')+label(6,163,'灰色：I方向（非电压刻度）');
   return svg('内部电势、端电压、阻抗压降与电流方向',g)+'<p>'+ (mode?'电动机':'发电机')+'；I='+fmt(ir)+ (ii<0?' − j':' + j')+fmt(abs(ii))+' p.u.；E₀='+fmt(er)+(ei<0?' − j':' + j')+fmt(abs(ei))+' p.u.；|E₀|='+fmt(hypot(er,ei))+'，arg E₀='+fmt(atan2(ei,er)*180/PI,2)+'°。</p><p>电压相量同一比例；R_a=.02，X_s=.6。橙色为'+(mode?'−ZI':'ZI')+'。</p>';
  });
 }
 function pqcalc(d,e,xd,xq){
  const a=rd(d),id=(e-cos(a))/xd,iq=sin(a)/xq,p=iq*cos(a)+id*sin(a),q=id*cos(a)-iq*sin(a);
  return [p,q,cos(a)*e/xd+cos(2*a)*(1/xq-1/xd)];
 }
 function pq(el){
  setup(el,'凸极/隐极同一标幺基准下 P、Q 与功角',control('em6-d','发电机功角 δ（度）',-90,90,5,30)+control('em6-e','E₀（p.u.）',.8,1.6,.1,1.3)+control('em6-xd','X_d（p.u.）',.8,1.8,.1,1.2)+control('em6-xq','X_q（p.u.）',.4,.8,.1,.6),[30,1.3,1.2,.6],(d,e,xd,xq)=>{
   const [p,q,slope]=pqcalc(d,e,xd,xq),P=a=>pqcalc(a,e,xd,xq)[0],Q=a=>pqcalc(a,e,xd,xq)[1];
   return graph({x0:-90,x1:90,y0:-3,y1:3,curves:[[P,'#149d90'],[Q,'#6579d9']],points:[[d,p,'#149d90'],[d,q,'#6579d9']],xticks:[-90,-45,0,45,90],yticks:[-3,-1.5,0,1.5,3],caption:'有功P（绿）、无功Q（蓝）'})+'<p>P='+fmt(p)+' p.u.；Q='+fmt(q)+' p.u.；dP/dδ='+fmt(slope)+' p.u./rad；'+(slope>1e-9?'正斜率，小扰动静态回拉。':slope<-1e-9?'负斜率，不满足静态回拉条件。':'斜率为零，静态边界。')+'</p><p>U=1，忽略电阻、标幺基准含三相因子；不作动态稳定保证。X_d=X_q 时磁阻功率项消失。</p>';
  });
 }
 const samples=[[0,0],[.5,60],[1,120],[1.5,165],[2,200],[2.5,225],[3,240]];
 const occval=x=>{for(let i=1;i<samples.length;i++)if(x<=samples[i][0]){const [x0,y0]=samples[i-1],[x1,y1]=samples[i];return y0+(y1-y0)*(x-x0)/(x1-x0)}return 240};
 function occ(el){
  setup(el,'同励磁点比较空载曲线、气隙线与短路曲线',control('em6-if','场电流 If（A）',.5,3,.1,2),[2],i=>{
   const E=occval(i),Ea=120*i,Is=50*i,R=.2,x=sqrt((E/Is)**2-R*R),xa=sqrt((Ea/Is)**2-R*R);
   const graph1=graph({x0:0,x1:3,y0:0,y1:360,curves:[[occval,'#149d90'],[x=>120*x,'#6579d9']],points:[[i,E,'#149d90'],[i,Ea,'#6579d9']],xticks:[0,1,2,3],yticks:[0,120,240,360],caption:'相电势(V)：OCC绿，气隙线蓝'});
   const graph2=graph({x0:0,x1:3,y0:0,y1:150,curves:[[x=>50*x,'#db7939']],points:[[i,Is,'#db7939']],xticks:[0,1,2,3],yticks:[0,50,100,150],caption:'相短路电流(A)：横轴同为If(A)'});
   return graph1+graph2+'<p>E_oc='+fmt(E,1)+' V；E_ag='+fmt(Ea,1)+' V；I_sc='+fmt(Is,1)+' A；饱和 X_s='+fmt(x)+' Ω，不饱和 X_s='+fmt(xa)+' Ω。</p><p>合成曲线模型，非实测；R_a=.2Ω，额定速度不变。</p>';
  });
 }
 function regulation(el){
  setup(el,'外特性与调整特性：固定量不同',control('em6-regphi','φ滞后角（度）',-60,60,5,35)+control('em6-regi','负载电流（p.u.）',0,1.2,.1,.8),[35,.8],(phi,I)=>{
   const a=rd(phi),R=.02,X=.6,E=1.2;
   const A=i=>i*(R*cos(a)+X*sin(a)),B=i=>i*(X*cos(a)-R*sin(a));
   const u=i=>sqrt(E*E-B(i)**2)-A(i),e=i=>hypot(1+A(i),B(i));
   const g=graph({x0:0,x1:1.2,y0:0,y1:2,curves:[[u,'#149d90'],[e,'#6579d9']],points:[[I,u(I),'#149d90'],[I,e(I),'#6579d9']],xticks:[0,.4,.8,1.2],yticks:[0,.5,1,1.5,2],caption:'外特性U（绿）、调整所需E₀（蓝）'});
   return g+'<p>固定 E₀=1.2，U='+fmt(u(I))+' p.u.；固定 U=1，所需 E₀='+fmt(e(I))+' p.u.；φ='+phi+'°。</p><p>相同I和φ、隐极恒参数；蓝线为所需内部电势，不是非线性饱和下精确励磁电流。</p>';
  });
 }
 function vcurve(el){
  setup(el,'同步电动机V曲线：固定输入有功，改变励磁',control('em6-v-e','E₀（p.u.）',.5,1.6,.05,.8)+control('em6-v-p','P（p.u.）',.2,.8,.1,.6),[.8,.6],(e,p)=>{
   const x=.8,a=p*x,calc=v=>v<a?NaN:(1-sqrt(v*v-a*a))/x,q=calc(e),i=hypot(p,q),opt=sqrt(1+a*a);
   const g=graph({x0:.5,x1:1.6,y0:0,y1:1.6,curves:[[v=>hypot(p,calc(v)),'#149d90']],points:[[e,i,'#db7939'],[opt,p,'#6579d9']],xticks:[.5,.8,1.1,1.4,1.6],yticks:[0,.4,.8,1.2,1.6],caption:'固定有功时定子电流 |I|(p.u.)'});
   return g+(Number.isFinite(q)?'<p>输入 Q='+fmt(q)+' p.u.，I='+fmt(i)+' p.u.；'+(q>1e-8?'欠励，吸收无功。':q<-1e-8?'过励，向电网送无功。':'单位功率因数。')+'</p>':'<p>该励磁不足以维持要求的有功：无稳定小角同步解。</p>')+'<p>最小电流条件 E₀='+fmt(opt)+' p.u.，I='+fmt(p)+' p.u.；U=1、X_s=.8、R≈0，不计限流和饱和。</p>';
  });
 }
 const ac=t=>1/1.5+(1/.35-1/1.5)*Math.exp(-t/.5)+(1/.2-1/.35)*Math.exp(-t/.04);
 function short(el){
  setup(el,'突然对称短路：对称交流与直流偏置',control('em6-short-t','观察时间（s）',0,2,.01,.10)+control('em6-short-angle','故障相位（度）',0,90,15,0),[.10,0],(t,a)=>{
   const init=-sqrt(2)*ac(0)*sin(rd(a)),instant=x=>sqrt(2)*ac(x)*sin(2*PI*50*x+rd(a))+init*Math.exp(-x/.08);
   const graph1=graph({x0:0,x1:2,y0:0,y1:5,curves:[[ac,'#149d90']],points:[[t,ac(t),'#db7939']],xticks:[0,.5,1,1.5,2],yticks:[0,1,3,5],caption:'对称交流有效值包络（p.u.）'});
   const graph2=graph({x0:0,x1:.12,y0:-15,y1:15,curves:[[instant,'#6579d9']],points:[],xticks:[0,.04,.08,.12],yticks:[-15,-7.5,0,7.5,15],caption:'首120ms瞬时电流（p.u.）'});
   return graph1+graph2+'<p>I_ac('+fmt(t,2)+'s)='+fmt(ac(t))+' p.u.；初始对称有效值 5.000，稳态 0.667；I_dc(0)='+fmt(init)+' p.u.，瞬时初值='+fmt(instant(0))+'。直流分量时间常数 0.08s。</p><p>固定示例参数，瞬时曲线按故障前空载初始电流为0设置；不是保护整定数据。</p>';
  });
 }
 function reluctance(el){
  setup(el,'固定电流幅值，磁阻差与转矩',control('em6-rel-a','电角 α（度）',-90,90,5,45)+control('em6-rel-Lq','L_q（H）',.04,.10,.01,.04),[45,.04],(a,Lq)=>{
   const calc=d=>.75*2*(.1-Lq)*100*sin(2*rd(d));
   return graph({x0:-90,x1:90,y0:-10,y1:10,curves:[[calc,'#149d90']],points:[[a,calc(a),'#db7939']],xticks:[-90,-45,0,45,90],yticks:[-15,-7.5,0,7.5,15],caption:'理想磁阻转矩(N·m)'})+'<p>α='+a+'°；i_d='+fmt(10*cos(rd(a)),2)+' A，i_q='+fmt(10*sin(rd(a)),2)+' A，T_e='+fmt(calc(a),2)+' N·m。'+(Lq===.1?'两轴电感相等，磁阻转矩消失。':'固定电感和电流幅值，|α|=45°达到最大幅值。')+'</p><p>p=2、L_d=.10H、电流空间矢量峰值10A。</p>';
  });
 }
 function hVector(x,y,c,ox=175,oy=105,k=75){
  const dx=k*x,dy=-k*y,ex=ox+dx,ey=oy+dy,a=Math.atan2(dy,dx);if(Math.hypot(dx,dy)<1e-8)return '';
  return line(ox,oy,ex,ey,c,3)+'<path d="M'+(ex-9*cos(a-.42))+' '+(ey-9*sin(a-.42))+'L'+ex+' '+ey+'L'+(ex-9*cos(a+.42))+' '+(ey-9*sin(a+.42))+'" stroke="'+c+'" fill="none" stroke-width="2"/>';
 }
 function ccwRing(){return '<path d="M258 105 A83 83 0 0 0 142 29" fill="none" stroke="currentColor" opacity=".4" stroke-width="1.7"/><path d="M151 22L142 29L153 33" stroke="currentColor" fill="none" stroke-width="2"/>'+label(12,18,'共同旋转方向：逆时针','currentColor',12);}
 function historyDelta(el){setup(el,'同步电机的功角（外圈箭头已纠正）',control('em6-hd','当前功角（°）',-80,80,5,30),[30],a=>{
  const x=cos(rd(a)),y=sin(rd(a));return svg('F₀超前或滞后合成磁动势F，外圈共同逆时针',ccwRing()+hVector(1,0,'#149d90')+hVector(x,y,'#db7939')+label(253,119,'F','#149d90')+label(175+75*x,100-75*y,'F₀','#db7939'))+'<p>δ='+a+'°；'+(a>0?'发电机（F₀沿共同转向超前F）':a<0?'电动机（F₀沿共同转向滞后F）':'零功角（理想无有功转换）')+'；采用同步旋转坐标系。忽略电枢电阻等因素。</p>';});}
 function historyOCC(el){setup(el,'同步发电机空载特性（归一化重建示意）',control('em6-ho','相对励磁电流',0,3,.05,1.5),[1.5],i=>{const e=x=>1.5*Math.tanh(x/1.5);return graph({x0:0,x1:3,y0:0,y1:3,curves:[[x=>x,'#6579d9'],[e,'#149d90']],points:[[i,i,'#6579d9'],[i,e(i),'#149d90']],xticks:[0,1,2,3],yticks:[0,1,2,3],caption:'气隙线与考虑磁饱和的示意值'})+'<p>未饱和理论值 '+fmt(i)+'；考虑饱和的示意值 '+fmt(e(i))+'。示意函数，不是实测参数。</p>';});}
 function historyArmature(el){setup(el,'电枢反应：内功率因数角 ψ₀（发电机）',control('em6-har','内功率因数角（°）',-90,90,5,0),[0],a=>{const x=-sin(rd(a)),y=-cos(rd(a)),mag=.65;return svg('正直轴水平向右，逆时针为正，励磁与电枢磁动势矢量',ccwRing()+hVector(1,0,'#db7939')+hVector(mag*x,mag*y,'#6579d9')+hVector(1+mag*x,mag*y,'#149d90')+label(253,99,'F₀','#db7939')+label(175+75*mag*x,120-75*mag*y,'Fₐ','#6579d9')+label(175+75*(1+mag*x),119-75*mag*y,'F','#149d90'))+'<p>直轴（沿+d）='+fmt(x,3)+' Fₐ；交轴（沿−q）='+fmt(-y,3)+' Fₐ。'+(a<0?'增磁分量':a>0?'去磁分量':'纯交磁')+'；'+(abs(a)===90?'纯直轴反应。':'交轴作用与直轴分量叠加。')+'</p>';});}
 function historyAirgap(el){setup(el,'气隙长度与磁阻、电感及感抗',control('em6-hg','相对气隙长度（倍）',.5,4,.5,1),[1],g=>'<p>Rₘ/Rₘ₀='+fmt(g,2)+'；L/L₀=X/X₀='+fmt(1/g,3)+'。忽略铁芯磁阻与边缘效应，固定频率、面积、匝数。</p>');}
 function mount(root){root.querySelectorAll('[data-em-ch6]').forEach(el=>({phasor,pq,occ,regulation,vcurve,short,reluctance,historyDelta,historyOCC,historyArmature,historyAirgap}[el.dataset.emCh6]||(()=>{}))(el));}
 window.LN_ACCh6={mount,pqcalc};
})();
