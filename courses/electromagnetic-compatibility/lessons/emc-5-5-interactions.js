window.LN_MOUNT_EMC55_LABS = function(root) {
  if (!root || root.dataset.emc55Mounted === "true") return;
  root.dataset.emc55Mounted = "true";
  const ratioInput=root.querySelector("#emc55-ratio"),phaseInput=root.querySelector("#emc55-phase");
  const ratioValue=root.querySelector("#emc55-ratio-value"),phaseValue=root.querySelector("#emc55-phase-value");
  const residualValue=root.querySelector("#emc55-residual"),cancelDb=root.querySelector("#emc55-cancel-db");
  const vectorNoise=root.querySelector("#emc55-vector-noise"),vectorComp=root.querySelector("#emc55-vector-comp");
  const vectorResult=root.querySelector("#emc55-vector-result"),resultLabel=root.querySelector("#emc55-resultant-label");
  function updateCancellation(){
    if(!ratioInput||!phaseInput)return;
    const k=Number(ratioInput.value),degrees=Number(phaseInput.value),radians=degrees*Math.PI/180;
    const residualRatio=Math.sqrt(Math.max(0,1+k*k-2*k*Math.cos(radians)));
    const residualMilliamp=10*residualRatio,attenuation=residualRatio<1e-12?120:20*Math.log10(1/residualRatio);
    if(ratioValue)ratioValue.textContent=k.toFixed(2);
    if(phaseValue)phaseValue.textContent=degrees.toFixed(0)+"°";
    if(residualValue)residualValue.textContent=residualMilliamp<0.01?residualMilliamp.toExponential(2)+" mA":residualMilliamp.toFixed(2)+" mA";
    if(cancelDb)cancelDb.textContent=residualRatio<1e-12?"≥120 dB（理想模型）":attenuation.toFixed(2)+" dB";
    const ox=250,oy=155,scale=150,cx=ox-scale*k*Math.cos(radians),cy=oy-scale*k*Math.sin(radians);
    const rx=ox+scale*(1-k*Math.cos(radians)),ry=oy-scale*k*Math.sin(radians);
    if(vectorNoise){vectorNoise.setAttribute("x1",ox);vectorNoise.setAttribute("y1",oy);vectorNoise.setAttribute("x2",ox+scale);vectorNoise.setAttribute("y2",oy);}
    if(vectorComp){vectorComp.setAttribute("x1",ox);vectorComp.setAttribute("y1",oy);vectorComp.setAttribute("x2",cx.toFixed(2));vectorComp.setAttribute("y2",cy.toFixed(2));}
    if(vectorResult){vectorResult.setAttribute("x1",ox);vectorResult.setAttribute("y1",oy);vectorResult.setAttribute("x2",rx.toFixed(2));vectorResult.setAttribute("y2",ry.toFixed(2));}
    if(resultLabel){resultLabel.setAttribute("x",Math.min(470,rx+12));resultLabel.setAttribute("y",Math.max(28,ry-10));}
  }
  ratioInput?.addEventListener("input",updateCancellation);
  phaseInput?.addEventListener("input",updateCancellation);
  updateCancellation();
  const frequencyInput=root.querySelector("#emc55-frequency"),frequencyValue=root.querySelector("#emc55-frequency-value");
  const resultBox=root.querySelector("#emc55-combination-lab .emc-lab-result");
  const marker=root.querySelector("#emc55-frequency-marker"),markerDot=root.querySelector("#emc55-frequency-dot");
  const curveActive=root.querySelector("#emc55-curve-active"),curvePassive=root.querySelector("#emc55-curve-passive"),curveCombined=root.querySelector("#emc55-curve-combined");
  const modeButtons=Array.from(root.querySelectorAll("[data-emc55-mode]"));
  let mode="active";
  const activeLoss=f=>50/(1+Math.pow(f/40,1.4));
  const passiveLoss=f=>20*Math.log10(1+Math.pow(f/100,1.6));
  const combinedLoss=f=>activeLoss(f)+passiveLoss(f);
  const modeLoss=(f,m)=>m==="passive"?passiveLoss(f):m==="combined"?combinedLoss(f):activeLoss(f);
  const point=(f,loss)=>[60+Math.log10(f)/3*590,250-Math.max(0,Math.min(60,loss))*3];
  const curve=fn=>{const points=[];for(let i=0;i<=90;i++){const f=Math.pow(10,i/30),p=point(f,fn(f));points.push(p[0].toFixed(1)+","+p[1].toFixed(1));}return points.join(" ");};
  function updateCombination(){
    if(!frequencyInput)return;
    const f=Number(frequencyInput.value),values={active:activeLoss(f),passive:passiveLoss(f),combined:combinedLoss(f)};
    if(frequencyValue)frequencyValue.textContent=f.toFixed(0)+" kHz";
    if(resultBox)resultBox.textContent="当前"+(mode==="active"?"有源滤波":mode==="passive"?"无源滤波":"组合滤波")+"方案在 "+f.toFixed(0)+" kHz 下的示意插入损耗："+values[mode].toFixed(1)+" dB";
    if(curveActive)curveActive.setAttribute("points",curve(activeLoss));
    if(curvePassive)curvePassive.setAttribute("points",curve(passiveLoss));
    if(curveCombined)curveCombined.setAttribute("points",curve(combinedLoss));
    const p=point(f,values[mode]);
    if(marker){marker.setAttribute("x1",p[0]);marker.setAttribute("x2",p[0]);}
    if(markerDot){markerDot.setAttribute("cx",p[0]);markerDot.setAttribute("cy",p[1]);}
    if(curveActive){curveActive.setAttribute("opacity",mode==="active"?"1":".45");curveActive.setAttribute("stroke-width",mode==="active"?"4":"2.5");}
    if(curvePassive){curvePassive.setAttribute("opacity",mode==="passive"?"1":".45");curvePassive.setAttribute("stroke-width",mode==="passive"?"4":"2.5");}
    if(curveCombined){curveCombined.setAttribute("opacity",mode==="combined"?"1":".55");curveCombined.setAttribute("stroke-width",mode==="combined"?"5":"3");}
  }
  function selectMode(next,focus){
    mode=next;
    modeButtons.forEach(button=>{const selected=button.dataset.emc55Mode===mode;button.setAttribute("aria-checked",String(selected));button.tabIndex=selected?0:-1;if(selected&&focus)button.focus();});
    updateCombination();
  }
  modeButtons.forEach((button,index)=>{
    button.addEventListener("click",()=>selectMode(button.dataset.emc55Mode,false));
    button.addEventListener("keydown",event=>{
      let next=index;
      if(event.key==="ArrowRight"||event.key==="ArrowDown")next=(index+1)%modeButtons.length;
      else if(event.key==="ArrowLeft"||event.key==="ArrowUp")next=(index-1+modeButtons.length)%modeButtons.length;
      else if(event.key==="Home")next=0;
      else if(event.key==="End")next=modeButtons.length-1;
      else return;
      event.preventDefault();selectMode(modeButtons[next].dataset.emc55Mode,true);
    });
  });
  frequencyInput?.addEventListener("input",updateCombination);
  const initial=modeButtons.find(button=>button.getAttribute("aria-checked")==="true")?.dataset.emc55Mode||"active";
  selectMode(initial,false);
};
