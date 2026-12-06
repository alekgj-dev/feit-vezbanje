/* ---------- Phase 6: „Испрати на GitHub“. Inserted by build.mjs into app.js's block after sync.js.
   window.GH.shareSubject(rec) (own subject, from the wizard or Поставки) and GH.sendEdits(pack) (editor pill).
   With the Worker: it opens a pull request (no GitHub account needed). Without it: the files are downloaded and a prefilled issue opens. ---------- */
const GHREPO=CFG.repo||'alekgj-dev/feit-vezbanje';
const GHMODELS=['Claude Opus 5.5','Claude Sonnet 5.5','Gemini','ChatGPT / Codex','Друг модел','Без AI, рачно'];
let GHS=null; // {kind:'subject'|'edits', rec|pack, name, files, sum, busy, err, url, fb}
const GHLOGO='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .8.1-.7.4-1.1.6-1.4-2.2-.2-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.8-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>';
const ghKB=n=>n>=1e6?(n/1e6).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1e3))+' KB';

/* an own subject as repo files: subject.json, questions/NN-del.json per section, img/*, sheet.json; edits from the editor included */
function ghFiles(rec){const meta=JSON.parse(JSON.stringify(rec.meta)),out={},id=rec.id;
  const sheet=meta.sheet,col=colorsOf()[id]||rec.meta._c0||rec.meta.color;['own','_c0','sheet','color'].forEach(k=>delete meta[k]);if(col)meta.color=col;
  out['subject.json']=JSON.stringify(meta,null,1)+'\n';
  const full=rec.full||{},qs=qAll(id).filter(q=>!q._del).map(q=>{const r={...q};delete r._del;delete r._new;if(full[q.n]&&r.full===undefined)r.full=full[q.n];return r});
  (meta.sections||[]).forEach((s,i)=>{const list=qs.filter(q=>q.s===i).sort((a,b)=>a.n-b.n);if(list.length)out['questions/'+String(i+1).padStart(2,'0')+'-'+(idOf(s)||'del')+'.json']=JSON.stringify(list,null,1)+'\n'});
  if(sheet&&sheet.tabs)out['sheet.json']=JSON.stringify(sheet,null,1)+'\n';
  const imgs=Object.assign({},rec.imgs||{},edGet(id).img||{}),used=JSON.stringify(qs)+(out['sheet.json']||'');
  for(const[n,u]of Object.entries(imgs)){const m=/^data:image\/[\w+.-]+;base64,(.+)$/.exec(u);if(m&&used.includes(n))out['img/'+n]={b64:m[1]}}
  return out}
const ghSize=files=>Object.values(files).reduce((a,v)=>a+(typeof v==='string'?v.length:v.b64.length*3/4),0);

function ghOpen(o){GHS=Object.assign({name:LS.get('study-ghname')||'',model:LS.get('study-ghmodel')||'',note:'',ok:false},o);const d=$('#dlg');d.className='gh';ghRender();if(!d.open)d.showModal()}
window.GH={
  shareSubject(rec){const files=ghFiles(rec),nq=Object.keys(files).filter(p=>p.startsWith('questions/')).length,ni=Object.keys(files).filter(p=>p.startsWith('img/')).length;
    const r=VALIDATE.validateSubject({dir:rec.id,subject:files['subject.json'],files:Object.entries(files).filter(([p])=>p.startsWith('questions/')).map(([p,t])=>({name:p.slice(10),text:t})),sheet:files['sheet.json'],imgs:Object.entries(files).filter(([p])=>p.startsWith('img/')).map(([p,v])=>({name:p.slice(4),size:v.b64.length*3/4}))});
    ghOpen({kind:'subject',rec,files,title:'Сподели го „'+rec.meta.name+'“',
      sum:'subjects/'+rec.id+'/ · subject.json, '+nq+' '+(nq===1?'датотека':'датотеки')+' со '+X.its+', '+ni+' '+(ni===1?'слика':'слики')+' ('+ghKB(ghSize(files))+')',
      count:r.qs?r.qs.length:0,err:r.errors.length?'Предметот уште има грешки, поправи ги во Уредување:\n'+r.errors.slice(0,6).join('\n'):''})},
  sendEdits(pack){const s=SUBS.find(x=>x.id===pack.subject);
    if(s&&s.own){IDB.all().then(all=>{const rec=all.find(r=>r.id===s.id);if(rec)GH.shareSubject(rec)});return}
    const n=pack.changed.length,nw=pack.new.length,dl=pack.deleted.length;
    if(!n&&!nw&&!dl){edToast('Нема промени за испраќање.');return}
    ghOpen({kind:'edits',pack,title:'Испрати ги поправките',
      sum:(s?s.name:pack.subject)+' · '+[n?n+' сменети':'',nw?nw+' нови':'',dl?dl+' избришани':''].filter(Boolean).join(', ')+(Object.keys(pack.img).length?' · '+Object.keys(pack.img).length+' слики':'')})}};

