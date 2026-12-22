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
function mount(root){root.querySelectorAll('[data-nem4-lab]').forEach(el=>{
 if(el.dataset.ready)return;el.dataset.ready='1';
 const d=definitions[el.dataset.nem4Lab];if(!d)return;
 el.classList.add('nem4-lab');el.innerHTML='<h4>'+d.title+'</h4><p>'+d.description+'</p>'+d.inputs.map(([k,label,unit,min,max,step,value])=>'<label style="display:block;margin:.75rem 0">'+label+' <strong data-value="'+k+'"></strong><input aria-label="'+label+'" type="range" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" style="display:block;width:100%"></label>').join('')+'<button type="button" data-reset class="secondary-button">重置</button><div data-chart></div><output aria-live="polite" style="display:block"></output>';
 const update=()=>{const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-value="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,value])=>'<dt>'+k+'</dt><dd><strong>'+value+'</strong></dd>').join('')+'</dl>';if(d.graph)el.querySelector('[data-chart]').innerHTML=d.graph(v)};
 el.addEventListener('input',update);el.querySelector('[data-reset]').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,val])=>el.querySelector('[data-param="'+k+'"]').value=val);update()});update()
})}
window.LN_MOUNT_NEM4=mount;
})();
