(function(){
'use strict';
const F=96485.33212,M=.002016,HHV=285.83e3/M/3.6e6,LHV=120/3.6,Erev=237.18e3/(2*F),Etn=285.83e3/(2*F);
const calc={
 energy:(mass,density)=>({volume:mass/density*1000,kWh:mass*LHV,high:mass*HHV}),
 tafel:(dec,j)=>({eta:60*(Math.log10(j)+dec),j0:10**(-dec)}),
 electrolysis:(voltage,eff,current)=>({w:2*F*voltage/(eff/100*M*3.6e6),grams:eff/100*current*3600/(2*F)*M*1000}),
 fuelcell:(j,r)=>{const activation=.060*Math.log10(1+j/.01),ohmic=j*r,transport=-.030*Math.log(1-j/2),u=Erev-activation-ohmic-transport;return {activation,ohmic,transport,u,p:j*u,eff:u/Etn*100}}
};
window.LN_NEM4_CALC=calc;
const definitions={
 energy:{title:'质量与体积能量密度',description:'只考虑气体体积和燃料热值，不含容器。密度为题设，不对应某一实际压力。',inputs:[['mass','氢质量','kg',.01,2,.01,1],['density','假定密度','kg/m³',.08,1,.004,.084]],run:({mass,density})=>{const d=calc.energy(mass,density);return [['气体体积',d.volume.toFixed(1)+' L'],['低位能量',d.kWh.toFixed(2)+' kWh'],['高位能量',d.high.toFixed(2)+' kWh']]}},
 tafel:{title:'催化活性与活化过电位',description:'正向Tafel区教学模型，斜率固定 60 mV/dec；不用于零电流或真实电极标定。',inputs:[['dec','交换电流指数 p（j₀=10⁻ᵖ）','',3,6,1,4],['j','目标电流密度','A/cm²',.1,1,.1,.1]],run:({dec,j})=>{const d=calc.tafel(dec,j);return [['交换电流密度',d.j0.toExponential(0)+' A/cm²'],['过电位',d.eta.toFixed(1)+' mV'],['可逆电位（不变）',Erev.toFixed(3)+' V']]}},
 electrolysis:{title:'电解产氢与直流耗电计算',description:'单槽，100%对应理想目标反应电荷利用率；不含辅助系统。',inputs:[['v','工作电压','V',1.3,2.4,.1,1.9],['eff','法拉第效率','%',85,100,1,95],['i','电流','A',10,100,10,50]],run:({v,eff,i})=>{const d=calc.electrolysis(v,eff,i);return [['1小时产氢',d.grams.toFixed(2)+' g'],['单位氢直流耗电',d.w.toFixed(2)+' kWh/kg'],['HHV基准直流能量效率（含可能外部热）',(HHV/d.w*100).toFixed(1)+'%']]}},
 fuelcell:{title:'燃料电池简化极化模型',description:'定性教学曲线，电流密度低至0和小于极限2 A/cm²；系数为示意，非实际设备测量。',inputs:[['j','工作电流密度','A/cm²',0,1.9,.1,.8],['r','面积比电阻','Ω·cm²',.05,.4,.05,.2]],run:({j,r})=>{const d=calc.fuelcell(j,r);return [['活化损失',d.activation.toFixed(3)+' V'],['欧姆压降',d.ohmic.toFixed(3)+' V'],['传质损失',d.transport.toFixed(3)+' V'],['工作电压',d.u.toFixed(3)+' V'],['功率密度',d.p.toFixed(3)+' W/cm²'],['HHV电效率（法拉第100%，不含辅助）',d.eff.toFixed(1)+'%']]},graph:({j,r})=>{const points=Array.from({length:96},(_,i)=>{const x=i*.02;return (i?'L':'M')+(36+266*x/1.9).toFixed(2)+' '+(142-106*calc.fuelcell(x,r).u/1.3).toFixed(2)}).join(' ');return '<svg viewBox="0 0 340 180" role="img" aria-label="简化模型电压随负载变化" style="width:100%;max-width:580px"><path d="M36 20V142H302" fill="none" stroke="currentColor"/><g font-size="10" fill="currentColor"><text x="5" y="36">1.3</text><text x="18" y="144">0</text><text x="36" y="157">0</text><text x="280" y="157">1.9</text><text x="120" y="174">电流密度 A/cm²</text><text x="6" y="13">V</text></g><path d="'+points+'" fill="none" stroke="#2888d1" stroke-width="2.5"/><circle cx="'+(36+266*j/1.9)+'" cy="'+(142-106*calc.fuelcell(j,r).u/1.3)+'" r="4" fill="#b76b22"/></svg>'}}
};
// Original dialogue controls: rebuild from retrieved parameter ranges and equations, not from guessed interface state.
const pct=(x)=>x.toFixed(2)+'%';
const historical={
 'history-hydrogen-density':{title:'质量储氢密度与质量能量密度',description:'分母为储氢后的整体质量，低位热值120 MJ/kg；忽略放氢耗能。',inputs:[['total','储氢后总质量','kg',10,100,5,100],['h','储存氢的质量','kg',0,10,.1,5]],run:({total,h})=>[['质量储氢密度',(100*h/total).toFixed(2)+' wt%'],['整体质量能量密度',(120*h/total).toFixed(2)+' MJ/kg']]},
 'history-water-balance':{title:'电解水物料平衡',description:'标准状况（0℃、101.325 kPa），按22.4 L/mol、18 g/mol、1000 g/L计算理论净耗水量。',inputs:[['v','目标产氢体积（标准状况）','m³',.5,5,.5,1]],run:({v})=>[['理论耗水量',(v*1000/22.4*18/1000).toFixed(3)+' L'],['副产氧气体积',(v/2).toFixed(3)+' m³']]},
 'history-nernst':{title:'能斯特方程',description:'25℃、纯液态水、理想气体近似、标准压力1 bar。实际输出电压低于理论可逆电动势。',inputs:[['h','氢气分压','bar',.1,5,.1,1],['o','氧气分压','bar',.01,5,.01,1]],run:({h,o})=>{const d=8.314462618*298.15/(2*96485.33212)*Math.log(h*Math.sqrt(o));return [['理论可逆电动势',(1.229+d).toFixed(4)+' V'],['相对标准电动势',(1000*d).toFixed(2)+' mV']]}},
 'history-pv-eff':{title:'光电转换效率',description:'入射功率密度100 mW/cm²，独立调节参数仅用于演示公式，不代表实际电池任意组合可实现。',inputs:[['v','开路电压','V',.3,.85,.01,.65],['j','短路电流密度','mA/cm²',10,45,1,40],['ff','填充因子','%',40,85,1,80]],run:({v,j,ff})=>{const p=v*j*ff/100;return [['最大输出功率密度',p.toFixed(2)+' mW/cm²'],['转换效率',pct(p)]]}},
 'history-trpl':{title:'TRPL衰减曲线',description:'单指数衰减教学模型 I(t)/I₀=exp(−t/τ)；实际可能涉及多个过程。',inputs:[['tau','发光衰减时间常数','ns',20,200,10,80]],run:({tau})=>[['衰减时间常数',tau+' ns'],['t=τ 时相对发光强度',pct(100/Math.E)]],graph:({tau})=>{const path=Array.from({length:101},(_,i)=>(i?'L':'M')+(44+276*i/100).toFixed(2)+' '+(145-122*Math.exp(-400*i/100/tau)).toFixed(2)).join(' ');const x=44+276*tau/400;return '<svg viewBox="0 0 350 180" width="100%" role="img" aria-label="归一化发光强度指数衰减，横轴时间纳秒"><path d="M44 18V145H320" fill="none" stroke="currentColor"/><path d="'+path+'" fill="none" stroke="#2786ab" stroke-width="2.5"/><path d="M'+x+' 145V'+(145-122/Math.E)+'H44" fill="none" stroke="#b86526" stroke-dasharray="4 3"/><g fill="currentColor" font-size="10"><text x="2" y="20">I/I₀</text><text x="30" y="24">1</text><text x="35" y="145">0</text><text x="44" y="157">0</text><text x="290" y="157">400 ns</text><text x="130" y="176">τ = '+tau+' ns</text></g></svg>'}},
 'history-soh':{title:'容量健康度和预留电量',description:'初始容量5000 mAh，满电续航10小时、平均功耗不变，仅考虑容量衰减。',inputs:[['h','电池健康度','%',40,100,1,80],['r','剩余多少电量时充电','%',0,40,5,20]],run:({h,r})=>{const current=5000*h/100,reserve=current*r/100,use=current-reserve;return [['日常可用',use.toFixed(0)+' mAh'],['预留电量',reserve.toFixed(0)+' mAh'],['老化损失',(5000-current).toFixed(0)+' mAh'],['估计日常续航',(10*use/5000).toFixed(2)+' 小时']]},graph:({h,r})=>{const a=h*(1-r/100),b=h*r/100,c=100-h;return '<svg viewBox="0 0 330 65" width="100%" role="img" aria-label="容量分布条"><rect x="10" y="8" width="'+3*a+'" height="22" fill="#238355"/><rect x="'+(10+3*a)+'" y="8" width="'+3*b+'" height="22" fill="#db9225"/><rect x="'+(10+3*(a+b))+'" y="8" width="'+3*c+'" height="22" fill="#64748b"/><g font-size="11" fill="currentColor"><text x="10" y="48">可用 '+a.toFixed(1)+'%</text><text x="120" y="48">预留 '+b.toFixed(1)+'%</text><text x="226" y="48">老化 '+c.toFixed(1)+'%</text></g></svg>'}},
 'history-battery-eff':{title:'库仑效率与能量效率',description:'平均电压按电荷量加权；可用反例演示，不表示普通同温、同SOC完整循环能量守恒例外。',inputs:[['c','平均充电电压','V',2.5,4.5,.05,4],['d','平均放电电压','V',2.5,4.5,.05,3.5],['q','库仑效率','%',50,100,1,99]],run:({c,d,q})=>[['库仑效率',pct(q)],['能量效率',pct(q*d/c)],['两者之比',(d/c).toFixed(3)]]},
 'history-battery-voltage':{title:'正负极电势与开路电压',description:'以Li⁺/Li为参比，容量固定1 Ah，按恒定平均电压近似计算能量。',inputs:[['p','正极电势','V',2.5,4.5,.1,4],['n','负极电势','V',0,2,.1,0]],run:({p,n})=>[['电池开路电压',(p-n).toFixed(2)+' V'],['假定可用能量',(p-n).toFixed(2)+' Wh']]}
};
Object.assign(definitions,historical);
const fuelcells={
 PEMFC:{ion:'H⁺',direction:'right',a:'2H₂ → 4H⁺ + 4e⁻',c:'O₂ + 4H⁺ + 4e⁻ → 2H₂O',water:'阴极'},
 AFC:{ion:'OH⁻',direction:'left',a:'2H₂ + 4OH⁻ → 4H₂O + 4e⁻',c:'O₂ + 2H₂O + 4e⁻ → 4OH⁻',water:'阳极生成，阴极耗水'},
 PAFC:{ion:'H⁺',direction:'right',a:'2H₂ → 4H⁺ + 4e⁻',c:'O₂ + 4H⁺ + 4e⁻ → 2H₂O',water:'阴极'},
 MCFC:{ion:'CO₃²⁻',direction:'left',a:'2H₂ + 2CO₃²⁻ → 2H₂O + 2CO₂ + 4e⁻',c:'O₂ + 2CO₂ + 4e⁻ → 2CO₃²⁻',water:'阳极'},
 SOFC:{ion:'O²⁻',direction:'left',a:'2H₂ + 2O²⁻ → 2H₂O + 4e⁻',c:'O₂ + 4e⁻ → 2O²⁻',water:'阳极（氧离子型，以氢为燃料）'},
 DMFC:{ion:'H⁺',direction:'right',a:'CH₃OH + H₂O → CO₂ + 6H⁺ + 6e⁻',c:'3/2 O₂ + 6H⁺ + 6e⁻ → 3H₂O',water:'阴极生成，阳极耗水'}
};
function mountFuelcells(root){
 root.querySelectorAll('[data-nem-history-fuelcell]').forEach(el=>{
  if(el.dataset.ready)return;el.dataset.ready='1';
  const buttons=Object.keys(fuelcells).map(k=>'<button type="button" class="secondary-button" data-fc="'+k+'" aria-pressed="false">'+k+'</button>').join('');
  el.innerHTML='<h4>燃料电池结构与电极反应（教学示意）</h4><div role="group" aria-label="燃料电池种类" style="display:flex;flex-wrap:wrap;gap:.4rem">'+buttons+'</div><div data-fc-graph></div><output aria-live="polite" style="display:block"></output>';
  function select(k){
   const d=fuelcells[k];if(!d)return;
   el.querySelectorAll('[data-fc]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fc===k)));
   const right=d.direction==='right';const arrow=right?'M92 88H250l-12 -8m12 8-12 8':'M250 88H92l12 -8m-12 8 12 8';
   el.querySelector('[data-fc-graph]').innerHTML='<svg viewBox="0 0 340 145" width="100%" role="img" aria-label="'+k+'，'+d.ion+'穿过电解质，'+(right?'阳极至阴极':'阴极至阳极')+'"><rect x="20" y="58" width="65" height="72" rx="4" fill="#4385d5" fill-opacity=".18" stroke="#4385d5"/><rect x="255" y="58" width="65" height="72" rx="4" fill="#d97706" fill-opacity=".18" stroke="#d97706"/><rect x="145" y="58" width="50" height="72" rx="4" fill="#64748b" fill-opacity=".22" stroke="currentColor"/><path d="M52 58V20H287V58M160 20H200l-10-6m10 6-10 6" fill="none" stroke="currentColor" stroke-width="2"/><path d="'+arrow+'" stroke="#238355" stroke-width="2.5" fill="none"/><g font-size="12" text-anchor="middle" fill="currentColor"><text x="170" y="12">外电路电子</text><text x="52" y="120">阳极 (−)</text><text x="287" y="120">阴极 (+)</text><text x="170" y="105">'+d.ion+'</text><text x="170" y="141">电解质</text></g></svg>';
   el.querySelector('output').innerHTML='<dl><dt>阳极氧化反应</dt><dd>'+d.a+'</dd><dt>阴极还原反应</dt><dd>'+d.c+'</dd><dt>水的生成位置</dt><dd>'+d.water+'</dd></dl>';
  }
  el.querySelectorAll('[data-fc]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.fc)));select('PEMFC');
 });
}
function mount(root){mountFuelcells(root);root.querySelectorAll('[data-nem4-lab]').forEach(el=>{
 if(el.dataset.ready)return;el.dataset.ready='1';
 const d=definitions[el.dataset.nem4Lab];if(!d)return;
 el.classList.add('nem4-lab');el.innerHTML='<h4>'+d.title+'</h4><p>'+d.description+'</p>'+d.inputs.map(([k,label,unit,min,max,step,value])=>'<label style="display:block;margin:.75rem 0">'+label+' <strong data-value="'+k+'"></strong><input aria-label="'+label+'" type="range" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" style="display:block;width:100%"></label>').join('')+'<button type="button" data-reset class="secondary-button">重置</button><div data-chart></div><output aria-live="polite" style="display:block"></output>';
 const update=()=>{const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-value="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,value])=>'<dt>'+k+'</dt><dd><strong>'+value+'</strong></dd>').join('')+'</dl>';if(d.graph)el.querySelector('[data-chart]').innerHTML=d.graph(v)};
 el.addEventListener('input',update);el.querySelector('[data-reset]').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,val])=>el.querySelector('[data-param="'+k+'"]').value=val);update()});update()
})}
window.LN_MOUNT_NEM4=mount;
})();
