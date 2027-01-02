'use strict';
(()=>{
 const key='ln.mastery.v1', empty=()=>({version:1,events:[]});
 const read=()=>JSON.parse(localStorage.getItem(key)||'null')||empty();
 function merge(...docs){
   const map=new Map();
   for(const d of docs){
     if(d.version!==1||!Array.isArray(d.events)||Object.keys(d).some(k=>!['version','events'].includes(k)))throw Error('档案格式不兼容');
     for(const e of d.events){
       if(!['id','course','topic','source','note','at'].every(k=>typeof e[k]==='string'&&e[k].trim())||
         !Number.isFinite(Date.parse(e.at))||!['pending','history','review','quiz'].includes(e.kind)||
         (e.kind==='review'?(!Number.isInteger(e.level)||e.level<0||e.level>5||!Array.isArray(e.refs)||new Set(e.refs).size<2):e.level!==null)||
         (e.kind==='quiz'&&(typeof e.question!=='string'||!e.question||typeof e.ok!=='boolean'||typeof e.assisted!=='boolean')))throw Error('证据字段不完整');
       const old=map.get(e.id);
       if(old&&JSON.stringify(old,Object.keys(old).sort())!==JSON.stringify(e,Object.keys(e).sort()))throw Error('同一编号内容冲突，已停止合并');
       map.set(e.id,e);
     }
   }
   for(const e of map.values())if(e.kind==='review'&&(new Set(e.refs.map(id=>map.get(id)?.question||id)).size<2||e.refs.some(id=>{
     const x=map.get(id);return !x||x.course!==e.course||x.topic!==e.topic||!['quiz','history'].includes(x.kind)||x.assisted;
   })))throw Error('复核依据无效');
   return {version:1,events:[...map.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id))};
 }
 function save(doc){
   const next=merge(read(),doc);
   localStorage.setItem(key,JSON.stringify(next));
   window.dispatchEvent(new Event('ln-mastery'));
   return next;
 }
 function record(course,topic,question,ok,assisted,source){
   if(typeof ok!=='boolean'||!topic)return;
   try{
     const id=crypto.randomUUID?.()||Date.now()+"/"+Math.random();
     if(read().events.some(e=>e.course===course&&e.question===question))return;
     save({version:1,events:[{id,at:new Date().toISOString(),course,topic,question,source,kind:'quiz',ok,assisted,level:null,note:question+(assisted?' · 参考后':' · 首答')+(ok?' ✓':' ×')}]});
   }catch{if(!document.querySelector('[data-m-error]')){
     const msg=document.createElement('p');msg.dataset.mError='';msg.setAttribute('role','alert');msg.textContent='掌握度未保存，请检查浏览器存储或档案格式。';document.body.prepend(msg);
   }}
 }
 function grade(events){
   const first=new Map();
   for(const e of events)if(e.kind==='quiz'&&!first.has(e.question))first.set(e.question,e);
   const recent=[...first.values()].filter(x=>!x.assisted).slice(-5);
   const n=recent.filter(x=>x.ok).length,review=events.filter(x=>x.kind==='review').at(-1);
   const estimate=n>=2&&n/recent.length>=.6?'暂估 L1':'待核实';
   return (review?'复核 L'+review.level:estimate)+' · 近期独立首答 '+n+'/'+recent.length+(recent.some(x=>!x.ok)?' · 需变式复测':'');
 }
 async function sync(owner,token){
   if(!/^[a-z0-9-]+$/i.test(owner)||!token)throw Error('请填写账户与临时授权');
   const root='https://api.github.com/repos/'+owner+'/LN-mastery',path='/contents/mastery.json';
   async function api(url,body){
     const res=await fetch(root+url,{cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},method:body?'PUT':'GET',body:body&&JSON.stringify(body)});
     if(!res.ok)throw Error('GitHub '+res.status+'，请检查私有仓库、文件及权限。冲突时重新同步');
     return res.json();
   }
   const repo=await api('');
   if(repo.private!==true||repo.full_name.toLowerCase()!==owner.toLowerCase()+'/ln-mastery'||repo.default_branch!=='main')throw Error('仅支持指定私有仓库 main');
   const get=async()=>{const f=await api(path+'?ref=main');return {sha:f.sha,data:JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content),c=>c.charCodeAt(0))))}};
   const remote=await get(),next=merge(remote.data,read());
   if(next.events.length>remote.data.events.length){
     if(!confirm('合并至 '+repo.full_name+' 的 mastery.json，共 '+next.events.length+' 条。确认上传本机新增证据？'))throw Error('已取消');
     const bytes=new TextEncoder().encode(JSON.stringify(next,null,2));
     if(bytes.length>950000)throw Error('档案接近接口大小上限，请导出备份');
     let raw='';for(const b of bytes)raw+=String.fromCharCode(b);
     await api(path,{branch:'main',message:'Append learning evidence',sha:remote.sha,content:btoa(raw)});
   }
   const check=await get();
   if(merge(check.data,next).events.length!==check.data.events.length)throw Error('回读不一致，请重新同步');
   save(check.data);return check.sha.slice(0,8);
 }
 function mount(node,course){
   node.innerHTML='<summary>掌握度档案 · 本机</summary><p>按小节或测验汇总。最近五道不同题的独立首答至少两题正确且正确率达到 60% 才暂估 L1。更高等级需复核解释与应用。历史等级单列。</p><label>课程 <select></select></label><div data-list></div><hr><button type="button">导出 JSON</button> <button type="button">合并 JSON</button><input type="file" accept=".json" hidden><details><summary>同步私有 GitHub</summary><p>仅同步账户下的私有 LN-mastery/main/mastery.json。请使用仅限此仓库 Contents 读写的短期细粒度令牌。本页不会保存令牌。</p><label>GitHub 账户 <input autocomplete="off"></label><label>临时令牌 <input type="password" autocomplete="off"></label><button type="button">合并并回读</button></details><p role="status"></p>';
   node.style.cssText='margin:12px 0;overflow-wrap:anywhere;line-height:1.7';
   const sel=node.querySelector('select'),list=node.querySelector('[data-list]'),status=node.querySelector('[role=status]');
   const [download,upload,connect]=node.querySelectorAll('button'),[file,owner,secret]=node.querySelectorAll('input');
   for(const el of node.querySelectorAll('select,input'))el.style.maxWidth='100%';
   const courses=window.LN_COURSES;
   function show(){
     try{
       const events=merge(read()).events,active=sel.value||course;
       sel.replaceChildren();
       for(const id of new Set([...events.map(x=>x.course),...courses.map(c=>c.id)]))sel.add(new Option(courses.find(c=>c.id===id)?.title||id,id));
       sel.value=active;list.replaceChildren();
       const groups=new Map();
       for(const e of events.filter(x=>x.course===active)){if(!groups.has(e.topic))groups.set(e.topic,[]);groups.get(e.topic).push(e)}
       if(!groups.size)list.textContent='暂无证据 · 待核实';
       for(const [topic,rows] of groups){
         const block=document.createElement('details'),heading=document.createElement('summary');
         heading.textContent=(courses.find(c=>c.id===active)?.sections?.find(s=>s.id===topic)?.title||topic)+' · '+grade(rows);
         block.append(heading);
         for(const x of rows.reverse()){
           const p=document.createElement('p');p.textContent=x.at.slice(0,10)+' · '+x.source+' · '+(x.kind==='review'?'L'+x.level+' · ':'')+x.note;
           block.append(p);
         }
         list.append(block);
       }
       node.firstChild.textContent='掌握度档案 · 本机 '+events.length+' 条';
     }catch(e){status.textContent=e.message}
   }
   sel.onchange=show;node.ontoggle=()=>{if(node.open)show()};node.refreshArchive=show;
   node.closest('[data-practice-hub]')?.addEventListener('change',e=>{
     if(e.target.matches('[data-p-course],[data-source-course]')){sel.value=e.target.value;show()}
   });
   download.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(merge(read()),null,2)],{type:'application/json'}));a.download='mastery.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
   upload.onclick=()=>file.click();
   file.onchange=async()=>{try{save(JSON.parse(await file.files[0].text()));status.textContent='已合并到本机'}catch(e){status.textContent=e.message}finally{file.value=''}};
   connect.onclick=async()=>{const token=secret.value.trim();secret.value='';connect.disabled=true;status.textContent='正在核对私有仓库…';
     try{status.textContent='已回读核对 '+await sync(owner.value.trim(),token)}catch(e){status.textContent=e.message}finally{connect.disabled=false}};
   show();
 }
 if(typeof window==='undefined'){module.exports={merge,grade};return}
 for(const name of ['storage','ln-mastery'])window.addEventListener(name,()=>document.querySelectorAll('[data-mastery]').forEach(el=>el.refreshArchive?.()));
 window.LNMastery={mount,record};
})();
