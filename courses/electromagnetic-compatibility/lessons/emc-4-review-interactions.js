window.LN_EMC4_REVIEW_CALC = function(root) {
  root = root || document;
  const get = id => root.querySelector("#" + id);
  const f=Number(get("emc4-shield-f").value);
  const t=Number(get("emc4-shield-t").value);
  const mu=Number(get("emc4-shield-mu").value);
  const sig=Number(get("emc4-shield-sigma").value);
  const mode=get("emc4-field").value,r=.1;
  const delta=1/Math.sqrt(Math.PI*f*4*Math.PI*1e-7*mu*5.8e7*sig);
  const A=.131*t*Math.sqrt(f*mu*sig);
  const R=mode==="p"?168+10*Math.log10(sig/(f*mu)):mode==="e"?321.7+10*Math.log10(sig/(f*f*f*r*r*mu)):14.6+10*Math.log10(f*r*r*sig/mu);
  get("emc4-shield-d").textContent=(delta*1000).toFixed(4)+" mm";
  get("emc4-shield-a").textContent=A.toFixed(2)+" dB";
  get("emc4-shield-r").textContent=R.toFixed(2)+" dB";
  get("emc4-shield-b").textContent=A>10?"教材工程判据下可近似忽略":"不可直接忽略，需复数计算";
};

window.LN_MOUNT_EMC4_REVIEW = function(root) {
  if (!root || root.dataset.emc4ReviewMounted === "true") return;
  root.dataset.emc4ReviewMounted = "true";
  const get = id => root.querySelector("#" + id);
  const text = (id,value) => { const node=get(id); if(node) node.textContent=value; };
  function waveguide() {
    const f=Number(get("emc4-fw").value)*1e9;
    const a=Number(get("emc4-wa").value)/1000;
    const L=Number(get("emc4-wl").value)/1000;
    const c=299792458,fc=c/(2*a),ratio=f/fc;
    const alpha=ratio<1?Math.PI/a*Math.sqrt(1-ratio*ratio):0;
    const att=8.686*alpha*L;
    text("emc4-fw-v",(f/1e9).toFixed(2));
    text("emc4-wa-v",get("emc4-wa").value);
    text("emc4-wl-v",get("emc4-wl").value);
    text("emc4-wfc",(fc/1e9).toFixed(3)+" GHz");
    text("emc4-watt",ratio<1?att.toFixed(2)+" dB（截止区）":"传播区，不能用倏逝衰减式");
    text("emc4-wratio",ratio.toFixed(3));
  }
  function ground() {
    const f=Number(get("emc4-ground-f").value)*1e6;
    const L=Number(get("emc4-ground-l").value)*1e-9;
    const w=2*Math.PI*f,z=Math.hypot(.001,w*L),u=w*10e-12*z;
    text("emc4-ground-f-v",(f/1e6).toFixed(3));
    text("emc4-ground-l-v",get("emc4-ground-l").value);
    text("emc4-ground-z",z.toFixed(4)+" Ω");
    text("emc4-ground-u",(u*100).toFixed(4)+" %");
  }
  function magnetic() {
    const mu=Number(get("emc4-mu").value),t=Number(get("emc4-mt").value),r=50,rs=r+t;
    const se=1+(mu-1)*(1-r*r/(rs*rs));
    text("emc4-mu-v",mu.toLocaleString("en-US"));
    text("emc4-mt-v",t.toFixed(1));
    text("emc4-mse",se.toFixed(2)+" 倍 / "+(20*Math.log10(se)).toFixed(2)+" dB");
  }
  function updateInput(el) {
    if(!el)return;
    const id=el.id,v=Number(el.value);
    if(id==="emc4-se"){
      const e=100/Math.pow(10,v/20),p=Math.pow(10,-v/10);
      text("emc4-se-v",v);
      text("emc4-se-e",e.toPrecision(5)+" V/m");
      text("emc4-se-r",Math.pow(10,v/20).toLocaleString("en-US",{maximumFractionDigits:2})+" 倍");
      text("emc4-se-p",(p*100).toExponential(4)+" %");
    }else if(id==="emc4-csj"){
      const ce=23*20/(23+20),uj=100*v/(v+2+ce),uc=23/(23+20)*uj;
      text("emc4-csj-v",v);text("emc4-uj",uj.toFixed(3)+" V");text("emc4-uc",uc.toFixed(3)+" V");
    }else if(id==="emc4-feddy"){
      const w=2*Math.PI*v,r=.00251,l=7.7e-6,m=.8*l,cur=w*m/Math.sqrt(r*r+w*w*l*l),fc=r/(2*Math.PI*l);
      text("emc4-feddy-v",v.toLocaleString("en-US"));text("emc4-ieddy",cur.toFixed(4)+" A");text("emc4-fc",fc.toFixed(2)+" Hz");
    }else if(id==="emc4-thick"){
      const f=100000,mu=4*Math.PI*1e-7,s=5.8e7,d=1/Math.sqrt(Math.PI*f*mu*s),a=8.686*(v/1000)/d,e=Math.exp(-a/8.686);
      text("emc4-thick-v",v.toFixed(2));text("emc4-delta",(d*1000).toFixed(4)+" mm");text("emc4-a",a.toFixed(2)+" dB");text("emc4-remain",(e*100).toFixed(3)+" %");
    }else if(["emc4-fw","emc4-wa","emc4-wl"].includes(id)){
      waveguide();
    }else if(id==="emc4-shield-f"){
      text("emc4-shield-f-v",v.toLocaleString("en-US"));window.LN_EMC4_REVIEW_CALC(root);
    }else if(id==="emc4-shield-t"){
      text("emc4-shield-t-v",v.toFixed(2));window.LN_EMC4_REVIEW_CALC(root);
    }else if(id==="emc4-shield-mu"){
      text("emc4-shield-mu-v",v);window.LN_EMC4_REVIEW_CALC(root);
    }else if(id==="emc4-shield-sigma"){
      text("emc4-shield-sigma-v",v.toFixed(2));window.LN_EMC4_REVIEW_CALC(root);
    }else if(["emc4-ground-f","emc4-ground-l"].includes(id)){
      ground();
    }else if(["emc4-mu","emc4-mt"].includes(id)){
      magnetic();
    }else if(id==="emc4-gap"){
      const ratio=9800*v/100,share=ratio/(1+ratio)*100;
      text("emc4-gap-v",v.toFixed(2));text("emc4-gap-r",ratio.toFixed(2));text("emc4-gap-s",share.toFixed(2)+" %");
    }else if(id==="emc4-holes"){
      text("emc4-holes-v",v);text("emc4-hole-d",(10/Math.sqrt(v)).toFixed(3)+" mm");
    }
  }
  function updateSelect(el) {
    if(!el)return;
    if(el.id==="emc4-field"){
      window.LN_EMC4_REVIEW_CALC(root);
    }else if(el.id==="emc4-material"){
      const v=el.value;let mu=1,sigma=1;
      if(v==="al"){mu=1;sigma=.61;}else if(v==="steel"){mu=100;sigma=.1;}
      get("emc4-shield-mu").value=String(mu);
      get("emc4-shield-sigma").value=String(sigma);
      text("emc4-shield-mu-v",mu);text("emc4-shield-sigma-v",sigma);
      window.LN_EMC4_REVIEW_CALC(root);
    }
  }
  root.addEventListener("input",event=>updateInput(event.target));
  root.addEventListener("change",event=>updateSelect(event.target));
  root.querySelectorAll('input[type="range"]').forEach(updateInput);
  root.querySelectorAll("select").forEach(updateSelect);
};
