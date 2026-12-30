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
      return {key:spec.key,label,read:()=>value,bind:fn=>{notify=fn;},refresh:render,reset:()=>{value=spec.value;render();}};
    }
    const label = document.createElement('label'); label.className='emc-lab-field';
    const name=document.createElement('span'); name.textContent=spec.title;
    const input=document.createElement('input'); input.type='range'; input.min=spec.min; input.max=spec.max; input.step=spec.step; input.value=spec.value; input.setAttribute('aria-label',spec.title);
    const output=document.createElement('output'); output.textContent='';
    label.append(name,input,output);
    return {key:spec.key,label,read:()=>Number(input.value),bind:fn=>input.addEventListener('input',fn),refresh:()=>{output.textContent=(spec.format||fmt)(Number(input.value));},reset:()=>{input.value=spec.value;}};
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
    'ch9-bond':{inputs:[c9m('m','接地连接',['独立接地','理想等电位'])],run:p=>({text:p.m?'理想共同电位下相对差值0；实际共同电位由全网决定。':'A=10 kV、B=2 kV，相差8 kV。',plot:c6Plot('等电位连接',c6box(50,50,130,65,p.m?'A 共同电位':'A 10 kV')+c6box(440,50,130,65,p.m?'B 共同电位':'B 2 kV')+c6line('M180 82 H440',p.m?'#0d9488':'#d97706',3)+c9text(310,65,p.m?'差0 kV':'差8 kV')+(p.m?c6line('M115 115 V175 H505 V115','#0d9488',5):c6line('M115 115 V175 M505 115 V175')) )})},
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

  // Chapter 8: original lesson controls, independent of existing lab IDs.
  const c8n=(key,title,min,max,step,value,unit)=>({key,title,min,max,step,value,format:v=>fmt(v)+' '+unit});
  const c8m=(key,title,options,value)=>({key,title,options,value});
  const c8svg=(title,markup)=>{const d=document.createElement('div');d.className='emc-lab-plot';d.innerHTML='<svg role="img" aria-label="'+title+'" viewBox="0 0 480 205" xmlns="http://www.w3.org/2000/svg"><title>'+title+'</title><g stroke="currentColor" stroke-width="2" fill="none">'+markup+'</g></svg>';return d;};
  const c8t=(x,y,s)=>'<text x="'+x+'" y="'+y+'" fill="currentColor" stroke="none" font-size="13" text-anchor="middle">'+s+'</text>';
  const c8box=(x,y,w,h,s,color)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" stroke="'+color+'" fill="'+color+'" fill-opacity=".12"/>'+c8t(x+w/2,y+h/2+4,s);
  const c8path=(d,color='#0d9488',extra='')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="2.7" fill="none" '+extra+'/>';
  const c8arrow=(x,y,dir,color)=>c8path('M'+(x-dir*8)+' '+(y-5)+' L'+x+' '+y+' L'+(x-dir*8)+' '+(y+5),color);
  const c8loop=(large,split=false)=>{const y=large?165:83;return c8box(12,39,85,58,'驱动源','#3b82f6')+c8box(383,39,85,58,'负载','#3b82f6')+'<rect x="97" y="54" width="286" height="'+(y-54)+'" fill="'+(large?'#d97706':'#0d9488')+'" fill-opacity=".12" stroke="none"/>'+c8path('M97 54 H383','#3b82f6')+c8arrow(249,54,1,'#3b82f6')+c8path('M425 97 V'+y+' H54 V97',large?'#d97706':'#0d9488')+c8arrow(235,y,-1,large?'#d97706':'#0d9488')+(split?c8path('M240 65 V145','#d97706','stroke-dasharray="4 3"'):'')+c8t(240,28,'信号路径')+c8t(240,190,large?'回流绕行 / 大环路':'局部回流 / 小环路');};
  const c8plot=(title,series,xLabels,yLabel)=>{const d=document.createElement('div');d.className='emc-lab-plot';const all=series.flatMap(s=>s.values).filter(Number.isFinite);let lo=Math.min(...all),hi=Math.max(...all);if(lo===hi)hi=lo+1;const X=i=>50+400*i/(series[0].values.length-1),Y=v=>145-115*(v-lo)/(hi-lo);d.innerHTML='<svg role="img" aria-label="'+title+'" viewBox="0 0 480 205"><title>'+title+'</title><path d="M50 30 V145 H450" fill="none" stroke="currentColor"/>'+[0,1,2,3,4].map(i=>{const y=30+i*115/4;return '<path d="M50 '+y+' H450" stroke="currentColor" opacity=".12"/>'+c8t(23,y+4,fmt(hi-i*(hi-lo)/4));}).join('')+series.map((s,k)=>'<polyline fill="none" stroke="'+s.color+'" stroke-width="2.5" points="'+s.values.map((v,i)=>X(i)+','+Y(v)).join(' ')+'"/><text x="'+(80+k*145)+'" y="194" fill="'+s.color+'" font-size="12">'+s.name+'</text>').join('')+xLabels.map((s,i)=>c8t(50+i*400/(xLabels.length-1),164,s)).join('')+c8t(240,17,yLabel)+'</svg>';return d;};
  const c8graph=(title,text,values,unit,x)=>({text,plot:makePlot(title,values,unit,x)});
  Object.assign(specs,{
    'ch8-inductor':{inputs:[c8n('l','电感量',1,100,1,10,'μH'),c8n('c','寄生电容',1,100,1,10,'pF'),c8n('r','等效电阻',1,50,1,5,'Ω')],run:p=>{const L=p.l*1e-6,C=p.c*1e-12,R=p.r,f0=1/(2*Math.PI*Math.sqrt(L*C)),w=Array.from({length:321},(_,i)=>2*Math.PI*10**(4+i/64));return {text:'低损耗近似 f₀='+fmt(f0/1e6)+' MHz。图为对数阻抗；峰值附近呈并联谐振。',plot:c8plot('电感阻抗频响',[{name:'实际电感',color:'#3b82f6',values:w.map(x=>Math.log10(Math.hypot(R,x*L)/Math.hypot(1-x*x*L*C,x*R*C)))},{name:'理想电感',color:'#64748b',values:w.map(x=>Math.log10(x*L))}],['10k','100k','1M','10M','100M','1G'],'log₁₀(|Z|/Ω)')};}},
    'ch8-cm':{inputs:[c8m('mode','模式',['差模电流','共模电流'],1),c8n('i','每线电流',0,10,1,3,'mA')],run:p=>{const cm=p.mode===1;return {text:'i₁='+p.i+' mA，i₂='+(cm?p.i:-p.i)+' mA；合成磁动势/N='+(cm?2*p.i:0)+' mA。'+(cm?'磁通叠加，LCM=L+M。':'磁通抵消，LDM=L−M。'),plot:c8svg('磁动势叠加','<circle cx="240" cy="100" r="60" stroke="#64748b" stroke-width="22" opacity=".35"/>'+c8path('M15 55 H465','#3b82f6')+c8path('M15 145 H465','#3b82f6')+c8arrow(130,55,1,'#3b82f6')+c8arrow(cm?130:95,145,cm?1:-1,'#3b82f6')+(cm?'<circle cx="240" cy="100" r="60" stroke="#d97706" stroke-width="4" stroke-dasharray="9 4"/>':c8path('M240 40 A60 60 0 0 1 300 100 M240 44 A56 56 0 0 0 184 100','#d97706','stroke-dasharray="5 4"'))+c8t(240,104,cm?'Φ₁+Φ₂':'Φ≈0')+c8t(95,43,'i₁='+p.i+' mA')+c8t(95,164,'i₂='+(cm?p.i:-p.i)+' mA'))};}},
    'ch8-relay':{inputs:[c8m('protect','保护',['无续流二极管','有续流二极管'],1),c8m('on','开关',['关断','导通'],0)],run:p=>{const on=p.on===1,d=p.protect===1,color=on||d?'#0d9488':'#dc2626';return {text:on?'正常励磁；如有续流管则反向截止。':d?'关断瞬间二极管正向导通，线圈电流沿原方向继续。':'无受控续流路径，寄生电容充电或开关雪崩可能造成尖峰。',plot:c8svg('继电器续流电路',c8path('M160 20 V45 q25 8 0 16 q25 8 0 16 q25 8 0 16 q25 8 0 16 V120 V133','#64748b')+c8path('M160 159 V179 H143 M143 185 H177 M150 191 H170','#64748b')+c8path(on?'M160 133 V159':'M160 159 L142 139',color)+c8t(160,13,'VCC')+c8t(210,88,'线圈 L')+c8t(212,151,'开关')+(d?c8path('M160 20 H90 V62 M90 83 V120 H160','#64748b')+'<path d="M79 62 H101 M79 83 L101 83 L90 62 Z" stroke="currentColor"/>'+c8t(69,76,'D'): '')+(on?c8path('M175 35 V116',color)+c8path('M170 108 L175 116 L180 108',color):d?c8path('M160 28 V110 H76 V29 H151',color,'stroke-dasharray="5 3"')+c8path('M71 40 L76 29 L81 40',color):c8path('M161 122 L182 112 L172 103 L192 90',color))+c8t(340,97,on?'正常电流':d?'局部续流':'瞬态过电压'))};}},
    'ch8-clamp':{inputs:[c8n('v','线圈反向钳位',.5,30,.1,.7,'V')],run:p=>{const td=10/p.v;return c8graph('忽略线圈电阻，恒压钳位','释放时间 '+fmt(td)+' ms；储能0.5 mJ。',Array.from({length:201},(_,i)=>Math.max(0,100*(1-i/10/td))),'i (mA)','0 → 20 ms');}},
    'ch8-pin':{inputs:[c8n('l','寄生电感',1,20,1,5,'nH'),c8n('i','电流变化量',10,200,10,100,'mA'),c8n('t','电流变化时间',.5,10,.5,1,'ns')],run:p=>{const v=p.l*p.i/p.t/1000;return c8graph('固定L和ΔI时压降随边沿时间变化','ΔU='+fmt(v)+' V，占3.3 V的 '+fmt(v/3.3*100)+'%；仅给定电流斜率近似，过大时实际波形受网络限制。',Array.from({length:100},(_,i)=>p.l*p.i/(.5+i*9.5/99)/1000),'V','0.5 → 10 ns');}},
    'ch8-near':{inputs:[c8m('mode','去耦布局',['就近去耦','远距离去耦'],0)],run:p=>{const x=p.mode?60:330;return {text:p.mode?'较长连接提高环路电感。':'靠近电源和地引脚，减小局部环路。',plot:c8svg('去耦回路',c8box(385,60,80,65,'MCU','#3b82f6')+c8path('M15 40 H425 V60 M425 125 V155 H15','#64748b')+c8path('M'+x+' 40 V87 M'+(x-13)+' 87 H'+(x+13)+' M'+(x-13)+' 102 H'+(x+13)+' M'+x+' 102 V155','#0d9488')+c8path('M'+x+' 40 H425 V60 M425 125 V155 H'+x,'#0d9488','stroke-dasharray="6 3"')+c8t(x,75,'C')+c8t(240,185,'局部瞬态供电闭合回路'))};}},
    'ch8-longline':{inputs:[c8n('l','走线长度',1,50,1,10,'cm'),c8n('t','上升时间',.5,10,.5,1,'ns'),c8n('v','传播速度',1.2,2.5,.1,1.5,'×10⁸ m/s')],run:p=>{const td=p.l*.1/p.v,r=td/p.t;return {text:'td='+fmt(td)+' ns；td/tr='+fmt(r*100)+'%。'+(r>.25?'超过tr/4，考虑长线。':'未超过该经验阈值。'),plot:c8svg('时延与上升时间','<rect x="40" y="65" width="'+Math.min(400,r*400)+'" height="25" fill="'+(r>.25?'#d97706':'#0d9488')+'"/><path d="M140 45 V108" stroke="#64748b" stroke-dasharray="4 3"/>'+c8t(140,35,'25%阈值')+c8t(240,135,'传播时延 / 上升时间（100%截断）'))};}},
    'ch8-reflection':{inputs:[c8n('z','负载阻抗',0,250,5,100,'Ω'),c8m('open','负载状态',['有限阻抗','开路'],0)],run:p=>{const g=p.open?1:(p.z-50)/(p.z+50);return {text:'Γ='+fmt(g)+'；反射功率 '+fmt(g*g*100)+'%；负载首次电压 '+fmt(1+g)+' V。Z₀=50 Ω，入射1 V。',plot:c8svg('入射、反射与负载电压','<path d="M30 125 H450" stroke="currentColor"/>'+[1,g,1+g].map((v,i)=>'<rect x="'+(65+145*i)+'" y="'+(125-Math.max(0,v)*45)+'" width="65" height="'+Math.max(1,Math.abs(v)*45)+'" fill="'+['#3b82f6','#d97706','#0d9488'][i]+'" stroke="none"/>'+c8t(97+145*i,v>=0?115-v*45:140-v*45,fmt(v)+' V')+c8t(97+145*i,195,['入射','反射','负载'][i])).join(''))};}},
    'ch8-parasitic':{inputs:[{...c8n('f','频率（对数）',4,9,.1,8,'Hz'),format:v=>fmt(10**v/1e6)+' MHz'},c8n('l','走线电感',1,100,1,20,'nH'),c8n('c','对地电容',.1,10,.01,1.66,'pF')],run:p=>{const w=2*Math.PI*10**p.f,L=p.l*1e-9,C=p.c*1e-12,ws=Array.from({length:101},(_,i)=>2*Math.PI*10**(4+i/20));return {text:'XL='+fmt(w*L)+' Ω；XC='+fmt(1/(w*C))+' Ω。集中参数近似，足够高频时需改用长线模型。',plot:c8plot('寄生电抗',[{name:'感抗',color:'#3b82f6',values:ws.map(x=>Math.log10(x*L))},{name:'容抗',color:'#d97706',values:ws.map(x=>Math.log10(1/(x*C)))}],['10k','100k','1M','10M','100M','1G'],'log₁₀(|X|/Ω)')};}},
    'ch8-looparea':{inputs:[c8m('mode','环路',['较大环路','较小环路'],0)],run:p=>({text:p.mode?'减小环路面积有利于降低磁偶极矩。':'较大回路面积可能增强磁场耦合及辐射。',plot:c8svg('回流环路',c8loop(!p.mode))})},
    'ch8-xtalk':{inputs:[c8n('t','边沿时间',.5,20,.5,1,'ns'),c8n('c','耦合电容',.1,5,.1,1,'pF'),c8n('m','互感',.1,10,.1,2,'nH')],run:p=>{const ic=p.c*3.3/p.t,em=p.m*.05/p.t*1000;return c8graph('固定Cm与M时感应电压随边沿时间变化','电容耦合电流 '+fmt(ic)+' mA；互感电压 '+fmt(em)+' mV。3.3 V、50 mA线性边沿，弱耦合独立估算。',Array.from({length:101},(_,i)=>p.m*.05/(.5+i*.195)*1000),'mV','0.5 → 20 ns');}},
    'ch8-layout':{inputs:[c8m('mode','布局',['不合理布局','合理布局'],1)],run:p=>{const arr=p.mode?[[20,40,'DC-DC','#d97706'],[20,130,'电机驱动','#d97706'],[185,77,'STM32','#3b82f6'],[185,18,'晶振','#3b82f6'],[350,40,'ADC','#0d9488'],[350,130,'模拟调理','#0d9488'],[185,150,'通信','#64748b']]:[[20,40,'DC-DC','#d97706'],[350,85,'电机驱动','#d97706'],[20,145,'STM32','#3b82f6'],[350,18,'晶振','#3b82f6'],[130,40,'ADC','#0d9488'],[240,85,'模拟调理','#0d9488'],[350,145,'通信','#64748b']];return {text:p.mode?'功率、数字、模拟分区，晶振靠近MCU，调理靠近ADC。':'干扰源和敏感器件混杂，晶振路径长。',plot:c8svg('工业监测板布局','<rect x="5" y="5" width="470" height="194" rx="8" opacity=".35"/>'+arr.map(a=>c8box(a[0],a[1],105,38,a[2],a[3])).join('')+(p.mode?c8path('M237 56 V77 M290 96 H320 V59 H350 M402 78 V130 M237 115 V150','#64748b'):c8path('M72 145 V98 H402 V56','#d97706','stroke-dasharray="5 4"')))};}},
    'ch8-induced':{inputs:[c8n('a','回路面积',.1,20,.1,10,'cm²'),c8n('b','磁感应强度',.1,10,.1,1,'μT'),c8n('f','磁场频率',.1,10,.1,1,'MHz')],run:p=>{const e=2*Math.PI*p.f*p.a*p.b*.1,w=200*Math.sqrt(p.a/20),h=100*Math.sqrt(p.a/20);return {text:'Em='+fmt(e)+' mV；均匀垂直正弦磁场近似。',plot:c8svg('磁场穿过回路',Array.from({length:24},(_,i)=>{const x=40+i%6*80,y=35+Math.floor(i/6)*45;return '<circle cx="'+x+'" cy="'+y+'" r="5" opacity=".45"/><path d="M'+(x-3)+' '+(y-3)+' l6 6 m-6 0 l6 -6" opacity=".45"/>';}).join('')+'<rect x="'+(240-w/2)+'" y="'+(100-h/2)+'" width="'+w+'" height="'+h+'" stroke="#d97706" stroke-width="3" fill="#d97706" fill-opacity=".12"/>'+c8t(240,104,'A='+fmt(p.a)+' cm²'))};}},
    'ch8-decap':{inputs:[c8n('c','去耦电容',10,1000,10,100,'nF'),c8n('i','瞬态电流',10,200,10,50,'mA'),c8n('t','持续时间',10,500,10,100,'ns')],run:p=>{const dv=p.i*p.t/p.c;return c8graph('理想电容放电','ΔU='+fmt(dv)+' mV；忽略ESR、ESL及外部补充电流。',Array.from({length:101},(_,i)=>dv*i/100),'压降 (mV)','0 → '+p.t+' ns');}},
    'ch8-plane':{inputs:[c8m('mode','参考面',['连续地平面','地平面存在缝隙'],0)],run:p=>({text:p.mode?'跨地缝时，回流可能绕行或经寄生电容闭合。':'回流主要集中在走线下方。',plot:c8svg('连续或割裂参考面',c8loop(!!p.mode,!!p.mode))})},
    'ch8-threew':{inputs:[c8n('w','走线宽度',.1,1,.05,.2,'mm'),c8n('d','中心距 / W',1.2,5,.1,3,'W')],run:p=>{const y=35+p.d*23;return {text:'中心距 D='+fmt(p.w*p.d)+' mm；净距 S='+fmt(p.w*(p.d-1))+' mm。'+(p.d>=3?'满足':'未满足')+'课件3W经验规则。',plot:c8svg('3W走线','<rect x="35" y="25" width="375" height="23" fill="#b77932"/><rect x="35" y="'+(y-10)+'" width="375" height="23" fill="#b77932"/><path d="M20 25 V48 M15 25 H25 M15 48 H25 M430 36.5 V'+(y+1.5)+'" stroke="currentColor"/>'+c8t(14,40,'W')+c8t(445,(36.5+y+1.5)/2,'D')+c8t(240,185,'D≥3W；S=D−W'))};}},
    'ch8-stub':{inputs:[c8n('l','开路短截线长度',.5,20,.5,5,'cm'),c8n('v','传播速度',1.2,2,.1,1.5,'×10⁸ m/s')],run:p=>{const f=p.v*2500/p.l;return c8graph('等阻抗无损主线并联开路stub：归一化频率','首个四分之一波长谐振 '+fmt(f)+' MHz；理想无损、主线两端匹配、stub与主线等Z₀。',Array.from({length:201},(_,i)=>{const x=i/100;return 2/Math.hypot(2,Math.tan(Math.PI*x/2));}),'|S₂₁|','0 → '+fmt(2*f)+' MHz');}},
    'ch8-return':{inputs:[c8n('h','走线距地高度',.05,1,.05,.2,'mm'),c8n('d','观察半宽',.1,1.5,.05,.6,'mm')],run:p=>{const fraction=2/Math.PI*Math.atan(p.d/p.h);return c8graph('理想细线、无限平面：回流电流密度','中心线 ±'+fmt(p.d)+' mm内电流占 '+fmt(fraction*100)+'%；h减小则回流更集中。',Array.from({length:201},(_,i)=>{const x=-1.7+i*3.4/200;return p.h/(Math.PI*(x*x+p.h*p.h));}),'J/I (1/mm)','−1.7 → +1.7 mm');}},
    'ch8-planecap':{inputs:[c8n('a','平面重叠面积',10,200,10,100,'cm²'),c8n('d','层间介质厚度',.05,1,.05,.1,'mm'),c8n('e','相对介电常数',2,8,.1,4.3,'')],run:p=>{const C=8.8541878128e-12*p.e*p.a*1e-4/(p.d*1e-3);return c8graph('固定面积、介电常数：层间电容随厚度变化','C='+fmt(C*1e9)+' nF；100 MHz理想容抗 '+fmt(1/(2*Math.PI*1e8*C))+' Ω。',Array.from({length:101},(_,i)=>8.8541878128e-12*p.e*p.a*1e-4/((.05+i*.0095)*1e-3)*1e9),'nF','0.05 → 1 mm');}},
    'ch8-mixed':{inputs:[c8m('mode','混合信号接地',['混杂布局','分区连续地','不当分割地'],1)],run:p=>{const split=p.mode===2,mixed=p.mode===0;return {text:mixed?'数字/模拟回路交叉，耦合风险增加。':split?'跨地缝信号的回流可能绕行。':'功能分区同时保持连续参考地。',plot:c8svg('混合信号板',(split?'<rect x="10" y="20" width="220" height="170" fill="#b77932" fill-opacity=".12"/><rect x="250" y="20" width="220" height="170" fill="#b77932" fill-opacity=".12"/><path d="M230 185 H250" stroke="#b77932" stroke-width="9"/>':'<rect x="10" y="20" width="460" height="170" fill="#b77932" fill-opacity=".12"/>')+c8box(35,35,105,40,'MCU','#3b82f6')+c8box(335,35,105,40,'ADC','#0d9488')+c8box(mixed?335:35,120,105,40,'时钟','#3b82f6')+c8box(mixed?35:335,120,105,40,'运放','#0d9488')+c8path('M140 55 H335','#3b82f6')+c8path(split?'M388 75 V185 H87 V75':mixed?'M87 75 V96 H388 V120 M388 75 V104 H87 V120':'M335 68 H140',split||mixed?'#d97706':'#0d9488','stroke-dasharray="4 3"'))};}},
    'ch8-groundfix':{inputs:[c8m('mode','接地方案',['原始错误设计','增加短接地线'],0)],run:p=>({text:p.mode?'增加短地线，局部回流面积减小；课件案例谐波辐射下降15～20 dB。':'原始长地线，2 MHz时钟谐波可能辐射。',plot:c8svg('68HC11至74HC00：接地改进',c8loop(!p.mode)+c8t(54,112,'68HC11')+c8t(425,112,'74HC00')+c8t(240,42,'2 MHz 时钟')+(p.mode?c8path('M425 97 V165 H54 V97','#64748b','stroke-dasharray="4 3"'):''))})}
  });
  Object.assign(ch6Quizzes,{"ch8-q1":[["标称电阻在高频下不再是纯电阻，原因？",["寄生电感及电容","电阻消失","频率恒定"],0,"结构引入寄生参数。"],["课件的实际电阻模型？",["R、L、C全部串联","R与Cp并联再串联Lp","R、L、C全部并联"],1,"先并联R与Cp再串联Lp。"],["高频电阻选型应重点检查什么？",["仅标称阻值","工作频段复阻抗与封装","只看颜色"],1,"实际频响随结构改变。"],["为什么反馈电阻靠近有源器件？",["增大走线电感","缩短寄生路径","消除所有噪声"],1,"缩短走线可减小寄生。"],["线绕电阻用于高频反馈时需注意？",["可能有较大寄生电感","没有电感","只有光耦合"],0,"绕组结构会产生电感。"]],"ch8-q2":[["实际电容在自谐振频率处，其阻抗主要由什么决定？",["电容量 C","寄生电感 L","ESR","电源电压"],2,"串联谐振时感抗和容抗抵消。"],["某电容的工作频率远高于自谐振频率，此时主要表现为什么？",["纯电阻","电感","理想电容","开路"],1,"ESL占主导。"],["其他条件相同，减小电容寄生电感的结果？",["降低自谐振频率","提高自谐振频率","ESR必然增大","容量增大"],1,"f₀与L平方根成反比。"],["为什么大电解与小陶瓷并联？",["增加直流电压","扩大有效滤波频率范围","消除所有寄生","容量相等"],1,"不同阻抗频响互补。"],["为什么去耦电容要靠近IC电源引脚？",["增加PCB面积","减小连接线路寄生电感","提高标称容量","增加电源内阻"],1,"缩短高频供电回路。"],["电容在目标频率已经明显呈感性，应优先考虑？",["继续增大容量","检查并减小ESL，重新选型","增加引线","忽略自谐振"],1,"使目标频段处于有效低阻抗范围。"]],"ch8-q3":[["实际电感超过自谐振频率后主要表现？",["电阻性","电感性","电容性","理想开路"],2,"寄生电容占主导。"],["寄生电容增为4倍，其他条件不变，近似自谐振频率？",["4倍","2倍","1/2","1/4"],2,"f₀∝1/√Cp。"],["为什么闭环电感通常更有利于EMC？",["没有铜耗","磁通集中在磁芯，漏磁较小","不会饱和","没有寄生电容"],1,"降低磁场耦合。"],["磁珠标称600 Ω@100 MHz表示？",["直流电阻600 Ω","100 MHz阻抗约600 Ω","所有频率感抗600 Ω","最大电流600 A"],1,"指定频率的阻抗模。"],["共模扼流圈每绕组100 μH，互感98 μH，单绕组共模、差模等效电感？",["100、98 μH","2、198 μH","198、2 μH","200、0 μH"],2,"L+M=198，L−M=2。"]],"ch8-q4":[["感性负载突然断电产生瞬态过电压的直接原因？",["电流变化率很大","电感量变零","电源频率降低","线圈电阻消失"],0,"u=Ldi/dt。"],["继电器正常通电时并联续流管状态？",["反向截止","正向导通","反向击穿","振荡"],0,"正常反偏，关断后正向导通。"],["安装续流二极管后磁场能量主要如何释放？",["消失","线圈及二极管损耗转化为热","全部机械能","全部返回电源"],1,"局部回路耗散。"],["提高允许的反向钳位电压通常怎样影响电流？",["衰减变慢","电感必然增大","衰减加快","初始储能增大"],2,"增加反向电压提高下降率。"],["TVS钳位电压是否与脉冲电流无关？",["完全无关","有关且有允许功率限制","只由外部电阻决定","恒为零"],1,"非理想伏安特性及额定能量限制。"]],"ch8-q5":[["其他条件相同，从减小引脚寄生电感角度应选？",["长引脚直插","短引脚贴片","最长引脚"],1,"较短路径通常减小电感。"],["5 nH路径，1 ns增加100 mA，压降？",["0.005 V","0.05 V","0.5 V","5 V"],2,"LΔI/Δt=0.5 V。"],["多个逻辑门共地引脚导致地弹，本质？",["静电感应","共阻抗耦合","光耦合","纯电容耦合"],1,"公共阻抗产生电位差。"],["多个电源和地引脚的EMC意义？",["增加引脚电感","降低供电与回流阻抗","增加辐射"],1,"合理分布可降低阻抗。"],["去耦电容靠近芯片的主要目的？",["改变标称容量","减小高频回路寄生电感","提高工作频率"],1,"缩短完整供电回路。"]],"ch8-q6":[["按PPT，何时考虑传输线效应？",["线长超过λ/20或延迟超过tr/4","仅超过1 GHz","仅直流电阻大","任何导线都必须"],0,"两判据为或。"],["50 Ω线接100 Ω负载，Γ？",["−1/3","0","1/3","1/2"],2,"(100−50)/(100+50)。"],["理想无损线负载开路，Γ？",["−1","0","0.5","+1"],3,"ZL趋于无穷。"],["Z₀=50 Ω、Zs=20 Ω，源端串联电阻？",["20 Ω","30 Ω","50 Ω","70 Ω"],1,"Rs=Z₀−Zs。"],["RC端接相比并联端接的优点？",["所有频率完全匹配","无需考虑线阻抗","减少稳态直流功耗","消除一切寄生"],2,"电容隔直。"],["二极管端接主要作用？",["始终令ZL=Z₀","限制过冲下冲","提高速度","消除分布电容"],1,"非线性钳位。"]],"ch8-q7":[["PCB走线寄生参数包括？",["只有电阻","只有电感和电容","R、L、C和线间耦合","只有互感"],2,"实际走线及空间耦合均非理想。"],["20 nH在100 MHz的感抗？",["0.126 Ω","1.257 Ω","12.57 Ω","125.7 Ω"],2,"2πfL。"],["数字和模拟电路共享非理想接地走线，主要耦合？",["共阻抗","光","仅辐射","静电积累"],0,"公共阻抗产生干扰电压。"],["电压上升时间变1/5，其他不变，弱容性耦合电流？",["1/5","不变","5倍","25倍"],2,"ic≈CmΔu/Δt。"],["减小PCB小环路辐射的措施？",["增大回流间距","减小环路面积","增加线长","增大互感"],1,"m=IA。"],["关于串扰正确的是？",["只由电容产生","与边沿无关","可由电容、互感共同产生","只发生在不同板间"],2,"串扰为耦合结果。"]],"ch8-q8":[["为什么PCB不是越小越好？",["电阻率增大","过小可能散热困难、耦合增加","所有走线电感必增","与EMC无关"],1,"尺寸为多目标优化。"],["开关电源与微弱信号放大器如何布局？",["紧靠","保持适当距离并优化回流","任意","共用窄地线"],1,"干扰源与敏感电路隔离。"],["数字模拟功能分区是否必须切地平面？",["必须","不可用地平面","不一定，应结合回流","必须两个电源"],2,"功能分区不等于地分割。"],["均匀垂直交变磁场，面积变1/4，感应电压？",["4倍","1/2","不变","1/4"],3,"Em=2πfABm。"],["哪种布局最符合EMC？",["晶振远离MCU","相关器件靠近、干扰敏感隔离、小环路","随机布局","地线绕整板"],1,"综合控制路径。"]],"ch8-q9":[["两等宽走线W=0.2 mm，按3W最小中心距及净间距？",["0.4、0.2 mm","0.6、0.4 mm","0.6、0.6 mm","0.8、0.6 mm"],1,"D≥3W，S≥2W。"],["高速信号跨地缝主要问题？",["降低全部寄生","提高速度","回流绕行，阻抗及辐射风险增加","消除反射"],2,"参考面不连续。"],["无损开路短截线l=λ/4时输入阻抗？",["0","无穷大","Z₀","2Z₀"],0,"−jZ₀cot(π/2)=0。"],["去耦电容靠近电源和地引脚为了？",["增加标称容量","降低高频回路阻抗和面积","增加回流距离","提高电压"],1,"减少寄生电感。"],["45°转角与地平面哪项正确？",["45°后无需考虑回流","90°一定严重辐射","减小线宽必消除反射","阻抗连续与回流通常比单纯45°更重要"],3,"关注主要机制。"],["高速线附近悬空护线如何处理？",["必然屏蔽","检查耦合谐振并按需连低阻抗参考地","尽量延长","任意切割下方地"],1,"悬空可能引入耦合。"]],"ch8-q10":[["两个GND位置任何情况下等电位？",["一定","不一定，地线有阻抗","只有直流不同","只取决于电源电压"],1,"地线R与L产生电位差。"],["连续地平面高频微带回流主要集中在哪？",["最远边缘","完全均匀","信号线下方附近","与位置无关"],2,"回路电感较小。"],["平行板距离变1/4，电容量？",["1/4","不变","2倍","4倍"],3,"C=εA/d。"],["平面分布电容为什么有高频价值？",["局部路径短、电感小","无限电流","无任何寄生","完全代替分立电容"],0,"补充局部高频去耦。"],["数字模拟已分区，参考地如何处理？",["无条件切割","所有信号跨缝","按回流和系统要求，避免不必要分割","取消地"],2,"功能分区不等于地分割。"],["芯片间信号线短但回流绕整板，优先优化？",["增加频率","缩短回流、减小环路面积","全换电解","增加地电阻"],1,"控制完整闭环。"]]});

  Object.assign(ch6Quizzes,{"ch9-q1":[["造成强烈雷电电磁干扰的主要阶段是？",["先导放电","主放电","雷云形成"],1,"主放电电流幅值和变化率很大。"],["一般地区超过88 kA的概率？",["1%","10%","33%","50%"],1,"10的−1次方。"],["60 kV、200 pF与800 pF，开路二次侧静电感应电压？",["6 kV","12 kV","15 kV","48 kV"],1,"60×200/(200+800)=12 kV。"],["其他参数不变，雷电流变化率增大，感性耦合电压？",["减小","不变","增大"],2,"感应电压与变化率成正比。"],["接地电阻很小，雷击时能否忽略引线电压？",["能，地恒为零","能，导线无绝缘","不能，存在电感压降"],2,"Ldi/dt可能主导。"]],"ch9-q2":[["20 m避雷针，高度5 m的保护半径？",["10 m","15 m","20 m","25 m"],2,"1.5×20−2×5=20。"],["笼式避雷网主要作用？",["只有接闪","均压、屏蔽和分流","提高电位差","消除雷电"],1,"可靠网状连接实现多个功能。"],["单相负载接通而PEN断线，外壳可能？",["一定零电位","接近相线电位","一定380 V","仅极小电压"],1,"断点后经负载连至相线。"],["TN-S的N线断开，不平衡负载是否仍可能中点偏移？",["不会","会，PE不承担工作回流","外壳接地就不会"],1,"PE不替代N。"],["等电位连接核心目的？",["远方地电位恒零","阻止雷电","减小危险电位差"],2,"关注相互电位差。"]],"ch9-q3":[["GDT导通后电压下降原因？",["电容增大","低阻放电通道","雷电流消失","源电压必为零"],1,"维持放电电压低于起弧电压。"],["α=0.02，电流增100倍，电压变为？",["1.096倍","2倍","10倍","100倍"],0,"100^0.02≈1.096。"],["MOV静态50 Ω，α=0.02，动态电阻？",["0.02 Ω","1 Ω","25 Ω","50 Ω"],1,"αR=1 Ω。"],["TVS击穿6.5 V，钳位10 V，指定峰值电流下用哪个估计端压？",["6.5 V","10 V","0 V","正常电源"],1,"规定冲击电流下用钳位电压。"],["不同钳位电压MOV和TVS直接并联风险？",["都不导通","MOV必先烧毁","TVS优先导通且过载","电阻相等"],2,"级间需协调。"]],"ch9-q4":[["第一级保护的主要任务？",["精确芯片稳压","泄放大浪涌电流","提高供电电压","消除所有高频"],1,"入口级重通流。"],["级间串联L主要作用？",["消耗全部能量","提高工频","滤波和解耦","消除电容"],2,"理想电感储能且阻碍电流突变。"],["高速端口为何关注寄生电容？",["越大越好","高频容抗低可能影响信号","改变直流极性","仅影响50 Hz"],1,"容抗与频率、电容成反比。"],["两线对地浪涌均+800 V，属于？",["纯差模","纯共模","无干扰","差模1600 V"],1,"两线间差值为零。"],["残压800 V、0.5 μH、4 kA/μs，设备端估算？",["800 V","1000 V","2000 V","2800 V"],3,"800+2000=2800 V。"]],"ch9-all":[["造成强烈雷电电磁干扰的主要放电阶段是？",["雷云形成","先导放电","主放电","电荷缓慢积累"],2,"主放电具有很大的峰值及变化率。"],["变压器冲击初始阶段静电感应电压主要取决于？",["工频变比","绕组间及对地电容","额定功率","铁芯磁导率"],1,"电容分压。"],["典型电压开关型浪涌器件？",["压敏电阻","TVS","气体放电管","线性电阻"],2,"GDT起弧后电压显著下降。"],["MOV模型U=CI^α，α越小意味着？",["限压特性更明显","电压变化剧烈","电流固定","容量无限"],0,"同样电流比例引起更小电压比例。"],["TN-S正确说法？",["N和PE随意重连","PE正常回流","PE断开设备必停","N断开仍可能过压"],3,"N断线可能导致中性点偏移。"]]});

  // Chapter 10 classroom models. Reuse keyboard-accessible segmented choices.
  const ch10plot=(title,series,xlabel,ylabel)=>{const el=document.createElement('div');el.className='emc-lab-plot';const all=series.flatMap(s=>s[1]),lo=Math.min(0,...all),hi=Math.max(0,...all),span=hi-lo||1;const y=v=>20+145*(hi-v)/span;const paths=series.map((s,j)=>'<polyline fill="none" stroke="'+['#3276d9','#b97812','#16834a','#d64a3a'][j]+'" stroke-width="2.5" points="'+s[1].map((v,i)=>(55+630*i/(s[1].length-1)).toFixed(1)+','+y(v).toFixed(1)).join(' ')+'"/>').join('');const legends=series.map((s,j)=>'<text x="'+(60+j*160)+'" y="209" fill="'+['#3276d9','#b97812','#16834a','#d64a3a'][j]+'" font-size="14">'+s[0]+'</text>').join('');el.innerHTML='<svg viewBox="0 0 710 225" role="img" aria-label="'+title+'"><title>'+title+'</title><path d="M55 20 V165 H685 M55 '+y(0)+' H685" fill="none" stroke="currentColor" opacity=".5"/><text x="5" y="22" fill="currentColor" font-size="13">'+fmt(hi)+'</text><text x="5" y="165" fill="currentColor" font-size="13">'+fmt(lo)+'</text>'+paths+'<text x="55" y="183" fill="currentColor" font-size="14">'+xlabel+'</text><text x="685" y="183" fill="currentColor" text-anchor="end" font-size="14">'+ylabel+'</text>'+legends+'</svg>';return el;};
  const ch10range=(k,t,min,max,step,v,u)=>fieldSpec(k,t,min,max,step,v,u);
  const ch10mode=(k,t,o,v=0)=>modeSpec(k,t,o,v);
  const ch10wave=fn=>Array.from({length:241},(_,i)=>fn(i/240));
  Object.assign(specs,{
  'ch10-harmonic':{inputs:[ch10mode('n','谐波次数',['3次','5次','7次']),ch10range('a','谐波相对幅值',0,50,1,30,'%'),ch10mode('phase','初相位',['0°','90°','180°'])],run:p=>{const n=[3,5,7][p.n],a=p.a/100,ph=p.phase*Math.PI/2,b=t=>Math.sin(4*Math.PI*t),h=t=>a*Math.sin(4*Math.PI*n*t+ph);return {text:'THD='+fmt(p.a)+'%；合成有效值（基波峰值=1）='+fmt(Math.sqrt((1+a*a)/2)),plot:ch10plot('基波与谐波叠加',[['50 Hz基波',ch10wave(b)],[n*50+' Hz谐波',ch10wave(h)],['合成波形',ch10wave(t=>b(t)+h(t))]],'0 → 40 ms','归一化幅值')}}},
  'ch10-pulse':{inputs:[ch10mode('p','脉动数',['6脉动','12脉动','24脉动'])],run:p=>{const n=[6,12,24][p.p];const el=document.createElement('div');el.className='emc-lab-plot';let bars='';for(let h=2;h<=49;h++)if((h+1)%n===0||(h-1)%n===0){const x=45+(h-2)*13,y=165-100/h*6;bars+='<rect x="'+x+'" y="'+y+'" width="8" height="'+(165-y)+'" fill="var(--accent)"/><text x="'+(x+4)+'" y="'+(y-5)+'" text-anchor="middle" fill="currentColor" font-size="12">'+h+'</text>';}el.innerHTML='<svg viewBox="0 0 710 200" role="img" aria-label="特征谐波谱"><path d="M40 20V165H690" fill="none" stroke="currentColor"/>'+bars+'<text x="42" y="188" fill="currentColor">2 → 49 次；理想 1/n 幅值</text></svg>';return {text:'最低交流特征谐波 '+(n-1)+'次；相对基波 '+fmt(100/(n-1))+'%；直流最低纹波 '+n+'次。',plot:el}}},
  'ch10-tune':{inputs:[ch10range('l','电感',.5,15,.05,4.05,' mH'),ch10range('c','电容',20,200,5,100,' μF'),ch10mode('target','调谐目标',['手动','3次','5次','7次','11次'])],run:p=>{const c=p.c*1e-6,l=p.target?1/(4*Math.PI*Math.PI*([0,3,5,7,11][p.target]*50)**2*c):p.l*1e-3,fr=1/(2*Math.PI*Math.sqrt(l*c)),z=f=>Math.hypot(.5,2*Math.PI*f*l-1/(2*Math.PI*f*c));return {text:'实际计算 L='+fmt(l*1000)+' mH；谐振 '+fmt(fr)+' Hz；'+fmt(fr/50)+' 次。目标模式按C计算L，手动模式使用滑块L。',plot:makePlot('串联LC阻抗模',ch10wave(t=>z(50+650*t)),'|Z| Ω','50 → 700 Hz')}}},
  'ch10-ground':{inputs:[ch10range('rho','土壤电阻率',10,500,10,100,' Ω·m'),ch10range('i','入地电流',10,1000,10,100,' A'),ch10range('r0','电极半径',.2,2,.1,1,' m'),ch10range('d','距电极边缘的径向距离',0,8,.1,1,' m'),ch10range('s','跨距',.2,1.2,.1,.8,' m')],run:p=>{const u=r=>p.rho*p.i/(2*Math.PI*r),r=p.r0+p.d;return {text:'r='+fmt(r)+' m；Rg='+fmt(p.rho/(2*Math.PI*p.r0))+' Ω；电极电位 '+fmt(u(p.r0))+' V；观测电位 '+fmt(u(r))+' V；场强 '+fmt(u(r)/r)+' V/m；跨步 '+fmt(u(r)-u(r+p.s))+' V；接触 '+fmt(u(p.r0)-u(r))+' V。非安全判据。',plot:ch10plot('地电位分布',[['地电位',ch10wave(t=>u(p.r0+10*t))],['设备电位',ch10wave(()=>u(p.r0))]],'r₀ → r₀+10 m','V')}}},
  'ch10-cmdm':{inputs:[ch10range('i','每支路共模电流',1,30,1,10,' mA'),ch10range('a','A线耦合电阻',0,5,.1,1,' Ω'),ch10range('b','B线耦合电阻',0,5,.1,1,' Ω')],run:p=>{const a=p.i*p.a,b=p.i*p.b;return {text:'Ua='+fmt(a)+' mV；Ub='+fmt(b)+' mV；UCM='+fmt((a+b)/2)+' mV；UDM='+fmt(a-b)+' mV。调为相同阻抗即恢复平衡。',plot:diagram('共模向差模转换',block(15,24,'共模电流',100,40)+line('M115 44 H210 V90 H355',blue,2)+line('M210 44 V155 H355',orange,2)+block(355,72,'Za',90,34)+block(355,138,'Zb',90,34)+label(460,92,fmt(a)+' mV',blue)+label(460,158,fmt(b)+' mV',orange),'UDM = '+fmt(a-b)+' mV')}}},
  'ch10-vt':{inputs:[ch10mode('m','保护器状态',['正常运行','雷电冲击'])],run:p=>({text:p.m?'达到动作条件时保护器导通、限制局部绝缘应力；永久接地点保持。':'保护器不导通；维持一点直接接地。',plot:diagram('条件性过压保护',block(25,32,'二次端子箱',120,45)+block(385,32,'控制室',120,45)+line('M145 45 H385 M145 65 H385',blue,2)+line('M445 77 V200',green,3)+line('M85 77 V120 M85 155 V200',green,2)+(p.m?line('M85 120 V155',red,3):line('M85 155 L65 123',grey,2))+label(155,145,p.m?'导通':'截止',p.m?red:grey)+ground(),'原理图；不得据此改动现场保护接线')})},
  'ch10-energy':{inputs:[ch10range('angle','合闸相位',0,180,5,90,'°'),ch10mode('r','线路残余电压',['−1 p.u.','0 p.u.','+1 p.u.'],1),ch10range('t','观察时刻',0,1,.01,.5,' T₀')],run:p=>{const e=Math.sin(p.angle*Math.PI/180),r=p.r-1,u=t=>e+(r-e)*Math.cos(2*Math.PI*t),i=t=>(e-r)*Math.sin(2*Math.PI*t);return {text:'线路瞬时电压 '+fmt(u(p.t))+' p.u.；最大代数电压 '+fmt(e+Math.abs(r-e))+' p.u.；归一化电感能量 '+fmt(i(p.t)**2)+'；电容能量 '+fmt(u(p.t)**2)+'（以½CEm²为基准）。',plot:ch10plot('合闸暂态',[['线路电压',ch10wave(t=>u(2*t))],['归一化电流',ch10wave(t=>i(2*t))],['电源电压',ch10wave(()=>e)]],'0 → 2T₀','p.u.')}}},
  'ch10-reflection':{inputs:[ch10mode('m','终端',['有限阻抗','开路','短路']),ch10range('z','有限终端电阻',10,500,10,100,' Ω')],run:p=>{const g=p.m===1?1:p.m===2?-1:(p.z-50)/(p.z+50);return {text:'Γ='+fmt(g)+'；反射电压 '+fmt(g)+' p.u.；终端电压 '+fmt(1+g)+' p.u.。',plot:diagram('行波反射',line('M25 110 H270',blue,5)+line('M270 110 H515',grey,5)+line('M270 30 V200',grey,1,'5 4')+line('M55 64 H240 l-12 -7 M240 64 l-12 7',blue,3)+line('M240 155 H55 l12 -7 M55 155 l12 7',orange,2+Math.abs(g))+label(135,48,'入射 1 p.u.',blue)+label(135,177,'反射 '+fmt(g),orange)+label(385,85,p.m===1?'开路':p.m===2?'短路':p.z+' Ω')+label(385,147,'终端 '+fmt(1+g)+' p.u.'),'Z₀=50 Ω；首次反射')}}},
  'ch10-damping':{inputs:[ch10range('z','阻尼比 ζ',0,1,.05,.3,'')],run:p=>{const f=(t,z)=>z===1?1-(1+t)*Math.exp(-t):1-Math.exp(-z*t)*(Math.cos(Math.sqrt(1-z*z)*t)+z/Math.sqrt(1-z*z)*Math.sin(Math.sqrt(1-z*z)*t));return {text:'ζ='+fmt(p.z)+'；理想峰值 '+fmt(p.z===1?1:1+Math.exp(-Math.PI*p.z/Math.sqrt(1-p.z*p.z)))+'（临界阻尼峰值为渐近值）。',plot:ch10plot('RLC响应',[['无阻尼',ch10wave(t=>f(15*t,0))],['当前阻尼',ch10wave(t=>f(15*t,p.z))],['临界阻尼',ch10wave(t=>f(15*t,1))]],'0 → 15/ω₀','u/E')}}},
  'ch10-split':{inputs:[ch10range('l1','接地引线电感',.1,5,.1,1,' μH'),ch10range('l2','屏蔽层回路电感',.5,10,.1,3,' μH'),ch10range('i','总电流',100,10000,100,1000,' A')],run:p=>{const k=p.l1/(p.l1+p.l2);return {text:'正常回流 '+fmt(p.i*(1-k))+' A；外皮电流 '+fmt(p.i*k)+' A；分流 '+fmt(k*100)+'%。',plot:makePlot('固定L₁时外皮电流随L₂变化',ch10wave(t=>p.i*p.l1/(p.l1+.5+9.5*t)),'i₂ (A)','L₂: 0.5 → 10 μH')}}},
  'ch10-transfer':{inputs:[ch10range('f','干扰频率',.01,10,.01,1,' MHz'),ch10range('r','单位长度电阻',1,50,1,10,' mΩ/m'),ch10range('l','剩余耦合电感',0,20,1,5,' nH/m'),ch10range('len','电缆长度',1,30,1,10,' m'),ch10range('i','外皮电流',.1,10,.1,1,' A')],run:p=>{const z=f=>Math.hypot(p.r*.001,2*Math.PI*f*1e6*p.l*1e-9);return {text:'|ZT|='+fmt(z(p.f)*1000)+' mΩ/m；|Ud|='+fmt(z(p.f)*p.len*p.i)+' V。',plot:makePlot('转移阻抗频响',ch10wave(t=>1000*z(10**(-2+3*t))),'mΩ/m','0.01 → 10 MHz（对数）')}}},
  'ch10-composite':{inputs:[ch10range('i','总冲击电流',100,10000,100,1000,' A'),ch10range('l1','正常接地电感',.1,5,.1,1,' μH'),ch10range('l2','外皮回路电感',.5,10,.1,3,' μH'),ch10range('z','转移阻抗模',.5,50,.5,10,' mΩ/m'),ch10range('len','电缆长度',1,30,1,10,' m'),ch10range('s','真实信号幅值',10,200,10,100,' V')],run:p=>{const i=p.i*p.l1/(p.l1+p.l2),u=i*p.z*.001*p.len;return {text:'外皮电流 '+fmt(i)+' A；干扰电压 '+fmt(u)+' V；幅值比 '+fmt(u/p.s*100)+'%；同极性叠加 '+fmt(p.s+u)+' V。',plot:makePlot('幅值比随接地电感变化',ch10wave(t=>p.i*(.1+4.9*t)/(.1+4.9*t+p.l2)*p.z*.001*p.len/p.s*100),'干扰/信号 (%)','L₁: 0.1 → 5 μH')}}}
  });

  Object.assign(ch6Quizzes,{"ch10-q1":[["正弦电压加在磁饱和变压器上，哪种情况最合理？",["磁通和励磁电流必然都是正弦波","磁通近似正弦，励磁电流发生畸变","磁通必然为零，励磁电流为正弦"],1,"忽略绕组压降时，电压决定磁通，非线性磁化造成励磁电流畸变。"],["对称三相系统每相三次谐波电流有效值均为5 A，中线回路闭合，中线三次谐波电流？",["0 A","5 A","15 A"],2,"三次谐波同相叠加。"],["理想十二脉动换流器交流侧最低两次高次特征谐波？",["5、7次","11、13次","12、24次"],1,"n=12k±1。"],["负载注入10 A五次谐波，电网该阶阻抗模0.4 Ω，无背景谐波，电压？",["4 V","25 V","40 V"],0,"U=10×0.4=4 V。"],["并联于电网的串联LC支路调谐至250 Hz如何抑制五次谐波？",["高阻抗","低阻抗分流","产生与基波反相电流"],1,"串联LC谐振时阻抗最小。"]],"ch10-q2":[["理想半球模型中地电位随距离变化？",["反比","平方反比","正比"],0,"U∝1/r；E∝1/r²。"],["ρ=100 Ω·m，r₀=1 m，接地电阻？",["7.96 Ω","15.92 Ω","31.83 Ω"],1,"ρ/(2πr₀)。"],["跨步距离固定，远离半球接地极，跨步电压？",["增大","不变","减小"],2,"地表梯度降低。"],["低电阻接地导体仍有高冲击压降的原因？",["电阻必然无穷","Ldi/dt","电流无法入土"],1,"快速变化率造成感应电压。"],["两根信号线受相同共模电流，何时出现差模电压？",["耦合阻抗不相等","电位完全相等","耦合阻抗相等"],0,"UDM=Ic(Za−Zb)。"]],"ch10-q3":[["初次合闸时电容电压达到电源电压仍继续升高，为什么？",["电源电压增大","电感电流不能突变","电容电流必为零"],1,"电感仍提供充电电流。"],["无阻尼LC，残压−100 kV，恒定源+100 kV，初始电流为零，最大电压？",["100 kV","200 kV","300 kV"],2,"E+|E−Ur|。"],["开路端入射电压50 kV，仅考虑首次反射，终端电压？",["0 kV","50 kV","100 kV"],2,"Γ=+1。"],["VFTO危害变压器首端绕组的原因？",["高频陡波造成分布不均","磁通必为零","所有绕组电压均匀"],0,"分布电容和电感造成局部电压应力。"],["串联RLC中适当增加电阻为何降低过电压？",["增加阻尼并耗能","提高电源电压","消除L和C"],0,"电阻耗散振荡能量。"]],"ch10-q4":[["L₁=2 μH、L₂=6 μH，总电流800 A，理想并联电感外皮电流？",["100 A","200 A","600 A"],1,"800×2/(2+6)=200 A。"],["断开屏蔽层一端直接接地仍有高频电流，原因？",["寄生电容回流","绝缘是理想导体","寄生参数消失"],0,"高频下电容阻抗有限。"],["ZT模20 mΩ/m，长10 m，均匀外皮电流2 A，内部干扰电压？",["0.04 V","0.4 V","4 V"],1,"0.02×10×2=0.4 V。"],["双芯屏蔽配合差分输入如何减少干扰？",["近似相同的共模干扰抵消","外皮电流必为零","消除任意干扰"],0,"差分抵消相同分量。"],["全介质光纤传输的主要EMC优势？",["电磁场消失","发生器无高频","切断直接导电路径"],2,"以光载体传输信息。"]],"ch10-review":[["理想对称十二脉动换流器交流侧最低两次高次特征谐波属于什么序分量？",["11正、13负","11负、13正","均零序","均正序"],1,"11=6×2−1，13=6×2+1。"],["忽略绕组压降、磁滞，正弦电压下对称磁饱和变压器的响应？",["磁通先尖顶","励磁电流始终正弦","磁通近似正弦，励磁电流含奇次谐波","励磁电流下降"],2,"磁通由电压积分决定。"],["基波电流有效值100 A，5次20 A，7次10 A，其余忽略，THD？",["10%","22.36%","30%","5%"],1,"√(20²+10²)/100=22.36%。"],["半球接地理想模型中距离增加至两倍，电位和电场强度变为？",["1/2、1/2","1/4、1/4","1/2、1/4","1/4、1/2"],2,"U∝1/r；E∝1/r²。"],["ρ=100 Ω·m，I=1000 A，两脚离半球中心2、3 m，跨步电位差？",["265.3 V","2652.6 V","5305.2 V","7957.7 V"],1,"100000/(2π)×(1/2−1/3)。"],["无阻尼LC初始电压−0.6 p.u.，初始电流为零，恒定电源0.8 p.u.，最大电压？",["1.4","1.6","2.2","3.0"],2,"0.8+|−0.6−0.8|=2.2 p.u.。"],["50 Ω无损线接100 Ω纯电阻，首次入射电压30 kV，终端电压？",["10 kV","20 kV","40 kV","60 kV"],2,"Γ=1/3，30(1+1/3)=40 kV。"],["忽略互感和电阻，正常接地电感0.5 μH，屏蔽路径4.5 μH，零初值，外皮分流比例？",["10%","11.1%","50%","90%"],0,"0.5/(0.5+4.5)=10%。"],["ZT=(3+j4) mΩ/m，长20 m，沿线同相均匀电流有效值10 A，干扰有效值？",["0.6 V","0.8 V","1.0 V","1.4 V"],2,"|ZT|=5 mΩ/m，0.005×20×10=1 V。"],["隔离开关动作时继保误动，已发现共模干扰及输入阻抗失衡，针对性措施？",["增大开关激励","仅增大变压器容量","改善屏蔽回流及差分阻抗平衡","断开全部保护接地"],2,"降低共模激励并抑制共模转差模。"]]});
  const mountCh6Quiz=body=>body.querySelectorAll('[data-ch6-quiz]').forEach(host=>{
    const slot=host.querySelector('.ch6-quiz-ui'),qs=ch6Quizzes[host.dataset.ch6Quiz];if(!slot||!qs||slot.dataset.mounted)return;slot.dataset.mounted='1';
    const selected=new Map(),fields=[],result=document.createElement('p');result.className='emc-lab-result';result.setAttribute('role','status');
    const submit=document.createElement('button'),reset=document.createElement('button');submit.type=reset.type='button';submit.textContent='提交并批改';reset.textContent='重新作答';submit.disabled=true;reset.hidden=true;
    qs.forEach((q,i)=>{const field=document.createElement('fieldset'),legend=document.createElement('legend'),feedback=document.createElement('p');field.style.margin='1em 0';legend.textContent=(i+1)+'. '+q[0];field.append(legend);feedback.hidden=true;feedback.setAttribute('aria-live','polite');
      q[1].forEach((option,j)=>{const label=document.createElement('label'),input=document.createElement('input');input.type='radio';input.name=host.dataset.ch6Quiz+'-'+i;input.value=String(j);label.style.display='block';label.style.padding='.4em';label.append(input,document.createTextNode(' '+String.fromCharCode(65+j)+'. '+option));field.append(label);input.addEventListener('change',()=>{selected.set(i,j);submit.disabled=selected.size!==qs.length;});});field.append(feedback);slot.append(field);fields.push({field,feedback});});
    submit.addEventListener('click',()=>{let correct=0;qs.forEach((q,i)=>{const ok=selected.get(i)===q[2];correct+=Number(ok);fields[i].feedback.hidden=false;fields[i].feedback.textContent=(ok?'✓ 正确':'✗ 错误')+'；正确答案 '+String.fromCharCode(65+q[2])+'。'+q[3];fields[i].field.disabled=true;});result.textContent='答对 '+correct+'/'+qs.length+' 题'+(host.dataset.ch6Quiz==='ch6-q-all'?'；客观题 '+correct*5+'/25 分':host.dataset.ch6Quiz==='ch9-all'?'；客观题 '+correct*4+'/20 分':host.dataset.ch6Quiz.startsWith('ch9-')?'；得分 '+correct*20+'/100 分':host.dataset.ch6Quiz==='ch10-review'?'；总分 '+correct*10+'/100 分':'');submit.hidden=true;reset.hidden=false;});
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


  // Historical lesson 5.2: compare equally terminated series-L and shunt-C filters.
  specs['ch5-termination']={inputs:[{key:'r',title:'源电阻＝负载电阻',min:-1,max:3,step:.05,value:0,format:v=>fmt(10**v)+' Ω'}],run:p=>{
    const R=10**p.r, X=10, series=2*R/Math.hypot(2*R,X), shunt=2/Math.hypot(2,R/X);
    const a=-20*Math.log10(series),b=-20*Math.log10(shunt);
    const logs=Array.from({length:81},(_,i)=>10**(-1+i/20));
    return {text:'串联电感插入损耗 '+fmt(a)+' dB；并联电容插入损耗 '+fmt(b)+' dB。',plot:ch10plot('相同源、负载阻抗下的插入损耗',[['串联电感',logs.map(r=>-20*Math.log10(2*r/Math.hypot(2*r,X)))],['并联电容',logs.map(r=>-20*Math.log10(2/Math.hypot(2,r/X)))]],'0.1 Ω → 1 kΩ（对数轴）','插入损耗 dB')};
  }};
  Object.assign(specs,{
    'ch5-rc':{inputs:[ch10range('r','串联电阻',100,5000,100,1000,'Ω'),ch10range('c','并联电容',10,1000,10,100,'nF'),{key:'f',title:'观察频率',min:2,max:7,step:.05,value:4,format:v=>fmt(10**v/1000)+' kHz'}],run:p=>{const c=p.c*1e-9,fc=1/(2*Math.PI*p.r*c),gain=f=>1/Math.hypot(1,f/fc),g=gain(10**p.f),db=20*Math.log10(g);return {text:'截止频率 '+fmt(fc/1000)+' kHz；剩余幅值 '+fmt(g*100)+'%；电压增益 '+fmt(db)+' dB；插入损耗 '+fmt(-db)+' dB。',plot:makePlot('幅频响应',Array.from({length:101},(_,i)=>20*Math.log10(gain(10**(2+i*.05)))),'dB','100 Hz → 10 MHz（对数轴）')}}},
    'ch5-choke':{inputs:[ch10mode('mode','干扰模式',['共模干扰','差模干扰或正常供电']),ch10range('k','耦合系数 k',0,1,.01,.95,'')],run:p=>({text:'每绕组共模电感 '+fmt(1+p.k)+' mH；每绕组差模电感 '+fmt(1-p.k)+' mH；当前模式 '+(p.mode?'差模':'共模'),plot:ch10plot('每绕组等效电感',[['共模',Array.from({length:101},(_,i)=>1+i/100)],['差模',Array.from({length:101},(_,i)=>1-i/100)]],'k=0 → 1','mH')})},
    'ch5-cmdm':{inputs:[ch10range('a','线路A串联电阻',0,100,1,10,'Ω'),ch10range('b','线路B串联电阻',0,100,1,30,'Ω')],run:p=>{const a=100/(100+p.a),b=100/(100+p.b);return {text:'输出共模电压 '+fmt((a+b)*500)+' mV；输出差模电压 A−B '+fmt((a-b)*1000)+' mV。',plot:ch10plot('两路径对地电压',[['A',[a,a]],['B',[b,b]]],'输入干扰 1 V','V')}}},
    'ch5-ycap':{inputs:[ch10range('c','电容量',.1,10,.1,2.2,'nF')],run:p=>{const c=p.c*1e-9;return {text:'50 Hz 电容电流 '+fmt(2*Math.PI*50*c*220*1e3)+' mA；1 MHz 理想容抗 '+fmt(1/(2*Math.PI*1e6*c))+' Ω。仅为单个电容理论计算。',plot:makePlot('理想容抗随频率变化',Array.from({length:101},(_,i)=>1/(2*Math.PI*10**(3+i*.05)*c)),'Ω','1 kHz → 100 MHz（对数轴）')}}},
    'ch5-cancel':{inputs:[ch10range('a','补偿幅值与原干扰幅值之比',0,1.5,.01,1,''),ch10range('phase','偏离理想反相的角度',-180,180,1,0,'°')],run:p=>{const phase=p.phase*Math.PI/180,r=Math.hypot(1-p.a*Math.cos(phase),p.a*Math.sin(phase));const f=t=>Math.sin(2*Math.PI*t),g=t=>-p.a*Math.sin(2*Math.PI*t+phase);return {text:'剩余干扰幅值比例 '+fmt(100*r)+'%；理想对消衰减 '+(r===0?'完全抵消（理论无穷大）':fmt(-20*Math.log10(r))+' dB')+'。',plot:ch10plot('单频补偿',[['干扰',ch10wave(f)],['补偿',ch10wave(g)],['剩余',ch10wave(t=>f(t)+g(t))]],'一个周期','幅值')}}}
  });
  specs['ch5-cancel-lesson']={...specs['ch5-cancel'],inputs:[ch10range('a','补偿电流振幅比',.5,1.5,.01,1,''),ch10range('phase','相位误差',0,60,1,0,'°')]};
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
      if(/^ch(?:5|8|9|10)-/.test(host.dataset.emcLab)){const reset=document.createElement('button');reset.type='button';reset.textContent='恢复初始参数';reset.addEventListener('click',()=>{fields.forEach(f=>f.reset());update();});ui.append(reset);}
      update();
    });
  };
  window.LN_MOUNT_EMC_LABS=mount;
})();