function ghRender(){const el=$('#dlgc');if(!el||!GHS)return;const g=GHS,sub=g.kind==='subject';
  const head=sub&&g.rec?'<div class="ghtop"><span class="wok sm">'+CHK+'</span><div><h2 class="wh">'+esc(g.rec.meta.name)+'</h2><p class="note">'+g.count+' '+(g.rec.meta.math?'задачи':'прашања')+' · '+(g.rec.meta.sections||[]).length+' '+((g.rec.meta.sections||[]).length===1?'дел':'дела')+'</p></div><button class="b" data-ghx>Затвори</button></div>'
    :'<div class="ghtop"><div><h2 class="wh">'+esc(g.title)+'</h2></div><button class="b" data-ghx>Затвори</button></div>';
  const done=g.url?'<div class="ghok"><b>Испратено. Барањето е отворено на GitHub.</b><a href="'+esc(g.url)+'" target="_blank" rel="noopener">Види го барањето (се ажурира кога ќе го прегледам)</a></div>'
    :g.fb?'<div class="ghok"><b>'+esc(g.fb)+'</b><a href="'+esc(g.issue)+'" target="_blank" rel="noopener">Отвори го барањето повторно</a></div>':'';
  el.innerHTML=head+'<div class="panel ghp"><h3>'+(sub?'Сподели го со сите студенти':'Испрати ги на проверка')+'</h3>'+
    '<p class="note">'+(sub?'Предметот ќе стигне':'Поправките ќе стигнат')+' како барање за додавање (pull request) во проектот на GitHub. Откако ќе '+(sub?'го':'ги')+' прегледа и прифати сопственикот, ќе '+(sub?'се појави':'се појават')+' кај сите.</p>'+
    '<label class="wf">Твое име или прекар (по желба, ќе пишува како автор)<input id="ghname" maxlength="60" value="'+esc(g.name)+'"></label>'+
    '<label class="wf">Кој модел го користеше?<select id="ghmodel"><option value="">Избери…</option>'+GHMODELS.map(m=>'<option'+(m===g.model?' selected':'')+'>'+esc(m)+'</option>').join('')+'</select></label>'+
    '<label class="wf">Белешка (по желба)<textarea id="ghnote" rows="2" maxlength="1000">'+esc(g.note)+'</textarea></label>'+
    '<div class="ghsend"><b>Се испраќа:</b><span>'+esc(g.sum)+'</span><span class="note">Не се испраќа твојот напредок, ниту изворните PDF-ови.</span></div>'+
    '<label class="ghchk"><input type="checkbox" id="ghok"'+(g.ok?' checked':'')+'><span>'+(sub?'Ги проверив повеќето одговори со материјалите и имам право да ги споделам.':'Ги проверив поправките со материјалите.')+'</span></label>'+
    (g.err?'<p class="sybad" style="white-space:pre-line">'+esc(g.err)+'</p>':'')+
    (done||(WURL?'<button class="b ghbtn" data-ghsend'+(g.ok&&!g.busy?'':' disabled')+'>'+GHLOGO+(g.busy?'Се испраќа…':'Испрати на GitHub')+'</button>':'<button class="b ghbtn" data-ghfb'+(g.ok?'':' disabled')+'>'+GHLOGO+'Симни и отвори барање на GitHub</button>'))+'</div>'+
    '<p class="note ghfoot">'+(WURL?'Не ти треба GitHub сметка. Ако имаш, можеш и сам да отвориш барање: <button class="lnk" data-ghfb>симни ги датотеките</button>.':'Ќе се симне '+(sub?'.zip':'.json')+' и ќе се отвори барање (issue) на GitHub; за него треба GitHub сметка. Прикачи го симнатиот фајл во барањето.')+'</p>'}

