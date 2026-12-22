'use strict';
(() => {
 function mount(root) {
 const scope=root.querySelector("[data-nem-orr]");if(!scope||scope.dataset.mounted)return;scope.dataset.mounted="1";
  const states = [
    {name:"氧气吸附前",water:0,desc:"氧分子接近催化剂活性位点。",formula:String.raw`O_2+*`},
    {name:"形成 OOH*",water:0,desc:"接受第一个质子和电子，形成吸附态氢过氧基。",formula:String.raw`O_2+*+H^++e^-\rightarrow OOH^*`},
    {name:"形成 O*",water:1,desc:"O—O键断裂，生成第一个水分子。",formula:String.raw`OOH^*+H^++e^-\rightarrow O^*+H_2O`},
    {name:"形成 OH*",water:1,desc:"吸附态氧原子进一步还原为羟基。",formula:String.raw`O^*+H^++e^-\rightarrow OH^*`},
    {name:"生成 H₂O",water:2,desc:"第二个水分子脱附，催化剂活性位点恢复。",formula:String.raw`OH^*+H^++e^-\rightarrow H_2O+*`}
  ];
  const byId=id=>scope.querySelector("#nem-orr-"+id);
  const displayMath=el=>{
    if(!window.katex){el.textContent=el.dataset.tex;return;}
    window.katex.render(el.dataset.tex,el,{displayMode:el.classList.contains("math-display"),throwOnError:true,strict:"error",trust:false,output:"htmlAndMathml"});
  };
  scope.querySelectorAll("[data-tex]").forEach(el=>{
    if(!el.querySelector(".katex"))displayMath(el);
    if(el.classList.contains("math-display"))el.tabIndex=0;
  });
  const svgText=(x,y,t,fill='currentColor',size=12)=>`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="middle">${t}</text>`;
  const atom=(x,y,r,t,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>${svgText(x,y+4,t,"white",r===10||r===9?10:13)}`;
  const surface=Array.from({length:9},(_,i)=>`<circle cx="${32+i*32}" cy="164" r="15" fill="${i===4?"#d97706":"#64748b"}" fill-opacity="${i===4?.85:.45}"/>${svgText(32+i*32,168,"Pt","currentColor",10)}`).join('');
  byId("pt-surface").innerHTML=surface;
  function molecule(x){
    return `<g transform="translate(${x},48)" data-product-water><path d="M-15 14 L0 0 L15 14" stroke="currentColor" stroke-width="3" fill="none"/>${atom(0,0,14,"O","#dc2626")}${atom(-15,14,9,"H","#94a3b8")}${atom(15,14,9,"H","#94a3b8")}${svgText(0,40,"H₂O","#0ea5e9",12)}</g>`;
  }
  function draw(stage){
    let s="";
    if(stage===0){
      s='<line x1="144" y1="65" x2="176" y2="65" stroke="#ef4444" stroke-width="5"/>'+atom(144,65,17,"O","#dc2626")+atom(176,65,17,"O","#dc2626")+'<path d="M160 90 V130 M155 121 L160 130 L165 121" fill="none" stroke="currentColor" stroke-dasharray="4 3"/>';
    }else if(stage<4){
      s='<line x1="160" y1="148" x2="160" y2="112" stroke="#d97706" stroke-width="4"/>';
      if(stage===1)s+='<path d="M160 112 L184 85 L211 69" fill="none" stroke="currentColor" stroke-width="4"/>'+atom(184,85,15,"O","#dc2626")+atom(211,69,10,"H","#94a3b8");
      if(stage===3)s+='<line x1="160" y1="112" x2="185" y2="86" stroke="currentColor" stroke-width="4"/>'+atom(185,86,10,"H","#94a3b8");
      s+=atom(160,112,16,"O","#dc2626");
    }else s=svgText(160,122,"活性位点恢复","#16a34a",12);
    for(let i=0;i<states[stage].water;i++)s+=molecule(i===0?52:268);
    byId("orr-stage").innerHTML=s;
  }
  const range=byId("stage");
  function update(value){
    const stage=Math.min(4,Math.max(0,Math.round(Number(value)||0))),state=states[stage];
    range.value=stage;
    range.setAttribute("aria-valuetext",stage===0?"初始":stage+" 次电子转移");
    byId("stage-name").textContent=state.name;
    byId("stage-count").textContent="第 "+stage+" / 4 次电子转移";
    byId("stage-description").textContent=state.desc;
    byId("electrons").textContent=stage;
    byId("protons").textContent=stage;
    byId("water").textContent=state.water;
    byId("orr-svg").setAttribute("aria-label",state.name);
    byId("stage-formula").dataset.tex=state.formula;
    displayMath(byId("stage-formula"));
    draw(stage);
    byId("prev").disabled=stage===0;
    byId("next").disabled=stage===4;
  }
  range.addEventListener("input",()=>update(range.value));
  byId("prev").addEventListener("click",()=>update(Number(range.value)-1));
  byId("next").addEventListener("click",()=>update(Number(range.value)+1));
  update(0);
 }
 window.LN_MOUNT_NEM_ORR=mount;
})();
