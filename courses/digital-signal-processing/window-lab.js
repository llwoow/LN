'use strict';
window.LNDspWindowLab=(function dspWindowModule(){
 const names=['矩形','三角','汉宁','海明','布莱克曼','凯泽'], colors=['#475569','#b45309','#1466b8','#087f5b','#8b46bd','#bc3545'];
 const i0=x=>{let s=1,t=1;for(let k=1;k<=40;k++){t*=x*x/(4*k*k);s+=t;if(t<s*1e-16)break;}return s;};
 const windowValues=(N,k,beta)=>Array.from({length:N},(_,n)=>{const x=n/(N-1),c=Math.cos(2*Math.PI*x);return k===0?1:k===1?1-Math.abs(2*x-1):k===2?.5-.5*c:k===3?.54-.46*c:k===4?Math.max(0,.42-.5*c+.08*Math.cos(4*Math.PI*x)):i0(beta*Math.sqrt(Math.max(0,1-(2*x-1)**2)))/i0(beta);});
 const amp=(v,x)=>v.reduce((s,a,n)=>s+a*Math.cos(Math.PI*x*(n-(v.length-1)/2)),0);
 const db=x=>Math.max(-100,20*Math.log10(Math.max(1e-10,Math.abs(x))));
 const spectrum=(v,normalize=true,steps=1200)=>{const scale=normalize?v.reduce((a,b)=>a+b,0):1;return Array.from({length:steps+1},(_,i)=>amp(v,i/steps)/scale);};
 const lowpass=(w,wc)=>w.map((v,n)=>{const m=n-(w.length-1)/2;return v*(m===0?wc:Math.sin(Math.PI*wc*m)/(Math.PI*m));});
 function metrics(v){const a=spectrum(v,true,8192);let j=a.findIndex((x,i)=>i>0&&x<=0);if(j<0)return null;let z=(j-1+a[j-1]/(a[j-1]-a[j]))/8192;let peak=0;for(let k=j;k<a.length;k++)peak=Math.max(peak,Math.abs(a[k]));return {width:2*z,sidelobe:db(peak)};}
 function plot(curves,mode,label){const W=640,H=235,L=55,R=620,T=16,B=198;const isDb=mode==='db',lo=isDb?-100:mode==='coeff'?-.3:0,hi=isDb?5:mode==='coeff'?1:1.05;const x=t=>L+t*(R-L),y=t=>B-(Math.max(lo,Math.min(hi,t))-lo)/(hi-lo)*(B-T);let g='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="'+label+'"><rect width="640" height="235" fill="#fff"/><g font-size="13" fill="#24344b" font-family="sans-serif">';
 for(const t of(isDb?[0,-20,-40,-60,-80,-100]:mode==='coeff'?[-.2,0,.5,1]:[0,.25,.5,.75,1]))g+='<path d="M'+L+' '+y(t)+'H'+R+'" stroke="#d7dee8"/><text x="48" y="'+(y(t)+4)+'" text-anchor="end">'+t+'</text>';
 for(const t of [0,.25,.5,.75,1])g+='<path d="M'+x(t)+' '+T+'V'+B+'" stroke="#e4e9ef"/><text x="'+x(t)+'" y="218" text-anchor="middle">'+(mode==='db'?(t===0?'0':t===1?'π':t+'π'):t===1?'N−1':t===.5?'(N−1)/2':t===0?'0':'')+'</text>';
 g+='<path d="M'+L+' '+T+'V'+B+'H'+R+'" fill="none" stroke="#334155"/>';
 for(const c of curves){const vals=c.values;g+='<polyline fill="none" stroke="'+c.color+'" stroke-width="2" '+(c.dash?'stroke-dasharray="6 4" ':'')+'points="'+vals.map((v,i)=>x(i/(vals.length-1)).toFixed(2)+','+y(isDb?db(v):v).toFixed(2)).join(' ')+'"/>';if(c.stems)for(let i=0;i<vals.length;i++)g+='<path d="M'+x(i/(vals.length-1))+' '+y(0)+'V'+y(vals[i])+'" stroke="'+c.color+'" stroke-width="1"/><circle cx="'+x(i/(vals.length-1))+'" cy="'+y(vals[i])+'" r="1.8" fill="'+c.color+'"/>';}
 return g+'<text x="8" y="12">'+(isDb?'dB':mode==='coeff'?'h(n)':'w(n)')+'</text></g></svg>';
 }
 function mount(root){root.querySelectorAll('[data-dsp-window-lab]').forEach(box=>{if(box.dataset.mounted)return;box.dataset.mounted='yes';
 const q=s=>box.querySelector(s),N=q('[data-n]'),beta=q('[data-beta]'),wc=q('[data-wc]'),pick=q('[data-window]');
 const update=()=>{const len=Number(N.value),b=Number(beta.value),cut=Number(wc.value),k=Number(pick.value),v=names.map((_,i)=>windowValues(len,i,b)),selected=[...box.querySelectorAll('[data-compare]:checked')].map(el=>Number(el.value)),h=lowpass(v[k],cut);
 q('[data-params]').textContent='N = '+len+'，β = '+b.toFixed(1)+'，ωc = '+cut.toFixed(2)+'π；当前滤波器：'+names[k]+'窗；群延迟 '+((len-1)/2)+' 个采样。';
 q('[data-time]').innerHTML=plot(selected.map(i=>({values:v[i],color:colors[i],stems:len<=51})), 'window','六种窗函数时域对比');
 q('[data-spectrum]').innerHTML=plot(selected.map(i=>({values:spectrum(v[i]),color:colors[i]})),'db','窗函数归一化幅度谱');
 q('[data-coeff]').innerHTML=plot([{values:h,color:colors[k],stems:true}],'coeff','实际低通滤波器系数');
 q('[data-filter]').innerHTML=plot([{values:Array.from({length:1201},(_,i)=>i/1200<cut?1:1e-5),color:'#64748b',dash:true},{values:spectrum(h,false),color:colors[k]}],'db','实际与理想低通幅频响应');
 const m=metrics(v[k]);q('[data-metrics]').textContent='当前窗端点权重 '+v[k][0].toFixed(6)+'；'+(m?'数值主瓣宽度约 '+m.width.toFixed(4)+'π；峰值旁瓣约 '+m.sidelobe.toFixed(1)+' dB。':'在 0…π 网格内未检出首个过零点，不估计旁瓣。')+' 窗谱已归一化，滤波器响应未归一化。';
 };
 box.addEventListener('input',update);box.addEventListener('change',update);update();
 });}
 return {i0,windowValues,amp,spectrum,lowpass,metrics,plot,mount,names,colors};
})();
