(function(){
'use strict';
const calc={
 balance:(mp,qp,mn,qn)=>({pos:mp*qp,neg:mn*qn,np:mn*qn/(mp*qp),limit:Math.min(mp*qp,mn*qn)}),
 solid:(thick,sigma,area,inter)=>({bulk:thick*1e-4/sigma/area,total:thick*1e-4/sigma/area+2*inter}),
 supercap:(c,high,low,i,esr)=>({initial:.5*c*high**2,use:.5*c*(high**2-low**2),time:c*(high-low)/i,drop:i*esr}),
 flow:(energy,power)=>({duration:energy/power})
};
window.LN_NEM5_CALC=calc;
const defs={
 balance:{title:'锂电池活性物质容量配平',description:'只计算可用活性材料容量，不含其他物质、首圈损耗或工况变化，不作工程配比建议。',inputs:[['mp','正极活性材料质量','g',.5,2,.1,1],['qp','正极比容量','mAh/g',100,200,10,160],['mn','负极活性材料质量','g',.2,1.5,.05,.5],['qn','负极比容量','mAh/g',200,400,10,330]],run:({mp,qp,mn,qn})=>{const d=calc.balance(mp,qp,mn,qn);return [['正极容量',d.pos.toFixed(1)+' mAh'],['负极容量',d.neg.toFixed(1)+' mAh'],['N/P',d.np.toFixed(3)],['简单最小容量上限',d.limit.toFixed(1)+' mAh']]}},
 solid:{title:'固态电解质：体相与界面阻抗',description:'均匀体相、两个相同等效界面电阻的简化串联直流模型。',inputs:[['thick','厚度','μm',25,200,25,100],['logsig','电导率指数 p（σ=10⁻ᵖ）','',2,5,1,3],['area','截面积','cm²',1,5,1,1],['inter','单侧界面电阻','Ω',0,20,1,5]],run:({thick,logsig,area,inter})=>{const d=calc.solid(thick,10**(-logsig),area,inter);return [['体相电阻',d.bulk.toFixed(2)+' Ω'],['两个界面合计',(2*inter).toFixed(2)+' Ω'],['总电阻',d.total.toFixed(2)+' Ω']]}},
 supercap:{title:'超级电容电压与可用能量',description:'恒定C、恒流放电至电容内部电压下限的理想模型；ESR单独用于计算初始压降，不计入理想能量。',inputs:[['c','电容','F',25,250,25,100],['low','内部电压下限比例','%',0,90,5,50],['i','放电电流','A',1,10,1,2],['esr','等效串联电阻','Ω',0,.1,.01,.02]],run:({c,low,i,esr})=>{const d=calc.supercap(c,2.7,2.7*low/100,i,esr);return [['初始储能',d.initial.toFixed(3)+' J'],['可释放理想能量',d.use.toFixed(3)+' J'],['占初始储能',(100*d.use/d.initial).toFixed(1)+'%'],['理想放电时间',d.time.toFixed(2)+' s'],['初始ESR压降',d.drop.toFixed(2)+' V']]}},
 flow:{title:'液流电池容量与功率的持续时间',description:'假设给定可用能量与恒定净输出功率，暂不计附属损失。',inputs:[['energy','可用能量','kWh',50,300,25,100],['power','净输出功率','kW',10,50,5,20]],run:({energy,power})=>[['理想持续时间',calc.flow(energy,power).duration.toFixed(2)+' h']]}
};
function mount(root){root.querySelectorAll('[data-nem5-lab]').forEach(el=>{
 if(el.dataset.ready)return;el.dataset.ready='1';const d=defs[el.dataset.nem5Lab];if(!d)return;
 el.innerHTML='<h4>'+d.title+'</h4><p>'+d.description+'</p>'+d.inputs.map(([k,label,unit,min,max,step,value])=>'<label style="display:block;margin:.75rem 0">'+label+' <strong data-value="'+k+'"></strong><input aria-label="'+label+'" type="range" data-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" style="display:block;width:100%"></label>').join('')+'<button type="button" data-reset class="secondary-button">重置</button><output aria-live="polite" style="display:block"></output>';
 const update=()=>{const v={};d.inputs.forEach(([k,l,u])=>{v[k]=Number(el.querySelector('[data-param="'+k+'"]').value);el.querySelector('[data-value="'+k+'"]').textContent=v[k]+' '+u});el.querySelector('output').innerHTML='<dl>'+d.run(v).map(([k,value])=>'<dt>'+k+'</dt><dd><strong>'+value+'</strong></dd>').join('')+'</dl>'};
 el.addEventListener('input',update);el.querySelector('[data-reset]').addEventListener('click',()=>{d.inputs.forEach(([k,l,u,min,max,step,val])=>el.querySelector('[data-param="'+k+'"]').value=val);update()});update()
})}
window.LN_MOUNT_NEM5=mount;
})();
