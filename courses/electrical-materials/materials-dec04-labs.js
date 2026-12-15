/* LN electrical materials: scoped, remount-safe labs. */
(function(root){
  "use strict";
  const ni=1.5e10,kt=.026,eg=1.12;
  function carrier(type,logD){
    const D=10**logD;
    const majority=(D+Math.hypot(D,2*ni))/2;
    const minority=ni*ni/majority;
    return {n:type==='n'?majority:minority,p:type==='p'?majority:minority,shift:(type==='n'?1:-1)*kt*Math.log(majority/ni)};
  }
  function contact(theta){
    const r=64,a=theta*Math.PI/180,x=170-r*Math.sin(a),x2=170+r*Math.sin(a),y=139;
    return {d:'M'+x+' '+y+' A64 64 0 '+(theta>90?1:0)+' 1 '+x2+' '+y+' Z',t:'M'+x+' '+y+' l'+(44*Math.cos(a))+' '+(-44*Math.sin(a)),base:'M'+x+' '+y+' h48'};
  }
  function mount(host){
    const one=(node,s)=>node.querySelector(s);
    const set=(node,s,v)=>{const e=one(node,s);if(e)e.textContent=v;};
    const attr=(node,s,k,v)=>{const e=one(node,s);if(e)e.setAttribute(k,String(v));};
    function bind(selector,draw){
      host.querySelectorAll(selector).forEach(node=>{
        if(node.dataset.decMounted)return;
        node.dataset.decMounted='1';
        const render=()=>draw(node);
        node.addEventListener('input',render);
        node.addEventListener('change',render);
        render();
      });
    }
    bind('[data-dec-sem]',node=>{
      const a=Number(one(node,'[data-sem-angle]').value),m=Number(one(node,'[data-sem-mag]').value);
      const d=100/m,D=d/Math.tan(a/1000);
      set(node,'[data-sem-angle-out]',a+' mrad');
      set(node,'[data-sem-depth-out]',D.toFixed(2)+' μm');
      set(node,'[data-sem-blur-out]',d.toFixed(3)+' μm');
      const w=5*a,half=67*D/(D+47);
      attr(node,'[data-sem-rays]','d','M'+(170-w)+' 12 L170 82 L'+(170+w)+' 152 M'+(170+w)+' 12 L170 82 L'+(170-w)+' 152');
      attr(node,'[data-sem-band]','y',82-half);
      attr(node,'[data-sem-band]','height',2*half);
      attr(node,'[data-sem-bracket]','d','M300 '+(82-half)+'H310V'+(82+half)+'H300');
    });
    bind('[data-dec-seebeck]',node=>{
      const dt=Number(one(node,'[data-te-dt]').value);
      const type=one(node,'input[name="te-type"]:checked').id==='te-n'?'n':'p';
      set(node,'[data-te-temperature]',300+dt+' K');
      set(node,'[data-te-dt-value]',dt+' K');
      set(node,'[data-te-s]',(type==='n'?'−':'+')+'200 μV/K');
      set(node,'[data-te-voltage]',((type==='n'?1:-1)*.2*dt).toFixed(1)+' mV');
      node.querySelectorAll('[data-te-gradient]').forEach(el=>el.style.visibility=dt?'visible':'hidden');
      node.querySelectorAll('[data-te-hot]').forEach(el=>el.style.opacity=String(Math.min(.75,dt/120*.75)));
      set(node,'[data-te-status]',dt===0?'无温差：无热电动势、无热扩散净流。':type==='n'?'电子向冷端扩散；热端为正，内部电场向冷端。':'空穴向冷端扩散；热端为负，内部电场向热端。');
    });
    bind('[data-dec-wet]',node=>{
      const theta=Number(one(node,'[data-wet-angle]').value),c=contact(theta);
      attr(node,'[data-wet-drop]','d',c.d);
      attr(node,'[data-wet-tangent]','d',c.t);
      attr(node,'[data-wet-base]','d',c.base);
      set(node,'[data-wet-output]',theta+'°');
      set(node,'[data-wet-label]',theta>90?'憎水性：趋于聚集成滴':theta<90?'亲水性：趋于铺展':'90°：临界状态');
    });
    bind('[data-dec-fermi]',node=>{
      const type=one(node,'input[name="dec-type"]:checked').value;
      const d=Number(one(node,'[data-doping]').value),v=carrier(type,d);
      set(node,'[data-doping-value]','10^'+d+' cm⁻³');
      set(node,'[data-electrons]',v.n.toExponential(2)+' cm⁻³');
      set(node,'[data-holes]',v.p.toExponential(2)+' cm⁻³');
      set(node,'[data-shift]',(v.shift>0?'+':'')+v.shift.toFixed(4)+' eV');
      set(node,'[data-shift-direction]',type==='n'?'向导带移动':'向价带移动');
      const y=116-v.shift/eg*160;
      attr(node,'[data-ef-line]','d','M30 '+y+' H260');
      attr(node,'[data-ef-text]','y',y+4);
      attr(node,'[data-ef-arrow]','d','M100 116 V'+y);
    });
    host.querySelectorAll('[data-dec-quiz]').forEach(node=>{
      if(node.dataset.decMounted)return;
      node.dataset.decMounted='1';
      const questions=[...node.querySelectorAll('[data-dec-answer]')];
      const score=one(node,'[data-quiz-score]'),submit=one(node,'[data-quiz-submit]');
      const clear=()=>{questions.forEach(q=>{const p=one(q,'[data-quiz-feedback]');p.hidden=true;});score.textContent='';submit.disabled=questions.some(q=>!one(q,'input:checked'));};
      node.addEventListener('change',clear);
      node.addEventListener('reset',()=>{questions.forEach(q=>one(q,'[data-quiz-feedback]').hidden=true);score.textContent='';submit.disabled=true;});
      node.addEventListener('submit',e=>{
        e.preventDefault();
        if(questions.some(q=>!one(q,'input:checked')))return;
        let points=0;
        questions.forEach(q=>{const ok=one(q,'input:checked').value===q.dataset.decAnswer;points+=ok?20:0;const p=one(q,'[data-quiz-feedback]');p.hidden=false;p.textContent=(ok?'✅ 正确：':'❌ 错误：')+q.dataset.explanation;});
        score.textContent='得分：'+points+'/100';
      });
      clear();
    });
  }
  root.LNMaterialsDec04={mount,carrier,contact};
})(typeof window!=='undefined'?window:globalThis);
