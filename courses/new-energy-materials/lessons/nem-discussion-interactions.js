/* LN course-local discussion models. No global listeners; mount after lesson rendering. */
(function(){
"use strict";
function mount(root){
 root.querySelectorAll("[data-nem-discussion]").forEach(el=>{
  if(el.dataset.mounted==="1")return;
  el.dataset.mounted="1";
  const $=s=>el.querySelector(s), $$=s=>Array.from(el.querySelectorAll(s));
  const v=k=>Number($('[data-param="'+k+'"]').value);
  const write=(k,s)=>{const n=$('[data-out="'+k+'"]');if(n)n.textContent=s};
  const bar=(k,n,s)=>{const node=$('[data-bar="'+k+'"]');if(node)node.value=n;write(k,s)};
  const curve=(key,fn,maxX,maxY)=>{const n=$('[data-curve="'+key+'"]');if(n)n.setAttribute("d",Array.from({length:101},(_,i)=>(i?"L":"M")+(42+280*i/100)+" "+(170-150*fn(maxX*i/100)/maxY)).join(" "))};
  function update(){
   $$("[data-param]").forEach(n=>{const o=$('[data-v="'+n.dataset.param+'"]');if(o)o.textContent=(el.dataset.nemDiscussion==="battery"?Number(n.value).toFixed(n.dataset.param==="r"?2:1):n.value)+" "+n.dataset.unit});
   switch(el.dataset.nemDiscussion){
    case "battery": {
     const current=v("i"), resistance=v("r"), voltage=3.7-current*resistance;
     write("voltage",voltage.toFixed(2)+" V");
     write("power",(voltage*current).toFixed(2)+" W");
     write("heat",(current*current*resistance).toFixed(2)+" W");
     break;
    }
    case "loss":{const r=v("rs"),s=v("rsh"),p=r*1000,l=360/s;bar("ps",p,p.toFixed(1)+" mW");bar("pl",l,l.toFixed(1)+" mW");write("dv",(1000*r).toFixed(0)+" mV");write("il",(600/s).toFixed(1)+" mA");break}
    case "diff":{const n=Math.sqrt(.02585*1350*v("tn")*1e-6)*1e4,p=Math.sqrt(.02585*480*v("tp")*1e-6)*1e4;bar("ln",n,n.toFixed(1)+" μm");bar("lp",p,p.toFixed(1)+" μm");write("compare",Math.abs(n-p)<.05?"两者扩散长度近似相等。":n>p?"P型中电子扩散长度较大。":"N型中空穴扩散长度较大。");break}
    case "eff":{const p=v("voc")*v("jsc")*v("ff")/100;write("pmax",p.toFixed(2)+" mW/cm²");write("eta",p.toFixed(2)+"%");break}
    case "trpl":{const t=v("tau");curve("trpl",x=>Math.exp(-x/t),400,1);$('[data-guide="trpl"]').setAttribute("d","M"+(42+280*t/400)+" 170V"+(170-150/Math.E)+"H42");write("tr",t+" ns");break}
    case "hydrogen":{const d=v("gas"),i=v("power")*v("el")/100;bar("direct",d,d.toFixed(1)+" MJ");bar("indirect",i,i.toFixed(1)+" MJ");break}
    case "reserve":{const p=v("prod"),n=v("new");curve("reserve",x=>Math.max(0,100+(n-p)*x),40,240);curve("none",x=>Math.max(0,100-p*x),40,240);write("initial",(100/p).toFixed(1)+" 年");write("later",(Math.max(0,100+(n-p)*20)/p).toFixed(1)+" 年");break}
   }
  }
  el.addEventListener("input",update);
  $('[data-battery-reset]')?.addEventListener("click",()=>{
   $$("[data-param]").forEach(input=>{input.value=input.defaultValue});
   update();
  });
  if(el.dataset.nemDiscussion==="pn"){
   const apply=mode=>{
    const isP=mode==="p",major=isP?"#d97706":"#4385d5",minor=isP?"#4385d5":"#d97706";
    $$("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
    [["base",major],["other",minor]].forEach(([k,c])=>{const n=$('[data-zone="'+k+'"]');n.setAttribute("fill",c+"22");n.setAttribute("stroke",c)});
    $('[data-text="base"]').textContent=isP?"P型吸收层":"N型吸收层";$('[data-text="other"]').textContent=isP?"N型层":"P型层";
    $$('[data-major="circle"]').forEach(n=>n.setAttribute("fill",major));$$('[data-major="sign"]').forEach(n=>n.textContent=isP?"+":"−");
    $('[data-minor="circle"]').setAttribute("fill",minor);$('[data-minor="sign"]').textContent=isP?"−":"+";
    $$('[data-minor="arrow"]').forEach(n=>n.setAttribute("stroke",minor));
    write("mode",isP?"P型中少数电子扩散到结区，再被内建电场扫入N区。":"N型中少数空穴扩散到结区，再被内建电场扫入P区。");
   };
   el.addEventListener("click",e=>{const b=e.target.closest("[data-mode]");if(b&&el.contains(b))apply(b.dataset.mode)});
   apply("p");
  }else update();
 });
}
window.LN_MOUNT_NEM_DISCUSSION=mount;
})();