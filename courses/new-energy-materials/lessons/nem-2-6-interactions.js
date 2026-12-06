(function(){
if(window.LNNemReviewBound)return;window.LNNemReviewBound=true;
function update(lab){
 if(lab.dataset.nemLab==="mag"){
  const r=+lab.querySelector("[data-nem-r-slider]").value,t=+lab.querySelector("[data-nem-t]").value;
  const I=10*Math.exp(-r*t),E=50*Math.exp(-2*r*t);
  const sel=(s)=>lab.querySelector(s);
  sel("[data-r-val]").textContent=r.toFixed(2)+" Ω";sel("[data-t-val]").textContent=t.toFixed(1)+" s";
  sel("[data-i]").textContent=I.toFixed(2)+" A";sel("[data-e]").textContent=E.toFixed(2)+" J";sel("[data-ret]").textContent=(2*E).toFixed(2)+"%";
  sel("[data-nem-curve]").setAttribute("d",Array.from({length:101},(_,i)=>(i?"L":"M")+(42+278*i/100)+" "+(145-130*Math.exp(-2*r*i/10))).join(" "));
  const p=sel("[data-nem-point]");p.setAttribute("cx",42+27.8*t);p.setAttribute("cy",145-130*Math.exp(-2*r*t));
  lab.querySelectorAll("[data-nem-r]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.nemR===r)));
 }else if(lab.dataset.nemLab==="eff"){
  const x=Array.from(lab.querySelectorAll("[data-nem-eff]"),e=>+e.value);
  x.forEach((v,i)=>lab.querySelector('[data-nem-pct="'+i+'"]').textContent=v+"%");
  const a=[100,x[0],x[0]*x[1]/100,x[0]*x[1]*x[2]/10000];
  a.forEach((v,i)=>{lab.querySelector('[data-nem-bar="'+i+'"]').value=v;lab.querySelector('[data-nem-kwh="'+i+'"]').textContent=v.toFixed(1)+" kWh"});
  lab.querySelector("[data-nem-total]").textContent=a[3].toFixed(2)+"%";
  lab.querySelector("[data-nem-loss]").textContent=(100-a[3]).toFixed(2)+" kWh";
 }
}
document.addEventListener("input",e=>{const l=e.target.closest?.("[data-nem-lab]");if(l)update(l)});
document.addEventListener("click",e=>{const b=e.target.closest?.("[data-nem-r]");if(!b)return;const l=b.closest("[data-nem-lab]");l.querySelector("[data-nem-r-slider]").value=b.dataset.nemR;update(l)});
const seen=new WeakSet();const init=()=>document.querySelectorAll("#nem-2-6 [data-nem-lab]").forEach(l=>{if(!seen.has(l)){seen.add(l);update(l)}});
new MutationObserver(init).observe(document.body,{childList:true,subtree:true});init();
})();
