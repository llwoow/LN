'use strict';
(()=>{
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s)),key='ln.dsp.sprint.v1';
let S={},id,page,clock=0,printing=false;
try{S=JSON.parse(localStorage.getItem(key))||{}}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(S))}catch{$('status').textContent='存储不可用，进度仅在本页有效'}}
function render(p){
 if(!window.katex)return;
 p.querySelectorAll('math:not(.katex math)').forEach(m=>{
 const tex=m.querySelector('annotation')?.textContent;
 if(!tex)return;
 const box=document.createElement('span');
 if(m.getAttribute('display')==='block')box.className='ds-wide';
 try{window.katex.render(tex,box,{displayMode:!!box.className,strict:'ignore'});m.replaceWith(box)}catch{}
 })
}
function refresh(){
 const range=Array.from({length:18},(_,i)=>i+1);
 let n=range.filter(i=>S['readu'+i]).length;
 document.querySelector('progress').value=n;
 $('status').textContent='已读 '+n+'/18　'+(S['fl'+id]?'本节有疑问':'');
 $('marks').innerHTML='待复习　'+range.filter(i=>S['flu'+i]).map(i=>'<a href="#u'+i+'">单元 '+i+'</a>').join('　');
 $('done').textContent=S['read'+id]?'撤销已读':'完成阅读';
 $('flag').textContent=S['fl'+id]?'取消疑问':'标记疑问'
}
function tick(){
 if(!page)return;
 let sec=S['time'+id]??Number(page.dataset.min||30)*60;
 if(clock){const dt=Math.floor((Date.now()-clock)/1000);if(dt>0){sec=Math.max(0,sec-dt);S['time'+id]=sec;clock+=dt*1000;save()}}
 if(sec===0)clock=0;
 $('timer').textContent=(sec===0?'本节到时 ':clock?'暂停 ':'开始 ')+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
function show(){
 tick();clock=0;
 let dest=location.hash.slice(1)||S.last;
 id=Array.from($('toc').options).some(x=>x.value===dest)?dest:'u1';
 S.last=id;save();page=$(id);
 all('article').forEach(a=>a.hidden=a!==page);$('toc').value=id;
 $('actions').hidden=!id.startsWith('u');$('prev').disabled=id==='u1';$('next').disabled=id==='u18';
 render(page);tick();refresh();window.scrollTo(0,0)
}
$('timer').onclick=()=>{tick();clock=clock?0:Date.now();tick()};
$('resetClock').onclick=()=>{clock=0;delete S['time'+id];save();tick()};
setInterval(tick,1000);
$('toc').onchange=e=>location.hash=e.target.value;
$('prev').onclick=()=>location.hash='u'+(+id.slice(1)-1);
$('next').onclick=()=>location.hash='u'+(+id.slice(1)+1);
for(const [b,k] of [['done','read'],['flag','fl']])$(b).onclick=()=>{S[k+id]=!S[k+id];save();refresh()};
$('find').oninput=e=>all('#quick details').forEach(d=>d.hidden=!d.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
let restore=[];
function printView(full){
 restore=all('article,article details').map(el=>[el,el.hidden,el.open]);
 all('article').forEach(a=>{if(full)a.hidden=!a.id.startsWith('u');if(!a.hidden){render(a);a.querySelectorAll('details').forEach(d=>d.open=true)}});
 window.print()
}
window.addEventListener('afterprint',()=>restore.forEach(([a,h,o])=>{a.hidden=h;if(o!==undefined)a.open=o}));
$('printOne').onclick=()=>printView(false);$('printAll').onclick=()=>printView(true);
const set=window.dspSet,items=[1,8,15,22,29,36,42,47,53,61,69,74,80,87,11,37,76,90].map(i=>set[i]);
// Spread correct choices across visible positions without changing stable option IDs.
function examOptions(q,i){
 const original=q.options, at=original.findIndex(o=>q.answer.includes(o.id));
 const offset=(at-Math.floor(i/2)%original.length+original.length)%original.length;
 return [...original.slice(offset),...original.slice(0,offset)];
}
$('paper').innerHTML=items.map((q,i)=>'<section><h2>'+(i+1)+' · '+q.title+'</h2><p>'+q.prompt+'</p>'+(q.options?'<select aria-label="选择题 '+(i+1)+'"><option value="">请选择</option>'+examOptions(q,i).map(o=>'<option value="'+o.id+'">'+o.text+'</option>').join('')+'</select>':q.type==='numeric'?'<input aria-label="计算题 '+(i+1)+'" type="number" step="any"> '+q.unit:'<textarea aria-label="推导题 '+(i+1)+'"></textarea>')+'<div class="analysis"></div></section>').join('');
const fields=all('#paper select,#paper input,#paper textarea');
[...fields,...all('#u17 textarea')].forEach((el,i)=>{el.value=S['ans'+i]??'';el.oninput=()=>{S['ans'+i]=el.value;save();if(i<18){$('score').textContent='作答有变化，请重新核对';all('.analysis').forEach(a=>a.textContent='')}}});
$('grade').onclick=()=>{
 let score=0;
 all('.analysis').forEach((box,i)=>{
 const q=items[i],v=fields[i].value;
 const ok=v!==''&&(q.options?q.answer.includes(v):q.type==='numeric'&&Math.abs(Number(v)-q.answer)<=q.tolerance);
 score+=ok?4:0;
 const label=q.type==='open'?'<label>自评 0–11 分 <input type="number" min="0" max="11" value="0" '+(!v.trim()?'disabled':'')+'></label>':(ok?'正确':'需复核')+' · '+(q.options?q.options.find(o=>q.answer.includes(o.id)).text:q.answer+' '+q.unit);
 box.innerHTML='<p>'+label+'</p>'+q.steps.join('。')+' <a href="../../#practice/'+q.course+'/'+q.sections[0]+'/'+q.id+'">分节练习</a>'
 });
 function total(){$('score').textContent='客观题 '+score+'/56　含自评 '+(score+all('.analysis input').reduce((s,e)=>s+Math.max(0,Math.min(11,+e.value)),0))+'/100'}
 all('.analysis input').forEach(e=>e.oninput=total);total()
};
window.addEventListener('hashchange',show);show()
})();
// Section results remain in LN practice. Only independent evidence contributes to this view.
(()=>{
 const host=document.createElement('details');
 document.getElementById('marks').after(host);
 host.className='noprint';
 function review(){
 let r={};try{r=JSON.parse(localStorage.getItem('ln.practice.v1'))||{}}catch{}
 const rows=window.dspSet.map(q=>{
 const a=r[q.id]?.attempts||[],last=a.at(-1);
 const level=!last?'L0':last.correct===false?'L1':last.correct===null?'待自评':last.assisted?'L3':'L4';
 return {q,level}
 }).sort((a,b)=>['L1','L3','待自评','L0','L4'].indexOf(a.level)-['L1','L3','待自评','L0','L4'].indexOf(b.level));
 host.innerHTML='<summary>专项训练 · 91 题与复测建议</summary><p>按本机 LN 分题记录排序。L0 无作答证据，L1 最近答错待复核，L3 参考后或重做正确，L4 首次独立答对。单题无法判定 L2 理解或 L5 解释迁移。这里只显示单题建议，不修改课程掌握度。</p>'+rows.map(({q,level})=>'<div>'+level+'　<a href="../../#practice/'+q.course+'/'+q.sections[0]+'/'+q.id+'">'+q.title+' · '+q.prompt+'</a></div>').join('')
 }
 review();window.addEventListener('pageshow',review);window.addEventListener('storage',review)
})();