function ghMeta(){const g=GHS;g.name=($('#ghname')||{}).value||'';g.model=($('#ghmodel')||{}).value||'';g.note=($('#ghnote')||{}).value||'';LS.set('study-ghname',g.name);LS.set('study-ghmodel',g.model)}
async function ghSend(){const g=GHS;ghMeta();if(g.err&&g.kind==='subject')return;g.busy=true;g.err='';ghRender();
  try{const body=g.kind==='subject'?{kind:'subject',files:g.files}:{kind:'edits',pack:g.pack};Object.assign(body,{name:g.name,model:g.model,note:g.note});
    const r=await fetch(WURL+'/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||'Грешка '+r.status);g.url=j.url}
  catch(e){g.err=(e instanceof TypeError?'Нема врска со серверот. ':'')+(e.message||e)+'\nМоже и: симни ги датотеките и отвори барање рачно.'}
  g.busy=false;if(GHS===g)ghRender()}
function ghFallback(){const g=GHS;ghMeta();const nm=g.kind==='subject'?g.rec.meta.name:(SUBS.find(x=>x.id===g.pack.subject)||{name:g.pack.subject}).name;let file;
  if(g.kind==='subject'){const z={};for(const[p,v]of Object.entries(g.files))z[g.rec.id+'/'+p]=typeof v==='string'?fflate.strToU8(v):Uint8Array.from(atob(v.b64),c=>c.charCodeAt(0));
    file=g.rec.id+'.zip';const u=fflate.zipSync(z,{level:6});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([u],{type:'application/zip'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3)}
  else{file=g.pack.subject+'-popravki.json';dlFile(file,JSON.stringify(g.pack,null,1))}
  const title=(g.kind==='subject'?'Нов предмет: ':'Поправки: ')+nm,body=[g.sum,'',g.name?'Од: '+g.name:'',g.model?'Модел: '+g.model:'',g.note?'Белешка: '+g.note:'','','Прикачи го симнатиот фајл '+file+' тука (повлечи го во ова поле).'].filter((x,i,a)=>x||a[i-1]).join('\n');
  g.issue='https://github.com/'+GHREPO+'/issues/new?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body);g.fb='Симнато: '+file+'. Во барањето на GitHub прикачи го тој фајл.';
  window.open(g.issue,'_blank','noopener');ghRender()}
document.addEventListener('click',e=>{if(e.target.closest('[data-ghown]')){IDB.all().then(all=>{const r=all.find(x=>x.id===SUB.id);if(r)GH.shareSubject(r)});return}
  const t=e.target.closest('[data-ghx],[data-ghsend],[data-ghfb]');if(!t||!GHS)return;
  if(t.dataset.ghx!==undefined){GHS=null;$('#dlg').close();return}
  if(t.dataset.ghsend!==undefined)return ghSend();
  if(t.dataset.ghfb!==undefined)return ghFallback()});
document.addEventListener('change',e=>{if(e.target.id==='ghok'&&GHS){GHS.ok=e.target.checked;ghMeta();ghRender()}});
document.getElementById('dlg').addEventListener('close',e=>{if(GHS&&e.target.classList.contains('gh'))GHS=null});
