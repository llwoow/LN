(function(){
'use strict';
const deg=180/Math.PI,fmt=(v,p=3)=>Number.isFinite(v)?Number(v.toFixed(p)).toString():'未定义';
const esc=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const field=(key,label,min,max,step,value,format)=>({key,label,min,max,step,value,format});
const select=(key,label,options,value)=>({key,label,options,value});
const step=(z,w,t)=>{if(z<1-1e-8){const d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t));}
 if(z>1+1e-8){const a=-w*(z-Math.sqrt(z*z-1)),b=-w*(z+Math.sqrt(z*z-1));return 1+(b*Math.exp(a*t)-a*Math.exp(b*t))/(a-b);}
 return 1-(1+w*t)*Math.exp(-w*t);};
const overshoot=z=>z===0?100:z<1?100*Math.exp(-Math.PI*z/Math.sqrt(1-z*z)):0;
const poles=(z,w)=>z<1?[[-z*w,w*Math.sqrt(1-z*z)],[-z*w,-w*Math.sqrt(1-z*z)]]:[[-w*(z-Math.sqrt(z*z-1)),0],[-w*(z+Math.sqrt(z*z-1)),0]];
const pmFromZ=z=>Math.atan2(2*z,Math.sqrt(Math.hypot(1,2*z*z)-2*z*z))*deg;
const gammaW=(g,wc)=>{const c=g/deg,r=Math.sqrt(Math.cos(c)),z=r*Math.tan(c)/2,w=wc/r;return {z,w,ts:6/(wc*Math.tan(c)),mp:overshoot(z)};};
const calc={
 rl:q=>({w:10**q,amp:1/Math.hypot(1,10**q),phase:-Math.atan(10**q)*deg,db:-20*Math.log10(Math.hypot(1,10**q))}),
 damping:(z,w)=>({mp:overshoot(z),poles:poles(z,w),response:t=>step(z,w,t)}),
 symmetric:(span,pos)=>{const w=span**pos,phase=w=> (Math.atan(w)-Math.atan(w/span))*deg;return {w,pm:phase(w),best:Math.sqrt(span),bestPM:phase(Math.sqrt(span))};},
 gammaW,mcircle:m=>Math.abs(m-1)<1e-9?{line:-.5}:{center:-m*m/(m*m-1),radius:Math.abs(m/(m*m-1))},
 design:k=>{const z=1/(2*Math.sqrt(k)),w=Math.sqrt(k);return {z,w,mp:overshoot(z),e:1/k,pm:pmFromZ(z)};},
 example:w=>29/Math.hypot(29-.02896*w*w,w-.000057888*w*w*w),
 count:(p,n)=>p-2*n
};
window.LN_AC_HISTORY_CALC=calc;
const palette=['#376dc7','#b36b17','#148457','#b94347'];
function plot(series,xmin,xmax,ymin,ymax,xlab,ylab){
 const X=x=>45+285*(x-xmin)/(xmax-xmin),Y=y=>160-132*(y-ymin)/(ymax-ymin);
 const paths=series.map((s,i)=>'<polyline fill="none" stroke="'+palette[i]+'" stroke-width="1.8" '+(s.dash?'stroke-dasharray="5 3" ':'')+'points="'+s.points.map(([x,y])=>X(x).toFixed(2)+','+Y(y).toFixed(2)).join(' ')+'"/>').join('');
 const legend=series.map((s,i)=>'<text x="'+(48+(i%2)*146)+'" y="'+(179+Math.floor(i/2)*15)+'" fill="'+palette[i]+'" font-size="10">'+esc(s.name)+'</text>').join('');
 return '<svg viewBox="0 0 350 213" role="img" aria-label="'+esc(ylab+' 关于 '+xlab)+'" style="display:block;width:100%;max-width:650px"><g fill="none" stroke="currentColor" opacity=".65"><rect x="45" y="28" width="285" height="132"/><path d="M45 '+Y(Math.max(ymin,Math.min(ymax,0)))+'H330"/></g><g fill="currentColor" font-size="10"><text x="45" y="22">'+esc(ylab)+'</text><text x="44" y="173">'+esc(fmt(xmin))+'</text><text x="328" y="173" text-anchor="end">'+esc(fmt(xmax))+'</text><text x="40" y="31" text-anchor="end">'+esc(fmt(ymax))+'</text><text x="40" y="163" text-anchor="end">'+esc(fmt(ymin))+'</text><text x="330" y="204" text-anchor="end">'+esc(xlab)+'</text></g>'+paths+legend+'</svg>';
}
const samples=(fn,x0,x1,n=240)=>Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return [x,fn(x)];});
function stepPlot(z,w){const T=Math.max(8/w,Math.min(30/Math.max(.15,z*w),30/w));return plot([{name:'单位阶跃响应',points:samples(t=>step(z,w,t),0,T,360)},{name:'目标值',points:[[0,1],[T,1]],dash:true}],0,T,0,2.05,'t (s)','输出');}
function polePlot(z,w){const pts=poles(z,w),lim=Math.max(1,...pts.flatMap(([x,y])=>[Math.abs(x),Math.abs(y)]))*1.15;const x=a=>175+78*a/lim,y=b=>93-78*b/lim;return '<svg viewBox="0 0 350 186" style="display:block;width:100%;max-width:650px" role="img" aria-label="s平面闭环极点"><path d="M15 93H335 M175 5V181" stroke="currentColor" fill="none"/><g font-size="10" fill="currentColor"><text x="315" y="89">Re(s)</text><text x="180" y="13">Im(s)</text><text x="24" y="105">−'+fmt(lim)+'</text><text x="181" y="179">−'+fmt(lim)+'</text></g>'+pts.map(([a,b])=>'<path d="M'+(x(a)-5)+' '+(y(b)-5)+'l10 10m-10 0l10 -10" stroke="#b94347" stroke-width="2"/>').join('')+'</svg>'; }
function mcPlot(m){
 const d=calc.mcircle(m),limit=d.line!==undefined?2:Math.max(2,Math.abs(d.center)+d.radius)*1.03;
 const X=x=>175+125*x/limit,Y=y=>155-125*y/limit;
 const obj=d.line!==undefined?'<path d="M'+X(d.line)+' 30 V280" stroke="#148457" stroke-width="2.5" fill="none"/>':'<ellipse cx="'+X(d.center)+'" cy="155" rx="'+125*d.radius/limit+'" ry="'+125*d.radius/limit+'" fill="none" stroke="#148457" stroke-width="2.5"/>';
 return '<svg viewBox="0 0 350 310" role="img" aria-label="等M圆或M=1的直线" style="display:block;width:100%;max-width:620px"><g fill="none" stroke="currentColor"><path d="M30 155H320M175 30V280"/><path d="M'+X(-.5)+' 30V280" stroke-dasharray="4 4" opacity=".5"/></g>'+obj+'<circle cx="'+X(-1)+'" cy="155" r="3.5" fill="#b94347"/><g fill="currentColor" font-size="11"><text x="'+X(-1)+'" y="170" text-anchor="end">−1</text><text x="176" y="167">0</text><text x="320" y="150" text-anchor="end">P</text><text x="181" y="30">jQ</text><text x="30" y="300">坐标范围 ±'+fmt(limit)+'</text></g></svg>';
}
function crossing(mode){return '<svg viewBox="0 0 350 160" role="img" aria-label="负实轴穿越方向示意" style="width:100%;max-width:620px"><path d="M10 80H340 M260 5V155" stroke="currentColor" fill="none"/><circle cx="150" cy="80" r="4" fill="#b94347"/><text x="150" y="96" fill="currentColor" font-size="12">−1</text><path d="'+(mode>0?'M30 25 Q105 80 30 135 M35 120l-5 15 15 -1':'M30 135 Q105 80 30 25 M35 40l-5 -15 15 1')+'" fill="none" stroke="#376dc7" stroke-width="2.5"/></svg>'}
const defs={
'rl':{title:'RL 电路频率响应（按原讲义模型复原）',inputs:[field('log','输入角频率 ω',-2,2,.05,0,v=>fmt(10**v)+' rad/s')],run:({log})=>{const d=calc.rl(log);return [['输出电流幅值',fmt(d.amp)+' A'],['相位差',fmt(d.phase)+'°'],['相对于直流增益的幅值',fmt(d.db)+' dB'],['感抗 / 电阻',fmt(d.w)]];},graph:({log})=>{const d=calc.rl(log);return plot([{name:'输入电压 u',points:samples(x=>Math.sin(x),0,4*Math.PI)},{name:'输出电流 i',points:samples(x=>d.amp*Math.sin(x+d.phase/deg),0,4*Math.PI)}],0,4*Math.PI,-1.1,1.1,'ωt (rad)','幅值（V / A）');}},
'step-review':{title:'二阶系统单位阶跃响应（按原讲义模型复原）',inputs:[field('z','阻尼比 ζ',0,1.8,.05,.5),field('w','自然频率 ωₙ',1,8,.5,4,v=>fmt(v)+' rad/s')],run:({z,w})=>[['最大超调量',fmt(overshoot(z))+'%'],['响应类型',z===0?'等幅振荡':z<1?'欠阻尼':z===1?'临界阻尼':'过阻尼']],graph:({z,w})=>stepPlot(z,w)},
'damping':{title:'改变阻尼比、自然频率与闭环极点（按原讲义模型复原）',inputs:[field('z','阻尼比 ζ',0,2.5,.05,.5),field('w','自然频率 ωₙ',.5,3,.1,1.5,v=>fmt(v)+' rad/s')],run:({z,w})=>[['阻尼状态',z===0?'无阻尼':z<1?'欠阻尼':z===1?'临界阻尼':'过阻尼'],['超调量',fmt(overshoot(z))+'%'],['闭环极点',poles(z,w).map(([x,y])=>fmt(x)+(y?(y>0?'+':'')+fmt(y)+'j':'')).join('；')]],graph:({z,w})=>stepPlot(z,w)+polePlot(z,w)},
'symmetric':{title:'对称最佳系统（按原讲义模型复原）',inputs:[select('span','中频段宽度 ω₂ / ω₁',[[4,'4倍'],[10,'10倍'],[100,'100倍']],10),field('pos','调整穿越频率',0,1,.01,.5)],run:({span,pos})=>{const d=calc.symmetric(span,pos);return [['当前穿越频率',fmt(d.w)+' rad/s'],['当前相位裕度',fmt(d.pm)+'°'],['最佳穿越频率',fmt(d.best)+' rad/s'],['最大相位裕度',fmt(d.bestPM)+'°']];},graph:({span,pos})=>plot([{name:'相位裕度',points:samples(p=>calc.symmetric(span,p).pm,0,1)},{name:'当前频率位置',points:[[pos,0],[pos,calc.symmetric(span,pos).pm]],dash:true}],0,1,0,90,'对数中频区间位置','相位裕度 °'),resetLabel:'恢复至几何中心'},
'gamma-wc':{title:'频域指标如何影响阶跃响应（按原讲义模型复原）',inputs:[field('g','相位裕度 γ',15,70,1,50,v=>fmt(v)+'°'),field('wc','穿越频率 ωc',2,30,1,10,v=>fmt(v)+' rad/s')],run:({g,wc})=>{const d=gammaW(g,wc);return [['阻尼比 ζ',fmt(d.z)],['最大超调量',fmt(d.mp)+'%'],['5%近似调节时间',fmt(d.ts)+' s'],['自然角频率',fmt(d.w)+' rad/s']];},graph:({g,wc})=>{const d=gammaW(g,wc);return stepPlot(d.z,d.w)}},
'm-circle':{title:'等M圆生成实验（按原讲义模型复原）',inputs:[field('m','闭环幅值 M',.1,4,.05,1.5)],run:({m})=>{const d=calc.mcircle(m);return d.line!==undefined?[['特殊情况','P=−0.5']]:[['圆心','('+fmt(d.center)+',0)'],['半径',fmt(d.radius)]];},graph:({m})=>mcPlot(m),extra:['观察 M=1','m',1]},
'example59':{title:'例5-9 闭环频率特性数值复核（按题给传递函数重绘）',inputs:[field('w','观察角频率',0,100,.1,21.65,v=>fmt(v)+' rad/s')],run:({w})=>[['闭环幅值',fmt(calc.example(w),5)],['闭环对数幅值',fmt(20*Math.log10(calc.example(w)))+' dB']],graph:({w})=>plot([{name:'精确闭环幅频曲线',points:samples(calc.example,0,100,800)},{name:'0.707M(0)',points:[[0,Math.SQRT1_2],[100,Math.SQRT1_2]],dash:true},{name:'当前频率',points:[[w,0],[w,calc.example(w)]],dash:true}],0,100,0,1.2,'ω (rad/s)','M')},
'crossing':{title:'正、负穿越方向（带方向计数示意）',inputs:[select('mode','穿越方向',[[1,'正穿越（逆时针贡献）'],[-1,'负穿越（顺时针贡献）']],1)],run:({mode})=>[['净穿越贡献',String(mode)]],graph:({mode})=>crossing(mode)},
'nyquist-count':{title:'奈氏判据穿越计数（按原讲义模型复原）',inputs:[select('p','开环右半平面极点 P',[[0,'0'],[1,'1'],[2,'2'],[3,'3'],[4,'4']],2),field('n','正频率曲线净穿越次数 N',-2,2,.5,1)],run:({p,n})=>{const z=calc.count(p,n);return [['Z=P−2N',String(z)],['条件判断',z<0?'计数组合不符合有效奈氏路径，不可能出现负数个根':z===0?'闭环右半平面根数为0（须排除虚轴根）':'闭环存在'+z+'个右半平面根']];}},
'gain':{title:'增益与性能的矛盾（按原讲义模型复原）',inputs:[field('k','开环增益 K',.5,25,.5,2)],run:({k})=>{const d=calc.design(k);return [['单位斜坡稳态误差',fmt(d.e)],['阶跃超调量',fmt(d.mp)+'%'],['阻尼比 ζ',fmt(d.z)],['相角裕度 γ',fmt(d.pm)+'°']];},graph:({k})=>{const d=calc.design(k);return stepPlot(d.z,d.w)}}
};
function mount(root){root.querySelectorAll('[data-ac-history-quiz]').forEach(el=>{if(el.dataset.acQuizReady)return;el.dataset.acQuizReady='1';const output=el.querySelector('output');el.querySelector('[data-quiz-submit]').addEventListener('click',()=>{const input=el.querySelector('input:checked');if(!input){output.textContent='请先选择答案。';return;}output.textContent=(input.value==='A'?'正确。':'错误，正确答案 A。')+' 原点极点决定 −20 dB/dec；ω=2 零点加 +20；ω=10 极点再减 20。';});el.querySelector('[data-quiz-reset]').addEventListener('click',()=>{el.querySelectorAll('input').forEach(e=>e.checked=false);output.textContent='';});});root.querySelectorAll('[data-ac-history]').forEach(el=>{const d=defs[el.dataset.acHistory];if(!d||el.dataset.acHistoryMounted)return;el.dataset.acHistoryMounted='1';
 el.innerHTML='<h4>'+esc(d.title)+'</h4><div>'+d.inputs.map(f=>'<label style="display:block;margin:.75rem 0">'+esc(f.label)+'：<strong data-read="'+f.key+'"></strong>'+(f.options?'<select aria-label="'+esc(f.label)+'" data-param="'+f.key+'" style="width:100%;display:block">'+f.options.map(([v,t])=>'<option value="'+v+'"'+(v===f.value?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input type="range" aria-label="'+esc(f.label)+'" data-param="'+f.key+'" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+f.value+'" style="display:block;width:100%">')+'</label>').join('')+'</div><button type="button" data-reset class="secondary-button">'+esc(d.resetLabel||'恢复初始参数')+'</button>'+ (d.extra?'<button type="button" data-extra class="secondary-button">'+esc(d.extra[0])+'</button>':'')+'<div data-ac-history-graph></div><output aria-live="polite"></output>';
 const fieldEl=f=>el.querySelector('[data-param="'+f.key+'"]');
 const update=()=>{const v={};d.inputs.forEach(f=>{const a=Number(fieldEl(f).value);v[f.key]=a;el.querySelector('[data-read="'+f.key+'"]').textContent=f.format?f.format(a):f.options?f.options.find(o=>o[0]===a)[1]:fmt(a);});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,t])=>'<dt>'+esc(k)+'</dt><dd><strong>'+esc(t)+'</strong></dd>').join('')+'</dl>';el.querySelector('[data-ac-history-graph]').innerHTML=d.graph?d.graph(v):'';};
 el.addEventListener('input',update);el.addEventListener('change',update);el.querySelector('[data-reset]').addEventListener('click',()=>{if(el.dataset.acHistory==='symmetric'){fieldEl(d.inputs[1]).value=.5;}else d.inputs.forEach(f=>fieldEl(f).value=f.value);update();});
 if(d.extra)el.querySelector('[data-extra]').addEventListener('click',()=>{el.querySelector('[data-param="'+d.extra[1]+'"]').value=d.extra[2];update()});update();
 })}
window.LN_MOUNT_AC_HISTORY=mount;
})();
