/* Chapter 7 lesson-local controls; no inline executable handlers. */
window.LN_MOUNT_EMC7 = function(root) {
  if (!root) return;
  const by = (c, key) => c.querySelector('[data-' + key + ']');
  const set = (c,key,value) => { const n=by(c,key); if(n) n.textContent=value; };
  function updateRC(card) {
    const r=Number(by(card,'r').value),c=Number(by(card,'c').value),t=Math.pow(10,r)*c*1e-12;
    set(card,'rv',['1 kΩ','10 kΩ','100 kΩ','1 MΩ','10 MΩ','100 MΩ','1 GΩ'][r-3]);
    set(card,'cv',c+' pF');
    set(card,'tau',Number((t*1e6).toPrecision(4))+' μs');
    set(card,'five',Number((5*t*1e3).toPrecision(4))+' ms');
    card.querySelectorAll('[data-tick]').forEach(n=>n.textContent=Number((Number(n.dataset.tick)*t*1e6).toPrecision(3)));
  }
  function updateQC(card) {
    const q=Number(by(card,'q').value),c=Number(by(card,'cap').value);
    set(card,'qv',q+' nC'); set(card,'capv',c+' pF');
    set(card,'u',(q/c).toFixed(2)+' kV');
    set(card,'w',(q*q/c/2000).toFixed(3)+' mJ');
    by(card,'bar').style.width=(q/c/50*100)+'%';
  }
  root.querySelectorAll('.emc-interactive-card').forEach(card=>{
    if(card.dataset.emc7Mounted==='true') return;
    if(card.id==='emc74-rc-lab'||card.id==='emc7-qc-lab'){
      card.dataset.emc7Mounted='true';
      const update=card.id==='emc74-rc-lab'?updateRC:updateQC;
      card.addEventListener('input',e=>{if(e.target.matches('input[type=range]'))update(card);});
      update(card);return;
    }
    const submit=by(card,'emc7-submit'),reset=by(card,'emc7-reset');
    if(!submit||!reset) return;
    card.dataset.emc7Mounted='true';
    const fs=Array.from(card.querySelectorAll('fieldset'));
    const out=card.querySelector('output');
    const sync=()=>{submit.disabled=fs.some(f=>!f.querySelector('input:checked'));};
    card.addEventListener('change',sync);sync();
    submit.addEventListener('click',()=>{
      if(fs.some(f=>!f.querySelector('input:checked')))return;
      let n=0;fs.forEach(f=>{
        const a=f.querySelector('input:checked'),p=f.querySelector('.emc7-feedback');
        const ok=a.value===p.dataset.answer;if(ok)n++;
        p.hidden=false;p.textContent=(ok?'✅ 正确：':'❌ 错误：')+'正确答案 '+String.fromCharCode(65+Number(p.dataset.answer))+'。'+p.dataset.why;
        f.querySelectorAll('input').forEach(x=>x.disabled=true);
      });
      out.textContent='正确 '+n+'/'+fs.length+'；得分 '+Math.round(n/fs.length*100)+'%';
      submit.disabled=true;
    });
    reset.addEventListener('click',()=>{
      card.querySelectorAll('input').forEach(x=>{x.checked=false;x.disabled=false;});
      card.querySelectorAll('.emc7-feedback').forEach(p=>{p.hidden=true;p.textContent='';});
      out.textContent='';sync();
    });
  });
};
