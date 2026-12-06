/* ---------- Phase 3: editing mode („Уредување“). Inserted by build.mjs into app.js's block (after stage.js), so it shares its variables.
   Overlay per subject: localStorage['<id>-edits'] = { "<n>": {changed fields, _o: hash of the original} | {del:true,…}, new: [questions], img: {name: dataURL} }.
   Applied on top of the built-in questions at load. Deleting only hides a question; its progress stays. ---------- */
const EDK=id=>id+'-edits',ORQ={},EIMG={};
const rawOf=id=>ORQ[id]||(ORQ[id]=jsonOf('q-'+id)||[]);
function edGet(id){try{const o=JSON.parse(localStorage.getItem(EDK(id))||'null');if(o&&typeof o==='object'){o.new=Array.isArray(o.new)?o.new:[];o.img=o.img&&typeof o.img==='object'?o.img:{};return o}}catch(e){}return{new:[],img:{}}}
const edEmpty=o=>!Object.keys(o).some(k=>k==='new'?o.new.length:k==='img'?Object.keys(o.img).length:true);
function edPut(id,o){delete EIMG[id];try{edEmpty(o)?localStorage.removeItem(EDK(id)):localStorage.setItem(EDK(id),JSON.stringify(o));return true}catch(e){return false}}
const hashQ=q=>{const s=JSON.stringify(q);let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36)};
const EDF=['t','q','a','k','s','src','pr'],FNAME={t:'насловот',q:'текстот',a:'одговорот',k:'точките',s:'делот',src:'изворот',pr:'приоритетот'};
const edChanged=ov=>!!ov&&EDF.some(k=>k in ov);
function edMerge(q,ov){const r={...q};for(const k in ov){if(k==='_o'||k==='del')continue;if(ov[k]===null)delete r[k];else r[k]=ov[k]}return r}
/* every question of a subject with the overlay applied; deleted ones carry _del, new ones _new */
function qAll(id){const o=edGet(id);return rawOf(id).map(q=>{const ov=o[q.n];if(!ov)return q;const r=edMerge(q,ov);if(ov.del)r._del=true;return r}).concat(o.new.map(q=>({k:[],a:'',...q,_new:true})))}
const edImg=(id,f)=>(EIMG[id]||(EIMG[id]=edGet(id).img))[f];
/* a field's text as paragraphs: blank lines split them, a ``` fence stays whole */
function blocksOf(s){const out=[];let cur=[],fence=false;for(const l of String(s||'').split('\n')){const f=/^\s*```/.test(l);if(f)fence=!fence;if(!fence&&!f&&!l.trim()){if(cur.length){out.push(cur.join('\n'));cur=[]}continue}cur.push(l)}if(cur.length)out.push(cur.join('\n'));return out}
const normT=s=>blocksOf(s).join('\n\n');

let E={sub:null,sel:null,open:null,find:'',arm:0,ptr:false,later:false,list:false};
const edState=()=>edGet(SUB.id);
function edStat(o,n){if(o.new.some(q=>q.n===n))return'new';const ov=o[n];return!ov?'':ov.del?'del':edChanged(ov)?'edit':''}
function edCounts(o){let e=0,d=0;for(const k in o){if(k==='new'||k==='img')continue;if(o[k].del)d++;else if(edChanged(o[k]))e++}return{e,d,n:o.new.length}}
const rawQ=n=>rawOf(SUB.id).find(q=>q.n===n);
/* rebuild Q/D of the open subject after a change; cards that vanished leave the learning queue */
function edReload(){delete QC[SUB.id];delete QAC[SUB.id];qsInto(SUB);const ok=x=>Q[x.n]&&!Q[x.n]._del;L.q=L.q.filter(ok);if(L.cur&&!ok(L.cur))L.cur=null}
function edSave(o){if(!edPut(SUB.id,o))edToast('Нема место во прелистувачот: последната промена не е зачувана. Избриши некоја слика.');edReload()}
function setField(n,key,val){const o=edState(),nw=o.new.find(q=>q.n===n);
  if(nw){if(val===null||(val===''&&key!=='a'&&key!=='q'))delete nw[key];else nw[key]=val}
  else{const raw=rawQ(n);if(!raw)return;const ov=o[n]||{_o:hashQ(raw)},v0=raw[key];
    const same=key==='q'||key==='a'||key==='t'?normT(val??'')===normT(v0??''):JSON.stringify(val??null)===JSON.stringify(v0??null);
    if(same)delete ov[key];else ov[key]=val===''&&key!=='q'&&key!=='a'?null:val;
    if(!ov.del&&!edChanged(ov))delete o[n];else o[n]=ov}
  edSave(o)}
function edToast(t){let x=$('#edtoast');if(!x){x=document.createElement('div');x.id='edtoast';x.className='edtoast';x.setAttribute('role','alert');document.body.appendChild(x)}x.textContent=t;x.classList.add('on');clearTimeout(x._t);x._t=setTimeout(()=>x.classList.remove('on'),5000)}

/* ---------- render ---------- */
const IMGI='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>';
const CHEVD='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
function edRows(o,all){const f=E.find.trim().toLowerCase();
  return SUB.sections.map((s,i)=>{const qs=all.filter(q=>q.s===i&&(!f||(q.n+' '+(q.t||'')+' '+q.q+' '+q.a).toLowerCase().includes(f)));
    return qs.length?'<p class="edgh">'+esc(secS(s))+'</p>'+qs.map(q=>{const st=edStat(o,q.n);return'<button type="button" class="edr'+(st?' '+st:'')+'" data-eds="'+q.n+'"'+(q.n===E.sel?' aria-current="true"':'')+'><span class="edn">'+(st==='new'?'нов':q.n)+'</span><span class="edt">'+(q.intro?'Вовед: ':'')+qPl(q)+'</span><i class="eddot"></i></button>'}).join(''):''}).join('')||'<p class="note" style="margin:8px">Нема '+X.one+' со тој збор.</p>'}
function edListHTML(o,all){const cur=Q[E.sel];
  return'<button type="button" class="edtg" data-edtg aria-expanded="'+E.list+'"><span>'+(cur?'<b>'+(cur._new?X.nw:cur.n)+'</b> · '+qPl(cur):X.Its)+'</span>'+CHEVD+'</button><div class="edlb"><input type="search" id="edfind" placeholder="Барај…" aria-label="Барај '+X.one+'" value="'+esc(E.find)+'"><div id="edrows">'+edRows(o,all)+'</div><button type="button" class="lnk edadd" data-edadd>+ '+X.nw+' '+X.one+'</button></div>'}
function edEditor(key,i,b){return'<div class="edeb" data-edeb="'+key+':'+i+'"><div class="edtb" role="toolbar" aria-label="Форматирање"><button type="button" data-edfmt="b" aria-label="Задебелено" title="Задебелено (Ctrl+B)"><b>B</b></button><button type="button" data-edfmt="i" aria-label="Закосено" title="Закосено (Ctrl+I)" class="ser">I</button><button type="button" data-edfmt="c" aria-label="Код" title="Код" class="mono">&lt;/&gt;</button>'+(SUB.math||SUB.tex?'<button type="button" data-edfmt="m" aria-label="Формула" title="Формула" class="ser">∑</button>':'')+'<button type="button" data-edfmt="img" aria-label="Слика" title="Слика">'+IMGI+'</button><span class="edmd">Markdown</span></div><textarea class="edta" spellcheck="false" aria-label="Текст на пасусот">'+esc(b)+'</textarea></div>'}
function edBlocks(key,src){const bl=blocksOf(src),op=E.open&&E.open.key===key?E.open:null;
  let h=bl.map((b,i)=>op&&op.i===i?edEditor(key,i,b):'<div class="ed edb" tabindex="0" role="button" aria-label="Уреди пасус" data-edb="'+key+':'+i+'">'+md(b)+'</div>').join('');
  if(op&&op.i>=bl.length)h+=edEditor(key,bl.length,'');
  if(!bl.length&&!op)h+='<p class="note" style="margin:0">Празно.</p>';
  return h+'<button type="button" class="lnk edsm" data-edbadd="'+key+'">+ пасус, код'+(SUB.math||SUB.tex?', формула':'')+' или слика</button>'}
function edCardHTML(o){const q=Q[E.sel];if(!q)return'<div class="panel"><p class="note" style="margin:0">Нема '+X.its+'.</p></div>';
  const st=edStat(o,q.n),raw=rawQ(q.n),ov=o[q.n],stale=raw&&ov&&ov._o&&ov._o!==hashQ(raw),tr=trackOf(q),head=q.t?'t':'q';
  let h='<article class="panel edcard'+(st==='del'?' isdel':'')+'"><div class="meta">'+(q.intro?'<span class="pill ipill">Вовед</span>':'')+'<span class="pill">'+esc(tr?tr.name:secS(SUB.sections[q.s]))+'</span><span>'+X.One+' '+(st==='new'?'(ново)':q.n)+'</span>'+(st==='edit'?'<span class="edst e">· изменето</span>':st==='del'?'<span class="edst d">· избришано</span>':st==='new'?'<span class="edst n">· ново</span>':'')+'</div>'+
    (stale?'<div class="edwarn"><b>Оригиналот е сменет</b> откако го уреди ова '+X.one+'. Спореди ги и провери дали поправката уште важи.</div>':'');
  h+='<h2 class="ed edh" contenteditable="true" spellcheck="false" data-edi="'+head+'" data-ph="Наслов">'+inl(q[head]||'')+'</h2>';
  if(head==='q')h+='<button type="button" class="lnk edsm" data-edtitle>+ краток наслов</button>';
  else h+='<div class="edsec"><p class="edk">ТЕКСТ НА ЗАДАЧАТА</p>'+edBlocks('q',q.q)+'</div>';
  h+='<div class="edsec"><p class="edk">'+esc((q.intro?'Проверка (решение)':lab('ans',q)).toUpperCase())+'</p>'+edBlocks('a',q.a)+'</div>';
  h+='<div class="edsec"><p class="edk">ЗА САМООЦЕНУВАЊЕ</p>'+(q.k||[]).map((k,i)=>'<div class="edkr"><span class="edbox"></span><span class="ed" contenteditable="true" spellcheck="false" data-edk="'+i+'" data-ph="Клучна точка">'+inl(k)+'</span><button type="button" class="edx" data-edkx="'+i+'" aria-label="Отстрани ја точката">×</button></div>').join('')+'<button type="button" class="lnk edsm" data-edkadd>+ точка</button></div>';
  return h+'</article>'}
function edDetHTML(o){const q=Q[E.sel];if(!q)return'';const st=edStat(o,q.n),ov=o[q.n],raw=rawQ(q.n),ch=st==='new'?[]:ov?EDF.filter(k=>k in ov).map(k=>FNAME[k]):[];
  return'<p class="edk">ДЕТАЛИ</p><label class="edf">Дел<select id="edsec" aria-label="Дел">'+SUB.sections.map((s,i)=>'<option value="'+i+'"'+(i===q.s?' selected':'')+'>'+esc(secS(s))+'</option>').join('')+'</select></label>'+
    '<label class="edf">Извор<input id="edsrc" value="'+esc(q.src||'')+'" placeholder="пр. АВ 3, Зад. 2" autocomplete="off"></label>'+
    '<div class="edf">Приоритет'+segHTML('edpr',[['A','A · важно'],['B','B · дополнително']],q.pr==='B'?'B':'A','Приоритет')+'</div>'+
    '<div class="edf edch"><span>'+(st==='new'?X.nw+' '+X.one+', само кај тебе.':ch.length?'Сменето: '+ch.join(', ')+'.':st==='del'?'Скриено од учење и тестови. Напредокот останува.':'Без промени.')+'</span>'+(raw&&(edChanged(ov)||(ov&&ov._o!==hashQ(raw)))?'<button type="button" class="b sm" data-edcmp>Спореди со оригиналот</button>':'')+'<button type="button" class="lnk warnl" data-eddel>'+(st==='del'?'Врати го '+X.sdef:'Избриши го '+X.sdef)+'</button></div>'}
function edPillHTML(o){const c=edCounts(o);if(!c.e&&!c.d&&!c.n)return'';
  return'<div class="edpill" role="status"><span>'+[c.e&&'<b>'+c.e+' '+(c.e===1?'изменето':'изменети')+'</b>',c.d&&c.d+' '+(c.d===1?'избришано':'избришани'),c.n&&c.n+' '+(c.n===1?'ново':'нови')].filter(Boolean).join(' · ')+'</span><span class="edpb"><button type="button" class="pb" data-edundo>'+(Date.now()-E.arm<4000?'Сигурно? Врати':'Врати сè')+'</button><button type="button" class="pb pri" data-edsend>Испрати поправки</button></span></div>'}
function renderEdit(){const el=$('#v-edit');if(!el||!SUB)return;if(E.sub!==SUB.id)E={sub:SUB.id,sel:null,open:null,find:'',arm:0,ptr:false,later:false,list:false};
  const o=edState(),all=qAllOf(SUB.id);if(!all.some(q=>q.n===E.sel))E.sel=(all.find(q=>!q._del)||all[0]||{}).n??null;
  const lb=el.querySelector('.edlb'),ls=lb?lb.scrollTop:0;
  el.innerHTML='<div class="edg"><nav class="edl'+(E.list?' open':'')+'" aria-label="'+X.Its+'">'+edListHTML(o,all)+'</nav><div class="edc">'+edCardHTML(o)+'</div><aside class="edd">'+edDetHTML(o)+'</aside></div>'+edPillHTML(o);
  const nb=el.querySelector('.edlb');if(nb){nb.scrollTop=ls;if(!lb){const r=nb.querySelector('[aria-current=true]');if(r)r.scrollIntoView({block:'center'})}}
  const ta=el.querySelector('.edta');if(ta){fit(ta);ta.focus({preventScroll:true});const p=E.caret??ta.value.length;ta.setSelectionRange(p,p);E.caret=null;ta.scrollIntoView({block:'nearest'})}}
const fit=ta=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+2+'px'};
function edLater(){if(E.ptr)E.later=true;else setTimeout(renderEdit,0)}

/* ---------- committing what is being typed ---------- */
function commitTA(ta){const box=ta.closest('[data-edeb]');if(!box||!Q[E.sel])return;const[key,i0]=box.dataset.edeb.split(':'),i=+i0,bl=blocksOf(Q[E.sel][key]),v=ta.value.replace(/\s+$/,'');
  if(!v.trim()){if(i<bl.length){bl.splice(i,1);if(E.open&&E.open.key===key&&E.open.i>i)E.open.i--}else return}else if(i<bl.length)bl[i]=v;else bl.push(v);
  if(bl.join('\n\n')!==normT(Q[E.sel][key]))setField(E.sel,key,bl.join('\n\n'))}
function commitCE(el){const q=Q[E.sel];if(!q)return;const v=el.textContent.replace(/\s+/g,' ').trim();
  if(el.dataset.edi){const k=el.dataset.edi;if(v===(q[k]||''))return;if(!v){if(k==='t')setField(E.sel,'t',null);return}setField(E.sel,k,v);return}
  if(el.dataset.edk!==undefined){const i=+el.dataset.edk,k=[...(q.k||[])];if(k[i]===v)return;if(v)k[i]=v;else k.splice(i,1);setField(E.sel,'k',k)}}
function commitAll(){const ta=document.querySelector('#v-edit .edta');if(ta)commitTA(ta);const ce=document.activeElement;if(ce&&ce.closest&&ce.closest('#v-edit')&&ce.isContentEditable)commitCE(ce)}
function wrapSel(ta,a,b,ph){const s=ta.selectionStart,e=ta.selectionEnd,v=ta.value,mid=v.slice(s,e)||ph;ta.value=v.slice(0,s)+a+mid+b+v.slice(e);ta.setSelectionRange(s+a.length,s+a.length+mid.length);fit(ta);ta.focus()}
function edFmt(k){const ta=document.querySelector('#v-edit .edta');if(!ta)return;
  if(k==='b')return wrapSel(ta,'**','**','задебелено');if(k==='i')return wrapSel(ta,'*','*','закосено');if(k==='m')return wrapSel(ta,'$','$','x^2');
  if(k==='c'){const sel=ta.value.slice(ta.selectionStart,ta.selectionEnd);return sel.includes('\n')||!ta.value.trim()?wrapSel(ta,'```\n','\n```','код'):wrapSel(ta,'`','`','код')}
  if(k==='img'){let f=$('#edfile');if(!f){f=document.createElement('input');f.type='file';f.accept='image/*';f.id='edfile';f.hidden=true;document.body.appendChild(f);f.addEventListener('change',()=>{const x=f.files[0];f.value='';if(x)edAddImg(x)})}E.imgAt=ta.selectionStart;f.click()}}
/* pictures are shrunk to webp (max 1400px) so they fit next to the progress in localStorage */
function edAddImg(file){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
    let url=c.toDataURL('image/webp',.82);if(!url.startsWith('data:image/webp'))url=c.toDataURL('image/jpeg',.85);
    const name='ed-'+Date.now().toString(36)+'.webp',o=edState();o.img[name]=url;if(!edPut(SUB.id,o))return edToast('Сликата е преголема за прелистувачот.');
    const ta=document.querySelector('#v-edit .edta');if(!ta)return;const p=Math.min(E.imgAt??ta.value.length,ta.value.length),v=ta.value,ins=(p&&v[p-1]!=='\n'?'\n':'')+'![Опис на сликата]('+name+')\n';ta.value=v.slice(0,p)+ins+v.slice(p);fit(ta);commitTA(ta);E.caret=p+ins.length;renderEdit()};im.onerror=()=>edToast('Оваа датотека не е слика.');im.src=r.result};r.readAsDataURL(file)}
function edNew(){commitAll();const o=edState(),base=Math.max(0,...rawOf(SUB.id).map(q=>q.n)),n=o.new.length?Math.max(...o.new.map(q=>q.n))+1:base?base+1000:1,s=Q[E.sel]?Q[E.sel].s:0;
  o.new.push({n,s,q:X.nw+' '+X.one,a:'',k:[]});edSave(o);E.sel=n;E.open=null;E.list=false;renderEdit();const h=$('#v-edit .edh');if(h){h.focus();const r=document.createRange();r.selectNodeContents(h);getSelection().removeAllRanges();getSelection().addRange(r)}}
function edCompare(n){const o=edState(),ov=o[n]||{},raw=rawQ(n),stale=ov._o&&ov._o!==hashQ(raw),ks=EDF.filter(k=>k in ov);
  const F=(k,v)=>v==null||v===''?'<p class="note">(празно)</p>':k==='k'?v.map(x=>'<div class="li"><span class="mk">•</span>'+inl(x)+'</div>').join(''):k==='s'?esc(secS(SUB.sections[v]||'')):k==='pr'?esc(v):k==='src'||k==='t'?inl(v):md(v);
  $('#dlgc').innerHTML='<div class="meta" style="margin-bottom:12px"><span class="pill">Спореди со оригиналот</span><span>'+X.One+' '+n+'</span><button class="b sm" style="margin-left:auto" data-act="close">Затвори</button></div>'+
    (stale?'<p class="edwarn" style="margin:0 0 12px"><b>Оригиналот е сменет</b> по твојата поправка. Лево е новиот оригинал.</p>':'')+
    (ks.length?ks.map(k=>'<h4 style="margin:16px 0 6px">'+cap(FNAME[k])+'</h4><div class="two edcmp"><div><div class="note">Оригинал</div><div class="ans">'+F(k,raw[k])+'</div></div><div><div class="note">Сега</div><div class="ans">'+F(k,ov[k])+'</div></div></div>').join(''):'<p class="note">Нема сменети полиња.</p>')+
    '<div class="btns"><button class="b warn" data-edrev="'+n+'">Врати го оригиналот</button>'+(stale&&ks.length?'<button class="b" data-edack="'+n+'">Поправката уште важи</button>':'')+'</div>';
  $('#dlg').showModal()}
const dlFile=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type:type||'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)};
/* the subject's fixes as one package: changed questions in full, new ones, deleted numbers, pictures */
function edPack(id){const o=edGet(id),all=qAll(id),strip=q=>{const r={...q};delete r._del;delete r._new;return r};
  const changed=all.filter(q=>!q._new&&o[q.n]&&edChanged(o[q.n])&&!o[q.n].del).map(strip),nw=all.filter(q=>q._new).map(strip),del=Object.keys(o).filter(k=>o[k]&&o[k].del).map(Number);
  const used=JSON.stringify([...changed,...nw]),img={};for(const k in o.img)if(used.includes(k))img[k]=o.img[k];
  return{fmt:1,subject:id,changed,new:nw,deleted:del,img}}
/* „Испрати поправки“: GH (share.js) opens a pull request through the Worker, or downloads + a prefilled issue */
function edSend(){commitAll();const p=edPack(SUB.id);if(window.GH&&GH.sendEdits)return GH.sendEdits(p);dlFile(SUB.id+'-popravki.json',JSON.stringify(p,null,1));edToast('Поправките се симнати како '+SUB.id+'-popravki.json.')}

/* ---------- events ---------- */
document.addEventListener('pointerdown',e=>{if(view!=='edit')return;const t=e.target;if(!t.closest||!t.closest('#v-edit'))return;E.ptr=true;
  if(t.closest('.edtb button')){e.preventDefault();return}
  const b=t.closest('[data-edb]');if(b&&!t.closest('a')){const[key,i]=b.dataset.edb.split(':');const ta=document.querySelector('#v-edit .edta');if(ta)commitTA(ta);E.open={key,i:+i};E.later=true;e.preventDefault()}},true);
addEventListener('pointerup',()=>{if(!E.ptr)return;E.ptr=false;if(E.later){E.later=false;setTimeout(renderEdit,0)}},true);
addEventListener('pointercancel',()=>{E.ptr=false});
document.addEventListener('focusin',e=>{const t=e.target;if(view!=='edit'||!t.isContentEditable||!t.closest('#v-edit'))return;const q=Q[E.sel];if(!q)return;
  const raw=t.dataset.edi?q[t.dataset.edi]||'':t.dataset.edk!==undefined?(q.k||[])[+t.dataset.edk]||'':null;if(raw!==null&&t.textContent!==raw)t.textContent=raw});
document.addEventListener('focusout',e=>{const t=e.target;if(view!=='edit'||!t.closest||!t.closest('#v-edit')||!document.hasFocus())return;
  if(t.classList.contains('edta')){const box=t.closest('.edeb'),to=e.relatedTarget;if(to&&box.contains(to))return;commitTA(t);const[key,i]=box.dataset.edeb.split(':');if(E.open&&E.open.key===key&&E.open.i===+i)E.open=null;return edLater()}
  if(t.isContentEditable){commitCE(t);edLater()}});
document.addEventListener('keydown',e=>{if(view!=='edit')return;const t=e.target;
  if(t.classList&&t.classList.contains('edta')){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();t.blur()}else if((e.ctrlKey||e.metaKey)&&/^[bi]$/i.test(e.key)){e.preventDefault();edFmt(e.key.toLowerCase())}return}
  if(t.isContentEditable&&t.closest('#v-edit')){if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();t.blur()}return}
  if(t.dataset&&t.dataset.edb&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const[key,i]=t.dataset.edb.split(':');E.open={key,i:+i};renderEdit()}},true);
document.addEventListener('paste',e=>{const t=e.target;if(view!=='edit'||!t.isContentEditable||!t.closest('#v-edit'))return;e.preventDefault();document.execCommand('insertText',false,(e.clipboardData.getData('text/plain')||'').replace(/\s+/g,' '))});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='edfind'){E.find=t.value;$('#edrows').innerHTML=edRows(edState(),qAllOf(SUB.id));return}if(t.classList&&t.classList.contains('edta'))fit(t)});
document.addEventListener('change',e=>{const t=e.target;if(view!=='edit')return;
  if(t.id==='edsec'){setField(E.sel,'s',+t.value);setTimeout(renderEdit,0)}
  if(t.id==='edsrc'){setField(E.sel,'src',t.value.trim());edLater()}});
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||view!=='edit'&&!t.closest('#dlg'))return;const d=t.dataset;
  if(d.eds!==undefined){commitAll();E.sel=+d.eds;E.open=null;E.list=false;renderEdit();if(matchMedia('(max-width:860px)').matches)$('#v-edit').scrollIntoView({block:'start'});return}
  if(d.edtg!==undefined){E.list=!E.list;t.closest('.edl').classList.toggle('open',E.list);t.setAttribute('aria-expanded',E.list);return}
  if(d.edadd!==undefined)return edNew();
  if(d.edfmt)return edFmt(d.edfmt);
  if(d.edbadd){commitAll();E.open={key:d.edbadd,i:blocksOf(Q[E.sel][d.edbadd]).length};return renderEdit()}
  if(d.edtitle!==undefined){commitAll();const q=Q[E.sel],p=String(q.q).replace(/\$\$[\s\S]*?\$\$|!\[.*?\]\(.*?\)|[#>*`|]/g,'').replace(/\s+/g,' ').trim();setField(E.sel,'t',(p.split(/(?<=[.?!:])\s/)[0]||p).slice(0,90)||'Наслов');renderEdit();const h=$('#v-edit .edh');if(h)h.focus();return}
  if(d.edkadd!==undefined){commitAll();const k=[...(Q[E.sel].k||[]),'нова точка'];setField(E.sel,'k',k);renderEdit();const r=document.querySelectorAll('#v-edit [data-edk]'),x=r[r.length-1];if(x){x.focus();const g=document.createRange();g.selectNodeContents(x);getSelection().removeAllRanges();getSelection().addRange(g)}return}
  if(d.edkx!==undefined){const k=[...(Q[E.sel].k||[])];k.splice(+d.edkx,1);setField(E.sel,'k',k);return renderEdit()}
  if(d.sg==='edpr'){setField(E.sel,'pr',d.sv==='B'?'B':null);return setTimeout(renderEdit,300)}
  if(d.eddel!==undefined){commitAll();const o=edState(),n=E.sel,nw=o.new.findIndex(q=>q.n===n);if(nw>=0)o.new.splice(nw,1);else{const raw=rawQ(n);if(!raw)return;const ov=o[n]||{_o:hashQ(raw)};ov.del=!ov.del;if(!ov.del)delete ov.del;if(!ov.del&&!edChanged(ov))delete o[n];else o[n]=ov}edSave(o);return renderEdit()}
  if(d.edcmp!==undefined){commitAll();return edCompare(E.sel)}
  if(d.edrev){const o=edState(),n=+d.edrev;if(o[n]&&o[n].del)o[n]={_o:o[n]._o,del:true};else delete o[n];edSave(o);$('#dlg').close();return renderEdit()}
  if(d.edack){const o=edState(),n=+d.edack;if(o[n])o[n]._o=hashQ(rawQ(n));edSave(o);$('#dlg').close();return renderEdit()}
  if(d.edundo!==undefined){if(Date.now()-E.arm>4000){E.arm=Date.now();t.textContent='Сигурно? Врати';return}E.arm=0;E.open=null;localStorage.removeItem(EDK(SUB.id));delete EIMG[SUB.id];edReload();return renderEdit()}
  if(d.edsend!==undefined)return edSend()});
