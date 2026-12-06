'use strict';
(() => {
  const rootStyle = '--emc-plot';
  const fmt = (x, digits=3) => Number.isFinite(x) ? Number(x).toPrecision(digits).replace(/\.0+($|e)/, '$1') : '未定义';
  const field = (spec) => {
    if (spec.options) {
      const label=document.createElement('div'); label.className='emc-lab-field ln-segmented-field';
      const name=document.createElement('span'); name.textContent=spec.title;
      const track=document.createElement('div'); track.className='ln-segmented-track';
      const group=document.createElement('div'); group.className='ln-segmented'; group.setAttribute('role','radiogroup'); group.setAttribute('aria-label',spec.title);
      const marker=document.createElement('span'); marker.className='ln-segmented-marker'; marker.setAttribute('aria-hidden','true');
      const output=document.createElement('output'); output.className='ln-segmented-value';
      let value=spec.value, notify=()=>{};
      group.style.setProperty('--segments',spec.options.length);
      group.style.setProperty('--segment-rows',Math.ceil(spec.options.length/2));
      const buttons=spec.options.map((option,index)=>{
        const button=document.createElement('button'); button.type='button'; button.textContent=option;
        button.setAttribute('role','radio');
        button.addEventListener('click',()=>choose(index));
        button.addEventListener('keydown',event=>{
          let next;
          if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%spec.options.length;
          else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index+spec.options.length-1)%spec.options.length;
          else if(event.key==='Home')next=0;
          else if(event.key==='End')next=spec.options.length-1;
          else return;
          event.preventDefault(); choose(next); buttons[next].focus();
        });
        return button;
      });
      function render(){
        group.style.setProperty('--segment-index',value);
        group.style.setProperty('--segment-column',value%2);
        group.style.setProperty('--segment-row',Math.floor(value/2));
        buttons.forEach((b,i)=>{b.setAttribute('aria-checked',String(i===value));b.tabIndex=i===value?0:-1;});
        output.textContent=spec.options[value];
      }
      function choose(index){if(index===value)return;value=index;render();notify();}
      group.append(marker,...buttons);track.append(group);label.append(name,track,output);render();
      return {key:spec.key,label,read:()=>value,bind:fn=>{notify=fn;},refresh:render};
    }
    const label = document.createElement('label'); label.className='emc-lab-field';
    const name=document.createElement('span'); name.textContent=spec.title;
    const input=document.createElement('input'); input.type='range'; input.min=spec.min; input.max=spec.max; input.step=spec.step; input.value=spec.value; input.setAttribute('aria-label',spec.title);
    const output=document.createElement('output'); output.textContent='';
    label.append(name,input,output);
    return {key:spec.key,label,read:()=>Number(input.value),bind:fn=>input.addEventListener('input',fn),refresh:()=>{output.textContent=(spec.format||fmt)(Number(input.value));}};
  };
  const makePlot = (title, values, yAxis, xAxis) => {
    const width=710,height=205,left=57,right=24,top=20,bottom=40;
    const clean=values.map(Number).filter(Number.isFinite);
    const min=Math.min(...clean), max=Math.max(...clean);
    const low=(min===max?min-Math.max(1,Math.abs(min)*.1):min);
    const high=(min===max?max+Math.max(1,Math.abs(max)*.1):max);
    const X=i=>left+(width-left-right)*i/(values.length-1);
    const Y=v=>top+(height-top-bottom)*(high-v)/(high-low);
    const points=values.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ');
    const esc=(s)=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
    const el=document.createElement('div');el.className='emc-lab-plot';
    el.innerHTML='<svg role="img" aria-label="'+esc(title)+'" viewBox="0 0 710 205" xmlns="http://www.w3.org/2000/svg"><title>'+esc(title)+'</title>'+
    '<g stroke="currentColor" fill="none" opacity=".45" stroke-width="1.4"><path d="M57 20 V165 H686"/></g>'+
    '<polyline points="'+points+'" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+
    '<g fill="currentColor" font-family="sans-serif" font-size="14"><text x="7" y="20">'+esc(fmt(high))+'</text><text x="7" y="165">'+esc(fmt(low))+'</text><text x="57" y="190">'+esc(xAxis)+'</text><text x="685" y="190" text-anchor="end">'+esc(yAxis)+'</text></g></svg>';
    return el;
  };
  const specs={
    'mode-split':{inputs:[{key:'d',title:'差模 ID',min:0,max:20,step:.5,value:10,format:v=>fmt(v)+' mA'},{key:'c',title:'每线共模 IC',min:-5,max:5,step:.5,value:1,format:v=>fmt(v)+' mA'}],run:p=>({text:'I1='+fmt(p.d+p.c)+' mA；I2='+fmt(p.c-p.d)+' mA；外部回流 '+fmt(2*p.c)+' mA（负值表示反向）。',plot:makePlot('两线净电流随每线共模分量变化',Array.from({length:101},(_,i)=>2*(-5+i/10)),'总共模 (mA)','IC: −5 → 5 mA')})},
    'lisn-two-port':{inputs:[{key:'d',title:'差模源电压 VD',min:0,max:2,step:.05,value:1,format:v=>fmt(v)+' V'},{key:'c',title:'共模源电压 VC',min:0,max:1,step:.05,value:.1,format:v=>fmt(v)+' V'},{key:'r',title:'外部串联回流电阻',min:0,max:100,step:5,value:0,format:v=>fmt(v)+' Ω'}],run:p=>{const id=p.d/100,it=p.c/(25+p.r),v1=50*(id+it/2),v2=50*(-id+it/2);return {text:'ID='+fmt(id*1000)+' mA；总共模='+fmt(it*1000)+' mA；U1='+fmt(v1*1000)+' mV；U2='+fmt(v2*1000)+' mV（同相实数源、理想双50Ω、纯电阻回流模型）。',plot:makePlot('固定VC时总共模电流随回流电阻变化',Array.from({length:101},(_,i)=>p.c/(25+i)*1000),'总共模 (mA)','Rg: 0 → 100 Ω')}}},
    'parasitic-current':{inputs:[{key:'c',title:'寄生电容',min:1,max:100,step:1,value:10,format:v=>fmt(v)+' pF'},{key:'s',title:'电压变化率',min:0,max:1000,step:10,value:100,format:v=>fmt(v)+' V/μs'}],run:p=>({text:'线性斜坡位移电流 '+fmt(p.c*p.s*.001)+' mA；假设电容固定，回路允许相应电流。',plot:makePlot('固定电容时电流随电压变化率变化',Array.from({length:101},(_,i)=>p.c*i*.01),'i (mA)','0 → 1000 V/μs')})},
    'cable-size':{inputs:[{key:'f',title:'频率',min:1,max:300,step:1,value:100,format:v=>fmt(v)+' MHz'},{key:'l',title:'有效长度',min:.01,max:2,step:.01,value:.1,format:v=>fmt(v)+' m'},{key:'i',title:'等效净共模电流',min:.01,max:10,step:.01,value:1,format:v=>fmt(v)+' mA'}],run:p=>{const ratio=p.l*p.f/300;const e=6.2831853e-7*p.i*.001*p.f*1e6*p.l/10;const kr=2*Math.PI*10*p.f/300;return {text:'l/λ='+fmt(ratio)+'；λ='+fmt(300/p.f)+' m；'+(ratio<=.1&&kr>=10?'均匀短电流元、10 m远场近似：最大E≈'+fmt(e*1000)+' mV/m':'未满足本演示电气短且kr≥10条件，不估算场强或谐振。'),plot:makePlot('固定长度时电气长度随频率变化',Array.from({length:101},(_,i)=>p.l*(1+i*2.99)/300),'l/λ','1 → 300 MHz')}}},
    'pcb-loop':{inputs:[{key:'l',title:'正向路径长度',min:1,max:30,step:1,value:10,format:v=>fmt(v)+' cm'},{key:'d',title:'回线间距',min:1,max:50,step:1,value:2,format:v=>fmt(v)+' mm'}],run:p=>({text:'矩形小环面积 '+fmt(p.l*10*p.d)+' mm²；相对同长度1 mm间距的场强比 '+fmt(p.d)+'（电气小、固定电流和频率）。',plot:makePlot('固定长度时回路面积随回线间距变化',Array.from({length:50},(_,i)=>p.l*10*(i+1)),'A (mm²)','1 → 50 mm')})},

    'oxide-field':{inputs:[{key:'d',title:'氧化层厚度',min:2,max:50,step:1,value:5,format:v=>fmt(v)+' nm'},{key:'u',title:'介质电压',min:0,max:15,step:.5,value:5,format:v=>fmt(v)+' V'}],run:p=>({text:'平均电场 ≈ '+fmt(p.u/p.d)+' GV/m；非击穿判定。',plot:makePlot('固定厚度时平均电场随电压变化',Array.from({length:61},(_,i)=>i*.25/p.d),'E (GV/m)','0 → 15 V')})},
    'induced-field':{inputs:[{key:'f',title:'频率',min:1,max:1000,step:1,value:50,format:v=>fmt(v)+' Hz'},{key:'r',title:'回路半径',min:1,max:30,step:1,value:10,format:v=>fmt(v)+' cm'},{key:'b',title:'磁感应强度幅值',min:1,max:1000,step:1,value:100,format:v=>fmt(v)+' μT'}],run:p=>{const e=Math.PI*p.f*p.r*.01*p.b*1e-3;return {text:'感应电场幅值 ≈ '+fmt(e)+' mV/m；理想回路，非人体安全判定。',plot:makePlot('正弦磁场对应的切向感应电场',Array.from({length:101},(_,i)=>-e*Math.cos(2*Math.PI*i/100)),'Eφ (mV/m)','0 → 一个周期')}}},
    'common-return':{inputs:[{key:'r',title:'公共电阻',min:1,max:200,step:1,value:100,format:v=>fmt(v)+' mΩ'},{key:'l',title:'公共电感',min:0,max:100,step:1,value:10,format:v=>fmt(v)+' nH'},{key:'i',title:'电流终值',min:.1,max:5,step:.1,value:2,format:v=>fmt(v)+' A'},{key:'s',title:'上升时间',min:10,max:1000,step:10,value:100,format:v=>fmt(v)+' ns'}],run:p=>{const vr=p.r*.001*p.i,vl=p.l*p.i/p.s;return {text:'斜坡末端前的压降 ≈ '+fmt(vr+vl)+' V（电阻 '+fmt(vr)+' V，电感 '+fmt(vl)+' V）',plot:makePlot('线性电流上升及保持时的公共压降',Array.from({length:101},(_,i)=>i<50?vr*i/50+vl:vr),'u (V)','0 → 2倍上升时间')}}},
    'skin-wire':{inputs:[{key:'logf',title:'频率（对数）',min:1,max:8,step:.1,value:6,format:v=>fmt(10**v)+' Hz'},{key:'d',title:'圆线直径',min:.1,max:10,step:.1,value:2,format:v=>fmt(v)+' mm'},{key:'mur',title:'相对磁导率',min:1,max:100,step:1,value:1},{key:'sig',title:'相对铜电导率',min:.1,max:1.1,step:.1,value:1}],run:p=>{const delta=1/Math.sqrt(Math.PI*10**p.logf*4*Math.PI*1e-7*p.mur*5.8e7*p.sig),a=p.d*.0005;return {text:'δ ≈ '+fmt(delta*1e6)+' μm；a/δ = '+fmt(a/delta)+'；'+(a/delta>=10?'强集肤近似 RAC/RDC ≈ '+fmt(a/(2*delta)):'未达到本演示 a/δ≥10 的近似判据，不给出薄层电阻比。'),plot:makePlot('平面近似电流密度幅值',Array.from({length:101},(_,i)=>Math.exp(-i*5/100)),'|J|/|J₀|','0 → 5δ')}}},
    capacitive:{
      inputs:[
        {key:'logf',title:'频率 f（Hz 对数）',min:3,max:8,step:.1,value:6,format:v=>fmt(Math.pow(10,v))+' Hz'},
        {key:'c12',title:'互电容 C₁₂',min:1,max:50,step:1,value:5,format:v=>fmt(v)+' pF'},
        {key:'c2g',title:'对地电容 C₂G',min:5,max:200,step:5,value:45,format:v=>fmt(v)+' pF'},
        {key:'logr',title:'受扰端电阻 R₂（Ω 对数）',min:2,max:7,step:.1,value:4,format:v=>fmt(Math.pow(10,v))+' Ω'},
        {key:'u1',title:'源电压幅值 U₁',min:1,max:20,step:1,value:10,format:v=>fmt(v)+' V'}
      ],
      run:p=>{
        const f=Math.pow(10,p.logf),R=Math.pow(10,p.logr),c=p.c12*1e-12,cs=(p.c12+p.c2g)*1e-12;
        const response=ff=>{const x=2*Math.PI*ff*R*c,y=2*Math.PI*ff*R*cs;return x/Math.sqrt(1+y*y);};
        const H=response(f),phase=Math.atan2(1,2*Math.PI*f*R*cs)*180/Math.PI;
        const points=Array.from({length:91},(_,i)=>p.u1*response(Math.pow(10,3+i*(5/90))));
        return {text:'|U₂| = '+fmt(p.u1*H)+' V；|U₂/U₁| = '+fmt(H)+'；相位约 +'+fmt(phase)+'°；高频电容分压极限 = '+fmt(p.u1*p.c12/(p.c12+p.c2g))+' V。',plot:makePlot('电容耦合的源到受扰端幅频特性（横轴频率由1 kHz到100 MHz，对数分布）',points,'|U₂| (V)','1 kHz → 100 MHz')}
      }
    },
    'skin-depth':{
      inputs:[
        {key:'logf',title:'频率 f（Hz 对数）',min:3,max:9,step:.1,value:6,format:v=>fmt(Math.pow(10,v))+' Hz'},
        {key:'t',title:'金属厚度 t',min:.01,max:1,step:.01,value:.1,format:v=>fmt(v)+' mm'}
      ],
      run:p=>{
        const mu=4*Math.PI*1e-7,sigma=5.8e7;
        const depth=ff=>Math.sqrt(2/(2*Math.PI*ff*mu*sigma));
        const f=Math.pow(10,p.logf),delta=depth(f),A=8.685889638*p.t*1e-3/delta;
        const points=Array.from({length:91},(_,i)=>8.685889638*p.t*1e-3/depth(Math.pow(10,3+i*(6/90))));
        return {text:'铜的理想集肤深度 δ = '+fmt(delta*1e6)+' μm；金属内部吸收损耗 A ≈ '+fmt(A)+' dB。注意：A 不是含孔缝和端接的整机 SE。',plot:makePlot('良导体平面波近似下铜层的吸收损耗（1 kHz 到 1 GHz）',points,'A (dB)','1 kHz → 1 GHz')}
      }
    },
    filter:{
      inputs:[
        {key:'l',title:'实际差模串联电感 LDM',min:5,max:1000,step:5,value:100,format:v=>fmt(v)+' μH'},
        {key:'c',title:'X 类电容 CX（只作电路计算）',min:5,max:1000,step:5,value:100,format:v=>fmt(v)+' nF'}
      ],
      run:p=>{
        const L=p.l*1e-6,C=p.c*1e-9,f0=1/(2*Math.PI*Math.sqrt(L*C));
        const points=Array.from({length:91},(_,i)=>{const f=Math.pow(10,3+i*4/90);return Math.log10((2*Math.PI*f)*(2*Math.PI*f)*L*C);});
        return {text:'理想 LC 特征频率 f₀ ≈ '+fmt(f0/1e3)+' kHz；横轴曲线为 log₁₀(|Xᴸ|/|Xᶜ|)，过零点才是两电抗模相等的位置，不是实测插入损耗。',plot:makePlot('理想元件电抗比随频率变化（1 kHz 到 10 MHz）',points,'log₁₀ |XL/XC|','1 kHz → 10 MHz')}
      }
    },

    'capacitor-srf':{
      inputs:[
        {key:'logc',title:'标称电容 C（对数）',min:-9,max:-5,step:.1,value:-6,format:v=>fmt(Math.pow(10,v)*1e9)+' nF'},
        {key:'esl',title:'串联等效电感 ESL',min:.2,max:5,step:.2,value:1,format:v=>fmt(v)+' nH'},
        {key:'esr',title:'串联等效电阻 ESR',min:5,max:100,step:5,value:20,format:v=>fmt(v)+' mΩ'}
      ],
      run:p=>{
        const C=Math.pow(10,p.logc),L=p.esl*1e-9,R=p.esr*1e-3;
        const f0=1/(2*Math.PI*Math.sqrt(L*C));
        const points=Array.from({length:121},(_,i)=>{
          const f=Math.pow(10,3+i*5/120),w=2*Math.PI*f;
          return Math.log10(Math.hypot(R,w*L-1/(w*C)));
        });
        return {text:'理想串联模型自谐振 f₀≈'+fmt(f0/1e6)+' MHz；在自谐振附近的理论最小 |Z|≈'+fmt(p.esr)+' mΩ。图只展示固定ESR/ESL的一阶模型，不含直流偏置、多个电容反谐振或PCB寄生参数。',
          plot:makePlot('假设的ESR+ESL+C串联模型阻抗频响（1 kHz—100 MHz，对数频率）',points,'log₁₀ |Z/Ω|','1 kHz → 100 MHz')};
      }
    },
    'line-reflection':{
      inputs:[
        {key:'z0',title:'线路特征阻抗 Z₀',min:30,max:120,step:5,value:50,format:v=>fmt(v)+' Ω'},
        {key:'zs',title:'驱动源阻抗 Zs',min:0,max:80,step:5,value:10,format:v=>fmt(v)+' Ω'},
        {key:'rs',title:'源端串联电阻 Rs',min:0,max:100,step:5,value:40,format:v=>fmt(v)+' Ω'},
        {key:'load',title:'负载端 ZL（典型档位）',min:0,max:5,step:1,value:5,options:['0 Ω（短路）','25 Ω','50 Ω','100 Ω','1 kΩ','理想开路'],format:v=>['0 Ω（短路）','25 Ω','50 Ω','100 Ω','1 kΩ','理想开路'][v]},
        {key:'length',title:'线长 ℓ',min:.1,max:5,step:.1,value:.5,format:v=>fmt(v)+' m'}
      ],
      run:p=>{
        const loads=[0,25,50,100,1000,Infinity],Zl=loads[p.load];
        const gl=Number.isFinite(Zl)?(Zl-p.z0)/(Zl+p.z0):1;
        const sourceZ=p.zs+p.rs,gs=(sourceZ-p.z0)/(sourceZ+p.z0);
        const launched=3.3*p.z0/(sourceZ+p.z0),td=p.length/2e8;
        const first=launched*(1+gl);
        const values=Array.from({length:161},(_,i)=>{
          const t=i*8/160;
          let voltage=0;
          for(let n=0;n<=3;n++){
            if(t>=2*n+1-1e-9)voltage+=first*Math.pow(gl*gs,n);
          }
          return voltage;
        });
        return {text:'单程传播延迟 tₑ='+fmt(td*1e9)+' ns；ΓL='+fmt(gl)+'；ΓS='+fmt(gs)+'；源端发出 V⁺='+fmt(launched)+' V；首次负载变化 ΔVL='+fmt(first)+' V。3.3 V理想阶跃、传播速度2×10⁸ m/s、无损单一线路；负载电容和非线性未计入。',
          plot:makePlot('理想阶跃从源端出发后，负载端电压随单程延迟倍数变化',values,'Vload (V)','t / td: 0 → 8')};
      }
    },
    'eddy-shield':{
      inputs:[
        {key:'res',title:'屏蔽等效电阻 Rs',min:.01,max:1,step:.01,value:.1,format:v=>fmt(v)+' Ω'},
        {key:'ind',title:'屏蔽等效自感 Ls',min:.2,max:5,step:.2,value:1,format:v=>fmt(v)+' μH'}
      ],
      run:p=>{
        const R=p.res,L=p.ind*1e-6,M=.2e-6;
        const fc=R/(2*Math.PI*L);
        const points=Array.from({length:121},(_,i)=>{
          const f=Math.pow(10,3+i*4/120),w=2*Math.PI*f;
          return w*M/Math.hypot(R,w*L);
        });
        return {text:'令互感 M=0.2 μH（教学假设）。等效交界 f≈Rs/(2πLs)='+fmt(fc/1e3)+' kHz；高频极限 |Is/I|≈M/Ls='+fmt(M/L)+'。此数仅是短路匝电流幅比，不是屏蔽空腔内的磁场，也不是整机SE。',
          plot:makePlot('理想互感与短路匝电流幅比随频率变化（1 kHz—10 MHz）',points,'|Is/I|','1 kHz → 10 MHz')};
      }
    },
    'probe-ideal':{
      inputs:[
        {key:'logf',title:'频率（理想近似）',min:2,max:6,step:.1,value:5,format:v=>fmt(Math.pow(10,v))+' Hz'},
        {key:'m',title:'互感 M',min:.1,max:2,step:.1,value:.5,format:v=>fmt(v)+' μH'},
        {key:'i',title:'被测正弦电流峰值',min:.02,max:1,step:.02,value:.1,format:v=>fmt(v)+' A'}
      ],
      run:p=>{
        const f=Math.pow(10,p.logf),M=p.m*1e-6,I=p.i;
        const voltage=2*Math.PI*f*M*I;
        const points=Array.from({length:121},(_,i)=>2*Math.PI*Math.pow(10,2+i*4/120)*M*I*1000);
        return {text:'理想开路感应电压峰值 |uoc|≈'+fmt(voltage*1000)+' mV（忽略次级负载、频散和饱和）。真实电流探头必须用对应频率和端接下的校准转移阻抗 ZT(f)，不能以此曲线充当实测响应。',
          plot:makePlot('只供推导用的理想互感开路电压（100 Hz—1 MHz）',points,'|uoc| (mV)','100 Hz → 1 MHz')};
      }
    },
    'ground-rise':{
      inputs:[
        {key:'rho',title:'土壤电阻率 ρ',min:20,max:500,step:10,value:100,format:v=>fmt(v)+' Ω·m'},
        {key:'current',title:'恒定入地电流 I',min:10,max:500,step:10,value:100,format:v=>fmt(v)+' A'},
        {key:'r0',title:'半球电极半径 r₀',min:.2,max:2,step:.1,value:.5,format:v=>fmt(v)+' m'},
        {key:'a',title:'跨步间距 a',min:.2,max:1.5,step:.1,value:.8,format:v=>fmt(v)+' m'}
      ],
      run:p=>{
        const potential=r=>p.rho*p.current/(2*Math.PI*r);
        const at=p.r0+1.5,step=potential(at)-potential(at+p.a);
        const points=Array.from({length:121},(_,i)=>potential(p.r0+(i/120)*10));
        return {text:'静态电极表面电位 U(r₀)='+fmt(potential(p.r0))+' V；接地电阻 Rg='+fmt(p.rho/(2*Math.PI*p.r0))+' Ω；在 r=r₀+1.5 m 两点相隔 a 的电位差='+fmt(step)+' V。只用于均匀土壤半球模型，不是人员安全判据。',
          plot:makePlot('均匀土壤半球电极静态电位，横轴距电极中心从 r₀ 到 r₀+10m',points,'U(r) (V)','r₀ → r₀+10 m')};
      }
    },
    'surge-lead':{
      inputs:[
        {key:'l',title:'连接线等效电感 L',min:.1,max:3,step:.1,value:.6,format:v=>fmt(v)+' μH'},
        {key:'di',title:'电流上升率 di/dt',min:.1,max:10,step:.1,value:1,format:v=>fmt(v)+' kA/μs'}
      ],
      run:p=>{
        const voltage=p.l*p.di*1000;
        const points=Array.from({length:101},(_,i)=>p.l*(i*.1)*1000);
        return {text:'引线电感单独产生的电压幅度≈'+fmt(voltage)+' V。需再考虑保护器件动态箝位、方向、源阻抗和实际波形；并非可直接用于施工的SPD残压估算。',
          plot:makePlot('连接线电感电压与电流前沿（0—10 kA/μs）',points,'uL (V)','di/dt: 0 → 10 kA/μs')};
      }
    },
    'impulse-shield':{
      inputs:[
        {key:'l1',title:'分压器接地引线 L₁',min:.2,max:5,step:.1,value:1,format:v=>fmt(v)+' μH'},
        {key:'l2',title:'电缆外皮回路 L₂',min:.5,max:8,step:.1,value:3,format:v=>fmt(v)+' μH'},
        {key:'cs',title:'示波器对地寄生电容 Cs',min:100,max:3000,step:100,value:1000,format:v=>fmt(v)+' pF'}
      ],
      run:p=>{
        const portion=p.l1/(p.l1+p.l2);
        const f0=1/(2*Math.PI*Math.sqrt(p.l2*1e-6*p.cs*1e-12));
        const points=Array.from({length:121},(_,i)=>p.l1/(p.l1+.5+i*7.5/120)*100);
        return {text:'理想并联电感分流：外皮电流约占 '+fmt(portion*100)+'%；独立 LC 寄生谐振假设 f₀≈'+fmt(f0/1e6)+' MHz。两种模型的回路边界条件不同，不能直接组合解释高压现场。不得断开保护地进行试验。',
          plot:makePlot('理想并联电感的外皮分流比例随 L₂ 变化',points,'i₂/i (%)','L₂: 0.5 → 8 μH')};
      }
    },
    switching:{
      inputs:[
        {key:'l',title:'线路等效电感 Ls',min:.1,max:10,step:.1,value:1,format:v=>fmt(v)+' mH'},
        {key:'c',title:'线路等效电容 Ct',min:.01,max:1,step:.01,value:.1,format:v=>fmt(v)+' μF'},
        {key:'e',title:'合闸后恒定源电压 E',min:20,max:200,step:5,value:100,format:v=>fmt(v)+' kV'},
        {key:'initial',title:'初始电压 U₀/E',min:-1,max:1,step:.1,value:0,format:v=>fmt(v)}
      ],
      run:p=>{
        const L=p.l*1e-3,C=p.c*1e-6,omega=1/Math.sqrt(L*C),f=omega/(2*Math.PI),u0=p.e*p.initial;
        const points=Array.from({length:121},(_,i)=>p.e+(u0-p.e)*Math.cos(i*4*Math.PI/120));
        const peak=p.e+Math.abs(p.e-u0);
        return {text:'f₀ ≈ '+fmt(f/1e3)+' kHz；无损模型第一正峰值约 '+fmt(peak)+' kV；初始值 '+fmt(u0)+' kV。初始储能、损耗和断路器重燃会改变实际波形。',plot:makePlot('理想 LC 合闸后电容端口电压，横轴为两个固有振荡周期',points,'电压 (kV)','0 → 2T₀')}
      }
    }
  };

  // Chapter 3 teaching diagrams. Colours distinguish signal, reference and disturbance.
  const diagram=(title,inner,desc='')=>{const el=document.createElement('div');el.className='emc-lab-plot emc-grounding-diagram';el.innerHTML='<svg viewBox="0 0 540 245" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+title+'"><title>'+title+'</title><g font-family="sans-serif" font-size="15" fill="currentColor">'+inner+'</g><text x="270" y="233" text-anchor="middle" font-size="14" fill="currentColor">'+desc+'</text></svg>';return el;};
  const line=(d,c='currentColor',w=2,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
  const label=(x,y,s,c='currentColor')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle">'+s+'</text>';
  const dot=(x,y,c='#16834a')=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c+'"/>';
  const block=(x,y,s,w=104,h=42)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="none" stroke="currentColor"/>'+label(x+w/2,y+h/2+5,s);
  const blue='#3276d9', green='#16834a', red='#d64a3a', orange='#b97812', grey='#8994a2';
  const ground=(y=200)=>line('M22 '+y+' H518',green,3)+Array.from({length:25},(_,i)=>line('M'+(30+i*20)+' '+y+' l-8 9',green,1)).join('');
  const cap=(x,y,c=blue)=>line('M'+x+' '+(y-24)+' v18 m-12 0 h24 m-24 10 h24 m-12 0 v20',c,2.5);
  const coil=(x,y,c=blue)=>line('M'+x+' '+(y-22)+' q16 5 0 10 q16 5 0 10 q16 5 0 10 q16 5 0 10',c,2.5);
  const fieldSpec=(key,title,min,max,step,value,unit='')=>({key,title,min,max,step,value,format:v=>fmt(v)+unit});
  const modeSpec=(key,title,names,value=0)=>({key,title,min:0,max:names.length-1,step:1,value,options:names,format:v=>names[v]});
  const freqs=fieldSpec('logf','频率（Hz，对数）',1,8,.1,6);freqs.format=v=>fmt(10**v)+' Hz';
  const basePair=()=>block(25,30,'信号源')+block(411,30,'接收器')+line('M129 45 H411',orange,3)+line('M129 62 H411',blue,3)+label(270,38,'信号线',orange)+label(270,83,'信号回流线',blue);
  Object.assign(specs,{
    'ground-case':{inputs:[fieldSpec('c1','火线-机壳电容',.1,5,.1,1,' nF'),fieldSpec('c2','中性线-机壳电容',.1,5,.1,1,' nF'),modeSpec('pe','保护连接模型',['机壳悬浮','PE：理想1 Ω'])],run:p=>{const w=2*Math.PI*50,a=w*p.c1*1e-9,b=w*(p.c1+p.c2)*1e-9,u=220*a/Math.hypot(p.pe?1:0,b);return {text:'机壳电压 '+fmt(u)+' V（220 V、50 Hz，忽略电阻泄漏，仅教学计算）。',plot:diagram('机壳分压',label(130,20,'L：220 V')+label(410,20,'N：0 V')+line('M130 27 V54',orange)+cap(130,78)+line('M130 102 V120 H410 V102',blue,3)+cap(410,78)+line('M410 54 V27')+label(130,110,'C₁')+label(410,110,'C₂')+block(210,120,'金属机壳',120,35)+line('M270 155 V200',p.pe?green:grey,2,p.pe?'':'5 5')+ground(),p.pe?'PE接入':'PE支路开路')}}},
    'ground-float':{inputs:[modeSpec('m','参考地连接',['两端接地','仅源端连接','整体浮地'])],run:p=>({text:['两端直接连接形成可能的地环路。','信号系统整体单点接地，直接地环路断开。','内部系统地与大地绝缘；两端仍可保留机壳PE。'][p.m],plot:diagram('信号地浮置',basePair()+[77,463].map((x,i)=>block(x-52,112,'机壳',104,32)+line('M'+x+' 144 V200',green,3)+(p.m===2||(p.m===1&&i===1)?line('M'+x+' 72 V89 M'+x+' 105 V112',grey,2)+line('M'+x+' 89 l13 12',red,2)+label(x+30,100,'绝缘',red):line('M'+x+' 72 V112',blue,2)+dot(x,112))).join('')+ground()+(p.m===0?line('M77 85 H463 V188 H77 Z',red,2,'6 4'):''),'PE不变；浮置的是内部信号参考')})},
    'ground-topology':{inputs:[modeSpec('m','接地拓扑',['串联单点','并联单点','局部多点','浮地'])],run:p=>{let body=[90,270,450].map((x,i)=>block(x-52,20,'电路'+(i+1))).join('');if(p.m===0)body+=[90,270,450].map(x=>line('M'+x+' 62 V112',blue,3)+dot(x,112,blue)).join('')+line('M45 200 V112 H450',blue,3)+[135,315].map(x=>block(x-18,99,'Z',36,26)).join('')+ground()+dot(45,200);else if(p.m===1)body+=[90,270,450].map(x=>line('M'+x+' 62 V85 L270 155',blue,2)).join('')+dot(270,155,blue)+line('M270 155 V200',green,3)+ground();else body+=[90,270,450].map(x=>line('M'+x+' 62 V120',blue,3)+dot(x,120,blue)).join('')+line('M30 120 H510',blue,8)+ground()+(p.m===2?[90,270,450].map(x=>line('M'+x+' 120 V200',green,2)).join(''):label(270,160,'无直接对地连接',red));return {text:['共用地线，靠近参考点处承载总回流。','各支路独立返回同一汇接点。','就近连接参考平面；实际平面非理想等电位。','仍有内部回流，外部直接接地为零。'][p.m],plot:diagram('四种接地结构',body,'绿色：公共参考地；蓝色：系统地')}}},
    'ground-mixed':{inputs:[modeSpec('m','接地支路',['电容 C','电感 L']),freqs,fieldSpec('v','C (nF) 或 L (μH)',1,100,1,10)],run:p=>{const f=10**p.logf,z=p.m?2*Math.PI*f*p.v*1e-6:1/(2*Math.PI*f*p.v*1e-9);return {text:'理想支路电抗 '+fmt(z)+' Ω；'+(p.m?'频率越高阻抗越大。':'频率越高阻抗越小。')+'是否近似开路须比较其余阻抗。',plot:diagram('混合接地',basePair()+line('M77 72 V200',green,3)+line('M463 72 V'+(p.m?126:124),green,2)+(p.m?coil(463,148,green):cap(463,148,green))+line('M463 '+(p.m?166:172)+' V200',green,2)+ground()+label(405,149,p.m?'L':'C',green)+label(270,185,'第二回流支路',green),'两条支路；同轴TEM有用信号不按此简单分流')}}},
    'ground-partition':{inputs:[modeSpec('m','地线布置',['共用阻抗','独立回流'],1),fieldSpec('r','共享电阻',.01,.2,.01,.05,' Ω'),fieldSpec('i','电流波动',0,5,.1,2,' A')],run:p=>{let d=line('M35 12 V200',orange,7)+line('M70 12 V200',blue,7);['射频','中频','显示/扫频','差放/记录'].forEach((name,i)=>{let y=12+i*45;d+=label(145,y+14,name)+line('M35 '+(y+4)+' H215',orange,1.7)+line('M70 '+(y+33)+' H510',blue,5);[255,365,475].forEach((x,j)=>{if(i===3&&j===2)return;d+=block(x-36,y,'模块'+(j+1),72,21)+line('M'+x+' '+(y+21)+' L'+(i<2?x:255)+' '+(y+33),blue,1.8);});});d+=line('M35 200 H70',green,7)+ground(205)+(p.m?'':line('M35 20 H70 V190',red,3,'5 4')+label(122,190,'共享回流',red));return {text:'电源波动产生的共享电阻压降 '+fmt(p.m?0:p.r*p.i*1000)+' mV；独立回流为理想无共用段模型。',plot:diagram('分层混合接地',d,'橙：电源地；蓝：信号地；底部汇接')}}},
    'ground-loop':{inputs:[fieldSpec('u','开路地电位差',0,500,10,100,' mV'),fieldSpec('r','环路电阻',.1,2,.05,.5,' Ω'),fieldSpec('s','共享电阻',.005,.1,.005,.05,' Ω')],run:p=>{const i=p.u/p.r,n=i*p.s;return {text:'环流 '+fmt(i)+' mA；干扰 '+fmt(n)+' mV；相对1 mV信号 '+fmt(n)+' 倍。',plot:diagram('闭合地环路',basePair()+line('M77 72 V200 M463 72 V200',green,3)+ground()+line('M90 90 H450 V185 H90 Z',red,2.5,'6 4')+label(270,135,'Iloop = '+fmt(i)+' mA',red)+label(270,157,'Un = '+fmt(n)+' mV',red),'纯电阻模型；共享电阻属于环路总电阻')}}},
    'ground-flux':{inputs:[fieldSpec('s','环路面积',.01,1,.01,.1,' m²'),fieldSpec('b','法向磁场峰值',1,1000,1,100,' μT'),fieldSpec('f','频率',10,1000,10,50,' Hz')],run:p=>{const h=20+145*p.s,e=2*Math.PI*p.f*p.b*1e-3*p.s;return {text:'感应电动势峰值 '+fmt(e)+' mV；均匀法向正弦磁场。',plot:diagram('环路磁通',Array.from({length:48},(_,i)=>label(45+i%8*64,35+Math.floor(i/8)*29,'⊙',grey)).join('')+'<rect x="70" y="'+(115-h/2)+'" width="400" height="'+h+'" fill="none" stroke="'+blue+'" stroke-width="3"/>'+label(270,110,'S = '+fmt(p.s)+' m²',blue),'磁通 Φ=BS；电动势 ∝ 面积')}}},
    'ground-suppression':{inputs:[modeSpec('m','抑制方式',['浮地','隔离变压器','光耦','差分接收'])],run:p=>{let d=block(25,30,'发送端')+block(411,30,'接收端')+block(25,120,'机壳',104,28)+block(411,120,'机壳',104,28)+line('M77 148 V200 M463 148 V200',green,2.5)+ground();if(p.m===0){d+=line('M129 42 H411 M129 60 H411',blue,2.5)+line('M77 72 V120',blue,2)+line('M463 72 V89 M463 107 V120',grey,2)+line('M463 89 l13 13',red,2)+label(270,88,'正常信号去程与回流')+label(432,104,'绝缘',red);}if(p.m===1){d+=line('M129 42 H246 V36 M129 60 H246 V76 M285 36 V42 H411 M285 76 V60 H411',blue,2)+coil(246,58,blue)+coil(285,58,blue)+line('M265 31 V81',grey,3)+label(270,109,'磁耦合，无直接导电');}if(p.m===2){d+=line('M129 42 H203 M129 60 H203 M350 42 H411 M350 60 H411',blue,2)+block(203,31,'LED',55,42)+block(295,31,'光敏',55,42)+label(276,56,'→',orange)+label(270,109,'光耦合，无直接导电');}if(p.m===3){d+=line('M129 42 H411 M129 60 H411',blue,3)+label(270,100,'(Us+Un)−Un=Us')+line('M77 72 V120 M463 72 V120',blue,2)+line('M77 87 H463 V185 H77 Z',red,2,'5 4');}return {text:['浮地：切断信号参考到机壳的直接连接。','隔离变压器：互感传输交流；仍有绕组间电容。','光耦：光传输，输出电源也须隔离。','差分接收：抑制共模转换，不一定消除环流。'][p.m],plot:diagram('抑制地环路或受扰响应',d,'保护接地保持连续')}}},
        'ground-choke':{inputs:[modeSpec('m','电流模式',['共模','差模']),fieldSpec('l','单绕组自感',1,100,1,10,' μH'),fieldSpec('k','耦合系数',0,1,.01,.98)],run:p=>{let d='<rect x="215" y="40" width="110" height="120" rx="20" fill="none" stroke="'+grey+'" stroke-width="12"/>';[62,138].forEach((y,i)=>{d+=line('M20 '+y+' H205 q10 -20 20 0 q10 -20 20 0 q10 -20 20 0 q10 -20 20 0 q10 -20 20 0 q10 -20 20 0 H520',blue,3)+dot(200,y-7,blue)+label(100,y-13,p.m&&i?'← I₂':'I'+(i+1)+' →',red);});d+=label(270,100,p.m?'磁通抵消':'磁通叠加',orange);return {text:'每绕组等效电感 '+fmt(p.l*(1+(p.m?-1:1)*p.k))+' μH（对称耦合模型）。',plot:diagram('共模扼流圈',d,'同名端在左，M=kL')}}},
    'ground-shield-point':{inputs:[modeSpec('side','已接地设备',['接收器（图3-23）','信号源（图3-24）']),modeSpec('m','屏蔽接法',['远端大地','信号参考点','当地大地']),fieldSpec('c','C₁',10,500,10,100,' pF'),fieldSpec('c12','C₁₂',10,500,10,200,' pF'),fieldSpec('u1','Ug₁',0,200,5,30,' mV'),fieldSpec('u2','Ug₂',0,500,5,150,' mV')],run:p=>{const du=[p.u2-p.u1,0,-p.u1][p.m],u=p.c/(p.c+p.c12)*du,pt=p.side?['D','A','B'][p.m]:['B','C','D'][p.m];let d=line('M80 30 V145',blue,12)+label(45,90,'屏蔽')+line('M80 30 H200 M212 30 H410 V78 M410 90 V145 H212 M200 145 H80',blue,2)+line('M200 18 V42 M212 18 V42 M200 133 V157 M212 133 V157 M398 78 H422 M398 90 H422',blue,2)+label(206,16,'C₁')+label(206,166,'C₂')+label(448,88,'C₁₂')+dot(410,30)+dot(410,145)+label(430,30,'1')+label(430,145,'2')+line('M410 145 V158 M410 182 V205',orange,2)+'<circle cx="410" cy="170" r="12" fill="none" stroke="'+red+'"/>'+label(410,175,'~',red)+label(460,173,'Ug₁',red)+line('M135 205 H258 M282 205 H410',grey,2)+'<circle cx="270" cy="205" r="12" fill="none" stroke="'+red+'"/>'+label(270,210,'~',red)+label(270,188,'Ug₂',red)+line('M135 205 v8 m-10 0 h20 m-16 5 h12 M410 205 v8 m-10 0 h20 m-16 5 h12',green,1.5)+(p.m===1?line('M80 145 V151 H410 V145',green,3):p.m===2?line('M80 145 V197 H410 V205',green,3):line('M80 145 V205 H135',green,3))+label(90,184,'接 '+pt+' 点',green);return {text:pt+'点；屏蔽相对参考电压 '+fmt(du)+' mV；差模干扰 '+fmt(u)+' mV（同相有符号干扰源、纯电容网络）。',plot:diagram('屏蔽接地点等效电路',d,'C₂与串联分压支路并联；参考点连接最佳')}}},
    'ground-shield-end':{inputs:[modeSpec('m','屏蔽层接地',['浮置','单端','双端','沿线多点'],1),modeSpec('f','寄生耦合',['低频','高频'])],run:p=>{let d=basePair()+'<rect x="140" y="20" width="260" height="75" rx="10" fill="none" stroke="'+blue+'" stroke-width="4"/>'+ground();const xs=p.m===0?[]:p.m===1?[140]:p.m===2?[140,400]:[140,205,270,335,400];xs.forEach(x=>d+=line('M'+x+' 95 V200',green,3)+dot(x,200));[172,237,302,367].forEach(x=>d+=line('M'+x+' 95 V125',grey,1,'4 4')+cap(x,149,p.f?orange:grey)+line('M'+x+' 173 V200',grey,1,'4 4'));return {text:['屏蔽浮置，电位未受直接约束。','低频单端抑制导电地环路。','双端可降低高频连接阻抗，也可能形成低频环路。','缩短每段电气长度，降低高频局部电压风险。'][p.m]+(p.f?' 高频寄生电容提供附加交流路径。':''),plot:diagram('电缆屏蔽端接',d,'虚线及电容：分布式寄生路径')}}},
    'ground-length':{inputs:[fieldSpec('f','骚扰频率',1,300,1,30,' MHz'),fieldSpec('v','传播速度 v/c',.5,1,.01,1),fieldSpec('l','电缆长度',.1,10,.1,2,' m')],run:p=>{const lam=300*p.v/p.f,phase=360*p.l/lam;let d=line('M25 100 H515',blue,5)+ground();const segments=Math.min(24,Math.max(1,Math.ceil(p.l/(lam/10))));for(let i=0;i<=segments;i++){const x=25+490*i/segments;d+=line('M'+x+' 100 V200',green,2)+dot(x,200);}d+=line('M25 60 H515',grey,1)+label(270,45,'l = '+fmt(p.l)+' m')+label(270,125,'分段示意；最多画24段');return {text:'λ='+fmt(lam)+' m；λ/20='+fmt(lam/20)+' m；0.1λ='+fmt(lam/10)+' m；传播相位 '+fmt(phase)+'°。',plot:diagram('高频接地间距',d,'λ/10为经验间距，不是通用强制标准')}}},
    'ground-skin':{inputs:[freqs,fieldSpec('t','铜层厚度',.01,.5,.01,.2,' mm')],run:p=>{const delta=1000/Math.sqrt(Math.PI*10**p.logf*4*Math.PI*1e-7*5.8e7);let d='<rect x="55" y="35" width="430" height="150" fill="'+grey+'" fill-opacity=".12" stroke="'+grey+'"/>';for(let i=0;i<100;i++){const x=55+i*4.3;d+='<rect x="'+x+'" y="35" width="4.4" height="150" fill="'+blue+'" opacity="'+(.45*Math.exp(-i/99*p.t/delta))+'"/><rect x="'+x+'" y="35" width="4.4" height="150" fill="'+red+'" opacity="'+(.45*Math.exp(-(99-i)/99*p.t/delta))+'"/>';}[blue,red].forEach((c,j)=>d+=line(Array.from({length:101},(_,i)=>(i?'L':'M')+(55+i*4.3)+' '+(185-140*Math.exp(-(j?100-i:i)/100*p.t/delta))).join(' '),c,2.5));d+=label(105,22,'内表面：信号回流',blue)+label(430,22,'外表面：共模',red)+label(270,206,'铜层厚度 '+fmt(p.t)+' mm');return {text:'δ='+fmt(delta*1000)+' μm；t/δ='+fmt(p.t/delta)+'；平面近似单侧穿透幅值比 '+fmt(Math.exp(-p.t/delta))+'。',plot:diagram('内外表面集肤效应',d,'指数衰减示意；不代表有限厚度的精确边界解')}}}
  });


  // Chapter 6 additions: independent specs, reuse existing segmented controls and range fields.
  const c6Plot=(title,body)=>{const el=document.createElement('div');el.className='emc-lab-plot emc-grounding-diagram';el.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 230" role="img" aria-label="'+title+'"><title>'+title+'</title>'+body+'</svg>';return el;};
  const c6text=(x,y,t,c='currentColor')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="15" text-anchor="middle">'+t+'</text>';
  const c6line=(d,c='currentColor',w=2,dash='')=>'<path d="'+d+'" stroke="'+c+'" fill="none" stroke-width="'+w+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
  const c6box=(x,y,w,h,t)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="none" stroke="currentColor"/>'+c6text(x+w/2,y+h/2+5,t);
  const c6mode=(key,title,options,value=0)=>({key,title,options,value});
  const c6range=(key,title,min,max,step,value,unit)=>({key,title,min,max,step,value,format:v=>fmt(v)+' '+unit});
  const c6circuit=(cdn,m)=>{
    const green='#0d9488',amber='#d97706';
    let d=c6text(45,25,'电源')+c6text(570,25,'EUT')+c6line('M25 50 H155 M235 50 H595 M25 205 H595')+c6line('M155 50 q10 -22 20 0 q10 -22 20 0 q10 -22 20 0 q10 -22 20 0')+c6text(195,22,'L')+c6line('M80 50 V105 M65 105 H95 M65 115 H95 M80 115 V205')+c6text(52,112,cdn?'Cₙ':'C₁')+c6line('M370 50 V100 M355 100 H385 M355 110 H385 M370 110 V140')+c6text(400,105,cdn?'Cₖ':'C₂')+c6text(305,223,'射频参考回路');
    if(cdn){d+='<circle cx="370" cy="158" r="18" stroke="currentColor" fill="none"/>'+c6text(370,163,'~')+c6line('M370 176 V205')+c6text(470,162,'干扰发生器');}
    else{d+=c6line('M370 140 H515 V151 M515 186 V205')+'<rect x="504" y="151" width="22" height="35" fill="none" stroke="currentColor"/>'+c6text(490,133,'RF OUT → RF INPUT')+c6text(555,170,'50 Ω')+c6text(545,192,'接收机');}
    if(m===0)d+=c6line('M25 58 H595 M585 53 L595 58 L585 63 M595 197 H25 M35 192 L25 197 L35 202',green,3);
    else if(!cdn&&m===1)d+=c6line('M25 58 H72 V98 M72 122 V197',amber,3)+c6line('M145 43 L155 57 M155 43 L145 57','#dc2626',3);
    else if(cdn)d+=c6line('M378 138 V118 M378 92 V58 H595 M585 53 L595 58 L585 63',amber,3)+c6line('M235 43 L245 57 M245 43 L235 57','#dc2626',3);
    else d+=c6line('M595 58 H378 V92 M378 118 V132 H508 M498 127 L508 132 L498 137 M515 151 V186',amber,3)+c6line('M235 43 L245 57 M245 43 L235 57','#dc2626',3);
    return c6Plot(cdn?'CDN 简化注入回路':'LISN 单线与接收机连接',d);
  };
  const c6z=(f,L,C)=>{const w=2*Math.PI*f*1000,x=w*L*1e-6,c=1/(w*C*1e-9),g=50/(2500+c*c),b=-1/x+c/(2500+c*c);return {x,c,z:1/Math.hypot(g,b)}};
  Object.assign(specs,{
    'ch6-site':{inputs:[c6mode('m','测试环境',['开阔场','屏蔽室','电波暗室','混响室'])],run:p=>{const m=p.m,g='#0d9488',a='#d97706';let d=c6box(55,88,80,48,'EUT')+c6box(470,88,95,48,'天线/探头')+c6line('M135 112 H470',g,3);if(m===0)d+=c6line('M20 190 H600')+c6line('M135 122 L305 190 L470 122',a,2,'6 4');else{d+=c6line('M20 25 H600 V190 H20 Z','currentColor',3);if(m===2){for(let x=25;x<580;x+=24)d+=c6line('M'+x+' 25 l12 18 l12 -18','currentColor',2);}else{d+=c6line('M135 100 L320 25 L600 140 L460 190 L300 25 L470 100',a,2,'5 4');if(m===3)d+=c6line('M530 32 L570 65 L520 77 L580 106','currentColor',8);}}return {text:['开阔场：直达与规定地平面反射。','屏蔽室：外界噪声低，内部反射仍强。','暗室：吸波体减少反射；仍需校准。','混响室：搅拌反射模式，关注统计均匀性。'][m],plot:c6Plot('测试场地示意',d)};}},
    'ch6-grid':{inputs:[c6range('i','干扰电流',.1,3,.1,1,'mA'),c6range('z','电网高频阻抗',5,200,5,50,'Ω')],run:p=>({text:'电网条件：'+fmt(p.i*p.z)+' mV，'+fmt(20*Math.log10(p.i*p.z*1000),4)+' dBμV；理想50 Ω参考：'+fmt(p.i*50)+' mV。固定理想电流源。',plot:makePlot('电压随电网阻抗变化',Array.from({length:101},(_,k)=>p.i*(5+195*k/100)),'U / mV','5 → 200 Ω')})},
    'ch6-lisn-path':{inputs:[c6mode('m','工作状态',['正常供电','电网干扰','EUT干扰'])],run:p=>({text:['低频经过L供电，电容支路呈较高阻抗。','电网侧高频经C₁旁路，L阻碍传播。','EUT高频经C₂进入50 Ω接收机输入。'][p.m],plot:c6circuit(false,p.m)})},
    'ch6-lisn-z':{inputs:[c6range('l','电感',10,100,5,50,'μH'),c6range('c','C₂',10,200,10,100,'nF'),c6range('f','频率',10,5000,10,1000,'kHz')],run:p=>{const a=c6z(p.f,p.l,p.c);return {text:'X_L='+fmt(a.x)+' Ω；|X_C|='+fmt(a.c)+' Ω；|Zin|='+fmt(a.z)+' Ω。理想电源侧接地，不含寄生参数。',plot:makePlot('阻抗幅值随对数频率变化',Array.from({length:161},(_,i)=>c6z(10*Math.pow(500,i/160),p.l,p.c).z),'|Zin| / Ω','10 → 5000 kHz（对数）')};}},
    'ch6-filter':{inputs:[c6mode('m','测量条件',['未安装滤波器','安装滤波器'])],run:p=>({text:p.m?'假设滤波后0.1 mV=40 dBμV，改善20 dB。':'假设滤波前1 mV=60 dBμV。',plot:c6Plot('滤波前后测量',c6box(15,40,95,45,'电源')+c6box(140,40,95,45,'LISN')+(p.m?c6box(270,40,115,45,'EMI滤波器'):'')+c6box(460,40,145,45,'开关电源')+c6line('M110 62 H140 M235 62 H270 M385 62 H460')+(!p.m?c6line('M270 62 H385'):'')+c6box(120,150,135,45,'EMI接收机')+c6line('M187 85 V150','#d97706',p.m?2:5)+c6text(335,110,p.m?'噪声减小':'噪声较强','#d97706'))})},
    'ch6-wave':{inputs:[c6mode('m','干扰波形',['EFT 单脉冲','EFT 脉冲群','浪涌电压','浪涌电流','ESD'])],run:p=>{const ds=['M40 185 L58 35 Q85 65 115 125 T590 185','M40 185'+Array.from({length:10},(_,i)=>' L'+(50+i*15)+' 185 l2 -140 l3 140').join('')+' H430'+Array.from({length:9},(_,i)=>' L'+(435+i*15)+' 185 l2 -140 l3 140').join(''),'M40 185 C43 185 49 35 68 35 C170 35 310 118 590 170','M40 185 C80 185 115 35 180 35 C285 35 395 132 590 172','M40 185 L48 25 C53 120 70 110 90 92 S165 135 240 160 S480 181 590 185'];return {text:['EFT：5 ns/50 ns（课件示例）。','群宽15 ms，周期300 ms，脉冲重复。','开路电压1.2/50 μs。','短路电流8/20 μs。','ESD：极快上升、高峰值电流。'][p.m]+' 定性归一化图，各时间尺度不同。',plot:c6Plot('归一化干扰波形',c6line('M40 15 V185 H605')+c6line(ds[p.m],'#0d9488',3)+c6text(555,210,'时间')+c6text(100,20,'归一化幅值'))};}},
    'ch6-cdn-path':{inputs:[c6mode('m','工作状态',['正常供电','注入干扰'],1)],run:p=>({text:p.m?'干扰经Cₖ进入EUT，L阻碍向供电侧传播。':'低频经L供电，Cₖ支路呈较高阻抗。',plot:c6circuit(true,p.m)})},
    'ch6-cdn-divider':{inputs:[c6mode('m','供电侧状态',['没有去耦','加入去耦'])],run:p=>{const z=p.m?1000:1,q=z*100/(z+100),u=100*q/(50+q);return {text:'供电侧等效阻抗 '+z+' Ω；EUT干扰电压 '+u.toFixed(2)+' V（纯电阻教学模型）。',plot:c6Plot('EUT电压分压',c6line('M70 165 H570')+'<rect x="70" y="100" width="'+(u*5)+'" height="50" fill="#0d9488"/>'+c6text(320,75,'EUT 获得 '+u.toFixed(2)+' V / 源100 V'))};}},
    'ch6-helmholtz':{inputs:[c6range('n','每只线圈匝数',1,200,1,20,'匝'),c6range('i','线圈电流',0,20,.5,5,'A'),c6range('r','线圈半径',.1,1.5,.05,.75,'m')],run:p=>{const h=Math.pow(.8,1.5)*p.n*p.i/p.r;return {text:'H₀='+h.toFixed(2)+' A/m；B₀='+(4*Math.PI*.1*h).toFixed(2)+' μT；理想空气芯、同向等电流。',plot:c6Plot('亥姆霍兹线圈', '<ellipse cx="165" cy="105" rx="40" ry="85" fill="none" stroke="currentColor" stroke-width="3"/><ellipse cx="455" cy="105" rx="40" ry="85" fill="none" stroke="currentColor" stroke-width="3"/>'+[65,85,105,125,145].map(y=>c6line('M205 '+y+' H415 l-9 -5 m9 5 l-9 5','#0d9488',2)).join('')+c6box(275,80,70,50,'EUT')+c6text(310,215,'间距 = 半径 '+fmt(p.r)+' m'))};}}
  });

  const c9r=c6range,c9m=c6mode;
  const c9text=(x,y,t)=>'<text x="'+x+'" y="'+y+'" font-size="16" text-anchor="middle" fill="currentColor">'+t+'</text>';
  const c9bars=(a,b,la,lb)=>{const m=Math.max(1,a,b);return c6Plot('幅值比较','<rect x="170" y="45" width="'+(410*a/m)+'" height="32" fill="#d97706"/><rect x="170" y="130" width="'+(410*b/m)+'" height="32" fill="#367bc3"/>'+c9text(82,65,la)+c9text(82,150,lb)+c9text(375,100,fmt(a,5))+c9text(375,185,fmt(b,5)));};
  Object.assign(specs,{
    'ch9-prob':{inputs:[c9m('m','地区',['一般地区','少雷地区']),c9r('i','雷电流门槛',0,200,1,50,'kA')],run:p=>{const d=p.m?44:88,v=100*Math.pow(10,-p.i/d);return {text:'超越概率 '+v.toFixed(2)+'%；不超过 '+(100-v).toFixed(2)+'%。教材经验统计式。',plot:makePlot('超越概率',Array.from({length:201},(_,i)=>100*Math.pow(10,-i/d)),'P / %','I: 0 → 200 kA')}}},
    'ch9-transformer':{inputs:[c9r('u','一次侧冲击电压',10,200,5,100,'kV'),c9r('a','绕组间电容',10,500,10,100,'pF'),c9r('b','二次侧对地电容',100,2000,100,900,'pF')],run:p=>{const k=p.a/(p.a+p.b);return {text:'二次侧 '+(p.u*k).toFixed(2)+' kV；传递比例 '+(100*k).toFixed(1)+'%。开路初始电容分压。',plot:c9bars(p.u,p.u*k,'一次 / kV','二次 / kV')}}},
    'ch9-radius':{inputs:[c9r('h','接闪器高度',10,120,1,30,'m'),c9r('x','目标高度（超过h按h处理）',0,120,1,10,'m')],run:p=>{const h=p.h,x=Math.min(p.x,h),k=h<=30?1:5.5/Math.sqrt(h),a=(x>=h/2?h-x:1.5*h-2*x)*k,b=(x>=h/2?.47*(h-x):h-1.53*x)*k,X=v=>310+v*160/h,Y=v=>200-170*v/h,shape=(mid,bot,c)=>'<path d="M310 30 L'+X(mid)+' 115 L'+X(bot)+' 200 H'+X(-bot)+' L'+X(-mid)+' 115 Z" stroke="'+c+'" fill="'+c+'" fill-opacity=".09" stroke-width="2"/>';return {text:'有效目标高度 '+x+' m；p='+k.toFixed(3)+'；避雷针 '+a.toFixed(2)+' m；避雷线 '+b.toFixed(2)+' m。教材经验式。',plot:c6Plot('保护范围',shape(h*.5*k,h*1.5*k,'#367bc3')+shape(h*.235*k,h*k,'#d97706')+c6line('M310 30 V200 M35 '+Y(x)+' H585')+c6line('M310 '+Y(x)+' H'+X(-a),'#367bc3',4)+c6line('M310 '+Y(x)+' H'+X(b),'#d97706',4)+c9text(180,22,'避雷针')+c9text(440,22,'避雷线'))}}},
    'ch9-bond':{inputs:[c9m('m','接地连接',['独立接地','理想等电位'])],run:p=>({text:p.m?'理想共同电位下相对差值0；实际共同电位由全网决定。':'A=10 kV、B=2 kV，相差8 kV。',plot:c6Plot('等电位连接',c6box(50,50,130,65,'A 10 kV')+c6box(440,50,130,65,p.m?'B 10 kV':'B 2 kV')+c6line('M180 82 H440',p.m?'#0d9488':'#d97706',3)+c9text(310,65,p.m?'差0 kV':'差8 kV')+(p.m?c6line('M115 115 V175 H505 V115','#0d9488',5):c6line('M115 115 V175 M505 115 V175')) )})},
    'ch9-pen':{inputs:[c9m('m','PEN状态',['正常连接','PEN断线'])],run:p=>({text:p.m?'负载接通、无其他通路时负载电流约0，外壳可能近220 V。':'正常负载有回流，外壳近地电位（忽略压降）。',plot:c6Plot('单相PEN断线',c6line('M40 40 H440 V80 M440 130 V170 H330')+c6box(410,80,60,50,'负载')+c6line(p.m?'M40 170 H285 M285 170 L315 150 M330 170 H315':'M40 170 H330',p.m?'#d97706':'#0d9488',3)+c6line('M440 170 H535 V95')+c6box(510,45,85,50,'外壳')+c9text(130,30,'L 220 V')+c9text(130,190,'PEN')+c9text(535,125,p.m?'约220 V':'约0 V'))})},
    'ch9-neutral':{inputs:[c9m('m','中性线',['正常','断开'],1),c9r('a','A相负载',20,500,10,100,'Ω'),c9r('b','B相负载',20,500,10,100,'Ω'),c9r('c','C相负载',20,500,10,400,'Ω')],run:p=>{const ph=[[220,0],[-110,-110*Math.sqrt(3)],[-110,110*Math.sqrt(3)]],g=[1/p.a,1/p.b,1/p.c],den=g.reduce((a,b)=>a+b,0),x=p.m?ph.reduce((s,v,i)=>s+v[0]*g[i],0)/den:0,y=p.m?ph.reduce((s,v,i)=>s+v[1]*g[i],0)/den:0,X=v=>310+v*.4,Y=v=>110-v*.4,cols=['#b4533f','#d97706','#367bc3'];const volts=ph.map(v=>Math.hypot(v[0]-x,v[1]-y));return {text:'A/B/C相有效值：'+volts.map(v=>v.toFixed(1)).join(' / ')+' V；偏移 '+Math.hypot(x,y).toFixed(1)+' V。纯阻星形负载。',plot:c6Plot('相量与中性点偏移',ph.map((v,i)=>c6line('M'+X(x)+' '+Y(y)+' L'+X(v[0])+' '+Y(v[1]),cols[i],3)+c9text(X(v[0])+15,Y(v[1])+5,['A','B','C'][i])).join('')+c6line('M310 110 L'+X(x)+' '+Y(y),'#0d9488',3,'4 3')+c9text(296,126,'O')+c9text(X(x)+16,Y(y)-8,'O′'))}}},
    'ch9-gdt':{inputs:[c9m('m','状态',['正常','电离','起弧导通'])],run:p=>({text:['气体绝缘，高阻。','电场增强，碰撞电离，存在起弧延迟。','导电等离子通道形成，端压降低，可能续流。'][p.m],plot:c6Plot('气体放电管','<rect x="120" y="40" width="380" height="130" rx="20" fill="none" stroke="currentColor" stroke-width="2"/><rect x="140" y="55" width="40" height="100" fill="currentColor"/><rect x="440" y="55" width="40" height="100" fill="currentColor"/>'+c6line('M20 105 H140 M480 105 H600')+(p.m===2?c6line('M180 105 L220 92 L260 120 L300 90 L340 112 L390 94 L440 105','#d97706',5):Array.from({length:20},(_,i)=>'<circle cx="'+(195+i*53%230)+'" cy="'+(58+i*31%95)+'" r="'+(p.m?4:2)+'" fill="'+(p.m?'#d97706':'#94a3b8')+'"/>').join(''))+c9text(310,205,['绝缘','电离','低阻弧光'][p.m]))})},
    'ch9-mov-power':{inputs:[c9r('n','电流增大倍数（10的指数）',0,6,1,3,''),c9r('a','非线性系数',.01,.08,.01,.02,'')],run:p=>{const f=Math.pow(10,p.n),v=Math.pow(f,p.a);return {text:'电流 '+f+' 倍，电压 '+v.toFixed(4)+' 倍；增幅 '+((v-1)*100).toFixed(2)+'%。幂律适用区。',plot:makePlot('非线性伏安比例',Array.from({length:61},(_,i)=>Math.pow(10,p.a*i/10)),'U₂/U₁','I₂/I₁：10⁰ → 10⁶')}}},
    'ch9-mov-source':{inputs:[c9m('m','保护状态',['无保护','理想MOV'],1),c9r('u','浪涌源电压',200,5000,100,1000,'V'),c9r('r','源阻抗',1,50,1,10,'Ω')],run:p=>{const u=p.m?Math.min(400,p.u):p.u,i=p.m?Math.max(0,(p.u-400)/p.r):0;return {text:'端压 '+u+' V；MOV分流 '+i.toFixed(1)+' A；瞬时功率 '+(u*i/1000).toFixed(2)+' kW。忽略负载。',plot:c9bars(p.u,u,'浪涌源 / V','负载端 / V')}}},
    'ch9-stages':{inputs:[c9m('m','级间状态',['直接并联','协调电阻'],1),c9r('u','浪涌源电压',100,3000,100,1000,'V'),c9r('r','级间电阻（协调模式）',1,50,1,20,'Ω')],run:p=>{const r=p.m?p.r:0,u1=Math.min(p.u,400,40+Math.max(0,p.u-40)*r/(10+r)),total=Math.max(0,(p.u-u1)/10),i2=r?Math.max(0,(u1-40)/r):total,i1=Math.max(0,total-i2);return {text:'前级 '+u1.toFixed(1)+' V，分流 '+i1.toFixed(1)+' A；后级40 V，分流 '+i2.toFixed(1)+' A。理想钳位、忽略负载。'+(i1>1e-6?'前级已动作。':'前级未分流。'),plot:c9bars(i1,i2,'前级 / A','后级 / A')}}},
    'ch9-mode':{inputs:[c9m('m','模式',['共模','差模'])],run:p=>({text:p.m?'线1=+1000 V，线2=−1000 V；CM=0，DM=2000 V。':'两线均+1000 V；CM=1000 V，DM=0。',plot:c6Plot('线间与线对地保护',c6line('M25 45 H595 M25 110 H595 M25 185 H595')+c9text(75,35,'L/A')+c9text(75,100,'N/B')+c9text(75,175,'参考地')+(p.m?c6line('M310 45 V110','#d97706',6)+c9text(390,80,'线间'):c6line('M240 45 V85 Q260 110 240 135 V185 M420 110 V185','#d97706',5)+c9text(325,160,'线对地')) )})},
    'ch9-signal':{inputs:[c9m('c','寄生电容',['1 pF','10 pF','100 pF','1000 pF'],2),c9r('f','频率',1,500,1,100,'MHz')],run:p=>{const c=Math.pow(10,p.c),x=1/(2*Math.PI*p.f*1e6*c*1e-12),g=1/Math.hypot(1,50/x),phi=Math.atan(50/x);return {text:'容抗 '+x.toFixed(2)+' Ω；幅值保留 '+(100*g).toFixed(1)+'%；相位 '+(-phi*180/Math.PI).toFixed(1)+'°。50Ω源与高阻负载。',plot:c6Plot('原始和输出正弦波',c6line('M20 110 H600')+c6line(Array.from({length:300},(_,i)=>(i?'L':'M')+(20+i*1.9)+' '+(110-65*Math.sin(i/15))).join(' '),'#94a3b8',2,'4 3')+c6line(Array.from({length:300},(_,i)=>(i?'L':'M')+(20+i*1.9)+' '+(110-65*g*Math.sin(i/15-phi))).join(' '),'#367bc3',3))}}},
    'ch9-lead':{inputs:[c9r('u','SPD瞬时残压',200,2000,100,1000,'V'),c9r('l','连接回路电感',.1,3,.1,1,'μH'),c9r('s','电流变化率',.5,10,.5,2,'kA/μs')],run:p=>{const add=p.l*p.s*1000;return {text:'附加 '+add.toFixed(0)+' V；设备端 '+((p.u+add)/1000).toFixed(2)+' kV（同向串联近似）。',plot:c9bars(p.u,add,'器件 / V','引线 / V')}}}
  });

  const ch6Quizzes={"ch6-q1":[["普通屏蔽室与电波暗室最重要的区别？",["是否能供电","暗室用吸波材料减少内部反射","屏蔽室没有任何电磁场"],1,"屏蔽室隔绝内外，但仍存在反射和谐振。"],["混响室为什么改变搅拌器状态？",["消除所有反射","降低电源电压","使场在统计意义上均匀"],2,"通过改变模式取得统计均匀性。"],["测试距离能否对任何产品都取3 m？",["可以","不能，按规定标准与布置","只取决于电源"],1,"距离与适用标准、设备尺寸和频段有关。"]],"ch6-q2":[["高阻电压探头高频时仍可能加载电路的原因？",["电源频率消失","探头输入电容","被测电流变成直流"],1,"输入电容阻抗随频率升高而降低。"],["近场能否直接用377 Ω换算E与H？",["可以","一般不能","只有环形探头可以"],1,"近区场阻抗与源和位置有关。"],["重复率不同而峰值相同的脉冲，哪类检波可反映重复率权重？",["峰值","准峰值","相位"],1,"准峰值具有规定的充放电时间常数。"]],"ch6-q3":[["LISN最核心的作用是什么？",["消除EUT全部噪声","稳定测试阻抗并耦合噪声至接收机","增大供电电压","将辐射转成传导"],1,"还承担隔离与去耦任务。"],["串联电感L的主要作用？",["隔离高频并保留低频供电","将高频全部变热","把噪声耦合至接收机","提高电源频率"],0,"感抗随频率增大。"],["L、N同时穿过探头且外部回流不穿过，主要测什么？",["差模","共模净电流","电源电压","直流分量"],1,"差模抵消，共模相加。"],["为何改变天线极化与EUT方位？",["改变频率","降低LISN阻抗","寻找最大辐射","消除辐射"],2,"设备有方向性和极化特征。"],["PCB近场扫描目的？",["代替正式合规测试","测电网阻抗","定位较强局部辐射","测绝缘电阻"],2,"主要为诊断定位。"]],"ch6-q4":[["EFT单脉冲能量低却容易误动作，原因？",["持续时间长","电压电流变化率很大","电源变直流","主要靠热效应"],1,"寄生电容与互感导致快速耦合。"],["1.2/50 μs与8/20 μs分别代表？",["开路电压波、短路电流波","短路电压、开路电流","两个连续波","设备端必然同时出现"],0,"组合波发生器开路、短路表征。"],["CDN去耦网络作用？",["提高供电电压","干扰全部送电网","减少干扰向电源侧传播","测场强"],2,"避免供电侧分流。"],["亥姆霍兹线圈电流翻倍，其他不变，H如何变化？",["不变","4倍","一半","2倍"],3,"H与I成正比。"],["检查门缝局部磁场泄漏，优先方法？",["小环法","大环法","LISN","平行板"],0,"小环法针对局部。"]],"ch6-q-lisn":[["电网无高频噪声，仍要用LISN吗？",["不必","仍需要稳定测试阻抗和提取干扰","直接用示波器即可"],1,"无背景噪声不等于电网阻抗确定。"],["去掉串联L，只保留C₂和50 Ω，什么问题？",["无法供电","干扰完全消失","电网阻抗并联影响测量"],2,"失去高频隔离。"],["规定高频范围内为什么Zin近似50 Ω？",["感抗恒50 Ω","电源侧高阻、测量侧近似50 Ω","容抗恒50 Ω"],1,"高阻与50 Ω并联近似50 Ω。"]],"ch6-q-all":[["为什么屏蔽室不一定能代替暗室？",["不能使用天线","仍有反射谐振","不能隔离外部电磁场","没有区别"],1,"暗室还减少内部反射。"],["自由空间近场能否仅将H乘377 Ω得到E？",["总可以","仅低频可以","一般不能","用磁探头就可以"],2,"近场阻抗取决于源和位置。"],["LISN耦合电容的主要作用？",["提高供电","阻止所有高频进入接收机","把EUT高频耦合至测量端","产生ESD"],2,"提供高频通路并阻碍工频。"],["相同峰值不同重复率，评价其加权影响用？",["准峰值","峰值","直流电压","相位"],0,"准峰值采用规定时间常数。"],["浪涌8/20 μs表示？",["开路电压","短路电流","EFT","ESD"],1,"组合波短路条件的电流波。"]]};
  Object.assign(ch6Quizzes,{"ch9-q1":[["造成强烈雷电电磁干扰的主要阶段是？",["先导放电","主放电","雷云形成"],1,"主放电电流幅值和变化率很大。"],["一般地区超过88 kA的概率？",["1%","10%","33%","50%"],1,"10的−1次方。"],["60 kV、200 pF与800 pF，开路二次侧静电感应电压？",["6 kV","12 kV","15 kV","48 kV"],1,"60×200/(200+800)=12 kV。"],["其他参数不变，雷电流变化率增大，感性耦合电压？",["减小","不变","增大"],2,"感应电压与变化率成正比。"],["接地电阻很小，雷击时能否忽略引线电压？",["能，地恒为零","能，导线无绝缘","不能，存在电感压降"],2,"Ldi/dt可能主导。"]],"ch9-q2":[["20 m避雷针，高度5 m的保护半径？",["10 m","15 m","20 m","25 m"],2,"1.5×20−2×5=20。"],["笼式避雷网主要作用？",["只有接闪","均压、屏蔽和分流","提高电位差","消除雷电"],1,"可靠网状连接实现多个功能。"],["单相负载接通而PEN断线，外壳可能？",["一定零电位","接近相线电位","一定380 V","仅极小电压"],1,"断点后经负载连至相线。"],["TN-S的N线断开，不平衡负载是否仍可能中点偏移？",["不会","会，PE不承担工作回流","外壳接地就不会"],1,"PE不替代N。"],["等电位连接核心目的？",["远方地电位恒零","阻止雷电","减小危险电位差"],2,"关注相互电位差。"]],"ch9-q3":[["GDT导通后电压下降原因？",["电容增大","低阻放电通道","雷电流消失","源电压必为零"],1,"维持放电电压低于起弧电压。"],["α=0.02，电流增100倍，电压变为？",["1.096倍","2倍","10倍","100倍"],0,"100^0.02≈1.096。"],["MOV静态50 Ω，α=0.02，动态电阻？",["0.02 Ω","1 Ω","25 Ω","50 Ω"],1,"αR=1 Ω。"],["TVS击穿6.5 V，钳位10 V，指定峰值电流下用哪个估计端压？",["6.5 V","10 V","0 V","正常电源"],1,"规定冲击电流下用钳位电压。"],["不同钳位电压MOV和TVS直接并联风险？",["都不导通","MOV必先烧毁","TVS优先导通且过载","电阻相等"],2,"级间需协调。"]],"ch9-q4":[["第一级保护的主要任务？",["精确芯片稳压","泄放大浪涌电流","提高供电电压","消除所有高频"],1,"入口级重通流。"],["级间串联L主要作用？",["消耗全部能量","提高工频","滤波和解耦","消除电容"],2,"理想电感储能且阻碍电流突变。"],["高速端口为何关注寄生电容？",["越大越好","高频容抗低可能影响信号","改变直流极性","仅影响50 Hz"],1,"容抗与频率、电容成反比。"],["两线对地浪涌均+800 V，属于？",["纯差模","纯共模","无干扰","差模1600 V"],1,"两线间差值为零。"],["残压800 V、0.5 μH、4 kA/μs，设备端估算？",["800 V","1000 V","2000 V","2800 V"],3,"800+2000=2800 V。"]],"ch9-all":[["造成强烈雷电电磁干扰的主要放电阶段是？",["雷云形成","先导放电","主放电","电荷缓慢积累"],2,"主放电具有很大的峰值及变化率。"],["变压器冲击初始阶段静电感应电压主要取决于？",["工频变比","绕组间及对地电容","额定功率","铁芯磁导率"],1,"电容分压。"],["典型电压开关型浪涌器件？",["压敏电阻","TVS","气体放电管","线性电阻"],2,"GDT起弧后电压显著下降。"],["MOV模型U=CI^α，α越小意味着？",["限压特性更明显","电压变化剧烈","电流固定","容量无限"],0,"同样电流比例引起更小电压比例。"],["TN-S正确说法？",["N和PE随意重连","PE正常回流","PE断开设备必停","N断开仍可能过压"],3,"N断线可能导致中性点偏移。"]]});
  const mountCh6Quiz=body=>body.querySelectorAll('[data-ch6-quiz]').forEach(host=>{
    const slot=host.querySelector('.ch6-quiz-ui'),qs=ch6Quizzes[host.dataset.ch6Quiz];if(!slot||!qs||slot.dataset.mounted)return;slot.dataset.mounted='1';
    const selected=new Map(),fields=[],result=document.createElement('p');result.className='emc-lab-result';result.setAttribute('role','status');
    const submit=document.createElement('button'),reset=document.createElement('button');submit.type=reset.type='button';submit.textContent='提交并批改';reset.textContent='重新作答';submit.disabled=true;reset.hidden=true;
    qs.forEach((q,i)=>{const field=document.createElement('fieldset'),legend=document.createElement('legend'),feedback=document.createElement('p');field.style.margin='1em 0';legend.textContent=(i+1)+'. '+q[0];field.append(legend);feedback.hidden=true;feedback.setAttribute('aria-live','polite');
      q[1].forEach((option,j)=>{const label=document.createElement('label'),input=document.createElement('input');input.type='radio';input.name=host.dataset.ch6Quiz+'-'+i;input.value=String(j);label.style.display='block';label.style.padding='.4em';label.append(input,document.createTextNode(' '+String.fromCharCode(65+j)+'. '+option));field.append(label);input.addEventListener('change',()=>{selected.set(i,j);submit.disabled=selected.size!==qs.length;});});field.append(feedback);slot.append(field);fields.push({field,feedback});});
    submit.addEventListener('click',()=>{let correct=0;qs.forEach((q,i)=>{const ok=selected.get(i)===q[2];correct+=Number(ok);fields[i].feedback.hidden=false;fields[i].feedback.textContent=(ok?'✓ 正确':'✗ 错误')+'；正确答案 '+String.fromCharCode(65+q[2])+'。'+q[3];fields[i].field.disabled=true;});result.textContent='答对 '+correct+'/'+qs.length+' 题'+(host.dataset.ch6Quiz==='ch6-q-all'?'；客观题 '+correct*5+'/25 分':host.dataset.ch6Quiz==='ch9-all'?'；客观题 '+correct*4+'/20 分':host.dataset.ch6Quiz.startsWith('ch9-')?'；得分 '+correct*20+'/100 分':'');submit.hidden=true;reset.hidden=false;});
    reset.addEventListener('click',()=>{selected.clear();fields.forEach(({field,feedback})=>{field.disabled=false;field.querySelectorAll('input').forEach(x=>x.checked=false);feedback.hidden=true;});result.textContent='';submit.hidden=false;submit.disabled=true;reset.hidden=true;});
    slot.append(result,submit,reset);
  });


  const mountCh9Exam=body=>{
    const copy=body.querySelector('[data-ch9-copy]');if(!copy||copy.dataset.bound)return;copy.dataset.bound='1';
    const fields=Array.from(body.querySelectorAll('[data-ch9-written]')),host=body.querySelector('[data-ch6-quiz="ch9-all"]'),status=body.querySelector('[data-ch9-status]'),key='ln.emc.ch9.exam.v1';
    let stored={};try{stored=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch(_){}
    fields.forEach(f=>{f.value=stored[f.dataset.ch9Written]||'';f.addEventListener('input',()=>{stored[f.dataset.ch9Written]=f.value;try{localStorage.setItem(key,JSON.stringify(stored));}catch(_){}});});
    copy.addEventListener('click',async()=>{const choices=Array.from({length:5},(_,i)=>{const v=host?.querySelector('input[name="ch9-all-'+i+'"]:checked');return (i+1)+'题：'+(v?String.fromCharCode(65+Number(v.value)):'未作答');});
      const message='请严格批改第九章综合测试，满分100分，逐题核对计算过程、概念及适用条件，标明错误并原位修正。我的答案：\n'+choices.concat(fields.map(f=>f.dataset.ch9Written+'题：'+(f.value.trim()||'未作答'))).join('\n');
      try{await navigator.clipboard.writeText(message);status.textContent='答卷已复制。可粘贴到对话中批改。';}catch(_){const area=document.createElement('textarea');area.value=message;status.replaceChildren(area);area.select();}});
  };

  const mount = (body) => {
    mountCh6Quiz(body);
    mountCh9Exam(body);
    if(window.katex?.render) body.querySelectorAll('[data-emc-tex]').forEach(el=>{try{window.katex.render(el.dataset.emcTex,el,{throwOnError:true,trust:false,output:'htmlAndMathml'});}catch(_){/* readable fallback remains */}});
    body.querySelectorAll('[data-emc-lab]').forEach(host => {
      if(host.dataset.emcMounted==='yes')return;
      const config=specs[host.dataset.emcLab];if(!config)return;
      host.dataset.emcMounted='yes';
      const ui=document.createElement('div');ui.className='emc-lab-ui';
      const controls=document.createElement('div');controls.className='emc-lab-inputs';
      const fields=config.inputs.map(field);fields.forEach(f=>controls.append(f.label));
      const result=document.createElement('p');result.className='emc-lab-result';result.setAttribute('role','status');result.setAttribute('aria-live','polite');
      const plotSlot=document.createElement('div');
      ui.append(controls,result,plotSlot);
      host.querySelector('.emc-lab-fallback')?.replaceWith(ui);
      const update=()=>{
        const values={};
        for(const f of fields){values[f.key]=f.read();f.refresh();}
        const state=config.run(values);
        result.textContent=state.text;
        plotSlot.replaceChildren(state.plot);
      };
      fields.forEach(f=>f.bind(update));
      update();
    });
  };
  window.LN_MOUNT_EMC_LABS=mount;
})();
